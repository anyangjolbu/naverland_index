// 서울역 둘레: 휘어진 큰 지붕의 서울역, 옛 역사(문화역서울284), 서울스퀘어
import { arc, rect } from "./tour-mason.js?v=20261226songpa";
import { BLACK, DARK, helipad, mass, mix, sheet, STEEL, WHITE } from "./tour-site-kit.js?v=20261226songpa";
import { put } from "./tour-site-hanok.js?v=20261226songpa";
import { cornice, dome, hip, stairs, STONE, VERDE } from "./tour-site-stone.js?v=20261226songpa";
import { MADE, paint } from "./tour-world.js?v=20261226cards3";

const COPPER = paint("#5E8F7C"), PIPE = paint("#C9CFCF", MADE.metal), LEAF = paint("#3C2C22");

// ── 서울역: 선로 위에 활처럼 휘어 앉은 유리 역사 ──
export function station(m) {
  put(m, -2057.5, 5367.8, 0, 60, 60); const C = [2.5, 73.2], from = 236, to = 306, n = m.lod > 1 ? 6 : m.lod ? 12 : 28, at = (r, t) => { const k = (t * Math.PI) / 180; return [C[0] + Math.cos(k) * r, C[1] + Math.sin(k) * r]; }, bow = (r, a = from, b = to, k = n) => Array.from({ length: k + 1 }, (_, i) => at(r, a + ((b - a) * i) / k));
  const O = 167, I = 131, high = (r) => 23.6 - ((r - 146) / 28) ** 2 * 4.6;
  // 아래층과 유리 대합실
  m.bend(bow(O), -2, 6.4, "stationBase"); m.bend(bow(O - 0.6), 6.4, high(O), "stationGlass"); m.bend(bow(I).reverse(), -2, 6.4, "stationBase"); m.bend(bow(I + 0.6).reverse(), 6.4, high(I), "stationGlass");
  for (const [t, s] of [[from, -1], [to, 1]]) { const p = at(O, t), q = at(I, t), wall = (lo, hi, k, more) => (s > 0 ? m.wall(p, q, lo, hi, k, more) : m.wall(q, p, lo, hi, k, more)); wall(-2, 6.4, "stationBase"); wall(6.4, 19, "stationGlass"); m.plate((s > 0 ? [O, 158, 149, 140, I] : [I, 140, 149, 158, O]).map((r) => [...at(r, t), high(r)]).concat((s > 0 ? [I, O] : [O, I]).map((r) => [...at(r, t), 19])), "stationGlass"); }
  // 지붕: 처마가 넓게 나온 얇은 은빛 판과 그 밑의 강철 살
  const over = [173, 164, 155, 146, 137, 127], ends = [from - 3.2, to + 4.4], line = (r, d) => bow(r, ends[0], ends[1]).map((p) => [...p, high(r) + d]);
  sheet(m, over.map((r) => line(r, 1)), "stationRoof"); if (m.lod < 2) { sheet(m, [...over].reverse().map((r) => line(r, 0.2)), "stationSoffit", { dim: 0.12 }); sheet(m, [line(173, 0.2), line(173, 1)], PIPE); sheet(m, [line(127, 0.2).reverse(), line(127, 1).reverse()], PIPE); for (const [t, s] of [[ends[0], -1], [ends[1], 1]]) { const e = over.map((r) => at(r, t)), u = s > 0 ? e : [...e].reverse(), rs = s > 0 ? over : [...over].reverse(); sheet(m, [u.map((p, i) => [...p, high(rs[i]) + 0.2]), u.map((p, i) => [...p, high(rs[i]) + 1])], PIPE); } }
  if (!m.lod) for (let k = 0; k <= 14; k++) { const t = from + ((to - from) * k) / 14; for (const [r, x] of [[O + 0.3, 172], [I - 0.3, 128]]) { m.rod([...at(r, t), 13], [...at(x, t), high(x) + 0.1], 0.16, PIPE, { sides: 5 }); m.rod([...at(r, t), 6.4], [...at(r, t), high(r) + 0.1], 0.2, PIPE, { sides: 5 }); } }
  m.solid([...bow(O, from, to, 8), ...bow(I, from, to, 8).reverse()], 24);
  // 광장 쪽 정면의 이름과 차양
  const p = at(O, to), q = at(I, to), mid = mix(p, q, 0.55), face = to - 270 + 0; m.sign("서울역", mid[0], mid[1], 14.4, face, 3, { ink: "#FFFFFF", glow: 2.6, out: 0.5 }); m.sign("Seoul Station", mid[0], mid[1], 12.6, face, 1.2, { ink: "#FFFFFF", glow: 2.2, out: 0.5 });
  if (m.lod < 2) { const d = [Math.cos((face * Math.PI) / 180), Math.sin((face * Math.PI) / 180)], a = mix(p, q, 0.12), b = mix(p, q, 0.95), z = 5; m.prism([a, [a[0] + d[0] * z, a[1] + d[1] * z], [b[0] + d[0] * z, b[1] + d[1] * z], b], 5.2, 5.7, PIPE, PIPE, { under: WHITE }); m.wall(mix(p, q, 0.3).map((v, i) => v + d[i] * 0.1), mix(p, q, 0.75).map((v, i) => v + d[i] * 0.1), 0, 3.2, "door", { v: 0 }); if (!m.lod) for (const k of [0.2, 0.5, 0.8]) { const g = mix(p, q, k); m.pool(g[0] + d[0] * 5, g[1] + d[1] * 5, 9, 0.9); } }
  // 북쪽의 쇼핑몰: 짙은 유리와 은빛 판, 모서리의 둥근 유리통
  const ring = [[84, -4], [84.3, 23.5], [76.9, 23.5], [75.3, 33.2], [72.1, 38.1], [68.3, 40.9], [68.1, 51.2], [70.5, 51.4], [70.7, 67.2], [49.9, 66.9], [49.7, 87.6], [42.8, 88.8], [43.4, 106.2], [-78.3, 106.2], [-79.8, 45.6], [-84.1, 43.6], [-84.1, -27.2], ...bow(125, 236, 292, m.lod ? 4 : 10)];
  mass(m, ring, -2, 20.5, "stationMall", { side: (i) => (i < 12 ? null : { skin: "stationPanel" }), roof: "deckRoof" }); m.solid(ring, 21); m.lathe(79, 14, [[14.5, -2], [14.5, 21.4]], "stationDrum", { n: m.lod ? 12 : 32, from: -100, to: 130 }); m.lathe(79, 14, [[14.8, 21.4], [14.8, 22.4], [0, 22.6]], STEEL, { n: m.lod ? 12 : 32 });
  if (m.lod < 2) { m.box(83.2, -12, 1.4, 17, 20.4, 27.5, WHITE); m.box(-10, 40, 40, 9, 20.4, 25, "louver"); m.box(-60, 70, 20, 14, 20.4, 26, "louver"); } m.sign("서울역", 83.9, -12, 24.6, 0, 3, { ink: "#1F4E9E", glow: 1.2, out: 0.08 }); m.sign("Seoul Station", 83.9, -12, 22.2, 0, 1.2, { ink: "#1F4E9E", glow: 1.2, out: 0.08 });

}

// ── 문화역서울284: 붉은 벽돌과 화강석, 푸른 돔의 1925년 역사 ──
export function culture(m) {
  put(m, -1979.3, 5500.1, 89.6, 60, 24); const B = "yeokBrick", S = "yeokStone", H = 10.2;
  const body = rect(-36.2, -5.6, 36.2, 12.4); m.ring(body, -2, 1.1, S); m.ring(body, 1.1, H, B); m.solid(body, 13); cornice(m, body, H, 1.2, S, 0.6); hip(m, -36.2, -5.6, 36.2, 12.4, H + 1.2, 2.6, "yeokSlate", { eave: 0.1 });
  for (const s of [1, -1]) { const e = rect(s > 0 ? 25.2 : -36.3, -9.4, s > 0 ? 36.3 : -25.2, -5.6); m.ring(e, -2, 1.1, S); m.ring(e, 1.1, H, B); cornice(m, e, H, 1.2, S, 0.6); m.solid(e, 12); const c = s * 30.7; m.plate([[c - 6, -9.5, H + 1.2], [c + 6, -9.5, H + 1.2], [c + 3, -9.5, H + 3.4], [c, -9.5, H + 4], [c - 3, -9.5, H + 3.4]], S, { both: true }); m.cap(e, H + 1.2, "yeokSlate"); }
  // 가운데 정면: 반달 창이 난 큰 아치
  const c = 0.5, w = 11.6, F = -18.2, por = rect(c - w, F, c + w, -5.6); m.ring(por, -2, 1.1, S); m.ring(por, 1.1, H + 1.4, B); m.solid(por, 14); cornice(m, por, H + 1.4, 1.1, S, 0.6); m.cap(por, H + 2.4, "yeokSlate"); m.vault([c, F + 0.1], [c, 4], 15.4, H - 1, 7.4, "yeokSlate", { n: m.lod ? 6 : 16, ends: S });
  const G = 6.9, low = 7.6, fan = (r, d, skin, h = low) => m.plate([...arc(c, h, r, 0, 180, m.lod ? 8 : 20)].map(([a, k]) => [a, F - d, k]), skin);
  if (m.lod < 2) {
    m.plate([[c - 8, F - 0.35, -1], [c + 8, F - 0.35, -1], [c + 8, F - 0.35, low], ...arc(c, low, 8, 0, 180, 18).map(([a, k]) => [a, F - 0.35, k]), [c - 8, F - 0.35, low]], S); fan(G, 0.4, "yeokFan"); for (let i = 1; i < 6; i++) { const t = (Math.PI * i) / 6; m.rod([c, F - 0.5, low], [c + Math.cos(t) * G, F - 0.5, low + Math.sin(t) * G], 0.13, STONE, { sides: 4 }); }
    m.box(c, F - 0.5, 15, 0.7, low - 0.7, low, STONE); for (const a of [-4.7, 0, 4.7]) { m.plate([[c + a - 1.7, F - 0.42, 0.2], [c + a + 1.7, F - 0.42, 0.2], ...arc(c + a, 4.4, 1.7, 0, 180, 8).map(([x, k]) => [x, F - 0.42, k])], LEAF); m.box(c + a, F - 0.46, 0.1, 0.06, 0.2, 5.6, STONE); }
    m.box(c, F - 2.4, 14.6, 3.8, 6.1, 6.25, "stationGlass", { roof: PIPE, under: PIPE }); if (!m.lod) for (const a of [-7, -2.4, 2.4, 7]) m.rod([c + a, F - 0.4, 8.2], [c + a, F - 4.2, 6.2], 0.06, BLACK, { sides: 4 }); m.sign("문화역서울284", c, F - 4.35, 6.2, 270, 1.1, { ink: "#F4F1E6", glow: 2.4 });
    const disc = (r, d, k) => m.plate(arc(0, 0, r, 0, 342, 19).map(([a, z]) => [c + a, F - d, low + 2 + z]), k); disc(1.1, 0.62, STONE); disc(0.92, 0.66, paint("#F2EFE4", 0.8)); if (!m.lod) { m.box(c, F - 0.72, 0.07, 0.04, low + 2, low + 2.7, BLACK); m.box(c + 0.22, F - 0.72, 0.44, 0.04, low + 1.97, low + 2.04, BLACK); }
    for (const s of [1, -1]) { const x = c + s * (w - 2), y = F + 2.4; m.box(x, y, 3, 3, H + 2.2, H + 6, S); m.box(x, y, 2.2, 2.2, H + 6, H + 7.6, "yeokStone"); cornice(m, rect(x - 1.3, y - 1.3, x + 1.3, y + 1.3), H + 7.4, 0.4, S, 0.3); dome(m, x, y, 1.5, H + 7.8, 1.3, COPPER, { top: 1.1, n: 12 }); }
    stairs(m, c - 9, c + 9, F - 0.35, F - 2, 0.6, { cheek: 0 });
  }
  // 돔: 사방에 반달 창이 난 네모 밑동 위에 얹혔다
  const D = 3.6, r = 7.6, box = rect(c - r, D - r, c + r, D + r); m.ring(box, H, 15.4, B); cornice(m, box, 15.4, 0.7, S, 0.4); m.cap(box, 16.1, "yeokSlate");
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const p = [c + dx * (r + 0.1), D + dy * (r + 0.1)], turn = (k, h) => [p[0] - dy * k, p[1] + dx * k, h], half = (R, h, e) => arc(0, h, R, 0, 180, m.lod ? 6 : 14).map(([k, z]) => { const v = turn(k, z); return [v[0] + dx * e, v[1] + dy * e, z]; }); m.plate(half(5.6, 13.6, 0), S); if (m.lod < 2) { m.plate(half(4.4, 13.6, 0.06), "yeokFan"); if (!m.lod) for (let i = 1; i < 5; i++) { const t = (Math.PI * i) / 5, a = turn(0, 13.6), b = turn(Math.cos(t) * 4.4, 13.6 + Math.sin(t) * 4.4); m.rod([a[0] + dx * 0.12, a[1] + dy * 0.12, a[2]], [b[0] + dx * 0.12, b[1] + dy * 0.12, b[2]], 0.09, STONE, { sides: 4 }); } } }
  dome(m, c, D, 6.9, 16.1, 6.4, COPPER, { n: 32 }); if (m.lod < 2) { m.lathe(c, D, [[1.7, 22], [1.7, 23.6], [2, 23.8], [1.5, 24.6], [0.4, 25.6], [0.1, 26], [0.06, 28]], COPPER, { n: 12 }); for (let k = 0; k < (m.lod ? 0 : 8); k++) { const t = (k / 8) * 360, line = [0, 20, 40, 60, 78].map((e) => { const v = (e * Math.PI) / 180, z = (t * Math.PI) / 180; return [c + Math.cos(z) * Math.cos(v) * 6.98, D + Math.sin(z) * Math.cos(v) * 6.98, 16.1 + Math.sin(v) * 6.48]; }); for (let i = 0; i < 4; i++) m.rod(line[i], line[i + 1], 0.09, VERDE, { sides: 4 }); } }
  if (!m.lod) { m.wash([c - 8, F - 0.4], [c + 8, F - 0.4], 0.4, 15, "warm", { power: 0.8 }); for (const [a, b] of [[-36.2, -25.2], [25.2, 36.3]]) m.wash([a, -9.5], [b, -9.5], 0, H, "warm", { power: 0.7 }); m.wash([-25, -5.7], [c - w, -5.7], 0, H, "warm", { power: 0.7 }); m.wash([c + w, -5.7], [25, -5.7], 0, H, "warm", { power: 0.7 }); for (const a of [-24, -12, 0, 12, 24]) m.pool(a, -24, 10, 0.6); }
}

// ── 서울스퀘어: 붉은 타일의 큰 벽이 밤이면 그림이 되는 건물 ──
export function square(m) {
  put(m, -1788.4, 5459.1, 0.8, 70, 100); const main = rect(-35.1, -50.5, 3.2, 51), low = [[3.2, -49.9], [32.6, -49.9], [37, -39.7], [37, -20], [34, -14.4], [37.2, -6], [37.2, 11], [32.6, 17.5], [32.6, 43.2], [22, 56.6], [3.2, 56.5]];
  mass(m, main, 13, 82, "squareRed", { side: (i) => (i % 2 ? null : { skin: "squareSide" }), roof: "roofGreen" }); mass(m, main, -4, 13, "squareBase", { roof: null }); mass(m, low, -4, 21, "squareBase", { roof: "roof" }); m.solid(main, 90); m.solid(low, 21);
  m.box(-17, 4, 22, 46, 81, 87, "squareSide", { roof: "roof" }); helipad(m, -16, -34, 82, 8, "roofGreen"); m.sign("서울스퀘어", -35.1, 30, 77.5, 180, 3, { ink: "#FFFFFF", glow: 2.4 });
  if (!m.lod) for (let k = 0; k < 8; k++) m.pool(-41, -44 + k * 12.5, 9, 0.6);
  if (m.lod < 2) m.box(-36.4, 0, 3.6, 26, 4.4, 5.2, DARK, { under: WHITE });
}
