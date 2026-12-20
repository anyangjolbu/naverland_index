"""Korean wording of the events. The feed and every channel show the same title and body."""

from __future__ import annotations

from collections import Counter
from collections.abc import Mapping, Sequence
from datetime import date, datetime, timedelta
from typing import Any

from ..models import Event

NEW, MAYBE_NEW, LOWER, DEAL = "신규 매물", "신규 또는 가격조정", "최저가 하락", "실거래"


def won(price: int) -> str:
    """만원 to text: 235000 -> '23억 5,000만'"""
    eok, man = divmod(price, 10_000)
    return " ".join([f"{eok:,}억"] * bool(eok) + [f"{man:,}만"] * bool(man or not eok))


def describe(event: Event, complex: Mapping[str, Any]) -> tuple[str, str]:
    """Title and body of one event.

    ``complex`` needs ``name``. Two more keys are used when present: ``pyeong_type``, and
    ``min_price``, the lowest asking price at this moment.
    """
    detail, price, lowest = event.detail, event.price, complex.get("min_price")
    name = complex["name"] + (f" {complex['pyeong_type']}평형" if complex.get("pyeong_type") else "")

    if event.kind == "new_deal":
        floor = detail.get("floor")
        unit = " ".join(filter(None, [detail.get("dong"), f"{floor}층" if floor is not None else None]))
        area = f"{detail['area']:g}㎡" if detail.get("area") else None
        asking = f"최저 호가 {won(lowest)}" if lowest else None
        day = _day(date.fromisoformat(detail["date"]), event)
        return f"{name} {DEAL} {won(price)}", _join(f"{day} 거래", area, unit, asking)

    if event.kind == "new_low":
        return f"{name} 최저가 {won(event.prev_price - price)} 하락", _join(
            f"{won(event.prev_price)} → {won(price)}", _compared_with(event)
        )

    title = f"{name} {NEW} {event.delta_count}건"
    if not detail.get("exact"):
        title = f"{name} {MAYBE_NEW} {event.delta_count}건{_net(detail.get('net'))}"
    offer, below = won(price) + ("부터" if len(detail.get("added", [])) > 1 else ""), None
    if lowest is None:
        offer += " (최저가)" if event.important else ""
    elif price == lowest:
        offer += " (현재 최저가)"
    else:
        below = f"현재 최저가 {won(lowest)}"
    return title, _join(offer, below, _compared_with(event))


def summarize(items: Sequence[tuple[Event, Mapping[str, Any]]], *, after_others: bool) -> tuple[str, str]:
    """One message for many events. Listings are counted one by one, with the same caution as in ``describe``."""
    counts: Counter[str] = Counter()
    for event, _ in items:
        if event.kind == "new_listing":
            counts[NEW if event.detail.get("exact") else MAYBE_NEW] += event.delta_count or 0
        else:
            counts[LOWER if event.kind == "new_low" else DEAL] += 1
    names = list(dict.fromkeys(complex["name"] for _, complex in items))
    more = f" 외 {len(names) - 3}곳" if len(names) > 3 else ""
    return (
        f"{'그 밖의' if after_others else '새'} 소식 · {len(names)}개 단지",
        _join(
            ", ".join(f"{label} {counts[label]}건" for label in (NEW, MAYBE_NEW, LOWER, DEAL) if counts[label]),
            ", ".join(names[:3]) + more,
        ),
    )


def _net(net: int | None) -> str:
    if net is None:
        return ""
    if net == 0:
        return " (순증 없음)"
    return f" (순증 {net}건)" if net > 0 else f" (순감 {-net}건)"


def _compared_with(event: Event) -> str | None:
    """Named only when the comparison reaches back more than a day, e.g. because the PC was off."""
    since = event.detail.get("since")
    if not since or datetime.fromisoformat(event.created_at) - datetime.fromisoformat(since) <= timedelta(days=1):
        return None
    return f"{_day(datetime.fromisoformat(since), event)} 대비"


def _day(day: date, event: Event) -> str:
    year = "" if event.created_at.startswith(f"{day.year}-") else f"{day.year}년 "
    return f"{year}{day.month}월 {day.day}일"


def _join(*parts: str | None) -> str:
    return " · ".join(filter(None, parts))
