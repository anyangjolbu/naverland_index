"""FastAPI application: CONTRACT.md APIs + mobile dashboard + SSE + Railway ready."""

from __future__ import annotations

import asyncio
import hmac
import json
import logging
import mimetypes
import os
import re
import threading
from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.base import BaseHTTPMiddleware

from . import alerts, config, db, market, market_data, multiplayer, offers, queries, report_store, richgo_offers, seoul_deals, settings, weekly_report
from .alerts import AlertError
from .models import now_iso
from .scheduler import EventBus, MonitorScheduler
from .settings import SettingsError
from .sources.richgo import RichgoSource
from .tour_trace import LARGEST, TourTrace

log = logging.getLogger("naverland.api")
mimetypes.add_type("image/webp", ".webp")  # Python 3.11 does not know it, and nosniff keeps browsers from guessing

CSP_HEADER = (
    "default-src 'self'; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data:; "
    "font-src 'self' data:; "
    "connect-src 'self'{sockets}; "
    "frame-ancestors 'none'"
)
_HOST_RE = re.compile(r"(?:[a-z0-9.-]+|\[::1\])(?::\d{1,5})?")


def _csp(host_header: str) -> str:
    """Older iOS WebViews do not count wss: as 'self', so this host's own sockets are named, and no others."""
    host = host_header.strip().lower()
    return CSP_HEADER.replace("{sockets}", f" ws://{host} wss://{host}" if _HOST_RE.fullmatch(host) else "")


def _allowed_host(host_header: str) -> bool:
    host = host_header.split(":", 1)[0].strip().lower()
    if host_header.startswith("[::1]"):
        host = "[::1]"
    base_allowed = {"localhost", "127.0.0.1", "[::1]", "testserver"} | {h.lower() for h in config.ALLOWED_HOSTS}
    if host in base_allowed:
        return True
    if config.IS_RAILWAY or config.HOST == "0.0.0.0":
        if host.endswith(".railway.app") or host.endswith(".railway.internal"):
            return True
        if config.RAILWAY_PUBLIC_DOMAIN and host == config.RAILWAY_PUBLIC_DOMAIN.lower():
            return True
    return False


def _norm_netloc(netloc: str) -> str:
    n = netloc.strip().lower()
    if n.endswith(":443"):
        return n[:-4]
    if n.endswith(":80"):
        return n[:-3]
    return n


class SecurityMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):  # type: ignore[override]
        host_header = request.headers.get("host", "")
        if host_header and not _allowed_host(host_header):
            return JSONResponse({"detail": f"허용되지 않은 Host: {host_header}"}, status_code=403)

        if request.method in ("POST", "PUT", "DELETE", "PATCH"):
            ct = request.headers.get("content-type", "")
            if not ct.lower().startswith("application/json"):
                return JSONResponse({"detail": "Content-Type: application/json 이 필요합니다"}, status_code=415)
            origin = request.headers.get("origin")
            if origin:
                origin_host = _norm_netloc(urlparse(origin).netloc)
                if origin_host and host_header and origin_host != _norm_netloc(host_header):
                    return JSONResponse({"detail": "Origin 이 Host 와 일치하지 않습니다"}, status_code=403)

        response = await call_next(request)
        response.headers["Content-Security-Policy"] = _csp(host_header)
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response


class Packed(StaticFiles):
    """Static files, of which those ending in .br are sent as they lie: the browser unpacks them."""

    def file_response(self, full_path, *args, **kwargs):
        response = super().file_response(full_path, *args, **kwargs)
        if str(full_path).endswith(".br"):
            response.headers["Content-Encoding"] = "br"
        return response


def create_app(
    db_path: Path | str | None = None,
    source: RichgoSource | None = None,
    start_scheduler: bool = True,
    reports_dir: Path | str | None = None,
) -> FastAPI:
    db.init_db(db_path)
    bus = EventBus()
    sched = MonitorScheduler(db_path=db_path, source=source, bus=bus)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        if start_scheduler:
            sched.start()
        try:
            yield
        finally:
            sched.stop()

    app = FastAPI(title="GTA임장", lifespan=lifespan)
    app.add_middleware(SecurityMiddleware)
    app.state.scheduler = sched
    app.state.bus = bus

    # ── Health & Summary ────────────────────────────────────────────────────

    @app.get("/api/health")
    def api_health() -> dict[str, Any]:
        with db.session(db_path) as conn:
            res = queries.health(conn)
        res["bootstrap"] = sched.bootstrap_state()
        return res

    @app.get("/api/status")
    def api_status() -> dict[str, Any]:
        """Compatibility endpoint for Railway healthcheck & quick status check."""
        with db.session(db_path) as conn:
            h = queries.health(conn)
            s = queries.summary(conn, sched.sweep_state(), sched.next_check_at())
            statistics_at = market_data.asked_at(conn)
            deals_at, deals_error = seoul_deals.asked_at(conn), seoul_deals.trouble(conn)
            richgo = {"on": richgo_offers.on(conn), "refused": richgo_offers.refused(conn)}
        return {
            "ok": h["ok"],
            "scheduler_running": start_scheduler,
            "bootstrap": sched.bootstrap_state(),
            "last_sweep_at": h["last_sweep_at"],
            "last_error": h["last_error"],
            "statistics_at": statistics_at,
            "deals_at": deals_at,
            "deals_error": deals_error,
            "richgo": richgo,
            "next_check_at": s["next_check_at"],
            "index": s["index"],
            "today": s["today"],
        }

    @app.post("/api/ingest/offers")
    def api_ingest_offers(payload: dict[str, Any], request: Request) -> dict[str, Any]:
        """Accept lowest asking prices collected on the home PC (Naver blocks Railway's IP)."""
        if not config.INGEST_TOKEN:
            raise HTTPException(status_code=503, detail="수집 토큰(NAVERLAND_INGEST_TOKEN)이 설정되지 않았습니다")
        if not hmac.compare_digest(request.headers.get("x-ingest-token", ""), config.INGEST_TOKEN):
            raise HTTPException(status_code=401, detail="수집 토큰이 올바르지 않습니다")
        rows = payload.get("offers")
        if not isinstance(rows, list) or not rows or len(rows) > 5000:
            raise HTTPException(status_code=422, detail="offers 목록이 비었거나 너무 큽니다")
        today = now_iso()[:10]
        saved = 0
        rejected = 0
        with db.session(db_path) as conn:
            known = {r[0] for r in conn.execute("SELECT complex_no FROM complexes")}
            for row in rows:
                try:
                    if not isinstance(row, dict):
                        raise ValueError
                    no, band = str(row["complex_no"]), str(row["area_band"])
                    if no not in known or band not in config.AREA_BANDS:
                        raise ValueError
                    day = str(row.get("date") or today)
                    date.fromisoformat(day)
                    price, count = int(row["min_price"]), int(row["listing_count"])
                    if not (1_000 <= price <= 10_000_000 and 0 <= count <= 100_000):
                        raise ValueError
                except (KeyError, TypeError, ValueError):
                    rejected += 1
                    continue
                conn.execute(
                    """
                    INSERT INTO richgo_offers (complex_no, area_band, date, asked_at, min_price, listing_count)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT (complex_no, area_band, date) DO UPDATE SET
                        asked_at = excluded.asked_at, min_price = excluded.min_price, listing_count = excluded.listing_count
                    """,
                    (no, band, day, now_iso(), price, count),
                )
                saved += 1
        return {"saved": saved, "rejected": rejected}

    @app.get("/api/offers/freshness")
    def api_offers_freshness() -> dict[str, Any]:
        """How many complexes have fresh asking prices (for the desktop crawler dashboard)."""
        with db.session(db_path) as conn:
            return queries.offer_freshness(conn)

    @app.get("/api/debug/net")
    def api_debug_net(host: str = Query("fin.land.naver.com"), ip: str = Query(""),
                      path: str = Query("/front-api/v1/complex/pyeongGroups?complexNumber=111515")) -> dict[str, Any]:
        """Temporary network diagnosis: DNS -> TCP -> TLS -> HTTP stage timings from this container."""
        import socket
        import ssl
        import time as _time

        if not (host == "naver.com" or host.endswith(".naver.com")):
            raise HTTPException(status_code=400, detail="naver.com host only")
        out: dict[str, Any] = {"host": host, "path": path}
        try:
            infos = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
        except Exception as e:
            return {"error": f"DNS: {type(e).__name__}: {e}"}
        addrs = []
        for fam, _, _, _, sockaddr in infos:
            if sockaddr[0] not in addrs:
                addrs.append(sockaddr[0])
        out["resolved"] = addrs
        out["family"] = {a: ("ipv6" if ":" in a else "ipv4") for a in addrs}
        targets = [ip] if ip else addrs
        tests = []
        ctx = ssl.create_default_context()
        req = (
            f"GET {path} HTTP/1.1\r\nHost: {host}\r\nUser-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36\r\n"
            "Accept: application/json, text/plain, */*\r\nAccept-Language: ko-KR,ko;q=0.9\r\n"
            "Referer: https://fin.land.naver.com/\r\nConnection: close\r\n\r\n"
        ).encode()
        for target in targets:
            rec: dict[str, Any] = {"ip": target}
            t0 = _time.monotonic()
            try:
                raw = socket.create_connection((target, 443), timeout=5)
                rec["tcp_ms"] = int((_time.monotonic() - t0) * 1000)
                rec["local_ip"] = raw.getsockname()[0]
                raw.settimeout(5)
                t1 = _time.monotonic()
                tls = ctx.wrap_socket(raw, server_hostname=host)
                rec["tls_ms"] = int((_time.monotonic() - t1) * 1000)
                rec["tls_version"] = tls.version()
                rec["cipher"] = tls.cipher()[0] if tls.cipher() else None
                rec["alpn"] = tls.selected_alpn_protocol()
                t2 = _time.monotonic()
                tls.sendall(req)
                tls.settimeout(6)
                data = b""
                try:
                    while len(data) < 4096:
                        chunk = tls.recv(4096)
                        if not chunk:
                            break
                        data += chunk
                except socket.timeout:
                    rec["read_timeout"] = True
                rec["read_ms"] = int((_time.monotonic() - t2) * 1000)
                rec["bytes"] = len(data)
                rec["head"] = data[:240].decode("utf-8", "replace").replace("\r\n", " | ")
                tls.close()
            except Exception as e:
                rec["error"] = f"{type(e).__name__}: {e}"
                rec["ms"] = int((_time.monotonic() - t0) * 1000)
            tests.append(rec)
        out["tests"] = tests
        return out

    @app.get("/api/summary")
    def api_summary() -> dict[str, Any]:
        with db.session(db_path) as conn:
            return queries.summary(conn, sched.sweep_state(), sched.next_check_at())

    dashboard_turn = threading.Lock()  # worked out by several threads at once, each one takes many times longer

    @app.get("/api/mobile/dashboard")
    def api_mobile_dashboard(
        region: str = Query("seoul", pattern="^(seoul|gyeonggi|all)$"),
        area: str = Query("59", pattern="^(59|84)$"),
    ) -> dict[str, Any]:
        with dashboard_turn, db.session(db_path) as conn:
            return queries.mobile_dashboard(
                conn,
                sched.sweep_state(),
                sched.next_check_at(),
                sched.bootstrap_state(),
                region=region,
                area=area,
            )

    @app.get("/api/reports")
    def api_reports_list() -> dict[str, Any]:
        issues = report_store.list_issues(reports_dir)
        return {"issues": issues, "latest": issues[0]["issue_id"] if issues else None}

    @app.get("/api/reports/{issue_id}")
    def api_report_issue(issue_id: str) -> dict[str, Any]:
        if not report_store.is_valid_issue_id(issue_id):
            raise HTTPException(status_code=400, detail="올바른 리포트 호수 형식이 아닙니다 (YYYY-WXX)")
        doc = report_store.load_issue(issue_id, reports_dir)
        if doc is None:
            raise HTTPException(status_code=404, detail=f"발행된 리포트 {issue_id} 를 찾을 수 없습니다")
        return doc

    @app.get("/api/weekly-report")
    def api_weekly_report(
        issue: str | None = Query(None),
        live: bool = Query(False),
        refresh: bool = Query(False),
    ) -> dict[str, Any]:
        """Return frozen published weekly report by default; compute live only when requested or no archive exists."""
        if issue:
            doc = report_store.load_issue(issue, reports_dir)
            if doc is None:
                raise HTTPException(status_code=404, detail=f"발행된 리포트 {issue} 를 찾을 수 없습니다")
            return doc

        if not live and not refresh:
            frozen_latest = report_store.load_issue(None, reports_dir)
            if frozen_latest is not None:
                return frozen_latest

        if refresh:
            weekly_report.invalidate_cache()
        with db.session(db_path) as conn:
            return weekly_report.build_weekly_report(
                conn,
                sched.sweep_state(),
                sched.next_check_at(),
                sched.bootstrap_state(),
                db_key=str(db_path or config.DB_PATH),
                use_cache=not (refresh or live),
            )

    # ── Market & Complexes ──────────────────────────────────────────────────

    @app.get("/api/market")
    def api_market(
        region: str = Query("seoul", pattern="^(seoul|seoul100|gyeonggi|all)$"),
        area: str = Query("59", pattern="^(59|84)$"),
    ) -> dict[str, Any]:
        """The indicators for the question whether to buy now, each with its zone, and how past verdicts turned out."""
        with db.session(db_path) as conn:
            return market.report(conn, region, area)

    @app.get("/api/index")
    def api_index(range: str = Query("all", pattern="^(3m|6m|1y|all)$")) -> dict[str, Any]:
        with db.session(db_path) as conn:
            return queries.index_series(conn, range)

    @app.get("/api/districts")
    def api_districts() -> dict[str, Any]:
        with db.session(db_path) as conn:
            return queries.districts(conn)

    @app.get("/api/complexes")
    def api_complexes() -> dict[str, Any]:
        with db.session(db_path) as conn:
            return queries.complexes(conn)

    @app.get("/api/complexes/{complex_no}")
    def api_complex_detail(
        complex_no: str,
        area: str = Query("59", pattern="^(59|84)$"),
    ) -> dict[str, Any]:
        with db.session(db_path) as conn:
            data = queries.complex_detail(conn, complex_no, area_band=area)
        if data is None:
            raise HTTPException(status_code=404, detail=f"단지 {complex_no} 를 찾을 수 없습니다")
        return data

    # ── Events & Watch ──────────────────────────────────────────────────────

    @app.get("/api/events")
    def api_events(
        limit: int = Query(50, ge=1, le=200),
        before_id: int | None = Query(None),
        kind: str | None = Query(None),
        complex_no: str | None = Query(None),
        important: bool = Query(False),
    ) -> dict[str, Any]:
        with db.session(db_path) as conn:
            return queries.events(
                conn,
                limit=limit,
                before_id=before_id,
                kind=kind or None,
                complex_no=complex_no or None,
                important=important,
            )

    @app.post("/api/events/read")
    def api_events_read(payload: dict[str, Any]) -> dict[str, int]:
        up_to_id = payload.get("up_to_id")
        if not isinstance(up_to_id, int):
            raise HTTPException(status_code=422, detail="up_to_id 는 정수여야 합니다")
        with db.session(db_path) as conn:
            return queries.mark_read(conn, up_to_id)

    @app.post("/api/watch/{complex_no}")
    def api_toggle_watch(complex_no: str, payload: dict[str, Any] | None = None) -> dict[str, Any]:
        with db.session(db_path) as conn:
            cfg = settings.load(conn)
            watch = list(cfg["alerts"]["watch"])
            if complex_no in watch:
                watch.remove(complex_no)
                watched = False
            else:
                watch.append(complex_no)
                watched = True
            settings.save(conn, {"alerts": {"watch": watch}})
        return {"complex_no": complex_no, "watched": watched, "count": len(watch)}

    @app.put("/api/offers/{complex_no}")
    def api_note_offer(complex_no: str, payload: dict[str, Any]) -> dict[str, Any]:
        """Today's lowest asking price of a complex as somebody saw it. A second one on the same day replaces the first."""
        try:
            with db.session(db_path) as conn:
                return offers.note(conn, complex_no, payload)
        except offers.OfferError as e:
            raise HTTPException(status_code=e.status, detail=str(e)) from e

    @app.delete("/api/offers/{complex_no}")
    def api_forget_offer(complex_no: str, area: str = Query("59", pattern="^(59|84)$")) -> dict[str, Any]:
        with db.session(db_path) as conn:
            return {"removed": offers.forget_today(conn, complex_no, area)}

    # ── Settings, Alerts & Manual Sweep ─────────────────────────────────────

    @app.get("/api/settings")
    def api_get_settings() -> dict[str, Any]:
        with db.session(db_path) as conn:
            return settings.public(settings.load(conn))

    @app.put("/api/settings")
    def api_put_settings(payload: dict[str, Any]) -> dict[str, Any]:
        try:
            with db.session(db_path) as conn:
                saved = settings.save(conn, payload)
        except SettingsError as e:
            raise HTTPException(status_code=422, detail=str(e)) from e
        return settings.public(saved)

    @app.post("/api/alerts/test")
    def api_test_alert(payload: dict[str, Any]) -> dict[str, bool]:
        channel = payload.get("channel")
        if not isinstance(channel, str):
            raise HTTPException(status_code=400, detail="channel 이 필요합니다")
        try:
            alerts.send_test(channel, db_path)
        except AlertError as e:
            raise HTTPException(status_code=400, detail=str(e)) from e
        return {"ok": True}

    @app.post("/api/sweep", status_code=202)
    def api_sweep(payload: dict[str, Any] | None = None) -> dict[str, bool]:
        if not config.COLLECT:
            raise HTTPException(status_code=409, detail="리치고가 자동 수집을 허용하지 않아 수집을 멈췄습니다")
        if not sched.trigger_manual():
            raise HTTPException(status_code=409, detail="이미 수집 중입니다")
        return {"started": True}

    # ── 3D walk ─────────────────────────────────────────────────────────────

    multiplayer.mount(app, allowed_host=_allowed_host, norm_netloc=_norm_netloc, key_path=Path(db_path or config.DB_PATH).parent / "multi.key")

    traces = TourTrace(Path(db_path or config.DB_PATH).parent / "tour_trace.json")

    @app.get("/api/tour/trace")
    def api_tour_traces() -> dict[str, Any]:
        return {"reports": traces.read()}

    @app.post("/api/tour/trace", status_code=202)
    async def api_tour_trace(request: Request) -> dict[str, bool]:
        size = request.headers.get("content-length", "")
        if not size.isdigit() or int(size) > LARGEST:
            raise HTTPException(status_code=413, detail="너무 큽니다")
        if traces.busy():
            raise HTTPException(status_code=429, detail="잠시 뒤에 다시 보내 주세요")
        try:
            traces.add(json.loads(await request.body()))
        except ValueError as e:
            raise HTTPException(status_code=422, detail="보고를 읽을 수 없습니다") from e
        return {"ok": True}

    # ── SSE Stream ──────────────────────────────────────────────────────────

    @app.get("/api/stream")
    async def api_stream(request: Request):
        loop = asyncio.get_running_loop()
        q = bus.subscribe(loop)

        async def gen():
            try:
                yield f"event: sweep\ndata: {json.dumps(sched.sweep_state(), ensure_ascii=False)}\n\n"
                while True:
                    if await request.is_disconnected():
                        break
                    try:
                        name, data = await asyncio.wait_for(q.get(), timeout=20.0)
                        yield f"event: {name}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"
                    except asyncio.TimeoutError:
                        yield ": ping\n\n"
            finally:
                bus.unsubscribe(q)

        return StreamingResponse(
            gen(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        )

    # ── Static Assets & Frontend Routes ─────────────────────────────────────

    if (config.WEB_MOBILE_DIR / "assets").exists():
        app.mount("/mobile/assets", Packed(directory=config.WEB_MOBILE_DIR / "assets"), name="mobile-assets")
    if (config.WEB_DIR / "assets").exists():
        app.mount("/assets", StaticFiles(directory=config.WEB_DIR / "assets"), name="desktop-assets")

    @app.get("/", include_in_schema=False)
    def page_mobile():
        mobile_index = config.WEB_MOBILE_DIR / "index.html"
        if mobile_index.exists():
            return FileResponse(mobile_index)
        return FileResponse(config.WEB_DIR / "index.html")

    @app.get("/desktop", include_in_schema=False)
    def page_desktop():
        return FileResponse(config.WEB_DIR / "index.html")

    return app


def run_server() -> None:
    """Entrypoint for Railway container / direct uvicorn run."""
    import uvicorn

    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )
    for noisy in ("httpx", "httpcore", "apscheduler"):
        logging.getLogger(noisy).setLevel(logging.WARNING)

    host = os.environ.get("HOST", "0.0.0.0" if config.IS_RAILWAY else config.HOST)
    port = int(os.environ.get("PORT", str(config.PORT)))
    log.info("서울 59㎡ 최저매물 모니터 시작: http://%s:%d (railway=%s)", host, port, config.IS_RAILWAY)
    uvicorn.run(create_app(), host=host, port=port, access_log=False, ws_max_size=4096)


if __name__ == "__main__":
    run_server()
