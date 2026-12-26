"""Richgo's free server (``richgo_offers``): silent without a permit, slow with one, and gone after a refusal."""

import httpx
import pytest
from fastapi.testclient import TestClient
from test_api import populated_db  # noqa: F401  (fixture)

from server import config, db, repo, richgo_offers
from server.main import create_app
from server.scheduler import MonitorScheduler


def size(pyeong, price, count, day="2026-12-28"):
    return {"pyeong": pyeong, "sale_listings": {"count": count, "asking_min_manwon": price, "as_of": day}}


def overview(richgo_id, *sizes, **result):
    found = {"danji_id": richgo_id, "pyeongs": list(sizes)}
    return httpx.Response(200, json={"jsonrpc": "2.0", "id": 1, "result": {"structuredContent": found} | result})


class Server:
    """Answers with ``special`` for a complex, otherwise with a price for 25평 and 33평."""

    def __init__(self, **special):
        self.special, self.asked, self.waits = special, [], []

    def post(self, richgo_id):
        self.asked.append(richgo_id)
        own = self.special.get(richgo_id)
        if isinstance(own, list):
            own = own.pop(0) if own else None
        if isinstance(own, Exception):
            raise own
        own = own or overview(richgo_id, size(25, 228000, 6), size(33, 290000, 9), size(42, 400000, 1))
        own.request = httpx.Request("POST", richgo_offers.URL)
        return own

    def refresh(self, path, region="seoul"):
        return richgo_offers.refresh(region, path, self.post, self.waits.append)


@pytest.fixture
def permit(monkeypatch):
    monkeypatch.setattr(config, "RICHGO_PERMIT", "2026-12-27")


@pytest.fixture
def path(populated_db):  # noqa: F811
    with db.session(populated_db) as conn:
        conn.execute("UPDATE unit_types SET checked_at = '2026-12-24T23:15:00+09:00'")
    return populated_db


def status(path):
    with TestClient(create_app(db_path=path, start_scheduler=False)) as client:
        return client.get("/api/status").json()["richgo"]


def listing(path, area="59"):
    with TestClient(create_app(db_path=path, start_scheduler=False)) as client:
        got = client.get(f"/api/mobile/dashboard?region=seoul&area={area}").json()
    return next(x for x in got["listings"] if x["complex_no"] == "111515"), got["summary"]


def test_nothing_is_asked_without_a_permit(path, monkeypatch):
    assert config.RICHGO_PERMIT == ""  # the default
    server = Server()
    assert server.refresh(path) == 0 and server.asked == []
    assert status(path) == {"on": False, "refused": None}

    monkeypatch.setattr(MonitorScheduler, "_startup_prepare", lambda self: None)
    sched = MonitorScheduler(path)
    sched.start()
    try:
        assert [j.id for j in sched._scheduler.get_jobs()] == ["statistics"]
    finally:
        sched.stop()


def test_seoul_three_times_and_gyeonggi_once_a_day(path, permit, monkeypatch):
    monkeypatch.setattr(MonitorScheduler, "_startup_prepare", lambda self: None)
    sched = MonitorScheduler(path)
    sched.start()
    try:
        regions = [j.args[0] for j in sched._scheduler.get_jobs() if "richgo" in j.id]
        assert (regions.count("seoul"), regions.count("gyeonggi"), len(regions)) == (3, 1, 4)
        assert not sched.sweep_state()["paused"] and not sched.sweep_state()["manual"]
        assert not sched.trigger_manual()  # the old way stays shut
    finally:
        sched.stop()


def test_the_prices_reach_the_screen(path, permit):
    server = Server()
    assert server.refresh(path) == 2
    assert sorted(server.asked) == ["a1zUerj", "b2xKlm"]  # Seoul only, one call each
    assert server.waits == [richgo_offers.PAUSE] and richgo_offers.PAUSE >= 15  # 40 in 10 minutes at most

    now, summary = listing(path)
    assert (now["price"], now["total_count"], now["seen_on"], now["by_hand"], now["bookless"]) == (228000, 6, "2026-12-28", None, True)
    assert summary["checked_at"][:10] == "2026-12-28" and summary["sweep"]["paused"] is False
    assert listing(path, "84")[0]["price"] == 290000


def test_a_value_of_the_day_we_already_know_changes_nothing(path, permit):
    Server(a1zUerj=overview("a1zUerj", size(25, 200000, 1, "2026-12-24"))).refresh(path)
    now, _ = listing(path)
    assert (now["price"], now["bookless"], now["seen_on"]) == (232000, False, "2026-12-24")


def test_what_is_of_today_is_not_asked_again(path, permit, monkeypatch):
    monkeypatch.setattr(richgo_offers, "now_iso", lambda: "2026-12-28T20:10:00+09:00")
    Server().refresh(path)
    again = Server()
    assert again.refresh(path) == 0 and again.asked == []


def test_a_refusal_ends_it_until_a_new_permit(path, permit, monkeypatch):
    server = Server(a1zUerj=httpx.Response(403, text="자동 수집은 허용되지 않습니다"), b2xKlm=httpx.Response(403, text="자동 수집은 허용되지 않습니다"))
    assert server.refresh(path) == 0 and len(server.asked) == 1
    said = status(path)
    assert said["on"] is False and "403" in said["refused"]["why"] and "자동 수집" in said["refused"]["why"]

    later = Server()
    assert later.refresh(path) == 0 and later.asked == []
    monkeypatch.setattr(config, "RICHGO_PERMIT", "2027-01-05")
    assert later.refresh(path) == 2


def test_too_many_requests_wait_as_long_as_they_say(path, permit):
    busy = httpx.Response(429, headers={"Retry-After": "42"})
    server = Server(a1zUerj=[busy], b2xKlm=[busy])
    assert server.refresh(path) == 2 and server.waits.count(42) == 2

    for stop in ([busy, busy], [httpx.Response(429)], [httpx.Response(429, headers={"Retry-After": "7200"})]):
        with db.session(path) as conn:
            conn.execute("DELETE FROM richgo_offers")
            repo.set_setting(conn, richgo_offers.ASKED, {})
        server = Server(a1zUerj=list(stop), b2xKlm=list(stop))
        assert server.refresh(path) == 0 and len(set(server.asked)) == 1  # the run ends there
        assert status(path) == {"on": True, "refused": None}  # the next one may try again


@pytest.mark.parametrize(
    "odd",
    [
        httpx.ConnectError("no way"),
        httpx.Response(502),
        httpx.Response(200, text="<html>"),
        overview("another"),
        overview("a1zUerj", isError=True),
        overview("a1zUerj", size(25, 228000, 6, "yesterday")),
        overview("a1zUerj", {"pyeong": 25, "sale_listings": None}, size(33, None, 3), size(42, 0, 0)),
    ],
    ids=["no line", "502", "a page", "another complex", "an error", "no date", "no listings"],
)
def test_an_odd_answer_leaves_the_last_price(path, permit, odd):
    Server(a1zUerj=odd).refresh(path)
    assert listing(path)[0]["price"] == 232000
    assert status(path)["on"] is True
