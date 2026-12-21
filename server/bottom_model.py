"""Quantitative 8-Factor Bottom-Timing & Buying-Window Prediction Model (v3).

Calibrated against the live Railway dataset (Seoul 59/84㎡ + Gyeonggi Top 100 59/84㎡)
and late-2026 Korean/US macro, real-estate tax policy, and registered rental landlord
(주택임대사업자 / 주임사) expiration dynamics:
  1) 8-Factor Bottom-Proximity Score (0~100):
     - F1 호가·실거래 괴리 (18%)
     - F2 고점 조정 깊이 (14%)
     - F3 매물 정점·감속 (14%)
     - F4 금리·대출 시차 (14%)
     - F5 세제 매도 압력 · 6/1 보유세 기준일 (13%)
     - F6 주임사 만기 물량 · 12/31 일몰 (10%)
     - F7 공급절벽·실측 전세가율 (11%)
     - F8 M2·GDP 유동성 (6%)
  2) Equilibrium-anchored 18-month forward monthly trajectories under Base (55%) /
     Bull (20%) / Bear (25%) scenarios WITH explicit calendar shocks:
     - 2027.03~05 pre-June-1 holding-tax (종부세 70~80% · 공시가 +18~29%) selling peak
     - 2027.06 post-cutoff listing pull-back relief
     - 2027.09~11 pre-Dec-31 주임사 양도세 중과배제 일몰 2nd-wave overhang (W-bottom risk)
  3) Monthly Buying-Attractiveness Score & concrete optimal primary window + 2nd dip watch.
  4) Per-district leading/lagging bottom timing comparison (highlighting 강남3구 주임사 33%).
  5) True intra-month peak retrospective sanity check on the 8-month Seoul 59㎡ index.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import date
from typing import Any

MODEL_VERSION = "v3-8factor"
GANGNAM3_DISTRICTS = {"송파구", "강남구", "서초구"}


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
        parts = ym_str.split("-")
        y, m = int(parts[0]), int(parts[1])
        return max(0, (today.year - y) * 12 + (today.month - m))
    except Exception:
        return 1


def _months_until_date(today: date, iso_str: str) -> int:
    try:
        parts = iso_str.split("-")
        y, m = int(parts[0]), int(parts[1])
        return (y - today.year) * 12 + (m - today.month)
    except Exception:
        return 6


def fmt_ym_ko(ym: str) -> str:
    y, mo = ym.split("-")
    return f"{int(y)}년 {int(mo)}월"


def evaluate_market(m: MarketInput, macro: dict[str, Any], today: date) -> dict[str, Any]:
    """Compute 8-factor score, calendar-shock 18M 3-scenario paths, and buying windows."""
    is_seoul = m.region == "seoul"
    is_84 = m.area == "84"
    tax_cfg = macro.get("tax") or {}
    rl_cfg = macro.get("rental_landlord") or {}

    # ── 1. Eight Empirical & Structural Factors (each 0..100 = closer to durable bottom) ──

    # F1: Real-deal discount & bargain breadth (18%)
    f1_breadth = _clamp((m.below_deal_pct - 25.0) / 55.0 * 75.0, 0, 75)
    f1_depth = _clamp((-m.avg_gap_pct + 1.0) / 6.0 * 25.0, 0, 25)
    f1_score = round(_clamp(f1_breadth + f1_depth), 1)
    f1_status = "급매 포화" if f1_score >= 68 else "할인 확산" if f1_score >= 48 else "관망 보합"

    # F2: Peak drawdown depth vs rate+tax tightening norm (14%)
    norm_depth = 14.5 if is_seoul else 9.0
    drawdown = abs(min(0.0, m.avg_from_peak_pct))
    f2_score = round(_clamp((drawdown / norm_depth) * 86.0), 1)
    f2_status = "깊은 조정" if f2_score >= 62 else "중간 조정" if f2_score >= 38 else "초기 숨고르기"

    # F3: Listing inventory velocity & 2nd-derivative deceleration (14%)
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

    # F4: Rate & credit transmission cycle (14%)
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

    # F5 (NEW): Real-Estate Tax Policy Selling Overhang & June-1 Cutoff (13%)
    cutoff_iso = str(tax_cfg.get("holding_tax_cutoff", "2027-06-01"))
    m_to_tax = _months_until_date(today, cutoff_iso)
    gongsi_pct = float(tax_cfg.get("gongsi_seoul_pct", 18.2))
    fair_multi = int(tax_cfg.get("jongbu_fair_ratio_2027_multi", 80))
    fair_nonres = int(tax_cfg.get("jongbu_fair_ratio_2027_nonres", 70))
    if m_to_tax <= 0:
        f5_raw = 84.0 if is_seoul else 88.0
        f5_status = "6/1 기준일 통과(완화)"
    elif m_to_tax <= 2:
        f5_raw = 64.0 + (2 - m_to_tax) * 7.0 + (0.0 if is_seoul else 10.0)
        f5_status = "절세 급매 정점"
    else:
        # Still months before June 1 cutoff -> high tax overhang ahead in Seoul (especially 84㎡)
        seoul_pen = 18.0 + (5.0 if is_84 else 0.0) + max(0.0, gongsi_pct - 12.0) * 0.6
        f5_raw = (58.0 - seoul_pen) if is_seoul else 56.0
        f5_status = "6/1 절세매물 대기" if is_seoul else "간접 세제 영향"
    f5_score = round(_clamp(f5_raw), 1)

    # F6 (NEW): Registered Rental Landlord (주임사) Expiration Supply & Dec-31 Sunset (10%)
    sunset_iso = str(rl_cfg.get("yangdo_exempt_sunset", "2027-12-31"))
    m_to_sunset = _months_until_date(today, sunset_iso)
    exp_2026 = int(rl_cfg.get("seoul_exp_2026", 22822))
    exp_2027 = int(rl_cfg.get("seoul_exp_2027", 7800))
    gn3_share = int(rl_cfg.get("gangnam3_share_pct", 33))
    if m_to_sunset <= 0:
        f6_raw = 88.0
        f6_status = "일몰 종료(물량 소멸)"
    elif m_to_sunset <= 3:
        f6_raw = 66.0 + (3 - m_to_sunset) * 5.0 if is_seoul else 78.0
        f6_status = "막차 일몰 매도 정점" if is_seoul else "간접 영향"
    else:
        # 2026 wave (22,822) is mostly on market now, while 2027.12.31 sunset creates 2nd-wave overhang
        f6_raw = (45.0 if not is_84 else 48.0) if is_seoul else 64.0
        f6_status = "26년 적체+27말 일몰" if is_seoul else "직접 물량 제한"
    f6_score = round(_clamp(f6_raw), 1)

    # F7: 2027 Supply cliff & live DB Jeonse-ratio floor (11%)
    sup_cliff_ratio = 1.0 - (
        float(macro.get("seoul_supply_2027", 20000)) / max(float(macro.get("seoul_supply_norm", 40000)), 1.0)
    )
    jr_yoy = m.jeonse_ratio_yoy_pp if m.jeonse_ratio_yoy_pp is not None else 3.2
    jr_now = m.jeonse_ratio_now if m.jeonse_ratio_now is not None else float(macro.get("kb_jeonse_ratio_seoul", 50.4))
    f7_raw = 34.0 + sup_cliff_ratio * 40.0 + _clamp(jr_yoy * 3.4, -10.0, 26.0) + (5.0 if jr_now >= 45.0 else 0.0)
    if not is_seoul:
        f7_raw -= 6.0
    f7_score = round(_clamp(f7_raw), 1)
    f7_status = "강한 전세·공급 바닥" if f7_score >= 70 else "전세 하방 지지"

    # F8: Liquidity (M2) & real GDP income cushion (6%)
    gdp = float(macro.get("gdp_growth_pct", 3.5))
    m2_yoy = float(macro.get("m2_yoy_pct", 5.5))
    f8_score = round(_clamp(25.0 + gdp * 9.5 + m2_yoy * 4.5), 1)
    f8_status = "유동성·소득 견조" if f8_score >= 65 else "중립"

    weights = [0.18, 0.14, 0.14, 0.14, 0.13, 0.10, 0.11, 0.06]
    factor_scores = [f1_score, f2_score, f3_score, f4_score, f5_score, f6_score, f7_score, f8_score]
    composite_now = round(sum(w * s for w, s in zip(weights, factor_scores)), 1)

    factors = [
        {
            "id": "discount",
            "name": "호가·실거래 괴리",
            "weight": 18,
            "score": f1_score,
            "status": f1_status,
            "metric": f"실거래↓ {m.below_deal_pct:.0f}% · 평균 {m.avg_gap_pct:+.1f}%",
            "note": "매물 호가가 최근 실거래가를 하회할수록 매도자 가격 항복(바닥 근접) 신호",
        },
        {
            "id": "drawdown",
            "name": "고점 조정 깊이",
            "weight": 14,
            "score": f2_score,
            "status": f2_status,
            "metric": f"13M 고점 대비 {m.avg_from_peak_pct:.1f}%",
            "note": f"금리+세제 압박기 평균 조정폭(-{norm_depth:.0f}% 내외) 대비 진행률",
        },
        {
            "id": "inventory",
            "name": "매물 정점·감속",
            "weight": 14,
            "score": f3_score,
            "status": f3_status,
            "metric": f"6M {m.supply_6m_chg_pct:+.0f}% · 최근1M {m.supply_1m_chg_pct:+.1f}%",
            "note": "매물 증가 속도(2차 미분)가 꺾인 뒤 1~2개월 내 가격 저점 형성 경향",
        },
        {
            "id": "rates",
            "name": "금리·대출 시차",
            "weight": 14,
            "score": f4_score,
            "status": f4_status,
            "metric": f"한은 {macro['bok_base_rate']:.2f}% · 고정 {fixed_low:.2f}%~",
            "note": "11월 금리인상 충격은 3~6개월 시차(2027년 2~5월)로 매매가에 최대 반영",
        },
        {
            "id": "tax_policy",
            "name": "세제 압력 · 6/1 보유세",
            "weight": 13,
            "score": f5_score,
            "status": f5_status,
            "metric": f"공시가 +{gongsi_pct:.1f}% · 27종부 비거주{fair_nonres}%·다주택{fair_multi}%",
            "note": "양도세 중과 부활 + 2027 종부세 개편 회피 매물이 6/1 기준일 직전(3~5월) 집중 출회",
        },
        {
            "id": "rental_supply",
            "name": "주임사 만기 · 12/31 일몰",
            "weight": 10,
            "score": f6_score,
            "status": f6_status,
            "metric": f"26년 {exp_2026:,}호·27년 {exp_2027:,}호 · 강남3구 {gn3_share}%",
            "note": "2026년 2.28만 호 출회에 이어 2027.12.31 중과배제 일몰 전(9~11월) 2차 매물 출회 변수",
        },
        {
            "id": "supply_jeonse",
            "name": "공급절벽·전세바닥",
            "weight": 11,
            "score": f7_score,
            "status": f7_status,
            "metric": (
                f"실측 전세가율 {jr_now:.1f}% ({jr_yoy:+.1f}%p/1Y)"
                if m.jeonse_ratio_now is not None and m.jeonse_ratio_yoy_pp is not None
                else f"2027 입주 {macro['seoul_supply_2027']:,}호 (-50%)"
            ),
            "note": "주임사 전세 소멸 + 2027 입주절벽이 전세가율을 끌어올려 중기 하단을 지지",
        },
        {
            "id": "liquidity",
            "name": "M2·GDP 유동성",
            "weight": 6,
            "score": f8_score,
            "status": f8_status,
            "metric": f"GDP {gdp:.1f}% · M2 +{m2_yoy:.1f}%",
            "note": "견조한 실물 성장과 M2 유동성이 2022년식 패닉 급락 가능성을 제한",
        },
    ]

    # ── 2. Equilibrium-Anchored 18M Forward Simulator WITH Tax & 주임사 Calendar Shocks ──
    live_mom = _clamp(m.offer_1m_chg_pct, -2.6, 0.4)
    init_drift = max(-1.45, min(-0.22, live_mom * 0.55 - (0.12 if m.supply_1m_chg_pct > 4 else 0.0)))
    if not is_seoul:
        init_drift = max(-0.95, min(-0.22, init_drift - 0.10))

    season_map = {
        1: -0.08, 2: 0.02, 3: 0.10, 4: 0.08, 5: 0.02, 6: -0.04,
        7: -0.06, 8: 0.00, 9: 0.10, 10: 0.08, 11: -0.05, 12: -0.10,
    }
    floor_strength = (f7_score / 100.0) * (0.36 if is_seoul else 0.25) + (f8_score / 100.0) * 0.14
    existing_dd_cushion = min(0.24, drawdown / 50.0)

    # Exposure sensitivities to real-estate holding tax & 주임사 expiration waves
    tax_sens = (1.00 if is_84 else 0.86) if is_seoul else (0.42 if is_84 else 0.30)
    juimsa_sens = (0.90 if is_84 else 1.00) if is_seoul else 0.32

    def _calendar_shock(yy: int, mm: int, tax_mult: float, juimsa_mult: float) -> float:
        shock = 0.0
        # 2027-06-01 holding-tax (재산세·종부세) cutoff selling wave & post-cutoff relief
        if yy == 2027:
            tax_curve = {2: -0.10, 3: -0.26, 4: -0.44, 5: -0.50, 6: 0.30, 7: 0.22}
            shock += tax_curve.get(mm, 0.0) * tax_sens * tax_mult
            # 2027-12-31 주임사 양도세 중과배제 일몰 2nd-wave selling drag (Sep-Nov contract climax)
            j_curve = {9: -0.34, 10: -0.62, 11: -0.54, 12: -0.10}
            shock += j_curve.get(mm, 0.0) * juimsa_sens * juimsa_mult
        elif yy == 2028 and mm == 1:
            # Post-sunset relief once 주임사 tax-deadline selling ends
            shock += 0.26 * juimsa_sens * juimsa_mult
        return shock

    def simulate(
        *,
        rate_peak_m: int,
        rate_drag: float,
        rebound_mult: float,
        eq_target: float,
        region_lag: int,
        tax_mult: float,
        juimsa_mult: float,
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
            dist = t - peak_m
            sigma = 2.2 if dist <= 0 else 2.8
            rate_effect = -rate_drag * math.exp(-0.5 * (dist / sigma) ** 2)

            cal_effect = _calendar_shock(yy, mm, tax_mult, juimsa_mult)

            cliff_ramp = 1.0 / (1.0 + math.exp(-(t - (4.2 if is_seoul else 5.2)) / 1.8))
            eq_gap = eq_target - level
            val_pull = (eq_gap * 0.078) + (existing_dd_cushion * 0.20 if level < 100.0 else 0.0)
            support_effect = (floor_strength * cliff_ramp * (1.0 if level < eq_target else 0.25) + val_pull) * rebound_mult

            monthly_pct = 0.34 * cur_mom + rate_effect + cal_effect + support_effect + season_map[mm]
            monthly_pct = max(-1.95, min(0.95, monthly_pct))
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
    band_drag = 0.06 if (is_seoul and is_84) else 0.0

    # Base (55%): BOK holds 3.25% Q1; rate lag + 6/1 holding-tax climax -> May 2027 trough; 9~11월 주임사 일몰 2차 눌림목 후 회복
    path_base = simulate(
        rate_peak_m=3, rate_drag=0.92 + band_drag, rebound_mult=0.95,
        eq_target=101.8 if is_seoul else 101.0, region_lag=reg_lag,
        tax_mult=1.0, juimsa_mult=1.0,
    )
    # Bull (20%): Early CPI cooling + Q2 cut signal + strong spring jeonse shift absorbs tax/주임사 supply cleanly
    path_bull = simulate(
        rate_peak_m=2, rate_drag=0.80 + band_drag * 0.5, rebound_mult=1.18,
        eq_target=106.2 if is_seoul else 104.5, region_lag=reg_lag,
        tax_mult=0.70, juimsa_mult=0.55,
    )
    # Bear (25%): Extra Q1 hike to 3.50% + heavy 6/1 & 12/31 tax/주임사 dumping -> prolonged W-shaped double bottom into Q4 2027
    path_bear = simulate(
        rate_peak_m=6, rate_drag=1.02 + band_drag, rebound_mult=0.72,
        eq_target=96.2 if is_seoul else 96.0, region_lag=reg_lag,
        tax_mult=1.18, juimsa_mult=1.28,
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
        timing_bonus = 10.0 if -1 <= dt_from_base <= 1 else (3.0 if dt_from_base == -2 else (-6.0 if dt_from_base >= 4 else 0.0))
        # Slight bonus in 2027-09..11 if price is still near trough (2nd 주임사 sunset opportunity)
        sunset_bonus = 4.0 if (is_seoul and p["ym"] in ("2027-10", "2027-11") and p["idx"] <= w_min_idx + 1.8) else 0.0
        sc_prox = (
            0.55 * math.exp(-0.5 * ((p["t"] - tr_base["t"]) / 1.8) ** 2)
            + 0.20 * math.exp(-0.5 * ((p["t"] - tr_bull["t"]) / 1.5) ** 2)
            + 0.25 * math.exp(-0.5 * ((p["t"] - tr_bear["t"]) / 2.2) ** 2)
        )
        score = round(_clamp(price_attr * 0.62 + sc_prox * 38.0 + timing_bonus + sunset_bonus, 12.0, 98.0), 1)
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
    elif composite_now >= 52:
        phase = "조정 후반 · 6/1 절세 급매 탐색 구간"
    else:
        phase = "세제·금리 소화 중 · 시차 분할 대기"

    calendar_events = [
        {
            "ym": "2027-06",
            "short": "6/1 보유세",
            "color": "#D97706",
            "desc": "2027 재산세·종부세 과세기준일 (직전 3~5월 절세 급매 피크 → 직후 매물 감소)",
        },
        {
            "ym": "2027-12",
            "short": "12/31 주임사",
            "color": "#E11D48",
            "desc": "등록임대 양도세 중과배제 일몰 (직전 9~11월 막차 매물 → 2차 눌림목/쌍바닥 변수)",
        },
    ]

    scenarios = [
        {
            "id": "base",
            "name": "기본 시나리오",
            "prob": 55,
            "trough_ym": tr_base["ym"],
            "trough_ko": fmt_ym_ko(tr_base["ym"]),
            "trough_price": tr_base["price"],
            "add_drop_pct": tr_base["chg_from_now"],
            "assumption": "한은 3.25% 정점 동결 · 6/1 보유세 절세 매물 피크(4~5월)로 1차 저점 형성 후, 9~11월 주임사 일몰 눌림목을 거쳐 입주절벽 회복",
        },
        {
            "id": "bull",
            "name": "조기반등 시나리오",
            "prob": 20,
            "trough_ym": tr_bull["ym"],
            "trough_ko": fmt_ym_ko(tr_bull["ym"]),
            "trough_price": tr_bull["price"],
            "add_drop_pct": tr_bull["chg_from_now"],
            "assumption": "물가 2.2% 조기 둔화 · Q2 인하 시그널 + 봄 전세난으로 실수요가 6/1·주임사 절세 매물을 빠르게 흡수하며 조기 반등",
        },
        {
            "id": "bear",
            "name": "조정연장 (W자 쌍바닥)",
            "prob": 25,
            "trough_ym": tr_bear["ym"],
            "trough_ko": fmt_ym_ko(tr_bear["ym"]),
            "trough_price": tr_bear["price"],
            "add_drop_pct": tr_bear["chg_from_now"],
            "assumption": "한은 3.50% 추가 인상 + 6/1 보유세 매도에 이어 9~11월 주임사 일몰 막차 매물이 겹치며 하반기 W자 쌍바닥 형성",
        },
    ]

    secondary_window_ko = "2027년 9월 ~ 2027년 11월"
    w_bottom_note = (
        "1차 핵심 바닥은 6/1 보유세 기준일 직전(4~5월)이나, 강남3구 등 주임사 집중 단지는 2027.12.31 양도세 중과배제 일몰 직전(9~11월) 2차 막차 급매(W자 눌림목)가 한 번 더 출회할 수 있어 2회 분할 매수 전략이 유리합니다."
        if is_seoul
        else "경기권은 서울 대비 종부세·주임사 직접 물량 비중이 낮아 6/1·12/31 세제 충격은 완만하나, 서울 상급지 조정에 1~2개월 후행하는 특성이 있어 2027년 중반 분할 매수가 적합합니다."
    )

    return {
        "model_version": MODEL_VERSION,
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
        "secondary_window_ko": secondary_window_ko,
        "w_bottom_note": w_bottom_note,
        "calendar_events": calendar_events,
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
            "to_bull": "6/1 보유세 기준일 이전 매물 2주 연속 감소(강동→송파·강남 확산) & 고정 주담대 4.0%대 진입",
            "to_bear": "한은 2027 Q1 3.50% 추가 인상 + 27년 하반기 주임사 일몰 막차 매물로 서울 59㎡ 매물 5,400건 재돌파",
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
        base_d = date(2027, 5, 1)

    ranked = []
    for r in district_rows:
        dd = abs(min(0.0, float(r.get("peak", 0.0))))
        below = float(r.get("belowPct", 50.0))
        sup_d = int(r.get("supD", 0))
        full_name = str(r.get("full") or r.get("d") or "")
        is_gn3 = full_name in GANGNAM3_DISTRICTS or r.get("d") in GANGNAM3_DISTRICTS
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
        y1, m1 = _add_months(base_d, offset - 1)
        y2, m2 = _add_months(base_d, offset + 1)
        ranked.append(
            {
                "district": r["d"],
                "avg": r["avg"],
                "peak": r["peak"],
                "belowPct": r["belowPct"],
                "supD": sup_d,
                "lead_score": lead_score,
                "tier": tier,
                "juimsa_heavy": is_gn3,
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
