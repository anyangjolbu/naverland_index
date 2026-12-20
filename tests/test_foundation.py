from server import db, repo
from server.models import Deal, Event, Snapshot

T1, T2 = "2026-12-20T13:00:00+09:00", "2026-12-21T13:00:00+09:00"


def test_unit_types_flag_mixed_area(seeded):
    assert [(u.complex_no, u.mixed_area) for u in seeded] == [("111515", False), ("141005", True)]


def test_seeding_twice_updates_instead_of_duplicating(conn, seeded):
    again = repo.upsert_unit_type(conn, complex_no="111515", pyeong_type=25, area_min=59.9, area_max=59.96, households=1001)
    assert again == seeded[0].id
    assert len(repo.unit_types(conn)) == 2


def test_latest_snapshot_roundtrip(conn, seeded):
    ut = seeded[0].id
    repo.save_snapshot(conn, Snapshot(ut, T1, 3, 230000, 235000, {235000: 2, 230000: 1}))
    newest = Snapshot(ut, T2, 1, 228000, 228000, {228000: 1})
    repo.save_snapshot(conn, newest)
    assert repo.latest_snapshots(conn) == {ut: newest}


def test_deals_are_reported_once_even_without_a_floor(conn, seeded):
    ut = seeded[0].id
    deals = [Deal("2026-12-08", 245000, 59.96, 3), Deal("2026-12-07", 248000, 59.96, None)]
    assert repo.save_deals(conn, ut, deals, T1) == deals
    # the building number is published later: same deal, not a new one
    assert repo.save_deals(conn, ut, [Deal("2026-12-08", 245000, 59.96, 3, dong="507동"), deals[1]], T2) == []
    assert conn.execute("SELECT dong FROM deals WHERE floor = 3").fetchone()["dong"] == "507동"


def test_events_dedupe_and_roundtrip(conn, seeded):
    e = Event("new_low", seeded[0].id, T2, "new_low:1:x", price=228000, prev_price=230000, detail={"since": T1})
    assert [x.id for x in repo.add_events(conn, [e])] == [1]
    assert repo.add_events(conn, [e]) == []
    assert repo.to_event(conn.execute("SELECT * FROM events").fetchone()) == e


def test_session_rolls_back_on_error(db_path):
    try:
        with db.session(db_path) as c:
            repo.set_setting(c, "x", {"a": 1})
            raise RuntimeError
    except RuntimeError:
        pass
    with db.session(db_path) as c:
        assert repo.get_setting(c, "x", "없음") == "없음"


def test_mark_checked_keeps_chart_time(conn, seeded):
    ut = seeded[0].id
    repo.mark_checked(conn, ut, T1, chart=True)
    repo.mark_checked(conn, ut, T2)
    row = conn.execute("SELECT checked_at, chart_at FROM unit_types WHERE id = ?", (ut,)).fetchone()
    assert tuple(row) == (T2, T1)
