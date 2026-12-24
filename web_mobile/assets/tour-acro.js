// 3D 임장: 아크로리버파크의 생김새. 실제 사진에서 잰 칸, 색, 벽마다의 배치, 지붕의 높낮이, 옥상.
// 적는 법은 tour-cell.js(칸과 글)와 tour-tower.js(조각과 연장)의 머리에 있다. 길이는 m, 층의 바닥이 0이다.
import { dent, GRANITE, GRAVEL, pairs, SEDUM, SHEET, slit, storeys, win } from "./tour-cell.js?v=20261225e";
import { STAIR } from "./tour-facade.js?v=20261225e";
import { paint } from "./tour-world.js?v=20261225e";

const T = 3.1, LOW = 0.5, HIGH = 2.5; // 한 층, 창이 놓이는 골의 아래와 위. 그 사이가 흰 띠로 남는다
const TWO = "v50 h38", band = [[], [LOW - 0.06, HIGH + 0.06]], full = [[0], [LOW - 0.06, HIGH + 0.06]];
const bars = (wide) => [[0, 0.07, 0, T], [0, wide, LOW - 0.09, LOW - 0.02], [0, wide, HIGH + 0.02, HIGH + 0.09]]; // 커튼월의 은색 살. 세로 살은 칸의 왼쪽 끝에만 있어 옆 칸과 나눠 쓴다
const sky = (x0, x1, more, look) => win(x0, x1, LOW, HIGH, more, { deep: 0.07, lean: 2.2, ...look });

const rail = paint("#9DB8B6"), clear = paint("#B7C6C8"); // 발코니와 옥상 난간의 유리

// 발코니: 흰 바닥판과 초록 기 도는 유리 난간. shift는 홀수 층을 옆으로 비켜 놓는 거리, notch는 앞으로 덜 나온 왼쪽 반의 깊이
const balcony = (shift = 0, deep = 1.35, notch = 0) => (kit, f, from, to, floor, y) => {
  if (floor < 3) return;
  const s0 = from + 0.08 + (floor % 2 ? shift : 0), s1 = to - 0.08 - (floor % 2 ? 0 : shift), mid = notch ? (s0 + s1) / 2 : s0, white = kit.flat("slab");
  for (const [a, b, d] of notch ? [[s0, mid, notch], [mid, s1, deep]] : [[s0, s1, deep]]) {
    kit.slab(f, a, b, 0, d, y - 0.26, y + 0.04, white);
    kit.pane(f, a + 0.04, b - 0.04, d - 0.05, y + 0.04, y + 1.12, rail);
    kit.slab(f, a + 0.02, b - 0.02, d - 0.08, d - 0.02, y + 1.12, y + 1.17, kit.flat("steel"), "front top");
  }
  kit.slab(f, s1 - 1.1, s1 - 0.4, 0.35, 1, y - 0.275, y - 0.26, kit.flat("dark"), "under"); // 비상 탈출구
  kit.fin(f, s0 + 0.04, 0, (notch || deep) - 0.05, y + 0.04, y + 1.12, rail);
  if (notch) kit.fin(f, mid, notch - 0.05, deep - 0.05, y + 0.04, y + 1.12, rail);
  kit.fin(f, s1 - 0.04, 0, deep - 0.05, y + 0.04, y + 1.12, rail);
};

const cells = {
  flat: { wide: 2, tall: T },
  plain: { wide: 2.4, tall: T, seams: [[0, 1.2], [LOW - 0.06, HIGH + 0.06]] },
  wide: { wide: 3.7, tall: T, seams: full, holes: [win(0.48, 3.22, LOW, HIGH, TWO)] },
  mid: { wide: 2.8, tall: T, seams: full, holes: [win(0.4, 2.4, LOW, HIGH, TWO)] },
  slim: { wide: 1.9, tall: T, seams: full, holes: [win(0.3, 1.6, LOW, HIGH, TWO)] },
  one: { wide: 2.3, tall: T, seams: full, holes: [win(0.42, 1.88, LOW, HIGH, "v50 h45", { sill: 0.5 })] },
  small: { wide: 2.1, tall: T, seams: full, holes: [win(0.5, 1.5, 1.2, HIGH, "v50", { sill: 0.22 })] },
  pair: { wide: 2.8, tall: T, seams: full, holes: [win(0.35, 1.2, LOW, HIGH, "h45", { sill: 0.6, panes: 1 }), win(1.6, 2.45, LOW, HIGH, "h45", { sill: 0.6, panes: 1 })] },
  slit: { wide: 1.4, tall: T, seams: full, holes: [slit(0.2, 1.2, LOW - 0.08, HIGH + 0.08)] },
  trio: { wide: 4.7, tall: T, seams: band, holes: [win(0.05, 1.5, LOW, HIGH, "h38", { deep: 0.16, panes: 1 }), dent(1.5, 3.3, LOW, HIGH), win(3.3, 4.65, LOW, HIGH, "h38", { deep: 0.16, panes: 1 })] },
  corner: { wide: 3.2, tall: T, seams: band, holes: [win(0, 2.9, LOW, HIGH, TWO, { left: 1.3, deep: 0.16 })] }, // 모퉁이를 돌아 이어지는 골판과 창
  nook: { wide: 2.6, tall: T, seams: band, holes: [dent(0, 1.45, LOW, HIGH), win(1.45, 2.45, LOW, HIGH, "h45", { sill: 0.5, deep: 0.16, panes: 1 })] },
  ends: { wide: 4.4, tall: T, seams: band, holes: [dent(0, 1.6, LOW, HIGH), win(1.6, 2.5, LOW, HIGH, "h45", { sill: 0.8, deep: 0.16, panes: 1 }), dent(2.5, 3.15, LOW, HIGH), win(3.15, 4.15, LOW, HIGH, "h45", { sill: 0.8, deep: 0.16, panes: 1 })] },
  bow: { wide: 6.2, tall: T, seams: band, holes: [win(0.2, 5.5, LOW, HIGH, "v40 h33 h67", { left: 1.3, right: 0.9, deep: 0.16 })] },
  r1: { wide: 4.3, tall: T, seams: full, holes: [win(0.1, 2.1, LOW, HIGH, TWO)] }, // 다섯 층마다 되풀이되는 창 셋
  r2: { wide: 4.3, tall: T, seams: full, holes: [win(0.1, 2.85, LOW, HIGH, TWO)] },
  r3: { wide: 4.3, tall: T, seams: full, holes: [win(0, 1.75, LOW, HIGH, TWO), slit(2.4, 3.5, LOW - 0.08, HIGH + 0.08)] },
  o1: { wide: 2.3, tall: T, seams: full, holes: [win(0.3, 1.6, LOW, HIGH, TWO)] },
  o2: { wide: 2.3, tall: T, seams: full, holes: [win(0.3, 2, LOW, HIGH, TWO)] },
  ga: pairs("[W t m] .", T, LOW, HIGH), // 두 층을 한 틀로 묶은 창. 두 층마다 살구색 판이 자리를 바꾼다
  gb: pairs("[W] . [m t]", T, LOW, HIGH),
  gc: pairs("[m t m] . [W]", T, LOW, HIGH),
  gd: pairs("[m] . [m t W]", T, LOW, HIGH),
  band: { wide: 1.2, tall: T, tile: true, seams: band, holes: [dent(0, 1.2, LOW, HIGH)] },
  ribbon: { wide: 3.2, tall: T, tile: true, seams: band, holes: [win(0, 3.2, LOW, HIGH, "v33 v66 h38", { deep: 0.16, panes: 3 })] },
  door: { wide: 3.9, tall: T, give: 1.3, seams: full, holes: [win(0.3, 3.6, 0.06, HIGH, "v33 v66", { deep: 0.26, panes: 3 })], out: balcony() },
  zigzag: { wide: 5, tall: T, give: 1.35, seams: full, holes: [win(0.4, 4.6, 0.06, HIGH, "v25 v50 v75", { deep: 0.26, panes: 4 })], out: balcony(1.3) },
  stair: { wide: 3.8, tall: T, give: 1.7, cap: "board", ribs: [[0, 3.8, 0, T, 0.155]], holes: [win(0.75, 1.42, 1.28, 2.46, "", { panes: 1, inner: STAIR, deep: 0.12 }), win(1.85, 2.9, 0.72, 1.1, "v50", { inner: STAIR, deep: 0.12 })] },
  board: { wide: 2.4, tall: T, tile: true, cap: "board", ribs: [[0, 2.4, 0, T, 0.155]] },
  eye: { wide: 4, tall: T, cap: "board", ribs: [[0, 4, 0, T, 0.155]], holes: [win(0.9, 2.3, 1.25, 1.95, "v50", { inner: STAIR, deep: 0.12 })] },
  core: { wide: 3.4, tall: T, cap: "core", ribs: [[0, 3.4, 0, T, 0.31]], holes: [win(0.4, 2.6, 0.9, 2.02, "v33 v66", { inner: STAIR, panes: 3 })] },
  smooth: { wide: 2.4, tall: T, tile: true, cap: "smooth", seams: [[], [0, 1.03, 2.07]] },
  cplain: { wide: 1.35, tall: T, tile: true, cap: "cplain", alt: bars(1.35) },
  cwide: { wide: 3.95, tall: T, cap: "cplain", alt: bars(3.95), holes: [sky(0.09, 3.93, "v66 h36 h70/0-66")] },
  cmid: { wide: 2.1, tall: T, cap: "cplain", alt: bars(2.1), holes: [sky(0.09, 2.08, "v55 h40")] },
  cone: { wide: 1.8, tall: T, cap: "cplain", alt: bars(1.8), holes: [sky(0.09, 1.78, "v50", { sill: 0.52 })] },
  ctwin: { wide: 4.6, tall: T, give: 1.5, cap: "cplain", alt: [...bars(4.6), ...[1.5, 2.9].map((x) => [x, x + 0.07, 0, T])], holes: [sky(0.45, 1.35, "", { sill: 0.7, panes: 1 }), sky(3.2, 4.1, "", { sill: 0.7, panes: 1 })] },
  cslit: { wide: 1.05, tall: T, cap: "cplain", alt: [...bars(1.05), [0, 1.05, HIGH + 0.1, T - 0.02]], holes: [slit(0.09, 1.03, 0.22, HIGH)] },
  cdoor: { wide: 4.4, tall: T, cap: "cplain", alt: bars(4.4), holes: [win(0.35, 4.05, 0.06, HIGH, "v33 v66", { deep: 0.1, panes: 3, lean: 2 })], out: balcony() },
  czig: { wide: 5.4, tall: T, cap: "cplain", alt: bars(5.4), holes: [win(0.35, 5.05, 0.06, HIGH, "v25 v50 v75", { deep: 0.1, panes: 4, lean: 2 })], out: balcony(1.6) },
  cstep: { wide: 5.2, tall: T, cap: "cplain", alt: bars(5.2), holes: [win(0.3, 4.9, 0.06, HIGH, "v25 v50 v75", { deep: 0.1, panes: 4, lean: 2 })], out: balcony(0, 2, 1.2) },
  cgrid: { wide: 2.1, tall: T, tile: true, cap: "cgrid", alt: [[0, 0.07, 0, T], ...[0, 1.033, 2.067].map((y) => [0, 2.1, y, y + 0.07])] }, // 옥상을 가린 유리 격자
  rib: { wide: 2.4, tall: T, tile: true, seams: [[0, 0.8, 1.6], []] }, // 옥상 기계실의 세로 이음 판
  port: { wide: 2.4, tall: T, seams: [[0, 0.8, 1.6], []], holes: [win(0.75, 1.75, 1.2, 2.3, "v50", { inner: STAIR, deep: 0.08 })] },
  hatch: { wide: 2.4, tall: T, seams: [[0, 0.8, 1.6], []], holes: [win(0.7, 1.7, 0.04, 2.15, "", { inner: STAIR, panes: 1, deep: 0.14 })], out: (kit, f, from, to, floor, y) => kit.slab(f, from + 0.3, from + 2.1, 0, 0.9, y + 2.4, y + 2.52, kit.flat("slab")) },
  boxes: { wide: 0.4, tall: 0.25, tile: true, seams: [[0], [0]] },
  panelling: { wide: 1.2, tall: T, tile: true, seams: [[0, 0.3, 0.6, 0.9], []] },
  vent: { wide: 2.6, tall: T, holes: [win(0.7, 1.9, 1.25, 1.95, "v50", { inner: STAIR, deep: 0.14 })] },
  cube: { wide: 4.9, tall: 8.1, holes: [win(2.1, 4.35, 3, 4.75, "v50 h30", { deep: 0.3 })] }, // 테라스하우스의 흰 상자
  loft: { wide: 4.4, tall: T * 2, seams: [[0], [0.4, 5.6]], holes: [win(0.4, 4, 0.4, 5.6, "v33 v66 h36 h52", { panes: 3, deep: 0.3 })] },
};

const paints = {
  white: { wall: "#F1F0ED", alt: "#7E8487", frame: "#3A3E40", glass: "#7F9F9E", shine: 0.2, gloss: 0.05, wear: 0.08, print: 0.22 },
  beige: { wall: "#F1F0ED", alt: "#DCCFB4", frame: "#3A3E40", glass: "#7F9F9E", shine: 0.2, gloss: 0.05, wear: 0.08, print: 0.22 }, // 흰 벽에 끼운 살구색 판
  grey: { wall: "#B4BBC0", alt: "#747A7E", frame: "#3A3E40", glass: "#7F9F9E", shine: 0.2, gloss: 0.06, wear: 0.08, print: 0.22 },
  tan: { wall: "#B4BBC0", alt: "#CDB898", frame: "#3A3E40", glass: "#7F9F9E", shine: 0.2, gloss: 0.06, wear: 0.08, print: 0.22 },
  silver: { wall: "#AAB3BA", frame: "#33383A", glass: "#6E8A90", shine: 0.2, gloss: 0.08, wear: 0.05, print: 0.12 },
  lit: { wall: "#E7E6E2", wear: 0.05, print: 0.2, lamp: 1.5 }, // 밤에 벽을 훑어 올리는 조명
  dark: { wall: "#5E676C", frame: "#2B2F31", glass: "#6E8A90", shine: 0.22, gloss: 0.08, wear: 0.05, print: 0.12 },
  stone: { wall: "#524F4D", skin: GRANITE, alt: "#403E3C", altSkin: GRANITE, frame: "#2B2F31", glass: "#7F9F9E", shine: 0.2, gloss: 0.12, altGloss: 0.1, wear: 0.06, print: 0.3 },
  sky: { wall: "#6F8A9B", skin: SHEET, alt: "#C6CCCF", frame: "#2C3335", glass: "#7FA3AC", shine: 0.26, gloss: 0.38, altGloss: 0.15, wear: 0.03, print: 0 },
  crown: { wall: "#6F8B9D", skin: SHEET, alt: "#D3D8DA", frame: "#2C3335", glass: "#7FA3AC", shine: 0.26, gloss: 0.42, altGloss: 0.15, wear: 0.03, print: 0, lamp: 1.5 }, // 강에서 올려다보면 꼭대기의 유리 상자가 통째로 희게 빛난다
  deep: { wall: "#2F4C63", skin: SHEET, alt: "#8C9CA8", frame: "#2C3335", glass: "#5F8391", shine: 0.26, gloss: 0.45, altGloss: 0.15, wear: 0.03, print: 0 }, // 꼭대기 골의 짙은 유리
  metal: { wall: "#848B92", frame: "#4A4F53", glass: "#6E8A90", gloss: 0.06, wear: 0.08, print: 0.1 },
  panel: { wall: "#C5C8CC", gloss: 0.1, wear: 0.05, print: 0.05 }, // 옥탑 틀의 반투명한 판
  slab: { wall: "#E0E2E0", wear: 0.06, print: 0.2 },
  steel: { wall: "#C2C8C9", gloss: 0.2, print: 0 },
  roof: { wall: "#CBC6BA", skin: GRAVEL, wear: 0.22, print: 0.35 },
  sedum: { wall: "#A39058", skin: SEDUM, wear: 0.1 }, // 마른 돌나물
  plant: { wall: "#56703F", skin: SEDUM, wear: 0.1 },
  leafy: { wall: "#8A7F3F", skin: SEDUM, wear: 0.1 },
  wood: { wall: "#B79672", wear: 0.2, print: 0.5 },
  brown: { wall: "#94806F", wear: 0.2, print: 0.4 },
  black: { wall: "#2A2C2F", wear: 0, print: 0 },
  blue: { wall: "#2C4A93", wear: 0, print: 0, lamp: 0.5 },
  green: { wall: "#3F9A78", wear: 0, print: 0, lamp: 0.5 },
  red: { wall: "#D95B43", gloss: 0.1, wear: 0.05, print: 0.1, lamp: 0.6 },
  timber: { wall: "#A87B4F", wear: 0.05, print: 0.2, glow: 0.35 }, // 현관 안: 늘 등이 켜져 있다
  marble: { wall: "#D9D3C7", wear: 0.03, print: 0.2, glow: 0.4 },
  ceiling: { wall: "#E4DED2", wear: 0, print: 0.05, glow: 0.5 },
  leather: { wall: "#5A4434", wear: 0, print: 0.1, glow: 0.3 },
  bulb: { wall: "#FFF1D6", wear: 0, print: 0, glow: 2.2 },
};

// ── 벽마다의 배치 ───────────────────────────────────────────

const TWIN = { 113: "108" }; // 도면이 똑같은 동
const GRAIN = 330; // 강을 바라보는 벽의 방위
const sideOf = (f) => "NESW"[Math.floor((((((Math.atan2(f.nx, f.ny) * 180) / Math.PI - GRAIN) % 360) + 360 + 45) % 360) / 90)];

const dice = (seed) => { let s = (seed * 48271 + 11) % 2147483647; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const hash = (text) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 1000003, 7);

// 사진에 잘 나오지 않은 벽은 같은 단지의 버릇대로 채운다: 남쪽은 거실과 침실, 북쪽은 침실과 계단실, 옆벽은 그 사이
const GROUPS = {
  S: ["wide mid slit", "door mid", "ga/gb@beige slit", "gb~/ga~@beige", "zigzag slit", "wide one"],
  N: ["mid one", "small slit mid", "stair@silver", "one slit", "wide slit", "pair"],
  E: ["slim slit", "wide one", "pair", "one", "wide", "ga/gb@beige"], W: ["one slit", "wide slim", "pair", "one", "wide", "ga/gb@beige"],
};
const wideOf = (word) => cells[/^[a-z]\w*/.exec(word)[0]].wide;

function guess(f, side, luck, open) {
  const long = f.long - (open[0] ? 3.2 : 0) - (open[1] ? 3.2 : 0), ends = (text) => `${open[0] ? "corner " : ""}${text}${open[1] ? " corner~" : ""}`;
  if (long < 1.9) return ends("_");
  let best = "_", least = 1e9;
  for (let n = 0; n < 60; n++) {
    const words = [];
    let sum = 0;
    while (words.length < 14) {
      const list = GROUPS[side], word = list[Math.floor(luck() * list.length)], wide = word.split(" ").reduce((s, t) => s + wideOf(t), 0);
      if (sum + wide > long * 1.12) break;
      if (words[words.length - 1] === word && luck() < 0.7) continue;
      words.push(word);
      sum += wide;
    }
    const miss = Math.abs(long - sum) / long + (words.length ? 0 : 0.6);
    if (miss < least) { least = miss; best = words.join(" ") || "_"; }
  }
  return ends(best);
}

// 사진에서 읽은 배치. "동.날개": { 벽: 글 }. 벽은 바깥에서 보아 왼쪽 끝부터 적는다
const TOWER = { // 유리 타워(103·109·114동)의 토막: 북쪽 혹, 남동쪽, 남쪽, 남서쪽, 몸통
  north: { 0: "band:1.6 door:4.1", 1: "_", 2: "slim:1.8 _:0.6 band:3.3", 3: "band:2 ribbon:5.3 band:0.8" },
  east: { 0: "_@lit", 1: "slit:1.3 mid:2.4 slim:2.1 _:0.9 pair:2.9 _:1.1 door:2.8", 2: "_", 3: "door:2.6", 4: "band:5.4", 5: "ribbon:4.6 _" },
  south: { 0: "_", 1: "_:0.5 mid:2.6 mid:2.5 slit:1.3", 2: "_", 3: "_", 4: "_", 5: "_" },
  west: { 0: "_:1.6 trio:4.8 _:0.4", 1: "_", 2: "_", 3: "door:4.6", 4: "_", 5: "_", 6: "mid:3 _", 7: "_" },
  body: {
    0: "_", 2: "one:2.3 slit:1.4 _", 5: "_", 7: "_:1.4 pair:3.3", 8: "_", 9: "_@lit", 10: "_", 12: "slit:1.4 _", 13: "_@lit", 14: "_",
    15: "_:0.4 one:1.8 _:0.8 one:2.2 _:1.2 zigzag:6.6 _:1.9 mid:2.9 _",
    16: "=4 _:11.9 czig:5.6@sky _:1.7 slit:1.2 _:1 wide:3.3 door:2.4 | ^-2 _:11.9 czig:5.6@sky cplain@sky",
    17: "=4 #sky cplain:1.1 cwide:3.95 cplain:1.5 cone:1.85 cplain:0.85 cmid:2.1 cplain:0.95 cslit:1.05 cplain:1.15 cone:1.75 cplain:1.4 cone:1.4 cplain | ^-2 #sky cplain:1.5 cwide:3.9 cplain cwide:2.9 cplain:1.4 cone:1.7 cplain:1.4 cone:1.4 cplain:1.2",
  },
};
const TALL = { // 105·110동의 31층
  0: "cplain:2.7@sky door slim slit wide zigzag one~ slit", 1: "slit:1.4 _", 3: "wide slit slim~:1.1", 5: "door slit",
  6: "=5 _:0.4 corner:2.3 _ slim:1.5 _:0.8", 7: "_", 8: "=5 smooth:2.7@silver ribbon", 9: "=5 band",
  10: "_:3.1 slim:1.1 _:0.6 slim:1.6 ctwin@sky | ^21 _:4.8 slim:1.6 ctwin:4.6@sky | ^-2 _:3.4 mid:3 ctwin:4.6@sky | ^-1 _:0.8 wide:4.4 _:1.2 ctwin:4.6@sky",
  11: "ctwin:4.5@sky band:1.8 ribbon:4.2 _ | ^-4 #sky cplain:1.3 cwide:3.95 cplain:1.3 cwide:3.95 cplain",
};
const ARMS = { // 106·111동의 세 갈래 몸
  0: "=4 _:0.8 mid:2.7 _:0.5 r1/r3/r2/r1/r1:4.3 _:0.3 slit:1.5 _:0.2 o1/o2/o2/o1/o1:2.3 _:0.6 bow", 1: "=4 mid", 3: "=4 wide slit:1.5 _", 5: "=4 mid slit zigzag slit mid", 7: "=4 wide slit:1.5 _", 9: "=4 _",
  10: "=4 corner:2.4 door:3 _:0.5 one:2.2 slit:1.3 _", 11: "=4 _", 13: "=4 mid _", 14: "=4 _:0.8 slit:1.3 _:1 mid:2.7 _:0.9 door:2.4 cplain@sky", 16: "=4 ctwin@sky",
  17: "=4 #sky cplain:3.4 cone:2 cplain:0.8 cstep:5.2 cplain", 18: "=4 _ mid _", 19: "=4 _:1.8 wide _", 20: "=4 _", 21: "=4 slim:1.9 _:1.2 door:3.4 _",
};
const LSHAPE = { // 108·113동
  0: {
    0: "_:1.2 slit:1.3 _:0.1 slim:1.8 _:0.5 wide:3.7 _:0.3 one:2.3 _:0.3 ribbon", 2: "_:1 slit:1.2 ga~/gb~:5.9@beige _", 5: "nook:2.6 stair:4.7@silver^o slim:1.4",
    7: "ribbon:0.5 one:2.3 core:2.7@dark^5 _:1.1@tan gc/gd:7.5@tan _@tan slim:1.6 slit:1.4", 8: "_ wide one _",
  },
  1: {
    0: "_:1.35 ga/gb:5.9@beige slit:1.2 _", 2: "_:0.5 one:2.3 one:2.4 _:0.6 wide:3.7 slim:1.8 slit:0.9", 3: "corner:2.8 _ one:2.3 _:0.4", 12: "wide:3.4 _", 13: "wide", 14: "board@silver", 15: "stair:4.6@silver^o corner~:2.6", 16: "_",
  },
};
const NORTH = { // 107·112동의 19층
  0: "door one", 2: "_ wide one slit _", 3: "band:1.3 _ band:1.3", 5: "smooth@dark^5", 6: "smooth@dark^5", 7: "smooth@dark^5", 8: "eye@silver^5", 9: "smooth@silver", 11: "wide _", 12: "board@silver", 13: "stair@silver^o", 14: "board@silver", 15: "door:3.2",
};
const WALLS = {
  100: {
    0: { 7: "door:3.6 stair:5.6@silver^o", 9: "one slit zigzag wide slit slim ga/gb@beige", 21: "stair:4.6@silver^o _" },
    1: { 3: "_ wide one slit", 4: "door:3.6 stair:4.8@dark^o one mid wide corner~:3" },
    2: { 3: "zigzag slit one wide corner~:3.2", 4: "corner one slit wide", 18: "stair:4.6@silver^o" },
  },
  101: { 0: { 5: "stair:4.6@silver^o corner~", 9: "door:3.7 mid" }, 1: { 5: "wide one slit _", 13: "stair:4.8@silver^o corner~" } },
  102: { 0: { 6: "one slit wide _:1 ga/gb@beige slit", 9: "ga/gb@beige slit one wide", 14: "corner:3 stair:4.4@silver^o", 20: "wide slit _", 34: "one slit zigzag mid small wide", 44: "stair:4.8@silver^o corner~:2.8" } },
  103: { 0: TOWER.north, 1: TOWER.east, 2: TOWER.south, 3: TOWER.west, 4: TOWER.body },
  104: {
    0: { 0: "door:4 wide one slit", 1: "one slit zigzag wide slit mid wide", 3: "wide mid zigzag slit", 6: "one", 10: "wide mid ribbon:2.8", 11: "ribbon:5.6 _:4.6 wide:3 mid:2.6 _ | ^-2 #sky cplain:5.6 _", 13: "core:4.2@dark slit:1.5 mid:2.8 door:4 corner~:3 | ^-1 core:4.2@dark _ wide:3.7 ribbon:4" },
    1: { 0: "ribbon:3 door wide slit mid small wide one", 7: "core:3.2@dark^3 core:3.2@dark^3", 11: "one one", 13: "one", 14: "_", 15: "corner:4.4 wide:3.6 mid:2.7 mid:2.7 wide:3.6 _", 16: "_", 17: "stair:5@silver^o ribbon:2.2" },
    2: { 1: "_ one slit wide mid", 5: "cplain:2.7@sky cmid:2.1@sky cplain@sky | ^-1 _", 8: "cplain@sky | ^-1 _", 10: "cplain:5.7@sky cdoor:4.6@sky _ | ^-1 _" },
  },
  105: {
    0: TALL, 1: { 1: "wide _ wide _ wide", 2: "_", 3: "_ vent _", 5: "_:0.6 wide _ wide _ wide _:0.6" },
    2: { 0: "door:3.2", 2: "one slit wide slim~ stair:4.4@silver ga/gb@beige slit", 6: "_:0.5 slim:2.2 _:0.5 slim:2.2 _:0.5 slim:2.2 _", 7: "band", 8: "smooth@dark^4.3", 9: "band", 11: "_ corner~:2.7", 13: "ribbon:1.2 _:1.2 wide:2.7 _", 14: "board@silver", 16: "stair@silver^o", 18: "board@silver" },
  },
  106: {
    0: ARMS,
    1: { 0: "wide slit one mid~ wide", 2: "one slit mid", 4: "_:0.3 slim:2.2 _:0.4 slim:2.2 _:0.4 wide _", 5: "band", 6: "smooth@dark^4.3", 7: "band", 8: "_ corner~:2.8", 9: "ribbon:1.2 _:1.2 wide:2.7 _", 10: "board@silver", 11: "stair@silver^o", 12: "board@silver", 13: "door" },
  },
  107: {
    0: { 0: "smooth@silver", 1: "nook:2.7 mid:2.7 _:1@tan gd~/gc~:7.5@tan _:1.6@tan gd/gc:7.5@tan _:1@tan slim:1.8 slit:1.4 _:0.8 slit:1.4 _ slim:1.9 wide:3.4", 3: "_@grey zigzag:5.4@grey _@grey", 5: "_:0.6@tan slit:1.3@tan ga~/gb~:5.9@tan _@tan" }, 1: NORTH,
  },
  108: LSHAPE,
  109: { 0: TOWER.west, 1: TOWER.south, 2: TOWER.east, 3: TOWER.north, 4: TOWER.body },
  110: {
    0: TALL, 1: { 0: "one slit wide slim~ stair:4.4@silver ga/gb@beige slit", 2: "_:0.8 slim:1.6 _:0.5 slim:1.6 _:0.4 slim:2.1 _:0.5 slim:1.8 _", 3: "band", 4: "smooth@dark^4.3", 5: "band", 6: "_ corner~:2.7", 7: "ribbon:1.2 _:1.4 wide:2.7 _", 8: "board@silver", 9: "stair@silver^o", 10: "board@silver", 11: "door:3.5" },
    2: { 1: "wide _ wide _ wide", 2: "_", 3: "_ vent _", 5: "_:0.6 wide _ wide _ wide _:0.6" },
  },
  111: {
    0: ARMS, 1: { 1: "wide one slit", 5: "wide _", 7: "one", 8: "band:1 _ band:0.7", 9: "ends:4.3 _:0.6 wide:3.4 _:0.6 one:2.3 _:0.2 mid:2.6 _:0.7 mid:2.6 _ ribbon:1.9" },
    2: { 0: "door:4.7", 2: "ga/gb@beige slit one wide", 5: "one slit mid", 8: "one slit wide", 15: "board@silver", 16: "stair@silver^o", 17: "board@silver" },
  },
  112: {
    0: { 1: "_:0.7 ga/gb:5.9@beige slit:1.3 slit:1.3 ga~/gb~:5.9@beige _:0.6 slit:1.3 wide:3.6 _:0.3 slit:1.3 ga/gb:5.9@beige _:0.4 slit:1.3 wide:3.7 zigzag:5.4 slit:1.3 ga~/gb~:5.9@beige _", 2: "door:2.9", 4: "stair@silver^o", 6: "slit:1.3 _:0.7 mid:3 _" }, 1: { ...NORTH, 4: "corner:2.4 slim:1.7 _:0.8 slim:1.7 slim:1.4 _:0.4 corner~:3.3" },
  },
  113: LSHAPE,
  114: { 0: TOWER.north, 1: TOWER.east, 2: TOWER.south, 3: TOWER.west, 4: TOWER.body },
};

function plan(block, w, faces) {
  const name = TWIN[block.name] || block.name, n = faces.length, luck = dice(hash(name) + w * 97), known = WALLS[block.name]?.[w] || {};
  const wrap = faces.map((f, i) => { const before = faces[(i + n - 1) % n]; return !(f.dent & 1) && f.long > 5 && before.long > 5 && luck() < 0.45; });
  let volume = 0;
  const tones = faces.map((f) => { if (f.dent & 1) volume++; return volume; }), grey = Array.from({ length: volume + 1 }, () => luck() < 0.22);
  return faces.map((f, i) => {
    const own = guess(f, sideOf(f), luck, [wrap[i], wrap[(i + 1) % n]]); // 적어 둔 벽에서도 불러 두어야 다른 벽의 모습이 바뀌지 않는다
    return storeys(known[i] ?? own, f.levels, grey[tones[i]] && !known[i] ? "grey" : "white", 3, "stone");
  });
}

// ── 지붕의 높낮이 ───────────────────────────────────────────

const GRID = "cplain:1.4@sky cwide:3.95@sky cplain@sky cmid:2.1@sky cplain:1@sky";
const BODY = (top) => [ // 유리 타워의 몸통. 16은 북쪽 벽, 17은 서쪽의 유리 벽
  [top, "17-1.3 16-1.5", "cplain@sky"], [top - 2, "17+1.3 17-9.5 16-1.5"], [top, "17-9.5 17<6.6 16+1.5", GRID], // 북쪽 끝만 남기고 물러난 유리 상자
  [top - 2, "17-2.2 17>6.6 17<9.6", "_@lit"], [top, "17+2.2 17-9.5 17>6.6 17<9.6"], [top, "17-9.5 17>9.6 17<20.5"], // 앞면을 판 흰 홈
  [top - 1, "17>20.5"], [top - 2, "17+9.5 17<20.5"], // 남쪽 덩어리와, 흰 덩어리가 올라앉는 바닥
];
const TERRACE = [[29, "8<0 6-4.5"], [31, "8<0 6+4.5", "_ wide _"], [31, "8>0"]];
const ARM = (top) => [ // 106·111동: 북쪽 유리 토막은 두 층 낮고, 동쪽 팔은 한 층 낮고, 서쪽 팔은 난간벽이 높다
  [top - 2, "17-4.4", ""], [top - 2, "17+4.4 17-6.4 17<1.5"], [top - 1, "11<9.1 11+0"], [top, "17>13.4", "_", 4.6],
  [top, "17+4.4 17-6.4 17>1.5 17<13.4", "_:1.4 wide _ wide _:1.4"], [top, "17+6.4 17<13.4 11-0"], [top, "11>9.1 11+0 17<13.4"],
];
const lower = (n) => [[n, ""]];
const MASS = {
  103: { 0: lower(33), 1: lower(33), 2: lower(33), 3: lower(33), 4: BODY(35) }, 109: { 0: lower(36), 1: lower(36), 2: lower(36), 3: lower(36), 4: BODY(38) }, 114: { 0: lower(36), 1: lower(36), 2: lower(36), 3: lower(36), 4: BODY(38) },
  104: { 0: [[32, "11>5.6 11-12", "_", 7.6], [32, "11<5.6 11-12"], [32, "11+12"]], 2: lower(32) }, // ACRO 글자가 붙는 흰 상자
  105: { 0: TERRACE, 1: [[3, "5<0", "_@stone", 3], [3, "5>0"]] }, 110: { 0: TERRACE, 2: [[3, "5<0", "_@stone", 3], [3, "5>0"]] },
  106: { 0: ARM(33) }, 111: { 0: ARM(22) },
};
const mass = (block, w) => MASS[block.name]?.[w];

// ── 옥상 ────────────────────────────────────────────────────

const deck = (kit, levels) => kit.height(levels) + 0.1;

// 계단실 위의 옥탑 틀: 골판을 두른 굵은 기둥과 보. LINK에 있는 동은 틀의 지붕이 기계실까지 납작하게 이어진다
const LINK = { 105: 15.9, 106: 15, 110: 15.9, 111: 15.1 };
function loft(kit, f, from, to, top, color) {
  const skin = kit.clothe("board", color), flat = kit.flat(color), deep = LINK[kit.block.name], base = top - 1.2;
  kit.cage(f, from, to, 0, deep || 6.4, top, base + (deep ? 5.6 : 5.8), "pure", { power: 0.6, size: 0.05, halo: 1.3 }); // 틀을 두른 줄등
  if (!deep) {
    kit.frame(f, from, to, 6.4, base, top + 4.6, skin, { post: 1.1, beam: 1, out: 0 });
    kit.busy.push([kit.at(f, from, -6.6), kit.at(f, from, 0), kit.at(f, to, 0), kit.at(f, to, -6.6)]);
    return;
  }
  const high = base + (kit.block.name === "111" ? 5.75 : 5.6), under = high - 0.95, back = 0.9;
  for (const [a, b] of [[from, from + 1.2], [to - 1.2, to]]) kit.slab(f, a, b, -2.4, 0, base, under, skin, "front left right back");
  kit.slab(f, from, to, -2.4, 0, under, high, skin, "front left right");
  kit.slab(f, from, to, -deep, -2.4, under, high, skin, "left right back");
  // 테두리 사이의 반투명한 판은 한 뼘 낮다
  const split = 2.4 + (deep - 2.4) * 0.66;
  for (const [y, look, down] of [[high, flat, false], [under, flat, true]]) for (const [a, b, c, d] of [[from, from + back, 0, deep], [to - back, to, 0, deep], [from + back, to - back, 0, 1], [from + back, to - back, split - 0.2, split + 0.2], [from + back, to - back, deep - 0.8, deep]]) kit.shell.cap([kit.at(f, a, -d), kit.at(f, a, -c), kit.at(f, b, -c), kit.at(f, b, -d)], y, look, down);
  for (const [c, d] of [[1, split - 0.2], [split + 0.2, deep - 0.8]]) { const ring = [kit.at(f, from + back, -d), kit.at(f, from + back, -c), kit.at(f, to - back, -c), kit.at(f, to - back, -d)]; kit.shell.cap(ring, high - 0.14, kit.flat("panel")); kit.shell.cap(ring, under + 0.1, kit.flat("panel"), true); }
}

const beds = (kit, { mass }) => { for (const { ring, deck, lift } of mass.pieces) if (!lift) kit.beds(ring, deck, kit.flat("sedum")); };
const bed = (kit, f, y, color, ...list) => { for (const [s0, s1, d0, d1] of list) kit.slab(f, s0, s1, -d1, -d0, y, y + 0.14, kit.flat(color), "front left right back top"); };

// 돛 모양의 표지: (s, y)는 아래 줄의 가운데
function sails(kit, f, s, y, k = 1) {
  const at = (pts) => pts.map(([a, b]) => [s + a * k, y + b * k]), arc = (x0, x1, y0, y1, bend, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x0 + (x1 - x0) * t + Math.sin(t * Math.PI) * bend, y0 + (y1 - y0) * t]; });
  const sail = (x0, x1, high, bend, wide, color) => kit.plate(f, at([...arc(x0, x1, 0.15, high, bend), ...arc(x0 + wide, x1, 0.15, high, bend * 0.55).reverse().slice(1)]), 0.06, kit.flat(color));
  sail(-1.35, -0.72, 2.5, -0.34, 0.16, "blue");
  sail(0.1, -0.62, 2.35, 0.36, 0.16, "blue");
  sail(0.42, 0.9, 1.9, -0.22, 0.14, "red");
  sail(1.62, 1, 2.3, 0.34, 0.16, "green");
  kit.plate(f, at([[-1.7, -0.05], [1.8, -0.05], [1.8, 0.03], [-1.7, 0.03]]), 0.06, kit.flat("blue"));
}

const ROOFS = {
  104(kit, [main, north, mid]) {
    const f = main.faces[11], y = deck(kit, 32);
    kit.plate(f, Array.from({ length: 25 }, (_, i) => { const t = i / 12; return i < 13 ? [9.7 + t * 3, y + 5.3 + Math.sin(t * 6.3) * 0.32 + t * 0.35] : [9.7 + (2 - t) * 3, y + 5.9 + Math.sin((2 - t) * 6.3) * 0.32 + (2 - t) * 0.35 + 0.2 * Math.sin((2 - t) * 3.1)]; }), 0.1, kit.flat("red")); // 산호빛 물결
    kit.word(f, 11.3, y + 3.7, "ACRO", { cap: 1.7, space: 0.14, glow: 2.4 });
    kit.word(f, 11.3, y + 2.15, "RIVER PARK", { cap: 0.42, space: 0.2, glow: 2.2 });
    sails(kit, north.faces[14], 3.8, kit.height(14.6));
    for (const wing of [main, north, mid]) beds(kit, wing);
  },
  107(kit, [main, north]) {
    const y = deck(kit, 13), grey = kit.flat("grey");
    kit.frame(main.faces[1], 0, 12.2, main.faces[0].long, y, y + 6, grey, { post: 0.95, beam: 1, bays: 3, out: 0 });
    kit.frame(main.faces[5], 0.2, main.faces[5].long - 0.2, 5.4, y, y + 5.4, grey, { post: 0.9, beam: 0.95, bays: 2, out: 0 });
    const w = main.faces[1], e = main.faces[5];
    kit.busy.push([kit.at(w, 0, -9), kit.at(w, 0, 0), kit.at(w, 12.2, 0), kit.at(w, 12.2, -9)], [kit.at(e, 0, -5.6), kit.at(e, 0, 0), kit.at(e, e.long, 0), kit.at(e, e.long, -5.6)]);
    for (const wing of [main, north]) beds(kit, wing);
  },
  112(kit, [main, north]) {
    const w = main.faces[1], y = deck(kit, 14);
    kit.frame(w, 0, 12.2, main.faces[0].long, y, y + 6, kit.flat("grey"), { post: 0.95, beam: 1, bays: 3, out: 0 });
    kit.busy.push([kit.at(w, 0, -8.6), kit.at(w, 0, 0), kit.at(w, 12.2, 0), kit.at(w, 12.2, -8.6)]);
    for (const wing of [main, north]) beds(kit, wing);
  },
  105(kit, [main, house, north]) { long31(kit, main); terrace(kit, house, house.faces[5]); hall(kit, north, north.faces[16]); },
  110(kit, [main, north, house]) {
    long31(kit, main);
    terrace(kit, house, house.faces[5]);
    hall(kit, north, north.faces[9]);
    kit.word(north.faces[6], 5, kit.height(16.95), "ACRO RIVER PARK", { cap: 1, turn: true, space: 0.16, most: 16.6 });
  },
  106(kit, [main, north]) { arms(kit, main, 33); hall(kit, north, north.faces[11]); },
  111(kit, [main, long, link]) {
    arms(kit, main, 22);
    const f = link.faces[16], y = deck(kit, 14);
    kit.box(f, -8, -0.2, 9.3, 15.1, y, y + 5.75, ["port _ hatch | ^1 _", "_", "_", "_"], "metal");
    bed(kit, f, y, "sedum", [-19.4, -16.6, 4.2, 8.7], [-15.2, -9, 3.7, 6.7], [-7.8, -1.5, 3.7, 6.7], [-15.6, -12.5, 7.8, 10.6]);
    bed(kit, f, y, "brown", [1, 3.6, 16.6, 18], [4.4, 8, 16.6, 18]);
    bed(kit, f, y, "plant", [1.4, 3, 20.4, 21.6]);
    kit.box(main.faces[17], 6.2, 11.3, -1.5, 0, y, y + 3.2, "small small", "white");
    sails(kit, long.faces[8], 5.2, kit.height(12.7), 1.05);
    kit.word(long.faces[8], 5.2, kit.height(12.7) - 0.42, "ACRO RIVER PARK", { cap: 0.26, space: 0.1 });
  },
};

// 105·110동의 31층: 회색 띠가 옥상 위로 솟은 상자
function long31(kit, { faces }) {
  const y = deck(kit, 31);
  kit.box(faces[8], 0, 2.7, 0, 3, y + 1.1, y + 4.2, ["_", "smooth", "_ port:1.8 _", "_"], "silver");
  kit.box(faces[8], 0, 4.2, 3, 6.6, y, y + 3.6, ["_", "_", "_", "_ hatch _"], "white");
}

// 105·106·110·111동 북쪽 날개의 옥상: 기계실은 외벽에서 솟고(^4.3), 하얀 마당에 마른 풀밭 몇 칸
function hall(kit, wing, f) {
  const y = wing.mass.pieces[0].deck;
  bed(kit, f, y, "wood", [-5.4, -4.2, 3.2, 8.2], [-3.3, -1.9, 3, 5.8]);
  kit.busy.push([kit.at(f, -6.5, -16.6), kit.at(f, -6.5, 1), kit.at(f, 12, 1), kit.at(f, 12, -16.6)]);
  beds(kit, wing);
}

// 106·111동의 높은 몸: 가운데의 회색 기계실, 한 단 낮은 유리 토막 위의 갈색 마루
function arms(kit, { faces }, levels) {
  const f = faces[17], y = deck(kit, levels), low = deck(kit, levels - 2);
  kit.box(f, 5.6, 13.2, 11.4, 17.8, y, y + 8, ["_ hatch _ | ^1 _ port _", "_ hatch _ | ^1 _", "_", "_"], "metal");
  bed(kit, f, low, "brown", [0.9, 12.4, 1.5, 3.4]);
  bed(kit, f, low, "plant", [0.7, 12.6, 0.45, 1.3]);
}

// 3층 테라스하우스: 흰 상자 셋이 검은 돌벽에서 튀어나오고 저마다 지붕 마당이 있다
function terrace(kit, { faces, mass }, f) {
  const y = mass.pieces[1].deck;
  for (const s of [0.5, 7.4, 14.3]) {
    kit.box(f, s, s + 4.9, -0.5, 4.8, 5, 13.1, ["_", "cube", "_", "_"], "white", { story: 8.1, deep: 1.25 });
    bed(kit, f, 11.85, "wood", [s + 1.2, s + 3, 0.5, 3.8]);
  }
  bed(kit, f, y, "wood", [2, 6, 7.4, 9.2], [7.4, 13.4, 7.4, 9.2], [14.4, 19.2, 7.4, 9.2], [7.4, 12.6, 5.4, 6.8], [14.4, 18.8, 5.4, 6.8]);
}

// 유리 타워(103·109·114동)의 꼭대기. 북쪽 벽(16번)을 따라 동쪽 끝에서 잰 자리 s와 그 벽에서 안으로 들어온 깊이 d로 적는다
function crown(kit, wings) {
  const { faces, levels } = wings.find(({ faces }) => faces.length > 12), f = faces[16], w = faces[17], W = f.long, S = w.long;
  const floor = kit.height(levels - 2) + 0.1, roof = kit.height(levels), north = roof + 6.2, at = (s, d) => kit.at(f, s, -d);
  const west = (s, d) => north - (5.3 * Math.max(0, d)) / S, east = (s, d) => north - (1.5 * Math.max(0, d)) / S; // 남쪽으로 갈수록 낮아진다
  const glass = (a, b, name = "cgrid", ink = "crown") => kit.screen(at(...a), at(...b), roof, west(...a), west(...b), name, ink, true), coping = kit.flat("steel");
  // 서쪽의 유리 상자: 앞면을 가린 격자가 지붕 위로 이어지고 흰 홈이 끝까지 뚫려 있다
  glass([W, S], [W, 9.6]);
  glass([W, 6.6], [W, 0]);
  glass([W, 0], [W - 1.3, 0]);
  glass([W - 1.3, 1.5], [17.6, 1.5]);
  glass([17.6, 1.5], [17.6, S]);
  glass([17.6, S], [W, S], "smooth", "white");
  for (const d of [6.6, 9.6]) kit.screen(at(W, d), at(W - 2.2, d), kit.height(levels - 2), west(0, d), west(0, d), "plain", "lit", true);
  kit.screen(at(W - 2.2, 9.6), at(W - 2.2, 6.6), roof, west(0, 9.6), west(0, 6.6), "plain", "lit", true);
  kit.shell.cap([at(17.6, S), at(17.6, 1.5), at(W - 2.2, 1.5), at(W - 2.2, S)], roof + 0.1, kit.flat("roof"));
  // 동쪽의 흰 덩어리: 띠창 두 층, 북쪽은 속이 빈 틀, 동쪽 벽에는 푸른 유리 틈
  const body = [[1.8, 0], [12.5, 0], [12.5, S + 0.6], [0, S + 0.6], [0, 6.7], [1.8, 6.7]], slot = [S + 0.6 - 9.6, S + 0.6 - 6.6];
  kit.house(body.map((p) => at(...p)), floor - 0.1, roof, ["ribbon:3.8 _:1.4 pair/mid:2.6 _", "cplain:4.5@deep _", "_ mid _:1 mid _ slit _", `_:4.4 one/plain:1.8 _:0.4 cplain:3@deep _:1.4 one:1.2 _:1.4 one _`, "_", "_:2.2 ribbon _:0.4"], "white", { roof: null });
  kit.hull(f, body, roof, east, ["", "plain", "plain", "", "plain", "plain"], "white", { deep: 1.4 });
  const e = S + 0.6, wall = (d0, d1, y0, ink = "white", name = "plain") => kit.screen(at(0, d0), at(0, d1), y0, east(0, d0), east(0, d1), name, ink, true);
  wall(e, slot[1], roof);
  wall(slot[0], 6.7, roof);
  kit.screen(at(0, slot[1]), at(0, slot[0]), roof, roof + 1.6, roof + 1.6, "cplain", "deep", false);
  kit.screen(at(0, slot[1]), at(0, slot[0]), north - 2.4, east(0, slot[1]), east(0, slot[0]), "plain", "white", true); // 틈 위로 지나는 보
  kit.screen(at(3, slot[1]), at(3, slot[0]), roof, north - 2, north - 2, "plain", "lit", false);
  for (const d of slot) kit.screen(at(0, d), at(3, d), roof, north - 2, north - 2, "plain", "lit", true);
  // 북쪽의 틀: 기둥 셋과 보, 그 뒤로 물러난 유리
  const white = kit.flat("white");
  for (const [a, b] of [[1.8, 2.6], [4.7, 5.4], [11.7, 12.5]]) kit.slab(f, a, b, -0.8, 0, roof + 1, north, white, "front left right back");
  kit.slab(f, 1.8, 17.7, -0.8, 0, north - 0.95, north, white);
  kit.slab(f, 1.8, 12.5, -0.3, 0, roof, roof + 1.1, white, "front back top");
  kit.screen(at(12.5, 3), at(5.4, 3), roof, north - 0.9, north - 0.9, "cplain", "deep", true);
  kit.screen(at(5.4, 3), at(1.8, 3), roof, north - 0.9, north - 0.9, "plain", "lit", true);
  // 가운데 골: 짙은 유리 벽이 안쪽에 선다
  kit.screen(at(17.6, 4.5), at(12.5, 4.5), floor, north - 1, north - 1, "cplain", "deep", false);
  // 지붕 끝의 은색 갓
  for (const [a, b, high] of [[[W, S], [W, 0], west], [[W, 0], [1.8, 0], east], [[1.8, 6.7], [1.8, 0], east], [[0, e], [0, 6.7], east]]) {
    const [p, q] = [at(...a), at(...b)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
    for (const o of [0.08, -0.2]) kit.shell.wall(o > 0 ? [p[0] + n[0] * o, p[1] + n[1] * o] : [q[0] + n[0] * o, q[1] + n[1] * o], o > 0 ? [q[0] + n[0] * o, q[1] + n[1] * o] : [p[0] + n[0] * o, p[1] + n[1] * o], (o > 0 ? high(...a) : high(...b)) - 0.1, (o > 0 ? high(...a) : high(...b)) + 0.16, coping, (o > 0 ? high(...b) : high(...a)) - 0.1, (o > 0 ? high(...b) : high(...a)) + 0.16);
  }
  // 유리 상자의 모서리마다 켠 흰 줄등
  if (kit.glow) {
    const look = { power: 0.9, size: 0.07, halo: 1.8 }, up = (a, b, high) => kit.glow.line([...at(...a), high(...a) + 0.15], [...at(...b), high(...b) + 0.15], "white", look);
    for (const [a, b] of [[[W, S], [W, 9.6]], [[W, 6.6], [W, 0]], [[W, 0], [17.6, 0]], [[17.6, 1.5], [17.6, S]], [[W, S], [17.6, S]]]) up(a, b, west);
    up([17.6, 0], [1.8, 0], east);
    for (const d of [S, 9.6, 6.6, 0]) kit.glow.line([...at(W, d), roof - 0.4], [...at(W, d), west(W, d)], "white", look);
  }
  // 띠창 앞의 옥상 정원과 북쪽 혹의 풀밭
  for (const [s0, s1, d0, d1] of [[0.9, 0.9, 0.8, 6.2], [1, 7.4, -4.7, -4.7], [1.2, 2.6, -3, -2.4], [5.2, 7.2, -2.8, -2.4], [18.4, 25.4, 0.7, 0.7]]) {
    const n = Math.max(1, Math.round(Math.hypot(s1 - s0, d1 - d0) / 0.85));
    for (let k = 0; k <= n; k++) { const t = k / n, j = (k * 0.618 + s0) % 1; kit.bush(f, s0 + (s1 - s0) * t, -(d0 + (d1 - d0) * t), floor, 0.55 + 0.35 * j, 1.35 + 1.1 * ((j * 7.3) % 1), j > 0.72 ? "leafy" : "plant"); }
  }
  // 남쪽 지붕 끝에 걸친 글자판. 그 아래는 한 층 트인 마당이다
  const south = faces.reduce((a, g) => (g.ny * f.ny + g.nx * f.nx < -0.9 && -(g.a[0] - f.a[0]) * f.nx - (g.a[1] - f.a[1]) * f.ny > 28 ? g : a), faces[7]), y = floor + 2.15;
  kit.slab(south, south.long, south.long + 14.2, -0.45, 0.02, y, y + 2.15, white, "front left right back top under");
  kit.word(south, south.long + 7.1, y + 1.07, "ACRO RIVER PARK", { cap: 1.05, most: 13.2, space: 0.1, glow: 2.2 });
}

function roof(kit, block, wings) {
  if (wings.length > 4) crown(kit, wings);
  else if (ROOFS[block.name]) ROOFS[block.name](kit, wings);
  else for (const wing of wings) beds(kit, wing);
}

// 경관조명: 유리 타워의 흰 홈을 아래에서 꼭대기까지 훑는 빛, 옥탑 틀을 두른 줄등, 아랫단 돌 위의 따뜻한 줄등
function night(kit, block, wings) {
  const known = WALLS[TWIN[block.name] || block.name] || {}, bright = { power: 0.8, size: 0.06, halo: 1.6 };
  wings.forEach((wing, w) => {
    kit.garden(wing);
    if (wing.levels > 9) kit.crest(wing, "pure", { power: 0.3, size: 0.05, halo: 1 });
    wing.faces.forEach((f, i) => {
      const top = kit.height(wing.levels), text = known[w]?.[i] || "";
      if (text === "_@lit") for (const s of [0.12, f.long - 0.12]) kit.led(f, s, kit.height(3), s, top, 0.06, "white", bright);
      if (wing.faces.length > 12 && wings.length > 4 && i === 17) for (const s of [6.72, 9.48]) kit.led(f, s, kit.height(4), s, top, -0.1, "white", bright);
      if (wing.levels > 9 && f.long > 4) kit.led(f, 0, kit.height(3), f.long, kit.height(3), 0.08, "warm", { power: 0.35, size: 0.035, halo: 0.8 });
      if (wing.levels > 9 && f.long > 5 && !/win|wide|mid|zig|door|g[a-d]|c[a-z]+/.test(text || "wide") && wing.faces.length <= 12) kit.glow.wash(f, 0.2, f.long - 0.2, kit.height(3) + 0.2, Math.min(top, kit.height(12)), "pure", { power: 0.45, step: 2.4, out: 0.12 });
    });
  });
  if (block.levels > 24) kit.glow.spot([...wings[0].faces[0].a, kit.height(Math.max(...wings.map((w) => w.levels))) + 7], "red", { blink: 2.4 });
}

// ── 현관 ────────────────────────────────────────────────────

export const PORCH = { half: 3.7, deep: 3.4, tall: 5, glass: 2.9, gap: 0.95 }; // 돌 문틀의 반폭, 깊이, 높이, 유리가 선 깊이, 문의 반폭

function porch(kit, { door: [x, y, nx, ny], name }) {
  const { half, deep, tall, glass } = PORCH, f = { a: [x, y], ux: -ny, uy: nx, nx, ny, long: 0 }, stone = kit.clothe("flat", "stone"), dark = kit.flat("black"), low = -0.6, slab = (s0, s1, o0, o1, y0, y1, look, faces) => kit.slab(f, s0, s1, o0, o1, y0, y1, look, faces);
  for (const side of [-1, 1]) { const [a, b] = [half * side, (half - 0.62) * side].sort((p, q) => p - q); slab(a, b, 0, deep, low, tall - 0.9, stone, "front left right"); }
  slab(-half, half, 0, deep, tall - 0.9, tall, stone);
  slab(-half, half, deep - 0.35, deep, tall, tall + 0.32, stone);
  slab(-half, half, 0, 0.02, low, tall, stone, "back"); // 문이 난 벽이 문틀보다 좁은 동에서는 뒤가 드러난다
  slab(-half + 0.62, half - 0.62, 0.02, deep - 0.05, low, 0.12, kit.flat("grey"), "front top");
  // 유리 앞면의 틀과, 그 안쪽의 밝은 로비
  const inner = half - 0.62, y1 = tall - 0.9;
  for (const s of [-inner, -PORCH.gap, 0, PORCH.gap, inner]) slab(s - 0.05, s + 0.05, glass - 0.1, glass, 0.12, s === 0 ? 2.75 : y1, dark, "front left right back");
  slab(-inner, inner, glass - 0.1, glass, 2.7, 2.85, dark);
  slab(-inner, inner, glass - 0.1, glass, 0.1, 0.2, dark, "front top back");
  for (const [a, b] of [[-inner, -PORCH.gap], [-PORCH.gap, 0], [0, PORCH.gap], [PORCH.gap, inner]]) { kit.pane(f, a, b, glass - 0.05, 0.12, 2.75, clear); kit.pane(f, a, b, glass - 0.05, 2.8, y1, clear); }
  for (const s of [-0.16, 0.16]) slab(s - 0.02, s + 0.02, glass, glass + 0.05, 0.9, 1.7, kit.flat("steel"));
  slab(-inner, inner, 0.02, 0.1, 0.12, y1, kit.clothe("panelling", "timber"), "front");
  slab(-inner, -inner + 2, 0.1, 0.16, 0.12, 3.4, kit.flat("marble"), "front right");
  for (const s of [-inner + 0.01, inner - 0.01]) kit.shell.wall(kit.at(f, s, s < 0 ? glass : 0.05), kit.at(f, s, s < 0 ? 0.05 : glass), 0.12, y1, kit.flat("marble"));
  slab(inner - 0.12, inner - 0.02, 0.5, 2.1, 0.75, 1.75, kit.clothe("boxes", "steel"), "left front back top under"); // 우편함
  slab(-inner + 0.25, -inner + 0.85, 0.5, 2.2, 0.12, 0.52, kit.flat("leather"), "front left right back top"); // 긴 의자
  for (const s of [-half - 0.75, half + 0.75]) { slab(s - 0.42, s + 0.42, deep - 1.1, deep - 0.26, -0.3, 0.55, kit.flat("dark"), "front left right back top"); kit.bush(f, s, deep - 0.68, 0.5, 0.5, 1.1); } // 문 옆의 화분
  slab(-inner, inner, 0.05, glass, y1 - 0.02, y1, kit.flat("ceiling"), "under");
  for (const o of [0.7, 1.7]) slab(-inner + 0.4, inner - 0.4, o, o + 0.16, y1 - 0.05, y1 - 0.03, kit.flat("bulb"), "under");
  for (const s of [-2.4, 0, 2.4]) slab(s - 0.16, s + 0.16, deep - 0.3, deep - 0.05, y1 - 0.02, y1, kit.flat("bulb"), "under");
  kit.led(f, -half + 0.62, tall - 0.93, half - 0.62, tall - 0.93, deep + 0.03, "warm", { power: 0.6, size: 0.03, halo: 0.7 });
  kit.porches.push({ ring: [kit.at(f, -half, 0), kit.at(f, -half, deep), kit.at(f, half, deep), kit.at(f, half, 0)], tall: tall + 0.3 });
  kit.word(f, half - 0.31, 1.9, name, { cap: 0.17, out: deep + 0.02, ink: "#F2F1EC", glow: 1 });
}

// ── 마당 ────────────────────────────────────────────────────

const SEORI = [[-175.4, -74.7], [-125.7, -46.5], [-108.1, -46.8], [-99.4, -42.4], [-41.9, 5.3], [-10.9, 23.7], [27.4, 29.8], [86.9, 81.3], [112.8, 83], [142.5, 98.8]]; // 단지를 가로지르는 서리길

// 단지 안내도의 이름과 사진에서 읽은 자리다(tour-yard.js)
const yard = [
  ["acroGate", 82.5, -38.2, 330.4, { car: 11 }], // 107동과 113동 사이의 정문(GATE 2)
  ["rockFalls", -104.5, -113.5, 150.5, { wide: 23, deep: 17, seed: 3 }], // 기암어초원
  ["zigzag", 125, 72, 60.5, { wide: 13, deep: 9 }], // 입구마당
  ["waterWall", -141.5, -24.5, 118, { wide: 11.5, tall: 2.6 }], // 노르딕티가든
  ["pavilion", 39, 17.5, 330.5, { wide: 9, deep: 4.8 }], ["pavilion", -30.5, 46.5, 150.5, { wide: 8.2, deep: 4.5 }], ["pavilion", 65.5, 102.5, 150.5, { wide: 6.6, deep: 4.2 }], ["pavilion", 118, 26.5, 330.5, { wide: 8, deep: 4.5 }], // 서리마당, 선의정원, 화담정원, 플라워리버가든
  ["mosaic", 4.5, -32.8, 330.5, { seed: 2 }], // 허브노트가든
  ["playground", -169.5, -89.5, 60.5, { kind: 0 }], ["playground", -21.5, 31, 150.5, { kind: 1 }], ["playground", 74, 87.5, 150.5, { kind: 2 }],
  ["gym", -117.5, -182, 60.5], ["gym", 64.5, 36, 330.5],
  ["rampRoof", -60.6, -129.3, 60.8, { wide: 7.4, long: 13.5 }], ["rampRoof", 61.7, -1.6, 150.4, { wide: 7.4, long: 13.5 }], ["rampRoof", 24.8, 75, 329.7, { wide: 7.4, long: 13.5 }], // GATE 1, 2, 3 안쪽의 지하주차장 입구
  ["slabPath", SEORI, { wide: 1.9 }],
  ["corten", [[-122.8, -44.5], [-107.6, -44.2], [-99, -39.3], [-82.7, -25.8]]], ["corten", [[-43.9, 0.9], [-39.6, 4.2], [-11.8, 20.7], [-7.1, 22.2], [8.9, 24.7]]], ["corten", [[34.3, 38.6], [83.5, 81.1]]],
  ...[
    [-163.5, -65.3], [-144.3, -59.7], [-129.2, -46], [-108.8, -48.9], [-94.3, -35.3], [-76.6, -26.4], [-64.5, -10.6], [-46.8, -1.7], [-33.4, 13], [-14.6, 18.9], [2.6, 28.1], [23.1, 26.9], [36.9, 41], [54.4, 50.2], [66.1, 66.3], [83.4, 75.3], [119.6, 84.1], [134.9, 97.4],
    [-90, -104], [-118, -124], [-72, -40], [-90, -52], [32, 11], [46, 22], [12, -27], [-4, -37], [110, 21], [126, 31], [-134, -18], [132, 80],
  ].map(([x, y]) => ["lantern", x, y, 0]),
];

const planting = { deep: [1.1, 3.8], open: 0.3, fill: 0.16, trim: 0.5 }; // 관목 화단을 두르는 버릇(tour-bed.js)

export const acro = { name: "acro", beds: planting, skin: "white", stone: "stone", rail: { high: 0.55, tint: clear }, cells, paints, plan, mass, roof, loft, porch, night, yard };
