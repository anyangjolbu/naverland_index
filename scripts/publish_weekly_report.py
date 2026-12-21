"""Publish an immutable frozen Weekly Real Estate Report (`reports/YYYY-WXX.json`).

Usage:
  # Publish using live Railway database (default):
  python scripts/publish_weekly_report.py --issue 2026-W51

  # Overwrite an existing issue explicitly (e.g., when revising the current week):
  python scripts/publish_weekly_report.py --issue 2026-W51 --overwrite

  # Publish using local SQLite DB:
  python scripts/publish_weekly_report.py --issue 2026-W51 --local-db

This script NEVER runs automatically on crawls. Run it only when publishing a new weekly
issue, inspect the quantitative calibration printout, then commit & push `reports/YYYY-WXX.json`.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import date, datetime
from pathlib import Path
from typing import Any

import httpx

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from server import bottom_model, config, db, macro_data, queries, report_store, weekly_report
from server.models import KST

DEFAULT_RAILWAY_URL = "https://naverlandindex-production.up.railway.app"


def _default_issue_id(today: date) -> str:
    iso_year, iso_week, _ = today.isocalendar()
    return f"{iso_year}-W{iso_week:02d}"


def _build_from_railway(base_url: str, today: date, issue_id: str, title: str | None) -> dict[str, Any]:
    base = base_url.rstrip("/")
    print(f"[1/3] Railway 라이브 API 데이터 수집 중: {base}")
    with httpx.Client(timeout=40.0) as client:
        # Fetch live v2/v3 base payload (carries live DB jeonse ratios, index_series, districts, etc.)
        r_rep = client.get(f"{base}/api/weekly-report", params={"live": "true", "refresh": "true"})
        if r_rep.status_code != 200:
            r_rep = client.get(f"{base}/api/weekly-report", params={"refresh": "true"})
        r_rep.raise_for_status()
        remote_rep = r_rep.json()

        dashboards: dict[str, dict[str, Any]] = {}
        for key, reg, area in (
            ("s59", "seoul", "59"),
            ("s84", "seoul", "84"),
            ("g59", "gyeonggi", "59"),
            ("g84", "gyeonggi", "84"),
        ):
            r = client.get(f"{base}/api/mobile/dashboard", params={"region": reg, "area": area})
            r.raise_for_status()
            dashboards[key] = r.json()

    print("[2/3] 로컬 v3 8-팩터 모델 + 세제/주임사 거시 분석 결합 중...")
    macro = macro_data.load_macro(None)
    iso_year, iso_week, _ = today.isocalendar()
    now_iso_str = datetime.now(KST).isoformat(timespec="seconds")

    # Extract live DB jeonse ratios from remote report's markets4 & districts
    jr_by_key: dict[str, tuple[float | None, float | None]] = {}
    for mrow in remote_rep.get("markets4") or []:
        jr_by_key[mrow["key"]] = (mrow.get("jr"), mrow.get("jr_yoy"))

    jr_dist_by_key: dict[str, dict[str, float]] = {}
    for k, rows in (remote_rep.get("districts") or {}).items():
        jr_dist_by_key[k] = {
            (r.get("full") or r.get("d")): r["jr"]
            for r in rows
            if r.get("jr") is not None
        }

    pools = [
        ("s59", "서울 59㎡", "seoul", "59", dashboards["s59"]["listings"]),
        ("s84", "서울 84㎡", "seoul", "84", dashboards["s84"]["listings"]),
        ("g59", "경기 59㎡", "gyeonggi", "59", dashboards["g59"]["listings"]),
        ("g84", "경기 84㎡", "gyeonggi", "84", dashboards["g84"]["listings"]),
    ]

    models: dict[str, Any] = {}
    markets4: list[dict[str, Any]] = []
    districts: dict[str, list[dict[str, Any]]] = {}
    dist_clock: dict[str, list[dict[str, Any]]] = {}
    colors = {"s59": "#2563EB", "s84": "#1D4ED8", "g59": "#059669", "g84": "#047857"}

    for key, label, reg, band, listings in pools:
        jr_now, jr_yoy = jr_by_key.get(key, (None, None))
        jr_dist = jr_dist_by_key.get(key, {})
        d_rows = weekly_report._dist_rows(listings, jr_dist, top_n=8 if reg == "seoul" else 10)
        districts[key] = d_rows
        mi = weekly_report._build_market_input(key, label, reg, band, listings, jr_now, jr_yoy)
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

    # Cross-check 강남3구 (송파·강남·서초) DB drawdown vs 주임사 33% concentration
    gn3_stats = []
    gn3_84_map = {r["full"]: r for r in districts.get("s84", [])}
    for drow in districts.get("s59", []):
        if drow["full"] in ("송파구", "강남구", "서초구"):
            row = {
                "district": drow["d"],
                "avg59": drow["avg"],
                "peak59": drow["peak"],
                "below59": drow["belowPct"],
                "sup59": drow["sup"],
            }
            r84 = gn3_84_map.get(drow["full"])
            if r84:
                row["avg84"] = r84["avg"]
                row["peak84"] = r84["peak"]
                row["sup84"] = r84["sup"]
            gn3_stats.append(row)

    seoul_gaps = [
        x["gap_pct"]
        for x in (dashboards["s59"]["listings"] + dashboards["s84"]["listings"])
        if x.get("gap_pct") is not None
    ]
    seoul_below_cnt = sum(1 for g in seoul_gaps if g < 0)
    seoul_below_pct = round(100.0 * seoul_below_cnt / len(seoul_gaps), 1) if seoul_gaps else 0.0
    s59_pulse = weekly_report._make_pulse(dashboards["s59"]["listings"])
    s59_sup_now = s59_pulse["supply"][-1] if s59_pulse["supply"] else 0
    s59_sup_jun = (
        s59_pulse["supply"][len(s59_pulse["supply"]) // 2]
        if len(s59_pulse["supply"]) >= 4
        else max(s59_sup_now, 1)
    )
    s59_sup_6m_pct = round(((s59_sup_now / max(s59_sup_jun, 1)) - 1.0) * 100.0, 1) if s59_sup_now else 0.0

    # Seocho 4 tracked complexes
    s59_by_name = {x["name"]: x for x in dashboards["s59"]["listings"]}
    s84_by_name = {x["name"]: x for x in dashboards["s84"]["listings"]}
    seocho4 = []
    for nm in ("디에이치방배", "방배롯데캐슬아르떼", "서초교대e편한세상", "래미안서초스위트"):
        x59 = s59_by_name.get(nm)
        x84 = s84_by_name.get(nm)
        if not (x59 or x84):
            continue
        base_x = x59 or x84
        row = {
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

    report_title = title or "세제 삼중 압박 + 주임사 2.28만 호 출회: 6/1 보유세 1차 바닥과 12/31 일몰 쌍바닥 변수"

    return {
        "issue_id": issue_id,
        "frozen": True,
        "model_version": bottom_model.MODEL_VERSION,
        "published_at": now_iso_str,
        "generated_at": now_iso_str,
        "as_of": today.isoformat(),
        "week_label": f"{iso_year}년 {today.month}월 {((today.day + date(today.year, today.month, 1).weekday()) // 7) + 1}주차 ({issue_id.split('-')[1]})",
        "title": report_title,
        "region_counts": dashboards["s59"]["region_counts"],
        "macro": macro,
        "tax_analysis": macro.get("tax") or {},
        "rental_landlord": {
            **(macro.get("rental_landlord") or {}),
            "gangnam3_db_match": gn3_stats,
        },
        "headline": {
            "title": report_title,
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
        "index_now": remote_rep.get("index_now") or {},
        "index_series": remote_rep.get("index_series") or [],
        "backtest": remote_rep.get("backtest") or [],
        "models": models,
        "district_clock": dist_clock,
        "markets4": markets4,
        "pulse": {
            "s59": s59_pulse,
            "s84": weekly_report._make_pulse(dashboards["s84"]["listings"]),
            "g84": weekly_report._make_pulse(dashboards["g84"]["listings"]),
        },
        "cohorts": {
            "s59": weekly_report._cohorts(dashboards["s59"]["listings"]),
            "s84": weekly_report._cohorts(dashboards["s84"]["listings"]),
        },
        "districts": districts,
        "scatter": {
            "59": weekly_report._scatter_pts(dashboards["s59"]["listings"], "seoul", 20)
            + weekly_report._scatter_pts(dashboards["g59"]["listings"], "gyeonggi", 12),
            "84": weekly_report._scatter_pts(dashboards["s84"]["listings"], "seoul", 20)
            + weekly_report._scatter_pts(dashboards["g84"]["listings"], "gyeonggi", 12),
        },
        "bargains": {
            "s59": weekly_report._top_bargains(dashboards["s59"]["listings"], 6),
            "s84": weekly_report._top_bargains(dashboards["s84"]["listings"], 6),
            "g84": weekly_report._top_bargains(dashboards["g84"]["listings"], 6),
            "g59": weekly_report._top_bargains(dashboards["g59"]["listings"], 5),
        },
        "seocho4": seocho4,
    }


def _build_from_local_db(issue_id: str, title: str | None) -> dict[str, Any]:
    with db.session(config.DB_PATH) as conn:
        sweep = queries.last_sweep(conn)
        payload = weekly_report.build_weekly_report(conn, sweep, None, None, use_cache=False)
    payload["issue_id"] = issue_id
    payload["frozen"] = True
    if title:
        payload["title"] = title
        payload["headline"]["title"] = title
    return payload


def _print_summary(payload: dict[str, Any]) -> None:
    print("\n================ [발행 리포트 정량 검증 요약] ================")
    print(f"호수: {payload['issue_id']} | {payload['week_label']} | 모델: {payload['model_version']}")
    print(f"제목: {payload['title']}")
    print(f"서울 실거래 하회 비중: {payload['headline']['seoul_below_pct']}% ({payload['headline']['seoul_below_cnt']}/{payload['headline']['seoul_gap_total']})")
    print("-" * 62)
    for k in ("s59", "s84", "g84", "g59"):
        m = (payload.get("models") or {}).get(k)
        if not m:
            continue
        scs = {s["id"]: s for s in m["scenarios"]}
        print(
            f"[{m['label']}] 점수 {m['composite_score']:5.1f} | "
            f"1차 적기: {m['window_ko']} (핵심 {m['best_month_ko']} {m['best_month_score']}점) | "
            f"12M반등 +{m['rebound_12m_pct']}%"
        )
        print(
            f"   Base: {scs['base']['trough_ko']} {scs['base']['trough_price']}억({scs['base']['add_drop_pct']}%) | "
            f"Bull: {scs['bull']['trough_ko']} ({scs['bull']['add_drop_pct']}%) | "
            f"Bear: {scs['bear']['trough_ko']} ({scs['bear']['add_drop_pct']}%)"
        )
        # Check Oct-Nov 2027 dip visibility in base path
        p_map = {p["ym"]: round(p["base"] - 100.0, 2) for p in m["path"]}
        print(
            f"   기본경로: 27.05={p_map.get('2027-05')}% -> 27.08={p_map.get('2027-08')}% "
            f"-> 27.11={p_map.get('2027-11')}% -> 28.05={p_map.get('2028-05')}%"
        )
    print("-" * 62)
    print("강남3구 DB 실측 vs 주임사 33% 집중:")
    for g in (payload.get("rental_landlord") or {}).get("gangnam3_db_match") or []:
        print(
            f"   {g['district']}: 59㎡ {g['avg59']}억(고점 {g['peak59']}%, 매물 {g['sup59']}건) | "
            f"84㎡ {g.get('avg84', '—')}억(고점 {g.get('peak84', '—')}%, 매물 {g.get('sup84', '—')}건)"
        )
    print("==============================================================\n")


def main() -> None:
    today = datetime.now(KST).date()
    ap = argparse.ArgumentParser(description="Publish an immutable frozen weekly report JSON.")
    ap.add_argument("--issue", default=_default_issue_id(today), help="Issue ID (YYYY-WXX), e.g. 2026-W51")
    ap.add_argument("--url", default=DEFAULT_RAILWAY_URL, help="Live Railway URL to pull fresh DB data from")
    ap.add_argument("--local-db", action="store_true", help="Build from local data/app.db instead of Railway API")
    ap.add_argument("--title", default=None, help="Custom editorial headline title for this issue")
    ap.add_argument("--overwrite", action="store_true", help="Allow overwriting an already-published issue")
    args = ap.parse_args()

    if args.local_db:
        payload = _build_from_local_db(args.issue, args.title)
    else:
        payload = _build_from_railway(args.url, today, args.issue, args.title)

    _print_summary(payload)
    out_path = report_store.save_issue(args.issue, payload, overwrite=args.overwrite)
    print(f"[3/3] 고정본 저장 완료: {out_path} ({out_path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
