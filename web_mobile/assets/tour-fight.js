// 3D 임장의 주먹과 총. 단추를 읽어 때리고 겨누고 쏘고, 맞은 것마다 다르게 튀게 한다.
// 총에 맞으면 피가 튀고 바닥에 핏자국이 남으며, 일정 수준 이상 맞은 사람은 다시 일어나지 않는다. 학교 안에서는 쓸 수 없다.
import { Group, Matrix4 } from "./vendor/three.js?v=188c";
import { air } from "./tour-air.js?v=20261226cards13";
import { GRIP, hands, HOLD, MUZZLE, pistol, PORT } from "./tour-arms.js?v=20261226cards13";
import { spot } from "./tour-body.js?v=20261226cards13";
import { Burst } from "./tour-burst.js?v=20261226cards13";
import { HERO } from "./tour-hero.js?v=20261226cards13";
import { season } from "./tour-tree.js?v=20261226cards13";
import { ease, mix } from "./tour-mold.js?v=20261226cards13";
import { Sound } from "./tour-sound.js?v=20261226cards13";
import { inside } from "./tour-world.js?v=20261226cards13";

const { shoulder: SHOULDER, wrist: WRIST } = HERO.rig;
// 이어 때리는 차례: 왼손, 오른손, 앞차기. at은 맞는 때(전체의 몫), power가 1을 넘으면 한 번에 쓰러진다
const BLOWS = [{ long: 0.33, at: 0.4, power: 0.6, reach: 1.3, hand: 0 }, { long: 0.38, at: 0.42, power: 0.85, reach: 1.3, hand: 1 }, { long: 0.62, at: 0.46, power: 1.5, reach: 1.55, leg: true }];
const ROUNDS = 12, PACE = 0.16, RELOAD = 1.2, RANGE = 240; // 한 탄창, 이어 쏘는 간격(초), 갈아 끼우는 시간(초), 닿는 거리(m)
const LEFT = [0.14, 1.41, 0.25], RIGHT = [-0.13, 1.38, 0.18], BAR = [0.215, 1.115, 0.3]; // 막고 선 두 주먹, 퀵보드 손잡이를 쥔 왼손목

const drift = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), gap = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from)), hold = (v, a, b) => Math.min(b, Math.max(a, v));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1e-6; return a.map((v) => v / l); };
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const past = (from, d, s) => from.map((v, i) => v + d[i] * s);

export class Fight {
  // tour: 임장의 본체, schools: 학교 터의 고리들
  constructor(tour, schools) {
    Object.assign(this, { tour, schools, armed: false, out: 0, raise: 0, heat: 0, wait: 0, queue: 0, rounds: ROUNDS, reload: 0, kick: 0, back: 0, blow: null, combo: 0, guard: 0, up: 0, shake: 0, stop: 0, look: null, far: 40, mark: null });
    this.sound = new Sound();
    this.burst = new Burst((x, y, h) => tour.footing.floor(x, y, h).h);
    [this.frame, this.slide] = pistol();
    [this.grip, this.palm] = hands();
    this.gun = new Group();
    this.gun.add(this.frame, this.slide, this.grip, this.palm);
    this.gun.matrixAutoUpdate = this.gun.visible = false;
    this.group = [this.gun, ...this.burst.group];
    tour.folk.event = (what, p) => {
      this.sound.play(what, [p.x, p.y], what === "crash" ? 1 : 0.7);
      if (what === "crash") { this.burst.pow([p.x, p.y, p.h + 1.1], [0, 0, 1], 1.2); this.shake = 0.7; }
      if (what === "fall" && p.dead && !p.bled) { p.bled = true; const chest = tour.folk.body(p)[1]; this.burst.pool(chest[0], chest[1], p.h); }
    };
  }

  // ── 단추 ──────────────────────────────────────────────────

  arm(on = !this.armed) {
    const { hud } = this.tour;
    if (on && this.quiet()) { hud.say("학교 안에서는 총을 꺼낼 수 없어요"); return; }
    Object.assign(this, { armed: on, blow: null, queue: 0, look: null, mark: null, heat: on ? 0.8 : 0 });
    hud.armed(on, this.rounds);
    this.sound.play("draw", null, 0.7);
    if (on && !this.told) { this.told = true; hud.say(this.tour.gaze.desk ? "왼쪽 단추로 쏘고, 오른쪽 단추로 당겨서 겨눠요" : "쏘기를 누른 채 밀면 조준이 움직여요. 화면을 톡 눌러도 조준점으로 쏴요.", 4600); }
  }

  // 손가락으로 화면을 톡 눌렀을 때. 어디를 누르든 조준점이 가리키는 쪽으로 쏜다
  shoot() {
    this.look = null;
    this.queue = 1;
    this.heat = 1.8;
  }

  // 마우스로 화면의 한 점을 눌러 그곳을 쏜다
  shootAt(px, py) {
    const ray = this.tour.rayAt(px, py), from = this.start(), seen = this.seek(from, ray, 0.075), hit = this.trace(from, ray, RANGE);
    this.look = { at: seen ? this.tour.folk.body(seen)[1].slice(0, 3) : hit ? hit.at : past(from, ray, 60), who: seen, left: 0.5 };
    this.queue = 1;
    this.heat = 1.8;
  }

  quiet() { const { me } = this.tour; return this.schools.some((ring) => inside(me.x, me.y, ring)); }

  // ── 때마다 ────────────────────────────────────────────────

  // 걷기 전에 부른다. 돌려주는 값은 몸이 볼 쪽(face)과 걸음이 느려지는 몫(slow)이다
  move(dt) {
    const { tour } = this, { me, pad, folk, hud } = tour, press = pad.take("pulled");
    let held = pad.trigger;
    this.calm(dt);
    if (this.look && (this.look.left -= dt) < 0) this.look = null;
    if ((press || held || this.armed) && this.quiet()) { // 학교에 들어서면 거둔다
      if (press || this.armed) hud.say("학교 안에서는 주먹과 총을 쓸 수 없어요");
      if (this.armed) this.arm(false);
      this.queue = 0;
      held = false;
    } else if (press) this.queue = Math.min(2, this.queue + press);
    const stance = this.armed ? this.shooting(dt, held) : this.boxing(dt, held);
    this.out = drift(this.out, this.armed ? 1 : 0, 11, dt);
    this.up = drift(this.up, !this.armed && (this.blow || this.guard) ? 1 : 0, this.blow ? 24 : 9, dt);
    if (this.armed && due(this, "sought", 0.07)) {
      const from = this.start(), d = tour.rayAt();
      this.mark = this.seek(from, d, 0.055);
      this.far = this.trace(from, d, RANGE)?.far ?? 90;
      if (this.mark && this.raise > 0.7 && Math.hypot(this.mark.x - me.x, this.mark.y - me.y) < 12) folk.threaten(this.mark, me.x, me.y);
    }
    hud.aim(this.armed, !!this.mark, 7 + this.kick * 15 + Math.min(9, me.speed * 1.1));
    return stance;
  }

  // 흔들림과 반동이 잦아들고, 기다리다 못한 차가 경적을 울린다
  calm(dt) {
    const { tour, sound } = this;
    for (const name of ["heat", "wait", "guard"]) this[name] = Math.max(0, this[name] - dt);
    this.kick *= Math.exp(-13 * dt);
    this.shake *= Math.exp(-9 * dt);
    this.back = Math.max(0, this.back - dt * 11);
    if (due(this, "honked", 0.4)) for (const c of tour.cars.cars) if (c.waited > 1.6 && c.seen) { c.waited = -2.5 - Math.random() * 3; sound.play("horn", [c.x, c.y], 0.9); }
  }

  // 탈것에 탄 동안에는 싸우지 않는다. 들고 있던 총은 거둔다
  sheathe(dt) {
    if (this.armed) this.arm(false);
    this.blow = null;
    this.queue = 0;
    this.calm(dt);
    this.guard = 0;
    for (const name of ["out", "up", "raise"]) this[name] = drift(this[name], 0, 11, dt);
  }

  shooting(dt, held) {
    const { tour, sound } = this, { me, hud } = tour, wants = held || this.queue > 0;
    if (wants) this.heat = 1.8;
    if (this.reload) {
      this.reload = Math.max(0, this.reload - dt);
      if (!this.reload) { this.rounds = ROUNDS; hud.rounds(ROUNDS); }
    }
    const ready = !this.reload && (this.heat > 0 || (me.speed < 2.2 && !tour.riding));
    this.raise = drift(this.raise, ready ? 1 : 0, wants ? 26 : 9, dt);
    if (wants && this.raise > 0.82 && !this.wait && !this.reload) {
      this.queue = Math.max(0, this.queue - 1);
      if (this.rounds) this.fire();
      if (!this.rounds) { this.reload = RELOAD; this.queue = 0; sound.play("reload", null, 0.8); hud.say("탄창을 갈아 끼우는 중", 1000); }
    }
    if (!ready && this.raise < 0.4) return {};
    const to = this.goal();
    return tour.riding ? { slow: 1 } : { face: Math.atan2(to[0] - me.x, to[1] - me.y), slow: 0.62 };
  }

  boxing(dt, held) {
    const { tour, sound } = this, { me, pad, view, folk, footing } = tour;
    this.raise = drift(this.raise, 0, 9, dt);
    let b = this.blow;
    if ((this.queue || held) && (!b || b.t > b.long * 0.8)) {
      const foe = this.foe(), away = foe ? Math.hypot(foe.x - me.x, foe.y - me.y) : 0, to = foe ? Math.atan2(foe.x - me.x, foe.y - me.y) : tour.first && me.speed < 0.8 ? view.heading : me.face;
      const kind = tour.riding ? BLOWS[gap(me.face, to) < 0 ? 0 : 1] : BLOWS[this.guard || b ? this.combo : 0];
      this.combo = (BLOWS.indexOf(kind) + 1) % 3;
      this.queue = Math.max(0, this.queue - 1);
      b = this.blow = { ...kind, t: 0, foe, to, dash: foe ? hold(away - 0.8, 0, 1.7) : 0.22, done: false };
      sound.play("swing", null, 0.8);
    }
    if (!b) return {};
    if (b.foe) b.to = Math.atan2(b.foe.x - me.x, b.foe.y - me.y);
    if (b.foe && tour.first) { if (performance.now() - pad.looking > 250) view.heading += gap(view.heading, b.to) * (1 - Math.exp(-9 * dt)); } // 스스로 둘러보는 동안에는 시선을 끌지 않는다
    else if (b.foe && performance.now() - pad.looking > 500) { // 상대가 내 등에 가리지 않게 눈이 비스듬히 돌아간다
      view.heading += gap(view.heading, b.to + (gap(b.to, view.heading) > 0.3 ? 0.62 : -0.62)) * (1 - Math.exp(-3.2 * dt));
      view.pitch = drift(view.pitch, -0.1, 3, dt);
    }
    const strike = b.long * b.at;
    if (b.t < strike && !tour.riding) footing.move(me, (Math.sin(b.to) * b.dash * dt) / strike, (Math.cos(b.to) * b.dash * dt) / strike); // 한 걸음 파고든다
    b.t += dt;
    if (b.t >= strike && !b.done) { b.done = true; this.land(b); folk.scare(me.x, me.y, 7); }
    if (b.t >= b.long) { this.blow = null; this.guard = 0.9; }
    return tour.riding ? { slow: 1 } : { face: b.to, slow: 0.25 };
  }

  foe() { // 손이 닿을 만한 가장 가까운 사람. 보는 쪽에 있는 사람을 먼저 고른다
    const { me, view, folk, riding } = this.tour;
    let best = 3.4, found = null;
    for (const p of folk.list) {
      const d = Math.hypot(p.x - me.x, p.y - me.y);
      if (d > (riding ? 2.2 : 2.7) || p.mood === "down" || p.fall || Math.abs(p.h - me.h) > 1.2) continue;
      const off = Math.min(Math.abs(gap(view.heading, Math.atan2(p.x - me.x, p.y - me.y))), Math.abs(gap(me.face, Math.atan2(p.x - me.x, p.y - me.y)))), score = d + off * 0.9;
      if (off < 1.5 && score < best) { best = score; found = p; }
    }
    return found;
  }

  land({ foe, to, reach, power, leg }) { // 주먹이나 발이 닿는 순간
    const { me, folk } = this.tour, { burst, sound } = this, dx = Math.sin(to), dy = Math.cos(to), high = me.h + (leg ? 1.12 : 1.46);
    const p = foe && Math.hypot(foe.x - me.x, foe.y - me.y) < reach ? foe : folk.list.find((o) => { const ax = o.x - me.x, ay = o.y - me.y, on = ax * dx + ay * dy; return on > 0 && on < reach && Math.abs(ax * dy - ay * dx) < 0.45 && Math.abs(o.h - me.h) < 1.2; });
    if (p && folk.hit(p, dx, dy, power, [me.x, me.y])) {
      burst.pow([p.x - dx * 0.2, p.y - dy * 0.2, p.h + (leg ? 1.12 : 1.5)], [-dx, -dy, 0.4], leg ? 1.25 : 0.95);
      sound.play(leg ? "kick" : "punch", null, 0.95);
      this.stop = leg ? 0.075 : 0.05; // 맞는 순간 아주 잠깐 멈칫한다
      this.shake = leg ? 0.6 : 0.35;
      return;
    }
    const hit = this.trace([me.x, me.y, high], [dx, dy, 0], reach - 0.25);
    if (!hit || hit.who) return;
    burst.smoke(hit.at, hit.n, 4, { size: 0.05, life: 0.5, cover: 0.35 });
    sound.play(hit.car ? "crash" : hit.what === "wall" ? "punch" : "metal", null, 0.6);
    if (hit.car) { // 맞은 자리가 우그러지고 차가 기우뚱한다
      const { car, spot: [along, side, up] } = hit;
      Object.assign(car, { waited: 99, held: true, rock: { t: 0, dive: 0, roll: Math.sign(side) * (leg ? 0.06 : 0.03) } });
      this.tour.cars.dent(car, along, side, leg ? 0.11 : 0.07, up, leg ? 0.1 : 0.06);
      burst.sparks(hit.at, hit.n, 5, { speed: 3 });
    }
    this.shake = 0.3;
  }

  // 나와 부딪힌 차가 (x, y)에서 부서진다. power는 0.15(뛰어와 부딪힘)에서 1(빠른 차에 받힘)까지
  wreck(car, x, y, power) {
    const { me, folk, cars } = this.tour, { burst, sound } = this, p = hold(power, 0.15, 1), at = [x, y, me.h + 0.8], back = unit([me.x - x, me.y - y, 0.35]), up = unit([(me.x - x) * 0.6, (me.y - y) * 0.6, 0.5]);
    this.shake = Math.max(this.shake, p * 0.9);
    if (p < 0.3) { sound.play("crash", null, 0.4 + p); burst.sparks(at, back, 5, { speed: 3 }); return; }
    sound.play("smash", null, 0.55 + p * 0.45);
    this.stop = 0.03 + p * 0.05;
    burst.pow(at, back, 0.9 + p * 0.5);
    burst.sparks(at, back, 8 + p * 12, { speed: 7 });
    burst.chips(at, up, 10 + p * 14, { size: 0.02, tint: [0.95, 1.05, 1.1], speed: 4.2, life: 1.8 }); // 유리
    burst.chips(at, up, 5 + p * 6, { size: 0.05, tint: cars.tint(car), speed: 3.4, life: 2.4 }); // 칠한 조각
    burst.chips(at, up, 5, { size: 0.026, tint: [1.1, 0.3, 0.06], speed: 3.8, life: 2.2 }); // 깜빡이 조각
    burst.smoke(at, up, 7, { size: 0.2, tint: [0.72, 0.72, 0.73], speed: 1.8, life: 1.1, cover: 0.45 });
    if (!this.armed) this.guard = Math.max(this.guard, 1.2); // 다리를 벌리고 두 팔로 받아 낸다
    folk.scare(me.x, me.y, 9);
    setTimeout(() => sound.play("horn", [car.x, car.y], 0.9), 420);
  }

  // 부서진 차의 엔진에서 김이 오른다. 못 쓰게 된 차에서는 검은 연기가 난다
  steam(dt) {
    const { eye, cars } = this.tour;
    for (const c of cars.near) {
      if (c.harm < 0.3 || !c.seen || c.far > 90 || (c.puff = (c.puff || 0) - dt) > 0 || this.burst.list.length > 190) continue;
      c.puff = c.far < 35 ? 0.09 : 0.2;
      const [along, high] = cars.engine(c), side = (Math.random() - 0.5) * 0.9, bitten = c.dents.reduce((most, d) => (d.along * along > 0 && Math.abs(d.along) > 1.5 ? Math.max(most, d.deep) : most), 0), on = along - Math.sign(along) * bitten * 0.6;
      this.burst.fume([c.x + c.ux * on - c.uy * side, c.y + c.uy * on + c.ux * side, c.h + high + 0.05], c.harm >= 1, eye.h > 60 ? 2 : 1);
    }
  }

  // ── 쏘기 ──────────────────────────────────────────────────

  start() { // 눈과 나 사이에 있는 것은 건너뛰고 셈한다
    const { eye, view, first } = this.tour;
    return past([eye.x, eye.y, eye.h], this.tour.rayAt(), first ? 0.05 : Math.max(0.05, view.gap - 0.3));
  }

  goal() { // 지금 겨누는 곳
    if (this.look) return this.look.at;
    if (this.mark) return this.tour.folk.body(this.mark)[1].slice(0, 3);
    return past(this.start(), this.tour.rayAt(), Math.max(6, this.far));
  }

  // 겨눈 줄 가까이에 있고 가리지 않은 사람. slack은 벗어나도 되는 각(라디안)
  seek(from, d, slack) {
    const { folk, footing } = this.tour;
    let best = 1, found = null;
    for (const p of folk.list) {
      const far = Math.hypot(p.x - from[0], p.y - from[1]);
      if (far > 85 || p.fall || p.dead) continue;
      for (const [x, y, h, r] of folk.body(p)) {
        const to = [x - from[0], y - from[1], h - from[2]], along = dot(to, d);
        if (along < 0.4) continue;
        const off = Math.hypot(...to.map((v, i) => v - d[i] * along)) / along, most = slack + r / along;
        if (off / most < best) { best = off / most; found = p; }
      }
    }
    if (!found) return null;
    const [x, y, h] = folk.body(found)[1], to = unit([x - from[0], y - from[1], h - from[2]]), far = Math.hypot(x - from[0], y - from[1], h - from[2]);
    return footing.hit(from, to, far - 0.3) ? null : found;
  }

  // from에서 d 쪽으로 가다 처음 닿는 것: { far, at, n, what, who나 car나 sign이나 wall }
  trace(from, d, most) {
    const { footing, folk, cars, signs } = this.tour;
    let hit = footing.hit(from, d, most), best = hit ? hit.far : most;
    const [x, y, h] = from, [dx, dy, dh] = d;
    for (const p of folk.list) {
      const ax = p.x - x, ay = p.y - y;
      if (ax * dx + ay * dy < -2 || Math.abs(ax * dy - ay * dx) > 1.8) continue;
      const parts = folk.body(p);
      for (let k = 0; k < parts.length; k++) {
        const [u, v, w, r] = parts[k], to = [u - x, v - y, w - h], along = dot(to, d), off = dot(to, to) - along * along;
        if (off > r * r || along < 0) continue;
        const far = along - Math.sqrt(r * r - off);
        if (far > 0 && far < best) { best = far; const at = past(from, d, far); hit = { far, n: unit([at[0] - u, at[1] - v, at[2] - w]), what: "who", who: p, part: k }; }
      }
    }
    for (const c of [...cars.cars, ...cars.still]) {
      if (!c.seen || Math.hypot(c.x - x, c.y - y) > best + 7) continue;
      const [long, wide, tall] = cars.size(c), o = [(x - c.x) * c.ux + (y - c.y) * c.uy, -(x - c.x) * c.uy + (y - c.y) * c.ux, h - c.h - 0.2], e = [dx * c.ux + dy * c.uy, -dx * c.uy + dy * c.ux, dh], low = [-long / 2, -wide / 2, 0], high = [long / 2, wide / 2, tall - 0.2];
      let near = 0, far = best, side = 0;
      for (let k = 0; k < 3; k++) {
        const s = 1 / (Math.abs(e[k]) < 1e-9 ? 1e-9 : e[k]), a = (low[k] - o[k]) * s, b = (high[k] - o[k]) * s;
        if (Math.min(a, b) > near) { near = Math.min(a, b); side = k; }
        far = Math.min(far, Math.max(a, b));
      }
      if (near <= 0 || near >= far) continue;
      best = near;
      const n = [0, 0, 0];
      n[side] = -Math.sign(e[side]);
      hit = { far: near, n: [n[0] * c.ux - n[1] * c.uy, n[0] * c.uy + n[1] * c.ux, n[2]], what: "car", car: c, spot: past(o, e, near).map((v, i) => v + (i === 2 ? 0.2 : 0)), face: n };
    }
    for (const s of signs.panels) {
      const down = dx * s.nx + dy * s.ny;
      if (down > -1e-6) continue;
      const far = ((s.a[0] - x) * s.nx + (s.a[1] - y) * s.ny) / down, high = h + dh * far;
      if (far < 0.05 || far >= best || high < s.low || high > s.high) continue;
      const u = (x + dx * far - s.a[0]) * -s.ny + (y + dy * far - s.a[1]) * s.nx;
      if (u < 0 || u > s.long) continue;
      best = far;
      hit = { far, n: [s.nx, s.ny, 0], what: "sign", sign: s };
    }
    return hit && { ...hit, at: past(from, d, hit.far) };
  }

  fire() {
    const { tour, burst, sound } = this, { me, folk } = tour, from = this.tip || [me.x, me.y, me.h + 1.45], goal = this.goal(), who = this.look ? this.look.who : this.mark, d = unit(goal.map((v, i) => v - from[i]));
    let hit = this.trace(from, d, RANGE);
    if (who && !hit?.who && (!hit || hit.far > Math.hypot(...goal.map((v, i) => v - from[i])) - 0.6)) { const [x, y, h] = folk.body(who)[1]; hit = { what: "who", who, part: 1, at: [x - d[0] * 0.25, y - d[1] * 0.25, h - d[2] * 0.25], n: d.map((v) => -v) }; } // 겨눈 사람은 놓치지 않는다
    this.rounds--;
    this.wait = PACE;
    this.kick = 1;
    this.back = 1;
    this.shake = Math.max(this.shake, 0.22);
    if (this.look) this.look.left = 0.4;
    tour.hud.rounds(this.rounds);
    burst.muzzle(from, d, tour.first ? 0.55 : 1);
    burst.tracer(from, hit ? hit.at : past(from, d, RANGE));
    if (this.port) burst.shell(this.port, [this.side[0] * 1.7 + me.vx + Math.random() * 0.4, this.side[1] * 1.7 + me.vy + Math.random() * 0.4, 1.9 + Math.random() * 0.7]);
    air.uFlash.value.set(from[0] + d[0] * 0.3, from[2] + d[2] * 0.3, -(from[1] + d[1] * 0.3), 0.12 + 0.88 * air.uNight.value);
    sound.play("shot", null, 0.9);
    sound.play("shell", null, 0.5);
    folk.scare(me.x, me.y, 55);
    if (hit) this.impact(hit, d);
  }

  impact(hit, d) {
    const { tour, burst, sound } = this, { me, folk, ground, signs } = tour, { at, n, what } = hit, spot = [at[0], at[1]], back = unit(n.map((v, i) => v * 1.2 - d[i] * 0.4));
    if (what === "who") {
      const part = hit.part ?? 1, dmg = part === 0 ? 2.2 : part === 2 ? 0.75 : 1.0, wasDown = hit.who.mood === "down";
      if (folk.hit(hit.who, d[0], d[1], dmg, [me.x, me.y], true)) tour.hud.struck();
      burst.blood(at, d, part === 0 ? 1.45 : 1.0);
      if (hit.who.dead && wasDown && !hit.who.bled) { hit.who.bled = true; burst.pool(at[0], at[1], hit.who.h); }
      const behind = this.trace(past(at, d, 0.22), d, 2.8);
      if (behind && (behind.what === "wall" || behind.what === "sign")) burst.mark(behind.at, behind.n, 3, 0.22 + Math.random() * 0.16);
      sound.play("punch", spot, 0.9);
    } else if (what === "car") {
      burst.sparks(at, n, 11);
      burst.smoke(at, n, 2, { size: 0.04, life: 0.4, cover: 0.3 });
      burst.mark(hit.spot, hit.face, 2, 0.05, hit.car);
      sound.play("metal", spot, 0.9);
      if (Math.random() < 0.4) sound.play("whine", spot, 0.7);
      if (!hit.car.scare) setTimeout(() => sound.play("horn", spot, 0.9), 240);
      hit.car.scare = 4; // 놀란 차는 속력을 내어 달아난다. 여러 발 맞으면 멎는다
      tour.cars.hurt(hit.car, 0.07);
    } else if (what === "sign") {
      burst.sparks(at, n, 9, { speed: 4 });
      burst.chips(at, back, 9, { size: 0.02, tint: [1.25, 1.25, 1.2], speed: 2.4 });
      burst.mark(at, n, 1, 0.17);
      signs.crack(hit.sign.id, hit.sign);
      sound.play("glass", spot, 0.9);
    } else if (what === "post") {
      const tree = hit.wall.thick > 0.15;
      if (tree) this.leaves(hit.wall, at);
      if (tree) burst.chips(at, back, 8, { size: 0.014, tint: [0.42, 0.29, 0.17], speed: 2.6 }); else burst.sparks(at, n, 8);
      sound.play(tree ? "dirt" : "metal", spot, 0.8);
    } else if (what === "wall" || what === "roof") {
      const glass = this.glazed(hit);
      burst.mark(at, n, glass ? 1 : 0, glass ? 0.2 : 0.075);
      if (glass) burst.chips(at, back, 12, { size: 0.016, tint: [0.95, 1.05, 1.1], speed: 2.2 });
      else { burst.smoke(at, back, 5, { size: 0.09, speed: 1.5, life: 0.9 }); burst.chips(at, back, 6, { size: 0.012, tint: [0.62, 0.59, 0.54] }); if (Math.random() < 0.3) burst.sparks(at, n, 4, { speed: 4 }); }
      sound.play(glass ? "glass" : "wall", spot, glass ? 0.7 : 0.9);
      if (!glass && Math.random() < 0.25) sound.play("whine", spot, 0.6);
    } else {
      const kind = tour.footing.floor(at[0], at[1], at[2] + 0.1).place === "land" ? ground.kindAt(at[0], at[1]) : 1;
      if (kind === 3) { burst.smoke(at, [0, 0, 1], 7, { size: 0.1, tint: [0.9, 0.96, 1], speed: 2.6, life: 0.55, cover: 0.6 }); burst.chips(at, [0, 0, 1], 12, { size: 0.014, tint: [0.85, 0.95, 1.05], speed: 3.4, life: 0.5, bounce: 0 }); sound.play("water", spot, 0.9); return; }
      const soft = kind === 2 || kind === 4;
      burst.mark(at, n, soft ? 2 : 0, soft ? 0.09 : 0.06);
      burst.smoke(at, n, 5, { size: 0.08, speed: 1.6, tint: soft ? [0.42, 0.34, 0.24] : [0.6, 0.58, 0.54] });
      burst.chips(at, n, 7, { size: 0.013, tint: soft ? [0.24, 0.25, 0.1] : [0.5, 0.48, 0.45], speed: 3.2 });
      sound.play(soft ? "dirt" : "wall", spot, 0.8);
    }
  }

  leaves({ ax, ay, thick }, [, , low]) { // 나무를 맞히면 잎이 떨어진다
    const [, fall, bare] = season.uSeason.value, tall = thick / 0.022, tint = [mix(0.13, 0.5, fall), mix(0.24, 0.2, fall), mix(0.05, 0.03, fall)], base = this.tour.ground.at(ax, ay);
    for (let i = 0; i < 16 * (1.1 - bare); i++) { const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * tall * 0.24; this.burst.add(3, [ax + Math.cos(a) * r, ay + Math.sin(a) * r, Math.max(low + 0.5, base + tall * (0.45 + Math.random() * 0.35))], [Math.random() - 0.5, Math.random() - 0.5, 0], { size: 0.035 + Math.random() * 0.02, life: 3.6, tint: tint.map((c) => c * (0.8 + Math.random() * 0.5)), fall: 3.2, drag: 2.4, spin: 5 + Math.random() * 5, bounce: 0.01, wait: Math.random() * 0.5 }); }
  }

  glazed({ at: [x, y, h], n, wall }) { // 맞은 벽이 유리인지
    const { towers, estates, shape } = this.tour;
    if (!wall) return false;
    for (const w of [...towers.walls, ...estates.walls]) {
      if (w.nx * n[0] + w.ny * n[1] < 0.99 || Math.abs((x - w.a[0]) * w.nx + (y - w.a[1]) * w.ny) > 0.05) continue;
      const s = -(x - w.a[0]) * w.ny + (y - w.a[1]) * w.nx;
      if (s >= 0 && s <= w.long) return (w.glassAt || towers.glassAt)(w, s, h);
    }
    const b = shape.around.find((o) => o.ring.some(([a, c]) => Math.abs(a - wall.ax) < 0.02 && Math.abs(c - wall.ay) < 0.02));
    return !!b && (b.style === 6 && h - b.base < 2.6 ? Math.random() < 0.85 : h - b.base > 3.5 && Math.random() < 0.42);
  }

  // ── 그리기 ────────────────────────────────────────────────

  // 사람을 그리기 전에: 총과 두 손이 놓일 자리를 몸의 축(왼쪽, 위, 앞)으로 정한다. 돌려주는 것은 그릴 사람이다
  pose() {
    const { tour, raise, out } = this, { me, eye, first } = tour, sin = Math.sin(me.turn), cos = Math.cos(me.turn), go = Math.min(1, me.speed / 1.4), walking = tour.mode === "walk";
    const turnIn = ([x, y, h]) => [cos * x + sin * y, h, sin * x - cos * y], toBody = ([x, y, h]) => turnIn([x - me.x, y - me.y, h - me.h]);
    Object.assign(me, { play: null, hands: null, twist: null, kick: 0, aim: 0, tilt: 0, brace: 0, slip: null, hide: [0, 0, 0, 0] });
    const steer = (s, want) => ({ at: [BAR[0] * s * Math.cos(me.bank) - BAR[1] * Math.sin(me.bank), BAR[1] * Math.cos(me.bank) + BAR[0] * s * Math.sin(me.bank), BAR[2]], want: want * me.ride, pole: [0.6, -1, -0.4] }); // 다른 손으로는 손잡이를 놓지 않는다
    this.held = null;
    if (out > 0.03) {
      const high = 1.5 + me.ride * 0.1, goal = this.goal(), aim = unit(goal.map((v, i) => v - [me.x, me.y, me.h + high][i])), fresh = out * (1 - (1 - out) * 0.5);
      const H = eye.heading, P = eye.pitch, ahead = [Math.sin(H) * Math.cos(P), Math.cos(H) * Math.cos(P), Math.sin(P)], right = [Math.cos(H), -Math.sin(H), 0], above = [-Math.sin(H) * Math.sin(P), -Math.cos(H) * Math.sin(P), Math.cos(P)], near = (a, b, c) => [eye.x, eye.y, eye.h].map((v, i) => v + right[i] * a + above[i] * b + ahead[i] * c); // 눈에서 오른쪽, 위, 앞으로
      let g, f;
      if (first && walking) { // 눈앞에 든 총: 카메라를 그대로 따라다닌다
        const sway = Math.sin(me.step) * 0.007 * go, bob = Math.abs(Math.cos(me.step)) * 0.008 * go, wide = tour.wide ? 1.25 : 1;
        const world = blend(near(0.16, -0.5, 0.2), blend(near(0.12 * wide, -0.235, 0.36), near(0.062 * wide + sway, -0.118 - bob, 0.43), raise), fresh);
        g = toBody(world);
        f = unit(blend(turnIn(past(ahead, above, -0.42)), turnIn(unit(goal.map((v, i) => v - world[i]))), raise));
      } else {
        const to = turnIn(aim), off = Math.atan2(to[0], to[2]), most = hold(off, -1.75, 1.35), flat = Math.hypot(to[0], to[2]), reach = [Math.sin(most) * flat, to[1], Math.cos(most) * flat]; // 뒤쪽은 팔이 돌아가는 데까지만
        const carry = [-0.2, 1.06 + Math.abs(Math.sin(me.step)) * 0.02 * go, 0.23 + Math.cos(me.step) * 0.05 * go], hip = [-0.24, 0.92, -0.06];
        g = blend(blend(hip, carry, fresh), [reach[0] * 0.47 - 0.1, high + 0.03 + reach[1] * 0.45, reach[2] * 0.47 + 0.01], raise);
        f = unit(blend(unit([0.25, -0.75, 0.6]), to, raise));
        Object.assign(me, { aim: raise, brace: raise, tilt: Math.asin(hold(aim[2], -1, 1)), twist: tour.riding ? [0, hold(off, -1.1, 1.1) * raise, 0] : null, play: { name: "aim", f: 0, k: raise } });
      }
      const swap = this.reload ? 1 - this.reload / RELOAD : 0, busy = swap ? ease(0, 0.18, swap) * (1 - ease(0.82, 1, swap)) : 0; // 탄창을 가는 동안 총을 가슴 앞으로 당겨 기울인다
      if (busy) { g = blend(g, first && walking ? toBody(near(0.05, -0.17, 0.36)) : [-0.07, 1.27, 0.27], busy); f = unit(blend(f, first && walking ? turnIn(near(-0.5, 0.42, 0.75).map((v, i) => v - [eye.x, eye.y, eye.h][i])) : [0.35, 0.45, 0.82], busy * 0.75)); }
      g = past(g, f, -0.045 * this.kick);
      f = unit([f[0], f[1] + 0.2 * this.kick, f[2]]);
      const left = unit(cross([0, 1, 0], f)), up = cross(f, left), lean = busy * 0.6, l = left.map((v, i) => v * Math.cos(lean) + up[i] * Math.sin(lean)), u = cross(f, l), on = ([a, b, c]) => g.map((v, i) => v + l[i] * a + u[i] * b + f[i] * c);
      const both = tour.riding || !walking ? 0 : raise, fetch = swap ? hold((swap - 0.12) / 0.2, 0, 1) * (1 - hold((swap - 0.45) / 0.14, 0, 1)) : 0; // 왼손은 허리에서 새 탄창을 꺼내 온다
      me.hands = [tour.riding && !busy ? steer(1, raise) : { at: swap ? blend(on([0.01, -0.15, -0.06]), [0.21, 0.98, 0.05], fetch) : on(HOLD), want: Math.max(both, busy) }, { at: on(GRIP), want: ease(0.05, 0.6, out), pole: [mix(0.2, 0.55, raise), -1, mix(-0.7, -0.1, raise)] }];
      me.hide[0] = both > 0.9 && !busy ? 1 : 0;
      me.hide[1] = out > 0.3 ? 1 : 0;
      if (first && walking) { // 몸은 안 보이므로, 총 든 손이 닿게 몸을 옮긴다
        const need = on(GRIP).map((v, i) => v - [-SHOULDER[0], SHOULDER[1], SHOULDER[2]][i]), far = Math.hypot(...need), k = Math.max(0, far - 0.44) / far;
        me.slip = need.map((v) => v * k);
        me.hands = me.hands.map((hand) => ({ ...hand, at: hand.at.map((v, i) => v - me.slip[i]) }));
      }
      this.held = { g, l, u, f, on };
    } else if (this.up > 0.02) {
      const b = this.blow, t = b ? b.t / b.long : 1, s = b ? (t < b.at ? ease(b.at * 0.45, b.at, t) : 1 - ease(b.at + 0.06, 1, t)) : 0, pull = b ? ease(0, b.at * 0.4, t) * (1 - ease(b.at * 0.4, b.at, t)) : 0;
      const off = b && tour.riding ? gap(me.face, b.to) : 0, lift = me.ride * 0.1 + (first ? 0.06 : 0), near = first ? 0.1 : 0, guard = [LEFT, RIGHT].map(([x, y, z]) => [x, y + lift, z + near]);
      if (b && !b.leg) {
        const i = b.hand, to = [Math.sin(off) * -0.68 + (i ? -0.02 : 0.02) * Math.cos(off), 1.49 + lift, Math.cos(off) * 0.68 + near * 0.3];
        guard[i] = blend(past(guard[i], [i ? -0.06 : 0.06, -0.05, -0.12], pull), to, s);
        me.twist = tour.riding ? [0, off * 0.35 * s, 0] : [(i ? 0.22 : -0.16) * s, (i ? 0.62 : -0.5) * s - (i ? 0.25 : -0.25) * pull, 0.2 * s];
      }
      if (b?.leg) me.kick = t < b.at ? ease(0, b.at * 0.62, t) * 0.4 + ease(b.at * 0.62, b.at, t) * 0.6 : 1 - ease(b.at + 0.12, 1, t);
      me.brace = this.up;
      if (!first && !tour.riding) { // 주먹은 애니메이터의 동작으로 지른다. 발차기는 가드를 올린 채 다리만
        const f = b && !b.leg ? (t < b.at ? mix(0.12, 0.3, t / b.at) : mix(0.3, 0.92, (t - b.at) / (1 - b.at))) : 0;
        me.play = { name: b && !b.leg && b.hand ? "cross" : "jab", f, k: this.up };
        me.twist = null;
        return me;
      }
      me.hands = guard.map((at, i) => (tour.riding && !(b && b.hand === i) ? steer(i ? -1 : 1, this.up) : { at, want: this.up, pole: [0.7, -1, -0.15] }));
// 주먹은 몸의 손가락을 그대로 쥔다
    }
    const [sx, sh, sz] = me.slip || [0, 0, 0];
    return me.slip ? { ...me, x: me.x + cos * sx + sin * sz, y: me.y + sin * sx - cos * sz, h: me.h + sh } : me;
  }

  // 사람을 그린 뒤에: 총과 주먹을 손에 맞춰 놓는다. shown은 몸이 보이는지
  place(shown) {
    const { tour, held } = this, { me } = tour, sin = Math.sin(me.turn), cos = Math.cos(me.turn), out = ([x, y, z]) => [me.x + cos * x + sin * z, me.y + sin * x - cos * z, me.h + y], person = new Matrix4().set(cos, 0, sin, me.x, 0, 1, 0, me.h, -sin, 0, cos, -me.y, 0, 0, 0, 1);
    this.gun.visible = !!held && this.out > 0.3 && shown;
    if (held) {
      const { l, u, f, on } = held, flat = ([x, y, z]) => [cos * x + sin * z, sin * x - cos * z, y], arm = tour.hero.frames[0]?.[6];
      const wrist = arm && spot(arm, [-WRIST[0], WRIST[1], WRIST[2]]), want = on(GRIP), off = wrist ? wrist.map((v, i) => v + (me.slip?.[i] || 0) - want[i]) : [0, 0, 0], g = held.g.map((v, i) => v + off[i]); // 팔이 못 미친 만큼 총을 손에 맞춘다
      this.gun.matrix.set(l[0], u[0], f[0], g[0], l[1], u[1], f[1], g[1], l[2], u[2], f[2], g[2], 0, 0, 0, 1).premultiply(person);
      this.gun.matrixWorldNeedsUpdate = true;
      this.slide.position.z = -0.034 * Math.min(1, this.back * 1.6);
      this.palm.visible = me.hide[0] > 0.5;
      [this.tip, this.port] = [MUZZLE, PORT].map((p) => out(on(p).map((v, i) => v + off[i])));
      this.side = flat(l.map((v) => -v));
    }
  }

  // 걷지 않는 동안에도 날아가던 조각은 마저 떨어진다
  settle(dt) {
    const { eye } = this.tour;
    this.steam(dt);
    this.burst.move(dt);
    air.uFlash.value.w *= Math.exp(-dt * 42);
    if (air.uFlash.value.w < 0.01) air.uFlash.value.w = 0;
    Object.assign(this.sound.ear, { x: eye.x, y: eye.y, heading: eye.heading });
  }

  rest() { this.blow = this.look = this.mark = null; this.queue = this.heat = 0; this.tour.hud.aim(false); } // 걷기를 떠날 때

  dispose() { this.sound.dispose(); air.uFlash.value.w = 0; }
}

// name이라는 일을 할 때가 됐는지. wait(초)마다 한 번 참이다
function due(o, name, wait) { const now = o.tour.time; if (now - (o[name] ?? -9) < wait) return false; o[name] = now; return true; }
