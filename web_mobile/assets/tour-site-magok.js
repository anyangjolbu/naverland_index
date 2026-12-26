// 마곡과 공항동: 코오롱 원앤온리타워, LG사이언스파크, 넥센과 롯데의 연구소, S-OIL, 이대서울병원, NC백화점, 대한항공, 항공박물관, 한국공항공사, 겸재정선미술관.
import { circle, rect } from "./tour-mason.js?v=20261226inside17";
import { awning, facade, helipad, inset, mass, plant, rounded, sheet, STEEL, WHITE } from "./tour-site-kit.js?v=20261226inside17";
import { house, put } from "./tour-site-hanok.js?v=20261226inside17";
import { MADE, paint } from "./tour-world.js?v=20261226inside17";

const near = (m) => m.lod < 2, TRACK = paint("#A5664A", MADE.stone);
const level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; };
// 꺾은선 [[t, 값], ...]에서 t의 값
const graph = (line, t) => { const i = Math.max(1, Math.min(line.length - 1, line.findIndex(([x]) => x >= t) < 0 ? line.length - 1 : line.findIndex(([x]) => x >= t))), [p, q] = [line[i - 1], line[i]]; return p[1] + ((q[1] - p[1]) * (t - p[0])) / (q[0] - p[0]); };
const steps = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

// ── 코오롱 원앤온리타워: a는 남쪽, 앞(-b)은 마곡동로. 서쪽 벽은 섬유로 짠 흰 비늘이 덮고, 허리가 잘록하게 휘었다
// 서쪽 벽이 나온 자리: 꼭대기와 배는 나오고 허리는 들어간다. 허리는 남쪽으로 갈수록 얕고, 남쪽 덩이는 따로 휜다
const kolonWest = (a, h) => graph([[4, -31], [11, -35.5], [27.5, a < 42 ? -30.3 + ((a + 23.8) * 5.3) / 61 : -21.5 - ((a - 47.7) * 2.5) / 27], [35, a < 42 ? -32.6 : -30], [46.4, -38.6]], h);
// 비늘 하나는 뾰족한 끝이 아래로 내려온 조개껍데기. 줄마다 반 칸씩 어긋난다. keep(a, h)인 자리에만 붙인다
const SCALE = [[-0.5, 1, 0.25], [0, 0.76, 0.95], [0.5, 1, 0.25], [-0.37, 0.7, 0.5], [0, 0.46, 1.4], [0.37, 0.7, 0.5], [-0.2, 0.3, 0.6], [0.2, 0.3, 0.6], [0, -0.08, 0.42], [-0.27, 0.83, 0.75], [0.27, 0.83, 0.75]], FACES = [[0, 3, 9], [9, 3, 4], [9, 4, 1], [1, 4, 10], [10, 4, 5], [10, 5, 2], [3, 6, 4], [4, 7, 5], [6, 8, 4], [4, 8, 7]];
function scales(m, from, to, low, high, wide, tall, skin, keep) {
  const pile = m.pileOf(skin), look = m.lookOf(skin), shape = m.lod ? [SCALE[0], SCALE[2], SCALE[8]] : SCALE, faces = m.lod ? [[0, 2, 1]] : FACES;
  for (let r = 0; high - (r + 0.5) * tall > low; r++) for (let a = from + (r % 2 ? wide : wide / 2); a < to; a += wide) {
    const h = high - (r + 1) * tall;
    if (!keep(a, h + tall / 2)) continue;
    const pts = shape.map(([x, y, d]) => { const at = [a + x * wide, h + y * tall], b = kolonWest(...at), z = (kolonWest(at[0], at[1] + 0.4) - kolonWest(at[0], at[1] - 0.4)) / 0.8, l = Math.hypot(1, z); return [at[0], b - d / l, at[1] + (d * z) / l]; });
    const n = pts.map(() => [0, 0, 0]);
    for (const f of faces) { const [p, q, s] = f.map((i) => pts[i]), u = q.map((v, i) => v - p[i]), w = s.map((v, i) => v - p[i]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const i of f) c.forEach((v, k) => { n[i][k] += v; }); }
    const ids = pts.map((p, i) => { const l = Math.hypot(...n[i]) || 1; return m.point(pile, p, n[i].map((v) => v / l), p[0], p[2], 0, 0, look); });
    for (const [p, q, s] of faces) pile.face(ids[p], ids[q], ids[s]);
  }
}
// 비늘 뒤의 휜 유리벽: left와 right는 높이마다의 양끝, 맨 아랫줄은 껍데기 지붕을 따라 내려간다
const kolonSkin = (m, left, right, hs, skin, n) => sheet(m, hs.map((h) => steps(left(h), right(h), n).map((a) => { const k = h > 11.5 && h < 13.5 ? graph([[-24, 18.2], [38, 11.6]], a) : h; return [a, kolonWest(a, k), k]; })), skin);
export function kolon(m) {
  put(m, -14050.5, 6471.6, -91.78);
  level(m, 20, -45);
  const TIN = paint("#4C5257", MADE.metal), PALE = paint("#D9D8D2", MADE.metal), CAST = paint("#C2C0B8", MADE.stone), far = m.lod > 1;
  // 동쪽의 연구동과 남쪽의 사무동
  const lab = rect(-21, -9, 33, 47), work = rect(49, -10, 74, 47);
  m.ring(lab, -5, 3.6, "mgKolBase", { blank: true });
  mass(m, lab, 3.6, 48.6, "mgKolLab", { m: 14 });
  m.ring(work, -5, 5, "mgKolBase", { blank: true });
  mass(m, work, 5, 48.6, "mgKolLab", { m: 13, side: (i) => (i === 1 ? { skin: "mgKolGlass" } : null) });
  // 두 동 사이의 마당: 안쪽은 높은 유리벽
  m.wall([49, -8], [33, -8], 0, 47, "mgKolAtrium", { v: 0.4 });
  if (near(m)) for (const b of [8, 47]) for (const h of [44.8, 47.6]) m.rod([33, b, h], [49, b, h], 0.35, WHITE, { sides: 4 });
  // 남쪽 벽 위로 나온 차양: 서쪽 비늘과 이어지는 흰 판 세 겹
  for (let i = 0; i < 3; i++) {
    const p = [76.1 + i * 0.35, -32.6 - i * 2.5], q = [76.1 + i * 0.35, 47.2], h = 35.6 + i * 4.3, top = h + 3.5 + (i === 2 ? 0.9 : 0), low = i === 2 ? 46.4 : top;
    m.wall(p, q, h, low, "mgKolBand", { highB: top }); m.wall([74.05, p[1]], [74.05, 47.1], h - 0.8, h + 0.1, TIN);
    if (near(m)) { m.plate([[74, p[1], h], [74, 47.2, h], [q[0], 47.2, h], [p[0], p[1], h]], TIN, { dim: 0.3 }); m.plate([[p[0], p[1], low], [q[0], 47.2, top], [74, 47.2, top], [74, p[1], low]], PALE); m.plate([[74, 47.2, h], [74, 47.2, top], [q[0], 47.2, top], [q[0], 47.2, h]], PALE); }
  }
  // 지붕: 서쪽 끝으로 살짝 내려간다
  const slope = (a0, a1) => m.plate([[a0, -38.4, 46.4], [a1, -38.4, 46.4], [a1, -5, 48.65], [a0, -5, 48.65]], "mgKolRoof");
  slope(-10, 74); m.plate([[-23.8, -38.4, 46.4], [-10, -38.4, 46.4], [-10, -31, 46.9], [-23.8, -31, 46.9]], "mgKolRoof");
  m.cap(rect(35.5, -10, 49, -5), 48.6, "mgKolRoof");
  plant(m, 48.4, [[-12, 24, 6, 36, 3], [16, 22, 13, 34, 3], [61, 12, 9, 38, 2.6], [-15, -4, 7, 9, 2.4, STEEL]]);
  // 서쪽 띠의 옆과 뒤: 북쪽 끝은 얇은 칼날, 안쪽은 유리
  m.plate([[-23.8, -24, 18], [-23.8, kolonWest(-23.8, 18), 18], [-23.8, kolonWest(-23.8, 27.5), 27.5], [-23.8, -38.6, 46.4], [-23.8, -31, 46.9], [-23.8, -23, 36], [-23.8, -22.3, 28]], "mgKolFlank");
  m.plate([[-10, -31, 46.9], [-23.8, -31, 46.9], [-23.8, -22.6, 34], [-10, -22.6, 34]], "mgKolFlank"); m.wall([-10, -22.6], [-23.8, -22.6], 0, 34, "mgKolFlank");
  m.wall([-10, -9], [-10, -31], 0, 46.9, "mgKolAtrium", { v: 0.4 });
  // 남쪽 덩이의 넓은 옆면과 그 뒤로 물러난 환한 유리
  m.plate([[74.6, -31.3, 4.6], [74.6, -20.4, 4.6], [74.6, -14.4, 27], [74.6, -18, 34], [74.6, -29.6, 34], [74.6, kolonWest(74.6, 27.5), 27.5], [74.6, kolonWest(74.6, 11), 11]], "mgKolFlank");
  m.plate([[74.6, -20.4, 4.6], [62, -20.4, 4.6], [62, -14.4, 27], [74.6, -14.4, 27]], "mgKolFlank"); m.plate([[74.6, -14.4, 27], [62, -14.4, 27], [62, -18, 34], [74.6, -18, 34]], "mgKolFlank");
  m.wall([68, -24], [68, -10], 0, 35.4, "mgKolAtrium", { v: 0.4 }); m.wall([74, -10], [68, -10], 0, 35.4, "mgKolFlank");
  m.cap(rect(62, -32, 74, -10), 35.4, TIN, { down: true });
  m.plate([[75.9, -32.6, 35.4], [75.9, -30, 35.4], [75.9, -26, 46.6], [75.9, -38.6, 46.4]], PALE);
  // 가운데의 깊은 유리 틈
  m.wall([33, -22], [50, -22], 4, 36, "mgKolGlass"); m.cap(rect(33, -33.5, 62, -22), 35.6, TIN, { down: true }); m.wall([50, -24], [68, -24], 30, 36, TIN); m.cap([[49.8, -29.6], [74.6, -29.6], [74.6, -18], [49.8, -18]], 34, TIN);
  const [mainEdge, lobeEdge] = [(h) => graph([[4, 38.5], [14, 38], [35, 36]], h), (h) => graph([[4.6, 51], [14, 46.6], [34, 49.6]], h)];
  const cheek = (edge, hs, turn) => { const pts = [...hs.map((h) => [edge(h), kolonWest(edge(h), h), h]), ...[...hs].reverse().map((h) => [edge(h), -21.9, h])]; m.plate(turn ? pts.reverse() : pts, TIN); };
  if (near(m)) { cheek(mainEdge, [13, 20, 27.5, 35], true); cheek(lobeEdge, [4.6, 11, 20, 27.5, 34], false); }
  // 유리와 비늘
  const tall = far ? [13, 27.5, 46.4] : [12, 20, 27.5, 34.9], pane = far ? "mgKolFar" : "mgKolPane";
  if (!far) kolonSkin(m, () => -23.8, () => 75.9, [34.9, 40, 46.4], pane, 4);
  kolonSkin(m, () => -23.8, far ? () => 75.9 : mainEdge, tall, pane, 4);
  kolonSkin(m, lobeEdge, () => 74.6, far ? [4.6, 27.5, 34] : [4.6, 11, 19, 27.5, 34], pane, 2);
  if (!far) {
    scales(m, -23.8, 76, 12, 46.9, 3, 2.75, "mgKolFin", (a, h) => h > 35 || (a < mainEdge(h) && h > graph([[-24, 17.5], [38, 12]], a)));
    scales(m, 45, 75.2, 4.4, 35.2, 3, 2.75, "mgKolFin", (a, h) => a > lobeEdge(h) + 0.8);
    m.cap([[51, -31], [74.6, -31], [74.6, -20.4], [51, -20.4]], 4.6, PALE, { down: true });
    for (const a of [55, 70]) m.rod([a + 3, -29, -0.5], [a, -26, 4.7], 0.8, CAST, { sides: 6 });
  }
  // 낮게 물결치는 흰 껍데기: 파일럿동에서 시작해 비늘 아래로 흘러 들어간다
  const top = [[-86, 21.4], [-66, 22], [-45, 21], [-23.5, 18.7], [0, 16], [20, 13.9], [38, 12.2]], topB = [[-86, -39.5], [-66, -39.3], [-45, -34.8], [-35, -32.8], [-23, -34], [0, -38], [20, -41], [38, -39]], low = [[-86, 6.3], [-55, 6.4], [-36, 8.5], [-15, 5], [15, 3.8], [25, 4.4], [38, 6.4]];
  const along = far ? [-86, -66, -35, 0, 20, 38] : [-86, -76, -66, -58, -50, -43, -36, -29, -22, -14, -6, 2, 10, 18, 25, 32, 38], leanB = (a) => graph(topB, a) + (a > 25 ? 3.4 : 2.6);
  sheet(m, [along.map((a) => [a, leanB(a), graph(low, a)]), along.map((a) => [a, graph(topB, a), graph(top, a)])], "mgKolShell");
  sheet(m, [along.map((a) => [a, graph(topB, a), graph(top, a)]), along.map((a) => [a, a < -22 ? -7.2 : -30, graph(top, a) + (a < -22 ? 0 : 0.6)])], "mgKolShellRoof");
  const pilot = [[-64.4, -7.2], [-64.4, 29], [-86, 29], [-86, -39.5]];
  m.wall(pilot[0], pilot[1], 6.3, 22, "mgKolShell"); m.wall(pilot[1], pilot[2], 6.3, 22, "mgKolShell"); m.wall(pilot[2], pilot[3], 6.3, 21.7, "mgKolShell", { highB: 21.4 });
  m.wall([-21, -7.2], [-64.4, -7.2], 6.3, 19, "mgKolShell", { highB: 22 });
  m.plate([[-85.2, -37.6, 21.5], [-65.2, -37.4, 22.12], [-65.2, 28.2, 22.12], [-85.2, 28.2, 21.5]], "mgKolBrown");
  m.ring(rect(-84.5, -34, -62, 28), -5, 7, "mgKolBase", { blank: true });
  m.wall([-62, -24], [47, -24], -0.4, 9, "mgKolLobby", { v: 0.4 }); m.wall([-21, -8.5], [-62, -8.5], -1, 9, "mgKolLobby", { v: 1 });
  if (near(m)) {
    sheet(m, [along.map((a) => [a, -23, graph(low, a) + 0.6]), along.map((a) => [a, leanB(a), graph(low, a)])], PALE, { dim: 0.25 });
    m.cap(rect(-86, -34, -62, 29), 6.35, PALE, { down: true, dim: 0.3 }); m.cap(rect(-62, -24, -20, -7.2), 8.9, PALE, { down: true, dim: 0.3 });
    for (const a of [-72, -47, -30, -6, 14, 32]) for (const s of [-1, 1]) m.rod([a, -30.5, -1], [a + s * 3.6, -31.5, graph(low, a + s * 3.6) + 0.5], 0.42, CAST, { sides: 6 });
    // 껍데기에 비스듬히 낸 가는 창
    const slit = (a, t) => { const at = (x, v) => { const y = a + x + v * 1.4; return [y, leanB(y) + (graph(topB, y) - leanB(y)) * v - 0.07, graph(low, y) + (graph(top, y) - graph(low, y)) * v]; }; m.plate([at(0, t), at(0.75, t), at(0.75, t + 0.17), at(0, t + 0.17)], paint("#2C353B", MADE.glass)); };
    if (!m.lod) for (const [a, t] of [[-52, 0.5], [-43, 0.44], [-20, 0.62], [-15, 0.4], [-9, 0.62], [-3, 0.35], [2, 0.6], [7, 0.36], [12, 0.6]]) slit(a, t);
    // 남쪽을 도는 얇은 처마와 그 아래의 유리
    m.wall([74.06, -12], [74.06, 46], 0, 4.4, "mgKolLobby", { v: 0 });
    m.prism([[73, -22], [80.5, -26], [79, 12], [80.5, 47.5], [73, 47.5]], 4.5, 5.3, PALE, PALE, { under: PALE });
    for (const b of [-8, 12, 32]) for (const s of [-1, 1]) m.rod([78, b, -1], [78.2, b + s * 2.2, 4.6], 0.32, CAST, { sides: 6 });
  }
  m.sign("KOLON", 70.4, kolonWest(70, 42) - 2.1, 40.8, -90, 2, { ink: "#3A3F44", glow: 1, most: 14 });
  m.solid(rect(-84.5, -34, -62, 28), 22); m.solid(rect(-62, -24, 47, -8), 22); m.solid(lab, 48.6); m.solid(rect(47, -24, 74.1, 47), 48.6); m.solid(rect(33, -9, 49, 0), 30);
  if (!m.lod) { for (const a of [-40, -10, 20]) m.pool(a, -29, 9, 0.5); }
}

// ── LG사이언스파크: 동서로 뻗은 소나무 길의 양쪽에 같은 꼴의 연구동이 늘어선다. a는 북쪽, b는 서쪽
const TERRA = paint("#927052", MADE.metal), BRONZE = paint("#4A3228", MADE.metal), PIER = paint("#B9B9B4", MADE.stone);
// 연구동 하나: 긴 벽은 흰 돌에 네모난 창 일곱 줄, 짧은 벽은 흰 테를 두른 유리벽, 아래 두 층은 물러난 유리와 기둥
function lgBlock(m, x, y, deg, [a0, b0, a1, b1], flip = 1) {
  put(m, x, y, deg, a1 - a0, b1 - b0);
  const ring = rect(a0, b0, a1, b1), wide = b1 - b0, glass = [[1.5, wide - 1.5, 14.8, 45.6, 0.5, "mgLgGlass"]], foot = inset(ring, 2), a = (a0 + a1) / 2, b = (b0 + b1) / 2, long = a1 - a0;
  mass(m, ring, 13.4, 47, "mgLgStone", { m: 7, v: 1.2, side: (i) => (i % 2 ? { skin: m.lod > 1 ? "mgLgGlass" : "mgLgPlain" } : null), holes: { 1: glass, 3: glass }, inside: "mgLgPlain", under: "mgLgPlain", lip: 1.3 });
  m.ring(foot, -5, 0, "mgLgPlain", { blank: true }); m.ring(foot, 0, 13.4, "mgLgBase");
  // 지붕의 태양광 판과 기계실
  m.box(a - long * 0.04, b + wide * 0.06 * flip, long * 0.7, wide * 0.52, 45.7, 50.2, "mgLgVent", { roof: "asanSolar" });
  if (near(m)) { m.box(a - long * 0.36, b - wide * 0.3 * flip, long * 0.16, wide * 0.26, 45.7, 49.4, "mgLgPlain", { roof: "roof" }); m.box(a + long * 0.12, b - wide * 0.34 * flip, long * 0.4, wide * 0.12, 45.7, 47.6, "louver", { roof: "roof" }); }
  if (!m.lod) for (const p of [a0 + 0.9, a1 - 0.9]) for (const q of [b0 + 0.9, b0 + wide / 3, b1 - wide / 3, b1 - 0.9]) m.column(p, q, 0.5, -3, 13.4, PIER, { n: 8 });
  m.solid(foot, 47);
}
// 두 동 사이를 잇는 유리 몸과 낮은 받침
function lgLink(m, x, y, deg, [a0, b0, a1, b1], top) {
  put(m, x, y, deg, a1 - a0, b1 - b0);
  const ring = rect(a0, b0, a1, b1);
  m.ring(ring, -5, 0, "mgLgPlain", { blank: true }); m.ring(ring, 0, top, top > 15 ? "mgLgGlass" : "mgLgBase"); m.cap(ring, top, top > 15 ? "mgLgTeal" : "lawn");
  m.solid(ring, top);
}
// 길 위에 뜬 다리 겸 옥상 정원: 가운데가 네모나게 뚫렸다
function lgBridge(m, x, y, deg, A, B, hole, edge) {
  put(m, x, y, deg, A * 2, B * 2);
  const ring = rect(-A, -B, A, B), well = rect(...hole), green = [[-A + 3, -B + 2.5, hole[0] - 3, -2], [hole[2] + 3, 2, A - 4, B - 2.5], [-A + 5, 4, hole[0] - 5, B - 3], [hole[2] + 4, -B + 3, A - 7, -4]];
  m.ring(ring, 8.6, 13.4, "mgLgBase", { m: 1 }); m.ring(inset(ring, -0.35), 13.2, 14.6, edge); m.ring(inset(ring, -0.35), 7.9, 8.8, edge);
  m.cap(inset(ring, -0.35), 7.9, "mgLgSoffit", { down: true, dim: 0.25, holes: [well] }); m.cap(ring, 14, "paving", { holes: [well] });
  if (!near(m)) return;
  well.forEach((p, i) => { const q = well[(i + 1) % 4]; m.wall(q, p, 7.9, 14.9, "mgLgBase", { v: 0.7, m: 1 }); });
  m.ring(ring, 14, 14.6, edge, () => ({ blank: true })); [...ring].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % 4], 13.9, 14.6, edge));
  for (const [a0, b0, a1, b1] of green) m.box((a0 + a1) / 2, (b0 + b1) / 2, a1 - a0, b1 - b0, 14, 14.35, PIER, { roof: "lawn" });
  if (m.lod) return;
  for (const [a0, b0, a1, b1] of green) for (const t of [0.2, 0.55, 0.85]) m.tree(a0 + (a1 - a0) * t, b0 + (b1 - b0) * (t > 0.3 && t < 0.7 ? 0.7 : 0.3), 3.4, 3, 14.3);
  for (const a of [-A + 2.5, -A / 2, A / 2, A - 2.5]) for (const b of [-B + 2.5, B - 2.5]) m.column(a, b, 0.65, -3, 7.9, PIER, { n: 10 });
  for (const a of [-A / 2, A / 2]) m.pool(a, 0, 11, 0.5);
}
// 벽에 붙은 동그란 표지. face는 보는 쪽(도)
function roundel(m, a, b, h, face, r, skin) {
  const t = (face * Math.PI) / 180, [x, y] = [Math.cos(t), Math.sin(t)];
  m.plate(circle(0, 0, r, 20).map(([p, q]) => [a - y * p, b + x * p, h + q]), skin);
}

// ISC(통합지원센터): 붉은 테라코타 살로 감싼 긴 건물. 북쪽은 통유리, 서쪽에는 흰 돌 상자가 튀어나오고, 북쪽 지붕을 넓은 격자 차양이 덮는다
const ISC_ROWS = [[13.4, 18.6], [18.9, 24.1], [24.4, 33.2], [33.6, 38.9], [39.3, 42.6]];
function lgFins(m, b, low, high, from, to, wide) { for (let a = from; a > to; a -= wide) m.wall([a, b + 0.15], [a - wide * 0.86, b + 0.85], low, high, TERRA); }
export function lgisc(m) {
  const deg = 82.43;
  put(m, -14368.1, 6339.7, deg, 90, 30);
  const main = rect(-48.2, -17.5, 48.2, 17.5), foot = inset(main, 1.6), high = rect(20, -17.5, 48.2, 17.5);
  m.ring(foot, -5, 0, "mgLgPlain", { blank: true }); m.ring(inset(main, 5), 0, 5.4, "hallGlass"); m.cap(foot, 5.4, "mgLgSoffit", { down: true, dim: 0.25 }); m.ring(foot, 5.4, 13, "mgLgBase", { m: 2 });
  mass(m, main, 13, 42.6, "mgLgTerra", { roof: "mgLgBrown", under: "mgLgSoffit", side: (i) => (i === 1 ? { skin: "mgLgDark" } : i === 3 ? { skin: "mgLgDark" } : null) });
  // 북쪽의 한 층 높은 몸. 옆은 뚫린 테라코타 틀
  m.ring(high, 42.6, 47, "mgLgTerra", (i) => (i === 1 ? { skin: "mgLgDark" } : {}));
  m.cap(high, 46.9, "roof");
  // 유리벽의 붉은 테
  for (const [a, turn] of [[48.2, 1], [-48.2, -1]]) for (const [b0, b1, h0, h1] of [[-17.8, 17.8, turn > 0 ? 46 : 41.6, turn > 0 ? 47.2 : 42.8], [-17.8, 17.8, 12.7, 13.9], [-17.8, -16.6, 13, turn > 0 ? 47 : 42.7], [16.6, 17.8, 13, turn > 0 ? 47 : 42.7]]) m.box(a, (b0 + b1) / 2, 0.9, b1 - b0, h0, h1, TERRA);
  if (near(m)) {
    // 서쪽과 동쪽의 비스듬한 살과 층마다의 띠
    for (const h of [13.1, 18.6, 24.1, 33.2, 38.9]) for (const s of [-1, 1]) m.box(0, s * 17.9, 96.4, 0.9, h, h + 0.45, TERRA);
    m.box(-14, 17.9, 68.4, 0.9, 42.3, 42.75, TERRA);
    if (!m.lod) for (const [low, top] of ISC_ROWS) { const boxed = low < 33 && low > 14; lgFins(m, 17.5, low, top, 47.4, boxed ? 15.6 : -47.4, 2); if (boxed) lgFins(m, 17.5, low, top, -34.8, -47.4, 2); }
    for (const h of [42.7, 46.6]) m.box(34, 17.9, 28.6, 0.9, h, h + 0.5, TERRA);
    for (let a = 21; a < 48; a += 2.2) m.box(a, 17.9, 0.35, 0.8, 39.3, 46.8, TERRA);
    // 흰 돌 상자와 그 위의 유리 띠
    m.wall([10, 17.62], [-32.8, 17.62], 29.2, 33, "mgLgGlass", { m: 1 });
    mass(m, rect(-34.4, 17, 15, 22), 17.1, 29.1, "mgLgPlain", { under: "mgLgPlain", lip: 0, holes: { 2: [[5.8, 44.4, 20.6, 23.6, 0.4, "mgLgRibbon"]] } });
    for (const b of [-15.5, -5, 5, 15.5]) for (const a of [-46, 46]) m.column(a, b, 0.55, -3, 5.4, PIER, { n: 10 });
    for (const a of [-23, 0, 23]) m.column(a, 15.5, 0.55, -3, 5.4, PIER, { n: 10 });
  }
  // 옥상의 격자 차양과 헬기장
  m.box(33.5, 0, 42, 43, 49.4, 49.9, "mgLgTrellis", { roof: "mgLgVane", under: "mgLgVane" });
  if (near(m)) {
    for (const a of [17, 26, 35, 44]) m.box(a, 0, 0.5, 41, 48.6, 49.4, BRONZE);
    for (const a of [15, 47]) for (const b of [-15, 0, 15]) m.rod([a, b, a < 20 ? 41 : 46], [a, b, 48.7], 0.3, BRONZE, { sides: 5 });
    helipad(m, 31, 0, 50.5, 5.4);
    plant(m, 41.6, [[-6, -9, 26, 10, 3.6], [-34, -9, 14, 9, 3], [-20, 8, 30, 6, 1.6, "mgLgPlain"]]);
  }
  if (!m.lod) { for (const a of [16, 24, 32, 40, 48, 54]) m.rod([a, 21.5, 49.7], [a, 22.8, 49.9], 0.07, STEEL, { sides: 4 }); m.wash([48.7, -16], [48.7, 16], 13, 20, "warm", { power: 0.2 }); m.pool(50, 0, 12, 0.6); }
  m.wall([48.27, -16.6], [48.27, 16.6], 41.7, 46.1, paint("#34454A", MADE.glass)); m.sign("LG Sciencepark", 48.6, 1.6, 42.4, 0, 2.7, { ink: "#F2F4F4", glow: 2, most: 24 });
  if (near(m)) roundel(m, 48.8, 13.2, 43.6, 0, 1.6, WHITE);
  m.solid(inset(main, 5), 47);
  lgBridge(m, -14377.8, 6263.6, 83.05, 28.2, 17.5, [-9, -8, 12, 8], TERRA);
}
// SLC(공동실험센터): 같은 붉은 빛깔의 쌍둥이. 벽은 매끈한 판이고 지붕의 반은 낮은 뜰
export function lgslc(m) {
  put(m, -14384, 6190, 83.06, 88, 36);
  const main = rect(-45.5, -20.2, 45.5, 20.3), foot = inset(main, 1.6);
  m.ring(foot, -5, 0, "mgLgPlain", { blank: true }); m.ring(foot, 0, 13, "mgLgBase"); 
  mass(m, main, 13, 42.6, "mgLgRed", { roof: "mgLgBrown", under: "mgLgSoffit", side: (i) => (i % 2 ? { skin: "mgLgDark" } : i ? { skin: "mgLgRedTop" } : null), inside: BRONZE, holes: { 2: [[3, 9, 31, 36], [40, 47, 30, 35.5], [60, 63, 31, 35], [76, 82, 30, 35.5], [4, 11, 17, 22], [24, 31, 17, 22], [52, 60, 17, 22], [74, 81, 17, 22]].map((h) => [...h, 0.35, "mgLgRibbon"]) } });
  m.ring(rect(2, -20.2, 45.5, 20.3), 42.6, 47, "mgLgRedTop", (i) => (i === 1 ? { skin: "mgLgDark" } : {})); m.cap(rect(2, -20.2, 45.5, 20.3), 45.6, "roof");
  for (const s of [-1, 1]) for (const [b0, b1, h0, h1] of [[-20.6, 20.6, s > 0 ? 46 : 41.6, s > 0 ? 47.2 : 42.8], [-20.6, 20.6, 12.7, 13.9], [-20.6, -19.4, 13, s > 0 ? 47 : 42.7], [19.4, 20.6, 13, s > 0 ? 47 : 42.7]]) m.box(s * 45.5, (b0 + b1) / 2, 0.9, b1 - b0, h0, h1, TERRA);
  plant(m, 45.6, [[24, 8, 34, 14, 3], [30, -10, 22, 12, 2.4], [8, -10, 9, 10, 3, "mgLgPlain"]]);
  if (!m.lod) for (const a of [-42, 0, 42]) for (const b of [-19, 19]) m.column(a, b, 0.5, -3, 13, PIER, { n: 8 });
  m.solid(foot, 47);
}

// 서쪽 단지(W1~W9): 가운데 다리 정원과 서쪽 끝의 두 얼굴
export function lgwest(m) {
  lgBlock(m, -14475.3, 6206, 83.13, [-42.2, -19.6, 42.2, 19.7]); lgBlock(m, -14456.4, 6347.7, 82.52, [-41.5, -19.1, 41.5, 19.1]);
  lgBlock(m, -14522.8, 6215.2, 83.79, [-30.6, -15.9, 30.6, 15.8], -1); lgBlock(m, -14569.1, 6221.6, 83.29, [-40, -19.4, 40, 19.4]);
  lgBlock(m, -14507, 6348.9, 83.32, [-30.5, -16.2, 30.5, 16.2], -1); lgBlock(m, -14552.4, 6357.9, 84.06, [-40.5, -18.9, 40.5, 18.9]);
  lgLink(m, -14550.5, 6219.7, 83.29, [-25, -13, 29, -0.4], 40); lgLink(m, -14534.1, 6354.3, 84.06, [-23.5, -11.4, 21.4, -0.4], 40);
  lgBlock(m, -14641.4, 6218.2, 83.27, [-30.3, -14.8, 30.3, 14.8], -1); lgBlock(m, -14647.6, 6369.7, 83, [-29.4, -43.1, 30.4, -11.4], -1);
  lgLink(m, -14647.6, 6369.7, 83, [-26, -11.6, 26, -2.4], 40); lgLink(m, -14663.5, 6224.6, 82.9, [-27, -6, 27, 5], 40);
  const mark = { most: 24, glow: 2 };
  lgBlock(m, -14684.9, 6231.2, 82.52, [-38.5, -18.3, 38, 18.4]);
  if (near(m)) roundel(m, 35, 18.5, 44.9, 90, 1.15, paint("#8C2440", MADE.metal));
  m.sign("LG", 35, 18.5, 44.45, 90, 0.95, { ...mark, ink: "#F4F4F2", out: 0.1 }); m.sign("LG", 31.6, 18.4, 44.1, 90, 1.7, { ...mark, ink: "#5B5F62" });
  lgBlock(m, -14647.6, 6369.7, 83, [-44.4, -2.6, 43.4, 35.7]);
  m.sign("LG Sciencepark", -33.5, 35.7, 44.4, 90, 1.5, { ...mark, ink: "#5B5F62" }); if (near(m)) roundel(m, -41.6, 35.8, 45.1, 90, 1.1, STEEL);
  lgBridge(m, -14515, 6282.2, 83.31, 37, 16, [-10, -6.5, 14, 6.5], "mgLgPlain");
}

// 동쪽 단지(E1~E14)
export function lgeast(m) {
  for (const [x, y, deg, box, flip] of [
    [-14330.6, 6189, 82.9, [-41.2, -17, 41.3, 17]], [-14288.9, 6183.9, 83.51, [-41.6, -17.2, 41.5, 17.2], -1], [-14317.7, 6332.3, 83.27, [-48, -21, 48, 21]], [-14272.4, 6322.4, 83.03, [-44, -17, 44, 17], -1],
    [-14217.5, 6182.4, 83.54, [-48.9, 3.4, 48.8, 39.2]], [-14217.5, 6182.4, 83.54, [-48.8, -39.2, 48.9, -3.4], -1], [-14222.5, 6312.9, 82.78, [-48.5, -17.5, 48.5, 17.5]], [-14180, 6301.9, 82.59, [-42.6, -16.9, 42.6, 16.9], -1],
  ]) lgBlock(m, x, y, deg, box, flip);
  lgLink(m, -14309.6, 6186.3, 83.51, [-26.8, -4, 22.6, 4.2], 13); lgLink(m, -14295, 6327.3, 83.27, [-44, -4, 27, 3], 13); lgLink(m, -14217.5, 6182.4, 83.54, [-40, -3.4, 40, 3.4], 13); lgLink(m, -14201, 6307.3, 82.9, [-42, -4, 35, 3.6], 13);
}
export function lgfar(m) {
  for (const [x, y, deg, box, flip] of [
    [-14087.7, 6300.6, 83.65, [-47.8, -19.4, 48, 19.4]], [-14044.4, 6291.8, 82.32, [-45.4, -15.6, 45.9, 15.8], -1], [-13991.4, 6287.4, 82.9, [-48.3, -19.2, 48.9, 18.8]],
    [-14104.7, 6165.1, 83.12, [-43.9, -17.2, 43.9, 17.1]], [-14061.1, 6162.5, 83.33, [-41.7, -17.3, 41.7, 17.4], -1], [-14007.2, 6153.5, 83.24, [-44.2, -18.6, 44.2, 18.7]],
  ]) lgBlock(m, x, y, deg, box, flip);
  lgLink(m, -14064.5, 6296.6, 83.16, [-40.6, -4.6, 35.8, 3], 13); lgLink(m, -14083.3, 6163.5, 83.12, [-35.1, -4.8, 30.5, 4.3], 13);
}

// ── 넥센중앙연구소(더넥센유니버시티): 두 층씩 묶은 유리 살이 층마다 반대로 기울어 타이어 자국 같은 무늬를 만든다. a는 북쪽, 앞(-b)은 마곡중앙로
const FIN_GLASS = paint("#9DB4BF", MADE.glass), FRAME = paint("#474D52", MADE.metal);
// 벽 p-q를 따라 비스듬히 선 유리 살. rows [[아래, 위, 기우는 m], ...]
function louvres(m, p, q, rows, step) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], at = (s, o, h) => [p[0] + d[0] * s + d[1] * o, p[1] + d[1] * s - d[0] * o, h];
  for (const [low, high, lean] of rows) for (let s = 0.8 + Math.max(0, -lean); s < l - 0.8 - Math.max(0, lean); s += step) m.plate([at(s, 0.1, low), at(s + 0.75, 0.95, low), at(s + 0.75 + lean, 0.95, high), at(s + lean, 0.1, high)], FIN_GLASS, { both: true });
}
export function nexen(m) {
  put(m, -14703.7, 7070.4, 84.25);
  level(m, -30, -58);
  const east = rect(-51.5, -49.8, 48.3, -32), south = [[-47.4, 50.4], [-47.4, -9], [-21, -9], [-21, 50.4]], west = [[-8, 40], [51, 25], [51, 50.4], [-8, 50.4]], north = rect(33, -18, 48.2, 28), BANDS = [14.6, 23.7, 32.8, 41.9];
  const slant = [[14.8, 19, 1.7], [19.4, 23.5, 1.7], [23.9, 28.1, -1.7], [28.5, 32.6, -1.7], [33, 37.2, 1.7], [37.6, 41.7, 1.7]];
  // 길가의 긴 동: 남쪽 위층은 하늘이 비치는 강철 틀만 선다
  m.ring(east, -5, 0, "mgNxDark", { blank: true });
  m.ring(rect(-12, -48.6, 48.3, -32), 0, 5, "mgNxHall", { m: 1 }); m.ring(rect(-12, -49.8, 48.3, -32), 5, 14.6, "mgNxGlass");
  m.ring(east, 14.6, 37.3, "mgNxGlass", { m: 5 }); m.ring(rect(-14, -49.8, 48.3, -32), 37.3, 41.4, "mgNxGlass", { m: 1 });
  m.cap(rect(-14, -49.8, 48.3, -32), 41.2, "mgNxRoof"); m.cap(east, 37.3, "mgNxRoof"); m.cap(east, 14.6, "mgLgSoffit", { down: true, dim: 0.2 });
  // 남동쪽 모퉁이: 두 층 높이의 맑은 유리 홀과 그 밑의 어두운 띠, 기둥
  m.ring(rect(-46, -45.5, -12, -32), 5.6, 14.6, "mgNxClear", (i) => (i === 1 ? null : {})); m.ring([[-52.5, -46.8], [-49, -50.4], [-12, -50.4], [-12, -32], [-52.5, -32]], 4.2, 6.2, "mgNxBand"); m.cap([[-52.5, -46.8], [-49, -50.4], [-12, -50.4], [-12, -32], [-52.5, -32]], 6.2, "mgNxBand"); m.cap([[-52.5, -46.8], [-49, -50.4], [-12, -50.4], [-12, -32], [-52.5, -32]], 4.2, "mgLgSoffit", { down: true, dim: 0.25 });
  m.ring(rect(-43, -44, -12, -32), 0, 4.2, "mgNxHall", { m: 1 });
  // 남쪽 동, 서쪽 동, 북쪽 동이 안뜰을 두른다
  m.ring(south, -5, 0, "mgNxDark", { blank: true }); m.ring(south, 0, 5.4, "mgNxBand"); m.ring(south, 5.4, 37.4, "mgNxGlass", { m: 7 }); m.cap(south, 37.2, "asanSolar");
  m.ring(west, -5, 0, "mgNxDark", { blank: true }); m.ring(west, 0, 5, "mgNxHall", { m: 1 }); mass(m, west, 5, 33.2, "mgNxGlass", { m: 6, roof: "mgNxBrown", lip: 0.8 });
  m.ring(north, -5, 0, "mgNxDark", { blank: true }); mass(m, north, 0, 28.5, "mgNxGlass", { m: 6, roof: "mgNxBrown", lip: 0.8 });
  m.box(41, -25, 14, 14, -4, 14, "mgNxGlass", { roof: "lawn" });
  // 두 동 사이의 초록빛 유리 아트리움
  m.wall([-45, -9], [-45, -32], 0, 30, "mgNxClear", { v: 0.6 }); m.wall([-24, -32], [-24, -9], 0, 30, "mgNxClear", { v: 0.6 }); m.cap(rect(-45, -32, -24, -9), 30, "mgLgTeal");
  // 층의 묶음을 나누는 굵은 테
  const run = near(m) ? BANDS : [14.6, 41.9];
  for (const h of run) { m.box(-1.6, -50.1, 101.4, 1.6, h - 0.25, h + 0.25, FRAME); m.box(-51.8, -40.9, 1.6, 18.6, h - 0.25, h + 0.25, FRAME); }
  if (near(m)) {
    for (const h of [14.6, 23.7, 32.8, 40.4]) m.box(-47.7, 20.7, 1.5, 60, h - 0.22, h + 0.22, FRAME);
    for (const h of [37.4]) { m.box(-33, -49.9, 37, 0.35, h - 0.12, h + 0.12, FRAME); m.box(-51.6, -40.9, 0.35, 18, h - 0.12, h + 0.12, FRAME); m.box(-33, -32, 37, 0.35, 41.6, 41.95, FRAME); }
    for (const a of [-51.5, -42, -33, -24, -15]) for (const b of [-49.8, -32]) m.rod([a, b, 37.2], [a, b, 41.8], 0.16, FRAME, { sides: 4 });
    plant(m, 41, [[40, -40, 13, 13, 3.4, "mgLgPlain"], [-6, -39, 13, 10, 3, "mgLgPlain"], [16, -36, 26, 4, 1.6]]);
    for (const [a, b] of [[-49, -46.5], [-49, -35], [-38, -48.6], [-26, -48.6], [-15, -48.6]]) m.box(a, b, 1.1, 1.1, -3, 4.2, PIER);
    for (const [a, b] of [[8, 10], [16, -10], [20, 14], [-8, 4], [2, -14]]) m.tree(a, b, 7, a > 10 ? 4 : 0);
  }
  if (!m.lod) {
    louvres(m, [-51.5, -49.8], [48.3, -49.8], slant, 2); louvres(m, [-51.5, -32], [-51.5, -49.8], slant, 2.2);
    louvres(m, [-10, -49.8], [48.3, -49.8], [[5.2, 14.4, -2]], 2); louvres(m, [-47.4, 50.4], [-47.4, -9], slant.slice(0, 5), 3.4);
    m.pool(-54, -40, 12, 0.6); m.pool(-30, -54, 12, 0.5);
  }
  m.sign("NEXEN univerCITY", -44, -50.45, 4.45, -90, 1.5, { ink: "#E9ECEC", glow: 2, most: 14 });
  m.solid(rect(-43, -45, 48.3, -32), 41); m.solid(south, 37); m.solid(west, 33); m.solid(north, 28); m.solid(rect(-45, -32, -24, -9), 30);
}

// ── 롯데중앙연구소: 흰 판과 푸른 유리가 세로로 번갈아 선 두 동. 남쪽 동의 동쪽 끝은 아래가 물러난 흰 벽에 붉은 틈이 흩어져 있다. a는 동쪽, 앞(-b)은 남쪽
export function lotterd(m) {
  put(m, -14682.6, 7227.7, -5.33);
  level(m, 45, -48);
  const south = [[-44, -42], [47.7, -42], [47.7, -15], [-44, -15]], rear = [[-35.1, 17], [52, 17], [52.1, 44.8], [-35.1, 44.8]], RED = paint("#7E2C2C", MADE.metal), stripes = (i) => (i === 1 ? { skin: "mgLrPlain" } : i === 3 ? { skin: "mgLrSlat" } : null);
  // 남쪽 동: 서쪽은 땅까지, 동쪽은 다섯 층 위로 나온다
  mass(m, south, 18.6, 47, "mgLrStripe", { side: stripes, u: 1.6, under: "mgLrPlain", lip: 1.6 });
  m.ring(rect(-44, -42, 8, -15), -5, 0, "mgLrPlain", { blank: true }); m.ring(rect(-44, -42, 8, -15), 0, 18.6, "mgLrStripe", (i) => ({ ...stripes(i), u: 1.6 }));
  // 낮은 동쪽 몸과 그 위의 뜰
  const low = [[8, -34], [47.4, -34], [47.4, 17], [8, 17]];
  m.ring(low, -5, 0, "mgLrPlain", { blank: true }); mass(m, low, 0, 20.4, "mgLrPlain", { side: (i) => (i ? null : { skin: "mgLrStripe" }), roof: "mgLgBrown", lip: 1 });
  // 가운데 몸: 옥상 뜰에 유리 지붕이 솟았다
  const middle = rect(-34.8, -15, 22, 17);
  m.wall([-34.8, 17], [-34.8, -15], -5, 47, "mgLrSlat"); m.wall([22, -15], [22, 17], 18, 40.5, "mgLrStripe"); m.cap(middle, 40.5, "paving"); m.wall([-34.4, -15], [-34.4, 17], 40.5, 47, "mgLrPlain");
  m.box(6, 1, 25, 23, 40, 45, "mgLrPlain", { roof: "mgLgTeal" });
  // 북쪽 동
  m.ring(rear, -5, 0, "mgLrPlain", { blank: true }); mass(m, rear, 0, 47, "mgLrStripe", { side: stripes, u: 1.6, lip: 1.6 });
  // 남서쪽의 낮은 받침과 심은 지붕
  const foot = [[-53.9, -50.1], [-24.9, -50.1], [-24.9, -42], [-44, -42], [-44, -30.5], [-53.9, -30.5]];
  m.ring(foot, -5, 0, "mgLrPlain", { blank: true }); mass(m, foot, 0, 14.6, "mgLrPlain", { roof: "mgLgBrown", lip: 1.2, holes: { 0: [[2, 27, 0.2, 6.4, 1.6, "mgNxClear"]] } });
  plant(m, 45.4, [[2, -30, 80, 9, 3.2, "mgLgVent"], [6, -19, 66, 4, 2], [-10, 27, 22, 14, 3.4, "mgLrPlain"], [30, 38, 40, 9, 3.2, "mgLgVent"], [32, 24, 30, 8, 3, "mgLrPlain"]]);
  if (near(m)) {
    // 붉은 틈 세 줄: 줄마다 반 칸씩 어긋난다
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const b = -39.4 + i * 4 + (r % 2 ? 0 : 1.9), h = 25.6 + r * 5.2; m.wall([47.78, b], [47.78, b + 0.62], h, h + 3.6, RED); }
    for (const a of [-30, -20, -10]) for (const b of [-8, 6]) m.tree(a + 1, b, 4.5, 4, 40.6);
    for (const a of [15, 27, 39]) m.box(a, -41, 1.2, 1.2, -4, 18.6, "mgLrPlain");
  }
  m.wall([8, -42.12], [47.7, -42.12], 40.4, 43.6, "mgLrPlain", { blank: true });
  const ink = { ink: "#A22F33", glow: 2.4, most: 34 };
  m.sign("LOTTE R&D CENTER", 47.72, -27.5, 41.4, 0, 2.9, { ...ink, most: 20 }); m.sign("LOTTE R&D CENTER", 27, -42.2, 40.5, -90, 3.2, ink);
  if (near(m)) roundel(m, 47.82, -39.2, 42.4, 0, 1.15, RED);
  if (!m.lod) { m.pool(-38, -53, 11, 0.6); m.pool(28, -39, 12, 0.5); }
  m.solid(rect(-44, -42, 8, -15), 47); m.solid(low, 20); m.solid(middle, 40); m.solid(rear, 47); m.solid(foot, 14);
}

// ── S-OIL TS&D 센터: 얇은 금속 살을 세운 검은 유리 상자. 북서쪽 모퉁이가 높고, 길을 따라 두 층짜리 낮은 몸이 이어진다. a는 동쪽, b는 북쪽
export function soil(m) {
  put(m, -14000.4, 6618.2, -6.75);
  level(m, -80, 30);
  const tower = rect(-74, 26, -8, 49), wing = rect(-74, -41, -50, 26), hall = rect(-58, -40, -9, -6), SUN = paint("#C9A13B", 0.6);
  m.ring(tower, -6, 0, "mgOilStone", { blank: true }); m.ring(inset(tower, 0.6), 0, 6, "mgOilLobby"); m.cap(tower, 6, "mgLgSoffit", { down: true, dim: 0.2 });
  mass(m, tower, 6, 27.4, "mgOilGlass", { m: 3, roof: "mgLgRoof", lip: 1.2 });
  m.ring(wing, -6, 0, "mgOilStone", { blank: true }); m.ring(inset(wing, 0.6), 0, 5.6, "mgOilLobby"); m.cap(wing, 5.6, "mgLgSoffit", { down: true, dim: 0.2 });
  mass(m, wing, 5.6, 12.6, "mgOilGlass", { m: 1, v: 0.6, roof: "mgLgBrown", lip: 0.8 });
  // 남쪽의 짙은 돌 덩이: 지붕이 앞으로 나온다
  m.ring(hall, -6, 0, "mgOilStone", { blank: true }); mass(m, hall, 0, 22.4, "mgOilStone", { side: (i) => (i === 3 || i === 0 ? { skin: "mgOilSlot", v: 11.2, m: 1 } : null), roof: null });
  m.box(-35, -23, 56, 36.4, 22.4, 24, "mgOilRoof", { roof: "mgLgRoof", under: "mgLgSoffit" });
  // 동쪽의 낮은 두 채와 잔디 구장
  m.box(9, -25, 34, 32, -6, 10.4, "mgOilStone", { roof: "mgLgRoof" }); m.box(21, 21, 26, 41, -6, 8, "mgOilStone", { roof: "mgLgBrown" });
  m.box(-28, 10, 44, 32, -6, 5.2, "mgOilStone", { roof: "mgLgBrown" });
  m.box(48, 19, 25, 40, -4, m.foot(48, 19) + 0.6, "mgOilStone", { roof: "lawn" });
  plant(m, 26, [[-34, 33, 40, 6, 2.2], [-20, 43, 24, 5, 1.6, "mgLgVent"]]); plant(m, 24, [[-30, -20, 34, 10, 2.8], [-26, -33, 30, 9, 3, "mgLgPlain"], [-52, -24, 6, 16, 2.4, "mgLgPlain"]]); plant(m, 10.4, [[1, -20, 11, 13, 2, "mgLgPlain"], [16, -20, 9, 12, 2, "mgLgPlain"], [5, -36, 18, 7, 1.8, "mgLgPlain"]]);
  if (!m.lod) {
    // 유리 앞에 선 금속 살
    const blade = (p, q, low, high, n) => { for (let i = 0; i <= n; i++) { const a = p[0] + ((q[0] - p[0]) * i) / n, b = p[1] + ((q[1] - p[1]) * i) / n; m.box(a, b, p[0] === q[0] ? 0.36 : 0.07, p[0] === q[0] ? 0.07 : 0.36, low, high, STEEL, { roof: null }); } };
    blade([-74.16, 26], [-74.16, 49], 5.8, 27.6, 14); blade([-74.16, -41], [-74.16, 24.4], 5.4, 12.8, 40); blade([-74, 49.16], [-8, 49.16], 5.8, 27.6, 34);
    for (const b of [-36, -28, -20, -12, -4, 4]) m.tree(-77.5, b, 3, 3);
    m.pool(-77, 38, 10, 0.6); m.pool(-77, 0, 12, 0.6); m.pool(-77, -25, 12, 0.5);
    for (const r of [0.55]) for (let i = 0; i < 7; i++) { const t = (i * Math.PI) / 6, c = Math.cos(t), s = Math.sin(t); m.plate([[-74.6, 46.4, 23.4], [-74.6, 46.4 - c * r * 2 - s * 0.16, 23.4 + s * r * 2 - Math.abs(c) * 0.16], [-74.6, 46.4 - c * r * 2.5, 23.4 + s * r * 2.5], [-74.6, 46.4 - c * r * 2 + s * 0.16, 23.4 + s * r * 2 + Math.abs(c) * 0.16]], SUN, { both: true }); }
  }
  m.sign("S-OIL", -74.45, 38.6, 21.6, 180, 4.4, { ink: "#F3F5F5", glow: 3.4, most: 10 }); m.sign("에쓰-오일", -65, 49.45, 21.8, 90, 3.8, { ink: "#F3F5F5", glow: 3.4, most: 12 });
  m.solid(tower, 27); m.solid(wing, 12.6); m.solid(hall, 24); m.solid(rect(-8, -41, 26, -9), 10); m.solid(rect(8, 0.5, 34, 41.5), 8); m.solid(rect(-50, -6, -6, 26), 5);
}

// ── 이대서울병원: 안뜰을 두른 은빛 유리 고리. 남서쪽은 위의 세 층만 다리처럼 떠 있고 그 밑이 크게 뚫렸다. a는 북쪽, b는 서쪽, 정문은 북쪽
export function ewhaseoul(m) {
  put(m, -13932.4, 5655.8, 82.85);
  level(m, 78, 8);
  const [N, W, S, T, P] = [70.6, 49.2, -27, 47, 19.5], outer = rect(S, -W, N, W), court = rect(-1, -25, 44, 30), skin = "mgEwGlass", low = [[-70.6, -W], [N, -W], [N, W], [-70.6, W]], foot = inset(low, 1.6), WALL = paint("#B7B6B0", MADE.stone);
  m.ring(foot, -7, 0, "mgLgPlain", { blank: true }); m.ring(foot, 0, 5.6, "hallGlass"); m.cap(low, 5.6, "mgLgSoffit", { down: true, dim: 0.25 });
  // 북쪽: 정문 위로 깔때기처럼 기운 유리, 그 왼쪽의 낮은 띠
  facade(m, [N, -W], [N, W], 5.6, T, skin, near(m) ? [[49.5, 64, 5.6, 24.4], [0, 49.5, 20.4, 24.4]] : [], { m: 9, v: 0.6 });
  facade(m, [N, W], [S, W], 5.6, T, skin, [[71.6, 97.6, P, 33]], { m: 9, v: 0.6 });
  facade(m, [S, W], [S, -W], 5.6, T, skin, [[0, 74.2, P, 33]], { m: 9, v: 0.6 });
  m.wall([S, -W], [N, -W], 5.6, T, skin, { m: 9, v: 0.6 });
  court.forEach((p, i) => { const q = court[(i + 1) % 4]; if (i === 3) { m.wall(q, p, 5.6, P, skin, { m: 3 }); m.wall(q, p, 33, T, skin, { m: 3 }); } else m.wall(q, p, 5.6, T, skin, { m: 9, v: 0.6 }); });
  m.cap(outer, T - 0.9, "mgEwRoof", { holes: [court] }); m.cap(court, 5.7, "lawn");
  if (near(m)) outer.forEach((p, i) => m.wall(outer[(i + 1) % 4], p, T - 0.9, T, WHITE));
  // 뚫린 자리: 바닥의 뜰, 살을 댄 밑면, 콘크리트 기둥 몸
  m.cap(rect(S, -25, -1, W), P, "paving"); m.cap(rect(S, -25, -1, W), 33, "mgEwUnder", { down: true, dim: 0.15 });
  m.wall([-1, W], [-1, 30], P, 33, skin, { m: 3 }); m.wall([-1, -25], [S, -25], P, 33, skin, { m: 3 });
  m.box(-15, 33, 9, 14, P, 33, "mgEwPier"); m.box(-13, 0, 7, 12, P, 33, "mgEwPier");
  // 남쪽의 낮은 몸과 사이의 뜰
  m.wall([S, W], [-70.6, W], 5.6, P, skin, { m: 3 }); if (near(m)) { m.wall([-42, W - 1.4], [S, W - 1.4], 5.6, P, "mgLgPlain"); m.cap(rect(-42, W - 1.4, S, W), P, WHITE); }
  m.cap(rect(-42, -30, S, W - 1.4), 6, "lawn"); m.box(-34.5, -39.6, 15, 19.2, 5.6, P, skin, { roof: "mgEwRoof", m: 3 });
  mass(m, rect(-70.6, -W, -42, W), 5.6, 25, skin, { m: 4, roof: "mgEwRoof", side: (i) => (i === 2 ? { skin, m: 4 } : null) });
  plant(m, T - 1, [[57, 18, 20, 34, 2.4, "mgLgVent"], [58, -14, 16, 20, 3, "mgLgPlain"], [22, 41, 40, 11, 1.8, "mgLgVent"], [50, 40, 14, 9, 3, "mgLgPlain"], [20, -40, 36, 9, 2.6], [-14, 36, 9, 12, 3, "mgLgPlain"]]); plant(m, 24, [[-60, 0, 9, 60, 2.6, "mgLgVent"], [-50, 10, 8, 36, 2.2]]);
  // 옥상 헬기장: 분홍빛 판에 흰 십자
  m.box(-17, -1, 28, 28, T - 0.9, 50, "mgEwPier", { roof: "mgEwPad" });
  if (!m.lod) {
    const mark = paint("#E8E6DF", MADE.stone), bar = (a, b, w, d) => m.cap(rect(a - 17 - w / 2, b - 1 - d / 2, a - 17 + w / 2, b - 1 + d / 2), 50.06, mark);
    bar(0, 0, 9, 3); bar(3, 0, 3, 9.2); m.cap(rect(-21.5, -5.6, -18.5, 3.6), 50.07, mark);
    for (const s of [-1, 1]) for (const t of [-1, 1]) { bar(s * 8.5, t * 6.5, 0.7, 4.6); bar(s * 6.5, t * 8.5, 4.6, 0.7); }
  }
  if (near(m)) {
    m.wall([N - 0.5, -W], [N - 0.5, 0.3], 20.4, 24.4, "mgLgRibbon", { m: 1 }); m.box(N - 0.1, -24.5, 0.8, 49.4, 20.2, 20.7, WHITE); m.box(N - 0.1, -24.5, 0.8, 49.4, 24.2, 24.7, WHITE);
    m.plate([[62, 0.3, 5.7], [62, 14.8, 5.7], [70, 14.8, 24.3], [70, 0.3, 24.3]], "mgEwSlope"); m.wall([N, 0.3], [61.8, 0.3], 5.6, 24.4, WALL); m.wall([61.8, 14.8], [N, 14.8], 5.6, 24.4, WALL); m.cap(rect(61, 0.3, N, 14.8), 5.65, WALL);
    for (const b of [0, 15.1]) m.box(N, b, 0.9, 0.5, 5.6, 24.8, WHITE); m.box(N, 7.5, 0.9, 15.6, 24.3, 24.8, WHITE);
    awning(m, [N, -1.5], [N, 17], 9.5, 5.1, { thick: 0.9, skin: WHITE, under: "mgLgSoffit", light: 0.5 });
    m.ring(rect(N - 1.7, 2, N + 3, 13), 0, 4, "hallGlass", { m: 1 }); m.cap(rect(N - 1.7, 2, N + 3, 13), 4, WHITE);
    for (const b of [20, 28, 36, 44]) m.column(N - 0.9, b, 0.55, -4, 5.6, WALL, { n: 10 });
    for (const [a, h] of [[52, 21.6], [22, 13.4]]) m.box(a, W + 0.05, 12, 0.2, h, h + 2.4, "louver"); m.box(N + 0.05, 38, 0.2, 7, 21.8, 24.2, "louver");
  }
  // 정문 앞의 초록 조각: 어긋나게 쌓은 깔때기
  if (!m.lod) for (let i = 0; i < 6; i++) m.lathe(90 + (i % 2 ? 0.35 : -0.35), -12 + (i % 3) * 0.25, [[0.15, m.foot(90, -12) + i * 1.25], [1.25 - i * 0.12, m.foot(90, -12) + 1.9 + i * 1.25]], paint(i ? "#6A9163" : "#D9DBD6", MADE.metal), { n: 12 });
  const ink = { ink: "#F4F6F6", glow: 2.8, most: 30 };
  if (near(m)) { m.wall([N + 0.1, 17], [N + 0.1, 47], 41.7, 46.1, "mgEwSign", { blank: true }); m.wall([68, W + 0.1], [38, W + 0.1], 41.7, 46.1, "mgEwSign", { blank: true }); }
  m.sign("EUMC 이대서울병원", N + 0.2, 32, 42.2, 0, 5.6, ink); m.sign("EUMC 이대서울병원", 53, W + 0.2, 42.2, 90, 5.6, ink); m.sign("EUMC 이대서울병원", N + 9.6, 7.8, 6.1, 0, 2.4, { ...ink, most: 14 }); m.sign("EUMC 이대서울병원", -14, W + 0.2, 15.6, 90, 3.6, { ...ink, most: 20 });
  m.solid(foot, 19);
}
// 의과대학: 돌 살을 세운 판 모양의 동 서쪽 끝이 기둥 위에 떠 있고, 그 옆에 되살린 보구녀관 한옥이 있다. a는 동쪽, b는 북쪽
export function ewhamed(m) {
  put(m, -13938.8, 5541.5, -6);
  level(m, -40, 10);
  const bar = rect(-51, -28.4, 31, -6), body = rect(-30.6, -6, 30.6, 28.4), PILLAR = paint("#BEBDB7", MADE.stone), ends = (i) => (i % 2 ? { skin: "mgEmGlass" } : null);
  mass(m, bar, 17.4, 49, "mgEmFin", { side: ends, under: "mgLgSoffit", roof: "mgEwRoof", m: 7, v: 1.2 });
  m.ring(rect(-31, -28.4, 31, -6), -6, 0, "mgEwPier", { blank: true }); m.ring(rect(-31, -28.4, 31, -6), 0, 17.4, "mgEmFin", (i) => ({ ...(ends(i) || {}), m: 4 }));
  m.ring(body, -6, 0, "mgEwPier", { blank: true }); m.ring(inset(body, 1), 0, 4.8, "hallGlass"); mass(m, body, 4.8, 21.6, "mgEwGlass", { m: 4, roof: "mgEwRoof", under: "mgLgSoffit" });
  mass(m, rect(14, -6, 30.6, 28.4), 21.6, 40, "mgEmFin", { m: 4, roof: "mgEwRoof" }); m.box(-10, 12, 30, 15, 21, 24, "mgLgVent", { roof: "mgLgTeal" });
  plant(m, 48, [[-10, -17, 26, 12, 3, "mgLgPlain"], [16, -17, 20, 12, 2.4]]);
  if (near(m)) for (const a of [-48, -39]) for (const b of [-25, -9.5]) m.column(a, b, 0.75, -4, 17.4, PILLAR, { n: 10 });
  m.solid(rect(-31, -28.4, 31, 28.4), 40);
  if (near(m)) house(m, -13993, 5565, 84, 16, 10.4, { nx: 4, ny: 2, foot: 0.5, tall: 3.2, eave: 1.7, rise: 2.9, plain: true, roof: "ujin", door: "hanokSash" });
}

// ── NC백화점 강서점: 흰 타일 상자의 남서쪽 모퉁이에 짙은 유리 원통이 서고, 그 위에 넓은 검은 원반이 얹혀 있다. a는 동쪽, b는 북쪽
export function ncgangseo(m) {
  put(m, -13555.3, 5951.3, -14.51);
  level(m, -48, -46);
  const [cx, cy, R, H] = [-24.5, -22.5, 19.9, 47], box = [[-38.7, -11.9], [-11, -11.9], [-11, -37.3], [40.6, -37.3], [40.7, 39.1], [-38.7, 39.1]], INK = paint("#2A2C2D", MADE.stone), round = { from: 143, to: 313, n: m.lod ? 18 : 34 }, at = (deg, r) => [cx + Math.cos((deg * Math.PI) / 180) * r, cy + Math.sin((deg * Math.PI) / 180) * r];
  m.ring(box, -6, 0, "mgNcStone", { blank: true }); m.ring(box, 0, 9, "mgNcBase", { m: 1 });
  mass(m, box, 9, H, "mgNcTile", { roof: "roof", lip: 1.6, inside: INK, holes: { 5: [[9, 42, 40.6, 43, 0.4, "mgNcSlit"]], 2: [[1.6, 7.6, 11, 44, 0.5, "mgNcGlass"], ...[13, 20, 27, 34, 41].map((h) => [48.2, 50.2, h, h + 1.8, 0.3, "mgNcSlit"])] } });
  if (near(m)) { m.wall([-38.8, 23.4], [-38.8, 7.6], 14.5, 36.5, "poster"); m.wall([-38.76, 23.9], [-38.76, 7.1], 14, 37, INK); }
  // 원통: 아래는 NC 무늬가 찍힌 검은 유리, 위는 푸른 유리
  m.lathe(cx, cy, [[R - 1.4, -6], [R - 1.4, 5]], "mgNcBase", { ...round, m: 1, v: 6 }); m.lathe(cx, cy, [[R, 7.6], [R, 25.4]], "mgNcDark", round); m.lathe(cx, cy, [[R, 25.4], [R, 49.6]], "mgNcGlass", round);
  m.lathe(cx, cy, [[R - 1.4, 5], [22.4, 5.2, INK, 0.3], [22.4, 7.3], [R, 7.7]], INK, round);
  m.lathe(cx, cy, [[R - 0.4, 49.4], [22.8, 50.1], [22.8, 51], [14.4, 51.4], [14.4, 47]], INK, { from: 96, to: 356, n: m.lod ? 20 : 40 });
  m.cap(circle(cx, cy, R - 0.6, 24), 46.4, "mgLgBrown");
  if (near(m)) for (let d = 150; d < 310; d += 12) { const [a, b] = at(d, R + 0.12); m.box(a, b, 0.16, 0.16, 25.4, 49.6, INK, { turn: d, roof: null }); }
  if (near(m)) for (let d = 105; d < 350; d += 18) { const [a, b] = at(d, R - 1); m.rod([a, b, 46], [a, b, 50], 0.14, INK, { sides: 4 }); }
  // 옥상: 냉각탑과 문화센터, 심은 뜰
  plant(m, 45.6, [[-24, 16, 12, 22, 3, "mgLgVent"], [-10, 14, 8, 20, 3, "mgLgVent"], [-22, 33, 30, 9, 2.6, "mgLgPlain"], [18, 35, 34, 6, 2.2, "mgLgPlain"], [16, -33, 46, 6, 2.4, "mgLgPlain"]]); m.box(8, 3, 20, 28, 45.4, 50.6, "mgLgPlain", { roof: "mgLgRoof" }); m.cap(rect(20, -28, 38, 28), 45.6, "mgLgBrown");
  const pale = { ink: "#EEF0F0", glow: 3, most: 24 }, [a1, b1] = at(246, R + 0.2), [a2, b2] = at(240, 22.5);
  m.sign("NC", a1, b1, 42.4, 246, 6, { ...pale, most: 9 }); m.sign("DEPARTMENT STORE", a1, b1, 40.6, 246, 2.2, { ...pale, most: 11 }); m.sign("NC DEPARTMENT STORE", a2, b2, 5.45, 240, 1.7, { ...pale, most: 15 });
  if (!m.lod) for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const d = 158 + i * 17.4, [a, b] = at(d, R + 0.16); m.sign("NC", a, b, 8.6 + r * 4.2, d, 4.8, { ink: "#59676B", glow: 0.35, most: 6 }); }
  if (!m.lod) { for (const d of [180, 215, 250, 285]) { const [a, b] = at(d, 25); m.pool(a, b, 9, 0.5); } }
  m.solid(box, H); m.solid(circle(cx, cy, R - 1.4, 16), H);
}

// 태극 무늬: 위는 붉고 아래는 푸르며 사이에 흰 물결이 지난다
function taegeuk(m, a, b, h, face, r, glow) {
  const t = (face * Math.PI) / 180, [x, y] = [Math.cos(t), Math.sin(t)], us = steps(-0.985, 0.985, m.lod ? 8 : 16).map((u) => u * r), wave = (u) => (u < 0 ? -1 : 1) * Math.sqrt(Math.max(0, r * r * 0.25 - (Math.abs(u) - r / 2) ** 2)) * 0.8, arc = (u) => Math.sqrt(r * r - u * u), at = (u, v) => [a - y * u, b + x * u, h + v];
  sheet(m, [us.map((u) => at(u, Math.min(arc(u), wave(u) + r * 0.08))), us.map((u) => at(u, arc(u)))], paint("#B5303A", glow)); sheet(m, [us.map((u) => at(u, -arc(u))), us.map((u) => at(u, Math.max(-arc(u), wave(u) - r * 0.08)))], paint("#27497F", glow));
}
// ── 대한항공 본사: 가운데의 큰 격납고를 세 동의 사무동이 ㄷ자로 두른다. a는 남동쪽, b는 하늘길이 지나는 북동쪽
export function koreanair(m) {
  put(m, -15854.2, 4778.7, -44.56);
  level(m, 0, 76);
  const [T, W, F] = [33, 30, 63.4], main = rect(-93, 28, 93.4, F), FIN = paint("#D9DAD6", MADE.metal), TILE = "mgKalTile", knob = (s) => (s > 0 ? rounded(88, 34, 112.4, 52, 5, 4) : rounded(-112, 34, -88, 52, 5, 4)).slice(0, -1).map(([a, b]) => [a, b]);
  // 하늘길 쪽의 긴 동: 푸른 띠창 여덟 줄, 가운데의 청록 유리, 둥글게 만 양끝
  m.ring(main, -7, 0, TILE, { blank: true });
  facade(m, [93.4, F], [4, F], 0, T, "mgKalWall"); m.wall([4, F - 0.6], [-6, F - 0.6], 0, T, "mgKalTeal"); facade(m, [-6, F], [-93, F], 0, T, "mgKalWall");
  m.wall([93.4, 28], [93.4, F], 0, T, "mgKalWall"); m.wall([-93, F], [-93, 28], 0, T, "mgKalWall"); m.wall([-93, 28], [93.4, 28], W - 8, T, TILE); m.cap(main, T - 0.8, "mgKalDeck");
  for (const s of [-1, 1]) { const k = knob(s); m.ring(k, -7, T + 1.6, TILE, { blank: true }); m.cap(k, T + 1.4, "mgKalDeck"); }
  if (near(m)) { m.wall([-93, F - 0.5], [93.4, F - 0.5], T - 0.8, T, WHITE); for (const a of [4.2, -6.2]) m.box(a, F - 0.3, 0.5, 0.8, 0, T, TILE, { roof: null }); }
  // 간판이 붙은 높은 난간 둘
  m.box(57, F - 0.8, 73, 1.6, T - 0.8, T + 5.6, TILE); m.box(-64, F - 0.8, 58, 1.6, T - 0.8, T + 4.6, TILE);
  for (const a of [92.6, 77.6, 62.6, 47.6, 32.6, 17.6, 5, -7, -21.4, -35.8, -50.2, -64.6, -79, -92.2]) m.lathe(a, F + 0.75, [[0.5, -5], [0.5, T + 0.6], [0.05, T + 2.4]], FIN, { n: m.lod ? 6 : 10, smooth: true });
  const blue = { ink: "#2A4C86", glow: 1.1 };
  m.sign("대한항공", 52, F + 0.12, T + 0.4, 90, 8.4, { ...blue, most: 24 }); m.sign("KOREAN AIR", -68, F + 0.12, T + 0.6, 90, 6, { ...blue, most: 26 });
  if (near(m)) { taegeuk(m, 69, F + 0.2, T + 2.5, 90, 2.5, 0.7); taegeuk(m, -53.6, F + 0.2, T + 2.1, 90, 1.7, 0.7); }
  awning(m, [-10, F], [8, F], 7, 4.6, { thick: 0.7, skin: WHITE, posts: 2, light: 0.5 });
  // 지붕 위: 흰 기계실과 살을 댄 차양
  plant(m, T - 0.9, [[-72, 44, 20, 15, 4.4, TILE], [-46, 40, 16, 12, 3.4, "mgLgVent"], [-14, 46, 28, 17, 5, TILE], [16, 41, 18, 12, 3.4, "mgLgVent"], [44, 46, 20, 16, 4.6, TILE], [70, 41, 18, 12, 3.4, "mgLgVent"]]);
  if (!m.lod) for (let a = -86; a < 90; a += 11) m.lathe(a, 30.6, [[1.5, T - 0.8], [1.5, T + 0.6], [0.05, T + 0.9]], FIN, { n: 10 });
  // 양옆의 동: 옥상에 주황 산책길이 도는 잔디밭
  for (const [a0, a1, s] of [[-120.6, -92, -1], [92, 120, 1]]) {
    const ring = rect(a0, -59.6, a1, 31); m.ring(ring, -7, 0, TILE, { blank: true }); mass(m, ring, 0, W, "mgKalWall", { roof: "lawn", inside: TILE, side: (i) => (i === 0 ? { skin: "mgKalEnd" } : i === (s < 0 ? 1 : 3) ? { skin: TILE } : null) });
    if (m.lod) continue;
    const top = W - 1.02, loop = (p, q, r, t, dug) => { const o = rounded(p[0], p[1], q[0], q[1], r, 4).slice(0, -1).map(([a, b]) => [a, b]); m.cap(o, top + t, TRACK); m.cap(inset(o, 1.9), top + t + 0.05, dug); }, mid = (a0 + a1) / 2;
    if (s > 0) { loop([mid - 9, -52], [mid + 6, -16], 5, 0.05, "lawn"); loop([mid - 5, -6], [mid + 9, 24], 5, 0.05, "lawn"); m.cap([[mid + 2.6, -17.5], [mid + 6, -17.5], [mid - 0.6, -4.5], [mid - 4, -4.5]], top + 0.16, TRACK); m.cap([[mid - 7, -17.5], [mid - 3.6, -17.5], [mid + 5.4, -4.5], [mid + 2, -4.5]], top + 0.17, TRACK); }
    else { loop([mid - 10, -52], [mid - 1, 14], 4, 0.05, "lawn"); loop([mid - 8, 4], [mid + 10, 24], 5, 0.08, "lawn"); }
    m.box(mid - s * 9, -13, 7, 13, W - 1.2, W + 2.4, "mgKalTile", { roof: "mgKalDeck" });
  }
  // 격납고 지붕: 대각선 마루 둘이 가운데에서 만나는 접힌 판
  const [w, n, e, z] = [[-92, -53, 28.4], [-92, 28, 25.4], [92, 28, 25.4], [92, -53, 28.4]], [t1, t2] = [[-1, 28, 32.8], [-1, -53, 24.6]], N = m.lod ? 4 : 10, mixed = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  const fold = (from, foot, to, bow, skin) => { const ts = steps(0, 1, N).map((t) => Math.max(0.003, Math.min(0.997, t))), ridge = ts.map((t) => { const p = mixed(from, to, t), k = 4 * t * (1 - t) * bow; return [p[0] + k * 0.7, p[1] + k * 0.7, p[2]]; }), leg = ts.map((t) => (t < 0.5 ? mixed(from, foot, t * 2) : mixed(foot, to, t * 2 - 1))), units = ts.map((t) => t * 122); sheet(m, [leg, ...(m.lod > 1 ? [] : [leg.map((p, i) => { const q = mixed(p, ridge[i], 0.62); q[2] = p[2] + (ridge[i][2] - p[2]) * 0.36; return q; })]), ridge], skin, { units }); };
  fold(w, t2, t1, 0, "mgKalRoof"); fold(t1, n, w, 0, "mgKalRoof"); fold(t1, t2, z, 15, "mgKalRoof"); fold(z, e, t1, 15, "mgKalRoof");
  // 비행기가 드나드는 남서쪽의 큰 문
  m.ring(rect(-92, -57, 92, -52), -8, 0, TILE, { blank: true }); m.wall([-92, -57], [92, -57], 0, 20.4, "mgKalDoor"); m.box(0, -57.4, 184, 3.2, 20.4, 23.4, TILE); m.plate([[-92, -57, 23.4], [92, -57, 23.4], [92, -53, 24.6], [-92, -53, 24.6]], "asanSolar");
  m.plate([[-92, -53, 24.6], [t2[0], -53, 24.6], [-92, -53, 28.4]], TILE); m.plate([[t2[0], -53, 24.6], [92, -53, 24.6], [92, -53, 28.4]], TILE);
  if (near(m)) { for (const a of [-46, 46]) taegeuk(m, a, -57.12, 11, -90, 5.4, 0.35); m.sign("KOREAN AIR", 0, -57.1, 8.6, -90, 7, { ...blue, most: 34 }); }
  m.solid(rect(-120.6, -59.6, 120, 31), W); m.solid(main, T); for (const s of [-1, 1]) m.solid(knob(s), T);
}

// ── 국립항공박물관: 위로 벌어지는 둥근 몸을 기운 은빛 날개판이 두른다. 제트 엔진의 날을 본떴다. a는 동쪽, b는 북쪽
const AV_LOW = [[0, 6.5], [30, 7], [150, 7], [172, 7.8], [184, 9.4], [194, 11.6], [203, 12.6], [213, 12.3], [226, 10.2], [242, 6.6], [256, 3.2], [268, 1.4], [290, 1], [330, 2.4], [360, 6.5]], avR = (h) => 37 + 6.8 * Math.max(0, (h - 2) / 26) ** 1.5, avAt = (deg, r, h) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r, h];
export function aviation(m) {
  put(m, -16386.2, 5585.7, 0); m.base += m.foot(-52, 6);
  const floor = m.base, H = 26.8, low = (d) => graph(AV_LOW, ((d % 360) + 360) % 360), round = steps(0, 360, m.lod ? 36 : 72), part = (a, b, r, n = 12) => steps(a, b, n).map((d) => avAt(d, r, 0).slice(0, 2)), oval = (p, q, h, k = 40) => steps(0, 360, k).map((d) => [Math.cos((d * Math.PI) / 180) * p - 1.5, Math.sin((d * Math.PI) / 180) * q - 1.5, h]), GREY = paint("#B9BEC0", MADE.metal), SILVER = paint("#A3AAAE", MADE.metal);
  // 몸통의 검은 유리와 그 아래의 주황 판을 댄 받침
  sheet(m, [0, 0.4, 0.75, 1].map((f) => round.map((d) => { const h = low(d) + (H - low(d)) * f; return avAt(d, avR(h), h); })), "mgAvGlass", { closed: true, windows: true });
  const base = part(0, 360, 34.6, round.length - 1); m.bend(base, -6, (i) => low(round[i]) + 0.05, "mgAvBase");
  sheet(m, [round.map((d) => avAt(d, 34.6, low(d))), round.map((d) => avAt(d, avR(low(d)), low(d)))], "mgLgSoffit", { closed: true, dim: 0.2 });
  sheet(m, [round.map((d) => avAt(d, avR(low(d)) + 0.05, low(d) - 0.35)), round.map((d) => avAt(d, avR(low(d)) + 1.1, low(d) + 0.35)), round.map((d) => avAt(d, avR(low(d)) + 0.2, low(d) + 1.5))], GREY, { closed: true });
  // 띠가 솟은 남서쪽 아래: 비스듬한 맑은 유리와 낮아지는 주황 담
  if (near(m)) { const ds = steps(196, 262, 16); sheet(m, [ds.map((d) => avAt(d, 35, 0)), ds.map((d) => avAt(d, avR(low(d)) - 0.3, low(d) - 0.1))], "mgAvClear", { windows: true }); m.bend(part(178, 236, 35.6, 14), -5, (i) => graph([[178, 7.4], [196, 6.6], [236, 0.5]], 178 + (58 * i) / 14), "mgAvBase"); m.bend(part(154, 177, 34.75, 6), 0, 4.2, "hallGlass"); }
  // 기운 날개판 56장. 위쪽이 바깥에서 볼 때 오른쪽으로 간다
  const fs = m.lod ? [0, 0.5, 1] : [0, 0.33, 0.67, 1];
  for (let k = 0; k < 56; k++) {
    const edge = fs.map((f) => { const d = (k * 360) / 56 + 15 * f, h = low(d) + 0.9 + (H - 0.3 - low(d)) * f; return [d, h, avR(h), 2.5 + 1.5 * f]; });
    sheet(m, edge.map(([d, h, r, w]) => [avAt(d, r + 0.12, h), avAt(d + w, r + 0.95, h)]), SILVER);
    if (!m.lod) sheet(m, edge.map(([d, h, r, w]) => [avAt(d + w, r + 0.95, h), avAt(d + w + 0.05, r, h)]), SILVER, { dim: 0.45 });
  }
  m.lathe(0, 0, [[avR(H) - 0.4, H - 0.8], [avR(H) + 1.3, H - 0.1], [avR(H) + 1.2, H + 1.6], [avR(H) + 0.2, H + 2]], GREY, { n: round.length - 1 });
  // 지붕: 넓은 회색 고리, 북쪽의 태양광판 열 장, 타원으로 파인 하늘뜰과 둥근 천창
  const top = H + 1.9; sheet(m, [steps(0, 360, 40).map((d) => avAt(d, avR(H) + 0.3, top)), oval(31, 25.5, top - 0.7)], "mgAvRoof", { closed: true });
  sheet(m, [oval(31, 25.5, top - 0.7), oval(24.5, 18.6, top - 4)], "mgAvSeat", { closed: true }); m.cap(oval(24.5, 18.6, 0).slice(0, -1).map(([a, b]) => [a, b]), top - 4, "paving");
  if (near(m)) { m.cap([...steps(-60, 70, 12).map((d) => avAt(d, 1, 0)).map(([a, b]) => [a * 22 - 1.5, b * 16.6 - 1.5]), [4, 6], [8, -5]], top - 3.9, "lawn"); for (let i = 0; i < 10; i++) { const d = 47 + i * 11.6, [a, b] = avAt(d, 37.6, 0); m.box(a, b, 7.4, 5.8, top - 0.6, top + 0.35, "asanSolar", { turn: d }); } }
  m.lathe(-5, 0, [[6.4, top - 4.1], [6.4, top - 2.3], [5.4, top - 2], [0.05, top - 1.3]], near(m) ? "greenhouse" : GREY, { n: m.lod ? 12 : 24 });
  const pale = { ink: "#F1F2F0", glow: 2.4 }, [a1, b1] = avAt(187, 35.7, 0); m.sign("국립항공박물관", a1, b1, 3.2, 187, 2.2, { ...pale, most: 9 });
  if (!m.lod) { for (const d of [150, 170, 190, 215]) { const [a, b] = avAt(d, 42, 0); m.pool(a, b, 9, 0.55); } for (const d of steps(0, 345, 23)) m.spot(avAt(d + 1, avR(H) + 0.6, H - 1.6), "warm", { size: 0.8 }); }
  m.solid(circle(0, 0, 36.4, 24), top);
  if (near(m)) {
    // 바깥뜰: 엔진이 달린 여객기 날개, 흰 비행기, 이름 기둥
    const g = m.foot(-55, -12), wing = [[-47.2, 1.2], [-52.4, 3.2], [-62.6, -27.7], [-60.9, -28.3]]; m.prism([...wing].reverse().map((p) => p), g + 4.4, g + 5, WHITE, WHITE, { under: WHITE });
    for (const [a, b] of [[-52, -4], [-54, -4.8], [-55, -13], [-57, -13.8]]) m.column(a, b, 0.3, g - 1, g + 4.5, STEEL, { n: 8 });
    m.rod([-50.6, -11, g + 2.6], [-55.4, -9.2, g + 2.6], 1.5, paint("#2B4A8C", MADE.metal), { thin: 1.25 }); m.rod([-49.4, -11.5, g + 2.6], [-50.7, -11, g + 2.6], 1.42, STEEL, { thin: 1.52 }); m.rod([-55.4, -9.2, g + 2.6], [-58, -8.2, g + 2.6], 1.1, STEEL, { thin: 0.5 }); roundel(m, -49.5, -11.46, g + 2.6, -21, 1.36, paint("#33383C", MADE.metal));
    const f = m.foot(-7, -62); m.rod([-6.8, -55.4, f + 2.1], [-6.8, -66, f + 1.6], 0.5, WHITE, { thin: 0.95 }); m.rod([-6.8, -66, f + 1.6], [-6.8, -69.6, f + 1.5], 0.95, WHITE, { thin: 0.35 }); m.box(-6.8, -63.4, 15, 2.2, f + 1.15, f + 1.35, WHITE); m.box(-6.8, -56.2, 5, 1.2, f + 2.1, f + 2.25, WHITE); m.box(-6.8, -56, 0.16, 1.6, f + 2.2, f + 4, WHITE); for (const a of [-8.8, -4.8]) m.box(a, -63.2, 0.3, 0.7, f - 0.5, f + 1.2, STEEL);
    const p = m.foot(-36, -62); m.box(-36, -62, 2.4, 0.9, p - 1, p + 11, paint("#2C3134", MADE.metal), { turn: -45 }); [..."국립항공박물관"].forEach((c, i) => m.sign(c, -36.33, -62.33, p + 8.6 - i * 1.05, 225, 1.5, { ...pale, most: 1.6 }));
  }
  // 북동쪽에 붙은 낮은 관: 짙은 회색 비늘판을 가로로 두른 상자, 옥상은 뜰
  put(m, -16348.8, 5610.8, -45.47); m.base = floor;
  const wingRing = [[-38.4, -8], [30, -8], [36, 8], [30, 33.4], [-34.5, 33.4], [-38.4, 33.4]], DARKS = "mgAvDark"; m.ring(wingRing, -6, 0, DARKS, { blank: true });
  mass(m, wingRing, 0, 11, DARKS, { roof: "mgEwRoof", inside: DARKS, holes: { 3: [[6, 50, 1, 7.4, 0.8, "hallGlass"]], 5: [[27, 32, 0, 5, 0.6, "mgLgPlain"], [6, 24, 1.6, 3, 0.3, "mgLgRibbon"], [2, 34, 6.2, 7, 0.3, "mgLgRibbon"]] } });
  if (near(m)) { m.cap(rect(-30, 4, 10, 30), 10.1, "lawn"); m.cap(rect(-6, 0, 2, 32), 10.16, "paving"); m.box(20, 18, 8, 12, 9.8, 12.6, DARKS); }
  m.sign("국립항공박물관", -20, 33.5, 7.9, 90, 3.4, { ...pale, most: 18 }); m.sign("NATIONAL AVIATION MUSEUM OF KOREA", -20, 33.5, 7.3, 90, 1, { ...pale, most: 16 });
  m.solid(wingRing, 11);
}

// ── 한국공항공사: 옛 국내선 청사. 흰 격자에 갈색 창이 다섯 줄, 앞에는 흰 철골 차양이 길게 걸리고 지붕에 옛 관제탑이 섰다. a는 동쪽, 앞(+b)은 주차장이 있는 북쪽
export function kacoffice(m) {
  put(m, -17246.1, 6059.5, -0.19);
  level(m, -12, 74);
  const LIMEWHITE = "mgKacWhite", ROOF = "mgKacRoof", FRAME2 = paint("#DDDFDC", MADE.metal), main = rect(-74.5, 3, 49.3, 43.6), block = (ring, h, more) => { m.ring(ring, -7, 0, LIMEWHITE, { blank: true }); mass(m, ring, 0, h, "mgKacSide", { roof: ROOF, inside: LIMEWHITE, ...more }); };
  m.ring(main, -7, 0, LIMEWHITE, { blank: true }); m.wall([49.3, 41.6], [-74.5, 41.6], 0, 5.8, "hallGlass"); m.cap(rect(-74.5, 41.6, 49.3, 43.6), 5.8, LIMEWHITE, { down: true, dim: 0.3 });
  m.wall([49.3, 43.6], [-74.5, 43.6], 5.8, 24, "mgKacWall", { m: 5 }); m.wall([49.3, 43.6], [-74.5, 43.6], 24, 27, LIMEWHITE);
  for (const [p, q] of [[[49.3, 3], [49.3, 43.6]], [[-74.5, 43.6], [-74.5, 3]], [[-74.5, 3], [49.3, 3]]]) m.wall(p, q, 0, 27, LIMEWHITE);
  m.cap(main, 26, ROOF); if (near(m)) { const w = [...main].reverse(); w.forEach((p, i) => m.wall(p, w[(i + 1) % 4], 26, 27, LIMEWHITE)); }
  if (!m.lod) for (let a = -71; a < 49; a += 13.4) m.box(a, 42.8, 0.9, 1, -1, 5.8, LIMEWHITE, { roof: null });
  block(rect(-97.9, 0.8, -74.5, 40.8), 21); block(rect(-136, 3, -97.9, 40.8), 16, { roof: "mgLgRoof" }); block(rect(49.3, 6.4, 116, 37.9), 21); block(rect(-97.4, -39, 75.9, 3), 21.6); block(rect(-0.4, -56, 61.1, -39), 14); block(rect(75.9, -38.6, 116, 6.4), 19, { roof: "mgLgBrown" }); m.box(118, -16, 4, 44, -5, 12.6, LIMEWHITE, { roof: "mgLgRoof" }); m.box(-86, 42.4, 23, 3.4, 4.2, 5, FRAME2);
  m.box(-12, 8, 25, 50, 21, 29, LIMEWHITE, { roof: ROOF }); m.vault([80, 11], [116, 11], 9, 20.4, 3.6, FRAME2, { n: m.lod ? 5 : 10, ends: FRAME2 });
  plant(m, 20.8, [[68, 24, 9, 24, 3.4, "mgKacBlue"], [98, 27, 18, 9, 3, "mgLgPlain"], [-88, 20, 9, 14, 4, "mgLgVent"], [70, -20, 9, 32, 3, "mgKacBlue"], [-50, -28, 34, 10, 2.4, "mgLgVent"], [98, -16, 7, 10, 2.4, "mgLgPlain"]]);
  // 옛 관제탑
  m.box(-33, -5, 12, 10, 20, 45, LIMEWHITE, { roof: null }); if (near(m)) for (const b of [-10.1, 0.1]) m.box(-33, b, 3, 0.3, 27, 44, "mgLgRibbon", { roof: null });
  const cab = rect(-41, -11.5, -25, 1.5), wide = rect(-42.4, -12.9, -23.6, 2.9); m.prism(rect(-42, -12.5, -16, 2.5), 45, 46.2, FRAME2, FRAME2, { under: FRAME2 }); cab.forEach((p, i) => m.plate([[...p, 46.2], [...cab[(i + 1) % 4], 46.2], [...wide[(i + 1) % 4], 50], [...wide[i], 50]], "mgKacCab")); m.prism(rect(-43, -13.5, -23, 3.5), 50, 51.2, FRAME2, "mgKacBlue", { under: FRAME2 });
  m.lathe(-19, -5, [[1.6, 46.2], [2.6, 47.2], [4.1, 49.4], [4.4, 51], [3.9, 53], [2.4, 54.6], [0.05, 55.2]], FRAME2, { n: m.lod ? 8 : 16, smooth: true }); m.spot([-33, -5, 53], "red", { size: 1.4, blink: 2.4 });
  if (near(m)) {
    // 차를 대는 길 위의 철골 차양
    const [a0, a1, b0, b1, lo, hi] = [-70, 46, 44.4, 52.4, 5.4, 7.6], n = 28, at = (i) => a0 + ((a1 - a0) * i) / n; m.cap(rect(a0, b0, a1, b1), hi + 0.1, FRAME2); m.cap(rect(a0, b0, a1, b1), hi, FRAME2, { down: true, dim: 0.2 });
    for (const [b, h] of [[b1, lo], [b1, hi], [b0 + 0.6, lo]]) m.rod([a0, b, h], [a1, b, h], 0.16, FRAME2, { sides: 4 });
    for (let i = 0; i < n; i++) { const c = (at(i) + at(i + 1)) / 2; if (!m.lod) { m.rod([at(i), b1, hi], [c, b1, lo], 0.1, FRAME2, { sides: 3 }); m.rod([c, b1, lo], [at(i + 1), b1, hi], 0.1, FRAME2, { sides: 3 }); m.rod([c, b1, lo], [c, b0 + 0.6, lo], 0.09, FRAME2, { sides: 3 }); } }
    for (const i of [1, 7, 14, 21, 27]) m.column(at(i), b1 - 1.4, 0.3, -2, lo, FRAME2, { n: 10 });
    if (!m.lod) for (let a = -60; a < 46; a += 24) m.pool(a, 49, 10, 0.55);
  }
  m.sign("KAC", 14.6, 43.75, 24.15, 90, 5, { ink: "#7E2433", glow: 1.4, most: 11 }); m.sign("한국공항공사", -2.6, 43.75, 24.15, 90, 5, { ink: "#4C5B6C", glow: 1.2, most: 26 }); m.sign("KAC 한국공항공사", -12, 52.6, 7.9, 90, 2, { ink: "#7E2433", glow: 1.2, most: 12 });
  m.solid(rect(-136, 0.8, 116, 43.6), 26); m.solid(rect(-97.4, -39, 116, 0.8), 20); m.solid(rect(-0.4, -56, 61.1, -39), 14);
}

// ── 겸재정선미술관: 궁산 기슭의 흰 상자. 좁고 긴 창이 세 줄로 서고, 남서쪽에 흰 문틀 모양의 현관이 나왔다. a는 남쪽, 앞(-b)은 서쪽
export function gyeomjae(m) {
  put(m, -13736, 7315.5, -78.62);
  level(m, 11, -24);
  const PANEL = "mgGyPanel", TIMBER = paint("#6A5F54", MADE.wood), body = [[-15.5, -13.6], [15.4, -13.6], [15.5, 14], [-15.4, 14]], T = 12, hall = rect(7, -21.2, 15.4, -13.6), DIM = paint("#3B4144", MADE.metal);
  m.ring(body, -4, 0, PANEL, { blank: true }); mass(m, body, 0, T - 1.6, "mgGyWall", { roof: null, m: 3 }); m.ring(body, T - 1.6, T, PANEL, { blank: true }); m.cap(body, T - 0.5, "deckRoof");
  if (near(m)) {
    m.ring(inset(body, 0.35), T, T + 1, "mgGyRail"); m.cap(rect(-12, -9, 9, 4), T - 0.42, "mgLgBrown"); plant(m, T - 0.5, [[9, 9, 9, 6, 1.6, "mgLgPlain"], [-6, 9, 13, 5, 1.8, "mgLgVent"], [0, 1, 1.4, 9, 0.8, "mgLgPlain"]]);
    // 현수막: 살구색 바탕, 흰 띠, 폭포 그림
    m.box(9.9, -13.75, 9.8, 0.2, 7.2, 11.5, DIM); for (const [a, w, hue] of [[7.5, 4.8, "#BE9086"], [11.1, 2.4, "#DAD6CC"], [13.5, 2.4, "#6D5646"]]) m.box(a, -13.88, w, 0.08, 7.35, 11.35, paint(hue, MADE.stone));
    m.sign("겸재정선미술관", 7.5, -13.94, 9.7, -90, 1, { ink: "#F3EEE8", glow: 0.7, most: 4.2 }); m.sign("진경산수화", 7.5, -13.94, 8.5, -90, 0.9, { ink: "#F3EEE8", glow: 0.7, most: 4.2 }); [..."특별전"].forEach((c, i) => m.sign(c, 11.1, -13.94, 10 - i * 0.95, -90, 1.2, { ink: "#33302C", glow: 0.4, most: 1.4 }));
  }
  // 현관: 흰 돌판으로 짠 문틀에 유리를 안쪽으로 들이고, 비스듬한 유리 차양을 걸었다
  m.ring(hall, -4, 0, PANEL, { blank: true }); mass(m, hall, 0, 6.6, PANEL, { roof: "mgLgPlain", inside: PANEL, lip: 0.4, holes: { 0: [[0.7, 6.9, 0, 4.7, 1.1, "door"]], 3: [[1.6, 5.6, 0, 4.7, 0.3, "mgGyRail"]] } });
  if (near(m)) {
    m.plate([[6.4, -21.3, 4.75], [6.4, -23.3, 4.98], [16.4, -23.3, 4.98], [16.4, -21.3, 4.75]], "mgGyGlass", { both: true }); for (const a of [7.6, 10.2, 12.8, 15.2]) m.rod([a, -21.2, 4.3], [a, -23.2, 4.88], 0.08, STEEL, { sides: 6 });
    m.box(14.65, -21.32, 0.75, 0.12, 0.9, 4.3, DIM); [..."겸재정선미술관"].forEach((c, i) => m.sign(c, 14.65, -21.4, 3.66 - i * 0.45, -90, 0.86, { ink: "#F2F2EE", glow: 1.4, most: 0.7 }));
    const g = Math.max(0, m.foot(-1.4, -18.4)); m.prism(rect(-9, -24, 6.4, -13.6), -3, g + 0.1, TIMBER); m.box(-1.4, -18.4, 11.6, 3, g - 0.5, g + 1.3, TIMBER, { roof: "lawn" });
    for (const a of [-4.4, 1.2]) m.tree(a, -18.4, 4.4, 3, g + 1.25);
    if (!m.lod) m.pool(11, -24, 7, 0.6);
  }
  m.sign("겸재정선미술관", -3.4, -13.65, T - 1.45, -90, 2.4, { ink: "#2D3133", glow: 0.9, most: 12 });
  m.solid(body, T); m.solid(hall, 6.6); m.solid(rect(-7.2, -19.9, 4.4, -16.9), Math.max(0, m.foot(-1.4, -18.4)) + 1.3);
}
