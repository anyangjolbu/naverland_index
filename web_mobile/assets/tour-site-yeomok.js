// 여의도와 목동의 큰 건물: 앵커원, 브라이튼 여의도, KB국민은행 신관, 포스트타워, 금융감독원, 산업은행, 파크센터, 현대41타워, SBS, CBS,
// 이대목동병원, 목동운동장(주경기장, 야구장, 아이스링크)
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae3";
import { awning, DARK, facade, helipad, inset, long, mass, mix, out, plant, sheet, shift, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae3";
import { put } from "./tour-site-hanok.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const near = (m) => m.lod < 2, level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }, INK = "#F4F6F6", IVORY = paint("#E3E1DB", MADE.stone), GOLD = paint("#D9A13B", 0.35);
const under = (m, ring, skin) => m.ring(ring, -5, 0, skin, { blank: true });

// 벽에 붙인 납작한 그림. face는 벽이 보는 쪽(도), pts는 바깥에서 볼 때 [오른쪽, 위]를 시계 반대 방향으로
const on = (m, a, b, h, face, pts, skin) => { const t = (face * Math.PI) / 180; m.plate(pts.map(([x, y]) => [a - Math.sin(t) * x, b + Math.cos(t) * x, h + y]), skin); };

// 지붕 위의 열린 틀: 고리를 따라 선 기둥과 그 위의 들보. 하늘이 비쳐 보인다
function crown(m, ring, low, high, t, skin, step = 7) {
  const inner = inset(ring, 0.9);
  m.ring(ring, high - t, high, skin); m.ring([...inner].reverse(), high - t, high, skin); m.cap(ring, high, skin, { holes: [inner] });
  if (m.lod) return;
  m.cap(ring, high - t, skin, { holes: [inner], down: true, dim: 0.3 });
  const mid = inset(ring, 0.46); mid.forEach((p, i) => { const q = mid[(i + 1) % mid.length], n = Math.max(1, Math.round(long(p, q) / step)); for (let k = 0; k < n; k++) { const [a, b] = mix(p, q, k / n); m.box(a, b, 0.88, 0.88, low, high - t, skin, { roof: null }); } });
}

// ── 앵커원: 옛 문화방송 자리에 선 청록 유리 탑. 높은 몸 앞에 낮은 몸이 겹쳐 있다 ──
export function anchorone(m) {
  put(m, -5716.3, 1984.2, -6.94, 46, 40); level(m, -12, -20); const G = "anchorGlass", B = "anchorBase", H = 150, K = 127.5, base = 10.5, belt = [69, 73.5], opt = { v: 0 };
  const all = [[-23.8, -5.6], [-9, -5.5], [-9, -19.7], [22.5, -19.7], [22.4, 11.3], [3.2, 11.3], [0.7, 19.9], [-23.8, 19.9]], T = [[-23.8, -5.6], [17, -5.5], [17, 11.3], [3.2, 11.3], [0.7, 19.9], [-23.8, 19.9]];
  under(m, all, B); all.forEach((p, i) => { const q = all[(i + 1) % all.length], tall = [0, 5, 6, 7].includes(i) ? H : K; m.wall(p, q, 0, base, B); m.wall(p, q, base, tall, G, opt); });
  m.wall([-9, -5.5], [17, -5.5], K, H, G, opt); m.wall([17, -5.5], [17, 11.3], K, H, G, opt); m.cap([[-9, -19.7], [22.5, -19.7], [22.4, 11.3], [17, 11.3], [17, -5.5], [-9, -5.5]], K - 2, "roofGreen"); m.cap(T, H - (near(m) ? 4 : 0), "roof"); m.solid(all, K); m.solid(T, H); if (!near(m)) return;
  [...T].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % r.length], H - 4, H, "anchorIn")); m.wall([22.5, -19.7].map((v) => v - 0.05), [-8.95, -19.65], K - 2, K, "anchorIn"); m.wall([22.35, 11.3], [22.45, -19.7], K - 2, K, "anchorIn");
  for (const [a0, a1] of [[-11.7, -6.1], [-2.6, 13.6]]) m.wall([a0, -5.66], [a1, -5.62], K, H - 0.1, "anchorPanel"); // 높은 몸의 남쪽에 붙은 검은 태양광 판
  for (const h of belt) { m.box(6.7, -12.6, 31.9, 14.6, h - 0.12, h + 0.12, WHITE); m.wall([22.62, -5.4], [22.52, 11.3], h - 0.12, h + 0.12, WHITE); } m.wall([-9.02, -19.76], [22.5, -19.76], belt[0] + 0.12, belt[1] - 0.12, "anchorBelt"); m.wall([22.56, -19.7], [22.46, 11.3], belt[0] + 0.12, belt[1] - 0.12, "anchorBelt"); // 가운데의 파인 층
  m.sign("유안타증권", -17.8, -5.7, H - 6.8, -90, 4, { ink: INK, glow: 3.4, most: 12 }); plant(m, H - 4, [[-12, 11, 18, 12, 5.4], [9, 4, 12, 10, 4.4]]); helipad(m, -9, 8, H + 2.2, 7); m.box(8, -13, 16, 5, K - 2, K + 1.6, "louver");
  awning(m, [-4, -19.7], [16, -19.7], 5, 6, { skin: STEEL, posts: 4, light: 1 }); m.sign("ANCHOR 1", 6, -20, 7, -90, 1.9, { ink: INK, glow: 2.6, most: 12 }); awning(m, [-23.8, 14], [-23.8, 0], 3.5, 6, { skin: STEEL, light: 0.8 });
  m.line([-9, -19.8, K], [22.5, -19.8, K], "white", { power: 0.5, size: 0.14 }); m.line([-23.8, -5.7, H], [17, -5.6, H], "white", { power: 0.5, size: 0.14 }); m.spot([-23, 19, H + 1], "red", { size: 2.2, blink: 2.4 }); m.spot([16, -4, H + 1], "red", { size: 2.2, blink: 2.4 });
}

// ── 브라이튼 여의도: 흰 틀을 가로세로로 엮은 세 탑. 지붕 위에는 하늘이 보이는 흰 틀이 있다 ──
const weave = (m, p, q, low, high) => { // 두 칸 네 층마다 가로 창, 세로 창, 홑창을 섞는다
  const l = long(p, q), n = Math.max(1, Math.floor(l / 6.35)), t = 11.8; if (m.lod || l < 5) { m.wall(p, q, low, high, "brightGrid", { v: 0 }); return; }
  for (let i = 0; i < n; i++) for (let j = 0, h = low; h < high - 1; j++, h += t) { const k = (((i * 31 + j * 17 + Math.round(p[0] * 7 + q[1] * 3)) * 2654435761) >>> 9) % 7; m.wall(mix(p, q, i / n), mix(p, q, (i + 1) / n), h, Math.min(high, h + t), k < 3 ? "brightLay" : k < 6 ? "brightStand" : "brightGrid", { v: 0 }); }
};
export function brighton(m) {
  const list = [ // [자리, 방향, 고리, 창이 있는 높이, 꼭대기, 창 없는 흰 벽, 헬기장 상자]
    [-5675.6, 2011.4, 82.65, [[-9.6, 23.3], [-9.5, 5.1], [-31.7, 5.2], [-31.7, -22.9], [12.8, -22.9], [12.9, -0.5], [33.2, -0.5], [33.3, 23.2]], 150.6, 157, [], [-8, -10, 17, 17]],
    [-5634.7, 1955.3, -7.49, [[-23, -8.1], [-13.8, -8.1], [-13.8, -16.7], [25.3, -16.7], [25.4, -4.9], [16.6, -4.9], [16.6, 8.8], [8.6, 8.9], [8.6, 23.4], [-7.3, 23.3], [-7.3, 11.1], [-23.1, 11.2]], 159.5, 166.3, [0, 2], [2, 0, 14, 12]],
    [-5675.2, 1921.8, -7.73, [[-21.8, -8.8], [-5.4, -8.7], [-5.3, -17.9], [20.7, -17.9], [20.7, 0], [8.5, 0], [8.4, 21.1], [-12.7, 21.1], [-12.8, 4.3], [-21.9, 4.3]], 159.5, 166.3, [0, 2], [-1, 0, 13, 12]]];
  for (const [x, y, deg, R, H, top, blank, [pa, pb, pw, pd]] of list) {
    put(m, x, y, deg, 40, 34); under(m, R, "brightBase"); m.solid(R, H);
    R.forEach((p, i) => { const q = R[(i + 1) % R.length]; m.wall(p, q, 0, 8, "brightBase"); if (blank.includes(i)) m.wall(p, q, 8, H, "brightWall"); else weave(m, p, q, 8, H); }); m.cap(R, H, "roof");
    if (!near(m)) { m.ring(R, H, top, "brightWall"); continue; }
    crown(m, R, H, top, 1.1, IVORY, 6.4); m.box(pa, pb, pw, pd, H, top + 1.6, "brightWall", { roof: "deckRoof" }); helipad(m, pa, pb, top + 2.1, 5.6, "deckRoof");
    if (!m.lod) { const n = Math.floor(R.length / 2); for (let i = 0; i < 2; i++) { const p = mix(R[i * n], R[i * n + 1], 0.5), q = [pa, pb]; m.rod([...mix(p, q, 0.05), top - 1], [...mix(p, q, 0.5), H + 0.4], 0.16, WHITE); m.rod([...mix(p, q, 0.05), H + 0.4], [...mix(p, q, 0.5), top - 1], 0.16, WHITE); } }
    m.spot([...R[0], top + 1], "red", { size: 2, blink: 2.4 }); m.spot([...R[Math.floor(R.length / 2)], top + 1], "red", { size: 2, blink: 2.4 });
  }
  if (!near(m)) return;
  put(m, -5675.2, 1921.8, -7.73, 40, 34); awning(m, [-21.9, 2], [-21.8, -7], 4, 4.6, { skin: WHITE, posts: 2, light: 1 }); m.sign("BRIGHTON", -22.1, -2.4, 5.5, 180, 1.1, { ink: "#4A4642", glow: 2.4, most: 8 });
}

// ── KB국민은행 여의도본점 신관: 창이 한 칸 걸러 들어간 푸른 유리벽과, 층을 건너뛴 두 개의 큰 창 ──
export function kbstar(m) {
  put(m, -5880.5, 1454.9, -53.93, 62, 54); level(m, 0, -30); const R = [[-30.4, -26.8], [31.6, -26.8], [29.7, 27.7], [-31.4, 26.1]], G = "kbGlass", S = "kbSide", low = 13.2, eave = 111, H = 117, holes = [[4.2, 18.4, 85.4, 94.4, 1.6, "kbWell"], [49.6, 58.8, 42.8, 51.4, 1.6, "kbWell"]];
  const foot = inset(R, 4); under(m, R, "kbBase"); m.cap(R, 0.05, "paving"); m.ring(foot, 0, low, "kbBase"); m.cap(R, low, DARK, { down: true, dim: 0.35 });
  mass(m, R, low, eave, S, { roof: null, v: 0, inside: DARK, holes: { 0: holes }, side: (i) => (i ? null : { skin: G }) }); m.ring(inset(R, 0.35), eave, H, "kbCrown"); m.cap(R, eave, "roof"); m.cap(inset(R, 0.35), H - (near(m) ? 1.4 : 0), "roof"); m.solid(foot, low); m.solid(R, H); if (!near(m)) return;
  [...inset(R, 0.4)].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % 4], H - 1.4, H, DARK));
  for (const [s, t, h, k] of holes) { const a0 = s - 30.4, a1 = t - 30.4, b = -26.9; for (const [x, y, w, d] of [[(a0 + a1) / 2, h, a1 - a0 + 0.7, 0.35], [(a0 + a1) / 2, k, a1 - a0 + 0.7, 0.35]]) m.box(x, b, w, 0.5, y - d / 2, y + d / 2, WHITE); for (const x of [a0, a1]) m.box(x, b, 0.35, 0.5, h, k, WHITE); } // 큰 창의 흰 테
  R.forEach(([a, b], i) => { const e = [[-0.5, 0], [0.5, 0], [0.5, 0], [-0.5, 0]][i]; m.box(a + e[0], b, 1, 0.22, low - 2, eave + 1.5, "kbFin"); }); // 모서리 밖으로 나온 얇은 유리 날개
  for (let i = 0; i < 7; i++) m.column(-27 + i * 9.2, -25.4, 0.55, 0, low, "kbStone", { n: 10 }); for (let i = 1; i < 5; i++) for (const a of [-29.4, 29.2]) m.column(a, -25.4 + i * 10.4, 0.55, 0, low, "kbStone", { n: 8 });
  m.sign("KB국민은행", -15, -26.6, H - 5.1, -90, 4.6, { ink: INK, glow: 3.4, most: 18 }); star(m, -26.6, -26.75, H - 2.9, 1.7); m.sign("KB금융그룹", 4, -22.9, 8.2, -90, 2.2, { ink: INK, glow: 2.8, most: 12 }); m.wall([-3, -22.94], [11, -22.94], 0, 4.05, "door", { v: 0 }); m.pool(4, -29, 12, 1); m.pool(-18, -28, 9, 0.7); m.pool(22, -28, 9, 0.7);
  plant(m, H - 1.4, [[-8, 4, 30, 24, 2.6], [18, 12, 12, 18, 3.4]]); helipad(m, -6, 2, H + 2, 7.5); for (let i = 0; i < 9; i++) m.box(24, -20 + i * 2.2, 9, 0.4, H - 0.4, H, STEEL); m.spot([-29, -25, H + 1], "red", { size: 2.2, blink: 2.4 }); m.spot([28.5, 26, H + 1], "red", { size: 2.2, blink: 2.4 });
}
const star = (m, a, b, h, r) => on(m, a, b, h, -90, Array.from({ length: 10 }, (_, i) => { const t = (90 + i * 36) * (Math.PI / 180), k = i % 2 ? r * 0.45 : r; return [Math.cos(t) * k, Math.sin(t) * k]; }), GOLD); // 별 모양의 상표

// ── 포스트타워 여의도: 흰 판을 사선으로 엮은 두 몸이 위로 갈수록 갈라진다 ──
export function yeouidopost(m) {
  put(m, -5979.1, 1774.2, 38.02, 48, 40); level(m, 26, 9); const W = "postWeave", F = "postFin", H = 156.8, floor = 4.4, base = 4.4;
  // 두 몸의 아래쪽 줄(바깥에서 볼 때 왼쪽부터)과, 접히는 선의 높이. 위쪽은 살짝 벌어진다
  const P = [[-24.1, -18.1], [24.7, -18.1], [25.2, 7], [-24.1, 7]], P1 = [[-24.6, -20], [25.3, -20], [25.7, 5], [-24.6, 5]], pf = [118, 101, 91, 118];
  const S = [[21, 10.5], [23.4, 12.4], [23.6, 16], [21.6, 19.6], [18, 21.6], [13.5, 22.3], [6, 20.3], [0, 18.8], [-12, 18.2], [-24.1, 18.1]], S1 = [[14.5, 12.5], [16, 13.8], [16.4, 16], [15.6, 18.8], [14, 20.6], [11, 21.2], [5, 20.2], [-0.4, 19.6], [-12, 19.1], [-24.6, 19]], sf = S.map((_, i) => 91 + [0, 0, 0, 1, 3, 6, 11, 16, 25, 34][i]);
  const core = [[-23.6, 6], [19.5, 6], [19.5, 12], [14, 17], [-23.6, 17]]; under(m, [...P.slice(0, 3), [20, 7], ...S], "postBase"); m.ring(core, 0, H - 4, "postSlot", { v: 0 }); m.cap(core, H - 4, "roof"); m.solid([...P.slice(0, 3), ...S.slice(1)], H);
  // 아래쪽: 층마다 창의 자리를 조금씩 밀어 사선이 된다
  const row = (p, q, h, k, top) => { const l = long(p, q); m.wall(p, q, h, Math.min(top, h + floor), W, { u: -((k % 3) * 0.94), n: Math.ceil(l / 2.8) + 1, v: 0, m: 1 }); };
  const lines = [[P[0], P[1], pf[0], pf[1]], [P[1], P[2], pf[1], pf[2]], [P[3], P[0], pf[3], pf[0]], [S[9], P[3], pf[3], pf[3]]];
  if (m.lod) { for (const [p, q, hp, hq] of lines) m.wall(p, q, base, hp, W, { v: 0, highB: hq }); m.bend(S, base, (i) => sf[i], W, { v: 0 }); } else {
    for (const [p, q, hp, hq] of lines) for (let k = 0, h = base; h < Math.max(hp, hq) + 6; k++, h += floor) row(p, q, h, k, 200);
    for (let k = 0, h = base; h < 125; k++, h += floor) { const from = h < 90 ? 0 : S.findIndex((_, i) => sf[Math.min(9, i + 1)] + 6 > h); if (from < 0 || from > 8) break; m.bend(S.slice(from), h, h + floor, W, { u: -((k % 3) * 0.94), n: 24, v: 0, m: 1 }); }
  }
  for (const [p, q] of [[P[0], P[1]], [P[1], P[2]], [P[3], P[0]], [S[9], P[3]]]) m.wall(p, q, 0, base, "postBase"); m.bend(S, 0, base, "postBase", { v: 0 });
  // 접히는 선 위쪽: 흰 세로 살
  const quad = (p1, q1, hp, hq) => m.plate([[...p1, hp + 8], [...q1, hq + 8], [...q1, H], [...p1, H]], F, { v: (H - Math.min(hp, hq) - 8) % 4.4 }), fold = (p, q, p1, q1, hp, hq) => { m.plate([[...p, hp], [...q, hq], [...q1, hq + 8], [...p1, hp + 8]], F); quad(p1, q1, hp, hq); };
  fold(P[0], P[1], P1[0], P1[1], pf[0], pf[1]); fold(P[1], P[2], P1[1], P1[2], pf[1], pf[2]); fold(P[3], P[0], P1[3], P1[0], pf[3], pf[0]); fold(S[9], P[3], S1[9], P1[3], pf[3], pf[3]); m.wall(P[2], [19.5, 7], base, pf[2], "postSlot", { v: 0 }); m.plate([[...P[2], pf[2]], [19.5, 7, pf[2]], [19.5, 5, H], [...P1[2], H]], "postSlot");
  for (let i = 0; i < 9; i++) fold(S[i], S[i + 1], S1[i], S1[i + 1], sf[i], sf[i + 1]);
  m.cap([...P1.slice(0, 3), [-24.6, 5]], H - 1, "roof"); m.cap([...S1, [-24.6, 5], [14, 5]], H - 1.05, "roof"); if (!near(m)) return;
  for (let i = 0; i < 9; i++) { m.box(0, -18.6 + i * 1.1, 47, 0.3, H - 0.3, H + 0.1, WHITE); if (i < 6) m.box(-5, 13 + i * 1.05, 34, 0.3, H - 0.3, H + 0.1, WHITE); } // 지붕을 덮은 흰 살
  m.box(-3, -1, 26, 13, H - 1, H + 5.6, "postHouse", { roof: "ntsWhite" }); m.box(13.5, -2, 8, 9, H - 1, H + 3.4, "postHouse", { roof: "ntsWhite" }); helipad(m, -5, -1, H + 5.9, 5.6, "ntsWhite");
  // 북서쪽 발치에 비스듬히 걸린 흰 격자 차양과, 남동쪽의 타원 유리 지붕
  const c0 = [-10, 19], c1 = [20, 21]; m.plate([[...c0, 9], [-10, 31, 6.4], [21, 32, 6.4], [...c1, 9]].reverse(), "postNet", { both: true }); for (let i = 0; i < 5; i++) m.column(-8 + i * 7, 30, 0.2, 0, 6.6, WHITE, { n: 8 });
  const [oa, ob] = [17.2, -31.5]; m.lathe(oa, ob, [[14.4, 5.6], [14.8, 6], [9, 7], [0.01, 7.4]], "postNet", { n: m.lod ? 16 : 32, squash: 0.54 }); m.lathe(oa, ob, [[12.6, 0], [12.6, 5.7]], "clear", { n: m.lod ? 16 : 28, squash: 0.5 });
  m.sign("POST TOWER", 25.35, -9, 2.2, 0, 1.7, { ink: INK, glow: 3, most: 14 }); awning(m, [25.2, 6.8], [25, -4], 3.5, 4.6, { skin: WHITE, light: 1 }); m.pool(28, 9, 12, 1); m.pool(oa, ob - 9, 10, 0.8);
  for (const p of [P1[1], S1[9]]) m.spot([...p, H + 1], "red", { size: 2.2, blink: 2.4 });
}


// ── 금융감독원: 작은 네모 창을 두른 회색 화강석 가운데에 큰 푸른 유리 칸을 낸 두 겹의 건물 ──
export function fssyeouido(m) {
  put(m, -6419.7, 1858.9, 37.98, 56, 34); level(m, 0, 18); const G = "fssGrid", W = "fssStone", base = 9.6, storey = 3.9, R = rect(-27.8, -15.4, 27.8, 15.4), Q = rect(-15.7, -30.5, 36.7, -15.4), hall = [[27.8, -15.3], [36.7, -15.3], [36.7, -21.6], [44.8, -21.6], [44.8, 17.4], [27.8, 17.4]], H = 80, K = 88;
  const face = (p, q, high, n, edge = 9.15) => { const l = long(p, q), top = base + n * storey, hole = [edge, l - edge, base, top - 2 * storey]; m.wall(p, q, 0, base, "fssBase", { v: 0 }); if (hole[1] - hole[0] < 6 || !near(m)) m.wall(p, q, base, top, G, { v: 0 }); else { facade(m, p, q, base, top, G, [hole], { v: 0 }); m.wall(mix(p, q, hole[0] / l), mix(p, q, hole[1] / l), base, hole[3], "fssField", { v: 0 }); } m.wall(p, q, top, high, W); };
  under(m, R, W); under(m, Q, W); under(m, hall, W);
  face(R[1], R[2], H, 16, 6.1); face(R[2], R[3], H, 16); face(R[3], R[0], H, 16, 6.1); face([-27.8, -15.4], [-15.7, -15.4], H, 16); face(Q[0], Q[1], K, 18); face(Q[1], Q[2], K, 18); face(Q[3], Q[0], K, 18); m.wall([27.8, -15.4], [-15.7, -15.4], H, K, W); m.wall([36.7, -15.4], [27.8, -15.4], base, K, G, { v: 0 });
  m.cap(R, H - (near(m) ? 1.2 : 0), "roof"); m.cap(Q, K - (near(m) ? 1.2 : 0), "roof"); m.solid(R, H); m.solid(Q, K); mass(m, hall, 0, 12, "fssHall", { roof: "deckRoof" }); m.solid(hall, 12); if (!near(m)) return;
  for (const [r, h] of [[R, H], [Q, K]]) { m.ring(inset(r, -0.18), h - 0.5, h + 0.25, W); r.forEach((p, i) => m.wall(inset(r, 0.3)[(i + 1) % 4], inset(r, 0.3)[i], h - 1.2, h + 0.25, W)); m.ring(inset(r, -0.14), base - 0.7, base, W); }
  crown(m, inset(R, 2.6), H - 1.2, H + 4.6, 0.7, STEEL, 5.2); plant(m, H - 1.2, [[-13, 0, 16, 16, 4.2]]); m.box(12, 0, 16, 16, H - 1.2, H + 4.2, "louver", { roof: "roof" }); helipad(m, 12, 0, H + 5, 6.6); plant(m, K - 1.2, [[10, -23, 30, 8, 4]]);
  // 상표: 푸른 공 뒤로 흰 부채
  for (const [a, b, f] of [[20.6, 15.6, 90], [-28, 11, 180]]) { const [x, y] = f > 90 ? [a, b - 1] : [a - 1, b]; for (let i = 0; i < 9; i++) on(m, x, y, 75.9, f, [...arc(0, 0, 2.6, i * 24 - 54, i * 24 - 38, 2), ...arc(0, 0, 1.1, i * 24 - 54, i * 24 - 38, 1).reverse()], WHITE); on(m, f > 90 ? a - 0.1 : a, f > 90 ? b : b + 0.1, 74.5, f, circle(0, 0, 2.1, 20), BALL); }
  m.sign("금융감독원", 8.4, 15.6, 73, 90, 4.6, { ink: "#EFE9D2", glow: 3, most: 18 }); m.sign("금융감독원", -28, -0.8, 73, 180, 4.4, { ink: "#EFE9D2", glow: 3, most: 16 });
  awning(m, [9, 15.4], [-9, 15.4], 6, 5.6, { skin: STEEL, posts: 4, light: 1 }); m.sign("금융감독원", 0, 21.6, 6.2, 90, 1.5, { ink: "#EFE9D2", glow: 2.6, most: 10 }); m.wall([7, 15.5], [-7, 15.5], 0, 4.1, "door", { v: 0 });
}
const BALL = paint("#7FB4D3", 0.5);

// ── KDB산업은행 본점: 유리 홀과 둥근 기둥 위로 바깥으로 벌어진 큰 지붕이 떠 있다 ──
export function kdbbank(m) {
  put(m, -6453.7, 2308.6, 38.05, 130, 60); level(m, -80, -30); const W = "kdbStone", N = rect(-78.8, 11.6, 70.7, 31.5), H = 38.6, top = 38, low = 28.6, b0 = 11.6;
  under(m, N, W); m.wall([-78.8, b0], [-69.4, b0], 0, H, W); m.wall([-69.4, b0], [-57.8, b0], 0, 4.4, W); m.wall([-69.4, b0], [-57.8, b0], 4.4, 32, "kdbRibbon", { v: 0 }); m.wall([-69.4, b0], [-57.8, b0], 32, H, W); m.wall([-57.8, b0], [70.7, b0], 0, H, "kdbDark", { v: 0 }); m.wall(N[1], N[2], 0, H, W); m.wall(N[3], N[0], 0, H, W);
  m.wall([70.7, 31.5], [-50, 31.5], 0, 5.2, "kdbDark", { v: 0 }); m.wall([70.7, 31.5], [-50, 31.5], 5.2, H - 2, "kdbBlue", { v: 0 }); m.wall([70.7, 31.5], [-50, 31.5], H - 2, H, W); m.wall([-50, 31.5], [-70, 31.5], 0, 4.4, W); m.wall([-50, 31.5], [-70, 31.5], 4.4, 32, "kdbRibbon", { v: 0 }); m.wall([-50, 31.5], [-70, 31.5], 32, H, W); m.wall([-70, 31.5], [-78.8, 31.5], 0, H, W);
  m.cap(N, H - (near(m) ? 1 : 0), "ntsWhite"); m.solid(N, H); const D = rect(-20, -24, 57, 11.6); m.ring(D, -5, low, "kdbDark", (i) => (i === 2 ? null : { v: 5 })); m.solid(D, low);
  // 큰 지붕: 위로 갈수록 바깥으로 벌어지는 테두리에 유리 띠가 두 줄
  const up = [[-58, 11.5], [-58, -34], [66, -34], [66, 11.5]], dn = [[-53, 11.5], [-53, -29], [61, -29], [61, 11.5]], at = (i, t) => [...mix(dn[i], up[i], t), low + (top - low) * t];
  for (const [s, t, skin] of near(m) ? [[0, 0.07, "kdbLip"], [0.07, 0.3, "kdbPanel"], [0.3, 0.58, "kdbBand"], [0.58, 0.66, "kdbLip"], [0.66, 0.8, "kdbSlot"], [0.8, 1, "kdbPanel"]] : [[0, 0.3, "kdbPanel"], [0.3, 0.8, "kdbBand"], [0.8, 1, "kdbPanel"]]) for (let i = 0; i < 3; i++) m.plate([at(i, s), at(i + 1, s), at(i + 1, t), at(i, t)], skin, { v: 0 });
  m.cap(dn, low, "kdbSoffit", { down: true, dim: 0.12 });
  m.cap([[-58, -34], [66, -34], [66, 11.5], [46, 11.5], [46, -5.6], [-31, -5.6], [-31, 11.5], [-58, 11.5]], top, "ntsWhite"); // 가운데의 톱니 유리 지붕
  const teeth = m.lod ? 1 : 9, w = 77 / teeth; if (m.lod) m.cap(rect(-31, -5.6, 46, 11.5), top + 0.4, "greenhouse"); else for (let i = 0; i < teeth; i++) { const a = -31 + i * w; m.plate([[a, -5.6, top], [a + w * 0.72, -5.6, top + 2], [a + w * 0.72, 11.5, top + 2], [a, 11.5, top]], "greenhouse"); m.plate([[a + w * 0.72, -5.6, top + 2], [a + w, -5.6, top], [a + w, 11.5, top], [a + w * 0.72, 11.5, top + 2]], WHITE); m.plate([[a, -5.6, top], [a + w, -5.6, top], [a + w * 0.72, -5.6, top + 2]], WHITE); }
  // 지붕 밑의 타원 유리 홀과 그 위로 솟은 둥근 몸
  const E = [-44.7, -13.5], oval = arc(...E, 24, 0, 360, m.lod ? 20 : 44, 12.8).slice(0, -1), t = 14.4; m.bend(oval, -5, 0, W, { closed: true, blank: true }); m.bend(oval, 0, t - 0.6, "kdbHall", { closed: true, v: 0 }); m.bend(oval, t - 0.6, t + 0.2, "kdbLip", { closed: true }); m.cap(oval, t - 0.1, SAND); m.solid(oval, t); m.lathe(-37, -12.5, [[8.6, t - 0.1], [8.6, low]], "kdbDrum", { n: m.lod ? 14 : 32 }); if (!near(m)) return;
  m.bend(arc(...E, 24.35, -92, -8, 24, 13.15), 0.6, t - 1, "kdbSlats", { v: 0 }); // 남동쪽을 가린 세로 살
  [...N].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % 4], H - 1, H, W)); m.wall([-78.86, 16.6], [-78.86, 15.6], 2, H - 5, DARK); m.box(-73, 31.7, 1.1, 0.4, 2, H - 5, DARK);
  for (const [a, b, f] of [[-76.4, b0 - 0.16, -90], [-52.6, 31.66, 90]]) { m.sign("KDB산업은행", a + (f < 0 ? 9.7 : -9.7), b, 33, f, 4.4, { ink: "#2D4C80", glow: 3.2, most: 15 }); for (const [k, ink] of [[-1, SKY], [1, NAVY]]) { const v = [[1.7, 0], [0.55, 1.3], [-0.2, 1.3], [0.75, 0], [-0.2, -1.3], [0.55, -1.3]].map(([x, y]) => [x * k + k * 0.3, y]); on(m, a, b, 35.2, f, k > 0 ? v : v.reverse(), ink); } }
  plant(m, H - 1, [[-58, 22, 14, 10, 4.2, "ntsWhite"], [-36, 21, 12, 8, 3, "louver"], [28, 21, 24, 9, 3.4, "louver"]]); helipad(m, -2, 21.6, H + 1, 7.4); m.box(-40, -22, 6, 3, top, top + 1, "louver");
  // 남서쪽 마당에 한 줄로 선 돌 원반 다섯
  for (let i = 0; i < 5; i++) { const a = -85.2 + i * 2.55, b = -53.4 - i * 0.45, h = m.foot(a, b) + 2.3, r = 2.35, ring = (k, x) => circle(0, 0, k, m.lod ? 14 : 28).map(([p, q]) => [a + x, b - p, h + q]), l = ring(r, -0.42), n = ring(r, 0.42); m.plate(l, "kdbDisc"); m.plate([...n].reverse(), "kdbDisc"); l.forEach((p, j) => { const k = (j + 1) % l.length; m.plate([l[k], p, n[j], n[k]], "kdbDrum"); }); if (!m.lod) { m.plate(ring(1.15, -0.45), RINGED); m.plate(ring(0.6, -0.48), SKY); m.plate(ring(1.15, 0.45).reverse(), RINGED); m.plate(ring(0.6, 0.48).reverse(), SKY); } m.solid(rect(a - 0.42, b - 1.6, a + 0.42, b + 1.6), h + 2); }
  m.rod([-85.2, -53.4, m.foot(-85.2, -53.4) + 2.3], [-75, -55.2, m.foot(-75, -55.2) + 2.3], 0.09, STEEL); for (let i = 0; i < 5; i++) m.pool(-66 + i * 9, -28, 9, 0.7); m.rim(arc(...E, 24.4, 95, 320, 20, 13.2), t + 0.3, "warm", { power: 0.4, size: 0.16 }, false);
}
const SAND = paint("#BDB29D", MADE.stone), NAVY = paint("#2E57A0", 0.4), SKY = paint("#5F97C6", 0.4), RINGED = paint("#8B887E", MADE.stone);

// ── 여의도 파크센터(메리어트): 배가 부른 옥색 유리 탑 두 채 ──
export function parkcenter(m) {
  const G = "parkGlass", low = 8.4, eave = 127.2, H = 135.2;
  const towers = [[-6667.9, 1671.8, -48.49, [[-20.5, -8.5], [-10.2, -10.2], [2.8, -11.5], [9.8, -11.5], [19.3, -10.9], [18.5, -1.6], [20.3, 8.6], [15.6, 9.7], [0.5, 11.3], [-19.2, 11.3], [-18.6, 3]]], [-6653.7, 1624.3, -55.43, [[-19.4, -10.7], [-9.5, -11.4], [2.9, -11.1], [20.6, -8.5], [18.5, 2.5], [19.2, 11.2], [1.3, 11.2], [-12.1, 10.1], [-20.6, 8.6], [-18.8, 0.8], [-18.7, -2.4]]]];
  for (const [k, [x, y, deg, R]] of towers.entries()) {
    put(m, x, y, deg, 40, 22); const c0 = k ? 3 : 4, front = R.slice(0, c0 + 1), foot = inset(R, 2.6), n = R.length, H1 = k ? H - 1.6 : H;
    under(m, foot, "parkStone"); m.ring(foot, 0, low, "parkBase", { v: 0 }); m.cap(R, low, "ntsWhite", { down: true, dim: 0.3 });
    m.bend(front, low, eave, G, { v: 0 }); m.bend(front, eave, H, "parkLouver"); for (let i = c0; i < n; i++) { const p = R[i], q = R[(i + 1) % n]; m.wall(p, q, low, eave, G, { v: 0 }); m.wall(p, q, eave, H1, "parkLouver"); } m.wall(R[c0], R[(c0 + 1) % n], eave, H1, "parkLouver"); m.cap(R, near(m) ? H1 - 4.4 : H1, "roofGreen"); m.solid(foot, low); m.solid(R, H1); if (!near(m)) continue;
    [...R].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % n], H1 - 4.4, H1, "parkLouver")); m.ring(inset(R, -0.12), eave - 0.35, eave + 0.1, WHITE);
    for (const i of [n - 1, c0 + 1]) { const p = R[i]; for (const q of [mix(p, R[(i + 1) % n], 0.12), mix(p, R[(i + n - 1) % n], 0.25)]) m.box(q[0], q[1], 0.3, 0.3, low, eave, WHITE, { roof: null }); } // 양 끝의 접힌 자리를 긋는 흰 줄
    for (const p of [...R.map((_, i) => (i % 2 ? null : inset(R, 0.9)[i])).filter(Boolean)]) m.column(p[0], p[1], 0.75, 0, low, "parkStone", { n: 10 }); m.box(0, 0, 17, 15, H1 - 4.4, H1 + 0.4, "louver", { roof: "roof" }); helipad(m, 0, 0, H1 + 1.2, 6.4);
    for (const p of [R[0], R[c0], R[c0 + 4]]) m.spot([...p, H + 0.6], "red", { size: 2, blink: 2.4 });
    if (!k) m.sign("Marriott", -1.5, -11.5, eave - 8.6, -92, 10, { ink: "#A5323A", glow: 3, most: 24, out: 0.6 });
  }
  if (!near(m)) return;
  put(m, -6653.7, 1624.3, -55.43, 40, 22); m.box(-27, -4, 11, 11, -4, 8.6, "parkBase", { roof: "ntsWhite", v: 4 }); m.box(-33.2, -4, 1.2, 12, -4, 10, "parkStone"); m.box(-27, -9.8, 11, 0.8, 7.4, 9.6, "parkStone"); m.solid(rect(-33.8, -10, -21.5, 1.5), 9); awning(m, [-32.4, -9.8], [-21.6, -9.8], 4, 5, { skin: STEEL, posts: 2, light: 1 }); m.sign("PARKCENTRE", -27, -10.3, 7.8, -90, 1.5, { ink: "#4A4E50", glow: 2.6, most: 9 });
}

// 벽 p-q에서 cuts [[처음, 끝], ...]의 자리에만 창을 넣고 나머지는 돌로 둔다
const strips = (m, p, q, low, high, cuts, glass, stone, more = { v: 0 }) => { const l = long(p, q), put1 = (s, t, skin, e) => { if (t - s > 0.02) m.wall(mix(p, q, s / l), mix(p, q, t / l), low, high, skin, e); }; let x = 0; for (const [s, t] of cuts) { put1(x, s, stone); put1(s, t, glass, more); x = t; } put1(x, l, stone); };

// ── 목동 현대41타워: 베이지색 돌에 띠창을 두른 높은 탑, 동쪽에 덧붙은 낮은 몸, 넓은 상가 아랫단 ──
export function hyundai41(m) {
  put(m, -10441.3, 2426.9, 79.87, 74, 58); level(m, -39, 0); const W = "hy41Stone", G = "hy41Band", P = [[37.9, -28.5], [38.1, 21.7], [15.7, 21.7], [15.5, 30.8], [-35.6, 31], [-35.4, -28.5]], low = 29.4, storey = 3.96, H = low + storey * 34, K = low + storey * 12, T = rect(-33.4, 2.5, 14.6, 30.7), B = rect(-28.4, -12, 14.6, 2.5);
  under(m, P, W); mass(m, P, 0, 4.6, "hy41Shop", { roof: null, v: 0 }); mass(m, P, 4.6, 23, "hy41Low", { roof: null, v: 0 }); m.ring(P, 23, low, W); m.cap(P, low - 1.1, "deckRoof"); m.solid(P, low);
  // 탑의 좁은 남북 벽은 넓은 창, 좁은 창, 넓은 창의 세 묶음이고 긴 벽은 끝까지 이어지는 띠창이다
  const ends = [[1.4, 10.7], [12, 16.65], [17.95, 27.25]], wide = [[1.6, 46.4]], top = H + 1.6;
  strips(m, T[3], T[0], low, H, ends, G, W); strips(m, T[1], T[2], low, H, ends, G, W); strips(m, T[2], T[3], low, H, wide, G, W); strips(m, T[0], T[1], K, H, wide, G, W); m.wall([-33.4, 2.5], [-28.4, 2.5], low, K, G, { v: 0 }); m.ring(T, H, top, W); m.cap(T, H + (near(m) ? 0.4 : 1.6), "roof"); m.solid(T, H);
  strips(m, B[3], B[0], low, K, [[1.2, 13.4]], G, W); strips(m, B[0], B[1], low, K, [[1.2, 41.8]], G, W); strips(m, B[1], B[2], low, K, [[1.2, 13.4]], G, W); m.wall([-28.4, -12], [14.6, -12], K, K + 1.4, W); m.wall([-28.4, 2.5], [-28.4, -12], K, K + 1.4, W); m.wall([14.6, -12], [14.6, 2.5], K, K + 1.4, W); m.cap(B, K + (near(m) ? 0.4 : 1.4), "roof"); m.solid(B, K); if (!near(m)) return;
  m.ring(inset(P, -0.5), low - 1.2, low + 0.2, W); m.cap(inset(P, -0.5), low - 1.2, W, { down: true, dim: 0.3 }); m.ring(inset(P, -0.3), 4.4, 5, W); [...P].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % r.length], low - 1.1, low + 0.2, W)); m.cap(inset(P, -0.5), low + 0.2, W, { holes: [inset(P, 0.35)] });
  // 옥상: 돌로 된 열린 틀이 탑보다 동쪽과 북쪽으로 조금 나온다
  crown(m, rect(-33.6, -0.6, 17.4, 30.9), H + 1.4, H + 7, 1, "hy41Stone", 6.4); m.box(-9, 16.6, 25, 14, H, H + 6, W, { roof: "roof" }); m.box(-9, 16.6, 13, 13, H + 6, H + 8, W, { roof: "roof" }); helipad(m, -9, 16.6, H + 8.8, 5.8);
  for (let i = 0; i < 5; i++) { const h = H - 6 - i * 8; m.box(15.8, 4.4, 2.3, 3.8, h, h + 2.4, W); } // 북동쪽 모서리의 계단진 돌출부 m.box(-6, -5, 16, 9, K, K + 3.2, "louver", { roof: "roof" });
  m.sign("현대41타워", -36.1, -4.4, 23.6, 180, 5.2, { ink: "#C79A4B", glow: 2.8, most: 18 }); m.sign("HYUNDAI 41 TOWER", 0, -29.1, 24.6, -90, 2.8, { ink: "#C79A4B", glow: 2.6, most: 26 }); awning(m, [-35.6, 14], [-35.5, -2], 4.5, 5, { skin: STEEL, posts: 4, light: 1 }); m.wall([-35.62, 11], [-35.56, 1], 0, 4.1, "door", { v: 0 }); awning(m, [-10, -28.5], [8, -28.5], 4, 5, { skin: STEEL, light: 0.9 });
  for (const p of [T[0], T[2], [17, 0]]) m.spot([...p, H + 7.6], "red", { size: 2.2, blink: 2.4 });
}

// ── SBS 방송센터: 흰 사다리 틀 사이에 옥빛 유리를 끼운 탑. 옥상에 기운 차양과 송신탑, 서쪽 끝에 둥근 헬기장 ──
export function sbsmokdong(m) {
  put(m, -10624.4, 2510.4, -10.45, 56, 26); level(m, 0, -16); const F = "sbsBay", G = "sbsGlass", storey = 3.95, base = 7.9, H = base + storey * 20, top = 90.4, sky = [base + storey * 10, base + storey * 12], w = -26.3, e = 29.9, c0 = -18.7, c1 = 22.3, d = 0.9, R = rect(w, -12.5, e, 12.4);
  under(m, R, "sbsStone"); m.solid(rect(w - 1, -12.5, 35.7, 12.4), H);
  for (const s of [-1, 1]) { const b = s < 0 ? -12.5 : 12.4, k = b - s * d, wall = (a0, a1, y, low, high, skin) => (s < 0 ? m.wall([a0, y], [a1, y], low, high, skin, { v: 0 }) : m.wall([a1, y], [a0, y], low, high, skin, { v: 0 })); for (const [a0, a1] of [[w, c0], [c1, e]]) { wall(a0, a1, b, 0, base, "sbsBase"); wall(a0, a1, b, base, H + 3.4, F); } wall(c0, c1, k, 0, base, "sbsBase"); wall(c0, c1, k, base, sky[0], G); wall(c0, c1, k, sky[0], sky[1], "sbsSky"); wall(c0, c1, k, sky[1], H, G); wall(c0, c1, k, H, top, "sbsFence"); if (near(m)) { for (const [a, t] of [[c0, 1], [c1, -1]]) { const p = [a, b], q = [a, k]; t * s < 0 ? m.wall(p, q, 0, H + 3.4, WHITE) : m.wall(q, p, 0, H + 3.4, WHITE); m.column(a + t * 0.45, b - s * 0.3, 0.42, 0, H + 2, WHITE, { n: 10 }); } for (const h of [sky[0], (sky[0] + sky[1]) / 2, sky[1]]) m.box((c0 + c1) / 2, k + s * 0.2, c1 - c0, 0.9, h - 0.35, h + 0.2, WHITE); } }
  m.wall([w, 12.4], [w, -12.5], 0, H + 3.4, "sbsEnd", { v: 0 }); m.wall([e, -12.5], [e, 12.4], 0, H + 3.4, "sbsEnd", { v: 0 }); m.cap(R, H, "deckRoof"); for (const [a0, a1] of [[w, c0], [c1, e]]) { m.cap(rect(a0, -12.5, a1, 12.4), H + 3.4, "deckRoof"); m.wall(...(a0 === w ? [[a1, -12.5], [a1, 12.4]] : [[a0, 12.4], [a0, -12.5]]), H, H + 3.4, "sbsStone"); }
  m.box(32.8, 0, 5.8, 10, -4, 93, "sbsStone"); const pad = [-23, 2.6, 91.6]; m.lathe(pad[0], pad[1], [[7, pad[2] - 1.2], [11.4, pad[2] - 0.3], [11.4, pad[2] + 0.3]], "sbsPad", { n: m.lod ? 16 : 32 }); m.cap(circle(pad[0], pad[1], 11.4, m.lod ? 16 : 32), pad[2] + 0.3, "sbsPad");
  // 송신탑
  const M = [20.5, 4], up = 116; if (!near(m)) { m.box(...M, 2.6, 2.6, H, up, DARK); return; } for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2, [x, y] = [Math.cos(t), Math.sin(t)]; m.rod([M[0] + x * 1.9, M[1] + y * 1.9, H], [M[0] + x * 1.1, M[1] + y * 1.1, up - 7], 0.16, MAST, { sides: 4 }); } for (let h = H + 4; h < up - 7; h += 4.4) m.lathe(...M, [[1.5, h], [1.75, h + 0.2], [1.5, h + 0.4]], MAST, { n: 10 }); for (const [h, r] of [[H + 13, 3.1], [up - 7, 2]]) { m.lathe(...M, [[0.4, h], [r, h + 0.3], [r, h + 1.3]], MAST, { n: 16 }); m.cap(circle(...M, r, 16), h + 0.5, MAST); } m.rod([...M, up - 7], [...M, up + 5], 0.4, MAST, { thin: 0.08 }); m.spot([...M, up + 5.4], "red", { size: 2.4, blink: 2.4 });
  for (const [x, y, h, r, f] of [[-1.9, -1.6, H + 6, 1.1, 230], [1.8, -1.8, H + 7.5, 1, 300], [2, -1.2, H + 10, 0.8, 320], [-2, 0.6, H + 9, 0.9, 170]]) on(m, M[0] + x, M[1] + y, h, f, circle(0, 0, r, 14), WHITE);
  // 남쪽으로 들린 큰 차양과 그 밑의 살
  const s0 = [-14.6, 96.4], s1 = [-3.4, 91.6]; m.plate([[c0, s1[0], s1[1]], [c0, s0[0], s0[1]], [c1 - 1, s0[0], s0[1]], [c1 - 1, s1[0], s1[1]]], "sbsSlat"); m.plate([[c0, s0[0], s0[1] - 0.15], [c0, s1[0], s1[1] - 0.15], [c1 - 1, s1[0], s1[1] - 0.15], [c1 - 1, s0[0], s0[1] - 0.15]], "sbsSlat"); for (let i = 0; i < 12; i++) { const a = c0 + 0.6 + i * 3.52; m.rod([a, s0[0] - 0.3, s0[1] - 0.5], [a, s1[0], s1[1] - 0.6], 0.16, STEEL, { sides: 4 }); if (i % 2) m.rod([a, -11.6, H], [a, -10.8, 94.4], 0.14, STEEL, { sides: 4 }); }
  for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); m.rod([pad[0] + x * 6.6, pad[1] + y * 6.6, pad[2] + 0.42], [pad[0] + x * 11.3, pad[1] + y * 11.3, pad[2] + 0.42], 0.1, WHITE, { sides: 4 }); } m.lathe(...pad.slice(0, 2), [[11.4, pad[2] + 0.3], [11.5, pad[2] + 0.9], [11.2, pad[2] + 0.9]], WHITE, { n: 32 }); helipad(m, pad[0], pad[1], pad[2] + 1, 5.4, "sbsPad"); for (const [x, y] of [[-29.5, -2], [-29.5, 7]]) m.rod([x, y, pad[2] - 0.6], [w, y, H - 5], 0.3, STEEL);
  for (const [a, b, r] of [[2, 6, 2.2], [9, 1, 1.7], [12, 8, 1.9], [-5, 7.6, 1.5]]) m.lathe(a, b, [[0.3, H], [0.3, H + 1.6], [r, H + 2.6], [r * 0.4, H + 2.1]], WHITE, { n: 14 }); // 옥상의 접시 안테나
  for (let i = 0; i < 20; i++) { const h = base + i * storey; m.box(w - 0.75, 0, 1.5, 21, h - 0.22, h, BRACK, { under: BRACK }); m.box(e + 0.75, -8.6, 1.5, 6.6, h - 0.22, h, BRACK, { under: BRACK }); }
  m.box(7.5, -13.2, 11, 2.2, sky[0] - 0.4, sky[0] + 1.6, STEEL); const S0 = [-6.4, -12.9, 85.6]; on(m, ...S0, -90, circle(0, 0, 2.5, 24), RINGS); on(m, S0[0], S0[1] - 0.06, S0[2], -90, circle(0, 0, 1.55, 24), IVORY); on(m, S0[0], S0[1] - 0.12, S0[2], -90, circle(0, 0, 1.15, 20), SUN); m.sign("SBS", 2.4, -12.8, 81.8, -90, 8.6, { ink: INK, glow: 3.4, most: 13 }); m.sign("SBS", -26.5, -4, H - 9, 180, 5, { ink: INK, glow: 3.2, most: 10 });
  awning(m, [-10, -11.6], [14, -11.6], 6, 6.4, { skin: WHITE, posts: 5, light: 1 }); m.wall([-3, -11.66], [7, -11.66], 0, 4.1, "door", { v: 0 });
  // 북쪽의 공개홀: 옥빛 유리벽에 둥근 창, 모서리는 돌
  put(m, -10615, 2552.2, -10.39, 71, 54); level(m, 0, 27); const S = [[-26.9, -13], [-19, -13], [-19, -28.4], [19, -28.4], [19, -13], [26.7, -13], [26.7, 24.8], [-26.9, 24.8]], T = 25; under(m, S, "sbsStone"); mass(m, S, 0, 6.2, "sbsSteel", { roof: null }); mass(m, S, 6.2, T, "sbsStudio", { roof: "deckRoof", side: (i) => (i > 0 && i < 4 ? { skin: "greenhouse" } : null) }); m.solid(S, T);
  for (const [a0, a1] of [[-35.6, -26.9], [26.7, 35.7]]) { const X = rect(a0, -9.6, a1, 15.6); under(m, X, "sbsStone"); m.ring(X, 0, 21, "sbsStone"); m.ring(X, 21, 27.2, "sbsBrown"); m.cap(X, 27.2, "deckRoof"); m.solid(X, 27); }
  if (!m.lod) for (let i = 0; i < 6; i++) for (const k of [-1.7, 1.7]) { const a = -21 + i * 8.4 + k; on(m, a, 24.9, 15.6 - (i % 2) * 4.4, 90, circle(0, 0, 1.25, 16), DARK); on(m, a, 24.95, 15.6 - (i % 2) * 4.4, 90, circle(0, 0, 0.95, 16), POOL); }
  m.lathe(30.5, 19.8, [[4, -3], [4, 23]], "greenhouse", { n: 20 }); m.cap(circle(30.5, 19.8, 4, 20), 23, "deckRoof"); m.sign("SBS", 0, 25, 20.4, 90, 3.6, { ink: INK, glow: 3, most: 10 }); awning(m, [8, 24.8], [-8, 24.8], 4, 4.8, { skin: WHITE, posts: 3, light: 1 }); plant(m, T - 1, [[0, 2, 30, 14, 3.6]]);
}
const MAST = paint("#3A3E42", MADE.metal), BRACK = paint("#3E4A4C", MADE.metal), RINGS = paint("#5E97BE", 0.5), SUN = paint("#E2A55A", 0.6), POOL = paint("#6E8C92", MADE.glass);

// ── CBS 기독교방송: 돌에 띠창을 두른 동쪽과 푸른 유리벽의 남쪽과 서쪽, 옥상에 가는 틀 ──
export function cbsmokdong(m) {
  put(m, -10509.6, 2433, 79.83, 76, 56); level(m, -40, 4); const W = "cbsStone", B = "cbsBand", G = "cbsGlass", low = 17.6, H = low + 3.9 * 18, T = rect(-16.8, -13.6, 18, 20.2), P = [[21, -24.3], [21.2, -14.8], [37.1, -14.6], [37.4, 20.3], [8.5, 20.1], [8.3, 32.4], [-3.8, 32.3], [-3.7, 20.9], [-33.2, 20.8], [-33.2, -15.3], [-39.2, -15.6], [-39, -24.3]];
  under(m, P, W); mass(m, P, 0, 5.6, "cbsBase", { roof: null, v: 0 }); mass(m, P, 5.6, low, "cbsLow", { roof: "deckRoof", v: 0 }); m.solid(P, low);
  strips(m, T[0], T[1], low, H, [[1.8, 28.4], [30.2, 34.2]], B, W); strips(m, T[1], T[2], low, H, [[2, 31.8]], B, W); strips(m, T[2], T[3], low, H, [[1.2, 33.6]], G, W); strips(m, T[3], T[0], low, H, [[1.4, 32.4]], G, W); m.wall([13.2, -13.68], [17.4, -13.68], low, H, G, { v: 0 }); m.ring(T, H, H + 2.6, W); m.cap(T, H + (near(m) ? 0.6 : 2.6), "roof"); m.solid(T, H); if (!near(m)) return;
  crown(m, inset(T, -0.9), H + 2.4, H + 6.6, 0.5, STEEL, 8.6); plant(m, H + 0.6, [[4, 10, 20, 14, 4.2], [-6, -6, 14, 9, 3.4]]); m.box(10, -4, 2, 2, H, H + 9, STEEL); m.rod([10, -4, H + 9], [10, -4, H + 21], 0.3, STEEL, { thin: 0.06 }); m.spot([10, -4, H + 21.4], "red", { size: 2, blink: 2.4 });
  for (const [a, b, f, tall] of [[1, 20.5, 90, 6], [-17.1, 3.4, 180, 6]]) m.sign("CBS", a, b, H - 7.2, f, tall, { ink: "#F1F4F6", glow: 3.4, most: 13 }); m.sign("CBS", -2, -13.9, H - 0.2, -90, 3.4, { ink: "#2F5C96", glow: 3, most: 10 });
  m.cap(rect(-31.6, -13, -18, 19), low + 0.02, "lawn"); for (const [a, b] of [[-29, -8], [-24, 2], [-30, 9], [-21, 15]]) m.tree(a, b, 3.6, 4, low); // 아랫단 옥상의 뜰
  awning(m, [8.3, 32.4], [-3.8, 32.3], 3.6, 5, { skin: STEEL, posts: 3, light: 1 }); m.wall([6.5, 32.46], [-2, 32.42], 0, 4.1, "door", { v: 0 }); m.sign("CBS 기독교방송", 2.3, 32.5, 13.2, 90, 1.9, { ink: "#F1F4F6", glow: 2.8, most: 11 }); m.sign("CBS", -33.4, 3, 12.6, 180, 2.6, { ink: "#2F5C96", glow: 2.8, most: 8 });
}

// ── 이대목동병원: 크림색 긴 병동 앞에 짙은 유리의 낮은 진료동, 뒤쪽의 별관 둘, 길 건너 초록 지붕의 주차장 ──
export function ewhamokdong(m) {
  put(m, -9519.9, 3350.6, 22.91, 90, 70); level(m, 0, 40); const W = "ewhaStone", G = "ewhaWard", low = 16, H = low + 3.55 * 11, P = [[42.5, -40], [42.1, 15], [46.2, 14.8], [45.4, 37.3], [-8.9, 36.9], [-8.6, 32.3], [-52.2, 31.9], [-52.9, -10.9], [-25.6, -11.3], [-25.7, -28.4], [-34.7, -28.1], [-34.6, -40]], R = rect(-50, -10.5, 40.5, 3.5);
  under(m, P, W); mass(m, P, 0, low, "ewhaLow", { roof: "roofGreen", v: 0, side: (i) => (i === 3 || i === 5 ? { skin: "ewhaGlass" } : null) }); m.solid(P, low); m.solid(R, H);
  strips(m, R[2], R[3], low, H, [[0.6, 31.8], [36.4, 83.2]], G, W); strips(m, R[0], R[1], low, H, [[4, 87.2]], G, W); m.wall(R[1], R[2], low, H, W); m.wall(R[3], R[0], low, H, W); m.cap(R, H, "roofGreen"); m.wall([7.8, 3.56], [4.5, 3.56], low, H + 0.6, "ewhaSlot", { v: 0 }); m.wall([-50.06, -1.6], [-50.06, -4.8], low, H, "ewhaSlot", { v: 0 });
  // 옥상: 양쪽으로 층진 기계실과 이름을 단 흰 상자, 물탱크 둘
  for (const [a, b, w, d, h] of [[-34, -3.5, 29, 12, 5.4], [-46.8, -3.5, 5.4, 13, 8], [26, -3.5, 24, 11, 3]]) m.box(a, b, w, d, H - 0.5, H + h, W, { roof: "roof" }); m.box(1.5, 1.4, 17, 3, H, H + 5.2, "ntsWhite"); if (near(m)) {
    m.ring(inset(R, -0.12), H - 0.3, H + 0.9, W); [...R].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % 4], H, H + 0.9, W)); for (const a of [-14.5, 11.6, 33]) m.lathe(a, -2.6, [[2.6, H], [2.6, H + 3.6], [1.6, H + 4.8], [0.02, H + 5.2]], WHITE, { n: m.lod ? 10 : 18 });
    m.sign("이대목동병원", 1.5, 3, H + 0.7, 90, 5, { ink: "#1E6B4C", glow: 3.2, most: 16 }); [..."이대목동병원"].forEach((c, i) => m.sign(c, -47, 3.56, H - 7.4 - i * 3.5, 90, 4, { ink: "#1E6B4C", glow: 3, most: 4 })); m.sign("이대목동병원", -34, 32.1, 11.2, 90, 2.6, { ink: INK, glow: 3, most: 13 });
    for (const [p, q] of [[P[3], P[4]], [P[5], P[6]]]) { const d = out(p, q, 0.12), [e, f] = [shift(p, d), shift(q, d)]; m.wall(e, f, low - 1.2, low + 0.9, "ewhaBrown"); m.wall(f, e, low - 0.2, low + 0.9, "ewhaBrown"); } awning(m, [36, 37.3], [2, 37.1], 7, 5.4, { skin: IVORY, posts: 5, light: 1 }); m.wall([26, 37.3], [12, 37.2], 0, 4.1, "door", { v: 0 }); m.spot([-46, -3, H + 8.6], "red", { size: 2, blink: 2.4 }); plant(m, low - 1, [[-20, 18, 10, 7, 3.4, "ewhaStone"], [18, 22, 9, 6, 3, "ewhaStone"]]);
  }
  put(m, -9436.9, 3304.4, 24.36, 34, 34); level(m, 18, 0); const A = [[-13, -16.2], [16.3, -16.2], [16.3, -13.6], [19, -13.5], [19, -6.2], [16.3, -2.3], [16.3, 17.2], [-13, 17.2]]; under(m, A, "ewhaPlate"); mass(m, A, 0, 44, "ewhaGrid", { roof: "deckRoof", v: 0 }); m.solid(A, 44); m.box(-15.2, -2, 4.4, 28, -4, 49, W); if (near(m)) { crown(m, rect(-12.6, -15.8, 16.2, 17), 43.6, 49.6, 2.8, "ewhaLeaf", 4.8); m.sign("이대목동병원", 16.4, 2, 46, 0, 3.8, { ink: "#E2C98C", glow: 3.2, most: 17 }); m.box(2, 0, 14, 16, 43, 47, "louver", { roof: "roof" }); awning(m, [16.3, 0], [16.3, 12], 4, 5, { skin: STEEL, posts: 3, light: 0.8 }); }
  put(m, -9501.4, 3276.9, 23.69, 94, 30); level(m, 0, -11); const B = [[-43, -10], [38.3, -10.8], [38.4, -17.1], [50.9, -16.9], [51.9, 5.5], [14.8, 5.8], [8, 8.4], [-21.2, 8.4], [-25.5, 19.6], [-33, 22.4], [-42.9, 19.6]]; under(m, B, "ewhaPlate"); mass(m, B, 0, 31, "ewhaOld", { roof: null, v: 0 }); mass(m, B, 31, 34.2, "ewhaBrown", { roof: "roof" }); m.solid(B, 34); plant(m, 33.2, [[-32, 4, 14, 14, 4], [18, -2, 26, 8, 3.6], [42, -6, 10, 10, 4.4]]);
  put(m, -9531.4, 3427.9, 23.6, 48, 40); level(m, -25, 0); const K = rect(-24.2, -20, 24.2, 20); under(m, K, "ewhaStone"); m.ring(K, 0, 17.5, "ewhaDeck", { v: 0 }); m.cap(K, 16.4, "ewhaLot"); m.solid(K, 17); if (!near(m)) return; [...K].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % 4], 16.4, 17.5, WHITE)); m.box(-24.6, 13.6, 0.6, 10, 2, 18.6, "ewhaLeaf"); m.sign("EUMC", -25, 13.6, 14.4, 180, 2.4, { ink: INK, glow: 3, most: 8 }); m.sign("이대목동병원", -25, 13.6, 11.6, 180, 1.7, { ink: INK, glow: 2.8, most: 8.4 }); m.box(18, -14, 8, 6, 16.4, 20, "ewhaStone", { roof: "roof" });
}

// ── 목동운동장. 잔디는 지도가 그리므로 덮지 않고, 관중석과 지붕과 조명탑만 세운다 ──
const BLUE = paint("#4F7FA6", MADE.metal), TUBE = paint("#C9CECE", MADE.metal), CHALK = paint("#E9E9E3", 0.08), LEAF = paint("#2C5B45", MADE.metal), POST = paint("#D2B24A", 0.1), PRINT = paint("#454D57", MADE.stone);
const seats = (m, low, high, skin, closed = false) => sheet(m, [low, high].map((r) => [...r].reverse()), skin, { closed }); // 안에서 바라보는 비탈
const loop = (ra, rb, n, from = 0, to = 360, h = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = ((from + ((to - from) * i) / n) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), k = (Math.abs(c / ra) ** 2.2 + Math.abs(s / rb) ** 2.2) ** (-1 / 2.2); return [c * k, s * k, h]; });
// 조명탑: 세 가닥 흰 관을 층층이 묶고, 꼭대기에 여섯 모의 등판을 그라운드 쪽으로 숙여 단다
function lamp(m, a, b, H, face) {
  const t = (face * Math.PI) / 180, d = [Math.cos(t), Math.sin(t)], leg = (k, h) => { const e = t + (k * Math.PI * 2) / 3, r = 2.6 - (h / H) * 1.1, x = (h / H) * 2.2; return [a + d[0] * x + Math.cos(e) * r, b + d[1] * x + Math.sin(e) * r, h]; };
  for (let k = 0; k < 3; k++) m.rod([...leg(k, 0).slice(0, 2), -2], leg(k, H), 0.42, TUBE, { thin: 0.3, sides: m.lod ? 4 : 6 }); if (near(m)) for (let i = 1; i < 8; i++) for (let k = 0; k < 3; k++) m.rod(leg(k, (H * i) / 8), leg((k + 1) % 3, (H * i) / 8), 0.16, TUBE, { sides: 4 });
  const c = [a + d[0] * 4, b + d[1] * 4], side = [-d[1], d[0]], pan = (x, r) => circle(0, 0, r, 6).map(([p, q]) => [c[0] + side[0] * p + d[0] * (x - q * 0.32), c[1] + side[1] * p + d[1] * (x - q * 0.32), H + 2.6 + q * 0.95]), f = pan(0, 4.8), g = pan(-0.7, 4.8); m.plate(f, "mokLamp"); m.plate([...g].reverse(), TUBE); if (near(m)) f.forEach((p, i) => m.plate([g[i], g[(i + 1) % 6], f[(i + 1) % 6], p], TUBE));
  if (!m.lod) { m.spot([c[0] + d[0], c[1] + d[1], H + 2.6], "white", { size: 11 }); const [x, y] = m.at([a, b]); m.posts.push([x, y, 2.6, H + m.base]); }
}

// ── 목동종합운동장 주경기장: 기둥 위에 콘크리트 판을 얹은 타원 관중석, 서쪽에 푸른 철골 지붕 ──
export function mokdongstadium(m) {
  put(m, -9799, 2685.6, 82, 60, 60); level(m, 0, 0); const n = [16, 8, 4][m.lod], N = n * 2, turn = 47.6, edge = (a) => 70 * (1 - (Math.abs(a) / 105) ** 2.2) ** (1 / 2.2), far = (a) => 84.6 - 6.8 * (a / 57) ** 2;
  const track = loop(90, 48, m.lod ? 24 : 48).slice(0, -1).map(([a, b]) => [a, b]), y = m.lod ? 0.4 : 0.14; m.cap(track, y, "track", { holes: [[[-55, -32], [52.6, -32], [53, 34.4], [-54.6, 34.8]]] }); if (!m.lod) m.deck(track, 0.06);
  // 아래층 관중석은 한 바퀴, 바깥벽은 남북의 둥근 끝에만
  for (const [from, to, skin] of [[-turn, turn, "seatPale"], [turn, 180 - turn, "seatRed"], [180 - turn, 180 + turn, "seatPale"], [180 + turn, 360 - turn, "seatNavy"]]) { const k = N; seats(m, loop(91, 49, k, from, to, 1.5), loop(105, 70, k, from, to, 9.4), skin); m.bend(loop(91, 49, k, from, to).map(([a, b]) => [a, b]).reverse(), 0, 1.5, CHALK); if (skin === "seatPale") { const o = loop(105.4, 70.4, k, from, to).map(([a, b]) => [a, b]); m.bend(o, -4, 0, "mokPlain"); m.bend(o, 0, 4.6, "mokArch", { v: 0 }); m.bend(o, 4.6, 10.4, "mokPanel", { v: 0 }); m.bend([...o].reverse(), 9.3, 10.4, "mokPlain"); } }
  for (const s of [1, -1]) {
    const west = s > 0, H = west ? 14.4 : 16.6, as = Array.from({ length: n + 1 }, (_, j) => s * (57 - (114 * j) / n)), o = as.map((a) => [a, s * far(a)]), i = as.map((a) => [a, s * (edge(a) + 0.3)]), up = (r, h) => r.map((p) => [...p, h]);
    m.bend(o, -4, 0, "mokPlain"); m.bend(o, 0, 4.6, "mokArch", { v: 0 }); m.bend(o, 4.6, 10.4, "mokPanel", { v: 0 }); m.bend(o, 10.4, 11.2, DARK); m.bend(o, 11.2, H, "mokPlain"); m.wall(o[n], i[n], 0, H, "mokPlain", { highB: 10.4 }); m.wall(i[0], o[0], 0, 10.4, "mokPlain", { highB: H }); m.bend([...i].reverse(), 9.3, 10.6, "mokPlain"); seats(m, up(i, 10.6), up(as.map((a) => [a, s * (far(a) - 0.6)]), H - 1), west ? "seatRose" : "seatNavy"); m.bend(as.map((a) => [a, s * (far(a) - 0.6)]).reverse(), H - 1, H, "mokPlain"); if (near(m)) m.cap([...o, ...as.map((a) => [a, s * (far(a) - 0.6)]).reverse()], H, "mokPlain");
    if (near(m)) for (let j = 0; j <= n; j++) { const [a, b] = o[j]; m.box(a, b + s * 0.15, 0.9, 0.9, -2, H - 0.2, "mokPlain", { roof: null }); }
    if (!west) continue; // 서쪽의 푸른 지붕: 바깥에 선 기둥과 지붕 위로 솟은 삼각 트러스
    const p0 = as.map((a) => [a, far(a) + 1.4, 17.4]), p1 = as.map((a) => [a, far(a) - 21, 20.6]), top = as.map((a) => [a, far(a) - 7, 22.4]); sheet(m, [p0, p1], "mokBlue"); sheet(m, [p1, p0].map((r) => r.map(([a, b, h]) => [a, b, h - 0.7])), "mokUnder", { dim: 0.12 }); m.bend(p0.map(([a, b]) => [a, b]), 16.7, 17.5, BLUE); m.bend(p1.map(([a, b]) => [a, b]).reverse(), 19.9, 20.7, BLUE); if (!near(m)) continue;
    for (let j = 0; j <= n; j++) { m.rod([o[j][0], o[j][1] + 0.5, 9.6], [p0[j][0], p0[j][1] - 0.2, 17], 0.3, BLUE, { sides: 5 }); m.rod(p0[j], top[j], 0.24, BLUE, { sides: 4 }); m.rod(top[j], p1[j], 0.24, BLUE, { sides: 4 }); m.rod([top[j][0], top[j][1], 18.6], top[j], 0.2, BLUE, { sides: 4 }); if (j < n) { m.rod(top[j], top[j + 1], 0.22, BLUE, { sides: 4 }); const k = mix(p0[j], p0[j + 1], 0.5); m.rod([k[0], k[1] - 8, 18.7], top[j], 0.15, BLUE, { sides: 4 }); m.rod([k[0], k[1] - 8, 18.7], top[j + 1], 0.15, BLUE, { sides: 4 }); } }
  }
  for (const [a, b, f] of [[93, 53, 210], [92, -56, 149], [-103, 56, 330], [-104, -53, 27]]) lamp(m, a, b, 43, f);
  if (near(m)) { m.box(-103.5, 0, 1.6, 28, 11.6, 21, DARK); m.wall([-102.55, -13], [-102.55, 13], 12.4, 20.4, "led"); for (const b of [-10, 0, 10]) m.box(-103.8, b, 0.9, 0.9, 8, 11.6, TUBE); }
  if (!m.lod) { const w = 0.14, bar = (a0, b0, a1, b1) => m.cap(rect(a0, b0, a1, b1), 0.07, CHALK), [l, r] = [-52.5, 50.5]; bar(l, -30, r, -30 + w); bar(l, 32 - w, r, 32); bar(l, -30, l + w, 32); bar(r - w, -30, r, 32); bar(-1, -30, -1 + w, 32); for (const [e, d] of [[l, 1], [r, -1]]) { const x = e + d * 16.5; bar(Math.min(e, x), -19.2, Math.max(e, x), -19.2 + w); bar(Math.min(e, x), 21.2 - w, Math.max(e, x), 21.2); bar(x - w / 2, -19.2, x + w / 2, 21.2); for (const b of [-2.66, 4.66]) m.rod([e, b, 0], [e, b, 2.44], 0.06, CHALK, { sides: 5 }); m.rod([e, -2.66, 2.44], [e, 4.66, 2.44], 0.06, CHALK, { sides: 5 }); } }
  m.sign("목동종합운동장", 0, 85, 7.2, 90, 2.6, { ink: "#2F5E9E", glow: 2.6, most: 18 }); m.sign("주경기장", 106, 0, 6.2, 0, 2.2, { ink: "#2F5E9E", glow: 2.6, most: 10 });
  const ring = loop(105, 70, 24).map(([a, b]) => [a, b]), core = loop(91, 49, 24).map(([a, b]) => [a, b]); for (let i = 0; i < 24; i++) if (i % 12) m.solid([ring[i], ring[i + 1], core[i + 1], core[i]], 9); for (const s of [1, -1]) for (let j = 0; j < 6; j++) { const a = -57 + j * 19, q = [[a, s * edge(a)], [a + 19, s * edge(a + 19)], [a + 19, s * far(a + 19)], [a, s * far(a)]]; m.solid(s > 0 ? q : q.reverse(), 14); }
}

// ── 목동야구장: 홈과 두 옆줄만 감싼 관중석, 홈 뒤의 푸른 활꼴 지붕, 외야에는 전광판과 담장뿐 ──
export function mokdongball(m) {
  put(m, -9997, 2673, 88, 60, 60); level(m, 40, 0); const o = [40, 0], step = 8, t0 = 60, near0 = [70.3, 63.3, 57.5, 51.8, 48.1, 45.7, 44.3, 43.8, 44.2, 45.5, 47.7, 50.7, 55.1, 61.3, 65.8, 66.7, 64.6, 60.7, 55.8, 52.6, 50.7, 49.9, 50.8, 52.7, 56, 60.7, 65.8, 71.8, 78.6, 87.2], far0 = [89, 84.6, 80.5, 77.4, 74.3, 72.6, 72.4, 73.6, 77.2, 80.3, 84, 89.2, 94.7, 98.8, 101, 101.8, 101.9, 99.9, 97.6, 93.1, 89.8, 86.4, 83.2, 82.4, 83.9, 87.2, 90.5, 94.1, 98.4, 103.9];
  const at = (t, r) => [o[0] + Math.cos((t * Math.PI) / 180) * r, Math.sin((t * Math.PI) / 180) * r], T = near0.map((_, i) => t0 + i * step), tall = (t) => 10.6 + 5 * Math.max(0, Math.cos(((t - 180) * Math.PI) / 180)) ** 1.5, O = T.map((t, i) => at(t, far0[i])), I = T.map((t, i) => at(t, near0[i])), M = T.map((_, i) => mix(I[i], O[i], 0.4)), Q = T.map((_, i) => mix(I[i], O[i], 0.97)), e = T.length - 1, hs = T.map(tall);
  m.bend(O, -4, 0, "mokPlain"); m.bend(O, 0, 4.6, "mokArch", { v: 0 }); m.bend(O, 4.6, 10.2, "mokPanel", { v: 0 }); m.bend(O, 10.2, (i) => hs[i], "mokPlain"); m.bend([...Q].reverse(), (i) => hs[e - i] - 0.9, (i) => hs[e - i], "mokPlain"); m.bend([...I].reverse(), 0, 1.6, LEAF); m.wall(O[e], I[e], 0, hs[e], "mokPlain", { highB: 1.6 }); m.wall(I[0], O[0], 0, 1.6, "mokPlain", { highB: hs[0] });
  for (const [a, b, skin] of [[0, 9, "seatRose"], [9, 20, "seatBlue"], [20, 29, "seatRed"]]) { const cut = (r, h) => r.slice(a, b + 1).map((p, i) => [...p, h(a + i)]); seats(m, cut(I, () => 1.6), cut(M, (i) => 1.6 + (hs[i] - 2.5) * 0.36), skin); seats(m, cut(M, (i) => 2.6 + (hs[i] - 2.5) * 0.36), cut(Q, (i) => hs[i] - 0.9), skin); } m.bend([...M].reverse(), (i) => 1.6 + (hs[e - i] - 2.5) * 0.36, (i) => 2.6 + (hs[e - i] - 2.5) * 0.36, "mokPlain");
  if (near(m)) { for (let i = 0; i < e; i++) { const k = [[...O[i], hs[i]], [...O[i + 1], hs[i + 1]], [...Q[i + 1], hs[i + 1]], [...Q[i], hs[i]]]; m.plate(k, "mokPlain"); } }
  // 홈 뒤의 지붕
  const rin = [61, 62.2, 65, 70.5, 75.5, 78.6, 79.7, 78.9, 76.3, 72.4, 68.9, 67], rt = [136, 140, 148, 156, 164, 172, 180, 188, 196, 204, 212, 216], rout = rt.map((t) => { const i = Math.min(e - 1, Math.floor((t - t0) / step)), k = (t - t0) / step - i; return far0[i] + (far0[i + 1] - far0[i]) * k + 1.2; }), a0 = rt.map((t, i) => [...at(t, rout[i]), tall(t) + 3.4]), a1 = rt.map((t, i) => [...at(t, rin[i]), tall(t) + 6.2]), peak = rt.map((t, i) => [...at(t, rout[i] - 7), tall(t) + 7.6]); sheet(m, [a0, a1], "mokBlue"); sheet(m, [a1, a0].map((r) => r.map(([a, b, h]) => [a, b, h - 0.7])), "mokUnder", { dim: 0.12 }); m.bend(a0.map(([a, b]) => [a, b]), (i) => a0[i][2] - 0.7, (i) => a0[i][2] + 0.1, BLUE); m.bend(a1.map(([a, b]) => [a, b]).reverse(), (i) => a1[11 - i][2] - 0.7, (i) => a1[11 - i][2] + 0.1, BLUE);
  if (near(m)) for (let i = 0; i < 11; i++) for (const k of i === 10 ? [0, 0.5, 1] : [0, 0.5]) { const [p, q, r] = [a0, a1, peak].map((l) => mix3(l[i], l[i + 1], k)); m.rod(p, r, 0.22, BLUE, { sides: 4 }); m.rod(r, q, 0.22, BLUE, { sides: 4 }); m.rod([p[0], p[1], p[2] - 8], p, 0.26, BLUE, { sides: 4 }); if (k < 1) m.rod(r, mix3(peak[i], peak[i + 1], k + 0.5), 0.2, BLUE, { sides: 4 }); }
  // 외야 담장, 전광판, 백스크린, 파울 기둥
  const F = [[80, 61], [96, 46], [108, 28], [116, -2], [113, -25], [101, -49], [89, -65], [81, -82]]; m.bend([...F].reverse(), 0, 2.8, LEAF); m.bend(F, 0, 2.8, LEAF); m.box(125, -15, 28, 2.4, 5, 16.6, DARK, { turn: 82.5 }); m.wall([125.36, -1], [121.7, -28.2], 6, 15.8, "led"); if (near(m)) { for (const k of [-10, 0, 10]) m.box(125 + k * 0.13, -15 + k, 1, 1, -2, 5, TUBE); m.box(118.6, -13, 0.6, 22, 0, 8.4, LEAF, { turn: -8 }); }
  for (const [a, b, f] of [[21, 82, 300], [128, 39, 200], [118, -62, 150], [3, -82, 60]]) lamp(m, a, b, 40, f); if (!near(m)) return;
  const dir = (d, r) => [Math.cos((d * Math.PI) / 180) * r, Math.sin((d * Math.PI) / 180) * r]; for (const d of [36, -54]) { const p = dir(d, 97); m.rod([...p, 0], [...p, 14], 0.14, POST, { sides: 6 }); if (!m.lod) { const w = [-Math.sin((d * Math.PI) / 180) * 0.07, Math.cos((d * Math.PI) / 180) * 0.07], q = dir(d, 1); m.cap([[q[0] - w[0], q[1] - w[1]], [p[0] - w[0], p[1] - w[1]], [p[0] + w[0], p[1] + w[1]], [q[0] + w[0], q[1] + w[1]]], 0.07, CHALK); m.box(...dir(d, 27.4), 0.5, 0.5, 0, 0.12, CHALK, { turn: 36 }); m.box(...dir(d + (d > 0 ? 56 : -56), 17), 16, 2.6, 0, 2.5, LEAF, { turn: d + (d > 0 ? 4 : -4) }); } } if (!m.lod) { m.box(...dir(-9, 38.8), 0.5, 0.5, 0, 0.12, CHALK, { turn: 36 }); m.box(...dir(-9, 18.4), 0.2, 0.7, 0, 0.2, CHALK, { turn: -9 }); m.box(0, 0, 0.45, 0.45, 0, 0.06, CHALK, { turn: 36 }); }
  m.sign("목동야구장", ...at(180, 103.5), 11, 180, 4.4, { ink: "#24507E", glow: 3, most: 18 }); m.sign("MOKDONG BASEBALL STADIUM", ...at(180, 102.1), 7.4, 180, 1.4, { ink: "#24507E", glow: 2.6, most: 22 });
  for (let i = 0; i < e; i++) m.solid([O[i], O[i + 1], I[i + 1], I[i]], 9);
}
const mix3 = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);

// ── 목동아이스링크: 모서리를 자른 네모 위에 크게 접은 흰 지붕. 서쪽 비탈에 SEOUL이 적혀 있다 ──
export function mokdongrink(m) {
  put(m, -10134.8, 2710.5, 79.67, 90, 60); level(m, -52, 0); const E = [[-49.1, -21.3], [-36.8, -33.4], [36.6, -33.7], [48.8, -21.5], [49.1, 21.2], [36.8, 33.4], [-36.8, 33.4], [-49, 21.4]], W = "rinkWall", eave = 14.4, X = inset(E, -1.4), top = 21.4, N = [16.5, -1.3, top], S = [-14.5, -1.3, top], up = (i) => [...X[i], eave];
  under(m, E, W); m.ring(E, 0, 4.4, "rinkBase", { v: 0 }); m.ring(E, 4.4, 9, W); m.ring(E, 9, 12.4, W, (i) => ({ skin: i === 5 || i === 7 ? "rinkBand" : W, v: 0 })); m.ring(E, 12.4, eave, W); m.solid(E, eave); m.ring(X, eave - 1.1, eave, WHITE); m.cap(X, eave - 1.1, "rinkUnder", { down: true, dim: 0.3 });
  const R = "rinkRoof"; m.plate([up(1), up(2), N, S], R); m.plate([up(5), up(6), S, N], R); for (const [a, b, c] of [[2, 3, N], [3, 4, N], [4, 5, N], [6, 7, S], [7, 0, S], [0, 1, S]]) m.plate([up(a), up(b), c], R); if (!near(m)) return;
  // 서쪽 비탈의 글자: u는 남쪽으로, v는 지붕 위쪽으로
  const y = (b) => eave + ((X[5][1] - b) * (top - eave)) / (X[5][1] - N[1]) + 0.07, ink = (pts, skin) => m.plate(pts.map(([u, v]) => [8 - u, 27.6 - v, y(27.6 - v)]), skin), bar = (x, u0, v0, u1, v1) => ink([[x + u0, v0], [x + u1, v0], [x + u1, v1], [x + u0, v1]], PRINT), k = 1, w = 5, h = 9.6;
  bar(0, 0, 0, w, k); bar(0, 0, h - k, w, h); bar(0, 0, (h - k) / 2, w, (h + k) / 2); bar(0, w - k, k, w, (h - k) / 2); bar(0, 0, (h + k) / 2, k, h - k); bar(6.6, 0, 0, k, h); for (const v of [0, (h - k) / 2, h - k]) bar(6.6, k, v, w - 0.4, v + k); bar(13, 0, 0, k, h); bar(13, w - k + 0.4, 0, w + 0.4, h); bar(13, k, 0, w - k + 0.4, k); bar(13, k, h - k, w - k + 0.4, h); bar(20, 0, 0, k, h); bar(20, w - k, 0, w, h); bar(20, k, 0, w - k, k); bar(26.6, 0, 0, k, h); bar(26.6, k, 0, w - 0.4, k);
  ink(circle(-8.6, 6.6, 2.1, 16), paint("#B5655E", MADE.stone)); ink([[-15.4, 2.4], [-11, 0.6], [-4, 1.6], [-4.4, 3], [-10.6, 2.6], [-14.8, 4.6]], paint("#5C7FA8", MADE.stone)); ink([[-12.6, 7.4], [-10.8, 8], [-11.6, 12.2], [-14.6, 11]], paint("#5E8E78", MADE.stone));
  // 남쪽 현관: 계단 위의 유리 차양
  const C = rect(-61, -8.6, -49.6, 9.2); m.prism(C, 5.4, 5.9, STEEL, "greenhouse", { under: WHITE }); for (const b of [-7.6, 0.3, 8.2]) m.column(-60.2, b, 0.24, 0, 5.4, STEEL, { n: 10 }); m.wall([-49.2, 6], [-49.2, -6], 0, 4.1, "door", { v: 0 }); m.sign("목동아이스링크", -49.3, 0, 6.6, 180, 3.2, { ink: "#2E5F96", glow: 3, most: 18 }); m.sign("MOKDONG ICE RINK", 0, 33.6, 5.6, 90, 2, { ink: "#2E5F96", glow: 2.8, most: 20 }); m.pool(-56, 0, 10, 1); for (let i = 0; i < 9; i++) m.box(-32 + i * 8, 33.7, 0.5, 0.8, 0, eave - 1.1, WHITE); for (let i = 0; i < 9; i++) m.box(-32 + i * 8, -33.8, 0.5, 0.8, 0, eave - 1.1, WHITE);
}
