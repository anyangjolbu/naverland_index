// 네이버 같은 매물 사이트에서 눈으로 본 최저 호가를 적는 줄. 관심 탭에는 단지마다, 단지 창에는 하나가 있다.
//
// 네이버를 다녀오는 동안 화면이 다시 그려지거나 아예 새로 열려도 적던 값이 남아야 한다. 그래서 줄은 한 번 만들어 계속 쓰고,
// 적던 값은 이 방문 동안 기억해 둔다. 적는 중에는 줄의 차례도 바꾸지 않는다.

const DRAFTS = "offers.drafts", AWAY = "offers.away";
const BACK_WITHIN = 30 * 60000; // 네이버에서 이 안에 돌아오면 적던 곳을 다시 편다

const session = {
  get(key) { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* 이번에만 기억하지 못한다 */ } },
};
const drafts = session.get(DRAFTS) || {};
const keyOf = (l) => `${l.complex_no}:${l.area_band}`;
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜
const day = (date) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
const naver = (no) => `https://fin.land.naver.com/complexes/${encodeURIComponent(no)}`;
const sameTab = () => matchMedia("(pointer: fine)").matches; // PC에서는 탭 하나를 계속 쓴다

/** 적은 글을 만원으로. "22.8", "22억 8,000", "228000" 을 모두 알아듣는다. 모르면 null */
export function manwon(text) {
  const t = String(text).replace(/[\s,]/g, "");
  const parts = t.match(/^(\d+)억(\d{1,4})만?원?$/);
  if (parts) return Number(parts[1]) * 10000 + Number(parts[2]);
  const whole = t.match(/^(\d+(?:\.\d+)?)억?원?$/);
  if (!whole) return null;
  const n = Number(whole[1]);
  return Math.round(n < 1000 ? n * 10000 : n) || null;
}

/** 관심 탭에서 네이버를 보러 나갔다가 화면이 새로 열렸으면, 나갈 때의 { region, area } */
export function wasNoting() {
  const away = session.get(AWAY);
  session.set(AWAY, null);
  return away && Date.now() - away.at < BACK_WITHIN ? away : null;
}

const send = (l, method, query, body) => fetch(`/api/offers/${encodeURIComponent(l.complex_no)}${query}`, {
  method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body),
});

/** 한 단지의 줄. ctx: { eok, esc, onChange(), onNext(row), here()? } here 는 돌아올 자리다 */
function createRow(first, ctx) {
  const { eok, esc } = ctx, key = keyOf(first);
  let l = first, open = false, sure = false;
  const el = document.createElement("form");
  el.className = "offer";
  el.noValidate = true;
  el.innerHTML = `
    <div class="offer-top"><b class="offer-name"></b>
      <a class="btn-soft" href="${naver(first.complex_no)}" ${sameTab() ? `target="naver-land"` : `target="_blank" rel="noopener"`} referrerpolicy="no-referrer">네이버 ↗</a></div>
    <p class="offer-last num" aria-live="polite"></p>
    <div class="offer-line num">
      <label><input class="offer-price" inputmode="decimal" autocomplete="off" enterkeyhint="next" aria-label="최저 호가, 억"><span>억</span></label>
      <label><input class="offer-count" inputmode="numeric" autocomplete="off" enterkeyhint="done" aria-label="매물 수"><span>건</span></label>
      <div class="seg-group" role="group" aria-label="층">${["저", "중", "고"].map((f) => `<button type="button" class="seg-btn" data-floor="${f}">${f}</button>`).join("")}</div>
      <button class="offer-save">저장</button>
    </div>
    <div class="offer-done"><button type="button" class="btn-soft" data-do="edit">고치기</button><button type="button" class="btn-soft" data-do="forget">지우기</button></div>`;
  const $ = (q) => el.querySelector(q);
  const price = $(".offer-price"), count = $(".offer-count"), last = $(".offer-last"), save = $(".offer-save");
  const floors = [...el.querySelectorAll("[data-floor]")];
  let floor = null;

  const say = (html, tone = "") => { last.innerHTML = html; last.dataset.tone = tone; };
  const against = (p, brief) => { // 마지막 실거래와 견준 값. 적는 동안 바로 보인다
    if (!l.last_deal) return "";
    const gap = (p / l.last_deal.price - 1) * 100;
    return `<span class="${gap < 0 ? "gap-down" : "gap-up"}">실거래${brief ? "" : ` ${esc(eok(l.last_deal.price))}`}보다 ${gap < 0 ? "▼" : "▲"}${Math.abs(gap).toFixed(1)}%</span>`;
  };
  const past = () => `${l.seen_on ? `${day(l.seen_on)} ` : ""}최저 ${esc(eok(l.price))} · ${l.total_count}건`;
  const noted = () => l.by_hand === today();

  function paint() {
    const done = noted() && !open;
    el.classList.toggle("done", done);
    $(".offer-name").textContent = l.name;
    floors.forEach((b) => { b.classList.toggle("active", b.dataset.floor === floor); b.setAttribute("aria-pressed", String(b.dataset.floor === floor)); });
    price.placeholder = parseFloat((l.price / 10000).toFixed(2));
    count.placeholder = l.total_count;
    if (done) return say(`✓ 오늘 <b>${esc(eok(l.price))}</b> · ${l.total_count}건${l.floor_type ? ` · ${esc(l.floor_type)}` : ""} ${against(l.price, true)}`, "done");
    const p = manwon(price.value);
    say(p ? `<b>${esc(eok(p))}</b> ${against(p)}` : past());
  }
  function keep() {
    sure = false;
    save.textContent = "저장";
    if (price.value || count.value || floor) drafts[key] = [price.value, count.value, floor, open];
    else delete drafts[key];
    session.set(DRAFTS, drafts);
    paint();
  }
  function clear() {
    price.value = count.value = "";
    floor = null;
    open = false;
    keep();
  }

  async function submit() {
    const p = manwon(price.value), n = Number(count.value.replace(/[\s,건]/g, ""));
    if (!p) return price.focus(), say("최저 호가를 억 단위로 적어 주세요. 예: 22.8", "bad");
    if (!Number.isInteger(n) || n < 1) return count.focus(), count.value && say("매물 수를 숫자로 적어 주세요.", "bad");
    save.disabled = true;
    try {
      const r = await send(l, "PUT", "", { area: l.area_band, price: p, count: n, floor, sure });
      const answer = await r.json().catch(() => ({}));
      if (!r.ok) {
        sure = r.status === 409; // 지난 값과 많이 다르면 한 번 더 눌러야 들어간다
        if (sure) save.textContent = "맞아요";
        return say(esc(answer.detail || "저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요."), "bad");
      }
      Object.assign(l, { price: p, total_count: n, by_hand: answer.noted_at.slice(0, 10), seen_on: answer.noted_at.slice(0, 10), floor_type: floor && `${floor}층` });
      clear();
      ctx.onNext(el);
      ctx.onChange();
    } catch {
      say("인터넷이 끊겨 저장하지 못했습니다. 적은 값은 남아 있습니다.", "bad");
    } finally {
      save.disabled = false;
    }
  }

  el.addEventListener("submit", (e) => { e.preventDefault(); if (!save.disabled) submit(); });
  price.addEventListener("input", keep);
  count.addEventListener("input", keep);
  floors.forEach((b) => b.addEventListener("click", () => { floor = floor === b.dataset.floor ? null : b.dataset.floor; keep(); }));
  $("a").addEventListener("click", () => ctx.here && session.set(AWAY, { ...ctx.here(), at: Date.now() }));
  $("[data-do=edit]").addEventListener("click", () => {
    open = true;
    price.value = parseFloat((l.price / 10000).toFixed(4));
    count.value = l.total_count;
    floor = l.floor_type?.[0] || null;
    keep();
    price.focus();
  });
  $("[data-do=forget]").addEventListener("click", async () => {
    try { await send(l, "DELETE", `?area=${l.area_band}`); } catch { return say("인터넷이 끊겨 지우지 못했습니다.", "bad"); }
    ctx.onChange();
  });

  [price.value, count.value, floor, open] = drafts[key] || ["", "", null, false];
  el.update = (now) => { l = now; paint(); };
  el.isDone = () => noted() && !open;
  el.focusFirst = () => price.focus();
  paint();
  return el;
}

/** 단지 창에 넣을 한 줄 */
export const offerRow = (l, ctx) => createRow(l, { onNext() {}, ...ctx });

const rows = new Map();
let shown = "";

/**
 * 관심 탭의 적는 칸. ctx: { items(적을 단지), area, extra(TOP 10도 함께 적는지), onExtra(on), eok, esc, onChange(), here() }
 */
export function renderOffers(root, ctx) {
  if (!root.firstChild) {
    root.innerHTML = `<div class="offers card-soft">
      <div class="offers-head"><h3>네이버에서 보고 적기</h3><span class="section-pill num"></span></div>
      <p class="offers-how"></p><div class="offers-list"></div>
      <label class="offers-extra"><input type="checkbox"> 싸게 팔린 TOP 10도 함께 적기</label></div>`;
    root.querySelector(".offers-extra input").addEventListener("change", (e) => root.onExtra(e.target.checked));
  }
  root.onExtra = ctx.onExtra;
  const list = root.querySelector(".offers-list");
  const typing = list.contains(document.activeElement);
  const onNext = (from) => {
    const all = [...list.children], at = all.indexOf(from);
    [...all.slice(at + 1), ...all.slice(0, at)].find((r) => !r.isDone())?.focusFirst();
  };
  const own = ctx.items.map((l) => {
    const key = keyOf(l);
    if (!rows.has(key)) rows.set(key, createRow(l, { eok: ctx.eok, esc: ctx.esc, onChange: ctx.onChange, here: ctx.here, onNext }));
    const el = rows.get(key);
    el.update(l);
    return { key, el, l };
  });
  // 오늘 적지 않은 곳이 먼저, 그 안에서는 오래 안 본 곳이 먼저
  own.sort((a, b) => a.el.isDone() - b.el.isDone() || String(a.l.seen_on || "").localeCompare(String(b.l.seen_on || "")) || a.l.rank - b.l.rank);
  const set = own.map((o) => o.key).sort().join();
  if (!typing || set !== shown) list.replaceChildren(...own.map((o) => o.el));
  shown = set;

  const done = own.filter((o) => o.el.isDone()).length;
  root.querySelector(".section-pill").textContent = own.length ? `오늘 ${done}/${own.length}` : "";
  root.querySelector(".offers-how").textContent = own.length
    ? `네이버를 열어 ${ctx.area}㎡대 매매의 최저가와 매물 수만 적으면 급매 계산과 트랜드에 바로 들어갑니다.`
    : "아래를 켜거나, 단지의 ☆를 눌러 적을 단지를 고르세요.";
  root.querySelector(".offers-extra input").checked = ctx.extra;
}
