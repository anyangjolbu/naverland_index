// 동대문디자인플라자 안: 흰 곡면의 큰 홀에서 조형계단이 리본처럼 감아 오르고, 오른쪽에서 시작한 디자인둘레길이 크게 돌아 계단 위의 발코니로 나온다. 왼쪽은 빛나는 줄이 겹겹이 걸린 전시홀이다.
// 곧은 모서리가 거의 없는 곳이라 벽과 난간은 길을 따라 단면을 밀어 짓는다(web).
import { box4, skin } from "./tour-nook.js?v=20261227bangbae2";
import * as D from "./tour-decor.js?v=20261227bangbae2";

export const SITE = {
  name: "동대문디자인플라자", short: "DDP", at: [1323.96, 6715.3], n: [-0.75788, 0.65239], h: 6.62, wide: 6, tall: 2.9, porch: 1.6,
  sure: "실제: 모서리 없는 흰 벽과 벽을 따라 흐르는 빛의 줄, 나무 디딤판에 흰 띠 난간을 두른 조형계단, 층을 완만하게 잇는 디자인둘레길의 배부른 벽과 검은 등줄, 겹겹의 천장과 에스컬레이터가 있는 전시홀(서울시와 건축 매체의 사진). 어림: 문과 방의 자리, 모든 치수. 실제 둘레길은 지하 2층에서 4층까지 533m이고 여기서는 한 층만 80m로 줄였다. 놓인 물건은 지어낸 것",
};

const RAD = Math.PI / 180, F2 = 5, TOP = 14.6;
const WHITE = skin("#EEF0F1", "plain", { gloss: 0.25 }), SHELL = skin("#F1F2F3", "plain", { gloss: 0.15, emit: 0.03 }), GLOSS = skin("#E4E7E9", "plain", { gloss: 0.85 }), LINE = skin("#F7FBFF", "plain", { emit: 1 }), OAK = skin("#B98A55", "grain", { gloss: 0.35 }), RISER = skin("#9C7145", "grain", { gloss: 0.3 }), BLACK = skin("#1B1D1F", "plain", { gloss: 0.4 }), STEEL = skin("#B4B9BC", "metal", { gloss: 0.7 }), GLASS = skin("#6F8FB4", "plain", { gloss: 0.9, emit: 0.22 }), GREY = skin("#8F9497", "plain", { gloss: 0.3 }), CONCRETE = skin("#A3A5A4", "stone", { gloss: 0.15, size: 1.4 }), CEIL = skin("#F4F5F5", "plain", { emit: 0.05 });

// 점 그물. 보이는 쪽은 (줄을 따라 가는 방향)×(다음 줄로 가는 방향)
function web(n, grid, s) {
  const sub = (p, q) => p.map((v, k) => v - q[k]), rows = grid.length, cols = grid[0].length; let far = 0;
  const ids = grid.map((row, j) => { if (j) far += Math.hypot(...sub(row[cols >> 1], grid[j - 1][cols >> 1])); let along = 0; return row.map((p, i) => {
    if (i) along += Math.hypot(...sub(p, row[i - 1]));
    const u = sub(row[Math.min(cols - 1, i + 1)], row[Math.max(0, i - 1)]), v = sub(grid[Math.min(rows - 1, j + 1)][i], grid[Math.max(0, j - 1)][i]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c) || 1;
    return n.dot(p, c.map((e) => e / l), along, far, s);
  }); });
  for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < cols; i++) n.heap.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
}
// 점들을 부드럽게 지나는 길을 고르게 k칸으로 나눈다. 점마다 [x, y, 길이, 오른쪽 단위벡터]
function trail(P, k) {
  const fine = []; for (let i = 0; i + 1 < P.length; i++) { const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let j = 0; j < 24; j++) { const t = j / 24; fine.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); } } fine.push(P[P.length - 1]);
  const far = [0]; for (let i = 1; i < fine.length; i++) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1])); const all = far[far.length - 1], at = (d) => { let i = 1; while (i < far.length - 1 && far[i] < d) i++; const t = (d - far[i - 1]) / (far[i] - far[i - 1]); return [0, 1].map((e) => fine[i - 1][e] + (fine[i][e] - fine[i - 1][e]) * t); };
  return Array.from({ length: k + 1 }, (_, i) => { const d = (all * i) / k, p = at(d), a = at(Math.max(0, d - 0.1)), b = at(Math.min(all, d + 0.1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: p[0], y: p[1], d, r: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }; });
}
const off = (p, u, h) => [p.x + p.r[0] * u, p.y + p.r[1] * u, h];
// 길의 한쪽에 선 흰 띠 난간. e는 1이면 오른쪽, -1이면 왼쪽. 겉에는 빛나는 줄이 흐른다
const LIP = [[0.12, -0.5], [0.3, -0.1], [0.38, 0.4], [0.36, 0.84], [0.26, 1.06], [0.13, 1.12], [0.03, 1.05], [0, 0.9], [0, -0.1]];
function ribbon(n, path, e, u, hOf, { line = true, body = true } = {}) {
  const rows = LIP.map(([o, v]) => path.map((p, i) => off(p, e * (u + o), hOf(p, i) + v))); web(n, e > 0 ? rows : [...rows].reverse(), WHITE);
  if (line) { const L = [[0.375, 0.42], [0.4, 0.46], [0.395, 0.56], [0.36, 0.6]].map(([o, v]) => path.map((p, i) => off(p, e * (u + o + 0.015), hOf(p, i) + v))); web(n, e > 0 ? L : [...L].reverse(), LINE); }
  for (const i of [0, path.length - 1]) { const q = LIP.map(([o, v]) => off(path[i], e * (u + o), hOf(path[i], i) + v)), m = [path[i].r[1], -path[i].r[0], 0].map((v) => v * (i ? -1 : 1)), c = n.dot(off(path[i], e * (u + 0.18), hOf(path[i], i) + 0.4), m, 0, 0, WHITE), ids = q.map((w) => n.dot(w, m, 0, 0, WHITE)); for (let k = 0; k + 1 < ids.length; k++) (e > 0) === (i > 0) ? n.heap.face(c, ids[k], ids[k + 1]) : n.heap.face(c, ids[k + 1], ids[k]); }
  if (body) for (let i = 0; i + 1 < path.length; i++) { const [a, b] = [path[i], path[i + 1]], h = Math.min(hOf(a, i), hOf(b, i + 1)); n.stop([off(a, e * u, 0), off(a, e * (u + 0.34), 0), off(b, e * (u + 0.34), 0), off(b, e * u, 0)].map((p) => p.slice(0, 2)), h + 1.35, Math.max(0, h - 0.45)); }
}
const steps = (a, b, gap) => { const k = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: k }, (_, i) => a + ((b - a) * (i + 0.5)) / k); };
const spots = (n, list, r = 0.11) => { for (const [x, y, h] of list) { const e = Array.from({ length: 8 }, (_, i) => n.dot([x + Math.cos(i * 45 * RAD) * r, y + Math.sin(i * 45 * RAD) * r, h - 0.012], [0, 0, -1], 0, 0, LINE)); for (let i = 1; i < 7; i++) n.heap.face(e[0], e[i + 1], e[i]); } };

function door(n) { // 가운데 두 짝이 열리는 유리문. 양옆은 붙박이
  const W = 3, T = SITE.tall, g = 1.25, t = 0.25;
  n.flat(box4(-W - 0.4, 0, W + 0.4, t), 0.002, GREY);
  const leaf = (a, b, y) => { for (const [p, q, r, s] of [[a, 0, a + 0.05, T], [b - 0.05, 0, b, T], [a, 0, b, 0.09], [a, T - 0.07, b, T]]) n.box(p, y - 0.02, q, r, y + 0.02, s, BLACK, { faces: "NSEWTB" }); n.clear([a + 0.05, y], [b - 0.05, y], 0.09, T - 0.07, "#A9BBB8"); };
  n.sheet([-W, t, 0], [-W, 0, 0], [-W, 0, T], [-W, t, T], WHITE); n.sheet([W, 0, 0], [W, t, 0], [W, t, T], [W, 0, T], WHITE); n.sheet([-W, t, T], [W, t, T], [W, 0, T], [-W, 0, T], WHITE);
  for (const e of [-1, 1]) { leaf(Math.min(e * W, e * g), Math.max(e * W, e * g), 0.1); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); n.bar([e * W, 0], [e * W, t], 0, T); }
  n.leaf("gateL", { slide: [-g + 0.08, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => leaf(-g, 0, 0.14)); n.leaf("gateR", { slide: [g - 0.08, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => leaf(0, g, 0.14));
  n.pane([-W, 0.02], [W, 0.02], 0.05, T, { glass: false, panes: 2, open: 0.9 });
}

// ── 조형계단이 있는 큰 홀 ───────────────────────────────────

const X = 13, Y0 = 0.25, Y1 = 27, TURN = 9, MID = 13.2, HALF = 2.55; // 홀의 네모와 모서리의 반지름, 둘레길이 시작하는 자리와 폭의 절반
const EGG = [[X - TURN, Y0 + TURN, -90], [X - TURN, Y1 - TURN, 0], [-X + TURN, Y1 - TURN, 90], [-X + TURN, Y0 + TURN, 180]].flatMap(([x, y, t]) => Array.from({ length: 9 }, (_, i) => [x + Math.cos((t + i * 11.25) * RAD) * TURN, y + Math.sin((t + i * 11.25) * RAD) * TURN])); // 8번이 오른쪽, 17번이 뒤, 26번이 왼쪽, 35번이 앞의 곧은 변
const ART = [12.2, 16]; // 전시홀로 드는 문의 y
const EDGE = [[12.9, 19.4], [9.4, 21.9], [4.6, 23], [0, 23.3], [-3, 23.1], [-6.2, 22.8], [-9.4, 21.9], [-12.9, 19.4]]; // 발코니의 앞선

function atrium(n) {
  const room = n.room("디자인플라자 로비", [[-4, 0.02], [4, 0.02], ...EGG], { high: TOP, dark: true }); n.step = 2;
  n.flat(EGG, 0, GLOSS); door(n);
  EGG.forEach((a, i) => {
    const b = EGG[(i + 1) % EGG.length], hole = i === 8 ? [[MID - HALF - a[1], MID + HALF - a[1], 0, 4.4]] : i === 26 ? [[a[1] - ART[1], a[1] - ART[0], 0, 4]] : i === 35 ? [[1, 7, 0, SITE.tall]] : [];
    n.wall(a, b, 0, F2, WHITE, hole); if (i === 17) n.wall(a, b, F2, 9.8, WHITE, [[4 - HALF, 4 + HALF, F2, F2 + 4.4]]); else n.bar(a, b, F2, 10);
  });
  // 위로 갈수록 안으로 말리는 껍질. 두 껍질 사이로 빛의 줄이 물결친다
  const loop = [...EGG, EGG[0]], cy = (Y0 + Y1) / 2, wave = (i) => 9.8 + (i % 36 > 16 && i % 36 < 19 ? 0 : 0.9 * Math.sin((i / 36) * Math.PI * 4 + 0.6)) * (Math.abs((i % 36) - 17.5) > 4 ? 1 : 0.2), at = (i, k, h) => [loop[i][0] * k, cy + (loop[i][1] - cy) * k, h];
  const lower = [[1.0, 0], [1.012, 0.35], [1.01, 0.7], [1, 1]]; web(n, [...lower].reverse().map(([k, t]) => loop.map((_, i) => at(i, i % 36 > 16 && i % 36 < 19 ? 1 : k, F2 + (wave(i) - F2) * t)).slice(18, 37)), SHELL); web(n, [...lower].reverse().map(([k, t]) => loop.map((_, i) => at(i, i > 16 ? 1 : k, F2 + (wave(i) - F2) * t)).slice(0, 18)), SHELL);
  web(n, [[0.99, 0.13], [0.985, 0]].map(([k, v]) => loop.map((_, i) => at(i, k, wave(i) + v))), LINE); web(n, [[0.985, 0], [1.0, -0.02]].map(([k, v]) => loop.map((_, i) => at(i, k, wave(i) + v))), WHITE);
  web(n, [[0.5, 1], [0.64, 0.985], [0.78, 0.9], [0.9, 0.68], [0.965, 0.36], [0.99, 0.03]].map(([k, t]) => loop.map((_, i) => at(i, k, wave(i) + 0.1 + (TOP - 0.1 - wave(i)) * t))), SHELL);
  const eye = EGG.map(([x, y]) => [x * 0.5, cy + (y - cy) * 0.5]), eye2 = EGG.map(([x, y]) => [x * 0.42, cy + (y - cy) * 0.42]); n.flat(eye, TOP, SHELL, { down: true, holes: [eye2] }); n.flat(eye2, TOP + 0.35, skin("#E8F1F8", "plain", { emit: 0.75 }), { down: true, step: 5 }); eye2.forEach((a, i) => { const b = eye2[(i + 1) % eye2.length]; n.sheet([...b, TOP], [...a, TOP], [...a, TOP + 0.35], [...b, TOP + 0.35], LINE); });
  // 모서리가 둥근 창: 검은 살의 푸른 유리
  for (const [i, h0, h1, w] of [[3, 5.9, 8.6, 1.5], [5, 5.9, 8.4, 1.5], [12, 6.4, 8.6, 1.3], [22, 6.4, 8.6, 1.3], [30, 5.9, 8.6, 1.5], [32, 5.9, 8.6, 1.5], [35, 4.4, 8.8, 5]]) { const a = EGG[i], b = EGG[(i + 1) % 36], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], t = Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD; n.put(m[0], m[1], 0, t, () => windowOf(n, w / 2 + (i === 35 ? 1 : 0.1), h0, h1, i === 35 ? 0.03 : 0.16)); }
  balcony(n); climb(n);
  // 가운데를 가로지르는 위층의 띠: 올려다보면 겹쳐 보인다
  for (const [P, h0, h1] of [[[[12.6, 7.5], [7, 11], [0, 11.6], [-6, 9], [-11.6, 5.4]], 10.6, 7.6], [[[-12.8, 15], [-7, 13.6], [0, 16.4], [6, 19.4], [11.4, 22.4]], 8.4, 11.2]]) { const p = trail(P, 18), h = (q) => h0 + (h1 - h0) * (q.d / p[p.length - 1].d); ribbon(n, p, 1, 0.9, h, { body: false }); ribbon(n, p, -1, 0.9, h, { body: false }); web(n, [[-1.05, -0.46], [-0.5, -0.72], [0.5, -0.72], [1.05, -0.46]].map(([u, v]) => p.map((q) => off(q, u, h(q) + v))), WHITE); }
  // 안내대: 흰 물결 책상
  { const p = trail([[-9.6, 5.4], [-7.6, 7.2], [-7.6, 9.8], [-9.4, 11.4]], 12); web(n, [[-0.42, 1.0], [-0.1, 1.06], [0.3, 1.04], [0.44, 0.94], [0.3, 0.5], [0.12, 0.1], [0.12, 0]].reverse().map(([u, v]) => p.map((q) => off(q, u, v))), WHITE); web(n, [[0.12, 0.02], [0.13, 0.09]].map(([u, v]) => p.map((q) => off(q, u + 0.02, v))), LINE); for (let i = 0; i + 1 < p.length; i++) n.stop([off(p[i], -0.42, 0), off(p[i], 0.44, 0), off(p[i + 1], 0.44, 0), off(p[i + 1], -0.42, 0)].map((q) => q.slice(0, 2)), 1.06); for (const i of [4, 8]) n.put(...off(p[i], -0.1, 0).slice(0, 2), 1.05, Math.atan2(p[i].r[1], p[i].r[0]) / RAD + 90, () => { n.box(-0.26, -0.02, 0.1, 0.26, 0.02, 0.44, BLACK); n.box(-0.03, -0.02, 0, 0.03, 0.02, 0.1, BLACK); }); }
  const label = (i, dx, h, w, t, s, o = {}) => { const a = EGG[i], b = EGG[(i + 1) % 36]; n.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD, () => n.sign(dx, 0.03, h, w, t, s, { ink: "#2A2D30", weight: 700, ...o })); };
  label(8, 0, 4.74, 3.4, 0.3, "디자인둘레길"); label(26, 0, 4.4, 3.4, 0.34, "전시홀"); label(29, 0, 2.2, 1.7, 0.9, "DDP", { weight: 800 }); label(6, 0, 2.3, 1.7, 0.26, "길을 따라 2층으로");
  for (const [x, y] of [[8.2, 4.4], [9.6, 18.4]]) pebble(n, x, y);
  for (const [x, y, p] of [[0, 6, 34], [0, 13, 44], [0, 20, 36], [-7, 13, 32], [7, 13, 32]]) n.lamp(x, y, 12.6, { wide: 3, deep: 3, power: p, warm: 0.06, show: false }); for (const [x, y] of [[-8, 25], [0, 25.4], [8, 25]]) n.lamp(x, y, 4.4, { wide: 0.6, deep: 0.6, power: 7, warm: 0.15, show: false }); spots(n, [[-8, 24.4], [-4.6, 25.2], [0, 25.4], [4.6, 25.2], [8, 24.4]].map(([x, y]) => [x, y, F2 - 0.5]));
  return room;
}
function windowOf(n, w, h0, h1, y) { const r = 0.28, P = []; for (const [cx, ch, t] of [[w - r, h0 + r, -90], [w - r, h1 - r, 0], [-w + r, h1 - r, 90], [-w + r, h0 + r, 180]]) for (let i = 0; i <= 3; i++) { const a = (t + i * 30) * RAD; P.push([cx + Math.cos(a) * r, ch + Math.sin(a) * r]); } const o = n.dot([0, y, (h0 + h1) / 2], [0, 1, 0], 0, 0, GLASS), e = P.map(([x, h]) => n.dot([x, y, h], [0, 1, 0], x, h, GLASS)); for (let i = 0; i < e.length; i++) n.heap.face(o, e[(i + 1) % e.length], e[i]); for (const x of steps(-w, w, 0.85).slice(1)) n.box(x - 0.4 - 0.025, y, h0 + 0.05, x - 0.4 + 0.025, y + 0.05, h1 - 0.05, BLACK, { faces: "NEW" }); for (const h of steps(h0, h1, 1).slice(1)) n.box(-w + 0.05, y, h - 0.5, w - 0.05, y + 0.05, h - 0.46, BLACK, { faces: "NTB" }); }
function pebble(n, x, y, s = 1) { n.soft(x - 0.95 * s, y - 0.6 * s, 0, x + 0.95 * s, y + 0.6 * s, 0.46 * s, 0.24 * s, WHITE, { stop: true }); }

const GAP = [-7.95, -4.45]; // 계단이 발코니에 닿는 자리
function balcony(n) {
  const p = trail(EDGE, 40), line = p.map((q) => [q.x, q.y]), back = EGG.slice(11, 26).filter(([, y]) => y > 19.4), floor = [...[...line].reverse(), ...back]; // 앞선을 왼쪽에서 오른쪽으로, 뒷벽을 오른쪽에서 왼쪽으로
  n.deck(floor, F2); n.flat(floor, F2 + 0.004, GLOSS); n.flat(floor, F2 - 0.48, CEIL, { down: true });
  const right = p.filter((q) => q.x > GAP[1]), left = p.filter((q) => q.x < GAP[0]); for (const part of [right, left]) ribbon(n, part, -1, -0.02, () => F2);
  const mid = p.filter((q) => q.x > GAP[0] - 0.6 && q.x < GAP[1] + 0.6); web(n, [[0.02, F2], [0.02, F2 - 0.5]].map(([u, h]) => mid.map((q) => off(q, -u, h))), WHITE);
}
function climb(n) { // 조형계단: 나무 디딤판을 흰 띠 둘이 감싼다
  const path = trail([[3.2, 11.4], [-0.6, 14.3], [-4.6, 16.2], [-6.6, 19], [-6.2, 22.9]], 96), all = path[96].d, U = 1.5, count = 31, up = F2 / count, rest = [0.46, 0.56], z = (d) => { const t = d / all, k = t < rest[0] ? t / (1 - 0.1) : t < rest[1] ? rest[0] / 0.9 : (t - 0.1) / 0.9; return Math.min(1, k) * F2; };
  const cut = [0]; for (let i = 1; i < 96; i++) if (Math.floor(z(path[i].d) / up + 1e-6) > cut.length - 1) cut.push(i); while (cut.length > count) cut.pop(); cut.push(96);
  for (let k = 0; k + 1 < cut.length; k++) { const run = path.slice(cut[k], cut[k + 1] + 1), h = Math.min(F2, (k + 1) * up), a = run[0], b = run[run.length - 1], ring = [...run.map((p) => off(p, U, 0).slice(0, 2)), ...[...run].reverse().map((p) => off(p, -U, 0).slice(0, 2))]; web(n, [run.map((p) => off(p, U, h)), run.map((p) => off(p, -U, h))], OAK); n.sheet(off(a, -U, h - up), off(a, U, h - up), off(a, U, h), off(a, -U, h), RISER); n.deck(ring, h); if (h < 2.4 && h > 0.3) n.stop(ring, h - 0.25, 0); void b; }
  const few = path.filter((_, i) => i % 4 === 0), hOf = (p) => z(p.d); for (const e of [1, -1]) ribbon(n, few, e, U, hOf);
  web(n, [[-U - 0.12, -0.5], [-0.8, -0.78], [0, -0.86], [0.8, -0.78], [U + 0.12, -0.5]].map(([u, v]) => few.map((p) => off(p, u, Math.max(0.01, z(p.d) + v)))), WHITE);
  for (const e of [1, -1]) for (let i = 1; i < few.length; i++) n.rod(off(few[i - 1], e * (U - 0.09), z(few[i - 1].d) + 0.92), off(few[i], e * (U - 0.09), z(few[i].d) + 0.92), 0.022, STEEL, { n: 6, cap: false });
}

// ── 디자인둘레길 ────────────────────────────────────────────

const WAY = [[X - 0.02, MID], [18.5, 13.1], [26, 14.6], [32.6, 20], [34, 28], [29.4, 36], [20, 40.6], [10, 40.6], [2.6, 36.6], [0, 31.4], [0, Y1 - 0.02]];
function walk(n) {
  const path = trail(WAY, 46), all = path[46].d, z = (p) => F2 * Math.max(0, Math.min(1, (p.d - 4) / (all - 8))), room = n.room("디자인둘레길", [...path.map((p) => off(p, 2.9, 0).slice(0, 2)), ...[...path].reverse().map((p) => off(p, -2.9, 0).slice(0, 2))], { high: F2 + 4.6, dark: true });
  // 단면: 바닥은 오른쪽에서 왼쪽으로, 배부른 왼쪽 벽을 타고 올라 천장을 건너 오른쪽 벽으로 내려온다. 배는 길을 따라 부풀었다 줄어든다
  const fat = (p) => Math.min(1, Math.min(p.d, all - p.d) / 6) * (0.75 + 0.45 * Math.sin(p.d * 0.17)), row = (u, v, k = 0) => path.map((p) => off(p, u + k * fat(p), z(p) + v));
  web(n, [row(HALF, 0), row(-HALF, 0)], GLOSS);
  web(n, [row(-HALF, 0, 0), row(-HALF, 0.35, 0.34), row(-HALF, 1.1, 0.86), row(-HALF, 1.9, 0.98), row(-HALF, 2.8, 0.6), row(-HALF, 3.6, 0.12), row(-HALF, 4.05, 0), row(-HALF + 0.3, 4.32), row(-HALF + 0.9, 4.42), row(HALF - 0.9, 4.42), row(HALF - 0.3, 4.32), row(HALF, 4.05), row(HALF, 3, -0.1), row(HALF, 1.5, -0.24), row(HALF, 0, 0)], SHELL);
  web(n, [row(HALF - 0.02, 1.62, -0.24), row(HALF - 0.02, 1.52, -0.24)], LINE); web(n, [row(-HALF + 0.02, 0.02), row(-HALF + 0.03, 0.1, 0.1)], LINE);
  const bend = (u) => path.map((p) => off(p, u + 0.35 * Math.sin(p.d * 0.11), z(p) + 4.405)); for (const u of [-0.85, 0.7]) web(n, [bend(u - 0.09), bend(u + 0.09)], BLACK);
  spots(n, path.filter((_, i) => i % 2 === 1).flatMap((p) => [-0.85, 0.7].map((u) => off(p, u + 0.35 * Math.sin(p.d * 0.11), z(p) + 4.4))), 0.06);
  for (let i = 0; i < 46; i++) { const [a, b] = [path[i], path[i + 1]], q = (p, u) => off(p, u, 0).slice(0, 2); n.deck([q(a, HALF), q(b, HALF), q(b, -HALF), q(a, -HALF)], [a.x, a.y, z(a)], [b.x, b.y, z(b)]); const h = Math.min(z(a), z(b)); for (const e of [1, -1]) { const w = (p) => (e > 0 ? HALF - 0.06 - 0.12 * fat(p) : HALF - 0.06 - 0.7 * fat(p)); n.bar(q(a, e * w(a)), q(b, e * w(b)), h - 0.1, h + 4.5); } }
  // 벽을 따라 놓은 디자인 소품: 흰 좌대 위에 하나씩
  [6, 11, 16, 21, 26, 31, 36, 41].forEach((i, k) => { const p = path[i], t = Math.atan2(-p.r[1], -p.r[0]) / RAD - 90; n.put(...off(p, 1.75, 0).slice(0, 2), z(p) + 0.01, t, () => { n.box(-0.55, -0.42, -0.1, 0.55, 0.42, 0.42, WHITE, { faces: "NSEWT", stop: true }); n.box(-0.5, 0.421, -0.02, 0.5, 0.43, 0.03, LINE, { faces: "N" }); n.put(0, 0, 0.42, 0, () => piece(n, k)); n.sign(0, 0.43, 0.26, 0.9, 0.1, NAMES[k % 6], { ink: "#3A3E42" }); }); });
  for (const i of [3, 8, 13, 18, 23, 28, 33, 38, 43]) { const p = path[i]; n.lamp(p.x, p.y, z(p) + 4.2, { wide: 1.6, deep: 1.6, power: 24, warm: 0.05, show: false }); }
  return room;
}
const NAMES = ["둥근 의자", "세 다리 탁자", "물결 의자", "큰 전등갓", "쌓는 그릇", "한 장 의자"], HUE = ["#D8503A", "#2F5E8C", "#E2AE3C", "#3F7D63", "#7A5AA0", "#E27A52"].map((c) => skin(c, "plain", { gloss: 0.55 }));
function piece(n, k) { // 지어낸 디자인 소품 여섯
  const s = HUE[k % 6];
  if (k % 6 === 0) n.lathe(0, 0, [[0.16, 0], [0.12, 0.12], [0.34, 0.34], [0.4, 0.56], [0.36, 0.58], [0.28, 0.4], [0, 0.36]], s, { n: 20 });
  if (k % 6 === 1) { n.lathe(0, 0, [[0.4, 0.5], [0.42, 0.53], [0, 0.55]], s, { n: 20 }); for (const t of [0, 120, 240]) n.rod([Math.cos(t * RAD) * 0.36, Math.sin(t * RAD) * 0.36, 0], [Math.cos(t * RAD) * 0.1, Math.sin(t * RAD) * 0.1, 0.52], 0.022, OAK, { n: 6 }); }
  if (k % 6 === 2) { const P = [[0.34, 0], [0.3, 0.2], [0.34, 0.4], [0.1, 0.42], [-0.16, 0.38], [-0.26, 0.5], [-0.34, 0.95]]; for (const t of [1, -1]) web(n, (t > 0 ? P : [...P].reverse()).map(([y, h]) => [[-0.26, y, h], [0.26, y, h]]), s); }
  if (k % 6 === 3) { n.lathe(0, 0, [[0.18, 0], [0.18, 0.03], [0.02, 0.05], [0.02, 0.6]], BLACK, { n: 14 }); n.lathe(0, 0, [[0.36, 0.56], [0.3, 0.8], [0.14, 0.94], [0, 0.97]], s, { n: 20 }); n.lathe(0, 0, [[0, 0.62], [0.34, 0.57]], LINE, { n: 16 }); }
  if (k % 6 === 4) for (let i = 0; i < 4; i++) n.lathe((i % 2) * 0.05, 0, [[0.12, i * 0.16], [0.3 - i * 0.04, 0.16 + i * 0.16], [0.27 - i * 0.04, 0.16 + i * 0.16], [0, 0.06 + i * 0.16]], HUE[(k + i) % 6], { n: 18 });
  if (k % 6 === 5) { const P = Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * 1.5 * Math.PI; return [Math.cos(t) * 0.3, 0.34 + Math.sin(t) * 0.33]; }); for (const t of [1, -1]) web(n, (t > 0 ? P : [...P].reverse()).map(([y, h]) => [[-0.27, y, h], [0.27, y, h]]), s); }
}

// ── 전시홀 ──────────────────────────────────────────────────

const HALL = [[-14.5, 10.4], [-14.5, 42], [-38, 42], [-38, 25], [-35.4, 20.4], [-25, 10.4]], DECK = 4.4;
function hall(n) {
  const room = n.room("전시홀", [[-X + 0.1, ART[0]], [-X + 0.1, ART[1]], [-14.5, ART[1]], ...HALL.slice(1), HALL[0], [-14.5, ART[0]]], { high: 10.6, dark: true }); n.step = 2.4;
  n.flat(HALL, 0, GLOSS); n.flat(box4(-14.5, ART[0], -X, ART[1]), 0.004, GLOSS); n.flat(box4(-14.5, ART[0], -X, ART[1]), 4, WHITE, { down: true }); n.wall([-14.5, ART[0]], [-X, ART[0]], 0, 4, WHITE); n.wall([-X, ART[1]], [-14.5, ART[1]], 0, 4, WHITE);
  HALL.forEach((a, i) => n.wall(a, HALL[(i + 1) % HALL.length], 0, 10.6, WHITE, i ? [] : [[ART[0] - a[1], ART[1] - a[1], 0, 4]]));
  // 벽에 비스듬히 선 빛의 틈
  for (const y of [28, 32.4, 36.8]) n.sheet([-37.97, y + 0.5, 0.05], [-37.97, y + 0.1, 0.05], [-37.97, y - 1.3, 7.6], [-37.97, y - 0.9, 7.6], LINE); for (const y of [20.6, 24.6]) n.sheet([-14.53, y, 0.05], [-14.53, y + 0.3, 0.05], [-14.53, y + 1.6, 7.6], [-14.53, y + 1.3, 7.6], LINE);
  // 겹겹이 내려온 천장: 앞선이 휘고, 그 밑에 빛의 줄, 사이는 어두운 틈
  const bow = (y, d) => Array.from({ length: 13 }, (_, i) => [-14.5 - (23.5 * i) / 12, y + d * Math.sin((i / 12) * Math.PI) - (i > 9 ? (i - 9) * 0.7 : 0)]), folds = [[10.4, 0, 10], [18.5, 2.6, 9.3], [25.5, 2.6, 8.6], [32.5, 2.4, 7.9], [42.2, 0, 7.9]];
  for (let k = 0; k < 4; k++) { const [y, d, h] = folds[k], a = bow(y, d), b = bow(folds[k + 1][0], folds[k + 1][1]), rows = [0, 0.33, 0.66, 1].map((t) => a.map((p, i) => [p[0], p[1] + (b[i][1] - p[1]) * t, h + 0.25 * Math.sin(t * Math.PI)])); web(n, rows, CEIL); spots(n, [2, 4, 6, 8, 10].flatMap((i) => [0.3, 0.7].map((t) => [a[i][0], a[i][1] + (b[i][1] - a[i][1]) * t, h + 0.2])), 0.13);
    if (k < 3) { const g = folds[k + 1][2]; web(n, [b.map((p) => [...p, g + 0.16]), b.map((p) => [...p, g - 0.02])], LINE); web(n, [b.map((p) => [...p, h + 0.02]), b.map((p) => [...p, g + 0.16])], BLACK); } }
  // 뒤쪽의 2층 복도와 흰 몸통의 에스컬레이터
  n.deck(box4(-38, 37.6, -14.5, 42), DECK); n.flat(box4(-38, 37.6, -14.5, 42), DECK + 0.004, GLOSS); n.flat(box4(-38, 37.6, -14.5, 42), DECK - 0.5, CEIL, { down: true });
  const rim = trail([[-14.5, 37.6], [-17, 37.6]], 2), long = trail([[-20.4, 37.6], [-29, 37.4], [-38, 37.6]], 12); ribbon(n, rim.filter((p) => p.x > -16.9), -1, -0.02, () => DECK); ribbon(n, long, -1, -0.02, () => DECK);
  n.put(-18.7, 37.6 - 10.1, 0, 0, () => D.escalator(n, { rise: DECK, long: 10.1, wide: 1.1 })); for (const [x, e] of [[-19.62, -1], [-17.78, 1]]) { const P = [[27.3, 0], [27.3, 1.1], [28.8, 1.15], [37.6, DECK + 1.15], [37.6, 0]], q = P.map(([y, h]) => [x, y, h]); for (const s of [e, -e]) { const m = [s, 0, 0], X0 = x + s * 0.06, o = n.dot([X0, 33.5, 1.2], m, 0, 0, WHITE), ids = q.map((p) => n.dot([X0, p[1], p[2]], m, p[1], p[2], WHITE)); for (let i = 0; i < 5; i++) s > 0 ? n.heap.face(o, ids[(i + 1) % 5], ids[i]) : n.heap.face(o, ids[i], ids[(i + 1) % 5]); } n.sheet([x - 0.06, 28.8, 1.15], [x + 0.06, 28.8, 1.15], [x + 0.06, 37.6, DECK + 1.15], [x - 0.06, 37.6, DECK + 1.15], WHITE); n.bar([x, 27.3], [x, 37.6], 0, 2); }
  n.stop(box4(-19.6, 31, -17.8, 37.6), 1.3); // 에스컬레이터 밑은 막는다
  for (const x of steps(-37, -21, 3.2)) { n.box(x - 1.35, 41.92, 0.1, x + 1.35, 41.98, 3, GLASS, { faces: "S" }); for (const e of [-1.35, 0, 1.35]) n.box(x + e - 0.03, 41.86, 0, x + e + 0.03, 41.98, 3, BLACK, { faces: "SEW" }); } n.box(-38, 41.86, 6, -14.5, 41.98, 7, GLASS, { faces: "S" }); for (const x of steps(-38, -14.5, 1.2)) n.box(x - 0.02, 41.8, 6, x + 0.02, 41.98, 7, BLACK, { faces: "SEW" });
  // 전시: 낮은 흰 섬 셋과 큰 원반, 이름판
  for (const [x, y, w, d, k] of [[-28, 22.6, 3.2, 1.5, 0], [-22.6, 28.6, 2.2, 1.5, 2], [-31, 31.4, 2.8, 1.6, 4]]) { n.soft(x - w, y - d, 0, x + w, y + d, 0.36, 0.3, WHITE, { stop: true }); for (const [i, u] of [-0.66, 0, 0.66].entries()) n.put(x + u * w, y, 0.35, i * 40 - 30, () => piece(n, k + i)); }
  for (const [i, x, y, r] of [[0, -28, 16.4, 1.5], [1, -33.6, 25.6, 1.1], [2, -24, 34, 1.3]]) { n.lathe(x, y, [[0, 5.4 + i * 0.5], [r, 5.55 + i * 0.5], [r, 5.62 + i * 0.5], [0, 5.9 + i * 0.5]], HUE[i], { n: 26 }); n.rod([x, y, 5.9 + i * 0.5], [x, y, 8.4], 0.01, BLACK, { n: 4, cap: false }); }
  n.put(-14.52, 30, 0, 90, () => { n.sign(0, 0.02, 3, 4.4, 0.8, "곡선의 방", { ink: "#1E2124", weight: 800 }); n.sign(0, 0.02, 2.3, 4.4, 0.26, "이 앱에서 지어낸 의자와 등의 전시", { ink: "#5A6065" }); });
  pebble(n, -21, 18.4, 1.1); pebble(n, -34, 36, 1);
  for (const [x, y] of [[-20, 15], [-27, 19], [-20, 23], [-33, 25], [-24, 29], [-34, 33], [-26, 36]]) n.lamp(x, y, 7.8, { wide: 2.4, deep: 2.4, power: 26, warm: 0.08, show: false }); for (const x of [-34, -27, -21]) n.lamp(x, 40, DECK - 0.6, { wide: 1, deep: 1, power: 5, warm: 0.1, show: false });
  return room;
}

export function build(n) {
  const a = atrium(n), b = walk(n), c = hall(n);
  n.link(a, b, 44); n.link(a, c, 15);
  n.in(0); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 2.5, tall: SITE.tall, face: [SITE.wide, SITE.tall] });
  return n;
}
