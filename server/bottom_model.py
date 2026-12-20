"""Quantitative 6-Factor Bottom-Timing & Buying-Window Prediction Model (v2).

Calibrated against the live Railway dataset (Seoul 59/84㎡ + Gyeonggi Top 100 59/84㎡)
and late-2026 Korean/US macro indicators:
  1) 6-Factor Bottom-Proximity Score (0~100) using live discount, drawdown, supply
     2nd-derivative deceleration, rate-hike transmission lag, live DB jeonse ratio +
     2027 supply cliff, and M2/GDP cushion.
  2) Equilibrium-anchored 18-month forward monthly trajectories under Base (55%) /
     Bull (20%) / Bear (25%) scenarios with realistic high-rate rebound damping.
  3) Monthly Buying-Attractiveness Score & concrete optimal window (YYYY년 M월).
  4) Per-district leading/lagging bottom timing comparison.
  5) True intra-month peak retrospective sanity check on the 8-month Seoul 59㎡ index.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import date
from typing import Any


@dataclass(frozen=True)
class MarketInput:
    key: str                      # 's59' | 's84' | 'g59' | 'g84'
    label: str                    # '서울 59㎡' etc.
    region: str                   # 'seoul' | 'gyeonggi'
    area: str                     # '59' | '84'
    count: int                    # number of priced complexes
    avg_price_eok: float          # current mean lowest asking price (억)
    med_price_eok: float          # current median lowest asking price (억)
    avg_from_peak_pct: float      # mean % vs 13M peak (<= 0)
    below_deal_pct: float         # % of complexes with offer < latest real deal (0..100)
    avg_gap_pct: float            # mean % gap vs latest real deal
    offer_1m_chg_pct: float       # 1-month asking price change (%)
    offer_3m_chg_pct: float       # 3-month asking price change (%)
    supply_now: int               # total current listings
    supply_6m_chg_pct: float      # 6-month listing count growth (%)
    supply_1m_chg_pct: float      # recent 1-month listing growth (%)
    supply_prev_1m_chg_pct: float # prior 1-month listing growth (%) for 2nd derivative
    vol_ratio: float              # latest 30d deal volume / 6m monthly avg (0..2)
    jeonse_ratio_now: float | None       # live DB mean jeonse / offer (%)
    jeonse_ratio_yoy_pp: float | None    # 1Y change in jeonse ratio (%p)
    new_build_peak_pct: float | None     # 2020+ 신축 mean from_peak_pct


def _clamp(v: float, lo: float = 0.0, hi: float = 100.0) -> float:
    return max(lo, min(hi, v))


def _add_months(ym_date: date, offset: int) -> tuple[int, int]:
    total = (ym_date.year * 12 + (ym_date.month - 1)) + offset
    return total // 12, (total % 12) + 1


def _months_since_ym(today: date, ym_str: str) -> int:
    try:
        y, m = map(int, ym_str.split("-"))
        return max(0, (today.year - y) * 12 + (today.month - m))
    except Exception:
        return 1


def fmt_ym_ko(ym: str) -> str:
    y, mo = ym.split("-")
    return f"{int(y)}년 {int(mo)}월"


def evaluate_market(m: MarketInput, macro: dict[str, Any], today: date) -> dict[str, Any]:
    """Compute 6-factor score, equilibrium-anchored 18M 3-scenario paths, and buying window."""
    is_seoul = m.region == "seoul"

    # ── 1. Six Empirical Factors (each 0..100 = higher means closer to durable bottom) ──

    # F1: Real-deal discount & bargain breadth (22%)
    f1_breadth = _clamp((m.below_deal_pct - 25.0) / 55.0 * 75.0, 0, 75)
    f1_depth = _clamp((-m.avg_gap_pct + 1.0) / 6.0 * 25.0, 0, 25)
    f1_score = round(_clamp(f1_breadth + f1_depth), 1)
    f1_status = "급매 포화" if f1_score >= 68 else "할인 확산" if f1_score >= 48 else "관망 보합"

    # F2: Peak drawdown depth vs non-recession rate-tightening norm (18%)
    norm_depth = 13.5 if is_seoul else 8.5
    drawdown = abs(min(0.0, m.avg_from_peak_pct))
    f2_score = round(_clamp((drawdown / norm_depth) * 86.0), 1)
    f2_status = "깊은 조정" if f2_score >= 62 else "중간 조정" if f2_score >= 38 else "초기 숨고르기"

    # F3: Listing inventory velocity & 2nd-derivative deceleration (18%)
    decel = m.supply_prev_1m_chg_pct - m.supply_1m_chg_pct
    if m.supply_1m_chg_pct <= 0:
        f3_score = round(_clamp(78.0 + min(22.0, -m.supply_1m_chg_pct * 2.5)), 1)
        f3_status = "매물 소진 전환"
    elif decel > 2.0:
        f3_score = round(_clamp(54.0 + min(24.0, decel * 1.9) - min(16.0, m.supply_1m_chg_pct)), 1)
        f3_status = "적체 둔화(정점 근접)"
    else:
        f3_score = round(_clamp(44.0 - min(24.0, m.supply_1m_chg_pct * 2.0)), 1)
        f3_status = "적체 진행 중"

    # F4: Rate & credit transmission cycle (17%)
    months_post_hike = _months_since_ym(today, str(macro.get("last_hike_ym", "2026-11")))
    fixed_low = float(macro.get("mortgage_fixed_low", 4.27))
    rate_burden = max(0.0, (fixed_low - 3.5) * 16.0)
    f4_score = round(
        _clamp(
            36.0
            + months_post_hike * 7.0
            - rate_burden * 0.4
            + (6.0 if float(macro.get("mortgage_var_low", 4.47)) > fixed_low else 0.0)
        ),
        1,
    )
    f4_status = "긴축 시차 구간" if months_post_hike <= 2 else "금리 정점 탐색"

    # F5: 2027 Supply cliff & live DB Jeonse-ratio floor (15%)
    sup_cliff_ratio = 1.0 - (
        float(macro.get("seoul_supply_2027", 20000)) / max(float(macro.get("seoul_supply_norm", 40000)), 1.0)
    )
    jr_yoy = m.jeonse_ratio_yoy_pp if m.jeonse_ratio_yoy_pp is not None else 4.0
    jr_now = m.jeonse_ratio_now if m.jeonse_ratio_now is not None else float(macro.get("kb_jeonse_ratio_seoul", 50.4))
    f5_raw = 34.0 + sup_cliff_ratio * 40.0 + _clamp(jr_yoy * 3.4, -10.0, 26.0) + (5.0 if jr_now >= 45.0 else 0.0)
    if not is_seoul:
        f5_raw -= 6.0
    f5_score = round(_clamp(f5_raw), 1)
    f5_status = "강한 전세·공급 바닥" if f5_score >= 70 else "전세 하방 지지"

    # F6: Liquidity (M2) & real GDP income cushion (10%)
    gdp = float(macro.get("gdp_growth_pct", 3.5))
    m2_yoy = float(macro.get("m2_yoy_pct", 5.5))
    f6_score = round(_clamp(25.0 + gdp * 9.5 + m2_yoy * 4.5), 1)
    f6_status = "유동성·소득 견조" if f6_score >= 65 else "중립"

    weights = [0.22, 0.18, 0.18, 0.17, 0.15, 0.10]
    factor_scores = [f1_score, f2_score, f3_score, f4_score, f5_score, f6_score]
    composite_now = round(sum(w * s for w, s in zip(weights, factor_scores)), 1)

    factors = [
        {
            "id": "discount",
            "name": "호가·실거래 괴리",
            "weight": 22,
            "score": f1_score,
            "status": f1_status,
            "metric": f"실거래↓ {m.below_deal_pct:.0f}% · 평균 {m.avg_gap_pct:+.1f}%",
            "note": "매물 호가가 최근 실거래가를 하회할수록 매도자 가격 항복(바닥 근접) 신호",
        },
        {
            "id": "drawdown",
            "name": "고점 조정 깊이",
            "weight": 18,
            "score": f2_score,
            "status": f2_status,
            "metric": f"13M 고점 대비 {m.avg_from_peak_pct:.1f}%",
            "note": f"비침체 금리인상기 평균 조정폭(-{norm_depth:.0f}% 내외) 대비 진행률",
        },
        {
            "id": "inventory",
            "name": "매물 정점·감속",
            "weight": 18,
            "score": f3_score,
            "status": f3_status,
            "metric": f"6M {m.supply_6m_chg_pct:+.0f}% · 최근1M {m.supply_1m_chg_pct:+.1f}%",
            "note": "매물 증가 속도(2차 미분)가 꺾인 뒤 1~2개월 내 가격 저점 형성 경향",
        },
        {
            "id": "rates",
            "name": "금리·대출 시차",
            "weight": 17,
            "score": f4_score,
            "status": f4_status,
            "metric": f"한은 {macro['bok_base_rate']:.2f}% · 고정 {fixed_low:.2f}%~",
            "note": "11월 금리인상 충격은 3~6개월 시차(2027년 2~5월)로 매매가에 최대 반영",
        },
        {
            "id": "supply_jeonse",
            "name": "공급절벽·전세바닥",
            "weight": 15,
            "score": f5_score,
            "status": f5_status,
            "metric": (
                f"실측 전세가율 {jr_now:.1f}% ({jr_yoy:+.1f}%p/1Y)"
                if m.jeonse_ratio_now is not None and m.jeonse_ratio_yoy_pp is not None
                else f"2027 입주 {macro['seoul_supply_2027']:,}호 (-50%)"
            ),
            "note": "전세가율 급반등과 2027 서울 입주절벽이 매매가 하단을 강하게 지지",
        },
        {
            "id": "liquidity",
            "name": "M2·GDP 유동성",
            "weight": 10,
            "score": f6_score,
            "status": f6_status,
            "metric": f"GDP {gdp:.1f}% · M2 +{m2_yoy:.1f}%",
            "note": "견조한 실물 성장과 M2 유동성이 2022년식 투매 급락 가능성을 제한",
        },
    ]

    # ── 2. Equilibrium-Anchored 18M Forward Simulator (v2: realistic rate-capped rebound) ──
    live_mom = _clamp(m.offer_1m_chg_pct, -2.6, 0.4)
    init_drift = max(-1.45, min(-0.22, live_mom * 0.58 - (0.15 if m.supply_1m_chg_pct > 4 else 0.0)))
    if not is_seoul:
        init_drift = max(-1.00, min(-0.22, init_drift - 0.12))

    # Mild Korean moving-season tilt (spring Feb-Apr, autumn Sep-Oct)
    season_map = {
        1: -0.10, 2: 0.02, 3: 0.12, 4: 0.10, 5: 0.02, 6: -0.05,
        7: -0.08, 8: 0.00, 9: 0.12, 10: 0.10, 11: -0.06, 12: -0.12,
    }
    floor_strength = (f5_score / 100.0) * (0.34 if is_seoul else 0.25) + (f6_score / 100.0) * 0.14
    existing_dd_cushion = min(0.24, drawdown / 50.0)

    def simulate(
        *,
        rate_peak_m: int,      # month when tightening drag peaks
        rate_drag: float,      # peak monthly rate drag (%)
        rebound_mult: float,   # strength of supply-cliff + rate-pause recovery
        eq_target: float,      # 18M equilibrium index anchor (caps runaway rebound under 3.25% rates!)
        region_lag: int,       # Gyeonggi lags Seoul by ~1 month
    ) -> list[dict[str, Any]]:
        level = 100.0
        cur_mom = init_drift
        path = [
            {
                "t": 0,
                "ym": today.strftime("%Y-%m"),
                "label": today.strftime("%y.%m"),
                "idx": 100.0,
                "price": round(m.avg_price_eok, 2),
                "chg_from_now": 0.0,
            }
        ]
        peak_m = rate_peak_m + region_lag
        for t in range(1, 19):
            yy, mm = _add_months(today, t)
            # Tightening transmission peaks around peak_m (3~6M after Nov 2026 hike)
            dist = t - peak_m
            sigma = 2.2 if dist <= 0 else 2.8
            rate_effect = -rate_drag * math.exp(-0.5 * (dist / sigma) ** 2)

            # Supply-cliff + jeonse floor activates smoothly from Q1/Q2 2027 (logistic ramp centered t=4.5)
            cliff_ramp = 1.0 / (1.0 + math.exp(-(t - (3.8 if is_seoul else 5.0)) / 1.8))
            # Equilibrium anchor: pulls up when below eq_target, gently dampens when approaching/exceeding eq_target!
            eq_gap = eq_target - level
            val_pull = (eq_gap * 0.075) + (existing_dd_cushion * 0.22 if level < 100.0 else 0.0)
            support_effect = (floor_strength * cliff_ramp * (1.0 if level < eq_target else 0.25) + val_pull) * rebound_mult

            monthly_pct = 0.36 * cur_mom + rate_effect + support_effect + season_map[mm]
            monthly_pct = max(-1.8, min(0.95, monthly_pct))
            cur_mom = monthly_pct
            level = level * (1.0 + monthly_pct / 100.0)
            path.append(
                {
                    "t": t,
                    "ym": f"{yy:04d}-{mm:02d}",
                    "label": f"{yy % 100:02d}.{mm:02d}",
                    "idx": round(level, 2),
                    "price": round(m.avg_price_eok * (level / 100.0), 2),
                    "chg_from_now": round(level - 100.0, 2),
                }
            )
        return path

    reg_lag = 0 if is_seoul else 1
    band_drag = 0.07 if (is_seoul and m.area == "84") else 0.0

    # Base (55%): BOK holds 3.25% in Q1 2027; transmission peaks Mar-May 2027 (-3.5~-4.8%), steady +5~6.5% 12M recovery
    path_base = simulate(
        rate_peak_m=3, rate_drag=1.08 + band_drag, rebound_mult=0.95,
        eq_target=102.5 if is_seoul else 101.2, region_lag=reg_lag,
    )
    # Bull (20%): Early CPI cooling + Q2 cut signal + spring jeonse surge -> early trough Feb-Mar (-1.8~-2.5%), +8~9.5% 12M recovery
    path_bull = simulate(
        rate_peak_m=2, rate_drag=0.72 + band_drag * 0.5, rebound_mult=1.22,
        eq_target=107.0 if is_seoul else 105.0, region_lag=reg_lag,
    )
    # Bear (25%): Extra Q1 hike to 3.50% + tighter DSR -> prolonged trough Aug-Oct (-6.5~-8.5%), muted recovery
    path_bear = simulate(
        rate_peak_m=6, rate_drag=1.35 + band_drag, rebound_mult=0.68,
        eq_target=96.5 if is_seoul else 96.0, region_lag=reg_lag,
    )

    probs = {"base": 0.55, "bull": 0.20, "bear": 0.25}
    weighted = []
    for i in range(19):
        w_idx = round(
            probs["base"] * path_base[i]["idx"]
            + probs["bull"] * path_bull[i]["idx"]
            + probs["bear"] * path_bear[i]["idx"],
            2,
        )
        weighted.append(
            {
                "t": i,
                "ym": path_base[i]["ym"],
                "label": path_base[i]["label"],
                "idx": w_idx,
                "price": round(m.avg_price_eok * (w_idx / 100.0), 2),
                "chg_from_now": round(w_idx - 100.0, 2),
                "base": path_base[i]["idx"],
                "bull": path_bull[i]["idx"],
                "bear": path_bear[i]["idx"],
                "base_p": path_base[i]["price"],
                "bull_p": path_bull[i]["price"],
                "bear_p": path_bear[i]["price"],
            }
        )

    def trough_of(path: list[dict[str, Any]]) -> dict[str, Any]:
        return min(path[1:], key=lambda x: x["idx"])

    tr_base = trough_of(path_base)
    tr_bull = trough_of(path_bull)
    tr_bear = trough_of(path_bear)
    tr_w = min(weighted[1:], key=lambda x: x["idx"])

    # ── 3. Monthly Buying-Attractiveness Score (0..100) ──
    w_min_idx = tr_w["idx"]
    w_max_idx = max(p["idx"] for p in weighted)
    span_idx = max(w_max_idx - w_min_idx, 3.0)

    buy_scores = []
    for p in weighted[1:]:
        price_attr = _clamp(100.0 - ((p["idx"] - w_min_idx) / span_idx) * 84.0, 12.0, 100.0)
        dt_from_base = p["t"] - tr_base["t"]
        timing_bonus = 10.0 if -1 <= dt_from_base <= 1 else (3.0 if dt_from_base == -2 else (-8.0 if dt_from_base >= 3 else 0.0))
        sc_prox = (
            0.55 * math.exp(-0.5 * ((p["t"] - tr_base["t"]) / 1.8) ** 2)
            + 0.20 * math.exp(-0.5 * ((p["t"] - tr_bull["t"]) / 1.5) ** 2)
            + 0.25 * math.exp(-0.5 * ((p["t"] - tr_bear["t"]) / 2.2) ** 2)
        )
        score = round(_clamp(price_attr * 0.62 + sc_prox * 38.0 + timing_bonus, 12.0, 98.0), 1)
        buy_scores.append(
            {
                "t": p["t"],
                "ym": p["ym"],
                "label": p["label"],
                "score": score,
                "price": p["price"],
                "chg": p["chg_from_now"],
            }
        )

    best_pt = max(buy_scores, key=lambda x: x["score"])
    win_pts = [b for b in buy_scores if b["score"] >= best_pt["score"] - 10.0 and abs(b["t"] - best_pt["t"]) <= 2]
    win_start, win_end = win_pts[0]["ym"], win_pts[-1]["ym"]

    t12_idx = min(18, tr_base["t"] + 12)
    rebound_12m_pct = round(((path_base[t12_idx]["idx"] / tr_base["idx"]) - 1.0) * 100.0, 1)

    if composite_now >= 68:
        phase = "바닥 근접 · 선별 매수 진입 구간"
    elif composite_now >= 54:
        phase = "조정 후반 · 급매 분할 탐색 구간"
    else:
        phase = "조정 진행 · 관망 및 시차 대기 구간"

    scenarios = [
        {
            "id": "base",
            "name": "기본 시나리오",
            "prob": 55,
            "trough_ym": tr_base["ym"],
            "trough_ko": fmt_ym_ko(tr_base["ym"]),
            "trough_price": tr_base["price"],
            "add_drop_pct": tr_base["chg_from_now"],
            "assumption": "한은 2027 Q1 3.25% 동결(정점) · 11월 인상 시차 반영 후 봄 입주절벽 전세 바닥 지지",
        },
        {
            "id": "bull",
            "name": "조기반등 시나리오",
            "prob": 20,
            "trough_ym": tr_bull["ym"],
            "trough_ko": fmt_ym_ko(tr_bull["ym"]),
            "trough_price": tr_bull["price"],
            "add_drop_pct": tr_bull["chg_from_now"],
            "assumption": "물가 2.2% 조기 둔화 · Q2 인하 시그널 · 봄 전세난으로 실수요 매매 조기 전환",
        },
        {
            "id": "bear",
            "name": "조정연장 시나리오",
            "prob": 25,
            "trough_ym": tr_bear["ym"],
            "trough_ko": fmt_ym_ko(tr_bear["ym"]),
            "trough_price": tr_bear["price"],
            "add_drop_pct": tr_bear["chg_from_now"],
            "assumption": "물가 재자극으로 한은 3.50% 추가 인상 + 스트레스 DSR 강화로 하반기까지 약세 연장",
        },
    ]

    return {
        "key": m.key,
        "label": m.label,
        "region": m.region,
        "area": m.area,
        "count": m.count,
        "now_price_eok": round(m.avg_price_eok, 2),
        "composite_score": composite_now,
        "phase": phase,
        "best_month_ym": best_pt["ym"],
        "best_month_ko": fmt_ym_ko(best_pt["ym"]),
        "best_month_score": best_pt["score"],
        "window_start_ym": win_start,
        "window_end_ym": win_end,
        "window_ko": f"{fmt_ym_ko(win_start)} ~ {fmt_ym_ko(win_end)}",
        "base_trough_ko": fmt_ym_ko(tr_base["ym"]),
        "base_trough_price": tr_base["price"],
        "expected_add_drop_pct": tr_base["chg_from_now"],
        "weighted_add_drop_pct": tr_w["chg_from_now"],
        "rebound_12m_pct": rebound_12m_pct,
        "jeonse_ratio_now": round(m.jeonse_ratio_now, 1) if m.jeonse_ratio_now is not None else None,
        "jeonse_ratio_yoy_pp": round(m.jeonse_ratio_yoy_pp, 1) if m.jeonse_ratio_yoy_pp is not None else None,
        "factors": factors,
        "scenarios": scenarios,
        "path": weighted,
        "buy_scores": buy_scores,
        "triggers": {
            "to_bull": "서울 59㎡ 매물 2주 연속 감소(강동→송파·강남 확산) & 고정 주담대 4.0%대 진입",
            "to_bear": "서울 59㎡ 매물 5,200건 돌파 & 한은 2027 Q1 3.50% 추가 인상(또는 고정 주담대 4.7%↑)",
        },
    }


def district_timing_clock(
    district_rows: list[dict[str, Any]], *, base_trough_ym: str, region: str
) -> list[dict[str, Any]]:
    """Rank districts by bottom-leading readiness (선행 바닥 vs 본격 바닥 vs 후행 대기)."""
    try:
        by, bm = map(int, base_trough_ym.split("-"))
        base_d = date(by, bm, 1)
    except Exception:
        base_d = date(2027, 4, 1)

    ranked = []
    for r in district_rows:
        dd = abs(min(0.0, float(r.get("peak", 0.0))))
        below = float(r.get("belowPct", 50.0))
        sup_d = int(r.get("supD", 0))
        # Districts with deeper drawdown + high below-deal % + shrinking supply lead the bottom!
        lead_score = round(
            _clamp(dd * 4.2 + (below - 30.0) * 0.45 + (14.0 if sup_d < 0 else (-6.0 if sup_d > 30 else 0.0))),
            1,
        )
        if lead_score >= 66:
            offset = -1
            tier = "선행 바닥권"
        elif lead_score >= 44:
            offset = 0
            tier = "본격 바닥권"
        else:
            offset = 1
            tier = "후행 조정권"
        if region == "gyeonggi" and offset < 0:
            offset = 0  # Gyeonggi lags Seoul core slightly
        y1, m1 = _add_months(base_d, max(0, offset) - 1 if offset < 0 else offset)
        y2, m2 = _add_months(date(y1, m1, 1), 2)
        ranked.append(
            {
                "district": r["d"],
                "avg": r["avg"],
                "peak": r["peak"],
                "belowPct": r["belowPct"],
                "supD": sup_d,
                "lead_score": lead_score,
                "tier": tier,
                "window": f"{y1 % 100:02d}.{m1:02d}~{y2 % 100:02d}.{m2:02d}",
            }
        )
    ranked.sort(key=lambda x: -x["lead_score"])
    return ranked


def backtest_sanity_check(index_points: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Retrospective monthly check using true intra-month peaks on our 8-month real Seoul 59㎡ index."""
    if len(index_points) < 3:
        return []
    by_ym: dict[str, list[dict[str, Any]]] = {}
    for p in index_points:
        by_ym.setdefault(p["date"][:7], []).append(p)
    months = sorted(by_ym)
    peak_so_far = 0.0
    out = []
    for i, ym in enumerate(months):
        grp = by_ym[ym]
        hi_pt = max(grp, key=lambda x: x["mean"])
        end_pt = grp[-1]
        hi_eok = round(hi_pt["mean"] / 10000.0, 2)
        end_eok = round(end_pt["mean"] / 10000.0, 2)
        peak_so_far = max(peak_so_far, hi_eok)
        dd = round(((end_eok / peak_so_far) - 1.0) * 100.0, 2) if peak_so_far else 0.0
        prev_eok = round(by_ym[months[i - 1]][-1]["mean"] / 10000.0, 2) if i > 0 else end_eok
        mom = round(((end_eok / prev_eok) - 1.0) * 100.0, 2) if prev_eok else 0.0
        if hi_eok >= peak_so_far and mom >= 0.8:
            signal, tone = f"고점 경계 (장중 {hi_eok:.2f}억)", "warn"
        elif dd <= -4.5 and mom <= -0.8:
            signal, tone = "급매 축적 (바닥 접근)", "buy"
        elif mom < -0.3:
            signal, tone = "조정 진행", "cool"
        else:
            signal, tone = "중립 횡보", "flat"
        out.append({"ym": ym, "mean": end_eok, "peak_hi": hi_eok, "dd": dd, "mom": mom, "signal": signal, "tone": tone})
    return out
