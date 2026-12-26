// 3D 임장의 본체: 세상을 세우고, 사람을 움직이고, 눈을 옮긴다.
// 모드는 넷이다. walk: 사람을 조종해 걷는다, home: 집 안에서 창밖을 본다, drone: 하늘에서 돈다, fly: 다음 자리로 날아가는 중.
import { DynamicDrawUsage, Group, Mesh, PCFShadowMap, PerspectiveCamera, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget } from "./vendor/three.js?v=188c";
import { Air, air, TONE } from "./tour-air.js?v=20261227inside3";
import { VISITS } from "./tour-sites.js?v=20261227inside3";
import { clock, creditsHtml, curtain, homeHtml, Hud, metres, Pad, placesHtml, timeHtml, townsHtml } from "./tour-hud.js?v=20261227inside3";
import { People } from "./tour-body.js?v=20261227inside3";
import { Feet } from "./tour-gait.js?v=20261227inside3";
import { Glow } from "./tour-glow.js?v=20261227inside3";
import { fetchHero, Hero } from "./tour-hero.js?v=20261227inside3";
import { Fight } from "./tour-fight.js?v=20261227inside3";
import { Folk } from "./tour-folk.js?v=20261227inside3";
import { fetchFolk } from "./tour-look.js?v=20261227inside3";
import { Gaze } from "./tour-gaze.js?v=20261227inside3";
import { groundOf, layLand } from "./tour-land.js?v=20261227inside3";
import { Clutter } from "./tour-clutter.js?v=20261227inside3";
import { Rain } from "./tour-rain.js?v=20261227inside3";
import { Cars, Garage, Signals } from "./tour-drive.js?v=20261227inside3";
import { fetchExotics } from "./tour-car.js?v=20261227inside3";
import { Lamps, pourLight } from "./tour-life.js?v=20261227inside3";
import { paintPlan, shapes, unpack } from "./tour-paint.js?v=20261227inside3";
import { furnish, Kits } from "./tour-props.js?v=20261227inside3";
import { Board } from "./tour-ride.js?v=20261227inside3";
import { buildBridges, buildIslets, buildQuay } from "./tour-river.js?v=20261227inside3";
import { boardsOf, buildFar, buildRoom, Jets, Marks } from "./tour-sight.js?v=20261227inside3";
import { fetchMatter, loadMatter } from "./tour-matter.js?v=20261227inside3";
import { Shrubs } from "./tour-shrub.js?v=20261227inside3";
import { hangSigns } from "./tour-signs.js?v=20261227inside3";
import { choose, forget, lower, opened, opening, tier, upload } from "./tour-tier.js?v=20261227inside3";
import { able, HOME, Tiles, unfold } from "./tour-tiles.js?v=20261227inside3";
import { buildSpans, clearUnder, spansOf } from "./tour-span.js?v=20261227inside3";
import { Stream } from "./tour-stream.js?v=20261227inside3";
import { buildTown } from "./tour-town.js?v=20261227inside3";
import { Trace } from "./tour-trace.js?v=20261227inside3";
import { Grass, SCULPT, season, Trees } from "./tour-tree.js?v=20261227inside3";
import { BODY, Footing, namer, Paths } from "./tour-walk.js?v=20261227inside3";
import { Wheel } from "./tour-wheel.js?v=20261227inside3";
import { Multi, parseInvite } from "./tour-multi.js?v=20261227inside3";
import { Words } from "./tour-word.js?v=20261227inside3";
import { layYard } from "./tour-yard.js?v=20261227inside3";
import { buildEstates, buildTowers } from "./tour-tower.js?v=20261227inside3";
import { buildFlyovers, Flyover } from "./tour-fly.js?v=20261227inside3";
import { buildRails, buildTunnels, inside, openOf, Pile, stuffMaterial } from "./tour-world.js?v=20261227inside3";
import { acro } from "./tour-acro.js?v=20261227inside3";
import { bedsOf, paintBeds } from "./tour-bed.js?v=20261227inside3";
import { one } from "./tour-one.js?v=20261227inside3";
import { pentas } from "./tour-pentas.js?v=20261227inside3";
import { Wild } from "./tour-wild.js?v=20261227inside3";

const NEIGHBOURS = [pentas, one]; // 둘레에서 공들여 짓는 단지

const RAD = Math.PI / 180;
const mix = (a, b, t) => a + (b - a) * t;
const hold = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);
const drift = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)); // b로 부드럽게 다가간다
const gap = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from)); // 두 방향 사이의 짧은 쪽 각
const pause = () => new Promise((done) => { const t = setTimeout(done, 200); requestAnimationFrame(() => { clearTimeout(t); setTimeout(done); }); });
const storeysAt = ({ wall, bay }) => { const s = ((bay + 0.5) / wall.bays) * wall.long; return wall.tops.find(([to]) => s <= to)?.[1] || wall.levels; }; // 벽의 그 칸에서 맨 위층. 꼭대기가 물러난 자리는 벽의 층수보다 낮다
const middle = (ring) => ring.reduce(([a, b], [x, y]) => [a + x / ring.length, b + y / ring.length], [0, 0]);
const lighten = ({ isInstancedMesh, geometry }) => { // 그래픽 카드로 넘긴 뒤에는 꼴의 사본을 버린다. 폰의 메모리가 150MB쯤 준다
  if (!geometry || isInstancedMesh) return;
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  for (const a of [...Object.values(geometry.attributes), geometry.index]) if (a && a.usage !== DynamicDrawUsage) a.onUpload(function () { this.array = null; });
};
const SIDES = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
const sideOf = (angle) => SIDES[Math.round(((angle / RAD + 360) % 360) / 45) % 8];

const DAYS = { spring: [2027, 5, 1], summer: [2027, 6, 21], fall: [2027, 10, 28], winter: [2027, 12, 22] };
const LEAVES = [0, 0.99, 0.99, 0.75, 0.15, 0, 0, 0, 0, 0, 0, 0.7, 0.99]; // 달마다 잎이 진 정도
const FRESH = [0, 0, 0, 0.3, 1, 0.85, 0.3, 0, 0, 0, 0, 0, 0]; // 달마다 새잎의 싱그러운 정도
const FALL = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.75, 1, 0.6]; // 달마다 단풍이 든 정도
const STRAY = 400; // 드론이 내가 선 자리에서 이보다 멀리 가면 걷기 단추가 내리기로 바뀌어 드론 아래에 내려 준다(m)
const RUN = 7.4, BOARD = 45 / 3.6; // 달리기와 퀵보드의 최고 속도(m/s). 퀵보드는 시속 45km
const RIVER = "linear-gradient(90deg,#CFE0F2,#0F4FB4)", SUN = "linear-gradient(90deg,#F5E8CB,#E06A00)", DEAL = ["#F3D3E6", "#9C1F6B"];

let now = null;

// 단지를 따로 짓지 않은 구역에는 창을 칠할 탑도, 분수도 없다
const noTowers = () => ({ group: new Group(), walls: [], boards: [], porches: [], values: { river: [], sun: [], run: [] }, uniforms: { uShow: { value: 0 }, uPick: { value: new Vector4() }, uCells: { value: null } }, marks: null, floors: 0, bays: 0, glassAt: () => false });
const noJets = () => ({ mesh: new Group(), set() {} });

// 단지 no의 3D 임장을 연다. deals(): 이 단지의 실거래를 돌려주는 함수, tile과 at: 처음 설 구역과 그 안의 자리
export async function openTour(no, { name, place, area = "84", deals, closed, tile = HOME, at = null }) {
  if (now) return;
  const root = now = document.createElement("div"), desk = matchMedia("(hover: hover) and (pointer: fine)").matches, trace = new Trace(new URL(import.meta.url).searchParams.get("v"));
  root.className = "tour";
  root.dataset.mode = "fly";
  await style();
  document.body.append(root);
  document.body.classList.add("tour-on");
  const tiles = Object.assign(new Tiles(), { visits: VISITS }), listed = tiles.open(), first = tile, where = () => (tile === first ? { name, place } : tile === HOME ? { name: "아크로리버파크", place: "서초구 반포동" } : { name: tiles.list[tile]?.name || name, place: tiles.list[tile]?.dong || place });
  let load = null, tour = null, body = null, folk = null, exotics = null, gone = false, left = false, broke = 0, room = parseInvite()?.room || null; // left: 닫기를 두 번 눌러 사이트 밖으로 나가지 않게, broke: 걷다가 끊긴 때
  const ears = new AbortController(), cover = () => { load = curtain(root, { ...where(), desk }); }, leave = () => { if (!left) history.back(); left = true; };
  const clear = () => { // 세우다 만 것을 걷어 낸다
    if (tour?.multi) room = tour.multi.room;
    tour?.dispose();
    tour = null;
    for (const part of [...root.children]) if (!part.matches(".tour-load")) part.remove();
  };
  const shut = () => {
    if (gone) return;
    gone = true;
    now = null;
    ears.abort();
    if (!trace.done) trace.send("left");
    tour?.dispose();
    opened();
    root.remove();
    document.body.classList.remove("tour-on");
    closed?.();
  };
  const fail = (say, error) => { trace.send("failed", error); opened(); load.fail(say, trace.code(error)); };
  const heavy = "기기의 그래픽 메모리가 모자라 3D 화면이 끊겼어요. 다른 앱과 탭을 닫고 다시 열어 주세요.";
  // 세운다. 그래픽 카드가 버티지 못하고 끊기면 한 단계 가볍게 해서 처음부터 다시 세운다. back: 걷다가 끊긴 자리
  const build = async (back = null) => {
    for (;;) {
      let lost = false;
      try {
        let got = 0;
        const tick = (p, say) => p.then((v) => { got++; if (!gone) load.step(0.03 + (got / 6) * 0.15, say); return v; });
        const mapJob = tick(listed.then(async () => {
          const flow = able() ? await tiles.flow(tile) : null;
          return flow ? { flow, text: null } : { flow: null, text: await tiles.text(tile) };
        }), "동네 지도 불러오는 중");
        const [{ flow, text }] = await Promise.all([
          mapJob,
          tick(fetchMatter(), "재질 텍스처 불러오는 중"),
          tick(lettering(), "간판 글꼴 준비 중"),
          tick(fetchHero().then((v) => { body = v; }), "주인공 불러오는 중"),
          tick(fetchFolk().then((v) => { folk = v; }), "시민들 불러오는 중"),
          tick(fetchExotics().then((v) => { exotics = v; }), "슈퍼카 모델 불러오는 중"),
        ]);
        if (gone) return;
        tour = new Tour(root, flow ? flat(flow, tile, tiles) : unfold(JSON.parse(text)), { flow, body, folk, exotics, area, at: tile === first ? at : null, deals: flow ? deals : tile === HOME ? deals : null, leave, back, cut, tiles, tile, pass, room });
        await tour.build({ step(part, say) { load.step(0.18 + part * 0.82, say); if (say) { opening(say); trace.at(say); } }, plan: (canvas) => load.plan(canvas) }, () => gone);
        if (gone) { tour.dispose(); return; }
        load.lift();
        tour.start();
        trace.at("걷기");
        tour.later(8000, () => { opened(); trace.send("open", null, tour.pace()); });
        return;
      } catch (error) {
        if (gone) return;
        console.error(error);
        lost = tour?.broken() || error instanceof RangeError || /memory|allocat/i.test(error?.message);
        if (!lost) { clear(); fail(/webgl/i.test(error?.message) ? "이 브라우저에서는 3D 화면을 열 수 없어요. 최신 사파리나 크롬에서 열어 주세요." : "3D 화면을 열지 못했어요. 잠시 뒤에 다시 열어 주세요.", error); return; }
        clear();
        trace.send("lost", error);
        if (!lower()) { fail(heavy, error); return; }
      }
      load.step(0.02, "화면이 끊겨 더 가볍게 다시 여는 중");
      await rest(700); // 앞의 것이 메모리에서 비워질 틈
      if (gone) return;
    }
  };
  // 걷다가 끊기면 그 자리에서 다시 연다. 다른 앱에 다녀오느라 끊긴 것이면 같은 모습으로, 아니면 한 단계 가볍게
  const cut = async (back, asleep) => {
    const often = performance.now() - broke < 60000;
    broke = performance.now();
    trace.send("cut", null, asleep ? "asleep" : "awake");
    trace.begin();
    clear();
    cover();
    if (!asleep && !lower() && often) { fail(heavy, new Error("cut")); return; }
    load.step(0.02, "화면이 끊겨 다시 여는 중");
    while (document.hidden) await rest(400);
    await rest(700);
    if (!gone) build(back);
  };
  // 옆 구역으로 넘어간다. 다음 자료를 다 받을 때까지는 지금 구역을 그대로 걷는다
  const pass = async (next, turn) => {
    const from = tour;
    try { if (!(able() && await tiles.flow(next))) await tiles.text(next); } catch { if (tour === from) from.passing = null; return; }
    if (gone || tour !== from || from.broken()) return;
    const back = turn(from.here());
    at = null;
    if (!back) { from.passing = null; return; } // 받는 사이에 되돌아갔다
    const last = back.x === undefined ? undefined : from.snap(); // 멀리 옮겨 갈 때는 그 동네의 지도를 편다
    tile = next;
    trace.begin();
    load = curtain(root, { ...where(), desk, last });
    await rest(60); // 막이 먼저 보이게
    if (gone) return;
    clear();
    build(back.x === undefined ? null : back);
  };
  root.addEventListener("click", (e) => {
    if (e.target.closest("[data-do=close]")) leave();
    if (e.target.closest("[data-do=again]")) { load.again(); trace.begin(); build(); }
  });
  history.pushState({ tour: no }, ""); // 뒤로 가기는 3D 화면만 닫는다
  window.addEventListener("popstate", shut, { signal: ears.signal });
  window.addEventListener("pagehide", opened, { signal: ears.signal }); // 스스로 닫거나 다른 앱으로 간 것은 창이 죽은 것이 아니다
  document.addEventListener("visibilitychange", () => { if (document.hidden) opened(); }, { signal: ears.signal });
  cover();
  const died = choose(matchMedia("(pointer: coarse)").matches);
  if (died) trace.send("died", null, `L${died.level} ${died.step}`); // 지난번에 여는 중에 창이 통째로 죽었다
  trace.begin();
  build();
}

const rest = (ms) => new Promise((done) => setTimeout(done, ms));

function style() { // 모양은 처음 열 때만 받는다
  const href = new URL("./tour.css?v=20261227inside3", import.meta.url).href;
  if (document.querySelector(`link[href="${href}"]`)) return null;
  return new Promise((done) => { const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href }); link.onload = link.onerror = done; document.head.append(link); });
}

// 간판과 표지판은 글자를 그림으로 굳혀 두므로 글꼴부터 기다린다. 늦으면 기기의 글꼴로 쓴다
const lettering = () => Promise.race([document.fonts?.load('700 47px Pretendard', "가"), new Promise((done) => setTimeout(done, 5000))]);

// 이어 걷는 동네에는 한 덩어리로 된 자료가 없다. 그 자리에 두는 빈 자료
const flat = (flow, id, tiles, { tile, at } = tiles.start(flow, id)) => ({ tile, lat: 37.50632, lng: 126.99402, name: tiles.list[tile]?.name || "", dong: tiles.list[tile]?.dong || "서초구 반포동", station: "", line: [""], zones: [[], []], exits: {}, schools: [], spots: [], sights: [], landmarks: [], floor: flow.floor, listed: flow.listed, view: flow.view, step: flow.step, start: at });

class Tour {
  constructor(root, data, { flow = null, body, folk, exotics, area, deals, leave, back, cut, tiles, tile, pass, at, room = null }) {
    this.body = body;
    this.clothes = folk;
    this.exotics = exotics;
    this.initialRoom = room;
    if (flow) tile = data.tile; // 단지의 이름으로 열었으면 그 단지가 있는 구역
    Object.assign(this, { root, tiles, tile, pass, at, passing: null, plain: !!data.tile, data, area, leave, back, cut, dealsOf: deals, mode: "fly", beat: 16, time: 0, last: 0, lag: 0, walked: 0, first: false, riding: false, auto: false, route: null, show: 0, day: back?.day || "spring", minute: back?.minute ?? 630, rain: !!back?.rain, shots: [], shot: { i: 0 }, shift: [0, 0], aside: [0, 0], blend: null, slow: [], spent: [], level: 0, fed: new Set() });
    air.uWet.value = this.rain ? 1 : 0;
    if (flow) this.stream = new Stream(this, flow, tile, back?.x === undefined ? at || data.start : [back.x, back.y]);
    this.stop = new AbortController();
    root.classList.toggle("plain", this.plain);
    this.hud = new Hud(root, (name, value, target) => this.act(name, value, target));
  }

  // ── 세우기 ────────────────────────────────────────────────

  async build(load, gone) {
    const { data, hud } = this, steps = [];
    const step = (say, run) => steps.push([say, run]);
    const scene = this.scene = new Scene();
    const lost = this.guard();
    const renderer = this.renderer = new WebGLRenderer({ canvas: hud.view, antialias: tier.smooth, stencil: true, alpha: false, powerPreference: "high-performance" });
    renderer.toneMapping = TONE;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    this.camera = new PerspectiveCamera(70, 1, 0.2, 15000);
    this.camera.rotation.order = "YXZ";
    this.levels = tier.ratios.filter((r) => r <= devicePixelRatio + 0.01);
    if (!this.levels.length) this.levels = [devicePixelRatio];
    this.resize();

    if (this.stream) this.flow(step, load, gone); else {
    step("지도를 펴는 중", async () => {
      this.shape = shapes(data);
      this.ground = groundOf(data);
      this.planBox = [-650, -560, 1400];
      this.plan = paintPlan(this.shape, this.planBox, tier.plans[0]);
      this.atlasBox = [-1000, -900, 2000];
      this.atlas = paintPlan(this.shape, this.atlasBox, tier.plans[1]);
      load.plan(this.plan);
      this.matter = await loadMatter(renderer);
      this.sky = new Air(scene, renderer, data, Math.min(tier.shadow, renderer.capabilities.maxTextureSize / 2), this.matter.clouds);
      this.garage = new Garage(tier.cars, this.exotics, tier.rest);
      this.shower = new Rain(this.scene, tier.folk);
      scene.add(...this.garage.group);
    });
    const pile = new Pile(60000), glow = new Glow(); // 다리와 난간처럼 무늬 없이 색만 있는 것들, 밤에 켜는 경관조명
    step("땅과 한강을 그리는 중", () => {
      const landOf = (name) => unpack(data.zones[0].find((z) => z[0] === name)[2][0][0]);
      this.site = this.plain ? [[-3, -3], [3, -3], [3, 3], [-3, 3]] : landOf(data.name);
      this.yard = layYard(this.plain ? [] : [acro, ...NEIGHBOURS].flatMap((style) => style.yard || []), this.shape, this.ground, pile, glow);
      this.shape.plots = this.plain ? [] : [{ ring: this.site, beds: acro.beds }, ...NEIGHBOURS.map((style) => ({ ring: landOf(style.of), beds: style.beds }))]; // 공들여 가꾸는 땅
      this.land = layLand(this.shape, this.ground, renderer, (canvas, box) => {
        this.beds = bedsOf(this.shape, this.ground, this.shape.plots, this.yard.bare);
        paintBeds(canvas, box, this.beds.spots);
      });
      scene.add(...this.yard.meshes, this.land.group);
    });
    step("동네를 세우는 중", () => {
      this.town = buildTown(data, this.shape, this.ground, renderer, pile, this.plain ? [] : NEIGHBOURS.map((style) => style.of), glow);
      scene.add(...this.town.meshes, buildFar(data, this.shape, this.ground, this.town.sites), ...buildIslets(this.shape));
    });
    step("간판을 거는 중", () => {
      this.signs = hangSigns({ data, shape: this.shape, ground: this.ground, plans: this.town.plans, stuff: pile, renderer });
      scene.add(...this.signs.meshes);
    });
    step(this.plain ? "다리와 고가를 놓는 중" : `${data.name}를 세우는 중`, () => {
      this.towers = this.plain ? noTowers() : buildTowers(data, this.shape, renderer, acro, glow);
      this.estates = buildEstates(data, this.shape, renderer, this.plain ? [] : NEIGHBOURS, pile, glow);
      this.boards = boardsOf(data, this.shape, this.ground, pile);
      for (const make of [buildBridges, buildQuay, buildTunnels, buildRails]) make(pile, this.shape, this.ground);
      this.shape.spans = spansOf(this.shape, this.ground);
      if (this.shape.spans) buildSpans(this.shape.spans, pile, openOf(this.shape, this.ground));
      this.shape.flyovers = this.shape.street.flyovers.map((f) => new Flyover(f, this.ground));
      clearUnder(this.shape, this.ground);
      this.kits = new Kits();
      this.high = buildFlyovers(this.shape.flyovers, pile, this.kits);
      if (this.high.meshes.length) scene.add(...this.high.meshes);
      const stuff = new Mesh(pile.geometry(), stuffMaterial());
      stuff.castShadow = stuff.receiveShadow = true;
      this.jets = this.shape.fountain.length ? new Jets(this.shape) : noJets();
      this.marks = new Marks(this.shape, this.ground);
      scene.add(this.towers.group, ...this.estates.meshes, stuff, glow.mesh(), this.jets.mesh, ...this.marks.group);
      const footing = this.footing = new Footing(this.shape, this.ground, [...this.towers.porches, ...this.estates.porches]);
      for (const [a, b] of this.estates.bars) footing.wall(a, b, -99, 8);
      for (const w of this.yard.walls) footing.wall(...w);
      for (const p of this.yard.posts) footing.post(...p);
      for (const [ring, top] of this.yard.decks) footing.deck(ring, top);
    });
    step("나무를 심는 중", () => {
      this.trees = new Trees(this.shape, this.ground, renderer);
      this.shrubs = new Shrubs(this.beds.spots, this.trees.all.filter((t) => t.kind === SCULPT));
      this.grass = new Grass();
      scene.add(...this.trees.group, ...this.shrubs.group, this.grass.herd.mesh);
    });
    step("거리를 꾸미는 중", () => {
      const { footing, shape, ground } = this, { kits, high } = this, props = furnish(data, shape, ground, (x, y, pad) => shape.room(x, y, 0.6) < 4.4 || footing.blocked(x, y, pad), kits), own = [...this.boards, ...this.towers.boards, ...this.estates.boards, ...this.yard.boards], words = new Words([...own, ...kits.boards]);
      for (const w of props.walls) footing.wall(...w);
      for (const p of props.posts) footing.post(...p);
      this.fronts = props.fronts;
      this.shrubs.cut(props.seats.map(([x, y, n]) => [x + n[0] * 0.5, y + n[1] * 0.5, 1.2]));
      props.lamps.push(...high.lamps);
      pourLight(shape, [...props.lamps, ...this.yard.lights, ...this.estates.lights.map(([x, y, , power]) => ({ x, y, reach: 7, power })), ...glow.pools], this.signs.glows);
      this.lamps = new Lamps(props.lamps, props.lenses);
      scene.add(...kits.meshes(words), words.mesh(own), ...this.lamps.group);
    });
    }
    step("사람과 차를 부르는 중", () => {
      const schools = this.stream ? this.stream.schools() : data.zones[0].filter(([name]) => /학교|칼리지|유치원|어린이집/.test(name)).flatMap(([, , polygons]) => polygons.map((p) => unpack(p[0])));
      this.folk = new Folk(this.shape, this.footing, tier.folk, schools, this.stream?.net);
      this.hero = new Hero(this.body); // 나
      this.feet = new Feet();
      this.people = new People(this.folk.list.length, this.clothes);
      this.board = new Board();
      this.signals = this.folk.signals = new Signals();
      this.cars = this.folk.cars = new Cars(this.shape, this.signals, this.garage, (x, y) => this.ground.kindAt(x, y) === 0, this.stream?.net);
      this.cars.mind(this.folk.zebras);
      scene.add(...this.hero.group, ...this.people.group, this.board.mesh);
      if (!this.stream) this.paths = new Paths(data, this.footing, this.site);
      this.nameAt = this.stream ? this.stream.nameAt : namer(data, this.shape, (flat) => unpack(flat));
      this.fight = new Fight(this, schools);
      scene.add(...this.fight.group);
      this.wheel = new Wheel(this);
      scene.add(this.wheel.cabin.group);
      this.multi = new Multi(this, this.initialRoom);
      this.ready();
    });
    step("빛을 맞추는 중", async () => {
      this.setTime();
      for (const until = performance.now() + 45000; performance.now() < until && !gone() && !this.broken();) { // 셰이더가 다 지어지기를 기다린다
        const all = renderer.info.programs, done = all.filter((p) => p.isReady()).length;
        if (done === all.length) break;
        load.step((steps.length - 1 + (0.6 * done) / all.length) / steps.length);
        await rest(50);
      }
      await this.rehearse(gone);
    });
    for (let i = 0; i < steps.length; i++) {
      load.step((i + 0.3) / steps.length, steps[i][0]);
      await pause();
      if (gone()) return;
      if (this.broken()) throw new Error("webgl context lost");
      await Promise.race([steps[i][1](), lost]);
      if (gone()) return;
      this.feed();
      if (i < steps.length - 1) renderer.compile(scene, this.camera); // 다음 단계를 하는 동안 셰이더를 미리 짓게 맡긴다
      load.step((i + 1) / steps.length);
    }
    await Promise.race([pause(), lost]);
  }

  // 이어 걷는 동네를 여는 차례. 조각은 tour-stream.js가 세우고, 여기서는 하나만 있으면 되는 것을 세운다
  flow(step, load, gone) {
    const { stream, scene, renderer, data } = this;
    step("지도를 펴는 중", async () => {
      Object.assign(this, { shape: stream.shape, ground: stream.ground, footing: stream.footing, signs: stream.signs, planBox: stream.box, site: [[-3, -3], [3, -3], [3, 3], [-3, 3]] });
      this.matter = await loadMatter(renderer);
      this.sky = new Air(scene, renderer, data, Math.min(tier.shadow, renderer.capabilities.maxTextureSize / 2), this.matter.clouds);
      Object.assign(this.sky.sun.shadow.boxes[1], { x: stream.spot[0], z: -stream.spot[1] });
      this.garage = new Garage(tier.cars, this.exotics, tier.rest);
      this.clutter = new Clutter();
      this.wild = new Wild();
      this.shower = new Rain(this.scene, tier.folk);
      scene.add(...this.garage.group, ...this.clutter.group, ...this.wild.group, stream.group);
    });
    step("동네를 세우는 중", async () => {
      let drawn = false;
      await stream.open(renderer, (part) => {
        load.step((1 + part) / 5);
        if (!drawn && stream.near.size) { drawn = true; stream.chart(); load.plan(stream.plan); }
      }, gone);
      if (gone()) return;
      stream.chart();
      this.plan = stream.plan;
    });
    step("나무를 심는 중", () => {
      this.yard = { bare: () => false };
      this.beds = { has: () => false };
      this.land = stream;
      this.lamps = stream;
      this.towers = noTowers();
      this.estates = { walls: [] };
      this.jets = noJets();
      this.marks = new Marks({ blocks: [] }, this.ground, Math.max(1, ...Object.values(stream.pieces.cores || {}).map((c) => c.blocks)));
      this.trees = new Trees({ trees: [] }, this.ground, renderer);
      this.trees.all = stream.trees;
      this.shrubs = new Shrubs([], []);
      this.grass = new Grass();
      scene.add(...this.marks.group, ...this.trees.group, ...this.shrubs.group, this.grass.herd.mesh);
      this.plainly = { towers: this.towers, estates: this.estates, yard: this.yard, beds: this.beds, shrubs: this.shrubs, jets: this.jets };
      if (stream.cores.size) this.dwell();
    });
  }

  // 손으로 다듬은 단지(tour-core.js의 Core)가 서거나 걷혔다. 덤불과 화단은 서 있는 것을 모두 쓰고, 집 구경과 드론의 색은 가장 가까운 단지를 따른다
  dwell() {
    const { plainly, scene, stream } = this;
    if (!plainly) return; // 아직 여는 중
    const all = stream.owns();
    for (const c of all) if (!c.shrubs.group[0].parent) scene.add(...c.shrubs.group, ...(c.jets ? [c.jets.mesh] : []));
    stream.tend();
    Object.assign(this, all.length ? {
      yard: { bare: (x, y) => all.some((c) => c.yard.bare(x, y)) }, beds: { has: (x, y) => all.some((c) => c.beds.has(x, y)) }, estates: { walls: all.flatMap((c) => c.estates.walls) },
      shrubs: { sort: (...eye) => { for (const c of all) c.shrubs.sort(...eye); } }, jets: { set: (...when) => { for (const c of all) c.jets?.set(...when); } },
    } : plainly);
    this.edges = this.seen = null;
    if (this.date) this.jets.set(this.date, this.minute);
    if (!all.includes(this.core)) { this.lead(null); }
    this.closest();
  }

  // 가장 가까운 단지로 갈아탄다. 두 단지 사이에서 오락가락하지 않게 30m는 더 가까워야 옮긴다
  closest() {
    const all = this.stream.owns(), [x, y] = this.eye ? [this.eye.x, this.eye.y] : this.stream.spot, best = all.length > 1 ? all.reduce((a, b) => (a.away(x, y) - (a === this.core ? 30 : 0) <= b.away(x, y) - (b === this.core ? 30 : 0) ? a : b)) : all[0];
    if (best && best !== this.core && this.mode !== "home") this.lead(best);
  }

  lead(core) {
    const { show } = this;
    if (this.picked) this.pick(null);
    this.core = core;
    this.towers = core?.towers || this.plainly.towers;
    this.plain = !core;
    this.root.classList.toggle("plain", !core);
    this.marks.open(this.shape.blocks, this.ground);
    if (!this.me) return;
    this.doorsOf();
    if (core) this.priced();
    if (this.mode === "drone") this.setShow(core ? show : 0);
    else if (!core) this.show = 0;
  }

  // 동마다의 자리와 현관
  doorsOf() {
    this.blocks = this.shape.blocks.map((b, i) => ({ i, name: `${b.name}동`, at: middle(b.wings.reduce((a, w) => (w.ring.length > a.ring.length ? w : a)).ring), top: Math.max(...b.wings.map((w) => w.top)), most: b.levels, door: this.marks.doors[i], out: Math.atan2(b.door[2], b.door[3]) }));
    this.radarBlocks = this.blocks.map((b) => ({ name: b.name.slice(0, -1), x: b.at[0], y: b.at[1] }));
  }

  priced() { // 단지마다 실거래를 한 번만 받는다
    const id = this.core?.id || "", lists = (this.priceless ||= new Map());
    if (!lists.has(id)) lists.set(id, Promise.resolve(this.dealsOf?.(id || undefined)).then((list) => list || [], () => []));
    this.deals = null;
    lists.get(id).then((list) => { if ((this.core?.id || "") === id) this.deals = list; });
  }

  get paths() { return this.stream ? this.stream.paths() : this.web; }

  set paths(web) { this.web = web; }

  get sights() { return this.stream ? (this.seeing ||= [...this.stream.sights(), ...this.stream.owns().flatMap((c) => c.model.sights)]) : this.seeing; }

  set sights(list) { this.seeing = list; }

  // 그래픽 카드가 화면을 버리면 곧바로 안다. 세우는 중이면 build가 그 자리에서 멈추고, 걷는 중이면 다시 연다
  guard() {
    const lost = new Promise((_, stop) => this.hud.view.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      cancelAnimationFrame(this.loop);
      this.torn = true;
      stop(new Error("webgl context lost"));
      if (this.loop) this.cut(this.here(), document.hidden || performance.now() - (this.woke || -1e4) < 4000);
    }, { signal: this.stop.signal }));
    lost.catch(() => {});
    return lost;
  }

  broken() { return !!this.torn || !!this.renderer?.getContext().isContextLost(); }

  here() { // 멀리 날아온 드론에서 끊겼으면 그 아래의 동네에서 이어 간다
    const { me, view, day, minute, first, riding } = this, [sx, sy] = this.stream?.shift || [0, 0], away = this.orbit && this.strayed(), [x, y] = away ? this.stream.shore(this.orbit.x, this.orbit.y) : [me.x, me.y];
    return { x: x - sx, y: y - sy, h: away || this.mode === "home" ? undefined : me.h, face: view.heading, day, minute, rain: this.rain, first, riding, wheel: away ? null : this.wheel?.pack() };
  }

  // 구역의 끝을 지났는지 본다. 다가가면 옆 구역을 미리 받고, 넘어서면 갈아탄다
  border() {
    const { me, tiles, tile, passing } = this;
    if (passing || this.mode !== "walk") return;
    if (this.stream) return;
    const soon = tiles.ahead(tile, me.x, me.y, me.vx, me.vy), next = tiles.owner(tile, me.x, me.y);
    if (soon) (able() && tiles.pieces && soon !== HOME ? tiles.flow(soon) : tiles.text(soon)).catch(() => {});
    if (next === tile) return;
    this.passing = next;
    this.pass(next, (back) => {
      if (tiles.owner(tile, back.x, back.y) !== next) return null;
      const move = ([x, y]) => tiles.shift(tile, next, x, y), [x, y] = move([back.x, back.y]), goal = this.route && { ...this.route.place, at: move(this.route.place.at) };
      return { ...back, x, y, goal, auto: this.auto };
    });
  }

  snap() { // 지금 보이는 장면을 작은 그림으로. 옆 구역을 세우는 동안 막에 깔아 둔다
    const { width, height } = this.hud.view, canvas = document.createElement("canvas"), k = Math.min(1, 900 / Math.max(width, height));
    canvas.width = width * k;
    canvas.height = height * k;
    this.paint();
    canvas.getContext("2d").drawImage(this.hud.view, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  // 새로 세운 것을 바로 그래픽 카드로 넘기고 사본을 버린다. 마지막에 몰아 올리면 폰이 버티지 못한다
  feed() {
    const { renderer, fed } = this, tray = new Scene();
    this.blank ||= new ShaderMaterial({ vertexShader: "void main() { gl_Position = vec4(2., 2., 2., 1.); }", fragmentShader: "void main() { gl_FragColor = vec4(0.); }" });
    this.dot ||= new WebGLRenderTarget(1, 1);
    upload(renderer);
    this.scene.traverse((o) => {
      if (!o.geometry || fed.has(o.geometry)) return;
      fed.add(o.geometry);
      lighten(o);
      const copy = new Mesh(o.geometry, this.blank);
      copy.frustumCulled = false;
      tray.add(copy);
    });
    renderer.setRenderTarget(this.dot);
    renderer.render(tray, this.camera);
    renderer.readRenderTargetPixels(this.dot, 0, 0, 1, 1, new Uint8Array(4)); // 다 넘어간 다음에 돌아온다
    renderer.setRenderTarget(null);
  }

  // 막 뒤에서 몇 가지씩 그려 본다. 처음 그리는 것은 그래픽 카드가 준비하느라 오래 걸리므로, 한 번에 다 그리면 화면이 끊긴다
  async rehearse(gone) {
    const { scene, sky, me } = this, all = scene.children, lights = all.filter((o) => o.isLight), rest = all.filter((o) => !o.isLight), sight = this.eye;
    for (const eye of [{ x: me.x, y: me.y, h: me.h + 1.7, heading: me.face, pitch: 0, fov: 70 }, sight]) {
      this.eye = eye;
      for (let i = 0; i < rest.length; i += 7) {
        scene.children = [...lights, ...rest.slice(i, i + 7)];
        sky.shadows();
        this.frame(performance.now(), true);
        scene.children = all;
        await pause();
        if (gone() || this.broken()) return;
      }
    }
    sky.shadows();
    this.frame(performance.now(), true);
  }

  later(ms, run) { const wait = setTimeout(run, ms); this.stop.signal.addEventListener("abort", () => clearTimeout(wait)); }

  pace() { const list = [...this.spent].sort((a, b) => a - b); return `${Math.round(list[list.length >> 1] || 0)}ms x${this.levels[this.level]}`; } // 한 장을 그리는 데 걸린 시간과 지금의 촘촘함

  ready() {
    const { data, stream } = this, side = data.start[2], [x, y] = stream ? stream.spot : data.start, face = side * RAD;
    this.me = { x, y, h: this.footing.base(x, y), vx: 0, vy: 0, vh: 0, up: false, on: null, face, turn: Math.PI - face, step: 0, speed: 0, still: 0, air: 0, ride: 0, bank: 0, side: 0, size: 1, luck: [0.5, 0.5, 0.2, 1] };
    this.view = { heading: face, pitch: 0.09, far: 3.9, back: 1, lean: 0, gap: 3.9, zoom: 1, near: 1 }; // lean: 총을 들어 어깨 뒤로 다가선 정도, gap: 눈에서 나까지, zoom: 1인칭에서 당겨 보는 배율, near: 단추를 누르고 있는 동안 더 당기는 몫
    this.pivot = { ...this.me };
    this.eye = { x: 0, y: 0, h: 900, heading: 0, pitch: -Math.PI / 2, fov: 60 };
    this.orbit = { x: 0, y: 20, heading: -0.35, pitch: -0.62, far: 560 };
    this.doorsOf();
    this.pad = new Pad(this.hud.view, this.hud.$(".tour-stick"), this.hud.$('[data-do="hit"]'), { onTap: (px, py, touch) => this.tap(px, py, touch), onKey: (code) => this.key(code) });
    this.gaze = new Gaze(this.hud.view, this.pad, { freed: () => this.hud.say("화면을 누르면 다시 마우스로 둘러봐요. Esc를 한 번 더 누르면 나가요.", 4200), middle: () => this.act("info") });
    this.hud.desk(this.gaze.desk);
    if (this.back?.first) { this.first = true; this.hud.first(true); } // 어디서나 3인칭으로 시작하고, 이어서 걸을 때만 보던 대로 둔다
    if (this.back?.riding) { this.riding = true; this.hud.pressed("board", true); }
    this.folk.gather([x, y], () => false, true);
    this.places = this.placeList();
    if (!this.stream) this.sights = this.sightList();
    const on = (target, type, run) => target.addEventListener(type, run, { signal: this.stop.signal });
    on(window, "resize", () => this.resize());
    on(document, "visibilitychange", () => { this.pad.letGo(); if (!document.hidden) { this.last = 0; this.woke = performance.now(); } });
    for (const type of ["touchend", "pointerup", "click", "keydown"]) window.addEventListener(type, () => this.fight.sound.wake(), { signal: this.stop.signal, capture: true }); // 아이폰은 이런 순간에만 소리를 켤 수 있다
    if (!stream || this.core) this.priced();
  }

  // 갈 수 있는 곳. 자리는 모두 지도에 있는 곳이고, 동은 현관 앞이다
  placeList() {
    const { stream, core } = this, found = stream?.places([this.me.x, this.me.y]);
    if (stream && !core) return found;
    const data = core?.model || this.data, tunnels = core?.model.tunnels || this.shape.tunnels, site = core?.model.plots[0] || this.site, garden = data.zones[0].filter(([name, , polygons]) => /정원|마당|가든|초원/.test(name) && inside(...middle(unpack(polygons[0][0])), site));
    const spot = (id, name, at, note = "", face) => ({ id, name, at, note, face });
    const gate = tunnels.find((t) => !t.car);
    const groups = [
      { title: "동 현관", chips: true, list: this.blocks.map((b) => ({ id: `block${b.i}`, name: `${b.name} 현관`, short: b.name.slice(0, -1), at: [b.door.x, b.door.y], face: b.out + Math.PI, block: b.i })) },
      found ? found.find((g) => g.title === "지하철") : { title: "지하철", list: Object.entries(this.fronts).map(([ref, { at, face }]) => spot(`exit${ref}`, `${data.station}역 ${ref}번 출구`, at, data.line[0], face)) },
      { title: "랜드마크", list: found?.find((g) => g.title === "랜드마크")?.list || [] },
      { title: "한강", list: [
        ...(gate ? [spot("gate", "한강 나들목", gate.pts[0], "단지 옆 지하보도로 바로 이어져요", Math.atan2(...[0, 1].map((k) => (gate.pts[3] || gate.pts[gate.pts.length - 1])[k] - gate.pts[0][k])))] : []),
        ...data.spots.map(([name, note, x, y, side], i) => spot(`river${i}`, name, [x, y], note, side * RAD)),
      ] },
      found ? found.find((g) => g.title === "상가") : { title: "상가", hint: `간판은 ${data.listed} 상가 등록 자료`, list: this.signs.streets.map(({ name, at, face, note }, i) => spot(`shop${i}`, name, at, note, face)) },
      found ? found.find((g) => g.title === "학교") : { title: "학교", list: data.schools.filter(([, x, y]) => Math.hypot(x, y) < 600).map(([name, x, y], i) => spot(`school${i}`, name, [x, y])) },
      { title: "이웃 단지", list: (this.plain ? [] : NEIGHBOURS).flatMap(({ name: key, visits }) => visits.map(([name, x, y, side], i) => spot(`${key}${i}`, name, [x, y], "", side * RAD))) },
      { title: "단지 정원", list: garden.map(([name, , polygons], i) => spot(`garden${i}`, name, middle(unpack(polygons[0][0])))) },
    ];
    return groups.filter((g) => g?.list.length);
  }

  // 창밖과 드론에서 이름을 붙여 줄 곳: [이름, x, y, 높이]
  sightList() {
    const { data, shape } = this, high = (x, y, r) => Math.max(8, ...shape.around.filter((b) => Math.hypot(b.ring[0][0] - x, b.ring[0][1] - y) < r).map((b) => b.base + b.height));
    const homes = data.zones[0].filter(([name, size]) => size > 15000 && !/학교|공원|운동장|공사|섬|칼리지/.test(name) && name !== data.name).map(([name, , polygons]) => { const [x, y] = middle(unpack(polygons[0][0])); return [name, x, y, high(x, y, 130) + 4]; });
    return [
      ...data.landmarks.map(([name, x, y, foot, tall]) => [name, x, y, foot + (tall || 30)]),
      ...data.sights, ...homes, ...data.schools.filter(([, x, y]) => Math.hypot(x, y) < 420).map(([name, x, y]) => [name, x, y, 20]),
      ...Object.values(data.exits).slice(0, 1).map(([x, y]) => [`${data.station}역`, x, y, 5]),
    ];
  }

  // ── 때와 빛 ───────────────────────────────────────────────

  setTime(shade = true) {
    const seoul = new Date(Date.now() + 9 * 36e5), date = this.day === "now" ? [seoul.getUTCFullYear(), seoul.getUTCMonth() + 1, seoul.getUTCDate()] : DAYS[this.day];
    this.date = date;
    this.sky.set(date, this.minute, shade);
    this.trees.wear([FRESH[date[1]], FALL[date[1]], LEAVES[date[1]]]);
    this.jets.set(date, this.minute);
    if (this.folk) this.folk.month = date[1];
    this.showClock();
  }

  showClock() { this.hud.clock(this.minute, this.rain ? "rain" : this.sky.altitude < -0.8 ? "moon" : "sun"); }

  dayNote() {
    const { altitude: high, azimuth } = this.sky;
    if (this.rain) return "비 오는 날";
    if (high < -0.8) return this.minute < 720 ? "해 뜨기 전" : "해가 진 뒤";
    return `해가 ${sideOf(azimuth * RAD)}쪽 ${Math.max(1, Math.round(high))}° 높이`;
  }

  openTime() { this.hud.sheet(timeHtml({ day: this.day, minute: this.minute, playing: this.playing, note: this.dayNote(), rain: this.rain }), "time"); }

  tellTime() { // 끌고 있는 막대를 새로 만들지 않고 글자만 바꾼다
    if (this.hud.sheetName !== "time") return;
    this.hud.$(".tour-hour b").textContent = clock(this.minute);
    this.hud.$(".tour-hour span").textContent = this.dayNote();
    this.hud.$("[data-slide=hour]").value = this.minute;
  }

  // ── 시작과 멈춤 ───────────────────────────────────────────

  start() {
    // 인공위성에서 단계마다 내려와 사람 뒤에 선다
    if (this.at && !this.back) { // 고른 단지 앞에 선다. 건물 안이면 가장 가까운 길에서 단지를 바라본다
      const [a, b] = this.stream ? this.stream.into(this.at) : this.at;
      this.stand(a, b, undefined, this.at[2]); // 친구의 링크에는 발의 높이도 적혀 있다
      this.stand(this.me.x, this.me.y, Math.hypot(a - this.me.x, b - this.me.y) > 3 ? Math.atan2(a - this.me.x, b - this.me.y) : this.data.start[2] * RAD, this.at[2]);
    }
    if (this.initialRoom && !this.back) this.multi?.offsetSpawn();
    const { x, y } = this.me, lean = this.stream ? 1 : 0.4, down = (h, time, wait) => ({ pose: { x: x * (h < 300 ? 1 : lean), y: y * (h < 300 ? 1 : lean) + (h > 700 ? 90 : 0), h, heading: 0, pitch: -Math.PI / 2, fov: 60 }, time, wait });
    if (this.back) { // 끊긴 자리에서 이어 걷는다
      this.stand(...(this.stream ? this.stream.into([this.back.x, this.back.y]) : [this.back.x, this.back.y]), this.back.face, this.back.h);
      this.enter("walk", 0);
      if (this.back.wheel) this.wheel.unpack(this.back.wheel); // 몰던 차를 그대로 이어 몬다
      if (this.back.goal) this.guide(this.stream ? { ...this.back.goal, at: this.stream.into(this.back.goal.at) } : this.back.goal, this.back.auto);
    } else {
      this.eye = { ...down(1500).pose };
      this.fly([down(980, 0.8, 0.55), down(430, 0.42, 0.4), down(150, 0.42, 0.35)], () => {
        this.enter("walk", 1.5);
        if (!this.gaze.desk) return;
        this.hud.keys(true);
        setTimeout(() => { if (this.scene && !this.helped) this.hud.keys(false); }, 18000);
      });
    }
    this.last = 0;
    this.multi?.start();
    this.loop = requestAnimationFrame(this.frame);
    this.hud.view.focus({ preventScroll: true });
  }

  frame = (at, once = false) => {
    if (!once) this.loop = requestAnimationFrame(this.frame);
    const idle = at - (this.pad?.touched || 0) > 20000 && this.mode !== "fly" && !this.auto && !this.playing && !this.pad.trigger && !this.pad?.want().power && !this.wheel?.driving && !this.multi?.riding;
    if (idle && !once && at - this.last < 30) return; // 가만히 볼 때는 절반만 그린다
    const spent = this.last ? at - this.last : 16, dt = Math.min(0.05, spent / 1000);
    this.last = at;
    this.lag = Math.min(0.3, spent / 1000); // 날아 내리는 동안은 느린 기기에서도 제때 닿게 한다
    this.time += dt;
    this.live(dt);
    this.paint();
    this.beat += (Math.min(17, spent) - this.beat) * 0.04; // 화면이 바뀌는 간격(ms)
    if (once || idle || this.mode === "fly") return;
    if (this.spent.push(spent) > 120) this.spent.shift();
    this.watch(spent);
  };

  live(dt) {
    if (this.playing) this.play(dt);
    this.gaze.watch(this.mode === "walk" && !this.hud.sheetName && !this.multi?.chatOpen);
    if (this.fight.stop > 0) { this.fight.stop -= dt; dt *= 0.08; } // 주먹이 맞는 순간 멈칫한다
    this.multi?.tick(dt);
    const pose = this.mode === "walk" ? this.walk(dt) : this.mode === "home" ? this.stay(dt) : this.mode === "drone" ? this.hover(dt) : this.soar(this.lag);
    if (this.blend) { // 앞 자리에서 새 자리로 미끄러진다
      const b = this.blend, t = Math.min(1, (b.t += this.lag / b.time)), k = ease(t), rise = pose.h > b.from.h ? 1 - (1 - t) ** 2.4 : t ** 1.7;
      this.eye = { x: mix(b.from.x, pose.x, k), y: mix(b.from.y, pose.y, k), h: mix(b.from.h, pose.h, mix(k, rise, 0.6)), heading: b.from.heading + gap(b.from.heading, pose.heading) * k, pitch: mix(b.from.pitch, pose.pitch, k), fov: mix(b.from.fov, pose.fov, k) };
      if (t >= 1) this.blend = null;
    } else this.eye = pose;
    if (this.time - (this.weighed || -1) > 0.2) { this.weighed = this.time; this.aside = this.covered(); if (this.mode === "drone") this.hud.deck(); }
    this.shift = this.shift.map((v, i) => drift(v, this.aside[i], 5, dt));
    if (this.mode !== "walk" && this.me) { this.me.still += dt; this.me.speed = 0; }
    const me = this.mode === "walk" ? this.me : null, { eye } = this;
    this.folk.gather([(me || eye).x, (me || eye).y], (x, y) => Math.hypot(x - eye.x, y - eye.y) < 170 && Math.abs(gap(eye.heading, Math.atan2(x - eye.x, y - eye.y))) < 1 && this.footing.clear(eye.x, eye.y, eye.h, x, y, this.ground.at(x, y) + 1.3) === 1);
    const driving = this.wheel.driving || !!this.multi?.riding, afoot = driving ? null : me; // 차 안에 있는 나는 길 위의 사람으로 치지 않는다
    this.folk.move(dt, afoot);
    this.fight.settle(dt);
    this.signals.move(dt);
    this.cars.move(dt, {
      me: afoot, eye, people: afoot ? [me, ...this.folk.list] : this.folk.list, center: me ? [me.x, me.y] : this.mode === "drone" ? [this.orbit.x, this.orbit.y] : [eye.x, eye.y],
      seen: (x, y) => Math.abs(gap(eye.heading, Math.atan2(x - eye.x, y - eye.y))) < 1 && this.footing.clear(eye.x, eye.y, eye.h, x, y, this.ground.at(x, y) + 1.3) === 1,
      roll: (car, step) => { if (car !== this.wheel.car || !me) this.wheel.slide(car, step); },
      lots: this.stream?.lots() || [],
      extra: this.multi?.active ? this.multi.cars(eye) : null,
      height: (x, y, ux, uy, lane) => this.onBridge(x, y, ux, uy, lane) ?? this.footing.floor(x, y, this.carHigh(x, y, ux, uy, lane)).h,
    });
    if (me && !this.wheel.car && !this.multi?.riding && !this.inside?.now) this.jostle();
    this.clutter?.move(dt, { lots: this.stream.lots(), eye, minute: this.minute, cars: this.cars.near, me: driving ? null : me, footing: this.footing, sound: this.fight.sound });
    this.pour(dt);
    if (this.time - (this.bounded || 0) > (this.mode === "drone" ? 0.1 : 0.25)) { // 드론은 빨라서 더 자주 살핀다
      this.bounded = this.time;
      this.border();
      this.stream?.mind(me || (this.mode === "drone" ? this.orbit : this.me));
    }
    this.stream?.tick();
    this.stores(dt);
    this.lamps.show(this.signals);
    this.tell();
  }

  // 비가 서서히 오고 그친다
  pour(dt) {
    const goal = this.rain ? 1 : 0, was = air.uWet.value, { eye, wheel } = this, inside = !!this.inside?.now, cabin = this.mode === "walk" && this.first && !!(wheel.inside || this.multi?.inside);
    if (was !== goal) {
      const wet = air.uWet.value = goal > was ? Math.min(1, was + dt / 3.4) : Math.max(0, was - dt / 5);
      if (this.date && (wet === goal || Math.abs(wet - (this.wetted ?? -1)) > 0.02)) { this.wetted = wet; this.sky.set(this.date, this.minute, false); }
    }
    if (!was && !goal) return void (this.showered && (this.showered = false, this.shower.falls.visible = false, this.shower.drops && (this.shower.drops.visible = false), this.fight.sound.rain(0, false)));
    this.showered = true;
    this.shower.move(dt, this.time, { eye, me: this.mode === "walk" ? this.me : null, inside, close: this.mode === "home" ? 3.5 : cabin ? 2.4 : 0.6, low: this.mode !== "fly" && eye.h - this.ground.at(eye.x, eye.y) < 9, floor: (x, y, h) => this.footing.floor(x, y, h), buried: this.ground.at(eye.x, eye.y) > eye.h + 0.3 });
    this.fight.sound.rain(this.shower.power * (this.mode === "fly" ? 0.4 : 1), inside || cabin || this.mode === "home" || this.shower.under);
  }

  // 차에 밀리고, 실려 간다. 세게 받히면 나는 그대로 서 있고 차가 부서진다
  jostle() {
    const { me, view, fight } = this, [spun, blow] = this.cars.press(me, this.footing);
    me.face += spun;
    view.heading += spun;
    if (blow) fight.wreck(blow.car, blow.x, blow.y, blow.v / 12);
  }

  // 다리로 다니는 길의 차가 다리 위에 있으면 그 높이. 가장자리 차로는 지도에 그린 다리 끝에 걸치므로 옆으로 조금 너그럽게 본다
  onBridge(x, y, ux, uy, { part }) {
    const bridge = part?.way > 0 && this.shape.bridges[part.way - 1];
    return bridge && [0, 1.6, -1.6].some((o) => inside(x - uy * o, y + ux * o, bridge.ring)) ? bridge.top : null;
  }

  // 고가도로나 지하차도로 다니는 길(lane)의 차는 그 높이에서, 다른 차는 땅에서 디딜 곳을 찾는다
  carHigh(x, y, ux, uy, { deck, part }) {
    if (deck) for (const fly of this.footing.flyovers) { const h = fly.deck(x, y); if (h !== null) return h; }
    if (part?.way < 0) for (const t of this.footing.tunnels) if (t.clear > 4 && Math.abs(ux * t.ux + uy * t.uy) > 0.8) { const f = this.footing.under(t, x, y); if (f !== null) return f; }
    if (part && part.way <= 0) { const h = this.shape.spans?.road(x, y, ux, uy, part.low) ?? null; if (h !== null) return h; }
    return this.ground.at(x, y);
  }

  look() { // 눈의 자리를 카메라에 옮긴다. 아래의 카드가 가리는 만큼 화면의 가운데를 올린다
    const { camera, eye, shift } = this, { clientWidth: w, clientHeight: h } = this.root;
    camera.fov = eye.fov;
    const { shake = 0, kick = 0 } = this.fight || {}, jolt = shake * 0.02, t = this.time;
    camera.position.set(eye.x, eye.h, -eye.y);
    camera.rotation.set(eye.pitch + jolt * Math.sin(t * 83) + kick * 0.014, -eye.heading + jolt * Math.sin(t * 67 + 1), jolt * 0.7 * Math.sin(t * 59 + 2));
    if (Math.abs(shift[0]) + Math.abs(shift[1]) > 1) camera.setViewOffset(w, h, shift[0], shift[1], w, h); else if (camera.view) camera.clearViewOffset(); else camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  covered() { // 카드와 단추가 가리는 가로와 세로의 절반(px)
    const card = this.hud.$(".tour-card"), wide = card.hidden ? 0 : card.offsetWidth, tall = card.hidden ? 0 : card.offsetHeight, flat = this.root.clientHeight <= 560 && this.wide;
    if (this.mode === "home") return flat ? [wide / 2, 0] : [0, tall / 2];
    if (this.mode === "drone") return flat ? [wide / 2, 0] : [0, tall ? tall / 2 + 35 : 60];
    return [0, 0];
  }

  paint() {
    const { renderer, scene, camera, sky, eye, trees } = this, high = this.mode === "fly" || this.mode === "drone";
    air.uTime.value = this.time;
    this.look();
    season.uNear.value = this.mode === "walk" && !this.first ? Math.min(6, this.view.far * this.view.back * 0.9) : 0.7;
    const above = eye.h - this.ground.at(eye.x, eye.y), at = this.mode === "walk" ? this.me : eye, pace = this.mode === "walk" ? this.me.speed : this.mode === "drone" ? Math.hypot(this.orbit.vx || 0, this.orbit.vy || 0) : 0;
    sky.follow(at.x + (at.vx || 0) * 0.5, -at.y - (at.vy || 0) * 0.5); // 빠를 때는 곧 지나갈 앞쪽의 그림자를 미리 만든다
    sky.narrow(this.time, above < 7 && ((x, y) => this.footing.clear(at.x, at.y, eye.h + 2, at.x + x * 24, at.y + y * 24, eye.h + 2) * 24)); // 담장 위로 재서 집과 집 사이만 본다
    if (!this.sorted || Math.hypot(this.sorted.x - eye.x, this.sorted.y - eye.y) > 5 + pace * 0.12 || this.sorted.high !== above > 70) { this.sorted = { x: eye.x, y: eye.y, high: above > 70 }; trees.sort(eye.x, eye.y, above > 70); this.land.follow(eye.x, eye.y, above > 40); }
    const bare = (x, y) => this.yard.bare(x, y) || this.beds.has(x, y) || this.footing.sunk(x, y);
    this.grass.follow(eye.x, eye.y, this.ground, above < 9 && pace < 9, bare);
    this.wild?.follow(eye.x, eye.y, { ground: this.ground, lots: this.stream.rocks(), on: above < 45, pace, bare: (x, y) => bare(x, y) || this.footing.blocked(x, y) });
    this.shrubs.sort(eye.x, eye.y, above > 70);
    const walk = this.mode === "walk", seen = walk ? !this.hidden : high, body = this.fight.pose();
    if (walk && this.hidden) this.me.hide[2] = body.hide[2] = this.first && (this.fight.armed || this.fight.up > 0.02 || this.wheel.driving) ? 1 : 2; // 내 눈으로 볼 때는 두 팔과 그림자만 남는다
    if (this.wheel.hands) body.hands = this.me.hands = this.wheel.hands;
    const ahead = [Math.sin(eye.heading), Math.cos(eye.heading)], rows = [], count = [0, 0, 0], zoom = Math.tan((camera.fov * Math.PI) / 360) / 0.55;
    if (this.multi?.active) this.multi.collect(rows, eye, ahead, zoom);
    for (const [far, p] of this.folk.list.map((p) => [Math.hypot(p.x - eye.x, p.y - eye.y), p]).sort((a, b) => a[0] - b[0])) {
      if (far > 330 || (p.x - eye.x) * ahead[0] + (p.y - eye.y) * ahead[1] < -5) continue; // 등 뒤의 사람은 그리지 않는다
      const near = far * zoom, level = near < 11 && count[0] < 6 ? 0 : near < 38 && count[1] < 16 ? 1 : 2; // 멀어질수록 성긴 몸으로 그린다
      count[level]++;
      rows.push([p, level, far < 75]);
    }
    this.hero.draw((seen || walk) && (this.first || (!this.wheel.inside && !this.multi?.inside)) ? [body] : []);
    this.wheel.paint();
    this.multi?.paintCabin();
    this.shower.lend(rows);
    this.multi?.keepOutdoor(rows);
    this.people.draw(rows);
    this.shower.open(rows);
    this.shops?.paint();
    this.board.draw(this.me, seen);
    this.fight.place(seen || (walk && this.first));
    this.hero.shadow.visible = this.people.shaded = !(this.me.roof < 99); // 지하보도 안에는 해가 들지 않는다
    this.marks.pillars.visible = !high && this.mode !== "home";
    if (sky.sun.shadow.needsUpdate) { const [box] = sky.sun.shadow.boxes; trees.castFrom(box.x, -box.z, sky.falling); }
    const render = () => renderer.render(scene, camera);
    if (this.inside) this.inside.paint(render); else render();
  }

  // 느린 기기에서는 해상도를 한 단계씩 낮춘다. 낮춰도 그대로면 화면 주기가 느린 것이므로 되돌린다
  watch(spent) {
    if (spent > 250 || this.steady) return;
    this.slow.push(spent);
    if (this.slow.length < 50) return;
    const usual = [...this.slow].sort((a, b) => a - b)[25];
    this.slow = [];
    if (this.before && usual > this.before * 0.93) { this.level = Math.max(0, this.level - 1); this.steady = true; this.resize(); return; }
    this.before = 0;
    if (usual > 21 && this.level < this.levels.length - 1) { this.before = usual; this.level++; this.resize(); }
  }

  resize() {
    if (this.multi?.chatResizeLocked()) return;
    const { clientWidth: w, clientHeight: h } = this.root;
    if (!w || !h) return;
    this.wide = w > h;
    this.renderer.setPixelRatio(this.levels[this.level]);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    air.uFine.value = 2 / (h * this.levels[this.level]);
  }

  // ── 걷기 ──────────────────────────────────────────────────

  walk(dt) {
    this.indoors(dt);
    const { me, view, pad, pivot } = this, footing = this.inside?.footing || this.footing, want = pad.want(), look = pad.take("moved"), tilt = pad.take("turned"), at = performance.now(), pinch = pad.take("pinch"), armed = this.fight.armed;
    view.near = drift(view.near, pad.sight ? (armed ? 1.5 : this.first ? 2.6 : 1.9) : 1, 13, dt);
    const zoom = this.first ? view.zoom * view.near : view.near; // 당겨 볼수록 시선도 천천히 돈다
    view.heading += (look.x * 0.0042) / zoom + tilt.x;
    view.pitch = hold(view.pitch - (look.y * (pad.caught ? 0.0042 : 0.0034)) / zoom + tilt.y, this.first ? -1.45 : -1.15, this.first ? 1.45 : 1.1);
    if (this.first) view.zoom = hold(view.zoom / pinch, 1, 6); else view.far = hold(view.far * pinch, 1.9, 8);
    if (pad.sight && armed) this.fight.heat = Math.max(this.fight.heat, 0.4);
    pad.take("pan");
    if (this.wheel.car) return this.wheel.move(dt);
    if (this.multi?.riding) return this.multi.rideMove(dt);
    const stance = this.fight.move(dt); // 때리거나 겨눌 때 몸이 볼 쪽(face)과 걸음이 느려지는 몫(slow)
    let dir = null, speed = 0;
    if (want.power) {
      if (this.auto) { this.auto = false; this.stuck = 0; }
      const p = want.power;
      dir = view.heading + Math.atan2(want.x, want.y);
      speed = (p < 0.4 ? mix(1.4, 5.6, (p - 0.16) / 0.24) : mix(4.4, RUN, p)) * (this.riding ? BOARD / RUN : (stance.slow ?? 1) * (this.inside?.pace ?? 1)); // 살짝 밀 때만 천천히 움직인다
    } else if (this.auto && this.route) {
      const { pts, at: i } = this.route, reach = this.riding ? [16, 12, 9, 6, 4, 3, 2].filter((k) => k <= 4 + me.speed * 0.2) : [4, 3, 2], k = i + reach.find((k) => pts[i + k] && footing.clear(me.x, me.y, me.h + 0.6, pts[i + k][0], pts[i + k][1], pts[i + k][2] + 0.6, true) === 1) || Math.min(pts.length - 1, i + 1), to = pts[k];
      dir = Math.atan2(to[0] - me.x, to[1] - me.y);
      speed = this.riding ? this.glide() : 6.8;
      this.waits = false;
      if (this.dodge) { dir += this.dodge.side * 1.3; if ((this.dodge.left -= dt) < 0) this.dodge = null; } else speed = this.yield(k, dir, speed, dt);
    }
    const x0 = me.x, y0 = me.y, aim = me.face, wx = dir === null ? 0 : Math.sin(dir) * speed, wy = dir === null ? 0 : Math.cos(dir) * speed, was = Math.hypot(me.vx, me.vy);
    if (me.up || this.riding) {
      const grip = me.up ? 1.6 : dir === null ? 5 : this.auto ? 9 : 3.6;
      me.vx = drift(me.vx, wx, grip, dt);
      me.vy = drift(me.vy, wy, grip, dt);
    } else { // 사람의 몸은 무겁다: 빨라지고 멈추는 데는 몇 걸음이 걸리고, 옆으로 꺾는 것은 그보다 빠르다
      const ux = was > 0.3 ? me.vx / was : 0, uy = was > 0.3 ? me.vy / was : 0, dx = wx - me.vx, dy = wy - me.vy, on = dx * ux + dy * uy, brisk = this.fight.armed || this.fight.up > 0.02 ? 1.7 : 1, ahead = 1 - Math.exp(-(dir === null ? 7.5 : this.auto ? 8 : 5.5) * brisk * dt), aside = 1 - Math.exp(-(was > 0.3 ? 9 : 5.5 * brisk) * dt);
      me.vx += ux * on * ahead + (dx - ux * on) * aside;
      me.vy += uy * on * ahead + (dy - uy * on) * aside;
      if (dir === null && was < 0.12) me.vx = me.vy = 0;
    }
    if (Math.hypot(me.vx, me.vy) > 0.02 && footing.move(me, me.vx * dt, me.vy * dt) && at - (this.edged || 0) > 5000) { this.edged = at; this.hud.say("여기까지 둘러볼 수 있어요"); }
    if (me.touch) { // 차에 닿았다. 뛰거나 퀵보드로 들이받으면 차가 우그러진다. 친구 차는 부수지 않는다
      const { car, nx, ny } = me.touch, v = Math.min(me.speed, -(me.vx * nx + me.vy * ny)), x = me.x - nx * BODY, y = me.y - ny * BODY;
      me.touch = null;
      if (!car.peer && !car.shared && v > 5 && this.time > (this.rammed || 0)) { this.rammed = this.time + 0.5; this.cars.ram(car, x, y, nx, ny, v); this.fight.wreck(car, x, y, v / 25); }
    }
    const went = Math.hypot(me.x - x0, me.y - y0);
    this.walked += went;
    me.speed = drift(me.speed, went / Math.max(dt, 1e-3), 12, dt);
    const going = Math.hypot(me.vx, me.vy) > 0.3 ? Math.atan2(me.vx, me.vy) : null;
    const fixed = stance.face ?? (this.first && !this.auto && !this.riding ? view.heading : undefined), to = fixed ?? going; // 내 눈으로 볼 때는 몸이 늘 보는 쪽을 향한다
    if (to === null || fixed !== undefined || this.riding) { this.spin = 0; if (to !== null) me.face += gap(me.face, to) * (1 - Math.exp((fixed === undefined ? -11 : -20) * dt)); }
    else { const quick = mix(13, 9.5, Math.min(1, me.speed / 6)); this.spin = hold((this.spin || 0) + (quick * quick * gap(me.face, to) - 2 * quick * (this.spin || 0)) * dt, -9, 9); me.face += this.spin * dt; } // 몸은 서서히 돌기 시작해 서서히 멈춘다
    // 겨누는 동안에는 몸이 그쪽을 보고 발만 가는 쪽으로 딛는다. 뒤로 갈 때는 걸음을 거꾸로 돌린다
    const off = fixed === undefined || going === null ? 0 : -gap(me.face, going), back = Math.abs(off) > 1.75;
    me.side = drift(me.side, back ? off - Math.sign(off) * Math.PI : off, 12, dt);
    if (this.riding && went < Math.hypot(me.vx, me.vy) * dt * 0.8) { me.vx = (me.x - x0) / Math.max(dt, 1e-3); me.vy = (me.y - y0) / Math.max(dt, 1e-3); } // 부딪히면 속도를 잃는다
    me.turn = Math.PI - me.face;
    me.ride = drift(me.ride, this.riding ? 1 : 0, 10, dt);
    me.bank = drift(me.bank, this.riding ? hold((gap(aim, me.face) / Math.max(dt, 1e-3)) * me.speed * 0.03, -0.42, 0.42) : 0, 7, dt); // 도는 쪽으로 몸을 기울인다
    me.step += this.hero.stride(me.speed) * dt * (back ? -1 : 1);
    me.still += dt;
    // 위아래: 바닥을 따라가고, 바닥이 꺼지면 떨어진다
    const under = footing.floor(me.x, me.y, me.h, true);
    if (me.up || me.h - under.h > 0.6) {
      me.vh -= 12 * dt;
      me.h += me.vh * dt;
      if (me.vh <= 0 && me.h <= under.h) { me.h = under.h; me.vh = 0; me.up = false; }
    } else { me.h = Math.max(under.h - 0.12, drift(me.h, under.h, 18 + me.speed, dt)); me.vh = 0; }
    me.on = me.up || me.h - under.h > 0.3 ? null : under.on; // 올라선 차
    me.air = drift(me.air, me.up ? 1 : 0, 10, dt);
    this.place = under.place;
    me.roof = under.roof;
    this.feet.move(me, dt, (x, y, h) => footing.floor(x, y, h, true).h, view.heading);
    me.under = this.feet.feet.map((f) => f.h);
    this.hero.move(me, dt);
    if (this.auto) {
      this.stuck = me.speed < 0.6 && !this.waits ? (this.stuck || 0) + dt : 0;
      if (this.route && this.route.at > (this.tried?.at ?? -9) + 6) this.tried = null;
      if (this.stuck > 0.45 && !this.dodge) { // 나무나 사람에 걸리면 번갈아 옆으로 비켜 본다
        const count = this.again();
        this.stuck = 0;
        if (count) this.dodge = { side: count % 2 ? 1 : -1, left: 0.35 + count * 0.15 };
      }
    }
    // 손을 떼고 걸으면 눈이 천천히 등 뒤로 돌아온다. 마우스를 붙잡고 걸을 때는 사람이 보는 쪽을 그대로 둔다
    const fast = hold((me.speed - 8) / 12, 0, 1), aiming = this.fight.armed && this.fight.heat > 0; // 퀵보드로 달리는 정도
    if (!this.first && !aiming && !(pad.caught && !this.auto && !this.riding) && at - pad.looking > (this.auto ? 1400 : 800) && me.speed > 0.5) {
      view.heading += Math.sin(gap(view.heading, me.face)) * mix(this.auto ? 1.9 : 1.15, 3, fast) * Math.min(1, me.speed / 3) * dt;
      view.pitch = drift(view.pitch, 0.02, 0.6, dt);
    } else if (this.first && this.auto && at - pad.looking > 1400) view.heading += gap(view.heading, me.face) * (1 - Math.exp(-2.2 * dt));
    return this.lens(dt, fast);
  }

  // 1층 가게의 안(tour-shops.js). 거리에 서고 조금 뒤에 받는다
  stores(dt) {
    if (this.shops) this.shops.tick(dt);
    else if (!this.shopping && this.stream && this.mode === "walk" && (this.stood = (this.stood || 0) + dt) > 1.5) this.shopping = import("./tour-shops.js?v=20261227inside3").then(({ Shops }) => { if (this.scene) this.shops = new Shops(this); }, (e) => { console.warn("가게 안을 받지 못했다", e); setTimeout(() => { this.shopping = null; }, 8000); });
  }

  // 건물 안(tour-inside.js). 걷기 시작하고 조금 뒤에 받는다
  indoors(dt) {
    if (this.inside) this.inside.tick(dt);
    else if (!this.inward && this.walked > 1) this.inward = import("./tour-inside.js?v=20261227inside3").then(({ Inside }) => { if (this.scene) this.inside = new Inside(this); }, (e) => { console.warn("건물 안을 받지 못했다", e); setTimeout(() => { this.inward = null; }, 8000); }); // 전파가 끊겨 못 받았으면 조금 뒤에 다시 받는다
  }

  // 내 눈의 자리: 1인칭이면 얼굴에, 아니면 어깨 뒤에 둔다. fast는 퀵보드로 달리는 정도
  lens(dt, fast) {
    const { me, view, pivot } = this, footing = this.inside?.footing || this.footing;
    if (Math.hypot(pivot.x - me.x, pivot.y - me.y) > 6) Object.assign(pivot, { x: me.x, y: me.y, h: me.h });
    pivot.x = drift(pivot.x, me.x, 20 + 30 * fast, dt);
    pivot.y = drift(pivot.y, me.y, 20 + 30 * fast, dt);
    pivot.h = drift(pivot.h, me.h, 11, dt);
    const H = view.heading, P = view.pitch, sin = Math.sin(H), cos = Math.cos(H), flat = Math.cos(P);
    if (this.first) {
      this.hidden = true;
      const bob = Math.abs(Math.sin(me.step)) * 0.028 * Math.min(1, me.speed / 1.4);
      return { x: me.x + Math.sin(me.face) * 0.1, y: me.y + Math.cos(me.face) * 0.1, h: pivot.h + 1.6 + 0.15 * me.ride + bob, heading: H, pitch: P, fov: (2 / RAD) * Math.atan(Math.tan((((this.wide ? 58 : 76) + 14 * fast) * RAD) / 2) / (view.zoom * view.near)) };
    }
    // 어깨 너머에서 본다. 벽이 가로막으면 그만큼 다가선다
    const lean = view.lean = drift(view.lean, this.fight.armed ? 1 : 0, 7, dt); // 총을 들면 어깨 바로 뒤로 다가선다
    const side = mix(this.wide ? 0.55 : 0.24, this.wide ? 0.66 : 0.5, lean), up = pivot.h + 1.6, s = footing.clear(pivot.x, pivot.y, up, pivot.x + cos * side, pivot.y - sin * side, up) < 1 ? 0 : side;
    const px = pivot.x + cos * s, py = pivot.y - sin * s, far = mix(Math.min(view.far, this.inside?.close ?? 99), Math.min(view.far, this.riding ? 3.7 : 2.8), lean) * (1 + 0.3 * fast), tx = px - sin * flat * far, ty = py - cos * flat * far, th = up - Math.sin(P) * far;
    const free = footing.clear(px, py, up, tx, ty, th, footing !== this.footing), tight = !!this.inside?.now, near = free < 1 ? Math.max(tight ? Math.min(0.1, free / 2) : 0.1, free - 0.28 / far) : 1; // 안에서는 등이 벽에 닿아도 눈이 벽 너머로 가지 않는다
    view.back = free < view.back ? near : drift(view.back, near, 4, dt);
    const b = view.back, aside = tight ? s * (Math.min(1, (far * b) / 1.9) - 1) : 0; // 안에서는 바짝 다가설수록 등 뒤 가운데로 온다
    let x = mix(px, tx, b), y = mix(py, ty, b);
    if (aside && footing.clear(x, y, mix(up, th, b), x + cos * aside, y - sin * aside, mix(up, th, b), true) === 1) { x += cos * aside; y -= sin * aside; }
    if (tight) [x, y] = footing.ease(x, y, mix(up, th, b));
    const low = footing.floor(x, y, me.h);
    this.hidden = far * b < (tight ? 1.25 : 0.85);
    view.gap = far * b;
    return { x, y, h: Math.min(Math.max(mix(up, th, b), low.h + 0.3), low.roof - 0.22), heading: H, pitch: P, fov: (2 / RAD) * Math.atan(Math.tan((((this.wide ? 52 : 70) + 17 * fast - 5 * this.fight.raise) * RAD) / 2) / view.near) };
  }

  // 길을 따라갈 때 앞을 막을 차가 있으면 그 앞에서 기다린다. 서 있는 차는 가까운 끝으로 돌아간다
  yield(next, dir, speed, dt) { // next: 지금 바라고 가는 점
    const { me, route: { pts } } = this, bar = this.cars.bars(me, pts, next, Math.max(me.speed, 3), Math.max(me.speed, this.riding ? 14 : 6.8), this.riding ? 8 + me.speed * 0.15 + me.speed ** 2 / 80 : 4.5);
    if (!bar) { this.queued = 0; return speed; }
    const [gap, car] = bar, [long] = this.cars.size(car), slow = Math.min(speed, Math.sqrt((this.riding ? 80 : 22) * Math.max(0, gap - 1.3 - me.speed * 0.1)));
    this.waits = slow < 1;
    this.queued = this.waits && car.go < 0.3 ? (this.queued || 0) + dt : 0;
    if (this.queued > 0.7) {
      const a = (me.x - car.x) * car.ux + (me.y - car.y) * car.uy, end = Math.atan2(car.ux * Math.sign(a), car.uy * Math.sign(a)), near = Math.sin(end - dir) > 0 ? 1 : -1, count = this.again();
      this.queued = 0;
      if (count) this.dodge = { side: count % 3 ? near : -near, left: (Math.max(0, long / 2 - Math.abs(a)) + 1.4) / 6.4 + (count > 2 ? count * 0.2 : 0) }; // 가까운 끝이 벽에 막혔으면 다른 쪽으로도 돌아 본다
    }
    return slow;
  }

  // 같은 자리에서 몇 번째 비켜 보는지. 여러 번 해도 나아가지 못하면 저절로 걷기를 멈추고 0을 돌려준다
  again() {
    const count = (this.tried?.count || 0) + 1;
    this.tried = { count, at: this.route.at };
    if (count < 8) return count;
    this.tried = this.dodge = null;
    this.auto = false;
    this.hud.say("길이 막혀 멈췄어요. 스틱으로 비켜 주세요.");
    return 0;
  }

  // 퀵보드로 길을 따라갈 때의 빠르기: 곧은 길은 끝까지 내고, 굽이와 도착점 앞에서는 미리 줄인다
  glide() {
    const { pts, at, along } = this.route, last = pts.length - 1, side = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
    let speed = BOARD;
    for (let i = at + 1; i <= last && along[i] - along[at] < 75; i++) {
      const bend = i === last ? 9 : Math.abs(gap(side(pts[Math.max(0, i - 3)], pts[i]), side(pts[i], pts[Math.min(last, i + 3)])));
      speed = Math.min(speed, Math.sqrt((4 + 5 / Math.max(bend, 0.05)) ** 2 + 24 * (along[i] - along[at])));
    }
    return speed;
  }

  // ── 길 안내 ───────────────────────────────────────────────

  guide(place, auto = false) {
    const { me, footing } = this, found = place && this.paths.find([me.x, me.y], place.at, me.h);
    this.auto = false;
    this.dodge = null;
    if (!found) { this.route = null; this.marks.route(null); if (place) this.hud.say("걸어서 가는 길을 찾지 못했어요"); return; }
    // 1m마다 점을 찍고 디딜 높이를 잰다
    const pts = [];
    let h = me.h;
    found.pts.slice(1).forEach((b, i) => {
      const a = found.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l));
      for (let k = i ? 1 : 0; k <= n; k++) { const x = mix(a[0], b[0], k / n), y = mix(a[1], b[1], k / n); h = footing.floor(x, y, h).h; pts.push([x, y, h]); }
    });
    const along = [0];
    pts.slice(1).forEach((p, i) => along.push(along[i] + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])));
    this.route = { place, pts, along, long: found.long, at: 0, from: this.walked };
    this.marks.route(pts);
    this.auto = auto;
  }

  follow() { // 길 위 어디쯤인지 짚고, 벗어나면 다시 찾는다
    const { route, me } = this;
    if (!route) return;
    const first = Math.max(0, route.at - 12), away = route.pts.slice(first, route.at + 45).map(([x, y]) => Math.hypot(x - me.x, y - me.y)), best = Math.min(...away);
    let to = away.length - 1;
    while (away[to] > best + 0.35) to--; // 같은 자리를 두 번 지나는 길에서는 더 나아간 쪽
    to += first;
    route.at = to;
    this.marks.past.value = route.along[to];
    const left = route.along[route.along.length - 1] - route.along[to];
    if (left < 2.5 && best < 5) {
      const walked = this.walked - route.from;
      this.hud.say(walked > 30 ? `${route.place.name}에 도착했어요. ${metres(walked)}를 걸었어요.` : `${route.place.name}에 도착했어요.`, 3600);
      this.guide(null);
    } else if (best > 16 && performance.now() - (this.sought || 0) > 2500) { this.sought = performance.now(); this.guide(route.place, this.auto); }
    if (this.route) this.route.left = left;
  }

  // ── 창밖 보기 ─────────────────────────────────────────────

  // 동마다 방향이 다른 집을 하나씩 고른다: 그 방향에서 강이 층을 통틀어 가장 잘 보이는 칸, 강이 없으면 가장 긴 벽의 가운데
  spotsOf(block) {
    const { towers } = this, { river } = towers.values, found = new Map();
    const most = Math.max(...towers.walls.filter((w) => w.block === block).map((w) => w.levels));
    for (const wall of towers.walls) {
      if (wall.block !== block || wall.levels < most - 6 || wall.long < 5) continue;
      const heading = Math.atan2(wall.nx, wall.ny), name = sideOf(heading);
      for (let bay = 0; bay < wall.bays; bay++) {
        const at = wall.cell + bay * wall.levels;
        if (river[at] === 255) continue;
        const sees = river.slice(at, at + wall.levels).reduce((sum, v) => sum + (v === 255 ? 0 : v), 0) / wall.levels, score = sees * 3 + wall.long * 0.4 - Math.abs(bay - (wall.bays - 1) / 2) * 0.5;
        if (!found.has(name) || found.get(name).score < score) found.set(name, { wall, bay, heading, name, sees, score });
      }
    }
    return [...found.values()].sort((a, b) => b.sees - a.sees || b.score - a.score).slice(0, 6);
  }

  windowAt({ wall, bay }) { // 그 창의 가운데
    const t = (bay + 0.5) / wall.bays;
    return [mix(wall.a[0], wall.c[0], t), mix(wall.a[1], wall.c[1], t)];
  }

  facing(spot, floor) { // 창에서 한강이 가장 넓게 트인 쪽. 안 보이면 창이 난 쪽
    const [x, y] = this.windowAt(spot), eye = { x: x + spot.wall.nx * 0.2, y: y + spot.wall.ny * 0.2, h: this.data.floor[0] + (floor - 1) * this.data.floor[1] + this.data.floor[2] }, seen = [];
    for (let k = -9; k <= 9; k++) {
      const a = spot.heading + k * 5 * RAD, wet = [];
      for (let far = 60; far < 2400; far += 30) { const at = [x + Math.sin(a) * far, y + Math.cos(a) * far]; if (this.ground.farKind(...at) === 3) wet.push(at); }
      if ([0.15, 0.5, 0.85].some((t) => wet.length > 5 && this.sees(eye, ...wet[Math.floor(wet.length * t)], -10))) seen.push(k);
    }
    let best = [], run = [];
    for (const k of seen) { if (run.length && k !== run[run.length - 1] + 1) run = []; run.push(k); if (run.length > best.length) best = [...run]; }
    return spot.heading + (best.length > 1 ? hold((best[0] + best[best.length - 1]) / 2, -8, 8) * 5 * RAD : 0);
  }

  cell({ wall, bay }, floor) { // 그 집 그 층의 한강 각도와 햇빛(분)
    const { river, sun, run } = this.towers.values, i = wall.cell + bay * wall.levels + hold(floor, 1, wall.levels) - 1, v = (list) => (list[i] === 255 ? 0 : list[i]);
    return { river: v(river), sun: v(sun) * this.data.step, run: v(run) * this.data.step };
  }

  // 집으로 들어간다. ride면 1층에서 엘리베이터를 타고 올라간다
  goHome(block, { floor, spot, ride = false } = {}) {
    let spots = this.spotsOf(block), i = 0;
    if (spot) { i = spots.findIndex((s) => s.wall === spot.wall && s.bay === spot.bay); if (i < 0) { const heading = Math.atan2(spot.wall.nx, spot.wall.ny), name = sideOf(heading); spots = [{ ...spot, heading, name }, ...spots.filter((s) => s.name !== name)]; i = 0; } } // 고른 창이 그 쪽을 대신한다
    const most = storeysAt(spots[i]), to = hold(floor || Math.round(most * 0.7), 1, most);
    this.home = { block, spots, spot: i, floor: to, at: ride ? 1 : to, ride, heading: this.facing(spots[i], to), pitch: -0.05, zoom: 1 };
    this.setRoom();
    this.hud.sheet(null);
    this.pick(null);
    this.enter("home", ride ? 0 : 1.5);
    this.homeCard();
  }

  setRoom() {
    const { wall } = this.home.spots[this.home.spot], wide = Math.max(2.4, wall.long / wall.bays);
    if (this.room) { this.scene.remove(this.room); this.room.geometry.dispose(); this.room.material.dispose(); }
    this.room = buildRoom(wide);
    this.room.rotation.y = Math.atan2(-wall.nx, wall.ny); // 방의 y < 0 쪽이 건물 안으로 향하게
    this.scene.add(this.room);
  }

  stay(dt) {
    const { home, pad, data } = this, { wall } = home.spots[home.spot], look = pad.take("moved"), tilt = pad.take("turned"), k = 0.0042 / home.zoom, [plinth, story, eye] = data.floor;
    home.heading += look.x * k + tilt.x;
    home.pitch = hold(home.pitch - look.y * k * 0.85 + tilt.y, -1.1, 1);
    home.zoom = hold(home.zoom / pad.take("pinch"), 1, 5);
    pad.take("pan");
    const want = pad.want();
    if (want.power && pad.keys.size) { home.heading += want.x * 1.4 * dt; this.lift(want.y * dt * 5, true); }
    home.at = Math.abs(home.floor - home.at) < 0.004 ? home.floor : home.at + hold((home.floor - home.at) * 2.2, -9, 9) * dt; // 가까워지면 느려지는 엘리베이터
    if (home.ride) { // 1층에서 올라오는 동안에는 지나는 층을 보여 준다
      const now = Math.round(home.at);
      this.hud.$(".tour-card header b").textContent = `${this.blocks[home.block].name} ${now}층`;
      home.ride = now !== home.floor;
    }
    const [x, y] = this.windowAt(home.spots[home.spot]), foot = plinth + (home.at - 1) * story;
    this.room.position.set(x, foot, -y);
    this.room.visible = this.mode === "home" && !this.blend;
    return { x: x - wall.nx * 1.25, y: y - wall.ny * 1.25, h: foot + eye, heading: home.heading, pitch: home.pitch, fov: (this.wide ? 58 : 76) / home.zoom };
  }

  lift(by, smooth = false) {
    const { home } = this, most = storeysAt(home.spots[home.spot]);
    home.part = smooth ? (home.part || 0) + by : by;
    if (Math.abs(home.part) < 1) return;
    home.floor = hold(home.floor + Math.trunc(home.part), 1, most);
    home.part = 0;
    this.homeCard(true);
  }

  homeCard(light = false) {
    const { home, hud } = this, s = home.spots[home.spot], { river, sun, run } = this.cell(s, home.floor), block = this.blocks[home.block], card = hud.$(".tour-card");
    const html = homeHtml({ title: `${block.name} ${home.floor}층`, floor: home.floor, most: storeysAt(s), spots: home.spots.map((o) => `${o.name}향${this.cell(o, home.floor).river >= 10 ? " · 한강" : ""}`), spot: home.spot, river, view: this.data.view, sun, run, deals: this.dealLine(home.block, home.floor) });
    if (!light || card.hidden) { hud.card(html); return; }
    const next = document.createElement("div"); // 층 막대를 끄는 동안에는 막대와 단추를 그대로 둔다
    next.innerHTML = html;
    for (const q of ["header b", "dl"]) card.querySelector(q).replaceWith(next.querySelector(q));
    const [was, is] = [card.querySelector(".tour-deals"), next.querySelector(".tour-deals")];
    if (was && is) was.replaceWith(is); else if (was) was.remove(); else if (is) card.querySelector("dl").after(is);
    card.querySelector("[data-slide=floor]").value = home.floor;
    card.querySelectorAll("[data-spot]").forEach((b, i) => { b.textContent = next.querySelectorAll("[data-spot]")[i].textContent; });
    this.seen = null;
  }

  dealLine(block, floor) { // 이 동의 실거래 가운데 층이 가장 가까운 최근 것
    const mine = (this.deals || []).filter((d) => d.dong === this.blocks[block].name && d.floor);
    if (!mine.length) return "";
    const best = mine.sort((a, b) => Math.abs(a.floor - floor) - Math.abs(b.floor - floor) || (a.date < b.date ? 1 : -1)).slice(0, 2);
    return `${best.map((d) => `${Math.floor(d.area)}㎡ ${d.floor}층 <b>${won(d.price)}</b> <span>${d.date.slice(2, 7).replace("-", ".")}</span>`).join("<br>")}`;
  }

  // ── 드론 ──────────────────────────────────────────────────

  hover(dt) {
    const { orbit: o, pad } = this, look = pad.take("moved"), pan = pad.take("pan"), pinch = pad.take("pinch"), want = pad.want(), fov = this.wide ? 45 : 58;
    if (look.x || look.y || pan.x || pan.y || pinch !== 1 || want.power) this.spun = true;
    if (!this.spun) o.heading += 0.05 * dt; // 손대기 전에는 천천히 돈다
    o.heading += look.x * 0.005;
    o.pitch = hold(o.pitch - look.y * 0.004, -1.5, -0.1);
    o.far = hold(o.far * pinch, 70, 2200);
    const pace = o.far * dt * (pad.keys.size ? 0.9 : 0.55 * want.power); // 스틱은 살짝 밀면 천천히, 끝까지 밀면 1초에 화면 폭만큼
    const k = (2 * Math.tan((fov * RAD) / 2) * o.far) / this.root.clientHeight, sin = Math.sin(o.heading), cos = Math.cos(o.heading), dx = pan.x * k - want.x * pace, dy = pan.y * k + want.y * pace;
    this.roam(-dx * cos + dy * sin, dx * sin + dy * cos, dt);
    const x = o.x - sin * Math.cos(o.pitch) * o.far, y = o.y - cos * Math.cos(o.pitch) * o.far;
    o.base = drift(o.base ?? this.ground.at(o.x, o.y), this.ground.at(o.x, o.y), 3, dt); // 높은 동네나 산 위에서는 그만큼 높이 난다
    return { x, y, h: Math.max(this.ground.at(x, y) + 4, o.base + 22 - Math.sin(o.pitch) * o.far), heading: o.heading, pitch: o.pitch, fov };
  }

  // 드론을 (dx, dy)만큼 옮긴다. 이어 걷는 도시에서는 어디까지나 날아가되, 앞쪽 땅과 집이 아직 서지 않았으면 그만큼 천천히 가고 지도의 끝에서는 끝을 따라 미끄러진다
  roam(dx, dy, dt) {
    const { orbit: o, stream } = this, far = Math.hypot(dx, dy);
    if (!stream) {
      const dist = Math.hypot((o.x += dx), (o.y += dy));
      if (dist > 1500) { o.x *= 1500 / dist; o.y *= 1500 / dist; }
      return;
    }
    if (far > 0) {
      const most = stream.limit(o.x, o.y, dx / far, dy / far, o.far < 1100) * dt;
      if (far > most) { dx *= most / far; dy *= most / far; }
      if (!stream.mapped(o.x + dx, o.y + dy) && stream.mapped(o.x, o.y)) {
        if (stream.mapped(o.x + dx, o.y)) dy = 0; else if (stream.mapped(o.x, o.y + dy)) dx = 0; else dx = dy = 0;
        if (!(this.time - this.edged < 12)) { this.edged = this.time; this.hud.say("여기가 지도의 끝이에요", 2600); }
      }
      o.x += dx;
      o.y += dy;
    }
    if (dt > 0) { o.vx = drift(o.vx || 0, dx / dt, 6, dt); o.vy = drift(o.vy || 0, dy / dt, 6, dt); }
  }

  strayed() { return !!this.stream && this.mode === "drone" && Math.hypot(this.orbit.x - this.me.x, this.orbit.y - this.me.y) > STRAY; } // 드론이 내가 선 자리를 멀리 떠나왔는지

  // 내려설 자리. 찻길, 물, 건물 위면 가까운 길로 옮긴다. 둘레가 온통 물이면 null
  dry([x, y]) {
    const { ground, footing } = this;
    if (![0, 3].includes(ground.kindAt(x, y)) && !footing.blocked(x, y, 0.5)) return [x, y];
    const { at, next, high } = this.paths;
    let best = 1e9, spot = null;
    at.forEach(([a, b], n) => {
      const d = Math.hypot(a - x, b - y);
      if (d >= best || !next[n].length || ground.kindAt(a, b) === 3) return; // 다리 위의 길은 땅이 물이다
      const far = d + (ground.kindAt(a, b) === 0 ? 30 : 0) + (Math.abs(high[n] - ground.at(a, b)) > 1.5 ? 60 : 0); // 건널목이나 지하보도보다는 보도
      if (far < best) { best = far; spot = [a, b]; }
    });
    return spot;
  }

  // 고른 자리(land0)에 내려선다. 아직 짓지 않은 곳이면 지은 다음에
  alight() {
    const { stream, hud, land0 } = this;
    if (stream && !stream.under(...land0)) {
      if (!stream.known(...land0)) { hud.say("그곳은 아직 걸을 수 없어요"); return; }
      hud.say("그 자리를 짓고 있어요", 4000);
      stream.rush(...land0).then(() => { if (this.scene && this.mode === "drone" && this.land0 === land0) { hud.hush(); this.alight(); } });
      return;
    }
    const spot = this.dry(land0);
    if (!spot && stream && !this.ashore) { this.ashore = true; this.land0 = stream.shore(...land0); this.alight(); return; } // 강 한가운데면 가장 가까운 동네로
    this.ashore = false;
    this.stand(...(spot || land0), this.orbit.heading);
    if (stream) this.tile = stream.tileAt(...land0);
    this.enter("walk", 1.6);
  }

  paintDeals() { // 동과 층이 알려진 실거래를 그 층에 칠한다. 같은 층에 여러 번이면 가장 최근 것
    const { towers, deals = [] } = this, list = deals.filter((d) => d.band === this.area && d.dong && d.floor).sort((a, b) => (a.date < b.date ? -1 : 1)), { data } = towers.marks.image;
    data.fill(0);
    const prices = list.map((d) => d.price), low = Math.min(...prices), high = Math.max(...prices), rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), linear = (v) => Math.round(255 * (v / 255) ** 2.2), [a, b] = DEAL.map(rgb);
    this.lastDeal = new Map();
    for (const d of list) {
      const block = this.blocks.findIndex((o) => o.name === d.dong), t = high > low ? (d.price - low) / (high - low) : 0.5;
      if (block < 0) continue;
      this.lastDeal.set(block, d);
      for (const w of towers.walls) if (w.block === block && d.floor <= w.levels) for (let k = 0; k < w.bays; k++) data.set([...a.map((v, i) => linear(mix(v, b[i], t))), 255], ((d.floor - 1) * towers.bays + w.first + k) * 4);
    }
    towers.marks.needsUpdate = true;
    return list.length ? { low: won(low), high: won(high) } : null;
  }

  setShow(show) {
    this.show = show;
    this.towers.uniforms.uShow.value = show;
    const view = this.data.view;
    let legend = null;
    if (show === 1) legend = { text: `창에서 한강이 보이는 폭 (좌우 ${view}° 가운데)`, low: "조금", high: `${view}°`, ramp: RIVER, none: "안 보임", noneColor: "#B9B1A4" };
    if (show === 2) legend = { text: "동짓날 8시부터 16시 사이 햇빛", low: "30분", high: "8시간", ramp: SUN, none: "없음", noneColor: "#8792A0" };
    if (show === 3) { const range = this.paintDeals(); legend = range ? { text: `${this.area}㎡ 실거래. 동과 층이 공개된 2023년 이후 거래예요`, ...range, ramp: `linear-gradient(90deg,${DEAL.join(",")})` } : { text: `${this.area}㎡는 동과 층이 공개된 거래가 없어요`, low: "", high: "", ramp: "none" }; }
    this.hud.show(show, legend);
    if (show === 3) this.hud.$(".tour-legend p").insertAdjacentHTML("beforeend", ` <button data-do="area">${this.area === "84" ? "59" : "84"}㎡로 보기</button>`);
  }

  // ── 모드 바꾸기와 날아가기 ────────────────────────────────

  enter(mode, time = 1.2) {
    this.blend = time ? { from: { ...this.eye }, t: 0, time } : null;
    this.mode = mode;
    this.pad.letGo();
    this.pad.zone = { walk: "half", drone: "ring" }[mode] || "";
    for (const name of ["moved", "turned", "pan", "pinch"]) this.pad.take(name);
    this.hud.mode(mode);
    this.hud.act(null);
    if (mode !== "walk") { this.fight.rest(); if (this.multi?.riding) this.multi.unride(true); }
    this.hud.landing(false, mode === "drone");
    if (mode !== "home") { this.hud.card(null); if (this.room) this.room.visible = false; }
    if (mode !== "drone") { this.stream?.cancelRush(); this.pick(null); this.towers.uniforms.uShow.value = 0; } else this.setShow(this.show);
    this.seen = null;
    this.tagged = 0;
  }

  // shots: [{pose, time, wait}]를 차례로 지나간 뒤 after를 부른다
  fly(shots, after) {
    this.enter("fly", 0);
    this.shots = shots;
    this.shot = { i: 0, t: 0, from: { ...this.eye } };
    this.landed = after;
  }

  soar(dt) {
    const { shots, shot } = this, s = shots[shot.i];
    if (!s) return this.eye;
    shot.t += dt;
    const t = Math.min(1, shot.t / s.time), k = 1 - (1 - t) ** 3, { from } = shot, p = s.pose;
    const pose = { x: mix(from.x, p.x, k), y: mix(from.y, p.y, k), h: mix(from.h, p.h, k), heading: from.heading + gap(from.heading, p.heading) * k, pitch: mix(from.pitch, p.pitch, k), fov: mix(from.fov, p.fov, k) };
    if (shot.t >= s.time + (s.wait || 0)) {
      shot.i++;
      shot.t = 0;
      shot.from = pose;
      if (shot.i >= shots.length) { this.eye = pose; this.arrive(); }
    }
    return pose;
  }

  arrive() { // 다 날았거나, 날아가는 동안 화면을 눌러 건너뛸 때
    const next = this.landed;
    this.landed = null;
    next?.();
  }

  stand(x, y, face, high) { // 그 자리에 세운다. 막힌 곳이면 가장 가까운 길 위로. high: 발이 있던 높이를 알 때
    this.inside?.drop();
    this.wheel.drop(); // 몰던 차는 있던 자리에 두고 온다
    const { me, view, footing } = this;
    let spot = [x, y];
    if (footing.blocked(x, y, 0.5, high) || this.standHigh(x, y, high) < -8) spot = this.paths.at[this.paths.nearest(x, y)];
    const from = this.standHigh(...spot, high);
    Object.assign(me, { x: spot[0], y: spot[1], h: from, vx: 0, vy: 0, vh: 0, up: false, speed: 0, on: null });
    footing.movers = [];
    footing.move(me, 0.01, 0);
    if (face !== undefined) me.face = face;
    me.turn = Math.PI - me.face;
    Object.assign(view, { heading: me.face, pitch: 0.03, back: 1 });
    Object.assign(this.pivot, { x: me.x, y: me.y, h: me.h });
  }

  // 거기 섰을 때 발의 높이. 지하보도면 그 바닥, 이름난 건물의 월대나 계단이면 그 위(여러 겹이면 맨 위), 아니면 땅
  // near: 발이 있던 높이를 알면 거기에 가장 가까운 바닥. 다리 위에 있었으면 다리 위다
  standHigh(x, y, near = null) {
    if (near !== null) { const f = this.footing.floor(x, y, near + 0.3); if (f.place !== "high" && Math.abs(f.h - near) < 1.2) return f.h; }
    for (const t of this.footing.tunnels) { const f = this.footing.under(t, x, y); if (f !== null && f < this.ground.at(x, y)) return f; }
    const land = this.footing.base(x, y), far = (h) => Math.abs(h - (near ?? 1e3));
    let best = land;
    for (const d of this.footing.decks) {
      if (d.top < land ? d.top >= 0 : far(d.top) >= far(best)) continue;
      if (!d.on(x, y)) continue;
      if (d.top < land) return d.top;
      best = d.top;
    }
    return best;
  }

  travel(place) { // 인공위성 높이로 올랐다가 그 자리로 내려온다
    const { x, y } = this.me, [tx, ty] = place.at, far = Math.hypot(tx - x, ty - y), top = hold(far * 1.5, 230, 760), look = (a, b, h) => ({ x: a, y: b, h, heading: 0, pitch: -Math.PI / 2, fov: 60 });
    this.guide(null);
    this.hud.sheet(null);
    this.fly([{ pose: look(this.mode === "walk" ? x : this.eye.x, this.mode === "walk" ? y : this.eye.y, 150), time: 0.75, wait: 0.12 }, { pose: look((x + tx) / 2, (y + ty) / 2, top), time: 0.5, wait: 0.12 }, { pose: look(tx, ty, 150), time: 0.6, wait: 0.2 }], () => { move(); this.enter("walk", 1.35); });
    let moved = false;
    const move = () => { if (!moved && this.scene) this.stand(tx, ty, place.face); moved = true; };
    setTimeout(move, 900); // 높이 떠 있을 때 옮겨 세운다
  }

  // 이어 걷는 다른 동네로: 높이 올라가 있는 동안 그 동네를 짓고, 다 지으면 건너가 내려선다
  leap(name) {
    const { stream, tiles } = this, { tile, at: [sx, sy, turn], name: called } = tiles.start(stream.pieces, name), [i, j] = tiles.at(tile), to = [i * tiles.step + sx - stream.origin[0], j * tiles.step + sy - stream.origin[1]];
    const from = this.mode === "walk" ? [this.me.x, this.me.y] : this.mode === "drone" ? [this.orbit.x, this.orbit.y] : [this.eye.x, this.eye.y], down = ([x, y], h, time, wait = 0) => ({ pose: { x, y, h: this.ground.at(x, y) + h, heading: 0, pitch: -Math.PI / 2, fov: 60 }, time, wait });
    this.passing = name;
    this.guide(null);
    const goal = called || "그 동네", tail = (goal.charCodeAt(goal.length - 1) - 0xac00) % 28; // 받침
    this.hud.say(`${goal}${tail > 0 && tail !== 8 ? "으로" : "로"} 날아가는 중`, 5000);
    const land = () => {
      if (!this.scene || this.passing !== name) return;
      stream.hold = null;
      this.stand(...to, turn * RAD);
      this.tile = tile;
      this.fly([down(to, 620, 0.8, 0.1), down(to, 150, 0.6, 0.1)], () => { this.passing = null; this.enter("walk", 1.35); });
    };
    const slow = () => { if (this.scene && this.passing === name) { stream.cancelRush(); this.pass(name, () => ({})); } }; // 받지 못하면 처음부터 연다
    this.fly([down(from, 150, 0.5), down(from, 620, 0.7)], () => {
      const late = setTimeout(slow, 25000);
      stream.rush(...to, { wide: true, hold: from }).then(() => { clearTimeout(late); land(); });
    });
  }

  leaveHome() { // 1층 현관 앞으로
    const b = this.blocks[this.home.block];
    this.hud.fade(true);
    setTimeout(() => { if (!this.scene) return; this.stand(b.door.x, b.door.y, b.out); this.enter("walk", 0); this.hud.fade(false); }, 320);
  }

  // ── 누르기 ────────────────────────────────────────────────

  // 화면의 한 점이 가리키는 쪽: [동쪽, 북쪽, 위]. 주지 않으면 한가운데
  rayAt(px, py) {
    const { camera, eye } = this, { clientWidth: w, clientHeight: h } = this.root, flat = Math.cos(eye.pitch);
    if (px === undefined) return [Math.sin(eye.heading) * flat, Math.cos(eye.heading) * flat, Math.sin(eye.pitch)];
    const to = new Vector3((px / w) * 2 - 1, 1 - (py / h) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    return [to.x, -to.z, to.y];
  }

  // 화면의 한 점이 가리키는 창이나 땅
  aim(px, py) {
    const { towers, data } = this, [dx, dy, dh] = this.rayAt(px, py), ox = this.eye.x, oy = this.eye.y, oh = this.eye.h, [plinth, story] = data.floor;
    let best = 1e9, hit = null;
    for (const wall of towers.walls) {
      const down = dx * wall.nx + dy * wall.ny;
      if (down > -1e-4) continue;
      const t = ((wall.a[0] - ox) * wall.nx + (wall.a[1] - oy) * wall.ny) / down;
      if (t < 0.5 || t > best) continue;
      const s = ((ox + dx * t - wall.a[0]) * (wall.c[0] - wall.a[0]) + (oy + dy * t - wall.a[1]) * (wall.c[1] - wall.a[1])) / wall.long, high = oh + dh * t;
      if (s < 0 || s > wall.long || high < -1 || high > wall.top) continue;
      const bay = Math.min(wall.bays - 1, Math.floor((s / wall.long) * wall.bays)), level = Math.floor((high - plinth) / story), most = storeysAt({ wall, bay });
      if (level > most) continue;
      best = t;
      hit = level >= 0 && level < most ? { wall, bay, floor: level + 1 } : { wall };
    }
    if (hit) return hit;
    if (dh > -0.02) return null;
    let land = this.stream ? [this.orbit.x, this.orbit.y] : null;
    for (let i = 0; i < 5; i++) { const t = ((land ? this.ground.at(...land) : 0) - oh) / dh; land = [ox + dx * t, oy + dy * t]; if (!this.stream) break; } // 땅이 높은 동네에서는 몇 번 고쳐 가며 닿는 자리를 찾는다
    return { land };
  }

  tap(px, py, touch) {
    if (this.multi?.chatOpen) return;
    if (this.mode === "fly") { this.arrive(); return; }
    if (this.mode === "home") return;
    if (this.mode === "walk" && this.fight.armed) { if (touch) this.fight.shoot(); else this.fight.shootAt(px, py); return; }
    const hit = this.aim(px, py);
    if (hit?.floor) this.pick(hit);
    else if (this.mode === "drone" && hit?.land && Math.hypot(hit.land[0] - (this.stream ? this.orbit.x : 0), hit.land[1] - (this.stream ? this.orbit.y : 0)) < 900) this.pick(null, hit.land);
    else this.pick(null);
  }

  // 창을 고르면 그 집의 값을, 드론에서 땅을 고르면 내려설 자리를 보여 준다
  pick(hit, land) {
    const { uPick } = this.towers.uniforms, { hud } = this;
    this.picked = hit;
    uPick.value.set(0, 0, 0, 0);
    if (hit) {
      const b = this.blocks[hit.wall.block], spot = { wall: hit.wall, bay: hit.bay };
      uPick.value.set(hit.wall.first + hit.bay, hit.floor - 1, 1, 0);
      hud.card(homeHtml({ title: `${b.name} ${hit.floor}층 ${sideOf(Math.atan2(hit.wall.nx, hit.wall.ny))}향`, view: this.data.view, ...this.cell(spot, hit.floor), deals: this.dealLine(hit.wall.block, hit.floor), open: true }));
    } else if (land) {
      this.stream?.cancelRush();
      this.land0 = land = this.dry(land) || land;
      const { spot, area } = this.nameAt(...land, "land");
      let title = spot ? `${spot}${area && area !== spot ? ` · ${area}` : ""}` : "";
      if (!title && this.stream) {
        const [hx, hy] = this.stream.home(...land);
        if (this.tiles.core(hx, hy, 0)) title = "반포동 · 아크로리버파크";
        else {
          const id = `${Math.round(hx / this.tiles.step)}_${Math.round(hy / this.tiles.step)}`, info = this.tiles.list[id];
          title = info ? `${info.name}${info.dong && !info.dong.endsWith(info.name) ? ` · ${info.dong}` : ""}` : "선택한 위치";
        }
      }
      hud.card(`<header><b>${title || "선택한 위치"}</b><button data-do="drop" aria-label="닫기">✕</button></header><footer><button data-do="land" class="pri">여기로 내려가서 걷기</button></footer>`);
    } else if (this.mode !== "home") { this.stream?.cancelRush(); hud.card(null); }
  }

  key(code) {
    if (this.mode === "fly") { const skip = /^(Escape|Space|Enter)$/.test(code); if (skip) this.arrive(); return skip; }
    if (code === "Escape") { if (this.multi?.chatOpen) { this.multi.closeChat(); return true; } if (this.gaze.caught) { this.gaze.free(); return true; } if (performance.now() - this.gaze.at < 400) return true; if (this.hud.sheetName) this.act("shut"); else if (this.mode === "home") this.act("leave"); else if (this.mode === "drone") this.act("drone"); else if (this.mode === "walk") this.leave(); return true; }
    if (code === "Enter" && this.multi?.room && !this.hud.sheetName) { this.multi.openChat(); return true; }
    const name = { Space: "jump", KeyE: "act", KeyV: "eye", KeyF: "drone", KeyT: "time", KeyM: "places", KeyR: "board", KeyG: "gun", KeyC: "info", KeyH: "keys", Digit1: "fists", Digit2: "draw" }[code];
    if (!name) return false;
    if (name === "places" && this.hud.sheetName) this.act("shut"); else this.act(name);
    return true;
  }

  act(name, value) {
    const { me, hud, mode, home } = this;
    if (!me || (mode === "fly" && name !== "close")) return;
    this.pad.touched = performance.now();
    const { wheel, multi } = this;
    if (mode === "walk" && (wheel.car || multi?.riding) && ["jump", "gun", "fists", "draw", "hit", "board"].includes(name)) return; // 탈것에서는 하지 않는 것
    if ((name === "act" || name === "exit") && mode === "walk" && multi?.riding) { multi.unride(); return; }
    if (name === "act" && mode === "walk" && wheel.driving) { if (wheel.jammed) wheel.rescue(); else wheel.leave(); return; }
    if (name === "exit" && mode === "walk") wheel.leave();
    if (name === "horn" && mode === "walk") wheel.horn();
    if (name === "act" && mode === "walk" && this.doorAt === undefined && !wheel.car && (multi?.nearRide || multi?.nearPark)) { multi.board(); return; }
    if (name === "act" && mode === "walk" && this.doorAt === undefined && wheel.near) { wheel.take(); return; }
    if (name === "jump" && mode === "walk" && !me.up) { me.up = true; me.vh = 4.3; if (me.on) { me.vx += me.on.ux * me.on.go; me.vy += me.on.uy * me.on.go; me.on = null; } } // 달리는 차에서 뛰면 그 빠르기로 날아간다
    if (name === "eye" && mode === "walk") { this.first = !this.first; this.view.zoom = 1; hud.first(this.first); if (!this.first && this.gaze.tilting) this.act("lean"); else if (this.first && !this.gaze.desk && !this.leant && !this.hinted) { this.hinted = true; hud.say("자이로를 누르면 폰을 돌리는 대로 둘러봐요", 3600); } this.blend = { from: { ...this.eye }, t: 0, time: 0.35 }; }
    if (name === "gun" && mode === "walk") this.fight.arm();
    if ((name === "fists" || name === "draw") && mode === "walk" && this.fight.armed !== (name === "draw")) this.fight.arm();
    if (name === "info" && mode === "walk") { const hit = this.aim(this.root.clientWidth / 2, this.root.clientHeight / 2); this.pick(hit?.floor ? hit : null); if (!hit?.floor) hud.say("집 창문을 가운데에 두고 누르면 그 집의 한강 조망과 햇빛을 보여줘요", 3200); }
    if (name === "keys") { this.helped = true; hud.keys(); }
    if (name === "lean") this.gaze.lean().then((on) => { hud.leaning(on); if (on) hud.say("폰을 든 채 몸을 돌려 보세요. 보는 쪽이 따라와요.", 3600); else if (!this.leant) hud.say("이 기기에서는 폰을 돌려 볼 수 없어요. 설정에서 동작 접근을 허용했는지 확인해 주세요.", 4200); this.leant = on; });
    if (name === "hit" && mode === "walk") { this.pad.pull(true); this.pad.pull(false); }
    if (name === "board" && this.inside?.now) { this.inside.out(); return; }
    if (name === "board") { this.riding = !this.riding; hud.pressed("board", this.riding); }
    if (name === "act" && mode === "walk" && this.doorAt === undefined && this.picked) { this.act("lookout"); return; }
    if (name === "act" && mode === "walk" && this.doorAt !== undefined) { // 엘리베이터를 탄다
      const block = this.doorAt;
      hud.fade(true);
      setTimeout(() => { if (!this.scene) return; this.goHome(block, { ride: true }); hud.fade(false); }, 340);
    }
    if (name === "drone") {
      if (mode === "drone") {
        this.stream?.cancelRush();
        if (this.strayed()) { // 멀리 날아왔으면 돌아가지 않고 여기에 내린다
          const { x, y } = this.orbit;
          this.land0 = this.stream.known(x, y) ? [x, y] : this.stream.shore(x, y);
          this.alight();
          return;
        }
        if (this.stream && !this.stream.under(me.x, me.y) && this.stream.known(me.x, me.y)) {
          hud.say("서 있던 자리로 돌아가는 중", 3000);
          this.stream.rush(me.x, me.y).then(() => { if (this.scene && this.mode === "drone") this.enter("walk", 1.4); });
          return;
        }
        this.enter("walk", 1.4);
        return;
      }
      const from = mode === "home" ? this.blocks[home.block].at : [me.x, me.y];
      Object.assign(this.orbit, { ...(this.stream ? { x: from[0], y: from[1] } : { x: from[0] * 0.5, y: from[1] * 0.5 + 15 }), heading: mode === "home" ? home.heading + Math.PI : this.view.heading, pitch: -0.62, far: this.wide ? 470 : 600, vx: 0, vy: 0, base: undefined });
      if (mode === "home") this.stand(this.blocks[home.block].door.x, this.blocks[home.block].door.y, this.blocks[home.block].out);
      this.spun = false;
      this.enter("drone", 1.6);
    }
    if (name === "show") { this.pick(null); this.setShow(+value); }
    if (name === "area") { this.area = this.area === "84" ? "59" : "84"; this.setShow(3); }
    if (name === "drop") this.pick(null);
    if (name === "lookout" && this.picked) this.goHome(this.picked.wall.block, { floor: this.picked.floor, spot: { wall: this.picked.wall, bay: this.picked.bay } });
    if (name === "land" && this.land0) this.alight();
    if (name === "leave" && mode === "home") this.leaveHome();
    if (name === "higher" && home) this.lift(1);
    if (name === "lower" && home) this.lift(-1);
    if (name === "floor" && home) { home.floor = value; this.homeCard(true); }
    if (name === "spot" && home) {
      home.spot = +value;
      const s = home.spots[home.spot];
      home.floor = Math.min(home.floor, storeysAt(s));
      home.heading = this.facing(s, home.floor);
      this.blend = { from: { ...this.eye }, t: 0, time: 0.9 };
      this.setRoom();
      this.homeCard();
    }
    if (name === "time") this.openTime();
    if (name === "multi") this.multi?.open();
    if (name === "credits") hud.sheet(creditsHtml(), "credits");
    if (name === "day") { this.day = value; if (value === "now") { const seoul = new Date(Date.now() + 9 * 36e5); this.minute = seoul.getUTCHours() * 60 + seoul.getUTCMinutes(); } this.setTime(); this.openTime(); }
    if (name === "noon" || name === "dusk" || name === "night") { this.playing = false; this.minute = name === "noon" ? 750 : this.sky.when(this.date, name === "dusk" ? 4 : -9); this.setTime(); this.openTime(); }
    if (name === "rain" || name === "dry") { this.rain = name === "rain"; this.showClock(); this.openTime(); }
    if (name === "hour") { this.playing = false; this.minute = value; this.setTime(); this.tellTime(); }
    if (name === "play") { this.playing = !this.playing; if (this.playing && (this.minute > 1260 || this.minute < 300)) this.minute = 330; this.openTime(); }
    if (name === "places") this.openPlaces();
    if (name === "towns") hud.sheet(townsHtml(this.tiles.towns(), this.tiles.list[this.tile]?.dong.split(" ")[0] || "서초구"), "towns");
    if (name.startsWith("gu:")) hud.sheet(townsHtml(this.tiles.towns(), name.slice(3)), "towns");
    if (/^(-?\d+_-?\d+|core:\d+|site:.+)$/.test(name) && !this.passing) { // 다른 동네를 골랐다. 하늘에서 내려다보며 시작한다
      hud.sheet(null);
      if (name === this.tile && !this.stream) this.travel({ at: this.data.start.slice(0, 2), face: this.data.start[2] * RAD });
      else if (this.stream && this.tiles.start(this.stream.pieces, name)) this.leap(name);
      else { this.passing = name; hud.say("그 동네를 불러오고 있어요", 6000); this.pass(name, () => ({})); }
    }
    if (name === "place") { this.placed = value; this.openPlaces(true); }
    if (name === "guide") { const p = this.placeOf(this.placed); hud.sheet(null); if (p) { if (mode !== "walk") this.enter("walk", 1.2); this.guide(p); } }
    if (name === "jumpto") { const p = this.placeOf(this.placed); if (p) this.travel(p); }
    if (name === "auto" && wheel.car) hud.say("운전하는 동안에는 노란 길을 따라 직접 몰아 주세요");
    else if (name === "auto" && this.route) { this.auto = !this.auto; this.stuck = 0; }
    if (name === "unroute") this.guide(null);
    if (name === "shut") { hud.sheet(null); if (mode !== "walk") this.playing = false; }
  }

  play(dt) { // 하루를 40초쯤에 보여 준다
    this.minute += dt * 27;
    if (this.minute >= 1420) { this.minute = 1420; this.playing = false; if (this.hud.sheetName === "time") this.openTime(); }
    const shade = Math.abs(this.minute - (this.shaded || 0)) > 9;
    if (shade) this.shaded = this.minute;
    this.setTime(shade);
    this.tellTime();
  }

  placeOf(id) { return this.places.flatMap((g) => g.list).find((p) => p.id === id); }

  openPlaces(keep = false) {
    if (this.stream && !keep) { this.places = this.placeList(); [this.atlas, this.atlasBox] = this.stream.atlas(); }
    const { hud, places } = this, all = places.flatMap((g) => g.list), from = keep && hud.$(".tour-scroll")?.scrollTop;
    if (!keep) { this.placed = null; const far = this.paths.reach([this.me.x, this.me.y], all.map((p) => p.at), this.me.h); all.forEach((p, i) => { p.long = far[i]; }); }
    const box = hud.sheet(placesHtml(places, this.placed, Object.keys(this.tiles.list).length > 0), "places");
    if (from) box.querySelector(".tour-scroll").scrollTop = from;
    this.drawPlan(box.querySelector(".tour-plan"), all);
  }

  // 이동 창 위의 지도. 핀을 누르면 고른다
  drawPlan(canvas, all) {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(3, devicePixelRatio), c = canvas.getContext("2d"), [x0, y0, span] = this.atlasBox;
    const goal = all.find((p) => p.id === this.placed), drawn = ([x, y]) => x > x0 && x < x0 + span && y > y0 && y < y0 + span; // 지도를 아직 그리지 않은 곳에는 점도 찍지 않는다. 목록에는 있다
    all = all.filter((p) => p === goal || drawn(p.at));
    const pts = [...all.map((p) => p.at), [this.me.x, this.me.y]], box = [Math.min(...pts.map((p) => p[0])) - 60, Math.min(...pts.map((p) => p[1])) - 60, Math.max(...pts.map((p) => p[0])) + 60, Math.max(...pts.map((p) => p[1])) + 60];
    const k = Math.min(w / (box[2] - box[0]), h / (box[3] - box[1])), mx = (box[0] + box[2]) / 2, my = (box[1] + box[3]) / 2, at = ([x, y]) => [w / 2 + (x - mx) * k, h / 2 - (y - my) * k];
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    c.scale(dpr, dpr);
    c.fillStyle = "#39404A";
    c.fillRect(0, 0, w, h);
    c.imageSmoothingQuality = "high";
    c.drawImage(this.atlas, ...at([x0, y0 + span]), span * k, span * k);
    c.font = '700 11.5px Pretendard, "Apple SD Gothic Neo", sans-serif';
    c.textBaseline = "middle";
    for (const p of all) {
      if (p.block !== undefined || p === goal) continue;
      const [x, y] = at(p.at);
      c.beginPath();
      c.arc(x, y, 4, 0, 7);
      c.fillStyle = p.id.startsWith("garden") ? "#9CC08A" : "#FFFFFF";
      c.fill();
    }
    if (goal) {
      const found = this.paths.find([this.me.x, this.me.y], goal.at, this.me.h);
      if (found) { c.beginPath(); found.pts.forEach((p, i) => c[i ? "lineTo" : "moveTo"](...at(p))); c.lineWidth = 3.2; c.lineJoin = "round"; c.strokeStyle = "#FFC247"; c.stroke(); }
      const [x, y] = at(goal.at), text = goal.short ? `${goal.short}동` : goal.name, wide = c.measureText(text).width + 14, left = hold(x - wide / 2, 4, w - wide - 4), top = y - 30 < 4 ? y + 10 : y - 30;
      c.fillStyle = "#FFC247";
      c.beginPath();
      c.arc(x, y, 5.5, 0, 7);
      c.roundRect(left, top, wide, 21, 7);
      c.fill();
      c.fillStyle = "#201703";
      c.fillText(text, left + 7, top + 11);
    }
    const [x, y] = at([this.me.x, this.me.y]); // 나
    c.save();
    c.translate(x, y);
    c.rotate(this.me.face);
    c.beginPath();
    c.moveTo(0, -9);
    c.lineTo(6.5, 7);
    c.lineTo(0, 3.4);
    c.lineTo(-6.5, 7);
    c.closePath();
    c.lineWidth = 2.5;
    c.strokeStyle = "#10141A";
    c.stroke();
    c.fillStyle = "#FFFFFF";
    c.fill();
    c.restore();
    canvas.onclick = (e) => {
      if (!all.length) return;
      const r = canvas.getBoundingClientRect(), [best, d] = all.map((p) => { const [a, b] = at(p.at); return [p, Math.hypot(a - (e.clientX - r.left), b - (e.clientY - r.top))]; }).sort((a, b) => a[1] - b[1])[0];
      if (d < 34) this.act("place", best.id);
    };
  }

  // ── 화면 위의 글 ──────────────────────────────────────────

  tell() {
    const at = this.time, { me, hud, mode } = this;
    if (mode === "walk") {
      this.follow();
      let door;
      if (!this.inside?.now) this.marks.doors.forEach((d, i) => { if (Math.hypot(d.x - me.x, d.y - me.y) < 2.6) door = i; });
      this.doorAt = door;
      if (at - (this.named || -1) > 0.35) { this.named = at; if (this.stream?.cores.size > 1) this.closest(); hud.where(this.inside?.where() || (door === undefined ? this.nameAt(me.x, me.y, this.place) : { spot: `${this.blocks[door].name} 현관`, area: this.core?.model.name || this.data.name })); }
      const { wheel, multi } = this, peerRide = door === undefined && !wheel.car ? multi?.offer() : null;
      const ride = peerRide || (this.inside?.now ? (wheel.near = null) : door === undefined || wheel.car ? wheel.offer() : (wheel.near = null));
      if (peerRide) hud.act(peerRide, multi.icon);
      else if (ride || door === undefined || wheel.car) hud.act(ride, wheel.icon);
      else hud.act(`${this.blocks[door].name} 창밖 바로 보기`);
      hud.route(this.route ? { name: this.route.place.name, left: this.route.left ?? this.route.long, auto: this.auto } : null);
    }
    if (mode === "drone" && !(at - this.named < 0.35)) { // 날고 있는 동네의 이름
      this.named = at;
      const id = this.stream?.tileAt(this.orbit.x, this.orbit.y), here = id === HOME ? { name: "반포동", dong: "서초구 반포동" } : this.tiles.list[id];
      hud.where(here ? { spot: here.name, area: here.dong.split(" ")[0] } : { spot: "서울 밖", area: "" });
      hud.landing(this.strayed());
    }
    if (mode !== "drone" && mode !== "fly" && at - (this.radared || -1) > 0.045) {
      this.radared = at;
      if (mode === "walk") hud.speed(this.riding || this.wheel.driving || this.multi?.riding ? Math.round(me.speed * 3.6) : null);
      const from = mode === "home" ? { x: this.eye.x, y: this.eye.y, face: this.eye.heading } : me, last = this.route?.pts[this.route.pts.length - 1];
      this.reach = drift(this.reach || 90, mode === "home" ? 210 : 95 + hold(me.speed - 5, 0, 70) * 2.7, 3, 0.05);
      hud.radar({ plan: this.plan, box: this.planBox, me: from, heading: mode === "home" ? this.eye.heading : this.view.heading, route: mode === "walk" && this.route?.pts.slice(this.route.at), goal: mode === "walk" && last, blocks: this.radarBlocks, range: this.reach, peers: this.multi?.radar() });
    }
    this.tag();
  }

  // 이름표를 붙일 곳을 고르고 화면 위 자리를 셈한다
  tag() {
    const { mode, eye, camera } = this, { clientWidth: w, clientHeight: h } = this.root, spot = new Vector3(), out = [];
    if (mode === "fly" || this.blend) { this.hud.tags([]); return; }
    this.look();
    const put = (key, x, y, high, text, note, look, rank = 0, chat = "") => {
      spot.set(x, high, -y).project(camera);
      if (spot.z > 1 || Math.abs(spot.x) > 1.05 || Math.abs(spot.y) > 1.02) return;
      out.push({ key, left: ((spot.x + 1) / 2) * w, top: ((1 - spot.y) / 2) * h, text, note, look, rank, chat });
    };
    if (mode === "walk") {
      const { me, route } = this;
      this.blocks.forEach((b, i) => { const far = Math.hypot(b.door.x - eye.x, b.door.y - eye.y); if (far < 75 && this.footing.clear(eye.x, eye.y, eye.h, b.door.x, b.door.y, 2.3) === 1) put(`d${i}`, b.door.x, b.door.y, this.ground.at(b.door.x, b.door.y) + 2.35, b.name, "", "", far); });
      this.folk.list.forEach((p, i) => { if (p.words && Math.hypot(p.x - eye.x, p.y - eye.y) < 38 && this.footing.clear(eye.x, eye.y, eye.h, p.x, p.y, p.h + 1.5) === 1) put(`f${i}`, p.x, p.y, p.h + 2.02 - 1.2 * Math.max(p.cower || 0, (p.fall || 0) * (1 - (p.rise || 0))), p.words, "", "shout", -0.5); });
      if (route) { const [x, y, high] = route.pts[route.pts.length - 1]; if (Math.hypot(x - me.x, y - me.y) > 6) put("goal", x, y, high + 5, route.place.name, metres(route.left ?? route.long), "goal", -1); }
    } else {
      if (!this.seen || (mode === "drone" && this.time - this.looked > 0.5)) { this.looked = this.time; this.seen = this.sights.map((s, i) => [s, i]).filter(([[, x, y, high]]) => this.sees(eye, x, y, high)); }
      for (const [[name, x, y, high], i] of this.seen) put(`s${i}`, x, y, high, name, "", "sight", 5 + Math.hypot(x - eye.x, y - eye.y) / 1000);
      if (mode === "drone") for (const b of this.blocks) put(`b${b.i}`, ...b.at, b.top + 6, b.name, this.blockNote(b.i), "", Math.hypot(b.at[0] - eye.x, b.at[1] - eye.y) / 1e4);
    }
    this.multi?.tags(put, eye, mode);
    // 겹치는 이름표는 앞의 것만 남기고, 화면 끝에서는 안으로 들인다
    const kept = [], floor = mode === "walk" ? 0 : this.aside[1] * 2 + (mode === "drone" ? 20 : 0);
    for (const t of out.sort((a, b) => a.rank - b.rank)) {
      const wide = Math.max(t.text.length * 12.5, (t.note?.length || 0) * 9) + 20, tall = t.note ? 40 : 26;
      if (t.look !== "sight") t.left = hold(t.left, wide / 2 + 4, w - wide / 2 - 4);
      if (t.top < 40 || t.top > h - floor || (t.left + wide / 2 > w - 80 && t.top < (this.wide ? 90 : 280)) || (mode === "drone" && t.left - wide / 2 < 170 && t.top < 84) || kept.some((o) => Math.abs(o.left - t.left) < (o.wide + wide) / 2 && Math.abs(o.top - t.top) < (o.tall + tall) / 2)) continue;
      kept.push({ ...t, wide, tall });
    }
    this.hud.tags(kept);
  }

  blockNote(i) { // 드론의 색칠에 맞춘 동마다의 한 줄
    const { show, towers } = this;
    if (!show) return "";
    if (show === 3) { const d = this.lastDeal?.get(i); return d ? `${won(d.price)} · ${d.floor}층` : ""; }
    this.best ||= {};
    const key = `${show}.${i}`;
    if (!(key in this.best)) {
      const list = show === 1 ? towers.values.river : towers.values.sun;
      let most = 0;
      for (const w of towers.walls) if (w.block === i) for (let k = 0; k < w.bays * w.levels; k++) if (list[w.cell + k] !== 255) most = Math.max(most, list[w.cell + k]);
      this.best[key] = most;
    }
    const v = this.best[key];
    return show === 1 ? (v ? `최대 ${v}°` : "안 보임") : `최대 ${+((v * this.data.step) / 60).toFixed(1)}시간`;
  }

  // 눈에서 그곳까지 건물이나 산에 가리지 않는지
  sees(eye, x, y, high) {
    if (!this.edges) {
      const out = [];
      for (const { ring, base, height } of this.shape.around) ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; out.push(...a, ...b, base + height); });
      for (const { wings } of this.shape.blocks) for (const { ring, top } of wings) ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; out.push(...a, ...b, top); });
      this.edges = new Float32Array(out);
    }
    const e = this.edges, dx = x - eye.x, dy = y - eye.y, dh = high - eye.h, long = Math.hypot(dx, dy), first = Math.min(0.5, 3 / long), last = 1 - Math.min(0.5, 60 / long);
    for (let i = 0; i < e.length; i += 5) {
      const ex = e[i + 2] - e[i], ey = e[i + 3] - e[i + 1], cross = dx * ey - dy * ex;
      if (cross > -1e-9 && cross < 1e-9) continue;
      const ax = e[i] - eye.x, ay = e[i + 1] - eye.y, t = (ax * ey - ay * ex) / cross;
      if (t < first || t > last || eye.h + dh * t > e[i + 4]) continue;
      const u = (ax * dy - ay * dx) / cross;
      if (u >= 0 && u <= 1) return false;
    }
    for (let k = 1; k < 30; k++) { const t = k / 30; if (long * t > 600 && t < last && this.ground.at(eye.x + dx * t, eye.y + dy * t) > eye.h + dh * t + 2) return false; }
    return true;
  }

  dispose() {
    cancelAnimationFrame(this.loop);
    this.stop.abort();
    this.inside?.dispose();
    this.shops?.dispose();
    this.pad?.dispose();
    this.gaze?.dispose();
    this.multi?.dispose();
    this.fight?.dispose();
    this.hud.dispose();
    const used = new Set();
    this.scene?.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material, o.customDepthMaterial]) if (m) { used.add(m); if (m.map) used.add(m.map); }
      for (const t of o.userData.textures || []) used.add(t);
      o.dispose?.();
    });
    if (this.towers) for (const t of [this.towers.marks, this.towers.uniforms.uCells.value]) if (t) used.add(t);
    if (this.hero) used.add(this.hero.bones).add(this.hero.skin).add(this.hero.fine);
    if (this.garage) this.garage.gone = true; // 받던 차는 펴지 않는다
    if (this.garage?.textures) for (const t of this.garage.textures) used.add(t);
    for (const t of this.people?.textures() || []) used.add(t);
    for (const u of used) u.dispose();
    this.stream?.dispose();
    this.trees?.dispose();
    this.sky?.dispose();
    this.matter?.dispose();
    this.dot?.dispose();
    this.blank?.dispose();
    forget();
    this.renderer?.dispose();
    if (this.renderer && !this.broken()) { this.torn = true; this.renderer.forceContextLoss(); } // 불러오는 중에 닫으면 여기를 두 번 지난다
    this.scene = null;
  }
}

const won = (price) => `${(price / 10000).toFixed(price % 10000 ? 1 : 0)}억`;
