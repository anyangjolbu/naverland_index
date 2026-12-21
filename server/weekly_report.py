"""Live Weekly Real Estate Report + Bottom-Timing Model payload builder.

Aggregates all 4 live market pools (Seoul 59/84㎡, Gyeonggi Top 100 59/84㎡), live DB
jeonse-to-offer ratios, 234-day index trajectory, macro indicators, and the 6-factor
bottom-timing model into a fast, TTL-cached JSON payload for ``GET /api/weekly-report``.
"""

from __future__ import annotations

import collections
import sqlite3
import statistics
import threading
import time
from datetime import date, datetime
from typing import Any

from . import bottom_model, macro_data, queries
from .bottom_model import MarketInput
from .models import KST

_CACHE_LOCK = threading.Lock()
_CACHE: dict[str, Any] = {"ts": 0.0, "db": None, "payload": None}
CACHE_TTL_SEC = 300.0  # 5 min TTL, explicitly invalidated after sweeps


def invalidate_cache() -> None:
    with _CACHE_LOCK:
        _CACHE["ts"] = 0.0
        _CACHE["payload"] = None


def _jeonse_ratios(conn: sqlite3.Connection, region: str, area_band: str) -> tuple[float | None, float | None, dict[str, float]]:
    """Compute live mean jeonse/offer ratio (%), 1Y change (%p), and per-district mean from monthly_prices."""
    rows = conn.execute(
        """
        SELECT c.complex_no, c.district, m.ym, MIN(m.jeonse) AS jeonse, MIN(m.offer_min) AS offer_min
          FROM monthly_prices m
          JOIN unit_types u ON u.id = m.unit_type_id
          JOIN complexes c ON c.complex_no = u.complex_no
         WHERE c.region = ? AND u.area_band = ?
           AND m.jeonse IS NOT NULL AND m.jeonse > 0
           AND m.offer_min IS NOT NULL AND m.offer_min > 0
           AND (u.mixed_area = 0 OR NOT EXISTS (
                SELECT 1 FROM unit_types u2
                 WHERE u2.complex_no = u.complex_no AND u2.area_band = u.area_band AND u2.mixed_area = 0
           ))
         GROUP BY c.complex_no, m.ym
         ORDER BY c.complex_no, m.ym
        """,
        (region, area_band),
    ).fetchall()
    by_cx: dict[str, list[tuple[str, str, float]]] = collections.defaultdict(list)
    for r in rows:
        ratio = (float(r["jeonse"]) / float(r["offer_min"])) * 100.0
        if 15.0 <= ratio <= 95.0:
            by_cx[r["complex_no"]].append((r["district"], r["ym"], ratio))

    now_vals: list[float] = []
    yoy_deltas: list[float] = []
    by_dist: dict[str, list[float]] = collections.defaultdict(list)
    for pts in by_cx.values():
        dist, _, cur_r = pts[-1]
        now_vals.append(cur_r)
        by_dist[dist].append(cur_r)
        if len(pts) >= 7:
            old_r = pts[max(0, len(pts) - 13)][2]
            yoy_deltas.append(cur_r - old_r)

    mean_now = round(statistics.mean(now_vals), 1) if now_vals else None
    mean_yoy = round(statistics.mean(yoy_deltas), 1) if yoy_deltas else None
    dist_map = {d: round(statistics.mean(vs), 1) for d, vs in by_dist.items() if vs}
    return mean_now, mean_yoy, dist_map


def _shorten_district(d: str) -> str:
    for prefix in ("성남시 ", "수원시 ", "용인시 ", "안양시 ", "화성시 ", "고양시 ", "부천시 ", "안산시 "):
        if d.startswith(prefix):
            return d[len(prefix):]
    return d


def _make_pulse(listings: list[dict[str, Any]]) -> dict[str, Any]:
    if not listings:
        return {"dates": [], "offer": [], "deal": [], "supply": [], "vol": []}
    raw_dates = listings[0]["trend"]["dates"]
    n_pts = len(raw_dates)
    idxs = list(range(0, n_pts, 2))
    if n_pts - 1 not in idxs:
        idxs.append(n_pts - 1)
    return {
        "dates": [raw_dates[i] for i in idxs],
        "offer": [round(statistics.mean(x["trend"]["offer"][i] for x in listings), 2) for i in idxs],
        "deal": [round(statistics.mean(x["trend"]["deal"][i] for x in listings), 2) for i in idxs],
        "supply": [sum(x["trend"]["supply"][i] for x in listings) for i in idxs],
        "vol": [sum(x["trend"]["vol"][i] for x in listings) for i in idxs],
    }


def _dist_rows(listings: list[dict[str, Any]], jr_map: dict[str, float], top_n: int = 10) -> list[dict[str, Any]]:
    by_d: dict[str, list[dict[str, Any]]] = collections.defaultdict(list)
    for x in listings:
        by_d[x["district"]].append(x)
    rows = []
    for d, items in by_d.items():
        if len(items) < 2 and len(by_d) > 8:
            continue
        ps = [x["price"] for x in items]
        gaps = [x["gap_pct"] for x in items if x.get("gap_pct") is not None]
        pks = [x["from_peak_pct"] for x in items]
        rows.append(
            {
                "d": _shorten_district(d),
                "full": d,
                "n": len(items),
                "avg": round(statistics.mean(ps) / 10000.0, 2),
                "med": round(statistics.median(ps) / 10000.0, 2),
                "peak": round(statistics.mean(pks), 1),
                "gap": round(statistics.mean(gaps), 1) if gaps else 0.0,
                "belowPct": round(100 * sum(1 for g in gaps if g < 0) / len(gaps)) if gaps else 0,
                "sup": sum(x["total_count"] for x in items),
                "supD": sum(int(x.get("supply_delta") or 0) for x in items),
                "jr": jr_map.get(d),
            }
        )
    rows.sort(key=lambda r: -r["avg"])
    return rows[:top_n]


def _cohorts(listings: list[dict[str, Any]]) -> list[dict[str, Any]]:
    buckets: dict[str, list[dict[str, Any]]] = {"2020+ 신축": [], "2008~19 준신축": [], "~2007 구축": []}
    for x in listings:
        yr = x.get("build_year")
        if not yr:
            continue
        if yr >= 2020:
            buckets["2020+ 신축"].append(x)
        elif yr >= 2008:
            buckets["2008~19 준신축"].append(x)
        else:
            buckets["~2007 구축"].append(x)
    out = []
    for label, items in buckets.items():
        if not items:
            continue
        gaps = [x["gap_pct"] for x in items if x.get("gap_pct") is not None]
        out.append(
            {
                "label": label,
                "n": len(items),
                "avg": round(statistics.mean(x["price"] for x in items) / 10000.0, 2),
                "peak": round(statistics.mean(x["from_peak_pct"] for x in items), 1),
                "gap": round(statistics.mean(gaps), 1) if gaps else 0.0,
            }
        )
    return out


def _scatter_pts(listings: list[dict[str, Any]], reg_tag: str, limit: int) -> list[dict[str, Any]]:
    valid = [
        x
        for x in listings
        if x.get("gap_pct") is not None
        and -25 <= x["gap_pct"] <= 15
        and -32 <= x["from_peak_pct"] <= 0
    ]
    valid.sort(key=lambda x: (x["rank"], -x["households"]))
    return [
        {
            "name": x["name"],
            "d": _shorten_district(x["district"]),
            "p": round(x["price"] / 10000.0, 2),
            "pk": round(x["from_peak_pct"], 1),
            "gp": round(x["gap_pct"], 1),
            "fl": x.get("floor_label") or "",
            "reg": reg_tag,
            "cno": x["complex_no"],
        }
        for x in valid[:limit]
    ]


def _top_bargains(listings: list[dict[str, Any]], n: int = 6) -> list[dict[str, Any]]:
    clean = [
        x
        for x in listings
        if x.get("gap_pct") is not None
        and -26 <= x["gap_pct"] <= -2.5
        and -32 <= x["from_peak_pct"] <= -4
        and x.get("floor_type") != "저층"
        and len(x.get("deals") or []) >= 1
    ]
    if len(clean) < 3:
        clean = [x for x in listings if x.get("gap_pct") is not None and x["gap_pct"] < 0]
    clean.sort(key=lambda x: (x["gap_pct"] * 0.6 + x["from_peak_pct"] * 0.4))
    return [
        {
            "name": x["name"],
            "d": f"{_shorten_district(x['district'])} {x['dong']}".strip(),
            "yr": x.get("build_year"),
            "hh": x["households"],
            "p": round(x["price"] / 10000.0, 2),
            "fl": x.get("floor_label") or "",
            "deal": round(x["last_deal"]["price"] / 10000.0, 2) if x.get("last_deal") else None,
            "gap": round(x["gap_pct"], 1),
            "peakP": round(x["peak_price"] / 10000.0, 2),
            "peak": round(x["from_peak_pct"], 1),
            "sup": x["total_count"],
            "cno": x["complex_no"],
            "rid": x["richgo_id"],
        }
        for x in clean[:n]
    ]


def _build_market_input(
    key: str,
    label: str,
    region: str,
    area: str,
    listings: list[dict[str, Any]],
    jr_now: float | None,
    jr_yoy: float | None,
) -> MarketInput | None:
    if not listings:
        return None
    ps = [x["price"] / 10000.0 for x in listings]
    gaps = [x["gap_pct"] for x in listings if x.get("gap_pct") is not None]
    pks = [x["from_peak_pct"] for x in listings]
    n_pts = len(listings[0]["trend"]["offer"])

    def avg_o(idx: int) -> float:
        i = max(0, min(n_pts - 1, idx))
        return statistics.mean(x["trend"]["offer"][i] for x in listings)

    def sum_s(idx: int) -> int:
        i = max(0, min(n_pts - 1, idx))
        return sum(x["trend"]["supply"][i] for x in listings)

    def sum_v(idx: int) -> int:
        i = max(0, min(n_pts - 1, idx))
        return sum(x["trend"]["vol"][i] for x in listings)

    o_now = avg_o(n_pts - 1)
    o_1m = avg_o(n_pts - 3) or o_now
    o_3m = avg_o(n_pts - 7) or o_now
    s_now = sum_s(n_pts - 1)
    s_1m = sum_s(n_pts - 3) or max(s_now, 1)
    s_2m = sum_s(n_pts - 5) or max(s_1m, 1)
    s_6m = sum_s(n_pts - 13) or max(s_now, 1)
    v_recent = sum_v(n_pts - 1) + sum_v(n_pts - 2)
    v_hist = [sum_v(i) + sum_v(max(0, i - 1)) for i in range(n_pts - 1, max(0, n_pts - 13), -2)]
    v_avg = statistics.mean(v_hist) if v_hist and statistics.mean(v_hist) > 0 else 1.0
    nb = [x["from_peak_pct"] for x in listings if (x.get("build_year") or 0) >= 2020]

    return MarketInput(
        key=key,
        label=label,
        region=region,
        area=area,
        count=len(listings),
        avg_price_eok=statistics.mean(ps),
        med_price_eok=statistics.median(ps),
        avg_from_peak_pct=statistics.mean(pks),
        below_deal_pct=(100.0 * sum(1 for g in gaps if g < 0) / len(gaps)) if gaps else 50.0,
        avg_gap_pct=statistics.mean(gaps) if gaps else 0.0,
        offer_1m_chg_pct=((o_now / o_1m) - 1.0) * 100.0 if o_1m else 0.0,
        offer_3m_chg_pct=((o_now / o_3m) - 1.0) * 100.0 if o_3m else 0.0,
        supply_now=s_now,
        supply_6m_chg_pct=((s_now / max(s_6m, 1)) - 1.0) * 100.0,
        supply_1m_chg_pct=((s_now / max(s_1m, 1)) - 1.0) * 100.0,
        supply_prev_1m_chg_pct=((s_1m / max(s_2m, 1)) - 1.0) * 100.0,
        vol_ratio=round(v_recent / v_avg, 2),
        jeonse_ratio_now=jr_now,
        jeonse_ratio_yoy_pp=jr_yoy,
        new_build_peak_pct=statistics.mean(nb) if nb else None,
    )


def build_weekly_report(
    conn: sqlite3.Connection,
    sweep: dict[str, Any],
    next_check_at: str | None,
    bootstrap_state: dict[str, Any] | None = None,
    *,
    db_key: str = "default",
    use_cache: bool = True,
) -> dict[str, Any]:
    """Build or return cached full Weekly Report + Bottom-Timing Model JSON."""
    now_ts = time.monotonic()
    if use_cache:
        with _CACHE_LOCK:
            if _CACHE["payload"] is not None and _CACHE["db"] == db_key and (now_ts - _CACHE["ts"]) < CACHE_TTL_SEC:
                return _CACHE["payload"]

    today = datetime.now(KST).date()
    iso_year, iso_week, _ = today.isocalendar()
    macro = macro_data.load_macro(conn)

    # Pull all 4 live market buckets
    d_s59 = queries.mobile_dashboard(conn, sweep, next_check_at, bootstrap_state, region="seoul", area="59")
    d_s84 = queries.mobile_dashboard(conn, sweep, next_check_at, bootstrap_state, region="seoul", area="84")
    d_g59 = queries.mobile_dashboard(conn, sweep, next_check_at, bootstrap_state, region="gyeonggi", area="59")
    d_g84 = queries.mobile_dashboard(conn, sweep, next_check_at, bootstrap_state, region="gyeonggi", area="84")

    pools = [
        ("s59", "서울 59㎡", "seoul", "59", d_s59["listings"]),
        ("s84", "서울 84㎡", "seoul", "84", d_s84["listings"]),
        ("g59", "경기 59㎡", "gyeonggi", "59", d_g59["listings"]),
        ("g84", "경기 84㎡", "gyeonggi", "84", d_g84["listings"]),
    ]

    models: dict[str, Any] = {}
    markets4: list[dict[str, Any]] = []
    districts: dict[str, list[dict[str, Any]]] = {}
    dist_clock: dict[str, list[dict[str, Any]]] = {}
    colors = {"s59": "#2563EB", "s84": "#1D4ED8", "g59": "#059669", "g84": "#047857"}

    for key, label, reg, band, listings in pools:
        jr_now, jr_yoy, jr_dist = _jeonse_ratios(conn, reg, band)
        d_rows = _dist_rows(listings, jr_dist, top_n=8 if reg == "seoul" else 10)
        districts[key] = d_rows
        mi = _build_market_input(key, label, reg, band, listings, jr_now, jr_yoy)
        if mi is not None:
            eval_res = bottom_model.evaluate_market(mi, macro, today)
            models[key] = eval_res
            markets4.append(
                {
                    "key": key,
                    "name": label,
                    "n": mi.count,
                    "avg": round(mi.avg_price_eok, 2),
                    "med": round(mi.med_price_eok, 2),
                    "peak": round(mi.avg_from_peak_pct, 1),
                    "below": round(mi.below_deal_pct),
                    "jr": jr_now,
                    "jr_yoy": jr_yoy,
                    "col": colors[key],
                    "best_ym": eval_res["best_month_ko"],
                    "window_ko": eval_res["window_ko"],
                }
            )
            dist_clock[key] = bottom_model.district_timing_clock(
                d_rows, base_trough_ym=eval_res["scenarios"][0]["trough_ym"], region=reg
            )

    # Index trajectory (sampled cleanly + peak + start + end)
    idx_pts = d_s59["index_series"]["points"]
    index_series: list[dict[str, Any]] = []
    index_now: dict[str, Any] = {}
    if idx_pts:
        peak_i = max(range(len(idx_pts)), key=lambda i: idx_pts[i]["mean"])
        step = max(1, len(idx_pts) // 24)
        keep = set(range(0, len(idx_pts), step)) | {0, peak_i, len(idx_pts) - 1}
        hike_dates = {"2026-07": "7월↑", "2026-08": "8월↑", "2026-11": "11월↑"}
        marked_hikes: set[str] = set()
        for i in sorted(keep):
            p = idx_pts[i]
            ym = p["date"][:7]
            hike_lbl = None
            if ym in hike_dates and ym not in marked_hikes and int(p["date"][8:10]) >= 15:
                hike_lbl = hike_dates[ym]
                marked_hikes.add(ym)
            index_series.append(
                {
                    "d": p["date"][5:].replace("-", "/"),
                    "full": p["date"],
                    "mean": round(p["mean"] / 10000.0, 2),
                    "med": round(p["median"] / 10000.0, 2),
                    "lvl": p["level"],
                    "is_peak": i == peak_i,
                    "hike": hike_lbl,
                }
            )
        cur_p = idx_pts[-1]
        wk_p = idx_pts[max(0, len(idx_pts) - 8)]
        m1_p = idx_pts[max(0, len(idx_pts) - 31)]
        index_now = {
            "date": cur_p["date"],
            "days": len(idx_pts),
            "mean": round(cur_p["mean"] / 10000.0, 2),
            "med": round(cur_p["median"] / 10000.0, 2),
            "level": cur_p["level"],
            "peak_mean": round(idx_pts[peak_i]["mean"] / 10000.0, 2),
            "peak_date": idx_pts[peak_i]["date"],
            "from_peak": round(((cur_p["mean"] / idx_pts[peak_i]["mean"]) - 1.0) * 100.0, 2),
            "chg_1w": round(((cur_p["level"] / wk_p["level"]) - 1.0) * 100.0, 2) if wk_p["level"] else 0.0,
            "chg_1m": round(((cur_p["level"] / m1_p["level"]) - 1.0) * 100.0, 2) if m1_p["level"] else 0.0,
        }

    # Seocho 4 tracked + user's watched complexes
    s59_by_name = {x["name"]: x for x in d_s59["listings"]}
    s84_by_name = {x["name"]: x for x in d_s84["listings"]}
    featured_names = ["디에이치방배", "방배롯데캐슬아르떼", "서초교대e편한세상", "래미안서초스위트"]
    seocho4 = []
    for nm in featured_names:
        x59 = s59_by_name.get(nm)
        x84 = s84_by_name.get(nm)
        if not (x59 or x84):
            continue
        base_x = x59 or x84
        assert base_x is not None
        row: dict[str, Any] = {
            "name": nm,
            "dong": base_x["dong"],
            "yr": base_x.get("build_year"),
            "hh": base_x["households"],
            "cno": base_x["complex_no"],
        }
        for tag, x in (("a59", x59), ("a84", x84)):
            if x:
                row[tag] = {
                    "p": round(x["price"] / 10000.0, 2),
                    "fl": x.get("floor_label") or "",
                    "ft": x.get("floor_type") or "",
                    "gap": round(x["gap_pct"], 1) if x.get("gap_pct") is not None else None,
                    "peak": round(x["from_peak_pct"], 1),
                    "sup": x["total_count"],
                }
        seocho4.append(row)

    # Combined Seoul below-deal summary
    seoul_gaps = [x["gap_pct"] for x in (d_s59["listings"] + d_s84["listings"]) if x.get("gap_pct") is not None]
    seoul_below_cnt = sum(1 for g in seoul_gaps if g < 0)
    seoul_below_pct = round(100.0 * seoul_below_cnt / len(seoul_gaps), 1) if seoul_gaps else 0.0
    s59_pulse = _make_pulse(d_s59["listings"])
    s59_sup_now = s59_pulse["supply"][-1] if s59_pulse["supply"] else 0
    s59_sup_jun = s59_pulse["supply"][len(s59_pulse["supply"]) // 2] if len(s59_pulse["supply"]) >= 4 else max(s59_sup_now, 1)
    s59_sup_6m_pct = round(((s59_sup_now / max(s59_sup_jun, 1)) - 1.0) * 100.0, 1) if s59_sup_now else 0.0

    now_iso_str = datetime.now(KST).isoformat(timespec="seconds")
    issue_id = f"{iso_year}-W{iso_week:02d}"

    # Cross-check 강남3구 (송파·강남·서초) DB drawdown vs 주임사 33% concentration
    gn3_stats = []
    for drow in districts.get("s59", []):
        if drow["full"] in ("송파구", "강남구", "서초구"):
            gn3_stats.append(
                {
                    "district": drow["d"],
                    "avg59": drow["avg"],
                    "peak59": drow["peak"],
                    "below59": drow["belowPct"],
                    "sup59": drow["sup"],
                }
            )
    gn3_84_map = {r["full"]: r for r in districts.get("s84", [])}
    for row in gn3_stats:
        r84 = gn3_84_map.get(row["district"])
        if r84:
            row["avg84"] = r84["avg"]
            row["peak84"] = r84["peak"]
            row["sup84"] = r84["sup"]

    payload = {
        "issue_id": issue_id,
        "frozen": False,
        "model_version": bottom_model.MODEL_VERSION,
        "published_at": now_iso_str,
        "generated_at": now_iso_str,
        "as_of": today.isoformat(),
        "week_label": f"{iso_year}년 {today.month}월 {((today.day + date(today.year, today.month, 1).weekday()) // 7) + 1}주차 (W{iso_week:02d})",
        "title": "세제 삼중 압박 + 주임사 2.28만 호 출회: 6/1 보유세 1차 바닥과 12/31 일몰 쌍바닥 변수",
        "region_counts": d_s59["region_counts"],
        "macro": macro,
        "tax_analysis": macro.get("tax") or {},
        "rental_landlord": {
            **(macro.get("rental_landlord") or {}),
            "gangnam3_db_match": gn3_stats,
        },
        "headline": {
            "title": "세제 삼중 압박 + 주임사 2.28만 호 출회: 6/1 보유세 1차 바닥과 12/31 일몰 쌍바닥 변수",
            "seoul_below_pct": seoul_below_pct,
            "seoul_below_cnt": seoul_below_cnt,
            "seoul_gap_total": len(seoul_gaps),
            "s59_supply_now": s59_sup_now,
            "s59_supply_6m_pct": s59_sup_6m_pct,
            "primary_window": models["s59"]["window_ko"] if "s59" in models else "데이터 수집 중",
            "primary_best_month": models["s59"]["best_month_ko"] if "s59" in models else "—",
            "secondary_window": models["s59"]["secondary_window_ko"] if "s59" in models else "2027년 9월 ~ 2027년 11월",
            "gyeonggi_window": models["g84"]["window_ko"] if "g84" in models else "데이터 수집 중",
        },
        "index_now": index_now,
        "index_series": index_series,
        "backtest": bottom_model.backtest_sanity_check(idx_pts),
        "models": models,
        "district_clock": dist_clock,
        "markets4": markets4,
        "pulse": {
            "s59": s59_pulse,
            "s84": _make_pulse(d_s84["listings"]),
            "g84": _make_pulse(d_g84["listings"]),
        },
        "cohorts": {
            "s59": _cohorts(d_s59["listings"]),
            "s84": _cohorts(d_s84["listings"]),
        },
        "districts": districts,
        "scatter": {
            "59": _scatter_pts(d_s59["listings"], "seoul", 20) + _scatter_pts(d_g59["listings"], "gyeonggi", 12),
            "84": _scatter_pts(d_s84["listings"], "seoul", 20) + _scatter_pts(d_g84["listings"], "gyeonggi", 12),
        },
        "bargains": {
            "s59": _top_bargains(d_s59["listings"], 6),
            "s84": _top_bargains(d_s84["listings"], 6),
            "g84": _top_bargains(d_g84["listings"], 6),
            "g59": _top_bargains(d_g59["listings"], 5),
        },
        "seocho4": seocho4,
    }

    if use_cache:
        with _CACHE_LOCK:
            _CACHE["ts"] = now_ts
            _CACHE["db"] = db_key
            _CACHE["payload"] = payload
    return payload
