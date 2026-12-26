"""Official values of the homes (공시가격), which the holding tax is charged on: 국토교통부_주택 공시가격 정보 on data.go.kr.

Once a year the land ministry puts the value of every flat in the country there, for free, without a key and without
limits on its use: one CSV of 3.5 GB in a ZIP of 155 MB. It is read as it streams out of the ZIP, so it takes little memory,
and only the middle, the lowest and the highest value of the 59 and 84 ㎡ homes of our complexes are kept.

``complexes_gongsi.json`` holds the years known when it was made and the numbers under which the ministry lists each
complex. A complex without a number, mostly one that was too new for the file, is looked for by its name.
"""

from __future__ import annotations

import json
import logging
import re
import sqlite3
import tempfile
import zipfile
from collections.abc import Callable, Iterable
from datetime import datetime, timedelta
from functools import cache
from pathlib import Path
from statistics import median
from typing import IO, Any

import httpx

from . import config, db, repo
from .models import KST, now_iso

log = logging.getLogger("naverland.gongsi")

SITE = "https://www.data.go.kr"
PAGE = f"{SITE}/data/3073746/fileData.do"
NAME = {"User-Agent": "housing-statistics-reader/1.0"}
EVERY = timedelta(days=7)
MOST_BYTES = 600_000_000

ASKED = "gongsi.asked"  # setting: when the page was last looked at, whether or not it worked
READ = "gongsi.read"  # setting: the edition that was read last
YEARS = "gongsi.years"  # setting: {"2027": {complex_no: {"84": [middle, lowest, highest, homes]}}}
TROUBLE = "gongsi.trouble"  # setting: when and why the last try failed, or None

TAIL = ["전용면적", "공시가격", "단지코드", "동코드", "호코드", "건축물대장PK"]
BANDS = [(band, *edges) for band, edges in config.AREA_BANDS.items()]

Values = dict[str, dict[str, list[int]]]  # complex_no -> area band -> middle, lowest, highest (만원), homes


class GongsiError(Exception):
    """The page or the file is not what it should be."""


# ── what is known ───────────────────────────────────────────────────────────


@cache
def _book(path: Path) -> dict[str, dict[str, Any]]:
    return json.loads(path.read_text(encoding="utf-8"))


def of(conn: sqlite3.Connection, complex_no: str, band: str) -> dict[str, list[int]]:
    """{"2026": [middle, lowest, highest, homes]} of one complex. What the server read itself comes before the file."""
    out = dict(_book(config.GONGSI).get(complex_no, {}).get(band, {}))
    for year, values in repo.get_setting(conn, YEARS, {}).items():
        if own := values.get(complex_no, {}).get(band):
            out[year] = own
    return dict(sorted(out.items()))


def state(conn: sqlite3.Connection) -> dict[str, Any]:
    return {k: repo.get_setting(conn, key) for k, key in (("asked_at", ASKED), ("edition", READ), ("trouble", TROUBLE))}


# ── reading ─────────────────────────────────────────────────────────────────


def plain(name: str) -> str:
    """The same complex is written in many ways: e편한세상, 이-편한세상, 더샾, SK VIEW."""
    name = re.sub(r"\(.*?\)", "", name).lower()
    name = re.sub(r"(이|e)-?편한세상", "이편한세상", name)
    name = re.sub(r"(아파트|단지|마을|[\s·,.\-&])", "", name)
    return name.replace("더샾", "더샵").replace("skview", "sk뷰")


def _district(name: str) -> str:
    """성남시 분당구 is 성남분당구 there."""
    city, _, part = name.partition(" ")
    return city.removesuffix("시") + part if part else city


def scan(file: IO[bytes], book: dict[str, dict[str, Any]], complexes: Iterable[tuple[str, str, str, str]]) -> tuple[str, Values]:
    """Read the ZIP. ``complexes``: number, name, district and dong of each. Returns the year and the values."""
    codes = {str(code).encode(): no for no, own in book.items() for code in own["codes"]}
    names = {(_district(district), dong, plain(name)): no for no, name, district, dong in complexes if no not in book}
    found: dict[tuple[str, str], list[int]] = {}
    year = ""
    try:
        with zipfile.ZipFile(file) as z, z.open(max(z.infolist(), key=lambda i: i.file_size)) as lines:
            head = lines.readline().decode("utf-8-sig").strip().strip('"').split('","')
            where = [head.index(k) for k in ("시군구", "동리", "단지명")]
            if head[-6:] != TAIL or head[0] != "기준연도":
                raise GongsiError(f"공시가격 자료의 칸이 다릅니다: {head}")
            last, no = b"", None
            for line in lines:
                front, area, price, code, *_ = line.rsplit(b'","', 6)
                if code != last:  # the homes of a complex stand together
                    last, no = code, codes.get(code)
                    if no is None and names:
                        cells = front.decode("utf-8").split('","')
                        no = names.get((cells[where[0]], cells[where[1]], plain(cells[where[2]])))
                    year = year or front[1:5].decode()
                if no is None:
                    continue
                size = float(area)
                for band, low, high in BANDS:
                    if low <= size <= high:
                        found.setdefault((no, band), []).append(int(price) // 10000)
    except (zipfile.BadZipFile, ValueError, UnicodeDecodeError) as e:
        raise GongsiError(f"공시가격 자료를 읽을 수 없습니다 ({type(e).__name__}: {e})") from e
    values: Values = {}
    for (no, band), prices in sorted(found.items()):
        values.setdefault(no, {})[band] = [round(median(prices)), min(prices), max(prices), len(prices)]
    return year, values


def _check(year: str, values: Values, book: dict[str, dict[str, Any]]) -> None:
    """A file with other units or half of the country missing must not reach the screen."""
    steps, missing = [], 0
    for no, own in book.items():
        for band in config.AREA_BANDS:
            if before := [v for y, v in own.get(band, {}).items() if y <= year][-1:]:
                now = values.get(no, {}).get(band)
                missing += now is None
                steps += [now[0] / before[0][0]] if now else []
    if not steps or missing > len(steps) * 0.1 or not 0.5 < median(steps) < 2:
        raise GongsiError(f"{year}년 공시가격이 이상합니다: 찾은 것 {len(steps)}, 못 찾은 것 {missing}, 가운데 변화 {median(steps) if steps else None}")


# ── asking ──────────────────────────────────────────────────────────────────


def _edition(http: httpx.Client) -> tuple[str, str]:
    """The newest edition on the page: its name, such as 20260101, and the number to ask for it."""
    page = http.get(PAGE)
    page.raise_for_status()
    name = re.search(r'og:title" content="[^"]*공시가격 정보_(\d{8})"', page.text)
    key = re.search(r'id="publicDataDetailPk"[^>]*value="(uddi:[^"]+)"', page.text)
    if not name or not key:
        raise GongsiError("공공데이터포털의 공시가격 화면이 달라졌습니다")
    return name[1], key[1]


def _download(http: httpx.Client, key: str, out: IO[bytes]) -> None:
    form = {"publicDataPk": "3073746", "publicDataDetailPk": key, "atchFileId": "", "fileDetailSn": "1", "publicDataTyCode": "PR0051"}
    answer = http.post(f"{SITE}/tcs/dss/selectFileDataDownload.do", data=form)
    answer.raise_for_status()
    file = answer.json()
    if not file.get("atchFileId"):
        raise GongsiError(f"공시가격 파일의 주소를 받지 못했습니다: {file.get('error')}")
    ask = {"atchFileId": file["atchFileId"], "fileDetailSn": file.get("fileDetailSn") or "1"}
    with http.stream("GET", f"{SITE}/cmm/cmm/fileDownload.do", params=ask) as r:
        r.raise_for_status()
        for part in r.iter_bytes(1 << 20):
            out.write(part)
            if out.tell() > MOST_BYTES:
                raise GongsiError("공시가격 파일이 너무 큽니다")
    out.seek(0)


def refresh(db_path: Path | str | None = None, client: Callable[[], httpx.Client] | None = None, now: datetime | None = None) -> bool:
    """Look once a week whether there is a new edition, and read it. Returns whether there was one."""
    now = now or datetime.now(KST)
    with db.session(db_path) as conn:
        asked, read = repo.get_setting(conn, ASKED), repo.get_setting(conn, READ)
        if asked and now - datetime.fromisoformat(asked) < EVERY:
            return False
        repo.set_setting(conn, ASKED, now.isoformat(timespec="seconds"))  # first, so that a failing file is not fetched every hour
        complexes = [tuple(r) for r in conn.execute("SELECT complex_no, name, district, dong FROM complexes")]
    try:
        with client() if client else httpx.Client(headers=NAME, timeout=httpx.Timeout(90, connect=15), follow_redirects=True) as http:
            edition, key = _edition(http)
            if edition == read:
                year = None
            else:
                with tempfile.TemporaryFile() as file:
                    _download(http, key, file)
                    book = _book(config.GONGSI)
                    year, values = scan(file, book, complexes)
                    _check(year, values, book)
    except (httpx.HTTPError, GongsiError, OSError, ValueError) as e:
        log.warning("공시가격을 받지 못했습니다: %s: %s", type(e).__name__, e)
        with db.session(db_path) as conn:
            repo.set_setting(conn, TROUBLE, {"at": now_iso(), "why": f"{type(e).__name__}: {e}"[:200]})
        return False
    with db.session(db_path) as conn:
        conn.execute("BEGIN IMMEDIATE")
        repo.set_setting(conn, TROUBLE, None)
        if year:
            repo.set_setting(conn, YEARS, {**repo.get_setting(conn, YEARS, {}), year: values})
            repo.set_setting(conn, READ, edition)
            log.info("%s년 공시가격: %d단지", year, len(values))
    return bool(year)
