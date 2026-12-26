// 3D 임장의 건물 안에 놓는 가구와 붙박이. 모양은 모두 직접 셈해 만든다(그림 파일 없음).
// 가구마다 제자리에서 잰다: 등이 y=0에 닿고 앞은 +y를 본다. x의 0은 가운데, 바닥이 높이 0이다. 놓을 때는 tour-nook.js의 put으로 옮기고 돌린다.
import { box4, skin, tint } from "./tour-nook.js?v=20261226inside11";

const steel = skin("#B9BDBF", "metal", { gloss: 0.7 }), dark = skin("#2A2B2D", "metal", { gloss: 0.5 }), black = skin("#141517", "plain", { gloss: 0.85 }), white = skin("#F3F2EE", "plain", { gloss: 0.35 }), ceramic = skin("#F6F5F2", "plain", { gloss: 0.8 }), chrome = skin("#D5D9DB", "metal", { gloss: 0.95 }), shade = skin("#3B3A38");
export const METAL = { steel, dark, black, white, ceramic, chrome };

// ── 거실 ────────────────────────────────────────────────────

export function sofa(n, { wide = 2.5, deep = 0.95, hex = "#B8AFA2", seats = 3, legs = "#5A4636", throwHex = "#7F8B84" } = {}) {
  const c = skin(hex, "cloth", { size: 0.01 }), a = 0.2, w = (wide - a * 2) / seats, p = skin(throwHex, "cloth"), leg = skin(legs, "grain", { gloss: 0.2 });
  for (const [x, y] of [[-wide / 2 + 0.1, 0.1], [wide / 2 - 0.1, 0.1], [-wide / 2 + 0.1, deep - 0.1], [wide / 2 - 0.1, deep - 0.1]]) n.rod([x, y, 0], [x, y, 0.13], 0.02, leg, { n: 6 });
  n.soft(-wide / 2, 0, 0.12, wide / 2, deep, 0.3, 0.05, c, { under: true });
  n.soft(-wide / 2, 0, 0.26, wide / 2, 0.24, 0.8, 0.07, c);
  for (const s of [-1, 1]) n.soft(Math.min(s * wide / 2, s * (wide / 2 - a)), 0, 0.26, Math.max(s * wide / 2, s * (wide / 2 - a)), deep, 0.58, 0.06, c);
  for (let i = 0; i < seats; i++) { const x = -wide / 2 + a + w * i; n.soft(x + 0.008, 0.2, 0.28, x + w - 0.008, deep + 0.01, 0.45, 0.05, c, { puff: 0.02 }); n.put(x + w / 2, 0.24, 0.43, 0, () => n.soft(-w / 2 + 0.02, -0.03, 0, w / 2 - 0.02, 0.17, 0.44, 0.07, c)); }
  n.put(-wide / 2 + a + 0.24, 0.4, 0.44, 14, () => n.soft(-0.23, 0, 0, 0.23, 0.13, 0.42, 0.06, p, { n: 3 }));
  n.put(wide / 2 - a - 0.24, 0.4, 0.44, -12, () => n.soft(-0.22, 0, 0, 0.22, 0.13, 0.4, 0.06, skin(tint(hex, 0.45), "cloth"), { n: 3 }));
  n.stop(box4(-wide / 2, 0, wide / 2, deep), 0.62); n.hide(-wide / 2, 0, 0.12, wide / 2, deep, 0.42); n.hide(-wide / 2, 0, 0.4, wide / 2, 0.24, 0.8);
}
export function chair(n, { hex = "#C9BDAA", leg = "#6B513B" } = {}) { // 식탁 의자
  const c = skin(hex, "cloth"), l = skin(leg, "grain", { gloss: 0.25 });
  for (const [x, y, t] of [[-0.19, 0.05, 0.82], [0.19, 0.05, 0.82], [-0.19, 0.42, 0.44], [0.19, 0.42, 0.44]]) n.rod([x, y, 0], [x * 0.97, y - (t > 0.5 ? 0.05 : 0), t], 0.017, l, { n: 6 });
  n.soft(-0.22, 0.03, 0.42, 0.22, 0.47, 0.49, 0.03, c, { puff: 0.01, under: true });
  n.soft(-0.2, -0.03, 0.62, 0.2, 0.03, 0.84, 0.03, c, { under: true });
  n.hide(-0.2, 0.05, 0.42, 0.2, 0.45, 0.48);
}
export function lowTable(n, { wide = 1.1, deep = 0.6, hex = "#8A6B4F", stone = null } = {}) {
  const t = stone ? skin(stone, "marble", { gloss: 0.75, size: 1.2 }) : skin(hex, "grain", { gloss: 0.35 });
  n.soft(-wide / 2, -deep / 2, 0.33, wide / 2, deep / 2, 0.37, 0.018, t, { under: true });
  for (const x of [-wide / 2 + 0.1, wide / 2 - 0.1]) n.box(x - 0.02, -deep / 2 + 0.06, 0, x + 0.02, deep / 2 - 0.06, 0.34, dark, { faces: "NSEW" });
  n.box(-0.26, -0.12, 0.37, 0.02, 0.09, 0.395, skin("#D9CDB8")); n.box(-0.24, -0.1, 0.395, 0, 0.08, 0.415, skin("#54666B"));
  n.lathe(0.3, 0.05, [[0.03, 0.37], [0.055, 0.4], [0.05, 0.47], [0.03, 0.5], [0.033, 0.53]], skin("#E9E4DA", "plain", { gloss: 0.5 }), { n: 12 });
  n.stop(box4(-wide / 2, -deep / 2, wide / 2, deep / 2), 0.4); n.hide(-wide / 2, -deep / 2, 0.32, wide / 2, deep / 2, 0.37);
}
export function rug(n, wide, deep, hex = "#CFC6B6") { n.box(-wide / 2, -deep / 2, 0, wide / 2, deep / 2, 0.012, skin(hex, "rug"), { step: 0.3, faces: "TNSEW" }); }
export function tv(n, { wide = 2.6, inch = 1.55, stand = "#E9E5DD", wall = true } = {}) { // 낮은 장과 벽에 건 텔레비전
  const s = skin(stand, "plain", { gloss: 0.25 }), h = (inch * 9) / 16;
  n.box(-wide / 2, 0.02, 0.08, wide / 2, 0.4, 0.42, s, { step: 0.7, hide: true }); n.box(-wide / 2 + 0.05, 0.05, 0, wide / 2 - 0.05, 0.36, 0.08, shade, { faces: "NEW" });
  for (let i = 1; i < 4; i++) { const x = -wide / 2 + (wide * i) / 4; n.box(x - 0.003, 0.4, 0.09, x + 0.003, 0.402, 0.41, shade, { faces: "N" }); }
  n.box(-inch / 2, wall ? 0.01 : 0.12, 0.78, inch / 2, wall ? 0.05 : 0.16, 0.78 + h, black); n.sheet([inch / 2 - 0.012, wall ? 0.051 : 0.161, 0.792], [-inch / 2 + 0.012, wall ? 0.051 : 0.161, 0.792], [-inch / 2 + 0.012, wall ? 0.051 : 0.161, 0.768 + h], [inch / 2 - 0.012, wall ? 0.051 : 0.161, 0.768 + h], skin("#0B0D10", "screen", { gloss: 0.9 }));
  n.box(-0.45, 0.2, 0.42, 0.45, 0.28, 0.48, dark);
  n.lathe(wide / 2 - 0.25, 0.2, [[0.05, 0.42], [0.075, 0.5], [0.06, 0.64], [0.03, 0.7]], skin("#CBB9A0", "plain", { gloss: 0.3 }), { n: 12 });
  n.stop(box4(-wide / 2, 0, wide / 2, 0.42), 0.45);
}
export function plant(n, tall = 1.5, seed = 0.3) { // 화분에 심은 나무: 넓은 잎 여럿
  const pot = skin("#D8D3CA", "plain", { gloss: 0.2 }), leaf = skin(seed > 0.5 ? "#4D6B45" : "#5B7A4C", "leaf"), r = 0.17;
  n.lathe(0, 0.22, [[r * 0.72, 0], [r, 0.34], [r * 0.9, 0.34], [r * 0.86, 0.3], [0, 0.3]], pot, { n: 14 });
  n.rod([0, 0.22, 0.28], [0.03, 0.24, tall * 0.62], 0.014, skin("#6E5A44"), { n: 5 });
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + seed * 6, up = 0.45 + (i / 16) * 0.55, l = 0.3 + 0.12 * Math.sin(i * 1.7), h = tall * up * 0.86, c = Math.cos(a), s = Math.sin(a), w = l * 0.24, x = 0.02, y = 0.23, tip = [x + c * l, y + s * l, h + l * 0.25], mid = [x + c * l * 0.55, y + s * l * 0.55, h + l * 0.42], root = [x + c * 0.03, y + s * 0.03, h];
    const L = [mid[0] - s * w, mid[1] + c * w, mid[2]], R = [mid[0] + s * w, mid[1] - c * w, mid[2]], put = (p, q, t) => { const u = p.map((v, k) => q[k] - v), v = p.map((e, k) => t[k] - e), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], e = Math.hypot(...m) || 1, k = m.map((z) => z / e), b = k.map((z) => -z); const i0 = [p, q, t].map((z) => n.dot(z, k, z[0], z[2], leaf)), i1 = [p, q, t].map((z) => n.dot(z, b, z[0], z[2], leaf)); n.heap.face(...i0); n.heap.face(i1[0], i1[2], i1[1]); };
    put(root, R, L); put(L, R, tip);
  }
  n.stop([[-0.17, 0.05], [0.17, 0.05], [0.17, 0.39], [-0.17, 0.39]], 0.6); n.hide(-r, 0.05, 0, r, 0.39, 0.34);
}
export function floorLamp(n) {
  n.lathe(0, 0.2, [[0.14, 0], [0.14, 0.02], [0.012, 0.03], [0.012, 1.42]], dark, { n: 12 });
  n.lathe(0, 0.2, [[0.17, 1.38], [0.13, 1.66]], skin("#F1E3C8", "cloth", { emit: 0.55 }), { n: 16 });
  n.lamp(0, 0.2, 1.4, { power: 0.5, warm: 1, show: false }); n.stop([[-0.12, 0.08], [0.12, 0.08], [0.12, 0.32], [-0.12, 0.32]], 1);
}
export function picture(n, wide, tall, h, seed, frame = "#2E2B28") { // 벽에 건 그림
  n.box(-wide / 2, 0.002, h, wide / 2, 0.028, h + tall, skin(frame, "plain", { gloss: 0.3 })); n.sheet([wide / 2 - 0.025, 0.03, h + 0.025], [-wide / 2 + 0.025, 0.03, h + 0.025], [-wide / 2 + 0.025, 0.03, h + tall - 0.025], [wide / 2 - 0.025, 0.03, h + tall - 0.025], skin("#E8E2D6", "art", { seed, gloss: 0.1 }));
}
// 창 양옆에 모아 둔 커튼. 창은 x0~x1, 천장 높이 high
export function curtains(n, x0, x1, high, { hex = "#E6E0D5", sheer = "#F4F2EC", part = 0.16, low = 0.03 } = {}) {
  const hang = (a, b, y, s, waves) => { const steps = waves * 6; let last = null; for (let i = 0; i <= steps; i++) { const t = i / steps, x = a + (b - a) * t, p = t * waves * Math.PI * 2, z = y + Math.sin(p) * 0.035, m = [Math.cos(p) * -0.75, 1]; const l = Math.hypot(...m), k = [n.dot([x, z, low], [m[0] / l, m[1] / l, 0], x, 0, s), n.dot([x, z, high], [m[0] / l, m[1] / l, 0], x, high, s)]; if (last) n.heap.quad(k[0], last[0], last[1], k[1]); last = k; } };
  const w = Math.min(0.75, (x1 - x0) * part + 0.12), c = skin(hex, "cloth"), v = skin(sheer, "sheer");
  hang(x0 - 0.06, x0 - 0.06 + w, 0.09, c, Math.round(w / 0.1)); hang(x1 + 0.06 - w, x1 + 0.06, 0.09, c, Math.round(w / 0.1));
  hang(x0 - 0.02, x0 + w * 0.8, 0.04, v, Math.round(w / 0.13)); hang(x1 - w * 0.8, x1 + 0.02, 0.04, v, Math.round(w / 0.13));
}

// ── 식탁 ────────────────────────────────────────────────────

export function dining(n, { wide = 1.6, deep = 0.85, hex = "#9A7A5B", cloth = "#C7BCA9", stone = null, light = true, high = 2.35 } = {}) {
  const t = stone ? skin(stone, "marble", { gloss: 0.7, size: 1.6 }) : skin(hex, "grain", { gloss: 0.35 }), l = skin(tint(hex, -0.2), "grain", { gloss: 0.2 });
  n.soft(-wide / 2, -deep / 2, 0.7, wide / 2, deep / 2, 0.74, 0.018, t, { under: true });
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) n.rod([x * (wide / 2 - 0.12), y * (deep / 2 - 0.1), 0], [x * (wide / 2 - 0.15), y * (deep / 2 - 0.13), 0.7], 0.022, l, { n: 7, r2: 0.03 });
  const many = wide > 1.9 ? 3 : 2;
  for (let i = 0; i < many; i++) { const x = (i - (many - 1) / 2) * Math.min(0.68, (wide - 0.2) / many); n.put(x, -deep / 2 - 0.3, 0, 0, () => chair(n, { hex: cloth, leg: tint(hex, -0.2) })); n.put(x, deep / 2 + 0.3, 0, 180, () => chair(n, { hex: cloth, leg: tint(hex, -0.2) })); }
  n.lathe(0, 0, [[0.05, 0.74], [0.11, 0.79], [0.13, 0.83], [0.12, 0.83], [0.05, 0.77]], skin("#E3DACB", "plain", { gloss: 0.4 }), { n: 14 });
  for (const [x, y, h] of [[0.04, 0.02, "#C9722E"], [-0.04, 0.03, "#C0472F"], [0, -0.04, "#D29A33"]]) n.soft(x - 0.036, y - 0.036, 0.785, x + 0.036, y + 0.036, 0.855, 0.035, skin(h, "plain", { gloss: 0.4 }), { n: 2, under: true });
  if (light) for (const x of wide > 1.9 ? [-0.5, 0, 0.5] : [-0.32, 0.32]) { n.rod([x, 0, 1.72], [x, 0, high], 0.004, dark, { n: 4, cap: false }); n.lathe(x, 0, [[0.12, 1.52], [0.105, 1.6], [0.05, 1.7], [0.012, 1.73]], skin("#3A3835", "metal", { gloss: 0.4 }), { n: 16 }); n.lathe(x, 0, [[0, 1.525], [0.115, 1.525]].reverse(), skin("#FFE6BE", "plain", { emit: 1 }), { n: 16 }); n.lamp(x, 0, 1.5, { power: 0.55, warm: 0.9, show: false }); }
  n.stop(box4(-wide / 2 - 0.02, -deep / 2 - 0.28, wide / 2 + 0.02, deep / 2 + 0.28), 0.8); n.hide(-wide / 2, -deep / 2, 0.69, wide / 2, deep / 2, 0.74);
}

// ── 침실 ────────────────────────────────────────────────────

export function bed(n, { wide = 1.6, long = 2.05, hex = "#D9D2C6", frame = "#9C8468", throwHex = "#8C9A97" } = {}) {
  const f = skin(frame, "cloth"), sheet = skin("#F1EEE8", "cloth"), duvet = skin(hex, "cloth"), t = skin(throwHex, "cloth");
  n.soft(-wide / 2 - 0.06, 0, 0, wide / 2 + 0.06, 0.09, 1.02, 0.035, f); n.box(-wide / 2 - 0.02, 0.06, 0.06, wide / 2 + 0.02, long + 0.03, 0.27, f, { hide: true, step: 0.6 }); n.box(-wide / 2 + 0.06, 0.12, 0, wide / 2 - 0.06, long - 0.08, 0.06, shade, { faces: "NEW" });
  n.soft(-wide / 2, 0.09, 0.27, wide / 2, long, 0.5, 0.06, sheet); n.soft(-wide / 2 - 0.05, 0.72, 0.3, wide / 2 + 0.05, long + 0.03, 0.57, 0.08, duvet, { puff: 0.035, n: 3 });
  n.soft(-wide / 2 - 0.055, 0.68, 0.36, wide / 2 + 0.055, 0.98, 0.585, 0.06, sheet, { n: 2 }); n.soft(-wide / 2 - 0.06, long - 0.55, 0.32, wide / 2 + 0.06, long - 0.05, 0.6, 0.07, t, { puff: 0.02 });
  const k = wide > 1.35 ? [-wide / 4, wide / 4] : [0], w = wide > 1.35 ? wide / 2 - 0.08 : wide - 0.24;
  for (const x of k) { n.soft(x - w / 2, 0.14, 0.48, x + w / 2, 0.58, 0.64, 0.075, sheet, { n: 3, puff: 0.03 }); n.put(x, 0.11, 0.5, 0, () => n.soft(-w / 2 + 0.02, 0, 0, w / 2 - 0.02, 0.15, 0.4, 0.07, skin(tint(hex, -0.12), "cloth"), { n: 3 })); }
  n.stop(box4(-wide / 2 - 0.05, 0, wide / 2 + 0.05, long + 0.03), 0.62); n.hide(-wide / 2, 0.05, 0.06, wide / 2, long, 0.55); n.hide(-wide / 2, 0, 0, wide / 2, 0.09, 1);
}
export function nightstand(n, { hex = "#A98C6C", lamp = true } = {}) {
  const s = skin(hex, "grain", { gloss: 0.25 });
  n.box(-0.22, 0.01, 0.12, 0.22, 0.4, 0.48, s, { hide: true }); n.box(-0.215, 0.401, 0.299, 0.215, 0.403, 0.303, shade, { faces: "N" }); for (const [x, y] of [[-0.18, 0.05], [0.18, 0.05], [-0.18, 0.36], [0.18, 0.36]]) n.rod([x, y, 0], [x, y, 0.12], 0.012, dark, { n: 5 });
  if (lamp) { n.lathe(0, 0.18, [[0.07, 0.48], [0.075, 0.5], [0.015, 0.52], [0.012, 0.68]], skin("#C9A56B", "metal", { gloss: 0.7 }), { n: 12 }); n.lathe(0, 0.18, [[0.13, 0.66], [0.09, 0.86]], skin("#F6E8CD", "cloth", { emit: 0.6 }), { n: 16 }); n.lamp(0, 0.18, 0.7, { power: 0.22, warm: 1, show: false }); }
  n.stop(box4(-0.22, 0, 0.22, 0.4), 0.5);
}
export function desk(n, { wide = 1.2, deep = 0.6, hex = "#C6AD8C", screen = true } = {}) {
  const t = skin(hex, "grain", { gloss: 0.3 }), w = skin("#ECEAE4", "plain", { gloss: 0.3 });
  n.box(-wide / 2, 0, 0.7, wide / 2, deep, 0.73, t, { faces: "NSEWTB" }); for (const x of [-wide / 2, wide / 2 - 0.03]) n.box(x, 0.02, 0, x + 0.03, deep - 0.02, 0.7, w); n.box(wide / 2 - 0.42, 0.05, 0.12, wide / 2 - 0.04, deep - 0.04, 0.68, w); for (const h of [0.31, 0.5]) n.box(wide / 2 - 0.41, deep - 0.04, h, wide / 2 - 0.05, deep - 0.037, h + 0.005, shade, { faces: "N" });
  if (screen) { n.box(-0.34, 0.14, 0.86, 0.22, 0.17, 1.2, black); n.sheet([0.21, 0.171, 0.87], [-0.33, 0.171, 0.87], [-0.33, 0.171, 1.19], [0.21, 0.171, 1.19], skin("#10151B", "screen", { gloss: 0.8, seed: 0.5 })); n.rod([-0.06, 0.13, 0.73], [-0.06, 0.13, 0.95], 0.016, steel, { n: 6 }); n.box(-0.18, 0.07, 0.73, 0.06, 0.24, 0.742, steel); n.box(-0.3, 0.33, 0.73, 0.12, 0.46, 0.745, skin("#D7D8D8")); }
  n.put(-0.06, deep + 0.32, 0, 180, () => { // 바퀴 달린 의자
    const c = skin("#5E666B", "cloth"); n.soft(-0.23, 0.02, 0.42, 0.23, 0.47, 0.51, 0.04, c, { under: true }); n.soft(-0.21, -0.04, 0.6, 0.21, 0.03, 1.02, 0.035, c, { under: true }); n.rod([0, 0.24, 0.1], [0, 0.24, 0.42], 0.025, dark, { n: 8 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566; n.rod([0, 0.24, 0.1], [Math.cos(a) * 0.27, 0.24 + Math.sin(a) * 0.27, 0.05], 0.016, dark, { n: 5 }); }
  });
  n.stop(box4(-wide / 2, 0, wide / 2, deep), 0.75); n.hide(-wide / 2, 0, 0.69, wide / 2, deep, 0.73);
}
export function shelf(n, { wide = 0.8, tall = 1.9, deep = 0.3, hex = "#EDEAE3", rows = 5, seed = 0.2 } = {}) { // 책장
  const s = skin(hex, "plain", { gloss: 0.25 }), t = 0.02, luck = (i) => (Math.sin(i * 12.9898 + seed * 78) * 43758.5) % 1;
  for (const x of [-wide / 2, wide / 2 - t]) n.box(x, 0, 0, x + t, deep, tall, s, { hide: true }); n.box(-wide / 2, 0, 0, wide / 2, 0.012, tall, s, { faces: "N" });
  for (let i = 0; i <= rows; i++) { const h = (tall - t) * (i / rows); n.box(-wide / 2 + t, 0.01, h, wide / 2 - t, deep, h + t, s, { faces: "NTB", hide: true });
    if (i < rows) { const w = wide - t * 2, k = 0.45 + Math.abs(luck(i)) * 0.5, top = ((tall - t) / rows) * (0.62 + Math.abs(luck(i + 9)) * 0.2); n.box(-wide / 2 + t, 0.04, h + t, -wide / 2 + t + w * k, deep - 0.05, h + t + top, skin("#B9A892", "books", { seed: Math.abs(luck(i + 3)) })); if (k < 0.72) n.lathe(wide / 2 - 0.16, 0.15, [[0.05, h + t], [0.07, h + 0.08], [0.03, h + 0.18]], skin("#CDBFA8", "plain", { gloss: 0.4 }), { n: 10 }); } }
  n.stop(box4(-wide / 2, 0, wide / 2, deep), tall);
}
export function closet(n, { wide, deep = 0.6, tall = 2.3, hex = "#ECE9E2", grain = false, mirror = false, handle = "line" } = {}) { // 붙박이장: 문짝이 나란하다
  const many = Math.max(1, Math.round(wide / 0.48)), w = wide / many, s = skin(hex, grain ? "grain" : "plain", { gloss: 0.28 });
  n.box(-wide / 2, 0, 0, wide / 2, deep - 0.03, tall, skin(tint(hex, -0.25)), { faces: "EWTN", step: 0.8 }); n.box(-wide / 2, 0, 0, wide / 2, deep, 0.06, skin(tint(hex, -0.45)), { faces: "NEW" });
  for (let i = 0; i < many; i++) { const x = -wide / 2 + w * i; n.box(x + 0.0025, deep - 0.03, 0.065, x + w - 0.0025, deep, tall - 0.004, mirror && i === many - 1 ? skin("#C9D2D3", "mirror", { gloss: 1 }) : s, { faces: "NEWT", step: 0.8 }); if (handle === "line") { const e = i % 2 ? x + 0.035 : x + w - 0.045; n.box(e, deep, 0.95, e + 0.01, deep + 0.018, 1.25, steel); } }
  n.stop(box4(-wide / 2, 0, wide / 2, deep), tall); n.hide(-wide / 2, 0, 0, wide / 2, deep, tall);
}
export function vanity(n, { wide = 1, hex = "#DCD2C2" } = {}) {
  const s = skin(hex, "plain", { gloss: 0.3 }), d = 0.45;
  n.box(-wide / 2, 0, 0.6, wide / 2, d, 0.75, s, { faces: "NSEWTB" }); for (const x of [-wide / 2, wide / 2 - 0.03]) n.box(x, 0, 0, x + 0.03, d, 0.6, s); n.lathe(0, 0.012, [[0.36, 0]], s, { n: 4 });
  n.sheet([wide * 0.36, 0.012, 0.95], [-wide * 0.36, 0.012, 0.95], [-wide * 0.36, 0.012, 1.75], [wide * 0.36, 0.012, 1.75], skin("#CBD4D5", "mirror", { gloss: 1 }));
  for (const [x, c] of [[-0.3, "#C98F86"], [-0.22, "#E4D9C4"], [0.28, "#8FA39A"]]) n.lathe(x, 0.12, [[0.022, 0.75], [0.022, 0.83], [0.01, 0.85], [0.01, 0.88]], skin(c, "plain", { gloss: 0.6 }), { n: 8 });
  n.put(0, d + 0.12, 0, 0, () => { n.soft(-0.2, 0, 0.36, 0.2, 0.34, 0.46, 0.04, skin("#C8B9A6", "cloth"), { under: true }); for (const [x, y] of [[-0.15, 0.05], [0.15, 0.05], [-0.15, 0.29], [0.15, 0.29]]) n.rod([x, y, 0], [x, y, 0.37], 0.012, skin("#C2A067", "metal", { gloss: 0.6 }), { n: 5 }); });
  n.stop(box4(-wide / 2, 0, wide / 2, d), 0.76); n.hide(-wide / 2, 0, 0.6, wide / 2, d, 0.75);
}

// ── 주방 ────────────────────────────────────────────────────

// 조리대 한 줄. kind: sink 개수대, cook 가스레인지, plain. up: 윗장을 달지
export function counter(n, { wide, deep = 0.62, kind = "plain", low = "#EDEAE4", high = "#EDEAE4", top = "#E4DFD6", up = true, ceil = 2.35, splash = null, panel = false } = {}) {
  const many = Math.max(1, Math.round(wide / 0.55)), w = wide / many, s = skin(low, panel ? "grain" : "plain", { gloss: 0.32 }), t = skin(top, "marble", { gloss: 0.7, size: 1.4 }), h = 0.86;
  n.box(-wide / 2, 0, 0.1, wide / 2, deep - 0.03, h - 0.03, skin(tint(low, -0.3)), { faces: "EWN" }); n.box(-wide / 2 + 0.01, 0, 0, wide / 2 - 0.01, deep - 0.08, 0.1, shade, { faces: "NEW" });
  for (let i = 0; i < many; i++) { const x = -wide / 2 + w * i, drawer = (i * 7 + many) % 3 === 0; for (const [a, b] of drawer ? [[0.105, 0.34], [0.345, 0.58], [0.585, h - 0.055]] : [[0.105, h - 0.055]]) n.box(x + 0.002, deep - 0.03, a, x + w - 0.002, deep - 0.01, b, s, { faces: "NEWT" }); }
  n.box(-wide / 2, 0, h - 0.03, wide / 2, deep, h, t, { faces: "NEWTB", step: 0.5 });
  const wall = skin(splash || tint(top, 0.15), "marble", { gloss: 0.6, size: 1.6 }); n.sheet([wide / 2, 0.006, h], [-wide / 2, 0.006, h], [-wide / 2, 0.006, up ? 1.48 : h + 0.12], [wide / 2, 0.006, up ? 1.48 : h + 0.12], wall, { step: 0.4 });
  if (kind === "sink") {
    const c = Math.min(0, wide / 2 - 0.6); n.box(c - 0.38, 0.12, h, c + 0.38, 0.52, h + 0.004, steel, { faces: "TNSEW" }); n.sheet([c - 0.36, 0.14, h + 0.005], [c + 0.36, 0.14, h + 0.005], [c + 0.36, 0.5, h + 0.005], [c - 0.36, 0.5, h + 0.005], skin("#6F7476", "metal", { gloss: 0.5 }));
    n.rod([c, 0.09, h], [c, 0.09, h + 0.34], 0.013, chrome, { n: 8 }); let last = [c, 0.09, h + 0.34]; for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI, q = [c, 0.09 + 0.09 - Math.cos(a) * 0.09, h + 0.34 + Math.sin(a) * 0.09]; n.rod(last, q, 0.012, chrome, { n: 7, cap: false }); last = q; } n.rod(last, [last[0], last[1], last[2] - 0.05], 0.014, chrome, { n: 8 });
  }
  if (kind === "cook") {
    n.box(-0.3, 0.06, h, 0.3, 0.56, h + 0.008, black, { faces: "NSEWT" }); for (const [x, y, r] of [[-0.14, 0.2, 0.09], [0.14, 0.2, 0.075], [0, 0.42, 0.1]]) n.lathe(x, y, [[r, h + 0.0085], [r - 0.006, h + 0.0085]], skin("#6D7174", "plain", { gloss: 0.4 }), { n: 24 });
    n.box(-0.29, deep - 0.009, 0.2, 0.29, deep - 0.004, h - 0.09, black, { faces: "N" }); n.box(-0.24, deep, h - 0.16, 0.24, deep + 0.03, h - 0.14, steel);
    if (up) { n.box(-0.3, 0, 1.5, 0.3, 0.42, 1.62, steel, { faces: "NEWB" }); n.box(-0.14, 0, 1.62, 0.14, 0.28, ceil, steel, { faces: "NEW" }); }
  }
  if (up) for (let i = 0; i < many; i++) { const x = -wide / 2 + w * i, m = x + w / 2; if (kind === "cook" && Math.abs(m) < 0.3 + w / 2 - 0.01) continue; n.box(x, 0, 1.48, x + w, 0.31, ceil, skin(tint(high, -0.2)), { faces: "EWB" }); n.box(x + 0.002, 0.31, 1.482, x + w - 0.002, 0.33, ceil - 0.004, skin(high, "plain", { gloss: 0.32 }), { faces: "NEWB" }); }
  if (up) { n.box(-wide / 2 + 0.05, 0.05, 1.468, wide / 2 - 0.05, 0.09, 1.479, skin("#FFF1DA", "plain", { emit: 0.9 }), { faces: "NSEWB" }); n.lamp(0, 0.1, 1.46, { wide: Math.max(0.4, wide - 0.2), deep: 0.12, power: 0.32, warm: 0.6, show: false }); n.hide(-wide / 2, 0, 1.48, wide / 2, 0.33, ceil); }
  n.stop(box4(-wide / 2, 0, wide / 2, deep), h); n.hide(-wide / 2, 0, 0, wide / 2, deep - 0.01, h - 0.01);
}
export function island(n, { wide, deep, low = "#8C7B69", top = "#E4DFD6", stools = 2 } = {}) {
  const s = skin(low, "grain", { gloss: 0.3 }), t = skin(top, "marble", { gloss: 0.75, size: 1.6 });
  n.box(-wide / 2 + 0.03, 0.02, 0.08, wide / 2 - 0.03, deep - 0.03, 0.85, s, { step: 0.5 }); n.box(-wide / 2 + 0.06, 0.06, 0, wide / 2 - 0.06, deep - 0.08, 0.08, shade, { faces: "NSEW" }); n.box(-wide / 2, 0, 0.85, wide / 2, deep, 0.89, t, { faces: "NSEWTB", step: 0.5 });
  for (let i = 0; i < stools; i++) n.put(((i - (stools - 1) / 2) * wide) / Math.max(stools, 1.6), deep + 0.24, 0, 180, () => { n.soft(-0.17, 0, 0.6, 0.17, 0.32, 0.66, 0.025, skin("#CFC4B2", "cloth"), { under: true }); for (const [x, y] of [[-0.14, 0.03], [0.14, 0.03], [-0.14, 0.29], [0.14, 0.29]]) n.rod([x * 1.15, y, 0], [x, y, 0.61], 0.011, dark, { n: 5 }); });
  n.stop(box4(-wide / 2, 0, wide / 2, deep), 0.9); n.hide(-wide / 2, 0, 0, wide / 2, deep, 0.87);
}
export function fridge(n, { wide = 0.92, deep = 0.7, tall = 1.85, hex = "#DAD7D0", ceil = 2.35, frame = "#E8E5DE" } = {}) {
  const s = skin(hex, "plain", { gloss: 0.5 }), f = skin(frame, "plain", { gloss: 0.3 }), w = Math.min(wide - 0.04, 0.92), many = wide > 1.6 ? 2 : 1;
  n.box(-wide / 2, 0, 0, wide / 2, deep - 0.06, ceil, f, { faces: "EWT", step: 0.7 }); n.box(-wide / 2, deep - 0.08, tall + 0.03, wide / 2, deep - 0.06, ceil, f, { faces: "NB" });
  for (let k = 0; k < many; k++) { const c = many > 1 ? (k ? wide / 4 : -wide / 4) : 0; for (const [a, b] of [[c - w / 2, c - 0.003], [c + 0.003, c + w / 2]]) for (const [p, q] of [[0.05, 0.72], [0.726, tall]]) n.box(a, 0.02, p, b, deep, q, s, { faces: "NEWT", step: 0.6 }); n.box(c - w / 2, 0.03, 0, c + w / 2, deep - 0.05, 0.05, shade, { faces: "N" }); }
  n.box(-wide / 2, 0.02, 0, -wide / 2 + 0.02, deep - 0.06, ceil, f, { faces: "NE" }); n.box(wide / 2 - 0.02, 0.02, 0, wide / 2, deep - 0.06, ceil, f, { faces: "NW" });
  n.stop(box4(-wide / 2, 0, wide / 2, deep), ceil); n.hide(-wide / 2, 0, 0, wide / 2, deep, ceil);
}
export function washer(n, { stack = true } = {}) {
  const w = 0.64, d = 0.62; for (const [h, hex] of stack ? [[0, "#E9EAEA"], [0.99, "#E9EAEA"]] : [[0, "#E9EAEA"]]) { n.box(-w / 2, 0, h + 0.01, w / 2, d, h + 0.97, skin(hex, "plain", { gloss: 0.5 }), { step: 0.6 }); n.put(0, d + 0.004, h + 0.47, 0, () => { for (const [r, z, c] of [[0.23, 0, steel], [0.185, 0.012, black]]) { const m = 24, o = n.dot([0, z, 0], [0, 1, 0], 0, 0, c), e = Array.from({ length: m + 1 }, (_, i) => n.dot([Math.cos((i / m) * 6.2832) * r, z, Math.sin((i / m) * 6.2832) * r], [0, 1, 0], 0, 0, c)); for (let i = 0; i < m; i++) n.heap.face(o, e[i + 1], e[i]); } }); n.box(-0.27, d, h + 0.85, 0.27, d + 0.003, h + 0.93, black, { faces: "N" }); }
  n.stop(box4(-w / 2, 0, w / 2, d), 1.9); n.hide(-w / 2, 0, 0, w / 2, d, stack ? 1.95 : 0.97);
}

// ── 욕실 ────────────────────────────────────────────────────

export function toilet(n) {
  const c = ceramic;
  n.soft(-0.19, 0, 0.36, 0.19, 0.17, 0.8, 0.03, c); n.lathe(0, 0.4, [[0.12, 0], [0.13, 0.1], [0.175, 0.34], [0.185, 0.4]], c, { n: 20, squash: 1.35 }); n.box(-0.12, 0.08, 0, 0.12, 0.3, 0.38, c, { faces: "NSEW" });
  n.lathe(0, 0.4, [[0.19, 0.4], [0.195, 0.415], [0.18, 0.44], [0, 0.445]], skin("#FBFAF8", "plain", { gloss: 0.7 }), { n: 20, squash: 1.35 }); n.box(-0.03, 0.05, 0.8, 0.03, 0.09, 0.806, chrome);
  n.stop(box4(-0.19, 0, 0.19, 0.62), 0.45); n.hide(-0.17, 0.02, 0.05, 0.17, 0.6, 0.4);
}
export function basin(n, { wide = 0.7, deep = 0.48, hex = "#D9D3C8", mirror = true, high = 2.2 } = {}) {
  const s = skin(hex, "plain", { gloss: 0.3 }), t = skin("#F2F0EB", "plain", { gloss: 0.75 }), h = 0.82;
  n.box(-wide / 2, 0, 0.3, wide / 2, deep - 0.03, h - 0.04, s, { faces: "NSEWB" }); n.box(-wide / 2, 0, h - 0.04, wide / 2, deep, h, t, { faces: "NSEWT" });
  n.lathe(0, deep * 0.55, [[0.13, h], [0.19, h + 0.1], [0.2, h + 0.12], [0.185, h + 0.12], [0.11, h + 0.03], [0, h + 0.025]], ceramic, { n: 22 }); n.rod([0, 0.07, h], [0, 0.07, h + 0.24], 0.013, chrome, { n: 8 }); n.rod([0, 0.07, h + 0.235], [0, 0.2, h + 0.225], 0.011, chrome, { n: 8 });
  if (mirror) { const w = Math.max(0.5, wide), m = skin("#C8D2D4", "mirror", { gloss: 1 }); n.box(-w / 2, 0, 1.15, w / 2, 0.14, Math.min(high - 0.12, 1.95), skin(tint(hex, 0.3)), { faces: "EWTB" }); n.sheet([w / 2, 0.141, 1.15], [-w / 2, 0.141, 1.15], [-w / 2, 0.141, Math.min(high - 0.12, 1.95)], [w / 2, 0.141, Math.min(high - 0.12, 1.95)], m); n.box(-w / 2, 0.1, 1.135, w / 2, 0.13, 1.149, skin("#FFF4E2", "plain", { emit: 1 }), { faces: "NSB" }); n.lamp(0, 0.16, 1.13, { wide: w, deep: 0.05, power: 0.22, warm: 0.5, show: false }); }
  n.stop(box4(-wide / 2, 0, wide / 2, deep), h); n.hide(-wide / 2, 0, 0.3, wide / 2, deep, h);
}
export function tub(n, wide, deep) { // 등이 긴 쪽 벽에 닿은 욕조
  const c = ceramic, h = 0.52, e = 0.07;
  n.box(-wide / 2, 0, 0, wide / 2, deep, h, c, { faces: "NSEW", step: 0.6 }); for (const p of [[-wide / 2, 0, wide / 2, e], [-wide / 2, deep - e, wide / 2, deep], [-wide / 2, e, -wide / 2 + e, deep - e], [wide / 2 - e, e, wide / 2, deep - e]]) n.box(p[0], p[1], h, p[2], p[3], h + 0.02, c, { faces: "NSEWT" });
  const a = [-wide / 2 + e, e], b = [wide / 2 - e, deep - e], k = 0.09; for (const q of [[[a[0], a[1]], [b[0], a[1]], [b[0] - k, a[1] + k], [a[0] + k, a[1] + k]], [[b[0], a[1]], [b[0], b[1]], [b[0] - k, b[1] - k], [b[0] - k, a[1] + k]], [[b[0], b[1]], [a[0], b[1]], [a[0] + k, b[1] - k], [b[0] - k, b[1] - k]], [[a[0], b[1]], [a[0], a[1]], [a[0] + k, a[1] + k], [a[0] + k, b[1] - k]]]) n.sheet([...q[0], h + 0.02], [...q[1], h + 0.02], [...q[2], 0.12], [...q[3], 0.12], c);
  n.sheet([a[0] + k, a[1] + k, 0.12], [b[0] - k, a[1] + k, 0.12], [b[0] - k, b[1] - k, 0.12], [a[0] + k, b[1] - k, 0.12], c); n.rod([wide / 2 - 0.18, 0.02, 0.75], [wide / 2 - 0.18, 0.14, 0.74], 0.018, chrome, { n: 8 }); n.box(wide / 2 - 0.28, 0, 0.84, wide / 2 - 0.08, 0.05, 0.9, chrome);
  n.stop(box4(-wide / 2, 0, wide / 2, deep), h); n.hide(-wide / 2, 0, 0, wide / 2, deep, h - 0.05);
}
export function shower(n, wide, deep, high = 2.2) { // 유리 칸막이와 해바라기 수전
  n.clear([wide / 2, deep], [-wide / 2 + 0.6, deep], 0.02, 2, "#B4C8C5"); for (const x of [-wide / 2 + 0.6]) n.box(x - 0.012, deep - 0.012, 0, x + 0.012, deep + 0.012, 2, chrome, { faces: "NSEW" });
  n.rod([0, 0.04, 0.95], [0, 0.04, 2.05], 0.011, chrome, { n: 7 }); n.rod([0, 0.04, 2.05], [0, 0.32, 2.05], 0.011, chrome, { n: 7 }); n.lathe(0, 0.32, [[0, 2.03], [0.115, 2.03]].reverse(), chrome, { n: 20 }); n.lathe(0, 0.32, [[0.115, 2.03], [0.11, 2.045], [0, 2.05]], chrome, { n: 20 }); n.box(-0.14, 0.01, 0.98, 0.14, 0.07, 1.03, chrome);
  if (wide > 0.7) n.bar([wide / 2, deep], [-wide / 2 + 0.6, deep], 0, 0.6);
}

// ── 현관 ────────────────────────────────────────────────────

export function shoes(n, { wide, deep = 0.35, tall = 2.3, hex = "#E9E5DD", mirror = true } = {}) { // 가운데가 트이고 밑이 뜬 신발장
  const s = skin(hex, "plain", { gloss: 0.3 }), many = Math.max(1, Math.round(wide / 0.42)), w = wide / many;
  n.box(-wide / 2, 0, 0.22, wide / 2, deep - 0.02, tall, skin(tint(hex, -0.25)), { faces: "EWTB", step: 0.8 });
  for (let i = 0; i < many; i++) { const x = -wide / 2 + w * i, open = many > 2 && i === many >> 1; for (const [a, b] of open ? [[0.22, 0.9], [1.4, tall]] : [[0.22, tall]]) n.box(x + 0.002, deep - 0.02, a, x + w - 0.002, deep, b, mirror && i === many - 1 && !open ? skin("#C9D2D3", "mirror", { gloss: 1 }) : s, { faces: "NEWTB", step: 0.8 }); if (open) { n.box(x, 0.02, 0.9, x + w, 0.03, 1.4, skin(tint(hex, -0.08), "grain"), { faces: "N" }); n.box(x + 0.02, 0.1, 1.385, x + w - 0.02, 0.14, 1.398, skin("#FFF0D8", "plain", { emit: 1 }), { faces: "NSB" }); n.lathe(x + w / 2, 0.18, [[0.04, 0.9], [0.06, 0.95], [0.035, 1.06], [0.02, 1.1]], skin("#B9A58A", "plain", { gloss: 0.4 }), { n: 10 }); } }
  n.box(-wide / 2 + 0.03, 0.12, 0.205, wide / 2 - 0.03, 0.16, 0.218, skin("#FFE9C8", "plain", { emit: 0.9 }), { faces: "NSB" }); n.lamp(0, 0.2, 0.2, { wide, deep: 0.1, power: 0.12, warm: 0.9, show: false });
  n.stop(box4(-wide / 2, 0, wide / 2, deep), tall); n.hide(-wide / 2, 0, 0.22, wide / 2, deep, tall);
}
export function wallpad(n, h = 1.35) { n.box(-0.13, 0, h, 0.13, 0.018, h + 0.17, black); n.sheet([0.115, 0.0185, h + 0.015], [-0.115, 0.0185, h + 0.015], [-0.115, 0.0185, h + 0.155], [0.115, 0.0185, h + 0.155], skin("#1D2B3A", "screen", { gloss: 0.7, seed: 0.8, emit: 0.25 })); }
export function switches(n, h = 1.1) { n.box(-0.04, 0, h, 0.04, 0.009, h + 0.12, white); }
export function airing(n, wide, high) { // 천장에 건 빨래 건조대
  for (let i = 0; i < 4; i++) n.rod([-wide / 2, 0.2 + i * 0.12, high - 0.25], [wide / 2, 0.2 + i * 0.12, high - 0.25], 0.009, steel, { n: 6 }); for (const x of [-wide / 2 + 0.05, wide / 2 - 0.05]) n.box(x - 0.015, 0.16, high - 0.27, x + 0.015, 0.6, high - 0.24, white);
}
export function cassette(n, h) { // 천장형 에어컨
  n.box(-0.55, -0.18, h - 0.022, 0.55, 0.18, h, white, { faces: "NSEWB" }); n.sheet([-0.48, 0.13, h - 0.0225], [0.48, 0.13, h - 0.0225], [0.48, 0.05, h - 0.0225], [-0.48, 0.05, h - 0.0225], skin("#4A4C4D", "ribs"));
}

// ── 여럿이 쓰는 곳 ──────────────────────────────────────────

// 객석 한 줄. path는 앉은 사람이 무대를 볼 때 오른쪽에서 왼쪽으로 이은 점들 [x, y](앞은 진행 방향의 왼쪽), 바닥 높이 h. 자리마다의 틈은 무늬(seats)로 그린다
export function row(n, path, h, { hex = "#7A2F2A", back = "#4A3728", wide = 0.55, tall = 0.86, stop = true } = {}) {
  const s = skin(hex, "seats", { size: wide }), b = skin(back, "seats", { size: wide, gloss: 0.3 }), side = path.map((p, i) => { const a = path[Math.max(0, i - 1)], c = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; }), at = (i, d, z) => [path[i][0] + side[i][0] * d, path[i][1] + side[i][1] * d, h + z];
  let far = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const j = i + 1, o = { u: far }, q = (a, c, sk) => n.sheet(at(i, ...a), at(j, ...a), at(j, ...c), at(i, ...c), sk, o); far += Math.hypot(path[j][0] - path[i][0], path[j][1] - path[i][1]);
    q([0.02, tall], [0.1, 0.44], s); q([0.1, 0.44], [0.56, 0.46], s); q([0.56, 0.46], [0.54, 0.3], s); // 등받이 앞, 방석, 방석 앞
    n.sheet(at(j, -0.08, 0.1), at(i, -0.08, 0.1), at(i, -0.02, tall), at(j, -0.02, tall), b, o); n.sheet(at(i, 0.02, tall), at(i, -0.02, tall), at(j, -0.02, tall), at(j, 0.02, tall), b, o); // 등받이 뒤와 위
    if (stop) n.stop([at(i, -0.08, 0), at(j, -0.08, 0), at(j, 0.5, 0), at(i, 0.5, 0)].map((p) => p.slice(0, 2)), h + tall, h);
  }
}

// 에스컬레이터: 원점에서 +y로 long만큼 가며 rise만큼 오른다(rise가 음수면 내려간다). 타면 걸어 오르내릴 수 있다
export function escalator(n, { wide = 1.0, rise = 5, long = Math.abs(rise) * 1.75 + 2.4, hex = "#C8CCCE" } = {}) {
  const W = wide / 2, flat = 1.2, inox = skin(hex, "metal", { gloss: 0.6 }), dark = skin("#2B2D2F", "ribs", { gloss: 0.3 }), y0 = flat, y1 = long - flat, line = [[0, 0], [y0, 0], [y1, rise], [long, rise]];
  for (let i = 0; i < 3; i++) {
    const [a, p] = line[i], [b, q] = line[i + 1];
    n.sheet([-W, a, p], [W, a, p], [W, b, q], [-W, b, q], i === 1 ? dark : skin("#8F9496", "metal", { gloss: 0.4 }));
    for (const e of [-1, 1]) { const x = e * W, X = e * (W + 0.22), l = Math.min(x, X), r = Math.max(x, X); n.sheet([l, a, p + 0.16], [r, a, p + 0.16], [r, b, q + 0.16], [l, b, q + 0.16], inox); n.sheet(e > 0 ? [X, a, p - 0.7] : [X, b, q - 0.7], e > 0 ? [X, b, q - 0.7] : [X, a, p - 0.7], e > 0 ? [X, b, q + 0.16] : [X, a, p + 0.16], e > 0 ? [X, a, p + 0.16] : [X, b, q + 0.16], inox); n.sheet(e > 0 ? [x, b, q] : [x, a, p], e > 0 ? [x, a, p] : [x, b, q], e > 0 ? [x, a, p + 0.16] : [x, b, q + 0.16], e > 0 ? [x, b, q + 0.16] : [x, a, p + 0.16], inox); const g = e * (W + 0.08); n.sheet([g, a, p + 0.16], [g, b, q + 0.16], [g, b, q + 0.94], [g, a, p + 0.94], skin("#A9BDBB", "plain", { gloss: 1 }), { heap: n.glass }); n.rod([g, a, p + 0.97], [g, b, q + 0.97], 0.035, skin("#1E1F21", "plain", { gloss: 0.4 }), { n: 6 }); }
  }
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const [a, p] = line[i], [b, q] = line[i + 1]; n.bar([e * (W + 0.1), a], [e * (W + 0.1), b], Math.min(p, q), Math.max(p, q) + 1); }
  n.sheet([W + 0.22, y0, -0.7], [-W - 0.22, y0, -0.7], [-W - 0.22, y1, rise - 0.7], [W + 0.22, y1, rise - 0.7], inox);
  const ring = (a, b) => [[-W, a], [W, a], [W, b], [-W, b]]; n.deck(ring(-0.3, y0), 0); n.deck(ring(y0, y1), [0, y0, 0], [0, y1, rise]); n.deck(ring(y1, long + 0.3), rise);
}

// 계단: 원점에서 +y로 count단. 한 단의 높이 up, 깊이 deep
export function stairs(n, { wide = 3, count = 10, up = 0.16, deep = 0.3, skinOf = skin("#CFCAC0", "stone", { gloss: 0.3 }), rail = true } = {}) {
  const W = wide / 2;
  for (let i = 0; i < count; i++) { const y = i * deep, h = i * up; n.sheet([-W, y, h], [W, y, h], [W, y, h + up], [-W, y, h + up], skinOf); n.sheet([-W, y, h + up], [W, y, h + up], [W, y + deep, h + up], [-W, y + deep, h + up], skinOf); }
  n.deck([[-W, -deep], [W, -deep], [W, count * deep], [-W, count * deep]], [0, -deep, 0], [0, (count - 1) * deep + deep * 0.5, count * up]);
  if (rail) for (const e of [-1, 1]) { const x = e * (W - 0.05), a = [x, 0, 0.9], b = [x, count * deep, count * up + 0.9]; n.rod(a, b, 0.022, METAL.steel, { n: 6 }); for (let i = 0; i <= count; i += 4) n.rod([x, i * deep, i * up], [x, i * deep, i * up + 0.9], 0.014, METAL.steel, { n: 5, cap: false }); n.bar([x, 0], [x, count * deep], 0, Math.max(1, count * up + 1)); }
}

// 안내 데스크: 등은 벽 쪽(y=0), 손님은 +y
export function reception(n, { wide = 4, deep = 0.8, hex = "#8E6E51", top = "#E4DFD6" } = {}) { n.box(-wide / 2, 0, 0, wide / 2, deep, 1.02, skin(hex, "ribs", { gloss: 0.25 }), { faces: "NSEW", stop: true }); n.box(-wide / 2 - 0.05, -0.05, 1.02, wide / 2 + 0.05, deep + 0.08, 1.08, skin(top, "marble", { gloss: 0.6, size: 1.2 }), { faces: "NSEWTB" }); for (let x = -wide / 2 + 0.8; x < wide / 2 - 0.4; x += 1.6) n.put(x, 0.3, 1.08, 180, () => { n.box(-0.26, -0.02, 0.12, 0.26, 0.02, 0.46, METAL.black); n.box(-0.03, -0.02, 0, 0.03, 0.02, 0.12, METAL.dark); }); }
