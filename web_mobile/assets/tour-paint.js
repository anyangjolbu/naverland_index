// 3D 임장의 땅바닥 그림. 길, 잔디, 물을 위에서 본 지도로 그려 땅에 입힌다.
// 좌표는 단지 가운데에서 동쪽과 북쪽으로 몇 m 인지다.

import { behind, easel } from "./tour-tier.js?v=20261227bridge1";

// 앞 점과의 차이로 적힌 줄을 푼다. unit은 1m가 몇인지: 길에 그리는 것은 cm(100), 나머지는 10cm(10)
export function unpack(flat, unit = 10) {
  const out = [];
  for (let i = 0, x = 0, y = 0; i < flat.length; i += 2) {
    x += flat[i];
    y += flat[i + 1];
    out.push([x / unit, y / unit]);
  }
  return out;
}

const toward = (degrees) => [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)]; // 북쪽에서 잰 방위를 [동, 북]으로

// 길에 있는 것: 아스팔트의 윤곽, 횡단보도, 선, 울타리, 정류장, 가로등, 신호등, 차로
function streetOf(s) {
  const fine = (flat) => unpack(flat, 100), stand = (rows, name) => rows.map(([x, y, turn, ...more]) => ({ x, y, [name]: toward(turn), more }));
  return {
    tar: s.tar.map((p) => p.map(fine)),
    pave: s.pave.map((p) => p.map((ring) => unpack(ring))),
    walks: s.walks.map(([ax, ay, bx, by, half, light, yellow]) => ({ a: [ax, ay], b: [bx, by], half, light, yellow })),
    lines: s.lines.map(([color, wide, on, off, pts, gone = 0]) => ({ color, wide: wide / 100, on: on / 10, off: off / 10, pts: fine(pts), gone: gone / 10 })),
    bands: s.bands.map(([one, two]) => [fine(one), fine(two)]),
    marks: s.marks.map(([what, x, y, turn, size]) => ({ what, x, y, u: toward(turn), size })),
    guides: s.guides.map(fine), fences: s.fences.map(fine),
    isles: s.isles.map(([name, side, ax, ay, bx, by]) => ({ name, side, a: [ax, ay], b: [bx, by] })),
    lamps: stand(s.lamps, "n").map(({ more: [tall, arm], ...at }) => ({ ...at, tall, arm })),
    masts: stand(s.masts, "u").map(({ more: [light, group, arm, lanes], ...at }) => ({ ...at, light, group, arm, lanes })),
    posts: stand(s.posts, "n").map(({ more: [light, group], ...at }) => ({ ...at, light, group })),
    lights: s.lights.map(([name, x, y]) => ({ name, x, y })),
    stops: stand(s.stops, "u").map(({ more: [name], ...at }) => ({ ...at, name })),
    drives: s.drives.map(([bus, speed, share, pts, gates, deck = 0, part = [], edge = 0]) => ({ bus, speed, share, deck, edge, part: part.length ? { way: part[0] === -2 ? 0 : Math.max(-1, part[0]), low: part[0] === -2 || part[0] === -3, from: part[1] / 10, to: part[2] / 10, more: part[0] === -1 || part[0] > 0 ? null : part.slice(1).reduce((all, v, i) => { if (i % 2) all[all.length - 1].push(v / 10); else all.push([v / 10]); return all; }, []) } : null, pts: fine(pts), gates: gates.map(([at, light, group]) => ({ at: at / 10, light, group })) })),
    flyovers: (s.flyovers || []).map((f) => ({ ...f, line: fine(f.line), high: f.high, rise: f.rise.map((h) => h / 100) })),
    strolls: s.strolls.map((line) => unpack(line)),
    boards: stand(s.boards, "u").map(({ more: [lines], ...at }) => ({ ...at, lines })),
    bikes: s.bikes, gates: s.gates,
  };
}

export const CURB = 0.12; // 찻길이 보도보다 낮은 정도(m)

const COLOR = {
  city: "#9C978E", site: "#67734A", home: "#68744B", park: "#667249", wood: "#535F3D", garden: "#657549", school: "#B7A17C",
  works: "#A08A6D", pitch: "#4F7E50", playground: "#B0704A", parking: "#68696B", walk: "#A29B8F", asphalt: "#4B4C4E", cycle: "#8B5847",
};
const SOFT = new Set(["site", "home", "park", "wood", "garden"]);
const WILD = "rgb(20,0,255)"; // 숲 바닥. 풀이되, 옅은 빨강으로 가려 둔다
const ROOFED = "rgb(20,255,0)"; // 집이 선 자리. 집을 세우지 않는 먼 동네에서는 땅의 셰이더가 여기에 지붕을 띄운다(tour-land.js)
const DRIVE = { trunk: 2, motorway: 2, primary: 2, secondary: 2, tertiary: 1, residential: 1, unclassified: 1, trunk_link: 0, motorway_link: 0, primary_link: 0 };

function trace(ctx, rings) {
  ctx.beginPath();
  for (const ring of rings) {
    ring.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  }
}

function line(ctx, pts, width, color, dash) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash || []);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

// 단지 안팎의 도형을 한 번만 풀어 둔다
export function shapes(data) {
  const rings = (list) => list.map((w) => ({ ...w, ring: unpack(w.ring) }));
  const blocks = data.blocks.map((b) => ({ ...b, wings: rings(b.wings), crown: rings(b.crown) }));
  let turn = [1, 0], most = 0; // 단지가 놓인 방향: 가장 긴 벽을 따른다
  for (const { wings } of blocks) for (const { ring } of wings) ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long > most) { most = long; turn = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]; }
  });
  const dress = new Map(data.dress.map(([i, ...rest]) => [i, rest])); // 교회(5), 상가(6), 지붕만 있는 곳(7)과 따로 정해 둔 생김새
  return {
    blocks, turn,
    pools: (data.pools || []).map((p) => p.map((ring) => unpack(ring))), // 한강이 아닌 호수와 하천
    water: data.water.map((p) => p.map((ring) => unpack(ring))),
    areas: data.areas.map(([kind, polygons]) => [kind, polygons.map((p) => p.map((ring) => unpack(ring)))]),
    roads: data.roads.map(([kind, width, pts, level, oneway, lanes = 1, avenue = 0]) => ({ kind, width: width / 10, pts: unpack(pts), level, oneway, lanes, avenue })),
    street: streetOf(data.street), yard: data.yard,
    around: data.around.map(([ring, height, style, base, luck], i) => { const [use, look] = dress.get(i) || [0, 0]; return { ring: unpack(ring), height: height / 10, style: use || style, base: base / 10, look, luck: luck ?? i }; }),
    bridges: rings(data.bridges),
    ...Object.fromEntries(["decks", "brink"].map((key) => [key, (data[key] || []).map(([kind, half, pts, high, lanes = 0, low = 0, trim]) => ({ kind, half: half / 10, pts: unpack(pts), high: high.map((h) => h / 100), lanes, low: !!low, ...(trim && { trim: trim.map((h) => h / half) }) }))])), // 다리와 고가, 물가의 길: tour-span.js
    footbridges: data.footbridges.map(([width, pts]) => ({ half: width / 20, pts: unpack(pts) })),
    tunnels: data.tunnels.map((t) => ({ ...t, pts: unpack(t.line), clear: t.clear ?? (t.car ? 4.2 : 2.9), floor: t.car ? t.floor.map((h) => h - CURB) : t.floor, lids: (t.lids || []).map(([half, pts, high]) => ({ half: half / 10, pts: unpack(pts), high: high.map((h) => h / 100) })) })), // 찻길은 보도보다 낮다
    rails: data.rails.map((line) => unpack(line)),
    floats: data.floats.map(({ name, ring, houses }) => ({ name, ring: unpack(ring), houses: houses.map((ring) => unpack(ring)) })),
    fountain: unpack(data.fountain),
    trees: Array.from(new Int16Array(Uint8Array.from(atob(data.trees), (c) => c.charCodeAt(0)).buffer), (v) => v / 10),
  };
}

// box: [서쪽 끝, 남쪽 끝, 한 변의 길이]. 색 그림과, 물(빨강)·포장(초록)·풀(파랑)·찻길(검정)을 가르는 그림을 돌려준다.
// 흐린 빨강은 흙마당이나 자전거길처럼 턱이 없는 바닥이다. ramps는 찻길로 내려가느라 보도를 도려낼 자리다
export function paintGround(shape, box, size, kindSize, ramps) {
  const color = easel(), kind = easel();
  color.width = color.height = size;
  kind.width = kind.height = kindSize;
  const c = color.getContext("2d", { alpha: false, willReadFrequently: behind }), k = kind.getContext("2d", { alpha: false, willReadFrequently: behind });
  const [x0, y0, span] = box;
  const px = size / span; // 1m가 몇 화소인지
  c.setTransform(px, 0, 0, -px, -x0 * px, size + y0 * px);
  k.setTransform(kindSize / span, 0, 0, -kindSize / span, (-x0 * kindSize) / span, kindSize + (y0 * kindSize) / span);
  for (const ctx of [c, k]) {
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.fillStyle = ctx === c ? COLOR.city : "rgb(0,255,0)";
    ctx.fillRect(x0, y0, span, span);
  }
  const both = (draw, look, sort) => { draw(c, look); draw(k, sort); };
  const seen = (pts, extra = 10) => pts.some(([x, y]) => x > x0 - extra && x < x0 + span + extra && y > y0 - extra && y < y0 + span + extra);
  const fine = px > 1.5, level = "rgb(90,0,0)"; // 걸어 다니는 곳만 자세히 그린다

  const lay = (name, polygons) => {
    const sort = name === "wood" ? WILD : SOFT.has(name) ? "rgb(0,0,255)" : name === "parking" ? "rgb(0,0,0)" : level;
    both((ctx, look) => { ctx.fillStyle = look; for (const p of polygons) { trace(ctx, p); ctx.fill("evenodd"); } }, COLOR[name], sort);
  }, woods = shape.areas.filter(([name]) => name === "wood"), last = shape.areas.findLastIndex(([name]) => name === "park");
  // 낮은 집의 자리를 모르는 먼 구역: 그 동네의 지붕 색으로 있을 법한 집들을 깔고, 공원과 길이 그 위를 덮게 한다
  const guess = () => {
    const { spots, hues } = shape.guess, paths = new Map(), U = [0.94, 0.34], W = [-0.34, 0.94];
    for (const [cx, cy] of spots) for (let i = -38; i <= 38; i++) for (let j = -48; j <= 48; j++) {
      const x = cx + U[0] * i * 15 + W[0] * j * 12, y = cy + U[1] * i * 15 + W[1] * j * 12, luck = Math.abs(Math.sin(Math.round(x) * 12.9898 + Math.round(y) * 78.233) * 43758.5453) % 1;
      if (Math.abs(x - cx) > 400 || Math.abs(y - cy) > 400 || luck > 0.86 || !seen([[x, y]])) continue;
      const hue = hues[Math.floor(luck * 7919) % hues.length], a = 4.6 + (luck * 31 % 1) * 1.8, b = 3.6 + (luck * 57 % 1) * 1.4;
      if (!paths.has(hue)) paths.set(hue, []);
      paths.get(hue).push([[-a, -b], [a, -b], [a, b], [-a, b]].map(([s, t]) => [x + U[0] * s + W[0] * t, y + U[1] * s + W[1] * t]));
    }
    for (const [hue, rings] of paths) both((ctx, look) => { ctx.fillStyle = look; trace(ctx, rings); ctx.fill(); }, hue, ROOFED);
  }, bare = shape.areas.findIndex(([name]) => name !== "city" && name !== "works");
  if (shape.guess?.spots.length && bare < 0) guess();
  shape.areas.forEach(([name, polygons], i) => {
    if (i === bare && shape.guess?.spots.length) guess();
    lay(name, polygons);
    if (i === last) for (const wood of woods) lay(...wood); // 산에 있는 공원은 숲이다
  });

  const near = shape.around.filter(({ ring }) => seen(ring, 0)).map(({ ring }) => ring);
  const own = shape.blocks.flatMap((b) => b.wings.map((w) => w.ring));
  const open = shape.roads.filter((r) => r.level === 0 && seen(r.pts, 30)), { tar, pave } = shape.street;
  const drive = open.filter((r) => r.kind in DRIVE), foot = open.filter((r) => !(r.kind in DRIVE) && r.kind !== "service"), beyond = (r) => shape.rough || r.pts.some(([x, y]) => Math.hypot(x, y) > 950); // 가까운 길은 윤곽이 따로 있다
  both((ctx, look) => { ctx.fillStyle = look; for (const p of shape.pools) { trace(ctx, p); ctx.fill("evenodd"); } }, "#3E5A62", "rgb(255,0,0)"); // 다리가 그 위로 지나가게 길보다 먼저 칠한다
  if (px > 1) for (const p of shape.pools) for (const ring of p) if (seen(ring, 0)) line(c, ring, 1.4, "#8E8C80");
  if (fine) for (const { door: [x, y, nx, ny] } of shape.blocks) both((ctx, look) => { // 현관 앞마당
    trace(ctx, [[[-5.2, 0], [5.2, 0], [5.2, 8], [-5.2, 8]].map(([a, b]) => [x - ny * a + nx * b, y + nx * a + ny * b])]);
    ctx.fillStyle = look;
    ctx.fill();
  }, COLOR.walk, "rgb(0,255,0)");

  const spread = (list, look, sort) => { for (const p of list) both((ctx, tone) => { ctx.fillStyle = tone; trace(ctx, p); ctx.fill("evenodd"); }, look, sort); };
  spread(pave, COLOR.walk, "rgb(0,255,0)");
  for (const r of drive) if (DRIVE[r.kind] && (beyond(r) || r.kind === "trunk")) both((ctx, look) => line(ctx, r.pts, r.width + (r.kind === "trunk" ? 2.5 : 6), look), COLOR.walk, "rgb(0,255,0)");
  for (const r of foot) both((ctx, look) => line(ctx, r.pts, r.width, look), r.kind === "cycleway" ? COLOR.cycle : COLOR.walk, r.kind === "cycleway" ? level : "rgb(0,255,0)");
  for (const r of drive) if (beyond(r)) both((ctx, look) => line(ctx, r.pts, r.width, look), COLOR.asphalt, "rgb(0,0,0)");
  spread(tar, COLOR.asphalt, "rgb(0,0,0)");
  k.fillStyle = "rgb(0,0,0)";
  for (const { x, y, t, n, half, deep } of ramps) {
    trace(k, [[[-half, -0.4], [half, -0.4], [half, deep], [-half, deep]].map(([o, b]) => [x + t[0] * o + n[0] * b, y + t[1] * o + n[1] * b])]);
    k.fill();
  }

  // 건물이 땅에 닿는 곳의 그늘
  c.save();
  c.fillStyle = "#7D776C";
  trace(c, [...near, ...own].map((ring) => (ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0) > 0 ? ring : ring.slice().reverse()))); // 도는 쪽을 맞춰 두면 한 번에 칠해도 겹친 곳에 구멍이 나지 않는다
  for (const [dim, blur] of px > 0.2 ? [[0.8, 7], [0.75, 2.6]] : [[0.7, 3.2]]) { // 넓고 옅은 그늘 위에, 벽 밑의 좁고 짙은 그늘
    c.shadowColor = `rgba(22,19,15,${dim})`;
    c.shadowBlur = Math.min(26, px * blur);
    c.fill();
  }
  c.restore();
  if (shape.rough) for (const { ring, hue } of shape.around) if (hue && seen(ring, 0)) both((ctx, look) => { ctx.fillStyle = look; trace(ctx, [ring]); ctx.fill(); }, hue, ROOFED);
  if (px > 1) { // 나무 밑의 그늘
    for (let i = 0; i < shape.trees.length; i += 3) {
      const x = shape.trees[i], y = shape.trees[i + 1], r = shape.trees[i + 2] * 0.3;
      if (x < x0 - 9 || x > x0 + span + 9 || y < y0 - 9 || y > y0 + span + 9) continue;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(34,40,22,.42)");
      g.addColorStop(0.5, "rgba(34,40,22,.22)");
      g.addColorStop(1, "rgba(34,40,22,0)");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  both((ctx, look) => { ctx.fillStyle = look; for (const p of shape.water) { trace(ctx, p); ctx.fill("evenodd"); } }, "#3E5A62", "rgb(255,0,0)");
  if (px > 1) for (const p of shape.water) for (const ring of p) if (seen(ring, 0)) line(c, ring, 2.2, "#8E8C80");
  return { color, kind };
}

// 길 찾기 지도: 어두운 바탕에 길과 물, 우리 단지만 또렷하게. 왼쪽 위 레이더와 이동 화면이 같이 쓴다
export function paintPlan(shape, [x0, y0, span], size) {
  const canvas = easel(), px = size / span, c = canvas.getContext("2d", { alpha: false, willReadFrequently: behind });
  canvas.width = canvas.height = size;
  c.setTransform(px, 0, 0, -px, -x0 * px, size + y0 * px);
  c.lineJoin = c.lineCap = "round";
  const fill = (rings, look) => { c.fillStyle = look; trace(c, rings); c.fill("evenodd"); };
  c.fillStyle = "#39404A";
  c.fillRect(x0, y0, span, span);
  for (const [name, polygons] of shape.areas) for (const p of polygons) fill(p, name === "site" ? "#4A5B4C" : SOFT.has(name) ? "#40594A" : name === "works" ? "#554C40" : "#444B54");
  for (const p of [...shape.pools, ...shape.water]) fill(p, "#2C5F8C");
  for (const { ring } of shape.floats) fill([ring], "#8C939C");
  const open = shape.roads.filter((r) => r.level >= 0), foot = (r) => !(r.kind in DRIVE) && r.kind !== "service";
  for (const r of open) if (foot(r)) line(c, r.pts, Math.max(2.4, r.width * 0.8), "#7C8791");
  for (const r of open) if (!foot(r)) line(c, r.pts, r.width, r.kind === "service" ? "#6B747F" : "#8C96A1");
  for (const { half, pts } of shape.footbridges) line(c, pts, half * 2, "#8C96A1");
  for (const { ring } of shape.bridges) fill([ring], "#A3ACB6");
  for (const { ring } of shape.around) if (Math.hypot(ring[0][0], ring[0][1]) < span) fill([ring], "#565F6B");
  for (const { ring } of shape.floats.flatMap((f) => f.houses.map((h) => ({ ring: h })))) fill([ring], "#C9D3DC");
  for (const { wings } of shape.blocks) for (const { ring } of wings) fill([ring], "#F2E2BF");
  return canvas;
}
