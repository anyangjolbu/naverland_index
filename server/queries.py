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
from typing import Any

from . import alerts, config, repo, settings
from .models import EVENT_KINDS, KST, now_iso

Row = sqlite3.Row

RANGES = {"3m": 92, "6m": 183, "1y": 366, "all": 1_000_000}  # days
SPARK_DAYS = 30
DISTRICT_SPARK_DAYS = 90
COMPLEX_EVENTS = 50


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


def _load(conn: sqlite3.Connection, since: str = "", complex_no: str | None = None) -> list[_Complex]:
    """Complexes by rank, with the snapshots from the day ``since`` on and the one in force just before it."""
    which = {"since": since, "no": complex_no}
    history: dict[int, list[Row]] = defaultdict(list)
    for s in conn.execute(
        """
        SELECT s.* FROM unit_types u
          JOIN snapshots s ON s.unit_type_id = u.id AND s.observed_at >= IFNULL(
               (SELECT MAX(observed_at) FROM snapshots WHERE unit_type_id = u.id AND observed_at < :since), '')
         WHERE :no IS NULL OR u.complex_no = :no
         ORDER BY s.unit_type_id, s.observed_at, s.id
        """,
        which,
    ):
        history[s["unit_type_id"]].append(s)
    types: dict[str, list[_Type]] = defaultdict(list)
    for t in conn.execute("SELECT * FROM unit_types WHERE :no IS NULL OR complex_no = :no ORDER BY pyeong_type", which):
        types[t["complex_no"]].append(_Type(t, history[t["id"]]))
    rows = conn.execute("SELECT * FROM complexes WHERE :no IS NULL OR complex_no = :no ORDER BY rank", which)
    return [_Complex(r, types[r["complex_no"]]) for r in rows]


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


def _last_deals(conn: sqlite3.Connection, complex_no: str | None = None) -> dict[str, Row]:
    """Newest deal per complex. A deal knows its own area, so those of mixed types count here as well."""
    rows = conn.execute(
        """
        SELECT u.complex_no, d.* FROM unit_types u
          JOIN deals d ON d.id = (SELECT id FROM deals WHERE unit_type_id = u.id AND area BETWEEN :low AND :high
                                   ORDER BY deal_date DESC, id DESC LIMIT 1)
         WHERE :no IS NULL OR u.complex_no = :no
         ORDER BY d.deal_date, d.id
        """,
        {"low": config.AREA_MIN, "high": config.AREA_MAX, "no": complex_no},
    )
    return {r["complex_no"]: r for r in rows}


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


def complex_detail(conn: sqlite3.Connection, complex_no: str) -> dict[str, Any] | None:
    found = _load(conn, complex_no=complex_no)
    if not found:
        return None
    c = found[0]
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
         WHERE u.complex_no = ? AND d.area BETWEEN ? AND ? ORDER BY d.deal_date DESC, d.id DESC
        """,
        (complex_no, config.AREA_MIN, config.AREA_MAX),
    )
    return {
        "complex": _complex(c, _last_deals(conn, complex_no).get(complex_no), complex_no in _watch(conn)),
        "unit_types": [_unit_type(t) for t in c.types],
        "prices": [{"date": day, "min_price": c.price_on(day)} for day in known],
        "counts": _counts(conn, used),
        "monthly": [dict(r) for r in monthly],
        "deals": [dict(r) for r in deals],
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
        "checked_at": max((t.row["checked_at"] for t in types if t.row["checked_at"]), default=None),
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
    for c in _load(conn, _today().isoformat()):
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
        tier = "저층" if n <= 4 else ("중층" if n <= 12 else "고층")
        return tier, f"{n}층"
    return s, s


def _trend_buckets(today: date) -> list[tuple[date, date, str]]:
    """12 bi-weekly buckets spanning ~6 months ending today, labeled MM/DD."""
    points = 12
    step = 15
    ends = [today - timedelta(days=step * (points - 1 - i)) for i in range(points)]
    out: list[tuple[date, date, str]] = []
    for i, end_d in enumerate(ends):
        start_d = (ends[i - 1] + timedelta(days=1)) if i > 0 else (end_d - timedelta(days=step - 1))
        out.append((start_d, end_d, end_d.strftime("%m/%d")))
    return out


def mobile_dashboard(
    conn: sqlite3.Connection,
    sweep: dict[str, Any],
    next_check_at: str | None,
    bootstrap_state: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """All data needed by the mobile-first map + dual stock trend UI in one fast query."""
    today = _today()
    buckets = _trend_buckets(today)
    cutoff_180 = (today - timedelta(days=200)).isoformat()
    cutoff_7d = (today - timedelta(days=7)).isoformat()

    loaded = _load(conn, cutoff_180)
    watch = _watch(conn)

    # Map unit_type_id -> complex_no (only used 59㎡ unit types)
    ut_to_cx: dict[int, str] = {}
    used_ut_ids: set[int] = set()
    for c in loaded:
        for t in c.used:
            ut_to_cx[t.row["id"]] = c.row["complex_no"]
            used_ut_ids.add(t.row["id"])

    # Recent deals (last 14 months for accurate carry-forward deal trend & recent deals list)
    deal_cutoff = (today - timedelta(days=430)).isoformat()
    deals_by_cx: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in conn.execute(
        """
        SELECT u.complex_no, d.deal_date, d.price, d.floor, d.dong, d.area, d.deal_type
          FROM deals d JOIN unit_types u ON u.id = d.unit_type_id
         WHERE d.area BETWEEN ? AND ? AND d.deal_date >= ?
         ORDER BY d.deal_date DESC, d.id DESC
        """,
        (config.AREA_MIN, config.AREA_MAX, deal_cutoff),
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

    # Monthly offer_min + sise per complex
    monthly_by_cx: dict[str, dict[str, tuple[int | None, int | None]]] = defaultdict(dict)
    for r in conn.execute(
        """
        SELECT u.complex_no, m.ym, MIN(m.offer_min) AS offer_min, MIN(m.sise) AS sise
          FROM monthly_prices m JOIN unit_types u ON u.id = m.unit_type_id
         WHERE u.mixed_area = 0 OR NOT EXISTS (
               SELECT 1 FROM unit_types u2 WHERE u2.complex_no = u.complex_no AND u2.mixed_area = 0
         )
         GROUP BY u.complex_no, m.ym
         ORDER BY m.ym
        """
    ):
        monthly_by_cx[r["complex_no"]][r["ym"]] = (r["offer_min"], r["sise"])

    # Daily listing counts (last 200 days) aggregated per complex
    counts_by_cx: dict[str, list[tuple[str, int]]] = defaultdict(list)
    for r in conn.execute(
        """
        SELECT u.complex_no, lc.date, SUM(lc.sale) AS sale
          FROM listing_counts lc JOIN unit_types u ON u.id = lc.unit_type_id
         WHERE lc.date >= ?
           AND (u.mixed_area = 0 OR NOT EXISTS (
                SELECT 1 FROM unit_types u2 WHERE u2.complex_no = u.complex_no AND u2.mixed_area = 0
           ))
         GROUP BY u.complex_no, lc.date
         ORDER BY lc.date
        """,
        (cutoff_180,),
    ):
        counts_by_cx[r["complex_no"]].append((r["date"], int(r["sale"] or 0)))

    # Latest important event per complex (last 7 days)
    latest_event_by_cx: dict[str, dict[str, Any]] = {}
    for ev in events(conn, limit=120)["items"]:
        cx = ev["complex_no"]
        if cx not in latest_event_by_cx and ev["created_at"][:10] >= cutoff_7d:
            latest_event_by_cx[cx] = ev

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
        prev_book = dict(json.loads(prev_snap["book"])) if prev_snap else cur_book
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

        # Previous reference price: prefer event prev_price -> prev_snap.min_price -> previous month offer_min
        prev_price = price
        if ev and ev["kind"] == "new_low" and ev.get("prev_price"):
            prev_price = ev["prev_price"]
        elif prev_snap and prev_snap["min_price"] and prev_snap["min_price"] != price:
            prev_price = prev_snap["min_price"]
        else:
            m_map = monthly_by_cx.get(cx_no, {})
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

        # Build 12-point dual stock trend: offer (억), deal (억), supply (건), vol (건)
        m_map = monthly_by_cx.get(cx_no, {})
        c_counts = counts_by_cx.get(cx_no, [])
        c_count_dates = [d for d, _ in c_counts]
        deals_asc = list(reversed(cx_deals))

        trend_dates: list[str] = []
        trend_offer: list[float] = []
        trend_deal: list[float | None] = []
        trend_supply: list[int] = []
        trend_vol: list[int] = []

        # Seed initial offer / deal carry-forward from before first bucket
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

            # Offer price for bucket: snapshot if available at end_d, else monthly offer_min, else carry-forward
            snap_p = c.price_on(e_iso)
            if idx_b == len(buckets) - 1:
                o_val = price
            elif snap_p is not None:
                o_val = snap_p
            elif ym in m_map and m_map[ym][0]:
                o_val = m_map[ym][0]
            elif last_known_offer is not None:
                o_val = last_known_offer
            else:
                o_val = price
            last_known_offer = o_val
            trend_offer.append(round(o_val / 10_000, 2))

            # Deals inside bucket -> volume count + latest deal price carry-forward
            bucket_deals = [d for d in deals_asc if s_iso <= d["date"] <= e_iso]
            if bucket_deals:
                last_known_deal = bucket_deals[-1]["price"]
            trend_deal.append(round(last_known_deal / 10_000, 2) if last_known_deal else None)
            trend_vol.append(len(bucket_deals))

            # Supply count at end_d from listing_counts
            pos = bisect_right(c_count_dates, e_iso)
            if idx_b == len(buckets) - 1:
                sup_val = total_count
            elif pos > 0:
                sup_val = c_counts[pos - 1][1]
            else:
                sup_val = total_count
            trend_supply.append(sup_val)

        # Backfill leading None deals with first available deal price (or offer price if zero deals ever)
        first_valid_deal = next((v for v in trend_deal if v is not None), None)
        if first_valid_deal is not None:
            trend_deal = [first_valid_deal if v is None else v for v in trend_deal]
        else:
            trend_deal = list(trend_offer)

        supply_delta = (trend_supply[-1] - trend_supply[-2]) if len(trend_supply) >= 2 else 0
        row_keys = c.row.keys()
        pyeong_type = min_type.row["pyeong_type"] if min_type else 24
        area_min = min_type.row["area_min"] if min_type else 59.0

        listings.append(
            {
                "complex_no": cx_no,
                "richgo_id": c.row["richgo_id"],
                "name": c.row["name"],
                "district": c.row["district"],
                "dong": c.row["dong"] or "",
                "lat": c.row["lat"] if "lat" in row_keys else None,
                "lng": c.row["lng"] if "lng" in row_keys else None,
                "households": c.row["households"],
                "rank": c.row["rank"],
                "pyeong_type": pyeong_type,
                "pyeong_label": f"{pyeong_type}평 ({area_min:.1f}㎡)",
                "floor_type": floor_type,
                "floor_label": floor_label,
                "price": price,
                "prev_price": prev_price,
                "mode_price": mode_price,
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
                "deals": cx_deals[:4],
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

    # Auto-curate Top 3 spotlight cards (distinct complexes)
    spotlight: list[dict[str, str]] = []
    used_spot: set[str] = set()

    def _pick(candidates: list[dict[str, Any]], badge: str) -> None:
        for item in candidates:
            if item["complex_no"] not in used_spot:
                used_spot.add(item["complex_no"])
                spotlight.append({"complex_no": item["complex_no"], "badge": badge})
                return

    # 1) Biggest price drop (or lowest new_low in top complexes)
    by_drop = sorted(
        [x for x in listings if x["price"] < x["prev_price"]],
        key=lambda x: ((x["price"] - x["prev_price"]) / max(x["prev_price"], 1), x["rank"]),
    )
    _pick(by_drop or listings, "01 · 최저가 하락 주목")

    # 2) Steepest discount below recent real deal
    by_gap = sorted(
        [x for x in listings if x["gap_pct"] is not None],
        key=lambda x: (x["gap_pct"], x["rank"]),
    )
    _pick(by_gap or listings, "02 · 실거래 대비 최대 할인")

    # 3) Scarce bottom listing (1~3 listings at floor) with attractive price
    by_scarce = sorted(
        [x for x in listings if 1 <= x["floor_count"] <= 3],
        key=lambda x: (x["gap_pct"] if x["gap_pct"] is not None else 99.0, x["rank"]),
    )
    _pick(by_scarce or listings, "03 · 희소 바닥 매물")

    return {
        "summary": {
            **summary(conn, sweep, next_check_at),
            "bootstrap": bootstrap_state or {"running": False, "done": len(loaded), "total": 100, "message": None},
        },
        "districts": districts(conn)["districts"],
        "index_series": index_series(conn, "all"),
        "spotlight": spotlight,
        "listings": listings,
        "events": events(conn, limit=40)["items"],
    }
