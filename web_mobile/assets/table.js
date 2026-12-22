// 꿀매물 표: 구별로 묶은 한 줄짜리 목록.
//
// 카드의 "실거래 대비"는 마지막 거래 한 건과 비교한다. 그 한 건이 고층이거나 특수 거래면 순위가 크게
// 틀리므로, 여기서는 최근 6개월 거래들의 중위값과 비교한다.

const RECENT_DAYS = 180;
const MIN_OFF = 3; // 꿀매물이 되려면 실거래와 매물벽(가장 많이 나온 호가)보다 각각 이만큼(%) 싸야 한다
const NEAR_MIN = 10;

const MODES = [
  { id: "honey", label: "꿀매물", rule: `저층 제외 · 6개월 실거래 중위값과 매물벽보다 각각 ${MIN_OFF}% 이상 싼 매물` },
  { id: "deal", label: "실거래↓", rule: "6개월 실거래 중위값보다 싼 매물 · 저층 포함" },
  { id: "all", label: "전체", rule: "단지마다 가장 싼 매물 하나씩 · 저층 포함" },
];
const SORTS = {
  walk: (a, b) => (a.near?.m ?? Infinity) - (b.near?.m ?? Infinity),
  price: (a, b) => a.l.price - b.l.price,
  gap: (a, b) => (a.gap ?? Infinity) - (b.gap ?? Infinity),
};

const view = { mode: "honey", sort: "gap", nearOnly: false };
let jumped = null; // 마지막으로 누른 구

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** 한 단지의 최저가 매물이 얼마나 싼지. ref 는 최근 6개월 실거래 count 건의 중위값(만원), gap 은 그보다 몇 % 싼지. */
export function judge(l, now = Date.now()) {
  const recent = (l.deals || []).filter((d) => now - Date.parse(d.date) <= RECENT_DAYS * 86400000);
  const ref = recent.length ? median(recent.map((d) => d.price)) : null;
  const gap = ref ? (l.price / ref - 1) * 100 : null;
  const wallGap = l.mode_price ? (l.price / l.mode_price - 1) * 100 : 0;
  return { ref, count: recent.length, gap, honey: gap != null && gap <= -MIN_OFF && wallGap <= -MIN_OFF && l.floor_type !== "저층" };
}

const inMode = {
  honey: (r) => r.honey,
  deal: (r) => r.gap != null && r.gap < 0,
  all: () => true,
};

/**
 * ctx: { listings, districts(구 이름 순서), shortDistrict, eok, esc, badges, walkText, emptyText, onOpen(complexNo) }
 */
export function renderBargainTable(root, ctx) {
  const { esc, eok } = ctx;
  const everyone = ctx.listings.map((l) => ({ l, near: l.stations?.[0], ...judge(l) }));
  const hasStations = everyone.some((r) => r.near); // 지하철 자료를 못 읽었으면 역으로 거르지 않는다
  const rows = everyone.filter((r) => !view.nearOnly || !hasStations || r.near?.min <= NEAR_MIN);
  const mode = MODES.find((m) => m.id === view.mode);
  const shown = rows.filter(inMode[view.mode]).sort((a, b) => SORTS[view.sort](a, b) || a.l.rank - b.l.rank);

  const groups = new Map();
  for (const r of shown) {
    if (!groups.has(r.l.district)) groups.set(r.l.district, []);
    groups.get(r.l.district).push(r);
  }
  const names = [...groups.keys()].sort((a, b) => {
    const ia = ctx.districts.indexOf(a), ib = ctx.districts.indexOf(b);
    if (ia >= 0 || ib >= 0) return (ia < 0 ? Infinity : ia) - (ib < 0 ? Infinity : ib);
    return groups.get(b).length - groups.get(a).length || a.localeCompare(b, "ko");
  });

  const sortHead = (key, label) =>
    `<th scope="col" class="honey-c-${key}" aria-sort="${view.sort === key ? "ascending" : "none"}">
      <button data-honey-sort="${key}" class="${view.sort === key ? "active" : ""}">${label}</button></th>`;

  root.classList.toggle("one-group", names.length < 2);
  root.innerHTML = `
    <div class="honey-tools">
      <div class="seg-group honey-modes" role="group" aria-label="목록 범위">
        ${MODES.map((m) => `<button data-honey-mode="${m.id}" class="seg-btn ${m.id === view.mode ? "active" : ""}" aria-pressed="${m.id === view.mode}">${m.label} <span class="seg-cnt num">${rows.filter(inMode[m.id]).length}</span></button>`).join("")}
      </div>
      <button data-honey-near class="filter-toggle ${view.nearOnly ? "active" : ""} ${hasStations ? "" : "hidden"}" aria-pressed="${view.nearOnly}">역 ${NEAR_MIN}분 이내</button>
    </div>
    <p class="honey-rule">${mode.rule}</p>
    ${names.length > 1 ? `<div class="honey-jump no-scrollbar num" aria-label="구 바로가기">${names.map((n) => `<button data-honey-jump="${esc(n)}" class="dist-pill"><span>${esc(ctx.shortDistrict(n))}</span><span class="cnt">${groups.get(n).length}</span></button>`).join("")}</div>` : ""}
    ${names.map((n) => `
      <section class="honey-group" data-honey-group="${esc(n)}">
        <table class="honey-table">
          <thead><tr>
            <th scope="col" class="honey-c-name">${esc(n)} <span class="num">${groups.get(n).length}</span></th>
            ${sortHead("walk", "가까운 역")}${sortHead("price", "호가")}${sortHead("gap", "실거래 대비")}
          </tr></thead>
          <tbody>${groups.get(n).map((r) => rowHTML(r, ctx)).join("")}</tbody>
        </table>
      </section>`).join("")}
    ${names.length
      ? `<p class="honey-foot">실거래 대비는 최근 6개월 실거래(최대 4건)의 중위값과 비교한 것이고, 그 중위값이 아래 작은 숫자입니다. ‘1건’이 붙은 단지는 그동안 거래가 하나뿐이라 덜 정확합니다. 도보 시간은 단지 중심에서 가장 가까운 출구까지의 직선거리로 어림한 값입니다.</p>`
      : `<div class="card-soft empty-box">${esc(ctx.listings.length ? "조건에 맞는 매물이 없습니다. 범위를 넓혀 보세요." : ctx.emptyText)}</div>`}`;

  const rerender = (patch) => { Object.assign(view, patch); renderBargainTable(root, ctx); };
  root.querySelectorAll("[data-honey-mode]").forEach((b) => b.addEventListener("click", () => rerender({ mode: b.dataset.honeyMode })));
  root.querySelectorAll("[data-honey-sort]").forEach((b) => b.addEventListener("click", () => rerender({ sort: b.dataset.honeySort })));
  root.querySelector("[data-honey-near]").addEventListener("click", () => rerender({ nearOnly: !view.nearOnly }));
  root.querySelectorAll("[data-honey-no]").forEach((tr) => tr.addEventListener("click", () => ctx.onOpen(tr.dataset.honeyNo)));
  root.querySelectorAll("[data-honey-jump]").forEach((b) => b.addEventListener("click", () => {
    jumped = b.dataset.honeyJump;
    root.querySelector(`[data-honey-group="${CSS.escape(jumped)}"]`)?.scrollIntoView({ behavior: "smooth" });
  }));
  syncJumpChips(root);
}

function rowHTML({ l, near, ref, count, gap, honey }, { esc, eok, badges, walkText }) {
  const diff = l.price - (l.prev_price ?? l.price);
  const low = l.floor_type === "저층";
  const place = [esc(l.dong), `<span class="${low ? "honey-low" : ""}">${esc(l.floor_label || l.floor_type || "층 미상")}</span>`,
    l.build_year ? `'${String(l.build_year).slice(-2)}` : "", `${l.households.toLocaleString()}세대`].filter(Boolean).join(" · ");
  return `<tr data-honey-no="${esc(l.complex_no)}">
    <td class="honey-c-name"><button class="honey-main">${honey && view.mode !== "honey" ? `<em class="honey-tag">꿀</em>` : ""}${esc(l.name)}</button><span class="honey-sub num">${place}</span></td>
    <td class="honey-c-walk">${near
      ? `<span class="honey-main">${esc(near.station.name)}</span><span class="honey-sub num"><b class="${near.min <= NEAR_MIN ? "near" : ""}">${walkText(near, "")}</b>${badges(near.station, 4.5)}</span>`
      : `<span class="honey-sub">—</span>`}</td>
    <td class="honey-c-price num"><span class="honey-main">${esc(eok(l.price))}</span><span class="honey-sub ${diff < 0 ? "gap-down" : "gap-up"}">${diff ? `${diff < 0 ? "▼" : "▲"}${shortWon(Math.abs(diff))}` : ""}</span></td>
    <td class="honey-c-gap num"><span class="honey-main honey-gap ${gapTone(gap)}">${gap == null ? "—" : `${gap < 0 ? "▼" : "▲"}${Math.abs(gap).toFixed(1)}%`}</span><span class="honey-sub">${ref ? `${esc(eok(ref))}${count === 1 ? " · 1건" : ""}` : "거래 없음"}</span></td>
  </tr>`;
}

/** 많이 쌀수록 진한 파랑 */
function gapTone(gap) {
  if (gap == null) return "";
  if (gap >= 0) return "gap-up";
  return gap <= -10 ? "off-3" : gap <= -6 ? "off-2" : "off-1";
}

/** 만원 → "3,000만" 또는 "2.9억" */
function shortWon(manwon) {
  return manwon >= 10000 ? `${(manwon / 10000).toFixed(1)}억` : `${manwon.toLocaleString()}만`;
}

/** 지금 화면 위쪽에 걸린 구의 칩을 켜고, 칩 줄 안에서 보이게 옮긴다. */
export function syncJumpChips(root) {
  const bar = root.querySelector(".honey-jump");
  if (!bar) return;
  const edge = bar.getBoundingClientRect().bottom + 40;
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  let current = null;
  for (const g of root.querySelectorAll("[data-honey-group]")) {
    const { top, bottom } = g.getBoundingClientRect();
    if (current === null || top <= edge) current = g.dataset.honeyGroup;
    // 목록 끝쪽의 구는 눌러도 맨 위까지 올라오지 못한다. 화면에 보이면 켠다
    if (atEnd && g.dataset.honeyGroup === jumped && bottom > edge) { current = jumped; break; }
  }
  for (const chip of bar.children) {
    const on = chip.dataset.honeyJump === current;
    if (on === chip.classList.contains("active")) continue;
    chip.classList.toggle("active", on);
    if (on) bar.scrollTo({ left: chip.offsetLeft - bar.clientWidth / 2 + chip.offsetWidth / 2, behavior: "smooth" });
  }
}
