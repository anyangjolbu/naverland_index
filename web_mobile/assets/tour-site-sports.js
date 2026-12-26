// 잠실종합운동장: 올림픽주경기장, 야구장, 체육관, 학생체육관, 실내수영장.
// 자리와 크기는 지도의 도형과 항공사진에서, 옆모습은 거리와 하늘에서 찍은 사진에서 재었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae1";
import { awning, DARK, inset, long, mix, out, roll, sheet, shift, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae1";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae1";

const RIB = paint("#CFC9BC", MADE.concrete), LIME = paint("#EDEEEA", 0.1), GREY = paint("#8D9699", MADE.metal), POLE = paint("#9CA4A8", MADE.metal), YELLOW = paint("#E3C33E", 0.1), GREEN = paint("#2F6B4F", 0.12), BASE = paint("#F1F0EA", 0.1);
const rad = (d) => (d * Math.PI) / 180;
// 각도마다 반지름이 다른 고리 [a, b, 바깥 a, 바깥 b]. 끝점은 첫 점과 같다
const ringOf = (n, far, from = 0, to = 360) => Array.from({ length: n + 1 }, (_, i) => { const t = rad(from + ((to - from) * i) / n), [x, y] = far(t); return [x, y, Math.cos(t), Math.sin(t)]; });
// 길쭉한 고리: 반지름이 각도에 따라 부드럽게 변한다
const oval = (ra, rb, p = 2) => (t) => { const c = Math.cos(t), s = Math.sin(t), k = (Math.abs(c / ra) ** p + Math.abs(s / rb) ** p) ** (-1 / p); return [c * k, s * k]; };
const flat = (row) => row.slice(0, -1).map(([a, b]) => [a, b]);

// ── 올림픽주경기장: 조선백자의 선을 옮긴 80개의 콘크리트 갈비, 안장처럼 동서가 높은 지붕 ──
export function olympic(m) {
  m.frame(6956.6, 1059.2, 0, 1, 5, 0.33); // a는 북쪽, b는 서쪽
  const N = [80, 40, 20][m.lod], outer = oval(133, 135, 2.2), inner = oval(112, 88, 2.3), wall = ringOf(N, outer), hole = ringOf(N, inner), high = (a, b) => 36 + 13 * (Math.abs(b) / Math.hypot(a, b)) ** 2, at = (i, t, h) => { const p = wall[i], q = hole[i]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, h]; };
  const side = (i) => { const k = high(...wall[i]); return [[0.05, 0], [0.1, k * 0.2], [0.07, k * 0.42], [0, k * 0.62], [-0.05, k * 0.78]]; }, rows = [0, 1, 2, 3, 4].map((j) => wall.map((_, i) => { const [t, h] = side(i)[j]; return at(i, t + 0.055, h); }));
  sheet(m, rows, "stadWall", { closed: true, windows: true }); m.plinth(flat(rows[0]), "stadWall", 7);
  if (m.lod < 2) for (let i = 0; i < N; i++) { // 갈비 하나: 아래가 넓고 허리가 들어갔다가 지붕 끝에서 밖으로 휜다
    const line = side(i).map(([t, h]) => at(i, t, h)), tip = at(i, -0.075, high(...wall[i]) * 0.9), top = at(i, 0.02, high(...wall[i]) * 0.955), all = [...line, tip, top], d = [-wall[i][3] * 0.85, wall[i][2] * 0.85];
    const back = [...side(i).map(([t, h]) => at(i, t + 0.075, h)), at(i, 0.06, high(...wall[i]) * 0.86), at(i, 0.1, high(...wall[i]) * 0.95)];
    for (let j = 0; j + 1 < all.length; j++) { const [p, q, r, s] = [all[j], all[j + 1], back[j + 1], back[j]], off = (x, k) => [x[0] + d[0] * k, x[1] + d[1] * k, x[2]]; m.plate([off(p, -1), off(p, 1), off(q, 1), off(q, -1)], RIB); if (!m.lod) { m.plate([off(p, 1), off(s, 1), off(r, 1), off(q, 1)], RIB); m.plate([off(s, -1), off(p, -1), off(q, -1), off(r, -1)], RIB); } }
  }
  // 지붕: 바깥에서 안으로 올라갔다가 테에서 살짝 내려온다
  const roof = [[-0.02, 0.9], [0.18, 0.975], [0.55, 1], [0.97, 0.985]].map(([t, k]) => wall.map((p, i) => at(i, t, high(p[0], p[1]) * k))); sheet(m, roof, "stadRoof", { closed: true }); sheet(m, [roof[3], roof[1]].map((r) => r.map(([a, b, h]) => [a, b, h - 1.2])), "stadUnder", { closed: true, dim: 0.6 });
  if (m.lod < 2) { const rim = roof[3]; for (let i = 0; i < N; i++) { m.rod(rim[i], rim[i + 1], 1.1, GREY, { sides: 6 }); if (i % (m.lod ? 2 : 1) === 0) m.rod([roof[0][i][0], roof[0][i][1], roof[0][i][2] + 0.4], [rim[i][0], rim[i][1], rim[i][2] + 0.4], 0.42, RIB, { sides: 4 }); } }
  // 관중석: 아래층과 위층
  const seat = (r0, h0, r1, h1, skin) => sheet(m, [r1, r0].map((r, i) => ringOf(N, oval(...r)).map(([a, b]) => [a, b, i ? h0 : h1])).reverse().map((r) => [...r].reverse()), skin, { closed: true });
  seat([98, 68], 1.8, [113, 90], 10.5, "seatPale"); seat([113, 90], 13.6, [128, 126], 31, "seatRose"); m.bend(flat(ringOf(N, oval(113, 90))).reverse(), 10.5, 13.6, "stadWall", { closed: true }); m.bend(flat(ringOf(N, oval(98, 68))).reverse(), 0, 1.8, LIME, { closed: true });
  // 트랙과 잔디
  const track = flat(ringOf(48, oval(97.6, 67.6, 2.3))), lawn = rect(-54, -35, 54, 35); m.cap(track, 0.5, "track"); m.deck(track, 0.5); m.cap(flat(ringOf(48, oval(84, 46, 2.6))), 0.56, "turf");
  if (!m.lod) { const w = 0.16, bar = (a0, b0, a1, b1) => m.cap(rect(a0, b0, a1, b1), 0.62, LIME); bar(-54, -35, 54, -35 + w); bar(-54, 35 - w, 54, 35); bar(-54, -35, -54 + w, 35); bar(54 - w, -35, 54, 35); bar(-w / 2, -35, w / 2, 35); for (const s of [-1, 1]) { for (const y of [-20, 20]) m.cap(rect(Math.min(s * 54, s * 37.5), y - w / 2, Math.max(s * 54, s * 37.5), y + w / 2), 0.62, LIME); m.cap(rect(s * 37.5 - w / 2, -20, s * 37.5 + w / 2, 20), 0.62, LIME); for (const y of [-3.66, 3.66]) m.rod([s * 54, y, 0.5], [s * 54, y, 3], 0.07, LIME, { sides: 5 }); m.rod([s * 54, -3.66, 3], [s * 54, 3.66, 3], 0.07, LIME, { sides: 5 }); } const c = circle(0, 0, 9.15, 32); c.forEach((p, i) => { const q = c[(i + 1) % 32]; m.cap([p, q, mix(q, [0, 0], 0.018), mix(p, [0, 0], 0.018)], 0.62, LIME); }); for (let k = 1; k < 8; k++) { const r = ringOf(64, oval(84 + k * 1.7, 46 + k * 2.7, 2.5)); for (let i = 0; i < 64; i++) m.cap([[r[i][0] * 1.0011, r[i][1] * 1.0011], [r[i + 1][0] * 1.0011, r[i + 1][1] * 1.0011], [r[i + 1][0], r[i + 1][1]], [r[i][0], r[i][1]]], 0.54, LIME); } }
  if (m.lod < 2) { m.box(102, 0, 1.6, 34, 22, 33, "led", { roof: DARK }); m.box(-102, 0, 1.6, 34, 22, 33, "led", { roof: DARK }); }
  // 네 방향의 문: 바깥의 어두운 입구와 관중석을 뚫고 나온 문
  if (m.lod < 2) for (let i = 0; i < N; i += N / 4) { const j = i + N / 80 | 0, t = rad((j / N) * 360), turn = (j / N) * 360, [x, y] = outer(t), [p, q] = oval(98, 68)(t), d = [-Math.sin(t), Math.cos(t)], e = [Math.cos(t), Math.sin(t)]; m.box(x * 0.965, y * 0.965, 7, 11, -2, 7.4, RIB, { turn }); m.wall([x * 0.965 + e[0] * 3.55 - d[0] * 4.6, y * 0.965 + e[1] * 3.55 - d[1] * 4.6], [x * 0.965 + e[0] * 3.55 + d[0] * 4.6, y * 0.965 + e[1] * 3.55 + d[1] * 4.6], 0, 5.4, "dark"); m.box(p + e[0] * 3, q + e[1] * 3, 7, 7, 0.4, 5.4, LIME, { turn }); m.wall([p - e[0] * 0.55 + d[0] * 2.7, q - e[1] * 0.55 + d[1] * 2.7], [p - e[0] * 0.55 - d[0] * 2.7, q - e[1] * 0.55 - d[1] * 2.7], 0.5, 4.4, "dark"); m.sign(["북문", "서문", "남문", "동문"][Math.round((i / N) * 4)], x * 0.965 + e[0] * 3.6, y * 0.965 + e[1] * 3.6, 5.6, turn, 1.4, { most: 8, ink: "#2F5E9E" }); }
  m.sign("SEOUL OLYMPIC STADIUM", -136, 0, 22, 180, 3.4, { most: 50, ink: "#2F5E9E" });
  if (!m.lod) { const rim = roof[0]; for (let i = 0; i < N; i += 2) m.line(rim[i], rim[i + 2], "white", { width: 0.6 }); for (let i = 0; i < N; i += 4) { const p = wall[i], q = wall[(i + 2) % N]; m.wash([p[0] * 1.01, p[1] * 1.01], [q[0] * 1.01, q[1] * 1.01], 0, 26, "warm", { power: 0.5 }); } }
  const ring = flat(wall), core = flat(ringOf(N, oval(98, 68))); for (let i = 0; i < N; i += m.lod ? 4 : 2) { const s = m.lod ? 4 : 2, j = (i + s) % N; if (i / s % 10 === 0) continue; m.solid([ring[i], ring[j], core[j % core.length], core[i]], 30); } // 열 칸마다 하나씩 들어가는 길을 비운다
}

// ── 잠실야구장: 북쪽 홈을 감싼 지붕과 파란 관중석, 남쪽에 전광판 ──
export function ballpark(m) {
  m.frame(6873.2, 650.9, 0.25, 0.968, 0.7, 0.5); // a는 홈 쪽(북북동), b는 왼쪽(서)
  const N = [72, 36, 18][m.lod], R = 98, high = (t) => 13 + 15.5 * (0.5 + 0.5 * Math.cos(t)) ** 0.8, edge = (r, f) => Array.from({ length: N + 1 }, (_, i) => { const t = rad((i / N) * 360); return [Math.cos(t) * r, Math.sin(t) * r, typeof f === "function" ? f(t) : f]; });
  sheet(m, [edge(R - 3, 0), edge(R - 3.4, (t) => high(t) * 0.5), edge(R, (t) => high(t))], "ballWall", { closed: true, windows: true }); m.plinth(circle(0, 0, R - 3, N), "ballWall", 5);
  if (m.lod < 2) for (let i = 0; i < N; i++) { const t = rad((i / N) * 360), [x, y] = [Math.cos(t), Math.sin(t)], h = high(t); m.rod([x * (R + 1), y * (R + 1), -2], [x * (R - 2), y * (R - 2), h * 0.5], 0.62, RIB, { sides: 5 }); m.rod([x * (R - 2), y * (R - 2), h * 0.5], [x * (R + 1.6), y * (R + 1.6), h], 0.5, RIB, { sides: 5 }); }
  // 그라운드: 홈은 a=54, 외야 담장은 남쪽으로 100~125 m
  const home = [56, 0], fence = (t) => { const d = Math.abs(t); return 100 + 25 * (1 - (d / 45) ** 2) ** 1; }, wall = Array.from({ length: 31 }, (_, i) => { const t = -46 + (92 * i) / 30, r = fence(t); return [home[0] - Math.cos(rad(t)) * r, home[1] + Math.sin(rad(t)) * r]; }), field = [...wall].reverse();
  const back = arc(home[0], home[1], 19, -52, 52, 10), lot = [...back, ...[...wall].reverse()].map((p) => p); const ground = [...arc(home[0], home[1], 19, 230 - 360 + 0, 130, 16).filter(([a]) => a > home[0] - 14), ...field]; m.cap(ground, 0.4, "turf"); m.deck(circle(0, 0, R - 8, 24), 0.4);
  const dirt = (ring, h = 0.46) => m.cap(ring, h, "dirt"); dirt([...arc(home[0], home[1], 8, 0, 360, 24)].slice(0, 24)); const mound = [home[0] - 18.4, 0], base = (s, d) => [home[0] - d * Math.SQRT1_2, s * d * Math.SQRT1_2]; 
  { const f = [...arc(mound[0], 0, 29, 128, 232, 18)], inner = [home[0] - 4, 3], sq = [base(1, 25.4), base(-1, 25.4)]; const skin = [[home[0] - 6, 6], ...f.filter(([a]) => a < home[0] - 12), [home[0] - 6, -6]]; dirt(skin, 0.44); m.cap([[home[0] - 5.6, 0], base(1, 23), [home[0] - 33, 0], base(-1, 23)], 0.48, "turf"); dirt(circle(...mound, 2.8, 18), 0.54); if (!m.lod) m.box(...mound, 0.18, 0.7, 0.5, 0.62, LIME); }
  if (!m.lod) { for (const [a, b] of [base(1, 27.4), base(-1, 27.4), [home[0] - 38.8, 0], home]) m.box(a, b, 0.6, 0.6, 0.46, 0.56, LIME, { turn: 45 }); for (const s of [-1, 1]) { const e = [home[0] - Math.cos(rad(45)) * 98, s * Math.sin(rad(45)) * 98], d = [-0.07, -0.07 * s]; m.cap(s > 0 ? [home, shift(home, [0.14, 0.14]), shift(e, [0.14, 0.14]), e] : [shift(home, [0.14, -0.14]), home, e, shift(e, [0.14, -0.14])], 0.5, LIME); m.rod([...e, 0], [...e, 15], 0.14, YELLOW); m.box(home[0] - 15, s * 24, 20, 3, 0, 2.6, GREEN, { turn: s * -45 }); } }
  m.bend(wall, 0, 2.7, GREEN); m.bend([...wall].reverse(), 0, 2.7, GREEN);
  // 관중석: 안쪽은 그라운드의 테, 바깥은 벽. 홈 뒤가 높고 외야가 낮다
  const reach = (t) => { const c = Math.cos(t), s = Math.sin(t); let best = 60; for (let i = 0; i + 1 < rim.length; i++) { const [p, q] = [rim[i], rim[i + 1]], d = [q[0] - p[0], q[1] - p[1]], k = c * d[1] - s * d[0]; if (Math.abs(k) < 1e-6) continue; const r = (p[0] * d[1] - p[1] * d[0]) / k, u = (p[0] * s - p[1] * c) / k; if (r > 0 && u >= -0.001 && u <= 1.001) best = r; } return best; }, rim = [...arc(home[0], home[1], 17, -128, 128, 14), ...field]; rim.push(rim[0]);
  const front = edge(1, 0).map((_, i) => { const t = rad((i / N) * 360), r = Math.min(R - 6, reach(t) + 1); return [Math.cos(t) * r, Math.sin(t) * r]; }), tier = (k, h) => front.map(([a, b], i) => { const t = rad((i / N) * 360), far = R - 4, r = Math.hypot(a, b); return [Math.cos(t) * (r + (far - r) * k), Math.sin(t) * (r + (far - r) * k), h(t)]; });
  const put = (k0, h0, k1, h1, skin, from, to) => { const cut = (row) => row.slice(Math.round((from / 360) * N), Math.round((to / 360) * N) + 1); sheet(m, [cut(tier(k0, h0)), cut(tier(k1, h1))].map((r) => [...r].reverse()), skin); }, top = (t) => high(t) - 2;
  for (const [from, to, low, up] of [[0, 45, "seatRed", "seatNavy"], [45, 95, "seatBlue", "seatNavy"], [95, 265, "seatGreen", "seatGreen"], [265, 315, "seatBlue", "seatNavy"], [315, 360, "seatRed", "seatNavy"]]) { put(0, () => 1.6, 0.44, (t) => 1.6 + (top(t) - 1.6) * 0.42, low, from, to); put(0.44, (t) => 2.4 + (top(t) - 1.6) * 0.42, 1, top, up, from, to); }
  // 지붕은 홈 뒤쪽 반 바퀴
  const A = -118, B = 118, n = [48, 24, 12][m.lod], roof = [[R + 2.4, -0.6], [R - 8, 1.6], [R - 24, 3.4]].map(([r, d]) => Array.from({ length: n + 1 }, (_, i) => { const t = rad(A + ((B - A) * i) / n), k = Math.min(1, (118 - Math.abs(A + ((B - A) * i) / n)) / 26 + 0.25), q = r > R - 9 ? r : R - 8 - 16 * k; return [Math.cos(t) * q, Math.sin(t) * q, high(t) + d]; })); sheet(m, roof, "stadRoof"); sheet(m, [roof[2], roof[0]].map((r) => r.map(([a, b, h]) => [a, b, h - 0.7])), "stadUnder", { dim: 0.6 });
  if (m.lod < 2) for (let i = 0; i <= n; i += 2) m.rod(roof[0][i], roof[2][i], 0.34, LIME, { sides: 4 });
  // 전광판과 조명탑
  m.box(-88, 0, 3, 36, 8, 26, "smPanel", { roof: DARK }); m.wall([-86.4, 17], [-86.4, -17], 10, 25, "led"); m.wall([-86.4, -17], [-86.4, 17], 10, 25, "led"); if (m.lod < 2) for (const y of [-14, 0, 14]) m.box(-89, y, 1.6, 1.6, 0, 8, RIB);
  if (m.lod < 2) for (const t of [38, 80, 138, 222, 280, 322]) { const [x, y] = [Math.cos(rad(t)), Math.sin(rad(t))], a = x * (R + 5), b = y * (R + 5), H = 47, turn = t; m.rod([a, b, 0], [a, b, H], 0.8, POLE, { thin: 0.5, sides: 8 }); m.box(a, b, 1, 13, H - 2, H + 7, POLE, { turn }); if (!m.lod) { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const s = -5.2 + i * 2.1; m.box(a - x * 0.7 - y * s, b - y * 0.7 + x * s, 0.4, 1.3, H - 1 + j * 2, H + 0.4 + j * 2, LIME, { turn }); } m.spot([a - x * 2, b - y * 2, H + 3], "white", { size: 14 }); } }
  m.sign("잠실야구장", 99.6, 0, 15, 0, 4, { most: 26, ink: "#17346B" }); m.sign("JAMSIL BASEBALL STADIUM", 99.6, 0, 11.4, 0, 1.9, { most: 34, ink: "#17346B" });
  const step = m.lod ? 6 : 3; for (let i = 0; i < N; i += step) { if (i % 12 === 0) continue; const j = Math.min(N, i + step), t = (k) => rad((k / N) * 360); m.solid([[Math.cos(t(i)) * R, Math.sin(t(i)) * R], [Math.cos(t(j)) * R, Math.sin(t(j)) * R], front[j], front[i]], 14); }
}

// ── 잠실체육관: 흰 테를 두른 둥근 지붕, 가운데는 푸른 유리 ──
export function arena(m) {
  m.frame(7235.8, 1097.3, 1, 0, 2.6, 0.4); const n = [48, 28, 16][m.lod];
  m.lathe(0, 0, [[52, -5], [52, 0, "stadWall"], [50, 9, "arenaGlass"], [57.6, 17.4, BASE], [60.4, 18.6, LIME], [60.4, 20.6, LIME], [44, 23.2, "arenaWhite"], [41, 24, GREY], [22, 27.6, "arenaBlue"], [0.05, 29.4, "arenaBlue"]], "stadWall", { n, v: 0 });
  if (m.lod < 2) for (let i = 0; i < 24; i++) { const t = rad(i * 15 + 4), [x, y] = [Math.cos(t), Math.sin(t)]; m.rod([x * 54, y * 54, -1], [x * 58.6, y * 58.6, 18], 0.8, BASE, { sides: 6 }); m.rod([x * 41, y * 41, 24.2], [x * 3, y * 3, 29.5], 0.2, LIME, { sides: 4 }); }
  m.sign("잠실체육관", 0, -52.2, 10.4, 270, 3, { most: 22, ink: "#24507E" }); if (!m.lod) { m.rim(circle(0, 0, 60.6, 48), 18.4, "white", { width: 0.6 }); awning(m, [-14, -50], [14, -50], 7, 4.6, { posts: 4, light: 1 }); } m.solid(circle(0, 0, 53, 24), 24);
}

// ── 학생체육관: 부채처럼 접힌 흰 지붕이 한 바퀴 돌아간다 ──
export function students(m) {
  m.frame(7180.3, 651.9, 1, 0, 1, 0.6); const n = m.lod > 1 ? 18 : 36, low = 9, R = 45;
  m.lathe(0, 0, [[39, -4], [39, 0, "stadWall"], [39, low, "arenaGlass"]], "stadWall", { n: m.lod ? 18 : 36, v: 0 });
  const point = (i, r) => { const t = (i / n) * Math.PI * 2, fold = i % 2 ? 1 : 0, e = r / R, spin = 0.5 + 0.5 * Math.cos(t - 0.7); return [Math.cos(t + (1 - e) * 0.35) * r, Math.sin(t + (1 - e) * 0.35) * r, low + 0.4 + (1 - e) * (15 + 5 * spin) + fold * (0.6 + 3 * e)]; };
  for (let i = 0; i < n; i++) { const [a, b, c, d] = [point(i, R), point(i + 1, R), point(i + 1, 7), point(i, 7)]; m.plate([a, b, c], LIME); m.plate([a, c, d], LIME); if (!m.lod) m.plate([b, a, d, c], LIME, { dim: 0.3 }); } m.lathe(0, 0, [[7.6, low + 13], [6.4, low + 19], [0, low + 21]], LIME, { n: 16 });
  m.sign("학생체육관", 0, -39.2, 5.4, 270, 2, { most: 16, ink: "#24507E" }); if (!m.lod) m.rim(circle(0, 0, 40, 36), low, "white", { width: 0.4 }); m.solid(circle(0, 0, 40, 20), 18);
}

// ── 실내수영장: 여덟 모의 흰 띠 위에 얹은 새파란 지붕. 옆의 보조수영장과 체조관 ──
export function pool(m) {
  m.frame(7248.5, 903.2, 0.9894, 0.145, 2.3, 0.7);
  const ring = [[-65, -30.6], [-30, -40], [28, -40.4], [65, -32], [66, 30.6], [29, 40.2], [-29, 40.2], [-65, 32]], H = 15, wide = inset(ring, -3); m.plinth(ring, "stadWall", 5); m.ring(ring, 0, 5.2, "arenaGlass", { v: 0 }); m.ring(wide, 5.2, 7.4, LIME); m.cap(wide, 5.2, LIME, { down: true, dim: 0.3 }); m.cap(wide, 7.4, "roof"); m.ring(inset(ring, -0.5), 7.4, 11.6, "poolBand", { v: 0 }); m.ring(wide, 11.6, H, LIME); m.cap(wide, 11.6, LIME, { down: true, dim: 0.3 });
  const eave = inset(ring, -3.2), ridge = [[-26, -2.4], [26, -2.4], [26, 2.4], [-26, 2.4]], h = 25.5, P = (p, z) => [...p, z]; const face = (a, b, c, d) => m.plate(d ? [P(a, H), P(b, H), P(c, h), P(d, h)] : [P(a, H), P(b, H), P(c, h)], "poolBlue");
  face(eave[1], eave[2], ridge[1], ridge[0]); face(eave[2], eave[3], ridge[1]); face(eave[3], eave[4], ridge[2], ridge[1]); face(eave[4], eave[5], ridge[2]); face(eave[5], eave[6], ridge[3], ridge[2]); face(eave[6], eave[7], ridge[3]); face(eave[7], eave[0], ridge[0], ridge[3]); face(eave[0], eave[1], ridge[0]); m.box(0, 0, 52, 4.6, h - 0.4, h + 1.4, STEEL); m.cap(eave, H, "poolBlue");
  if (m.lod < 2) for (const s of [-1, 1]) m.block([[s * 66 - 5, -13], [s * 66 + 5, -13], [s * 80, -8], [s * 81, 8], [s * 66 + 5, 13], [s * 66 - 5, 13]].sort((p, q) => Math.atan2(p[1], p[0] - s * 72) - Math.atan2(q[1], q[0] - s * 72)), 0, 6.4, LIME, "deckRoof", 0.6);
  m.sign("잠실실내수영장", 0, -43.4, 11.9, 270, 2.6, { most: 26, ink: "#1F5E9E" }); m.solid(ring, 20);
  m.frame(7275.2, 818.4, 0.9894, 0.145, 2, 0.2); const box = [[-38, -13], [36, -13], [36, 15], [-38, 15]]; m.block(box, 0, 11, "stadWall", "arenaWhite", 0.8); m.plinth(box, "stadWall", 5); m.plate([[-39, -14, 11], [-14, -14, 11], [-14, 1, 15], [-39, 1, 15]], "poolBlue"); m.plate([[-14, 16, 11], [-39, 16, 11], [-39, 1, 15], [-14, 1, 15]], "poolBlue"); m.solid(box, 11);
  m.frame(7291, 793.1, 0.9894, 0.145, 1.8, 0.9); m.box(0, 0, 20, 38, -3, 8, "stadWall", { roof: null }); m.plate([[-10.6, -19.6, 8], [0, -19.6, 11.6], [0, 19.6, 11.6], [-10.6, 19.6, 8]].reverse().map((p) => p), "poolBlue", { both: true }); m.plate([[10.6, -19.6, 8], [10.6, 19.6, 8], [0, 19.6, 11.6], [0, -19.6, 11.6]], "poolBlue", { both: true }); m.solid(rect(-10, -19, 10, 19), 8);
}
