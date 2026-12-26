// 3D 임장의 1층 가게 안 가운데 먹고 마시는 집과 약국: 식당(한식, 고깃집, 분식, 국수, 일식, 중식, 양식, 술집, 치킨, 피자), 카페, 빵집, 약국. 자리와 빛의 약속은 tour-shop.js와 같다.
// 어떤 업종인지는 상가 자료를 따르고, 차림과 손님은 그 업종에 있을 법하게 지어낸 것이다. 값은 적지 않는다.
import * as D from "./tour-decor.js?v=20261227afar3";
import { box4, skin, tint } from "./tour-nook.js?v=20261227afar3";
import { black, bottle, bottles, ceramic, cooler, dark, globe, glow, panelLights, plain, print, rack, row, shell, spotRail, steel, stool, trailing, wallClock, who, wood } from "./tour-shop-kit.js?v=20261227afar3";

const tile = (hex, size = 0.6, gloss = 0.45) => skin(hex, "tile", { gloss, size }), plank = (hex, size = 0.16) => skin(hex, "plank", { gloss: 0.32, size });
const pick = (luck, list) => list[Math.floor(luck() * list.length)], hold = (v, a, b) => Math.max(a, Math.min(b, v));

// ── 그릇과 음식 ─────────────────────────────────────────────

// 그릇 하나에 담긴 음식. heap은 가운데가 솟은 높이
function dish(n, x, y, h, r, food, { ware = "#F3F0E8", tall = 0.03, heap = 0.012, sides = 9, gloss = 0.5 } = {}) {
  n.lathe(x, y, [[r * 0.6, h], [r, h + tall], [r * 0.9, h + tall], [r * 0.86, h + tall * 0.72]], plain(ware, gloss), { n: sides });
  n.lathe(x, y, [[r * 0.88, h + tall * 0.76], [r * 0.5, h + tall * 0.76 + heap * 0.8], [0, h + tall * 0.76 + heap]], skin(food, "stone", { gloss: 0.3 }), { n: sides });
}
const bits = (n, x, y, h, r, hues, luck, many = 6, size = 0.018) => { for (let i = 0; i < many; i++) { const a = i * 2.4 + luck(), d = r * Math.sqrt((i + 0.4) / many), u = x + Math.cos(a) * d, v = y + Math.sin(a) * d, e = size * (0.7 + luck() * 0.6); n.box(u - e, v - e * 0.7, h, u + e, v + e * 0.7, h + e * 0.9, plain(hues[i % hues.length], 0.35), { faces: "NSEWT" }); } };
const SIDES = ["#C23A1E", "#3E6B2E", "#E9DFAE", "#E8C23A", "#8C5A34", "#E9B28C"]; // 김치, 나물, 콩나물, 단무지, 조림, 어묵
function cup(n, x, y, h) { n.lathe(x, y, [[0.03, h], [0.036, h + 0.075], [0.032, h + 0.075], [0, h + 0.06]], steel, { n: 8 }); }
function mug(n, x, y, h) { n.lathe(x, y, [[0.038, h], [0.04, h + 0.1]], plain("#E0A02C", 0.85), { n: 9 }); n.lathe(x, y, [[0.041, h + 0.1], [0.041, h + 0.125], [0, h + 0.135]], plain("#FBF7EC", 0.3), { n: 9 }); n.box(x + 0.04, y - 0.006, h + 0.03, x + 0.066, y + 0.006, h + 0.1, plain("#E6E9E6", 0.8), { faces: "NSET" }); }
function sticks(n, x, y, h) { n.box(x - 0.09, y - 0.011, h, x + 0.1, y - 0.005, h + 0.005, steel, { faces: "NST" }); n.box(x - 0.09, y + 0.004, h, x + 0.1, y + 0.01, h + 0.005, steel, { faces: "NST" }); }
function pan(n, x, y, h, r = 0.15, food = "#B5522A") { n.lathe(x, y, [[r * 0.8, h], [r, h + 0.045], [r * 0.95, h + 0.045], [r * 0.8, h + 0.012]], black, { n: 12 }); n.lathe(x, y, [[r * 0.8, h + 0.014], [0, h + 0.03]], skin(food, "stone", { gloss: 0.4 }), { n: 12 }); n.rod([x + r, y, h + 0.035], [x + r + 0.17, y, h + 0.06], 0.011, black, { n: 5 }); }

// 한 사람 몫과 가운데 같이 먹는 것. s는 앉은 쪽(x의 부호), y는 자리
const FOOD = {
  stew: { own(n, s, y, luck) { dish(n, s * 0.2, y - 0.04, 0.745, 0.078, pick(luck, ["#A8321A", "#B5522A", "#8C6A34", "#C24A22"]), { ware: "#26211E", tall: 0.07, heap: 0.008, gloss: 0.3 }); bits(n, s * 0.2, y - 0.04, 0.8, 0.045, ["#F4EEDC", "#4E8A3E"], luck, 4, 0.013); dish(n, s * 0.24, y + 0.11, 0.745, 0.052, "#F6F3EA", { ware: "#C9CDCF", tall: 0.045, heap: 0.012 }); }, all(n, luck, l) { for (let i = 0; i < 5; i++) dish(n, i % 2 ? 0.055 : -0.055, (i / 4 - 0.5) * (l - 0.36), 0.745, 0.047, SIDES[(i + Math.floor(luck() * 6)) % 6], { tall: 0.02, heap: 0.018, sides: 8 }); } },
  share: { own(n, s, y, luck) { dish(n, s * 0.25, y, 0.745, 0.055, "#F6F3EA", { ware: "#C9CDCF", tall: 0.045 }); dish(n, s * 0.24, y + 0.13, 0.745, 0.05, "#B5522A", { tall: 0.035 }); }, all(n, luck, l) { n.box(-0.14, -0.14, 0.745, 0.14, 0.14, 0.8, plain("#2A2C2E", 0.4)); n.lathe(0, 0, [[0.13, 0.8], [0.17, 0.875], [0.16, 0.875], [0.155, 0.86]], steel, { n: 14 }); n.lathe(0, 0, [[0.157, 0.862], [0, 0.872]], skin("#B23C1E", "stone", { gloss: 0.5 }), { n: 14 }); bits(n, 0, 0, 0.865, 0.12, ["#F2ECDA", "#4E8A3E", "#E9B28C", "#C23A1E"], luck, 9); for (const s of [-1, 1]) for (const x of [-0.08, 0.06]) dish(n, x, s * (l / 2 - 0.12), 0.745, 0.046, pick(luck, SIDES), { tall: 0.02, heap: 0.016, sides: 8 }); } },
  noodle: { own(n, s, y, luck) { dish(n, s * 0.2, y, 0.745, 0.1, pick(luck, ["#EBDDB8", "#E8D7AE", "#C24A22", "#D9C08C"]), { tall: 0.075, heap: 0.01 }); bits(n, s * 0.2, y, 0.81, 0.055, ["#4E8A3E", "#E3A72B", "#26231F"], luck, 6, 0.012); }, all(n, luck) { for (const y of [-0.16, 0.16]) dish(n, 0, y, 0.745, 0.055, pick(luck, SIDES.slice(0, 4)), { tall: 0.025, heap: 0.02 }); } },
  snack: { own(n, s, y, luck) { dish(n, s * 0.25, y, 0.745, 0.06, "#E9DFC0", { tall: 0.045, ware: "#E7E3D6" }); }, all(n, luck) { dish(n, 0, -0.12, 0.745, 0.12, "#C5301A", { tall: 0.03, heap: 0.008, ware: "#D7E3C4" }); bits(n, 0, -0.12, 0.77, 0.085, ["#D8442A", "#E8A07A", "#F2E6C8"], luck, 11, 0.02); for (let i = 0; i < 8; i++) { const x = -0.07 + (i % 4) * 0.045, y = 0.12 + Math.floor(i / 4) * 0.05; n.lathe(x, y, [[0.021, 0.75], [0.021, 0.776]], plain("#1E241C", 0.4), { n: 7 }); n.lathe(x, y, [[0.021, 0.776], [0.009, 0.777]], plain("#F5F1E4"), { n: 7 }); n.lathe(x, y, [[0.01, 0.778], [0, 0.779]], plain(["#E3A72B", "#4E8A3E", "#D8763A"][i % 3]), { n: 5 }); } } },
  sushi: { own(n, s, y, luck) { n.box(s * 0.2 - 0.07, y - 0.13, 0.745, s * 0.2 + 0.07, y + 0.1, 0.765, wood("#8E6A46", 0.4)); for (let i = 0; i < 6; i++) { const u = s * 0.2 - 0.032 + (i % 2) * 0.064, v = y - 0.095 + Math.floor(i / 2) * 0.075; n.box(u - 0.017, v - 0.026, 0.765, u + 0.017, v + 0.026, 0.785, plain("#F7F4EA"), { faces: "NSEW" }); n.soft(u - 0.02, v - 0.031, 0.782, u + 0.02, v + 0.031, 0.795, 0.006, plain(pick(luck, ["#E8743A", "#D83A34", "#F3E3D2", "#E9C23A", "#EFA08A"]), 0.5), { n: 1 }); } dish(n, s * 0.24, y + 0.17, 0.745, 0.05, "#8C6A34", { ware: "#2A1512", tall: 0.05 }); }, all(n) { dish(n, 0, 0, 0.745, 0.04, "#E9A8A0", { tall: 0.02 }); bottle(n, 0.02, -0.12, 0.745, "#3A2014", { tall: 0.13, r: 0.024 }); } },
  china: { own(n, s, y, luck) { const red = luck() < 0.35; dish(n, s * 0.2, y, 0.745, 0.1, red ? "#B52A16" : "#2A1610", { tall: 0.07, heap: 0.014 }); bits(n, s * 0.2, y, 0.81, 0.05, red ? ["#E8876A", "#F2ECDA", "#4E8A3E"] : ["#5B8A3E", "#6A4A30"], luck, 6, 0.012); }, all(n, luck) { dish(n, 0, -0.06, 0.745, 0.125, "#C8641E", { tall: 0.03, heap: 0.02 }); bits(n, 0, -0.06, 0.775, 0.09, ["#D9782A", "#E2963A", "#4E8A3E", "#C8432F"], luck, 12, 0.022); dish(n, 0.02, 0.17, 0.745, 0.045, "#E8C23A", { tall: 0.02 }); } },
  west: { own(n, s, y, luck) { dish(n, s * 0.2, y, 0.745, 0.12, pick(luck, ["#C8432F", "#EBDDB8", "#D9B26A"]), { tall: 0.022, heap: 0.03, sides: 12 }); bits(n, s * 0.2, y, 0.79, 0.05, ["#3E6B2E", "#D83A34", "#F7F2E4"], luck, 5, 0.012); n.lathe(s * 0.07, y + 0.16, [[0.03, 0.745], [0.004, 0.75], [0.004, 0.82], [0.034, 0.87], [0.03, 0.92]], plain(luck() < 0.5 ? "#5A1420" : "#DDE6E4", 0.9), { n: 8 }); }, all(n) { n.lathe(0, 0, [[0.03, 0.745], [0.032, 0.8]], glow("#FFD9A0", 0.9), { n: 8 }); } },
  beer: { own(n, s, y) { mug(n, s * 0.22, y + 0.09, 0.745); dish(n, s * 0.24, y - 0.08, 0.745, 0.06, "#D9B26A", { tall: 0.015, heap: 0.004 }); }, all(n, luck) { n.soft(-0.13, -0.2, 0.745, 0.13, 0.14, 0.8, 0.03, skin("#A9743A", "ribs", { gloss: 0.2 })); for (let i = 0; i < 11; i++) { const x = -0.08 + (i % 3) * 0.08 + luck() * 0.02, y = -0.15 + Math.floor(i / 3) * 0.075 + luck() * 0.02, h = 0.79 + luck() * 0.02; n.soft(x - 0.036, y - 0.032, h, x + 0.036, y + 0.032, h + 0.05, 0.018, skin(pick(luck, ["#B8691F", "#C67A28", "#A3541A", "#8E2E16"]), "stone", { gloss: 0.4 }), { n: 1 }); } dish(n, 0.02, 0.22, 0.745, 0.05, "#F4F1E6", { tall: 0.035 }); } },
  pizza: { own(n, s, y, luck) { n.lathe(s * 0.25, y + 0.1, [[0.03, 0.745], [0.038, 0.85]], plain("#5A2016", 0.8), { n: 8 }); dish(n, s * 0.24, y - 0.04, 0.745, 0.075, "#EFEBE0", { tall: 0.012, heap: 0 }); }, all(n, luck) { n.lathe(0, 0, [[0.19, 0.745], [0.19, 0.757]], steel, { n: 18 }); n.lathe(0, 0, [[0.18, 0.757], [0.185, 0.775], [0.165, 0.778]], plain("#C98A44"), { n: 18 }); n.lathe(0, 0, [[0.166, 0.772], [0, 0.776]], skin("#D8782A", "stone", { gloss: 0.4 }), { n: 18 }); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.145 * Math.sqrt((i + 0.4) / 13), x = Math.cos(a) * r, y = Math.sin(a) * r; n.lathe(x, y, [[0.019, 0.775], [0.018, 0.781], [0, 0.782]], plain(i % 3 ? "#A8281A" : i % 2 ? "#3E6B2E" : "#F2E6C0", 0.4), { n: 7 }); } } },
  burger: { own(n, s, y, luck) {
    const x = s * 0.19; n.box(x - 0.1, y - 0.15, 0.745, x + 0.1, y + 0.15, 0.757, plain("#5A3A28", 0.4)); n.box(x - 0.088, y - 0.138, 0.757, x + 0.088, y + 0.138, 0.759, plain("#F1ECE0"), { faces: "T" });
    for (const [r, h, t, hex] of [[0.044, 0.76, 0.018, "#D9A05A"], [0.05, 0.778, 0.006, "#5E9A3E"], [0.046, 0.784, 0.014, "#5A3420"], [0.048, 0.798, 0.005, "#EDB52E"]]) n.lathe(x, y - 0.07, [[r, h], [r, h + t], [0, h + t]], plain(hex, 0.35), { n: 11 }); n.lathe(x, y - 0.07, [[0.045, 0.803], [0.043, 0.82], [0.028, 0.836], [0, 0.842]], plain("#C98A44", 0.5), { n: 11 });
    n.box(x - 0.03, y + 0.01, 0.76, x + 0.03, y + 0.045, 0.82, plain("#C5281E", 0.35)); for (let i = 0; i < 9; i++) { const u = x - 0.026 + (i % 5) * 0.012, v = y + 0.016 + (i % 2) * 0.014; n.box(u, v, 0.81, u + 0.008, v + 0.008, 0.845 + luck() * 0.022, plain("#EBC04A"), { faces: "NSEWT" }); }
    n.lathe(x + 0.01, y + 0.1, [[0.028, 0.76], [0.038, 0.87], [0.041, 0.872], [0.04, 0.885], [0, 0.888]], plain(luck() < 0.5 ? "#F4F1EA" : "#C5281E", 0.4), { n: 10 }); n.rod([x + 0.01, y + 0.1, 0.885], [x + 0.022, y + 0.1, 0.94], 0.004, plain("#F4F1EA"), { n: 4 });
  }, all() {} },
  raw: { own(n, s, y, luck) { dish(n, s * 0.26, y, 0.745, 0.045, "#C5301A", { tall: 0.02 }); n.lathe(s * 0.2, y + 0.13, [[0.018, 0.745], [0.022, 0.79]], plain("#E3ECEA", 0.9), { n: 7 }); }, all(n, luck, l) { n.lathe(0, 0, [[0.1, 0.745], [0.17, 0.765], [0, 0.768]], plain("#EFEFEA", 0.5), { n: 14 }); for (let i = 0; i < 16; i++) { const a = i * 0.7854, r = i < 8 ? 0.12 : 0.065, x = Math.cos(a) * r, y = Math.sin(a) * r; n.put(x, y, 0.768, (a * 180) / Math.PI, () => n.box(-0.024, -0.02, 0, 0.026, 0.02, 0.012, plain(i % 3 ? "#F3E0D6" : "#E88A78", 0.5))); } bottle(n, 0.09, l / 2 - 0.16, 0.745, "#2E7A4A", { tall: 0.21, r: 0.031, cap: "#D9DDDE" }); for (const y of [-1, 1]) dish(n, -0.09, y * (l / 2 - 0.12), 0.745, 0.045, pick(luck, SIDES), { tall: 0.02, sides: 8 }); } },
};

// ── 식탁과 의자 ─────────────────────────────────────────────

function chair(n, k) { // 등이 y=0쯤, 앞이 +y. 앉는 면은 0.45m
  const f = k.metal ? dark : wood(k.chair, 0.35), e = 0.017;
  for (const [x, y, t] of [[-0.185, 0.03, 0.84], [0.185, 0.03, 0.84], [-0.185, 0.4, 0.43], [0.185, 0.4, 0.43]]) n.box(x - e, y - e, 0, x + e, y + e, t, f, { faces: t > 0.5 ? "NSEWT" : "NSEW" });
  n.soft(-0.215, 0.02, 0.425, 0.215, 0.43, 0.468, 0.018, k.soft ? skin(k.seat, "plain", { gloss: 0.4 }) : wood(tint(k.chair, 0.06), 0.35), { n: 1, under: true });
  for (const [a, b] of k.soft ? [[0.58, 0.83]] : [[0.61, 0.67], [0.75, 0.83]]) n.box(-0.185, 0.018, a, 0.185, 0.042, b, k.soft ? skin(k.seat, "plain", { gloss: 0.4 }) : f, { faces: "NSTB" });
  n.hide(-0.2, 0.03, 0.42, 0.2, 0.42, 0.47);
}
function drum(n, k) { n.lathe(0, 0, [[0.155, 0], [0.155, 0.37]], steel, { n: 14 }); n.lathe(0, 0, [[0.17, 0.37], [0.178, 0.41], [0.15, 0.45], [0, 0.455]], plain(k.seat, 0.45), { n: 14 }); n.hide(-0.14, -0.14, 0, 0.14, 0.14, 0.43); }

// 네모 식탁. 길이가 y로 놓이고, 두 쪽(x의 ±)에 마주 앉는다. guests는 앉을 사람 수
function table(n, k, luck, { long = 1.15, guests = 0, food } = {}) {
  const w = 0.34, l = long / 2, top = k.cloth ? skin(k.cloth, "cloth") : wood(k.table, 0.45), seats = long > 0.9 ? [-0.28, 0.28] : [0], meal = FOOD[food];
  n.box(-w, -l, 0.71, w, l, 0.745, top, { faces: "NSEWTB" }); if (k.cloth) n.box(-w - 0.004, -l - 0.004, 0.55, w + 0.004, l + 0.004, 0.738, top, { faces: "NSEW" });
  for (const y of long > 0.9 ? [-l + 0.16, l - 0.16] : [0]) { n.box(-0.03, y - 0.03, 0.02, 0.03, y + 0.03, 0.71, dark, { faces: "NSEW" }); n.box(-0.24, y - 0.03, 0, 0.24, y + 0.03, 0.022, dark, { faces: "NSEWT" }); }
  n.hide(-w, -l, 0.7, w, l, 0.745); n.stop(box4(-w, -l, w, l), 0.75);
  // 식탁 끝의 수저통과 물병, 냅킨
  const e = l - 0.075; if (!k.cloth) { n.box(-0.2, e - 0.035, 0.745, 0.02, e + 0.035, 0.8, wood(tint(k.table, -0.35), 0.4)); n.box(0.05, e - 0.035, 0.745, 0.13, e + 0.035, 0.84, steel); if (long > 0.9) bottle(n, 0.2, e, 0.745, "#DCE8EA", { tall: 0.24, r: 0.036, cap: "#3C6FA5" }); }
  const order = seats.length > 1 ? [[-1, 0], [1, 0], [1, 1], [-1, 1]] : [[-1, 0], [1, 0]]; let left = guests;
  if (guests && meal) meal.all(n, luck, long);
  for (const [s, i] of order) {
    const y = seats[i], here = left-- > 0;
    if (here && meal) { meal.own(n, s, y, luck); if (!k.cloth) { cup(n, s * 0.28, y - 0.15, 0.745); sticks(n, s * 0.25, y + 0.2, 0.746); } }
    n.put(s * (here ? 0.8 : 0.72), y, 0, s * 90, () => { chair(n, k); if (here) who(n, i || luck() < 0.7 ? "eat" : "talk", 0, 0.23, [0, 1], { seat: 0.46, focus: [0, 0.6, 0.83] }); });
  }
}
// 불판이 든 둥근 식탁과 천장에서 내려온 연통
function grill(n, k, luck, { guests = 0, C }) {
  n.lathe(0, 0, [[0.26, 0], [0.26, 0.03], [0.2, 0.05], [0.2, 0.69]], steel, { n: 16 }); n.lathe(0, 0, [[0.43, 0.7], [0.44, 0.735], [0.43, 0.745], [0.17, 0.745], [0.165, 0.71]], k.top, { n: 24 }); n.lathe(0, 0, [[0.2, 0.69], [0.43, 0.7]], dark, { n: 16 });
  n.lathe(0, 0, [[0.165, 0.712], [0, 0.712]], glow(guests ? "#D8481A" : "#1C1A19", guests ? 0.85 : 0), { n: 14 }); for (let i = -4; i <= 4; i++) { const x = i * 0.034, y = Math.sqrt(Math.max(0, 0.0256 - x * x)); n.box(x - 0.004, -y, 0.74, x + 0.004, y, 0.746, dark, { faces: "NSEWT" }); }
  n.rod([0, 0, 1.5], [0, 0, C], 0.05, steel, { n: 10, cap: false }); n.lathe(0, 0, [[0.13, 1.35], [0.125, 1.4], [0.05, 1.5]], steel, { n: 14 }); n.lathe(0, 0, [[0.05, 1.42], [0.12, 1.352]], black, { n: 12 });
  n.hide(-0.4, -0.4, 0.7, 0.4, 0.4, 0.745); n.stop(box4(-0.42, -0.42, 0.42, 0.42), 0.75);
  if (guests) {
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.13 * Math.sqrt((i + 0.4) / 9); n.put(Math.cos(a) * r, Math.sin(a) * r, 0.747, i * 40, () => n.box(-0.03, -0.017, 0, 0.03, 0.017, 0.009, plain(pick(luck, ["#8A4A2A", "#A3603A", "#C98A74", "#D9A08E"]), 0.5))); }
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.3; dish(n, Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0.745, 0.042, i === 2 ? "#4E8A3E" : SIDES[(i + Math.floor(luck() * 3)) % 6], { tall: 0.02, heap: i === 2 ? 0.04 : 0.014, sides: 8 }); }
    for (const [a, hex] of [[1.0, "#2E7A4A"], [1.25, "#6A4520"], [4.1, "#2E7A4A"]]) bottle(n, Math.cos(a) * 0.37, Math.sin(a) * 0.37, 0.745, hex, { tall: 0.215, r: 0.031, cap: "#D9DDDE" });
  }
  for (let i = 0; i < 4; i++) n.put(0, 0, 0, i * 90 + 45, () => { const here = i < guests; n.put(0, -0.66, 0, 0, () => { drum(n, k); if (here) { who(n, i === 0 ? "grill" : i === 2 ? "talk" : "eat", 0, -0.04, [0, 1], { seat: 0.45, focus: [0, i ? 0.36 : 0.6, 0.8] }); n.lathe(0.13, 0.33, [[0.018, 0.745], [0.021, 0.79]], plain("#E3ECEA", 0.9), { n: 7 }); } }); });
}

// ── 등 ──────────────────────────────────────────────────────

function pendant(n, x, y, C, kind, hex, { h = 1.78, power = 0.42, warm = 0.85 } = {}) { // 식탁 위에 매단 등: 갓(cone), 초롱(lantern), 둥근 등(globe)
  if (kind === "globe") return globe(n, x, y, h, C, 0.11, warm, power);
  n.rod([x, y, h + 0.2], [x, y, C], 0.005, dark, { n: 4, cap: false });
  if (kind === "lantern") { n.lathe(x, y, [[0.08, h - 0.02], [0.15, h + 0.05], [0.175, h + 0.13], [0.15, h + 0.21], [0.08, h + 0.28]], skin(hex, "ribs", { emit: 0.75 }), { n: 14 }); for (const e of [h - 0.045, h + 0.28]) n.lathe(x, y, [[0.085, e], [0.085, e + 0.028], [0, e + 0.03]], black, { n: 10 }); }
  else { n.lathe(x, y, [[0.2, h], [0.17, h + 0.08], [0.05, h + 0.19], [0.03, h + 0.22]], plain(hex, 0.45), { n: 16 }); n.lathe(x, y, [[0.04, h + 0.15], [0.19, h + 0.004]], plain("#F3E8D2"), { n: 14 }); n.lathe(x, y, [[0, h + 0.02], [0.035, h + 0.035], [0.035, h + 0.07]], glow("#FFE9C9"), { n: 8 }); }
  n.lamp(x, y, h - 0.02, { power, warm, show: false });
}

// ── 주방 ────────────────────────────────────────────────────

// 트인 데(holes: [왼쪽, 오른쪽, 아래, 위])가 있는 칸막이. y0이 길 쪽
function divider(n, W, C, y0, s, inner, holes) {
  const y1 = y0 + 0.1, put = (x0, h0, x1, h1, faces) => { if (x1 - x0 < 0.01 || h1 - h0 < 0.01) return; n.box(x0, y0, h0, x1, y1, h1, s, { faces, step: 0.6, skins: { N: inner } }); n.hide(x0, y0, h0, x1, y1, h1); };
  let x = -0.1;
  for (const [a, b, low, high] of holes.sort((p, q) => p[0] - q[0])) { put(x, 0, a, C, "NSEW"); put(a, high, b, C, "NSB"); put(a, 0, b, low, "NST"); x = b; }
  put(x, 0, W + 0.1, C, "NSEW");
}
function kitchen(n, long, luck) { // 뒷벽(y=0)에 붙은 조리대와 화구, 후드와 선반
  n.box(-long / 2, 0, 0.08, long / 2, 0.62, 0.86, steel, { faces: "NEWT", step: 0.8 }); n.box(-long / 2, 0.02, 0, long / 2, 0.55, 0.08, black, { faces: "N" });
  n.sheet([long / 2, 0.02, 1.72], [-long / 2, 0.02, 1.72], [-long / 2, 0.02, 2.3], [long / 2, 0.02, 2.3], steel); n.box(-long / 2 + 0.1, 0, 1.78, long / 2 - 0.5, 0.66, 2.25, steel, { faces: "NEWB" }); n.lamp((0.1 - 0.5) / 2, 0.36, 1.77, { wide: long * 0.6, deep: 0.1, power: 0.45, warm: 0.3 });
  for (let x = -long / 2 + 0.35, i = 0; x < long / 2 - 0.4; x += 0.42, i++) { n.lathe(x, 0.32, [[0.13, 0.86], [0.13, 0.885], [0, 0.89]], black, { n: 10 }); if (i % 3 === 0) { n.lathe(x, 0.32, [[0.15, 0.89], [0.155, 1.14], [0.12, 1.17], [0.02, 1.19], [0.02, 1.22], [0, 1.22]], steel, { n: 14 }); } else if (i % 3 === 1) pan(n, x, 0.32, 0.89, 0.14, pick(luck, ["#B5522A", "#D9B26A", "#8C5A34"])); else n.lathe(x, 0.32, [[0.11, 0.89], [0.115, 1.0], [0, 1.02]], steel, { n: 12 }); }
  n.box(-long / 2, 0, 1.4, long / 2, 0.24, 1.42, steel, { faces: "NEWTB" }); for (let x = -long / 2 + 0.12; x < long / 2 - 0.1; x += 0.24) if (luck() < 0.8) for (let i = 0; i < 3; i++) n.lathe(x, 0.12, [[0.045, 1.42 + i * 0.03], [0.085, 1.465 + i * 0.03], [0.08, 1.465 + i * 0.03]], i % 2 ? ceramic : steel, { n: 9 });
}
function noren(n, x0, x1, y, h0, h1, hex, many) { const w = (x1 - x0) / many, s = skin(hex, "cloth"); n.rod([x0 - 0.05, y, h1], [x1 + 0.05, y, h1], 0.012, wood("#5A4230"), { n: 5 }); for (let i = 0; i < many; i++) n.box(x0 + w * i + 0.012, y - 0.004 + (i % 2) * 0.008, h0, x0 + w * (i + 1) - 0.012, y + 0.002 + (i % 2) * 0.008, h1, s, { faces: "NS" }); }

// ── 식당 ────────────────────────────────────────────────────

const RED = "#A8261C", GRANITE = skin("#3B3A39", "stone", { gloss: 0.5 }), WOODEN = wood("#7A4E2C", 0.45);
// 한 줄이 한 가지 꾸밈이다. low는 벽 아래의 판, lamp는 등, food는 상에 오르는 것, front는 유리 앞에 두는 것
const DINERS = {
  korean: [
    { floor: tile("#BDB4A3"), wall: "#EEE6D6", low: "#9A7148", accent: "#E6DAC2", table: "#C39B69", chair: "#8E6A46", lamp: "panel", food: ["stew", "stew", "share"], menu: "mHan", poster: "pStew", apron: "#7A2E2A", cloth_: "#7A2E2A", strips: true },
    { floor: plank("#8E6B4A"), wall: "#F1ECE2", low: "#6B4A30", accent: "#D9C7A6", table: "#A87A4C", chair: "#5E4129", lamp: "cone", shade: "#2E2A26", food: ["share", "stew"], menu: "mHan", poster: "pStew", apron: "#3E4A3A", cloth_: "#3E4A3A", strips: true },
    { floor: tile("#CFC9BC", 0.45), wall: "#F4F1E8", low: "#B98F5C", accent: "#EFE3C8", table: "#D9BC8C", chair: "#A98254", lamp: "panel", food: ["stew", "noodle"], menu: "mHan", poster: "pStew", apron: "#2F5A4A", cloth_: "#2F5A4A" },
  ],
  noodle: [
    { floor: tile("#C6BEAE"), wall: "#F2ECDD", low: "#A87E50", accent: "#EADCBE", table: "#CBA672", chair: "#8E6A46", lamp: "panel", food: ["noodle"], menu: "mMyeon", poster: "pNoodle", apron: "#5A3A24", cloth_: "#5A3A24", strips: true },
    { floor: plank("#A98458"), wall: "#EFE7D6", low: "#7E5836", accent: "#D8C6A2", table: "#B88B58", chair: "#6B4A2F", lamp: "cone", shade: "#C9A46A", food: ["noodle"], menu: "mMyeon", poster: "pNoodle", apron: "#24406E", cloth_: "#24406E" },
  ],
  grill: [
    { floor: skin("#57524C", "stone", { gloss: 0.35 }), wall: "#8A5A42", brick: true, low: "", accent: "#3A302A", seat: "#8C2A22", top: GRANITE, lamp: "spot", food: ["grill"], menu: "mGogi", poster: "pMeat", apron: "#1D1E22", cloth_: "#8C2A22" },
    { floor: tile("#7C766D", 0.45), wall: "#D8CDBA", low: "#5B4230", accent: "#C9B28E", seat: "#2B2A28", top: WOODEN, lamp: "spot", food: ["grill"], menu: "mGogi", poster: "pMeat", apron: "#7A2E2A", cloth_: "#2A2624", strips: true },
  ],
  snack: [
    { floor: tile("#D9D3C6", 0.3), wall: "#F7F1E2", low: "#E0A93A", accent: "#F4E3B4", table: "#EADBB8", chair: "#C5301A", lamp: "panel", food: ["snack", "snack", "noodle"], menu: "mBunsik", poster: "pSnack", apron: "#C5301A", cloth_: "#C5301A", front: "snack", small: true, metal: true },
    { floor: tile("#C9CFCB", 0.3), wall: "#F3F4EE", low: "#6FA08A", accent: "#DDE9DF", table: "#E9E4D6", chair: "#4E7F6A", lamp: "panel", food: ["snack", "noodle"], menu: "mBunsik", poster: "pSnack", apron: "#E3A72B", cloth_: "#4E7F6A", front: "snack", small: true, metal: true },
  ],
  japan: [
    { floor: skin("#6E6963", "stone", { gloss: 0.3 }), wall: "#E9E0CE", low: "#B08A5C", accent: "#C9A878", table: "#C9A270", chair: "#9A7448", lamp: "lantern", shade: "#F3E3C2", food: ["sushi", "noodle"], menu: "mIlsik", poster: "pSushi", apron: "#1F2C44", cloth_: "#1F2C44", bar: "#C9A270" },
    { floor: plank("#5E4632"), wall: "#D9CDB8", low: "#4A3524", accent: "#3A2C20", table: "#8E6540", chair: "#4E3826", lamp: "cone", shade: "#1E1C1A", food: ["sushi"], menu: "mIlsik", poster: "pSushi", apron: "#23211F", cloth_: "#7A2320", bar: "#A5794C" },
  ],
  china: [
    { floor: tile("#A7A096", 0.45), wall: "#EFE3CC", low: "#7A1F18", accent: "#8E231A", table: "#5A3020", chair: "#5A2018", seat: RED, soft: true, lamp: "lantern", shade: "#D8301E", food: ["china"], menu: "mJungsik", poster: "pChina", apron: "#ECE8DE", cloth_: RED },
    { floor: tile("#C9C1B3"), wall: "#F3ECDC", low: "#A8432C", accent: "#C24A30", table: "#A8703E", chair: "#6B2E1E", seat: "#2E2A28", soft: true, lamp: "panel", food: ["china", "noodle"], menu: "mJungsik", poster: "pChina", apron: "#1D1E22", cloth_: "#A8261C" },
  ],
  west: [
    { floor: plank("#7A5A3E"), wall: "#EFEAE0", low: "#3E4A42", accent: "#2E3A34", table: "#8E6540", chair: "#4A3424", seat: "#6E4630", soft: true, lamp: "globe", cloth: "#F3F0E8", food: ["west"], menu: "mYangsik", poster: "pPasta", apron: "#1D1E22", cloth_: "#2E3A34", wine: true },
    { floor: skin("#C9C4BA", "stone", { gloss: 0.35 }), wall: "#F4F1EA", low: "", accent: "#C98E6A", table: "#C9A878", chair: "#B08A5C", lamp: "cone", shade: "#C9785A", food: ["west"], menu: "mYangsik", poster: "pPasta", apron: "#6B4A34", cloth_: "#C9785A", green: true },
  ],
  asia: [{ floor: tile("#C98E66", 0.3), wall: "#F1E9D6", low: "#4E7A62", accent: "#E3B24A", table: "#B8894F", chair: "#7A5432", lamp: "cone", shade: "#C9A46A", food: ["noodle"], menu: "mMyeon", poster: "pNoodle", apron: "#4E7A62", cloth_: "#E3B24A", green: true }],
  raw: [{ floor: tile("#8FA3A8", 0.3), wall: "#EAF0F0", low: "#2E6E8C", accent: "#D3E3E8", table: "#C9B08A", chair: "#2E5C74", seat: "#2E5C74", soft: true, lamp: "panel", food: ["raw"], menu: "mHoe", poster: "pSushi", apron: "#1F3F54", cloth_: "#2E6E8C", front: "tank", strips: true }],
  beer: [
    { floor: plank("#5A4230"), wall: "#7A4A34", brick: true, low: "", accent: "#2C2420", table: "#7A5232", chair: "#2E2A28", metal: true, lamp: "cone", shade: "#1E1C1A", food: ["beer"], menu: "mChicken", poster: "pChicken", apron: "#1D1E22", cloth_: "#C8872A", bar: "#5E3F26", dim: 0.8 },
    { floor: tile("#8E887E"), wall: "#EFE4CC", low: "#A85A2A", accent: "#E3A72B", table: "#B8854E", chair: "#6E4A2C", lamp: "globe", food: ["beer"], menu: "mChicken", poster: "pChicken", apron: "#C5301A", cloth_: "#C5301A" },
  ],
  pub: [
    { floor: plank("#46342A"), wall: "#5A4436", low: "#33261E", accent: "#241C18", table: "#6B4A30", chair: "#2B2320", seat: "#6E2A24", soft: true, lamp: "cone", shade: "#8E6A2E", food: ["beer", "raw"], menu: "mSul", poster: "pChicken", apron: "#1D1E22", cloth_: "#6E2A24", bar: "#6B4A30", dim: 0.75 },
    { floor: skin("#55514C", "stone", { gloss: 0.3 }), wall: "#D9C9AC", low: "#5E4630", accent: "#4A3828", table: "#8E6A46", chair: "#4E3826", lamp: "lantern", shade: "#E8B25A", food: ["raw", "share"], menu: "mSul", poster: "pStew", apron: "#24302C", cloth_: "#24406E", bar: "#8E6A46", dim: 0.8 },
  ],
  burger: [
    { floor: tile("#C9C4BA"), wall: "#F3EEE2", low: "#A8281C", accent: "#2A2624", table: "#D2AE7C", chair: "#B08A5C", seat: "#A8281C", soft: true, lamp: "panel", food: ["burger"], menu: "mBurger", poster: "pBurger", apron: "#A8281C", cloth_: "#2A2624", small: true, order: true },
    { floor: skin("#A39D93", "stone", { gloss: 0.4 }), wall: "#E9E4D8", low: "#2F5A44", accent: "#23302A", table: "#B8894F", chair: "#4A3424", seat: "#D99A2E", soft: true, lamp: "cone", shade: "#D99A2E", food: ["burger"], menu: "mBurger", poster: "pBurger", apron: "#23302A", cloth_: "#2F5A44", small: true, order: true },
  ],
  pizza: [{ floor: tile("#C7BFB2", 0.45), wall: "#F3EBDD", low: "#8E2A1E", accent: "#2E5A40", table: "#B07A48", chair: "#5E3A26", lamp: "cone", shade: "#A8261C", food: ["pizza"], menu: "mPizza", poster: "pPizza", apron: "#A8261C", cloth_: "#2E5A40", small: true }],
};

function snackFront(n, long, luck) { // 길을 보고 놓인 분식 매대: 떡볶이, 어묵, 튀김. 파는 사람이 +y 쪽에 선다
  const a = -long / 2, b = long / 2;
  n.box(a, 0, 0, b, 0.62, 0.84, steel, { faces: "NSEW", step: 0.7 }); n.box(a - 0.01, -0.01, 0.84, b + 0.01, 0.63, 0.87, steel, { faces: "NSEWT" });
  const pit = (x0, x1, hex, run) => { n.box(x0, 0.06, 0.87, x1, 0.56, 0.93, steel, { faces: "NSEW" }); n.box(x0 + 0.015, 0.075, 0.87, x1 - 0.015, 0.545, 0.9, skin(hex, "stone", { gloss: 0.6 }), { faces: "T" }); run?.(x0 + 0.05, x1 - 0.05); }, w = (long - 0.12) / 3, x = (i) => a + 0.04 + i * (w + 0.02);
  pit(x(0), x(0) + w, "#B5240F", (p, q) => { for (let i = 0; i < 26; i++) { const u = p + luck() * (q - p), v = 0.12 + luck() * 0.38, t = luck() * 3.1; n.rod([u - Math.cos(t) * 0.035, v - Math.sin(t) * 0.035, 0.905], [u + Math.cos(t) * 0.035, v + Math.sin(t) * 0.035, 0.908], 0.012, plain(i % 4 ? "#D8492C" : "#E9B28C", 0.6), { n: 5 }); } });
  pit(x(1), x(1) + w, "#B88A4A", (p, q) => { for (let u = p; u < q; u += 0.045) { const v = 0.14 + luck() * 0.1; n.rod([u, v, 0.9], [u + 0.01, v + 0.3, 1.02], 0.004, wood("#D9BC8C"), { n: 4 }); n.box(u - 0.016, v + 0.02, 0.895, u + 0.016, v + 0.16, 0.915, plain("#D9A566", 0.4)); } });
  pit(x(2), x(2) + w, "#8E8A82", (p, q) => { for (let i = 0; i < 22; i++) { const u = p + (i % 5) * ((q - p) / 4.4), v = 0.12 + Math.floor(i / 5) * 0.085 + luck() * 0.02; n.put(u, v, 0.89 + (i % 3) * 0.02, luck() * 60 - 30, () => n.soft(-0.045, -0.02, 0, 0.045, 0.02, 0.035, 0.014, skin(pick(luck, ["#D9952E", "#C97F22", "#E0A84A"]), "stone", { gloss: 0.3 }), { n: 1 })); } });
  n.lamp(0, 0.32, 1.95, { wide: long * 0.7, deep: 0.1, power: 0.55, warm: 0.7, show: false }); n.hide(a, 0, 0, b, 0.62, 0.87); n.stop(box4(a, 0, b, 0.62), 0.9);
}
function tank(n, long, luck) { // 횟집의 수조 두 단. 앞이 -y(길 쪽)
  const a = -long / 2, b = long / 2;
  for (const h of [0.35, 1.0]) {
    n.box(a, 0, h - 0.05, b, 0.5, h, steel, { faces: "NSEWTB" }); n.sheet([a + 0.02, 0.48, h], [b - 0.02, 0.48, h], [b - 0.02, 0.48, h + 0.5], [a + 0.02, 0.48, h + 0.5], skin("#2E86A6", "stone", { emit: 0.45, gloss: 0.6 })); n.box(a, 0.48, h, b, 0.5, h + 0.52, plain("#3A5C68"), { faces: "N" }); n.box(a + 0.01, 0.01, h, b - 0.01, 0.48, h + 0.02, skin("#8FA3A0", "dots"), { faces: "T" });
    for (const x of [a, b - 0.02]) { for (const y of [0, 0.48]) n.box(x, y, h, x + 0.02, y + 0.02, h + 0.54, steel, { faces: "NSEW" }); n.box(x + 0.006, 0.02, h, x + 0.014, 0.48, h + 0.5, skin("#5FA3B8", "plain", { emit: 0.3, gloss: 0.8 }), { faces: "EW" }); } n.box(a, 0, h + 0.5, b, 0.02, h + 0.54, steel, { faces: "NSTB" }); n.box(a + 0.05, 0.2, h + 0.52, b - 0.05, 0.26, h + 0.535, glow("#E6F6FF"), { faces: "B" }); n.lamp(0, 0.2, h + 0.5, { wide: long * 0.8, deep: 0.05, power: 0.25, warm: 0, show: false });
    for (let i = 0; i < 7; i++) { const u = a + 0.16 + luck() * (long - 0.32), v = 0.12 + luck() * 0.28, z = h + 0.07 + luck() * 0.34, s = plain(pick(luck, ["#4A5458", "#6E7A78", "#8C6A54", "#39454A"]), 0.6); n.put(u, v, z, (luck() < 0.5 ? 0 : 180) + luck() * 50 - 25, () => { // 몸통은 앞이 뭉툭하고 뒤로 가늘어진다
      n.rod([-0.12, 0, 0], [-0.085, 0, 0.002], 0.008, s, { r2: 0.03, n: 7, cap: false }); n.rod([-0.085, 0, 0.002], [-0.02, 0, 0.004], 0.03, s, { r2: 0.037, n: 7, cap: false }); n.rod([-0.02, 0, 0.004], [0.1, 0, 0], 0.037, s, { r2: 0.007, n: 7, cap: false });
      for (const [a_, b_, c_] of [[[0.09, 0, 0], [0.15, 0, 0.04], [0.13, 0, 0]], [[0.09, 0, 0], [0.13, 0, 0], [0.15, 0, -0.04]], [[-0.05, 0, 0.034], [0.0, 0, 0.065], [0.04, 0, 0.022]]]) for (const [p, q, t, k] of [[a_, b_, c_, 1], [a_, c_, b_, -1]]) n.heap.face(...[p, q, t].map((v_) => n.dot(v_, [0, k, 0], 0, 0, s)));
    }); }
  }
  for (const x of [a + 0.02, b - 0.05]) for (const y of [0.02, 0.45]) n.box(x, y, 0, x + 0.03, y + 0.03, 0.31, steel, { faces: "NSEW" });
  n.stop(box4(a, 0, b, 0.5), 1.5);
}
function kiosk(n) { // 서서 주문하는 화면. 등이 y=0
  n.box(-0.26, 0, 0, 0.26, 0.34, 0.03, dark, { faces: "NSEWT" }); n.box(-0.24, 0.04, 0.03, 0.24, 0.16, 1.78, plain("#E9E7E1", 0.5), { faces: "NEWT" }); n.box(-0.215, 0.16, 0.78, 0.215, 0.168, 1.74, black, { faces: "NEWTB" }); print(n, "pBurger", 0, 0.17, 1.2, 0.4, { emit: 0.7, gloss: 0.4 }); print(n, "till", 0, 0.17, 0.86, 0.4, { emit: 0.7, gloss: 0.4 });
  n.box(0.08, 0.16, 0.6, 0.2, 0.24, 0.72, plain("#22252A", 0.5)); n.hide(-0.24, 0.04, 0, 0.24, 0.16, 1.78); n.stop(box4(-0.26, 0, 0.26, 0.34), 1.78);
}
function deskTill(n, k, luck) { // 문 옆의 작은 계산대. 벽이 y=0
  n.box(-0.42, 0.3, 0, 0.42, 0.72, 0.96, wood(k.low || k.table, 0.35), { faces: "NSEW" }); n.box(-0.45, 0.27, 0.96, 0.45, 0.75, 0.99, wood(tint(k.table, -0.1), 0.45), { faces: "NSEWTB" });
  n.box(-0.2, 0.44, 1.05, 0.14, 0.46, 1.29, black); n.put(-0.03, 0.439, 0, 180, () => print(n, "till", 0, 0, 1.06, 0.31, { emit: 0.8 })); n.rod([-0.03, 0.47, 0.99], [-0.03, 0.47, 1.1], 0.015, dark, { n: 5 });
  n.box(0.2, 0.5, 0.99, 0.29, 0.66, 1.05, plain("#22252A", 0.5)); dish(n, 0.34, 0.6, 0.99, 0.045, "#E9DFC8", { tall: 0.03 }); trailing(n, -0.32, 0.6, 0.99, luck()); n.hide(-0.42, 0.3, 0, 0.42, 0.72, 0.96); n.stop(box4(-0.45, 0.27, 0.45, 0.75), 1);
}

export function diner(n, room) {
  const { W, D: deep, C, luck, door, far, near, style } = room, k = { ...pick(luck, DINERS[style]) }, wall = skin(k.wall, k.brick ? "brick" : "paper", { size: 0.2 }), back = deep - 1.6, inside = tile("#E4E7E5", 0.15, 0.5);
  k.table ||= "#7A4E2C"; k.chair ||= "#5E4129"; k.seat ||= k.chair;
  const at = (v) => (far ? W - v : v), X = (s) => (s ? W + 0.1 : -0.1), turnFar = far ? 90 : -90, turnNear = -turnFar, span = (a, b) => [Math.min(at(a), at(b)), Math.max(at(a), at(b))], bright = k.dim || 1;
  shell(n, room, { floor: k.floor, wall, back: inside, roof: k.dim ? "#3A3430" : "#EFECE4", skirt: k.low ? "" : "#3A332C" });
  if (k.low) { const s = wood(k.low, 0.3); n.box(-0.1, 0.02, 0, -0.078, back, 0.98, s, { faces: "ET", step: 0.6 }); n.box(W + 0.078, 0.02, 0, W + 0.1, back, 0.98, s, { faces: "WT", step: 0.6 }); }

  // 주방: 칸막이에 트인 배식구와 문, 냉장고
  const bar = k.bar && W > 2.8, chill = W > 3.5 && !bar, open = hold(W - (chill ? 2.5 : 1.55), 1.05, 3), [p0, p1] = span(0.25, 0.25 + open), [d0, d1] = span(0.42 + open, 1.12 + open), mid = (p0 + p1) / 2;
  divider(n, W, C, back, k.brick || k.dim ? skin(k.accent, "paper") : skin(k.accent, style === "japan" ? "ribs" : "paper", { gloss: 0.1 }), inside, [[p0, p1, 1.0, bar ? 2.15 : 1.98], [d0, d1, 0, 2.08]]);
  n.put(W / 2, deep, 0, 180, () => { kitchen(n, W - 0.3, luck); if (bar) { n.box(-W * 0.34, 0.66, 1.0, W * 0.34, 0.68, 1.7, wood(tint(k.bar, -0.4)), { faces: "NEWTB" }); for (const h of [1.05, 1.38]) { n.box(-W * 0.34, 0.66, h - 0.02, W * 0.34, 0.86, h, wood(k.bar)); n.box(-W * 0.33, 0.68, h + 0.31, W * 0.33, 0.69, h + 0.318, glow("#FFD9A0"), { faces: "NB" }); bottles(n, -W * 0.33, W * 0.33, 0.77, h, luck, ["#2E5A40", "#3A2014", "#C9A24A", "#E9E4DA", "#6A2A20", "#26364A"], { tall: 0.25, r: 0.032, pump: false }); } } });
  n.lamp(W / 2, back + 0.85, C - 0.02, { wide: Math.min(1.2, W * 0.4), deep: 0.2, power: 0.7, warm: 0.15 });
  const top = bar ? wood(k.bar, 0.5) : steel, lip = bar ? 0.42 : 0.2;
  n.box(p0 - 0.04, back - lip, 1.0, p1 + 0.04, back + 0.34, 1.04, top, { faces: "NSEWTB" }); n.hide(p0, back - lip, 1.0, p1, back + 0.34, 1.04); if (k.low) n.box(-0.1, back - 0.014, 0, W + 0.1, back, 0.98, wood(k.low, 0.3), { faces: "S", step: 0.6 });
  const stove = mid + (luck() - 0.5) * open * 0.4; pan(n, stove - 0.03, back + 0.2, 1.04, 0.13, pick(luck, ["#B5522A", "#D9B26A", "#C24A22"]));
  who(n, "cook", stove, back + 0.62, [stove, 0], { focus: [stove, back + 0.2, 1.13], apron: k.apron });
  for (let i = 0, x = p0 + 0.12; x < p1 - 0.1; x += 0.2, i++) if (Math.abs(x - stove) > 0.3 && luck() < 0.7) { if (i % 2) for (let j = 0; j < 4; j++) n.lathe(x, back + 0.12, [[0.045, 1.04 + j * 0.022], [0.08, 1.075 + j * 0.022], [0.075, 1.075 + j * 0.022]], j % 2 ? steel : ceramic, { n: 9 }); else dish(n, x, back - 0.02, 1.04, 0.07, pick(luck, SIDES), { tall: 0.05, heap: 0.02 }); }
  if (k.order) { const x = mid + (stove > mid ? -1 : 1) * open * 0.3; n.put(x, back - 0.02, 1.04, 180, () => { n.rod([0, -0.06, 0], [0, -0.06, 0.12], 0.018, dark, { n: 6 }); n.box(-0.15, -0.07, 0.1, 0.15, -0.05, 0.31, black); }); who(n, "order", x, back + 0.58, [x, 0], { focus: [x, back + 0.1, 1.12], apron: k.apron }); if (luck() < 0.7) who(n, "pay", x + 0.1, back - 0.78, [x, back], { focus: [x + 0.12, back - 0.1, 1.12] }); }
  noren(n, d0 + 0.02, d1 - 0.02, back - 0.02, 1.3, 2.05, k.cloth_, 3); if (bar) noren(n, p0, p1, back - 0.03, 1.86, 2.14, k.cloth_, Math.round(open / 0.42));
  n.put(mid, back, 0, 180, () => { const wide = Math.min(open + 0.2, 2.5), h = bar ? 2.17 : 2.02; n.box(-wide / 2 - 0.03, 0, h - 0.03, wide / 2 + 0.03, 0.05, h + (wide * 96) / 512 + 0.03, plain("#2A2624", 0.3), { faces: "NEWTB" }); print(n, k.menu, 0, 0.052, h, wide, { emit: 0.42 }); });
  if (chill) n.put(at(W - 0.42), back, 0, 180, () => cooler(n, 0.74, luck, k.low || "#7A2E2A"));

  // 유리 앞: 분식 매대나 수조, 음식 사진
  let from = 1.02; const glass = door[0] > W - door[1] ? [0.1, door[0] - 0.15] : [door[1] + 0.15, W - 0.1], room_ = glass[1] - glass[0];
  if (k.front && room_ > 1.25) {
    const long = Math.min(room_, k.front === "tank" ? 1.7 : 1.75), x = far === glass[0] > W / 2 || glass[1] > W - 0.2 ? glass[1] - long / 2 : glass[0] + long / 2;
    n.put(x, 0.22, 0, 0, () => (k.front === "tank" ? tank(n, long, luck) : snackFront(n, long, luck))); from = k.front === "tank" ? 1.75 : 2.45;
    if (k.front === "snack") who(n, "cook", x - 0.25, 1.24, [x - 0.25, 0], { focus: [x - 0.3, 0.72, 0.98], apron: k.apron });
  } else if (room_ > 1.5) n.put(glass[1] > W - 0.2 ? W - 0.36 : 0.36, 0.035, 0, 180, () => print(n, k.poster, 0, 0, 1.05, 0.46, { emit: 0.12 }));

  // 식탁: 문에서 먼 벽을 따라, 넓으면 통로 건너에도
  const cols = [[1.0, 1]], small = k.small || W < 2.75, fire = k.food[0] === "grill", to = back - (bar ? 1.65 : 0.72), lane = W - 1.95;
  if (small) cols[0] = [0.88, 1]; if (W > (k.order ? 5.6 : 4.85)) cols.push([W - (k.order ? 1.9 : 1.0), 1]); if (W > 7.6) cols.push([W / 2, 1]); if (W <= 4.85 && W > 4.1 && !fire && !k.order) cols.push([W - 0.42, 0]);
  const pitch = fire ? 1.85 : small ? 1.12 : 1.52, long = small ? 0.72 : 1.12, blocked = (x, y, r) => y - 0.75 < 1.45 && x + r > door[0] - 0.12 && x - r < door[1] + 0.12, lit = [];
  let guests = W > 5.4 ? 9 : W > 3.8 ? 6 : 4, first = true;
  for (const [v, face] of cols) for (let y = from + (fire ? 0.05 : small ? -0.25 : 0); y < to + 0.01; y += pitch) {
    const x = at(v); if (blocked(x, y, face ? 0.75 : 0.35)) continue;
    const party = first ? (small ? 2 : 3) : luck() < 0.62 ? (small || !face ? 1 + (luck() < 0.7) : pick(luck, [2, 2, 3, 4])) : 0, sit = Math.min(party, guests); guests -= sit; first = false; lit.push([x, y]);
    n.put(x, y, 0, face ? (luck() < 0.5 ? 180 : 0) : 90, () => (fire ? grill(n, k, luck, { guests: sit, C }) : table(n, k, luck, { long: face ? long : 0.66, guests: sit, food: pick(luck, k.food) })));
  }
  if (bar) for (let i = 0, many = Math.floor(open / 0.62), sat = 0; i < many; i++) { const x = p0 + (open * (i + 0.5)) / many; n.put(x, back - 0.86, 0, 0, () => stool(n, k.seat)); if (sat < 2 && guests > 0 && luck() < 0.5) { sat++; guests--; if (style === "beer" || style === "pub") mug(n, x + 0.1, back - 0.25, 1.04); dish(n, x, back - 0.28, 1.04, 0.07, pick(luck, SIDES), { tall: 0.03 }); who(n, "eat", x, back - 0.88, [x, back], { seat: 0.67, focus: [x, back - 0.28, 1.12] }); } }

  // 나르는 사람: 통로를 오간다
  const way = W > 4.85 ? at((W > 7.6 ? 1.0 + W / 2 : W) / 2) : at(Math.min(W - 0.32, (small ? 1.72 : 1.95) + Math.max(0.3, lane - (cols.length > 1 ? 0.75 : 0)) / 2)), end = back - (bar ? 1.35 : 0.55);
  if (W > 2.6) who(n, "serve", way, 2.3, [at(1), 2.3], { path: [[way, 2.3, at(1), 2.4], [way, end, mid, back + 0.5], [way, Math.min(end - 0.4, 3.3), at(1), Math.min(end, 3.4)], [way, end, mid, back + 0.5]], apron: k.apron });

  // 벽: 세로 차림표와 사진, 시계, 텔레비전, 술 선반
  n.put(X(far), 0, 0, turnFar, () => {
    const s = far ? 1 : -1, u = (y) => s * y; // 벽을 마주 보면 옆자리가 뒤집힌다
    if (k.strips) print(n, "strips", u(1.75), 0.012, 1.28, 1.25); else { print(n, k.poster, u(1.35), 0.014, 1.22, 0.42, { frame: "#3A332C" }); D.picture(n, 0.42, 0.52, 1.24, luck()); }
    if (k.wine) { for (const h of [1.25, 1.6, 1.95]) n.put(u(2.9), 0, 0, 0, () => { n.box(-0.7, 0, h, 0.7, 0.2, h + 0.022, wood("#5A4230"), { faces: "NEWTB" }); bottles(n, -0.68, 0.68, 0.1, h + 0.022, luck, ["#241418", "#2E3A24", "#3A1420", "#C9B27A"], { tall: 0.29, r: 0.034, pump: false }); }); n.lamp(u(2.9), 0.3, 2.2, { wide: 1.2, deep: 0.05, power: 0.3, warm: 0.9, show: false }); }
    else { print(n, k.poster, u(3.05), 0.014, 1.22, 0.42, { frame: "#3A332C" }); n.put(u(back - 0.5), 0, 0, 0, () => wallClock(n, 1.95)); }
  });
  n.put(X(near), 0, 0, turnNear, () => {
    const s = far ? -1 : 1, u = (y) => s * y, clear = Math.abs(at(W) - (door[0] + door[1]) / 2) > 1.4 || door[1] - door[0] < 1;
    if (k.order && W > 3) n.put(u(2.2), 0, 0, 0, () => { for (const x of W > 3.8 ? [-0.32, 0.32] : [0]) n.put(x, 0, 0, 0, () => kiosk(n)); if (luck() < 0.8) who(n, "pay", W > 3.8 ? -0.32 : 0, 0.72, [W > 3.8 ? -0.32 : 0, 0], { focus: [W > 3.8 ? -0.26 : 0.06, 0.2, 1.3] }); });
    else if (W > 3.3 && W <= 4.1) n.put(u(2.55), 0, 0, 0, () => deskTill(n, k, luck));
    n.put(u(back - 1.0), 0, 0, 0, () => { n.box(-0.52, 0.03, 1.72, 0.52, 0.08, 2.31, black); n.sheet([0.505, 0.081, 1.735], [-0.505, 0.081, 1.735], [-0.505, 0.081, 2.295], [0.505, 0.081, 2.295], skin("#3A6E92", "art", { emit: 0.65, seed: luck() })); });
    if (clear) print(n, "calendar", u(1.7), 0.012, 1.3, 0.34);
  });
  if (k.green) { n.put(at(0.28), 0.32, 0, 0, () => D.plant(n, 1.5, luck())); n.put(at(W - 0.3), Math.max(2, to), 0, turnNear, () => D.plant(n, 1.3, luck())); }

  // 등
  if (k.lamp === "panel") panelLights(n, W, 0.5, back - 0.4, C, { cols: W > 4.6 ? 3 : 2, rows: 3, wide: 1.0, deep: 0.14, power: 0.85, warm: 0.4 });
  else {
    for (const [x, y] of lit.slice(0, 8)) if (!fire) pendant(n, x, y, C, k.lamp === "spot" ? "cone" : k.lamp, k.shade || "#2A2624", { power: 0.75 * bright });
    for (const y of [0.9, back - 1]) spotRail(n, 0.3, W - 0.3, y, C, Math.max(2, Math.round(W / 1.3)), { power: (fire ? 0.95 : 0.5) * bright, warm: 0.75 });
    if (fire) for (const x of [0.3, 0.7]) n.lamp(W * x, back / 2 + 0.2, C - 0.012, { wide: 0.9, deep: 0.12, power: 0.7, warm: 0.6 });
    if (bar) for (let i = 0; i < 3; i++) pendant(n, p0 + (open * (i + 0.5)) / 3, back - 0.35, C, style === "japan" ? "lantern" : "globe", k.shade || "#F3E3C2", { h: 1.9, power: 0.3 });
  }
  return k.dim ? 0.62 : 1; // 어둑한 집에서는 사람도 어둡게
}

// ── 카페와 빵집 ─────────────────────────────────────────────

const CAFES = [
  { floor: skin("#B9B4AB", "stone", { gloss: 0.4 }), wall: "#F1EEE7", accent: "#E3DACB", low: "#C9A67C", top: "#EDEAE3", chair: "#B98E5E", table: "#D2B084", seat: "#B7A58C", shade: "#F2EEE6", lamp: "globe", apron: "#8C7458", roof: "#F2F0EA", bench: "#CBBCA3" },
  { floor: skin("#8A8782", "stone", { gloss: 0.35 }), wall: "#CFCBC4", accent: "#2E2C2A", low: "#2B2927", top: "#8E8A84", chair: "#1F1E1D", table: "#3A3633", seat: "#4A3A2E", shade: "#1E1C1A", lamp: "cone", apron: "#1D1E22", roof: "#4A4745", bench: "#6E4A34" },
  { floor: plank("#A07A54"), wall: "#EDE5D6", accent: "#A8654A", brick: true, low: "#3F5546", top: "#D9C4A0", chair: "#6B4A2F", table: "#8E6540", seat: "#3F5546", shade: "#2E3F34", lamp: "cone", apron: "#3F5546", roof: "#EFE9DD", bench: "#3F5546" },
  { floor: skin("#E4DCD0", "dots", { gloss: 0.45, size: 0.6 }), wall: "#F7F1EA", accent: "#E8CFC2", low: "#E3BCAE", top: "#F5F0E8", chair: "#D9B08E", table: "#F1EAE0", seat: "#D99A8A", shade: "#E3BCAE", lamp: "globe", apron: "#C98272", roof: "#FAF6F0", bench: "#E3BCAE" },
];
function roundTable(n, hex, r = 0.31) { n.lathe(0, 0, [[0.2, 0], [0.2, 0.015], [0.025, 0.03], [0.022, 0.7]], dark, { n: 12 }); n.lathe(0, 0, [[r - 0.02, 0.7], [r, 0.71], [r, 0.735], [0, 0.735]], wood(hex, 0.45), { n: 22 }); n.hide(-r * 0.8, -r * 0.8, 0.7, r * 0.8, r * 0.8, 0.735); n.stop(box4(-0.25, -0.25, 0.25, 0.25), 0.74); }
function coffee(n, x, y, h, luck) { if (luck() < 0.5) { n.lathe(x, y, [[0.03, h], [0.041, h + 0.12], [0.041, h + 0.128], [0, h + 0.13]], plain("#4A2A18", 0.85), { n: 10 }); n.rod([x + 0.01, y, h + 0.12], [x + 0.022, y, h + 0.19], 0.004, plain("#1E1C1A"), { n: 4 }); } else { n.lathe(x, y, [[0.065, h], [0.075, h + 0.01], [0, h + 0.012]], ceramic, { n: 12 }); n.lathe(x, y, [[0.025, h + 0.012], [0.042, h + 0.065], [0.038, h + 0.065], [0, h + 0.055]], ceramic, { n: 11 }); n.lathe(x, y, [[0.036, h + 0.057], [0, h + 0.058]], plain("#B07A46", 0.4), { n: 11 }); } }
function cake(n, x, y, h, luck) { const [a, b] = pick(luck, [["#F6EFE2", "#E8C7C0"], ["#4A2A1C", "#6B3E28"], ["#F3E3B4", "#D9A03A"], ["#EFE6D8", "#8E2A34"], ["#C9D3A8", "#7E9A54"]]); n.box(x - 0.035, y - 0.06, h, x + 0.035, y + 0.06, h + 0.035, plain(a, 0.3)); n.box(x - 0.035, y - 0.06, h + 0.035, x + 0.035, y + 0.06, h + 0.045, plain(b, 0.3)); n.box(x - 0.035, y - 0.06, h + 0.045, x + 0.035, y + 0.06, h + 0.08, plain(a, 0.3)); n.lathe(x, y + 0.03, [[0.013, h + 0.08], [0.012, h + 0.098], [0, h + 0.104]], plain("#C5281E", 0.5), { n: 6 }); }
function showcase(n, wide, luck, fill) { // 불 켜진 유리 진열장. 손님 쪽이 +y
  const a = -wide / 2, b = wide / 2, f = plain("#2B2927", 0.5);
  n.box(a, 0, 0, b, 0.55, 0.5, plain("#EDEAE3", 0.35), { faces: "NSEW" }); n.box(a, 0, 1.24, b, 0.5, 1.28, plain("#EDEAE3", 0.45), { faces: "NSEWTB" }); n.sheet([b, 0.02, 0.5], [a, 0.02, 0.5], [a, 0.02, 1.24], [b, 0.02, 1.24], plain("#F6F2EA"));
  for (const x of [a, b - 0.018]) n.box(x, 0.5, 0.5, x + 0.018, 0.52, 1.28, f, { faces: "NSEW" }); n.box(a, 0.5, 1.2, b, 0.52, 1.28, f, { faces: "NSB" });
  for (const h of [0.52, 0.86]) { n.box(a + 0.01, 0.03, h - 0.012, b - 0.01, 0.48, h, plain("#D8E2E0", 0.7), { faces: "NTB" }); n.box(a + 0.03, 0.44, h + 0.325, b - 0.03, 0.46, h + 0.334, glow("#FFF3DC"), { faces: "SB" }); for (let x = a + 0.09, i = 0; x < b - 0.06; x += 0.105, i++) for (const y of [0.16, 0.34]) if (luck() < 0.88) fill(x, y, h, i); }
  n.lamp(0, 0.5, 1.18, { wide: wide * 0.8, deep: 0.1, power: 0.4, warm: 0.6, show: false }); n.hide(a, 0, 0, b, 0.55, 0.5); n.stop(box4(a, 0, b, 0.55), 1.28);
}
function espresso(n) { // 커피 기계: 손님 쪽(+y)에서는 등과 데운 잔이 보인다
  n.soft(-0.37, -0.2, 0.06, 0.37, 0.22, 0.42, 0.04, plain("#D3D6D6", 0.75)); n.box(-0.33, 0.221, 0.14, 0.33, 0.226, 0.34, plain("#23262A", 0.7), { faces: "N" }); for (const x of [-0.28, 0.28]) n.rod([x, 0.12, 0], [x, 0.12, 0.07], 0.022, dark, { n: 6 });
  n.box(-0.35, -0.42, 0.06, 0.35, -0.2, 0.09, steel); for (const x of [-0.18, 0.12]) { n.lathe(x, -0.28, [[0.034, 0.22], [0.034, 0.28]], steel, { n: 9 }); n.rod([x, -0.28, 0.24], [x, -0.42, 0.23], 0.012, black, { n: 5 }); }
  for (let i = 0; i < 14; i++) for (let j = 0; j < 2 - (i % 3 === 0); j++) n.lathe(-0.3 + (i % 7) * 0.1, -0.06 + Math.floor(i / 7) * 0.13, [[0.026, 0.42 + j * 0.05], [0.038, 0.475 + j * 0.05], [0, 0.476 + j * 0.05]], ceramic, { n: 8 });
}
function grinder(n) { n.box(-0.08, -0.12, 0, 0.08, 0.1, 0.3, plain("#26282B", 0.5)); n.lathe(0, 0, [[0.04, 0.3], [0.09, 0.42], [0.09, 0.5], [0.085, 0.51], [0, 0.515]], plain("#5A3A22", 0.7), { n: 10 }); }
// 주문대: 손님 쪽이 +y. 앞에 진열장이 끼어 있고 위에 기계와 계산 화면이 있다
function orderBar(n, long, k, luck, { machine = true, fill }) {
  const a = -long / 2, b = long / 2, show = Math.min(long * 0.42, 1.25), s = k.ribs === false ? wood(k.low) : skin(k.low, "ribs", { gloss: 0.25 });
  n.box(a + show, 0, 0, b, 0.6, 1.0, s, { faces: "NSEW" }); n.box(a + show - 0.02, -0.03, 1.0, b + 0.03, 0.64, 1.045, skin(k.top, "marble", { gloss: 0.6, size: 1.4 }), { faces: "NSEWTB" }); n.put(a + show / 2, 0.06, 0, 0, () => showcase(n, show, luck, fill));
  const till = a + show + Math.min(0.42, (long - show) * 0.28), press = b - 0.5;
  n.put(till, 0.28, 1.045, 0, () => { n.rod([0, 0, 0], [0, 0, 0.12], 0.02, dark, { n: 6 }); n.box(-0.16, -0.01, 0.1, 0.16, 0.01, 0.34, black); n.put(0, -0.011, 0, 180, () => print(n, "till", 0, 0, 0.11, 0.29, { emit: 0.8 })); n.box(0.22, 0.05, 0, 0.3, 0.2, 0.05, plain("#22252A", 0.5)); });
  if (machine && b - till > 1.25) { n.put(press, 0.26, 1.045, 0, () => espresso(n)); n.put(press - 0.52, 0.26, 1.045, 0, () => grinder(n)); }
  for (let i = 0; i < 3; i++) n.lathe(b - 0.06 - i * 0.0, 0.5 - i * 0.12, [[0.03, 1.045], [0.04, 1.25 + i * 0.05], [0, 1.252 + i * 0.05]], plain(i === 1 ? "#C9A67C" : "#F4F1EA"), { n: 9 }); // 포갠 종이컵
  n.hide(a + show, 0, 0, b, 0.6, 1.045); n.stop(box4(a, 0, b, 0.62), 1.05);
  return { till, press };
}
function backBar(n, long, k, luck, C) { // 뒷벽의 수납장과 선반, 그 위의 차림표
  n.box(-long / 2, 0, 0, long / 2, 0.5, 0.9, wood(k.low), { faces: "NEW" }); n.box(-long / 2, 0, 0.9, long / 2, 0.52, 0.93, skin(k.top, "marble", { gloss: 0.6, size: 1.4 }), { faces: "NEWT" });
  for (const h of [1.28, 1.62]) { n.box(-long / 2 + 0.1, 0, h, long / 2 - 0.1, 0.24, h + 0.025, wood(tint(k.table, -0.05)), { faces: "NEWTB" }); n.box(-long / 2 + 0.12, 0.2, h - 0.01, long / 2 - 0.12, 0.212, h, glow("#FFE9C6"), { faces: "NB" }); }
  bottles(n, -long / 2 + 0.15, 0, 0.12, 0.93, luck, ["#8A4A1E", "#C9A24A", "#5A2A18", "#E9E4DA", "#7E2A20"], { tall: 0.28, r: 0.034, pump: true }); for (let x = 0.12; x < long / 2 - 0.2; x += 0.16) n.lathe(x, 0.2, [[0.05, 0.93], [0.05, 1.08], [0.045, 1.1], [0, 1.1]], plain(pick(luck, ["#5A3A22", "#EDE6D8", "#3A2416"]), 0.5), { n: 9 });
  for (let x = -long / 2 + 0.2; x < long / 2 - 0.15; x += 0.1) if (luck() < 0.85) for (let j = 0; j < 2; j++) n.lathe(x, 0.12, [[0.026, 1.305 + j * 0.05], [0.04, 1.36 + j * 0.05], [0, 1.361 + j * 0.05]], j ? ceramic : plain(pick(luck, ["#F3F0E8", "#D9C4A0", "#8FA593"]), 0.5), { n: 8 });
  for (let x = -long / 2 + 0.25; x < long / 2 - 0.2; x += 0.42) if (luck() < 0.5) trailing(n, x, 0.12, 1.645, luck()); else for (let j = 0; j < 3; j++) n.box(x + j * 0.09 - 0.04, 0.06, 1.645, x + j * 0.09 + 0.035, 0.17, 1.85, skin(pick(luck, ["#5A3A22", "#2B2927", "#D9C4A0", k.apron]), "pack", { gloss: 0.2, seed: 0.4 }), { faces: "NEWT" });
  const wide = Math.min(long - 0.2, 2.6); n.box(-wide / 2 - 0.03, 0.02, 2.0 - 0.02, wide / 2 + 0.03, 0.05, 2.0 + wide / 4 + 0.02, plain("#1E1C1A", 0.3), { faces: "NEWTB" }); print(n, "mCafe", 0, 0.052, 2.0, wide, { emit: 0.45 }); if (2.0 + wide / 4 > C) return;
  n.lamp(0, 0.45, 1.9, { wide: long * 0.7, deep: 0.1, power: 0.4, warm: 0.6, show: false });
}
function bench(n, long, k) { const c = skin(k.bench, "cloth"); n.box(-long / 2, 0, 0, long / 2, 0.5, 0.36, wood(k.table, 0.3), { faces: "NEW" }); n.soft(-long / 2, 0.06, 0.36, long / 2, 0.52, 0.46, 0.04, c); n.soft(-long / 2, 0.0, 0.52, long / 2, 0.12, 0.92, 0.05, c); n.hide(-long / 2, 0, 0, long / 2, 0.5, 0.45); n.stop(box4(-long / 2, 0, long / 2, 0.5), 0.9); }
function laptop(n, x, y, h) { n.box(x - 0.15, y - 0.1, h, x + 0.15, y + 0.11, h + 0.014, plain("#B9BDBF", 0.6)); n.sheet([x + 0.15, y + 0.11, h + 0.014], [x - 0.15, y + 0.11, h + 0.014], [x - 0.15, y + 0.17, h + 0.21], [x + 0.15, y + 0.17, h + 0.21], plain("#C6CACC", 0.6)); n.sheet([x - 0.145, y + 0.105, h + 0.02], [x + 0.145, y + 0.105, h + 0.02], [x + 0.145, y + 0.164, h + 0.205], [x - 0.145, y + 0.164, h + 0.205], skin("#C9DCEB", "plain", { emit: 0.6 })); } // 앉은 사람이 -y

export function cafe(n, room) {
  const { W, D: deep, C, luck, door, far, near } = room, k = pick(luck, CAFES), wall = skin(k.wall, "paper"), at = (v) => (far ? W - v : v), X = (s) => (s ? W + 0.1 : -0.1), turnFar = far ? 90 : -90, turnNear = -turnFar, s = far ? 1 : -1;
  shell(n, room, { floor: k.floor, wall, back: skin(k.accent, k.brick ? "brick" : "paper", { size: 0.2 }), roof: k.roof, skirt: tint(k.low, -0.1) });
  // 안쪽: 뒷벽의 선반과 주문대. 문 쪽 끝은 드나들게 비운다
  const long = Math.min(W - 0.62, 4.6), mid = at(long / 2 + 0.02), row_ = deep - 1.72;
  n.put(W / 2, deep, 0, 180, () => backBar(n, W - 0.1, k, luck, C));
  n.put(mid, row_, 0, 180, () => {
    const { till, press } = orderBar(n, long, k, luck, { fill: (x, y, h) => cake(n, x, y, h, luck) });
    who(n, "order", till, -0.32, [till, 2], { focus: [till, 0.2, 1.12], apron: k.apron });
    if (long > 2.2) who(n, "barista", press - 0.1, -0.42, [press - 0.1, 2], { focus: [press - 0.05, -0.08, 1.24], apron: k.apron });
    if (luck() < 0.75) who(n, "pay", till + 0.02, 1.08, [till, 0], { focus: [till + 0.2, 0.42, 1.12] });
  });
  // 벽을 따라 긴 의자와 작은 탁자
  const y0 = W < 3.2 && (far ? W - door[1] : door[0]) < 1.9 ? 1.02 : 0.42, run = row_ - 1.58 - y0, seats = Math.max(1, Math.floor(run / 0.98)); // 좁은 가게에서는 문짝이 도는 자리를 비운다
  n.put(X(far), y0 + run / 2, 0, turnFar, () => {
    bench(n, run, k); let left = W > 4 ? 5 : 3;
    for (let i = 0; i < seats; i++) {
      const x = -run / 2 + (run * (i + 0.5)) / seats, deskLike = luck() < 0.35, full = i === (s > 0 ? 0 : seats - 1) || luck() < 0.6;
      n.put(x, 0.86, 0, 0, () => { roundTable(n, k.table); if (full && left > 0) { coffee(n, 0.12, -0.08, 0.735, luck); if (deskLike) n.put(0, 0, 0, 0, () => laptop(n, -0.04, -0.06, 0.735)); else coffee(n, -0.1, 0.1, 0.735, luck); } });
      n.put(x, 1.62, 0, 180, () => { chair(n, { ...k, soft: k.lamp === "cone" }); if (full && !deskLike && left > 1 && W > 2.8) { left--; who(n, luck() < 0.5 ? "talk" : "sip", 0, 0.23, [0, 1], { seat: 0.46, focus: [0, 0.55, 0.85] }); } });
      if (full && left > 0) { left--; who(n, deskLike ? "laptop" : "sip", x, 0.3, [x, 1], { seat: 0.46, focus: [x, 0.75, 0.85] }); }
      D.picture && i % 2 === 0 && n.put(x + 0.49, 0, 0, 0, () => D.picture(n, 0.5, 0.62, 1.35, luck()));
      pendant(n, x, 0.86, C, k.lamp, k.shade, { h: 1.75, power: 0.5, warm: 0.75 });
    }
  });
  // 통로 건너: 넓으면 두 사람 자리, 좁으면 원두와 잔을 파는 선반
  const clear = (y) => y > 1.7 || Math.abs(at(W) - (door[0] + door[1]) / 2) > 1.5;
  if (W > 4.3) for (const y of [1.15, 2.55]) { if (!clear(y - 0.3) || y > row_ - 1.3) continue; n.put(at(W - 0.95), y, 0, 0, () => { roundTable(n, k.table, 0.34); const talk = luck() < 0.7; for (const e of [-1, 1]) n.put(e * 0.66, 0, 0, e * 90, () => { chair(n, k); if (talk) { who(n, e > 0 ? "talk" : "sip", 0, 0.23, [0, 1], { seat: 0.46, focus: [0, 0.5, 0.85] }); coffee(n, 0.05, 0.52, 0.735, luck); } }); pendant(n, 0, 0, C, k.lamp, k.shade, { h: 1.75, power: 0.5 }); }); }
  else if (W > 2.7) n.put(X(near), 2.35, 0, turnNear, () => { rack(n, 0.95, 1.5, luck, { deep: 0.28, rows: 4, hex: tint(k.table, 0.1), tall: [0.14, 0.24], wide: [0.1, 0.14], hues: ["#5A3A22", "#EDE6D8", "#2B2927", "#C9A67C", k.apron], strip: k.table }); trailing(n, 0.25, 0.14, 1.52, luck()); });
  n.put(X(near), 0, 0, turnNear, () => D.picture(n, 0.6, 0.8, 1.2, luck()));
  if (door[0] > 0.8 || door[1] < W - 0.8) n.put(door[0] + door[1] > W ? 0.32 : W - 0.32, 0.2, 0, 0, () => D.plant(n, 1.45, luck()));
  spotRail(n, 0.3, W - 0.3, row_ - 0.75, C, Math.max(3, Math.round(W / 0.9)), { power: 0.55, warm: 0.7 }); spotRail(n, 0.3, W - 0.3, 1.1, C, Math.max(2, Math.round(W / 1.2)), { power: 0.45, warm: 0.7 });
}

const CRUST = ["#C98A44", "#B8752E", "#D9A05A", "#A8642A", "#E0B878"];
const BREAD = [ // 빵 한 가지마다 모양 하나. x, y, h에 놓는다
  (n, x, y, h, hex) => { n.lathe(x, y, [[0.036, h], [0.045, h + 0.018], [0.034, h + 0.042], [0, h + 0.052]], plain(hex, 0.45), { n: 9 }); },
  (n, x, y, h, hex) => { n.soft(x - 0.032, y - 0.07, h, x + 0.032, y + 0.07, h + 0.05, 0.022, plain(hex, 0.35), { n: 1 }); for (const e of [-0.035, 0, 0.035]) n.box(x - 0.02, y + e - 0.004, h + 0.049, x + 0.02, y + e + 0.004, h + 0.053, plain(tint(hex, 0.4)), { faces: "NST" }); },
  (n, x, y, h, hex) => { let p = null; for (let i = 0; i <= 4; i++) { const a = -1.1 + i * 0.55, q = [x + Math.sin(a) * 0.05, y + Math.cos(a) * 0.05 - 0.03, h + 0.024]; if (p) n.rod(p, q, i === 1 || i === 4 ? 0.017 : 0.026, plain(hex, 0.5), { n: 6 }); p = q; } },
  (n, x, y, h, hex) => { n.lathe(x, y, [[0.045, h], [0.052, h + 0.02], [0.04, h + 0.035], [0, h + 0.036]], plain(hex, 0.4), { n: 9 }); n.lathe(x, y, [[0.03, h + 0.036], [0, h + 0.05]], plain("#F6EFE0", 0.4), { n: 8 }); },
];
function tray(n, x0, x1, y0, y1, h, luck, { basket = false } = {}) { // 한 가지 빵이 담긴 쟁반
  const kind = Math.floor(luck() * BREAD.length), hex = pick(luck, CRUST), e = 0.012;
  n.box(x0, y0, h, x1, y1, h + (basket ? 0.05 : 0.014), basket ? skin("#A9743A", "ribs") : plain("#C9CDCB", 0.6), { faces: "NSEW" + (basket ? "" : "T") }); if (basket) n.box(x0 + e, y0 + e, h, x1 - e, y1 - e, h + 0.02, plain("#EFE6D2"), { faces: "T" });
  const nx = Math.max(1, Math.floor((x1 - x0 - 0.04) / 0.108)), ny = Math.max(1, Math.floor((y1 - y0 - 0.02) / (kind === 1 ? 0.16 : 0.115)));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (luck() < 0.86) BREAD[kind](n, x0 + ((x1 - x0) * (i + 0.5)) / nx + (luck() - 0.5) * 0.012, y0 + ((y1 - y0) * (j + 0.5)) / ny, h + 0.016, tint(hex, (luck() - 0.5) * 0.14));
  n.box((x0 + x1) / 2 - 0.05, y1 - 0.004, h + 0.02, (x0 + x1) / 2 + 0.05, y1, h + 0.075, plain("#FBF8F0"), { faces: "NS" }); // 이름표
}
export function bakery(n, room) {
  const { W, D: deep, C, luck, door, far, near } = room, k = { ...pick(luck, [CAFES[0], CAFES[2], CAFES[3]]) }, at = (v) => (far ? W - v : v), X = (s) => (s ? W + 0.1 : -0.1), turnFar = far ? 90 : -90, turnNear = -turnFar;
  shell(n, room, { floor: k.floor, wall: skin(k.wall, "paper"), back: skin(k.accent, k.brick ? "brick" : "paper", { size: 0.2 }), roof: k.roof, skirt: tint(k.low, -0.1) });
  const long = Math.min(W - 0.62, 3.4), row_ = deep - 1.65, mid = at(long / 2 + 0.02);
  n.put(W / 2, deep, 0, 180, () => backBar(n, W - 0.1, k, luck, C));
  n.put(mid, row_, 0, 180, () => {
    const { till } = orderBar(n, long, k, luck, { machine: long > 2.6, fill: (x, y, h) => cake(n, x, y, h, luck) });
    who(n, "order", till, -0.32, [till, 2], { focus: [till, 0.2, 1.12], apron: k.apron }); if (long > 2.6) who(n, "barista", long / 2 - 0.55, -0.42, [long / 2 - 0.55, 2], { focus: [long / 2 - 0.55, -0.05, 1.22], apron: k.apron });
    if (luck() < 0.6) who(n, "pay", till + 0.02, 1.08, [till, 0], { focus: [till + 0.2, 0.42, 1.12] });
  });
  // 먼 벽: 빵이 담긴 나무 선반. 비스듬한 판마다 바구니가 놓인다
  const run = row_ - 1.35;
  n.put(X(far), 0.5 + run / 2, 0, turnFar, () => {
    const s = wood(k.table, 0.3); for (const x of [-run / 2, 0, run / 2 - 0.03]) n.box(x, 0, 0, x + 0.03, 0.46, 2.0, s, { faces: "NEW" }); n.sheet([run / 2, 0.01, 0.1], [-run / 2, 0.01, 0.1], [-run / 2, 0.01, 2.0], [run / 2, 0.01, 2.0], wood(tint(k.table, -0.2))); n.box(-run / 2, 0, 1.98, run / 2, 0.46, 2.02, s, { faces: "NEWTB" });
    for (const [h, d] of [[0.42, 0.46], [0.82, 0.44], [1.2, 0.4], [1.56, 0.36]]) { n.box(-run / 2, 0.02, h - 0.025, run / 2, d, h, s, { faces: "NTB" }); if (h > 0.5) n.box(-run / 2 + 0.03, d - 0.03, h - 0.034, run / 2 - 0.03, d - 0.015, h - 0.025, glow("#FFE3B8"), { faces: "NB" }); const many = Math.max(2, Math.round(run / 0.48)); for (let i = 0; i < many; i++) { const a = -run / 2 + 0.05 + ((run - 0.1) * i) / many; tray(n, a + 0.015, a + (run - 0.1) / many - 0.015, 0.07, d - 0.03, h, luck, { basket: h < 0.5 || h > 1.5 }); } }
    n.lamp(0, 0.55, 1.95, { wide: run * 0.8, deep: 0.1, power: 0.55, warm: 0.8, show: false }); n.hide(-run / 2, 0, 0, run / 2, 0.3, 2); n.stop(box4(-run / 2, 0, run / 2, 0.46), 2); print(n, "bread", 0, 0.012, 2.1, Math.min(1.5, run * 0.7), { emit: 0.2 });
  });
  // 가운데의 큰 빵 상
  const free = W - 0.46 - (W > 4.2 ? 0.95 : 0), cx = at(0.46 + 0.72 + 0.42), wide = hold(free - 1.55, 0.72, 1.5), ly = Math.min(1.9, run - 0.9), y0 = 1.25;
  if (W > 2.75) n.put(at(0.46 + 0.7 + wide / 2), y0 + ly / 2, 0, 0, () => {
    const s = wood(tint(k.table, -0.05), 0.35), a = wide / 2, b = ly / 2; n.box(-a, -b, 0.72, a, b, 0.77, s, { faces: "NSEWTB" }); for (const x of [-a + 0.03, a - 0.09]) for (const y of [-b + 0.03, b - 0.09]) n.box(x, y, 0, x + 0.06, y + 0.06, 0.72, s, { faces: "NSEW" }); n.box(-a + 0.05, -b + 0.05, 0.2, a - 0.05, b - 0.05, 0.23, s, { faces: "NSEWT" });
    const cols = Math.max(2, Math.round(wide / 0.42)), rows = Math.max(2, Math.round(ly / 0.42)); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x0 = -a + 0.03 + ((wide - 0.06) * i) / cols, v0 = -b + 0.03 + ((ly - 0.06) * j) / rows; tray(n, x0 + 0.012, x0 + (wide - 0.06) / cols - 0.012, v0 + 0.012, v0 + (ly - 0.06) / rows - 0.012, 0.77 + (rows > 2 && j === Math.floor(rows / 2) ? 0.12 : 0), luck, { basket: (i + j) % 3 === 0 }); }
    for (const y of [-b * 0.5, b * 0.5]) pendant(n, 0, y, C, k.lamp, k.shade, { h: 1.72, power: 0.7, warm: 0.85 }); n.hide(-a, -b, 0.7, a, b, 0.77); n.stop(box4(-a, -b, a, b), 0.8);
  });
  // 고르는 손님: 상 둘레를 돈다
  const lane = at(Math.min(W - 0.35, 0.46 + 0.7 + wide + 0.42)), look = at(0.46 + 0.7 + wide / 2), gap = at(0.46 + 0.36);
  if (W > 2.75) { who(n, "browse", lane, y0 + 0.4, [look, y0 + 0.4], { path: [[lane, y0 + 0.4, look, y0 + 0.4], [lane, y0 + ly - 0.2, look, y0 + ly - 0.3], [lane, y0 + ly * 0.5, look, y0 + ly * 0.5]] }); if (luck() < 0.75) who(n, "browse", gap, y0 + ly * 0.7, [at(0), y0 + ly * 0.7], { path: [[gap, y0 + ly * 0.7, at(0), y0 + ly * 0.7], [gap, y0 + 0.1, at(0), y0 + 0.1]] }); }
  else who(n, "browse", at(1.1), 1.6, [at(0), 1.6], { path: [[at(1.1), 1.6, at(0), 1.6], [at(1.1), row_ - 1.1, at(0), row_ - 1.1]] });
  n.put(X(near), 0, 0, turnNear, () => D.picture(n, 0.5, 0.66, 1.25, luck())); if (W > 3.2) n.put(X(near), 2.6, 0, turnNear, () => { n.box(-0.3, 0, 0, 0.3, 0.34, 0.86, wood(k.low), { faces: "NEWT" }); for (let i = 0; i < 6; i++) n.box(-0.24, 0.04, 0.87 + i * 0.012, 0.06, 0.28, 0.877 + i * 0.012, wood("#C9A67C"), { faces: "NEWT" }); for (let i = 0; i < 4; i++) n.rod([0.14 + i * 0.03, 0.1, 0.87], [0.15 + i * 0.03, 0.14, 1.06], 0.006, steel, { n: 4 }); }); // 쟁반과 집게
  spotRail(n, 0.3, W - 0.3, row_ - 0.7, C, Math.max(3, Math.round(W / 0.9)), { power: 0.55, warm: 0.75 }); spotRail(n, 0.3, W - 0.3, 0.95, C, Math.max(2, Math.round(W / 1.1)), { power: 0.55, warm: 0.75 });
}

// ── 약국 ────────────────────────────────────────────────────

const PILLS = ["#F4F6F5", "#E9EEF0", "#DCE9E2", "#2E8C6B", "#2A62B0", "#C8432F", "#E3A72B", "#F2EDE2", "#7FB4C9", "#D77A93"];
export function pharmacy(n, room) {
  const { W, D: deep, C, luck, door, far, near } = room, at = (v) => (far ? W - v : v), X = (s) => (s ? W + 0.1 : -0.1), turnFar = far ? 90 : -90, turnNear = -turnFar, tone = pick(luck, ["#2E8C6B", "#2A6FA8", "#3C9A84"]), wall = plain("#F2F4F3", 0.15), white = plain("#EEF0EF", 0.4), wide = W > 3.6;
  shell(n, room, { floor: skin(pick(luck, ["#D9D7D1", "#CFD4D3", "#C9B79C"]), "tile", { gloss: 0.5, size: 0.6 }), wall, roof: "#F6F6F4", skirt: tint(tone, 0.1) });
  panelLights(n, W, 0.45, deep - 0.45, C, { cols: W > 4.4 ? 3 : 2, rows: 4, wide: 1.0, deep: 0.16, power: 0.72, warm: 0.15 });
  const line = deep - 1.75, booth = W > 3.2 ? 1.25 : 0, bx = at(W - booth / 2 + 0.05), long = W - booth - 0.55, mid = at(long / 2 + 0.02);
  // 뒷벽: 작은 갑이 빼곡한 약장
  n.put(at((W - booth) / 2), deep, 0, 180, () => {
    const l = W - booth + 0.1, a = -l / 2, b = l / 2; n.box(a, 0, 0, b, 0.42, 0.9, white, { faces: "NEWT", step: 0.7 }); for (let x = a + 0.45; x < b; x += 0.45) n.box(x - 0.003, 0.42, 0.06, x + 0.003, 0.422, 0.86, plain("#B9BEBD"), { faces: "N" });
    for (let i = 0; i < 5; i++) { const h = 1.0 + i * 0.245; n.box(a, 0, h - 0.02, b, 0.28, h, white, { faces: "NTB" }); n.box(a, 0.28, h - 0.028, b, 0.284, h + 0.008, plain(i % 2 ? tone : "#FFFFFF"), { faces: "N" }); if (i < 2 || luck() < 0.5) row(n, a + 0.02, b - 0.02, 0.26, h, luck, { tall: [0.09, 0.18], wide: [0.05, 0.12], deep: 0.12, hues: PILLS }); else n.sheet([b - 0.02, 0.24, h], [a + 0.02, 0.24, h], [a + 0.02, 0.24, h + 0.2], [b - 0.02, 0.24, h + 0.2], skin("#FFFFFF", "packs", { gloss: 0.3, size: 0.09, seed: Math.floor(luck() * 60) / 60 }), { u: i * 3.1 }); }
    n.box(a, 0, 2.2, b, 0.3, 2.24, white, { faces: "NEWTB" }); n.sheet([b, 0.004, 0.9], [a, 0.004, 0.9], [a, 0.004, 2.2], [b, 0.004, 2.2], plain("#DDE2E0")); print(n, "rx", 0, 0.31, 2.3, Math.min(1.5, l * 0.6), { emit: 0.5 }); n.lamp(0, 0.4, 2.16, { wide: l * 0.8, deep: 0.1, power: 0.35, warm: 0.1, show: false }); n.hide(a, 0, 0, b, 0.3, 2.2);
  });
  // 조제실: 유리창이 난 칸막이
  if (booth) {
    const [b0, b1] = [Math.min(at(W - booth), at(W + 0.1)), Math.max(at(W - booth), at(W + 0.1))], y = line + 0.35, side = far ? b1 : b0; n.box(b0, y, 0, b1, y + 0.06, 1.05, white, { faces: "NST" }); n.box(b0, y, 2.05, b1, y + 0.06, C, white, { faces: "NSB" }); for (const x of [b0, b1 - 0.05, (b0 + b1) / 2 - 0.02]) n.box(x, y, 1.05, x + 0.05, y + 0.06, 2.05, plain(tone, 0.4), { faces: "NSEW" });
    n.box(side - 0.03, y, 0, side + 0.03, deep, C, white, { faces: "EW", step: 0.6 }); n.put((b0 + b1) / 2, y, 0, 180, () => print(n, "lab", 0, 0.004, 2.16, 0.8, { emit: 0.55 }));
    n.put((b0 + b1) / 2, deep, 0, 180, () => { rack(n, booth - 0.15, 2.0, luck, { deep: 0.28, rows: 6, low: 0.3, hues: ["#F4F6F5", "#EDE6D8", "#C98A44", "#DCE9E2", "#F2EDE2"], tall: [0.1, 0.17], wide: [0.06, 0.1] }); }); n.lamp((b0 + b1) / 2, line + 1.1, C - 0.02, { wide: 0.6, deep: 0.15, power: 0.6, warm: 0 });
    who(n, "dispense", (b0 + b1) / 2, y + 0.55, [(b0 + b1) / 2, 0], { focus: [(b0 + b1) / 2, y + 0.18, 1.0] }); n.box(b0 + 0.05, y + 0.06, 0.88, b1 - 0.02, y + 0.42, 0.91, white, { faces: "NT" });
  }
  // 접수대: 앞면이 불 켜진 진열장이다
  n.put(mid, line, 0, 180, () => {
    const a = -long / 2, b = long / 2; n.box(a, 0, 0, b, 0.55, 0.34, white, { faces: "NSEW" }); n.box(a, 0.02, 0.34, b, 0.04, 0.96, plain("#E3E8E6"), { faces: "NS" }); for (const x of [a, b - 0.03]) n.box(x, 0, 0.34, x + 0.03, 0.55, 0.96, white, { faces: "NSEW" }); n.box(a - 0.02, -0.04, 0.96, b + 0.02, 0.58, 1.0, plain("#F7F8F7", 0.6), { faces: "NSEWTB" });
    for (const h of [0.36, 0.66]) { n.box(a + 0.03, 0.04, h - 0.012, b - 0.03, 0.5, h, plain("#D8E2E0", 0.7), { faces: "NTB" }); row(n, a + 0.05, b - 0.05, 0.42, h, luck, { tall: [0.1, 0.22], wide: [0.08, 0.15], deep: 0.14, hues: PILLS }); } n.box(a + 0.04, 0.5, 0.935, b - 0.04, 0.515, 0.945, glow("#F4FBFF"), { faces: "SB" }); n.box(a, 0.55, 0.0, b, 0.556, 0.1, plain(tone, 0.4), { faces: "N" }); n.lamp(0, 0.48, 0.92, { wide: long * 0.8, deep: 0.05, power: 0.25, warm: 0.05, show: false });
    const t = a + Math.min(0.55, long * 0.3); n.put(t, 0.2, 1.0, 0, () => { n.rod([0, 0, 0], [0, 0, 0.12], 0.02, dark, { n: 6 }); n.box(-0.17, -0.01, 0.1, 0.17, 0.01, 0.34, black); n.put(0, -0.011, 0, 180, () => print(n, "till", 0, 0, 0.11, 0.3, { emit: 0.8 })); });
    n.put(b - 0.35, 0.32, 1.0, 0, () => rack(n, 0.5, 0.42, luck, { deep: 0.2, rows: 2, low: 0.02, tall: [0.1, 0.16], wide: [0.05, 0.08], hues: PILLS })); for (let i = 0; i < 3; i++) n.box(t + 0.3, 0.1, 1.0 + i * 0.004, t + 0.5, 0.36, 1.003 + i * 0.004, plain("#F6F1DE"));
    who(n, "dispense", t + 0.1, -0.34, [t + 0.1, 2], { focus: [t + 0.32, 0.16, 1.08] }); if (luck() < 0.8) who(n, "pay", t + 0.34, 1.02, [t + 0.3, 0], { focus: [t + 0.4, 0.36, 1.08] });
    n.hide(a, 0, 0, b, 0.5, 1.0); n.stop(box4(a, 0, b, 0.56), 1.0);
  });
  // 먼 벽: 건강식품과 반창고 진열대, 문 쪽 벽: 기다리는 자리
  const run = line - 1.45; n.put(X(far), 0.4 + run / 2, 0, turnFar, () => { rack(n, run, 1.75, luck, { deep: 0.36, rows: 5, strip: tint(tone, 0.5), hues: PILLS, tall: [0.12, 0.24], wide: [0.08, 0.16], emit: 0.1 }); n.box(-run / 2, 0, 1.75, run / 2, 0.38, 1.95, plain(tone, 0.35), { faces: "NEWT" }); print(n, "health", 0, 0.382, 1.77, 0.8, { emit: 0.4 }); });
  const sofa = Math.abs(at(W) - (door[0] + door[1]) / 2) > 1.3 ? 1.35 : Math.min(2.25, line - 1.2);
  if (W > 2.9) n.put(X(near), sofa, 0, turnNear, () => { for (const x of [-0.5, 0, 0.5]) { n.soft(x - 0.23, 0.1, 0.42, x + 0.23, 0.54, 0.47, 0.02, plain(tone, 0.4), { n: 1, under: true }); n.soft(x - 0.23, 0.06, 0.5, x + 0.23, 0.11, 0.86, 0.02, plain(tone, 0.4), { n: 1 }); } n.box(-0.74, 0.28, 0.36, 0.74, 0.34, 0.42, steel); for (const x of [-0.6, 0.6]) n.box(x - 0.02, 0.1, 0, x + 0.02, 0.52, 0.36, steel, { faces: "NSEW" }); if (luck() < 0.8) who(n, "wait", 0.02, 0.33, [0.02, 2], { seat: 0.46 }); if (wide && luck() < 0.6) who(n, "listen", -0.5, 0.33, [-0.5, 2], { seat: 0.46 }); print(n, "wash", 0.1, 0.014, 1.2, 0.46, { frame: "#C9CDD0" }); n.stop(box4(-0.75, 0.05, 0.75, 0.55), 0.9); });
  if (W > 4.4) { const y0 = 1.35, l = Math.min(1.5, line - 2.4), x = W / 2; for (const s of [-90, 90]) n.put(x, y0 + l / 2, 0, s, () => rack(n, l, 1.3, luck, { deep: 0.32, rows: 4, hues: PILLS, strip: tint(tone, 0.5), sides: false })); for (const [y, f] of [[y0, "S"], [y0 + l, "N"]]) n.box(x - 0.33, y - (f === "S" ? 0.015 : 0), 0, x + 0.33, y + (f === "N" ? 0.015 : 0), 1.34, white, { faces: f }); n.box(x - 0.33, y0, 1.3, x + 0.33, y0 + l, 1.34, white, { faces: "NSEWT" }); n.put(x, y0 - 0.015, 0, 180, () => { rack(n, 0.62, 1.18, luck, { deep: 0.24, rows: 4, hues: PILLS, strip: tone, tall: [0.12, 0.2], wide: [0.08, 0.14] }); print(n, "health", 0, 0.03, 1.22, 0.46, { emit: 0.3 }); }); const g = at(0.36 + 0.5); who(n, "browse", g, y0 + 0.3, [at(0), y0 + 0.3], { path: [[g, y0 + 0.3, at(0), y0 + 0.3], [g, y0 + l, at(0), y0 + l], [g, y0 + l * 0.6, x, y0 + l * 0.6]] }); }
  // 유리 앞: 물약 상자와 마스크
  const g0 = door[0] + door[1] > W ? 0.5 : W - 0.5; for (let i = 0; i < 4; i++) { const u = g0 - 0.24 + (i % 2) * 0.03, h = i * 0.17; n.box(u, 0.12, h, u + 0.44, 0.42, h + 0.165, plain(["#B8691F", "#D9A03A"][i % 2], 0.35)); n.box(u - 0.002, 0.118, h + 0.05, u + 0.442, 0.422, h + 0.115, plain("#F4EFE2", 0.35), { faces: "NSEW" }); n.box(u + 0.13, 0.115, h + 0.06, u + 0.31, 0.118, h + 0.105, plain(tone), { faces: "S" }); } n.put(g0, 0.03, 0, 180, () => print(n, "cross", 0, 0, 1.32, 0.4, { emit: 0.35 }));
  n.put(X(near), line + 0.1, 0, turnNear, () => wallClock(n, 1.95));
}
