// 3D 임장의 1층 가게를 짓는 연장: 사람의 자리, 인쇄물, 선반과 물건, 등, 바닥과 벽. tour-shop.js와 tour-shop-food.js가 같이 쓴다.
import * as D from "./tour-decor.js?v=20261227afar3";
import { box4, skin, tint } from "./tour-nook.js?v=20261227afar3";
import { PRINTS, SHEET } from "./tour-shop-prints.js?v=20261227afar3";

export const steel = D.METAL.steel, dark = D.METAL.dark, black = D.METAL.black, white = D.METAL.white, ceramic = D.METAL.ceramic, chrome = D.METAL.chrome;
export const plain = (hex, gloss = 0.25) => skin(hex, "plain", { gloss }), glow = (hex, emit = 1) => skin(hex, "plain", { emit }), wood = (hex, gloss = 0.3) => skin(hex, "grain", { gloss });

// 사람이 설 자리. to는 바라보는 곳, seat는 앉는 높이, focus는 손이 가는 곳, path는 돌아다니는 자리들
export function who(n, act, x, y, to, { focus, path, ...more } = {}) {
  const [a, b, h] = n.at(x, y, 0), [p, q] = n.at(to[0], to[1], 0);
  n.folk.push({ act, x: a, y: b, h, face: [p - a, q - b], focus: focus && n.at(...focus), path: path?.map(([u, v, fu, fv]) => [...n.at(u, v, 0).slice(0, 2), ...n.at(fu, fv, 0).slice(0, 2)]), ...more });
}
// +y를 보는 네모. 무늬의 자리를 0~1로 적는다
export function face(n, x0, x1, y, h0, h1, s, [u0, v0, u1, v1] = [0, 0, 1, 1]) { n.heap.quad(...[[x1, h0, u0, v0], [x0, h0, u1, v0], [x0, h1, u1, v1], [x1, h1, u0, v1]].map(([x, h, u, v]) => n.dot([x, y, h], [0, 1, 0], u, v, s))); }
// 인쇄물 한 장: 가운데가 x, 아래가 h, 폭이 wide
export function print(n, name, x, y, h, wide, { hex = "#FFFFFF", emit = 0, frame = "", gloss = 0.1 } = {}) {
  const [px, py, pw, ph] = PRINTS[name], tall = (wide * ph) / pw, e = 0.75;
  if (frame) n.box(x - wide / 2 - 0.02, y - 0.012, h - 0.02, x + wide / 2 + 0.02, y - 0.001, h + tall + 0.02, plain(frame, 0.3), { faces: "NEWTB" });
  face(n, x - wide / 2, x + wide / 2, y, h, h + tall, skin(hex, "print", { emit, gloss }), [(px + e) / SHEET[0], (py + ph - e) / SHEET[1], (px + pw - e) / SHEET[0], (py + e) / SHEET[1]]);
  return tall;
}
const GOODS = ["#C8432F", "#E3A72B", "#ECE7DA", "#2E7D46", "#2A4F9A", "#8A5A33", "#D77A93", "#3C93A6", "#F0D9A8", "#5B3A8C", "#E8E3D8", "#D9622B"];
// 선반 한 줄: x0~x1에 같은 물건을 둘에서 넷씩 나란히 세운다. y는 앞면
export function row(n, x0, x1, y, h, luck, { tall = [0.1, 0.22], wide = [0.1, 0.18], deep = 0.16, hues = GOODS, full = 0.95, lean = 0 } = {}) {
  for (let x = x0 + 0.01; x < x1 - wide[0];) {
    const w = wide[0] + luck() * (wide[1] - wide[0]), t = tall[0] + luck() * (tall[1] - tall[0]), s = skin(hues[Math.floor(luck() * hues.length)], "pack", { gloss: 0.35, seed: Math.floor(luck() * 48) / 48 }), top = plain(hues[Math.floor(luck() * hues.length)], 0.3);
    for (let k = 2 + Math.floor(luck() * 3); k > 0 && x + w < x1; k--, x += w + 0.008) {
      if (luck() > full) continue;
      const z = y - luck() * 0.025;
      face(n, x, x + w, z - lean, h, h + t, s);
      n.sheet([x, z - lean, h + t], [x, z - deep, h + t], [x + w, z - deep, h + t], [x + w, z - lean, h + t], top);
    }
  }
}
// 물건 선반: 뒤판과 판, 값표 띠, 물건. 등이 y=0, 앞이 +y
export function rack(n, wide, tall, luck, { deep = 0.36, rows = 4, low = 0.14, hex = "#E4E3DE", strip = "#F3EFE2", top = false, back = true, sides = true, emit = 0, ...goods } = {}) {
  const s = plain(hex, 0.3), a = -wide / 2, b = wide / 2, step = (tall - low) / rows;
  if (back) n.sheet([b, 0.005, 0], [a, 0.005, 0], [a, 0.005, tall], [b, 0.005, tall], plain(tint(hex, -0.12)), { step: 0.6 });
  if (sides) for (const [x, f] of [[a, "W"], [b - 0.02, "E"]]) n.box(x, 0, 0, x + 0.02, deep, tall, s, { faces: `N${f}T` });
  n.box(a, 0, 0, b, deep, low, plain(tint(hex, -0.35)), { faces: "NT" });
  for (let i = 0; i < rows; i++) {
    const h = low + step * i;
    if (i) n.box(a, 0, h - 0.018, b, deep, h, s, { faces: "TNB" });
    n.box(a, deep, h - 0.03, b, deep + 0.006, h + 0.008, skin(strip, "plain", { emit }), { faces: "N" });
    row(n, a + 0.02, b - 0.02, deep - 0.02, h, luck, { ...goods, deep: deep * 0.6, tall: goods.tall ? goods.tall : [step * 0.45, step * 0.82] });
  }
  if (top) n.box(a, 0, tall, b, deep, tall + 0.03, s, { faces: "NEWT" });
  n.hide(a, 0, 0, b, deep, tall); n.stop(box4(a, 0, b, deep), tall);
}
export function bottle(n, x, y, h, hex, { tall = 0.2, r = 0.028, cap = "#2B2A28", pump = false } = {}) { // 샴푸나 음료 병
  n.lathe(x, y, [[r, h], [r, h + tall * 0.72], [r * 0.42, h + tall * 0.82], [r * 0.42, h + tall * 0.86]], plain(hex, 0.55), { n: 7 });
  n.lathe(x, y, [[r * 0.5, h + tall * 0.86], [r * 0.5, h + tall], [0, h + tall]], plain(cap, 0.4), { n: 6 });
  if (pump) n.box(x - 0.006, y, h + tall, x + 0.006, y + 0.04, h + tall + 0.012, plain(cap, 0.4));
}
export function bottles(n, x0, x1, y, h, luck, hues, more = {}) { for (let x = x0 + 0.04; x < x1 - 0.03; x += 0.075 + luck() * 0.03) if (luck() < 0.88) bottle(n, x, y + luck() * 0.02, h, hues[Math.floor(luck() * hues.length)], { tall: 0.15 + luck() * 0.09, pump: luck() < 0.4, ...more }); }
export function globe(n, x, y, h, high, r = 0.11, warm = 0.8, power = 0.5) { // 줄에 매단 둥근 등
  n.rod([x, y, h + r], [x, y, high], 0.004, dark, { n: 4, cap: false });
  n.lathe(x, y, Array.from({ length: 7 }, (_, i) => { const t = ((i / 6) * 2 - 1) * Math.PI / 2; return [Math.cos(t) * r, h + Math.sin(t) * r]; }), glow("#FFE9C9", 0.9), { n: 12 });
  n.lamp(x, y, h - r, { power, warm, show: false });
}
export function spotRail(n, x0, x1, y, high, many, { power = 0.45, warm = 0.6 } = {}) { // 천장의 레일과 원통 등
  n.box(x0, y - 0.015, high - 0.03, x1, y + 0.015, high, dark, { faces: "NSB" });
  for (let i = 0; i < many; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / many; n.rod([x, y, high - 0.03], [x, y + 0.02, high - 0.21], 0.036, dark, { n: 8 }); n.lathe(x, y + 0.02, [[0, high - 0.212], [0.031, high - 0.212]].reverse(), glow("#FFF0D8"), { n: 8 }); n.lamp(x, y + 0.02, high - 0.22, { power, warm, show: false }); }
}
export function panelLights(n, W, from, to, high, { cols = 2, rows = 3, wide = 1.15, deep = 0.16, power = 0.8, warm = 0.15 } = {}) { for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) n.lamp((W * (i + 0.5)) / cols, from + ((to - from) * (j + 0.5)) / rows, high - 0.012, { wide, deep, power, warm }); }
export function wallClock(n, h) { n.lathe(0, 0, [[0.155, 0]], dark, { n: 4 }); const m = 20, s = skin("#FFFFFF", "print"), [px, py, pw] = PRINTS.clock, at = (r, a) => n.dot([Math.cos(a) * r, 0.022, h + Math.sin(a) * r], [0, 1, 0], (px + pw / 2 - Math.cos(a) * pw * 0.49 * (r / 0.15)) / SHEET[0], (py + pw / 2 - Math.sin(a) * pw * 0.49 * (r / 0.15)) / SHEET[1], s), o = at(0, 0), e = Array.from({ length: m + 1 }, (_, i) => at(0.15, (i / m) * 6.2832)); for (let i = 0; i < m; i++) n.heap.face(o, e[i + 1], e[i]); }
export function officeChair(n, hex = "#3E464C") { // 등이 y=0쯤, 앞이 +y
  const c = skin(hex, "cloth");
  n.soft(-0.23, 0.02, 0.41, 0.23, 0.47, 0.49, 0.035, c, { under: true }); n.soft(-0.21, -0.05, 0.56, 0.21, 0.02, 1.0, 0.03, c, { under: true });
  n.rod([0, 0.24, 0.1], [0, 0.24, 0.41], 0.024, dark, { n: 6 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566; n.rod([0, 0.24, 0.1], [Math.cos(a) * 0.27, 0.24 + Math.sin(a) * 0.27, 0.05], 0.015, dark, { n: 4 }); }
  for (const s of [-1, 1]) n.box(s * 0.25 - 0.02, 0.08, 0.64, s * 0.25 + 0.02, 0.34, 0.665, dark);
}
export function pcDesk(n, { wide = 1.4, deep = 0.7, hex = "#CDB694", front = "#E9E6DF" } = {}) { // 앞가림이 있는 책상. 앉는 쪽이 +y, 손님 쪽이 y=0
  const t = wood(hex), f = plain(front, 0.3);
  n.box(-wide / 2, 0, 0.71, wide / 2, deep, 0.74, t, { faces: "NSEWTB" }); n.box(-wide / 2 + 0.02, 0.03, 0.06, wide / 2 - 0.02, 0.05, 0.71, f, { faces: "NS" });
  for (const x of [-wide / 2 + 0.02, wide / 2 - 0.05]) n.box(x, 0.03, 0, x + 0.03, deep - 0.03, 0.71, f, { faces: "NSEW" });
  n.box(-0.3, 0.2, 0.86, 0.27, 0.225, 1.2, black, { faces: "NSEWT" }); print(n, "screen", -0.015, 0.2265, 0.868, 0.53, { emit: 0.8, gloss: 0.3 }); n.rod([0, 0.19, 0.74], [0, 0.19, 0.95], 0.017, steel, { n: 5 }); n.box(-0.12, 0.12, 0.74, 0.12, 0.28, 0.75, steel, { faces: "NSEWT" });
  n.box(-0.22, 0.42, 0.74, 0.2, 0.55, 0.755, plain("#D3D5D6", 0.3)); n.box(0.27, 0.45, 0.74, 0.33, 0.54, 0.765, black);
  n.box(wide / 2 - 0.3, 0.12, 0.74, wide / 2 - 0.08, 0.42, 0.79, plain("#EFEDE6")); n.box(wide / 2 - 0.29, 0.13, 0.79, wide / 2 - 0.1, 0.4, 0.81, plain("#3C6FA5"));
  n.box(-wide / 2 + 0.08, 0.1, 0.74, -wide / 2 + 0.26, 0.3, 0.77, plain("#26282B", 0.4)); n.box(-wide / 2 + 0.1, 0.12, 0.77, -wide / 2 + 0.15, 0.29, 0.8, plain("#26282B", 0.4)); // 전화기
  n.lathe(wide / 2 - 0.42, 0.28, [[0.032, 0.74], [0.036, 0.84]], plain("#F3F0EA", 0.5), { n: 9 });
  n.hide(-wide / 2, 0, 0.7, wide / 2, deep, 0.74); n.hide(-wide / 2, 0.02, 0, wide / 2, 0.06, 0.7); n.stop(box4(-wide / 2, 0, wide / 2, deep), 0.75);
}
export function trailing(n, x, y, h, seed) { // 선반에 얹은 작은 화분
  n.lathe(x, y, [[0.045, h], [0.06, h + 0.1], [0.05, h + 0.1], [0, h + 0.09]], plain("#E7E1D6"), { n: 8 });
  const leaf = skin("#5C8050", "leaf");
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + seed * 6, l = 0.09 + 0.05 * Math.sin(i * 1.9), c = Math.cos(a), s = Math.sin(a), t = [x + c * l, y + s * l, h + 0.16 + 0.07 * Math.sin(i * 2.7)], m = [-c * 0.5, -s * 0.5, 0.75]; n.heap.face(n.dot([x - s * 0.022, y + c * 0.022, h + 0.1], m, 0, 0, leaf), n.dot(t, m, 0.1, 0.1, leaf), n.dot([x + s * 0.022, y - c * 0.022, h + 0.1], m, 0.1, 0, leaf)); n.heap.face(n.dot([x - s * 0.022, y + c * 0.022, h + 0.1], [c * 0.6, s * 0.6, 0.5], 0, 0, leaf), n.dot([x + s * 0.022, y - c * 0.022, h + 0.1], [c * 0.6, s * 0.6, 0.5], 0.1, 0, leaf), n.dot(t, [c * 0.6, s * 0.6, 0.5], 0.1, 0.1, leaf)); }
}

// 바닥과 벽과 천장. 유리가 난 쪽은 비워 둔다
export function shell(n, { W, D: deep, C }, { floor, wall, back = wall, left = wall, right = wall, roof = "#EFEEEA", skirt = "" }) {
  const ring = [[-0.1, 0.02], [W + 0.1, 0.02], [W + 0.1, deep], [-0.1, deep]];
  n.room("가게", ring, { high: C, use: "shop" }); n.wall_ = wall; // 앞벽의 안쪽도 같은 빛깔로 칠한다
  n.flat(ring, 0, floor, { step: 0.5 }); n.flat(ring, C, plain(roof, 0.05), { down: true, step: 0.9 });
  n.round(ring, 0, C, (i) => [null, right, back, left][i], () => [], { step: 0.6 });
  if (skirt) { const s = plain(skirt, 0.3); n.box(-0.1, 0.02, 0, -0.085, deep, 0.09, s, { faces: "ET" }); n.box(W + 0.085, 0.02, 0, W + 0.1, deep, 0.09, s, { faces: "WT" }); n.box(-0.1, deep - 0.015, 0, W + 0.1, deep, 0.09, s, { faces: "ST" }); }
  n.pane([0, 0.05], [W, 0.05], 0.1, C - 0.15, { glass: false, panes: 1 });
}

export function cooler(n, wide, luck, hue) { // 음료 냉장고: 유리문이 줄지어 있다
  const many = Math.max(1, Math.round(wide / 0.74)), w = wide / many, deep = 0.72, high = 2.02;
  n.box(-wide / 2, 0, 0, wide / 2, deep - 0.02, 0.16, plain("#2A2C2E", 0.4), { faces: "NEWT" }); n.box(-wide / 2, 0, high, wide / 2, deep, high + 0.34, plain(hue, 0.35), { faces: "NEWT" }); print(n, "drinks", 0, deep + 0.002, high + 0.06, Math.min(1.5, wide * 0.6), { hex: "#FFFFFF", emit: 0.55 });
  for (let i = 0; i < many; i++) {
    const x = -wide / 2 + w * i, s = skin("#3A4248", "bottles", { gloss: 0.4, emit: 0.42, size: 0.1, seed: Math.floor(luck() * 60) / 60 });
    for (let j = 0; j < 6; j++) { const h = 0.17 + j * 0.305; n.sheet([x + w - 0.03, deep - 0.16, h], [x + 0.03, deep - 0.16, h], [x + 0.03, deep - 0.16, h + 0.29], [x + w - 0.03, deep - 0.16, h + 0.29], s, { u: i * 3 + j * 1.7 }); n.box(x + 0.02, deep - 0.18, h - 0.014, x + w - 0.02, deep - 0.09, h, plain("#D8DCDD", 0.4), { faces: "NT" }); }
    for (const e of [x, x + w - 0.035]) n.box(e, deep - 0.18, 0.16, e + 0.035, deep, high, plain("#1D1F21", 0.6), { faces: "NEW" });
    n.box(x + 0.035, deep - 0.05, high - 0.045, x + w - 0.035, deep, high, plain("#1D1F21", 0.6), { faces: "NB" }); n.box(x + w - 0.085, deep, 0.85, x + w - 0.065, deep + 0.035, 1.4, steel, { faces: "NEW" });
    n.box(x + 0.04, deep - 0.09, 0.2, x + 0.052, deep - 0.075, high - 0.06, glow("#F2FAFF", 0.9), { faces: "NES" });
  }
  n.lamp(0, deep + 0.05, 1.7, { wide: wide * 0.9, deep: 0.2, power: 0.55, warm: 0, show: false });
  n.hide(-wide / 2, 0, 0, wide / 2, deep, high); n.stop(box4(-wide / 2, 0, wide / 2, deep), high);
}
export function stool(n, hex) { n.lathe(0, 0, [[0.2, 0], [0.2, 0.015], [0.03, 0.035], [0.022, 0.6]], chrome, { n: 12 }); n.lathe(0, 0, [[0.16, 0.6], [0.175, 0.63], [0.16, 0.665], [0, 0.67]], plain(hex, 0.4), { n: 14 }); n.lathe(0, 0, [[0.13, 0.27], [0.14, 0.28], [0.13, 0.29]], chrome, { n: 12 }); }
