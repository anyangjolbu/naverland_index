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
import re
import threading
import time
from datetime import datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from zoneinfo import ZoneInfo

from .naver_offers import _seeds, collect, push_offers

log = logging.getLogger("naverland.worker")
KST = ZoneInfo("Asia/Seoul")
DEFAULT_BASE = "https://naverlandindex-production.up.railway.app"
_PROGRESS_RE = re.compile(r"^\[(\d+)/(\d+)\]")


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

    try:
        rows = collect(seeds, on_batch=flush, progress=progress, out_status=status)
    except Exception:
        log.exception("crawl pass failed; backing off")
        return True
    ok = [r for r in rows if "error" not in r]
    bad = len(rows) - len(ok)
    blocked = bool(status.get("blocked") or status.get("aborted"))
    log.info(
        "crawl finished: processed=%d/%d, offers=%d, failed=%d, pushed=%d%s",
        status.get("processed", len(seeds)), len(seeds), len(ok), bad, pushed,
        f" — STOPPED ({status.get('reason')})" if blocked else "",
    )
    return blocked


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    threading.Thread(target=_serve_health, name="health", daemon=True).start()
    log.info(
        "crawler worker started (region=%s, hours=%s, pause=%.1fs)",
        os.environ.get("RAILWAY_REGION", "?"), os.environ.get("NAVERLAND_CRAWL_HOURS", "9"),
        float(os.environ.get("NAVERLAND_NAVER_PAUSE", "1.2")),
    )
    backoff = False
    if os.environ.get("NAVERLAND_CRAWL_NOW", "0").strip() == "1":
        backoff = crawl_once()
    while True:
        now = datetime.now(KST)
        nxt = next_run(now + timedelta(hours=24)) if backoff else next_run(now)
        log.info("next crawl at %s KST%s", nxt.strftime("%Y-%m-%d %H:%M"), " (backoff)" if backoff else "")
        while True:
            remaining = (nxt - datetime.now(KST)).total_seconds()
            if remaining <= 0:
                break
            time.sleep(min(remaining, 300.0))
        backoff = crawl_once()


if __name__ == "__main__":
    main()
