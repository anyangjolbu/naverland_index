"""SQLite storage: one file, WAL mode, schema created on first use."""

from __future__ import annotations

import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

from . import config

SCHEMA = """
CREATE TABLE IF NOT EXISTS complexes (
    complex_no     TEXT PRIMARY KEY,               -- 네이버 단지번호
    name           TEXT NOT NULL,
    district       TEXT NOT NULL,
    dong           TEXT,
    households     INTEGER NOT NULL,
    rank           INTEGER NOT NULL,               -- 세대수/시총 순위
    richgo_id      TEXT NOT NULL,
    lat            REAL,
    lng            REAL,
    region         TEXT NOT NULL DEFAULT 'seoul',  -- 'seoul' | 'gyeonggi'
    pool           TEXT NOT NULL DEFAULT 'seoul_top100', -- 'seoul_top100' | 'seoul_2008' | 'gyeonggi_top100'
    build_year     INTEGER,
    market_cap_eok INTEGER
);

CREATE TABLE IF NOT EXISTS unit_types (
    id          INTEGER PRIMARY KEY,
    complex_no  TEXT NOT NULL REFERENCES complexes(complex_no),
    pyeong_type INTEGER NOT NULL,
    area_min    REAL NOT NULL,
    area_max    REAL NOT NULL,
    households  INTEGER NOT NULL DEFAULT 0,
    mixed_area  INTEGER NOT NULL DEFAULT 0,
    area_band   TEXT NOT NULL DEFAULT '59',        -- '59' | '84'
    checked_at  TEXT,                              -- 마지막으로 값을 확인한 시각
    chart_at    TEXT,                              -- 마지막으로 호가창을 받은 시각
    UNIQUE (complex_no, pyeong_type)
);

CREATE TABLE IF NOT EXISTS snapshots (          -- 호가창이 바뀐 순간만 저장
    id            INTEGER PRIMARY KEY,
    unit_type_id  INTEGER NOT NULL REFERENCES unit_types(id),
    observed_at   TEXT NOT NULL,
    listing_count INTEGER NOT NULL,
    min_price     INTEGER,
    mode_price    INTEGER,
    book          TEXT NOT NULL,                -- JSON [[가격, 건수], ...] 가격 오름차순
    floor_type    TEXT                          -- 저 / 중 / 고 (최저매물 층 구분)
);
CREATE INDEX IF NOT EXISTS ix_snapshots_type_time ON snapshots (unit_type_id, observed_at);

CREATE TABLE IF NOT EXISTS deals (
    id            INTEGER PRIMARY KEY,
    unit_type_id  INTEGER NOT NULL REFERENCES unit_types(id),
    deal_date     TEXT NOT NULL,
    price         INTEGER NOT NULL,
    area          REAL NOT NULL,
    floor         INTEGER,
    dong          TEXT,                         -- 신고 직후에는 비어 있다가 나중에 채워진다
    deal_type     TEXT,
    first_seen_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_deals
    ON deals (unit_type_id, deal_date, price, area, IFNULL(floor, -999));

CREATE TABLE IF NOT EXISTS listing_counts (
    unit_type_id INTEGER NOT NULL REFERENCES unit_types(id),
    date         TEXT NOT NULL,
    sale         INTEGER NOT NULL,
    jeonse       INTEGER NOT NULL,
    rent         INTEGER NOT NULL,
    PRIMARY KEY (unit_type_id, date)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS monthly_prices (
    unit_type_id INTEGER NOT NULL REFERENCES unit_types(id),
    ym           TEXT NOT NULL,
    sise         INTEGER,
    jeonse       INTEGER,
    offer_min    INTEGER,
    PRIMARY KEY (unit_type_id, ym)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS historical_daily_offers (
    complex_no    TEXT NOT NULL,
    area_band     TEXT NOT NULL DEFAULT '59',
    date          TEXT NOT NULL,
    min_price     INTEGER NOT NULL,
    listing_count INTEGER,
    PRIMARY KEY (complex_no, area_band, date)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS hand_offers (        -- 사용자가 직접 보고 적은 최저 호가. 하루에 하나
    complex_no    TEXT NOT NULL REFERENCES complexes(complex_no),
    area_band     TEXT NOT NULL,
    date          TEXT NOT NULL,
    noted_at      TEXT NOT NULL,
    min_price     INTEGER NOT NULL,
    listing_count INTEGER NOT NULL,
    floor_type    TEXT,                         -- 저 / 중 / 고
    PRIMARY KEY (complex_no, area_band, date)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS richgo_offers (      -- 리치고 무료 창구의 최저 호가. date 는 값의 기준일
    complex_no    TEXT NOT NULL REFERENCES complexes(complex_no),
    area_band     TEXT NOT NULL,
    date          TEXT NOT NULL,
    asked_at      TEXT NOT NULL,
    min_price     INTEGER NOT NULL,
    listing_count INTEGER NOT NULL,
    PRIMARY KEY (complex_no, area_band, date)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS index_daily (
    date        TEXT PRIMARY KEY,
    mean        INTEGER NOT NULL,
    median      INTEGER NOT NULL,
    p25         INTEGER NOT NULL,
    p75         INTEGER NOT NULL,
    valid_count INTEGER NOT NULL,
    level       REAL NOT NULL,                  -- 2026-05-02 = 100 연결 지수
    source      TEXT NOT NULL                   -- 'v1' | 'v2'
);

CREATE TABLE IF NOT EXISTS district_daily (
    date        TEXT NOT NULL,
    district    TEXT NOT NULL,
    mean        INTEGER NOT NULL,
    median      INTEGER,                        -- v1 기록에는 없다
    valid_count INTEGER NOT NULL,
    level       REAL NOT NULL,
    source      TEXT NOT NULL,
    PRIMARY KEY (date, district)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS events (
    id           INTEGER PRIMARY KEY,
    created_at   TEXT NOT NULL,
    kind         TEXT NOT NULL,
    unit_type_id INTEGER NOT NULL REFERENCES unit_types(id),
    price        INTEGER,
    prev_price   INTEGER,
    delta_count  INTEGER,
    detail       TEXT NOT NULL DEFAULT '{}',
    important    INTEGER NOT NULL DEFAULT 0,
    dedupe_key   TEXT NOT NULL UNIQUE,
    read_at      TEXT,
    notified_at  TEXT
);
CREATE INDEX IF NOT EXISTS ix_events_created ON events (created_at);

CREATE TABLE IF NOT EXISTS sweeps (
    id          INTEGER PRIMARY KEY,
    mode        TEXT NOT NULL,                  -- 'canary' | 'full' | 'manual' | 'bootstrap'
    started_at  TEXT NOT NULL,
    finished_at TEXT,
    checked     INTEGER NOT NULL DEFAULT 0,
    changed     INTEGER NOT NULL DEFAULT 0,
    failed      INTEGER NOT NULL DEFAULT 0,
    error       TEXT
);

CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL                         -- JSON
);
"""


def connect(path: Path | str | None = None) -> sqlite3.Connection:
    path = Path(path or config.DB_PATH)
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA synchronous = NORMAL")
    return conn


@contextmanager
def session(path: Path | str | None = None) -> Iterator[sqlite3.Connection]:
    """A connection that commits on success, rolls back on error and always closes."""
    conn = connect(path)
    try:
        with conn:
            yield conn
    finally:
        conn.close()


def init_db(path: Path | str | None = None) -> None:
    with session(path) as conn:
        conn.executescript(SCHEMA)
        cx_cols = {r["name"] for r in conn.execute("PRAGMA table_info(complexes)")}
        for col, ddl in (
            ("lat", "ALTER TABLE complexes ADD COLUMN lat REAL"),
            ("lng", "ALTER TABLE complexes ADD COLUMN lng REAL"),
            ("region", "ALTER TABLE complexes ADD COLUMN region TEXT NOT NULL DEFAULT 'seoul'"),
            ("pool", "ALTER TABLE complexes ADD COLUMN pool TEXT NOT NULL DEFAULT 'seoul_top100'"),
            ("build_year", "ALTER TABLE complexes ADD COLUMN build_year INTEGER"),
            ("market_cap_eok", "ALTER TABLE complexes ADD COLUMN market_cap_eok INTEGER"),
        ):
            if col not in cx_cols:
                conn.execute(ddl)
        ut_cols = {r["name"] for r in conn.execute("PRAGMA table_info(unit_types)")}
        if "area_band" not in ut_cols:
            conn.execute("ALTER TABLE unit_types ADD COLUMN area_band TEXT NOT NULL DEFAULT '59'")
        sn_cols = {r["name"] for r in conn.execute("PRAGMA table_info(snapshots)")}
        if "floor_type" not in sn_cols:
            conn.execute("ALTER TABLE snapshots ADD COLUMN floor_type TEXT")
