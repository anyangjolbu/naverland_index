// 홈의 첫 장면, TOP 10 표. 두 가지로 볼 수 있다.
//  - 실거래: 최근에 팔린 값이 그 단지의 앞선 6개월 중간값보다 많이 싼 순서. 서울시와 국토부에 신고된 거래만 쓴다.
//  - 호가: 최저가가 마지막 실거래보다 많이 싼 순서. 호가를 받지 않는 동안에는 직접 적은 것만 센다.
// 싸지 않은 곳은 넣지 않는다.

import { gapText } from "./gap.js?v=20261222c";
import { sparkHTML } from "./trend.js?v=20261225home";

const SIZE = 10, DAY = 86400000, MONTH = 30.4 * DAY;
const FRESH = 7; // 직접 적은 호가는 이만큼 지나면 오늘의 값으로 치지 않는다

/** 싸게 팔린 순서 */
export const pickDrops = (listings) => listings.filter((l) => l.drop?.gap < 0).sort((a, b) => a.drop.gap - b.drop.gap).slice(0, SIZE);

/** 급매 순서. listings 는 서버가 그 차례로 늘어놓은 것이다 */
export const pickAsks = (listings) => listings.filter((l) => l.gap_pct < 0).slice(0, SIZE);

/** 직접 적은 호가 가운데 급매 */
export const pickNoted = (listings) => listings
  .filter((l) => l.by_hand && Date.now() - Date.parse(l.by_hand) < (FRESH + 1) * DAY && l.gap_pct < 0)
  .sort((a, b) => a.gap_pct - b.gap_pct).slice(0, SIZE);

/** 견준 거래가 언제 것인지. 지난해의 같은 달과 헷갈릴 만큼 오래됐으면 달 대신 "작년" */
const when = (date) => (Date.now() - Date.parse(date) < 11 * MONTH ? `${Number(date.slice(5, 7))}월` : "작년");
const day = (date) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
const won = (manwon) => (manwon >= 10000 ? `${(manwon / 10000).toFixed(1)}억` : `${manwon.toLocaleString()}만`);
const shade = (gap) => (gap <= -15 ? "off-3" : gap <= -10 ? "off-2" : "off-1");

const VIEWS = {
  deal: {
    title: "싸게 팔린 TOP 10",
    note: (ctx) => `최근 45일 실거래, 앞선 6개월보다 싼 순${ctx.latest ? ` · ${day(ctx.latest)} 계약까지` : ""}`,
    pick: pickDrops,
    heads: ["실거래가", "6개월 대비"],
    empty: "설정한 가격에 맞는, 평소보다 싸게 팔린 단지가 없습니다.",
    price: ({ drop }) => [drop.price, `${day(drop.date)}${drop.floor != null ? `·${drop.floor}층` : ""}`],
    gap: ({ drop }, eok) => [drop.gap, `${eok(drop.usual)}·${drop.count}건`],
    floor: () => "",
    source: () => "자료: 서울 열린데이터광장 실거래가 (국토교통부 신고)", // 서울시 약관이 출처를 적으라고 한다
  },
  ask: {
    title: "오늘의 급매 TOP 10",
    note: (ctx) => (ctx.paused ? "직접 적은 호가 7일치, 실거래보다 싼 순" : "최저가 내린 곳 먼저, 실거래보다 많이 싼 순"),
    pick: (listings, ctx) => (ctx.paused ? pickNoted : pickAsks)(listings),
    heads: ["호가", "실거래 대비"],
    empty: "설정한 가격과 조건에 맞는 급매가 없습니다.",
    price: (l) => {
      const cut = (l.prev_price ?? l.price) - l.price;
      return [l.price, cut > 0 ? `▼${won(cut)}` : l.by_hand ? `${day(l.by_hand)} 적음` : "", cut > 0];
    },
    gap: (l, eok) => [l.gap_pct, `${eok(l.last_deal.price)}·${when(l.last_deal.date)}`],
    source: (ctx) => ctx.richgoDay && `자료: 리치고(m.richgo.ai), ${day(ctx.richgoDay)} 기준. 단지 창에 리치고 링크가 있습니다`,
    floor: (l, esc) => `<span class="${l.floor_type === "저층" ? "honey-low" : ""}">${esc(l.floor_label || l.floor_type || "층 미상")}</span>`,
  },
};

/**
 * ctx: { deals, asks(예산을 지난 단지들. 아직 못 받았으면 null), paused(호가를 받지 않는 동안), latest(마지막 계약일), richgoDay(리치고 값의 기준일. 리치고에서 받지 않으면 null),
 *        view("deal" | "ask"), onView(view), shortDistrict, eok, esc, onOpen(complexNo), onNote() }
 */
export function renderTop10(root, ctx) {
  const view = VIEWS[ctx.view], from = ctx.view === "deal" ? ctx.deals : ctx.asks, source = view.source(ctx);
  const items = from && view.pick(from, ctx);
  const rows = items ? items.map((l, i) => rowHTML(l, i, view, ctx)) : Array.from({ length: SIZE }, (_, i) => `<tr class="top10-wait"><td class="top10-rank num">${i + 1}</td><td colspan="4"><i></i></td></tr>`);
  const tabs = [["deal", "실거래"], ["ask", ctx.paused ? "내가 적은 호가" : "호가"]];
  const empty = ctx.view === "ask" && ctx.paused
    ? `<div class="empty-box">네이버에서 본 호가를 적으면<br>실거래보다 싼 매물이 여기에 모입니다.<br><button class="btn-blue-soft top10-note">호가 적으러 가기 ›</button></div>`
    : `<div class="empty-box">${view.empty}</div>`;
  root.innerHTML = `
    <div class="top10-head"><h2>${view.title}</h2>
      <div class="seg-group">${tabs.map(([key, label]) => `<button class="seg-btn ${key === ctx.view ? "active" : ""}" data-top10-view="${key}" aria-pressed="${key === ctx.view}">${label}</button>`).join("")}</div>
      <p class="num">${view.note(ctx)}</p></div>
    <div class="card-soft" aria-busy="${!items}">${rows.length ? `
      <table class="honey-table top10-table">
        <thead><tr>
          <th scope="col" class="top10-rank"><span class="top10-hide">순위</span></th>
          <th scope="col" class="honey-c-name">단지</th>
          <th scope="col" class="honey-c-price">${view.heads[0]}</th>
          <th scope="col" class="honey-c-gap">${view.heads[1]}</th>
          <th scope="col" class="top10-c-trend">2020~ 트랜드</th>
        </tr></thead>
        <tbody>${rows.join("")}</tbody>
      </table>` : empty}
    </div>${source ? `<p class="honey-foot">${source}</p>` : ""}`;
  root.querySelectorAll("[data-top10]").forEach((tr) => tr.addEventListener("click", () => ctx.onOpen(tr.dataset.top10)));
  root.querySelectorAll("[data-top10-view]").forEach((b) => b.addEventListener("click", () => ctx.onView(b.dataset.top10View)));
  root.querySelector(".top10-note")?.addEventListener("click", ctx.onNote);
}

function rowHTML(l, i, view, { shortDistrict, eok, esc }) {
  const [price, under, down] = view.price(l), [gap, against] = view.gap(l, eok);
  const place = [`${esc(shortDistrict(l.district))} ${esc(l.dong)}`, view.floor(l, esc),
    l.build_year ? `'${String(l.build_year).slice(-2)}` : ""].filter(Boolean).join("<wbr>·"); // 넘치면 뒤에서부터 통째로 빠진다
  return `<tr data-top10="${esc(l.complex_no)}">
    <td class="top10-rank num">${i + 1}</td>
    <td class="honey-c-name"><button class="honey-main">${esc(l.name)}</button><span class="honey-sub num">${place}</span></td>
    <td class="honey-c-price num"><span class="honey-main">${esc(eok(price))}</span><span class="honey-sub ${down ? "gap-down" : ""}">${esc(under)}</span></td>
    <td class="honey-c-gap num"><span class="honey-main honey-gap ${shade(gap)}">${gapText(gap)}</span><span class="honey-sub">${esc(against)}</span></td>
    <td class="top10-c-trend">${sparkHTML(l)}</td>
  </tr>`;
}
