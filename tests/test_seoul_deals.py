"""Deals of Seoul from the city's own open data (``seoul_deals``) and the drop on the home screen they make."""

import csv
import io
import json
from datetime import date, datetime

import httpx
import pytest

from server import config, queries, repo, seoul_deals
from server.models import KST, Deal, now_iso

AT = "2026-12-20T18:00:00+09:00"
NOW = datetime(2026, 12, 26, 9, 50, tzinfo=KST)
HEAD = (
    "접수연도,자치구코드,자치구명,법정동코드,법정동명,지번구분,지번구분명,본번,부번,건물명,계약일,물건금액(만원),건물면적(㎡),"
    "토지면적(㎡),층,권리구분,취소일,건축년도,건물용도,신고구분,신고한 개업공인중개사 시군구명"
).split(",")
HELIO = ("송파구", "가락동", "0913", "0000")


def line(lot=HELIO, building="헬리오시티", day="20261223", price="230000", area="59.96", floor="12", cancelled="", use="아파트", how="중개거래"):
    gu, dong, main, sub = lot
    own = {
        "자치구명": gu, "법정동명": dong, "본번": main, "부번": sub, "건물명": building, "계약일": day, "물건금액(만원)": price,
        "건물면적(㎡)": area, "층": floor, "취소일": cancelled, "건물용도": use, "신고구분": how,
    }  # fmt: skip
    return [own.get(h, "") for h in HEAD]


def table(*lines, head=HEAD) -> bytes:
    out = io.StringIO()
    csv.writer(out).writerows([head, *lines])
    return out.getvalue().encode("cp949")


@pytest.fixture
def lots(tmp_path, monkeypatch):
    path = tmp_path / "lots.json"
    path.write_text(json.dumps({"111515": {"lots": [HELIO]}, "141005": {"lots": [["강동구", "천호동", "0001", "0000"]], "names": ["중흥"]}}), encoding="utf-8")
    monkeypatch.setattr(config, "LOTS", path)


@pytest.fixture
def ready(conn, seeded, lots):
    conn.commit()
    return conn


def deals(conn):
    return [tuple(r) for r in conn.execute("SELECT deal_date, price, area, floor, deal_type FROM deals ORDER BY deal_date, price")]


def answer(*lines, others=None):
    """The city's answer: ``lines`` for December, one deal of a strange complex for the months before."""
    asked = []

    def get(month):
        asked.append(month)
        if month == "202612":
            return table(*lines)
        return others if others is not None else table(line(lot=("중구", "신당동", "0001", "0000"), day=month + "05"))

    get.asked = asked
    return get


def test_new_deals_of_our_complexes_come_in(ready, db_path):
    get = answer(
        line(),
        line(lot=("강동구", "천호동", "0001", "0000"), building="중 흥", area="59.97", floor="3", how="직거래"),
        line(lot=("강동구", "천호동", "0001", "0000"), building="딴 건물", area="59.97"),  # the same lot, another complex
        line(area="84.9"),  # a size the complex does not have here
        line(use="오피스텔"),
    )
    events = seoul_deals.refresh(db_path, get, NOW)
    assert get.asked == ["202612", "202611", "202610"]
    assert deals(ready) == [("2026-12-23", 230000, 59.96, 12, "중개거래"), ("2026-12-23", 230000, 59.97, 3, "직거래")]
    assert [e.kind for e in events] == ["new_deal", "new_deal"]
    assert seoul_deals.asked_at(ready) == "2026-12-26"


def test_a_known_deal_is_not_added_again(ready, db_path, seeded):
    helio = next(u for u in seeded if u.complex_no == "111515")
    repo.save_deals(ready, helio.id, [Deal("2026-12-23", 230000, 59.9604, 12, None)], AT)  # another source, more digits
    ready.commit()
    assert seoul_deals.refresh(db_path, answer(line()), NOW) == []
    assert len(deals(ready)) == 1


def test_a_cancelled_deal_goes_out_unless_it_was_reported_again(ready, db_path, seeded):
    helio = next(u for u in seeded if u.complex_no == "111515")
    repo.save_deals(ready, helio.id, [Deal("2026-12-23", 230000, 59.96, 12, None), Deal("2026-12-22", 220000, 59.96, 5, None)], AT)
    ready.commit()
    get = answer(
        line(cancelled="20261225"),
        line(day="20261222", price="220000", floor="5", cancelled="20261225"),
        line(day="20261222", price="220000", floor="5"),
        line(day="20261221", price="210000", cancelled="20261225"),  # never known
    )
    seoul_deals.refresh(db_path, get, NOW)
    assert [d[0] for d in deals(ready)] == ["2026-12-22"]


def test_the_highest_deals_forget_a_cancelled_one(ready, seeded):
    helio = next(u for u in seeded if u.complex_no == "111515")
    repo.save_deals(ready, helio.id, [Deal("2026-12-20", 210000, 59.96, 5, None), Deal("2026-12-10", 290000, 59.96, 12, None)], AT)
    assert queries._top_deals(ready, "59")["111515"]["top_deal"]["price"] == 290000
    seoul_deals.store(ready, seoul_deals.read(table(line(day="20261210", price="290000", cancelled="20261225"))), now_iso())
    assert queries._top_deals(ready, "59")["111515"]["top_deal"]["price"] == 210000


def test_it_asks_at_most_twice_a_day(ready, db_path):
    seoul_deals.refresh(db_path, answer(line()), NOW)
    again = answer(line())
    assert seoul_deals.refresh(db_path, again, NOW.replace(hour=11)) == [] and again.asked == []
    seoul_deals.refresh(db_path, again, NOW.replace(hour=15))
    assert len(again.asked) == 3


def refused(month):
    raise httpx.ConnectError("no way")


@pytest.mark.parametrize(
    "get",
    [refused, lambda month: "<html>점검 중</html>".encode("cp949"), answer(line(day="")), answer(line(), others=table())],
    ids=["no answer", "not a table", "no date", "an empty month"],
)
def test_a_bad_answer_changes_nothing_and_is_asked_for_again(ready, db_path, get):
    assert seoul_deals.refresh(db_path, get, NOW) == []
    assert deals(ready) == [] and seoul_deals.asked_at(ready) is None
    assert seoul_deals.trouble(ready)["why"]
    seoul_deals.refresh(db_path, answer(line()), NOW)
    assert len(deals(ready)) == 1 and seoul_deals.trouble(ready) is None


def test_the_lots_in_the_repository_fit_the_complexes():
    own = json.loads(config.LOTS.read_text(encoding="utf-8"))
    assert len(own) > 250
    seen = {}
    for no, entry in own.items():
        assert entry["lots"] and all(len(lot) == 4 and len(lot[2]) == len(lot[3]) == 4 for lot in entry["lots"]), no
        for lot in entry["lots"]:
            for name in entry.get("names", [None]):  # two complexes on one lot need names of their own
                assert seen.setdefault((*lot, name), no) == no
                assert name is None or (*lot, None) not in seen


# ── the drop ────────────────────────────────────────────────────────────────


def deal(day, price, floor=10, how="중개거래"):
    return {"date": day, "price": price, "floor": floor, "type": how}


def drop(*deals):
    return queries._drop(sorted(deals, key=lambda d: d["date"], reverse=True), date(2026, 12, 26))


def test_the_drop_compares_with_the_half_year_before():
    before = [deal("2026-06-20", 999), deal("2026-07-10", 200), deal("2026-09-10", 210), deal("2026-10-10", 220)]
    assert drop(*before, deal("2026-12-20", 189, 7)) == {
        "date": "2026-12-20", "price": 189, "floor": 7, "usual": 210, "count": 3, "gap": -10.0,
    }  # fmt: skip


def test_the_drop_leaves_out_what_does_not_compare():
    before = [deal("2026-09-10", 200), deal("2026-10-10", 200)]
    assert drop(*before) is None  # nothing sold lately
    assert drop(before[0], deal("2026-12-20", 100)) is None  # one deal is no yardstick
    assert drop(*before, deal("2026-12-20", 100, how="직거래"), deal("2026-12-19", 120, floor=2)) is None
    assert drop(*before, deal("2026-12-01", 180), deal("2026-12-20", 190))["price"] == 180  # the cheapest, not the last
