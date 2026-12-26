// 3D 임장의 운전: 달리거나 서 있는 차, 버스, 오토바이에 다가가 운전자를 내리게 하고 몰다가 아무 데나 세워 두고 내린다.
// 차로를 벗어난 차는 모두 여기서 구른다. 벽과 나무와 다른 차에 부딪히면 우그러지며 튕기고, 사람은 넘어지고, 강에 빠지면 길로 나온다.
import { BRANDS } from "./tour-brands.js?v=20261227inside3";
import { Cabin } from "./tour-cabin.js?v=20261227inside3";
import { CARS, DOORS, lowSeat } from "./tour-car.js?v=20261227inside3";
import { Gearbox } from "./tour-motor.js?v=20261227inside3";
import { SHAPE } from "./tour-drive.js?v=20261227inside3";
import { DRIVERS } from "./tour-look.js?v=20261227inside3";
import { brush, BODY, reach, STEP } from "./tour-walk.js?v=20261227inside3";

// 차종마다의 성능. 차종별로 최고 속도·가속력·배기 성격을 뚜렷하게 나눴다. 고속 주행 시 스트리밍이 앞쪽 진행 방향만 길게 선행 로드하므로 메모리를 넘기지 않고 달린다
// name 단추 이름, top과 back 앞뒤 최고 시속(km/h), pull 가속(m/s²), stop 브레이크(m/s²), lock 조향각(라디안), grip 코너 그립(m/s²), mass 무게(t),
// far와 high 카메라 거리·높이(m), eye 1인칭 자리 [왼쪽, 높이, 앞], gears 변속 단수, voice 엔진 종류(tour-motor.js의 MOTORS), pop 배기관에서 터지는 세기(0~1)
export const RIDES = [
  { name: "승용차", top: 140, back: 24, pull: 7.0, stop: 11.8, lock: 0.6, grip: 8.6, mass: 1.7, far: 6.4, high: 1.5, eye: [0.36, 1.2, 0.05], gears: 5, voice: "city", pop: 0 },
  { name: "SUV", top: 130, back: 22, pull: 6.4, stop: 11.2, lock: 0.58, grip: 8.0, mass: 1.9, far: 6.8, high: 1.7, eye: [0.37, 1.42, 0.1], gears: 5, voice: "city", pop: 0 },
  { name: "승합차", top: 115, back: 20, pull: 5.2, stop: 10.2, lock: 0.56, grip: 7.2, mass: 2.2, far: 7.2, high: 1.8, eye: [0.4, 1.46, 0.45], gears: 5, voice: "city", pop: 0 },
  { name: "경차", top: 105, back: 20, pull: 5.4, stop: 10.5, lock: 0.64, grip: 7.6, mass: 1.1, far: 5.9, high: 1.6, eye: [0.32, 1.38, 0.3], gears: 4, voice: "city", pop: 0 },
  { name: "택시", top: 150, back: 24, pull: 7.6, stop: 12.2, lock: 0.6, grip: 9.0, mass: 1.6, far: 6.4, high: 1.5, eye: [0.36, 1.18, 0.05], gears: 5, voice: "city", pop: 0 },
  { name: "트럭", top: 80, back: 16, pull: 4.2, stop: 9.0, lock: 0.6, grip: 5.8, mass: 3, far: 8.2, high: 2.3, eye: [0.38, 1.7, 1.55], gears: 5, voice: "diesel", pop: 0 },
  { name: "버스", top: 65, back: 14, pull: 3.0, stop: 8.0, lock: 0.7, grip: 5.2, mass: 11, far: 12.5, high: 3.2, eye: [0.72, 2.25, 4.75], gears: 5, voice: "bus", pop: 0 },
  { name: "오토바이", top: 155, back: 8, pull: 10.5, stop: 12.5, lock: 0.62, grip: 10.2, mass: 0.3, far: 4.4, high: 1.6, eye: [0, 1.6, -0.24], gears: 6, voice: "bike", pop: 0.35 },
  { name: "스포츠카", top: 185, back: 26, pull: 11.2, stop: 15.5, lock: 0.56, grip: 11.8, mass: 1.6, far: 6.2, high: 1.2, eye: [0.36, 0.95, -0.02], gears: 6, voice: "v8", pop: 0.7 },
  { name: "아벤타도르", top: 230, back: 28, pull: 14.5, stop: 19.0, lock: 0.56, grip: 14.2, mass: 1.6, far: 6.3, high: 1.2, eye: [0.36, 0.94, -0.02], gears: 7, voice: "v12", pop: 1.0 },
  { name: "포르쉐 911", top: 205, back: 28, pull: 12.8, stop: 17.5, lock: 0.58, grip: 13.4, mass: 1.5, far: 6.1, high: 1.3, eye: [0.34, 1.06, -0.05], gears: 7, voice: "flat6", pop: 0.85 },
  { name: "GT 쿠페", top: 195, back: 26, pull: 11.9, stop: 16.4, lock: 0.57, grip: 12.4, mass: 1.6, far: 6.2, high: 1.25, eye: [0.36, 1.02, -0.14], gears: 7, voice: "flat8", pop: 0.75 },
];
for (const { name, like, eye, ride } of BRANDS) RIDES.push({ ...RIDES[like], name, eye, ...ride }); // 브랜드 차는 닮은 차종의 성능에서 다른 것만 바꾼다
const BIKE = 7, BUS = 6;
const driverOf = ({ kind, luck }) => [DRIVERS[kind][Math.floor(luck * 97) % DRIVERS[kind].length], luck]; // 차종에 어울리는 운전자. 같은 차는 늘 같은 사람이 몬다
const GRAB = 1.7, SWIFT = 7; // 이만큼(m) 가까우면 탈 수 있고, 이보다 빠른(m/s) 차는 잡지 못한다
const KERB = 0.4, SHORE = -8, DEEP = -10.6, WAIT = 14; // 바퀴가 타고 넘는 턱(m), 이보다 낮은 바닥은 강이다, 물에 잠긴 높이, 짓지 않은 동네 앞에서 느려지는 빠르기(m/s²)
const SADDLE = { hip: [0, 0.87, -0.14], feet: [0.195, 0.37, 0.24], hands: [0.31, 0.967, 0.355] }; // 오토바이에 앉은 엉덩이, 두 발, 두 손의 자리 [왼쪽, 높이, 앞]
const PARK = { gas: 0, brake: 0.6, steer: 0, park: true }; // 아무도 몰지 않는 차

const mix = (a, b, t) => a + (b - a) * t;
const hold = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => { const k = hold(t, 0, 1); return k * k * (3 - 2 * k); };
const drift = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const gap = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// 차 몸을 덮는 원들 [왼쪽, 앞, 반지름]: 가운데 줄과 네 모서리
const DISCS = SHAPE.map(({ long, wide }) => {
  const r = wide / 2, end = long / 2 - r, n = Math.ceil((end * 2) / (r * 1.1)), line = Array.from({ length: n + 1 }, (_, i) => [0, -end + (end * 2 * i) / n, r]);
  return wide < 1 ? line : [...line, ...[1, -1].flatMap((s) => [1, -1].map((e) => [s * (r - 0.3), e * (long / 2 - 0.3), 0.3]))];
});

const told = new Set(); // 이미 한 번 알려 준 말. 옆 동네로 넘어가도 되풀이하지 않는다

export class Wheel {
  // phase: "" 타지 않음, go 문으로 다가감, open 문을 엶, pull 운전자를 내리게 함, in 올라탐, drive 운전, stop 내리려고 멈추는 중, out 내림, sink 물에 가라앉음
  constructor(tour) {
    Object.assign(this, { tour, car: null, near: null, phase: "", t: 0, side: 1, from: null, hands: null, rev: 0, turned: 0, swing: 0, stuck: 0, jammed: false });
    this.cabin = new Cabin(RIDES.map((r) => r.eye), SHAPE, BUS, DOORS.map((d) => d && { ...d, low: lowSeat(d) }), CARS);
  }

  get driving() { return this.phase === "drive" || this.phase === "stop" || this.phase === "sink"; }

  get inside() { return this.driving && this.car.kind !== BIKE; } // 차 안에 앉아 몸이 보이지 않는지

  get astride() { return !!this.car && this.car.kind === BIKE && this.driving; }

  // ── 차를 기준으로 한 자리 ─────────────────────────────────

  at(side, along, { x, y, ux, uy } = this.car) { return [x + ux * along - uy * side, y + uy * along + ux * side]; }

  into(x, y, car = this.car) { const dx = x - car.x, dy = y - car.y; return [dy * car.ux - dx * car.uy, dx * car.ux + dy * car.uy]; } // [왼쪽, 앞]

  door(side = this.side, { kind } = this.car) { // 그쪽 문 앞에 서는 자리 [왼쪽, 앞]
    const half = SHAPE[kind].wide / 2;
    return kind === BIKE ? [side * (half + 0.36), -0.1] : kind === BUS ? [-(half + 0.6), DOORS[kind].z[0] - 0.45] : [side * (half + 0.52), DOORS[kind].z[0] - 0.32];
  }

  seat({ kind } = this.car) { return kind === BIKE ? [0, 0] : kind === BUS ? [0, 4.3] : [Math.sign(this.side) * 0.36, DOORS[kind].z[0] + 0.32]; }

  // ── 고르기 ────────────────────────────────────────────────

  // 손이 닿을 만한 탈것을 찾아 단추에 쓸 말을 돌려준다
  offer() {
    const { me, cars } = this.tour;
    if (this.car) return this.jammed ? "차 빼내기" : null;
    let best = GRAB, found = null;
    for (const c of cars.near) {
      if (!c.lane || Math.abs(c.go) > SWIFT || Math.abs(c.h - me.h) > 1.7 || c.harm >= 1) continue;
      const { long, wide } = SHAPE[c.kind], { d } = brush({ x: c.x, y: c.y, ux: c.ux, uy: c.uy, long: long / 2, wide: wide / 2 }, me.x, me.y);
      if (d - (c === this.near ? 0.3 : 0) < best) { best = d; found = c; }
    }
    this.near = found;
    return found && `${RIDES[found.kind].name} 타기`;
  }

  get icon() { return this.jammed ? "free" : this.near?.kind === BIKE ? "bike" : "car"; }

  // 다가가 타기 시작한다
  take(target = this.near) {
    const { tour } = this, car = target, { me, cars, hud } = tour;
    if (!car?.lane || this.car) return false;
    this.near = null;
    cars.wake(car);
    this.car = cars.mine = car;
    const [side] = this.into(me.x, me.y);
    this.side = car.kind === BUS ? -1 : side < 0 ? -1 : 1;
    if (car.kind !== BUS && !this.open(this.door(), me.h) && this.open(this.door(-this.side), me.h)) this.side *= -1; // 문 앞이 벽이면 다른 쪽 문으로 탄다
    this.to("go");
    tour.auto = false;
    tour.dodge = null;
    if (tour.riding) { tour.riding = false; hud.pressed("board", false); }
    me.on = null;
    return true;
  }

  // 차 옆의 자리가 비어 사람이 설 수 있는지
  open([side, along], h, car = this.car) {
    const { footing, cars } = this.tour, [x, y] = this.at(side, along, car), [ox, oy] = this.at(Math.sign(side) * SHAPE[car.kind].wide * 0.3, along, car), f = footing.floor(x, y, h);
    return f.place !== "high" && Math.abs(f.h - h) < 1 && f.h > SHORE && !footing.beyond(x, y) && !footing.blocked(x, y, 0.4, f.h) && footing.clear(ox, oy, h + 0.9, x, y, h + 0.9) === 1
      && ![...cars.near, ...(cars.extra || [])].some((c) => { if (c === car || !c.lane) return false; const { long, wide } = SHAPE[c.kind]; return Math.abs(c.h - h) < 2 && brush({ x: c.x, y: c.y, ux: c.ux, uy: c.uy, long: long / 2, wide: wide / 2 }, x, y).d < BODY; });
  }

  to(phase) { this.phase = phase; this.t = 0; }

  say(key, text, time) { if (told.has(key)) return; told.add(key); this.tour.hud.say(text, time); }

  // ── 때마다 ────────────────────────────────────────────────

  // 걷기 대신 부른다. 돌려주는 것은 눈의 자리다
  move(dt) {
    const { tour, car, phase } = this, { me, fight, pad } = tour;
    this.t += dt;
    fight.sheathe(dt);
    this.hands = null;
    me.sit = null;
    for (const name of ["bank", "side", "air", "ride"]) me[name] = drift(me[name], 0, 12, dt);
    if (this.driving) {
      if (pad.take("pulled")) this.horn();
      this.drive(dt);
      return this.car ? this.lens(dt) : tour.lens(dt, 0);
    }
    pad.take("pulled");
    if (phase === "go") this.walk(dt);
    else {
      this.slide(car, dt, PARK);
      if (phase === "open") this.unlock(dt); else if (phase === "pull") this.pull(dt); else if (phase === "in") this.climb(dt, this.t / 0.62); else if (phase === "out") this.climb(dt, 1 - this.t / 0.55);
    }
    return this.phase === "in" || this.phase === "drive" ? this.lens(dt) : tour.lens(dt, 0);
  }

  // 몸을 (x, y)로 옮기고 face 쪽을 보게 하며 걸음을 맞춘다
  step(dt, x, y, face, h) {
    const { me, hero, feet, footing, view } = this.tour, went = Math.hypot(x - me.x, y - me.y), rate = Math.max(dt, 1e-3);
    Object.assign(me, { vx: (x - me.x) / rate, vy: (y - me.y) / rate, vh: 0, x, y, up: false, on: null });
    me.speed = drift(me.speed, went / rate, 14, dt);
    me.face += gap(me.face, face) * (1 - Math.exp(-13 * dt));
    me.turn = Math.PI - me.face;
    me.step += hero.stride(me.speed) * dt;
    me.still += dt;
    const under = footing.floor(x, y, me.h, true);
    me.h = h ?? drift(me.h, under.h, 16, dt);
    me.roof = under.roof;
    this.tour.place = under.place;
    feet.move(me, dt, (a, b, c) => footing.floor(a, b, c, true).h, view.heading);
    me.under = feet.feet.map((f) => f.h);
    hero.move(me, dt);
  }

  // 문 앞까지 뛰어간다. 차 앞뒤에 있으면 옆으로 돌아 나온다
  walk(dt) {
    const { tour, car, side } = this, { me, footing, cars, pad } = tour, body = SHAPE[car.kind], [b, a] = this.into(me.x, me.y), [db, da] = this.door(), want = pad.want(), limit = car.kind === BUS ? 4.6 : 2.4;
    if (!car.lane) { this.drop(); return; }
    if (!car.lane.loose) { car.pinned = 0.4; car.waited = -1; } else this.slide(car, dt, PARK);
    if (want.power > 0.5 && this.t > 0.35) { this.drop(false); return; } // 스틱을 밀면 그만둔다
    const near = b * side > Math.abs(db) - 0.3, round = Math.abs(a) > body.long / 2 + 0.25, end = (Math.abs(da) > 1 ? Math.sign(da) : Math.sign(a) || 1) * (body.long / 2 + 0.55);
    const goal = near ? [db, da] : round ? [db, a] : [Math.sign(b || 1) * Math.max(Math.abs(b), body.wide / 2 + 0.45), end], [x, y] = this.at(...goal), dx = x - me.x, dy = y - me.y, far = Math.hypot(dx, dy) || 1e-6, pace = Math.min(far, hold(near ? far * 5 : 6, 1.6, 6) * dt), p = { ...me };
    footing.movers = cars.bodies(me.x, me.y);
    footing.move(p, (dx / far) * pace, (dy / far) * pace);
    this.step(dt, p.x, p.y, far > 0.5 ? Math.atan2(dx, dy) : this.facing());
    if ((near && far < 0.16) || this.t > limit) {
      if (Math.abs(car.go) > 1.2 && this.t < limit + 1) return; // 차가 설 때까지 문 옆에서 따라간다
      cars.loosen(car);
      this.from = [me.x, me.y];
      this.to("open");
    }
  }

  facing(side = this.side) { const { ux, uy } = this.car; return Math.atan2(side * uy, -side * ux); } // 문을 마주 보는 쪽

  unlock(dt) {
    const { car, side } = this, { fight } = this.tour, [x, y] = this.at(...this.door()), k = smooth(this.t / 0.16), i = side > 0 ? 0 : 1;
    this.step(dt, mix(this.from[0], x, k), mix(this.from[1], y, k), this.facing());
    if (car.kind === BIKE) { this.to(car.empty ? "in" : "pull"); return; }
    if (!car.open[i]) fight.sound.play("door", [car.x, car.y], 0.8);
    car.open[i] = Math.max(0.03, smooth((this.t - 0.08) / 0.34));
    const far = smooth(this.t / 0.14) * (1 - smooth((this.t - 0.36) / 0.14)), out = 0.42 + 0.1 * (1 - car.open[i]);
    this.hands = side > 0 ? [null, { at: [-0.3 - 0.2 * car.open[i], 0.98, out], want: far }] : [{ at: [0.3 + 0.2 * car.open[i], 0.98, out], want: far }, null];
    if (this.t > 0.44) this.enter(car.empty);
  }

  enter(empty) { this.to(empty ? "in" : "pull"); if (empty) this.board(); }

  board() { const { me, eye } = this.tour; this.from = [me.x, me.y]; this.swing = 1.6; this.tour.blend = { from: { ...eye }, t: 0, time: 0.85 }; } // swing: 눈이 차 뒤로 돌아가는 동안(초)

  // 운전자를 내리게 한다. 버스에서는 손님도 함께 내려 달아난다
  pull(dt) {
    const { car, side, t } = this, { folk, me, fight } = this.tour, { kind } = car, half = SHAPE[kind].wide / 2, left = [-car.uy, car.ux], was = this.out || 0;
    const oust = (from, along, power, lean = 0.15) => { const s = Math.sign(from); folk.eject([...this.at(from, along), car.h], [left[0] * s + car.ux * lean, left[1] * s + car.uy * lean], power, [me.x, me.y], this.out > 1 ? null : driverOf(car)); }; // 먼저 내리는 사람이 운전자다
    if (kind === BUS) {
      const next = Math.floor((t - 0.05) / 0.38) + 1;
      if (next > was && was < 3) { this.out = was + 1; oust(-half * 0.8, DOORS[kind].z[0] + 0.5, 0, 0.5 - was * 0.35); }
    } else if (!was) {
      this.out = 1;
      if (kind === BIKE) { car.bare = true; oust(-side * 0.42, -0.1, 1.05, -0.1); fight.sound.play("punch", null, 0.7); }
      else if (side > 0) { oust(half * 0.72, DOORS[kind].z[0] + 0.5, car.luck < 0.55 ? 1 : 0.8, 0.2); fight.sound.play("swing", null, 0.8); }
      else { car.open[0] = 0.03; oust(half * 0.9, DOORS[kind].z[0] + 0.45, 0, -0.3); } // 옆자리 문으로 타면 운전자는 제 문으로 달아난다
    }
    if (kind !== BUS && kind !== BIKE && side < 0) car.open[0] = Math.max(car.open[0], smooth(t / 0.25));
    const [x, y] = this.at(...this.door()), grab = smooth(t / 0.12) * (1 - smooth((t - 0.34) / 0.22)), back = smooth((t - 0.08) / 0.3);
    this.step(dt, x, y, this.facing() + side * 0.35 * grab);
    if (kind !== BUS && (side > 0 || kind === BIKE)) this.hands = [1, -1].map((s) => ({ at: [s * 0.16 - side * mix(0.12, 0.3, back), 1.22, mix(0.52, 0.2, back)], want: grab })); // 멱살을 잡아 끌어낸다
    if (t > (kind === BUS ? 1.35 : kind === BIKE ? 0.5 : 0.62)) { this.out = 0; this.to("in"); this.board(); }
  }

  // 자리에 올라앉거나(k 0→1) 내린다(1→0)
  climb(dt, k) {
    const { car, side, tour } = this, { me } = tour, { kind } = car, [db, da] = this.door(), [sb, sa] = this.seat(), up = smooth(k), slide = smooth(k * 1.25), turn = smooth((k - 0.25) / 0.6), i = side > 0 ? 0 : 1;
    const at = this.at(kind === BIKE || kind === BUS ? mix(db, sb, up) : mix(db, sb, smooth((k - 0.2) / 0.8)), mix(da, sa, slide)), home = this.phase === "in" ? this.from : at, near = smooth(k / 0.3), [x, y] = [mix(home[0], at[0], near), mix(home[1], at[1], near)];
    const face = Math.atan2(car.ux, car.uy), look = this.facing();
    me.face = look + gap(look, face) * turn;
    if (kind === BIKE) this.saddle(up, side, Math.sin(Math.PI * hold(k, 0, 1)) * 0.42);
    else if (kind !== BUS) me.sit = { k: up, hip: [0, 0.62, -0.05], feet: [1, -1].map((s) => ({ x: s * 0.12, y: 0.22, z: 0.42, yaw: 0, pitch: 0, toe: 0 })), tilt: [0.12, 0] };
    const { h } = me, floor = tour.footing.floor(x, y, me.h).h, seatLift = Math.sin(car.nose || 0) * sa + Math.sin(car.tilt || 0) * sb;
    this.step(dt, x, y, me.face, mix(this.phase === "in" ? h : floor, car.h + seatLift + (kind === BUS ? 0.35 : Math.min(0, SHAPE[kind].tall - 1.45)), up)); // 낮은 차에는 낮게 앉는다
    me.speed = Math.min(me.speed, 1.6);
    if (this.phase === "in" && k >= 1) this.start();
    if (this.phase === "out") {
      if (kind !== BIKE) car.open[i] = Math.max(0.03, k > 0.5 ? smooth(this.t / 0.2) : 1);
      if (k <= 0) this.drop();
    }
  }

  // 오토바이에 앉은 몸의 자리. 차가 기울고 들린 만큼 같이 돈다. raise는 올라타며 넘기는 다리의 높이
  saddle(k, side = 0, raise = 0) {
    const { car, tour } = this, { me } = tour, { nose, lean } = car, cn = Math.cos(nose), sn = Math.sin(nose), cl = Math.cos(lean), sl = Math.sin(lean);
    const put = ([x, y, z]) => { const h = y * cn + z * sn, along = z * cn - y * sn; return [x * cl - h * sl, x * sl + h * cl, along]; };
    const [fx, fy, fz] = SADDLE.feet, [hx, hy, hz] = SADDLE.hands, rest = smooth(1 - Math.abs(car.go) / 0.9) * (this.driving ? 1 : 0); // 멈추면 왼발을 땅에 딛는다
    const foot = (s) => { const [x, y, z] = put([s * fx, fy, fz]), down = s > 0 ? rest : 0; return { x: mix(x, 0.36, down), y: mix(y, 0.1, down) + (s === -side ? raise : 0), z: mix(z, 0.02, down), yaw: s * 0.12, pitch: 0, toe: 0 }; };
    me.sit = { k, hip: put(SADDLE.hip), feet: [foot(1), foot(-1)], tilt: [-nose + 0.14 + 0.08 * Math.min(1, Math.abs(car.go) / 12), lean] };
    this.hands = [1, -1].map((s) => ({ at: put([s * hx, hy, hz]), want: smooth(k * 1.4 - 0.4), fist: true, pole: [0.9, -0.8, -0.3] }));
  }

  // 1인칭으로 차를 몰 때: 눈 아래에 앉은 몸과 운전대를 잡은 두 팔
  hold() {
    const { car, tour } = this, { eye: [x, h, z] } = RIDES[car.kind], turn = (car.bend || 0) * 3.2;
    tour.me.sit = { k: 1, hip: [x, h - 0.72, z - 0.1], feet: [1, -1].map((s) => ({ x: x + s * 0.13, y: h - 0.82, z: z + 0.55, yaw: 0, pitch: 0, toe: 0 })), tilt: [0.06, 0] };
    this.hands = this.cabin.grips(car.kind, turn).map((at) => ({ at, want: 1, fist: true, pole: [0.8, -1, -0.2] }));
  }

  // 그리기 직전에 실내를 차에 맞춘다. 1인칭 운전 중이거나, 차를 뺏고 내리며 문이 열려 있을 때 보인다
  paint() {
    const { tour, car } = this, walk = tour.mode === "walk";
    let show = null;
    if (walk && car && car.kind !== BIKE && ((tour.first && this.inside) || car.open[0] > 0.02 || car.open[1] > 0.02)) show = car;
    else if (walk) show = tour.cars.near.find((c) => c.kind !== BIKE && (c.open[0] > 0.02 || c.open[1] > 0.02)) || null;
    this.cabin.show(show, show ? (show.bend || 0) * 3.2 : 0, !!(show === car && tour.first && this.inside));
  }

  start() { // 시동을 건다
    const { car, tour } = this, { hud, pad, fight, me, view } = tour, { sound } = fight, r = RIDES[car.kind];
    Object.assign(car, { empty: false, left: 0, held: false });
    Object.assign(this, { box: new Gearbox(r), lit: 0, prevGas: 0, popLeft: 0, popWait: 0, stuck: 0, jammed: false });
    me.speed = 0;
    this.to("drive");
    this.phase = "drive";
    pad.letGo();
    hud.drive(true);
    if (car.kind !== BIKE) sound.play("shut", null, 0.8);
    this.say("drive", tour.gaze.desk ? "W 가속, S 브레이크와 후진, A D 핸들, Q 경적, E 내리기" : "왼쪽을 밀어 핸들을 돌리고, 오른쪽 가속을 눌러 달려요", 4200);
    if (view.pitch > 0) view.pitch = -0.05;
  }

  // 내린다. 달리고 있으면 먼저 멈춘다
  leave() {
    const { car, tour } = this;
    if (this.phase !== "drive") return;
    if (Math.abs(car.go) > 1.3) { this.to("stop"); return; }
    const free = car.kind === BUS ? [-1] : [1, -1], side = free.find((s) => this.open(this.door(s), car.h));
    tour.hud.drive(false);
    tour.fight.sound.engine(null);
    tour.pad.letGo();
    tour.blend = { from: { ...tour.eye }, t: 0, time: 0.7 };
    if (side) { // 문을 열고 내린다
      this.side = side;
      tour.me.speed = 0;
      if (car.kind !== BIKE) { car.open[side > 0 ? 0 : 1] = 0.03; tour.fight.sound.play("door", null, 0.8); }
      this.to("out");
      return;
    }
    const { long, wide } = SHAPE[car.kind], spot = [[0, -long / 2 - 0.7], [0, long / 2 + 0.7], [-wide / 2 - 0.6, 0], [wide / 2 + 0.6, 0]].find((s) => this.open(s, car.h)); // 두 문이 다 막혔으면 트인 쪽으로 빠져나온다
    const [x, y] = spot ? this.at(...spot) : tour.paths.at[tour.paths.nearest(car.x, car.y)];
    this.drop();
    this.place(x, y);
  }

  place(x, y) { // 차에서 나온 몸을 그 자리에 세운다
    const { me, footing, hero, pivot } = this.tour, h = footing.floor(x, y, me.h + 0.3);
    Object.assign(me, { x, y, h: h.place === "high" ? this.tour.standHigh(x, y, me.h) : h.h, vx: 0, vy: 0, vh: 0, speed: 0, up: false, on: null });
    Object.assign(pivot, { x, y, h: me.h });
    hero.reset();
  }

  // 차에서 손을 뗀다. 차는 그 자리에 남는다. empty: 운전자가 없는 차로 남기는지
  drop(empty = true) {
    const { car, tour } = this;
    if (!car) return;
    const sharePark = empty && (this.driving || this.phase === "out" || car.claimed);
    if (this.driving || this.phase === "out") Object.assign(car, { empty, left: 0 });
    if (empty && this.phase === "go") empty = false;
    if (car.kind !== BIKE && this.phase === "out") tour.fight.sound.play("shut", null, 0.7);
    tour.cars.mine = null;
    if (this.driving) { tour.hud.drive(false); tour.fight.sound.engine(null); tour.pad.letGo(); }
    Object.assign(this, { car: null, near: null, hands: null, jammed: false, out: 0, rest: 0 });
    tour.me.sit = null;
    this.to("");
    // 멀티플레이 방에 있으면 내린 차를 방의 것으로 올린다. 서버가 받으면 tour-multi.js가 이 차를 치운다
    if (sharePark) tour.multi?.onDriverDrop(car);
    car.claimed = false;
  }

  horn() { const { car, tour } = this; if (!car) return; tour.fight.sound.play("horn", null, 0.9); const [x, y] = this.at(0, SHAPE[car.kind].long / 2 + 3); tour.folk.scare(x, y, 5); }

  // ── 운전 ──────────────────────────────────────────────────

  drive(dt) {
    const { tour, car, phase } = this, { me, pad, fight } = tour, { kind } = car, r = RIDES[kind], act = pad.drive(), was = Math.atan2(car.ux, car.uy);
    if (phase === "sink") { this.drown(dt); return; }
    if (phase === "stop") { Object.assign(act, { gas: 0, brake: 1, park: true }); if (Math.abs(car.go) < 1.2) { this.phase = "drive"; this.leave(); if (this.phase !== "drive") return; } }
    if (act.hand) Object.assign(act, { gas: 0, brake: 1, park: true });
    this.slide(car, dt, act);
    if (!this.car) return;
    for (const i of [0, 1]) if (car.open[i]) car.open[i] = Math.max(0, car.open[i] - dt * 3.4); // 문이 닫힌다
    const face = Math.atan2(car.ux, car.uy);
    this.turned = gap(was, face);
    Object.assign(me, { x: car.x, y: car.y, h: car.h, vx: car.ux * car.go, vy: car.uy * car.go, vh: 0, face, turn: Math.PI - face, up: false, on: null });
    me.speed = Math.abs(car.go);
    me.still += dt;
    tour.walked += me.speed * dt;
    if (kind === BIKE) { this.saddle(1); tour.hero.move(me, dt); } else if (tour.first) { this.hold(); tour.hero.move(me, dt); }
    this.mow();
    // 엔진 소리: 변속기가 속도와 페달에서 회전수를 얻는다. 힘 있는 차는 높은 회전수에서 페달을 떼거나 단을 올릴 때 배기관에서 몇 번 터진다
    const dead = car.harm >= 1, box = this.box.step(dt, me.speed, act.gas), high = box.rpm / box.m.red;
    this.lit += dt;
    if (!dead && r.pop && this.lit > 1.2) {
      if (box.shifted > 0 && act.gas > 0.6 && high > 0.55) this.backfire(r.pop * 0.6);
      if (this.prevGas > 0.35 && act.gas < 0.15 && high > 0.5) Object.assign(this, { popLeft: (0.35 + Math.random() * 0.6) * r.pop, popWait: 0.09 });
      this.popLeft = act.gas > 0.3 ? 0 : this.popLeft - dt;
      if (this.popLeft > 0 && (this.popWait -= dt) <= 0) { this.backfire(r.pop * (0.35 + Math.random() * 0.55)); this.popWait = 0.08 + Math.random() * 0.17; }
    }
    this.prevGas = act.gas;
    fight.sound.engine(dead ? null : { voice: r.voice, rpm: box.rpm, load: box.load, speed: me.speed, inside: tour.first, fresh: this.lit < 0.5 });
    if (dead) this.say(`dead${car.id}`, "차가 부서져 더는 달리지 못해요. 내려서 다른 차를 타 보세요.", 4200);
    // 밟아도 나아가지 못하면 빼내는 단추를 보여 준다
    const tries = (act.gas > 0.3 || act.brake > 0.3) && !act.park && !dead && Math.abs(car.go) < 0.7;
    this.stuck = tries ? this.stuck + dt : Math.max(0, this.stuck - dt * (Math.abs(car.go) > 2 ? 3 : 0.4));
    this.jammed = this.stuck > (this.jammed ? 0.2 : 2);
  }

  // 배기관에서 터지는 소리와 머플러 불꽃
  backfire(power = 1) {
    const { car, tour } = this, { fight } = tour, body = SHAPE[car.kind], { burst, sound } = fight;
    sound.pop(hold(power, 0.25, 1));
    const [tx, ty] = this.at(0, -body.long / 2 - 0.12), out = [-car.ux * 3.5, -car.uy * 3.5, 0.25], h = car.h + 0.36;
    burst.sparks([tx, ty, h], out, Math.round(4 + power * 7), { speed: 4.5 + power * 3.5, life: 0.16 });
    burst.chips([tx, ty, h], out, Math.round(2 + power * 4), { size: 0.065, tint: [1.35, 0.62, 0.18], speed: 3.2, life: 0.11 });
    if (power > 0.75) fight.shake = Math.max(fight.shake, 0.09 * power);
  }

  // 끼인 차를 가까운 찻길로 옮긴다
  rescue() {
    const { tour, car } = this, { hud, cars, footing, view, pivot, me } = tour, spot = cars.berth(car.x, car.y, SHAPE[car.kind].long);
    if (!spot || !this.jammed) return;
    this.stuck = 0;
    this.jammed = false;
    hud.fade(true);
    setTimeout(() => {
      if (!tour.scene || this.car !== car) return;
      const [x, y, ux, uy, lane] = spot, h = tour.onBridge(x, y, ux, uy, lane) ?? footing.floor(x, y, tour.carHigh(x, y, ux, uy, lane)).h, body = SHAPE[car.kind];
      Object.assign(car, { x: x - ux * body.nose, y: y - uy * body.nose, ux, uy, h, go: 0, slip: 0, spin: 0, fall: 0, nose: 0, lean: 0, tilt: 0, sway: 0, fixed: 0, axle: null });
      Object.assign(me, { x: car.x, y: car.y, h, speed: 0 });
      Object.assign(pivot, { x: car.x, y: car.y, h });
      Object.assign(view, { heading: Math.atan2(ux, uy), pitch: -0.05, back: 1 });
      hud.fade(false);
    }, 300);
  }

  // 물에 빠졌다: 차는 가라앉고 나는 가까운 길로 나온다
  drown(dt) {
    const { tour, car } = this, { hud, me } = tour;
    car.h -= dt * 1.1;
    car.nose = drift(car.nose, -0.3, 1.5, dt);
    car.go *= Math.exp(-3 * dt);
    car.x += car.ux * car.go * dt;
    car.y += car.uy * car.go * dt;
    Object.assign(me, { x: car.x, y: car.y, vx: 0, vy: 0, speed: 0 });
    if (this.t > 1.1 && !this.rest) { this.rest = 1; hud.fade(true); }
    if (this.t < 1.5) return;
    const { x, y } = car, [px, py] = tour.paths.at[tour.paths.nearest(x, y)];
    this.drop();
    tour.cars.leave(car);
    tour.stand(px, py, Math.atan2(x - px, y - py));
    hud.fade(false);
    hud.say("물에 빠져서 가까운 길로 나왔어요", 3600);
  }

  // ── 구르기 ────────────────────────────────────────────────

  // 차로를 벗어난 차 하나를 dt만큼 굴린다. act: 밟은 정도(gas, brake)와 핸들(steer, 오른쪽이 +). park이면 서도 뒤로 가지 않는다
  slide(car, dt, act = PARK) {
    const r = RIDES[car.kind], body = SHAPE[car.kind], { footing } = this.tour, mine = car === this.car, top = (r.top / 3.6) * (1 - 0.5 * Math.min(1, car.harm)), dead = car.harm >= 1, { gas = 0, brake = 0 } = act;
    if (!dt) return;
    for (const d of car.dents) d.deep = Math.min(d.goal, d.deep + 9 * dt);
    if (!mine) for (const i of [0, 1]) car.open[i] = Math.max(0, car.open[i] - 3 * dt); // 두고 내린 차의 문이 닫힌다
    const slopePull = !car.fall && Math.abs(car.nose || 0) > 0.015 ? -9.8 * Math.sin(car.nose) : 0; // 언덕 중력 (오르막은 -, 내리막은 +)
    const parkHold = r.stop * Math.max(brake, 0.55);
    if (!mine && car.axle && !car.fall && Math.abs(car.go) + Math.abs(car.slip) + Math.abs(car.spin) < 0.03 && Math.abs(slopePull) < parkHold * 0.9 && Math.abs(car.tilt || 0) < 0.4) {
      car.go = car.slip = car.spin = 0; car.brake = 0;
      if (car.kind === BIKE) car.lean = drift(car.lean, -0.17, 4, dt);
      return;
    } // 평지·완만한 경사에 세워 둔 차는 주차 브레이크로 멈춰 있는다. 오토바이는 받침대에 기댄다
    // 앞뒤: 밟고, 멈추고, 언덕 중력을 받아 굴러간다
    let push = 0;
    if (gas && !dead) push = car.go < -0.3 ? r.stop * gas : r.pull * gas * (1 - (0.38 * car.go) / top) * hold((1 - car.go / (top * (0.35 + 0.65 * gas))) * 11, -0.4, 1);
    if (brake) push = car.go > 0.3 ? -r.stop * brake : act.park || dead ? 0 : -r.pull * 0.6 * brake * hold((1 + car.go / (r.back / 3.6)) * 6, 0, 1);
    const drag = 0.00075 * car.go * Math.abs(car.go); // 고속에서도 차종별 최고 속도에 도달하고 내리막 과속만 자연스럽게 억제하는 공기 저항
    const rub = (gas && !dead) || (brake && !act.park) ? 0 : act.park ? parkHold : 0.42 + Math.abs(car.go) * 0.032, was = car.go;
    car.go += (push + slopePull - drag) * dt;
    car.go = Math.sign(car.go) * Math.max(0, Math.abs(car.go) - rub * dt);
    if (mine) this.linger(car, dt);
    if (brake && was > 0 && car.go < 0) car.go = 0;
    if (!car.fall && car.kind !== BIKE && Math.abs(car.tilt || 0) > 0.24) { // 아주 가파른 옆경사(제방 등)에서는 중력으로 옆으로 미끄러진다
      const sideG = 9.8 * Math.sin(Math.abs(car.tilt)) - (act.park ? 3.8 : 2.3);
      if (sideG > 0) car.slip -= Math.sign(car.tilt) * sideG * dt;
    }
    car.brake = drift(car.brake, brake && was > -0.3 ? 1 : 0, 14, dt);
    // 옆: 빠를수록 핸들이 덜 꺾인다
    const lock = Math.min(r.lock, Math.atan((body.base * r.grip) / Math.max(1, car.go * car.go))), goal = act.steer * lock;
    car.bend = drift(car.bend || 0, goal, Math.abs(goal) > Math.abs(car.bend || 0) ? 6 : 10, dt);
    car.steer = -hold(car.bend, -0.48, 0.48);
    const parts = Math.min(24, Math.max(1, Math.ceil((Math.max(Math.abs(car.go), Math.abs(car.slip)) * dt) / 0.24))), step = dt / parts;
    for (let k = 0; k < parts; k++) {
      const { x, y, ux, uy } = car, turn = (-car.go * Math.tan(car.bend)) / body.base + car.spin, by = turn * step, cos = Math.cos(by), sin = Math.sin(by);
      let rx = x + ux * body.rear + (ux * car.go - uy * car.slip) * step, ry = y + uy * body.rear + (uy * car.go + ux * car.slip) * step;
      car.ux = ux * cos - uy * sin;
      car.uy = uy * cos + ux * sin;
      car.x = rx - car.ux * body.rear;
      car.y = ry - car.uy * body.rear;
      car.slip *= Math.exp(-6 * step);
      car.spin *= Math.exp(-5 * step);
      this.walls(car);
      if (mine || Math.abs(car.go) > 0.5) this.traffic(car);
      if (!this.ride(car, step)) { // 오르지 못할 턱이나 건물 안이다
        const v = Math.abs(car.go);
        Object.assign(car, { x, y, ux, uy, go: -car.go * 0.12, slip: 0, spin: 0 });
        if (v > 2.4) this.knock(car, 0, Math.sign(was) * (body.long / 2), v);
        break;
      }
    }
    car.rolled = (car.rolled + car.go * dt + 1e3) % 1e3;
    const corner = Math.atan((car.go * car.go * Math.tan(car.bend)) / body.base / 9.8);
    car.sway = drift(car.sway || 0, car.kind === BIKE ? hold(corner, -0.62, 0.62) : -corner * 0.07, 7, dt); // 오토바이는 도는 쪽으로 눕고, 차는 바깥으로 조금 쏠린다
    car.lean = (car.kind === BIKE ? 0 : car.tilt || 0) + car.sway;
    if (mine && this.phase !== "sink" && footing.floor(car.x, car.y, car.h).h < SHORE && car.h < DEEP) this.splash();
  }

  // 앞의 동네가 아직 지어지지 않았으면 거기 닿기 전에 저절로 느려진다. 보이지 않는 벽에 박히지 않고, 다 지어지면 다시 달린다
  linger(car, dt) {
    const { footing } = this.tour, v = Math.abs(car.go), way = Math.sign(car.go), nose = SHAPE[car.kind].front + 1.5;
    if (v < 1) return;
    const most = (v * v) / 2 / WAIT + nose + 6;
    for (let s = nose; s < most; s += 12) {
      const d = Math.min(s, most);
      if (!footing.beyond(car.x + car.ux * d * way, car.y + car.uy * d * way)) continue;
      const pace = Math.sqrt(2 * WAIT * Math.max(0, d - 12 - nose)); // 그 자리의 한 걸음 앞에서 멈출 빠르기
      if (v > pace) car.go = way * Math.max(pace, v - WAIT * 2 * dt);
      return;
    }
  }

  // 네 바퀴가 디딜 높이에 차를 맞춘다(오토바이는 앞뒤 두 바퀴). 디딜 수 없으면 false
  ride(car, dt) {
    const { footing } = this.tour, body = SHAPE[car.kind], slope = Math.sin(car.nose || 0), was = car.axle, ends = [], step = footing.aloft(car.x, car.y, car.h) ? STEP : KERB; // 다리 위에는 턱이 없다. 진입로가 어긋난 자리는 넘어간다
    for (const [i, along] of [body.front, body.rear].entries()) { // axle: 앞바퀴와 뒷바퀴가 조금 전에 디딘 높이
      const x = car.x + car.ux * along, y = car.y + car.uy * along, high = Math.max(car.h + slope * along, was ? was[i] : -99), first = footing.floor(x, y, high), f = footing.leave(first, x, y, high, car.ux, car.uy);
      if (footing.beyond(x, y)) { if (car === this.car) this.say("edge", "여기까지 둘러볼 수 있어요"); return false; }
      if (f.place === "high" || footing.blocked(x, y, 0, f.h) || (was && f === first && f.h - high > step)) return false;
      ends.push(f);
    }
    car.axle = ends.map((f) => f.h);
    const [f, b] = ends;
    let hFront = f.h, hRear = b.h, wantTilt = 0;
    if (car.kind !== BIKE) { // 네 바퀴의 좌우 높이를 함께 읽어 옆경사에서도 바퀴가 뜨거나 차체가 땅에 박히지 않게 한다
      const side = body.wide * 0.42;
      const sample = (along, s, baseH) => {
        const [wx, wy] = this.at(s * side, along, car), g = footing.floor(wx, wy, Math.max(baseH, car.h + slope * along));
        return g.place !== "high" && !footing.blocked(wx, wy, 0, g.h) && Math.abs(g.h - baseH) < 0.55 ? g.h : baseH;
      };
      const fl = sample(body.front, 1, f.h), fr = sample(body.front, -1, f.h), rl = sample(body.rear, 1, b.h), rr = sample(body.rear, -1, b.h);
      hFront = (fl + fr) * 0.5;
      hRear = (rl + rr) * 0.5;
      wantTilt = hold(Math.atan2((fl + rl) * 0.5 - (fr + rr) * 0.5, side * 2), -0.48, 0.48);
    }
    const wantNose = hold(Math.atan2(hFront - hRear, body.base), -0.68, 0.68);
    let goal = hRear + ((hFront - hRear) * -body.rear) / body.base;
    const mid = footing.floor(car.x, car.y, Math.max(car.h, goal));
    if (mid.place !== "high" && mid.h > goal && mid.h - goal < 0.45) goal = Math.max(goal, mid.h - 0.02); // 볼록한 언덕 마루에서 차 바닥 파고듦 방지
    if (car === this.car) { this.tour.me.roof = f.roof; this.tour.place = f.place; }
    if (!car.fixed || !was) {
      car.fixed = 1;
      car.h = goal;
      car.nose = wantNose;
      car.tilt = wantTilt;
      car.lean = (car.kind === BIKE ? 0 : wantTilt) + (car.sway || 0);
      return true;
    }
    if (car.fall || goal < car.h - 0.3) { // 떨어진다
      if (!car.fall) car.fall = Math.max(0, -car.go * Math.sin(car.nose) * 0.5);
      car.fall += 11 * dt;
      car.h -= car.fall * dt;
      if (car.h > goal) { car.nose = drift(car.nose, hold(car.nose - 0.18, -0.45, 0.35), 2, dt); return true; }
      if (car.fall > 4.5 && goal > SHORE) { this.tour.fight.sound.play("crash", [car.x, car.y], 0.9); if (car === this.car) this.tour.fight.shake = 0.8; this.tour.cars.hurt(car, car.fall / 60); car.rock = { t: 0, dive: 0.05, roll: 0.02 }; }
      car.fall = 0;
      car.h = goal;
    } else {
      car.h = drift(car.h, goal, 22 + Math.abs(car.go), dt);
      if (goal > car.h) car.h = Math.max(car.h, goal - 0.025); // 오르막에서 바퀴가 노면 아래로 잠기지 않게
    }
    car.nose = drift(car.nose, wantNose, 20, dt);
    car.tilt = drift(car.tilt || 0, wantTilt, 18, dt);
    return true;
  }

  // 벽과 기둥에 부딪힌다. 가장 깊이 들어간 곳부터 밀어낸다
  walls(car) {
    const { footing } = this.tour, up = footing.aloft(car.x, car.y, car.h); // 다리 위에서는 밑에 선 것에 부딪히지 않는다
    for (let turn = 0; turn < 3; turn++) {
      let worst = 0.004, hit = null;
      for (const [side, along, r] of DISCS[car.kind]) {
        const [x, y] = this.at(side, along, car), pad = Math.max(0, r - 0.6), seen = new Set();
        for (const [ox, oy] of pad ? [[0, 0], [pad, pad], [-pad, pad], [pad, -pad], [-pad, -pad]] : [[0, 0]]) {
          const cell = footing.near(x + ox, y + oy);
          if (seen.has(cell)) continue;
          seen.add(cell);
          for (const w of cell) {
            if (car.h + 0.4 > w.high || car.h + 1.5 < w.low || w.high < -6 || (up && footing.below(w, car.h))) continue; // 물가의 턱은 막지 않는다. 넘어가면 빠진다
            const [d, cx, cy] = reach(w, x, y), deep = r + w.thick - d;
            if (deep > worst && d > 1e-4) { worst = deep; hit = [side, along, r, (x - cx) / d, (y - cy) / d, deep]; }
          }
        }
      }
      if (!hit) return;
      const [side, along, r, nx, ny, deep] = hit, a = along - (nx * car.ux + ny * car.uy) * r, b = side - (ny * car.ux - nx * car.uy) * r, v = this.bounce(car, nx, ny, a, 1);
      car.x += nx * deep;
      car.y += ny * deep;
      if (v > 2.4) this.knock(car, b, a, v);
    }
  }

  // (nx, ny) 쪽으로 밀어내는 것에 앞뒤 along(m) 자리가 닿았다. 파고드는 속도를 없애고 돌린다. share: 내가 튕겨 나는 몫, vx와 vy: 상대의 속도. 부딪힌 빠르기를 돌려준다
  bounce(car, nx, ny, along, share, vx = 0, vy = 0) {
    const { long, wide } = SHAPE[car.kind], k = (long * long + wide * wide) / 12, on = nx * car.ux + ny * car.uy, side = ny * car.ux - nx * car.uy, v = car.go * on + (car.slip + car.spin * along) * side - vx * nx - vy * ny;
    if (v >= 0) return 0;
    const j = (-v * 1.12 * share) / (1 + (along * side) ** 2 / k);
    car.go += j * on;
    car.slip += j * side;
    car.spin = hold(car.spin + (j * along * side) / k, -2.6, 2.6);
    return -v;
  }

  // 둘레의 다른 차와 부딪힌다. 무거운 쪽이 덜 밀린다. 친구 차·공유 주차 차량은 밀거나 부수지 못하고 내 차만 튕긴다
  traffic(car) {
    const { cars, time } = this.tour, me = SHAPE[car.kind], m = RIDES[car.kind].mass;
    const others = cars.extra?.length ? [...cars.near, ...cars.extra] : cars.near;
    for (const o of others) {
      const b = SHAPE[o.kind];
      if (o === car || !o.lane || Math.abs(o.h - car.h) > 2 || Math.hypot(o.x - car.x, o.y - car.y) > (me.long + b.long) / 2 + 0.6) continue;
      let worst = 0.004, hit = null;
      for (const [side, along, r] of DISCS[car.kind]) {
        const [x, y] = this.at(side, along, car), t = brush({ x: o.x, y: o.y, ux: o.ux, uy: o.uy, long: b.long / 2, wide: b.wide / 2 }, x, y);
        if (r - t.d > worst) { worst = r - t.d; hit = [side, along, r, t.nx, t.ny]; }
      }
      if (!hit) continue;
      const fixed = !!(o.peer || o.shared);
      const [side, along, r, nx, ny] = hit, weight = RIDES[o.kind].mass, share = fixed ? 1 : weight / (weight + m), slip = o.slip || 0, ox = o.ux * o.go - o.uy * slip, oy = o.uy * o.go + o.ux * slip;
      const a = along - (nx * car.ux + ny * car.uy) * r, s = side - (ny * car.ux - nx * car.uy) * r, [x, y] = this.at(s, a, car), v = this.bounce(car, nx, ny, a, share, ox, oy), give = !fixed && o.lane.loose ? 1 - share : 0;
      car.x += nx * worst * (1 - give);
      car.y += ny * worst * (1 - give);
      if (give) { o.x -= nx * worst * give; o.y -= ny * worst * give; o.fixed ||= 1; }
      if (v < 0.4) continue;
      if (fixed) { if (v >= 2) this.knock(car, s, a, v); continue; }
      const [os, oa] = this.into(x, y, o), f = v * 1.12 * (1 - share), turn = (oa * -(ny * o.ux - nx * o.uy) * f) / ((b.long ** 2 + b.wide ** 2) / 12);
      cars.kick(o, -nx * f * (o.lane.loose ? 1 : 2.4), -ny * f * (o.lane.loose ? 1 : 2.4), turn);
      if (!o.lane.loose) Object.assign(o, { pinned: Math.max(o.pinned, 1 + v * 0.3), waited: Math.max(o.waited, 1.2), held: true }); // 받힌 차는 서서 경적을 울린다
      if (v < 2 || time < (o.bumped || 0)) continue;
      o.bumped = time + 0.5;
      cars.dent(o, oa, os, 0.03 + v * 0.03, 0, v / 55);
      o.rock = { t: 0, dive: -(nx * o.ux + ny * o.uy) * hold(v * 0.006, 0, 0.09), roll: (ny * o.ux - nx * o.uy) * hold(v * 0.008, 0, 0.12) };
      this.knock(car, s, a, v);
    }
  }

  // 차의 [왼쪽 side, 앞 along] 자리가 v(m/s)로 부딪혔다: 우그러지고 불꽃이 튄다
  knock(car, side, along, v) {
    const { fight, cars, folk, time } = this.tour, { burst, sound } = fight, p = hold(v / 14, 0.1, 1), [x, y] = this.at(side, along, car), out = [(car.x - x) * 0.3, (car.y - y) * 0.3, 0.6];
    if (time < (car.bumped || 0)) return;
    car.bumped = time + 0.45;
    cars.dent(car, along, side, 0.02 + v * 0.028, 0, v / (car.kind === BUS ? 130 : 80));
    sound.play(v > 6 ? "smash" : "crash", [x, y], 0.35 + p * 0.6);
    burst.sparks([x, y, car.h + 0.6], out, Math.round(4 + p * 12), { speed: 3 + p * 4 });
    if (car === this.car) fight.shake = Math.max(fight.shake, p * 1.1);
    if (v < 6) return;
    burst.chips([x, y, car.h + 0.8], out, Math.round(5 + p * 10), { size: 0.02, tint: [0.95, 1.05, 1.1], speed: 3.6, life: 1.6 });
    burst.chips([x, y, car.h + 0.7], out, Math.round(3 + p * 5), { size: 0.045, tint: cars.tint(car), speed: 3, life: 2 });
    burst.smoke([x, y, car.h + 0.6], out, 5, { size: 0.2, tint: [0.72, 0.72, 0.73], speed: 1.6, life: 1, cover: 0.4 });
    folk.scare(x, y, 10);
  }

  // 길 위의 사람: 달려오면 옆으로 뛰어 비키고, 받히면 넘어지고, 천천히 닿으면 밀려난다
  mow() {
    const { car, tour } = this, { folk, cars, time } = tour, { long, wide } = SHAPE[car.kind], v = Math.abs(car.go), way = Math.sign(car.go) || 1;
    for (const p of folk.list) {
      if (!p.way || Math.abs(p.x - car.x) > 26 || Math.abs(p.y - car.y) > 26 || Math.abs(p.h - car.h) > 1.6) continue;
      const [b, a] = this.into(p.x, p.y), s = Math.sign(b) || 1, on = a * way - long / 2, out = [-car.uy * s, car.ux * s], lies = p.mood === "down" || p.mood === "rise";
      if (Math.abs(a) < long / 2 + 0.3 && Math.abs(b) < wide / 2 + 0.3) {
        const over = wide / 2 + 0.34 - Math.abs(b), away = Math.abs(a) > long / 2 - 0.3 && v < 2.4 ? [car.ux * Math.sign(a), car.uy * Math.sign(a)] : out;
        if (!lies && v > 2.4 && folk.hit(p, car.ux * way + out[0] * 0.5, car.uy * way + out[1] * 0.5, Math.min(2.6, v / 5), [car.x, car.y])) {
          folk.event("crash", p);
          car.go *= car.kind === BUS ? 0.97 : 0.88;
          if (v > 6) { cars.dent(car, a, b, 0.02 + v * 0.004, 1, 0.008); tour.fight.shake = Math.max(tour.fight.shake, 0.3); }
          folk.scare(p.x, p.y, 11);
        } else if (over > 0) p.push = [away[0] * (1.2 + over * 5), away[1] * (1.2 + over * 5)];
      } else if (v > 3 && !lies && on > 0 && on < v * 1.1 + 1 && Math.abs(b) < wide / 2 + 0.6 && time > (p.leapt || 0)) {
        p.leapt = time + 1.6;
        if (folk.luck() < 0.85) folk.dodge(p, out[0] * 7, out[1] * 7, [car.x, car.y]);
      }
    }
  }

  splash() {
    const { car, tour } = this, { burst, sound } = tour.fight, up = [0, 0, 1];
    this.to("sink");
    this.rest = 0;
    car.fall = 0;
    car.go *= 0.35;
    sound.play("water", null, 1);
    sound.engine(null);
    tour.fight.shake = 0.9;
    for (const along of [-1.5, 0, 1.5]) { const [x, y] = this.at(0, along); burst.smoke([x, y, car.h + 0.8], up, 7, { size: 0.5, tint: [0.92, 0.96, 1], speed: 4.5, life: 1.1, cover: 0.6 }); burst.chips([x, y, car.h + 0.9], up, 10, { size: 0.05, tint: [0.8, 0.9, 1], speed: 5.5, life: 1.2 }); }
  }

  // ── 눈 ────────────────────────────────────────────────────

  lens(dt) {
    const { car, tour } = this, { view, pad, footing, pivot, first, wide } = tour, r = RIDES[car.kind], fast = hold(Math.abs(car.go) / (r.top / 3.6), 0, 1), face = Math.atan2(car.ux, car.uy), idle = performance.now() - pad.looking;
    const { x: cx, y: cy, h: ch } = car;
    if (Math.hypot(pivot.x - cx, pivot.y - cy) > 9) Object.assign(pivot, { x: cx, y: cy, h: ch });
    pivot.x = drift(pivot.x, cx, 22 + 26 * fast, dt);
    pivot.y = drift(pivot.y, cy, 22 + 26 * fast, dt);
    pivot.h = drift(pivot.h, ch, 10, dt);
    if (first) {
      const [side, high, along] = r.eye, cn = Math.cos(car.nose || 0), sn = Math.sin(car.nose || 0), cl = Math.cos(car.lean || 0), sl = Math.sin(car.lean || 0);
      const outSide = side * cl - high * sl, outUp = side * sl + high * cl, [x, y] = this.at(outSide, along * cn - outUp * sn);
      view.heading += this.turned || 0; // 차가 도는 만큼 눈도 같이 돈다
      if (idle > 1100) { view.heading += gap(view.heading, face) * (1 - Math.exp(-2.6 * dt)); view.pitch = drift(view.pitch, car.kind === BIKE ? -0.2 : -0.1, 1.6, dt); }
      this.turned = 0;
      tour.hidden = true;
      return { x, y, h: car.h + along * sn + outUp * cn, heading: view.heading, pitch: view.pitch + car.nose * 0.7, fov: (360 / Math.PI) * Math.atan(Math.tan(((wide ? 58 : 74) + 16 * fast) * (Math.PI / 360)) / (view.zoom * view.near)) };
    }
    this.swing = idle < 700 && this.driving ? 0 : Math.max(0, this.swing - dt);
    if (this.swing) view.heading += gap(view.heading, face) * (1 - Math.exp(-3.4 * dt));
    else if (idle > 700) { // 손을 떼면 눈이 차 뒤로 돌아온다
      view.heading += Math.sin(gap(view.heading, face)) * 2.7 * Math.min(1, Math.abs(car.go) / 3) * dt;
      view.pitch = drift(view.pitch, -0.1, 0.9 * Math.min(1, Math.abs(car.go) / 3), dt);
    }
    const H = view.heading, P = view.pitch, flat = Math.cos(P), far = r.far * (view.far / 3.9) * (1 + 0.18 * fast), up = pivot.h + r.high, tx = pivot.x - Math.sin(H) * flat * far, ty = pivot.y - Math.cos(H) * flat * far, th = up - Math.sin(P) * far;
    footing.movers = [];
    const free = footing.clear(pivot.x, pivot.y, up, tx, ty, th), near = free < 1 ? Math.max(0.12, free - 0.3 / far) : 1, b = view.back = free < view.back ? near : drift(view.back, near, 4, dt), x = mix(pivot.x, tx, b), y = mix(pivot.y, ty, b), low = footing.floor(x, y, car.h);
    tour.hidden = false;
    view.gap = far * b;
    return { x, y, h: Math.min(Math.max(mix(up, th, b), low.h + 0.35), low.roof - 0.22), heading: H, pitch: P, fov: (360 / Math.PI) * Math.atan(Math.tan(((wide ? 54 : 70) + 18 * fast) * (Math.PI / 360)) / view.near) };
  }

  // ── 구역을 넘거나 다시 열 때 ──────────────────────────────

  pack() { // 몰던 차를 적어 둔다
    const { car } = this;
    return this.phase === "drive" || this.phase === "stop" ? { kind: car.kind, luck: car.luck, harm: car.harm, dents: car.dents.map((d) => ({ ...d })), go: car.go, h: car.h, face: Math.atan2(car.ux, car.uy), rolled: car.rolled } : null;
  }

  unpack({ kind, luck, harm, dents, go, h, face, rolled }) { // 적어 둔 차를 내가 선 자리에 다시 놓고 탄다
    const { me, cars, footing } = this.tour, f = footing.floor(me.x, me.y, h);
    this.car = cars.mine = cars.bring(kind, me.x, me.y, f.place !== "high" && Math.abs(f.h - h) < 1.2 ? f.h : me.h, face);
    Object.assign(this.car, { luck, harm, dents, rolled, bare: kind === BIKE });
    me.h = this.car.h;
    this.start();
    this.car.go = go * 0.4;
  }
}
