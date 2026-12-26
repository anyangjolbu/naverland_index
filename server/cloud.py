"""Runs the app on Cloudflare: ``python -m server.cloud`` is what the container there starts.

The container is switched off when nobody is there, and its disk is empty after every start. ``cloudflare/worker.js``
stands in front of it, keeps the app's data and is the only one who can reach this server. It hands the data over before
the first request, asks every few seconds whether something has changed, and takes the new data back. The addresses for
that begin with /_home/ and are never passed on from outside.
"""

from __future__ import annotations

import asyncio
import logging
import os
import secrets
import sqlite3
from collections.abc import Callable
from pathlib import Path
from typing import Any

from starlette.requests import Request
from starlette.responses import JSONResponse, Response

from . import carry, config

log = logging.getLogger("naverland.cloud")


class Keeper:
    """An ASGI app around the real one, which is only made once its data is there."""

    def __init__(self, folder: Path | None = None, make: Callable[[Path], Any] | None = None) -> None:
        self.folder = Path(folder or config.DATA_DIR)
        self.make = make or _app
        self.app: Any = None
        self.inside: Any = None  # the running lifespan of the real app
        self.watch: sqlite3.Connection | None = None
        self.start = secrets.token_hex(4)
        self.sockets = 0
        self.turn = asyncio.Lock()

    # ── what the data looks like ────────────────────────────────────────────

    def version(self) -> str:
        """Another one after every change of the data. SQLite counts what the other connections have written."""
        assert self.watch is not None
        beside = [str(p.stat().st_mtime_ns) if (p := self.folder / name).exists() else "" for name in carry.BESIDE]
        return "-".join([self.start, str(self.watch.execute("PRAGMA data_version").fetchone()[0]), *beside])

    def busy(self) -> bool:
        return bool(self.app and self.app.state.scheduler.at_work())

    # ── the addresses for the Worker ────────────────────────────────────────

    async def own(self, request: Request) -> Response:
        path, method = request.url.path, request.method
        if path == "/_home/status" and method == "GET":
            ready = self.app is not None
            return JSONResponse({"ready": ready, "version": self.version() if ready else None, "busy": self.busy(), "sockets": self.sockets})
        if path == "/_home/state" and method == "PUT":
            packed = await request.body()
            async with self.turn:
                if self.app is not None:
                    return JSONResponse({"detail": "already running"}, status_code=409)
                try:
                    return JSONResponse({"version": await self.open(packed)})
                except carry.CarryError as e:
                    log.error("%s", e)
                    return JSONResponse({"detail": str(e)}, status_code=422)
        if path == "/_home/state" and method == "GET" and self.app is not None:
            version = self.version()  # read first: what changes from here on belongs to the next one
            packed = await asyncio.to_thread(carry.pack, self.folder)
            return Response(packed, media_type="application/gzip", headers={"x-home-version": version})
        return JSONResponse({"detail": "Not Found"}, status_code=404)

    async def open(self, packed: bytes) -> str:
        """Lay out the data (none: a new home) and start the app on it. Returns the version of the data as it came."""
        self.folder.mkdir(parents=True, exist_ok=True)
        if packed:
            log.info("자료를 풀었습니다: %s", ", ".join(await asyncio.to_thread(carry.unpack, self.folder, packed)))
        self.watch = sqlite3.connect(self.folder / carry.DATABASE, timeout=10, check_same_thread=False)
        version = self.version()
        app = await asyncio.to_thread(self.make, self.folder / carry.DATABASE)
        inside = app.router.lifespan_context(app)
        await inside.__aenter__()
        self.app, self.inside = app, inside
        return version

    async def close(self) -> None:
        if self.inside is not None:
            await self.inside.__aexit__(None, None, None)
            self.inside = None

    # ── ASGI ────────────────────────────────────────────────────────────────

    async def __call__(self, scope: dict[str, Any], receive: Any, send: Any) -> None:
        kind = scope["type"]
        if kind == "lifespan":
            await self._lifespan(receive, send)
        elif kind == "http" and scope["path"].startswith("/_home/"):
            await (await self.own(Request(scope, receive)))(scope, receive, send)
        elif self.app is None:
            if kind == "http":
                await JSONResponse({"detail": "아직 준비 중입니다"}, status_code=503)(scope, receive, send)
            else:
                await send({"type": "websocket.close", "code": 1013})
        elif kind == "websocket":
            self.sockets += 1
            try:
                await self.app(self._from(scope), receive, send)
            finally:
                self.sockets -= 1
        else:
            before = self.version()

            async def marked(message: dict[str, Any]) -> None:
                # An answer worked out from data that changed meanwhile must not be kept as the answer to either
                if message["type"] == "http.response.start" and not self.busy() and self.version() == before:
                    message = {**message, "headers": [*message.get("headers", []), (b"x-home-version", before.encode())]}
                await send(message)

            await self.app(self._from(scope), receive, marked)

    def _from(self, scope: dict[str, Any]) -> dict[str, Any]:
        """The visitor's own address instead of the Worker's. Only hosts that Cloudflare leads here ever arrive."""
        headers = dict(scope["headers"])
        host = headers.get(b"host", b"").decode("latin-1").split(":", 1)[0].lower()
        if host and host not in config.ALLOWED_HOSTS:
            config.ALLOWED_HOSTS.append(host)
        visitor = headers.get(b"cf-connecting-ip", b"").decode("latin-1")
        return {**scope, "client": (visitor, 0)} if visitor else scope

    async def _lifespan(self, receive: Any, send: Any) -> None:
        while True:
            message = await receive()
            if message["type"] == "lifespan.startup":
                await send({"type": "lifespan.startup.complete"})
            elif message["type"] == "lifespan.shutdown":
                await self.close()
                await send({"type": "lifespan.shutdown.complete"})
                return


def _app(db_path: Path) -> Any:
    from .main import create_app

    return create_app(db_path)


def main() -> None:
    import uvicorn

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    for noisy in ("httpx", "httpcore", "apscheduler"):
        logging.getLogger(noisy).setLevel(logging.WARNING)
    from . import main as _  # noqa: F401  the slow imports now, while the Worker still fetches the data

    port = int(os.environ.get("PORT", "8080"))
    uvicorn.run(Keeper(), host="0.0.0.0", port=port, access_log=False, ws_max_size=4096, timeout_graceful_shutdown=3)


if __name__ == "__main__":
    main()
