// 고척스카이돔의 안: 남쪽 정문으로 들어 복도를 지나 굴 같은 출입구를 나서면 1루 쪽 관중석이고, 통로의 계단으로 운동장까지 내려간다.
// 흰 철골과 짙은 천장, 가운데의 둥근 막 지붕, 옅은 하늘색 외야석 두 층, 남색 울타리, 붉은 흙과 잔디, 전광판 셋은 공개된 사진의 모습을 따랐다.
import { box4, skin } from "./tour-nook.js?v=20261226inside11";

// 문은 겉모습(tour-site-west.js의 skydome)에서 "GOCHEOK SKYDOME" 글자 밑, 두 기둥 사이의 유리 벽
export const SITE = {
  name: "고척스카이돔", short: "고척스카이돔", at: [-11161.95, -984.72], n: [0.6099, -0.7925], wide: 9, tall: 3.6, porch: 1,
  sure: "실제: 좌우 99m와 가운데 122m, 4m 울타리, 폭 22.4m 전광판, 흰 철골과 둥근 막 지붕, 두 층의 외야석, 흙과 잔디의 자리(공개된 자료와 사진). 어림: 관중석의 줄 수와 기울기, 복도와 출입구의 자리, 홈이 남쪽인 것, 지붕의 안쪽 높이(겉모습에 맞췄다)",
};

const RAD = Math.PI / 180, SPIN = -22.7, O = [12.795, 94.66], FIELD = -4.2, GATE = 285; // 돔의 제자리 좌표가 문에서 돌아간 각과 그 가운데, 운동장의 높이, 정문의 각
const oval = (ra, rb, p) => (d) => { const c = Math.cos(d * RAD), s = Math.sin(d * RAD), k = (Math.abs(c / ra) ** p + Math.abs(s / rb) ** p) ** (-1 / p); return [c * k, s * k]; }, far = oval(77.5, 103.5, 2.12), near = oval(52, 63, 2);
const shell = (d, k) => { const p = far(d), q = near(d); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }, wallAt = (d) => { const p = shell(d, 0.16), l = Math.hypot(...p); return l - 0.5; };
const HOME = [0, -57], K = Math.SQRT1_2, out = (d) => Math.cos(d * RAD), up = (d) => Math.sin(d * RAD), at = (d, r, h) => [out(d) * r, up(d) * r, h];
const front = (d) => { // 내야석의 앞끝: 홈 뒤는 둥글고 양옆은 파울선을 따라 조금씩 좁아진다
  const c = Math.abs(out(d)), s = up(d), r = (68.3 + 1.276 * 11.3) / (1.276 * c - s), x = c * r; if (x >= 11.3) return r; const b = -s * 57, q = Math.sqrt(Math.max(0, b * b - 57 * 57 + 16.9 * 16.9)); return b + q;
};
const fence = (a) => { const l = 99 + 23 * Math.max(0, Math.cos(2 * a * RAD)) ** 0.8; return [HOME[0] + Math.sin(a * RAD) * l, HOME[1] + Math.cos(a * RAD) * l]; }; // 홈에서 본 각(가운데가 0)으로 울타리의 자리
const FENCE = Array.from({ length: 37 }, (_, i) => fence(45 - i * 2.5)), back = (d) => { let best = 999; for (let i = 0; i + 1 < FENCE.length; i++) { const [a, b] = [FENCE[i], FENCE[i + 1]], e = [b[0] - a[0], b[1] - a[1]], u = [out(d), up(d)], k = u[0] * e[1] - u[1] * e[0], r = (a[0] * e[1] - a[1] * e[0]) / k, t = (a[0] * u[1] - a[1] * u[0]) / k; if (r > 0 && t >= -1e-6 && t <= 1 + 1e-6) best = Math.min(best, r); } return best; };

const steel = skin("#D9DCDC", "plain", { gloss: 0.3 }), thin = skin("#B4BABB", "plain", { gloss: 0.3 }), dusk = skin("#667070", "ribs"), dim = skin("#596164", "plain"), concrete = skin("#B9B8B3", "stone", { gloss: 0.15 }), pale = skin("#CDCCC6", "plain", { gloss: 0.2 }), navy = skin("#1E3560", "plain", { gloss: 0.3 }), wine = skin("#7D2440", "plain", { gloss: 0.15 }), white = skin("#F2F1EC"), black = skin("#16181B", "plain", { gloss: 0.4 }), glow = skin("#FFF6E4", "plain", { emit: 0.95 }), day = skin("#DCECF4", "plain", { emit: 0.9 }), film = skin("#F6EBDC", "plain", { emit: 0.8 });
const grass = skin("#3E8038", "leaf"), light = skin("#4A8E41", "leaf"), clay = skin("#B4623A", "stone"), chalk = skin("#F4F3EE", "plain", { emit: 0.1 }), yellow = skin("#E9C32F", "plain", { gloss: 0.4 }), floor = skin("#A9AAA7", "tile", { gloss: 0.45, size: 0.8 });
const seatA = skin("#7F3247", "seats", { size: 0.55, gloss: 0.3 }), seatB = skin("#7C8893", "seats", { size: 0.55, gloss: 0.3 }), seatC = skin("#9CC4C6", "seats", { size: 0.55, gloss: 0.3 });

// 네모 하나를 eye에서 보이게 놓는다. 첫 변의 방향은 그대로다
const face = (n, a, b, c, d, s, eye = [0, 0, 8], more = {}) => { const p = [0, 1, 2].map((i) => b[i] - a[i]), q = [0, 1, 2].map((i) => (Math.hypot(...a.map((v, k) => v - d[k])) > 1e-6 ? d : c)[i] - a[i]), m = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], k = m.reduce((t, v, i) => t + v * (eye[i] - a[i]), 0); return k >= 0 ? n.sheet(a, b, c, d, s, more) : n.sheet(b, a, d, c, s, more); };
const strip = (n, a, b, w, s, eye = [0, -8, 0]) => { // 멀리서만 보는 철골: 운동장을 보는 얇은 띠 하나
  const e = a.map((v, i) => b[i] - v), t = a.map((v, i) => eye[i] - (v + b[i]) / 2), m = [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], l = Math.hypot(...m) || 1, o = m.map((v) => (v / l) * w * 0.5); face(n, a.map((v, i) => v - o[i]), b.map((v, i) => v - o[i]), b.map((v, i) => v + o[i]), a.map((v, i) => v + o[i]), s, eye);
};
const UPPER = [0, 0, 200], range = (a, b, k) => Array.from({ length: Math.round((b - a) / k) + 1 }, (_, i) => a + i * k);

export function build(n) {
  n.step = 4;
  const G = SITE.wide / 2, gate = n.room("정문", box4(-G, 0, G, 0.9), { high: SITE.tall, dark: true }); entry(n); n.in(gate);
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 5, tall: 2.8, face: [SITE.wide, SITE.tall] });
  n.put(...O, 0, SPIN, () => {
    const ring = range(236, 304, 2), deep = 9, lobby = n.room("복도", [...ring.map((d) => at(d, wallAt(d)).slice(0, 2)), ...[...ring].reverse().map((d) => at(d, wallAt(d) - deep).slice(0, 2))], { high: 4.2, dark: true }); hallway(n, ring, deep);
    const ways = [255, 270, 285].map((d) => { const c = mouth(d, deep), r = n.room("관중석 출입구", c, { high: 2.8, dark: true }); tunnel(n, d, c); return r; });
    const bowl = n.room("야구장", range(0, 355, 5).map((d) => at(d, wallAt(d)).slice(0, 2)), { floor: FIELD, high: 62, dark: true }); field(n); infield(n); outfield(n); shellWall(n); roof(n);
    for (const w of ways) { n.link(lobby, w, 9); n.link(w, bowl, 9); } n.link(gate, lobby, 32);
  });
  return n;
}

// ── 정문과 복도 ────────────────────────────────────────────

function entry(n) { // 문의 제자리 좌표
  const G = SITE.wide / 2, T = 2.8, g = 2.5, H = SITE.tall, bar = skin("#6E7579", "metal", { gloss: 0.5 });
  const pane = (x0, x1, y, h0, h1) => { for (const [a, b, c, d] of [[x0, h0, x0 + 0.06, h1], [x1 - 0.06, h0, x1, h1], [x0, h0, x1, h0 + 0.1], [x0, h1 - 0.07, x1, h1]]) n.box(a, y - 0.03, b, c, y + 0.03, d, bar, { faces: d - b > c - a ? "NSEW" : "NSTB" }); n.clear([x0 + 0.06, y], [x1 - 0.06, y], h0 + 0.1, h1 - 0.07, "#B4C2C2"); };
  n.flat(box4(-G, 0, G, 1.2), 0.004, floor); for (const e of [-1, 1]) { pane(Math.min(e * g, e * G), Math.max(e * g, e * G), 0.12, 0, T); n.bar([e * G, 0.12], [e * g, 0.12], 0, T); n.bar([e * G, 0], [e * G, 0.9], 0, H); n.box(Math.min(e * G, e * (G + 1.4)), 0.3, 0, Math.max(e * G, e * (G + 1.4)), 0.9, 4.2, white, { faces: "NEW" }); n.bar([e * G, 0.9], [e * (G + 2), 0.9], 0, 4.2); }
  n.flat(box4(-G, 0, G, 1.4), H, white, { down: true });
  n.box(-G, 0.05, T, G, 0.19, T + 0.14, bar, { faces: "NSTB" }); for (let i = 0; i < 4; i++) pane(-G + i * 2.25, -G + (i + 1) * 2.25, 0.12, T + 0.14, H);
  n.leaf("gateL", { slide: [-g + 0.1, 0], stop: [[-g, 0.18], [0, 0.18]], gate: true }, () => { pane(-g, -g / 2, 0.2, 0, T); pane(-g / 2, 0, 0.2, 0, T); }); n.leaf("gateR", { slide: [g - 0.1, 0], stop: [[0, 0.18], [g, 0.18]], gate: true }, () => { pane(0, g / 2, 0.2, 0, T); pane(g / 2, g, 0.2, 0, T); });
  n.pane([-G, 0.02], [G, 0.02], 0.05, H, { glass: false, panes: 4, open: 0.86, sky: 0.5 });
}
function hallway(n, ring, deep) {
  const H = 4.2, gap = 2.65; // 문은 285도의 두 칸, 출입구는 255·270·285도
  for (let i = 0; i + 1 < ring.length; i++) {
    const a = ring[i], b = ring[i + 1], [p, q] = [at(a, wallAt(a)), at(b, wallAt(b))], [r, s] = [at(a, wallAt(a) - deep - 0.3), at(b, wallAt(b) - deep - 0.3)], c = (h, v) => [v[0], v[1], h];
    face(n, c(0, p), c(0, q), c(0, s), c(0, r), floor, UPPER, { step: 3 }); face(n, c(H, p), c(H, q), c(H, s), c(H, r), skin("#B9BCBC"), [0, 0, -50], { step: 5 });
    if (Math.abs((a + b) / 2 - GATE) > gap - 0.2) { face(n, c(0, p), c(0, q), c(1, q), c(1, p), wine, undefined, { step: 3 }); face(n, c(1, p), c(1, q), c(H, q), c(H, p), white, undefined, { step: 3 }); n.bar(p.slice(0, 2), q.slice(0, 2), 0, H); } else { face(n, c(3.5, p), c(3.5, q), c(H, q), c(H, p), white); }
  }
  // 출입구가 뚫린 안쪽 벽
  const holes = [255, 270, 285], cut = [236, ...holes.flatMap((d) => { const w = 1.7 / (wallAt(d) - deep) / RAD; return [d - w, d + w]; }), 304];
  for (let i = 0; i < cut.length; i += 2) for (const m = Math.max(1, Math.round((cut[i + 1] - cut[i]) / 4)), j = { k: 0 }; j.k < m; j.k++) { const a = cut[i] + ((cut[i + 1] - cut[i]) * j.k) / m, b = cut[i] + ((cut[i + 1] - cut[i]) * (j.k + 1)) / m, p = at(a, wallAt(a) - deep), q = at(b, wallAt(b) - deep); n.wall(q.slice(0, 2), p.slice(0, 2), 1, H, white, [], { step: 3, stop: false }); n.wall(q.slice(0, 2), p.slice(0, 2), 0, 1, wine, [], { step: 3, stop: false }); n.bar(q.slice(0, 2), p.slice(0, 2), 0, H); }
  for (const d of holes) { const w = 1.7 / (wallAt(d) - deep) / RAD, p = at(d - w, wallAt(d) - deep), q = at(d + w, wallAt(d) - deep); n.wall(q.slice(0, 2), p.slice(0, 2), 2.8, H, navy, [], { stop: false }); n.put(...at(d, wallAt(d) - deep + 0.06).slice(0, 2), 0, d - 90, () => { n.sign(0, 0, 3.5, 3, 0.6, { 255: "3루 관중석", 270: "중앙 관중석", 285: "1루 관중석" }[d], { ink: "#FFFFFF", weight: 700 }); }); }
  for (const [d, e] of [[236, 1], [304, -1]]) { const p = at(d, wallAt(d)).slice(0, 2), q = at(d, wallAt(d) - deep).slice(0, 2); e > 0 ? n.wall(q, p, 0, H, white) : n.wall(p, q, 0, H, white); }
  // 벽을 따라 늘어선 매점과 안내
  for (const [d, text] of [[242, "매점"], [248.5, "치킨과 맥주"], [262.5, "기념품"], [277.6, "안내"], [294.5, "분식"], [300, "커피"]]) n.put(...at(d, wallAt(d) - deep + 0.05).slice(0, 2), 0, d - 90, () => { n.box(-2.2, 0, 1.05, 2.2, 0.03, 3, black, { faces: "NEWTB" }); n.box(-2.2, 0, 3, 2.2, 0.5, 3.5, navy, { faces: "NEWTB" }); n.sign(0, 0.52, 3.25, 2.4, 0.36, text, { ink: "#FFFFFF", glow: 1, weight: 700 }); n.box(-2.2, 0, 0, 2.2, 0.7, 1.05, white, { faces: "NEWT", stop: true }); n.box(-2, 0.04, 2.3, 2, 0.06, 2.9, glow, { faces: "N" }); });
  for (const d of [240, 247, 254, 261, 268, 275, 282, 289, 296, 302]) { const [x, y] = at(d, wallAt(d) - deep / 2); n.lamp(x, y, H - 0.02, { wide: 0.5, deep: 3, power: 13, warm: 0.3 }); }
}
// 출입구의 네 귀: 관중석 쪽 끝은 비스듬한 통로 벽에 맞춘다
function mouth(d, deep) { const w = 1.7 / (front(d) + 9.15) / RAD, v = 1.7 / (wallAt(d) - deep) / RAD; return [at(d - v, wallAt(d - v) - deep + 0.1), at(d + v, wallAt(d + v) - deep + 0.1), at(d + w, front(d + w) + 9.1), at(d - w, front(d - w) + 9.1)].map((q) => q.slice(0, 2)); }
function tunnel(n, d, [a, b, c, e]) {
  const H = 2.8, z = (v, h) => [v[0], v[1], h], m = [0, 1].map((i) => (a[i] + b[i] + c[i] + e[i]) / 4), eye = [...m, 1.4]; face(n, z(a, 0.003), z(b, 0.003), z(c, 0.003), z(e, 0.003), concrete, eye, { step: 3 }); face(n, z(a, H), z(b, H), z(c, H), z(e, H), dim, eye);
  for (const [p, q] of [[b, c], [e, a]]) { face(n, z(p, 0), z(q, 0), z(q, H), z(p, H), pale, eye, { step: 3 }); n.bar(p, q, 0, H); } n.lamp(...m, H - 0.02, { wide: 0.6, deep: 0.6, power: 5, warm: 0.35 });
}

// ── 운동장 ─────────────────────────────────────────────────

function field(n) {
  const F = FIELD, base = (x, y) => [HOME[0] + (x - y) * K, HOME[1] + (x + y) * K], put = (p, h, s, step = 60) => n.flat(p, F + h, s, { step }), circle = (c, r, k = 28) => Array.from({ length: k }, (_, i) => [c[0] + Math.cos((i / k) * 2 * Math.PI) * r, c[1] + Math.sin((i / k) * 2 * Math.PI) * r]);
  // 잔디: 외야는 깎은 결이 번갈아 보인다
  const foul = range(178, 362, 4).map((d) => at(d, front(d)).slice(0, 2)); n.flat([...foul, ...FENCE], F, grass, { step: 9 });
  for (let i = 0; i < FENCE.length - 1; i += 2) { const m = (p) => [HOME[0] + (p[0] - HOME[0]) * 0.52, HOME[1] + (p[1] - HOME[1]) * 0.52], [a, b] = [FENCE[i], FENCE[i + 1]], [c, d] = [m(b), m(a)]; n.sheet([...a, F + 0.01], [...b, F + 0.01], [...c, F + 0.01], [...d, F + 0.01], light, { step: 9 }); }
  for (let d = 180; d < 360; d += 4) { const w = (e) => Math.min(4.6, 1 + (front(e) > 60 && Math.abs(out(e)) > 0.9 ? 1.6 : 3.6)); face(n, at(d, front(d), F + 0.012), at(d + 4, front(d + 4), F + 0.012), at(d + 4, front(d + 4) - w(d + 4), F + 0.012), at(d, front(d) - w(d), F + 0.012), wine, UPPER); }
  // 내야: 투수판을 가운데로 도는 붉은 흙과 그 안의 잔디 네모
  const mound = [HOME[0], HOME[1] + 18.44], dirt = [base(-1.4, -1.4)]; for (let a = -52; a <= 232; a += 6) { const p = [mound[0] + Math.cos(a * RAD) * 28.96, mound[1] + Math.sin(a * RAD) * 28.96], x = ((p[0] - HOME[0]) + (p[1] - HOME[1])) * K, y = ((p[1] - HOME[1]) - (p[0] - HOME[0])) * K; if (x > -1.4 && y > -1.4) dirt.push(p); }
  dirt.splice(1, 0, base(45.6, -1.4)); dirt.push(base(-1.4, 45.6)); put(dirt, 0.02, clay, 7); put([base(1.6, 1.6), base(24.4, 1.6), base(24.4, 24.4), base(1.6, 24.4)], 0.03, light, 6);
  put(circle(HOME, 7.4, 36), 0.031, navy); put(circle(HOME, 5.4, 32), 0.036, light); put(circle(HOME, 3.96), 0.042, clay); n.lathe(...mound, [[2.75, F + 0.03], [0.8, F + 0.27], [0, F + 0.27]], clay, { n: 24 }); n.deck(circle(mound, 1.6, 10), F + 0.25); n.box(mound[0] - 0.31, mound[1] - 0.08, F + 0.27, mound[0] + 0.31, mound[1] + 0.08, F + 0.3, white, { faces: "NSEWT" });
  for (const e of [0, 1]) { const b = (x, y) => (e ? base(y, x) : base(x, y)), line = [b(1.3, 0), b(98.6, 0), b(98.6, 0.12), b(1.3, 0.12)]; put(e ? line.reverse() : line, 0.05, chalk); }
  for (const [x, y] of [[27.4, 0.2], [27.4, 27.4], [0.2, 27.4]]) { const c = base(x, y); n.put(...c, F, 45, () => n.box(-0.24, -0.24, 0, 0.24, 0.24, 0.12, white, { faces: "NSEWT" })); }
  put([[-0.22, -57.2], [0, -57.42], [0.22, -57.2], [0.22, -56.95], [-0.22, -56.95]], 0.055, white); for (const e of [-1, 1]) for (const [x0, y0, x1, y1] of [[0.37, -0.95, 0.45, 0.95], [1.6, -0.95, 1.68, 0.95], [0.37, 0.87, 1.68, 0.95], [0.37, -0.95, 1.68, -0.87]]) put(box4(Math.min(e * x0, e * x1), HOME[1] + y0, Math.max(e * x0, e * x1), HOME[1] + y1), 0.05, chalk);
  for (const e of [-1, 1]) { const c = [HOME[0] + e * 99 * K, HOME[1] + 99 * K]; n.rod([...c, F], [...c, F + 17], 0.13, yellow, { n: 8 }); // 파울 기둥과 불펜 쪽의 선
    const g = (x, y) => { const p = base(e > 0 ? x : y, e > 0 ? y : x); return p; }; for (const [x0, y0, x1, y1] of [[24, -4.6, 30, -4.5], [24, -7.5, 24.1, -4.5], [30, -7.5, 30.1, -4.5]]) { const r = [g(x0, y0), g(x1, y0), g(x1, y1), g(x0, y1)]; put(e > 0 ? r : r.reverse(), 0.02, chalk); } }
}

// ── 내야 관중석 ────────────────────────────────────────────

const AISLE = 7.5, hold = (d, s) => Math.min(front(d) + s, wallAt(d) - 0.02);
// 한 층의 관중석. s0에서 시작해 한 줄에 run만큼 물러나며 rise만큼 오른다
function tier(n, edge, wall, { from, to, s0, h0, rows, run, rise, seat, near: close = false, foot = h0 }) {
  const cut = close ? AISLE / 2 : AISLE, grid = range(from, to, cut), r = (d, s) => Math.min(edge(d) + s, wall(d) - 0.02);
  for (let k = 0; k < rows; k++) { const s = s0 + k * run, h = h0 + k * rise, low = k ? h - rise : foot;
    for (let i = 0; i + 1 < grid.length; i++) { const a = grid[i], b = grid[i + 1]; if (edge(a) + s > wall(a) - 0.3 && edge(b) + s > wall(b) - 0.3) continue; face(n, at(a, r(a, s), low), at(b, r(b, s), low), at(b, r(b, s), h), at(a, r(a, s), h), concrete, [0, 0, h]); face(n, at(a, r(a, s), h), at(b, r(b, s), h), at(b, r(b, s + run), h), at(a, r(a, s + run), h), concrete, UPPER); }
    for (let d = from; d < to - 0.1; d += AISLE) { const m = (0.62 / (edge(d) + s)) / RAD, pts = close ? [d + m, d + AISLE / 2, d + AISLE - m] : [d + m, d + AISLE - m]; if (Math.max(edge(d) + s, edge(d + AISLE) + s) > Math.min(wall(d), wall(d + AISLE)) - 0.9) continue;
      const P = (e, o, z) => { return at(e, edge(e) + s + o, h + z); }; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], more = { u: 0 }; face(n, P(a, 0.74, 0.44), P(b, 0.74, 0.44), P(b, 0.8, 0.86), P(a, 0.8, 0.86), seat, [0, 0, h + 1], more); face(n, P(a, 0.3, 0.46), P(b, 0.3, 0.46), P(b, 0.74, 0.44), P(a, 0.74, 0.44), seat, UPPER, more); if (close) { face(n, P(a, 0.3, 0.3), P(b, 0.3, 0.3), P(b, 0.3, 0.46), P(a, 0.3, 0.46), seat, [0, 0, h], more); face(n, P(a, 0.84, 0.1), P(b, 0.84, 0.1), P(b, 0.8, 0.86), P(a, 0.8, 0.86), dim, at((a + b) / 2, 200, h), more); n.stop([P(a, 0.3, 0), P(b, 0.3, 0), P(b, 0.86, 0), P(a, 0.86, 0)].map((p) => p.slice(0, 2)), h + 0.86, h); } } }
  }
}
function infield(n) {
  const W = wallAt, F = FIELD, doors = [240, 255, 270, 285, 300]; // 운동장으로 내려가는 문
  // 아래 단: 통로에서 운동장까지. 줄마다 디딜 수 있다
  tier(n, front, W, { from: 180, to: 360, s0: 0.35, h0: -3.3, rows: 7, run: 0.95, rise: 0.47, seat: seatA, near: true, foot: F });
  for (let k = 0; k < 7; k++) n.deck([...range(180, 360, 3.75).map((d) => at(d, hold(d, (k ? 0.3 : 0.12) + k * 0.95)).slice(0, 2)), ...range(180, 360, 3.75).reverse().map((d) => at(d, hold(d, 1.4 + k * 0.95)).slice(0, 2))], -3.3 + k * 0.47);
  const walk = range(180, 360, 3.75); for (let i = 0; i + 1 < walk.length; i++) { const a = walk[i], b = walk[i + 1]; face(n, at(a, hold(a, 7), -0.48), at(b, hold(b, 7), -0.48), at(b, hold(b, 7), 0), at(a, hold(a, 7), 0), concrete); face(n, at(a, hold(a, 7), 0), at(b, hold(b, 7), 0), at(b, hold(b, 9.2), 0), at(a, hold(a, 9.2), 0), pale, UPPER, { step: 5 }); }
  n.deck([...walk.map((d) => at(d, hold(d, 6.95)).slice(0, 2)), ...[...walk].reverse().map((d) => at(d, hold(d, 9.25)).slice(0, 2))], 0);
  // 앞 난간벽과 문
  for (let i = 0; i + 1 < walk.length; i++) { let a = walk[i], b = walk[i + 1]; const m = (0.75 / front(a)) / RAD; if (doors.includes(a)) a += m; if (doors.includes(b)) b -= m; const p = at(a, front(a)), q = at(b, front(b)), P = at(a, front(a) + 0.2), Q = at(b, front(b) + 0.2), z = (v, h) => [v[0], v[1], h]; face(n, z(p, F), z(q, F), z(q, -2.5), z(p, -2.5), navy); face(n, z(p, -2.5), z(q, -2.5), z(Q, -2.5), z(P, -2.5), white, UPPER); face(n, z(P, -3.3), z(Q, -3.3), z(Q, -2.5), z(P, -2.5), pale, at(a, 200, 0)); n.stop([p, q, Q, P].map((v) => v.slice(0, 2)), -2.4, F); }
  for (const d of doors) { n.put(...at(d, front(d)).slice(0, 2), F, d + 90, () => { n.box(-0.75, -0.7, 0, 0.75, 0.75, 0.45, concrete, { faces: "NEWT" }); n.deck(box4(-0.75, -0.7, 0.75, 0.75), 0.45); n.bar([-1.4, -0.36], [1.4, -0.36], 0, 0.6); }); } // 첫 줄 밑으로는 기어들지 못한다
  // 통로 뒤의 벽: 출입구만 뚫린다
  const open = (d) => (1.7 / (front(d) + 9.15)) / RAD, marks = [...new Set([...walk, ...[255, 270, 285].flatMap((d) => [d - open(d), d + open(d)])])].sort((a, b) => a - b).filter((d) => ![255, 270, 285].includes(d));
  for (let i = 0; i + 1 < marks.length; i++) { const a = marks[i], b = marks[i + 1], hole = [255, 270, 285].some((d) => Math.abs((a + b) / 2 - d) < 0.01), p = at(a, hold(a, 9.15)), q = at(b, hold(b, 9.15)), z = (v, h) => [v[0], v[1], h], low = hole ? 2.8 : 0; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05) continue; face(n, z(p, low), z(q, low), z(q, 3.4), z(p, 3.4), hole ? navy : pale); if (!hole) n.bar(p.slice(0, 2), q.slice(0, 2), 0, 3.4); }
  for (const d of [255, 270, 285]) n.put(...at(d, hold(d, 9.15) - 0.03).slice(0, 2), 0, d + 90, () => n.sign(0, 0, 3.1, 2.2, 0.44, { 255: "3루 나가는 곳", 270: "중앙 나가는 곳", 285: "1루 나가는 곳" }[d], { ink: "#FFFFFF", weight: 700 }));
  for (const d of [180, 360]) { const p = at(d, front(d)).slice(0, 2), q = at(d, W(d)).slice(0, 2); n.bar(p, q, F, 3); face(n, [...p, F], [...q, F], [...q, -0.1], [...p, -2.5], pale, [0, 20, 0]); }
  // 가운데 단과 위 단
  for (const d of range(195, 337.5, AISLE)) { const b = d + AISLE; face(n, at(d, front(d) + 9.2, 3.4), at(b, front(b) + 9.2, 3.4), at(b, front(b) + 9.5, 3.4), at(d, front(d) + 9.5, 3.4), white, UPPER); }
  tier(n, front, W, { from: 195, to: 345, s0: 9.5, h0: 3.1, rows: 9, run: 0.95, rise: 0.5, seat: seatB });
  for (const [a, b] of [[180, 195], [345, 360]]) for (let d = a; d < b; d += 5) face(n, at(d, hold(d, 9.1), 3.4), at(d + 5, hold(d + 5, 9.1), 3.4), at(d + 5, W(d + 5), 3.4), at(d, W(d), 3.4), concrete, UPPER);
  for (const d of [195, 345]) { const s = 9.2, e = Math.min(front(d) + 18, W(d)), p = at(d, front(d) + s), q = at(d, e); face(n, [p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], 7.6], [p[0], p[1], 3.4], pale, [0, 60, 0]); }
  tier(n, front, W, { from: 202.5, to: 337.5, s0: 15.5, h0: 11.4, rows: 16, run: 0.9, rise: 0.6, seat: seatB });
  for (let d = 202.5; d < 337; d += 3.75) { const e = d + 3.75, r = (t, s) => hold(t, s); if (front(d) + 15 > W(d) - 0.5) continue; face(n, at(d, r(d, 15), 10.2), at(e, r(e, 15), 10.2), at(e, r(e, 15), 12.2), at(d, r(d, 15), 12.2), white); face(n, at(d, r(d, 15), 12.2), at(e, r(e, 15), 12.2), at(e, r(e, 15.4), 12.2), at(d, r(d, 15.4), 12.2), white, UPPER); face(n, at(d, r(d, 15), 10.2), at(e, r(e, 15), 10.2), at(e, W(e), 13.4), at(d, W(d), 13.4), dim, [0, 0, -50], { step: 9 });
    const s = 18.1; if (front(d) + s < W(d) && front(e) + s < W(e)) { face(n, at(d, r(d, s), 7.1), at(e, r(e, s), 7.1), at(e, r(e, s), 8), at(d, r(d, s), 8), pale); face(n, at(d, r(d, s), 8), at(e, r(e, s), 8), at(e, r(e, s), 10.9), at(d, r(d, s), 10.9), skin("#E8D9B8", "plain", { emit: 0.4, gloss: 0.6 })); strip(n, at(d, r(d, s) - 0.05, 8), at(d, r(d, s) - 0.05, 10.9), 0.16, black); } } // 위 단 밑의 불 켜진 방들
  for (const d of [202.5, 337.5]) { const p = at(d, hold(d, 15)), q = at(d, W(d)), k = Math.max(0, Math.min(16, Math.floor((W(d) - front(d) - 15.5) / 0.9))); face(n, [p[0], p[1], 10.2], [q[0], q[1], 13.4], [q[0], q[1], 11.4 + k * 0.6 + 0.9], [p[0], p[1], 12.2], white, [0, 60, 0]); }
  // 더그아웃
  for (const e of [-1, 1]) { const mid = [e * (11.3 + 24), -68.3 + 24 * 1.276 - 0.2], deg = Math.atan2(1.276, e) / RAD; n.put(...mid, F, e > 0 ? deg : deg - 180, () => { const y1 = 2.6; n.box(-9, 0, 1.95, 9, y1, 2.2, navy, { faces: "NSEWTB" }); for (const x of [-9, -3, 3, 8.8]) n.box(x, y1 - 0.2, 0, x + 0.2, y1, 1.95, steel, { faces: "NEW" }); n.box(-8.8, 0.3, 0, 8.8, 0.75, 0.45, skin("#5B4632", "plank"), { faces: "NT" }); n.box(-9, 0.02, 0, 9, 0.06, 1.95, dim, { faces: "N" }); n.stop(box4(-9, 0, 9, y1), 2.2); }); }
  // 운동장 쪽을 밝히는 통로 등
  for (const d of [215, 232, 247, 262, 278, 293, 308, 325]) { const [x, y] = at(d, hold(d, 13)); n.lamp(x, y, 10.8, { wide: 1, deep: 1, power: 8, warm: 0.4, show: false }); }
}

// ── 외야: 울타리와 두 층의 관중석, 전광판 ──────────────────

function screen(n, x, y, h, wide, tall, deg, lines) { n.put(x, y, h, deg, () => { n.box(-wide / 2 - 0.3, -0.7, -0.3, wide / 2 + 0.3, 0, tall + 0.3, black, { faces: "NEWTB" }); n.sheet([wide / 2, 0.02, 0], [-wide / 2, 0.02, 0], [-wide / 2, 0.02, tall], [wide / 2, 0.02, tall], skin("#123A78", "plain", { emit: 0.55 })); for (const [text, z, size, ink] of lines) n.sign(0, 0.06, tall * z, wide * 0.9, tall * size, text, { ink, glow: 1.2, weight: 800 }); }); }
function outfield(n) {
  const F = FIELD, W = wallAt;
  for (let i = 0; i + 1 < FENCE.length; i++) { const a = FENCE[i], b = FENCE[i + 1], l = Math.hypot(...a), m = Math.hypot(...b), A = a.map((v) => v * (1 + 0.5 / l)), B = b.map((v) => v * (1 + 0.5 / m)); face(n, [...a, F], [...b, F], [...b, -0.2], [...a, -0.2], navy, [0, 0, -2]); face(n, [...a, -0.2], [...b, -0.2], [...B, -0.2], [...A, -0.2], yellow, UPPER); n.bar(a, b, F, -0.2); }
  for (const [a, text, w] of [[-33, "GOCHEOK SKY DOME", 20], [-14, "서울의 하늘 아래", 14], [14, "우리 동네 야구장", 14], [33, "GOCHEOK SKY DOME", 20]]) { const p = fence(a), q = fence(a + 1), r = fence(a - 1), deg = Math.atan2(q[1] - r[1], q[0] - r[0]) / RAD + 180; n.put(p[0], p[1], -1.7, deg, () => n.sign(0, 0.35, 0, w, 1.5, text, { ink: "#FFFFFF", weight: 800 })); }
  for (const [d, m] of [[45, "99"], [22.5, "116"], [0, "122"], [-22.5, "116"], [-45, "99"]]) { const p = fence(d * 0.985), t = Math.atan2(p[1] - HOME[1], p[0] - HOME[0]) / RAD + 90; n.put(p[0], p[1], -3.3, t, () => n.sign(0, 0.45, 0, 2.6, 1.2, m, { ink: "#F4D03F", weight: 800 })); }
  // 파울 기둥 쪽 구석의 낮은 바닥과 아래 단
  for (const [a, b] of [[8, 42], [138, 172]]) for (let d = a; d < b - 0.1; d += 4.25) { const e = d + 4.25, r = (t) => Math.min(back(t), W(t)); if (r(d) > 900 || r(e) > 900) continue; face(n, at(d, r(d), -0.25), at(e, r(e), -0.25), at(e, W(e), -0.25), at(d, W(d), -0.25), concrete, UPPER); }
  tier(n, back, W, { from: 45, to: 135, s0: 1.4, h0: -1.2, rows: 12, run: 0.95, rise: 0.46, seat: seatC, foot: -1.6 });
  for (let d = 45; d < 135; d += 5) face(n, at(d, back(d) + 0.4, -1.6), at(d + 5, back(d + 5) + 0.4, -1.6), at(d + 5, back(d + 5) + 1.5, -1.6), at(d, back(d) + 1.5, -1.6), concrete, UPPER);
  for (const d of range(45, 127.5, 7.5)) { const e = d + 7.5, s = 12.8; if (back(d) + s < W(d) || back(e) + s < W(e)) { const r = (t) => Math.min(back(t) + s, W(t) - 0.02); face(n, at(d, r(d), 3.8), at(e, r(e), 3.8), at(e, r(e), 9), at(d, r(d), 9), dim); face(n, at(d, r(d) - 0.03, 5.6), at(e, r(e) - 0.03, 5.6), at(e, r(e) - 0.03, 7.4), at(d, r(d) - 0.03, 7.4), skin("#C9BFA8", "plain", { emit: 0.22 })); } }
  for (const d of [45, 135]) { const p = at(d, back(d) + 1.4), q = at(d, W(d)); face(n, [p[0], p[1], -1.6], [q[0], q[1], -1.6], [q[0], q[1], 3], [p[0], p[1], -0.4], pale, [0, -200, 0]); }
  { const r = 66.6; n.sheet([12, r, -1.4], [-12, r, -1.4], [-12, r + 9, 3.6], [12, r + 9, 3.6], black); for (const e of [-1, 1]) face(n, [e * 12, r, -1.6], [e * 12, r + 9, -1.6], [e * 12, r + 9, 3.6], [e * 12, r, -1.4], black, [e * 200, 0, 0]); } // 타자의 눈을 위한 검은 벽
  const lip = (d) => 77 - Math.abs(out(d)) * 4; tier(n, (d) => lip(d), W, { from: 60, to: 120, s0: 0.5, h0: 9, rows: 14, run: 0.95, rise: 0.6, seat: seatC });
  for (const d of range(60, 116.25, 3.75)) { const e = d + 3.75; face(n, at(d, lip(d), 7.9), at(e, lip(e), 7.9), at(e, lip(e), 9.9), at(d, lip(d), 9.9), white); face(n, at(d, lip(d), 9.9), at(e, lip(e), 9.9), at(e, lip(e) + 0.4, 9.9), at(d, lip(d) + 0.4, 9.9), white, UPPER); face(n, at(d, lip(d), 7.9), at(e, lip(e), 7.9), at(e, W(e), 9.6), at(d, W(d), 9.6), dim, [0, 0, -50]); }
  for (const d of [60, 120]) { const p = at(d, lip(d)), q = at(d, W(d)), k = Math.floor((W(d) - lip(d) - 0.5) / 0.95); face(n, [p[0], p[1], 7.9], [q[0], q[1], 9.6], [q[0], q[1], 9 + k * 0.6 + 0.9], [p[0], p[1], 9.9], white, [0, -200, 0]); }
  screen(n, 0, 74.6, 9.4, 18, 8.4, 180, [["고척스카이돔", 0.72, 0.28, "#FFFFFF"], ["1  2  3  4  5  6  7  8  9", 0.42, 0.15, "#CFE0FF"], ["0  0  0  0  0  0  0  0  0", 0.22, 0.15, "#FFD75E"]]);
  for (const e of [-1, 1]) { const d = 90 - e * 52, p = at(d, W(d) - 6), deg = Math.atan2(HOME[1] - p[1], HOME[0] - p[0]) / RAD - 90; screen(n, p[0], p[1], 8.6, 22.4, 7.68, deg, [["GOCHEOK", 0.68, 0.36, "#FFFFFF"], ["SKY DOME", 0.3, 0.3, "#FFD75E"]]); }
}

// ── 둘레의 철골 벽과 지붕 ──────────────────────────────────

const TRUSS = range(0, 352.5, 7.5);
function shellWall(n) {
  const F = FIELD, W = wallAt, z = (d, h, o = 0) => at(d, W(d) - o, h);
  for (let d = 0; d < 360; d += 7.5) { const e = d + 7.5, m = d + 3.75, corner = [12, 168].some((c) => Math.abs(((m - c + 540) % 360) - 180) < 22); // 파울 기둥 쪽 구석은 바깥빛이 드는 둥근 창
    const high = (t) => { const c = [12, 168].reduce((a, v) => Math.min(a, Math.abs(((t - v + 540) % 360) - 180)), 99); return 2 + 13 * Math.sqrt(Math.max(0, 1 - (c / 23) ** 2)); };
    if (corner) { face(n, z(d, F), z(e, F), z(e, 1.5), z(d, 1.5), dim); face(n, z(d, 1.5), z(e, 1.5), z(e, high(e)), z(d, high(d)), day); face(n, z(d, high(d)), z(e, high(e)), z(e, 29), z(d, 29), dusk, undefined, { step: 9 }); } else { const low = d > 230 && d < 308 ? 5 : F; face(n, z(d, low), z(e, low), z(e, 29), z(d, 29), dusk, undefined, { step: 9 }); }
    if (d < 230 || d > 308) n.bar(z(d, 0).slice(0, 2), z(e, 0).slice(0, 2), F, 29); // 정문 쪽은 복도의 벽이 막는다
    // 앞뒤 두 줄의 기둥과 엇댄 살
    const lows = d > 195 && d < 345 ? 12 : d >= 45 && d <= 135 ? 10 : 0, H = [0, 7.5, 15, 22, 29].filter((h) => h >= lows); if (!lows) H.unshift(F + 4); strip(n, z(d, H[0], 2.4), z(d, 29, 2.4), 0.55, steel); for (let i = 0; i + 1 < H.length; i++) { const [a, b] = [H[i], H[i + 1]]; strip(n, z(d, a, 2.4), z(e, b, 2.4), 0.28, thin); strip(n, z(e, a, 2.4), z(d, b, 2.4), 0.28, thin); strip(n, z(d, b, 2.4), z(e, b, 2.4), 0.36, steel); strip(n, z(d, a, 0.2), z(d, b, 2.4), 0.18, thin); }
  }
}
function roof(n) {
  const S = [[0.16, 29], [0.3, 37.5], [0.52, 43], [0.73, 45.6], [1.01, 47.4]], P = (d, i, o = 0) => { const p = shell(d, S[i][0]), l = Math.hypot(...p); return [p[0] * (1 - (o * 0.6) / l), p[1] * (1 - (o * 0.6) / l), S[i][1] - o]; }, eye = [0, 0, 0];
  for (const d of TRUSS) { const e = d + 7.5; for (let i = 0; i + 1 < S.length; i++) { face(n, P(d, i), P(e, i), P(e, i + 1), P(d, i + 1), dusk, eye, { step: 12 }); strip(n, P(d, i, 2.2), P(d, i + 1, 2.2), 0.5, steel, eye); strip(n, P(d, i, 0.2), P(d, i + 1, 2.2), 0.26, thin, eye); strip(n, P(d, i, 2.2), P(e, i + 1, 2.2), 0.26, thin, eye); strip(n, P(e, i, 2.2), P(d, i + 1, 2.2), 0.26, thin, eye); strip(n, P(d, i + 1, 2.2), P(e, i + 1, 2.2), i === 3 ? 1.1 : 0.36, steel, eye); } }
  // 가운데의 막 지붕과 활처럼 굽은 살
  const M = [[1, 47.2], [0.82, 53.2], [0.55, 57.8], [0.28, 60.4], [0, 61.2]], Q = (d, k, h) => { const p = near(d); return [p[0] * k, p[1] * k, h]; }, rise = (x, y) => { const k = Math.min(1, Math.hypot(x / 52, y / 63)); for (let i = 0; i + 1 < M.length; i++) if (k <= M[i][0] && k >= M[i + 1][0]) return M[i][1] + ((M[i][0] - k) / (M[i][0] - M[i + 1][0])) * (M[i + 1][1] - M[i][1]); return 47.2; };
  for (const d of range(0, 350, 10)) for (let i = 0; i + 1 < M.length; i++) face(n, Q(d, M[i][0], M[i][1]), Q(d + 10, M[i][0], M[i][1]), Q(d + 10, M[i + 1][0], M[i + 1][1]), Q(d, M[i + 1][0], M[i + 1][1]), film, eye);
  const arch = (get, lim, w, s, k = 10, drop = 0.8) => { let last = null; for (let i = 0; i <= k; i++) { const t = -lim + (2 * lim * i) / k, [x, y] = get(t), p = [x, y, rise(x, y) - drop]; if (last) strip(n, last, p, w, s, eye); last = p; } };
  for (let y = -54; y <= 54; y += 9) { const l = 52 * Math.sqrt(1 - (y / 63) ** 2); arch((t) => [t, y], l, 0.5, steel); arch((t) => [t, y + 1.6], l * 0.985, 0.24, thin, 10, 2.2); } for (let x = -40; x <= 40; x += 10) arch((t) => [x, t], 63 * Math.sqrt(1 - (x / 52) ** 2), 0.36, thin);
  // 조명탑 대신 지붕에 매단 투광등 네 줄
  for (const d of [48, 132, 228, 312]) { const p = P(d, 1, 2.6), q = [-Math.sin(d * RAD), Math.cos(d * RAD)]; for (let i = -5; i <= 5; i++) for (const r of [0, 1]) { const c = [p[0] * (1 - r * 0.012) + q[0] * i * 1.7, p[1] * (1 - r * 0.012) + q[1] * i * 1.7, p[2] - 1 + r * 1.7]; face(n, [c[0] - q[0] * 0.7, c[1] - q[1] * 0.7, c[2]], [c[0] + q[0] * 0.7, c[1] + q[1] * 0.7, c[2]], [c[0] + q[0] * 0.7, c[1] + q[1] * 0.7, c[2] + 1.2], [c[0] - q[0] * 0.7, c[1] - q[1] * 0.7, c[2] + 1.2], glow, [0, 0, 0]); } n.lamp(p[0] * 0.9, p[1] * 0.9, p[2] - 2, { wide: 14, deep: 3, power: 520, warm: 0.08, show: false }); }
  for (const [x, y] of [[-18, -26], [18, -26], [-18, 26], [18, 26], [0, 0]]) n.lamp(x, y, 46, { wide: 16, deep: 16, power: 400, warm: 0.15, show: false });
}
