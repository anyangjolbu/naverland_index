// Native Weekly Real Estate Report + 8-Factor Bottom-Timing Prediction Model (v3)
// Frozen archived issues (GET /api/reports & /api/reports/{issue_id}) — zero external CDN.

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtEok(v) {
  if (v == null || Number.isNaN(Number(v))) return "—";
  const n = Number(v);
  return (Number.isInteger(n) ? n.toFixed(1) : parseFloat(n.toFixed(2))) + "억";
}

const repState = {
  issues: [],
  activeIssueId: null,
  cacheByIssue: {},
  data: null,
  loading: false,
  modelKey: "s59",
  pulseKey: "s59",
  cohortKey: "s84",
  distKey: "s59",
  quadBand: "59",
  bargainKey: "s59",
  onOpenComplex: null,
};

export function invalidateReportCache() {
  // Archived issues are immutable once published; only reset if explicitly requested.
  repState.cacheByIssue = {};
  repState.data = null;
}

export async function mountReportTab(rootEl, { onOpenComplex, issueId = null } = {}) {
  if (onOpenComplex) repState.onOpenComplex = onOpenComplex;
  if (!rootEl) return;

  const targetId = issueId || repState.activeIssueId;
  if (targetId && repState.cacheByIssue[targetId]) {
    repState.activeIssueId = targetId;
    repState.data = repState.cacheByIssue[targetId];
    renderReport(rootEl, repState.data);
    return;
  }
  if (!targetId && repState.data) {
    renderReport(rootEl, repState.data);
    return;
  }
  if (repState.loading) return;
  repState.loading = true;
  rootEl.innerHTML = `<div class="card-soft empty-box">발행된 주간 리포트를 불러오는 중입니다...</div>`;

  try {
    // Load archive index once (or if empty)
    if (!repState.issues.length) {
      const rList = await fetch("/api/reports", { headers: { Accept: "application/json" } });
      if (rList.ok) {
        const listData = await rList.json();
        repState.issues = listData.issues || [];
      }
    }

    const fetchUrl = targetId
      ? `/api/reports/${encodeURIComponent(targetId)}`
      : repState.issues.length
        ? `/api/reports/${encodeURIComponent(repState.issues[0].issue_id)}`
        : "/api/weekly-report";

    const r = await fetch(fetchUrl, { headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const doc = await r.json();
    const resolvedId = doc.issue_id || targetId || "latest";
    repState.activeIssueId = resolvedId;
    repState.cacheByIssue[resolvedId] = doc;
    repState.data = doc;

    if (doc.models && !doc.models[repState.modelKey]) {
      const firstKey = Object.keys(doc.models)[0];
      if (firstKey) repState.modelKey = firstKey;
    }
    renderReport(rootEl, doc);
  } catch (err) {
    rootEl.innerHTML = `<div class="card-soft empty-box">리포트를 불러오지 못했습니다. <button id="rep-retry" class="btn-blue-soft" style="margin-left:6px;">다시 시도</button></div>`;
    rootEl.querySelector("#rep-retry")?.addEventListener("click", () => {
      repState.issues = [];
      mountReportTab(rootEl, { issueId: targetId });
    });
  } finally {
    repState.loading = false;
  }
}

function renderReport(root, d) {
  const macro = d.macro || {};
  const hl = d.headline || {};
  const idx = d.index_now || {};
  const s59m = d.models?.s59;
  const g84m = d.models?.g84;
  const pubDate = (d.published_at || d.as_of || "").slice(0, 10);
  const isFrozen = Boolean(d.frozen);

  const kb = Number(macro.kb_buyer_seoul ?? 42.3);
  const rad = Math.PI * (1 - Math.max(0, Math.min(200, kb)) / 200);
  const nx = 60 + Math.cos(rad) * 38;
  const ny = 62 - Math.sin(rad) * 38;

  const issuesList = repState.issues.length
    ? repState.issues
    : [{ issue_id: d.issue_id || "latest", week_label: d.week_label || "최신 리포트", as_of: d.as_of || "" }];

  root.innerHTML = `
    <div class="rep-wrap">
      <!-- Frozen Archive Issue Selector -->
      <div class="rep-issue-bar">
        <select id="rep-issue-select" class="rep-issue-select" aria-label="발행 주간 리포트 선택">
          ${issuesList.map((it) => `
            <option value="${esc(it.issue_id)}" ${it.issue_id === repState.activeIssueId ? "selected" : ""}>
              ${esc(it.week_label)}${it.as_of ? ` · ${esc(it.as_of)}` : ""}
            </option>
          `).join("")}
        </select>
        <span class="rep-frozen-badge">${isFrozen ? "고정 발행본" : "실시간 초안"}</span>
      </div>

      <!-- Quick Jump Chapter Pills -->
      <div class="rep-chap-bar no-scrollbar">
        <button data-jump="rep-hero" class="rep-chap active">요약</button>
        <button data-jump="rep-model" class="rep-chap">8팩터 저점</button>
        <button data-jump="rep-tax" class="rep-chap">세제 충격</button>
        <button data-jump="rep-juimsa" class="rep-chap">주임사 물량</button>
        <button data-jump="rep-macro" class="rep-chap">거시·M2</button>
        <button data-jump="rep-index" class="rep-chap">지수·수급</button>
        <button data-jump="rep-struct" class="rep-chap">서울vs경기</button>
        <button data-jump="rep-dist" class="rep-chap">지역 히트맵</button>
        <button data-jump="rep-quad" class="rep-chap">급매 4사분면</button>
        <button data-jump="rep-top" class="rep-chap">TOP 급매</button>
        <button data-jump="rep-plan" class="rep-chap">매수 전략</button>
      </div>

      <!-- 0. COVER HERO + BUYING WINDOW CONCLUSION -->
      <section id="rep-hero" class="card-soft rep-hero-card">
        <div class="rep-hero-banner">
          <div class="rep-hero-top">
            <span class="rep-kicker">${esc(d.week_label)} · ${esc(d.issue_id || "ARCHIVE")}</span>
            <span class="rep-frozen-pill">${esc(pubDate)} 발행 고정</span>
          </div>
          <h2 class="rep-hero-title">
            ${esc(d.title || hl.title || "세제 삼중 압박 + 주임사 2.28만 호 출회: 6/1 보유세 1차 바닥과 12/31 일몰 변수")}
          </h2>
          <p class="rep-hero-sub">
            실측 <strong>${(d.region_counts?.seoul?.["59"] || 0) + (d.region_counts?.seoul?.["84"] || 0)}개 서울 평형군</strong>·<strong>${(d.region_counts?.gyeonggi?.["59"] || 0) + (d.region_counts?.gyeonggi?.["84"] || 0)}개 경기 시총100</strong>에 <strong>2027 종부세·양도세 개편</strong>, <strong>주임사 만기 2.28만 호</strong>, 한은(${macro.bok_base_rate}%)·M2(${Math.round(macro.m2_trillion_krw || 4300).toLocaleString()}조)·GDP(${macro.gdp_growth_pct}%)를 통합한 <strong>v3 8팩터</strong> 고정 브리핑입니다.
          </p>

          <!-- Primary Buying-Window Conclusion Pills -->
          <div class="rep-win-grid num">
            <div class="rep-win-box">
              <div class="rep-win-lbl">서울 59㎡ 1차 매수 적기</div>
              <div class="rep-win-val">${esc(s59m ? s59m.window_ko : "데이터 수집 중")}</div>
              <div class="rep-win-sub">${s59m ? `핵심 ${esc(s59m.best_month_ko)} (6/1 보유세 직전) · ${s59m.expected_add_drop_pct}%` : ""}</div>
            </div>
            <div class="rep-win-box">
              <div class="rep-win-lbl">2차 눌림목 · 경기 적기</div>
              <div class="rep-win-val">${esc(g84m ? g84m.window_ko : "2027년 하반기")}</div>
              <div class="rep-win-sub">경기 핵심 ${esc(g84m ? g84m.best_month_ko : "—")} · 서울 2차 9~11월</div>
            </div>
          </div>
        </div>

        <div class="rep-pad">
          <!-- Market Thermometer Gauge -->
          <div class="rep-gauge-box">
            <svg viewBox="0 0 120 72" style="width:112px;height:auto;flex-shrink:0;display:block;">
              <path d="M 14 62 A 46 46 0 0 1 106 62" fill="none" stroke="#E2E8F0" stroke-width="10" stroke-linecap="round"/>
              <path d="M 14 62 A 46 46 0 0 1 49 18" fill="none" stroke="#2563EB" stroke-width="10" stroke-linecap="round"/>
              <path d="M 52 17 A 46 46 0 0 1 78 20" fill="none" stroke="#F59E0B" stroke-width="10"/>
              <path d="M 81 22 A 46 46 0 0 1 106 62" fill="none" stroke="#E11D48" stroke-width="10" stroke-linecap="round"/>
              <line x1="60" y1="62" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#0F172A" stroke-width="2.6" stroke-linecap="round"/>
              <circle cx="60" cy="62" r="4.5" fill="#0F172A"/>
              <text x="60" y="53" text-anchor="middle" font-size="13" font-weight="800" fill="#2563EB" class="num">${kb.toFixed(1)}</text>
            </svg>
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span style="font-size:12.5px;font-weight:800;color:#0F172A;">시장 온도계: 매수자 우위</span>
                <span class="badge badge-low">세제+주임사 압박</span>
              </div>
              <p class="rep-small-p">
                KB 서울 매수우위 <strong class="num">${kb.toFixed(1)}</strong> (강남 <strong class="num" style="color:#2563EB;">${macro.kb_buyer_gangnam}</strong> &lt; 강북 ${macro.kb_buyer_gangbuk}).
                보유세·양도세 강화와 주임사 만기 매물이 겹치며 매수자 협상력이 극대화된 구간입니다.
              </p>
            </div>
          </div>

          <!-- 4 KPI Cards -->
          <div class="rep-kpi-grid num">
            <div class="rep-kpi">
              <div class="rep-kpi-lbl">서울 59㎡ 지수</div>
              <div class="rep-kpi-val">${idx.level ?? "—"} <span style="font-size:12px;color:#2563EB;">${idx.chg_1w != null ? `${idx.chg_1w <= 0 ? "▼" : "▲"}${Math.abs(idx.chg_1w).toFixed(2)}%` : ""}</span></div>
              <div class="rep-kpi-sub">평균 ${fmtEok(idx.mean)} · 고점 ${idx.from_peak ?? 0}%</div>
            </div>
            <div class="rep-kpi">
              <div class="rep-kpi-lbl">서울 59㎡ 매물</div>
              <div class="rep-kpi-val">${(hl.s59_supply_now || 0).toLocaleString()}건 <span style="font-size:12px;color:#E11D48;">${hl.s59_supply_6m_pct >= 0 ? "+" : ""}${hl.s59_supply_6m_pct}%</span></div>
              <div class="rep-kpi-sub">주임사 2.28만호·절세 적체</div>
            </div>
            <div class="rep-kpi rep-kpi-blue">
              <div class="rep-kpi-lbl" style="color:#1D4ED8;">서울 실거래↓ 비중</div>
              <div class="rep-kpi-val" style="color:#1D4ED8;">${hl.seoul_below_pct}% <span style="font-size:12px;">${hl.seoul_below_cnt}/${hl.seoul_gap_total}</span></div>
              <div class="rep-kpi-sub" style="color:#1E40AF;">최근 실거래 하회 호가</div>
            </div>
            <div class="rep-kpi">
              <div class="rep-kpi-lbl">2027 종부 공정비율</div>
              <div class="rep-kpi-val">70~80% <span style="font-size:12px;color:#E11D48;">▲상향</span></div>
              <div class="rep-kpi-sub">공시가 +${macro.tax?.gongsi_seoul_pct ?? 18.2}% · 6/1 기준일</div>
            </div>
          </div>
        </div>
      </section>

      <!-- 1. BOTTOM-TIMING & BUYING-WINDOW PREDICTION MODEL (v3 8-FACTOR) -->
      <section id="rep-model" class="card-soft rep-sec">
        <div class="rep-sec-head">
          <div>
            <span class="rep-ch-tag">CHAPTER 01 · QUANT MODEL v3</span>
            <h3 class="rep-sec-title">8팩터 저점 · 매수 적기 예측 모델</h3>
          </div>
          <span class="rep-meta">세제·주임사 통합</span>
        </div>
        <p class="rep-desc">
          기존 6대 지표에 <strong>① 6/1 보유세·종부세 압력(13%)</strong>과 <strong>② 주임사 만기·12/31 중과배제 일몰(10%)</strong>을 추가해 1차 바닥과 하반기 W자 쌍바닥 변수를 동시 시뮬레이션합니다.
        </p>

        <div id="rep-model-tabs" class="rep-seg-row">
          ${[["s59", "서울 59"], ["s84", "서울 84"], ["g84", "경기 84"], ["g59", "경기 59"]].map(
            ([k, lbl]) => `<button data-mkey="${k}" class="rep-seg-btn ${repState.modelKey === k ? "active" : ""}">${lbl}</button>`
          ).join("")}
        </div>

        <div id="rep-model-body"></div>
      </section>

      <!-- 2. REAL ESTATE TAX POLICY SHOCK ANALYSIS (NEW) -->
      <section id="rep-tax" class="card-soft rep-sec">
        <div class="rep-sec-head">
          <div>
            <span class="rep-ch-tag">CHAPTER 02 · TAX POLICY SHOCK</span>
            <h3 class="rep-sec-title">부동산 세제 정책 충격 심층 분석</h3>
          </div>
          <span class="rep-meta">하락 1순위 동인</span>
        </div>
        <div id="rep-tax-body"></div>
      </section>

      <!-- 3. REGISTERED RENTAL LANDLORD (주임사) SUPPLY ANALYSIS (NEW) -->
      <section id="rep-juimsa" class="card-soft rep-sec">
        <div class="rep-sec-head">
          <div>
            <span class="rep-ch-tag">CHAPTER 03 · RENTAL LANDLORD SUPPLY</span>
            <h3 class="rep-sec-title">주택임대사업자(주임사) 만기 매물 분석</h3>
          </div>
          <span class="rep-meta">강남3구 33%</span>
        </div>
        <div id="rep-juimsa-body"></div>
      </section>

      <!-- 4. MACRO, RATES, GDP, M2, LOANS -->
      <section id="rep-macro" class="card-soft rep-sec">
        <div class="rep-sec-head">
          <div>
            <span class="rep-ch-tag">CHAPTER 04 · MACRO</span>
            <h3 class="rep-sec-title">거시경제 · 금리 · GDP · M2 레이더</h3>
          </div>
          <span class="rep-meta num">${esc(macro.as_of)}</span>
        </div>
        <div id="rep-macro-body"></div>
      </section>

      <!-- 5. 8M DAILY INDEX & 13M SUPPLY/DEMAND PULSE -->
      <section id="rep-index" class="card-soft rep-sec">
        <div class="rep-sec-head">
          <div>
            <span class="rep-ch-tag">CHAPTER 05 · CYCLE</span>
            <h3 class="rep-sec-title">8개월 일별 지수 &amp; 13개월 수급 펄스</h3>
          </div>
          <span class="rep-meta num">${idx.days || 0}일 누적</span>
        </div>
        <div id="rep-index-wrap"></div>
        <div style="margin-top:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
            <span style="font-size:12.5px;font-weight:800;color:#0F172A;">13개월 호가 · 매물량 · 거래량</span>
            <div id="rep-pulse-tabs" class="rep-seg-inline">
              ${[["s59", "서울59"], ["s84", "서울84"], ["g84", "경기84"]].map(
                ([k, lbl]) => `<button data-pkey="${k}" class="rep-seg-btn ${repState.pulseKey === k ? "active" : ""}">${lbl}</button>`
              ).join("")}
            </div>
          </div>
          <div id="rep-pulse-wrap"></div>
        </div>
      </section>

      <!-- 6. SEOUL VS GYEONGGI & BUILD-YEAR COHORTS -->
      <section id="rep-struct" class="card-soft rep-sec">
        <div class="rep-sec-head">
          <div>
            <span class="rep-ch-tag">CHAPTER 06 · STRUCTURE</span>
            <h3 class="rep-sec-title">서울 vs 경기 · 신축 vs 구축 분석</h3>
          </div>
        </div>
        <div id="rep-4mkt-wrap"></div>
        <div style="margin-top:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
            <span style="font-size:12.5px;font-weight:800;color:#0F172A;">서울 연식별 고점 대비 하락률</span>
            <div id="rep-cohort-tabs" class="rep-seg-inline">
              <button data-ckey="s84" class="rep-seg-btn ${repState.cohortKey === "s84" ? "active" : ""}">84㎡</button>
              <button data-ckey="s59" class="rep-seg-btn ${repState.cohortKey === "s59" ? "active" : ""}">59㎡</button>
            </div>
          </div>
          <div id="rep-cohort-wrap"></div>
        </div>
      </section>

      <!-- 7. DISTRICT HEATMAP (WITH LIVE JEONSE RATIO) -->
      <section id="rep-dist" class="card-soft rep-sec">
        <div class="rep-sec-head">
          <div>
            <span class="rep-ch-tag">CHAPTER 07 · DISTRICTS</span>
            <h3 class="rep-sec-title">자치구 · 권역별 시세 &amp; 전세가율</h3>
          </div>
        </div>
        <div id="rep-dist-tabs" class="rep-seg-row">
          ${[["s59", "서울 59"], ["s84", "서울 84"], ["g84", "경기 84"], ["g59", "경기 59"]].map(
            ([k, lbl]) => `<button data-dkey="${k}" class="rep-seg-btn ${repState.distKey === k ? "active" : ""}">${lbl}</button>`
          ).join("")}
        </div>
        <div id="rep-dist-wrap"></div>
      </section>

      <!-- 8. DOUBLE-DISCOUNT BARGAIN QUADRANT -->
      <section id="rep-quad" class="card-soft rep-sec">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
          <div>
            <span class="rep-ch-tag">CHAPTER 08 · RADAR</span>
            <h3 class="rep-sec-title">이중 할인 급매 4사분면</h3>
          </div>
          <div id="rep-quad-tabs" class="rep-seg-inline">
            <button data-qkey="59" class="rep-seg-btn ${repState.quadBand === "59" ? "active" : ""}">59㎡</button>
            <button data-qkey="84" class="rep-seg-btn ${repState.quadBand === "84" ? "active" : ""}">84㎡</button>
          </div>
        </div>
        <p class="rep-desc">좌하단 파란 구역이 고점(-10%↓)·실거래(-5%↓) 이중 할인존입니다. 점을 탭하면 단지 정보가 뜹니다.</p>
        <div id="rep-quad-wrap"></div>
      </section>

      <!-- 9. TOP MIDDLE/HIGH-FLOOR BARGAINS + SEOCHO 4 TRACKER -->
      <section id="rep-top" class="card-soft rep-sec">
        <div class="rep-sec-head">
          <div>
            <span class="rep-ch-tag">CHAPTER 09 · WATCHLIST</span>
            <h3 class="rep-sec-title">주목 중·고층 급매 TOP &amp; 서초 신축 4인방</h3>
          </div>
        </div>
        <div id="rep-bg-tabs" class="rep-seg-row">
          ${[["s59", "서울 59"], ["s84", "서울 84"], ["g84", "경기 84"], ["g59", "경기 59"]].map(
            ([k, lbl]) => `<button data-bkey="${k}" class="rep-seg-btn ${repState.bargainKey === k ? "active" : ""}">${lbl}</button>`
          ).join("")}
        </div>
        <div id="rep-bg-wrap"></div>
        <div id="rep-seocho4-wrap" style="margin-top:14px;padding-top:12px;border-top:1px solid #E8EDF4;"></div>
      </section>

      <!-- 10. ACTIONABLE STRATEGY & NEXT-WEEK CHECKLIST -->
      <section id="rep-plan" class="card-soft rep-sec">
        <div class="rep-sec-head">
          <div>
            <span class="rep-ch-tag">CHAPTER 10 · ACTION PLAN</span>
            <h3 class="rep-sec-title">세제·주임사 반영 2단계 매수 전략</h3>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <div class="rep-plan-card rep-plan-blue">
            <strong class="hdr" style="color:#1E3A8A;">1) 무주택 실수요 · 2회 분할 진입 전략</strong>
            <strong>1차 본매수 창구(${esc(s59m ? s59m.window_ko : "2027년 4~6월")})</strong>는 6월 1일 보유세 과세기준일 직전 비거주·다주택 절세 매물이 쏟아지는 핵심 저점입니다. 단, 강남3구·주임사 밀집 단지는 <strong>2027년 9~11월(12/31 양도세 중과배제 일몰 직전)</strong> 막차 급매가 한 차례 더 출회할 수 있어 자금·대출(고정 ${macro.mortgage_fixed_low}%~) 여력을 확보해두고 4~5월 1차 급매, 9~11월 2차 눌림목을 구분 대응하세요.
          </div>
          <div class="rep-plan-card rep-plan-green">
            <strong class="hdr" style="color:#065F46;">2) 실거주 1주택 상급지 갈아타기</strong>
            2027년 종부세 개편에서 <strong>실거주 1주택은 공제 14억 상향·공정비율 60% 유지</strong>로 방어되는 반면, 비거주 1주택(70%)·다주택(80%) 보유 매물이 서초·강남·송파에서 먼저 투매되고 있습니다. 비강남·경기권(-3~6%) 기존 주택을 선매도한 뒤, 2027년 3~5월 6/1 절세 급매로 상급지 실거주 1주택으로 갈아타는 시나리오가 세제 구조상 가장 유리합니다.
          </div>
          <div class="rep-plan-card rep-plan-slate">
            <strong class="hdr">다음 발행호 전 4대 핵심 관전 지표</strong>
            <div style="display:flex;flex-direction:column;gap:4px;" class="num">
              <div><strong style="color:#2563EB;">①</strong> 2027년 1분기 <strong>공시가격 열람(3월)</strong> 직후 비거주·다주택 절세 매물 급증 강도</div>
              <div><strong style="color:#2563EB;">②</strong> 서울 59㎡ 매물(현재 ${(hl.s59_supply_now || 0).toLocaleString()}건) <strong>5,000~5,400건</strong> 정점 통과 여부</div>
              <div><strong style="color:#2563EB;">③</strong> 송파·강남·서초(주임사 33% 집중) 매물 감소 전환 및 실거래가 방어 여부</div>
              <div><strong style="color:#2563EB;">④</strong> 주임사 전세 소멸에 따른 실측 전세가율(서울 59㎡ ${s59m?.jeonse_ratio_now ?? macro.kb_jeonse_ratio_seoul}%) 추가 상승 속도</div>
            </div>
          </div>
        </div>
      </section>

      <!-- DISCLAIMER -->
      <div class="rep-disclaimer">
        ※ 본 리포트는 발행 시점(<strong>${esc(pubDate)}</strong>)의 DB 실측치·공개 거시·세제·주임사 통계를 고정 보존한 기록본이며, 정량 시나리오 시뮬레이션은 특정 시점의 수익이나 최저가를 보장하지 않습니다. 과거 호수는 자동 덮어쓰기 없이 그대로 보존됩니다.
      </div>
    </div>
  `;

  // Wire archive issue switcher
  root.querySelector("#rep-issue-select")?.addEventListener("change", (e) => {
    const nextId = e.target.value;
    if (nextId && nextId !== repState.activeIssueId) {
      mountReportTab(root, { issueId: nextId });
    }
  });

  // Wire chapter jump buttons
  root.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      root.querySelectorAll("[data-jump]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.jump)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // Wire sub-tabs
  wireGroup(root, "rep-model-tabs", "mkey", (k) => {
    repState.modelKey = k;
    renderModelSection(root, d);
  });
  wireGroup(root, "rep-pulse-tabs", "pkey", (k) => {
    repState.pulseKey = k;
    renderPulseSection(root, d);
  });
  wireGroup(root, "rep-cohort-tabs", "ckey", (k) => {
    repState.cohortKey = k;
    renderCohortSection(root, d);
  });
  wireGroup(root, "rep-dist-tabs", "dkey", (k) => {
    repState.distKey = k;
    renderDistSection(root, d);
  });
  wireGroup(root, "rep-quad-tabs", "qkey", (k) => {
    repState.quadBand = k;
    renderQuadSection(root, d);
  });
  wireGroup(root, "rep-bg-tabs", "bkey", (k) => {
    repState.bargainKey = k;
    renderBargainSection(root, d);
  });

  // Render every section
  renderModelSection(root, d);
  renderTaxSection(root, d);
  renderJuimsaSection(root, d);
  renderMacroSection(root, d);
  renderIndexSection(root, d);
  renderPulseSection(root, d);
  render4MarketSection(root, d);
  renderCohortSection(root, d);
  renderDistSection(root, d);
  renderQuadSection(root, d);
  renderBargainSection(root, d);
  renderSeocho4Section(root, d);
}

function wireGroup(root, boxId, attr, cb) {
  const box = root.querySelector(`#${boxId}`);
  if (!box) return;
  box.querySelectorAll(`[data-${attr}]`).forEach((b) => {
    b.addEventListener("click", () => {
      box.querySelectorAll(`[data-${attr}]`).forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      cb(b.dataset[attr]);
    });
  });
}

// =========================================================================
// CH.1 — 8-FACTOR BOTTOM-TIMING & BUYING-WINDOW QUANT MODEL (v3)
// =========================================================================
function renderModelSection(root, d) {
  const host = root.querySelector("#rep-model-body");
  const m = d.models?.[repState.modelKey];
  if (!host) return;
  if (!m) {
    host.innerHTML = `<div class="empty-box">해당 시장 데이터를 수집 중입니다.</div>`;
    return;
  }

  const path = m.path || [];
  const scores = m.buy_scores || [];
  const clock = d.district_clock?.[repState.modelKey] || [];
  const bt = d.backtest || [];
  const calEvents = m.calendar_events || [];

  // ── A. Verdict Banner ──
  const verdictHTML = `
    <div class="rep-verdict num">
      <div class="rep-verdict-top">
        <div>
          <div class="rep-verdict-lbl">${esc(m.label)} 1차 최적 매수 창구 (예측)</div>
          <div class="rep-verdict-win">${esc(m.window_ko)}</div>
          <div class="rep-verdict-sub">핵심 적기 <strong>${esc(m.best_month_ko)}</strong> (${m.best_month_score}점) · ${esc(m.phase)}</div>
        </div>
        <div class="rep-score-ring">
          <div class="rep-score-num">${m.composite_score}</div>
          <div class="rep-score-cap">8팩터점수</div>
        </div>
      </div>
      <div class="rep-verdict-stats">
        <div><span>현재 평균</span><strong>${fmtEok(m.now_price_eok)}</strong></div>
        <div><span>기본 저점(${esc(m.base_trough_ko.replace("202", "'2"))})</span><strong style="color:#2563EB;">${fmtEok(m.base_trough_price)} (${m.expected_add_drop_pct}%)</strong></div>
        <div><span>저점 후 12M</span><strong style="color:#059669;">+${m.rebound_12m_pct}%</strong></div>
      </div>
    </div>
    ${m.w_bottom_note ? `<div class="rep-w-callout"><strong>⚠ 2차 눌림목 관전 (${esc(m.secondary_window_ko || "2027년 9~11월")}):</strong> ${esc(m.w_bottom_note)}</div>` : ""}
  `;

  // ── B. 18-Month 3-Scenario Fan Chart (SVG + Tax/주임사 Calendar Markers) ──
  const N = path.length;
  const W = 376, H = 204, pL = 10, pR = 46, pT = 26, pB = 28;
  const allP = path.flatMap((p) => [p.bull_p, p.bear_p, p.price]);
  const mnP = Math.min(...allP) - 0.35;
  const mxP = Math.max(...allP) + 0.35;
  const spP = Math.max(mxP - mnP, 0.8);
  const xS = (i) => pL + (i / Math.max(N - 1, 1)) * (W - pL - pR);
  const yS = (v) => pT + ((mxP - v) / spP) * (H - pT - pB);

  const mkPath = (fn) => path.map((p, i) => `${i === 0 ? "M" : "L"}${xS(i).toFixed(1)},${yS(fn(p)).toFixed(1)}`).join(" ");
  const bullPath = mkPath((p) => p.bull_p);
  const bearPath = mkPath((p) => p.bear_p);
  const wPath = mkPath((p) => p.price);
  const fanPoly = [
    ...path.map((p, i) => `${xS(i).toFixed(1)},${yS(p.bull_p).toFixed(1)}`),
    ...[...path].reverse().map((p, idx) => `${xS(N - 1 - idx).toFixed(1)},${yS(p.bear_p).toFixed(1)}`),
  ].join(" ");

  const winStartI = Math.max(1, path.findIndex((p) => p.ym === m.window_start_ym));
  const winEndI = Math.max(winStartI, path.findIndex((p) => p.ym === m.window_end_ym));
  const bestI = Math.max(1, path.findIndex((p) => p.ym === m.best_month_ym));
  const wx1 = xS(Math.max(0, winStartI - 0.4));
  const wx2 = xS(Math.min(N - 1, winEndI + 0.4));
  const dipS = path.findIndex((p) => p.ym === "2027-09");
  const dipE = path.findIndex((p) => p.ym === "2027-11");
  const yTicks = [mxP - 0.2, (mxP + mnP) / 2, mnP + 0.2];
  const xTicks = [0, 3, 6, 9, 12, 15, N - 1];

  const calLines = calEvents.map((ev) => {
    const ci = path.findIndex((p) => p.ym === ev.ym);
    if (ci < 0) return "";
    const cx = xS(ci);
    return `
      <line x1="${cx.toFixed(1)}" y1="${pT}" x2="${cx.toFixed(1)}" y2="${H - pB}" stroke="${ev.color || "#D97706"}" stroke-width="1.3" stroke-dasharray="3 2"/>
      <text x="${cx.toFixed(1)}" y="${pT - 6}" text-anchor="middle" font-size="12" font-weight="800" fill="${ev.color || "#D97706"}">${esc(ev.short)}</text>
    `;
  }).join("");

  const fanSVG = `
    <div class="rep-subcard">
      <div class="rep-subhead">
        <span>향후 18개월 3대 시나리오 + 세제·주임사 일정</span>
        <span class="num" style="color:#2563EB;">드래그 확인</span>
      </div>
      <div id="mdl-readout" class="rep-readout num"></div>
      <svg id="svg-mdl-fan" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;touch-action:none;cursor:crosshair;user-select:none;">
        <!-- 1st Golden Buying Window Band -->
        <rect x="${wx1.toFixed(1)}" y="${pT}" width="${Math.max(14, wx2 - wx1).toFixed(1)}" height="${H - pT - pB}" fill="#2563EB" fill-opacity="0.11" rx="4"/>
        <!-- 2nd 주임사 Sunset Dip Watch Band -->
        ${dipS > 0 && dipE > dipS ? `<rect x="${xS(dipS - 0.3).toFixed(1)}" y="${pT}" width="${(xS(dipE + 0.3) - xS(dipS - 0.3)).toFixed(1)}" height="${H - pT - pB}" fill="#E11D48" fill-opacity="0.06" rx="4"/>` : ""}

        ${yTicks.map((v) => `
          <line x1="${pL}" y1="${yS(v).toFixed(1)}" x2="${W - pR}" y2="${yS(v).toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="2 3"/>
          <text x="${W - 2}" y="${(yS(v) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="#94A3B8" class="num">${v.toFixed(1)}억</text>
        `).join("")}

        <!-- Calendar Policy Deadlines (6/1 보유세, 12/31 주임사 일몰) -->
        ${calLines}

        <!-- Today baseline -->
        <line x1="${pL}" y1="${yS(m.now_price_eok).toFixed(1)}" x2="${W - pR}" y2="${yS(m.now_price_eok).toFixed(1)}" stroke="#CBD5E1" stroke-dasharray="3 3"/>

        <!-- Scenario Fan -->
        <polygon points="${fanPoly}" fill="#2563EB" fill-opacity="0.08"/>
        <path d="${bullPath}" fill="none" stroke="#059669" stroke-width="1.5" stroke-dasharray="4 3"/>
        <path d="${bearPath}" fill="none" stroke="#E11D48" stroke-width="1.5" stroke-dasharray="4 3"/>
        <path d="${wPath}" fill="none" stroke="#2563EB" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Best month marker -->
        <circle cx="${xS(bestI).toFixed(1)}" cy="${yS(path[bestI].price).toFixed(1)}" r="5" fill="#2563EB" stroke="#FFFFFF" stroke-width="2"/>

        <!-- X Axis -->
        <line x1="${pL}" y1="${H - pB}" x2="${W - pR}" y2="${H - pB}" stroke="#CBD5E1"/>
        ${xTicks.map((idx, pos) => `<text x="${xS(idx).toFixed(1)}" y="${H - 7}" text-anchor="${pos === 0 ? "start" : pos === xTicks.length - 1 ? "end" : "middle"}" font-size="12" font-weight="${idx === bestI ? 800 : 500}" fill="${idx === bestI ? "#2563EB" : "#64748B"}" class="num">${esc(path[idx].label)}</text>`).join("")}

        <line id="mdl-sc-l" x1="0" y1="${pT}" x2="0" y2="${H - pB}" stroke="#0F172A" stroke-width="1.2" stroke-dasharray="3 2" opacity="0"/>
        <circle id="mdl-sc-d" cx="0" cy="0" r="5" fill="#2563EB" stroke="#FFFFFF" stroke-width="2" opacity="0"/>
      </svg>
      <div class="rep-legend-row">
        <span><i style="background:#2563EB;"></i>확률가중 기대</span>
        <span><i style="background:#059669;"></i>조기반등(20%)</span>
        <span><i style="background:#E11D48;"></i>W자 쌍바닥(25%)</span>
      </div>
    </div>
  `;

  // ── C. 18-Month Buying-Attractiveness Timeline Bar Chart ──
  const BW = 376, BH = 116, bpL = 12, bpR = 12, bpT = 20, bpB = 24;
  const slotW = (BW - bpL - bpR) / Math.max(scores.length, 1);
  const bestScoreIdx = Math.max(0, scores.findIndex((s) => s.ym === m.best_month_ym));
  const scoreBarsSVG = `
    <div class="rep-subcard">
      <div class="rep-subhead">
        <span>월별 매수 적기 점수 (향후 18개월)</span>
        <span class="num" style="color:#2563EB;">최고 ${esc(m.best_month_ko)} (${Math.round(m.best_month_score)}점)</span>
      </div>
      <svg viewBox="0 0 ${BW} ${BH}" style="width:100%;height:auto;display:block;user-select:none;">
        ${scores.map((s, i) => {
          const h = Math.max(6, (s.score / 100) * (BH - bpT - bpB));
          const x = bpL + i * slotW + 2;
          const w = Math.max(6, slotW - 4);
          const y = BH - bpB - h;
          const isWin = s.ym >= m.window_start_ym && s.ym <= m.window_end_ym;
          const isBest = i === bestScoreIdx;
          const isDip2 = s.ym >= "2027-09" && s.ym <= "2027-11";
          const fill = isBest ? "#1D4ED8" : isWin ? "#3B82F6" : isDip2 ? "#FB7185" : s.score >= 70 ? "#93C5FD" : "#CBD5E1";
          const nearBest = !isBest && Math.abs(i - bestScoreIdx) <= 2;
          const showLbl = isBest || (!nearBest && (i === 0 || i === 5 || i === 10 || i === scores.length - 1));
          const anchor = i === 0 ? "start" : i === scores.length - 1 ? "end" : "middle";
          return `
            <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${fill}"/>
            ${isBest ? `<text x="${(x + w / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="800" fill="#1D4ED8" class="num">${Math.round(s.score)}</text>` : ""}
            ${showLbl ? `<text x="${(x + w / 2).toFixed(1)}" y="${BH - 5}" text-anchor="${anchor}" font-size="12" font-weight="${isBest ? 800 : 500}" fill="${isBest ? "#1D4ED8" : "#64748B"}" class="num">${esc(s.label)}</text>` : ""}
          `;
        }).join("")}
      </svg>
      <div class="rep-legend-row">
        <span><i style="background:#1D4ED8;"></i>1차 보유세 바닥 창구</span>
        <span><i style="background:#FB7185;"></i>2차 주임사 일몰 관전</span>
      </div>
    </div>
  `;

  // ── D. 3 Scenario Cards + Flip Triggers ──
  const scenHTML = `
    <div class="rep-scen-list num">
      ${(m.scenarios || []).map((sc) => {
        const tone = sc.id === "base" ? "rep-sc-base" : sc.id === "bull" ? "rep-sc-bull" : "rep-sc-bear";
        return `<div class="rep-sc-card ${tone}">
          <div class="rep-sc-head">
            <span class="rep-sc-name">${esc(sc.name)} <strong>${sc.prob}%</strong></span>
            <span class="rep-sc-val">저점 ${esc(sc.trough_ko)} · ${fmtEok(sc.trough_price)} (${sc.add_drop_pct}%)</span>
          </div>
          <p class="rep-sc-desc">${esc(sc.assumption)}</p>
        </div>`;
      }).join("")}
      <div class="rep-trigger-box">
        <div><strong style="color:#059669;">▲ 조기반등 전환 조건:</strong> ${esc(m.triggers?.to_bull)}</div>
        <div style="margin-top:4px;"><strong style="color:#E11D48;">▼ W자 쌍바닥 경계 조건:</strong> ${esc(m.triggers?.to_bear)}</div>
      </div>
    </div>
  `;

  // ── E. 8-Factor Breakdown Bars ──
  const factorsHTML = `
    <div class="rep-subcard">
      <div class="rep-subhead">
        <span>8대 정량 팩터 분해 (바닥 근접도)</span>
        <span class="num" style="font-weight:800;color:#0F172A;">종합 ${m.composite_score} / 100</span>
      </div>
      <div class="rep-factor-list num">
        ${(m.factors || []).map((f) => {
          const isNew = f.id === "tax_policy" || f.id === "rental_supply";
          const col = f.score >= 68 ? "#2563EB" : f.score >= 48 ? "#059669" : "#E11D48";
          return `<div class="rep-factor-item" ${isNew ? 'style="border-color:#FDE68A;background:#FFFDF5;"' : ""}>
            <div class="rep-factor-top">
              <span class="rep-factor-name">${isNew ? "★ " : ""}${esc(f.name)} <span style="color:#94A3B8;font-weight:600;">(${f.weight}%)</span></span>
              <span class="rep-factor-st" style="color:${col};">${esc(f.status)} · ${Math.round(f.score)}점</span>
            </div>
            <div class="rep-bar-track"><div class="rep-bar-fill" style="width:${f.score}%;background:${col};"></div></div>
            <div class="rep-factor-meta">${esc(f.metric)}</div>
          </div>`;
        }).join("")}
      </div>
    </div>
  `;

  // ── F. District Leading/Lagging Clock ──
  const clockHTML = clock.length ? `
    <div class="rep-subcard">
      <div class="rep-subhead">
        <span>권역별 바닥 선후행 시계</span>
        <span style="color:#64748B;">조정깊이·주임사 집중</span>
      </div>
      <div class="rep-clock-grid num">
        ${clock.slice(0, 8).map((c) => {
          const cls = c.tier === "선행 바닥권" ? "rep-tier-lead" : c.tier === "본격 바닥권" ? "rep-tier-mid" : "rep-tier-lag";
          return `<div class="rep-clock-row">
            <div style="display:flex;align-items:center;gap:5px;min-width:0;flex-wrap:wrap;">
              <span class="rep-tier-pill ${cls}">${esc(c.tier.replace(" 바닥권", "").replace(" 조정권", ""))}</span>
              <strong style="color:#0F172A;">${esc(c.district)}</strong>
              <span style="color:#64748B;">고점 ${c.peak}%</span>
              ${c.juimsa_heavy ? `<span style="padding:1px 5px;border-radius:5px;background:#FFF1F2;color:#E11D48;font-size:10.5px;font-weight:800;">주임사집중</span>` : ""}
            </div>
            <span style="font-weight:800;color:#1D4ED8;flex-shrink:0;">${esc(c.window)}</span>
          </div>`;
        }).join("")}
      </div>
    </div>
  ` : "";

  // ── G. 8-Month Backtest Sanity Check ──
  const btHTML = bt.length ? `
    <div class="rep-subcard">
      <div class="rep-subhead">
        <span>모델 검증: 과거 8개월 서울 59㎡ 신호 기록</span>
        <span style="color:#64748B;">In-Sample</span>
      </div>
      <div class="rep-bt-strip no-scrollbar num">
        ${bt.map((b) => {
          const cls = b.tone === "warn" ? "bt-warn" : b.tone === "buy" ? "bt-buy" : b.tone === "cool" ? "bt-cool" : "bt-flat";
          return `<div class="rep-bt-chip ${cls}">
            <div style="font-weight:800;">${esc(b.ym.slice(2))}</div>
            <div style="font-weight:700;">${b.mean.toFixed(1)}억</div>
            <div style="font-size:11px;">${esc(b.signal.split(" ")[0])}</div>
          </div>`;
        }).join("")}
      </div>
    </div>
  ` : "";

  host.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px;margin-top:10px;">
    ${verdictHTML}${fanSVG}${scoreBarsSVG}${scenHTML}${factorsHTML}${clockHTML}${btHTML}
  </div>`;

  // Wire fan chart scrub
  const svg = host.querySelector("#svg-mdl-fan");
  const ro = host.querySelector("#mdl-readout");
  const scL = host.querySelector("#mdl-sc-l");
  const scD = host.querySelector("#mdl-sc-d");
  const setRO = (i) => {
    const p = path[i];
    if (!p || !ro) return;
    const ev = calEvents.find((e) => e.ym === p.ym);
    ro.innerHTML = `<strong>${esc(p.ym)}${i === bestI ? " ★1차적기" : ""}${ev ? ` · ${esc(ev.short)}` : ""}</strong>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <span style="color:#2563EB;font-weight:800;">기대 ${fmtEok(p.price)} (${p.chg_from_now >= 0 ? "+" : ""}${p.chg_from_now}%)</span>
        <span style="color:#059669;">강세 ${fmtEok(p.bull_p)}</span>
        <span style="color:#E11D48;">쌍바닥 ${fmtEok(p.bear_p)}</span>
      </div>`;
  };
  setRO(bestI);
  if (svg) {
    const scrub = (cx) => {
      const rect = svg.getBoundingClientRect();
      const rx = ((cx - rect.left) / rect.width) * W;
      let best = 0, bd = 1e9;
      for (let i = 0; i < N; i++) {
        const dist = Math.abs(xS(i) - rx);
        if (dist < bd) { bd = dist; best = i; }
      }
      scL?.setAttribute("x1", xS(best).toFixed(1));
      scL?.setAttribute("x2", xS(best).toFixed(1));
      scL?.setAttribute("opacity", "0.55");
      scD?.setAttribute("cx", xS(best).toFixed(1));
      scD?.setAttribute("cy", yS(path[best].price).toFixed(1));
      scD?.setAttribute("opacity", "1");
      setRO(best);
    };
    svg.addEventListener("pointerdown", (e) => { svg.setPointerCapture(e.pointerId); scrub(e.clientX); });
    svg.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "mouse") scrub(e.clientX); });
  }
}

// =========================================================================
// CH.2 — REAL ESTATE TAX POLICY SHOCK ANALYSIS (NEW)
// =========================================================================
function renderTaxSection(root, d) {
  const host = root.querySelector("#rep-tax-body");
  const tax = d.tax_analysis || d.macro?.tax || {};
  if (!host) return;

  const comp = tax.comparison || [];
  const timeline = tax.timeline || [];

  host.innerHTML = `
    <p class="rep-desc" style="color:#334155;font-weight:600;">${esc(tax.headline || "양도세 중과 부활 · 공시가격 급등 · 2027 종부세 개편 삼중 압박")}</p>

    <div class="rep-trio-grid num" style="margin-bottom:10px;">
      <div class="rep-trio-card" style="background:#FFF1F2;border-color:#FECDD3;">
        <div class="rep-trio-lbl">양도세 중과 부활</div>
        <div class="rep-trio-val" style="color:#E11D48;">+${tax.yangdo_2h_add_pp ?? 20}~${tax.yangdo_3h_add_pp ?? 30}%p</div>
        <div class="rep-trio-sub">26.05.09 유예종료</div>
      </div>
      <div class="rep-trio-card" style="background:#FFFBEB;border-color:#FDE68A;">
        <div class="rep-trio-lbl">2026 공시가격</div>
        <div class="rep-trio-val" style="color:#B45309;">+${tax.gongsi_seoul_pct ?? 18.2}%</div>
        <div class="rep-trio-sub">강남·마용성 ${esc(tax.gongsi_gangnam_range || "20~29%")}</div>
      </div>
      <div class="rep-trio-card" style="background:#EFF6FF;border-color:#BFDBFE;">
        <div class="rep-trio-lbl">2027 보유세 기준일</div>
        <div class="rep-trio-val" style="color:#1D4ED8;">27.06.01</div>
        <div class="rep-trio-sub">직전 3~5월 절세피크</div>
      </div>
    </div>

    <!-- 2027 종부세 공정시장가액비율 & 공제 비교 -->
    <div class="rep-subcard" style="margin-bottom:10px;">
      <div class="rep-subhead">
        <span>2027 종부세 개편 · 주택 유형별 양극화</span>
        <span style="color:#E11D48;font-weight:700;">세부담 상한 ${tax.tax_cap_pct ?? 150}%</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:7px;" class="num">
        ${comp.map((c) => {
          const cls = c.tone === "safe" ? "rep-tax-safe" : c.tone === "warn" ? "rep-tax-warn" : "rep-tax-danger";
          const col = c.tone === "safe" ? "#047857" : c.tone === "warn" ? "#B45309" : "#BE123C";
          const ratioNum = c.tone === "safe" ? 60 : c.tone === "warn" ? 70 : 80;
          return `<div class="rep-tax-card ${cls}">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:4px;">
              <strong style="color:#0F172A;">${esc(c.group)}</strong>
              <span style="font-weight:800;color:${col};">${esc(c.impact)}</span>
            </div>
            <div style="display:flex;gap:10px;font-size:11.5px;color:#334155;margin-bottom:5px;flex-wrap:wrap;">
              <span>기본공제 <strong>${esc(c.deduct)}</strong></span>
              <span>공정비율 <strong style="color:${col};">${esc(c.fair_ratio)}</strong></span>
            </div>
            <div class="rep-bar-track" style="background:rgba(15,23,42,0.08);margin-bottom:5px;">
              <div class="rep-bar-fill" style="width:${ratioNum}%;background:${col};"></div>
            </div>
            <div style="font-size:11.5px;color:#475569;line-height:1.45;">${esc(c.detail)}</div>
          </div>`;
        }).join("")}
      </div>
    </div>

    <!-- Tax Calendar Timeline -->
    <div class="rep-subcard">
      <div class="rep-subhead">
        <span>세제 충격 캘린더 · 매물 출회 &amp; 변곡점</span>
      </div>
      <div class="rep-timeline num">
        ${timeline.map((t) => {
          const dotCol = t.tone === "peak" ? "#E11D48" : t.tone === "turn" ? "#2563EB" : t.tone === "risk" ? "#D97706" : t.tone === "now" ? "#0F172A" : "#94A3B8";
          const bg = t.tone === "peak" ? "#FFF1F2" : t.tone === "turn" ? "#EFF6FF" : t.tone === "risk" ? "#FFFBEB" : "#FFFFFF";
          return `<div class="rep-tl-item" style="background:${bg};">
            <span class="rep-tl-dot" style="background:${dotCol};"></span>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong style="color:${dotCol};">${esc(t.ym)}</strong>
              <strong style="color:#0F172A;flex:1;">${esc(t.label)}</strong>
            </div>
            <div style="font-size:11.5px;color:#475569;margin-top:2px;">${esc(t.effect)}</div>
          </div>`;
        }).join("")}
      </div>
    </div>
  `;
}

// =========================================================================
// CH.3 — REGISTERED RENTAL LANDLORD (주임사) SUPPLY ANALYSIS (NEW)
// =========================================================================
function renderJuimsaSection(root, d) {
  const host = root.querySelector("#rep-juimsa-body");
  const rl = d.rental_landlord || d.macro?.rental_landlord || {};
  if (!host) return;

  const bars = rl.supply_bars || [];
  const maxVal = Math.max(...bars.map((b) => b.val), 40000);
  const split = rl.regional_split || [];
  const gn3 = rl.gangnam3_db_match || [];
  const channels = rl.channels || [];

  host.innerHTML = `
    <p class="rep-desc" style="color:#334155;font-weight:600;">${esc(rl.headline || "2026년 서울 아파트 2.28만 호 말소 · 강남3구 33% 집중")}</p>

    <div class="rep-trio-grid num" style="margin-bottom:10px;">
      <div class="rep-trio-card" style="background:#FFF1F2;border-color:#FECDD3;">
        <div class="rep-trio-lbl">2026 만기(말소)</div>
        <div class="rep-trio-val" style="color:#E11D48;">${(rl.seoul_exp_2026 ?? 22822).toLocaleString()}호</div>
        <div class="rep-trio-sub">서울 1년 입주급</div>
      </div>
      <div class="rep-trio-card" style="background:#FFFBEB;border-color:#FDE68A;">
        <div class="rep-trio-lbl">2027 추가 만기</div>
        <div class="rep-trio-val" style="color:#B45309;">${(rl.seoul_exp_2027 ?? 7800).toLocaleString()}호</div>
        <div class="rep-trio-sub">26~28 ${esc(rl.seoul_exp_cum_range || "4.5~6만호")}</div>
      </div>
      <div class="rep-trio-card" style="background:#EFF6FF;border-color:#BFDBFE;">
        <div class="rep-trio-lbl">중과배제 일몰</div>
        <div class="rep-trio-val" style="color:#1D4ED8;">27.12.31</div>
        <div class="rep-trio-sub">9~11월 막차 출회</div>
      </div>
    </div>

    <!-- Supply Scale Comparison Bar Chart -->
    <div class="rep-subcard" style="margin-bottom:10px;">
      <div class="rep-subhead">
        <span>서울 주임사 만기 물량 vs 2027 신축 입주 비교</span>
        <span style="color:#64748B;">단위: 호</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;" class="num">
        ${bars.map((b) => {
          const pct = Math.min(100, (b.val / maxVal) * 100);
          return `<div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px;">
              <strong style="color:#0F172A;">${esc(b.label)}</strong>
              <strong style="color:${b.color};">${b.val.toLocaleString()}호</strong>
            </div>
            <div class="rep-bar-track" style="height:10px;">
              <div class="rep-bar-fill" style="width:${pct.toFixed(1)}%;background:${b.color};"></div>
            </div>
            <div style="font-size:11px;color:#64748B;margin-top:2px;">${esc(b.note)}</div>
          </div>`;
        }).join("")}
      </div>
    </div>

    <!-- Regional Concentration + Live DB Proof (Gangnam 3) -->
    <div class="rep-subcard" style="margin-bottom:10px;">
      <div class="rep-subhead">
        <span>서울 등록임대 지역 집중도 (강남3구 ${rl.gangnam3_share_pct ?? 33}%)</span>
        <span style="color:#E11D48;font-weight:700;">송파 &gt; 강남 &gt; 서초</span>
      </div>
      <div class="rep-stack-bar num" style="margin-bottom:8px;">
        ${split.map((s) => `<div class="rep-stack-seg" style="width:${s.pct}%;background:${s.color};">${s.pct}%</div>`).join("")}
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;font-size:11.5px;color:#475569;margin-bottom:9px;">
        ${split.map((s) => `<div style="display:flex;align-items:center;gap:6px;">
          <span style="width:9px;height:9px;border-radius:3px;background:${s.color};flex-shrink:0;"></span>
          <strong style="color:#0F172A;">${esc(s.label)}</strong>
          <span>— ${esc(s.note)}</span>
        </div>`).join("")}
      </div>

      ${gn3.length ? `
        <div style="padding-top:8px;border-top:1px solid #E2E8F0;">
          <div style="font-size:11.5px;font-weight:800;color:#0F172A;margin-bottom:6px;">우리 DB 실측 검증: 강남3구 고점 하락률 &amp; 매물 적체</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;" class="num">
            ${gn3.map((g) => `
              <div style="padding:7px;border-radius:9px;background:#FFFFFF;border:1px solid #FECDD3;text-align:center;">
                <div style="font-size:12px;font-weight:800;color:#0F172A;">${esc(g.district)}</div>
                <div style="font-size:12.5px;font-weight:800;color:#E11D48;margin-top:2px;">59 ${g.peak59}%</div>
                <div style="font-size:11px;color:#2563EB;font-weight:700;">84 ${g.peak84 != null ? `${g.peak84}%` : "—"}</div>
                <div style="font-size:10.5px;color:#64748B;margin-top:2px;">매물 ${(g.sup59 + (g.sup84 || 0)).toLocaleString()}건</div>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}
    </div>

    <!-- 4 Transmission Mechanisms -->
    <div style="display:flex;flex-direction:column;gap:7px;">
      ${channels.map((ch) => `
        <div class="rep-force-item">
          <div style="font-size:12px;font-weight:800;color:#0F172A;margin-bottom:3px;">${esc(ch.title)}</div>
          <div style="font-size:11.5px;color:#475569;line-height:1.5;">${esc(ch.body)}</div>
        </div>
      `).join("")}
    </div>
  `;
}

// =========================================================================
// CH.4 — MACRO RADAR
// =========================================================================
function renderMacroSection(root, d) {
  const host = root.querySelector("#rep-macro-body");
  const mc = d.macro || {};
  if (!host) return;

  const cards = [
    ["한국 기준금리", `연 ${mc.bok_base_rate}%`, "7·8·11월 연내 3회 인상", "압박", "#E11D48", "#FFF1F2"],
    ["미국 FOMC", `${mc.fed_rate_low}~${mc.fed_rate_high}%`, "12월 +0.25%p · 역전 1.0%p", "압박", "#E11D48", "#FFF1F2"],
    ["실질 GDP 성장", `약 ${mc.gdp_growth_pct}%`, "AI·반도체 수출 호조 견인", "지지", "#059669", "#ECFDF5"],
    ["광의통화 (M2)", `~${Math.round(mc.m2_trillion_krw).toLocaleString()}조`, `전년비 +${mc.m2_yoy_pct}% 유동성`, "유동성", "#059669", "#ECFDF5"],
    ["물가 · 환율", `${mc.cpi_yoy_pct}% · ${Math.round(mc.usdkrw).toLocaleString()}원`, "목표 2.0% 상회 경계", "경계", "#B45309", "#FFFBEB"],
    ["가계신용 (3Q)", `${mc.household_credit_trillion}조`, `주택대출 ${mc.housing_loan_trillion}조 돌파`, "DSR규제", "#E11D48", "#FFF1F2"],
  ];

  const rates = [
    ["한은 기준금리", mc.bok_base_rate, mc.bok_base_rate, `${mc.bok_base_rate}%`, "#2563EB"],
    ["국고채 3년물", mc.ktb_3y, mc.ktb_3y, `${mc.ktb_3y}%`, "#3B82F6"],
    ["신규 COFIX", mc.cofix_new, mc.cofix_new, `${mc.cofix_new}%`, "#F59E0B"],
    ["미국 FOMC", mc.fed_rate_low, mc.fed_rate_high, `${mc.fed_rate_low}~${mc.fed_rate_high}%`, "#6366F1"],
    ["주담대 5년고정", mc.mortgage_fixed_low, mc.mortgage_fixed_high, `${mc.mortgage_fixed_low}~${mc.mortgage_fixed_high}%`, "#059669"],
    ["주담대 6M변동", mc.mortgage_var_low, mc.mortgage_var_high, `${mc.mortgage_var_low}~${mc.mortgage_var_high}%`, "#E11D48"],
  ];

  const forces = [
    ["세제 삼중 압박 (양도·공시가·27종부세)", true, 92, "6/1 기준일 절세 매물"],
    ["주임사 2.28만 호 말소 + 27말 일몰", true, 86, "강남3구 33% 집중"],
    ["금리 3연속 인상 · DSR 총량 규제", true, 84, "매수심리 42.3 직격"],
    [`2027 서울 입주절벽 (${Math.round(mc.seoul_supply_2027 / 1000)}천호) · 전세난`, false, 88, "전셋값 90주+ 상승"],
    [`M2 ${Math.round(mc.m2_trillion_krw).toLocaleString()}조 · GDP ${mc.gdp_growth_pct}%`, false, 68, "투매 급락 방어"],
  ];

  host.innerHTML = `
    <div class="rep-macro-grid num">
      ${cards.map(([t, v, sub, tag, col, bg]) => `
        <div class="rep-macro-card" style="background:${bg};border-color:${col}33;">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
            <span style="font-weight:700;color:#475569;">${esc(t)}</span>
            <span style="font-weight:800;color:${col};">${esc(tag)}</span>
          </div>
          <div style="font-size:15px;font-weight:800;color:#0F172A;margin-top:2px;">${esc(v)}</div>
          <div style="font-size:11.5px;color:#64748B;">${esc(sub)}</div>
        </div>
      `).join("")}
    </div>

    <div class="rep-subcard" style="margin-top:10px;">
      <div class="rep-subhead">
        <span>금리 구조 비교 · 변동 &gt; 고정 역전</span>
        <span style="color:#64748B;">연 %</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:7px;" class="num">
        ${rates.map(([lbl, lo, hi, txt, col]) => {
          const wLo = (lo / 7.0) * 100;
          const wHi = (hi / 7.0) * 100;
          const band = hi > lo + 0.1;
          return `<div class="rep-rate-row">
            <span class="truncate" style="font-weight:600;color:#334155;">${esc(lbl)}</span>
            <div class="rep-rate-track">
              ${band ? `<div style="position:absolute;left:${wLo.toFixed(1)}%;width:${Math.max(4, wHi - wLo).toFixed(1)}%;top:0;bottom:0;background:${col};opacity:0.28;"></div>` : ""}
              <div style="position:absolute;left:0;width:${wLo.toFixed(1)}%;top:0;bottom:0;background:${col};border-radius:999px;"></div>
            </div>
            <span style="text-align:right;font-weight:800;color:${col};">${esc(txt)}</span>
          </div>`;
        }).join("")}
      </div>
    </div>

    <div class="rep-subcard" style="margin-top:10px;">
      <div class="rep-subhead">
        <span>5대 거시·정책 힘겨루기 (단기 하방 vs 중기 바닥지지)</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:7px;">
        ${forces.map(([nm, down, sc, nt]) => {
          const col = down ? "#2563EB" : "#F97316";
          const bg = down ? "#DBEAFE" : "#FFEDD5";
          return `<div class="rep-force-item">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px;gap:6px;">
              <strong style="color:#0F172A;">${esc(nm)}</strong>
              <span style="font-weight:800;color:${col};flex-shrink:0;">${down ? "▼ 하방" : "▲ 지지"}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <div style="flex:1;height:8px;border-radius:999px;background:${bg};overflow:hidden;">
                <div style="width:${sc}%;height:100%;background:${col};border-radius:999px;"></div>
              </div>
              <span style="font-size:11.5px;color:#64748B;flex-shrink:0;">${esc(nt)}</span>
            </div>
          </div>`;
        }).join("")}
      </div>
    </div>
    <p style="margin:8px 0 0;font-size:11.5px;color:#94A3B8;line-height:1.45;">출처: ${esc(mc.sources)}</p>
  `;
}

// =========================================================================
// CH.5 — 8M INDEX & 13M SUPPLY/DEMAND PULSE
// =========================================================================
function renderIndexSection(root, d) {
  const host = root.querySelector("#rep-index-wrap");
  const pts = d.index_series || [];
  if (!host || pts.length < 2) {
    if (host) host.innerHTML = `<div class="empty-box">지수 이력을 불러오는 중입니다.</div>`;
    return;
  }
  const N = pts.length;
  const W = 376, H = 160, pL = 10, pR = 44, pT = 18, pB = 26;
  const vals = pts.flatMap((p) => [p.mean, p.med]);
  const mn = Math.min(...vals) - 0.35, mx = Math.max(...vals) + 0.35;
  const xS = (i) => pL + (i / (N - 1)) * (W - pL - pR);
  const yS = (v) => pT + ((mx - v) / Math.max(mx - mn, 0.5)) * (H - pT - pB);
  const mPath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${xS(i).toFixed(1)},${yS(p.mean).toFixed(1)}`).join(" ");
  const mdPath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${xS(i).toFixed(1)},${yS(p.med).toFixed(1)}`).join(" ");
  const area = `${mPath} L${xS(N - 1).toFixed(1)},${H - pB} L${xS(0).toFixed(1)},${H - pB} Z`;
  const peakI = Math.max(0, pts.findIndex((p) => p.is_peak));
  const yTicks = [mx - 0.2, (mx + mn) / 2, mn + 0.2];
  const xTicks = [0, Math.floor(N / 3), Math.floor((N * 2) / 3), N - 1];

  host.innerHTML = `
    <div class="rep-subcard">
      <div class="rep-subhead">
        <span>서울 59㎡ Top100 일별 최저호가</span>
        <span style="color:#E11D48;font-weight:700;">▼ 7·8·11월 금리인상</span>
      </div>
      <div id="rep-idx-ro" class="rep-readout num"></div>
      <svg id="svg-rep-idx" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;touch-action:none;cursor:crosshair;user-select:none;">
        <defs><linearGradient id="gRepIdx" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2563EB" stop-opacity="0.18"/><stop offset="100%" stop-color="#2563EB" stop-opacity="0.01"/></linearGradient></defs>
        ${yTicks.map((v) => `<line x1="${pL}" y1="${yS(v).toFixed(1)}" x2="${W - pR}" y2="${yS(v).toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="2 3"/>
          <text x="${W - 2}" y="${(yS(v) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="#94A3B8" class="num">${v.toFixed(1)}억</text>`).join("")}
        ${pts.map((p, i) => p.hike ? `<line x1="${xS(i).toFixed(1)}" y1="${pT}" x2="${xS(i).toFixed(1)}" y2="${H - pB}" stroke="#FDA4AF" stroke-dasharray="2 2"/>
          <text x="${xS(i).toFixed(1)}" y="${pT - 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#E11D48">${esc(p.hike)}</text>` : "").join("")}
        <path d="${area}" fill="url(#gRepIdx)"/>
        <path d="${mdPath}" fill="none" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>
        <path d="${mPath}" fill="none" stroke="#2563EB" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="${xS(peakI).toFixed(1)}" cy="${yS(pts[peakI].mean).toFixed(1)}" r="3.8" fill="#E11D48" stroke="#FFFFFF" stroke-width="1.4"/>
        <circle cx="${xS(N - 1).toFixed(1)}" cy="${yS(pts[N - 1].mean).toFixed(1)}" r="4.4" fill="#2563EB" stroke="#FFFFFF" stroke-width="1.6"/>
        <line x1="${pL}" y1="${H - pB}" x2="${W - pR}" y2="${H - pB}" stroke="#CBD5E1"/>
        ${xTicks.map((idx, pos) => `<text x="${xS(idx).toFixed(1)}" y="${H - 6}" text-anchor="${pos === 0 ? "start" : pos === xTicks.length - 1 ? "end" : "middle"}" font-size="12" fill="${idx === N - 1 ? "#0F172A" : "#64748B"}" font-weight="${idx === N - 1 ? 700 : 500}" class="num">${esc(pts[idx].d)}</text>`).join("")}
        <line id="ri-l" x1="0" y1="${pT}" x2="0" y2="${H - pB}" stroke="#0F172A" stroke-width="1.2" stroke-dasharray="3 2" opacity="0"/>
        <circle id="ri-d" cx="0" cy="0" r="4.8" fill="#2563EB" stroke="#FFFFFF" stroke-width="2" opacity="0"/>
      </svg>
    </div>
  `;

  const ro = host.querySelector("#rep-idx-ro");
  const setRO = (i) => {
    const p = pts[i];
    ro.innerHTML = `<strong>${esc(p.full)}${p.is_peak ? " (고점)" : ""}</strong>
      <div style="display:flex;gap:10px;"><span style="color:#2563EB;font-weight:800;">평균 ${p.mean.toFixed(2)}억</span><span style="color:#64748B;">중위 ${p.med.toFixed(2)}억</span><strong>지수 ${p.lvl}</strong></div>`;
  };
  setRO(N - 1);
  const svg = host.querySelector("#svg-rep-idx");
  const scL = host.querySelector("#ri-l"), scD = host.querySelector("#ri-d");
  const scrub = (cx) => {
    const rect = svg.getBoundingClientRect();
    const rx = ((cx - rect.left) / rect.width) * W;
    let best = 0, bd = 1e9;
    for (let i = 0; i < N; i++) { const dist = Math.abs(xS(i) - rx); if (dist < bd) { bd = dist; best = i; } }
    scL.setAttribute("x1", xS(best).toFixed(1)); scL.setAttribute("x2", xS(best).toFixed(1)); scL.setAttribute("opacity", "0.55");
    scD.setAttribute("cx", xS(best).toFixed(1)); scD.setAttribute("cy", yS(pts[best].mean).toFixed(1)); scD.setAttribute("opacity", "1");
    setRO(best);
  };
  svg.addEventListener("pointerdown", (e) => { svg.setPointerCapture(e.pointerId); scrub(e.clientX); });
  svg.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "mouse") scrub(e.clientX); });
}

function renderPulseSection(root, d) {
  const host = root.querySelector("#rep-pulse-wrap");
  const p = d.pulse?.[repState.pulseKey];
  if (!host || !p || !p.dates?.length) {
    if (host) host.innerHTML = `<div class="empty-box">수급 데이터 준비 중</div>`;
    return;
  }
  const N = p.dates.length;
  const W = 376, H = 190, pL = 10, pR = 46, topP = 12, botP = 98, topV = 114, botV = 162;
  const allP = [...p.offer, ...p.deal];
  const mn = Math.min(...allP) - 0.35, mx = Math.max(...allP) + 0.35;
  const xS = (i) => pL + (i / Math.max(N - 1, 1)) * (W - pL - pR);
  const yP = (v) => topP + ((mx - v) / Math.max(mx - mn, 0.5)) * (botP - topP);
  const oPts = p.offer.map((v, i) => [xS(i), yP(v)]);
  const dPts = p.deal.map((v, i) => [xS(i), yP(v)]);
  const oPath = oPts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(" ");
  const dPath = dPts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(" ");
  const poly = [...oPts.map((pt) => pt.map((v) => v.toFixed(1)).join(",")), ...[...dPts].reverse().map((pt) => pt.map((v) => v.toFixed(1)).join(","))].join(" ");
  const maxS = Math.max(...p.supply, 1), maxV = Math.max(...p.vol, 1);
  const slot = (W - pL - pR) / Math.max(N, 1);

  const bars = p.supply.map((sv, i) => {
    const cx = xS(i);
    const sH = Math.max(4, (sv / maxS) * (botV - topV));
    const vH = p.vol[i] > 0 ? Math.max(4, (p.vol[i] / maxV) * (botV - topV)) : 0;
    const bwS = Math.min(13, slot * 0.48), bwV = Math.min(7, slot * 0.26);
    return `<rect x="${(cx - bwS * 0.65).toFixed(1)}" y="${(botV - sH).toFixed(1)}" width="${bwS.toFixed(1)}" height="${sH.toFixed(1)}" rx="2" fill="#BFDBFE"/>
      ${vH ? `<rect x="${(cx + bwS * 0.1).toFixed(1)}" y="${(botV - vH).toFixed(1)}" width="${bwV.toFixed(1)}" height="${vH.toFixed(1)}" rx="1.5" fill="#F97316"/>` : ""}`;
  }).join("");
  const ticks = [0, Math.floor(N / 3), Math.floor((N * 2) / 3), N - 1];

  host.innerHTML = `
    <div class="rep-subcard">
      <div id="rep-pl-ro" class="rep-readout num"></div>
      <svg id="svg-rep-pl" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;touch-action:none;cursor:crosshair;user-select:none;">
        ${[mx - 0.2, (mx + mn) / 2, mn + 0.2].map((v) => `<line x1="${pL}" y1="${yP(v).toFixed(1)}" x2="${W - pR}" y2="${yP(v).toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="2 3"/>
          <text x="${W - 2}" y="${(yP(v) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="#94A3B8" class="num">${v.toFixed(1)}억</text>`).join("")}
        <polygon points="${poly}" fill="#2563EB" fill-opacity="0.09"/>
        <path d="${dPath}" fill="none" stroke="#F97316" stroke-width="1.8" stroke-dasharray="4 3"/>
        <path d="${oPath}" fill="none" stroke="#2563EB" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="${oPts[N - 1][0].toFixed(1)}" cy="${oPts[N - 1][1].toFixed(1)}" r="4.2" fill="#2563EB" stroke="#FFFFFF" stroke-width="1.6"/>
        <line x1="${pL}" y1="106" x2="${W - pR}" y2="106" stroke="#E2E8F0"/>
        <text x="${W - 2}" y="130" text-anchor="end" font-size="12" fill="#64748B">매물량</text>
        <text x="${W - 2}" y="154" text-anchor="end" font-size="12" fill="#EA580C">거래량</text>
        ${bars}
        <line x1="${pL}" y1="${botV}" x2="${W - pR}" y2="${botV}" stroke="#CBD5E1"/>
        ${ticks.map((idx, pos) => `<text x="${xS(idx).toFixed(1)}" y="${H - 6}" text-anchor="${pos === 0 ? "start" : pos === ticks.length - 1 ? "end" : "middle"}" font-size="12" fill="${idx === N - 1 ? "#0F172A" : "#64748B"}" font-weight="${idx === N - 1 ? 700 : 500}" class="num">${esc(p.dates[idx])}</text>`).join("")}
        <line id="rp-l" x1="0" y1="${topP}" x2="0" y2="${botV}" stroke="#0F172A" stroke-width="1.2" stroke-dasharray="3 2" opacity="0"/>
        <circle id="rp-d" cx="0" cy="0" r="4.6" fill="#2563EB" stroke="#FFFFFF" stroke-width="2" opacity="0"/>
      </svg>
    </div>
  `;

  const ro = host.querySelector("#rep-pl-ro");
  const setRO = (i) => {
    ro.innerHTML = `<strong>${esc(p.dates[i])}${i === N - 1 ? " (최신)" : ""}</strong>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <span style="color:#2563EB;font-weight:800;">호가 ${p.offer[i].toFixed(2)}억</span>
        <span style="color:#EA580C;font-weight:800;">실거래 ${p.deal[i].toFixed(2)}억</span>
        <span>매물 <strong>${p.supply[i].toLocaleString()}</strong></span>
        <span style="color:#EA580C;">거래 <strong>${p.vol[i]}</strong></span>
      </div>`;
  };
  setRO(N - 1);
  const svg = host.querySelector("#svg-rep-pl");
  const scL = host.querySelector("#rp-l"), scD = host.querySelector("#rp-d");
  const scrub = (cx) => {
    const rect = svg.getBoundingClientRect();
    const rx = ((cx - rect.left) / rect.width) * W;
    let best = 0, bd = 1e9;
    for (let i = 0; i < N; i++) { const dist = Math.abs(xS(i) - rx); if (dist < bd) { bd = dist; best = i; } }
    scL.setAttribute("x1", xS(best).toFixed(1)); scL.setAttribute("x2", xS(best).toFixed(1)); scL.setAttribute("opacity", "0.55");
    scD.setAttribute("cx", oPts[best][0].toFixed(1)); scD.setAttribute("cy", oPts[best][1].toFixed(1)); scD.setAttribute("opacity", "1");
    setRO(best);
  };
  svg.addEventListener("pointerdown", (e) => { svg.setPointerCapture(e.pointerId); scrub(e.clientX); });
  svg.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "mouse") scrub(e.clientX); });
}

// =========================================================================
// CH.6 — 4-MARKET COMPARISON & COHORTS
// =========================================================================
function render4MarketSection(root, d) {
  const host = root.querySelector("#rep-4mkt-wrap");
  const mkts = d.markets4 || [];
  if (!host) return;
  host.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px;" class="num">
    ${mkts.map((m) => {
      const pkW = Math.min(100, (Math.abs(m.peak) / 13) * 100);
      const jrTxt = m.jr != null ? `전세가율 ${m.jr}%${m.jr_yoy != null ? ` (${m.jr_yoy >= 0 ? "+" : ""}${m.jr_yoy}%p)` : ""}` : "";
      return `<div class="rep-subcard" style="padding:10px 12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:5px;">
          <strong style="color:#0F172A;">${esc(m.name)} <span style="color:#94A3B8;font-weight:600;">(${m.n}단지)</span></strong>
          <strong style="color:#0F172A;">평균 ${m.avg.toFixed(2)}억</strong>
        </div>
        <div class="rep-bar-line">
          <span style="color:#64748B;">고점 대비</span>
          <div class="rep-bar-track"><div class="rep-bar-fill" style="width:${pkW.toFixed(1)}%;background:${m.col};"></div></div>
          <strong style="color:${m.col};text-align:right;">▼${Math.abs(m.peak).toFixed(1)}%</strong>
        </div>
        <div class="rep-bar-line" style="margin-top:4px;">
          <span style="color:#64748B;">실거래↓</span>
          <div class="rep-bar-track" style="background:#FFF7ED;"><div class="rep-bar-fill" style="width:${m.below}%;background:#F97316;"></div></div>
          <strong style="color:#EA580C;text-align:right;">${m.below}%</strong>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;color:#64748B;margin-top:5px;">
          <span>${esc(jrTxt)}</span>
          <span style="color:#1D4ED8;font-weight:700;">1차적기 ${esc(m.best_ym)}</span>
        </div>
      </div>`;
    }).join("")}
  </div>`;
}

function renderCohortSection(root, d) {
  const host = root.querySelector("#rep-cohort-wrap");
  const list = d.cohorts?.[repState.cohortKey] || [];
  if (!host) return;
  host.innerHTML = `<div style="display:flex;flex-direction:column;gap:6px;" class="num">
    ${list.map((c, idx) => {
      const w = Math.min(100, (Math.abs(c.peak) / 14) * 100);
      const col = idx === 0 ? "#2563EB" : idx === 1 ? "#3B82F6" : "#64748B";
      return `<div class="rep-subcard" style="padding:9px 11px;">
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
          <strong style="color:#0F172A;">${esc(c.label)} <span style="color:#94A3B8;font-weight:600;">(${c.n}곳)</span></strong>
          <span style="font-weight:700;color:#334155;">평균 ${c.avg.toFixed(2)}억</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <div class="rep-bar-track" style="flex:1;"><div class="rep-bar-fill" style="width:${w.toFixed(1)}%;background:${col};"></div></div>
          <strong style="color:${col};min-width:64px;text-align:right;font-size:12px;">고점 ${c.peak.toFixed(1)}%</strong>
        </div>
      </div>`;
    }).join("")}
  </div>`;
}

// =========================================================================
// CH.7 — DISTRICT HEATMAP (WITH LIVE JEONSE RATIO)
// =========================================================================
function renderDistSection(root, d) {
  const host = root.querySelector("#rep-dist-wrap");
  const rows = d.districts?.[repState.distKey] || [];
  if (!host) return;
  if (!rows.length) {
    host.innerHTML = `<div class="empty-box">데이터 준비 중</div>`;
    return;
  }
  const maxAvg = Math.max(...rows.map((r) => r.avg), 1);
  host.innerHTML = `<div style="display:flex;flex-direction:column;gap:7px;margin-top:8px;" class="num">
    ${rows.map((r, i) => {
      const w = (r.avg / maxAvg) * 100;
      const pkCol = r.peak <= -10 ? "#1D4ED8" : r.peak <= -6 ? "#2563EB" : "#059669";
      const pkBg = r.peak <= -10 ? "#DBEAFE" : r.peak <= -6 ? "#EFF6FF" : "#ECFDF5";
      const dStr = r.supD > 0 ? `+${r.supD}` : `${r.supD}`;
      const dCol = r.supD < 0 ? "#059669" : r.supD > 20 ? "#E11D48" : "#64748B";
      return `<div class="rep-subcard" style="padding:9px 11px;">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:4px;">
          <div><span style="color:#94A3B8;font-weight:700;margin-right:5px;">${i + 1}</span><strong>${esc(r.d)}</strong> <span style="color:#94A3B8;font-size:11.5px;">${r.n}곳</span></div>
          <div style="display:flex;align-items:center;gap:6px;">
            <strong>${r.avg.toFixed(2)}억</strong>
            <span style="padding:1px 6px;border-radius:6px;background:${pkBg};color:${pkCol};font-size:11.5px;font-weight:800;">고점 ${r.peak.toFixed(1)}%</span>
          </div>
        </div>
        <div class="rep-bar-track" style="margin-bottom:4px;"><div class="rep-bar-fill" style="width:${w.toFixed(1)}%;background:${pkCol};"></div></div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;color:#64748B;">
          <span>실거래↓ <strong>${r.belowPct}%</strong>${r.jr != null ? ` · 전세가율 <strong>${r.jr}%</strong>` : ""}</span>
          <span>매물 <strong>${r.sup.toLocaleString()}건</strong> (<span style="color:${dCol};font-weight:700;">${dStr}</span>)</span>
        </div>
      </div>`;
    }).join("")}
  </div>`;
}

// =========================================================================
// CH.8 — DOUBLE-DISCOUNT QUADRANT SCATTER
// =========================================================================
function renderQuadSection(root, d) {
  const host = root.querySelector("#rep-quad-wrap");
  const pts = d.scatter?.[repState.quadBand] || [];
  if (!host || !pts.length) {
    if (host) host.innerHTML = `<div class="empty-box">데이터 준비 중</div>`;
    return;
  }
  const W = 372, H = 244, pL = 38, pR = 14, pT = 16, pB = 34;
  const xMin = -25, xMax = 0, yMin = -22, yMax = 8;
  const xS = (v) => pL + ((Math.max(xMin, Math.min(xMax, v)) - xMin) / (xMax - xMin)) * (W - pL - pR);
  const yS = (v) => pT + ((yMax - Math.max(yMin, Math.min(yMax, v))) / (yMax - yMin)) * (H - pT - pB);
  const zx1 = xS(-25), zx2 = xS(-10), zy1 = yS(-5), zy2 = yS(-22);

  host.innerHTML = `
    <div id="rep-quad-ro" class="rep-readout num" style="margin-bottom:6px;"></div>
    <div class="rep-subcard" style="padding:8px;">
      <svg id="svg-rep-quad" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;user-select:none;">
        <rect x="${zx1.toFixed(1)}" y="${zy1.toFixed(1)}" width="${(zx2 - zx1).toFixed(1)}" height="${(zy2 - zy1).toFixed(1)}" fill="#2563EB" fill-opacity="0.09" rx="6"/>
        <text x="${(zx1 + 6).toFixed(1)}" y="${(zy2 - 7).toFixed(1)}" font-size="12" font-weight="800" fill="#2563EB">이중 할인 급매존</text>
        ${[-20, -15, -10, -5].map((v) => `<line x1="${xS(v).toFixed(1)}" y1="${pT}" x2="${xS(v).toFixed(1)}" y2="${H - pB}" stroke="#E2E8F0" stroke-dasharray="2 3"/>
          <text x="${xS(v).toFixed(1)}" y="${H - 16}" text-anchor="middle" font-size="12" fill="#64748B" class="num">${v}%</text>`).join("")}
        ${[5, 0, -5, -10, -15, -20].map((v) => `<line x1="${pL}" y1="${yS(v).toFixed(1)}" x2="${W - pR}" y2="${yS(v).toFixed(1)}" stroke="${v === 0 ? "#94A3B8" : "#E2E8F0"}" stroke-dasharray="${v === 0 ? "" : "2 3"}"/>
          <text x="${pL - 5}" y="${(yS(v) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="${v === 0 ? "#334155" : "#64748B"}" class="num">${v}%</text>`).join("")}
        <text x="${((pL + W - pR) / 2).toFixed(1)}" y="${H - 2}" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">← 13개월 고점 대비 하락률</text>
        ${pts.map((pt, i) => {
          const cx = xS(pt.pk), cy = yS(pt.gp);
          const col = pt.reg === "seoul" ? "#2563EB" : "#059669";
          const showLbl = (pt.pk <= -16 && pt.gp <= -11) || i === 0 || pt.name === "래미안원베일리" || pt.name === "래미안슈르";
          return `<g data-qdot="${i}" style="cursor:pointer;">
            <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5.5" fill="${col}" fill-opacity="0.82" stroke="#FFFFFF" stroke-width="1.4"/>
            ${showLbl ? `<text x="${(cx + 7).toFixed(1)}" y="${(cy + 4).toFixed(1)}" font-size="12" font-weight="700" fill="#1E293B">${esc(pt.name.slice(0, 5))}</text>` : ""}
          </g>`;
        }).join("")}
      </svg>
      <div class="rep-legend-row" style="justify-content:space-between;">
        <div style="display:flex;gap:10px;">
          <span><i style="background:#2563EB;"></i>서울</span>
          <span><i style="background:#059669;"></i>경기</span>
        </div>
        <span>점 탭 → 상세</span>
      </div>
    </div>
  `;

  const ro = host.querySelector("#rep-quad-ro");
  const showPt = (pt) => {
    ro.innerHTML = `<div style="display:flex;justify-content:space-between;width:100%;align-items:center;gap:6px;flex-wrap:wrap;">
      <strong>${esc(pt.name)} <span style="color:#64748B;font-weight:600;">${esc(pt.d)} · ${esc(pt.fl)}</span></strong>
      <strong style="color:#2563EB;">${fmtEok(pt.p)}</strong>
    </div>
    <div style="width:100%;color:#475569;">고점 대비 <strong style="color:#2563EB;">${pt.pk}%</strong> · 실거래 대비 <strong style="color:${pt.gp < 0 ? "#2563EB" : "#E11D48"};">${pt.gp > 0 ? "+" : ""}${pt.gp}%</strong></div>`;
  };
  showPt(pts[0]);
  host.querySelectorAll("[data-qdot]").forEach((el) => {
    el.addEventListener("click", () => showPt(pts[Number(el.dataset.qdot)]));
  });
}

// =========================================================================
// CH.9 — TOP BARGAINS & SEOCHO 4 TRACKER
// =========================================================================
function renderBargainSection(root, d) {
  const host = root.querySelector("#rep-bg-wrap");
  const list = d.bargains?.[repState.bargainKey] || [];
  if (!host) return;
  if (!list.length) {
    host.innerHTML = `<div class="empty-box">조건에 맞는 급매 데이터 준비 중</div>`;
    return;
  }
  host.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;" class="num">
    ${list.map((b, i) => `
      <div class="rep-subcard" style="padding:10px 12px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
          <div style="min-width:0;">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span style="padding:1px 6px;border-radius:6px;background:#2563EB;color:#FFFFFF;font-size:11px;font-weight:800;">#${i + 1}</span>
              <strong style="color:#0F172A;font-size:13.5px;">${esc(b.name)}</strong>
              <span class="badge badge-floor-high">${esc(b.fl)}</span>
            </div>
            <div style="font-size:11.5px;color:#64748B;margin-top:2px;">${esc(b.d)}${b.yr ? ` · ${b.yr}년` : ""} · ${b.hh.toLocaleString()}세대 · 매물 ${b.sup}건</div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <div style="font-size:15px;font-weight:800;color:#2563EB;">${fmtEok(b.p)}</div>
            <div style="font-size:11.5px;color:#64748B;">실거래 ${fmtEok(b.deal)}</div>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-top:7px;padding-top:7px;border-top:1px solid #E2E8F0;font-size:11.5px;">
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <span class="peak-badge-down">실거래 ${b.gap}%</span>
            <span style="padding:1px 6px;border-radius:6px;background:#E2E8F0;color:#334155;font-weight:700;">고점(${fmtEok(b.peakP)}) ${b.peak}%</span>
          </div>
          <div style="display:flex;gap:8px;">
            <a href="https://m.richgo.ai/realty/danji/${esc(b.rid)}" target="_blank" rel="noopener noreferrer" style="font-weight:700;color:#475569;">리치고↗</a>
            <a href="https://fin.land.naver.com/complexes/${esc(b.cno)}" target="_blank" rel="noopener noreferrer" style="font-weight:800;color:#2563EB;">네이버↗</a>
          </div>
        </div>
      </div>
    `).join("")}
  </div>`;
}

function renderSeocho4Section(root, d) {
  const host = root.querySelector("#rep-seocho4-wrap");
  const list = d.seocho4 || [];
  if (!host || !list.length) return;
  const cell = (lbl, o) => {
    if (!o) return `<div class="rep-s4-cell"><div style="color:#94A3B8;font-size:11.5px;">${lbl} 없음</div></div>`;
    return `<div class="rep-s4-cell">
      <div style="display:flex;justify-content:space-between;font-size:11.5px;">
        <span style="font-weight:700;color:#64748B;">${lbl}</span>
        <span style="font-weight:700;color:${o.ft === "저층" ? "#B45309" : "#059669"};">${esc(o.fl)}</span>
      </div>
      <div style="font-size:13.5px;font-weight:800;color:#0F172A;margin-top:2px;">${fmtEok(o.p)} <span style="font-size:11px;color:#94A3B8;font-weight:600;">(${o.sup}건)</span></div>
      <div style="font-size:11.5px;margin-top:1px;">
        <span style="color:#2563EB;font-weight:700;">고점 ${o.peak}%</span> ·
        <span style="color:${o.gap != null && o.gap < 0 ? "#2563EB" : "#E11D48"};font-weight:700;">실거래 ${o.gap != null ? `${o.gap > 0 ? "+" : ""}${o.gap}%` : "—"}</span>
      </div>
    </div>`;
  };

  host.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="font-size:13.5px;color:#0F172A;">서초 관심 신축 4인방 (59·84㎡)</strong>
      <span class="badge badge-pool">주간 트래킹</span>
    </div>
    <div style="display:flex;flex-direction:column;gap:8px;" class="num">
      ${list.map((s) => `
        <div class="rep-subcard" style="padding:10px 11px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <div><strong style="color:#0F172A;">${esc(s.name)}</strong> <span style="font-size:11.5px;color:#64748B;">${esc(s.dong)} · ${s.yr}년 · ${s.hh.toLocaleString()}세대</span></div>
            <a href="https://fin.land.naver.com/complexes/${esc(s.cno)}" target="_blank" rel="noopener noreferrer" style="font-size:11.5px;font-weight:800;color:#2563EB;">네이버↗</a>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
            ${cell("59㎡", s.a59)}
            ${cell("84㎡", s.a84)}
          </div>
        </div>
      `).join("")}
    </div>
  `;
}
