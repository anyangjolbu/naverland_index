"""API, mobile dashboard, security middleware, and v1 SQLite importer tests."""

from __future__ import annotations

import re
import sqlite3
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from server import config, db, importer, index_calc, queries, repo, tour_trace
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
                    region="seoul",
                    pool="seoul_top100",
                    build_year=2009,
                ),
                dict(
                    complex_no="3084",
                    name="파크타운",
                    district="성남시 분당구",
                    dong="수내동",
                    households=3028,
                    rank=1,
                    richgo_id="a2onybk",
                    lat=37.3739,
                    lng=127.1223,
                    region="gyeonggi",
                    pool="gyeonggi_top100",
                    build_year=1993,
                    market_cap_eok=73370,
                ),
            ],
        )
        ut1 = repo.upsert_unit_type(conn, complex_no="111515", pyeong_type=25, area_min=59.96, area_max=59.96, households=1000, area_band="59")
        ut1_84 = repo.upsert_unit_type(conn, complex_no="111515", pyeong_type=33, area_min=84.95, area_max=84.99, households=3000, area_band="84")
        ut2 = repo.upsert_unit_type(conn, complex_no="109", pyeong_type=25, area_min=59.98, area_max=59.98, households=500, area_band="59")
        ut3 = repo.upsert_unit_type(conn, complex_no="3084", pyeong_type=33, area_min=84.9, area_max=84.9, households=900, area_band="84")

        repo.save_snapshot(conn, Snapshot(ut1, AT1, 3, 240000, 245000, {240000: 1, 245000: 2}, floor_type="중"))
        repo.save_snapshot(conn, Snapshot(ut1, AT2, 4, 232000, 240000, {232000: 1, 240000: 2, 245000: 1}, floor_type="고"))
        repo.save_snapshot(conn, Snapshot(ut1_84, AT2, 5, 295000, 305000, {295000: 2, 305000: 3}, floor_type="중"))
        repo.save_snapshot(conn, Snapshot(ut2, AT2, 2, 315000, 320000, {315000: 1, 320000: 1}, floor_type="1"))
        repo.save_snapshot(conn, Snapshot(ut3, AT2, 3, 210000, 215000, {210000: 1, 215000: 2}, floor_type="고"))

        conn.executemany(
            "INSERT OR REPLACE INTO historical_daily_offers (complex_no, area_band, date, min_price, listing_count) VALUES (?, ?, ?, ?, ?)",
            [
                ("111515", "59", "2026-06-15", 250000, 5),
                ("111515", "59", "2026-09-15", 220000, 4),
            ],
        )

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
    assert body["statistics_at"] is None
    assert body["index"]["valid_count"] == 2


def test_mobile_dashboard_shape_and_fields(client: TestClient):
    # Default: Seoul 59㎡ only
    r = client.get("/api/mobile/dashboard")
    assert r.status_code == 200
    data = r.json()
    assert data["region"] == "seoul"
    assert data["area"] == "59"
    assert len(data["listings"]) == 2
    assert len(data["spotlight"]) >= 1
    assert data["region_counts"] == {
        "seoul": {"59": 2, "84": 1},
        "seoul_top100": {"59": 2, "84": 1},
        "gyeonggi": {"59": 0, "84": 1},
    }

    helio = next(x for x in data["listings"] if x["complex_no"] == "111515")
    assert helio["floor_type"] == "고층"
    assert helio["lat"] == pytest.approx(37.4979)
    assert helio["lng"] == pytest.approx(127.1072)
    assert helio["price"] == 232000
    assert helio["peak_price"] == 250000
    assert helio["trough_price"] == 220000
    assert helio["from_peak_pct"] == pytest.approx(-7.2)
    assert helio["from_trough_pct"] == pytest.approx(5.45)
    assert helio["has_daily_history"] is True
    assert len(helio["trend"]["dates"]) == 26
    assert all("/" in d and len(d) == 5 for d in helio["trend"]["dates"])
    assert len(helio["trend"]["offer"]) == 26
    assert len(helio["trend"]["deal"]) == 26
    assert len(helio["trend"]["supply"]) == 26
    assert len(helio["trend"]["vol"]) == 26
    assert helio["book"][0]["price"] == 232000

    banpo = next(x for x in data["listings"] if x["complex_no"] == "109")
    assert banpo["floor_type"] == "저층"
    assert banpo["floor_label"] == "1층"

    # Gyeonggi 84㎡ filter
    rg = client.get("/api/mobile/dashboard?region=gyeonggi&area=84")
    assert rg.status_code == 200
    dg = rg.json()
    assert [x["complex_no"] for x in dg["listings"]] == ["3084"]
    assert dg["listings"][0]["market_cap_eok"] == 73370

    # All regions 84㎡ filter
    ra = client.get("/api/mobile/dashboard?region=all&area=84")
    assert ra.status_code == 200
    assert {x["complex_no"] for x in ra.json()["listings"]} == {"111515", "3084"}


def test_highest_deals_since_2020(client: TestClient, populated_db: Path):
    def listing(no: str = "111515", area: str = "59") -> dict:
        rows = client.get(f"/api/mobile/dashboard?area={area}").json()["listings"]
        return next(x for x in rows if x["complex_no"] == no)

    def add(*deals: Deal) -> None:
        with db.session(populated_db) as conn:
            unit = conn.execute("SELECT id FROM unit_types WHERE complex_no = '111515' AND area_band = '59'").fetchone()["id"]
            repo.save_deals(conn, unit, deals, AT2)

    # Only the two recent deals of the fixture: nothing from the covid years
    assert listing()["top_deal"] == {"price": 236000, "date": "2026-11-15", "floor": 12, "similar": 2}
    assert listing()["covid_deal"] is None

    add(
        Deal("2019-12-31", 300000, 59.96, 20, "101"),  # too early
        Deal("2021-09-10", 230000, 59.96, 7, "101"),
        Deal("2021-10-02", 230000, 59.96, 15, "102"),  # the same price, later
        Deal("2021-11-01", 290000, 84.95, 9, "104"),  # another size
        Deal("2022-03-01", 207000, 59.96, 3, "103"),  # 90% of the highest
        Deal("2022-05-01", 206000, 59.96, 3, "103"),  # just below that
        Deal("2023-01-01", 260000, 59.96, 9, "104"),  # after the covid years
    )
    # The answer is kept between requests, new deals have to replace it
    assert listing()["top_deal"] == {"price": 260000, "date": "2023-01-01", "floor": 9, "similar": 3}
    assert listing()["covid_deal"] == {"price": 230000, "date": "2021-10-02", "floor": 15, "similar": 3}

    # The last day of the covid years. In those years nothing else comes near it, over the whole time one other deal does
    add(Deal("2022-12-31", 270000, 59.96, 21, "105"))
    assert listing()["covid_deal"] == {"price": 270000, "date": "2022-12-31", "floor": 21, "similar": 1}
    assert listing()["top_deal"] == {"price": 270000, "date": "2022-12-31", "floor": 21, "similar": 2}

    # No deals of this size at all
    for other in (listing("109"), listing(area="84")):
        assert other["top_deal"] is None and other["covid_deal"] is None

    # The chart from 2020 takes every deal of the size from here
    deals = client.get("/api/complexes/111515?area=59").json()["deals"]
    assert len(deals) == 9
    assert {"date": "2021-10-02", "price": 230000, "floor": 15}.items() <= next(d for d in deals if d["date"] == "2021-10-02").items()


def test_quarters_since_2020(client: TestClient, populated_db: Path):
    def quarters(no: str = "111515", area: str = "59") -> dict | None:
        rows = client.get(f"/api/mobile/dashboard?area={area}").json()["listings"]
        return next(x for x in rows if x["complex_no"] == no)["quarters"]

    today = queries._today()
    until_now = (today.year - 2020) * 4 + (today.month - 1) // 3 + 1
    before = quarters()
    assert len(before["mid"]) == len(before["count"]) == until_now
    # The two deals of the fixture, both of the last quarter of 2026
    assert before["mid"][27] == 23.55 and before["count"][27] == 2
    assert sum(before["count"]) == 2 and before["mid"][:27] == [None] * 27

    # The answer is kept between requests, new deals have to replace it
    with db.session(populated_db) as conn:
        unit = conn.execute("SELECT id FROM unit_types WHERE complex_no = '111515' AND area_band = '59'").fetchone()["id"]
        repo.save_deals(
            conn,
            unit,
            [
                Deal("2019-12-31", 300000, 59.96, 20, "101"),  # too early
                Deal("2020-01-01", 100000, 59.96, 7, "101"),
                Deal("2020-03-31", 120000, 59.96, 8, "101"),
                Deal("2020-04-01", 150000, 59.96, 9, "102"),  # the next quarter
                Deal("2020-04-02", 290000, 84.95, 9, "104"),  # another size
            ],
            AT2,
        )
    after = quarters()
    assert after["mid"][:3] == [11.0, 15.0, None]
    assert after["count"][:3] == [2, 1, 0]

    # No deals of this size at all
    assert quarters("109") is None and quarters(area="84") is None


def test_dashboards_take_turns(client: TestClient, monkeypatch):
    """Threads working on dashboards at the same time slow each other down, so there may only be one at a time."""
    build, at_work, most = queries.mobile_dashboard, [], []

    def watched(*args, **kwargs):
        at_work.append(1)
        most.append(len(at_work))
        time.sleep(0.05)
        try:
            return build(*args, **kwargs)
        finally:
            at_work.pop()

    monkeypatch.setattr(queries, "mobile_dashboard", watched)
    with ThreadPoolExecutor(4) as pool:
        answers = list(pool.map(lambda _: client.get("/api/mobile/dashboard"), range(4)))
    assert [r.status_code for r in answers] == [200] * 4
    assert max(most) == 1


def test_market_answers_for_every_scope(client: TestClient):
    for region, complexes in (("seoul", 2), ("seoul100", 2), ("gyeonggi", 1), ("all", 3)):
        for area in ("59", "84"):
            r = client.get("/api/market", params={"region": region, "area": area})
            assert r.status_code == 200, (region, area)
            body = r.json()
            assert (body["region"], body["area"]) == (region, area)
            assert [g["id"] for g in body["groups"]] == ["price", "rates", "flow", "stock", "supply"]
            assert body["complexes"] <= complexes
            assert body["score"] is None and body["zone"] is None  # four months of prices are too few for a verdict
            assert {x["zone"] for x in body["indicators"]} <= {"good", "fair", "bad"}
    seoul = client.get("/api/market").json()
    assert (seoul["region"], seoul["area"], seoul["complexes"]) == ("seoul", "59", 1)
    assert seoul["districts"][0]["name"] == "송파구" and seoul["districts"][0]["score"] is None
    assert client.get("/api/market", params={"region": "busan"}).status_code == 422
    assert client.get("/api/market", params={"area": "114"}).status_code == 422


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

    for page in (home, desktop):
        for shown in ("<title>임장온라인</title>", 'app-title" content="임장온라인"', 'og:title" content="임장온라인"'):
            assert shown in page.text
    for href in re.findall(r'"(?:https://[^/"]+)?(/(?:mobile/)?assets/[^"]+)"', home.text):
        assert client.get(href).status_code == 200, href
    manifest = client.get("/assets/manifest.json").json()
    assert manifest["name"] == "임장온라인"
    assert all(client.get(icon["src"]).headers["content-type"] == icon["type"] for icon in manifest["icons"])

    map_img = client.get("/mobile/assets/seoul_map.webp")
    assert map_img.status_code == 200
    assert len(map_img.content) > 10_000

    metro_img = client.get("/mobile/assets/metro_map.webp")
    assert metro_img.status_code == 200
    assert len(metro_img.content) > 10_000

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
        hist_rows = conn.execute(
            "SELECT complex_no, area_band, date, min_price FROM historical_daily_offers"
        ).fetchall()
        assert [(r["complex_no"], r["area_band"], r["date"], r["min_price"]) for r in hist_rows] == [
            ("111515", "59", "2026-05-01", 220000)
        ]


def test_weekly_report_and_bottom_model(client: TestClient, tmp_path: Path):
    # Live computation with ?live=true exercises the 8-factor v3 model on test DB
    r = client.get("/api/weekly-report?live=true&refresh=true")
    assert r.status_code == 200
    body = r.json()
    assert body["model_version"] == "v3-8factor"
    assert "models" in body and "s59" in body["models"]
    assert "macro" in body and body["macro"]["bok_base_rate"] > 0
    assert "tax_analysis" in body and body["tax_analysis"]["jongbu_fair_ratio_2027_multi"] == 80
    assert "rental_landlord" in body and body["rental_landlord"]["seoul_exp_2026"] == 22822

    m = body["models"]["s59"]
    assert 0 <= m["composite_score"] <= 100
    assert len(m["factors"]) == 8
    assert sum(f["weight"] for f in m["factors"]) == 100
    factor_ids = {f["id"] for f in m["factors"]}
    assert {"tax_policy", "rental_supply"}.issubset(factor_ids)
    assert len(m["calendar_events"]) == 2
    assert len(m["path"]) == 19
    assert len(m["buy_scores"]) == 18
    assert "년" in m["best_month_ko"] and "월" in m["best_month_ko"]
    assert "~" in m["window_ko"]

    by_id = {sc["id"]: sc for sc in m["scenarios"]}
    assert set(by_id) == {"base", "bull", "bear"}
    # Bull trough should be shallower than Base, which should be shallower than Bear
    assert by_id["bull"]["add_drop_pct"] >= by_id["base"]["add_drop_pct"] >= by_id["bear"]["add_drop_pct"]
    assert "report.js" in client.get("/mobile/assets/app.js").text
    assert client.get("/mobile/assets/report.js").status_code == 200


def test_frozen_report_archive_immutability(tmp_path: Path):
    from server import report_store

    rdir = tmp_path / "reports"
    sample = {
        "week_label": "2026년 12월 4주차 (W52)",
        "as_of": "2026-12-21",
        "published_at": "2026-12-21T20:30:00+09:00",
        "title": "세제·주임사 고정 테스트",
        "model_version": "v3-8factor",
        "headline": {"primary_window": "2027년 4월 ~ 2027년 6월"},
    }
    saved = report_store.save_issue("2026-W52", sample, reports_dir=rdir)
    assert saved.exists()

    # Refuses accidental overwrite of an already-published issue
    with pytest.raises(FileExistsError):
        report_store.save_issue("2026-W52", sample, reports_dir=rdir)

    # Second newer issue sorts first
    sample2 = dict(sample, week_label="2026년 12월 5주차 (W53)", as_of="2026-12-28")
    report_store.save_issue("2026-W53", sample2, reports_dir=rdir)
    issues = report_store.list_issues(reports_dir=rdir)
    assert [it["issue_id"] for it in issues] == ["2026-W53", "2026-W52"]

    # FastAPI endpoints serve the exact frozen archive without recomputing
    app = create_app(db_path=tmp_path / "app.db", start_scheduler=False, reports_dir=rdir)
    with TestClient(app) as tc:
        lr = tc.get("/api/reports")
        assert lr.status_code == 200
        assert lr.json()["latest"] == "2026-W53"

        old = tc.get("/api/reports/2026-W52")
        assert old.status_code == 200
        assert old.json()["frozen"] is True
        assert old.json()["as_of"] == "2026-12-21"

        default_rep = tc.get("/api/weekly-report")
        assert default_rep.status_code == 200
        assert default_rep.json()["issue_id"] == "2026-W53"
        assert default_rep.json()["frozen"] is True

        assert tc.get("/api/reports/invalid-id").status_code == 400
        assert tc.get("/api/reports/2099-W01").status_code == 404


def test_a_phone_reports_how_the_walk_opened(tmp_path: Path) -> None:
    report = {"version": "20261225a", "result": "lost", "level": 1, "at": "나무를 심는 중", "seconds": 12.4, "cause": "webgl context lost",
              "steps": [["받는 중", 188], ["지도를 펴는 중", 514.6], ["x", "y"], "z"], "screen": "440x956@3", "name": "누구"}
    with TestClient(create_app(tmp_path / "app.db", start_scheduler=False)) as client:
        assert client.get("/api/tour/trace").json() == {"reports": []}
        assert client.post("/api/tour/trace", json=report).status_code == 202
        assert client.post("/api/tour/trace", json={**report, "result": "open", "cause": "a" * 900 + "\n", "level": 99}).status_code == 202
        new, old = client.get("/api/tour/trace").json()["reports"]
        assert (old["result"], old["at"], old["seconds"], old["steps"]) == ("lost", "나무를 심는 중", 12.4, [["받는 중", 188], ["지도를 펴는 중", 514]])
        assert (new["result"], len(new["cause"]), new["level"]) == ("open", tour_trace.WORDS["cause"], 9)
        assert "name" not in old  # only what is known is kept

        assert client.post("/api/tour/trace", json={"level": 1}).status_code == 422
        assert client.post("/api/tour/trace", content=b"{", headers={"Content-Type": "application/json"}).status_code == 422
        assert client.post("/api/tour/trace", json=[1]).status_code == 422
        assert client.post("/api/tour/trace", json={**report, "note": "a" * tour_trace.LARGEST}).status_code == 413
        assert client.post("/api/tour/trace", content="x").status_code == 415
        codes = [client.post("/api/tour/trace", json=report).status_code for _ in range(tour_trace.PER_MINUTE)]
        assert codes[0] == 202 and codes[-1] == 429


def test_only_the_last_reports_of_the_walk_are_kept(tmp_path: Path) -> None:
    traces = tour_trace.TourTrace(tmp_path / "tour_trace.json")
    for second in range(tour_trace.KEEP + 5):
        traces.add({"result": "open", "seconds": second})
    rows = traces.read()
    assert len(rows) == tour_trace.KEEP and rows[0]["seconds"] == tour_trace.KEEP + 4
    traces.path.write_text("broken", encoding="utf-8")
    assert traces.read() == []
