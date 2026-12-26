"""Invite-only WebSocket multiplayer hub for 3D Seoul tour (Phase 1).

Features:
- Invite-link-only rooms created via POST /api/multi/room (no public lobby listing).
- Room tokens are signed, so an invite link still opens its room after a redeploy.
- Strict Host/Origin validation on WebSocket handshake (CSWSH defense).
- Strict frame size, rate limit, schema, type, and Seoul coordinate range validation.
- Spatial grid AOI (320m enter / 360m leave hysteresis) with per-client peer cap
  so whole-Seoul streaming only exchanges nearby players and KakaoTalk WebViews stay light.
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import logging
import math
import os
import re
import secrets
import time
from collections import deque
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable
from urllib.parse import urlparse

from fastapi import FastAPI, HTTPException, Request, WebSocket, WebSocketDisconnect

log = logging.getLogger("naverland.multi")

ROOM_RE = re.compile(r"^[A-Za-z0-9_-]{8,32}$")
CID_RE = re.compile(r"^[A-Za-z0-9_-]{8,32}$")
_CONTROL_RE = re.compile(r"[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069<>\"'&]")
_SPACE_RE = re.compile(r"\s+")

MAX_ROOM_PLAYERS = max(2, min(32, int(os.environ.get("NAVERLAND_MP_MAX_ROOM", "16"))))
MAX_ROOMS = 200
EMPTY_ROOM_TTL = 1800.0  # an empty room leaves memory after 30 minutes; its link can open it again
INVITE_HOURS = 7 * 24  # how long an invite link works
ROOM_CREATE_WINDOW = 60.0
ROOM_CREATE_LIMIT = 20

MAX_MSG_BYTES = 512
MAX_BAD_FRAMES = 8
RATE_PER_SEC = 20.0
RATE_BURST = 30.0
MAX_RATE_STRIKES = 40

PING_INTERVAL = 20.0
SILENT_TIMEOUT = 45.0

AOI_ENTER = 320.0
AOI_LEAVE = 360.0
CELL_SIZE = 200.0

# Covers all 1,020 Seoul tiles in tiles.json (x: -20400..17200, y: -9200..22000) with margin
X_RANGE = (-30_000.0, 30_000.0)
Y_RANGE = (-20_000.0, 30_000.0)
H_RANGE = (-60.0, 1_200.0)
SPEED_RANGE = (0.0, 85.0)
YAW_ABS_MAX = 100.0
CAR_RANGE = (-1, 11)
LOOK_RANGE = (0, 15)
CAP_RANGE = (1, MAX_ROOM_PLAYERS)
NAME_MAX_LEN = 14

ALLOWED_ACTIONS = frozenset({
    "idle",
    "walk",
    "run",
    "jump",
    "board",
    "drive",
    "aim",
    "hit",
    "drone",
    "home",
})

CLOSE_BAD_FRAME = 4400
CLOSE_FORBIDDEN = 4403
CLOSE_NOT_FOUND = 4404
CLOSE_ROOM_FULL = 4409
CLOSE_RATE_LIMIT = 4429


# ── Validation helpers ──────────────────────────────────────────────────────


def sanitize_name(raw: Any, fallback: str = "임장러") -> str:
    if not isinstance(raw, str):
        return fallback
    cleaned = _CONTROL_RE.sub("", raw)
    cleaned = _SPACE_RE.sub(" ", cleaned).strip()
    if not cleaned:
        return fallback
    return cleaned[:NAME_MAX_LEN]


def _finite_float(val: Any, lo: float, hi: float, digits: int = 2) -> float | None:
    if isinstance(val, bool) or not isinstance(val, (int, float)):
        return None
    f = float(val)
    if not math.isfinite(f) or f < lo or f > hi:
        return None
    return round(f, digits)


def _bounded_int(val: Any, lo: int, hi: int) -> int | None:
    if isinstance(val, bool) or not isinstance(val, int):
        return None
    if val < lo or val > hi:
        return None
    return val


def validate_hello(msg: dict[str, Any], default_name: str, default_look: int) -> dict[str, Any] | None:
    raw_name = msg.get("name", default_name)
    if raw_name is not None and not isinstance(raw_name, str):
        return None
    name = sanitize_name(raw_name, fallback=default_name)

    raw_look = msg.get("look", default_look)
    look = _bounded_int(raw_look, LOOK_RANGE[0], LOOK_RANGE[1])
    if look is None:
        return None

    raw_cap = msg.get("cap", MAX_ROOM_PLAYERS)
    cap = _bounded_int(raw_cap, CAP_RANGE[0], CAP_RANGE[1])
    if cap is None:
        return None

    return {"name": name, "look": look, "cap": cap}


def validate_update(msg: dict[str, Any]) -> dict[str, Any] | None:
    x = _finite_float(msg.get("x"), X_RANGE[0], X_RANGE[1], 2)
    y = _finite_float(msg.get("y"), Y_RANGE[0], Y_RANGE[1], 2)
    h = _finite_float(msg.get("h"), H_RANGE[0], H_RANGE[1], 2)
    f_raw = _finite_float(msg.get("f"), -YAW_ABS_MAX, YAW_ABS_MAX, 4)
    v = _finite_float(msg.get("v", 0.0), SPEED_RANGE[0], SPEED_RANGE[1], 2)
    a = msg.get("a", "idle")
    c = _bounded_int(msg.get("c", -1), CAR_RANGE[0], CAR_RANGE[1])

    if x is None or y is None or h is None or f_raw is None or v is None or c is None:
        return None
    if not isinstance(a, str) or a not in ALLOWED_ACTIONS:
        return None

    f = round(math.atan2(math.sin(f_raw), math.cos(f_raw)), 3)
    return {"x": x, "y": y, "h": h, "f": f, "v": v, "a": a, "c": c}


def _cell_of(x: float, y: float) -> tuple[int, int]:
    return (math.floor(x / CELL_SIZE), math.floor(y / CELL_SIZE))


# ── Signed room tokens ──────────────────────────────────────────────────────


def load_key(path: Path | None) -> bytes:
    """The signing key, kept next to the database so that invite links outlive a restart."""
    if path is None:
        return secrets.token_bytes(32)
    try:
        key = path.read_bytes()
        if len(key) == 32:
            return key
    except OSError:
        pass
    key = secrets.token_bytes(32)
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(key)
        os.chmod(path, 0o600)
    except OSError:
        log.warning("multiplayer key could not be saved; invite links end with this process")
    return key


def _sign(key: bytes, body: bytes) -> bytes:
    return hmac.new(key, body, hashlib.sha256).digest()[:9]


def make_token(key: bytes, wall: float) -> str:
    """28 characters: 9 random bytes, 3 bytes of the hour it was made, 9 bytes of signature."""
    body = secrets.token_bytes(9) + int(wall // 3600).to_bytes(3, "big")
    return base64.urlsafe_b64encode(body + _sign(key, body)).decode("ascii")


def token_ok(key: bytes, token: str, wall: float) -> bool:
    if len(token) != 28:
        return False
    try:
        raw = base64.urlsafe_b64decode(token)
    except ValueError:
        return False
    if len(raw) != 21 or not hmac.compare_digest(_sign(key, raw[:12]), raw[12:]):
        return False
    age = int(wall // 3600) - int.from_bytes(raw[9:12], "big")
    return -1 <= age <= INVITE_HOURS


# ── Room & Peer State ───────────────────────────────────────────────────────


@dataclass
class Peer:
    id: str
    ws: WebSocket
    name: str
    look: int
    cap: int = MAX_ROOM_PLAYERS
    cid: str | None = None
    has_pos: bool = False
    x: float = 0.0
    y: float = 0.0
    h: float = 0.0
    f: float = 0.0
    v: float = 0.0
    a: str = "idle"
    c: int = -1
    cell: tuple[int, int] | None = None
    visible: set[str] = field(default_factory=set)
    observers: set[str] = field(default_factory=set)
    last_seen: float = field(default_factory=time.monotonic)
    tokens: float = RATE_BURST
    last_tok: float = field(default_factory=time.monotonic)
    bad_frames: int = 0
    rate_strikes: int = 0
    send_lock: asyncio.Lock = field(default_factory=asyncio.Lock)

    def join_payload(self) -> dict[str, Any]:
        return {
            "t": "join",
            "id": self.id,
            "name": self.name,
            "look": self.look,
            "x": self.x,
            "y": self.y,
            "h": self.h,
            "f": self.f,
            "v": self.v,
            "a": self.a,
            "c": self.c,
        }

    def state_payload(self) -> dict[str, Any]:
        return {
            "t": "u",
            "id": self.id,
            "x": self.x,
            "y": self.y,
            "h": self.h,
            "f": self.f,
            "v": self.v,
            "a": self.a,
            "c": self.c,
        }

    def meta_payload(self) -> dict[str, Any]:
        return {"t": "meta", "id": self.id, "name": self.name, "look": self.look}

    def consume_rate(self, now: float) -> bool:
        elapsed = max(0.0, now - self.last_tok)
        self.last_tok = now
        self.tokens = min(RATE_BURST, self.tokens + elapsed * RATE_PER_SEC)
        if self.tokens < 1.0:
            self.rate_strikes += 1
            return False
        self.tokens -= 1.0
        return True

    async def send(self, text: str) -> bool:
        try:
            async with self.send_lock:
                await asyncio.wait_for(self.ws.send_text(text), timeout=2.0)
            return True
        except Exception:
            return False


class Room:
    def __init__(self, room_id: str, now: float, max_players: int = MAX_ROOM_PLAYERS) -> None:
        self.id = room_id
        self.max_players = max_players
        self.created_at = now
        self.empty_since: float | None = now
        self.peers: dict[str, Peer] = {}
        self.grid: dict[tuple[int, int], set[str]] = {}

    def _set_cell(self, peer: Peer, new_cell: tuple[int, int] | None) -> None:
        if peer.cell == new_cell:
            return
        if peer.cell is not None:
            bucket = self.grid.get(peer.cell)
            if bucket is not None:
                bucket.discard(peer.id)
                if not bucket:
                    del self.grid[peer.cell]
        peer.cell = new_cell
        if new_cell is not None:
            self.grid.setdefault(new_cell, set()).add(peer.id)

    def _nearby_candidates(self, cell: tuple[int, int]) -> set[str]:
        cx, cy = cell
        out: set[str] = set()
        for dx in range(-2, 3):
            for dy in range(-2, 3):
                bucket = self.grid.get((cx + dx, cy + dy))
                if bucket:
                    out.update(bucket)
        return out

    def evict_cid(self, cid: str, now: float) -> tuple[list[WebSocket], list[tuple[Peer, str]]]:
        """Remove any stale half-open socket belonging to the same reconnecting tab."""
        stale = [p for p in self.peers.values() if p.cid == cid]
        sockets: list[WebSocket] = []
        deliveries: list[tuple[Peer, str]] = []
        for old in stale:
            sockets.append(old.ws)
            deliveries.extend(self.remove_peer(old.id, now))
        return sockets, deliveries

    def add_peer(self, peer: Peer) -> bool:
        if len(self.peers) >= self.max_players:
            return False
        self.peers[peer.id] = peer
        self.empty_since = None
        return True

    def remove_peer(self, peer_id: str, now: float) -> list[tuple[Peer, str]]:
        peer = self.peers.pop(peer_id, None)
        if peer is None:
            return []
        self._set_cell(peer, None)
        deliveries: list[tuple[Peer, str]] = []
        gone_msg = json.dumps({"t": "gone", "id": peer.id}, separators=(",", ":"))
        for oid in list(peer.observers):
            other = self.peers.get(oid)
            if other is not None:
                other.visible.discard(peer.id)
                deliveries.append((other, gone_msg))
        for oid in list(peer.visible):
            other = self.peers.get(oid)
            if other is not None:
                other.observers.discard(peer.id)
        peer.visible.clear()
        peer.observers.clear()
        if not self.peers:
            self.empty_since = now
        else:
            count_msg = json.dumps({"t": "count", "n": len(self.peers)}, separators=(",", ":"))
            for other in self.peers.values():
                deliveries.append((other, count_msg))
        return deliveries

    def broadcast_count(self, exclude_id: str | None = None) -> list[tuple[Peer, str]]:
        msg = json.dumps({"t": "count", "n": len(self.peers)}, separators=(",", ":"))
        return [(p, msg) for pid, p in self.peers.items() if pid != exclude_id]

    def update_meta(self, peer: Peer) -> list[tuple[Peer, str]]:
        msg = json.dumps(peer.meta_payload(), ensure_ascii=False, separators=(",", ":"))
        out: list[tuple[Peer, str]] = []
        for oid in list(peer.observers):
            other = self.peers.get(oid)
            if other is not None:
                out.append((other, msg))
        return out

    def update_state(self, peer: Peer, state: dict[str, Any]) -> list[tuple[Peer, str]]:
        peer.x = state["x"]
        peer.y = state["y"]
        peer.h = state["h"]
        peer.f = state["f"]
        peer.v = state["v"]
        peer.a = state["a"]
        peer.c = state["c"]
        peer.has_pos = True

        cell = _cell_of(peer.x, peer.y)
        self._set_cell(peer, cell)

        candidates = self._nearby_candidates(cell)
        candidates.discard(peer.id)

        deliveries: list[tuple[Peer, str]] = []

        # 1) Recompute who `peer` sees (with enter/leave hysteresis + closest-cap)
        scored: list[tuple[float, str]] = []
        for oid in candidates | peer.visible:
            other = self.peers.get(oid)
            if other is None or not other.has_pos:
                continue
            dist = math.hypot(other.x - peer.x, other.y - peer.y)
            limit = AOI_LEAVE if oid in peer.visible else AOI_ENTER
            if dist <= limit:
                scored.append((dist, oid))
        scored.sort(key=lambda item: item[0])
        want_visible = {oid for _, oid in scored[: peer.cap]}

        for oid in peer.visible - want_visible:
            other = self.peers.get(oid)
            if other is not None:
                other.observers.discard(peer.id)
            deliveries.append((peer, json.dumps({"t": "gone", "id": oid}, separators=(",", ":"))))

        for oid in want_visible - peer.visible:
            other = self.peers.get(oid)
            if other is not None:
                other.observers.add(peer.id)
                deliveries.append((peer, json.dumps(other.join_payload(), ensure_ascii=False, separators=(",", ":"))))

        peer.visible = want_visible

        # 2) Update everyone who observes (or should start/stop observing) `peer`
        peer_join_txt: str | None = None
        peer_state_txt: str | None = None
        peer_gone_txt: str | None = None

        for oid in candidates | set(peer.observers):
            other = self.peers.get(oid)
            if other is None or not other.has_pos:
                continue
            dist = math.hypot(other.x - peer.x, other.y - peer.y)
            seeing = peer.id in other.visible
            if seeing:
                if dist > AOI_LEAVE:
                    other.visible.discard(peer.id)
                    peer.observers.discard(oid)
                    if peer_gone_txt is None:
                        peer_gone_txt = json.dumps({"t": "gone", "id": peer.id}, separators=(",", ":"))
                    deliveries.append((other, peer_gone_txt))
                else:
                    if peer_state_txt is None:
                        peer_state_txt = json.dumps(peer.state_payload(), separators=(",", ":"))
                    deliveries.append((other, peer_state_txt))
            elif dist <= AOI_ENTER:
                if len(other.visible) < other.cap:
                    other.visible.add(peer.id)
                    peer.observers.add(oid)
                    if peer_join_txt is None:
                        peer_join_txt = json.dumps(peer.join_payload(), ensure_ascii=False, separators=(",", ":"))
                    deliveries.append((other, peer_join_txt))
                else:
                    # Replace the farthest peer in other.visible if `peer` is closer
                    farthest_id: str | None = None
                    farthest_dist = dist
                    for vid in other.visible:
                        vp = self.peers.get(vid)
                        if vp is None:
                            continue
                        vd = math.hypot(vp.x - other.x, vp.y - other.y)
                        if vd > farthest_dist:
                            farthest_dist = vd
                            farthest_id = vid
                    if farthest_id is not None:
                        other.visible.discard(farthest_id)
                        vp = self.peers.get(farthest_id)
                        if vp is not None:
                            vp.observers.discard(oid)
                        deliveries.append((other, json.dumps({"t": "gone", "id": farthest_id}, separators=(",", ":"))))
                        other.visible.add(peer.id)
                        peer.observers.add(oid)
                        if peer_join_txt is None:
                            peer_join_txt = json.dumps(peer.join_payload(), ensure_ascii=False, separators=(",", ":"))
                        deliveries.append((other, peer_join_txt))

        return deliveries


class RoomHub:
    """In-memory hub for invite-only rooms inside the single uvicorn process."""

    def __init__(self, max_players: int = MAX_ROOM_PLAYERS, max_rooms: int = MAX_ROOMS, key: bytes | None = None) -> None:
        self.key = key or secrets.token_bytes(32)
        self.max_players = max_players
        self.max_rooms = max_rooms
        self.rooms: dict[str, Room] = {}
        self._create_hits: dict[str, deque[float]] = {}

    def prune(self, now: float | None = None) -> int:
        now = time.monotonic() if now is None else now
        expired = [
            rid
            for rid, room in self.rooms.items()
            if not room.peers and room.empty_since is not None and now - room.empty_since >= EMPTY_ROOM_TTL
        ]
        for rid in expired:
            del self.rooms[rid]
        return len(expired)

    def create_room(self, client_ip: str = "local", now: float | None = None) -> Room:
        now = time.monotonic() if now is None else now
        self.prune(now)

        hits = self._create_hits.setdefault(client_ip, deque())
        while hits and now - hits[0] > ROOM_CREATE_WINDOW:
            hits.popleft()
        if len(hits) >= ROOM_CREATE_LIMIT:
            raise HTTPException(status_code=429, detail="방 생성 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.")

        room = self._open(make_token(self.key, time.time()), now)
        if room is None:
            raise HTTPException(status_code=503, detail="현재 열린 방이 가득 찼습니다. 잠시 후 다시 시도해 주세요.")
        hits.append(now)
        return room

    def _open(self, token: str, now: float) -> Room | None:
        """Hold a room in memory. The oldest empty one makes way when there are too many."""
        if len(self.rooms) >= self.max_rooms:
            empties = [r for r in self.rooms.values() if not r.peers and r.empty_since is not None]
            if not empties:
                return None
            del self.rooms[min(empties, key=lambda r: r.empty_since or 0.0).id]
        room = self.rooms[token] = Room(token, now, max_players=self.max_players)
        return room

    def get_room(self, room_id: str, now: float | None = None) -> Room | None:
        if not ROOM_RE.fullmatch(room_id):
            return None
        now = time.monotonic() if now is None else now
        self.prune(now)
        room = self.rooms.get(room_id)
        if room is None and token_ok(self.key, room_id, time.time()):
            room = self._open(room_id, now)  # a redeploy or a quiet half hour dropped it, but the link is ours
        return room


# ── FastAPI mounting ────────────────────────────────────────────────────────


async def _deliver(items: list[tuple[Peer, str]]) -> None:
    if not items:
        return
    if len(items) == 1:
        await items[0][0].send(items[0][1])
        return
    grouped: dict[str, tuple[Peer, list[str]]] = {}
    for peer, text in items:
        entry = grouped.get(peer.id)
        if entry is None:
            grouped[peer.id] = (peer, [text])
        else:
            entry[1].append(text)

    async def flush(peer: Peer, texts: list[str]) -> None:
        for text in texts:
            if not await peer.send(text):
                break

    if len(grouped) == 1:
        peer, texts = next(iter(grouped.values()))
        await flush(peer, texts)
        return
    await asyncio.gather(*(flush(peer, texts) for peer, texts in grouped.values()), return_exceptions=True)


def _check_ws_security(
    ws: WebSocket,
    allowed_host: Callable[[str], bool],
    norm_netloc: Callable[[str], str],
) -> bool:
    host = ws.headers.get("host", "")
    if host and not allowed_host(host):
        return False
    origin = ws.headers.get("origin")
    if origin:
        origin_host = norm_netloc(urlparse(origin).netloc)
        if not origin_host or (host and origin_host != norm_netloc(host)):
            return False
    return True


def mount(
    app: FastAPI,
    *,
    allowed_host: Callable[[str], bool],
    norm_netloc: Callable[[str], str],
    hub: RoomHub | None = None,
    key_path: Path | None = None,
) -> RoomHub:
    """Attach invite-only room creation and WebSocket relay routes to FastAPI app."""
    room_hub = hub or RoomHub(key=load_key(key_path))
    app.state.multi_hub = room_hub

    @app.post("/api/multi/room")
    async def api_multi_create_room(request: Request, payload: dict[str, Any] | None = None) -> dict[str, Any]:
        ip = request.client.host if request.client else "unknown"
        room = room_hub.create_room(client_ip=ip)
        return {
            "room": room.id,
            "max_players": room.max_players,
            "aoi_radius": int(AOI_ENTER),
        }

    @app.websocket("/ws/tour/{room_id}")
    async def ws_tour_room(ws: WebSocket, room_id: str) -> None:
        if not _check_ws_security(ws, allowed_host, norm_netloc):
            await ws.close(code=CLOSE_FORBIDDEN, reason="forbidden origin or host")
            return

        room = room_hub.get_room(room_id)
        if room is None:
            await ws.accept()
            await ws.close(code=CLOSE_NOT_FOUND, reason="room not found")
            return

        raw_cid = ws.query_params.get("cid", "")
        cid = raw_cid if CID_RE.fullmatch(raw_cid) else None
        if cid is not None:
            stale_sockets, stale_deliveries = room.evict_cid(cid, time.monotonic())
            if stale_deliveries:
                await _deliver(stale_deliveries)
            for old_ws in stale_sockets:
                try:
                    await old_ws.close(code=1000, reason="replaced by reconnect")
                except Exception:
                    pass

        if len(room.peers) >= room.max_players:
            await ws.accept()
            await ws.close(code=CLOSE_ROOM_FULL, reason="room full")
            return

        await ws.accept()

        peer_id = secrets.token_urlsafe(6)
        while peer_id in room.peers:
            peer_id = secrets.token_urlsafe(6)
        default_look = secrets.randbelow(LOOK_RANGE[1] + 1)
        default_name = f"임장러{secrets.randbelow(90) + 10}"
        peer = Peer(id=peer_id, ws=ws, name=default_name, look=default_look, cap=room.max_players, cid=cid)

        if not room.add_peer(peer):
            await ws.close(code=CLOSE_ROOM_FULL, reason="room full")
            return

        welcome = json.dumps(
            {
                "t": "welcome",
                "id": peer.id,
                "room": room.id,
                "name": peer.name,
                "look": peer.look,
                "count": len(room.peers),
                "aoi": int(AOI_ENTER),
                "max": room.max_players,
            },
            ensure_ascii=False,
            separators=(",", ":"),
        )
        await peer.send(welcome)
        await _deliver(room.broadcast_count(exclude_id=peer.id))

        async def pinger() -> None:
            ping_txt = '{"t":"ping"}'
            while True:
                await asyncio.sleep(PING_INTERVAL)
                if time.monotonic() - peer.last_seen > SILENT_TIMEOUT:
                    await ws.close(code=1001, reason="idle timeout")
                    return
                ok = await peer.send(ping_txt)
                if not ok:
                    return

        ping_task = asyncio.create_task(pinger())
        try:
            while True:
                raw = await ws.receive_text()
                now = time.monotonic()
                peer.last_seen = now

                if len(raw.encode("utf-8")) > MAX_MSG_BYTES:
                    peer.bad_frames += 1
                    if peer.bad_frames >= MAX_BAD_FRAMES:
                        await ws.close(code=CLOSE_BAD_FRAME, reason="message too large")
                        break
                    continue

                if not peer.consume_rate(now):
                    if peer.rate_strikes >= MAX_RATE_STRIKES:
                        await ws.close(code=CLOSE_RATE_LIMIT, reason="rate limit exceeded")
                        break
                    continue

                try:
                    msg = json.loads(raw)
                except ValueError:
                    peer.bad_frames += 1
                    if peer.bad_frames >= MAX_BAD_FRAMES:
                        await ws.close(code=CLOSE_BAD_FRAME, reason="invalid json")
                        break
                    continue

                if not isinstance(msg, dict):
                    peer.bad_frames += 1
                    if peer.bad_frames >= MAX_BAD_FRAMES:
                        await ws.close(code=CLOSE_BAD_FRAME, reason="invalid frame")
                        break
                    continue

                kind = msg.get("t")
                if kind == "u":
                    state = validate_update(msg)
                    if state is None:
                        peer.bad_frames += 1
                        if peer.bad_frames >= MAX_BAD_FRAMES:
                            await ws.close(code=CLOSE_BAD_FRAME, reason="invalid state")
                            break
                        continue
                    deliveries = room.update_state(peer, state)
                    await _deliver(deliveries)

                elif kind == "hello":
                    parsed = validate_hello(msg, peer.name, peer.look)
                    if parsed is None:
                        peer.bad_frames += 1
                        if peer.bad_frames >= MAX_BAD_FRAMES:
                            await ws.close(code=CLOSE_BAD_FRAME, reason="invalid hello")
                            break
                        continue
                    changed = parsed["name"] != peer.name or parsed["look"] != peer.look
                    peer.name = parsed["name"]
                    peer.look = parsed["look"]
                    peer.cap = min(parsed["cap"], room.max_players)
                    if changed and peer.has_pos:
                        await _deliver(room.update_meta(peer))

                elif kind == "name":
                    raw_name = msg.get("name")
                    if not isinstance(raw_name, str):
                        peer.bad_frames += 1
                        continue
                    new_name = sanitize_name(raw_name, fallback=peer.name)
                    if new_name != peer.name:
                        peer.name = new_name
                        if peer.has_pos:
                            await _deliver(room.update_meta(peer))

                elif kind == "pong":
                    continue

                else:
                    peer.bad_frames += 1
                    if peer.bad_frames >= MAX_BAD_FRAMES:
                        await ws.close(code=CLOSE_BAD_FRAME, reason="unknown type")
                        break

        except WebSocketDisconnect:
            pass
        except Exception:
            log.debug("multiplayer socket closed for peer=%s room=%s", peer.id, room.id, exc_info=True)
        finally:
            ping_task.cancel()
            try:
                await ping_task
            except asyncio.CancelledError:
                pass
            except Exception:
                pass
            cleanup = room.remove_peer(peer.id, time.monotonic())
            await _deliver(cleanup)

    return room_hub
