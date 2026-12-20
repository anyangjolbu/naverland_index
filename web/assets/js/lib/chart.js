// Time-series chart in plain SVG: one y-axis, crosshair with tooltip, arrow-key access, table twin.
//
//   const chart = timeChart(host, {
//     label: "중위 최저호가",                          accessible name
//     height: 300,
//     tick: (v) => …, value: (v) => …,               axis text and tooltip text
//     series: [
//       { type: "band", name: "가운데 50%", points: [{ date, low, high }] },
//       { type: "line", name: "중위값", points: [{ date, value }] },      the first line is the primary one
//       { type: "line", name: "시세", muted: true, step: true, points: […] },
//       { type: "dots", name: "실거래", points: [{ date, value, note }] },
//     ],
//     breaks: [{ date, label }],                     dashed marker for a change in method
//   });
//   chart.update({ series });  chart.destroy();
//
//   sparkline([int | null, …])                       small svg, coloured by direction

import { h } from "./dom.js";
import { num, shortDate } from "./format.js";

const DAY = 86_400_000;
const PAD = { top: 18, right: 62, bottom: 28, left: 6 };
const toTime = (date) => Date.parse(date.length === 7 ? `${date}-01` : date);

export function timeChart(host, initial) {
  let opts = initial;
  let model = null;
  let layer = null; // crosshair group

  const legend = h("div", { class: "chart-legend" });
  const plot = h("div", { class: "chart-plot" });
  const tip = h("div", { class: "chart-tip", hidden: true });
  const table = h("details", { class: "chart-table", onToggle: () => table.open && drawTable() }, h("summary", {}, "표로 보기"));
  host.replaceChildren(h("figure", { class: "chart" }, legend, h("div", { class: "chart-frame" }, plot, tip), table));

  const observer = new ResizeObserver(draw);
  observer.observe(plot);
  draw();

  function draw() {
    const height = opts.height ?? 280;
    plot.style.height = `${height}px`;
    tip.hidden = true;
    legend.hidden = opts.series.length < 2;
    legend.replaceChildren(...opts.series.map((s) => h("span", {}, keyMark(s), s.name)));
    const width = plot.clientWidth;
    if (!width) return;
    model = layout(opts, width, height);
    table.hidden = !model;
    if (!model) {
      plot.replaceChildren(h("div", { class: "state" }, "아직 표시할 기록이 없습니다"));
      return;
    }
    plot.replaceChildren(render(model, opts, width, height));
    if (table.open) drawTable();
  }

  function render(m, o, width, height) {
    const right = width - PAD.right;
    const primary = m.series.find((s) => s.type === "line" && !s.muted);
    const last = primary?.points.findLast((p) => p.value != null);
    const lastY = last && m.y(last.value);

    const grid = m.yTicks.map((v) => [
      h("line", { class: "grid-line", x1: PAD.left, x2: right, y1: m.y(v), y2: m.y(v) }),
      !(Math.abs(m.y(v) - lastY) < 15) && h("text", { x: right + 12, y: m.y(v) + 4 }, (o.tick ?? num)(v)),
    ]);
    const axis = m.xTicks.map((t) => h("text", { x: t.x, y: height - 8, "text-anchor": t.anchor }, t.label));

    const marks = m.series.map((s) => {
      if (s.type === "band") return h("path", { class: "band", d: bandPath(s.points, m) });
      if (s.type === "dots") return s.points.map((p) => h("circle", { class: "dot", cx: m.x(p.t), cy: m.y(p.value), r: 4.5 }));
      return h("path", { class: ["line", s.muted && "muted"], d: linePath(s, m) });
    });

    const breaks = (o.breaks ?? []).map((b) => ({ ...b, x: m.x(toTime(b.date)) })).filter((b) => b.x > PAD.left && b.x <= right).map((b) => {
      const flip = b.x > width / 2;
      return [
        h("line", { class: "break", x1: b.x, x2: b.x, y1: PAD.top - 6, y2: height - PAD.bottom }),
        h("text", { class: "break-label", x: b.x + (flip ? -8 : 8), y: PAD.top + 4, "text-anchor": flip ? "end" : "start" }, b.label),
      ];
    });

    const tag = last && (o.tick ?? num)(last.value);
    const tagWidth = tag && tag.length * 7 + 14;
    const end = last && [
      h("circle", { class: "end-dot", cx: m.x(last.t), cy: lastY, r: 5 }),
      h("g", { class: "tag" },
        h("rect", { x: right + 5, y: lastY - 11, width: tagWidth, height: 22, rx: 6 }),
        h("text", { x: right + 5 + tagWidth / 2, y: lastY + 4, "text-anchor": "middle" }, tag)),
    ];

    layer = h("g");
    const summary = last ? ` 최근 값 ${(o.value ?? num)(last.value)}.` : "";
    return h("svg", {
      width, height, viewBox: `0 0 ${width} ${height}`, role: "img", tabindex: "0",
      "aria-label": `${o.label}. ${shortDate(m.dates[0])}부터 ${shortDate(m.dates.at(-1))}까지.${summary} 좌우 화살표로 날짜별 값을 볼 수 있습니다.`,
      onPointermove: (e) => show(nearest(m.times, m.timeAt(e.clientX - plot.getBoundingClientRect().left))),
      onPointerleave: hide,
      onBlur: hide,
      onKeydown: (e) => {
        const at = m.cursor ?? m.times.length;
        const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: m.times.length - 1 }[e.key];
        if (e.key === "Escape") hide();
        if (to === undefined) return;
        e.preventDefault();
        show(Math.max(0, Math.min(m.times.length - 1, to)));
      },
    }, grid, axis, marks, breaks, end, layer);
  }

  function show(index) {
    const m = model;
    m.cursor = index;
    const t = m.times[index];
    const x = m.x(t);
    const rows = m.series.map((s) => [s, valueAt(s, t)]).filter(([, p]) => p);
    layer.replaceChildren(
      h("line", { class: "cross", x1: x, x2: x, y1: PAD.top, y2: m.height - PAD.bottom }),
      ...rows.filter(([s]) => s.type === "line").map(([, p]) => h("circle", { class: "end-dot", cx: x, cy: m.y(p.value), r: 4.5 })));
    tip.replaceChildren(
      h("time", {}, shortDate(m.dates[index])),
      ...rows.map(([s, p]) => h("div", {}, h("span", { class: "key" }, keyMark(s), s.name), h("strong", {}, readout(s, p)))));
    tip.hidden = false;
    const w = tip.offsetWidth;
    tip.style.transform = `translateX(${Math.max(0, x + 14 + w > m.width ? x - 14 - w : x + 14)}px)`;
  }

  function hide() {
    if (model) model.cursor = null;
    layer?.replaceChildren();
    tip.hidden = true;
  }

  function readout(s, p) {
    const value = opts.value ?? num;
    if (s.type === "band") return `${value(p.low)} ~ ${value(p.high)}`;
    if (s.type === "dots" && p.more) return `${value(p.value)} 외 ${p.more}건`;
    return value(p.value) + (p.note ? ` · ${p.note}` : "");
  }

  function drawTable() {
    const rows = model.times.map((t, i) =>
      h("tr", {}, h("td", {}, shortDate(model.dates[i])), model.series.map((s) => {
        const p = valueAt(s, t, true);
        return h("td", { class: "r" }, p ? readout(s, p) : "");
      })));
    table.replaceChildren(table.firstElementChild, h("div", { class: "chart-table-scroll", tabindex: "0", role: "region", "aria-label": `${opts.label} 표` },
      h("table", { class: "table" },
        h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "날짜"), model.series.map((s) => h("th", { scope: "col", class: "r" }, s.name)))),
        h("tbody", {}, rows.reverse()))));
  }

  return {
    update(next) {
      opts = { ...opts, ...next };
      draw();
    },
    destroy() {
      observer.disconnect();
      host.replaceChildren();
    },
  };
}

// ── geometry ───────────────────────────────────────────────────────────────

function layout(opts, width, height) {
  const series = opts.series.map((s) => ({
    ...s,
    points: s.points.filter((p) => s.type === "line" || (s.type === "band" ? p.low != null && p.high != null : p.value != null))
      .map((p) => ({ ...p, t: toTime(p.date) })),
  }));
  const byTime = new Map(series.flatMap((s) => s.points.map((p) => [p.t, p.date])));
  const times = [...byTime.keys()].sort((a, b) => a - b);
  const values = series.flatMap((s) => s.points.flatMap((p) => (s.type === "band" ? [p.low, p.high] : [p.value]))).filter((v) => v != null);
  if (!values.length) return null;

  const [t0, t1] = [times[0], times.at(-1)];
  let lo = values.reduce((a, b) => Math.min(a, b));
  let hi = values.reduce((a, b) => Math.max(a, b));
  const room = (hi - lo || Math.abs(hi) * 0.02 || 1) * 0.1;
  lo -= room;
  hi += room;

  const inner = width - PAD.left - PAD.right;
  const x = (t) => PAD.left + (t1 === t0 ? 0.5 : (t - t0) / (t1 - t0)) * inner;
  const y = (v) => PAD.top + (1 - (v - lo) / (hi - lo)) * (height - PAD.top - PAD.bottom);
  return {
    series, times, width, height, x, y,
    dates: times.map((t) => byTime.get(t)),
    timeAt: (px) => t0 + ((px - PAD.left) / inner) * (t1 - t0),
    yTicks: niceTicks(lo, hi, height < 200 ? 3 : 5),
    xTicks: dateTicks(t0, t1, Math.max(2, Math.floor(inner / 60))).map((t) => {
      const px = x(t.t);
      return { label: t.label, x: px, anchor: px < 24 ? "start" : "middle" };
    }),
  };
}

function niceTicks(lo, hi, count) {
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const ticks = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
  return ticks;
}

function dateTicks(t0, t1, max) {
  const ticks = [];
  const days = (t1 - t0) / DAY;
  if (days <= 62) {
    const step = Math.max(1, Math.ceil((days + 1) / max));
    for (let t = t1; t >= t0; t -= step * DAY) {
      const d = new Date(t);
      ticks.unshift({ t, label: `${d.getUTCMonth() + 1}.${d.getUTCDate()}` });
    }
    return ticks;
  }
  const start = new Date(t0);
  const step = [1, 2, 3, 6, 12, 24, 36, 60].find((s) => days / 30.4 / s <= max) ?? 120;
  for (let i = 1; ; i++) {
    const t = Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1);
    if (t > t1) return ticks;
    const d = new Date(t);
    const months = d.getUTCFullYear() * 12 + d.getUTCMonth();
    if (months % step) continue;
    ticks.push({ t, label: d.getUTCMonth() === 0 ? `${d.getUTCFullYear()}년` : `${d.getUTCMonth() + 1}월` });
  }
}

function linePath(s, { x, y }) {
  let d = "";
  let pen = false;
  for (const p of s.points) {
    if (p.value == null) pen = false;
    else {
      const [px, py] = [x(p.t).toFixed(1), y(p.value).toFixed(1)];
      d += !pen ? `M${px} ${py}` : s.step ? `H${px}V${py}` : `L${px} ${py}`;
      pen = true;
    }
  }
  return d;
}

function bandPath(points, { x, y }) {
  const side = (key, list) => list.map((p) => `${x(p.t).toFixed(1)} ${y(p[key]).toFixed(1)}`).join("L");
  return points.length ? `M${side("high", points)}L${side("low", points.toReversed())}Z` : "";
}

function nearest(times, t) {
  let lo = 0;
  let hi = times.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (times[mid] < t) lo = mid;
    else hi = mid;
  }
  return t - times[lo] <= times[hi] - t ? lo : hi;
}

/** Lines and bands hold their last value; dots only answer for their own day. */
function valueAt(s, t, exact = s.type === "dots") {
  if (exact) {
    const hits = s.points.filter((p) => p.t === t && (s.type === "band" || p.value != null));
    return hits.length ? { ...hits[0], more: hits.length - 1 } : null;
  }
  const p = s.points.findLast((q) => q.t <= t);
  return p && (s.type === "band" || p.value != null) ? p : null;
}

const keyMark = (s) => h("i", { class: ["key-mark", s.type !== "line" && s.type, s.muted && "muted"] });

export function sparkline(values, { width = 96, height = 28 } = {}) {
  const known = values.filter((v) => v != null);
  if (known.length < 2) return h("span", { class: "muted", "aria-hidden": "true" }, "–");
  const lo = Math.min(...known);
  const span = Math.max(...known) - lo;
  const x = (i) => 1 + (i / (values.length - 1)) * (width - 2);
  const y = (v) => (span ? 2 + (1 - (v - lo) / span) * (height - 4) : height / 2);
  let d = "";
  values.forEach((v, i) => {
    if (v != null) d += `${d && values[i - 1] != null ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
  });
  const change = known.at(-1) - known[0];
  return h("svg", { class: ["spark", change > 0 && "up", change < 0 && "down"], width, height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": "true" }, h("path", { d }));
}
