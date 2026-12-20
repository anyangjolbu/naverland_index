"""Reads and writes shared by the collector, the alerts and the API.

Callers own the connection and the transaction (see ``db.session``).
"""

from __future__ import annotations

import json
import sqlite3
from collections.abc import Iterable
from typing import Any

from . import config
from .models import Deal, Event, Snapshot, UnitType, now_iso

# ── complexes and unit types ────────────────────────────────────────────────


def seed_complexes(conn: sqlite3.Connection, rows: Iterable[dict[str, Any]]) -> None:
    prepared = [
        {
            "complex_no": r["complex_no"],
            "name": r["name"],
            "district": r["district"],
            "dong": r.get("dong"),
            "households": r["households"],
            "rank": r["rank"],
            "richgo_id": r["richgo_id"],
            "lat": r.get("lat"),
            "lng": r.get("lng"),
            "region": r.get("region") or "seoul",
            "pool": r.get("pool") or "seoul_top100",
            "build_year": r.get("build_year"),
            "market_cap_eok": r.get("market_cap_eok"),
        }
        for r in rows
    ]
    conn.executemany(
        """
        INSERT INTO complexes (
            complex_no, name, district, dong, households, rank, richgo_id,
            lat, lng, region, pool, build_year, market_cap_eok
        )
        VALUES (
            :complex_no, :name, :district, :dong, :households, :rank, :richgo_id,
            :lat, :lng, :region, :pool, :build_year, :market_cap_eok
        )
        ON CONFLICT (complex_no) DO UPDATE SET
            name = excluded.name, district = excluded.district,
            dong = COALESCE(excluded.dong, dong), households = excluded.households,
            rank = excluded.rank, richgo_id = excluded.richgo_id,
            lat = COALESCE(excluded.lat, lat), lng = COALESCE(excluded.lng, lng),
            region = excluded.region, pool = excluded.pool,
            build_year = COALESCE(excluded.build_year, build_year),
            market_cap_eok = COALESCE(excluded.market_cap_eok, market_cap_eok)
        """,
        prepared,
    )


def upsert_unit_type(
    conn: sqlite3.Connection,
    *,
    complex_no: str,
    pyeong_type: int,
    area_min: float,
    area_max: float,
    households: int,
    area_band: str = "59",
) -> int:
    lo, hi = config.AREA_BANDS.get(area_band, (config.AREA_MIN, config.AREA_MAX))
    mixed = area_min < lo or area_max > hi
    row = conn.execute(
        """
        INSERT INTO unit_types (complex_no, pyeong_type, area_min, area_max, households, mixed_area, area_band)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (complex_no, pyeong_type) DO UPDATE SET
            area_min = excluded.area_min, area_max = excluded.area_max,
            households = excluded.households, mixed_area = excluded.mixed_area,
            area_band = excluded.area_band
        RETURNING id
        """,
        (complex_no, pyeong_type, area_min, area_max, households, int(mixed), area_band),
    ).fetchone()
    return row["id"]


def unit_types(conn: sqlite3.Connection) -> list[UnitType]:
    rows = conn.execute(
        """
        SELECT u.*, c.richgo_id FROM unit_types u
          JOIN complexes c USING (complex_no)
         ORDER BY CASE c.pool WHEN 'seoul_top100' THEN 0 WHEN 'seoul_2008' THEN 1 ELSE 2 END,
                  CASE u.area_band WHEN '59' THEN 0 ELSE 1 END,
                  c.rank, u.pyeong_type
        """
    )
    return [
        UnitType(
            id=r["id"],
            complex_no=r["complex_no"],
            richgo_id=r["richgo_id"],
            pyeong_type=r["pyeong_type"],
            area_min=r["area_min"],
            area_max=r["area_max"],
            households=r["households"],
            mixed_area=bool(r["mixed_area"]),
            area_band=r["area_band"] if "area_band" in r.keys() else "59",
        )
        for r in rows
    ]


def mark_checked(conn: sqlite3.Connection, unit_type_id: int, at: str, *, chart: bool = False) -> None:
    conn.execute(
        "UPDATE unit_types SET checked_at = ?, chart_at = CASE WHEN ? THEN ? ELSE chart_at END WHERE id = ?",
        (at, int(chart), at, unit_type_id),
    )


# ── snapshots ───────────────────────────────────────────────────────────────


def to_snapshot(row: sqlite3.Row) -> Snapshot:
    keys = row.keys()
    return Snapshot(
        unit_type_id=row["unit_type_id"],
        observed_at=row["observed_at"],
        listing_count=row["listing_count"],
        min_price=row["min_price"],
        mode_price=row["mode_price"],
        book={price: count for price, count in json.loads(row["book"])},
        floor_type=row["floor_type"] if "floor_type" in keys else None,
    )


def latest_snapshots(conn: sqlite3.Connection) -> dict[int, Snapshot]:
    rows = conn.execute(
        """
        SELECT * FROM snapshots
         WHERE id IN (SELECT MAX(id) FROM snapshots GROUP BY unit_type_id)
        """
    )
    return {r["unit_type_id"]: to_snapshot(r) for r in rows}


def save_snapshot(conn: sqlite3.Connection, snap: Snapshot) -> int:
    cur = conn.execute(
        """
        INSERT INTO snapshots (unit_type_id, observed_at, listing_count, min_price, mode_price, book, floor_type)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            snap.unit_type_id,
            snap.observed_at,
            snap.listing_count,
            snap.min_price,
            snap.mode_price,
            json.dumps(sorted(snap.book.items())),
            snap.floor_type,
        ),
    )
    return cur.lastrowid


# ── deals, counts, monthly prices ───────────────────────────────────────────


def save_deals(conn: sqlite3.Connection, unit_type_id: int, deals: Iterable[Deal], seen_at: str) -> list[Deal]:
    """Store deals and return only the ones not seen before. Fills in ``dong`` once it is published."""
    added = []
    for d in deals:
        key = (unit_type_id, d.deal_date, d.price, d.area, d.floor)
        known = conn.execute(
            """
            SELECT id, dong FROM deals
             WHERE unit_type_id = ? AND deal_date = ? AND price = ? AND area = ? AND floor IS ?
            """,
            key,
        ).fetchone()
        if known is None:
            conn.execute(
                """
                INSERT INTO deals (unit_type_id, deal_date, price, area, floor, dong, deal_type, first_seen_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (*key, d.dong, d.deal_type, seen_at),
            )
            added.append(d)
        elif d.dong and not known["dong"]:
            conn.execute("UPDATE deals SET dong = ? WHERE id = ?", (d.dong, known["id"]))
    return added


def save_counts(conn: sqlite3.Connection, unit_type_id: int, rows: Iterable[tuple[str, int, int, int]]) -> None:
    """rows: (date, sale, jeonse, rent)"""
    conn.executemany(
        "INSERT OR REPLACE INTO listing_counts (unit_type_id, date, sale, jeonse, rent) VALUES (?, ?, ?, ?, ?)",
        [(unit_type_id, *r) for r in rows],
    )


def save_monthly(
    conn: sqlite3.Connection,
    unit_type_id: int,
    rows: Iterable[tuple[str, int | None, int | None, int | None]],
) -> None:
    """rows: (ym, sise, jeonse, offer_min)"""
    conn.executemany(
        "INSERT OR REPLACE INTO monthly_prices (unit_type_id, ym, sise, jeonse, offer_min) VALUES (?, ?, ?, ?, ?)",
        [(unit_type_id, *r) for r in rows],
    )


# ── events ──────────────────────────────────────────────────────────────────


def add_events(conn: sqlite3.Connection, events: Iterable[Event]) -> list[Event]:
    """Store events and return only the new ones, with ``id`` filled in."""
    added = []
    for e in events:
        row = conn.execute(
            """
            INSERT INTO events (created_at, kind, unit_type_id, price, prev_price, delta_count,
                                detail, important, dedupe_key)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (dedupe_key) DO NOTHING
            RETURNING id
            """,
            (
                e.created_at,
                e.kind,
                e.unit_type_id,
                e.price,
                e.prev_price,
                e.delta_count,
                json.dumps(e.detail, ensure_ascii=False),
                int(e.important),
                e.dedupe_key,
            ),
        ).fetchone()
        if row is not None:
            e.id = row["id"]
            added.append(e)
    return added


def to_event(row: sqlite3.Row) -> Event:
    return Event(
        id=row["id"],
        kind=row["kind"],
        unit_type_id=row["unit_type_id"],
        created_at=row["created_at"],
        dedupe_key=row["dedupe_key"],
        price=row["price"],
        prev_price=row["prev_price"],
        delta_count=row["delta_count"],
        detail=json.loads(row["detail"]),
        important=bool(row["important"]),
    )


# ── sweeps ──────────────────────────────────────────────────────────────────


def start_sweep(conn: sqlite3.Connection, mode: str, at: str | None = None) -> int:
    return conn.execute("INSERT INTO sweeps (mode, started_at) VALUES (?, ?)", (mode, at or now_iso())).lastrowid


def finish_sweep(
    conn: sqlite3.Connection,
    sweep_id: int,
    *,
    checked: int,
    changed: int,
    failed: int,
    error: str | None = None,
    at: str | None = None,
) -> None:
    conn.execute(
        "UPDATE sweeps SET finished_at = ?, checked = ?, changed = ?, failed = ?, error = ? WHERE id = ?",
        (at or now_iso(), checked, changed, failed, error, sweep_id),
    )


# ── settings (raw JSON values; validation lives in server/settings.py) ──────


def get_setting(conn: sqlite3.Connection, key: str, default: Any = None) -> Any:
    row = conn.execute("SELECT value FROM settings WHERE key = ?", (key,)).fetchone()
    return default if row is None else json.loads(row["value"])


def set_setting(conn: sqlite3.Connection, key: str, value: Any) -> None:
    conn.execute(
        "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
        (key, json.dumps(value, ensure_ascii=False)),
    )
