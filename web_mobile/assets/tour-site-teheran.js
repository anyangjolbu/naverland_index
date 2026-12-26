// 테헤란로의 큰 건물: 강남파이낸스센터, GS타워, 현대모비스 본사, 포스코센터, DB금융센터, 섬유센터, 글라스타워, 파크하얏트, KT&G타워.
// 윤곽은 건축물대장의 도형이고, 층과 꼭대기의 모양은 2026년에 거리에서 찍은 사진의 비율로 재었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae2";
import { awning, DARK, facade, helipad, inset, long, mass, mix, out, plant, shift, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae2";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae2";

const FRAME = paint("#E4E8E8", MADE.metal), PALE = paint("#CFC8BA", MADE.stone);
const lid = (m, ring, h, tall, skin, roof = "roof") => { m.cap(ring, h - tall, roof); ring.forEach((a, i) => m.wall(ring[(i + 1) % ring.length], a, h - tall, h, skin, { blank: true })); };

// ── 강남파이낸스센터: 네 모서리가 둥근 기둥처럼 부푼 짙푸른 유리 탑. 아래는 깊은 문이 줄지은 회색 돌 ──
export function gfc(m) {
  m.frame(3752.1, -698.8, 0.9402, 0.3406, 28, 0.19);
  const H = 206, B = 25, half = [[-38.6, 17.4], [-38.3, -12.3], [-41.7, -15.5], [-41.8, -21.7], [-37.5, -25.7], [-31.7, -25.8], [-28.2, -22.2], [-16, -22.4], [-16, -29.7], [-5.8, -29.7], [-5.7, -39.6], [5.4, -39.6], [5.5, -30.1], [16, -29.9], [16.3, -22.4], [28.3, -22.4], [31.7, -25.6], [37.2, -25.8], [41.4, -21.6], [41.4, -15.5], [38.4, -12.3], [38.6, 17.2], [41.7, 20.6], [41.7, 26.5], [37.7, 30.6], [31.9, 30.7], [28.3, 27.4], [-28, 27.4], [-31.5, 30.5], [-37.3, 30.5], [-41.7, 26.2], [-41.6, 20.5]];
  const tall = [...half.slice(0, 8), ...half.slice(14)], foot = inset(half, -0.5); // 남쪽 가운데의 튀어나온 곳은 아래층에만 있다
  m.plinth(foot, "gfcStone", 6);
  foot.forEach((a, i) => { const b = foot[(i + 1) % foot.length], l = long(a, b), door = i === 26 ? 5 : l > 25 ? 3 : 0, w = l / (door || 1); facade(m, a, b, 0, B, "gfcStone", m.lod < 2 ? Array.from({ length: door }, (_, k) => [k * w + 1.6, (k + 1) * w - 1.6, 0, 17]) : []);
    if (m.lod < 2) for (let k = 0; k < door; k++) { const p = mix(a, b, (k * w + 1.6) / l), q = mix(a, b, ((k + 1) * w - 1.6) / l), d = out(a, b, -3.6), e = shift(p, d), f = shift(q, d), r = mix(p, q, 0.09), s = mix(p, q, 0.91), g = shift(r, out(a, b, -1.8)), h = shift(s, out(a, b, -1.8));
      m.wall(e, f, 0, 17, "gfcDoor", { v: 0 }); m.wall(p, e, 0, 17, "gfcStone"); m.wall(f, q, 0, 17, "gfcStone"); m.cap([p, q, f, e], 17, "gfcStone", { down: true, dim: 0.35 }); m.cap([p, q, f, e], 0.02, "paving");
      for (const x of [g, h]) m.box(x[0], x[1], 1.3, 1.3, 0, 17, "gfcStone"); if (!m.lod) awning(m, g, h, 2.4, 6.2, { skin: DARK, light: 0.6 }); } });
  m.cap(foot, B, "gfcStone");
  m.ring(tall, B, H - 7, "gfc", { v: 0 }); const top = inset(tall, 1.6); m.cap(tall, H - 7, "roof"); m.ring(top, H - 7, H, "gfc", { v: 0 }); lid(m, top, H, 1.2, "gfc");
  if (m.lod < 2) for (const i of [0, 1, 6, 7, 8, 13, 14, 19, 20, 21]) { const p = tall[i % tall.length]; m.rod([...p, B], [...p, H - 7], 0.28, STEEL, { sides: 4 }); }
  plant(m, H - 1, [[0, 0, 34, 22, 3.4]]); helipad(m, 24, 8, H + 1.4, 6.5);
  m.sign("GANGNAM FINANCE CENTER", 0, 27.9, 20.2, 90, 1.5, { most: 30, ink: "#ECEFF0" }); m.sign("GFC", 31.5, 30.9, H - 15, 90, 4, { most: 8 });
  if (!m.lod) { for (let k = 0; k < 5; k++) m.wash([26 - k * 11.2, 28], [22 - k * 11.2, 28], 0, 20, "warm", { power: 0.7 }); m.pool(0, 34, 20, 0.8); }
  m.solid(foot, B); m.solid(tall, H - 6);
}

// ── GS타워: 흰 세로 살을 두른 검은 유리 탑. 꼭대기에 비스듬한 열린 테를 얹었다 ──
export function gs(m) {
  m.frame(3849.9, -464.7, 0.9402, 0.3407, 40.6, 0.63);
  const H = 160, ring = [[-17, -31], [17, -30.7], [16.8, -20.3], [19, -20], [14.6, 32.4], [-14.1, 31.8], [-17, 29.9]]; m.plinth(ring, "icStone", 4);
  m.ring(inset(ring, 1.6), 0, 9, "hallGlass", { v: 0 }); m.cap(ring, 9, "soffit", { down: true }); if (m.lod < 2) for (const p of inset(ring, 0.8)) m.column(p[0], p[1], 0.7, 0, 9, STEEL);
  m.ring(ring, 9, H, "gsGlass", (i) => (i === 0 || i === 4 ? { skin: "gsFin" } : {})); m.cap(ring, H, "roof");
  // 비스듬한 테: 남쪽이 낮고 북쪽이 높다
  const wide = inset(ring, -1.5), up = (b) => H + 4.5 + ((b + 31) / 63) * 5.5, down = (b) => H - 5;
  wide.forEach((p, i) => { const q = wide[(i + 1) % wide.length]; for (const [a, b] of [[p, q], [q, p]]) { m.wall(a, b, up(a[1]) - 1.5, up(a[1]), FRAME, { lowB: up(b[1]) - 1.5, highB: up(b[1]) }); m.wall(a, b, down(), down() + 1.1, FRAME); } const n = Math.max(2, Math.round(long(p, q) / 3)); if (m.lod < 2) for (let k = 0; k < n; k++) { const c = mix(p, q, k / n); m.rod([...c, down()], [...c, up(c[1]) - 0.4], 0.16, FRAME, { sides: 4 }); } });
  plant(m, H, [[0, -4, 22, 32, 4]]); m.sign("GS", 0, -32.6, H - 0.5, 270, 4.6, { most: 9, ink: "#F6F8F8" }); m.sign("GS", -16.8, 34, H + 1, 120, 4.2, { most: 8 });
  if (!m.lod) awning(m, [-17, 20], [-17, -12], 4.5, 5.4, { posts: 4, light: 0.9 });
  m.solid(ring, H);
}

// ── 현대모비스 본사: 깊은 흰 격자에 네모난 창이 빼곡하다 ──
export function mobis(m) {
  m.frame(3806.1, -494, 0.9365, 0.3508, 36.8, 0.42);
  const H = 115, ring = [[-33, -18.8], [28.6, -18.6], [28.6, -11.8], [33.9, -9.1], [34, 18.1], [-32.9, 18.1]]; m.plinth(ring, "mobis", 6);
  m.ring(inset(ring, 1.5), 0, 11, "hallGlass", { v: 0 }); m.cap(ring, 11, WHITE, { down: true }); if (m.lod < 2) ring.forEach((a, i) => { const b = ring[(i + 1) % 6], n = Math.round(long(a, b) / 9.6); for (let k = 0; k < n; k++) { const p = shift(mix(a, b, k / n), out(a, b, -0.8)); m.box(p[0], p[1], 1.4, 1.4, 0, 11, "mobisSolid"); } });
  m.ring(ring, 11, H - 7, "mobis", { v: 0 }); m.ring(ring, H - 7, H, "mobisSolid"); lid(m, ring, H, 5, "mobisSolid"); plant(m, H - 5, [[0, 0, 40, 18, 4]]); helipad(m, -18, 0, H + 0.6, 6);
  m.sign("HYUNDAI MOBIS", -14, -18.8, H - 5, 270, 2.8, { most: 24, ink: "#1C3E7E", glow: 2.4 }); m.sign("HYUNDAI MOBIS", 8, 18.2, H - 5, 90, 2.8, { most: 24, ink: "#1C3E7E", glow: 2.4 });
  m.solid(ring, H);
}

// ── 포스코센터: 푸른 유리의 쌍둥이 탑 사이를 유리 지붕의 넓은 홀이 잇는다 ──
export function posco(m) {
  m.frame(5484.9, -56.1, 0.9293, 0.3694, 11.8, 0.35);
  const H = 135.6, L = 92, low = [[-45.9, -28.7], [-9.8, -46.3], [12.6, -46.1], [48.8, -46], [48.7, 24.4], [37, 33], [59.3, 33.2], [59.2, 43.3], [41, 48.3], [29.4, 50], [-45.9, 50]]; m.plinth(low, "mobisSolid", 4);
  m.block(low, 0, 11, "poscoHall", "deckRoof", 0.6); m.solid(low, 11);
  const tower = (r, h, east) => {
    m.ring(r, 11, h, "posco", (i, a, b) => { const l = long(a, b); if (m.lod < 2) for (const p of [a, b]) m.box(p[0] * 1, p[1], 1.1, 1.1, 8, h + (east ? 0 : 1), FRAME); return { u: (l % 1.5) / 2 }; });
    // 넓은 벽의 꼭대기는 활처럼 살짝 솟는다
    const n = m.lod ? 6 : 14, [x0, y0] = r[0], [x1, y1] = r[2], rise = east ? 4.2 : 1.5, at = (i) => { const t = i / n; return [y0 + (y1 - y0) * t, h + rise * (1 - (2 * t - 1) ** 2)]; };
    for (let i = 0; i < n; i++) { const [b, s] = at(i), [c, t] = at(i + 1); m.wall([x1, b], [x1, c], h, s, "posco", { highB: t, v: 0, n: 1, m: 2 }); m.wall([x0, c], [x0, b], h, t, "posco", { highB: s, v: 0, n: 1, m: 2 }); m.wall([x1, c], [x1, b], h - 1, t, "smPanel", { highB: s, blank: true }); m.wall([x0, b], [x0, c], h - 1, s, "smPanel", { highB: t, blank: true }); }
    m.cap(r, h - 0.6, "roof");
  };
  const E = rect(12, -31, 41, 30), W = rect(-45.5, -13, -13.5, 46.5); tower(E, H, true); tower(W, L, false);
  m.block(rect(18, -20, 35, 18), H - 1, H + 4.5, "posco", "roof", 0.5); helipad(m, 26.5, 22, H + 1, 6); m.block(rect(-38, 0, -20, 30), L - 1, L + 4, "posco", "roof", 0.5); helipad(m, -30, 37, L + 1, 6);
  // 두 탑 사이의 홀
  const hall = rect(-13.5, -26, 12, 34); m.ring(hall, 11, 36, "poscoHall", (i) => (i % 2 ? null : { highB: 36 })); m.vault([-0.75, -26], [-0.75, 34], 25.5, 36, 6, "clear", { ends: "clear" });
  if (m.lod < 2) for (let b = -26; b <= 34; b += 12) for (const s of [-1, 1]) m.rod([-0.75 + s * 12.4, b, 11], [-0.75 + s * 12.4, b, 36], 0.35, FRAME);
  if (!m.lod) { awning(m, [4, 50], [-16, 50], 6, 5.4, { posts: 4, light: 1 }); m.wall([0, 50.06], [-12, 50.06], 0, 3.2, "door", { v: 0 }); m.line([12, 30, 12], [12, 30, H], "cyan", { width: 0.4 }); }
  m.sign("posco", 41, 16, H - 5, 0, 5.2, { most: 18, ink: "#1C6FC0", glow: 3 }); m.sign("posco", 27, 30, H - 5.6, 90, 4.6, { most: 15, ink: "#1C6FC0", glow: 3 }); m.sign("POSCO CENTER", 28, 50.2, 7.6, 90, 1.7, { most: 15 });
  m.solid(E, H); m.solid(W, L); m.solid(hall, 38);
}

// ── DB금융센터: 벽마다 세모꼴로 접힌 검푸른 유리 탑 ──
export function db(m) {
  m.frame(5362.1, -54.3, 0.9327, 0.3606, 14.4, 0.77);
  const H = 152, D = 9, ring = rect(-25.5, -10.5, 25.5, 10.5); m.plinth(ring, "icStone", 3); m.ring(inset(ring, 1.4), 0, D, "hallGlass", { v: 0 }); m.cap(inset(ring, -1.5), D, "soffit", { down: true });
  // 넓은 벽: 가운데의 좁아지는 세모가 안으로 들어가고 양쪽 판이 그 위로 접힌다
  for (const s of [-1, 1]) {
    const at = (a, b, h) => [a * s, b * s, h], b0 = -10.5, wide = (a, b, h) => at(a, b, h);
    const P = [wide(-25.5, b0, D), wide(-13, b0 - 1.6, D), wide(-1.6, b0 + 1.8, H), wide(-25.5, b0 + 1.8, H)], Q = [wide(13, b0 - 1.6, D), wide(25.5, b0, D), wide(25.5, b0 + 1.8, H), wide(1.6, b0 + 1.8, H)], R = [wide(-13, b0 + 1.2, D), wide(13, b0 + 1.2, D), wide(1.6, b0 + 2, H), wide(-1.6, b0 + 2, H)];
    m.plate(P, "dbGlass"); m.plate(Q, "dbGlass"); m.plate(R, "dbSlot");
    m.plate([wide(-13, b0 - 1.6, D), wide(-13, b0 + 1.2, D), wide(-1.6, b0 + 2, H), wide(-1.6, b0 + 1.8, H)], STEEL, { both: true }); m.plate([wide(13, b0 + 1.2, D), wide(13, b0 - 1.6, D), wide(1.6, b0 + 1.8, H), wide(1.6, b0 + 2, H)], STEEL, { both: true });
    // 좁은 벽: 한가운데에 세로 골
    const x = 25.5; m.plate([at(x, -10.5, D), at(x, -1, D), at(x, -1, H), at(x, -8.7, H)], "dbGlass"); m.plate([at(x, 1, D), at(x, 10.5, D), at(x, 8.7, H), at(x, 1, H)], "dbGlass"); m.plate([at(x - 0.7, -1, D), at(x - 0.7, 1, D), at(x - 0.7, 1, H), at(x - 0.7, -1, H)], WHITE);
    m.plate([at(x, -1, D), at(x - 0.7, -1, D), at(x - 0.7, -1, H), at(x, -1, H)], STEEL, { both: true }); m.plate([at(x, 1, D), at(x - 0.7, 1, D), at(x - 0.7, 1, H), at(x, 1, H)], STEEL, { both: true });
    if (!m.lod) m.line(at(x + 0.1, 0, D), at(x + 0.1, 0, H), "white", { width: 0.6 });
  }
  const top = rect(-25.5, -8.7, 25.5, 8.7); m.cap(top, H - 0.4, "roof"); m.box(0, 0, 36, 10, H - 0.5, H + 3.5, "louver", { roof: "roof" });
  m.sign("DB금융센터", 0, 8.8, H - 6, 90, 3, { most: 20 }); m.sign("DB", 25.6, -5, H - 7, 0, 3.4, { most: 7 });
  if (!m.lod) awning(m, [14, 10.5], [-14, 10.5], 4, 5, { light: 1 }); m.solid(ring, H);
}

// ── 섬유센터: 네모 창의 푸른 상자와 그 앞에 웅크린 둥근 돌 건물 ──
export function textile(m) {
  m.frame(5879.2, 130, 0.9465, 0.3227, 8.8, 0.52);
  const H = 76.5, ring = [[-19.3, -7.4], [22.4, -7.4], [22.5, 34.2], [-19.3, 34.2]], base = [[-27.9, -1.3], [-19.3, -7.4], [22.4, -7.4], [22.5, 34.2], [-19.3, 34.2], [-27.9, 24.6]]; m.plinth(base, "icStone", 3);
  m.block(base, 0, 15, "icBase", "deckRoof", 0.6); m.ring(ring, 15, H, "textile", { v: 0 }); lid(m, ring, H, 1.2, "textile"); plant(m, H - 1.2, [[0, 14, 26, 22, 5]]);
  m.lathe(22.3, 13, [[4.9, 15], [4.9, H - 10, "hdSlit"], [4.9, H - 6, "icStone"], [0, H - 6, "roof"]], "hdSlit", { from: -95, to: 95, n: m.lod ? 8 : 18, v: 0 });
  // 둥근 앞채
  m.lathe(2, -23, [[18.8, -3], [18.8, 4.6, "icStone"], [18.8, 15, "icStone"], [18.8, 19, "hdSlit"], [19.4, 19.4], [19.4, 20.6, STEEL], [0, 24, "coexRoof"]], "icStone", { n: m.lod ? 18 : 40, v: 0 });
  if (!m.lod) { m.wall([-6, -41.95], [10, -41.95], 0, 4.6, "door", { v: 0 }); awning(m, [-7, -41.8], [11, -41.8], 3.5, 5, { posts: 2, light: 1 }); }
  m.sign("섬유센터", 1, 34.3, H - 6, 90, 3, { most: 16 }); m.sign("TEXTILE CENTER", 2, -41.9, 11, 270, 1.8, { most: 16 });
  m.solid(base, 15); m.solid(ring, H); m.solid(circle(2, -23, 18.8, 16), 20);
}

// ── 글라스타워: 흰 띠를 두른 렌즈꼴의 유리 탑 ──
export function glasstower(m) {
  m.frame(6075.1, 191.2, 0.9217, -0.3878, 5.6, 0.24);
  const H = 138, lens = [...arc(-23.5, 0, 8.2, 110, 250, m.lod ? 4 : 10), ...arc(0, 23, 35, 244, 296, m.lod ? 4 : 10), ...arc(23.5, 0, 8.2, 290, 430, m.lod ? 4 : 10), ...arc(0, -25, 36.4, 64, 116, m.lod ? 4 : 10)], ring = lens.filter((p, i) => { const q = lens[(i + 1) % lens.length]; return long(p, q) > 0.3; });
  m.plinth(ring, "icStone", 3); m.bend(inset(ring, 1.8), 0, 12, "hallGlass", { closed: true, v: 0 }); m.cap(ring, 12, "soffit", { down: true }); if (m.lod < 2) for (const p of inset(ring, 0.9).filter((_, i) => i % 3 === 0)) m.column(p[0], p[1], 0.7, 0, 12, STEEL);
  m.bend(ring, 12, H - 9, "glassTower", { closed: true, v: 0 }); m.bend(ring, H - 9, H, "icStone", { closed: true }); lid(m, ring, H, 4, "icStone"); m.box(0, 0, 30, 12, H - 4, H + 2, "louver", { roof: "roof" });
  if (m.lod < 2) for (const h of [H - 9.2, H - 0.3]) m.bend(inset(ring, -0.5), h, h + 0.7, WHITE, { closed: true });
  m.sign("GLASS TOWER", 0, 11.4, H - 7, 90, 4.2, { most: 36 }); m.sign("GLASS TOWER", 0, -12.1, H - 7, 270, 4.2, { most: 36 });
  if (!m.lod) { awning(m, [8, 11], [-8, 11], 4, 5.4, { light: 1 }); m.rim(inset(ring, -0.6), H + 0.6, "white", { width: 0.4 }); } m.solid(ring, H);
}

// ── 파크 하얏트 서울: 투명한 유리 결정 같은 호텔 ──
export function hyatt(m) {
  m.frame(6195.7, 248.1, 0.9216, -0.3881, 6.2, 0.71);
  const H = 101, a = rect(-9, -32.7, 7.6, 6.4), b = [[0.9, 2.4], [15, 17.6], [-2, 35.8], [-8.3, 29.7], [0.5, 15.6], [-9, 6.4]]; m.plinth([...a.slice(0, 2), [7.6, 3], ...b.slice(1)], "icStone", 3);
  m.ring(a, 0, H, "hyatt", { v: 0 }); lid(m, a, H, 4, "hyatt"); m.ring(b, 0, H - 14, "hyatt", { v: 0 }); lid(m, b, H - 14, 1.2, "hyatt"); m.box(-1, -14, 11, 26, H - 4, H - 1, "louver", { roof: "roof" });
  if (m.lod < 2) for (const p of [...a, ...b.slice(1, 4)]) m.rod([...p, 0], [...p, a.includes(p) ? H : H - 14], 0.35, FRAME, { sides: 4 });
  m.sign("PARK HYATT", 7.7, -14, H - 6, 0, 1.8, { most: 16 }); if (!m.lod) { awning(m, [7.6, -26], [7.6, -10], 5, 5, { posts: 2, light: 1 }); m.rim(a, H - 0.5, "warm", { width: 0.4 }); }
  m.solid(a, H); m.solid(b, H - 14);
}

// ── KT&G타워: 돌벽 한가운데로 푸른 유리 띠가 오르고, 계단처럼 좁아지는 머리에 첨탑을 얹었다 ──
export function ktng(m) {
  m.frame(6295.9, 28.8, 0.9223, 0.3865, 15.4, 0.9);
  const H = 92, ring = [[-20, -44.3], [20.6, -44.3], [20.8, 14.8], [16.5, 14.8], [16.5, 41.8], [-19.7, 41.8]]; m.plinth(ring, "ktng", 4);
  ring.forEach((a, i) => { const b = ring[(i + 1) % 6], l = long(a, b); if (i === 5 || i === 2 || i === 1) { m.wall(a, b, 9, H, "ktng"); return; } const c = l / 2, w = i === 3 ? 0 : 7; const p = mix(a, b, (c - w) / l), q = mix(a, b, (c + w) / l); if (!w) { m.wall(a, b, 9, H, "ktng"); return; } m.wall(a, p, 9, H, "ktng"); m.wall(p, q, 9, H + 4, "ktngGlass"); m.wall(q, b, 9, H, "ktng"); });
  m.ring(ring, 0, 9, "icBase", { v: 0.6 }); lid(m, ring, H, 1.2, "ktng");
  // 계단꼴 머리와 첨탑
  for (const [d, h, k] of [[4, H - 1, H + 5], [8, H + 5, H + 10], [12, H + 10, H + 14.5]]) m.block(rect(-20 + d, -44.3 + d, 20.6 - d, 8 - d * 0.6), h, k, "ktng", "roof", 0.8);
  m.lathe(0.3, -18, [[3.2, H + 14], [2.4, H + 19], [0.5, H + 20], [0.12, H + 34]], FRAME, { n: 12, smooth: true });
  m.lathe(1, 41, [[9.6, -2], [9.6, 20, "ktngGlass"], [9.6, 23, "ktng"], [0, 23, "roof"]], "ktng", { from: -4, to: 184, n: m.lod ? 10 : 22, v: 0 }); m.lathe(24, 4, [[7, 0], [7, 16, "ktngGlass"], [7, 18, "ktng"], [0, 18, "roof"]], "ktng", { from: -100, to: 100, n: m.lod ? 8 : 16, v: 0 });
  m.sign("KT&G", 0.3, -44.4, H + 0.6, 270, 3.2, { most: 12 }); m.sign("KT&G", -20.1, 20, H - 6, 180, 3.4, { most: 14 }); if (!m.lod) { awning(m, [-8, -44.3], [8, -44.3], 5, 5.4, { posts: 2, light: 1 }); m.wash([-20.2, 40], [-20.2, -44], 0, 24, "warm", { power: 0.4 }); }
  m.solid(ring, H); m.solid(rect(-12, -36, 12, 2), H + 14); m.solid(circle(1, 41, 9.6, 12), 23);
}
