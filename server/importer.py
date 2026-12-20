"""Loads the history of the old system (v1) from its JSON export.

Prices there are floats in 억 and timestamps are naive KST.
"""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any

from . import index_calc, repo


def import_v1(conn: sqlite3.Connection, backup_dir: Path) -> int:
    """Load the v1 rows, put the v2 rows back on top and return the number of v1 days.

    Safe to repeat, also with a newer export or when v2 is already running: everything in the two
    tables is derived data, so they are emptied and filled again.
    """
    daily, hourly, districts = (
        json.loads((Path(backup_dir) / f"{name}.json").read_text(encoding="utf-8"))
        for name in ("daily", "hourly", "district_hourly")
    )

    closing = _last_hours(hourly)
    levels = _levels({d["date"]: _manwon(d["avg_close"]) for d in daily})
    index_rows = [
        (
            d["date"],
            _manwon(d["avg_close"]),
            _manwon(d["median_close"]),
            _manwon(closing[d["date"]]["avg_low"]),  # low / high are the 25th / 75th percentile
            _manwon(closing[d["date"]]["avg_high"]),
            closing[d["date"]]["valid_count"],
            levels[d["date"]],
        )
        for d in daily
    ]
    district_rows = []
    for district, hours in districts.items():
        closing = _last_hours(hours)
        levels = _levels({day: _manwon(h["avg"]) for day, h in closing.items()})
        district_rows += [(day, district, _manwon(h["avg"]), h["count"], levels[day]) for day, h in closing.items()]

    for table in ("index_daily", "district_daily"):
        conn.execute(f"DELETE FROM {table}")
    repo.set_setting(conn, index_calc.V1_LEVELS, {})
    conn.executemany(
        """
        INSERT INTO index_daily (date, mean, median, p25, p75, valid_count, level, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'v1')
        """,
        index_rows,
    )
    conn.executemany(
        """
        INSERT INTO district_daily (date, district, mean, valid_count, level, source)
        VALUES (?, ?, ?, ?, ?, 'v1')
        """,
        district_rows,
    )
    index_calc.rebuild(conn)
    return len(index_rows)


def import_v1_sqlite(conn: sqlite3.Connection, v1_db_path: Path) -> int:
    """Import v1 daily & district index directly from an existing Railway ``index.db`` (read-only)."""
    v1_db_path = Path(v1_db_path)
    if not v1_db_path.exists():
        return 0
    src = sqlite3.connect(f"file:{v1_db_path.as_posix()}?mode=ro", uri=True)
    src.row_factory = sqlite3.Row
    try:
        tables = {r[0] for r in src.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if "daily_ohlc" not in tables or "hourly_ohlc" not in tables:
            return 0
        daily = [
            dict(r)
            for r in src.execute(
                "SELECT date, avg_low, avg_high, avg_close, median_close FROM daily_ohlc ORDER BY date"
            )
        ]
        if not daily:
            return 0
        hourly = [
            dict(r)
            for r in src.execute(
                "SELECT ts, avg_low, avg_high, valid_count FROM hourly_ohlc ORDER BY ts"
            )
        ]
        closing = _last_hours(hourly)
        levels = _levels({d["date"]: _manwon(d["avg_close"]) for d in daily if d["avg_close"] is not None})
        index_rows = []
        for d in daily:
            if d["avg_close"] is None:
                continue
            ch = closing.get(d["date"], {})
            low = ch.get("avg_low") if ch.get("avg_low") is not None else d["avg_low"]
            high = ch.get("avg_high") if ch.get("avg_high") is not None else d["avg_high"]
            index_rows.append(
                (
                    d["date"],
                    _manwon(d["avg_close"]),
                    _manwon(d["median_close"] if d["median_close"] is not None else d["avg_close"]),
                    _manwon(low if low is not None else d["avg_close"]),
                    _manwon(high if high is not None else d["avg_close"]),
                    int(ch.get("valid_count") or 0),
                    levels[d["date"]],
                )
            )
        district_rows = []
        if "hourly_prices" in tables and "complexes" in tables:
            per_dist: dict[str, dict[str, tuple[str, float, int]]] = {}
            for r in src.execute(
                """
                SELECT substr(hp.collected_at, 1, 10) AS day, hp.collected_at AS ts,
                       c.district, AVG(hp.min_price) AS avg_man, COUNT(*) AS cnt
                  FROM hourly_prices hp
                  JOIN complexes c ON c.complex_no = hp.complex_no
                 WHERE hp.min_price IS NOT NULL
                 GROUP BY hp.collected_at, c.district
                 ORDER BY hp.collected_at
                """
            ):
                per_dist.setdefault(r["district"], {})[r["day"]] = (r["ts"], float(r["avg_man"]), int(r["cnt"]))
            for district, by_day in per_dist.items():
                d_levels = _levels({day: round(avg_man) for day, (_, avg_man, _) in by_day.items()})
                for day, (_, avg_man, cnt) in sorted(by_day.items()):
                    district_rows.append((day, district, round(avg_man), cnt, d_levels[day]))
    finally:
        src.close()

    if not index_rows:
        return 0
    for table in ("index_daily", "district_daily"):
        conn.execute(f"DELETE FROM {table}")
    repo.set_setting(conn, index_calc.V1_LEVELS, {})
    conn.executemany(
        """
        INSERT INTO index_daily (date, mean, median, p25, p75, valid_count, level, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'v1')
        """,
        index_rows,
    )
    if district_rows:
        conn.executemany(
            """
            INSERT INTO district_daily (date, district, mean, valid_count, level, source)
            VALUES (?, ?, ?, ?, ?, 'v1')
            """,
            district_rows,
        )
    index_calc.rebuild(conn)
    import_v1_daily_offers(conn, v1_db_path)
    return len(index_rows)


def import_v1_daily_offers(conn: sqlite3.Connection, v1_db_path: Path) -> int:
    """Import per-complex daily lowest asking prices (59㎡) from v1 ``index.db`` ``hourly_prices`` (read-only)."""
    v1_db_path = Path(v1_db_path)
    if not v1_db_path.exists():
        return 0
    src = sqlite3.connect(f"file:{v1_db_path.as_posix()}?mode=ro", uri=True)
    src.row_factory = sqlite3.Row
    try:
        tables = {r[0] for r in src.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if "hourly_prices" not in tables:
            return 0
        # Keep the last non-null observation per (complex_no, day) as that day's closing lowest asking price
        by_key: dict[tuple[str, str], tuple[int, int | None]] = {}
        for r in src.execute(
            """
            SELECT complex_no, substr(collected_at, 1, 10) AS day, min_price, article_count
              FROM hourly_prices
             WHERE min_price IS NOT NULL AND min_price > 0
             ORDER BY collected_at ASC
            """
        ):
            cno = str(r["complex_no"]).strip()
            day = str(r["day"]).strip()
            if not cno.isdigit() or len(day) != 10:
                continue
            by_key[(cno, day)] = (int(r["min_price"]), int(r["article_count"]) if r["article_count"] is not None else None)
    finally:
        src.close()

    if not by_key:
        return 0
    rows = [(cno, "59", day, price, cnt) for (cno, day), (price, cnt) in by_key.items()]
    conn.executemany(
        """
        INSERT OR IGNORE INTO historical_daily_offers (complex_no, area_band, date, min_price, listing_count)
        VALUES (?, ?, ?, ?, ?)
        """,
        rows,
    )
    return len(rows)


def _manwon(eok: float) -> int:
    return round(eok * 10_000)


def _last_hours(hours: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """date -> the last hourly record of that day"""
    return {h["ts"][:10]: h for h in sorted(hours, key=lambda h: h["ts"])}


def _levels(means: dict[str, int]) -> dict[str, float]:
    """Ratio to the base date, or to the first day if the series starts later."""
    base = means.get(index_calc.BASE_DATE) or means[min(means)]
    return {day: index_calc.BASE_LEVEL * (mean / base) for day, mean in means.items()}
