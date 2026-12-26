// 롯데월드 어드벤처의 안: 호수 쪽 문을 지나 가게 거리를 걸으면 긴 유리 지붕 밑의 실내 놀이공원이 열린다.
// 흰 살의 유리 지붕과 짙은 천장, 두 층 아래의 얼음판과 붉은 난간벽과 붉은 아치, 무대 위의 성, 둘레의 유럽풍 집과 풍차, 열기구와 모노레일은 공개된 사진의 모습을 따랐다.
import { box4, dice, skin } from "./tour-nook.js?v=20261226inside10";

// 문은 겉모습(tour-site-jamsil.js의 adventure)의 호수 쪽 벽 [-32.6, -83.1]→[7, -83.1]에서 붉은 세로창 사이. 안의 x는 a + 0.92, y는 b + 83.1
export const SITE = {
  name: "롯데월드 어드벤처", short: "롯데월드", at: [9222.56, 445.74], n: [0.3048, -0.9524], h: 2.9, wide: 5.2, tall: 4,
  sure: "길쭉한 유리 지붕과 흰 살, 둘레의 흰 기둥, 아래로 두 층 내려간 얼음판과 붉은 아치, 무대의 성, 풍차와 유럽풍 집, 열기구와 모노레일은 공개된 사진을 따랐다. 유리 지붕의 너비와 높이는 겉모습을 따랐고 놀이기구의 자리, 집의 모양과 수, 들어가는 거리는 어림",
};

const CX = 0.9, CY = 103.5, END = 61.5, R = 32, X = 98, Y0 = 42, Y1 = 146, ROOF = 28, RX = 30, RY = 19, SQ = RY / RX; // 유리 지붕의 가운데와 반지름, 큰 방, 얼음판 구멍
const teal = skin("#2B3A40"), night = skin("#26343A"), white = skin("#E9EDEC", "metal", { gloss: 0.3 }), steel = skin("#DDE4E4", "plain", { gloss: 0.4 }), dark = skin("#24282B", "metal", { gloss: 0.4 }), paving = skin("#A9A59C", "tile", { size: 1.2, gloss: 0.25 }), clay = skin("#8E5A4B", "tile", { size: 0.6, gloss: 0.25 }), red = skin("#B0232B", "plain", { gloss: 0.4 }), ice = skin("#EEF6FA", "plain", { gloss: 0.9 }), jade = skin("#1F7F72", "plain", { gloss: 0.3 });
const brass = skin("#C6A04C", "metal", { gloss: 0.7 }), bulb = skin("#FFE9B8", "plain", { emit: 1 }), lit = skin("#FFD48A", "plain", { emit: 0.55 }), pane = skin("#2E4152", "plain", { gloss: 0.7 }), cream = skin("#EADFC6"), wood = skin("#5A3A28", "grain"), leafS = skin("#3E6B3C", "cloth"), leafD = skin("#2F5533", "cloth"), stoneS = skin("#CDBE9F", "brick"), sky = skin("#6FB4DA", "tile", { size: 0.7 }), tileR = skin("#A5513B", "tile", { size: 0.7 }), tileB = skin("#2F62A8", "tile", { size: 0.7 }), gold = skin("#E0B23C", "plain", { gloss: 0.5 });

const front = (n, x0, x1, l, h, y, s, m) => n.sheet([x1, y, l], [x0, y, l], [x0, y, h], [x1, y, h], s, m); // +y를 보는 네모
const oval = (k, N = 48) => Array.from({ length: N }, (_, i) => { const t = (i / N) * Math.PI * 2; return [CX + (RX + k) * Math.cos(t), CY + (RY + k) * Math.sin(t)]; });
// 유리 지붕의 둘레: 곧은 옆과 반원. [x, y, 밖을 보는 쪽]
const RIM = (() => { const p = [], e = 10, s = 11; for (let i = 0; i < s; i++) p.push([CX - END + (2 * END * i) / s, CY - R, 0, -1]); for (let i = 0; i < e; i++) { const t = -Math.PI / 2 + (Math.PI * i) / e; p.push([CX + END + Math.cos(t) * R, CY + Math.sin(t) * R, Math.cos(t), Math.sin(t)]); } for (let i = 0; i < s; i++) p.push([CX + END - (2 * END * i) / s, CY + R, 0, 1]); for (let i = 0; i < e; i++) { const t = Math.PI / 2 + (Math.PI * i) / e; p.push([CX - END + Math.cos(t) * R, CY + Math.sin(t) * R, Math.cos(t), Math.sin(t)]); } return p; })();

export function build(n) {
  n.step = 5;
  const lobby = n.room("들어가는 곳", box4(-13, 0, 13, 18), { high: 7, dark: true }); entry(n);
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 5, tall: 3.8, face: [SITE.wide, SITE.tall] });
  const street = n.room("가게 거리", box4(-7, 18, 7, Y0), { high: 10, dark: true }); arcade(n);
  const hall = n.room("어드벤처", box4(-X, Y0, X, Y1), { high: ROOF, dark: true });
  shell(n); dome(n); rink(n); stage(n); town(n); carousel(n, -54, 98); ship(n, 57, 98); rails(n); balloons(n); garden(n);
  n.link(lobby, street, 60); n.link(street, hall, 100); n.in(lobby);
  return n;
}

// ── 들어가는 길 ─────────────────────────────────────────────

function entry(n) {
  const W = 13, g = 2.6, T = 3.8; n.flat(box4(-W, 0, W, 18.1), 0, clay, { step: 4 }); n.flat(box4(-W, 0, W, 18), 7, cream, { down: true, step: 4 });
  n.wall([-W, 0.25], [W, 0.25], 0, 7, cream, [[W - g, W + g, 0, T]]); n.wall([W, 0.25], [W, 18], 0, 7, cream); n.wall([-W, 18], [-W, 0.25], 0, 7, cream); n.wall([W, 18], [-W, 18], 0, 7, stoneS, [[W - 5, W + 5, 0, 5.4]]);
  for (const e of [-1, 1]) { const q = [[e * g, 0], [e * g, 0.25]], [a, b] = e > 0 ? q : [q[1], q[0]]; n.sheet([...a, 0], [...b, 0], [...b, T], [...a, T], white); n.bar(...q, 0, T); n.box(e * g - 0.08, 0.02, 0, e * g + 0.08, 0.2, T, white, { faces: "NSEW" }); }
  n.sheet([-g, 0.25, T], [g, 0.25, T], [g, 0, T], [-g, 0, T], white); n.pane([-g, 0.05], [g, 0.05], 0.05, T - 0.1, { glass: false, panes: 3 });
  // 성문처럼 꾸민 두 탑과 표 받는 문
  for (const e of [-1, 1]) { tower(n, e * 6.4, 17, 1.3, 5.2, stoneS, null, 0); for (const x of [2.1, 3.6]) n.box(e * x - 0.12, 11.6, 0, e * x + 0.12, 13.2, 1.05, white, { faces: "NSEWT", stop: true }); n.put(e * 12.9, 8, 0, e * 90, () => { n.box(-3.6, 0, 0, 3.6, 0.7, 1.05, wood, { faces: "NEWT", stop: true }); front(n, -3.6, 3.6, 1.5, 3, 0.05, lit); for (const x of [-1.2, 1.2]) n.box(x - 0.05, 0, 1.05, x + 0.05, 0.1, 3.1, white, { faces: "NEW" }); n.box(-3.8, 0, 3.1, 3.8, 1.1, 3.35, red, { faces: "NEWB" }); n.sign(0, 0.08, 3.85, 3, 0.62, e < 0 ? "표 사는 곳" : "안내", { ink: "#7A2A22", weight: 800 }); }); }
  n.put(0, 17.86, 0, 180, () => n.sign(0, 0, 6.2, 6.4, 0.95, "어서 오세요", { ink: "#8E1F26", weight: 800 }));
  for (const x of [-7, 0, 7]) for (const y of [5, 13]) n.lamp(x, y, 6.98, { wide: 1.2, deep: 1.2, power: 13, warm: 0.6 });
}
function arcade(n) {
  const W = 7, H = 10; n.flat(box4(-W, 18, W, Y0 + 0.1), 0, clay, { step: 4 }); n.flat(box4(-W, 18, W, Y0), H, skin("#1D2A3E"), { down: true, step: 4 }); n.wall([W, 18], [W, Y0], 0, H, cream, [], { step: 4 }); n.wall([-W, Y0], [-W, 18], 0, H, cream, [], { step: 4 }); n.wall([-W, 18.1], [W, 18.1], 0, H, stoneS, [[W - 5, W + 5, 0, 5.4]]);
  const names = ["기념품", "사탕 가게", "사진관", "모자 가게", "장난감", "빵집"], hues = ["#B0333A", "#2E6FA6", "#D59A2E", "#4D8A56", "#8C4C8F", "#C2653A"];
  for (let i = 0; i < 3; i++) for (const e of [-1, 1]) { const k = i * 2 + (e > 0 ? 1 : 0); n.put(e * W, 22 + i * 8, 0, e * 90, () => shop(n, 7.4, 6 + ((k * 7) % 3) * 0.8, names[k], hues[k])); }
  for (let y = 21; y < Y0; y += 5) { for (let i = 0; i < 9; i++) { const x = -6 + i * 1.5; n.lathe(x, y, [[0, 6.7 + ((x / 6) ** 2) * 1.6], [0.1, 6.82 + ((x / 6) ** 2) * 1.6], [0, 6.95 + ((x / 6) ** 2) * 1.6]], bulb, { n: 4 }); } n.lamp(0, y, 6.6, { power: 34, warm: 0.65, show: false }); }
}
// 가게 앞면 한 채: 큰 유리창과 줄무늬 차양, 위층의 창
function shop(n, w, t, name, hue) {
  const h = skin(hue), a = w / 2; n.box(-a, 0, 0, a, 0.25, t, cream, { faces: "NEWT" }); front(n, -a + 0.4, a - 1.9, 0.6, 2.7, 0.27, lit); front(n, a - 1.6, a - 0.5, 0.05, 2.6, 0.27, wood); n.box(-a, 0.2, 0, a, 0.32, 0.5, h, { faces: "NT" });
  for (let i = 0; i < 8; i++) { const p = -a + 0.2 + ((w - 0.4) * i) / 8, q = p + (w - 0.4) / 8; n.sheet([p, 1.5, 2.75], [q, 1.5, 2.75], [q, 0.26, 3.4], [p, 0.26, 3.4], i % 2 ? cream : h); front(n, p, q, 2.5, 2.75, 1.5, i % 2 ? cream : h); }
  n.sign(0, 0.28, 3.85, w * 0.62, 0.62, name, { ink: hue, weight: 800 }); for (let x = -a + 1.2; x < a - 0.6; x += 1.8) { front(n, x - 0.5, x + 0.5, 4.3, t - 0.4, 0.27, h); front(n, x - 0.38, x + 0.38, 4.42, t - 0.52, 0.29, pane); }
}

// ── 큰 방과 유리 지붕 ───────────────────────────────────────

function shell(n) {
  const M = { step: 9 }; n.flat(box4(-X, Y0, X, Y1), 0, paving, { step: 8, holes: [oval(0)] });
  n.wall([-X, Y0], [X, Y0], 0, ROOF, teal, [[X - 7, X + 7, 0, 10]], M); n.wall([X, Y0], [X, Y1], 0, ROOF, teal, [], M); n.wall([X, Y1], [-X, Y1], 0, ROOF, teal, [], M); n.wall([-X, Y1], [-X, Y0], 0, ROOF, teal, [], M);
  n.flat(box4(-X, Y0, X, Y1), ROOF, night, { down: true, step: 9, holes: [RIM.map(([x, y]) => [x, y])] });
  // 얼음판 둘레의 붉은 벽돌 길
  const N = 48, ring = (k) => oval(k, N), a = ring(0.3), b = ring(4), c = ring(7.5); for (const [p, q] of [[a, b], [b, c]]) { const u = p.map(([x, y]) => n.dot([x, y, 0.012], [0, 0, 1], x, y, clay)), v = q.map(([x, y]) => n.dot([x, y, 0.012], [0, 0, 1], x, y, clay)); for (let i = 0; i < N; i++) n.heap.quad(u[i], v[i], v[(i + 1) % N], u[(i + 1) % N]); }
  // 유리 지붕을 받치는 흰 기둥
  RIM.forEach(([x, y, nx, ny], i) => { if (i % 2) return; const px = x + nx * 4, py = y + ny * 4; if (Math.abs(px) < 9.5 && py < CY) return; n.rod([px, py, 0], [px, py, ROOF], 0.7, white, { n: 10, cap: false }); n.stop(box4(px - 0.7, py - 0.7, px + 0.7, py + 0.7), 9); });
}
function dome(n) {
  const K = 6, N = RIM.length, at = (i, k) => { const [x, y, nx, ny] = RIM[i % N], t = (k / K) * (Math.PI / 2) * 0.97, d = 31.6 * (1 - Math.cos(t)) + 0.4; return [x - nx * d, y - ny * d, ROOF + 1 + 13 * Math.sin(t)]; }, glass = skin("#C9DAD9", "plain", { gloss: 0.8 });
  const ids = RIM.map((_, i) => Array.from({ length: K + 1 }, (_, k) => { const p = at(i, k), t = (k / K) * 1.5; return n.dot(p, [-RIM[i][2] * Math.cos(t), -RIM[i][3] * Math.cos(t), -Math.sin(t)], p[0], p[1], glass, n.glass); }));
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, [x, y, nx, ny] = RIM[i], [p, q, mx, my] = RIM[j];
    n.sheet([x, y, ROOF - 0.6], [p, q, ROOF - 0.6], [p - mx * 0.4, q - my * 0.4, ROOF + 1], [x - nx * 0.4, y - ny * 0.4, ROOF + 1], white); n.sheet([x + nx * 2.4, y + ny * 2.4, ROOF - 0.6], [p + mx * 2.4, q + my * 2.4, ROOF - 0.6], [p, q, ROOF - 0.6], [x, y, ROOF - 0.6], white); n.sheet([p + mx * 2.4, q + my * 2.4, ROOF - 0.6], [x + nx * 2.4, y + ny * 2.4, ROOF - 0.6], [x + nx * 2.4, y + ny * 2.4, ROOF], [p + mx * 2.4, q + my * 2.4, ROOF], white);
    for (let k = 0; k < K; k++) { n.glass.quad(ids[i][k], ids[j][k], ids[j][k + 1], ids[i][k + 1]); n.rod(at(i, k), at(i, k + 1), k < 5 ? 0.2 : 0.12, steel, { n: 4, cap: false }); if (k) n.rod(at(i, k), at(j, k), 0.13, steel, { n: 4, cap: false }); } }
  n.rod([CX - END, CY, ROOF + 13.9], [CX + END, CY, ROOF + 13.9], 0.35, steel, { n: 4 });
  // 하늘빛이 드는 자리: 옆의 높은 창으로 셈한다
  for (let k = 0; k < 4; k++) { const a = CX - END + (2 * END * k) / 4, b = a + (2 * END) / 4; n.pane([a, CY - R + 3], [b, CY - R + 3], ROOF + 2, ROOF + 12, { glass: false, panes: 4, sky: 1 }); n.pane([b, CY + R - 3], [a, CY + R - 3], ROOF + 2, ROOF + 12, { glass: false, panes: 4, sky: 1 }); }
}

// ── 아래로 내려다보이는 얼음판 ──────────────────────────────

function rink(n) {
  const go = (line, s, m = {}) => n.lathe(CX, CY, line, s, { n: 48, squash: SQ, ...m }), pale = skin("#E3E5E2"), wall = skin("#C9B9A2");
  go([[RX, 0.3], [RX, -1.6]], red); go([[RX, -1.6], [RX + 5, -1.6]], pale); go([[RX + 5, -5], [RX - 0.6, -5]], paving); go([[RX - 0.6, -4.7], [RX - 0.6, -6.1]], pale); go([[RX - 0.6, -6.1], [RX + 5, -6.1]], pale); go([[RX + 5, -10], [RX - 2, -10]], paving);
  for (const [t, b] of [[-1.6, -5], [-6.1, -10]]) for (let i = 0; i < 24; i++) { const a = i * 15; go([[RX + 5, t], [RX + 5, b]], i % 4 === 3 ? wall : i % 3 ? lit : skin("#F7E8CB", "plain", { emit: 0.4 }), { n: 2, from: a, to: a + 13 }); go([[RX + 4.9, t], [RX + 4.9, b]], wood, { n: 1, from: a + 13, to: a + 15 }); }
  go([[RX - 2.4, -9.96], [15, -9.96], [0, -9.96]], ice); go([[RX - 2, -10], [RX - 2, -8.9], [RX - 2.4, -8.9], [RX - 2.4, -9.96]], jade);
  const ads = ["#C8372F", "#2F6FB3", "#E2A72E", "#3F8C5C", "#D9DAD6", "#7B4C94"]; for (let i = 0; i < 18; i++) go([[RX - 0.63, -4.85], [RX - 0.63, -5.95]], skin(ads[i % 6], "plain", { emit: 0.12 }), { n: 2, from: i * 20, to: i * 20 + 12 });
  go([[RX - 0.55, -3.9], [RX - 0.55, -3.8]], brass); const top = oval(0.15), low = oval(-0.5); for (let i = 0; i < 48; i++) { const j = (i + 1) % 48, a = top[i], b = top[j]; n.rod([...a, 1.12], [...b, 1.12], 0.045, brass, { n: 5, cap: false }); if (!(i % 2)) n.rod([...a, 0.25], [...a, 1.12], 0.03, brass, { n: 4, cap: false }); n.clear(a, b, 0.3, 1.05); if (!(i % 3)) n.rod([...low[i], -4.7], [...low[i], -3.8], 0.03, brass, { n: 4, cap: false }); }
  n.stop(oval(0.3, 28), 1.15, -12); for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); n.lamp(CX + c * 27, CY + s * 16.5, -6.4, { power: 13, warm: 0.45, show: false }); n.lamp(CX + c * 32, CY + s * 20.6, -2, { power: 6, warm: 0.7, show: false }); }
  // 붉은 아치
  const Y = CY + 10.6, H = (u) => -10 + 9.2 * Math.sqrt(1 - u * u), pt = (i) => { const u = -Math.cos((i / 20) * Math.PI); return [CX + u * 24, H(u)]; }; for (let i = 0; i < 20; i++) { const [x, h] = pt(i), [p, q] = pt(i + 1), k = 0.9; n.sheet([x, Y, h - k], [p, Y, q - k], [p, Y, q + 0.2], [x, Y, h + 0.2], red); n.sheet([p, Y + 1, q - k], [x, Y + 1, h - k], [x, Y + 1, h + 0.2], [p, Y + 1, q + 0.2], red); n.sheet([x, Y, h + 0.2], [p, Y, q + 0.2], [p, Y + 1, q + 0.2], [x, Y + 1, h + 0.2], red); n.sheet([x, Y + 1, h - k], [p, Y + 1, q - k], [p, Y, q - k], [x, Y, h - k], red); }
}
// 얼음판 위로 나온 무대와 그 위의 성
function stage(n) {
  const y = CY + RY + 0.4, r = 9.6; n.lathe(CX, y, [[r, -2.8], [r, 0.7]], skin("#B9BDBB", "metal", { gloss: 0.6 }), { n: 16, from: 180, to: 360 }); n.lathe(CX, y, [[r, 0.7], [r, 1]], gold, { n: 16, from: 180, to: 360 }); n.lathe(CX, y, [[r, 1], [0, 1]], jade, { n: 16, from: 180, to: 360 }); n.lathe(CX, y, [[0, -2.8], [r, -2.8]], dark, { n: 16, from: 180, to: 360 }); front(n, -r + CX, r + CX, 0, 1, y, stoneS); n.stop([...Array.from({ length: 9 }, (_, i) => { const t = Math.PI + (Math.PI * i) / 8; return [CX + Math.cos(t) * r, y + Math.sin(t) * r]; })], 1);
  for (let i = 0; i < 9; i++) { const t = Math.PI + (Math.PI * (i + 0.5)) / 9; n.lathe(CX + Math.cos(t) * 8.8, y + Math.sin(t) * 8.8, [[0, 1], [0.42, 1.2], [0.5, 1.5], [0.3, 1.85], [0, 1.95]], skin("#F4F2EA", "plain", { emit: 0.35 }), { n: 8 }); }
  const blue = skin("#3F8FC4", "brick"), org = skin("#E08A3A", "brick"), lil = skin("#7B6BB0", "brick"), c = y - 3; n.put(CX, c, 1, 180, () => {
    n.box(-5.2, -1, 0, 5.2, 0.4, 2.6, blue, { faces: "NSEWT" }); n.box(-2.6, -0.8, 2.6, 2.6, 0.2, 5, org, { faces: "NSEWT" }); for (let i = 0; i < 9; i++) n.box(-5.2 + i * 1.22, 0.1, 2.6, -4.6 + i * 1.22, 0.4, 3.1, blue, { faces: "NSEWT" }); front(n, -1, 1, 0, 1.7, 0.43, wood); front(n, -0.4, 0.4, 3.2, 4.2, 0.23, lit);
    for (const [x, r1, t, w, f] of [[-5.2, 0.9, 4.4, org, tileB], [5.2, 0.9, 4.4, org, tileB], [-2.8, 0.75, 6.4, blue, tileR], [2.8, 0.75, 6.4, lil, tileB], [0, 1, 8.2, blue, tileB]]) tower(n, x, -0.3, r1, t, w, f, r1 * 3.4); });
  n.lamp(CX, y - 11, 8, { power: 26, warm: 0.5, show: false });
}

// ── 둘레의 집, 탑, 풍차 ─────────────────────────────────────

function tower(n, x, y, r, t, wall, roof, cone) { n.lathe(x, y, [[r, 0], [r, t], [r * 1.22, t + r * 0.3], [r * 1.22, t + r * 0.9], ...(roof ? [] : [[r * 0.9, t + r * 0.9], [0, t + r * 0.6]])], wall, { n: 10 }); if (roof) { n.lathe(x, y, [[r * 1.42, t + r * 0.85], [r * 0.7, t + r * 0.85 + cone * 0.42], [0, t + r * 0.85 + cone]], roof, { n: 10 }); n.rod([x, y, t + cone + r * 0.7], [x, y, t + cone + r * 1.7], 0.05, gold, { n: 4 }); } }
// 앞면은 y=0, 몸은 뒤로. kind: gable 박공, ridge 용마루가 옆으로, fort 성가퀴
function house(n, w, t, d, { wall, roof, kind = "gable", beams = false, awn = null, rise = w * 0.55, seed = 1 }) {
  const a = w / 2, roll = dice(seed); n.box(-a, -d, 0, a, 0, t, wall, { faces: "NEW", step: 6 });
  const cols = Math.max(2, Math.round(w / 2.5)), rows = Math.max(1, Math.floor((t - 3.6) / 2.8)), cw = w / cols; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = -a + (i + 0.5) * cw, h = 4.1 + j * 2.8; front(n, x - 0.62, x + 0.62, h - 0.12, h + 1.62, 0.03, beams ? wood : cream); front(n, x - 0.48, x + 0.48, h, h + 1.5, 0.06, roll() < 0.42 ? lit : pane); }
  if (beams) { for (let j = 0; j <= rows; j++) n.box(-a, 0, 3.5 + j * 2.8, a, 0.08, 3.7 + j * 2.8, wood, { faces: "NTB" }); for (let i = 0; i <= cols; i++) n.box(-a + i * cw - 0.1, 0, 3.5, -a + i * cw + 0.1, 0.07, t, wood, { faces: "NEW" }); }
  front(n, -a + 0.5, a - 2, 0.5, 2.6, 0.04, lit); front(n, a - 1.7, a - 0.6, 0, 2.5, 0.04, wood); if (awn) for (let i = 0; i < 6; i++) { const p = -a + 0.3 + ((w - 0.6) * i) / 6, q = p + (w - 0.6) / 6; n.sheet([p, 1.5, 2.7], [q, 1.5, 2.7], [q, 0.03, 3.4], [p, 0.03, 3.4], i % 2 ? cream : awn); }
  const o = 0.5; if (kind === "gable") { n.sheet([a, 0, t], [-a, 0, t], [0, 0, t + rise], [0, 0, t + rise], wall); n.sheet([a + o, o, t - o * 0.8], [a + o, -d, t - o * 0.8], [0, -d, t + rise + 0.12], [0, o, t + rise + 0.12], roof); n.sheet([-a - o, -d, t - o * 0.8], [-a - o, o, t - o * 0.8], [0, o, t + rise + 0.12], [0, -d, t + rise + 0.12], roof); for (const e of [-1, 1]) n.rod([e * (a + o), o, t - o * 0.8], [0, o, t + rise + 0.12], 0.14, beams ? wood : cream, { n: 4 }); front(n, -0.5, 0.5, t + rise * 0.18, t + rise * 0.18 + 1.2, 0.05, lit); }
  else if (kind === "ridge") { const y = Math.min(d * 0.5, 4); n.sheet([a + o, o, t - 0.3], [-a - o, o, t - 0.3], [-a, -y, t + rise], [a, -y, t + rise], roof); for (const e of [-1, 1]) { const q = [[e * a, 0, t], [e * a, -y, t + rise], [e * a, -y * 2, t]]; e > 0 ? n.sheet(q[2], q[0], q[1], q[1], wall) : n.sheet(q[0], q[2], q[1], q[1], wall); } for (let x = -a + 2; x < a - 1; x += 3.4) { n.box(x - 0.6, -1.6, t + 0.2, x + 0.6, 0, t + 1.5, wall, { faces: "NEW" }); front(n, x - 0.35, x + 0.35, t + 0.5, t + 1.3, 0.03, lit); n.sheet([x + 0.8, 0.2, t + 1.45], [x - 0.8, 0.2, t + 1.45], [x, 0.2, t + 2.2], [x, 0.2, t + 2.2], wall); n.sheet([x + 0.8, 0.2, t + 1.4], [x + 0.8, -2, t + 1.4], [x, -2, t + 2.25], [x, 0.2, t + 2.25], roof); n.sheet([x - 0.8, -2, t + 1.4], [x - 0.8, 0.2, t + 1.4], [x, 0.2, t + 2.25], [x, -2, t + 2.25], roof); } }
  else { n.box(-a, 0, t - 0.5, a, 0.25, t, wall, { faces: "NTB" }); for (let x = -a; x < a - 0.3; x += 1.5) n.box(x, -0.4, t, x + 0.8, 0.25, t + 0.8, wall, { faces: "NSEWT" }); }
}
function town(n) {
  const rose = skin("#C98F7E"), mint = skin("#B9C9B2"), sand = skin("#D8C6A2"), roofs = [tileR, sky, skin("#6B4637", "tile", { size: 0.7 }), tileB], awns = [red, skin("#2E6FA6"), skin("#3F8C5C"), skin("#D59A2E")], walls = [cream, sand, rose, mint, stoneS];
  const line = (x0, y0, deg, long, seed, high = 0) => n.put(x0, y0, 0, deg, () => { const roll = dice(seed); let x = -long / 2, k = 0; while (x < long / 2 - 5) { const w = Math.min(7 + roll() * 4.5, long / 2 - x), t = 6.4 + Math.floor(roll() * 3) * 2.6 + high, m = Math.floor(roll() * 5); n.put(x + w / 2, roll() * 0.8 - 0.8, 0, 0, () => house(n, w - 0.1, t, 9, { wall: walls[m], roof: roofs[(k + seed) % 4], kind: ["gable", "ridge", "gable", "fort", "ridge"][(k * 2 + seed) % 5], beams: (k + seed) % 3 === 0 && m < 2, awn: k % 2 ? awns[(k + seed) % 4] : null, seed: seed * 31 + k })); x += w; k++; } });
  line(CX, 134.6, 180, 30, 5); line(-41, 134.6, 180, 54, 3, 2.6); line(41, 134.6, 180, 40, 7); line(-85, 98, -90, 62, 4, 2); line(85, 98, 90, 62, 9); line(-46, 59, 0, 72, 6); line(46, 59, 0, 72, 8);
  for (const e of [-1, 1]) { n.stop(e < 0 ? box4(-X, 58.2, -9.6, 59) : box4(9.6, 58.2, X, 59), 20); n.wall(e < 0 ? [-9.6, 59] : [9.6, Y0], e < 0 ? [-9.6, Y0] : [9.6, 59], 0, 7, cream, [], { step: 5 }); for (const y of [46.4, 54]) n.put(e * 9.6, y, 0, e * 90, () => shop(n, 7.2, 6.8, ["솜사탕", "풍선 가게", "분장실", "음료"][(y > 50) * 2 + (e > 0)], ["#D9668A", "#2E6FA6", "#8C4C8F", "#3F8C5C"][(y > 50) * 2 + (e > 0)])); n.stop(e < 0 ? box4(-X, 60, -84.4, Y1) : box4(84.4, 60, X, Y1), 20); }
  n.stop(box4(-X, 134.2, X, Y1), 20);
  // 뒤로 솟은 돌성과 탑
  for (const [x, y, r, t, w, f, c] of [[-70, 133, 2.6, 17, stoneS, tileB, 7], [-58, 137, 3, 20, stoneS, sky, 5], [-26, 135, 2, 14, cream, tileB, 7.4], [-13, 137, 1.7, 15, rose, tileR, 5.4], [17, 136, 2.2, 14, stoneS, tileB, 8], [-82, 70, 2.4, 14, cream, tileR, 6], [82, 122, 2.4, 15, sand, sky, 7], [-10.4, 60, 1.9, 10.5, stoneS, tileB, 6], [10.4, 60, 1.9, 10.5, stoneS, tileR, 6], [82, 72, 2.2, 12, cream, tileB, 6]]) { tower(n, x, y, r, t, w, f, c); n.stop(box4(x - r, y - r, x + r, y + r), t); }
  n.put(-64, 138, 0, 180, () => house(n, 16, 21, 6, { wall: stoneS, roof: tileR, kind: "fort", seed: 77 }));
  // 풍차
  n.put(66, 131, 0, 180, () => { n.lathe(0, 0, [[4.4, 0], [3.8, 6], [3, 13]], cream, { n: 14 }); n.lathe(0, 0, [[4.3, 5.8], [4.4, 6.1], [3.9, 6.2]], wood, { n: 14 }); n.lathe(0, 0, [[3.5, 12.8], [2.6, 15.4], [0, 17.6]], tileR, { n: 14 }); for (const [x, h] of [[-1.4, 8], [1.4, 8], [0, 3.4]]) front(n, x - 0.5, x + 0.5, h, h + 1.5, 3.9, lit); n.rod([0, 2, 13.4], [0, 4.6, 13.4], 0.3, wood, { n: 8 }); n.stop(box4(-4, -4, 4, 4), 13);
    const sail = skin("#8E3B2E"); for (let k = 0; k < 4; k++) { const t = Math.PI / 5 + (k * Math.PI) / 2, c = Math.cos(t), s = Math.sin(t), p = (u, v, y = 4.5) => [c * u - s * v, y, 13.4 + s * u + c * v]; n.rod(p(0, 0), p(8.6, 0), 0.13, sail, { n: 4 }); n.rod(p(1.6, 1.8), p(8.6, 1.8), 0.09, sail, { n: 4 }); for (let i = 0; i < 9; i++) n.rod(p(1.6 + i * 0.875, 0), p(1.6 + i * 0.875, 1.8), 0.06, sail, { n: 4, cap: false }); } });
}

// ── 회전목마와 배 ───────────────────────────────────────────

function carousel(n, cx, cy) {
  n.put(cx, cy, 0, 0, () => {
    const G = 8.8, S = 20, wavy = skin("#F3EFE4"), blue = skin("#2F7FA8"), mir = skin("#D7C48E", "metal", { gloss: 0.9 }); n.lathe(0, 0, [[G, 0], [G, 0.35], [0, 0.35]], skin("#C28F58", "plank", { gloss: 0.4 }), { n: 28 }); n.lathe(0, 0, [[2.2, 0.35], [2.2, 5.3]], mir, { n: 12 }); for (let i = 0; i < 12; i++) n.put(0, 0, 0, i * 30 + 15, () => { front(n, -0.42, 0.42, 1, 3.4, 2.2, [red, blue, gold][i % 3]); n.lathe(0, 2.24, [[0, 3.8], [0.1, 3.9], [0, 4.02]], bulb, { n: 4 }); });
    for (let i = 0; i < S; i++) { const o = { n: 1, from: (i * 360) / S, to: ((i + 1) * 360) / S }, s = i % 2 ? wavy : blue; n.lathe(0, 0, [[G + 0.2, 5.6], [4.6, 7.2], [1.1, 9]], s, o); n.lathe(0, 0, [[G + 0.2, 4.7], [G + 0.2, 5.6]], i % 2 ? red : gold, o); const t = ((i + 0.5) * 2 * Math.PI) / S; n.lathe(Math.cos(t) * (G + 0.25), Math.sin(t) * (G + 0.25), [[0, 5], [0.12, 5.13], [0, 5.26]], bulb, { n: 4 }); }
    n.lathe(0, 0, [[0, 5.3], [G, 5.3]], skin("#F0D9A6"), { n: 20 }); n.lathe(0, 0, [[1.1, 8.9], [1.5, 9.8], [0.9, 10.8], [0.2, 11.8], [0, 13]], tileB, { n: 12 }); n.lathe(0, 0, [[0, 12.9], [0.2, 13.1], [0, 13.4]], gold, { n: 6 });
    for (let i = 0; i < 22; i++) { const out = i < 13, t = out ? (i / 13) * Math.PI * 2 : ((i - 13) / 9) * Math.PI * 2 + 0.2, r = out ? 7.3 : 4.8; n.put(Math.cos(t) * r, Math.sin(t) * r, 0.35 + 0.35 + (i % 3) * 0.22, (t * 180) / Math.PI, () => horse(n, i)); }
    n.stop(Array.from({ length: 14 }, (_, i) => [Math.cos((i / 14) * Math.PI * 2) * G, Math.sin((i / 14) * Math.PI * 2) * G]), 1); for (let i = 0; i < 3; i++) n.lamp(Math.cos(i * 2.09) * 5.6, Math.sin(i * 2.09) * 5.6, 5.1, { power: 9, warm: 0.85, show: false });
  }); n.put(cx + 11, cy, 0, -90, () => { n.box(-1.6, -0.15, 0, 1.6, 0, 2, wood, { faces: "NSEW", stop: true }); n.sign(0, 0.02, 1.45, 2.8, 0.66, "회전목마", { ink: "#F6E7C2", weight: 800 }); });
}
function horse(n, i) {
  const coat = skin(["#F5F1E8", "#8A5A3C", "#E8D5B8", "#3E3A3A", "#D9B6A0"][i % 5], "plain", { gloss: 0.4 }), tack = [red, tileB, gold, jade][i % 4]; n.rod([0, -0.55, 1], [0, 0.45, 1.06], 0.23, coat, { n: 7, r2: 0.25 }); n.rod([0, 0.4, 1.12], [0, 0.72, 1.62], 0.17, coat, { n: 6, r2: 0.11 }); n.rod([0, 0.66, 1.66], [0, 1.02, 1.5], 0.11, coat, { n: 6, r2: 0.07 }); n.rod([0, -0.6, 1.1], [0, -0.92, 0.62], 0.07, tack, { n: 4 });
  for (const [x, y, d] of [[0.13, 0.42, 0.34], [-0.13, 0.42, 0.2], [0.13, -0.5, -0.24], [-0.13, -0.5, -0.36]]) n.rod([x, y, 0.95], [x, y + d, 0.35], 0.07, coat, { n: 4, r2: 0.045 }); n.box(-0.26, -0.28, 1.16, 0.26, 0.16, 1.34, tack, { faces: "NSEWT" }); n.rod([0, 0, 0], [0, 0, 4.6], 0.03, brass, { n: 4, cap: false });
}
// 크게 흔들리는 해적선
function ship(n, cx, cy) {
  n.put(cx, cy, 0, 90, () => {
    const hull = skin("#7A4A2B", "plank", { gloss: 0.3 }), L = 7.6, N = 12, mid = (t) => [t * L, 2.1 + t * t * 2.6], half = (t) => 1.7 * (1 - Math.abs(t) ** 3 * 0.75), P = (i, e, d) => { const t = -1 + (2 * i) / N, [x, h] = mid(t); return [x, e * half(t) * (d ? 0.45 : 1), h + (d ? 0 : 1.7)]; };
    for (let i = 0; i < N; i++) { for (const e of [-1, 1]) { const q = [P(i, e, 1), P(i + 1, e, 1), P(i + 1, e, 0), P(i, e, 0)]; for (const u of [q, [...q].reverse()]) n.sheet(...u, hull); n.rod(q[3], q[2], 0.09, gold, { n: 4, cap: false }); } const b = [P(i, 1, 1), P(i + 1, 1, 1), P(i + 1, -1, 1), P(i, -1, 1)]; n.sheet(...b, hull); n.sheet(...b.reverse(), hull); }
    for (let k = -3; k <= 3; k++) { const [x, h] = mid(k / 4); n.box(x - 0.1, -1.1, h + 0.3, x + 0.1, 1.1, h + 1.25, red, { faces: "NSEWT" }); } const TOP = 14; for (const e of [-1, 1]) { for (const d of [-5.4, 5.4]) n.rod([d, e * 3, 0], [0, e * 3, TOP], 0.24, skin("#C9A24A", "metal", { gloss: 0.5 }), { n: 7 }); for (const d of [-4.4, 4.4]) n.rod([d, e * 1.4, 4.6], [0, e * 1.4, TOP], 0.1, dark, { n: 5 }); } n.rod([0, -3.3, TOP], [0, 3.3, TOP], 0.4, red, { n: 10 }); n.lathe(0, 0, [[0.13, 3], [0.1, 10.4]], wood, { n: 6 }); n.lathe(8.4, 0, [[0, 6.6], [0.5, 7.1], [0.35, 7.9], [0, 8.2]], gold, { n: 8 });
    n.box(-9, -4, 0, 9, 4, 0.3, skin("#6F4B34", "plank"), { faces: "NSEWT" }); for (const e of [-1, 1]) { for (let x = -9; x <= 9; x += 2.25) n.rod([x, e * 4, 0.3], [x, e * 4, 1.3], 0.05, white, { n: 4, cap: false }); n.rod([-9, e * 4, 1.3], [9, e * 4, 1.3], 0.05, white, { n: 4 }); } n.stop(box4(-9, -4.1, 9, 4.1), 1.3); n.lamp(0, 0, 11, { power: 16, warm: 0.6, show: false });
  });
}

// ── 위로 도는 모노레일과 열기구, 롤러코스터 ─────────────────

function rails(n) {
  const N = 56, track = (t) => { const c = Math.cos(t), s = Math.sin(t), p = 0.42; return [CX + Math.sign(c) * Math.abs(c) ** p * 79, 96.5 + Math.sign(s) * Math.abs(s) ** p * 34, 6.6 + Math.sin(t * 2) * 0.4]; }, at = Array.from({ length: N }, (_, i) => track((i / N) * Math.PI * 2)), beam = skin("#B9CFC6", "metal", { gloss: 0.3 });
  at.forEach((p, i) => { const q = at[(i + 1) % N]; n.rod(p, q, 0.28, beam, { n: 4, cap: false }); if (i % 3 === 0 && !(Math.abs(p[0]) < 9 && p[1] < CY)) { n.rod([p[0], p[1], 0], p, 0.2, beam, { n: 7, cap: false }); n.stop(box4(p[0] - 0.25, p[1] - 0.25, p[0] + 0.25, p[1] + 0.25), 6); } });
  const cars = (t0, hue, m) => { const body = skin(hue, "plain", { gloss: 0.6 }); for (let k = 0; k < m; k++) { const p = track(t0 + k * 0.047), q = track(t0 + k * 0.047 + 0.02); n.put(p[0], p[1], p[2] + 0.3, (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, () => { n.box(-1.55, -0.85, 0.05, 1.55, 0.85, 0.95, body, { faces: "NSEWTB" }); n.box(-1.4, -0.78, 0.95, 1.4, 0.78, 1.8, pane, { faces: "NSEW" }); n.box(-1.55, -0.9, 1.8, 1.55, 0.9, 2, body, { faces: "NSEWT" }); for (const x of [-1.45, 0, 1.45]) n.box(x - 0.08, -0.84, 0.95, x + 0.08, 0.84, 1.8, body, { faces: "NSEW" }); }); } };
  cars(1.86, "#E2B22E", 4); cars(1.0, "#C8322F", 4); cars(4.05, "#2E9A8C", 4);
  // 왼쪽 집 위를 지나 한 바퀴 도는 붉은 길
  const way = []; for (let i = 0; i <= 10; i++) way.push([-86 + i * 2.6, 127.5, 16 - 5.5 * Math.sin((i / 10) * Math.PI * 0.5)]); for (let i = 1; i <= 16; i++) { const t = (i / 16) * Math.PI * 2; way.push([-60 + Math.sin(t) * 5, 127.5 - (i / 16) * 1.8, 15.5 - Math.cos(t) * 5]); } for (let i = 1; i <= 14; i++) way.push([-60 + i * 3, 125.7 + (i / 14) * 3.4, 10.5 + Math.sin((i / 14) * Math.PI * 1.5) * 2.4]);
  const rail = skin("#C8322F", "metal", { gloss: 0.5 }); for (let i = 0; i + 1 < way.length; i++) { const [a, b] = [way[i], way[i + 1]]; for (const d of [-0.45, 0.45]) n.rod([a[0], a[1] + d, a[2]], [b[0], b[1] + d, b[2]], 0.09, rail, { n: 4, cap: false }); n.rod([a[0], a[1] - 0.45, a[2]], [a[0], a[1] + 0.45, a[2]], 0.06, rail, { n: 4, cap: false }); if (i % 5 === 0 && (i < 11 || i > 26)) n.rod([a[0], a[1], 0], a, 0.16, white, { n: 6, cap: false }); }
}
function balloons(n) {
  const pairs = [["#D8552F", "#F0C04A"], ["#2F8F6A", "#EDE3C8"], ["#C8322F", "#F4EDE0"], ["#E3A52C", "#C96A2B"], ["#3C78B4", "#F0E4C2"], ["#B5427A", "#F2D7A8"]].map((p) => p.map((h) => skin(h, "cloth"))), spots = [2, 6, 10, 14, 18, 23, 27, 31, 35, 40], off = 7;
  RIM.forEach(([x, y, a, b], i) => { const [p, q, c, d] = RIM[(i + 1) % RIM.length]; n.rod([x + a * off, y + b * off, ROOF - 0.7], [p + c * off, q + d * off, ROOF - 0.7], 0.14, dark, { n: 4, cap: false }); });
  spots.forEach((i, k) => { const [x, y, a, b] = RIM[i % RIM.length], X0 = x + a * off, Y = y + b * off, H = 19.6 + (k % 3) * 1.1; if (Math.abs(X0) > X - 3 || Y > Y1 - 3 || Y < Y0 + 3) return; const s = pairs[k % 6]; for (let g = 0; g < 10; g++) n.lathe(X0, Y, [[0.5, H], [1.5, H + 1.2], [2, H + 2.6], [1.75, H + 3.9], [0.9, H + 4.7], [0, H + 4.95]], s[g % 2], { n: 1, from: g * 36, to: g * 36 + 36 }); n.rod([X0, Y, H + 4.9], [X0, Y, ROOF - 0.7], 0.05, dark, { n: 4, cap: false }); n.box(X0 - 0.7, Y - 0.7, H - 2.2, X0 + 0.7, Y + 0.7, H - 1.2, wood, { faces: "NSEWB" }); for (const u of [-0.65, 0.65]) for (const v of [-0.65, 0.65]) n.rod([X0 + u, Y + v, H - 1.2], [X0 + u * 0.7, Y + v * 0.7, H + 0.1], 0.025, dark, { n: 4, cap: false }); });
}

// ── 나무와 등, 의자 ─────────────────────────────────────────

function garden(n) {
  const roll = dice(41), tree = (x, y, k = 1) => { n.rod([x, y, 0.4], [x, y, 2.4 * k], 0.12, wood, { n: 5, cap: false }); n.lathe(x, y, [[0, 1.9 * k], [1.3 * k, 2.6 * k], [1.5 * k, 3.5 * k], [0.9 * k, 4.6 * k], [0, 5 * k]], roll() < 0.5 ? leafS : leafD, { n: 7 }); n.box(x - 0.7, y - 0.7, 0, x + 0.7, y + 0.7, 0.55, clay, { faces: "NSEWT", stop: true }); };
  for (let i = 0; i < 20; i++) { const t = ((i + 0.5) / 20) * Math.PI * 2, x = CX + (RX + 9) * Math.cos(t), y = CY + (RY + 9) * Math.sin(t); if ((Math.abs(x) < 9 && y < CY) || y > 130) continue; tree(x, y, 0.85 + roll() * 0.3); }
  for (const x of [-72, -40, -26, 26, 40, 72]) tree(x, 71.5, 1.1);
  for (const [x, y] of [[-20, 75], [20, 75], [-6.5, 64], [6.5, 64], [-38, 124], [38, 124], [-74, 84], [74, 84], [-74, 114], [74, 114], [-46, 76], [46, 76]]) { n.lathe(x, y, [[0.22, 0], [0.09, 0.5], [0.06, 3.4], [0.1, 3.5]], dark, { n: 6 }); n.lathe(x, y, [[0.1, 3.5], [0.3, 3.7], [0.3, 4.1], [0, 4.35]], bulb, { n: 8 }); n.lamp(x, y, 4.7, { power: 15, warm: 0.7, show: false }); n.stop(box4(x - 0.15, y - 0.15, x + 0.15, y + 0.15), 3.5); }
  for (const [x, y, d] of [[-14, 68, 0], [14, 68, 0], [-34, 78, 30], [34, 78, -30], [-30, 127, 180], [30, 127, 180]]) n.put(x, y, 0, d, () => { n.box(-1, 0, 0.42, 1, 0.5, 0.48, wood, { faces: "NSEWT" }); n.box(-1, -0.04, 0.55, 1, 0.02, 0.95, wood, { faces: "NSEWT" }); for (const u of [-0.85, 0.85]) n.box(u - 0.04, 0, 0, u + 0.04, 0.45, 0.42, dark, { faces: "NSEW" }); n.stop(box4(-1, -0.05, 1, 0.5), 0.95); });
  // 파라솔 탁자와 먹거리 수레
  const hues = [red, tileB, gold, jade]; for (const [x, y] of [[48, 74], [54, 70], [60, 75], [66, 70], [-48, 72], [-55, 76], [-62, 70], [46, 124], [53, 120], [-22, 129], [22, 129]]) { const k = Math.abs(Math.round(x)) % 4; n.lathe(x, y, [[0.3, 0], [0.05, 0.1], [0.05, 0.72], [0.62, 0.74], [0.62, 0.78], [0.04, 0.79], [0.04, 2.4]], white, { n: 9 }); for (let g = 0; g < 8; g++) { const o = { n: 1, from: g * 45, to: g * 45 + 45 }; n.lathe(x, y, [[1.5, 2.15], [0, 2.75]], g % 2 ? cream : hues[k], o); n.lathe(x, y, [[0, 2.72], [1.5, 2.13]], cream, o); } for (let g = 0; g < 4; g++) { const t = g * 1.571 + 0.6, u = x + Math.cos(t) * 1.05, v = y + Math.sin(t) * 1.05; n.box(u - 0.2, v - 0.2, 0.42, u + 0.2, v + 0.2, 0.46, hues[(k + 1) % 4], { faces: "NSEWT" }); n.rod([u, v, 0], [u, v, 0.42], 0.04, dark, { n: 4, cap: false }); } n.stop(box4(x - 1.1, y - 1.1, x + 1.1, y + 1.1), 0.8); }
  for (const [x, y, d, w, k] of [[-18, 65, -30, "솜사탕", 0], [18, 65, 30, "츄러스", 1], [-44, 121, 200, "팝콘", 2], [70, 86, 90, "음료", 3]]) n.put(x, y, 0, d, () => { n.box(-1.2, -0.6, 0.5, 1.2, 0.6, 1.1, hues[k], { faces: "NSEWT" }); n.box(-1.3, -0.7, 2.3, 1.3, 0.7, 2.45, cream, { faces: "NSEWB" }); for (let i = 0; i < 8; i++) { const a = -1.4 + i * 0.35; n.sheet([a + 0.35, 0.85, 2.4], [a, 0.85, 2.4], [a, 0, 2.95], [a + 0.35, 0, 2.95], i % 2 ? cream : hues[k]); n.sheet([a, -0.85, 2.4], [a + 0.35, -0.85, 2.4], [a + 0.35, 0, 2.95], [a, 0, 2.95], i % 2 ? cream : hues[k]); } for (const u of [-1.1, 1.1]) { for (const v of [-0.5, 0.5]) n.rod([u, v, 1.1], [u, v, 2.35], 0.03, brass, { n: 4, cap: false }); n.rod([u - 0.05, 0.62, 0.4], [u + 0.05, 0.62, 0.4], 0.4, wood, { n: 10 }); } n.sign(0, 0.61, 0.8, 1.6, 0.4, w, { ink: "#FFF6E0", weight: 800 }); n.stop(box4(-1.3, -0.7, 1.3, 0.8), 2.4); });
  // 하늘거리는 푸른 등과 지붕 밑의 큰 등
  const jelly = skin("#C9D4FF", "plain", { emit: 0.8 }), hem = skin("#5B5BEA", "plain", { emit: 0.55 }); for (const [x, y, h] of [[-15, 70, 9], [16, 72, 10.5], [27, 66, 8.4], [-29, 67, 10], [5, 77, 12], [40, 82, 10]]) { n.lathe(x, y, [[0.95, h], [1, h + 1.3], [0.7, h + 2.1], [0, h + 2.4]], jelly, { n: 9 }); n.lathe(x, y, [[0.6, h - 2.6], [0.95, h]], hem, { n: 9 }); n.rod([x, y, h + 2.4], [x, y, ROOF], 0.02, dark, { n: 4, cap: false }); }
  for (const x of [-60, -22, 22, 60]) for (const y of [64, 128]) n.lamp(x, y, 22, { power: 110, warm: 0.45, show: false }); for (const x of [-78, -42, 42, 78]) n.lamp(x, 97, 23, { power: 110, warm: 0.45, show: false });
}
