// 3D 임장의 둘레 건물: 이웃 단지, 상가, 학교, 교회, 주택, 짓고 있는 단지, 그리고 멀리 보이는 동네.
// 윤곽과 높이는 지도 자료 그대로이고, 외벽의 창과 색은 건물의 쓰임과 단지마다 정해 둔 생김새로 입힌다.
import { tier } from "./tour-tier.js?v=20261227bridge1";
import { Mesh, MeshLambertMaterial } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261227bridge1";
import { FACADE_COLOR, FACADE_HEAD, FACADE_LIGHT, facadeUniforms, fit, LOWER, PAINT, paintColor, PLAIN, ROOF, ROW, STONE, storyOf, TRIM } from "./tour-facade.js?v=20261227bridge1";
import { raiseAfar } from "./tour-afar.js?v=20261227bridge1";
import { annex, classes, deckOf, furnish, plant, slopes, snap } from "./tour-roof.js?v=20261227bridge1";
import { light, schemeOf } from "./tour-glow.js?v=20261227bridge1";
import { matter } from "./tour-matter.js?v=20261227bridge1";
import { estate, homeOf, raiseHomes } from "./tour-homes.js?v=20261227bridge1";
import { buildOldMall } from "./tour-old.js?v=20261227bridge1";
import { inside, paint, Pile, PILE_FRAGMENT, PILE_HEAD, PILE_VERTEX, sides } from "./tour-world.js?v=20261227bridge1";

const NEAR = 1000; // 이보다 가까운 건물은 층과 지붕까지 갖춰 세운다
const CLOSE = 450; // 이보다 먼 건물의 옥상에는 작은 것을 줄여 놓는다. 골목 동네는 건물이 만 채가 넘어 점의 수가 곧 메모리다

// 건물 한 채를 이루는 무늬: 남쪽 벽, 북쪽 벽, 옆벽, 1층, 꼭대기 난간의 높이, 아랫단에 돌을 붙인 층수
const KITS = {
  modern: { front: "modern", back: "modernBack", side: "gable", foot: "hall", crown: 1.7, stone: 3 },
  curtain: { front: "curtain", back: "modern", side: "modernBack", foot: "hall", crown: 2.4, stone: 3 },
  painted: { front: "painted", back: "paintedBack", side: "gable", foot: "hall", crown: 1.5, stone: 2 },
  slab: { front: "slab", back: "slabBack", crown: 0.9 },
  office: { front: "office", foot: "shop", crown: 1.2 },
  glass: { front: "glass", foot: "hall", crown: 1.6 },
  market: { front: "market", foot: "shop", crown: 1 },
  arcade: { front: "market", foot: "shop", crown: 0.9 },
  mall: { front: "mall", foot: "mall", crown: 1.2 },
  villa: { front: "villa", crown: 0.9 },
  // 골목의 낮은 집. kind가 villa라서 지붕과 벽 장식은 villa와 같다. under: 1층을 비우고 차를 대는 필로티
  band: { front: "villaBand", crown: 0.9, kind: "villa" },
  bay: { front: "villaBay", crown: 0.9, kind: "villa" },
  stoned: { front: "villa", crown: 0.9, stone: 1, kind: "villa" },
  lofty: { front: "villaNew", under: "garage", crown: 1, kind: "villa" },
  duo: { front: "villaNew", under: "garage", crown: 1, stone: 1, kind: "villa" },
  block: { front: "block", foot: "shop", crown: 1, kind: "market" },
  school: { front: "school", back: "schoolBack", side: "schoolBack", crown: 0.9 },
  church: { front: "church", crown: 0.9 },
  works: { front: "frame", crown: 0 },
};
const NEW = ["new1", "new2", "new3", "new4"], OLD = ["old1", "old2", "old3"], VILLA = ["rust", "umber", "crimson", "ash", "blush", "slate", "cream"];
const pickOf = (list, luck) => list[Math.floor(luck * list.length) % list.length];

export const dice = (seed) => { let s = (seed * 48271 + 11) % 2147483647; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

class Walls extends Pile {
  // units: 벽 양 끝이 무늬의 몇 번째 폭인지, floors: 아래와 위가 몇 층째인지
  pane({ a: [ax, ay], b: [bx, by], long, nx, ny, dent }, low, high, [row, color, seed, foot], units = [0, long / 7], floors = [0, 1]) {
    const look = [row, color, seed + dent * 2, foot], p = (x, y, h, u, v, s) => this.point(x, h, y, nx, 0, ny, u, v, s, long, look);
    this.quad(p(ax, ay, low, units[0], floors[0], 0), p(bx, by, low, units[1], floors[0], long), p(bx, by, high, units[1], floors[1], long), p(ax, ay, high, units[0], floors[1], 0));
  }

  block(x, y, dir, long, deep, low, high, look, bottom = false, lid = [ROOF, look[1], look[2], look[3]]) { // 창 없는 네모 기둥과 그 지붕
    const [cos, sin] = dir, corner = (s, t) => [x + (cos * s * long) / 2 - (sin * t * deep) / 2, y + (sin * s * long) / 2 + (cos * t * deep) / 2], ring = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    for (const side of sides(ring)) this.pane(side, low, high, look);
    this.cap(ring, high, lid);
    if (bottom) this.cap(ring, low, look, true);
  }
}

const boxOf = (x, y, [cos, sin], long, deep) => sides([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [x + (cos * s * long) / 2 - (sin * t * deep) / 2, y + (sin * s * long) / 2 + (cos * t * deep) / 2]));

// 긴 방향을 따라 step(m)마다 건물의 한가운데를 짚는다: [x, y, 그 자리의 폭]
export function spine(ring, step) {
  const walls = sides(ring), { ux, uy } = walls.reduce((a, b) => (b.long > a.long ? b : a)), [ox, oy] = ring[0], out = [];
  const along = ring.map(([x, y]) => (x - ox) * ux + (y - oy) * uy), from = Math.min(...along), to = Math.max(...along), n = Math.max(1, Math.round((to - from) / step));
  for (let k = 0; k < n; k++) {
    const s = from + ((to - from) * (k + 0.5)) / n, hits = [];
    for (const { a, b } of walls) {
      const p = (a[0] - ox) * ux + (a[1] - oy) * uy - s, q = (b[0] - ox) * ux + (b[1] - oy) * uy - s;
      if (p < 0 !== q < 0) { const t = p / (p - q), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; hits.push((x - ox) * -uy + (y - oy) * ux); }
    }
    hits.sort((p, q) => p - q);
    let best = null;
    for (let i = 0; i + 1 < hits.length; i += 2) if (!best || hits[i + 1] - hits[i] > best[1] - best[0]) best = [hits[i], hits[i + 1]];
    if (best) { const m = (best[0] + best[1]) / 2; out.push([ox + ux * s - uy * m, oy + uy * s + ux * m, best[1] - best[0]]); }
  }
  return { points: out, dir: [ux, uy], long: to - from };
}

const areaOf = (ring) => Math.abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0) / 2);

// ── 골목의 낮은 집 ── 벽의 재료는 자료에 없다. 거리뷰에서 본 비율로 섞되, 같은 때 지은 동네는 비슷해지고 한 사람이 나란히 지은 집은 똑같아지게 한다
const chance = (x, y, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
function mood(x, y, size, k) { // 동네마다 천천히 바뀌는 0~1
  const u = x / size, v = y / size, i = Math.floor(u), j = Math.floor(v), s = (u - i) ** 2 * (3 - 2 * (u - i)), t = (v - j) ** 2 * (3 - 2 * (v - j)), at = (a, b) => chance(i + a, j + b, k);
  return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t;
}
// [무늬 묶음, 색, 낮은 집(2층까지), 3층, 4층부터, 오래된 동네에서 몇 배, 새 동네에서 몇 배]
const HOUSES = [
  ["band", "rust", 14, 18, 8, 1.7, 0.4], ["band", "umber", 13, 14, 6, 1.7, 0.4], ["bay", "crimson", 12, 9, 3, 1.6, 0.4], ["villa", "cocoa", 9, 7, 5, 1.3, 0.7], ["bay", "rust", 9, 7, 3, 1.5, 0.5], ["villa", "amber", 5, 6, 6, 1, 1],
  ["stoned", "ash", 2, 8, 14, 0.7, 1.4], ["villa", "blush", 3, 8, 10, 0.9, 1.2], ["stoned", "snow", 3, 6, 9, 0.8, 1.3], ["villa", "clay", 6, 4, 3, 1.3, 0.7],
  ["villa", "cream", 6, 4, 3, 1.2, 0.8], ["bay", "rose", 5, 3, 1, 1.4, 0.6], ["villa", "villa1", 5, 2, 1, 1.2, 0.8], ["lofty", "chalk", 1, 1, 5, 0.3, 1.8],
  ["duo", "ivory", 0, 2, 11, 0.3, 1.8], ["lofty", "slate", 0, 1, 6, 0.3, 1.8], ["lofty", "steel", 0, 1, 7, 0.3, 1.8], ["lofty", "coal", 0, 0, 3, 0.3, 1.8], ["duo", "ash", 0, 1, 7, 0.5, 1.5],
];
// 층수가 낮은 상가: 길가의 작은 빌딩
const STORES = [
  ["market", "tile", 8, 1, 1], ["market", "rust", 11, 1.5, 0.6], ["block", "umber", 10, 1.4, 0.7], ["block", "crimson", 7, 1.4, 0.6], ["block", "ash", 11, 0.8, 1.3], ["market", "snow", 7, 0.9, 1.1], ["market", "blush", 8, 1.1, 0.9],
  ["block", "clay", 7, 1.3, 0.7], ["market", "steel", 9, 0.5, 1.5], ["block", "slate", 6, 0.5, 1.5], ["market", "coal", 6, 0.4, 1.6], ["block", "chalk", 6, 0.5, 1.4], ["market", "market", 5, 1.4, 0.7], ["block", "amber", 6, 1.1, 0.9],
];
function drawn(list, weigh, r) {
  let left = r * list.reduce((s, row) => s + weigh(row), 0);
  for (const row of list) if ((left -= weigh(row)) <= 0) return row;
  return list[0];
}
const toneOf = (x, y) => mood(x, y, 460, 9); // 옥상에 초록 방수칠이 많은 동네일수록 1에 가깝다
export const ageOf = (x, y) => Math.min(1, Math.max(0, mood(x, y, 330, 1) * 1.7 - 0.35)); // 1에 가까울수록 오래된 동네
function lowly(list, { ring, height }, [ox, oy], r) {
  const [x, y] = ring.reduce(([a, b], [p, q]) => [a + p / ring.length, b + q / ring.length], [ox, oy]), age = ageOf(x, y);
  const i = Math.floor(x / 34), j = Math.floor(y / 34), k = height < 7.6 ? 2 : height < 11.4 ? 3 : 4;
  if (chance(i, j, 5) < 0.3) r = chance(i, j, 6 + k); // 나란히 지은 집
  return drawn(list, (row) => list === HOUSES ? row[k] * (row[5] * age + row[6] * (1 - age)) : row[2] * (row[3] * age + row[4] * (1 - age)), r);
}

// 이 건물에 어떤 외벽을 입힐지: [무늬 묶음, 색]. at: 집의 자리가 재어진 원점이 세상의 어디인지
function costume({ ring, height, style, look }, looks, luck, at) {
  if (look) { const [, kit, color] = looks[look - 1]; return [kit === "old" ? "arcade" : kit, color]; } // 오래된 상가도 멀리서는 여느 상가처럼 짓는다
  const pick = luck(), area = areaOf(ring);
  if (style === 1) return ["modern", pickOf(NEW, pick)];
  if (style === 2) return height > 44 ? ["painted", pickOf(OLD, pick)] : ["slab", pickOf(OLD, pick)];
  if (style === 3) return pick < 0.62 ? ["glass", pickOf(["blue", "green", "dark"], luck())] : ["office", pickOf(["granite", "dark", "tile"], luck())];
  if (style === 4) return ["school", pickOf(["school1", "school2", "school3"], pick)];
  if (style === 5) return ["church", pickOf(["chapel1", "chapel2"], pick)];
  if (style === 6) return height > 24 ? ["office", pickOf(["granite", "tile", "dark"], pick)] : lowly(STORES, { ring, height }, at, pick);
  if (height > 24) return ["office", pickOf(["tile", "granite", "brick1"], pick)];
  return lowly(area > 420 && height > 10 ? STORES : HOUSES, { ring, height }, at, pick);
}

// 벽마다 층을 나눠 붙인다. 돌려주는 값은 1층 위가 시작하는 높이와 한 층의 높이로, 간판을 달 자리를 잡을 때 쓴다
function raise(pile, b, i, looks, at, whole = true, rough = false) { // whole이 아니면 멀어서 보이지 않는 벽 조각을 빼고, rough면 벽 하나를 한 장으로 붙인다
  const luck = dice(b.luck + 3), { ring, base, height } = b, [kitName, paintName] = costume(b, looks, luck, at), kit = KITS[kitName], kind = kit.kind || kitName, seed = luck() * 0.96 + 0.02, color = PAINT[paintName];
  const top = base + height, low = b.over ? base : base - (base > 6 ? 10 : 1), roof = top - (kit.crown > 1 ? 1.1 : 0.7), short = height < 5.4;
  const look = (row, tint = color) => [row, tint, seed, base], world = [snap(ring[0][0]) + at[0], snap(ring[0][1]) + at[1]], deck = deckOf(kind, b, ageOf(...world), toneOf(...world), dice(b.luck * 509 + 1009)), sloped = !!deck?.steep;
  const skin = (name, wall = false) => [wall ? PLAIN : ROOF, PAINT[name], seed, base], floor = deck ? skin(deck.skin) : look(ROOF), brim = deck?.wet ? floor : look(PLAIN), out = { kit: kind, paint: paintName, foot: kit.foot, seed, base, top, first: base + (kit.foot ? storyOf(kit.foot) : 0.5), story: storyOf(kit.front), n: 1, walls: [] };
  const walls = sides(ring), edge = deck && whole && !sloped && walls.map((w, k) => { const v = walls.at(k - 1), t = 0.18 / Math.max(0.35, 1 + v.nx * w.nx + v.ny * w.ny); return [w.a[0] - (v.nx + w.nx) * t, w.a[1] - (v.ny + w.ny) * t]; }); // 난간벽의 안쪽 줄. 두께가 있어야 하늘에서 테두리가 보인다
  if (edge) walls.forEach((w, k) => {
    const a = edge[k], b = edge[(k + 1) % edge.length];
    pile.cap([w.a, w.b, b, a], top, skin(deck.skin === "deckPearl" ? "deckSnow" : "deckPearl"));
    pile.pane({ ...w, a: b, b: a, long: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, nx: -w.nx, ny: -w.ny, dent: 0 }, roof, top, brim);
  });
  for (const side of walls) {
    const south = side.ny < -0.35, north = side.ny > 0.35, blank = side.long < 2.4;
    const row = blank ? null : south || (side.long > 17 && !north) ? kit.front : north && kit.back ? kit.back : !north && kit.side ? kit.side : kit.front;
    if (rough) {
      const n = Math.max(1, Math.round((top - base) / storyOf(kit.front)));
      if (blank) pile.pane(side, low, top, look(PLAIN)); else pile.pane(side, base, top, look(ROW[row]), fit(row, side.long, seed), [0, n]);
      if (!blank && base > 14) pile.pane(side, low, base, look(STONE));
      continue;
    }
    const trim = kitName === "curtain" || kitName === "modern" || kitName === "mall" ? TRIM : PLAIN;
    let y = base, foot = b.over ? null : short ? (kit.foot || (kitName === "slab" ? null : kit.front)) : kit.foot || (side.long > 4 && kit.under);
    if (foot === "hall" && row === kit.side && kit.side !== kit.front && side.long < 17) foot = null;
    if (blank && trim === PLAIN) { // 창이 없는 좁은 벽: 아랫단과 그 위, 두 장이면 된다
      y = foot ? base + (short ? height - 0.6 : storyOf(foot)) : whole ? base + 0.5 : base;
      pile.pane(side, whole || base > 14 ? low : base, y, look(STONE));
      if (top - y > 0.05) pile.pane(side, y, top, look(PLAIN));
      if (whole && !deck) pile.pane({ ...side, a: side.b, b: side.a, nx: -side.nx, ny: -side.ny, dent: 0 }, roof, top, look(PLAIN));
      out.walls.push({ ...side, foot, kind: "" });
      continue;
    }
    if (whole || base > 14) pile.pane(side, low, foot || !whole ? base : base + 0.5, look(STONE));
    if (foot) {
      const tall = short ? height - 0.6 : storyOf(foot);
      if (blank) pile.pane(side, y, y + tall, look(STONE)); else pile.pane(side, y, y + tall, look(ROW[foot]), fit(foot, side.long, seed), [0, 1]);
      y += tall;
    } else if (whole) y += 0.5;
    const end = top - (short ? 0.6 : kit.crown), story = storyOf(kit.front), n = Math.max(1, Math.round((end - y) / story));
    if (end - y > 1.2) {
      const each = (end - y) / n, stone = Math.min(n, kit.stone || 0);
      if (blank) pile.pane(side, y, end, look(PLAIN));
      else {
        const units = fit(row, side.long, seed), many = kitName === "church" ? 1 : n;
        if (stone) pile.pane(side, y, y + each * stone, look(ROW[row], color + LOWER), units, [0, stone]);
        if (stone < n) pile.pane(side, y + each * stone, end, look(ROW[row]), units, [stone, many]);
      }
      if (foot) Object.assign(out, { first: y, story: each, n });
    }
    if (top - end > 0.05) pile.pane(side, Math.max(end, y), top, look(trim));
    if (whole && !deck) pile.pane({ ...side, a: side.b, b: side.a, nx: -side.nx, ny: -side.ny, dent: 0 }, roof, top, look(PLAIN)); // 난간벽 안쪽
    out.walls.push({ ...side, foot, kind: row === kit.side && kit.side !== kit.front && side.long < 17 ? "side" : "" });
  }
  if (rough || !whole || !sloped) pile.cap(ring, rough ? top : roof, floor); // 비탈 지붕은 crown이 덮는다
  return { ...out, roof, look, luck, deck, skin, plain: look(PLAIN), age: ageOf(...world) };
}

// 롯데월드타워: 위로 갈수록 좁아지는 유리 탑
function spire(pile, { ring, base, height }) {
  const n = ring.length, cx = ring.reduce((s, p) => s + p[0], 0) / n, cy = ring.reduce((s, p) => s + p[1], 0) / n, row = KITS.glass.front, slices = 24, floors = Math.round(height / storyOf(row)), look = (r) => [r, PAINT.blue, 0.4, base];
  const wide = (t) => 1 - 0.1 * t - 0.56 * t ** 3, at = ([x, y], t) => [cx + (x - cx) * wide(t), cy + (y - cy) * wide(t)], high = (t) => base - 4 + (height + 4) * t;
  for (const { a, b, long, nx, ny } of sides(ring)) {
    const units = fit(row, long, 0.4);
    for (let k = 0; k < slices; k++) {
      const t = k / slices, s = (k + 1) / slices, p = (from, v, u, x) => { const [px, py] = at(from, v); return pile.point(px, high(v), py, nx, 0.05, ny, u, v * floors, x, long, look(ROW[row])); };
      pile.quad(p(a, t, units[0], 0), p(b, t, units[1], long), p(b, s, units[1], long), p(a, s, units[0], 0));
    }
  }
  pile.cap(ring.map((p) => at(p, 1)), high(1), look(ROOF));
}

// 요즘 아파트인지. 이런 동에만 경관조명을 켠다
const modern = ({ style }, { kit, paint: name }) => style === 1 || kit === "modern" || kit === "curtain" || name === "firstige" || name === "prugio";
const lightUp = (glow, b, plan, hats, near) => { if (glow && modern(b, plan)) light(glow, schemeOf(plan.paint, b.ring[0]), { ...plan, stone: KITS[plan.kit].stone || 1 }, hats, near); };

// 지붕 위: 계단실과 승강기 기계실, 물탱크, 실외기. 돌려주는 것은 경관조명을 켤 옥탑들이다
function crown(pile, stuff, b, plan, thin = 1) {
  const { kit, roof, look, luck, deck } = plan;
  const hats = [], blocks = [], close = Math.hypot(...b.ring[0]) < CLOSE * thin;
  const { points, dir } = spine(b.ring, kit === "slab" ? 30 : 26), room = look(PLAIN), trim = look(TRIM);
  if (deck?.steep) { slopes(stuff, deck, b.base + b.height); return hats; }
  if (kit === "villa" || kit === "arcade" || kit === "market") { if (deck && close) furnish(pile, stuff, b, plan, plan.age, dice(b.luck * 389 + 2003), kit !== "villa"); } // 옥탑과 살림살이(tour-roof.js)
  else if (kit !== "church" && kit !== "works") for (const [px, py, wide] of points) {
    if (wide < 6) continue;
    const big = kit === "office" || kit === "glass" || kit === "mall", off = big ? (luck() < 0.5 ? -1 : 1) * Math.max(0, wide - 9) * 0.3 : 0, x = px - dir[1] * off, y = py + dir[0] * off;
    const deep = Math.min(wide - 3.4, kit === "modern" || kit === "curtain" ? 8 : 5.4), long = kit === "modern" || kit === "curtain" ? 10 : 6.4, tall = kit === "school" ? 2.8 : 4.4;
    pile.block(x, y, dir, long, deep, roof, roof + tall, room);
    blocks.push({ x, y, dir, long, deep, tall });
    if (big && close) { const more = annex(pile, stuff, b, plan, blocks.at(-1), room); if (more) blocks.push(more); }
    if (kit !== "school") hats.push({ walls: boxOf(x, y, dir, long, deep), low: roof, high: roof + tall });
    if (kit === "modern" || kit === "curtain") pile.block(x, y, dir, long + 1.6, deep + 1.6, roof + tall, roof + tall + 0.5, trim, true);
  }
  if (close && kit === "school") classes(stuff, b, plan, dice(b.luck * 389 + 2003), blocks);
  if (close && ["office", "glass", "mall"].includes(kit)) plant(stuff, b, plan, dice(b.luck * 389 + 2003), hats, blocks);
  return hats;
}

// 교회 종탑과 밤에 붉게 켜지는 십자가
function steeple(pile, stuff, b, { look, roof, walls }) {
  const front = walls.filter((w) => w.long > 5).sort((p, q) => p.ny * 20 - p.long * 0.2 - (q.ny * 20 - q.long * 0.2))[0] || walls[0], m = [(front.a[0] + front.b[0]) / 2 - front.nx * 2.6, (front.a[1] + front.b[1]) / 2 - front.ny * 2.6], dir = [front.ux, front.uy], top = b.base + b.height + 7.5;
  pile.block(...m, dir, 4.4, 4.4, roof, top, look(PLAIN));
  pile.block(...m, dir, 5, 5, top, top + 0.5, look(TRIM), true);
  const dark = paint("#4C5358"), neon = paint("#F0402F", 1.5);
  for (const [s, t] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) stuff.box(m[0] + dir[0] * s - dir[1] * t, m[1] + dir[1] * s + dir[0] * t, dir, 0.4, 0.4, top + 0.5, top + 3.2, paint("#CFC7B8"));
  stuff.rod([...m, top + 3.2], [...m, top + 9.4], 3, 0.12, dark, 4);
  stuff.box(...m, dir, 0.24, 0.24, top + 9.2, top + 12.6, neon);
  stuff.box(...m, dir, 1.9, 0.24, top + 11.1, top + 11.36, neon, true);
}

// 큰길 위에 떠 있는 건물(지상 전철역 따위). 차는 그 밑으로 지난다. 번호와 높이는 tour_pieces.py의 opened()와 같다
export const OVER = 8, SPAN = 5.8;
const raised = (b) => ({ ...b, style: 6, base: b.base + SPAN, height: b.height - SPAN, over: true });
// 그 건물을 받치는 기둥의 자리: 테두리를 따라 서되 차가 지나는 자리는 비운다
export function pillarsOf(ring, drives) {
  const out = [], free = (x, y) => drives.every(({ pts, deck }) => deck || pts.every(([ax, ay], i) => {
    if (!i) return true;
    const [bx, by] = pts[i - 1], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(ax + dx * t - x, ay + dy * t - y) > 2.1;
  }));
  for (const { a, b, long, nx, ny } of sides(ring)) for (let n = Math.max(1, Math.round(long / 13)), k = 0; k < n; k++) {
    const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t - nx * 0.7, y = a[1] + (b[1] - a[1]) * t - ny * 0.7;
    if (long > 5 && free(x, y)) out.push([x, y]);
  }
  return out;
}
function bridgeOver(pile, stuff, house, i, looks, at, drives) {
  const b = raised(house), gray = paint("#A7A9A6");
  stuff.cap(b.ring, b.base, paint("#8F9290"), true);
  for (const [x, y] of pillarsOf(b.ring, drives)) stuff.rod([x, y, house.base - 1], [x, y, b.base], 0.45, 0.45, gray, 10);
  return raise(pile, b, i, looks, at);
}

// 기둥 위에 지붕만 있는 곳. 밑으로 지나다닐 수 있다
export const postsOf = (ring) => { const [cx, cy] = ring.reduce(([a, b], [x, y]) => [a + x / ring.length, b + y / ring.length], [0, 0]); return ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 2.4; }).map(([x, y]) => { const l = Math.hypot(cx - x, cy - y) || 1; return [x + ((cx - x) / l) * 0.5, y + ((cy - y) / l) * 0.5]; }); };

function shelter(stuff, { ring, base, height }) {
  const steel = paint("#8B9092"), top = base + height, sheet = paint("#D9DCDB");
  stuff.prism(ring, top - 0.32, top, paint("#6F7679"), sheet);
  stuff.cap(ring, top - 0.32, paint("#B9BDBC"), true);
  for (const [x, y] of postsOf(ring)) stuff.rod([x, y, base - 0.4], [x, y, top - 0.3], 0.09, 0.09, steel, 8);
}

// 짓고 있는 단지. 어디까지 올라갔는지는 알 수 없어 골조를 있을 법하게 세운다
function framework(pile, stuff, ring, ground, clear = () => false) { // clear: 큰 건물을 따로 세워서 골조를 놓지 않을 자리
  const luck = dice(Math.round(areaOf(ring))), xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), turn = sides(ring).reduce((a, b) => (b.long > a.long ? b : a)), dir = [turn.ux, turn.uy], cross = [-turn.uy, turn.ux], [cx, cy] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], reach = Math.hypot(Math.max(...xs) - cx, Math.max(...ys) - cy), seed = 0.4;
  const spots = [];
  for (let s = -Math.ceil(reach / 74); s <= reach / 74; s++) for (let t = -Math.ceil(reach / 62); t <= reach / 62; t++) {
    const x = cx + dir[0] * (s * 74 + (t % 2) * 26) + cross[0] * t * 62, y = cy + dir[1] * (s * 74 + (t % 2) * 26) + cross[1] * t * 62, long = 30 + luck() * 16, deep = 13, n = 2 + Math.floor(luck() * luck() * 26);
    const corner = (a, b) => [x + dir[0] * a + cross[0] * b, y + dir[1] * a + cross[1] * b], plan = [corner(-long / 2, -deep / 2), corner(long / 2, -deep / 2), corner(long / 2, deep / 2), corner(-long / 2, deep / 2)];
    if (Math.hypot(x, y) > 1500 || clear(x, y) || ![...plan, corner(-long / 2 - 9, 0), corner(long / 2 + 9, 0)].every(([u, v]) => inside(u, v, ring))) continue;
    const base = ground.at(x, y), look = [ROW.frame, PAINT.works, seed, base], top = base + n * 3;
    for (const side of sides(plan)) pile.pane(side, base - 1, top, look, fit("frame", side.long, 0), [0, n]);
    pile.cap(plan, top, [ROOF, PAINT.works, 0.9, base]);
    for (let a = -long / 2 + 0.6; a < long / 2; a += 3.7) for (const b of [-deep / 2 + 0.4, 0, deep / 2 - 0.4]) { const [u, v] = corner(a, b); stuff.box(u, v, dir, 0.5, 0.5, top, top + 1.1 + luck() * 1.6, paint("#A9A59C")); } // 꼭대기에 이어 올릴 기둥
    pile.block(x, y, dir, 6.5, 6, top, top + 4.6, [PLAIN, PAINT.works, seed, base]);
    const net = paint(luck() < 0.5 ? "#4E8F78" : "#3E6F9E"), from = Math.max(base, top - 9); // 위쪽 몇 층을 두른 안전망
    for (const side of sides(plan)) { const { a, b, nx, ny } = side, out = ([u, v]) => [u + nx * 0.7, v + ny * 0.7]; stuff.wall(out(a), out(b), from, top + 1, net); stuff.wall(out(b), out(a), from, top + 1, net); }
    spots.push([x, y, top, long]);
  }
  return spots;
}

// skip: 따로 공들여 짓는 단지의 이름. glow: 경관조명을 모으는 더미(tour-glow.js). 돌려주는 값: 그릴 것들, 건물마다의 층 자리(간판을 달 때 쓴다), 타워크레인을 세울 공사 자리
export function townMaterial(renderer) {
  const facades = facadeUniforms(renderer), material = dress(new MeshLambertMaterial(), "town", { uniforms: { ...facades, ...matter }, vertexHead: PILE_HEAD, vertex: PILE_VERTEX, head: PILE_FRAGMENT + FACADE_HEAD, color: FACADE_COLOR, light: FACADE_LIGHT });
  return { material, textures: Object.values(facades).map((u) => u.value) };
}

// 조각 하나의 집들(tour-maker.js). 모두 가까이 있는 것으로 보고 꼼꼼하게 짓는다
// skip: 따로 지은 집의 번호. 그 가운데 수십 년 된 상가는 여기서 하나씩 만들어 malls로 돌려준다. lost: 그 자리에 큰 건물(tour-sites.js)이 서는 집
export function raiseTown(data, shape, ground, stuff, glow, skip = [], lost = new Set(), clear = () => false, at = [0, 0]) {
  const near = new Walls(20000), plans = new Map(), malls = [], known = new Map((data.homes?.blocks || []).map(([i, k, floors, number]) => [i, [data.homes.names[k], floors, number]])), blocks = [], spare = new Walls(400);
  shape.around.forEach((b, i) => {
    if (lost.has(i)) return;
    if (skip.includes(i)) {
      if (data.looks[b.look - 1]?.[1] !== "old") return;
      const mall = buildOldMall({ solid: stuff }, { ring: b.ring, base: b.base, height: b.height, seed: dice(b.luck + 3)() });
      malls.push(mall);
      plans.set(i, mall.plan);
      return;
    }
    if (b.style === 7) { shelter(stuff, b); return; }
    if (b.style === OVER) { crown(near, stuff, b, bridgeOver(near, stuff, b, i, data.looks, at, shape.street.drives)); return; }
    if (b.height > 500) { spire(near, b); return; }
    if (known.has(i) && estate(b)) { // 단지마다의 생김새로 짓는다. 간판을 달 자리만 여느 집처럼 셈한다
      const [home, floors, number] = known.get(i), block = homeOf(b, home, floors, number);
      spare.count = spare.used = 0;
      const plan = raise(spare, b, i, data.looks, at);
      plans.set(i, { ...plan, first: block.plinth, story: block.story, n: block.levels, roof: b.base + b.height - 1.2 });
      blocks.push(block);
      return;
    }
    const plan = raise(near, b, i, data.looks, at);
    plans.set(i, plan);
    lightUp(glow, b, plan, crown(near, stuff, b, plan), true);
    if (plan.kit === "church") steeple(near, stuff, b, plan);
  });
  shape.areas.filter(([kind]) => kind === "works").flatMap(([, polygons]) => polygons.map(([ring]) => ring)).filter((ring) => areaOf(ring) > 60000).forEach((ring) => framework(near, stuff, ring, ground, clear));
  const homes = blocks.length ? raiseHomes(blocks, glow, { capabilities: { getMaxAnisotropy: () => 8 } }) : null;
  if (glow && homes) for (const b of blocks) if (b.card.night) light(glow, b.card.night, { walls: sides(b.ring).map((f, i) => ({ ...f, kind: b.kinds[i] })), base: b.base, top: b.base + b.height, first: b.plinth, story: b.story, seed: b.luck, stone: b.card.set === "mid" ? 2 : 3 }, b.hats, true);
  return { pile: near, plans, malls, homes };
}

// 먼 집들: 벽 하나를 한 장으로 붙이고, 높은 건물에만 지붕의 기계실을 얹는다
export function raiseFar(list, looks, at, whole = true, pile = new Walls(20000)) {
  list.forEach((b, i) => {
    if (b.style === 7) return;
    if (b.style === OVER) b = raised(b);
    if (b.height > 500) { spire(pile, b); return; }
    if (b.home && estate(b)) { b.hue = "#A9A9A4"; raiseAfar(pile, b, whole); return; }
    const plan = raise(pile, b, i, looks, at, false, true);
    b.hue = plan.deck ? paintColor(plan.deck.skin) : "#9A9893"; // 더 멀리에서는 땅 그림에 지붕만 칠한다(tour-paint.js)
    if (b.height > 24) {
      const { points, dir } = spine(b.ring, 40);
      for (const [x, y, wide] of points) if (wide > 7) pile.block(x, y, dir, 9, wide * 0.55, plan.roof, b.base + b.height + 3.4, plan.look(PLAIN));
    }
  });
  return pile;
}

export function buildTown(data, shape, ground, renderer, stuff, skip = [], glow = null) {
  const near = new Walls(60000), far = new Walls(90000), plans = new Map(), own = [], names = new Set(data.labels.map(([i]) => i)); // own: 따로 지은 건물
  const thin = tier.level < 3 ? Math.min(1, 6500 / shape.around.length) ** 1.9 : 1; // 폰에서는 건물이 많은 동네일수록 가까이까지만 꼼꼼하게 짓는다
  shape.around.forEach((b, i) => {
    const away = Math.hypot(...b.ring[0]);
    if (b.style === 7) { if (away < 1300) shelter(stuff, b); return; }
    if (b.style === OVER) { bridgeOver(near, stuff, b, i, data.looks, [0, 0], shape.street.drives); return; }
    if (b.height > 500) { spire(away < NEAR ? near : far, b); return; }
    if (skip.includes(data.looks[b.look - 1]?.[0]) && names.has(i)) return;
    if (away < NEAR && data.looks[b.look - 1]?.[1] === "old") { // 수십 년 된 상가는 창과 배관까지 하나씩 만든다
      const { group, plan } = buildOldMall({ solid: stuff }, { ring: b.ring, base: b.base, height: b.height, seed: dice(b.luck + 3)() });
      own.push(group);
      plans.set(i, plan);
      return;
    }
    const plan = raise(away < NEAR ? near : far, b, i, data.looks, [0, 0], away < 650 * thin, away > NEAR && b.height < 24 && tier.level < 3);
    if (away < NEAR) { plans.set(i, plan); lightUp(glow, b, plan, crown(near, stuff, b, plan, thin), true); if (plan.kit === "church") steeple(near, stuff, b, plan); }
    else if (b.height > 24 && away < 4200) { // 먼 건물은 지붕의 기계실만 얹어 윤곽을 만든다
      const { points, dir } = spine(b.ring, 40);
      for (const [x, y, wide] of points) if (wide > 7) far.block(x, y, dir, 9, wide * 0.55, plan.roof, b.base + b.height + 3.4, plan.look(PLAIN));
      if (away < 3200) lightUp(glow, b, plan, points.filter(([, , wide]) => wide > 7).map(([x, y, wide]) => ({ walls: boxOf(x, y, dir, 9, wide * 0.55), low: plan.roof, high: b.base + b.height + 3.4 })), false);
    }
  });
  const sites = shape.areas.filter(([kind]) => kind === "works").flatMap(([, polygons]) => polygons.map(([ring]) => ring)).filter((ring) => areaOf(ring) > 60000).flatMap((ring) => framework(near, stuff, ring, ground));
  // 지도에서 건물을 받아 온 범위 밖의 먼 동네는 있을 법한 크기의 상자로 어림해 채운다
  const luck = dice(7), SPAN = 130, EDGE = 2560;
  for (let i = -47; i <= 47; i++) for (let j = -47; j <= 47; j++) {
    const a = luck(), b = luck(), c = luck(), d = luck(), x = (i + 0.2 + a * 0.6) * SPAN, y = (j + 0.2 + b * 0.6) * SPAN, away = Math.hypot(x, y);
    if (away < EDGE || away > 6100 || [2, 3].includes(ground.farKind(x, y))) continue;
    const base = ground.at(x, y), turn = Math.sin(Math.round(x / 700) * 3.1 + Math.round(y / 700) * 5.7) * 3, tall = base > 34 ? 8 + c * 7 : c < 0.42 ? 38 + d * 48 : 9 + d * 16, high = tall > 30;
    for (const k of high ? [-32, 32] : [-26, 0, 26]) {
      const px = x - Math.sin(turn) * k, py = y + Math.cos(turn) * k;
      if ([2, 3].includes(ground.farKind(px, py))) continue;
      const long = high ? 46 : 34, deep = high ? 13 : 17, dir = [Math.cos(turn), Math.sin(turn)], corner = (s, t) => [px + (dir[0] * s * long) / 2 - (dir[1] * t * deep) / 2, py + (dir[1] * s * long) / 2 + (dir[0] * t * deep) / 2], ring = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
      const top = base + tall * (0.9 + luck() * 0.2), row = high ? (c < 0.2 ? "painted" : "slab") : "villa", color = PAINT[high ? pickOf([...NEW, ...OLD], a) : pickOf(VILLA, b)], look = [ROW[row], color, a * 0.96 + 0.02, base], n = Math.round((top - base) / storyOf(row));
      sides(ring).forEach((side, s) => far.pane(side, base - 8, top, s % 2 && high ? [ROW.gable, ...look.slice(1)] : look, fit(s % 2 && high ? "gable" : row, side.long, 0), [-2, n]));
      far.cap(ring, top, [ROOF, ...look.slice(1)]);
    }
  }
  const { material, textures } = townMaterial(renderer);
  const meshes = [near, far].map((pile, i) => {
    const mesh = new Mesh(pile.geometry(), material);
    mesh.castShadow = mesh.receiveShadow = i === 0;
    mesh.frustumCulled = false;
    return mesh;
  });
  meshes[0].userData.textures = textures;
  return { meshes: [...meshes, ...own], plans, sites };
}
