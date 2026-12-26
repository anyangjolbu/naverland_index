// 창덕궁: 돈화문에서 꺾어 들어가는 길, 인정전과 그 마당, 푸른 기와의 선정전, 희정당과 대조전, 단청 없는 낙선재, 부용지의 주합루
// 집의 자리와 크기는 지도의 도형과 항공사진에서 재었고, 칸수와 지붕의 꼴은 알려진 그대로 따랐다.
import { rect } from "./tour-mason.js?v=20261226inside15";
import { balustrade, court, fence, GRANITE, hall, house, put, WOOD, wing } from "./tour-site-hanok.js?v=20261226inside15";
import { MADE, paint } from "./tour-world.js?v=20261226inside15";

const GOLD = paint("#C9A24B", 0.12), STONE = paint("#CBC7BD", MADE.stone);
export const world = (m, [a, b]) => { const [x, y] = m.at([a, b]); return [x + m.ox, y + m.oy]; }; // 이 집의 자리를 세상의 자리로
export const land = (m) => m.frame(0, 0, 1, 0, 0, 0.5);
// 돌로 쌓은 넓은 단과 그 앞의 계단
export const stage = (m, a0, b0, a1, b1, h, { deep = 3, skin = "gidan", steps = [] } = {}) => { const r = rect(a0, b0, a1, b1); m.ring(r, -deep, h, skin); m.cap(r, h, "paving"); r.forEach((p, i) => m.fence(p, r[(i + 1) % 4], -99, h)); m.deck(r, h); if (!m.lod) for (const [a, wide, from = Math.min(0, m.foot(a - wide / 2, b0 - 2), m.foot(a + wide / 2, b0 - 2))] of steps) { const n = Math.max(1, Math.ceil((h - from) / 0.17)), up = (h - from) / n; for (let i = 1; i < n; i++) { m.box(a, b0 - (i - 0.5) * 0.32, wide, 0.32, from - 0.5, h - i * up, GRANITE); m.deck(rect(a - wide / 2, b0 - i * 0.32, a + wide / 2, b0 - (i - 1) * 0.32), h - i * up); } for (const s of [1, -1]) m.box(a + s * (wide / 2 + 0.2), b0 - (n * 0.32) / 2, 0.4, n * 0.32 + 0.2, from - 0.5, from + (h - from) * 0.45, GRANITE); } };
// 작은 집들: [x, y, deg, W, D]. 좁고 길면 줄행랑, 아니면 팔작지붕
export const small = (m, list, { plain = false } = {}) => list.forEach(([x, y, t, W, D], i) => (D < 8.2 && W > D * 1.9 ? wing(m, x, y, W, D, t, i % 3 ? null : 0, {}) : house(m, x, y, t, W, D, { nx: Math.max(3, Math.round(W / 3.4)), ny: Math.max(2, Math.round(D / 4)), foot: 0.6, tall: 3.1, plain })));

// ── 돈화문과 금천교 쪽 ──
export function donhwamun(m) {
  put(m, -360.7, 7939.9, 14, 30, 16); court(m, -20, -26, 18, -7, "paving"); stage(m, -17, -17, 17, 9, 0.7, { steps: [[0, 8], [-9, 5], [9, 5]] }); const at = m.base; m.base += 0.7;
  hall(m, { w: 24.2, d: 9.6, nx: 5, ny: 2, foot: 0.3, apron: 0.7, steps: [], tall: 4.1, bracket: 1.3, eave: 3.2, roof: "ujin", rise: 4.2, G: 9.6, lift: 1, white: true, beasts: 7, big: 1.1, open: true, upper: { w: 21.8, d: 7.4, tall: 1.9, nx: 5, ny: 2, bracket: 1.2, eave: 3.3 }, title: "敦 化 門", titleWide: 4, ink: "#E9E2CF", wash: true }); for (const s of [1, -1]) m.plate([[s * 2.35, 0, 0.35], [s * 2.35, 2.3, 0.35], [s * 2.35, 2.3, 4.2], [s * 2.35, 0, 4.2]], "gatePanel", { both: true }); for (const [p, q] of [[-12.1, -7.3], [-7.2, -2.5], [2.5, 7.2], [7.3, 12.1]]) { m.wall([p, 0], [q, 0], 0.3, 4.3, "gatePanel"); m.wall([q, 0], [p, 0], 0.3, 4.3, "gatePanel"); } m.solid(rect(-12.1, -0.2, -2.4, 0.2), 5); m.solid(rect(2.4, -0.2, 12.1, 0.2), 5); m.base = at;
  // 담장
  land(m); fence(m, [[-376, 7936], [-404, 7929]], { high: 4 }); fence(m, [[-345, 7943.5], [-322, 7941], [-306, 7915], [-268, 7918], [-245, 7940], [-215, 7970], [-165, 8010]], { high: 3.6 }); fence(m, [[-404, 7929], [-413, 7990], [-411, 8060], [-404, 8160], [-400, 8250]], { high: 3.8 });
  // 금천교: 돌난간을 두른 다리
  put(m, -345, 8008.5, 15.5, 14, 12); if (m.lod < 2) { court(m, -12, -6, 26, 6, "paving"); m.box(0, 0, 13, 12, -1, 0.35, "gidan", { roof: "paving" }); if (!m.lod) for (const s of [1, -1]) { balustrade(m, [[-6.4, s * 5.7], [6.4, s * 5.7]], 0.35, { every: 2.6, tall: 1 }); for (const a of [-6.7, 6.7]) { m.box(a, s * 5.7, 0.5, 0.5, 0, 1.5, GRANITE); m.lathe(a, s * 5.7, [[0.3, 1.5], [0.34, 1.8], [0.2, 2.1], [0, 2.2]], GRANITE, { n: 8, smooth: true }); } } }
  small(m, [[-268, 7950.7, 105.5, 18.8, 10.8], [-297.8, 7953.9, 15.8, 10.1, 7.1], [-303.2, 7973.7, 104.7, 10.2, 6.6], [-310.8, 7952.2, 15.1, 15.4, 10.9], [-284, 7978.6, 15, 32, 6.6], [-300, 7966, 105, 13, 6.4], [-290, 7942.6, 15.5, 24, 6.8], [-308.4, 7930, 105.5, 24, 6.8]]);
  // 진선문, 숙장문과 바깥마당의 남쪽 행각
  house(m, -314.7, 8012.3, -74.5, 20.5, 15.7, { nx: 3, ny: 2, foot: 0.7, tall: 4.2, bracket: 0.8, eave: 2.6, rise: 4.4, lift: 0.9, open: true, steps: [0, 2], white: true, beasts: 5, title: "進 善 門", titleWide: 3 }); house(m, -210.9, 8040.2, -71.9, 20.6, 15.7, { nx: 3, ny: 2, foot: 0.7, tall: 4.2, bracket: 0.8, eave: 2.6, rise: 4.4, lift: 0.9, open: true, steps: [0, 2], white: true, beasts: 5, title: "肅 章 門", titleWide: 3 });
  wing(m, -258, 8010.8, 112, 8.6, 16.7, 2); wing(m, -318.6, 8033, 25, 7.6, 105.5, null); wing(m, -300, 8043.6, 28, 7.4, 16.4, null);
}

// ── 인정전 ──
export function injeong(m) {
  put(m, -259.9, 8117.4, 5.7, 34, 60); m.base += m.foot(0, -10) - 1.95; const at = m.base; court(m, -26, -67, 27, -14, "paving"); stage(m, -19, -31, 19, 16.5, 1.05, { steps: [[0, 6], [-11, 3.4], [11, 3.4]] }); stage(m, -17, -25.5, 17, 15, 2.1, { steps: [[0, 6, 1.05], [-11, 3.4, 1.05], [11, 3.4, 1.05]] }); m.base += 2.1;
  const top = hall(m, { climb: true, w: 24.6, d: 17.6, nx: 5, ny: 4, foot: 0.7, apron: 1.4, tall: 5.4, bracket: 1.65, eave: 4.5, rise: 6.6, G: 9.6, f: 0.4, lift: 1.4, white: true, beasts: 7, big: 1.4, r: 0.33, door: "danGold", upper: { w: 19.6, d: 12.4, tall: 2.2, nx: 5, ny: 4, bracket: 1.5, eave: 4.4 }, title: "仁 政 殿", titleWide: 4.4, ink: "#E9E2CF", board: "#121212", wash: true });
  if (!m.lod) for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) m.lathe(k * 3.2, s * 0.3, [[0, top.high + 0.35], [0.42, top.high + 0.42], [0.42, top.high + 0.5], [0, top.high + 0.6]], GOLD, { n: 5 }); // 용마루의 오얏꽃
  m.base = at; if (!m.lod) { for (const s of [1, -1]) for (let i = 0; i < 12; i++) { const b = -34 - i * 2.7, a = s * 5.6, h = m.foot(a, b); m.box(a, b, 0.42, 0.34, h - 0.2, h + 0.85, STONE); } for (const a of [-13, 13]) m.lathe(a, -22, [[0.8, 2.1], [0.8, 2.4], [0.5, 2.5], [0.75, 3.1], [0.9, 3.5], [0.78, 3.6]], paint("#4B4A42", MADE.metal), { n: 12 }); }
  // 마당을 두른 행각과 인정문
  house(m, -252.5, 8048, 7, 19.8, 13.1, { nx: 3, ny: 2, foot: 1, tall: 4, bracket: 1, eave: 2.6, rise: 3.8, lift: 0.85, open: true, steps: [0, 2], white: true, beasts: 5, title: "仁 政 門", titleWide: 3 });
  wing(m, -289.6, 8087, 70, 8, 96.6, 0, { foot: 0.7, tall: 3.6 }); wing(m, -218.8, 8093, 76, 8, -83.4, 0, { foot: 0.7, tall: 3.6 }); wing(m, -277, 8050.6, 28, 7.6, 186.6, 0, { foot: 0.7, tall: 3.6 }); wing(m, -229.4, 8053, 26, 7.6, 186.6, 0, { foot: 0.7, tall: 3.6 });
  // 푸른 기와의 선정전
  house(m, -204.9, 8142.5, 6.4, 20.3, 17.2, { nx: 3, ny: 3, foot: 1.3, apron: 1.4, tall: 4.2, bracket: 1.2, eave: 3, rise: 5, lift: 1, white: true, beasts: 5, tile: "giwaBlue", title: "宣 政 殿", titleWide: 3, wash: true }); wing(m, -204.5, 8126.5, 9, 6, 96.4, null, { tall: 3.2 }); house(m, -203, 8114.5, 6.4, 9.4, 7, { nx: 3, ny: 2, foot: 0.5, tall: 3.2, eave: 1.3 }); wing(m, -213.8, 8128, 22, 5.6, -83.6, 0); wing(m, -193.4, 8126, 22, 5.6, 96.4, 0);
}

// ── 희정당, 대조전, 경훈각, 성정각 ──
export function huijeong(m) {
  house(m, -153.5, 8150.7, -13.4, 40, 18, { nx: 11, ny: 4, foot: 1.1, tall: 4, bracket: 0.6, eave: 2.4, rise: 5.2, white: true, beasts: 5, title: "熙 政 堂", titleWide: 3.2, wash: true });
  put(m, -160.9, 8121.9, -15.1, 52, 31); const w = (a, b, W, D, t, inner, o) => { put(m, -160.9, 8121.9, -15.1, 52, 31); const [x, y] = world(m, [a, b]); wing(m, x, y, W, D, t - 15.1, inner, o); }; w(0, -11, 52, 8.4, 180, 0, { tall: 3.8 }); w(-22, 4, 22, 8, 90, 0, { tall: 3.4 }); w(22, 4, 22, 8, -90, 0, { tall: 3.4 }); put(m, -160.9, 8121.9, -15.1, 52, 31); const [cx, cy] = world(m, [1, -18.4]); house(m, cx, cy, -15.1, 9.4, 8.6, { nx: 1, ny: 1, foot: 0.15, apron: 0.3, steps: [], tall: 4, bracket: 0.5, eave: 1.5, open: true, rise: 2.8, lift: 0.6 }); // 자동차가 서던 현관
  house(m, -142.4, 8196.3, -13.5, 32.2, 15.8, { nx: 9, ny: 4, foot: 1.2, tall: 3.8, bracket: 0.6, eave: 2.4, rise: 4.8, white: true, plainRidge: true, beasts: 5, title: "大 造 殿", titleWide: 2.8 }); house(m, -156.8, 8222.1, -12.6, 28.3, 14.7, { nx: 9, ny: 4, foot: 1, tall: 3.6, bracket: 0.5, eave: 2.2, rise: 4.4, white: true, beasts: 5, title: "景 薰 閣", titleWide: 2.6 });
  for (const r of [[-143, 8172, 58, 7, 166, 0], [-171.4, 8187, 28, 7.4, 76, 0], [-113, 8182, 30, 7.4, -104, 0], [-189, 8207, 26, 6.6, 76.4, null], [-176, 8200.6, 20, 6.6, -13.6, null]]) wing(m, ...r); small(m, [[-185.9, 8186.5, 77.1, 19.3, 12.6], [-125.3, 8208.4, 76.3, 16.1, 13]]);
  small(m, [[-115.9, 8108.1, -5.6, 15.9, 11.8], [-131.7, 8091.7, -3.8, 12.6, 5.2], [-112.1, 8123.3, -7.2, 20.1, 8.6], [-129.4, 8109.2, -5.2, 11.1, 9]]); land(m); fence(m, [[-196, 8232], [-190, 8246], [-135, 8240], [-98, 8226], [-96, 8166], [-100, 8130]], { high: 2.8 });
}

// ── 궐내각사와 옛 선원전 ──
export function gwolnae(m) {
  house(m, -343.7, 8137.9, 0.3, 34, 16.3, { nx: 9, ny: 4, foot: 1.1, tall: 4, bracket: 1, eave: 2.7, rise: 5.2, lift: 0.95, white: true, beasts: 5, title: "璿 源 殿", titleWide: 2.8 });
  small(m, [[-386, 8053, 7.2, 30, 8.6], [-394, 8064, 97, 18, 7], [-375.1, 8076.7, 8.9, 17.3, 11], [-397.2, 8073.6, 9.1, 18.6, 12.3], [-391.2, 8114.2, 11.5, 15, 11.2], [-394.6, 8124.2, 12.7, 16.8, 7.2], [-392, 8149.4, 101.6, 26.3, 7.7], [-354.8, 8126.3, 1.1, 9.3, 8.2], [-346.2, 8107.8, -1.1, 38, 7.8], [-354, 8098.2, 0.3, 23, 7.1], [-353.2, 8073.2, 0.4, 14.9, 5.6], [-347.2, 8059.5, 5.7, 17.4, 11.2], [-337.2, 8079.6, -0.9, 12.6, 9.1], [-334.7, 8098.6, -0.7, 15.7, 10.3], [-316.7, 8121.8, 7.5, 14.6, 11.3], [-319.2, 8107.6, 0, 15.9, 7.6], [-321.6, 8078.4, -0.9, 19.1, 12.6], [-305.7, 8095.7, 96.5, 14.1, 6.5], [-378.8, 8044.6, 13.1, 45.2, 6.4], [-344, 8045, 6.3, 32, 6.6], [-330, 8058, 96, 22, 6.6], [-306, 8062, 97, 30, 7], [-318, 8051.4, 7, 16, 6.4], [-357.6, 8220, 97.4, 46, 7.6], [-298.5, 8231.4, -1.5, 19, 6.8]]);
}

// ── 낙선재: 단청을 하지 않은 집 ──
export function nakseonjae(m) {
  const P = { plain: true }, T = -20.5; house(m, -49.2, 8039.2, T, 18.8, 13, { ...P, nx: 6, ny: 3, foot: 1, tall: 3.3, eave: 1.9, title: "樂 善 齋", titleWide: 2.2 }); house(m, -25.6, 8030.4, T, 15, 9.6, { ...P, nx: 5, ny: 2, foot: 0.9, tall: 3.2 }); house(m, -7.8, 8021.6, T, 14, 9, { ...P, nx: 5, ny: 2, foot: 0.9, tall: 3.2 });
  put(m, -39.1, 8023.4, T, 60, 30); const spots = [[-1, -14.6, 72, 5.8, 0], [-34, 1, 27, 5.8, 90], [-5.4, 0, 22, 5.6, 90], [13, 0, 22, 5.4, 90], [34, 0, 24, 5.6, 90]].map(([a, b, W, D, t]) => [...world(m, [a, b]), W, D, T + t]); for (const [x, y, W, D, t] of spots) wing(m, x, y, W, D, t, null, { wall: "hanokWood", tall: 2.8 });
  small(m, [[-26.1, 8057.9, -22.3, 10.8, 7.5], [-9, 8038.8, 3.8, 10.1, 7.7], [-52.5, 8072.7, -12.3, 8, 7.7], [-44.5, 8078.2, -42.7, 28.3, 7.3], [-7.6, 7990.5, 71.8, 19.7, 5.8], [-0.2, 7983.2, 69.5, 26.3, 7]], P); house(m, -47.6, 8072.4, -21.8, 7.6, 7.4, { ...P, nx: 1, ny: 1, foot: 0.8, tall: 3.4, open: true, plainRidge: true, eave: 1.6, rise: 3 }); land(m); fence(m, [[-80, 8046], [-62, 8062], [-20, 8048], [2, 8036]], { high: 2.6, skin: "brickWall" });
}

// ── 부용지: 네모난 못과 부용정, 어수문, 주합루 ──
export function juhamnu(m) {
  house(m, -117.3, 8408.3, 21.3, 20.4, 15, { nx: 5, ny: 4, foot: 1.3, apron: 1.5, tall: 7, bracket: 0.9, eave: 2.7, rise: 4.8, lift: 1, white: true, beasts: 5, door: "danSash", title: "宙 合 樓", titleWide: 3.2, wash: true }); if (m.lod < 2) { m.ring(rect(-8.7, -6, 8.7, 6), 4.6, 5, "danBeam"); balustrade(m, rect(-8.6, -5.9, 8.6, 5.9), 5, { every: 1.7, tall: 0.8, skin: WOOD }); }
  // 지도에 있는 못의 가장자리에 장대석을 두르고, 가운데 섬에 소나무 한 그루
  land(m); if (m.lod < 2) { const P = [[-88.4, 8385.2], [-75.4, 8361.1], [-112.8, 8345.4], [-124.7, 8371.2]]; P.forEach((p, i) => { const q = P[(i + 1) % 4], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3.2), t = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI; for (let k = 0; k < n; k++) { const s = (k + 0.5) / n, x = p[0] + (q[0] - p[0]) * s, y = p[1] + (q[1] - p[1]) * s, h = m.foot(x, y); m.box(x, y, Math.hypot(q[0] - p[0], q[1] - p[1]) / n + 0.05, 0.8, h - 2, h + 0.4, "gidan", { turn: t }); } });
    const x = -99.9, y = 8365.2, h = m.foot(x, y); m.lathe(x, y, [[5.7, h - 2.5], [5.7, h + 0.4], [5, h + 0.4], [4.9, h + 0.2]], "gidan", { n: 24 }); m.rod([x, y, h - 0.3], [x + 0.9, y + 0.3, h + 2.2], 0.2, WOOD, { sides: 7 }); m.rod([x + 0.9, y + 0.3, h + 2.2], [x + 0.3, y - 0.2, h + 4.2], 0.15, WOOD, { sides: 6 }); for (const [a, b, c, r] of [[1.1, 0.4, 2.7, 1.7], [-0.5, -0.6, 3.7, 1.8], [0.6, 0.3, 4.7, 1.35]]) m.lathe(x + a, y + b, [[0, h + c - 0.25], [r * 0.8, h + c - 0.1], [r, h + c + 0.25], [r * 0.6, h + c + 0.7], [0, h + c + 0.85]], paint("#3F5536"), { n: 9, smooth: true }); }
  house(m, -94.3, 8351.2, 203, 11, 9.4, { nx: 3, ny: 2, foot: 0.6, tall: 3.1, bracket: 0.5, eave: 1.6, rise: 3, title: "芙 蓉 亭", titleWide: 1.8 }); house(m, -79.9, 8391, 117.9, 18.8, 9.9, { nx: 5, ny: 3, foot: 0.8, tall: 3.4, bracket: 0.4, open: true, title: "映 花 堂", titleWide: 2.2 }); house(m, -109.4, 8389.4, 20.6, 7, 4.6, { nx: 1, ny: 1, foot: 0.3, tall: 3.4, bracket: 0.7, eave: 1.3, open: true, rise: 2, white: true, title: "魚 水 門", titleWide: 1.7 });
  small(m, [[-140.3, 8404.1, 112, 23.4, 10.4], [-154.4, 8300.5, -13, 18.2, 7.8], [-151.3, 8297.6, -6.1, 16, 4.1], [-76.5, 8442, -12.5, 12.6, 7.5]]);
  small(m, [[-144.4, 8545.8, -6.4, 30, 10.3], [-154.5, 8570.1, -7.2, 19.9, 13], [-117.8, 8544.1, 93, 21.1, 6.7], [-139.3, 8508, -6.6, 21.1, 6], [-164.8, 8511.4, -6.1, 19, 6.1]], { plain: true }); for (const [x, y, t, w] of [[-110.9, 8616.1, 29.8, 8], [-84.9, 8581.3, 40, 5.6], [-103.9, 8556.1, 4.4, 5.6], [-81, 8503.1, 2, 6.8]]) house(m, x, y, t, w, w * 0.9, { nx: 1, ny: 1, foot: 0.6, tall: 2.9, bracket: 0.4, eave: 1.3, rise: 2.8, open: true, plainRidge: true });
}
