"""Whether the listings are asked for at all: only with the source's permission (``config.COLLECT``)."""

import pytest
from fastapi.testclient import TestClient

from server import collector, config, gongsi, market, market_data, seoul_deals
from server.main import create_app
from server.scheduler import MonitorScheduler


class Untouched:
    """A source that must not be asked anything."""

    def __getattr__(self, name):
        raise AssertionError(f"asked for {name}")


@pytest.fixture
def quiet(monkeypatch):
    """No statistics from the network and no long calculations."""
    done = []
    monkeypatch.setattr(market_data, "refresh", lambda path: done.append("statistics"))
    monkeypatch.setattr(seoul_deals, "refresh", lambda path: done.append("deals") or [])
    monkeypatch.setattr(market, "prepare", lambda path: done.append("market"))
    monkeypatch.setattr(gongsi, "refresh", lambda path: done.append("gongsi"))
    return done


def test_without_permission_nothing_is_asked(db_path, seeded, conn, quiet, monkeypatch):
    conn.commit()
    monkeypatch.setattr(config, "COLLECT", False)
    asked = []
    monkeypatch.setattr(collector, "bootstrap", lambda *a, **k: asked.append("bootstrap"))
    monkeypatch.setattr(collector, "sweep", lambda *a, **k: asked.append("sweep"))
    sched = MonitorScheduler(db_path, source=Untouched())

    sched._startup_prepare()
    assert (asked, sched.trigger_manual()) == ([], False)
    assert {"statistics", "deals", "gongsi"} <= set(quiet)  # what is public still comes in
    assert sched.sweep_state()["paused"] and not sched.sweep_state()["running"]

    monkeypatch.setattr(sched, "_startup_prepare", lambda: None)
    sched.start()
    try:
        assert [j.id for j in sched._scheduler.get_jobs()] == ["statistics"]
        assert sched.next_check_at() is None
    finally:
        sched.stop()


def test_with_permission_the_checks_run_as_before(db_path, seeded, conn, quiet, monkeypatch):
    conn.commit()
    monkeypatch.setattr(config, "COLLECT", True)
    asked = []
    monkeypatch.setattr(collector, "bootstrap", lambda *a, **k: asked.append("bootstrap"))
    monkeypatch.setattr(MonitorScheduler, "_backfill_coords", lambda self, source: asked.append("coords"))
    sched = MonitorScheduler(db_path, source=Untouched())

    sched._startup_prepare()
    assert asked == ["bootstrap", "coords"] and not sched.sweep_state()["paused"]

    monkeypatch.setattr(sched, "_startup_prepare", lambda: None)
    sched.start()
    try:
        assert {j.id for j in sched._scheduler.get_jobs()} == {
            "statistics", "canary_sweep", "full_sweep_1340", "full_sweep_1810", "full_sweep_2310",
        }
        assert sched.next_check_at()
    finally:
        sched.stop()


def test_the_button_says_why_nothing_is_checked(db_path, monkeypatch):
    monkeypatch.setattr(config, "COLLECT", False)
    with TestClient(create_app(db_path=db_path, start_scheduler=False)) as client:
        answer = client.post("/api/sweep", json={})
        assert answer.status_code == 409 and "허용하지 않아" in answer.json()["detail"]
        assert client.get("/api/summary").json()["sweep"]["paused"] is True
