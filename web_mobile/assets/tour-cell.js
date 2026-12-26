// 3D 임장에서 공들여 짓는 단지의 벽 조각(칸). 한 층이나 두 층 높이의 토막에 창, 살대, 줄눈, 골판을 m로 적으면 그림 한 장이 된다.
// 벽마다 칸을 늘어놓는 글을 읽어 자리를 정하는 일도 여기서 한다. 벽을 세우는 것은 tour-tower.js, 단지마다의 생김새는 tour-acro.js다.
import {
  DataArrayTexture, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping, RGBAFormat,
} from "./vendor/three.js?v=188c";
import { GRILLE, HOME } from "./tour-facade.js?v=20261226inside15";
import { hex } from "./tour-matter.js?v=20261226inside15";
import { easel, soon, tier } from "./tour-tier.js?v=20261226inside15";

export const HOLES = 8, MAP = 128, INKS = 5, FOLD = 8; // 한 칸에 낼 수 있는 창의 수, 가로 자리로 창을 찾는 눈금, 색 한 벌의 자리 수, 한 줄에 놓는 색의 벌 수(그림의 높이는 휴대폰에서 4096줄까지다)
const NEUTRAL = 204; // 그늘도 반짝임도 없는 밝기
const BARE = 8; // 창 없이 한 단 들어간 벽
export const IRON = 1, CLEAR = 2; // 창 앞의 난간: 쇠창살, 유리
export const LOBBY = 9; // 1층의 환한 로비가 들여다보이는 유리
export const PANEL = 0, GRANITE = 1, SHEET = 2, GRAVEL = 3, SEDUM = 4; // 재질: 도장 판, 화강석, 뒷면을 칠한 유리, 옥상 자갈, 옥상 풀

// ── 칸 그리기 ───────────────────────────────────────────────

// 창: 왼쪽, 오른쪽, 아래, 위(m)와 살대. "v40 h30/40-100"은 폭의 40%에 세로대, 높이의 30%에 폭 40~100%만큼 가로대라는 뜻이다.
// sill은 창 아래에 끼운 벽색 살판, left와 right는 창 옆에 같은 깊이로 덧댄 골판의 크기. 칸의 끝에 닿은 창은 옆 칸이나 모퉁이 너머로 이어진다
export const win = (x0, x1, y0, y1, bars = "", look = {}) => ({ x0, x1, y0, y1, bars, inner: HOME, deep: 0.22, frame: 0.055, bar: 0.05, sill: 0, left: 0, right: 0, panes: 2, lean: 1, ...look });
export const slit = (x0, x1, y0, y1, look = {}) => ({ x0, x1, y0, y1, inner: GRILLE, deep: 0.16, ...look }); // 실외기실 살창
export const dent = (x0, x1, y0, y1, look = {}) => ({ x0, x1, y0, y1, inner: BARE, deep: 0.16, ...look }); // 한 단 들어간 골판

// 두 층씩 한 틀로 묶은 창들. "[W t m] . [W]"에서 W는 넓은 창, m은 좁은 창, t는 색을 달리한 판, s는 살창, .은 흰 기둥이고
// [ ] 안에서는 위아래 창 사이도 낮춰 칠한다
const SPAN = { W: 2.75, m: 1.6, t: 0.7, s: 1.1, ".": 0.85, ",": 0.4 };
export function pairs(words, story, low, high, bars = "v50 h38") {
  const holes = [], alt = [], shade = [], rows = [0, story];
  let x = 0, from = 0;
  for (const c of words.replace(/ /g, "")) {
    if (c === "[") from = x;
    else if (c === "]") shade.push([from + 0.05, x - 0.05, high - 0.02, story + low + 0.02, 176]);
    else {
      const a = x + 0.05, b = (x += SPAN[c]) - 0.05;
      if (c === "W" || c === "m") for (const y of rows) holes.push(win(a, b, y + low, y + high, bars));
      if (c === "s") for (const y of rows) holes.push(slit(a, b, y + low - 0.06, y + high + 0.06));
      if (c === "t") alt.push([a, b, low, story + high]);
    }
  }
  return { wide: x, tall: story * 2, holes, alt, shade, seams: [[0], [0, story]] };
}

function sketch({ wide, tall, holes = [], alt = [], shade = [], ribs = [], seams = [[], []], after = [] }, look, tone) {
  const { width, height } = look.canvas;
  for (const c of [look, tone]) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = c === look ? "#000" : `rgb(${NEUTRAL},${NEUTRAL},${NEUTRAL})`; c.fillRect(0, 0, width, height); c.setTransform(width / wide, 0, 0, -height / tall, 0, height); }
  const mask = (color, x0, x1, y0, y1) => { look.fillStyle = color; look.fillRect(x0, y0, x1 - x0, y1 - y0); };
  const dim = (level, x0, x1, y0, y1) => { tone.fillStyle = `rgb(${level},${level},${level})`; tone.fillRect(x0, y0, x1 - x0, y1 - y0); };
  const rib = (x0, x1, y0, y1, step, level = NEUTRAL) => { // 가로 골: 위는 빛을 받고 아래 틈은 어둡다
    for (let y = y0; y < y1 - 0.01; y += step) { const top = Math.min(y1, y + step); dim(level, x0, x1, y, top); dim(Math.min(255, level * 1.1), x0, x1, top - step * 0.22, top); dim(level * 0.55, x0, x1, y, Math.min(top, y + 0.018)); }
  };
  for (const y of seams[1]) dim(136, 0, wide, y - 0.006, y + 0.006);
  for (const x of seams[0]) dim(146, x - 0.006, x + 0.006, 0, tall);
  for (const [x0, x1, y0, y1, level] of shade) dim(level, x0, x1, y0, y1);
  for (const [x0, x1, y0, y1] of alt) { mask("#00F", x0, x1, y0, y1); dim(NEUTRAL, x0, x1, y0, y1); }
  for (const r of ribs) rib(...r);
  for (const { x0, x1, y0, y1, inner, bars = "", frame, bar, sill = 0, left = 0, right = 0, step = 0.13 } of holes) {
    dim(158, Math.max(0, x0 - 0.03), Math.min(wide, x1 + 0.03), y0 - 0.04, y0 - 0.012); // 창턱 아래의 가는 그늘
    dim(NEUTRAL, x0, x1, y0, y1);
    if (inner === GRILLE) {
      mask("#0F0", x0, x1, y0, y1);
      for (let y = y0 + 0.05; y < y1 - 0.03; y += 0.09) dim(84, x0 + 0.045, x1 - 0.045, y, y + 0.05);
      continue;
    }
    if (inner === BARE) { mask("#00F", x0, x1, y0, y1); if (step) rib(x0, x1, y0, y1, step); continue; }
    if (sill) { mask("#000", x0, x1, y0, y0 + sill); rib(x0, x1, y0, y0 + sill, 0.115, 168); }
    if (left) { mask("#00F", x0, x0 + left, y0, y1); rib(x0, x0 + left, y0, y1, step); }
    if (right) { mask("#00F", x1 - right, x1, y0, y1); rib(x1 - right, x1, y0, y1, step); }
    const low = y0 + sill, from0 = x0 + left, to0 = x1 - right, a = from0 + (from0 > 0.001 ? frame : 0), b = to0 - (to0 < wide - 0.001 ? frame : 0);
    mask("#0F0", from0, to0, low, y1);
    mask("#F00", a, b, low + frame, y1 - frame);
    for (const word of bars.split(" ").filter(Boolean)) {
      const [, way, at, from = 0, to = 100] = /^([vh])([\d.]+)(?:\/([\d.]+)-([\d.]+))?$/.exec(word), t = +at / 100, p = +from / 100, q = +to / 100;
      if (way === "v") { const x = a + (b - a) * t; mask("#0F0", x - bar / 2, x + bar / 2, low + (y1 - low) * p, low + (y1 - low) * q); }
      else { const y = low + (y1 - low) * t; mask("#0F0", a + (b - a) * p, a + (b - a) * q, y - bar / 2, y + bar / 2); }
    }
  }
  for (const [x0, x1, y0, y1, level] of after) dim(level, x0, x1, y0, y1); // 들어간 곳 안의 문과 그늘
}

export const still = (texture) => { texture.magFilter = texture.minFilter = NearestFilter; texture.needsUpdate = true; return texture; };

export function sheetTexture(data, wide, tall, many, sharp = 8) {
  const sheet = new DataArrayTexture(data, wide, tall, many);
  sheet.format = RGBAFormat;
  sheet.wrapT = RepeatWrapping; // 위아래로는 층이 이어지고 옆으로는 다른 칸이 온다
  sheet.magFilter = LinearFilter;
  sheet.minFilter = LinearMipmapLinearFilter;
  sheet.generateMipmaps = true;
  sheet.anisotropy = sharp;
  sheet.needsUpdate = true;
  return sheet;
}

// 한 단지의 칸과 색을 한 장에 모은다. size는 칸 하나의 화소
export class Sheet {
  constructor({ cells, paints }, renderer, size = [320, 512]) {
    const [WIDE, TALL] = size.map((v) => v / tier.wall);
    this.cells = new Map();
    this.paints = new Map();
    const list = [], inks = [];
    for (const [key, cell] of Object.entries(cells)) { this.cells.set(key, { layer: list.length, ...cell }); list.push(cell); }
    for (const [key, p] of Object.entries(paints)) { this.paints.set(key, inks.length); inks.push(p); }
    // 칸마다 한 줄: [폭, 높이], 창의 네모 여덟, 창의 생김새 여덟, 가로 눈금에서 창을 찾는 표(아래 반과 위 반)
    const many = list.length, out = new Uint8Array(WIDE * TALL * 4 * many), row = 1 + HOLES * 2 + MAP * 2, plan = new Float32Array(row * many * 4);
    const canvases = [0, 1].map(() => { const c = easel(); c.width = WIDE; c.height = TALL; return c; }), [look, tone] = canvases.map((c) => c.getContext("2d", { alpha: false, willReadFrequently: true }));
    list.forEach((cell, j) => {
      const { wide, tall, holes = [] } = cell, base = j * WIDE * TALL * 4, put = (i, v) => plan.set(v, (j * row + i) * 4);
      sketch(cell, look, tone);
      const a = look.getImageData(0, 0, WIDE, TALL).data, b = tone.getImageData(0, 0, WIDE, TALL).data;
      for (let i = 0; i < a.length; i += 4) { out[base + i] = a[i]; out[base + i + 1] = a[i + 1]; out[base + i + 2] = a[i + 2]; out[base + i + 3] = b[i]; }
      put(0, [wide, tall, 0, 0]);
      for (let i = 0; i < MAP * 2; i++) put(1 + HOLES * 2 + i, [HOLES, 0, 0, 0]);
      if (holes.length > HOLES) throw new Error(`창이 너무 많은 칸: ${j}`);
      holes.forEach(({ x0, x1, y0, y1, inner, deep, panes = 1, lean = 1, rail = 0 }, k) => {
        put(1 + k, [x0 < 0.001 ? -9 : x0, x1 > wide - 0.001 ? wide + 9 : x1, y0, y1]);
        put(1 + HOLES + k, [inner + rail * 16, deep, panes, lean]); // 난간은 열여섯의 자리에 싣는다
        for (const half of [0, 1]) {
          if (y1 <= (tall * half) / 2 || y0 >= (tall * (half + 1)) / 2) continue;
          for (let i = Math.floor((x0 / wide) * MAP); i <= Math.min(MAP - 1, Math.floor((x1 / wide) * MAP)); i++) plan[(j * row + 1 + HOLES * 2 + MAP * half + i) * 4] = k;
        }
      });
    });
    for (const c of canvases) c.width = c.height = 1;
    const sheet = sheetTexture(out, WIDE, TALL, many, Math.min(8, renderer.capabilities.getMaxAnisotropy()));
    const deep = Math.ceil(inks.length / FOLD), ink = new Float32Array(INKS * FOLD * deep * 4);
    inks.forEach(({ wall, skin = PANEL, alt = wall, altSkin = PANEL, frame = "#3A3F40", glass = "#8AA6AC", shine = 0.2, wear = 0.1, gloss = 0, altGloss = 0, lamp = 0, glow = 0, print = 0.3 }, j) => {
      [[...hex(wall), skin], [...hex(alt), altSkin], [...hex(frame), glow ? -glow : lamp], [...hex(glass), shine], [wear, gloss, altGloss, print]].forEach((v, i) => ink.set(v, (j * INKS + i) * 4));
    });
    this.uniforms = { uSheet: { value: soon(sheet) }, uPlan: { value: still(new DataTexture(plan, row, many, RGBAFormat, FloatType)) }, uInk: { value: still(new DataTexture(ink, INKS * FOLD, deep, RGBAFormat, FloatType)) } };
  }
}

export const glazed = ({ inner }) => inner !== GRILLE && inner !== BARE; // 유리가 낀 창인지

// ── 칸 늘어놓기 ─────────────────────────────────────────────

const WORD = /^((?:[a-z]\w*~?|_)(?:\/[a-z]\w*~?)*)(?:\*(\d+))?(?::([\d.]+))?(?:@(\w+))?(?:\^([\d.]+|o))?$/;

// 벽에 칸을 늘어놓는 글을 읽는다. 이름~은 좌우를 뒤집은 칸, a/b/c는 층마다 돌아가며 나오는 칸, *2는 되풀이, :3.6은 폭(m), @grey는 색이고
// _는 남는 자리를 채우는 벽이다. ^4는 그 토막이 지붕 위로 4m 솟는다는 뜻, ^o는 그 위에 속이 빈 옥탑 틀을 세운다는 뜻이다
export function read(text) {
  return text.split(" ").filter(Boolean).flatMap((word) => {
    const m = WORD.exec(word);
    if (!m) throw new Error(`읽을 수 없는 칸: ${word}`);
    const [, names, many, wide, color, rise] = m, by = names.split("/").map((n) => ({ name: n.replace("~", ""), turn: n.endsWith("~") }));
    return Array.from({ length: +(many || 1) }, () => ({ name: by[0].name, by, fixed: wide ? +wide : 0, paint: color, rise }));
  });
}

// 벽 하나의 글을 층으로 나눈다. "=5 칸들 | ^4 칸들 | ^-3 #sky 칸들"은 아랫단 돌이 다섯 층이고, 4층 위부터, 그리고 꼭대기 세 층에 다른 글이 온다는 뜻이다.
// #색은 그 구간의 바탕색. 돌을 따로 적지 않으면 foot개 층이다
export function storeys(text, levels, color, foot, stone) {
  const [, own, body] = /^(?:=(\d+)\s+)?(.*)$/s.exec(text), solid = own ? +own : foot;
  const cuts = body.split("|").map((part) => {
    const [, at, tone, words] = /^\s*(?:\^(-?\d+)\s+)?(?:#(\w+)\s+)?(.*?)\s*$/.exec(part);
    return { from: Math.max(0, at ? (+at < 0 ? levels + +at : +at) : 0), text: words, paint: tone || color };
  });
  const out = [], bare = (t) => t.replace(/@\w+/g, "");
  cuts.forEach((c, i) => {
    const to = i + 1 < cuts.length ? cuts[i + 1].from : levels, low = Math.min(to, solid);
    if (c.from < low) out.push({ from: c.from, to: low, text: bare(c.text), paint: stone });
    if (Math.max(c.from, low) < to) out.push({ ...c, from: Math.max(c.from, low), to });
  });
  return out;
}

// 길이 long(m)인 벽에 맞게 칸의 폭을 정한다. 남는 자리는 폭을 적지 않은 _가 채우고, _가 없으면 골판처럼 되풀이되는 칸이 채운다.
// 둘 다 없을 때는 늘려도 되는 칸(give배까지)이 넓어지고, 조금 모자라거나 남으면 모든 칸을 늘이고 줄이고, 많이 남으면 양 끝을 벽으로 둔다
export function lay(text, long, cells) {
  let list = read(text);
  const gap = { name: "_", by: [{ name: "_", turn: false }], fixed: 0 }, blank = list.some((t) => t.name === "_" && !t.fixed), loose = (t) => !t.fixed && (blank ? t.name === "_" : cells(t.name).tile);
  const size = (t) => t.fixed || (loose(t) ? 0 : cells(t.name).wide), sum = () => list.reduce((s, t) => s + size(t), 0);
  while (list.length > 1 && sum() > long * 1.24) list.splice(list.length >> 1, 1); // 들어가지 않으면 가운데부터 던다
  const all = sum(), rest = long - all, fixed = list.reduce((s, t) => s + t.fixed, 0), share = list.reduce((s, t) => s + (loose(t) ? cells(t.name).wide : 0), 0);
  let k = 1, pad = share ? Math.max(0, rest) / share : 0;
  const give = (t) => (t.fixed || share ? 0 : (cells(t.name).give || 1) - 1) * cells(t.name).wide, most = list.reduce((s, t) => s + give(t), 0), more = most && rest > 0 && rest <= most ? rest / most : 0;
  if (more) pad = 0;
  else if (rest < 0 || (!share && rest < (all - fixed) * 0.16)) k = all > fixed ? (long - fixed) / (all - fixed) : 1;
  else if (!share && rest > 0.02) { list = [{ ...gap, fixed: rest / 2 }, ...list, { ...gap, fixed: rest / 2 }]; pad = 0; }
  const out = [];
  let s = 0;
  for (const t of list) {
    const wide = t.fixed || (loose(t) ? pad * cells(t.name).wide : size(t) * k + give(t) * more);
    if (wide > 0.02) out.push({ ...t, from: s, to: s + wide });
    s += wide;
  }
  if (out.length) out[out.length - 1].to = long;
  return out;
}
