"""Contract-shaped sample data for working on the web pages without the real server.

    python tests/mock_api.py [port]

Everything is made up but deterministic. POST /api/sweep plays a two-second check that ends in new events.
"""

from __future__ import annotations

import json
import queue
import random
import sys
import threading
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
KST = timezone(timedelta(hours=9))
NOW = datetime.now(KST).replace(microsecond=0)
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2"}


def iso(d: datetime) -> str:
    return d.isoformat(timespec="seconds")


def days(n: int) -> list[str]:
    return [(NOW - timedelta(days=i)).date().isoformat() for i in range(n - 1, -1, -1)]


def walk(rng: random.Random, end: float, n: int, vol: float) -> list[float]:
    """Random walk that finishes at ``end``."""
    out = [end]
    for _ in range(n - 1):
        out.append(out[-1] * (1 + rng.gauss(0, vol)))
    return out[::-1]


def won(v: int) -> str:
    eok, man = divmod(v, 10000)
    return " ".join(x for x in (f"{eok}억" if eok else "", f"{man:,}만" if man or not eok else "") if x)


def build() -> dict:
    complexes, details = [], {}
    for c in json.loads((ROOT / "complexes.json").read_text(encoding="utf8")):
        no, rng = c["complex_no"], random.Random(c["complex_no"])
        quality = "mixed_area" if no == "141005" else "no_listing" if c["rank"] in (37, 88) else "ok"
        low = round(rng.uniform(95000, 300000) / 1000) * 1000
        book, price = [], low
        for _ in range(rng.randint(3, 18)):
            n = rng.choice([1, 1, 1, 2, 2, 3, 5, 9, rng.randint(6, 30)])
            book.append({"price": price, "count": n, "delta": rng.choice([0, 0, 0, 0, 1, 2, n, -1])})
            price += rng.choice([1000, 1000, 2000, 3000, 5000, 10000])
        if rng.random() < 0.5:
            book.insert(1, {"price": low + 500, "count": 0, "delta": -1})
        if quality == "no_listing":
            low, book = None, []
        total = sum(b["count"] for b in book)
        prices = [round(v / 500) * 500 for v in walk(rng, low or 150000, 120, 0.004)]
        if low is None:
            prices = prices[:90] + [None] * 30
        deal = {"price": round((low or 150000) * rng.uniform(0.9, 1.08) / 500) * 500, "date": days(60)[rng.randrange(60)], "floor": rng.randint(1, 30)}
        week = prices[-8]
        row = {
            "complex_no": no, "name": c["complex_name"], "district": c["district"], "dong": rng.choice(["가락동", "반포동", "도곡동", "상일동", None]),
            "households": c["household_cnt"], "rank": c["rank"], "min_price": low, "mode_price": low and low + 5000, "listing_count": total,
            "change_7d": {"price": low - week, "pct": round((low / week - 1) * 100, 2), "count": rng.randint(-6, 9)} if low and week else {"price": None, "pct": None, "count": None},
            "last_deal": None if c["rank"] == 60 else deal, "gap_pct": round((low / deal["price"] - 1) * 100, 1) if low and c["rank"] != 60 else None,
            "spark": prices[-30:], "watched": c["rank"] in (2, 5), "quality": quality, "changed_at": iso(NOW - timedelta(hours=rng.randint(1, 90))),
        }
        complexes.append(row)
        half = len(book) // 2
        split = [book[:half], book[half:]] if len(book) > 10 else [book]
        details[no] = {
            "complex": row,
            "unit_types": [{"id": i, "pyeong_type": 24 + i, "area_min": 50.48 if quality == "mixed_area" else 59.9, "area_max": 59.97, "households": 400 + i, "mixed_area": quality == "mixed_area",
                            "listing_count": sum(b["count"] for b in part), "min_price": min((b["price"] for b in part if b["count"]), default=None),
                            "mode_price": max(part, key=lambda b: b["count"])["price"] if part else None, "observed_at": row["changed_at"], "book": part} for i, part in enumerate(split)],
            "prices": [{"date": d, "min_price": p} for d, p in zip(days(120), prices)],
            "counts": [{"date": d, "sale": max(0, round(v)), "jeonse": max(0, round(v * 0.4)), "rent": max(0, round(v * 0.6))} for d, v in zip(days(400), walk(rng, max(total, 1), 400, 0.02))],
            "monthly": [{"ym": f"{2016 + i // 12}-{i % 12 + 1:02}", "sise": round(v), "jeonse": round(v * 0.52), "offer_min": round(v * 0.97) if i > 118 else None} for i, v in enumerate(walk(rng, low or 150000, 132, 0.015))],
            "deals": sorted(({"date": days(1400)[rng.randrange(1400)], "price": round((low or 150000) * rng.uniform(0.72, 1.06) / 500) * 500, "floor": rng.randint(-1, 35) or None,
                              "dong": rng.choice([None, "101동", "507동"]), "area": 59.96, "type": rng.choice(["중개거래", "직거래"])} for _ in range(rng.randint(0, 90))), key=lambda d: d["date"], reverse=True),
            "events": [], "links": {"naver": f"https://fin.land.naver.com/complexes/{no}", "richgo": "https://m.richgo.ai/"},
        }

    rng = random.Random(7)
    events = [make_event(rng, i, complexes, NOW - timedelta(minutes=37 * (90 - i) + (90 - i) ** 2)) for i in range(1, 91)]
    for e in events:
        details[e["complex_no"]]["events"].insert(0, e)

    valid = sorted(c["min_price"] for c in complexes if c["quality"] == "ok")
    mean, median = round(sum(valid) / len(valid)), valid[len(valid) // 2]
    dates = days(233)
    points = [{"date": d, "mean": round(mean * a), "median": round(median * b / 500) * 500, "p25": round(valid[len(valid) // 4] * a), "p75": round(valid[len(valid) * 3 // 4] * a),
               "valid_count": 96 + i % 3, "level": round(100 * a, 2), "source": "v2" if i > 225 else "v1"} for i, (d, a, b) in enumerate(zip(dates, walk(rng, 0.966, 233, 0.002), walk(rng, 1, 233, 0.002)))]
    districts = []
    for name in dict.fromkeys(c["district"] for c in complexes):
        own = [c for c in complexes if c["district"] == name]
        ok = sorted(c["min_price"] for c in own if c["quality"] == "ok")
        districts.append({"name": name, "complexes": len(own), "households": sum(c["households"] for c in own), "valid_count": len(ok), "mean": round(sum(ok) / len(ok)), "median": ok[len(ok) // 2],
                          "listing_count": sum(c["listing_count"] for c in own), "change_7d": round(rng.gauss(0, 0.6), 2), "change_30d": round(rng.gauss(-0.3, 1.4), 2),
                          "spark": [{"date": d, "value": round(v)} for d, v in zip(days(90), walk(rng, ok[len(ok) // 2], 90, 0.003))]})
    sweep = {"running": False, "mode": "full", "started_at": iso(NOW - timedelta(minutes=9)), "finished_at": iso(NOW - timedelta(minutes=8)), "checked": 117, "changed": 12, "failed": 0, "error": None}
    return {
        "events": events, "details": details, "rng": rng, "sweep": sweep,
        "/api/summary": {"updated_at": iso(NOW - timedelta(hours=5)), "checked_at": sweep["finished_at"], "next_check_at": iso(NOW + timedelta(minutes=12)), "sweep": sweep,
                         "index": {**{k: points[-1][k] for k in ("date", "mean", "median", "p25", "p75", "valid_count", "level")}, "total": 100, "change": {"1d": -0.02, "7d": -0.41, "30d": 1.13}},
                         "listings": {"total": sum(c["listing_count"] for c in complexes), "change_1d": 21}, "today": {"new_listing": 37, "new_low": 4, "new_deal": 2}, "unread": 12},
        "index": {"points": points, "breaks": [{"date": dates[226], "label": "산정 방식 변경"}]},
        "/api/districts": {"districts": districts}, "/api/complexes": {"complexes": complexes},
        "/api/health": {"ok": True, "last_sweep_at": sweep["finished_at"], "last_error": None},
        "/api/settings": {"alerts": {"enabled": True, "kinds": {"new_listing": True, "new_low": True, "new_deal": True}, "top_n": 30, "watch": [c["complex_no"] for c in complexes if c["watched"]], "max_price": None,
                                     "quiet": {"enabled": True, "start": "23:00", "end": "08:00"}, "max_individual": 5},
                          "channels": {"windows": {"enabled": True}, "telegram": {"enabled": False, "bot_token_set": False, "chat_id": ""}, "discord": {"enabled": False, "webhook_url_set": False}}},
    }


def make_event(rng: random.Random, i: int, complexes: list[dict], at: datetime) -> dict:
    c = rng.choice([c for c in complexes if c["min_price"]])
    kind = rng.choice(["new_listing"] * 6 + ["new_low"] * 2 + ["new_deal"])
    low, n, prev, detail = c["min_price"], rng.randint(1, 4), None, {}
    if kind == "new_listing":
        exact = rng.random() < 0.6
        price = low + rng.choice([0, 3000, 8000])
        title = f"{c['name']} 59㎡ 신규 매물 {n}건" if exact else f"{c['name']} 59㎡ 신규 또는 가격조정 {n}건"
        body = f"{won(price)}부터 (현재 최저 {won(low)})" if exact else f"{won(price)}부터, 순증 {n - 1}건 (현재 최저 {won(low)})"
        detail = {"added": [[price, n]], "removed": [] if exact else [[price + 2000, 1]], "net": n - (not exact), "exact": exact, "since": iso(at - timedelta(hours=20))}
    elif kind == "new_low":
        price, prev, n = low, low + rng.choice([1000, 3000, 10000]), None
        title, body = f"{c['name']} 59㎡ 최저가 {won(price)}", f"{won(prev)}에서 {won(prev - price)} 내렸습니다"
    else:
        price, n = low - 4000, None
        title, body = f"{c['name']} 59㎡ 실거래 {won(price)}", "12월 8일 계약, 3층"
        detail = {"date": days(13)[0], "floor": 3, "dong": None, "area": 59.96}
    return {"id": i, "created_at": iso(at), "kind": kind, "complex_no": c["complex_no"], "complex_name": c["name"], "district": c["district"], "rank": c["rank"], "pyeong_type": 25, "price": price,
            "prev_price": prev, "delta_count": n, "title": title, "body": body, "important": kind == "new_low" or (kind == "new_listing" and price == low), "read": i <= 78, "detail": detail}


DATA = build()
CLIENTS: list[queue.Queue] = []


def broadcast(event: str, data: object) -> None:
    for q in list(CLIENTS):
        q.put(f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n")


def finish_sweep() -> None:
    now = datetime.now(KST)
    new = [make_event(DATA["rng"], len(DATA["events"]) + i, DATA["/api/complexes"]["complexes"], now) for i in (1, 2, 3)]
    DATA["events"] += new
    summary = DATA["/api/summary"]
    summary["unread"] += len(new)
    summary["checked_at"] = summary["updated_at"] = iso(now)
    DATA["sweep"].update(running=False, finished_at=iso(now), changed=3)
    broadcast("events", new)
    broadcast("sweep", DATA["sweep"])


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args: object) -> None:
        pass

    def reply(self, status: int, body: object, kind: str = "application/json") -> None:
        raw = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", f"{kind}; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        url = urlsplit(self.path)
        q = {k: v[0] for k, v in parse_qs(url.query).items()}
        if url.path == "/api/stream":
            return self.stream()
        if url.path == "/api/index":
            n = {"3m": 92, "6m": 183, "1y": 366}.get(q.get("range", "all"), 10_000)
            return self.reply(200, {**DATA["index"], "points": DATA["index"]["points"][-n:]})
        if url.path == "/api/events":
            rows = [e for e in reversed(DATA["events"]) if e["id"] < int(q.get("before_id", 10**9)) and q.get("kind", e["kind"]) == e["kind"]
                    and q.get("complex_no", e["complex_no"]) == e["complex_no"] and (q.get("important") not in ("1", "true") or e["important"])]
            page = rows[: int(q.get("limit", 50))]
            return self.reply(200, {"items": page, "next_before_id": page[-1]["id"] if len(rows) > len(page) else None})
        if url.path.startswith("/api/complexes/"):
            found = DATA["details"].get(url.path.rsplit("/", 1)[1])
            return self.reply(200, found) if found else self.reply(404, {"detail": "없는 단지입니다"})
        if url.path in DATA:
            return self.reply(200, DATA[url.path])
        file = (WEB / ("index.html" if url.path == "/" else url.path.lstrip("/"))).resolve()
        if file.is_relative_to(WEB) and file.is_file():
            return self.reply(200, file.read_bytes(), TYPES.get(file.suffix, "application/octet-stream"))
        self.reply(404, {"detail": "없는 주소입니다"})

    def body(self) -> dict:
        return json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")

    def do_POST(self) -> None:
        body = self.body()
        if self.path == "/api/sweep":
            if DATA["sweep"]["running"]:
                return self.reply(409, {"detail": "이미 수집 중입니다"})
            DATA["sweep"].update(running=True, mode="manual", started_at=iso(datetime.now(KST)), finished_at=None)
            broadcast("sweep", DATA["sweep"])
            threading.Timer(2, finish_sweep).start()
            return self.reply(202, {"started": True})
        if self.path == "/api/events/read":
            for e in DATA["events"]:
                e["read"] = e["read"] or e["id"] <= body["up_to_id"]
            DATA["/api/summary"]["unread"] = sum(not e["read"] for e in DATA["events"])
            return self.reply(200, {"unread": DATA["/api/summary"]["unread"]})
        if self.path == "/api/alerts/test":
            if body.get("channel") == "windows":
                return self.reply(200, {"ok": True})
            return self.reply(400, {"detail": "텔레그램 봇 토큰이 올바르지 않습니다. BotFather가 준 값을 다시 붙여 넣어 주세요."})
        self.reply(404, {"detail": "없는 주소입니다"})

    def do_PUT(self) -> None:
        patch = self.body()
        if patch.get("alerts", {}).get("top_n", 1) not in range(0, 101):
            return self.reply(422, {"detail": "상위 단지 수는 0에서 100 사이여야 합니다"})

        def merge(old: dict, new: dict) -> None:
            for k, v in new.items():
                if k in ("bot_token", "webhook_url"):
                    old[f"{k}_set"] = bool(v)
                elif isinstance(v, dict) and isinstance(old.get(k), dict):
                    merge(old[k], v)
                else:
                    old[k] = v

        merge(DATA["/api/settings"], patch)
        watch = DATA["/api/settings"]["alerts"]["watch"]
        for c in DATA["/api/complexes"]["complexes"]:
            c["watched"] = c["complex_no"] in watch
        self.reply(200, DATA["/api/settings"])

    def stream(self) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        q: queue.Queue = queue.Queue()
        CLIENTS.append(q)
        try:
            self.wfile.write(b": connected\n\n")
            while True:
                try:
                    message = q.get(timeout=15)
                except queue.Empty:
                    message = ": ping\n\n"
                self.wfile.write(message.encode())
        except OSError:
            pass
        finally:
            CLIENTS.remove(q)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8100
    ThreadingHTTPServer.daemon_threads = True
    print(f"http://127.0.0.1:{port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
