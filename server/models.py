"""Types shared by every server module.

Prices are integers in 만원. Times are ISO-8601 strings in KST with seconds precision, so
they sort correctly as text.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Literal
from zoneinfo import ZoneInfo

KST = ZoneInfo("Asia/Seoul")

EventKind = Literal["new_listing", "new_low", "new_deal"]
EVENT_KINDS: tuple[EventKind, ...] = ("new_listing", "new_low", "new_deal")


def now_iso() -> str:
    return datetime.now(KST).isoformat(timespec="seconds")


@dataclass(frozen=True)
class UnitType:
    """One 59㎡ or 84㎡ floor-plan group of a complex, the unit we poll and compare."""

    id: int
    complex_no: str
    richgo_id: str
    pyeong_type: int
    area_min: float
    area_max: float
    households: int
    mixed_area: bool  # the group also contains units outside the target area band
    area_band: str = "59"  # '59' | '84'


@dataclass(frozen=True)
class Quote:
    listing_count: int
    min_price: int | None
    mode_price: int | None


@dataclass(frozen=True)
class Snapshot:
    unit_type_id: int
    observed_at: str
    listing_count: int
    min_price: int | None
    mode_price: int | None
    book: dict[int, int]  # price -> number of listings at that price
    floor_type: str | None = field(default=None, compare=False)  # 저 / 중 / 고 (from Richgo lastMinOpengoods)


@dataclass(frozen=True)
class Deal:
    deal_date: str
    price: int
    area: float
    floor: int | None = None
    dong: str | None = None
    deal_type: str | None = None


@dataclass
class Event:
    kind: EventKind
    unit_type_id: int
    created_at: str
    dedupe_key: str
    price: int | None = None
    prev_price: int | None = None
    delta_count: int | None = None
    detail: dict[str, Any] = field(default_factory=dict)
    important: bool = False
    id: int | None = None
