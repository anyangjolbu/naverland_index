"""Reported deals of Seoul, straight from the city: 서울시 부동산 실거래가 정보 (data.seoul.go.kr, OA-21275).

The city passes on the land ministry's register once a day, for free, without a key and without limits on its use
(이용허락범위 제한 없음). It comes as a table for one month of contracts. A deal has to be reported within 30 days and can be
cancelled later, so the last months are read again every day.

``complexes_lots.json`` says under which lot, and where a lot is shared under which building names, a complex is
registered. ``scripts/build_lots.py`` makes it.
"""

from __future__ import annotations

import csv
import io
import json
import logging
import sqlite3
from collections.abc import Callable, Iterable
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from functools import cache
from pathlib import Path

import httpx

from . import config, db, repo
from .collector import _deal_events
from .models import KST, Deal, Event, UnitType, now_iso

log = logging.getLogger("naverland.deals")

URL = "https://datafile.seoul.go.kr/bigfile/iot/sheet/csv/download.do"
FORM = {
    "srvType": "S",
    "infId": "OA-21275",
    "serviceKind": "1",
    "pageNo": "1",
    "ssUserId": "SAMPLE_VIEW",
    "strOrderby": "CTRT_DAY DESC",
    "filterCol": "CTRT_DAY",
}
NAME = {"User-Agent": "housing-statistics-reader/1.0"}
MONTHS = 3  # this one and the two before
ASKED = "deals.asked"  # setting: "2026-12-26 am", the half day of the last complete answer
TROUBLE = "deals.trouble"  # setting: when and why the last try failed, or None
SAME_AREA = 0.06  # ㎡; earlier deals came from another source, which rounded some areas

Get = Callable[[str], bytes]


class DealsError(Exception):
    """The answer is not the table it should be."""


@dataclass(frozen=True)
class Reported:
    lot: tuple[str, str, str, str]  # 구, 동, 본번, 부번
    building: str
    deal: Deal
    cancelled: bool


# ── reading ─────────────────────────────────────────────────────────────────


def _get(month: str) -> bytes:
    answer = httpx.post(URL, data=FORM | {"txtFilter": month}, headers=NAME, timeout=httpx.Timeout(90, connect=15))
    answer.raise_for_status()
    return answer.content


def read(table: bytes) -> list[Reported]:
    """The apartments of one table."""
    rows = csv.DictReader(io.StringIO(table.decode("cp949", errors="replace")))
    out = []
    try:
        for r in rows:
            if r["건물용도"] != "아파트":
                continue
            day = r["계약일"]
            out.append(
                Reported(
                    (r["자치구명"], r["법정동명"], r["본번"], r["부번"]),
                    _plain(r["건물명"]),
                    Deal(
                        deal_date=date(int(day[:4]), int(day[4:6]), int(day[6:8])).isoformat(),
                        price=int(float(r["물건금액(만원)"])),
                        area=float(r["건물면적(㎡)"]),
                        floor=int(float(r["층"])) if r["층"] else None,
                        dong=None,
                        deal_type=r["신고구분"] or None,
                    ),
                    bool(r["취소일"].strip()),
                )
            )
    except (KeyError, TypeError, ValueError, AttributeError) as e:
        raise DealsError(f"서울시 실거래 자료의 형식이 다릅니다 ({type(e).__name__}: {e})") from e
    return out


def _plain(name: str) -> str:
    return "".join(name.split())


@cache
def _lots(path: Path) -> dict[tuple[str, ...], list[tuple[str, frozenset[str]]]]:
    """Lot -> the complexes on it, each with its building names (none: everything there belongs to it)."""
    out: dict[tuple[str, ...], list[tuple[str, frozenset[str]]]] = {}
    for complex_no, own in json.loads(path.read_text(encoding="utf-8")).items():
        for lot in own["lots"]:
            out.setdefault(tuple(lot), []).append((complex_no, frozenset(own.get("names", []))))
    return out


def complex_of(r: Reported) -> str | None:
    for complex_no, names in _lots(config.LOTS).get(r.lot, []):
        if not names or r.building in names:
            return complex_no
    return None


# ── storing ─────────────────────────────────────────────────────────────────


def _type_for(units: list[UnitType], area: float) -> UnitType | None:
    fits = [
        u
        for u in units
        if u.area_min - SAME_AREA <= area <= u.area_max + SAME_AREA
        and config.AREA_BANDS[u.area_band][0] <= area <= config.AREA_BANDS[u.area_band][1]
    ]
    return min(fits, key=lambda u: (u.mixed_area, u.area_max - u.area_min, -u.households), default=None)


def _known(conn: sqlite3.Connection, complex_no: str, d: Deal) -> list[int]:
    rows = conn.execute(
        """
        SELECT d.id FROM deals d JOIN unit_types u ON u.id = d.unit_type_id
         WHERE u.complex_no = ? AND d.deal_date = ? AND d.price = ? AND d.floor IS ? AND ABS(d.area - ?) < ?
        """,
        (complex_no, d.deal_date, d.price, d.floor, d.area, SAME_AREA),
    )
    return [r["id"] for r in rows]


def store(conn: sqlite3.Connection, reported: Iterable[Reported], at: str) -> tuple[list[Event], int]:
    """Add the deals not known yet and take out the cancelled ones. Returns the news and how many went out."""
    units: dict[str, list[UnitType]] = {}
    for u in repo.unit_types(conn):
        units.setdefault(u.complex_no, []).append(u)
    ours = [(no, r) for r in reported if (no := complex_of(r)) in units]
    # A deal is often cancelled and reported once more with the same figures, then it stands
    standing = {(no, r.deal.deal_date, r.deal.price, r.deal.floor, r.deal.area) for no, r in ours if not r.cancelled}
    events: list[Event] = []
    gone = 0
    for no, r in ours:
        d = r.deal
        known = _known(conn, no, d)
        if r.cancelled:
            if known and (no, d.deal_date, d.price, d.floor, d.area) not in standing:
                conn.executemany("DELETE FROM deals WHERE id = ?", [(i,) for i in known])
                gone += len(known)
        elif not known and (unit := _type_for(units[no], d.area)):
            events += _deal_events(unit, repo.save_deals(conn, unit.id, [d], at), at)
    return repo.add_events(conn, events), gone


def _half_day(now: datetime) -> str:
    return f"{now.date().isoformat()} {'am' if now.hour < 14 else 'pm'}"


def asked_at(conn: sqlite3.Connection) -> str | None:
    """The day the city last answered in full."""
    asked = repo.get_setting(conn, ASKED)
    return asked and asked[:10]


def trouble(conn: sqlite3.Connection) -> dict[str, str] | None:
    return repo.get_setting(conn, TROUBLE)


def refresh(db_path: Path | str | None = None, get: Get = _get, now: datetime | None = None) -> list[Event]:
    """Read the last months, at most twice a day. Returns the deals that are news."""
    now = now or datetime.now(KST)
    with db.session(db_path) as conn:
        if repo.get_setting(conn, ASKED) == _half_day(now):
            return []
    months, day = [], now.date()
    for _ in range(MONTHS):
        months.append(day.strftime("%Y%m"))
        day = day.replace(day=1) - timedelta(days=1)
    reported: list[Reported] = []
    try:
        for month in months:
            found = read(get(month))
            # The first days of a month may have no deal yet, an earlier month always has hundreds
            if not found and month != months[0]:
                raise DealsError(f"{month} 실거래가 비어 있습니다")
            reported += found
    except (httpx.HTTPError, DealsError) as e:
        log.warning("서울시 실거래를 받지 못했습니다: %s: %s", type(e).__name__, e)
        with db.session(db_path) as conn:
            repo.set_setting(conn, TROUBLE, {"at": now_iso(), "why": f"{type(e).__name__}: {e}"[:200]})
        return []
    with db.session(db_path) as conn:
        conn.execute("BEGIN IMMEDIATE")
        events, gone = store(conn, reported, now_iso())
        repo.set_setting(conn, ASKED, _half_day(now))
        repo.set_setting(conn, TROUBLE, None)
    log.info("서울시 실거래 %d건 확인: 새 거래 %d건, 해제 %d건", len(reported), len(events), gone)
    return events
