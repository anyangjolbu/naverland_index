"""API, mobile dashboard, security middleware, and v1 SQLite importer tests."""

from __future__ import annotations

import sqlite3
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from server import config, db, importer, index_calc, repo
from server.main import create_app
from server.models import Deal, Snapshot


AT1 = "2026-12-19T13:00:00+09:00"
AT2 = "2026-12-20T18:00:00+09:00"


@pytest.fixture
def populated_db(tmp_path: Path) -> Path:
    path = tmp_path / "app.db"
    db.init_db(path)
    with db.session(path) as conn:
        repo.seed_complexes(
            conn,
            [
                dict(
                    complex_no="111515",
                    name="헬리오시티",
                    district="송파구",
                    dong="가락동",
                    households=9510,
                    rank=1,
                    richgo_id="a1zUerj",
                    lat=37.4979,
                    lng=127.1072,
                ),
                dict(
                    complex_no="109",
                    name="반포자이",
                    district="서초구",
                    dong="반포동",
                    households=3410,
                    rank=2,
                    richgo_id="b2xKlm",
                    lat=37.5072,
                    lng=127.0116,
                ),
            ],
        )
        ut1 = repo.upsert_unit_type(conn, complex_no="111515", pyeong_type=25, area_min=59.96, area_max=59.96, households=1000)
        ut2 = repo.upsert_unit_type(conn, complex_no="109", pyeong_type=25, area_min=59.98, area_max=59.98, households=500)

        repo.save_snapshot(conn, Snapshot(ut1, AT1, 3, 240000, 245000, {240000: 1, 245000: 2}, floor_type="중"))
        repo.save_snapshot(conn, Snapshot(ut1, AT2, 4, 232000, 240000, {232000: 1, 240000: 2, 245000: 1}, floor_type="고"))
        repo.save_snapshot(conn, Snapshot(ut2, AT2, 2, 315000, 320000, {315000: 1, 320000: 1}, floor_type="1"))

        repo.save_deals(
            conn,
            ut1,
            [
                Deal("2026-11-15", 236000, 59.96, 12, "101"),
                Deal("2026-12-10", 235000, 59.96, 18, "205"),
            ],
            AT2,
        )
        conn.executemany(
            "INSERT OR REPLACE INTO monthly_prices (unit_type_id, ym, sise, jeonse, offer_min) VALUES (?, ?, ?, ?, ?)",
            [
                (ut1, "2026-09", 238000, 120000, 241000),
                (ut1, "2026-10", 237000, 121000, 240000),
                (ut1, "2026-11", 236000, 121000, 238000),
                (ut1, "2026-12", 235000, 122000, 232000),
            ],
        )
        conn.executemany(
            "INSERT OR REPLACE INTO listing_counts (unit_type_id, date, sale, jeonse, rent) VALUES (?, ?, ?, ?, ?)",
            [
                (ut1, "2026-12-10", 3, 2, 0),
                (ut1, "2026-12-19", 3, 2, 0),
                (ut1, "2026-12-20", 4, 2, 0),
            ],
        )
        conn.execute("UPDATE unit_types SET chart_at = ?", (AT2,))
        repo.finish_sweep(conn, repo.start_sweep(conn, "full", AT2), checked=2, changed=1, failed=0, at=AT2)
        index_calc.rebuild(conn)
    return path


@pytest.fixture
def client(populated_db: Path):
    app = create_app(db_path=populated_db, start_scheduler=False)
    with TestClient(app) as c:
        yield c


def test_health_and_status(client: TestClient):
    r1 = client.get("/api/health")
    assert r1.status_code == 200
    assert r1.json()["ok"] is True

    r2 = client.get("/api/status")
    assert r2.status_code == 200
    body = r2.json()
    assert body["ok"] is True
    assert "bootstrap" in body
    assert body["index"]["valid_count"] == 2


def test_mobile_dashboard_shape_and_fields(client: TestClient):
    r = client.get("/api/mobile/dashboard")
    assert r.status_code == 200
    data = r.json()
    assert len(data["listings"]) == 2
    assert len(data["spotlight"]) >= 1

    helio = next(x for x in data["listings"] if x["complex_no"] == "111515")
    assert helio["floor_type"] == "고층"
    assert helio["lat"] == pytest.approx(37.4979)
    assert helio["lng"] == pytest.approx(127.1072)
    assert helio["price"] == 232000
    assert helio["prev_price"] == 240000
    assert len(helio["trend"]["dates"]) == 12
    assert all("/" in d and len(d) == 5 for d in helio["trend"]["dates"])
    assert len(helio["trend"]["offer"]) == 12
    assert len(helio["trend"]["deal"]) == 12
    assert len(helio["trend"]["supply"]) == 12
    assert len(helio["trend"]["vol"]) == 12
    assert helio["book"][0]["price"] == 232000

    banpo = next(x for x in data["listings"] if x["complex_no"] == "109")
    assert banpo["floor_type"] == "저층"
    assert banpo["floor_label"] == "1층"


def test_watch_toggle_persists(client: TestClient):
    r1 = client.post("/api/watch/111515", json={})
    assert r1.status_code == 200
    assert r1.json() == {"complex_no": "111515", "watched": True, "count": 1}

    dash = client.get("/api/mobile/dashboard").json()
    helio = next(x for x in dash["listings"] if x["complex_no"] == "111515")
    assert helio["watched"] is True

    r2 = client.post("/api/watch/111515", json={})
    assert r2.status_code == 200
    assert r2.json()["watched"] is False


def test_frontend_routes_and_static_assets(client: TestClient):
    home = client.get("/")
    assert home.status_code == 200
    assert "/mobile/assets/app.js" in home.text
    assert "default-src 'self'" in home.headers["content-security-policy"]

    desktop = client.get("/desktop")
    assert desktop.status_code == 200

    map_img = client.get("/mobile/assets/seoul_map.webp")
    assert map_img.status_code == 200
    assert len(map_img.content) > 10_000

    font = client.get("/assets/fonts/PretendardVariable.woff2")
    assert font.status_code == 200


def test_security_middleware_host_and_csrf(populated_db: Path, monkeypatch):
    app = create_app(db_path=populated_db, start_scheduler=False)
    with TestClient(app) as c:
        # Unknown host blocked when not on Railway
        monkeypatch.setattr(config, "IS_RAILWAY", False)
        monkeypatch.setattr(config, "HOST", "127.0.0.1")
        assert c.get("/api/status", headers={"Host": "evil.example.com"}).status_code == 403

        # Missing JSON content-type on POST -> 415
        assert c.post("/api/watch/111515", content="x", headers={"Content-Type": "text/plain"}).status_code == 415

        # Cross-origin POST -> 403
        assert (
            c.post(
                "/api/watch/111515",
                json={},
                headers={"Host": "127.0.0.1:5959", "Origin": "https://evil.example.com"},
            ).status_code
            == 403
        )

        # Railway hosts + healthcheck allowed on Railway
        monkeypatch.setattr(config, "IS_RAILWAY", True)
        assert c.get("/api/status", headers={"Host": "healthcheck.railway.app"}).status_code == 200
        assert c.get("/api/status", headers={"Host": "naverlandindex-production.up.railway.app"}).status_code == 200
        assert (
            c.post(
                "/api/watch/111515",
                json={},
                headers={
                    "Host": "naverlandindex-production.up.railway.app:443",
                    "Origin": "https://naverlandindex-production.up.railway.app",
                },
            ).status_code
            == 200
        )


def test_import_v1_sqlite(tmp_path: Path):
    v1_path = tmp_path / "index.db"
    src = sqlite3.connect(v1_path)
    src.executescript(
        """
        CREATE TABLE complexes (
            complex_no TEXT PRIMARY KEY,
            complex_name TEXT NOT NULL,
            district TEXT NOT NULL,
            household_cnt INTEGER NOT NULL,
            selected_at TIMESTAMP NOT NULL
        );
        CREATE TABLE hourly_prices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            collected_at TIMESTAMP NOT NULL,
            complex_no TEXT NOT NULL,
            min_price INTEGER,
            article_count INTEGER DEFAULT 0
        );
        CREATE TABLE hourly_ohlc (
            ts TIMESTAMP PRIMARY KEY,
            avg_open REAL, avg_high REAL, avg_low REAL, avg_close REAL,
            median_open REAL, median_high REAL, median_low REAL, median_close REAL,
            valid_count INTEGER
        );
        CREATE TABLE daily_ohlc (
            date DATE PRIMARY KEY,
            avg_open REAL, avg_high REAL, avg_low REAL, avg_close REAL,
            median_open REAL, median_high REAL, median_low REAL, median_close REAL,
            hour_count INTEGER
        );
        """
    )
    src.execute(
        "INSERT INTO complexes VALUES ('111515', '헬리오시티', '송파구', 9510, '2026-05-01 00:00:00')"
    )
    src.execute(
        "INSERT INTO hourly_prices (collected_at, complex_no, min_price, article_count) VALUES ('2026-05-01 23:00:00', '111515', 220000, 10)"
    )
    src.execute(
        "INSERT INTO hourly_ohlc VALUES ('2026-05-01 23:00:00', 22.0, 25.0, 18.0, 22.0, 21.0, 24.0, 17.0, 21.0, 95)"
    )
    src.execute(
        "INSERT INTO daily_ohlc VALUES ('2026-05-01', 22.0, 25.0, 18.0, 22.0, 21.0, 24.0, 17.0, 21.0, 24)"
    )
    src.execute(
        "INSERT INTO daily_ohlc VALUES ('2026-05-02', 22.1, 25.2, 18.2, 22.5, 21.2, 24.2, 17.2, 21.5, 24)"
    )
    src.commit()
    src.close()

    app_db = tmp_path / "app.db"
    db.init_db(app_db)
    with db.session(app_db) as conn:
        days = importer.import_v1_sqlite(conn, v1_path)
        assert days == 2
        rows = conn.execute("SELECT date, mean, valid_count, source FROM index_daily ORDER BY date").fetchall()
        assert [(r["date"], r["mean"], r["valid_count"], r["source"]) for r in rows] == [
            ("2026-05-01", 220000, 95, "v1"),
            ("2026-05-02", 225000, 0, "v1"),
        ]
        dist_rows = conn.execute("SELECT date, district, mean FROM district_daily").fetchall()
        assert len(dist_rows) == 1
        assert (dist_rows[0]["date"], dist_rows[0]["district"], dist_rows[0]["mean"]) == ("2026-05-01", "송파구", 220000)
