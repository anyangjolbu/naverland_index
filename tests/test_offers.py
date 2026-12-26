"""Asking prices noted by hand (``offers``) and how the screens show them."""

import pytest
from test_api import client, populated_db  # noqa: F401  (fixtures)

from server import db, offers, repo
from server.models import Snapshot

GOOD = {"area": "59", "price": 228000, "count": 6, "floor": "중"}


def listing(client, area="59"):
    return next(x for x in client.get(f"/api/mobile/dashboard?region=seoul&area={area}").json()["listings"] if x["complex_no"] == "111515")


def put(client, no="111515", **given):
    return client.put(f"/api/offers/{no}", json=GOOD | given)


def forget(client):
    return client.request("DELETE", "/api/offers/111515?area=59", headers={"Content-Type": "application/json"}).json()


def test_a_noted_price_becomes_the_price_in_force(client):
    before = listing(client)
    assert (before["by_hand"], before["seen_on"], before["price"]) == (None, None, 232000)

    answer = put(client)
    assert answer.status_code == 200
    today = answer.json()["noted_at"][:10]
    now = listing(client)
    assert (now["price"], now["total_count"], now["floor_type"], now["by_hand"], now["seen_on"]) == (228000, 6, "중층", today, today)
    assert now["gap_pct"] == round((228000 / 235000 - 1) * 100, 2) and now["prev_price"] == 232000
    assert now["trend"]["offer"][-1] == 22.8 and now["trend"]["supply"][-1] == 6
    assert listing(client, "84")["price"] == 295000  # the other size keeps its own

    # Every other screen that reads the prices still answers
    for path in ("/api/complexes/111515?area=59", "/api/complexes", "/api/summary", "/api/districts", "/api/status"):
        assert client.get(path).status_code == 200, path


def test_a_second_note_on_the_same_day_replaces_the_first(client, populated_db):  # noqa: F811
    put(client)
    put(client, price=227000, count=7, floor=None)
    assert (listing(client)["price"], listing(client)["total_count"]) == (227000, 7)
    with db.session(populated_db) as conn:
        assert conn.execute("SELECT COUNT(*) FROM hand_offers").fetchone()[0] == 1

    assert forget(client) == {"removed": True}
    assert forget(client) == {"removed": False}
    assert (listing(client)["price"], listing(client)["by_hand"]) == (232000, None)


@pytest.mark.parametrize(
    "given",
    [{"area": "60"}, {"price": 0}, {"price": 22.8}, {"price": True}, {"price": None}, {"count": 0}, {"count": "6"}, {"floor": "옥상"}],
)
def test_nonsense_is_refused(client, given):
    assert put(client, **given).status_code == 422
    assert listing(client)["by_hand"] is None


def test_a_complex_without_that_size_is_refused(client):
    assert put(client, no="109", area="84").status_code == 404
    assert put(client, no="nothing").status_code == 404


def test_a_price_far_from_the_last_one_is_asked_about_first(client):
    odd = put(client, price=22800)
    assert odd.status_code == 409 and "23.2억" in odd.json()["detail"]
    assert put(client, price=22800, sure=True).status_code == 200


def test_the_source_wins_once_it_was_asked_again(client, populated_db):  # noqa: F811
    put(client)
    with db.session(populated_db) as conn:
        unit = next(u for u in repo.unit_types(conn) if u.complex_no == "111515" and u.area_band == "59")
        later = "2099-01-01T09:00:00+09:00"
        repo.save_snapshot(conn, Snapshot(unit.id, later, 5, 231000, 240000, {231000: 5}, floor_type="고"))
        conn.execute("UPDATE unit_types SET checked_at = ? WHERE id = ?", (later, unit.id))
    assert (listing(client)["price"], listing(client)["by_hand"]) == (231000, None)


def test_the_last_noted_price_is_the_yardstick(populated_db):  # noqa: F811
    with db.session(populated_db) as conn:
        conn.execute("INSERT INTO hand_offers VALUES ('111515', '59', '2026-12-25', '2026-12-25T09:00:00+09:00', 100000, 3, NULL)")
        assert offers.note(conn, "111515", GOOD | {"price": 110000})["price"] == 110000
        with pytest.raises(offers.OfferError):
            offers.note(conn, "111515", GOOD)
