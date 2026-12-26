"""The numbers behind the 지수 tab: positions and zones, the verdict and its record, and the published statistics."""

from __future__ import annotations

import json
import re
from datetime import date, datetime, timedelta
from http import HTTPStatus
from math import exp, pi, sin
from types import SimpleNamespace

import httpx
import pytest

from server import config, db, gongsi, market, market_data, repo, seoul_deals
from server.models import KST, Snapshot
from server.scheduler import MonitorScheduler

TODAY = date(2026, 12, 23)
HISTORY = market_data._file


@pytest.fixture(autouse=True)
def history(monkeypatch):
    """The real statistics, but none later than November 2026: the file may be renewed one day."""
    kept = {name: {p: v for p, v in own.items() if market_data.last_month(p) <= "2026-12"} for name, own in HISTORY().items()}
    monkeypatch.setattr(market_data, "_file", lambda: kept)


def months(first, last):
    return market._months(first, last)


def add(conn, no, district, prices, *, jeonse=0.6, offers=None, deals=(), counts=(), region="seoul", pool="seoul_2008", band="59", pyeong=25, area=None):
    """A complex with one type of home; prices, offers: {month: price}, deals: [(day, price)], counts: [(day, for sale, for jeonse)]"""
    known = conn.execute("SELECT 1 FROM complexes WHERE complex_no = ?", (no,)).fetchone()
    if not known:
        repo.seed_complexes(conn, [dict(complex_no=no, name=no, district=district, dong="", households=1000, rank=1, richgo_id=no, region=region, pool=pool)])
    size = area or {"59": 59.9, "84": 84.9}[band]
    unit = repo.upsert_unit_type(conn, complex_no=no, pyeong_type=pyeong, area_min=size, area_max=59.95 if area else size, households=1000, area_band=band)
    offers = offers or {}
    conn.executemany(
        "INSERT INTO monthly_prices (unit_type_id, ym, sise, jeonse, offer_min) VALUES (?, ?, ?, ?, ?)",
        [(unit, ym, prices.get(ym), round(prices[ym] * jeonse) if ym in prices else None, offers.get(ym)) for ym in sorted(prices | offers)],
    )
    conn.executemany(
        "INSERT INTO deals (unit_type_id, deal_date, price, area, floor, first_seen_at) VALUES (?, ?, ?, ?, ?, '')",
        [(unit, day, price, 59.9 if band == "59" else 84.9, k) for k, (day, price) in enumerate(deals)],
    )
    conn.executemany("INSERT INTO listing_counts VALUES (?, ?, ?, ?, 0)", [(unit, *row) for row in counts])
    return unit


def by_id(report):
    return {x["id"]: x for x in report["indicators"]}


# ── positions and zones ─────────────────────────────────────────────────────


def reading(good, line, **rule):
    return market.Reading(market.Rule("x", "price", good, **rule), line)


@pytest.mark.parametrize("good, order", [("high", 1), ("low", -1)])
def test_the_ends_of_the_record_are_the_zones(good, order):
    r = reading(good, [float(v) for v in range(101)])
    assert r.limits == ((30, 70) if good == "high" else (70, 30))
    values = [0, 29, 30, 31, 50, 69, 70, 71, 100][::order]
    assert [market.zone(r.place(v)) for v in values] == ["bad"] * 3 + ["fair"] * 3 + ["good"] * 3
    assert [round(r.place(v)) for v in (0, 100)][::order] == [0, 100]


def test_a_fixed_rule_does_not_depend_on_the_record():
    r = reading("low", [40.0, 50.0], limits=(15, 0))  # like "코로나 고점 대비"
    assert [market.zone(r.place(v)) for v in (40, 15.1, 15, 7, 0, -0.1, -30)] == ["bad", "bad", "fair", "fair", "fair", "good", "good"]
    assert (r.place(15), r.place(7.5), r.place(0), r.place(100), r.place(-100)) == (30, 50, 70, 0, 100)
    assert r.then == [0, 0]  # judged from the first month on


def test_a_record_without_any_change_says_nothing():
    r = reading("high", [5.0] * 60)
    assert r.place(5) == 50 and market.zone(r.place(5)) == "fair"
    r = reading("high", [5.0] * 60 + [4.0, 6.0])
    assert [market.zone(r.place(v)) for v in (4, 5, 6)] == ["bad", "fair", "good"]


def test_a_past_value_is_compared_with_what_came_before():
    r = reading("high", [float(v) for v in range(60)])
    assert r.then[: market.LEARN - 1] == [None] * (market.LEARN - 1)  # too early to judge
    assert min(r.then[market.LEARN - 1 :]) > 98  # each one was the highest so far
    assert r.place(35) == pytest.approx(50 * (35 + 36) / 60)  # in the whole record it is in the middle


def test_a_number_counts_from_its_publication_until_it_is_old():
    r = reading("high", [float(v) for v in range(10)], lag=1, keep=4)
    assert [r.known_at(i) for i in (0, 1, 9, 10, 14, 15)] == [None, 0, 8, 9, 9, None]


def test_every_indicator_is_explained_on_the_page():
    words = (config.BASE_DIR / "web_mobile/assets/signals.js").read_text(encoding="utf-8")
    signals = words.split("export const SIGNALS = {")[1].split("\n};")[0]
    assert re.findall(r"^  (\w+): \{$", signals, re.M) == [r.id for r in market.RULES]
    fixed = [name for name, text in re.findall(r"^  (\w+): \{$(.*?)^  \},$", signals, re.M | re.S) if "\n    rule: " in text]
    assert fixed == [r.id for r in market.RULES if r.limits]


# ── prices, deals and listings ──────────────────────────────────────────────


def test_the_index_moves_by_the_mean_change_of_those_known_in_both_months():
    old = [[k * 1.1**i for i in range(4)] for k in (100, 200, 300)]
    late = [None, 5000, 5500, 6050]  # a new complex does not lift the index by being expensive
    assert market._chain([*old, late], 4) == pytest.approx([100, 110, 121, 133.1])
    gone = [300, 330, None, None]
    assert market._chain([*old[:2], gone], 4)[2:] == [None, None]  # two are too few to go on


def test_deals_are_compared_with_the_half_year_before():
    yms = months("2026-01", "2026-12")
    c = market._Complex("송파구", 1000, [], [], [])
    c.deals = [("2026-01-10", 100), ("2026-03-10", 90), ("2026-05-10", 120), ("2026-11-22", 119), ("2026-11-23", 130)]
    market._count_deals(c, {ym: i for i, ym in enumerate(yms)}, len(yms), TODAY)
    by_month = {ym: t for ym, t in zip(yms, c.monthly, strict=True) if t.deals}
    assert by_month["2026-01"] == market._Tally(deals=1)
    assert by_month["2026-03"] == market._Tally(deals=1, compared=1, falling=1, later=1)
    assert by_month["2026-05"] == market._Tally(deals=1, compared=1, later=1, record=1)
    assert by_month["2026-11"] == c.lately == market._Tally(deals=2, compared=1, later=2, record=1)  # nothing sold in the half year before the 22nd
    assert c.reported == 1  # the last 30 days are left out, deals may still be missing there
    assert [market._sold(c, i, len(yms)) for i in (4, 5, 11)] == [1, 2, 1]  # nor did a past month know all of its own deals


@pytest.fixture
def town(db_path):
    """Eight complexes at the same price: 1억 for years, then 1억 200 and 1억 400 in the last two months."""
    prices = dict.fromkeys(months("2016-01", "2026-12"), 100_000) | {"2026-11": 102_000, "2026-12": 104_000}
    deals = [(f"{ym}-10", p) for ym, p in prices.items()]
    counts = [(f"{ym}-01", 10, 4) for ym in months("2025-10", "2026-11")] + [("2026-12-10", 99, 99), ("2026-12-20", 24, 2), ("2026-12-22", 26, 4)]
    offers = (95_000, 98_000, 99_000, 101_000, 103_000, 103_000, 103_000, 104_000)
    with db.session(db_path) as conn:
        for k, offer in enumerate(offers):
            add(conn, str(k + 1), "송파구" if k < 5 else "강동구" if k < 7 else "하남시", prices, jeonse=0.5 if k < 3 else 0.6,
                offers={"2026-09": 100_000, "2026-12": offer}, deals=deals, counts=counts, region="gyeonggi" if k == 7 else "seoul",
                pool="seoul_top100" if k < 3 else "seoul_2008" if k < 7 else "gyeonggi_top100")
    return db_path


def test_indicators_of_our_own_data(town):
    with db.session(town) as conn:
        report = market.build(conn, "all", "59", TODAY)
    x = by_id(report)
    values = {k: v["value"] for k, v in x.items()}
    assert report["complexes"] == 8
    assert values["jeonse_ratio"] == 60  # the middle of the complexes
    assert values["price_move"] == values["from_covid"] == 4
    assert values["from_top"] == 0
    assert values["long_mean"] == pytest.approx(100 * (104 / 100.05 - 1), abs=0.01)
    assert values["volume"] == 100 and x["volume"]["more"] == {"deals": 8 * 3}  # September, October, November
    assert values["record_deals"] == pytest.approx(100 * 2 / 3, abs=0.01)  # those of November and December
    assert values["falling_deals"] == 0
    assert values["ask_move"] == 2  # the middle of -5 -2 -1 +1 +3 +3 +3 +4
    assert values["below_deals"] == 50 and x["below_deals"]["more"] == {"gap": 0}  # against 102,000, the middle of three deals
    assert values["listings"] == 8 * 25 and x["listings"]["more"] == {"year": 150}  # the last week against the month a year ago
    assert values["jeonse_listings"] == 8 * 3
    assert values["stock_months"] == 25  # 200 on the market, 24 sold in three months
    assert x["below_deals"]["zone"] == "fair"  # exactly at the limit is not beyond it
    assert x["price_move"]["zone"] == "good" and x["from_top"]["zone"] == "bad"


def test_scopes_and_districts(town):
    with db.session(town) as conn:
        sizes = {region: market.build(conn, region, "59", TODAY) for region in ("seoul", "seoul100", "gyeonggi", "all")}
        assert {k: v["complexes"] for k, v in sizes.items()} == {"seoul": 7, "seoul100": 3, "gyeonggi": 1, "all": 8}
        assert market.build(conn, "seoul", "84", TODAY)["complexes"] == 0
    districts = {d["name"]: d for d in sizes["all"]["districts"]}
    assert {k: v["complexes"] for k, v in districts.items()} == {"송파구": 5, "강동구": 2, "하남시": 1}
    assert districts["송파구"]["zone"] and districts["송파구"]["jeonse_ratio"] == 50
    assert [districts[k]["score"] for k in ("강동구", "하남시")] == [None, None]  # too few complexes to speak for the district
    assert districts["강동구"]["price_move"] == 4
    assert [d["name"] for d in sizes["all"]["districts"]][0] == "송파구"  # those without a verdict come last


def test_the_newest_asking_price_and_clean_types_count(db_path):
    prices = dict.fromkeys(months("2025-01", "2026-12"), 100_000)
    with db.session(db_path) as conn:
        for no in "123":
            unit = add(conn, no, "송파구", prices, offers={"2026-09": 100_000, "2026-12": 100_000}, deals=[("2026-11-10", 100_000)])
            add(conn, no, "송파구", dict.fromkeys(prices, 50_000), offers={"2026-12": 10_000}, pyeong=22, area=50.0)  # also holds smaller homes
            repo.save_snapshot(conn, Snapshot(unit, "2026-12-23T10:00:00+09:00", 2, 97_000, 98_000, {97_000: 1, 98_000: 1}))
        x = by_id(market.build(conn, "seoul", "59", TODAY))
    assert x["ask_move"]["value"] == -3 and x["ask_move"]["zone"] == "bad"
    assert x["below_deals"]["value"] == 100 and x["below_deals"]["more"] == {"gap": -3}


# ── the verdict ─────────────────────────────────────────────────────────────


@pytest.fixture
def cycles(db_path):
    """Four complexes whose prices, rents and deals go up and down over the years."""
    line = months("2006-01", "2026-12")
    with db.session(db_path) as conn:
        for no in range(1, 5):
            prices = {ym: round(no * 50_000 * exp(0.004 * i + 0.2 * sin(2 * pi * i / 84))) for i, ym in enumerate(line)}
            deals = [(f"{ym}-{day:02d}", round(p * (1 + 0.03 * sin(i * day * no)))) for i, (ym, p) in enumerate(prices.items()) for day in range(3, 28, 4 + (i // 12) % 5)]
            unit = add(conn, str(no), "송파구", prices, deals=deals)
            conn.executemany("UPDATE monthly_prices SET jeonse = ? WHERE unit_type_id = ? AND ym = ?",
                             [(round(p * (0.6 - 0.1 * sin(2 * pi * i / 84))), unit, ym) for i, (ym, p) in enumerate(prices.items())])
    return db_path


def test_the_verdict_is_the_mean_of_three_groups(cycles):
    with db.session(cycles) as conn:
        report = market.build(conn, "seoul", "59", TODAY)
    core = [g for g in report["groups"] if g["core"]]
    assert [g["id"] for g in core] == ["price", "rates", "flow"]
    assert report["score"] == pytest.approx(sum(g["score"] for g in core) / 3, abs=1)
    for g in core:
        mine = [x["position"] for x in report["indicators"] if x["group"] == g["id"] and x["core"]]
        assert len(mine) == 3 and g["score"] == pytest.approx(sum(mine) / 3, abs=2)
    worst, best = report["limits"]
    assert report["zone"] == ("bad" if report["score"] < worst else "good" if report["score"] > best else "fair")
    assert report["past"]["scores"][-1] == report["score"]
    assert len(report["past"]["scores"]) == len(report["past"]["prices"])
    assert report["past"]["prices"][-1] == pytest.approx(sum(no * 50_000 for no in range(1, 5)) / 4 * exp(0.004 * 251 + 0.2 * sin(2 * pi * 251 / 84)), rel=0.001)


def test_a_past_verdict_knew_nothing_of_what_came_later(cycles, monkeypatch):
    lags, history = {r.id: r.lag for r in market.RULES}, market_data._file()

    def out(name, period, ym):
        return market._back(market_data.last_month(period), -lags.get(name.split(".")[0], 0)) < ym

    with db.session(cycles) as conn:
        now = market.build(conn, "seoul", "59", TODAY)["past"]
        for day in (date(2018, 3, 5), date(2022, 7, 15), date(2025, 1, 31)):
            published = {name: {p: v for p, v in own.items() if out(name, p, day.isoformat()[:7])} for name, own in history.items()}
            monkeypatch.setattr(market_data, "_file", lambda known=published: known)
            then = market.build(conn, "seoul", "59", day)["past"]
            full = len(then["scores"]) - 1  # its last month was not over
            assert full > 60 and then["from"] == now["from"]
            assert then["scores"][:full] == now["scores"][:full]


def test_the_record_counts_what_happened_after_each_month():
    index = [100 * 1.01**i for i in range(30)] + [None] * 20
    after = market._record({0: "good", 1: "good", 20: "good", 5: "bad"}, index)
    year, two, three = after["good"]["after"]
    assert after["good"]["n"] == 3 and after["bad"]["n"] == 1 and after["fair"] == {"n": 0, "after": [{"months": m, "n": 0, "mean": None, "up": None} for m in (12, 24, 36)]}
    assert year == {"months": 12, "n": 2, "mean": round(100 * (1.01**12 - 1), 1), "up": 100}  # month 20 has no year after it yet
    assert two["n"] == 2 and three["n"] == 0


def test_an_indicator_has_to_be_right_in_both_halves():
    index = [100 * exp(0.3 * sin(i / 9)) for i in range(150)]
    gains = {i: index[i + 24] / index[i] for i in range(126)}
    right = {i: 50 + 100 * (g - 1) for i, g in gains.items()}
    wrong = {i: -p for i, p in right.items()}
    assert market._proof(right, index) == "clear"
    assert market._proof(wrong, index) == "none"
    assert market._proof({i: (right if i < 63 else wrong)[i] for i in right}, index) == "mixed"
    assert market._proof(dict(list(right.items())[:59]), index) == "short"


# ── dates and missing data ──────────────────────────────────────────────────


def test_a_new_month_begins_with_the_prices_of_the_last_one(cycles):
    with db.session(cycles) as conn:
        before, after = (market.build(conn, "seoul", "59", day) for day in (date(2026, 12, 31), date(2027, 1, 1)))
    assert after["complexes"] == 4 and after["score"] is not None
    assert len(after["past"]["scores"]) == len(before["past"]["scores"]) + 1
    assert by_id(after)["jeonse_ratio"]["value"] == by_id(before)["jeonse_ratio"]["value"]


def test_statistics_that_stopped_are_marked_and_give_no_verdict(cycles):
    with db.session(cycles) as conn:
        report = market.build(conn, "seoul", "59", date(2027, 12, 1))
    assert report["score"] is None and report["zone"] is None
    assert all(x["old"] for x in report["indicators"])


@pytest.mark.parametrize("region", ["seoul", "seoul100", "gyeonggi", "all"])
@pytest.mark.parametrize("area", ["59", "84"])
def test_without_any_prices_only_the_statistics_are_shown(conn, region, area):
    report = market.build(conn, region, area, TODAY)
    assert (report["score"], report["zone"], report["complexes"]) == (None, None, 0)
    assert report["past"] == {"from": None, "scores": [], "prices": []} and report["districts"] == []
    assert {x["id"] for x in report["indicators"]} == {
        "affordability", "mortgage_rate", "rate_move", "rate_outlook", "loan_attitude", "household_loans",
        "price_outlook", "completions", "starts", "unsold",
    }
    json.dumps(report, allow_nan=False)


def test_the_answer_is_kept_until_something_new_comes_in(cycles):
    def ask():
        with db.session(cycles) as conn:
            return market.report(conn, "seoul", "59")

    def sweep(mode):
        with db.session(cycles) as conn:
            repo.finish_sweep(conn, repo.start_sweep(conn, mode), checked=1, changed=0, failed=0)

    first = ask()
    assert ask() is first
    sweep("canary")
    assert ask() is first
    sweep("full")
    second = ask()
    assert second is not first
    with db.session(cycles) as conn:
        repo.set_setting(conn, market_data.NEWER, {"mortgage_rate": {"2026-11": 9.9}})
    assert by_id(ask())["mortgage_rate"]["value"] == 9.9


# ── published statistics ────────────────────────────────────────────────────


def test_periods():
    assert [market_data.following(p) for p in ("2026-11", "2026-12", "2026Q3", "2026Q4", "2026")] == ["2026-12", "2027-01", "2026Q4", "2027Q1", "2027"]
    assert [market_data.last_month(p) for p in ("2026-11", "2026Q1", "2026Q4", "2026")] == ["2026-11", "2026-03", "2026-12", "2026-12"]
    assert [market_data._end(p) for p in ("2028-02", "2026Q2", "2026")] == [date(2028, 2, 29), date(2026, 6, 30), date(2026, 12, 31)]


def test_the_stored_history_has_no_holes():
    raw = json.loads(config.MARKET_HISTORY.read_text(encoding="utf-8"))
    assert set(raw) == set(market_data.SOURCES)
    for name, row in raw.items():
        period, holes = row["from"], []
        for value in row["values"]:
            if value is None:
                holes.append(period)
            elif market_data.SOURCES[name].homes:
                assert value > 0, (name, period)
            period = market_data.following(period)
        # The table of finished homes says zero from May 2019 to May 2020
        assert holes == (months("2019-05", "2020-05") if name.startswith("completions.") else []), name
        assert row["values"][-1] is not None


class Site:
    """Stands in for both sites. answers: {period as it is asked for: value, a list of rows, a status code or an error}"""

    def __init__(self, answers):
        self.answers, self.asked = answers, []

    def __call__(self, url, params, headers):
        bis = url == market_data.BIS
        table, period = ("BIS", params["startPeriod"]) if bis else (params["STATBL_ID"], params["WRTTIME_IDTFR_ID"])
        name = next(k for k, s in market_data.SOURCES.items() if s.table == table)
        self.asked.append(f"{name} {period}")
        found = self.answers.get(f"{name} {period}")
        if isinstance(found, Exception):
            raise found
        request = httpx.Request("GET", url)
        if isinstance(found, HTTPStatus):
            return httpx.Response(found, request=request)
        if bis:
            if found is None:
                return httpx.Response(404, request=request)
            return httpx.Response(200, text=f"FREQ,REF_AREA,TIME_PERIOD,OBS_VALUE\nM,KR,{period},{found}\n", request=request)
        if found is None:
            return httpx.Response(200, json={"RESULT": {"CODE": "INFO-200", "MESSAGE": "해당하는 데이터가 없습니다."}}, request=request)
        rows = [{"DTA_VAL": v} for v in (found if isinstance(found, list) else [found])]
        return httpx.Response(200, json={"SttsApiTblData": [{"head": []}, {"row": rows}]}, request=request)


@pytest.fixture
def few(monkeypatch):
    """Four short series in place of the real ones, with the numbers of five years ago that a source has to confirm."""
    own = {
        "base_rate": dict.fromkeys(months("2021-12", "2022-12"), 1.0) | {"2026-10": 3.0, "2026-11": 3.25},
        "mortgage_rate": {"2021-11": 3.51, "2026-09": 4.9, "2026-10": 4.98},
        "affordability.seoul.59": {"2021Q3": 140.0, "2026Q1": 120.0, "2026Q2": 124.3},
        "unsold.seoul": {"2021-11": 54.0, "2026-10": 796.0},
    }
    monkeypatch.setattr(market_data, "_file", lambda: own)
    monkeypatch.setattr(market_data, "SOURCES", {name: market_data.SOURCES[name] for name in own})


OLD = {"base_rate 2021-12": 1.0, "base_rate 2022-03": 1.0, "mortgage_rate 202111": 3.51, "affordability.seoul.59 202103": 140.0, "unsold.seoul 202111": 54.0}


def newer(db_path):
    with db.session(db_path) as conn:
        return repo.get_setting(conn, market_data.NEWER, {})


def test_nothing_is_asked_before_it_can_be_out(few, db_path):
    site = Site({})
    assert market_data.refresh(db_path, site, date(2026, 12, 21)) == 0
    assert site.asked == []


def test_new_periods_are_fetched_once_a_day(few, db_path):
    site = Site(OLD | {"mortgage_rate 202611": 5.02, "affordability.seoul.59 202603": 126.1})
    with db.session(db_path) as conn:
        before = market_data.stamp(conn)
    assert market_data.refresh(db_path, site, date(2026, 12, 29)) == 2
    assert site.asked == ["mortgage_rate 202611", "mortgage_rate 202111", "affordability.seoul.59 202603", "affordability.seoul.59 202103", "unsold.seoul 202611"]
    with db.session(db_path) as conn:
        series = market_data.series(conn)
        assert market_data.stamp(conn) != before
        assert market_data.asked_at(conn) == "2026-12-29"
    assert series["mortgage_rate"] == {"2021-11": 3.51, "2026-09": 4.9, "2026-10": 4.98, "2026-11": 5.02}
    assert list(series["affordability.seoul.59"]) == ["2021Q3", "2026Q1", "2026Q2", "2026Q3"]
    assert max(series["unsold.seoul"]) == "2026-10"
    site.asked.clear()
    assert market_data.refresh(db_path, site, date(2026, 12, 29)) == 0 and site.asked == []
    assert market_data.refresh(db_path, site, date(2026, 12, 30)) == 0 and site.asked == ["unsold.seoul 202611"]


def test_catching_up_is_spread_over_days(few, db_path):
    site = Site(OLD | {f"base_rate {ym}": 3.5 for ym in months("2026-12", "2027-05")})
    day = date(2027, 5, 10)
    market_data.refresh(db_path, site, day)
    assert [a for a in site.asked if a.startswith("base")] == ["base_rate 2026-12", "base_rate 2021-12", "base_rate 2027-01", "base_rate 2027-02"]
    market_data.refresh(db_path, site, day + timedelta(days=1))
    assert list(newer(db_path)["base_rate"]) == months("2026-12", "2027-04")  # May is not over


def test_a_site_that_does_not_answer_is_left_alone(few, db_path):
    down = httpx.ConnectTimeout("no answer")
    site = Site(OLD | {"mortgage_rate 202611": down, "base_rate 2026-12": 3.5})
    day = date(2027, 1, 6)
    assert market_data.refresh(db_path, site, day) == 1
    assert site.asked == ["base_rate 2026-12", "base_rate 2021-12", "mortgage_rate 202611"]  # the other two are at the same site
    site.answers["mortgage_rate 202611"] = 5.02
    assert market_data.refresh(db_path, site, day) == 1  # not counted as asked, so the next hour tries again
    assert newer(db_path) == {"base_rate": {"2026-12": 3.5}, "mortgage_rate": {"2026-11": 5.02}}


def test_a_request_says_what_it_comes_from(monkeypatch):
    sent = {}
    monkeypatch.setattr(market_data.time, "sleep", lambda seconds: None)
    monkeypatch.setattr(market_data.httpx, "get", lambda url, **options: sent.update(options))
    market_data._get(market_data.BIS, {}, {"Accept": "text/csv"})
    assert sent["headers"] == {"User-Agent": "housing-statistics-reader/1.0", "Accept": "text/csv"}


@pytest.mark.parametrize("strange", [0, [796, 800], None, HTTPStatus.INTERNAL_SERVER_ERROR])
def test_a_strange_answer_is_not_stored(few, db_path, strange):
    site = Site(OLD | {"unsold.seoul 202611": strange, "mortgage_rate 202611": 5.02})
    assert market_data.refresh(db_path, site, date(2026, 12, 28)) == 1
    assert newer(db_path) == {"mortgage_rate": {"2026-11": 5.02}}


@pytest.mark.parametrize("other", [3.6, 351, None])
def test_a_source_that_no_longer_fits_our_record_is_not_used(few, db_path, other):
    site = Site(OLD | {"mortgage_rate 202611": 5.02, "mortgage_rate 202111": other, "unsold.seoul 202611": 801})
    assert market_data.refresh(db_path, site, date(2026, 12, 28)) == 1
    assert newer(db_path) == {"unsold.seoul": {"2026-11": 801}}


def test_every_series_reaches_back_far_enough_to_be_compared():
    for name, own in HISTORY().items():
        period = market_data.following(max(own))
        for _ in range(market_data.MAX_NEW):
            assert f"{int(period[:4]) - 5}{period[4:]}" in own, name
            period = market_data.following(period)


def test_the_answers_are_prepared_even_if_the_statistics_fail(db_path, monkeypatch):
    def fail(path):
        raise RuntimeError(path)

    prepared = []
    monkeypatch.setattr(market_data, "refresh", fail)
    monkeypatch.setattr(seoul_deals, "refresh", fail)
    monkeypatch.setattr(gongsi, "refresh", fail)
    monkeypatch.setattr(market, "prepare", prepared.append)
    MonitorScheduler(db_path)._update_statistics()
    assert prepared == [db_path]


def test_the_next_check_is_a_look_at_the_listings(db_path):
    sched = MonitorScheduler(db_path)
    soon = datetime(2026, 12, 23, 9, 50, tzinfo=KST)
    jobs = [SimpleNamespace(id="statistics", next_run_time=soon), SimpleNamespace(id="canary_sweep", next_run_time=soon + timedelta(minutes=10))]
    sched._started, sched._scheduler = True, SimpleNamespace(get_jobs=lambda: jobs)
    assert sched.next_check_at() == "2026-12-23T10:00:00+09:00"
