// 3D 임장의 이어 걷기: 동네를 조각으로 나눠, 앞으로 갈 쪽은 미리 짓고 지나온 쪽은 치운다. 그래서 로딩 화면 없이 계속 걷는다.
//   near  400m 조각. 걸어 다니는 곳. 걷는 사람에게서 AHEAD(m) 안의 것을 세운다
//   mid   800m 구역. 수백 m 밖의 집과 땅. near가 서면 그 자리의 4분의 1을 감춘다
//   far   3.2km. 스카이라인과 산. mid가 서면 그 자리를 감춘다
// 짓는 일은 화면 뒤의 일꾼(tour-maker.js)이 하고, 여기서는 받은 숫자를 그래픽 카드에 조금씩 올려 끼운다.
import { BufferAttribute, BufferGeometry, DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, RedFormat, RGFormat, Scene, ShaderMaterial, SRGBColorSpace, UnsignedShort5551Type, Vector3, Vector4, WebGLRenderTarget } from "./vendor/three.js?v=188c";
import { air } from "./tour-air.js?v=20261227hull1";
import { wireMaterial } from "./tour-alley.js?v=20261227hull1";
import { glowMaterial } from "./tour-glow.js?v=20261227hull1";
import { SITES, VISITS } from "./tour-sites.js?v=20261227hull1";
import { grandMaterial } from "./tour-grand.js?v=20261227hull1";
import { slices } from "./tour-feed.js?v=20261227hull1";
import { deckMaterial, Flyover } from "./tour-fly.js?v=20261227hull1";
import { ready, Veil } from "./tour-veil.js?v=20261227hull1";
import { Core, coreSkins, CUTS, dig, homesSkin, Hull } from "./tour-core.js?v=20261227hull1";
import { curbMaterial, feel, firmGround, landMaterial, NO_CUTS } from "./tour-land.js?v=20261227hull1";
import { paveAt } from "./tour-pave.js?v=20261227hull1";
import { Lane } from "./tour-lane.js?v=20261227hull1";
import { Lamps } from "./tour-life.js?v=20261227hull1";
import { matter } from "./tour-matter.js?v=20261227hull1";
import { mallMaterials, wearSheet } from "./tour-old.js?v=20261227hull1";
import { unpack } from "./tour-paint.js?v=20261227hull1";
import { isletGlass } from "./tour-river.js?v=20261227hull1";
import { paintMaterial } from "./tour-road.js?v=20261227hull1";
import { buildFar } from "./tour-sight.js?v=20261227hull1";
import { Baker, breakSign, signMaterials, signSheet, STRIP } from "./tour-signs.js?v=20261227hull1";
import { Spans } from "./tour-span.js?v=20261227hull1";
import { storesMaterial } from "./tour-stores.js?v=20261227hull1";
import { tier } from "./tour-tier.js?v=20261227hull1";
import { townMaterial } from "./tour-town.js?v=20261227hull1";
import { season } from "./tour-tree.js?v=20261227hull1";
import { CELL, Footing, namer, Paths, STEP } from "./tour-walk.js?v=20261227hull1";
import { wordMaterial } from "./tour-word.js?v=20261227hull1";
import { paneMaterial, stuffMaterial } from "./tour-world.js?v=20261227hull1";

const SIDE = 400, TILE = 800, BLOCK = 3200;
const AHEAD = [220, 250, 320, 400], SLACK = [70, 75, 90, 100]; // near를 짓는 기본 거리(m, 단계마다)와 뒤에서 치우는 여유. 고속 주행 시에는 앞쪽 방향으로만 좁게 길게 미리 짓는다
const HEAVY = [70, 90, 170, 1e9]; // near를 모두 합쳐 그래픽 메모리에 둘 만큼(MB). 빽빽한 동네를 빨리 지날 때 넘지 않게, 급하지 않은 것은 미룬다
const MID = 800, FAR = [3600, 4200, 5200, 6400]; // mid를 짓는 거리, 단계마다 far를 짓는 거리
const MOST = [1, 1, 2, 9]; // 손으로 다듬은 단지를 한꺼번에 세우는 수. 넘치면 가까운 것만 세우고, 나머지는 중간 거리의 집으로 보인다
const SWIFT = 75; // 이보다 빠른(m/s) 드론 아래에는 near를 새로 짓지 않는다. 짓는 사이에 지나가 버리고, 높은 데서는 mid와 다르지 않다
const BUDGET = 3; // 걷는 동안 한 화면에 쓰는 시간(ms). 고속 주행 중에는 조금 늘린다
const NONE = { blocks: [], bridges: [], tunnels: [], fountain: [], floats: [], flyovers: [], areas: [], water: [], pools: [], rails: [], footbridges: [], trees: [], around: [], decks: [], plots: [], roads: [] };
const CAST = new Set(["town", "homes", "grand", "stuff", "boards", "islet", "mall", "rock", "leaf", "tower0", "tower1", "tower2"]), DEAF = new Set(["glow", "pane", "wire"]); // 그림자를 만드는 것, 그림자를 받지 않는 것
const ORDER = { mark: 1, rails: 6, prints: 8, wire: 12, water: 15, pane: 20, glow: 58 };

const key = (i, j) => i * 8192 + j;
const at = (name) => name.split("_").map(Number);
const gap = (x, y, [x0, y0, x1, y1]) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1)); // 네모까지의 거리

// 꼴을 감싸는 공. 꼴은 올리자마자 버리므로 일꾼이 잰 것을 그대로 쓴다
const around = ([x, h, z, r]) => { const o = new BufferGeometry(); o.setAttribute("position", new BufferAttribute(new Float32Array([x - r - 1, h, z, x + r + 1, h, z]), 3)); o.computeBoundingSphere(); return o.boundingSphere; };


// ── 발판 ────────────────────────────────────────────────────

// 조각마다 따로 만든 벽을 하나처럼 읽는다
class Floor extends Footing {
  constructor(stream) {
    super(NONE, stream.ground);
    this.stream = stream;
  }

  beyond(x, y) { return !this.stream.under(x, y); } // 아직 짓지 않은 곳에는 들어서지 않는다

  near(x, y) {
    const spot = Math.floor(x / CELL) * 10007 + Math.floor(y / CELL);
    let found = this.cells.get(spot);
    if (!found) {
      found = [];
      for (const { walls } of this.stream.stood()) { const more = walls.get(spot); if (more) found = found.length ? found.concat(more) : more; }
      if (found.length && rim(x, y, 24)) found = this.sift(found);
      this.cells.set(spot, found);
    }
    return found;
  }

  // 서 있는 조각이 바뀌었다
  weave() {
    const list = this.stream.stood(), near = [...this.stream.near.values()], decks = list.flatMap((p) => p.out.decks || []), cores = this.stream.owns();
    this.cells.clear();
    this.solids = list.flatMap((p) => p.solids);
    this.decks = list.flatMap((p) => p.floors);
    this.stream.paves = near.filter((p) => p.pave);
    this.spans = decks.length ? new Spans(decks, this.ground, 1e9) : null;
    this.tunnels = [...cores.flatMap((c) => c.tunnels), ...near.flatMap((p) => p.out.tunnels)];
    this.cuts = [...cores.flatMap((c) => c.cuts), ...near.flatMap((p) => p.out.cuts)];
    this.flyovers = near.flatMap((p) => p.out.flyovers.map((f) => (f.built ||= new Flyover(f, this.ground))));
  }
}

const rim = (x, y, most) => [x, y].some((v) => Math.abs(v - Math.round(v / SIDE) * SIDE) < most); // 조각의 금 언저리

// 지도에 횡단보도가 없어 끊긴 길들을 잇는다: 벽이 막지 않는 가장 가까운 두 자리끼리. 찻길을 건너는 셈이라 멀리 치고, 횡단보도가 있으면 그리로 간다
function bridge(web, most = 60) {
  const { at, next } = web, part = new Int32Array(at.length).fill(-1), cells = new Map(), close = [], cell = (i, j) => i * 100003 + j;
  let parts = 0;
  for (let n = 0; n < at.length; n++) {
    if (part[n] < 0) { const queue = [n]; part[n] = parts; while (queue.length) for (const [m] of next[queue.pop()]) if (part[m] < 0) { part[m] = parts; queue.push(m); } parts++; }
    const spot = cell(Math.floor(at[n][0] / most), Math.floor(at[n][1] / most)), here = cells.get(spot);
    if (here) here.push(n); else cells.set(spot, [n]);
  }
  for (let n = 0; n < at.length; n++) { // 자리마다 다른 길의 가장 가까운 자리 하나씩
    const [x, y] = at[n], i = Math.floor(x / most), j = Math.floor(y / most), best = new Map();
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const m of cells.get(cell(i + a, j + b)) || []) {
      if (part[m] <= part[n]) continue;
      const d = Math.hypot(at[m][0] - x, at[m][1] - y);
      if (d < most && d < (best.get(part[m])?.[0] ?? 1e9)) best.set(part[m], [d, n, m]);
    }
    close.push(...best.values());
  }
  const boss = Array.from({ length: parts }, (_, i) => i), top = (i) => { while (boss[i] !== i) i = boss[i] = boss[boss[i]]; return i; }, tries = new Map();
  for (const [, n, m] of close.sort((a, b) => a[0] - b[0])) {
    const a = top(part[n]), b = top(part[m]), pair = part[n] * 65536 + part[m], tried = tries.get(pair) || 0;
    if (a === b || tried > 12) continue;
    tries.set(pair, tried + 1);
    if (!web.open(n, m)) continue;
    web.join(n, m, 3);
    boss[a] = b;
  }
}

// ── 이어 걷기 ───────────────────────────────────────────────

export class Stream {
  // pieces: pieces.json, tile: 처음 연 구역, start: 처음 설 자리(그 구역에서 본 x, y)
  constructor(tour, pieces, tile, start) {
    const [i, j] = at(tile), home = [i * TILE + start[0], j * TILE + start[1]], origin = home.map((v) => Math.round(v / BLOCK) * BLOCK);
    Object.assign(this, { tour, pieces, origin, shift: [i * TILE - origin[0], j * TILE - origin[1]], near: new Map(), mids: new Map(), fars: new Map(), grounds: new Map(), making: null, tray: [], dirty: new Set(), waits: new Map(), late: new Map(), paves: [], goal: null, keep: new Map(), used: new Set() });
    this.spot = [home[0] - origin[0], home[1] - origin[1]]; // 처음 설 자리(세상의 자리)
    this.lists = { near: new Set(pieces.near), mid: new Set(pieces.mid), far: new Set(pieces.far) };
    this.hearts = new Map(); // 손으로 다듬은 단지의 땅이 든 조각과 그 단지들
    for (const [id, { near }] of Object.entries(pieces.cores || {})) for (const name of near) this.hearts.set(name, [...(this.hearts.get(name) || []), id]);
    this.veil = new Veil(); // 먼 모습과 가까운 모습을 서서히 갈아 끼운다
    this.cores = new Map(); // 마당까지 서 있는 단지. own이 tour-core.js의 Core다
    this.hulls = new Map(); // 탑이 서 있는 단지. own이 tour-core.js의 Hull이다. 도시가 보이는 데까지 서 있어서 드론으로 멀어져도 겉모습이 같다
    this.seats = Object.entries(pieces.cores || {}).map(([id, { near }]) => { const list = near.map(at), [xs, ys] = [0, 1].map((k) => list.map((v) => v[k])); return [id, [Math.min(...xs) * SIDE - SIDE, Math.min(...ys) * SIDE - SIDE, Math.max(...xs) * SIDE, Math.max(...ys) * SIDE]]; });
    this.ground = { at: this.high, foot: (x, y, most) => { const p = this.under(x, y); return this.paved(x, y, p ? p.ground.foot(x - p.x, y - p.y) : this.high(x, y), most); }, sink: (x, y) => { const p = this.under(x, y); return p ? p.ground.sink(x - p.x, y - p.y) : 0; }, kindAt: (x, y) => { const p = this.under(x, y); return p ? p.ground.kindAt(x - p.x, y - p.y) : 1; }, wildAt: (x, y) => !!this.under(x, y)?.ground.wildAt(x - this.under(x, y).x, y - this.under(x, y).y), farKind: () => 0 };
    this.footing = new Floor(this);
    const stream = this;
    this.shape = { ...NONE, get blocks() { return stream.tour.core?.blocks || NONE.blocks; }, get spans() { return stream.footing.spans; }, get around() { return stream.around ||= [...stream.near.values()].flatMap((p) => p.out.around); } };
    this.signs = { get panels() { return stream.panels ||= [...stream.near.values()].flatMap((p) => p.out.panels); }, crack: (id, panel) => { const sheet = panel?.piece?.sheet; if (sheet) breakSign(sheet, id); } };
    this.trees = [];
    this.lamps = null;
    this.group = new Group();
    this.sheets = {};
    this.box = [0, 0, 1]; // 작은 지도의 네모
  }

  // 처음 연 구역에서 본 자리와 세상의 자리
  into([x, y]) { return [x + this.shift[0], y + this.shift[1]]; }

  home(x, y) { return [x + this.origin[0], y + this.origin[1]]; } // 구역 0,0에서 본 자리

  stood() { return [...this.near.values(), ...this.cores.values()]; } // 발판이 있는 것들

  owns() { return [...this.cores.values()].map((p) => p.own); }

  // 그 자리에 서 있는 near
  under(x, y) {
    const { last, origin } = this;
    if (last && x >= last.x - 200 && x < last.x + 200 && y >= last.y - 200 && y < last.y + 200) return last;
    const p = this.near.get(key(Math.floor((x + origin[0] + SIDE) / SIDE), Math.floor((y + origin[1] + SIDE) / SIDE)));
    if (p) this.last = p;
    return p;
  }

  high = (x, y) => {
    const p = this.under(x, y);
    if (p) return p.ground.at(x - p.x, y - p.y);
    const i = Math.round((x + this.origin[0]) / TILE), j = Math.round((y + this.origin[1]) / TILE), g = this.mids.get(key(i, j))?.ground || this.grounds.get(key(i, j));
    return g ? g.at(x + this.origin[0] - i * TILE, y + this.origin[1] - j * TILE) : 0;
  };

  // ── 일꾼 ──────────────────────────────────────────────────

  call(job, ask = {}) {
    const id = (this.count = (this.count || 0) + 1);
    return new Promise((done, fail) => { this.waits.set(id, { done, fail, job, ask }); this.worker.postMessage({ id, job, ...ask }); });
  }

  hire() {
    const url = new URL("./tour-maker.js?v=20261227hull1", import.meta.url), { looks, trades, floor, listed, view, step } = this.pieces;
    this.worker = new Worker(url, { type: "module" });
    this.worker.onmessage = ({ data: { id, out, error, took } }) => {
      const wait = this.waits.get(id);
      this.waits.delete(id);
      if (!wait) return;
      if (error) { wait.fail(new Error(`${wait.job} ${wait.ask.name || ""}: ${error}`)); return; }
      (this.log ||= []).push([wait.job, wait.ask.name || "", Math.round(took)]);
      wait.done(out);
    };
    this.worker.onerror = (e) => { const error = new Error(e.message || "worker"); this.broke = error; for (const { fail } of this.waits.values()) fail(error); this.waits.clear(); };
    return this.call("open", { level: tier.level, common: { looks, trades, floor, listed, view, step }, at: this.origin, root: new URL("./tour/t/", import.meta.url).href, tag: new URL(import.meta.url).search, font: new URL("/assets/fonts/PretendardVariable.woff2", location.href).href });
  }

  // ── 열기 ──────────────────────────────────────────────────

  // 막이 걷히기 전에: 설 자리의 둘레와 멀리까지의 땅을 세운다
  async open(renderer, told, gone) {
    this.renderer = renderer;
    this.dot = new WebGLRenderTarget(1, 1);
    this.blank = new ShaderMaterial({ vertexShader: "void main() { gl_Position = vec4(2., 2., 2., 1.); }", fragmentShader: "void main() { gl_FragColor = vec4(0.); }" });
    this.dye();
    const { homes } = await this.hire(), skin = homesSkin(homes), dot = this.primer.children[0].geometry, mesh = new Mesh(dot, skin.material);
    for (const t of skin.textures) { this.used.add(t); this.load(t); }
    this.skins.homes = ready(skin.material);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.primer.add(mesh);
    this.once = Object.values(this.skins).flatMap((base) => this.veil.warm(base)).map((m) => { const one = new Mesh(dot, m); one.receiveShadow = true; one.frustumCulled = false; one.onAfterRender = () => { one.userData.seen = true; }; this.primer.add(one); return one; }); // 막(tour-veil.js)의 재료는 한 번만 그려 보면 된다
    const first = this.wants(this.spot, 0).filter(({ kind, d }) => kind !== "hull" && (kind !== "near" || d < 180));
    let n = 0;
    for (const want of first) {
      if (gone()) return;
      for (const core of this.due(this.spot[0] + this.origin[0], this.spot[1] + this.origin[1], first).filter((id) => !this.cores.has(id))) {
        for (const kind of ["hull", "core"]) {
          const out = await this.call(kind, { name: core });
          if (gone()) return;
          this.receive({ kind, name: core, i: 0, j: 0 }, out);
          await this.empty();
        }
      }
      const out = await this.call(want.kind, { name: want.name });
      if (gone()) return;
      this.receive(want, out);
      await this.empty();
      if (gone()) return;
      told(++n / (first.length + 3));
    }
    for (const from of ["far", "mid"]) { await this.repaint(from, this.spot); told(++n / (first.length + 3)); }
    await this.pour(this.spot);
    this.net = this.sew(await this.call("net", { names: this.names() }));
    this.settle();
    this.mark();
  }

  names() { return [...this.near.values()].map((p) => p.name); }

  // 재료는 하나씩만 짓고 조각끼리 나눠 쓴다. 그림이 조각마다 다른 것(땅, 간판, 글자)만 따로 짓는다
  dye() {
    const town = townMaterial(this.renderer), slot = (value) => ({ value }), none = new Vector3(9e5, 9e5, 1);
    this.soil = { ...matter, uSeason: season.uSeason, uTurn: slot(0), ...NO_CUTS(CUTS), uLand1: slot(null), uKind1: slot(null), uBox1: slot(none), uLand2: slot(null), uKind2: slot(null), uBox2: slot(none) };
    const bare = { ...this.soil, uLand0: slot(null), uKind0: slot(null), uLay: slot(null), uBox0: slot(none), uYard: slot(new Vector4()) };
    for (const t of town.textures) this.used.add(t);
    this.skins = { town: town.material, curb: curbMaterial(), stuff: stuffMaterial(), islet: isletGlass(), pane: paneMaterial(), glow: glowMaterial(), stores: storesMaterial(), plate: landMaterial(bare, 0), mark: paintMaterial(null), deck: deckMaterial(), grand: grandMaterial(), wire: wireMaterial() };
    if (this.hearts.size) { const { wall, glass } = mallMaterials([0, 0, 1, 1], this.texture(null, new Uint8Array(4), 1, 1, {})); Object.assign(this.skins, coreSkins(), { mall: wall, mallGlass: glass }); }
    // 처음 보는 재료 때문에 걷다가 멈칫하지 않게, 조각마다 짓는 재료도 하나씩 미리 지어 쥐고 있는다
    this.primer = new Group();
    const dot = new BufferGeometry(), own = signMaterials({ uText: slot(null), uSigns: slot(null) });
    dot.setAttribute("position", new BufferAttribute(new Float32Array(9), 3));
    dot.setAttribute("normal", new BufferAttribute(new Float32Array(9), 3));
    for (const [skin, material] of Object.entries({ ...this.skins, road: landMaterial(bare, 1), word: wordMaterial(null), boards: own.boards, prints: own.prints })) { const mesh = new Mesh(dot, ready(material)); mesh.receiveShadow = !DEAF.has(skin); mesh.frustumCulled = false; this.primer.add(mesh); }
    this.group.add(this.primer);
  }

  // ── 무엇을 지을지 ─────────────────────────────────────────

  // 고속 주행 시 앞쪽 진행 방향으로만 뻗는 선행 점들(옆·뒤로 메모리가 부풀지 않게)
  probes([x, y], vx = 0, vy = 0) {
    const speed = Math.hypot(vx, vy);
    if (speed < 12) return [[x, y, AHEAD[tier.level]]];
    const ux = vx / speed, uy = vy / speed, lead = Math.min(480, speed * 7.5), mid = Math.min(240, lead * 0.5), narrow = Math.min(180, AHEAD[tier.level] * 0.72);
    return [[x, y, AHEAD[tier.level] * (1 - 0.4 * Math.min(1, speed / 45))], [x + ux * mid, y + uy * mid, narrow + 20], [x + ux * lead, y + uy * lead, narrow]];
  }

  // 자리 [x, y]에서 필요한 조각을 급한 차례로. probes: 현재 자리와 앞쪽 선행 점들
  wants([x, y], speed, probes = [[x, y, AHEAD[tier.level]]]) {
    const { origin } = this, out = [], gx = x + origin[0], gy = y + origin[1];
    const pts = probes.map(([px, py, r]) => [px + origin[0], py + origin[1], r]);
    const look = (kind, size, first, far, has, rank, list) => {
      const xs = list.flatMap(([px, , r]) => [px - r, px + r]), ys = list.flatMap(([, py, r]) => [py - r, py + r]);
      const [i0, i1, j0, j1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map((v) => Math.floor((v - first) / size));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const name = `${i}_${j}`;
        if (!this.lists[kind].has(name) || has.has(key(i, j))) continue;
        const box = [first + i * size, first + j * size, first + (i + 1) * size, first + (j + 1) * size];
        let best = 1e9;
        for (let k = 0; k < list.length; k++) {
          const d = gap(list[k][0], list[k][1], box);
          if (d <= list[k][2]) best = Math.min(best, d + k * 25);
        }
        if (best < 1e9) out.push({ kind, name, i, j, d: best, rank: rank(best) });
      }
    };
    if (speed <= SWIFT) look("near", SIDE, -SIDE, AHEAD[tier.level], this.near, (d) => d, pts);
    const farLead = pts[pts.length - 1];
    look("mid", TILE, -TILE / 2, MID, this.mids, (d) => 120 + d * 0.25, [[gx, gy, MID], [farLead[0], farLead[1], MID]]);
    look("far", BLOCK, -TILE / 2, FAR[tier.level], this.fars, (d) => (speed > SWIFT ? d * 0.07 : 260 + d * 0.05), [[gx, gy, FAR[tier.level]]]); // 빨리 나는 드론은 멀리까지의 땅부터
    for (const [name, box] of this.seats) { const d = gap(gx, gy, box); if (!this.hulls.has(name) && d <= FAR[tier.level]) out.push({ kind: "hull", name, i: 0, j: 0, d, rank: 130 + d * 0.1 }); }
    return out.sort((a, b) => a.rank - b.rank);
  }

  // 0.25초마다: 멀어진 것을 치우고 다음 일을 시킨다
  mind({ x, y, vx = 0, vy = 0 }) {
    if (this.broke) return;
    if (this.goal) { [x, y] = this.goal; vx = vy = 0; }
    const speed = Math.hypot(vx, vy), slack = SLACK[tier.level] * (speed > 22 ? 0.4 : 1), probes = this.probes([x, y], vx, vy), gx = x + this.origin[0], gy = y + this.origin[1];
    const pts = probes.map(([px, py, r]) => [px + this.origin[0], py + this.origin[1], r]);
    this.eye = [x, y];
    this.swift = speed > SWIFT;
    this.fast = speed > 22; // 시속 80km 넘으면 업로드 예산을 조금 늘려 고속 주행 중에도 앞 조각이 밀리지 않게 한다
    const keepNear = (p) => { const box = [p.gx - SIDE / 2, p.gy - SIDE / 2, p.gx + SIDE / 2, p.gy + SIDE / 2]; return pts.some(([ax, ay, r]) => gap(ax, ay, box) <= r + slack); };
    const far = (p, half) => Math.min(...[[gx, gy], ...(this.hold ? [this.hold] : []), [pts[pts.length - 1][0], pts[pts.length - 1][1]]].map(([a, b]) => gap(a, b, [p.gx - half, p.gy - half, p.gx + half, p.gy + half])));
    for (const p of [...this.near.values()]) if (!keepNear(p)) this.drop(p);
    for (const p of [...this.mids.values()]) if (far(p, TILE / 2) > MID + 320) this.lose(p);
    for (const p of [...this.fars.values()]) if (far(p, BLOCK / 2) > FAR[tier.level] + 1500) this.fade(p);
    for (const [id, box] of this.seats) if (this.hulls.has(id) && !this.cores.has(id) && gap(gx, gy, box) > FAR[tier.level] + 900) this.strip(id);
    if (this.making || this.tray.length) return;
    const now = performance.now(), all = this.wants([x, y], speed, probes);
    const due = this.due(gx, gy, all);
    for (const id of [...this.cores.keys()]) if (!due.includes(id)) this.raze(id);
    const list = all.filter(({ kind, name }) => (this.late.get(kind + name) || 0) < now), close = ({ gx: a, gy: b }) => gap(gx + vx * 1.5, gy + vy * 1.5, [a - SIDE / 2, b - SIDE / 2, a + SIDE / 2, b + SIDE / 2]) < Math.max(110, speed * 3), full = list[0]?.kind === "near" && this.full((p) => close(p) || gap(gx, gy, [p.gx - SIDE / 2, p.gy - SIDE / 2, p.gx + SIDE / 2, p.gy + SIDE / 2]) < list[0].d + 20, gx, gy); // 지으려는 것만큼 가까운 것은 치우지 않는다. 치우면 서로 번갈아 짓고 치우기를 되풀이한다
    const [first, ...after] = full ? list.filter(({ kind, i, j }) => kind !== "near" || close({ gx: i * SIDE - SIDE / 2, gy: j * SIDE - SIDE / 2 })) : list;
    const core = due.find((id) => !this.cores.has(id) && (this.near.size || first) && (first?.kind !== "near" || first.d > 60 || this.hearts.get(first.name)?.includes(id))), next = core ? { kind: this.hulls.has(core) ? "core" : "hull", name: core, i: 0, j: 0, d: 0 } : first; // 단지의 땅보다 집을 먼저 세운다
    if (core) { if ((this.late.get(next.kind + core) || 0) > now) return; if (first) after.unshift(first); }
    // 급한 조각이 없으면 땅 그림과 길을 고친다
    const chore = this.chore(x, y, next);
    if (chore) { this.making = chore.catch((e) => console.error(e)).finally(() => { this.making = null; }); return; }
    if (!next) return;
    for (const { kind, name } of after.slice(0, 3)) if (!this.sent?.has(kind + name)) { (this.sent ||= new Set()).add(kind + name); this.worker.postMessage({ job: "ahead", kind: kind === "hull" ? "c" : kind[0], name }); }
    this.sent?.delete(next.kind + next.name);
    this.making = this.call(next.kind, { name: next.name }).then((out) => this.receive(next, out), (error) => { // 받지 못했으면 잠시 뒤에 다시 해 본다
      console.error(error);
      this.late.set(next.kind + next.name, performance.now() + 4000);
    }).finally(() => { this.making = null; });
  }

  // 서 있어야 하는 단지들: 땅이 서 있거나 곧 설 것 가운데 가까운 차례로. 서 있던 것은 40m쯤 봐준다
  due(gx, gy, wants) {
    const far = new Map();
    for (const { kind, name } of [...this.near.values(), ...wants]) if (kind === "near") for (const id of this.hearts.get(name) || []) {
      const [i, j] = at(name), d = gap(gx, gy, [i * SIDE - SIDE, j * SIDE - SIDE, i * SIDE, j * SIDE]) - (this.cores.has(id) ? 40 : 0);
      if (d < (far.get(id) ?? 1e9)) far.set(id, d);
    }
    return [...far].sort((a, b) => a[1] - b[1]).slice(0, MOST[tier.level]).map(([id]) => id);
  }

  // 하나를 더 지으면 HEAVY를 넘는지. 넘으면 곧 디딜 곳이 아닌 것부터 먼 차례로 치워 본다
  full(needed, gx, gy) {
    const list = [...this.near.values()], own = [...this.cores.values(), ...this.hulls.values()].reduce((s, p) => s + p.weight, 0), sum = () => list.reduce((s, p) => s + p.weight, 0), total = () => own + sum();
    if (!list.length) return false;
    const one = sum() / list.length, over = () => total() + one > HEAVY[tier.level];
    list.sort((a, b) => Math.hypot(a.gx - gx, a.gy - gy) - Math.hypot(b.gx - gx, b.gy - gy));
    for (let i = list.length - 1; i >= 0 && over(); i--) if (!needed(list[i])) this.drop(list.splice(i, 1)[0]);
    return over();
  }

  chore(x, y, next) {
    const { sheets, dirty, swift } = this, off = (o, most) => !o || Math.hypot(x - o.x, y - o.y) > most, near = ["near", "core", "hull"].includes(next?.kind) ? next.d : 1e9;
    if (dirty.has("net") && near > 60) { dirty.delete("net"); return this.call("net", { names: this.names() }).then((net) => this.tray.push(() => this.rewire(net))); }
    if (off(sheets.far, swift && next ? 3500 : 1800)) return this.repaint("far", [x, y]);
    if (swift && next) return null; // 빨리 나는 드론에는 땅과 집이 먼저다. 땅 그림은 틈이 날 때 고친다
    if (off(sheets.mid, swift ? 900 : 380) || (dirty.has("mid") && next?.kind !== "mid")) return this.repaint("mid", [x, y]);
    if (dirty.has("far") && next?.kind !== "far") return this.repaint("far", [x, y]);
    if (near > 100 && (off(this.lit, swift ? 700 : 260) || dirty.has("light"))) return this.pour([x, y]);
    return null;
  }

  // 화면마다: 받아 둔 것을 조금씩 올린다
  tick() {
    const until = performance.now() + (this.fast ? 5.5 : BUDGET) * Math.max(0.25, Math.min(1, this.tour.beat / 16)); // 화면이 자주 바뀌는 모니터에서는 그만큼 잘게 나눈다
    while (this.tray.length && performance.now() < until && !this.tray[0].wait?.()) this.tray.shift()();
    this.swap();
    if (this.goal && this.under(...this.goal) && !this.tray.length && !this.short()) { const { done } = this; this.goal = this.done = null; done?.(); }
  }

  // 그 자리를 먼저 짓는다. 다 지으면 끝난다
  // wide: 디딜 조각 하나가 아니라 둘레까지 다 지을지, hold: 그동안 하늘에서 내려다보고 있어 치우면 안 되는 자리
  rush(x, y, { wide = false, hold = null } = {}) {
    Object.assign(this, { goal: [x, y], wide, hold: hold && this.home(...hold) });
    const wait = new Promise((done) => { this.done = done; });
    this.mind({ x, y });
    return wait;
  }

  cancelRush() { this.goal = this.done = this.hold = null; }

  // 받아 둔 것을 지금 다 올린다. 막 뒤에서만 쓴다
  async empty() { while (this.tray.length) { await this.tray[0].wait?.(); this.tray.shift()?.(); } }

  short() { return this.wide && (this.making || this.wants(this.goal, 0).some(({ kind, d }) => d < { near: 110, mid: 500, far: 1500 }[kind])); } // 둘레가 아직 모자라는지

  known(x, y) { return this.lists.near.has(`${Math.floor((x + this.origin[0] + SIDE) / SIDE)}_${Math.floor((y + this.origin[1] + SIDE) / SIDE)}`); } // 지을 수 있는 곳인지

  mapped(x, y) { return this.lists.mid.has(this.tileAt(x, y)); } // 드론이 날아갈 수 있는 곳인지. 집과 땅이 있는 곳까지다

  // 드론이 (ux, uy) 쪽으로 낼 수 있는 속도(m/s). 멀리까지의 땅보다, 낮게 날 때는(low) 가까운 집들보다 앞서 가지 않게 한다. 자료가 오지 않아도 멈추지는 않는다
  limit(x, y, ux, uy, low) {
    const gx = x + this.origin[0], gy = y + this.origin[1], bare = (list, has, d, size, first) => { const i = Math.floor((gx + ux * d - first) / size), j = Math.floor((gy + uy * d - first) / size); return list.has(`${i}_${j}`) && !has.has(key(i, j)); };
    let most = 1e9;
    for (let d = 0; d < 2800; d += 400) if (bare(this.lists.far, this.fars, d, BLOCK, -TILE / 2)) { most = Math.max(60, d * 0.7); break; }
    if (low) for (let d = 0; d < 1000; d += 200) if (bare(this.lists.mid, this.mids, d, TILE, -TILE / 2)) { most = Math.min(most, Math.max(120, d * 0.7)); break; }
    return most;
  }

  tileAt(x, y) { return `${Math.round((x + this.origin[0]) / TILE)}_${Math.round((y + this.origin[1]) / TILE)}`; }

  // 가장 가까운 동네의 처음 서는 자리
  shore(x, y) {
    let best = 1e9, spot = this.spot;
    for (const [name, [sx, sy]] of Object.entries(this.pieces.starts)) { const [i, j] = at(name), a = i * TILE + sx - this.origin[0], b = j * TILE + sy - this.origin[1], d = Math.hypot(a - x, b - y); if (d < best) { best = d; spot = [a, b]; } }
    return spot;
  }

  receive(want, out) {
    const { land, words, marks, letters } = out; // unpack이 비우기 전에
    const { kind, i, j } = want, p = { ...want, out, group: new Group() };
    if (kind === "near") Object.assign(p, { gx: i * SIDE - SIDE / 2, gy: j * SIDE - SIDE / 2 });
    if (kind === "mid") Object.assign(p, { gx: i * TILE, gy: j * TILE });
    if (kind === "far") Object.assign(p, { gx: i * BLOCK - TILE / 2 + BLOCK / 2, gy: j * BLOCK - TILE / 2 + BLOCK / 2 });
    p.x = p.gx - this.origin[0];
    p.y = p.gy - this.origin[1];
    if (kind === "near") this.unpack(p);
    if (kind === "core") { Object.assign(p, { x: 0, y: 0, textures: [], solids: [], floors: [], walls: new Map(), own: new Core(out, this.renderer, this.hulls.get(p.name).own) }); p.skins = p.own.skins; this.letter(p, [["word", words, wordMaterial]]); this.fence(p, out); }
    if (kind === "hull") { Object.assign(p, { x: 0, y: 0, textures: [], own: new Hull(out, this.renderer) }); p.skins = p.own.skins; this.letter(p, [["word", words, wordMaterial]]); }
    const size = (o) => (ArrayBuffer.isView(o) ? o.byteLength : Array.isArray(o) ? o.reduce((s, v) => s + size(v), 0) : 0);
    p.weight = out.parts.reduce((s, { attributes, index }) => s + size(index) + Object.values(attributes).reduce((t, a) => t + size(a.array), 0), kind === "near" ? size(land?.color) + size(land?.kind) + size(land?.lay) + (size(words?.array) + size(marks?.array)) * 1.33 + Math.min(8e6, (letters?.rows || 0) * 262144) : out.sheets ? out.sheets.reduce((s, sheet) => s + (sheet.images || [sheet]).reduce((t, i) => t + size(i[0]) * 1.33, 0), kind === "core" ? 4e6 : 0) : 0) / 1e6; // 그래픽 카드에 올릴 MB
    const { parts } = out, skins = { ...this.skins, ...p.skins };
    out.parts = null;
    for (const m of Object.values(p.skins || {})) ready(m).userData.own = true;
    for (const part of parts) this.tray.push(() => {
      const mesh = this.mesh(part, p.skins?.[part.skin] || skins[part.skin]);
      if (kind !== "near") mesh.castShadow = false;
      p.group.add(mesh);
    });
    this.tray.push(() => this[{ near: "stand", mid: "rise", far: "loom", core: "found", hull: "crest" }[kind]](p));
  }

  // 숫자를 꼴로 바꿔 바로 그래픽 카드로 넘긴다
  mesh({ skin, ball, attributes, index, at: spot, square, tile, core }, material) {
    const geometry = new BufferGeometry();
    for (const [name, { array, itemSize, normalized }] of Object.entries(attributes)) geometry.setAttribute(name, new BufferAttribute(array, itemSize, normalized));
    geometry.setIndex(new BufferAttribute(index, 1));
    geometry.boundingSphere = around(ball);
    for (const a of [...Object.values(geometry.attributes), geometry.index]) a.onUpload(function () { this.array = null; });
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = !DEAF.has(skin);
    mesh.castShadow = CAST.has(skin);
    mesh.renderOrder = ORDER[skin] || 0;
    Object.assign(mesh.userData, { skin, at: spot, square, tile, core });
    const copy = new Mesh(geometry, this.blank), room = (this.room ||= new Scene()), { renderer } = this;
    copy.frustumCulled = false;
    room.children = [copy];
    renderer.setRenderTarget(this.dot);
    renderer.render(room, this.tour.camera);
    renderer.setRenderTarget(null);
    room.children = [];
    return mesh;
  }

  texture(p, data, wide, high, { format, type, smooth = true, color = false }) {
    const steps = Array.isArray(data) && data, t = new DataTexture(steps ? steps[0] : data, wide, high, ...(format ? [format] : []));
    if (steps) t.mipmaps = steps.map((d, i) => ({ data: d, width: wide >> i, height: high >> i }));
    if (type) t.type = type;
    t.magFilter = smooth ? LinearFilter : NearestFilter;
    t.minFilter = smooth ? LinearMipmapLinearFilter : NearestFilter;
    t.generateMipmaps = smooth && !steps;
    if (smooth) t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    if (color) t.colorSpace = SRGBColorSpace;
    t.needsUpdate = true;
    (p ? p.textures : this.used)[p ? "push" : "add"](t);
    return t;
  }

  load(t) { this.renderer.initTexture(t); t.image.data = null; t.mipmaps.length = 0; } // 올리고 원본은 버린다

  // ── near ──────────────────────────────────────────────────

  // 조각마다 다른 그림과 재료, 벽
  unpack(p) {
    const { out, x, y } = p, { land, words, marks, letters, sheet } = out;
    p.textures = [];
    p.walls = new Map();
    const color = this.texture(p, land.color, land.fine, land.fine, { color: true }), kind = this.texture(p, land.kind, land.kinds, land.kinds, { type: UnsignedShort5551Type }), lay = this.texture(p, land.lay, land.fine, land.fine, { format: RGFormat, smooth: false });
    const [x0, y0, x1, y1] = out.ground.box, soil = { ...this.soil, uLand0: { value: color }, uKind0: { value: kind }, uLay: { value: lay }, uBox0: { value: new Vector3(...land.box) }, uYard: { value: new Vector4(x0 + x, y0 + y, x1 + x, y1 + y) } };
    p.skins = { top: landMaterial(soil, 0), road: landMaterial(soil, 1) };
    for (const t of [color, kind, lay]) this.tray.push(...slices(this.renderer, t));
    this.letter(p, [["word", words, wordMaterial], ["mark", marks, paintMaterial]]);
    if (out.mall) { // 수십 년 된 상가
      const { floor, wear, size } = out.mall, sheet = wearSheet(wear, size), { wall, glass } = mallMaterials(floor, sheet);
      p.textures.push(sheet);
      Object.assign(p.skins, { mall: wall, mallGlass: glass });
      this.tray.push(...slices(this.renderer, sheet));
    }
    const signs = { uText: { value: null }, uSigns: { value: p.sheet = signSheet(sheet) } };
    p.textures.push(p.sheet);
    Object.assign(p.skins, signMaterials(signs));
    if (letters.count) this.bake(p, signs, letters.rows);
    this.fence(p, out);
    this.tray.push(() => {
      const { grid, side, size, low, box, felt } = out.ground;
      p.ground = Object.assign(firmGround(grid, side, size), { low, box });
      feel(p.ground, felt);
      for (const t of out.trees) Object.assign(t, { level: 2, old: -1, since: -9 });
      for (const o of out.panels) o.piece = p;
      out.walls = out.land = out.words = out.marks = out.letters = null;
    });
  }

  // 간판 글자는 일꾼이 몇 줄씩 그려 보내고, 여기서는 받은 만큼만 굽는다. 한꺼번에 하면 상가가 많은 조각이 설 때마다 화면이 멈춘다
  bake(p, signs, rows) {
    const strips = new Map(), ask = (first) => { if (first < rows) strips.set(first, this.call("ink", { name: p.name, first }).catch((e) => { console.error(e); return null; }).then((ink) => { strips.set(first, ink); })); };
    let baker = null;
    for (let first = 0; first < rows; first += STRIP) {
      if (first < STRIP * 3) ask(first);
      this.tray.push(Object.assign(() => {
        baker ||= new Baker(rows, this.renderer, 6e6);
        baker.feed(first, strips.get(first) || new Uint8Array(4096 * 64 * STRIP));
        strips.delete(first);
        ask(first + STRIP * 3);
        if (first + STRIP >= rows) { signs.uText.value = baker.out.texture; p.textures.push(baker.out); }
      }, { wait: () => { const ink = strips.get(first); return ink instanceof Promise ? ink : null; } }));
    }
  }

  letter(p, list) { // 글자를 그린 그림
    for (const [skin, word, make] of list) if (word) {
      const map = this.texture(p, word.array, word.wide, word.high, { format: RedFormat });
      p.skins[skin] = make(map);
      this.tray.push(...slices(this.renderer, map));
    }
  }

  // 큰 건물이 깐 바닥이 있으면 그 높이. 마당은 조각의 금을 넘어 뻗기도 해서 둘레의 조각까지 본다. most보다 높아 올라설 수 없는 바닥은 없는 셈 친다
  paved(x, y, low, most = low + STEP) {
    let best = low;
    for (const p of this.paves) { const h = paveAt(p.pave, x - p.x, y - p.y); if (h !== null && h > best && h <= most) best = h; }
    return best;
  }

  fence(p, { walls, solids = [], floors, pave }) { // 벽은 수천 개라 나눠서 세운다
    p.pave = pave ? new Map(pave) : null;
    const book = Object.assign(Object.create(Footing.prototype), { cells: p.walls });
    for (let from = 0; from < walls.length; from += 9 * 600) this.tray.push(() => { for (let i = from; i < Math.min(walls.length, from + 9 * 600); i += 9) book.wall([walls[i], walls[i + 1]], [walls[i + 2], walls[i + 3]], walls[i + 4], walls[i + 5], walls[i + 6], !!(walls[i + 7] & 1), walls[i + 8], !!(walls[i + 7] & 2)); });
    this.tray.push(() => {
      const pad = Object.assign(Object.create(Footing.prototype), { solids: [], decks: [], ring() {} });
      for (const ring of solids) pad.solid(ring);
      for (const { ring, top } of floors) pad.deck(ring, top);
      Object.assign(p, { solids: pad.solids, floors: pad.decks });
    });
  }

  // 손으로 다듬은 단지를 세우고 걷는다
  found(p) {
    this.cores.set(p.name, p);
    this.enter(p);
    this.dig();
    this.tour.dwell();
    this.hush();
    this.changed();
  }

  // 탑이 서면 그 자리의 흔한 집들을 감춘다
  crest(p) {
    this.hulls.set(p.name, p);
    this.enter(p);
    this.hush();
  }

  strip(id) {
    const p = this.hulls.get(id);
    this.hulls.delete(id);
    this.veil.leave(p.group.children, () => { this.clear(p); p.own.dispose(); });
    this.worker.postMessage({ id: 0, job: "drop", kind: "hull", name: id });
    this.hush();
  }

  raze(id) {
    const p = this.cores.get(id);
    this.cores.delete(id);
    this.dig();
    this.tour.dwell();
    this.veil.leave(p.group.children, () => { this.clear(p); p.own.dispose(); });
    this.worker.postMessage({ id: 0, job: "drop", kind: "core", name: id });
    this.hush();
    this.changed();
  }

  // 지하보도와 지하차도로 내려가는 자리의 땅을 도려낸다. 자리가 모자라면 가까운 것부터
  dig() {
    const [x, y] = this.eye || this.spot, far = (c) => Math.hypot(c.a[0] + c.ux * c.from - x, c.a[1] + c.uy * c.from - y);
    dig(this.soil, [...this.owns(), ...[...this.near.values()].map((p) => p.out)].flatMap((c) => c.cuts).sort((a, b) => far(a) - far(b)).slice(0, CUTS));
  }

  // 다 올렸으니 세상에 끼운다
  stand(p) {
    this.near.set(key(p.i, p.j), p);
    this.enter(p);
    if (this.mids.has(key(Math.floor(p.i / 2), Math.floor(p.j / 2)))) for (const t of p.out.trees) if (t.level < 0) Object.assign(t, { level: 2, since: -9 }); // 먼 나무가 서 있던 자리다. 없던 데서 돋지 않고 그 모습에서 이어진다
    if (p.out.cuts.length) this.dig();
    this.hush();
    this.changed();
  }

  drop(p) {
    this.near.delete(key(p.i, p.j));
    if (p.out.cuts.length) this.dig();
    if (this.last === p) this.last = null;
    this.veil.leave(p.group.children, () => this.clear(p));
    p.out.plan.close();
    this.worker.postMessage({ id: 0, job: "drop", kind: "near", name: p.name });
    this.hush();
    this.changed();
  }

  // 가까운 조각이 바뀌었다. 한 화면에 몰아서 하지 않고 차례로 고친다
  changed() {
    this.around = this.panels = this.web = this.yards = this.parks = this.crags = null;
    this.dirty.add("net").add("light");
    if (!this.lamps) return; // 여는 중에는 open이 끝에 한 번만 한다
    for (const run of ["weave", "plant", "light", "chart"]) if (!this.tray.some((t) => t.run === run)) this.tray.push(Object.assign(() => this[run](), { run }));
  }

  settle() { for (const run of ["weave", "plant", "light"]) this[run](); }

  weave() { this.footing.weave(); this.tour.edges = null; this.tour.seen = null; this.tour.sights = null; }

  plant() { // 가까운 조각의 나무와, 그 밖의 먼 나무
    this.trees = [...this.near.values()].flatMap((p) => p.out.trees);
    if (this.footing?.spans) this.trees = this.trees.filter((t) => !rim(t.x, t.y, 4) || this.footing.spans.room(t.x, t.y, t.h ?? this.ground.at(t.x, t.y), 1) > t.tall); // 옆 조각의 다리에 걸리는 나무
    this.tend();
    const [x, y] = this.eye || this.spot, rest = []; // 가까운 숲부터. 멀리서 그릴 수 있는 나무의 수가 정해져 있다
    for (const m of this.mids.values()) m.out.woods.forEach((list, q) => { if (!this.near.has(key(m.i * 2 + (q >> 1), m.j * 2 + (q & 1)))) rest.push([Math.hypot(m.x + (q >> 1 ? 200 : -200) - x, m.y + (q & 1 ? 200 : -200) - y), list]); });
    for (const [, list] of rest.sort((a, b) => a[0] - b[0])) for (const t of list) this.trees.push(t);
    if (this.tour.trees) { this.tour.trees.all = this.trees; this.tour.sorted = null; this.tour.sky.shadows(); }
  }

  tend() { for (const [id, p] of this.cores) p.own.tend([...this.near.values()].filter(({ name }) => this.hearts.get(name)?.includes(id))); }

  light() { // 가로등과 신호등
    const list = [...this.near.values()], was = this.lamps, now = this.lamps = new Lamps(list.flatMap((p) => p.out.lamps), list.flatMap((p) => p.out.lenses));
    this.group.add(...now.group);
    if (!was) return;
    for (const mesh of was.group) { this.group.remove(mesh); mesh.geometry.dispose(); mesh.dispose(); if (this.bulbs) mesh.material.dispose(); }
    this.bulbs = true; // 맨 처음 재료는 버리지 않는다. 버리면 셰이더도 함께 사라졌다가 다시 지어진다
  }

  show(signals) { this.lamps.show(signals); }

  // ── mid와 far ─────────────────────────────────────────────

  rise(p) {
    const { grid, side, size } = p.out.ground;
    p.ground = firmGround(grid, side, size);
    this.mids.set(key(p.i, p.j), p);
    this.enter(p);
    this.dirty.add("mid");
    this.hush();
    if (this.lamps && !this.tray.some((t) => t.run === "plant")) this.tray.push(Object.assign(() => this.plant(), { run: "plant" }));
  }

  lose(p) {
    this.mids.delete(key(p.i, p.j));
    this.veil.leave(p.group.children, () => this.clear(p));
    this.worker.postMessage({ id: 0, job: "drop", kind: "mid", name: p.name });
    this.hush();
  }

  loom(p) {
    for (const [name, grid] of Object.entries(p.out.grounds)) this.grounds.set(key(...at(name)), firmGround(grid, TILE / 80, 80));
    this.fars.set(key(p.i, p.j), p);
    this.enter(p);
    this.dirty.add("far");
    const [x, y] = this.eye || this.spot;
    if (Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) < BLOCK / 2 + 1230) this.dirty.add("mid"); // mid 그림의 빈 구역은 far로 칠한다
    this.hush();
  }

  fade(p) {
    for (const name of Object.keys(p.out.grounds)) this.grounds.delete(key(...at(name)));
    this.fars.delete(key(p.i, p.j));
    this.clear(p);
    this.worker.postMessage({ id: 0, job: "drop", kind: "far", name: p.name });
  }

  clear(p) {
    this.group.remove(p.group);
    for (const mesh of p.group.children) mesh.geometry.dispose();
    for (const t of p.textures || []) t.dispose();
    for (const m of Object.values(p.skins || {})) { this.veil.forget(m); m.dispose(); }
  }

  enter(p) { for (const mesh of p.group.children) mesh.visible = false; this.group.add(p.group); } // 막(tour-veil.js)이 올릴 때까지 감춰 둔다

  *faces() { for (const set of [this.fars, this.mids, this.hulls, this.cores, this.near]) for (const p of set.values()) yield* p.group.children; }

  // 여는 동안과 다른 데로 건너뛰는 동안에는 곧바로, 아니면 서서히 갈아 끼운다
  swap() {
    if (this.once?.length) this.once = this.once.filter((m) => !m.userData.seen || !this.primer.remove(m));
    this.veil.tick(() => this.faces(), !this.lamps || !!this.goal);
  }

  // 더 자세한 것이 선 자리는 감춘다
  hush() {
    for (const m of this.mids.values()) for (const mesh of m.group.children) { const q = mesh.userData.square; mesh.userData.on = mesh.userData.core ? !this.hulls.has(mesh.userData.core) : !this.near.has(key(m.i * 2 + (q >> 1), m.j * 2 + (q & 1))); }
    for (const f of this.fars.values()) for (const mesh of f.group.children) mesh.userData.on = !this.mids.has(key(...at(mesh.userData.tile))) && !this.hulls.has(mesh.userData.core);
    this.veil.stale = true;
    if (!this.lamps || this.goal) this.swap();
  }

  // 멀리까지의 땅 그림을 [x, y]를 가운데로 새로 그려 갈아 끼운다
  async repaint(from, [x, y]) {
    const mid = from === "mid", span = mid ? 2457.6 : 16384, step = mid ? 2.4 : 16, [cx, cy] = [x, y].map((v) => Math.round(v / step) * step), n = mid ? 1 : 2;
    this.dirty.delete(from);
    const { box, size, kinds, color, kind } = await this.call("sheet", { from, box: [cx - span / 2, cy - span / 2, span], size: 1024, kinds: 1024 });
    const fresh = [this.texture(null, color, size, size, { color: true }), this.texture(null, kind, kinds, kinds, { type: UnsignedShort5551Type })], old = this.sheets[from]?.list || [];
    const swap = () => {
      [this.soil[`uLand${n}`].value, this.soil[`uKind${n}`].value] = fresh;
      this.soil[`uBox${n}`].value = new Vector3(...box);
      for (const t of old) { this.used.delete(t); t.dispose(); }
    };
    this.sheets[from] = { x, y, list: fresh };
    const jobs = [...fresh.flatMap((t) => slices(this.renderer, t)), swap];
    if (this.lamps) this.tray.push(...jobs); else for (const run of jobs) run();
  }

  async pour([x, y]) { // 밤에 바닥에 고이는 불빛
    this.dirty.delete("light");
    this.lit = { x, y };
    const { box, color, size, foot } = await this.call("light", { box: [Math.round(x) - 960, Math.round(y) - 960, 1920] }), map = this.texture(null, color, size, size, {}), old = this.pool;
    map.minFilter = LinearFilter;
    map.generateMipmaps = false;
    this.pool = map;
    const run = () => { air.uLamps.value = map; air.uLampBox.value.set(...box); air.uLampFoot.value.set(...foot); if (old) { this.used.delete(old); old.dispose(); } };
    const jobs = [...slices(this.renderer, map), run];
    if (this.lamps) this.tray.push(...jobs); else for (const job of jobs) job();
  }

  // ── 차와 사람 ─────────────────────────────────────────────

  sew(net) { for (const lane of [...net.lanes, ...net.links]) Object.setPrototypeOf(lane, Lane.prototype); return net; } // 일꾼에게서 건너오면 숫자만 남는다

  rewire(net) {
    const { cars, folk } = this.tour;
    this.net = this.sew(net);
    cars.rewire(net);
    cars.mind(net.zebras);
    folk.rewire(net);
  }

  // ── 지도와 이름 ───────────────────────────────────────────

  // 작은 지도를 [x, y]를 가운데로 다시 그린다
  chart([x, y] = this.eye || this.spot) {
    const canvas = (this.plan ||= document.createElement("canvas")), n = 1024, span = 819.2, box = this.box;
    if (canvas.width !== n) canvas.width = canvas.height = n;
    [box[0], box[1], box[2]] = [x - span / 2, y - span / 2, span];
    this.draw(canvas.getContext("2d"), box, n);
    this.drawn = [x, y];
  }

  draw(c, [x0, y0, span], n) {
    c.fillStyle = "#39404A";
    c.fillRect(0, 0, n, n);
    for (const p of this.near.values()) { const k = n / span, wide = 409.6, left = p.x - wide / 2, top = p.y + wide / 2; if (left < x0 + span && left + wide > x0 && top > y0 && top - wide < y0 + span) c.drawImage(p.out.plan, (left - x0) * k, (y0 + span - top) * k, wide * k, wide * k); }
  }

  // 이동 창에 펴는 큰 지도: [그림, 네모]
  atlas() {
    const list = [...this.near.values()], x0 = Math.min(...list.map((p) => p.x)) - 205, y0 = Math.min(...list.map((p) => p.y)) - 205, span = Math.max(...list.map((p) => p.x - x0), ...list.map((p) => p.y - y0)) + 205, canvas = document.createElement("canvas"), n = canvas.width = canvas.height = tier.plans[1];
    this.draw(canvas.getContext("2d"), [x0, y0, span], n);
    return [canvas, [x0, y0, span]];
  }

  dongAt(x, y) { return this.tour.tiles?.dongAt(x + this.origin[0], y + this.origin[1]) || ""; }

  nameAt = (x, y, place) => {
    const p = this.under(x, y);
    if (!p) return { spot: "", area: "" };
    p.name0 ||= namer(p.out.model, { floats: p.out.model.floats }, (flat) => unpack(flat), (u, v) => this.dongAt(p.x + u, p.y + v));
    return p.name0(x - p.x, y - p.y, place);
  };

  // 갈 수 있는 곳: 지금 서 있는 조각들 안의 역, 상가, 학교
  places([mx, my]) {
    const list = [...this.near.values()], spot = (id, name, to, note = "", face) => ({ id, name, at: to, note, face, far: Math.hypot(to[0] - mx, to[1] - my) }), sorted = (rows, most) => { const seen = new Set(); return rows.sort((a, b) => a.far - b.far).filter((r) => !seen.has(r.name) && seen.add(r.name)).slice(0, most); };
    return [
      { title: "지하철", list: sorted(list.flatMap((p) => Object.entries(p.out.fronts).map(([ref, o]) => spot(`exit${p.name}.${ref}`, `${p.out.model.station}역 ${ref}번 출구`, o.at, p.out.model.line[0], o.face))), 16) },
      { title: "랜드마크", list: sorted(VISITS.filter((v) => this.near.has(key(Math.floor(v.x / SIDE) + 1, Math.floor(v.y / SIDE) + 1))).map((v) => spot(v.id, v.name, [v.x - this.origin[0], v.y - this.origin[1]], "", (v.turn * Math.PI) / 180)), 8) },
      { title: "상가", hint: `간판은 ${this.pieces.listed} 상가 등록 자료`, list: sorted(list.flatMap((p) => p.out.streets.map((s, i) => spot(`shop${p.name}.${i}`, s.name, s.at, s.note, s.face))), 12) },
      { title: "학교", list: sorted(list.flatMap((p) => p.out.model.schools.map(([name, x, y], i) => spot(`school${p.name}.${i}`, name, [x + p.x, y + p.y]))), 8) },
    ].filter((g) => g.list.length);
  }

  // 드론에서 이름을 붙여 줄 곳: [이름, x, y, 높이]
  sights() {
    const seen = new Set(), out = this.landmarks().map(([name, x, y, foot, tall]) => [name, x, y, foot + (tall || 30)]), high = (x, y, r) => Math.max(8, ...this.shape.around.filter((b) => Math.hypot(b.ring[0][0] - x, b.ring[0][1] - y) < r).map((b) => b.base + b.height));
    for (const { name, at: [x, y, h] } of SITES) if ([...this.near.values()].some((p) => Math.hypot(x - this.origin[0] - p.x, y - this.origin[1] - p.y) < 2000)) out.push([name, x - this.origin[0], y - this.origin[1], h]);
    for (const { out: { model }, x, y } of this.near.values()) {
      for (const [name, size, polygons] of model.zones[0]) if (size > 15000 && !/학교|공원|운동장|공사|섬|칼리지/.test(name)) { const ring = unpack(polygons[0][0]), a = ring.reduce((s, p) => s + p[0], 0) / ring.length + x, b = ring.reduce((s, p) => s + p[1], 0) / ring.length + y; out.push([name, a, b, high(a, b, 130) + 4]); }
      for (const [name, a, b] of model.schools) out.push([name, a + x, b + y, 20]);
      for (const [a, b] of Object.values(model.exits).slice(0, 1)) out.push([`${model.station}역`, a + x, b + y, 5]);
    }
    return out.filter(([name]) => !seen.has(name) && seen.add(name));
  }

  landmarks() { return this.pieces.landmarks.map(([name, x, y, ...more]) => [name, x - this.origin[0], y - this.origin[1], ...more]); }

  mark() { // N서울타워와 롯데월드타워. 먼 조각에 든 것은 거기서 그린다
    const list = this.pieces.landmarks.filter(([, x, y, , , look]) => look === "tower" || !this.lists.far.has(`${Math.floor(Math.round(x / TILE) / 4)}_${Math.floor(Math.round(y / TILE) / 4)}`)).map(([name]) => name);
    this.group.add(buildFar({ landmarks: this.landmarks().filter(([name]) => list.includes(name)) }, this.shape.around.length ? { ...NONE } : NONE, this.ground, []));
  }

  lots() { return this.parks ||= [...this.near.values()].map((p) => p.lot ||= { rows: p.out.parked, cars: [], bits: p.out.bits, things: [] }); } // 세워 둔 차와 골목 살림살이의 자리(tour-park.js, tour-strew.js)

  rocks() { return this.crags ||= [...this.near.values()].map((p) => p.out.rocks); } // 산에 드러난 바위(tour-wild.js)

  schools() { return this.yards ||= [...this.near.values()].flatMap((p) => p.out.model.zones[0].filter(([name]) => /학교|칼리지|유치원|어린이집/.test(name)).flatMap(([, , polygons]) => polygons.map((q) => unpack(q[0]).map(([x, y]) => [x + p.x, y + p.y])))); }

  // 걷는 길의 그물. 길을 찾을 때 만든다
  paths() {
    if (this.web) return this.web;
    const web = this.web = Object.assign(Object.create(Paths.prototype), { at: [], high: [], next: [], footing: this.footing }), found = new Map(), cell = (x, y) => x * 100003 + y;
    const node = ([x, y]) => {
      const i = Math.round(x), j = Math.round(y);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const n of found.get(cell(i + a, j + b)) || []) if (Math.hypot(web.at[n][0] - x, web.at[n][1] - y) < 0.4) return n;
      const n = web.add(x, y, this.footing.along(x, y)), here = found.get(cell(i, j));
      if (here) here.push(n); else found.set(cell(i, j), [n]);
      return n;
    };
    for (const { out } of this.near.values()) for (const pts of out.paths) { let last = null; for (const p of pts) { const n = node(p); if (last !== null && n !== last) web.join(last, n, 1); last = n; } }
    if (!web.at.length) { const [x, y] = this.eye || this.spot, a = node([x, y]), b = node([x + 2, y]); web.join(a, b, 1); }
    web.streets = web.at.length;
    bridge(web);
    return web;
  }

  // ── 보이는 것 ─────────────────────────────────────────────

  // 먼 경계석과 차선은 그리지 않는다. tour-land.js의 follow와 같다
  follow(x, y, high) {
    for (const p of this.near.values()) for (const mesh of p.group.children) { const { skin, at: spot } = mesh.userData; if (spot && mesh.userData.up) mesh.visible = high || Math.hypot(spot[0] - x, spot[1] - y) < (skin === "curb" ? 280 : 420); }
    if (this.tour.mode !== "drone" && (!this.drawn || Math.hypot(this.drawn[0] - x, this.drawn[1] - y) > 90)) this.chart([x, y]); // 드론에는 작은 지도가 없다
    const [, wide] = this.tour.sky.sun.shadow.boxes;
    if (Math.hypot(wide.x - x, wide.z + y) > 200) { Object.assign(wide, { x, z: -y }); this.tour.sky.shadows(); }
  }

  dispose() {
    this.worker?.terminate();
    this.waits.clear();
    this.tray.length = 0;
    this.cancelRush();
    this.veil.dispose();
    for (const t of this.used) t.dispose();
    for (const p of this.near.values()) { this.clear(p); p.out.plan.close(); }
    for (const p of [...this.cores.values(), ...this.hulls.values()]) { this.clear(p); p.own.dispose(); }
    for (const p of [...this.mids.values(), ...this.fars.values()]) this.clear(p);
    if (this.primer) { for (const m of this.primer.children) { m.geometry.dispose(); m.material.dispose(); } this.primer = null; }
    this.dot?.dispose();
    this.blank?.dispose();
  }
}
