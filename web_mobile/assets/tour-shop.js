// 3D 임장의 1층 가게 안: 업종마다 방과 소품, 직원과 손님이 설 자리를 짓는다. 화면 뒤의 일꾼(tour-maker.js)에서 돌고, 그리는 일은 tour-shops.js가 한다.
// 유리가 y=0이고 y가 커질수록 안쪽이다. 밖에서 볼 때 왼쪽 끝이 x=0, 바닥이 높이 0. 단위는 m.
// 어떤 업종의 가게인지는 상가 자료를 따르고, 안의 모습과 사람은 그 업종에 있을 법하게 지어낸 것이다. 값이나 매물처럼 진짜로 읽힐 것은 적지 않는다.
import * as D from "./tour-decor.js?v=20261227afar3";
import { box4, dice, Nook, skin, tint } from "./tour-nook.js?v=20261227afar3";
import { black, bottles, ceramic, chrome, cooler, dark, globe, glow, officeChair, panelLights, pcDesk, plain, print, rack, row, shell, spotRail, steel, stool, trailing, wallClock, who, wood } from "./tour-shop-kit.js?v=20261227afar3";
import { bakery, cafe, diner, pharmacy } from "./tour-shop-food.js?v=20261227afar3";
import { FITTED, frontOf } from "./tour-stores.js?v=20261227afar3";

// ── 헤어 ────────────────────────────────────────────────────

const SALONS = [
  { floor: skin("#B99B77", "plank", { gloss: 0.35, size: 0.16 }), wall: "#EEEAE3", accent: "#D9CBB7", frame: "#C9A67C", chair: "#22211F", cape: "#1F2226", tone: "#B58E63", roof: "#F1EFEA", warm: 0.6 },
  { floor: skin("#8D8A85", "stone", { gloss: 0.3 }), wall: "#D8D4CC", accent: "#3A3938", frame: "#1F1E1D", chair: "#6E4630", cape: "#26303C", tone: "#C39A5B", roof: "#5A5856", warm: 0.8 },
  { floor: skin("#E6E0D6", "marble", { gloss: 0.6, size: 0.8 }), wall: "#F4EEE8", accent: "#E3C6BD", frame: "#CDAA6D", chair: "#CDB6A4", cape: "#8C6F6A", tone: "#C98E86", roof: "#F6F2EE", warm: 0.65 },
  { floor: skin("#CFCBC3", "tile", { gloss: 0.45, size: 0.6 }), wall: "#E9ECEA", accent: "#5F7768", frame: "#F2F0EA", chair: "#2B2A28", cape: "#2B2A2A", tone: "#8FA593", roof: "#F1F1EE", warm: 0.45 },
];
const SHAMPOO = ["#E9E4DA", "#C9A98A", "#2D2B2A", "#A9C2B4", "#D98C8C", "#F2EFE8", "#7C8FA8"];

function salonChair(n, hex) { // 등이 -y, 앞이 +y. 앉는 면은 0.52m
  const c = skin(hex, "plain", { gloss: 0.45 });
  n.lathe(0, 0, [[0.29, 0], [0.29, 0.02], [0.06, 0.05], [0.045, 0.08]], chrome, { n: 16 }); n.rod([0, 0, 0.08], [0, 0, 0.42], 0.034, chrome, { n: 8 });
  n.soft(-0.25, -0.24, 0.41, 0.25, 0.25, 0.52, 0.045, c, { under: true }); n.soft(-0.23, -0.31, 0.52, 0.23, -0.23, 0.96, 0.035, c, { under: true });
  for (const s of [-1, 1]) { n.box(s * 0.28 - 0.025, -0.22, 0.69, s * 0.28 + 0.025, 0.16, 0.72, c); n.rod([s * 0.28, 0.1, 0.45], [s * 0.28, 0.1, 0.69], 0.011, chrome, { n: 5 }); n.rod([s * 0.28, -0.18, 0.45], [s * 0.28, -0.18, 0.69], 0.011, chrome, { n: 5 }); }
  n.rod([0, 0.2, 0.38], [0, 0.44, 0.2], 0.016, chrome, { n: 5 }); n.box(-0.17, 0.4, 0.17, 0.17, 0.5, 0.195, chrome, { faces: "NSEWT" });
  n.hide(-0.25, -0.3, 0.41, 0.25, 0.25, 0.52);
}
function cape(n, hex) { // 앉은 손님이 두른 가운. 어깨에서 무릎까지 덮는다
  const c = skin(hex, "cloth"), line = [[0.32, 0.5], [0.315, 0.72], [0.3, 0.9], [0.268, 1.02], [0.19, 1.105], [0.092, 1.15], [0.07, 1.185]];
  n.put(0, -0.07, 0, 0, () => n.lathe(0, 0, line, c, { n: 18, squash: 0.66 }));
  n.soft(-0.25, -0.06, 0.44, 0.25, 0.47, 0.71, 0.09, c, { n: 3 }); n.box(-0.235, 0.36, 0.3, 0.235, 0.475, 0.6, c, { faces: "NEW" });
}
function station(n, k, luck, busy, cart = true) { // 거울과 화장대, 의자. 벽이 y=0
  const f = plain(k.frame, 0.4), w = 0.4;
  n.box(-w - 0.03, 0, 0.8, w + 0.03, 0.03, 2.02, f, { faces: "NEWTB" });
  n.sheet([w, 0.032, 0.83], [-w, 0.032, 0.83], [-w, 0.032, 1.99], [w, 0.032, 1.99], skin("#C9D2D3", "mirror", { gloss: 1 }));
  for (const s of [-1, 1]) n.box(s * (w + 0.05) - 0.012, 0.005, 0.85, s * (w + 0.05) + 0.012, 0.028, 1.97, glow("#FFF3DF"), { faces: "NEW" });
  n.lamp(0, 0.1, 1.9, { wide: 0.7, deep: 0.1, power: 0.25, warm: 0.4, show: false });
  n.box(-0.5, 0, 0.72, 0.5, 0.3, 0.755, wood(tint(k.frame, -0.05)), { faces: "NEWTB" }); n.box(-0.46, 0.01, 0.4, -0.08, 0.27, 0.72, plain(tint(k.wall, -0.04)), { faces: "NEWB" }); n.box(-0.3, 0.27, 0.55, -0.24, 0.285, 0.565, dark);
  bottles(n, -0.48, -0.12, 0.1, 0.755, luck, SHAMPOO, { r: 0.024 });
  n.lathe(0.12, 0.12, [[0.035, 0.755], [0.035, 0.87]], plain("#9CC3CE", 0.8), { n: 8 }); for (let i = 0; i < 4; i++) n.box(0.1 + i * 0.012, 0.11, 0.84, 0.107 + i * 0.012, 0.125, 0.96 - i * 0.012, plain(["#1F1E1D", "#C9A24A", "#1F1E1D", "#B8433A"][i]));
  n.box(0.24, 0.05, 0.755, 0.42, 0.17, 0.83, plain("#F4F1EA")); // 휴지
  n.put(0.47, 0.32, 0.62, 0, () => { n.rod([0, -0.09, 0.03], [0, 0.08, 0.03], 0.036, plain("#1E1E20", 0.6), { n: 8 }); n.rod([0, -0.03, 0.02], [0, -0.02, -0.14], 0.016, plain("#1E1E20", 0.6), { n: 6 }); }); // 드라이기
  n.put(0, 1.02, 0, 180, () => {
    salonChair(n, k.chair);
    if (!busy) return;
    cape(n, k.cape); who(n, "trim", 0, -0.02, [0, 1], { seat: 0.52 });
  });
  if (busy) who(n, "stylist", luck() < 0.5 ? 0.29 : -0.29, 1.43, [0, 1.04], { focus: [0, 1.04, 1.27] });
  // 바퀴 달린 수레: 서랍과 롤, 염색약
  if (cart) n.put(busy ? 0.72 : 0.6, 1.5, 0, 20, () => { for (const [x, y] of [[-0.15, -0.12], [0.15, -0.12], [-0.15, 0.12], [0.15, 0.12]]) n.rod([x, y, 0.03], [x, y, 0.82], 0.01, dark, { n: 5 }); for (const h of [0.14, 0.34, 0.54, 0.76]) n.box(-0.17, -0.14, h, 0.17, 0.14, h + 0.05, plain(h > 0.7 ? "#2A2A2B" : "#3A3A3C", 0.4)); for (let i = 0; i < 6; i++) n.rod([-0.12 + (i % 3) * 0.1, -0.08 + Math.floor(i / 3) * 0.11, 0.83], [-0.05 + (i % 3) * 0.1, -0.08 + Math.floor(i / 3) * 0.11, 0.83], 0.021, plain(["#D86A86", "#7FB4C9", "#E2B24A"][i % 3], 0.3), { n: 7 }); });
  n.stop(box4(-0.5, 0, 0.5, 0.32), 0.76); n.stop(box4(-0.3, 0.7, 0.3, 1.35), 0.9);
}
function shampoo(n, k) { // 샴푸대: 벽 쪽에 물받이, 앞으로 눕는 의자
  n.box(-0.32, 0, 0, 0.32, 0.5, 0.8, plain("#2C2B2A", 0.4), { faces: "NEW" }); n.soft(-0.31, 0.02, 0.78, 0.31, 0.56, 0.98, 0.07, ceramic); n.lathe(0, 0.3, [[0.0, 0.93], [0.17, 0.985]], plain("#D9DDDE", 0.7), { n: 14, squash: 0.8 });
  n.rod([0.14, 0.1, 0.98], [0.14, 0.1, 1.12], 0.013, chrome, { n: 6 }); n.rod([0.14, 0.1, 1.12], [0.05, 0.26, 1.1], 0.012, chrome, { n: 6 });
  const c = skin(k.chair, "plain", { gloss: 0.45 });
  n.box(-0.24, 0.62, 0, 0.24, 1.35, 0.3, plain("#2C2B2A", 0.4), { faces: "NSEW" }); n.soft(-0.28, 0.86, 0.3, 0.28, 1.52, 0.47, 0.06, c); n.put(0, 0.95, 0.42, 0, () => { for (let i = 0; i < 3; i++) n.soft(-0.27, -0.42 + i * 0.13, 0.36 - i * 0.12, 0.27, -0.2 + i * 0.13, 0.52 - i * 0.12, 0.06, c, { under: true }); });
  n.hide(-0.32, 0, 0, 0.32, 0.55, 0.95); n.stop(box4(-0.32, 0, 0.32, 1.5), 0.9);
}
function curler(n) { // 머리에 열을 주는 기계: 다리와 기둥, 고리처럼 두른 등
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; n.rod([0, 0, 0.09], [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.04], 0.018, plain("#E8E6E1", 0.4), { n: 5 }); }
  n.rod([0, 0, 0.09], [0, 0, 1.52], 0.024, plain("#E8E6E1", 0.4), { n: 7 }); n.soft(-0.13, -0.08, 1.42, 0.13, 0.1, 1.74, 0.05, plain("#F1EFEA", 0.45), { under: true }); n.box(-0.07, -0.082, 1.52, 0.07, -0.08, 1.62, skin("#274156", "screen", { emit: 0.5, gloss: 0.6 }), { faces: "S" });
  for (const [a, b] of [[-1.3, -0.5], [-0.4, 0.4], [0.5, 1.3]]) { let last = null; for (let i = 0; i <= 5; i++) { const t = a + ((b - a) * i) / 5, p = [Math.sin(t) * 0.3, 0.1 + Math.cos(t) * 0.3 + 0.05, 1.52 + 0.02 * Math.sin(i)]; if (last) n.rod(last, p, 0.05, plain("#D9D5CD", 0.5), { n: 6, cap: false }); last = p; } }
}
function salon(n, room) {
  const { W, D: deep, C, luck, door, far, near } = room, k = SALONS[Math.floor(luck() * SALONS.length)], wall = skin(k.wall, "paper"), accent = skin(k.accent, luck() < 0.4 ? "brick" : "paper", { size: 0.2 });
  shell(n, room, { floor: k.floor, wall, back: accent, roof: k.roof, skirt: tint(k.wall, -0.2) });
  const turnFar = far ? 90 : -90, turnNear = -turnFar, X = (s) => (s ? W + 0.1 : -0.1), wide = W > 4.6;
  const spots = [1.35, 2.75], back = deep - 1.7;
  spots.forEach((y, i) => n.put(X(far), y, 0, turnFar, () => station(n, k, luck, i === 0 || (wide && luck() < 0.6), W > 2.9)));
  if (wide) n.put(X(near), 3.1, 0, turnNear, () => station(n, k, luck, luck() < 0.35));
  // 안쪽: 샴푸대와 불 켜진 선반, 낮은 칸막이
  const many = W > 3.4 ? 2 : 1, mid = far ? W * 0.68 : W * 0.32;
  for (let i = 0; i < many; i++) n.put(mid + (i - (many - 1) / 2) * 0.85, deep, 0, 180, () => shampoo(n, k));
  n.put(W / 2, deep, 0, 180, () => {
    for (const h of [1.42, 1.8]) { n.box(-W * 0.36, 0, h, W * 0.36, 0.2, h + 0.025, wood(tint(k.frame, -0.05)), { faces: "NEWTB" }); n.box(-W * 0.36, 0.17, h - 0.012, W * 0.36, 0.185, h, glow("#FFE9C6", 0.9), { faces: "NB" }); if (h < 1.7) bottles(n, -W * 0.35, W * 0.35, 0.09, h + 0.025, luck, SHAMPOO); else for (let x = -W * 0.33; x < W * 0.3; x += 0.36) if (luck() < 0.6) for (let j = 0; j < 3; j++) n.rod([x + j * 0.085, 0.03, h + 0.065], [x + j * 0.085, 0.19, h + 0.065], 0.04, skin(["#F2EEE6", k.tone, "#F2EEE6"][j], "cloth"), { n: 8 }); else trailing(n, x + 0.08, 0.1, h + 0.025, luck()); }
    n.lamp(0, 0.35, 1.75, { wide: W * 0.6, deep: 0.1, power: 0.5, warm: k.warm, show: false });
  });
  n.box(far ? W * 0.42 : -0.1, back - 0.02, 0, far ? W + 0.1 : W * 0.58, back + 0.04, 1.05, skin(tint(k.frame, -0.1), "ribs", { gloss: 0.2 }), { faces: "NSEWT", hide: true });
  // 문 옆: 계산대, 차림표, 기다리는 소파
  if (W > 3) {
    n.put(X(near), Math.max(1.25, door[1] > W * 0.35 && door[0] < W * 0.65 ? 1.6 : 1.9), 0, turnNear, () => {
      n.put(0, 0.42, 0, 0, () => { D.reception(n, { wide: 1.15, deep: 0.42, hex: tint(k.frame, -0.12), top: "#E9E4DA" }); n.box(-0.2, 0.1, 1.08, 0.12, 0.12, 1.3, black); trailing(n, 0.42, 0.2, 1.07, luck()); n.box(-0.46, 0.14, 1.06, -0.3, 0.26, 1.13, plain("#2A2C2E", 0.5)); });
      print(n, "menu", 0.02, 0.012, 1.35, 0.62, { frame: k.frame }); n.lamp(0, 0.7, C - 0.3, { power: 0.3, warm: k.warm, show: false });
      if (wide && luck() < 0.6) who(n, "clerk", 0, 0.18, [0, 1], { focus: [0, 0.6, 1.1] });
    });
    if (deep - 1.7 > 3.2 && !wide) n.put(X(near), 3.05, 0, turnNear, () => { D.sofa(n, { wide: 1.35, deep: 0.78, seats: 2, hex: tint(k.tone, 0.35), throwHex: k.accent }); print(n, "pose1", -0.3, 0.012, 1.3, 0.42, { frame: k.frame }); print(n, "pose2", 0.3, 0.012, 1.3, 0.42, { frame: k.frame }); if (luck() < 0.75) who(n, "wait", 0.2, 0.42, [0.2, 2], { seat: 0.45 }); });
  }
  n.put(far ? 0.35 : W - 0.35, 0.5, 0, 0, () => { const pot = luck(); if (far ? door[0] > 0.9 : door[1] < W - 0.9) D.plant(n, 1.35, pot); }); // 문짝이 도는 자리는 비운다
  n.put(far ? W - 1.75 : 1.75, back - 0.42, 0, far ? 60 : -60, () => curler(n));
  if (k.roof === "#5A5856") { for (const y of [1.3, 2.7]) spotRail(n, 0.3, W - 0.3, y, C, Math.max(2, Math.round(W / 1.2)), { power: 0.62, warm: k.warm }); } else for (const y of [1.2, 2.5, 3.8]) for (let i = 0, m = Math.max(2, Math.round(W / 1.5)); i < m; i++) n.lamp((W * (i + 0.5)) / m, y, C - 0.01, { wide: 0.16, deep: 0.16, power: 0.52, warm: k.warm });
  for (const x of [0.3, 0.5, 0.7]) globe(n, W * x, 0.75, C - 0.72 - (x === 0.5 ? 0.14 : 0), C, 0.1, k.warm, 0.22);
}

// ── 편의점 ──────────────────────────────────────────────────

function chiller(n, wide, luck, hue) { // 앞이 트인 냉장 진열대: 도시락, 삼각김밥, 우유
  const deep = 0.78, white_ = plain("#EDEFEF", 0.35);
  n.sheet([wide / 2, 0.06, 0.3], [-wide / 2, 0.06, 0.3], [-wide / 2, 0.06, 1.95], [wide / 2, 0.06, 1.95], skin("#E7ECEE", "plain", { emit: 0.25 }), { step: 0.7 });
  n.box(-wide / 2, 0, 0, wide / 2, deep, 0.42, plain("#3A3D40", 0.4), { faces: "NEWT" }); n.box(-wide / 2, 0, 1.92, wide / 2, deep * 0.72, 2.24, plain(hue, 0.35), { faces: "NEWTB" }); print(n, "lunch", 0, deep * 0.72 + 0.002, 1.96, Math.min(1.6, wide * 0.62), { emit: 0.55 });
  n.box(-wide / 2 + 0.03, deep * 0.62, 1.9, wide / 2 - 0.03, deep * 0.68, 1.92, glow("#F6FBFF"), { faces: "NB" });
  for (const s of [-1, 1]) n.sheet(...(s > 0 ? [[wide / 2, 0, 0.42], [wide / 2, deep * 0.72, 0.42], [wide / 2, deep * 0.72, 1.92], [wide / 2, 0, 1.92]] : [[-wide / 2, deep * 0.72, 0.42], [-wide / 2, 0, 0.42], [-wide / 2, 0, 1.92], [-wide / 2, deep * 0.72, 1.92]]), white_);
  for (const s of [-1, 1]) n.put((s * wide) / 2, deep * 0.36, 0, -90 * s, () => print(n, s > 0 ? "coffee" : "bento", 0, 0.004, 0.98, 0.44, { emit: 0.1 }));
  for (let i = 0; i < 4; i++) { const h = 0.44 + i * 0.37, y = deep - 0.04 - i * 0.07; if (i) n.box(-wide / 2, 0.06, h - 0.02, wide / 2, y, h, white_, { faces: "TNB" }); n.box(-wide / 2, y, h - 0.03, wide / 2, y + 0.006, h + 0.012, glow("#FBF6E4", 0.35), { faces: "N" }); row(n, -wide / 2 + 0.03, wide / 2 - 0.03, y - 0.03, h, luck, { tall: i < 1 ? [0.18, 0.24] : [0.07, 0.13], wide: i < 1 ? [0.07, 0.09] : [0.11, 0.2], deep: 0.2, hues: i < 1 ? ["#EDEAE2", "#CFE0EE", "#F0D9A8", "#D9A0A8"] : ["#26231F", "#E7DFCB", "#C8432F", "#2E5D3A", "#E3A72B"] }); }
  n.lamp(0, deep * 0.6, 1.88, { wide: wide * 0.9, deep: 0.1, power: 0.55, warm: 0.05, show: false }); n.hide(-wide / 2, 0, 0, wide / 2, deep * 0.6, 0.42); n.hide(-wide / 2, 0, 1.92, wide / 2, deep * 0.7, 2.24); n.stop(box4(-wide / 2, 0, wide / 2, deep), 2);
}
function tillCounter(n, long, luck, hue) { // 계산대. 손님 쪽이 +y, 점원은 y<0에 선다
  const top = plain("#F1F0EC", 0.5);
  n.box(-long / 2, 0, 0, long / 2, 0.58, 0.9, plain("#E9E8E4", 0.3), { faces: "NSEW", step: 0.7 }); n.box(-long / 2 - 0.02, -0.02, 0.9, long / 2 + 0.02, 0.6, 0.94, top, { faces: "NSEWTB" }); n.box(-long / 2 - 0.006, 0, 0.62, long / 2 + 0.006, 0.586, 0.8, plain(hue, 0.4), { faces: "NEW" });
  n.put(-long / 2 + 0.55, 0.58, 0, 0, () => rack(n, 0.9, 0.6, luck, { deep: 0.16, rows: 3, low: 0.06, back: false, tall: [0.06, 0.11], wide: [0.04, 0.08], full: 1 }));
  n.put(long * 0.12, 0.26, 0.94, 0, () => { n.rod([0, 0, 0], [0, 0, 0.16], 0.02, dark, { n: 6 }); n.box(-0.17, -0.02, 0.14, 0.17, 0, 0.38, black); n.put(0, -0.021, 0, 180, () => print(n, "till", 0, 0, 0.15, 0.31, { emit: 0.8 })); n.box(-0.1, 0.0, 0.18, 0.1, 0.012, 0.32, skin("#3C6FA5", "screen", { emit: 0.5 }), { faces: "N" }); n.box(-0.2, -0.24, 0, 0.2, 0.1, 0.09, plain("#2A2C2E", 0.4)); });
  n.box(long * 0.12 + 0.3, 0.32, 0.94, long * 0.12 + 0.39, 0.5, 1.02, plain("#22252A", 0.5)); // 카드 단말기
  n.put(-long / 2 + 0.34, 0.3, 0.94, 0, () => { // 따뜻한 음료와 어묵을 두는 유리장
    n.box(-0.24, -0.2, 0, 0.24, 0.2, 0.06, steel); n.box(-0.24, -0.2, 0.5, 0.24, 0.2, 0.56, plain("#C8432F", 0.4)); for (const [x, y] of [[-0.23, -0.19], [0.23, -0.19], [-0.23, 0.19], [0.23, 0.19]]) n.rod([x, y, 0.06], [x, y, 0.5], 0.008, steel, { n: 4 }); n.box(-0.22, -0.02, 0.27, 0.22, 0.16, 0.28, steel); row(n, -0.21, 0.21, 0.14, 0.06, luck, { tall: [0.12, 0.17], wide: [0.05, 0.07], deep: 0.05, hues: ["#8A5A33", "#E3A72B", "#ECE7DA"] }); row(n, -0.21, 0.21, 0.14, 0.28, luck, { tall: [0.12, 0.17], wide: [0.05, 0.07], deep: 0.05, hues: ["#C8432F", "#8A5A33", "#5B3A22"] }); n.lamp(0, 0, 0.49, { wide: 0.3, deep: 0.1, power: 0.12, warm: 1 });
  });
  n.box(long / 2 - 0.34, 0.12, 0.94, long / 2 - 0.08, 0.46, 1.36, plain("#2E3032", 0.5)); n.box(long / 2 - 0.3, 0.46, 1.02, long / 2 - 0.12, 0.465, 1.16, plain("#101112", 0.8), { faces: "N" }); n.box(long / 2 - 0.29, 0.461, 1.22, long / 2 - 0.13, 0.466, 1.31, skin("#274B66", "screen", { emit: 0.7 }), { faces: "N" }); // 커피 기계
  n.hide(-long / 2, 0, 0, long / 2, 0.58, 0.92); n.stop(box4(-long / 2, 0, long / 2, 0.6), 0.95);
}
function tobacco(n, wide, hue) { // 점원 뒤 담배 진열장. 벽이 y=0
  n.box(-wide / 2, 0, 0, wide / 2, 0.32, 0.92, plain("#DAD9D4", 0.3), { faces: "NEWT", step: 0.7 }); n.box(-wide / 2, 0, 1.12, wide / 2, 0.2, 2.2, plain("#1E1F21", 0.4), { faces: "NEWTB" });
  for (let j = 0; j < 5; j++) n.sheet([wide / 2 - 0.03, 0.203, 1.15 + j * 0.17], [-wide / 2 + 0.03, 0.203, 1.15 + j * 0.17], [-wide / 2 + 0.03, 0.203, 1.3 + j * 0.17], [wide / 2 - 0.03, 0.203, 1.3 + j * 0.17], skin("#FFFFFF", "packs", { emit: 0.4, gloss: 0.3, size: 0.1, seed: j / 7 }), { u: j * 2.3 });
  n.box(-wide / 2, 0.2, 2.02, wide / 2, 0.21, 2.18, glow(tint(hue, 0.1), 0.7), { faces: "N" }); print(n, "adult", 0, 0.213, 2.03, 0.62, { emit: 0.4 });
  n.lamp(0, 0.3, 2.0, { wide: wide * 0.8, deep: 0.1, power: 0.3, warm: 0.1, show: false }); n.hide(-wide / 2, 0, 1.12, wide / 2, 0.2, 2.2);
}
function cupNoodle(n, x, y, h) { n.lathe(x, y, [[0.036, h], [0.05, h + 0.09], [0.046, h + 0.09], [0, h + 0.075]], plain("#C8432F", 0.3), { n: 10 }); n.box(x + 0.09, y - 0.09, h, x + 0.1, y + 0.1, h + 0.006, wood("#C9A67C")); }

function mart(n, room) {
  const { W, D: deep, C, luck, door, far, near, hue } = room, back = deep, floor = skin("#D3D2CD", "tile", { gloss: 0.62, size: 0.6 }), wall = plain("#ECEDEB", 0.15);
  shell(n, room, { floor, wall, roof: "#F3F3F1" });
  const X = (s) => (s ? W + 0.1 : -0.1), turnFar = far ? 90 : -90, turnNear = -turnFar, inward = (s, v) => (s ? W + 0.1 - v : v - 0.1), wide = W > 3.9;
  panelLights(n, W, 0.5, deep - 0.5, C, { cols: W > 4.4 ? 3 : 2, rows: 5, wide: 1.0, deep: 0.13, power: 0.62, warm: 0.12 });
  // 벽을 두른 띠
  for (const s of [false, true]) n.put(X(s), deep / 2, 0, s ? 90 : -90, () => n.box(-deep / 2, 0, C - 0.42, deep / 2, 0.03, C - 0.12, plain(hue, 0.3), { faces: "NTB" }));
  n.put(W / 2, back, 0, 180, () => cooler(n, W + 0.16, luck, hue));
  // 계산대: 문 쪽 벽을 등지고 선다
  const tall = wide ? 2.2 : 1.75, y0 = door[0] < 1.9 !== near || !wide ? 1.35 : 2.15, mid = y0 + tall / 2;
  n.put(X(near), mid, 0, turnNear, () => { tobacco(n, tall, hue); n.put(0, 1.02, 0, 0, () => { tillCounter(n, tall, luck, hue); who(n, "till", tall * 0.12, -0.3, [tall * 0.12, 2], { focus: [tall * 0.12, 0.22, 1.02] }); if (wide && luck() < 0.7) who(n, "pay", tall * 0.18, 1.02, [tall * 0.14, 0], { focus: [tall * 0.2, 0.42, 1.0] }); }); });
  // 맞은편 벽: 도시락 냉장대
  const cold = Math.min(3.4, deep - 2.9);
  n.put(X(far), deep - 1.35 - cold / 2, 0, turnFar, () => chiller(n, cold, luck, hue));
  // 가운데 진열대: 안쪽으로 길게 놓인 것이 통로를 만든다
  const free = [near ? 0.75 : 1.68, near ? W - 1.68 : W - 0.75], from = 2.3, to = deep - 1.75, room_ = free[1] - free[0], lines = room_ > 3.3 ? 2 : room_ > 1.1 ? 1 : 0, aisles = [];
  for (let i = 0; i < lines; i++) {
    const x = free[0] + (room_ * (i + 0.5)) / lines, long = to - from;
    for (const s of [-90, 90]) n.put(x, (from + to) / 2, 0, s, () => rack(n, long, 1.36, luck, { deep: 0.36, rows: 4, strip: "#FFF6DA", emit: 0.12, sides: false }));
    n.box(x - 0.37, from - 0.015, 0, x + 0.37, from, 1.4, plain("#E4E3DE", 0.3), { faces: "S" }); n.box(x - 0.37, to, 0, x + 0.37, to + 0.015, 1.4, plain("#E4E3DE", 0.3), { faces: "N" }); n.box(x - 0.37, from - 0.015, 1.36, x + 0.37, to + 0.015, 1.4, plain("#E4E3DE", 0.3), { faces: "NSEWT" });
    n.put(x, from - 0.02, 0, 180, () => { rack(n, 0.72, 1.2, luck, { deep: 0.3, rows: 3, tall: [0.16, 0.3], wide: [0.14, 0.22], strip: hue }); print(n, luck() < 0.5 ? "one" : "two", 0, 0.05, 1.24, 0.42, { emit: 0.35 }); });
    aisles.push([x - 0.85, x], [x + 0.85, x]);
  }
  const roam = aisles.filter(([x]) => x > (near ? 0.55 : 1.9) && x < (near ? W - 1.9 : W - 0.55)), walk = roam.length ? roam[Math.floor(luck() * roam.length)] : [free[0] + room_ / 2, free[0] + room_ / 2 + 1], [ax, shelf] = walk;
  who(n, "browse", ax, from + 0.7, [shelf, from + 0.7], { path: [[ax, from + 0.7, shelf, from + 0.7], [ax, to - 0.5, shelf, to - 0.5], [ax, deep - 1.25, ax, deep]] });
  if (roam.length > 2) { const [bx, by] = roam.find((r) => r !== walk); who(n, "browse", bx, to - 0.6, [by, to - 0.6], { path: [[bx, to - 0.6, by, to - 0.6], [bx, from + 0.4, by, from + 0.4]] }); }
  // 창가: 먹고 가는 자리
  const [a, b] = door[0] < W * 0.3 ? [door[1] + 0.25, W - 0.05] : door[1] > W * 0.7 ? [0.05, door[0] - 0.25] : [near ? 0.05 : door[1] + 0.25, near ? door[0] - 0.25 : W - 0.05], bar = b - a;
  if (bar > 1.1) {
    n.box(a, 0.2, 0.98, b, 0.58, 1.02, wood("#C6A57C", 0.4), { faces: "NSEWTB" }); for (const x of [a + 0.08, b - 0.08]) n.box(x - 0.02, 0.24, 0, x + 0.02, 0.54, 0.98, dark, { faces: "NSEW" });
    const many = Math.max(1, Math.floor(bar / 0.62)); let sat = 0;
    for (let i = 0; i < many; i++) { const x = a + (bar * (i + 0.5)) / many; n.put(x, 0.88, 0, 0, () => stool(n, i % 2 ? "#2B2D30" : hue)); if (luck() < 0.5 && sat < 2) { sat++; cupNoodle(n, x + 0.05, 0.36, 1.02); who(n, "eat", x, 0.9, [x, 0], { seat: 0.67, focus: [x + 0.05, 0.36, 1.14] }); } }
    n.hide(a, 0.2, 0.98, b, 0.58, 1.02);
  } else n.put(near ? 0.4 : W - 0.4, 1.0, 0, near ? -90 : 90, () => { // 현금 인출기
    n.box(-0.28, 0, 0, 0.28, 0.55, 1.45, plain("#D7DADB", 0.45), { faces: "NEWT" }); n.box(-0.2, 0.55, 0.98, 0.2, 0.555, 1.28, skin("#2C5C8C", "screen", { emit: 0.8 }), { faces: "N" }); n.box(-0.22, 0.55, 0.78, 0.22, 0.7, 0.82, dark);
  });
  // 유리 가까이의 빈 벽: 행사 그림과 물건 상자
  if (y0 > 1.3) n.put(X(near), 0.72, 0, turnNear, () => { print(n, "coffee", 0, 0.012, 1.18, 0.56, { frame: "#C9CDD0" }); for (let i = 0; i < 3; i++) n.box(-0.26 + 0.03 * i, 0.03, i * 0.21, 0.26 - 0.05 * i, 0.33, i * 0.21 + 0.2, skin(["#B98E5E", "#C39A6A", "#AD8252"][i], "grain")); });
  n.put(X(far), 0.95, 0, turnFar, () => print(n, "bento", 0, 0.012, 1.2, 0.56, { frame: "#C9CDD0" }));
  // 문 옆 장바구니
  n.put(Math.min(W - 0.35, Math.max(0.35, near ? door[0] - 0.3 : door[1] + 0.3)), 1.15, 0, 0, () => { for (let i = 0; i < 5; i++) n.box(-0.2, -0.14, 0.03 + i * 0.05, 0.2, 0.14, 0.2 + i * 0.05, plain(hue, 0.3), { faces: "NSEW" }); });
}

// ── 부동산 ──────────────────────────────────────────────────

const AGENCIES = [
  { floor: skin("#C2A683", "plank", { gloss: 0.35, size: 0.18 }), wall: "#F0EEE8", accent: "#DDD5C6", desk: "#C9AE88", chair: "#3E464C", trim: "#8C6F50" },
  { floor: skin("#D6D2C9", "tile", { gloss: 0.5, size: 0.6 }), wall: "#EEF0F0", accent: "#CBD6DE", desk: "#E5DFD3", chair: "#2F4663", trim: "#56616B" },
  { floor: skin("#A98C6C", "plank", { gloss: 0.4, size: 0.15 }), wall: "#EFE9DE", accent: "#B79A74", desk: "#8E6E4E", chair: "#5A3D2B", trim: "#5F4630" },
];
function binders(n, wide, tall, luck, hex) { // 서류철이 꽂힌 책장
  const s = wood(hex), rows = 5, step = (tall - 0.06) / rows;
  for (const x of [-wide / 2, wide / 2 - 0.025]) n.box(x, 0, 0, x + 0.025, 0.34, tall, s, { faces: "NEW" });
  n.sheet([wide / 2, 0.01, 0], [-wide / 2, 0.01, 0], [-wide / 2, 0.01, tall], [wide / 2, 0.01, tall], wood(tint(hex, -0.2)));
  for (let i = 0; i <= rows; i++) { const h = 0.04 + step * i; n.box(-wide / 2, 0, h - 0.025, wide / 2, 0.34, h, s, { faces: "NTB" }); if (i === rows) break; let x = -wide / 2 + 0.04; while (x < wide / 2 - 0.1) { const w = 0.055 + luck() * 0.02, t = step * (0.72 + luck() * 0.1), hue = ["#2F5C8C", "#2F5C8C", "#20262C", "#8C2F2A", "#3F6B4F", "#D8D3C6"][Math.floor(luck() * 6)]; if (luck() < 0.86) { n.box(x, 0.05, h, x + w, 0.3, h + t, plain(hue, 0.35), { faces: "NT" }); n.box(x + 0.012, 0.3, h + t * 0.5, x + w - 0.012, 0.302, h + t * 0.85, plain("#F2EFE6"), { faces: "N" }); } x += w + 0.004; } }
  n.hide(-wide / 2, 0, 0, wide / 2, 0.34, tall); n.stop(box4(-wide / 2, 0, wide / 2, 0.34), tall);
}
function standAir(n) { n.soft(-0.25, 0, 0, 0.25, 0.33, 1.85, 0.05, plain("#EFEFEC", 0.45)); n.box(-0.2, 0.33, 1.3, 0.2, 0.336, 1.72, skin("#C9CCCB", "ribs"), { faces: "N" }); n.box(-0.05, 0.332, 1.14, 0.05, 0.337, 1.2, skin("#4FA3C7", "screen", { emit: 0.8 }), { faces: "N" }); n.hide(-0.25, 0, 0, 0.25, 0.33, 1.85); n.stop(box4(-0.25, 0, 0.25, 0.33), 1.8); }
function waterStand(n) { n.box(-0.16, 0, 0, 0.16, 0.34, 1.1, plain("#F0F1F1", 0.5)); n.box(-0.12, 0.34, 0.72, 0.12, 0.345, 0.98, plain("#2A2D30", 0.6), { faces: "N" }); for (const [x, c] of [[-0.05, "#C8432F"], [0.05, "#2A62B0"]]) n.box(x - 0.012, 0.345, 0.88, x + 0.012, 0.38, 0.905, plain(c, 0.5)); n.box(-0.12, 0.34, 0.68, 0.12, 0.46, 0.7, steel); n.lathe(0.09, 0.12, [[0.034, 1.1], [0.034, 1.36]], plain("#F6F4EE"), { n: 8 }); n.hide(-0.16, 0, 0, 0.16, 0.34, 1.1); }
function gift(n, tall, seed, luck) { // 리본을 단 개업 화분
  D.plant(n, tall, seed); n.box(-0.05, 0.392, 0.05, 0.05, 0.396, 0.33, plain("#F4F1EA")); n.box(-0.045, 0.397, 0.24, 0.045, 0.4, 0.3, plain(luck() < 0.5 ? "#C8432F" : "#D77A93"));
}
function agency(n, room) {
  const { W, D: deep, C, luck, door, far, near } = room, k = AGENCIES[Math.floor(luck() * AGENCIES.length)], wide = W > 3.6;
  shell(n, room, { floor: k.floor, wall: skin(k.wall, "paper"), back: skin(k.accent, "paper"), roof: "#F4F3EF", skirt: k.trim });
  panelLights(n, W, 0.4, deep - 0.4, C, { cols: wide ? 2 : 1, rows: 3, wide: 1.15, deep: 0.28, power: 1.0, warm: 0.25 });
  const X = (s) => (s ? W + 0.1 : -0.1), turnFar = far ? 90 : -90, turnNear = -turnFar, at = (v) => (far ? W - v : v); // at(v): 문에서 먼 벽에서 v만큼
  // 뒷벽: 큰 지도와 등록증, 시계
  n.put(W / 2, deep, 0, 180, () => {
    const m = Math.min(W * 0.56, 2.1); print(n, "map", 0, 0.03, 1.15, m, { frame: "#8C8F90", gloss: 0.2 }); const e = m / 2 + 0.32;
    if (W / 2 - m / 2 > 0.45) { print(n, "cert", -e, 0.02, 1.62, 0.36, { frame: "#A9824C" }); print(n, "cert", -e, 0.02, 1.27, 0.36, { frame: "#A9824C" }); n.put(e, 0, 0, 0, () => wallClock(n, 1.95)); print(n, "calendar", e, 0.02, 1.2, 0.36); }
    n.lamp(0, 0.5, 2.35, { wide: m, deep: 0.1, power: 0.3, warm: 0.3, show: false });
  });
  // 책상: 길 쪽을 보고 앉는다
  const seats = W > 4.6 ? [at(1.05), at(W - 1.25)] : [at(Math.min(1.0, W / 2))];
  seats.forEach((x, i) => n.put(x, deep - 2.1, 0, 0, () => {
    pcDesk(n, { wide: i ? 1.25 : 1.4, hex: k.desk, front: tint(k.wall, -0.05) }); n.put(0, 1.18, 0, 180, () => { officeChair(n, k.chair); if (!i || luck() < 0.55) who(n, luck() < 0.4 ? "call" : "type", 0, 0.24, [0, 2], { seat: 0.48, boss: !i }); });
  }));
  // 상담 자리: 유리 가까이, 문에서 먼 쪽
  const cx = at(Math.min(1.15, W / 2)), cy = 1.28;
  if (W > 2.7) n.put(cx, cy, 0, 90, () => { // 마주 앉은 두 줄이 길에서 옆모습으로 보인다
    const t = wood(k.desk, 0.4); n.box(-0.42, -0.32, 0.69, 0.42, 0.32, 0.725, t, { faces: "NSEWTB" }); n.box(-0.36, -0.03, 0, 0.36, 0.03, 0.69, plain("#3C3E40", 0.4), { faces: "NSEW" }); n.box(-0.34, -0.24, 0, 0.34, 0.24, 0.025, plain("#3C3E40", 0.4), { faces: "NSEWT" });
    n.box(-0.12, -0.1, 0.725, 0.18, 0.12, 0.732, plain("#F4F1E8")); n.box(-0.3, 0.0, 0.725, -0.1, 0.2, 0.735, plain("#E8E3D2")); for (const [x, y] of [[0.28, -0.18], [-0.24, -0.16]]) n.lathe(x, y, [[0.028, 0.725], [0.034, 0.8], [0.03, 0.8], [0, 0.78]], plain("#F2EADB", 0.4), { n: 9 });
    n.hide(-0.42, -0.32, 0.69, 0.42, 0.32, 0.725);
    const talk = luck() < 0.85, pair = W > 3.2 && luck() < 0.5;
    n.put(0, -0.72, 0, 0, () => { D.chair(n, { hex: k.chair, leg: k.trim }); if (talk) who(n, "explain", 0, 0.24, [0, 1], { seat: 0.48, focus: [0.05, 0.62, 0.78] }); });
    n.put(0, 0.72, 0, 180, () => { D.chair(n, { hex: k.chair, leg: k.trim }); if (talk) who(n, "listen", 0, 0.24, [0, 1], { seat: 0.48 }); });
    if (pair) n.put(0.5, 0.74, 0, 160, () => { D.chair(n, { hex: k.chair, leg: k.trim }); if (talk) who(n, "listen", 0, 0.24, [0, 1], { seat: 0.48 }); });
  });
  // 벽: 책장, 매물판, 에어컨, 정수기, 화분
  n.put(X(far), deep - 2.6, 0, turnFar, () => { print(n, "board", 0, 0.03, 1.12, 1.15, { frame: "#B9BDBF" }); });
  n.put(X(near), deep - 1.05, 0, turnNear, () => binders(n, 1.1, 1.95, luck, tint(k.desk, -0.05)));
  n.put(X(near), deep - 2.15, 0, turnNear, () => waterStand(n));
  if (wide) n.put(X(far), 2.35, 0, turnFar, () => {});
  n.put(at(0.32), deep, 0, 180, () => standAir(n));
  n.put(at(0.3), 0.28, 0, 0, () => gift(n, 1.3, luck(), luck)); if (W > 3.4) n.put(at(W - 0.3), 2.5, 0, turnNear, () => gift(n, 1.55, luck(), luck));
  if (wide && luck() < 0.7) n.put(X(near), 1.75, 0, turnNear, () => { if (Math.abs((near ? W : 0) - (door[0] + door[1]) / 2) > 0.8) return; print(n, "pose3", 0, 0.02, 1.2, 0.6); });
}

// ── 짓기 ────────────────────────────────────────────────────

const PLANS = { salon, mart, agency, cafe, bakery, diner, pharmacy };

// shop: Stores가 적어 둔 앞면 하나 { label, wide, high, seed, hues }
// 안에서 본 앞면: 창틀, 유리 밑의 벽, 유리, 안으로 여닫는 문. 밖에서는 앞면(tour-stores.js)이 그려져 있으므로 안으로 들어설 때만 보인다(tour-shops.js의 uInner)
// 방은 y=.02에서 시작하므로 여기 것은 모두 y<.0195에 둔다
function front(n, { d0, d1, glass, posts, high: H, beam, bar, sill, metal, low }, W, C) {
  const s = skin(metal, "plain", { gloss: 0.45 }), wall = n.wall_, b = plain(low, 0.2), top = H - 0.095, hi = 2.16 - beam, in_ = 0.014;
  n.box(-0.1, -0.06, H - 0.02, W + 0.1, 0.018, C, wall, { faces: "NB", step: 0.6 }); n.box(-0.1, -0.06, 0, 0, 0.018, H, wall, { faces: "NE", step: 0.6 }); n.box(W, -0.06, 0, W + 0.1, 0.018, H, wall, { faces: "NW", step: 0.6 });
  n.box(0, -0.05, top, W, in_, H, s, { faces: "NBS" });
  for (const x of posts) n.box(Math.max(0, x === 0 ? 0 : x - beam), -0.05, 0, Math.min(W, x === 0 ? beam + 0.035 : x === W ? W : x + beam), in_, top, s, { faces: "NEWS" });
  n.box(W - beam - 0.035, -0.05, 0, W, in_, top, s, { faces: "NWS" });
  for (const [a, e] of glass) {
    if (e - a < 0.12) continue;
    n.box(a, -0.06, 0, e, 0.016, sill, b, { faces: "NT" }); if (bar) n.box(a, -0.045, 2.16 - beam, e, in_ - 0.004, 2.16 + beam, s, { faces: "NTBS" });
    n.clear([a, -0.02], [e, -0.02], sill, top);
  }
  n.box(d0, -0.05, hi, d1, in_ - 0.002, 2.16 + beam, s, { faces: "NTBS" }); n.clear([d0, -0.02], [d1, -0.02], 2.16 + beam, top); n.box(d0, -0.08, -0.04, d1, 0.019, 0.004, plain("#8C8E90", 0.5), { faces: "TS" }); // 문지방
  // 문짝. 두 짝이면 가운데에서 갈라지고, 한 짝이면 벽에 가까운 쪽에 경첩이 있다
  const a = d0 + beam, e = d1 - beam, mid = (d0 + d1) / 2, both = d1 - d0 > 1.5, left = mid < W / 2;
  const leaf = (name, x0, x1, hinge) => n.leaf(name, { hinge: [hinge, 0], swing: hinge === x0 ? 84 : -84, stop: [[x0, 0], [x1, 0]], gate: true }, () => {
    const p = x0 - hinge, q = x1 - hinge, y = 0.018, hold = both ? (hinge === x0 ? q - 0.095 : p + 0.095) : hinge === x0 ? q - 0.09 : p + 0.09;
    for (const u of [p, q - 0.03]) n.box(u, -y, 0.012, u + 0.03, y, hi, s, { faces: "NEWS" });
    n.box(p, -y, 0.012, q, y, 0.105, s, { faces: "NSTB" }); n.box(p, -y, hi - 0.045, q, y, hi - 0.004, s, { faces: "NSB" });
    for (const w of [-0.05, 0.05]) { n.rod([hold, w, 0.83], [hold, w, 1.27], 0.014, steel, { n: 7 }); for (const h of [0.87, 1.23]) n.rod([hold, 0, h], [hold, w, h], 0.007, steel, { n: 5 }); }
    n.clear([p, 0], [q, 0], 0.1, hi - 0.04);
    if (hinge === d0 + beam || !both) n.put((p + q) / 2, -0.012, 1.34, 180, () => print(n, "door", 0, 0, 0, 0.3)); // 유리문에 붙인 안내
  });
  if (both) { leaf("gateL", a, mid, a); leaf("gateR", mid, e, e); } else leaf("gateL", a, e, left ? a : e);
  n.spot("gate", mid, 0, 0, { wide: e - a, face: [e - a, hi] });
}

// 걸어 들어갔을 때 몸을 막을 것: 지어 놓은 가구를 바둑판에 눌러 찍어, 무릎에서 가슴까지의 높이에 무엇이 있는 칸을 네모로 묶는다
// 가구마다 따로 적지 않으므로 빠지는 것이 없다. 눈높이까지 차 있으면(tall) 카메라도 막는다
const CELL = 0.1;
function standing({ heap: { spots: P, index: I, used } }, wide, deep) {
  const nx = Math.ceil(wide / CELL), ny = Math.ceil(deep / CELL), g = new Uint8Array(nx * ny), mark = (x, h, z) => { if (h < 0.3 || h > 1.9) return; const i = Math.floor(x / CELL), j = Math.floor(-z / CELL); if (i >= 0 && j > 0 && i < nx && j < ny) g[j * nx + i] |= h < 1.5 ? 1 : 2; };
  for (let i = 0; i < used; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ha = P[a + 1], hb = P[b + 1], hc = P[c + 1]; if ((ha < 0.3 && hb < 0.3 && hc < 0.3) || (ha > 1.9 && hb > 1.9 && hc > 1.9)) continue;
    const ux = P[b] - P[a], uh = hb - ha, uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vh = hc - ha, vz = P[c + 2] - P[a + 2], m = Math.ceil(Math.max(Math.abs(ux), Math.abs(uh), Math.abs(uz), Math.abs(vx), Math.abs(vh), Math.abs(vz)) / (CELL * 0.8)) || 1;
    for (let u = 0; u <= m; u++) for (let v = 0; u + v <= m; v++) mark(P[a] + (ux * u + vx * v) / m, ha + (uh * u + vh * v) / m, P[a + 2] + (uz * u + vz * v) / m);
  }
  for (let k = 0; k < g.length; k++) if (g[k] === 2) g[k] = 0; // 머리 위에만 있는 것(걸린 등)은 막지 않는다
  const free = (x, y) => { const i = Math.floor(x / CELL), j = Math.floor(y / CELL); return i >= 0 && j >= 0 && i < nx && j < ny && !g[j * nx + i]; }, boxes = [], done = g.slice();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const v = done[j * nx + i]; if (!v) continue; let w = 1, h = 1; while (i + w < nx && done[j * nx + i + w] === v) w++;
    grow: while (j + h < ny) { for (let k = 0; k < w; k++) if (done[(j + h) * nx + i + k] !== v) break grow; h++; }
    for (let b = 0; b < h; b++) done.fill(0, (j + b) * nx + i, (j + b) * nx + i + w);
    boxes.push([i * CELL, j * CELL, (i + w) * CELL, (j + h) * CELL, v === 3 ? 1 : 0]);
  }
  return { boxes, free };
}

export function buildShop({ label, wide, high, kind, seed, mall, hues: [paper, ink] = [] }) {
  const [name, deep, style] = FITTED[label], n = new Nook({ step: 0.55 }), luck = dice(Math.floor(seed * 1e6) + 17), face = frontOf({ wide, high, kind, seed, mall }), door = [face.d0, face.d1], near = (door[0] + door[1]) / 2 > wide / 2;
  for (let i = 0; i < 4; i++) luck();
  n.folk = [];
  const bright = (hex) => (hex ? Math.max(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))) - Math.min(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))) : 0), hue = [paper, ink].sort((a, b) => bright(b) - bright(a))[0];
  const dim = PLANS[name](n, { style, W: wide, D: deep, C: Math.max(2.72, high + 0.12), luck, door, near, far: !near, hue: bright(hue) > 40 ? hue : "#2C7A5B" }); // near: 문에 가까운 벽이 오른쪽이면 true
  n.put((door[0] + door[1]) / 2 + (door[1] - door[0] > 1.5 ? -0.45 : 0), 0.0197, 1.34, 180, () => print(n, "door", 0, 0, 0, 0.3)); // 유리문 안쪽에 붙인 안내. 이 깊이의 것은 거리에서 볼 때만 보인다(tour-shops.js). 들어설 때는 문짝에 붙은 것이 보인다
  front(n, face, wide, Math.max(2.72, high + 0.12));
  const { boxes, free } = standing(n, wide, deep);
  for (const l of n.leaves) { // 문은 안쪽에 걸리는 것이 없는 데까지만 열린다
    const [hx] = l.hinge, long = Math.abs(l.stop[1][0] - l.stop[0][0]), side = l.stop[0][0] + l.stop[1][0] > hx * 2 ? 1 : -1; let k = 0;
    while (k < 14 && [0.35, 0.6, 0.8, 1].every((r) => { const a = ((k + 1) * 6 * Math.PI) / 180, x = hx + side * long * r * Math.cos(a), y = long * r * Math.sin(a); return y < CELL || free(x, y); })) k++;
    l.swing = Math.sign(l.swing) * k * 6;
  }
  const [{ solid, count, ...walk }, given] = n.bake({ grain: 9 }).give(), lamps = n.lamps.filter((l) => l.seen && l.wide * l.deep > 0.05 && l.h > 2.4).slice(0, 8).map(({ x, y, h, wide: w, deep: d }) => [x, y, h, w, d]);
  return [{ solid, folk: n.folk, dim: dim || 1, deep, high: Math.max(2.72, high + 0.12), door, lamps, walk: { glass: walk.glass, leaves: walk.leaves, rooms: walk.rooms, boxes, mirrors: walk.mirrors, spots: walk.spots } }, given]; // walk: 걸어 들어갈 때 쓰는 것(tour-inside.js)
}
