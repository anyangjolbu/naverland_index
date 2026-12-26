// 구로와 가산, 영등포, 보라매의 큰 건물: 넷마블 지타워, 롯데시티호텔 구로, 고려대 구로병원, NC 신구로점,
// 현대아울렛 가산점, 마리오아울렛 1·2·3관, 금천구청, 코레일유통 본사, 전문건설회관, 현대지식산업센터, 대성 D-POLIS
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { rect } from "./tour-mason.js?v=20261227bangbae1";
import { awning, helipad, inset, plant, sheet, WHITE } from "./tour-site-kit.js?v=20261227bangbae1";
import { court, put } from "./tour-site-hanok.js?v=20261227bangbae1";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae1";

const near = (m) => m.lod < 2, SILVER = paint("#BFC4C5", MADE.metal), FIN = paint("#B4BCBE", MADE.metal), CHALK = paint("#D3D2CE", MADE.metal), CRIMSON = paint("#8E2F35", 0.06), BROWN = paint("#2F2721", MADE.metal), PALE = paint("#A7ADAF", MADE.metal);
const level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다
// 지붕보다 솟은 가림벽: 앞면은 p에서 q까지, 두께만큼 안쪽에 뒷면과 윗면이 있다. 위쪽 줄은 hp에서 hq로 기울 수 있다
function screen(m, p, q, low, roof, hp, hq, thick, skin, back = "guPanel") {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(-(q[1] - p[1]) / l) * thick, ((q[0] - p[0]) / l) * thick], r = [p[0] + n[0], p[1] + n[1]], s = [q[0] + n[0], q[1] + n[1]];
  m.wall(p, q, low, hp, skin, { highB: hq }); if (!near(m)) return;
  m.wall(s, r, roof, hq, back, { highB: hp }); m.plate([[...p, hp], [...q, hq], [...s, hq], [...r, hp]], SILVER); m.wall(r, p, roof - 3, hp, back); m.wall(q, s, roof - 3, hq, back);
}

// ── 넷마블 지타워: 흰 세로살을 두른 두 겹 판 사이로 꺾인 유리 골이 지나가는 탑, 앞에는 흰 테를 두른 긴 유리 기단 ──
export function netmarble(m) {
  put(m, -8719.6, -2916.5, 190.13, 60, 50); level(m, 8, -36); const F = "guFin", G = "guSky", B = "guBand", P = "guPanel", roof = 178, top = 186, A = 33, D = 20.7, t = 1.4;
  const body = rect(-A + t, -D + t, A - t, D - t); m.ring(body, 0, roof, G); m.cap(body, roof, "roof"); m.solid(rect(-A, -D, A, D), roof); m.ring(rect(-A, -D, A, D), -8, 0, P);
  for (const s of [1, -1]) { // 남쪽과 동쪽은 북쪽과 서쪽을 반 바퀴 돌린 꼴이다
    const at = (a, b) => [a * s, b * s], low = s > 0 ? 20 : 0, edge = [[7.5, low], [-8, 116], [-1.5, top]], x = (h) => { const [p, q] = h < 116 ? [edge[0], edge[1]] : [edge[1], edge[2]]; return p[0] + ((q[0] - p[0]) * (h - p[1])) / (q[1] - p[1]); };
    screen(m, at(-A, -D), at(-14.5, -D), 0, roof, top - 8.6, top - 0.6, t, F); m.plate([[...at(7.5, -D), low], [...at(A, -D), low], [...at(A, -D), top], [...at(-1.5, -D), top], [...at(-8, -D), 116]], F);
    screen(m, at(A, -D), at(A, -4.2), 0, roof, top, top - 0.8, t, F); screen(m, at(A, 4.3), at(A, D), 0, roof, top - 3, top - 4, t, B);
    if (!near(m)) continue;
    m.wall(at(A, -D + t), at(-1.5, -D + t), roof, top, P); m.plate([[...at(-1.5, -D), top], [...at(A, -D), top], [...at(A, -D + t), top], [...at(-1.5, -D + t), top]], SILVER);
    // 꺾인 흰 테두리: 유리 골 쪽의 옆면과 앞면의 띠
    for (let i = 0; i < 2; i++) { const [p, q] = [edge[i], edge[i + 1]]; m.plate([[...at(p[0], -D), p[1]], [...at(q[0], -D), q[1]], [...at(q[0], -D + t), q[1]], [...at(p[0], -D + t), p[1]]], SILVER); m.plate([[...at(p[0], -D - 0.12), p[1]], [...at(p[0] + 0.9, -D - 0.12), p[1]], [...at(q[0] + 0.9, -D - 0.12), q[1]], [...at(q[0], -D - 0.12), q[1]]], SILVER); }
    m.wall(at(-14.5, -D), at(-14.5, -D + t), 0, top - 0.6, SILVER); m.wall(at(A, -4.2), at(A - t, -4.2), 0, top - 0.8, SILVER); m.wall(at(A - t, 4.3), at(A, 4.3), 0, top - 3, SILVER);
    // 앞으로 나온 세로살
    const fin = (p, d, h0, h1) => { const [x0, y0] = p, [u, v] = d, o = [v * 0.42, -u * 0.42], q = [x0 + u * 0.34, y0 + v * 0.34], c = [x0 + o[0], y0 + o[1]], e = [q[0] + o[0], q[1] + o[1]]; m.wall(at(...c), at(...e), h0, h1, FIN); m.wall(at(...p), at(...c), h0, h1, FIN); m.wall(at(...e), at(...q), h0, h1, FIN); };
    if (!m.lod) { for (let i = 0; i <= 6; i++) { const a = -A + 0.1 + i * 2.64; fin([a, -D], [1, 0], 0, top - 8.6 + (8 * (a + A)) / 18.5); } for (let i = 0; i < 15; i++) { const a = A - 0.44 - i * 2.64, h0 = a < 7.5 ? 20 + ((7.5 - a) * 96) / 15.5 : low, h1 = a < -1.5 ? 116 + ((a + 8) * 70) / 6.5 : top; if (h1 > h0) fin([a, -D], [1, 0], h0, h1); } for (let i = 0; i < 7; i++) fin([A, -D + 0.1 + i * 2.64], [0, 1], 0, top - 0.4); }
    // 가운데 기계층의 루버 띠와 서쪽 골의 회색 판
    m.wall(at(-A, -D - 0.08), at(-14.5, -D - 0.08), 88.6, 95, "guVent"); m.wall(at(x(92) + 0.9, -D - 0.08), at(A + 0.08, -D - 0.08), 88.6, 95, "guVent"); m.wall(at(A + 0.08, -D - 0.08), at(A + 0.08, -4.2), 88.6, 95, "guVent"); m.wall(at(A + 0.08, 4.3), at(A + 0.08, D), 88.6, 95, "guVent");
    m.wall(at(A - t + 0.08, -4.2), at(A - t + 0.08, 4.3), 20, 88.6, P); m.wall(at(A - t + 0.08, -4.2), at(A - t + 0.08, 4.3), 88.6, 95, "guVent"); m.wall(at(A - t + 0.08, -4.2), at(A - t + 0.08, 4.3), 104, 121, "guVent");
  }
  // 기단: 흰 테 안의 유리 상자가 탑의 앞을 지나 서쪽 길까지 뻗고, 그 뒤는 옥상 정원이다
  const f = -28, w = 60, H = 22.6, L = 9, X = [[-31, f], [w, f], [38.6, 14], [34, 21], [-31, 21]], S = [[-36, 20.8], [34, 20.8], [21, 34], [21, 47], [-36, 47]];
  m.wall([-32, f + 4], [44, f + 4], 0, L, "guHall"); m.wall([44, f + 4], [44, 3], 0, L, "guHall"); m.wall([-32, -D], [-32, f + 4], 0, L, "guHall");
  m.plate([[-30.4, f, L], [w, f, L], [w, f, H], [-27.4, f, H]], "guPodium"); m.wall([w, f], [38.6, 14], L, H, "guPodium"); m.wall([38.6, 14], [34, 21], -8, H, P); m.cap([[-27.4, f], [w, f], [38.6, 14], [34, 21], [A, 21], [A, -D], [-27.4, -D]], H - 1, "guDeck"); m.solid(X, H - 1); m.deck(X, H - 1);
  m.ring(S, -10, 20, "guGarden", (i) => (i ? {} : null)); m.cap(S, 20, "guDeck"); m.solid(S, 20); m.deck(S, 20);
  if (!near(m)) return;
  m.cap(X, L, WHITE, { down: true, dim: 0.35 }); m.wall([-30.4, -D], [-30.4, f], L, H, P, { lowB: L });
  // 흰 테: 위와 아래의 띠, 비스듬한 왼쪽 다리, 두꺼운 오른쪽 끝
  const e = f - 1.1, band = (a0, a1, h0, h1, b0 = e, b1 = f + 0.6) => m.prism([[a0, b0], [a1, b0], [a1, b1], [a0, b1]], h0, h1, SILVER, SILVER, { under: SILVER });
  band(-27.4, w + 0.6, H - 1.3, H + 0.5); band(-30.7, w + 0.6, L - 1, L + 0.5);
  m.plate([[-34.2, e, -1], [-32.2, e, -1], [-26, e, H + 0.5], [-28, e, H + 0.5]], SILVER); m.plate([[-34.2, f + 0.6, -1], [-34.2, e, -1], [-28, e, H + 0.5], [-28, f + 0.6, H + 0.5]], SILVER); m.plate([[-32.2, e, -1], [-32.2, f + 0.6, -1], [-26, f + 0.6, H + 0.5], [-26, e, H + 0.5]], SILVER);
  m.prism([[w - 1.6, e], [w + 1, e], [w - 3.6, f + 8], [w - 6, f + 8]], L - 1, H + 0.5, P, SILVER, { under: SILVER });
  m.wall([38.6, 14], [w - 3.6, f + 8], H - 1, H + 0.3, P); for (const [p, q] of [[[w - 3.7, f + 8.1], [38.8, 14]]]) m.wall(p, q, H - 1.4, H + 0.3, SILVER);
  for (const a of [47, 55]) m.column(a, f + 2, 0.55, -2, L, PALE); for (const [a, b] of [[50, -10], [45, 0]]) m.column(a, b, 0.55, -2, L, PALE);
  // 서쪽으로 오르는 큰 계단
  const n = m.lod ? 6 : 20; for (let i = 0; i < n; i++) { const a0 = 26 + (22 * i) / n, h = (8 * (i + 1)) / n, r = rect(a0, f - 7, 48, f - 1.2); m.wall([a0, f - 1.2], [a0, f - 7], (8 * i) / n, h, "gidan"); m.cap(rect(a0, f - 7, a0 + 22 / n, f - 1.2), h, "gidan"); if (!m.lod) m.deck(r, h); }
  m.cap(rect(48, f - 7, 58, f - 1.2), 8, "gidan"); m.deck(rect(48, f - 7, 58, f - 1.2), 8); m.wall([26, f - 7], [48, f - 7], -2, 0.1, P, { highB: 8 }); m.wall([48, f - 7], [58, f - 7], -4, 8, P); m.wall([58, f - 7], [58, f - 1.2], -4, 8, P);
  m.fence([32, f - 7], [58, f - 7], -99, 9); m.fence([58, f - 7], [58, f - 1.2], -99, 9);
  for (const b of [f - 6.9, f - 1.4]) m.rod([26, b, 1.1], [48, b, 9.1], 0.06, PALE, { sides: 4 });
  // 옥상 정원과 남쪽으로 내려가는 야외 계단
  for (let i = 0; i < (m.lod ? 3 : 7); i++) { const k = m.lod ? 3 : 7, b0 = 47 + (15 * i) / k, b1 = 47 + (15 * (i + 1)) / k, h = 20 - (11 * (i + 1)) / k; m.wall([18 - i * 0.6, b0], [-34, b0], h, h + 11 / k, "guGarden"); m.cap(rect(-34, b0, 18 - i * 0.6, b1), h, "guDeck"); m.deck(rect(-34, b0, 18 - i * 0.6, b1), h); m.wall([18 - i * 0.6, b0], [18 - i * 0.6, b1], -8, h, "guGarden"); m.wall([-34, b1], [-34, b0], -8, h, "guGarden"); }
  m.wall([14, 62], [-34, 62], -8, 9, "guGarden"); m.cap([[-34, 23], [-14, 23], [-10, 34], [-16, 45], [-34, 45]], 20.12, "lawn"); m.cap([[41, -14], [49, -14], [42, 0], [37, 8], [36, -4]], H - 0.88, "lawn"); m.cap([[-2, 24], [12, 25], [10, 36], [0, 42], [-6, 34]], 20.12, "lawn");
  for (const [a, b, h, tall] of [[-26, 28, 20, 6], [-18, 38, 20, 5], [-29, 42, 20, 6], [4, 30, 20, 5.5], [42, -8, H - 1, 5], [40, 2, H - 1, 5], [50, -22, H - 1, 4]]) m.tree(a, b, tall, 4, h);
  for (const [a, b] of [[37, -20], [44, -23]]) awning(m, [a - 2.5, b + 2], [a + 2.5, b + 2], 4, H + 1.8, { thick: 0.2, skin: WHITE });
  for (const s of [inset(S, 0.2)]) m.ring(s.slice(1), 20, 21.1, "clear", (i) => (i < 2 ? {} : null));
  // 광장, 옥상, 글자와 불빛
  court(m, -33, -46, 26, f + 4, "guPlaza"); court(m, 26, -46, 58, f - 7, "guPlaza"); m.wall([-6, f + 3.9], [6, f + 3.9], 0, 4.2, "door", { v: 0 });
  plant(m, roof, [[17, 1, 24, 14, 10.4, "guVent"], [-12, 2, 22, 12, 5, "guVent"]]); m.rod([4, 0, roof], [4, 0, roof + 14], 0.12, WHITE, { sides: 4 });
  m.sign("netmarble", 14.5, -D - 0.2, top - 11.4, -90, 8.6, { ink: "#F1F3F2", glow: 3, most: 30, out: 0.4 }); m.sign("netmarble", 9, f - 1.2, L - 0.9, -90, 1.2, { ink: "#F1F3F2", glow: 2.4, most: 12 }); m.sign("G-TOWER", -20, f + 3.9, 5, -90, 1.1, { ink: "#F1F3F2", glow: 2.2, most: 10 });
  if (!m.lod) { for (const a of [-24, -10, 4, 18]) m.pool(a, f - 1, 9, 0.8); m.pool(50, f + 6, 9, 0.7); }
  m.line([-27, e, H + 0.6], [w, e, H + 0.6], "white", { power: 0.35, size: 0.12 }); for (const [a, b] of [[A, -D], [-A, D], [A, D], [-14.5, -D]]) m.spot([a, b, top + 0.6], "red", { size: 2.2, blink: 2.4 });
}

// 층층이 앞뒤로 어긋난 낮은 건물: list [[아래, 위, 겉감, 안으로 m], ...]. 튀어나온 층의 밑면은 어두운 천장이다
function tiers(m, ring, list, under = WHITE) {
  list.forEach(([h0, h1, skin, d = 0], i) => { const r = d ? inset(ring, d) : ring; m.ring(r, h0, h1, skin); if (!near(m)) return; const low = list[i - 1], high = list[i + 1]; if (low && (low[3] || 0) > d + 0.05) m.cap(r, h0, under, { down: true, dim: 0.3 }); if (high && (high[3] || 0) > d + 0.05) m.cap(r, h1, "roof"); });
}

// ── 롯데시티호텔 구로(지밸리비즈플라자): 흰 기둥 사이로 창이 늘어선 호텔 판, 뒤의 유리 사무 탑 둘, 짙은 돌띠를 두른 기단과 모퉁이 건물 ──
export function lotteguro(m) {
  put(m, -8607, -2374.2, -121.56, 90, 40); level(m, -20, -22); const R = "guLotRoom", W = "guLotWhite", T = "guLotDark", G = "guLotGlass", B = "guLotBand", H = "guHall";
  const P = [[4.8, 19.1], [-48.5, 19.6], [-59.6, 18.5], [-61.2, 13.2], [-61.5, 2.8], [-40.9, -12.5], [-33.3, -18.1], [-2.3, -17.6]], Q = [[12.6, -29.3], [28, -41.1], [35.6, -40.9], [35.6, -7.7], [52.8, -6.5], [53, 45], [35, 42], [12.8, 43.9], [4.8, 19.1], [-2.3, -17.6]];
  for (const [r, top] of [[P, 18], [Q, 14.5]]) { m.ring(r, -8, 0, T); tiers(m, r, [[0, 5, H, 1.6], [5, 8.6, T], [8.6, top - 4, H, 0.5], [top - 4, top, T]]); m.cap(r, top - 1, "guDeck"); m.solid(r, top - 1); m.deck(r, top - 1); if (near(m)) m.ring([...r].reverse(), top - 1, top, T); }
  // 호텔: 높은 판과 한 단 낮은 북동쪽 끝
  const X = [-39, 2, -3, 19.5], up = 85, lo = 70, main = rect(...X), end = rect(-51, 4.6, -39, 19.5), z = 17;
  m.wall(main[0], main[1], z, up, R); m.wall(main[2], main[3], z, up, R); m.wall(main[1], main[2], z, up, W); m.wall(main[3], main[0], z, up, W); m.cap(main, up, "roof"); m.solid(main, up);
  m.wall(end[0], end[1], z, lo, "guLotSmall"); m.wall(end[2], end[3], z, lo, "guLotSmall"); m.wall(end[3], end[0], z, lo, "guLotFin"); m.cap(end, lo, "roof"); m.solid(end, lo);
  // 사무 탑 둘: 북서쪽 끝은 흰 세로살, 옆은 유리와 흰 띠
  const O1 = rect(12.6, -20, 35.6, 28), O2 = rect(35.6, -2, 52.6, 44), h1 = 88, h2 = 90; mass2(m, O1, h1, ["guLotFin", B, G, G]); mass2(m, O2, h2, ["guLotFin", B, G, G]);
  // 모퉁이 건물
  const C = [[-59.2, -41.5], [-35.1, -41.9], [-33.4, -26.4], [-44.9, -17.6], [-59.2, -7.2]], peak = [17, 14, 13.4, 13.4, 14]; m.ring(C, -8, 0, T); tiers(m, C, [[0, 4.6, H, 1.2], [4.6, 5.6, T, 0.2], [5.6, 11.4, "guLotTeal", 0.5]]); const c = inset(C, -0.5); c.forEach((p, i) => { const j = (i + 1) % 5; m.wall(p, c[j], 11.4, peak[i], T, { highB: peak[j] }); }); m.cap(C, 13, "lawn"); m.solid(C, 13);
  if (!near(m)) return;
  m.cap(c, 11.4, T, { down: true, dim: 0.3 }); const ci = inset(C, 0.4); c.forEach((p, i) => { const j = (i + 1) % 5; m.plate([[...p, peak[i]], [...c[j], peak[j]], [...ci[j], peak[j]], [...ci[i], peak[i]]], T); m.wall(ci[j], ci[i], 12.9, peak[j], T, { highB: peak[i] }); });
  // 흰 기둥: 아래로 가면서 한 번씩 꺾인다. 꼭대기는 하늘이 보이는 열린 틀
  const post = (a, b, h0, h1, a1 = a) => { m.plate([[a - 0.72, b - 0.4, h0], [a + 0.72, b - 0.4, h0], [a1 + 0.72, b - 0.4, h1], [a1 - 0.72, b - 0.4, h1]], CHALK); if (!m.lod) { m.plate([[a - 0.72, b, h0], [a - 0.72, b - 0.4, h0], [a1 - 0.72, b - 0.4, h1], [a1 - 0.72, b, h1]], CHALK); m.plate([[a + 0.72, b - 0.4, h0], [a + 0.72, b, h0], [a1 + 0.72, b, h1], [a1 + 0.72, b - 0.4, h1]], CHALK); } };
  for (let i = 0; i <= 10; i++) { const a = X[0] + 0.72 + (i * 34.56) / 10, k = i < 10 && i ? 44 - i * 2.1 : 0; if (k && !m.lod) { post(a + 1.1, 2, z, k - 5); post(a + 1.1, 2, k - 5, k, a); post(a, 2, k, up); } else post(a, 2, z, up); m.box(a, 2.2, 1.44, 1.2, up, up + 4, CHALK); }
  m.box(-21, 2.2, 36, 1.2, up + 4, up + 5, CHALK, { under: CHALK }); m.box(-38.6, 6, 0.8, 8.8, up, up + 5, CHALK); m.box(-3.4, 6, 0.8, 8.8, up, up + 5, CHALK); m.box(-38.7, 1.6, 0.6, 1, up + 5, up + 9, CHALK); m.box(-21, 10.6, 28, 9, up, up + 3.4, "louver", { roof: "roof" });
  m.ring(end, lo, lo + 1.4, W); m.ring([...end].reverse(), lo, lo + 1.4, W); m.ring(inset(rect(-51, 2, -3, 19.5), -0.3), z, z + 3.4, T);
  for (const [r, h] of [[O1, h1], [O2, h2]]) { const [[a0, b0], [a1], , [, b1]] = r, n = Math.round((a1 - a0) / 3.3); for (let i = 0; i <= n; i++) m.box(a0 + 0.35 + (i * (a1 - a0 - 0.7)) / n, b0 - 0.35, 0.7, 0.9, 13, h + 1.6, CHALK); m.box(a1 - 0.3, b1, 0.8, 0.9, 13, h + 1.6, CHALK); m.box(a0 + 0.3, b1, 0.8, 0.9, 13, h + 1.6, CHALK); m.box((a0 + a1) / 2, b0 - 0.35, a1 - a0, 0.8, h + 0.6, h + 1.6, CHALK); }
  plant(m, h1 - 1, [[24, 8, 14, 30, 4.4, "louver"]]); plant(m, h2 - 1, [[44, 22, 9, 26, 4, "louver"]]); helipad(m, 27, -12, h1 + 0.4, 5, CHALK);
  // 테라스와 모퉁이 건물 옥상의 살, 걸개 화면, 들머리
  for (let i = 0; i < 5; i++) m.box(-34 + i * 6, -11, 3.4, 3.4, z + 2.6, z + 2.8, CHALK, { under: CHALK }); if (!m.lod) for (let i = 0; i < 5; i++) m.rod([-34 + i * 6, -11, z], [-34 + i * 6, -11, z + 2.6], 0.08, SILVER);
  for (let i = 0; i < 6; i++) m.box(-52 + i * 1.6, -24, 0.3, 11, 14.6, 14.9, SILVER); for (const [a, b] of [[-52, -29], [-44, -29], [-44, -19], [-52, -19]]) m.box(a, b, 0.3, 0.3, 13, 14.6, SILVER);
  m.wall([14, -31.1], [20, -35.7], 6, 13.6, "led"); m.wall([-61.55, 13], [-61.8, 3], 1, 4.6, "door", { v: 0 }); awning(m, [-61.3, 16], [-61.5, 2.8], 5, 5.4, { skin: CHALK, posts: 3, r: 0.4, light: 1 });
  m.sign("LOTTE City Hotels", -26, 1.6, up + 1, -90, 3.4, { ink: "#F4F2EC", glow: 3.2, most: 24, out: 0.2 }); m.sign("LOTTE City Hotels", -61.4, 8.6, 6.2, 180, 1.5, { ink: "#F4F2EC", glow: 3, most: 12, out: 0.4 }); m.sign("G-Valley BIZ PLAZA", -47, -42.3, 11.9, -90, 1.1, { ink: "#F4F2EC", glow: 2.6, most: 14, out: 0.2 }); m.sign("G-Valley BIZ PLAZA", -59.8, -25, 11.9, 180, 1.1, { ink: "#F4F2EC", glow: 2.6, most: 14, out: 0.2 });
  if (!m.lod) { for (const [a, b] of [[-61, -30], [-61, -14], [-46, -44], [-14, -20], [6, -26], [32, -43]]) m.pool(a, b, 8, 0.7); for (const [a, b, t] of [[-56, -30, 4], [-24, -14, 4], [-8, -14, 4]]) m.tree(a, b, t, 4, a < -50 ? 13 : z); }
  m.wash([X[0], 1.5], [X[2], 1.5], z + 2, up, "warm", { power: 0.16 }); m.spot([-38.7, 1.6, up + 9.4], "red", { size: 2, blink: 2.4 }); m.spot([44, 0, h2 + 2], "red", { size: 2, blink: 2.4 });
}
// 벽마다 겉감이 다른 탑
const mass2 = (m, ring, h, skins) => { ring.forEach((p, i) => m.wall(p, ring[(i + 1) % 4], 0, h, skins[i])); m.cap(ring, h - (near(m) ? 1 : 0), "roof"); if (near(m)) ring.forEach((p, i) => m.wall(ring[(i + 1) % 4], p, h - 1, h, "guPanel")); m.solid(ring, h); };

const upright = (m, text, a, b, h, face, tall, more) => [...text].forEach((c, i) => m.sign(c, a, b, h - (i + 1) * tall * 1.2, face, tall, { most: tall * 1.3, ...more })); // 위에서 아래로 쓴 글
// 고려대의 붉은 방패 무늬: 벽의 [a, b] 자리에, along은 벽을 따라 오른쪽으로 가는 방향
const shield = (m, a, b, h, tall, [u, v]) => m.plate([[0, 0], [0.42, 0.32], [0.42, 1], [-0.42, 1], [-0.42, 0.32]].map(([s, t]) => [a + u * s * tall, b + v * s * tall, h + t * tall]), CRIMSON);

// ── 고려대 구로병원: 긴 신관과 본관이 나란히 서고, 본관 끝에는 초록 유리 탑. 앞에는 흰 차양을 길게 두른 기단, 북쪽에는 흰 살을 두른 미래관 ──
export function guhospital(m) {
  put(m, -9652.5, -1568.9, -79.25, 90, 80); level(m, -30, -52); const B = "guKuBand", G = "guKuGlass", W = "guKuWin", V = "guKuGreen", P = "guKuBase", low = 12.6;
  const body = [[-63.4, -40.8], [44.4, -40.8], [44.4, 4.5], [31.8, 4.5], [31.8, 51.9], [-2.6, 51.7], [-2.7, 41.4], [-36.1, 40.9], [-40.6, 47.9], [-54.1, 47.2], [-54.4, 42.7], [-63.4, 42.7]];
  m.ring(body, -8, 0, "guKuPanel"); m.ring(body, 0, low, P, (i) => (i ? {} : { skin: "guHall" })); m.cap(body, low, "guDeck"); m.solid(body, low);
  // 신관
  const n = rect(-62.8, -36, -35, 44), N = 41; m.wall(n[0], n[1], low, N, G); m.wall(n[1], n[2], low, N, B); m.wall(n[2], n[3], low, N, B); m.wall(n[3], n[0], low, N, B); m.cap(n, N, "guKuRoof"); m.solid(n, N);
  m.prism(rect(-56, -18, -45, 14), N, N + 6.4, "guKuPanel", "roof"); m.prism(rect(-62.9, 24, -39, 44.1), low, N + 4, G, "guDeck"); m.prism(rect(-52, 26, -42, 40), N + 4, N + 8.4, "guKuPanel", "roof");
  // 본관과 초록 유리 탑
  const s = rect(-1.5, -28, 13, 48), T = 37.6, t = rect(-5, -42.2, 11, -28), top = 43.5; m.ring(s, low, T, W); m.cap(s, T, "guDeck"); m.solid(s, T); m.ring(t, 0, top, V); m.cap(t, top - (near(m) ? 1 : 0), "guDeck"); m.solid(t, top); m.prism(rect(-4, 10, 4, 22), low, T + 5.6, "guKuPanel", "roof");
  // 남쪽의 낮은 날개들
  for (const [r, h, k] of [[[[44.3, -34], [85.9, -33.8], [85.8, -7.7], [55, -7.6], [55.1, 34], [37, 34], [37, 4.5], [44.4, 4.5]], 19, "guKuBlue"], [rect(30, 5, 37, 34), 8, "roof"]]) { m.ring(r, -8, 0, "guKuPanel"); m.ring(r, 0, h, "guKuLow"); m.cap(r, h - (near(m) ? 0.8 : 0), k); m.solid(r, h); }
  // 미래관
  const M = [[-114, -10], [-89, -10], [-89, 32], [-94, 32], [-94, 78], [-104, 78], [-104, 50], [-114, 50]], H = 30, K = 20.5; m.ring(M, -8, 0, "guKuPanel"); m.ring(M, 0, K, "guPodium"); m.ring(near(m) ? inset(M, -0.7) : M, K, H, "guKuFin"); m.cap(M, near(m) ? H - 1.6 : H, "guDeck"); m.solid(M, H);
  if (!near(m)) { m.sign("고려대학교 구로병원", -50, -18.2, N + 1.6, -90, 3.2, { ink: "#4A3033", glow: 2.8, most: 30 }); return; }
  // 신관의 테: 모서리 회색 기둥과 옥상 난간, 북쪽 벽 끝의 세로로 난 작은 창
  m.wall([-62.86, 24], [-62.86, -36], N - 1.4, N + 0.9, "guKuPanel"); m.ring(inset(n, 0.4).reverse(), N - 0.6, N + 0.9, "guKuPanel"); m.box(-49, -36.4, 28.6, 1.6, N - 1.2, N + 1, "guKuPanel"); for (const a of [-62.2, -36]) m.box(a, -36.5, 2.4, 2, low, N, "guKuPanel"); m.wall([-62.9, -24.6], [-62.9, -36], low, N - 1.4, "guKuSlit"); m.wall([-34.9, -36], [-34.9, -26], low, N - 1.4, "guKuSlit");
  m.wall([-62.95, 24], [-62.95, -18], N - 9.8, N - 1.4, G); m.wall([-62.95, 24], [-62.95, 12], 21, N - 9.8, G);
  // 본관 앞머리의 흰 테와 초록 탑의 테두리
  m.ring(inset(s, -0.12), T - 1.2, T + 1, "guKuPanel"); m.ring(inset(s, 0.35).reverse(), T - 0.1, T + 1, "guKuPanel"); m.ring(inset(t, -0.2), top - 0.5, top + 0.4, PALE); m.ring(inset(t, 0.3).reverse(), top - 1, top + 0.4, PALE); for (const [a, b] of t) m.box(a, b, 0.5, 0.5, low, top, PALE); m.wall([13.12, -27.9], [13.12, -18], low, T - 1.2, "guKuSlit");
  // 옥상 이름판과 방패
  m.box(-50.5, -18.4, 12, 0.7, N + 0.6, N + 6, "guKuPanel"); m.sign("고려대학교 구로병원", -56.1, -2, N + 1.6, 180, 2.8, { ink: "#4A3033", glow: 2.8, most: 26 }); m.sign("고려대학교병원", -50, -18.8, N + 2, -90, 1.6, { ink: "#4A3033", glow: 2.6, most: 9 }); shield(m, -56.16, 11.6, N + 1.4, 3.8, [0, -1]);
  upright(m, "고려대학교병원", -1.4, -42.4, top - 5.2, -90, 2.7, { ink: "#F0F1EC", glow: 2.8, out: 0.2 }); shield(m, -1.4, -42.5, top - 4.9, 3.2, [1, 0]); m.wall([2, -42.36], [6.2, -42.36], 15, top - 5, WHITE); m.wall([2, -42.42], [6.2, -42.42], 15, 21, paint("#A9626B")); upright(m, "미래관", 4.1, -42.45, top - 9, -90, 2.4, { ink: "#A8434E", glow: 0.6, out: 0.08 });
  // 앞을 길게 두른 흰 차양과 그 위의 유리 띠, 들머리
  m.prism(rect(-64.5, -49.6, 47, -41), 5.4, 6.2, CHALK, CHALK, { under: WHITE }); m.wall([-63.4, -41], [44.4, -41], low - 2.2, low + 1, "guKuPanel"); m.wall([-63.4, -41.02], [44.4, -41.02], 6.3, low - 2.2, "guPodium"); m.wall([-8, -41.05], [-22, -41.05], low - 1.6, low + 0.4, CHALK); for (let i = 0; i < 14; i++) m.column(-60 + i * 8, -48.4, 0.28, -2, 5.4, CHALK);
  for (const a of [-24, 24]) m.wall([a - 5, -40.86], [a + 5, -40.86], 0, 3.6, "door", { v: 0 }); m.sign("고려대학교 구로병원", -20, -41.2, low - 1.5, -90, 1.5, { ink: "#5B3236", glow: 2.6, most: 20, out: 0.15 }); m.sign("응급의료센터", 32, -49.7, 5.5, -90, 0.9, { ink: "#B23A34", glow: 2.8, most: 8 });
  // 신관과 본관 사이의 정원, 남쪽 로비 위의 유리 뿔
  m.cap(rect(-33, -30, -8, 30), low + 0.12, "lawn"); m.cap(rect(-30, -26, -12, 20), low + 0.2, "terrace"); for (const [a, b] of [[-30, -28], [-10, -12], [-31, 8], [-10, 24]]) m.tree(a, b, 4.6, 4, low); m.box(23, -30, 14, 14, low, low + 1.2, CHALK); for (const [p, q] of [[[16, -37], [30, -37]], [[30, -37], [30, -23]], [[30, -23], [16, -23]], [[16, -23], [16, -37]]]) m.plate([[...p, low + 1.2], [...q, low + 1.2], [23, -30, low + 4.4]], "greenhouse"); plant(m, low, [[22, 26, 12, 30, 3, "louver"]]);
  // 미래관의 테두리와 신관으로 건너가는 다리, 옥상 정원
  m.cap(inset(M, -0.7), K, WHITE, { down: true, dim: 0.3 }); m.ring(inset(M, 0.3).reverse(), H - 1.6, H, "guKuPanel"); { const o = inset(M, -0.7), i = inset(M, 0.3); o.forEach((p, k) => { const j = (k + 1) % o.length; m.plate([[...p, H], [...o[j], H], [...i[j], H], [...i[k], H]], CHALK); }); }
  m.cap(rect(-111, 2, -98, 22), H - 1.45, "lawn"); m.box(-101, 36, 12, 16, H - 1.6, H + 2.6, "guKuPanel", { roof: "roof" }); m.box(-104, 12, 6, 8, H - 1.5, H - 0.4, CHALK, { roof: "greenhouse" }); shield(m, -106, -10.9, H - 6.4, 4, [1, 0]); m.sign("고려대학교 구로병원 미래관", -100, -10.8, H - 5, -90, 1.4, { ink: "#5B3236", glow: 2.6, most: 9 }); m.sign("미래관", -114.8, 20, H - 6, 180, 3, { ink: "#5B3236", glow: 2.6, most: 12 });
  m.prism(rect(-89, 13, -62.8, 17), 9, 12.4, "clear", CHALK, { under: WHITE }); for (let i = 0; i < 5; i++) m.rod([-88.4 + i * 5.2, 12.9, i % 2 ? 12.4 : 9], [-83.2 + i * 5.2, 12.9, i % 2 ? 9 : 12.4], 0.14, CHALK, { sides: 4 }); m.wall([-104, -9.9], [-94, -9.9], 0, 4, "door", { v: 0 }); awning(m, [-108, -10], [-92, -10], 4, 4.8, { skin: CHALK, light: 0.8 });
  helipad(m, -49, 33, N + 8.9, 5, CHALK); if (!m.lod) for (let i = 0; i < 8; i++) m.pool(-56 + i * 14, -45, 9, 0.8);
  m.wash([-5, -42.3], [11, -42.3], 6, top, "warm", { power: 0.14 });
}

// 벽에 매단 둥글게 굽은 유리 차양: a0에서 a1까지, 벽은 b, 앞으로 deep, 처마 h에서 벽 쪽으로 rise만큼 솟는다
function visor(m, a0, a1, b, deep, h, rise, skin) {
  const n = m.lod ? 2 : 6, at = (i) => { const t = (i / n) * (Math.PI / 2); return [b - deep * Math.cos(t), h + rise * Math.sin(t)]; };
  sheet(m, Array.from({ length: n + 1 }, (_, i) => { const [y, z] = at(i); return [[a0, y, z], [a1, y, z]]; }), skin, { windows: true, both: true });
  for (const a of [a0, a1]) m.plate([...Array.from({ length: n + 1 }, (_, i) => [a, ...at(i)]), [a, b, h]], skin, { both: true });
  m.box((a0 + a1) / 2, b - deep, a1 - a0 + 0.3, 0.25, h - 0.2, h + 0.1, PALE); if (!m.lod) for (let i = 0; i < 5; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / 5; m.rod([a, b, h - 0.6], [a, b - deep, h - 0.05], 0.1, PALE, { sides: 4 }); m.pool(a, b - deep / 2, 8, 0.8); }
}

// ── NC 신구로점(옛 애경백화점): 흰 판을 붙인 본관과 세 줄 초록 유리 원통, 회색 그물판을 두른 높은 새 동, 그 사이의 유리 홀 ──
export function ncguro(m) {
  put(m, -9824.3, -576.2, -51.38, 120, 60); level(m, 20, -36); const X = "guNcMesh", W = "guNcWhite", S = "guNcBase", G = "guNcGlass", D = paint("#5F6B66", MADE.metal), f = -27.3;
  const L = rect(-60.8, f, -15.6, 38.5), R = rect(9.1, f, 71.3, 19.9), mid = rect(-15.6, -19, 9.1, 17.5), h1 = 44, h2 = 38;
  for (const [r, k] of [[L, S], [R, S], [mid, "guHall"]]) m.ring(r, -8, 0, k === S ? S : "guKuPanel");
  // 새 동: 아래는 흰 돌, 위는 앞으로 나온 그물판 상자, 옥상에 한 단 더
  m.ring(L, 0, 6.6, S); m.ring(L, 6.6, 14, W); const box = near(m) ? inset(L, -1.1) : L; m.ring(box, 13.4, h1, X); m.cap(box, near(m) ? h1 - 1 : h1, "roofGreen"); m.solid(L, h1); const up = rect(-58, -24, -16.4, 36); m.ring(up, h1 - 1, h1 + 6, X); m.cap(up, h1 + (near(m) ? 5.2 : 6), "roofGreen");
  // 옛 본관
  m.ring(R, 0, 6.6, S); m.ring(R, 6.6, h2, W); m.cap(R, h2 - (near(m) ? 1 : 0), "roofGreen"); m.solid(R, h2);
  // 가운데 유리 홀과 벌어진 지붕
  m.ring(mid, 0, 18, G, (i) => (i % 2 ? null : {})); const back = near(m) ? rect(-15.6, -16.5, 9.1, 17.5) : mid; m.ring(back, 18, 25, G, (i) => (i % 2 ? null : {})); m.cap(mid, near(m) ? 18 : 25, "roof"); m.solid(mid, 25);
  // 검은 NC 이름판
  const sign = [[-57.6, -23.6], [-43.4, -23.6], [-49.5, -8], [-57.6, -8]], top = h1 + 13.4; m.ring(sign, h1 + 5, top, BROWN); m.cap(sign, top, BROWN); m.sign("NC", -50.5, -23.7, h1 + 7.5, -90, 5, { ink: "#F2F0EA", glow: 3, most: 12 }); m.sign("NC", -57.7, -15.8, h1 + 7.5, 180, 5, { ink: "#F2F0EA", glow: 3, most: 12 });
  if (!near(m)) { m.box(66.2, f - 0.6, 9.8, 2.4, 2, 33, "guNcGreen"); return; }
  m.ring(inset(box, 0.4).reverse(), h1 - 1, h1, X); m.cap(box, 13.4, WHITE, { down: true, dim: 0.35 }); m.ring(inset(up, 0.4).reverse(), h1 + 5.2, h1 + 6, X); m.ring(inset(R, 0.4).reverse(), h2 - 1, h2, W);
  { const i = inset(R, 0.4); R.forEach((p, k) => { const j = (k + 1) % 4; m.plate([[...p, h2], [...R[j], h2], [...i[j], h2], [...i[k], h2]], CHALK); }); }
  // 큰 유리창과 가장자리의 흰 모서리
  const g = f - 1.1; m.wall([-51.5, g - 0.12], [-27.3, g - 0.12], 24.5, 40, G); m.box(-39.4, g - 0.1, 25, 0.5, 40, 40.5, CHALK); m.box(-39.4, g - 0.1, 25, 0.5, 24, 24.5, CHALK); for (const a of [-51.7, -27.1]) m.box(a, g - 0.1, 0.4, 0.5, 24, 40.5, CHALK);
  m.wall([-62.02, 20], [-62.02, -17], 24.5, 40, G); m.wall([-62.02, 27.6], [-62.02, 23.6], 6, h1 - 1, G); for (const [a, b] of [[-61.9, g], [-14.5, g], [-61.9, 39.6]]) m.box(a, b, 0.5, 0.5, 13.4, h1 + 0.6, CHALK); m.sign("NC", -56.4, -24.1, h1 + 2.4, -90, 1.6, { ink: "#F2F0EA", glow: 2.6, most: 5 });
  // 층마다 두른 짙은 띠
  for (const h of [6.4, 12.4, 17.6, 22.8, 28.4]) { m.box(35, f - 0.08, 51.8, 0.3, h, h + 0.45, D); m.box(71.36, -3.7, 0.3, 47, h, h + 0.45, D); } for (const h of [6.4, 10]) { m.box(-38.2, f - 0.08, 45, 0.3, h, h + 0.4, D); m.box(-60.9, 5.6, 0.3, 66, h, h + 0.4, D); }
  // 본관 앞면: 띠창, 회색 판, 빈 걸개 틀
  m.wall([27, f - 0.2], [53, f - 0.2], 25.2, 27.8, "guNcStrip"); m.box(40, f - 0.05, 27, 0.6, 28.4, 29, D); m.wall([26, f - 0.25], [54, f - 0.25], 11.4, 22.8, X); for (const a of [26, 54]) m.box(a, f - 0.15, 0.4, 0.5, 11.4, 22.9, PALE); for (const [a0, a1, h0, h1] of [[11.6, 15.6, 13, 27.4], [56, 61, 13, 31.4]]) { for (const h of [h0, h1]) m.box((a0 + a1) / 2, f - 0.3, a1 - a0, 0.2, h, h + 0.22, PALE); for (const a of [a0, (a0 + a1) / 2, a1]) m.box(a, f - 0.3, 0.2, 0.2, h0, h1, PALE); }
  m.sign("NC", 44, f - 0.1, 31, -90, 4, { ink: "#4A3B2E", glow: 2.4, most: 8, out: 0.2 }); m.sign("NC", 71.4, -4, 31, 0, 4, { ink: "#4A3B2E", glow: 2.4, most: 8, out: 0.2 });
  // 초록 유리 원통 셋과 그 위에 얹은 회색 상자
  for (let i = 0; i < 3; i++) { m.lathe(62.8 + i * 3.4, f - 0.2, [[1.7, -2], [1.7, 33]], "guNcGreen", { from: 180, to: 360, n: m.lod ? 5 : 10, v: 0 }); if (!m.lod) for (let k = 0; k < 10; k++) m.lathe(62.8 + i * 3.4, f - 0.2, [[1.76, k * 3.3 + 2.9], [1.76, k * 3.3 + 3.25]], CHALK, { from: 180, to: 360, n: 8 }); }
  m.wall([71.4, f], [71.4, f + 6], 0, 33, "guNcGreen"); m.prism(rect(60.6, f - 2.6, 73.2, f + 7), 33, h2 + 0.6, "guKuPanel", "roof", { under: WHITE }); m.plate([[9.1, f - 0.1, h2], [11, f - 0.1, h2], [9.7, f - 0.1, h2 + 3.6]], CHALK, { both: true }); for (const a of [40, 45, 50]) m.rod([a, f + 1, h2], [a, f + 1, h2 + 2.6], 0.12, PALE, { sides: 4 });
  // 유리 홀의 벌어진 지붕과 문
  const eave = rect(-15.6, -20, 9.1, 17.5), wide = [[-17.4, -24], [10.9, -24], [9.1, 17.5], [-15.6, 17.5]]; eave.forEach((p, i) => { const j = (i + 1) % 4; if (i !== 2) m.plate([[...p, 25], [...eave[j], 25], [...wide[j], 28.6], [...wide[i], 28.6]], "guNcDark"); }); m.cap(wide, 28.6, "roof"); m.cap(eave, 25, "guNcDark", { down: true, dim: 0.3 });
  awning(m, [-15.6, -19], [9.1, -19], 7, 5.2, { skin: PALE, light: 0.9 }); m.wall([-9, -19.08], [3, -19.08], 0, 4.2, "door", { v: 0 }); m.sign("NC", -3, -26.1, 5.9, -90, 1.6, { ink: "#F2F0EA", glow: 2.6, most: 6 });
  // 땅 층의 들머리와 굽은 유리 차양
  for (const [a0, a1] of [[-51, -27], [27, 53]]) { m.wall([a0, f - 0.12], [a1, f - 0.12], 0, 6.2, "guHall"); for (let i = 0; i < 4; i++) m.box(a0 + ((a1 - a0) * i) / 3, f - 0.4, 1.5, 0.9, -1, 6.4, "guNcStone"); visor(m, a0 - 2.5, a1 + 4, f, 6.5, 7.4, 3.2, "guNcCanopy"); }
  plant(m, h1 + 5, [[-28, 18, 16, 26, 4, "louver"], [-50, 24, 10, 16, 3.4]]); plant(m, h2 - 1, [[24, 4, 20, 18, 4.4, "guKuPanel"], [58, 10, 16, 12, 3.6, "louver"], [44, 0, 8, 8, 5, "guNcWhite"]]);
  m.wash([9.2, f - 0.1], [60, f - 0.1], 8, h2, "warm", { power: 0.13 });
}

// 꺾은선을 따라 세운 벽: lows, highs는 꺾인 자리마다의 아래와 위 높이(수 하나면 모두 같다)
const along = (m, path, lows, highs, skin, off = 0) => { const h = (v, i) => (Array.isArray(v) ? v[i] : v), at = (i) => { if (!off) return path[i]; const p = path[Math.max(0, i - 1)], q = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [path[i][0] + ((q[1] - p[1]) / l) * off, path[i][1] - ((q[0] - p[0]) / l) * off]; }, P = path.map((_, i) => at(i)); for (let i = 0; i + 1 < P.length; i++) m.wall(P[i], P[i + 1], h(lows, i), h(highs, i), skin, { lowB: h(lows, i + 1), highB: h(highs, i + 1) }); return P; };

// ── 현대아울렛 가산점: 붉은 가로살 벽과 비늘 무늬 흰 벽이 만나는 모서리, 모서리를 감고 도는 흰 띠, 앞면이 오목하게 휜 유리 탑, 광장의 은빛 흉상 ──
export function gasanhd(m) {
  put(m, -9258.8, -3180.1, -57.83, 90, 60); level(m, -44, -33); const g = 7.6, K = 38, top = 91, D = "guHdDark", X = "guKuPanel", Y = "guHdBack", V = "guHdStrip";
  const P = [[-60.6, -25.7], [-44, -25.4], [-39.5, -24.2], [-35.5, -21.8], [-31.5, -18.3], [-27, -14.4], [-21, -10]], n = near(m);
  // 땅 층은 안으로 물러나 있고, 그 위로 몸이 떠 있다
  const Z = [[-59.4, -21.5], [-44, -21.2], [-35, -17], [-30, -20], [-25.5, -27], [-20, -30.2], [29.4, -28.5], [31, -26.8], [54, -24.8], [54.5, 30], [-47.4, 32.9], [-48.6, 31.4], [-48.6, -1.3], [-60.4, -1.4]]; m.ring(Z, -9, 0, D); m.ring(Z, 0, g, X, (i) => (i < 7 ? { skin: "guHall" } : {})); m.solid(Z, K);
  const B = [[-31.5, -18.3], [-29.5, -22.5], [-27, -26], [-24.5, -32], [-14, -33], [0.9, -33], [29.5, -31], [54, -24.8], [54.5, 30], [-47.4, 32.9], [-48.6, 31.4], [-48.6, -1.3], [-31.5, -1.3]];
  m.ring(B, g, 31.5, Y, (i) => (i < 7 ? { skin: i > 4 ? V : "guHdGlass" } : i > 10 ? null : {})); m.ring(B, 31.5, 35, Y, (i) => (i < 7 ? { skin: V } : i > 10 ? null : {})); m.ring(n ? inset(B, -0.5) : B, 35, K, CHALK, (i) => (i > 10 ? null : {})); m.cap(B, n ? K - 0.6 : K, "guDeck");
  // 왼쪽 덩이: 붉은 가로살 벽, 흰 비늘 벽, 유리 띠, 이름을 단 흰 띠
  const W = [-60.6, -14], C = P[0], roof = 45; m.wall([-60.6, -1.4], W, -9, 47, "guHdRust"); m.wall(W, C, -9, 37, "guHdRust"); m.wall(W, C, 37, 41, V); m.wall(W, C, 41, 47, "guHdRust"); m.wall([-31.5, -1.3], [-60.6, -1.4], -9, 47, Y); m.wall(P[4], [-31.5, -1.3], K - 1, 44, X);
  const front = P.slice(0, 5); along(m, front, g, 36, "guHdScale"); along(m, front, 36, 41, V); m.cap([...front, [-31.5, -1.3], [-60.5, -1.4]], n ? roof - 1.4 : roof, "roof"); m.solid([...front, [-31.5, -1.3], [-60.5, -1.4]], roof);
  const lows = [41, 41, 41, 40.9, 40.5, 39.4, K - 0.6], highs = [47, 47, 46.9, 46.2, 44.6, 41.8, K], brim = along(m, P, lows, highs, CHALK, 0.55);
  // 앞으로 나온 유리 상자(오른쪽 덩이)
  const R = [[-28.7, -36.3], [-14, -35.6], [0.9, -35.3], [21, -34], [31, -33.3], [31, -30.6], [-14, -33.2], [-24.8, -32], [-27.2, -26.2]], hi = [31.5, 31.5, 31.5, 31.5, 23]; for (let i = 0; i < 4; i++) { m.wall(R[i], R[i + 1], g, 14, "guHdMint"); m.wall(R[i], R[i + 1], 14, hi[i], "guHdFlake", { highB: hi[i + 1] }); }
  m.wall(R[8], R[0], g, 31.5, D); m.wall(R[4], R[5], g, 23, X); m.cap([R[0], R[1], R[2], R[3], [21, -31.4], R[6], R[7], R[8]], 31.5, "roof"); m.plate([[...R[3], 31.5], [...R[4], 23], [...R[5], 23], [21, -31.4, 31.5]], CHALK);
  // 탑: 앞면이 안으로 휘었고 왼쪽 앞 모서리가 가장 높다
  const N = m.lod > 1 ? 3 : m.lod ? 5 : 9, arc = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [8 + 46 * t, -7.5 - 4 * t + 24 * t * (1 - t)]; }), T = [...arc, [52.5, 17.5], [10.5, 15.5]], peak = arc.map((_, i) => top + 0.6 + 3.8 * Math.max(0, 1 - i / N) ** 2);
  m.ring(T, 40.6, top, "guHdTower", (i) => (i < N || i === N + 2 ? null : {})); sheet(m, [arc.map((p) => [...p, 40.6]), arc.map((p, i) => [...p, n ? peak[i] : top])], "guHdTower", { windows: true }); m.wall(T[N + 2], T[0], 40.6, top, "guHdTower", { highB: n ? peak[0] : top }); m.cap(T, top - (n ? 1.4 : 0), "roof"); m.solid(T, top); m.ring(n ? inset(T, 1.6) : T, K - 1, 40.6, D);
  if (!n) { m.sign("현대아울렛", -51, -26.3, 42.2, -90, 3.2, { ink: "#3F3B38", glow: 2.6, most: 16 }); return; }
  m.cap(T, 40.6, CHALK, { down: true, dim: 0.3 }); { const i = inset(T, 0.5); m.ring(i.reverse(), top - 1.4, top + 0.4, "guHdTower"); } m.box(31, 9, 22, 9, top - 1.5, top + 3, X, { roof: "roof" }); m.wall([arc[N][0] - 8.4, arc[N][1] + 1.75], [arc[N][0] - 0.2, arc[N][1] - 0.32], top - 7, top + 0.8, "guHdTeal"); m.wall([54.12, -11.4], [53.6, -2], top - 7, top + 0.8, "guHdTeal"); m.spot([10.5, 15.5, top + 1.5], "red");
  // 처마 밑면과 난간, 흰 띠의 두께
  m.cap([...front, [-31.5, -14], [-60.6, -14]], g, WHITE, { down: true, dim: 0.35 }); m.cap(R, g, WHITE, { down: true, dim: 0.35 }); m.cap(B, g, WHITE, { down: true, dim: 0.4 }); m.wall(C, [-59.4, -25.7], -9, g, "guHdRust"); m.wall([-59.4, -25.7], [-59.4, -21.5], -9, g, "guHdRust"); m.ring(inset(B, 0.3).reverse(), K - 0.6, K, CHALK, (i) => (i < 2 ? null : {}));
  for (let i = 0; i < 6; i++) { const [p, q, r, s] = [P[i], P[i + 1], brim[i + 1], brim[i]]; m.plate([[...s, lows[i]], [...p, lows[i]], [...q, lows[i + 1]], [...r, lows[i + 1]]], WHITE); m.plate([[...s, highs[i]], [...r, highs[i + 1]], [...q, highs[i + 1]], [...p, highs[i]]], CHALK); m.wall(q, p, i < 4 ? roof - 1.4 : K - 0.6, highs[i + 1], CHALK, { highB: highs[i] }); } m.wall([-60, -25], [-60, -1.8], roof - 1.4, 47, X); m.wall([-60, -1.9], [-31.5, -1.9], roof - 1.4, 47, X); m.wall([-60.6, -1.4], [-60, -1.4], 40, 47, X); m.cap([[-60.6, -25.6], [-60, -25.6], [-60, -1.4], [-60.6, -1.4]], 47, CHALK);
  m.box(-60.75, -19.9, 0.5, 11.6, 36.4, 37, CHALK); along(m, front, 35.4, 36.4, CHALK, 0.15); m.wall([-60.75, -3], [-60.75, -12], 13, 34, "guHdSlot");
  // 두 줄로 나온 이름과 걸개
  m.sign("현대아울렛", -53, -26.2, 43.1, -90, 2.8, { ink: "#3F3B38", glow: 2.8, most: 15 }); m.sign("HYUNDAI OUTLETS", -53, -26.2, 41.8, -90, 0.95, { ink: "#4F6B62", glow: 2.4, most: 11 }); m.sign("롯데시네마", -41.6, -25.45, 42.6, -72, 2, { ink: "#A8343B", glow: 2.8, most: 5.6, out: 0.3 });
  m.box(-51, -25.7, 13.4, 0.5, 13.6, 33, PALE); m.wall([-57.4, -26], [-44.6, -26], 14, 32.6, paint("#D9CDB9")); m.sign("HYUNDAI", -51, -26, 24, -90, 2.4, { ink: "#B4583A", glow: 0.8, most: 11, out: 0.08 }); m.sign("OUTLETS", -51, -26, 20.6, -90, 2.4, { ink: "#B4583A", glow: 0.8, most: 11, out: 0.08 });
  m.box(-8.5, -35.6, 8.6, 0.5, 14.6, 31, PALE); m.wall([-12.6, -35.92], [-4.4, -35.85], 14.9, 30.7, paint("#3A648E")); m.sign("HYUNDAI", -8.5, -35.95, 25, -90, 1.5, { ink: "#E6ECEF", glow: 0.8, most: 7, out: 0.08 }); m.sign("OUTLETS", -8.5, -35.95, 22.8, -90, 1.5, { ink: "#E6ECEF", glow: 0.8, most: 7, out: 0.08 }); for (let i = 0; i < 4; i++) m.box((R[i][0] + R[i + 1][0]) / 2, (R[i][1] + R[i + 1][1]) / 2 - 0.05, R[i + 1][0] - R[i][0], 0.35, 13.8, 14.2, CHALK, { turn: (Math.atan2(R[i + 1][1] - R[i][1], R[i + 1][0] - R[i][0]) * 180) / Math.PI });
  // 유리 골 앞의 굽은 차양과 붉은 테를 두른 문, 검은 기둥
  const N2 = [[-37, -21.5], [-34.9, -25.1], [-33.4, -27.2], [-32.3, -29.3], [-30.9, -34.1], [-30, -35.7], [-27.8, -37.4], [-24.3, -37.9], [-14, -38.2], [-8, -36.6], [-7, -32], [-22, -30], [-27, -24], [-30, -18]]; m.prism(N2, 6.4, 7.35, "guHdBrim", CHALK, { under: WHITE });
  for (const [a, b] of [[-59.6, -24.7], [-46, -24.2], [-36.5, -21], [-28, -34.6], [-14, -34.4], [1, -34], [16, -33], [29.6, -32]]) m.column(a, b, 0.55, -5, g, D); for (const [s, w, h0, h1] of [[0, 8.4, 4.4, 5.1], [-3.9, 0.6, 0, 4.4], [3.9, 0.6, 0, 4.4]]) m.box(-28.8 + s * 0.57, -23.3 - s * 0.82, w, 0.5, h0, h1, CRIMSON, { turn: -55 }); m.sign("HYUNDAI OUTLETS", -29, -23.4, 5.2, -145, 0.8, { ink: "#F0EDE6", glow: 3, most: 7, out: 0.3 });
  for (const [a, b] of [[-50, -29], [-40, -28], [-26, -40], [-10, -40], [6, -38], [22, -37]]) if (!m.lod) m.pool(a, b, 9, 0.8);
  // 포디움 지붕의 뜰
  m.cap([[-20, 16], [6, 16], [6, 31], [-20, 31.6]], K - 0.5, "guHdTrack"); m.cap(rect(-26, -30, 4, -14), K - 0.5, "lawn"); for (const [a, b] of [[-20, -26], [-8, -28], [-14, -18], [0, -20], [-16, 24], [2, 24]]) m.tree(a, b, 3.6, 4, K - 0.5); plant(m, K - 0.6, [[-36, 16, 18, 22, 3.6, X], [-14, 4, 14, 10, 3, "louver"]]); plant(m, roof - 1.4, [[-46, -12, 14, 10, 3.6, "louver"]]);
  // 광장: 거울 같은 큰 흉상과 둥근 받침
  { const [a, b] = [-54, -43], h = m.foot(a, b), t = (-150 * Math.PI) / 180, f = [Math.cos(t), Math.sin(t)], r = m.lod ? 8 : 18; m.lathe(a, b, [[4.6, h - 1.5], [4.6, h + 0.45], [0, h + 0.45]], D, { n: 28 }); m.solid(Array.from({ length: 8 }, (_, i) => [a + 2.6 * Math.cos((i * Math.PI) / 4), b + 2.6 * Math.sin((i * Math.PI) / 4)]), h + 6);
    sheet(m, [[0.4, 2.9, 1.5, 0], [1.2, 2.95, 1.6, 0.1], [2, 2.7, 1.5, 0.1], [2.6, 1.9, 1.1, 0.05], [2.95, 0.85, 0.8, 0], [3.4, 0.72, 0.76, 0.1], [3.8, 0.95, 1.1, 0.25], [4.5, 1.12, 1.35, 0.25], [5.2, 1.08, 1.3, 0.15], [5.8, 0.75, 0.95, 0.05], [6.1, 0.1, 0.1, 0]].map(([z, w, d, o]) => Array.from({ length: r + 1 }, (_, i) => { const s = (i / r) * Math.PI * 2, x = w * Math.sin(s) * -1, y = o + d * Math.cos(s); return [a + f[0] * y - f[1] * x, b + f[1] * y + f[0] * x, h + z]; }).reverse()), "guHdMirror", { closed: true }); }
  for (const [a, b, w, d] of [[4, -40, 12, 3.4], [20, -39, 12, 3.4]]) { const h = m.foot(a, b); m.box(a, b, w, d, h - 1, h + 0.9, D, { roof: "lawn" }); for (const s of [-3, 3]) m.tree(a + s, b, 3.4, 4, h + 0.9); }
  m.wash([-60, -26], [-44, -25.9], 8, 36, "white", { power: 0.16 });
}

// ── 마리오아울렛 1관: 네거리 모서리에 선 주황 원통, 옥상의 붉은 MARIO 글자, 서쪽의 크림색 날개와 북쪽의 주황 날개 ──
export function mario1(m) {
  put(m, -9429.3, -3130, 19.93, 70, 70); level(m, 30, -26); const O = "guMaOrange", W = "guMaCream", V = "guMaBay", x = 16.8, y = -7.6, r = 19.2, n = near(m), N = (d) => Math.max(3, Math.round((d / 360) * (m.lod ? (n ? 32 : 16) : 72))), RED = paint("#B23A2E", 0.06);
  const drum = (low, high, skin, from, to, k = r) => m.lathe(x, y, [[k, low], [k, high]], skin, { from, to, n: N(to - from), v: 0 }), at = (deg, k) => [x + k * Math.cos((deg * Math.PI) / 180), y + k * Math.sin((deg * Math.PI) / 180)], disc = (k, d = 36) => Array.from({ length: m.lod ? 16 : d }, (_, i) => at((i * 360) / (m.lod ? 16 : d), k));
  // 서쪽 날개: 아래 두 줄의 큰 창과 빈 벽, 물러난 붉은 주황 옥상
  const S = [[-45.3, -28.2], [16.6, -28.2], [16.6, -20], [2, -6], [-1, 1.3], [-5.8, 1.3], [-5.8, 6.3], [-45.7, 6], [-45.5, -6.4], [-48.7, -6.6], [-48.4, -19.1], [-45.3, -19.2]]; m.ring(S, -8, 0, "guMaPlain"); m.wall(S[0], [0, -28.2], 0, 7.4, "guMaTall"); m.wall(S[0], [0, -28.2], 7.4, 12.6, "guMaMid"); m.wall([0, -28.2], S[1], 0, 12.6, "guMaPlain"); m.wall(S[0], S[1], 12.6, 19, "guMaPlain"); m.ring(S, 0, 19, "guMaPlain", (i) => (i ? (i > 5 ? { skin: W } : {}) : null)); m.cap(S, n ? 18.2 : 19, "guDeck"); m.solid(S, 19);
  m.prism([[-44, -25.5], [-6, -25.5], [-6, 0], [-7, 4.5], [-44, 4.5]], 18, 24, "guMaRed", "guDeck"); m.prism(rect(-20, -16, -4, 2), 24, 28, O, "guDeck");
  // 원통: 왼쪽은 층마다 흰 띠를 두른 유리, 오른쪽은 주황 판, 위 두 층은 빙 둘렀다
  drum(-8, 0, "guMaPlain", -110, 60, r - 1.5); drum(0, 8, "guHall", -110, 60, r - 1.5); drum(8, 26, V, -110, -52); drum(8, 26, O, -52, 50); drum(26, 29.5, "guMaRibbon", -110, 26); drum(29.5, 36.5, O, -190, 60); drum(26, 29.5, O, -190, -110); m.cap(disc(r), n ? 35.6 : 36.5, "guDeck"); m.solid(disc(r, 16), 36.5);
  drum(36, 40.5, "guHdGlass", -190, 60, 16); m.cap(disc(16.4), 40.6, "roof"); m.lathe(x, y, [[13.4, 40.6], [13.4, 45]], O, { from: -190, to: 60, n: N(250) }); m.cap(disc(13.4), 45, "roof");
  // 원통 뒤에 선 주황 판상 벽체와 북쪽 날개
  const K = rect(9, 3, 30.9, 12.6); m.ring(K, -8, 47, O); m.cap(K, 47, "roof"); m.solid(K, 47); const E = [[9, 12.6], [33.3, 12.9], [25.1, 48.9], [26.4, 48.9], [24.8, 55.4], [7.4, 55.4], [7.4, 48.7], [9, 48.8]]; m.ring(E, -8, 0, O); m.ring(E, 0, 18.4, O, (i) => (i === 1 || !i ? null : i === 7 ? { skin: "guMaTeal" } : {})); const cut = [31.4, 21.4]; m.wall(E[1], cut, 0, 17, V); m.wall(cut, E[2], 5, 18.4, "guMaTile"); m.wall(cut, E[2], 0, 5, "guHall"); m.wall(cut, [22, 21.4], 17, 18.4, O); m.cap([E[0], [30.9, 12.6], cut, ...E.slice(2)], n ? 17.6 : 18.4, "guDeck"); m.solid(E, 18.4);
  m.prism(rect(11, 13, 24.5, 27), 17.5, 25.6, "guMaTile", O); m.prism([[7.2, 45.5], [26.2, 45.5], [26.6, 48.9], [25, 55.6], [7.2, 55.6]], 16, 22, O, "roof");
  m.sign("MARIO", ...at(-52, 16.2), 42.4, -45, 5.6, { ink: "#C22A28", glow: 3.4, most: 18, out: 0.3 });
  if (!n) return;
  m.sign("Outlet", ...at(-17, 16.4), 42.6, -45, 2.6, { ink: "#C22A28", glow: 3.2, most: 6, out: 0.3 }); for (let i = 0; i < 7; i++) { const p = at(-80 + i * 12, 15.7); m.rod([...p, 41.2], [...p, 46], 0.09, PALE, { sides: 4 }); } m.lathe(x, y, [[13.6, 44.6], [13.6, 45.6], [13.1, 45.6], [13.1, 45]], O, { from: -190, to: 60, n: N(250) });
  // 층마다 앞으로 나온 흰 띠, 작은 네모 창과 세로 홈창, 기둥
  for (const h of [8, 12.5, 17, 21.5]) m.lathe(x, y, [[r, h - 0.4], [r + 0.7, h - 0.4], [r + 0.7, h + 0.75], [r, h + 0.75]], "guMaPlain", { from: -106, to: h > 9 ? -52 : 46, n: N(h > 9 ? 54 : 150) }); m.cap(disc(r), 8, WHITE, { down: true, dim: 0.3 }); drum(20.4, 21.9, "guMaSquare", -47, 16, r + 0.06); drum(10.4, 17.6, "guMaSlot", -17, 14, r + 0.06); drum(31.4, 33.6, "guMaRibbon", -104, 12, r + 0.07);
  for (let i = 0; i < 6; i++) m.column(...at(-52 + i * 15, r + 0.25), 0.45, 26, 29.5, "guMaPlain", { n: 6 }); for (let i = 0; i < 9; i++) m.column(...at(-100 + i * 17, r - 0.5), 0.55, -5, 8, "guMaPlain", { n: 8 }); m.lathe(x, y, [[r - 0.4, 36.5], [r - 0.4, 35.6]], O, { from: 60, to: -190, n: N(250) }); m.lathe(x, y, [[r, 36.5], [r - 0.4, 36.5]], CHALK, { from: -190, to: 60, n: N(250) });
  m.lathe(x, y, [[16.2, 40.4], [r - 0.2, 40.9], [r - 0.2, 41.25], [13.4, 41.25]], CHALK, { from: -190, to: 60, n: N(250) }); m.lathe(x, y, [[r - 0.25, 37.5], [r - 0.25, 37.6]], PALE, { from: -190, to: 60, n: N(250) }); for (let i = 0; i < 12; i++) { const p = at(-184 + i * 21, r - 0.3); m.rod([...p, 36.5], [...p, 41], 0.09, PALE, { sides: 4 }); }
  // 걸개, 들머리, 서쪽 날개의 이름
  { const g = at(-36, r + 0.6); m.box(...g, 13, 0.4, 9.4, 25.4, PALE, { turn: 54 }); const f = at(-36, r + 0.85); m.box(...f, 12.4, 0.12, 9.7, 25.1, RED, { turn: 54 }); const s = at(-36, r + 0.95); m.sign("MARIO", ...s, 18.6, -36, 3, { ink: "#F0E9DF", glow: 0.9, most: 10.5, out: 0.08 }); m.sign("OUTLET", ...s, 14.8, -36, 2.2, { ink: "#F0E9DF", glow: 0.9, most: 10, out: 0.08 }); }
  m.lathe(x, y, [[r + 0.2, 5.2], [r + 3.4, 5.2], [r + 3.4, 5.6], [r + 0.2, 5.6]], "guMaRed", { from: -92, to: -40, n: N(52) }); m.sign("마리오아울렛", ...at(-66, r + 3.5), 5.75, -66, 1.2, { ink: "#F4EFE6", glow: 3, most: 9 }); m.box(9, -28.4, 9, 0.3, 3, 16.6, PALE); m.wall([4.8, -28.62], [13.2, -28.62], 3.3, 16.3, CHALK); m.sign("MARIO", 9, -28.65, 12.4, -90, 1.7, { ink: "#C23A36", glow: 0.8, most: 7.6, out: 0.07 }); m.sign("Outlet", 9, -28.65, 10.2, -90, 1.3, { ink: "#4A4644", glow: 0.8, most: 6, out: 0.07 });
  // 날개들의 난간벽과 띠
  m.ring(inset(S, 0.35).reverse(), 18.2, 19, "guMaPlain"); m.box(-14.4, -28.3, 61.6, 0.5, 7.2, 7.7, "guMaPlain"); m.box(-14.4, -28.35, 61.6, 0.6, 13, 13.5, "guMaPlain"); for (const h of [4.6, 8.7, 12.8]) m.plate([[33.8, 12.9, h], [31.9, 21.4, h], [31.9, 21.4, h + 1], [33.8, 12.9, h + 1]], "guMaPlain", { both: true }); for (const h of [4.6, 8.7, 12.8]) m.plate([[33.8, 12.9, h + 1], [31.9, 21.4, h + 1], [31.4, 21.4, h + 1], [33.3, 12.9, h + 1]], "guMaPlain"); { const [p, q] = [[27, 40.6], [25.2, 48.4]]; m.wall([p[0] + 0.12, p[1]], [q[0] + 0.12, q[1]], 6, 14, "guMaTeal"); }
  m.sign("MARIO OUTLET", 29.4, 31, 14.4, 12.8, 1.7, { ink: "#F1EBE1", glow: 2.8, most: 14 }); m.box(7, 51, 0.3, 7, 4, 20, PALE); m.wall([6.75, 54.2], [6.75, 47.8], 4.4, 19.6, CHALK); m.sign("MARIO", 6.7, 51, 15, 180, 1.8, { ink: "#C23A36", glow: 0.8, most: 5.6, out: 0.07 });
  m.line([30.95, 2.9, 1], [30.95, 2.9, 46.9], "#4058D8", { power: 0.8 }); if (!m.lod) { for (const d of [-90, -62, -34, -6]) m.pool(...at(d, r + 3), 9, 0.9); for (let i = 0; i < 5; i++) m.pool(-40 + i * 10, -31, 8, 0.7); }
  plant(m, 17.6, [[15, 38, 8, 12, 3, "louver"]]); plant(m, 24, [[-32, -10, 14, 12, 3, "guMaRed"]]); m.wash([31.6, 22], [25.4, 48.5], 5, 18, "warm", { power: 0.16 });
}

// ── 마리오아울렛 2관: 층마다 흰 줄을 두른 초록 유리 몸, 뒤로 휘며 솟는 흰 막, 동쪽 끝의 비스듬히 높아지는 유리벽과 뾰족한 유리 상점 ──
export function mario2(m) {
  put(m, -9496.7, -3063.5, 20.02, 80, 50); level(m, 50, -19); const G = "guMbGreen", n = near(m), P = "guMbPale", X = "guKuPanel", H = 42, top = 53;
  const low = [[-45.3, -15.4], [56.6, -15.4], [51.4, -9.1], [42.7, -1.6], [42.7, 15], [-51.6, 15.8], [-51.7, 3.4], [-45.3, 3.4]]; m.ring(low, -9, 0, X); m.ring(low, 0, 12.6, "guHdMint", (i) => (i > 2 && i < 6 ? { skin: X } : { m: 2 })); m.cap(low, 12.6, "guDeck"); m.solid(low, 12.6);
  const body = [[-45.3, -14.8], [41.5, -14.8], [41.5, 14.4], [-51.4, 15], [-51.4, 3.4], [-45.3, 3.4]]; m.ring(body, 12.6, H, G, (i) => (i > 1 ? { skin: "guMbBack" } : {})); m.cap(body, H, "guDeck"); m.solid(body, H);
  // 물러난 위층: 앞면이 휘었고 흰 막이 그 위를 덮는다
  const N = m.lod ? 5 : 12, c = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [-44 + 85.4 * t, -14.2 + 15 * t * t]; }), up = [...c, [41.4, 14.2], [-44, 14.2]], hem = c.map((_, i) => H + 6 + 5 * (i / N)), crest = c.map((_, i) => { const t = i / N; return top + 5.5 * t - 9 * Math.max(0, 1 - t * 5) ** 2; });
  sheet(m, [c.map((p) => [...p, H]), c.map((p) => [...p, top])], G, { windows: true }); m.ring(up, H, top, "guMbBack", (i) => (i < N ? null : {})); m.cap(up, top, "roof"); m.solid(up, top); const off = c.map(([a, b], i) => [a + (i / N) * 0.4, b - 0.8]); sheet(m, [off.map((p, i) => [...p, Math.min(hem[i], crest[i] - 1)]), off.map((p, i) => [...p, crest[i]])], "guMbVeil", { both: n });
  // 동쪽 끝의 흰 유리벽: 북쪽으로 갈수록 높다
  m.wall([46.8, -1.2], [46.8, 15.1], 0, 56, P, { highB: 62 }); m.wall([41.4, -1.2], [46.8, -1.2], 0, 55.4, P, { highB: 56 }); m.wall([46.8, 15.1], [36, 15.1], 0, 62, P, { highB: 60 }); m.wall([36, 15.1], [36, -1.2], top - 1, 60, P, { highB: 54.6 }); m.plate([[41.4, -1.2, 55.4], [46.8, -1.2, 56], [46.8, 15.1, 62], [36, 15.1, 60], [36, -1.2, 54.6]], X); m.solid(rect(41.4, -1.2, 46.8, 15.1), 56);
  // 길가의 주황 가로살 상자
  const B = rect(47, 0.6, 58, 16); m.ring(B, -8, 0, X); m.ring(B, 3.4, 13.6, "guMaTile"); m.ring(inset(B, 1), 0, 3.4, "guHall"); m.cap(B, 13.6, "roof"); m.solid(B, 13.6);
  { const i = Math.round(N * 0.74), [a, b] = off[i]; m.sign("MARIO 2관", a, b - 0.3, top - 1, -72, 4.2, { ink: "#C22A28", glow: 3.2, most: 22, out: 0.5 }); }
  if (!n) return;
  m.cap(B, 3.4, WHITE, { down: true, dim: 0.4 }); m.box(58.2, 8.3, 0.4, 7.6, 5, 12, PALE); m.wall([58.42, 4.8], [58.42, 11.8], 5.3, 11.7, CHALK); m.sign("MARIO", 58.45, 8.3, 8.6, 0, 1.7, { ink: "#C23A36", glow: 0.8, most: 6, out: 0.07 }); m.sign("MARIO OUTLET", 58.05, 8.3, 12.3, 0, 0.8, { ink: "#C23A36", glow: 2.6, most: 8 });
  // 층마다 나온 흰 줄(가까이에서만)
  for (let i = 0; i < 7; i++) { const h = 12.6 + 4.2 * i; m.wall([-45.3, -15.05], [41.75, -15.05], h, h + 0.28, CHALK); m.wall([41.75, -15.05], [41.75, -1.3], h, h + 0.28, CHALK); if (!m.lod) { m.plate([[-45.3, -15.05, h + 0.28], [41.75, -15.05, h + 0.28], [41.75, -14.8, h + 0.28], [-45.3, -14.8, h + 0.28]], CHALK); m.plate([[-45.3, -14.8, h], [41.75, -14.8, h], [41.75, -15.05, h], [-45.3, -15.05, h]], CHALK); } }
  m.wall([-45.3, -14.9], [41.6, -14.9], H - 0.1, H + 1.1, CHALK); m.wall([41.6, -14.9], [41.6, -1], H - 0.1, H + 1.1, CHALK); m.wall([41.4, -14.6], [-45, -14.6], H, H + 1.1, CHALK); m.wall([41.4, -1], [41.4, -14.6], H, H + 1.1, CHALK); m.plate([[-45.3, -14.9, H + 1.1], [41.6, -14.9, H + 1.1], [41.6, -14.6, H + 1.1], [-45.3, -14.6, H + 1.1]], CHALK);
  for (let i = 0; i < 9; i++) m.tree(-6 + i * 5.4, -12.4 + (i % 3) * 0.9, 2.8 + (i % 2) * 0.7, 3, H + 0.1); m.cap([[-10, -13.6], [40.6, -13.6], [40.6, -2.6], [22, -6.8], [4, -10.2]], H + 0.12, "lawn");
  // 뾰족한 유리 상점과 다리, 문
  m.ring(inset(low, -0.15), 11.9, 13.2, CHALK, (i) => (i > 2 && i < 6 ? null : {})); m.sign("MARIO OUTLET", 34, -15.6, 9.4, -90, 1.5, { ink: "#C23A36", glow: 2.8, most: 14, out: 0.2 }); for (const a of [-20, 16]) { m.wall([a - 4, -15.46], [a + 4, -15.46], 0, 3.4, "door", { v: 0 }); awning(m, [a - 5, -15.4], [a + 5, -15.4], 3, 3.7, { skin: PALE, light: 0.8 }); }
  m.box(-30, -15.7, 24, 0.5, 4.6, 12, "guMaTile"); m.prism(rect(8.6, -29, 11.8, -15.2), 7.6, 11, "clear", CHALK, { under: WHITE }); for (const b of [-28.8, -20]) for (const a of [9, 11.4]) m.column(a, b, 0.25, -5, 7.6, PALE, { n: 6 });
  plant(m, top, [[-10, 7, 26, 9, 3.4, X], [18, 9, 10, 7, 2.6, "louver"]]); if (!m.lod) for (const [a, b] of [[54, -18], [30, -19], [6, -19], [-20, -19], [60.5, 8]]) m.pool(a, b, 9, 0.8); m.spot([46, 14, 63.4], "red");
}

// ── 마리오아울렛 3관: 모서리가 오목하게 파인 벽돌 기단 위에, 높이가 저마다 다른 주황 판을 두른 유리 몸과 옥상의 굴뚝. 마당에는 은빛 굴뚝 조각 셋 ──
export function mario3(m) {
  put(m, -9620.7, -3091.6, 20.07, 60, 60); level(m, -40, 12); const n = near(m), G = "guMcGlass", O = "guMcPanel", Q = "guMcBrick", U = "guMcUpper", H = 64, D = 18.6, RED = paint("#B23A2E", 0.06);
  const base = [[35.5, 28.9], [-19.9, 29.1], [-22.2, 21.4], [-26.6, 14.2], [-32.9, 8.5], [-40.3, 4.6], [-40.4, -25.9], [34.7, -25.9]], T = [[26, 28.5], [-19.6, 28.7], [-21.9, 21.7], [-26.3, 14.6], [-32.6, 9], [-39.9, 5.1], [-40, -25.5], [26, -25.5]];
  m.ring(base, -8, 0, Q); m.ring(base, 0, 12, Q); m.ring(base, 12, D, U); m.cap(base, D, "guDeck"); m.solid(base, D); m.ring(T, D, H, G); m.cap(T, n ? H - 1.6 : H, "guDeck"); m.solid(T, H);
  // 고리를 따라 잰 자리 s에서 앞으로 off만큼 나온 점, 그 사이의 꺾이는 자리까지 지나는 판
  const len = T.map((p, i) => { const q = T[(i + 1) % 8]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), sum = len.reduce((s, l) => [...s, s.at(-1) + l], [0]), O2 = inset(T, -0.7), spotAt = (s) => { const i = Math.min(7, sum.findIndex((_, k) => s < sum[k + 1] || k === 7)), t = (s - sum[i]) / len[i], p = O2[i], q = O2[(i + 1) % 8]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
  const panel = (s0, s1, l0, l1, t0, t1, skin = O) => { const cuts = [s0, ...sum.filter((s) => s > s0 + 0.2 && s < s1 - 0.2), s1], f = (s, p, q) => p + ((q - p) * (s - s0)) / (s1 - s0); for (let i = 0; i + 1 < cuts.length; i++) { const [c, d] = [cuts[i], cuts[i + 1]], [p, q] = [spotAt(c + 0.001), spotAt(d - 0.001)]; m.wall(p, q, f(c, l0, l1), f(c, t0, t1), skin, { lowB: f(d, l0, l1), highB: f(d, t0, t1) }); if (n) { const k = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(-(q[1] - p[1]) / k) * 0.7, ((q[0] - p[0]) / k) * 0.7], r = [p[0] + e[0], p[1] + e[1]], w = [q[0] + e[0], q[1] + e[1]]; if (!i) m.wall(r, p, f(c, l0, l1), f(c, t0, t1), O); if (i + 2 === cuts.length) m.wall(q, w, f(d, l0, l1), f(d, t0, t1), O); m.plate([[...p, f(c, t0, t1)], [...q, f(d, t0, t1)], [...w, f(d, t0, t1)], [...r, f(c, t0, t1)]], CHALK); m.plate([[...r, f(c, l0, l1)], [...w, f(d, l0, l1)], [...q, f(d, l0, l1)], [...p, f(c, l0, l1)]], CHALK); } } };
  const c0 = sum[1], c1 = sum[5], w1 = sum[6], s1 = sum[7], end = sum[8];
  for (const a of [[0.4, 21, 25, 20, 49, 49], [25, 32.6, 20, 20, 50, 56], [35.6, c0 + 6.6, 20, 21, 56, 56], [c0 + 8, c0 + 15.4, 20.4, 25, 56, 56], [c0 + 17, c0 + 21.6, 25, 25, 56, 58.6], [c1 + 10, c1 + 15.6, 25, 25, 61, 61], [c1 + 17.4, c1 + 24, 25, 22, 61, 57.6], [c1 + 26, w1 - 0.6, 22, 22, 56, 56], [w1 + 2, w1 + 15, 21, 25, 56, 56], [w1 + 17, w1 + 24, 25, 25, 50, 56], [w1 + 27, w1 + 42, 25, 20, 58, 58], [w1 + 44, w1 + 50, 20, 20, 56, 52], [w1 + 53, s1 + 8, 20, 25, 56, 56], [s1 + 14, s1 + 27, 24, 20, 58, 58], [s1 + 31, s1 + 40, 20, 24, 50, 56], [s1 + 43, end - 0.4, 24, 20, 56, 56]]) panel(...a);
  // 오목한 모서리 끝의 가장 높은 판과 옥상의 흰 이름판
  const e0 = c1 - 8.8, e1 = c1 + 7.6; panel(e0, e1, 25, 25, 68.4, 68.4); { const p = spotAt(e0), q = spotAt(c1 - 0.001), r = spotAt(e1); m.cap([p, q, r, [r[0] + 9, r[1] + 2], [p[0] + 3, p[1] - 6]], n ? 67.6 : 68.4, "roof"); if (n) { m.wall(r, [r[0] + 9, r[1] + 2], H - 1.6, 68.4, O); m.wall([r[0] + 9, r[1] + 2], [p[0] + 3, p[1] - 6], H - 1.6, 68.4, O); m.wall([p[0] + 3, p[1] - 6], p, H - 1.6, 68.4, O); } }
  m.box(-35.2, -13.5, 7, 15, 66.5, 75, CHALK); m.sign("MARIO", -38.75, -12, 69.6, 180, 4, { ink: "#C22A28", glow: 3, most: 12 }); for (const [a, b, t] of [[-24, -2, 79], [6, 12, 75]]) for (const s of [-1, 1]) m.lathe(a + s * 1.1, b, [[0.85, H - 2], [0.85, t]], "guMcStack", { n: n ? 10 : 6 });
  { const k = (c1 - 0.5 + e0) / 2, [a, b] = spotAt(k), f = 117.6; m.sign("MARIO", a, b, 62.6, f, 3.2, { ink: "#A82A26", glow: 3.2, most: 8.4, out: 0.25 }); if (n) { m.sign("Outlet", a, b, 60.6, f, 1.5, { ink: "#A82A26", glow: 3, most: 5, out: 0.25 }); const w = [Math.cos((f * Math.PI) / 180), Math.sin((f * Math.PI) / 180)]; m.box(a + w[0] * 0.2, b + w[1] * 0.2, 6.6, 0.24, 26.4, 47, RED, { turn: f + 90 }); upright(m, "MARIO", a + w[0] * 0.36, b + w[1] * 0.36, 44.5, f, 2.7, { ink: "#F0E9DF", glow: 0.9, out: 0.08 }); } }
  if (!n) return;
  m.cap(inset(T, 0.5), H - 1.55, "lawn"); m.ring(inset(T, 0.3).reverse(), H - 1.6, H, G); for (const [a, b] of [[-31.8, -20], [-38.4, -20], [-31.8, -7], [-38.4, -7]]) m.column(a, b, 0.25, H - 1.6, 66.5, PALE, { n: 6 }); m.wall([-36, -21.15], [-34.4, -21.15], 67, 74.6, CHALK); m.sign("MARIO", -35.2, -21.1, 69.6, -90, 2, { ink: "#C22A28", glow: 3, most: 6 });
  panel(c1 - 1.6, c1 + 2.4, 45, 45, 59, 59, G); m.ring(inset(base, -0.22), D - 0.7, D + 0.15, CHALK); m.ring(inset(base, -0.18), 11.7, 12.15, CHALK); m.cap(inset(base, -0.22), D + 0.14, CHALK, { holes: [[...inset(base, 0.6)]] });
  // 오목한 곳의 큰 유리 들머리
  { const [p, q, r] = [base[2], base[3], base[4]], o = 0.16, g = (a, b, h0, h1, skin) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = [((b[1] - a[1]) / l) * o, (-(b[0] - a[0]) / l) * o]; m.wall([a[0] + k[0], a[1] + k[1]], [b[0] + k[0], b[1] + k[1]], h0, h1, skin); }; g(p, q, 0, 16, G); g(q, r, 0, 16, G); g([q[0] + 2, q[1] + 3], q, 0, 3.6, "door"); g(q, [q[0] - 3, q[1] - 2.7], 0, 3.6, "door"); const c = [q[0] + (p[0] - q[0]) * 0.8, q[1] + (p[1] - q[1]) * 0.8], d = [q[0] + (r[0] - q[0]) * 0.8, q[1] + (r[1] - q[1]) * 0.8], v = [-3.3, 3.1]; m.plate([[c[0] + v[0], c[1] + v[1], 6.6], [d[0] + v[0], d[1] + v[1], 6.6], [...d, 7.4], [...q, 7.4], [...c, 7.4]], "greenhouse", { both: true }); m.rod([c[0] + v[0], c[1] + v[1], 6.6], [d[0] + v[0], d[1] + v[1], 6.6], 0.16, PALE); m.sign("MARIO OUTLET", (p[0] + r[0]) / 2 - 1.1, (p[1] + r[1]) / 2 + 1.1, 4.6, 133, 1.1, { ink: "#F2ECE2", glow: 3, most: 9, out: 1.2, paper: "#B23A2E" }); }
  // 마당의 은빛 굴뚝 조각 셋
  for (const [a, b, t] of [[-37.5, 22, 12], [-32.4, 15.6, 7], [-43, 13.4, 11.4]]) { const h = m.foot(a, b); m.lathe(a, b, [[1.05, h - 0.4], [1.02, h + t * 0.5], [1.08, h + t]], "guMcSteel", { n: m.lod ? 8 : 16 }); m.solid(rect(a - 0.9, b - 0.9, a + 0.9, b + 0.9), h + t); }
  // 2관으로 건너가는 유리 다리
  m.prism(rect(34.7, 3.4, 74, 8), 8.6, 12.6, "clear", CHALK, { under: WHITE }); for (let i = 0; i < 6; i++) { m.rod([35 + i * 6.4, 3.3, i % 2 ? 12.6 : 8.6], [41.4 + i * 6.4, 3.3, i % 2 ? 8.6 : 12.6], 0.14, CHALK, { sides: 4 }); m.rod([35 + i * 6.4, 8.1, i % 2 ? 12.6 : 8.6], [41.4 + i * 6.4, 8.1, i % 2 ? 8.6 : 12.6], 0.14, CHALK, { sides: 4 }); } m.column(54, 5.7, 0.6, -6, 8.6, PALE, { n: 8 });
  for (const [a, b] of [[-6, 20], [6, 0], [-14, -12]]) m.tree(a, b, 3, 4, H - 1.5); plant(m, H - 1.6, [[14, -14, 16, 14, 4, "guMcPanel"], [16, 12, 8, 14, 3, "louver"]]); m.spot([-24, -2, 80], "red"); if (!m.lod) { for (const [a, b] of [[-31, 20], [-40, 11], [-43, -4], [-43, -18], [-8, 32], [14, 32]]) m.pool(a, b, 9, 0.8); m.wash(base[5], base[6], 0.5, D, "warm", { power: 0.18 }); m.wash(base[0], base[1], 0.5, D, "warm", { power: 0.18 }); }
}

// ── 금천구청: 기둥 위에 길게 뜬 유리 몸(들쭉날쭉 나온 유리 판, 가로로 파인 틈, 비스듬히 뚫린 큰 구멍, 서쪽 끝의 빈 유리방)과 다리 위에 올라선 은빛 구의회 상자 ──
export function geumcheon(m) {
  put(m, -8705.6, -5481.8, 17.65, 90, 50); level(m, -30, -22); const f = -10.4, k = 11.7, top = 58, lo = 20, n = near(m), F = "guGcFrit", B = "guGcBlue", D = "guGcDark", X = "guGcSilver", I = "guGcTimber", E = 57;
  // 떠 있는 유리 몸: 구멍의 왼쪽과 오른쪽, 구멍 위를 잇는 띠
  const L = rect(-29, f, 32, k), A = [[-47, f], [-29, f], [-29, k], [-47, k]], R = rect(46, f, E, k), low = rect(-12, f, 21, k - 1);
  m.ring(A, lo, top, "guGcAtrium", (i) => (i === 1 ? null : {})); m.ring(L, lo, top, B, (i) => (i === 1 ? { skin: D } : i === 3 ? null : {})); m.ring(R, lo, top, B, (i) => (i === 3 ? { skin: D } : {})); m.wall([32, f], [46, f], 51.5, top, B); m.wall([46, k], [32, k], 51.5, top, B); m.wall([32, 5], [46, 5], 28, 51.5, D); m.ring(low, 13.6, lo, "guGcLouver"); m.cap(rect(-47, f, E, k), n ? top - 1 : top, "guDeck"); m.solid(rect(-47, f, E, k), top);
  // 아래층: 처마 판 밑에 유리와 나무 살, 서쪽의 구의회, 동쪽의 낮은 몸
  const P = rect(-50, -13, 19, 11), Q = rect(38, -11, 67, 10.4); m.ring(P, -10, 0, D); m.ring(P, 0, 5, "guHall"); m.ring(P, 5, 13.6, I); m.cap(P, 13.6, "guDeck"); m.solid(P, 13.6); m.prism(rect(-50, -18.5, 33, 11), 13.6, 14.5, X, "guDeck", { under: WHITE });
  m.ring(Q, -10, 0, D); m.ring(Q, 0, 13, X, (i) => (i === 1 || i === 2 ? { skin: "guGcAtrium" } : {})); m.wall([52, -11.1], [67, -11.1], 1, 13, "guGcAtrium"); m.cap(Q, 13, "roofGreen"); m.solid(Q, 13);
  const w = -72, e = -51, s = -23, N = 2, c0 = 5, c1 = 21; m.box((w + e) / 2, (s + N) / 2, e - w, N - s, 18.8, c1, X, { roof: "guHdBrim", under: WHITE }); m.box((w + e) / 2, (s + N) / 2, e - w, N - s, c0, 6.2, X, { roof: "guDeck", under: WHITE }); m.wall([w, N], [w, s], c0, c1, X); m.solid(rect(w, s, e, N), c1);
  m.sign("금천구청", -15.2, f - 1, 51.6, -90, 3.8, { ink: "#F1F2EE", glow: 3.2, most: 17, out: 0.25 });
  if (!n) { m.wall([w, s + 4], [e, s + 4], 6.2, 18.8, I); m.wall([e, N], [w, N], 6.2, 18.8, I); return; }
  // 앞면의 나온 유리 판들 사이로 파인 틈이 지난다
  const out = 0.9, face = (list, b, d) => { for (const [a0, a1, h0, h1] of list) { const y = b + d * out, [p, q] = d < 0 ? [a0, a1] : [a1, a0]; m.wall([p, y], [q, y], h0, h1, F); m.wall([p, b], [p, y], h0, h1, F); m.wall([q, y], [q, b], h0, h1, F); m.plate([[p, y, h1], [q, y, h1], [q, b, h1], [p, b, h1]], CHALK); m.plate([[p, b, h0], [q, b, h0], [q, y, h0], [p, y, h0]], CHALK); } };
  face([[-28.8, -16, 20, 32.4], [-28.8, -16.6, 35, 57.4], [-12, -4.6, 18.6, 32.4], [-11.4, -4, 35, 58.4], [0.4, 10.4, 17.4, 32.4], [1, 9.6, 35, 58.8], [14.4, 20.6, 19, 48.4], [13.4, 19.6, 51, 58.4], [24.4, 31.8, 19, 48.4], [23.4, 30.6, 51, 58.8], [46.2, 50.8, 19.4, 58.4], [51.8, 57, 19.8, 57.6]], f, -1);
  face([[20, 31.6, 20, 57.6], [4, 16, 20, 40], [2, 13, 42.6, 58.4], [-16, 0, 20, 58], [-28.8, -19, 20, 50], [46.4, 56.8, 20, 58]], k, 1);
  for (const [a0, a1, h] of [[-23, 12.6, 32.4], [11, 31, 48.4]]) { m.wall([a0, f - 0.12], [a1, f - 0.12], h, h + 2.6, D); for (let i = 1; i < 4; i++) m.box(a0 + ((a1 - a0) * i) / 4, f - 0.3, 1, 0.5, h, h + 2.6, CHALK); }
  for (const a of [-29, 13, 32, 46]) m.box(a, f - 0.5, 0.35, 1.1, lo, top + 0.6, SILVER);
  // 큰 구멍의 비스듬한 옆면과 밑
  m.plate([[32.02, f, 28], [32.02, 5, 28], [32.02, 5, 51.5], [32.02, f, 51.5]], D); m.plate([[46, f, 51.5], [46, 5, 51.5], [41, 5, 28], [41, f + 3, 28]], "guGcGrid", { both: true }); m.cap(rect(32, f, 46, 5), 51.5, WHITE, { down: true, dim: 0.35 }); m.cap(rect(32, f + 1, 46, k), 28, "guDeck"); m.cap(rect(32, 5, 46, k), 27.2, WHITE, { down: true, dim: 0.35 }); m.wall([32, f + 1], [46, f + 1], 27.2, 29, X); m.wall([46, k], [32, k], 27.2, 51.5, B);
  m.cap(rect(-47, f, -12, k), lo, WHITE, { down: true, dim: 0.35 }); m.cap(rect(21, f, 32, k), lo, WHITE, { down: true, dim: 0.35 }); m.cap(R, lo, WHITE, { down: true, dim: 0.35 }); m.ring(rect(-46.6, f + 0.4, E - 0.4, k - 0.4).reverse(), top - 1, top, B);
  // 서쪽 끝 유리방의 흰 살과 북서쪽 모서리의 가로 차양
  for (const b of [f, -4.8, 0.7, 6.2, k]) m.rod([-47.25, b, lo], [-47.25, b, top], 0.2, CHALK, { sides: 4 }); for (const h of [lo, 29.5, 39, 48.5, top]) { m.rod([-47.25, f, h], [-47.25, k, h], 0.16, CHALK, { sides: 4 }); m.rod([-47, f - 0.2, h], [-29, f - 0.2, h], 0.16, CHALK, { sides: 4 }); } m.rod([-45.2, f - 0.25, lo], [-47, f - 0.25, top], 0.24, CHALK, { sides: 4 }); m.rod([-29.6, f - 0.25, 30], [-46, f - 0.25, 48], 0.16, CHALK, { sides: 4 });
  for (let i = 0; i < 11; i++) m.box(-48.4, 8.6, 2.6, 8.4, 22 + i * 3.3, 22.25 + i * 3.3, PALE);
  // 이름 옆의 해 무늬, 굵은 기둥들
  for (const [d, q] of [[-52, "#D8743A"], [-26, "#DD8A3C"], [0, "#D9603A"], [26, "#DD8A3C"], [52, "#D8743A"]]) { const t = (d * Math.PI) / 180, x = -26.6 + Math.sin(t) * 1.6, z = 53 + Math.cos(t) * 1.6; m.plate([[x - 0.5 * Math.cos(t), f - 1.12, z + 0.5 * Math.sin(t)], [x + 0.5 * Math.cos(t), f - 1.12, z - 0.5 * Math.sin(t)], [x + Math.sin(t) * 1.7, f - 1.12, z + Math.cos(t) * 1.7]], paint(q)); } m.plate([[-29, f - 1.12, 51.6], [-26.6, f - 1.12, 52.6], [-26.4, f - 1.12, 53.5]], paint("#4E8A55")); m.plate([[-26.4, f - 1.12, 53.3], [-26, f - 1.12, 52.4], [-24, f - 1.12, 51.6]], paint("#3F74A8"));
  for (const [a, b, t] of [[-30, f + 1.5, lo], [-15, f + 1.5, lo], [23.5, f + 1.5, lo], [30.5, f + 1.5, lo], [23.5, k - 1.5, lo], [30.5, k - 1.5, lo], [47.5, f + 1.5, lo], [55, f + 1.5, lo], [47.5, k - 1.5, lo], [55, k - 1.5, lo]]) m.column(a, b, 0.75, a > 40 ? 13 : a < 20 ? 14.5 : -8, t, "guGcPost", { n: m.lod ? 6 : 14 }); for (let i = 0; i < 9; i++) m.column(-46 + i * 9, -16.2, 0.4, 5, 13.6, "guGcPost", { n: 8 });
  // 2층 바닥이 앞으로 나온 길과 난간
  m.prism(rect(-50, -17.2, 33, -13), 4.2, 5, X, "guDeck", { under: WHITE }); m.box(-8.5, -17.1, 83, 0.12, 5, 6.1, "peaceRail"); for (let i = 0; i < 8; i++) m.column(-45 + i * 10.5, -16.2, 0.4, -8, 4.2, "guGcPost", { n: 8 });
  // 구의회 상자: 두 겹으로 갈라진 서쪽 벽, 남쪽으로 트인 테라스
  m.box(w + 1, s + 1, 2, 2, 6.2, 18.8, X); m.box(w + 0.5, -9, 1, 9, 6.2, 18.8, X); m.box(w - 0.45, -18.5, 0.9, 8.4, c0 + 0.4, c1 + 0.3, X); m.box(w - 0.35, -5.4, 0.7, 7.4, c0 + 0.4, c1 - 2, X); m.wall([w - 0.06, -10.2], [w - 0.06, -13.2], c0 + 0.6, 17.6, D); m.wall([w - 0.06, 1.6], [w - 0.06, -1.4], 13.6, 17.6, D); m.wall([w + 2, s + 4.6], [e, s + 4.6], 6.2, 13, I); m.cap(rect(w + 1, s + 4.6, e, N), 13, "guDeck"); m.wall([w + 2, -8], [e, -8], 13, 18.8, "guGcAtrium"); m.wall([e, N], [w, N], 6.2, 18.8, I); m.wall([e, s + 4.6], [e, N], 6.2, 13, I); m.wall([e, -8], [e, N], 13, 18.8, X); m.box((w + e) / 2, s + 0.1, e - w, 0.1, 6.2, 7.2, "peaceRail"); m.box(-60, -16, 7, 4, c1, c1 + 0.5, "greenhouse");
  for (const [a, b] of [[-69.5, -20], [-69.5, -9], [-69.5, -1], [-62, -20], [-54, -20]]) m.column(a, b, 0.7, -9, c0, "guGcPost", { n: 12 }); m.rod([-58.5, -21, -0.6], [-56, -20, c0], 0.5, SILVER); m.ring(rect(-66, -14, -50, 1), -8, 5, "guHall");
  m.lathe(-60.5, -4, [[4.2, c1], [3.7, c1 + 1.6], [2.4, c1 + 2.8], [0.1, c1 + 3.4]], CHALK, { n: 20, smooth: true }); { const y = -18.5, z = 17.4, g = [w - 1, y, z]; m.plate(Array.from({ length: 12 }, (_, i) => { const t = (-i * Math.PI) / 6; return [g[0], g[1] + 1.15 * Math.cos(t), g[2] + 1.15 * Math.sin(t)]; }), paint("#A88B4E"), { both: true }); }
  // 앞뜰: 소나무와 흰 기념 조형물
  for (const [a, b, t] of [[-61, -31, 11], [-52, -34, 12], [-44, -30, 10], [-34, -34, 11], [-57, -40, 9]]) m.tree(a, b, t, 3); { const h = m.foot(-63, -46); m.box(-63, -46, 2.6, 1.6, h - 1, h + 8, CHALK); const u = Array.from({ length: 13 }, (_, i) => { const t = (i * Math.PI) / 12; return [-63 + 5.4 * Math.cos(t), -46, h + 4.6 * Math.sin(t) - 0.4]; }); for (let i = 0; i < 12; i++) m.rod(u[i], u[i + 1], 0.4, i === 3 ? paint("#B8473C") : i === 8 ? paint("#4E8A55") : CHALK, { sides: 6 }); m.solid(rect(-64.4, -47, -61.6, -45), h + 8); }
  // 옥상의 흰 기계실과 뜰, 불빛
  plant(m, top - 1, [[-34, 0, 16, 14, 2, "louver"], [6, 3, 14, 11, 4.4, X], [18, 1, 10, 14, 5.4, X], [51, 3, 8, 8, 3.4, X]]); m.cap(rect(-20, f + 0.8, 50, f + 5), top - 0.94, "lawn"); if (!m.lod) { for (let i = 0; i < 6; i++) m.pool(-44 + i * 13, -17, 8, 0.7); for (const a of [-66, -56]) m.pool(a, -14, 8, 0.7); } m.wash([w - 0.5, N], [w - 0.5, s], c0, c1, "white", { power: 0.14 });
}

// ── 코레일유통 본사: 흰 세로살을 두른 파란 유리 탑. 네거리 쪽 모서리가 허리에서 잘려 위쪽 상자가 기둥 위에 떠 있고, 앞에는 유리 상자 기단 ──
export function korailretail(m) {
  put(m, -8126.7, 2153.3, 158.7, 60, 60); level(m, -20, -37); const n = near(m), G = "guKrBlue", L = "guKrBlock", Z = "guKrFin", X = "guKuPanel", D = "guHdDark", roof = 91, top = 96, a0 = -18.8, a1 = 27.5, b0 = -31, b1 = 3.5, cut = -9.4;
  // 탑: 잘리지 않은 서쪽 몸, 아래쪽 물러난 덩이, 위에 뜬 상자
  const W = rect(cut, b0, a1, b1); m.ring(W, -9, 0, D); m.ring(W, 0, roof, G, (i) => (i === 3 ? { skin: L } : {})); m.solid(W, roof); const K = rect(a0 + 0.6, b0 + 1, cut, b1 - 5.6); m.ring(K, 16.2, 68, L, (i) => (i === 1 ? null : {})); m.cap(K, 68, "guDeck"); m.solid(K, 68);
  const U = rect(a0, b0, cut, b1); m.ring(U, 75.6, roof, G, (i) => (i === 1 ? null : i === 3 ? { skin: Z } : {})); m.cap(rect(a0, b0, a1, b1), n ? roof - 3 : roof, "guDeck"); m.cap(U, 75.6, PALE, { down: true, dim: 0.2 });
  // 기단: 기둥 위에 올라앉은 유리 상자와 가운데 뜰
  const P = [[-31.5, -31.9], [-6, -31.9], [-6, b1], [a1, b1], [31.9, b1], [27, 35], [-31.2, 25.7]], hole = rect(-15, 8, 7, 19); m.ring(P, 6.6, 14.6, "guKrPod", (i) => (i === 2 ? null : {})); m.cap(P, n ? 13.8 : 14.6, "guDeck", { holes: [hole] }); m.ring([...hole].reverse(), 0, 14.6, L); m.cap(P, 6.6, WHITE, { down: true, dim: 0.35, holes: [hole] }); m.cap(hole, 0.3, "lawn");
  const Q = [[-26.5, -27], [-6, -27], [-6, b1], [31, b1], [26.4, 34.2], [-27, 25]]; m.ring(Q, -9, 0, D); m.ring(Q, 0, 6.6, "guHall", (i) => (i === 2 ? null : i > 2 && i < 5 ? { skin: X } : {})); m.solid(P, 14.6);
  m.sign("KORAIL", 5.6, b0 - 0.6, 86.6, -90, 4, { ink: "#1F4E9E", glow: 3, most: 15, out: 0.3 }); m.sign("KORAIL", a0 - 0.6, -10, 85.4, 180, 3.4, { ink: "#2A7FB4", glow: 3, most: 13, out: 0.3 });
  if (!n) return;
  m.sign("코레일유통", 19.6, b0 - 0.6, 86.6, -90, 2.5, { ink: "#262D38", glow: 2.8, most: 12, out: 0.3 }); m.sign("코레일유통", -18.75, -23.4, 85.6, 180, 2.2, { ink: "#3F4B52", glow: 2.6, most: 9, out: 0.8 });
  // 세로살: 앞면과 뜬 상자의 옆면. 살은 유리 위로 더 솟는다
  const step = m.lod ? 4.62 : 1.54, V = paint("#6F92B0"), fin = (p, q, h0, h1, d, c0 = CHALK) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.round(l / step), e = [((q[1] - p[1]) / l) * d, (-(q[0] - p[0]) / l) * d], w = [((q[0] - p[0]) / l) * 0.07, ((q[1] - p[1]) / l) * 0.07]; for (let i = 0; i <= k; i++) { const c = [p[0] + ((q[0] - p[0]) * i) / k, p[1] + ((q[1] - p[1]) * i) / k], o = [c[0] + e[0], c[1] + e[1]]; m.wall([c[0] - w[0], c[1] - w[1]], [o[0] - w[0], o[1] - w[1]], h0, h1, c0); m.wall([o[0] - w[0], o[1] - w[1]], [o[0] + w[0], o[1] + w[1]], h0, h1, CHALK); m.wall([o[0] + w[0], o[1] + w[1]], [c[0] + w[0], c[1] + w[1]], h0, h1, c0); } };
  fin([a0, b0], [cut, b0], 75.6, top, 0.5); fin([cut + step, b0], [a1, b0], 7.4, 87.4, 0.22, V); fin([cut + step, b0], [a1, b0], 87.4, top, 0.4); fin([a0, b1], [a0, b0], 75.6, top, 0.5); fin([a1, b0], [a1, b1], 14.6, top, 0.22, V); fin([-31.5, -31.9], [-6, -31.9], 6.4, 15.4, 0.4); fin([-31.2, 25.7], [-31.5, -31.9], 6.4, 15.4, 0.4);
  // 유리 난간벽 위쪽의 밝은 띠와 옥상 안쪽
  for (const [p, q] of [[[a0, b0], [a1, b0]], [[a1, b0], [a1, b1]], [[a1, b1], [a0, b1]], [[a0, b1], [a0, b0]]]) { m.wall(p, q, roof, top - 0.8, "clear"); m.wall(q, p, roof - 3, top - 0.8, "clear"); }
  // 잘린 자리의 흰 테두리와 네 기둥
  m.box(cut - 0.05, b0 - 0.35, 0.5, 0.7, 14.6, 75.6, CHALK); m.box((a0 + cut) / 2, b0 - 0.3, cut - a0, 0.6, 75.2, 75.9, CHALK); m.box(a0 - 0.3, (b0 + b1) / 2, 0.6, b1 - b0, 75.2, 75.9, CHALK); for (let i = 0; i < 4; i++) m.column(a0 + 2, b0 + 2.6 + i * 7.6, 0.75, 68, 75.6, "guGcPost", { n: m.lod ? 6 : 14 }); for (let i = 0; i < 4; i++) m.column(a0 + 2, b0 + 2.6 + i * 7.6, 0.7, 13.8, 16.2, "guGcPost", { n: 8 }); m.cap(K, 16.2, WHITE, { down: true, dim: 0.35 }); m.wall([cut - 0.02, b1 - 5.6], [cut - 0.02, b0], 68, 75.6, "guHdGlass");
  // 기단 밑의 굵은 기둥, 들머리 차양, 깃대
  for (const [a, b] of [[-30, -30.2], [-22, -30.2], [-14, -30.2], [-7.4, -30.2], [-30, -21], [-30, -11], [-30, 0], [-30, 11], [-30, 23]]) m.column(a, b, 0.75, -9, 6.6, "guGcPost", { n: m.lod ? 6 : 14 }); m.prism(rect(-6, -35, 16, -31.6), 6.2, 6.9, X, "roof", { under: WHITE }); for (const a of [2, 14]) m.column(a, -34, 0.3, -8, 6.2, "guGcPost", { n: 8 }); m.wall([3, -31.12], [12, -31.12], 0, 4.4, "door", { v: 0 }); m.wall([-6, -31.08], [a1, -31.08], 0, 6.2, "guHall");
  for (let i = 0; i < 3; i++) { const a = -16.5 + i * 2.2; m.rod([a, -29.5, 13.8], [a, -29.5, 27], 0.09, CHALK, { sides: 5 }); m.plate([[a, -29.5, 24.8], [a + 1.9, -29.7, 24.6], [a + 1.9, -29.7, 26.2], [a, -29.5, 26.6]], WHITE, { both: true }); }
  // 옥상의 헬기장과 기계 자리, 기단 위의 뜰
  helipad(m, 4, -14, roof - 2.9, 6, CHALK); plant(m, roof - 3, [[4, -26, 34, 5, 3, "louver"], [-13.6, -13, 6, 22, 3, "louver"], [22, -13, 6, 22, 3, "louver"]]); m.cap(rect(-30, -24, -20.6, 14), 13.92, "lawn"); for (const [a, b] of [[-27, -20], [-24, -8], [-27, 4], [-14, 23], [2, 26], [16, 24]]) m.tree(a, b, 4, 4, 13.9); m.ring(inset(P, 0.3).reverse(), 13.8, 14.6, X); m.spot([a0 + 0.5, b0 + 0.5, top + 0.4], "red"); m.spot([a1 - 0.5, b1 - 0.5, top + 0.4], "red");
  if (!m.lod) for (const [a, b] of [[-28, -33], [-16, -33], [8, -34], [-32, -14], [-32, 6]]) m.pool(a, b, 9, 0.8); m.wash([-31.6, 25.6], [-31.6, -31.8], 6.6, 14.6, "white", { power: 0.14 });
}

// ── 전문건설회관: 모서리를 접은 여덟모 돌 탑. 면마다 가운데는 짙은 유리, 양옆은 띠창이고 꼭대기는 층층이 줄어든 여덟모 단과 비스듬한 유리 지붕 ──
export function specialtyhall(m) {
  put(m, -6160, -1579.2, -10.06, 46, 65); level(m, 0, 35); const n = near(m), T = "guJgStone", G = "guJgGlass", Y = "guJgBay", X = "guJgBase", R = 22.6, shaft = 102, up = 3.8, rim = paint("#BDB3A6", MADE.stone), rib = paint("#C9CBC8", MADE.metal);
  const oct = (r, c, a = 0, b = 9.2) => [[c - r, -r], [r - c, -r], [r, c - r], [r, r - c], [r - c, r], [c - r, r], [-r, r - c], [-r, c - r]].map(([x, y]) => [a + x, b + y]), ring = (s, a = 0) => oct(R - s, 9.5 - 0.586 * s, a);
  const P = rect(-23.2, -32.3, 23.2, 32.4), O = ring(0), go = (p, q, d, e = 0) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [p[0] + u[0] * d + u[1] * e, p[1] + u[1] * d - u[0] * e]; };
  m.ring(P, -10, 0, rim); m.ring(P, 0, 24, X); m.cap(P, n ? 23 : 24, "guDeck"); if (n) m.ring([...P].reverse(), 23, 24, rim); m.solid(P, 24);
  if (!n) { m.ring(O, 23, shaft, G, (i) => (i % 2 ? {} : { skin: T })); m.cap(O, shaft, "guDeck"); m.solid(O, shaft); }
  else {
    O.forEach((p, i) => { const q = O[(i + 1) % 8], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (i % 2) { m.wall(p, q, 23, shaft, G); return; }
      const s = 5.8, a = go(p, q, s), b = go(p, q, l - s); m.wall(p, a, 23, shaft, T); m.wall(b, q, 23, shaft, T); m.wall(a, b, 23, shaft, G);
      const c = go(p, q, l / 2 - 4), d = go(p, q, l / 2 + 4), e = go(p, q, l / 2 + 4, 1), f = go(p, q, l / 2 - 4, 1); m.wall(c, f, 23, shaft - 4, Y); m.wall(f, e, 23, shaft - 4, Y); m.wall(e, d, 23, shaft - 4, Y); m.cap([c, f, e, d], shaft - 4, rib); for (const t of [e, f]) m.rod([...t, 23], [...t, shaft - 3.4], 0.16, rib, { sides: 4 }); for (const t of [a, b]) m.rod([...t, 23], [...t, shaft], 0.22, rim, { sides: 4 }); });
    m.solid(O, shaft); m.cap(O, shaft, "guDeck");
  }
  // 꼭대기: 한 층씩 물러난 네 단, 단마다 밝은 돌 띠
  for (let k = 1; k <= 4; k++) { const r = ring(2.2 * k), h = shaft + up * (k - 1); m.ring(r, h, h + up, k % 2 ? G : "guJgTier"); m.cap(r, h + up, "guDeck"); m.solid(r, h + up); }
  if (n) for (let k = 0; k <= 4; k++) { const r = ring(2.2 * k), h = shaft + up * k, o = ring(2.2 * k - 0.25); m.ring(o, h - 0.9, h + 0.9, rim); m.ring([...ring(2.2 * k + 0.15)].reverse(), h, h + 0.9, rim); m.cap(o, h + 0.9, rim, { holes: [ring(2.2 * k + 0.15)] }); m.cap(o, h - 0.9, rim, { down: true, dim: 0.3, holes: [r] }); }
  // 비스듬한 지붕: 여덟모 바닥에서 동쪽으로 조금 치우친 헬기장으로 모인다
  const h0 = shaft + up * 4, h1 = 125, lowR = ring(9), topR = oct(6.6, 2.4, 3, 9.2); lowR.forEach((p, i) => { const j = (i + 1) % 8, q = lowR[j], a = topR[i], b = topR[j]; m.plate([[...p, h0], [...q, h0], [...b, h1], [...a, h1]], "guJgSlope"); if (n) { m.rod([...p, h0], [...a, h1], 0.2, rib, { sides: 4 }); m.rod([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, h0], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, h1], 0.1, rib, { sides: 4 }); } });
  m.prism(rect(-3.5, 2.2, 13, 16.2), h1 - 0.8, h1 + 0.6, "roofGreen", "roofGreen", { under: rib }); m.box(8.6, 9.2, 7, 12, h0, h1 - 0.8, "louver");
  if (!n) return;
  helipad(m, 6.5, 9.2, h1 + 0.75, 5, "roofGreen"); for (const [a, b, h] of [[-15.5, -6, 1], [-14, -3.6, 2], [-11.6, -4.4, 2]]) m.box(a, b, 3, 2.6, shaft + up * (h - 1), shaft + up * (h - 1) + 2.4, "louver", { turn: 0.785 }); m.spot([-3, 2.6, h1 + 1.2], "red"); m.spot([12.6, 15.8, h1 + 1.2], "red");
  // 들머리: 남쪽 큰길은 땅이 높아 두 층 위에, 북쪽은 맨 아래층에 문이 있다
  const s = Math.max(0, m.foot(0, -34)); m.prism(rect(-8, -37.2, 8, -32.2), s + 5, s + 5.8, "guPanel", "roof", { under: WHITE }); for (const a of [-7, 7]) m.column(a, -36.4, 0.4, s - 3, s + 5, "guGcPost", { n: 10 }); m.wall([-6, -32.42], [6, -32.42], s - 0.5, s + 4.4, "door", { v: 0 }); m.sign("전문건설회관", 0, -32.4, s + 7.6, -90, 1.5, { ink: "#E8E6DE", glow: 2.6, most: 12, out: 0.25 });
  m.prism(rect(-9, 32.3, 9, 37.4), 5, 5.8, "guPanel", "roof", { under: WHITE }); for (const a of [-8, 8]) m.column(a, 36.6, 0.4, -5, 5, "guGcPost", { n: 10 }); m.wall([6, 32.52], [-6, 32.52], 0, 4.6, "door", { v: 0 }); m.sign("전문건설회관", 0, 32.5, 20.4, 90, 1.7, { ink: "#E8E6DE", glow: 2.6, most: 13, out: 0.25 });
  for (const [a, b] of [[-23.2, -32.3], [23.2, -32.3], [23.2, 32.4], [-23.2, 32.4]]) m.box(a, b, 1.6, 1.6, -9, 24.6, rim); m.cap(rect(-20, -29, 20, -17), 23.1, "lawn"); for (const [a, b] of [[-16, -24], [-6, -26], [5, -22], [15, -25]]) m.tree(a, b, 4.5, 4, 23.1); for (const a of [-17, 17]) m.tree(a, 38, 8, 2);
  if (!m.lod) { m.pool(0, 35, 10, 0.9); m.pool(0, -35, 9, 0.9); for (const a of [-16, 16]) m.pool(a, 35, 8, 0.6); }
}

// ── 현대지식산업센터: 엇갈려 선 두 유리 탑(길 쪽 탑은 푸른 유리, 뒤 탑은 흰 띠와 모서리 구멍)과 안뜰을 두른 기단, 뜰로 뚫린 높은 문 ──
export function hyundaijisik(m) {
  put(m, -8689.9, -4146.6, 175.2, 104, 140); level(m, -6, -48); const n = near(m), C = "guHjCurtain", L = "guHjStripe", D = "guHjSlot", K = "guHjGlass", Q = "guHjStone", W = "guHjCrown", roof = 109.2, top = 118, pod = 37.8, gate = 12.6;
  const N = rect(4.4, -64, 45.6, -10.5), Z = rect(-33, 16.5, 9, 69.5), crown = (r) => { m.cap(r, roof, "guDeck"); m.ring(r, roof, top, W); if (n) { m.ring([...inset(r, 0.3)].reverse(), roof, top, W); m.cap(r, top, CHALK, { holes: [inset(r, 0.3)] }); } m.solid(r, top); };
  // 길 쪽 탑: 북쪽 면은 온통 푸른 유리, 동쪽 면은 띠창과 짙은 돌 홈, 그 위와 모서리는 다시 유리
  m.ring(N, -9, 0, D); m.wall([4.4, -64], [45.6, -64], 0, 8.4, "guHall"); m.wall([4.4, -64], [45.6, -64], 8.4, roof, C); m.wall([45.6, -64], [45.6, -46], 0, roof, C); m.wall([45.6, -46], [45.6, -13], pod, roof, L); m.wall([45.6, -13], [45.6, -10.5], 0, roof, D); m.wall([45.6, -10.5], [4.4, -10.5], 0, roof, L); m.wall([4.4, -10.5], [4.4, -52.4], 0, 92.4, L); m.wall([4.4, -52.4], [4.4, -55.6], 0, 92.4, D); m.wall([4.4, -55.6], [4.4, -64], 0, 92.4, C); m.wall([4.4, -10.5], [4.4, -64], 92.4, roof, C); crown(N);
  // 뒤 탑: 네 면이 흰 띠. 북동쪽 모서리의 세 층을 비웠다
  const lo = 71.4, hi = 84, u = 10.5, v = 9; m.ring(Z, -9, 0, D); m.wall([-33, 16.5], [9, 16.5], 0, lo, L); m.wall([-33 + u, 16.5], [9, 16.5], lo, hi, L); m.wall([-33, 16.5], [9, 16.5], hi, roof, L); m.wall([9, 16.5], [9, 33], 0, roof, C); m.wall([9, 33], [9, 69.5], 0, roof, L); m.wall([9, 69.5], [-33, 69.5], 0, roof, L); m.wall([-33, 69.5], [-33, 63.5], 0, roof, C); m.wall([-33, 63.5], [-33, 60.5], 0, roof, D); m.wall([-33, 60.5], [-33, 16.5], 0, lo, L); m.wall([-33, 60.5], [-33, 16.5 + v], lo, hi, L); m.wall([-33, 60.5], [-33, 16.5], hi, roof, L);
  m.wall([-33, 16.5 + v], [-33 + u, 16.5 + v], lo, hi, D); m.wall([-33 + u, 16.5 + v], [-33 + u, 16.5], lo, hi, D); { const h = rect(-33, 16.5, -33 + u, 16.5 + v); m.cap(h, lo, "guDeck"); m.cap(h, hi, WHITE, { down: true, dim: 0.35 }); } crown(Z);
  // 기단: 북쪽 유리 날개는 서쪽 절반이 기둥 위에 떠서 안뜰로 드는 문이 되고, 동쪽 날개와 서쪽 날개는 돌벽에 큰 창
  const a0 = -45.3, g = -17, b0 = -46.2, b1 = -28, E = [[a0, b0], [4.4, b0], [4.4, b1], [-29, b1], [-29, 16.5], [-33, 16.5], [-33, 34.8], [a0, 34.8]], V = [[4.4, -10.5], [32.5, -10.5], [32.5, 50.9], [17.8, 50.9], [17.8, 69], [9, 69], [9, 16.5], [4.4, 16.5]], S = rect(45.6, -46, 50.8, -10.5);
  m.wall([a0, b0], [g, b0], 0, gate, K); m.wall([a0, b0], [4.4, b0], gate, pod, K); m.wall([4.4, b1], [-29, b1], gate, pod, K); m.wall([g, b1], [-29, b1], 0, gate, K); m.wall([g, b0], [g, b1], 0, gate, "guHall"); m.wall([-29, b1], [-29, 16.5], 0, pod, K); m.wall([-33, 34.8], [a0, 34.8], 0, pod, Q); m.wall([a0, 34.8], [a0, b0 + 9], 0, pod, Q); m.wall([a0, b0 + 9], [a0, b0], 0, pod, K); m.cap(rect(g, b0, 4.4, b1), gate, WHITE, { down: true, dim: 0.35 });
  m.ring(V, 0, pod, Q, (i) => (i === 5 || i === 6 ? null : i === 7 ? { skin: K } : {})); m.ring(S, 0, pod, Q, (i) => (i === 3 ? null : {})); for (const r of [E, V, S]) { m.ring(r, -9, 0, D); m.cap(r, n ? pod - 1.2 : pod, "guDeck"); if (n) m.ring([...r].reverse(), pod - 1.2, pod, CHALK); } m.solid([[a0, b0], [g, b0], [g, b1], [-29, b1], [-29, 34.8], [a0, 34.8]], pod); m.solid(V, pod); m.solid(S, pod);
  m.sign("현대지식산업센터", -6.4, b0 - 0.1, 14, -90, 1.7, { ink: "#EDEFEF", glow: 3, most: 18, out: 0.25 });
  if (!n) return;
  // 문의 흰 기둥, 북쪽 탑의 처마와 푸른 유리 상자, 구멍의 기둥
  for (const [a, b] of [[-11.5, b0 + 2.4], [-8.5, b0 + 2.4], [-2, b0 + 2.4], [1, b0 + 2.4], [-11.5, b1 - 2.4], [-1, b1 - 2.4]]) m.column(a, b, 0.75, -8, gate, CHALK, { n: m.lod ? 6 : 14 }); m.column(-31.6, 17.9, 0.9, lo, hi, CHALK, { n: m.lod ? 6 : 14 }); m.prism(rect(2.6, -67.4, 47, -63.9), 8.4, 9, "guPanel", "roof", { under: WHITE }); for (const a of [15, 29]) { m.wall([a - 3, -64.12], [a + 3, -64.12], 0, 4.2, "door", { v: 0 }); } m.box(38.6, -64.9, 5.4, 1.8, 86, 104, K, { roof: SILVER, under: SILVER }); for (const h of [90.5, 95, 99.5]) m.box(38.6, -65, 5.7, 2, h - 0.15, h + 0.15, CHALK);
  m.wall([-12, b0 - 0.08], [-3, b0 - 0.08], 20.6, 20.9, CHALK); for (const h of [21, 29.4]) m.box((a0 + 4.4) / 2, b0 - 0.2, 4.4 - a0, 0.4, h - 0.12, h + 0.12, CHALK);
  // 옥상 기계실과 기단 위의 뜰
  for (const [a, b] of [[25, -36], [-12, 43]]) { m.box(a, b, 17, 22, roof, roof + 6.6, "guPanel", { roof: "guDeck" }); m.box(a - 3, b - 4, 9, 9, roof + 6.6, roof + 8, "louver"); m.cap(rect(a - 17, b - 23, a - 10.5, b + 22), roof + 0.06, "lawn"); } for (const r of [rect(-42, -43, -4, -31), rect(-42, -25, -32, 30), rect(12, -6, 29, 46)]) m.cap(r, pod - 1.12, "lawn"); for (const [a, b] of [[-38, -39], [-26, -35], [-12, -40], [-38, -14], [-35, 4], [-39, 22], [16, 2], [26, 14], [17, 28], [25, 42]]) m.tree(a, b, 4.6, 4, pod - 1.1);
  for (const [a, b] of [[4.9, -63.5], [45.1, -11], [-32.5, 17], [8.5, 69]]) m.spot([a, b, top + 0.4], "red");
  // 앞마당: 둥근 물, 나무
  { const h = m.foot(-20, -58); m.lathe(-20, -58, [[5.6, h - 3], [5.6, h + 0.6], [5.1, h + 0.6], [5.1, h + 0.35]], CHALK, { n: 24 }); m.cap(Array.from({ length: 24 }, (_, i) => { const t = (i * Math.PI) / 12; return [-20 + 5.1 * Math.cos(t), -58 + 5.1 * Math.sin(t)]; }), h + 0.35, paint("#53707C", MADE.glass)); m.lathe(-20, -58, [[2.2, h], [2.2, h + 1.1], [0.5, h + 1.2], [0.4, h + 2.2], [1, h + 2.3], [0.1, h + 2.5]], PALE, { n: 16 }); }
  for (const [a, b, t, k] of [[-42, -56, 7, 1], [-34, -64, 7, 1], [-33, -54, 8, 1], [-6, -66, 7, 1], [-2, -58, 9, 3], [1, -69, 10, 3], [10, -73, 7, 1], [22, -74, 7, 1], [34, -74, 7, 1]]) m.tree(a, b, t, k);
  if (!m.lod) { for (const [a, b] of [[-6, -44], [-6, -32], [-20, -50], [-34, -50], [15, -66], [29, -66]]) m.pool(a, b, 10, 0.8); } m.line([g, b0 - 0.15, gate + 0.1], [4.4, b0 - 0.15, gate + 0.1], "warm", { power: 0.5 });
}

// ── 대성 D-POLIS: 엇갈려 선 똑같은 두 판상 탑. 회색 벽에 띠창이 층층이 이어지고, 띠를 끊는 민벽과 꼭대기의 흰 살 지붕이 있다 ──
export function dpolis(m) {
  put(m, -10329.5, -2922.9, 18.78, 92, 106); level(m, -29, -50); const n = near(m), B = "guDpBand", G = "guDpGlass", W = "guDpWall", H = "guDpSlot", X = "guDpBase", roof = 121, step = 104, pod = 18.9, deck = paint("#94806C", MADE.wood), wide = 35.2, deep = 54.7;
  // 긴 벽을 북쪽 끝에서부터 나눈 폭과 겉
  const LONG = [[2, W], [2.4, H], [6.56, B], [1.7, W], [4.92, B], [5.4, W], [14, G], [4.6, W], [2, H], [1.6, W], [8.2, B], [1.32, W]], SHORT = [[0.9, W], [8.2, B], [2.1, W], [2.9, H], [7, G], [2.9, H], [2.1, W], [8.2, B], [0.9, W]];
  const run = (p, q, list, h0, h1) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); let d = 0; for (const [w, s] of list) { const a = d / l, b = (d + w) / l; m.wall([p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a], [p[0] + (q[0] - p[0]) * b, p[1] + (q[1] - p[1]) * b], h0, h1, s); d += w; } };
  for (const [a, b] of [[-47.1, -47.2], [4.8, 0.8]]) {
    const r = rect(a, b, a + wide, b + deep), [f0, f1, f2, f3] = r, back = [...LONG].reverse(); m.ring(r, -9, 0, W); m.solid(r, roof);
    if (n) { run(f3, f0, LONG, 21, step); run(f1, f2, back, 21, step); run(f0, f1, SHORT, 21, step); run(f2, f3, SHORT, 21, step); m.ring(r, 0, 21, G); m.ring(r, step, roof, B); } else { m.ring(r, 0, roof, B, (i) => (i % 2 ? { skin: G } : {})); }
    m.cap(r, n ? roof - 1.2 : roof, deck); m.box(a + wide / 2 + 2, b + 28, 8.6, 27, n ? roof - 1.2 : roof, roof + 4.6, "guPanel", { roof: CHALK });
    if (!n) continue;
    m.ring([...r].reverse(), roof - 1.2, roof, CHALK);
    // 북쪽 끝의 앞으로 나온 덩이와 그 흰 테, 민벽을 가르는 세로 테
    for (const [s, x] of [[-1, a], [1, a + wide]]) { const o = x + s * 1.3, y0 = b + deep - 11, y1 = b + deep, [p, q] = s < 0 ? [y1, y0] : [y0, y1]; m.wall([o, p], [o, q], 21, step, B); m.wall([x, p], [o, p], 21, step, W); m.wall([o, q], [x, q], 21, step, W); m.cap(rect(Math.min(o, x), y0, Math.max(o, x), y1), 21, WHITE, { down: true, dim: 0.35 }); m.box((o + x) / 2, (y0 + y1) / 2, 1.7, 11.4, step - 0.6, step + 0.9, CHALK); m.box(x + s * 0.3, b + deep - 27, 0.6, 0.5, 21, step, CHALK); m.box(x + s * 0.3, b + 17.6, 0.6, 0.5, 21, roof, CHALK); }
    for (const h of [21, step]) for (const [x, w] of [[a - 0.12, 0.24], [a + wide + 0.12, 0.24]]) m.box(x, b + 20, w, 40, h - 0.35, h + 0.35, CHALK);
    // 남쪽 끝의 흰 살 지붕과 동쪽의 흰 띠
    const s0 = b + 0.4, s1 = b + 7.4, t = roof + 4.4; for (const y of [s0, s1]) m.box(a + wide / 2, y, wide, 0.7, t - 0.8, t, CHALK); for (let i = 0; i <= (m.lod ? 8 : 24); i++) m.box(a + 0.5 + ((wide - 1) * i) / (m.lod ? 8 : 24), (s0 + s1) / 2, 0.3, s1 - s0, t - 0.6, t - 0.1, CHALK); for (const x of [a + 0.4, a + wide / 3, a + (wide * 2) / 3, a + wide - 0.4]) { m.box(x, s0, 0.7, 0.7, roof - 1.2, t, CHALK); m.box(x, s1, 0.7, 0.7, roof - 1.2, t, CHALK); } m.wall([a + wide, b], [a + wide, b + 7.4], roof, t, CHALK); m.wall([a + wide - 0.3, b + 7.4], [a + wide - 0.3, b], roof, t, CHALK);
    m.cap(rect(a + wide - 5, b + 8, a + wide - 1, b + deep - 1), roof - 1.1, CHALK); m.box(a + wide / 2 + 2, b + 46, 7, 7, roof - 1.2, roof + 1.6, "louver"); for (const [x, y] of [[a + 0.6, b + 0.6], [a + wide - 0.6, b + deep - 0.6]]) m.spot([x, y, y < b + 9 ? t + 0.4 : roof + 0.4], "red");
  }
  // 두 탑을 잇는 기단: 남동쪽과 북서쪽의 네 층, 그 위는 뜰
  const E = rect(-11.9, -37.9, 42.1, 0.8), N = rect(-34.1, 7.5, 4.8, 36.8), M = rect(-11.9, 0.8, 4.8, 7.5); m.wall([-11.9, -37.9], [42.1, -37.9], 0, pod, X); m.wall([42.1, -37.9], [42.1, 0.8], 0, pod, X); m.wall([42.1, 0.8], [40, 0.8], 0, pod, X); m.wall([4.8, 36.8], [-34.1, 36.8], 0, pod, X); m.wall([-34.1, 36.8], [-34.1, 7.5], 0, pod, X);
  for (const r of [E, N, M]) { m.cap(r, n ? pod - 1 : pod, "guDeck"); m.solid(r, pod); } for (const r of [E, N]) m.ring(r, -9, 0, W);
  m.sign("대성 D-POLIS", -29.5, -47.3, 14.6, -90, 2, { ink: "#EDEFEF", glow: 3, most: 16, out: 0.25 });
  if (!n) return;
  m.wall([42.1, -37.9], [-11.9, -37.9], pod - 1, pod, CHALK); m.wall([42.1, 0.8], [42.1, -37.9], pod - 1, pod, CHALK); m.wall([-34.1, 36.8], [4.8, 36.8], pod - 1, pod, CHALK); m.wall([-34.1, 7.5], [-34.1, 36.8], pod - 1, pod, CHALK); for (const r of [rect(-4, -33, 36, -24), rect(20, -20, 36, -6), rect(-30, 14, -4, 32)]) m.cap(r, pod - 0.92, "lawn"); for (const [a, b] of [[2, -29], [13, -27], [27, -30], [32, -12], [23, -16], [-26, 20], [-14, 27], [-9, 17]]) m.tree(a, b, 4.6, 4, pod - 0.9);
  // 들머리 처마와 문, 남쪽 앞마당의 흰 띠와 나무
  for (const [a, b, w] of [[-29.5, -47.2, 18], [15, -37.9, 22]]) { m.prism(rect(a - w / 2, b - 4.6, a + w / 2, b + 0.1), 5.2, 6, "guPanel", "roof", { under: WHITE }); for (const s of [-1, 0, 1]) m.column(a + s * (w / 2 - 1), b - 3.8, 0.4, -5, 5.2, "guGcPost", { n: 10 }); m.wall([a - 4, b - 0.12], [a + 4, b - 0.12], 0, 4.4, "door", { v: 0 }); }
  for (const [a, b, t, k] of [[-46, -62, 8, 1], [-42, -72, 8, 1], [-34, -80, 8, 1], [14, -58, 8, 1], [24, -54, 9, 3], [32, -60, 9, 3], [20, -70, 8, 1], [-20, -88, 7, 1]]) m.tree(a, b, t, k);
  if (!m.lod) for (const [a, b] of [[-36, -51], [-23, -51], [8, -42], [22, -42], [-10, -62]]) m.pool(a, b, 10, 0.8); m.wash([-4, -38], [30, -38], 6, pod, "white", { power: 0.12 });
}
