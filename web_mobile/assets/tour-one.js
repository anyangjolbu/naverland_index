// 3D 임장: 래미안 원베일리(101~123동)의 생김새. 회백색 격자·자두빛·숯빛·청회색 유리 모서리,
// 한강변 쌍둥이 회색 격자 탑과 듀얼 스카이브릿지, 옥상 열린 틀과 빛나는 푸른 유리 상자.
// 적는 법은 tour-cell.js(칸과 글)와 tour-tower.js(조각과 연장)의 머리에 있다. 길이는 m, 층의 바닥이 0이다.
import { GRANITE, GRAVEL, LOBBY, SEDUM, SHEET, slit, storeys, win } from "./tour-cell.js?v=20261226inside10";
import { STAIR } from "./tour-facade.js?v=20261226inside10";
import { oneBridge } from "./tour-mark.js?v=20261226inside10";
import { paint, sides } from "./tour-world.js?v=20261226inside10";

const T = 3.05, P = 5.6, LOW = 0.46, HIGH = 2.56;
const clear = paint("#9FB4BE"), railTint = paint("#7B97A4"), clearRail = paint("#A9C3C4");

const W = (x0, x1, bars = "v55", look = {}) => win(x0, x1, LOW, HIGH, bars, { deep: 0.22, frame: 0.055, bar: 0.048, ...look });
const SQ = (x0, x1, y0 = 1.05, y1 = 2.15) => win(x0, x1, y0, y1, "", { panes: 1, inner: STAIR, deep: 0.16, frame: 0.05 });
const LB = (x0, x1, y0, y1, bars, deep = 0.3) => win(x0, x1, y0, y1, bars, { inner: LOBBY, deep, frame: 0.07, bar: 0.045 });
const CW = (x0, x1, bars = "v55", look = {}) => win(x0, x1, 0.28, 2.66, bars, { deep: 0.08, frame: 0.05, bar: 0.045, lean: 1.8, ...look });

// ── 발코니·입체 조각(한 층에 slab 두 개 이하, 보이지 않는 면 생략) ──

function balcAt(kit, f, s0, s1, y, deep = 1.02, color = "slab", railTop = false) {
  kit.slab(f, s0, s1, 0, deep, y - 0.12, y + 0.16, kit.flat(color), "front left right top under");
  kit.pane(f, s0 + 0.03, s1 - 0.03, deep - 0.04, y + 0.16, y + 1.12, railTint);
  kit.fin(f, s0 + 0.03, 0, deep - 0.04, y + 0.16, y + 1.12, railTint);
  kit.fin(f, s1 - 0.03, 0, deep - 0.04, y + 0.16, y + 1.12, railTint);
  if (railTop) kit.slab(f, s0 + 0.02, s1 - 0.02, deep - 0.07, deep - 0.01, y + 1.12, y + 1.17, kit.flat("dark"), "front top");
}

// 지그재그 발코니(한 층씩 좌우 교대)
const zigBalc = (padL = 0.25, padR = 0.25, deep = 1.0) => (kit, f, from, to, floor, y, turn, color) => { // 바닥판은 붙은 벽과 같은 색이다
  if (floor < 2) return;
  const w = to - from, half = w / 2;
  const a = floor % 2 === 0 ? from + padL : from + half + padL * 0.5;
  const b = floor % 2 === 0 ? from + half - padR * 0.5 : to - padR;
  if (b - a > 1.0) kit.balcony(f, a, b, deep, y, color, clearRail, "lgrey");
};

// ── 1층: 현관의 흰 띠 문틀과 길가 벽을 따라 흐르는 흰 띠(사진 06, 07) ──

const round = (x, y, r, from, to, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
const ribbon = (kit) => ({ face: kit.clothe("ribbon", "ribbon"), skin: kit.flat("ribbon"), inner: kit.flat("ribin"), glow: kit.flat("led") });

// 유리문 반쪽 칸에 붙는다. 뒤집은 짝까지 덮는 문틀이라 한쪽에서만 세운다
function portal(kit, f, from, to, floor, y, turn) {
  if (turn) return;
  const half = to - from + 0.22, mid = to, top = y + 4.05, r = 0.95, deep = 1.5;
  kit.hoop(f, [[mid - half, y], [mid - half, y + 1.6], ...round(mid - half + r, top - r, r, Math.PI, Math.PI / 2), [mid, top], ...round(mid + half - r, top - r, r, Math.PI / 2, 0), [mid + half, y + 1.6], [mid + half, y]], 0.36, 0, deep, { ...ribbon(kit), face: kit.flat("ribbon") });
  kit.slab(f, mid - half - 0.3, mid + half + 0.3, 0, deep + 0.7, y - 0.2, y + 0.035, kit.flat("step"), "front left right top");
  kit.word(f, mid, top - 0.18, `${kit.block.name}동`, { cap: 0.19, out: deep + 0.03, ink: "#4A4D50" });
  for (const s of [mid - half + 0.18, mid + half - 0.18]) kit.bars.push([kit.at(f, s, 0), kit.at(f, s, deep)]);
  kit.lamps.push([...kit.at(f, mid, 2), y + 3, 0.85]);
}

// 신반포로19길로 난 벽. 경계의 한 점과 바깥을 향한 방향으로 가린다
const street = (f) => { const x = (f.a[0] + f.b[0]) / 2 - 135.6, y = (f.a[1] + f.b[1]) / 2 - 177.6; return f.nx * -0.869 + f.ny * -0.495 > 0.97 && x * -0.869 + y * -0.495 > -26 && f.long > 9; };

function streetRibbon(kit, f) {
  const y = kit.base + 5.1, drop = 0.75, bend = (s, from, to) => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [s + 3.4 * t, from + (to - from) * t * t * (3 - 2 * t)]; });
  const path = f.long < 22 ? [[0, y], [f.long / 2, y], [f.long, y]] : [[0, y], ...bend(f.long * 0.3, y, y - drop), ...bend(f.long * 0.74, y - drop, y), [f.long, y]];
  kit.hoop(f, path, 0.9, 0, 1.05, ribbon(kit));
  for (let s = 5; s < f.long; s += 9) kit.lamps.push([...kit.at(f, s, 1.6), kit.base + 3, 0.5]);
}

// ── 칸의 생김새 (48개 이하) ──────────────────────────────────

const LOUV_BARS = [0.46, 0.84, 1.22, 1.6, 1.98, 2.36].map((y) => [0.04, 2.96, y, y + 0.14]);
const MLOUV_BARS = [0.3, 0.72, 1.14, 1.56, 1.98, 2.4, 2.8].map((y) => [0.06, 2.34, y, y + 0.15]);

const cells = {
  flat: { wide: 2, tall: T },
  plain: { wide: 2.4, tall: T, seams: [[0], [0, 1.52]] },
  // 라) 116·118·117 및 공통 벽체 칸
  dots: { wide: 7.1, tall: T, seams: [[0], [0]], holes: [SQ(1.1, 2.1, 1.05, 2.1), W(3.1, 4.5, "v55"), slit(4.8, 5.6, 2.18, 2.52)] },
  w1: { wide: 3.1, tall: T, seams: [[0], [0]], holes: [W(0.8, 2.3, "v55")] },
  w2: { wide: 6.1, tall: T, seams: [[0], [0]], holes: [W(0.55, 2.15, "v55"), W(3.35, 4.95, "v55")] },
  w2s: { wide: 6.1, tall: T, seams: [[0], [0]], holes: [SQ(0.65, 1.85, 0.85, 2.35), W(3.25, 5.15, "v55")] },
  w118l: { wide: 5.7, tall: T, seams: [[0], [0]], holes: [W(0.35, 2.85, "v50"), W(3.85, 4.95, "h40", { panes: 1 })] },
  w118b: { wide: 8.5, tall: T, seams: [[0], [0]], holes: [W(1.1, 3.9, "v50 h38"), W(5.4, 7.0, "v55")] },
  pwide: { wide: 6.8, tall: T, seams: [[0], [0]], holes: [W(0.7, 2.45, "v55"), W(4.0, 6.65, "v45 h36")] },
  g4: { wide: 13.5, tall: T, seams: [[0], [0]], holes: [W(1.3, 2.8, "v50"), W(4.5, 6.0, "v50"), W(7.6, 9.1, "v50"), W(10.8, 12.3, "v50")] },
  g4b: { wide: 13.3, tall: T, seams: [[0], [0]], holes: [W(1.3, 2.8, "v50"), W(4.4, 5.9, "v50"), W(7.7, 9.2, "v50"), W(10.7, 12.2, "v50")] },
  // 청회색 유리 모서리 + 상부 흰 가로띠/청회색 교대 구간 + 흰 가로 살창 띠
  cblue: { wide: 6.0, tall: T, cap: "cblue", alt: [[0, 6.0, 0, 0.16], [0, 6.0, 2.74, 2.9], [3.65, 3.82, 0, T]], holes: [CW(0.45, 3.25, "v55"), CW(4.45, 5.95, "v50")] },
  cblue2: { wide: 9.7, tall: T, cap: "cblue", alt: [[0, 9.7, 0, 0.16], [0, 9.7, 2.74, 2.9], [3.2, 3.36, 0, T], [6.4, 6.56, 0, T]], holes: [CW(0.15, 3.05, "v50"), CW(3.5, 6.25, "v50"), CW(6.7, 9.5, "v50")] },
  bandg: { wide: 4.8, tall: T, tile: true, cap: "plain", alt: [[0, 4.8, 0, 0.96], [0, 4.8, 2.88, T]], holes: [win(0.2, 2.15, 1.0, 2.8, "v50", { deep: 0.12 }), win(2.6, 4.55, 1.0, 2.8, "v50", { deep: 0.12 })] },
  louv: { wide: 3.0, tall: T, tile: true, cap: "louv", alt: LOUV_BARS, seams: [[], [0.24, 2.8]] },
  mlouv: { wide: 2.4, tall: T, tile: true, cap: "mlouv", alt: MLOUV_BARS, seams: [[0], [0]] },
  // 다) 114·115·112동 전용
  pair115: { wide: 6.7, tall: T, seams: [[0], [0]], holes: [W(0.85, 2.95, "v50"), W(4.4, 5.75, "h40", { panes: 1 })] },
  pdoor: { wide: 2.2, tall: T, seams: [[0], [0]], holes: [W(0.35, 1.85, "v50", { deep: 0.35 })] },
  void2: { wide: 6.7, tall: T * 2, seams: [[0], [0, T]], alt: [[0.85, 2.95, 0.1, T + 0.15], [4.4, 5.75, 0.1, T + 0.15]] },
  gbframe: { wide: 7.4, tall: T, seams: [[0], [0]], alt: [[0, 0.14, 0, T]] },
  // 가·나) 104·119·120·106·109동 전용
  w106: { wide: 8.5, tall: T, seams: [[0], [0]], holes: [W(0.45, 3.95, "v50 h36")] },
  w106s: { wide: 6.1, tall: T, seams: [[0], [0]], holes: [SQ(1.8, 3.5, 0.8, 2.3)] },
  p3: { wide: 14.0, tall: T, seams: [[0], [0]], holes: [W(0.8, 3.4, "v50"), W(5.0, 7.6, "v50"), W(9.4, 13.4, "v50 h36")] },
  w119: { wide: 4.5, tall: T, seams: [[0], [0]], holes: [W(0.4, 1.65, "h40", { panes: 1 }), W(2.45, 3.85, "v55")] },
  w119r: { wide: 4.0, tall: T, seams: [[0], [0]], holes: [W(0.6, 3.35, "v50 h36")] },
  w120s: { wide: 5.7, tall: T, seams: [[0], [0]], holes: [SQ(3.5, 4.7, 1.0, 2.05)] },
  w120w: { wide: 7.3, tall: T, seams: [[0], [0]], holes: [SQ(5.4, 6.5, 1.0, 2.05)] },
  n5: { wide: 10.8, tall: T, cap: "plain", alt: [[0, 10.8, 0, 0.16], [0, 10.8, 2.8, T]], holes: [SQ(0.55, 1.85, 0.9, 2.15), SQ(2.6, 3.9, 0.9, 2.15), SQ(4.65, 5.95, 0.9, 2.15), SQ(6.7, 8.0, 0.9, 2.15), SQ(8.75, 10.05, 0.9, 2.15)] },
  notch2: { wide: 6.6, tall: T * 2, tile: true, alt: [[0, 0.55, 0, T * 2], [0, 6.6, 0, 0.35], [0, 6.6, T * 2 - 0.35, T * 2]], holes: [win(0.55, 6.6, 0.35, T * 2 - 0.35, "v50", { deep: 0.6, lean: 0.4 })] },
  // 바) 101·121동 회색 격자 랜드마크 탑 + 중층부 2층 개방 홈(기둥 넷, 유리 반사 없는 깊은 그늘)
  tgrid3: { wide: 9.6, tall: T, cap: "tgrid3", alt: [[0, 9.6, 0, 0.3], [0, 9.6, 2.76, T]], holes: [CW(0.32, 2.9, "v50 h38"), CW(3.52, 6.1, "v50 h38"), CW(6.72, 9.28, "v50 h38")] },
  tgrid2: { wide: 6.8, tall: T, cap: "tgrid2", alt: [[0, 6.8, 0, 0.3], [0, 6.8, 2.76, T]], holes: [CW(0.32, 2.9, "v50 h38"), CW(3.42, 6.48, "v50 h38")] },
  tgridt: { wide: 6.4, tall: T, tile: true, cap: "tgridt", alt: [[0, 6.4, 0, 0.3], [0, 6.4, 2.76, T]], holes: [CW(0.3, 2.88, "v50 h38"), CW(3.5, 6.08, "v50 h38")] },
  tnotch: { wide: 4.5, tall: T * 2, tile: true, alt: [[0, 0.56, 0, T * 2], [0, 4.5, 0, 0.45], [0, 4.5, T * 2 - 0.55, T * 2]], seams: [[0.56], [0.45, T * 2 - 0.55]] },
  // 사) 122·123·102·101 저층동 + 다리 밑 밤색 유리벽
  nbalc: { wide: 6.5, tall: T, seams: [[0], [0]], holes: [W(0.45, 2.6, "v50"), W(3.7, 5.9, "v50")], out: zigBalc(0.25, 0.25, 1.2) },
  nwide: { wide: 8.5, tall: T, seams: [[0], [0]], holes: [W(0.6, 4.1, "v50 h36"), W(5.1, 7.6, "v50")] },
  och2: { wide: 6.5, tall: T * 2, seams: [[0], [0, T]], alt: [[0.55, 2.9, 0.16, T * 1.85], [3.6, 5.95, T + 0.16, T * 2 - 0.14], [3.6, 5.95, 0.2, T - 0.2]], holes: [W(0.75, 2.7, "v50", { deep: 0.75 }), W(3.8, 5.75, "v50", { y0: T + LOW, y1: T + HIGH, deep: 0.75 })] },
  bgrid: { wide: 3.2, tall: T, tile: true, cap: "bgrid", alt: [[0, 0.14, 0, T], [0, 3.2, 0, 0.22], [0, 3.2, 2.84, T]], holes: [CW(0.18, 3.02, "v50 h38")] },
  // 마·아) 105·108 지그재그 발코니 + 107·110·111·113 2층 흰 액자 격자
  zbalc: { wide: 7.4, tall: T, seams: [[0], [0]], holes: [W(0.5, 3.2, "v50 h36"), W(4.2, 6.9, "v50 h36")], out: zigBalc(0.3, 0.3, 1.3) },
  wframe2: { wide: 6.4, tall: T * 2, tile: true, seams: [[0], [0, T]], alt: [[0.32, 2.98, 0.28, T * 2 - 0.28], [3.42, 6.08, 0.28, T * 2 - 0.28]], holes: [W(0.52, 2.78, "v50"), W(0.52, 2.78, "v50", { y0: T + LOW, y1: T + HIGH }), W(3.62, 5.88, "v50"), W(3.62, 5.88, "v50", { y0: T + LOW, y1: T + HIGH })] },
  // 옥상 푸른 유리 발광 상자 격자 + mass 단차 벽면용 반복 칸
  cgrid: { wide: 2.2, tall: T, tile: true, cap: "cgrid", alt: [[0, 0.1, 0, T], [0, 2.2, 0, 0.12], [0, 2.2, 1.0, 1.09], [0, 2.2, 2.02, 2.11]] },
  w2t: { wide: 6.1, tall: T, tile: true, seams: [[0], [0]], holes: [W(0.55, 2.15, "v55"), W(3.35, 4.95, "v55")] },
  zbalct: { wide: 7.4, tall: T, tile: true, seams: [[0], [0]], holes: [W(0.5, 3.2, "v50 h36"), W(4.2, 6.9, "v50 h36")], out: zigBalc(0.3, 0.3, 1.3) },
  stair: { wide: 2.4, tall: T, seams: [[0], [0]], holes: [SQ(0.65, 1.75, 0.95, 2.0)] },
  // 땅에서 1층 바닥까지: 검은 격자창, 넓은 유리, 살창, 유리문 반쪽(뒤집은 것과 짝)
  gwin: { wide: 3.7, tall: P, seams: [[0], [0.9, 3.74, 4.67]], holes: [LB(0.8, 2.9, 0.12, 2.96, "v50 h20 h40 h60 h80")] },
  gwide: { wide: 5.0, tall: P, seams: [[0], [3.74, 4.67]], holes: [LB(0.45, 4.55, 0.12, 3.2, "v25 v50 v75 h78")] },
  glouv: { wide: 3.7, tall: P, seams: [[0], [0.9, 3.74, 4.67]], holes: [slit(0.7, 3.0, 0.3, 2.96)] },
  gdoor: { wide: 3.2, tall: P, seams: [[], [4.67]], holes: [LB(0.24, 3.2, 0, 3.42, "v33 v66.5 v99.2 h75", 0.5)], out: portal },
  ribbon: { wide: 4, tall: 0.9, seams: [[0], [0.3, 0.6]] },
};

// ── 색 ──────────────────────────────────────────────────────

const paints = {
  white: { wall: "#DCDDD9", alt: "#A0A2A0", frame: "#1E2228", glass: "#1E2D3C", shine: 0.16, gloss: 0.04, wear: 0.05, print: 0.1 },
  wframe: { wall: "#D8D9D5", alt: "#3E3D42", frame: "#1B1E24", glass: "#1D2C3B", shine: 0.16, gloss: 0.04, wear: 0.05, print: 0.1 },
  lgrey: { wall: "#B9B7B2", alt: "#1D1B1F", frame: "#1E2228", glass: "#1E2D3C", shine: 0.16, gloss: 0.04, wear: 0.05, print: 0.1 },
  gable: { wall: "#8A8782", alt: "#D8D9D5", frame: "#1E2228", glass: "#1E2D3C", shine: 0.14, gloss: 0.04, wear: 0.05, print: 0.12 },
  plum: { wall: "#59455E", alt: "#433447", frame: "#1B1E24", glass: "#233343", shine: 0.18, gloss: 0.05, wear: 0.04, print: 0.09 },
  char: { wall: "#555253", alt: "#3A3839", frame: "#1A1D22", glass: "#1E2D3C", shine: 0.16, gloss: 0.05, wear: 0.04, print: 0.09 },
  pchar: { wall: "#5A5152", alt: "#3D3738", frame: "#1A1D22", glass: "#1E2D3C", shine: 0.16, gloss: 0.05, wear: 0.04, print: 0.09 },
  navy: { wall: "#4B4F56", alt: "#33373D", frame: "#181C22", glass: "#1C2B3A", shine: 0.18, gloss: 0.07, wear: 0.04, print: 0.08 },
  bchar: { wall: "#574E48", alt: "#3F3833", frame: "#1A1D22", glass: "#1E2C3A", shine: 0.16, gloss: 0.05, wear: 0.05, print: 0.1 },
  ochre: { wall: "#7F6A52", alt: "#28221D", frame: "#1E2228", glass: "#1E2C3A", shine: 0.16, gloss: 0.05, wear: 0.05, print: 0.11 },
  blue: { wall: "#415465", skin: SHEET, alt: "#28323C", frame: "#191F26", glass: "#1C2E3F", shine: 0.24, gloss: 0.36, altGloss: 0.12, wear: 0.03, print: 0 },
  bluew: { wall: "#435769", skin: SHEET, alt: "#D8D9D5", frame: "#191F26", glass: "#203446", shine: 0.24, gloss: 0.34, altGloss: 0.04, wear: 0.03, print: 0 },
  tgrid: { wall: "#6B6A67", skin: SHEET, alt: "#85847F", frame: "#2A2D31", glass: "#20303E", shine: 0.2, gloss: 0.2, altGloss: 0.06, wear: 0.04, print: 0.06 },
  bglass: { wall: "#5C544E", skin: SHEET, alt: "#413B36", frame: "#1A1D21", glass: "#222E3A", shine: 0.22, gloss: 0.28, altGloss: 0.1, wear: 0.03, print: 0.04 },
  brick: { wall: "#4B4542", skin: GRANITE, alt: "#352F2D", frame: "#181B1F", glass: "#223140", shine: 0.14, gloss: 0.1, wear: 0.05, print: 0.24 },
  lstone: { wall: "#9E9F9C", skin: GRANITE, alt: "#7C7D7A", frame: "#1D2126", glass: "#223140", shine: 0.14, gloss: 0.1, wear: 0.05, print: 0.22 },
  wlouv: { wall: "#D8D9D5", alt: "#6E7274", frame: "#2B3036", glass: "#223242", gloss: 0.06, wear: 0.04, print: 0.06, lamp: 0.44 },
  crown: { wall: "#9AC0DC", skin: SHEET, alt: "#24303B", frame: "#1D252D", glass: "#769BB8", shine: 0.28, gloss: 0.42, altGloss: 0.14, wear: 0.02, print: 0, lamp: 1.15 },
  notch: { wall: "#181B20", alt: "#6B6D6B", frame: "#121519", glass: "#141A22", shine: 0.04, gloss: 0.02, wear: 0.04, print: 0.06 },
  slab: { wall: "#D7D8D4", gloss: 0.04, wear: 0.04, print: 0.1 },
  teal: { wall: "#20948C", gloss: 0.12, wear: 0.02, print: 0, lamp: 0.72 },
  roof: { wall: "#B4B6B4", skin: GRAVEL, wear: 0.18, print: 0.25 },
  sedum: { wall: "#68744A", skin: SEDUM, wear: 0.1 },
  mech: { wall: "#6D706E", alt: "#383B3A", gloss: 0.08, wear: 0.06, print: 0.1 },
  dark: { wall: "#2B2F35", gloss: 0.08, wear: 0.04, print: 0.06 },
  // 1층: 안이 들여다보이는 맑은 유리를 낀 돌벽, 흰 금속 띠와 그 안쪽, 가는 등, 현관 앞 돌
  gstone: { wall: "#4B4542", skin: GRANITE, alt: "#352F2D", frame: "#15171A", glass: "#C9D2D3", shine: 0.1, gloss: 0.1, wear: 0.05, print: 0.24 },
  ribbon: { wall: "#E4E3DF", gloss: 0.1, wear: 0.03, print: 0.04, lamp: 0.14 },
  ribin: { wall: "#EFE3D1", wear: 0.02, print: 0.04, lamp: 0.55 },
  led: { wall: "#FFD9A6", wear: 0, print: 0, lamp: 3 },
  step: { wall: "#A9A7A2", skin: GRANITE, wear: 0.08, print: 0.3 },
};

// ── 공통 벽 배치 묶음 ───────────────────────────────────────

// 라) 116·118·117동 앞면·옆면
const RA_FRONT_116 = [
  "dots:7.1@brick w2:6.1@brick pwide:6.8@brick g4:13.5@lstone cblue:6.0@blue",
  "^1 dots:7.1@brick w2:6.1@brick pwide:6.8@plum g4:13.5@lstone cblue:6.0@blue",
  "^2 dots:7.1@brick w2:6.1@brick pwide:6.8@plum g4:13.5@white cblue:6.0@blue",
  "^3 dots:7.1@char w2:6.1@white pwide:6.8@plum g4:13.5@white cblue:6.0@blue",
  "^23 dots:7.1@char w2:6.1@white pwide:6.8@plum bandg:19.5@bluew",
  "^27 dots:7.1@char w2:6.1@white pwide:6.8@plum w2:6.8@plum louv:12.7@wlouv",
  "^28 dots:7.1@char w2:6.1@white pwide:6.8@plum w2:6.8@plum _@plum",
].join(" | ");

const RA_SIDE_BLUE = [
  "cblue2:9.7@blue plain:1.3@white",
  "^23 bandg:9.7@bluew plain:1.3@white",
  "^27 louv:9.7@wlouv plain:1.3@wlouv",
].join(" | ");

const RA_FRONT_118 = [
  "w118l:5.7@brick plain:0.8@pchar w2:6.5@lstone w118b:8.5@lstone pwide:7.9@brick g4b:13.3@lstone cblue:8.1@blue",
  "^2 w118l:5.7@lgrey plain:0.8@pchar w2:6.5@lstone w118b:8.5@lstone pwide:7.9@plum g4b:13.3@white cblue:8.1@blue",
  "^3 w118l:5.7@lgrey plain:0.8@pchar w2:6.5@white w118b:8.5@white pwide:7.9@plum g4b:13.3@white cblue:8.1@blue",
  "^23 w118l:5.7@lgrey plain:0.8@pchar w2:6.5@white w118b:8.5@white pwide:7.9@plum bandg:21.4@bluew",
  "^27 w118l:5.7@lgrey plain:0.8@pchar w2:6.5@white w118b:8.5@white pwide:7.9@plum w2:6.8@plum louv:14.6@wlouv",
  "^28 w118l:5.7@lgrey plain:0.8@pchar w2:6.5@white w118b:8.5@white pwide:7.9@plum w2:6.8@plum _@plum",
].join(" | ");

const RA_FRONT_117 = [
  "dots:6.2@brick w2:5.6@brick pwide:6.2@brick g4:10.5@lstone cblue:5.8@blue",
  "^2 dots:6.2@brick w2:5.6@brick pwide:6.2@plum g4:10.5@white cblue:5.8@blue",
  "^3 dots:6.2@char w2:5.6@white pwide:6.2@plum g4:10.5@white cblue:5.8@blue",
  "^23 dots:6.2@char w2:5.6@white pwide:6.2@plum bandg:16.3@bluew",
  "^27 dots:6.2@char w2:5.6@white pwide:6.2@plum w2:5.2@plum louv:11.1@wlouv",
  "^28 dots:6.2@char w2:5.6@white pwide:6.2@plum w2:5.2@plum _@plum",
].join(" | ");

// 다) 114·115·112동 (24벽 동일 윤곽)
function makeDa(floors, voidAt, pcharH) {
  const f11 = [
    "pair115:6.7@brick pdoor:2.2@brick",
    "^3 pair115:6.7@lgrey pdoor:2.2@pchar",
    `^${pcharH} pair115:6.7@lgrey plain:2.2@lgrey`,
    `^${voidAt} void2:6.7@lgrey plain:2.2@lgrey`,
    `^${voidAt + 2} pair115:6.7@lgrey plain:2.2@lgrey`,
    `^${floors - 3} plain@white`,
    `^${floors - 2} pair115:6.7@lgrey plain:2.2@lgrey`,
    `^${floors - 1} louv@wlouv`,
  ].join(" | ");
  const f12 = `=3 plain:7.2@pchar _@white | ^${pcharH} plain@pchar`;
  const f5 = "=3 cblue:6.0@blue g4:12.6@white pwide:6.8@plum | ^-1 louv:18.6@wlouv plain:6.8@plum";
  const f13 = "=3 plain:1.6@white w1:3.6@white plain:5.0@white | ^-1 louv@wlouv";
  return {
    0: "=3 w2@white dots@char",
    2: "=3 w2@white w1@char",
    4: "=3 w1@char",
    5: f5,
    6: "=3 w2@white",
    8: "=3 w1@white",
    10: "=3 w1@lgrey",
    11: f11,
    12: f12,
    13: f13,
    15: "=3 w1@char",
    17: "=3 w2@white",
    21: "=3 w2@char",
  };
}

// 가) 104·119·120 탑 공통 벽(0..15)
const GA_BASE = {
  0: "=4 w2:6.5@white pwide:7.6@plum w2:8.0@white | ^20 plain@pchar | ^21 w2:6.5@white pwide:7.6@plum w2:8.0@white",
  2: "=4 w2@white | ^20 plain@pchar | ^21 w2@white",
  3: "=4 w1@char",
  5: "=4 w119:4.5@char w119r:5.0@white | ^20 w119:4.5@char plain:5.0@pchar | ^21 w119:4.5@char w119r:5.0@white",
  7: "=4 w119:4.5@char w119r:4.0@white | ^20 w119:4.5@char plain:4.0@pchar | ^21 w119:4.5@char w119r:4.0@white",
  9: "=4 w119r:4.0@white w1:2.0@white | ^20 plain@pchar | ^21 w119r:4.0@white w1:2.0@white",
  10: "=4 w1@white | ^20 plain@pchar | ^21 w1@white",
  12: "=4 w2@white | ^20 plain@pchar | ^21 w2@white",
  14: "=4 w1:3.1@white w2:8.0@lgrey | ^20 plain:3.1@pchar plain:8.0@pchar | ^21 w1:3.1@white w2:8.0@lgrey",
};

const GA_TOWER = {
  ...GA_BASE,
  16: "=4 w2@white",
  18: "=4 w1@white",
  21: "=4 w2s@white | ^-1 plain@char",
  23: "=4 w2:6.5@bchar w2:6.6@navy | ^17 w2:6.5@bchar notch2:6.6@notch | ^19 w2:6.5@bchar w2:6.6@navy | ^-1 plain@char",
  25: "=4 w2s@white | ^-1 plain@char",
};

const GA_120 = {
  ...GA_BASE,
  16: "=4 w1@char",
  17: [
    "w120s:5.7@brick w120w:7.3@lstone n5:10.8@navy",
    "^2 w120s:5.7@char w120w:7.3@white n5:10.8@blue",
    "^22 w120s:5.7@char bandg:18.1@bluew",
    "^24 w120s:5.7@char _@char",
  ].join(" | "),
  18: "=2 n5@blue | ^22 bandg@bluew",
  19: "=2 plain:3.0@bchar pwide:7.5@bchar nbalc:6.5@white plain:3.0@ochre",
  20: "=2 w1@bchar",
  21: "=4 w1@white | ^-1 plain@char",
  23: "=4 w2@white | ^-1 plain@char",
  25: "=4 w1:3.2@bchar w2:10.0@navy | ^17 w1:3.2@bchar notch2:10.0@notch | ^19 w1:3.2@bchar w2:10.0@navy | ^-1 plain@char",
  27: "=4 w2s@white | ^-1 plain@char",
};

// 나) 106·109동 (30벽 동일 윤곽 — 6~7번 벽 사이 자두빛 세로 덩어리)
const NA_TOWER = {
  0: "=3 w2:8.0@white pwide:8.8@plum w2:8.0@white | ^17 plain@pchar | ^18 w2:8.0@white pwide:8.8@plum w2:8.0@white",
  2: "=3 w2@white",
  5: "=3 w2:5.2@white w2:4.8@plum | ^17 plain:5.2@pchar w2:4.8@plum | ^18 w2:5.2@white w2:4.8@plum",
  6: "=3 plain@plum",
  7: "=3 w1:3.8@plum w106:4.7@white | ^17 w1:3.8@plum plain:4.7@pchar | ^18 w1:3.8@plum w106:4.7@white",
  8: "=3 plain@plum",
  9: "=3 w106s@white | ^17 plain@pchar | ^18 w106s@white",
  12: "=3 w2@white | ^17 plain@pchar | ^18 w2@white",
  14: "=3 dots:6.0@char w2:9.3@white | ^17 plain:6.0@char plain:9.3@pchar | ^18 dots:6.0@char w2:9.3@white",
  15: "=3 w1:5.6@white p3:14.0@plum w1:6.6@white | ^17 plain:5.6@pchar p3:14.0@plum plain:6.6@pchar | ^18 w1:5.6@white p3:14.0@plum w1:6.6@white",
  18: "=3 w1@white",
  20: "=3 w1@white",
  21: "=3 w2@white",
  24: "=3 w1@char",
  25: "=3 w2:6.5@white pwide:6.5@plum w2:6.0@char",
  27: "=3 w2:6.1@white w2:6.2@navy",
  29: "=3 w2s@white",
};

// 바) 121·101동 회색 격자 랜드마크 탑 (16~17층 개방 홈)
const GRID_121_FRONT = [
  "tgrid2:6.5@tgrid tgrid3:7.9@tgrid plain:3.1@notch tgrid3:7.9@tgrid tgrid2:6.5@tgrid",
  "^15 tgrid2:3.2@tgrid tnotch:25.5@notch tgrid2:3.2@tgrid",
  "^17 tgrid2:6.5@tgrid tgrid3:9.6@tgrid tgrid3:9.6@tgrid tgrid2:6.2@tgrid",
].join(" | ");

const GRID_121_SIDE = "tgrid3:11.2@tgrid tgrid3:11.2@tgrid tgrid3:11.2@tgrid | ^15 tnotch@notch | ^17 tgrid3:11.2@tgrid tgrid3:11.2@tgrid tgrid3:11.2@tgrid";

const GRID_101_FRONT = [
  "tgrid3:9.7@tgrid plain:3.0@notch tgrid3:9.7@tgrid",
  "^15 tnotch@notch",
  "^17 tgrid3:11.2@tgrid tgrid3:11.2@tgrid",
].join(" | ");

const WALLS = {
  101: {
    0: "=1 bgrid@bglass | ^8 nwide@navy",
    1: "=1 bgrid@bglass | ^8 nwide@navy",
    3: "=1 w2@white nbalc@navy",
    4: "tgrid3:10.0@tgrid tgrid3:9.6@tgrid tgrid3:9.6@tgrid tgrid3:9.6@tgrid | ^15 tnotch@notch | ^17 tgrid3:10.0@tgrid tgrid3:9.6@tgrid tgrid3:9.6@tgrid tgrid3:9.6@tgrid",
    5: GRID_121_FRONT,
    6: GRID_121_SIDE,
    7: GRID_101_FRONT,
    8: "tgrid2:8.8@tgrid tgrid2:8.9@tgrid | ^15 tnotch@notch | ^17 tgrid2:8.8@tgrid tgrid2:8.9@tgrid",
    9: [
      "w2:6.5@white och2:6.5@ochre bgrid:3.0@bglass nwide:7.0@navy bgrid:7.0@bglass",
      "^9 w2:6.5@white och2:6.5@ochre bgrid:3.0@bglass nwide:7.0@navy nwide:7.0@navy",
    ].join(" | "),
  },
  121: {
    0: GRID_121_SIDE,
    1: GRID_121_FRONT,
    2: GRID_121_SIDE,
    3: GRID_121_FRONT,
  },
  122: {
    0: "=1 bgrid@bglass | ^10 nwide@navy",
    1: "=2 nbalc:11.4@navy w2:11.4@white",
    2: "=2 w1@navy",
    3: "=2 w2@white",
    4: "=2 w2:8.0@white nbalc:8.0@navy nwide:7.3@navy",
    5: "=2 w1@navy",
    8: "=2 nbalc@navy w1@white",
    9: "=2 w2:8.0@white nwide:7.9@navy",
    10: "=2 w2@navy w1@white",
    12: "=2 w2:10.0@white nbalc:12.0@navy w2:10.0@white nwide:9.3@navy",
    13: [
      "plain:2.0@navy w2:8.0@white nbalc:6.5@navy nwide:8.5@navy bgrid:13.5@bglass",
      "^10 plain:2.0@navy w2:8.0@white nbalc:6.5@navy nwide:8.5@navy nwide:13.5@navy",
    ].join(" | "),
  },
  123: {
    0: "=2 w2:10.0@white nbalc:12.0@navy w2:10.0@white nbalc:12.0@navy w2:7.2@white",
    1: "=2 nbalc:7.5@navy w2:7.0@white",
    2: "=2 nwide:11.0@navy w2:12.0@white nbalc:12.2@navy",
    3: "=2 w2@navy",
    4: "=2 w1@white",
    5: "=2 nbalc:8.5@navy w2:8.0@white",
    6: "=1 bgrid@bglass | ^10 nwide@navy",
    7: [
      "bgrid:11.5@bglass nbalc:9.0@navy och2:5.5@ochre w2:7.0@white w1:3.3@navy",
      "^10 nwide:11.5@navy nbalc:9.0@navy och2:5.5@ochre w2:7.0@white w1:3.3@navy",
    ].join(" | "),
  },
  102: {
    0: "=2 w2@white",
    2: "=2 w2:10.0@white nbalc:12.0@navy w2:10.0@white nwide:9.6@navy",
    3: "=2 w2@navy",
    4: "=2 w2@white w1@navy",
    6: "=2 nbalc@navy",
    8: "=2 w2:8.2@white nbalc:8.2@navy",
    9: "=2 w2@navy",
    10: "=2 w1@white",
    11: "=2 nbalc:8.6@navy w2:8.0@white",
    12: "=1 bgrid@bglass | ^9 nwide@navy",
    13: [
      "bgrid:6.5@bglass nwide:6.0@navy nbalc:7.0@navy nbalc:6.8@navy w2:6.6@white",
      "^9 nwide:6.5@navy nwide:6.0@navy nbalc:7.0@navy nbalc:6.8@navy w2:6.6@white",
    ].join(" | "),
  },
  // 자) 103동
  103: {
    0: "=2 wframe2:12.8@wframe nbalc:13.0@char w2:7.0@ochre w2:6.3@white",
    1: "=2 plain@white",
    2: "=2 w2@white",
    4: "=2 nbalc@char",
    6: "=2 w2:6.0@white nbalc:5.7@ochre",
    9: "=3 w2:8.0@white pwide:8.3@bchar w2:8.0@white",
    11: "=3 w2@white",
    14: "=3 w2@ochre",
    16: "=3 w2:8.0@white nbalc:8.0@bchar",
    18: "=3 w2@white",
    19: "=3 w2:6.4@white w1:3.5@ochre",
    21: "=3 w2:5.2@bchar plain:4.6@bchar w1:3.4@char",
    23: "=2 nbalc:4.5@char w1:3.8@ochre",
    24: "=2 nbalc:8.0@char w2:6.5@ochre w2:7.0@white",
    27: "=2 nbalc:6.4@char w2:6.0@ochre",
  },
  // 마) 105·108동 (높은 탑 + 길고 낮은 날개, 지그재그 발코니)
  105: {
    0: "=2 plain:6.0@white wframe2:14.0@wframe",
    1: "=3 w2:7.6@navy zbalc:10.0@white zbalc:10.0@white w2:6.4@char zbalc:9.2@white w2:6.4@char zbalc:10.4@white w2:9.2@navy",
    3: "=3 w2@navy",
    4: "=3 w2:8.0@white pwide:7.6@plum w2:8.0@white cblue:6.5@blue | ^-1 louv@wlouv",
    5: "=3 w2@white",
    7: "=3 w2:6.8@white w2:7.1@bchar w2:6.8@white",
    8: "=3 w2:6.4@navy zbalc:6.4@white w2:6.4@navy",
    9: "=3 w2:10.0@white zbalc:11.0@white w2:10.0@char zbalc:10.4@white",
    12: "=2 w2@white w1@char",
    13: "=2 plain@white",
  },
  108: {
    0: "=2 plain:6.8@lgrey w1:4.0@white | ^-1 plain@char",
    1: "=3 w2:8.5@white zbalc:9.0@white w2:8.5@char zbalc:9.5@white",
    3: "=3 w2:7.0@char pwide:7.4@plum zbalc:7.4@white w2:7.0@white",
    4: "=3 w2:6.4@white pwide:6.4@plum cblue:6.4@blue | ^-1 louv@wlouv",
    5: "=3 w2@white",
    6: "=3 w2@white w1@char",
    7: "=3 w2:5.2@white w2:5.0@bchar",
    9: "=3 w2:6.8@white w2:6.8@navy",
    11: "=3 w2@white",
    12: "=3 w2:7.2@navy zbalc:7.1@white w2:7.2@char",
    13: "=2 zbalc:8.0@white w2:7.8@white",
    15: "=2 w2@char w1@white",
    17: "=2 wframe2@wframe",
  },
  // 아) 107·110·111·113동 (2층 흰 액자 틀 + 베이지회색 옆벽 + 꼭대기 짙은 띠)
  107: {
    0: "=2 wframe2:12.8@wframe plain:2.8@white wframe2:12.8@wframe w2:6.5@char wframe2:12.8@wframe plain:6.2@lgrey | ^-1 w2:47.7@char plain:6.2@lgrey",
    1: "=2 plain@lgrey | ^-1 louv@wlouv",
    2: "=2 w2@white zbalc@white",
    4: "=2 w2@white",
    6: "=2 w2:6.5@white zbalc:6.9@white w2:6.5@char",
    9: "=2 zbalc:9.0@white w2:9.0@white zbalc:9.1@white",
    10: "=2 plain@lgrey | ^-1 louv@wlouv",
    11: "=2 wframe2@wframe | ^-1 w2@char",
    13: "=2 w2@white",
    15: "=2 wframe2@wframe | ^-1 w2@char",
    17: "=2 w2@white",
  },
  110: {
    0: "=2 plain:3.6@white wframe2:19.2@wframe plain:6.4@lgrey | ^-1 w2:22.8@char plain:6.4@lgrey",
    1: "=2 plain@lgrey | ^-1 louv@wlouv",
    2: "=2 w2:7.8@white zbalc:7.8@white",
    3: "=2 zbalc:8.2@white w2:8.1@white zbalc:8.2@white",
    4: "=2 plain@lgrey | ^-1 louv@wlouv",
    5: "=2 w2@white",
    7: "=2 plain:4.6@lgrey wframe2:19.2@wframe plain:4.0@white | ^-1 plain:4.6@lgrey w2:23.2@char",
  },
  111: {
    0: "=2 plain:4.0@lgrey wframe2:12.8@wframe w2:6.0@char wframe2:12.8@wframe plain:4.0@white | ^-1 plain:4.0@lgrey w2:35.6@char",
    1: "=2 plain@lgrey | ^-1 louv@wlouv",
    3: "=2 w2@white",
    5: "=2 w2@white",
    7: "=2 zbalc:7.8@white w2:7.8@white",
    8: "=2 plain@lgrey | ^-1 louv@wlouv",
    9: "=2 w2@white",
    11: "=2 w2@white",
    13: "=2 w2@char",
    15: "=2 zbalc@white",
    16: "=2 w2@white",
    18: "=2 zbalc@white",
    20: "=2 w2@white",
    22: "=2 w2@white",
    23: "=2 plain@lgrey",
  },
  113: {
    0: "=2 plain:7.2@lgrey w2:9.6@white | ^-1 louv@wlouv",
    1: "=2 wframe2:12.8@wframe w2:6.0@char wframe2:12.8@wframe w2:6.5@plum wframe2:12.8@wframe plain:6.4@lgrey | ^-1 w2:50.9@char plain:6.4@lgrey",
    2: "=2 plain@lgrey | ^-1 louv@wlouv",
    3: "=2 w2@white",
    5: "=2 zbalc:8.7@white w2:8.7@white",
    7: "=2 w2@char",
    9: "=2 zbalc:8.2@white w2:8.0@white zbalc:8.2@white",
  },
  104: GA_TOWER,
  119: GA_TOWER,
  120: GA_120,
  106: NA_TOWER,
  109: NA_TOWER,
  116: {
    0: "=3 dots:7.1@char w2:6.8@white pwide:6.8@plum w2:7.1@white",
    2: "=3 w2:6.2@white dots:6.1@char w2:6.2@white",
    3: RA_FRONT_116,
    4: RA_SIDE_BLUE,
    5: "=3 w2@white | ^23 bandg@bluew | ^27 louv@wlouv",
    6: "=3 w1@white | ^23 bandg@bluew | ^27 louv@wlouv",
    7: "=3 w2@white | ^23 bandg@bluew | ^27 louv@wlouv",
    8: "=3 w1@plum",
    9: "=3 w2@white",
    10: "=3 w2@char w1@white",
    12: "=3 w2@white pwide@plum",
    13: "=3 w2@white",
    14: "=3 w2@white w1@char",
    17: "=3 w2@char",
    19: "=3 w2@white",
  },
  118: {
    0: "=3 w2:8.0@white dots:7.2@char w2:10.0@white pwide:7.6@plum w2:8.0@white dots:8.0@char",
    1: RA_FRONT_118,
    2: RA_SIDE_BLUE,
    3: "=3 w2@white | ^23 bandg@bluew | ^27 louv@wlouv",
    4: "=3 w1@white | ^23 bandg@bluew | ^27 louv@wlouv",
    5: "=3 w2@white | ^23 bandg@bluew | ^27 louv@wlouv",
    6: "=3 w1@plum",
    7: "=3 w2@white",
    9: "=3 w2@white",
    10: "=3 w2@char",
    11: "=3 w1@white",
    12: "=3 w2@white pwide@plum w1@white",
    13: "=3 w1@char",
    14: "=3 w1@white",
    16: "=3 w2@char",
    17: "=3 w1@white",
    19: "=3 w2@char",
  },
  117: {
    0: "=3 w2:8.0@white dots:7.2@char w2:10.0@white pwide:7.6@plum w2:8.0@white dots:7.8@char",
    1: RA_FRONT_117,
    3: "=3 cblue2:9.9@blue plain:1.3@white | ^23 bandg:9.9@bluew plain:1.3@white | ^27 louv@wlouv",
    4: "=3 cblue2:12.6@blue plain:1.3@white | ^23 bandg:12.6@bluew plain:1.3@white | ^27 louv@wlouv",
    7: "=3 w2@white | ^23 bandg@bluew | ^27 louv@wlouv",
    9: "=3 w2@white",
    11: "=3 w2@white",
    12: "=3 w2@char",
    14: "=3 w2@white pwide@plum w1@white",
    18: "=3 w2@char",
    21: "=3 w2@white",
  },
  114: makeDa(26, 12, 11),
  115: makeDa(33, 16, 15),
  112: makeDa(32, 16, 15),
};

function plan(block, w, faces) {
  const known = WALLS[block.name] || {};
  return faces.map((f, i) => {
    const fallback = f.long < 3.6 ? "_" : f.long < 6.5 ? "=3 w1@white" : f.long < 12 ? "=3 w2@white" : "=3 w2@white dots@char w2@white";
    return storeys(known[i] ?? fallback, f.levels, "white", 0, "brick");
  });
}

// 1층 벽의 글: 현관마다 유리문 한 쌍, 사이는 폭에 맞춘 창과 살창, 돌벽이다
const GROUND = ["gwin", "gwin", "gwide", "gwin", "glouv", "gwin", "gwin", "_"];
function foot(block, w, faces) {
  return faces.map((f, i) => {
    const words = [];
    let at = 0;
    const fill = (to) => {
      const long = to - at, n = Math.round(long / 3.9);
      for (let k = 0; k < n && long > 2.7; k++) words.push(`${GROUND[(+block.name * 3 + i * 5 + k) % GROUND.length]}:${(long / n).toFixed(2)}@gstone`);
      if (long > 0.05 && (long <= 2.7 || !n)) words.push(`_:${long.toFixed(2)}`);
      at = to;
    };
    for (const s of block.doors.filter(([wall]) => wall === i).map(([, s]) => s).sort((a, b) => a - b)) {
      const half = Math.min(3.2, s - at - 0.2, f.long - s - 0.2);
      fill(s - half);
      words.push(`gdoor:${half.toFixed(2)}@gstone`, `gdoor~:${half.toFixed(2)}@gstone`);
      at = s + half;
    }
    fill(f.long);
    return words.join(" ");
  });
}

// ── 지붕의 높낮이 (mass) ────────────────────────────────────

const DA_GABLE = "gbframe:7.4@gable plain:2.2@white";

const MASS = {
  101: [
    [34, "8-0 7>2.2 7<20.2", "tgridt@tgrid"],
    [32, "8-0 7<2.2", "tgridt@tgrid"],
    [32, "8-0 7>20.2", "tgridt@tgrid"],
    [16, "8+0 7+0", "tgridt@tgrid"],
    [12, "8+0 7-0", "w2t@navy"],
  ],
  121: [
    [29, "3<3.4", "tgridt@tgrid"],
    [31, "3>3.4 3<7.0", "tgridt@tgrid"],
    [33, "3>7.0 3<23.4", "tgridt@tgrid"],
    [31, "3>23.4 3<27.0", "tgridt@tgrid"],
    [29, "3>27.0", "tgridt@tgrid"],
  ],
  122: [
    [12, "13-14.0", "w2t@navy"],
    [14, "13+14.0", "w2t@navy"],
  ],
  123: [
    [12, "7-14.0", "w2t@navy"],
    [14, "7+14.0", "w2t@navy"],
  ],
  102: [
    [12, "13<22.0", "w2t@navy"],
    [10, "13>22.0", "w2t@white"],
  ],
  103: [
    [27, "21<0", "w2t@white"],
    [28, "21>0 21<5.2", "w2t@bchar"],
    [29, "21>5.2 21<9.8", "w2t@bchar"],
    [22, "21>9.8", "w2t@char"],
  ],
  105: [
    [19, "8-0", "zbalct@white"],
    [34, "8+0", "w2t@navy"],
  ],
  108: [
    [20, "12-0", "zbalct@white"],
    [34, "12+0", "w2t@navy"],
  ],
  120: [
    [34, "17<0.2", "w2t@char"],
    [27, "17>0.2 17<5.7", "w120s@char"],
    [24, "17>5.7", "w2t@char", 0.3],
  ],
  116: [
    [33, "3<13.2", "w2t@white"],
    [30, "3>13.2 3<20.0", "w2t@plum"],
    [30, "3>20.0 3<27.0 3+2.8", "w2t@plum"],
    [28, "3>20.0 3<27.0 3-2.8"],
    [28, "3>27.0"],
  ],
  118: [
    [33, "1<21.5", "w2t@white"],
    [30, "1>21.5 1<29.4", "w2t@plum"],
    [30, "1>29.4 1<36.2 1+2.8", "w2t@plum"],
    [28, "1>29.4 1<36.2 1-2.8"],
    [28, "1>36.2"],
  ],
  117: [
    [33, "1<11.8", "w2t@white"],
    [30, "1>11.8 1<18.0", "w2t@plum"],
    [30, "1>18.0 1<23.2 1+2.8", "w2t@plum"],
    [28, "1>18.0 1<23.2 1-2.8"],
    [28, "1>23.2"],
  ],
  115: [
    [15, "12-2.2 12<7.2", "plain@pchar", 0.8],
    [0, "12-2.2 12>7.2", "_", 0.2],
    [33, "12+2.2", DA_GABLE],
  ],
  114: [
    [11, "12-2.2 12<7.2", "plain@pchar", 0.9],
    [0, "12-2.2 12>7.2", "_", 0.2],
    [26, "12+2.2", DA_GABLE],
  ],
  112: [
    [15, "12-2.2 12<7.2", "plain@pchar", 0.8],
    [0, "12-2.2 12>7.2", "_", 0.2],
    [32, "12+2.2", DA_GABLE],
  ],
};
const mass = (block) => MASS[block.name];

// ── 벽 입체 장식: 발코니, 흰 ㄷ자 문틀, 106/109 모서리 L발코니 ──

const PAT_118 = [[1, 3], [0, 2], [], [0, 2], [1, 3], []];

function uPortal(kit, f, s0, s1, y0, y1, color = "slab", rightPost = true) {
  const t = 0.62, out = 0.34, look = kit.flat(color);
  kit.slab(f, s0, s0 + t, 0, out, y0, y1, look, "front left right");
  if (rightPost) kit.slab(f, s1 - t, s1, 0, out, y0, y1, look, "front left right");
  kit.slab(f, s0, s1, 0, out, y1 - t, y1, look, "front left right top under");
}

function trim(kit, f, { from }) {
  const n = kit.block.name;
  if (from === undefined && street(f)) streetRibbon(kit, f);
  // 118동 1번 벽 흰 격자의 엇갈린 유리 발코니 (20층~2층) + ㄷ자 문틀
  if (n === "118" && f.i === 1) {
    const cols = [30.4, 33.5, 36.8, 39.8];
    for (let floor = 19; floor >= 2; floor--) {
      const pick = PAT_118[(19 - floor) % 6];
      const y = kit.height(floor);
      for (const c of pick) balcAt(kit, f, cols[c], cols[c] + 2.1, y, 0.92, "slab", true);
    }
    uPortal(kit, f, 42.4, 50.8, kit.base, kit.height(2), "slab", false);
  }
  if (n === "118" && f.i === 2) {
    kit.slab(f, 0, 2.2, 0, 0.34, kit.height(2) - 0.62, kit.height(2), kit.flat("slab"), "front left right top under");
  }
  if (n === "116" && f.i === 3) uPortal(kit, f, 33.2, 39.5, kit.base, kit.height(2), "slab", false);
  if (n === "116" && f.i === 4) kit.slab(f, 0, 2.2, 0, 0.34, kit.height(2) - 0.62, kit.height(2), kit.flat("slab"), "front left right top under");
  if (n === "117" && f.i === 1) uPortal(kit, f, 28.4, 34.3, kit.base, kit.height(2), "slab", true);

  if (n === "120" && f.i === 17) {
    uPortal(kit, f, 13.0, 23.8, kit.base, kit.height(2), "slab", true);
    const y24 = kit.height(24) + 0.3;
    kit.pane(f, 5.75, 23.75, -0.1, y24, y24 + 1.2, railTint);
  }

  if ((n === "106" || n === "109") && f.i === 9) {
    for (let floor = 3; floor < 15; floor++) {
      const y = kit.height(floor);
      kit.slab(f, 4.1, 6.1, 0, 0.72, y - 0.1, y + 0.14, kit.flat("char"), "front left right top under");
      kit.pane(f, 4.14, 6.06, 0.68, y + 0.14, y + 1.08, railTint);
    }
  }

  if ((n === "114" || n === "115" || n === "112") && f.i === 11) {
    const maxF = n === "114" ? 11 : 15;
    for (let floor = 3; floor < maxF; floor += 2) {
      balcAt(kit, f, f.long - 2.15, f.long - 0.08, kit.height(floor), 1.02, "lgrey", true);
    }
  }
  if ((n === "114" || n === "115" || n === "112") && f.i === 12) {
    const maxF = n === "114" ? 11 : 15, liftH = n === "114" ? 0.9 : 0.8, yTop = kit.height(maxF) + liftH;
    kit.pane(f, 0.05, 7.15, -0.1, yTop, yTop + 1.15, railTint);
    kit.fin(f, 0.05, -2.15, -0.1, yTop, yTop + 1.15, railTint);
    kit.fin(f, 7.15, -2.15, -0.1, yTop, yTop + 1.15, railTint);
    const sideF = { a: kit.at(f, 7.2, 0), b: kit.at(f, 7.2, -2.2), ux: -f.nx, uy: -f.ny, nx: f.ux, ny: f.uy, long: 2.2 };
    for (let floor = 4; floor < maxF; floor += 2) {
      balcAt(kit, sideF, 0.1, 2.05, kit.height(floor), 0.95, "lgrey", true);
    }
  }
}

// ── 옥상: 열린 틀, 기계실 상자, 푸른 유리 상자, 황토 계단실, 글자·동 번호 ──

function raRoof(kit, fFront, sChar, sWhite, sPlum, sEnd, base33, base30, base28) {
  const y33 = kit.height(base33) + 1.2, y30 = kit.height(base30) + 1.2, y28 = kit.height(base28) + 1.2;
  kit.frame(fFront, 0.05, sChar - 0.1, 6.2, y33 - 0.2, y33 + T * 2.0, kit.flat("char"), { post: 0.72, beam: 0.95, bays: 1, out: 0.04 });
  kit.box(fFront, 0.8, sWhite + 1.5, 6.4, 13.5, y33 - 1.0, y33 + T * 1.55, "mlouv", "char", { roof: "roof", rim: "char" });
  kit.pane(fFront, sWhite + 0.1, sPlum - 0.1, -0.12, y30, y30 + 1.1, railTint);
  const fRight = Math.min(sEnd - 6.0, sPlum + 10.5);
  kit.frame(fFront, sWhite + 0.05, fRight, 6.8, y30 - 0.2, y30 + T * 2.65, kit.flat("plum"), { post: 0.82, beam: 1.05, bays: 2, out: 0.04 });
  for (let k = 0; k < 5; k++) {
    const sy = y30 + 1.2 + k * 1.2;
    kit.slab(fFront, fRight - 0.75, fRight - 0.05, -6.4, -0.4, sy, sy + 0.28, kit.flat("plum"), "left right top under");
  }
  kit.box(fFront, sPlum - 0.5, fRight + 3.5, 4.5, 11.2, y28 - 0.5, y30 + T * 1.7, "mlouv", "mech", { roof: "roof", rim: "mech" });
}

// 35층 주동 공통 옥상: 숯빛 상자 + 위 푸른 발광 유리 상자(1.5층)
function glassCrown(kit, f, s0, s1, d0, d1, yTop) {
  kit.box(f, s0, s1, d0, d1, yTop - 0.5, yTop + 3.4, "mlouv", "char", { roof: "roof", rim: "char" });
  const pad = 1.2;
  kit.box(f, s0 + pad, s1 - pad, d0 + 0.5, d1 - 1.2, yTop + 3.1, yTop + 3.1 + T * 1.65, "cgrid", "crown", { roof: "roof", rim: "dark", deep: 0.25 });
  kit.cage(f, s0 + pad, s1 - pad, d0 + 0.5, d1 - 1.2, yTop + 3.1, yTop + 3.1 + T * 1.65 + 0.1, "cyan", { power: 0.8, size: 0.06, halo: 1.8 });
  kit.cage(f, s0, s1, d0, d1, yTop, yTop + 3.5, "warm", { power: 0.4, size: 0.04, halo: 1 }, false);
}

function roof(kit, block, [wing]) {
  const { faces, mass: m } = wing, n = block.name;
  const topF = block.wings[0].levels, yTop = kit.height(topF) + 1.2;

  // 라) 116·118·117동 (ㄷ자 흰 문틀 보 위에 단정하게 동 번호 배치)
  if (n === "116") {
    raRoof(kit, faces[3], 7.1, 13.2, 20.0, 39.5, 33, 30, 28);
    kit.word(faces[3], 36.4, kit.height(2) - 0.31, "116", { cap: 0.44, out: 0.38, ink: "#24282E" });
  }
  if (n === "118") {
    raRoof(kit, faces[1], 6.5, 21.5, 29.4, 50.8, 33, 30, 28);
    kit.word(faces[1], 46.6, kit.height(2) - 0.31, "118", { cap: 0.44, out: 0.38, ink: "#24282E" });
  }
  if (n === "117") {
    raRoof(kit, faces[1], 6.2, 11.8, 18.0, 34.3, 33, 30, 28);
    kit.word(faces[1], 31.3, kit.height(2) - 0.31, "117", { cap: 0.44, out: 0.38, ink: "#24282E" });
  }

  // 다) 114·115·112동
  if (n === "114" || n === "115" || n === "112") {
    const f12 = faces[12], f5 = faces[5];
    const numF = n === "114" ? 7.4 : 8.5;
    kit.word(f12, 3.6, kit.height(numF), n, { cap: 1.35, out: 0.15, ink: "#F2F3F0", glow: 0.35 });
    const a = kit.at(f12, 0, -2.14), b = kit.at(f12, f12.long, -2.14);
    const backFace = { ...f12, a, b };
    kit.slab(backFace, 0, f12.long, 0, 0.16, kit.height(topF - 2.3), kit.height(topF - 1.85), kit.flat("white"), "front top under");
    kit.shell.on(backFace, 0.2, f12.long - 0.2, kit.height(topF - 1.2), yTop - 0.18, kit.look("louv", "wlouv"), [0, 3], [0, 1.35]);
    kit.slab(backFace, 0, f12.long, 0, 0.18, yTop - 0.22, yTop + 0.08, kit.flat("white"), "front top under");
    if (n === "114") {
      kit.word(backFace, 3.7, kit.height(topF - 6.3), "ONE BAILEY", { cap: 2.1, out: 0.18, ink: "#FFFFFF", glow: 0.65, turn: true, space: 0.14 });
    }
    if (n === "115" || n === "112") {
      kit.frame(f5, 6.2, 18.8, 7.2, yTop - 0.2, yTop + T * 1.9, kit.flat("char"), { post: 0.78, beam: 0.95, bays: 2, out: 0.02 });
    }
    kit.box(f5, 8.5, 17.5, 7.6, 14.5, yTop - 0.8, yTop + T * 1.45, "mlouv", "char", { roof: "roof", rim: "char" });
  }

  // 가) 104·119·120동
  if (n === "104" || n === "119") {
    glassCrown(kit, faces[23], 1.2, 12.2, 4.5, 14.5, yTop);
    kit.word(faces[23], 9.8, kit.height(4.8), n, { cap: 1.3, out: 0.15, ink: "#F2F3F0", glow: 0.3 });
    kit.word(faces[7], 6.4, kit.height(5.2), n, { cap: 1.2, out: 0.15, ink: "#24282E" });
  }
  if (n === "120") {
    glassCrown(kit, faces[25], 1.0, 12.2, 4.5, 14.5, yTop);
    kit.word(faces[17], 8.6, kit.height(7.6), "120", { cap: 1.35, out: 0.15, ink: "#24282E" });
    kit.word(faces[19], 18.5, kit.height(3.2), "120", { cap: 1.15, out: 0.15, ink: "#F2F3F0", glow: 0.3 });
  }

  // 나) 106·109동: 숯빛 상자 + 푸른 유리 상자 + 자두빛 앞 열린 틀 + 검은 동 번호
  if (n === "106" || n === "109") {
    glassCrown(kit, faces[15], 5.5, 20.5, 4.5, 14.5, yTop);
    kit.frame(faces[7], 0.1, 4.5, 5.2, yTop - 0.2, yTop + 3.0, kit.flat("plum"), { post: 0.65, beam: 0.78, bays: 1, out: 0.02 });
    kit.box(faces[9], 0.4, 5.6, 1.5, 8.2, yTop - 0.4, yTop + 4.4, "mlouv", "char", { roof: "roof", rim: "char" });
    kit.word(faces[5], 2.6, kit.height(5.4), n, { cap: 1.25, out: 0.15, ink: "#24282E" });
    kit.word(faces[25], 3.4, kit.height(5.2), n, { cap: 1.3, out: 0.15, ink: "#24282E" });
  }

  // 바) 121동: 꼭대기 짙은 상자 + 청록 네모 둘 + 흰 RAEMIAN
  if (n === "121") {
    const f3 = faces[3], y33 = kit.height(33) + 1.2;
    kit.box(f3, 8.2, 22.8, 2.2, 13.5, y33 - 0.4, y33 + 4.4, "mlouv", "char", { roof: "roof", rim: "char" });
    kit.slab(f3, 7.6, 8.3, 0, 0.28, y33 + 0.15, y33 + 2.65, kit.flat("teal"), "front left right top");
    kit.slab(f3, 8.65, 9.35, 0, 0.28, y33 + 0.15, y33 + 2.65, kit.flat("teal"), "front left right top");
    kit.word(f3, 16.4, y33 + 1.4, "RAEMIAN", { cap: 2.15, out: 0.22, ink: "#F8F9F6", glow: 1.65 });
    kit.word(faces[1], 16.0, kit.height(5.2), "121", { cap: 1.35, out: 0.15, ink: "#F2F3F0", glow: 0.35 });
  }

  // 바) 101동: 꼭대기 짙은 상자 + 흰 ONE BAILEY + 낮은 북서 날개 옥상 살창 띠
  if (n === "101") {
    const f7 = faces[7], f9 = faces[9], y34 = kit.height(34) + 1.2, y12 = kit.height(12) + 1.2;
    kit.box(f7, 3.2, 19.2, 2.2, 13.5, y34 - 0.4, y34 + 4.2, "mlouv", "char", { roof: "roof", rim: "char" });
    kit.word(f7, 11.2, y34 + 1.3, "ONE BAILEY", { cap: 2.05, out: 0.22, ink: "#F8F9F6", glow: 1.65 });
    kit.box(f9, 0.2, 15.8, 1.2, 8.8, y12 - 0.2, y12 + 3.4, "mlouv", "char", { roof: "roof", rim: "char" });
    kit.word(faces[5], 15.0, kit.height(5.2), "101", { cap: 1.35, out: 0.15, ink: "#F2F3F0", glow: 0.35 });
  }

  // 사) 122·123·102동: 지붕 위 황토색 계단실 상자(2.5층)
  if (n === "122") {
    const f13 = faces[13], y12 = kit.height(12) + 1.2;
    kit.box(f13, 6.2, 15.5, 2.2, 9.2, y12 - 0.4, y12 + 8.8, "plain", "ochre", { roof: "roof", rim: "ochre" });
    kit.word(faces[12], 5.5, kit.height(4.8), "122", { cap: 1.3, out: 0.15, ink: "#24282E" });
  }
  if (n === "123") {
    const f7 = faces[7], y12 = kit.height(12) + 1.2;
    kit.box(f7, 8.5, 25.5, 2.0, 8.5, y12 - 0.4, y12 + 3.8, "mlouv", "char", { roof: "roof", rim: "char" });
    kit.box(f7, 16.5, 24.5, 3.8, 10.2, y12 + 3.2, y12 + 9.8, "plain", "ochre", { roof: "roof", rim: "ochre" });
    kit.box(f7, 24.5, 32.5, 2.5, 9.0, y12 - 0.2, y12 + 4.4, "plain", "white", { roof: "roof", rim: "white" });
    kit.word(faces[0], 6.0, kit.height(4.8), "123", { cap: 1.3, out: 0.15, ink: "#24282E" });
  }
  if (n === "102") {
    const f13 = faces[13], y12 = kit.height(12) + 1.2;
    kit.box(f13, 10.5, 20.5, 2.5, 9.2, y12 - 0.4, y12 + 6.4, "plain", "ochre", { roof: "roof", rim: "ochre" });
    kit.word(faces[2], 6.0, kit.height(4.8), "102", { cap: 1.3, out: 0.15, ink: "#24282E" });
  }

  // 자) 103동
  if (n === "103") {
    const y28 = kit.height(28) + 1.2, y22 = kit.height(22) + 1.2;
    kit.box(faces[21], 1.2, 10.5, 2.5, 11.5, y28 - 0.4, y28 + 4.8, "mlouv", "bchar", { roof: "roof", rim: "bchar" });
    kit.box(faces[0], 14.0, 26.0, 1.8, 7.2, y22 - 0.4, y22 + 3.6, "mlouv", "char", { roof: "roof", rim: "char" });
    kit.word(faces[1], 3.9, kit.height(6.2), "103", { cap: 1.35, out: 0.15, ink: "#24282E" });
    kit.word(faces[9], 4.2, kit.height(5.2), "103", { cap: 1.3, out: 0.15, ink: "#24282E" });
  }

  // 마) 105·108동: 35층 탑 위 숯빛 상자 + 푸른 발광 유리 상자 + 동 번호
  if (n === "105") {
    glassCrown(kit, faces[7], 3.5, 17.5, 4.5, 15.5, yTop);
    kit.box(faces[1], 10.0, 26.0, 2.2, 8.8, kit.height(19) + 0.8, kit.height(19) + 4.2, "mlouv", "char", { roof: "roof", rim: "char" });
    kit.word(faces[1], 55.2, kit.height(5.8), "105", { cap: 1.35, out: 0.15, ink: "#24282E" });
    kit.word(faces[0], 3.0, kit.height(6.0), "105", { cap: 1.3, out: 0.15, ink: "#24282E" });
  }
  if (n === "108") {
    glassCrown(kit, faces[3], 6.5, 22.0, 4.5, 14.5, yTop);
    kit.box(faces[1], 8.0, 22.0, 2.2, 8.5, kit.height(20) + 0.8, kit.height(20) + 4.2, "mlouv", "char", { roof: "roof", rim: "char" });
    kit.word(faces[0], 3.4, kit.height(10.5), "108", { cap: 1.45, out: 0.15, ink: "#24282E" });
    kit.word(faces[3], 24.8, kit.height(5.6), "108", { cap: 1.3, out: 0.15, ink: "#24282E" });
  }

  // 아) 107·110·111·113동: 옥상 기계실 상자 + 베이지회색 옆벽 짙은 동 번호(사진 07 높이)
  if (n === "107") {
    kit.box(faces[0], 18.0, 34.0, 1.8, 7.2, yTop - 0.4, yTop + 3.6, "mlouv", "char", { roof: "roof", rim: "char" });
    kit.word(faces[1], 4.4, kit.height(12.0), "107", { cap: 1.55, out: 0.15, ink: "#24282E" });
    kit.word(faces[10], 4.1, kit.height(11.5), "107", { cap: 1.45, out: 0.15, ink: "#24282E" });
  }
  if (n === "110") {
    kit.box(faces[0], 8.0, 21.0, 1.8, 7.2, yTop - 0.4, yTop + 3.6, "mlouv", "char", { roof: "roof", rim: "char" });
    kit.word(faces[1], 4.9, kit.height(12.2), "110", { cap: 1.6, out: 0.15, ink: "#24282E" });
    kit.word(faces[4], 5.5, kit.height(11.5), "110", { cap: 1.5, out: 0.15, ink: "#24282E" });
  }
  if (n === "111") {
    kit.box(faces[0], 12.0, 26.0, 1.8, 7.2, yTop - 0.4, yTop + 3.4, "mlouv", "char", { roof: "roof", rim: "char" });
    kit.word(faces[1], 4.8, kit.height(9.2), "111", { cap: 1.5, out: 0.15, ink: "#24282E" });
    kit.word(faces[8], 6.0, kit.height(9.2), "111", { cap: 1.45, out: 0.15, ink: "#24282E" });
  }
  if (n === "113") {
    kit.box(faces[1], 20.0, 36.0, 2.2, 8.8, yTop - 0.4, yTop + 3.8, "mlouv", "char", { roof: "roof", rim: "char" });
    kit.word(faces[2], 6.2, kit.height(13.0), "113", { cap: 1.6, out: 0.15, ink: "#24282E" });
    kit.word(faces[0], 3.6, kit.height(13.0), "113", { cap: 1.5, out: 0.15, ink: "#24282E" });
  }

  for (const piece of m.pieces) {
    if (piece.levels >= 8) kit.beds(piece.ring, piece.deck, kit.flat("sedum"));
  }
}

// 경관조명: 꼭대기를 두른 따뜻한 줄등, 창 없는 옆벽을 아래에서 훑는 빛, 화단의 등
function night(kit, block, wings) {
  for (const wing of wings) {
    kit.garden(wing, 0.6);
    kit.crest(wing, "warm", { power: wing.levels > 24 ? 0.4 : 0.3, size: 0.045, halo: 1 });
    for (const f of wing.faces) if (f.long > 3) kit.led(f, 0, kit.height(0) + 0.05, f.long, kit.height(0) + 0.05, 0.08, "warm", { power: 0.4, size: 0.035, halo: 0.9 });
    kit.bathe(wing, "warm", 0.42, { from: -1 });
  }
  const [wing] = wings;
  if (wing.levels > 24) kit.glow.spot([...wing.faces[0].a, kit.height(wing.levels) + 2.4], "red", { blink: 2.4 });
}

// ── 동을 넘나드는 구조: 듀얼 스카이브릿지 (101-102 9층, 122-123 11층) ──

function midEdge(block, wallIdx) {
  const f = sides(block.wings[0].ring)[wallIdx];
  return [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2];
}

function marks(kit, blocks) {
  const walls = [], lights = [];
  const collect = (res) => { if (!res) return; walls.push(...(res.walls || [])); lights.push(...(res.lights || [])); };
  const byName = Object.fromEntries(blocks.map((b) => [b.name, b]));

  // 서측 스카이브릿지 (101–102동 9층, 바닥 27.3m — 사진 01 기준으로 동쪽 101 쪽으로 1.8m 치우쳐 얹힘)
  if (byName["101"] && byName["102"]) {
    const a0 = midEdge(byName["102"], 12), b0 = midEdge(byName["101"], 0);
    const dx = b0[0] - a0[0], dy = b0[1] - a0[1], l = Math.hypot(dx, dy) || 1;
    const sh = 1.8;
    collect(oneBridge(kit, {
      a: [a0[0] + (dx / l) * sh, a0[1] + (dy / l) * sh],
      b: [b0[0] + (dx / l) * sh, b0[1] + (dy / l) * sh],
      h: 27.3,
      tall: 6.2,
      deep: 11.4,
      over: 12.6,
    }));
  }
  // 동측 스카이브릿지 (122–123동 11층, 바닥 34.4m)
  if (byName["122"] && byName["123"]) {
    collect(oneBridge(kit, {
      a: midEdge(byName["123"], 6),
      b: midEdge(byName["122"], 0),
      h: 34.4,
      tall: 6.2,
      deep: 11.4,
      over: 12.6,
    }));
  }
  return { walls, lights };
}

// 길과 길 사이를 낮은 관목으로 가득 채운 정원이다(사진 02). 잔디는 군데군데만 있다
const planting = { deep: [2.2, 5], open: 0.05, fill: 0.8, trim: 0.16, mix: { box: 52, yew: 18, cover: 14, azalea: 9, gold: 3, red: 4 } };

// 단지 배치도에 적힌 자리다(tour-yard.js)
const yard = [
  ["oneGate", 226.6, 14.6, 61.5, { way: 7, run: 1.8 }], // 105동과 107동 사이의 정문
  ["oneGate", 278.1, -74.6, 61.6, { way: 7.2, flip: true, run: 1.4, wings: [8, 0] }], // 108동과 110동 사이의 문
  ["oneArch", 588.5, -133.7, 302, { car: 11 }], // 신반포로 쪽 중앙로 어귀
  ["rampRoof", 241.2, 41.3, 241.5, { wide: 7.4, long: 13.5 }], ["rampRoof", 298, -84.4, 238.3, { wide: 7.4, long: 11 }],
  ["playground", 385.9, 169.8, 240, { kind: 0 }], ["playground", 426.4, 65.1, 330, { kind: 2 }], ["playground", 509.8, -32.5, 240, { kind: 1 }],
  ["playground", 256.6, 127.5, 60, { kind: 1 }], ["playground", 291.7, 1.1, 60, { kind: 2 }], ["playground", 408.8, -80, 60, { kind: 0 }],
  ["gym", 453, 137.3, 60], ["gym", 233, 91.2, 60], ["gym", 351.7, -74.3, 60],
  ["pavilion", 407.5, 275.2, 240, { wide: 8.6, deep: 4.8 }], ["pavilion", 393.8, 108.6, 240, { wide: 8, deep: 4.5 }], ["pavilion", 350.4, -6.4, 60, { wide: 8, deep: 4.5 }], ["pavilion", 433, -12.8, 240, { wide: 8, deep: 4.5 }], ["pavilion", 267.3, 207.7, 150, { wide: 8, deep: 4.5 }],
];

export const one = {
  beds: planting, yard,
  name: "one", of: "래미안원베일리", visits: [["래미안 원베일리 중앙 보행로", 352, 96, 331], ["래미안 원베일리 118동 안뜰", 440, 136, 190]], skin: "white", stone: "brick", rail: { high: 0.95, tint: clear },
  floors: {
    101: 34, 102: 12, 103: 29, 104: 34, 105: 34, 106: 34, 107: 18, 108: 34, 109: 34, 110: 18,
    111: 14, 112: 32, 113: 21, 114: 26, 115: 33, 116: 33, 117: 33, 118: 33, 119: 34, 120: 34,
    121: 33, 122: 14, 123: 14,
  },
  story: T, plinth: P, lift: 1.2, year: 2023,
  cells, paints, plan, foot, mass, trim, roof, night, marks,
};
