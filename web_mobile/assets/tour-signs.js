// 3D 임장의 간판. 상호와 층, 업종은 소상공인시장진흥공단의 상가 자료 그대로이고, 벽의 어디에 어떤 모양으로 걸렸는지는 어림한 것이다.
// 글자는 가장자리까지의 거리를 적은 그림 한 장에 모은다. 바로 앞에서 봐도 획이 또렷하고, 입체 글자와 밤에 번지는 빛까지 여기서 나온다.
import { CanvasTexture, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, NearestFilter, OrthographicCamera, RedFormat, RGBAFormat, RGFormat, ShaderMaterial, WebGLRenderTarget } from "./vendor/three.js?v=188c";
import { easel, tier } from "./tour-tier.js?v=20261227bangbae2";
import { dress } from "./tour-air.js?v=20261227bangbae2";
import { fit, paintColor } from "./tour-facade.js?v=20261227bangbae2";
import { cover, hex } from "./tour-matter.js?v=20261227bangbae2";
import { gateOf, Stores } from "./tour-stores.js?v=20261227bangbae2";
import { dice } from "./tour-town.js?v=20261227bangbae2";
import { inside, paint, Pile, PILE_FRAGMENT, PILE_HEAD, PILE_VERTEX } from "./tour-world.js?v=20261227bangbae2";

// ── 글자 그림 ───────────────────────────────────────────────

const CELL = 64, FONT = 47, SPREAD = 8, WIDE = 4096, UNIT = 43; // UNIT: 한글 한 자의 보이는 높이(화소)
const SANS = 'Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif', SERIF = 'AppleMyungjo, "Nanum Myeongjo", "Noto Serif KR", Batang, serif';
const FACES = { heavy: `900 ${FONT}px ${SANS}`, bold: `700 ${FONT}px ${SANS}`, plain: `500 ${FONT}px ${SANS}`, serif: `700 ${FONT}px ${SERIF}` };

// 가로세로 24칸에 그린 그림
const ICONS = {
  house: "M12 2.500 1.500 12H5v9.500h5.200V15h3.600v6.500H19V12h3.500Z",
  cross: "M8.600 2.500h6.800v6.100h6.100v6.800h-6.100v6.100H8.600v-6.100H2.500V8.600h6.100Z",
  tooth: "M7.400 2.600C4.200 2.600 2.600 5 3 8.200c.3 2.600 1.400 3.900 1.800 6.600.4 3 .9 6.700 2.600 6.700 1.900 0 1.700-6 4.600-6s2.700 6 4.600 6c1.700 0 2.200-3.700 2.600-6.700.4-2.700 1.500-4 1.800-6.600.4-3.200-1.200-5.600-4.400-5.600-2 0-2.900 1-4.600 1s-2.600-1-4.600-1Z",
  cup: "M3 6h14v2h1.500a3.500 3.500 0 0 1 0 7H16.900a6 6 0 0 1-5.900 5H9a6 6 0 0 1-6-6Zm14 4v3h1.300a1.500 1.500 0 0 0 0-3ZM2 21h17v1.700H2ZM6.300 1.300h1.700v3H6.300Zm4.600 0h1.700v3h-1.700Z",
  scissors: "M4 3.400 12.200 11l8-7.600 1.500 1.900-7.300 7.700 2 2a3.800 3.800 0 1 1-1.600 1.700l-2.700-2.300-2.600 2.300a3.800 3.800 0 1 1-1.700-1.700l2-2L2.600 5.300ZM6 16.700a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm12.100 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
  book: "M2 4.500c3.600-1.300 7-1.100 10 1 3-2.100 6.400-2.300 10-1V19c-3.600-1-7-.8-10 1.300C9 18.200 5.600 18 2 19Zm9.200 2.800v10.700h1.600V7.300Z",
  shirt: "M8 3c1 2.600 7 2.600 8 0l6 3.500-2.500 5-2.500-1V21H7V10.500l-2.500 1L2 6.500Z",
  gem: "M6 4h12l4 6-10 11.500L2 10Zm2.600 6L12 17.800 15.400 10Z",
  barbell: "M1.500 9.200H4V6.400h3.800v4.400h8.400V6.400H20v2.800h2.500v5.600H20v2.800h-3.800v-4.400H7.800v4.400H4v-2.800H1.500Z",
  fork: "M4.600 2h1.600v6h1.500V2h1.600v6h1.500V2h1.600v7.600c0 1.500-1 2.600-2.500 3V22H7.200v-9.400c-1.600-.4-2.600-1.500-2.600-3ZM16 2c3.100 0 4.200 3.400 4.200 7 0 2.500-.9 4-2 4.300V22H15.700V2Z",
  basket: "M7.500 3 5 9H1.500l2.200 12h16.600L22.500 9H19l-2.500-6-1.900.8L16.800 9H7.200l2.200-5.200ZM8 12h1.700v6H8Zm3.200 0h1.600v6h-1.600Zm3.200 0H16v6h-1.600Z",
  note: "M9 3.700 20 1.800v14.400a3.300 3.300 0 1 1-2.200-3.100V7L11.200 8.200v10a3.300 3.300 0 1 1-2.200-3.100Z",
  beer: "M4 5.500h12v2.600h2.400a2.600 2.600 0 0 1 2.600 2.600v4.800a2.600 2.600 0 0 1-2.600 2.600H16v3.400H4Zm12 5v5.200h2.100a.7.700 0 0 0 .7-.7v-3.800a.7.700 0 0 0-.7-.7ZM3.600 2.300h12.800v2H3.600Z",
  glasses: "M6.200 7.800a4.300 4.300 0 1 0 4.200 5.300 2.600 2.600 0 0 1 3.200 0 4.300 4.300 0 1 0 .1-2 4.600 4.600 0 0 0-3.400 0 4.300 4.300 0 0 0-4.100-3.300Zm0 1.900a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800Zm11.600 0a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800Z",
  flower: "M12 1.800a3.600 3.600 0 0 1 3.500 4.500 3.600 3.600 0 0 1 2.300 6.700 3.600 3.600 0 0 1-5 2.800v6.400h-1.600v-6.400a3.600 3.600 0 0 1-5-2.800 3.600 3.600 0 0 1 2.300-6.700A3.600 3.600 0 0 1 12 1.800Zm0 5.900a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400Z",
  paw: "M12 11.500c3.300 0 6.300 3.300 6.300 6.300 0 2.300-1.700 3.400-3.600 3.400-1.100 0-1.700-.5-2.700-.5s-1.600.5-2.700.5c-1.900 0-3.600-1.100-3.600-3.400 0-3 3-6.300 6.300-6.300ZM4 8.400c1.500-.3 2.900 1 3 2.700.2 1.700-.8 3.200-2.200 3.300-1.400.1-2.600-1.100-2.800-2.800C1.800 10 2.600 8.600 4 8.400Zm16 0c1.400.2 2.200 1.600 2 3.200-.2 1.700-1.400 2.900-2.800 2.800-1.400-.1-2.400-1.600-2.200-3.300.1-1.700 1.500-3 3-2.700ZM8.700 3.200c1.600 0 2.700 1.700 2.700 3.500s-1.100 3.300-2.700 3.300S6 8.500 6 6.700s1.100-3.500 2.700-3.500Zm6.600 0c1.600 0 2.700 1.700 2.700 3.500s-1.100 3.300-2.700 3.300-2.700-1.500-2.700-3.300 1.100-3.500 2.700-3.500Z",
};
const BURGER = /버거|맥도날드|롯데리아|맘스터치|KFC|케이에프씨|서브웨이/i; // 자료에는 양식이나 치킨으로 적혀 있어도 주문대와 쟁반이 있는 집
const ICON_OF = {
  부동산: "house", 약국: "cross", 의원: "cross", "내과·소아과": "cross", 외과: "cross", 치과: "tooth", 동물병원: "paw", 카페: "cup", 베이커리: "cup", 헤어: "scissors", 옷수선: "scissors", 세탁: "shirt", 의류: "shirt", 여성복: "shirt",
  꽃: "flower", "시계·귀금속": "gem", 헬스: "barbell", "요가·필라테스": "barbell", 태권도: "barbell", 한식: "fork", 분식: "fork", 음식점: "fork", 양식: "fork", 일식: "fork", 슈퍼마켓: "basket", "채소·과일": "basket", 반찬: "basket", 음악: "note", 치킨: "beer", 주점: "beer", 안경: "glasses", "입시·교과": "book", 서점: "book", 문구: "book", 스터디카페: "book",
};

// 글자 그림을 몇 배로 담을지. 상가가 많은 동네에서는 줄이 수백 개라, 그래픽 카드가 받는 가장 긴 그림(16384)과 폰의 메모리를 넘지 않게 줄인다
const fits = (rows, cap = 27e6) => [1, 0.75, 0.625, 0.5, 0.375, 0.25].find((s) => s <= tier.letter && rows * CELL * s <= 16384 && (tier.level > 2 || rows * CELL * WIDE * s * s < cap)) || 0.25;

// 둘레 SPREAD 화소 안에서 글자의 가장자리까지 얼마나 먼지 그래픽 칩으로 잰다: 먼저 위아래로, 다음에 좌우로
const NEAREST = (body) => /* glsl */ `
uniform sampler2D uFrom;
uniform float uBelow;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) - ivec2(0, int(uBelow)), most = textureSize(uFrom, 0);
  float o = 81., i = 81.;
  for (int d = -${SPREAD}; d <= ${SPREAD}; d++) { ${body} }
}`;
const DOWN = NEAREST(`
    int y = p.y + d;
    float a = y < 0 || y >= most.y ? 0. : texelFetch(uFrom, ivec2(p.x, y), 0).r, e = .5 - a, s = float(d * d);
    o = min(o, s + (a > .998 ? 0. : a < .002 ? 999. : e > 0. ? e * e : 0.));
    i = min(i, s + (a > .998 ? 999. : a < .002 ? 0. : e < 0. ? e * e : 0.));`).replace(/}$/, "  gl_FragColor = vec4(sqrt(o) / 9., sqrt(i) / 9., 0., 1.);\n}");
const ACROSS = /* glsl */ `
uniform sampler2D uFrom;
uniform float uBelow, uScale;
void main() { // 다 잰 그림은 uScale배로 줄여 담을 수 있다. 화소 사이의 자리에서 재므로 줄여도 가장자리가 울퉁불퉁해지지 않는다
  vec2 at = (gl_FragCoord.xy - vec2(0., uBelow)) / uScale;
  ivec2 most = textureSize(uFrom, 0) - 1;
  int x = int(at.x), y = int(floor(at.y - .5));
  float o = 81., i = 81., part = at.y - .5 - float(y);
  for (int d = -${SPREAD}; d <= ${SPREAD}; d++) {
    int u = clamp(x + d, 0, most.x);
    vec2 v = mix(texelFetch(uFrom, ivec2(u, clamp(y, 0, most.y)), 0).rg, texelFetch(uFrom, ivec2(u, clamp(y + 1, 0, most.y)), 0).rg, part) * 9.;
    float s = float(x + d) + .5 - at.x;
    o = min(o, s * s + v.x * v.x);
    i = min(i, s * s + v.y * v.y);
  }
  gl_FragColor = vec4(.5 - (sqrt(o) - sqrt(i)) / ${(SPREAD * 2).toFixed(1)}, 0., 0., 1.);
}`;

class Letters {
  constructor() {
    this.cells = new Map();
    this.x = this.row = 0;
    this.ctx = easel().getContext("2d");
  }

  // 글이나 그림 하나가 들어갈 자리
  take(text, face = "bold") {
    const key = `${face}|${text}`, old = this.cells.get(key);
    if (old) return old;
    this.ctx.font = FACES[face] || FACES.bold;
    const wide = face === "icon" ? CELL : Math.min(1500, Math.ceil(this.ctx.measureText(text).width) + SPREAD * 2);
    if (this.x + wide > WIDE) { this.x = 0; this.row++; }
    const cell = { text, face, x: this.x, row: this.row, wide };
    this.x += wide;
    this.cells.set(key, cell);
    return cell;
  }

  rect({ x, row, wide }) { const tall = (this.row + 1) * CELL; return [x / WIDE, ((row + 1) * CELL) / tall, (x + wide) / WIDE, (row * CELL) / tall]; }

  bake(renderer) { return bakeLetters(this.list(), renderer); }

  list() { return { rows: this.row + 1, cells: [...this.cells.values()] }; }
}

// 글자는 여덟 줄씩 그려, 가장자리까지의 거리를 적은 그림으로 굽는다
export const STRIP = 8;

const sheet = () => { const canvas = easel(); canvas.width = WIDE; canvas.height = STRIP * CELL; return canvas; };

// first번째 줄부터 여덟 줄의 글자
function write(ctx, cells, first) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, WIDE, STRIP * CELL);
  ctx.fillStyle = "#FFF";
  ctx.textBaseline = "middle";
  for (const { text, face, x, row, wide } of cells) {
    const k = row - first;
    if (k < 0 || k >= STRIP) continue;
    if (face === "icon") { ctx.save(); ctx.translate(x + SPREAD, k * CELL + SPREAD); ctx.scale((CELL - SPREAD * 2) / 24, (CELL - SPREAD * 2) / 24); ctx.fill(new Path2D(ICONS[text]), "evenodd"); ctx.restore(); }
    else { ctx.font = FACES[face]; ctx.fillText(text, x + SPREAD, (k + 0.5) * CELL + 2, wide - SPREAD * 2); }
  }
}

// 화면 뒤의 일꾼이 그리는 여덟 줄. 화소마다 한 바이트로 넘긴다
let slate = null;
export function inkOf(cells, first, last) {
  slate ||= sheet().getContext("2d", { alpha: false, willReadFrequently: true });
  write(slate, cells, first);
  const from = new Uint32Array(slate.getImageData(0, 0, WIDE, STRIP * CELL).data.buffer), out = new Uint8Array(from.length);
  for (let i = 0; i < out.length; i++) out[i] = from[i] & 255;
  if (last) { slate.canvas.width = slate.canvas.height = 1; slate = null; }
  return out;
}

const ovens = new WeakMap(); // 굽는 셰이더는 하나만 지어 두고 쓴다. 조각마다 새로 지으면 그때마다 화면이 멈칫한다
function ovenOf(renderer) {
  if (!ovens.has(renderer)) {
    const geometry = cover(), pass = (fragmentShader) => { const mesh = new Mesh(geometry, new ShaderMaterial({ uniforms: { uFrom: { value: null }, uBelow: { value: 0 }, uScale: { value: 1 } }, vertexShader: "void main() { gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader, depthTest: false, depthWrite: false })); mesh.frustumCulled = false; return mesh; };
    ovens.set(renderer, { eye: new OrthographicCamera(), down: pass(DOWN), across: pass(ACROSS) });
  }
  return ovens.get(renderer);
}

export class Baker {
  // from: 여덟 줄을 그린 그림. 없으면 일꾼이 그려 보낸 것을 feed로 받는다
  constructor(rows, renderer, cap, from = new DataTexture(null, WIDE, STRIP * CELL, RedFormat)) {
    const plain = { depthBuffer: false, magFilter: NearestFilter, minFilter: NearestFilter, generateMipmaps: false }, scale = fits(rows, cap);
    Object.assign(this, { rows, renderer, from, cell: CELL * scale, broad: WIDE * scale, scale, half: new WebGLRenderTarget(WIDE, STRIP * CELL, { ...plain, format: RGFormat }) });
    Object.assign(from, { flipY: false, magFilter: NearestFilter, minFilter: NearestFilter, generateMipmaps: false });
    this.out = new WebGLRenderTarget(this.broad, rows * this.cell, { ...plain, format: RedFormat, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
    this.out.scissorTest = true;
  }

  feed(first, ink) { this.from.image.data = ink; this.strip(first); this.from.image.data = null; }

  strip(first) {
    const { renderer, rows, cell, broad, from, half, out } = this, { eye, down, across } = ovenOf(renderer), low = first * cell, high = Math.min(STRIP, rows - first) * cell;
    from.needsUpdate = true;
    down.material.uniforms.uFrom.value = from;
    Object.assign(across.material.uniforms.uFrom, { value: half.texture });
    across.material.uniforms.uBelow.value = low;
    across.material.uniforms.uScale.value = this.scale;
    renderer.setRenderTarget(half);
    renderer.render(down, eye);
    out.viewport.set(0, low, broad, high);
    out.scissor.set(0, low, broad, high);
    out.texture.generateMipmaps = first + STRIP >= rows; // 다 그린 뒤에 한 번만 줄인 그림을 만든다
    renderer.setRenderTarget(out);
    renderer.render(across, eye);
    renderer.setRenderTarget(null);
    if (first + STRIP < rows) return;
    from.dispose();
    half.dispose();
    down.material.uniforms.uFrom.value = across.material.uniforms.uFrom.value = null;
  }
}

// 한꺼번에 굽는다
export function bakeLetters({ rows, cells }, renderer, cap = 27e6) {
  const canvas = sheet(), ctx = canvas.getContext("2d", { alpha: false }), baker = new Baker(rows, renderer, cap, new CanvasTexture(canvas));
  for (let first = 0; first < rows; first += STRIP) { write(ctx, cells, first); baker.strip(first); }
  canvas.width = canvas.height = 1;
  return baker.out;
}

// ── 생김새 ──────────────────────────────────────────────────

const LIGHTBOX = 0, LETTERS = 1, PRINT = 2; // 속에서 비추는 판, 판 위에 붙인 입체 글자, 유리나 벽에 바로 붙인 글자
// 업종마다 [바탕, 글자, 곁들이는 색, 만듦새, 무늬(1 아래 띠, 2 위아래 띠, 3 세 가지 색 줄)]
const LOOKS = [
  [["#F7F4EC", "#1D4E9E", "#D23A2A", 0, 1], ["#F0BE1C", "#1B1B1B", "#B9261C", 0, 0], ["#1B4C98", "#FFFFFF", "#FFD84A", 0, 0], ["#0E6A4A", "#FFFFFF", "#FFE07A", 0, 0], ["#B9281F", "#FFFFFF", "#FFE07A", 0, 0], ["#2B2F33", "#F3EFE6", "#D7B25A", 1, 0], ["#FFFFFF", "#C4281F", "#1D4E9E", 0, 0]],
  [["#F4F6F6", "#1565A8", "#2AA6A0", 1, 0], ["#F5F7F6", "#0B7A6B", "#5BB39F", 0, 1], ["#E4E9EC", "#2A3F6B", "#6F86AF", 1, 0], ["#1E6C8F", "#FFFFFF", "#BFE3EC", 0, 0], ["#F1EBE1", "#6B4A32", "#A8835E", 1, 0]],
  [["#FFFFFF", "#138A3E", "#D9252A", 0, 0], ["#0F8A43", "#FFFFFF", "#FFE45C", 0, 0], ["#FFFFFF", "#D9252A", "#138A3E", 0, 1]],
  [["#FFFFFF", "#1C3F94", "#E8451E", 0, 1], ["#F3C518", "#20356E", "#C92A2A", 0, 0], ["#243B7A", "#FFFFFF", "#FFD84A", 0, 0], ["#CF3128", "#FFFFFF", "#FFE07A", 0, 0], ["#2F7D4F", "#FFFFFF", "#FDE68A", 0, 0], ["#EFEBE2", "#43302A", "#C9772E", 1, 0]],
  [["#3A2A20", "#F5E6C8", "#D9772B", 1, 0], ["#B3261E", "#FFF3DC", "#FFD84A", 0, 0], ["#F1E7D3", "#7A1F16", "#2D2A26", 0, 0], ["#1F2A26", "#F1EDE2", "#C8A15A", 1, 0], ["#E39B1A", "#3A1D10", "#8E1C12", 0, 0], ["#6B4428", "#FFF1D6", "#F0B34A", 1, 0]],
  [["#EAE2D4", "#4A3527", "#9C7A58", 1, 0], ["#2E3A34", "#F0EBDD", "#C7A86C", 1, 0], ["#FBF7F0", "#7A4A2A", "#D9A066", 0, 0], ["#1F1F1F", "#F5F1E8", "#B58B5A", 1, 0]],
  [["#F3EEEB", "#2B2626", "#B06A7C", 1, 0], ["#2A2527", "#F3D9DF", "#D98CA0", 1, 0], ["#E3CFD4", "#6B2F46", "#B5597A", 0, 0], ["#FFFFFF", "#8C2F5E", "#D9A0BE", 0, 0]],
  [["#22201F", "#F3EEE6", "#BFA880", 1, 0], ["#F1EBE1", "#3A302B", "#A58A6A", 1, 0], ["#D9C7B4", "#4A2F22", "#7C5B45", 0, 0]],
  [["#0C66B4", "#FFFFFF", "#8FD0F5", 0, 0], ["#FFFFFF", "#0C66B4", "#E2483D", 0, 1], ["#1D8A7A", "#FFFFFF", "#D6F2EC", 0, 0]],
  [["#2F7D3B", "#FFFFFF", "#FFE45C", 0, 0], ["#F4F0E2", "#B3261E", "#2F7D3B", 0, 1], ["#E2A11C", "#5A1E12", "#2F7D3B", 0, 0]],
  [["#FFFFFF", "#1E6FB8", "#2BB3A3", 0, 1]],
  [["#1B1D20", "#F4F4F2", "#E2542B", 1, 0], ["#D94F28", "#FFFFFF", "#1B1D20", 0, 0], ["#23408E", "#FFFFFF", "#FFD84A", 0, 0]],
  [["#F7F4EE", "#3C5A44", "#C86A7A", 0, 0], ["#3C5A44", "#FFFFFF", "#F0C9C4", 0, 0], ["#FFFFFF", "#3B3B3B", "#D9772B", 0, 1], ["#2C2F33", "#F1EDE6", "#C9A869", 1, 0], ["#E2D3B2", "#5B3A23", "#9A6B3A", 0, 0], ["#8E2A3C", "#FFFFFF", "#F2D6A2", 0, 0]],
  [["#C4261D", "#FFFFFF", "#FFD84A", 0, 0], ["#1E1B1A", "#F7B52C", "#E2542B", 1, 0], ["#F2AF2A", "#5A1A10", "#C4261D", 0, 0]],
];
// 널리 아는 이름은 떠오르는 색으로 칠한다. 상표 그림은 쓰지 않는다
const BRANDS = Object.entries({
  CU: ["#6B2D90", "#FFFFFF", "#9CCB3B", 0, 1], GS25: ["#FFFFFF", "#0079C1", "#00B0B9", 0, 1], 세븐일레븐: ["#FFFFFF", "#00704A", "#F58220", 0, 3], 이마트24: ["#FFB71B", "#3B3B3B", "#3B3B3B", 0, 0],
  스타벅스: ["#0B5C3F", "#FFFFFF", "#FFFFFF", 1, 0], 투썸플레이스: ["#1A1A1A", "#FFFFFF", "#C8102E", 1, 0], 빽다방: ["#FFE300", "#123C8C", "#123C8C", 0, 0], 파리바게뜨: ["#1D4D9F", "#FFFFFF", "#FFFFFF", 1, 0], 이삭토스트: ["#F8D648", "#8C1D18", "#8C1D18", 0, 0],
  크린토피아: ["#0B63B0", "#FFFFFF", "#7CC7F2", 0, 1], 롯데슈퍼: ["#DA1F26", "#FFFFFF", "#FFFFFF", 0, 0], 준오헤어: ["#151515", "#FFFFFF", "#FFFFFF", 1, 0], 돈치킨: ["#2A1A14", "#F7B500", "#F7B500", 0, 0], 신반포본죽: ["#5B2D1C", "#FFFFFF", "#E5B25D", 0, 0],
});
const VINYL = ["#FFFFFF", "#FFFFFF", "#F6D34A", "#D8372C", "#1F4FA8"];

// 간판마다의 그림 정보. 셰이더는 이 표에서 글자의 자리와 색을 찾는다
const FIELDS = 10;
class Book {
  constructor(trades) { this.trades = trades; this.letters = new Letters(); this.pages = []; }

  // 한 가게의 간판은 어디에 걸리든 같은 색과 글씨다
  look([name, , trade]) {
    const luck = dice([...name].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 99991, 7)), [label, kind] = this.trades[trade], brand = BRANDS.find(([start]) => name.startsWith(start)), list = LOOKS[kind] || LOOKS[12];
    const [paper, ink, second, type, pattern] = brand ? brand[1] : list[Math.floor(luck() * list.length)];
    const face = !brand && type === LETTERS && [1, 5, 7, 12].includes(kind) && luck() < 0.35 ? "serif" : luck() < 0.6 || brand ? "heavy" : "bold";
    return { name, label: label.replace(/·/g, " · "), icon: brand ? null : ICON_OF[label], kind, paper, ink, second, type, pattern, face };
  }

  // parts: [글자, 왼쪽(m), 아래(m), 글자 높이(m), 가로 비율]을 세 개까지: 상호, 작은 글, 그림
  add(parts, { paper, ink, second, small = second, type, pattern }) {
    this.pages.push({ parts, colors: [[...hex(paper), type], [...hex(ink), pattern], [...hex(second), 0], [...hex(small), 0]] });
    return this.pages.length - 1;
  }

  // 옆으로 긴 간판
  wide(look, wide, tall) {
    const { letters } = this, main = letters.take(look.name, look.face), low = look.pattern === 1 ? tall * 0.14 : look.pattern === 3 ? tall * 0.24 : 0, room = wide - tall * 0.3, free = tall - low;
    const says = look.label && !look.name.includes(look.label.split(" ")[0]) ? letters.take(look.label, "bold") : null;
    let high = free * 0.6, icon = look.icon && wide > 2.2 ? letters.take(look.icon, "icon") : null, small = says ? free * 0.3 : 0, under = false;
    const size = (cell, h) => (cell.wide * h) / UNIT, side = icon ? free * 0.86 : 0;
    if (small && side + size(main, high) + size(says, small) > room) { under = free > 0.7; if (under) { high = free * 0.46; small = free * 0.22; } else small = 0; }
    let mark = side, long = size(main, high), squeeze = 1;
    if (icon && mark + long > room) { icon = null; mark = 0; }
    if (long > room) { squeeze = Math.max(0.74, room / long); long *= squeeze; if (long > room) { high *= room / long; long = room; } }
    const tail = small && !under ? size(says, small) : 0, x = (wide - mark - long - tail) / 2, mid = low + free / 2, base = under ? mid - high * 0.18 : mid - high / 2, parts = [[main, x + mark, base, high, squeeze]];
    parts.push(!small ? null : under ? [says, x + mark + (long - size(says, small)) / 2, low + free * 0.12, small, 1] : [says, x + mark + long, mid - small / 2 - high * 0.12, small, 1]);
    parts.push(icon ? [icon, x, mid - free * 0.32, free * 0.64, 1] : null);
    return this.add(parts, { ...look, small: look.type === LETTERS ? look.ink : look.second === look.paper ? look.ink : look.second });
  }

  // 벽에서 튀어나온 간판처럼 네모난 판: 이름을 두 줄로 나눠 적는다
  square(look, wide, tall) {
    const { letters } = this, words = look.name.split(" "), n = look.name.length, cut = words.length > 1 ? words[0].length + 1 : n > 4 ? Math.ceil(n / 2) : n, lines = [look.name.slice(0, cut).trim(), look.name.slice(cut).trim()].filter(Boolean).map((t) => letters.take(t, look.face));
    const icon = look.icon ? letters.take(look.icon, "icon") : null, top = icon ? tall * 0.36 : tall * 0.08, room = wide * 0.9, free = tall - top - tall * 0.08, each = free / lines.length;
    const parts = lines.map((cell, k) => { let high = Math.min(each * 0.78, 0.4), long = (cell.wide * high) / UNIT, squeeze = 1; if (long > room) { squeeze = Math.max(0.8, room / long); if (long * squeeze > room) high *= room / (long * squeeze); long = room; } return [cell, (wide - long) / 2, tall * 0.08 + free - each * (k + 0.5) - high / 2, high, squeeze]; });
    if (parts.length < 2) parts.push(null);
    parts.push(icon ? [icon, wide / 2 - tall * 0.14, tall * 0.65, tall * 0.28, 1] : null);
    return this.add(parts, { ...look, small: look.ink, type: LIGHTBOX, pattern: 0 });
  }

  sheet() {
    const out = new Float32Array(this.pages.length * FIELDS * 4);
    this.pages.forEach(({ parts, colors }, j) => {
      const put = (k, v) => out.set(v, (j * FIELDS + k) * 4);
      [0, 1, 2].forEach((k) => {
        const part = parts[k];
        if (!part) { put(k * 2 + 1, [0, 0, -1, 0]); return; }
        const [cell, x, y, high, squeeze] = part, s = cell.face === "icon" ? high / (CELL - SPREAD * 2) : high / UNIT, pad = SPREAD * s; // 자리에는 둘레의 빈칸까지 들어간다
        put(k * 2, this.letters.rect(cell));
        put(k * 2 + 1, cell.face === "icon" ? [x - pad, y - pad, x + high + pad, y + high + pad] : [x, y - ((CELL - UNIT) / 2) * s, x + cell.wide * s * squeeze, y + high + ((CELL - UNIT) / 2) * s]);
      });
      colors.forEach((v, k) => put(6 + k, v));
    });
    return signSheet({ data: out, width: FIELDS, height: this.pages.length });
  }
}

// ── 걸기 ────────────────────────────────────────────────────

// a와 b는 앞면의 왼쪽과 오른쪽 모서리. both면 뒷면에도 같은 그림이 있다
function panel(pile, id, a, b, low, high, thick, both = false) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / long, ny = (a[0] - b[0]) / long, c = [b[0] - nx * thick, b[1] - ny * thick], d = [a[0] - nx * thick, a[1] - ny * thick], edge = [id, 1, 0, 0];
  pile.wall(a, b, low, high, [id, 0, 0, 0]);
  pile.panels?.push({ id, a, nx, ny, long, low, high }, ...(both ? [{ id, a: c, nx: -nx, ny: -ny, long, low, high }] : []));
  if (!thick) return;
  pile.wall(d, a, low, high, edge);
  pile.wall(b, c, low, high, edge);
  if (both) pile.wall(c, d, low, high, [id, 0, 0, 0]);
  for (const [h, up, ring] of [[high, 1, [a, b, c, d]], [low, -1, [d, c, b, a]]]) { const v = ring.map(([x, y]) => pile.point(x, h, y, 0, up, 0, 0, 0, long, high - low, edge)); pile.quad(...v); }
}

const shuffle = (list, luck) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(luck() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };

// 벽 앞이 얼마나 트인 길인지. 옆 건물에 막히거나 풀밭이면 간판을 덜 건다
function streetness(side, ground, built) {
  let sum = 0;
  for (const t of [0.15, 0.5, 0.85]) for (const out of [2, 4.5, 8, 12, 17]) {
    const x = side.a[0] + side.ux * side.long * t + side.nx * out, y = side.a[1] + side.uy * side.long * t + side.ny * out;
    if (built(x, y)) break;
    sum += [1, 0.6, 0.12, 0, 0.1][ground.kindAt(x, y)] / 3;
  }
  return sum;
}

export function hangSigns({ data, shape, ground, plans, stuff, renderer }) {
  const book = new Book(data.trades), boards = Object.assign(new Pile(16000), { panels: [] }), prints = new Pile(3000), stores = new Stores(), glows = [], steel = paint("#6B6F72");
  const rings = [...shape.around.filter(({ ring, style }) => style !== 7 && Math.hypot(...ring[0]) < 900).map((b) => b.ring), ...shape.blocks.flatMap((b) => b.wings.map((w) => w.ring))].map((ring) => ({ ring, box: ring.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]) }));
  const porches = []; // 가게 문 앞에 비워 둘 줄의 두 끝. 일꾼만 쓴다(tour-park.js)
  if (!renderer) shape.porches = porches;
  const built = (x, y) => rings.some(({ ring, box }) => x > box[0] && x < box[2] && y > box[1] && y < box[3] && inside(x, y, ring));
  for (const [i, shops] of data.shops) {
    const plan = plans.get(i);
    if (!plan?.foot || plan.kit === "church" || plan.kit === "school") continue;
    dressBuilding({ book, boards, prints, stores, glows, stuff, steel, plan, shops, porches, luck: dice(i + 31), score: (side) => streetness(side, ground, built) });
  }
  for (const [i, number] of data.labels) if (plans.has(i)) labelBlock({ book, prints, plan: plans.get(i), number, brand: data.looks[shape.around[i].look - 1][0] });
  // 이동 목록에 넣을 상가: 가게가 많은 건물의 가장 트인 앞
  const streets = data.shops.filter(([i, shops]) => shops.length > 28 && plans.has(i)).map(([i, shops]) => {
    const b = shape.around[i], best = plans.get(i).walls.filter((w) => w.long > 9).map((w) => ({ w, s: streetness(w, ground, built) * Math.sqrt(w.long) })).sort((p, q) => q.s - p.s)[0]?.w, named = data.looks[b.look - 1]?.[0];
    if (!best) return { name: "상가" }; // 넓은 벽이 하나도 없다
    const m = best.long / 2, [x, y] = [best.a[0] + best.ux * m, best.a[1] + best.uy * m], label = data.names.map(([name, u, v]) => ({ name, far: Math.hypot(u - x, v - y) })).sort((p, q) => p.far - q.far)[0];
    return { name: (named || (label?.far < 45 ? label.name : "상가")).replace(/^래미안퍼스티지/, "퍼스티지 "), at: [x + best.nx * 9, y + best.ny * 9], face: Math.atan2(-best.nx, -best.ny), note: `가게 ${shops.length}곳`, many: shops.length, far: Math.hypot(x, y) };
  }).filter((s) => s.name !== "상가").sort((p, q) => p.far - q.far);
  if (!renderer) return { stores: stores.pile, rooms: stores.rooms, boards, prints, glows, streets, panels: boards.panels, letters: book.letters.list(), sheet: book.sheet().image }; // 화면 뒤의 일꾼은 그림을 굽지 못한다
  const text = book.letters.bake(renderer), uniforms = { uText: { value: text.texture }, uSigns: { value: book.sheet() } }, skins = signMaterials(uniforms);
  const make = (pile, name) => {
    const mesh = new Mesh(pile.geometry(), skins[name]);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  };
  const panels = make(boards, "boards"), letters = make(prints, "prints");
  panels.castShadow = true;
  panels.userData.textures = [text, uniforms.uSigns.value];
  letters.renderOrder = 8;
  const sheet = uniforms.uSigns.value;
  const crack = (id) => breakSign(sheet, id);
  return { meshes: [stores.mesh(), panels, letters], glows, streets, panels: boards.panels, crack };
}

export const breakSign = (sheet, id) => { sheet.image.data[(id * FIELDS + 9) * 4 + 3] = 1; sheet.needsUpdate = true; }; // 깨진 간판은 불이 꺼진다
export function signSheet({ data, width, height }) {
  const sheet = new DataTexture(data, width, height, RGBAFormat, FloatType);
  sheet.magFilter = sheet.minFilter = NearestFilter;
  sheet.needsUpdate = true;
  return sheet;
}
export const signMaterials = (uniforms) => {
  const make = (name, options, extra) => dress(new MeshLambertMaterial(options), name, { uniforms, vertexHead: PILE_HEAD, vertex: PILE_VERTEX, head: PILE_FRAGMENT + SIGN_HEAD, ...extra });
  return { boards: make("boards", {}, { color: BOARD_COLOR, light: BOARD_LIGHT }), prints: make("prints", { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, { color: PRINT_COLOR }) };
};

function dressBuilding({ book, boards, prints, stores, glows, stuff, steel, plan, shops, porches, luck, score }) {
  const mall = plan.kit === "mall", at = (side, s, out = 0) => [side.a[0] + side.ux * s + side.nx * out, side.a[1] + side.uy * s + side.ny * out];
  const open = plan.walls.map((side) => ({ side, street: side.long < 2.4 ? 0 : score(side) })).filter((o) => o.street > 0.55).sort((p, q) => q.street * Math.sqrt(q.side.long) - p.street * Math.sqrt(p.side.long));
  if (!open.length) return;
  const street = shuffle(shops.filter((s) => s[1] === 1), luck), upper = shops.filter((s) => s[1] !== 1);

  // 1층: 가게 문 위마다 하나씩. 가게가 더 많으면 한 칸을 둘로 나눈다
  let slots = open.flatMap(({ side }) => { const [from, to] = fit(plan.foot, side.long, plan.seed), n = Math.max(1, Math.round(to - from)); return Array.from({ length: n }, (_, k) => [side, (side.long * k) / n, (side.long * (k + 1)) / n]); });
  if (street.length > slots.length) { let need = street.length - slots.length; slots = slots.flatMap(([side, s, t]) => (need > 0 && t - s > 4 ? (need--, [[side, s, (s + t) / 2], [side, (s + t) / 2, t]]) : [[side, s, t]])); }
  const [low, high] = mall ? [3.42, 4.2] : [2.78, 3.72];
  street.forEach((shop, k) => {
    if (!slots[k]) return;
    const [side, s, t] = slots[k], look = book.look(shop), tall = high - low, wide = t - s - (mall ? 0.9 : 0.14), a = at(side, s + (t - s - wide) / 2, 0.2), b = at(side, s + (t - s + wide) / 2, 0.2);
    if (mall) { look.type = LETTERS; look.paper = paintColor(plan.paint, 1); look.ink = ["#FFFFFF", "#F6EFE0", "#FFFFFF"][k % 3]; look.pattern = 0; look.icon = null; }
    panel(boards, book.wide(look, wide, tall), a, b, plan.base + low, plan.base + high, mall ? 0.06 : 0.2);
    const gap = mall ? 0.36 : 0.1, m = at(side, (s + t) / 2, 1.6), seed = Math.floor(luck() * 1022) / 1024, [d0, d1] = gateOf(t - s - gap * 2, seed).map((v) => v + s + gap); // d0~d1: 유리문. 씨앗은 16비트로 줄여도 그대로 남는 수라, 앞면과 그 안(tour-shops.js)이 같은 주사위를 굴린다
    stores.add(side, s + gap, t - gap, plan.base + 0.04, (mall ? 3.24 : 2.74) - 0.06, look.kind, seed, mall, { label: shop[2] === undefined ? "" : BURGER.test(shop[0]) && [4, 5, 13].includes(look.kind) ? "버거" : book.trades[shop[2]][0], paper: look.paper, ink: look.ink });
    porches.push([at(side, d0, 0.95), at(side, d1, 0.95)]);
    glows.push([...m, side.ux, side.uy, t - s, look.type === LETTERS ? look.ink : look.paper]);
    if (!mall && [4, 5, 9, 12].includes(look.kind) && luck() < 0.5) awning(stuff, side, s + 0.1, t - 0.1, plan.base + low - 0.04, paint(luck() < 0.5 ? look.paper : ["#2F6B4F", "#8C2F2A", "#D9D2C2", "#2F4C78"][Math.floor(luck() * 4)]));
    if (luck() < (mall ? 0.12 : 0.24)) { // 문 옆에 세워 둔 입간판
      const r = s + (t - s) * (0.62 + luck() * 0.25), x = r < d0 - 0.6 || r > d1 + 0.6 ? r : d0 - 0.6 > s + 0.3 ? d0 - 0.6 : d1 + 0.6, out = 1 + luck() * 0.7, p = at(side, x, out), turn = (luck() - 0.5) * 0.7, c = Math.cos(turn), z = Math.sin(turn), u = [side.nx * c - side.ny * z, side.nx * z + side.ny * c], id = book.square({ ...look, icon: ICON_OF[look.label.replace(/ /g, "")] }, 0.56, 0.86);
      panel(boards, id, [p[0] + u[0] * 0.28, p[1] + u[1] * 0.28], [p[0] - u[0] * 0.28, p[1] - u[1] * 0.28], plan.base + 0.12, plan.base + 0.98, 0.14, true);
    }
  });

  // 2층부터: 창 아래 벽에 걸고, 학원과 병원은 창에도 글자를 붙인다
  const top = plan.n + 1, rest = [];
  for (let floor = 2; floor <= top; floor++) {
    const list = shuffle(upper.filter((s) => (s[1] < 0 ? 0 : Math.min(s[1], top)) === floor), luck), places = open.filter((o) => o.side.long > 4).flatMap(({ side }) => { const n = Math.max(1, Math.floor(side.long / 5)); return Array.from({ length: n }, (_, k) => [side, (side.long * k) / n, (side.long * (k + 1)) / n]); });
    const y = plan.first + (floor - 2) * plan.story, step = Math.max(1, Math.floor(places.length / Math.max(1, list.length)));
    list.forEach((shop, k) => {
      const place = places[list.length > places.length ? k : Math.min(places.length - 1, k * Math.min(step, 2))];
      if (!place) { rest.push(shop); return; }
      const [side, s, t] = place, look = book.look(shop), tall = mall ? 0.76 : 0.8, from = mall ? y + plan.story * 0.795 : y + 0.05, text = book.letters.take(look.name, look.face), wide = Math.min(t - s - 0.2, Math.max(2.2, (text.wide / UNIT) * tall * 0.6 + tall * 2.6)), m = (s + t) / 2;
      if (mall) { look.type = LETTERS; look.paper = paintColor(plan.paint, 1); look.ink = "#FFFFFF"; look.pattern = 0; look.icon = null; }
      panel(boards, book.wide(look, wide, tall), at(side, m - wide / 2, mall ? 0.1 : 0.18), at(side, m + wide / 2, mall ? 0.1 : 0.18), from, from + tall, mall ? 0.06 : 0.18);
      if ([1, 3, 6, 11].includes(look.kind) && luck() < 0.7) {
        const say = book.letters.take(luck() < 0.5 ? look.name : look.label.split(" · ")[0], "heavy"), high = 0.62, long = (say.wide * high) / UNIT, room = t - s - 0.9, squeeze = Math.min(1, room / long), h = high * Math.max(squeeze, 0.6), wideOf = Math.min(room, (say.wide * h) / UNIT);
        const id = book.add([[say, 0, 0, h, wideOf / ((say.wide * h) / UNIT)], null, null], { paper: "#000000", ink: VINYL[Math.floor(luck() * VINYL.length)], second: "#000000", type: PRINT, pattern: 0 }), low = y + (mall ? 1 : 1.35) * (plan.story / 3.5);
        panel(prints, id, at(side, m - wideOf / 2, 0.03), at(side, m + wideOf / 2, 0.03), low, low + h, 0);
      }
    });
  }

  // 모서리와 긴 벽 중간에 줄지어 튀어나온 간판
  const list = [...shuffle(rest, luck), ...shuffle(upper, luck), ...(mall ? [] : street.slice(0, 14))];
  let next = 0;
  for (const { side, street: busy } of open) {
    if (!list.length || side.long < 8 || busy < 1.3) continue;
    const many = mall ? 1 : Math.max(1, Math.round(side.long / 19));
    for (let c = 0; c < many; c++) {
      const s = many === 1 ? 0.75 : 0.75 + ((side.long - 1.5) * c) / (many - 1), from = plan.first + (mall ? 0.3 : -0.1), room = Math.floor((plan.top - 0.8 - from) / 1.12), n = Math.min(room, list.length, 7);
      if (n < 1) continue;
      for (let k = 0; k < n; k++) {
        const look = book.look(list[next++ % list.length]), low = from + k * 1.12, id = book.square(look, 0.98, 1.06), p = at(side, s + 0.09, 1.2), q = at(side, s + 0.09, 0.22);
        panel(boards, id, p, q, low, low + 1.06, 0.18, true);
      }
      stuff.box(...at(side, s, 0.13), [side.ux, side.uy], 0.07, 0.07, from - 0.1, from + n * 1.12, steel);
      for (let k = 0; k < n; k++) stuff.box(...at(side, s, 0.11), [side.nx, side.ny], 0.24, 0.05, from + k * 1.12 + 0.5, from + k * 1.12 + 0.55, steel, true);
    }
  }
}

function awning(stuff, side, s, t, high, look) { // 가게 앞에 드리운 천막
  const p = (x, out, h) => [side.a[0] + side.ux * x + side.nx * out, side.a[1] + side.uy * x + side.ny * out, h], out = 1.15, low = high - 0.42, n = [side.nx * 0.34, side.ny * 0.34], put = ([x, y, h], up) => stuff.point(x, h, y, n[0] * up, 0.94 * up, n[1] * up, x, y, 0, up < 0 ? -1.6 : 0, look);
  const corners = [p(s, 0.05, high), p(s, out, low), p(t, out, low), p(t, 0.05, high)];
  stuff.quad(...corners.map((c) => put(c, 1)));
  stuff.quad(...[...corners].reverse().map((c) => put(c, -1)));
  stuff.wall(corners[1].slice(0, 2), corners[2].slice(0, 2), low - 0.2, low, look);
  stuff.wall(corners[2].slice(0, 2), corners[1].slice(0, 2), low - 0.2, low, look);
}

// 아파트 옆벽 위쪽에 크게 쓴 단지 이름과 동 번호
function labelBlock({ book, prints, plan, number, brand }) {
  const short = ["래미안", "자이", "힐스테이트", "푸르지오"].find((w) => brand.includes(w)) || brand.replace(/\d+차$/, ""), light = hex(paintColor(plan.paint)).reduce((a, b) => a + b) > 1.1, used = [];
  const walls = plan.walls.filter((w) => w.long > 6.5).sort((p, q) => Math.abs(q.nx) * 14 - Math.abs(q.long - 12) - (Math.abs(p.nx) * 14 - Math.abs(p.long - 12)));
  for (const w of walls) {
    if (used.length === 2 || used.some((o) => o.nx * w.nx + o.ny * w.ny > 0.4)) continue;
    used.push(w);
    const digits = book.letters.take(number, "heavy"), name = book.letters.take(short, "heavy"), wide = Math.min(w.long * 0.9, 7.4), high = Math.min(2.7, ((wide * 0.92) / digits.wide) * UNIT), small = Math.min(1.15, ((wide * 0.92) / name.wide) * UNIT), tall = high + small + 1, m = w.long / 2, y = plan.top - 2.6 - tall;
    const id = book.add([[digits, (wide - (digits.wide * high) / UNIT) / 2, 0.2, high, 1], [name, (wide - (name.wide * small) / UNIT) / 2, high + 0.65, small, 1], null], { paper: "#000000", ink: light ? "#55504A" : "#EDEAE2", second: light ? "#55504A" : "#EDEAE2", type: PRINT, pattern: 0 });
    const at = (s) => [w.a[0] + w.ux * s + w.nx * 0.04, w.a[1] + w.uy * s + w.ny * 0.04];
    panel(prints, id, at(m - wide / 2), at(m + wide / 2), y, y + tall, 0);
  }
}

// ── 셰이더 ──────────────────────────────────────────────────

const SIGN_HEAD = /* glsl */ `
uniform sampler2D uText, uSigns;
vec2 qx = vec2(0.), qy = vec2(0.);
vec3 glow = vec3(0.);
vec4 page(int k) { return texelFetch(uSigns, ivec2(k, int(vLook.x + .5)), 0); }
// 글자 가장자리까지의 거리(m). 글자 안쪽이 +이다. k는 몇 번째 글인지
float inkOf(int k, vec2 q) {
  vec4 rect = page(k * 2), at = page(k * 2 + 1);
  if (at.z <= at.x) return -9.;
  vec2 size = at.zw - at.xy, t = (q - at.xy) / size, c = clamp(t, 0., 1.), s = (rect.zw - rect.xy) / size;
  return (textureGrad(uText, mix(rect.xy, rect.zw, c), qx * s, qy * s).r - .5) * ${(SPREAD * 2).toFixed(1)} * size.y / ${CELL.toFixed(1)} - length((t - c) * size);
}`;

const BOARD_COLOR = /* glsl */ `
int face = int(vLook.y + .5);
vec4 paper = page(6), pen = page(7), second = page(8), small = page(9);
vec2 q = vWall.xy, size = vWall.zw;
qx = dFdx(q); qy = dFdy(q);
float foot = max(sqrt(length(qx) * length(qy)), 1e-4), lit = step(hash(vec2(vLook.x, 3.)), uLit * 1.5) * uNight * (1. - small.a);
vec3 c = paper.rgb;
if (face == 0) {
  float h = q.y / size.y;
  if (pen.a > 2.5) c = h < .08 ? vec3(.68, .02, .03) : h < .16 ? vec3(.0, .19, .08) : h < .24 ? vec3(.91, .23, .02) : c;
  else if (pen.a > .5 && pen.a < 1.5) c = mix(c, second.rgb, smoothstep(foot, -foot, q.y - size.y * .13));
  float d = inkOf(0, q), e = inkOf(1, q), i = inkOf(2, q), on = clamp(d / foot + .5, 0., 1.), rim = min(min(q.x, size.x - q.x), min(q.y, size.y - q.y));
  if (paper.a > .5) { // 판 위에 5cm 튀어나온 글자
    vec3 n = normalize(vFace), v = normalize(vAt - cameraPosition), along = vec3(n.z, 0., -n.x);
    float close = smoothstep(.012, .005, foot);
    if (close > 0.) {
      vec2 ray = clamp(vec2(dot(v, along), v.y) / max(-dot(v, n), .2), -2.5, 2.5), sun = vec2(dot(uSun, along), uSun.y) / max(dot(uSun, n), .25);
      float edge = max(clamp(inkOf(0, q - ray * .034) / foot + .5, 0., 1.), clamp(inkOf(0, q - ray * .016) / foot + .5, 0., 1.)), front = clamp(inkOf(0, q - ray * .05) / foot + .5, 0., 1.);
      c *= 1. - .5 * smoothstep(-.02, .02, inkOf(0, q + sun * .045)) * close;
      c = mix(mix(c, pen.rgb * .34, edge * close), pen.rgb, mix(on, front, close));
      on = mix(on, front, close);
    } else c = mix(c, pen.rgb, on);
    glow = (pen.rgb * on * 1.5 + pen.rgb * exp(min(d, 0.) * 16.) * .28 * (1. - on)) * lit;
  } else c = mix(c, pen.rgb, on);
  c = mix(c, small.rgb, clamp(e / foot + .5, 0., 1.));
  c = mix(c, paper.a > .5 ? pen.rgb : second.rgb, clamp(i / foot + .5, 0., 1.));
  if (paper.a < .5) { // 알루미늄 테두리와 속에서 비추는 불빛
    c = mix(vec3(.40, .41, .42), c, smoothstep(.012, .02, rim + foot * .3));
    glow = c * lit * (.92 + .16 * smoothstep(.0, .5, h) * smoothstep(1., .5, h));
    c *= .97 + .05 * texture2D(uNoise, vWall.xy * .4 + vLook.x * .13).r;
  }
} else c = paper.a > .5 ? c * .7 : vec3(.34, .35, .36);
diffuseColor.rgb = c;`;

const BOARD_LIGHT = /* glsl */ `
float graze = pow(1. - abs(dot(normalize(vAt - cameraPosition), normalize(vFace))), 4.);
outgoingLight += uHorizon * graze * .22 * (1. - uNight) + glow;`;

const PRINT_COLOR = /* glsl */ `
vec2 q = vWall.xy;
qx = dFdx(q); qy = dFdy(q);
float foot = max(sqrt(length(qx) * length(qy)), 1e-4), on = max(clamp(inkOf(0, q) / foot + .5, 0., 1.), clamp(inkOf(1, q) / foot + .5, 0., 1.));
diffuseColor = vec4(page(7).rgb, on * .92);`;
