// 3D 임장의 일꾼: 걷는 사람 앞쪽의 동네를 화면 뒤에서 미리 짓는다. 여기서 셈하는 동안에도 화면은 멈추지 않는다.
// tour-stream.js가 시키는 대로 조각 파일(scripts/tour_pieces.py)을 받아 겉면과 그림과 벽을 만들고, 그래픽 카드에 그대로 올릴 수 있는 숫자로 넘긴다.
//   near  400m 조각: 가게 간판까지 다 갖춘 동네
//   mid   800m 구역: 수백 m 밖에서 보는 모습. 400m씩 나눠 두어, near가 선 자리만 감춘다
//   far   3.2km: 스카이라인과 산. 800m씩 나눠 둔다
//   sheet 멀리까지의 땅 그림, net 차와 사람이 다니는 길
// 조각 안에서는 조각의 가운데를 원점으로 짓고, 넘기기 바로 전에 세상의 자리로 옮긴다.
import { crossless } from "./tour-faith.js?v=20261227hull1";
import { BufferAttribute, BufferGeometry } from "./vendor/three.js?v=188c";
import { elbow, stringAlleys } from "./tour-alley.js?v=20261227hull1";
import { paintBeds } from "./tour-bed.js?v=20261227hull1";
import { PLOTS, STYLES } from "./tour-core.js?v=20261227hull1";
import { tread } from "./tour-folk.js?v=20261227hull1";
import { Glow } from "./tour-glow.js?v=20261227hull1";
import { buildFlyovers, Flyover } from "./tour-fly.js?v=20261227hull1";
import { firmGround, groundOf, landGeometry, layPiece, skirt } from "./tour-land.js?v=20261227hull1";
import { paveOf } from "./tour-pave.js?v=20261227hull1";
import { weave } from "./tour-lane.js?v=20261227hull1";
import { drawLight } from "./tour-life.js?v=20261227hull1";
import { paintGround, paintPlan, shapes } from "./tour-paint.js?v=20261227hull1";
import { furnish, Kits } from "./tour-props.js?v=20261227hull1";
import { buildBridges, buildIslets, buildQuay } from "./tour-river.js?v=20261227hull1";
import { sheetOf } from "./tour-homes.js?v=20261227hull1";
import { boardsOf } from "./tour-sight.js?v=20261227hull1";
import { Mason } from "./tour-mason.js?v=20261227hull1";
import { hangSigns, inkOf, STRIP } from "./tour-signs.js?v=20261227hull1";
import { shapeOf, sitesIn } from "./tour-sites.js?v=20261227hull1";
import { buildSpans, clearUnder, Spans } from "./tour-span.js?v=20261227hull1";
import { bare, steps } from "./tour-tiles.js?v=20261227hull1";
import { forget, tier, use } from "./tour-tier.js?v=20261227hull1";
import { slim } from "./tour-afar.js?v=20261227hull1";
import { ageOf, raiseFar, raiseTown } from "./tour-town.js?v=20261227hull1";
import { rowsOf } from "./tour-shrub.js?v=20261227hull1";
import { Sheet } from "./tour-cell.js?v=20261227hull1";
import { buildEstates, buildTowers, ESTATE } from "./tour-tower.js?v=20261227hull1";
import { Trees } from "./tour-tree.js?v=20261227hull1";
import { Footing } from "./tour-walk.js?v=20261227hull1";
import { hangWalls } from "./tour-wall.js?v=20261227hull1";
import { parkCars, SAID } from "./tour-park.js?v=20261227hull1";
import { rocksOf } from "./tour-wild.js?v=20261227hull1";
import { Words } from "./tour-word.js?v=20261227hull1";
import { buildRails, buildTunnels, cutsOf, inside, Pile } from "./tour-world.js?v=20261227hull1";
import { layYard } from "./tour-yard.js?v=20261227hull1";

const SIDE = 400, TILE = 800, HALF = 204.8; // HALF: 조각의 땅 그림이 닿는 데. 옆 조각과 조금 겹친다

import { entries } from "./tour-homes.js?v=20261227hull1"; // 걸어 들어갈 공동현관
const NONE = { blocks: [], bridges: [], tunnels: [], fountain: [], landmarks: [], spots: [], sights: [], booth: "", name: "" };
const BARE = { bands: [], isles: [], flyovers: [] };

let base = null, origin = [0, 0]; // 어느 조각에나 같은 표, 세상의 원점
const inks = new Map(); // 아직 다 굽지 않은 간판 글자
const nets = new Map(), mids = new Map(), fars = new Map(); // 다시 쓰려고 들고 있는 것

// 파일을 받는다. 앞일이 끝나기 전에 미리 받아 둘 수도 있다
const kept = new Map();
const load = (url) => { if (!kept.has(url)) { const wait = fetch(url).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); }); wait.catch(() => kept.delete(url)); kept.set(url, wait); } return kept.get(url); };
const text = async (url) => { try { return JSON.parse(await load(url)); } finally { kept.delete(url); } };

// ── 넘길 것을 모으기 ────────────────────────────────────────

class Crate {
  constructor(ox, oy) { Object.assign(this, { ox, oy, parts: [], given: [] }); }

  give(array) { this.given.push(array.buffer); return array; }

  // 겉면 하나. 자리를 세상의 자리로 옮긴다
  add(skin, geometry, more = {}) {
    if (!geometry?.index?.count) return;
    const { ox, oy } = this, attributes = {}, low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9];
    for (const [name, { array, itemSize, normalized }] of Object.entries(geometry.attributes)) {
      if (name === "position") for (let i = 0; i < array.length; i += 3) { array[i] += ox; array[i + 2] -= oy; for (let k = 0; k < 3; k++) { const v = array[i + k]; if (v < low[k]) low[k] = v; if (v > high[k]) high[k] = v; } }
      attributes[name] = { array: this.give(array), itemSize, normalized };
    }
    this.parts.push({ skin, ball: [...low.map((v, k) => (v + high[k]) / 2), Math.hypot(...low.map((v, k) => high[k] - v)) / 2], attributes, index: this.give(geometry.index.array), ...more });
  }

  pile(skin, pile, more) { if (pile.used) for (const part of parted(pile.geometry())) this.add(skin, part, more); }

  ring(ring) { return ring.map(([x, y]) => [x + this.ox, y + this.oy]); }

  spot(o) { return { ...o, x: o.x + this.ox, y: o.y + this.oy }; }
}

// 점이 65535개를 넘는 꼴을 나눈다. 색인 하나가 4바이트에서 2바이트로 준다. 더미는 만든 차례대로 쌓여 있어서 이웃한 세모끼리는 점의 번호도 가깝다
function parted(geometry) {
  const { attributes, index: { array: index } } = geometry, many = attributes.position.count, out = [];
  if (many <= 65535) return [geometry];
  for (let from = 0; from < index.length;) {
    let low = 1e9, high = -1, to = from;
    for (; to < index.length; to += 3) {
      const a = Math.min(low, index[to], index[to + 1], index[to + 2]), b = Math.max(high, index[to], index[to + 1], index[to + 2]);
      if (b - a > 65534) break;
      low = a; high = b;
    }
    if (to === from) return [geometry]; // 세모 하나가 너무 먼 점들을 잇는다
    const part = new BufferGeometry(), small = new Uint16Array(to - from);
    for (let i = from; i < to; i++) small[i - from] = index[i] - low;
    for (const [name, { array, itemSize, normalized }] of Object.entries(attributes)) part.setAttribute(name, new BufferAttribute(array.slice(low * itemSize, (high + 1) * itemSize), itemSize, normalized));
    part.setIndex(new BufferAttribute(small, 1));
    out.push(part);
    from = to;
  }
  return out;
}

// 벽을 세우는 대로 적어 두는 발판. 화면 쪽에서 다시 세운다
class Ledger extends Footing {
  wall(a, b, low, high, thick = 0, thin = false, top = high, rail = false) {
    (this.rows ||= []).push(a[0], a[1], b[0], b[1], low, high, thick, thin + rail * 2, top);
    super.wall(a, b, low, high, thick, thin, top, rail);
  }

  deck(ring, top) {
    (this.floors ||= []).push({ ring, top });
    super.deck(ring, top);
  }
}

function wordsOf(out, map, small = false) { // small: 가로세로를 반으로 줄인다. 길바닥의 글자는 2cm 눈금이면 넉넉하다
  if (!map) return null;
  const { data, width, height } = map.image;
  if (!small) return { array: out.give(data), wide: width, high: height };
  const w = width >> 1, h = height >> 1, less = new Uint8Array(w * h);
  for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++) { const p = j * 2 * width + i * 2; less[o] = (data[p] + data[p + 1] + data[p + width] + data[p + width + 1] + 2) >> 2; }
  return { array: out.give(less), wide: w, high: h };
}

// ── 손으로 다듬은 단지 ──────────────────────────────────────

const PAPER = { capabilities: { getMaxAnisotropy: () => 8 } }; // 일꾼에게는 그래픽 카드가 없다
const STREET = Object.fromEntries("tar pave walks lines bands marks guides fences isles lamps masts posts lights stops drives strolls boards bikes gates flyovers".split(" ").map((k) => [k, []]));
const EMPTY = { dress: [], areas: [], roads: [], rails: [], floats: [], footbridges: [], decks: [], street: STREET, yard: null };

const hearts = new Map();
function heart(id) {
  if (!hearts.has(id)) hearts.set(id, text(JOBS.url("c", id)).then((model) => {
  const ground = groundOf(model), [x, y] = model.beds.slice(0, 2).map(steps), [wide, tall, shade, turn, rim] = model.beds.slice(2).map(bare), luck = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  return { model, ground, at: [model.at[0] - origin[0], model.at[1] - origin[1]], spots: Array.from(x, (v, i) => ({ x: v / 50, y: y[i] / 50, h: ground.at(v / 50, y[i] / 50) - 0.03, wide: wide[i] / 100, tall: tall[i] / 100, shade: shade[i], turn: turn[i] / 40, luck: luck(i, 1), hue: luck(i, 2), phase: luck(i, 3), rim: rim[i] })) };
}, (error) => { hearts.delete(id); throw error; }));
  return hearts.get(id);
}

const hulls = new Map(); // 탑을 세우며 잰 것들. 마당을 놓을 때 쓴다
const shift = (o, dx, dy, ...keys) => ({ ...o, ...Object.fromEntries(keys.map((k) => { const [x, y, ...more] = o[k]; return [k, [x + dx, y + dy, ...more]]; })) });

// 겹겹이 쌓인 그림을 가로세로 반으로 줄인다
function halved([data, wide, high, many]) {
  const w = wide >> 1, h = high >> 1, out = new Uint8Array(w * h * many * 4), line = wide * 4;
  for (let k = 0, o = 0; k < many; k++) for (let j = 0; j < h; j++) for (let i = 0, p = (k * high + j * 2) * line; i < w; i++, p += 8) for (let c = 0; c < 4; c++, o++) out[o] = (data[p + c] + data[p + c + 4] + data[p + c + line] + data[p + c + line + 4] + 2) >> 2;
  return [out, w, h, many];
}

// 단지의 탑들. 단지의 한가운데에서 잰 자리로 짓고, 내보낼 때 세상의 자리로 옮긴다. 벽의 그림은 멀리서 볼 만큼만 곱다
async function hull(id) {
  const { model, at: [dx, dy] } = await heart(id), styles = model.styles.map((name) => STYLES[name]), out = new Crate(dx, dy), shape = shapes({ ...NONE, ...EMPTY, ...model, trees: "" }), stuff = new Pile(60000), glow = new Glow();
  const towers = buildTowers(model, shape, PAPER, styles[0], glow), estates = buildEstates(model, shape, PAPER, styles.slice(1), stuff, glow), boards = [...towers.boards, ...estates.boards], words = new Words(boards);
  const sheets = [towers.group.children, ...styles.slice(1).map((_, i) => estates.meshes.slice(i * 2, i * 2 + 2))].map(([body, rails], i) => {
    out.add(`tower${i}`, body.geometry);
    out.add("rails", rails.geometry);
    let [walls, ...rest] = body.userData.textures.map(({ image: { data, width, height, depth } }) => [data, width, height, depth]);
    for (let n = tier.wall; n < (tier.level < 2 ? 8 : 4); n *= 2) walls = halved(walls);
    return { images: [walls, ...rest].map(([data, ...size]) => [out.give(data), ...size]), floor: i ? [styles[i].plinth, styles[i].story] : model.floor };
  });
  out.pile("stuff", stuff);
  out.pile("glow", glow);
  out.add("word", words.mesh(boards).geometry);
  const { gates, porches, bars, lights } = estates;
  hulls.set(id, { gates, porches: [...towers.porches, ...porches], bars, lights, pools: glow.pools, walls: estates.walls.map(({ glassAt, of, ...w }) => ({ ...shift(w, dx, dy, "a", "c"), style: styles.findIndex((s) => s.of === of) })) });
  return [{ name: id, parts: out.parts, sheets, words: wordsOf(out, words.map), towers: towers.walls.map((w) => shift(w, dx, dy, "a", "c")), high: towers.floors, bays: towers.bays, cells: towers.values }, out.given];
}

// 단지의 마당과 발판. 탑이 선 다음에 놓는다
async function core(id) {
  const { model, ground, spots, at: [dx, dy] } = await heart(id), styles = model.styles.map((name) => STYLES[name]), out = new Crate(dx, dy), shape = shapes({ ...NONE, ...EMPTY, ...model, trees: "" }), stuff = new Pile(60000), glow = new Glow(), made = hulls.get(id);
  const yard = layYard(styles.flatMap((style) => style.yard || []), shape, ground, stuff, glow), boards = [...boardsOf({ ...model, names: [] }, shape, ground, stuff), ...yard.boards], words = new Words(boards);
  buildTunnels(stuff, shape, ground);
  const footing = new Ledger({ ...shape, blocks: [], around: [], water: [], bridges: [], trees: [], flyovers: [], spans: null }, ground, made.porches);
  for (const [a, b] of made.bars) footing.wall(a, b, -99, 8);
  for (const w of yard.walls) footing.wall(...w);
  for (const p of yard.posts) footing.post(...p);
  for (const [ring, top] of yard.decks) footing.deck(ring, top);

  const sheets = styles.map((style, i) => { const { data, width, height, depth } = new Sheet(style, PAPER, i ? ESTATE : undefined).uniforms.uSheet.value.image; return [out.give(data), width, height, depth]; });
  for (const mesh of yard.meshes) out.add(mesh.userData.skin, mesh.geometry);
  out.pile("stuff", stuff);
  out.pile("glow", glow);
  out.add("word", words.mesh(boards).geometry);
  const corners = model.plots.flat(), x0 = Math.min(...corners.map((p) => p[0])) - 2, y0 = Math.min(...corners.map((p) => p[1])) - 2, wide = Math.ceil((Math.max(...corners.map((p) => p[0])) - x0 + 2) * 2), high = Math.ceil((Math.max(...corners.map((p) => p[1])) - y0 + 2) * 2);
  const map = (fill) => { const bits = new Uint8Array((wide * high >> 3) + 1); fill((i, j) => { if (i >= 0 && j >= 0 && i < wide && j < high) { const o = j * wide + i; bits[o >> 3] |= 1 << (o & 7); } }); return { box: [x0 + dx, y0 + dy, wide, high], bits: out.give(bits) }; };
  const beds = map((put) => { for (const { x, y, wide: w } of spots) for (let i = Math.floor((x - w / 2 - x0) * 2); i <= (x + w / 2 - x0) * 2; i++) for (let j = Math.floor((y - w / 2 - y0) * 2); j <= (y + w / 2 - y0) * 2; j++) put(i, j); });
  const bareOf = map((put) => { for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) if (yard.bare(x0 + i / 2 + 0.25, y0 + j / 2 + 0.25)) put(i, j); });
  const shrubs = rowsOf(spots.map((s) => out.spot(s))), move = ([x, y, ...more]) => [x + dx, y + dy, ...more], flat = ([x, y, ...more]) => [x + dx * 10, y + dy * 10, ...more];
  for (const t of shrubs.tiles) out.give(t.rows);
  const rows = Float32Array.from(footing.rows);
  for (let i = 0; i < rows.length; i += 9) for (const k of [0, 2]) { rows[i + k] += dx; rows[i + k + 1] += dy; }
  const doors = shape.blocks.map(({ door: [x, y, nx, ny] }) => ({ x: x + nx * 5.2, y: y + ny * 5.2, reach: 12, power: 0.95 }));
  nets.set(id, { lamps: [...yard.lights, ...made.lights.map(([x, y, , power]) => ({ x, y, reach: 7, power })), ...made.pools, ...glow.pools, ...doors].map((l) => out.spot(l)), glows: [] });
  return [{
    name: id, styles: model.styles, parts: out.parts, sheets, words: wordsOf(out, words.map), walls: out.give(rows), floors: (footing.floors || []).map(({ ring, top }) => ({ ring: out.ring(ring), top })), tunnels: footing.tunnels.map((t) => shift(t, dx, dy, "a", "b")), cuts: footing.cuts.map((c) => shift(c, dx, dy, "a")),
    estates: made.walls, gates: made.gates.map(({ ring, ...g }) => ({ ...g, ring: out.ring(ring), doors: g.doors.map((d) => shift(d, dx, dy, "at")) })),
    beds, bare: bareOf, shrubs, blocks: shape.blocks.map((b) => ({ ...b, door: move(b.door), ...Object.fromEntries(["wings", "crown"].map((k) => [k, b[k].map((w) => ({ ...w, ring: out.ring(w.ring) }))])) })),
    fountain: shape.fountain.map(move), bridges: shape.bridges.map((b) => ({ ...b, ring: out.ring(b.ring) })),
    model: {
      name: model.name, spots: model.spots.map(([name, note, ...at]) => [name, note, ...move(at)]), sights: model.sights.map(([name, ...at]) => [name, ...move(at)]), plots: model.plots.map((ring) => out.ring(ring)),
      zones: model.zones.map((list) => list.map(([name, size, polygons]) => [name, size, polygons.map((rings) => rings.map(flat))])), tunnels: shape.tunnels.map((t) => ({ ...t, pts: out.ring(t.pts) })), start: move(model.start),
    },
  }, out.given];
}

// ── 하나하나 공들인 큰 건물 ─────────────────────────────────

const PLOT = ([ox, oy]) => [ox + origin[0], oy + origin[1]]; // 조각의 한가운데를 자리표(tour-sites.js)의 자리로

// 조각의 땅은 가장자리에서 끊긴다. 큰 건물이 옆 조각까지 뻗으면(자리표의 reach) 그쪽의 높이도 읽어 이어 붙인다
const lands = new Map();
const landOf = (name) => {
  if (!lands.has(name)) lands.set(name, text(JOBS.url("n", name)).then(({ ground: { side, size, unit, heights } }) => groundOf({ ground: { side, sizes: [size], units: [unit], heights: [heights] } }, true)).catch(() => { lands.delete(name); return null; }));
  return lands.get(name);
};
async function wideGround(parts, px, py, ground) {
  const need = [-1, 0, 1].flatMap((u) => [-1, 0, 1].map((v) => [u, v])).filter(([u, v]) => (u || v) && parts.some(({ at: [x, y], reach }) => reach && Math.abs(x - px - u * SIDE) < SIDE / 2 + reach && Math.abs(y - py - v * SIDE) < SIDE / 2 + reach));
  if (!need.length) return ground;
  const i = Math.round(px / SIDE + 0.5), j = Math.round(py / SIDE + 0.5), found = new Map(await Promise.all(need.map(async ([u, v]) => [u * 3 + v, await landOf(`${i + u}_${j + v}`)]))), side = (a) => (a > SIDE / 2 ? 1 : a < -SIDE / 2 ? -1 : 0);
  return { ...ground, at: (x, y) => { const u = side(x), v = side(y), land = found.get(u * 3 + v); return land ? land.at(x - u * SIDE, y - v * SIDE) : ground.at(x, y); } };
}

// 조각 [ox, oy] 안의 큰 건물을 짓는다. 모양 하나가 잘못되어도 동네는 그대로 선다
async function monuments(parts, ox, oy, lod, ground, piles, spans = null) {
  const mason = Object.assign(new Mason(...PLOT([ox, oy]), lod, ground, piles), { spans, strips: [] }); // spans: 한강 다리의 겉모양(tour-bridge.js)이 따라갈 판, strips: 그 다리가 제 교각을 세워 지도의 기둥을 뺄 곳
  for (const part of parts) try { mason.part = part; (await shapeOf(part))(mason); } catch (error) { console.error(part.shape, error); }
  return mason;
}

// 큰 건물의 앞뜰(sites.open)을 비운 나무들 [x, y, 높이, x, y, 높이, ...]
function wooded(flat, sites, px, py) {
  const kept = [];
  for (let i = 0; i < flat.length; i += 3) if (!sites.open(flat[i] + px, flat[i + 1] + py)) kept.push(flat[i], flat[i + 1], flat[i + 2]);
  return kept;
}

// 나중에 선 큰 건물에 묻힌 나무를 뺀다. 앞쪽 pines까지는 거리의 나무, 그 뒤는 조경의 나무다
function weed(shape, rings) {
  const hit = elbow(rings), kept = [];
  let pines = 0;
  for (let i = 0; i < shape.trees.length; i += 3) if (hit(shape.trees[i], shape.trees[i + 1]) > 0.4) { kept.push(shape.trees[i], shape.trees[i + 1], shape.trees[i + 2]); if (i < shape.pines) pines += 3; }
  shape.trees = kept;
  if (shape.pines !== undefined) shape.pines = pines;
}

// ── 가까운 조각 ─────────────────────────────────────────────

async function near(name, model, ox, oy) {
  const own = model.cores?.length ? await Promise.all(model.cores.map(heart)) : null; // 손으로 다듬은 단지의 땅이 든 조각
  const [px, py] = PLOT([ox, oy]), sites = sitesIn(px, py, SIDE / 2);
  const out = new Crate(ox, oy), data = { ...NONE, ...base, ...model, street: { ...BARE, ...model.street }, yard: null };
  const shape = Object.assign(shapes(data), { half: 200, rim: 240 }), { side, size, unit, heights } = model.ground, ground = groundOf({ ground: { side, sizes: [size], units: [unit], heights: [heights] } }, true);
  for (const b of shape.around) if (b.style === 5 && crossless(b.ring, px, py)) b.style = 0; // 절과 이슬람 사원에는 교회 종탑을 세우지 않는다
  shape.trees = wooded(shape.trees, sites, px, py);
  shape.decks = shape.decks.filter(({ pts }) => !sites.decked(pts, px, py));
  const lost = new Set(shape.around.flatMap(({ ring }, i) => (sites.gone(ring, px, py) ? [i] : []))); // 큰 건물이 대신 서는 집
  const beside = shapes({ ...data, around: model.beside.map((ring) => [ring, 100, 0, 0]), dress: [], trees: "" }).around, fine = tier.level > 2 ? 1024 : 512, kinds = 1024;
  if (own) {
    const from = (list, at) => list.map(([x, y]) => [x + at[0] - ox, y + at[1] - oy]);
    Object.assign(shape, {
      plots: own.flatMap(({ model: { plots }, at }) => plots.map((ring) => ({ ring: from(ring, at) }))), pines: shape.trees.length, trees: [...shape.trees, ...model.pines.flat()],
      tunnels: [...shape.tunnels, ...own.flatMap(({ model: one, at }) => shapes({ ...NONE, ...EMPTY, ...one, blocks: [], around: [], dress: [], trees: "" }).tunnels.map((t) => ({ ...t, pts: from(t.pts, at), made: true })))],
    });
  }
  Object.assign(shape, { flyovers: shape.street.flyovers.map((f) => new Flyover(f, ground)), spans: shape.decks.length ? new Spans(shape.decks, ground) : null });
  clearUnder(shape, ground); // 다리 밑에 못 서는 나무와 가로등은 땅을 칠하기 전에 뺀다
  const garden = own && ((canvas) => { const c = canvas.getContext("2d"); for (const { spots, at: [dx, dy] } of own) { c.save(); c.translate(dx - ox, dy - oy); paintBeds(canvas, [0, 0, 0], spots.filter(({ x, y }) => Math.abs(x + dx - ox) < HALF + 2 && Math.abs(y + dy - oy) < HALF + 2)); c.restore(); } });
  // 큰 건물을 먼저 지어, 헐린 집이 아니라 새 건물이 땅에 닿는 자리에 그늘을 칠한다
  const stuff = new Pile(20000), glow = new Glow(2000), grand = await monuments(sites.parts, ox, oy, 0, await wideGround(sites.parts, px, py, ground), { stuff, glow }, shape.spans);
  const pave = paveOf([{ pile: grand.grand }, { pile: stuff, painted: true }], grand.ground, grand.decks); // 아직 큰 건물만 쌓여 있을 때 읽는다
  shape.garden = grand.trees;
  if (grand.solids.length) weed(shape, grand.solids.map(({ ring }) => ring));
  const land = layPiece({ ...shape, around: [...shape.around.filter((_, i) => !lost.has(i)), ...grand.solids, ...beside] }, ground, [-HALF, -HALF, HALF * 2], fine, kinds, garden || undefined, SAID);
  out.add("top", land.top);
  out.add("road", land.road);
  for (const mesh of land.curbs.children) out.add("curb", mesh.geometry, { at: [mesh.userData.at[0] + ox, mesh.userData.at[1] + oy] });
  for (const mesh of land.marks.children) out.add("mark", mesh.geometry, { at: [mesh.userData.at[0] + ox, mesh.userData.at[1] + oy] });

  const yard = tier.level && (model.gates || model.spots) ? layYard(corners(model, ground), shape, ground, stuff, glow) : null, town = raiseTown(data, shape, ground, stuff, glow, model.skip, lost, (x, y) => sites.clear(x + px, y + py), [px, py]);
  out.pile("town", town.pile);
  if (town.homes) out.pile("homes", town.homes.shell);
  const [mall] = town.malls;
  if (mall) { out.add("mall", mall.group.children[0].geometry); out.add("mallGlass", mall.group.children[1].geometry); }
  const signs = hangSigns({ data, shape, ground, plans: town.plans, stuff, renderer: null });
  out.pile("stores", signs.stores);
  out.pile("boards", signs.boards);
  out.pile("prints", signs.prints);
  if (lost.size || grand.solids.length) { // 몸이 막히는 자리도 새 건물의 것으로 바꾼다
    town.plans = new Map(shape.around.flatMap((_, i) => (lost.has(i) ? [] : [town.plans.get(i)])).map((plan, i) => [i, plan])); // 번호를 남은 집에 맞춘다
    data.names = data.names.filter(([, x, y]) => ![...lost].some((i) => inside(x, y, shape.around[i].ring)));
    shape.around = [...shape.around.filter((_, i) => !lost.has(i)), ...grand.solids.map(({ ring, top }) => { const base = Math.min(...ring.map(([x, y]) => ground.at(x, y))); return { ring, base, height: top - base, look: 0, style: 0, luck: 0 }; })];
  }
  const named = [...boardsOf(data, { ...shape, tunnels: shape.tunnels.filter((t) => !t.made) }, ground, stuff), ...grand.boards];
  for (const make of [buildBridges, buildQuay, buildRails]) make(stuff, shape, ground);
  buildTunnels(stuff, { tunnels: shape.tunnels.filter((t) => !t.made) }, ground);
  if (shape.spans) buildSpans(shape.spans, stuff, ground, false, grand.strips);
  if (shape.floats.length) buildIslets(shape).forEach((mesh, i) => out.add(["stuff", "islet", "pane"][i], mesh.geometry));
  const footing = new Ledger(shape, ground), kits = new Kits(), above = buildFlyovers(shape.flyovers, stuff, kits), calm = (x, y) => sites.calm(x + px, y + py) || shape.room(x, y) < 2.6, props = furnish(data, shape, ground, (x, y, pad) => calm(x, y) || shape.room(x, y, 0.6) < 4.4 || footing.blocked(x, y, pad), kits, (x, y) => x >= -SIDE / 2 && x < SIDE / 2 && y >= -SIDE / 2 && y < SIDE / 2);
  above.meshes.forEach(({ geometry, userData: { at } }) => (at ? out.add("mark", geometry, { at: [at[0] + ox, at[1] + oy] }) : out.add("deck", geometry)));
  props.lamps.push(...above.lamps);
  const wires = stringAlleys(shape, beside, ground, props, kits, [ox, oy], calm);
  out.add("wire", wires.geometry());
  const doors = hangWalls(shape, ground, town.plans, stuff, props.lamps);
  const lot = parkCars(shape, beside, ground, props, { paths: model.paths.map((flat) => unring(flat)), doors, plans: town.plans, poles: wires.poles, stuff, age: (x, y) => ageOf(x + px, y + py), plots: shape.plots?.map((p) => p.ring), words: land.marks.userData.book, spot: [ox, oy], calm });
  if (lot.sheet) out.add("mark", lot.sheet);
  for (const { walls, posts, decks = [] } of yard ? [props, grand, yard] : [props, grand]) {
    for (const w of walls) footing.wall(...w);
    for (const p of posts) footing.post(...p);
    for (const [ring, top] of decks) footing.deck(ring, top);
  }
  const rocks = rocksOf(ground, [ox, oy], SIDE / 2, shape.trees, (x, y) => calm(x, y) || shape.room(x, y, 0.6) < 2 || footing.blocked(x, y, 1));
  for (let i = 0; i < rocks.length; i += 6) if (rocks[i + 4] > 0.6) footing.post(rocks[i], rocks[i + 1], rocks[i + 3] * 0.78, rocks[i + 2] + rocks[i + 4] * 0.6); // 무릎보다 높은 바위는 몸과 차를 막는다
  for (let i = 0; i < rocks.length; i += 6) { rocks[i] += ox; rocks[i + 1] += oy; }
  if (yard) { props.lamps.push(...yard.lights); for (const mesh of yard.meshes) out.add(mesh.userData.skin, mesh.geometry); }
  named.push(...(town.homes?.boards || []), ...(yard?.boards || []));
  const words = new Words([...named, ...kits.boards]);
  for (const { solid, glass, boards } of kits.rooms.values()) {
    out.pile("stuff", solid);
    out.pile("pane", glass);
    if (boards.length) out.add("word", words.mesh(boards).geometry);
  }
  if (named.length) out.add("word", words.mesh(named).geometry);
  out.pile("stuff", stuff);
  out.pile("glow", glow);
  out.pile("grand", grand.grand);
  out.pile("pane", grand.pane);

  const rows = Float32Array.from(footing.rows || []);
  for (let i = 0; i < rows.length; i += 9) { rows[i] += ox; rows[i + 1] += oy; rows[i + 2] += ox; rows[i + 3] += oy; }
  shape.elbow = elbow([...shape.around, ...beside].map(({ ring }) => ring));
  const trees = Trees.prototype.plant.call(null, shape, ground), { felt, low, box, grids } = ground, id = (i) => `${name}:${i}`, { street } = shape;
  const paved = new Uint8Array(kinds * kinds / 8);
  for (let i = 0; i < felt.kinds.length; i++) if (!felt.kinds[i]) paved[i >> 3] |= 1 << (i & 7);
  nets.set(name, { // 길을 엮을 때 다시 쓴다
    paved, kinds, x0: ox - HALF, y0: oy - HALF, cell: (HALF * 2) / kinds,
    drives: street.drives.map((d, i) => ({ ...d, id: id(i), pts: out.ring(d.pts) })), fences: street.fences.map((l) => out.ring(l)), stops: street.stops.map((s) => out.spot(s)), posts: street.posts.map((p) => out.spot(p)),
    walks: street.walks.map((w, i) => ({ ...w, id: id(`z${i}`), a: out.ring([w.a])[0], b: out.ring([w.b])[0] })),
    strolls: street.strolls.map((pts, i) => ({ id: id(`s${i}`), pts: out.ring(pts), width: 2.2 })), roads: shape.roads.map((r, i) => ({ ...r, id: id(`r${i}`), pts: out.ring(r.pts) })).filter((r) => r.pts.every(([x, y]) => Math.abs(x - ox) < SIDE / 2 + 60 && Math.abs(y - oy) < SIDE / 2 + 60)),
    schools: model.zones[0].filter(([n]) => /학교|칼리지|유치원|어린이집/.test(n)).flatMap(([, , polygons]) => polygons.map((p) => out.ring(unring(p[0])))),
  });
  const kept = firmGround(grids[0].slice(), side, size); // 원본은 화면 쪽으로 넘어간다
  Object.assign(nets.get(name), { at: (x, y) => kept.at(x - ox, y - oy), lamps: [...props.lamps, ...glow.pools].map(({ x, y, reach, power }) => ({ x: x + ox, y: y + oy, reach, power })), glows: signs.glows.map(([x, y, ...more]) => [x + ox, y + oy, ...more]) });
  if (signs.letters.cells.length) inks.set(name, signs.letters);
  const plan = paintPlan(shape, [-HALF, -HALF, HALF * 2], 512).transferToImageBitmap();
  out.given.push(plan);
  return [{
    name, at: [ox, oy], parts: out.parts, plan,
    land: { color: shrink(land.color, fine).map((a) => out.give(a)), kind: shrink(land.kind, kinds, true).map((a) => out.give(a)), lay: out.give(land.lay), fine, kinds, box: [ox - HALF, oy - HALF, HALF * 2] },
    words: wordsOf(out, words.map), marks: wordsOf(out, land.marks.userData.words, tier.level < 3), letters: { rows: signs.letters.rows, count: signs.letters.cells.length }, sheet: { ...signs.sheet, data: out.give(signs.sheet.data) },
    ground: { grid: out.give(grids[0]), side, size, low: out.give(low), box, felt: { ...felt, kinds: out.give(felt.kinds), tar: out.give(felt.tar) } },
    parked: out.give(lot.rows), bits: out.give(lot.bits), rocks: out.give(rocks), walls: out.give(rows), solids: footing.solids.map(({ ring }) => out.ring(ring)), floors: (footing.floors || []).map(({ ring, top }) => ({ ring: out.ring(ring), top })), pave: pave?.map(([key, high]) => [key, out.give(high)]), decks: shape.decks.map((d) => ({ ...d, pts: out.ring(d.pts) })),
    tunnels: footing.tunnels.filter((t) => !t.made).map((t) => ({ ...t, a: out.ring([t.a])[0], b: out.ring([t.b])[0] })), cuts: cutsOf({ tunnels: shape.tunnels.filter((t) => !t.made) }, ground).map((c) => ({ ...c, a: out.ring([c.a])[0] })),
    flyovers: shape.street.flyovers.map((f) => ({ ...f, line: out.ring(f.line) })),
    seats: own ? props.seats.map(([x, y, n]) => [x + n[0] * 0.5 + ox, y + n[1] * 0.5 + oy, 1.2]) : [], mall: mall && (({ plan, group }) => { const { data: wear, width } = group.children[0].userData.textures[0].image; return { floor: [plan.base, plan.first, plan.story, plan.top - plan.base], wear: out.give(wear.slice()), size: width }; })(mall),
    trees: trees.map((t) => out.spot(t)), lamps: props.lamps.map((l) => out.spot(l)), lenses: props.lenses.map((l) => out.spot(l)),
    paths: model.paths.map((flat) => out.ring(unring(flat))), panels: signs.panels.map((p) => ({ ...p, a: out.ring([p.a])[0] })),
    streets: signs.streets.map((s) => ({ ...s, at: out.ring([s.at])[0] })), fronts: Object.fromEntries(Object.entries(props.fronts).map(([ref, f]) => [ref, { ...f, at: out.ring([f.at])[0] }])),
    shops: signs.rooms.map((r) => ({ ...r, at: out.ring([r.at])[0] })), // 안을 들여다볼 수 있는 가게
    gates: town.homes ? entries(town.homes.blocks, ox, oy) : [], // 걸어 들어갈 수 있는 문
    around: shape.around.map(({ ring, base: foot, height, look, style }) => ({ ring: out.ring(ring), base: foot, height, look, style })),
    model: { zones: model.zones, exits: model.exits, station: model.station, line: model.line, dong: model.dong, names: model.names, schools: model.schools, labels: model.labels, floats: shape.floats },
  }, out.given];
}

// 단지의 문주와 놀이터, 정자, 운동시설(tour_yards.py). 문주는 그 자리의 찻길 폭에 맞춘다
function corners({ gates = [], spots = [] }, ground) {
  const fit = ([x, y, turn, wide, name, year, blocks]) => {
    const r = (turn * Math.PI) / 180, side = (s) => { let d = 0; while (d < 9 && ground.kindAt(x + Math.cos(r) * s * d, y - Math.sin(r) * s * d) === 0) d += 0.25; return d; }, a = side(-1), b = side(1);
    if (a + b < 1 || a + b > 15) return ["estateGate", x, y, turn, { name, year, wide, blocks }]; // 지도에 폭이 안 그려진 길
    const off = (b - a) / 2;
    return ["estateGate", x + Math.cos(r) * off, y - Math.sin(r) * off, turn, { name, year, blocks, way: (a + b) / 2, wide: wide - Math.abs(off) }];
  };
  return [
    ...gates.map(fit),
    ...spots.map(([x, y, turn, what], i) => [what, x, y, turn, what === "playground" ? { kind: Math.abs(Math.round(x * 7 + y)) % 3 } : {}]),
  ];
}

const unring = (flat) => { const out = []; for (let i = 0, x = 0, y = 0; i < flat.length; i += 2) { x += flat[i]; y += flat[i + 1]; out.push([x / 10, y / 10]); } return out; };

// ── 먼 동네 ─────────────────────────────────────────────────

const KNOWN = 1000; // look이 이보다 크면 단지 이름(homes)의 번호다

function housesOf(columns, names = []) { // tour_pieces.py의 houses
  if (!columns.length) return [];
  const [corners, x, y, dx, dy, height, style, foot, luck, look] = columns.map((c, i) => ([1, 2, 7].includes(i) ? steps(c) : bare(c))), out = [];
  let at = 0;
  corners.forEach((n, i) => {
    const ring = [[x[i], y[i]]];
    for (let k = 1; k < n; k++, at++) ring.push([ring[k - 1][0] + dx[at], ring[k - 1][1] + dy[at]]);
    out.push({ ring, height: height[i], style: style[i], base: foot[i], luck: luck[i], look: look[i] < KNOWN ? look[i] : 0, home: names[look[i] - KNOWN] });
  });
  return out;
}

const metres = (polygons) => polygons.map((p) => p.map((ring) => unring(ring).map(([x, y]) => [x * 10, y * 10])));

// 네모 하나의 땅. of(x, y)는 높이, 칸은 size(m)
function plate(out, skin, of, x0, y0, side, size, deep, more) {
  const wide = side + 1, grid = new Float32Array(wide * wide), half = (side * size) / 2;
  for (let j = 0; j < wide; j++) for (let i = 0; i < wide; i++) grid[j * wide + i] = of(x0 - half + i * size, y0 - half + j * size);
  const geometry = skirt(landGeometry(firmGround(grid, side, size)), side, undefined, deep), at = geometry.getAttribute("position").array;
  for (let i = 0; i < at.length; i += 3) { at[i] += x0; at[i + 2] -= y0; }
  out.add(skin, geometry, more);
}

// 다리와 고가를 x와 y가 0인 줄에서 끊어 네 칸으로 나눈다
function quarters(decks) {
  const out = [[], [], [], []];
  for (const d of decks) {
    let run = null, last = -1;
    const put = (q, p, h) => { if (q !== last || !run) { run = { ...d, pts: [], high: [] }; out[q].push(run); last = q; } run.pts.push(p); run.high.push(h); };
    d.pts.slice(1).forEach((b, i) => {
      const a = d.pts[i], cuts = [0, 1];
      for (const k of [0, 1]) if (a[k] * b[k] < 0) cuts.push(a[k] / (a[k] - b[k]));
      cuts.sort((p, q) => p - q);
      for (let c = 1; c < cuts.length; c++) {
        const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], high = (t) => d.high[i] + (d.high[i + 1] - d.high[i]) * t, m = at((cuts[c - 1] + cuts[c]) / 2), q = (m[0] >= 0) * 2 + (m[1] >= 0);
        if (q !== last || !run) put(q, at(cuts[c - 1]), high(cuts[c - 1]));
        put(q, at(cuts[c]), high(cuts[c]));
      }
    });
  }
  return out.map((list) => list.filter((d) => d.pts.length > 1));
}

const decksOf = (rows) => rows.filter(([kind]) => kind < 4).map(([kind, half, pts, high]) => ({ kind, half: half / 10, pts: unring(pts), high: high.map((h) => h / 10) }));

async function mid(name, model, ox, oy) {
  const out = new Crate(ox, oy), { side, size, unit, heights } = model.ground, ground = groundOf({ ground: { side, sizes: [size], units: [unit], heights: [heights] } }, true), groups = model.houses.map((g) => housesOf(g, model.homes));
  const roads = model.roads.map(([kind, wide, pts, level]) => ({ kind, width: wide / 10, pts: unring(pts), level })), areas = model.areas.map(([kind, p]) => [kind, metres(p)]);
  const woods = [], [px, py] = PLOT([ox, oy]), sites = sitesIn(px, py, TILE / 2);
  if (sites.any) groups.forEach((list, q) => { groups[q] = list.filter(({ ring }) => !sites.gone(ring, px, py)); });
  const rings = groups.flat().map(({ ring }) => ring);
  for (const [q, decks] of quarters(decksOf(model.decks).filter(({ pts }) => !sites.decked(pts, px, py))).entries()) { // 칸의 차례는 groups와 같다: 서남, 서북, 동남, 동북
    const cx = (q >> 1 ? 1 : -1) * SIDE / 2, cy = (q & 1 ? 1 : -1) * SIDE / 2, spot = { square: q }, pile = new Pile(2000);
    plate(out, "plate", ground.at, cx, cy, 25, 16, 3, spot);
    out.pile("town", raiseFar(groups[q], base.looks, [px, py]), spot);
    const spans = decks.length ? new Spans(decks, ground) : null;
    const parts = sites.parts.filter(({ at: [x, y] }) => (x >= px) * 2 + (y >= py) === q);
    const grand = parts.length ? await monuments(parts, ox, oy, 1, ground, { stuff: pile }, spans) : null;
    if (spans) buildSpans(spans, pile, ground, true, grand?.strips);
    if (grand) out.pile("grand", grand.grand, spot);
    out.pile("stuff", pile, spot);
    const flat = Array.from(new Int16Array(Uint8Array.from(atob(model.trees[q]), (c) => c.charCodeAt(0)).buffer), (v, i) => v / 10 + [cx, cy, 0][i % 3]), wood = { trees: sites.any ? wooded(flat, sites, px, py) : flat, spans };
    clearUnder(wood, ground);
    const solids = grand?.solids.map(({ ring }) => ring) || [];
    if (solids.length) weed(wood, solids);
    woods.push(Trees.prototype.plant.call(null, { trees: wood.trees, garden: grand?.trees, roads, areas, elbow: elbow([...rings, ...solids]) }, ground, [cx, cy]).map((t) => out.spot(t)));
  }
  const apart = Object.entries(model.core || {}).flatMap(([id, rows]) => { const list = housesOf(rows, model.homes); out.pile("town", raiseFar(list, base.looks, [px, py]), { core: id }); return list; }); // 단지를 따로 세우면 감출 집들
  mids.set(name, keep(model, [...groups.flat(), ...apart], out));
  return [{ name, at: [ox, oy], parts: out.parts, woods, ground: { grid: out.give(ground.grids[0]), side, size } }, out.given];
}

const held = (x, y) => Object.keys(PLOTS).find((id) => PLOTS[id].some((ring) => inside(x, y, ring))); // 그 자리가 든 단지의 번호

async function far(name, block, i0, j0) {
  const parts = [], given = [], grounds = {};
  for (const [tile, model] of Object.entries(block)) {
    const [i, j] = tile.split("_").map(Number), ox = i * TILE - origin[0], oy = j * TILE - origin[1], out = new Crate(ox, oy), pile = new Pile(400), side = TILE / 80, grid = Float32Array.from(model.ground), ground = firmGround(grid, side, 80), decks = decksOf(model.decks), [px, py] = PLOT([ox, oy]), sites = sitesIn(px, py, TILE / 2), houses = housesOf(model.houses, model.homes).filter(({ ring }) => !sites.gone(ring, px, py)), spot = { tile }, tall = sites.parts.filter((p) => p.far);
    plate(out, "plate", ground.at, 0, 0, side, 80, 12, spot);
    for (const b of houses) b.ring = slim(b.ring, 1.2);
    const whose = houses.map(({ ring }) => { const n = ring.length; return held(ring.reduce((s, p) => s + p[0], 0) / n + px, ring.reduce((s, p) => s + p[1], 0) / n + py); });
    for (const core of new Set(whose)) out.pile("town", raiseFar(houses.filter((_, k) => whose[k] === core), base.looks, [px, py], false), { ...spot, core }); // 손으로 다듬은 단지의 탑이 서면 감출 집은 따로 둔다
    const spans = decks.length ? new Spans(decks, ground) : null, grand = tall.length ? await monuments(tall, ox, oy, 2, ground, { stuff: pile }, spans) : null;
    if (spans) buildSpans(spans, pile, ground, true, grand?.strips);
    if (grand) out.pile("grand", grand.grand, spot);
    out.pile("stuff", pile, spot);
    parts.push(...out.parts);
    given.push(...out.given);
    grounds[tile] = grid;
    fars.set(tile, keep(model, [], out));
  }
  return [{ name, parts, grounds }, given];
}

// 땅 그림을 그릴 때 쓰는 것만, 세상의 자리로
function keep(model, houses, out) {
  const move = (polygons) => metres(polygons).map((p) => p.map((ring) => out.ring(ring)));
  return {
    x: out.ox, y: out.oy, areas: model.areas.map(([kind, p]) => [kind, move(p)]), water: move(model.water), pools: move(model.pools || []), around: houses.map(({ ring, hue }) => ({ ring: out.ring(ring), hue })),
    roads: model.roads.map(([kind, wide, pts, level = 0]) => ({ kind, width: wide / 10, pts: out.ring(unring(pts)), level })),
  };
}

const read = (canvas) => { const n = canvas.width, d = canvas.getContext("2d").getImageData(0, 0, n, n).data, up = new Uint8Array(d.length), line = n * 4; for (let j = 0; j < n; j++) up.set(d.subarray(j * line, (j + 1) * line), (n - 1 - j) * line); return up; }; // 남쪽부터

// 등불이 닿는 바닥의 그림
function light({ box }) {
  const seen = [...nets.values()], color = read(drawLight({ blocks: [] }, seen.flatMap((o) => o.lamps), seen.flatMap((o) => o.glows), box));
  // 넷째 값에는 땅의 높이를 적는다. 가로등은 제 발밑만 밝히므로, 언덕 위에서도 땅에서 얼마나 떨어졌는지를 알아야 한다
  const n = tier.glow, step = n >> 9, cell = (box[2] / n) * step, wide = n / step, high = new Float32Array(wide * wide).fill(NaN);
  let low = 1e9, top = -1e9;
  for (const { at, x0, y0 } of seen) if (at) {
    const [i0, j0, i1, j1] = [x0 + HALF - SIDE / 2 - box[0], y0 + HALF - SIDE / 2 - box[1], x0 + HALF + SIDE / 2 - box[0], y0 + HALF + SIDE / 2 - box[1]].map((v) => Math.min(wide, Math.max(0, Math.round(v / cell))));
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const h = (high[j * wide + i] = at(box[0] + (i + 0.5) * cell, box[1] + (j + 0.5) * cell)); if (h < low) low = h; if (h > top) top = h; }
  }
  const span = Math.max(1, top - low);
  for (let j = 0, o = 3; j < n; j++) for (let i = 0; i < n; i++, o += 4) { const h = high[Math.floor(j / step) * wide + Math.floor(i / step)]; color[o] = h === h ? ((h - low) / span) * 255 : 0; }
  return [{ box, color, size: n, foot: [low < 1e9 ? low : 0, span] }, [color.buffer]];
}

// 반씩 줄인 그림들. 그래픽 카드에게 시키면 화면이 멈칫하므로 여기서 셈해 준다. short면 화소마다 두 바이트(5551)다
function shrink(whole, n, short = false) {
  const out = [whole];
  for (let from = whole, m = n / 2; m >= 1; m /= 2) {
    const w = m * 2, to = short ? new Uint16Array(m * m) : new Uint8Array(m * m * 4);
    if (short) for (let j = 0, o = 0; j < m; j++) for (let i = 0; i < m; i++, o++) {
      const p = (j * w + i) * 2, a = from[p], b = from[p + 1], c = from[p + w], d = from[p + w + 1];
      to[o] = ((((a >> 11) + (b >> 11) + (c >> 11) + (d >> 11) + 2) >> 2) << 11) | ((((a >> 6 & 31) + (b >> 6 & 31) + (c >> 6 & 31) + (d >> 6 & 31) + 2) >> 2) << 6) | ((((a >> 1 & 31) + (b >> 1 & 31) + (c >> 1 & 31) + (d >> 1 & 31) + 2) >> 2) << 1) | ((a & 1) + (b & 1) + (c & 1) + (d & 1) > 1);
    }
    else for (let j = 0, o = 0; j < m; j++) for (let i = 0; i < m; i++) { const p = (j * w + i) * 8; for (let k = 0; k < 4; k++, o++) to[o] = (from[p + k] + from[p + 4 + k] + from[p + w * 4 + k] + from[p + w * 4 + 4 + k] + 2) >> 2; }
    out.push(from = to);
  }
  return out;
}

// 네 바이트 화소를 두 바이트로
const pack = (d) => { // 마지막 비트에는 숲 바닥(WILD)과 지붕(ROOFED)을 적는다
  const out = new Uint16Array(d.length / 4), five = (v) => ((v * 31 + 127) / 255) | 0;
  for (let o = 0, i = 0; o < out.length; o++, i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], told = r > 10 && r < 30 && (g > 240 || b > 240); out[o] = ((told ? 0 : five(r)) << 11) | (five(g) << 6) | (five(b) << 1) | told; }
  return out;
};

// 멀리까지의 땅 그림 한 장
function sheet({ from, box, size, kinds }) {
  const [x0, y0, span] = box, here = ({ x, y }) => x + 440 > x0 && x - 440 < x0 + span && y + 440 > y0 && y - 440 < y0 + span, seen = [...(from === "mid" ? mids : fars).values()].filter(here);
  const rough = from === "mid" ? [...fars].filter(([tile, o]) => !mids.has(tile) && here(o)).map(([, o]) => o) : []; // 아직 mid가 없는 구역은 far로 칠한다. 비워 두면 산도 강도 맨 포장으로 보인다
  const hues = seen.flatMap((o) => o.around.filter((_, i) => i % 9 === 0).map(({ hue }) => hue)).filter(Boolean), guess = { spots: rough.map(({ x, y }) => [x, y]), hues: hues.length ? hues : ["#9A9893"] };
  seen.push(...rough);
  const all = (key) => seen.flatMap((o) => o[key]);
  const order = ["works", "city"], areas = all("areas").sort((a, b) => order.indexOf(b[0]) - order.indexOf(a[0]));
  const { color, kind } = paintGround({ rough: true, guess, areas, water: all("water"), pools: all("pools"), around: all("around"), roads: all("roads"), blocks: [], trees: [], street: { tar: [], pave: [] } }, box, size, kinds, []);
  const pixels = { from, box, size, kinds, color: shrink(read(color), size), kind: shrink(pack(read(kind)), kinds, true) };
  return [pixels, [...pixels.color, ...pixels.kind].map((a) => a.buffer)];
}

// ── 다니는 길 ───────────────────────────────────────────────

// 조각마다 끊긴 차로를 잇는다. ends: [앞이, 뒤가] 아직 짓지 않은 곳으로 이어지는지
function sew(list, stands) {
  const key = ([x, y]) => `${Math.round(x * 2)}.${Math.round(y * 2)}`, starts = new Map(), long = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0), used = new Set(), out = [];
  for (const d of list) if (d.edge & 1) starts.set(key(d.pts[0]), [...(starts.get(key(d.pts[0])) || []), d]);
  const after = (d) => {
    const [x, y] = d.pts[d.pts.length - 1];
    if (!(d.edge & 2)) return null;
    for (const [a, b] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]]) for (const n of starts.get(key([x + a, y + b])) || []) if (n !== d && n.bus === d.bus && Math.hypot(n.pts[0][0] - x, n.pts[0][1] - y) < 0.4) return n;
    return null;
  }, next = new Map(list.map((d) => [d, after(d)])), fed = new Set([...next.values()].filter(Boolean));
  const beyond = ([x, y], [px, py]) => { const l = Math.hypot(x - px, y - py) || 1; return !stands(x + ((x - px) / l) * 3, y + ((y - py) / l) * 3); }; // 그 너머에 지은 조각이 없는지
  for (const start of [...list.filter((d) => !fed.has(d)), ...list]) { // 고리로 이어진 길은 아무 데서나 시작한다
    if (used.has(start)) continue;
    const one = { ...start, pts: [], gates: [], from: [], part: null }, more = [];
    let way = 0; // 한 토막이라도 땅 밑을 지나면 -1
    let at = 0, last = start;
    for (let d = start; d && !used.has(d); d = next.get(d)) {
      used.add(d);
      one.from.push([d.id, at]);
      one.gates.push(...d.gates.map((g) => ({ ...g, at: g.at + at })));
      if (d.part?.way < 0) way = -1;
      if (d.part) more.push(...(d.part.more || [[d.part.from, d.part.to]]).map(([a, b]) => [a + at, b + at]));
      one.pts.push(...(one.pts.length ? d.pts.slice(1) : d.pts));
      at += long(d.pts);
      last = d;
    }
    if (more.length) one.part = { way, from: more[0][0], to: more[more.length - 1][1], more };
    const n = one.pts.length;
    one.ends = [!!(start.edge & 1) && beyond(one.pts[0], one.pts[1]), !!(last.edge & 2) && beyond(one.pts[n - 1], one.pts[n - 2])];
    out.push(one);
  }
  return out;
}

function net(names) {
  const seen = names.map((n) => nets.get(n)).filter(Boolean), all = (key) => seen.flatMap((o) => o[key]);
  const under = (x, y) => seen.find((o) => Math.abs(x - o.x0 - HALF) <= SIDE / 2 && Math.abs(y - o.y0 - HALF) <= SIDE / 2);
  const paved = (x, y) => { const o = under(x, y); if (!o) return false; const at = Math.floor((y - o.y0) / o.cell) * o.kinds + Math.floor((x - o.x0) / o.cell); return !!(o.paved[at >> 3] & (1 << (at & 7))); };
  const roads = weave({ drives: sew(all("drives"), (x, y) => !!under(x, y)), fences: all("fences"), stops: all("stops"), isles: [] }, paved);
  const ways = tread({ roads: all("roads"), street: { strolls: all("strolls"), walks: all("walks"), posts: all("posts") } }, all("schools"), 1e9);
  return [{ names, ...roads, ...ways }, []];
}

// ── 시키는 대로 ─────────────────────────────────────────────

const JOBS = {
  async open({ level, common, at, url, font }) {
    use(level);
    JOBS.url = url;
    base = common;
    origin = at;
    if (font && self.fonts) { try { const face = new FontFace("Pretendard", `url(${font})`, { weight: "100 900" }); self.fonts.add(face); await face.load(); } catch { /* 없으면 기기의 글꼴로 쓴다 */ } }
    const images = Object.values(sheetOf(PAPER).uniforms).map(({ value: { image: { data, width, height, depth } } }) => [data, width, height, depth]);
    return [{ homes: images }, images.map(([data]) => data.buffer)];
  },
  async near({ name }) { const [i, j] = name.split("_").map(Number); return near(name, await text(JOBS.url("n", name)), i * SIDE - SIDE / 2 - origin[0], j * SIDE - SIDE / 2 - origin[1]); },
  async mid({ name }) { const [i, j] = name.split("_").map(Number); return mid(name, await text(JOBS.url("m", name)), i * TILE - origin[0], j * TILE - origin[1]); },
  async far({ name }) { const [i, j] = name.split("_").map(Number); return far(name, await text(JOBS.url("f", name)), i, j); },
  async core({ name }) { if (!hulls.has(name)) await hull(name); return core(name); },
  async hull({ name }) { return hull(name); },
  async drop({ kind, name }) { ({ near: nets, core: nets, mid: mids, hull: hulls }[kind])?.delete(name); if (kind === "far") { const [a, b] = name.split("_").map(Number); for (const key of [...fars.keys()]) { const [i, j] = key.split("_").map(Number); if (Math.floor(i / 4) === a && Math.floor(j / 4) === b) fars.delete(key); } } return [{}, []]; },
  // 가까운 가게의 안(tour-shop.js)과 거기 붙는 인쇄물. 거리에 선 뒤에야 쓰므로 그때 받는다
  async shop({ one }) { return (await import("./tour-shop.js?v=20261227hull1")).buildShop(one); },
  async prints({ part }) { const { drawPrints } = await import("./tour-shop-prints.js?v=20261227hull1"), full = drawPrints(new OffscreenCanvas(1, 1)), small = new OffscreenCanvas(full.width / part, full.height / part), c = small.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(full, 0, 0, small.width, small.height); const { data } = c.getImageData(0, 0, small.width, small.height); return [{ data, wide: small.width, high: small.height }, [data.buffer]]; },
  async sheet(ask) { return sheet(ask); },
  async light(ask) { return light(ask); },
  async ink({ name, first }) { // 간판 글자 여덟 줄
    const { rows, cells } = inks.get(name), last = first + STRIP >= rows, ink = inkOf(cells, first, last);
    if (last) inks.delete(name);
    return [ink, [ink.buffer]];
  },
  async net({ names }) { return net(names); },
};

let line = Promise.resolve(); // 한 번에 하나씩
self.onmessage = ({ data: { id, job, ...ask } }) => {
  if (job === "ahead") { load(JOBS.url(ask.kind, ask.name)).catch(() => {}); return; }
  if (job === "open") { const { root, tag } = ask; ask.url = (kind, name) => `${root}${kind}/${name}.json.br${tag}`; }
  line = line.then(async () => {
    const t = performance.now();
    try {
      const [out, given] = await JOBS[job](ask);
      forget();
      self.postMessage({ id, out, took: performance.now() - t }, [...new Set(given)]);
    } catch (error) { self.postMessage({ id, error: error?.stack || String(error) }); }
  });
};
