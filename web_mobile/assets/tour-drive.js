// 3D 임장의 신호와 차. 차는 차로를 따라 달리며 신호와 앞차와 사람 앞에서 서고, 교차로에서 비켜 주며 꺾는다.
// 차는 단단하다: 옆구리에 닿으면 미끄러지고, 보닛과 지붕에 올라설 수 있고, 천천히 오는 차에는 밀린다.
// 세워 둔 차(tour-park.js)는 가까운 것만 같은 몸으로 그린다. 건드리거나 올라타면 그때부터 달리는 차의 하나가 된다.
// 걷는 사람은 무적이다. 세게 부딪히면 사람은 그대로 서 있고 차가 우그러져 멎었다가, 비상등을 켠 채 절뚝이며 떠난다.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, InstancedBufferAttribute, ShaderMaterial } from "./vendor/three.js?v=188c";
import { AIR, air } from "./tour-air.js?v=20261227bangbae3";
import { flatShadow } from "./tour-body.js?v=20261227bangbae3";
import { brandDoor, brandGeometry, brandMaterial, brandShade, openBrand } from "./tour-brand.js?v=20261227bangbae3";
import { BRANDS, FIRST } from "./tour-brands.js?v=20261227bangbae3";
import { CARS, carGeometry, carMaterial, DOORS, doorGeometry } from "./tour-car.js?v=20261227bangbae3";
import { bend, weave } from "./tour-lane.js?v=20261227bangbae3";
import { dice, Herd } from "./tour-mold.js?v=20261227bangbae3";
import { tier } from "./tour-tier.js?v=20261227bangbae3";
import { brush, BODY, HOOD, TALL } from "./tour-walk.js?v=20261227bangbae3";

const hold = (v, a, b) => Math.min(b, Math.max(a, v));
const swing = (t, stiff, quick) => Math.exp(-stiff * t) * Math.sin(quick * t); // 한 번 흔들리고 잦아드는 움직임

// ── 신호 ────────────────────────────────────────────────────

const CYCLE = 92, PLAN = [[0, 46, 49], [51, 87, 90]]; // 묶음마다 푸른불이 켜지는 때, 노란불, 빨간불(초). 0은 큰길, 1은 옆길

export class Signals {
  constructor() { this.time = 8; }

  move(dt) { this.time += dt; }

  clock(light) { return (this.time + light * 27) % CYCLE; }

  car(light, group) { // 0 빨간불, 1 노란불, 2 푸른불
    const t = this.clock(light), [on, amber, off] = PLAN[group];
    return t >= on && t < amber ? 2 : t >= amber && t < off ? 1 : 0;
  }

  walk(light, group) { // 그 묶음의 차와 나란히 건너는 사람에게 남은 시간(초). 0이면 빨간불
    const t = this.clock(light), [on, amber] = PLAN[group];
    return t > on + 1.5 && t < amber - 2 ? amber - 2 - t : 0;
  }

  lens({ light, group, color, walk }) { // 그 렌즈가 켜져 있는지(0이나 1). 남은 시간을 알리는 렌즈는 그 초
    if (walk) { const left = this.walk(light, group); return color === "count" ? Math.ceil(left) : color === "red" ? +!left : +(left > 9 || (left > 0 && this.time % 1 < 0.55)); }
    const now = this.car(light, group);
    return +(color === "red" ? now === 0 : color === "yellow" ? now === 1 : color === "green" ? now === 2 : now === 2 && group === 1); // 옆길은 곧장과 왼쪽 화살표가 함께 켜진다
  }
}

// ── 차의 몸 ─────────────────────────────────────────────────

// 옆에서 본 윤곽: [앞뒤 자리(앞이 +), 높이]. 올라설 수 있는 높이와 막는 높이가 된다
const TOPS = [
  [[2.52, 0.68], [2.0, 0.87], [1.12, 0.98], [0.45, 1.32], [0, 1.45], [-0.9, 1.4], [-1.57, 1.14], [-2.3, 1.07], [-2.52, 0.99]],
  [[2.41, 0.92], [1.9, 1.07], [1.07, 1.16], [0.43, 1.55], [0, 1.64], [-1.9, 1.61], [-2.14, 1.31], [-2.41, 1.1]],
  [[2.58, 0.91], [2.0, 1.05], [1.37, 1.17], [0.69, 1.6], [0.2, 1.71], [-2.06, 1.7], [-2.29, 1.38], [-2.58, 1.1]],
  [[1.8, 0.77], [1.3, 1.0], [0.8, 1.49], [0.5, 1.64], [-1.44, 1.66], [-1.6, 1.31], [-1.8, 0.92]],
  [[2.46, 0.63], [1.96, 0.82], [1.09, 0.94], [0.44, 1.29], [0, 1.42], [-0.87, 1.37], [-1.53, 1.17], [-1.96, 1.01], [-2.46, 0.94]],
  [[2.6, 1.28], [2.31, 1.92], [1.6, 1.96], [1.4, 2.47], [0.7, 2.6], [-2.6, 2.6]],
  [[5.48, 2.8], [4.9, 3.09], [2.9, 3.3], [-3.3, 3.3], [-3.9, 3.09], [-5.48, 3.09]],
  [[0.97, 0.76], [0.6, 1.0], [0.3, 1.1], [0.17, 1.57], [-0.1, 1.6], [-0.4, 1.2], [-0.97, 1.2]],
  [[2.39, 0.5], [1.95, 0.65], [1.38, 0.76], [0.8, 0.82], [0, 1.12], [-0.5, 1.15], [-1.45, 1.0], [-2.39, 0.96]],
  [[2.45, 0.48], [1.95, 0.66], [1.32, 0.76], [0.76, 0.84], [0, 1.14], [-0.62, 1.15], [-1.62, 1.02], [-2.45, 0.94]],
  [[2.25, 0.56], [1.82, 0.74], [1.22, 0.85], [0.72, 0.92], [0.05, 1.26], [-0.62, 1.24], [-1.42, 1.02], [-2.25, 0.86]],
  [[2.37, 0.54], [1.9, 0.75], [1.4, 0.83], [0.76, 0.87], [-0.08, 1.24], [-0.45, 1.28], [-0.85, 1.25], [-1.66, 1.0], [-2.37, 0.94]],
  ...BRANDS.map((b) => b.tops),
];
export const SHAPE = CARS.map(({ size: [long, wide, tall], wheels }, kind) => {
  const front = Math.max(...wheels.map((w) => w[1])), rear = Math.min(...wheels.map((w) => w[1]));
  return { long, wide, tall, front, rear, base: front - rear, nose: long / 2 - front, tail: long / 2 + front, tops: TOPS[kind] }; // nose: 앞바퀴에서 앞 끝까지, tail: 앞바퀴에서 뒤 끝까지
});

export function topAt(kind, along) { // 차 몸의 along(m) 자리의 높이
  const line = SHAPE[kind].tops;
  if (along >= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) if (along >= line[i][0]) { const [a, p] = line[i - 1], [b, q] = line[i]; return p + ((q - p) * (a - along)) / (a - b); }
  return line[line.length - 1][1];
}

// 차종마다 가장 깊이 우그러지는 길이(m), 엔진이 있어 연기가 나는 자리 [앞뒤, 높이]
const SOFT = [0.62, 0.6, 0.6, 0.48, 0.62, 0.42, 0.4, 0.14, 0.5, 0.46, 0.48, 0.6], ENGINE = [[1.75, 0.95], [1.7, 1.08], [1.95, 1.1], [1.35, 1.0], [1.7, 0.9], [2.3, 1.2], [-5.3, 1.3], [-0.3, 0.5], [-1.1, 1.0], [-1.15, 0.96], [-1.55, 0.95], [1.5, 0.88]];
for (const { like, size, soft = SOFT[like], engine = like === 11 ? [-1.3, 0.95] : [size[0] * 0.34, size[2] * 0.62] } of BRANDS) { SOFT.push(soft); ENGINE.push(engine); }
const CRUSH = 9; // 우그러져 들어가는 빠르기(m/s)

// 마지막에 놓은 항목을 앞으로 dive, 왼쪽을 들어 roll(라디안)만큼 기울인다
function tipHerd(herd, dive, roll) {
  const m = herd.mesh.instanceMatrix.array, o = (herd.mesh.count - 1) * 16, turn = (a, b, by) => {
    if (!by) return;
    const c = Math.cos(by), s = Math.sin(by);
    for (let k = 0; k < 3; k++) { const p = m[o + a + k], q = m[o + b + k]; m[o + a + k] = p * c + q * s; m[o + b + k] = q * c - p * s; }
  };
  turn(4, 8, dive);
  turn(0, 4, roll);
}

// 차 떼. 자리와 함께 우그러진 곳 셋(tour-car.js의 aDentA~C: 왼쪽, 앞, 높이, 깊이)을 넘긴다
class Fleet extends Herd {
  constructor(geometry, material, most) {
    super(geometry, material, most);
    this.dents = ["aDentA", "aDentB", "aDentC"].map((name) => { const a = new InstancedBufferAttribute(new Float32Array(most * 4), 4); a.setUsage(DynamicDrawUsage); geometry.setAttribute(name, a); return a; });
    this.marred = false; // 그래픽 카드에 0이 아닌 값이 남아 있는지
  }

  clear() {
    super.clear();
    this.worn = false;
  }

  // 마지막에 놓은 차를 우그러뜨린다
  mar(list) {
    if (!this.worn) { this.worn = true; for (const a of this.dents) a.array.fill(0); }
    list.forEach(({ side, along, high, deep }, i) => this.dents[i].array.set([side, along, high, deep], (this.mesh.count - 1) * 4));
  }

  // 마지막에 놓은 차를 앞으로 dive, 왼쪽을 들어 roll(라디안)만큼 기울인다
  tip(dive, roll) { tipHerd(this, dive, roll); }

  // 차 떼 cars에 방금 놓은 차의 문짝을 경첩 [왼쪽, 앞]에서 by(라디안)만큼 돌려 단다
  // up이면 앞쪽을 축으로 위로 들어 올린다
  hang(cars, [side, along], by, up = false) {
    const i = this.mesh.count, from = (cars.mesh.count - 1) * 16, car = cars.mesh.instanceMatrix.array, m = this.mesh.instanceMatrix.array, o = i * 16, cos = Math.cos(by), sin = Math.sin(by);
    if (i >= this.most) return;
    if (up) for (let k = 0; k < 3; k++) {
      const y = car[from + 4 + k], z = car[from + 8 + k], c = Math.cos(by), s = Math.abs(sin), ay = y * c + z * s, az = z * c - y * s, high = 0.62;
      m[o + k] = car[from + k]; m[o + 4 + k] = ay; m[o + 8 + k] = az; m[o + 12 + k] = car[from + 12 + k] + car[from + k] * side * 0.09 + (y - ay) * high + (z - az) * along;
    } else for (let k = 0; k < 3; k++) {
      const x = car[from + k], z = car[from + 8 + k], ax = x * cos - z * sin, az = x * sin + z * cos;
      m[o + k] = ax; m[o + 4 + k] = car[from + 4 + k]; m[o + 8 + k] = az; m[o + 12 + k] = car[from + 12 + k] + (x - ax) * side + (z - az) * along;
    }
    m[o + 3] = m[o + 7] = m[o + 11] = 0; m[o + 15] = 1;
    const luck = (cars.mesh.count - 1) * 4;
    for (let k = 0; k < 4; k++) this.luck.array[i * 4 + k] = cars.luck.array[luck + k];
    this.luck.array[i * 4 + 3] = Math.floor(this.luck.array[i * 4 + 3] + 0.5) % 8; // 문이 열렸다는 표시는 차의 몸에만 남긴다
    this.mesh.count++;
  }

  done() {
    super.done();
    if (!this.worn && this.marred) for (const a of this.dents) a.array.fill(0);
    if (this.worn || this.marred) for (const a of this.dents) a.needsUpdate = true;
    this.marred = this.worn;
  }
}

// ── 달리기 ──────────────────────────────────────────────────

const KEEP = 2.1, LAG = 1.1, GAIN = 1.9, EASE = 2.7; // 서 있는 앞차와의 거리(m), 두는 시간(초), 가속과 감속(m/s²)
const SPACE = (lane) => (lane.bus ? 340 : lane.speed > 18 ? 104 : lane.speed > 9 ? 88 : lane.speed > 7 ? 140 : 176) * (lane.dead ? 6 : 1); // 차로마다 차 한 대가 차지하는 길이(m)

// 앞으로 gap(m)에 v의 속도로 가는 것이 있을 때 낼 가속도(IDM)
const follow = (go, want, gap, v, keep = KEEP) => GAIN * (1 - Math.min(4, (go / Math.max(want, 0.1)) ** 4) - ((keep + Math.max(0, go * LAG + (go * (go - v)) / (2 * Math.sqrt(GAIN * EASE)))) / Math.max(gap, 0.05)) ** 2);

// 차의 그림. 셰이더가 커서 굳히는 데 오래 걸리므로 달리는 차(Cars)보다 훨씬 먼저 만들어 둔다
const MIX = 0.66; // 달리는 차 가운데 브랜드 차가 차지할 가장 큰 몫
export class Garage {
  constructor(count, exotics = null, rest = 0) { // rest: 세워 둔 차의 수
    const flat = flatShadow("car-shadow", {}, "", "", true);
    Object.assign(this, { count, rest, share: 1, gone: false, busy: false });
    this.textures = [];
    const own = CARS.slice(0, FIRST);
    this.herds = own.map((_, kind) => {
      const bodies = [0, 1, 2].map((level) => carGeometry(kind, level, exotics)), paint = carMaterial(kind, bodies, exotics);
      if (paint.userData.textures) this.textures.push(...paint.userData.textures);
      (this.doors ||= [])[kind] = DOORS[kind]?.leaf ? [1, -1].map((side) => new Fleet(doorGeometry(kind, bodies[0], side), paint, 3)) : []; // 뺏어 탈 때 열리는 앞문의 문짝: 왼쪽, 오른쪽
      return [9, 34, count + rest].map((most, level) => new Fleet(bodies[level], paint, most));
    });
    this.shades = own.map((_, kind) => { const herd = new Herd(carGeometry(kind, 2, exotics), flat, 60); herd.mesh.renderOrder = 8; return herd; });
    this.under = new Herd(plate(0.03), gloom(), count + rest);
    this.under.mesh.renderOrder = 7;
    this.beams = new Herd(plate(0.05), beam(), 90);
    this.beams.mesh.renderOrder = 9;
    for (const herd of [this.under, this.beams]) herd.mesh.receiveShadow = false;
    this.all = [...this.herds.flat(), ...this.doors.flat(), ...this.shades, this.under, this.beams];
    this.yard = new Group(); // 브랜드 차의 몸. 받는 대로 여기에 들어온다
    this.group = [...this.all.map((h) => h.mesh), this.yard];
    this.flat = flat;
    this.cast = []; // 그릴 준비가 된 브랜드 차(tour-brands.js의 줄)
    this.crowd = 0; // 그 차들의 몫을 더한 것
    this.asked = new Set(); // 받고 있거나 받은 차종
    this.made = []; // 받아서 아직 펴지 않은 것
    // 셰이더를 막 뒤에서 미리 굳힌다: 브랜드 차는 모두 한 셰이더를 쓰므로 점만 한 조각 하나를 그려 두면 된다
    const dot = brandGeometry({ pos: new Int16Array(12), norm: new Int8Array(12), part: new Uint8Array(12), tone: new Uint8Array(12), idx: new Uint16Array([0, 1, 2]) });
    this.dot = new Fleet(dot, brandMaterial(FIRST, BRANDS[0].eye), 1);
    this.all.push(this.dot);
    this.yard.add(this.dot.mesh);
    this.queue = BRANDS.map((b) => [Math.random() ** (1 / b.often), b.kind]).sort((a, b) => b[0] - a[0]).map(([, kind]) => kind); // 흔한 차일수록 먼저, 그러나 올 때마다 다른 차례로
    this.next();
  }

  // 다음 차를 받는다. 한 번에 하나씩, 기기가 견디는 수(tier.brands)까지
  next() {
    if (this.gone || this.busy || this.cast.length + this.made.length + (this.open ? 1 : 0) >= tier.brands) return;
    const kind = this.queue.find((k) => !this.asked.has(k));
    if (kind !== undefined) this.ask(kind).then(() => this.next());
  }

  // 브랜드 차 하나를 받는다. 친구가 모는 차처럼 당장 보여야 하는 것은 차례를 기다리지 않는다
  async ask(kind) {
    if (this.asked.has(kind)) return;
    this.asked.add(kind);
    this.busy = true;
    try { this.made.push([kind, await openBrand(BRANDS[kind - FIRST].file)]); } catch { setTimeout(() => this.asked.delete(kind), 20000); }
    this.busy = false;
  }

  // 받아 둔 차를 한 장에 한 조각씩 편다(몸 세 단계, 문 둘, 그림자). 다 편 차의 줄을 돌려준다
  unfold() {
    if (this.gone) return null;
    if (!this.open) {
      const got = this.made.shift();
      if (!got) return null;
      const [kind, lods] = got, paint = brandMaterial(kind, BRANDS[kind - FIRST].eye);
      this.open = { kind, bits: [], work: [...[6, 24, 60].map((most, level) => () => new Fleet(brandGeometry(lods[level]), paint, most)), ...[1, -1].map((side) => () => new Fleet(brandDoor(kind, lods[0], side), paint, 2)), () => new Herd(brandShade(lods[2]), this.flat, 24)] };
    }
    const { kind, bits, work } = this.open, brand = BRANDS[kind - FIRST], h = work.shift()();
    h.mesh.geometry.computeBoundingSphere(); // 원본을 버리기 전에 재어 둔다
    for (const a of [...Object.values(h.mesh.geometry.attributes), h.mesh.geometry.index]) if (a.usage !== DynamicDrawUsage) a.onUpload(function () { this.array = null; }); // 그래픽 카드로 넘긴 원본은 버린다
    h.mesh.visible = false;
    bits.push(h);
    if (work.length) return null;
    this.open = null;
    bits[5].mesh.renderOrder = 8;
    this.doors[kind] = bits.slice(3, 5);
    this.shades[kind] = bits[5];
    this.herds[kind] = bits.slice(0, 3);
    this.all.push(...bits);
    this.yard.add(...bits.map((b) => b.mesh));
    this.cast.push(brand);
    this.crowd = this.cast.reduce((sum, b) => sum + b.often, 0);
    this.next();
    return brand;
  }

  // 그릴 차종. 아직 받지 못한 브랜드 차는 닮은 차로 그려 두고 받기 시작한다
  shown(kind) {
    if (this.herds[kind]) return kind;
    this.ask(kind);
    return BRANDS[kind - FIRST].like;
  }

  // 세워 둔 차 가운데 얼마를 브랜드 차로 바꾼다. 자리에 들어가는 길이여야 한다
  swap(kind, luck) {
    const list = this.cast.filter((b) => (b.like === kind || (kind >= 8 && b.like >= 8)) && b.size[0] < CARS[kind].size[0] + 0.22), roll = (luck * 7919) % 1;
    return roll < Math.min(0.7, list.length * 0.14) ? list[Math.floor(((luck * 104729) % 1) * list.length)].kind : kind;
  }
}

export class Cars {
  // paved(x, y): 그 자리가 찻길인지
  constructor(shape, signals, garage, paved, net = weave(shape.street, paved)) {
    const { lanes, links } = net, luck = this.luck = dice(41), { count } = garage;
    Object.assign(this, { lanes, links, signals, garage, paved, count, near: [], still: [], time: 0, mine: null }); // mine: 내가 모는 차, still: 둘레에 세워 둔 차
    this.yard = { loose: true, cars: [], gates: [], zebras: [], rests: [], exits: [], link: null, deck: 0, part: null, speed: 0 }; // 차로를 벗어난 차(내가 모는 차와 버려 둔 차)가 속한 빈 길. tour-wheel.js의 Wheel이 움직인다
    this.lay();
    this.fresh = (id) => ({ id, luck: luck(), pace: 0.84 + luck() * 0.26, kind: 0, lane: null, s: 0, go: 0, x: 0, y: 1e5, h: 0, ux: 0, uy: 1, seen: false, waited: 0, scare: 0, held: false, rolled: luck() * 9, steer: 0, idle: 0, brake: 0, patience: 0, pinned: 0, fixed: 0, dents: [], harm: 0, sink: 0, shove: null, rock: null, aside: 0, veer: 0, snag: 0, open: [0, 0], nose: 0, lean: 0, tilt: 0, sway: 0, axle: null });
    this.cars = Array.from({ length: count }, (_, id) => this.fresh(id));
  }

  lay() { this.cells = this.lanes.flatMap((lane) => Array.from({ length: Math.floor(lane.long / 20) }, (_, i) => { const s = i * 20 + 10, [x, y] = lane.on(s); return { lane, s, x, y, want: 20 / SPACE(lane) }; })); } // 차를 놓을 자리

  // 새로 엮은 길로 갈아탄다. 달리던 차는 같은 자리에서 그대로 이어 간다
  rewire({ lanes, links }) {
    const place = new Map(), into = (lane, s) => { // 옛 차로의 자리를 새 차로에서 찾는다
      const part = lane.from?.findLast(([, at]) => at <= s + 0.01) || lane.from?.[0], next = part && place.get(part[0]);
      return next ? [next[0], next[1] + s - part[1]] : null;
    };
    for (const lane of lanes) for (const [id, at] of lane.from || []) place.set(id, [lane, at]);
    const riders = this.cars.filter((c) => c.lane && !c.lane.loose).map((car) => {
      if (!car.lane.link) return [car, into(car.lane, car.s)];
      const [x, y] = car.lane.on(0), twin = links.find((l) => Math.hypot(l.pts[0][0] - x, l.pts[0][1] - y) < 0.3 && Math.abs(l.long - car.lane.long) < 0.3);
      if (twin) return [car, [twin, car.s]];
      const [exit] = car.lane.exits, next = into(exit.lane, exit.to);
      if (!next) return [car, null];
      [exit.lane, exit.to] = next; // 옮겨 타는 길이 바뀌었으면 옛 길을 마저 달려 새 차로로 나온다
      return [car, [car.lane, car.s]];
    });
    Object.assign(this, { lanes, links, stale: true });
    this.lay();
    for (const [car, to] of riders) {
      if (!to) { // 없어진 길: 보이는 데서 사라지지 않게 옛 길을 끝까지 달리고, 멀어지면 다른 데로 간다
        if (this.home && Math.hypot(car.x - this.home[0], car.y - this.home[1]) < 420) car.exit = null; else this.leave(car);
        continue;
      }
      const same = car.lane === to[0];
      [car.lane, car.s] = to;
      if (!same) car.lane.cars.push(car);
      this.choose(car);
    }
  }

  size({ kind }) { return CARS[kind].size; } // 길이, 폭, 높이(m)

  // 신호 없는 횡단보도 zebras(tour-folk.js의 Folk)를 길마다 적어 둔다. 사람이 있으면 그 앞에서 선다
  mind(zebras) {
    const all = [...this.lanes, ...this.links].map((lane) => { const xs = lane.pts.map((p) => p[0]), ys = lane.pts.map((p) => p[1]); return [lane, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; });
    for (const zebra of zebras) {
      if (zebra.cross.light >= 0) continue;
      const [a, b] = zebra.pts, ex = b[0] - a[0], ey = b[1] - a[1], x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
      for (const [lane, left, low, right, high] of all) if (left <= x1 && right >= x0 && low <= y1 && high >= y0) lane.pts.slice(1).forEach((q, i) => { // 멀리 있는 길은 재 보지 않는다
        const p = lane.pts[i], fx = q[0] - p[0], fy = q[1] - p[1], cross = ex * fy - ey * fx, t = ((p[0] - a[0]) * fy - (p[1] - a[1]) * fx) / cross, u = ((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / cross;
        if (Math.abs(cross) > 1e-6 && t >= 0 && t <= 1 && u >= 0 && u < 1) lane.zebras.push({ at: lane.at[i] + (lane.at[i + 1] - lane.at[i]) * u - zebra.width / 2 - 1.6, zebra });
      });
    }
  }

  coming([ax, ay], [bx, by]) { // a에서 b로 건너려는데 달려오는 차가 있는지
    const x = (ax + bx) / 2, y = (ay + by) / 2, reach = Math.hypot(bx - ax, by - ay) / 2 + 1;
    const hit = (c) => { const dx = x - c.x, dy = y - c.y, on = dx * c.ux + dy * c.uy; return !c.lane?.deck && c.go > 0.7 && on > -3 && on < 6 + c.go * 2.6 && Math.abs(dy * c.ux - dx * c.uy) < reach; };
    return this.near.some(hit) || (this.extra?.some(hit) ?? false);
  }

  // ── 자리 잡기 ─────────────────────────────────────────────

  choose(car) { // 이 길에서 어디로 옮겨 탈지. 끝에 이르러서는 갈 수 있는 곳 가운데 하나를 꼭 고른다
    const { lane } = car, late = lane.long - 60;
    car.exit = null;
    if (!lane.exits.length) return;
    if (lane.link) { car.exit = lane.exits[0]; return; }
    const ends = lane.exits.filter((e) => e.from > late && e.from > car.s + 1);
    for (const e of lane.exits) if (e.from > car.s + 18 && (e.from <= late || lane.open) && this.luck() < e.weight) { car.exit = e; return; }
    if (!lane.open && ends.length) car.exit = ends[Math.floor(this.luck() * ends.length)];
  }

  kindFor(lane) {
    if (lane.bus) return 6;
    let pick = this.luck() * Math.max(1, this.garage.crowd / MIX);
    for (const b of this.garage.cast) if ((pick -= b.often * this.garage.share) < 0) return b.kind;
    for (;;) {
      let s = this.luck();
      for (const exotic of [9, 10, 11, 8]) if ((s -= CARS[exotic].often) < 0) return exotic; // 슈퍼카(아벤타도르, 포르쉐 911, 직접 만든 쿠페와 스포츠카)는 드물게
      let r = this.luck() * 0.95, kind = 0;
      while (kind < 7 && (r -= kind === 6 ? 0 : CARS[kind].often) > 0) kind++;
      if (kind === 7 && lane.speed > 18) continue; // 이륜차는 올림픽대로에 들어가지 못한다
      return kind === 6 ? 0 : lane.rests.length && this.luck() < 0.12 ? 6 : kind;
    }
  }

  put(car, lane, s, kind = this.kindFor(lane)) {
    this.leave(car);
    const body = SHAPE[kind], [x, y, ux, uy] = lane.on(s);
    Object.assign(car, { lane, s, kind, ux, uy, fx: x, fy: y, rx: x - ux * body.base, ry: y - uy * body.base, go: Math.min(lane.limit(s), lane.speed * car.pace) * 0.9, rest: -1, dwell: 0, idle: 0, waited: 0, scare: 0, held: false, seen: false, fixed: 0, patience: 0, pinned: 0, block: null, dents: [], harm: 0, sink: 0, shove: null, rock: null, aside: 0, veer: 0, snag: 0, open: [0, 0], nose: 0, lean: 0, tilt: 0, sway: 0, axle: null, empty: false, bare: false });
    lane.cars.push(car);
    this.choose(car);
    this.settle(car);
  }

  leave(car) { if (car.lane) car.lane.cars.splice(car.lane.cars.indexOf(car), 1); car.lane = null; car.seen = false; car.y = 1e5; }

  // 차로에서 떼어 낸다. 그 뒤로는 go(앞으로), slip(왼쪽으로, m/s), spin(왼쪽으로 돌기, 라디안/s)으로 아무 데나 구른다
  loosen(car) {
    if (car.lane?.loose) return;
    car.lane?.cars.splice(car.lane.cars.indexOf(car), 1);
    this.yard.cars.push(car);
    Object.assign(car, { lane: this.yard, exit: null, block: null, held: false, waited: 0, shove: null, sink: 0, slip: 0, spin: 0, fall: 0, pinned: 0, dwell: 0, aside: 0, veer: 0, brake: 1, axle: null });
  }

  // ── 세워 둔 차 ────────────────────────────────────────────

  // lots: 가까운 조각마다 { rows, cars }. rows는 tour-park.js가 한 대에 여섯 수로 적은 자리, cars는 거기 선 차(false면 누가 몰고 갔다)
  rest(lots, x, y, height) {
    const list = [], reach = this.garage.rest > 100 ? 260 : 190;
    for (const lot of lots) for (let i = 0, o = 0; o < lot.rows.length; i++, o += 6) { const far = Math.hypot(lot.rows[o] - x, lot.rows[o + 1] - y); if (far < reach && lot.cars[i] !== false) list.push([far, lot, i]); }
    if (list.length > this.garage.rest) { list.sort((a, b) => a[0] - b[0]); list.length = this.garage.rest; }
    this.still = list.map(([, lot, i]) => lot.cars[i] ||= this.stand(lot, i, height));
  }

  stand(lot, i, height) {
    const [x, y, ux, uy, plain, luck] = lot.rows.subarray(i * 6, i * 6 + 6), kind = this.garage.swap(plain, luck);
    const car = Object.assign(this.fresh(-1), { luck, kind, x, y, ux, uy, px: x, py: y, pux: ux, puy: uy, lane: this.yard, parked: [lot, i], empty: true, bare: kind === 7, seen: true, rolled: luck * 9 });
    this.seat(car, 0, 1, height);
    if (kind === 7) car.lean = -0.17; // 받침대에 기댄다
    return car;
  }

  // 세워 둔 차를 깨운다: 가장 먼 차 하나가 빠지고 그 자리를 이 차가 잇는다. 그 뒤로는 버려 둔 차와 같다
  wake(car) {
    if (!car.parked) return;
    const [lot, i] = car.parked, off = (c) => (c === this.mine ? -1 : c.lane ? Math.hypot(c.x - car.x, c.y - car.y) : 1e9), k = this.cars.reduce((best, c, at) => (off(c) > off(this.cars[best]) ? at : best), 0), old = this.cars[k];
    this.leave(old);
    Object.assign(car, { id: old.id, parked: null, left: 0, slip: 0, spin: 0, fall: 0, dwell: 0, brake: 1 });
    this.cars[k] = car;
    this.yard.cars.push(car);
    this.still = this.still.filter((c) => c !== car);
    lot.cars[i] = false;
  }

  // 쉬고 있거나 가장 먼 차를 가져와 그 자리에 세운다. 구역을 넘어온 차를 다시 놓을 때 쓴다
  bring(kind, x, y, h, face) {
    const car = this.cars.reduce((a, b) => ((b.lane ? Math.hypot(b.x - x, b.y - y) : 1e6) > (a.lane ? Math.hypot(a.x - x, a.y - y) : 1e6) ? b : a));
    this.leave(car);
    this.loosen(car);
    return Object.assign(car, { kind, x, y, h, ux: Math.sin(face), uy: Math.cos(face), go: 0, steer: 0, idle: 0, scare: 0, dents: [], harm: 0, rock: null, open: [0, 0], nose: 0, lean: 0, tilt: 0, sway: 0, axle: null, empty: false, bare: false, fixed: 0, seen: true, close: true, far: 0 });
  }

  // (x, y)에서 가장 가까운, 비어 있는 찻길의 자리 [x, y, 앞쪽 x, 앞쪽 y, 그 길]
  berth(x, y, long) {
    const busy = (o) => o !== this.mine && o.lane && Math.hypot(o.x - c.x, o.y - c.y) < (SHAPE[o.kind].long + long) / 2 + 1;
    let c;
    for (c of this.cells.map((c) => [Math.hypot(c.x - x, c.y - y), c]).filter(([far]) => far < 400).sort((a, b) => a[0] - b[0]).map(([, c]) => c)) {
      if (this.near.some(busy) || (this.extra?.some(busy) ?? false)) continue;
      return [...c.lane.on(c.s), c.lane];
    }
    return null;
  }

  // 멀어진 차를 at 둘레의 차로로 옮긴다. seen(x, y)이면 눈앞이라 놓지 않는다. all이면 한꺼번에 다시 놓는다
  gather([x, y], seen, all = false) {
    if (all || this.stale || !this.home || Math.hypot(this.home[0] - x, this.home[1] - y) > 25) { // 차가 모자라지 않을 만큼만 둘레를 넓힌다
      this.home = [x, y];
      this.stale = false;
      const rings = new Float32Array(80);
      for (const c of this.cells) { c.far = Math.hypot(c.x - x, c.y - y); if (c.far < 1600) rings[Math.floor(c.far / 20)] += c.want; }
      let sum = 0, i = 0;
      while (i < 79 && (sum += rings[i]) < this.count * 0.86) i++;
      this.wide = hold(i * 20, 150, 900);
      this.ring = this.cells.filter((c) => c.far < this.wide);
      this.edge = this.ring.filter((c) => c.far > Math.min(this.wide * 0.6, 260));
    }
    const list = all ? this.ring : this.edge;
    if (!list.length) return;
    let left = all ? this.count : 4;
    if (all) for (const car of this.cars) if (car !== this.mine) this.leave(car);
    for (let k = 0; k < this.count && left > 0; k++) {
      const car = this.cars[this.next = ((this.next || 0) + 1) % this.count];
      if (car === this.mine) continue;
      const off = car.lane ? Math.hypot(car.x - x, car.y - y) : 1e9;
      if (off < this.wide + 40 || (off < 420 && seen(car.x, car.y))) continue; // 보고 있는 차는 치우지 않는다
      left--;
      for (let i = 0; i < 24; i++) {
        const c = list[Math.floor(this.luck() * list.length)], s = c.s + (this.luck() - 0.5) * 16, far = Math.hypot(c.x - x, c.y - y);
        if (this.luck() > c.want * 4 || (!all && far < 230 && seen(c.x, c.y)) || far < 14 || c.lane.cars.some((o) => Math.abs(o.s - s) < 17)) continue;
        const [px, py, ux, uy] = c.lane.on(s);
        if (this.cars.some((o) => o.lane && Math.hypot(o.x - px, o.y - py) < 14 && Math.abs(o.ux * ux + o.uy * uy) < 0.9)) continue; // 가로지르는 길의 차 위에는 놓지 않는다
        if (this.extra?.some((o) => Math.hypot(o.x - px, o.y - py) < 14)) continue; // 친구 차·공유 주차 차량과 겹치지 않게
        this.put(car, c.lane, s);
        break;
      }
    }
  }

  // ── 앞을 살피기 ───────────────────────────────────────────

  lead(car) { // 가는 길에서 처음 만나는 차: [빈 거리, 그 차의 빠르기]
    let { lane, s, exit } = car, base = 0;
    const nose = SHAPE[car.kind].nose;
    for (let hop = 0; hop < 4; hop++) {
      const end = exit ? exit.from : lane.long;
      let best = 1e9, found = null;
      for (const o of lane.cars) { const d = o.s - s; if (o !== car && (d > 0 || (d === 0 && o.id > car.id)) && o.s < end + SHAPE[o.kind].tail && d < best) { best = d; found = o; } }
      if (found) { car.ahead = found; return [base + best - SHAPE[found.kind].tail - nose, found.go]; }
      base += end - s;
      if (!exit || base > 65) break;
      ({ lane } = exit);
      s = exit.to;
      exit = lane.link ? lane.exits[0] : null;
    }
    car.ahead = null;
    return null;
  }

  spot(car, on) { // 앞바퀴에서 on(m) 더 간 자리
    let { lane, exit } = car, s = car.s + on;
    while (exit && s > exit.from) { s = s - exit.from + exit.to; ({ lane } = exit); exit = lane.link ? lane.exits[0] : null; }
    return lane.on(s);
  }

  room(car, exit) { // 옮겨 탈 길과 가로지를 길에 오는 차가 없는지
    const eager = car.idle > 9 ? 0.5 : car.idle > 5 ? 0.75 : 1;
    const busy = (lane, at, all) => lane.cars.some((o) => {
      const d = at - o.s, tail = SHAPE[o.kind].tail;
      if (o === car || d < -tail - 1.5 || (o.exit && o.exit.from < at - 2)) return false;
      return d < 2.5 ? all || d > -tail : d < 4 + o.go * 3.3 * eager && (o.go > 0.6 || d < 5);
    });
    return !busy(exit.into, exit.at, true) && !exit.cross.some(({ lane, s }) => busy(lane, s, false)) && !(exit.lane.cars.length && exit.lane.cars.some((o) => o.s < 4));
  }

  // 서 있는 남의 차 o를 비켜 갈 옆자리(m, 왼쪽이 +). 찻길 밖이거나 다른 차가 있으면 null
  around(car, o) {
    const me = SHAPE[car.kind], b = SHAPE[o.kind], [x, y, ux, uy] = this.spot(car, hold((o.x - car.fx) * car.ux + (o.y - car.fy) * car.uy, 0, 30)), off = (o.y - y) * ux - (o.x - x) * uy, cos = Math.abs(ux * o.ux + uy * o.uy), sin = Math.abs(ux * o.uy - uy * o.ux);
    const half = (b.wide * cos + b.long * sin + me.wide) / 2 + 0.45, deep = (b.long * cos + b.wide * sin + me.long) / 2, others = [...this.near, ...(this.extra || [])].filter((c) => c !== car && c !== o && c.lane && Math.hypot(c.x - x, c.y - y) < 30);
    for (const veer of [off + half, off - half].sort((p, q) => Math.abs(p) - Math.abs(q))) {
      if (Math.abs(veer) < 5.5 && [-1, -0.5, 0, 0.5, 1].every((k) => {
        const px = x + ux * deep * k - uy * veer, py = y + uy * deep * k + ux * veer;
        return [me.wide / 2, -me.wide / 2].every((s) => this.paved(px - uy * s, py + ux * s)) && !others.some((c) => { const shape = SHAPE[c.kind]; return brush({ x: c.x, y: c.y, ux: c.ux, uy: c.uy, long: shape.long / 2, wide: shape.wide / 2 }, px, py).d < me.wide / 2 + 0.2; });
      })) return veer;
    }
    return null;
  }

  // 길 위에 서 있는 사람과, 다른 길에서 온 차까지의 거리: [빈 거리, 사람인지, 그것이 같은 쪽으로 가는 빠르기]
  watch(car, people) {
    const body = SHAPE[car.kind], half = body.wide / 2, most = Math.min(26, 3.5 + car.go * 1.1 + (car.go * car.go) / 5), list = [];
    for (const p of people) { const dx = p.x - car.x, dy = p.y - car.y; if (dx * dx + dy * dy < (most + body.long) ** 2 && dx * car.ux + dy * car.uy > -body.long / 2 && Math.abs(p.h - car.h) < 2.2) list.push(p); }
    const nearAll = this.extra?.length ? [...this.near, ...this.extra] : this.near;
    const others = nearAll.filter((o) => o !== car && !o.parked && o.lane !== car.lane && o !== car.ahead && Math.abs(o.x - car.x) < most + 8 && Math.abs(o.y - car.y) < most + 8 && !(o.block === car && o.id > car.id) && Math.abs(o.h - car.h) < 2);
    if (!list.length && !others.length) return null;
    for (let on = body.nose + 0.4; on < body.nose + most; on += 1.6) {
      const [cx, cy, ux, uy] = this.spot(car, on), side = car.aside + (car.veer - car.aside) * Math.min(1, (on - body.nose) / 6), x = cx - uy * side, y = cy + ux * side;
      for (const p of list) if (Math.hypot(p.x - x, p.y - y) < half + 0.5) return [on - body.nose, p, 0];
      for (const o of others) {
        if (car.patience < 0 && !o.lane.loose) continue;
        const b = SHAPE[o.kind], dx = x - o.x, dy = y - o.y, a = Math.abs(dx * o.ux + dy * o.uy) - b.long / 2, c = Math.abs(dy * o.ux - dx * o.uy) - b.wide / 2;
        if (Math.hypot(Math.max(a, 0), Math.max(c, 0)) < half + 0.25) { car.block = o; return [on - body.nose, null, o.lane.loose ? Math.max(0, o.go * (o.ux * ux + o.uy * uy)) : 0]; }
      }
    }
    return null;
  }

  // ── 한 걸음 ───────────────────────────────────────────────

  // people: 길에 있을 수 있는 사람들(나는 맨 앞), center: 둘레의 가운데, seen: 눈앞인지, height(x, y, 나아가는 쪽, 몇째 고가도로 위인지): 길바닥의 높이, roll(차, dt): 차로를 벗어난 차를 굴린다
  move(dt, { me, people, center, seen, height, eye, roll, lots = [], extra = null }) {
    this.time += dt;
    this.extra = extra?.length ? extra : null;
    if (this.time > (this.counted || 0)) { this.counted = this.time + 0.4; this.rest(lots, eye.x, eye.y, height); }
    this.gather(center, seen, !this.home || Math.hypot(this.home[0] - center[0], this.home[1] - center[1]) > 220);
    // 친구 차·공유 주차 차량과 겹쳐 나타난 내 화면의 AI 차는 안 보이는 사이에 치운다
    for (const car of this.still) car.seen = true;
    if (this.extra) {
      const overlaps = (a, b) => {
        if (Math.abs(a.h - b.h) > 2.2) return false;
        const sa = SHAPE[a.kind], sb = SHAPE[b.kind], dx = a.x - b.x, dy = a.y - b.y;
        if (Math.hypot(dx, dy) > (sa.long + sb.long) / 2 + 0.5) return false;
        return brush({ x: b.x, y: b.y, ux: b.ux, uy: b.uy, long: sb.long / 2, wide: sb.wide / 2 }, a.x, a.y).d < sa.wide / 2 + 0.25;
      };
      for (const car of this.cars) {
        if (!car.lane || car === this.mine) continue;
        if (this.extra.some((fc) => overlaps(car, fc)) && !seen(car.x, car.y)) this.leave(car);
      }
      for (const car of this.still) {
        if (this.extra.some((fc) => overlaps(car, fc))) car.seen = false;
      }
    }
    this.near = this.cars.filter((c) => (c.close = !!c.lane && Math.hypot(c.x - eye.x, c.y - eye.y) < 210));
    for (const car of this.still) if (car.seen && (car.far = Math.hypot(car.x - eye.x, car.y - eye.y)) < 60) this.near.push(car);
    for (const car of this.cars) if (car.lane) { if (car.lane.loose) { Object.assign(car, { px: car.x, py: car.y, pux: car.ux, puy: car.uy }); roll(car, dt); } else this.drive(car, dt, people, me); }
    for (const car of [...this.yard.cars]) if (car !== this.mine && (car.left = (car.left || 0) + dt) > 40 && (Math.hypot(car.x - eye.x, car.y - eye.y) > 300 || (Math.hypot(car.x - eye.x, car.y - eye.y) > 45 && !seen(car.x, car.y)))) this.leave(car); // 버려 둔 차는 안 보는 사이에 치운다
    for (const car of this.near) if (car !== this.mine && car.harm >= 1 && (car.dead += dt) > 15 && Math.hypot(car.x - eye.x, car.y - eye.y) > 25 && !seen(car.x, car.y)) this.leave(car); // 아주 망가진 차는 안 보는 사이에 치운다
    for (const car of this.cars) if (car.lane) {
      const far = Math.hypot(car.x - eye.x, car.y - eye.y);
      car.far = far;
      car.seen = far < 1100;
      if (car.lane.loose) continue;
      if (far < 420 || !car.fixed || this.time - car.fixed > 1) this.seat(car, far, dt, height);
    }
    this.paint(eye, dt, extra);
  }

  // 바퀴 자리의 높이를 읽어 차를 길바닥에 앉힌다
  seat(car, far, dt, height) {
    const body = SHAPE[car.kind], hc = height(car.x, car.y, car.ux, car.uy, car.lane);
    let wantH = hc, wantNose = 0, wantTilt = 0;
    if (far < 380 || !car.fixed) { // 앞·뒤·좌우 바퀴 자리의 높이를 읽어 언덕과 고가 경사에 차체를 밀착시킨다
      const hf0 = height(car.x + car.ux * body.front, car.y + car.uy * body.front, car.ux, car.uy, car.lane);
      const hr0 = height(car.x + car.ux * body.rear, car.y + car.uy * body.rear, car.ux, car.uy, car.lane);
      const maxStep = Math.max(1.2, body.base * 0.55);
      const hf = Math.abs(hf0 - hc) < maxStep ? hf0 : hc, hr = Math.abs(hr0 - hc) < maxStep ? hr0 : hc;
      wantNose = hold(Math.atan2(hf - hr, body.base), -0.58, 0.58);
      wantH = hr + ((hf - hr) * -body.rear) / body.base;
      if (hc > wantH && hc - wantH < 0.45) wantH = Math.max(wantH, hc - 0.02); // 볼록한 언덕 마루에서 차 바닥이 파고들지 않게
      if (far < 150 && body.wide >= 1) {
        const side = body.wide * 0.42;
        const hl0 = height(car.x - car.uy * side, car.y + car.ux * side, car.ux, car.uy, car.lane);
        const hrr0 = height(car.x + car.uy * side, car.y - car.ux * side, car.ux, car.uy, car.lane);
        if (Math.abs(hl0 - hc) < 0.45 && Math.abs(hrr0 - hc) < 0.45) wantTilt = hold(Math.atan2(hl0 - hrr0, side * 2), -0.35, 0.35);
      }
    }
    if (!car.fixed) { car.h = wantH; car.nose = wantNose; car.tilt = wantTilt; car.lean = wantTilt; }
    else {
      const kh = Math.min(1, dt * 18), ka = Math.min(1, dt * 14);
      car.h += (wantH - car.h) * kh;
      if (wantH > car.h) car.h = Math.max(car.h, wantH - 0.03);
      car.nose += (wantNose - car.nose) * ka;
      car.tilt = (car.tilt || 0) + (wantTilt - (car.tilt || 0)) * ka;
      car.lean = car.tilt;
    }
    car.fixed = this.time;
  }

  drive(car, dt, people, me) {
    const { lane } = car, { nose } = SHAPE[car.kind];
    car.scare = Math.max(0, car.scare - dt);
    let want = Math.min(car.pace * lane.speed, lane.limit(car.s)) * (car.scare ? 1.6 : 1) * (1 - 0.55 * Math.min(1, car.harm)), { exit } = car;
    if (exit) want = Math.min(want, Math.sqrt(exit.lane.limit(exit.to) ** 2 + 3.4 * Math.max(0, exit.from - car.s)));
    let pull = follow(car.go, want, 1e4, car.go);
    const stop = (gap, v = 0, keep = KEEP) => { pull = Math.min(pull, follow(car.go, want, gap, v, keep)); };
    const lead = this.lead(car);
    if (lead) stop(Math.max(0.05, lead[0]), lead[1]);
    // 신호: 노란불에는 설 수 있을 때만 선다. 오른쪽으로 도는 차는 섰다가 빈틈에 돈다
    for (const g of lane.gates) {
      const gap = g.at - car.s - nose;
      if (gap < -0.8 || gap > 70 || (exit && g.at > exit.from + 4)) continue;
      const now = this.signals.car(g.light, g.group);
      if (now === 2 || (now === 1 && gap < (car.go * car.go) / 6.4)) continue;
      if (exit?.kind === "right" && exit.from - g.at < 60 && car.idle > 1.4 && gap < 3) continue;
      stop(gap, 0, 0.5);
    }
    for (const { at, zebra } of lane.zebras) { const gap = at - car.s - nose; if (zebra.busy && gap > -0.6 && gap < 50 && gap > (car.go * car.go) / 7 - 1) stop(Math.max(gap, 0.05), 0, 0.4); }
    // 끼어들 자리를 기다린다
    if (exit?.yields && !lane.link) { const gap = exit.from - car.s - nose * 0.4; if (gap > -1 && gap < 6 + (car.go * car.go) / 4 && !this.room(car, exit)) stop(Math.max(gap, 0.05), 0, 0.3); }
    if (!exit && !lane.open && !lane.link) stop(Math.max(0.05, lane.long - car.s - nose), 0, 0.4); // 막다른 길
    // 버스는 정류장마다 선다
    if (car.kind === 6) for (const at of lane.rests) {
      const gap = at - car.s - nose, behind = car.go < 0.15 && lead && lead[0] < 4 && car.ahead?.dwell > 0 && gap < 34;
      if (at <= car.rest || gap < -1 || gap > 90) continue;
      if ((gap < 1.6 && car.go < 0.15) || behind || car.dwell > 0) { car.dwell = (car.dwell || 8 + car.luck * 7) - dt; if (car.dwell <= 0) { car.dwell = 0; car.rest = at; } }
      stop(Math.max(0.05, gap), 0, 0.4);
    }
    // 사람과 옆에서 온 차
    car.block = null;
    car.held = false;
    if (car.close) {
      const sight = this.watch(car, people);
      if (sight) {
        const [gap, who, v] = sight, wild = !who && car.block?.lane?.loose;
        stop(Math.max(0.05, gap), v, who ? 1.3 : 1.8);
        if ((who ? who === me : wild && car.block === this.mine && car.go < 0.5) && !car.scare) car.held = true;
        car.snag = wild && car.go < 0.6 ? car.snag + dt : 0; // 길을 막고 선 차는 잠시 기다렸다가 옆으로 비켜 간다
        if (car.snag > 1.6) { car.snag = 0.6; car.veer = this.around(car, car.block) ?? car.veer; }
        if (!who && car.go < 0.3) car.patience = (car.patience || 0) + dt; // 서로 막고 선 채로 오래 있지 않는다
      }
      if (car.veer && ![...this.yard.cars, ...(this.extra || [])].some((o) => { const dx = o.x - car.x, dy = o.y - car.y, on = dx * car.ux + dy * car.uy, far = (SHAPE[o.kind].long + SHAPE[car.kind].long) / 2; return on > -far - 1 && on < far + 10 && Math.abs(dy * car.ux - dx * car.uy) < 8; })) car.veer = 0;
      if (car.patience > 5) car.patience = -3;
      if (car.patience < 0) car.patience = Math.min(0, car.patience + dt);
    }
    if (car.pinned > 0) { car.pinned -= dt; pull = Math.min(pull, -9); car.held = car.harm < 0.3; }
    car.waited = car.held ? car.waited + dt : Math.min(0, car.waited + dt);
    pull = hold(pull, -8.5, GAIN);
    car.go = Math.max(0, car.go + pull * dt);
    if (car.go < 0.06 && pull < 0.2) car.go = 0;
    car.idle = car.go < 0.4 ? car.idle + dt : 0;
    car.brake += ((pull < -0.55 || car.go < 0.2 ? 1 : 0) - car.brake) * Math.min(1, dt * 9);
    Object.assign(car, { px: car.x, py: car.y, pux: car.ux, puy: car.uy });
    const on = car.sink ? Math.min(car.sink, CRUSH * dt) : car.go * dt; // 받힌 차는 우그러진 만큼 더 나아가고 멎는다
    for (const d of car.dents) d.deep = Math.min(d.goal, d.deep + CRUSH * dt);
    if (!on) { if (car.shove) this.settle(car, dt); return; }

    car.sink = Math.max(0, car.sink - on);
    car.s += on;
    car.aside += hold(car.veer - car.aside, -on * 0.42, on * 0.42);
    car.rolled = (car.rolled + on) % 1e3;
    while (car.exit && car.s >= car.exit.from) {
      const e = car.exit;
      car.lane.cars.splice(car.lane.cars.indexOf(car), 1);
      car.s = e.to + (car.s - e.from);
      car.lane = e.lane;
      car.rest = -1;
      e.lane.cars.push(car);
      this.choose(car);
    }
    if (car.s > car.lane.long + 2 && !car.exit) { this.leave(car); return; }
    this.settle(car, dt);
  }

  settle(car, dt = 1) { // 앞바퀴는 길을 따라가고 뒷바퀴는 끌려온다
    const body = SHAPE[car.kind], [cx, cy, px, py] = car.lane.on(car.s), x = cx - py * car.aside, y = cy + px * car.aside;
    let dx = x - car.rx, dy = y - car.ry, l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    Object.assign(car, { fx: x, fy: y, rx: x - dx * body.base, ry: y - dy * body.base, ux: dx, uy: dy });
    car.steer += (hold(-bend(dx, dy, px, py) * 1.5, -0.48, 0.48) - car.steer) * Math.min(1, dt * 12);
    car.x = car.rx - dx * body.rear;
    car.y = car.ry - dy * body.rear;
    if (!car.shove) return;
    // 떠밀린 차: 옆으로 밀리며 돌아섰다가, 다시 달리면서 차로로 돌아온다
    const p = car.shove, back = Math.exp(-car.go * dt * 0.22), slow = Math.exp(-6 * dt), cos = Math.cos(p.turn), sin = Math.sin(p.turn);
    for (const [at, v] of [["x", "vx"], ["y", "vy"], ["turn", "spin"]]) { p[at] = (p[at] + p[v] * dt) * back; p[v] *= slow; }
    car.x += p.x;
    car.y += p.y;
    Object.assign(car, { ux: dx * cos - dy * sin, uy: dy * cos + dx * sin });
    if (car.go > 1 && Math.hypot(p.x, p.y) < 0.02) car.shove = null;
  }

  // ── 몸과 부딪히기 ─────────────────────────────────────────

  // 둘레의 차를 (x, y)에 선 사람이 부딪힐 수 있는 꼴로 넘긴다. tour-walk.js의 Footing.movers
  bodies(x, y, far = 16) {
    const src = this.extra?.length ? [...this.near, ...this.extra] : this.near;
    return src.filter((c) => c.lane && Math.abs(c.x - x) < far && Math.abs(c.y - y) < far).map((c) => this.body(c, x, y));
  }

  body(c, x, y) {
    const { long, wide, tall } = SHAPE[c.kind], side = (y - c.y) * c.ux - (x - c.x) * c.uy, bitten = [0, 0];
    for (const d of c.dents) if (!d.high && Math.abs(d.along) > long / 2 - 0.3) { const i = d.along > 0 ? 0 : 1; bitten[i] = Math.max(bitten[i], d.deep * Math.max(0.42, Math.exp(-Math.max(0, Math.abs(side - d.side) - 0.2) / (0.2 + d.deep * 0.8)))); } // 우그러져 들어간 앞이나 뒤에는 그만큼 다가설 수 있다
    const [front, back] = bitten, off = (back - front) / 2;
    return { car: c, x: c.x + c.ux * off, y: c.y + c.uy * off, h: c.h, ux: c.ux, uy: c.uy, long: (long - front - back) / 2, wide: wide / 2, tall, top: (along) => topAt(c.kind, along + off) + Math.sin(c.nose || 0) * along };
  }

  engine({ kind }) { return ENGINE[kind]; }

  tint({ kind, luck }) { const { r, g, b } = new Color(CARS[kind].paints[Math.floor(luck * CARS[kind].paints.length)]); return [r, g, b]; } // 칠한 색

  // ── 부서지기 ──────────────────────────────────────────────

  // 차의 앞뒤 along, 왼쪽 side(m) 자리를 deep(m)만큼 우그러뜨린다. high는 맞은 높이인데 0이면 사람 몸 전체에 받힌 것이다. harm은 차가 망가지는 몫
  dent(car, along, side, deep, high = 0, harm = deep) {
    if (car.peer || car.shared) return null;
    const { long, wide } = SHAPE[car.kind], a = hold(along, -long / 2, long / 2), b = hold(side, -wide / 2, wide / 2), most = SOFT[car.kind] * (high ? 0.45 : 1);
    let spot = car.dents.find((d) => !d.high === !high && Math.hypot(d.along - a, d.side - b) < 0.5);
    if (!spot) {
      if (car.dents.length > 2) car.dents.splice(car.dents.reduce((k, d, i, all) => (d.goal < all[k].goal ? i : k), 0), 1);
      car.dents.push(spot = { along: a, side: b, high, deep: 0, goal: 0 });
    }
    spot.goal = Math.min(most, Math.max(spot.goal, deep) + Math.min(spot.goal, deep) * 0.5);
    this.hurt(car, harm);
    return spot;
  }

  hurt(car, harm) {
    if (car.peer || car.shared) return;
    this.wake(car);
    // 0.3을 넘으면 연기를 뿜으며 한동안 멎고, 1을 넘으면 그 자리에 주저앉는다
    if (car.harm < 1 && car.harm + harm >= 1) car.dead = 0;
    car.harm += harm;
    if (car.harm > 0.3) car.pinned = Math.max(car.pinned, car.harm >= 1 ? 1e9 : 2 + car.harm * 9);
  }

  // 달려오던 차가 v(m/s)로 받았다: 앞이 우그러지며 멎는다. 사람과 over(m)만큼 겹쳐 있다
  crash(car, along, side, v, over) {
    if (car.peer || car.shared) return;
    const spot = this.dent(car, along, side, 0.08 + v * 0.05, 0, v / 13);
    spot.deep = Math.min(spot.goal, spot.deep + over);
    Object.assign(car, { go: 0, sink: car.lane.loose ? 0 : spot.goal - spot.deep, rock: { t: 0, dive: Math.sign(along) * hold(v * 0.012, 0.03, 0.15), roll: 0 }, pinned: Math.max(car.pinned, 2.5), scare: 0 });
  }

  // 사람이 v(m/s)로 (nx, ny)의 반대쪽으로 들이받았다: 그 자리가 우그러지고 차가 밀리며 기우뚱한다
  ram(car, x, y, nx, ny, v) {
    if (car.peer || car.shared) return;
    const dx = x - car.x, dy = y - car.y, along = dx * car.ux + dy * car.uy, side = dy * car.ux - dx * car.uy, hard = v > 10, from = nx * -car.uy + ny * car.ux; // from: 왼쪽에서 받았으면 1, 오른쪽이면 -1
    this.dent(car, along, side, hard ? hold(0.1 + v * 0.0085, 0, 0.6) : 0.02 + v * 0.007, hard ? 0 : 1, hard ? v / 60 : 0.04);
    car.rock = { t: 0, dive: -(nx * car.ux + ny * car.uy) * hold(v * 0.004, 0.02, 0.14), roll: from * hold(v * 0.005, 0.025, 0.2) };
    if (!hard) return;
    if (car.lane.loose) { this.kick(car, -nx * v * 0.14, -ny * v * 0.14, along * from * -v * 0.012); return; }
    const push = hold(v * 0.075, 0.8, 4.6), was = car.shove || { x: 0, y: 0, turn: 0 }, spin = hold((along / SHAPE[car.kind].long) * from * -push * 0.32, -0.6, 0.6);
    for (const share of [1, 0.5, 0.2]) { // 6으로 나눈 만큼 밀려나 멎는다. 찻길과 옆 차가 허락하는 데까지만 민다
      const vx = -nx * push * share, vy = -ny * push * share;
      if (!this.clear(car, vx / 6, vy / 6)) continue;
      car.shove = { ...was, vx, vy, spin: spin * share };
      break;
    }
  }

  // 차를 (vx, vy)(m/s)만큼 떠밀고 spin만큼 돌린다. 차로의 차는 밀려났다가 돌아오고, 벗어난 차는 그대로 구른다
  kick(car, vx, vy, spin) {
    if (car.peer || car.shared) return;
    this.wake(car);
    const on = vx * car.ux + vy * car.uy, side = vy * car.ux - vx * car.uy;
    if (car.lane.loose) { car.go += on; car.slip += side; car.spin += spin; return; }
    const was = car.shove || { x: 0, y: 0, turn: 0, vx: 0, vy: 0, spin: 0 };
    car.go = Math.max(0, car.go + on);
    if (this.clear(car, vx / 6, vy / 6)) car.shove = { ...was, vx: was.vx + vx, vy: was.vy + vy, spin: hold(was.spin + spin, -1.5, 1.5) };
  }

  clear(car, dx, dy) { // 차가 (dx, dy)만큼 밀려날 자리가 비었는지
    const { long, wide } = SHAPE[car.kind], x = car.x + dx, y = car.y + dy;
    const hit = (o) => { const body = SHAPE[o.kind], ox = x - o.x, oy = y - o.y; return o !== car && o.lane && Math.abs(ox * o.ux + oy * o.uy) < (body.long + long) / 2 && Math.abs(oy * o.ux - ox * o.uy) < (body.wide + wide) / 2 + 0.1; };
    return [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b]) => this.paved(x + (car.ux * a * long - car.uy * b * wide) / 2, y + (car.uy * a * long + car.ux * b * wide) / 2))
      && !this.near.some(hit) && !(this.extra?.some(hit) ?? false);
  }

  // 곧장 pts[at]로 갔다가 길을 따라 slow에서 fast 사이의 빠르기로 갈 때 most(m) 안에서 차에 막히는 곳: [그곳까지의 거리, 그 차]. 트였으면 null
  bars(me, pts, at, slow, fast, most) {
    const src = this.extra?.length ? [...this.near, ...this.extra] : this.near;
    const list = src.filter((c) => Math.hypot(c.x - me.x, c.y - me.y) < most + 40 && Math.abs(c.h - me.h) < 2);
    let { x, y } = me, gone = 0;
    for (let i = at; i < pts.length && gone < most && list.length;) {
      const dx = pts[i][0] - x, dy = pts[i][1] - y, far = Math.hypot(dx, dy), step = Math.min(1, far / 1.1);
      if (far < 1.1) i++;
      if (far < 0.05) continue;
      gone += far < 1.1 ? far : step;
      x += far < 1.1 ? dx : (dx / far) * step;
      y += far < 1.1 ? dy : (dy / far) * step;
      for (const c of list) { // 내가 그 점을 지날 만한 동안 차가 쓸고 가는 자리
        const { long, wide } = SHAPE[c.kind], cx = x - c.x, cy = y - c.y, on = cx * c.ux + cy * c.uy, reach = long / 2 + 0.7;
        if (Math.abs(cy * c.ux - cx * c.uy) < wide / 2 + 0.6 && on - (c.go * gone) / fast > -reach && on - c.go * (gone / slow + 0.4) < reach) return [gone, c];
      }
    }
    return null;
  }

  // 차들이 움직인 뒤에 부른다: 올라탄 몸은 싣고 가고, 천천히 닿은 몸은 민다. 돌려주는 것은 [지붕이 돈 각, 세게 받아 부서진 차가 있으면 { car, v, x, y }]
  press(me, footing) {
    const c = me.on;
    let spun = 0, blow = null;
    if (c?.lane && c.px !== undefined) {
      const dx = me.x - c.px, dy = me.y - c.py, a = dx * c.pux + dy * c.puy, b = dy * c.pux - dx * c.puy;
      footing.move(me, c.x + c.ux * a - c.uy * b - me.x, c.y + c.uy * a + c.ux * b - me.y);
      spun = bend(c.pux, c.puy, c.ux, c.uy);
    }
    footing.movers = this.bodies(me.x, me.y);
    for (const m of footing.movers) {
      const { car } = m;
      let touch = brush(m, me.x, me.y);
      if (car === c || touch.d >= BODY || me.h + TALL < m.h + 0.1 || me.h + HOOD > m.h + m.top(touch.a)) continue;
      const v = car.go * (car.ux * touch.nx + car.uy * touch.ny);
      if (v > 2.6 && !car.peer && !car.shared) { // 사람은 그 자리에 서 있고 차가 우그러진다. 친구 차는 밀거나 부수지 않는다
        const x = me.x - touch.nx * touch.d, y = me.y - touch.ny * touch.d; // 받힌 자리
        this.crash(car, (x - car.x) * car.ux + (y - car.y) * car.uy, (y - car.y) * car.ux - (x - car.x) * car.uy, v, BODY - touch.d);
        touch = brush(Object.assign(m, this.body(car, me.x, me.y)), me.x, me.y);
        const left = Math.min(car.s, BODY - touch.d);
        if (left > 0 && !car.lane.loose) { car.s -= left; this.settle(car, 0); touch = brush(Object.assign(m, this.body(car, me.x, me.y)), me.x, me.y); } // 단단해서 덜 우그러지는 차는 그만큼 물러난다
        blow = { car, v, x, y };
        if (touch.d >= BODY) continue;
      }
      footing.move(me, touch.nx * (BODY - touch.d), touch.ny * (BODY - touch.d));
      if (!car.peer && !car.shared && BODY - brush(m, me.x, me.y).d > 0.1) { car.pinned = 0.5; car.go = 0; } // 벽과 차 사이에 끼면 차가 선다
    }
    return [spun, blow];
  }

  // ── 그리기 ────────────────────────────────────────────────

  // 새로 받은 브랜드 차 brand를 길에 섞는다. 멀거나 등 뒤에 있어 눈에 띄지 않는 차 몇 대를 그 차로 바꾼다
  recast(brand, eye) {
    if (!brand) return;
    const ahead = [Math.sin(eye.heading), Math.cos(eye.heading)];
    let left = Math.max(1, Math.round((this.count * brand.often * this.garage.share) / Math.max(1, this.garage.crowd / MIX)));
    for (const car of this.cars) {
      if (!left) return;
      if (!car.lane || car.lane.loose || car.lane.link || car.lane.bus || car === this.mine || car.kind >= FIRST || car.kind === 6 || car.shove || car.dents.length || car.dwell > 0) continue;
      const dx = car.x - eye.x, dy = car.y - eye.y, far = Math.hypot(dx, dy);
      if (far < 170 && !(far > 30 && dx * ahead[0] + dy * ahead[1] < -18)) continue;
      const { lane, s, go } = car;
      this.put(car, lane, s, brand.kind);
      car.go = go;
      left--;
    }
  }

  paint(eye, dt, extra = null) {
    const fresh = this.garage.made.length || this.garage.open ? this.garage.unfold() : null;
    if (fresh) this.recast(fresh, eye);
    const { all, herds, shades, under, beams } = this.garage, ahead = [Math.sin(eye.heading), Math.cos(eye.heading)], night = air.uNight.value, blink = this.time % 0.72 < 0.4;
    for (const h of all) h.clear();
    if (!this.garage.cast.length) this.garage.dot.add(eye.x, eye.h - 2, eye.y, 1e-3, 0);
    for (const car of extra?.length ? [...extra, ...this.cars, ...this.still] : [...this.cars, ...this.still]) {
      if (!car.lane || !car.seen) continue;
      const { x, y, h, far } = car, kind = this.garage.shown(car.kind), on = (x - eye.x) * ahead[0] + (y - eye.y) * ahead[1];
      if (on < -14 && eye.h < 40) continue; // 등 뒤의 차는 그리지 않는다
      const turn = Math.atan2(car.ux, -car.uy), body = SHAPE[kind], e = car.exit, wide = far < 26 ? 0 : far < 85 ? 1 : 2;
      const side = car.lane.link ? car.lane.link : e && e.from - car.s < 34 && !car.lane.link ? e.kind : "";
      const [left, right] = car.open, doors = kind === 7 ? +!!car.bare : (left > 0.02) + 2 * (right > 0.02); // 열린 앞문. 이륜차는 탄 사람이 없는지
      const lamps = car.harm > 0.3 ? (car.brake > 0.5 ? 1 : 0) + (blink ? 6 : 0) : (car.brake > 0.5 ? 1 : 0) + (blink && (side === "left" || side === "back") ? 2 : 0) + (blink && side === "right" ? 4 : 0) + (car.dwell > 0 && blink ? 4 : 0); // 부서진 차는 비상등을 켠다
      let herd = herds[kind][wide];
      for (let k = wide + 1; k < 3 && herd.mesh.count >= herd.most; k++) herd = herds[kind][k];
      herd.add(x, h, y, 1, turn, car.luck, car.empty ? -1 : 1, car.rolled, Math.min(lamps, 7) + doors * 8 + car.steer / 10);
      if (car.dents.length) herd.mar(car.dents);
      if (car.nose || car.lean) herd.tip(-car.nose, car.lean);
      if (car.rock) {
        const { t, dive, roll } = car.rock, sway = swing(t, 4, 11);
        herd.tip(dive * sway, roll * sway);
        car.rock.t += dt;
        if (t > 1.4) car.rock = null;
      }
      if (doors) this.garage.doors[kind].forEach((leaf, i) => { if (car.open[i] > 0.02) { leaf.hang(herd, [(i ? -1 : 1) * body.wide * 0.49, DOORS[kind].z[1]], (i ? 1 : -1) * 1.12 * car.open[i], DOORS[kind].up); if (car.dents.length) leaf.mar(car.dents); } });
      if (far > 260 || eye.h > 120) continue;
      const roadTilt = kind === 7 ? 0 : car.tilt || 0;
      under.add(x, h, y, 1, turn, body.wide / 2, body.long / 2, 0, 0);
      if (car.nose || roadTilt) tipHerd(under, -car.nose, roadTilt);
      if (far < 110 && night < 0.6 && !(kind === 7 && car.empty)) {
        shades[kind].add(x, h, y, 1, turn, car.luck, kind, 0, 0);
        if (car.nose || roadTilt) tipHerd(shades[kind], -car.nose, roadTilt);
      }
      if (night > 0.05 && far < 200 && !car.empty) {
        const fwd = body.long / 2 - 0.2;
        beams.add(x + car.ux * fwd, h + Math.sin(car.nose || 0) * fwd, y + car.uy * fwd, 1, turn, body.wide / 2, kind === 7 || car.dents.some((d) => d.goal > 0.25 && d.along > body.long / 2 - 0.4) ? 0.5 : 1, 0, 0);
        if (car.nose || roadTilt) tipHerd(beams, -car.nose, roadTilt);
      }
    }
    for (const h of all) h.done();
  }
}

// ── 바닥에 깔리는 것 ────────────────────────────────────────

export function plate(high) {
  const quad = new BufferGeometry();
  quad.setAttribute("position", new BufferAttribute(new Float32Array([-1, high, 1, 1, high, 1, 1, high, -1, -1, high, -1]), 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  return quad;
}

// 차 밑에 늘 있는 그늘. aLuck은 폭과 길이의 절반이다. 해 질 녘에는 하늘빛이 가려진 그늘이 차 옆으로 더 넓게 번진다
export const gloom = () => new ShaderMaterial({
  uniforms: { uDusk: air.uDusk }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: `attribute vec4 aLuck; uniform vec4 uDusk; varying vec2 vQ; flat varying vec3 vHalf;
    void main() { vHalf = vec3(aLuck.xy, .7 + uDusk.z * .8 * min(min(aLuck.x, aLuck.y), 1.)); vQ = position.xz * (aLuck.xy + vHalf.z); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(vQ.x, position.y, vQ.y, 1.); }`,
  fragmentShader: `varying vec2 vQ; flat varying vec3 vHalf;
    void main() { vec2 q = abs(vQ) - vHalf.xy + .35; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.); gl_FragColor = vec4(0., 0., 0., .74 * smoothstep(vHalf.z + .02, -.35, d)); }`,
});

// 밤에 전조등이 비추는 앞바닥. aLuck은 폭의 절반과 세기다
const beam = () => new ShaderMaterial({
  uniforms: { ...air }, transparent: true, depthWrite: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  vertexShader: `attribute vec4 aLuck; varying vec2 vQ; varying vec3 vAt; flat varying vec2 vLuck;
    void main() { vLuck = aLuck.xy; vQ = vec2(position.x * 3.6, (position.z + 1.) * 9.); vec4 o = instanceMatrix * vec4(vQ.x, position.y, vQ.y, 1.); vAt = o.xyz; gl_Position = projectionMatrix * viewMatrix * o; }`,
  fragmentShader: `${AIR} varying vec2 vQ; flat varying vec2 vLuck;
    float cone(float x, float z) { float w = .3 + z * .16; return exp(-x * x / (w * w)) * smoothstep(.2, 2.6, z) * exp(-z * .17); }
    void main() { float a = cone(vQ.x - vLuck.x * .72, vQ.y) + cone(vQ.x + vLuck.x * .72, vQ.y); gl_FragColor = vec4(vec3(1., .93, .8) * a * .11 * vLuck.y * uNight * smoothstep(18., 12., vQ.y), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
