// 3D 임장: 래미안 원펜타스의 생김새. 짙은 청회색 슬레이트 바탕에 층마다 두른 구릿빛 턱, 모서리의 물결 리브, V자 스카이브릿지.
// 적는 법은 tour-cell.js(칸과 글)와 tour-tower.js(조각과 연장)의 머리에 있다. 길이는 m, 층의 바닥이 0이다.
import { GRAVEL, SEDUM, SHEET, slit, storeys, win } from "./tour-cell.js?v=20261227bangbae1";
import { STAIR } from "./tour-facade.js?v=20261227bangbae1";
import { pentasBridge, pentasFoot, pentasWave } from "./tour-mark.js?v=20261227bangbae1";
import { paint, sides } from "./tour-world.js?v=20261227bangbae1";

const T = 3.05, LOW = 0.28, HIGH = 2.68;
const clear = paint("#9FB4C2"), railTint = paint("#7A96A8");

// 층마다 창 아래로 나오는 구릿빛 턱(보이지 않는 뒷면 생략)
const ledge = (out = 0.45, dy = 0, tall = 0.37, color = "copper") => (kit, f, from, to, floor, y) => {
  kit.slab(f, from, to, 0, out, y - 0.15 + dy, y - 0.15 + dy + tall, kit.flat(color), "front left right top under");
};

// 102동 아래 14층의 밝은 바닥판과 유리 난간
const railLedge = (kit, f, from, to, floor, y) => {
  kit.slab(f, from, to, 0, 0.52, y - 0.14, y + 0.18, kit.flat("slab"), "front left right top under");
  kit.pane(f, from + 0.04, to - 0.04, 0.48, y + 0.18, y + 1.14, railTint);
};

// 밝은 금빛 테두리의 작은 돌출 발코니
const goldBalc = (padL = 0.15, padR = 0.15, deep = 1.1) => (kit, f, from, to, floor, y) => {
  const a = from + padL, b = to - padR;
  if (b - a < 0.8) return;
  kit.slab(f, a, b, 0, deep, y - 0.15, y + 0.23, kit.flat("gold"), "front left right top under");
  kit.led(f, a, y - 0.17, b, y - 0.17, deep, "gold", { power: 0.3, size: 0.03, halo: 0.6 });
  kit.pane(f, a + 0.03, b - 0.03, deep - 0.04, y + 0.23, y + 1.18, railTint);
  kit.fin(f, a + 0.03, 0, deep - 0.04, y + 0.23, y + 1.18, railTint);
  kit.fin(f, b - 0.03, 0, deep - 0.04, y + 0.23, y + 1.18, railTint);
};

// 흰·크림색 기둥 구간의 얇은 돌출 띠
const whiteBand = (color = "pale", out = 0.22) => (kit, f, from, to, floor, y) => {
  kit.slab(f, from, to, 0, out, y - 0.12, y + 0.18, kit.flat(color), "front top under");
};

const W = (x0, x1, bars = "v50 h36", look = {}) => win(x0, x1, LOW, HIGH, bars, { deep: 0.22, frame: 0.055, bar: 0.045, ...look });
const SQ = (x0, x1, y0 = 0.9, y1 = 2.15) => win(x0, x1, y0, y1, "", { panes: 1, inner: STAIR, deep: 0.16, frame: 0.05 });

// 세로 골 음영: 멀리서도 세로 줄무늬가 또렷하게 보이도록 명암 띠를 번갈아 칠한다
const FLUTE_SHADE = [
  [0.0, 0.13, 0, T, 118], [0.15, 0.28, 0, T, 242],
  [0.3, 0.43, 0, T, 118], [0.45, 0.58, 0, T, 242],
  [0.6, 0.73, 0, T, 118], [0.75, 0.88, 0, T, 242],
  [0.9, 1.03, 0, T, 118], [1.05, 1.18, 0, T, 242],
];

const cells = {
  flat: { wide: 2, tall: T },
  plain: { wide: 2.2, tall: T, seams: [[0, 1.1], [0, 1.52]] },
  pldg: { wide: 1.1, tall: T, seams: [[0], [0]], out: ledge() },
  fins: { wide: 1.2, tall: T, tile: true, cap: "fins", shade: FLUTE_SHADE, seams: [[0, 0.3, 0.6, 0.9], []] },
  // 골 사이로 구릿빛 세로줄이 한 칸에 하나씩 내려오는 벽
  finc: { wide: 2.4, tall: T, tile: true, cap: "fins", alt: [[0, 0.1, 0, T]], shade: [...FLUTE_SHADE, ...FLUTE_SHADE.map(([a, b, ...rest]) => [a + 1.2, b + 1.2, ...rest])], seams: [[0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1], []] },
  gcol: { wide: 1.4, tall: T, cap: "gcol", alt: [[0, 0.06, 0, T], [0, 1.4, 0, 0.08], [0, 1.4, 1.5, 1.56]], holes: [win(0.08, 1.32, LOW, HIGH, "h38", { deep: 0.08, panes: 1, lean: 1.6 })] },
  gcoll: { wide: 1.4, tall: T, cap: "gcol", alt: [[0, 0.06, 0, T], [0, 1.4, 0, 0.08], [0, 1.4, 1.5, 1.56]], holes: [win(0.08, 1.32, LOW, HIGH, "h38", { deep: 0.08, panes: 1, lean: 1.6 })], out: ledge() },
  bgrid: { wide: 1.6, tall: T, tile: true, cap: "bgrid", alt: [[0, 0.09, 0, T], [0, 1.6, 0, 0.1], [0, 1.6, 1.5, 1.59]], holes: [win(0.1, 1.5, 0.12, 2.94, "h48", { deep: 0.06, panes: 1, lean: 1.8 })] },

  // 통창 + 구릿빛 턱 계열
  wpan: { wide: 4.8, tall: T, seams: [[0], [0]], holes: [W(0.08, 2.32, "v50 h34"), W(2.48, 4.72, "v50 h34")], out: ledge() },
  wpan3: { wide: 7.7, tall: T, seams: [[0], [0]], holes: [W(0.08, 2.4, "v50 h34"), W(2.65, 5.05, "v50 h34"), W(5.3, 7.62, "v50 h34")], out: ledge() },
  wpan4: { wide: 11.6, tall: T, seams: [[0], [0]], holes: [W(0.08, 2.7, "v50 h34"), W(3.0, 5.65, "v50 h34"), W(5.95, 8.6, "v50 h34"), W(8.9, 11.52, "v50 h34")], out: ledge() },
  wpan6: { wide: 16.2, tall: T, seams: [[0], [0]], holes: [W(0.1, 2.5, "v50 h34"), W(2.8, 5.2, "v50 h34"), W(5.5, 7.9, "v50 h34"), W(8.2, 10.6, "v50 h34"), W(10.9, 13.3, "v50 h34"), W(13.6, 16.1, "v50 h34")], out: ledge() },
  wdeep: { wide: 4.0, tall: T, seams: [[0], [0]], holes: [W(0.08, 3.92, "v33 v66 h34", { panes: 3 })], out: ledge(0.95) },
  wrail: { wide: 4.6, tall: T, seams: [[0], [0]], holes: [W(0.08, 2.22, "v50 h34"), W(2.38, 4.52, "v50 h34")], out: railLedge },
  wtri: { wide: 4.6, tall: T, seams: [[0], [0]], holes: [W(0.08, 1.42, "h36", { panes: 1 }), W(1.62, 2.98, "h36", { panes: 1 }), W(3.18, 4.52, "h36", { panes: 1 })], out: ledge() },
  wquad: { wide: 9.7, tall: T, seams: [[0], [0]], holes: [W(0.15, 2.1, "v50 h36"), W(2.55, 4.5, "v50 h36"), W(4.95, 6.9, "v50 h36"), W(7.35, 9.3, "v50 h36")], out: ledge() },

  // 단일·좁은 창 + 턱
  mid: { wide: 2.4, tall: T, seams: [[0], [0]], holes: [W(0.12, 2.28, "v50 h36")], out: ledge() },
  slim: { wide: 1.2, tall: T, seams: [[0], [0]], holes: [W(0.28, 1.12, "h36", { panes: 1 })], out: ledge() },
  pwin: { wide: 3.4, tall: T, seams: [[0], [0]], holes: [W(1.45, 3.2, "v50 h36")], out: ledge() },

  // 돌출 금빛 발코니
  balc: { wide: 3.0, tall: T, seams: [[0], [0]], holes: [W(0.18, 2.82, "v50 h34", { deep: 0.26 })], out: goldBalc(0.15, 0.15, 1.05) },
  bpair: { wide: 6.0, tall: T, seams: [[0], [0]], holes: [W(0.2, 2.6, "v50 h34"), W(3.4, 5.8, "v50 h34")], out: (kit, f, from, to, floor, y) => {
    ledge()(kit, f, from, to, floor, y);
    if (floor % 2 === 0) goldBalc(0.2, 3.2, 1.05)(kit, f, from, to, floor, y);
    else goldBalc(3.2, 0.2, 1.05)(kit, f, from, to, floor, y);
  } },

  // 흰·크림색 기둥 사이 창(턱 없음)
  wpair: { wide: 5.8, tall: T, seams: [[0], [0, HIGH + 0.08]], holes: [win(0.75, 2.45, 0.52, HIGH, "h40", { deep: 0.28, panes: 1 }), win(3.35, 5.05, 0.52, HIGH, "h40", { deep: 0.28, panes: 1 })] },
  wpairb: { wide: 5.4, tall: T, seams: [[0], [0, HIGH + 0.08]], holes: [win(0.7, 2.3, 0.52, HIGH, "h40", { deep: 0.28, panes: 1 }), win(3.1, 4.7, 0.52, HIGH, "h40", { deep: 0.28, panes: 1 })], out: whiteBand("pale", 0.24) },
  wpairlo: { wide: 6.4, tall: T, seams: [[0], [0, HIGH + 0.08]], holes: [win(1.4, 2.35, 0.72, HIGH - 0.08, "h42", { deep: 0.28, panes: 1 }), win(4.0, 5.65, 0.52, HIGH, "h40", { deep: 0.28, panes: 1 })] },
  wone: { wide: 2.0, tall: T, seams: [[0], [0, HIGH + 0.08]], holes: [win(0.55, 1.75, 0.52, HIGH, "h40", { deep: 0.28, panes: 1 })] },
  wwidec: { wide: 7.4, tall: T, seams: [[0], [0, HIGH + 0.08]], holes: [win(1.15, 6.25, 0.5, HIGH, "v33 v66 h38", { deep: 0.28, panes: 3 })], out: whiteBand("cream", 0.26) },

  // 네모창(턱 없음)
  sq1: { wide: 1.6, tall: T, seams: [[0], [0]], holes: [SQ(0.32, 1.28, 0.85, 2.15)] },
  sq2: { wide: 4.8, tall: T, seams: [[0, 2.4], [0]], holes: [SQ(0.65, 1.75, 0.85, 2.15), SQ(3.05, 4.15, 0.85, 2.15)] },

  // 실외기실 살창·엇갈리는 창 + 턱
  louver2: { wide: 6.7, tall: T, seams: [[0], [0]], holes: [slit(1.5, 3.0, 1.2, 2.05), slit(3.7, 5.2, 1.2, 2.05)], out: ledge() },
  louverw: { wide: 8.1, tall: T, seams: [[0], [0]], holes: [slit(0.9, 2.2, 1.2, 2.05), slit(2.7, 4.0, 1.2, 2.05), W(4.7, 7.95, "v50 h36")], out: ledge() },
  stag: { wide: 5.9, tall: T, seams: [[0], [0]], holes: [W(0.2, 2.45, "v50 h36"), W(3.45, 5.7, "v50 h36")], out: ledge(0.62, -0.22) },

  // 물결 리브 벽(턱은 pentasWave가 그림)
  waveg: { wide: 4.0, tall: T, seams: [[0], [0]], holes: [W(0.08, 1.92, "v50 h36", { deep: 0.12 }), W(2.08, 3.92, "v50 h36", { deep: 0.12 })] },

  // 옥상 펜트하우스
  pent: { wide: 2.6, tall: T, tile: true, cap: "plain", seams: [[0], [0]], holes: [win(0.18, 2.42, 0.2, 2.6, "v50", { deep: 0.14 })] },
};

const paints = {
  slate: { wall: "#5F626D", frame: "#181C22", glass: "#1A1D22", shine: 0.08, gloss: 0.08, wear: 0.05, print: 0.1 },
  dark: { wall: "#40434C", frame: "#15191E", glass: "#1A1D22", shine: 0.08, gloss: 0.08, wear: 0.05, print: 0.08 },
  flute: { wall: "#757883", alt: "#7A5A40", altGloss: 0.3, frame: "#181C22", glass: "#1A1D22", shine: 0.08, gloss: 0.1, wear: 0.04, print: 0.08 },
  blue: { wall: "#5A6271", frame: "#181C22", glass: "#1A1D22", shine: 0.08, gloss: 0.1, wear: 0.05, print: 0.08 },
  sign: { wall: "#62656F", frame: "#181C22", glass: "#1A1D22", shine: 0.08, gloss: 0.12, wear: 0.04, print: 0.06 },
  cfin: { wall: "#7A6A5B", frame: "#181C22", glass: "#1A1D22", shine: 0.08, gloss: 0.16, wear: 0.04, print: 0.06 },
  pale: { wall: "#DED9CE", frame: "#1B2026", glass: "#1C1F24", shine: 0.08, gloss: 0.04, wear: 0.05, print: 0.14 },
  cream: { wall: "#E6DFD0", frame: "#1B2026", glass: "#1C1F24", shine: 0.08, gloss: 0.04, wear: 0.05, print: 0.14 },
  slab: { wall: "#D6D1C6", gloss: 0.04, wear: 0.05, print: 0.12 },
  copper: { wall: "#73543B", gloss: 0.22, wear: 0.04, print: 0.04 },
  gold: { wall: "#A3835B", gloss: 0.26, wear: 0.03, print: 0.04 },
  bronze: { wall: "#5A4434", gloss: 0.2, wear: 0.05, print: 0.05 },
  sky: { wall: "#48535E", skin: SHEET, alt: "#232A32", frame: "#191F26", glass: "#1E2830", shine: 0.13, gloss: 0.36, altGloss: 0.12, wear: 0.03, print: 0 },
  boxglass: { wall: "#2B333B", skin: SHEET, alt: "#181E24", frame: "#15191F", glass: "#1E2830", shine: 0.15, gloss: 0.42, altGloss: 0.15, wear: 0.02, print: 0 },
  roof: { wall: "#C8CCD2", skin: GRAVEL, wear: 0.16, print: 0.24 },
  solar: { wall: "#1C2430", skin: SHEET, gloss: 0.42, wear: 0.02, print: 0 },
  sedum: { wall: "#687448", skin: SEDUM, wear: 0.1 },
  steel: { wall: "#9AA2AA", gloss: 0.2, print: 0 },
};

// ── 벽마다의 배치 ───────────────────────────────────────────

const SIDE_WIDE = "gcol:1.4@sky wpan _ wpair@pale _ wpan gcol:1.4@sky";
const SIDE_MID = "gcol:1.4@sky wpan plain:1.4 wpan gcol:1.4@sky";
const SIDE_SLIM = "plain:1.2 mid plain:1.2";

const WALLS = {
  101: {
    0: "gcol:1.4@sky wpan:8.0 plain:1.4 wpair:5.8@pale plain:1.6 wpan4:11.6 plain:1.6 wpan:9.6 gcol:1.4@sky",
    1: "wdeep:4.0 balc:2.0 sq2:4.2@blue wpair:5.8@pale gcol:1.4@sky wpan4:11.6 gcoll:1.3@sky | ^16 wdeep:4.0 balc:3.0 pwin:3.2 wpair:5.8@pale gcol:1.4@sky wpan4:11.6 gcoll:1.3@sky",
    2: "gcol:1.4@sky waveg:6.8 plain:5.9@flute",
    3: "gcol:1.4@sky wpan:8.8 gcol:1.4@sky",
    4: "finc@flute",
    5: "plain:1.4 wpan:5.9 plain:1.4",
    6: "plain:2.2@flute sq2:3.2@flute",
    7: "plain:1.2 mid:2.8 plain:1.2",
    8: "finc:2.8@flute sq2:4.1@flute finc:2.8@flute",
    9: "plain:1.4 mid:3.6 plain:1.4",
    10: "finc:1.8@flute sq2:3.9@flute finc:1.8@flute",
    11: "plain:1.2 wpan:6.2 gcol:1.3@sky",
  },
  102: {
    0: "gcol:1.4@sky wpan:4.8 plain:1.2 mid:2.9 gcol:1.4@sky",
    1: "plain:2.8 wtri:4.6 wpan:3.6 plain:1.6 wpairb:5.4@pale plain:1.6 wpan:4.9 gcol:1.4@sky",
    2: "gcol:1.4@sky wpan:6.6 plain:1.4 wpair:5.6@pale plain:1.4 wpan:4.4 gcol:1.4@sky",
    3: "gcol:1.4@sky wrail:4.8 pldg:1.1 mid:2.0 slim:1.0 pldg:1.0 mid:2.3 pldg:1.1 wrail:4.5 gcol:1.4@sky | ^14 gcol:1.4@sky wpan:4.8 pldg:1.1 mid:2.0 slim:1.0 pldg:1.0 mid:2.3 pldg:1.1 wpan:4.5 gcol:1.4@sky",
    4: "gcol:2.8@sky sq2:4.8@flute wpan:7.8 gcoll:1.4@sky | ^12 gcol:2.8@sky wpan4:12.6 gcoll:1.4@sky",
    5: "plain:1.4 mid:3.6 plain:1.4",
    6: "gcol:1.4@sky wpan:6.8 gcol:1.4@sky",
    7: "gcol:1.4@sky wpan:5.2 plain:1.2 wpan:3.8 gcol:1.4@sky",
    8: "plain:1.3 mid:2.9 plain:1.3",
    9: "finc:2.4@flute sq2:6.4@flute finc:2.4@flute",
    10: "plain:1.4 mid:3.4 plain:1.4",
    11: "gcol:1.4@sky wpan:7.1 gcol:1.4@sky",
  },
  103: {
    0: "gcol:1.4@sky wpan:5.2 plain:1.3 wpan:3.8 gcol:1.4@sky",
    1: "gcol:1.4@sky wpan:5.4 plain:1.4 wpan:4.0 gcol:1.4@sky",
    2: "gcol:1.4@sky wpair:4.8@pale plain:2.6@flute wpan3:8.4 gcol:1.4@sky",
    3: "gcol:2.2@sky louverw:8.1 plain:0.7 wone:1.9@pale",
    4: "plain:3.6@pale wpan:3.7",
    5: "mid:3.0 slim:1.5 plain:1.3 wpair:4.7@pale pwin:4.0 wquad:9.7",
    6: "gcol:1.4@sky wpan:6.6 gcol:1.4@sky",
    7: "finc:1.8@flute sq2:4.5@flute finc:1.8@flute",
    8: "plain:1.4 mid:3.8 plain:1.4",
    9: "finc:2.4@flute sq2:6.1@flute finc:2.4@flute",
    10: "plain:1.4 mid:4.6 plain:1.4",
    11: "gcol:1.4@sky wpan:7.3 gcol:1.4@sky",
    12: "gcol:1.4@sky wpan:5.4 plain:1.4 wpan:4.2 gcol:1.4@sky",
    13: "gcol:1.4@sky wpan:7.0 gcol:1.4@sky",
  },
  104: {
    0: "gcol:1.4@sky wpan:7.2 plain:2.6@flute wpair:5.8@pale plain:1.4 wpan4:9.2 gcol:1.4@sky",
    1: "gcol:1.4@sky wpan:7.4 plain:1.4 wpair:5.8@pale plain:1.4 wpan4:11.0 plain:1.4 wpair:5.8@pale plain:1.4 wpan:7.7 gcol:1.4@sky",
    2: "gcol:1.4@sky wpan:6.5 gcol:1.4@sky",
    3: "plain:1.4 mid:3.2 plain:1.4 mid:3.3",
    4: "gcol:1.4@sky wpan:5.3 gcol:1.4@sky",
    5: "finc:2.0@flute sq2:5.6@flute finc:2.0@flute",
    6: "gcol:1.4@sky wpan:5.5 gcol:1.4@sky",
    7: "plain:1.5 sq2:5.5@flute plain:1.5",
    8: "gcol:1.4@sky wpan:5.2 gcol:1.4@sky",
    9: "plain:1.4 mid:4.1 plain:1.4",
    10: "gcol:1.4@sky wpan:4.8 plain:1.2 wpan:3.0 gcol:1.4@sky",
    11: "gcol:1.4@sky wpan:4.8 plain:1.2 wpan:3.0 gcol:1.4@sky",
  },
  105: {
    0: "gcol:1.4@sky wpan:6.6 plain:1.4 wpair:5.4@pale plain:1.4 wpan:3.2 gcol:1.4@sky",
    1: "gcol:1.4@sky wpan4:11.7 gcol:1.4@sky",
    2: "plain:1.0 mid:2.4 plain:1.0",
    3: "plain:1.0 mid:2.2 plain:1.0",
    4: "wwidec:7.4@cream sq2:6.6@blue bpair:6.0 wpan6:16.2",
    5: "gcol:1.4@sky waveg:7.4 plain:6.6@flute",
    6: "gcol:1.4@sky wpan:6.0 plain:1.4 wpair:5.0@pale plain:1.4 wpan:2.1 gcol:1.4@sky",
    7: "plain:1.4 mid:4.3 plain:1.4",
    8: "plain:1.4 mid:3.6 plain:1.4",
    9: "gcol:1.4@sky wpan:6.8 plain:1.4 wpair:5.4@pale plain:1.4 wpan:4.1 gcol:1.4@sky",
    10: "gcol:1.4@sky wpan4:11.8 gcol:1.4@sky",
  },
  106: {
    0: "gcol:1.4@sky wpan4:10.4 plain:1.4 wpair:5.8@pale plain:1.4 wpan4:11.1 gcol:1.4@sky",
    1: "mid:3.8 plain:0.8@dark louver2:6.7 stag:5.9",
    2: "plain:3.2@pale",
    3: "wpairlo:6.4@pale plain:1.4 wpan:5.2 wpan3:7.7 | ^20 wpair:6.4@pale plain:1.4 wpan:5.2 wpan3:7.7",
    4: "gcol:1.4@sky waveg:6.4 plain:5.7@flute",
    5: "gcol:1.4@sky wpan:6.2 plain:1.4 wpair:5.0@pale plain:1.4 wpan:2.1 gcol:1.4@sky",
    6: "finc:1.6@flute sq2:4.1@flute finc:1.6@flute",
    7: "plain:1.4 mid:5.5 plain:1.4",
    8: "gcol:1.4@sky wpan:5.2 plain:1.4 wpan:5.9 gcol:1.4@sky",
    9: "gcol:1.4@sky wpan4:9.2 gcol:1.4@sky",
  },
};

function plan(block, w, faces) {
  const known = WALLS[block.name] || {};
  return faces.map((f, i) => {
    const fallback = f.long < 4 ? "_" : f.long < 8 ? SIDE_SLIM : f.long < 16 ? SIDE_MID : SIDE_WIDE;
    return storeys(known[i] ?? fallback, f.levels, "slate", 0, "slate");
  });
}

// ── 지붕의 높낮이 ───────────────────────────────────────────

const SIGN_WALL = "fins:3.2@flute sq1:1.5@flute plain:4.6@sign fins:3.4@cfin fins:7.1@flute";
const EXP_106 = "gcol:1.4@sky wpan4:10.7 gcol:1.4@sky";
const MASS = {
  101: [[16, "1>10.2 1-20.2"], [29, "1<10.2", SIGN_WALL], [29, "1>10.2 1+20.2"]],
  102: [[27, "3-17.0"], [28, "3+17.0"]],
  103: [[29, ""]],
  104: [[28, ""]],
  105: [[32, ""]],
  106: [[28, "3>0 3-13.8"], [33, "3<0", EXP_106], [33, "3>0 3+13.8", "gcol:1.2@sky wpan:4.2 gcol:1.2@sky"]],
};
const mass = (block) => MASS[block.name];

// ── 102동 3번 벽의 3층마다 자리를 바꾸는 금빛 발코니 + 지붕 구릿빛 테두리 ──

function trim(kit, f, { tops }) {
  if (kit.block.name === "102" && f.i === 3) {
    const maxFloor = tops[0]?.[2]?.levels ?? 27;
    for (let floor = 0; floor < maxFloor; floor++) {
      const y = kit.height(floor);
      const starts = Math.floor(floor / 3) % 2 === 0 ? [7.3, 13.0] : [5.8, 11.3];
      for (const s0 of starts) {
        const s1 = s0 + 2.1;
        kit.slab(f, s0, s1, 0, 1.1, y - 0.16, y + 0.24, kit.flat("gold"), "front left right top under");
        kit.pane(f, s0 + 0.03, s1 - 0.03, 1.06, y + 0.24, y + 1.18, railTint);
        kit.fin(f, s0 + 0.03, 0, 1.06, y + 0.24, y + 1.18, railTint);
        kit.fin(f, s1 - 0.03, 0, 1.06, y + 0.24, y + 1.18, railTint);
      }
    }
    // 27층 꼭대기 구릿빛 마감 띠
    const yTop = kit.height(maxFloor);
    kit.slab(f, 0, f.long, 0, 0.52, yTop - 0.16, yTop + 0.26, kit.flat("copper"), "front left right top under");
  }
}

// ── 옥상 기계실, 펜트하우스, 글자 ───────────────────────────

// 세로 골 슬레이트 옥상 상자 + 맨 위 구릿빛 테두리(지붕 가운데는 밝은 회색)
function mechBox(kit, f, s0, s1, d0, d1, y0, tall = 6.6) {
  kit.box(f, s0, s1, d0, d1, y0, y0 + tall, "fins", "flute", { roof: "roof", rim: "copper", deep: 0.45 });
  const rim = kit.flat("copper");
  const outer = [kit.at(f, s0 - 0.14, -d1 - 0.14), kit.at(f, s0 - 0.14, -d0 + 0.14), kit.at(f, s1 + 0.14, -d0 + 0.14), kit.at(f, s1 + 0.14, -d1 - 0.14)];
  for (const e of sides(outer)) kit.shell.wall(e.a, e.b, y0 + tall - 0.34, y0 + tall + 0.08, rim);
  kit.glow?.path(outer.map((p) => [...p, y0 + tall - 0.4]), "gold", { power: 0.7, size: 0.05, halo: 1.4 }, true);
  // 얇은 바깥 테두리 윗면만 구릿빛, 안쪽 지붕은 밝은 회색 유지
  const inner = [kit.at(f, s0 + 0.22, -d1 + 0.22), kit.at(f, s0 + 0.22, -d0 - 0.22), kit.at(f, s1 - 0.22, -d0 - 0.22), kit.at(f, s1 - 0.22, -d1 + 0.22)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    kit.shell.cap([outer[i], outer[j], inner[j], inner[i]], y0 + tall + 0.08, rim);
  }
}

// 한 단 물러난 1층 펜트하우스
function penthouse(kit, f, s0, s1, d0, d1, y0, tall = T) {
  kit.box(f, s0, s1, d0, d1, y0, y0 + tall, "pent", "slate", { roof: "roof", rim: "slate", deep: 0.32 });
  const rim = kit.flat("copper");
  const ring = [kit.at(f, s0 - 0.08, -d1 - 0.08), kit.at(f, s0 - 0.08, -d0 + 0.08), kit.at(f, s1 + 0.08, -d0 + 0.08), kit.at(f, s1 + 0.08, -d1 - 0.08)];
  for (const e of sides(ring)) kit.shell.wall(e.a, e.b, y0 + tall - 0.28, y0 + tall + 0.06, rim);
}

// 옥상 태양광 패널 줄(항공 근경 디테일)
function solarDeck(kit, f, s0, s1, d0, d1, y0, rows = 2) {
  const step = (d1 - d0) / rows, dark = kit.flat("solar");
  for (let r = 0; r < rows; r++) {
    const a = d0 + r * step + 0.25, b = d0 + (r + 1) * step - 0.25;
    if (b - a < 0.6) continue;
    kit.slab(f, s0, s1, -b, -a, y0, y0 + 0.16, dark, "front left right back top");
  }
}

function roof(kit, block, [wing]) {
  const { faces } = wing, n = block.name;
  if (n === "101") {
    const f1 = faces[1], f2 = faces[2], f8 = faces[8], y16 = kit.height(16) + 0.1, y29 = kit.height(29) + 0.1;
    // 101 높은 쪽 옆벽의 세로 "ONE PENTAS" (22~28층 높이, 밤에 순백색 발광)
    const cutStart = kit.at(f1, 10.2, 0), cutEnd = kit.at(f1, 10.2, -19.8);
    const cutFace = { a: cutStart, b: cutEnd, ux: -f1.nx, uy: -f1.ny, nx: f1.ux, ny: f1.uy, long: 19.8 };
    kit.word(cutFace, 7, kit.height(25.0), "ONE PENTAS", { cap: 2.5, out: 0.18, ink: "#F8F9FC", glow: 2.2, turn: true });
    // 다리 옆 검은 격자 유리 상자(오른쪽 끝까지 이어짐, 약 3층)
    kit.box(cutFace, 11.4, 19.6, 0.0, 6.4, y29 - 2.6, y29 + 5.6, "bgrid", "boxglass", { roof: "roof", rim: "dark", deep: 0.25 });
    // 높은 쪽과 낮은 쪽 지붕 구릿빛 처마 띠
    kit.slab(cutFace, 0, 19.8, 0, 0.44, y29 - 0.22, y29 + 0.18, kit.flat("copper"), "front left right top under");
    kit.slab(f1, 10.2, 30.3, 0, 0.46, y16 - 0.22, y16 + 0.16, kit.flat("copper"), "front left right top under");
    // 8번 벽 위 세로 골 슬레이트 기계실 상자(벽과 나란히)
    mechBox(kit, f8, 0.2, 9.4, 0.0, 7.2, y29, 6.8);
    solarDeck(kit, f1, 13.0, 28.0, 2.2, 11.2, y16, 2);
    // 낮은 쪽 동 번호 "101" (물결 안쪽 민무늬 슬레이트 위)
    kit.word(f2, 9.2, kit.height(3.5), "101", { cap: 1.4, out: 0.48, ink: "#F8F9FC", glow: 2.1 });
  }
  if (n === "102") {
    const f3 = faces[3], f4 = faces[4], y27 = kit.height(27) + 0.1, y28 = kit.height(28) + 0.1;
    penthouse(kit, f3, 1.5, 19.1, 1.2, 13.5, y27, T);
    solarDeck(kit, f3, 3.0, 17.5, 3.0, 11.5, y27 + T - 0.28, 2);
    mechBox(kit, faces[9], 0.8, 10.2, 0.8, 7.8, y28, 6.8);
    kit.word(f4, 5.4, kit.height(4.4), "102", { cap: 1.4, out: 0.14, ink: "#F8F9FC", glow: 2.1 });
  }
  if (n === "103") {
    const f3 = faces[3], f2 = faces[2], f5 = faces[5], y29 = kit.height(29) + 0.1;
    penthouse(kit, f3, 1.4, 11.5, 1.6, 11.5, y29, T);
    mechBox(kit, faces[0], 1.2, 10.2, 1.0, 8.2, y29, 6.6);
    mechBox(kit, faces[9], 0.8, 9.8, 0.8, 7.4, y29, 6.8);
    kit.slab(f5, 0, f5.long, 0, 0.46, y29 - 0.22, y29 + 0.18, kit.flat("copper"), "front left right top under");
    kit.word(f2, 7.5, kit.height(4.5), "103", { cap: 1.35, out: 0.14, ink: "#F8F9FC", glow: 2.1 });
  }
  if (n === "104") {
    const f0 = faces[0], y28 = kit.height(28) + 0.1;
    mechBox(kit, faces[5], 0.6, 8.8, 1.2, 7.6, y28, 6.6);
    solarDeck(kit, f0, 4.0, 24.0, 2.5, 9.5, y28, 2);
    kit.word(f0, 9.9, kit.height(4.5), "104", { cap: 1.35, out: 0.14, ink: "#F8F9FC", glow: 2.1 });
  }
  if (n === "105") {
    const f4 = faces[4], f5 = faces[5], y32 = kit.height(32) + 0.1;
    penthouse(kit, f4, 2.0, 29.0, 1.8, 11.2, y32, T);
    mechBox(kit, f4, 7.8, 16.8, 2.2, 9.6, y32 + T, 6.8);
    kit.slab(f4, 14.0, f4.long, 0, 0.46, y32 - 0.22, y32 + 0.18, kit.flat("copper"), "front left right top under");
    kit.word(f5, 10.0, kit.height(3.5), "105", { cap: 1.35, out: 0.48, ink: "#F8F9FC", glow: 2.1 });
  }
  if (n === "106") {
    const f1 = faces[1], f3 = faces[3], f4 = faces[4], y28 = kit.height(28) + 0.1, y33 = kit.height(33) + 0.1;
    penthouse(kit, f1, 1.5, 15.5, 1.6, 12.0, y33, T);
    mechBox(kit, f1, 7.5, 15.0, 2.0, 9.2, y33 + T, 7.2);
    kit.slab(f3, 6.4, f3.long, 0, 0.46, y28 - 0.22, y28 + 0.18, kit.flat("copper"), "front left right top under");
    solarDeck(kit, f3, 4.0, 18.0, 2.5, 10.5, y28, 2);
    kit.word(f4, 8.6, kit.height(3.5), "106", { cap: 1.4, out: 0.48, ink: "#F8F9FC", glow: 2.1 });
  }
}

// 경관조명: 구릿빛 처마와 꼭대기, 모서리를 따라 오르는 금빛 줄등
function night(kit, block, wings) {
  for (const wing of wings) {
    kit.garden(wing, 0.6);
    kit.crest(wing, "gold", { power: 0.55, size: 0.05, halo: 1.2 });
    const top = kit.height(wing.levels) + 0.6;
    for (const f of wing.faces) {
      if (f.long > 2) kit.led(f, 0, kit.height(0) - 0.5, f.long, kit.height(0) - 0.5, 0.78, "gold", { power: 0.6, size: 0.04, halo: 1.1 });
      if (f.long > 7 && !(f.dent & 1)) kit.led(f, 0.02, kit.height(0), 0.02, kit.height(wing.mass.along(f, -0.15)[0]?.[2]?.levels || 1) - 0.4, 0.5, "gold", { power: 0.4, size: 0.04, halo: 0.9 });
    }
    kit.bathe(wing, "gold", 0.4, { down: 1.2 });
    kit.glow.spot([...wing.faces[0].a, top + 1.4], "red", { blink: 2.4 });
  }
}

// ── 동을 넘나드는 구조: 1층 필로티, 물결 리브, 스카이브릿지 ──

function marks(kit, blocks) {
  const walls = [], lights = [], doors = [];
  const collect = (res) => { if (!res) return; walls.push(...(res.walls || [])); lights.push(...(res.lights || [])); };
  const byName = Object.fromEntries(blocks.map((b) => [b.name, b]));

  // 1) 여섯 동 1층 필로티(구릿빛 3단 처마 + V/U자 틀 + 화강석 기둥)
  for (const b of blocks) {
    const wing = b.wings[0];
    const foot = pentasFoot(kit, { ring: wing.ring, h: b.base, tall: b.plinth - b.base });
    collect(foot);
    doors.push(...foot.doors.map((d) => [b.name, d]));
  }

  // 2) 북동 모서리 물결 구릿빛 살(101동 2번 벽, 106동 4번 벽, 105동 5번 벽)
  const waveSpec = [
    ["101", 2, 16],
    ["106", 4, 28],
    ["105", 5, 32],
  ];
  for (const [name, wallIdx, floors] of waveSpec) {
    const b = byName[name];
    if (!b) continue;
    const f = sides(b.wings[0].ring)[wallIdx];
    collect(pentasWave(kit, { a: f.a, b: f.b, h0: b.plinth, h1: b.plinth + floors * b.story, step: b.story }));
  }

  // 3) 103·102 사이 → 102 앞 탑 뒤 검은 격자 유리 탑 → 101동 V자 스카이브릿지(28층 바닥 높이 약 92m)
  const b102 = byName["102"];
  if (b102) {
    const h = b102.plinth + 28 * b102.story; // 약 91.9m
    collect(pentasBridge(kit, {
      pts: [[-27.5, -334.8], [6.4, -323.2], [9.2, -289.2]],
      h,
      tall: 5.8,
      deep: 6.8,
    }));
  }
  return { walls, lights, doors };
}

const planting = { deep: [1.4, 3.6], open: 0.2, fill: 0.3, trim: 0.36 };

export const pentas = {
  beds: planting,
  name: "pentas", of: "래미안원펜타스", visits: [["래미안 원펜타스 정원", 30, -214, 215]], skin: "slate", rail: { high: 0.55, tint: clear },
  floors: { 101: 29, 102: 28, 103: 29, 104: 28, 105: 32, 106: 33 }, story: T, plinth: 6.5, lift: 1.2, year: 2024,
  cells, paints, plan, mass, trim, roof, night, marks,
};
