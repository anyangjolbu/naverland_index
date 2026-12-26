// 남산과 용산, 한강 가의 큰 건물: 안중근의사기념관, 남산도서관, 용산구청, 반얀트리 서울, 제일기획, 국립한글박물관, 백범김구기념관, 효창운동장, 노들섬, 신라면세점, 남산골한옥마을, 노량진수산시장, 남산케이블카
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { rect } from "./tour-mason.js?v=20261227bangbae3";
import { awning, inset, mass, mix, plant, sheet } from "./tour-site-kit.js?v=20261227bangbae3";
import { court, fence, hall, house, put, wing } from "./tour-site-hanok.js?v=20261227bangbae3";
import { stairs } from "./tour-site-stone.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const near = (m) => m.lod < 2, CONC = paint("#A3A19A", MADE.concrete), BRONZE = paint("#3E4A40", MADE.metal), ALU = paint("#B7BDBA", MADE.metal), DARKGLASS = paint("#26302E", MADE.metal), WHITEC = paint("#D3D0C6", MADE.concrete), VINE = "nyVine", PALE = paint("#CFCBC1", MADE.stone);
const level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다

// ── 안중근의사기념관: 단지동맹의 열두 사람을 뜻하는 반투명 유리 상자 열둘이 넷씩 세 줄로 선다 ──
export function ahnjunggeun(m) {
  put(m, -1204.2, 5229.9, 155.16, 40, 30); level(m, 4, -20); const U = "nyAhn", H = 12, all = rect(-20.1, -15.1, 20.1, 15.1), w = 8.6, d = 8.9, sa = (40.2 - w) / 3, sb = (30.2 - d) / 2;
  m.solid(all, H); m.ring(inset(all, 0.15), -7, 0, "nyAhnBase", { blank: true });
  if (!near(m)) { mass(m, all, 0, H, U, { roof: "nyAhnRoof" }); return; }
  const core = inset(all, 1.5); m.ring(core, 0, H - 1.6, "nyAhnGap"); m.cap(core, H - 1.6, "nyAhnRoof"); m.cap(inset(all, 0.15), 0, CONC);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const a = -20.1 + i * sa, b = -15.1 + j * sb, r = rect(a, b, a + w, b + d); m.ring(r, 0, H, U); m.ring(inset(r, -0.07), H, H + 0.22, ALU); m.ring([...inset(r, 0.42)].reverse(), H - 0.95, H + 0.22, ALU);
    m.cap(inset(r, -0.07), H + 0.22, ALU, { holes: [inset(r, 0.42)] }); m.cap(inset(r, 0.42), H - 0.95, "nyAhnRoof"); if (j === 2 && i > 0) m.box(a + w / 2, b + d / 2, w - 2.6, d - 2.6, H - 0.95, H - 0.55, "asanSolar", { roof: "asanSolar" });
  }
  if (m.lod) return;
  // 이름을 새긴 서쪽 상자의 어두운 판과, 그 옆 상자의 좁은 세로 창 셋
  const x = -20.1 + 3 * sa, y = -20.1 + 2 * sa; m.wall([x + 5.9, -15.16], [x + 7.9, -15.16], H - 5.2, H - 0.5, "nyAhnName", { blank: true }); [..."安重根"].forEach((c, i) => m.sign(c, x + 6.9, -15.2, H - 1.9 - i * 1.5, -90, 1.9, { ink: "#1C2A26", glow: 0.2, most: 2 }));
  for (const s of [1.1, 2.9, 6]) for (const [lo, hi] of [[0.2, 1.9], [2.05, 3.8]]) m.wall([y + s, -15.17], [y + s + 0.7, -15.17], lo, hi, DARKGLASS);
  // 앞마당의 낮은 콘크리트 담과 서쪽으로 내려가는 길의 난간
  m.box(9, -24, 15, 0.5, -1.5, 2.1, CONC); m.solid(rect(1.5, -24.25, 16.5, -23.75), 2.1); m.sign("안중근의사기념관", 9, -24.25, 0.75, -90, 0.9, { ink: "#3B3A36", glow: 0.4, most: 11 });
  m.box(22.4, -4, 0.3, 40, -5, 0.5, CONC); for (let i = 0; i < 9; i++) m.box(22.4, -23 + i * 4.7, 0.07, 0.07, 0.5, 1.4, ALU); m.box(22.4, -4, 0.08, 40, 1.35, 1.43, ALU);
  // 동상: 높은 받침 위에 태극기를 든 청동상, 뒤를 두른 돌담
  const s = [-32.3, -57], g = m.foot(...s); m.box(...s, 9, 7, g - 1, g + 0.5, PALE); m.box(...s, 2.6, 2.6, g + 0.5, g + 4.6, PALE); m.solid(rect(s[0] - 1.3, s[1] - 1.3, s[0] + 1.3, s[1] + 1.3), g + 9);
  m.lathe(...s, [[0.85, g + 4.6], [0.8, g + 5.6], [0.62, g + 7.4], [0.78, g + 8.3], [0.3, g + 8.75], [0.2, g + 8.85], [0.34, g + 9.15], [0.32, g + 9.5], [0, g + 9.75]], BRONZE, { n: 10, smooth: true }); m.rod([s[0] + 0.7, s[1] - 0.2, g + 7.9], [s[0] + 1.2, s[1] - 1, g + 6.9], 0.2, BRONZE); m.rod([s[0] - 0.7, s[1] - 0.1, g + 8], [s[0] - 1.1, s[1] - 0.8, g + 7.1], 0.2, BRONZE); m.rod([s[0] + 1.25, s[1] - 1, g + 4.6], [s[0] + 1.25, s[1] - 1, g + 11], 0.06, BRONZE);
  for (let i = -4; i <= 4; i++) { const t = (i * 13 * Math.PI) / 180, a = s[0] + Math.sin(t) * 9, b = s[1] - 3 + Math.cos(t) * 9; m.box(a, b, 2, 0.6, g - 1, g + 2.6, PALE, { turn: (-t * 180) / Math.PI }); }
  m.pool(9, -20, 9, 0.5); m.pool(-9, -20, 9, 0.5);
}

// ── 남산도서관: 붉은 벽돌 몸을 층마다 깊은 발코니와 두꺼운 흰 지붕이 두른 1960년대 도서관 ──
export function namsanlib(m) {
  put(m, -1118.6, 5179.6, 60.65, 43, 43); level(m, -5, -24); const R = rect(-21.5, -21.5, 21.5, 21.5), W = rect(-16.8, -16.8, 16.8, 16.8), B = [[-19.8, -19.8], [9, -19.8], [9, -16.8], [19.8, -16.8], [19.8, 19.8], [-19.8, 19.8]], T = 16.5;
  m.solid(W, 18); m.ring(W, -8, 0, "nyLibBrick"); m.ring(W, 0, 4.6, "nyLibBrickWin", { m: 1 }); m.ring(W, 4.6, T, "nyLibWin", { m: 3 });
  m.prism(R, T, T + 1.9, "nyLibBand", "roofGreen", { under: "nyLibSoffit" }); m.ring([...inset(R, 0.5)].reverse(), T + 1.9, T + 2.3, WHITEC); m.ring(R, T + 1.9, T + 2.3, WHITEC); m.cap(R, T + 2.3, WHITEC, { holes: [inset(R, 0.5)] });
  for (const h of [4.4, 8.4, 12.4]) {
    m.cap(B, h, "nyLibSoffit", { down: true, dim: 0.2 }); m.ring(B, h, h + 1.4, "nyLibBand"); m.cap(B, h + 0.4, CONC);
    if (near(m)) { const I = inset(B, 0.22); m.ring([...I].reverse(), h + 0.4, h + 1.4, WHITEC); m.cap(B, h + 1.4, WHITEC, { holes: [I] }); }
  }
  // 남동쪽 끝의 벽돌 몸과 유리 승강기 탑
  m.box(15.6, -17.4, 8.4, 5.2, -6, T, "nyLibCore"); m.box(10.4, -18.2, 2.6, 2.8, -4, T, "nyLift"); m.solid(rect(9, -20, 19.8, -14.8), T);
  m.box(4, 3, 6, 6, T + 1.9, T + 5, WHITEC); m.box(-6, -4, 6.5, 3, T + 1.9, T + 4.4, WHITEC);
  // 앞의 낮은 별관과 뜰
  const low = [[-7.2, -38.5], [8.6, -38.8], [8.6, -40.6], [19.8, -40.5], [19.9, -34.6], [24.7, -34.5], [24.7, -10.8], [36.4, -10.9], [36.4, 3.8], [21.6, 3.8], [21.6, -21.4], [-7.2, -21.4]];
  m.solid(low, 4.4); m.ring(low, -7, 0, "nyLibBrick"); mass(m, low, 0, 4.4, "nyLibBrickWin", { roof: "roofGreen", lip: 0.6 });
  if (m.lod) return;
  const cols = [-18.6, -13.3, -8, -2.7, 2.6, 8]; for (const [lo, hi] of [[-6, 4.4], [5.7, 8.4], [9.7, 12.4], [13.7, T]]) for (const s of cols) { m.box(s, -18.9, 0.5, 0.5, lo, hi, WHITEC); m.box(-18.9, s + 5.3, 0.5, 0.5, lo, hi, WHITEC); m.box(s + 5.3, 18.9, 0.5, 0.5, lo, hi, WHITEC); m.box(18.9, s + 5.3, 0.5, 0.5, lo, hi, WHITEC); }
  for (const h of [6.05, 10.05, 14.05]) { m.box(-5.35, -19.7, 28.7, 0.07, h, h + 0.07, ALU); m.box(0, 19.7, 39.4, 0.07, h, h + 0.07, ALU); m.box(-19.7, 0, 0.07, 39.4, h, h + 0.07, ALU); m.box(19.7, 1.4, 0.07, 36.5, h, h + 0.07, ALU); }
  [..."남산도서관"].forEach((c, i) => { const s = -14 + i * 6; m.sign(c, s, -21.5, T - 0.55, -90, 3.1, { ink: "#1E4A3C", glow: 0.5, most: 4, out: 0.16 }); m.sign(c, -21.5, 14 - i * 6, T - 0.55, 180, 3.1, { ink: "#1E4A3C", glow: 0.5, most: 4, out: 0.16 }); });
  // 드나드는 문간: 낮은 콘크리트 지붕과 어두운 유리
  const g = m.foot(-1, -43); awning(m, [-7, -38.6], [5.5, -38.7], 6.5, g + 3.3, { thick: 0.9, skin: WHITEC, under: "nyLibSoffit" }); for (const a of [-6.3, 4.8]) m.box(a, -44.3, 0.7, 0.7, g - 1, g + 3.3, WHITEC); m.wall([-6, -38.85], [4.6, -38.95], g, g + 3.2, "nyLibDoor"); m.pool(-1, -43, 8, 0.6);
  m.sign("남산도서관에 오신 것을 환영합니다", -0.8, -45.2, g + 3.75, -90, 0.55, { ink: "#2B3A36", glow: 0.6, most: 10 }); m.wash([-16, -19.85], [8, -19.85], 5, 9.5, "warm", { power: 0.35 });
}

// ── 용산구청: 위로 갈수록 벌어지는 배 모양의 유리 몸, 앞으로 깊게 내민 검은 처마 밑에 검은 세로 살이 줄지어 선다 ──
export function yongsangu(m) {
  put(m, -312.7, 2907.1, -64.4, 104, 40); level(m, 5, -44); const T = Math.max(5, m.foot(-44, -25) + 0.5), E = 41.4, H = 43.2, S = 39.8, gx = [-38, 35], far = m.lod > 1;
  const F0 = [-47, -20], F1 = [57, -21], K1 = [43.5, 19], K0 = [-45.5, 14], b0 = [-41, 12], b1 = [39, 16], roof = [F0, F1, K1, K0], g0 = [gx[0], -9], g1 = [gx[1], -9], face = ([[l, r, h], [p, q, k]], skin) => m.plate([[...l, h], [...r, h], [...q, k], [...p, k]], skin);
  m.solid([g0, g1, b1, b0], H); m.ring([g0, g1, b1, b0], -12, T, "nyYsBase");
  face([[b0, g0, T], [K0, F0, E]], "nyYsEnd"); face([[g1, b1, T], [F1, K1, E]], "nyYsEnd"); face([[b1, b0, T], [K1, K0, E]], "nyYsBack"); face([[g0, g1, T], [[-41.5, -9], [42.5, -9], S]], far ? "nyYsFar" : "nyYsGlass");
  m.plate([[...g0, T], [-41.5, -9, S], [...F0, E]], "nyYsEnd"); m.plate([[...g1, T], [...F1, E], [42.5, -9, S]], "nyYsEnd"); m.plate([[-41.5, -9, S], [42.5, -9, S], [...F1, E], [...F0, E]], "nyYsSoffit");
  m.ring(roof, E, H, "nyYsRim"); const court = rect(-9, -10, 36, 9); m.cap(roof, H, "nyYsRoof", { holes: far ? [] : [court] });
  // 앞마당을 겸하는 아랫단과 남쪽의 돌집(구의회)
  const pod = [[-34, -41], [8, -41], [8, -9], [-38, -9], [-41, -20]]; m.solid(pod, T); m.deck(pod, T); m.ring(pod, -9, T, "nyYsPod"); m.cap(pod, T, "nyYsPave"); const st = [[8, -42], [53, -38.5], [51, -21], [36, -12], [8, -12]]; m.solid(st, 12); m.ring(st, -8, 12, "nyYsStone"); m.cap(st, 12, "lawn");
  if (far) return;
  m.ring([...court].reverse(), 34, H, "nyYsBack"); m.cap(court, 34, "roof"); plant(m, 34, [[4, 4, 14, 4, 5, ALU], [22, 3, 12, 6, 6, ALU], [27, -5, 9, 3, 4, WHITEC], [2, -5, 10, 5, 1.2, "lawn"]]);
  m.plate([[-45, -18.2, H + 0.12], [54, -19, H + 0.12], [46, -12, H + 0.12], [-44.6, -12, H + 0.12]], "nyYsDark"); // 앞 가장자리의 짙은 띠
  // 북쪽 끝에 비스듬히 뜬 살 지붕
  const fly = (d) => [[[-46, -12, H + 0.9 + d], [-20, -12, H + 0.9 + d]], [[-44, 13, H + 5.6 + d], [-24, 13, H + 5.6 + d]]]; sheet(m, fly(0.3), "nyYsDark"); sheet(m, fly(0).map((r) => [...r].reverse()), "nyYsSoffit"); m.wall([-24, 13.02], [-44, 13.02], H + 5.4, H + 6, "nyYsRim", { blank: true });
  if (m.lod) return;
  for (let i = 0; i < 7; i++) { m.rod([-43.6 + i * 3.1, 12, H], [-43.6 + i * 3.1, 12, H + 5.5], 0.09, ALU, { sides: 5 }); if (i % 2) m.rod([-44 + i * 3.4, 1, H], [-44 + i * 3.4, 1, H + 3.3], 0.09, ALU, { sides: 5 }); }
  m.rod([-14, 4, H], [-14, 4, H + 11], 0.14, ALU); for (const h of [5, 7.5, 10]) m.rod([-15, 4, H + h], [-13, 4, H + h], 0.05, ALU, { sides: 4 }); m.box(-14, 4, 5, 4, H, H + 2.2, ALU);
  // 층마다 어긋나게 선 검은 세로 살
  for (let k = 0; k < 8; k++) { const lo = T + 1 + k * 3.95, t = (lo - T) / (S - T), l = -38 - 3.5 * t + 1.2, r = 35 + 7.5 * t - 1.2; if (lo + 2.8 > S) break; for (let a = l; a < r; a += 1.45) if ((Math.sin(a * 1.7 + k * 2.3) + Math.sin(a * 0.43 + k * 4.1)) * 0.5 > -0.42) m.wall([a, -9.32], [a + 0.24, -9.32], lo + 0.2, lo + 2.9, "nyYsFin"); }
  m.sign("용산구청", 28, -9.3, S - 9.5, -90, 4.2, { ink: "#F4F2E6", glow: 1.6, most: 17, out: 0.5 }); m.wall([15.8, -9.75], [19.2, -9.75], S - 10.8, S - 8.2, "nyYsMark");
  // 길가의 유리벽: 보건소 문과 늘어진 덩굴
  m.wall([-8, -41.12], [6, -41.12], -3, 3.4, "nyYsDoor"); awning(m, [-8.6, -41], [6.6, -41], 3.2, 3.5, { thick: 0.35, skin: ALU, light: 0.5 }); m.sign("용산구보건소", -1, -41.1, 4.7, -90, 1.5, { ink: "#1F7A55", glow: 1.2, most: 9 });
  for (let i = 0; i < 15; i++) { const a = -32.5 + i * 2.8; m.box(a, -41.1, 2.6, 0.7, T - 0.5 - 0.9 * Math.abs(Math.sin(i * 2.1)), T + 0.7 + 0.3 * Math.sin(i * 3.3), VINE, { roof: VINE }); }
  m.wall([8.3, -42.08], [46, -39.1], -3, 7, "nyYsPod"); m.wall([9, -42.06], [24, -40.86], 7.4, 9.6, "nyYsDark", { blank: true }); m.sign("용산구의회", 45.5, -39.2, 9.9, -85.5, 2.1, { ink: "#4B5A55", glow: 0.8, most: 9 });
  for (const [a, b] of [[-28, -33], [-18, -36], [-5, -34], [3, -30]]) m.tree(a, b, 7, 3, T);
  m.wash([-41, -9], [42, -9], S - 0.5, S - 9, "white", { power: 0.18, out: 0.5 });
}

// ── 반얀트리 서울: 옛 타워호텔. 허리가 들어가고 위아래가 벌어진 푸른 유리 탑, 네 모서리에 흰 돌 날개가 섰다 ──
export function banyan(m) {
  put(m, 573.5, 4854.9, -17.84, 70, 28); level(m, 5, 19); const pod = [[32.8, -13.1], [33.3, 11.1], [25.4, 11.2], [25.3, 14.4], [-2.3, 14.4], [-2.3, 11.1], [-36.2, 11.2], [-36.3, -3.7], [-31.1, -3.7], [-31.5, -13.1]], C = [-3.5, 2.2], X = 13, Y = 9.2, H = 62, P = 8.4;
  const flare = (h) => (h > 24 ? 2.1 * ((h - 24) / 38) ** 2 : 0.9 * ((24 - h) / 24) ** 2), hs = m.lod ? [0, 24, 44, H] : [0, 12, 24, 34, 43, 50, 56, H], at = (i, h, more = 0) => { const f = flare(h) + more, sa = [-1, 1, 1, -1][i], sb = [-1, -1, 1, 1][i]; return [C[0] + sa * (X + f), C[1] + sb * (Y + f)]; }, U = "nyBtGlass";
  m.solid(pod, P); m.solid(rect(C[0] - X, C[1] - Y, C[0] + X, C[1] + Y), H + 8);
  m.ring(pod, -9, 0, "nyBtStone"); mass(m, pod, 0, P, "nyBtStoneWin", { roof: "ntsRoof", lip: 0.9 });
  for (let i = 0; i < 4; i++) { const wide = i % 2 ? Y * 2 : X * 2; sheet(m, hs.map((h) => [[...at(i, h), h], [...at((i + 1) % 4, h), h]]), U, { windows: true, units: [0, wide] }); }
  const top = [0, 1, 2, 3].map((i) => at(i, H)); m.cap(top, H, "ntsRoof"); for (const [k, w] of [[0, 1], [1, 1]]) m.ring([0, 1, 2, 3].map((i) => at(i, H, k * -0.3)).slice()[k ? "reverse" : "slice"](), H, H + w, "nyBtTrim", { blank: true });
  // 물러앉은 유리 관과 그 귀의 흰 날개
  const box = rect(C[0] - 8.6, C[1] - 6, C[0] + 8.6, C[1] + 6); m.ring(box, H, H + 7.6, "nyBtCrown"); m.cap(box, H + 7.6, "ntsRoof"); if (near(m)) for (const [a, b, w, d] of [[-9.2, -4.6, 1.5, 0.5], [-9.2, 4.6, 1.5, 0.5], [9.2, -4.6, 1.5, 0.5], [9.2, 4.6, 1.5, 0.5], [-7, -6.6, 0.5, 1.5], [7, -6.6, 0.5, 1.5], [-7, 6.6, 0.5, 1.5], [7, 6.6, 0.5, 1.5]]) m.box(C[0] + a, C[1] + b, w, d, H - 0.2, H + 8.4, "nyBtFin");
  // 모서리마다 탑의 곡선을 따라 선 흰 돌 날개 한 쌍
  for (let i = 0; i < 4; i++) for (const s of [0, 1]) {
    const j = s ? (i + 1) % 4 : (i + 3) % 4, side = (h, t, o) => { const p = at(i, h), q = at(j, h), l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = s ? [d[1], -d[0]] : [-d[1], d[0]]; return [p[0] + d[0] * t + n[0] * o, p[1] + d[1] * t + n[1] * o, h]; };
    const strip = (a, b) => sheet(m, [...hs, H + 1.6].map((h) => (s ? [side(h, ...a), side(h, ...b)] : [side(h, ...b), side(h, ...a)])), "nyBtFin"); strip([-0.55, 0.55], [1.7, 0.55]); if (near(m)) { strip([1.7, 0.55], [1.7, -0.1]); m.plate(s ? [side(H + 1.6, -0.55, 0.55), side(H + 1.6, 1.7, 0.55), side(H + 1.6, 1.7, -0.3), side(H + 1.6, -0.55, -0.3)] : [side(H + 1.6, 1.7, 0.55), side(H + 1.6, -0.55, 0.55), side(H + 1.6, -0.55, -0.3), side(H + 1.6, 1.7, -0.3)], "nyBtFin"); }
  }
  if (m.lod) return;
  m.sign("BANYAN TREE", C[0] + 1, C[1] + Y + flare(H - 4) + 0.1, H - 4.6, 90, 3.2, { ink: "#F6F4EC", glow: 2.2, most: 19 }); m.sign("BANYAN TREE", C[0] + X + flare(H - 4) + 0.1, C[1], H - 4.6, 0, 3, { ink: "#F6F4EC", glow: 2.2, most: 14 });
  // 북쪽 현관: 얇은 흰 차양과 기둥, 유리 문
  const g = m.foot(20, 20); m.prism([[13, 11.6], [31, 11.6], [32, 24], [15, 24.5]], g + 4.6, g + 5.3, "nyBtTrim", "nyBtTrim", { under: "nyBtTrim" }); for (const [a, b] of [[16, 23], [23, 23], [30.6, 22.8]]) { m.column(a, b, 0.4, g - 1, g + 4.6, "nyBtTrim"); } m.wall([24.5, 14.5], [5, 14.5], g, g + 4.4, "nyBtDoor"); m.pool(22, 19, 11, 0.8);
  m.box(-20, 1, 13, 9, P, P + 3.4, "nyBtStone", { roof: "roof" }); m.box(-28, 5, 5, 4, P, P + 2, ALU); m.box(21, 0, 18, 15, P - 0.35, P + 0.02, "deckRoof", { roof: "deckRoof" });
  m.box(1, 13.2, 10, 1.6, P, P + 1.1, VINE); for (const [a, b] of [[27, 5], [27, -5], [16, -8]]) m.tree(a, b, 3.2, 4, P);
  for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) m.wash(at(i, 40), at(j, 40), P + 0.5, P + 16, "warm", { power: 0.17, out: 0.8 });
  m.rim(top, H + 1.05, "warm", { power: 0.35 });
}

// ── 제일기획: 북쪽 모서리를 크게 굴린 청록 유리벽에 가는 가로 살이 촘촘하고, 꼭대기에 긴 구멍의 띠가 돈다 ──
export function cheil(m) {
  put(m, 430.3, 3158.4, -52.62, 72, 33); level(m, -12, 18); const H = 62.6, L = 5.4, far = m.lod > 1, G = "nyChGlass", BACK = "nyChBack", STN = "nyChStone";
  const bow = [[28.8, 14.3], [-13.9, 14.3], [-17.4, 13.3], [-20.6, 11.6], [-23.4, 9.2], [-25.8, 6.2], [-28.1, 2.4], [-30.2, -2]], tip = [[-30.2, -2], [-32.5, -7.3]], cut = (d) => bow.map(([a, b], i) => { const [p, q] = [bow[Math.max(0, i - 1)], bow[Math.min(bow.length - 1, i + 1)]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [a - ((q[1] - p[1]) / l) * d, b + ((q[0] - p[0]) / l) * d]; });
  const rest = [[-28, -8.8], [3.8, -8.6], [28.8, -9.2], [28.9, -4.2], [25.6, -4.1], [25.7, -0.8], [35.8, -1.1], [36, 7], [28.4, 7.1]], low = rect(-28, -16.4, 3.8, -8.7), all = [...bow, tip[1], ...rest];
  m.solid(all, H); m.solid(low, 54);
  m.bend(bow, L, 56.1, G); m.bend(bow, 56.1, 58.3, "nyChSlot"); m.bend(bow, 58.3, H - 0.4, G); m.wall(...tip, 0, H - 0.4, "nyChClear"); m.wall(tip[1], rest[0], 0, H - 0.4, "nyChClear");
  m.ring([...rest, bow[0]], 0, H - 0.4, BACK, (i) => (i === rest.length ? null : { skin: [BACK, BACK, STN, "nyChDark", "nyChDark", STN, STN, STN, STN][i] })); m.ring(all, -14, 0, STN, { blank: true }); m.ring(low, -10, 0, STN, { blank: true }); m.ring(low, 0, 54, STN, (i) => ({ skin: i === 0 ? BACK : STN })); m.cap(low, 54, "roof");
  m.cap(all, H - 1.6, "ntsRoof"); if (far) return;
  m.bend([...cut(0.35)].reverse(), H - 1.6, H - 0.4, STN); m.bend(cut(-0.12), H - 0.4, H - 0.1, ALU, { blank: true }); m.bend(bow, L - 0.7, L, "nyChDark", { blank: true });
  // 물러앉은 어두운 일층과 기둥
  const ground = cut(2.6); m.bend(ground, 0, L - 0.7, "nyChLobby"); m.cap([...bow, tip[1], [-28, -7], [28, 5]], L - 0.7, "nyChDark", { down: true });
  // 옥상: 흰 판을 나란히 얹은 시렁, 기계실, 유리 뿔 둘
  for (let i = 0; i < 9; i++) m.box(-17 + i * 4, -3.4, 1.7, 6.4, H + 2.6, H + 2.9, WHITEC); m.box(-1, -7.6, 36, 1, H - 1.6, H + 2.2, WHITEC); m.box(17, 6, 16, 5, H - 1.6, H + 2.4, "nyChDark", { roof: "roof" }); m.box(-15, -12.4, 9, 5, 54, 57.5, WHITEC); m.box(-3, -12.6, 8, 5, 54, 56.4, ALU);
  for (const [a, b, r, h] of [[-26.6, -4.6, 3.4, 5], [-21, 1.6, 2.4, 3.6]]) m.lathe(a, b, [[r, H - 1.6], [r, H], [0, H + h]], "nyChClear", { n: 4 });
  if (m.lod) return;
  for (let i = 0; i < 9; i++) m.box(-17 + i * 4, -0.4, 0.2, 0.2, H - 1.6, H + 2.6, WHITEC);
  const rail = cut(0.1); for (let i = 0; i + 1 < rail.length; i++) m.wall(rail[i], rail[i + 1], H + 0.75, H + 0.87, ALU, { blank: true });
  for (const [a, b] of [[24, 13.6], [16, 13.6], [8, 13.6], [0, 13.6], [-8, 13.6], [-15.5, 13.2], [-22, 9.4], [-27, 2.6]]) m.column(a, b, 0.42, -3, L - 0.7, ALU);
  m.box(-6, 15.6, 11, 3, 3.6, 3.9, ALU); m.sign("Cheil 제일기획", -6, 17.1, 3.95, 90, 1.2, { ink: "#2F6BB0", glow: 1.6, most: 9 }); for (const a of [-20, -6, 8]) m.pool(a, 15.5, 8, 0.6);
  m.rod([24, -6, H - 1.6], [24, -6, H + 8], 0.1, ALU, { sides: 5 }); m.rod([26, -5, H - 1.6], [26, -5, H + 6.5], 0.1, ALU, { sides: 5 });
}

// ── 국립한글박물관: 뱃머리처럼 뾰족하게 내민 돌 상자를 서로 기댄 굵은 기둥 둘이 받치고, 그 밑으로 넓은 계단이 오른다 ──
export function hangeul(m) {
  put(m, -1155.2, 1640, -21.82, 68, 51); level(m, -44, 32); const H = 21, N = [-41, 27.7], SW = [-30.6, -22.8], SE = [26.7, -22.8], NE = [26.5, 28], U = [SW, SE, NE, N], E = 4, L = [SW, SE, NE, [-24.5, 28], [-24.5, 6.3], [-28.1, 6.3], [-28.1, 0.6], [-35.6, 0.4]], STN = "nyHgStone", F = 0.09;
  m.solid(L, H); m.ring(L, -10, 0, STN, { blank: true }); m.ring(L, 0, 11, STN, (i) => ({ skin: ["nyHgSide", "nyHgSide", "nyHgSide", "nyHgDoor", "nyHgDoor", "nyHgDoor", "nyHgDoor", STN][i] }));
  // 위 상자: 아랫변이 뱃머리로 갈수록 들린다
  m.wall(SW, SE, 9, H, STN); m.wall(SE, NE, 9, H, STN); m.wall(NE, N, 9, H, STN, { lowB: 11.6 }); m.wall(N, SW, 11.6, H, STN, { lowB: 9 });
  m.plate([[...N, 11.6], [-24.4, 27.8, 11], [-24.4, 0.4, 10], [-35.4, 0.4, 10.2]], "nyHgSoffit"); m.cap(U, H - 1.1, "nyHgRoof"); m.ring([...inset(U, 0.6)].reverse(), H - 1.1, H, STN, { blank: true }); m.cap(U, H, STN, { holes: [inset(U, 0.6)] });
  // 비스듬히 잘린 긴 띠창
  const on = (p, q, t, h) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; return [p[0] + (q[0] - p[0]) * t + n[0] * F, p[1] + (q[1] - p[1]) * t + n[1] * F, h]; }, strip = (p, q, [t0, h0], [t1, h1], [t2, h2], [t3, h3]) => m.plate([on(p, q, t0, h0), on(p, q, t1, h1), on(p, q, t2, h2), on(p, q, t3, h3)], "nyHgRibbon");
  strip(N, SW, [0.42, 13.2], [0.97, 12], [0.97, 15.8], [0.33, 16.8]); strip(NE, N, [0.04, 11.6], [0.9, 13], [0.965, 17.4], [0.04, 16.2]); strip(SW, SE, [0.08, 12.5], [0.6, 12.5], [0.56, 15.5], [0.08, 15.5]);
  if (m.lod > 1) return;
  // 계단: 북서쪽 마당에서 비스듬히 올라온다
  const f = (141.3 * Math.PI) / 180, d = [Math.cos(f), Math.sin(f)], e = [d[1], -d[0]], T0 = [-30.5, 13.6], at = (s, t) => [T0[0] + d[0] * s + e[0] * t, T0[1] + d[1] * s + e[1] * t], W = 8, n = 24, long = n * 0.38;
  const deck = [at(0, -W), [-35.6, 0.5], [-28, 0.5], [-24.5, 6.3], [-24.5, 24], at(0, W)]; m.prism(deck, -6, E, STN, "nyHgPave"); m.deck(deck, E);
  if (m.lod) m.plate([[...at(long, W), 0], [...at(long, -W), 0], [...at(0, -W), E], [...at(0, W), E]].reverse(), "nyHgStep");
  else for (let k = 0; k < n; k++) { const h = E * (1 - (k + 1) / (n + 1)), c = at((k + 0.5) * 0.38, 0); m.deck(m.box(c[0], c[1], 0.4, W * 2, h - 0.9, h, k % 2 ? "nyHgStep" : "nyHgStepB", { turn: 141.3 }), h); }
  // 기댄 기둥 둘과 곧은 기둥
  const post = (p, q, r) => { m.rod(p, q, r, "nyHgPost", { sides: m.lod ? 6 : 14 }); }; post([...at(6.2, 8.6), -1], [...at(4.4, 2.6), 11.3], 0.85); post([...at(6.2, -8.6), -1], [...at(4.4, -2.6), 11], 0.85); post([-26.4, 25.6, 0], [-26.4, 25.6, 11.3], 0.5); post([-34.6, 2.2, E], [-34.6, 2.2, 10.4], 0.5);
  // 옥상의 안마당과 기계
  plant(m, H - 1.1, [[-8, 4, 20, 7, 0.4, "nyChDark"], [-14, -6, 8, 8, 2.8, ALU], [-2, -7, 8, 8, 2.8, ALU], [21, 2, 5, 40, 1.2, "nyHgRoof"]]);
  if (m.lod) return;
  // 유리 지붕을 인 에스컬레이터
  const a = (s, t, h) => [...at(s, t), h]; m.plate([a(12, 12.6, 3.6), a(12, 9.4, 3.6), a(0, 9.4, 7.4), a(0, 12.6, 7.4)].reverse(), "nyLift", { both: true }); for (const t of [9.4, 12.6]) { m.plate([a(12, t, 0), a(0, t, E), a(0, t, 7.4), a(12, t, 3.6)], "nyLift", { both: true }); } for (const t of [10.2, 11.8]) m.plate([a(11, t + 0.5, 0.1), a(11, t - 0.5, 0.1), a(0, t - 0.5, E), a(0, t + 0.5, E)].reverse(), "nyYsFin", { both: true });
  // 오른쪽 난간벽과 유리 난간
  for (const [s, t] of [[1, -W - 0.3], [1, W + 0.3]]) { m.plate([a(long + 0.4, t, -1), a(0, t, -1), a(0, t, E + 0.9), a(long + 0.4, t, 0.9)], "nyHgPave", { both: true }); m.pool(...at(s * 5, t * 0.6), 7, 0.5); }
  const dir = Math.atan2(N[1] - SW[1], N[0] - SW[0]), face = (dir * 180) / Math.PI + 90, sp = on(N, SW, 0.17, 0); m.sign("국립한글박물관", sp[0], sp[1], 16.6, face, 2.6, { ink: "#4A4642", glow: 0.7, most: 13 }); m.sign("문화체육관광부", sp[0], sp[1], 18.7, face, 1.2, { ink: "#4A4642", glow: 0.6, most: 7 }); m.sign("국립한글박물관", ...at(2, 0).map((v, i) => v + e[i] * -3), E + 5.2, 141.3, 0.9, { ink: "#EDEAE0", glow: 1.2, most: 6 });
  m.pool(...at(-1, 0), 12, 0.8); m.pool(...at(14, 0), 9, 0.5);
}

// ── 백범김구기념관: 굵은 둥근 기둥이 늘어선 흰 화강암 큰집과, 낮고 긴 갈색 금속 지붕의 날개 ──
export function baekbeom(m) {
  put(m, -3070.8, 4210.5, 62.96, 112, 58); level(m, 34, -34, 1.1); const G = "nyBbStone", GW = "nyBbWin", ROOF = "nyBbRoof", big = rect(16.2, -31.5, 54, 17.3), H = 13.4, B = 9.6, body = [[16.2, -31.5], [19.4, -31.5], [19.4, -26], [50.8, -26], [50.8, -31.5], [54, -31.5], [54, 17.3], [16.2, 17.3]];
  m.solid(body, H); m.ring(body, -8, 0, G, { blank: true }); m.ring(body, 0, B, G, (i) => ({ skin: i === 2 ? "nyBbDoor" : i > 4 ? GW : G })); m.prism(big, B, H, G, "ntsWhite", { under: "nyBbSoffit" });
  const wing = [[-57.5, -12.7], [-45, -12.7], [-45, -17.3], [16.2, -17.3], [16.2, 17.3], [7.9, 17.3], [7.9, 26], [-57.5, 26]]; m.solid(wing, 8); m.ring(wing, -9, 0, G, { blank: true }); m.ring(wing, 6.2, 7.9, "nyBbEave");
  m.ring(wing, 0, 6.2, G, (i) => (i === 2 || i === 3 ? null : { skin: i === 0 ? "nyBbGlass" : GW })); m.wall([-45, -15.4], [16.2, -15.4], 0, 6.2, "nyBbGlass"); m.cap(rect(-45, -17.3, 16.2, -15.3), 6.2, "nyBbSoffit", { down: true });
  // 날개의 갈색 지붕과 용마루의 천창
  const e = 7.9, r = 10.9; m.cap(wing, e, "nyBbEave"); sheet(m, [[[-55, -13.5, e], [16.2, -13.5, e]], [[-49, 1.5, r], [16.2, 1.5, r]]], ROOF); sheet(m, [[[16.2, 25, e], [-55, 25, e]], [[16.2, 1.5, r], [-49, 1.5, r]]], ROOF); m.plate([[-55, 25, e], [-55, -13.5, e], [-49, 1.5, r]], ROOF);
  sheet(m, [[[-42, 0.2, r + 0.1], [10, 0.2, r + 0.1]], [[-42, 1.5, r + 0.5], [10, 1.5, r + 0.5]], [[-42, 2.8, r + 0.1], [10, 2.8, r + 0.1]]], "nyLift");
  // 큰집 지붕: 흰 마당 가운데 솟은 갈색 모임지붕
  m.ring(big, H, H + 0.9, G, { blank: true }); m.ring([...inset(big, 0.7)].reverse(), H, H + 0.9, G, { blank: true }); m.cap(big, H + 0.9, G, { holes: [inset(big, 0.7)] });
  const hip = (lo, hi, h, k, skin) => { const p = rect(...lo), q = rect(...hi); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; sheet(m, [[[...p[i], h], [...p[j], h]], [[...q[i], k], [...q[j], k]]], skin); } m.cap(q, k, skin); }; hip([24, -22, 47, 11], [32, -13, 39, 3], H, H + 3.2, ROOF); hip([33.5, -11, 37.5, 1], [35, -10, 36, 0], H + 3.2, H + 4, "nyLift");
  if (m.lod > 1) return;
  for (let i = 0; i < 8; i++) m.column(22 + i * 3.73, -29.6, 0.85, 0, B, "nyBbPost", { head: m.lod ? null : [1.1, 0.35], foot: m.lod ? null : [1.05, 0.3] }); m.cap(rect(19.4, -31.5, 50.8, -26), 0, "nyBbPave"); m.fence([19.4, -31.6], [50.8, -31.6], -99, 0); m.deck(rect(19.4, -31.5, 50.8, -26), 0);
  for (let i = 0; i < 11; i++) m.column(-42 + i * 5.7, -16.6, 0.55, 0, 6.2, "nyBbPost");
  if (m.lod) return;
  const g = m.foot(35, -38); m.base += g; stairs(m, 20, 50, -31.5, -31.5 - Math.max(3, -g * 2.4), -g, { skin: "nyBbPave" }); m.base -= g; m.pool(35, -34, 13, 0.7); m.pool(-15, -21, 12, 0.4);
  m.box(35, -25.95, 8, 0.6, 0, 5, "nyChDark"); const n = m.foot(6, -45); m.box(6, -45, 9, 0.8, n - 0.6, n + 1.7, G); m.solid(rect(1.5, -45.4, 10.5, -44.6), n + 1.7); m.sign("백범김구기념관", 6, -45.4, n + 0.35, -90, 1.2, { ink: "#4C473F", glow: 0.5, most: 8 });
  m.wash([19.4, -26], [50.8, -26], 0.3, B, "warm", { power: 0.45 });
  // 앞마당의 국기 게양대와 소나무
  const p = [9, -38], b = m.foot(...p); m.rod([...p, b - 0.5], [...p, b + 15], 0.11, ALU, { thin: 0.06 }); m.plate([[p[0] + 0.1, p[1], b + 12.6], [p[0] + 2.9, p[1] - 0.8, b + 12.3], [p[0] + 2.9, p[1] - 0.8, b + 14.1], [p[0] + 0.1, p[1], b + 14.5]], WHITEC, { both: true }); m.box(...p, 1.4, 1.4, b - 0.5, b + 0.7, G);
  for (const [x, y, t] of [[3, -34, 9], [-5, -39, 10], [14, -45, 9], [-14, -34, 8.5]]) m.tree(x, y, t, 3, m.foot(x, y));
}

// ── 효창운동장: 붉은 트랙을 두른 낮은 관중석. 파란 자리와 동쪽의 주황 자리, 지붕을 인 본부석, 두 다리로 선 조명탑 넷 ──
const oval = (A, B, n, x = 0, y = 0) => (t) => { const c = Math.cos(t), s = Math.sin(t); return [x + A * Math.sign(c) * Math.abs(c) ** (2 / n), y + B * Math.sign(s) * Math.abs(s) ** (2 / n)]; };
export function hyochang(m) {
  put(m, -2897.9, 4129.4, -56.58, 212, 156); level(m, 0, 0); const N = [72, 36, 18][m.lod], T = Array.from({ length: N + 1 }, (_, i) => (i / N) * Math.PI * 2), grass = oval(73, 37, 3, -1, -0.5), inner = oval(83, 57.5, 2.2, 0, 1.5), outer = oval(105, 76.5, 2.1, 0, 1.3);
  let K = 0; for (let i = 0; i < 24; i++) K += m.foot(...inner((i / 24) * Math.PI * 2)) / 24; K += 0.2; // 트랙 바깥 가장자리의 평균 높이
  const at = (i, k, h) => { const p = mix(inner(T[i]), outer(T[i]), k); return [...p, Math.max(K + h, m.foot(...p) + 0.35)]; }, row = (k, h, from, to) => T.slice(from, to + 1).map((_, i) => at(from + i, k, h)), band = (from, to, list, skin) => sheet(m, list.map(([k, h]) => row(k, h, from, to)).map((r) => [...r].reverse()), skin), all = T.map((_, i) => i);
  // 붉은 트랙은 땅을 따라 깐다
  sheet(m, [1, 0.66, 0.33, 0].map((k) => T.map((t) => { const p = mix(grass(t), inner(t), k); return [...p, m.foot(...p) + 0.14]; })), "nyHcTrack");
  // 동쪽(b쪽) 가운데는 주황 자리, 나머지는 파란 자리
  const o0 = Math.round(N * 0.125), o1 = Math.round(N * 0.43), zones = [[0, o0, "nyHcBlue"], [o0, o1, "nyHcOrange"], [o1, Math.min(N, o1 + Math.max(1, N / 18)), "nyHcGreen"], [Math.min(N, o1 + Math.max(1, N / 18)), N, "nyHcBlue"]];
  m.bend(all.map((i) => inner(T[N - i])), -9, (i) => at(N - i, 0, 1.3)[2], "nyHcConc"); band(0, N, [[0, 1.3], [0.05, 1.3]], "nyHcConc"); for (const [p, q, skin] of zones) { band(p, q, [[0.05, 1.3], [0.48, 4.4]], skin); band(p, q, [[0.58, 5.4], [0.92, 8.2]], skin); } band(0, N, [[0.48, 4.4], [0.579, 4.4], [0.58, 5.4]], "nyHcConc"); band(0, N, [[0.92, 8.2], [0.995, 8.2]], "nyHcConc");
  const rim = all.map((i) => at(i, 1, 8.2)), top = (i) => rim[i][2] + 1.3, line = rim.map(([a, b]) => [a, b]); m.bend(line, -14, top, "nyHcWall"); m.bend(rim.map(([a, b]) => [a * 0.996, b * 0.996]).reverse(), (i) => rim[N - i][2] - 0.4, (i) => top(N - i), "nyHcYellow"); sheet(m, [rim.map((p, i) => [p[0], p[1], top(i)]), rim.map((p, i) => [p[0] * 0.996, p[1] * 0.996, top(i)])], WHITEC);
  for (let i = 0; i < N; i += N / 18) { const j = i + N / 18; if (i === 0 || (i / N > 0.61 && i / N < 0.65)) continue; m.solid([line[i], line[j], inner(T[j]), inner(T[i])], K + 9); }
  // 본부석: 뒤가 높은 흰 몸에 청록 지붕
  const r = (a0, b0, a1, b1, lo, hi, skin, more) => m.prism(rect(a0, b0, a1, b1), K + lo, K + hi, skin, skin, more); r(-19, 60.5, 19, 63, -1, 3.4, WHITEC); r(-19, 75, 19, 82.5, -10, 12.6, "nyHcBox"); r(-20, 63.5, 20, 83.6, 13.7, 14.6, WHITEC, { under: WHITEC }); m.cap(rect(-19.7, 63.8, 19.7, 83.3), K + 14.68, "nyHcRoof");
  // 전광판
  const sc = at(Math.round(N / 2), 0.86, 8.2), z = sc[2]; m.box(sc[0], -0.5, 2, 15, z - 2, z + 7.6, WHITEC); m.wall([sc[0] + 1.06, -7], [sc[0] + 1.06, 6], z + 1, z + 7, "nyHcScreen");
  // 조명탑 넷: 콘크리트 다리 둘과 가로대, 등을 빼곡히 단 틀
  for (const [a, b] of [[90, -53], [-93, -47], [-91, 51], [91, 51]]) {
    const g = m.foot(a, b) - 2, H = Math.max(g, K) + 33, l = Math.hypot(a, b), n = [-a / l, -b / l], d = [n[1], -n[0]], turn = (Math.atan2(d[1], d[0]) * 180) / Math.PI, q = (s, o = 0) => [a + d[0] * s + n[0] * o, b + d[1] * s + n[1] * o];
    for (const s of [-3, 3]) m.box(...q(s), 1.5, 1.9, g, H, "nyHcConc", { turn }); for (const k of [0.3, 0.55, 0.8]) m.box(...q(0), 5, 1.1, g + (H - g) * k, g + (H - g) * k + 1.1, "nyHcConc", { turn });
    m.box(...q(0, 0.4), 11, 1, H - 0.4, H + 7, "nyYsDark", { turn }); m.wall(q(5.3, 0.98), q(-5.3, 0.98), H, H + 6.7, "nyHcLamp"); if (near(m)) m.box(...q(0, 1.4), 11.4, 1.6, H - 0.7, H - 0.45, ALU, { turn });
  }
  if (m.lod > 1) return;
  for (let i = 0; i < 6; i++) { m.box(-18.5 + i * 7.4, 74, 0.45, 0.45, K + 5, K + 13.7, WHITEC); m.box(-18.5 + i * 7.4, 65.5, 0.3, 0.3, K + 3, K + 13.7, WHITEC); }
  if (m.lod) return;
  // 트랙을 두른 연두 철망
  for (let i = 0; i < N; i++) { const p = at(i, 0.015, 1.3), q = at(i + 1, 0.015, 1.3); if (i / N > 0.61 && i / N < 0.65) continue; for (const [lo, hi] of [[0.05, 0.12], [1.05, 1.13]]) m.plate([[p[0], p[1], p[2] + lo], [p[0], p[1], p[2] + hi], [q[0], q[1], q[2] + hi], [q[0], q[1], q[2] + lo]], "nyHcFence", { both: true }); m.box(p[0], p[1], 0.08, 0.08, p[2], p[2] + 1.2, "nyHcFence"); }
  // 남쪽 문과 계단, 북서쪽 드나드는 길
  const g = Math.max(m.foot(107, 0), -2); m.wall([105.2, -3.2], [105.2, 3.2], g, g + 3.4, "nyYsDoor"); for (let i = 0; i < 7; i++) { const h = m.foot(106 + i * 0.5, 0); m.box(105.6 + i * 0.5, 0, 0.55, 9, h - 1.5, Math.max(h + 0.1, g - i * 0.17), "nyHcConc"); } m.sign("효창운동장", 105.1, 0, g + 3.6, 0, 1.6, { ink: "#2F4C7A", glow: 0.8, most: 9 });
  m.sign("효창운동장", sc[0] + 1.1, -0.5, z + 2.6, 0, 3, { ink: "#F0A04A", glow: 2.2, most: 11 }); m.sign("효창운동장", 0, 63.4, K + 13.4, -90, 1.5, { ink: "#33506E", glow: 0.6, most: 9 });
  m.sign("본부석", 0, 60.4, K + 1.5, -90, 1.3, { ink: "#2F4C7A", glow: 0.3, most: 6 });
}

// ── 노들섬: 길과 같은 높이의 너른 마당, 반투명 유리 공연장, 한강대로를 건너는 흰 지붕다리, 흰 네모 집 셋과 나무 의자 계단 ──
export function nodeul(m) {
  put(m, -3177.7, 1311.9, -26.24, 200, 110); level(m, 48, -42, 0.2); const U = "nyNdGlass", W = "nyNdWhite", F = 4.5, box = (a0, b0, a1, b1, lo, hi, skin, roof = skin, more) => m.prism(rect(a0, b0, a1, b1), lo, hi, skin, roof, more), rail = (p, q, h, skin = "nyNdRail") => m.wall(p, q, h, h + 1.1, skin, { blank: true });
  // 너른 돌마당. 섬의 땅이 길과 같은 높이로 평평해서 아래층과 내려앉은 안뜰은 짓지 않고, 안뜰 자리는 나무 심은 네모 뜰로 둔다
  const yard = [[-76, -63], [-14, -63], [-14, -61], [50, -61], [50, -6], [-44, -6], [-44, -28], [-76, -28]], pit = rect(-42, -44, -22, -27);
  m.ring(yard, -3, 0, "nyNdStone"); m.cap(yard, 0, "nyNdPave"); m.deck(yard, 0);
  // 공연장과, 나무 지붕마당을 인 다목적홀, 그 앞을 잇는 이층 테라스
  const live = rect(-5.8, -6.3, 33.8, 18.9), hall = rect(-35.3, -7.9, -12.7, 16.5), H = 10; m.solid(live, H); m.ring(live, -14, 0.9, CONC, { blank: true }); m.ring(live, 0.9, H - 0.5, U); m.ring(live, H - 0.5, H + 0.35, WHITEC, { blank: true }); m.cap(live, H - 0.3, "ntsRoof"); if (near(m)) { m.cap(live, H + 0.35, WHITEC, { holes: [inset(live, 0.4)] }); m.ring([...inset(live, 0.4)].reverse(), H - 0.3, H + 0.35, WHITEC, { blank: true }); }
  m.solid(hall, F); m.ring(hall, -14, 0, CONC, { blank: true }); m.ring(hall, 0, F + 0.9, "nyNdHall"); m.cap(hall, F, "deckRoof"); m.box(-9.2, 5, 6.8, 22, -10, F - 0.6, CONC, { roof: "roof" });
  const terr = [[-40.8, -15.8], [-7, -15.7], [-7, -20.2], [7.8, -20], [7.8, -16], [33.8, -16], [33.8, -6.35], [-40.8, -7.95]]; m.ring(terr, 0, F - 0.5, "nyNdShop"); m.ring(terr, F - 0.5, F, WHITEC, { blank: true }); m.cap(terr, F, "nyNdPave"); m.solid(terr, F - 0.6); m.deck(terr, F);
  // 한강대로를 건너는 흰 지붕다리: 바닥과 지붕 사이를 비스듬한 살로 엮었다
  const A = 22, Z = 146, b0 = -11.8, b1 = -7.4; box(33.8, b0, Z, b1, F - 0.55, F, WHITEC, "nyNdPave", { under: WHITEC }); m.deck(rect(33.8, b0, Z, b1), F); box(A, b0 - 0.15, Z, b1 + 0.15, F + 3.35, F + 3.95, WHITEC, WHITEC, { under: WHITEC });
  for (const a of [27, 50, 93.5, 120, 141]) { const g = m.foot(a, -9.6) - 1; box(a - 0.5, b0 + 0.5, a + 0.5, b1 - 0.5, a < 34 ? 0 : g, F - 0.55, CONC); if (a > 34) m.solid(rect(a - 0.5, b0 + 0.5, a + 0.5, b1 - 0.5), F - 0.6); }
  // 남쪽의 흰 네모 집 셋
  for (const [x0, y0, x1, h, roof] of [[-14.1, -82.4, -1.9, F, "deckRoof"], [5.4, -83.8, 19.2, 8.6, "ntsRoof"], [25.6, -78, 48, 8.6, "ntsRoof"]]) { const r = rect(x0, y0, x1, -61.6); m.solid(r, h); m.ring(r, -9, h, W, { v: 0 }); m.ring(r, h, h + 0.8, WHITEC, { blank: true }); if (near(m)) { m.ring([...inset(r, 0.35)].reverse(), h, h + 0.8, WHITEC, { blank: true }); m.cap(r, h + 0.8, WHITEC, { holes: [inset(r, 0.35)] }); } m.cap(r, h, roof); } box(-1.9, -67.8, 25.6, -61.6, -8, -0.02, CONC, "nyNdPave");
  // 길 건너 숲 쪽의 낮은 집
  const g = m.foot(133, -25), east = rect(125, -47, 140, -12); m.solid(east, g + 4.6); m.ring(east, g - 3, g + 4, "nyNdHall"); m.prism(inset(east, -0.7), g + 4, g + 4.8, WHITEC, "deckRoof", { under: WHITEC });
  if (m.lod > 1) return;
  const step = m.lod ? 6.2 : 3.1; for (const b of [b0 + 0.12, b1 - 0.12]) for (let a = A, i = 0; a < Z - 0.1; a += step, i++) m.rod([a, b, i % 2 ? F + 3.4 : F], [Math.min(Z, a + step), b, i % 2 ? F : F + 3.4], 0.15, WHITEC, { sides: 4 });
  // 서쪽 잔디마당을 보고 놓인 긴 나무 의자 세 줄
  for (let i = 0; i < 3; i++) for (const [b, l] of [[-38.5, 18], [-55.5, 11]]) for (const o of [0, 1.7]) m.box(-60 - i * 6 - o, b, 1, l, 0, 0.45, "nyNdWood");
  // 마당의 잔디와 나무 바닥, 갈색 화단
  for (const [a0, y0, a1, y1, skin] of [[-15, -45, 11, -29, "lawn"], [-18, -58, 2, -50, "lawn"], [17, -43, 27, -32, "nyNdWood"], [-54, -44, -46, -34, "nyNdWood"], [6, -58, 16, -50, "nyNdWood"]]) { box(a0, y0, a1, y1, 0, skin === "lawn" ? 0.28 : 0.2, skin === "lawn" ? "nyNdStone" : skin, skin); m.deck(rect(a0, y0, a1, y1), skin === "lawn" ? 0.28 : 0.2); }
  if (m.lod) return;
  for (const [a0, y0, a1, y1] of [[-6, -31.5, 10, -29.4], [28, -43, 29.6, -31], [-20, -57, -18.2, -50]]) { box(a0, y0, a1, y1, 0, 0.6, "nyNdWood", "nyNdWood"); box(a0 + 0.2, y0 + 0.2, a1 - 0.2, y1 - 0.2, 0.6, 1.3, "nyNdReed", "nyNdReed"); }
  // 난간, 승강기 탑, 테라스로 오르는 계단
  for (const [p, q] of [[[-40.8, -15.7], [-7, -15.6]], [[-7, -20.1], [7.8, -19.9]], [[7.8, -15.9], [33.8, -15.9]]]) { rail(p, q, F); m.wall(q, p, F, F + 1.1, "nyNdRail", { blank: true }); } for (const [p, q] of [[[A, b0 + 0.2], [141.5, b0 + 0.2]], [[A, b1 - 0.2], [Z, b1 - 0.2]], [[Z - 0.1, b0], [Z - 0.1, b1]]]) { rail(p, q, F); rail(q, p, F); } for (let i = 0; i < 4; i++) { rail(pit[i], pit[(i + 1) % 4], 0); rail(pit[(i + 1) % 4], pit[i], 0); m.fence(pit[i], pit[(i + 1) % 4], 0, 1.1); } m.cap(rect(-41, -43, -23, -28), 0.07, "nyNdStone"); box(-39, -41, -30, -34, 0, 0.5, "nyNdWood", "lawn");
  box(-44.4, -14, -40.9, -9, -4, F + 4, "nyYsDark"); m.solid(rect(-44.4, -14, -40.9, -9), F + 4); m.box(35.6, -13.6, 2.6, 2.6, 0, F + 4.6, "nyYsDark"); m.solid(rect(34.3, -14.9, 36.9, -12.3), F + 4);
  stairs(m, -30, -25.5, -15.8, -23.5, F, { skin: "nyNdStone", cheek: 0.3 }); m.base += g; stairs(m, 141.6, 145.7, b0, b0 - (F - g) * 1.75, F - g, { skin: "nyNdStone", cheek: 0.3 }); m.base -= g; // 다리 동쪽 끝에서 숲으로 내려선다
  for (const [a, b, t] of [[-36, -40, 5], [-27, -31, 5.5]]) m.tree(a, b, t, 4, 0); for (const [a, b] of [[40, -52], [44, -36]]) m.tree(a, b, 7, 0, 0);
  // 마당 어귀의 이름 돌과 글자
  box(38, -30.4, 39, -20.4, 0, 0.9, WHITEC); m.sign("노들섬", 39.05, -25.4, 0.9, 0, 2.2, { ink: "#F4F3EC", glow: 1.6, most: 9 }); m.sign("LIVE HOUSE", 24, -16.1, F - 1.55, -90, 0.95, { ink: "#33383A", glow: 0.6, most: 8 });
  for (const [p, q] of [[[-5.8, -6.4], [33.8, -6.4]], [[33.9, -6.3], [33.9, 18.9]]]) m.wash(p, q, F + 0.4, H, "warm", { power: 0.3 }); for (const a of [40, 60, 80, 100, 120]) m.line([a - 8, -9.6, F + 3.3], [a + 8, -9.6, F + 3.3], "warm", { power: 0.5, size: 0.04 }); m.pool(-32, -36, 9, 0.5); m.pool(20, -24, 10, 0.5);
}

// ── 신라면세점 서울점: 베이지색 돌벽 상자 위에 잔디밭과 흰 세모 돛 그늘막이 있는 옥상정원 ──
export function shilladf(m) {
  put(m, 1207.1, 5652.3, 256.98, 82, 46); level(m, 13, -23, 0.15); const H = 14.2, R = 13, S = "nyDfStone", box = (a0, b0, a1, b1, lo, hi, skin, roof = skin, more) => m.prism(rect(a0, b0, a1, b1), lo, hi, skin, roof, more);
  // 몸채: 앞(서쪽 주차장)과 양옆은 돌벽에 좁은 세로 창, 뒤는 창이 드문 벽. 땅이 북쪽으로 내려가 발은 깊다
  const main = [[-23, -17], [40.8, -17], [40.6, 28.4], [39.3, 29.4], [-12.6, 29.4], [-13.8, 28.5], [-13.8, 21.9], [-23, 21.5]];
  m.solid(main, H); m.ring(main, -7, 0, "nyDfBase"); m.ring(main, 0, H - 1.6, S, (i) => (i ? { skin: i > 1 && i < 7 ? "nyDfBack" : S } : null)); for (const [p, q, blank] of [[-23, 3], [3, 25, true], [25, 40.8]]) m.wall([p, -17], [q, -17], 0, H - 1.6, S, { blank }); m.ring(main, H - 1.6, H, WHITEC, { blank: true });
  if (near(m)) { m.ring([...inset(main, 0.9)].reverse(), R, H, WHITEC, { blank: true }); m.cap(main, H, WHITEC, { holes: [inset(main, 0.9)] }); } m.cap(near(m) ? inset(main, 0.9) : main, R, "nyDfDeck");
  // 어귀: 두 층 높이의 유리 상자와 길게 내민 차양, 그 위의 이름판
  const g = rect(3, -20.4, 25, -16.9); m.solid(g, 7); m.ring(g, -5, 0, "nyDfBase"); m.ring(g, 0, 6.6, "nyDfGlass"); m.prism(inset(g, -0.35), 6.6, 7.5, "nyDfTrim", WHITEC, { under: "nyDfTrim" }); awning(m, [4, -20.7], [24, -20.7], 6, 4.4, { thick: 0.45, skin: WHITEC, under: "nyDfSoffit", posts: 4, r: 0.22, light: 0.5 });
  // 북쪽의 낮은 별채와, 몸채 사이의 유리 지붕
  const wing = rect(-40.6, -43.5, -30, 4.7), gg = m.foot(-36, -20); m.solid(wing, gg + 9); m.ring(wing, gg - 4, gg, "nyDfBase"); m.ring(wing, gg, gg + 9, "nyDfWing", { v: gg }); m.cap(wing, gg + 9, "ntsRoof"); const mid = rect(-30, -14, -22.9, 4.7); m.solid(mid, gg + 7.6); m.ring(mid, gg - 4, gg + 7, "nyDfGlass", { v: gg }); m.cap(mid, gg + 7, "nyDfGlass"); box(-32, -43.5, -22.9, -30, gg - 4, gg + 5.5, "nyDfWing", "roof"); m.solid(rect(-32, -43.5, -22.9, -30), gg + 5.5);
  // 옥상정원: 잔디 두 판, 크림색 카페와 기계실
  const top = (a0, b0, a1, b1, h, skin, roof) => box(a0, b0, a1, b1, R, R + h, skin, roof); top(-21.8, -15.8, -9.5, 20, 0.35, S, "lawn"); top(-2, -8, 19, 11, 0.35, S, "lawn");
  for (const [a0, b0, a1, b1, h, skin] of [[-12, 13, -8.6, 28, 3, "nyDfWing"], [0, 21.5, 9, 28.2, 3.8, "nyDfBox"], [11, 20.5, 22, 28.4, 3.2, "nyDfCafe"], [24, 22, 38.5, 28.3, 4.2, "nyDfBox"]]) top(a0, b0, a1, b1, h, skin, "ntsWhite");
  if (m.lod > 1) return;
  // 흰 세모 돛 그늘막: 잔디밭의 뒤와 남쪽을 ㄴ자로 두른다. 한 귀는 높고 두 귀는 낮다
  const sail = (a, b, w, d, up) => { const p = [a - w / 2, b - d / 2, R + 2.7], q = [a + w / 2, b - d / 2, R + 2.7], t = [a, b + d / 2, R + 4.7], c = [a, b - d * 0.1, R + 3.9]; if (up) { p[2] += 1.8; q[2] += 1.8; t[2] -= 1.8; } for (const [x, y] of [[p, q], [q, t], [t, p]]) m.plate([x, y, c], "nyDfSail", { both: true }); if (!m.lod) for (const o of [p, q, t]) m.rod([o[0], o[1], R], [o[0], o[1], o[2] + 0.15], 0.07, "nyDfTrim", { sides: 5 }); };
  for (let i = 0; i < 5; i++) sail(-5 + i * 5.6, 16.2, 5.4, 7, i % 2); for (let i = 0; i < 7; i++) sail(25, 13.8 - i * 4.4, 6.4, 4.2, i % 2);
  // 앞벽의 진열창과 간판
  const up = Math.max(0, m.foot(33, -19)); for (const [a0, a1, u] of [[-21, -12, 0], [-10, -1, 0], [27.5, 38.5, up]]) { const p = [a0, -17.12], q = [a1, -17.12]; m.wall(p, q, u + 0.4, u + 4.2, "nyDfShow", { blank: true }); if (!m.lod) { m.prism(rect(a0 - 0.2, -17.75, a1 + 0.2, -17), u + 4.2, u + 4.6, "nyDfTrim", "nyDfTrim", { under: "nyDfTrim" }); m.pool((a0 + a1) / 2, -20, 6, 0.4); } }
  m.sign("THE SHILLA", 14, -17.25, 9.9, -90, 2.5, { ink: "#5B4634", glow: 1.1, most: 18 }); m.sign("duty free", 14, -17.25, 8.2, -90, 1.9, { ink: "#5B4634", glow: 1.1, most: 12 });
  if (m.lod) return;
  m.sign("신라면세점", 14, -20.85, 6.5, -90, 1.1, { ink: "#E9DFC9", glow: 1.2, most: 9 }); m.sign("THE SHILLA duty free", -23.15, 2, 8.4, 180, 1.7, { ink: "#5B4634", glow: 0.9, most: 18 });
  // 화단과 나무, 카페의 흰 파라솔
  for (const [a0, a1, u] of [[-21, -1, 0], [27, 39, up]]) { box(a0, -20.6, a1, -18.6, -2, u + 0.5, "nyDfBase", "nyNdReed"); for (let a = a0 + 2; a < a1; a += 4.5) m.lathe(a, -19.6, [[0.05, u + 0.4], [0.75, u + 0.7], [0.6, u + 1.6], [0.04, u + 2.5]], "pine", { n: 7, smooth: true }); }
  for (const [a, b] of [[32, -10], [32, -3], [36.5, -7], [33, 5], [37, 12]]) { m.lathe(a, b, [[1.7, R + 2.3], [0.05, R + 2.95]], "nyDfSail", { n: 8 }); m.rod([a, b, R], [a, b, R + 2.6], 0.04, "nyDfTrim", { sides: 5 }); m.lathe(a, b, [[0.55, R + 0.7], [0.55, R + 0.76], [0.02, R + 0.77]], WHITEC, { n: 8 }); }
  for (const [p, q] of [[[-23, -17.1], [3, -17.1]], [[25, -17.1], [40.8, -17.1]]]) m.wash(p, q, 4.8, H - 2, "warm", { power: 0.28 });
}

// ── 남산골한옥마을 ──
// 살림집 한 채: 앞은 한지 바른 문, stone에 적은 쪽은 회벽이고 아랫도리는 둥근 돌로 쌓았다
const home = (m, x, y, deg, W, D, stone = [1, 2, 3], o = {}) => {
  const eave = 1.15, w = W - eave * 2, d = D - eave * 2, r = rect(-w / 2 - 0.14, -d / 2 - 0.14, w / 2 + 0.14, d / 2 + 0.14);
  const rise = o.rise ?? D * 0.34 + 0.3, long = o.roof === "matbae", { eave: e } = house(m, x, y, deg, W, D, { plain: true, nx: Math.max(2, Math.round(w / 3.3)), ny: Math.max(1, Math.round(d / 3.3)), foot: 0.6, tall: 2.9, bracket: 0.05, eave, rise, lift: 0.3, big: 0.5, apron: 0.55, n: 6, door: "nyHoPaper", faces: Object.fromEntries(stone.map((k) => [k, "nyHoLime"])), ...o });
  // 합각과 박공은 붉은 널 대신 나무 널로 가린다
  const G = long ? e[0] / 2 - 0.35 : e[0] / 2 - e[1] * 0.24 - 0.45, ts = long ? [0, 0.5, 1] : [0.42, 0.7, 1], at = (a, b, t) => [a, (b * e[1] * (1 - t)) / 2, e[2] + rise * t * (0.62 + 0.38 * t) - 0.05]; for (const s of [1, -1]) { const a = s * (G + 0.08); m.plate([...ts.map((t) => at(a, s, t)), ...ts.slice(0, -1).reverse().map((t) => at(a, -s, t))], "nyHoGable"); }
  if (m.lod < 2) for (const k of stone) m.wall(r[k], r[(k + 1) % 4], 0.3, 1.75, "nyHoStone", { blank: true });
};
const chimney = (m, a, b) => { if (m.lod) return; m.box(a, b, 0.8, 0.8, -1, 2.9, "brickWall"); m.box(a, b, 1.1, 1.1, 2.9, 3.1, "ridgeTile"); m.box(a, b, 0.5, 0.5, 3.1, 3.45, "ridgeTile"); };
const plaque = (m, text, b, h, wide) => { m.box(0, b, wide, 0.12, h, h + 0.95, "nyHoBoard"); m.sign(text, 0, b - 0.1, h + 0.05, -90, 0.95, { ink: "#E6DCC2", glow: 0.7, most: wide * 0.88 }); }; // 가로 현판
const world = (m, h) => { m.frame(0, 0, 1, 0, 0, 0.5); m.base = h; }; // 세상의 자리를 그대로 쓰는 틀

// 천우각(연못가의 큰 정자)과 정문
export function cheonugak(m) {
  put(m, -13.7, 5880.1, 3.22); level(m, -4, -7.4, -0.25); const w = 19.4, d = 8.2, F = 1.75, A = w / 2 + 1.35, B = d / 2 + 1.35, RED = "nyCuRed", floor = rect(-A, -B, A, B), foot = rect(-A - 1.6, -B - 1, A + 3.4, B + 0.4);
  m.ring(foot, -5, 0.12, "gidan"); m.cap(foot, 0.12, "paving"); m.deck(foot, 0.12);
  // 마루 밑: 네모난 돌기둥과 그 사이의 흰 살창
  const body = rect(-w / 2, -d / 2, w / 2, d / 2); m.ring(body, 0.12, F - 0.4, "nyCuLattice"); m.solid(body, F - 0.45); m.prism(floor, F - 0.4, F, RED, "nyCuFloor", { under: RED }); m.deck(floor, F);
  if (near(m)) for (let i = 0; i <= 5; i++) for (const b of [-d / 2, 0, d / 2]) if (b || i % 5 === 0) m.box(-w / 2 + (w * i) / 5, b, 0.95, 0.95, 0.12, F - 0.38, "gidan");
  m.base += F; hall(m, { w, d, nx: 5, ny: 2, foot: 0, tall: 3.3, bracket: 0.75, eave: 2.5, rise: 4.1, lift: 1, open: true, big: 1, title: "泉雨閣", titleWide: 2.8, wash: true }); m.base -= F; if (m.lod === 1) for (let i = 0; i <= 5; i++) for (const b of [-d / 2, d / 2]) m.box(-w / 2 + (w * i) / 5, b, 0.5, 0.5, F, F + 3.2, RED);
  // 붉은 난간과 풀빛 풍혈, 동쪽 끝의 나무 계단
  const rail = (p, q) => { m.wall(p, q, F, F + 0.62, "nyCuRail", { blank: true }); m.wall(q, p, F, F + 0.62, "nyCuRail", { blank: true }); m.fence(p, q, F - 0.2, F + 1.1); if (m.lod) return; m.rod([...p, F + 0.95], [...q, F + 0.95], 0.06, RED, { sides: 6 }); m.rod([...p, F + 0.66], [...q, F + 0.66], 0.07, RED, { sides: 4 }); const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.4); for (let i = 0; i <= n; i++) { const [x, y] = mix(p, q, i / n); m.rod([x, y, F - 0.3], [x, y, F + 0.98], 0.06, RED, { sides: 4 }); } };
  if (near(m)) { rail(floor[0], floor[1]); rail(floor[2], floor[3]); rail(floor[3], floor[0]); rail(floor[1], [A, 1]); rail([A, 3.4], floor[2]); }
  for (let i = 0; i < 6 && !m.lod; i++) { const h = 0.12 + ((F - 0.12) * (5 - i)) / 6 + 0.1; m.deck(m.box(A + 0.2 + i * 0.36, 2.2, 0.42, 2.2, h - 0.12, h, RED), h); } if (!m.lod) for (const b of [1.05, 3.35]) { m.rod([A, b, F + 0.95], [A + 2.2, b, 1.2], 0.06, RED, { sides: 4 }); m.rod([A + 2.2, b, 0.12], [A + 2.2, b, 1.25], 0.07, RED, { sides: 4 }); }
  // 모래 마당
  if (near(m)) { put(m, -45, 5862, 3.2); court(m, -21, -11, 19, 7, "courtSand", { step: 2.7, lift: 0.12 }); }
  home(m, -37.8, 5848, 183.8, 15, 6.8);
  // 정문: 붉은 두리기둥이 높이 선 세 칸 맞배지붕, 서쪽에 낮은 곁채
  put(m, -63.5, 5932.6, 183.8); level(m, 0, 0, 0.05); hall(m, { w: 12, d: 5.2, nx: 3, ny: 2, foot: 0.12, tall: 4.7, bracket: 0.6, eave: 1.8, roof: "matbae", rise: 3.1, open: true, steps: [], apron: 0.9, r: 0.32, big: 0.8, wash: true }); plaque(m, "남산골한옥마을", -3, 4.2, 5.2); if (m.lod === 1) for (const a of [-6, -2, 2, 6]) for (const b of [-2.6, 2.6]) m.box(a, b, 0.6, 0.6, 0.1, 4.6, "nyCuRed"); wing(m, -73.4, 5932.6, 7.4, 5.4, 183.8, null, { tall: 2.7, foot: 0.3 });
  world(m, 22.7); fence(m, [[-77.2, 5932.3], [-87, 5931.4]], { high: 2.1, thick: 0.6, skin: "nyHoStone" }); fence(m, [[-56.8, 5932.4], [-50, 5929], [-31, 5926.4]], { high: 2.1, thick: 0.6, skin: "nyHoStone" });
}

// 옮겨 온 다섯 채의 한옥: 큰 모래 마당을 둘러싼 기와집과 돌담
export function namsangol(m) {
  const T = 4;
  // 대문과 서쪽 행랑, 북쪽의 뜰을 품은 집
  put(m, 22.7, 5860.2, -86); level(m, 0, 0, 0.1); hall(m, { w: 7, d: 3.6, nx: 3, ny: 1, foot: 0.15, tall: 3.4, bracket: 0.05, eave: 1, roof: "matbae", rise: 2.2, open: true, plain: true, steps: [], apron: 0.5, n: 6, big: 0.5 }); for (const s of [1, -1]) { const p = [s * 3.5, 0], q = [s * 1.3, 0]; m.wall(p, q, 0.15, 3, "nyHoLime"); m.wall(q, p, 0.15, 3, "nyHoLime"); m.solid(rect(Math.min(p[0], q[0]), -0.15, Math.max(p[0], q[0]), 0.15), 3); }
  home(m, 23.8, 5881, 90 + T, 26.8, 8); for (const a of [-8, 5]) chimney(m, a, 4.9);
  home(m, 28.5, 5917.2, 5.5, 27, 8.4); chimney(m, -6, 5.1); home(m, 38.4, 5911.4, 275.5, 20.5, 7.6); home(m, 26, 5905.6, 185.5, 17.5, 5.2, [1, 2, 3], { roof: "matbae" });
  // 동쪽의 긴 집과 두 뜰
  home(m, 65, 5908, 272.5, 28.4, 8.4); chimney(m, 5, 5.1); home(m, 55.2, 5911.2, 182.5, 13.5, 5.8); home(m, 55, 5904, 2.5, 13.5, 5.8); for (const y of [5897.3, 5917.6]) home(m, 51, y, 92.5, 7.6, 4.6, [1, 2, 3], { roof: "matbae" });
  // 제기동 재실: 큰 몸채와 가운데채, 서쪽의 긴 행랑이 이어진다
  home(m, 69.3, 5869.6, 274, 21.8, 11, [1, 2, 3], { tall: 3.3 }); chimney(m, -4, 6.4); home(m, 58.6, 5876.4, T, 15, 8.2, [1, 3], { tall: 3.1 }); home(m, 52.4, 5876.6, 94, 23.4, 4.9, [1, 2, 3], { roof: "matbae" }); home(m, 79.3, 5874.5, 274.6, 10.4, 6.6);
  // 남쪽: 가운데 합각이 앞으로 나온 집, 그 동쪽 집, 언덕 위의 집들
  home(m, 40.8, 5850.1, 180 + T, 15.8, 6.8); for (const a of [-5.4, 5]) chimney(m, a, 4.2); home(m, 42.2, 5844.6, 270 + T, 13.4, 8.2, [0, 1, 2, 3]); home(m, 72.6, 5846, 0, 17, 6.8); chimney(m, 4, 4.2); home(m, 68.4, 5850.6, 270, 11.6, 7);
  home(m, 68.7, 5824.8, 93.5, 17.6, 6.8); home(m, 74, 5831, 3.5, 11, 6.2, [1, 2]); home(m, 74, 5817.2, 183.5, 11, 7, [2, 3]); home(m, 21.2, 5839, 4.9, 11.8, 9.6); home(m, 40.7, 5833.2, 4.8, 9.8, 8.6);
  put(m, 54.3, 5828, 2.4); hall(m, { w: 3, d: 3, nx: 1, ny: 1, foot: 0.7, tall: 2.7, bracket: 0.05, eave: 1.1, rise: 1.9, lift: 0.35, open: true, plain: true, apron: 0.5, n: 6, big: 0.4 });
  // 북쪽 담을 따라 길게 휜 전시관과 뒤채, 동쪽 뒤채
  home(m, 42, 5933.4, 187, 40, 6.6); home(m, 26.4, 5942, 86, 14, 7.2); home(m, 6.4, 5943.1, 183, 9.8, 7.4); home(m, 75.5, 5908.6, 272, 12, 7.2); home(m, 80.9, 5916, 276, 11.8, 4, [1, 2, 3], { roof: "matbae" }); home(m, 11.3, 5852.6, T, 8.4, 4, [1, 2, 3], { roof: "matbae" });
  // 기와 얹은 돌담
  world(m, 28); const W = { high: 1.75, thick: 0.5, skin: "nyHoStone" }; for (const line of [[[23, 5867.6], [23, 5864.4]], [[23, 5856], [23.3, 5852], [32.8, 5852.4]], [[49, 5846], [48.8, 5856]], [[18.6, 5895.6], [23.4, 5897.2]], [[27, 5897.4], [44, 5898.6]], [[43.4, 5902], [43.7, 5924], [16, 5923.6], [15.6, 5914]], [[15.8, 5905.6], [16, 5902.6], [18, 5902.8]], [[84, 5924], [84.6, 5895], [86.6, 5862], [87, 5843], [82, 5838]], [[57, 5841], [64.6, 5840.6]], [[62.5, 5813], [62, 5834]]]) fence(m, line, W);
  if (!near(m)) return;
  // 모래 마당들
  for (const [x, y, t, w, d, step] of [[38.8, 5880, 4, 21, 33, 7], [57.7, 5866.6, 4, 11, 10, 5], [60, 5849.5, 0, 8, 14, 7], [26.5, 5911.2, 5.5, 14, 5.4, 7], [57, 5897, 2.5, 7.5, 7, 7], [56.5, 5917.8, 2.5, 7.5, 7, 7], [76.5, 5824, 3.5, 8, 7, 7]]) { put(m, x, y, t); court(m, -w / 2, -d / 2, w / 2, d / 2, "courtSand", { step }); }
  if (m.lod) return;
  // 장독대와 널뛰기, 그네 없이도 마당을 알아보게 하는 작은 것들
  put(m, 45, 5889, 4); level(m, 0, 0, 0.1); m.box(0, 0, 5, 3, -0.6, 0.35, "gidan", { roof: "paving" }); for (let i = 0; i < 10; i++) { const a = -1.9 + (i % 5) * 0.95, b = i < 5 ? 0.7 : -0.6, k = i < 5 ? 1 : 0.72; m.lathe(a, b, [[0.24 * k, 0.35], [0.42 * k, 0.35 + 0.5 * k], [0.3 * k, 0.35 + 0.92 * k], [0.34 * k, 0.35 + 0.96 * k], [0.02, 0.35 + 1.06 * k]], "nyHoJar", { n: 9, smooth: true }); }
  for (const [x, y] of [[38, 5890], [38.5, 5872], [57.5, 5868]]) { put(m, x, y, 0); m.pool(0, 0, 9, 0.4); }
}

// 남산국악당: 잔디 마당을 둘러싼 기와집들과, 시냇가의 여섯모 정자 청류정
export function gugakdang(m) {
  const big = { tall: 3.7, foot: 0.7, big: 0.7, rise: 3.4 };
  home(m, -41.4, 5807.4, 183.5, 18.5, 9.4, [1, 3], big); plaque(m, "서울남산국악당", -4.2, 3.2, 4.6); home(m, -31.4, 5800, 275.5, 19, 8, [2], big); home(m, -53.6, 5798.4, 95, 23.6, 6.8, [2, 3], { ...big, rise: 2.6 }); home(m, -52.5, 5780.4, 95, 16.6, 11.2, [1, 2, 3], big); home(m, -37.2, 5781.6, 184.7, 23, 10.4, [1, 2], big); home(m, -24.3, 5818.2, 274.5, 12.4, 7.8, [2, 3]);
  if (near(m)) { put(m, -42.6, 5795, 5); court(m, -7, -6, 7, 6.6, "lawn", { step: 7 }); }
  // 청류정
  put(m, -92.5, 5798, -6); level(m, 0, 0, 0.3); const at = (r, i) => [r * Math.cos((i * Math.PI) / 3), r * Math.sin((i * Math.PI) / 3)], six = (r) => Array.from({ length: 6 }, (_, i) => at(r, i)), F = 0.7;
  m.prism(six(3.6), -3, F, "gidan", "nyCuFloor"); m.solid(six(3.6), F); m.deck(six(3.6), F); m.lathe(0, 0, [[4.7, F + 3.15, "giwa"], [3.4, F + 3.9, "giwa"], [2, F + 4.9, "giwa"], [0.35, F + 6.5, "giwa"], [0.42, F + 6.8, "ridgeTile"], [0.12, F + 7.4, "ridgeTile"], [0.02, F + 7.7]], "giwa", { n: 6 }); if (!near(m)) return;
  m.lathe(0, 0, [[2.9, F + 3.25], [4.72, F + 3.02], [4.7, F + 3.16]], "rafter", { n: 6 }); m.ring(six(3.05), F + 2.6, F + 3.25, "danBeam", { blank: true }); m.ring(six(2.9).reverse(), F + 2.6, F + 3.25, "danBeam", { blank: true });
  for (let i = 0; i < 6; i++) { const [a, b] = at(3, i), q = at(3, i + 1); m.lathe(a, b, [[0.17, F], [0.16, F + 2.7]], "nyCuRed", { n: 8, smooth: true }); if (i !== 4) { m.wall([a, b], q, F, F + 0.55, "nyCuRail", { blank: true }); m.wall(q, [a, b], F, F + 0.55, "nyCuRail", { blank: true }); } } m.pool(0, 0, 6, 0.4);
}

// ── 노량진수산시장: 은빛 금속판이 벽을 타고 올라 지붕을 감싸는 길고 큰 집. 지붕에 주차장 우물과 옥상 마당, 태양광판이 있다 ──
// 지도의 자리는 실제보다 서쪽으로 서른 걸음쯤 어긋나 있어, 항공사진의 자리에 놓았다
export function noryangjin(m) {
  put(m, -4966.6, 932.1, 11.24); level(m, 30, -36, 0.1); const H = 22, P = "nyNjPanel", ring = [[-106, -29], [-32, -29], [-10, -33], [165, -33], [165, 26], [-2, 26], [-2, 30], [-106, 30]], box = (a0, b0, a1, b1, lo, hi, skin, roof = skin, more) => m.prism(rect(a0, b0, a1, b1), lo, hi, skin, roof, more);
  const wells = [[-80, -12, -64, 9, 13], [-57, -3, -6, 9, 15.5], [70, -10, 126, 11, 15.5], [134, -9, 155, 17, 10]], low = m.lod > 1;
  m.solid(ring, H); m.ring(ring, -4, 0, CONC, { blank: true }); m.ring(ring, 0, 6.6, "nyNjDock"); m.ring(ring, 6.6, H, P, { v: 6.6 }); m.ring(ring, H, H + 0.8, "nyNjShell", { blank: true });
  // 지붕과, 속이 빈 주차장 우물
  m.cap(ring, H, "nyNjRoof", { holes: low ? [] : wells.map((w) => rect(...w.slice(0, 4))) }); if (!low) for (const [a0, b0, a1, b1, f] of wells) { const r = rect(a0, b0, a1, b1); m.ring([...r].reverse(), f, H + 0.9, P, { v: f }); m.cap(r, f, "nyNjPark"); m.ring(r, H, H + 0.9, "nyNjShell", { blank: true }); }
  // 은빛 띠: 바깥벽에서 둥글게 꺾여 지붕을 덮는다. p는 밖에서 볼 때 왼쪽, q는 오른쪽
  const shell = (p, q, deep, lo = 6.9) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], on = (o, [i, h]) => [o[0] + n[0] * i, o[1] + n[1] * i, h], line = low ? [[-0.6, lo], [-0.6, H - 1], [1.6, H + 1.4], [deep, H + 1.4]] : [[-0.6, lo], [-0.6, H - 2.4], [-0.25, H - 0.9], [0.7, H + 0.5], [2.4, H + 1.4], [deep, H + 1.4]];
    sheet(m, line.map((k) => [on(p, k), on(q, k)]), "nyNjShell"); if (low) return;
    for (const o of [p, q]) { m.plate([[-0.6, lo], [0.05, lo], [0.05, H - 0.9], [-0.25, H - 0.9], [-0.6, H - 2.4]].map((k) => on(o, k)), "nyNjShell", { both: true }); m.plate([[-0.25, H - 0.9], [deep, H - 0.9], [deep, H + 1.4], [2.4, H + 1.4], [0.7, H + 0.5]].map((k) => on(o, k)), "nyNjShell", { both: true }); } m.plate([[p, H - 0.5], [q, H - 0.5], [q, H + 1.4], [p, H + 1.4]].map(([o, h]) => on(o, [deep, h])), "nyNjShell", { both: true });
  };
  shell([-106, 30], [-106, -29], 11, 0.2); shell([-3, 30], [-36, 30], 20); shell([68, 26], [34, 26], 14.5); shell([62, -33], [100, -33], 22); shell([118, -33], [127, -33], 22); shell([165, -33], [165, 26], 9); shell([-60, -29], [-46, -29], 14); shell([112, 26], [100, 26], 14.5);
  // 옥상 마당: 굽은 나무 마루와 화단, 가운데의 흰 승강기 집
  const deck = [[-4, -30], [10, -31.5], [44, -31], [52, -26], [57, -14], [57, 3], [50, 10], [32, 10.6], [32, 17], [-4, 17], [-5, 10], [-5, -6]]; m.prism(deck, H, H + 0.45, "nyNjShell", "nyNjDeck"); box(20, -15, 33, 3, H, H + 5.2, WHITEC, "ntsWhite"); box(4, -22, 14, -8, H, H + 3.4, "nyNjLouver", "nyNjLouver");
  // 남쪽 벽에 붙어 오르는 찻길과, 서쪽 끝의 낮은 하역장 지붕
  const R = [[-104, 0.4], [-80, 2.4], [-56, 4.6], [-33, 6.6]]; for (let i = 0; i < 3; i++) { const [a0, h0] = R[i], [a1, h1] = R[i + 1]; m.plate([[a0, -35.4, h0], [a1, -35.4, h1], [a1, -29, h1], [a0, -29, h0]], "nyNjPark"); m.wall([a0, -35.4], [a1, -35.4], -1, h0 + 1, WHITEC, { lowB: -1, highB: h1 + 1 }); m.wall([a1, -35.1], [a0, -35.1], h1, h1 + 1, WHITEC, { lowB: h0, highB: h0 + 1 }); m.plate([[a0, -35.4, h0 + 1], [a1, -35.4, h1 + 1], [a1, -35.1, h1 + 1], [a0, -35.1, h0 + 1]], WHITEC); m.solid(rect(a0, -35.4, a1, -29), h1); } const end = [[-33, -35.4], [-21, -35.4], [-12, -32.7], [-32, -29]]; m.prism(end, 5.8, 6.6, WHITEC, "nyNjPark", { under: WHITEC }); m.solid(end, 6.6); m.wall([-33, -35.4], [-21, -35.4], 6.6, 7.6, WHITEC); m.wall([-21, -35.4], [-12, -32.7], 6.6, 7.6, WHITEC); m.wall([-33, -35.4], [-33, -29], -1, 5.9, WHITEC); m.wall([-29.5, -29.55], [-15, -32.2], 6.65, 10.6, DARKGLASS); box(-117, -20, -106.6, 24, 4.6, 5.4, "nyNjLouver", "nyNjLouver", { under: WHITEC });
  if (low) return;
  for (let b = -19; b <= 23; b += 8.4) m.box(-116.2, b, 0.5, 0.5, 0, 4.6, WHITEC);
  // 태양광판 넉 줄과 기계들
  for (let i = 0; i < 4; i++) { const b = 12.4 + i * 4.2; m.plate([[-93, b, H + 0.7], [-39, b, H + 0.7], [-39, b + 3.4, H + 2], [-93, b + 3.4, H + 2]], "asanSolar"); if (near(m)) m.plate([[-39, b + 3.4, H + 2], [-93, b + 3.4, H + 2], [-93, b + 3.4, H], [-39, b + 3.4, H]].reverse(), "nyNjLouver"); }
  plant(m, H, [[-74, -21, 26, 8, 2.8, "nyNjLouver"], [-34, -17, 14, 8, 2.6, "nyNjLouver"], [84, 19, 22, 5, 2.4, "nyNjLouver"], [142, 21.5, 16, 5, 2.6, "nyNjLouver"], [110, -20, 10, 12, 3, "nyNjLouver"], [146, -20, 12, 8, 3.2, "nyNjLouver"], [16, 21.5, 26, 5, 2.2, "nyNjLouver"]]);
  // 어귀의 푸른 유리와 차양, 간판
  box(74, -34.6, 96, -32.9, 0, 6.5, "nyNjGlass"); awning(m, [73, -34.6], [97, -34.6], 4.6, 5, { thick: 1, skin: "nyNjBlue", under: WHITEC, posts: 4, r: 0.22, light: 0.5 }); box(-9, -33.7, 1, -32.9, 0, H - 1, "nyNjGlass", "nyNjShell");
  m.sign("노량진수산시장", 36, -33.25, 12.8, -90, 6.4, { ink: "#1D5E9E", glow: 1.5, most: 44 }); m.sign("노량진수산시장", 51, 26.85, 11.8, 90, 7, { ink: "#1D5E9E", glow: 1.5, most: 32 }); m.sign("노량진수산시장", 165.85, -3, 11.8, 0, 6.4, { ink: "#1D5E9E", glow: 1.5, most: 40 });
  if (m.lod) return;
  m.sign("NORYANGJIN FISH MARKET", 36, -33.2, 11, -90, 2, { ink: "#4A5A66", glow: 0.9, most: 36 }); m.sign("노량진수산시장", 85, -39.35, 4.85, -90, 1.3, { ink: "#F2F2EE", glow: 1.2, most: 12 });
  // 옥상 마당의 화단과 나무, 난간
  for (const [a0, b0, a1, b1, skin] of [[37, -22, 46, -19, "lawn"], [37, -15, 50, -12, "nyNdReed"], [37, -8, 52, -5, "lawn"], [37, -1, 50, 2, "nyNdReed"], [2, -29, 18, -25, "nyNdReed"], [0, 10, 14, 15.5, "lawn"], [-3, -4, 1, 7, "nyNdReed"]]) box(a0, b0, a1, b1, H + 0.45, H + 0.95, "nyNjDeck", skin); for (const [a, b] of [[42, -20.5], [44, -6.5], [8, -27], [4, 12.5], [11, 12.8], [48, 0.5]]) m.tree(a, b, 4.6, 0, H + 0.9);
  for (const [a, w] of [[20, 8], [120, 8], [146, 8]]) { box(a - w / 2, -34.7, a + w / 2, -33.05, 4.8, 5.2, "nyNjBlue", "nyNjBlue", { under: WHITEC }); m.pool(a, -37, 7, 0.4); }
  for (const [p, q] of [[[62, -33.7], [100, -33.7]], [[68, 26.7], [34, 26.7]], [[-3, 30.7], [-36, 30.7]], [[165.7, -33], [165.7, 26]], [[-106.7, 30], [-106.7, -29]]]) m.wash(p, q, 7.5, H - 1, "white", { power: 0.2 });
}

// ── 남산케이블카 회현 승강장: 베이지색 돌판 계단탑과 굽은 유리 채, 초록 지붕 아래로 트인 승강장 ──
export function cablecar(m) {
  put(m, -885.3, 5582.2, 31.46); level(m, 0, -5, 0.1); const S = "nyCcStone", box = (a0, b0, a1, b1, lo, hi, skin, roof = skin, more) => m.prism(rect(a0, b0, a1, b1), lo, hi, skin, roof, more), T = 18.2;
  const body = rect(-6, -2.4, 11, 15); m.solid(body, 10.6); m.ring(body, -12, 0, "nyCcBase", { blank: true });
  // 아래 세 층: 짙은 유리와 돌판 테두리, 그 위는 돌난간을 두른 승강장
  const low = rect(-0.8, -2.4, 11, 15); m.ring(low, 0, 3.7, "nyCcDoor"); m.ring(low, 3.7, 9.6, "nyCcGlass", { v: 3.7 }); for (const a of [-0.7, 10.3]) box(a, -2.75, a + 0.9, -1.9, 0, 9.6, S); const crown = rect(-0.8, -2.85, 11.3, 15.2); m.prism(crown, 9.6, 12, S, S, { under: S }); m.cap(crown, 9.62, S, { down: true });
  m.prism(rect(-0.8, 7.5, 11.2, 15.1), 12, 15.6, S, "ntsWhite"); box(-0.2, 7.2, 10.8, 7.48, 12, 18, "nyCcDark");
  // 계단탑과 세로 이름
  const tower = rect(-6, -3.2, -0.8, 5); m.solid(tower, T); m.ring(tower, -12, T, S, { blank: true }); m.cap(tower, T, "ntsWhite"); box(-6, 5, -0.8, 15, 0, 12.6, S, "nyCcRoof");
  // 굽은 유리 채
  const wing = [[-9, -1], [-6, -1.2], [-6, 13], [-12, 13], [-14, 6], [-13.4, 2.6], [-11.6, 0.1]]; m.solid(wing, 14); m.ring(wing, -14, 0, "nyCcBase", { blank: true }); m.ring(wing, 0, 13.6, "nyCcWing"); m.prism(inset(wing, -0.35), 13.6, 14.5, "nyCcTrim", "ntsWhite", { under: "nyCcTrim" });
  // 초록 지붕과 그것을 받친 굵은 기둥
  const top = [[-1.4, -4.4, 19.4], [12.3, -4.4, 19.4], [12.3, 10, 17.9], [-1.4, 10, 17.9]]; m.plate(top, "nyCcRoof"); m.plate(top.map(([a, b, h]) => [a, b, h - 0.35]).reverse(), "nyCcDark"); top.forEach((p, i) => { const q = top[(i + 1) % 4]; m.wall(p, q, p[2] - 0.35, p[2], "nyCcRoof", { lowB: q[2] - 0.35, highB: q[2], blank: true }); });
  for (const [a, b] of [[0, -2.2], [5.2, -2.2], [10.4, -2.2], [10.4, 3.4], [0, 3.4]]) box(a - 0.6, b - 0.5, a + 0.6, b + 0.5, 12, 18.5, S);
  if (m.lod > 1) return;
  // 어귀 위로 길게 내민 돌차양
  m.prism([[-5.6, -5.4], [-4.6, -6.3], [10.4, -6.3], [10.4, -2.4], [-5.6, -2.4]], 3.7, 4.75, S, S, { under: WHITEC }); box(-2.6, -5.6, -1.4, -4.4, 0, 3.7, "nyCcDark"); m.solid(rect(-2.6, -5.6, -1.4, -4.4), 3.7);
  for (const h of [4.9, 9, 13.1, 16.4]) box(-6.07, -3.27, -0.73, 5.05, h, h + 0.22, "nyCcBand");
  [["남", -4.15, 14.9, 2.2], ["산", -2.6, 14.5, 2.2], ["케", -3.4, 12.1, 3.3], ["이", -3.4, 10, 3.3], ["블", -3.4, 7.9, 3.3], ["카", -3.4, 5.8, 3.3]].forEach(([c, a, h, t]) => m.sign(c, a, -3.45, h, -90, t, { ink: "#2A4C96", glow: 1.4, most: 3.4 })); m.sign("NAM SAN CABLE CAR", 2.6, -6.42, 3.68, -90, 1.15, { ink: "#2A4C96", glow: 1.2, most: 13 });
  if (m.lod) return;
  // 검은 추와 승강장에 들어와 있는 차, 옥상 조명
  for (const [a, b] of [[2.2, -1.6], [3.4, -1.6], [7.6, -1.6]]) { box(a - 0.45, b - 1.3, a + 0.45, b + 0.4, 12.2, 13.5, "nyCcDark"); m.rod([a, b, 13.4], [a, b + 3, 16.4], 0.06, "nyCcDark", { sides: 4 }); }
  cabin(m, 1.9, 3, 16.6); for (const a of [-5, -3.4, -1.8]) m.lathe(a, -3.3, [[0.22, T + 0.3], [0.3, T + 0.62], [0.02, T + 0.72]], WHITEC, { n: 8 });
  for (const a of [-3.4]) m.wash([a - 2.4, -3.3], [a + 2.4, -3.3], 5, T, "warm", { power: 0.3 }); m.wash([0.6, 7.1], [10.6, 7.1], 12, 17.8, "warm", { power: 0.4 }); for (const a of [-3.5, 2.5, 8]) m.pool(a, -5, 6, 0.5);
}

// 케이블카 한 대. h는 줄의 높이, 차는 그 아래에 매달린다
const cabin = (m, a, b, h) => {
  const r = [[-1.35, -2.4], [-0.9, -2.9], [0.9, -2.9], [1.35, -2.4], [1.35, 2.4], [0.9, 2.9], [-0.9, 2.9], [-1.35, 2.4]].map(([x, y]) => [a + x, b + y]);
  m.prism(r, h - 6.1, h - 5.2, "nyCcCar", "nyCcCar", { under: "nyCcDark" }); m.ring(r, h - 5.2, h - 3.7, "nyCcPane"); m.prism(inset(r, -0.05), h - 3.7, h - 3.3, "nyCcCar", WHITEC, { under: WHITEC });
  if (m.lod < 2) { m.rod([a, b, h - 3.4], [a, b, h + 0.1], 0.13, "nyCcDark", { sides: 5 }); m.box(a, b, 0.4, 2.6, h - 0.1, h + 0.25, "nyCcDark"); }
};

// 케이블카 줄: 회현 승강장에서 남산 위의 승강장까지. a는 산으로 오르는 쪽
export function cablerope(m) {
  put(m, -736.85, 5347.45, -58.72); const g = m.base, L = 275.7, P = L * 0.3, from = 66 + 16.6 - g, mid = 177 + 27 - g, to = 227.5 + 10 - g; // 두 승강장과 철탑 머리의 높이
  const at = (a) => { const [p, q, hp, hq, sag] = a < P ? [-L, P, from, mid, 8] : [P, L, mid, to, 2.5], t = (a - p) / (q - p); return hp + (hq - hp) * t - 4 * sag * t * (1 - t); }, n = m.lod > 1 ? 4 : 10;
  for (const b of [-3, 3]) for (const [p, q, k] of [[-L, P, n], [P, L, n / 2]]) for (let i = 0; i < k; i++) { const a = p + ((q - p) * i) / k, c = p + ((q - p) * (i + 1)) / k; m.rod([a, b, at(a)], [c, b, at(c)], 0.05, "nyCcDark", { sides: 3 }); if (!m.lod) m.rod([a, b + 0.35, at(a) - 0.7], [c, b + 0.35, at(c) - 0.7], 0.03, "nyCcDark", { sides: 3 }); }
  // 산허리의 철탑
  const foot = m.foot(P, 0) - 1; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.rod([P + x * 2.2, y * 2.2, foot], [P + x * 0.7, y * 0.9, mid - 0.4], 0.22, "nyCcMast", { sides: 4, thin: 0.16 }); m.box(P, 0, 1.2, 8.4, mid - 0.7, mid - 0.15, "nyCcMast"); if (m.lod < 2) for (let i = 0; i < 6; i++) { const t = i / 6, u = (i + 1) / 6, w = (k) => 2.2 - 1.5 * k, d = (k) => 2.2 - 1.3 * k, h = (k) => foot + (mid - 0.4 - foot) * k; for (const y of [-1, 1]) m.rod([P + w(t) * (i % 2 ? 1 : -1), y * d(t), h(t)], [P + w(u) * (i % 2 ? -1 : 1), y * d(u), h(u)], 0.09, "nyCcMast", { sides: 3 }); for (const x of [-1, 1]) m.rod([P + x * w(t), d(t) * (i % 2 ? 1 : -1), h(t)], [P + x * w(u), d(u) * (i % 2 ? -1 : 1), h(u)], 0.09, "nyCcMast", { sides: 3 }); }
  // 오르는 차와 내려오는 차. 차의 긴 쪽이 줄을 따른다
  for (const [a, b] of [[-L * 0.5, 3], [L * 0.5, -3]]) { const t = (-58.72 * Math.PI) / 180, x = -736.85 + a * Math.cos(t) - b * Math.sin(t), y = 5347.45 + a * Math.sin(t) + b * Math.cos(t); put(m, x, y, -58.72 + 90); m.base = g; cabin(m, 0, 0, at(a)); put(m, -736.85, 5347.45, -58.72); }
}
