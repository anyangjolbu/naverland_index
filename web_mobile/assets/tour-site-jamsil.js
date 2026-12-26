// 잠실의 롯데 단지: 롯데월드타워, 롯데월드몰, 롯데월드 어드벤처, 롯데호텔 월드, 롯데백화점 잠실점, 샤롯데씨어터.
// 윤곽은 건축물대장의 도형이고, 층과 꼭대기의 모양은 거리와 하늘에서 찍은 사진의 비율로 재었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae1";
import { awning, BLACK, DARK, helipad, inset, long, mix, out, plant, roll, rounded, sheet, shift, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae1";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae1";

const RED = paint("#C3202B", 0.3), SILVER = paint("#C9CED0", MADE.metal), PINK = paint("#C8474A", 0.12), STONE = paint("#C9B697", MADE.stone), LIGHT = paint("#E9E5DC", MADE.stone);
const lid = (m, ring, h, tall, skin, roof = "roof") => { m.cap(ring, h - tall, roof); if (m.lod < 2) ring.forEach((a, i) => m.wall(ring[(i + 1) % ring.length], a, h - tall, h, skin, { blank: true })); };
// 자리의 줄 따라 잰 길이
const along = (row) => row.reduce((s, p, j) => (s.push(j ? s[j - 1] + long(row[j - 1], p) : 0), s), []);

// ── 롯데월드타워(555 m, 123층): 네 면이 활처럼 부풀고 위로 갈수록 좁아지는 유리 탑. 서북과 동남의 두 모서리에 난 틈이 꼭대기에서 벌어진다 ──
export function tower(m) {
  m.frame(9593.7, 690.5, 0.9278, 0.373, 0, 0.31);
  const H = 555, F = 12, wide = (h) => { const t = h / H; return 1 - 0.1 * t - 0.56 * t ** 3; };
  const E = [[35.7, 0], [35.5, 10], [34.8, 16.5], [33.6, 22], [31.6, 26.4], [29.2, 29.2], [26.4, 31.6], [22, 33.6], [16.5, 34.8], [10, 35.5]], spin = ([a, b], q) => [[a, b], [-b, a], [-a, -b], [b, -a]][q % 4];
  const ring = [0, 1, 2, 3].flatMap((q) => E.map((p) => spin(p, q))), pick = m.lod > 1 ? (i) => i % 5 === 0 : m.lod ? (i) => i % 5 !== 1 : () => true;
  const shells = [15, 35].map((from) => { const l = Array.from({ length: 21 }, (_, i) => i).filter((i) => pick(i)).map((i) => ring[(from + i) % 40]); l[0] = mix(ring[from], ring[from + 1], 0.42); l[l.length - 1] = mix(ring[(from + 20) % 40], ring[(from + 19) % 40], 0.42); return l; });
  const at = (p, h, off = 0) => { const w = wide(h), l = Math.hypot(...p); return [p[0] * (w - off / l), p[1] * (w - off / l), h]; }, step = [22, 46, 90][m.lod];
  const rows = (line, low, high, off) => { const n = Math.max(1, Math.round((high - low) / step)); return Array.from({ length: n + 1 }, (_, i) => line.map((p) => at(p, low + ((high - low) * i) / n, off))); };
  // 층의 묶음 사이마다 기계층의 짙은 띠가 지난다
  const bands = m.lod > 1 ? [[0, 500, "lwtGlass"]] : [[F, 90, "lwtGlass"], [90, 95, "lwtBelt"], [95, 168, "lwtGlass"], [168, 173, "lwtBelt"], [173, 312, "lwtGlass"], [312, 317, "lwtBelt"], [317, 428, "lwtGlass"], [428, 433, "lwtBelt"], [433, 500, "lwtGlass"]];
  for (const line of shells) {
    const base = along(line);
    for (const [low, high, skin] of bands) { const k = wide(low), glass = skin === "lwtGlass"; sheet(m, rows(line, low, high, glass ? 0 : 0.35), skin, { units: base.map((u) => u * k), windows: glass }); }
    // 꼭대기: 두 겹의 유리판이 모서리 쪽으로 낮아지며 벌어진다. 안쪽에는 빗살 뼈대
    const n = line.length - 1, top = (i) => H - 15 * Math.abs((2 * i) / n - 1) ** 3, rise = [0, 0.3, 0.62, 1], slip = (i, t) => { const g = (t ** 1.3 * 1.7 * n) / 20, x = g + (i / n) * (n - 2 * g), k = Math.min(n - 1, Math.floor(x)); return mix(line[k], line[k + 1], x - k); }, crown = rise.map((t) => line.map((p, i) => at(slip(i, t), 500 + (top(i) - 500) * t)));
    sheet(m, crown, "lwtGlass", { units: base.map((u) => u * wide(500)), windows: true });
    sheet(m, crown.map((r) => [...r].reverse()), "lwtBelt", { dim: 0.2 });
    if (m.lod < 2) { const edge = crown[3]; for (let i = 0; i < n; i++) m.rod(edge[i], edge[i + 1], 0.55, SILVER, { sides: 4 }); for (let i = 0; i + 2 <= n; i += 2) { m.rod(at(line[i], 500, 1), at(slip(i + 2, 1), top(i + 2) - 1, 1), 0.3, SILVER, { sides: 4 }); m.rod(at(line[i + 2], 500, 1), at(slip(i, 1), top(i) - 1, 1), 0.3, SILVER, { sides: 4 }); } }
    for (let i = 0; i < n; i++) m.line(crown[3][i], crown[3][i + 1], "white", { width: m.lod ? 3 : 1.4 });
    // 틈의 양쪽에 선 날
    if (m.lod < 2) for (const e of [0, n]) { const p = line[e], levels = [F, 120, 240, 360, 450, 500]; for (let i = 0; i + 1 < levels.length; i++) { const [a, b, c, d] = [at(p, levels[i]), at(p, levels[i], -0.9), at(p, levels[i + 1], -0.9), at(p, levels[i + 1])]; m.plate([a, b, c, d], SILVER, { both: true }); } }
  }
  if (m.lod < 2) for (const i of [0, 1]) { const p = shells[i][shells[i].length - 1], q = shells[1 - i][0]; sheet(m, rows([p, q], F, 500, 1.6), "lwtSeam", { windows: true }); const lit = rows([mix(p, q, 0.5)], F, 520, 0.4).map(([x]) => x); for (let k = 0; k + 1 < lit.length; k++) m.line(lit[k], lit[k + 1], "white", { width: 0.9 }); }
  const roof = ring.filter((_, i) => i % (m.lod ? 5 : 2) === 0); m.cap(roof.map((p) => at(p, 500).slice(0, 2)), 500, "roof"); if (m.lod < 2) m.box(0, 0, 14, 14, 500, 516, "lwtBelt", { roof: "roof" });
  // 아래: 유리 로비를 두른 굵은 기둥과 처마
  const foot = m.lod > 1 ? null : ring.filter((_, i) => m.lod < 1 || i % 5 !== 1);
  if (foot) {
    m.plinth(inset(foot, 2.6), "icStone", 3); m.bend(inset(foot, 2.6), 0, F, "hallGlass", { closed: true, v: 0 }); m.cap(foot, F, WHITE, { down: true, dim: 0.25 });
    for (let q = 0; q < 4; q++) for (const b of [-20, -10, 0, 10, 20]) { const [a, c] = spin([34 - Math.abs(b) * 0.05, b], q); m.box(a, c, 1.5, 1.5, 0, F, SILVER); }
    m.bend(ring.map((p) => at(p, F, -0.7).slice(0, 2)), F - 0.6, F + 0.7, SILVER, { closed: true });
  }
  if (!m.lod) { for (let q = 0; q < 4; q++) { const [a, b] = spin([35.8, 0], q), [c, d] = spin([35.8, 9], q), [e, f] = spin([35.8, -9], q); awning(m, [e, f], [c, d], 5, 6.2, { posts: 2, light: 1, skin: SILVER }); m.pool(a * 1.25, b * 1.25, 24, 0.9); } }
  m.sign("LOTTE WORLD TOWER", 0, -36, 8.2, 270, 1.7, { most: 24 }); m.sign("LOTTE WORLD TOWER", -36, 0, 8.2, 180, 1.7, { most: 24 });
  m.solid(ring.filter((_, i) => i % 2 === 0), 500);
}

// ── 롯데월드몰: 지붕이 앞으로 말려 내려온 은빛 콘서트홀, 배흘림한 둥근 네모의 상자, 큰길 쪽의 긴 유리 건물 ──
export function mall(m) {
  m.frame(9741.7, 823.3, 0.9204, 0.391, 0.1, 0.44);
  const W = -65, S = -57.5, N = 12, E = 18, T = 62, n = [6, 4, 2][m.lod], path = rounded(W, S, E, N, 26, n, true), turn = [6, 4, 2][m.lod], curl = Array.from({ length: turn + 1 }, (_, i) => { const t = (i / turn) * (Math.PI / 2); return [20 * (1 - Math.cos(t)), 46 + 16 * Math.sin(t)]; });
  const line = path.map(([a, b]) => [a, b]), shell = roll(path, [[0, 36], ...curl]), last = shell[shell.length - 1];
  m.plinth(line, "icStone", 3);
  m.bend(line, 0, 6.4, "hallGlass", { v: 0 }); m.bend(line, 6.4, 28, "mallClay"); m.bend(line, 28, 36, "mallStrip", { v: 0 });
  sheet(m, shell, "mallShell"); m.cap(last.map(([a, b]) => [a, b]), T, "ssRoof"); if (m.lod < 2) { m.cap(circle(-24, -23, 30, 28, 17), T + 0.15, "deckRoof"); m.bend(circle(-24, -23, 30, 28, 17), T, T + 1.2, "louver", { closed: true }); }
  m.wall([W, N], [W, S], 0, 36, "mallGlass", { v: 0 }); m.plate([[W, N, 36], [W, S, 36], ...curl.map(([d, h]) => [W, S + d, h]), ...[...curl].reverse().map(([d, h]) => [W, N - d, h])], "mallDark");
  if (m.lod < 2) { // 말린 지붕의 두꺼운 테와 반달 창
    const lip = [[S, 36], ...curl.map(([d, h]) => [S + d, h])]; for (let i = 0; i + 1 < lip.length; i++) { const [b, h] = lip[i], [c, k] = lip[i + 1]; m.rod([W, b, h], [W, c, k], 0.7, SILVER, { sides: 5 }); }
    const moon = arc(-17, 36.6, 11, 0, 180, 18); m.plate(moon.map(([a, h]) => [a, S - 0.12, h]), "mallDark"); for (let i = 0; i < 18; i++) m.rod([moon[i][0], S - 0.2, moon[i][1]], [moon[i + 1][0], S - 0.2, moon[i + 1][1]], 0.45, WHITE, { sides: 4 });
    for (const [a, c, h, k] of [[-62, -41, 17, 26.4], [-26, 0, 15, 24.6], [-45, -24, 7.4, 14.6]]) { m.wall([a, S - 0.3], [c, S - 0.3], h, k, "mallBrick"); m.box((a + c) / 2, S - 0.14, c - a, 0.28, h, k, "mallBrick"); }
  }
  // 동쪽 상자: 가운데가 부푼 벽에 크고 작은 은빛 판
  const box = rounded(31, -54, 101.5, 47, 23, m.lod > 1 ? 2 : 6), G = 60, swell = [[2.2, 7], [0.6, 20], [0, 32], [0.8, 46], [3, G]], loop = roll(box, m.lod > 1 ? [swell[0], swell[2], swell[4]] : swell), ring = loop[loop.length - 1].slice(0, -1).map(([a, b]) => [a, b]), floor = roll(box, [[3.4, 0]])[0].slice(0, -1).map(([a, b]) => [a, b]);
  sheet(m, loop, "mallPanel", { closed: true }); m.bend(floor, 0, 7, "hallGlass", { closed: true, v: 0 }); m.plinth(floor, "icStone", 3); m.cap(loop[0].slice(0, -1).map(([a, b]) => [a, b]), 7, WHITE, { down: true, dim: 0.3 }); lid(m, ring, G, 1.6, "mallPanel");
  if (m.lod < 2) { m.plate([[52, -53.9, 7.4], [66, -53.9, 7.4], [66, -54.1, 24], [52, -54.1, 24]], "mallGlass"); m.plate([[43, -54.2, 27], [50, -54.2, 27], [50, -54.15, 33], [43, -54.15, 33]], "mallDark"); m.plate([[63, -54.2, 36], [69, -54.2, 36], [69, -54, 40], [63, -54, 40]], "mallDark"); plant(m, G - 1.6, [[66, 6, 40, 46, 3.4], [62, -28, 30, 14, 2.6]]); }
  // 사이를 잇는 유리와 큰길 쪽 긴 채
  m.block(rect(8, -36, 40, 30), 0, 44, "mallGlass", "deckRoof", 0.6); const row = rect(-120.5, 10, 32, 49), low = [[-120.5, 10], [-111, 8.2], [-98, 2.6], [-86.2, -5.5], [-76.5, -16.3], [-68.7, -31.2], [-65, -49], [-65, 10]];
  m.block(low, 0, 20, "mallGlass", "deckRoof", 0.8); m.ring(row, 0, 6.4, "hallGlass", { v: 0 }); m.plinth(row, "icStone", 3); m.ring(row, 6.4, 47, "mallGlass", (i) => (i === 2 ? { skin: "mallClay" } : { v: 0 })); lid(m, row, 47, 1, "mallGlass", "deckRoof");
  if (m.lod < 2) { for (let k = 0; k < 6; k++) { const a = 20 - k * 24; m.box(a, 49.5, 9, 1.4, 10, 43, k % 2 ? "mallStrip" : "mallBrick"); } for (let k = 0; k < 9; k++) m.box(-108 + k * 15.4, 22, 13, 15, 46, 47.6, "mallDark"); }
  const logo = (a, b, h, face, s) => { m.sign("LOTTE WORLD MALL", a, b, h, face, s, { most: s * 9.5, ink: "#C8102E", glow: 2.6 }); }; logo(76, -54.6, 45, 270, 2.6); logo(66, 47.4, 48, 90, 3.6); logo(-60, 49.6, 40.5, 90, 3.2); logo(101.8, 0, 46, 0, 3.4);
  if (!m.lod) { awning(m, [-50, S], [-20, S], 4.5, 5.6, { posts: 5, light: 1, skin: SILVER }); awning(m, [-20, 49], [-60, 49], 4.5, 5.6, { posts: 4, light: 1, skin: SILVER }); for (let a = -56; a < 8; a += 16) m.wash([a, S - 0.4], [a + 12, S - 0.4], 0, 24, "warm", { power: 0.5 }); m.rim(last.map(([a, b]) => [a, b]), T + 0.4, "white", { width: 0.5 }, false); }
  m.solid(line, T); m.solid(floor, G); m.solid(row, 47); m.solid(low, 20); m.solid(rect(8, -36, 40, 30), 44);
}

// ── 에비뉴엘 월드타워점: 타워를 감싸고 도는 활 모양의 채. 바깥벽은 접은 종이 같은 흰 판이 물결친다 ──
export function avenuel(m) {
  m.frame(9531.1, 725.3, 0.9186, 0.3953, 0, 0.58);
  const ring = [[-45.7, -75.1], [-0.6, -67.6], [8, -65.4], [8.5, -43.4], [11.2, -25.1], [14.2, -5.1], [26.2, 3], [35, 8.2], [55.5, 15.2], [74.8, 17.5], [79.9, 54.9], [9.6, 54.9], [-0.7, 53.5], [-10.6, 50.3], [-21.2, 45.1], [-31.5, 36.8], [-42, 23.5], [-49.8, 10.8], [-53.4, -0.9], [-54.8, -16.1], [-53.8, -28]], H = 47, U = 60, wave = (i) => i >= 10;
  m.plinth(ring, "icStone", 3);
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = long(a, b);
    if (!wave(i)) { m.wall(a, b, 0, 6, "hallGlass", { v: 0 }); m.wall(a, b, 6, H, i < 2 ? "aveGlass" : "mallGlass", { v: 0 }); return; }
    m.wall(a, b, 0, 7, "aveShop", { v: 0 }); const cols = Math.max(1, Math.round(l / 8.6)), rows = 5, tall = (H - 7) / rows;
    if (m.lod > 0) { m.wall(a, b, 7, H, "avePanel"); return; }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const p = mix(a, b, c / cols), q = mix(a, b, (c + 1) / cols), h = 7 + r * tall, k = h + tall, tip = [...shift(mix(p, q, (r + c) % 2 ? 0.34 : 0.66), out(a, b, 1.1)), h + tall * ((r + c) % 2 ? 0.62 : 0.38)], A = [...p, h], B = [...q, h], C = [...q, k], D = [...p, k]; for (const [s, t] of [[A, B], [B, C], [C, D], [D, A]]) m.plate([s, t, tip], "avePanel"); } });
  lid(m, ring, H, 1, "avePanel", "deckRoof");
  const crown = [[-43, -73], [-1, -66], [6, -46], [7, -24], [-14, -20], [-10, 10], [6, 30], [-4, 44], [-18, 38], [-34, 22], [-43, 4], [-46, -16]]; m.ring(crown, H - 1, U, "mallPanel"); lid(m, crown, U, 1, "mallPanel"); plant(m, H - 1, [[48, 34, 44, 20, 5], [18, 34, 12, 18, 4]]);
  // 남쪽 끝: 흰 틀을 두른 검은 유리
  const [a, b] = ring; m.wall(shift(a, out(a, b, 0.4)), shift(b, out(a, b, 0.4)), H - 2, U, "avePanel", { blank: true }); const f = shift(mix(a, b, 0.86), out(a, b, 0.5)), g = shift(b, out(a, b, 0.5)); m.prism([shift(mix(a, b, 0.86), out(a, b, -1)), f, g, shift(b, out(a, b, -1))], 0, H - 2, WHITE);
  const c = mix(a, b, 0.5), turn = (Math.atan2(...[...out(a, b, 1)].reverse()) * 180) / Math.PI; m.sign("LOTTE WORLD MALL", c[0] + 0.1, c[1] - 0.6, U - 7, turn, 3.8, { most: 36, ink: "#C8102E", glow: 2.6 });
  m.sign("AVENUEL", -26, 42.4, H + 1.4, 128, 4, { most: 26, ink: "#ECECEA" }); m.sign("LOTTE WORLD TOWER & MALL", 44, 55.1, H - 6, 90, 3, { most: 44, ink: "#C8102E" });
  if (!m.lod) { for (let i = 11; i < ring.length; i++) m.wash(shift(ring[i], out(ring[i], ring[(i + 1) % ring.length], 1.2)), shift(ring[(i + 1) % ring.length], out(ring[i], ring[(i + 1) % ring.length], 1.2)), 6, 34, "white", { power: 0.55 }); awning(m, ring[11], ring[12], 3.5, 5.6, { light: 1 }); m.pool(-46, 26, 22, 0.8); }
  m.solid(ring, H);
}

// ── 롯데월드 어드벤처: 흰 벽에 붉은 세로창과 튤립 무늬, 분홍빛 지붕 한가운데에 길쭉한 유리 지붕 ──
const STROKE = { L: [[0, 0, 0.26, 1], [0.26, 0, 1, 0.2]], O: [[0, 0.1, 0.26, 0.9], [0.74, 0.1, 1, 0.9], [0.1, 0, 0.9, 0.2], [0.1, 0.8, 0.9, 1]], T: [[0, 0.8, 1, 1], [0.37, 0, 0.63, 0.8]], E: [[0, 0, 0.26, 1], [0.26, 0, 1, 0.2], [0.26, 0.41, 0.88, 0.6], [0.26, 0.8, 1, 1]], W: [[0, 0.12, 0.2, 1], [0.8, 0.12, 1, 1], [0.4, 0.12, 0.6, 0.8], [0.06, 0, 0.94, 0.18]], R: [[0, 0, 0.26, 1], [0.26, 0.8, 0.92, 1], [0.74, 0.5, 1, 0.92], [0.26, 0.38, 0.9, 0.56], [0.66, 0, 0.94, 0.4]], D: [[0, 0, 0.26, 1], [0.26, 0, 0.88, 0.2], [0.26, 0.8, 0.88, 1], [0.74, 0.12, 1, 0.88]] };
// 지붕에 쓴 글씨. turn -1이면 거꾸로
function painted(m, text, a, b, h, tall, skin, turn = 1) {
  const step = tall * 0.92, wide = tall * 0.7, from = -((text.length - 1) * step) / 2 - wide / 2;
  [...text].forEach((c, i) => { for (const [x0, y0, x1, y1] of STROKE[c] || []) { const p = (x, y) => [a + turn * (from + i * step + x * wide), b + turn * (y - 0.5) * tall], q = [p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1)]; m.cap(q, h, skin); } });
}
export function adventure(m) {
  m.frame(9198.1, 525.2, 0.9524, 0.3048, 2.5, 0.27);
  const ring = [[-97.2, 79.6], [-131.7, 79.6], [-131.9, 40.7], [-127.3, 4], [-127.3, -52.9], [-110.6, -53.1], [-110.6, -63.6], [-71.5, -63.8], [-71.6, -73.4], [-32.6, -73.4], [-32.6, -83.1], [7, -83.1], [7, -93.4], [46.3, -93.4], [46.3, -97.2], [78.2, -97.3], [89, -75], [100.5, -60.6], [112.1, -49.8], [123.9, -42.8], [141.9, -35.2], [140.2, 4.1], [141.9, 17.9], [91.7, 69], [91.5, 79.6]], H = 30;
  m.plinth(ring, "lwWall", 5); m.ring(ring, 0, H, "lwWall"); m.cap(ring, H - 1.2, "lwRoof"); if (m.lod < 2) ring.forEach((a, i) => m.wall(ring[(i + 1) % ring.length], a, H - 1.2, H, "lwWall"));
  if (m.lod < 2) ring.forEach((a, i) => { // 붉은 세로창과 그 위의 튤립
    const b = ring[(i + 1) % ring.length], l = long(a, b); if (i < 4 || i > 20 || (l < 16 && i < 15)) return;
    const k = Math.max(1, Math.round(l / 7.9)), d = out(a, b, 0.14), e = out(a, b, 0.2), at = (s, o) => shift(mix(a, b, s / l), o);
    for (let j = 0; j < k; j++) { const s = ((j + 0.5) * l) / k; m.wall(at(s - 1.05, d), at(s + 1.05, d), 1, 21.6, RED); m.wall(at(s - 0.55, e), at(s + 0.55, e), 1.4, 21, "lwSlit", { v: 0 });
      for (const t of [-1, 1]) { const P = [[0.15, 23], [1.1, 23], [2.7, 26.6], [0.15, 26.6]].map(([x, h]) => [s + t * x, h]); m.plate((t > 0 ? P : P.reverse()).map(([x, h]) => [...at(x, d), h]), RED); } } });
  // 유리 지붕
  const n = m.lod > 1 ? 4 : m.lod ? 6 : 10, end = (a, from) => Array.from({ length: n + 1 }, (_, i) => { const t = ((from + (180 * i) / n) * Math.PI) / 180; return [a + Math.cos(t) * 32, 20.4 + Math.sin(t) * 32, Math.cos(t), Math.sin(t)]; }), oval = [...end(66, -90), ...end(-66, 90)]; oval.push(oval[0]);
  const turns = m.lod > 1 ? 3 : 6, dome = Array.from({ length: turns + 1 }, (_, i) => { const t = (i / turns) * (Math.PI / 2) * 0.985; return [32 * (1 - Math.cos(t)), H - 1 + 14 * Math.sin(t)]; }), glass = roll(oval, dome);
  sheet(m, glass, "lwVault", { closed: true }); m.bend(oval.slice(0, -1).map(([a, b, x, y]) => [a + x, b + y]), H - 1.2, H, WHITE, { closed: true }); if (m.lod < 2) m.rod([-66, 20.4, H + 13.2], [66, 20.4, H + 13.2], 0.7, STEEL, { sides: 4 });
  if (m.lod < 2) { painted(m, "LOTTE WORLD", 4, 64, H - 1.1, 12.4, PINK); painted(m, "LOTTE WORLD", -8, -34, H - 1.1, 12.4, PINK, -1); }
  // 호수 쪽 지붕 끝에 세운 간판
  m.sign("LOTTE WORLD", 0, -64.6, H + 1.6, 270, 7.4, { most: 56, ink: "#D2222D", glow: 4 }); m.sign("LOTTE WORLD", 0, -62.4, H + 1.6, 90, 7.4, { most: 56, ink: "#D2222D", glow: 2 });
  if (m.lod < 2) { for (let a = -28; a <= 28; a += 7) for (const b of [-63.4, -60]) m.rod([a, b, H - 1], [a, b, H + 9.6], 0.14, WHITE, { sides: 4 }); for (const h of [H + 0.6, H + 5, H + 9.6]) for (const b of [-63.4, -60]) m.rod([-28, b, h], [28, b, h], 0.12, WHITE, { sides: 4 }); plant(m, H - 1.2, [[-118, 60, 14, 26, 4], [112, 40, 10, 8, 3]]); }
  // 매직아일랜드로 가는 다리의 입구
  if (m.lod < 2) { m.vault([89, -93], [104, -126], 9, 7, 4.6, "clear", { ends: "clear" }); m.prism([[84.9, -94.8], [99.9, -127.8], [108.1, -124.2], [93.1, -91.2]], 6, 7, WHITE, WHITE, { under: WHITE }); for (const t of [0.35, 0.95]) for (const s of [-3.4, 3.4]) m.column(89 + 15 * t + s, -93 - 33 * t + s * 0.45, 0.6, 0, 6, WHITE); m.sign("LOTTE WORLD", 104.4, -126.6, 12.4, 294, 2, { most: 9, ink: "#D2222D" }); }
  if (!m.lod) { m.rim(oval.slice(0, -1).map(([a, b]) => [a, b]), H + 0.2, "white", { width: 0.5 }); for (let i = 5; i < 20; i++) if (long(ring[i], ring[i + 1]) > 12) m.wash(shift(ring[i], out(ring[i], ring[i + 1], 0.2)), shift(ring[i + 1], out(ring[i], ring[i + 1], 0.2)), 0, 24, "white", { power: 0.45 }); }
  m.solid(ring, H);
}

// ── 롯데호텔 월드: 앞뒤가 살짝 부푼 흰 판에 작은 창이 빼곡하다. 아래채와 유리 지붕 ──
export function hotel(m) {
  m.frame(9337, 563, 0.9525, 0.3045, 1.6, 0.66);
  const H = 128, n = m.lod > 1 ? 3 : 8, east = arc(-61, 0, 71, -24, 24, n), west = arc(61, 0, 71, 156, 204, n), ring = [...east, ...arc(0, 28.9, 3.9, 0, 180, m.lod > 1 ? 2 : 6).slice(1, -1), ...west, ...arc(0, -28.9, 3.9, 180, 360, m.lod > 1 ? 2 : 6).slice(1, -1)];
  const tops = [[24, 111, "hotelGrid"], [111, 120, "hotelTop"], [120, H, "hotelWall"]]; for (const [low, high, skin] of tops) m.bend(ring, low, high, skin, { closed: true, v: 0 }); lid(m, ring, H, 2.4, "hotelWall", "roofGreen"); helipad(m, 0, 18, H + 0.5, 6); plant(m, H - 2.4, [[0, -10, 9, 22, 4]]);
  if (m.lod < 2) for (const h of [111, 119.6]) m.bend(inset(ring, -0.35), h, h + 0.5, WHITE, { closed: true });
  const pod = [[57.5, -42], [57.5, 14], [30, 42], [26, 47.5], [10, 47.5], [-16, 47], [-9, 27], [-10, -10], [-8, -31], [2, -39], [7, -29], [38.4, -61]], B = 24; m.plinth(pod, "lwStore", 4); m.block(pod, 0, B, "lwStore", "roofGreen", 1);
  if (m.lod < 2) { const oval = arc(0, 0, 1, 0, 360, 24).slice(0, 24).map(([x, y]) => [21 + x * 9, -2 + y * 20, x, y]); oval.push(oval[0]); sheet(m, roll(oval, [[0, B], [1.5, B + 3], [4.5, B + 5.4], [8.6, B + 6.4]]), "lwVault", { closed: true }); m.prism([[34, -36], [53, -36], [53, 8], [34, 26]], B - 1, B + 2, "clear", "lwVault"); m.ring(rect(52, -28, 57.9, 6), 0, 14, "hallGlass", (i) => (i === 1 ? { v: 0 } : null)); }
  m.sign("LOTTE HOTELS & RESORTS", 10.1, 0, H - 5.4, 0, 2.7, { most: 40, ink: "#3A3F45", glow: 3 }); m.sign("LOTTE HOTEL WORLD", -10.1, 0, H - 5.4, 180, 2.7, { most: 36, ink: "#3A3F45", glow: 3 }); m.sign("LOTTE HOTEL WORLD", 57.6, -10, B - 5, 0, 2.2, { most: 26, ink: "#8A6A2E", glow: 3 });
  if (!m.lod) { awning(m, [57.5, -22], [57.5, 2], 8, 6, { posts: 3, light: 1.1 }); m.wash([10, -28], [10, 28], B, 90, "warm", { power: 0.35 }); }
  m.solid(ring, H); m.solid(pod, B);
}

// ── 롯데백화점 잠실점: 큰길 모퉁이의 흰 덩어리와 그 뒤의 긴 채 ──
export function store(m) {
  m.frame(9301.7, 646.3, 0.9511, 0.3089, 1.4, 0.12);
  const ring = [[50.3, -44.4], [50.6, -13.6], [45.6, -1.1], [40.7, 8.9], [34.7, 18.5], [27.6, 26.7], [22.8, 30.9], [5.8, 42.7], [-11.1, 50.3], [-18.2, 51], [-43.8, 51], [-43.8, -14.4], [-14.6, -44]], H = 55; m.plinth(ring, "lwStore", 4);
  m.ring(ring, 0, 6, "aveShop", { v: 0 }); m.ring(ring, 6, H, "lwStore", (i) => (i === 9 || i === 10 ? { skin: "lwGrid", v: 0 } : {})); lid(m, ring, H, 1.6, "lwStore", "roofGreen");
  if (m.lod < 2) { for (let i = 1; i < 8; i++) { const a = ring[i], b = ring[i + 1], l = long(a, b), d = out(a, b, 0.4), k = Math.max(1, Math.round(l / 5)); for (let j = 0; j < k; j++) { const p = shift(mix(a, b, (j + 0.28) / k), d), q = shift(mix(a, b, (j + 0.72) / k), d); m.wall(p, q, 12, H - 8, "lwSlit", { v: 0 }); } } m.box(28, -26, 24, 20, H - 1.6, H + 5, "lwStore", { roof: "roof" }); plant(m, H - 1.6, [[-20, 26, 30, 20, 4], [6, 6, 16, 26, 3.4]]); }
  m.sign("LOTTE DEPARTMENT STORE", 38.4, 15.4, H - 6, 32, 3.2, { most: 32, ink: "#C8102E" }); m.sign("LOTTE", -30, 51.1, H - 7, 90, 4, { most: 18, ink: "#C8102E" });
  // 서쪽으로 길게 이어지는 채: 한가운데에 갈색 원통 지붕
  m.frame(9162.7, 625.4, 0.9524, 0.3049, 2.2, 0.35); const row = [[94.6, 23.8], [43.1, 23.7], [42.9, 26.6], [-36.8, 27.3], [-36.9, 24.2], [-94.1, 25], [-93.8, -25.5], [94.7, -25.5]].reverse(), wing = row[0][0] > 0 ? [...row].reverse() : row, G = 31;
  m.plinth(wing, "lwStore", 4); m.ring(wing, 0, 6, "aveShop", { v: 0 }); m.ring(wing, 6, G, "lwGrid", { v: 0 }); lid(m, wing, G, 1.2, "lwStore", "deckRoof");
  if (m.lod < 2) { const o = arc(0, 0, 1, 0, 360, 24).slice(0, 24).map(([x, y]) => [3 + x * 10, 8 + y * 19.6, x, y]); o.push(o[0]); sheet(m, roll(o, [[0, G - 1.2], [1, G + 4], [3.6, G + 7], [9.4, G + 8.4]]), "lwBrown", { closed: true }); plant(m, G - 1.2, [[-34, 4, 26, 20, 3], [40, 6, 26, 18, 3], [70, 0, 20, 24, 4]]); }
  m.sign("LOTTE", 3, 27.6, G - 8, 90, 4.6, { most: 20, ink: "#C8102E" }); if (!m.lod) { awning(m, [16, 27], [-10, 27.1], 4, 5.4, { light: 1 }); m.pool(3, 34, 20, 0.8); }
  m.solid(wing, G); m.frame(9301.7, 646.3, 0.9511, 0.3089, 1.4, 0.12); if (!m.lod) { awning(m, [40.7, 8.9], [27.6, 26.7], 5, 5.6, { posts: 3, light: 1.1 }); m.pool(48, 28, 26, 1); } m.solid(ring, H);
}

// ── 어드벤처 서쪽: 갈색 살로 덮은 채, 하늘색 지붕의 수영장, 둥근 유리, 주차 건물 ──
export function annex(m) {
  m.frame(9039, 587.1, 0.9565, 0.2916, 2, 0.2); const a = [[35.7, -27.2], [35, 25.5], [4.2, 28.5], [-25.9, 26.6], [-35.6, 24.9], [-35.3, -27.2]]; m.block(a, 0, 28, "lwStore", "deckRoof", 1); m.plinth(a, "lwStore", 4); if (m.lod < 2) for (let k = 0; k < 15; k++) m.box(-28 + k * 4, 0, 2.2, 44, 27, 30, "lwBrown"); m.solid(a, 28);
  m.frame(9033.9, 514.5, 0.9535, 0.3015, 1.8, 0.4); const b = [[-19.7, 39], [-19.7, 20.4], [-27.3, 8.1], [-29.4, -3], [-27.2, -14.5], [-20.2, -25.2], [-20, -48], [-4, -48.6], [-4.1, -36.1], [22.6, -35.9], [22.4, 1.1], [27.5, 1.3], [27.5, 40.1]]; m.block(b, 0, 33, "lwStore", "lwBlue", 1); m.plinth(b, "lwStore", 4); if (m.lod < 2) { const o = arc(0, 0, 1, 0, 360, 20).slice(0, 20).map(([x, y]) => [-4 + x * 7, 4 + y * 20, x, y]); o.push(o[0]); sheet(m, roll(o, [[0, 32], [1.4, 34.6], [6.6, 36]]), "lwVault", { closed: true }); } m.solid(b, 33);
  m.frame(9066.7, 458.1, 0.9525, 0.3044, 1.7, 0.6); const c = [[18.1, 27.6], [-18, 27.4], [-22.6, 4], [-20.3, -9.2], [-12, -20.6], [2.8, -30.5], [18.1, -33.5]]; m.block(c, 0, 30, "lwWall", "roof", 1); m.ring(c, 30, 38, "lwTeal", { v: 0 }); m.cap(c, 38, "lwTeal"); m.plinth(c, "lwWall", 4); m.solid(c, 38);
  m.frame(8953.4, 517.3, 0.9561, 0.2931, 1.2, 0.8); const d = [[35.1, -42.8], [32.5, 64], [22.6, 74.2], [-20, 74.3], [-33.1, 59.8], [-33.6, 6.5], [-37, 6.7], [-37, -5], [-32.8, -59.2], [-19.2, -73.7], [23.9, -73.9], [35, -63.2]]; m.block(d, 0, 27, "lwPark", "deckRoof", 1.3, { v: 0 }); m.plinth(d, "lwStore", 4);
  if (!m.lod) { for (let k = 0; k < 40; k++) for (const x of [-16, 8]) m.cap(rect(x, -58 + k * 2.9, x + 10, -57.86 + k * 2.9), 25.78, LIGHT); m.box(-2, 30, 8, 7, 25.7, 30, "lwStore"); m.box(4, -40, 8, 7, 25.7, 30, "lwStore"); }
  m.sign("LOTTE WORLD", 35.2, 20, 20, 0, 3.4, { most: 22, ink: "#C8102E" }); m.solid(d, 27);
}

// ── 샤롯데씨어터: 르네상스풍 돌 건물. 뒤쪽 무대가 높고 앞채에 아치 다섯과 박공이 있다 ──
export function charlotte(m) {
  m.frame(9348.9, 487.7, 0.9521, 0.3059, 1.8, 0.5);
  const stage = rect(-36, -21.8, -8, 20.5), hall = rect(-8, -18.8, 27, 19.6), front = rect(27, -18.8, 38, 16.4); for (const [r, h] of [[stage, 30], [hall, 23], [front, 17]]) { m.plinth(r, "charStone", 4); m.ring(r, 0, h, h === 17 ? "charStone" : "charBay", { v: 0 }); lid(m, r, h, 1, "charStone", "ssRoof"); m.solid(r, h); if (m.lod < 2) for (const [k, d] of [[h - 1.2, -0.5], [h - 0.5, -0.9], [7.2, -0.25]]) m.ring(inset(r, d), k, k + 0.5, STONE); }
  if (m.lod < 2) {
    for (let k = 0; k < 5; k++) { const b = -13 + k * 5.9, door = arc(b, 8, 1.9, 0, 180, 10); m.plate([[38.1, b - 1.9, 0.3], [38.1, b + 1.9, 0.3], ...door.map(([y, h]) => [38.1, y, h])], "mallDark"); for (let i = 0; i < 10; i++) m.rod([38.2, ...door[i]], [38.2, ...door[i + 1]], 0.28, STONE, { sides: 4 }); }
    for (let k = 0; k < 6; k++) { m.box(38.4, -16 + k * 5.9, 0.9, 1.1, 0, 14.6, STONE); if (!m.lod) m.wash([38.9, -16.6 + k * 5.9], [38.9, -15.4 + k * 5.9], 0, 14, "warm", { power: 1 }); }
    m.plate([[38.6, -8, 17], [38.6, 6, 17], [38.6, 6, 20], [38.6, -1, 24], [38.6, -8, 20]], "charStone", { both: true }); m.box(37.6, -1, 1.9, 14, 16.4, 17.4, STONE);
  }
  m.sign("CHARLOTTE THEATER", 38.7, -1, 15.2, 0, 1.3, { most: 17, ink: "#F2E8D2" }); m.sign("CHARLOTTE THEATER", -22, -21.9, 24, 270, 1.6, { most: 18, ink: "#6A5636" });
}

// ── 서울놀이마당: 돛처럼 부푼 흰 천막 지붕 ──
export function yard(m) {
  m.frame(9196.5, 341.5, 0.95, 0.31, 0.4, 0.5); const n = m.lod ? 16 : 32, oval = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI * 2, [x, y] = [Math.cos(t), Math.sin(t)]; return [x * 27, y * 21, x, y]; });
  sheet(m, roll(oval, [[0, (a) => 5 + 1.6 * Math.abs(Math.sin(a * 0.35))], [5, 8.6], [11, 11], [17, 12.4], [20.6, 12.8]]), LIGHT, { closed: true }); sheet(m, roll(oval, [[0, 4.8], [11, 10.6], [20.6, 12.4]]).map((r) => [...r].reverse()), LIGHT, { closed: true, dim: 0.35 });
  if (m.lod < 2) for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; m.column(Math.cos(t) * 26, Math.sin(t) * 20, 0.24, 0, 6, STEEL); }
  if (!m.lod) { for (const [r, h] of [[19, 0.4], [16, 0.8], [13, 1.2]]) m.bend(arc(0, 0, r, 100, 440 - 180, 16, r * 0.75), 0, h, BLACK, {}); m.lathe(0, 0, [[9, 0], [9, 0.5], [0, 0.5]], "terrace", { n: 24 }); }
}
