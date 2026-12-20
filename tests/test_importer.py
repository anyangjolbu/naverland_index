import json
from pathlib import Path

import pytest

from server import index_calc, repo
from server.importer import import_v1
from server.models import Snapshot

BACKUP = Path(__file__).resolve().parent.parent / "data" / "railway_backup_2026-12-20"


def hour(ts, mean, median, low, high, count):
    return dict(ts=ts, valid_count=count, avg_open=mean, avg_close=mean, avg_low=low, avg_high=high,
                median_open=median, median_close=median, median_low=low, median_high=high)  # fmt: skip


def day(date, mean, median):
    """The day's low and high are the extremes over its hours, which is not what we want for p25 / p75."""
    return dict(date=date, avg_open=1.0, avg_low=1.0, avg_high=99.0, avg_close=mean,
                median_open=1.0, median_low=1.0, median_high=99.0, median_close=median, hour_count=2)  # fmt: skip


@pytest.fixture
def backup(tmp_path):
    files = {
        "daily": [day("2026-05-01", 19.0, 17.5), day("2026-05-02", 20.0, 18.0), day("2026-05-03", 21.0884, 18.5)],
        "hourly": [
            hour("2026-05-01 23:00:00", 19.0, 17.5, 15.5, 23.0, 91),
            hour("2026-05-02 09:00:00", 19.5, 17.0, 15.0, 22.0, 90),
            hour("2026-05-02 23:00:00", 20.0, 18.0, 16.45, 25.4375, 94),
            hour("2026-05-03 00:00:00", 21.0, 18.2, 16.1, 24.0, 95),
            hour("2026-05-03 23:00:00", 21.0884, 18.5, 16.3, 24.5, 98),
        ],
        "district_hourly": {
            "송파구": [
                dict(ts="2026-05-02 09:00:00", avg=30.0, count=14),
                dict(ts="2026-05-02 23:00:00", avg=20.0, count=15),
                dict(ts="2026-05-03 23:00:00", avg=19.0, count=16),
            ],
            "강남구": [dict(ts="2026-05-03 23:00:00", avg=26.35, count=13)],  # starts a day later
        },
    }
    for name, content in files.items():
        (tmp_path / f"{name}.json").write_text(json.dumps(content, ensure_ascii=False), encoding="utf-8")
    return tmp_path


def dump(conn):
    return (
        [tuple(r) for r in conn.execute("SELECT * FROM index_daily ORDER BY date")],
        [tuple(r) for r in conn.execute("SELECT * FROM district_daily ORDER BY date, district")],
        repo.get_setting(conn, index_calc.V1_LEVELS),
    )


def v2_day(conn, unit_type, date, price):
    at = f"{date}T13:40:00+09:00"
    repo.save_snapshot(conn, Snapshot(unit_type, at, 1, price, price, {price: 1}))
    repo.finish_sweep(conn, repo.start_sweep(conn, "full", at), checked=2, changed=1, failed=0, at=at)


def test_import(conn, backup):
    assert import_v1(conn, backup) == 3
    total, districts, _ = dump(conn)
    assert total == [
        ("2026-05-01", 190000, 175000, 155000, 230000, 91, pytest.approx(95.0), "v1"),  # 100 is 05-02, not row one
        ("2026-05-02", 200000, 180000, 164500, 254375, 94, 100.0, "v1"),
        ("2026-05-03", 210884, 185000, 163000, 245000, 98, pytest.approx(105.442), "v1"),  # 210884 / 200000
    ]
    assert districts == [
        ("2026-05-02", "송파구", 200000, None, 15, 100.0, "v1"),
        ("2026-05-03", "강남구", 263500, None, 13, 100.0, "v1"),
        ("2026-05-03", "송파구", 190000, None, 16, pytest.approx(95.0), "v1"),
    ]


def test_importing_again_changes_nothing(conn, backup):
    import_v1(conn, backup)
    before = dump(conn)
    assert import_v1(conn, backup) == 3
    assert dump(conn) == before


def test_import_and_v2_can_come_in_any_order(conn, seeded, backup):
    ut = seeded[0].id  # 송파구
    import_v1(conn, backup)
    v2_day(conn, ut, "2026-05-03", 300000)
    index_calc.rebuild(conn, "2026-05-03")
    v2_day(conn, ut, "2026-05-04", 330000)
    index_calc.rebuild(conn, "2026-05-04")

    expected = dump(conn)
    assert [(r[0], r[1], r[6], r[7]) for r in expected[0][1:]] == [
        ("2026-05-02", 200000, 100.0, "v1"),
        ("2026-05-03", 300000, pytest.approx(105.442), "v2"),  # v1's level of that day
        ("2026-05-04", 330000, pytest.approx(115.9862), "v2"),  # + 10%
    ]
    assert [(r[0], r[5]) for r in expected[1] if r[1] == "송파구"] == [
        ("2026-05-02", 100.0), ("2026-05-03", pytest.approx(95.0)), ("2026-05-04", pytest.approx(104.5)),
    ]  # fmt: skip

    import_v1(conn, backup)  # again, now with v2 rows present
    assert dump(conn) == expected

    for table in ("index_daily", "district_daily", "settings"):  # v2 first, v1 later
        conn.execute(f"DELETE FROM {table}")
    index_calc.rebuild(conn)
    assert [r[6] for r in dump(conn)[0]] == [100.0, pytest.approx(110.0)]
    import_v1(conn, backup)
    assert dump(conn) == expected


@pytest.mark.skipif(not BACKUP.exists(), reason="the v1 export is not on this machine")
def test_the_real_backup(conn):
    assert import_v1(conn, BACKUP) == 233
    total, districts, _ = dump(conn)
    assert (len(total), total[0][0], total[-1][0]) == (233, "2026-05-02", "2026-12-20")
    assert total[0][6] == 100.0
    daily = json.loads((BACKUP / "daily.json").read_text(encoding="utf-8"))
    assert total[-1][1] == round(daily[-1]["avg_close"] * 10_000)
    assert total[-1][6] == pytest.approx(100 * daily[-1]["avg_close"] / daily[0]["avg_close"])
    assert all(p25 <= median <= p75 for _, _, median, p25, p75, *_ in total)
    assert len(districts) == 8 * 233
    assert [r[5] for r in districts if r[0] == "2026-05-02"] == [100.0] * 8
