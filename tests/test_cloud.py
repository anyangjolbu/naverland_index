"""The app at home on Cloudflare: its data goes in and out in one piece, and the server says when it may sleep."""

import hashlib
import io
import sqlite3
import tarfile
import threading
from contextlib import closing
from datetime import date

import pytest
from fastapi.testclient import TestClient

from server import carry, config, move, settings
from server.cloud import Keeper
from server.main import create_app
from server.scheduler import MonitorScheduler


@pytest.fixture
def home(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "ALLOWED_HOSTS", ["testserver"])

    def make(name="home"):
        return TestClient(Keeper(tmp_path / name, lambda path: create_app(path, start_scheduler=False)), base_url="http://imjang.example")

    return make


def _files(packed):
    with tarfile.open(fileobj=io.BytesIO(packed)) as tar:
        return {m.name: tar.extractfile(m).read() for m in tar.getmembers()}


def _price(client):
    return client.get("/api/settings").json()["alerts"]["max_price"]


def test_all_files_go_through_the_pack(db_path, tmp_path):
    with closing(sqlite3.connect(db_path)) as open_one:  # what is still in the -wal file has to come along
        open_one.execute("PRAGMA journal_mode=WAL")
        open_one.execute("INSERT INTO settings (key, value) VALUES ('here', '1')")
        open_one.commit()
        (tmp_path / "multi.key").write_text("k")
        (tmp_path / "other.txt").write_text("not ours")
        packed = carry.pack(tmp_path)
    assert set(_files(packed)) == {"app.db", "multi.key"}
    assert sorted(carry.unpack(tmp_path / "new", packed)) == ["app.db", "multi.key"]
    with closing(sqlite3.connect(tmp_path / "new" / "app.db")) as conn:
        assert conn.execute("SELECT value FROM settings WHERE key = 'here'").fetchone() == ("1",)


def test_a_broken_pack_changes_nothing(db_path, tmp_path):
    before = db_path.read_bytes()
    whole = carry.pack(tmp_path)
    for broken in (b"", b"nonsense", whole[: len(whole) // 2]):
        with pytest.raises(carry.CarryError):
            carry.unpack(tmp_path, broken)
    out = io.BytesIO()
    with tarfile.open(fileobj=out, mode="w:gz") as tar:
        member = tarfile.TarInfo("app.db")
        member.size = 5000
        tar.addfile(member, io.BytesIO(b"x" * 5000))
    with pytest.raises(carry.CarryError):
        carry.unpack(tmp_path, out.getvalue())
    assert db_path.read_bytes() == before and not list(tmp_path.glob("tmp*"))


def test_a_changed_home_moves_on_with_its_data(home):
    with home() as first:
        assert first.get("/api/settings").status_code == 503  # nothing is answered before the data is there
        assert first.get("/_home/status").json()["ready"] is False
        came = first.put("/_home/state", content=b"").json()["version"]
        assert first.put("/_home/state", content=b"").status_code == 409
        assert first.put("/api/settings", json={"alerts": {"max_price": 230000}}).status_code == 200
        now = first.get("/_home/status").json()
        assert now["version"] != came and not now["busy"]
        given = first.get("/_home/state")
        assert given.headers["x-home-version"] == first.get("/_home/status").json()["version"]
    with home("next") as second:
        assert second.put("/_home/state", content=given.content).status_code == 200
        assert _price(second) == 230000


def test_answers_name_the_data_they_were_made_from(home):
    with home() as client:
        client.put("/_home/state", content=b"")
        one = client.get("/api/settings").headers["x-home-version"]
        assert client.get("/api/settings").headers["x-home-version"] == one == client.get("/_home/status").json()["version"]
        assert "x-home-version" not in client.put("/api/settings", json={"alerts": {"top_n": 7}}).headers
        assert client.get("/api/settings").headers["x-home-version"] != one


def test_broken_data_starts_nothing(home):
    with home() as client:
        assert client.put("/_home/state", content=b"nonsense").status_code == 422
        assert client.get("/_home/status").json()["ready"] is False


def test_work_keeps_it_awake(db_path, monkeypatch):
    sched, inside, go = MonitorScheduler(db_path), threading.Event(), threading.Event()
    monkeypatch.setattr("server.scheduler.market_data.refresh", lambda path: (inside.set(), go.wait(5)))
    monkeypatch.setattr("server.scheduler.seoul_deals.refresh", lambda path: [])
    monkeypatch.setattr("server.scheduler.gongsi.refresh", lambda path: False)
    monkeypatch.setattr(sched, "_prepare_market", lambda: None)
    assert not sched.at_work()
    worker = threading.Thread(target=sched._update_statistics)
    worker.start()
    assert inside.wait(5) and sched.at_work()
    go.set()
    worker.join(5)
    assert not sched.at_work()


def test_only_the_key_opens_the_way_out(db_path, monkeypatch):
    monkeypatch.setattr(move, "FINGERPRINT", hashlib.sha256(b"key").hexdigest())
    with TestClient(create_app(db_path, start_scheduler=False)) as client:
        for path in ("/api/move/info", "/api/move/state"):
            assert client.get(path).status_code == client.get(path, headers={"X-Move-Key": "other"}).status_code == 404
        good = {"X-Move-Key": "key"}
        assert client.get("/api/move/info", headers=good).json()["largest"]["app.db"] > 0
        assert "app.db" in _files(client.get("/api/move/state", headers=good).content)
        monkeypatch.setattr(move, "LAST_DAY", date(2020, 1, 1))
        assert client.get("/api/move/state", headers=good).status_code == 404
