// 예술의전당 음악당 안: 둥근 유리 로비에서 뒷문으로 들어서면 콘서트홀 1층의 맨 뒷줄이다.
// 객석의 줄과 구획, 합창석과 박스석, 무대의 꼴은 예술의전당이 공개한 좌석 배치도의 비율을 따르고, 길이는 건물 겉(tour-site-arts.js의 concert)에 맞춰 조금 줄였다.
// 안의 자리는 홀의 가운뎃줄(x=0)로 적고, 문은 그보다 2.71m 오른쪽이다. 객석은 무대 뒤의 한 점 (0, F)를 가운데로 둥글게 놓인다.
import { box4, inRing, skin } from "./tour-nook.js?v=20261226inside11";
import * as D from "./tour-decor.js?v=20261226inside11";

export const SITE = {
  name: "예술의전당 음악당", short: "콘서트홀", at: [1581.93, -3048.79], n: [0.3553, -0.9347], h: 50.9, wide: 6, tall: 2.9, porch: 6,
  sure: "실제: 1층 5구획 22줄과 합창석, 2·3층, 박스석의 배치(공개된 좌석 배치도), 나무 벽과 휜 천장판, 세모 무늬, 회청색 의자(공식 사진). 어림: 길이와 높이, 등, 로비와 계단의 모습",
};

const X0 = -2.71, F = 97, RAD = Math.PI / 180; // 홀의 가운뎃줄, 객석이 둘러싼 점
const polar = (r, deg) => [Math.sin(deg * RAD) * r, F - Math.cos(deg * RAD) * r]; // 그 점에서 r만큼 떨어지고 deg만큼 돌아간 자리
const curve = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => polar(r, a + ((b - a) * i) / n));
const mirror = (list) => list.map(([x, ...rest]) => [-x, ...rest]).reverse(); // 왼쪽. 차례를 뒤집어 안쪽을 보게 한다
const REAR = [0.89, 8.36, 15.52]; // 뒷벽이 꺾이는 각도

const WOOD = skin("#A3613A", "grain", { gloss: 0.28 }), DEEP = skin("#7C4427", "grain", { gloss: 0.28 }), PALE = skin("#E2C19A", "grain", { gloss: 0.2 }), CLOUD = skin("#96552F", "grain", { gloss: 0.22 });
const STAGE = skin("#DDB881", "plank", { gloss: 0.4, size: 0.12 }), FLOOR = skin("#C09A6C", "plank", { gloss: 0.3, size: 0.12 }), CARPET = skin("#5B3450", "rug"), GLOW = skin("#FFE9C6", "plain", { emit: 0.85 }), BULB = skin("#FFF3DC", "plain", { emit: 1 });
const MARBLE = skin("#CFC2AC", "marble", { gloss: 0.72, size: 0.9 }), LIME = skin("#D8CBB5", "stone", { gloss: 0.2 }), WHITE = skin("#F1ECE2"), IRON = skin("#4A4640", "metal", { gloss: 0.6 }), BLACK = skin("#1C1B1B", "plain", { gloss: 0.3 });

// 점들의 그물. grid[j][i] = [x, y, 높이]이고 (i쪽)×(j쪽)이 보이는 쪽이다
function web(n, grid, s) {
  const sub = (p, q) => p.map((v, k) => v - q[k]), rows = grid.length, cols = grid[0].length; let far = 0;
  const ids = grid.map((row, j) => { let along = 0; if (j) far += Math.hypot(...sub(row[cols >> 1], grid[j - 1][cols >> 1])); return row.map((p, i) => {
    if (i) along += Math.hypot(...sub(p, row[i - 1]));
    const u = sub(row[Math.min(cols - 1, i + 1)], row[Math.max(0, i - 1)]), v = sub(grid[Math.min(rows - 1, j + 1)][i], grid[Math.max(0, j - 1)][i]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c) || 1;
    return n.dot(p, c.map((e) => e / l), along, far, s);
  }); });
  for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < cols; i++) n.heap.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
}
const tri = (n, a, b, c, s) => n.sheet(a, b, c, c, s);
// 나뭇결이 가로로 누운 벽. a에서 b로 갈 때 왼쪽에서 보이고, 위는 b쪽으로 비스듬할 수 있다
function laid(n, a, b, low, high, s, highB = high) {
  const J = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4)), I = Math.max(1, Math.round((high - low) / 2.4));
  web(n, Array.from({ length: J + 1 }, (_, j) => { const t = j / J, top = high + (highB - high) * t; return Array.from({ length: I + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, low + ((top - low) * i) / I]); }), s);
  n.bar(a, b, low, Math.max(high, highB));
}

// ── 문과 로비 ───────────────────────────────────────────────

const glassAt = (x) => 94.23 - Math.sqrt(94 ** 2 - x * x), TALL = 9.6, LOW = 4.6, UP = 5.35; // 둥근 유리벽, 로비 천장, 뒤쪽의 낮은 천장, 2층 바닥

function door(n) { // 가운데 두 짝이 열리는 유리문. 양옆은 붙박이
  const W = 3, T = SITE.tall, g = 1.25, t = 0.24;
  n.flat([[-W - 0.2, 0], [W + 0.2, 0], [W + 0.2, t], [-W - 0.2, t]], 0, MARBLE);
  const leaf = (a, b, y) => { for (const [p, q, r, s] of [[a, 0, a + 0.05, T], [b - 0.05, 0, b, T], [a, 0, b, 0.09], [a, T - 0.07, b, T]]) n.box(p, y - 0.02, q, r, y + 0.02, s, IRON, { faces: "NSEWTB" }); n.clear([a + 0.05, y], [b - 0.05, y], 0.09, T - 0.07, "#A9BBB8"); };
  n.sheet([-W, t, 0], [-W, 0, 0], [-W, 0, T], [-W, t, T], IRON); n.sheet([W, 0, 0], [W, t, 0], [W, t, T], [W, 0, T], IRON); n.sheet([-W, t, T], [W, t, T], [W, 0, T], [-W, 0, T], IRON);
  for (const e of [-1, 1]) { leaf(Math.min(e * W, e * g), Math.max(e * W, e * g), 0.1); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); n.bar([e * W, 0], [e * W, t], 0, T); n.bar([e * W, t], [e * (W + 0.2), t], 0, T); }
  n.leaf("gateL", { slide: [-g + 0.08, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => leaf(-g, 0, 0.14)); n.leaf("gateR", { slide: [g - 0.08, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => leaf(0, g, 0.14));
  n.box(-W - 0.2, 0.18, T, W + 0.2, 0.3, T + 0.16, IRON, { faces: "NSTB" });
  n.pane([-W, 0.02], [W, 0.02], 0.05, T, { glass: false, panes: 2, open: 0.9 });
}

const FRONT = [-30, -22.4, -14.9, -7.6, -0.49, 5.91, 13.6, 21.7, 30].map((x) => [x, glassAt(x)]); FRONT[4][1] = FRONT[5][1] = 0.24; // 유리벽이 꺾이는 자리. 가운데 한 칸이 문이다
const back = (r) => [...[-1, 1].flatMap((s) => REAR.map((d) => s * d))].sort((a, b) => a - b).map((d) => polar(r, d)); // 1층 뒷벽의 꼭짓점 여섯
const INNER = back(77), OUTER = back(78.2), TURN = [2.05, 6.05]; // 문은 벽 조각의 한가운데
const GATES = [0, 1, 3, 4]; // 뒷문이 난 조각
const doorIn = (a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [l / 2 - w / 2, l / 2 + w / 2]; };

function lobby(n) {
  const ring = [...FRONT, [30, 21.65], ...[...OUTER].reverse(), [-30, 21.65]], hall = n.room("음악당 로비", ring, { high: TALL });
  n.step = 1.7;
  n.flat(ring, 0, MARBLE);
  n.put(-X0, 0, 0, 0, () => door(n));
  // 유리벽: 살과 창. 문 위에도 유리가 이어진다
  for (let i = 0; i + 1 < FRONT.length; i++) {
    const [a, b] = [FRONT[i], FRONT[i + 1]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), low = i === 4 ? SITE.tall + 0.16 : 0.12, k = i === 4 ? 2 : 3;
    n.pane(a, b, low, TALL, { panes: k, open: 0.8 }); n.bar(a, b, i === 4 ? low : 0, TALL);
    n.put(a[0], a[1], 0, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => {
      for (let j = 0; j <= k; j++) { const x = (long * j) / k; n.box(x - 0.05, 0.01, low, x + 0.05, 0.17, TALL, IRON, { faces: "NEW" }); }
      for (const h of i === 4 ? [6.2] : [0, 3.05, 6.2]) n.box(0, 0.01, h, long, 0.13, h + 0.12, IRON, { faces: "NTB" });
    });
  }
  // 천장: 유리 쪽은 높고, 2층 객석 밑은 낮다
  const rim = 16.2, low = [[-30, rim], [30, rim], [30, 21.65], ...[...OUTER].reverse(), [-30, 21.65]];
  n.flat([...FRONT, [30, rim], [-30, rim]], TALL, WHITE, { down: true }); n.flat(low, LOW, WHITE, { down: true });
  for (const s of [-1, 1]) s > 0 ? n.wall([30, FRONT[8][1]], [30, 21.65], 0, TALL, LIME) : n.wall([-30, 21.65], [-30, FRONT[0][1]], 0, TALL, LIME);
  // 콘서트홀의 바깥벽: 나무 벽에 문이 넷
  const wall = [[30, 21.65], ...[...OUTER].reverse(), [-30, 21.65]];
  wall.slice(0, -1).forEach((a, i) => { const b = wall[i + 1], k = 5 - i, open = GATES.includes(k); n.wall(a, b, 0, LOW, WOOD, open ? [[...doorIn(a, b, 2.2), 0, 2.5]] : []); });
  // 위층 벽: 2층 객석으로 드는 문이 둘
  n.wall([30, rim], [-30, rim], LOW, TALL, LIME, [-1, 1].map((s) => [30 - s * 5.6 - 0.95, 30 - s * 5.6 + 0.95, UP, UP + 2.3]));
  for (let x = -25; x <= 25; x += 10) for (const y of [glassAt(x) + 2.4, 11]) n.lamp(x, y, TALL - 0.02, { wide: 0.6, deep: 0.6, power: 9, warm: 0.75 });
  for (const x of [-26, -13, 0, 13, 26]) n.lamp(x, 18, LOW - 0.02, { wide: 0.8, deep: 0.3, power: 2.6, warm: 0.8 });
  // 둥근 기둥
  for (const x of [-24.5, -16.6, -8.4, 8.4, 16.6, 24.5]) for (const y of [16.2]) { n.lathe(x, y + 0.5, [[0.62, 0], [0.62, 0.35], [0.45, 0.4], [0.45, LOW]], LIME, { n: 14 }); n.stop(box4(x - 0.45, y + 0.05, x + 0.45, y + 0.95), LOW); }
  gallery(n, hall);
  furnish(n);
  return hall;
}

// 2층 로비: 로비를 내려다보는 발코니와 양쪽에서 오르는 계단
function gallery(n, hall) {
  const y0 = 13, y1 = 16.2, E = 17.8, count = 32, deep = 0.303, room = n.room("2층 로비", box4(-E - 0.6, y0, E + 0.6, y1 + 0.05), { floor: UP, high: TALL - UP });
  n.link(hall, room, 60);
  n.flat(box4(-E, y0, E, y1 + 0.85), UP, MARBLE); n.deck(box4(-E - 0.05, y0, E + 0.05, y1 + 0.9), UP);
  n.in(hall);
  n.flat(box4(-E, y0, E, y1), LOW, WHITE, { down: true });
  n.sheet([-E, y0, LOW], [E, y0, LOW], [E, y0, UP + 0.12], [-E, y0, UP + 0.12], WOOD, { step: 2 }); // 앞띠
  for (const s of [-1, 1]) n.sheet(s > 0 ? [E, y0, LOW] : [-E, y1, LOW], s > 0 ? [E, y1, LOW] : [-E, y0, LOW], s > 0 ? [E, y1, UP] : [-E, y0, UP], s > 0 ? [E, y0, UP] : [-E, y1, UP], WOOD);
  n.clear([-E, y0 + 0.06], [E, y0 + 0.06], UP + 0.1, UP + 1.02, "#B6C6C4"); n.rod([-E, y0 + 0.06, UP + 1.05], [E, y0 + 0.06, UP + 1.05], 0.035, IRON, { n: 6 }); n.bar([-E, y0 + 0.06], [E, y0 + 0.06], UP, UP + 1.06);
  for (const x of [-12, 0, 12]) n.lamp(x, 14.8, TALL - 0.02, { wide: 0.5, deep: 0.5, power: 5, warm: 0.8 });
  for (const s of [-1, 1]) { // 계단: 바깥 끝에서 가운데로 오른다
    n.put(s * (E + count * deep), 14.5, 0, s * 90, () => {
      D.stairs(n, { wide: 2.6, count, up: UP / count, deep, skinOf: MARBLE });
      const L = count * deep, t = 0.42; n.sheet([1.3, 0.4, 0], [-1.3, 0.4, 0], [-1.3, L, UP - t], [1.3, L, UP - t], WHITE, { step: 2 });
      for (const e of [-1, 1]) { const x = e * 1.3, q = [[x, 0, 0], [x, 0.6, 0], [x, L, UP - t], [x, L, UP + 0.12], [x, 0, 0.14]]; n.sheet(...(e > 0 ? [q[1], q[2], q[3], q[4]] : [q[4], q[3], q[2], q[1]]), WOOD); }
    });
    for (const x of [s * (E + 0.02)]) n.bar([x, y1 - 0.4], [x, y1], UP, UP + 1.06);
  }
  // 2층 객석으로 드는 문의 안쪽
  for (const s of [-1, 1]) { const x = s * 5.6; for (const e of [-1, 1]) { const a = [x + e * 0.95, y1], b = [x + e * 0.95, 17]; e > 0 ? n.wall(a, b, UP, UP + 2.3, WOOD) : n.wall(b, a, UP, UP + 2.3, WOOD); } n.flat(box4(x - 0.95, y1, x + 0.95, 17), UP + 2.3, WOOD, { down: true }); n.put(x, y1 - 0.02, 0, 180, () => n.sign(0, 0, UP + 2.62, 1.9, 0.28, s < 0 ? "2층 객석 A · B" : "2층 객석 D · E", { ink: "#4A3423" })); }
}

function furnish(n) {
  n.put(0, 13 - 0.03, 0, 180, () => n.sign(0, 0, 4.98, 6.4, 0.5, "콘서트홀  CONCERT HALL", { ink: "#F6E7CF", weight: 700 }));
  GATES.forEach((k, i) => { const [x, y] = polar(78.2, (Math.atan2((OUTER[k][0] + OUTER[k + 1][0]) / 2, F - (OUTER[k][1] + OUTER[k + 1][1]) / 2)) / RAD); const [a, b] = [OUTER[k], OUTER[k + 1]], turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 180; void x; void y; n.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, turn, () => { n.sign(0, 0.02, 2.86, 2.6, 0.3, ["1층 A", "1층 B · C", "1층 C · D", "1층 E"][i], { ink: "#FBEFD9" }); for (const e of [-1, 1]) n.box(e * 1.1 - 0.07, 0, 0, e * 1.1 + 0.07, 0.05, 2.57, DEEP, { faces: "NEW" }); n.box(-1.17, 0, 2.5, 1.17, 0.05, 2.6, DEEP, { faces: "NEWTB" }); }); });
  n.put(-29.98, 12, 0, -90, () => { D.reception(n, { wide: 5, hex: "#8A5B3A" }); n.sign(0, 0.05, 2.7, 2.2, 0.36, "매표소 · 안내", { ink: "#4A3423" }); });
  n.put(29.98, 12, 0, 90, () => { n.sign(0, 0.03, 3.3, 5.4, 0.34, "IBK챔버홀 · 리사이틀홀 · 인춘아트홀", { ink: "#4A3423" }); for (const x of [-2.6, 0, 2.6]) D.picture(n, 1.5, 2.1, 0.75, (x + 4) / 9, "#2B2724"); });
  for (const x of [-20, -12, 14, 22]) n.put(x, 5.6, 0, 0, () => { n.soft(-1.1, -0.32, 0.18, 1.1, 0.32, 0.45, 0.05, skin("#6A4A33", "cloth"), { under: true, stop: true }); n.box(-0.9, -0.24, 0, 0.9, 0.24, 0.18, BLACK, { faces: "NSEW" }); });
}

// ── 콘서트홀 1층 ────────────────────────────────────────────

const PIT = -3.15, DAIS = -2.1; // 맨 앞줄의 바닥, 무대의 바닥(로비 바닥이 0)
const rowOf = (k) => (k <= 13 ? { r: 55.6 + (k - 1) * 0.92, h: PIT + (k - 1) * 0.1 } : { r: 67.9 + (k - 14) * 0.92, h: -0.2 * (23 - k) });
// 아래층의 벽과 위층의 벽(오른쪽, 뒤에서 무대로). 위층은 2층 바닥이 내민 만큼 넓다
const SIDE = [INNER[5], [24.9, 29.5], [22.6, 37], [21, 41], [17.6, 46]], SHELL = [[9, 17], [16.2, 19], [25.2, 26.9], [24.9, 29.5], [22.6, 37], [21, 41], [19.6, 48.5], [13.5, 63]];
const FLOORRING = [...mirror(SIDE), ...INNER.slice(1, 5), ...SIDE];
const seatRow = (n, path, h, more = {}) => D.row(n, path, h, { hex: "#66777D", back: "#8A4A2B", wide: 0.56, tall: 0.88, ...more });

function stalls(n) {
  const reach = (r) => { let d = 14; while (d < 30 && inRing(...polar(r, d + 0.25), FLOORRING)) d += 0.25; return d + 0.6; }; // 그 줄이 옆벽에 닿는 각도
  const lay = (r0, r1, h, wall, seats) => { // 한 줄의 바닥: 자리 밑은 마루, 통로는 자줏빛 양탄자
    const E = wall, cuts = [[-E, -18.6], [-18.6, -15.5], [-15.5, -12.4], [-12.4, -11.4], [-11.4, -8.1], [-8.1, -4.8], [-4.8, -3.8], [-3.8, 0], [0, 3.8], [3.8, 4.8], [4.8, 8.1], [8.1, 11.4], [11.4, 12.4], [12.4, 15.5], [15.5, 18.6], [18.6, E]];
    for (const [a, b] of cuts) { if (b - a < 0.05) continue; const s = !seats || Math.abs(b - a) < 1.01 || Math.abs(a + b) > 37 ? CARPET : FLOOR, p = polar(r0, a), q = polar(r0, b), u = polar(r1, a), v = polar(r1, b); n.sheet([...u, h], [...v, h], [...q, h], [...p, h], s); }
    n.deck([...curve(r1 + 0.05, -E, E, 14), ...curve(r0 - 0.05, -E, E, 14).reverse()], h); // 줄 사이로 발이 빠지지 않게 조금 겹친다
  };
  const rise = (r, low, high, E) => { const c = curve(r, -E, E, 12); for (let i = 0; i < 12; i++) n.sheet([...c[i + 1], low], [...c[i], low], [...c[i], high], [...c[i + 1], high], DEEP); }; // 단의 앞면. 무대에서 보인다
  let last = 53.9;
  for (let k = 1; k <= 22; k++) {
    const { r, h } = rowOf(k), end = r + 0.12, E = Math.min(reach(r), k < 14 ? 26 : 24); lay(last, end, h, E, true);
    const next = k < 22 ? rowOf(k + 1).h : 0; rise(end, h, next, E);
    const wide = k < 14 ? 18.6 : 18.9 - (k - 14) * 0.38; // 뒤로 갈수록 양끝이 준다
    for (const [a, b, m] of [[-wide, -12.4, 2], [-11.4, -4.8, 2], [-3.8, 3.8, 2], [4.8, 11.4, 2], [12.4, wide, 2]]) { seatRow(n, curve(r, a, b, m), h); for (const d of [a, b]) { const [p, q] = [polar(r + 0.04, d), polar(r - 0.5, d)]; n.sheet([...q, h], [...p, h], [...p, h + 0.8], [...q, h + 0.6], WOOD); n.sheet([...p, h], [...q, h], [...q, h + 0.6], [...p, h + 0.8], WOOD); } }
    last = end;
  }
  // 맨 뒤의 통로와 문턱
  n.flat([...curve(last, -17.4, 17.4, 14).reverse(), ...INNER], 0, CARPET); n.deck([...curve(last - 0.05, -18, 18, 14).reverse(), ...OUTER.map(([x, y]) => [x, y - 0.1])], 0);
  GATES.forEach((k) => { // 두 벽 사이의 문길
    const [a, b, c, d] = [INNER[k], INNER[k + 1], OUTER[k], OUTER[k + 1]], w = 1.1, mid = (p, q, s) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(p[0] + q[0]) / 2 + ((q[0] - p[0]) / l) * s, (p[1] + q[1]) / 2 + ((q[1] - p[1]) / l) * s]; }, L = [mid(a, b, -w), mid(c, d, -w)], R = [mid(a, b, w), mid(c, d, w)];
    n.wall(L[0], L[1], 0, 2.5, DEEP); n.wall(R[1], R[0], 0, 2.5, DEEP); n.sheet([...L[1], 0], [...R[1], 0], [...R[0], 0], [...L[0], 0], CARPET); n.sheet([...L[0], 2.5], [...R[0], 2.5], [...R[1], 2.5], [...L[1], 2.5], WOOD);
  });
  GATES.forEach((k) => { const [a, b] = [INNER[k], INNER[k + 1]]; n.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => n.sign(0, 0.03, 2.72, 0.5, 0.2, "비상구", { ink: "#F2FFF6", paper: "#1C7A45", glow: 1 })); });
  // 1층 벽: 뒷벽(문 넷)과 옆벽
  for (let i = 0; i < 5; i++) n.bar(INNER[i], INNER[i + 1], PIT - 0.5, 0);
  for (let i = 0; i < 5; i++) n.wall(INNER[i], INNER[i + 1], 0, 3.9, WOOD, GATES.includes(i) ? [[...doorIn(INNER[i], INNER[i + 1], 2.2), 0, 2.5]] : []);
  for (const line of [SIDE, mirror(SIDE)]) for (let i = 0; i + 1 < line.length; i++) { // 무대 쪽 끝은 비스듬히 낮아진다
    const [a, b] = [line[i], line[i + 1]], p = Math.abs(a[0]) < 18 ? 2.5 : 3.9, q = Math.abs(b[0]) < 18 ? 2.5 : 3.9;
    laid(n, a, b, PIT, p, WOOD, q);
  }
}

// ── 무대와 합창석 ───────────────────────────────────────────

const WING = [[17.6, 46], [12, 50.5], [8.6, 58]]; // 무대 옆벽(오른쪽, 앞에서 뒤로)
function zigzag(n, a, b, h, wide, tall, out = 0.16) { // 나무벽에 접힌 밝은 세모 무늬. a→b의 왼쪽이 앞
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = [-u[1], u[0]], k = Math.max(1, Math.round(l / wide)), at = (t, o, z) => [a[0] + u[0] * t + m[0] * o, a[1] + u[1] * t + m[1] * o, z];
  for (let i = 0; i < k; i++) { const s = (l * i) / k, e = (l * (i + 1)) / k, c = (s + e) / 2; tri(n, at(s, 0.01, h + tall), at(e, 0.01, h + tall), at(c, out, h), PALE); tri(n, at(s, 0.01, h + tall), at(c, out, h), at(c, 0.01, h - 0.06), DEEP); tri(n, at(c, 0.01, h - 0.06), at(c, out, h), at(e, 0.01, h + tall), DEEP); }
}
function stage(n) {
  const edge = curve(54, -19, 19, 16), ring = [...edge, ...WING.slice(1), ...mirror(WING.slice(1))];
  n.flat(ring, DAIS, STAGE); n.deck([...curve(54.05, -19, 19, 16), ...WING.slice(1), ...mirror(WING.slice(1))], DAIS);
  for (let i = 0; i < 16; i++) n.sheet([...edge[i], PIT], [...edge[i + 1], PIT], [...edge[i + 1], DAIS], [...edge[i], DAIS], DEEP); // 무대 앞턱은 객석에서 보인다
  for (const [a, b, k] of [[-19.4, -17.1, 2], [-14.9, 14.9, 12], [17.1, 19.4, 2]]) n.stop(curve(54, a, b, k).concat(curve(53.7, a, b, k).reverse()), DAIS - 0.3, PIT);
  for (const s of [-1, 1]) for (const [k, r] of [[0, 54.75], [1, 54.4]]) { const h = PIT + 0.35 * (k + 1), a = polar(r, s * 15), b = polar(r, s * 17), c = polar(53.95, s * 15), d = polar(53.95, s * 17), [p, q, u, v] = s > 0 ? [a, b, c, d] : [b, a, d, c]; n.sheet([...p, h], [...q, h], [...v, h], [...u, h], STAGE); n.sheet([...p, h - 0.35], [...q, h - 0.35], [...q, h], [...p, h], DEEP); n.deck([p, q, v, u], h); } // 무대로 오르는 단
  // 무대를 두른 벽. 옆으로 나올수록 높아져 박스석까지 비스듬히 오른다
  const top = [2.5, 1.2, 0.95];
  for (const s of [1, -1]) for (let i = 0; i + 1 < WING.length; i++) {
    const [a, b, p, q] = s > 0 ? [WING[i], WING[i + 1], top[i], top[i + 1]] : [mirror([WING[i + 1]])[0], mirror([WING[i]])[0], top[i + 1], top[i]];
    laid(n, a, b, DAIS, p, WOOD, q); n.rod([...a, p + 0.03], [...b, q + 0.03], 0.05, DEEP, { n: 5, cap: false });
    zigzag(n, a, b, i ? -0.2 : -0.6, 1.25, 0.42);
  }
  n.wall([8.6, 58], [-8.6, 58], DAIS, 0.95, WOOD); n.rod([8.6, 58, 0.98], [-8.6, 58, 0.98], 0.05, DEEP, { n: 5, cap: false }); zigzag(n, [8.6, 58], [-8.6, 58], -0.2, 1.23, 0.42);
}
function chorus(n) { // 무대 뒤와 옆을 둘러싼 합창석 넉 줄
  const base = 0.1, floor = [[8.6, 58], [12, 50.5], [17.6, 46], [19.6, 48.5], [13.5, 63]];
  n.flat([[-8.6, 58], [8.6, 58], [13.5, 63], [-13.5, 63]], base, CARPET); for (const l of [floor, mirror(floor)]) n.flat(l, base, CARPET);
  const u = [0.413, -0.911], m = [0.911, 0.413], side = (t, o) => [8.6 + u[0] * t + m[0] * o, 58 + u[1] * t + m[1] * o];
  for (let k = 0; k < 4; k++) {
    const h = base + 0.28 * k, y = 58.95 + k * 0.95, W = 8.4 + k * 0.75;
    if (k) { n.box(-W, y - 0.55, base, W, y + 0.45, h, FLOOR, { faces: "ST" }); }
    seatRow(n, [[W, y + 0.12], [0, y + 0.12], [-W, y + 0.12]], h, { stop: false });
    for (const s of [1, -1]) {
      const o = 0.95 + k * 0.95, t0 = k > 2 ? 1.2 : 0.6, t1 = k > 2 ? 6.5 : 8.6 + k * 0.5, q = [side(t0, o - 0.55), side(t1, o - 0.55), side(t1, o + 0.45), side(t0, o + 0.45)], z = (l) => (s > 0 ? l : l.map(([x, yy]) => [-x, yy]).reverse());
      if (k) { const [a, b, c, d] = z(q); n.sheet([...a, h], [...b, h], [...c, h], [...d, h], FLOOR); const [e, f] = s > 0 ? [q[1], q[0]] : [mirror([q[0]])[0], mirror([q[1]])[0]]; n.sheet([...f, base], [...e, base], [...e, h], [...f, h], DEEP); }
      seatRow(n, s > 0 ? [side(t1, o + 0.12), side(t0, o + 0.12)] : [mirror([side(t0, o + 0.12)])[0], mirror([side(t1, o + 0.12)])[0]], h, { stop: false });
    }
  }
}

// ── 2층, 3층, 박스석 ────────────────────────────────────────

const C40 = Math.cos(40 * RAD), S40 = Math.sin(40 * RAD), TAN = Math.tan(20 * RAD);
// 발코니 한 층: 가운데는 곧고 양끝이 40도로 무대를 감싼다. yf는 앞줄의 자리, L은 꺾인 쪽의 길이, h는 맨 앞줄의 바닥
function balcony(n, { yf, xc = 10.2, L = 11.7, rows, h, up, tail }) {
  const on = (t, d, s = 1) => [s * (xc + C40 * t + S40 * d), yf + S40 * t - C40 * d], line = (d) => [on(L, d, -1), on(-TAN * d, d, -1), on(-TAN * d, d), on(L, d)], far = (x, y) => Math.max(yf - y, (Math.abs(x) - xc) * S40 - (y - yf) * C40), under = (x, y) => h - 0.55 + 0.1 * far(x, y);
  const strip = (d0, d1, z) => {
    const q = (p, a, b, r, s) => n.sheet([...p, z], [...a, z], [...b, z], [...r, z], s), m0 = xc + TAN * d0, m1 = xc + TAN * d1, cut = (m) => [-m, -m + 0.55, -3.9, -2.9, 2.9, 3.9, m - 0.55, m], c0 = cut(m0), c1 = cut(m1);
    for (let i = 0; i < 7; i++) q([c1[i], yf - d1], [c1[i + 1], yf - d1], [c0[i + 1], yf - d0], [c0[i], yf - d0], i % 2 ? FLOOR : CARPET);
    const ts = (d) => [-TAN * d, -TAN * d + 0.55, L]; for (let i = 0; i < 2; i++) { const [a, b, u, v] = [on(ts(d1)[i], d1), on(ts(d1)[i + 1], d1), on(ts(d0)[i + 1], d0), on(ts(d0)[i], d0)], f = ([x, y]) => [-x, y]; q(a, b, u, v, i ? FLOOR : CARPET); q(f(b), f(a), f(v), f(u), i ? FLOOR : CARPET); }
    n.deck([...line(d1 + 0.04), ...line(d0 - 0.04).reverse()], z);
  };
  let last = -0.5;
  for (let k = 0; k < rows; k++) {
    const d = 0.55 + k * 0.95, z = h + k * up, m = xc + TAN * d, end = d + 0.14, g = line(end), top = k < rows - 1 ? z + up : tail; strip(last, end, z);
    for (let i = 0; i < 3; i++) n.sheet([...g[i + 1], z], [...g[i], z], [...g[i], top], [...g[i + 1], top], DEEP);
    for (const [a, b] of [[-m + 0.6, -3.95], [-2.85, 2.85], [3.95, m - 0.6]]) seatRow(n, [[a, yf - d], [b, yf - d]], z);
    const t = -TAN * d + 0.6; seatRow(n, [on(t, d), on((t + L) / 2, d), on(L - 0.25, d)], z); seatRow(n, [on(L - 0.25, d, -1), on((t + L) / 2, d, -1), on(t, d, -1)], z);
    last = end;
  }
  const wall = SHELL.slice(0, 3), ring = [...mirror(wall), ...wall], aisle = [...ring, ...line(last).reverse()];
  n.flat(aisle, tail, CARPET); n.deck(aisle, tail);
  const lip = line(-0.5), foot = line(0.1);
  n.flat([...(h < 6 ? [[-25.2, 26.9], ...INNER, [25.2, 26.9]] : ring), ...foot.slice().reverse()], under, WOOD, { down: true }); // 2층 밑은 1층 뒷벽까지만. 그 뒤는 로비다
  if (h < 6) for (const s of [1, -1]) { const t = [[s * 23.6, 27.5], [s * 25.2, 26.9], [s * 24.9, 29.5]]; tri(n, ...(s > 0 ? t : t.reverse()).map((p) => [...p, 3.9]), WOOD); }
  for (let i = 0; i < 3; i++) { // 앞 난간: 곧은 띠 아래로 비스듬히 들어간다
    const [a, b, c, d] = [lip[i], lip[i + 1], foot[i], foot[i + 1]], z = h - 0.15;
    n.sheet([...b, z], [...a, z], [...a, h + 0.72], [...b, h + 0.72], WOOD, { step: 2.4 }); n.sheet([...d, under(...d)], [...c, under(...c)], [...a, z], [...b, z], DEEP, { step: 2.4 });
    const e = line(-0.38); n.sheet([...e[i], h], [...e[i + 1], h], [...e[i + 1], h + 0.72], [...e[i], h + 0.72], WOOD); n.sheet([...e[i], h + 0.72], [...e[i + 1], h + 0.72], [...b, h + 0.72], [...a, h + 0.72], DEEP);
    n.bar(a, b, h - 0.5, h + 0.9); n.rod([...a, h + 0.86], [...b, h + 0.86], 0.03, IRON, { n: 5, cap: false });
  }
  for (const s of [1, -1]) { const D0 = rows * 0.95 + 2.6, a = on(L, D0, s), b = on(L, -0.5, s), z = tail + 0.75, [p, q] = s > 0 ? [a, b] : [b, a]; n.sheet([...p, h - 0.5], [...q, h - 0.5], [...q, s > 0 ? h + 0.72 : z], [...p, s > 0 ? z : h + 0.72], WOOD, { step: 2.4 }); n.sheet([...q, h - 0.5], [...p, h - 0.5], [...p, s > 0 ? z : h + 0.72], [...q, s > 0 ? h + 0.72 : z], WOOD, { step: 2.4 }); n.bar(p, q, h - 0.5, z); }
  for (const x of [-15, -9, -3, 3, 9, 15]) for (const d of [1.4, 4.6]) { const [a, b] = Math.abs(x) > 10 ? on(3, d, Math.sign(x)) : [x, yf - d], z = under(a, b) - 0.01; n.sheet([a - 0.09, b + 0.09, z], [a + 0.09, b + 0.09, z], [a + 0.09, b - 0.09, z], [a - 0.09, b - 0.09, z], BULB); } // 밑면의 작은 등
  return { on, under };
}

// 옆벽에서 비스듬히 튀어나온 박스석: 한쪽에 셋씩 두 층
function boxes(n) {
  const p = [-0.77, 0.64], q = [-0.64, -0.77];
  for (const s of [1, -1]) for (const [k, O] of [[0, [23.7, 33.6]], [1, [22.7, 36.9]], [2, [21.3, 40.3]]]) for (const h of [3.7, 8.4]) {
    const at = (a, b) => [s * (O[0] + p[0] * a + q[0] * b), O[1] + p[1] * a + q[1] * b], z = h + 0.72, deep = 3.1, wide = 1.75, ring = [at(-0.6, 0), at(deep, 0), at(deep, wide), at(-0.6, wide)], go = s > 0 ? ring : [...ring].reverse(); void k;
    n.flat(go, h, CARPET); n.flat(go, h - 0.5, WOOD, { down: true });
    go.forEach((a, i) => { const b = go[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [-(b[1] - a[1]) / l * 0.08, ((b[0] - a[0]) / l) * 0.08], c = [a[0] + m[0], a[1] + m[1]], d = [b[0] + m[0], b[1] + m[1]]; n.sheet([...a, h - 0.5], [...b, h - 0.5], [...b, z], [...a, z], WOOD); n.sheet([...d, h], [...c, h], [...c, z], [...d, z], DEEP); n.sheet([...a, z], [...b, z], [...d, z], [...c, z], DEEP); });
    for (const t of [0.7, 1.6, 2.5]) seatRow(n, s > 0 ? [at(t - 0.5, 1.6), at(t - 0.5, 0.15)] : [at(t - 0.5, 0.15), at(t - 0.5, 1.6)], h, { stop: false });
    const [x, y] = at(1.4, 0.9); n.sheet([x - 0.1, y + 0.1, h - 0.51], [x + 0.1, y + 0.1, h - 0.51], [x + 0.1, y - 0.1, h - 0.51], [x - 0.1, y - 0.1, h - 0.51], BULB);
  }
}

// ── 위층의 벽, 천장, 등 ─────────────────────────────────────

const TOP = 17.6; // 벽은 천장판보다 높이 솟아 그 너머로 빛이 샌다
function shell(n) {
  n.wall([-9, 17], [9, 17], 3.9, TOP, WOOD, [-5.6, 5.6].map((x) => [x + 8.05, x + 9.95, UP, UP + 2.3]));
  for (const line of [SHELL, mirror(SHELL)]) for (let i = 0; i + 1 < line.length; i++) { const deep = Math.min(line[i][1], line[i + 1][1]) > 40 && Math.abs(line[i][0]) + Math.abs(line[i + 1][0]) < 41; laid(n, line[i], line[i + 1], deep ? 0.1 : 3.9, TOP, WOOD); }
  n.wall([13.5, 63], [-13.5, 63], 0.1, TOP, WOOD);
  for (const s of [1, -1]) { const a = [s * 17.6, 46, 2.5], b = [s * 21, 41, 3.9], c = [s * 19.6, 48.5, 2.5]; s > 0 ? tri(n, a, b, c, DEEP) : tri(n, b, a, c, DEEP); const [p, q] = s > 0 ? [a, c] : [c, a]; n.sheet([...q.slice(0, 2), 0.1], [...p.slice(0, 2), 0.1], p, q, WOOD); } // 합창석 앞 끝의 턱
  zigzag(n, [6.2, 63], [-6.2, 63], 7.6, 1.55, 0.62, 0.3); zigzag(n, [5.2, 63], [-5.2, 63], 5.9, 1.3, 0.2, 0.12); // 합창석 뒤 벽의 세모 무늬
  // 옆벽의 접힌 나무 덩어리: 무대 쪽으로 갈수록 튀어나온다
  const fold = (A, B, out, lo, hi) => {
    const l = Math.hypot(B[0] - A[0], B[1] - A[1]), m = [-(B[1] - A[1]) / l * out, ((B[0] - A[0]) / l) * out], front = [B[0] + m[0], B[1] + m[1]], root = [A[0] + (m[0] / out) * 0.12, A[1] + (m[1] / out) * 0.12], drop = 0.95;
    return [[[...front, lo - drop], [...root, lo], [...root, hi], [...front, hi], WOOD], [[...B, lo - drop], [...front, lo - drop], [...front, hi], [...B, hi], DEEP], [[...root, lo], [...front, lo - drop], [...B, lo - drop], [...A, lo], DEEP], [[...A, hi], [...B, hi], [...front, hi], [...root, hi], PALE]];
  };
  const along = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], cols = [[SHELL[5], SHELL[6], 0.02, 0.5, 1.5], [SHELL[5], SHELL[6], 0.52, 1, 1.7], [SHELL[6], SHELL[7], 0.0, 0.24, 1.7], [SHELL[6], SHELL[7], 0.26, 0.5, 1.45], [SHELL[6], SHELL[7], 0.52, 0.75, 1.2]];
  cols.forEach(([a, b, t0, t1, out], i) => [[5.0 - i * 0.12, 7.9, out], [8.6, 11.0, out * 0.72], [11.7, 14.4 - i * 0.4, out * 0.5]].forEach(([lo, hi, o]) => {
    for (const [...quad] of fold(along(a, b, t0), along(a, b, t1), o, lo, hi)) { const s = quad.pop(), flip = quad.map(([x, y, h]) => [-x, y, h]); n.sheet(quad[1], quad[2], quad[3], quad[0], s); n.sheet(flip[0], flip[3], flip[2], flip[1], s); }
  }));
}

const EDGE = [[80.2, 27], [74, 26.6], [70, 25], [62, 22.6], [56, 20.8], [50, 19], [44, 17.2], [36, 13.6], [33, 12]]; // 천장판이 옆벽에서 조금 떨어지는 자리: 반지름마다의 반폭
const halfAt = (r) => { for (let i = 0; i + 1 < EDGE.length; i++) { const [a, p] = EDGE[i], [b, q] = EDGE[i + 1]; if (r <= a && r >= b) return p + ((q - p) * (a - r)) / (a - b); } return r > 80 ? 27 : 12; };
const arch = (r, x, h) => [x, F - Math.sqrt(r * r - x * x), h];
const CLOUDS = [[60.2, 69.4, 15.7, 16.5], [51.6, 59.3, 14.3, 15.0], [43.6, 50.7, 13.0, 13.7], [35.2, 42.8, 11.9, 12.5]]; // 휘어진 나무 반사판 넷: 안쪽과 바깥쪽 반지름, 그 높이
function ceiling(n) {
  const rows = (r0, r1, k) => Array.from({ length: k + 1 }, (_, i) => r0 + ((r1 - r0) * i) / k), cols = Array.from({ length: 13 }, (_, i) => i / 6 - 1);
  web(n, rows(69.2, 80.6, 5).map((r) => cols.map((u) => arch(r, u * 27, 16.9 - ((r - 69.2) / 11.4) * 2.2))), DEEP); // 3층 위의 어두운 천장
  web(n, rows(33, 69.4, 7).map((r) => cols.map((u) => arch(r, u * (halfAt(r) + 2.4), 13.4 + ((r - 33) / 36.4) * 4))), GLOW); // 판 너머에서 새는 빛
  for (const [r0, r1, h0, h1] of CLOUDS) {
    const at = (r, u, up = 0) => { const v = (r - r0) / (r1 - r0), w = halfAt(r) - 1.6; return arch(r, u * w, h0 + (h1 - h0) * v - Math.sin(v * Math.PI) * 0.3 + u * u * 0.45 + up); };
    web(n, rows(r0, r1, 5).map((r) => cols.map((u) => at(r, u))), CLOUD);
    web(n, [0.28, 0].map((up) => cols.map((u) => at(r1, u, up))), PALE); web(n, [0, 0.28].map((up) => cols.map((u) => at(r0, u, up))), DEEP); // 판의 두께
    for (const u of [-0.94, -0.72, -0.44, -0.15, 0.15, 0.44, 0.72, 0.94]) for (const v of [0.3, 0.72]) { const [x, y, h] = at(r0 + (r1 - r0) * v, u); n.sheet([x - 0.13, y + 0.13, h - 0.03], [x + 0.13, y + 0.13, h - 0.03], [x + 0.13, y - 0.13, h - 0.03], [x - 0.13, y - 0.13, h - 0.03], BULB); }
  }
  for (const [r, h, w] of [[50, 11.6, 2.7], [43.4, 10.8, 2.5]]) for (let i = -2.5; i <= 2.5; i++) { const [x, y] = arch(r, i * w, 0); n.lathe(x, y, [[0.12, h - 0.02], [0.5, h + 0.05], [0.8, h + 0.26]], CLOUD, { n: 12 }); n.sheet([x - 0.14, y + 0.14, h - 0.03], [x + 0.14, y + 0.14, h - 0.03], [x + 0.14, y - 0.14, h - 0.03], [x - 0.14, y - 0.14, h - 0.03], BULB); n.rod([x, y, h + 0.2], [x, y, h + 1.9], 0.012, BLACK, { n: 4, cap: false }); } // 무대 위의 접시 반사판
  for (const [y, h, w] of [[46.4, 10.4, 9], [50.2, 9.9, 7.6]]) { // 조명 틀
    for (const [dy, dh] of [[0, 0], [0.4, 0], [0.2, 0.35]]) n.rod([-w, y + dy, h + dh], [w, y + dy, h + dh], 0.035, BLACK, { n: 4 });
    for (let x = -w + 0.5; x <= w - 0.4; x += 1.15) { n.box(x - 0.13, y - 0.05, h - 0.42, x + 0.13, y + 0.3, h - 0.06, BLACK, { faces: "NSEW" }); n.sheet([x - 0.1, y + 0.24, h - 0.4], [x + 0.1, y + 0.24, h - 0.4], [x + 0.1, y + 0.01, h - 0.4], [x - 0.1, y + 0.01, h - 0.4], BULB); }
    for (const x of [-w + 1, w - 1]) n.rod([x, y + 0.2, h + 0.35], [x, y + 0.2, h + 3], 0.012, BLACK, { n: 4, cap: false });
  }
  // 실제로 비추는 등
  for (const [r, h, xs, p] of [[66, 15.9, [-15, -5, 5, 15], 38], [56.5, 14.3, [-13, -4.5, 4.5, 13], 38], [47.5, 12.9, [-10, 0, 10], 44], [40, 11.7, [-6, 6], 30]]) for (const x of xs) { const [a, b] = arch(r, x, 0); n.lamp(a, b, h - 0.35, { wide: 0.5, deep: 0.5, power: p, warm: 0.8, show: false }); }
  for (const [x, y, p] of [[0, 33, 26], [-12, 36, 18], [12, 36, 18], [0, 48, 16], [0, 22, 9]]) n.lamp(x, y, 8.6, { wide: 0.5, deep: 0.5, power: p, warm: 0.85, up: true, show: false }); // 천장판을 올려 비춘다
  for (const x of [-16, 0, 16]) n.lamp(x, x ? 24.5 : 19.6, 14.4, { wide: 0.5, deep: 0.5, power: 9, warm: 0.8, show: false });
  for (const x of [-18, -6, 6, 18]) { n.lamp(x, Math.abs(x) > 10 ? 26 : 22.6, 3.2, { wide: 0.3, deep: 0.3, power: 2.6, warm: 0.85, show: false }); n.lamp(x, Math.abs(x) > 10 ? 25.5 : 20.5, 7.9, { wide: 0.3, deep: 0.3, power: 2.6, warm: 0.85, show: false }); }
}

function orchestra(n) { // 빈 무대: 단원의 의자와 보면대, 붉은 지휘대
  const chair = () => { n.box(-0.21, -0.2, 0.43, 0.21, 0.2, 0.47, BLACK, { faces: "NSEWTB" }); n.box(-0.2, -0.24, 0.55, 0.2, -0.21, 0.86, BLACK, { faces: "NST" }); for (const x of [-0.19, 0.19]) n.box(x - 0.012, -0.22, 0, x + 0.012, 0.18, 0.43, BLACK, { faces: "EW" }); };
  const stand = () => { n.rod([0, 0, 0], [0, 0, 1.0], 0.014, BLACK, { n: 4, cap: false }); n.sheet([0.25, 0.02, 0.98], [-0.25, 0.02, 0.98], [-0.25, 0.14, 1.32], [0.25, 0.14, 1.32], BLACK); n.sheet([-0.25, 0.015, 0.98], [0.25, 0.015, 0.98], [0.25, 0.135, 1.32], [-0.25, 0.135, 1.32], BLACK); };
  const base = (y) => (y > 55.2 ? DAIS + 0.4 : y > 53 ? DAIS + 0.2 : DAIS);
  for (const [y, h] of [[53, 0.2], [55.2, 0.4]]) { n.box(-7.2, y, DAIS, 7.2, 57.4, DAIS + h, STAGE, { faces: "SEWT" }); n.deck(box4(-7.2, y, 7.2, 57.4), DAIS + h); }
  for (const [r, k, span] of [[3.4, 7, 76], [5, 9, 74], [6.8, 11, 66], [8.8, 11, 44], [10.9, 9, 32]]) for (let i = 0; i < k; i++) {
    const a = ((i / (k - 1)) * 2 - 1) * span * RAD, x = Math.sin(a) * r, y = 45.2 + Math.cos(a) * r, z = base(y); if (Math.abs(x) > 14.5 - (y - 46) * 0.62) continue;
    n.put(x, y, z, 180 - (a * 180) / Math.PI, () => { chair(); if (i % 2) n.put(0.2, 0.62, 0, 180, stand); });
  }
  n.box(-0.6, 44.6, DAIS, 0.6, 45.7, DAIS + 0.24, skin("#A33A2C", "rug"), { faces: "NSEWT", stop: true }); for (const x of [-0.55, 0.55]) n.rod([x, 44.65, DAIS + 0.24], [x, 44.65, DAIS + 1.15], 0.018, IRON, { n: 5 }); n.rod([-0.55, 44.65, DAIS + 1.15], [0.55, 44.65, DAIS + 1.15], 0.018, IRON, { n: 5 });
}

function concertHall(n) {
  const out = [[25.3, 26.6], [25.1, 29.7], ...SHELL.slice(4)], around = [...mirror(out), ...back(78.35), ...out], hall = n.room("콘서트홀", around, { floor: PIT, high: 18, dark: true });
  n.step = 2.4; stalls(n); stage(n); chorus(n); shell(n); boxes(n);
  balcony(n, { yf: 24.6, rows: 6, h: 8.4, up: 0.4, tail: 10.8 });
  ceiling(n); orchestra(n);
  const upper = n.room("콘서트홀 2층", [...mirror(SHELL.slice(0, 3)), ...SHELL.slice(0, 3), [19.2, 34.2], [9.9, 26.5], [-9.9, 26.5], [-19.2, 34.2]], { floor: 3.6, high: 11, dark: true });
  n.link(hall, upper, 200); balcony(n, { yf: 26, rows: 7, h: 3.6, up: 0.25, tail: UP });
  return hall;
}

export function build(n) {
  n.put(X0, 0, 0, 0, () => { lobby(n); concertHall(n); });
  n.in(0); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 2.5, tall: SITE.tall, face: [SITE.wide, SITE.tall] });
  return n;
}
