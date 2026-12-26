import json
import threading
from datetime import date, datetime, timedelta, timezone
from email.utils import format_datetime
from pathlib import Path

import httpx
import pytest

from server.models import Deal, Quote, UnitType
from server.sources.richgo import RichgoSource, SourceError, SourceUnavailable

FIXTURES = Path(__file__).parent / "fixtures" / "richgo"
STEMS = sorted(p.name.removesuffix("_chart.json") for p in FIXTURES.glob("*_chart.json"))
HELIO = UnitType(1, "111515", "a1zUerj", 25, 59.96, 59.96, 746, False)


class Clock:
    def __init__(self):
        self.now, self.slept = 100.0, []

    def __call__(self):
        return self.now

    def sleep(self, seconds):
        self.slept.append(round(seconds, 3))
        self.now += seconds


def fixture(stem, kind):
    return json.loads((FIXTURES / f"{stem}_{kind}.json").read_text(encoding="utf-8"))


def ok(result, **extra):
    """The envelope as really sent: no ``isError`` on success."""
    body = {"version": None, "statusCode": 200, "message": None, "responseException": None, "result": result}
    return httpx.Response(200, json=body | extra)


def make(*answers, took=0.0):
    """A source that gets these answers in turn (the last one repeats), its clock and the requests it sent."""
    clock, sent, queue = Clock(), [], list(answers)

    def handler(request):
        sent.append(request)
        clock.now += took
        answer = queue.pop(0) if len(queue) > 1 else queue[0]
        if isinstance(answer, Exception):
            raise answer
        return httpx.Response(answer.status_code, headers=answer.headers, content=answer.content)

    return RichgoSource(httpx.MockTransport(handler), clock=clock, sleep=clock.sleep), clock, sent


def today(**changes):
    return ok(fixture("a1zUerj_25", "today") | changes)


def chart(**changes):
    return ok(fixture("a1zUerj_25", "chart") | changes)


# ── good answers ────────────────────────────────────────────────────────────


@pytest.mark.parametrize("stem", STEMS)
def test_real_samples_are_consistent(stem):
    richgo_id, pyeong = stem.split("_")
    raw = fixture(stem, "chart")
    ut = UnitType(1, str(raw["danjiInfo"]["sId"]), richgo_id, int(pyeong), 59, 60, 1, False)
    source, _, _ = make(ok(fixture(stem, "today")), ok(raw), ok(fixture(stem, "counts")))
    quote, got, counts = source.quote(ut), source.chart(ut), source.counts(ut, date(2026, 9, 22), date(2026, 12, 20))

    assert (sum(got.book.values()), min(got.book)) == (quote.listing_count, quote.min_price)
    assert got.book[quote.mode_price] == max(got.book.values())
    in_range = [d for i in raw["items"] for d in i.get("m") or [] if 56 <= float(d["t"]) <= 62]
    assert [(d.price, d.floor) for d in got.deals] == [(d["p"], d["f"]) for d in in_range]
    assert [m[0] for m in got.monthly] == [i["y"].replace(".", "-") for i in raw["items"]]
    assert len(counts) == 89 and counts[-1][0] == "2026-12-20"


def test_values_and_units():
    source, _, _ = make(today(), chart(), ok(fixture("a1zUerj_25", "counts")))
    assert source.quote(HELIO) == Quote(166, 230000, 240000)
    got = source.chart(HELIO)
    assert got.book[240000] == 45
    assert got.deals[0] == Deal("2024-01-06", 164000, 59.96, 3, "507동", "중개거래")
    assert got.monthly[0] == ("2024-01", 166251, 89731, None)
    assert got.monthly[-1][0] == "2026-12" and got.monthly[-1][3] == 240000
    assert source.counts(HELIO, date(2026, 9, 22), date(2026, 12, 20))[0] == ("2026-09-22", 149, 37, 85)


def test_requests_follow_the_contract_and_reveal_nothing():
    source, _, sent = make(today(), chart(), chart(), ok([]), ok(None))
    source.quote(HELIO)
    source.chart(HELIO)
    source.chart(HELIO, "All")
    source.counts(HELIO, date(2026, 12, 14), date(2026, 12, 20))
    source.complex_info("a1zUerj")
    base = {"danjiId": "a1zUerj", "pyeongType": 25, "tradeType": "Meme"}
    assert [(r.method, r.url.path.removeprefix("/api/data")) for r in sent] == [
        ("GET", "/danji/opengoods/today"),
        ("POST", "/danji/chart"),
        ("POST", "/danji/chart"),
        ("POST", "/danji/opengoods/today-count/chart"),
        ("GET", "/danji/onepage"),
    ]
    assert dict(sent[0].url.params) == {k: str(v) for k, v in base.items()}
    assert json.loads(sent[1].content) == base | {"periodType": "ThreeYears"}
    assert json.loads(sent[2].content) == base | {"periodType": "All"}
    assert json.loads(sent[3].content) == base | {"startDate": "2026-12-14", "endDate": "2026-12-20"}
    assert {r.url.host for r in sent} == {"api-m.richgo.ai"}
    assert {r.headers["user-agent"] for r in sent} == {f"python-httpx/{httpx.__version__}"}
    assert source.requests == 5


def test_no_listings():
    source, _, _ = make(ok(None), today(listingCount=0, minPrice=None, marketModePrice=None))
    assert source.quote(HELIO) == source.quote(HELIO) == Quote(0, None, None)


def test_deals_outside_59_are_dropped():
    raw = fixture("a5aNHtn_24", "chart")
    assert "50.48" in {d["t"] for i in raw["items"] for d in i.get("m") or []}
    source, _, _ = make(ok(raw))
    deals = source.chart(UnitType(2, "141005", "a5aNHtn", 24, 50.48, 59.97, 215, True)).deals
    assert len(deals) == 11 and {d.area for d in deals} == {59.97}


def test_chart_with_gaps():
    deal = {"d": None, "y": "2026.12.01", "t": "59.96", "p": 240000, "f": None, "telNo": "02-123-4567"}
    source, _, _ = make(
        chart(
            items=[
                {"y": "2026.11"},
                {"y": "2026.12", "m": [deal, deal | {"p": None}, deal | {"t": None}, deal | {"y": "미정"}], "s": None},
            ],
            orderBooks=[
                {"price": 230000, "sellCount": 1, "telNo": "02-123-4567"},
                {"price": 230000, "sellCount": 2},
                {"price": 231000, "sellCount": 0},
            ],
        ),
        chart(orderBooks=None, items=None),
    )
    got = source.chart(HELIO)
    assert got.book == {230000: 3}
    assert got.deals == [Deal("2026-12-01", 240000, 59.96, None, None, None)]
    assert got.monthly == [("2026-11", None, None, None), ("2026-12", None, None, None)]
    assert "4567" not in repr(got)
    assert source.chart(HELIO).book == {}


def test_complex_info():
    pyeong = {"minPrivateArea": "59.96", "maxPrivateArea": "59.96", "households": 746}
    types = {"33": pyeong | {"minPrivateArea": "84.95", "maxPrivateArea": "84.99", "households": None}, "25": pyeong}
    types["99"] = pyeong | {"minPrivateArea": None}
    source, _, _ = make(ok({"name": "헬리오시티", "sId": 111515, "bjdInfo": {"emd": "가락동"}, "pyeongInfos": types}))
    info = source.complex_info("a1zUerj")
    assert (info.sid, info.name, info.dong) == ("111515", "헬리오시티", "가락동")
    assert info.types == [(25, 59.96, 59.96, 746), (33, 84.95, 84.99, 0)]


# ── answers that must not pass for data ─────────────────────────────────────


@pytest.mark.parametrize(
    "answer",
    [
        httpx.Response(200, text="<html>점검 중입니다</html>"),
        httpx.Response(200, text=""),
        httpx.Response(200, json=[]),
        httpx.Response(200, json={}),
        httpx.Response(200, json={"isError": True, "statusCode": 200, "message": "오류"}),
        ok(None, isError=True),
        ok(None, statusCode=500),
        ok(None, responseException={"exceptionMessage": "오류"}),
        ok([]),
        ok({}),
        today(listingCount=None),
        today(listingCount="166"),
        today(listingCount=-1),
        today(listingCount=True),
        today(minPrice=None),
        today(minPrice=0),
        today(pyeong=33),
        today(danjiId="a8kZEWf"),
        httpx.Response(204),
        httpx.Response(302, headers={"Location": "https://example.com/"}),
        httpx.Response(403, json={"result": None}),
        httpx.Response(404, json={"result": None}),
    ],
)
def test_odd_quotes_are_errors(answer):
    source, _, sent = make(answer)
    with pytest.raises(SourceError) as e:
        source.quote(HELIO)
    assert not isinstance(e.value, SourceUnavailable)
    assert len(sent) == 1


BAD_CHARTS = [
    {"orderBooks": [{"price": "230000", "sellCount": 1}]},
    {"orderBooks": [{"price": 230000, "sellCount": -1}]},
    {"orderBooks": [{"price": 230000}]},
    {"orderBooks": {"230000": 1}},
    {"items": [{"y": "December"}]},
    {"items": [{"y": "2026.12", "m": [{"date": "2026-12-01", "price": 1}]}]},
    {"danjiInfo": {"danjiId": "a1zUerj", "sId": 22675}},
    {"danjiInfo": {"danjiId": "a8kZEWf", "sId": 111515}},
    {"danjiInfo": None},
]


@pytest.mark.parametrize("changes", BAD_CHARTS)
def test_odd_charts_are_errors(changes):
    source, _, _ = make(chart(**changes))
    with pytest.raises(SourceError):
        source.chart(HELIO)


def test_missing_order_book_is_an_error():
    raw = fixture("a1zUerj_25", "chart")
    del raw["orderBooks"]
    source, _, _ = make(ok(raw))
    with pytest.raises(SourceError):
        source.chart(HELIO)


@pytest.mark.parametrize("result", [None, {}, [{"date": "2026-12-20"}], [{"date": None, "memeCount": 1}]])
def test_odd_counts_are_errors(result):
    source, _, _ = make(ok(result) if result != {} else ok("없음"))
    with pytest.raises(SourceError):
        source.counts(HELIO, date(2026, 12, 14), date(2026, 12, 20))


def test_unknown_complex_is_none_but_an_odd_one_is_an_error():
    source, _, _ = make(ok(None), ok({"name": "헬리오시티"}))
    assert source.complex_info("x") is None
    with pytest.raises(SourceError):
        source.complex_info("a1zUerj")


# ── manners ─────────────────────────────────────────────────────────────────


def test_requests_are_spaced_from_the_end_of_the_last_one():
    source, clock, _ = make(today(), took=0.1)
    source.quote(HELIO)
    assert clock.slept == []
    source.quote(HELIO)
    assert clock.slept == [0.25]
    clock.now += 3
    source.quote(HELIO)
    assert clock.slept == [0.25]


@pytest.mark.parametrize(
    "fault", [httpx.Response(500), httpx.Response(503), httpx.Response(429), httpx.ReadTimeout("늦음"), httpx.ConnectError("끊김")]
)
def test_passing_trouble_is_retried_with_growing_pauses(fault):
    source, clock, sent = make(fault, fault, today())
    assert source.quote(HELIO).listing_count == 166
    assert (len(sent), clock.slept) == (3, [1.0, 2.0])


def test_giving_up_after_three_attempts():
    source, clock, sent = make(httpx.Response(502))
    with pytest.raises(SourceUnavailable, match="502"):
        source.quote(HELIO)
    assert len(sent) == source.requests == 3


@pytest.mark.parametrize(
    "value, pause",
    [
        ("7", 7.0),
        ("0", 1.0),
        ("3600", 60.0),
        ("soon", 1.0),
        pytest.param(format_datetime(datetime.now(timezone.utc) + timedelta(days=1), usegmt=True), 60.0, id="tomorrow"),
        pytest.param(format_datetime(datetime.now(timezone.utc) - timedelta(days=1), usegmt=True), 1.0, id="yesterday"),
    ],
)
def test_retry_after_is_honoured_up_to_a_minute(value, pause):
    source, clock, _ = make(httpx.Response(429, headers={"Retry-After": value}), today())
    source.quote(HELIO)
    assert clock.slept == [pause]


def test_retry_after_also_holds_back_the_next_call():
    busy = httpx.Response(429, headers={"Retry-After": "30"})
    source, clock, _ = make(busy, busy, busy, today())
    with pytest.raises(SourceUnavailable):
        source.quote(HELIO)
    source.quote(HELIO)
    assert clock.slept == [30.0, 30.0, 30.0]


def test_one_request_at_a_time_across_threads():
    busy, overlaps = threading.Lock(), []

    def handler(request):
        overlaps.append(not busy.acquire(blocking=False))
        threading.Event().wait(0.002)
        busy.release()
        return today()

    clock = Clock()
    source = RichgoSource(httpx.MockTransport(handler), clock=clock, sleep=clock.sleep)
    threads = [threading.Thread(target=lambda: [source.quote(HELIO) for _ in range(5)]) for _ in range(4)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert len(overlaps) == 20 and not any(overlaps)
