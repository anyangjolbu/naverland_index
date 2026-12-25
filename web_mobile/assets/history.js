// 상세 화면의 "2020~" 차트: 2020년부터의 실거래 전부(점)와 분기별 중위값(선)을 지금 호가, 코로나 고점과 견준다.

import { median } from "./gap.js?v=20261222c";

const SINCE = 2020, COVID_END = 2023; // 코로나 시기는 2020~2022년
const W = 376, H = 212, LEFT = 10, RIGHT = 46, TOP = 26, BOTTOM = 188;
const YEAR_MS = 365.25 * 86400000;

const answers = new Map(); // "단지/면적" → 거래 목록을 담은 Promise

function loadDeals(no, area) {
  const key = `${no}/${area}`;
  if (!answers.has(key)) {
    answers.set(key, fetch(`/api/complexes/${encodeURIComponent(no)}?area=${area}`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    }).then(({ deals }) => deals.filter((d) => d.date >= `${SINCE}`).map((d) => ({ price: d.price / 10000, year: toYear(d.date) }))));
    answers.get(key).catch(() => answers.delete(key)); // 다음에 다시 시도할 수 있게
  }
  return answers.get(key);
}

/** "2021-10-05" → 2021.76 */
const toYear = (date) => SINCE + (Date.parse(date) - Date.parse(`${SINCE}-01-01`)) / YEAR_MS;

/** 상자(wrap)에 차트를 그린다. 거래를 기다리는 사이 상자가 화면에서 빠졌으면 그리지 않는다. */
export async function drawHistory(wrap, l, { area, eok }) {
  const say = (text) => { wrap.innerHTML = `<div class="empty-box history-wait">${text}</div>`; };
  say("2020년 이후 실거래를 불러오는 중입니다...");
  try {
    const deals = await loadDeals(l.complex_no, area);
    if (!wrap.isConnected) return;
    if (deals.length) render(wrap, l, deals, eok);
    else say("2020년 이후 이 면적의 실거래가 없습니다.<br>13개월을 누르면 호가의 흐름이 나옵니다.");
  } catch {
    say("실거래를 불러오지 못했습니다. 잠시 후 다시 눌러 주세요.");
  }
}

function render(wrap, l, deals, eok) {
  const now = toYear(new Date().toISOString()), ask = l.price / 10000, covid = l.covid_deal && l.covid_deal.price / 10000;
  const prices = deals.map((d) => d.price), peak = Math.max(...prices);
  const low = Math.min(...prices, ask), high = Math.max(peak, ask), room = Math.max((high - low) * 0.06, 0.2);
  const x = (year) => LEFT + ((year - SINCE) / (now - SINCE)) * (W - LEFT - RIGHT);
  const y = (price) => TOP + ((high + room - price) / (high - low + room * 2)) * (BOTTOM - TOP);
  const at = (px, price) => `${px.toFixed(1)},${y(price).toFixed(1)}`;
  const level = (price, style) => `<line x1="${LEFT}" x2="${W - RIGHT}" y1="${y(price).toFixed(1)}" y2="${y(price).toFixed(1)}" stroke-width="1.6" ${style} />`;

  const quarters = [];
  for (let from = SINCE; from < now; from += 0.25) {
    const found = deals.filter((d) => d.year >= from && d.year < from + 0.25).map((d) => d.price);
    if (found.length) quarters.push({ from, count: found.length, middle: median(found), high: Math.max(...found), px: x(Math.min(from + 0.125, now)) });
  }
  // 거래가 없던 분기를 건너뛰는 구간은 점선으로 잇는다
  let solid = "", skipped = "";
  quarters.slice(1).forEach((q, i) => {
    const from = quarters[i], part = `M${at(from.px, from.middle)}L${at(q.px, q.middle)}`;
    if (q.from - from.from > 0.25) skipped += part;
    else solid += part;
  });
  const dots = (points) => points.map(([px, price]) => `M${at(px, price)}h0`).join("");
  const ticks = [high, (high + low) / 2, low].filter((v) => Math.abs(y(v) - y(ask)) > 15); // 지금 호가 딱지에 가리는 눈금은 뺀다
  const years = Array.from({ length: Math.floor(now) - SINCE + 1 }, (_, i) => SINCE + i);
  // 코로나 고점의 이름은 선 위에 쓴다. 그 자리로 지금 호가의 선이 지나가면 아래에 쓴다
  const crowded = covid != null && y(covid) - y(ask) > 0 && y(covid) - y(ask) < 17;

  wrap.innerHTML = `
    <div class="scrub-bar num"></div>
    <svg viewBox="0 0 ${W} ${H}" class="history-svg" role="img" aria-label="2020년 이후 실거래가와 지금 최저호가">
      <rect x="${LEFT}" y="2" width="${(x(COVID_END) - LEFT).toFixed(1)}" height="${BOTTOM - 2}" fill="#F1F5F9" />
      <text x="${LEFT + 6}" y="16" font-size="11" font-weight="700" fill="#94A3B8">코로나 시기</text>
      ${ticks.map((v) => `<text x="${W - 2}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="#94A3B8" class="num">${v.toFixed(1)}억</text>`).join("")}
      <g fill="none" stroke-linecap="round">
        <path d="${dots(deals.map((d) => [x(d.year), d.price]))}" stroke="#F97316" stroke-opacity="0.32" stroke-width="4" />
        <path d="${skipped}" stroke="#EA580C" stroke-width="1.4" stroke-dasharray="1 4" />
        <path d="${solid}" stroke="#EA580C" stroke-width="2.2" />
        <path d="${dots(quarters.map((q) => [q.px, q.middle]))}" stroke="#EA580C" stroke-width="3.6" />
      </g>
      ${covid == null ? "" : `${level(covid, `stroke="#475569" stroke-dasharray="4 3"`)}
        <text x="${LEFT + 6}" y="${(y(covid) + (crowded ? 14 : -5)).toFixed(1)}" font-size="12" font-weight="700" fill="#334155" class="history-label num">코로나 고점 ${eok(l.covid_deal.price)}</text>`}
      ${level(ask, `stroke="#2563EB"`)}
      <rect x="${W - RIGHT}" y="${(y(ask) - 9).toFixed(1)}" width="${RIGHT}" height="18" rx="4" fill="#2563EB" />
      <text x="${W - RIGHT / 2}" y="${(y(ask) + 4).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF" class="num">${eok(l.price)}</text>
      <line x1="${LEFT}" y1="${BOTTOM}" x2="${W - RIGHT}" y2="${BOTTOM}" stroke="#E2E8F0" />
      ${years.map((year) => `<line x1="${x(year).toFixed(1)}" y1="${BOTTOM}" x2="${x(year).toFixed(1)}" y2="${BOTTOM + 4}" stroke="#CBD5E1" />
        <text x="${x(year + Math.min(0.5, (now - year) / 2)).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="12" fill="#64748B" class="num">'${String(year).slice(-2)}</text>`).join("")}
      <line data-scrub y1="${TOP - 6}" y2="${BOTTOM}" stroke="#0F172A" stroke-width="1.2" stroke-dasharray="3 2" opacity="0" />
      <circle data-scrub r="4.5" fill="#EA580C" stroke="#FFFFFF" stroke-width="2" opacity="0" />
    </svg>
    <div class="history-legend"><span><i class="dot"></i>실거래 한 건</span><span><i class="mid"></i>분기 중위값</span><span><i></i>지금 최저호가</span></div>`;

  // 손가락을 대면 그 분기의 값을 보여준다
  const svg = wrap.querySelector("svg"), readout = wrap.querySelector(".scrub-bar"), [rule, dot] = wrap.querySelectorAll("[data-scrub]");
  const show = (title, parts, opacity) => {
    readout.innerHTML = `<b>${title}</b><span>${parts.join(" · ")}</span>`;
    rule.setAttribute("opacity", opacity * 0.55);
    dot.setAttribute("opacity", opacity);
  };
  const rest = () => show("2020년부터", [`실거래 ${deals.length.toLocaleString()}건`, `가장 비싼 거래 ${eok(peak * 10000)}`], 0);
  const scrub = (e) => {
    const box = svg.getBoundingClientRect(), px = ((e.clientX - box.left) / box.width) * W;
    const q = quarters.reduce((best, c) => (Math.abs(c.px - px) < Math.abs(best.px - px) ? c : best));
    rule.setAttribute("x1", q.px);
    rule.setAttribute("x2", q.px);
    dot.setAttribute("cx", q.px);
    dot.setAttribute("cy", y(q.middle));
    show(`${Math.floor(q.from)}년 ${(q.from % 1) * 4 + 1}분기`, [`중위 ${eok(q.middle * 10000)}`, `최고 ${eok(q.high * 10000)}`, `거래 ${q.count}건`], 1);
  };
  svg.addEventListener("pointermove", scrub);
  svg.addEventListener("pointerdown", (e) => { svg.setPointerCapture(e.pointerId); scrub(e); });
  svg.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") rest(); }); // 손가락은 떼어도 값을 남긴다
  rest();
}
