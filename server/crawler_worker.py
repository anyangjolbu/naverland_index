"""Singapore crawler worker: collects Naver asking prices and pushes them to the US app.

Naver's real-estate hosts time out from Railway's US West IPs, but answer normally from Railway's
Southeast Asia (Singapore) region. This worker runs there (same repo, ``NAVERLAND_ROLE=crawler``),
does a full crawl every day at the scheduled KST hours, and posts batches to the main app's
``/api/ingest/offers`` (the same bridge the home-PC GUI uses). No volume is needed here.
"""

from __future__ import annotations

import json
import logging
import os
import random
import re
import threading
import time
from datetime import datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from zoneinfo import ZoneInfo

import httpx

from .naver_offers import NaverBlocked, NaverClient, NaverError, _seeds, collect, push_offers

log = logging.getLogger("naverland.worker")
KST = ZoneInfo("Asia/Seoul")
DEFAULT_BASE = "https://naverlandindex-production.up.railway.app"
_PROGRESS_RE = re.compile(r"^\[(\d+)/(\d+)\]")

_crawl_lock = threading.Lock()  # one crawl at a time, hot watch or full pass
_blocked_until = 0.0  # monotonic time before which no Naver request may be sent
BLOCK_COOLDOWN_SEC = float(os.environ.get("NAVERLAND_BLOCK_COOLDOWN_HOURS", "12")) * 3600


def _mark_blocked(why: str) -> None:
    global _blocked_until
    _blocked_until = max(_blocked_until, time.monotonic() + BLOCK_COOLDOWN_SEC)
    log.warning("Naver block detected (%s); pausing all crawling for %.1fh", why, BLOCK_COOLDOWN_SEC / 3600)


def _in_cooldown() -> bool:
    return time.monotonic() < _blocked_until


class _Health(BaseHTTPRequestHandler):
    def do_GET(self) -> None:  # noqa: N802
        body = b'{"ok":true,"role":"crawler"}'
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args) -> None:
        pass


def _serve_health() -> None:
    port = int(os.environ.get("PORT", "5959"))
    srv = ThreadingHTTPServer(("0.0.0.0", port), _Health)
    log.info("healthcheck listening on :%d", port)
    srv.serve_forever()


def next_run(now: datetime) -> datetime:
    hours = []
    for part in os.environ.get("NAVERLAND_CRAWL_HOURS", "9").split(","):
        part = part.strip()
        if part.isdigit() and 0 <= int(part) <= 23:
            hours.append(int(part))
    if not hours:
        hours = [9]
    for day_offset in (0, 1):
        for hour in sorted(set(hours)):
            cand = now.replace(hour=hour, minute=10, second=0, microsecond=0) + timedelta(days=day_offset)
            if cand > now:
                return cand
    return now + timedelta(hours=6)


def crawl_once() -> bool:
    """One polite Naver pass for every seed, pushing offers in batches.

    Returns True when Naver blocked/throttled us or failures piled up, so the caller should
    back off instead of returning at the next schedule.
    """
    if _in_cooldown():
        log.warning("Naver cooldown active; skipping full crawl")
        return False
    base = os.environ.get("NAVERLAND_INGEST_URL", DEFAULT_BASE).rstrip("/")
    token = os.environ.get("NAVERLAND_INGEST_TOKEN", "").strip()
    if not token:
        log.error("NAVERLAND_INGEST_TOKEN is not set; cannot push offers")
        return True
    seeds = _seeds()
    pushed = 0
    status: dict = {}

    def progress(msg: str) -> None:
        m = _PROGRESS_RE.match(msg)
        if m:
            if int(m.group(1)) % 10 == 0 or int(m.group(1)) == int(m.group(2)):
                log.info(msg)
        else:
            log.info(msg)

    def flush(rows: list[dict]) -> None:
        nonlocal pushed
        saved = push_offers(rows, base, token)
        pushed += saved
        log.info("pushed %d offers (total %d)", saved, pushed)

    with _crawl_lock:
        try:
            rows = collect(seeds, on_batch=flush, progress=progress, out_status=status)
        except Exception:
            log.exception("crawl pass failed; backing off")
            return True
    ok = [r for r in rows if "error" not in r]
    bad = len(rows) - len(ok)
    blocked = bool(status.get("blocked") or status.get("aborted"))
    if blocked:
        _mark_blocked(str(status.get("reason") or "blocked"))
    log.info(
        "crawl finished: processed=%d/%d, offers=%d, failed=%d, pushed=%d%s",
        status.get("processed", len(seeds)), len(seeds), len(ok), bad, pushed,
        f" — STOPPED ({status.get('reason')})" if blocked else "",
    )
    return blocked


# ── fast watchlist polling (꿀매물 quickly for 관심 단지) ───────────────────────


def hot_interval_seconds(watch_count: int) -> float:
    """Seconds between hot watch polls; scales with the watchlist size to cap request rate."""
    base_min = float(os.environ.get("NAVERLAND_HOT_MINUTES", "5"))
    if base_min <= 0:
        return 0.0
    minutes = base_min if watch_count <= 2 else base_min + (watch_count - 2) * base_min * 0.5
    return max(1.0, minutes) * 60.0


def watch_list(base: str) -> list[str]:
    """The app's 관심 단지 (settings alerts.watch), falling back to an env var."""
    fallback = [x.strip() for x in os.environ.get("NAVERLAND_HOT_COMPLEXES", "").split(",") if x.strip()]
    try:
        r = httpx.get(base + "/api/settings", timeout=10)
        r.raise_for_status()
        data = r.json()
        got = [str(x) for x in (data.get("alerts") or {}).get("watch") or []]
        return got or fallback
    except Exception as e:
        log.warning("could not read watchlist (%s); using env fallback", e)
        return fallback


def hot_once(base: str, token: str, watch: list[str]) -> int:
    """Poll the watched complexes (small list) quickly; returns pushed offers count."""
    if _in_cooldown() or not watch:
        return 0
    if not _crawl_lock.acquire(blocking=False):
        return 0  # a full sweep is running; don't double the request rate
    cli = NaverClient()
    rows: list[dict] = []
    streak = 0
    try:
        for no in watch:
            try:
                found = cli.offers(no, ("59", "84"))
            except NaverBlocked as e:
                _mark_blocked(f"hot watch {no}: {e}")
                break
            except NaverError as e:
                streak += 1
                log.warning("hot watch %s failed: %s (%d in a row)", no, e, streak)
                if streak >= 5:
                    _mark_blocked(f"hot watch {streak} failures: {e}")
                    break
                continue
            streak = 0
            for band, offer in found.items():
                rows.append(
                    {
                        "complex_no": no,
                        "name": no,
                        "band": band,
                        "min_price": offer.min_price,
                        "listing_count": offer.listing_count,
                        "observed_on": offer.observed_on,
                    }
                )
    finally:
        cli.close()
        _crawl_lock.release()
    if rows:
        try:
            saved = push_offers(rows, base, token)
            log.info("hot watch: %d complexes, %d offers pushed", len(watch), saved)
            return saved
        except Exception as e:
            log.warning("hot watch push failed: %s", e)
    return 0


def _hot_loop() -> None:
    while True:
        base = os.environ.get("NAVERLAND_INGEST_URL", DEFAULT_BASE).rstrip("/")
        token = os.environ.get("NAVERLAND_INGEST_TOKEN", "").strip()
        watch = watch_list(base)
        if float(os.environ.get("NAVERLAND_HOT_MINUTES", "5")) <= 0:
            return
        interval = hot_interval_seconds(len(watch)) or 60.0
        try:
            if watch and token:
                hot_once(base, token, watch)
        except Exception:
            log.exception("hot watch loop error")
        time.sleep(interval + random.uniform(0, 15))


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    threading.Thread(target=_serve_health, name="health", daemon=True).start()
    log.info(
        "crawler worker started (region=%s, hours=%s, pause=%.1fs)",
        os.environ.get("RAILWAY_REGION", "?"), os.environ.get("NAVERLAND_CRAWL_HOURS", "9"),
        float(os.environ.get("NAVERLAND_NAVER_PAUSE", "1.2")),
    )
    if float(os.environ.get("NAVERLAND_HOT_MINUTES", "5")) > 0:
        threading.Thread(target=_hot_loop, name="hot-watch", daemon=True).start()
        log.info("hot watch polling every %.1f min (base) for 관심 단지", float(os.environ.get("NAVERLAND_HOT_MINUTES", "5")))
    backoff = False
    if os.environ.get("NAVERLAND_CRAWL_NOW", "0").strip() == "1":
        backoff = crawl_once()
    while True:
        now = datetime.now(KST)
        nxt = next_run(now + timedelta(hours=24)) if backoff else next_run(now)
        log.info("next full crawl at %s KST%s", nxt.strftime("%Y-%m-%d %H:%M"), " (backoff)" if backoff else "")
        while True:
            remaining = (nxt - datetime.now(KST)).total_seconds()
            if remaining <= 0:
                break
            time.sleep(min(remaining, 300.0))
        if _in_cooldown():
            log.warning("Naver cooldown active; skipping scheduled full crawl")
            backoff = False
            continue
        backoff = crawl_once()


if __name__ == "__main__":
    main()
