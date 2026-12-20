import json
import sqlite3
from datetime import date, datetime, timedelta
from pathlib import Path

import httpx
import pytest

from server import collector, config, db, repo
from server.models import KST, Deal, Event, Quote, Snapshot, UnitType
from server.sources.richgo import Chart, ComplexInfo, RichgoSource, SourceError, SourceUnavailable

FIXTURES = Path(__file__).parent / "fixtures" / "richgo"
UT = UnitType(7, "111515", "a1zUerj", 25, 59.96, 59.96, 746, False)
BOOK = {230000: 2, 235000: 3, 240000: 4}


class FakeSource:
    """A source whose order books are plain dicts. ``faults`` replaces single answers."""

    def __init__(self, db_path, books=None):
        self.db_path = db_path
        self.books = books or {}  # {unit_type_id: {price: count}}
        self.deals, self.monthly, self.infos = {}, {}, {}
        self.faults = {}  # {(method, id): [answer or exception or callable, ...]}, used up in order
        self.calls = []

    def _answer(self, method, key, value, *args):
        # Nobody may hold a write transaction while we are "on the network".
        probe = sqlite3.connect(self.db_path, timeout=0)
        probe.execute("BEGIN IMMEDIATE")
        probe.close()
        self.calls.append((method, key, *args))
        if self.faults.get((method, key)):
            value = self.faults[method, key].pop(0)
            value = value() if callable(value) else value
            if isinstance(value, BaseException):
                raise value
        return value

    def complex_info(self, richgo_id):
        return self._answer("info", richgo_id, self.infos.get(richgo_id))

    def quote(self, ut):
        book = self.books.get(ut.id, {})
        mode = min(book, key=lambda p: (-book[p], p), default=None)
        return self._answer("quote", ut.id, Quote(sum(book.values()), min(book, default=None), mode))

    def chart(self, ut, period="ThreeYears"):
        value = Chart(dict(self.books.get(ut.id, {})), self.deals.get(ut.id, []), self.monthly.get(ut.id, []))
        return self._answer("chart", ut.id, value, period)

    def counts(self, ut, start, end):
        sale = sum(self.books.get(ut.id, {}).values())
        return self._answer("counts", ut.id, [(end.isoformat(), sale, 1, 2)], start, end)

    def asked(self, method):
        return [c[1] for c in self.calls if c[0] == method]


@pytest.fixture
def clock(monkeypatch):
    """Time stands at 2026-12-20 13:40 and moves one second with every look at it."""

    class Clock:
        at = datetime(2026, 12, 20, 13, 40, tzinfo=KST)

        def __call__(self):
            self.at += timedelta(seconds=1)
            return self.at.isoformat(timespec="seconds")

        def forward(self, **delta):
            self.at += timedelta(**delta)

    clock = Clock()
    monkeypatch.setattr(collector, "now_iso", clock)
    return clock


def query(db_path, sql, *args):
    with db.session(db_path) as conn:
        return [tuple(r) for r in conn.execute(sql, args)]


def books(db_path):
    with db.session(db_path) as conn:
        return {i: s.book for i, s in repo.latest_snapshots(conn).items()}


@pytest.fixture
def world(db_path, clock):
    """``world(n)``: n complexes with one loaded 59㎡ type each, ids 1..n, and the source that serves them."""

    def build(n=3, book=BOOK):
        with db.session(db_path) as conn:
            for i in range(1, n + 1):
                no = str(1000 + i)
                row = dict(complex_no=no, name=f"단지{i}", district="송파구", dong=None, households=9000 - i, rank=i)
                repo.seed_complexes(conn, [row | {"richgo_id": f"r{i}"}])
                repo.upsert_unit_type(conn, complex_no=no, pyeong_type=25, area_min=59.9, area_max=59.9, households=100)
        source = FakeSource(db_path, {i: dict(book) for i in range(1, n + 1)})
        result = collector.sweep(source, "full", db_path)
        assert (result.checked, result.failed, result.events, result.error) == (n, 0, [], None)
        source.calls.clear()
        clock.forward(hours=1)
        return source

    return build


# ── diff ────────────────────────────────────────────────────────────────────


def snap(book, at="2026-12-20T13:40:00+09:00"):
    mode = min(book, key=lambda p: (-book[p], p), default=None)
    return Snapshot(UT.id, at, sum(book.values()), min(book, default=None), mode, book)


@pytest.mark.parametrize(
    "before, after, listing, low",
    [
        # listing = (price, delta_count, added, removed, net, exact, important)
        ({230000: 1}, {230000: 1}, None, None),
        ({230000: 2, 240000: 1}, {240000: 1}, None, None),
        ({230000: 1}, {}, None, None),
        ({}, {}, None, None),
        ({}, {240000: 2, 230000: 1}, (230000, 3, [[230000, 1], [240000, 2]], [], 3, True, True), None),
        ({230000: 1}, {230000: 1, 240000: 2}, (240000, 2, [[240000, 2]], [], 2, True, False), None),
        ({230000: 1}, {230000: 3}, (230000, 2, [[230000, 2]], [], 2, True, True), None),
        ({230000: 1}, {228000: 1, 230000: 1}, (228000, 1, [[228000, 1]], [], 1, True, True), (228000, 230000)),
        ({230000: 1, 240000: 1}, {230000: 1, 235000: 1}, (235000, 1, [[235000, 1]], [[240000, 1]], 0, False, False), None),
        ({230000: 3}, {229000: 1, 250000: 1}, (229000, 2, [[229000, 1], [250000, 1]], [[230000, 3]], -1, False, True), (229000, 230000)),
    ],
)
def test_diff(before, after, listing, low):
    prev, cur = snap(before, "2026-12-19T13:40:00+09:00"), snap(after)
    expected = []
    if listing:
        price, delta, added, removed, net, exact, important = listing
        detail = {"added": added, "removed": removed, "net": net, "exact": exact, "since": prev.observed_at}
        key = f"new_listing:7:{cur.observed_at}"
        expected.append(Event("new_listing", 7, cur.observed_at, key, price, None, delta, detail, important))
    if low:
        key, detail = f"new_low:7:{cur.observed_at}", {"since": prev.observed_at}
        expected.append(Event("new_low", 7, cur.observed_at, key, low[0], low[1], None, detail, True))
    assert collector.diff(UT, prev, cur) == expected
    assert (prev.book, cur.book) == (before, after)


# ── normal sweeps ───────────────────────────────────────────────────────────


def test_nothing_changed(world, db_path):
    source = world()
    before = query(db_path, "SELECT id, checked_at, chart_at FROM unit_types")
    result = collector.sweep(source, "full", db_path)
    assert (result.mode, result.checked, result.changed, result.failed) == ("full", 3, 0, 0)
    assert source.calls == [("quote", 1), ("quote", 2), ("quote", 3)]
    after = query(db_path, "SELECT id, checked_at, chart_at FROM unit_types")
    assert all(b[1] < a[1] and b[2] == a[2] for b, a in zip(before, after))
    assert query(db_path, "SELECT COUNT(*) FROM snapshots") == [(3,)]


def test_a_change_is_stored_and_reported_once(world, db_path):
    source = world()
    first = query(db_path, "SELECT observed_at FROM snapshots WHERE unit_type_id = 2")[0][0]
    source.books[2] = BOOK | {228000: 1}
    result = collector.sweep(source, "manual", db_path)
    assert source.asked("chart") == [2]
    assert (result.mode, result.checked, result.changed, result.failed) == ("manual", 3, 1, 0)
    assert [(e.kind, e.unit_type_id, e.price, e.detail["since"]) for e in result.events] == [
        ("new_listing", 2, 228000, first),
        ("new_low", 2, 228000, first),
    ]
    assert all(e.id for e in result.events)
    assert books(db_path)[2] == source.books[2]
    assert query(db_path, "SELECT COUNT(*) FROM events") == [(2,)]
    assert collector.sweep(source, "manual", db_path).events == []
    assert query(db_path, "SELECT mode, checked, changed, failed, error FROM sweeps ORDER BY id DESC LIMIT 2") == [
        ("manual", 3, 0, 0, None),
        ("manual", 3, 1, 0, None),
    ]


def test_order_book_is_refreshed_after_20_hours_even_if_the_quote_is_equal(world, db_path, clock):
    source = world(1)
    source.books[1] = {230000: 2, 236000: 2, 240000: 5}  # same total, minimum and mode
    clock.forward(hours=18, minutes=58)
    collector.sweep(source, "full", db_path)
    assert source.asked("chart") == [] and books(db_path)[1] == BOOK
    clock.forward(minutes=5)
    result = collector.sweep(source, "full", db_path)
    assert source.asked("chart") == [1]
    assert [e.detail["added"] for e in result.events] == [[[236000, 2], [240000, 1]]]


def test_another_mode_price_alone_is_corrected_without_a_snapshot(world, db_path):
    source = world(1)
    odd = Quote(9, 230000, 230000)
    source.faults["quote", 1] = [odd, odd]
    assert collector.sweep(source, "full", db_path).changed == 0
    assert collector.sweep(source, "full", db_path).changed == 0
    assert source.asked("chart") == [1]  # only the first time
    assert query(db_path, "SELECT mode_price FROM snapshots") == [(230000,)]


def test_daily_totals_once_a_day(world, db_path, clock):
    source = world(2)
    collector.sweep(source, "full", db_path)
    assert source.asked("counts") == []  # the first load has covered today
    clock.forward(days=1)
    collector.sweep(source, "full", db_path)
    collector.sweep(source, "full", db_path)
    week = (date(2026, 12, 15), date(2026, 12, 21))
    assert [c for c in source.calls if c[0] == "counts"] == [("counts", 1, *week), ("counts", 2, *week)]
    assert query(db_path, "SELECT date, sale, jeonse, rent FROM listing_counts WHERE unit_type_id = 1") == [
        ("2026-12-20", 9, 1, 2),
        ("2026-12-21", 9, 1, 2),
    ]


def test_failing_daily_totals_do_not_cost_us_the_prices(world, db_path, clock):
    source = world(3)
    clock.forward(days=1)
    source.faults["counts", 1] = [SourceUnavailable("HTTP 500")]
    source.books[3] = BOOK | {250000: 1}
    result = collector.sweep(source, "full", db_path)
    assert (result.checked, result.changed, result.failed, result.error) == (3, 1, 1, None)
    assert source.asked("counts") == [1]  # does not insist
    source.calls.clear()
    collector.sweep(source, "full", db_path)
    assert source.asked("counts") == [1, 2, 3]


def test_deals(world, db_path, clock):
    source = world(1)
    old = Deal("2026-10-20", 238000, 59.96, 3)  # 61 days ago
    edge = Deal("2026-10-21", 239000, 59.96, 4)
    fresh = Deal("2026-12-08", 245000, 59.96, None)
    source.deals[1] = [old, edge, fresh]
    source.books[1] = BOOK | {250000: 1}
    events = [e for e in collector.sweep(source, "full", db_path).events if e.kind == "new_deal"]
    assert [(e.price, e.detail, e.important) for e in events] == [
        (239000, {"date": "2026-10-21", "floor": 4, "dong": None, "area": 59.96}, False),
        (245000, {"date": "2026-12-08", "floor": None, "dong": None, "area": 59.96}, False),
    ]
    assert events[0].dedupe_key == "new_deal:1:2026-10-21:239000:59.96:4"
    source.deals[1] = [old, Deal("2026-10-21", 239000, 59.96, 4, "507동"), fresh]
    clock.forward(days=1)
    assert collector.sweep(source, "full", db_path).events == []
    assert query(db_path, "SELECT COUNT(*), MAX(dong) FROM deals") == [(3, "507동")]


def test_monthly_asking_prices_outlive_the_source(world, db_path, clock):
    source = world(1)
    source.monthly[1] = [("2025-11", 200000, 90000, 210000), ("2025-12", 201000, 90000, 211000)]
    clock.forward(days=1)
    collector.sweep(source, "full", db_path)
    source.monthly[1] = [("2025-11", 200500, None, None), ("2025-12", 201000, 90000, 209000)]
    clock.forward(days=1)
    collector.sweep(source, "full", db_path)
    assert query(db_path, "SELECT ym, sise, jeonse, offer_min FROM monthly_prices") == [
        ("2025-11", 200500, 90000, 210000),
        ("2025-12", 201000, 90000, 209000),
    ]


# ── trouble at the source is not a market event ─────────────────────────────


def state(db_path):
    """Everything a sweep could have stored about the market."""
    tables = ("snapshots", "events", "deals", "monthly_prices")
    return [query(db_path, f"SELECT * FROM {t}") for t in tables] + [query(db_path, "SELECT id, checked_at, chart_at FROM unit_types")]


@pytest.mark.parametrize("error", [SourceError("형식이 다릅니다"), SourceUnavailable("HTTP 503")])
@pytest.mark.parametrize("method", ["quote", "chart"])
def test_a_failed_type_is_left_alone(world, db_path, method, error):
    source = world(1)
    source.books[1] = {200000: 1}
    source.deals[1] = [Deal("2026-12-08", 245000, 59.96, 3)]
    source.faults[method, 1] = [error, error]
    before = state(db_path)
    result = collector.sweep(source, "full", db_path)
    assert (result.checked, result.changed, result.failed, result.events, result.error) == (0, 0, 1, [], None)
    assert state(db_path) == before
    # tried once more, unless the client had already given up after its own retries
    assert len(source.asked(method)) == (1 if isinstance(error, SourceUnavailable) else 2)


def test_second_try_rescues_a_type(world, db_path):
    source = world(1)
    source.books[1] = BOOK | {228000: 1}
    source.faults["chart", 1] = [SourceError("형식이 다릅니다")]
    result = collector.sweep(source, "full", db_path)
    assert (result.checked, result.failed, len(result.events)) == (1, 0, 2)
    assert source.asked("quote") == [1, 1]  # both answers again, they belong together


@pytest.mark.parametrize("book", [BOOK, BOOK | {245000: 5}, {231000: 10}, {}])
def test_order_book_must_match_the_quote(world, db_path, book):
    source = world(1)
    quote = Quote(10, 230000, 240000)
    source.faults["quote", 1] = [quote, quote]
    source.faults["chart", 1] = [Chart(book, [Deal("2026-12-08", 245000, 59.96, 3)], [])] * 2
    before = state(db_path)
    result = collector.sweep(source, "full", db_path)
    assert (result.checked, result.failed, result.events) == (0, 1, [])
    assert state(db_path) == before


def test_update_between_the_two_calls_is_sorted_out_by_the_second_try(world, db_path):
    source = world(1)
    source.books[1] = BOOK | {245000: 1}
    source.faults["quote", 1] = [Quote(8, 230000, 240000)]
    result = collector.sweep(source, "full", db_path)
    assert (result.checked, result.failed) == (1, 0)
    assert books(db_path)[1] == source.books[1]


def test_sudden_zero_needs_two_sweeps(world, db_path):
    source = world(3)
    source.books[2] = {}
    before = state(db_path)[0]
    result = collector.sweep(source, "full", db_path)
    assert (result.checked, result.changed, result.failed, result.error) == (2, 0, 1, None)
    assert state(db_path)[0] == before
    result = collector.sweep(source, "full", db_path)
    assert (result.checked, result.changed, result.failed, result.events) == (3, 1, 0, [])
    assert books(db_path) == {1: BOOK, 2: {}, 3: BOOK}


def test_recovery_from_a_passing_zero_is_silent(world, db_path):
    source = world(3)
    for _ in range(3):  # an earlier zero must not count once the type has answered normally
        source.books[2] = {}
        assert collector.sweep(source, "full", db_path).failed == 1
        source.books[2] = dict(BOOK)
        result = collector.sweep(source, "full", db_path)
        assert (result.checked, result.changed, result.failed, result.events) == (3, 0, 0, [])
    assert query(db_path, "SELECT COUNT(*) FROM snapshots") == [(3,)]


def test_zero_with_listings_in_the_book_is_a_failure(world, db_path):
    source = world(1)
    source.faults["quote", 1] = [Quote(0, None, None)] * 4
    for _ in range(2):
        assert collector.sweep(source, "full", db_path).failed == 1
    assert books(db_path)[1] == BOOK


def test_a_small_type_may_sell_out_at_once(world, db_path):
    source = world(2, book={230000: 4})
    source.books[1] = {}
    result = collector.sweep(source, "full", db_path)
    assert source.asked("chart") == [1]
    assert (result.checked, result.changed, result.failed, result.events) == (2, 1, 0, [])
    assert books(db_path)[1] == {}


@pytest.mark.parametrize("down", [range(1, 13), range(2, 13, 2)])  # everywhere, and scattered
def test_many_types_empty_at_once_is_an_outage(world, db_path, down):
    source = world(12)
    for i in down:
        source.books[i] = {}
    before = query(db_path, "SELECT * FROM snapshots")
    for _ in range(4):  # however long it lasts
        result = collector.sweep(source, "full", db_path)
        assert result.error and result.failed >= 5 and not result.events
    for i in down:
        source.books[i] = dict(BOOK)
    result = collector.sweep(source, "full", db_path)
    assert (result.checked, result.changed, result.failed, result.events, result.error) == (12, 0, 0, [], None)
    assert query(db_path, "SELECT * FROM snapshots") == before


def test_five_failures_in_a_row_stop_the_sweep(world, db_path):
    source = world(9)
    source.books[1] = BOOK | {250000: 1}
    for i in range(2, 10):
        source.faults["quote", i] = [SourceUnavailable("HTTP 503")]
    result = collector.sweep(source, "full", db_path)
    assert source.asked("quote") == [1, 2, 3, 4, 5, 6]
    assert (result.checked, result.changed, result.failed) == (1, 1, 5)
    assert "503" in result.error and len(result.events) == 1
    assert books(db_path)[1] == source.books[1]  # what was saved stays
    assert query(db_path, "SELECT checked, failed, error FROM sweeps ORDER BY id DESC LIMIT 1") == [(1, 5, result.error)]


def test_scattered_failures_do_not_stop_the_sweep(world, db_path):
    source = world(9)
    for i in (1, 2, 3, 4, 6, 7, 8, 9):
        source.faults["quote", i] = [SourceUnavailable("HTTP 503")]
    result = collector.sweep(source, "full", db_path)
    assert (result.checked, result.failed, result.error) == (1, 8, None)


def test_a_crash_closes_the_sweep_and_is_not_swallowed(world, db_path):
    source = world(2)
    source.faults["quote", 2] = [RuntimeError("버그")]
    with pytest.raises(RuntimeError):
        collector.sweep(source, "full", db_path)
    ((finished, checked, error),) = query(db_path, "SELECT finished_at, checked, error FROM sweeps ORDER BY id DESC LIMIT 1")
    assert finished and checked == 1 and "버그" in error


def test_two_sweeps_at_once_report_a_change_once(world, db_path):
    source = world(2)
    source.books[1] = BOOK | {228000: 1}
    other, results = FakeSource(db_path, source.books), []

    def meanwhile():
        results.append(collector.sweep(other, "manual", db_path))
        return Chart(dict(source.books[1]), [], [])

    source.faults["chart", 1] = [meanwhile]
    results.append(collector.sweep(source, "full", db_path))
    assert [len(r.events) for r in results] == [2, 0]
    assert query(db_path, "SELECT COUNT(*) FROM snapshots WHERE unit_type_id = 1") == [(2,)]


# ── canary ──────────────────────────────────────────────────────────────────


def test_canary_only_looks_at_the_busiest_types(world, db_path):
    source = world(9)
    for i, n in ((8, 50), (9, 60)):
        source.books[i] = {230000: n}
    collector.sweep(source, "full", db_path)
    source.calls.clear()
    result = collector.sweep(source, "canary", db_path)
    assert source.calls == [("quote", i) for i in (9, 8, 1, 2, 3, 4)]
    assert (result.mode, result.checked, result.changed, result.failed) == ("canary", 6, 0, 0)
    assert query(db_path, "SELECT mode FROM sweeps ORDER BY id DESC LIMIT 1") == [("canary",)]


def test_canary_goes_on_to_a_full_sweep_at_the_first_difference(world, db_path):
    source = world(9)
    source.books[2] = BOOK | {250000: 1}
    source.books[9] = BOOK | {250000: 1}
    result = collector.sweep(source, "canary", db_path)
    assert source.asked("quote") == [1, 2, 3, 4, 5, 6, 7, 8, 9]  # nothing is asked twice
    assert (result.mode, result.checked, result.changed, len(result.events)) == ("full", 9, 2, 2)
    assert query(db_path, "SELECT mode, checked, changed FROM sweeps ORDER BY id DESC LIMIT 2") == [("full", 9, 2), ("canary", 2, 1)]


def test_canary_failures(world, db_path):
    source = world(9)
    source.faults["quote", 1] = [SourceUnavailable("HTTP 503")]
    result = collector.sweep(source, "canary", db_path)
    assert (result.mode, result.checked, result.failed, result.error) == ("canary", 5, 1, None)
    for i in range(1, 7):
        source.faults["quote", i] = [SourceUnavailable("HTTP 503")]
    result = collector.sweep(source, "canary", db_path)
    assert (result.mode, result.checked, result.failed) == ("canary", 0, 5) and result.error


def test_canary_recovery_also_resets_a_zero(world, db_path):
    source = world(2)
    source.books[1] = {}
    assert collector.sweep(source, "canary", db_path).failed == 1
    source.books[1] = dict(BOOK)
    assert collector.sweep(source, "canary", db_path).mode == "canary"
    source.books[1] = {}
    assert collector.sweep(source, "canary", db_path).failed == 1
    assert books(db_path)[1] == BOOK


def test_sweep_without_any_types(db_path, clock):
    result = collector.sweep(FakeSource(db_path), "full", db_path)
    assert "bootstrap" in result.error and result.checked == 0
    with pytest.raises(ValueError):
        collector.sweep(FakeSource(db_path), "everything", db_path)


# ── bootstrap ───────────────────────────────────────────────────────────────


@pytest.fixture
def seeds(tmp_path, monkeypatch):
    """Five complexes: one with two 59㎡ types, one mixed, one without, one wrongly mapped, one unknown."""
    names = {"101": "두평형", "102": "혼합", "103": "없음", "104": "오매핑", "105": "미등록"}
    complexes = [
        dict(complex_no=no, complex_name=name, district="송파구", household_cnt=1000 - i, rank=i, pyeong_no="1")
        for i, (no, name) in enumerate(names.items(), 1)
    ]
    mapping = {no: {"danjiId": f"r{no}", "richgo_name": name} for no, name in names.items()}
    for attr, value in (("COMPLEXES_SEED", complexes), ("MAPPING_SEED", {"mapping": mapping})):
        path = tmp_path / f"{attr}.json"
        path.write_text(json.dumps(value, ensure_ascii=False), encoding="utf-8")
        monkeypatch.setattr(config, attr, path)


@pytest.fixture
def richgo(db_path, seeds, clock):
    source = FakeSource(db_path, {1: dict(BOOK), 2: {}, 3: {210000: 1}})
    source.infos = {
        "r101": ComplexInfo("101", "두평형", "가락동", [(18, 39.1, 55.99, 1), (24, 55.0, 56.0, 10), (26, 62.0, 63.0, 20), (33, 62.01, 84.9, 2)]),
        "r102": ComplexInfo("102", "혼합", "천호동", [(24, 50.48, 59.97, 215)]),
        "r103": ComplexInfo("103", "없음", "반포동", [(33, 84.9, 84.9, 2)]),
        "r104": ComplexInfo("999", "딴 단지", "방배동", [(24, 59.9, 59.9, 30)]),
    }
    source.deals[1] = [Deal("2026-12-08", 245000, 59.96, 3)]
    source.monthly[1] = [("2026-12", 250000, 100000, 230000)]
    return source


def test_bootstrap(richgo, db_path):
    lines = []
    assert collector.bootstrap(richgo, db_path, lines.append) is None
    assert query(db_path, "SELECT complex_no, dong, rank, richgo_id FROM complexes") == [
        ("101", "가락동", 1, "r101"),
        ("102", "천호동", 2, "r102"),
        ("103", "반포동", 3, "r103"),
    ]
    assert query(db_path, "SELECT complex_no, pyeong_type, households, mixed_area FROM unit_types") == [
        ("101", 24, 10, 1),
        ("101", 26, 20, 1),
        ("102", 24, 215, 1),
    ]
    assert books(db_path) == {1: BOOK, 2: {}, 3: {210000: 1}}
    assert query(db_path, "SELECT listing_count, min_price, mode_price FROM snapshots") == [
        (9, 230000, 240000),
        (0, None, None),
        (1, 210000, 210000),
    ]
    assert {c[2] for c in richgo.calls if c[0] == "chart"} == {"All"}
    assert {c[2:] for c in richgo.calls if c[0] == "counts"} == {(date(2025, 11, 16), date(2026, 12, 20))}  # 400 days
    assert [len(query(db_path, f"SELECT * FROM {t}")) for t in ("deals", "monthly_prices", "listing_counts")] == [1, 1, 3]
    assert query(db_path, "SELECT * FROM events") == []
    assert query(db_path, "SELECT mode, checked, changed, failed, error FROM sweeps") == [("bootstrap", 3, 3, 0, None)]
    report = "\n".join(lines)
    assert "오매핑(104)" in report and "999 딴 단지" in report and "미등록(105)" in report


def test_first_sweep_after_bootstrap_is_silent(richgo, db_path):
    collector.bootstrap(richgo, db_path)
    result = collector.sweep(richgo, "manual", db_path)
    assert (result.checked, result.changed, result.failed, result.events) == (3, 0, 0, [])


def test_bootstrap_again_asks_only_about_what_is_missing(richgo, db_path):
    collector.bootstrap(richgo, db_path)
    before, richgo.calls = state(db_path), []
    collector.bootstrap(richgo, db_path)
    assert richgo.calls == [("info", "r104"), ("info", "r105")]  # the mapping may have been corrected
    assert state(db_path) == before
    with db.session(db_path) as conn:
        repo.seed_complexes(conn, [dict(complex_no=n, name="", district="", dong=None, households=1, rank=9, richgo_id=f"r{n}") for n in ("104", "105")])
    richgo.calls = []
    collector.bootstrap(richgo, db_path)
    assert richgo.calls == []
    assert query(db_path, "SELECT name, rank FROM complexes WHERE complex_no = '104'") == [("오매핑", 4)]
    assert query(db_path, "SELECT COUNT(*) FROM sweeps") == [(2,)]  # nothing to do, nothing to record


@pytest.mark.parametrize("spot", [("info", "r102"), ("chart", 1), ("counts", 1), ("chart", 2), ("counts", 3)])
def test_bootstrap_resumes_after_an_interruption(richgo, db_path, spot):
    richgo.faults[spot] = [KeyboardInterrupt()]
    with pytest.raises(KeyboardInterrupt):
        collector.bootstrap(richgo, db_path)
    assert query(db_path, "SELECT error FROM sweeps WHERE finished_at IS NOT NULL")[0][0]
    done = {c[1] for c in richgo.calls if c[0] == "counts"} - {spot[1]}
    richgo.calls = []
    collector.bootstrap(richgo, db_path)
    assert not done & set(richgo.asked("chart"))
    assert books(db_path) == {1: BOOK, 2: {}, 3: {210000: 1}}
    assert [len(query(db_path, f"SELECT * FROM {t}")) for t in ("snapshots", "deals", "events")] == [3, 1, 0]


def test_bootstrap_gives_up_when_the_source_is_down(richgo, db_path):
    for no in range(101, 106):
        richgo.faults["info", f"r{no}"] = [SourceUnavailable("HTTP 503")]
    with pytest.raises(SourceError, match="503"):
        collector.bootstrap(richgo, db_path)
    assert query(db_path, "SELECT failed, error IS NOT NULL FROM sweeps") == [(5, 1)]
    collector.bootstrap(richgo, db_path)
    assert len(books(db_path)) == 3


@pytest.mark.parametrize(
    "method, answer",
    [("quote", Quote(9, 230000, 240000)), ("counts", [("2026-12-19", 5, 1, 1)])],
)
def test_bootstrap_does_not_start_from_a_false_zero(richgo, db_path, method, answer):
    richgo.faults[method, 2] = [answer, answer]
    collector.bootstrap(richgo, db_path)
    assert set(books(db_path)) == {1, 3}
    richgo.books[2] = dict(BOOK)
    result = collector.sweep(richgo, "full", db_path)  # a sweep makes up for it, with the full history
    assert (result.checked, result.failed, result.events) == (3, 0, [])
    assert ("chart", 2, "All") in richgo.calls and books(db_path)[2] == BOOK


# ── with the real client and samples, through the command line ──────────────


def test_command_line_with_recorded_answers(tmp_path, monkeypatch, caplog):
    sample = {k: json.loads((FIXTURES / f"a1zUerj_25_{k}.json").read_text(encoding="utf-8")) for k in ("today", "chart", "counts")}
    onepage = {"name": "헬리오시티", "sId": 111515, "bjdInfo": {"emd": "가락동"}}
    onepage["pyeongInfos"] = {"25": {"minPrivateArea": "59.96", "maxPrivateArea": "59.96", "households": 746}}
    answers = {
        "/danji/onepage": onepage,
        "/danji/chart": sample["chart"],
        "/danji/opengoods/today": sample["today"],
        "/danji/opengoods/today-count/chart": sample["counts"],
    }
    down = []

    def handler(request):
        if down:
            return httpx.Response(down[0])
        return httpx.Response(200, json={"statusCode": 200, "result": answers[request.url.path.removeprefix("/api/data")]})

    complexes = [dict(complex_no="111515", complex_name="헬리오시티", district="송파구", household_cnt=9510, rank=1)]
    for attr, value in (("COMPLEXES_SEED", complexes), ("MAPPING_SEED", {"mapping": {"111515": {"danjiId": "a1zUerj"}}})):
        (tmp_path / attr).write_text(json.dumps(value, ensure_ascii=False), encoding="utf-8")
        monkeypatch.setattr(config, attr, tmp_path / attr)
    path = tmp_path / "cli.db"
    monkeypatch.setattr(config, "DB_PATH", path)
    monkeypatch.setattr(
        collector, "RichgoSource", lambda: RichgoSource(httpx.MockTransport(handler), sleep=lambda s: None)
    )
    caplog.set_level("INFO")

    assert collector.main(["bootstrap"]) == 0
    assert "매물 166건, 실거래 95건" in caplog.text and "요청 3회" in caplog.text
    assert collector.main(["sweep"]) == 0
    assert query(path, "SELECT mode, checked, changed, failed FROM sweeps") == [("bootstrap", 1, 1, 0), ("manual", 1, 0, 0)]

    down.append(404)
    assert collector.main(["sweep", "--mode", "full"]) == 0  # one failed type is not a failed sweep
    answers["/danji/opengoods/today"], down[:] = None, []  # the whole answer is null
    assert collector.main(["sweep"]) == 0
    assert query(path, "SELECT checked, failed FROM sweeps ORDER BY id DESC LIMIT 2") == [(0, 1), (0, 1)]
    assert query(path, "SELECT listing_count, min_price, mode_price FROM snapshots") == [(166, 230000, 240000)]
    assert query(path, "SELECT * FROM events") == []
