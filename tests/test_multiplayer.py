"""Tests for 3D Tour Phase 1 multiplayer server: invite-only rooms, validation, AOI, and limits."""

from __future__ import annotations

import json
import math

import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from server import multiplayer as mp
from server.main import create_app


@pytest.fixture
def client(tmp_path):
    app = create_app(db_path=tmp_path / "mp.db", start_scheduler=False)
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

    # Reject out-of-range coordinates, NaN/Inf, booleans, bad actions, bad car kinds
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


# ── Invite-only rooms & WebSocket security ──────────────────────────────────


def test_invite_only_rejects_unknown_or_invalid_rooms(client):
    # No public listing endpoint exists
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


# ── Two peers: sync, AOI proximity filtering, disconnect & reconnect ────────


def test_two_nearby_peers_see_each_other_and_move(client):
    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}") as ws_a, client.websocket_connect(f"/ws/tour/{room}") as ws_b:
        w_a = json.loads(ws_a.receive_text())
        w_b = json.loads(ws_b.receive_text())
        assert w_a["t"] == "welcome" and w_b["t"] == "welcome"
        assert w_a["id"] != w_b["id"]
        # ws_a gets count=2 after ws_b joins
        cnt = json.loads(ws_a.receive_text())
        assert cnt == {"t": "count", "n": 2}

        ws_a.send_text(json.dumps({"t": "hello", "name": "민수", "look": 2, "cap": 6}))
        ws_b.send_text(json.dumps({"t": "hello", "name": "영희", "look": 5, "cap": 6}))

        # A announces at (10, 20), B announces 15m away at (25, 20)
        ws_a.send_text(json.dumps({"t": "u", "x": 10, "y": 20, "h": 1.0, "f": 0.5, "v": 0.0, "a": "idle", "c": -1}))
        ws_b.send_text(json.dumps({"t": "u", "x": 25, "y": 20, "h": 1.0, "f": -1.2, "v": 3.5, "a": "walk", "c": -1}))

        # Both receive each other's join snapshot with name, position, facing, and action
        join_for_b = json.loads(ws_b.receive_text())
        join_for_a = json.loads(ws_a.receive_text())
        assert join_for_b["t"] == "join" and join_for_b["id"] == w_a["id"] and join_for_b["name"] == "민수"
        assert join_for_a["t"] == "join" and join_for_a["id"] == w_b["id"] and join_for_a["name"] == "영희"
        assert join_for_a["a"] == "walk" and join_for_a["x"] == 25

        # Subsequent state update relays as compact 'u' frame
        ws_a.send_text(json.dumps({"t": "u", "x": 14.5, "y": 22.0, "h": 1.5, "f": 1.1, "v": 6.4, "a": "run", "c": -1}))
        upd = json.loads(ws_b.receive_text())
        assert upd["t"] == "u" and upd["id"] == w_a["id"] and upd["x"] == 14.5 and upd["a"] == "run"

        # Name change relays via 'meta'
        ws_a.send_text(json.dumps({"t": "name", "name": "반포킹"}))
        meta = json.loads(ws_b.receive_text())
        assert meta == {"t": "meta", "id": w_a["id"], "name": "반포킹", "look": 2}


def test_aoi_filters_distant_peers_and_sends_join_gone_across_seoul(client):
    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}") as ws_a, client.websocket_connect(f"/ws/tour/{room}") as ws_b:
        w_a = json.loads(ws_a.receive_text())
        w_b = json.loads(ws_b.receive_text())
        assert json.loads(ws_a.receive_text()) == {"t": "count", "n": 2}

        ws_a.send_text(json.dumps({"t": "hello", "name": "반포", "look": 1, "cap": 6}))
        ws_b.send_text(json.dumps({"t": "hello", "name": "마포", "look": 2, "cap": 6}))

        # Banpo (0, 0) vs Mapo (-4800, 3200): far beyond 320m AOI
        ws_a.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
        ws_b.send_text(json.dumps({"t": "u", "x": -4800, "y": 3200, "h": 12, "f": 0, "v": 2, "a": "walk"}))

        # Move B within Mapo still far away -> A should NOT receive anything before B comes close
        ws_b.send_text(json.dumps({"t": "u", "x": -4790, "y": 3205, "h": 12, "f": 0.2, "v": 2, "a": "walk"}))

        # Now B moves to (200, 0) — inside 320m AOI!
        ws_b.send_text(json.dumps({"t": "u", "x": 200, "y": 0, "h": 0, "f": 0.4, "v": 5, "a": "run"}))
        msg_a = json.loads(ws_a.receive_text())
        msg_b = json.loads(ws_b.receive_text())
        assert msg_a["t"] == "join" and msg_a["id"] == w_b["id"] and msg_a["x"] == 200
        assert msg_b["t"] == "join" and msg_b["id"] == w_a["id"] and msg_b["x"] == 0

        # Hysteresis check: moving to 340m (between 320m enter and 360m leave) stays visible as 'u'
        ws_b.send_text(json.dumps({"t": "u", "x": 340, "y": 0, "h": 0, "f": 0.4, "v": 5, "a": "run"}))
        stay = json.loads(ws_a.receive_text())
        assert stay["t"] == "u" and stay["id"] == w_b["id"] and stay["x"] == 340

        # Moving past 360m leave radius (400m) sends 'gone' to both
        ws_b.send_text(json.dumps({"t": "u", "x": 400, "y": 0, "h": 0, "f": 0.4, "v": 5, "a": "run"}))
        gone_a = json.loads(ws_a.receive_text())
        gone_b = json.loads(ws_b.receive_text())
        assert gone_a == {"t": "gone", "id": w_b["id"]}
        assert gone_b == {"t": "gone", "id": w_a["id"]}


def test_disconnect_sends_gone_and_room_allows_reconnect(client):
    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}") as ws_a:
        w_a = json.loads(ws_a.receive_text())
        ws_a.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))

        with client.websocket_connect(f"/ws/tour/{room}") as ws_b:
            w_b = json.loads(ws_b.receive_text())
            assert json.loads(ws_a.receive_text()) == {"t": "count", "n": 2}
            ws_b.send_text(json.dumps({"t": "u", "x": 5, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            assert json.loads(ws_a.receive_text())["t"] == "join"
            assert json.loads(ws_b.receive_text())["t"] == "join"

        # After B closes, A receives gone + count=1
        msgs = [json.loads(ws_a.receive_text()), json.loads(ws_a.receive_text())]
        assert {"t": "gone", "id": w_b["id"]} in msgs
        assert {"t": "count", "n": 1} in msgs

        # B reconnects to the exact same invite room and reappears
        with client.websocket_connect(f"/ws/tour/{room}") as ws_b2:
            w_b2 = json.loads(ws_b2.receive_text())
            assert w_b2["t"] == "welcome" and w_b2["count"] == 2
            assert json.loads(ws_a.receive_text()) == {"t": "count", "n": 2}
            ws_b2.send_text(json.dumps({"t": "u", "x": 6, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            rejoin = json.loads(ws_a.receive_text())
            assert rejoin["t"] == "join" and rejoin["id"] == w_b2["id"]
            assert json.loads(ws_b2.receive_text())["id"] == w_a["id"]


def test_oversized_and_bad_frames_are_rejected_and_eventually_close(client):
    room = _create_room(client)
    with client.websocket_connect(f"/ws/tour/{room}") as ws:
        assert json.loads(ws.receive_text())["t"] == "welcome"
        # Send MAX_BAD_FRAMES oversized frames -> server closes with 4400
        huge = "x" * (mp.MAX_MSG_BYTES + 20)
        for _ in range(mp.MAX_BAD_FRAMES):
            ws.send_text(huge)
        with pytest.raises(WebSocketDisconnect) as exc:
            ws.receive_text()
        assert exc.value.code == mp.CLOSE_BAD_FRAME


def test_room_capacity_and_client_cap_enforced(tmp_path):
    app = create_app(db_path=tmp_path / "cap.db", start_scheduler=False)
    app.state.multi_hub.max_players = 3
    with TestClient(app) as client:
        room = client.post("/api/multi/room", json={}).json()["room"]

        with (
            client.websocket_connect(f"/ws/tour/{room}") as ws1,
            client.websocket_connect(f"/ws/tour/{room}") as ws2,
            client.websocket_connect(f"/ws/tour/{room}") as ws3,
        ):
            # Drain welcomes & count notices
            assert json.loads(ws1.receive_text())["t"] == "welcome"
            assert json.loads(ws2.receive_text())["t"] == "welcome"
            assert json.loads(ws3.receive_text())["t"] == "welcome"
            for _ in range(2):
                assert json.loads(ws1.receive_text())["t"] == "count"
            assert json.loads(ws2.receive_text())["t"] == "count"

            # 4th player rejected with CLOSE_ROOM_FULL
            with client.websocket_connect(f"/ws/tour/{room}") as ws4:
                with pytest.raises(WebSocketDisconnect) as exc:
                    ws4.receive_text()
                assert exc.value.code == mp.CLOSE_ROOM_FULL

            # Client 1 requests cap=1 (simulating constrained device): only closest peer (ws2 at 10m, not ws3 at 50m)
            ws1.send_text(json.dumps({"t": "hello", "name": "폰", "look": 0, "cap": 1}))
            ws1.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            ws3.send_text(json.dumps({"t": "u", "x": 50, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            first_seen = json.loads(ws1.receive_text())
            assert first_seen["t"] == "join" and first_seen["x"] == 50

            # Closer peer ws2 arrives at 10m -> ws1 evicts 50m peer ('gone') and adds 10m peer ('join')
            ws2.send_text(json.dumps({"t": "u", "x": 10, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            evict = json.loads(ws1.receive_text())
            closer = json.loads(ws1.receive_text())
            assert evict == {"t": "gone", "id": first_seen["id"]}
            assert closer["t"] == "join" and closer["x"] == 10


def test_reconnect_with_same_cid_evicts_half_open_zombie_even_when_full(tmp_path):
    app = create_app(db_path=tmp_path / "cid.db", start_scheduler=False)
    app.state.multi_hub.max_players = 2
    with TestClient(app) as client:
        room = client.post("/api/multi/room", json={}).json()["room"]
        with (
            client.websocket_connect(f"/ws/tour/{room}?cid=clientA12345") as ws_a,
            client.websocket_connect(f"/ws/tour/{room}?cid=clientB12345") as ws_b_old,
        ):
            w_a = json.loads(ws_a.receive_text())
            w_b_old = json.loads(ws_b_old.receive_text())
            assert json.loads(ws_a.receive_text()) == {"t": "count", "n": 2}
            ws_a.send_text(json.dumps({"t": "u", "x": 0, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            ws_b_old.send_text(json.dumps({"t": "u", "x": 5, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
            assert json.loads(ws_a.receive_text())["id"] == w_b_old["id"]
            assert json.loads(ws_b_old.receive_text())["id"] == w_a["id"]

            # B reconnects with the SAME cid while old socket is still half-open in a full 2/2 room
            with client.websocket_connect(f"/ws/tour/{room}?cid=clientB12345") as ws_b_new:
                w_b_new = json.loads(ws_b_new.receive_text())
                assert w_b_new["t"] == "welcome" and w_b_new["count"] == 2
                # A receives gone for old zombie + count updates cleanly
                seen = [json.loads(ws_a.receive_text()), json.loads(ws_a.receive_text()), json.loads(ws_a.receive_text())]
                assert {"t": "gone", "id": w_b_old["id"]} in seen
                assert {"t": "count", "n": 2} in seen
                ws_b_new.send_text(json.dumps({"t": "u", "x": 6, "y": 0, "h": 0, "f": 0, "v": 0, "a": "idle"}))
                rejoin = json.loads(ws_a.receive_text())
                assert rejoin["t"] == "join" and rejoin["id"] == w_b_new["id"]
                assert json.loads(ws_b_new.receive_text())["id"] == w_a["id"]


def test_client_multiplayer_invariants():
    from server.config import WEB_MOBILE_DIR

    assets = WEB_MOBILE_DIR / "assets"
    multi = (assets / "tour-multi.js").read_text(encoding="utf-8")
    tour = (assets / "tour.js").read_text(encoding="utf-8")
    hud = (assets / "tour-hud.js").read_text(encoding="utf-8")
    assert "PEER_CAP = [4, 6, 10, 16]" in multi
    assert 'startsWith("m.")' not in multi and "HELD_PARTS" in multi
    assert "this.multi?.tick(dt)" in tour and "if (this.multi?.active) this.multi.collect(" in tour
    assert 'data-do="multi"' in hud
    assert "now - this.heardAt > SILENT" in multi  # a socket that died silently is noticed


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
