"""What the API answers, in the shapes of docs/CONTRACT.md.

Every function runs a fixed number of statements, however many complexes there are.
"""

from __future__ import annotations

import json
import sqlite3
from bisect import bisect_right
from collections import Counter, defaultdict
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from statistics import median
from typing import Any

from . import alerts, config, gongsi, repo, settings
from .models import EVENT_KINDS, KST, now_iso

Row = sqlite3.Row

RANGES = {"3m": 92, "6m": 183, "1y": 366, "all": 1_000_000}  # days
SPARK_DAYS = 30
DISTRICT_SPARK_DAYS = 90
COMPLEX_EVENTS = 50

DEALS_SINCE = "2020-01-01"
COVID_UNTIL = "2022-12-31"  # prices peaked in the autumn of 2021 and had fallen by the end of 2022
LOW_FLOOR = 4
SIMILAR = 0.9  # a deal at 90% of the highest one or more backs it up


# ── complexes and their snapshots ───────────────────────────────────────────


@dataclass(frozen=True)
class _Type:
    row: Row
    history: list[Row]  # snapshots, oldest first

    def at(self, day: str) -> Row | None:
        """The snapshot in force at the end of ``day``: it holds until the next one, but not before the first."""
        i = bisect_right(self.history, day, key=lambda s: s["observed_at"][:10])
        return self.history[i - 1] if i else None


@dataclass(frozen=True)
class _Complex:
    row: Row
    types: list[_Type]

    @property
    def used(self) -> list[_Type]:
        """The types its numbers are made of: the clean 59㎡ ones, or the mixed ones if there is nothing else."""
        return [t for t in self.types if not t.row["mixed_area"]] or self.types

    @property
    def now(self) -> list[Row]:
        return [t.history[-1] for t in self.used if t.history]

    def price_on(self, day: str) -> int | None:
        return _combine(s for t in self.used if (s := t.at(day)))[0]

    @property
    def hand_date(self) -> str | None:
        """The day of the price in force, if somebody noted it by hand."""
        return next((s["observed_at"][:10] for s in self.now if "by_hand" in s.keys() and s["by_hand"]), None)

    @property
    def bookless(self) -> bool:
        """Only the lowest price and the number of listings are known, not how many there are at each price."""
        return any("by_hand" in s.keys() for s in self.now)

    def change_since(self, day: str) -> dict[str, Any]:
        """Change from the end of ``day`` until now. Unknown unless every type had a snapshot by then."""
        change = {"price": None, "pct": None, "count": None}
        before = [s for t in self.used if (s := t.at(day))]
        if not before or len(before) < len(self.used):
            return change
        (old_price, old_count), (price, count) = _combine(before), _combine(self.now)
        change["count"] = count - old_count
        if price is not None and old_price is not None:
            change["price"], change["pct"] = price - old_price, _pct(price, old_price)
        return change


def _load(
    conn: sqlite3.Connection,
    since: str = "",
    complex_no: str | None = None,
    *,
    area_band: str = "59",
    region: str | None = None,
) -> list[_Complex]:
    """Complexes by rank, with the snapshots from the day ``since`` on and the one in force just before it."""
    which = {"since": since, "no": complex_no, "band": area_band, "region": region}
    history: dict[int, list[Row]] = defaultdict(list)
    for s in conn.execute(
        """
        SELECT s.* FROM unit_types u
          JOIN complexes c USING (complex_no)
          JOIN snapshots s ON s.unit_type_id = u.id AND s.observed_at >= IFNULL(
               (SELECT MAX(observed_at) FROM snapshots WHERE unit_type_id = u.id AND observed_at < :since), '')
         WHERE u.area_band = :band
           AND (:no IS NULL OR u.complex_no = :no)
           AND (:region IS NULL OR c.region = :region)
         ORDER BY s.unit_type_id, s.observed_at, s.id
        """,
        which,
    ):
        history[s["unit_type_id"]].append(s)
    types: dict[str, list[_Type]] = defaultdict(list)
    for t in conn.execute(
        """
        SELECT u.* FROM unit_types u JOIN complexes c USING (complex_no)
         WHERE u.area_band = :band
           AND (:no IS NULL OR u.complex_no = :no)
           AND (:region IS NULL OR c.region = :region)
         ORDER BY u.pyeong_type
        """,
        which,
    ):
        types[t["complex_no"]].append(_Type(t, history[t["id"]]))
    rows = conn.execute(
        """
        SELECT * FROM complexes
         WHERE (:no IS NULL OR complex_no = :no)
           AND (:region IS NULL OR region = :region)
         ORDER BY CASE pool WHEN 'seoul_top100' THEN 0 WHEN 'seoul_2008' THEN 1 ELSE 2 END, rank
        """,
        which,
    )
    out = [_Complex(r, types[r["complex_no"]]) for r in rows]
    single: dict[str, list[Row]] = defaultdict(list)
    for h in conn.execute(
        """
        SELECT * FROM (
            SELECT complex_no, area_band, noted_at AS at, min_price, listing_count, floor_type, 1 AS by_hand FROM hand_offers
             UNION ALL
            SELECT complex_no, area_band, date || 'T23:59:59+09:00', min_price, listing_count, NULL, 0 FROM richgo_offers
        ) WHERE area_band = :band AND (:no IS NULL OR complex_no = :no) ORDER BY at
        """,
        which,
    ):
        single[h["complex_no"]].append(h)
    for c in out:
        for h in single.get(c.row["complex_no"], ()):
            _put_in(c, h)
    return out


def _put_in(c: _Complex, h: Row) -> None:
    """Let a price that came without its order book follow on the snapshots, as if the whole complex had been seen then.

    One from before the last full look is left out: that one knows better. So is one that is only known to be of the same day.
    """
    checked = max((t.row["checked_at"] or "" for t in c.used), default="")
    if not c.used or h["at"] <= checked or (not h["by_hand"] and h["at"][:10] == checked[:10]):
        return
    cheapest = min(c.used, key=lambda t: (t.history and t.history[-1]["min_price"]) or 1_000_000_000)
    mode = _mode_price(c.now)  # the price most listings ask is not known now, but that wall moves slowly
    for t in c.used:
        seen = t is cheapest
        t.history.append(
            {
                "unit_type_id": t.row["id"],
                "observed_at": h["at"],
                "listing_count": h["listing_count"] if seen else 0,
                "min_price": h["min_price"] if seen else None,
                "mode_price": max(mode or 0, h["min_price"]) if seen else None,
                "book": json.dumps([[h["min_price"], 1]] if seen else []),
                "floor_type": h["floor_type"] if seen else None,
                "by_hand": bool(h["by_hand"]),
            }
        )


def _combine(snapshots: Iterable[Row]) -> tuple[int | None, int]:
    """Lowest price and number of listings over several unit types."""
    snapshots = list(snapshots)
    prices = [s["min_price"] for s in snapshots if s["min_price"] is not None]
    return min(prices, default=None), sum(s["listing_count"] for s in snapshots)


def _mode_price(now: list[Row]) -> int | None:
    """The most common asking price, the lowest one in a tie: how the source defines it for a single type."""
    offered = [s for s in now if s["listing_count"]]
    if len(offered) == 1:
        return offered[0]["mode_price"]
    book: Counter[int] = Counter()
    for s in offered:
        book.update(dict(json.loads(s["book"])))
    return min(book, key=lambda price: (-book[price], price), default=None)


def _floor_type_for_min(now: list[Row], min_price: int | None) -> str | None:
    if min_price is None:
        return None
    for s in now:
        if s["min_price"] == min_price:
            keys = s.keys()
            if "floor_type" in keys and s["floor_type"]:
                return s["floor_type"]
    return None


def _complex(c: _Complex, deal: Row | None, watched: bool) -> dict[str, Any]:
    days = _days(SPARK_DAYS)
    price, count = _combine(c.now)
    row_keys = c.row.keys()
    return {
        **{k: c.row[k] for k in ("complex_no", "name", "district", "dong", "households", "rank")},
        "richgo_id": c.row["richgo_id"],
        "lat": c.row["lat"] if "lat" in row_keys else None,
        "lng": c.row["lng"] if "lng" in row_keys else None,
        "floor_type": _floor_type_for_min(c.now, price),
        "min_price": price,
        "mode_price": _mode_price(c.now),
        "listing_count": count,
        "change_7d": c.change_since(_days(8)[0]),
        "last_deal": deal and {"price": deal["price"], "date": deal["deal_date"], "floor": deal["floor"]},
        "gap_pct": _pct(price, deal["price"]) if deal and price is not None else None,
        "spark": [c.price_on(day) for day in days],
        "watched": watched,
        "quality": "no_listing" if not count else "mixed_area" if c.used[0].row["mixed_area"] else "ok",
        "changed_at": max((s["observed_at"] for s in c.now), default=None),
    }


def _last_deals(conn: sqlite3.Connection, complex_no: str | None = None, area_band: str = "59") -> dict[str, Row]:
    """Newest deal per complex. A deal knows its own area, so those of mixed types count here as well."""
    lo, hi = config.AREA_BANDS.get(area_band, (config.AREA_MIN, config.AREA_MAX))
    rows = conn.execute(
        """
        SELECT u.complex_no, d.* FROM unit_types u
          JOIN deals d ON d.id = (SELECT id FROM deals WHERE unit_type_id = u.id AND area BETWEEN :low AND :high
                                   ORDER BY deal_date DESC, id DESC LIMIT 1)
         WHERE u.area_band = :band AND (:no IS NULL OR u.complex_no = :no)
         ORDER BY d.deal_date, d.id
        """,
        {"low": lo, "high": hi, "band": area_band, "no": complex_no},
    )
    return {r["complex_no"]: r for r in rows}


_top_cache: dict[tuple[str, str], tuple[tuple, dict[str, dict[str, Any]]]] = {}


def _top_deals(conn: sqlite3.Connection, area_band: str) -> dict[str, dict[str, Any]]:
    """Per complex the highest deal since 2020 (``top_deal``) and the highest one of 2020-2022 (``covid_deal``).

    Going through all deals takes a while and the answer only changes when one is added or taken out, so it is kept until then.
    """
    key = (conn.execute("PRAGMA database_list").fetchone()["file"], area_band)
    newest = tuple(conn.execute("SELECT MAX(id), COUNT(*) FROM deals").fetchone())
    if key not in _top_cache or _top_cache[key][0] != newest:
        found: dict[str, dict[str, Any]] = defaultdict(lambda: {"top_deal": None, "covid_deal": None})
        for name, until in (("top_deal", "9999"), ("covid_deal", COVID_UNTIL)):
            for complex_no, deal in _highest(conn, area_band, DEALS_SINCE, until):
                found[complex_no][name] = deal
        _top_cache[key] = (newest, dict(found))
    return _top_cache[key][1]


def _highest(conn: sqlite3.Connection, area_band: str, since: str, until: str) -> Iterable[tuple[str, dict[str, Any]]]:
    """The highest deal of each complex in a period, the latest one in a tie.

    ``similar`` counts the deals close to it, itself included: with 1 the peak rests on a single deal.
    """
    rows = conn.execute(
        """
        WITH d AS (
            SELECT u.complex_no, d.price, d.deal_date, d.floor, MAX(d.price) OVER (PARTITION BY u.complex_no) AS top
              FROM unit_types u JOIN deals d ON d.unit_type_id = u.id AND d.deal_date BETWEEN ? AND ?
             WHERE u.area_band = ? AND d.area BETWEEN ? AND ?
        )
        SELECT complex_no, top AS price, MAX(CASE WHEN price = top THEN deal_date END) AS date, floor, COUNT(*) AS similar
          FROM d WHERE price >= top * ? GROUP BY complex_no
        """,
        (since, until, area_band, *config.AREA_BANDS[area_band], SIMILAR),
    )
    return ((r["complex_no"], {k: r[k] for k in ("price", "date", "floor", "similar")}) for r in rows)


_quarter_cache: dict[tuple[str, str], tuple[tuple, dict[str, dict[str, list]]]] = {}


def _deal_quarters(conn: sqlite3.Connection, area_band: str) -> dict[str, dict[str, list]]:
    """Per complex every quarter since 2020 until this one: the median price in 억 and the number of deals.

    A quarter without deals has no price. Like the highest deals it is kept until a deal is added.
    """
    first, today = date.fromisoformat(DEALS_SINCE), _today()
    count = (today.year - first.year) * 4 + (today.month - 1) // 3 + 1
    key = (conn.execute("PRAGMA database_list").fetchone()["file"], area_band)
    state = (*conn.execute("SELECT MAX(id), COUNT(*) FROM deals").fetchone(), count)
    if key not in _quarter_cache or _quarter_cache[key][0] != state:
        prices: dict[str, list[list[int]]] = defaultdict(lambda: [[] for _ in range(count)])
        for complex_no, price, day in conn.execute(
            """
            SELECT u.complex_no, d.price, d.deal_date
              FROM unit_types u JOIN deals d ON d.unit_type_id = u.id AND d.deal_date BETWEEN ? AND ?
             WHERE u.area_band = ? AND d.area BETWEEN ? AND ?
            """,
            (DEALS_SINCE, today.isoformat(), area_band, *config.AREA_BANDS[area_band]),
        ):
            prices[complex_no][(int(day[:4]) - first.year) * 4 + (int(day[5:7]) - 1) // 3].append(price)
        _quarter_cache[key] = (
            state,
            {
                no: {"mid": [round(median(q) / 10_000, 2) if q else None for q in own], "count": [len(q) for q in own]}
                for no, own in prices.items()
            },
        )
    return _quarter_cache[key][1]


def _watch(conn: sqlite3.Connection) -> set[str]:
    return set(settings.load(conn)["alerts"]["watch"])


def complexes(conn: sqlite3.Connection) -> dict[str, Any]:
    deals, watch = _last_deals(conn), _watch(conn)
    return {
        "complexes": [
            _complex(c, deals.get(c.row["complex_no"]), c.row["complex_no"] in watch)
            for c in _load(conn, _days(SPARK_DAYS)[0])
        ]
    }


# ── one complex ─────────────────────────────────────────────────────────────


def complex_detail(conn: sqlite3.Connection, complex_no: str, area_band: str = "59") -> dict[str, Any] | None:
    found = _load(conn, complex_no=complex_no, area_band=area_band)
    if not found:
        return None
    c = found[0]
    lo, hi = config.AREA_BANDS.get(area_band, (config.AREA_MIN, config.AREA_MAX))
    used = json.dumps([t.row["id"] for t in c.used])
    first = min((t.history[0]["observed_at"][:10] for t in c.used if t.history), default=None)
    known = _days((_today() - date.fromisoformat(first)).days + 1) if first else []
    monthly = conn.execute(
        """
        SELECT ym, MIN(sise) AS sise, MIN(jeonse) AS jeonse, MIN(offer_min) AS offer_min FROM monthly_prices
         WHERE unit_type_id IN (SELECT value FROM json_each(?)) GROUP BY ym ORDER BY ym
        """,
        (used,),
    )
    deals = conn.execute(
        """
        SELECT d.deal_date AS date, d.price, d.floor, d.dong, d.area, d.deal_type AS type
          FROM deals d JOIN unit_types u ON u.id = d.unit_type_id
         WHERE u.complex_no = ? AND u.area_band = ? AND d.area BETWEEN ? AND ? ORDER BY d.deal_date DESC, d.id DESC
        """,
        (complex_no, area_band, lo, hi),
    )
    return {
        "complex": _complex(c, _last_deals(conn, complex_no, area_band).get(complex_no), complex_no in _watch(conn)),
        "unit_types": [_unit_type(t) for t in c.types],
        "prices": [{"date": day, "min_price": c.price_on(day)} for day in known],
        "counts": _counts(conn, used),
        "monthly": [dict(r) for r in monthly],
        "deals": [dict(r) for r in deals],
        "gongsi": gongsi.of(conn, complex_no, area_band),
        "events": events(conn, limit=COMPLEX_EVENTS, complex_no=complex_no)["items"],
        "links": {
            "naver": f"https://fin.land.naver.com/complexes/{complex_no}",
            "richgo": f"https://m.richgo.ai/realty/danji/{c.row['richgo_id']}",
        },
    }


def _unit_type(t: _Type) -> dict[str, Any]:
    now = t.history[-1] if t.history else None
    books = [dict(json.loads(s["book"])) for s in t.history[-2:]] or [{}]
    book, before = books[-1], books[0]  # a first snapshot is compared with itself: nothing is known to be new
    return {
        **{k: t.row[k] for k in ("id", "pyeong_type", "area_min", "area_max", "households")},
        "mixed_area": bool(t.row["mixed_area"]),
        "listing_count": now["listing_count"] if now else 0,
        **{k: now[k] if now else None for k in ("min_price", "mode_price", "observed_at")},
        "book": [
            {"price": price, "count": book.get(price, 0), "delta": book.get(price, 0) - before.get(price, 0)}
            for price in sorted(book.keys() | before.keys())
        ],
    }


def _counts(conn: sqlite3.Connection, ids: str) -> list[dict[str, Any]]:
    """Daily listing counts over several unit types. ``ids`` is a JSON array.

    The source reports 0 as 0, so a missing row is a gap in its data: such a day is left out, because a
    partial sum would look like listings had disappeared.
    """
    own = "unit_type_id IN (SELECT value FROM json_each(?))"
    starts = [r[0] for r in conn.execute(f"SELECT MIN(date) FROM listing_counts WHERE {own} GROUP BY unit_type_id", (ids,))]
    rows = conn.execute(
        f"""
        SELECT date, SUM(sale) AS sale, SUM(jeonse) AS jeonse, SUM(rent) AS rent, COUNT(*) AS types
          FROM listing_counts WHERE {own} GROUP BY date ORDER BY date
        """,
        (ids,),
    )
    return [
        {k: r[k] for k in ("date", "sale", "jeonse", "rent")}
        for r in rows
        if r["types"] == sum(start <= r["date"] for start in starts)
    ]


# ── the market ──────────────────────────────────────────────────────────────


def summary(conn: sqlite3.Connection, sweep: dict[str, Any], next_check_at: str | None) -> dict[str, Any]:
    yesterday, today = _days(2)
    everything = _load(conn, today)
    changes = [n for c in everything if (n := c.change_since(yesterday)["count"]) is not None]
    newest = conn.execute("SELECT * FROM index_daily ORDER BY date DESC LIMIT 31").fetchall()
    index = newest[0] if newest else defaultdict(lambda: None)
    events_today = dict(
        conn.execute("SELECT kind, COUNT(*) FROM events WHERE created_at >= ? GROUP BY kind", (today,)).fetchall()
    )
    types = [t for c in everything for t in c.types]
    return {
        "updated_at": max((t.history[-1]["observed_at"] for t in types if t.history), default=None),
        "checked_at": max(
            [t.row["checked_at"] for t in types if t.row["checked_at"]]
            + [s["observed_at"] for t in types for s in t.history[-1:] if "by_hand" in s.keys() and not s["by_hand"]],
            default=None,
        ),
        "next_check_at": next_check_at,
        "sweep": sweep,
        "index": {
            **{k: index[k] for k in ("date", "mean", "median", "p25", "p75", "valid_count")},
            "total": len(everything),
            "level": _level(index["level"]),
            "change": {f"{n}d": _change(newest, n) for n in (1, 7, 30)},
        },
        "listings": {
            "total": sum(_combine(c.now)[1] for c in everything),
            "change_1d": sum(changes) if changes else None,
        },
        "today": {kind: events_today.get(kind, 0) for kind in EVENT_KINDS},
        "unread": unread(conn),
    }


def index_series(conn: sqlite3.Connection, span: str = "all") -> dict[str, Any]:
    rows = conn.execute(
        """
        SELECT date, mean, median, p25, p75, valid_count, level, source FROM index_daily
         WHERE julianday(date) > (SELECT julianday(MAX(date)) FROM index_daily) - ? ORDER BY date
        """,
        (RANGES[span],),
    ).fetchall()
    return {
        "points": [{**dict(r), "level": _level(r["level"])} for r in rows],
        "breaks": [
            {"date": b["date"], "label": "산정 방식 변경"} for a, b in zip(rows, rows[1:]) if a["source"] != b["source"]
        ],
    }


def districts(conn: sqlite3.Connection) -> dict[str, Any]:
    groups: dict[str, list[_Complex]] = defaultdict(list)
    for c in _load(conn, _today().isoformat(), area_band="59", region="seoul"):
        groups[c.row["district"]].append(c)
    daily: dict[str, list[Row]] = defaultdict(list)  # newest first
    for r in conn.execute(
        """
        SELECT * FROM district_daily
         WHERE julianday(date) > (SELECT julianday(MAX(date)) FROM district_daily) - ? ORDER BY date DESC
        """,
        (DISTRICT_SPARK_DAYS,),
    ):
        daily[r["district"]].append(r)
    last_day = max((rows[0]["date"] for rows in daily.values()), default=None)

    def one(name: str, own: list[_Complex]) -> dict[str, Any]:
        rows = daily[name]
        now = rows[0] if rows and rows[0]["date"] == last_day else None  # no priced complex left: no row that day
        return {
            "name": name,
            "complexes": len(own),
            "households": sum(c.row["households"] for c in own),
            "valid_count": now["valid_count"] if now else 0,
            "mean": now["mean"] if now else None,
            "median": now["median"] if now else None,
            "listing_count": sum(_combine(c.now)[1] for c in own),
            "change_7d": _change(rows, 7) if now else None,
            "change_30d": _change(rows, 30) if now else None,
            "spark": [{"date": r["date"], "value": r["median"]} for r in reversed(rows) if r["median"] is not None],
        }

    order = {name: i for i, name in enumerate(config.DISTRICTS)}
    names = sorted(groups, key=lambda name: (order.get(name, len(order)), name))
    return {"districts": [one(name, groups[name]) for name in names]}


def _change(rows: Sequence[Row], days: int) -> float | None:
    """% change of ``level`` against the last day that is at least ``days`` older. ``rows`` run from new to old."""
    if not rows:
        return None
    until = (date.fromisoformat(rows[0]["date"]) - timedelta(days=days)).isoformat()
    before = next((r["level"] for r in rows if r["date"] <= until), None)
    return _pct(rows[0]["level"], before) if before else None


# ── events ──────────────────────────────────────────────────────────────────


def events(
    conn: sqlite3.Connection,
    *,
    limit: int = 50,
    before_id: int | None = None,
    kind: str | None = None,
    complex_no: str | None = None,
    important: bool = False,
) -> dict[str, Any]:
    """The feed, newest first."""
    rows = _events(
        conn,
        """
        (:before IS NULL OR e.id < :before) AND (:kind IS NULL OR e.kind = :kind)
        AND (:no IS NULL OR u.complex_no = :no) AND e.important >= :important ORDER BY e.id DESC LIMIT :limit
        """,
        {"before": before_id, "kind": kind, "no": complex_no, "important": int(important), "limit": limit + 1},
    )
    items = rows[:limit]
    return {"items": items, "next_before_id": items[-1]["id"] if len(rows) > limit else None}


def events_by_id(conn: sqlite3.Connection, ids: Iterable[int]) -> list[dict[str, Any]]:
    """The given events in the order they were stored."""
    return _events(conn, "e.id IN (SELECT value FROM json_each(:ids)) ORDER BY e.id", {"ids": json.dumps(list(ids))})


def _events(conn: sqlite3.Connection, where: str, params: dict[str, Any]) -> list[dict[str, Any]]:
    rows = conn.execute(
        f"""
        SELECT e.*, u.complex_no, u.pyeong_type, c.name, c.district, c.dong, c.households, c.rank, c.richgo_id
          FROM events e JOIN unit_types u ON u.id = e.unit_type_id JOIN complexes c ON c.complex_no = u.complex_no
         WHERE {where}
        """,
        params,
    )
    return [_event(r) for r in rows]


def _event(row: Row) -> dict[str, Any]:
    event = repo.to_event(row)
    about = ("complex_no", "pyeong_type", "name", "district", "dong", "households", "rank", "richgo_id")
    title, body = alerts.describe(event, {k: row[k] for k in about})
    return {
        "id": event.id,
        "created_at": event.created_at,
        "kind": event.kind,
        "complex_no": row["complex_no"],
        "complex_name": row["name"],
        "district": row["district"],
        "rank": row["rank"],
        "pyeong_type": row["pyeong_type"],
        "price": event.price,
        "prev_price": event.prev_price,
        "delta_count": event.delta_count,
        "title": title,
        "body": body,
        "important": event.important,
        "read": row["read_at"] is not None,
        "detail": event.detail,
    }


def unread(conn: sqlite3.Connection) -> int:
    return conn.execute("SELECT COUNT(*) FROM events WHERE read_at IS NULL").fetchone()[0]


def mark_read(conn: sqlite3.Connection, up_to_id: int) -> dict[str, int]:
    conn.execute("UPDATE events SET read_at = ? WHERE id <= ? AND read_at IS NULL", (now_iso(), up_to_id))
    return {"unread": unread(conn)}


# ── sweeps ──────────────────────────────────────────────────────────────────


def last_sweep(conn: sqlite3.Connection) -> dict[str, Any]:
    """The last finished sweep. One without an end was cut off when the program stopped."""
    row = conn.execute(
        """
        SELECT mode, started_at, finished_at, checked, changed, failed, error FROM sweeps
         WHERE finished_at IS NOT NULL ORDER BY id DESC LIMIT 1
        """
    ).fetchone()
    nothing = dict(mode=None, started_at=None, finished_at=None, checked=0, changed=0, failed=0, error=None)
    return {"running": False, **(dict(row) if row else nothing)}


def last_full_at(conn: sqlite3.Connection) -> str | None:
    """When all unit types were last checked without the sweep being given up."""
    return conn.execute(
        """
        SELECT MAX(started_at) FROM sweeps
         WHERE mode IN ('bootstrap', 'full', 'manual') AND finished_at IS NOT NULL AND error IS NULL
        """
    ).fetchone()[0]


def health(conn: sqlite3.Connection) -> dict[str, Any]:
    sweep = last_sweep(conn)
    return {"ok": True, "last_sweep_at": sweep["finished_at"], "last_error": sweep["error"]}


# ── small things ────────────────────────────────────────────────────────────


def _today() -> date:
    return datetime.now(KST).date()


def _days(n: int) -> list[str]:
    """The last ``n`` days, ending today."""
    today = _today()
    return [(today - timedelta(days=i)).isoformat() for i in range(n - 1, -1, -1)]


def _pct(new: float, old: float) -> float:
    return round((new / old - 1) * 100, 2) + 0.0  # + 0.0 turns -0.0 into 0.0


def _level(value: float | None) -> float | None:
    return None if value is None else round(value, 2)


# ── mobile dashboard (single fast payload for Proposal C v3) ────────────────


def _parse_floor(ft: str | None) -> tuple[str | None, str | None]:
    """Return (tier: '저층'|'중층'|'고층', display_label: e.g. '1층' or '고층')."""
    if not ft:
        return None, None
    s = ft.strip()
    if s in ("저", "저층"):
        return "저층", "저층"
    if s in ("중", "중층"):
        return "중층", "중층"
    if s in ("고", "고층"):
        return "고층", "고층"
    digits = s[:-1] if s.endswith("층") else s
    if digits.isdigit():
        n = int(digits)
        tier = "저층" if n <= LOW_FLOOR else ("중층" if n <= 12 else "고층")
        return tier, f"{n}층"
    return s, s


def _trend_buckets(today: date, points: int = 26) -> list[tuple[date, date, str]]:
    """26 bi-weekly buckets spanning ~13 months (375d) ending today, labeled MM/DD."""
    step = 15
    ends = [today - timedelta(days=step * (points - 1 - i)) for i in range(points)]
    out: list[tuple[date, date, str]] = []
    for i, end_d in enumerate(ends):
        start_d = (ends[i - 1] + timedelta(days=1)) if i > 0 else (end_d - timedelta(days=step - 1))
        out.append((start_d, end_d, end_d.strftime("%m/%d")))
    return out


def _region_counts(conn: sqlite3.Connection) -> dict[str, dict[str, int]]:
    out = {
        "seoul": {"59": 0, "84": 0},
        "seoul_top100": {"59": 0, "84": 0},
        "gyeonggi": {"59": 0, "84": 0},
    }
    for r in conn.execute(
        """
        SELECT c.region, c.pool, u.area_band, COUNT(DISTINCT c.complex_no) AS cnt
          FROM complexes c
          JOIN unit_types u USING (complex_no)
          JOIN snapshots s ON s.id = (SELECT MAX(id) FROM snapshots WHERE unit_type_id = u.id)
         WHERE s.min_price IS NOT NULL
         GROUP BY c.region, c.pool, u.area_band
        """
    ):
        reg = r["region"]
        pool = r["pool"]
        band = r["area_band"]
        cnt = int(r["cnt"])
        if reg in out and band in out[reg]:
            out[reg][band] += cnt
        if pool == "seoul_top100" and band in out["seoul_top100"]:
            out["seoul_top100"][band] += cnt
    return out


DROP_DAYS = 45  # a deal may be reported 30 days late
DROP_BEFORE = 180


def _drop(deals: list[dict[str, Any]], today: date) -> dict[str, Any] | None:
    """The recent deal that was the cheapest against the median of the half year before it.

    Direct deals (often within a family) and low floors stay out on both sides, and one earlier deal is no yardstick.
    """
    fair = [d for d in deals if d["type"] != "직거래" and (d["floor"] is None or d["floor"] > LOW_FLOOR)]
    since = (today - timedelta(days=DROP_DAYS)).isoformat()
    found = None
    for d in fair:
        if d["date"] < since:
            continue
        start = (date.fromisoformat(d["date"]) - timedelta(days=DROP_BEFORE)).isoformat()
        before = [b["price"] for b in fair if start <= b["date"] < d["date"]]
        if len(before) < 2:
            continue
        usual = round(median(before))
        gap = _pct(d["price"], usual)
        if found is None or gap < found["gap"]:
            found = {k: d[k] for k in ("date", "price", "floor")} | {"usual": usual, "count": len(before), "gap": gap}
    return found


def mobile_dashboard(
    conn: sqlite3.Connection,
    sweep: dict[str, Any],
    next_check_at: str | None,
    bootstrap_state: dict[str, Any] | None = None,
    *,
    region: str = "seoul",
    area: str = "59",
) -> dict[str, Any]:
    """All data needed by the mobile-first map + 13M dual stock trend UI in one fast query."""
    today = _today()
    area_band = area if area in config.AREA_BANDS else "59"
    reg_filter = region if region in ("seoul", "gyeonggi") else None
    lo, hi = config.AREA_BANDS[area_band]

    buckets = _trend_buckets(today, points=26)
    cutoff_400 = (today - timedelta(days=400)).isoformat()
    cutoff_7d = (today - timedelta(days=7)).isoformat()

    loaded = _load(conn, cutoff_400, area_band=area_band, region=reg_filter)
    watch = _watch(conn)
    top_deals = _top_deals(conn, area_band)
    quarters = _deal_quarters(conn, area_band)

    # Recent deals (last ~15 months for accurate carry-forward deal trend & recent deals list)
    deal_cutoff = (today - timedelta(days=450)).isoformat()
    deals_by_cx: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in conn.execute(
        """
        SELECT u.complex_no, d.deal_date, d.price, d.floor, d.dong, d.area, d.deal_type
          FROM deals d
          JOIN unit_types u ON u.id = d.unit_type_id
          JOIN complexes c ON c.complex_no = u.complex_no
         WHERE u.area_band = ? AND d.area BETWEEN ? AND ? AND d.deal_date >= ?
           AND (? IS NULL OR c.region = ?)
         ORDER BY d.deal_date DESC, d.id DESC
        """,
        (area_band, lo, hi, deal_cutoff, reg_filter, reg_filter),
    ):
        deals_by_cx[r["complex_no"]].append(
            {
                "date": r["deal_date"],
                "price": r["price"],
                "floor": r["floor"],
                "dong": r["dong"],
                "area": r["area"],
                "type": r["deal_type"],
            }
        )

    # Monthly offer_min + sise per complex (all stored months, 13M+)
    monthly_by_cx: dict[str, dict[str, tuple[int | None, int | None]]] = defaultdict(dict)
    for r in conn.execute(
        """
        SELECT u.complex_no, m.ym, MIN(m.offer_min) AS offer_min, MIN(m.sise) AS sise
          FROM monthly_prices m
          JOIN unit_types u ON u.id = m.unit_type_id
          JOIN complexes c ON c.complex_no = u.complex_no
         WHERE u.area_band = ?
           AND (? IS NULL OR c.region = ?)
           AND (u.mixed_area = 0 OR NOT EXISTS (
                SELECT 1 FROM unit_types u2
                 WHERE u2.complex_no = u.complex_no AND u2.area_band = u.area_band AND u2.mixed_area = 0
           ))
         GROUP BY u.complex_no, m.ym
         ORDER BY m.ym
        """,
        (area_band, reg_filter, reg_filter),
    ):
        monthly_by_cx[r["complex_no"]][r["ym"]] = (r["offer_min"], r["sise"])

    # Historical v1 daily lowest asking prices (8 months backfilled from v1 index.db)
    hist_daily_by_cx: dict[str, list[tuple[str, int]]] = defaultdict(list)
    for r in conn.execute(
        """
        SELECT h.complex_no, h.date, h.min_price
          FROM historical_daily_offers h
          JOIN complexes c ON c.complex_no = h.complex_no
         WHERE h.area_band = ?
           AND (? IS NULL OR c.region = ?)
         ORDER BY h.date
        """,
        (area_band, reg_filter, reg_filter),
    ):
        hist_daily_by_cx[r["complex_no"]].append((r["date"], int(r["min_price"])))

    # Daily listing counts (last 400 days) aggregated per complex for selected area band
    counts_by_cx: dict[str, list[tuple[str, int]]] = defaultdict(list)
    for r in conn.execute(
        """
        SELECT u.complex_no, lc.date, SUM(lc.sale) AS sale
          FROM listing_counts lc
          JOIN unit_types u ON u.id = lc.unit_type_id
          JOIN complexes c ON c.complex_no = u.complex_no
         WHERE u.area_band = ? AND lc.date >= ?
           AND (? IS NULL OR c.region = ?)
           AND (u.mixed_area = 0 OR NOT EXISTS (
                SELECT 1 FROM unit_types u2
                 WHERE u2.complex_no = u.complex_no AND u2.area_band = u.area_band AND u2.mixed_area = 0
           ))
         GROUP BY u.complex_no, lc.date
         ORDER BY lc.date
        """,
        (area_band, cutoff_400, reg_filter, reg_filter),
    ):
        counts_by_cx[r["complex_no"]].append((r["date"], int(r["sale"] or 0)))

    # Latest important event per complex (last 7 days, matching area band)
    latest_event_by_cx: dict[str, dict[str, Any]] = {}
    for r in conn.execute(
        """
        SELECT e.*, u.complex_no, u.pyeong_type, c.name, c.district, c.dong, c.households, c.rank, c.richgo_id
          FROM events e
          JOIN unit_types u ON u.id = e.unit_type_id
          JOIN complexes c ON c.complex_no = u.complex_no
         WHERE u.area_band = ? AND e.created_at >= ?
           AND (? IS NULL OR c.region = ?)
         ORDER BY e.id DESC LIMIT 200
        """,
        (area_band, cutoff_7d, reg_filter, reg_filter),
    ):
        cx = r["complex_no"]
        if cx not in latest_event_by_cx:
            latest_event_by_cx[cx] = _event(r)

    listings: list[dict[str, Any]] = []
    for c in loaded:
        cx_no = c.row["complex_no"]
        price, total_count = _combine(c.now)
        if price is None:
            continue

        # Identify the unit type that holds the current lowest price
        min_type: _Type | None = None
        for t in c.used:
            if t.history and t.history[-1]["min_price"] == price:
                min_type = t
                break
        if min_type is None and c.used:
            min_type = c.used[0]

        now_snap = min_type.history[-1] if (min_type and min_type.history) else None
        prev_snap = min_type.history[-2] if (min_type and len(min_type.history) >= 2) else None

        cur_book = dict(json.loads(now_snap["book"])) if now_snap else {}
        prev_book = dict(json.loads(prev_snap["book"])) if prev_snap and not c.bookless else cur_book
        book_levels = [
            {"price": p, "count": cur_book.get(p, 0), "delta": cur_book.get(p, 0) - prev_book.get(p, 0)}
            for p in sorted(cur_book.keys() | prev_book.keys())
            if cur_book.get(p, 0) > 0 or prev_book.get(p, 0) > 0
        ][:7]
        floor_count = cur_book.get(price, 0)

        ev = latest_event_by_cx.get(cx_no)
        mode_price = _mode_price(c.now) or price
        floor_type, floor_label = _parse_floor(_floor_type_for_min(c.now, price))

        cx_deals = deals_by_cx.get(cx_no, [])
        last_deal = cx_deals[0] if cx_deals else None
        gap = _pct(price, last_deal["price"]) if last_deal else None

        m_map = monthly_by_cx.get(cx_no, {})
        h_daily = hist_daily_by_cx.get(cx_no, [])
        h_daily_dates = [d for d, _ in h_daily]

        # Previous reference price: prefer event prev_price -> prev_snap -> recent v1 daily -> prev month offer_min
        prev_price = price
        if ev and ev["kind"] == "new_low" and ev.get("prev_price"):
            prev_price = ev["prev_price"]
        elif prev_snap and prev_snap["min_price"] and prev_snap["min_price"] != price:
            prev_price = prev_snap["min_price"]
        elif h_daily and h_daily[-1][1] != price:
            prev_price = h_daily[-1][1]
        else:
            prev_yms = sorted(ym for ym, (om, _) in m_map.items() if om is not None and ym < today.strftime("%Y-%m"))
            if prev_yms:
                prev_price = m_map[prev_yms[-1]][0] or price

        # Determine card status badge
        if ev and ev["kind"] == "new_low":
            kind = "new_low"
            delta_count = ev.get("delta_count") or floor_count
            exact = bool((ev.get("detail") or {}).get("exact", True))
            event_time = ev["created_at"]
        elif ev and ev["kind"] == "new_listing" and ev.get("important"):
            kind = "floor_add"
            delta_count = ev.get("delta_count") or 1
            exact = bool((ev.get("detail") or {}).get("exact", True))
            event_time = ev["created_at"]
        elif prev_price and price < prev_price:
            kind = "new_low"
            delta_count = floor_count
            exact = True
            event_time = max((s["observed_at"] for s in c.now), default=None)
        else:
            kind = "normal"
            delta_count = 0
            exact = True
            event_time = max((s["observed_at"] for s in c.now), default=None)

        # Build 26-point (~13M) dual stock trend merging v2 snapshots + v1 daily offers + 13M monthly offer_min
        c_counts = counts_by_cx.get(cx_no, [])
        c_count_dates = [d for d, _ in c_counts]
        deals_asc = list(reversed(cx_deals))

        trend_dates: list[str] = []
        trend_offer: list[float] = []
        trend_deal: list[float | None] = []
        trend_supply: list[int] = []
        trend_vol: list[int] = []

        first_day = buckets[0][0].isoformat()
        last_known_offer: int | None = None
        for ym in sorted(m_map):
            if ym <= first_day[:7] and m_map[ym][0]:
                last_known_offer = m_map[ym][0]
        last_known_deal: int | None = None
        for d in deals_asc:
            if d["date"] < first_day:
                last_known_deal = d["price"]
            else:
                break

        for idx_b, (start_d, end_d, label) in enumerate(buckets):
            s_iso, e_iso = start_d.isoformat(), end_d.isoformat()
            ym = e_iso[:7]
            trend_dates.append(label)

            # Historical v1 daily price within or just before bucket
            h_pos = bisect_right(h_daily_dates, e_iso)
            v1_p: int | None = None
            if h_pos > 0:
                hd_date, hd_price = h_daily[h_pos - 1]
                if hd_date >= s_iso or (end_d - date.fromisoformat(hd_date)).days <= 20:
                    v1_p = hd_price

            snap_p = c.price_on(e_iso)
            if idx_b == len(buckets) - 1:
                o_val = price
            elif snap_p is not None:
                o_val = snap_p
            elif v1_p is not None:
                o_val = v1_p
            elif ym in m_map and m_map[ym][0]:
                o_val = m_map[ym][0]
            elif last_known_offer is not None:
                o_val = last_known_offer
            else:
                o_val = None
            if o_val is not None:
                last_known_offer = o_val
            trend_offer.append(round(o_val / 10_000, 2) if o_val is not None else None)  # type: ignore[arg-type]

            bucket_deals = [d for d in deals_asc if s_iso <= d["date"] <= e_iso]
            if bucket_deals:
                last_known_deal = bucket_deals[-1]["price"]
            trend_deal.append(round(last_known_deal / 10_000, 2) if last_known_deal else None)
            trend_vol.append(len(bucket_deals))

            pos = bisect_right(c_count_dates, e_iso)
            if idx_b == len(buckets) - 1:
                sup_val = total_count
            elif pos > 0:
                sup_val = c_counts[pos - 1][1]
            else:
                sup_val = total_count
            trend_supply.append(sup_val)

        # Backfill leading None offers / deals cleanly
        first_valid_offer = next((v for v in trend_offer if v is not None), round(price / 10_000, 2))
        trend_offer = [first_valid_offer if v is None else v for v in trend_offer]

        first_valid_deal = next((v for v in trend_deal if v is not None), None)
        if first_valid_deal is not None:
            trend_deal = [first_valid_deal if v is None else v for v in trend_deal]
        else:
            trend_deal = list(trend_offer)

        # Compute all-time held peak & trough from ALL available asking-price history
        all_offer_pts: list[tuple[str, int]] = [(today.isoformat(), price)]
        for ym, (om, _) in m_map.items():
            if om and om > 0:
                all_offer_pts.append((f"{ym}-15", int(om)))
        for hd_date, hd_price in h_daily:
            if hd_price > 0:
                all_offer_pts.append((hd_date, hd_price))
        for t in c.used:
            for s in t.history:
                if s["min_price"] and s["min_price"] > 0:
                    all_offer_pts.append((s["observed_at"][:10], int(s["min_price"])))

        peak_date, peak_price = max(all_offer_pts, key=lambda x: (x[1], x[0]))
        trough_date, trough_price = min(all_offer_pts, key=lambda x: (x[1], x[0]))
        from_peak_pct = _pct(price, peak_price) if peak_price else 0.0
        from_trough_pct = _pct(price, trough_price) if trough_price else 0.0
        history_months = len({d[:7] for d, _ in all_offer_pts})

        supply_delta = (trend_supply[-1] - trend_supply[-2]) if len(trend_supply) >= 2 else 0
        row_keys = c.row.keys()
        pyeong_type = min_type.row["pyeong_type"] if min_type else (24 if area_band == "59" else 33)
        area_min = min_type.row["area_min"] if min_type else (59.0 if area_band == "59" else 84.0)

        listings.append(
            {
                "complex_no": cx_no,
                "richgo_id": c.row["richgo_id"],
                "name": c.row["name"],
                "region": c.row["region"] if "region" in row_keys else "seoul",
                "pool": c.row["pool"] if "pool" in row_keys else "seoul_top100",
                "district": c.row["district"],
                "dong": c.row["dong"] or "",
                "lat": c.row["lat"] if "lat" in row_keys else None,
                "lng": c.row["lng"] if "lng" in row_keys else None,
                "households": c.row["households"],
                "build_year": c.row["build_year"] if "build_year" in row_keys else None,
                "market_cap_eok": c.row["market_cap_eok"] if "market_cap_eok" in row_keys else None,
                "rank": c.row["rank"],
                "area_band": area_band,
                "pyeong_type": pyeong_type,
                "pyeong_label": f"{pyeong_type}평 ({area_min:.1f}㎡)",
                "floor_type": floor_type,
                "floor_label": floor_label,
                "price": price,
                "prev_price": prev_price,
                "mode_price": mode_price,
                "peak_price": peak_price,
                "peak_date": peak_date[:7],
                "from_peak_pct": from_peak_pct,
                "trough_price": trough_price,
                "trough_date": trough_date[:7],
                "from_trough_pct": from_trough_pct,
                "history_months": history_months,
                "has_daily_history": bool(h_daily),
                "floor_count": floor_count,
                "total_count": total_count,
                "supply_delta": supply_delta,
                "kind": kind,
                "delta_count": delta_count,
                "exact": exact,
                "event_time": event_time,
                "event_title": ev["title"] if ev else None,
                "event_body": ev["body"] if ev else None,
                "last_deal": last_deal,
                "gap_pct": gap,
                "drop": _drop(cx_deals, today),
                "by_hand": c.hand_date,
                "bookless": c.bookless,
                "seen_on": max((s["observed_at"] if c.bookless else t.row["checked_at"] or "" for t in c.used for s in t.history[-1:]), default="")[:10] or None,
                **top_deals.get(cx_no, {"top_deal": None, "covid_deal": None}),
                "deals": cx_deals[:4],
                "quarters": quarters.get(cx_no),
                "book": book_levels,
                "watched": cx_no in watch,
                "trend": {
                    "dates": trend_dates,
                    "offer": trend_offer,
                    "deal": trend_deal,
                    "supply": trend_supply,
                    "vol": trend_vol,
                },
            }
        )

    # Sort default order: new_low first -> floor_add -> steeper negative gap -> rank
    def _rank_key(item: dict[str, Any]) -> tuple[int, float, int]:
        pri = 0 if item["kind"] == "new_low" else 1 if item["kind"] == "floor_add" else 2
        gap_v = item["gap_pct"] if item["gap_pct"] is not None else 99.0
        return (pri, gap_v, item["rank"])

    listings.sort(key=_rank_key)

    # Auto-curate Top 10 spotlight cards (distinct complexes)
    spotlight: list[dict[str, str]] = []
    used_spot: set[str] = set()

    def _pick(candidates: list[dict[str, Any]], badge: str) -> None:
        for item in candidates:
            if item["complex_no"] not in used_spot:
                used_spot.add(item["complex_no"])
                spotlight.append({"complex_no": item["complex_no"], "badge": badge})
                return

    by_drop = sorted(
        [x for x in listings if x["price"] < x["prev_price"]],
        key=lambda x: ((x["price"] - x["prev_price"]) / max(x["prev_price"], 1), x["rank"]),
    )
    _pick(by_drop or listings, "01 · 최저가 하락 주목")

    by_gap = sorted(
        [x for x in listings if x["gap_pct"] is not None],
        key=lambda x: (x["gap_pct"], x["rank"]),
    )
    _pick(by_gap or listings, "02 · 실거래 대비 최대 할인")

    by_peak = sorted(
        [x for x in listings if x["from_peak_pct"] < 0],
        key=lambda x: (x["from_peak_pct"], x["rank"]),
    )
    _pick(by_peak or listings, "03 · 고점 대비 최대 하락")

    by_composite = sorted(
        listings,
        key=lambda x: (
            0 if x["kind"] == "new_low" else 1 if x["kind"] == "floor_add" else 2,
            (x["gap_pct"] if x["gap_pct"] is not None else 0.0) * 0.6 + x["from_peak_pct"] * 0.4,
            x["rank"],
        ),
    )
    for item in by_composite:
        if len(spotlight) >= 10:
            break
        if item["complex_no"] in used_spot:
            continue
        used_spot.add(item["complex_no"])
        num = f"{len(spotlight) + 1:02d}"
        if item["kind"] == "new_low":
            tag = f"{num} · 최저가 하락"
        elif item["kind"] == "floor_add":
            tag = f"{num} · 바닥가 신규"
        elif item["gap_pct"] is not None and item["gap_pct"] <= -5:
            tag = f"{num} · 실거래↓ 급매"
        elif item["from_peak_pct"] <= -10:
            tag = f"{num} · 고점↓ 주목"
        else:
            tag = f"{num} · 주목 급매"
        spotlight.append({"complex_no": item["complex_no"], "badge": tag})

    # Dynamic district summary matching selected (region, area)
    if region == "seoul" and area_band == "59":
        dist_list = districts(conn)["districts"]
    else:
        by_dist: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for x in listings:
            by_dist[x["district"]].append(x)
        dist_list = []
        for d_name, items in sorted(by_dist.items(), key=lambda kv: (-len(kv[1]), kv[0])):
            prices = sorted(i["price"] for i in items)
            dist_list.append(
                {
                    "name": d_name,
                    "complexes": len(items),
                    "households": sum(i["households"] for i in items),
                    "valid_count": len(items),
                    "mean": round(sum(prices) / len(prices)),
                    "median": prices[len(prices) // 2],
                    "listing_count": sum(i["total_count"] for i in items),
                    "change_7d": None,
                    "change_30d": None,
                    "spark": [],
                }
            )

    return {
        "region": region,
        "area": area_band,
        "region_counts": _region_counts(conn),
        "summary": {
            **summary(conn, sweep, next_check_at),
            "bootstrap": bootstrap_state or {"running": False, "done": len(loaded), "total": len(loaded), "message": None},
        },
        "districts": dist_list,
        "index_series": index_series(conn, "all"),
        "spotlight": spotlight,
        "listings": listings,
        "events": events(conn, limit=40)["items"],
    }


# ── Freshness dashboard (Naver asking prices pushed from the home PC) ───────

FRESH_BUCKETS = ("today", "yesterday", "week", "older", "none")


def _fresh_bucket(age_days: int | None) -> str:
    if age_days is None:
        return "none"
    if age_days <= 0:
        return "today"
    if age_days == 1:
        return "yesterday"
    if age_days <= 7:
        return "week"
    return "older"


def offer_freshness(conn: sqlite3.Connection, today: date | None = None) -> dict[str, Any]:
    """How recently every complex's asking price was refreshed, per area band and overall.

    Reads the latest row per (complex_no, area_band) from ``richgo_offers``, where offers pushed
    from the home PC are stored, and joins it onto every complex so complexes never fetched show up
    as ``none`` too.
    """
    now = now_iso()
    today_d = today or date.fromisoformat(now[:10])
    rows = conn.execute(
        """
        WITH latest AS (
            SELECT complex_no, area_band, date, asked_at, min_price, listing_count,
                   ROW_NUMBER() OVER (
                       PARTITION BY complex_no, area_band ORDER BY date DESC, asked_at DESC
                   ) AS rn
              FROM richgo_offers
        )
        SELECT c.complex_no, c.name, c.district, c.region, c.pool, c.rank,
               l.area_band, l.date, l.asked_at, l.min_price, l.listing_count
          FROM complexes c
          LEFT JOIN latest l ON l.complex_no = c.complex_no AND l.rn = 1
         ORDER BY CASE c.pool WHEN 'seoul_top100' THEN 0 WHEN 'seoul_2008' THEN 1 ELSE 2 END, c.rank
        """
    ).fetchall()

    complexes: dict[str, dict[str, Any]] = {}
    last_asked = ""
    for r in rows:
        no = r["complex_no"]
        if no not in complexes:
            complexes[no] = {
                "complex_no": no,
                "name": r["name"],
                "district": r["district"],
                "region": r["region"] or "seoul",
                "pool": r["pool"] or "seoul_top100",
                "rank": r["rank"],
                "bands": {"59": None, "84": None},
            }
        if r["asked_at"] and r["asked_at"] > last_asked:
            last_asked = r["asked_at"]
        band = r["area_band"]
        if band in ("59", "84") and r["date"]:
            try:
                age = (today_d - date.fromisoformat(str(r["date"])[:10])).days
            except ValueError:
                age = None
            complexes[no]["bands"][band] = {
                "date": str(r["date"])[:10],
                "asked_at": r["asked_at"],
                "min_price": r["min_price"],
                "listing_count": r["listing_count"],
                "age_days": age,
                "bucket": _fresh_bucket(age),
            }

    overall = {k: 0 for k in FRESH_BUCKETS}
    bands = {b: {k: 0 for k in FRESH_BUCKETS} for b in ("59", "84")}
    both_today = 0
    regions: dict[str, dict[str, int]] = defaultdict(lambda: {"total": 0, "today": 0})
    districts: dict[str, dict[str, int]] = defaultdict(lambda: {"total": 0, "today": 0})
    price_labels = ["~10억", "10~15억", "15~20억", "20~25억", "25~30억", "30억+"]
    price_edges = [100_000, 150_000, 200_000, 250_000, 300_000]
    price_bands: dict[str, list[int]] = {"59": [0] * len(price_labels), "84": [0] * len(price_labels)}

    def price_bin(manwon: int) -> int:
        for idx, edge in enumerate(price_edges):
            if manwon < edge:
                return idx
        return len(price_edges)

    for cx in complexes.values():
        ages = [o["age_days"] for o in cx["bands"].values() if o is not None and o["age_days"] is not None]
        bucket = _fresh_bucket(min(ages) if ages else None)
        cx["bucket"] = bucket
        overall[bucket] += 1
        has59 = cx["bands"]["59"] is not None
        has84 = cx["bands"]["84"] is not None
        if has59 and has84 and cx["bands"]["59"]["bucket"] == "today" and cx["bands"]["84"]["bucket"] == "today":
            both_today += 1
        for b in ("59", "84"):
            offer = cx["bands"][b]
            bands[b][offer["bucket"] if offer else "none"] += 1
            if offer and offer.get("min_price"):
                price_bands[b][price_bin(int(offer["min_price"]))] += 1
        reg = cx["region"]
        regions[reg]["total"] += 1
        if bucket == "today":
            regions[reg]["today"] += 1
        dist = cx["district"] or "기타"
        districts[dist]["total"] += 1
        if bucket == "today":
            districts[dist]["today"] += 1

    # Daily history: how many distinct complexes had any offer saved on each of the last 7 days.
    start_day = today_d - timedelta(days=6)
    daily_rows = conn.execute(
        """
        SELECT substr(date, 1, 10) AS day, COUNT(DISTINCT complex_no) AS n
          FROM richgo_offers
         WHERE date >= ? AND date <= ?
         GROUP BY day
        """,
        (start_day.isoformat(), today_d.isoformat()),
    ).fetchall()
    daily_map = {str(r["day"]): int(r["n"]) for r in daily_rows}
    daily = []
    for offset in range(7):
        d = start_day + timedelta(days=offset)
        daily.append({"date": d.isoformat(), "label": f"{d.month}/{d.day}", "complexes": daily_map.get(d.isoformat(), 0)})

    total = len(complexes)
    out: dict[str, Any] = {
        "today": today_d.isoformat(),
        "now": now,
        "total": total,
        "last_ingest_at": last_asked or None,
        "both_today": both_today,
        "overall": {
            **overall,
            "pct_today": round(overall["today"] / total * 100, 1) if total else 0.0,
            "pct_week": round((overall["today"] + overall["yesterday"] + overall["week"]) / total * 100, 1) if total else 0.0,
        },
        "bands": {
            b: {
                **counts,
                "pct_today": round(counts["today"] / total * 100, 1) if total else 0.0,
            }
            for b, counts in bands.items()
        },
        "regions": dict(regions),
        "districts": sorted(
            (
                {
                    "district": name,
                    "total": c["total"],
                    "today": c["today"],
                    "pct_today": round(c["today"] / c["total"] * 100, 1) if c["total"] else 0.0,
                }
                for name, c in districts.items()
            ),
            key=lambda r: (-r["total"], r["district"]),
        ),
        "price_bands": {"labels": price_labels, **price_bands},
        "daily": daily,
        "complexes": list(complexes.values()),
    }
    return out
