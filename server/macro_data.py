"""Macroeconomic, real-estate tax policy, and registered rental landlord (주임사) indicators.

Default figures reflect published Korean & US releases as of late Dec 2026 and can be
overridden via the ``settings`` table (``macro.overrides``) or refreshed via the Bank of
Korea ECOS API when ``ECOS_API_KEY`` is configured.
"""

from __future__ import annotations

import copy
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
    "sources": (
        "한국은행(11/26 금통위 · 3Q 가계신용 · 통화/유동성) · 미 연준(12월 FOMC) · "
        "5대 은행 주담대 공시 · KB부동산(12월 2주) · 기재부/국토부(2026 공시가 · 2027 종부세 개편) · "
        "대한주택임대인협회(주임사 만기 집계)"
    ),
    # ── Interest Rates, Macro & Liquidity ───────────────────────────────────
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
    # ── Real-Estate Tax Policy Shock (2026~2027) ────────────────────────────
    "tax": {
        "headline": "양도세 중과 부활 + 공시가 18~29% 급등 + 2027 종부세(비거주 70% · 다주택 80%) 삼중 압박",
        "yangdo_surcharge_end": "2026-05-09",
        "yangdo_2h_add_pp": 20,       # 조정대상지역 2주택 기본세율 +20%p (장특공제 배제)
        "yangdo_3h_add_pp": 30,       # 조정대상지역 3주택+ 기본세율 +30%p (장특공제 배제)
        "gongsi_seoul_pct": 18.2,     # 2026년 서울 공동주택 공시가격 평균 상승률 (%)
        "gongsi_gangnam_range": "20~29%",  # 강남3구·마용성 주요 단지 상승 폭
        "gongsi_realization_pct": 69.0,    # 공시가격 현실화율 동결 (%)
        "jongbu_2027_owner_deduct_eok": 14,   # 실거주 1주택 기본공제 12억 -> 14억 상향
        "jongbu_2027_nonres_deduct_eok": 12,  # 비거주 1주택 12억 동결
        "jongbu_2027_multi_deduct_eok": 9,    # 다주택 9억 유지
        "jongbu_fair_ratio_2026": 60,         # 기존 공정시장가액비율 (%)
        "jongbu_fair_ratio_2027_owner": 60,   # 실거주 1주택 60% 유지
        "jongbu_fair_ratio_2027_nonres": 70,  # 비거주 1주택 하한 60% -> 70% 상향
        "jongbu_fair_ratio_2027_multi": 80,   # 다주택 60% -> 80% 상향
        "tax_cap_pct": 150,                   # 전년 대비 세부담 상한 (%)
        "holding_tax_cutoff": "2027-06-01",   # 재산세·종부세 과세기준일
        "comparison": [
            {
                "group": "실거주 1주택",
                "deduct": "12억 → 14억",
                "fair_ratio": "60% 유지",
                "impact": "완화·방어",
                "tone": "safe",
                "detail": "공시가 ~20억(시가 ~28억)선까지 종부세 부담 완화. 상급지 똘똘한 한 채 실거주 수요 유지.",
            },
            {
                "group": "비거주 1주택 (갭투자)",
                "deduct": "12억 동결",
                "fair_ratio": "60% → 70%",
                "impact": "세부담 ↑",
                "tone": "warn",
                "detail": "공시가 급등(+18~29%) + 공정비율 70% + 보유기간 공제 축소로 2027년 보유세 급증 → 6/1 전 매도·입주 전환 압박.",
            },
            {
                "group": "조정지역 2주택+",
                "deduct": "9억 유지",
                "fair_ratio": "60% → 80%",
                "impact": "직격탄",
                "tone": "danger",
                "detail": "양도세 중과(+20~30%p, 장특 배제) + 2027 종부세 80% 상향. 초고가 단지는 세부담 상한(150%)까지 급증.",
            },
        ],
        "timeline": [
            {"ym": "2026.05.09", "label": "다주택 양도세 중과 유예 종료", "effect": "장특공제 배제 · 매도 잠김과 급매 혼재", "tone": "past"},
            {"ym": "2026.06~12", "label": "공시가 +18~29% · 2027 종부세법 통과", "effect": "비강남 84㎡ 포함 과세대상 대거 편입", "tone": "now"},
            {"ym": "2027.03~05", "label": "보유세 6/1 기준일 직전 절세 매물 피크", "effect": "비거주 1주택·다주택 급매 집중 출회 (1차 저점 촉매)", "tone": "peak"},
            {"ym": "2027.06.01", "label": "2027 재산세·종부세 과세기준일", "effect": "기준일 경과 직후 절세 매물 회수 → 매물 감소 전환점", "tone": "turn"},
            {"ym": "2027.12.31", "label": "주임사 양도세 중과배제 일몰", "effect": "2027년 9~11월 막차 절세 매물 2차 출회 변수", "tone": "risk"},
        ],
    },
    # ── Registered Rental Landlord (주택임대사업자 / 주임사) Supply ───────────
    "rental_landlord": {
        "headline": "2026년 서울 아파트 2.28만 호 말소(1년치 신축급) · 강남3구 33% 집중 + 27.12.31 중과배제 일몰",
        "seoul_exp_2026": 22822,      # 2026년 서울 아파트 자동말소(만기) 물량
        "seoul_exp_2027": 7800,       # 2027년 서울 아파트 추가 만기 물량
        "seoul_exp_2028_plus": 15000, # 2028년 이후 잔여 만기 (보수적)
        "seoul_exp_cum_range": "4.5~6.0만 호",
        "gangnam3_share_pct": 33,     # 서울 등록임대 아파트 중 강남3구 비중 (~32~33%)
        "gangnam3_order": ["송파구", "강남구", "서초구"],
        "yangdo_exempt_sunset": "2027-12-31",
        "supply_bars": [
            {"label": "2026 주임사 만기", "val": 22822, "color": "#E11D48", "note": "서울 1년 신축입주와 맞먹는 역대급 출회"},
            {"label": "2027 주임사 만기", "val": 7800, "color": "#F59E0B", "note": "신규 만기는 감소 · 단 26년 잔여물량 12/31 일몰 압박"},
            {"label": "2027 서울 신축입주", "val": 20000, "color": "#2563EB", "note": "적정 수요(4만) 대비 -50% 입주절벽"},
            {"label": "서울 연 적정수요", "val": 40000, "color": "#94A3B8", "note": "중기 수급 균형 기준선"},
        ],
        "regional_split": [
            {"label": "강남 3구 (송파>강남>서초)", "pct": 33, "color": "#E11D48", "note": "우리 DB 최심 하락구(-10~14%)와 100% 일치"},
            {"label": "마용성·강동·동작 등 주요지", "pct": 32, "color": "#2563EB", "note": "신축·준신축 중소형(59㎡) 매물 적체 집중"},
            {"label": "기타 서울 자치구", "pct": 35, "color": "#94A3B8", "note": "비교적 저가·실수요 흡수 분산"},
        ],
        "channels": [
            {
                "title": "① 2026년 2.28만 호 매물 폭탄의 직격탄",
                "body": "2018년 9·13 대책 직전 대거 등록된 8년 장기임대 아파트가 2026년 일제히 자동말소(22,822호)되며 서울 59㎡ 매물이 6개월 만에 +58~88% 폭증한 핵심 구조적 원인입니다.",
            },
            {
                "title": "② 강남3구 33% 집중 (송파 > 강남 > 서초)",
                "body": "서울 등록임대 아파트 3채 중 1채가 강남3구에 몰려 있어, 금리·보유세 충격에 주임사 만기 물량까지 겹친 강남(-13.5%)·서초(-12.8%)·송파(-10.2%)가 경기(-3~5%)보다 훨씬 깊게 선행 조정됐습니다.",
            },
            {
                "title": "③ 2027.12.31 중과배제 일몰 → 2차 파동(쌍바닥 변수)",
                "body": "기존엔 영구 유지되던 자동말소 매입임대 양도세 중과배제에 2027년 12월 31일 기한이 설정되면서, 임차인 계약갱신·토허제로 지연된 물량이 2027년 9~11월 막차 절세 매물로 재출회할 위험이 있습니다.",
            },
            {
                "title": "④ 전세시장 역설: 주임사 전세 소멸 → 전세가율 바닥 상승",
                "body": "연 5% 임대료 상한으로 저렴하게 공급되던 주임사 전세가 매매로 전환·소멸되면서, 2027년 신축 입주절벽(2만 호)과 겹쳐 전셋값 90주+ 상승과 실측 전세가율 급반등(+3%p)을 야기해 중기 매매가 하단을 받칩니다.",
            },
        ],
    },
}


def load_macro(conn: sqlite3.Connection | None = None) -> dict[str, Any]:
    """Return baseline macro data merged with any DB-stored overrides."""
    data = copy.deepcopy(DEFAULT_MACRO)
    if conn is not None:
        overrides = repo.get_setting(conn, MACRO_OVERRIDES_KEY, {})
        if isinstance(overrides, dict):
            for k, v in overrides.items():
                if v is None:
                    continue
                if isinstance(v, dict) and isinstance(data.get(k), dict):
                    data[k].update(v)
                else:
                    data[k] = v
    return data


def refresh_from_ecos(conn: sqlite3.Connection, api_key: str | None = None) -> dict[str, Any]:
    """Optional live refresh from Bank of Korea ECOS Open API when ECOS_API_KEY is set."""
    key = (api_key or os.environ.get("ECOS_API_KEY", "")).strip()
    if not key:
        return {}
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
