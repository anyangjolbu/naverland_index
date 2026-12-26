# v2 설계 계약

내 PC에서 돌아가는 서울 59㎡ 호가 모니터. 모든 모듈은 이 문서의 이름·형태·단위를 그대로 따른다.

## 1. 공통 규칙

- **가격**: 만원 단위 정수 (`230000` = 23억). DB, API, 이벤트 모두 동일. 억 표기는 화면에서만.
- **시각**: KST ISO-8601 문자열, 초 단위 (`2026-12-20T20:02:54+09:00`). 날짜는 `YYYY-MM-DD`, 월은 `YYYY-MM`.
- **59㎡**: 전용면적 56~62㎡. `unit_types.mixed_area = 1` 은 같은 평형 코드에 범위 밖 면적이 섞인 경우이며 **지수 계산에서 제외**한다.
- 테스트는 네트워크를 쓰지 않는다. `tests/fixtures/richgo/{danjiId}_{평형}_{chart|today|counts}.json` 을 쓰고 DB는 `tmp_path` 에 만든다.
- v1 파일(루트의 `app.py`, `database.py`, `richgo_api.py` 등, `static/`, `templates/`)은 수정하지 않는다.

## 2. 데이터 소스 (리치고)

베이스 `https://api-m.richgo.ai/api/data`. 응답은 `{"result": ..., "isError": ...}` 로 감싸져 있다.

| 용도 | 호출 | 크기 |
|---|---|---|
| 가벼운 확인 | `GET /danji/opengoods/today?danjiId&pyeongType&tradeType=Meme` → `listingCount, minPrice, marketModePrice` (매물 없으면 `result: null` 가능) | 0.7KB |
| 호가창+실거래 | `POST /danji/chart {danjiId, pyeongType, tradeType:"Meme", periodType:"ThreeYears"\|"All"}` → `orderBooks[{price, sellCount}]`, `items[{y:"2026.12", m:[실거래], s:{m,j}, o}]` | 15KB |
| 일별 매물 수 | `POST /danji/opengoods/today-count/chart {danjiId, pyeongType, tradeType, startDate, endDate}` → `[{date, memeCount, jeonseCount, rentCount}]` (2022-11부터) | 일당 0.15KB |
| 평형 목록 | `GET /danji/onepage?danjiId` → `pyeongInfos{평형: {minPrivateArea, maxPrivateArea, households}}`, `sId` = 네이버 단지번호 | 39KB |

- 실거래 항목: `d` 동, `y` 거래일 `2024.01.06`, `t` 전용면적, `p` 가격, `f` 층, `tt` 거래유형. `s.m`/`s.j` 매매/전세 시세, `o` 월 최저호가.
- `sum(orderBooks.sellCount) == today.listingCount`, `min(price) == today.minPrice` 임을 확인했다.
- `sellCountVariance` 는 기준이 불분명하므로 쓰지 않는다. 변화는 우리 스냅샷끼리 비교한다.
- 리치고 값은 보통 하루 한 번, 낮 12~14시에 바뀐다.
- **예절**: 순차 호출, 호출 간 0.25초 이상, 429/5xx 는 `Retry-After` 존중 + 지수 백오프, 연속 5회 실패 시 그 수집을 중단. 중개사 전화번호(`telNo`)는 저장하지 않는다.

## 3. 모듈과 담당

| 파일 | 내용 |
|---|---|
| `server/config.py`, `models.py`, `db.py`, `repo.py` | 공용 토대 (완성됨, 시그니처 변경 금지) |
| `server/sources/richgo.py`, `server/collector.py` | 수집, 비교, 이벤트 생성, 초기 적재 |
| `server/importer.py`, `server/index_calc.py` | v1 기록 가져오기, 지수 계산 |
| `server/settings.py`, `server/alerts/` | 설정, 알림 규칙, 문구, 발송 채널 |
| `server/queries.py`, `server/main.py`, `server/scheduler.py` | 조회, HTTP API, SSE, 스케줄 |
| `web/` | 화면 |

### 모듈 간 인터페이스

```python
# server/sources/richgo.py
class RichgoSource:
    def complex_info(self, richgo_id: str) -> ComplexInfo | None      # sid, name, dong, types[(pyeong_type, area_min, area_max, households)]
    def quote(self, ut: UnitType) -> Quote                            # 매물 없음 = Quote(0, None, None)
    def chart(self, ut: UnitType, period: str = "ThreeYears") -> Chart  # book: dict[int,int], deals: list[Deal], monthly: list[(ym, sise, jeonse, offer_min)]
    def counts(self, ut: UnitType, start: date, end: date) -> list[tuple[str, int, int, int]]

# server/collector.py
def diff(ut: UnitType, prev: Snapshot, cur: Snapshot) -> list[Event]  # 순수 함수
def bootstrap(source, db_path=None, progress=None) -> None            # 단지/평형 등록 + 과거 적재 + 첫 스냅샷. 이벤트를 만들지 않는다. 재실행해도 안전
def sweep(source, mode, db_path=None) -> SweepResult                  # mode: "canary" | "full" | "manual"
@dataclass
class SweepResult: mode; started_at; finished_at; checked; changed; failed; events: list[Event]; error: str | None

# server/index_calc.py
def rebuild(conn, since: str | None = None) -> int                    # index_daily, district_daily 갱신
# server/importer.py
def import_v1(conn, backup_dir: Path) -> int

# server/settings.py
def load(conn) -> dict; def save(conn, patch: dict) -> dict; def public(settings: dict) -> dict
# server/alerts/__init__.py
def describe(event: Event, complex: dict) -> tuple[str, str]          # (title, body). 피드와 알림이 같은 문구를 쓴다
def dispatch(events: list[Event], db_path=None) -> DispatchResult     # 설정에 따라 발송. 예외를 밖으로 던지지 않는다
def send_test(channel: str, db_path=None) -> None                     # 실패하면 사람이 읽을 메시지로 AlertError

# server/main.py
def create_app(db_path=None, source=None, start_scheduler=True) -> FastAPI
```

### 수집 방식

- **canary**: 매물이 가장 많은 6개 평형만 `quote`. 하나라도 최신 스냅샷과 다르면 곧바로 full 을 이어서 실행.
- **full/manual**: 전 평형 `quote` → 달라진 평형만 `chart` → 스냅샷, 실거래, 월별 저장. 마지막 `chart` 조회가 20시간을 넘긴 평형은 값이 같아도 `chart` 조회. 최근 7일 `counts` 는 하루 한 번.
- 스냅샷은 **호가창이 바뀐 경우에만** 새로 저장한다. 확인만 한 경우 `unit_types.checked_at` 만 갱신.
- 스케줄: canary 08:00~23:00 매 20분, full 13:40 / 18:10 / 23:10. 동시에 하나만 실행. PC가 꺼져 있을 수 있으므로 시작할 때 마지막 full 이 3시간보다 오래됐으면 바로 full.
- **소스 장애가 시장 변화로 보이면 안 된다.** 요청 실패, 형식이 다른 응답, `sum(book) != listing_count` 는 저장하지 않고 `failed` 로 센다(한 번 재시도 후). 매물이 있던 평형이 갑자기 0건이 되면 `chart` 로도 확인하고, 직전이 5건 이상이었다면 다음 수집에서도 0건일 때만 저장한다.

### 이벤트 (`events.kind`)

| kind | 조건 | 값 |
|---|---|---|
| `new_listing` | 어떤 가격대의 건수가 늘었다 | `price` 늘어난 가격대 중 최저, `delta_count` 늘어난 총건수, `detail {added:[[가격,건수]], removed:[[가격,건수]], net, exact, since}` |
| `new_low` | 최저가가 내려갔다 (이전·현재 모두 매물 있음) | `price`, `prev_price`, `detail {since}` |
| `new_deal` | 처음 보는 실거래이고 거래일이 60일 이내 | `price`, `detail {date, floor, dong, area}` |

`since` = 비교 기준이 된 직전 스냅샷의 시각. `exact = (removed 없음)`. 줄어든 가격대가 함께 있으면 기존 매물의 가격 조정일 수 있으므로 문구는 "신규 또는 가격조정 N건 (순증 M건)" 으로 쓴다. 확실하지 않은 것을 확실한 것처럼 쓰지 않는다.
`important` 는 수집기가 정한다: `new_low` 는 항상, `new_listing` 은 `price` 가 현재 최저가와 같을 때.
`dedupe_key` 예: `new_listing:{unit_type_id}:{observed_at}`, `new_deal:{unit_type_id}:{date}:{price}:{area}:{floor}`.

### 지수

- 단지 가격 = 그 날짜까지의 마지막 스냅샷 기준, 혼합면적이 아닌 59㎡ 평형들의 `min_price` 중 최저. 매물 0건이면 그날 제외.
- `mean, median, p25, p75, valid_count` 는 유효 단지 전체의 값.
- `level` = 2026-05-02 를 100 으로 둔 연결 지수. v2 구간은 **전날과 오늘 모두 유효한 단지만** 비교한 비율로 이어 붙인다 (단지가 들고 나는 효과 제거). v1 구간은 `mean` 비율.
- 수집이 끝날 때마다 `rebuild(conn, 오늘)` 을 부른다. `snapshots` 와 canary 가 아닌 `sweeps` 행은 지수의 원본이므로 지우지 않는다.
- v1 → v2 는 산정 방식이 달라(매핑 3건, 평형 1건, 최저가 3건 수정) 수준이 끊긴다. 전환일에는 변화 0 으로 보고 `level` 을 잇고, API `breaks` 로 알린다. 등락률은 모두 `level` 로 계산한다.

## 4. HTTP API

```jsonc
// GET /api/summary
{"updated_at": "…", "checked_at": "…", "next_check_at": "…",
 "sweep": {"running": false, "mode": "full", "started_at": "…", "finished_at": "…", "checked": 117, "changed": 12, "failed": 0, "error": null, "paused": false, "manual": true},
 "index": {"date": "2026-12-20", "mean": 207451, "median": 189000, "p25": 165000, "p75": 239500, "valid_count": 98, "total": 100, "level": 96.6,
           "change": {"1d": -0.02, "7d": -0.4, "30d": -1.1}},          // %, 계산 불가면 null
 "listings": {"total": 3550, "change_1d": 21},
 "today": {"new_listing": 37, "new_low": 4, "new_deal": 2}, "unread": 12}

// GET /api/index?range=3m|6m|1y|all
{"points": [{"date", "mean", "median", "p25", "p75", "valid_count", "level", "source"}], "breaks": [{"date", "label"}]}

// GET /api/market?region=seoul|seoul100|gyeonggi|all&area=59|84      폰 화면의 지수 탭. 계산은 server/market.py
// 자리(position, score)는 0(가장 불리)~100(가장 유리), zone 은 "bad" | "fair" | "good". 자료가 모자라면 score 와 zone 이 null
{"region", "area", "as_of": "2026-12-23", "complexes": 203, "score": 23, "zone": "bad", "limits": [40, 60],
 "groups": [{"id": "price" | "rates" | "flow" | "stock" | "supply", "core": true, "score", "zone"}],       // core 셋의 평균이 score
 "indicators": [{"id", "group", "core", "good": "high" | "low", "value", "position", "zone", "limits": [위험, 추천], "date": "2026-12", "old": false,
                 "from": "2012-01", "values": [], "record": {"good" | "fair" | "bad": {"n", "after": [{"months": 12, "n", "mean", "up"}]}},
                 "proof": "clear" | "mixed" | "none" | "short", "more": {}}],                              // values 는 from 부터 달마다, 빈 달은 null
 "past": {"from": "2011-07", "scores": [], "prices": []}, "record": {…위와 같다},
 "districts": [{"name", "complexes", "score", "zone", "jeonse_ratio", "from_covid", "price_move", "below_deals"}]}

// GET /api/districts            spark = 최근 90일 지수(level). v1 기록에는 구별 중위값이 없고 평균은 전환일에 끊긴다
{"districts": [{"name", "complexes", "households", "valid_count", "mean", "median", "listing_count", "change_7d", "change_30d", "spark": [{"date", "value"}]}]}

// GET /api/complexes            spark = 최근 30일 최저가 (int | null)
{"complexes": [{"complex_no", "name", "district", "dong", "households", "rank", "min_price", "mode_price", "listing_count",
  "change_7d": {"price", "pct", "count"},                               // 각 값 null 가능
  "last_deal": {"price", "date", "floor"} | null, "gap_pct",            // (최저호가 / 최근 실거래 - 1) * 100
  "spark": [], "watched": false, "quality": "ok" | "mixed_area" | "no_listing", "changed_at"}]}

// GET /api/complexes/{no}       없으면 404 {"detail": "…"}
{"complex": {…위와 같은 객체}, 
 "unit_types": [{"id", "pyeong_type", "area_min", "area_max", "households", "mixed_area", "listing_count", "min_price", "mode_price", "observed_at",
                 "book": [{"price", "count", "delta"}]}],               // 가격 오름차순. delta = 직전 스냅샷 대비, 사라진 가격대는 count 0
 "prices": [{"date", "min_price"}], "counts": [{"date", "sale", "jeonse", "rent"}], "monthly": [{"ym", "sise", "jeonse", "offer_min"}],
 "deals": [{"date", "price", "floor", "dong", "area", "type"}], "events": [Event],
 "gongsi": {"2026": [448400, 393500, 528200, 1147]},                   // 공시가격(만원) 가운데, 최저, 최고, 집 수. 자료에 없는 단지는 {}
 "links": {"naver": "https://fin.land.naver.com/complexes/{no}", "richgo": "https://m.richgo.ai/realty/danji/{richgo_id}"}}

// GET /api/events?limit=50&before_id=&kind=&complex_no=&important=
{"items": [{"id", "created_at", "kind", "complex_no", "complex_name", "district", "rank", "pyeong_type", "price", "prev_price", "delta_count",
            "title", "body", "important", "read", "detail"}], "next_before_id": 120 | null}
// POST /api/events/read {"up_to_id": 120}  → {"unread": 0}

// GET /api/settings, PUT /api/settings (부분 수정 가능, 검증 실패 422)
{"alerts": {"enabled": true, "kinds": {"new_listing": true, "new_low": true, "new_deal": true}, "top_n": 30, "watch": ["111515"], "max_price": null,
            "quiet": {"enabled": true, "start": "23:00", "end": "08:00"}, "max_individual": 5},
 "channels": {"windows": {"enabled": true}, "telegram": {"enabled": false, "bot_token_set": false, "chat_id": ""}, "discord": {"enabled": false, "webhook_url_set": false}}}
// 비밀값은 절대 돌려주지 않는다. PUT 에서 bot_token / webhook_url 을 보내면 저장, 생략하면 유지, "" 이면 삭제

// PUT /api/offers/{no} {"area": "59" | "84", "price": 228000, "count": 6, "floor": "저" | "중" | "고" | null, "sure": false}
//   눈으로 본 최저 호가(만원)와 매물 수. 그날 것은 하나뿐이라 다시 보내면 바뀐다 → {…보낸 값, "complex_no", "noted_at"}
//   422 잘못 적은 값, 404 그 면적이 없는 단지, 409 지난 값과 40% 넘게 다르다("sure": true 로 다시 보내면 받는다)
// DELETE /api/offers/{no}?area=59|84 {}         → {"removed": true}   오늘 적은 것만 지운다
//   적은 값은 hand_offers 에 따로 두고, 마지막 수집(checked_at)보다 뒤에 적은 것만 스냅샷 뒤에 잇는다(queries._put_in). 지수에는 넣지 않는다
// /api/mobile/dashboard 의 listings: "by_hand": 직접 적은 날 | null, "seen_on": 호가를 본 날,
//   "drop": {"date", "price", "floor", "usual", "count", "gap"} | null    최근 45일 실거래 가운데 앞선 180일 중간값보다 가장 싼 것(직거래와 4층 이하 제외)
// GET /api/status 의 "deals_at": 서울시 실거래를 마지막으로 다 받은 날, "deals_error": {"at", "why"} 마지막 시도가 실패한 까닭 | null,
//   "gongsi": {"asked_at": 새 공시가격 파일을 찾아본 때, "edition": 마지막으로 읽은 파일 "20260101" | null, "trouble": {"at", "why"} | null},
//   "richgo": {"on": 무료 창구에서 받는지, "refused": {"permit", "at", "why"} | null}. 받은 값은 richgo_offers 에 기준일마다 하나씩 둔다
//   sweep 의 "paused" 는 어디서도 호가를 받지 않는다는 뜻, "manual" 은 수집 단추를 쓸 수 있다는 뜻. listings 의 "bookless" 는 가격대별 건수를 모르는 값

// POST /api/alerts/test {"channel": "windows"}  → {"ok": true} | 400 {"detail": "사람이 읽을 이유"}
// POST /api/sweep {}                            → 202 {"started": true} | 409 {"detail": "이미 수집 중입니다" 또는 멈춘 까닭}
// GET  /api/health                              → {"ok": true, "last_sweep_at", "last_error"}
// POST /api/tour/trace {"version", "result": "open" | "left" | "slow" | "lost" | "cut" | "died" | "failed", "level", "at", "seconds", "steps": [["단계", ms]], "cause", "note", "screen", "system"}
//                                               → 202 {"ok": true} | 413 | 422 | 429. 3D 임장이 어느 단계에서 왜 멈췄는지. 최근 60건만 DB 옆 파일에 두고, 사람에 대한 것은 받지 않는다
// GET  /api/tour/trace                          → {"reports": [{"received", …위와 같다}]}   새 것부터
// GET  /api/stream (SSE)  event: events → [Event…] / event: sweep → sweep 객체 / 20초마다 주석 ping
```

알림 대상: `rank <= top_n` 이거나 `watch` 에 있는 단지. 한 번의 수집에서 개별 알림은 `max_individual` 개까지(중요한 것 먼저), 나머지는 요약 1건. 조용한 시간에 나온 알림과 모든 채널이 실패해 전달하지 못한 알림은 버리지 않고 보류했다가, 다음에 보낼 수 있을 때 함께 보낸다(24시간이 지난 것은 피드에만 남긴다). 그래서 `dispatch` 는 새 이벤트가 없어도 **모든 수집이 끝날 때마다** 부른다.

**보안**: 기본 바인딩은 `127.0.0.1:5959`. `Host` 가 허용 목록(localhost, 127.0.0.1, [::1], `ALLOWED_HOSTS`)에 없으면 거절. POST/PUT/DELETE 는 `Content-Type: application/json` 필수, `Origin` 이 있으면 `Host` 와 같아야 한다. CORS 헤더 없음. CSP `default-src 'self'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data:`, `frame-ancestors 'none'`.

## 5. 화면

- 빌드 도구 없음. ES 모듈 + CSS. CDN 금지(모든 자산은 `web/assets`). 외부에서 온 문자열은 `innerHTML` 로 넣지 않고 `lib/dom.js` 의 `h()` 를 쓴다.
- 라우트: `#/` 시장, `#/complexes` 단지 목록, `#/complex/{no}` 단지 상세, `#/alerts` 알림 피드, `#/settings` 설정.
- 각 화면은 `views/{name}.js` 에서 `export async function mount(root, params)` 를 제공하고 정리 함수를 반환한다.
- **색은 시세에만 쓴다.** 화면은 무채색이고 빨강은 상승, 파랑은 하락(한국 관례)에만 쓴다. 색만으로 뜻을 전하지 않는다(부호와 화살표 병기).
- 로딩, 빈 상태, 오류 상태를 모두 만든다. 360px 폭과 다크 모드에서 깨지지 않아야 하고 키보드로 조작할 수 있어야 한다.

### 공용 부품 (완성됨, 수정하지 않는다)

- `css/base.css` 토큰과 공용 클래스. `lib/dom.js` `h()`, `icon()`. `lib/format.js` 가격, 등락, 시각 표기. `lib/api.js` `get/post/put`.
- `lib/live.js` 요약, SSE, 단지 목록 캐시. `lib/ui.js` `delta`, `seg`, `eventItem`, `skeleton`, `emptyState`, `errorState`, `toast`. `lib/chart.js` `timeChart`, `sparkline`.
- 화면 개발은 `python tests/mock_api.py {포트}` 로 한다. 계약과 같은 형태의 가짜 데이터를 준다.
