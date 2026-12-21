---
name: seoul-real-estate-weekly-report
description: Publish and archive frozen weekly Seoul & Gyeonggi real-estate intelligence reports (macro, Korean tax policy, registered rental landlord / 주임사 supply, 8-factor bottom-timing model v3) into `reports/YYYY-WXX.json` for the Railway mobile app (`naverland_index`). Trigger when the user asks to write, publish, update, or revise a weekly real-estate report, update macro/tax/주임사 figures, or recalibrate the buying-window prediction model.
---

# 서울·수도권 부동산 주간 리포트 발행 & 8팩터 저점 모델 운용 스킬

이 스킬은 `naverland_index` 앱(`https://naverlandindex-production.up.railway.app/`)에 누적된 실측 부동산 데이터와 거시경제·세제·주택임대사업자(주임사) 분석 노하우를 결합해 **고정 발행본 주간 리포트(`reports/YYYY-WXX.json`)**를 생성·검증·배포하는 표준 절차입니다.

---

## 1. 핵심 원칙 (절대 준수)

1. **과거 발행호 불변성 (Immutable Archive)**:
   - 한 번 발행된 주간 리포트(`reports/YYYY-WXX.json`)는 크롤링이나 앱 접속 시 **절대 자동 재계산·덮어쓰기하지 않습니다**.
   - 새 호수는 사용자가 명시적으로 발행을 요청할 때만 생성하며, 기존 호수를 수정할 때만 `--overwrite` 플래그를 사용합니다.
   - `GET /api/reports`가 전체 발행호 목록을 반환하고, `GET /api/reports/{issue_id}` 및 기본 `GET /api/weekly-report`는 최신 고정 발행본을 그대로 내려줍니다.
2. **모바일 퍼스트 + Zero External CDN + Strict CSP**:
   - 모든 차트는 외부 CDN 없이 순수 인라인 SVG / HTML로 렌더링(`web_mobile/assets/report.js`)합니다.
   - 모든 SVG `<text>`의 `font-size`는 **최소 `12px` 이상**을 유지해 모바일 가독성을 보장합니다.
   - `web_mobile/index.html`의 에셋 쿼리 버전(`?v=...`)을 배포 시 올려 모바일 브라우저 캐시를 방지합니다.
3. **데이터 정직성 & 출처 명시**:
   - 리치고 DB 실측치(370단지 · 637 평형군 · 서울 59/84㎡ + 경기 시총100 59/84㎡ · 13개월 호가/실거래/전세가)와 공개 거시/정책 통계를 명확히 구분하고 기준일·출처를 표기합니다.
   - 저점 예측 모델은 **정량 시나리오 시뮬레이션**임을 고지하고, 상·하방 전환 트리거를 함께 제시합니다.

---

## 2. 주간 리포트 발행 워크플로우 (5단계)

### Step 1 — 최신 거시·세제·주임사 팩트 리서치 (`search_web`)
발행 전 반드시 아래 4대 영역의 최신 변동 여부를 웹 검색으로 확인하고 `server/macro_data.py`의 `DEFAULT_MACRO`를 갱신합니다:

1. **금리·거시·유동성**:
   - 한국은행 기준금리 & 최근 금통위 결정일 (`bok_base_rate`, `last_hike_ym`)
   - 미 연준 FOMC 기준금리 (`fed_rate_low`, `fed_rate_high`)
   - 국고채 3년물(`ktb_3y`), 신규 COFIX(`cofix_new`), 5대 시중은행 주담대 고정 vs 변동 하·상단(역전 여부 포함)
   - 실질 GDP 성장률(`gdp_growth_pct`), 소비자물가(`cpi_yoy_pct`), 광의통화 M2(`m2_trillion_krw`, `m2_yoy_pct`), 환율(`usdkrw`)
   - 가계신용·주택대출 잔액, KB 서울/강남/강북 매수우위지수, 서울 전셋값 연속 상승 주수, 2027~2028 서울 신축 입주 예정 물량
2. **부동산 세제 정책 (하락장 핵심 동인)**:
   - 다주택자 양도세 중과 상태 (`2026-05-09` 유예 종료 → 조정지역 2주택 `+20%p`, 3주택+ `+30%p`, 장특공제 배제)
   - 공동주택 공시가격 상승률 (`2026` 서울 평균 `+18.2%`, 강남3구·마용성 `+20~29%`, 현실화율 `69%`)
   - 종부세 개편 현황 (`2027` 부과분 기준: 실거주 1주택 공제 `12→14억`·공정비율 `60%` 유지 / 비거주 1주택 공제 `12억`·공정비율 `60→70%` / 다주택 공정비율 `60→80%`, 세부담 상한 `150%`)
   - 핵심 과세기준일: 매년 **`6월 1일` 보유세(재산세·종부세) 기준일** → 직전 **3~5월** 비거주·다주택 절세 매물 집중 출회, `6/1` 직후 매물 회수 전환점!
3. **주택임대사업자(주임사) 만기 물량 & 일몰**:
   - 서울 아파트 자동말소(만기) 물량: `2026년 약 22,822호`(서울 1년 신축입주급) · `2027년 약 7,800호` · `2026~2028 누적 4.5~6.0만 호`
   - 지역 집중도: **강남3구 약 33% 집중 (송파구 > 강남구 > 서초구)** → 반드시 우리 DB의 강남·서초·송파 고점 하락률·매물 적체와 교차 검증!
   - 양도세 중과배제 일몰: **`2027년 12월 31일`** → 잔금·등기 소요기간 고려 시 **2027년 9~11월 2차 막차 매물 출회(W자 쌍바닥 변수)**!
   - 전세시장 역설: 연 5% 상한 주임사 전세가 매매로 소멸 → 2027 입주절벽(2만 호)과 겹쳐 전세가율 급반등 → 중기 매매가 하단 지지!
4. **세제/정책 신규 발표 체크**:
   - 발행 주차에 추가 세제 완화/강화, 토허제 변동, 스트레스 DSR 단계 변경, 주임사 일몰 연장 논의가 있으면 `macro_data.py`의 `tax` 및 `rental_landlord` 블록과 `headline.title`에 즉시 반영합니다.

### Step 2 — 8팩터 저점 예측 모델(v3) 캘리브레이션 점검 (`server/bottom_model.py`)
모델 v3의 8개 팩터 가중치 합은 반드시 **100%**여야 합니다:

| 팩터 | 가중치 | 핵심 의미 |
|---|---:|---|
| 1. 호가·실거래 괴리 (`discount`) | 18% | 실거래 하회 비중·평균 괴리 → 매도자 항복 신호 |
| 2. 고점 조정 깊이 (`drawdown`) | 14% | 비침체 금리+세제 조정 평균폭 대비 진행률 |
| 3. 매물 정점·감속 (`inventory`) | 14% | 매물 증가 2차 미분(감속/감소 전환) |
| 4. 금리·대출 시차 (`rates`) | 14% | 마지막 인상 후 3~6개월 시차 · 고정/변동 역전 |
| 5. 세제 압력 · 6/1 보유세 (`tax_policy`) | 13% | 공시가 급등 + 2027 종부세 70~80% + 6/1 기준일 잔여 개월 |
| 6. 주임사 만기 · 12/31 일몰 (`rental_supply`) | 10% | 26년 2.28만호 소화 + 27.12.31 중과배제 일몰 잔여 개월 |
| 7. 공급절벽·전세바닥 (`supply_jeonse`) | 11% | 실측 DB 전세가율 추세 + 2027 신축 입주절벽(-50%) |
| 8. M2·GDP 유동성 (`liquidity`) | 6% | 실물 소득 성장과 통화량 기반 급락 방어력 |

**캘리브레이션 건전성 체크리스트**:
- `Bull 추가하락 >= Base 추가하락 >= Bear 추가하락` 단조성 성립
- Base 12개월 반등률은 고금리(3.25%+) 하에서 과도하지 않은 현실적 범위(`+5% ~ +8.5%`) 유지
- `2027.06.01` 보유세 기준일 직전(4~5월) 1차 저점 및 `2027.12.31` 주임사 일몰 직전(9~11월) 2차 눌림목/W자 위험이 경로에 반영되는지 확인
- 경기권은 서울 대비 세제·주임사 민감도가 낮고 1~2개월 후행하는 구조 유지

### Step 3 — 고정 발행본 생성 (`scripts/publish_weekly_report.py`)
Live Railway DB의 최신 실측 데이터(637 평형군 + 실측 DB 전세가율 + 234일+ 일별 지수)를 끌어와 고정 JSON을 발행합니다:

```powershell
# 신규 주차 발행 (기본: Live Railway DB 사용)
.\.venv\Scripts\python.exe scripts/publish_weekly_report.py --issue 2026-W52 --title "핵심 한 줄 헤드라인"

# 이미 발행한 현재 주차만 수정할 때
.\.venv\Scripts\python.exe scripts/publish_weekly_report.py --issue 2026-W52 --overwrite
```

실행 후 콘솔에 출력되는 `[발행 리포트 정량 검증 요약]`에서 다음을 확인합니다:
- `issue_id`와 `week_label`의 주차 일치 여부
- 4대 시장(서울 59/84, 경기 84/59) 1차 적기·핵심월·12M 반등·Base/Bull/Bear 저점
- 강남3구(서초·강남·송파) DB 실측 하락률·매물 수와 주임사 분석의 정합성

### Step 4 — 테스트 & 문법·가독성 검증
```powershell
node --check web_mobile/assets/app.js
node --check web_mobile/assets/report.js
.\.venv\Scripts\python.exe -m pytest -q
```
- 모든 pytest 통과 및 `web_mobile/assets/report.js` 내 모든 SVG `font-size >= 12` 확인.

### Step 5 — Git 커밋, Railway 푸시 및 라이브 검증
```powershell
git add reports/ server/ web_mobile/ scripts/ tests/ .agents/
git commit -m "chore(report): publish 2026-WXX weekly report"
git push origin main
```
- 푸시 후 약 45~50초 대기 뒤 라이브 엔드포인트 검증:
  - `GET https://naverlandindex-production.up.railway.app/api/reports` → 새 발행호 최상단 노출 확인
  - `GET https://naverlandindex-production.up.railway.app/api/reports/2026-WXX` → `frozen: true`, `model_version: "v3-8factor"` 확인

---

## 3. 모바일 지도 UX 유지 노하우 (참고)
- `web_mobile/assets/app.js`의 지도는 **Multi-touch Pointer Events (`activePts = new Map()`) + `requestAnimationFrame` 배칭 + 단일 CSS 변수 `--inv-s` 역스케일 + 관성 글라이드(0.92 감쇠)** 구조입니다.
- `.map-pin`에 `transition: transform`을 절대 다시 넣지 마세요(핀치줌·팬 프레임 드롭 원인).
- SSE `sweep` 이벤트에서 리포트 탭을 강제 리로드하지 않습니다(발행본 고정 유지).
