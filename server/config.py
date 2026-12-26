"""Paths and constants. Every value that differs between machines comes from the environment."""

from __future__ import annotations

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.environ.get("NAVERLAND_DATA_DIR") or BASE_DIR / "data")
LOG_DIR = Path(os.environ.get("NAVERLAND_LOG_DIR") or BASE_DIR / "logs")
REPORTS_DIR = Path(os.environ.get("NAVERLAND_REPORTS_DIR") or BASE_DIR / "reports")
DB_PATH = DATA_DIR / "app.db"
WEB_DIR = BASE_DIR / "web"
WEB_MOBILE_DIR = BASE_DIR / "web_mobile"

COMPLEXES_SEED = BASE_DIR / "complexes.json"
MAPPING_SEED = BASE_DIR / "richgo_mapping.json"
SEOUL_2008_SEED = BASE_DIR / "complexes_seoul_2008.json"
GYEONGGI_SEED = BASE_DIR / "complexes_gyeonggi.json"
MARKET_HISTORY = BASE_DIR / "market_history.json"
LOTS = BASE_DIR / "complexes_lots.json"
GONGSI = BASE_DIR / "complexes_gongsi.json"

HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "5959"))
ALLOWED_HOSTS = [h.strip() for h in os.environ.get("ALLOWED_HOSTS", "").split(",") if h.strip()]
RAILWAY_PUBLIC_DOMAIN = os.environ.get("RAILWAY_PUBLIC_DOMAIN", "").strip()
IS_RAILWAY = bool(os.environ.get("RAILWAY_ENVIRONMENT") or RAILWAY_PUBLIC_DOMAIN or os.environ.get("RAILWAY_PROJECT_ID"))

# Since 25 Dec 2026 Richgo answers every automated request with 403 and "자동 수집은 허용되지 않습니다", and names an
# address for permission. No request is sent until this is set to 1, which is for after they have agreed.
COLLECT = os.environ.get("NAVERLAND_COLLECT", "").strip() == "1"

# The day Richgo agreed that this app may use their free server (server/richgo_offers.py), such as 2026-12-30. Empty
# means no: nothing is asked. After a refusal only another day switches it on again.
RICHGO_PERMIT = os.environ.get("NAVERLAND_RICHGO_PERMIT", "").strip()
RICHGO_RUNS = {"seoul": ((8, 10), (14, 10), (20, 10)), "gyeonggi": ((15, 30),)}  # their values change between 12 and 14 h

# Shared secret for offers pushed from the home PC (Naver blocks cloud IPs, see server/naver_offers.py).
INGEST_TOKEN = os.environ.get("NAVERLAND_INGEST_TOKEN", "").strip()

# 전용 59㎡ / 84㎡ 로 보는 범위
AREA_MIN = 56.0
AREA_MAX = 62.0
AREA_84_MIN = 80.0
AREA_84_MAX = 88.0
AREA_BANDS: dict[str, tuple[float, float]] = {
    "59": (AREA_MIN, AREA_MAX),
    "84": (AREA_84_MIN, AREA_84_MAX),
}

DISTRICTS = ["강남구", "서초구", "송파구", "용산구", "성동구", "마포구", "동작구", "강동구"]
