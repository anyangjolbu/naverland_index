"""보유세 셈(web_mobile/assets/tax.js)을 국토교통부의 모의계산과 법의 숫자에 맞춰 본다. 금액은 만원."""

import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

ASSETS = Path(__file__).resolve().parent.parent / "web_mobile" / "assets"
NODE = shutil.which("node")
if NODE and int(subprocess.run([NODE, "--version"], capture_output=True, text=True).stdout[1:].split(".")[0]) < 22:
    NODE = None  # it cannot read the modules of the app
needs_node = pytest.mark.skipif(not NODE, reason="needs node 22 or later")

ME = {"live": "here", "joint": False, "age": 45, "owned": 0, "lived": 0, "others": []}
YEARS = range(2025, 2031)


def plans(*asks):
    """asks: (who, prices by year in 억, options). One start of node for all of them."""
    code = f"""
import {{ plan }} from {json.dumps((ASSETS / "tax.js").as_uri())};
const asks = JSON.parse(await new Promise((ok) => {{ let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => ok(s)); }}));
console.log(JSON.stringify(asks.map(([who, home, options]) => plan(who, home, options))));"""
    sent = [
        ({**ME, **who}, {"prices": {y: p * 10000 for y, p in prices.items()}, "old": True, "watched": True}, {"last": max(prices), **options})
        for who, prices, options in asks
    ]
    done = subprocess.run([NODE, "--input-type=module", "-e", code], input=json.dumps(sent), capture_output=True, encoding="utf-8", timeout=60)
    assert done.returncode == 0, done.stderr
    return json.loads(done.stdout)


def flat(price):
    return dict.fromkeys(YEARS, price)


# 국토교통부가 2026년 공시가격을 내며 함께 낸 1주택자 모의계산: 2025년과 2026년 공시가격(억), 2026년 보유세
MINISTRY = {
    "래미안원베일리": (34.36, 45.69, 2855),
    "신현대9차": (34.76, 47.26, 2919),
    "서울숲리버뷰자이": (13.84, 17.69, 475),
    "마포래미안푸르지오": (13.16, 17.23, 439),
    "잠실엘스": (18.65, 23.35, 859),
    "공릉 풍림": (5.24, 5.58, 71),
    "방학 대상현대": (5.02, 5.21, 66),
}


@needs_node
def test_agrees_with_the_ministry():
    ours = plans(*[({}, {2025: a, 2026: b}, {}) for a, b, _ in MINISTRY.values()])
    for (name, (*_, want)), years in zip(MINISTRY.items(), ours):
        assert years[0]["total"] == pytest.approx(want, rel=0.01), name


@needs_node
def test_living_there_decides_from_2027():
    here, rent, joint, joint_rent = plans(
        ({}, flat(13), {}), ({"live": "rent"}, flat(13), {}), ({"joint": True}, flat(18), {}), ({"joint": True, "live": "rent"}, flat(19), {})
    )
    assert here[0]["total"] == rent[0]["total"]  # 2026년까지는 1주택이면 사는지 묻지 않는다
    assert all(y["high"] == 0 for y in here[1:])  # 14억까지는 종부세가 없다
    assert all(y["high"] == 0 for y in rent[1:])  # 12억만 빼 주지만, 1주택은 14억을 넘어야 낸다
    assert [y["state"]["minus"] * y["state"]["times"] for y in joint[1:]] == [180000] * 4  # 9억씩
    assert all(y["high"] == 0 for y in joint[1:]) and all(y["high"] > 0 for y in joint_rent[1:])

    here, rent = plans(({}, flat(20), {}), ({"live": "rent"}, flat(20), {}))
    assert here[1]["state"]["minus"] == 140000 and rent[1]["state"]["minus"] == 120000
    assert all(b["total"] > a["total"] for a, b in zip(here[1:], rent[1:]))


@needs_node
def test_credits_of_age_and_years():
    old = {"age": 70, "owned": 15, "lived": 15}
    here, rent = plans((old, flat(50), {}), ({**old, "live": "rent", "lived": 0}, flat(50), {}))
    assert [y["state"]["rate"] for y in here] == [0.8] * 5
    assert [round(y["state"]["cut"]) for y in here][1:] == [800, 600, 600, 600]  # 깎아 주는 값의 끝
    assert [y["state"]["rate"] for y in rent] == [0.8, 0.65, 0.4, 0.4, 0.4]  # 15년 넘게 가진 몫은 50%, 25%, 그 뒤로 없다


@needs_node
def test_more_homes_and_the_cap():
    two, three, ended, kept = plans(
        ({"others": [100000]}, flat(20), {}), ({"others": [100000, 80000], "live": "other"}, flat(20), {}), ({}, flat(8), {"keep": False}), ({}, flat(8), {})
    )
    assert two[1]["state"]["minus"] == pytest.approx(40000 + 50000 * 20 / 30)  # 사는 집의 몫만큼 더 빼 준다
    assert three[1]["state"]["minus"] == pytest.approx(40000 + 50000 * 10 / 38)
    assert ended[0]["total"] == kept[0]["total"] and all(a["total"] > b["total"] for a, b in zip(ended[1:], kept[1:]))
    for years in (two, three):
        for a, b in zip(years, years[1:]):
            assert b["parts"]["main"] + b["parts"]["state"] <= 1.5 * (a["parts"]["main"] + a["parts"]["state"]) * 1.1  # 지난해 몫은 과세표준상한 없이 세어 조금 더 크다


def test_every_file_asks_for_the_same_copy():
    """A module asked for under two addresses is loaded twice, and what one copy remembers the other does not know."""
    files = [p for p in ASSETS.glob("*.js") if not p.name.startswith("tour")] + [ASSETS.parent / "index.html"]
    text = "\n".join(p.read_text(encoding="utf-8") for p in files)
    for name in ("tax.js", "tax-view.js", "detail.js", "offers.js", "history.js"):
        assert len(set(re.findall(rf"[/\"]{re.escape(name)}\?v=(\w+)", text))) == 1, name
