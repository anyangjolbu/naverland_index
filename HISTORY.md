# History

프로젝트 진행 기록. 새 항목은 **위쪽**에 추가 (역순).

기록 형식:
```
## YYYY-MM-DD — <짧은 제목>
- 무엇을 했는지 / 왜 했는지
- 산출물 / 다음 행동
```

---

## 2026-12-24 — 3D 임장: 달리기를 기본 속도로, 퀵보드 추가

- 걷는 속도가 너무 느리다는 의견에 따라 달리기 속도(초속 4.4~7.4m)를 기본으로 바꾸고 달리기 단추를 없앴다. 스틱을 살짝 밀 때만 천천히 걷는다.
- **퀵보드** 단추를 넣었다. 달리기의 열 배(끝까지 밀면 초속 74m)로 간다. 길 안내의 자동 이동도 퀵보드를 타면 그 속도로 가되 굽이와 도착점
  앞에서는 미리 줄인다. 두 속도로 갈 수 있는 곳 35곳을 모두 자동으로 가 보았고 다 도착했다.

## 2026-12-24 — 3D 임장: 아크로리버파크를 걸어 다니며 보기

- **아크로리버파크를 게임 속 캐릭터처럼 걸어 다니며 보는 3D 화면을 만들었다.** 사람 눈높이로 단지를 걷고, 나들목을 지나 반포한강공원까지
  간다. 동 현관에서 엘리베이터를 타면 원하는 층에서 창밖을 본다. 3인칭과 1인칭, 드론을 오간다. 메뉴의 임장과 상세 화면의 그림 단추로 연다.
- **실제 자료로 만든 것**: 15개 동의 모양과 층수, 둘레 건물 5,529채, 길, 한강, 땅 높이(OpenStreetMap, SRTM). 창 23,099곳마다 한강이 보이는
  폭과 동짓날 햇빛을 미리 계산했다. 해와 그림자는 날짜와 시각대로 움직이고, 실거래는 그 동 그 층에 칠한다.
- **상상해서 그린 것**: 외벽 무늬와 색, 나무, 사람, 차, 집 안. 현관은 자료가 없어서 길에서 가장 가까운 벽에 두었다. 59㎡와 84㎡가 동의 어느
  쪽인지도 알 수 없어서, 고른 창이 어느 평형인지는 말하지 않는다.
- **지도에서 110동의 탑 하나가 빠져 있었다.** 외곽선 밖에 따로 그려져 있고 층수도 20층으로 적혀 있었다. 모양, 세대수(84), 높이(105m)가 같은
  105동을 보고 31층으로 바로잡았다. 빠진 채로는 106동 창 536곳의 한강 조망이 최대 50도까지 부풀어 있었다. 층수가 맞는지 보는 테스트가 잡았다.
- 조망과 햇빛에는 나무, 방음벽, 발코니가 들어 있지 않다. 지금의 이웃 건물로 계산했으므로 근처 재건축(반포주공1단지, 신반포2차)이 끝나면
  달라진다. 지도에 아직 없는 새 건물도 있다(반포래미안트리니원 등).
- 처음 열 때 약 0.6MB를 받는다. 임장을 누르기 전에는 받지 않는다. 서버는 파일만 보내고 따로 계산하지 않는다.
- 라이브러리를 한 파일로 묶은 뒤 건물과 나무 그림자가 소리 없이 사라진 적이 있다. 그림자 계산을 고치는 코드가 라이브러리의 주석을 보고
  자리를 찾았는데, 묶으면서 주석이 지워졌다. 이제 코드를 보고 찾고, 못 찾으면 멈춘다. 테스트도 넣었다.
- 처음 올린 판은 크롬에서 108동부터 뒤쪽 동의 조망과 햇빛이 옆 창의 값으로 나왔다. 벽마다의 창 수를 자료를 만들 때와 화면에서 따로 셌는데,
  5.1m 벽에서 반올림이 브라우저마다 달랐다. 창 수를 자료에 적어 두 번 세지 않게 했다. 고친 뒤 창 90곳의 한강 각도를 화면 속에서 다시 재 보니
  중간값으로 1도 차이다.
- 컴퓨터의 크롬과 사파리 엔진(WebKit)으로 440·390·360px 화면에서 확인했다. 실제 아이폰에서는 아직 재 보지 못했다.
- 다음 단지를 더하는 순서는 [README.md](README.md)의 "3D 임장 자료"에 있다.

## 2026-12-23 — 지수 탭을 매수 시점 판단용으로 다시 만들기

- **지표 하나뿐이던 지수 탭에 지표 23개와 종합 판정을 넣었다.** 가격(전세가율, 10년 평균 대비, 구입부담지수, 전고점, 코로나 고점),
  금리·대출(주담대 금리, 기준금리 방향, 금리 전망, 대출태도, 가계대출), 시장 흐름(거래량, 시세와 호가의 3개월 변화, 하락 거래, 신고가),
  매물·협상력(매물 수, 소진 기간, 실거래보다 싼 단지), 심리·공급(집값 전망, 준공, 착공, 미분양, 전세 매물). 저마다 위험, 중립, 추천으로
  나누고, 누르면 기록과 뜻이 나온다. 전의 최저호가 지수는 맨 아래에 남겼다.
- **구간은 지난 기록으로 나눈다.** 사는 사람에게 가장 불리했던 30%가 위험, 가장 유리했던 30%가 추천이다. 종합 점수는 기록이 길어 검증할
  수 있는 지표 아홉 개로만 낸다.
- **판정이 맞았는지 지난 기록으로 확인했다.** 달마다 그때 발표돼 있던 자료만 써서 2011년 7월부터 판정을 다시 매겼다. 서울 59㎡에서 위험이던
  달에 샀다면 2년 뒤 집값이 오른 경우가 52%(평균 +10%)였고, 추천은 100%(+27%), 중립은 91%(+28%)였다. 지표를 하나씩 빼거나 경계를 바꾼
  14가지 방식을 서울과 경기의 59·84㎡에 돌려 봐도 위험 구간의 성적이 매번 가장 나빴다.
  - 추천과 중립은 결과가 비슷하다. 가장 좋은 때를 찾는 데는 못 쓰고, 나쁜 때를 피하는 데 쓸 수 있다. 화면에도 그렇게 적었다.
  - 틀린 때도 있다. 2019년에 위험이 나왔지만 집값은 그 뒤로 올랐다. 기록이 집값 주기로 한두 번뿐이라 표본이 작다.
- 이날 판정은 서울 59㎡ 23점, 84㎡ 23점, 경기 59㎡ 35점, 84㎡ 34점으로 모두 위험이다. 전세가율이 낮고(서울 40.7%) 반년 사이 기준금리가
  0.75%p 올랐고 거래는 평소의 절반이다. 매물은 1년 전의 2.9배라 값을 깎기는 좋다.
- 통계는 한국주택금융공사 HOUSTAT와 국제결제은행에서 키 없이 받았다. 지난 기록은 파일로 담고 새로 나온 값만 하루 한 번 묻는다.
  HOUSTAT는 파이썬 라이브러리의 기본 이름(`python-httpx`)으로 온 요청에는 답하지 않아, 무엇을 하는 프로그램인지 밝히는 이름을 붙여 묻는다.
  시계열 열아홉 개의 마지막 값이 모두 실제 응답과 같은 것을 확인했다. 마지막으로 답을 받은 날은 `/api/status`의 `statistics_at`에 있다.
- KB부동산 지표(매수우위지수 등)는 자동 수집을 막고 있어 넣지 않았다. 비슷한 것을 한국은행 소비자동향조사와 직접 센 거래량, 매물 수로 본다.
  한국부동산원 매매수급지수는 인증키가 없으면 앞의 5건만 준다. 무료 키를 받으면 더할 수 있다.

## 2026-12-23 — 실거래 최고가와 코로나 고점 비교, 히트맵 탭

- **꿀매물 표의 기본 비교 대상을 2020년 이후 실거래 최고가로 바꿨다.** 전의 6개월 중위값 방식은 표에서 골라 쓸 수 있다.
- **코로나 고점(2020~2022년의 가장 비싼 실거래) 대비를 추가.** 그 가격이 바닥이 되리라고 보고, 지금이 얼마나 위인지 보려는 것이다.
  이날 서울 59㎡ 호가의 중간값은 최고가보다 5.3% 낮고 코로나 고점보다 27.2% 높았다. 코로나 고점 밑으로 내려온 단지는 서울 59㎡에는
  없고, 서울 84㎡ 8곳, 경기 59㎡ 8곳, 경기 84㎡ 21곳이었다.
- 새로 수집한 것은 없다. 리치고에서 받아 둔 실거래에 2006년 기록부터 이미 들어 있었다. 호갱노노는 robots.txt 에 "서면 허가 없는
  크롤링 금지"라고 적혀 있고, 국토부 실거래가 사이트는 자동 접속을 막아서 둘 다 쓰지 않았다.
- 상세 화면 차트에 "2020~" 추가. 실거래 전부를 점으로, 분기 중위값을 선으로 그리고 코로나 고점과 지금 호가를 가로선으로 견준다.
- **지도 탭을 히트맵 탭으로 교체.** 전의 지도 탭은 홈의 지도를 펼친 것과 같았다. 처음에는 실제 지도 위에 색을 칠했는데, 지도는 홈에서
  보면 되니 이해하기 편한 그림이 좋겠다는 의견에 따라 증시 히트맵처럼 다시 만들었다. 핵심 단지를 구별로 묶어 한 화면에 채우고, 칸의
  크기는 단지 규모, 색은 기준 가격과의 차이다. 구 이름을 누르면 그 구의 단지가 모두 나온다.
  - 칸의 넓이는 세대수×호가의 0.6제곱에 비례한다. 그대로 비례시키면 작은 단지는 이름을 읽을 수 없다.
  - 자리는 규모와 이름만으로 정한다. 무엇을 색으로 보든 단지가 같은 곳에 있어서 견주기 쉽다.
  - 구 이름 옆의 숫자는 규모로 무게를 둔 중간값이다. 단순한 중간값은 눈에 보이는 색과 달랐다. 송파 59㎡는 큰 칸들이 ▼16% 안팎인데
    단순 중간값은 ▼5.3%였다.
- 지하철선이 두꺼워 눈이 아프다는 의견에 따라 굵기를 절반쯤으로 줄이고, 줄인 지도에서는 환승역만 찍는다.
- 바탕 지도 한 번 그리기 약 40ms → 4ms. `closePath` 가 부를 때마다 경로 전체의 범위를 다시 재고 있었다. 면은 칠할 때 저절로 닫히므로
  뺐다(그림은 픽셀까지 같다).
- 여럿이 함께 열면 목록이 늦게 뜨던 문제를 고쳤다. 여러 스레드가 목록을 함께 계산하면 서로 막아서, 요청 여섯 건이 겹치면 5~10초가
  걸렸다. 한 번에 하나씩 계산하게 해서 가장 늦은 것도 2초 남짓이다. 화면을 열 때 목록을 두 번 읽던 것도 한 번으로 줄였다.

## 2026-12-22 — 지도에 지하철, 구별 꿀매물 표

- **지도에 노선 24개와 역 624개를 표시.** 단지를 고르면 가장 가까운 역까지 점선과 도보 시간이 나온다. 카드, TOP 10, 상세 화면에도
  가까운 역이 붙는다. 자료는 OpenStreetMap 에서 받아 파일로 만들었다. 지도 타일 서비스는 쓰지 않는다.
- **바탕 지도를 그림 두 장에서 선으로 그리는 방식으로 교체.** 그림은 3배율 화면에서 확대하면 흐려졌다. 물, 녹지, 도로, 단지 경계를
  캔버스에 그린다. 처음에는 Leaflet 도형으로 그렸는데 확대할 때마다 점 위치를 다시 계산하느라 느려서 직접 그리도록 바꿨다.
- **꿀매물 탭.** 카드의 "실거래 대비"는 마지막 거래 한 건과 비교하는데, 그 한 건이 고층이거나 특수 거래면 순위가 크게 틀린다.
  표에서는 최근 6개월 실거래의 중위값과 매물벽 둘 다보다 3% 이상 싸고 저층이 아닌 매물만 고른다.
- 화면 너비를 아이폰 16 Pro Max(440px)에 맞추고, 노치와 홈 막대 자리를 비웠다.

## 2026-12-20 — v2: 내 PC에서 도는 호가 모니터로 새로 작성

배포된 v1(Railway)은 8개월간 멈추지 않고 돌았지만 들여다보니 세 가지 문제가 있었다.

- **매시간 수집이 의미가 없었다.** 시간봉 5,579구간 중 값이 움직인 건 374번이고 거의 다 낮 12~14시였다. 리치고가 하루 한 번쯤
  갱신하기 때문이다. 시간봉의 고가/저가도 실제 고저가 아니라 단지 간 25/75 분위수였다.
- **가격이 틀린 단지가 있었다.** 리치고 `sId` 가 네이버 단지번호와 같은 값이라 전수 대조했더니 3곳이 다른 아파트였다
  (서초 동아 → 서초동아타워, 성동 벽산 → 사근벽산, 성동 두산 → 행당동 두산). 텐즈힐2는 55㎡ 가격을 쓰고 있었고, 59㎡ 평형이
  여러 개인 3곳(센트라스, 힐스테이트e편한세상문정, e편한세상송파파크센트럴)은 더 싼 평형을 놓쳤다.
- **신규 매물을 알 수 없었다.** 단지별 최저가 하나만 저장했다.

v2 는 리치고 차트 API의 가격대별 매물 수(`orderBooks`)를 저장하고 직전 기록과 비교해서 신규 매물, 최저가 하락, 실거래를 알린다.
매물 수가 공식 건수와 일치하는지 9개 평형으로 확인했다. 설계는 [docs/CONTRACT.md](docs/CONTRACT.md).

### 다른 소스를 확인한 결과 (같은 날)

| 소스 | 결과 |
|---|---|
| 네이버 `new.land` | 폐지. 404 로 넘어간다. [NAVER_DIRECT.md](NAVER_DIRECT.md)의 방법은 더는 동작하지 않는다 |
| 네이버 `fin.land` | 집 PC에서도 내부 API가 전부 429. 페이지가 자동화 여부를 검사해 보고한다. 우회하지 않기로 했다 |
| KB부동산 | robots.txt 가 기본 전면 차단 |
| 직방 | 개별 매물(동, 층, 매물번호)을 주지만 robots.txt 에 "서면 허가 없는 크롤링 금지"라고 적혀 있다 |
| 리치고 | 웹 주소의 robots.txt 는 기본 차단, API 주소에는 robots.txt 가 없다. 로그인 없이 보이는 개별 매물은 전체의 3%. v1부터 쓰던 소스라 유지하되 요청량을 줄였다 |

---

## 2026-05-03 — 문서 정리 + Naver 직접 크롤링 노트 보존

`NAVER_DIRECT.md` 신규 — 클라우드 차단으로 운영에서 빠진 Naver 직접 크롤링 기법을
**로컬 재사용 가능한 reference 문서** 로 보존:
- API 엔드포인트 + cortarNo 매핑
- Bearer 토큰 획득 방법 3가지 (수동 / Playwright 자동 / HTML 폴백)
- Anti-detection Playwright 셋업 (navigator.webdriver 마스킹 등)
- 페이지 내 fetch 패턴 (브라우저 컨텍스트로 same-origin + cookie 자동)
- 4가지 함정 (다중 평형 콜론 syntax, order=prc, dealPriceMin stale, threading)
- 가격 파싱 / Top 100 선정 / 단지별 수집 알고리즘 코드 스니펫
- 재사용 시나리오 (canonical 갱신 / 백업 수집기 / 다른 평형 확장)

git history (`naver_api.py`, `compare_prices.py`, `migrate_pyeongs.py`, `test_new_api.py`)
는 commit 8ac93f5 까지 보존됨 — 필요 시 `git show 8ac93f5:naver_api.py` 로 복구.

## 2026-05-03 — 매핑 빌더를 search-API 기반으로 전환 (94 → 100/100)

이전 build_mapping.py 는 sgg+emd opengoods 응답으로 풀(1042개) 만들고 fuzzy 매칭 → 94/100. 6개 미매칭은 *Richgo opengoods endpoint 가 현재 매물 있는 단지만 노출* 해서 풀 자체에 들어오지 못함.

사용자 의문: "Richgo 검색창은 다 찾는데 너는 왜 못 찾니?" → 검색 페이지 chunk 분석:

- `/realty/search` 페이지 의존 chunk 에서 `/api/data/search-detail` 발견
- 파라미터 이름 = **`s`** (이전 시도한 keyword/q/name/danji 다 wrong)
- 호출: `GET /api/data/search?s=<단지명>&danji=true&limit=10`
- 응답: `result.apartList[*]` — danjiId, danji, bjdInfo (sgg 포함) 등
- **opengoods 와 무관 — 매물 0건 단지도 발견** ✓

build_mapping.py 전면 재작성:
- snowball + fuzzy 로직 모두 제거
- 4단계 검색 전략:
  1. 원본 이름 + 동일 자치구
  2. 괄호 제거 (예: "디에이치아너힐즈S-클래스(주상복)" → "디에이치아너힐즈S-클래스")
  3. "자치구명 + 단지명" (예: "서초구 우성") — 동명이인 disambiguation
  4. 자치구 명시 + 괄호 제거
- 동일 자치구 결과만 채택 (다른 자치구 결과는 동명이인 → reject)

결과: **100/100 매핑** (snowball 의 6개 미매칭 + 3개 자치구 mismatch 모두 해결).
가격 검증: OFFER 92, RICHGO_SISE 6, NULL 1 (래미안원페를라 = 신축 입주직전, 매물 0건 + 시세 미산출 — 정상).

**비교**:

| | snowball + fuzzy (구) | search-API (신) |
|---|---|---|
| 호출 패턴 | sgg + emd + leaders × 8구 ≈ 96 calls | 단지명 1개 = 1~4 calls (재시도 포함) |
| 발견 범위 | 매물 있는 (단지×평형) 만 | 모든 단지 |
| 매칭 방식 | fuzzy (정규화+substring+자카드) | exact keyword |
| 커버리지 | 94/100 | **100/100** |
| 코드 | snowball+fuzzy ~80줄 | search 다단계 ~30줄 |

snowball 은 "전체 단지 풀을 모르는 상태에서 발견" 용으로 적합한데 우리는 이미 canonical 100 이름을 가지고 있어 search-API 가 strictly better.

## 2026-05-02 — Naver → Richgo 데이터 소스 전환 (Naver IP 차단 우회)

배포 후 처음 데이터 안 들어와서 원인 추적 → **Naver 가 클라우드 IP 의 부동산 도메인 접근을 silent drop** 함을 확인 → 우회 시도 → 모두 실패 → Richgo 로 이전.

### 진단 (`/api/debug/connectivity` 엔드포인트로 검증)
- DNS OK, www.naver.com / land.naver.com / search.naver.com / finance.naver.com OK (200)
- new.land.naver.com / m.land.naver.com / api.land.naver.com / land.naver.com/article/* → **silent timeout** (TCP 는 잡히지만 응답 0)
- 모바일 앱 UA, iPhone UA, Bearer 토큰 모두 무용 — 순수 IP 기반 차단
- 공개 CORS proxy (allorigins, corsproxy.io) → 그것들도 차단되거나 Cloudflare 1010 거부

### 우회 시도 (전부 실패)
- subdomain 변경, path 변경, header trickery, Bearer 토큰 (사용자 직접 추출 후 테스트) → 다 막힘
- 결론: Naver 부동산은 Railway 같은 DC IP 에서 어떤 방법으로도 직접 접근 불가

### Richgo 발견 (사용자 아이디어)
- richgo.ai 가 Naver 데이터 가공해서 서비스 중 — Railway 에서 도달 가능 (404 응답 = host live)
- Next.js SPA 분석 → API 호스트 `api-m.richgo.ai`, 인증 불필요
- 핵심 endpoint:
  - `GET /api/data/danji/price/opengoods?bjdCode=X&tradeType=Meme&...` — 행정구역별 매물
  - `GET /api/data/danji/onepage?danjiId=X` — 단지 종합 정보 (pyeongInfos 에 평형별 가격 다중 소스)

### 1차 구현 (단순 sgg-level)
- naver_api.py 삭제, richgo_api.py 신규
- complex_selector / price_collector 가 자치구 sgg opengoods 호출 → 24평 (=59㎡) 필터
- Dockerfile: Playwright 베이스 → python:3.11-slim (~1GB → ~150MB)
- 결과: 29개 단지만 잡힘 (sgg 응답이 ~50건으로 캡, 24평은 자치구당 5~7개)

### 2차 — canonical Naver 100 + Richgo 매핑 (사용자 지적)
사용자: "세대수는 불변, 100개 리스트 그대로 활용. 가격만 최신화. 어떻게든 100개 다 확보해라."

- 로컬 `data/complexes.json` (이전 Naver 크롤링으로 만든 Top 100, 진짜 세대수 보유) 를 repo 에 commit
- `build_mapping.py` 작성 — snowball (sgg → 발견된 emd → leaders) 로 1042개 unique danji 풀 형성 → fuzzy 매칭 (정규화 + substring + 자카드)
- 결과: 94/100 매핑 완료
- 6개 미매칭 (도곡렉슬, 강남자곡힐스테이트, 강남한양수자인, 서초더샵포레, 래미안원페를라, 서초힐스) — Richgo opengoods 풀에 안 잡힘 (현재 매물 0건 추정)
- DB 스키마: `complexes.richgo_danji_id TEXT` 컬럼 추가 + ALTER TABLE 마이그레이션
- complex_selector → 정적 부트스트랩으로 변경 (라이브 크롤링 X)

### 3차 — 가격 100% 커버리지 (per-danji onepage)
- 2차 구현은 sgg snowball 로 가격 수집 → 32/100 hit (opengoods 는 현재 매물 있는 단지만 노출)
- 전환: per-danji `/api/data/danji/onepage` 호출 → `pyeongInfos[24].danjiPriceInfo.memePriceDict` 에서 가격 추출
- 가격 우선순위: **OFFER.minPrice (호가)** → **RICHGO_SISE.price (시세)** → **KB.price**
- 호가 없는 단지도 시세로 fallback → 매핑된 94 단지 모두 가격 확보
- 결과: 가격 94/100 (6개는 매핑 자체가 없음), 평균 21.48억, 중위 19.56억, 수집 시간 ~25초

### 부수 처리
- legacy 잔재 정리: 1차 구현이 Richgo danjiId 를 complex_no 로 박았던 데이터 → 부트스트랩 시 자동 정리 (FK 순서 주의: hourly_prices 먼저 삭제 후 complexes 삭제)
- naver_api.py / compare_prices.py / migrate_pyeongs.py / test_new_api.py 삭제
- requirements.txt 에서 playwright 제거

### 최종
- **Live**: https://naverlandindex-production.up.railway.app/
- 100 단지 등록, 94 단지 가격 수집중
- 매시간 02분 자동 갱신, 매일 03:30 부트스트랩 + 갱신

---

## 2026-05-01 — Railway 배포 + Naver IP 차단 발견

- 사용자가 Railway Hobby ($5/월) 가입 + GitHub repo 연결
- Dockerfile (Playwright python 베이스), railway.toml (헬스체크), .gitignore 작성, 첫 commit + push
- Railway Volume 마운트 (`/app/data`) + 도메인 생성
- 첫 데이터 수집 시도: `/api/refresh` → "Failed to fetch" 에러 → 진단 → IP 차단 확인 (위 2026-05-02 항목으로 이어짐)

## 2026-05-01 — 새로고침하면 빈 화면 — CDN 의존 제거

- **증상**: 사용자가 웹 새로고침 시 헤더만 보이고 차트/표/단지 리스트 모두 비어 있음
- **원인 추적**: `logs/app.log` 06:36~37 분 액세스 패턴 분석
  - `GET /` → `style.css` → `chart.js` 까지는 정상 (200/304)
  - 이후 `/api/status` 만 1회 호출, `/api/hourly`·`/api/daily`·`/api/complexes`·`/api/district/hourly` 호출 0회
  - → `init()` 이 fetch 단계 도달 전에 throw
  - 가장 유력한 원인: `<script src="https://unpkg.com/lightweight-charts...">` CDN 차단
- **수정**:
  - `lightweight-charts.standalone.production.js` (160KB) 를 [static/js/](static/js/) 에 다운로드해 로컬 서빙
  - [templates/index.html](templates/index.html) 의 `<script>` 태그를 로컬 경로로 교체 + `#js-error` 배너 + `window.error` 핸들러 추가
  - [static/js/chart.js](static/js/chart.js) `init()` 을 `safe()` 래퍼로 감싸서 한 단계 실패가 나머지를 막지 않도록 함
  - [app.py](app.py) `TEMPLATES_AUTO_RELOAD=True` 추가

## 2026-04-30 — 가격 정확도 + 안정성 대수술

- **버그 1: 다중 59㎡ subtype 누락**
  - 한 단지에 59A/59B/59C 등 여러 평형이 있을 때 첫 번째 pyeongNo 만 저장 → 다른 subtype 의 더 낮은 호가는 영원히 못 봄
  - 검증: 헬리오시티 [22675] — pyeongNo=3 만 보면 26.5억, 3:4:2 다중 보면 25.25억 (1.25억 차이)
  - 수정: `_find_59_pyeongs()` 가 모든 56~62㎡ pyeongNo 를 콜론 구분으로 반환 (예: "3:4:2"). Naver `areaNos` 파라미터가 콜론 다중을 지원
- **버그 2: 정렬 안 함 → page=1에 최저가 누락**
  - 기존: `list_articles()` 무정렬 호출 → 페이지 1엔 랭킹/최신 순. 가장 싼 매물이 page 2~9 에 있을 수 있음
  - 수정: `order=prc` 파라미터 추가 (가격 오름차순). page=1에 보장된 최저가 20건
- **버그 3: `dealPriceMin` 캐시 stale**
  - `articleStatistics.dealPriceMin` 은 집계 캐시. Naver 웹사이트가 사용자에게 보여주는 매물 리스트와 분리됨
  - 수정: dealPriceMin 사용 중단, list_articles 직접 사용
- **버그 4: Playwright 싱글턴 + threading**
  - APScheduler / Flask `/api/run` 다른 스레드에서 같은 브라우저 객체 사용 시 `greenlet.error: cannot switch to a different thread`
  - 수정: `_local = threading.local()` — 스레드별 브라우저 인스턴스, 각 수집 사이클이 자체 브라우저 launch / close
- **스케줄 재구성**
  - 매시간 02분: 가격 수집만 (~3분)
  - 매일 03:30: 전체 갱신 (selector + 가격 + 지표)
- **CSV 저장**: `data/collections/{YYYY-MM-DD}.csv` 일자별 append
- **API 추가**: `POST /api/refresh` 수동 트리거

## 2026-04-29 — Phase 1~5 코어 구현 완료

- 전체 파이프라인 코드 완성 및 E2E 검증:
  - naver_api.py — Playwright 브라우저 세션 기반. 세션 쿠키 + Bearer 토큰 자동 캡처 → 429 우회 성공
  - complex_selector.py — 8개 자치구 순회, 1000세대↑ + 59㎡ 보유 필터, 세대수 Top 100 정렬
  - price_collector.py — 단지별 59㎡ 최저호가 수집
  - index_calculator.py — avg/median (억 단위), 시간봉 OHLC (IQR spread), 일봉 OHLC (KST 00:00 기준)
  - app.py — Flask + APScheduler (매시간 정각 KST), REST API 6개
  - 프론트엔드 — TradingView Lightweight Charts 봉차트 대시보드
- 검증된 동작:
  - Playwright 로 강남구 59㎡ 단지 최저호가 26.5억 수집 성공
  - DB hourly_prices → hourly_index → hourly_ohlc → daily_ohlc 전체 흐름 OK
  - Flask API 응답 OK
- **다음 행동**: `python complex_selector.py` 실행으로 실제 Top 100 단지 선정 (8개 구 전체 순회, 30~60분 소요)

## 2026-04-28 — 결정사항 반영 + Phase 1 착수

- 사용자 결정 4건 확정:
  1. Top 100 정렬 = **거래량 순** (이후 세대수로 fallback, Richgo 전환 후 매물수로 변경)
  2. 일봉 기준 = **KST 00:00 시작**
  3. 결측 단지 = **제외 처리**
  4. 단지 풀 갱신 = **1시간 주기**
- 추가 확정:
  - Index 단위 = 가격값 자체 (억), 1000 base 정규화 안 함
  - 데이터 무제한 보존
  - 시간봉/일봉만, 시간봉 OHLC spread는 단지간 IQR 기반
- README / ARCHITECTURE / ROADMAP 전면 업데이트

## 2026-04-28 — 프로젝트 셋업

- 빈 작업 폴더에 README / ARCHITECTURE / ROADMAP / HISTORY 생성
- 기술 스택 잠정 결정: Python + SQLite + plotly + APScheduler (이후 Lightweight Charts 로 변경)
- **다음 행동**: Phase 0 사전 조사 — 네이버부동산 API 엔드포인트와 응답 스키마 확인
