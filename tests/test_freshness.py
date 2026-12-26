from __future__ import annotations

from datetime import date

from server import db, queries, repo


def test_offer_freshness_counts_and_buckets(db_path) -> None:
    with db.session(db_path) as conn:
        repo.seed_complexes(
            conn,
            [
                dict(complex_no="1", name="오늘단지", district="송파구", households=100, rank=1, richgo_id="a"),
                dict(complex_no="2", name="어제단지", district="강동구", households=100, rank=2, richgo_id="b"),
                dict(complex_no="3", name="오래된단지", district="마포구", households=100, rank=3, richgo_id="c"),
                dict(complex_no="4", name="미수집단지", district="용산구", households=100, rank=4, richgo_id="d"),
            ],
        )
        conn.executemany(
            "INSERT INTO richgo_offers (complex_no, area_band, date, asked_at, min_price, listing_count) VALUES (?,?,?,?,?,?)",
            [
                ("1", "59", "2026-12-26", "2026-12-26T20:00:00+09:00", 230000, 172),
                ("1", "84", "2026-12-26", "2026-12-26T20:00:00+09:00", 248000, 311),
                ("2", "59", "2026-12-25", "2026-12-25T20:00:00+09:00", 200000, 10),
                ("3", "59", "2026-12-10", "2026-12-10T20:00:00+09:00", 150000, 3),
            ],
        )

    with db.session(db_path) as conn:
        out = queries.offer_freshness(conn, today=date(2026, 12, 26))

    assert out["total"] == 4
    assert out["last_ingest_at"] == "2026-12-26T20:00:00+09:00"
    assert out["overall"]["today"] == 1
    assert out["overall"]["yesterday"] == 1
    assert out["overall"]["older"] == 1
    assert out["overall"]["none"] == 1
    assert out["both_today"] == 1
    assert out["bands"]["59"]["today"] == 1
    assert out["bands"]["59"]["yesterday"] == 1
    assert out["bands"]["84"]["today"] == 1
    assert out["bands"]["84"]["none"] == 3
    by_no = {c["complex_no"]: c for c in out["complexes"]}
    assert by_no["1"]["bucket"] == "today"
    assert by_no["2"]["bands"]["59"]["bucket"] == "yesterday"
    assert by_no["2"]["bands"]["84"] is None
    assert by_no["4"]["bucket"] == "none"
    # 가격대 분포: 59㎡ 15~20억 1곳(complex3) · 20~25억 2곳(complex1,2), 84㎡ 20~25억 1곳
    assert out["price_bands"]["labels"][0] == "~10억"
    assert out["price_bands"]["59"] == [0, 0, 1, 2, 0, 0]
    assert out["price_bands"]["84"] == [0, 0, 0, 1, 0, 0]
    # 일별 추이 (최근 7일)
    assert len(out["daily"]) == 7
    assert out["daily"][-1] == {"date": "2026-12-26", "label": "12/26", "complexes": 1}
    assert out["daily"][-2]["complexes"] == 1
    # 지역별 최신화
    dists = {r["district"]: r for r in out["districts"]}
    assert dists["송파구"]["today"] == 1 and dists["송파구"]["total"] == 1
    assert dists["강동구"]["today"] == 0
