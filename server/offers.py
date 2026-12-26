"""Asking prices noted by hand: what the user saw on a listing site, one lowest price a day per complex and size.

They stay apart from ``snapshots``, which only hold what a source answered. ``queries`` lets them follow on those.
"""

from __future__ import annotations

import sqlite3
from typing import Any

from . import config
from .models import now_iso

FLOORS = ("저", "중", "고")
HIGHEST = 5_000_000  # 만원
ODD = 0.4  # further than this from the last known price it was probably mistyped


class OfferError(Exception):
    def __init__(self, message: str, status: int = 422) -> None:
        super().__init__(message)
        self.status = status


def note(conn: sqlite3.Connection, complex_no: str, given: dict[str, Any]) -> dict[str, Any]:
    area, price, count, floor = (given.get(k) for k in ("area", "price", "count", "floor"))
    if area not in config.AREA_BANDS:
        raise OfferError("면적은 59 또는 84 여야 합니다")
    if type(price) is not int or not 0 < price <= HIGHEST:
        raise OfferError("최저 호가를 억 단위로 적어 주세요")
    if type(count) is not int or not 0 < count < 10_000:
        raise OfferError("매물 수를 적어 주세요")
    if floor is not None and floor not in FLOORS:
        raise OfferError("층은 저, 중, 고 가운데 하나입니다")
    if not conn.execute(
        "SELECT 1 FROM unit_types WHERE complex_no = ? AND area_band = ?", (complex_no, area)
    ).fetchone():
        raise OfferError("그 면적이 없는 단지입니다", 404)
    last = _last_price(conn, complex_no, area)
    if last and abs(price / last - 1) > ODD and given.get("sure") is not True:
        raise OfferError(f"지난 값 {last / 10_000:.1f}억과 많이 다릅니다. 맞으면 한 번 더 눌러 주세요", 409)
    at = now_iso()
    conn.execute(
        """
        INSERT INTO hand_offers (complex_no, area_band, date, noted_at, min_price, listing_count, floor_type)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (complex_no, area_band, date) DO UPDATE SET noted_at = excluded.noted_at,
            min_price = excluded.min_price, listing_count = excluded.listing_count, floor_type = excluded.floor_type
        """,
        (complex_no, area, at[:10], at, price, count, floor),
    )
    return {"complex_no": complex_no, "area": area, "price": price, "count": count, "floor": floor, "noted_at": at}


def forget_today(conn: sqlite3.Connection, complex_no: str, area: str) -> bool:
    """Take back what was noted today. Earlier days are history and stay."""
    done = conn.execute(
        "DELETE FROM hand_offers WHERE complex_no = ? AND area_band = ? AND date = ?",
        (complex_no, area, now_iso()[:10]),
    )
    return done.rowcount > 0


def _last_price(conn: sqlite3.Connection, complex_no: str, area: str) -> int | None:
    row = conn.execute(
        """
        SELECT min_price FROM hand_offers WHERE complex_no = :no AND area_band = :area AND date < :today
         ORDER BY date DESC LIMIT 1
        """,
        {"no": complex_no, "area": area, "today": now_iso()[:10]},
    ).fetchone()
    if row:
        return row["min_price"]
    return conn.execute(
        """
        SELECT MIN(s.min_price) FROM unit_types u
          JOIN snapshots s ON s.id = (SELECT MAX(id) FROM snapshots WHERE unit_type_id = u.id)
         WHERE u.complex_no = ? AND u.area_band = ?
        """,
        (complex_no, area),
    ).fetchone()[0]
