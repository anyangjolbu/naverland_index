"""Is this a good time to buy? The numbers behind the 지수 tab.

Every indicator is a series, and each value gets a position in its own record: 0 is the worst reading for a buyer, 100
the best one. The worst 30% make the zone ``bad`` (위험), the best 30% ``good`` (추천), the rest is ``fair`` (중립).
A few indicators follow a fixed rule instead of their record.

The verdict is the mean of three groups - price, rates and flow - and each of them the mean of its three ``core``
indicators, whose records are long enough to test. The verdict of a past month uses only what had been published by
then, so ``record`` shows how those who bought at that time really fared.
"""

from __future__ import annotations

import json
import sqlite3
import threading
from bisect import bisect_left, bisect_right, insort
from collections import defaultdict, deque
from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from math import exp, log
from pathlib import Path
from statistics import fmean, median
from typing import Any

from . import config, db, market_data, repo, seoul_deals
from .models import KST

Series = list[float | None]  # one value per month of the timeline

FIRST_MONTH = "2006-01"
COVID = ("2020-01", "2022-12")
WORST, BEST = 30, 70  # an indicator is bad below and good above
VERDICT_WORST, VERDICT_BEST = 40, 60  # a mean of many positions stays closer to the middle
LEARN = 36  # months of record before an indicator takes part in the verdict
RECORD = 12  # values an indicator needs before one of them can be called high or low
HORIZONS = (12, 24, 36)  # months after buying
MIN_COMPLEXES = 3  # fewer cannot stand for a district
MIN_DEALS = 20  # nor can fewer deals make a share


@dataclass(frozen=True)
class Rule:
    id: str
    group: str
    good: str  # "high" or "low": the end of the scale that favours a buyer
    core: bool = False
    limits: tuple[float, float] | None = None  # (bad, good) as fixed numbers instead of 30% of the record
    lag: int = 0  # months from the end of a period until its number is out
    keep: int = 4  # months for which the newest number still counts


RULES = (
    Rule("jeonse_ratio", "price", "high", core=True),
    Rule("long_mean", "price", "low", core=True),
    Rule("affordability", "price", "low", core=True, lag=4, keep=9),
    Rule("from_top", "price", "low", limits=(-5, -15)),
    Rule("from_covid", "price", "low", limits=(15, 0)),
    Rule("mortgage_rate", "rates", "low", core=True, lag=1),
    Rule("rate_move", "rates", "low", core=True, limits=(0.125, -0.125)),
    Rule("rate_outlook", "rates", "low", core=True),
    Rule("loan_attitude", "rates", "high"),
    Rule("household_loans", "rates", "low", lag=2),
    Rule("volume", "flow", "high", core=True),
    Rule("price_move", "flow", "high", core=True),
    Rule("falling_deals", "flow", "low", core=True),
    Rule("ask_move", "flow", "high", limits=(-2, 2)),
    Rule("record_deals", "flow", "low"),
    Rule("listings", "stock", "high"),
    Rule("stock_months", "stock", "high"),
    Rule("below_deals", "stock", "high", limits=(30, 50)),
    Rule("price_outlook", "supply", "low"),
    Rule("completions", "supply", "low", lag=1),
    Rule("starts", "supply", "low", lag=1),
    Rule("unsold", "supply", "low", lag=1),
    Rule("jeonse_listings", "supply", "low"),
)
GROUPS = ("price", "rates", "flow", "stock", "supply")
CORE_GROUPS = GROUPS[:3]


# ── our own data: prices, deals and listings of the complexes ───────────────


@dataclass
class _Tally:
    """Deals of a month or of the last 91 days."""

    deals: int = 0
    compared: int = 0  # with an earlier deal in the half year before
    falling: int = 0  # below the middle of those
    later: int = 0  # not the first deal ever
    record: int = 0  # above all before


@dataclass
class _Complex:
    district: str
    homes: int
    sise: Series
    jeonse: Series
    offer: Series  # the lowest asking price
    deals: list[tuple[str, int]] = field(default_factory=list)  # oldest first
    counts: dict[str, list[int]] = field(default_factory=dict)  # day: [for sale, for jeonse]
    monthly: list[_Tally] = field(default_factory=list)
    lately: _Tally = field(default_factory=_Tally)
    reported: int = 0  # deals of 91 days up to a month ago: it may take 30 days until a deal is reported


def _months(first: str, last: str) -> list[str]:
    out = [first]
    while out[-1] < last:
        out.append(market_data.following(out[-1]))
    return out


def _day(day: date, back: int) -> str:
    return (day - timedelta(days=back)).isoformat()


def _load(conn: sqlite3.Connection, region: str, area: str, yms: list[str], today: date) -> list[_Complex]:
    where, scope = "c.region = :scope", region
    if region == "seoul100":
        where, scope = "c.pool = :scope", "seoul_top100"
    elif region == "all":
        where = ":scope = 'all'"
    n, at = len(yms), {ym: i for i, ym in enumerate(yms)}
    found: dict[str, _Complex] = {}
    owner: dict[int, _Complex] = {}
    clean: dict[str, list[int]] = defaultdict(list)  # the unit types whose prices count, see queries._Complex.used
    mixed: dict[str, list[int]] = defaultdict(list)
    for u in conn.execute(
        f"""
        SELECT u.id, u.complex_no, u.mixed_area, c.district, c.households
          FROM unit_types u JOIN complexes c USING (complex_no) WHERE u.area_band = :band AND {where}
        """,
        {"band": area, "scope": scope},
    ):
        no = u["complex_no"]
        if no not in found:
            found[no] = _Complex(u["district"], u["households"], [None] * n, [None] * n, [None] * n)
        owner[u["id"]] = found[no]
        (mixed if u["mixed_area"] else clean)[no].append(u["id"])
    everything = json.dumps(list(owner))
    used = json.dumps([i for no in found for i in clean[no] or mixed[no]])
    own = "unit_type_id IN (SELECT value FROM json_each(?))"

    for r in conn.execute(f"SELECT unit_type_id, ym, sise, jeonse, offer_min FROM monthly_prices WHERE {own}", (used,)):
        if (i := at.get(r["ym"])) is not None:
            c = owner[r["unit_type_id"]]
            for line, value in ((c.sise, r["sise"]), (c.jeonse, r["jeonse"]), (c.offer, r["offer_min"])):
                if value and (line[i] is None or value < line[i]):  # type: ignore[operator]
                    line[i] = value
    for r in conn.execute(
        f"SELECT unit_type_id, deal_date, price FROM deals WHERE {own} AND area BETWEEN ? AND ? ORDER BY deal_date, id",
        (everything, *config.AREA_BANDS[area]),
    ):
        owner[r["unit_type_id"]].deals.append((r["deal_date"], r["price"]))
    for r in conn.execute(f"SELECT unit_type_id, date, sale, jeonse FROM listing_counts WHERE {own}", (used,)):
        day = owner[r["unit_type_id"]].counts.setdefault(r["date"], [0, 0])
        day[0] += r["sale"]
        day[1] += r["jeonse"]
    asked: dict[int, int] = {}
    for r in conn.execute(
        f"SELECT unit_type_id, min_price FROM snapshots WHERE id IN (SELECT MAX(id) FROM snapshots WHERE {own} GROUP BY unit_type_id)",
        (used,),
    ):
        if r["min_price"]:
            c = owner[r["unit_type_id"]]
            asked[id(c)] = min(r["min_price"], asked.get(id(c), r["min_price"]))
            c.offer[-1] = asked[id(c)]
    for c in found.values():
        for line in (c.sise, c.jeonse):  # a new month begins with the prices of the last one, they are renewed bit by bit
            line[-1] = line[-1] or line[-2]
        _count_deals(c, at, n, today)
    return list(found.values())


def _count_deals(c: _Complex, at: dict[str, int], n: int, today: date) -> None:
    c.monthly = [_Tally() for _ in range(n)]
    lately, (since, until) = _day(today, 90), (_day(today, 121), _day(today, 30))
    window: deque[tuple[str, int]] = deque()  # deals of the half year before
    prices: list[int] = []  # the same in order of price
    top = 0
    for day, price in c.deals:
        edge = _day(date.fromisoformat(day), 183)
        while window and window[0][0] < edge:
            del prices[bisect_left(prices, window.popleft()[1])]
        spans = [c.monthly[at[day[:7]]]] if day[:7] in at else []
        if day >= lately:
            spans.append(c.lately)
        for t in spans:
            t.deals += 1
            t.compared += bool(prices)
            t.falling += bool(prices) and price < _middle(prices)
            t.later += top > 0
            t.record += 0 < top < price
        c.reported += since <= day < until
        window.append((day, price))
        insort(prices, price)
        top = max(top, price)


def _middle(ordered: Sequence[float]) -> float:
    k = len(ordered)
    return (ordered[(k - 1) // 2] + ordered[k // 2]) / 2


def _chain(lines: list[Series], n: int) -> Series:
    """One index out of many complexes: a month moves by the mean change of those known in both months."""
    out: Series = [None] * n
    level, least = 100.0, max(1, min(MIN_COMPLEXES, len(lines)))
    for i in range(1, n):
        steps = [log(v[i] / v[i - 1]) for v in lines if v[i] and v[i - 1]]  # type: ignore[operator]
        if len(steps) >= least:
            if out[i - 1] is None:
                out[i - 1] = level
            level *= exp(fmean(steps))
            out[i] = level
    return out


def _pct(value: float | None, base: float | None) -> float | None:
    return 100 * (value / base - 1) if value and base else None


def _change(line: Series, back: int) -> Series:
    return [_pct(v, line[i - back]) if i >= back else None for i, v in enumerate(line)]


def _mean(line: Series, i: int, months: int) -> float | None:
    """Mean of the months up to ``i``, if all are known."""
    known = [v for v in line[max(0, i - months + 1) : i + 1] if v is not None]
    return fmean(known) if len(known) == months else None


def _own(complexes: list[_Complex], yms: list[str], today: date) -> dict[str, Series]:
    """The indicators made of our own data, for all complexes of a region or for those of one district."""
    n = len(yms)
    index = _chain([c.sise for c in complexes], n)
    covid = max((v for v, ym in zip(index, yms, strict=True) if v and COVID[0] <= ym <= COVID[1]), default=None)
    ratios = [[c.jeonse[i] / c.sise[i] for c in complexes if c.jeonse[i] and c.sise[i]] for i in range(n)]  # type: ignore[operator]
    return {
        "index": index,
        "price_move": _change(index, 3),
        "price_year": _change(index, 12),
        "jeonse_year": _change(_chain([c.jeonse for c in complexes], n), 12),
        "from_top": [_pct(v, max(w for w in index[: i + 1] if w)) if v else None for i, v in enumerate(index)],
        "from_covid": [_pct(v, covid) if ym > COVID[1] else None for v, ym in zip(index, yms, strict=True)],
        "long_mean": [_pct(v, _mean(index, i, 120)) for i, v in enumerate(index)],
        "jeonse_ratio": [100 * median(r) if len(r) >= MIN_COMPLEXES else None for r in ratios],
        **_deals(complexes, n),
        **_asking(complexes, yms, today),
        **_stock(complexes, yms, today),
    }


def _sold(c: _Complex, i: int, n: int) -> int:
    """Deals of three months, as far as they had been reported by month ``i``."""
    return c.reported if i == n - 1 else sum(c.monthly[k].deals for k in range(max(0, i - 3), i))


def _deals(complexes: list[_Complex], n: int) -> dict[str, Series]:
    turnover: Series = [None] * n
    falling: Series = [None] * n
    record: Series = [None] * n
    for i in range(3, n):
        known = [c for c in complexes if c.sise[i]]
        if known:
            turnover[i] = sum(_sold(c, i, n) for c in known) / sum(c.homes for c in known)
        spans = [t for c in complexes for t in ([c.lately] if i == n - 1 else c.monthly[i - 2 : i + 1])]
        if (base := sum(t.compared for t in spans)) >= MIN_DEALS:
            falling[i] = 100 * sum(t.falling for t in spans) / base
        if (base := sum(t.later for t in spans)) >= MIN_DEALS:
            record[i] = 100 * sum(t.record for t in spans) / base
    usual = [_mean(turnover, i, 60) for i in range(n)]
    volume = [100 * v / u if v is not None and u else None for v, u in zip(turnover, usual, strict=True)]
    return {"volume": volume, "falling_deals": falling, "record_deals": record}


def _asking(complexes: list[_Complex], yms: list[str], today: date) -> dict[str, Series]:
    """Lowest asking prices: their change in three months, and how many are below what homes went for lately."""
    n = len(yms)
    move: Series = [None] * n
    below: Series = [None] * n
    gap: Series = [None] * n
    for i in range(3, n):
        steps = [p for c in complexes if (p := _pct(c.offer[i], c.offer[i - 3])) is not None]
        if len(steps) >= MIN_COMPLEXES:
            move[i] = median(steps)
        first, last = (_day(today, 90), "9999") if i == n - 1 else (yms[i - 2], yms[i] + "-99")
        gaps = []
        for c in complexes:
            if c.offer[i] and (paid := c.deals[bisect_left(c.deals, (first, 0)) : bisect_left(c.deals, (last, 0))]):
                gaps.append(_pct(c.offer[i], median(price for _, price in paid)))
        if len(gaps) >= MIN_COMPLEXES:
            below[i], gap[i] = 100 * sum(g < 0 for g in gaps) / len(gaps), median(gaps)  # type: ignore[operator,type-var]
    return {"ask_move": move, "below_deals": below, "ask_gap": gap}


def _stock(complexes: list[_Complex], yms: list[str], today: date) -> dict[str, Series]:
    """Homes on the market, only in complexes that were counted nearly every day."""
    n, at = len(yms), {ym: i for i, ym in enumerate(yms)}
    days = max((len(c.counts) for c in complexes), default=0)
    steady = [c for c in complexes if days and len(c.counts) >= 0.9 * days]
    sale: Series = [None] * n
    jeonse: Series = [None] * n
    months: Series = [None] * n
    for c in steady:
        spans: dict[int, list[list[int]]] = defaultdict(list)
        for day, both in c.counts.items():
            i = at.get(day[:7])
            if i is not None and (i < n - 1 or day >= _day(today, 7)):  # of the current month only the last week
                spans[i].append(both)
        for i, rows in spans.items():
            sale[i] = (sale[i] or 0) + fmean(r[0] for r in rows)
            jeonse[i] = (jeonse[i] or 0) + fmean(r[1] for r in rows)
    for i in range(3, n):
        if sale[i] is not None and (sold := sum(_sold(c, i, n) for c in steady)):
            months[i] = 3 * sale[i] / sold  # type: ignore[operator]
    return {"listings": sale, "jeonse_listings": jeonse, "stock_months": months}


# ── published statistics ────────────────────────────────────────────────────


def _public(region: str, area: str, yms: list[str], stored: dict[str, dict[str, float]]) -> dict[str, Series]:
    """The same timeline for the statistics. Those of Seoul also stand for the whole capital area."""
    place = "gyeonggi" if region == "gyeonggi" else "seoul"

    def line(name: str) -> dict[str, float]:
        return {market_data.last_month(period): v for period, v in stored[name].items()}

    def spread(known: dict[str, float]) -> Series:
        return [known.get(ym) for ym in yms]

    def year(name: str) -> Series:
        months = spread(line(name))
        return [None if (m := _mean(months, i, 12)) is None else 12 * m for i in range(len(yms))]

    rate, loans = line("base_rate"), line("household_loans")
    outlook = "price_outlook.all" if region == "gyeonggi" else "price_outlook.seoul"
    return {
        "affordability": spread(line(f"affordability.{place}.{area}")),
        "mortgage_rate": spread(line("mortgage_rate")),
        "rate_move": spread({ym: v - rate[old] for ym, v in rate.items() if (old := _back(ym, 6)) in rate}),
        "rate_outlook": spread(line("rate_outlook")),
        # The banks say at the start of a quarter what they are going to do in it
        "loan_attitude": spread({_back(ym, 2): v for ym, v in line("loan_attitude").items()}),
        "household_loans": spread({ym: 100 * (v / loans[old] - 1) for ym, v in loans.items() if (old := _back(ym, 12)) in loans}),
        "price_outlook": spread(line(outlook)),
        "completions": year(f"completions.{place}"),
        "starts": year(f"starts.{place}"),
        "unsold": spread(line(f"unsold.{place}")),
    }


def _back(ym: str, months: int) -> str:
    total = int(ym[:4]) * 12 + int(ym[5:]) - 1 - months
    return f"{total // 12:04d}-{total % 12 + 1:02d}"


# ── positions and zones ─────────────────────────────────────────────────────


def _between(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def _rank(ordered: list[float], value: float, good: str) -> float:
    spot = 50 * (bisect_left(ordered, value) + bisect_right(ordered, value)) / len(ordered)
    return spot if good == "high" else 100 - spot


def _quantile(ordered: list[float], share: float) -> float:
    at = share * (len(ordered) - 1)
    low = int(at)
    return ordered[low] + (ordered[min(low + 1, len(ordered) - 1)] - ordered[low]) * (at - low)


def zone(position: float, worst: float = WORST, best: float = BEST) -> str:
    return "bad" if position < worst else "good" if position > best else "fair"


class Reading:
    """One indicator: its values, the month in which each period ended, and where each value stood when it came out."""

    def __init__(self, rule: Rule, line: Series) -> None:
        self.rule = rule
        self.months = [i for i, v in enumerate(line) if v is not None]
        self.values: list[float] = [v for v in line if v is not None]
        self._ordered = sorted(self.values)
        low, high = _quantile(self._ordered, WORST / 100), _quantile(self._ordered, BEST / 100)
        self.limits = rule.limits or ((low, high) if rule.good == "high" else (high, low))  # (bad, good)
        known: list[float] = []
        self.then: list[float | None] = []
        for i, value in zip(self.months, self.values, strict=True):
            insort(known, value)
            if rule.limits:
                self.then.append(self.place(value))
            else:
                self.then.append(_rank(known, value, rule.good) if i - self.months[0] >= LEARN - 1 else None)

    def place(self, value: float) -> float:
        """0 to 100 in the whole record, on the same side of the limits as the value itself."""
        bad, good = self.limits
        if value == bad == good:
            return 50  # as it nearly always was
        if self.rule.limits:
            return _between(WORST + (BEST - WORST) * (value - bad) / (good - bad), 0, 100)
        spot, up = _rank(self._ordered, value, self.rule.good), 1 if self.rule.good == "high" else -1
        if (value - bad) * up <= 0:
            return min(spot, WORST - 1)
        return max(spot, BEST + 1) if (value - good) * up >= 0 else _between(spot, WORST, BEST)

    def known_at(self, i: int) -> int | None:
        """Which value was the newest one out in month ``i``, unless it was too old by then."""
        k = bisect_right(self.months, i - self.rule.lag) - 1
        return k if k >= 0 and i - self.months[k] <= self.rule.lag + self.rule.keep else None


def _read(lines: dict[str, Series]) -> dict[str, Reading]:
    """The indicators that can be judged, by their rule or by a record of some length."""
    known = {name: sum(v is not None for v in line) for name, line in lines.items()}
    return {r.id: Reading(r, lines[r.id]) for r in RULES if known[r.id] >= (1 if r.limits else RECORD)}


def _groups(readings: dict[str, Reading], i: int, least: int = 1) -> dict[str, float]:
    """Mean position of the core indicators of each group, as known in month ``i``."""
    spots: dict[str, list[float]] = defaultdict(list)
    for r in readings.values():
        if r.rule.core and (k := r.known_at(i)) is not None and (spot := r.then[k]) is not None:
            spots[r.rule.group].append(spot)
    return {group: fmean(own) for group, own in spots.items() if len(own) >= least}


def _verdict(groups: dict[str, float]) -> float | None:
    return fmean(groups.values()) if len(groups) == len(CORE_GROUPS) else None


# ── how those who bought fared ──────────────────────────────────────────────


def _record(zones: dict[int, str], index: Series) -> dict[str, Any]:
    """Per zone: the change of prices one, two and three years after its months."""
    out = {}
    for name in ("good", "fair", "bad"):
        months = [i for i, z in zones.items() if z == name]
        after = []
        for span in HORIZONS:
            changes = [v for i in months if i + span < len(index) and (v := _pct(index[i + span], index[i])) is not None]
            after.append({
                "months": span,
                "n": len(changes),
                "mean": round(fmean(changes), 1) if changes else None,
                "up": round(100 * sum(v > 0 for v in changes) / len(changes)) if changes else None,
            })
        out[name] = {"n": len(months), "after": after}
    return out


def _proof(positions: dict[int, float], index: Series) -> str:
    """Did better readings pay off within two years? ``clear`` in both halves of the record, ``mixed`` in one of them,
    ``none`` in neither, or ``short`` if there is not enough of it."""
    outcomes = [(p, v) for i, p in sorted(positions.items()) if i + 24 < len(index) and (v := _pct(index[i + 24], index[i])) is not None]
    if len(outcomes) < 60:
        return "short"
    paid, middle = 0, len(outcomes) // 2
    for part in (sorted(outcomes[:middle]), sorted(outcomes[middle:])):
        half = len(part) // 2
        paid += fmean(v for _, v in part[-half:]) - fmean(v for _, v in part[:half]) > 1
    return ("none", "mixed", "clear")[paid]


# ── the answer ──────────────────────────────────────────────────────────────


def _round(value: float | None, digits: int = 2) -> float | None:
    return None if value is None else round(value, digits) + 0.0


def _pack(r: Reading, yms: list[str], index: Series) -> dict[str, Any]:
    n, first, last = len(yms), r.months[0], r.months[-1]
    positions = {i: r.place(r.values[k]) for i in range(n) if (k := r.known_at(i)) is not None}
    known = dict(zip(r.months, r.values, strict=True))
    position = r.place(r.values[-1])
    return {
        "id": r.rule.id,
        "group": r.rule.group,
        "core": r.rule.core,
        "good": r.rule.good,
        "value": _round(r.values[-1]),
        "position": round(position),
        "zone": zone(position),
        "limits": [_round(v, 3) for v in r.limits],
        "date": yms[last],
        "old": n - 1 - last > r.rule.lag + r.rule.keep,
        "from": yms[first],
        "values": [_round(known.get(i)) for i in range(first, last + 1)],
        "record": _record({i: zone(p) for i, p in positions.items()}, index),
        "proof": _proof(positions, index),
    }


def _more(own: dict[str, Series], complexes: list[_Complex], yms: list[str], place: str, stored: dict[str, dict[str, float]]) -> dict[str, Any]:
    """Figures that are only mentioned next to an indicator."""
    covid = [i for i, ym in enumerate(yms) if COVID[0] <= ym <= COVID[1]]
    tops = [(c.sise[-1], max((c.sise[i] or 0 for i in covid), default=0)) for c in complexes if c.sise[-1]]
    under = [now < top for now, top in tops if top]  # type: ignore[operator]
    share = stored[f"buyable_share.{place}"]
    year_ago = own["listings"][-13] if len(yms) > 12 else None
    return {
        "jeonse_ratio": {"jeonse_year": _round(own["jeonse_year"][-1], 1), "price_year": _round(own["price_year"][-1], 1)},
        "affordability": {"buyable": share[max(share)], "year": max(share)},
        "from_covid": {"below": round(100 * sum(under) / len(under)) if under else None},
        "rate_move": {"rate": stored["base_rate"][max(stored["base_rate"])]},
        "price_move": {"year": _round(own["price_year"][-1], 1)},
        "volume": {"deals": sum(c.reported for c in complexes)},
        "below_deals": {"gap": _round(own["ask_gap"][-1], 1)},
        "listings": {"year": _round(_pct(own["listings"][-1], year_ago), 0)},
    }


def build(conn: sqlite3.Connection, region: str, area: str, today: date | None = None) -> dict[str, Any]:
    today = today or datetime.now(KST).date()
    yms = _months(FIRST_MONTH, today.isoformat()[:7])
    n = len(yms)
    stored = market_data.series(conn)
    public = _public(region, area, yms, stored)
    complexes = _load(conn, region, area, yms, today)
    own = _own(complexes, yms, today)
    index = own["index"]
    found = _read(public | own)
    more = _more(own, complexes, yms, "gyeonggi" if region == "gyeonggi" else "seoul", stored)
    indicators = [_pack(r, yms, index) | {"more": more.get(r.rule.id, {})} for r in found.values()]

    groups, now = [], _groups(found, n - 1)
    for group in GROUPS:
        fresh = [x["position"] for x in indicators if x["group"] == group and not x["old"]]
        score = now.get(group) if group in CORE_GROUPS else fmean(fresh) if fresh else None
        groups.append({"id": group, "core": group in CORE_GROUPS, **_scored(score)})

    past = {i: v for i in range(n) if (v := _verdict(_groups(found, i))) is not None}
    first = min(past, default=n)
    known = [v for c in complexes if (v := c.sise[-1])]
    level = next((v for v in reversed(index) if v), None)
    unit = fmean(known) / level if known and level else 0  # shows the index as a price of today's homes
    return {
        "region": region,
        "area": area,
        "as_of": today.isoformat(),
        "complexes": len(known),
        **_scored(past.get(n - 1)),
        "limits": [VERDICT_WORST, VERDICT_BEST],
        "groups": groups,
        "indicators": indicators,
        "past": {
            "from": yms[first] if past else None,
            "scores": [round(past[i]) if i in past else None for i in range(first, n)],
            "prices": [round(unit * v) if (v := index[i]) else None for i in range(first, n)],
        },
        "record": _record({i: _scored(v)["zone"] for i, v in past.items()}, index),
        "districts": _districts(complexes, public, yms, today),
    }


def _scored(score: float | None) -> dict[str, Any]:
    if score is None:
        return {"score": None, "zone": None}
    return {"score": round(score), "zone": zone(round(score), VERDICT_WORST, VERDICT_BEST)}


def _districts(complexes: list[_Complex], public: dict[str, Series], yms: list[str], today: date) -> list[dict[str, Any]]:
    """The same verdict for each district, made of its own complexes and of the statistics that all share."""
    by_name: dict[str, list[_Complex]] = defaultdict(list)
    for c in complexes:
        if c.sise[-1]:
            by_name[c.district].append(c)
    out = []
    for name, mine in by_name.items():
        own = _own(mine, yms, today)
        groups = _groups(_read(public | own), len(yms) - 1, least=2)  # a young district has little to compare with
        latest = {k: next((v for v in reversed(own[k][-2:]) if v is not None), None) for k in ("jeonse_ratio", "from_covid", "price_move", "below_deals")}
        out.append({
            "name": name,
            "complexes": len(mine),
            **_scored(_verdict(groups) if len(mine) >= MIN_COMPLEXES else None),
            **{k: _round(v, 1) for k, v in latest.items()},
        })
    return sorted(out, key=lambda d: (d["score"] is None, -(d["score"] or 0), d["name"]))


# ── kept until something changes ────────────────────────────────────────────

_kept: dict[tuple[str, str, str], tuple[tuple[Any, ...], dict[str, Any]]] = {}
_turn = threading.Lock()


def report(conn: sqlite3.Connection, region: str, area: str) -> dict[str, Any]:
    """The answer of :func:`build`, worked out again on a new day, after a full sweep and when new deals or a new statistic are in."""
    today = datetime.now(KST).date()
    file = conn.execute("PRAGMA database_list").fetchone()["file"]
    with _turn:
        swept = conn.execute("SELECT MAX(id) FROM sweeps WHERE finished_at IS NOT NULL AND mode != 'canary'").fetchone()[0]
        stamp = (today, swept, repo.get_setting(conn, seoul_deals.ASKED), market_data.stamp(conn))
        if _kept.get((file, region, area), (None,))[0] != stamp:
            _kept[file, region, area] = (stamp, build(conn, region, area, today))
        return _kept[file, region, area][1]


def prepare(db_path: Path | str | None = None) -> None:
    """Work out the usual answers ahead, so that nobody has to wait for them."""
    for area in config.AREA_BANDS:
        with db.session(db_path) as conn:
            report(conn, "seoul", area)
