// 석촌호수 매직아일랜드: 성, 바위 위의 금빛 돔, 자이로드롭과 자이로스윙, 하늘색 궤도, 파란 지붕의 나무 골조 집들.
// 자리는 항공사진과 지도의 도형에서, 모양은 거리와 하늘에서 찍은 사진에서 재었다. 모두 0_0에서 잰 자리로 적는다.
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae2";
import { long, mix, out, roll, sheet, shift, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae2";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae2";

const BLUE = paint("#4E9CCB", 0.3), TRACK = paint("#7FC4DE", 0.35), GOLD = paint("#D8B04A", MADE.metal), CREAM = paint("#EAE3D8", MADE.stone), ROSE = paint("#D9BDB2", MADE.stone), RED = paint("#C23A36", 0.2), GREEN = paint("#5D9A5B", 0.12), LILAC = paint("#C9A6CC", 0.12), NAVY = paint("#2F5FA8", 0.25);

const SOAK = -2.4; // 섬 안의 물가까지 내려가는 바닥
// 이가 빠진 난간벽
const teeth = (m, ring, h, skin, step = 1.7) => { if (m.lod) return; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(long(a, b) / step)), t = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; for (let k = 0; k < n; k++) { const p = mix(a, b, (k + 0.5) / n); m.box(p[0], p[1], (step * 0.52 * long(a, b)) / n / step, 0.42, h, h + 0.8, skin, { turn: t }); } }); };
// 둥근 탑과 고깔 지붕: 위쪽이 조금 넓은 머리, 깃대
function turret(m, a, b, r, low, high, cone, { skin = "castle", roof = "slateBlue", flag = true } = {}) {
  const n = m.lod ? 8 : 16, head = Math.min(2.6, (high - low) * 0.3); low = low || SOAK;
  m.lathe(a, b, [[r, low], [r, high - head], [r * 1.24, high - head + 0.7], [r * 1.24, high]], skin, { n }); if (!cone) { m.cap(circle(a, b, r * 1.24, n), high, "roof"); if (!m.lod) teeth(m, circle(a, b, r * 1.12, 10), high, CREAM, 1); return; }
  m.lathe(a, b, [[r * 1.42, high - 0.1], [r * 0.62, high + cone * 0.5], [0.05, high + cone]], roof, { n }); if (m.lod < 2 && flag) m.rod([a, b, high + cone - 0.3], [a, b, high + cone + cone * 0.22 + 0.6], 0.09, GOLD, { sides: 4 });
  if (!m.lod) for (const t of [0.8, 2.6, 4.5]) { const h = low + (high - low) * 0.55, [x, y] = [Math.cos(t), Math.sin(t)]; m.box(a + x * r, b + y * r, 0.5, 0.5, h, h + 1.3, NAVY, { turn: (t * 180) / Math.PI }); }
}
// 박공집: 나무 골조를 드러낸 벽과 가파른 지붕
function house(m, a, b, wide, deep, tall, rise, turn = 0, { roof = "slateBlue", skin = "timber", base = 0 } = {}) {
  const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180), at = (x, y) => [a + x * c - y * s, b + x * s + y * c], [p, q, r, o] = [[-wide / 2, -deep / 2], [wide / 2, -deep / 2], [wide / 2, deep / 2], [-wide / 2, deep / 2]].map(([x, y]) => at(x, y)), h = base + tall, k = h + rise, e = 0.5; if (!base) m.plinth([p, q, r, o], CREAM, -SOAK);
  m.ring([p, q, r, o], base, h, skin, { v: 0 }); const [w, v] = [at(-wide / 2, 0), at(wide / 2, 0)]; m.plate([[...q, h], [...r, h], [...v, k]], skin); m.plate([[...o, h], [...p, h], [...w, k]], skin);
  const lap = (y, z) => [[-wide / 2 - e, y], [wide / 2 + e, y]].map(([x, t]) => [...at(x, t), z]), drop = (e * rise) / (deep / 2), [A, B] = lap(-deep / 2 - e, h - drop), [C, D] = lap(deep / 2 + e, h - drop), [E, F] = lap(0, k); m.plate([A, B, F, E], roof, { both: !m.lod }); m.plate([D, C, E, F], roof, { both: !m.lod });
  m.solid([p, q, r, o], h);
}

// ── 매직캐슬: 흰 성과 파란 고깔 지붕. 북쪽은 어드벤처에서 오는 다리, 남쪽은 광장으로 난 아치 문 ──
export function castle(m) {
  m.frame(9358.6, 287.4, 0.866, 0.5, 0, 0.2);
  const yard = rect(-13, -11, 13, 11), mid = rect(-9, -7, 9, 8), keep = rect(-5.4, -3.4, 5.4, 5.6), tall = rect(-3.4, -1.6, 3.4, 4.2); for (const [r, low, high] of [[yard, 0, 9.4], [mid, 8, 17], [keep, 16, 25], [tall, 24, 32]]) { m.ring(r, low, high, "castle"); if (!low) m.plinth(r, "castle", -SOAK); m.cap(r, high, "roof"); teeth(m, r, high, CREAM); m.solid(r, high); }
  turret(m, 0, 1.3, 2.5, 31, 38, 11.5); turret(m, 4.6, 4.4, 1.5, 24, 34.5, 7); turret(m, -4.6, 4.6, 1.5, 22, 31, 6.4); turret(m, 4.8, -2.8, 1.4, 20, 28.5, 6); turret(m, -4.8, -2.8, 1.4, 20, 30, 6.4);
  for (const [a, b, r, h, c] of [[-9, -7, 1.9, 20, 6.6], [9, -7, 1.9, 21.5, 6.8], [9, 8, 1.7, 23, 6.4], [-9, 8, 1.7, 19, 6], [-13, -11, 2.4, 13, 6.4], [13, -11, 2.4, 14, 6.6], [13, 11, 2.2, 13, 6], [-13, 11, 2.2, 12.4, 6], [-4.4, -11.4, 1.5, 15.4, 5.6], [4.4, -11.4, 1.5, 15.4, 5.6]]) turret(m, a, b, r, 0, h, c);
  // 비탈 지붕과 문
  m.plate([[-9, -7.2, 13], [9, -7.2, 13], [5.6, -3.5, 20], [-5.6, -3.5, 20]], "slateBlue"); m.plate([[9.2, -7, 13], [9.2, 8, 13], [5.6, 5.6, 20], [5.6, -3.5, 20]], "slateBlue"); m.plate([[-9.2, 8, 13], [-9.2, -7, 13], [-5.6, -3.5, 20], [-5.6, 5.6, 20]], "slateBlue");
  if (m.lod < 2) { for (const [b, s] of [[-11.12, -1], [11.12, 1]]) { const gate = arc(0, 4.2, 2.5, 0, 180, 12), P = [[-2.5, 0], [2.5, 0], ...gate]; m.plate((s < 0 ? P : [...P].reverse()).map(([a, h]) => [a, b, h]), "dark"); for (let i = 0; i < 12; i++) m.rod([gate[i][0], b, gate[i][1]], [gate[i + 1][0], b, gate[i + 1][1]], 0.32, ROSE, { sides: 5 }); }
    for (const a of [-7.4, 7.4]) m.wall([a - 0.9, -11.15], [a + 0.9, -11.15], 2.4, 8.2, BLUE); m.box(0, -11.3, 2, 0.3, 7.6, 9.8, GOLD); }
  // 광장으로 도는 흰 난간 다리
  for (const s of [-1, 1]) { const w = arc(s * 17, -1, 6.4, s > 0 ? -90 : 90, s > 0 ? 90 : 270, m.lod ? 5 : 12); m.bend(w, SOAK, 5.4, "castle"); m.bend([...w].reverse(), SOAK, 5.4, "castle"); m.bend(w, 5.2, 5.9, CREAM); }
  if (!m.lod) { for (const [a, b] of [[-13, -11.4], [-4, -11.4], [4.6, -11.4]]) m.wash([a, b], [a + 8, b], 0, 12, "cyan", { power: 1 }); for (const [p, q, low, high] of [[[-9, -7.2], [9, -7.2], 9, 24], [[-5.4, -3.6], [5.4, -3.6], 17, 34], [[13.2, -10], [13.2, 10], 0, 16], [[-13.2, 10], [-13.2, -10], 0, 16]]) m.wash(p, q, low, high, "violet", { power: 1 }); m.pool(0, -18, 16, 1); m.rim(yard, 9.6, "gold", { width: 0.4 }); m.rim(mid, 17.2, "gold", { width: 0.4 }); m.rim(keep, 25.2, "gold", { width: 0.4 }); }
}

// ── 아틀란티스: 바위 언덕 위의 흰 궁전과 금빛 꼭지의 돔 ──
export function atlantis(m) {
  m.frame(9285, 281, 0.97, -0.24, 0, 0.7);
  const out0 = [[-14.6, -14], [-7, -15.6], [2, -16.4], [10, -17], [15.4, -13], [15, -3], [11, 3], [11.6, 10], [5, 13.6], [-6, 14.4], [-16, 12.6], [-19.6, 6], [-19, -6]], jag = (i, k) => (Math.sin(i * 12.9 + k * 78.2) * 43758.5) % 1, n = out0.length;
  const rows = [0, 0.25, 0.5, 0.75, 1].map((t, k) => { const r = out0.map(([a, b], i) => { const s = 1.06 - 0.3 * t ** 1.4 + jag(i, k) * 0.05; return [a * s, b * s, (t ? t * 13.5 : SOAK) + (t && t < 1 ? jag(i + 3, k) * 1.4 : 0)]; }); return [...r, r[0]]; }); sheet(m, rows, "rock", { closed: true }); m.cap(rows[4].slice(0, -1).map(([a, b]) => [a, b]), 13.5, "rock");
  const hall = rect(-11, -7, 6, 8), wing = rect(1, -9, 9, 3); for (const [r, h] of [[hall, 20], [wing, 17.4]]) { m.ring(r, 12, h, "castle"); m.cap(r, h, "roof"); teeth(m, r, h, CREAM); }
  m.lathe(-3, 1, [[7.2, 19.6], [7.2, 22.4, "castle"], [6.9, 24.4, "domeGrey"], [5.4, 27.2, "domeGrey"], [3, 29, "domeGrey"], [0.8, 29.7, "domeGrey"], [0.8, 30.6, GOLD], [1.1, 31.4, GOLD], [0.1, 33.6, GOLD]], "domeGrey", { n: m.lod ? 12 : 24, smooth: true });
  const onion = (a, b, r, low, h) => { m.lathe(a, b, [[r, low], [r, h], [r * 1.3, h + 0.4], [r * 1.3, h + 0.9]], "castle", { n: m.lod ? 8 : 14 }); m.lathe(a, b, [[r, h + 0.9], [r * 1.24, h + 0.9 + r * 0.9], [r * 0.8, h + 0.9 + r * 2], [0.12, h + 0.9 + r * 3.4], [0.05, h + 2.4 + r * 3.6]], GOLD, { n: m.lod ? 8 : 14, smooth: true }); };
  for (const [a, b, r, h] of [[8.4, -1, 2.1, 27], [4.4, -8.6, 1.5, 22], [10, 2.4, 1.2, 21], [-11, -7, 1.2, 22], [-11, 8, 1.2, 22], [6, 8, 1.2, 21], [1.4, -9.4, 1.1, 19.6]]) onion(a, b, r, 11, h); m.solid(out0, 13.5); m.solid(hall, 20);
  if (m.lod < 2) { m.plate([[4, -9.1, 13.5], [7, -9.1, 13.5], [7, -9.1, 15.6], [5.5, -9.1, 17], [4, -9.1, 15.6]], "dark"); for (const s of [-1.6, 1.6]) sheet(m, Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = 15 + t * 22, b = -10 - t * 6, h = 13 * (1 - t) ** 1.6 + 0.6; return [[a + s * 0.3 - 0.5, b + s, h], [a + s * 0.3 + 0.5, b + s + 0.4, h]]; }).reverse(), TRACK, { both: true }); }
  if (!m.lod) { m.wash([-19, -14], [15, -17], 0, 14, "warm", { power: 0.8 }); m.rim(circle(-3, 1, 7.4, 20), 22.6, "gold", { width: 0.5 }); }
}

// ── 놀이기구와 집들 ──
export function rides(m) {
  // 자이로드롭: 78 m 기둥과 고리 의자, 꼭대기의 네모난 머리
  m.frame(9406, 267, 0.95, 0.31, 0, 0.3); const T = 74, n = m.lod ? 10 : 22;
  m.lathe(0, 0, [[7, SOAK], [7, 0], [6.4, 1.6, GOLD], [2.6, 1.8, "roof"], [2.1, 3, STEEL], [2.05, 26, "gyroBlue"], [2, T, WHITE]], WHITE, { n }); m.box(0, 0, 9.4, 9.4, T - 1, T + 5.4, WHITE, { roof: "roof" }); if (m.lod < 2) { m.lathe(0, 0, [[2.4, 9], [5.6, 9.2, STEEL], [6, 10, RED], [6, 11.4, NAVY], [5.2, 11.8, STEEL], [2.4, 12, STEEL]], STEEL, { n }); m.rod([0, 0, T + 5], [0, 0, T + 17], 0.24, RED, { sides: 5 }); for (let k = 0; k < 24; k++) { const t = (k / 24) * Math.PI * 2; m.box(Math.cos(t) * 6.1, Math.sin(t) * 6.1, 0.5, 0.7, 7.8, 10, k % 2 ? RED : NAVY, { turn: (t * 180) / Math.PI }); } }
  for (const f of [0, 90, 180, 270]) m.sign("롯데월드", 4.75 * Math.cos((f * Math.PI) / 180), 4.75 * Math.sin((f * Math.PI) / 180), T + 1.2, f, 2.1, { most: 8, ink: "#C8202C", glow: 3.4 }); [..."GYRODROP"].forEach((c, k) => { for (const f of [225, 45]) m.sign(c, 2.12 * Math.cos((f * Math.PI) / 180), 2.12 * Math.sin((f * Math.PI) / 180), 56 - k * 3.1, f, 2.3, { most: 3, ink: "#26364E", glow: 2.6 }); });
  if (!m.lod) for (let k = 0; k < 4; k++) { const [x, y] = [[2.2, 0], [0, 2.2], [-2.2, 0], [0, -2.2]][k]; m.line([x, y, 12], [x, y, T], ["cyan", "violet"][k % 2], { width: 0.7 }); } m.solid(circle(0, 0, 7, 12), 1.8); m.solid(circle(0, 0, 2.2, 8), T);
  // 번지드롭
  m.frame(9378, 325, 0.95, 0.31, 0, 0.6); m.lathe(0, 0, [[4, SOAK], [4, 0.6, CREAM], [1.6, 0.8, CREAM], [1.4, 36, WHITE]], WHITE, { n: 10 }); m.box(0, 0, 5, 5, 35, 38.6, WHITE, { roof: "roof" }); if (m.lod < 2) { m.box(0, 0, 5.6, 5.6, 6, 7.4, RED); [..."BUNGEEDROP"].forEach((c, k) => m.sign(c, 0, -1.45, 30 - k * 1.9, 270, 1.4, { most: 2, ink: "#26364E" })); } m.solid(circle(0, 0, 2.6, 8), 36);
  // 자이로스윙: 두 다리 사이로 매달린 원반
  m.frame(9336, 217, 0.87, 0.5, 0, 0.4); m.box(0, 0, 21, 17, SOAK, 1.6, "castle", { roof: "roofGreen" });
  for (const s of [-1, 1]) for (const t of [-1, 1]) m.rod([s * 9.4, t * 7, 1.4], [s * 3, 0, 27], 0.62, CREAM, { sides: 7 }); m.box(0, 0, 9, 3.4, 25.6, 29.8, CREAM, { roof: "roof" }); m.rod([0, 0, 27], [3.4, -4, 6.4], 0.6, RED, { sides: 7 });
  if (m.lod < 2) { m.lathe(3.6, -4.2, [[0.4, 4.6], [5, 4.6, GOLD], [5.3, 5.4, WHITE], [1, 7.4, WHITE]], WHITE, { n: 20 }); for (let k = 0; k < 20; k++) { const t = (k / 20) * Math.PI * 2; m.box(3.6 + Math.cos(t) * 5, -4.2 + Math.sin(t) * 5, 0.6, 0.6, 4, 5.8, k % 2 ? BLUE : RED, { turn: (t * 180) / Math.PI }); } }
  if (!m.lod) { for (const s of [-1, 1]) for (const t of [-1, 1]) m.line([s * 9.4, t * 7, 1.6], [s * 3, 0, 27], "gold", { width: 0.6 }); } m.solid(rect(-10.5, -8.5, 10.5, 8.5), 1.6);
  // 낮고 흰 돔과 천막들
  m.frame(9315, 238.6, 0.95, 0.3, 0, 0.9); m.lathe(0, 0, [[9.6, SOAK], [9.6, 4.6, "castle"], [10, 5, CREAM], [8.4, 7.6, CREAM], [5, 9.6, CREAM], [1.4, 10.6, CREAM], [0.1, 11.4, CREAM]], CREAM, { n: m.lod ? 12 : 26 }); m.solid(circle(0, 0, 9.6, 12), 8);
  for (const [x, y, r, h, c, d] of [[9413, 296, 6.6, 4.4, "tentRed", RED], [9392, 334.3, 5, 4.2, "tentGreen", GREEN]]) { m.frame(x, y, 1, 0, 0, 0.4); m.lathe(0, 0, [[r * 1.06, h - 0.9], [r * 1.06, h, d], [r * 0.5, h + 2.1, c], [0.1, h + 4, c]], c, { n: m.lod ? 8 : 16 }); if (m.lod < 2) { for (let k = 0; k < 8; k++) { const t = (k / 8) * Math.PI * 2; m.column(Math.cos(t) * r * 0.94, Math.sin(t) * r * 0.94, 0.14, 0, h, WHITE); } m.lathe(0, 0, [[1.6, 0], [1.6, h, LILAC]], LILAC, { n: 12 }); m.rod([0, 0, h + 3.8], [0, 0, h + 5.4], 0.08, GOLD, { sides: 4 }); } if (!m.lod) { m.rim(circle(0, 0, r * 1.08, 16), h - 0.4, "gold", { width: 0.5 }); m.pool(0, 0, r * 2, 0.9); } }
}

// 파란 지붕의 마을과 폐허가 된 요새
export function village(m) {
  m.frame(9385.7, 241.1, 0.866, 0.5, 0, 0.45);
  m.plinth(rect(-13, -6, 12, 8), "castle", -SOAK); m.block(rect(-13, -6, 12, 8), 0, 9.4, "castle", "deckRoof", 1); m.solid(rect(-13, -6, 12, 8), 9.4);
  house(m, -13, -7, 11, 8, 8.6, 5, 0); house(m, -1, -10, 9, 8, 9, 5.4, 90); house(m, 8, -9, 9, 8, 7.4, 5, 0); house(m, 12.6, 3, 9, 7.6, 8, 4.6, 90); house(m, 3, 9, 10, 7, 7.4, 4.4, 0); house(m, -9, 8.6, 8, 7, 7, 4.2, 0, { roof: "slateGreen" }); turret(m, -15.6, 3, 2.3, 0, 13, 6, { roof: "slateGreen" }); turret(m, 5, -3.6, 2, 9, 14.6, 6.6, { roof: "slateGreen" });
  m.frame(9437.8, 287.9, 0.97, -0.24, 0, 0.75); house(m, -6, 8, 10, 8, 7.4, 4.6, 0); house(m, 6, 12, 12, 8, 7, 4.6, 0); house(m, -9, -3, 9, 7.6, 8.4, 5, 90, { roof: "slateGreen" }); house(m, -4, -13, 10, 8, 7, 4.6, 20); house(m, 11, -2, 13, 8, 5.6, 4, 90); turret(m, -12, 4, 2.1, 0, 12, 5.8); turret(m, -10, -12, 1.8, 0, 10.6, 5.2, { roof: "slateGreen" });
  for (const [x, y, w, d, h, r, t, roof] of [[9348.6, 259.4, 7, 6, 4.6, 3, 340, "slateRed"], [9355.6, 248, 7, 6, 4.4, 3, 25, "slateBlue"], [9354.4, 240, 8, 6, 4.4, 3, 30, "slateBlue"], [9341, 231.6, 9, 6, 4.2, 3, 340, "slateGreen"], [9351.6, 221.6, 9, 7, 4, 3, 30, "slateLilac"], [9366, 333, 9, 12, 6, 4, 30, "slateGreen"], [9372, 338.6, 5, 9, 4.6, 3, 28, "slateBlue"], [9387, 312, 9, 6, 4.4, 3, 30, "slateBlue"], [9406.5, 320, 11, 7, 5, 3.4, 27, "slateLilac"], [9405, 309, 5, 10, 4.4, 3, 28, "slateBlue"], [9420, 311, 16, 8, 4.4, 3, 345, "slateLilac"], [9399, 284, 9, 7, 5.4, 3.6, 60, "slateLilac"], [9414, 276, 11, 5, 4.4, 3, 300, "slateBlue"], [9311, 300, 14, 17, 5.4, 4.4, 30, "slateDark"], [9323.4, 281, 9, 7, 4, 3, 300, "slateDark"]]) { if (m.lod > 1) continue; m.frame(x, y, 1, 0, 0, (x * 0.37) % 1); house(m, 0, 0, w, d, h, r, t, { roof }); }
  // 요새: 무너진 흰 성벽과 둥근 탑
  m.frame(9406.9, 355, 0.866, 0.5, 0, 0.15); const fort = rect(-9, -10, 8, 9); m.ring(fort, 0, 8, "castle"); m.plinth(fort, "castle", -SOAK); m.cap(fort, 7.4, "roofGreen"); teeth(m, fort, 8, CREAM); turret(m, -8, 7, 3.4, 0, 14.4, 0); turret(m, 7, 8, 2.6, 0, 11, 0); turret(m, -9, -9, 2.4, 0, 10, 0); turret(m, 8, -10, 2.4, 0, 9.4, 0); m.solid(fort, 8);
}

// ── 하늘색 궤도와 다리의 고깔탑 ──
export function monorail(m) {
  m.frame(9345, 310, 1, 0, 0, 0.5);
  const stops = [[9309, 388], [9306.5, 362], [9307, 340], [9319, 318], [9329, 300], [9331.5, 283], [9327, 268], [9323.5, 254], [9333, 243], [9347, 243.6], [9358, 252], [9372, 258.4], [9388, 263.4], [9397, 258.4], [9408, 256], [9417.6, 263], [9420.4, 277], [9421, 291], [9412, 305.6], [9398, 311.6], [9386, 305.6], [9374, 314], [9362, 332], [9351, 350], [9337, 365], [9320, 377]].map(([x, y]) => [x - 9345, y - 310]), N = stops.length, H = 10.4, per = m.lod > 1 ? 1 : m.lod ? 2 : 5, path = [];
  for (let i = 0; i < N; i++) for (let k = 0; k < per; k++) { const t = k / per, [p, q, r, s] = [-1, 0, 1, 2].map((d) => stops[(i + d + N) % N]); path.push([0, 1].map((j) => 0.5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * t * t + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * t ** 3))); }
  path.forEach((a, i) => { const b = path[(i + 1) % path.length], d = out(a, b, 0.62), e = [-d[0], -d[1]], P = shift(a, d), Q = shift(b, d), R = shift(b, e), S = shift(a, e); m.wall(P, Q, H - 0.9, H + 0.3, TRACK); m.wall(R, S, H - 0.9, H + 0.3, TRACK); m.plate([[...P, H], [...S, H], [...R, H], [...Q, H]].reverse(), "roof"); if (m.lod < 2) m.plate([[...P, H - 0.9], [...S, H - 0.9], [...R, H - 0.9], [...Q, H - 0.9]], TRACK); if (!m.lod && i % 2 === 0) m.line([...P, H + 0.35], [...Q, H + 0.35], "cyan", { width: 0.3 }); });
  if (m.lod < 2) path.forEach((a, i) => { if (i % (per * 1) || i % (per * 2) === per) return; m.column(a[0], a[1], 0.34, SOAK, H - 0.9, CREAM); });
  // 궤도를 달리는 차
  if (m.lod < 2) for (const from of [0.12, 0.62]) for (let k = 0; k < 4; k++) { const i = Math.floor(from * path.length) + k * (m.lod ? 1 : 1), a = path[i % path.length], b = path[(i + 1) % path.length], c = mix(a, b, 0.5); m.box(c[0], c[1], Math.min(3.1, long(a, b) * 0.94), 1.7, H + 0.35, H + 2.4, k === 0 ? RED : CREAM, { turn: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, roof: BLUE }); }
  // 다리 위의 탑
  for (const [x, y, r, h] of [[9313.4, 361.4, 1.7, 9], [9324.4, 367.4, 1.7, 9], [9328, 336.4, 1.7, 8], [9337, 341.4, 1.7, 8]]) turret(m, x - 9345, y - 310, r, SOAK, h, 5.6);
  if (m.lod < 2) for (const s of [-1, 1]) { const line = [[9308.6, 372], [9318, 356], [9328, 338], [9338, 321], [9346, 307]].map(([x, y]) => shift([x - 9345, y - 310], [s * 4.1, s * 2.4])); for (let i = 0; i + 1 < line.length; i++) { m.wall(line[i], line[i + 1], -1, 1.1, "castle"); m.wall(line[i + 1], line[i], -1, 1.1, "castle"); m.rod([...line[i], 1.15], [...line[i + 1], 1.15], 0.22, CREAM, { sides: 5 }); } if (!m.lod) for (const [a, b] of line) { m.lathe(a, b, [[0.42, 1], [0.42, 1.6], [0.1, 2.2]], CREAM, { n: 8 }); m.spot([a, b, 2.4], "warm"); } }
}
