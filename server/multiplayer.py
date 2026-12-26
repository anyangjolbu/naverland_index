"""Invite-only WebSocket multiplayer hub for 3D Seoul tour (Phase 1 + 2A).

Features:
- Invite-link-only rooms created via POST /api/multi/room (no public lobby listing).
- Room tokens are signed, so an invite link still opens its room after a redeploy.
- Strict Host/Origin validation on WebSocket handshake (CSWSH defense).
- Strict frame size, rate limit, schema, type, and Seoul coordinate range validation.
- Spatial grid AOI (320m enter / 360m leave hysteresis) with per-client peer cap
  so whole-Seoul streaming only exchanges nearby players and KakaoTalk WebViews stay light.
- Per-recipient 0.1s batched flushing with latest-only state coalescing so slow clients
  drop stale positions and never stall healthy peers.
- Server-authoritative single-owner vehicle passenger seat (co-riding & safe auto-dismount).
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
import unicodedata
from collections import deque
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable
from urllib.parse import urlparse

from fastapi import FastAPI, HTTPException, Request, WebSocket, WebSocketDisconnect

log = logging.getLogger("naverland.multi")

ROOM_RE = re.compile(r"^[A-Za-z0-9_-]{8,32}$")
CID_RE = re.compile(r"^[A-Za-z0-9_-]{8,32}$")
CHAMBER_RE = re.compile(r"^[A-Za-z0-9_:.,-]{1,40}$")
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

FLUSH_INTERVAL = 0.1  # per-recipient batch flush period (10 Hz)
SLOW_SEND_TIMEOUT = 5.0  # only applies inside that slow peer's own writer task
MAX_PENDING_EVENTS = 64
MAX_PENDING_CHAT = 24  # cap queued chat events so control events always have headroom
IN_FLIGHT_MAX = 6  # max unacked batches (0.6 s) before coalescing for a lagging reader; 2 would thin out every line over 100 ms
IN_FLIGHT_GRACE = 0.75  # max hold (s) before sending a fresh snapshot even without ack

# The language pages and server speak, same number as PROTOCOL in tour-multi.js. Raise both only when an open page
# would misread the new server: every page in a room then reloads. Deploys alone (several a day) must not do that.
PROTOCOL = 3

CHAT_MAX_LEN = 60
CHAT_LIMIT_COUNT = 5
CHAT_LIMIT_WINDOW = 5.0

PING_INTERVAL = 20.0
SILENT_TIMEOUT = 45.0

AOI_ENTER = 320.0
AOI_LEAVE = 360.0
CELL_SIZE = 200.0

RIDE_BOARD_DIST = 12.0  # max distance (m) to board a friend's car
RIDE_MAX_SPEED = 12.0  # max car speed (m/s, ~43 km/h) to allow boarding

PARK_TTL = 600.0  # parked shared cars expire after 10 minutes
PARK_NEAR_RADIUS = AOI_LEAVE  # or when nobody in the room is nearby (360 m)
PARK_CLAIM_DIST = 12.0  # max distance (m) to claim a shared parked car
PARK_MIN_H = -7.5  # do not keep cars sunk in the Han River

# Covers all 1,020 Seoul tiles in tiles.json (x: -20400..17200, y: -9200..22000) with margin
X_RANGE = (-30_000.0, 30_000.0)
Y_RANGE = (-20_000.0, 30_000.0)
H_RANGE = (-60.0, 1_200.0)
SPEED_RANGE = (0.0, 85.0)
YAW_ABS_MAX = 100.0
SLOPE_RANGE = (-0.8, 0.8)
STEER_RANGE = (-0.6, 0.6)
CLOCK_MAX = 2**31 - 1  # the sender's own clock in ms, only handed on
CAR_RANGE = (-1, 63)  # CARS in tour-car.js: 12 own kinds, then the brand cars of tour-brands.js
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
    "ride",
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


def sanitize_chat(raw: Any) -> str:
    """Clean a room chat line: strip newlines, control & bidi chars, preserve quotes/&, <, ZWJ (U+200D), max 60 chars."""
    if not isinstance(raw, str):
        return ""
    out: list[str] = []
    for ch in raw:
        if ch == "\u200d":
            out.append(ch)
            continue
        if ch in "\r\n\t\u2028\u2029":
            if out and out[-1] != " ":
                out.append(" ")
            continue
        if unicodedata.category(ch) in ("Cc", "Cf", "Cs", "Co"):  # not Cn: emoji newer than this Python count as unassigned
            continue
        out.append(ch)
    text = "".join(out).strip()
    if len(text) > CHAT_MAX_LEN:
        text = text[:CHAT_MAX_LEN].rstrip("\u200d").strip()
    if not text.replace("\u200d", "").strip():
        return ""
    return text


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
    cl = _finite_float(msg.get("cl", 0.0), 0.0, 0.9999, 3)
    no = _finite_float(msg.get("no", 0.0), SLOPE_RANGE[0], SLOPE_RANGE[1], 3)
    ti = _finite_float(msg.get("ti", 0.0), SLOPE_RANGE[0], SLOPE_RANGE[1], 3)
    st = _finite_float(msg.get("st", 0.0), STEER_RANGE[0], STEER_RANGE[1], 2)
    br = _bounded_int(msg.get("br", 0), 0, 1)
    rv = _bounded_int(msg.get("rv", 0), 0, 1)
    ts = _bounded_int(msg.get("ts", 0), 0, CLOCK_MAX)
    raw_rm = msg.get("rm", "")
    if raw_rm is None:
        raw_rm = ""
    if not isinstance(raw_rm, str) or (raw_rm != "" and not CHAMBER_RE.fullmatch(raw_rm)):
        return None

    if (
        x is None
        or y is None
        or h is None
        or f_raw is None
        or v is None
        or c is None
        or cl is None
        or no is None
        or ti is None
        or st is None
        or br is None
        or rv is None
        or ts is None
    ):
        return None
    if not isinstance(a, str) or a not in ALLOWED_ACTIONS:
        return None

    f = round(math.atan2(math.sin(f_raw), math.cos(f_raw)), 3)
    return {
        "x": x,
        "y": y,
        "h": h,
        "f": f,
        "v": v,
        "a": a,
        "c": c,
        "cl": cl,
        "no": no,
        "ti": ti,
        "st": st,
        "br": br,
        "rv": rv,
        "ts": ts,
        "rm": raw_rm,
    }


def validate_park(msg: dict[str, Any]) -> dict[str, Any] | None:
    x = _finite_float(msg.get("x"), X_RANGE[0], X_RANGE[1], 2)
    y = _finite_float(msg.get("y"), Y_RANGE[0], Y_RANGE[1], 2)
    h = _finite_float(msg.get("h"), H_RANGE[0], H_RANGE[1], 2)
    f_raw = _finite_float(msg.get("f"), -YAW_ABS_MAX, YAW_ABS_MAX, 4)
    c = _bounded_int(msg.get("c"), 0, CAR_RANGE[1])
    cl = _finite_float(msg.get("cl", 0.0), 0.0, 0.9999, 3)
    no = _finite_float(msg.get("no", 0.0), SLOPE_RANGE[0], SLOPE_RANGE[1], 3)
    ti = _finite_float(msg.get("ti", 0.0), SLOPE_RANGE[0], SLOPE_RANGE[1], 3)
    if (
        x is None
        or y is None
        or h is None
        or f_raw is None
        or c is None
        or cl is None
        or no is None
        or ti is None
        or h < PARK_MIN_H
    ):
        return None
    f = round(math.atan2(math.sin(f_raw), math.cos(f_raw)), 3)
    return {"x": x, "y": y, "h": h, "f": f, "c": c, "cl": cl, "no": no, "ti": ti}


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
    cl: float = 0.0
    no: float = 0.0
    ti: float = 0.0
    st: float = 0.0
    br: int = 0
    rv: int = 0
    ts: int = 0
    rm: str = ""
    passenger_id: str | None = None
    riding_driver_id: str | None = None
    cell: tuple[int, int] | None = None
    visible: set[str] = field(default_factory=set)
    observers: set[str] = field(default_factory=set)
    last_seen: float = field(default_factory=time.monotonic)
    tokens: float = RATE_BURST
    last_tok: float = field(default_factory=time.monotonic)
    chat_times: deque[float] = field(default_factory=deque)
    who: str = ""  # same for one page over reconnects (id is not), so a friend stays muted
    bad_frames: int = 0
    rate_strikes: int = 0
    alive: bool = True
    pending_u: dict[str, dict[str, Any]] = field(default_factory=dict)
    pending_e: list[dict[str, Any]] = field(default_factory=list)
    urgent_ev: asyncio.Event = field(default_factory=asyncio.Event)
    send_lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    sent_seq: int = 0
    acked_seq: int = 0
    uses_ack: bool = False
    last_flush: float = field(default_factory=time.monotonic)

    def _car_fields(self) -> dict[str, Any]:
        if self.c < 0:
            return {}
        out: dict[str, Any] = {"cl": self.cl}
        if self.no:
            out["no"] = self.no
        if self.ti:
            out["ti"] = self.ti
        if self.st:
            out["st"] = self.st
        if self.br:
            out["br"] = self.br
        if self.rv:
            out["rv"] = self.rv
        if self.passenger_id is not None:
            out["ps"] = 1
        return out

    def join_payload(self) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "t": "join",
            "id": self.id,
            "name": self.name,
            "who": self.who or self.id,
            "look": self.look,
            "x": self.x,
            "y": self.y,
            "h": self.h,
            "f": self.f,
            "v": self.v,
            "a": self.a,
            "c": self.c,
        }
        if self.ts:
            payload["ts"] = self.ts
        if self.rm:
            payload["rm"] = self.rm
        if self.riding_driver_id is not None:
            payload["rd"] = self.riding_driver_id
        payload.update(self._car_fields())
        return payload

    def state_entry(self) -> dict[str, Any]:
        """Compact per-peer state entry placed inside batched 'b' frames."""
        entry: dict[str, Any] = {
            "id": self.id,
            "x": self.x,
            "y": self.y,
            "h": self.h,
            "f": self.f,
            "v": self.v,
            "a": self.a,
            "c": self.c,
        }
        if self.ts:
            entry["ts"] = self.ts
        if self.rm:
            entry["rm"] = self.rm
        if self.riding_driver_id is not None:
            entry["rd"] = self.riding_driver_id
        entry.update(self._car_fields())
        return entry

    def meta_payload(self) -> dict[str, Any]:
        return {"t": "meta", "id": self.id, "name": self.name, "look": self.look}

    def enqueue_u(self, sender_id: str, entry: dict[str, Any]) -> None:
        """Overwrite pending update for sender_id so lagging recipients only get latest state."""
        if not self.alive:
            return
        self.pending_u[sender_id] = entry

    def enqueue_event(self, ev: dict[str, Any], urgent: bool = False) -> None:
        if not self.alive:
            return
        t = ev.get("t")
        if t == "count":
            for i in range(len(self.pending_e) - 1, -1, -1):
                if self.pending_e[i].get("t") == "count":
                    self.pending_e[i] = ev
                    if urgent:
                        self.urgent_ev.set()
                    return
        elif t == "gone":
            gid = ev.get("id")
            if isinstance(gid, str):
                self.pending_u.pop(gid, None)
        elif t == "join":
            jid = ev.get("id")
            if isinstance(jid, str):
                self.pending_u.pop(jid, None)
        elif t == "chat" and ev.get("ok") is False:
            for item in self.pending_e:
                if item.get("t") == "chat" and item.get("ok") is False:
                    return
        elif t == "chat":
            # Chat must never displace join/gone/ride or disconnect a peer when pending_e fills
            chat_idxs = [
                i for i, item in enumerate(self.pending_e)
                if item.get("t") == "chat" and item.get("ok") is not False
            ]
            if len(chat_idxs) >= MAX_PENDING_CHAT:
                del self.pending_e[chat_idxs[0]]
            elif len(self.pending_e) >= MAX_PENDING_EVENTS:
                if chat_idxs:
                    del self.pending_e[chat_idxs[0]]
                else:
                    return
        if len(self.pending_e) >= MAX_PENDING_EVENTS:
            evicted = False
            for i, item in enumerate(self.pending_e):
                if item.get("t") == "chat":
                    del self.pending_e[i]
                    evicted = True
                    break
            if not evicted:
                self.alive = False
                self.urgent_ev.set()
                return
        self.pending_e.append(ev)
        if urgent:
            self.urgent_ev.set()

    def drain_batch(self, now: float | None = None) -> str | None:
        if not self.pending_e and not self.pending_u:
            return None
        # Backpressure guard: if an ack-capable client has >= IN_FLIGHT_MAX unread batches
        # queued in TCP/browser buffers, hold pure position updates and keep coalescing latest state
        if (
            self.uses_ack
            and not self.pending_e
            and self.sent_seq - self.acked_seq >= IN_FLIGHT_MAX
            and (time.monotonic() if now is None else now) - self.last_flush < IN_FLIGHT_GRACE
        ):
            return None
        events = self.pending_e
        updates = self.pending_u
        self.pending_e = []
        self.pending_u = {}

        # Fold fresher position updates into any pending join for the same peer in this tick
        if events and updates:
            for ev in events:
                if ev.get("t") == "join":
                    jid = ev.get("id")
                    if isinstance(jid, str) and jid in updates:
                        latest = updates.pop(jid)
                        ev.update(latest)
                        ev["t"] = "join"

        self.sent_seq += 1
        self.last_flush = time.monotonic() if now is None else now
        batch: dict[str, Any] = {"t": "b", "s": self.sent_seq}
        if events:
            batch["e"] = events
        if updates:
            batch["u"] = list(updates.values())
        return json.dumps(batch, ensure_ascii=False, separators=(",", ":"))

    def frames(self, now: float | None = None) -> list[str]:
        """What to send now. A page opened before batches existed never sends `k` and gets one message at a time."""
        raw = self.drain_batch(now)
        if raw is None:
            return []
        if self.uses_ack:
            return [raw]
        batch = json.loads(raw)
        singles = [*batch.get("e", []), *({"t": "u", **u} for u in batch.get("u", []))]
        return [json.dumps(m, ensure_ascii=False, separators=(",", ":")) for m in singles]

    def note_ack(self, raw_k: Any) -> None:
        k = _bounded_int(raw_k, 0, 10_000_000)
        if k is not None and k <= self.sent_seq:
            self.uses_ack = True
            if k > self.acked_seq:
                self.acked_seq = k

    def consume_rate(self, now: float) -> bool:
        elapsed = max(0.0, now - self.last_tok)
        self.last_tok = now
        self.tokens = min(RATE_BURST, self.tokens + elapsed * RATE_PER_SEC)
        if self.tokens < 1.0:
            self.rate_strikes += 1
            return False
        self.tokens -= 1.0
        return True

    async def send_direct(self, text: str, timeout: float = SLOW_SEND_TIMEOUT) -> bool:
        try:
            async with self.send_lock:
                await asyncio.wait_for(self.ws.send_text(text), timeout=timeout)
            return True
        except Exception:
            self.alive = False
            return False


@dataclass
class ParkedCar:
    """A car left parked in the room when a player exits it (1 per owner, 10 min TTL or nobody nearby)."""

    id: str
    owner_key: str
    x: float
    y: float
    h: float
    f: float
    c: int
    cl: float
    no: float
    ti: float
    created_at: float
    auto: bool = False  # left behind by a lost connection, not by getting out
    observers: set[str] = field(default_factory=set)

    def payload(self) -> dict[str, Any]:
        out: dict[str, Any] = {
            "t": "park",
            "id": self.id,
            "x": self.x,
            "y": self.y,
            "h": self.h,
            "f": self.f,
            "c": self.c,
            "cl": self.cl,
        }
        if self.no:
            out["no"] = self.no
        if self.ti:
            out["ti"] = self.ti
        return out


class Room:
    def __init__(self, room_id: str, now: float, max_players: int = MAX_ROOM_PLAYERS) -> None:
        self.id = room_id
        self.max_players = max_players
        self.created_at = now
        self.empty_since: float | None = now
        self.peers: dict[str, Peer] = {}
        self.grid: dict[tuple[int, int], set[str]] = {}
        self.parked: dict[str, ParkedCar] = {}
        self._park_seq: int = 0
        self.chat_seq: int = 0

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

    def _ensure_link(self, viewer: Peer, target: Peer) -> None:
        if target.id == viewer.id or not target.has_pos:
            return
        if target.id not in viewer.visible:
            viewer.visible.add(target.id)
            target.observers.add(viewer.id)
            viewer.enqueue_event(target.join_payload(), urgent=True)

    def _push_driver_seat_state(self, driver: Peer) -> None:
        if not driver.has_pos:
            return
        entry = driver.state_entry()
        for oid in list(driver.observers):
            other = self.peers.get(oid)
            if other is not None:
                other.enqueue_u(driver.id, entry)

    def detach_ride(self, peer: Peer, reason: str = "left", *, notify_self: bool = True) -> None:
        """Clear any driver<->passenger link involving `peer` and notify the counterpart urgently."""
        if peer.riding_driver_id is not None:
            driver = self.peers.get(peer.riding_driver_id)
            peer.riding_driver_id = None
            if driver is not None and driver.passenger_id == peer.id:
                driver.passenger_id = None
                driver.enqueue_event({"t": "rider", "id": None}, urgent=True)
                self._push_driver_seat_state(driver)
            if notify_self:
                peer.enqueue_event({"t": "unride", "reason": reason}, urgent=True)

        if peer.passenger_id is not None:
            passenger = self.peers.get(peer.passenger_id)
            peer.passenger_id = None
            if passenger is not None and passenger.riding_driver_id == peer.id:
                passenger.riding_driver_id = None
                passenger.enqueue_event({"t": "unride", "reason": reason}, urgent=True)
            if notify_self:
                peer.enqueue_event({"t": "rider", "id": None}, urgent=True)
            self._push_driver_seat_state(peer)

    def request_ride(self, passenger: Peer, driver_id: Any) -> None:
        """Server-authoritative passenger seat assignment (1 passenger seat per driver car)."""
        if not isinstance(driver_id, str) or not driver_id:
            passenger.enqueue_event({"t": "ride", "ok": False, "reason": "bad_driver"}, urgent=True)
            return
        if passenger.a == "drive" or passenger.passenger_id is not None:
            passenger.enqueue_event({"t": "ride", "ok": False, "reason": "driving", "driver": driver_id}, urgent=True)
            return
        if passenger.riding_driver_id is not None:
            if passenger.riding_driver_id == driver_id:
                return
            passenger.enqueue_event({"t": "ride", "ok": False, "reason": "already_riding", "driver": driver_id}, urgent=True)
            return

        driver = self.peers.get(driver_id)
        if driver is None or driver is passenger or not driver.has_pos or driver.a != "drive" or driver.c < 0:
            passenger.enqueue_event({"t": "ride", "ok": False, "reason": "unavailable", "driver": driver_id}, urgent=True)
            return
        if not passenger.has_pos or math.hypot(passenger.x - driver.x, passenger.y - driver.y) > RIDE_BOARD_DIST:
            passenger.enqueue_event({"t": "ride", "ok": False, "reason": "too_far", "driver": driver.id}, urgent=True)
            return
        if driver.v > RIDE_MAX_SPEED:
            passenger.enqueue_event({"t": "ride", "ok": False, "reason": "too_fast", "driver": driver.id}, urgent=True)
            return
        if driver.passenger_id is not None:
            passenger.enqueue_event({"t": "ride", "ok": False, "reason": "full", "driver": driver.id}, urgent=True)
            return

        driver.passenger_id = passenger.id
        passenger.riding_driver_id = driver.id
        self._ensure_link(passenger, driver)
        self._ensure_link(driver, passenger)
        passenger.enqueue_event(
            {"t": "ride", "ok": True, "driver": driver.id, "name": driver.name, "c": driver.c, "cl": driver.cl},
            urgent=True,
        )
        driver.enqueue_event({"t": "rider", "id": passenger.id, "name": passenger.name}, urgent=True)
        self._push_driver_seat_state(driver)

    def _remove_parked(self, car_id: str, *, urgent: bool = False) -> ParkedCar | None:
        car = self.parked.pop(car_id, None)
        if car is None:
            return None
        ev = {"t": "unpark", "id": car.id}
        for oid in list(car.observers):
            other = self.peers.get(oid)
            if other is not None:
                other.enqueue_event(ev, urgent=urgent)
        car.observers.clear()
        return car

    def park_car(self, peer: Peer, data: dict[str, Any], now: float | None = None, *, auto: bool = False) -> ParkedCar | None:
        """Leave a car parked in the room (max 1 per owner). Visible to all nearby peers including new joiners."""
        now = time.monotonic() if now is None else now
        if not peer.has_pos or math.hypot(peer.x - data["x"], peer.y - data["y"]) > 25.0:
            return None
        owner_key = peer.cid or peer.id
        # Enforce 1 parked car per owner: replace any previous car owned by this player
        for old_id in [cid for cid, car in self.parked.items() if car.owner_key == owner_key]:
            self._remove_parked(old_id, urgent=True)

        self._park_seq += 1
        car_id = f"k{self._park_seq}"
        car = ParkedCar(
            id=car_id,
            owner_key=owner_key,
            x=data["x"],
            y=data["y"],
            h=data["h"],
            f=data["f"],
            c=data["c"],
            cl=data["cl"],
            no=data["no"],
            ti=data["ti"],
            created_at=now,
            auto=auto,
        )
        # Only keep it if at least one peer in the room is nearby (within PARK_NEAR_RADIUS)
        near_peers = [
            p for p in self.peers.values()
            if p.has_pos and math.hypot(p.x - car.x, p.y - car.y) <= PARK_NEAR_RADIUS
        ]
        if not near_peers:
            return None
        self.parked[car.id] = car
        ev = car.payload()
        for p in near_peers:
            if math.hypot(p.x - car.x, p.y - car.y) <= AOI_ENTER:
                car.observers.add(p.id)
                p.enqueue_event(ev, urgent=True)
        return car

    def claim_parked(self, peer: Peer, car_id: Any, now: float | None = None) -> None:
        """Server-authoritative claim of a parked shared car: first valid claim wins."""
        now = time.monotonic() if now is None else now
        self.prune_parked(now)
        if not isinstance(car_id, str) or not car_id:
            peer.enqueue_event({"t": "claim", "ok": False, "reason": "bad_car"}, urgent=True)
            return
        if peer.a == "drive" or peer.riding_driver_id is not None:
            peer.enqueue_event({"t": "claim", "ok": False, "car": car_id, "reason": "busy"}, urgent=True)
            return
        car = self.parked.get(car_id)
        if car is None:
            peer.enqueue_event({"t": "claim", "ok": False, "car": car_id, "reason": "taken"}, urgent=True)
            return
        if not peer.has_pos or math.hypot(peer.x - car.x, peer.y - car.y) > PARK_CLAIM_DIST:
            peer.enqueue_event({"t": "claim", "ok": False, "car": car_id, "reason": "too_far"}, urgent=True)
            return
        self._remove_parked(car.id, urgent=True)
        peer.enqueue_event(
            {
                "t": "claim",
                "ok": True,
                "car": car.id,
                "c": car.c,
                "cl": car.cl,
                "x": car.x,
                "y": car.y,
                "h": car.h,
                "f": car.f,
                "no": car.no,
                "ti": car.ti,
            },
            urgent=True,
        )

    def prune_parked(self, now: float | None = None) -> int:
        """Remove parked cars older than PARK_TTL (10 min) or with nobody nearby in the room."""
        if not self.parked:
            return 0
        now = time.monotonic() if now is None else now
        positioned = [p for p in self.peers.values() if p.has_pos]
        stale: list[str] = []
        for cid, car in self.parked.items():
            if now - car.created_at >= PARK_TTL:
                stale.append(cid)
                continue
            if not any(math.hypot(p.x - car.x, p.y - car.y) <= PARK_NEAR_RADIUS for p in positioned):
                stale.append(cid)
        for cid in stale:
            self._remove_parked(cid)
        return len(stale)

    def sync_parked_for_peer(self, peer: Peer) -> None:
        """Send nearby parked cars to `peer` (including newly joined peers) and unpark distant ones."""
        if not self.parked or not peer.has_pos:
            return
        for car in self.parked.values():
            dist = math.hypot(peer.x - car.x, peer.y - car.y)
            seeing = peer.id in car.observers
            if seeing and dist > AOI_LEAVE:
                car.observers.discard(peer.id)
                peer.enqueue_event({"t": "unpark", "id": car.id})
            elif not seeing and dist <= AOI_ENTER:
                car.observers.add(peer.id)
                peer.enqueue_event(car.payload(), urgent=True)

    def evict_cid(self, cid: str, now: float) -> list[WebSocket]:
        """Remove any stale half-open socket belonging to the same reconnecting tab."""
        stale = [p for p in self.peers.values() if p.cid == cid]
        sockets: list[WebSocket] = []
        for old in stale:
            sockets.append(old.ws)
            self.remove_peer(old.id, now, auto_park=False)
        return sockets

    def add_peer(self, peer: Peer) -> bool:
        if len(self.peers) >= self.max_players:
            return False
        self.peers[peer.id] = peer
        self.empty_since = None
        return True

    def remove_peer(self, peer_id: str, now: float, *, auto_park: bool = True) -> None:
        peer = self.peers.get(peer_id)
        if peer is None:
            return
        was_car = (
            {
                "x": peer.x,
                "y": peer.y,
                "h": peer.h,
                "f": peer.f,
                "c": peer.c,
                "cl": peer.cl,
                "no": peer.no,
                "ti": peer.ti,
            }
            if auto_park and peer.has_pos and peer.a == "drive" and peer.c >= 0 and peer.h >= PARK_MIN_H
            else None
        )
        peer.alive = False
        self.detach_ride(peer, reason="driver_gone", notify_self=False)
        self.peers.pop(peer_id, None)
        self._set_cell(peer, None)
        for car in self.parked.values():
            car.observers.discard(peer.id)
        gone_ev = {"t": "gone", "id": peer.id}
        for oid in list(peer.observers):
            other = self.peers.get(oid)
            if other is not None:
                other.visible.discard(peer.id)
                other.enqueue_event(gone_ev)
        for oid in list(peer.visible):
            other = self.peers.get(oid)
            if other is not None:
                other.observers.discard(peer.id)
        peer.visible.clear()
        peer.observers.clear()
        peer.urgent_ev.set()
        if was_car is not None and self.peers:
            self.park_car(peer, was_car, now=now, auto=True)
        self.prune_parked(now)
        if not self.peers:
            self.empty_since = now
        else:
            count_ev = {"t": "count", "n": len(self.peers)}
            for other in self.peers.values():
                other.enqueue_event(count_ev)

    def broadcast_count(self, exclude_id: str | None = None) -> None:
        ev = {"t": "count", "n": len(self.peers)}
        for pid, p in self.peers.items():
            if pid != exclude_id:
                p.enqueue_event(ev)

    def relay_chat(self, peer: Peer, raw_msg: Any, now: float | None = None) -> bool:
        """Relay a room-wide chat line (not persisted, not logged, independent 5/5s rate limit)."""
        text = sanitize_chat(raw_msg)
        if not text:
            return False
        now = time.monotonic() if now is None else now
        cutoff = now - CHAT_LIMIT_WINDOW
        while peer.chat_times and peer.chat_times[0] <= cutoff:
            peer.chat_times.popleft()
        if len(peer.chat_times) >= CHAT_LIMIT_COUNT:
            peer.rate_strikes += 1  # a person stops at the notice; a flood ends the connection like any other
            peer.enqueue_event({"t": "chat", "ok": False}, urgent=True)
            return False
        peer.chat_times.append(now)
        self.chat_seq += 1
        ev = {"t": "chat", "id": peer.id, "who": peer.who or peer.id, "name": peer.name, "m": text, "n": self.chat_seq}
        for other in self.peers.values():
            other.enqueue_event(ev)
        return True

    def update_meta(self, peer: Peer) -> None:
        ev = peer.meta_payload()
        for oid in list(peer.observers):
            other = self.peers.get(oid)
            if other is not None:
                other.enqueue_event(ev)

    def update_state(self, peer: Peer, state: dict[str, Any]) -> None:
        peer.x = state["x"]
        peer.y = state["y"]
        peer.h = state["h"]
        peer.f = state["f"]
        peer.v = state["v"]
        peer.a = state["a"]
        peer.c = state["c"]
        peer.cl = state["cl"]
        peer.no = state["no"]
        peer.ti = state["ti"]
        peer.st = state["st"]
        peer.br = state["br"]
        peer.rv = state["rv"]
        peer.ts = state["ts"]
        peer.rm = state["rm"]
        if not peer.has_pos and peer.a == "drive" and peer.cid:
            # Back at the wheel after a lost connection: the car the room had left on the road is this one
            for car_id in [k for k, car in self.parked.items() if car.auto and car.owner_key == peer.cid]:
                self._remove_parked(car_id, urgent=True)
        peer.has_pos = True

        # Auto-dismount passenger if driver exits car, or clear stale ride if passenger starts driving
        if peer.passenger_id is not None and (peer.a != "drive" or peer.c < 0):
            self.detach_ride(peer, reason="driver_left")
        if peer.riding_driver_id is not None and peer.a == "drive":
            self.detach_ride(peer, reason="left")

        self.prune_parked()
        self.sync_parked_for_peer(peer)

        cell = _cell_of(peer.x, peer.y)
        self._set_cell(peer, cell)

        candidates = self._nearby_candidates(cell)
        candidates.discard(peer.id)

        pinned_self = {pid for pid in (peer.riding_driver_id, peer.passenger_id) if pid and pid in self.peers}

        # 1) Recompute who `peer` sees (with enter/leave hysteresis + closest-cap + pinned ride partner)
        scored: list[tuple[float, str]] = []
        for oid in candidates | peer.visible | pinned_self:
            other = self.peers.get(oid)
            if other is None or not other.has_pos:
                continue
            if oid in pinned_self:
                scored.append((-1.0, oid))
                continue
            dist = math.hypot(other.x - peer.x, other.y - peer.y)
            limit = AOI_LEAVE if oid in peer.visible else AOI_ENTER
            if dist <= limit:
                scored.append((dist, oid))
        scored.sort(key=lambda item: item[0])
        want_visible = {oid for _, oid in scored[: peer.cap]} | pinned_self

        for oid in peer.visible - want_visible:
            other = self.peers.get(oid)
            if other is not None:
                other.observers.discard(peer.id)
            peer.enqueue_event({"t": "gone", "id": oid})

        for oid in want_visible - peer.visible:
            other = self.peers.get(oid)
            if other is not None:
                other.observers.add(peer.id)
                peer.enqueue_event(other.join_payload())

        peer.visible = want_visible

        # 2) Queue updates for everyone who observes (or should start/stop observing) `peer`
        peer_join_ev: dict[str, Any] | None = None
        peer_state_entry: dict[str, Any] | None = None
        peer_gone_ev: dict[str, Any] | None = None

        for oid in candidates | set(peer.observers) | pinned_self:
            other = self.peers.get(oid)
            if other is None or not other.has_pos:
                continue
            pinned_for_other = peer.id in (other.riding_driver_id, other.passenger_id)
            dist = math.hypot(other.x - peer.x, other.y - peer.y)
            seeing = peer.id in other.visible
            if seeing:
                if not pinned_for_other and dist > AOI_LEAVE:
                    other.visible.discard(peer.id)
                    peer.observers.discard(oid)
                    if peer_gone_ev is None:
                        peer_gone_ev = {"t": "gone", "id": peer.id}
                    other.enqueue_event(peer_gone_ev)
                else:
                    if peer_state_entry is None:
                        peer_state_entry = peer.state_entry()
                    other.enqueue_u(peer.id, peer_state_entry)
            elif pinned_for_other or dist <= AOI_ENTER:
                if pinned_for_other or len(other.visible) < other.cap:
                    other.visible.add(peer.id)
                    peer.observers.add(oid)
                    if peer_join_ev is None:
                        peer_join_ev = peer.join_payload()
                    other.enqueue_event(peer_join_ev)
                else:
                    farthest_id: str | None = None
                    farthest_dist = dist
                    for vid in other.visible:
                        if vid in (other.riding_driver_id, other.passenger_id):
                            continue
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
                        other.enqueue_event({"t": "gone", "id": farthest_id})
                        other.visible.add(peer.id)
                        peer.observers.add(oid)
                        if peer_join_ev is None:
                            peer_join_ev = peer.join_payload()
                        other.enqueue_event(peer_join_ev)


class RoomHub:
    """In-memory hub for invite-only rooms inside the single uvicorn process."""

    def __init__(
        self,
        max_players: int = MAX_ROOM_PLAYERS,
        max_rooms: int = MAX_ROOMS,
        key: bytes | None = None,
        flush_interval: float = FLUSH_INTERVAL,
    ) -> None:
        self.key = key or secrets.token_bytes(32)
        self.max_players = max_players
        self.max_rooms = max_rooms
        self.flush_interval = flush_interval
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
        raw_v = ws.query_params.get("v", "")
        stale = raw_v.isascii() and raw_v.isdigit() and raw_v != str(PROTOCOL)  # a page that names none is an older one that still works
        if cid is not None:
            stale_sockets = room.evict_cid(cid, time.monotonic())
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
        peer.who = hashlib.blake2s(f"{room.id}|{cid}".encode(), digest_size=6).hexdigest() if cid else peer_id

        if not room.add_peer(peer):
            await ws.close(code=CLOSE_ROOM_FULL, reason="room full")
            return

        welcome_obj: dict[str, Any] = {
            "t": "welcome",
            "id": peer.id,
            "room": room.id,
            "name": peer.name,
            "look": peer.look,
            "count": len(room.peers),
            "aoi": int(AOI_ENTER),
            "max": room.max_players,
            "ver": PROTOCOL,
        }
        if stale:
            welcome_obj["stale"] = True
        welcome = json.dumps(welcome_obj, ensure_ascii=False, separators=(",", ":"))
        if not await peer.send_direct(welcome):
            room.remove_peer(peer.id, time.monotonic())
            return
        room.broadcast_count(exclude_id=peer.id)

        async def writer() -> None:
            """Flush coalesced events and latest peer positions every flush_interval (0.1s)."""
            next_due = time.monotonic() + room_hub.flush_interval
            while peer.alive:
                interval = room_hub.flush_interval
                wait = max(0.0, next_due - time.monotonic())
                try:
                    await asyncio.wait_for(peer.urgent_ev.wait(), timeout=wait)
                    peer.urgent_ev.clear()
                except asyncio.TimeoutError:
                    pass
                now_t = time.monotonic()
                if now_t >= next_due:
                    next_due = now_t + interval
                if not peer.alive:
                    break
                for frame in peer.frames(now_t):
                    if await peer.send_direct(frame, timeout=SLOW_SEND_TIMEOUT):
                        continue
                    try:
                        await ws.close(code=1001, reason="slow consumer")
                    except Exception:
                        pass
                    return

        async def pinger() -> None:
            ping_txt = '{"t":"ping"}'
            while peer.alive:
                await asyncio.sleep(PING_INTERVAL)
                if not peer.alive:
                    return
                if time.monotonic() - peer.last_seen > SILENT_TIMEOUT:
                    peer.alive = False
                    try:
                        await ws.close(code=1001, reason="idle timeout")
                    except Exception:
                        pass
                    return
                room.prune_parked()
                ok = await peer.send_direct(ping_txt, timeout=2.0)
                if not ok:
                    return

        writer_task = asyncio.create_task(writer())
        ping_task = asyncio.create_task(pinger())
        try:
            while peer.alive:
                raw = await ws.receive_text()
                now = time.monotonic()
                peer.last_seen = now

                if len(raw.encode("utf-8")) > MAX_MSG_BYTES:
                    peer.bad_frames += 1
                    if peer.bad_frames >= MAX_BAD_FRAMES:
                        await ws.close(code=CLOSE_BAD_FRAME, reason="message too large")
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
                if "k" in msg:
                    peer.note_ack(msg.get("k"))

                if kind == "chat":
                    room.relay_chat(peer, msg.get("m"), now)
                    if peer.rate_strikes >= MAX_RATE_STRIKES:
                        await ws.close(code=CLOSE_RATE_LIMIT, reason="rate limit exceeded")
                        break
                    continue

                if not peer.consume_rate(now):
                    if peer.rate_strikes >= MAX_RATE_STRIKES:
                        await ws.close(code=CLOSE_RATE_LIMIT, reason="rate limit exceeded")
                        break
                    continue

                if kind == "u":
                    state = validate_update(msg)
                    if state is None:
                        peer.bad_frames += 1
                        if peer.bad_frames >= MAX_BAD_FRAMES:
                            await ws.close(code=CLOSE_BAD_FRAME, reason="invalid state")
                            break
                        continue
                    room.update_state(peer, state)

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
                        room.update_meta(peer)

                elif kind == "name":
                    raw_name = msg.get("name")
                    if not isinstance(raw_name, str):
                        peer.bad_frames += 1
                        continue
                    new_name = sanitize_name(raw_name, fallback=peer.name)
                    if new_name != peer.name:
                        peer.name = new_name
                        if peer.has_pos:
                            room.update_meta(peer)

                elif kind == "ride":
                    room.request_ride(peer, msg.get("driver"))

                elif kind == "unride":
                    if peer.riding_driver_id is not None:
                        room.detach_ride(peer, reason="left")

                elif kind == "park":
                    park_data = validate_park(msg)
                    if park_data is None:
                        peer.bad_frames += 1
                        if peer.bad_frames >= MAX_BAD_FRAMES:
                            await ws.close(code=CLOSE_BAD_FRAME, reason="invalid park")
                            break
                        continue
                    room.park_car(peer, park_data)

                elif kind == "claim":
                    room.claim_parked(peer, msg.get("car"))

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
            peer.alive = False
            peer.urgent_ev.set()
            writer_task.cancel()
            ping_task.cancel()
            for task in (writer_task, ping_task):
                try:
                    await task
                except asyncio.CancelledError:
                    pass
                except Exception:
                    pass
            room.remove_peer(peer.id, time.monotonic())

    return room_hub
