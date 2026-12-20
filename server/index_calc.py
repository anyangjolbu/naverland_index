"""The price index: daily figures and ``level``, the linked index with 2026-05-02 = 100.

The tables hold the old system's rows (source 'v1', see ``importer``) up to the day before the first
v2 day, and from there on the rows computed here (source 'v2'). Those are derived data: ``rebuild``
can redo them at any time and arrives at the same numbers, as long as the snapshots and the
non-canary rows of ``sweeps`` are kept.
"""

from __future__ import annotations

import sqlite3
from collections import defaultdict
from datetime import date, timedelta

from . import repo

BASE_DATE = "2026-05-02"
BASE_LEVEL = 100.0
TOTAL = "total"  # the series over all complexes; the others are named after their district

# Setting with the v1 levels of the days that v2 has taken over: {series: {date: level}}
V1_LEVELS = "index.v1_levels"

Prices = dict[str, int]  # complex_no -> lowest asking price


def rebuild(conn: sqlite3.Connection, since: str | None = None) -> int:
    """Recompute the v2 rows from ``since`` on (default: all) and return the number of days written.

    The newest day in the table is always redone too, because snapshots may have been stored after it
    was written. That keeps incremental runs equal to a full one even when a run was missed.
    """
    days = _sweep_days(conn)
    first = next((d for d in days if _prices(conn, d)), None)
    if first is None:
        return 0
    _retire_v1(conn, first)

    newest = conn.execute("SELECT MAX(date) FROM index_daily WHERE source = 'v2'").fetchone()[0]
    start = min(since, newest) if since and newest else first
    for table in ("index_daily", "district_daily"):
        conn.execute(f"DELETE FROM {table} WHERE source = 'v2' AND date >= ?", (start,))

    v1: dict[str, dict[str, float]] = repo.get_setting(conn, V1_LEVELS, {})
    for series, (day, level) in _last_rows(conn, "v1", first).items():
        v1.setdefault(series, {})[day] = level
    chain = {
        series: (level, _prices(conn, day).get(series, {}))
        for series, (day, level) in _last_rows(conn, "v2", start).items()
    }

    written = 0
    for day in days:
        if day < start:
            continue
        by_series = _prices(conn, day)
        for series, prices in by_series.items():
            level = _link(*chain[series], prices) if series in chain else _handover(v1.get(series, {}), day)
            _insert(conn, day, series, prices, level)
            chain[series] = level, prices
        written += bool(by_series)
    return written


def _sweep_days(conn: sqlite3.Connection) -> list[str]:
    rows = conn.execute(
        """
        SELECT DISTINCT substr(finished_at, 1, 10) AS day FROM sweeps
         WHERE mode IN ('bootstrap', 'full', 'manual') AND finished_at IS NOT NULL AND error IS NULL
         ORDER BY day
        """
    )
    return [r["day"] for r in rows]


def _prices(conn: sqlite3.Connection, day: str) -> dict[str, Prices]:
    """Prices at the end of ``day`` for every series that has any."""
    next_day = (date.fromisoformat(day) + timedelta(days=1)).isoformat()
    rows = conn.execute(
        """
        SELECT c.complex_no, c.district, MIN(s.min_price) AS price
          FROM unit_types u
          JOIN complexes c USING (complex_no)
          JOIN snapshots s ON s.id = (SELECT id FROM snapshots
                                       WHERE unit_type_id = u.id AND observed_at < ?
                                       ORDER BY observed_at DESC, id DESC LIMIT 1)
         WHERE c.pool = 'seoul_top100' AND u.area_band = '59'
           AND u.mixed_area = 0 AND s.listing_count > 0 AND s.min_price IS NOT NULL
         GROUP BY c.complex_no
        """,
        (next_day,),
    )
    out: dict[str, Prices] = defaultdict(dict)
    for r in rows:
        out[TOTAL][r["complex_no"]] = out[r["district"]][r["complex_no"]] = r["price"]
    return dict(out)


def _link(level: float, before: Prices, now: Prices) -> float:
    """Move ``level`` by the complexes priced on both days; without any it stays where it is."""
    both = before.keys() & now.keys()
    return level * (sum(now[c] for c in both) / sum(before[c] for c in both)) if both else level


def _handover(v1: dict[str, float], day: str) -> float:
    """Level of a series on its first v2 day: v1's for that day, else v1's last one before it, else 100."""
    known = [d for d in v1 if d <= day]
    return v1[max(known)] if known else BASE_LEVEL


def _retire_v1(conn: sqlite3.Connection, first: str) -> None:
    """Take out the v1 rows from the first v2 day on; their levels, needed for the handover, go to the settings."""
    rows = conn.execute(
        """
        SELECT ? AS series, date, level FROM index_daily WHERE source = 'v1' AND date >= ?
        UNION ALL
        SELECT district, date, level FROM district_daily WHERE source = 'v1' AND date >= ?
        """,
        (TOTAL, first, first),
    ).fetchall()
    if not rows:
        return
    kept = repo.get_setting(conn, V1_LEVELS, {})
    for r in rows:
        kept.setdefault(r["series"], {})[r["date"]] = r["level"]
    repo.set_setting(conn, V1_LEVELS, kept)
    for table in ("index_daily", "district_daily"):
        conn.execute(f"DELETE FROM {table} WHERE source = 'v1' AND date >= ?", (first,))


def _last_rows(conn: sqlite3.Connection, source: str, before: str) -> dict[str, tuple[str, float]]:
    """Date and level of the last row of each series before the given date."""
    rows = conn.execute(
        """
        SELECT :total AS series, MAX(date) AS date, level FROM index_daily
         WHERE source = :source AND date < :before GROUP BY source
        UNION ALL
        SELECT district, MAX(date), level FROM district_daily
         WHERE source = :source AND date < :before GROUP BY district
        """,
        {"total": TOTAL, "source": source, "before": before},
    )
    return {r["series"]: (r["date"], r["level"]) for r in rows}


def _insert(conn: sqlite3.Connection, day: str, series: str, prices: Prices, level: float) -> None:
    values = sorted(prices.values())
    mean, median = round(sum(values) / len(values)), _percentile(values, 0.5)
    if series == TOTAL:
        conn.execute(
            """
            INSERT INTO index_daily (date, mean, median, p25, p75, valid_count, level, source)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'v2')
            """,
            (day, mean, median, _percentile(values, 0.25), _percentile(values, 0.75), len(values), level),
        )
    else:
        conn.execute(
            """
            INSERT INTO district_daily (date, district, mean, median, valid_count, level, source)
            VALUES (?, ?, ?, ?, ?, ?, 'v2')
            """,
            (day, series, mean, median, len(values), level),
        )


def _percentile(values: list[int], q: float) -> int:
    """Linear interpolation between neighbours, like v1. ``values`` must be sorted."""
    pos = (len(values) - 1) * q
    lo = int(pos)
    hi = min(lo + 1, len(values) - 1)
    return round(values[lo] + (values[hi] - values[lo]) * (pos - lo))
