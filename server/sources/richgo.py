"""Richgo client, the only place that knows the wire format.

Every method returns checked values or raises ``SourceError``. The collector turns differences
into market events, so an odd answer must never pass for "no listings".
"""

from __future__ import annotations

import re
import threading
import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, datetime, timezone
from email.utils import parsedate_to_datetime
from typing import Any, TypeVar

import httpx

from .. import config
from ..models import Deal, Quote, UnitType

BASE_URL = "https://api-m.richgo.ai/api/data"
TIMEOUT = 20.0
MIN_INTERVAL = 0.25  # seconds between the end of one request and the start of the next
ATTEMPTS = 3
MAX_RETRY_AFTER = 60.0

T = TypeVar("T")


class SourceError(Exception):
    """No usable answer. It says nothing about the market."""


class SourceUnavailable(SourceError):
    """Still failing (network, 429, 5xx) after the retries made here."""


@dataclass(frozen=True)
class ComplexInfo:
    sid: str  # 네이버 단지번호
    name: str
    dong: str | None
    types: list[tuple[int, float, float, int]]  # (pyeong_type, area_min, area_max, households)
    lat: float | None = None
    lng: float | None = None
    build_year: int | None = None


@dataclass(frozen=True)
class Chart:
    book: dict[int, int]  # price -> number of listings
    deals: list[Deal]  # target area band (59㎡ or 84㎡) only
    monthly: list[tuple[str, int | None, int | None, int | None]]  # (ym, sise, jeonse, offer_min)
    floor_type: str | None = None  # 저 / 중 / 고 / 숫자층 (from lastMinOpengoods)


class RichgoSource:
    """Sends one request at a time, also when several threads share the instance."""

    def __init__(
        self,
        transport: httpx.BaseTransport | None = None,
        *,
        clock: Callable[[], float] = time.monotonic,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._http = httpx.Client(base_url=BASE_URL, timeout=TIMEOUT, transport=transport)
        self._clock, self._sleep = clock, sleep
        self._ready_at = 0.0
        self._lock = threading.Lock()
        self.requests = 0

    def close(self) -> None:
        self._http.close()

    def complex_info(self, richgo_id: str) -> ComplexInfo | None:
        result = self._call("GET", "/danji/onepage", params={"danjiId": richgo_id})
        return None if result is None else _checked(_complex_info, result)

    def quote(self, ut: UnitType) -> Quote:
        params = {"danjiId": ut.richgo_id, "pyeongType": ut.pyeong_type, "tradeType": "Meme"}
        return _checked(_quote, self._call("GET", "/danji/opengoods/today", params=params), ut)

    def chart(self, ut: UnitType, period: str = "ThreeYears") -> Chart:
        body = {"danjiId": ut.richgo_id, "pyeongType": ut.pyeong_type, "tradeType": "Meme", "periodType": period}
        return _checked(_chart, self._call("POST", "/danji/chart", json=body), ut)

    def counts(self, ut: UnitType, start: date, end: date) -> list[tuple[str, int, int, int]]:
        """(date, sale, jeonse, rent) per day. Days the source has no record of are absent."""
        body = {
            "danjiId": ut.richgo_id,
            "pyeongType": ut.pyeong_type,
            "tradeType": "Meme",
            "startDate": start.isoformat(),
            "endDate": end.isoformat(),
        }
        return _checked(_counts, self._call("POST", "/danji/opengoods/today-count/chart", json=body))

    def _call(self, method: str, path: str, **payload: Any) -> Any:
        """The unwrapped ``result`` of one call, after retrying what may pass by itself."""
        with self._lock:
            for attempt in range(ATTEMPTS):
                wait = self._ready_at - self._clock()
                if wait > 0:
                    self._sleep(wait)
                self.requests += 1
                pause = 2.0**attempt
                try:
                    response = self._http.request(method, path, **payload)
                except httpx.RequestError as e:
                    problem = f"연결 오류 {type(e).__name__}"
                else:
                    if response.status_code != 429 and response.status_code < 500:
                        self._ready_at = self._clock() + MIN_INTERVAL
                        return _unwrap(response)
                    problem = f"HTTP {response.status_code}"
                    pause = max(pause, _retry_after(response))
                # Also holds back the next call when this one gives up.
                self._ready_at = self._clock() + pause
            raise SourceUnavailable(f"리치고가 응답하지 않습니다 ({problem})")


def _retry_after(response: httpx.Response) -> float:
    value = response.headers.get("Retry-After", "")
    try:
        if value.isdigit():
            seconds = float(value)
        else:
            seconds = (parsedate_to_datetime(value) - datetime.now(timezone.utc)).total_seconds()
    except (TypeError, ValueError):
        return 0.0
    return min(max(seconds, 0.0), MAX_RETRY_AFTER)


def _unwrap(response: httpx.Response) -> Any:
    if response.status_code != 200:
        raise SourceError(f"리치고가 요청을 거절했습니다 (HTTP {response.status_code})")
    try:
        body = response.json()
    except ValueError as e:
        raise SourceError("리치고 응답이 JSON 이 아닙니다") from e
    if not isinstance(body, dict) or "result" not in body:
        raise SourceError("리치고 응답에 result 가 없습니다")
    # Errors can arrive with HTTP 200; good answers carry statusCode 200 and no isError at all.
    if body.get("isError") or body.get("responseException") or body.get("statusCode", 200) != 200:
        raise SourceError("리치고가 오류를 돌려줬습니다")
    return body["result"]


# ── parsing ─────────────────────────────────────────────────────────────────


def _checked(parse: Callable[..., T], *args: Any) -> T:
    try:
        return parse(*args)
    except (AttributeError, IndexError, KeyError, TypeError, ValueError) as e:
        raise SourceError(f"리치고 응답 형식이 다릅니다 ({type(e).__name__}: {e})") from e


def _int(value: Any, low: int = 0) -> int:
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    if type(value) is not int or value < low:
        raise ValueError(f"잘못된 숫자 {value!r}")
    return value


def _int_or_none(value: Any) -> int | None:
    return None if value is None else _int(value, low=-99)


def _float_or_none(value: Any) -> float | None:
    try:
        return None if value is None else float(value)
    except (TypeError, ValueError):
        return None


def _complex_info(result: dict) -> ComplexInfo:
    types = [
        (int(pyeong), float(t["minPrivateArea"]), float(t["maxPrivateArea"]), _int(t.get("households") or 0))
        for pyeong, t in result["pyeongInfos"].items()
        if t.get("minPrivateArea") and t.get("maxPrivateArea")
    ]
    bjd = result.get("bjdInfo") or {}
    loc = result.get("location") or bjd.get("location") or {}
    lat = _float_or_none(result.get("y") if result.get("y") is not None else loc.get("y"))
    lng = _float_or_none(result.get("x") if result.get("x") is not None else loc.get("x"))
    ci = result.get("constructInfo") or {}
    cd = ci.get("constructDate")
    ym = re.search(r"(19|20)\d{2}", str(cd)) if cd else None
    build_year = int(ym.group(0)) if ym else None
    return ComplexInfo(
        str(result["sId"]),
        result["name"],
        bjd.get("emd"),
        sorted(types),
        lat=lat,
        lng=lng,
        build_year=build_year,
    )


def _quote(result: dict | None, ut: UnitType) -> Quote:
    if result is None:
        return Quote(0, None, None)
    if (result["danjiId"], result["pyeong"]) != (ut.richgo_id, ut.pyeong_type):
        raise ValueError("다른 평형의 응답")
    count = _int(result["listingCount"])
    if count == 0:
        return Quote(0, None, None)
    return Quote(count, _int(result["minPrice"], low=1), _int_or_none(result["marketModePrice"]))


def _chart(result: dict, ut: UnitType) -> Chart:
    info = result["danjiInfo"]
    if (info["danjiId"], str(info["sId"])) != (ut.richgo_id, ut.complex_no):
        raise ValueError("다른 단지의 응답")

    book: dict[int, int] = {}
    for level in result["orderBooks"] or []:
        price, count = _int(level["price"], low=1), _int(level["sellCount"])
        if count:
            book[price] = book.get(price, 0) + count

    monthly, rows = [], []
    for item in result["items"] or []:
        year, month = item["y"].split(".")
        sise = item.get("s") or {}
        monthly.append(
            (
                f"{int(year):04d}-{int(month):02d}",
                _int_or_none(sise.get("m")),
                _int_or_none(sise.get("j")),
                _int_or_none(item.get("o")),
            )
        )
        rows += item.get("m") or []
    deals = [d for d in map(_deal, rows) if d]
    if rows and not deals:
        raise ValueError("실거래 형식")
    last_min = result.get("lastMinOpengoods") or {}
    raw_floor = last_min.get("floorType")
    floor_type = str(raw_floor).strip() if raw_floor is not None and str(raw_floor).strip() else None
    lo, hi = config.AREA_BANDS.get(ut.area_band, (config.AREA_MIN, config.AREA_MAX))
    return Chart(book, [d for d in deals if lo <= d.area <= hi], monthly, floor_type=floor_type)


def _deal(row: dict) -> Deal | None:
    """None for a record without date, price or area: one odd old record must not block the type."""
    try:
        year, month, day = map(int, row["y"].split("."))
        return Deal(
            deal_date=date(year, month, day).isoformat(),
            price=_int(row["p"], low=1),
            area=float(row["t"]),
            floor=_int_or_none(row.get("f")),
            dong=row.get("d") or None,
            deal_type=row.get("tt") or None,
        )
    except (AttributeError, KeyError, TypeError, ValueError):
        return None


def _counts(result: list[dict]) -> list[tuple[str, int, int, int]]:
    return [
        (
            date.fromisoformat(row["date"][:10]).isoformat(),
            _int(row["memeCount"]),
            _int(row["jeonseCount"]),
            _int(row["rentCount"]),
        )
        for row in result
    ]
