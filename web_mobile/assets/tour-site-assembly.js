// 국회: 스물네 기둥이 받친 넓은 지붕과 푸른 돔, 앞뜰의 분수, 국회도서관. 그리고 여의도순복음교회
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae2";
import { DARK, inset, mass, plant, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae2";
import { put } from "./tour-site-hanok.js?v=20261227bangbae2";
import { stairs, STONE } from "./tour-site-stone.js?v=20261227bangbae2";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae2";

const BRONZE = paint("#59685C", 0.1), CROSS = paint("#F1F1EC", 0.9);

export function assembly(m) {
  put(m, -7053.8, 2838.3, 37.95, 156, 116); const F = 4.6, A = 63, B = 43, top = 31.5, body = rect(-A, -B, A, B), base = rect(-75, -55, 75, 55); // F 기단, 앞은 -b
  mass(m, base, -5, F, "asmBase", { roof: "paving", lip: 0 }); m.deck(base, F); base.forEach((p, i) => m.fence(p, base[(i + 1) % 4], -99, F)); mass(m, body, F, top, "asmWall", { roof: null, inside: "asmDark", floor: "paving", holes: { 0: [[A - 13, A + 13, F, top - 1.5, 7, "asmScreen"]], 2: [[A - 13, A + 13, F, top - 1.5, 7, "asmScreen"]] } }); m.solid(body, top + 6);
  // 지붕: 처마 밑의 테두리와 두꺼운 판, 그 위의 낮은 난간
  const R = rect(-77, -57, 77, 57); m.prism(inset(R, 2.2), top, top + 1.6, STONE, STONE, { under: "asmSoffit" }); m.prism(R, top + 1.6, top + 4.2, "asmEave", STONE, { under: STONE }); m.prism(inset(R, 1.6), top + 4.2, top + 6, "asmEave", "deckRoof"); const T = top + 6;
  // 여덟 모 기둥: 앞뒤로 여덟, 옆으로 넷씩
  const post = (a, b) => { const r = 1.75; if (m.lod > 1) m.box(a, b, r * 1.8, r * 1.8, F, top, STONE); else m.lathe(a, b, [[r * 1.12, F], [r * 1.12, F + 0.7], [r, F + 0.9], [r * 0.9, top - 1.4], [r * 1.05, top - 1.2], [r * 1.05, top]], STONE, { n: 8 }); m.solid(circle(a, b, r, 8), top); };
  for (let k = 0; k < 8; k++) for (const s of [1, -1]) post(-71.5 + (143 * k) / 7, s * 51.5); for (let k = 1; k < 5; k++) for (const s of [1, -1]) post(s * 71.5, -51.5 + (103 * k) / 5);
  // 돔: 창이 뚫린 흰 북과 청록 지붕
  const D = 32, n = m.lod > 1 ? 16 : m.lod ? 24 : 56, k = m.lod > 1 ? 4 : m.lod ? 6 : 12; m.lathe(0, 0, [[D + 2.6, T - 0.6], [D + 2.6, T + 4.4]], "asmDrum", { n }); m.lathe(0, 0, [[D + 3.2, T + 4.4], [D + 3.2, T + 5.2], [D, T + 5.6]], STONE, { n }); m.lathe(0, 0, Array.from({ length: k + 1 }, (_, i) => { const t = ((i / k) * Math.PI) / 2; return [i === k ? 0 : Math.cos(t) * D, T + 5.4 + Math.sin(t) * 21.5]; }), "asmDome", { n, smooth: true }); m.lathe(0, 0, [[1.3, T + 26.6], [1.1, T + 27.6], [0, T + 28]], BRONZE, { n: 8 });
  if (!m.lod) for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, q = Array.from({ length: 9 }, (_, j) => { const u = ((j / 8) * Math.PI) / 2; return [Math.cos(t) * Math.cos(u) * (D + 0.08), Math.sin(t) * Math.cos(u) * (D + 0.08), T + 5.45 + Math.sin(u) * 21.6]; }); for (let j = 0; j < 8; j++) m.rod(q[j], q[j + 1], 0.16, "asmDome", { sides: 3 }); }
  for (const s of [1, -1]) if (m.lod < 2) { mass(m, rect(s * 47 - 6, -26, s * 47 + 6, 26), T - 0.6, T + 2.8, "asmEave"); plant(m, T + 2, [[s * 47, -18, 8, 8, 2.4], [s * 47, 18, 8, 8, 2.4]]); }
  // 앞뒤의 넓은 계단, 정문
  if (m.lod < 2) { stairs(m, -21, 21, -55, -55 - F * 3, F, { cheek: 1.2 }); stairs(m, -16, 16, 55, 55 + F * 2.4, F, { cheek: 1 }); m.wall([-10, -B + 6.9], [10, -B + 6.9], F, F + 5.4, "asmDoor"); m.sign("국회의사당", 0, -B + 6.8, F + 7.4, 270, 1.5, { ink: "#D9C48C", glow: 1.4 }); m.sign("대한민국 국회", 0, -57.1, top + 2.2, 270, 1.4, { ink: "#5C4A2C", glow: 0.8 }); }
  if (!m.lod) { for (const s of [1, -1]) { const b = -78, h = m.foot(s * 26, b); m.rod([s * 26, b, h - 0.3], [s * 26, b, h + 17], 0.13, WHITE, { thin: 0.08, sides: 6 }); m.box(s * 26 + 2, b, 3.6, 0.05, h + 14.2, h + 16.6, s > 0 ? paint("#EFEFEA") : paint("#2E4C9A")); if (s > 0) for (const [r, c, d] of [[0.62, "#B5303A", 0.03], [0.44, "#2B4A92", 0.05]]) m.box(28 + (d > 0.04 ? 0.25 : -0.25), b, r, d + 0.06, h + 15.1, h + 15.1 + r, paint(c)); }
    for (let k = 0; k < 8; k++) for (const s of [1, -1]) m.pool(-61 + (143 * k) / 7, s * 58, 9, 0.7); m.rim(circle(0, 0, D + 3.3, 40), T + 5, "white", { power: 0.6 }); }
}
// 앞뜰의 평화와 번영의 분수: 물 가운데 여덟 모 받침과 청동상
export function peace(m) {
  put(m, -6918, 2664, 37.95, 30, 30); const N = { n: m.lod ? 8 : 20, smooth: true }; m.lathe(0, 0, [[13.6, -0.5], [13.6, 0.7], [12.8, 0.7], [12.8, 0.35]], STONE, { n: m.lod ? 12 : 36 }); m.solid(circle(0, 0, 13.6, 16), 0.8); m.cap(circle(0, 0, 12.8, 28), 0.45, paint("#3F7C96", 0.12)); m.lathe(0, 0, [[4.4, 0.3], [4.4, 1.2], [3, 1.4], [2.6, 5.6], [3.6, 6.4], [3.6, 7.1], [0, 7.2]], STONE, { n: 8 }); m.solid(circle(0, 0, 4.4, 8), 12);
  m.lathe(0, 0, [[1.5, 7.1], [1.1, 8], [0.75, 9.4], [0.55, 10.4], [0.72, 11.2], [0.6, 11.7], [0.2, 11.9], [0.36, 12.2], [0.34, 12.6], [0, 12.8]], BRONZE, { ...N, squash: 0.8 }); m.rod([0.5, 0, 11.5], [1.1, 0, 12.9], 0.18, BRONZE, { thin: 0.12 }); m.rod([1.1, 0, 12.9], [0.9, 0, 14.1], 0.13, BRONZE, { thin: 0.09 }); m.plate([[0.2, 0, 14.2], [0.9, 0.1, 14.1], [1.6, 0, 14.5]], BRONZE, { both: true }); m.rod([-0.5, 0, 11.4], [-1.1, -0.3, 10.2], 0.18, BRONZE, { thin: 0.12 });
  if (m.lod < 2) for (let k = 0; k < 6; k++) { const t = (k / 6) * Math.PI * 2; m.lathe(Math.cos(t) * 2.2, Math.sin(t) * 2.2, [[0.5, 7.1], [0.4, 8], [0.28, 8.5], [0, 8.9]], BRONZE, { n: 7 }); }
  if (!m.lod) { const w = paint("#DCE8EC", 0.16); for (let k = 0; k < 20; k++) { const t = (k / 20) * Math.PI * 2, at = (u) => { const r = 11.6 - u * 7.4; return [Math.cos(t) * r, Math.sin(t) * r, 0.5 + Math.sin(u * Math.PI * 0.86) * 5.4]; }; for (let j = 0; j < 6; j++) m.rod(at(j / 6), at((j + 1) / 6), 0.07 + 0.02 * j, w, { sides: 3 }); } m.pool(0, 0, 16, 0.9); }
}
export function library(m) {
  put(m, -6785.5, 2764.7, 37.96, 66, 86); const A = 32.2, B = 42.4, T = rect(-A, -B, A, B); mass(m, rect(-A - 3, -B - 3, A + 3, B + 3), -5, 4.4, "asmBase", { roof: "paving", lip: 0 }); mass(m, T, 4.4, 25, "asmLibrary", { roof: null }); m.prism(rect(-A - 2.4, -B - 2.4, A + 2.4, B + 2.4), 25, 28.4, "asmEave", "deckRoof", { under: "asmSoffit" }); m.solid(T, 28); m.box(0, 0, 34, 44, 27.4, 32, "asmLibrary", { roof: "roof" }); if (m.lod < 2) { stairs(m, -12, 12, -B - 3, -B - 14, 4.4, { cheek: 0.8 }); m.wall([-6, -B - 0.1], [6, -B - 0.1], 4.4, 9, "asmDoor"); m.sign("국회도서관", 0, -B - 2.5, 26.2, 270, 1.6, { ink: "#4B4335", glow: 0.9 }); m.box(0, -B - 4, 18, 8, 9.6, 10.4, STONE, { under: WHITE }); for (const s of [1, -1]) m.column(s * 7.6, -B - 6.6, 0.45, 4.4, 9.6, STONE); } if (!m.lod) for (const s of [1, -1]) m.pool(s * 14, -B - 12, 10, 0.6);
}
// ── 여의도순복음교회: 붉은 갈색의 둥근 성전과 전광판이 걸린 앞탑 ──
export function fullgospel(m) {
  put(m, -6255, 2736.4, -19.4, 86, 86); const R = arc(0, 0, 40, 0, 360, m.lod ? 20 : 44).slice(0, -1).map(([a, b]) => [a, b * 0.98]), H = 27; m.bend(R, -3, 6, "gospelBase", { closed: true }); m.bend(R, 6, H - 3.6, "gospelWall", { closed: true }); m.bend(inset(R, -0.9), H - 3.6, H, "gospelBand", { closed: true }); m.cap(inset(R, -0.9), H - 0.8, "roofGreen"); m.cap(inset(R, -0.9), H - 3.6, DARK, { down: true }); m.lathe(11.4, 0.8, [[25.4, H - 0.9], [25.4, H + 1.6], [19, H + 4.6], [10, H + 6.8], [0, H + 7.6]], "gospelDome", { n: m.lod ? 16 : 40, smooth: true }); m.solid(R, H + 4);
  const f = 246, t = (f * Math.PI) / 180, c = [Math.cos(t) * 42, Math.sin(t) * 42], u = [-Math.sin(t), Math.cos(t)], w = [Math.cos(t), Math.sin(t)], at = (s, d) => [c[0] + u[0] * s + w[0] * d, c[1] + u[1] * s + w[1] * d], box = [at(-10, -8), at(-10, 4.5), at(10, 4.5), at(10, -8)].reverse(); // 앞탑
  mass(m, box, -3, 33, "gospelTower", { roof: "roof" }); m.solid(box, 33); m.wall(at(-7.6, 4.6), at(7.6, 4.6), 12, 25, "led"); m.wall(at(-6, 4.6), at(6, 4.6), 0, 5, "asmDoor"); m.sign("여의도순복음교회", ...at(0, 4.6), 27.4, f, 1.9, { ink: "#FFFFFF", glow: 3 }); m.box(...at(0, -1), 1, 1, 33, 44.5, CROSS, { turn: f }); m.box(...at(0, -1), 1, 6.4, 39.6, 40.6, CROSS, { turn: f });
  if (m.lod < 2) { m.box(...at(0, 8), 8, 24, 5.4, 6.2, STEEL, { turn: f, under: WHITE }); } if (!m.lod) { for (const s of [-10, 10]) m.line([...at(s, 4.6), 3], [...at(s, 4.6), 33], "white", { power: 0.8 }); m.line([...at(-10, 4.6), 33], [...at(10, 4.6), 33], "white", { power: 0.8 }); m.rim(inset(R, -1), H, "white", { power: 0.5 }); for (const s of [-14, 0, 14]) m.pool(...at(s, 14), 11, 0.8); }
}
