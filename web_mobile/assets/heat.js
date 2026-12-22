// 히트맵: 증시 히트맵처럼 핵심 단지를 구별로 묶어 칸으로 채운다. 위치가 아니라 크기와 색으로 읽는 그림이다.
//   크기  단지 규모(세대수×호가). 작은 단지도 이름이 읽히도록 차이를 줄여서 그린다
//   색    기준 가격과의 차이. 파랑은 기준보다 싸고 빨강은 비싸며, 진할수록 차이가 크다
// 처음에는 구마다 큰 단지만 보이고, 구 이름을 누르면 그 구의 단지가 모두 나온다.

import { covidGap, gapText, topGap } from "./gap.js?v=20261222c";
import { HEAD, layGroups, layTiles, waysToWrite } from "./treemap.js?v=20261223b";

/** 가장 싼 호가가 한 달 사이 몇 % 움직였는지. 흐름 자료는 15일 간격이다. */
function monthChange(l) {
  const offer = l.trend?.offer || [];
  const now = offer[offer.length - 1], before = offer[offer.length - 3];
  return now && before ? (now / before - 1) * 100 : null;
}

// low 와 high 에서 색이 가장 진하다
const METRICS = {
  top: { label: "최고가 대비", of: topGap, low: -20, high: 20, base: "2020년 이후 실거래 최고가" },
  covid: { label: "코로나 고점 대비", of: covidGap, low: -20, high: 60, base: "2020~22년 실거래 최고가" },
  month: { label: "한 달 변동", of: monthChange, low: -8, high: 8, base: "한 달 전 최저호가" },
};

const SQUASH = 0.6; // 규모의 이 거듭제곱이 칸의 넓이다
const MAX_GROUPS = 12;
const REST = "그 외";

// ---- 색 ----
const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const COLD = ["#E3E8F0", "#BCD0F7", "#7FA6F2", "#3F74E6", "#1B46BE"].map(rgb);
const HOT = ["#E3E8F0", "#F9C6CC", "#F08A98", "#DE3F58", "#AE0F32"].map(rgb);

function shade({ low, high }, value) {
  const ramp = value < 0 ? COLD : HOT;
  const at = Math.min(1, value / (value < 0 ? low : high)) * (ramp.length - 1);
  const i = Math.min(ramp.length - 2, Math.floor(at));
  return ramp[i].map((c, k) => Math.round(c + (ramp[i + 1][k] - c) * (at - i)));
}

const brightness = ([r, g, b]) => 0.2126 * (r / 255) ** 2.2 + 0.7152 * (g / 255) ** 2.2 + 0.0722 * (b / 255) ** 2.2;

/** 값의 바탕색과, 그 위에서 더 또렷한 글자색. 값이 없으면 회색 */
function paint(metric, value) {
  if (value == null) return "background:#CBD5E1;color:#334155";
  const color = shade(metric, value);
  return `background:rgb(${color});color:${brightness(color) < 0.25 ? "#FFFFFF" : "#0F172A"}`;
}

function scaleHTML(metric) {
  const { low, high } = metric;
  const steps = Array.from({ length: 13 }, (_, i) => `rgb(${shade(metric, low + ((high - low) * i) / 12)})`);
  return `▼${-low}%<i style="background:linear-gradient(90deg,${steps.join(",")})"><em style="left:${((-low / (high - low)) * 100).toFixed(1)}%">0</em></i>▲${high}%`;
}

// ---- 구 ----
/** 규모로 무게를 둔 중간값. 칸 넓이의 절반은 이보다 높고 절반은 낮아서, 눈에 보이는 색과 맞는다. */
function middleOf(items) {
  const known = items.filter((i) => i.value != null).sort((a, b) => a.value - b.value);
  const half = known.reduce((sum, i) => sum + i.weight, 0) / 2;
  let sum = 0, low = null;
  for (const { value, weight } of known) {
    const at = sum + weight / 2; // 이 단지의 가운데가 놓이는 자리. 절반이 두 단지 사이면 그만큼 나눠 읽는다
    if (at >= half) return low ? low.value + ((value - low.value) * (half - low.at)) / (at - low.at) : value;
    low = { value, at };
    sum += weight;
  }
  return null;
}

/** 규모가 큰 구부터. 구가 너무 많으면(경기) 작은 구들을 한데 모아 맨 뒤에 둔다. */
function groupUp(items, shortDistrict) {
  const found = new Map();
  for (const item of items) {
    const { district } = item.l;
    if (!found.has(district)) found.set(district, { name: district, label: shortDistrict(district), items: [], weight: 0 });
    const g = found.get(district);
    g.items.push(item);
    g.weight += item.weight;
  }
  let groups = [...found.values()].sort((a, b) => b.weight - a.weight);
  if (groups.length > MAX_GROUPS) {
    const big = groups.filter((g) => g.items.length > 2).slice(0, MAX_GROUPS - 1);
    groups = [...big, { name: REST, label: REST, items: groups.filter((g) => !big.includes(g)).flatMap((g) => g.items) }];
  }
  for (const g of groups) {
    g.items.sort((a, b) => b.weight - a.weight);
    g.count = g.items.length;
    g.middle = middleOf(g.items);
  }
  return groups;
}

// ---- 화면 ----
const view = { metric: null, group: null };
let shown = null; // 지금 그려 둔 것: { root, ctx, w, h }
let places = new Map(); // 전체 화면에서 구마다의 자리. 확대할 때 그 자리에서 커진다

const resized = new ResizeObserver(() => {
  const board = shown.root.querySelector(".heat-board");
  if (board?.clientWidth && (board.clientWidth !== shown.w || board.clientHeight !== shown.h)) renderHeat(shown.root, shown.ctx);
});

// 글꼴이 늦게 오면 이름의 너비가 달라진다
document.fonts?.addEventListener("loadingdone", () => { if (shown?.root.clientWidth) renderHeat(shown.root, shown.ctx); });

/** 칸과 구 이름에 쓰는 짧은 값. 10% 부터는 소수점을 뗀다. */
const brief = (value) => gapText(value, Math.abs(value) < 9.95 ? 1 : 0);
const tone = (value) => (value == null ? "" : value < 0 ? "gap-down" : "gap-up");
const css = ({ x, y, w, h }) => `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`;

function tileHTML({ l, value, at, lines, size, price }, metric, { esc, eok }) {
  return `<button data-heat-no="${esc(l.complex_no)}" class="heat-tile" aria-label="${esc(`${l.name} ${metric.label} ${gapText(value)}, 호가 ${eok(l.price)}`)}"
    style="${paint(metric, value)};${css(at)};font-size:${size.toFixed(1)}px">${lines.map((t) => `<span>${esc(t)}</span>`).join("")}<b>${brief(value)}</b>${price ? `<small>${eok(l.price)}</small>` : ""}</button>`;
}

/** ctx: { listings, scope(범위 이름), shortDistrict, shortName, eok, esc, memory, emptyText, onOpen(complexNo) } */
export function renderHeat(root, ctx) {
  view.metric ??= METRICS[ctx.memory.get("heat-metric")] ? ctx.memory.get("heat-metric") : "top";
  const metric = METRICS[view.metric], { esc } = ctx;
  const items = ctx.listings.map((l) => ({
    l, value: metric.of(l), weight: ((l.households || 300) * l.price) ** SQUASH, ways: waysToWrite(l, ctx.shortName(l.name)),
  }));
  const groups = groupUp(items, ctx.shortDistrict);
  const open = groups.find((g) => g.name === view.group);
  if (!open) view.group = null;
  const middle = middleOf(items);

  root.innerHTML = `
    <div class="seg-group heat-metrics" role="group" aria-label="색으로 볼 값">
      ${Object.entries(METRICS).map(([id, m]) => `<button data-heat="${id}" class="seg-btn ${m === metric ? "active" : ""}" aria-pressed="${m === metric}">${m.label}</button>`).join("")}
    </div>
    ${open
      ? `<div class="heat-strip no-scrollbar" role="group" aria-label="구">
          <button data-heat-group="" class="dist-pill">‹ 전체</button>
          ${groups.map((g) => `<button data-heat-group="${esc(g.name)}" class="dist-pill ${g === open ? "active" : ""}" style="${paint(metric, g.middle)}">${esc(g.label)} ${brief(g.middle)}</button>`).join("")}
        </div>`
      : `<div class="heat-head">
          <p><b>${esc(ctx.scope)} ${items.length}단지 <span class="${tone(middle)}">${gapText(middle)}</span></b><br>큰 단지에 무게를 둔 중간값</p>
          <p>큰 칸 = 큰 단지<br>구 이름을 누르면 모든 단지</p>
        </div>`}
    <div class="heat-stage"><div class="heat-board"></div></div>
    <div class="heat-foot"><p>0% = ${metric.base}</p>
      <div class="heat-scale">${items.some((i) => i.value == null) ? `<i class="none"></i><span>기록 없음</span>` : ""}${scaleHTML(metric)}</div></div>`;

  const board = root.querySelector(".heat-board");
  const w = board.clientWidth, h = board.clientHeight;
  if (!items.length) {
    board.innerHTML = `<div class="card-soft empty-box">${esc(ctx.emptyText)}</div>`;
  } else if (open) {
    board.innerHTML = layTiles(open.items, w, h).map((t) => tileHTML(t, metric, ctx)).join("");
    const strip = root.querySelector(".heat-strip"), pill = strip.querySelector(".active");
    strip.scrollLeft = pill.offsetLeft - (strip.clientWidth - pill.offsetWidth) / 2;
  } else {
    const laid = layGroups(groups, w, h);
    places = new Map(laid.map((g) => [g.name, g.at]));
    board.innerHTML = laid.map((g) => `
      <button data-heat-group="${esc(g.name)}" class="heat-group" style="${css({ ...g.at, h: HEAD })};font-size:${g.size.toFixed(1)}px" aria-label="${esc(g.label)} ${metric.label} 중간값 ${gapText(g.middle)}, ${g.count}단지 모두 보기">
        <span>${esc(g.label)}</span><b class="${tone(g.middle)}">${brief(g.middle)}</b><i>${g.count}곳 ›</i></button>
      ${g.tiles.map((t) => tileHTML(t, metric, ctx)).join("")}`).join("");
  }

  if (!shown) {
    root.addEventListener("click", onClick);
    resized.observe(root);
  }
  shown = { root, ctx, w, h };
}

function onClick(e) {
  const { root, ctx } = shown;
  const { heat, heatGroup, heatNo } = e.target.closest("button")?.dataset ?? {};
  if (heatNo) ctx.onOpen(heatNo);
  else if (heat) {
    view.metric = heat;
    ctx.memory.set("heat-metric", heat);
    renderHeat(root, ctx);
  } else if (heatGroup != null) openGroup(heatGroup || null);
}

/** 한 구의 단지를 모두 펼친다. null 이면 전체로 돌아간다. */
export function openGroup(name) {
  const before = view.group;
  if (!shown || name === before) return;
  view.group = name;
  renderHeat(shown.root, shown.ctx);

  // 누른 구가 제자리에서 커지고, 돌아올 때는 제자리로 줄어든다
  const place = places.get(name ?? before);
  if (!place || (name && before) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const wide = shown.w / place.w, tall = shown.h / place.h;
  const from = name
    ? `translate(${place.x}px, ${place.y}px) scale(${1 / wide}, ${1 / tall})`
    : `scale(${wide}, ${tall}) translate(${-place.x}px, ${-place.y}px)`;
  shown.root.querySelector(".heat-board").animate([{ transform: from, opacity: 0.3 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
}
