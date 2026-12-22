"""Published statistics behind the 지수 tab: interest rates, how affordable homes are, sentiment and supply.

``market_history.json`` holds each series up to the day it was copied from the public tables. :func:`refresh` asks for
the periods that have come out since, one number per request, and keeps them in the settings table.

* HOUSTAT, the statistics of the Korea Housing Finance Corporation (houstat.hf.go.kr). It also carries the Bank of
  Korea's rates and surveys and the construction figures of the land ministry. Small requests need no key.
* BIS (stats.bis.org) for the base rate of the Bank of Korea.
"""

from __future__ import annotations

import csv
import io
import json
import logging
import sqlite3
import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from functools import cache
from pathlib import Path
from typing import Any

import httpx

from . import config, db, repo
from .models import KST

log = logging.getLogger("naverland.market")

NEWER = "market.newer"  # setting: {series: {period: value}} that came out after the file was made
ASKED = "market.asked"  # setting: {series: day of the last request}
HOUSTAT = "https://houstat.hf.go.kr/research/openapi/SttsApiTblData.do"
BIS = "https://stats.bis.org/api/v1/data/WS_CBPOL/M.KR"
MAX_NEW = 3  # periods per series and day
PAUSE = 2.0  # seconds before each request
# HOUSTAT leaves requests under the default name of a library (python-httpx) without an answer.
NAME = {"User-Agent": "housing-statistics-reader/1.0"}

Get = Callable[[str, dict[str, Any], dict[str, str]], httpx.Response]


@dataclass(frozen=True)
class Source:
    table: str
    item: int | None = None  # the column of the table, HOUSTAT calls it ITM_DATANO
    row: int | None = None  # and the row, CLS_DATANO
    wait: int = 0  # days from the end of a period until it is worth asking
    homes: bool = False  # a count of homes, where a zero stands for a number that is missing

    @property
    def site(self) -> str:
        return BIS if self.table == "BIS" else HOUSTAT


SOURCES = {
    "base_rate": Source("BIS", wait=5),
    "mortgage_rate": Source("T189923126972824", item=10011, wait=22),
    "rate_outlook": Source("T187643127087563", item=10001, row=50008, wait=-5),
    "loan_attitude": Source("T183293126992943", item=10006, wait=-80),  # what banks plan for the quarter that has begun
    "household_loans": Source("T186293126963450", item=10001, wait=35),
    "price_outlook.seoul": Source("T187643127087563", item=10017, row=50029, wait=-5),
    "price_outlook.all": Source("T187643127087563", item=10001, row=50029, wait=-5),
    "affordability.seoul.59": Source("T189353126533810", item=10002, row=50001, wait=90),
    "affordability.seoul.84": Source("T189353126533810", item=10002, row=50002, wait=90),
    "affordability.gyeonggi.59": Source("T189353126533810", item=10014, row=50001, wait=90),
    "affordability.gyeonggi.84": Source("T189353126533810", item=10014, row=50002, wait=90),
    "buyable_share.seoul": Source("T185033126522938", item=10002, wait=90),
    "buyable_share.gyeonggi": Source("T185033126522938", item=10009, wait=90),
    "completions.seoul": Source("T189353126932657", row=50069, wait=27, homes=True),
    "completions.gyeonggi": Source("T189353126932657", row=50221, wait=27, homes=True),
    "starts.seoul": Source("T188713127131350", row=50583, wait=27, homes=True),
    "starts.gyeonggi": Source("T188713127131350", row=50585, wait=27, homes=True),
    "unsold.seoul": Source("T181263127255279", row=50280, wait=27, homes=True),
    "unsold.gyeonggi": Source("T181263127255279", row=50287, wait=27, homes=True),
}


# ── periods: "2026-10", "2026Q3" or "2026" ──────────────────────────────────


def following(period: str) -> str:
    if len(period) == 4:
        return str(int(period) + 1)
    year, part = map(int, period.replace("Q", "-").split("-"))
    if "Q" in period:
        return f"{year}Q{part + 1}" if part < 4 else f"{year + 1}Q1"
    return f"{year}-{part + 1:02d}" if part < 12 else f"{year + 1}-01"


def last_month(period: str) -> str:
    if len(period) == 4:
        return f"{period}-12"
    return f"{period[:4]}-{int(period[5]) * 3:02d}" if "Q" in period else period


def _end(period: str) -> date:
    return date.fromisoformat(f"{following(last_month(period))}-01") - timedelta(days=1)


# ── reading ─────────────────────────────────────────────────────────────────


@cache
def _file() -> dict[str, dict[str, float]]:
    out = {}
    for name, row in json.loads(config.MARKET_HISTORY.read_text(encoding="utf-8")).items():
        period, out[name] = row["from"], {}
        for value in row["values"]:
            if value is not None:
                out[name][period] = value
            period = following(period)
    return out


def series(conn: sqlite3.Connection) -> dict[str, dict[str, float]]:
    """Every series, its periods in order."""
    newer = repo.get_setting(conn, NEWER, {})
    return {name: dict(sorted((own | newer.get(name, {})).items())) for name, own in _file().items()}


def stamp(conn: sqlite3.Connection) -> str:
    """Changes whenever a new number has come in."""
    return json.dumps(repo.get_setting(conn, NEWER, {}), sort_keys=True)


def asked_at(conn: sqlite3.Connection) -> str | None:
    """The last day on which one of the sites answered."""
    return max(repo.get_setting(conn, ASKED, {}).values(), default=None)


# ── asking for new periods ──────────────────────────────────────────────────


def _get(url: str, params: dict[str, Any], headers: dict[str, str]) -> httpx.Response:
    time.sleep(PAUSE)
    return httpx.get(url, params=params, headers=NAME | headers, timeout=20)


def _ask(source: Source, period: str, get: Get) -> float | None:
    """The value of one period, or None if it is not out yet."""
    if source.site == BIS:
        r = get(BIS, {"startPeriod": period, "endPeriod": period}, {"Accept": "application/vnd.sdmx.data+csv;version=1.0.0"})
        if r.status_code == 404:
            return None
        r.raise_for_status()
        return next((float(x["OBS_VALUE"]) for x in csv.DictReader(io.StringIO(r.text)) if x["TIME_PERIOD"] == period), None)
    params: dict[str, Any] = {
        "STATBL_ID": source.table,
        "DTACYCLE_CD": "YY" if len(period) == 4 else "QY" if "Q" in period else "MM",
        "WRTTIME_IDTFR_ID": period.replace("Q", "0").replace("-", ""),
        "Type": "json",
    }
    if source.item:
        params["ITM_DATANO"] = source.item
    if source.row:
        params["CLS_DATANO"] = source.row
    r = get(HOUSTAT, params, {})
    r.raise_for_status()
    body = r.json().get("SttsApiTblData")
    if not body:
        return None  # "해당하는 데이터가 없습니다"
    rows = body[1]["row"]
    if len(rows) != 1:
        raise ValueError(f"한 값이 아니라 {len(rows)}개가 왔습니다")
    value = rows[0]["DTA_VAL"]
    return None if value is None or (source.homes and not float(value)) else float(value)


def _compare(source: Source, period: str, own: dict[str, float], get: Get) -> None:
    """Raise unless the number of five years ago is still the one we have. A series cannot go on after its codes, its unit
    or its base year have changed."""
    old = f"{int(period[:4]) - 5}{period[4:]}"
    answer = _ask(source, old, get)
    if answer is None or abs(answer - own[old]) > 0.005 * abs(own[old]):
        raise ValueError(f"{old} 값이 갖고 있는 {own[old]} 와 다릅니다: {answer}")


def refresh(db_path: Path | str | None = None, get: Get = _get, today: date | None = None) -> int:
    """Look once a day for periods that came out after the last one we have. Returns how many were new."""
    today = today or datetime.now(KST).date()
    with db.session(db_path) as conn:
        have, asked = series(conn), repo.get_setting(conn, ASKED, {})
    new, silent = 0, set()
    for name, source in SOURCES.items():
        period, found = following(max(have[name])), {}
        if source.site in silent or asked.get(name) == today.isoformat() or today < _end(period) + timedelta(days=source.wait):
            continue
        try:
            while len(found) < MAX_NEW and today >= _end(period) + timedelta(days=source.wait):
                if (value := _ask(source, period, get)) is None:
                    break
                if not found:
                    _compare(source, period, have[name], get)
                found[period] = value
                period = following(period)
        except httpx.TransportError as e:
            log.warning("%s 연결 실패 (%s %s): %s", source.site, name, period, e)
            silent.add(source.site)  # leave it alone until the next run
            if not found:
                continue
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as e:
            log.warning("통계 %s %s 조회 실패: %s", name, period, e)
        with db.session(db_path) as conn:
            conn.execute("BEGIN IMMEDIATE")
            repo.set_setting(conn, ASKED, repo.get_setting(conn, ASKED, {}) | {name: today.isoformat()})
            if found:
                newer = repo.get_setting(conn, NEWER, {})
                repo.set_setting(conn, NEWER, newer | {name: newer.get(name, {}) | found})
        new += len(found)
    if new:
        log.info("통계 %d건을 새로 받았습니다", new)
    return new
