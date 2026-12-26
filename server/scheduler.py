"""Background scheduler, non-blocking startup bootstrap, and SSE broadcaster."""

from __future__ import annotations

import asyncio
import logging
import re
import threading
from collections.abc import Callable
from datetime import datetime, timedelta
from functools import wraps
from pathlib import Path
from typing import Any

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger

from . import alerts, collector, config, db, gongsi, importer, index_calc, market, market_data, queries, repo, richgo_offers, seoul_deals
from .models import KST, Event, now_iso
from .sources.richgo import RichgoSource, SourceError

log = logging.getLogger("naverland.scheduler")

STALE_FULL = timedelta(hours=3)
PROGRESS_RE = re.compile(r"^\[(\d+)/(\d+)\]\s*(.+)$")


def _work(job: Callable[..., None]) -> Callable[..., None]:
    """Counts the job as work while it runs: a server that sleeps when nobody is there must not go to sleep over it."""

    @wraps(job)
    def counted(self: "MonitorScheduler", *args: Any) -> None:
        with self._count:
            self._working += 1
        try:
            job(self, *args)
        finally:
            with self._count:
                self._working -= 1

    return counted


class EventBus:
    """Thread-safe fan-out from background worker threads to async SSE clients."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._subs: list[tuple[asyncio.AbstractEventLoop, asyncio.Queue[tuple[str, Any]]]] = []

    def subscribe(self, loop: asyncio.AbstractEventLoop) -> asyncio.Queue[tuple[str, Any]]:
        q: asyncio.Queue[tuple[str, Any]] = asyncio.Queue(maxsize=64)
        with self._lock:
            self._subs.append((loop, q))
        return q

    def unsubscribe(self, q: asyncio.Queue[tuple[str, Any]]) -> None:
        with self._lock:
            self._subs = [(lp, sub) for lp, sub in self._subs if sub is not q]

    def publish(self, event_name: str, payload: Any) -> None:
        with self._lock:
            targets = list(self._subs)
        for loop, q in targets:
            if loop.is_closed():
                continue
            loop.call_soon_threadsafe(self._try_put, q, (event_name, payload))

    @staticmethod
    def _try_put(q: asyncio.Queue[tuple[str, Any]], item: tuple[str, Any]) -> None:
        try:
            q.put_nowait(item)
        except asyncio.QueueFull:
            try:
                q.get_nowait()
                q.put_nowait(item)
            except asyncio.QueueEmpty:
                pass


class MonitorScheduler:
    """Owns background bootstrap + periodic canary/full sweeps. Only one run at a time."""

    def __init__(
        self,
        db_path: Path | str | None = None,
        source: RichgoSource | None = None,
        bus: EventBus | None = None,
    ) -> None:
        self.db_path = db_path
        self._external_source = source
        self.bus = bus or EventBus()
        self._lock = threading.Lock()
        self._count = threading.Lock()
        self._working = 0
        self._scheduler = BackgroundScheduler(timezone=KST)
        self._started = False
        self._running_mode: str | None = None
        self._started_at: str | None = None
        self._bootstrap: dict[str, Any] = {"running": False, "done": 0, "total": 100, "message": None}

    def start(self) -> None:
        if self._started:
            return
        self._started = True
        db.init_db(self.db_path)

        # Schedule canary (08:00~23:40 every 20 min) & full sweeps (13:40, 18:10, 23:10 KST)
        if config.COLLECT:
            self._scheduler.add_job(
                self._scheduled_sweep,
                CronTrigger(hour="8-23", minute="0,20,40", timezone=KST),
                args=["canary"],
                id="canary_sweep",
                replace_existing=True,
                max_instances=1,
                coalesce=True,
            )
        for hh, mm in ((13, 40), (18, 10), (23, 10)) if config.COLLECT else ():
            self._scheduler.add_job(
                self._scheduled_sweep,
                CronTrigger(hour=hh, minute=mm, timezone=KST),
                args=["full"],
                id=f"full_sweep_{hh:02d}{mm:02d}",
                replace_existing=True,
                max_instances=1,
                coalesce=True,
            )
        for region, times in config.RICHGO_RUNS.items() if config.RICHGO_PERMIT else ():
            for hh, mm in times:
                self._scheduler.add_job(
                    self._ask_richgo,
                    CronTrigger(hour=hh, minute=mm, timezone=KST),
                    args=[region],
                    id=f"richgo_sweep_{region}_{hh:02d}{mm:02d}",
                    replace_existing=True,
                    max_instances=1,
                    coalesce=True,
                )
        # Each published statistic is asked for once a day at most, the later runs only make up for a missed one
        self._scheduler.add_job(
            self._update_statistics,
            CronTrigger(hour="9-23", minute=50, timezone=KST),
            id="statistics",
            replace_existing=True,
            max_instances=1,
            coalesce=True,
        )
        self._scheduler.start()
        if config.COLLECT:
            log.info("스케줄러 시작 (카나리 08~23시 매 20분 · 전체 13:40 / 18:10 / 23:10 KST)")
        else:
            log.info("스케줄러 시작 (호가 수집은 멈춤. 리치고 무료 창구: %s)", config.RICHGO_PERMIT or "허락 전이라 끔")

        # Non-blocking startup preparation so healthcheck passes immediately on Railway
        threading.Thread(target=self._startup_prepare, name="startup-prepare", daemon=True).start()

    def stop(self) -> None:
        if self._started:
            self._scheduler.shutdown(wait=False)
            self._started = False

    def next_check_at(self) -> str | None:
        if not self._started:
            return None
        times = [j.next_run_time for j in self._scheduler.get_jobs() if "sweep" in j.id and j.next_run_time]
        if not times:
            return None
        return min(times).astimezone(KST).isoformat(timespec="seconds")

    def at_work(self) -> bool:
        return self._working > 0

    def bootstrap_state(self) -> dict[str, Any]:
        return dict(self._bootstrap)

    def sweep_state(self) -> dict[str, Any]:
        with db.session(self.db_path) as conn:
            free = richgo_offers.on(conn)
            last = {**queries.last_sweep(conn), "paused": not (config.COLLECT or free), "manual": config.COLLECT}
        if self._running_mode is not None:
            return {**last, "running": True, "mode": self._running_mode, "started_at": self._started_at}
        return last

    def trigger_manual(self) -> bool:
        if not config.COLLECT or not self._lock.acquire(blocking=False):
            return False
        self._running_mode = "manual"
        self._started_at = now_iso()
        threading.Thread(target=self._run_locked, args=("manual",), name="manual-sweep", daemon=True).start()
        return True

    def _scheduled_sweep(self, mode: str) -> None:
        if not self._lock.acquire(blocking=False):
            log.info("이미 수집 중이라 예약 %s 건너뜀", mode)
            return
        self._running_mode = mode
        self._started_at = now_iso()
        self._run_locked(mode)

    def _get_source(self) -> tuple[RichgoSource, bool]:
        if self._external_source is not None:
            return self._external_source, False
        return RichgoSource(), True

    def _on_bootstrap_progress(self, msg: str) -> None:
        log.info("bootstrap: %s", msg)
        m = PROGRESS_RE.match(msg)
        if m:
            self._bootstrap["done"] = int(m.group(1))
            self._bootstrap["total"] = int(m.group(2))
            self._bootstrap["message"] = m.group(3)
            if self._bootstrap["done"] % 5 == 0 or self._bootstrap["done"] == self._bootstrap["total"]:
                self.bus.publish("sweep", self.sweep_state())
        else:
            self._bootstrap["message"] = msg

    @_work
    def _startup_prepare(self) -> None:
        if not self._lock.acquire(blocking=False):
            return
        self._running_mode = "bootstrap"
        self._started_at = now_iso()
        try:
            # 1. Import historical v1 index & per-complex 8-month daily lowest asking prices
            with db.session(self.db_path) as conn:
                v1_db = config.DATA_DIR / "index.db"
                has_index = conn.execute("SELECT 1 FROM index_daily LIMIT 1").fetchone() is not None
                if not has_index:
                    imported = 0
                    for backup in sorted(config.DATA_DIR.glob("railway_backup_*"))[-1:]:
                        imported = importer.import_v1(conn, backup)
                    if not imported and v1_db.exists():
                        imported = importer.import_v1_sqlite(conn, v1_db)
                    if imported:
                        log.info("v1 과거 지수 %d일치 자동 이관 완료", imported)

                has_hist = conn.execute("SELECT 1 FROM historical_daily_offers LIMIT 1").fetchone() is not None
                if not has_hist and v1_db.exists():
                    daily_rows = importer.import_v1_daily_offers(conn, v1_db)
                    if daily_rows:
                        log.info("v1 과거 단지별 일별 최저가 %d행 자동 백필 완료", daily_rows)

                # Check if bootstrap (including 84㎡ + extra pools) is needed
                seeds_count = len(collector._seeds())
                total_cx = conn.execute("SELECT COUNT(*) FROM complexes").fetchone()[0]
                synced_84 = len(repo.get_setting(conn, collector.BANDS_SYNCED, []))
                unloaded_ut = conn.execute("SELECT COUNT(*) FROM unit_types WHERE chart_at IS NULL").fetchone()[0]
                needs_boot = total_cx < max(90, seeds_count - 5) or synced_84 < total_cx or unloaded_ut > 0

            if config.COLLECT:
                self._catch_up(needs_boot, seeds_count)
        except Exception:
            log.exception("시작 준비 중 오류")
        finally:
            self._bootstrap["running"] = False
            self._running_mode = None
            self._started_at = None
            self._lock.release()
            self.bus.publish("sweep", self.sweep_state())
        self._prepare_market()
        self._update_statistics()  # whatever came out while the server was off

    def _catch_up(self, needs_boot: bool, seeds_count: int) -> None:
        """What the source has to answer at the start: complexes not loaded yet, coordinates, a missed full sweep."""
        source, owned = self._get_source()
        try:
            if needs_boot:
                self._bootstrap = {"running": True, "done": 0, "total": seeds_count, "message": "초기 데이터 수집 시작"}
                self.bus.publish("sweep", self.sweep_state())
                try:
                    collector.bootstrap(
                        source,
                        self.db_path,
                        progress=self._on_bootstrap_progress,
                        include_84=True,
                    )
                except SourceError as e:
                    log.warning("초기 적재 일부 미완료 (다음 실행 시 이어서 진행): %s", e)
                finally:
                    with db.session(self.db_path) as conn:
                        index_calc.rebuild(conn)
                    self._bootstrap["running"] = False

            # Backfill missing lat/lng coordinates for complexes loaded before coord support
            self._backfill_coords(source)

            # Catch-up full sweep if last full sweep is older than 3 hours
            with db.session(self.db_path) as conn:
                last_full = queries.last_full_at(conn)
                has_units = conn.execute("SELECT 1 FROM unit_types WHERE chart_at IS NOT NULL LIMIT 1").fetchone() is not None
            stale = True
            if last_full:
                stale = (datetime.now(KST) - datetime.fromisoformat(last_full)) > STALE_FULL
            if has_units and stale and not needs_boot:
                self._running_mode = "full"
                self._started_at = now_iso()
                self._execute_sweep(source, "full")
        finally:
            if owned:
                source.close()

    def _backfill_coords(self, source: RichgoSource) -> None:
        with db.session(self.db_path) as conn:
            missing = conn.execute(
                "SELECT complex_no, richgo_id FROM complexes WHERE (lat IS NULL OR lng IS NULL) AND richgo_id != ''"
            ).fetchall()
        if not missing:
            return
        log.info("단지 좌표 보강: %d개", len(missing))
        for r in missing:
            try:
                info = source.complex_info(r["richgo_id"])
            except SourceError:
                break
            if info and info.lat is not None and info.lng is not None:
                with db.session(self.db_path) as conn:
                    conn.execute(
                        "UPDATE complexes SET lat = ?, lng = ?, dong = COALESCE(?, dong) WHERE complex_no = ?",
                        (info.lat, info.lng, info.dong, r["complex_no"]),
                    )

    @_work
    def _run_locked(self, mode: str) -> None:
        source, owned = self._get_source()
        try:
            self.bus.publish("sweep", self.sweep_state())
            self._execute_sweep(source, mode)
        except Exception:
            log.exception("수집 중 예외 (%s)", mode)
        finally:
            if owned:
                source.close()
            self._running_mode = None
            self._started_at = None
            self._lock.release()
            self.bus.publish("sweep", self.sweep_state())
        if mode != "canary":
            self._prepare_market()

    @_work
    def _update_statistics(self) -> None:
        try:
            market_data.refresh(self.db_path)
        except Exception:
            log.exception("통계 갱신 중 오류")
        try:
            self._announce(seoul_deals.refresh(self.db_path))
        except Exception:
            log.exception("실거래 갱신 중 오류")
        self._prepare_market()
        try:
            gongsi.refresh(self.db_path)  # last: once a year it reads a large file for a minute or more
        except Exception:
            log.exception("공시가격 갱신 중 오류")

    @_work
    def _ask_richgo(self, region: str) -> None:
        try:
            if richgo_offers.refresh(region, self.db_path):
                self.bus.publish("sweep", self.sweep_state())  # open pages load the new prices
        except Exception:
            log.exception("리치고 무료 창구 확인 중 오류")

    def _prepare_market(self) -> None:
        try:
            market.prepare(self.db_path)
        except Exception:
            log.exception("지수 탭 미리 계산 중 오류")

    def _execute_sweep(self, source: RichgoSource, mode: str) -> None:
        result = collector.sweep(source, mode, self.db_path)
        if result.changed or result.events:
            with db.session(self.db_path) as conn:
                index_calc.rebuild(conn)
            self._announce(result.events)

    def _announce(self, events: list[Event]) -> None:
        if not events:
            return
        with db.session(self.db_path) as conn:
            payloads = queries.events_by_id(conn, [e.id for e in events if e.id is not None])
        self.bus.publish("events", payloads)
        alerts.dispatch(events, self.db_path)
