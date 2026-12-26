"""Official values of the homes: reading the ministry's file, and fetching a new edition once a year."""

import io
import json
import zipfile
from datetime import datetime, timedelta

import httpx
import pytest

from server import config, gongsi, queries, repo
from server.models import KST

HEAD = '"기준연도","기준월","법정동코드","도로명주소","시도","시군구","읍면","동리","특수지코드","본번","부번","특수지명","단지명","동명","호명","전용면적","공시가격","단지코드","동코드","호코드","건축물대장PK"'
NOW = datetime(2027, 10, 4, 9, 50, tzinfo=KST)
BOOK = {"111515": {"codes": [901, 902], "59": {"2025": [90000, 80000, 95000, 4], "2026": [100000, 90000, 110000, 4]}}}
PAGE = '<meta property="og:title" content="국토교통부_주택 공시가격 정보_{0}"><input type="hidden" id="publicDataDetailPk" name="x" value="uddi:{0}" />'


def home(code, area, price, name="헬리오시티", district="송파구", dong="가락동", year="2027"):
    cells = [year, "01", "1171010700", "", "서울특별시", district, "", dong, "0", "913", "0", "", name, "101", "101", area, price, code, "1", "1", ""]
    return ",".join(f'"{c}"' for c in cells)


def packed(*lines, head=HEAD):
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("설명.txt", "짧다")
        z.writestr("공시가격.csv", "\ufeff" + "\r\n".join([head, *lines]) + "\r\n")
    return out.getvalue()


HOMES = [
    home(901, "59.96", 1_100_000_000),
    home(901, "59.96", 1_200_000_000),
    home(901, "110.44", 2_000_000_000),  # neither 59 nor 84
    home(77, "59.96", 500_000_000, name="다른 단지"),
    home(902, "59.9", 1_300_000_000),
    home(33, "59.97", 700_000_000, name="강동밀레니얼중흥 S-클래스", district="강동구", dong="천호동"),
]


@pytest.fixture
def book(tmp_path, monkeypatch):
    path = tmp_path / "complexes_gongsi.json"
    path.write_text(json.dumps(BOOK), encoding="utf-8")
    monkeypatch.setattr(config, "GONGSI", path)


@pytest.fixture
def ready(conn, seeded, book):
    conn.commit()
    return conn


class Portal:
    def __init__(self, edition="20270101", file=None):
        self.edition, self.file, self.asked = edition, file or packed(*HOMES), []

    def __call__(self):
        return httpx.Client(transport=httpx.MockTransport(self.answer))

    def answer(self, request):
        self.asked.append(request.url.path.rsplit("/", 1)[-1])
        if request.url.path.endswith("fileData.do"):
            return httpx.Response(200, text=PAGE.format(self.edition))
        if request.url.path.endswith("selectFileDataDownload.do"):
            assert f"uddi%3A{self.edition}" in request.content.decode()
            return httpx.Response(200, json={"status": True, "atchFileId": "FILE_1", "fileDetailSn": "1"})
        assert request.url.params["atchFileId"] == "FILE_1"
        return httpx.Response(200, content=self.file)


def test_middle_value_of_each_complex():
    complexes = [("111515", "헬리오시티", "송파구", "가락동"), ("141005", "강동밀레니얼중흥S-클래스(주상복합)", "강동구", "천호동")]
    year, values = gongsi.scan(io.BytesIO(packed(*HOMES)), BOOK, complexes)
    assert year == "2027"
    assert values == {
        "111515": {"59": [120000, 110000, 130000, 3]},  # both numbers of the complex
        "141005": {"59": [70000, 70000, 70000, 1]},  # not in the book: found by its name
    }


def test_names_are_written_in_many_ways():
    for a, b in (("e편한세상수지", "이-편한세상 수지"), ("더샵 판교", "더샾판교"), ("청계SK뷰(주상복합)", "청계SKVIEW"), ("매교역푸르지오SK뷰", "매교역푸르지오 SK VIEW")):
        assert gongsi.plain(a) == gongsi.plain(b)
    assert gongsi._district("성남시 분당구") == "성남분당구" and gongsi._district("과천시") == "과천시"


def test_a_new_edition_is_read_once(ready, db_path):
    portal = Portal()
    assert gongsi.refresh(db_path, portal, NOW) is True
    assert gongsi.of(ready, "111515", "59") == {**BOOK["111515"]["59"], "2027": [120000, 110000, 130000, 3]}
    assert queries.complex_detail(ready, "111515")["gongsi"]["2027"][0] == 120000
    assert gongsi.state(ready) == {"asked_at": NOW.isoformat(timespec="seconds"), "edition": "20270101", "trouble": None}

    assert gongsi.refresh(db_path, portal, NOW + timedelta(days=6)) is False
    assert len(portal.asked) == 3  # not even the page within a week
    assert gongsi.refresh(db_path, portal, NOW + timedelta(days=8)) is False
    assert portal.asked[3:] == ["fileData.do"]  # the same edition: nothing is fetched


@pytest.mark.parametrize(
    "file",
    [
        b"<html>",
        packed(*HOMES, head=HEAD.replace("전용면적", "면적")),
        packed(*[h.replace("00000000\"", "00000\"") for h in HOMES]),  # in another unit
        packed(HOMES[3]),  # ours are missing
    ],
)
def test_a_strange_file_changes_nothing(ready, db_path, file):
    portal = Portal(file=file)
    assert gongsi.refresh(db_path, portal, NOW) is False
    assert gongsi.of(ready, "111515", "59") == BOOK["111515"]["59"]
    assert gongsi.state(ready)["trouble"]["why"] and repo.get_setting(ready, gongsi.READ) is None
    gongsi.refresh(db_path, portal, NOW + timedelta(hours=1))
    assert len(portal.asked) == 3  # a large file that fails is not fetched every hour


def test_the_book_of_the_app():
    book = json.loads(config.GONGSI.read_text(encoding="utf-8"))
    codes = [code for own in book.values() for code in own["codes"]]
    assert len(book) > 300 and len(codes) == len(set(codes))
    for own in book.values():
        for band in config.AREA_BANDS:
            for middle, low, high, homes in own.get(band, {}).values():
                assert 10_000 < low <= middle <= high < 1_000_000 and homes > 0
    assert book["142155"]["84"]["2026"][0] == 448400  # 래미안원베일리. The ministry's own example, 45.69억, lies between its lowest and highest
