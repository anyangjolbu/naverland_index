from __future__ import annotations

import httpx
import pytest

from server.naver_offers import NaverBlocked, NaverClient, NaverError, collect

GROUPS = {
    "isSuccess": True,
    "result": [
        {
            "representativePyeongName": "25평",
            "representativePyeongNumber": 7,
            "pyeongTypes": [
                {"number": 7, "name": "84A", "exclusiveArea": 59.96, "supplyArea": 84.1, "householdCount": 746},
            ],
        },
        {
            "representativePyeongName": "33평",
            "representativePyeongNumber": 19,
            "pyeongTypes": [
                {"number": 18, "name": "109C", "exclusiveArea": 84.99, "householdCount": 100},
                {"number": 19, "name": "110D", "exclusiveArea": 84.99, "householdCount": 200},
            ],
        },
        {
            "representativePyeongName": "18평",
            "representativePyeongNumber": 1,
            "pyeongTypes": [
                {"number": 1, "name": "61A", "exclusiveArea": 39.1, "householdCount": 268},
            ],
        },
    ],
}

PRICES = {
    7: {
        "59.96": [
            {"articleNumber": 1, "tradeType": "A1", "dealPrice": 2_350_000_000},
            {"articleNumber": 2, "tradeType": "A1", "dealPrice": 2_300_000_000},
            {"articleNumber": 3, "tradeType": "A1", "dealPrice": 2_350_000_000},
        ]
    },
    18: {"84.99": [{"articleNumber": 4, "tradeType": "A1", "dealPrice": 3_100_000_000}]},
    19: {
        "84.99": [
            {"articleNumber": 5, "tradeType": "A1", "dealPrice": 2_900_000_000},
            {"articleNumber": 6, "tradeType": "B1", "dealPrice": 1_000_000_000},
        ]
    },
}


def _client() -> NaverClient:
    seen: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(str(request.url))
        if request.url.path.endswith("/complex/pyeongGroups"):
            return httpx.Response(200, json=GROUPS)
        if request.url.path.endswith("/complex/asking-price"):
            number = int(request.url.params["pyeongTypeNumber"])
            return httpx.Response(200, json={"isSuccess": True, "result": PRICES.get(number, {})})
        return httpx.Response(404, json={"isSuccess": False})

    client = NaverClient(http=httpx.Client(transport=httpx.MockTransport(handler)), sleep=lambda _: None)
    client.seen = seen  # type: ignore[attr-defined]
    return client


def test_offers_combines_subtypes_and_ignores_other_trades() -> None:
    client = _client()
    offers = client.offers("111515")

    assert offers["59"].min_price == 230_000
    assert offers["59"].listing_count == 3
    assert offers["59"].max_price == 235_000
    assert offers["59"].book == {230_000: 1, 235_000: 2}
    assert offers["59"].pyeongs == (7,)

    # 84㎡ 의 두 하위 평형을 합치고, 매매가 아닌 매물은 뺀다
    assert offers["84"].min_price == 290_000
    assert offers["84"].listing_count == 2
    assert offers["84"].pyeongs == (18, 19)


def test_band_without_plan_is_left_out() -> None:
    client = _client()
    offers = client.offers("111515", bands=("59",))
    assert list(offers) == ["59"]


def test_bad_response_raises() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"isSuccess": False, "message": "nope"})

    client = NaverClient(http=httpx.Client(transport=httpx.MockTransport(handler)), sleep=lambda _: None)
    with pytest.raises(NaverError):
        client.pyeong_groups("111515")


@pytest.mark.parametrize(
    "response",
    [
        httpx.Response(403, json={"statusCode": 403, "message": "blocked"}),
        httpx.Response(200, text="<html>blocked</html>", headers={"content-type": "text/html; charset=utf-8"}),
    ],
)
def test_refusal_or_html_page_marks_blocked(response: httpx.Response) -> None:
    client = NaverClient(http=httpx.Client(transport=httpx.MockTransport(lambda _r: response)), sleep=lambda _: None)
    with pytest.raises(NaverBlocked):
        client.pyeong_groups("111515")


def test_collect_stops_on_first_block_without_hammering() -> None:
    seen: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(str(request.url))
        return httpx.Response(403, json={"statusCode": 403})

    client = NaverClient(http=httpx.Client(transport=httpx.MockTransport(handler)), sleep=lambda _: None)
    seeds = [{"complex_no": str(n), "name": f"단지{n}"} for n in range(1, 8)]
    status: dict = {}
    rows = collect(seeds, client=client, out_status=status)

    assert status["blocked"] is True
    assert status["processed"] == 0
    assert len(seen) == 1  # 첫 차단 후 나머지 단지는 건드리지 않는다
    assert len(rows) == 1 and "error" in rows[0]


def test_collect_aborts_after_five_consecutive_failures() -> None:
    seen: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(str(request.url))
        return httpx.Response(500, text="oops")

    client = NaverClient(http=httpx.Client(transport=httpx.MockTransport(handler)), sleep=lambda _: None)
    seeds = [{"complex_no": str(n), "name": f"단지{n}"} for n in range(1, 12)]
    status: dict = {}
    rows = collect(seeds, client=client, out_status=status)

    assert status["aborted"] is True and status["blocked"] is False
    assert len(rows) == 5
    assert len(seen) == 5 * 3  # 실패한 5곳에서만 재시도(3회씩), 나머지는 중단
