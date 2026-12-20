"""Macroeconomic & housing-cycle indicators for the weekly report and bottom-timing model.

Default figures reflect published Korean & US releases as of late Dec 2026 and can be
overridden via the ``settings`` table (``macro.overrides``) or refreshed via the Bank of
Korea ECOS API when ``ECOS_API_KEY`` is configured.
"""

from __future__ import annotations

import logging
import os
import sqlite3
from typing import Any

import httpx

from . import repo

log = logging.getLogger("naverland.macro")

MACRO_OVERRIDES_KEY = "macro.overrides"

# Published baseline indicators (transparently dated & sourced)
DEFAULT_MACRO: dict[str, Any] = {
    "as_of": "2026-12-21",
    "sources": "한국은행(11/26 금통위 · 3Q 가계신용 · 통화/유동성) · 미 연준(12월 FOMC) · 5대 은행 주담대 공시 · KB부동산(12월 2주)",
    "bok_base_rate": 3.25,            # 연 % (2026-11-26 +0.25%p, 7·8·11월 연내 3회 인상)
    "bok_hikes_2026": ["2026-07", "2026-08", "2026-11"],
    "last_hike_ym": "2026-11",
    "fed_rate_low": 4.00,             # 연 % (2026-12 FOMC +0.25%p)
    "fed_rate_high": 4.25,
    "ktb_3y": 3.55,                   # 국고채 3년물 연 %
    "cofix_new": 3.74,                # 11월 신규취급액 기준 COFIX (2년 11개월 최고)
    "mortgage_fixed_low": 4.27,       # 5대 시중은행 5년 고정(혼합·주기형) 하단
    "mortgage_fixed_high": 6.24,
    "mortgage_var_low": 4.47,         # 6개월 변동형 하단 (변동 > 고정 역전)
    "mortgage_var_high": 6.62,
    "gdp_growth_pct": 3.5,            # 한국 실질 GDP 성장률 전망 (% · AI/반도체 수출 호조)
    "cpi_yoy_pct": 2.7,               # 소비자물가 상승률 (% · 목표 2.0% 상회)
    "m2_trillion_krw": 4300.0,        # 광의통화 M2 평잔 (조 원)
    "m2_yoy_pct": 5.5,                # M2 전년 동월 대비 증가율 (%)
    "usdkrw": 1342.0,                 # 원/달러 환율 (원)
    "household_credit_trillion": 2030.5,  # 2026 3Q 가계신용 잔액 (조 원 · 역대 최대)
    "housing_loan_trillion": 1202.3,      # 주택관련대출 잔액 (조 원 · 최초 1,200조 돌파)
    "kb_buyer_seoul": 42.3,           # KB 서울 매수우위지수 (100 미만 매도자 우위 · 연중 최저)
    "kb_buyer_gangnam": 38.0,         # 강남 11개구
    "kb_buyer_gangbuk": 47.2,         # 강북 14개구
    "kb_jeonse_ratio_seoul": 50.4,    # KB 서울 아파트 평균 전세가율 (%)
    "jeonse_up_weeks": 90,            # 서울 전셋값 연속 상승 주수
    "seoul_supply_2027": 20000,       # 2027년 서울 입주 예정 물량 (1.8~2.2만 가구, 적정 4만 대비 -50%)
    "seoul_supply_norm": 40000,       # 서울 연평균 적정 입주 수요
}


def load_macro(conn: sqlite3.Connection | None = None) -> dict[str, Any]:
    """Return baseline macro data merged with any DB-stored overrides."""
    data = dict(DEFAULT_MACRO)
    if conn is not None:
        overrides = repo.get_setting(conn, MACRO_OVERRIDES_KEY, {})
        if isinstance(overrides, dict):
            data.update({k: v for k, v in overrides.items() if v is not None})
    return data


def refresh_from_ecos(conn: sqlite3.Connection, api_key: str | None = None) -> dict[str, Any]:
    """Optional live refresh from Bank of Korea ECOS Open API when ECOS_API_KEY is set."""
    key = (api_key or os.environ.get("ECOS_API_KEY", "")).strip()
    if not key:
        return {}
    # ECOS KeyStatisticList returns 100 headline indicators in 1 call
    url = f"https://ecos.bok.or.kr/api/KeyStatisticList/{key}/json/kr/1/100"
    updates: dict[str, Any] = {}
    try:
        r = httpx.get(url, timeout=12.0)
        if r.status_code != 200:
            return {}
        rows = (r.json().get("KeyStatisticList") or {}).get("row") or []
        for row in rows:
            name = str(row.get("KEYSTAT_NAME") or "")
            raw_val = str(row.get("DATA_VALUE") or "").replace(",", "").strip()
            try:
                val = float(raw_val)
            except ValueError:
                continue
            if "한국은행 기준금리" in name:
                updates["bok_base_rate"] = val
            elif "국고채(3년)" in name:
                updates["ktb_3y"] = val
            elif "원/달러" in name and "매매기준" in name:
                updates["usdkrw"] = val
            elif "소비자물가지수" in name and "전년동월" in name:
                updates["cpi_yoy_pct"] = val
            elif "M2" in name and "증가율" in name:
                updates["m2_yoy_pct"] = val
        if updates:
            cur = repo.get_setting(conn, MACRO_OVERRIDES_KEY, {})
            if not isinstance(cur, dict):
                cur = {}
            cur.update(updates)
            repo.set_setting(conn, MACRO_OVERRIDES_KEY, cur)
            log.info("ECOS 거시지표 %d개 갱신: %s", len(updates), list(updates))
    except Exception as e:
        log.warning("ECOS 조회 생략: %s", e)
    return updates
