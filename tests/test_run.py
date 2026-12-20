"""The first start may be interrupted or find the source down; later starts must cope with both."""

import json

import pytest

import run
from server import collector, config, db, repo
from server.models import Snapshot
from server.sources.richgo import SourceError

AT = "2026-12-20T20:00:00+09:00"


@pytest.fixture
def data_dir(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    monkeypatch.setattr(config, "DB_PATH", tmp_path / "app.db")
    backup = tmp_path / "railway_backup_2026-12-20"
    backup.mkdir()
    hour = dict(ts="2026-05-02 23:00:00", avg_low=16.0, avg_high=25.0, valid_count=94)
    files = {
        "daily": [dict(date="2026-05-02", avg_close=20.0, median_close=18.0)],
        "hourly": [hour],
        "district_hourly": {"송파구": [dict(ts=hour["ts"], avg=20.0, count=15)]},
    }
    for name, content in files.items():
        (backup / f"{name}.json").write_text(json.dumps(content, ensure_ascii=False), encoding="utf-8")
    return tmp_path


def load(source, progress):
    """What a complete bootstrap leaves behind."""
    with db.session() as conn:
        if repo.latest_snapshots(conn):
            return
        repo.seed_complexes(
            conn,
            [dict(complex_no="111515", name="헬리오시티", district="송파구", dong="가락동", households=9510, rank=1, richgo_id="x")],
        )
        ut = repo.upsert_unit_type(conn, complex_no="111515", pyeong_type=25, area_min=59.9, area_max=59.9, households=1)
        repo.save_snapshot(conn, Snapshot(ut, AT, 1, 230000, 230000, {230000: 1}))
        repo.finish_sweep(conn, repo.start_sweep(conn, "bootstrap", AT), checked=1, changed=1, failed=0, at=AT)


def fail(source, progress):
    raise SourceError("리치고가 응답하지 않습니다")


def index_days():
    with db.session() as conn:
        return [tuple(r) for r in conn.execute("SELECT date, source FROM index_daily ORDER BY date")]


def test_a_failed_first_start_is_completed_by_the_next_one(data_dir, monkeypatch):
    monkeypatch.setattr(collector, "bootstrap", fail)
    with pytest.raises(SourceError):
        run.prepare_database()
    assert index_days() == []

    monkeypatch.setattr(collector, "bootstrap", load)
    run.prepare_database()
    assert index_days() == [("2026-05-02", "v1"), ("2026-12-20", "v2")]


def test_the_app_still_starts_when_the_source_is_down(data_dir, monkeypatch):
    monkeypatch.setattr(collector, "bootstrap", load)
    run.prepare_database()
    before = index_days()

    monkeypatch.setattr(collector, "bootstrap", fail)
    run.prepare_database()
    assert index_days() == before


def test_starting_without_an_old_backup(data_dir, monkeypatch):
    for f in (data_dir / "railway_backup_2026-12-20").iterdir():
        f.unlink()
    (data_dir / "railway_backup_2026-12-20").rmdir()
    monkeypatch.setattr(collector, "bootstrap", load)
    run.prepare_database()
    assert index_days() == [("2026-12-20", "v2")]
