// 2020년부터 지금까지의 실거래 흐름. 서버가 준 분기별 중위값(l.quarters)을 카드의 큰 그림과 TOP 10 표의 작은 그림이 함께 쓴다.
//   quarters.mid    분기마다 실거래 중위값(억). 거래가 없던 분기는 null
//   quarters.count  분기마다 거래 수
// 상세 화면의 "2020~" 차트(history.js)와 같은 뜻으로 칠한다. 주황은 실거래, 파랑은 지금 최저호가다.

import { gapFrom, gapText } from "./gap.js?v=20261222c";

const SINCE = 2020, COVID_QUARTERS = 12; // 코로나 시기는 2020~2022년

const known = (mid) => mid.flatMap((v, i) => (v == null ? [] : [i]));

/** 분기들을 잇는 선. 거래가 없던 분기를 건너뛰는 구간은 따로 모은다 */
function lines(mid, x, y) {
  let solid = "", skipped = "";
  known(mid).forEach((i, k, all) => {
    if (!k) return;
    const from = all[k - 1], part = `M${x(from).toFixed(1)},${y(mid[from]).toFixed(1)}L${x(i).toFixed(1)},${y(mid[i]).toFixed(1)}`;
    if (i - from > 1) skipped += part;
    else solid += part;
  });
  return { solid, skipped };
}

/** 표 한 칸에 들어가는 작은 그림 */
export function sparkHTML(l) {
  if (!l.quarters) return `<span class="honey-sub">거래 없음</span>`;
  const { mid } = l.quarters, ask = l.price / 10000, prices = [...mid.filter((v) => v != null), ask];
  const W = 76, H = 32, low = Math.min(...prices), high = Math.max(...prices);
  const x = (i) => 2 + (i / Math.max(1, mid.length - 1)) * (W - 7);
  const y = (v) => 4 + ((high - v) / Math.max(high - low, 0.1)) * (H - 8);
  const { solid, skipped } = lines(mid, x, y), last = known(mid).pop();
  return `<svg viewBox="0 0 ${W} ${H}" class="trend-spark" aria-hidden="true">
    <line x1="2" x2="${W - 5}" y1="${y(ask).toFixed(1)}" y2="${y(ask).toFixed(1)}" stroke="#2563EB" stroke-opacity="0.45" stroke-dasharray="2 2.5" />
    <path d="${solid}${skipped}" fill="none" stroke="#EA580C" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="${x(last).toFixed(1)}" cy="${y(mid[last]).toFixed(1)}" r="1.9" fill="#EA580C" />
    <circle cx="${W - 5}" cy="${y(ask).toFixed(1)}" r="2.8" fill="#2563EB" stroke="#FFFFFF" stroke-width="1" />
  </svg>`;
}

/** 카드의 큰 그림 */
export function longTrendHTML(l, { eok, esc }) {
  const { mid, count } = l.quarters, ask = l.price / 10000, filled = known(mid), n = mid.length;
  const W = 368, H = 142, LEFT = 8, RIGHT = 46, TOP = 20, BOTTOM = 84, BARS = 92, FLOOR = 116;
  const prices = filled.map((i) => mid[i]), low = Math.min(...prices, ask), high = Math.max(...prices, ask), room = Math.max((high - low) * 0.05, 0.1);
  const slot = (W - LEFT - RIGHT) / n, x = (i) => LEFT + (i + 0.5) * slot;
  const y = (v) => TOP + ((high + room - v) / (high - low + room * 2)) * (BOTTOM - TOP);
  const { solid, skipped } = lines(mid, x, y), first = filled[0], last = filled[filled.length - 1], most = Math.max(...count);
  const ticks = [high, low].filter((v) => Math.abs(y(v) - y(ask)) > 14); // 지금 호가 딱지에 가리는 눈금은 뺀다
  const years = Array.from({ length: Math.ceil(n / 4) }, (_, k) => k), deals = count.reduce((a, b) => a + b, 0);
  const move = gapFrom(mid[last], mid[first]), change = l.supply_delta > 0 ? `+${l.supply_delta}` : l.supply_delta || "보합";
  return `<div class="trend-box">
    <div class="trend-legend">
      <div class="legend-items">
        <span class="lg-orange"><span class="lg-line-orange solid"></span>실거래 중위값</span>
        <span class="lg-blue"><span class="lg-line-blue"></span>지금 최저호가</span>
      </div>
      ${last > first ? `<span class="num trend-move ${move < 0 ? "gap-down" : "gap-up"}">${SINCE + Math.floor(first / 4)}년보다 ${gapText(move, 0)}</span>` : ""}
    </div>
    <svg viewBox="0 0 ${W} ${H}" class="trend-long" role="img" aria-label="2020년 이후 분기별 실거래 중위값과 지금 최저호가">
      <rect x="${LEFT}" y="2" width="${(Math.min(COVID_QUARTERS, n) * slot).toFixed(1)}" height="${FLOOR - 2}" rx="3" fill="#EBF0F6" />
      <text x="${LEFT + 6}" y="15" font-size="11" font-weight="700" fill="#94A3B8">코로나 시기</text>
      ${ticks.map((v) => `<text x="${W - 2}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="#94A3B8" class="num">${v.toFixed(1)}</text>`).join("")}
      ${count.map((c, i) => (c ? `<rect x="${(x(i) - slot * 0.32).toFixed(1)}" y="${(FLOOR - Math.max(2, (c / most) * (FLOOR - BARS))).toFixed(1)}" width="${(slot * 0.64).toFixed(1)}" height="${Math.max(2, (c / most) * (FLOOR - BARS)).toFixed(1)}" rx="1.5" fill="#FDBA8C" />` : "")).join("")}
      <text x="${W - 2}" y="${FLOOR - 4}" text-anchor="end" font-size="12" fill="#EA580C">거래</text>
      <line x1="${LEFT}" x2="${W - RIGHT}" y1="${y(ask).toFixed(1)}" y2="${y(ask).toFixed(1)}" stroke="#2563EB" stroke-width="1.5" />
      <g fill="none" stroke="#EA580C" stroke-linecap="round" stroke-linejoin="round">
        <path d="${skipped}" stroke-width="1.4" stroke-dasharray="1 4" />
        <path d="${solid}" stroke-width="2.2" />
        <path d="${filled.map((i) => `M${x(i).toFixed(1)},${y(mid[i]).toFixed(1)}h0`).join("")}" stroke-width="4" />
      </g>
      <rect x="${W - RIGHT + 2}" y="${(y(ask) - 9).toFixed(1)}" width="${RIGHT - 2}" height="18" rx="4" fill="#2563EB" />
      <text x="${W - RIGHT / 2 + 1}" y="${(y(ask) + 4).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF" class="num">${esc(eok(l.price))}</text>
      <line x1="${LEFT}" y1="${FLOOR}" x2="${W - RIGHT}" y2="${FLOOR}" stroke="#E2E8F0" />
      ${years.map((k) => {
        const from = LEFT + k * 4 * slot, to = Math.min(LEFT + (k + 1) * 4 * slot, W - RIGHT);
        return `<line x1="${from.toFixed(1)}" y1="${FLOOR}" x2="${from.toFixed(1)}" y2="${FLOOR + 4}" stroke="#CBD5E1" />
          ${to - from > 20 ? `<text x="${((from + to) / 2).toFixed(1)}" y="135" text-anchor="middle" font-size="12" fill="#64748B" class="num">'${SINCE + k - 2000}</text>` : ""}`;
      }).join("")}
    </svg>
    <div class="trend-substrip num">
      <span class="trend-count"><span class="sq-blue"></span>매물 <strong>${l.total_count}건</strong> <small>(${change} · 바닥 ${l.floor_count})</small></span>
      <span class="trend-count deals"><span class="sq-orange"></span>2020~ 거래 ${deals.toLocaleString()}건</span>
    </div>
  </div>`;
}
