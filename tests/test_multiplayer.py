"""Tests for 3D Tour Phase 1 + 2A multiplayer server: rooms, validation, AOI, batching, and co-riding."""

from __future__ import annotations

import json
import math
from typing import Callable

import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from server import multiplayer as mp
from server.main import create_app


@pytest.fixture
def client(tmp_path):
    app = create_app(db_path=tmp_path / "mp.db", start_scheduler=False)
    app.state.multi_hub.flush_interval = 0.02
    with TestClient(app) as c:
        yield c


def _create_room(client: TestClient) -> str:
    res = client.post("/api/multi/room", json={})
    assert res.status_code == 200
    body = res.json()
    assert mp.ROOM_RE.fullmatch(body["room"])
    assert body["max_players"] == mp.MAX_ROOM_PLAYERS
    assert body["aoi_radius"] == int(mp.AOI_ENTER)
    return body["room"]


def _unpack(raw: dict) -> list[dict]:
    """Flatten a batched 'b' frame into individual events + 'u' updates."""
    if raw.get("t") != "b":
        return [raw]
    out: list[dict] = []
    for ev in raw.get("e", []):
        out.append(ev)
    for u in raw.get("u", []):
        out.append({"t": "u", **u})
    return out


class Reader:
    """Buffered helper over a TestClient WebSocket that unpacks batched 'b' frames."""

    def __init__(self, ws):
        self.ws = ws
        self.buf: list[dict] = []
        self.batches: list[dict] = []

    def next_msg(self) -> dict:
        while not self.buf:
            raw = json.loads(self.ws.receive_text())
            if raw.get("t") == "b":
                self.batches.append(raw)
            self.buf.extend(_unpack(raw))
        return self.buf.pop(0)

    def until(self, pred: Callable[[dict], bool], limit: int = 16) -> dict:
        for _ in range(limit):
            m = self.next_msg()
            if pred(m):
                return m
        raise AssertionError(f"condition not matched within {limit} messages")


# ── Pure validation unit tests ──────────────────────────────────────────────


def test_sanitize_name_strips_dangerous_chars_and_limits_length():
    assert mp.sanitize_name("  <b>반포\x00람보</b>  ") == "b반포람보/b"
    assert mp.sanitize_name("   \n\t  ", fallback="기본") == "기본"
    assert mp.sanitize_name("가나다라마바사아자차카타파하호후") == "가나다라마바사아자차카타파하"
    assert mp.sanitize_name(12345, fallback="임장러") == "임장러"


def test_validate_update_accepts_seoul_coords_and_rejects_bad_values():
    ok = mp.validate_update({"x": -18500.25, "y": 21000.5, "h": 42.3, "f": 4.0, "v": 12.5, "a": "run", "c": -1})
    assert ok is not None
    assert ok["x"] == -18500.25 and ok["y"] == 21000.5 and ok["a"] == "run"
    assert -math.pi <= ok["f"] <= math.pi

    # Car visual fields & 'ride' action (Phase 2A)
    car_ok = mp.validate_update({
        "x": 12.34, "y": -56.78, "h": 18.2, "f": 1.2, "v": 22.5, "a": "drive", "c": 9,
        "cl": 0.427, "no": 0.145, "ti": -0.062, "st": 0.28, "br": 1, "rv": 0,
    })
    assert car_ok is not None
    assert car_ok["c"] == 9 and car_ok["cl"] == 0.427 and car_ok["no"] == 0.145 and car_ok["ti"] == -0.062
    assert car_ok["st"] == 0.28 and car_ok["br"] == 1 and car_ok["rv"] == 0

    ride_ok = mp.validate_update({"x": 12.0, "y": -56.0, "h": 18.2, "f": 1.2, "v": 22.5, "a": "ride", "c": 9})
    assert ride_ok is not None and ride_ok["a"] == "ride"

    # Reject out-of-range coordinates, NaN/Inf, booleans, bad actions, bad car kinds & visual fields
    bad_cases = [
        {"x": 99999, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"},
        {"x": 0, "y": -50000, "h": 0, "f": 0, "v": 0, "a": "idle"},
        {"x": 0, "y": 0, "h": 5000, "f": 0, "v": 0, "a": "idle"},
        {"x": float("nan"), "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"},
        {"x": float("inf"), "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"},
        {"x": True, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"},
        {"x": 0, "y": 0, "h": 0, "f": 0, "v": -1, "a": "idle"},
        {"x": 0, "y": 0, "h": 0, "f": 0, "v": 150, "a": "run"},
        {"x": 0, "y": 0, "h": 0, "f": 0, "v": 1, "a": "teleport_hack"},
        {"x": 0, "y": 0, "h": 0, "f": 0, "v": 1, "a": "drive", "c": 99},
        {"x": 0, "y": 0, "h": 0, "f": 0, "v": 1, "a": "drive", "c": True},
        {"x": 0, "y": 0, "h": 0, "f": 0, "v": 1, "a": "drive", "c": 9, "cl": 1.5},
        {"x": 0, "y": 0, "h": 0, "f": 0, "v": 1, "a": "drive", "c": 9, "no": 2.0},
        {"x": 0, "y": 0, "h": 0, "f": 0, "v": 1, "a": "drive", "c": 9, "ti": -2.0},
        {"x": 0, "y": 0, "h": 0, "f": 0, "v": 1, "a": "drive", "c": 9, "st": 1.5},
        {"x": 0, "y": 0, "h": 0, "f": 0, "v": 1, "a": "drive", "c": 9, "br": 2},
        {"x": 0, "y": 0, "h": 0, "f": 0, "v": 1, "a": "drive", "c": 9, "rv": True},
    ]
    for case in bad_cases:
        assert mp.validate_update(case) is None, case


def test_validate_hello_bounds():
    ok = mp.validate_hello({"name": "철수", "look": 7, "cap": 6}, "기본", 0)
    assert ok == {"name": "철수", "look": 7, "cap": 6}
    assert mp.validate_hello({"name": "철수", "look": 99, "cap": 6}, "기본", 0) is None
    assert mp.validate_hello({"name": "철수", "look": 1, "cap": 999}, "기본", 0) is None
    assert mp.validate_hello({"name": "철수", "look": 1, "cap": 0}, "기본", 0) is None
    assert mp.validate_hello({"name": 123, "look": 1, "cap": 6}, "기본", 0) is None


# ── Per-recipient batching & latest-only coalescing unit tests ──────────────


def test_peer_batch_coalesces_latest_update_and_guards_slow_ack_client():
    assert mp.FLUSH_INTERVAL == pytest.approx(0.1)
    peer = mp.Peer(id="p1", ws=None, name="A", look=0)  # type: ignore[arg-type]

    # Enqueue 5 updates from the same sender -> only latest x=50 survives
    for x in (10, 20, 30, 40, 50):
        peer.enqueue_u("p2", {"id": "p2", "x": x, "y": 0, "h": 0, "f": 0, "v": 3, "a": "walk", "c": -1})
    raw = peer.drain_batch(now=100.0)
    assert raw is not None
    batch = json.loads(raw)
    assert batch["t"] == "b" and batch["s"] == 1
    assert len(batch["u"]) == 1 and batch["u"][0]["x"] == 50

    # Backpressure: once an ack-capable client has IN_FLIGHT_MAX unacked batches,
    # pure position updates coalesce without sending until client acks or grace expires
    peer.uses_ack = True
    peer.acked_seq = 0
    peer.sent_seq = mp.IN_FLIGHT_MAX
    peer.last_flush = 100.0
    peer.enqueue_u("p2", {"id": "p2", "x": 60, "y": 0, "h": 0, "f": 0, "v": 3, "a": "walk", "c": -1})
    peer.enqueue_u("p2", {"id": "p2", "x": 75, "y": 0, "h": 0, "f": 0, "v": 3, "a": "walk", "c": -1})
    assert peer.drain_batch(now=100.2) is None  # held while lagging

    # Ack arrives -> latest x=75 flushes immediately (x=60 dropped!)
    peer.acked_seq = peer.sent_seq
    raw2 = peer.drain_batch(now=100.25)
    assert raw2 is not None
    batch2 = json.loads(raw2)
    assert len(batch2["u"]) == 1 and batch2["u"][0]["x"] == 75


# ── Invite-only rooms & WebSocket security ──────────────────────────────────


def test_invite_only_rejects_unknown_or_invalid_rooms(client):
    assert client.get("/api/multi/rooms").status_code == 404

    for bad_room in ("short", "invalid!token", "ValidLookingToken123"):
        with client.websocket_connect(f"/ws/tour/{bad_room}") as ws:
            with pytest.raises(WebSocketDisconnect) as exc:
                ws.receive_text()
            assert exc.value.code == mp.CLOSE_NOT_FOUND


def test_websocket_blocks_cross_origin_handshake(client):
    room = _create_room(client)
    with pytest.raises(Exception):
        with client.websocket_connect(
            f"/ws/tour/{room}",
            headers={"origin": "https://evil.example.com"},
        ):
            pass


# ── Two peers: batched sync, AOI proximity filtering, disconnect & reconnect ─


def test_two_nearby_peers_see_each_other_and_move(client):
    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}") as ws_a, client.websocket_connect(f"/ws/tour/{room}") as ws_b:
        ra, rb = Reader(ws_a), Reader(ws_b)
        w_a = ra.next_msg()
        w_b = rb.next_msg()
        assert w_a["t"] == "welcome" and w_b["t"] == "welcome"
        assert w_a["id"] != w_b["id"]
        assert ra.until(lambda m: m == {"t": "count", "n": 2})

        ws_a.send_text(json.dumps({"t": "hello", "name": "민수", "look": 2, "cap": 6, "k": 0}))
        ws_b.send_text(json.dumps({"t": "hello", "name": "영희", "look": 5, "cap": 6, "k": 0}))

        # A announces at (10, 20), B announces 15m away at (25, 20)
        ws_a.send_text(json.dumps({"t": "u", "x": 10, "y": 20, "h": 1.0, "f": 0.5, "v": 0.0, "a": "idle", "c": -1}))
        ws_b.send_text(json.dumps({"t": "u", "x": 25, "y": 20, "h": 1.0, "f": -1.2, "v": 3.5, "a": "walk", "c": -1}))

        join_for_b = rb.until(lambda m: m["t"] == "join" and m["id"] == w_a["id"])
        join_for_a = ra.until(lambda m: m["t"] == "join" and m["id"] == w_b["id"])
        assert join_for_b["name"] == "민수"
        assert join_for_a["name"] == "영희" and join_for_a["a"] == "walk" and join_for_a["x"] == 25

        # Subsequent state update relays inside a batched 'b' frame with car visual fields preserved
        ws_a.send_text(json.dumps({
            "t": "u", "x": 14.5, "y": 22.0, "h": 1.5, "f": 1.1, "v": 16.4,
            "a": "drive", "c": 9, "cl": 0.33, "no": 0.12, "ti": -0.04, "st": 0.2, "br": 1, "rv": 0, "ts": 81234,
        }))
        upd = rb.until(lambda m: m["t"] == "u" and m["id"] == w_a["id"] and m["x"] == 14.5)
        assert upd["a"] == "drive" and upd["c"] == 9 and upd["cl"] == 0.33 and upd["no"] == 0.12 and upd["br"] == 1
        assert len(rb.batches) >= 1 and rb.batches[-1]["t"] == "b"
        assert upd["ts"] == 81234  # the sender's clock is handed on, so that uneven arrival does not shake the car

        # Name change relays via 'meta'
        ws_a.send_text(json.dumps({"t": "name", "name": "반포킹"}))
        meta = rb.until(lambda m: m["t"] == "meta" and m["id"] == w_a["id"])
        assert meta == {"t": "meta", "id": w_a["id"], "name": "반포킹", "look": 2}


def test_page_from_before_batches_still_sees_its_friends(client):
    """A page that was open during the deploy never sends `k`. It gets single messages, as it always did."""
    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}") as old, client.websocket_connect(f"/ws/tour/{room}") as new:
        old.send_text(json.dumps({"t": "hello", "name": "옛쪽", "look": 1, "cap": 6}))
        new.send_text(json.dumps({"t": "hello", "name": "새쪽", "look": 2, "cap": 6, "k": 0}))
        old.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle", "c": -1}))
        seen = []
        for x in range(1, 40):
            new.send_text(json.dumps({"t": "u", "x": x, "y": 0, "h": 0, "f": 0, "v": 3, "a": "walk", "c": -1, "k": 0, "ts": x * 100}))
            if x % 5 == 0:
                seen.append(json.loads(old.receive_text()))
            if any(m["t"] == "u" for m in seen):
                break
        assert "b" not in {m["t"] for m in seen}
        assert {"join", "u"} <= {m["t"] for m in seen}


def test_aoi_filters_distant_peers_and_sends_join_gone_across_seoul(client):
    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}") as ws_a, client.websocket_connect(f"/ws/tour/{room}") as ws_b:
        ra, rb = Reader(ws_a), Reader(ws_b)
        w_a = ra.next_msg()
        w_b = rb.next_msg()
        assert ra.until(lambda m: m == {"t": "count", "n": 2})

        ws_a.send_text(json.dumps({"t": "hello", "name": "반포", "look": 1, "cap": 6}))
        ws_b.send_text(json.dumps({"t": "hello", "name": "마포", "look": 2, "cap": 6}))

        # Banpo (0, 0) vs Mapo (-4800, 3200): far beyond 320m AOI
        ws_a.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
        ws_b.send_text(json.dumps({"t": "u", "x": -4800, "y": 3200, "h": 12, "f": 0, "v": 2, "a": "walk"}))
        ws_b.send_text(json.dumps({"t": "u", "x": -4790, "y": 3205, "h": 12, "f": 0.2, "v": 2, "a": "walk"}))

        # Now B moves to (200, 0) — inside 320m AOI!
        ws_b.send_text(json.dumps({"t": "u", "x": 200, "y": 0, "h": 0, "f": 0.4, "v": 5, "a": "run"}))
        msg_a = ra.until(lambda m: m["t"] == "join" and m["id"] == w_b["id"])
        msg_b = rb.until(lambda m: m["t"] == "join" and m["id"] == w_a["id"])
        assert msg_a["x"] == 200 and msg_b["x"] == 0

        # Hysteresis check: moving to 340m stays visible as 'u'
        ws_b.send_text(json.dumps({"t": "u", "x": 340, "y": 0, "h": 0, "f": 0.4, "v": 5, "a": "run"}))
        stay = ra.until(lambda m: m["t"] == "u" and m["id"] == w_b["id"] and m["x"] == 340)
        assert stay["x"] == 340

        # Moving past 360m leave radius (400m) sends 'gone' to both
        ws_b.send_text(json.dumps({"t": "u", "x": 400, "y": 0, "h": 0, "f": 0.4, "v": 5, "a": "run"}))
        assert ra.until(lambda m: m == {"t": "gone", "id": w_b["id"]})
        assert rb.until(lambda m: m == {"t": "gone", "id": w_a["id"]})


# ── Phase 2A: Server-authoritative co-riding & auto-dismount ────────────────


def test_coride_seat_authority_limits_and_auto_dismount(client):
    room = _create_room(client)
    with (
        client.websocket_connect(f"/ws/tour/{room}") as ws_a,
        client.websocket_connect(f"/ws/tour/{room}") as ws_b,
        client.websocket_connect(f"/ws/tour/{room}") as ws_c,
    ):
        ra, rb, rc = Reader(ws_a), Reader(ws_b), Reader(ws_c)
        w_a, w_b, w_c = ra.next_msg(), rb.next_msg(), rc.next_msg()

        ws_a.send_text(json.dumps({"t": "hello", "name": "운전자", "look": 1, "cap": 6}))
        ws_b.send_text(json.dumps({"t": "hello", "name": "동승1", "look": 2, "cap": 6}))
        ws_c.send_text(json.dumps({"t": "hello", "name": "동승2", "look": 3, "cap": 6}))

        # A drives Aventador (kind 9) fast at 20 m/s -> B rejected (too_fast)
        ws_a.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 1, "f": 0, "v": 20.0, "a": "drive", "c": 9, "cl": 0.42}))
        ws_b.send_text(json.dumps({"t": "u", "x": 2, "y": 0, "h": 1, "f": 0, "v": 0.0, "a": "idle", "c": -1}))
        ws_c.send_text(json.dumps({"t": "u", "x": 30, "y": 0, "h": 1, "f": 0, "v": 0.0, "a": "idle", "c": -1}))
        rb.until(lambda m: m["t"] == "join" and m["id"] == w_a["id"])
        rc.until(lambda m: m["t"] == "join" and m["id"] == w_a["id"])

        ws_b.send_text(json.dumps({"t": "ride", "driver": w_a["id"]}))
        assert rb.until(lambda m: m["t"] == "ride") == {"t": "ride", "ok": False, "driver": w_a["id"], "reason": "too_fast"}

        # A slows to 0 m/s; C is 30m away -> rejected (too_far)
        ws_a.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 1, "f": 0, "v": 0.0, "a": "drive", "c": 9, "cl": 0.42}))
        rc.until(lambda m: m["t"] == "u" and m["id"] == w_a["id"] and m["v"] == 0.0)
        ws_c.send_text(json.dumps({"t": "ride", "driver": w_a["id"]}))
        assert rc.until(lambda m: m["t"] == "ride") == {"t": "ride", "ok": False, "driver": w_a["id"], "reason": "too_far"}

        # B boards A's car -> ok:True; A gets rider notice
        ws_b.send_text(json.dumps({"t": "ride", "driver": w_a["id"]}))
        ok_b = rb.until(lambda m: m["t"] == "ride")
        assert ok_b["ok"] is True and ok_b["driver"] == w_a["id"] and ok_b["c"] == 9 and ok_b["cl"] == 0.42
        rider_a = ra.until(lambda m: m["t"] == "rider")
        assert rider_a == {"t": "rider", "id": w_b["id"], "name": "동승1"}

        # C walks right beside A (2m) and tries to board -> server rejects 'full' (single passenger seat)
        ws_c.send_text(json.dumps({"t": "u", "x": 2, "y": 0, "h": 1, "f": 0, "v": 0.0, "a": "idle", "c": -1}))
        ra.until(lambda m: m["t"] == "u" and m["id"] == w_c["id"] and m["x"] == 2)
        ws_c.send_text(json.dumps({"t": "ride", "driver": w_a["id"]}))
        assert rc.until(lambda m: m["t"] == "ride") == {"t": "ride", "ok": False, "driver": w_a["id"], "reason": "full"}

        # Driver A exits car (a="idle", c=-1) -> B automatically gets unride(driver_left)
        ws_a.send_text(json.dumps({"t": "u", "x": 5, "y": 0, "h": 1, "f": 0, "v": 0.0, "a": "idle", "c": -1}))
        unride_b = rb.until(lambda m: m["t"] == "unride")
        assert unride_b == {"t": "unride", "reason": "driver_left"}

        # Driver A enters a new car (kind 10) and C boards; then C voluntarily unrides -> A gets rider(None)
        ws_a.send_text(json.dumps({"t": "u", "x": 4, "y": 0, "h": 1, "f": 0, "v": 0.0, "a": "drive", "c": 10, "cl": 0.77}))
        rc.until(lambda m: m["t"] == "u" and m["id"] == w_a["id"] and m["c"] == 10)
        ws_c.send_text(json.dumps({"t": "ride", "driver": w_a["id"]}))
        assert rc.until(lambda m: m["t"] == "ride")["ok"] is True
        assert ra.until(lambda m: m["t"] == "rider" and m["id"] == w_c["id"])
        ws_c.send_text(json.dumps({"t": "unride"}))
        assert ra.until(lambda m: m["t"] == "rider" and m["id"] is None)


def test_coride_auto_dismount_when_driver_disconnects(client):
    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}") as ws_b:
        rb = Reader(ws_b)
        rb.next_msg()  # welcome
        ws_b.send_text(json.dumps({"t": "u", "x": 1, "y": 0, "h": 1, "f": 0, "v": 0, "a": "idle", "c": -1}))

        with client.websocket_connect(f"/ws/tour/{room}") as ws_a:
            ra = Reader(ws_a)
            w_a = ra.next_msg()
            ws_a.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 1, "f": 0, "v": 0, "a": "drive", "c": 8, "cl": 0.5}))
            rb.until(lambda m: m["t"] == "join" and m["id"] == w_a["id"])
            ws_b.send_text(json.dumps({"t": "ride", "driver": w_a["id"]}))
            assert rb.until(lambda m: m["t"] == "ride")["ok"] is True

        # Driver A disconnected -> B receives unride(driver_gone) + gone
        got = [rb.next_msg(), rb.next_msg(), rb.next_msg()]
        assert {"t": "unride", "reason": "driver_gone"} in got
        assert {"t": "gone", "id": w_a["id"]} in got


def test_disconnect_sends_gone_and_room_allows_reconnect(client):
    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}") as ws_a:
        ra = Reader(ws_a)
        w_a = ra.next_msg()
        ws_a.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))

        with client.websocket_connect(f"/ws/tour/{room}") as ws_b:
            rb = Reader(ws_b)
            w_b = rb.next_msg()
            assert ra.until(lambda m: m == {"t": "count", "n": 2})
            ws_b.send_text(json.dumps({"t": "u", "x": 5, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            assert ra.until(lambda m: m["t"] == "join" and m["id"] == w_b["id"])
            assert rb.until(lambda m: m["t"] == "join" and m["id"] == w_a["id"])

        # After B closes, A receives gone + count=1
        msgs = [ra.next_msg(), ra.next_msg()]
        assert {"t": "gone", "id": w_b["id"]} in msgs
        assert {"t": "count", "n": 1} in msgs

        # B reconnects to the exact same invite room and reappears
        with client.websocket_connect(f"/ws/tour/{room}") as ws_b2:
            rb2 = Reader(ws_b2)
            w_b2 = rb2.next_msg()
            assert w_b2["t"] == "welcome" and w_b2["count"] == 2
            assert ra.until(lambda m: m == {"t": "count", "n": 2})
            ws_b2.send_text(json.dumps({"t": "u", "x": 6, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            rejoin = ra.until(lambda m: m["t"] == "join" and m["id"] == w_b2["id"])
            assert rejoin["id"] == w_b2["id"]
            assert rb2.until(lambda m: m["t"] == "join" and m["id"] == w_a["id"])


def test_oversized_and_bad_frames_are_rejected_and_eventually_close(client):
    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}") as ws:
        assert json.loads(ws.receive_text())["t"] == "welcome"
        huge = "x" * (mp.MAX_MSG_BYTES + 20)
        for _ in range(mp.MAX_BAD_FRAMES):
            ws.send_text(huge)
        with pytest.raises(WebSocketDisconnect) as exc:
            ws.receive_text()
        assert exc.value.code == mp.CLOSE_BAD_FRAME


def test_room_capacity_and_client_cap_enforced(tmp_path):
    app = create_app(db_path=tmp_path / "cap.db", start_scheduler=False)
    app.state.multi_hub.max_players = 3
    app.state.multi_hub.flush_interval = 0.02
    with TestClient(app) as client:
        room = client.post("/api/multi/room", json={}).json()["room"]

        with (
            client.websocket_connect(f"/ws/tour/{room}") as ws1,
            client.websocket_connect(f"/ws/tour/{room}") as ws2,
            client.websocket_connect(f"/ws/tour/{room}") as ws3,
        ):
            r1, r2, r3 = Reader(ws1), Reader(ws2), Reader(ws3)
            assert r1.next_msg()["t"] == "welcome"
            assert r2.next_msg()["t"] == "welcome"
            assert r3.next_msg()["t"] == "welcome"
            assert r1.until(lambda m: m == {"t": "count", "n": 3})

            # 4th player rejected with CLOSE_ROOM_FULL
            with client.websocket_connect(f"/ws/tour/{room}") as ws4:
                with pytest.raises(WebSocketDisconnect) as exc:
                    ws4.receive_text()
                assert exc.value.code == mp.CLOSE_ROOM_FULL

            # Client 1 requests cap=1: only closest peer (ws2 at 10m, not ws3 at 50m)
            ws1.send_text(json.dumps({"t": "hello", "name": "폰", "look": 0, "cap": 1}))
            ws1.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            ws3.send_text(json.dumps({"t": "u", "x": 50, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            first_seen = r1.until(lambda m: m["t"] == "join" and m["x"] == 50)

            ws2.send_text(json.dumps({"t": "u", "x": 10, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            evict = r1.until(lambda m: m == {"t": "gone", "id": first_seen["id"]})
            closer = r1.until(lambda m: m["t"] == "join" and m["x"] == 10)
            assert evict["id"] == first_seen["id"] and closer["x"] == 10


def test_reconnect_with_same_cid_evicts_half_open_zombie_even_when_full(tmp_path):
    app = create_app(db_path=tmp_path / "cid.db", start_scheduler=False)
    app.state.multi_hub.max_players = 2
    app.state.multi_hub.flush_interval = 0.02
    with TestClient(app) as client:
        room = client.post("/api/multi/room", json={}).json()["room"]
        with (
            client.websocket_connect(f"/ws/tour/{room}?cid=clientA12345") as ws_a,
            client.websocket_connect(f"/ws/tour/{room}?cid=clientB12345") as ws_b_old,
        ):
            ra, rb_old = Reader(ws_a), Reader(ws_b_old)
            w_a = ra.next_msg()
            w_b_old = rb_old.next_msg()
            assert ra.until(lambda m: m == {"t": "count", "n": 2})
            ws_a.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            ws_b_old.send_text(json.dumps({"t": "u", "x": 5, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            assert ra.until(lambda m: m["t"] == "join" and m["id"] == w_b_old["id"])
            assert rb_old.until(lambda m: m["t"] == "join" and m["id"] == w_a["id"])

            # B reconnects with the SAME cid while old socket is still half-open in a full 2/2 room
            with client.websocket_connect(f"/ws/tour/{room}?cid=clientB12345") as ws_b_new:
                rb_new = Reader(ws_b_new)
                w_b_new = rb_new.next_msg()
                assert w_b_new["t"] == "welcome" and w_b_new["count"] == 2
                assert ra.until(lambda m: m == {"t": "gone", "id": w_b_old["id"]})
                ws_b_new.send_text(json.dumps({"t": "u", "x": 6, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
                rejoin = ra.until(lambda m: m["t"] == "join" and m["id"] == w_b_new["id"])
                assert rejoin["id"] == w_b_new["id"]
                assert rb_new.until(lambda m: m["t"] == "join" and m["id"] == w_a["id"])


def test_client_multiplayer_invariants():
    from server.config import WEB_MOBILE_DIR

    assets = WEB_MOBILE_DIR / "assets"
    multi = (assets / "tour-multi.js").read_text(encoding="utf-8")
    tour = (assets / "tour.js").read_text(encoding="utf-8")
    drive = (assets / "tour-drive.js").read_text(encoding="utf-8")
    wheel = (assets / "tour-wheel.js").read_text(encoding="utf-8")
    folk = (assets / "tour-folk.js").read_text(encoding="utf-8")
    inside = (assets / "tour-inside.js").read_text(encoding="utf-8")
    hud = (assets / "tour-hud.js").read_text(encoding="utf-8")
    assert "PEER_CAP = [4, 6, 10, 16]" in multi
    assert 'startsWith("m.")' not in multi and "HELD_PARTS" in multi
    assert "peerCarGeometry" not in multi  # Phase 2A: uses Garage, no box placeholder
    assert "offsetSpawn()" in multi and "rideMove(dt)" in multi and "paintCabin()" in multi
    assert "currentRoom()" in multi and "indoorDraw(" in multi and "onDriverDrop(" in multi and "noteStaleVersion(" in multi
    assert "this.multi?.tick(dt)" in tour and "if (this.multi?.active) this.multi.collect(" in tour
    assert "extra: this.multi?.active ? this.multi.cars(eye) : null" in tour
    assert "paint(eye, dt, extra = null)" in drive and "if (car.peer || car.shared) return" in drive
    assert "const fixed = !!(o.peer || o.shared);" in wheel and "tour.multi?.onDriverDrop(car)" in wheel
    assert f"const PROTOCOL = {mp.PROTOCOL};" in multi  # page and server speak the same language
    assert "const peerCars = this.cars?.extra;" in folk
    assert "this.tour.multi?.indoorDraw(true" in inside and "this.tour.multi?.indoorDraw(false" in inside
    assert 'data-do="multi"' in hud
    assert "now - this.heardAt > SILENT" in multi  # a socket that died silently is noticed


# ── Phase 2B: Shared parked cars, indoor chamber IDs, and version check ─────


def test_parked_car_shared_new_joiner_claim_authority_and_one_per_owner(client):
    assert mp.validate_park({"x": 10, "y": 20, "h": 1.0, "f": 0.5, "c": 9, "cl": 0.4}) is not None
    assert mp.validate_park({"x": 10, "y": 20, "h": -9.0, "f": 0.5, "c": 9, "cl": 0.4}) is None  # sunk in river
    assert mp.validate_park({"x": 10, "y": 20, "h": 1.0, "f": 0.5, "c": -1, "cl": 0.4}) is None

    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}?cid=ownerCar0001") as ws_a, client.websocket_connect(f"/ws/tour/{room}?cid=friendCar002") as ws_b:
        ra, rb = Reader(ws_a), Reader(ws_b)
        ra.next_msg()
        rb.next_msg()
        ws_a.send_text(json.dumps({"t": "hello", "name": "민수", "look": 1, "cap": 6, "k": 0}))
        ws_b.send_text(json.dumps({"t": "hello", "name": "영희", "look": 2, "cap": 6, "k": 0}))
        ws_a.send_text(json.dumps({"t": "u", "x": 10, "y": 20, "h": 1.0, "f": 0.2, "v": 0, "a": "idle", "c": -1}))
        ws_b.send_text(json.dumps({"t": "u", "x": 12, "y": 20, "h": 1.0, "f": 0.0, "v": 0, "a": "idle", "c": -1}))
        rb.until(lambda m: m["t"] == "join")

        # A parks car #1 (Aventador c=9) -> both A & B see 'park'
        ws_a.send_text(json.dumps({"t": "park", "x": 11, "y": 20, "h": 1.0, "f": 0.3, "c": 9, "cl": 0.25, "no": 0.08, "ti": -0.02}))
        p1_b = rb.until(lambda m: m["t"] == "park")
        assert p1_b["c"] == 9 and p1_b["cl"] == 0.25 and p1_b["no"] == 0.08

        # A parks car #2 (Porsche c=10) -> 1 per owner: car #1 is unparked, car #2 is parked
        ws_a.send_text(json.dumps({"t": "park", "x": 13, "y": 20, "h": 1.0, "f": 0.6, "c": 10, "cl": 0.77}))
        unp1 = rb.until(lambda m: m["t"] == "unpark" and m["id"] == p1_b["id"])
        p2_b = rb.until(lambda m: m["t"] == "park" and m["c"] == 10)
        assert unp1["id"] == p1_b["id"] and p2_b["cl"] == 0.77

        # Newcomer C joins AFTER car #2 was parked -> immediately receives 'park' on first 'u'
        with client.websocket_connect(f"/ws/tour/{room}?cid=newcomer0003") as ws_c:
            rc = Reader(ws_c)
            rc.next_msg()
            ws_c.send_text(json.dumps({"t": "hello", "name": "철수", "look": 3, "cap": 6, "k": 0}))
            ws_c.send_text(json.dumps({"t": "u", "x": 50, "y": 20, "h": 1.0, "f": 0.0, "v": 0, "a": "idle", "c": -1}))
            seen_c = rc.until(lambda m: m["t"] == "park" and m["id"] == p2_b["id"])
            assert seen_c["c"] == 10

            # C is 37m away -> rejected too_far
            ws_c.send_text(json.dumps({"t": "claim", "car": p2_b["id"]}))
            assert rc.until(lambda m: m["t"] == "claim") == {"t": "claim", "ok": False, "car": p2_b["id"], "reason": "too_far"}

            # C walks close, B claims first -> B wins, everyone gets unpark, C gets 'taken'
            ws_c.send_text(json.dumps({"t": "u", "x": 14, "y": 20, "h": 1.0, "f": 0.0, "v": 0, "a": "idle", "c": -1}))
            ws_b.send_text(json.dumps({"t": "claim", "car": p2_b["id"]}))
            win_b = rb.until(lambda m: m["t"] == "claim")
            assert win_b["ok"] is True and win_b["car"] == p2_b["id"] and win_b["c"] == 10 and win_b["cl"] == 0.77
            assert rc.until(lambda m: m["t"] == "unpark" and m["id"] == p2_b["id"])
            ws_c.send_text(json.dumps({"t": "claim", "car": p2_b["id"]}))
            assert rc.until(lambda m: m["t"] == "claim") == {"t": "claim", "ok": False, "car": p2_b["id"], "reason": "taken"}


def test_parked_car_pruned_after_10_min_or_nobody_nearby():
    base = mp.time.monotonic()
    room = mp.Room("testroom1234", now=base)
    pa = mp.Peer(id="a", ws=None, name="A", look=0, cid="cidA1234")  # type: ignore[arg-type]
    pb = mp.Peer(id="b", ws=None, name="B", look=1, cid="cidB1234")  # type: ignore[arg-type]
    room.add_peer(pa)
    room.add_peer(pb)
    room.update_state(pa, mp.validate_update({"x": 0, "y": 0, "h": 1, "f": 0, "v": 0, "a": "idle", "c": -1}))
    room.update_state(pb, mp.validate_update({"x": 10, "y": 0, "h": 1, "f": 0, "v": 0, "a": "idle", "c": -1}))

    car = room.park_car(pa, mp.validate_park({"x": 2, "y": 0, "h": 1, "f": 0, "c": 8, "cl": 0.5}), now=base)
    assert car is not None and car.id in room.parked
    assert room.prune_parked(now=base + mp.PARK_TTL - 1) == 0
    assert room.prune_parked(now=base + mp.PARK_TTL) == 1
    assert not room.parked

    # Re-park and move everyone beyond PARK_NEAR_RADIUS -> pruned because nobody is nearby
    car2 = room.park_car(pa, mp.validate_park({"x": 2, "y": 0, "h": 1, "f": 0, "c": 8, "cl": 0.5}), now=mp.time.monotonic())
    assert car2 is not None
    room.update_state(pa, mp.validate_update({"x": 500, "y": 0, "h": 1, "f": 0, "v": 5, "a": "run", "c": -1}))
    assert car2.id in room.parked  # pb is still at x=10
    room.update_state(pb, mp.validate_update({"x": 520, "y": 0, "h": 1, "f": 0, "v": 5, "a": "run", "c": -1}))
    assert car2.id not in room.parked


def test_indoor_room_id_validation_and_relay(client):
    for good in ("", "a:10,-150:0", "a:10,-150:1501:0", "a:-111,-145:lift", "s:adventure:0", "s:seoulsky:1", "s:sixtythree:lift"):
        u = mp.validate_update({"x": 0, "y": 0, "h": 1, "f": 0, "v": 0, "a": "idle", "c": -1, "rm": good})
        assert u is not None and u["rm"] == good
    for bad in ("<script>", "a" * 45, "space in name", 123):
        assert mp.validate_update({"x": 0, "y": 0, "h": 1, "f": 0, "v": 0, "a": "idle", "c": -1, "rm": bad}) is None

    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}") as ws_a, client.websocket_connect(f"/ws/tour/{room}") as ws_b:
        ra, rb = Reader(ws_a), Reader(ws_b)
        w_a, _ = ra.next_msg(), rb.next_msg()
        ws_a.send_text(json.dumps({"t": "hello", "name": "로비", "look": 1, "cap": 6, "k": 0}))
        ws_b.send_text(json.dumps({"t": "hello", "name": "구경", "look": 2, "cap": 6, "k": 0}))
        ws_a.send_text(json.dumps({"t": "u", "x": 100, "y": 200, "h": 2.0, "f": 0, "v": 0, "a": "walk", "c": -1, "rm": "s:adventure:0"}))
        ws_b.send_text(json.dumps({"t": "u", "x": 102, "y": 200, "h": 2.0, "f": 0, "v": 0, "a": "walk", "c": -1, "rm": "s:adventure:0"}))
        join_b = rb.until(lambda m: m["t"] == "join" and m["id"] == w_a["id"])
        assert join_b["rm"] == "s:adventure:0"

        # A rides to 118F of Seoul Sky -> rm updates cleanly
        ws_a.send_text(json.dumps({"t": "u", "x": 100, "y": 200, "h": 478.0, "f": 0, "v": 0, "a": "idle", "c": -1, "rm": "s:seoulsky:1"}))
        upd_b = rb.until(lambda m: m["t"] == "u" and m["id"] == w_a["id"] and m.get("rm") == "s:seoulsky:1")
        assert upd_b["rm"] == "s:seoulsky:1"


def test_only_a_page_of_another_protocol_is_asked_to_reload(client):
    room = _create_room(client)
    for query, stale in (("", False), (f"?v={mp.PROTOCOL}", False), (f"?v={mp.PROTOCOL - 1}", True), ("?v=20261226mp4", False), ("?v=%C2%B2", False)):
        with client.websocket_connect(f"/ws/tour/{room}{query}") as ws:
            w = json.loads(ws.receive_text())
            assert w["ver"] == mp.PROTOCOL and bool(w.get("stale")) is stale, query


def test_car_of_a_lost_connection_waits_and_goes_when_its_driver_is_back():
    base = mp.time.monotonic()
    room = mp.Room("testroom1234", now=base)
    drive = {"x": 0, "y": 0, "h": 1, "f": 0, "v": 9, "a": "drive", "c": 9, "cl": 0.3}
    pa = mp.Peer(id="a", ws=None, name="A", look=0, cid="cidA1234")  # type: ignore[arg-type]
    pb = mp.Peer(id="b", ws=None, name="B", look=1, cid="cidB1234")  # type: ignore[arg-type]
    room.add_peer(pa)
    room.add_peer(pb)
    room.update_state(pb, mp.validate_update({"x": 10, "y": 0, "h": 1, "f": 0, "v": 0, "a": "idle", "c": -1}))
    room.update_state(pa, mp.validate_update(drive))
    room.remove_peer("a", base)
    assert [c.c for c in room.parked.values()] == [9]  # its friend still sees the car where it was

    back = mp.Peer(id="a2", ws=None, name="A", look=0, cid="cidA1234")  # type: ignore[arg-type]
    room.add_peer(back)
    room.update_state(back, mp.validate_update({**drive, "x": 40}))
    assert not room.parked  # not the same car twice

    # A car one got out of on purpose stays, also when its owner comes back driving another one
    assert room.park_car(back, mp.validate_park({"x": 40, "y": 0, "h": 1, "f": 0, "c": 9, "cl": 0.3}))
    room.update_state(back, mp.validate_update({"x": 41, "y": 0, "h": 1, "f": 0, "v": 0, "a": "idle", "c": -1}))
    room.remove_peer("a2", base)
    again = mp.Peer(id="a3", ws=None, name="A", look=0, cid="cidA1234")  # type: ignore[arg-type]
    room.add_peer(again)
    room.update_state(again, mp.validate_update({**drive, "c": 3, "x": 42}))
    assert [c.c for c in room.parked.values()] == [9]


def test_invite_link_outlives_a_redeploy_but_not_its_week(tmp_path):
    def boot():
        return create_app(db_path=tmp_path / "keep.db", start_scheduler=False)

    with TestClient(boot()) as client:
        room = _create_room(client)
    app = boot()  # a new process: memory is empty, the key file stayed
    assert app.state.multi_hub.rooms == {}
    with TestClient(app) as client:
        with client.websocket_connect(f"/ws/tour/{room}") as ws:
            assert json.loads(ws.receive_text())["t"] == "welcome"

    key = mp.load_key(tmp_path / "multi.key")
    made = 1_798_254_000.0
    token = mp.make_token(key, made)
    assert mp.ROOM_RE.fullmatch(token)
    assert mp.token_ok(key, token, made + 6 * 86400)
    assert not mp.token_ok(key, token, made + 8 * 86400)
    assert not mp.token_ok(b"x" * 32, token, made)
    for i in (0, 13, 27):  # any changed character breaks it
        assert not mp.token_ok(key, token[:i] + ("A" if token[i] != "A" else "B") + token[i + 1:], made)


def test_reopened_rooms_stay_under_the_room_limit():
    hub = mp.RoomHub(max_rooms=2)
    links = [mp.make_token(hub.key, mp.time.time()) for _ in range(3)]
    for n, link in enumerate(links):
        assert hub.get_room(link, now=float(n)) is not None
    assert len(hub.rooms) == 2 and links[0] not in hub.rooms
    for room in hub.rooms.values():
        room.peers["x"] = object()
    assert hub.get_room(links[0], now=5.0) is None


def test_csp_names_only_its_own_sockets(client):
    policy = client.get("/api/health").headers["content-security-policy"]
    assert "connect-src 'self' ws://testserver wss://testserver;" in policy
    odd = client.get("/api/health", headers={"host": "localhost:1; script-src *"}).headers.get("content-security-policy", "")
    assert "script-src *" not in odd


# ── Phase 2C: Room text chat ───────────────────────────────────────────────


def test_chat_sanitize_truncation_and_character_rules():
    # Preserves quotes, &, <, >, and normal punctuation (not sanitize_name!)
    assert mp.sanitize_chat("안녕 '친구' & <img src=x onerror=alert(1)> \"ok\"") == "안녕 '친구' & <img src=x onerror=alert(1)> \"ok\""
    # Preserves emoji ZWJ (U+200D)
    family = "👨‍👩‍👧‍👦 같이 가요!"
    assert "\u200d" in mp.sanitize_chat(family)
    assert mp.sanitize_chat(family) == family
    # Strips newlines, tabs, control chars, and bidi override chars
    dirty = "첫줄\n둘째\r\n셋째\t\x00\x07\x1b\u202e거꾸로\u202c\u2066감춤\u2069\u200e\u200f\u061c끝"
    assert mp.sanitize_chat(dirty) == "첫줄 둘째 셋째 거꾸로감춤끝"
    assert mp.sanitize_chat("\U0001fae9") == "\U0001fae9"  # emoji newer than this Python knows
    assert mp.sanitize_chat("a\ud83d") == "a"  # half an emoji cut by the page
    # Truncates to 60 chars
    long_text = "가" * 75
    assert len(mp.sanitize_chat(long_text)) == 60
    assert mp.sanitize_chat(long_text) == "가" * 60
    # Empty / whitespace / ZWJ-only -> dropped
    assert mp.sanitize_chat("") == ""
    assert mp.sanitize_chat("   \r\n\t  ") == ""
    assert mp.sanitize_chat("\u200d\u200d") == ""
    assert mp.sanitize_chat(12345) == ""


def test_chat_room_wide_delivery_isolation_and_no_persistence(tmp_path, caplog):
    app = create_app(db_path=tmp_path / "chat.db", start_scheduler=False)
    secret_line = "반포에서 만나요! <script>x</script> & 'hi'"
    with caplog.at_level("DEBUG"):
        with TestClient(app) as client:
            room1 = _create_room(client)
            room2 = _create_room(client)
            with (
                client.websocket_connect(f"/ws/tour/{room1}") as ws_a,
                client.websocket_connect(f"/ws/tour/{room1}") as ws_b,
                client.websocket_connect(f"/ws/tour/{room2}") as ws_c,
            ):
                ra, rb, rc = Reader(ws_a), Reader(ws_b), Reader(ws_c)
                w_a, w_b, w_c = ra.next_msg(), rb.next_msg(), rc.next_msg()
                ws_a.send_text(json.dumps({"t": "hello", "name": "철수", "look": 1, "cap": 6, "k": 0}))
                ws_b.send_text(json.dumps({"t": "hello", "name": "영희", "look": 2, "cap": 6, "k": 0}))
                ws_c.send_text(json.dumps({"t": "hello", "name": "다른방", "look": 3, "cap": 6, "k": 0}))

                # Put A and B 10 km apart (far outside 320m AOI)
                ws_a.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle", "c": -1}))
                ws_b.send_text(json.dumps({"t": "u", "x": 10000, "y": 10000, "h": 0, "f": 0, "v": 0, "a": "idle", "c": -1}))

                # A sends chat -> both A (echo) and distant B receive identical seq n=1 with sender name
                ws_a.send_text(json.dumps({"t": "chat", "m": secret_line}))
                ca = ra.until(lambda m: m["t"] == "chat")
                cb = rb.until(lambda m: m["t"] == "chat")
                assert ca == {"t": "chat", "id": w_a["id"], "who": w_a["id"], "name": "철수", "m": secret_line, "n": 1}
                assert cb == ca

                # Room 2 must NEVER receive Room 1 chat (probe via a Room 2 chat and verify only its own n=1 arrives)
                ws_c.send_text(json.dumps({"t": "chat", "m": "방2글"}))
                cc = rc.until(lambda m: m["t"] == "chat")
                assert cc["id"] == w_c["id"] and cc["m"] == "방2글" and cc["n"] == 1

                # New joiner D after chat receives NO history
                with client.websocket_connect(f"/ws/tour/{room1}") as ws_d:
                    rd = Reader(ws_d)
                    w_d = rd.next_msg()
                    assert w_d["t"] == "welcome"
                    ws_d.send_text(json.dumps({"t": "hello", "name": "늦게옴", "look": 4, "cap": 6, "k": 0}))
                    ws_a.send_text(json.dumps({"t": "chat", "m": "두번째"}))
                    cd = rd.until(lambda m: m["t"] == "chat")
                    assert cd["m"] == "두번째" and cd["n"] == 2

            # Verify no message persisted in room state or server logs
            room_obj = app.state.multi_hub.rooms.get(room1)
            if room_obj is not None:
                assert secret_line not in repr(room_obj.__dict__)
            assert secret_line not in caplog.text


def test_chat_rate_limit_drops_without_disconnect_and_independent_of_position(client):
    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}") as ws:
        r = Reader(ws)
        w = r.next_msg()
        ws.send_text(json.dumps({"t": "hello", "name": "빠름", "look": 1, "cap": 6, "k": 0}))

        # Send 5 chats rapidly -> all 5 accepted
        for i in range(1, 6):
            ws.send_text(json.dumps({"t": "chat", "m": f"글{i}"}))
        got = [r.until(lambda m, i=i: m["t"] == "chat" and m.get("n") == i) for i in range(1, 6)]
        assert [g["m"] for g in got] == ["글1", "글2", "글3", "글4", "글5"]

        # 6th chat within 5s -> rejected with ok:false, socket stays open!
        ws.send_text(json.dumps({"t": "chat", "m": "여섯번째"}))
        rej = r.until(lambda m: m["t"] == "chat" and m.get("ok") is False)
        assert rej == {"t": "chat", "ok": False}

        # Position updates remain unaffected by chat rate limit
        ws.send_text(json.dumps({"t": "u", "x": 12.5, "y": -8.0, "h": 1.0, "f": 0.5, "v": 2.0, "a": "walk", "c": -1}))
        ws.send_text(json.dumps({"t": "name", "name": "그대로연결"}))
        assert w["t"] == "welcome"

    # Unit check: rate window recovers after 5s and is independent of position token bucket
    room_obj = mp.Room("r1", now=100.0)
    p = mp.Peer(id="p1", ws=None, name="테스터", look=0)  # type: ignore[arg-type]
    room_obj.add_peer(p)
    p.tokens = 0.0  # position bucket exhausted
    for k in range(5):
        assert room_obj.relay_chat(p, f"m{k}", now=100.0 + k * 0.2) is True
    assert room_obj.relay_chat(p, "overflow", now=101.0) is False
    assert p.alive is True
    assert room_obj.relay_chat(p, "after5s", now=105.1) is True


def test_chat_flood_ends_the_connection_like_any_other_flood():
    room = mp.Room("r1", now=100.0)
    p = mp.Peer(id="p1", ws=None, name="도배", look=0)  # type: ignore[arg-type]
    room.add_peer(p)
    for _ in range(mp.CHAT_LIMIT_COUNT + 3):
        room.relay_chat(p, "ㅋ", now=100.0)
    assert 0 < p.rate_strikes < mp.MAX_RATE_STRIKES  # an eager friend only gets the notice
    for _ in range(mp.MAX_RATE_STRIKES):
        room.relay_chat(p, "ㅋ", now=100.1)
    assert p.rate_strikes >= mp.MAX_RATE_STRIKES


def test_a_friend_stays_muted_over_reconnects(client):
    room = _create_room(client)
    seen = []
    for _ in range(2):
        with client.websocket_connect(f"/ws/tour/{room}?cid=friend-page-0001") as ws:
            r = Reader(ws)
            r.next_msg()
            ws.send_text(json.dumps({"t": "chat", "m": "안녕"}))
            seen.append(r.until(lambda m: m["t"] == "chat"))
    assert seen[0]["id"] != seen[1]["id"] and seen[0]["who"] == seen[1]["who"]
    assert "friend-page-0001" not in json.dumps(seen)  # the page's own secret never leaves the server


def test_chat_never_displaces_control_events_at_max_pending():
    p = mp.Peer(id="p1", ws=None, name="수신자", look=0)  # type: ignore[arg-type]

    # 1. Burst of 100 chat messages never kills socket and respects MAX_PENDING_CHAT
    for i in range(100):
        p.enqueue_event({"t": "chat", "id": "p2", "name": "수다", "m": f"hi {i}", "n": i + 1})
    assert p.alive is True
    assert len(p.pending_e) == mp.MAX_PENDING_CHAT

    # 2. Fill remaining slots up to MAX_PENDING_EVENTS with control events, then add join/gone/ride
    while len(p.pending_e) < mp.MAX_PENDING_EVENTS:
        p.enqueue_event({"t": "meta", "id": "p3", "name": "n", "look": 0})
    assert len(p.pending_e) == mp.MAX_PENDING_EVENTS
    p.enqueue_event({"t": "join", "id": "p4"})
    p.enqueue_event({"t": "gone", "id": "p5"})
    p.enqueue_event({"t": "ride", "ok": True, "driver": "p6"})
    assert p.alive is True
    types = [e["t"] for e in p.pending_e]
    assert "join" in types and "gone" in types and "ride" in types

    # 3. Queue full of non-chat events -> incoming chat is dropped without killing socket or displacing events
    p2 = mp.Peer(id="p2", ws=None, name="제어만", look=0)  # type: ignore[arg-type]
    for i in range(mp.MAX_PENDING_EVENTS):
        p2.enqueue_event({"t": "join", "id": f"u{i}"})
    p2.enqueue_event({"t": "chat", "id": "p9", "name": "x", "m": "drop me", "n": 1})
    assert p2.alive is True
    assert len(p2.pending_e) == mp.MAX_PENDING_EVENTS
    assert all(e["t"] == "join" for e in p2.pending_e)


def test_chat_client_invariants():
    from pathlib import Path

    assets = Path(__file__).resolve().parents[1] / "web_mobile" / "assets"
    gaze_js = (assets / "tour-gaze.js").read_text(encoding="utf-8")
    hud_js = (assets / "tour-hud.js").read_text(encoding="utf-8")
    multi_js = (assets / "tour-multi.js").read_text(encoding="utf-8")
    tour_js = (assets / "tour.js").read_text(encoding="utf-8")
    tour_css = (assets / "tour.css").read_text(encoding="utf-8")

    # 14. tour-gaze.js ignores INPUT/TEXTAREA so typing w/a/s/d never grabs pointer
    assert "INPUT|TEXTAREA" in gaze_js
    # 7. Hud.tags uses textContent (no innerHTML XSS sink for peer names or chat bubbles)
    tags_slice = hud_js[hud_js.index("tags(list)"):hud_js.index("show(now, legend)")]
    assert "textContent" in tags_slice and "innerHTML" not in tags_slice
    # 9-13. IME composition guard, pad.letGo, resize lock, visualViewport, scrollTo(0, 0)
    assert "isComposing" in multi_js and "keyCode === 229" in multi_js
    assert "pad?.letGo()" in multi_js
    assert "chatResizeLocked()" in multi_js and "chatResizeLocked()" in tour_js
    assert "visualViewport" in multi_js and "scrollTo(0, 0)" in multi_js
    # 12. Input font-size >= 16px to avoid iOS Safari auto-zoom
    assert ".tour-chat-input" in tour_css and "font-size: 16px" in tour_css

