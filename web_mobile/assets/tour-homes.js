// 3D 임장의 모든 아파트. 단지마다의 색과 짜임(tour-cards.js)을 받아, 벽의 길이와 방향을 보고 창과 계단실과 옆벽을 스스로 늘어놓는다.
// 칸 그림은 온 서울이 한 장을 나눠 쓰므로 단지가 아무리 많아도 그래픽 메모리는 늘지 않는다. 벽을 세우는 연장은 tour-tower.js의 것이다.
import { ALL, cardOf } from "./tour-cards.js?v=20261227afar3";
import { CLEAR, dent, GRANITE, GRAVEL, IRON, LOBBY, Sheet, win } from "./tour-cell.js?v=20261227afar3";
import { calm, WEAR } from "./tour-facade.js?v=20261227afar3"; // 멀리서 보는 같은 단지와 색을 나눠 쓴다
import { dice, spine } from "./tour-town.js?v=20261227afar3";
import { raise } from "./tour-tower.js?v=20261227afar3";
import { inside, paint, sides } from "./tour-world.js?v=20261227afar3";

const T = 2.9, FOOT = 4.2; // 칸 그림의 한 층, 필로티와 로비가 있는 1층의 높이

// ── 칸 ──────────────────────────────────────────────────────

const LINE = [[], [0]], both = (x, wide) => [[x, x + 0.1, 0, T, 150], [wide - x - 0.1, wide - x, 0, T, 150]];
// 걸어 들어갈 수 있는 공동현관(tour-inside.js). 벽 f의 s에서 폭 wide, 높이 tall
const gate = (kit, f, s, y, wide, tall) => { (kit.block.doors ||= []).push({ at: kit.at(f, s, 0), n: [f.nx, f.ny], h: y, wide, tall }); };
const lobby = (kit, f, s0, s1, floor, y) => { if (kit.plinth - kit.base > 3) gate(kit, f, (s0 + s1) / 2, y, (5 * (s1 - s0)) / 5.6, 3.35); };
const stairs = (kit, f, s0, s1, floor, y) => { if (!floor && kit.plinth - kit.base < 3) { gate(kit, f, (s0 + s1) / 2, kit.base, 2, 2.4); hood(kit, f, s0, s1, 0, kit.base + 0.05); } }; // 바깥에 문이 그려지지 않은 동은 계단실 아래에 문을 낸다
const hood = (kit, f, s0, s1, floor, y) => { if (floor) return; const m = (s0 + s1) / 2; kit.slab(f, m - 1.5, m + 1.5, 0, 1.7, y + 2.45, y + 2.68, kit.flat(kit.block.ink("para"))); }; // 옛 아파트 현관의 처마

const clear = paint("#A9C3C4");
// 원베일리처럼 층마다 왼쪽과 오른쪽으로 엇갈리는 돌출 발코니
const jut = (kit, f, s0, s1, floor, y, turn, color) => { if (floor < 2) return; const half = (s1 - s0) / 2, a = s0 + (floor % 2 ? half : 0); kit.balcony(f, a + 0.1, a + half - 0.1, 1.2, y, color, clear, "steel"); };

const cells = {
  flat: { wide: 1, tall: 1 },
  plain: { wide: 2.4, tall: T, seams: LINE },
  // 1990년대 초까지: 샷시를 단 발코니와 복도, 층계참의 창
  oliv: { wide: 5, tall: T, seams: LINE, give: 1.2, alt: [[0, 5, 0.05, 0.44]], shade: [[0, 5, 2.64, T, 178]], holes: [win(0.12, 4.88, 0.47, 2.62, "v25 v50 v75 h36", { rail: IRON, deep: 0.14, frame: 0.045, bar: 0.045, panes: 4 })] },
  obed: { wide: 3.4, tall: T, seams: LINE, give: 1.2, alt: [[0, 3.4, 0.05, 0.44]], shade: [[0, 3.4, 2.64, T, 178]], holes: [win(0.12, 3.28, 0.47, 2.62, "v33 v66 h36", { rail: IRON, deep: 0.14, frame: 0.045, bar: 0.045, panes: 3 })] },
  opier: { wide: 0.5, tall: T, seams: LINE },
  ocor: { wide: 6.4, tall: T, seams: LINE, give: 1.2, shade: [[0, 6.4, 0, 0.14, 160]], holes: [dent(0, 6.4, 1.14, 2.74, { deep: 1.35, step: 0 })], after: [[0.6, 1.55, 1.14, 2.2, 96], [2.2, 3.7, 1.42, 2.28, 70], [4.9, 5.85, 1.14, 2.2, 104], [0, 6.4, 2.5, 2.74, 120]] },
  oback: { wide: 3.8, tall: T, seams: LINE, give: 1.2, holes: [win(0.6, 2.1, 1, 2.35, "v50", { deep: 0.1 }), win(2.75, 3.3, 1.45, 2.2, "", { deep: 0.1 })] },
  ostair: { wide: 2.8, tall: T, seams: LINE, alt: [[0.05, 2.75, 0, T]], holes: [win(0.55, 2.25, 1.5, 2.72, "v50", { deep: 0.12 })] },
  odoor: { wide: 2.8, tall: T, alt: [[0.05, 2.75, 0, T]], holes: [win(0.45, 2.35, 0, 2.3, "v50 h82", { deep: 0.5, frame: 0.06, inner: LOBBY })], out: (kit, f, s0, s1, floor, y) => { hood(kit, f, s0, s1, floor, y); if (!floor) gate(kit, f, (s0 + s1) / 2, y, (1.9 * (s1 - s0)) / 2.8, 2.3); } },
  // 2004년쯤까지: 칠한 벽, 낮은 난간벽
  mliv: { wide: 4.8, tall: T, seams: LINE, give: 1.15, alt: [[0.2, 4.6, 0.05, 0.3]], holes: [win(0.25, 4.55, 0.33, 2.6, "v25 v50 v75", { rail: IRON, deep: 0.2, panes: 4 })] },
  mbed: { wide: 3.4, tall: T, seams: LINE, give: 1.15, alt: [[0.2, 3.2, 0.05, 0.3]], holes: [win(0.25, 3.15, 0.33, 2.6, "v33 v66", { rail: IRON, deep: 0.2, panes: 3 })] },
  mback: { wide: 3.4, tall: T, seams: LINE, give: 1.2, holes: [win(0.8, 2.6, 1, 2.45, "v50", { deep: 0.16 })] },
  mbath: { wide: 1.9, tall: T, seams: LINE, holes: [win(0.6, 1.3, 1.45, 2.35, "", { deep: 0.14 })] },
  mstair: { wide: 2.7, tall: T, seams: LINE, alt: [[0.05, 2.65, 0, T]], holes: [win(0.5, 2.2, 0.5, 2.3, "v50 h55", { deep: 0.14 })], out: stairs },
  // 2015년쯤까지: 바닥 가까이까지 내려온 창과 실외기실
  nliv: { wide: 5, tall: T, seams: LINE, give: 1.15, shade: both(0.02, 5), holes: [win(0.22, 4.78, 0.14, 2.6, "v33 v66", { rail: IRON, deep: 0.24, panes: 3 })] },
  nbed: { wide: 3.5, tall: T, seams: LINE, give: 1.15, alt: [[2.62, 3.36, 0.14, 2.6]], holes: [win(0.22, 2.6, 0.5, 2.6, "v50", { rail: IRON, deep: 0.24 })] },
  hliv: { wide: 5, tall: T, seams: LINE, give: 1.15, shade: both(0.02, 5), holes: [win(0.22, 4.78, 0.14, 2.6, "v33 v66 h36", { deep: 0.24, panes: 3 })] }, // 난간 없는 시스템창호
  hbed: { wide: 3.5, tall: T, seams: LINE, give: 1.15, alt: [[2.62, 3.36, 0.14, 2.6]], holes: [win(0.22, 2.6, 0.5, 2.6, "v50 h22", { deep: 0.24 })] },
  nwin: { wide: 2.6, tall: T, seams: LINE, give: 1.2, holes: [win(0.45, 2.15, 0.85, 2.5, "v50", { deep: 0.2 })] },
  nslim: { wide: 1.5, tall: T, seams: LINE, holes: [win(0.4, 1.1, 0.85, 2.5, "", { deep: 0.2 })] },
  nstair: { wide: 2.6, tall: T, alt: [[0.05, 2.55, 0, T]], holes: [win(0.4, 2.2, 0.12, 2.8, "v50 h45", { deep: 0.16 })], out: stairs },
  ngril: { wide: 1.2, tall: T, seams: LINE, alt: [[0.1, 1.1, 0.12, 2.62]], holes: [dent(0.12, 1.08, 0.14, 2.6, { deep: 0.1, step: 0.1 })], after: [[0.12, 1.08, 1.34, 1.4, 120]] },
  // 요즘: 흰 틀, 짙은 유리, 세로로 이어진 홈과 살
  lliv: { wide: 5, tall: T, give: 1.15, shade: [[0, 0.03, 0, T, 130]], alt: [[0.34, 4.66, 0.02, 0.4]], holes: [win(0.34, 4.66, 0.42, 2.82, "v36 v72 h28", { deep: 0.34, frame: 0.05, panes: 3 })] },
  lbed: { wide: 3.4, tall: T, give: 1.15, shade: [[0, 0.03, 0, T, 130]], alt: [[2.4, 3.1, 0.02, 2.82], [0.3, 2.4, 0.02, 0.4]], holes: [win(0.3, 2.4, 0.42, 2.82, "v50 h28", { deep: 0.34, frame: 0.05 })] },
  lcur: { wide: 4.8, tall: T, give: 1.15, alt: [[0, 4.8, 0, 0.5]], holes: [win(0, 4.8, 0.52, T, "v25 v50 v75 h30", { deep: 0.08, frame: 0.03, bar: 0.06, panes: 4 })] },
  lwin: { wide: 2.4, tall: T, give: 1.2, seams: LINE, alt: [[0.6, 1.8, 0.02, 0.4]], holes: [win(0.6, 1.8, 0.42, 2.82, "h28", { deep: 0.3 })] },
  lslit: { wide: 1, tall: T, holes: [dent(0.14, 0.86, 0, T, { deep: 0.45, step: 0 })], after: [[0.14, 0.86, 0, 0.12, 120]] },
  lfin: { wide: 1.2, tall: T, tile: true, shade: [0, 0.3, 0.6, 0.9].flatMap((x) => [[x, x + 0.1, 0, T, 110], [x + 0.1, x + 0.16, 0, T, 235]]) },
  lstair: { wide: 2.6, tall: T, alt: [[0, 2.6, 0, T]], holes: [win(0.3, 2.3, 0.04, 2.86, "v50 h50", { deep: 0.2, bar: 0.07 })], out: stairs },
  // 유리난간을 단 신축과, 층마다 엇갈려 튀어나온 발코니
  gliv: { wide: 5, tall: T, give: 1.15, shade: [[0, 0.03, 0, T, 130]], alt: [[0.34, 4.66, 0.02, 0.12]], holes: [win(0.34, 4.66, 0.14, 2.82, "v36 v72", { rail: CLEAR, deep: 0.34, frame: 0.05, panes: 3 })] },
  gbed: { wide: 3.4, tall: T, give: 1.15, shade: [[0, 0.03, 0, T, 130]], alt: [[2.4, 3.1, 0.02, 2.82], [0.3, 2.4, 0.02, 0.4]], holes: [win(0.3, 2.4, 0.42, 2.82, "v50", { rail: CLEAR, deep: 0.34, frame: 0.05 })] },
  tliv: { wide: 5, tall: T, give: 1.15, shade: [[0, 0.03, 0, T, 130]], alt: [[0.34, 4.66, 0.02, 0.12]], holes: [win(0.34, 4.66, 0.14, 2.82, "v36 v72", { deep: 0.34, frame: 0.05, panes: 3 })], out: jut },
  // 1층
  flob: { wide: 5.6, tall: FOOT, holes: [win(0.3, 5.3, 0, 3.4, "v22 v50 v78 h68", { inner: LOBBY, deep: 0.9, frame: 0.07, bar: 0.06, panes: 4 })], seams: [[], [3.6]], out: lobby },
  fpil: { wide: 4.4, tall: FOOT, give: 1.3, holes: [dent(0.5, 3.9, 0, 3.5, { deep: 2.2, step: 0 })], after: [[0.5, 3.9, 0, 3.5, 110], [0.5, 3.9, 3.3, 3.5, 190]], seams: [[0], [3.7]] },
  fwin: { wide: 3.4, tall: FOOT, give: 1.3, holes: [win(0.6, 2.8, 0.9, 3.2, "v50 h30", { deep: 0.35 })], seams: [[0], [0.9, 3.4]] },
  mech: { wide: 2.4, tall: T, tile: true, holes: [dent(0.1, 2.3, 0.3, 2.7, { deep: 0.12, step: 0.12 })] },
};

// ── 색 ──────────────────────────────────────────────────────

const tints = {
  roof: { wall: "#A9A9A4", skin: GRAVEL, wear: 0.2 },
  green: { wall: "#6F9A82", wear: 0.5 },
  tank: { wall: "#C9C7BF", wear: 0.5 },
  steel: { wall: "#8D9396", wear: 0.1 },
};
for (const c of ALL) {
  const { id, frame, set } = c, para = calm(c.para || c.wall, 0.2), glass = calm(c.glass, 0.5, [168, 172, 170]), accent = calm(c.accent, 0.3), dark = calm(c.dark, 0.2), common = { frame, glass, wear: WEAR[set], shine: set === "lux" ? 0.26 : set === "new" ? 0.2 : 0.14 };
  Object.assign(tints, {
    [`w${id}`]: { wall: c.wall, alt: set === "new" ? accent : para, ...common },
    [`a${id}`]: { wall: accent, alt: set === "lux" ? dark : accent, ...common },
    [`d${id}`]: { wall: dark, alt: set === "lux" ? para : dark, ...common },
    [`p${id}`]: { wall: para, alt: para, ...common },
    [`s${id}`]: { wall: c.stone, skin: set === "old" ? 0 : GRANITE, alt: set === "old" ? c.stone : calm(c.stone, 0.45, [60, 60, 60]), ...common, gloss: set === "old" ? 0 : 0.05 },
  });
  for (const [key, list] of [["m", c.mosaic], ["f", c.fade], ["q", c.patch]]) (list || []).forEach((color, i) => { const wall = calm(color, 0.3); tints[`${key}${i}x${id}`] = { wall, alt: key === "m" ? wall : para, ...common }; });
}
export const homes = { cells, paints: tints, name: "homes" };
const LETTER = { wall: "w", accent: "a", dark: "d", para: "p", stone: "s" };
export const inkOf = (card, role) => `${LETTER[role] || "w"}${card.id}`;

let shared = null;
export const sheetOf = (renderer) => (shared ||= new Sheet(homes, renderer, [160, 256])); // 칸과 색의 자리는 일꾼도 알아야 한다

// ── 벽에 늘어놓기 ───────────────────────────────────────────

// 세대 하나의 폭에 맞춰 되풀이하고, 옆 세대와는 좌우를 뒤집는다
function row(long, unit, wide, gap = "") {
  const n = Math.max(1, Math.round(long / wide)), flip = [...unit].reverse().map((w) => w.replace(/^(\w+)/, "$1~"));
  return Array.from({ length: n }, (_, k) => (k % 2 ? flip : unit).join(" ")).join(gap ? ` ${gap} ` : " ");
}

const FRONT = {
  old: (s) => (s < 3 ? "_" : s < 4.6 ? "obed" : s < 7 ? "oliv" : row(s, ["oliv", "obed"], 8.9, "opier")),
  mid: (s) => (s < 2.4 ? "_" : s < 4.4 ? "mbed" : s < 7 ? "mliv" : row(s, ["mliv", "mbed"], 8.4)),
  new: (s) => (s < 1.4 ? "_" : s < 2.6 ? "nslim" : s < 4.4 ? "nbed" : s < 6.6 ? "nliv" : s < 10 ? "nliv nbed" : row(s, ["nliv", "nbed", "nbed"], 12.2, "ngril")),
  lux: (s) => (s < 1.4 ? "_" : s < 2.8 ? "lwin" : s < 4.4 ? "lbed" : s < 6.6 ? "lliv" : s < 10 ? "lliv lbed" : row(s, ["lliv", "lbed", "lbed"], 12.6, "lslit@dark")),
  curtain: (s) => (s < 1.4 ? "_" : s < 2.8 ? "lwin" : s < 4.4 ? "lbed" : s < 7 ? "lcur" : row(s, ["lcur", "lcur", "lbed"], 14, "lslit@dark")),
};
const BACK = {
  old: (s) => (s < 3 ? "_" : s < 7 ? "oback" : row(s, ["oback", "ostair@stair", "oback"], 10.6)),
  hall: (s) => (s < 4 ? "_" : s < 14 ? row(s, ["ocor"], 6.4) : `ostair@stair ${row(s - 5.6, ["ocor"], 6.4)} ostair@stair`), // 복도식
  mid: (s) => (s < 2.4 ? "_" : s < 5 ? "mback" : s < 9 ? "mback mbath mback" : row(s, ["mback", "mbath", "mstair@stair", "mbath", "mback"], 13.6)),
  new: (s) => (s < 1.4 ? "_" : s < 2.6 ? "nslim" : s < 5 ? "nwin" : s < 9 ? "nwin nslim nwin" : row(s, ["nwin", "ngril", "nstair@stair", "nslim", "nwin"], 11.2)),
  lux: (s) => (s < 1.4 ? "_" : s < 3 ? "lwin" : s < 5 ? "lbed" : s < 9 ? "lwin lslit@dark lbed" : row(s, ["lbed", "lwin", "lstair@stair", "lwin"], 11.4, "lslit@dark")),
};
const SIDE = { // 창이 거의 없는 옆벽
  old: () => "_",
  mid: (s, tint) => (s > 7 ? `_ plain:2@${tint} mbath _` : "_ mbath _"),
  new: (s, tint) => (s > 7 ? `_ nslim plain:1.7@${tint} _` : "_ nslim _"),
  lux: (s, tint) => (s > 7 ? `_ lwin lslit@${tint} lfin:2.4@${tint} _` : "_ lwin _"),
};

// 벽마다의 구실: front 거실 쪽, back 계단실 쪽, side 옆벽
export function roles(faces) {
  const n = faces.length, most = Math.max(...faces.map((f) => f.long)), area = Math.abs(faces.reduce((s, { a, b }) => s + a[0] * b[1] - b[0] * a[1], 0) / 2), slab = most > 22 && area / most < 17, main = faces.reduce((a, b) => (b.long > a.long ? b : a));
  return faces.map((f, i) => {
    const along = Math.abs(f.ux * main.ux + f.uy * main.uy), south = -f.ny + f.nx * 0.35;
    if (along < 0.5 && f.long > 5 && f.long < 18 && (slab || (faces[(i + 1) % n].long > f.long * 0.7 && f.ny > -0.4 && f.long < 13))) return "side";
    if (along < 0.5 && slab) return f.long < 5 ? "back" : "side";
    return south > -0.12 ? "front" : "back";
  });
}

function dressed(text, card, base) { // "@stair"처럼 구실로 적은 색을 이 단지의 색으로
  return text.replace(/@(\w+)/g, (_, role) => { const to = role === "stair" ? card.stair || "accent" : role === "pier" ? card.pier || "wall" : role; return `@${LETTER[to] ? inkOf(card, to) : to}`; });
}

// 난간을 바꿔 단다. rail: "none" 난간 없는 창(new), rail: "glass" 유리난간, terrace: 벽마다 한 줄씩 튀어나온 발코니
const railed = (text, { set, rail, terrace }) => (set !== "lux" ? (rail === "none" ? text.replace(/nliv/g, "hliv").replace(/nbed/g, "hbed") : text) : terrace ? text.replace(/lliv|lcur/, "tliv") : rail === "glass" ? text.replace(/lliv/g, "gliv").replace(/lbed/g, "gbed") : text);

function plan(block, w, faces) {
  const { card, levels, odd } = block, { set } = card, kinds = block.kinds = roles(faces), key = card.front && FRONT[card.front] ? card.front : set, hall = set === "old" && !card.stairs && block.long > 45 && odd;
  const wall = inkOf(card, "wall"), low = set === "old" ? 0 : Math.min(levels, set === "mid" ? 2 : 3), high = card.top && levels > 12 ? levels - card.top[0] : levels, stone = inkOf(card, "stone");
  return faces.map((f, i) => {
    const kind = kinds[i], tint = card.stripe || "accent", ink = kind === "side" ? inkOf(card, card.gable) : wall;
    const text = dressed(kind === "side" ? SIDE[set](f.long, tint) : kind === "front" ? railed(FRONT[key](f.long), card) : BACK[hall ? "hall" : set](f.long), card), zones = [], plain = text.replace(/@\w+/g, "");
    if (set === "old") { // 1층의 현관
      const first = text.replace(/ostair/g, "odoor");
      zones.push({ from: 0, to: 1, text: first, paint: ink });
      if (card.patch && kind === "side") { // 옆벽에 층마다 엇갈린 색면
        for (let k = 1; k < levels; k += 2) { const q = card.patch[(k >> 1) % card.patch.length], tone = `q${(k >> 1) % card.patch.length}x${card.id}`; zones.push({ from: k, to: Math.min(levels, k + 2), text: q && k % 4 === 1 ? `_ plain:2.4@${tone}` : `plain:1.2@${tone} _`, paint: ink }); }
        return zones;
      }
      zones.push({ from: 1, to: levels, text, paint: ink });
      return zones;
    }
    if (low) zones.push({ from: 0, to: low, text: plain, paint: stone });
    const put = (from, to, words, paint) => { if (to > from) zones.push({ from, to, text: words, paint }); };
    if (card.fade && kind !== "front") { const n = card.fade.length, step = Math.max(1, Math.round((high - low) * 0.6 / n)); let at = low; card.fade.forEach((_, k) => { const to = Math.min(high, at + step); put(at, to, text, `f${k}x${card.id}`); at = to; }); put(at, high, text, ink); }
    else if (card.mosaic && kind === "front") for (let a = low, k = i; a < high; a += 2, k++) put(a, Math.min(high, a + 2), text.replace(/nbed~?/g, (m, at) => ((at + k * 7) % 3 ? m : `${m}@m${(at + k) % card.mosaic.length}x${card.id}`)), ink);
    else if (kind === "side" && card.logo && high - low > 8) { put(low, high - 3, text, ink); put(high - 3, high, "_", ink); } // 이름이 걸릴 자리는 비운다
    else put(low, high, text, ink);
    if (high < levels) put(high, levels, plain, inkOf(card, card.top[1]));
    return zones;
  });
}

// 땅에서 1층 바닥까지: 로비의 문, 필로티, 창
function foot(block, w, faces) {
  const { card, kinds = roles(faces) } = block;
  if (card.set === "old" || card.set === "mid" && block.plinth - block.base < 3) return faces.map(() => "_");
  let doors = 0;
  return faces.map((f, i) => {
    if (kinds[i] === "side" || f.long < 4) return "_";
    const n = Math.max(1, Math.round(f.long / 12));
    if (kinds[i] === "back") return Array.from({ length: n }, () => (f.long < 7 ? "fwin" : doors++ % 2 ? "_ fpil fwin" : "fwin flob _")).join(" ");
    return Array.from({ length: n }, (_, k) => (f.long < 7 ? "fpil" : k % 2 ? "fwin _ fwin" : "fpil fpil")).join(" ");
  });
}

// ── 지붕 위 ─────────────────────────────────────────────────

const facing = (dir) => { const [x, y] = dir; return { ux: x, uy: y, nx: y, ny: -x, dent: 0 }; };

function roof(kit, block, [wing]) {
  const { card, ring, luck } = block, { shell, base } = kit, top = kit.height(wing.levels) + 0.1, { points, dir } = spine(ring, card.set === "old" ? 34 : card.set === "mid" ? 26 : 22), wall = inkOf(card, "wall"), dark = inkOf(card, card.set === "lux" ? "dark" : "accent");
  if (card.deck) shell.cap(ring, top + 0.02, kit.flat("green"));
  block.hats = [];
  for (const [x, y, wide] of points) {
    if (wide < 6.5) continue;
    const long = Math.min(card.set === "old" ? 6.5 : 9.5, kit.block.long * 0.8), deep = Math.min(wide - 2.6, card.set === "old" ? 5 : 7.5), f = { ...facing(dir), a: [x - dir[0] * long / 2 + dir[1] * deep / 2, y - dir[1] * long / 2 - dir[0] * deep / 2], long }, corners = [[0, 0], [long, 0], [long, deep], [0, deep]].map(([s, d]) => kit.at(f, s, -d));
    if (!corners.every((p) => inside(...p, ring))) continue;
    const tall = card.crown === "tank" ? 3.4 : card.crown === "box" ? 4.4 : 5.6, y1 = top + tall;
    if (card.crown === "tank") { // 계단실 위의 작은 집과 물탱크
      kit.box(f, 0, long * 0.55, 0, deep, top, y1, "_", wall, { rim: inkOf(card, "accent") });
      kit.box(f, long * 0.62, long, deep * 0.15, deep * 0.85, top + 0.5, top + 2.8, "_", "tank", { roof: "tank" });
    } else {
      kit.box(f, 0, long, 0, deep, top, y1, card.set === "mid" ? "_" : "_ mech:3 _", card.crown === "frame" ? dark : wall, { rim: dark });
      if (card.crown === "cap") kit.slab(f, -0.9, long + 0.9, -deep - 0.9, 0.9, y1, y1 + 0.5, kit.flat(dark), "front left right back top under");
      if (card.crown === "frame") kit.frame(f, -1.4, long + 1.4, deep + 2.4, top, y1 + 2, kit.flat(wall), { post: 0.7, beam: 0.9, out: 1.2 });
    }
    block.hats.push({ walls: sides(corners), low: top, high: y1 + (card.crown === "cap" ? 0.5 : 0) });
  }
  if (card.crown === "fin") wing.faces.forEach((f, i) => { if (block.kinds[i] === "side" && f.long > 6) { kit.slab(f, 0.3, f.long * 0.62, -0.9, 0.03, top, top + 6.5, kit.clothe("plain", inkOf(card, card.gable)), "front left right back top"); block.fin = 6.5; } });
  if (card.set !== "old" && card.set !== "mid") kit.beds(ring, top, kit.flat("green"), { long: 5, deep: 2.4 });
  // 옆벽의 이름과 동 번호. 어느 벽에 쓸지는 ends가 골라 두었다
  const old = card.set === "old" || card.set === "mid", roofline = kit.height(wing.levels), ink = card.ink || "#4A5054";
  block.ends.forEach(([i, k]) => {
    const f = wing.faces[i], m = f.long / 2, wide = f.long * 0.78, name = old ? block.called : card.logo || block.called, size = (text, most) => Math.min(most, (wide / Math.max(1, [...text].reduce((s, c) => s + (c > "\u1100" ? 1 : 0.62), 0))) * 0.72);
    if (name && (old || !(luck > 0.62 && k)) && wing.levels > 6) kit.word(f, m, roofline - (old ? 2.2 : 3.4), name, { cap: size(name, old ? 1.3 : 2), out: 0.12, ink, glow: card.lit || 0 });
    if (block.number) kit.word(f, m, old ? roofline - 4.9 : kit.height(Math.min(4, wing.levels - 1)) + 1.4, block.number, { cap: size(block.number, old ? 1.7 : 1.5), out: 0.12, ink, glow: old ? 0 : 1.2 });
  });
}

// ── 짓기 ────────────────────────────────────────────────────

const style = { ...homes, plan, foot, roof, skin: "tank", stone: "tank", stoneOf: ({ card }) => inkOf(card, "stone") };

// 단지의 동인가. 이름이 있어도 작은 빌라는 여느 동네 집처럼 벽돌과 타일을 입는다
export const estate = ({ ring, height }) => height > 22 || height > 11 && Math.abs(ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + x * v - u * y; }, 0)) > 640;

// 한 동의 층과 높이를 나눈다. 1층이 필로티인 요즘 아파트는 땅에서 4m쯤 띄운다
export function homeOf({ ring, base, height, luck }, [name, year], floors, number) {
  const card = cardOf(name, year, Math.round(height / 3), Math.round(ring[0][0] / 200) * 31 + Math.round(ring[0][1] / 200)), old = card.set === "old", lift = old ? 0.9 : 1.2;
  const up = old ? 0.9 : card.set === "mid" ? 1.2 : height > 30 ? FOOT : 1.2, below = up > 3 ? 1 : 0, levels = Math.max(1, floors ? floors - below : Math.round((height - up - lift) / 2.85));
  const fits = (n) => (height - up - lift) / n, many = fits(levels) > 3.4 || fits(levels) < 2.45 ? Math.max(1, Math.round((height - up - lift) / 2.85)) : levels, rnd = dice(luck + 3)();
  return {
    name: number, number: number && number.length < 5 ? number : "", called: name.length < 12 ? name : "", title: name, year, card, ring, base, plinth: base + up, story: fits(many), levels: many, luck: rnd, odd: year && year < 1990, long: Math.max(...sides(ring).map((f) => f.long)),
    wings: [{ ring, levels: many, top: base + height }], ink: (role) => inkOf(card, role),
  };
}

// 이름과 동 번호를 쓸 벽 [벽의 번호, 몇 번째]를 고른다. 한 동이 자료에 두 채로 나뉘어 있거나 옆벽이 계단처럼 꺾여 있어도, 한쪽에는 가장 바깥의 벽에 한 번만 쓴다
function ends(blocks) {
  const known = new Map(), groups = [], box = (ring) => [0, 1].flatMap((k) => { const v = ring.map((p) => p[k]); return [Math.min(...v), Math.max(...v)]; });
  for (const block of blocks) {
    const key = block.number ? `${block.title} ${block.number}` : block, b = box(block.ring), rows = known.get(key) || known.set(key, []).get(key);
    let group = rows.find(({ boxes }) => boxes.some((o) => o[0] - b[1] < 4 && b[0] - o[1] < 4 && o[2] - b[3] < 4 && b[2] - o[3] < 4));
    if (!group) { group = { boxes: [], blocks: [] }; rows.push(group); groups.push(group); }
    group.boxes.push(b);
    group.blocks.push(block);
    block.ends = [];
  }
  for (const group of groups) {
    const all = group.blocks.flatMap((block) => { const faces = sides(block.ring), kinds = roles(faces); return faces.map((f, i) => ({ block, f, i, side: kinds[i] === "side", out: f.a[0] * f.nx + f.a[1] * f.ny })); });
    const flank = all.filter(({ f, side }) => side && f.long > 6.5).sort((p, q) => q.f.long - p.f.long), list = flank.length ? flank : all.filter(({ f }) => f.long > 5).sort((p, q) => p.f.long - q.f.long).slice(0, 1), had = [];
    for (const one of list) {
      const at = had.findIndex(({ f }) => f.nx * one.f.nx + f.ny * one.f.ny > 0.4);
      if (at < 0) { if (had.length < 2) had.push(one); } else if (one.out > had[at].out + 0.5 && one.f.long > had[at].f.long * 0.6) had[at] = one;
    }
    had.forEach(({ block, i }, k) => block.ends.push([i, k]));
  }
}

export function raiseHomes(blocks, glow, renderer) { ends(blocks); return Object.assign(raise(style, blocks, renderer, null, glow, sheetOf(renderer)), { blocks }); }

// 안으로 들어갈 때 쓰는 것: 문의 자리, 층의 높이, 거실 쪽 벽. 자리를 (ox, oy)만큼 옮긴다
export const entries = (blocks, ox, oy) => blocks.filter((b) => b.doors?.length).map((b) => ({
  name: b.title, number: b.number, set: b.card.set, year: b.year, base: b.base, plinth: b.plinth, story: b.story, levels: b.levels,
  doors: b.doors.map((d) => ({ ...d, at: [d.at[0] + ox, d.at[1] + oy] })),
  fronts: sides(b.ring).filter((_, i) => b.kinds[i] === "front").map((f) => ({ a: [f.a[0] + ox, f.a[1] + oy], u: [f.ux, f.uy], n: [f.nx, f.ny], long: f.long })),
}));
