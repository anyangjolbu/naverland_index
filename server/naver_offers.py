"""Asking prices straight from Naver Land's own web API (fin.land.naver.com).

The Richgo client is paused while they decide whether automated collection is allowed. Naver's new
site (fin.land.naver.com) exposes the same numbers its own pages show through ``/front-api/v1``:

* ``GET /complex/pyeongGroups?complexNumber=...``     -> every floor plan and its exclusive area
* ``GET /complex/asking-price?complexNumber=...``     -> every sale listing of one floor plan

No login, cookie or token is needed. The API is called politely (one request at a time with a
pause) and is meant to be run from this PC, not from a cloud host: Naver drops cloud IPs.

Usage::

    python -m server.naver_offers --complex 111515 22675
    python -m server.naver_offers --sample 10
    python -m server.naver_offers --all --out data/naver_offers.json
"""

from __future__ import annotations

import argparse
import json
import logging
import os
import random
import time
from collections import Counter
from collections.abc import Callable, Iterable
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Any

import httpx

from . import config
from .models import KST

log = logging.getLogger("naverland.naver")

# Optional relay (e.g. Cloudflare Worker) can override the API base and send a token header.
BASE_URL = os.environ.get("NAVERLAND_NAVER_API", "https://fin.land.naver.com/front-api/v1").rstrip("/")
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "ko-KR,ko;q=0.9",
    "Referer": "https://fin.land.naver.com/",
    "x-page-url": "https://fin.land.naver.com/",
}
TIMEOUT = 20.0
PAUSE = float(os.environ.get("NAVERLAND_NAVER_PAUSE", "1.2"))  # seconds between requests
JITTER = float(os.environ.get("NAVERLAND_NAVER_JITTER", "0.5"))  # extra random spacing, never fixed rhythm
RETRIES = 3

# (band, min exclusive area, max exclusive area)
BANDS: tuple[tuple[str, float, float], ...] = (
    ("59", config.AREA_MIN, config.AREA_MAX),
    ("84", config.AREA_84_MIN, config.AREA_84_MAX),
)


class NaverError(Exception):
    """Naver gave no usable answer."""


class NaverBlocked(NaverError):
    """Naver refused or throttled us (401/403/451/429/HTML block page): stop the whole run."""


@dataclass(frozen=True)
class Pyeong:
    number: int
    name: str
    exclusive_area: float
    supply_area: float | None = None
    households: int = 0


@dataclass(frozen=True)
class Offer:
    band: str
    min_price: int  # 만원
    listing_count: int
    max_price: int | None = None
    book: dict[int, int] = field(default_factory=dict)  # 가격(만원) -> 매물 수
    pyeongs: tuple[int, ...] = ()
    observed_on: str = ""


@dataclass
class NaverClient:
    """One connection, one request at a time."""

    http: httpx.Client | None = None
    sleep: Callable[[float], None] = time.sleep
    requests: int = 0

    def __post_init__(self) -> None:
        if self.http is None:
            headers = dict(HEADERS)
            token = os.environ.get("NAVERLAND_RELAY_TOKEN", "").strip()
            if token:
                headers["x-relay-token"] = token
            self.http = httpx.Client(headers=headers, timeout=TIMEOUT, follow_redirects=True)

    def close(self) -> None:
        if self.http is not None:
            self.http.close()

    def _get(self, path: str, params: dict[str, Any]) -> Any:
        assert self.http is not None
        last = "unknown"
        for attempt in range(RETRIES):
            if self.requests:
                wait = PAUSE * (2 ** attempt if attempt else 1)
                if JITTER > 0:
                    wait += random.uniform(0, JITTER)
                self.sleep(wait)
            self.requests += 1
            try:
                r = self.http.get(BASE_URL + path, params=params)
            except httpx.RequestError as e:
                last = f"{type(e).__name__}: {e}"
                continue
            if r.status_code in (401, 403, 451):
                raise NaverBlocked(f"HTTP {r.status_code}: 접근 차단 응답")
            if r.status_code == 429:
                last = "HTTP 429"
                wait = float(r.headers.get("Retry-After") or (5 * 2**attempt))
                self.sleep(min(wait, 60.0))
                if attempt == RETRIES - 1:
                    raise NaverBlocked("요청 제한(HTTP 429)이 계속됩니다")
                continue
            if r.status_code >= 500:
                last = f"HTTP {r.status_code}"
                continue
            if r.status_code != 200:
                raise NaverError(f"HTTP {r.status_code}: {r.text[:200]}")
            ctype = r.headers.get("content-type", "")
            if "text/html" in ctype:
                raise NaverBlocked("HTML 차단 페이지가 돌아왔습니다")
            try:
                payload = r.json()
            except ValueError as e:
                raise NaverError("응답이 JSON 이 아닙니다") from e
            if not isinstance(payload, dict) or not payload.get("isSuccess", True):
                raise NaverError(f"응답 오류: {str(payload)[:200]}")
            return payload.get("result")
        if last == "HTTP 429":
            raise NaverBlocked(f"요청 실패 ({last})")
        raise NaverError(f"요청 실패 ({last})")

    def pyeong_groups(self, complex_no: str) -> list[Pyeong]:
        groups = self._get("/complex/pyeongGroups", {"complexNumber": complex_no}) or []
        out: list[Pyeong] = []
        for g in groups:
            for t in g.get("pyeongTypes") or []:
                try:
                    out.append(
                        Pyeong(
                            number=int(t["number"]),
                            name=str(t.get("name") or ""),
                            exclusive_area=float(t["exclusiveArea"]),
                            supply_area=_float_or_none(t.get("supplyArea")),
                            households=int(t.get("householdCount") or 0),
                        )
                    )
                except (KeyError, TypeError, ValueError):
                    continue
        return out

    def asking_prices(self, complex_no: str, pyeong_number: int) -> list[int]:
        """Every sale listing price (만원) of one floor plan. Empty when there is none."""
        result = self._get(
            "/complex/asking-price",
            {
                "complexNumber": complex_no,
                "pyeongTypeNumber": pyeong_number,
                "realEstateType": "A01",
                "tradeType": "A1",
            },
        ) or {}
        prices: list[int] = []
        if isinstance(result, dict):
            for listings in result.values():
                for a in listings or []:
                    if not isinstance(a, dict):
                        continue
                    if a.get("tradeType") not in (None, "A1"):
                        continue
                    won = a.get("dealPrice") or 0
                    try:
                        won = int(won)
                    except (TypeError, ValueError):
                        continue
                    if won > 0:
                        prices.append(won // 10_000)  # 원 -> 만원
        return prices

    def offers(self, complex_no: str, bands: Iterable[str] = ("59", "84")) -> dict[str, Offer]:
        """Lowest asking price and listing count per area band for one complex."""
        wanted = set(bands)
        pyeongs = self.pyeong_groups(complex_no)
        today = datetime.now(KST).date().isoformat()
        out: dict[str, Offer] = {}
        for band, lo, hi in BANDS:
            if band not in wanted:
                continue
            own = [p for p in pyeongs if lo <= p.exclusive_area <= hi]
            if not own:
                continue
            prices: list[int] = []
            used: list[int] = []
            for p in own:
                got = self.asking_prices(complex_no, p.number)
                if got:
                    prices.extend(got)
                    used.append(p.number)
            if not prices:
                continue
            out[band] = Offer(
                band=band,
                min_price=min(prices),
                listing_count=len(prices),
                max_price=max(prices),
                book=dict(sorted(Counter(prices).items())),
                pyeongs=tuple(used),
                observed_on=today,
            )
        return out


def _float_or_none(value: Any) -> float | None:
    try:
        return None if value is None else float(value)
    except (TypeError, ValueError):
        return None


# ── seeds / CLI ──────────────────────────────────────────────────────────────


def _seeds() -> list[dict[str, Any]]:
    """All canonical complexes with their names, largest first."""
    out: list[dict[str, Any]] = []
    seen: set[str] = set()
    for path, key in (
        (config.COMPLEXES_SEED, "complex_name"),
        (config.SEOUL_2008_SEED, "complex_name"),
        (config.GYEONGGI_SEED, "complex_name"),
    ):
        if not path.exists():
            continue
        for c in json.loads(path.read_text(encoding="utf-8")):
            no = str(c.get("complex_no") or "")
            if not no or no in seen:
                continue
            seen.add(no)
            out.append(
                {
                    "complex_no": no,
                    "name": c.get(key) or c.get("name") or no,
                    "district": c.get("district") or "",
                    "households": c.get("household_cnt") or c.get("households") or 0,
                    "rank": c.get("rank") or 9999,
                }
            )
    return out


def collect(
    complexes: list[dict[str, Any]],
    *,
    bands: Iterable[str] = ("59", "84"),
    client: NaverClient | None = None,
    progress: Callable[[str], None] = log.info,
    on_batch: Callable[[list[dict[str, Any]]], None] | None = None,
    batch: int = 20,
    out_status: dict[str, Any] | None = None,
    max_consecutive_failures: int = 5,
) -> list[dict[str, Any]]:
    own = client is None
    cli = client or NaverClient()
    rows: list[dict[str, Any]] = []
    pending: list[dict[str, Any]] = []
    status = out_status if out_status is not None else {}
    status.setdefault("blocked", False)
    status.setdefault("aborted", False)
    status["processed"] = 0
    streak = 0
    try:
        for i, c in enumerate(complexes, 1):
            no, name = str(c["complex_no"]), c.get("name") or c.get("complex_name") or ""
            try:
                found = cli.offers(no, bands)
            except NaverBlocked as e:
                progress(f"[{i}/{len(complexes)}] {name}({no}): 차단 감지 — 수집 즉시 중단 ({e})")
                rows.append({"complex_no": no, "name": name, "error": str(e)})
                status["blocked"] = True
                status["reason"] = str(e)
                break
            except NaverError as e:
                streak += 1
                progress(f"[{i}/{len(complexes)}] {name}({no}): 실패 {e} (연속 {streak}회)")
                rows.append({"complex_no": no, "name": name, "error": str(e)})
                if streak >= max_consecutive_failures:
                    progress(f"연속 실패 {streak}회 — 피해를 줄이기 위해 수집을 중단합니다")
                    status["aborted"] = True
                    status["reason"] = str(e)
                    break
                continue
            streak = 0
            status["processed"] = i
            for band, offer in found.items():
                row = {
                    "complex_no": no,
                    "name": name,
                    "band": band,
                    "min_price": offer.min_price,
                    "listing_count": offer.listing_count,
                    "max_price": offer.max_price,
                    "book": {str(k): v for k, v in offer.book.items()},
                    "pyeongs": list(offer.pyeongs),
                    "observed_on": offer.observed_on,
                }
                rows.append(row)
                pending.append(row)
            if found:
                parts = " · ".join(
                    f"{b}㎡ {o.min_price:,}만원({o.listing_count}건)" for b, o in found.items()
                )
            else:
                parts = "59/84 매물 없음"
            progress(f"[{i}/{len(complexes)}] {name}({no}): {parts}")
            if on_batch and len(pending) >= batch:
                on_batch(pending)
                pending = []
            if i < len(complexes):
                cli.sleep(PAUSE)
        if on_batch and pending:
            on_batch(pending)
    finally:
        if own:
            cli.close()
    return rows


def push_offers(
    rows: list[dict[str, Any]],
    base_url: str,
    token: str,
    *,
    http: httpx.Client | None = None,
    chunk: int = 500,
) -> int:
    """Send collected offers to the Railway app (POST /api/ingest/offers). Returns how many were saved."""
    offers = [
        {
            "complex_no": r["complex_no"],
            "area_band": r["band"],
            "date": r.get("observed_on") or datetime.now(KST).date().isoformat(),
            "min_price": r["min_price"],
            "listing_count": r["listing_count"],
        }
        for r in rows
        if "error" not in r and r.get("min_price")
    ]
    if not offers:
        return 0
    own = http is None
    c = http or httpx.Client(timeout=60.0)
    saved = 0
    try:
        url = base_url.rstrip("/") + "/api/ingest/offers"
        for i in range(0, len(offers), chunk):
            r = c.post(
                url,
                json={"offers": offers[i : i + chunk]},
                headers={"x-ingest-token": token, "Content-Type": "application/json"},
            )
            if r.status_code != 200:
                raise NaverError(f"전송 실패 HTTP {r.status_code}: {r.text[:200]}")
            saved += int(r.json().get("saved", 0))
    finally:
        if own:
            c.close()
    return saved


def _token(arg_token: str | None) -> str:
    import os

    tok = (arg_token or os.environ.get("NAVERLAND_INGEST_TOKEN") or "").strip()
    if tok:
        return tok
    for path in (config.DATA_DIR / "ingest_token.txt", Path("data") / "ingest_token.txt"):
        if path.exists():
            return path.read_text(encoding="utf-8").strip()
    return ""


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    p = argparse.ArgumentParser(description="네이버 부동산(fin.land.naver.com) 호가 직접 수집")
    p.add_argument("--complex", nargs="*", default=[], help="단지 번호(네이버 complexNo)")
    p.add_argument("--sample", type=int, default=0, help="시드에서 앞의 N개 단지")
    p.add_argument("--all", action="store_true", help="시드의 모든 단지 (오래 걸림)")
    p.add_argument("--band", action="append", choices=("59", "84"), default=None)
    p.add_argument("--out", type=Path, default=None, help="결과 JSON 저장 경로")
    p.add_argument("--push", default=None, metavar="URL", help="Railway 앱 주소로 결과 전송")
    p.add_argument("--token", default=None, help="수집 토큰 (기본: NAVERLAND_INGEST_TOKEN 또는 data/ingest_token.txt)")
    args = p.parse_args(argv)

    seeds = _seeds()
    by_no = {str(c["complex_no"]): c for c in seeds}
    if args.complex:
        targets = [by_no.get(no, {"complex_no": no, "name": no}) for no in args.complex]
    elif args.sample:
        targets = seeds[: args.sample]
    elif args.all:
        targets = seeds
    else:
        p.error("--complex, --sample, --all 중 하나를 지정하세요")

    bands = tuple(args.band) if args.band else ("59", "84")
    pushed = 0
    if args.push:
        token = _token(args.token)
        if not token:
            p.error("--push 에는 NAVERLAND_INGEST_TOKEN 환경변수나 data/ingest_token.txt 가 필요합니다")

        def _flush(batch_rows: list[dict[str, Any]]) -> None:
            nonlocal pushed
            pushed += push_offers(batch_rows, args.push, token)
            log.info("Railway 전송 누적 %d건", pushed)

        rows = collect(targets, bands=bands, on_batch=_flush)
    else:
        rows = collect(targets, bands=bands)
    ok = [r for r in rows if "error" not in r]
    print(f"\n{len(ok)}개 가격 확인 / {len(targets)}개 단지")
    for r in ok:
        print(f"  {r['name']:<20} {r['band']}㎡  {r['min_price']:>9,}만원  매물 {r['listing_count']:>4}건  ({r['observed_on']})")
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(
            json.dumps({"collected_at": datetime.now(KST).isoformat(timespec="seconds"), "offers": rows}, ensure_ascii=False, indent=1),
            encoding="utf-8",
        )
        print(f"저장: {args.out}")
    if args.push:
        print(f"Railway 전송 완료: {pushed}건")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
