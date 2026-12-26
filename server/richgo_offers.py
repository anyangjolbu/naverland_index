"""Asking prices from Richgo's free server for AI agents (MCP): https://m.richgo.ai/developers/mcp.html.

It is off. Its page sends whoever builds a screen to the paid API, and Richgo has refused this app's automated requests
since 25 Dec 2026. So nothing is asked until ``config.RICHGO_PERMIT`` holds the day on which they agreed.

One call answers for all sizes of a complex: the lowest asking price, the number of listings and the day they are of.
The values change once a day, so a complex that already has today's is not asked again. When they refuse, nothing more
is asked until a new permit is set.
"""

from __future__ import annotations

import logging
import sqlite3
import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Any

import httpx

from . import config, db, repo
from .models import now_iso

log = logging.getLogger("naverland.richgo")

URL = "https://m.richgo.ai/api/mcp"
HEADERS = {"User-Agent": "housing-statistics-reader/1.0", "Accept": "application/json, text/event-stream"}
PAUSE = 16.0  # seconds between two calls: under 40 in 10 minutes, where 120 are allowed
MAX_WAIT = 900.0  # a longer Retry-After ends the run
MAX_FAILURES = 5  # in a row

REFUSED = "richgo.refused"  # setting: {"permit", "at", "why"}
ASKED = "richgo.asked"  # setting: {complex_no: when it was last asked}

Post = Callable[[str], httpx.Response]


class Refused(Exception):
    """They do not want this. It ends everything, not only the run."""


class Busy(Exception):
    """More than they allow at the moment. The rest waits for the next run."""


class Unusable(Exception):
    """No answer to work with for this complex."""


@dataclass(frozen=True)
class Offer:
    price: int
    count: int
    day: str  # the day the values are of


def on(conn: sqlite3.Connection) -> bool:
    return bool(config.RICHGO_PERMIT) and refused(conn) is None


def refused(conn: sqlite3.Connection) -> dict[str, str] | None:
    """The refusal under the present permit."""
    said = repo.get_setting(conn, REFUSED)
    return said if said and said["permit"] == config.RICHGO_PERMIT else None


# ── asking ──────────────────────────────────────────────────────────────────


def _post(richgo_id: str) -> httpx.Response:
    call = {"name": "get_apartment_overview", "arguments": {"danji_id": richgo_id}}
    return httpx.post(URL, json={"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": call}, headers=HEADERS, timeout=30)


def _ask(richgo_id: str, post: Post, sleep: Callable[[float], None]) -> dict[int, Offer]:
    answer = post(richgo_id)
    if answer.status_code == 429:
        wait = answer.headers.get("Retry-After", "")
        if not wait.isdigit() or float(wait) > MAX_WAIT:
            raise Busy(f"HTTP 429, Retry-After {wait!r}")
        sleep(float(wait))
        answer = post(richgo_id)
        if answer.status_code == 429:
            raise Busy("HTTP 429 twice")
    if 400 <= answer.status_code < 500:
        raise Refused(f"HTTP {answer.status_code}: {answer.text[:200]}")
    answer.raise_for_status()
    return read(answer, richgo_id)


def read(answer: httpx.Response, richgo_id: str) -> dict[int, Offer]:
    """평형 -> its offer. Sizes without a listing are left out."""
    try:
        result = answer.json()["result"]
        if result.get("isError"):
            raise Unusable(str(result.get("content"))[:200])
        found = result["structuredContent"]
        if found["danji_id"] != richgo_id:
            raise ValueError("다른 단지의 응답")
        out = {}
        for p in found["pyeongs"]:
            own = p.get("sale_listings") or {}
            price, count = own.get("asking_min_manwon"), own.get("count")
            if type(price) is int and type(count) is int and price > 0 and count > 0:
                out[p["pyeong"]] = Offer(price, count, date.fromisoformat(own["as_of"]).isoformat())
        return out
    except (AttributeError, KeyError, TypeError, ValueError) as e:
        raise Unusable(f"응답 형식이 다릅니다 ({type(e).__name__}: {e})") from e


# ── storing ─────────────────────────────────────────────────────────────────


def store(conn: sqlite3.Connection, complex_no: str, offers: dict[int, Offer]) -> int:
    """One row per size band, made of the same types as the prices on the screens. Returns how many there were."""
    types: dict[str, list[sqlite3.Row]] = {}
    for u in conn.execute("SELECT pyeong_type, area_band, mixed_area FROM unit_types WHERE complex_no = ?", (complex_no,)):
        types.setdefault(u["area_band"], []).append(u)
    stored = 0
    for band, units in types.items():
        own = [offers[u["pyeong_type"]] for u in [u for u in units if not u["mixed_area"]] or units if u["pyeong_type"] in offers]
        if not own:
            continue
        conn.execute(
            "INSERT OR REPLACE INTO richgo_offers (complex_no, area_band, date, asked_at, min_price, listing_count) VALUES (?, ?, ?, ?, ?, ?)",
            (complex_no, band, max(o.day for o in own), now_iso(), min(o.price for o in own), sum(o.count for o in own)),
        )
        stored += 1
    return stored


def refresh(
    region: str, db_path: Path | str | None = None, post: Post = _post, sleep: Callable[[float], None] = time.sleep
) -> int:
    """Ask for the complexes of a region, those asked longest ago first. Returns how many answered."""
    with db.session(db_path) as conn:
        if not on(conn):
            return 0
        asked = repo.get_setting(conn, ASKED, {})
        fresh = {r[0] for r in conn.execute("SELECT complex_no FROM richgo_offers WHERE date >= ?", (now_iso()[:10],))}
        todo = conn.execute("SELECT complex_no, richgo_id FROM complexes WHERE region = ? AND richgo_id != ''", (region,)).fetchall()
    todo = sorted((r for r in todo if r["complex_no"] not in fresh), key=lambda r: asked.get(r["complex_no"], ""))
    done = failed = 0
    for i, c in enumerate(todo):
        if i:
            sleep(PAUSE)
        try:
            offers = _ask(c["richgo_id"], post, sleep)
        except Refused as e:
            log.error("리치고가 거절해 완전히 멈춥니다: %s", e)
            with db.session(db_path) as conn:
                repo.set_setting(conn, REFUSED, {"permit": config.RICHGO_PERMIT, "at": now_iso(), "why": str(e)})
            break
        except Busy as e:
            log.warning("리치고가 바빠 이번에는 여기서 멈춥니다: %s", e)
            break
        except (httpx.HTTPError, Unusable) as e:
            log.warning("리치고 %s: %s: %s", c["complex_no"], type(e).__name__, e)
            failed += 1
            if failed >= MAX_FAILURES:
                break
            continue
        failed = 0
        done += 1
        with db.session(db_path) as conn:
            conn.execute("BEGIN IMMEDIATE")
            store(conn, c["complex_no"], offers)
            repo.set_setting(conn, ASKED, repo.get_setting(conn, ASKED, {}) | {c["complex_no"]: now_iso()})
    log.info("리치고 %s: %d곳 가운데 %d곳을 받았습니다", region, len(todo), done)
    return done
