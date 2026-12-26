"""The way out of Railway: hands the app's data to the new home on Cloudflare. Goes away when the move is done.

Whoever asks needs the key. Only its fingerprint stands here, from which the key cannot be found."""

from __future__ import annotations

import hashlib
import hmac
from datetime import date, datetime
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request, Response

from . import carry
from .models import KST

FINGERPRINT = "5d88bfbc874198e0dd9b3381d42a357bacd89c75c6196267c06d45c00c3e065f"
LAST_DAY = date(2027, 1, 15)


def _check(request: Request) -> None:
    given = hashlib.sha256(request.headers.get("x-move-key", "").encode()).hexdigest()
    if datetime.now(KST).date() > LAST_DAY or not hmac.compare_digest(given, FINGERPRINT):
        raise HTTPException(status_code=404, detail="Not Found")


def _numbers(path: str) -> dict[str, int]:
    try:
        rows = [line.split() for line in Path(path).read_text().splitlines()]
    except OSError:
        return {}
    return {r[0].rstrip(":"): int(r[1]) for r in rows if len(r) > 1 and r[1].isdigit()}


def mount(app: FastAPI, folder: Path) -> None:
    @app.get("/api/move/info", include_in_schema=False)
    def info(request: Request) -> dict[str, Any]:
        """What lies on the volume and what takes the memory, to know what has to be moved and what costs money."""
        _check(request)
        files = {p.relative_to(folder).as_posix(): p.stat().st_size for p in folder.rglob("*") if p.is_file()}
        group, own = _numbers("/sys/fs/cgroup/memory.stat"), _numbers("/proc/self/status")
        try:
            whole = int(Path("/sys/fs/cgroup/memory.current").read_text())
        except (OSError, ValueError):
            whole = None
        return {
            "files": len(files),
            "bytes": sum(files.values()),
            "largest": dict(sorted(files.items(), key=lambda f: -f[1])[:25]),
            "memory": {"container": whole, "programs": group.get("anon"), "files": group.get("file"), "server_kb": own.get("VmRSS")},
        }

    @app.get("/api/move/state", include_in_schema=False)
    def state(request: Request) -> Response:
        _check(request)
        return Response(carry.pack(folder), media_type="application/gzip")
