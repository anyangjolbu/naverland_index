// 홈의 첫 장면, "오늘의 급매 TOP 10" 표.
// 아래 목록의 "급매순"과 같은 차례다. 최저가가 내린 단지가 먼저, 그 안에서는 마지막 실거래보다 많이 싼 순서.
// 실거래보다 비싼 매물은 급매가 아니니 넣지 않는다.

import { gapText } from "./gap.js?v=20261222c";
import { sparkHTML } from "./trend.js?v=20261225home";

const SIZE = 10, MONTH = 30.4 * 86400000;

/** listings 는 서버가 급매순으로 늘어놓은 것이다 */
export const pickTop10 = (listings) => listings.filter((l) => l.gap_pct < 0).slice(0, SIZE);

/** 견준 거래가 언제 것인지. 지난해의 같은 달과 헷갈릴 만큼 오래됐으면 달 대신 "작년" */
const when = (date) => (Date.now() - Date.parse(date) < 11 * MONTH ? `${Number(date.slice(5, 7))}월` : "작년");

const won = (manwon) => (manwon >= 10000 ? `${(manwon / 10000).toFixed(1)}억` : `${manwon.toLocaleString()}만`);

/**
 * ctx: { listings(예산과 저층 설정을 지난 단지) | null(아직 못 받음), shortDistrict, eok, esc, onOpen(complexNo) }
 */
export function renderTop10(root, ctx) {
  const items = ctx.listings && pickTop10(ctx.listings);
  const rows = items ? items.map((l, i) => rowHTML(l, i, ctx)) : Array.from({ length: SIZE }, (_, i) => `<tr class="top10-wait"><td class="top10-rank num">${i + 1}</td><td colspan="4"><i></i></td></tr>`);
  root.innerHTML = `
    <div class="top10-head"><h2>오늘의 급매 TOP 10</h2><p>최저가 내린 곳 먼저, 실거래보다 많이 싼 순</p></div>
    <div class="card-soft" aria-busy="${!items}">${rows.length ? `
      <table class="honey-table top10-table">
        <thead><tr>
          <th scope="col" class="top10-rank"><span class="top10-hide">순위</span></th>
          <th scope="col" class="honey-c-name">단지</th>
          <th scope="col" class="honey-c-price">호가</th>
          <th scope="col" class="honey-c-gap">실거래 대비</th>
          <th scope="col" class="top10-c-trend">2020~ 트랜드</th>
        </tr></thead>
        <tbody>${rows.join("")}</tbody>
      </table>` : `<div class="empty-box">설정한 가격과 조건에 맞는 급매가 없습니다.</div>`}
    </div>`;
  root.querySelectorAll("[data-top10]").forEach((tr) => tr.addEventListener("click", () => ctx.onOpen(tr.dataset.top10)));
}

function rowHTML(l, i, { shortDistrict, eok, esc }) {
  const cut = (l.prev_price ?? l.price) - l.price, gap = l.gap_pct;
  const place = [`${esc(shortDistrict(l.district))} ${esc(l.dong)}`, `<span class="${l.floor_type === "저층" ? "honey-low" : ""}">${esc(l.floor_label || l.floor_type || "층 미상")}</span>`,
    l.build_year ? `'${String(l.build_year).slice(-2)}` : ""].filter(Boolean).join("<wbr>·"); // 넘치면 뒤에서부터 통째로 빠진다
  return `<tr data-top10="${esc(l.complex_no)}">
    <td class="top10-rank num">${i + 1}</td>
    <td class="honey-c-name"><button class="honey-main">${esc(l.name)}</button><span class="honey-sub num">${place}</span></td>
    <td class="honey-c-price num"><span class="honey-main">${esc(eok(l.price))}</span><span class="honey-sub gap-down">${cut > 0 ? `▼${won(cut)}` : ""}</span></td>
    <td class="honey-c-gap num"><span class="honey-main honey-gap ${gap <= -15 ? "off-3" : gap <= -10 ? "off-2" : "off-1"}">${gapText(gap)}</span><span class="honey-sub">${esc(eok(l.last_deal.price))}·${when(l.last_deal.date)}</span></td>
    <td class="top10-c-trend">${sparkHTML(l)}</td>
  </tr>`;
}
