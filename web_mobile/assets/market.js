// 지수 탭: 지금이 사기 좋은 때인지를 지표마다 위험 · 중립 · 추천으로 나눠 보여준다.
// 막대는 모두 같은 뜻이다. 왼쪽 끝이 사는 사람에게 가장 불리하고, 오른쪽 끝이 가장 유리하다.
// 계산은 서버(/api/market)가 하고, 지표의 이름과 설명은 signals.js 에 있다.

import { addMonths, drawChart, monthMarks } from "./chart.js?v=20261223c";
import { gapText } from "./gap.js?v=20261222c";
import { ADVICE, GROUPS, PROOF, SIGNALS, ZONES } from "./signals.js?v=20261223c";

const FRESH = 10 * 60 * 1000, RETRY = 30 * 1000;
const INK = { good: "#0F766E", fair: "#475569", bad: "#B42318" };
const TINT = { good: "#D3EEEA", fair: "#EEF2F7", bad: "#FBDCD7" };
const FEW = 12; // 기록이 이보다 적은 달이면 평균을 내지 않는다

const answers = new Map(); // "seoul/59" → { at, text, data }. 못 받았으면 data 가 없다
const asking = new Set();
const view = { key: null, data: null, open: new Set(), span: "2020~" }; // 고른 범위, 지금 그려 둔 자료, 펼쳐 둔 지표, 차트의 기간
const SPANS = { "2020~": "2020~", all: "전체" };
const charts = new Map(); // 상자 → 그리는 함수. 폭이 바뀌면 다시 그린다
let shown = null, width = 0;

// ---- 자료 ----
async function ask(key, { region, area }) {
  if (asking.has(key)) return;
  asking.add(key);
  const before = answers.get(key);
  try {
    const r = await fetch(`/api/market?${new URLSearchParams({ region, area })}`, { headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const text = await r.text(); // 달라진 것이 없으면 앞의 자료를 그대로 둬서 다시 그리지 않는다
    answers.set(key, { at: Date.now(), text, data: before?.text === text ? before.data : JSON.parse(text) });
  } catch {
    answers.set(key, { ...before, at: Date.now() - FRESH + RETRY }); // 조금 뒤에 다시 묻는다
  }
  asking.delete(key);
  if (view.key === key && shown.root.clientWidth) renderMarket(shown.root, shown.ctx);
}

/**
 * ctx: { region, area, scope(범위 이름), listings(호가가 있는 단지) | null, daily(일별 지수) | null, shortDistrict, eok, esc }
 * 화면은 자주 다시 그리라고 하지만, 새 자료가 왔을 때만 그린다. 보던 자리와 읽던 값을 지키기 위해서다.
 */
export function renderMarket(root, ctx) {
  const key = `${ctx.region}/${ctx.area}`, answer = answers.get(key);
  if (!shown) {
    root.addEventListener("click", onClick);
    new ResizeObserver(redraw).observe(root);
  }
  shown = { root, ctx };
  if (!answer || Date.now() - answer.at > FRESH) ask(key, ctx);
  view.key = key;

  const data = answer?.data, failed = !data && !asking.has(key);
  root.classList.toggle("mk-stale", !data && !failed && view.data != null); // 새 자료가 올 때까지 앞의 그림을 흐리게 둔다
  if (data) {
    if (data === view.data) drawDaily(root, data, ctx);
    else drawAll(root, data, ctx);
  } else if (failed || !view.data) {
    view.data = null;
    root.innerHTML = `<div class="card-soft empty-box mk-wait">${failed
      ? `지표를 불러오지 못했습니다.<button class="sort-pill active" data-mk-retry>다시 시도</button>`
      : "매수 지표를 계산하는 중입니다..."}</div>`;
  }
}

function plot(box, draw) {
  charts.set(box, draw);
  draw();
}

function redraw() {
  const now = shown.root.clientWidth;
  if (!now || now === width) return;
  width = now;
  drawCharts();
}

function drawCharts() {
  for (const [box, draw] of charts) if (box.isConnected) draw(); else charts.delete(box);
}

// ---- 작은 조각 ----
/** "30%" 와 뒤따르는 말이 다른 줄로 갈라지지 않게 붙인다 */
const glue = (html) => html.replace(/%(?=[가-힣])/g, "%\u2060");

const chip = (zone, text = ZONES[zone] ?? "자료 부족") => `<em class="mk-zone ${zone ?? "none"}">${text}</em>`;

/** 세 구간 막대와 지금 자리 */
const scale = (position, zone, kind = "") => `<span class="mk-scale ${kind} ${zone ?? "none"}"><i></i><i></i><i></i>${position == null ? "" : `<u style="left:${position}%"></u>`}</span>`;

/** 오른 것은 빨강, 내린 것은 파랑. 0%로 보이면 색을 칠하지 않는다 */
function moved(change, digits) {
  const text = gapText(change, digits);
  return `<span class="${{ "▼": "gap-down", "▲": "gap-up" }[text[0]] ?? ""}">${text}</span>`;
}

const monthText = (ym) => `${ym.slice(0, 4)}년 ${Number(ym.slice(5))}월`;
const periodText = (ym, quarterly) => (quarterly ? `${ym.slice(0, 4)}년 ${Math.ceil(Number(ym.slice(5)) / 3)}분기` : monthText(ym));

/** 고른 기간의 값만 남긴다. 줄(rows)들은 모두 from 달부터 달마다 하나씩이다 */
function inSpan(from, ...rows) {
  const before = (2020 - Number(from.slice(0, 4))) * 12 + 1 - Number(from.slice(5, 7)), skip = view.span === "all" ? 0 : Math.max(0, before);
  return [addMonths(from, skip), ...rows.map((row) => row.slice(skip))];
}

/** 2020년 전의 기록이 있는 차트에만 기간 단추를 단다. 하나를 바꾸면 모든 차트가 바뀐다 */
const spanHTML = (from) => (from >= "2020" ? "" : `<div class="seg-group mk-span" role="group" aria-label="차트 기간">${Object.entries(SPANS).map(([id, label]) =>
  `<button data-mk-span="${id}" class="seg-btn ${id === view.span ? "active" : ""}" aria-pressed="${id === view.span}">${label}</button>`).join("")}</div>`);

const extremes = (values) => { const known = values.filter((v) => v != null); return [Math.min(...known), Math.max(...known)]; };

// ---- 1. 종합 판정 ----
function gaugeHTML({ score, zone, limits }) {
  const R = 80, CX = 100, CY = 98;
  const at = (value, r) => { const a = Math.PI * (1 - value / 100); return [CX + r * Math.cos(a), CY - r * Math.sin(a)]; };
  const xy = (value, r) => at(value, r).map((v) => v.toFixed(1)).join(",");
  const parts = [["bad", 0, limits[0]], ["fair", limits[0], limits[1]], ["good", limits[1], 100]];
  return `<svg viewBox="0 0 200 118" class="mk-gauge" role="img" aria-label="100점 만점에 ${score}점, ${ZONES[zone]}">
    ${parts.map(([name, from, to]) => {
      const [x, y] = at((from + to) / 2, R - 4), turn = ((from + to) / 2) * 1.8 - 90;
      return `<path d="M${xy(from + (from ? 0.7 : 0), R)}A${R},${R} 0 0 1 ${xy(to - (to < 100 ? 0.7 : 0), R)}" class="mk-arc ${name} ${name === zone ? "on" : ""}" />
        <text transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn})" text-anchor="middle" class="mk-arc-name ${name} ${name === zone ? "on" : ""}">${ZONES[name]}</text>`;
    }).join("")}
    <path d="M${xy(score, R - 14)}L${xy(score - 3.6, R - 27)}L${xy(score + 3.6, R - 27)}Z" fill="#0F172A" stroke="#0F172A" stroke-width="2" stroke-linejoin="round" />
    <text x="${CX}" y="${CY - 4}" text-anchor="middle" class="mk-score num">${score}</text>
    <text x="${CX}" y="${CY + 14}" text-anchor="middle" class="mk-score-note">100점 만점</text>
  </svg>`;
}

/** 어느 한쪽 구간에서 가장 뚜렷한 지표들. 한 묶음에 몰리지 않게 묶음마다 하나씩 먼저 고른다. */
function clearest(indicators, zone, most = 4) {
  const found = indicators.filter((x) => x.zone === zone && !x.old).sort((a, b) => Math.abs(b.position - 50) - Math.abs(a.position - 50));
  const first = found.filter((x, i) => found.findIndex((o) => o.group === x.group) === i);
  return [...first, ...found.filter((x) => !first.includes(x))].slice(0, most);
}

function heroHTML(d, { scope, esc }) {
  const { zone, score } = d, before = (months) => d.past.scores[d.past.scores.length - 1 - months];
  const past = [["한 달 전", before(1)], ["1년 전", before(12)]].filter(([, v]) => v != null).map(([when, v]) => `<span>${when} ${v}점</span>`);
  const much = d.groups.find((g) => g.id === "stock")?.zone === "good";
  const fresh = d.indicators.filter((x) => !x.old), number = (z) => fresh.filter((x) => x.zone === z).length;
  const group = (g) => `<button class="mk-group" data-mk-group="${g.id}"><b>${GROUPS[g.id].name}</b>${scale(g.score, g.zone, "wide")}${chip(g.zone)}</button>`;
  const side = (z, title) => {
    const found = clearest(d.indicators, z);
    return `<div><h4 class="mk-ink-${z}">${title}</h4>${found.length ? `<ul>${found.map((x) => `<li><button data-mk-jump="${x.id}">${SIGNALS[x.id][z](x)}</button></li>`).join("")}</ul>` : `<p>뚜렷한 것이 없습니다</p>`}</div>`;
  };
  return `<section class="card-soft mk-card">
    <div class="mk-head"><h2 class="section-title">${esc(scope)} 매수 타이밍</h2><p class="num">${Number(d.as_of.slice(5, 7))}월 ${Number(d.as_of.slice(8))}일 기준</p></div>
    ${zone ? `<div class="mk-top">
      ${gaugeHTML(d)}
      <div>
        <p>지금은</p>
        <strong class="mk-ink-${zone}">${ZONES[zone]} 구간</strong>
        <p>${ADVICE[zone].title}</p>
        <p class="mk-before num">${past.join(" · ")}</p>
      </div>
    </div>
    <p class="mk-advice ${zone}">${ADVICE[zone][much ? "much" : "little"]}</p>` : `<p class="mk-advice fair">자료가 모자라 종합 판정은 내지 않습니다. 아래 지표만 참고하세요.</p>`}
    <div class="mk-groups">
      ${d.groups.filter((g) => g.core).map(group).join("")}
      <p>점수는 위 셋의 평균입니다. 아래 둘은 참고만 합니다.</p>
      ${d.groups.filter((g) => !g.core).map(group).join("")}
    </div>
    <h3 class="mk-sub">지표 ${fresh.length}개를 하나씩 보면</h3>
    <div class="mk-tally num">${["bad", "fair", "good"].filter(number).map((z) => `<span class="${z}" style="flex-grow:${number(z)}">${ZONES[z]} ${number(z)}</span>`).join("")}</div>
    <div class="mk-sides">${side("bad", "불리한 점")}${side("good", "유리한 점")}</div>
  </section>`;
}

// ---- 2. 지난 판정과 실제 집값 ----
const YEARS_LATER = ["1년 뒤", "2년 뒤", "3년 뒤"];

function pastHTML(d) {
  const { good, fair, bad } = d.record, cell = (a) => (a.n < FEW ? "<td>—</td>" : `<td>${gapText(a.mean)}<small>${a.up}% 오름</small></td>`);
  const enough = (r) => r.after[1].n >= FEW, lost = (r) => 100 - r.after[1].up;
  const lesson = enough(bad) && enough(good)
    ? `위험 구간에서 산 달의 <b>${lost(bad)}%</b>는 2년 뒤 집값이 산 때보다 낮았습니다. 추천 구간에서는 ${lost(good) ? `<b>${lost(good)}%</b>였습니다.` : "그런 달이 없었습니다."}`
    : "";
  const alike = enough(good) && enough(fair) && Math.abs(good.after[1].mean - fair.after[1].mean) < 5 ? " 추천과 중립은 결과가 비슷했으니, 위험 구간을 피하는 데 쓰세요." : "";
  return `<section class="card-soft mk-card">
    <div class="mk-head"><h3 class="section-title">그때 샀다면 어떻게 됐을까</h3></div>
    <p class="mk-lead">바탕색은 그 달의 판정, 선은 그 달의 평균 집값입니다. 그때 이미 나와 있던 자료만 써서 매겼습니다.</p>
    ${spanHTML(d.past.from)}
    <div class="mk-chart" data-mk-past></div>
    <table class="mk-table num">
      <thead><tr><th>산 때의 판정</th>${YEARS_LATER.map((t) => `<th>${t}</th>`).join("")}</tr></thead>
      <tbody>${[["good", good], ["fair", fair], ["bad", bad]].map(([z, r]) => `<tr><th>${chip(z)}<small>${r.n}개월</small></th>${r.after.map(cell).join("")}</tr>`).join("")}</tbody>
    </table>
    <p class="mk-note">${lesson}${alike} 2011년 뒤로 집값이 크게 오른 때라 평균은 모두 높습니다. 구간끼리의 차이만 보세요.</p>
  </section>`;
}

/** 5억, 10억, 20억처럼 두 배씩 커지는 눈금 */
function doublings(low, high) {
  const out = [];
  for (let v = 12500; v <= high; v *= 2) if (v >= low) out.push({ value: v, text: `${v / 10000}억` });
  return out;
}

function drawPast(box, d, { eok }) {
  const [from, scores, prices] = inSpan(d.past.from, d.past.scores, d.past.prices), [low, high] = extremes(prices), [worst, best] = d.limits;
  const zoneOf = (score) => (score < worst ? "bad" : score > best ? "good" : "fair");
  const runs = [];
  scores.forEach((s, i) => {
    const zone = zoneOf(s), run = runs[runs.length - 1];
    if (run?.zone === zone) run.to = i;
    else runs.push({ zone, from: i, to: i });
  });
  drawChart(box, {
    values: prices, height: 214, log: true, low: low * 0.9, high: high * 1.12, label: "지난 판정과 평균 집값",
    marks: monthMarks(from, prices.length), levels: [...doublings(low, high * 1.05), ...[low, high].map((value) => ({ value, text: `${(value / 10000).toFixed(1)}억` }))], tag: { text: `${(prices.filter(Boolean).pop() / 10000).toFixed(1)}억`, color: "#1E293B" },
    back: ({ x, right, bottom }) => runs.map((r) => {
      const half = (x(1) - x(0)) / 2, start = r.from ? x(r.from) - half : 0, end = r.to === scores.length - 1 ? right : x(r.to) + half;
      return `<rect x="${start.toFixed(1)}" y="0" width="${(end - start).toFixed(1)}" height="${bottom}" fill="${TINT[r.zone]}" />
        ${end - start > 30 ? `<text x="${((start + end) / 2).toFixed(1)}" y="14" text-anchor="middle" class="chart-zone" fill="${INK[r.zone]}">${ZONES[r.zone]}</text>` : ""}`;
    }).join(""),
    read: (i) => {
      if (i == null) return { title: `${monthText(from)}부터`, text: "그림에 손을 대면 그때를 읽어 줍니다" };
      const later = prices[i + 24] && ` · 2년 뒤 ${gapText((prices[i + 24] / prices[i] - 1) * 100, 0)}`;
      return { title: monthText(addMonths(from, i)), text: `${chip(zoneOf(scores[i]), `${ZONES[zoneOf(scores[i])]} ${scores[i]}`)} ${eok(prices[i])}${later || ""}` };
    },
  });
}

// ---- 3. 지표 ----
function rowHTML(x) {
  const s = SIGNALS[x.id], open = view.open.has(x.id);
  return `<div class="mk-item" id="mk-${x.id}">
    <button class="mk-row" data-mk="${x.id}" aria-expanded="${open}">
      <span class="mk-name"><b>${s.name}</b><small>${s.sub}</small></span>
      <span class="mk-read"><b class="num">${s.headline?.(x) ?? s.show(x.value)}</b>${x.old ? chip(null, "옛 자료") : chip(x.zone)}${scale(x.position, x.old ? null : x.zone)}</span>
    </button>
    <div class="mk-more"></div>
  </div>`;
}

function groupHTML(g, d) {
  const mine = d.indicators.filter((x) => x.group === g.id), core = mine.filter((x) => x.core), others = mine.filter((x) => !x.core);
  if (!mine.length) return "";
  return `<section class="card-soft mk-card mk-signals" id="mk-group-${g.id}">
    <div class="mk-head"><h3 class="section-title">${GROUPS[g.id].name}</h3><p>${GROUPS[g.id].ask}</p>${chip(g.zone)}</div>
    ${core.map(rowHTML).join("")}
    ${core.length && others.length ? `<p class="mk-split">참고 · 점수에는 넣지 않습니다</p>` : ""}
    ${others.map(rowHTML).join("")}
  </section>`;
}

/** 이 지표가 가리키는 곳 */
function placeOf(where, d, scope) {
  if (where === "country") return "전국";
  if (where === "region") return d.region === "gyeonggi" ? "경기" : "서울";
  if (where === "outlook") return d.region === "gyeonggi" ? "전국" : "서울";
  return `${scope} ${d.complexes}단지`;
}

function ruleText(x) {
  const s = SIGNALS[x.id], [bad, good] = x.limits;
  if (s.rule) return `기준: ${s.rule}.`;
  const [worse, better] = x.good === "high" ? ["아래", "위"] : ["위", "아래"];
  return `기준: ${s.show(bad)} ${worse}면 위험, ${s.show(good)} ${better}면 추천 (지난 기록의 양쪽 끝 30%씩).`;
}

function detailHTML(x, d, { scope, esc }) {
  const s = SIGNALS[x.id], place = placeOf(s.where, d, scope), more = s.more?.(x.more, { place }, x);
  const zones = Object.keys(ZONES).map((z) => [z, x.record[z].after[1]]), known = zones.some(([, a]) => a.n >= FEW);
  const standing = s.rule ? "" : x.position < 50 ? `지난 기록의 ${100 - x.position}%보다 불리한 값입니다. ` : `지난 기록의 ${x.position}%보다 유리한 값입니다. `;
  return `
    <p>${s.why(x, { area: d.area })}${more ? ` ${more}` : ""}</p>
    ${spanHTML(x.from)}
    <div class="mk-chart"></div>
    <p><b>${standing}</b>${ruleText(x)}</p>
    ${known ? `<h4>이 구간일 때 샀다면 2년 뒤 집값은</h4>
      <div class="mk-after num">${zones.map(([z, a]) => `<div>${chip(z)}${a.n < FEW ? "<b>—</b><small>기록 적음</small>" : `<b>${gapText(a.mean)}</b><small>${a.n}개월 중 ${a.up}% 오름</small>`}</div>`).join("")}</div>` : ""}
    <p>${PROOF[x.proof]}</p>
    <p class="mk-source num">${esc(place)} · ${periodText(x.date, s.quarterly)} 값${x.old ? " (그 뒤 발표를 아직 받지 못했습니다)" : ""} · ${s.source}</p>`;
}

function drawSignal(box, x) {
  const s = SIGNALS[x.id], tick = s.tick ?? s.show, [bad, good] = x.limits, [from, values] = inSpan(x.from, x.values), [lowest, highest] = extremes(values);
  const low = Math.min(lowest, bad, good), high = Math.max(highest, bad, good), room = (high - low) * 0.08 || 1;
  const up = x.good === "high" ? 1 : -1, beyond = (v, limit, side) => (s.rule ? (v - limit) * side > 0 : (v - limit) * side >= 0);
  const zoneOf = (v) => (beyond(v, bad, -up) ? "bad" : beyond(v, good, up) ? "good" : "fair");
  drawChart(box, {
    values, height: 178, low: low - room, high: high + room, label: `${s.name} 기록`,
    marks: monthMarks(from, values.length), tag: { text: tick(x.value), color: INK[x.zone] },
    levels: [good, bad, highest, lowest].map((value) => ({ value, text: tick(value) })),
    back: ({ y, right, bottom, free }) => {
      const [upper, lower] = [Math.max(bad, good), Math.min(bad, good)].map((v) => Math.min(bottom, Math.max(0, y(v))));
      const spots = Array.from({ length: 12 }, (_, i) => 6 + (i * (right - 40)) / 11);
      const band = (from, to, zone) => {
        const px = to - from > 17 ? spots.find((at) => free(at, from + 14)) : null; // 선이 지나가지 않는 자리에 이름을 쓴다
        return to - from < 1 ? "" : `<rect x="0" y="${from.toFixed(1)}" width="${right}" height="${(to - from).toFixed(1)}" fill="${TINT[zone]}" />
          ${px == null ? "" : `<text x="${px.toFixed(1)}" y="${(from + 14).toFixed(1)}" class="chart-zone" fill="${INK[zone]}">${ZONES[zone]}</text>`}`;
      };
      return band(0, upper, good > bad ? "good" : "bad") + band(upper, lower, "fair") + band(lower, bottom, good > bad ? "bad" : "good");
    },
    read: (i) => (i == null
      ? { title: `${periodText(from, s.quarterly)}부터`, text: `최저 ${s.show(lowest)} · 최고 ${s.show(highest)}` }
      : { title: periodText(addMonths(from, i), s.quarterly), text: `${chip(zoneOf(values[i]))} ${s.show(values[i])}` }),
  });
}

function setOpen(id, open) {
  view.open[open ? "add" : "delete"](id);
  const x = view.data.indicators.find((o) => o.id === id);
  if (!x) return; // 이 범위에는 기록이 없다
  const item = shown.root.querySelector(`#mk-${id}`), box = item.querySelector(".mk-more");
  item.querySelector(".mk-row").setAttribute("aria-expanded", open);
  box.innerHTML = open ? glue(detailHTML(x, view.data, shown.ctx)) : "";
  if (open) plot(box.querySelector(".mk-chart"), () => drawSignal(box.querySelector(".mk-chart"), x));
}

// ---- 4. 지역별 신호 ----
function districtsHTML(d, { listings, shortDistrict, eok, esc }) {
  const asks = new Map();
  for (const l of listings ?? []) asks.set(l.district, [...(asks.get(l.district) ?? []), l.price]);
  const lowest = (name) => (asks.has(name) ? eok(Math.round(mean(asks.get(name)) / 1000) * 1000) : listings ? "매물 없음" : "…");
  const mean = (prices) => prices.reduce((sum, p) => sum + p, 0) / prices.length;
  const pct = (v) => (v == null ? "—" : `${Math.round(v)}%`);
  return `<div class="mk-head"><h3 class="section-title">지역별 신호</h3><p>점수가 높을수록 사기 유리</p></div>
    <table class="mk-table mk-districts num">
      <thead><tr><th>지역<small>평균 최저호가</small></th><th>판정</th><th>전세가율</th><th>코로나<br>고점 대비</th><th>3개월<br>시세</th><th>실거래보다<br>싼 단지</th></tr></thead>
      <tbody>${d.districts.map((g) => `<tr>
        <th>${esc(shortDistrict(g.name))}<small>${lowest(g.name)}</small></th>
        <td>${g.zone ? chip(g.zone, `${ZONES[g.zone]} ${g.score}`) : chip(null)}</td>
        <td>${pct(g.jeonse_ratio)}</td>
        <td>${moved(g.from_covid, 0)}</td>
        <td>${moved(g.price_move)}</td>
        <td>${pct(g.below_deals)}</td></tr>`).join("")}</tbody>
    </table>
    ${d.districts.some((g) => !g.zone) ? `<p class="mk-note">단지가 셋보다 적거나 기록이 짧은 곳은 판정하지 않습니다.</p>` : ""}`;
}

// ---- 5. 일별 지수 ----
function dailyHTML(points, eok) {
  const last = points[points.length - 1], week = points.find((p) => p.date >= new Date(Date.parse(last.date) - 7 * 86400000).toISOString().slice(0, 10));
  const move = (last.mean / week.mean - 1) * 100;
  return `<div class="mk-head"><h3 class="section-title">최저호가 지수</h3><p>서울 59㎡ TOP100, 매일</p></div>
    <p class="mk-lead num">평균 <b>${eok(last.mean)}</b> ${moved(move)} (7일) · 중간값 ${eok(last.median)}</p>
    <div class="mk-chart"></div>
    <div class="mk-legend"><span><i></i>평균</span><span><i class="soft"></i>중간값</span></div>`;
}

function plotDaily(box, points, eok) {
  const means = points.map((p) => p.mean), medians = points.map((p) => p.median);
  const [low, high] = extremes([...means, ...medians]), room = (high - low) * 0.08 || 1000;
  const day = (date) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;
  plot(box, () => drawChart(box, {
    values: means, second: medians, height: 170, low: low - room, high: high + room, label: "서울 59㎡ TOP100 최저호가 지수",
    marks: points.flatMap((p, i) => (p.date.endsWith("-01") ? [{ i, text: `${Number(p.date.slice(5, 7))}월` }] : [])),
    levels: [high, (high + low) / 2, low].map((value) => ({ value, text: `${(value / 10000).toFixed(1)}억` })),
    tag: { text: `${(means[means.length - 1] / 10000).toFixed(1)}억`, color: "#1E293B" },
    read: (i) => (i == null
      ? { title: `${day(points[0].date)}부터`, text: `${points.length}일 기록` }
      : { title: day(points[i].date), text: `평균 ${eok(means[i])} · 중간값 ${eok(medians[i])}` }),
  }));
}

/** 호가에서 나오는 부분은 화면이 새 호가를 받을 때마다 바뀐다 */
function drawDaily(root, d, ctx) {
  root.querySelector("[data-mk-districts]").innerHTML = districtsHTML(d, ctx);
  const card = root.querySelector("[data-mk-daily]"), points = ctx.daily ?? [];
  card.classList.toggle("hidden", points.length < 2);
  if (points.length < 2) return;
  card.innerHTML = dailyHTML(points, ctx.eok);
  plotDaily(card.querySelector(".mk-chart"), points, ctx.eok);
}

// ---- 화면 ----
function drawAll(root, d, ctx) {
  charts.clear();
  view.data = d;
  root.innerHTML = glue(`${heroHTML(d, ctx)}
    ${d.past.scores.length > 24 ? pastHTML(d) : ""}
    <div class="mk-legend-card"><h3 class="section-title">지표 하나하나</h3>
      <p>점이 <b class="mk-ink-bad">왼쪽</b>이면 사는 사람에게 불리하고 <b class="mk-ink-good">오른쪽</b>이면 유리합니다. 누르면 기록과 뜻이 나옵니다.</p></div>
    ${d.groups.map((g) => groupHTML(g, d)).join("")}
    <section class="card-soft mk-card ${d.districts.length ? "" : "hidden"}" data-mk-districts></section>
    <section class="card-soft mk-card hidden" data-mk-daily></section>
    <p class="mk-foot">지표마다 지난 기록에서 가장 불리했던 30%를 위험, 가장 유리했던 30%를 추천으로 나눴습니다. 종합 점수는 가격, 금리·대출, 시장 흐름 묶음의 평균이며 40점 아래가 위험, 60점 위가 추천입니다. 통계는 발표가 한두 달, 구입부담지수는 한 분기 넘게 늦습니다. 지난 기록에 비춰 본 참고 자료이고 앞날을 맞힌다는 뜻은 아닙니다.<br>자료: 리치고, 한국주택금융공사 HOUSTAT, 한국은행, 국토교통부, 국제결제은행(BIS)</p>`);
  const past = root.querySelector("[data-mk-past]");
  if (past) plot(past, () => drawPast(past, d, ctx));
  for (const id of view.open) setOpen(id, true);
  drawDaily(root, d, ctx);
  width = root.clientWidth;
}

function goTo(el) {
  el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}

function onClick(e) {
  const { mk, mkGroup, mkJump, mkRetry, mkSpan } = e.target.closest("button")?.dataset ?? {};
  if (mk) setOpen(mk, !view.open.has(mk));
  else if (mkGroup) goTo(shown.root.querySelector(`#mk-group-${mkGroup}`));
  else if (mkJump) {
    if (!view.open.has(mkJump)) setOpen(mkJump, true);
    goTo(shown.root.querySelector(`#mk-${mkJump}`));
  } else if (mkSpan) {
    view.span = mkSpan;
    for (const b of shown.root.querySelectorAll("[data-mk-span]")) {
      b.classList.toggle("active", b.dataset.mkSpan === mkSpan);
      b.setAttribute("aria-pressed", b.dataset.mkSpan === mkSpan);
    }
    drawCharts();
  } else if (mkRetry != null) {
    answers.delete(view.key);
    renderMarket(shown.root, shown.ctx);
  }
}
