// 압구정의 백화점: 갤러리아 명품관 웨스트와 이스트, 현대백화점 압구정본점
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { rect } from "./tour-mason.js?v=20261227bangbae3";
import { awning, inset, mass, mix, plant, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae3";
import { put } from "./tour-site-hanok.js?v=20261227bangbae3";
import { cornice, crown } from "./tour-site-stone.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const near = (m) => m.lod < 2, STONE = paint("#CBBEA6", MADE.stone), JET = paint("#23272A", MADE.metal);
const level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; };
const LIGHTS = ["#7C6BD8", "#4F7FE0", "#49B8D6", "#58C79A", "#B56BC9", "#D08A74"];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), blend = (t) => { const x = Math.min(0.999, t) * (LIGHTS.length - 1), i = Math.floor(x), a = hex(LIGHTS[i]), b = hex(LIGHTS[i + 1]); return "#" + a.map((v, k) => Math.round(v + (b[k] - v) * (x - i)).toString(16).padStart(2, "0")).join(""); };

// ── 갤러리아 웨스트: 유리 원판 4천여 장이 비늘처럼 덮인 벽. 밤에는 빛깔이 흐른다 ──
export function galleriawest(m) {
  put(m, 4069.6, 2457.3, -17.5, 80, 30); level(m, 4, -27); const D = "gwDisc", H = 25.6;
  const M = [[-34, -19.3], [47.7, -19.3], [50.6, -18.3], [52, -16], [52, 9.4], [50.6, 11.3], [48, 11.9], [15.2, 11.9], [15.2, 19.8], [-27.6, 19.8], [-34, 15.4]], back = new Set([6, 7, 8, 9]);
  m.ring(M, -6, 0, "gwBase", { blank: true }); m.ring(inset(M, 0.9), 0, 5, "gwShop"); m.cap(M, 5, JET, { down: true, dim: 0.3 }); m.ring(M, 5, H, D, (i) => (back.has(i) ? { skin: "gwBack" } : {})); m.cap(M, H - 1, "ntsWhite"); m.solid(M, H); if (near(m)) M.forEach((p, i) => m.wall(M[(i + 1) % M.length], p, H - 1, H, "roof", { blank: true }));
  const W = rect(-50, -14, -34, 15.5); mass(m, W, -6, 0, "gwBase", { roof: null, blank: true }); mass(m, W, 0, 14, "gwBack", { roof: "roof" }); m.solid(W, 14);
  if (!near(m)) return;
  m.ring(inset(M, -0.12), 4.6, 5.2, JET); m.ring(inset(M, -0.1), H - 0.25, H + 0.2, STEEL); m.cap(rect(-30, -8, 46, 8), H - 0.95, "roof");
  plant(m, H - 1, [[2, -10, 44, 7, 1.6, "asanSolar"], [-22, 9, 12, 9, 4.2, "louver"], [-6, 11, 9, 8, 3.4, "gwBack"], [6, 10, 7, 7, 4.6, "gwBack"], [38, 4, 10, 9, 3.2, "louver"]]); for (const a of [-46, -40]) m.box(a, 6, 5, 9, 13, 15.4, paint("#8A6560", MADE.metal));
  // 큰길 모퉁이의 문과 글자
  m.box(43.6, -18.6, 11, 1.6, 0, 5, "door", { roof: null }); awning(m, [38, -19.4], [50, -19.4], 2.6, 4.7, { skin: JET, light: 0.9 }); m.sign("GALLERIA", 30, -19.4, 20.4, -90, 2.4, { ink: "#39464A", glow: 3, most: 24 }); m.sign("GALLERIA", 52.1, -3, 20.4, 0, 2.2, { ink: "#39464A", glow: 3, most: 20 }); m.sign("갤러리아백화점", -14, -19.4, 2.9, -90, 1, { ink: "#F3F5F4", glow: 2, most: 16 });
  // 밤: 원판 뒤에서 번지는 여러 빛깔
  const F = [M[0], M[1]]; for (let i = 0; i < 16; i++) m.wash(mix(...F, i / 16), mix(...F, (i + 1) / 16), 5.2, H, blend(i / 15), { power: 0.45 }); for (let i = 0; i < 5; i++) m.wash(mix(M[3], M[4], i / 5), mix(M[3], M[4], (i + 1) / 5), 5.2, H, blend(1 - i / 6), { power: 0.45 });
}

// ── 갤러리아 이스트: 붙임기둥이 늘어선 베이지색 석조 건물 ──
export function galleriaeast(m) {
  put(m, 4223.9, 2397.8, -17.6, 110, 34); level(m, -26, -22); const S = "geStone", H = 22, R = rect(-61, -16.4, 57, 22), P = [-61, -16.4], Q = [57, -16.4], n = 14, w = 118 / n;
  m.ring(R, -7, 0, S); mass(m, R, 0, 7.4, "geShop", { roof: null, side: (i) => (i === 0 ? null : { skin: S }) }); mass(m, R, 7.4, H, "geUpper", { roof: "roof", side: (i) => (i === 2 ? { skin: S } : null) }); m.solid(R, H);
  if (!near(m)) return;
  cornice(m, R, 7.1, 0.9, STONE, 0.7); cornice(m, R, H - 1, 1.3, STONE, 1.1); crown(m, inset(R, 0.3), H + 0.3, { tall: 1, skin: S, cap: STONE });
  for (let i = 0; i <= n; i++) { const a = -61 + i * w; if (a > -13 && a < 9) continue; m.box(a, -16.6, 1.3, 0.7, -6, H - 1, STONE); m.box(a, -16.8, 1.7, 1.1, H - 2, H - 1, STONE); } for (const b of [-8.4, -0.6, 7.2, 15]) for (const a of [-61.2, 57.2]) m.box(a, b, 0.7, 1.3, -6, H - 1, STONE);
  // 가운데의 높은 문루: 큰 무지개 유리
  const C = rect(-13, -18.2, 9.6, -10); m.ring(C, -6, H + 3.6, S); m.cap(C, H + 3.6, STONE); m.solid(C, H + 3.6); cornice(m, C, H + 3, 1.2, STONE, 0.8); const arch = [[-8.6, 0.2], [5.2, 0.2], ...Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * Math.PI; return [-1.7 + Math.cos(t) * 6.9, 12.4 + Math.sin(t) * 5.4]; })];
  m.plate(arch.map(([a, h]) => [a, -18.32, h]), "geArch"); for (let i = 2; i < arch.length - 1; i++) m.rod([arch[i][0], -18.4, arch[i][1]], [arch[i + 1][0], -18.4, arch[i + 1][1]], 0.34, STONE, { sides: 4 }); for (const a of [-8.6, 5.2]) m.box(a, -18.4, 0.68, 0.5, 0, 12.4, STONE); for (const a of [-4, 0.6]) m.box(a, -18.4, 0.3, 0.3, 0.2, 17, STONE); m.box(-1.7, -18.5, 13, 0.4, 5.2, 6.2, STONE);
  m.sign("GALLERIA", -1.7, -18.3, H + 0.6, -90, 1.9, { ink: "#4A3E30", glow: 2.4, most: 18 }); awning(m, [-7, -18.3], [3.6, -18.3], 2.6, 4.4, { skin: JET, light: 1 });
  for (const [a, t] of [[-48.5, "LUXURY HALL"], [32, "EAST"]]) m.sign(t, a, -16.5, 19.7, -90, 1.1, { ink: "#4A3E30", glow: 2, most: 14 }); plant(m, H - 1, [[-20, 8, 16, 11, 3.6, S], [-2, 6, 14, 9, 3, S], [40, 10, 14, 14, 3, "louver"], [-52, 14, 8, 8, 3.2, "louver"]]);
  for (const s of [[P, mix(P, Q, 0.4)], [mix(P, Q, 0.6), Q]]) m.wash(...s, 8, H - 1, "warm", { power: 0.32 }); m.wash([-13, -18.3], [9.6, -18.3], 0, H + 3, "warm", { power: 0.4 });
}

// ── 현대백화점 압구정본점: 흰 돌벽에 초록 유리를 세로로 끼운 네모난 집, 옥상 정원 ──
export function hyundaiapgu(m) {
  put(m, 2957.6, 2338.2, 32.7, 66, 68); level(m, 2, -43); const S = "hdStoneWhite", H = 27, R = rect(-33.3, -32.6, 33.5, 35);
  const cut = near(m) ? { 0: [[5, 8.6, 0, H - 1.2, 1.4, "hdGreen"], [58, 61.6, 0, H - 1.2, 1.4, "hdGreen"], [14, 53, 0, 6.2, 2.6, "hallGlass"]], 1: [[5, 8.6, 0, H - 1.2, 1.4, "hdGreen"], [30, 34, 0, H - 1.2, 1.4, "hdGreen"], [60, 63.6, 0, H - 1.2, 1.4, "hdGreen"]], 3: [[4, 7.6, 0, H - 1.2, 1.4, "hdGreen"], [60, 63.6, 0, H - 1.2, 1.4, "hdGreen"]] } : {};
  m.ring(R, -6, 0, S); mass(m, R, 0, H, S, { roof: "deckRoof", holes: cut, floor: "paving" }); m.solid(R, H);
  if (!near(m)) return;
  // 옥상 정원과 그늘막
  const G = rect(-18, -19, 20, 21); m.cap(G, H - 0.94, "gidan"); for (const [p, q, r, s] of [[-17, 14, 14, 20], [-12, -18, 14, -13]]) for (let i = 0; i < 9; i++) { const a = p + ((r - p) * i) / 8; m.box(a, (q + s) / 2, 0.5, s - q, H + 2, H + 2.2, WHITE); } for (const [a, b, w, d] of [[-10, 4, 8, 6], [10, -4, 9, 7], [2, 9, 12, 4]]) m.box(a, b, w, d, H - 1, H + 0.6, "pine"); plant(m, H - 1, [[27, 8, 9, 40, 3.4, "louver"], [-27, 2, 7, 44, 2.8, "louver"], [24, -24, 12, 9, 4.6, S]]);
  // 앞면: 세 덩이로 나뉜 흰 벽, 이름, 큰 그림, 유리 차양과 앞마당의 유리집
  m.box(0, -32.9, 39, 0.7, 7.2, H - 0.6, "hdFront"); m.sign("현대백화점", 0, -33.3, 21.6, -90, 2.8, { ink: "#1F5C46", glow: 2.8, most: 30 }); m.sign("HYUNDAI DEPARTMENT STORE", 0, -33.3, 19.9, -90, 0.95, { ink: "#1F5C46", glow: 2, most: 26 }); m.wall([-4.8, -33.34], [4.8, -33.34], 8.4, 18.6, "poster"); for (const a of [-12.4, 12.4]) m.box(a, -33.3, 9.6, 0.24, 8.4, 18.6, paint("#A9B7AE", MADE.metal)); m.sign("현대백화점", 33.6, 0, 21.8, 0, 2.6, { ink: "#1F5C46", glow: 2.8, most: 22 });
  awning(m, [-20, -32.6], [20, -32.6], 4.6, 6.2, { skin: WHITE, posts: 5, light: 1 }); const g = Math.min(0, m.foot(14, -44)), K = rect(6, -49.5, 27, -40); m.ring(K, g - 1, 5, "hallGlass"); m.prism(inset(K, -1.6), 5, 5.6, WHITE, WHITE, { under: WHITE }); m.solid(K, 5.6);
  m.wash([-19.5, -33.3], [19.5, -33.3], 7.4, H - 1, "white", { power: 0.1 });
}
