import random
from statistics import mean

import pytest

from server import db, repo
from server.index_calc import V1_LEVELS, rebuild
from server.models import Snapshot

DISTRICT = {"A": "송파구", "B": "송파구", "C": "강남구", "D": "강남구"}


def add_complexes(conn, districts=DISTRICT):
    """One clean 59㎡ type per complex. Returns complex_no -> unit type id."""
    repo.seed_complexes(
        conn,
        [
            dict(complex_no=no, name=no, district=d, dong=None, households=100, rank=i, richgo_id=no)
            for i, (no, d) in enumerate(districts.items(), 1)
        ],
    )
    return {no: add_type(conn, no, 24, 59.9) for no in districts}


def add_type(conn, complex_no, pyeong_type, area_min):
    return repo.upsert_unit_type(
        conn, complex_no=complex_no, pyeong_type=pyeong_type, area_min=area_min, area_max=59.9, households=100
    )


def snap(conn, unit_type, day, price, time="13:40:00"):
    """price None = nothing for sale"""
    book = {price: 3} if price else {}
    repo.save_snapshot(conn, Snapshot(unit_type, f"{day}T{time}+09:00", sum(book.values()), price, price, book))


def sweep(conn, day, mode="full", error=None, time="13:50:00", started=None):
    """``day`` and ``time`` are when it finished."""
    at = f"{day}T{time}+09:00"
    sweep_id = repo.start_sweep(conn, mode, started or at)
    repo.finish_sweep(conn, sweep_id, checked=4, changed=1, failed=0, error=error, at=at)


def put_v1(conn, levels, district=None):
    for day, level in levels.items():
        if district:
            conn.execute("INSERT INTO district_daily VALUES (?, ?, 200000, NULL, 9, ?, 'v1')", (day, district, level))
        else:
            conn.execute("INSERT INTO index_daily VALUES (?, 200000, 200000, 200000, 200000, 9, ?, 'v1')", (day, level))


def dump(conn):
    """Everything rebuild is responsible for, with exact floats."""
    return (
        [tuple(r) for r in conn.execute("SELECT * FROM index_daily ORDER BY date")],
        [tuple(r) for r in conn.execute("SELECT * FROM district_daily ORDER BY date, district")],
        repo.get_setting(conn, V1_LEVELS),
    )


def levels(conn, district=None, source=None):
    if district:
        rows = conn.execute("SELECT * FROM district_daily WHERE district = ? ORDER BY date", (district,))
    else:
        rows = conn.execute("SELECT * FROM index_daily ORDER BY date")
    return {r["date"]: r["level"] for r in rows if source in (None, r["source"])}


# ── figures of one day ──────────────────────────────────────────────────────


def test_figures_of_a_day(conn):
    ids = add_complexes(conn, {**DISTRICT, "E": "강동구", "F": "강동구"})
    a2 = add_type(conn, "A", 25, 59.5)
    add_type(conn, "E", 24, 50.0)  # E's only type now mixes in 50㎡ units
    day = "2026-12-20"
    for unit_type, price in [
        (ids["A"], 200000),
        (a2, 190000),  # the cheaper type of A counts
        (ids["B"], 210000),
        (ids["C"], 300000),
        (ids["D"], 260000),
        (ids["E"], 100000),  # mixed area: left out
        (ids["F"], None),  # nothing for sale: left out
    ]:
        snap(conn, unit_type, day, price)
    sweep(conn, day, "bootstrap")

    assert rebuild(conn) == 1
    # 190000, 210000, 260000, 300000: mean 960000 / 4, p25 = 190000 + 0.75 * 20000, p75 = 260000 + 0.25 * 40000
    total, districts, _ = dump(conn)
    assert total == [(day, 240000, 235000, 205000, 270000, 4, 100.0, "v2")]
    assert districts == [
        (day, "강남구", 280000, 280000, 2, 100.0, "v2"),
        (day, "송파구", 200000, 200000, 2, 100.0, "v2"),
    ]


def test_a_day_ends_at_midnight_in_seoul(conn):
    a = add_complexes(conn, {"A": "송파구"})["A"]
    snap(conn, a, "2026-12-20", 200000, "09:00:00")
    snap(conn, a, "2026-12-20", 190000, "23:59:59")
    snap(conn, a, "2026-12-21", 180000, "00:00:00")
    sweep(conn, "2026-12-20")
    sweep(conn, "2026-12-21")
    rebuild(conn)
    assert [r[:2] for r in dump(conn)[0]] == [("2026-12-20", 190000), ("2026-12-21", 180000)]


def test_a_sweep_past_midnight_counts_for_the_day_it_finishes(conn):
    a = add_complexes(conn, {"A": "송파구"})["A"]
    snap(conn, a, "2026-12-20", 200000, "23:59:00")
    sweep(conn, "2026-12-21", time="00:03:00", started="2026-12-20T23:58:00+09:00")
    rebuild(conn)
    assert levels(conn) == {"2026-12-21": 100.0}


def test_only_days_with_a_successful_full_sweep_get_a_row(conn):
    a = add_complexes(conn, {"A": "송파구"})["A"]
    snap(conn, a, "2026-12-20", 200000)
    sweep(conn, "2026-12-20", "bootstrap")
    snap(conn, a, "2026-12-21", 210000)
    sweep(conn, "2026-12-21", "canary")
    sweep(conn, "2026-12-22", error="연속 5회 실패")
    repo.start_sweep(conn, "full", "2026-12-23T13:40:00+09:00")  # the PC went off before it finished
    # 12-24 to 12-26: PC off
    sweep(conn, "2026-12-27", "manual")
    sweep(conn, "2026-12-27", error="연속 5회 실패", time="18:10:00")  # does not undo the one before
    assert rebuild(conn) == 2
    assert levels(conn) == {"2026-12-20": 100.0, "2026-12-27": pytest.approx(105.0)}  # 210000 / 200000


def test_without_prices_v1_keeps_the_day(conn):
    put_v1(conn, {"2026-12-20": 95.0})
    assert rebuild(conn) == 0  # no sweep yet
    sweep(conn, "2026-12-20", "bootstrap")
    assert rebuild(conn, "2026-12-20") == 0  # a sweep that found nothing for sale
    assert levels(conn, source="v1") == {"2026-12-20": 95.0}


# ── the linked level ────────────────────────────────────────────────────────


def test_complexes_entering_or_leaving_do_not_move_the_level(conn):
    ids = add_complexes(conn)
    history = {
        "2026-12-20": dict(A=200000, B=300000),  # no v1, so the first day is 100
        "2026-12-21": dict(A=210000, C=900000),  # C is new; A + B: 510000 / 500000 = 1.02
        "2026-12-22": dict(A=None),  #             A leaves; B + C did not change
        "2026-12-23": dict(A=250000, B=270000),  # A is back; B + C: 1170000 / 1200000 = 0.975
        "2026-12-24": dict(A=275000),  #           A + B + C: 1445000 / 1420000
    }
    for day, changes in history.items():
        for no, price in changes.items():
            snap(conn, ids[no], day, price)
        sweep(conn, day)
    rebuild(conn)

    got = levels(conn)
    assert list(got.values()) == pytest.approx([100.0, 102.0, 102.0, 99.45, 99.45 * 1445 / 1420])
    assert got["2026-12-22"] == got["2026-12-21"]  # exactly, not just nearly
    assert [r[1] for r in dump(conn)[0]] == [250000, 470000, 600000, 473333, 481667]  # the mean does jump


def test_handover_takes_the_v1_level_of_the_same_day(conn):
    ids = add_complexes(conn)
    put_v1(conn, {"2026-05-02": 100.0, "2026-12-19": 94.0, "2026-12-20": 95.0, "2026-12-21": 96.0})
    put_v1(conn, {"2026-12-19": 88.0, "2026-12-20": 90.0}, "송파구")
    for no, price in dict(A=300000, B=500000, C=700000).items():
        snap(conn, ids[no], "2026-12-20", price)
    sweep(conn, "2026-12-20", "bootstrap")
    rebuild(conn, "2026-12-20")
    snap(conn, ids["A"], "2026-12-20", 100000, "18:15:00")  # again that day, when the v1 row is already gone
    sweep(conn, "2026-12-20", time="18:20:00")
    rebuild(conn, "2026-12-20")
    snap(conn, ids["A"], "2026-12-22", 160000)
    sweep(conn, "2026-12-22")
    rebuild(conn, "2026-12-22")

    # A, B, C on 12-20: 100000, 500000, 700000. The mean has nothing to do with v1's 200000, the level carries over.
    assert dump(conn)[0][2] == ("2026-12-20", 433333, 500000, 300000, 600000, 3, 95.0, "v2")
    # 12-22: 1360000 / 1300000 in total, 660000 / 600000 in 송파구, nothing in 강남구, which v1 did not have.
    # v1's own 12-21 is dropped: from the first v2 day on there are only v2 rows.
    assert levels(conn, source="v1") == {"2026-05-02": 100.0, "2026-12-19": 94.0}
    assert levels(conn, source="v2") == {"2026-12-20": 95.0, "2026-12-22": pytest.approx(95 * 136 / 130)}
    assert levels(conn, "송파구") == {"2026-12-19": 88.0, "2026-12-20": 90.0, "2026-12-22": pytest.approx(99.0)}
    assert levels(conn, "강남구") == {"2026-12-20": 100.0, "2026-12-22": 100.0}


def test_handover_after_a_gap_takes_the_last_v1_level(conn):
    a = add_complexes(conn, {"A": "송파구"})["A"]
    put_v1(conn, {"2026-12-19": 94.0, "2026-12-20": 95.0})
    snap(conn, a, "2026-12-23", 400000)
    sweep(conn, "2026-12-23", "bootstrap")
    rebuild(conn)
    assert levels(conn) == {"2026-12-19": 94.0, "2026-12-20": 95.0, "2026-12-23": 95.0}


def test_district_without_prices_skips_the_day_and_resumes_from_its_own_last_one(conn):
    ids = add_complexes(conn)
    for day, c in [("2026-12-20", 400000), ("2026-12-21", None), ("2026-12-22", 440000)]:
        snap(conn, ids["A"], day, 200000)
        snap(conn, ids["C"], day, c)
        sweep(conn, day)
        rebuild(conn, day)
    assert levels(conn, "강남구") == {"2026-12-20": 100.0, "2026-12-22": pytest.approx(110.0)}
    # in the total, C had no price on the previous index day, so it does not count on 12-22
    assert levels(conn) == {"2026-12-20": 100.0, "2026-12-21": 100.0, "2026-12-22": 100.0}


# ── full, repeated and incremental rebuilds agree ───────────────────────────

# v1 kept running for a while after the first v2 day; 송파구 is missing in it
V1 = {f"2026-12-{d:02}": 90 + d / 7 for d in range(1, 13)}
V1_GANGNAM = {day: level / 2 for day, level in V1.items()}


def random_steps(rng):
    """Four weeks of an unreliable PC, in order of time.

    ("snap", day, time, complex, price) or ("sweep", day, time, mode, error)
    """
    steps = []
    for d in range(4, 31):
        if rng.random() < 0.3:
            continue  # PC off
        day, tomorrow = f"2026-12-{d:02}", f"2026-12-{d + 1:02}"
        for hour in ("09", "13", "18", "23"):
            if rng.random() < 0.4:
                continue
            for no in DISTRICT:
                if rng.random() < 0.5:
                    price = None if rng.random() < 0.3 else rng.randint(150, 400) * 1000
                    steps.append(("snap", day, f"{hour}:58:00", no, price))
            finished = (tomorrow, "00:03:00") if hour == "23" else (day, f"{hour}:59:00")
            error = "중단" if rng.random() < 0.2 else None  # what was stored before the failure stays
            steps.append(("sweep", *finished, rng.choice(["canary", "full", "full", "manual"]), error))
    return steps


def play(conn, steps, after_sweep=lambda day: None):
    """Replays the steps in a new database; ``after_sweep`` is where the app rebuilds."""
    ids = add_complexes(conn)
    put_v1(conn, V1)
    put_v1(conn, V1_GANGNAM, "강남구")
    for kind, day, time, *rest in steps:
        if kind == "snap":
            snap(conn, ids[rest[0]], day, rest[1], time)
        else:
            sweep(conn, day, *rest, time)
            after_sweep(day)


def naive_levels(steps, members, v1):
    """The v2 levels straight from the definition, without a database."""
    now, closing, index_days = {}, {}, set()
    for kind, day, _, *rest in steps:
        if kind == "snap":
            now[rest[0]] = rest[1]
        elif rest[0] != "canary" and rest[1] is None:
            index_days.add(day)
        closing[day] = {no: price for no, price in now.items() if price and no in members}
    out, before = {}, None
    for day in sorted(d for d in index_days if closing[d]):
        prices = closing[day]
        if before is None:
            level = v1[max(d for d in v1 if d <= day)] if v1 else 100.0
        elif both := before.keys() & prices.keys():
            level *= mean(prices[no] for no in both) / mean(before[no] for no in both)
        out[day], before = level, prices
    return out


@pytest.mark.parametrize("seed", range(20))
def test_full_repeated_and_incremental_rebuilds_are_identical(tmp_path, seed):
    rng = random.Random(seed)
    steps = random_steps(rng)
    last_day = max(day for kind, day, *_ in steps if kind == "sweep")

    def database(name):
        db.init_db(tmp_path / name)
        return db.session(tmp_path / name)

    with database("full") as conn:
        play(conn, steps)
        rebuild(conn)
        expected = dump(conn)
        v2 = levels(conn, source="v2")
        assert len(set(v2.values())) > 3
        assert v2 == pytest.approx(naive_levels(steps, "ABCD", V1))
        assert levels(conn, "강남구", "v2") == pytest.approx(naive_levels(steps, "CD", V1_GANGNAM))
        assert levels(conn, "송파구", "v2") == pytest.approx(naive_levels(steps, "AB", {}))
        assert levels(conn, source="v1") == {d: level for d, level in V1.items() if d < min(v2)}
        for since in (None, "2026-01-01", f"2026-12-{rng.randint(4, 31):02}", last_day, "2027-01-01"):
            rebuild(conn, since)
            assert dump(conn) == expected

    with database("after_every_sweep") as conn:
        play(conn, steps, lambda day: rebuild(conn, day))
        assert dump(conn) == expected
        rebuild(conn)
        assert dump(conn) == expected

    with database("most_rebuilds_missed") as conn:  # the app was closed between the sweep and the rebuild
        play(conn, steps, lambda day: rng.random() < 0.3 and rebuild(conn, day))
        rebuild(conn, last_day)
        assert dump(conn) == expected
