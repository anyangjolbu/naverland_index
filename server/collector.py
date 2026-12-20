"""Collection: the first load, the periodic sweeps, and turning differences into events.

One rule shapes everything here: a failure at the source must never look like a market event.
What cannot be confirmed is not stored and counts as ``failed``. Answers are fetched first and
written afterwards in one short transaction per unit type, so the web server can keep writing.
"""

from __future__ import annotations

import argparse
import json
import logging
import sqlite3
import sys
from collections.abc import Callable, Iterable
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any, TypeVar

from . import config, db, repo
from .models import Deal, Event, Quote, Snapshot, UnitType, now_iso
from .sources.richgo import Chart, RichgoSource, SourceError, SourceUnavailable

log = logging.getLogger("naverland.collector")

CANARY_SIZE = 6
CHART_MAX_AGE = timedelta(hours=20)
COUNT_DAYS = 7
HISTORY_DAYS = 400
DEAL_NEWS_DAYS = 60
MAX_FAILURES = 5  # in a row
CONFIRM_ZERO_FROM = 5  # a type with this many listings must be found empty in two sweeps running

# Collector state kept in the ``settings`` table
COUNTED = "collector.counted"  # {unit_type_id: day its daily totals were last fetched}
WAITING = "collector.waiting"  # [unit_type_id] found empty once, not believed yet
BANDS_SYNCED = "collector.bands_synced"  # [complex_no] whose 59+84 unit types were synced from onepage

DbPath = Path | str | None
T = TypeVar("T")


@dataclass
class SweepResult:
    mode: str
    started_at: str
    finished_at: str | None = None
    checked: int = 0
    changed: int = 0
    failed: int = 0
    events: list[Event] = field(default_factory=list)
    error: str | None = None


# ── events ──────────────────────────────────────────────────────────────────


def diff(ut: UnitType, prev: Snapshot, cur: Snapshot) -> list[Event]:
    """The events between two order books of one unit type."""
    change = {p: cur.book.get(p, 0) - prev.book.get(p, 0) for p in sorted(prev.book.keys() | cur.book.keys())}
    added = [[price, n] for price, n in change.items() if n > 0]
    removed = [[price, -n] for price, n in change.items() if n < 0]
    events = []
    if added:
        count = sum(n for _, n in added)
        events.append(
            Event(
                kind="new_listing",
                unit_type_id=ut.id,
                created_at=cur.observed_at,
                dedupe_key=f"new_listing:{ut.id}:{cur.observed_at}",
                price=added[0][0],
                delta_count=count,
                detail={
                    "added": added,
                    "removed": removed,
                    "net": count - sum(n for _, n in removed),
                    "exact": not removed,
                    "since": prev.observed_at,
                },
                important=added[0][0] == cur.min_price,
            )
        )
    if prev.min_price and cur.min_price and cur.min_price < prev.min_price:
        events.append(
            Event(
                kind="new_low",
                unit_type_id=ut.id,
                created_at=cur.observed_at,
                dedupe_key=f"new_low:{ut.id}:{cur.observed_at}",
                price=cur.min_price,
                prev_price=prev.min_price,
                detail={"since": prev.observed_at},
                important=True,
            )
        )
    return events


def _deal_events(ut: UnitType, deals: Iterable[Deal], at: str) -> list[Event]:
    oldest = (_day(at) - timedelta(days=DEAL_NEWS_DAYS)).isoformat()
    return [
        Event(
            kind="new_deal",
            unit_type_id=ut.id,
            created_at=at,
            dedupe_key=f"new_deal:{ut.id}:{d.deal_date}:{d.price}:{d.area}:{d.floor}",
            price=d.price,
            detail={"date": d.deal_date, "floor": d.floor, "dong": d.dong, "area": d.area},
        )
        for d in deals
        if d.deal_date >= oldest
    ]


# ── one unit type ───────────────────────────────────────────────────────────


def _day(at: str) -> date:
    return date.fromisoformat(at[:10])


def _twice(read: Callable[..., T], *args: Any) -> T:
    """Ask again when an answer is unusable: two calls may straddle the source's daily update."""
    try:
        return read(*args)
    except SourceUnavailable:  # already retried with growing pauses
        raise
    except SourceError as e:
        log.info("다시 확인합니다: %s", e)
        return read(*args)


def _same(quote: Quote, snap: Snapshot) -> bool:
    return (quote.listing_count, quote.min_price, quote.mode_price) == (
        snap.listing_count,
        snap.min_price,
        snap.mode_price,
    )


def _read(
    source: RichgoSource, ut: UnitType, prev: Snapshot, chart_at: str, quotes: dict[int, Quote]
) -> tuple[Quote, Chart | None]:
    """Current values of a type; the chart only when the order book may have changed."""
    quote = quotes.pop(ut.id, None) or source.quote(ut)
    age = datetime.fromisoformat(now_iso()) - datetime.fromisoformat(chart_at)
    if _same(quote, prev) and age <= CHART_MAX_AGE:
        return quote, None
    chart = source.chart(ut)
    if (sum(chart.book.values()), min(chart.book, default=None)) != (quote.listing_count, quote.min_price):
        raise SourceError(f"호가창({sum(chart.book.values())}건)과 매물 수({quote.listing_count}건)가 다릅니다")
    return quote, chart


def _save(conn: sqlite3.Connection, ut: UnitType, snap: Snapshot, chart: Chart) -> tuple[bool, list[Event]]:
    """Store one fresh chart. Returns whether the order book changed, and the events that are new."""
    at = snap.observed_at
    row = conn.execute("SELECT * FROM snapshots WHERE unit_type_id = ? ORDER BY id DESC LIMIT 1", (ut.id,)).fetchone()
    seen_before = conn.execute("SELECT chart_at FROM unit_types WHERE id = ?", (ut.id,)).fetchone()["chart_at"]
    events: list[Event] = []
    prev = repo.to_snapshot(row) if row else None
    changed = prev is None or prev.book != snap.book
    if changed:
        repo.save_snapshot(conn, snap)
        if prev:
            events += diff(ut, prev, snap)
    elif prev.mode_price != snap.mode_price or (snap.floor_type and prev.floor_type != snap.floor_type):
        conn.execute(
            "UPDATE snapshots SET mode_price = ?, floor_type = COALESCE(?, floor_type) WHERE id = ?",
            (snap.mode_price, snap.floor_type, row["id"]),
        )

    new_deals = repo.save_deals(conn, ut.id, chart.deals, at)
    if seen_before:  # the first load is history, not news
        events += _deal_events(ut, new_deals, at)

    # The source drops monthly asking prices after 13 months; a later answer must not erase ours.
    rows = conn.execute("SELECT ym, sise, jeonse, offer_min FROM monthly_prices WHERE unit_type_id = ?", (ut.id,))
    known = {r["ym"]: tuple(r) for r in rows}
    merged = [
        tuple(old if new is None else new for new, old in zip(month, known.get(month[0], month)))
        for month in chart.monthly
    ]
    repo.save_monthly(conn, ut.id, merged)
    repo.mark_checked(conn, ut.id, at, chart=True)
    return changed, repo.add_events(conn, events)


def _first_load(source: RichgoSource, ut: UnitType, db_path: DbPath) -> Chart:
    """Full history and first snapshot of a type. Nothing in it is news, so there are no events."""
    today = _day(now_iso())
    chart = source.chart(ut, "All")
    counts = source.counts(ut, today - timedelta(days=HISTORY_DAYS - 1), today)
    if not chart.book:  # starting from a false zero would turn every listing into a new one later
        recent = counts[-1][1] if counts else 0
        if source.quote(ut).listing_count or recent >= CONFIRM_ZERO_FROM:
            raise SourceError("매물이 있는 평형인데 호가창이 비어 있습니다")
    book, at = chart.book, now_iso()
    mode = min(book, key=lambda price: (-book[price], price), default=None)
    with db.session(db_path) as conn:
        conn.execute("BEGIN IMMEDIATE")
        _save(
            conn,
            ut,
            Snapshot(ut.id, at, sum(book.values()), min(book, default=None), mode, book, floor_type=chart.floor_type),
            chart,
        )
        _save_counts(conn, ut, counts, today)
    return chart


def _save_counts(conn: sqlite3.Connection, ut: UnitType, rows: list[tuple[str, int, int, int]], today: date) -> None:
    repo.save_counts(conn, ut.id, rows)
    repo.set_setting(conn, COUNTED, repo.get_setting(conn, COUNTED, {}) | {str(ut.id): today.isoformat()})


# ── runs ────────────────────────────────────────────────────────────────────


class _Run:
    """One row in ``sweeps``, closed with the result even when the run dies halfway."""

    def __init__(self, mode: str, db_path: DbPath) -> None:
        self.result = SweepResult(mode, now_iso())
        self._db_path = db_path
        self.streak = 0

    def __enter__(self) -> _Run:
        with db.session(self._db_path) as conn:
            self._id = repo.start_sweep(conn, self.result.mode, self.result.started_at)
            self.names = dict(conn.execute("SELECT complex_no, name FROM complexes").fetchall())
        return self

    def __exit__(self, kind: type[BaseException] | None, error: BaseException | None, _: object) -> None:
        r = self.result
        if kind and not r.error:
            r.error = f"예기치 않게 중단되었습니다 ({kind.__name__}: {error})"
        r.finished_at = now_iso()
        with db.session(self._db_path) as conn:
            repo.finish_sweep(
                conn, self._id, checked=r.checked, changed=r.changed, failed=r.failed, error=r.error, at=r.finished_at
            )
        log.info("%s 끝: 확인 %d, 변화 %d, 실패 %d, 이벤트 %d", r.mode, r.checked, r.changed, r.failed, len(r.events))

    def label(self, ut: UnitType) -> str:
        return f"{self.names.get(ut.complex_no, ut.complex_no)} {ut.pyeong_type}평"

    def ok(self, *, changed: bool = False) -> None:
        self.streak = 0
        self.result.checked += 1
        self.result.changed += changed

    def fail(self, what: str, why: object) -> bool:
        """Count a failure. True when it is time to stop."""
        self.streak += 1
        self.result.failed += 1
        log.warning("%s: %s", what, why)
        if self.streak >= MAX_FAILURES:
            self.result.error = f"{MAX_FAILURES}번 연속 실패해 수집을 중단했습니다. 마지막 원인: {why}"
        return self.result.error is not None


def sweep(source: RichgoSource, mode: str, db_path: DbPath = None) -> SweepResult:
    """Compare every type with its last snapshot and store what changed.

    "canary" only looks at the busiest types and goes on to a full sweep, with its own row in
    ``sweeps``, as soon as one of them differs.
    """
    if mode not in ("canary", "full", "manual"):
        raise ValueError(f"unknown sweep mode {mode!r}")
    quotes: dict[int, Quote] = {}
    if mode == "canary":
        result = _canary(source, db_path, quotes)
        if not result.changed:
            return result
        mode = "full"
    return _full(source, mode, db_path, quotes)


def _canary(source: RichgoSource, db_path: DbPath, quotes: dict[int, Quote]) -> SweepResult:
    with _Run("canary", db_path) as run:
        with db.session(db_path) as conn:
            last = repo.latest_snapshots(conn)
            units = [ut for ut in repo.unit_types(conn) if ut.id in last]
        for ut in sorted(units, key=lambda u: -last[u.id].listing_count)[:CANARY_SIZE]:
            try:
                quotes[ut.id] = _twice(source.quote, ut)
            except SourceError as e:
                if run.fail(run.label(ut), e):
                    break
                continue
            if not _same(quotes[ut.id], last[ut.id]):
                run.ok(changed=True)
                break
            with db.session(db_path) as conn:
                repo.mark_checked(conn, ut.id, now_iso())
                _believe(conn, ut)
            run.ok()
    return run.result


def _full(source: RichgoSource, mode: str, db_path: DbPath, quotes: dict[int, Quote]) -> SweepResult:
    with _Run(mode, db_path) as run:
        result = run.result
        with db.session(db_path) as conn:
            units, last = repo.unit_types(conn), repo.latest_snapshots(conn)
            chart_at = dict(conn.execute("SELECT id, chart_at FROM unit_types").fetchall())
        if not units:
            result.error = "등록된 평형이 없습니다. 먼저 초기 적재(bootstrap)를 실행하세요"
        log.info("%s 시작: 평형 %d개", mode, len(units))
        emptied: list[tuple[UnitType, Snapshot, Chart]] = []

        for i, ut in enumerate(units, 1):
            prev = last.get(ut.id)
            try:
                if prev is None or chart_at[ut.id] is None:
                    _twice(_first_load, source, ut, db_path)
                    run.ok(changed=True)
                    continue
                quote, chart = _twice(_read, source, ut, prev, chart_at[ut.id], quotes)
            except SourceError as e:
                if run.fail(run.label(ut), e):
                    break
                continue

            at = now_iso()
            snap = Snapshot(
                ut.id,
                at,
                quote.listing_count,
                quote.min_price,
                quote.mode_price,
                chart.book if chart else {},
                floor_type=chart.floor_type if chart else (prev.floor_type if prev else None),
            )
            if prev.listing_count and not quote.listing_count:
                emptied.append((ut, snap, chart))  # judged after the loop, when the whole picture is known
                if run.fail(run.label(ut), "매물이 모두 사라져 확인이 필요합니다"):
                    break
                continue
            changed, events = False, []
            with db.session(db_path) as conn:
                conn.execute("BEGIN IMMEDIATE")  # another process may have swept since ``last`` was read
                if chart:
                    changed, events = _save(conn, ut, snap, chart)
                else:
                    repo.mark_checked(conn, ut.id, at)
                _believe(conn, ut)
            run.ok(changed=changed)
            result.events += events
            if changed:
                log.info("[%d/%d] %s: %d → %d건", i, len(units), run.label(ut), prev.listing_count, quote.listing_count)

        _judge_emptied(run, db_path, emptied, last)
        if not result.error:
            _refresh_counts(source, run, db_path, units)
    return run.result


def _believe(conn: sqlite3.Connection, ut: UnitType) -> None:
    """The type answered normally, so an earlier empty answer no longer counts towards two in a row."""
    waiting = repo.get_setting(conn, WAITING, [])
    if ut.id in waiting:
        repo.set_setting(conn, WAITING, [i for i in waiting if i != ut.id])


def _judge_emptied(
    run: _Run, db_path: DbPath, emptied: list[tuple[UnitType, Snapshot, Chart]], last: dict[int, Snapshot]
) -> None:
    """Accept or hold the types whose listings all disappeared; until here they count as failed.

    Markets do not sell out everywhere at once, but the source does have days without any data.
    """
    large = {ut.id for ut, _, _ in emptied if last[ut.id].listing_count >= CONFIRM_ZERO_FROM}
    if len(large) >= MAX_FAILURES and not run.result.error:
        run.result.error = f"매물이 있던 평형 {len(large)}개가 한꺼번에 0건으로 나와 저장하지 않았습니다 (소스 장애로 추정)"
    if not emptied:
        return
    with db.session(db_path) as conn:
        conn.execute("BEGIN IMMEDIATE")
        waiting = set(repo.get_setting(conn, WAITING, []))
        if run.result.error:
            waiting.clear()
            emptied = []
        for ut, snap, chart in emptied:
            if ut.id in large - waiting:
                waiting.add(ut.id)
                continue
            waiting.discard(ut.id)
            changed, events = _save(conn, ut, snap, chart)
            run.result.failed -= 1
            run.ok(changed=changed)
            run.result.events += events
        repo.set_setting(conn, WAITING, sorted(waiting))


def _refresh_counts(source: RichgoSource, run: _Run, db_path: DbPath, units: list[UnitType]) -> None:
    """Daily totals of the last week, once a day per type. The first failure leaves the rest to the next sweep."""
    today = _day(run.result.started_at)
    with db.session(db_path) as conn:
        counted = repo.get_setting(conn, COUNTED, {})
    for ut in units:
        if counted.get(str(ut.id)) == today.isoformat():
            continue
        try:
            rows = _twice(source.counts, ut, today - timedelta(days=COUNT_DAYS - 1), today)
        except SourceError as e:
            run.fail(f"{run.label(ut)} 일별 매물 수", e)
            return
        with db.session(db_path) as conn:
            conn.execute("BEGIN IMMEDIATE")
            _save_counts(conn, ut, rows, today)


# ── first load of everything ────────────────────────────────────────────────


def _seeds() -> list[dict[str, Any]]:
    complexes = json.loads(config.COMPLEXES_SEED.read_text(encoding="utf-8"))
    mapping = json.loads(config.MAPPING_SEED.read_text(encoding="utf-8"))["mapping"]
    seen: set[str] = set()
    out: list[dict[str, Any]] = []
    for c in sorted(complexes, key=lambda c: c["rank"]):
        cno = str(c["complex_no"])
        seen.add(cno)
        out.append(
            {
                "complex_no": cno,
                "name": c["complex_name"],
                "district": c["district"],
                "dong": c.get("dong"),
                "households": c["household_cnt"],
                "rank": c["rank"],
                "richgo_id": mapping.get(cno, {}).get("danjiId", ""),
                "region": c.get("region") or "seoul",
                "pool": c.get("pool") or "seoul_top100",
                "build_year": c.get("build_year"),
                "market_cap_eok": c.get("market_cap_eok"),
                "lat": c.get("lat"),
                "lng": c.get("lng"),
            }
        )

    # Extra pools (Seoul 2008+ 300+ hh & Gyeonggi Top 100 by market cap) live alongside COMPLEXES_SEED
    seed_dir = config.COMPLEXES_SEED.parent
    for extra_name, default_region, default_pool in (
        (config.SEOUL_2008_SEED.name, "seoul", "seoul_2008"),
        (config.GYEONGGI_SEED.name, "gyeonggi", "gyeonggi_top100"),
    ):
        extra_path = seed_dir / extra_name
        if not extra_path.exists():
            continue
        for c in json.loads(extra_path.read_text(encoding="utf-8")):
            cno = str(c["complex_no"])
            if cno in seen:
                continue
            seen.add(cno)
            out.append(
                {
                    "complex_no": cno,
                    "name": c["complex_name"],
                    "district": c["district"],
                    "dong": c.get("dong"),
                    "households": c["household_cnt"],
                    "rank": c["rank"],
                    "richgo_id": c.get("richgo_id", ""),
                    "region": c.get("region") or default_region,
                    "pool": c.get("pool") or default_pool,
                    "build_year": c.get("build_year"),
                    "market_cap_eok": c.get("market_cap_eok"),
                    "lat": c.get("lat"),
                    "lng": c.get("lng"),
                }
            )
    return out


def _matching_types(
    all_types: list[tuple[int, float, float, int]], *, include_84: bool
) -> list[tuple[int, float, float, int, str]]:
    """Select unit types matching 59㎡ (and optionally 84㎡), tagged with area_band."""
    bands = ("59", "84") if include_84 else ("59",)
    chosen: list[tuple[int, float, float, int, str]] = []
    for pyeong, area_min, area_max, households in all_types:
        for band in bands:
            lo, hi = config.AREA_BANDS[band]
            if area_max >= lo and area_min <= hi:
                chosen.append((pyeong, area_min, area_max, households, band))
                break
    return chosen


def bootstrap(
    source: RichgoSource,
    db_path: DbPath = None,
    progress: Callable[[str], None] | None = None,
    *,
    include_84: bool = False,
) -> None:
    """Register the complexes and their 59㎡ (and optionally 84㎡) types, load history and take first snapshots.

    Creates no events. Running it again continues where it stopped and asks nothing twice.
    Raises ``SourceError`` when the source keeps failing; what was loaded stays.
    """
    say = progress or log.info
    db.init_db(db_path)
    with db.session(db_path) as conn:
        registered = dict(conn.execute("SELECT complex_no, richgo_id FROM complexes").fetchall())
        synced_84 = set(repo.get_setting(conn, BANDS_SYNCED, [])) if include_84 else set()
        seeds = _seeds()
        new = [
            s
            for s in seeds
            if registered.get(s["complex_no"]) != s["richgo_id"]
            or (include_84 and s["complex_no"] not in synced_84)
        ]
        repo.seed_complexes(conn, [s for s in seeds if s not in new])  # picks up edited names and ranks
        if not new and not _unloaded(conn):
            say("이미 모두 적재되어 있습니다")
            return

    skipped = []
    with _Run("bootstrap", db_path) as run:
        for i, seed in enumerate(new, 1):
            label = f"[{i}/{len(new)}] {seed['name']}"
            if not seed["richgo_id"]:
                skipped.append(f"{seed['name']}({seed['complex_no']}): 리치고 매핑이 없음")
                say(f"{label}: 건너뜀")
                continue
            try:
                info = _twice(source.complex_info, seed["richgo_id"])
            except SourceError as e:
                say(f"{label}: 실패, {e}")
                if run.fail(seed["name"], e):
                    raise SourceError(run.result.error) from e
                continue
            run.streak = 0
            if info is None or info.sid != seed["complex_no"]:
                found = f"{info.sid} {info.name}" if info else "없음"
                skipped.append(f"{seed['name']}({seed['complex_no']}): 리치고 {seed['richgo_id']} 는 다른 단지 ({found})")
                say(f"{label}: 건너뜀")
                continue
            types = _matching_types(info.types, include_84=include_84)
            with db.session(db_path) as conn:
                repo.seed_complexes(
                    conn,
                    [
                        {
                            **seed,
                            "dong": info.dong or seed.get("dong"),
                            "lat": info.lat if info.lat is not None else seed.get("lat"),
                            "lng": info.lng if info.lng is not None else seed.get("lng"),
                            "build_year": info.build_year or seed.get("build_year"),
                        }
                    ],
                )
                for pyeong, area_min, area_max, households, band in types:
                    repo.upsert_unit_type(
                        conn,
                        complex_no=seed["complex_no"],
                        pyeong_type=pyeong,
                        area_min=area_min,
                        area_max=area_max,
                        households=households,
                        area_band=band,
                    )
                if include_84:
                    synced_84.add(seed["complex_no"])
                    repo.set_setting(conn, BANDS_SYNCED, sorted(synced_84))
            say(f"{label}: 평형 {len(types)}개")

        with db.session(db_path) as conn:
            units = _unloaded(conn)
            run.names = dict(conn.execute("SELECT complex_no, name FROM complexes").fetchall())
        for i, ut in enumerate(units, 1):
            label = f"[{i}/{len(units)}] {run.label(ut)}"
            try:
                chart = _twice(_first_load, source, ut, db_path)
            except SourceError as e:
                say(f"{label}: 실패, {e}")
                if run.fail(run.label(ut), e):
                    raise SourceError(run.result.error) from e
                continue
            run.ok(changed=True)
            say(f"{label}: 매물 {sum(chart.book.values())}건, 실거래 {len(chart.deals)}건")
    for line in skipped:
        say(f"확인 필요: {line}")


def _unloaded(conn: sqlite3.Connection) -> list[UnitType]:
    waiting = {r["id"] for r in conn.execute("SELECT id FROM unit_types WHERE chart_at IS NULL")}
    return [ut for ut in repo.unit_types(conn) if ut.id in waiting]


# ── command line ────────────────────────────────────────────────────────────


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m server.collector", description="리치고 59㎡ 호가 수집")
    parser.add_argument("command", choices=["bootstrap", "sweep"])
    parser.add_argument("--mode", choices=["canary", "full", "manual"], default="manual", help="sweep 방식")
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)

    db.init_db()
    source = RichgoSource()
    try:
        if args.command == "bootstrap":
            bootstrap(source)
            error = None
        else:
            error = sweep(source, args.mode).error
    except SourceError as e:
        error = str(e)
    finally:
        source.close()
    log.info("요청 %d회", source.requests)
    if error:
        log.error("오류: %s", error)
    return 1 if error else 0


if __name__ == "__main__":
    sys.exit(main())
