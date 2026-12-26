// 단지 창의 "보유세". 기본으로 1주택 실거주와 갭투자를 나란히 보여 주고, 사용자가 자기 조건을 더할 수 있다.
//
// 세금은 tax.js 가 셈한다. 공시가격은 국토교통부 자료에서 그 면적의 가운데 값을 쓴다(server/gongsi.py). 자료에 없는 새 단지는
// 시세로 어림하고 "추정"이라고 적는다. 사용자가 자기 집의 값을 적으면 그 값을 쓴다.
// 조건과 가정은 이 기기(localStorage)에만 남고 모든 단지에 똑같이 쓴다. 직접 적은 공시가격만 단지와 면적마다 따로 남는다.

import { loadDetail } from "./detail.js?v=20261226tax1";
import { FIRST_YEAR, LAST_YEAR, guessPrice, plan, pricePath } from "./tax.js?v=20261227gongsi1";

const KEY = "tax", MOST_OWN = 3, MOST_OTHERS = 4;
const COLORS = ["#2563EB", "#EA580C", "#0F9F8F", "#A855F7", "#B7791F"]; // 색을 못 가려도 갈리게 고른 차례. 조건마다 제 색을 지킨다
const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
const GROWS = [-3, 0, 3, 5, 10];
const PLAIN = { joint: false, age: 45, owned: 0, lived: 0, others: [] };
const BASIC = [
  { id: "home", slot: 0, name: "1주택 실거주", ...PLAIN, live: "here" },
  { id: "gap", slot: 1, name: "갭투자", ...PLAIN, live: "rent" }, // 한 채뿐인데 세를 주고 자기는 다른 집에 세 들어 산다
];
// 조정대상지역. 서울은 모두다(2026년 12월 17일 심의에서 그대로 두기로 함)
const WATCHED = ["과천시", "광명시", "의왕시", "하남시", "구리시", "성남시 분당구", "성남시 수정구", "성남시 중원구", "수원시 장안구", "수원시 팔달구",
  "수원시 영통구", "안양시 동안구", "용인시 수지구", "용인시 기흥구", "화성시 동탄구"];

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const store = { own: [], grow: 3, keep: true, prices: {}, ...read() };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* 이번 방문에만 남는다 */ } };

const won = (n) => Math.round(n).toLocaleString();
const money = (n) => (n >= 10000 ? `${(n / 10000).toFixed(2).replace(/\.?0+$/, "")}억` : `${won(n)}만`);
const eokShort = (n) => `${(n / 10000).toFixed(1)}억`;
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));

/** 그해 1월 1일 무렵의 시세와 지금의 전세 */
function worthOf(monthly) {
  const by = new Map(monthly.map((m) => [m.ym, m])), sise = (ym) => by.get(ym)?.sise || null;
  const about = (year) => { const near = [sise(`${year - 1}-12`), sise(`${year}-01`)].filter(Boolean); return near.length ? near.reduce((a, b) => a + b, 0) / near.length : null; };
  const last = (key) => { for (let i = monthly.length - 1; i >= 0; i--) if (monthly[i][key]) return monthly[i][key]; return null; };
  return { worth: { 2025: about(2025), 2026: about(2026), 2027: about(2027) || last("sise") }, now: last("sise"), jeonse: last("jeonse") };
}

/** 아직 지어지지 않은 해. 보유세는 6월 1일에 서 있는 집에만 매긴다 */
const UNBUILT = { total: 0, count: 1, parts: { main: 0, city: 0, education: 0, state: 0, rural: 0 }, state: { minus: 0, times: 1, rate: 0, cut: 0, held: 0 } };

const panels = new Map(); // "단지/면적" → 한 번 만든 상자. 단지 창이 다시 그려져도 적던 것이 남는다

export function taxPanel(l, ctx) {
  const key = `${l.complex_no}:${ctx.area}`;
  if (!panels.has(key)) panels.set(key, createPanel(l, key, ctx));
  const el = panels.get(key);
  el.refresh();
  return el;
}

function createPanel(l, key, { area, esc, manwon }) {
  const el = document.createElement("section");
  el.className = "card-soft tax";
  el.innerHTML = `<div class="tax-head"><h3>보유세</h3><span>재산세와 종합부동산세 · 한 해, ${area}㎡</span></div><div class="tax-body"><div class="empty-box">세금을 셈하는 중입니다...</div></div>`;
  const body = el.querySelector(".tax-body"), $ = (q) => body.querySelector(q);
  const built = Math.min(l.build_year || 0, LAST_YEAR), head = Math.max(FIRST_YEAR + 1, built); // 위에 크게 적는 해
  let base = null, year = head, editing = null;

  const cases = () => [...BASIC, ...store.own];
  /** 해마다의 공시가격. 직접 적은 값은 2026년 것이라, 다른 해는 이 단지의 가운데 값이 움직인 만큼 옮긴다 */
  const known = () => {
    const own = store.prices[key], mid = base.official[2026]?.[0];
    if (!mid) return { 2026: own || base.guess };
    return Object.fromEntries(Object.entries(base.official).map(([y, [p]]) => [y, own ? (own * p) / mid : p]));
  };
  const home = () => ({
    prices: pricePath({ known: known(), worth: base.worth, grow: store.grow }),
    old: l.build_year ? l.build_year <= 2022 : base.old,
    watched: l.region === "seoul" || WATCHED.includes(l.district),
  });

  async function start() {
    try {
      const { monthly, deals, gongsi } = await loadDetail(l.complex_no, area), { worth, now, jeonse } = worthOf(monthly);
      const value = worth[2026] || now || deals[0]?.price || l.price;
      base = {
        worth, jeonse, now: now || l.price, old: monthly.some((m) => m.sise && m.ym < "2023-06"),
        official: gongsi || {}, guess: guessPrice(value),
      };
      frame();
      paint();
    } catch {
      body.innerHTML = `<div class="empty-box">세금 셈에 쓸 자료를 불러오지 못했습니다.<br><button type="button" class="btn-soft">다시 시도</button></div>`;
      $("button").addEventListener("click", start);
    }
  }

  function frame() {
    body.innerHTML = `
      <div class="tax-when num">${head}년 예상</div>
      <div class="tax-tops num"></div>
      <div class="tax-chart"></div>
      <div class="tax-table num"></div>
      <details class="tax-parts num"><summary></summary><div></div></details>
      <p class="tax-note num"></p>
      <div class="tax-cases"></div>
      <div class="tax-form"></div>
      <div class="tax-assume num">
        <label class="tax-line"><span>2026년 공시가격<small class="tax-from"></small></span><span class="tax-field"><input class="tax-price" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="2026년 공시가격, 억">억</span></label>
        <div class="tax-line"><span>2028년부터 집값<small>한 해에 오르는 비율</small></span><div class="seg-group" role="group" aria-label="집값이 한 해에 오르는 비율">${GROWS.map((g) => `<button type="button" class="seg-btn" data-grow="${g}">${g > 0 ? "+" : g < 0 ? "−" : ""}${Math.abs(g)}%</button>`).join("")}</div></div>
        <label class="tax-line"><span>재산세 1주택 특례 연장<small>올해 끝남, 3년 연장안 국회 심사 중</small></span><input type="checkbox" class="tax-keep"></label>
      </div>
      <details class="tax-rules"><summary>계산에 쓴 법과 가정</summary>
        <h4>정해진 것</h4>
        <ul>
          <li>2026년 공시가격은 국토교통부가 공개한 이 단지 같은 면적 집들의 가운데 값입니다. 층과 동마다 다르니 내 집의 값을 적으면 더 정확합니다. 새 단지는 아직 공시가격이 없어 시세로 어림합니다.</li>
          <li>2026년은 지금 법, 2027년부터는 2026년 12월 22일에 공포된 종합부동산세법으로 셈합니다.</li>
          <li>1주택은 공시가격이 14억을 넘을 때만 종부세를 냅니다. 그 집에 살면 14억, 살지 않으면 12억을 빼고 매깁니다.</li>
          <li>나이와 햇수에 따른 공제는 2027년 800만원, 2028년부터 600만원까지입니다. 2028년부터는 산 햇수만 봅니다.</li>
          <li>2028년부터 종부세율은 집 수가 아니라 금액만 보고 정합니다.</li>
          <li>재산세와 종부세를 더한 값은 지난해의 1.5배까지만 오릅니다.</li>
        </ul>
        <h4>아직 정해지지 않은 것</h4>
        <ul>
          <li>종부세 공정시장가액비율은 2027년 70%(새 법의 가장 낮은 값), 조정대상지역 다주택과 3주택 이상은 2028년부터 80%(정부안)로 봅니다.</li>
          <li>재산세 1주택 특례(비율 43~45%, 공시가격 9억 이하 낮은 세율)는 해마다 이어져 와서 이어진다고 봅니다. 위에서 끌 수 있습니다.</li>
        </ul>
        <h4>예측한 것</h4>
        <ul>
          <li>2027년 공시가격은 2026년 값에 지난 1년의 시세 변화를 곱했습니다. 정부가 시세 반영률을 그대로 두기로 했습니다.</li>
          <li>2028년부터는 위에서 고른 비율로 움직인다고 봅니다. 다른 집도 이 집과 같은 비율로 움직입니다.</li>
        </ul>
        <h4>넣지 않은 것</h4>
        <ul>
          <li>지역자원시설세, 자치단체가 따로 깎아 주는 재산세, 일시적 2주택·상속주택·임대등록 특례.</li>
          <li>토지거래허가구역(서울 전체와 경기 일부)에서는 집을 새로 살 때 원칙적으로 들어가 살아야 합니다. 갭투자는 이미 세를 준 집의 세금으로 보세요.</li>
        </ul>
        <p>참고용이며 실제 고지서와 다를 수 있습니다. 근거: <a href="https://www.law.go.kr/법령/종합부동산세법/(20270101,22153,20261222)" target="_blank" rel="noopener noreferrer">종합부동산세법 ↗</a> <a href="https://www.law.go.kr/법령/지방세법" target="_blank" rel="noopener noreferrer">지방세법 ↗</a></p>
      </details>`;
    const price = $(".tax-price");
    price.value = store.prices[key] ? parseFloat((store.prices[key] / 10000).toFixed(4)) : "";
    price.addEventListener("input", () => {
      const p = manwon(price.value);
      if (p) store.prices[key] = p; else delete store.prices[key];
      save();
      paint();
    });
    body.querySelectorAll("[data-grow]").forEach((b) => b.addEventListener("click", () => { store.grow = Number(b.dataset.grow); save(); paint(); }));
    $(".tax-keep").addEventListener("change", (e) => { store.keep = e.target.checked; save(); paint(); });
    $(".tax-table").addEventListener("click", pickYear);
    $(".tax-chart").addEventListener("click", pickYear);
    $(".tax-cases").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.case) editing = editing === b.dataset.case ? null : b.dataset.case;
      else {
        const slot = [2, 3, 4].find((s) => !store.own.some((c) => c.slot === s));
        const made = { ...PLAIN, others: [], id: `own${Date.now()}`, slot, name: "", live: "here" };
        store.own.push(made);
        editing = made.id;
        save();
      }
      form();
      paint();
    });
    form();
  }

  function pickYear(e) {
    const at = e.target.closest("[data-year]");
    if (!at) return;
    year = Number(at.dataset.year);
    paint();
    $(".tax-parts").open = true;
    if (e.target.closest("button")) $(`.tax-table [data-year="${year}"] button`).focus({ preventScroll: true });
  }

  function paint() {
    if (!base) return;
    const h = home(), all = cases().map((c) => ({ ...c, label: nameOf(c), years: plan(c, h, { keep: store.keep }).map((r) => (r.year < built ? { ...r, ...UNBUILT } : r)) }));
    const next = YEARS.indexOf(head), mine = store.prices[key];

    $(".tax-tops").innerHTML = all.slice(0, 2).map((c) => {
      const now = c.years[next - 1].total, then = c.years[next].total, up = (then / now - 1) * 100;
      return `<div class="metric-box"><div class="metric-lbl">${dot(c)}${esc(c.label)}</div><div class="metric-val">${money(then)}원</div>
        <div class="metric-sub">${now ? `올해 ${money(now)} <b class="${up < 0 ? "gap-down" : "gap-up"}">${Math.abs(up) < 0.5 ? "비슷" : `${up < 0 ? "▼" : "▲"}${Math.abs(up).toFixed(0)}%`}</b>` : "처음 내는 해"}</div></div>`;
    }).join("");
    $(".tax-chart").innerHTML = chart(all, year, esc);
    $(".tax-table").innerHTML = `<table><caption>해마다 내는 보유세(만원). ${FIRST_YEAR + 1}년부터는 예상입니다. 해를 누르면 내역이 펼쳐집니다.</caption>
      <thead><tr><th scope="col">해</th><th scope="col">공시가격</th>${all.map((c) => `<th scope="col">${dot(c)}${esc(c.label)}</th>`).join("")}</tr></thead>
      <tbody>${YEARS.map((y, i) => `<tr data-year="${y}" class="${y === year ? "on" : ""}"><th scope="row"><button type="button" aria-pressed="${y === year}">${y}</button></th><td>${y < built ? "–" : eokShort(h.prices[y])}</td>${all.map((c) => `<td><b>${y < built ? "–" : won(c.years[i].total)}</b></td>`).join("")}</tr>`).join("")}
      <tr class="sum"><th scope="row">합계</th><td>${YEARS.filter((y) => y >= built).length}년</td>${all.map((c) => `<td>${won(c.years.reduce((a, r) => a + r.total, 0))}</td>`).join("")}</tr></tbody></table>`;
    $(".tax-parts summary").textContent = `${year}년 내역`;
    $(".tax-parts div").innerHTML = parts(all);
    const gap = base.jeonse && base.now > base.jeonse ? base.now - base.jeonse : null, at = YEARS.indexOf(year);
    $(".tax-note").innerHTML = `${l.build_year >= FIRST_YEAR ? `${l.build_year}년에 입주하는 단지입니다. 그 전에는 보유세가 없고, 입주하는 해에는 6월 1일 전에 완공되어야 냅니다.<br>` : ""}두 기본 조건은 단독명의에 60세 미만, 산 지 5년이 안 된 경우입니다.${all[0].years.every((r, i) => r.total === all[1].years[i].total) ? " 1주택은 공시가격이 14억을 넘어야 종부세를 내므로 이 단지에서는 둘이 같습니다." : ""}${store.own.some((c) => c.others.length) ? " 여러 채면 모든 집의 세금을 더한 값입니다." : ""}
      ${gap && year >= built ? `<br>갭투자로 들어간 돈은 시세 ${eokShort(base.now)}원에서 전세 ${eokShort(base.jeonse)}원을 뺀 ${eokShort(gap)}원이고, ${year}년 보유세는 그 ${((all[1].years[at].total / gap) * 100).toFixed(1)}%입니다.` : ""}`;

    $(".tax-cases").innerHTML = `${store.own.map((c) => `<button type="button" class="tax-case ${editing === c.id ? "on" : ""}" data-case="${esc(c.id)}" aria-expanded="${editing === c.id}">${dot(c)}${esc(nameOf(c))} <span>${editing === c.id ? "닫기" : "고치기"}</span></button>`).join("")}
      ${store.own.length < MOST_OWN ? `<button type="button" class="tax-add">+ 내 조건 추가</button>` : ""}`;

    $(".tax-price").placeholder = ((base.official[2026]?.[0] || base.guess) / 10000).toFixed(2).replace(/\.?0+$/, "");
    const from = base.official[2026];
    $(".tax-from").innerHTML = mine ? "직접 적은 값"
      : `${from ? `이 면적의 가운데 값${from[2] > from[1] ? ` (${eokShort(from[1])}~${eokShort(from[2])})` : ""}<br>` : "시세로 어림한 추정치 · "}<a href="https://www.realtyprice.kr" target="_blank" rel="noopener noreferrer">내 집 찾기 ↗</a>`;
    body.querySelectorAll("[data-grow]").forEach((b) => { const on = Number(b.dataset.grow) === store.grow; b.classList.toggle("active", on); b.setAttribute("aria-pressed", String(on)); });
    $(".tax-keep").checked = store.keep;
  }

  /** 고른 해의 내역 */
  function parts(all) {
    const at = YEARS.indexOf(year), rows = all.map((c) => c.years[at]);
    const line = (label, pick, note = "") => (rows.some((r) => pick(r) > 0.5) ? `<tr><th scope="row">${label}${note}</th>${rows.map((r) => `<td>${pick(r) > 0.5 ? won(pick(r)) : "–"}</td>`).join("")}</tr>` : "");
    return `<table><caption>단위 만원${year > FIRST_YEAR ? ", 예상" : ""}</caption>
      <thead><tr><th></th>${all.map((c) => `<th scope="col">${dot(c)}${esc(c.label)}</th>`).join("")}</tr></thead><tbody>
      ${line("재산세", (r) => r.parts.main)}${line("도시지역분", (r) => r.parts.city)}${line("지방교육세", (r) => r.parts.education)}
      ${line("종합부동산세", (r) => r.parts.state)}${line("농어촌특별세", (r) => r.parts.rural)}
      <tr class="sum"><th scope="row">합계</th>${rows.map((r) => `<td>${won(r.total)}</td>`).join("")}</tr>
      <tr class="soft"><th scope="row">종부세 전에 빼는 값</th>${rows.map((r) => `<td>${r.state.minus ? eokShort(r.state.minus * r.state.times) : "–"}</td>`).join("")}</tr>
      ${rows.some((r) => r.state.rate) ? `<tr class="soft"><th scope="row">나이·햇수 공제</th>${rows.map((r) => `<td>${r.state.rate ? `${Math.round(r.state.rate * 100)}% <small>(${won(r.state.cut)})</small>` : "–"}</td>`).join("")}</tr>` : ""}
      ${rows.some((r) => r.state.held > 0.5) ? `<tr class="soft"><th scope="row">상한에 걸려 안 내는 값</th>${rows.map((r) => `<td>${r.state.held > 0.5 ? won(r.state.held * r.state.times * 1.2) : "–"}</td>`).join("")}</tr>` : ""}
      </tbody></table>`;
  }

  /** 내 조건을 고치는 칸 */
  function form() {
    const box = $(".tax-form"), c = store.own.find((x) => x.id === editing);
    if (!c) return void (box.innerHTML = "");
    const seg = (name, options, now) => `<div class="seg-group" role="group">${options.map(([v, t]) => `<button type="button" class="seg-btn ${v === now ? "active" : ""}" aria-pressed="${v === now}" data-set="${name}" data-to="${v}">${t}</button>`).join("")}</div>`;
    const number = (name, label, unit) => `<label class="tax-field">${label}<input inputmode="numeric" autocomplete="off" enterkeyhint="done" data-num="${name}" value="${c[name]}">${unit}</label>`;
    box.innerHTML = `
      <label class="tax-line"><span>이름</span><input class="tax-name" maxlength="12" autocomplete="off" enterkeyhint="done" value="${esc(c.name)}" placeholder="${esc(nameOf({ ...c, name: "" }))}"></label>
      <div class="tax-line"><span>내가 사는 곳</span>${seg("live", [["here", "이 집"], ["other", "다른 내 집"], ["rent", "세 든 집"]], c.live)}</div>
      ${c.others.length ? "" : `<div class="tax-line"><span>명의</span>${seg("joint", [["no", "단독"], ["yes", "부부 반씩"]], c.joint ? "yes" : "no")}</div>`}
      <div class="tax-line"><span>2026년 6월 기준<small>60세부터, 5년부터 공제</small></span></div>
      <div class="tax-nums">${number("age", "나이", "세")}${number("owned", "가진 지", "년")}${number("lived", "산 지", "년")}</div>
      <div class="tax-line"><span>다른 내 집<small>2026년 공시가격</small></span>${c.others.length < MOST_OTHERS ? `<button type="button" class="btn-soft" data-do="more">+ 집 추가</button>` : ""}</div>
      ${c.others.map((p, i) => `<div class="tax-other"><span>${i + 2}번째 집${i === 0 && c.live === "other" ? " (사는 집)" : ""}</span><span class="tax-field"><input inputmode="decimal" autocomplete="off" enterkeyhint="done" data-other="${i}" aria-label="${i + 2}번째 집의 공시가격, 억" value="${parseFloat((p / 10000).toFixed(4))}">억</span><button type="button" class="btn-soft" data-drop="${i}" aria-label="${i + 2}번째 집 빼기">빼기</button></div>`).join("")}
      <div class="tax-done"><button type="button" class="btn-soft" data-do="forget">이 조건 지우기</button><button type="button" class="offer-save" data-do="done">완료</button></div>`;
    const changed = (again) => { save(); if (again) form(); paint(); };
    box.querySelector(".tax-name").addEventListener("input", (e) => { c.name = e.target.value.trim(); changed(); });
    box.querySelectorAll("[data-num]").forEach((i) => i.addEventListener("input", () => { c[i.dataset.num] = clamp(parseInt(i.value, 10) || 0, 0, 120); changed(); }));
    box.querySelectorAll("[data-other]").forEach((i) => i.addEventListener("input", () => { const p = manwon(i.value); if (p) { c.others[i.dataset.other] = p; changed(); } }));
    box.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const { set, to, drop } = b.dataset;
      if (set === "joint") c.joint = to === "yes";
      if (set === "live") { c.live = to; if (to === "other" && !c.others.length) c.others.push(100000); }
      if (drop != null) { c.others.splice(Number(drop), 1); if (!c.others.length && c.live === "other") c.live = "rent"; }
      if (b.dataset.do === "more") c.others.push(100000);
      if (b.dataset.do === "forget") store.own = store.own.filter((x) => x !== c);
      if (b.dataset.do === "forget" || b.dataset.do === "done") editing = null;
      if (c.others.length) c.joint = false; // 공동명의는 한 채일 때만 셈한다
      changed(true);
    };
  }

  // 다른 단지에서 고친 조건도 여기에 보이게
  el.refresh = () => {
    if (!base) return;
    if (!store.own.some((c) => c.id === editing)) editing = null;
    form();
    paint();
  };
  start();
  return el;
}

const dot = (c) => `<i class="tax-dot" style="background:${COLORS[c.slot]}"></i>`;

/** 이름을 적지 않은 조건은 내용으로 부른다 */
function nameOf(c) {
  if (c.name) return c.name;
  const homes = 1 + c.others.length, where = c.live === "here" ? "실거주" : "세 줌";
  return `${homes}주택 ${where}${c.joint ? " 공동" : ""}${homes === 1 && c.age >= 60 ? ` ${c.age}세` : ""}`;
}

/** 해마다의 막대. 고른 해에만 숫자를 적고 나머지는 표가 말한다 */
function chart(all, year, esc) {
  const W = 376, H = 168, LEFT = 4, RIGHT = 4, TOP = 24, FLOOR = 142;
  const most = Math.max(...all.flatMap((c) => c.years.map((r) => r.total)), 1), slot = (W - LEFT - RIGHT) / YEARS.length;
  const wide = Math.min(24, (slot - 14 - (all.length - 1) * 2) / all.length), high = (v) => Math.max(2, (v / most) * (FLOOR - TOP));
  const bars = YEARS.map((y, i) => {
    const from = LEFT + i * slot, start = from + (slot - (wide * all.length + 2 * (all.length - 1))) / 2, on = y === year;
    return `<g data-year="${y}" class="tax-year">
      <rect x="${from.toFixed(1)}" y="2" width="${slot.toFixed(1)}" height="${H - 4}" rx="8" fill="${on ? "#F1F5F9" : "transparent"}" />
      ${all.map((c, k) => {
        if (!c.years[i].total) return "";
        const v = c.years[i].total, h = high(v), x = start + k * (wide + 2), r = Math.min(4, h, wide / 2);
        return `<path d="M${x.toFixed(1)},${FLOOR}v${(-(h - r)).toFixed(1)}q0,${-r} ${r},${-r}h${(wide - 2 * r).toFixed(1)}q${r},0 ${r},${r}v${(h - r).toFixed(1)}z" fill="${COLORS[c.slot]}"><title>${y}년 ${esc(c.label)} ${won(v)}만원</title></path>
          ${on && all.length <= 2 ? `<text x="${(x + wide / 2 + (all.length === 2 ? (k ? 3 : -3) : 0)).toFixed(1)}" y="${(FLOOR - h - 5).toFixed(1)}" text-anchor="${k ? "start" : "end"}" dx="${k ? -wide / 2 : wide / 2}" font-size="11" font-weight="800" fill="#0F172A" class="num">${won(v)}</text>` : ""}`;
      }).join("")}
      <text x="${(from + slot / 2).toFixed(1)}" y="${H - 9}" text-anchor="middle" font-size="12" font-weight="${on ? 800 : 600}" fill="${on ? "#0F172A" : "#64748B"}" class="num">${y}</text></g>`;
  }).join("");
  return `<div class="tax-legend">${all.map((c) => `<span>${dot(c)}${esc(c.label)}</span>`).join("")}</div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${FIRST_YEAR}년부터 ${LAST_YEAR}년까지 해마다 내는 보유세. 아래 표에 같은 숫자가 있습니다">
      ${bars}<line x1="${LEFT}" x2="${W - RIGHT}" y1="${FLOOR}" y2="${FLOOR}" stroke="#CBD5E1" />
    </svg>`;
}
