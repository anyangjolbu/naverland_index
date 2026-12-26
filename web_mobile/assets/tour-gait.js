// 3D 임장 사람의 걸음: 걷고 뛰는 관절의 각, 발이 땅을 딛는 자리, 그리고 내가 조종하는 사람의 몸놀림(무게, 기울기, 멈추는 발).
// 관절의 각은 보행 분석에서 재는 한 걸음 동안의 곡선(엉덩이, 무릎, 발목)을 본떴다. 딛고 있는 발은 땅에 붙어 미끄러지지 않는다.
import { ease, mix } from "./tour-mold.js?v=20261226inside11";

const RAD = Math.PI / 180, TURN = Math.PI * 2, HIP = 0.93, BONE = 0.42, SOLE = 0.09; // 서 있을 때 엉덩이의 높이, 허벅지와 정강이의 길이, 발목의 높이(m)
const hold = (v, a, b) => Math.min(b, Math.max(a, v)), drift = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), gap = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const part = (v) => v - Math.floor(v);

// 뒤꿈치가 닿는 때가 0, 같은 발이 다시 닿는 때가 1이다. 각은 도: 엉덩이는 앞으로, 무릎은 굽히는 쪽, 발목은 발끝을 드는 쪽이 더하기. off는 발이 땅에서 떨어지는 때
const WALK = { off: 0.62, hip: [[0, 27], [0.1, 23], [0.3, 6], [0.5, -9], [0.56, -8], [0.66, 8], [0.76, 24], [0.87, 31], [0.95, 28]], knee: [[0, 5], [0.12, 17], [0.27, 10], [0.4, 6], [0.5, 14], [0.62, 42], [0.72, 60], [0.82, 42], [0.93, 8]], foot: [[0, 0], [0.07, -5], [0.25, 4], [0.45, 10], [0.55, -5], [0.63, -17], [0.74, -4], [0.85, 1]] };
const JOG = { off: 0.36, hip: [[0, 32], [0.1, 27], [0.22, 8], [0.36, -10], [0.43, -6], [0.55, 14], [0.68, 36], [0.8, 44], [0.92, 37]], knee: [[0, 16], [0.13, 40], [0.26, 26], [0.36, 17], [0.45, 44], [0.57, 86], [0.66, 98], [0.78, 76], [0.91, 24]], foot: [[0, 4], [0.17, 22], [0.28, 6], [0.37, -20], [0.46, -14], [0.62, 0], [0.85, 5]] };
const DASH = { off: 0.25, hip: [[0, 34], [0.08, 28], [0.16, 10], [0.25, -12], [0.32, -12], [0.45, 14], [0.6, 48], [0.72, 62], [0.82, 58], [0.92, 43]], knee: [[0, 18], [0.09, 38], [0.18, 24], [0.25, 16], [0.36, 50], [0.5, 108], [0.6, 118], [0.72, 92], [0.84, 45], [0.94, 20]], foot: [[0, 2], [0.12, 20], [0.2, 2], [0.27, -24], [0.38, -14], [0.55, 2], [0.85, 4]] };

// 점들을 지나는 매끄러운 고리
function curve(keys) {
  const n = keys.length, at = (i) => { const k = keys[((i % n) + n) % n]; return [k[0] + Math.floor(i / n), k[1]]; }, slope = (i) => { const [a, p] = at(i - 1), [b, q] = at(i + 1); return (q - p) / (b - a); }, slopes = keys.map((_, i) => slope(i)), table = new Float32Array(129);
  for (let s = 0; s < 129; s++) {
    const t = (s / 128) % 1;
    let i = n - 1;
    while (i > 0 && keys[i][0] > t) i--;
    const [a, p] = at(i), [b, q] = at(i + 1), l = b - a, u = (t - a) / l, v = u * u, w = v * u;
    table[s] = ((2 * w - 3 * v + 1) * p + (w - 2 * v + u) * l * slopes[i] + (3 * v - 2 * w) * q + (w - v) * l * slopes[(i + 1) % n]) * RAD;
  }
  return (t) => { const s = part(t) * 128, i = Math.floor(s); return mix(table[i], table[i + 1], s - i); };
}
const STYLES = [WALK, JOG, DASH].map(({ off, hip, knee, foot }) => ({ off, hip: curve(hip), knee: curve(knee), foot: curve(foot) }));

// 빠르기(m/s)마다의 걸음: run 뛰는 정도, dash 전력으로 뛰는 정도, off 땅을 딛는 몫, long 두 걸음의 길이(m), size 몸짓의 크기
export function tempo(speed) {
  const run = ease(1.9, 3.1, speed), dash = run * ease(3.6, 7.6, speed), step = mix(Math.min(0.5 + speed * 0.17, speed * 1.25), speed / (2.62 + speed * 0.09), run);
  return { speed, run, dash, step, long: step * 2, off: mix(WALK.off, mix(JOG.off, DASH.off - 0.005, dash), run), size: Math.min(1, speed / 1.25) };
}

// 초마다 걸음이 얼마나 도는지. 두 걸음이 2π다
export const stride = (speed) => (speed < 0.02 ? 0 : (speed / tempo(speed).step) * Math.PI);

function joint(style, name, t, off) { return style[name](t < off ? (t / off) * style.off : style.off + ((t - off) / (1 - off)) * (1 - style.off)); }

function limb(g, t) { // 걸음의 한 때 t의 [허벅지, 무릎, 발목]
  return ["hip", "knee", "foot"].map((name) => {
    const v = mix(joint(STYLES[0], name, t, g.off), g.run ? mix(joint(STYLES[1], name, t, g.off), joint(STYLES[2], name, t, g.off), g.dash) : 0, g.run);
    return v * (name === "knee" ? 0.12 + 0.88 * g.size : g.size);
  });
}

// 골반이 서 있을 때보다 내려간 높이. 걸을 때는 한 발로 설 때 가장 높고, 뛸 때는 한 발로 디딘 때가 가장 낮다
function bob(g, t) { return mix(-0.026 * g.size - 0.008 - 0.017 * g.size * Math.cos(2 * TURN * (t - 0.055)), -0.086 - mix(0.038, 0.032, g.dash) * Math.cos(2 * TURN * (t - g.off / 2)), g.run); }

// 발목의 자리가 발의 기울기 때문에 옮겨 가는 몫 [앞, 위]. 발끝을 들면 뒤꿈치로, 뒤꿈치를 들면 발볼로 선다
function tip(pitch) { const at = pitch < 0 ? -0.13 : 0.055, c = Math.cos(pitch), s = Math.sin(pitch); return [at * c - SOLE * s - at, at * s + SOLE * c - SOLE]; }

function fall(g, t) { // 관절의 각대로 둔 다리: 엉덩이에서 잰 발목의 앞, 땅에서 잰 높이, 발의 기울기
  const [hip, knee, foot] = limb(g, t), shin = hip - knee;
  return [BONE * (Math.sin(hip) + Math.sin(shin)), HIP + bob(g, t) - BONE * (Math.cos(hip) + Math.cos(shin)), shin + foot];
}

const lift = (g, u) => mix(mix(0.3 * (1 - ease(0, 0.13, u)), -1.08 * ease(0.46, 1.06, u), ease(0.1, 0.45, u)), mix(0.1 * (1 - ease(0, 0.2, u)), -1.08 * ease(0.4, 1.06, u), ease(0.1, 0.4, u)), g.run) * g.size; // 딛고 있는 동안 발의 기울기

function planted(g, u) { // 땅을 딛은 발. u는 닿은 때 0, 떨어지는 때 1. 몸이 나아가는 만큼 곧게 뒤로 간다
  const far = g.long * g.off, pitch = lift(g, u), [z, y] = tip(pitch);
  return [far * (mix(0.355, 0.37, g.run) - u) + z, SOLE + y, pitch, z];
}

// 걸음의 한 때 t에 발목이 있을 자리 { z, y, pitch, toe, down 딛고 있는지, u 딛거나 옮기는 동안의 몫, flat 발을 편 자리 }
export function stepping(g, t) {
  if (t < g.off) { const u = t / g.off, [z, y, pitch, roll] = planted(g, u); return { z, y, pitch, toe: hold(-pitch, 0, 0.75), down: true, u, flat: z - roll }; }
  const u = (t - g.off) / (1 - g.off), now = fall(g, t), out = fall(g, g.off), into = fall(g, 1), from = planted(g, 1), to = planted(g, 0), k = ease(0, 1, u), [z, y, pitch] = now.map((v, i) => v + (from[i] - out[i]) * (1 - k) + (to[i] - into[i]) * k);
  return { z, y: Math.max(y, SOLE + tip(pitch)[1] + 0.012 * Math.sin(Math.PI * u)), pitch, toe: 0.75 * hold(-from[2], 0, 1) * (1 - ease(0, 0.3, u)), down: false, u, flat: z };
}

// 몸통과 팔: 뼈마다의 각 a와 골반의 옮김. step은 왼발이 닿는 때가 0
export function carriage(step, speed, still, own) {
  const g = tempo(speed), t = part(step / TURN), a = [], { run, dash, size } = g, c = Math.cos(step - 0.25), s = Math.sin(step - 0.25); // c가 1이면 왼발이 앞에 있다
  const breath = Math.sin(still * (own ? 1.35 : 1.7)), rest = 1 - size, shift = own ? rest * Math.sin(still * 0.31) * ease(0.15, 0.7, Math.abs(Math.sin(still * 0.31))) : 0, lean = mix(0.035, mix(0.13, 0.2, dash), run) * size;
  const hips = mix(0.09, 0.15, run) * size, chest = mix(0.17, mix(0.3, 0.36, dash), run) * size, drop = mix(0.055, 0.075, run) * size * Math.sin(step + 0.5);
  a[0] = [lean * 0.55 + run * 0.03 * Math.cos(2 * step), -hips * c, drop + shift * 0.045];
  a[1] = [lean * 0.6 + breath * 0.012 + run * 0.035 * Math.cos(2 * step + 0.6), hips * c + chest * Math.cos(step - 0.4), -drop * 1.25 - shift * 0.06];
  a[2] = [-lean * 0.95 - breath * 0.008 - run * 0.03 * Math.cos(2 * step), -chest * 0.92 * Math.cos(step - 0.4), drop * 0.3 + shift * 0.02];
  // 팔은 반대쪽 다리와 함께 나간다. 팔꿈치는 어깨보다 조금 늦게 따라온다
  for (const [upper, side, swing, late] of [[3, 1, -Math.cos(step - 0.3), -Math.cos(step - 0.85)], [5, -1, Math.cos(step - 0.3), Math.cos(step - 0.85)]]) { // swing이 1이면 팔이 앞에 있다
    const fore = mix(mix(0.3, 0.42, swing * 0.5 + 0.5), mix(0.62, 1.02, swing * 0.5 + 0.5), run) * size, wide = mix(own ? 0.17 : 0.1, 0.2, run);
    const ahead = mix(0.05 + 0.36 * swing, mix(-0.2 + 0.66 * swing, -0.12 + 0.92 * swing, dash), run) * size, elbow = mix(mix(own ? 0.3 : 0.2, 0.26 + 0.2 * (late * 0.5 + 0.5), size), mix(1.5, 1.62 + 0.24 * late, dash), run) + fore * 0.12;
    a[upper] = [-ahead + breath * 0.008, -side * run * 0.16 * (0.5 + 0.5 * swing), side * (wide + (own ? 0.012 * breath : 0)) - side * 0.455, 0];
    a[upper + 1] = [-elbow, -side * mix(own ? 0.25 : 0.1, 0.5 + 0.1 * swing, run), 0, side * 0.455];
  }
  for (const [thigh, at] of [[7, t], [10, part(t + 0.5)]]) { const [hip, knee, foot] = limb(g, at); a[thigh] = [-hip, 0, 0]; a[thigh + 1] = [knee, 0, 0]; a[thigh + 2] = [-foot, 0, 0]; }
  return { g, t, angles: a, lift: [mix(0.024, 0.012, run) * size * Math.sin(step) + shift * 0.03, bob(g, t) + (own ? rest * 0.004 * breath : 0), 0] };
}

export const NARROW = (g) => mix(0.088, 0.058, g.run); // 가운데에서 발까지의 폭

// ── 내가 조종하는 사람 ──────────────────────────────────────

const REST = [[0.118, 0.03, 0.2], [-0.112, -0.035, -0.26]]; // 가만히 설 때의 두 발: 왼쪽, 앞, 벌린 각

// 두 발이 땅의 어디를 딛고 있는지 기억한다. 몸이 돌거나 멈춰도 딛은 발은 그 자리에 남고, 어긋나면 한 발씩 고쳐 딛는다
export class Feet {
  constructor() { this.reset(); }

  reset() {
    this.feet = [0, 1].map(() => ({ x: 0, y: 0, h: 0, yaw: 0, down: false, set: false, off: [0, 0], twist: 0, from: 0, step: null }));
    Object.assign(this, { going: false, lean: [0, 0], push: [0, 0], sink: 0, fall: 0, look: 0, was: null, clear: 1 });
  }

  // me를 dt만큼 움직인 뒤에 부른다. floor(x, y, h)는 디딜 수 있는 높이, gaze는 눈이 보는 쪽
  move(me, dt, floor, gaze) {
    const sin = Math.sin(me.turn), cos = Math.cos(me.turn), out = ([x, z]) => [me.x + cos * x + sin * z, me.y + sin * x - cos * z], into = (x, y) => [cos * (x - me.x) + sin * (y - me.y), sin * (x - me.x) - cos * (y - me.y)];
    if (this.was && Math.hypot(me.x - this.was.x, me.y - this.was.y) > 2) this.reset(); // 다른 곳으로 옮겨졌다
    const was = this.was || { x: me.x, y: me.y, vx: me.vx, vy: me.vy, vh: me.vh, up: me.up, turn: me.turn }, loose = me.up || me.ride > 0.5 || !!me.sit, moving = Math.hypot(me.vx, me.vy);
    if (me.on && !loose) { const cx = me.x - was.x - me.vx * dt, cy = me.y - was.y - me.vy * dt; for (const f of this.feet) for (const at of [f, f.step]) if (at) { at.x += cx; at.y += cy; } } // 차에 실려 가는 동안에는 딛은 자리도 같이 간다
    this.weigh(me, was, dt, sin, cos, gaze, loose);
    this.was = { x: me.x, y: me.y, vx: me.vx, vy: me.vy, vh: me.vh, up: me.up, turn: me.turn };
    const go = this.going ? me.speed > 0.32 || moving > 0.5 : moving > 0.28 && me.speed > 0.12;
    if (go && !this.going && !loose) this.start(me, into);
    if (!go && this.going) for (const foot of this.feet) if (!foot.down && foot.set) this.lift(foot, 0.2); // 뻗던 발을 내려놓고 멈춘다
    this.going = go;
    const g = tempo(me.speed), t = part(me.step / TURN), side = me.side || 0, turned = me.turn;
    me.feet = this.feet.map((foot, i) => {
      const s = i ? -1 : 1;
      if (loose) { foot.set = foot.down = false; foot.step = null; foot.off = [0, 0]; foot.twist = 0; }
      let goal;
      if (go || loose) {
        const at = part(t + i * 0.5), p = stepping(g, at), cs = Math.cos(side), ss = Math.sin(side), turn = (x, z) => [cs * x + ss * z, cs * z - ss * x], [bx, bz] = turn(NARROW(g) * s, p.flat);
        if (!loose) {
          if (p.down && !foot.down) { // 방금 닿았다. 그 자리를 잡는다
            const near = foot.set ? [bx + foot.off[0], bz + foot.off[1]] : [bx, bz], [x, y] = foot.step ? [foot.x, foot.y] : out(near);
            Object.assign(foot, { x, y, yaw: turned - side + foot.twist, step: null });
          } else if (!p.down && foot.down) foot.from = at; // 방금 떨어졌다
          foot.down = p.down;
          foot.set = true;
          if (p.down) {
            const [x, z] = into(foot.x, foot.y);
            foot.off = [x - bx, z - bz];
            foot.twist = gap(turned - side, foot.yaw);
            const far = Math.hypot(...foot.off), most = 0.3;
            if (far > most) { foot.off = foot.off.map((v) => (v * most) / far); [foot.x, foot.y] = out([bx + foot.off[0], bz + foot.off[1]]); }
            if (Math.abs(foot.twist) > 0.7) foot.yaw = turned - side + (foot.twist = Math.sign(foot.twist) * 0.7);
          } else {
            const fade = Math.exp(-dt * (4 + 9 * g.run));
            foot.off = foot.off.map((v) => v * fade);
            foot.twist *= fade;
          }
        }
        const roll = turn(0, p.z - p.flat);
        goal = { x: bx + foot.off[0] + roll[0], z: bz + foot.off[1] + roll[1], y: p.y, pitch: p.pitch, toe: p.toe, yaw: foot.twist - side };
        if (foot.step) { foot.step = null; }
      } else goal = this.stand(foot, i, me, dt, out, into, turned);
      const [x, y] = out([goal.x, goal.z]), under = floor(x, y, me.h), rise = loose ? 0 : hold(under - me.h, -0.24, 0.3); // 턱이나 비탈에서는 발마다 높이가 다르다
      foot.h = drift(foot.h, rise, 22, dt);
      foot.nx = x; foot.ny = y; foot.high = goal.y - SOLE; goal.down = foot.down && !foot.step;
      goal.y += foot.h;
      const was = me.feet?.[i];
      return was && !loose ? { ...goal, pitch: drift(was.pitch, goal.pitch, 40, dt), toe: drift(was.toe, goal.toe, 40, dt) } : goal;
    });
    me.drop = drift(me.drop || 0, loose ? 0 : Math.min(0, ...this.feet.map((f) => f.h)), 14, dt); // 낮은 쪽 발이 닿게 골반을 내린다
  }

  // 멈춰 서 있던 몸이 나아간다. 뒤에 있는 발부터 뗀다
  start(me, into) {
    const go = Math.atan2(me.vx, me.vy), ahead = this.feet.map((f) => (f.x - me.x) * Math.sin(go) + (f.y - me.y) * Math.cos(go)), first = this.feet[0].step ? 0 : this.feet[1].step ? 1 : ahead[0] < ahead[1] ? 0 : 1;
    me.step = (0.64 + first * 0.5) * TURN;
    this.feet.forEach((f, i) => { if (!f.set) return; const [x, z] = into(f.x, f.y), p = stepping(tempo(me.speed), part(me.step / TURN + i * 0.5)); f.off = [x - NARROW(tempo(me.speed)) * (i ? -1 : 1), z - p.flat]; f.down = i !== first; f.step = null; });
  }

  lift(foot, time) { foot.step = { t: 0, time, x: foot.nx ?? foot.x, y: foot.ny ?? foot.y, yaw: foot.yaw, high: foot.high || 0 }; foot.down = true; }

  stand(foot, i, me, dt, out, into, turned) {
    const [rx, rz, ry] = REST[i], [gx, gy] = out([rx, rz]), other = this.feet[1 - i];
    if (!foot.set) { Object.assign(foot, { x: gx, y: gy, yaw: turned + ry, set: true, down: true }); }
    if (!foot.step && !other.step && (Math.hypot(foot.x - gx, foot.y - gy) > 0.11 || Math.abs(gap(foot.yaw, turned + ry)) > 0.42)) foot.step = { t: 0, time: 0.3, x: foot.x, y: foot.y, yaw: foot.yaw, high: 0 };
    let high = 0, pitch = 0;
    if (foot.step) {
      const s = foot.step, u = Math.min(1, (s.t += dt / s.time)), k = ease(0, 1, u), far = Math.hypot(gx - s.x, gy - s.y);
      foot.x = mix(s.x, gx, k);
      foot.y = mix(s.y, gy, k);
      foot.yaw = s.yaw + gap(s.yaw, turned + ry) * k;
      high = s.high * (1 - k) + Math.sin(Math.PI * u) * hold(0.03 + far * 0.13, 0, 0.09);
      pitch = -0.35 * Math.sin(Math.PI * Math.min(1, u * 1.5)) * hold(far * 3, 0.3, 1);
      if (u >= 1) foot.step = null;
    }
    foot.down = true;
    const [x, z] = into(foot.x, foot.y);
    return { x, z, y: SOLE + high + tip(pitch)[1], pitch, toe: 0, yaw: gap(turned, foot.yaw) };
  }

  // 빨라지고 느려지고 돌 때 몸이 쏠리는 정도와, 뛰어내렸을 때 무릎이 받아 내는 정도
  weigh(me, was, dt, sin, cos, gaze, loose) {
    if (dt <= 0) return;
    const ax = (me.vx - was.vx) / dt, ay = (me.vy - was.vy) / dt, side = cos * ax + sin * ay, ahead = sin * ax - cos * ay; // 몸에서 본 왼쪽과 앞
    this.push = [drift(this.push[0], loose ? 0 : hold(ahead, -16, 16), 9, dt), drift(this.push[1], loose ? 0 : hold(side, -16, 16), 9, dt)];
    const want = [hold(this.push[0] * 0.026, -0.24, 0.2), hold(-this.push[1] * 0.03, -0.3, 0.3)];
    this.lean = this.lean.map((v, i) => drift(v, want[i], 11, dt));
    if (was.up && !me.up) this.fall -= hold(-was.vh, 0, 9) * 0.34; // 내려선 충격
    for (let k = 0; k < 4; k++) { this.fall += (-190 * this.sink - 21 * this.fall) * (dt / 4); this.sink += this.fall * (dt / 4); }
    const calm = 1 - ease(0.5, 3, me.speed), head = hold(-gap(me.face, gaze), -1.05, 1.05);
    this.look = drift(this.look, Math.abs(gap(me.face, gaze)) > 2.2 ? 0 : head * mix(0.35, 0.8, calm), 6, dt);
    Object.assign(me, { lean: this.lean, sink: hold(this.sink, -0.3, 0.05), glance: this.look }); // glance: 고개를 돌린 각. look은 시민의 옷차림이라 이름을 나눠 쓴다
  }
}
