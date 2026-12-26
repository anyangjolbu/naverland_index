// 3D 임장의 가게 앞면: 유리문과 창틀, 유리에 붙은 전단과 포스터, 업종마다 다른 안쪽, 문 닫은 가게의 셔터.
// 어떤 업종의 가게인지는 상가 자료를 따르고, 안쪽의 모습은 그 업종에 있을 법하게 그린 것이다.
import { Mesh, MeshLambertMaterial } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261226inside10";
import { PANE } from "./tour-facade.js?v=20261226inside10";
import { Pile, PILE_FRAGMENT, PILE_HEAD, PILE_VERTEX } from "./tour-world.js?v=20261226inside10";

// 가까이 가면 안을 진짜로 지어 소품과 사람을 두는 업종(tour-shop.js의 PLANS)
export const FITTED = new Set(["부동산", "헤어", "편의점"]);

export class Stores {
  constructor() { this.pile = new Pile(4000); this.rooms = []; }

  // side의 s~t(m)에 kind 업종의 앞면을 끼운다. mall이면 새 상가의 통유리다
  add(side, s, t, base, high, kind, seed, mall, { label, paper, ink } = {}) {
    const at = (x) => [side.a[0] + side.ux * x + side.nx * 0.03, side.a[1] + side.uy * x + side.ny * 0.03];
    if (FITTED.has(label) && t - s > 2.2) this.rooms.push({ at: at(s), way: [side.ux, side.uy], base, wide: t - s, high, kind, label, seed: Math.min(0.999, seed), mall: !!mall, hues: [paper, ink] });
    this.pile.wall(at(s), at(t), base, base + high, [kind, Math.min(0.999, seed) + (mall ? 1 : 0), 0, 0]);
  }

  mesh() {
    const mesh = new Mesh(this.pile.geometry(), storesMaterial());
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }
}

// 앞면의 폭이 size(m)일 때 유리문의 왼쪽 끝과 오른쪽 끝. 아래 STORE_FRONT의 doorWide, doorFrom과 같은 셈이다
export const gateOf = (size, seed) => { const wide = size > 4.1 ? 1.8 : 0.95, side = Math.floor(((Math.min(0.999, seed) * 13.7) % 1) * 3), from = side < 0.5 ? 0.1 : side < 1.5 ? size - 0.1 - wide : (size - wide) * 0.5; return [from, from + wide]; };

export const storesMaterial = () => dress(new MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), "stores", { vertexHead: PILE_HEAD, vertex: PILE_VERTEX, head: PILE_FRAGMENT + PANE + STORE_FRONT + STORE_HEAD, color: STORE_COLOR, light: STORE_LIGHT });

const list = (type, rows) => `${type}[](${rows.map((r) => `${type}(${r.map((v) => v.toFixed(3)).join(", ")})`).join(", ")})`;
// 업종 차례: 부동산, 병원, 약국, 학원, 식당, 카페, 미용, 옷, 세탁, 식품, 편의점, 운동, 기타, 주점
const WALL = [[0.58, 0.57, 0.53], [0.66, 0.68, 0.68], [0.66, 0.68, 0.66], [0.60, 0.59, 0.54], [0.30, 0.19, 0.11], [0.36, 0.29, 0.22], [0.52, 0.47, 0.46], [0.56, 0.53, 0.48], [0.56, 0.58, 0.60], [0.54, 0.52, 0.46], [0.68, 0.69, 0.69], [0.26, 0.27, 0.29], [0.52, 0.49, 0.43], [0.15, 0.09, 0.06]];
const FLOOR = [[0.30, 0.29, 0.27], [0.42, 0.38, 0.32], [0.46, 0.46, 0.44], [0.32, 0.26, 0.20], [0.24, 0.15, 0.09], [0.26, 0.17, 0.10], [0.44, 0.41, 0.38], [0.36, 0.26, 0.17], [0.40, 0.40, 0.39], [0.38, 0.37, 0.34], [0.52, 0.52, 0.51], [0.10, 0.10, 0.11], [0.32, 0.29, 0.25], [0.12, 0.08, 0.06]];
const FRAME = [[0.035, 0.036, 0.038], [0.12, 0.10, 0.085], [0.44, 0.45, 0.46], [0.62, 0.62, 0.60], [0.20, 0.11, 0.055], [0.05, 0.075, 0.07]];

// 앞면의 짜임: 창틀과 유리문, 유리에 붙은 종이. 안쪽을 진짜로 그리는 tour-shops.js도 같은 셈으로 유리가 트인 자리를 안다
export const STORE_FRONT = /* glsl */ `
bool doorway; float doorWide, doorFrom, sill, framed, below, handle;
// 앞면의 자리 p(m)에 창틀(framed), 유리 밑의 벽(below), 손잡이(handle)가 얼마나 있는지
void frontAt(int kind, vec2 p, vec2 size, float seed, float mall, float foot, float fine) {
  float side = floor(fract(seed * 13.7) * 3.), beam = mall > .5 ? .035 : .045;
  doorWide = size.x > 4.1 ? 1.8 : .95; doorFrom = side < .5 ? .1 : side < 1.5 ? size.x - .1 - doorWide : (size.x - doorWide) * .5;
  sill = mall > .5 ? .06 : kind == 0 || kind == 3 || kind == 1 ? .46 : kind == 5 || kind == 10 ? .14 : .3 * step(.45, fract(seed * 5.1)) + .12;
  doorway = p.x > doorFrom && p.x < doorFrom + doorWide;
  float a = p.x < doorFrom ? 0. : doorFrom + doorWide, b = p.x < doorFrom ? doorFrom : size.x, n = max(1., floor((b - a) / 1.35 + .5));
  float off = doorway ? min(min(p.x - doorFrom, doorFrom + doorWide - p.x), doorWide > 1.5 ? abs(p.x - doorFrom - doorWide * .5) + .015 : 9.) : abs(fract((p.x - a) / (b - a) * n + .5) - .5) * (b - a) / n;
  float bars = min(off, min(min(p.x, size.x - p.x) - .035, size.y - p.y - .05));
  if (doorway) bars = min(bars, min(p.y - .06, abs(p.y - 2.16)));
  else if (fract(seed * 3.9) < .55) bars = min(bars, abs(p.y - 2.16));
  framed = 1. - smoothstep(beam - foot * .5, beam + foot * .5, bars); below = doorway ? 0. : 1. - smoothstep(sill - foot * .5, sill + foot * .5, p.y);
  handle = doorway ? step(abs(p.y - 1.05), .22) * step(abs(abs(p.x - doorFrom - doorWide * .5) - (doorWide > 1.5 ? .11 : .34)), .016) * fine : 0.;
}
// 부동산 매물 전단: 한 칸에만 높이 붙이고 나머지는 두 줄이라 그 위로 안이 들여다보인다. q는 칸, r은 전단마다의 주사위
float flyerAt(vec2 at, float seed, out vec2 q, out float r) {
  q = vec2(at.x, at.y - .56) / vec2(.245, .335);
  vec2 id = floor(q), f = fract(q); r = hash(id + seed * 91.);
  return step(0., id.y) * step(id.y, hash(vec2(floor(id.x / 5.), seed * 17.)) > .66 ? 3.5 + step(.5, seed) : 1.5) * step(.14, r) * step(.05, f.x) * step(f.x, .95) * step(.04, f.y) * step(f.y, .96);
}
float posterAt(int kind, vec2 at, float seed, out vec2 f, out float r) { // 포스터 한두 장. 안을 지어 보여 주는 가게(미용실, 편의점)에는 붙이지 않는다
  float slot = floor(at.x / 1.35), x = at.x - slot * 1.35 - .3;
  r = hash(vec2(slot, seed * 67.)); f = vec2(x / .62, (at.y - .98) / .86);
  return step(0., x) * step(x, .62) * step(.98, at.y) * step(at.y, 1.84) * step(doorway || kind == 6 || kind == 10 ? 1.1 : .45, r);
}
float noteAt(int kind, vec2 at) { return doorway && kind != 0 && kind != 6 && kind != 10 && at.y > 1.3 && at.y < 1.48 && abs(at.x - doorFrom - doorWide * (doorWide > 1.5 ? .25 : .5)) < .16 ? .9 : 0.; } // 문에 붙은 안내. 안을 짓는 가게는 tour-shop.js가 붙인다
float paperAt(int kind, vec2 at, float seed) { // 유리에 붙은 것이 안을 가린 정도
  vec2 q; float r;
  return max(noteAt(kind, at), kind == 0 && !doorway ? flyerAt(at, seed, q, r) : (kind == 1 || kind == 3 || kind == 11) && !doorway ? step(at.y, 1.62) * .86 : posterAt(kind, at, seed, q, r));
}
float shutAt(int kind, float seed) { return kind == 10 ? 1. : step(hash(vec2(seed, 5.)), mix(1., .2 + uLit * 1.15, uNight)); } // 문을 열었으면 1
`;

const STORE_HEAD = /* glsl */ `
const vec3 ROOM_WALL[14] = ${list("vec3", WALL)};
const vec3 ROOM_FLOOR[14] = ${list("vec3", FLOOR)};
const vec3 FRAMES[6] = ${list("vec3", FRAME)};
vec3 glowing = vec3(0.);
vec3 pack(float r) { return r < .16 ? vec3(.42, .05, .04) : r < .28 ? vec3(.58, .38, .06) : r < .50 ? vec3(.60, .58, .54) : r < .62 ? vec3(.07, .22, .09) : r < .73 ? vec3(.05, .11, .30) : r < .88 ? vec3(.22, .12, .06) : vec3(.045); }
vec3 shelf(vec2 s, vec2 cell, float seed, float fine) { // 선반에 늘어선 물건
  vec2 k = s / cell, id = floor(k), f = fract(k);
  float high = .42 + .46 * hash(id + seed * 13.), thing = step(f.y, high) * step(.1, f.y) * step(.07, f.x) * step(f.x, .93) * step(.1, hash(id * 2.1 + 5.));
  vec3 c = mix(vec3(.13, .125, .12), pack(hash(vec2(floor(id.x * .34), id.y) * 1.37 + seed * 71.)) * (.7 + .45 * hash(id * 3.3)), thing);
  return mix(vec3(.21, .18, .15), mix(c, vec3(.42), step(f.y, .1)), fine);
}
// 유리 안쪽. p는 유리 위의 자리(m), ray는 안쪽으로 1m 갈 때마다의 이동
vec3 inShop(int kind, vec2 p, vec3 ray, vec2 size, float seed, float lamp, float fine) {
  bool dim = kind == 4 || kind == 5 || kind == 13;
  float deep = kind == 9 || kind == 10 ? 7. : 4.8, tall = 2.95;
  vec3 to = 1. / max(abs(ray), vec3(1e-4));
  float tx = (ray.x > 0. ? size.x - p.x : p.x) * to.x, ty = (ray.y > 0. ? tall - p.y : p.y) * to.y, tz = deep * to.z, t = min(min(tx, ty), tz), shine = 0.;
  vec3 h = vec3(p, 0.) + ray * t, c;
  if (t == ty && ray.y > 0.) {
    c = dim ? vec3(.055) : vec3(.56);
    shine = dim ? smoothstep(.10, .05, length((fract(h.xz / 1.25) - .5) * 1.25)) * 3.4 : step(abs(fract(h.z / 1.7) - .5), .04) * step(abs(fract(h.x / 1.5 + .25) - .5), .38) * 2.6;
  } else if (t == ty) c = ROOM_FLOOR[kind] * mix(1., .84 + .16 * step(.03, fract(h.x / .6)) * step(.03, fract(h.z / .6)), fine);
  else {
    vec2 s = t == tz ? h.xy : vec2(h.z + 3.1, h.y);
    c = ROOM_WALL[kind];
    if (kind == 2 || kind == 9 || kind == 10 || kind == 12) { if (s.y < 2.05) c = shelf(s, kind == 2 ? vec2(.10, .30) : vec2(.15, .38), seed, fine); }
    else if (kind == 7 || kind == 8) { // 옷걸이에 걸린 옷
      float from = kind == 8 ? 1.2 : .8, id = floor(s.x / .085), drop = .75 + .3 * hash(vec2(floor(id * .3), seed * 7.));
      if (s.y < from + 1. && s.y > from + 1. - drop) c = mix(vec3(.2), mix(pack(hash(vec2(id, seed * 31.))), vec3(.5), .35) * (.7 + .3 * fract(s.x / .085)), fine);
    } else if (dim || kind == 6) { // 메뉴판이나 거울
      float x = fract(s.x / 1.5), low = kind == 6 ? .85 : 1.5;
      if (s.y > low && s.y < low + (kind == 6 ? 1.1 : .72) && x > .1 && x < .9) c = kind == 6 ? vec3(.24, .26, .28) + .1 * step(.86, x) : mix(vec3(.03), vec3(.55, .48, .36), step(.55, hash(floor(vec2(s.x / .07, s.y / .05)))) * step(.5, fract(s.y / .1)) * fine);
      if (kind == 5 && s.y < 1.1) c *= .6;
    } else if (kind == 0 && t == tz && s.y > .95 && s.y < 2.2 && abs(s.x - size.x * .5) < 1.) { // 벽에 붙인 동네 지도
      vec2 m = floor(s / vec2(.19, .15));
      c = mix(vec3(.60, .58, .48), mix(vec3(.30, .46, .26), vec3(.62, .46, .22), hash(m + 3.)), step(.52, hash(m + seed))) * (.8 + .2 * step(.12, fract(s.x / .19)));
    } else if (s.y < 1.) c *= .82;
  }
  // 앞쪽의 탁자와 진열대, 그리고 사람
  for (int i = 0; i < 2; i++) {
    float z = 1.2 + float(i) * 1.5 + seed * .5;
    if (z * to.z > t) break;
    vec2 q = p + ray.xy * z * to.z;
    float each = 1.7, u = q.x + seed * 19. + float(i) * 2.3, id = floor(u / each), x = (fract(u / each) - .5) * each, a = hash(vec2(id, seed * 41. + float(i)));
    if (a > .62) { // 사람
      float w = x + (a - .8) * 1.6, r = length(vec2(w, (q.y - 1.6) * .82));
      if (r < .1) { c = q.y > 1.62 ? vec3(.02) : vec3(.42, .27, .19); h.z = z; shine = 0.; break; }
      if (abs(w) < .21 - .03 * step(q.y, .85) && q.y < 1.47 - abs(w) * .35) { c = q.y < .86 ? vec3(.035, .04, .06) : pack(fract(a * 17.)) * .8 + .03; h.z = z; shine = 0.; break; }
    }
    float top = dim ? .74 : kind == 9 ? .95 : kind == 10 || kind == 12 ? 1.3 : kind == 3 ? .74 : 1.02;
    if (abs(x) < (kind == 10 ? .78 : .52) && q.y < top && a < .8) {
      vec3 box = kind == 9 ? mix(vec3(.3, .2, .1), shelf(q, vec2(.11, .3), seed + a, fine) * 1.3, step(.5, q.y)) : kind == 10 || kind == 12 ? shelf(q, vec2(.12, .32), seed + a, fine) : mix(ROOM_WALL[kind] * .7, vec3(.34, .22, .12), step(.4, a)) * (q.y > top - .05 ? 1.25 : .8);
      if (!(dim || kind == 3) || q.y > top - .06 || abs(abs(x) - .42) < .03 || (q.y < .5 && abs(x) < .2)) { c = box; h.z = z; shine = 0.; break; }
    }
  }
  vec3 warm = dim ? vec3(1., .72, .44) : kind == 6 || kind == 7 ? vec3(1., .86, .68) : mix(vec3(1., .94, .84), vec3(.90, .97, 1.), step(.5, fract(seed * 7.3)));
  float fall = mix(1., .62, smoothstep(0., deep, h.z)) * (.72 + .28 * smoothstep(0., 2.4, h.y));
  return c * (warm * lamp * fall * (dim ? .72 : 1.) + (uHorizon * .30 + uSunColor * .03) * (1. - uNight) * exp(-h.z * .6)) + shine * warm * lamp * c;
}`;

const STORE_COLOR = /* glsl */ `
int kind = int(vLook.x + .5);
float mall = step(.9999, vLook.y), seed = vLook.y - mall;
vec3 face = normalize(vFace), along = vec3(face.z, 0., -face.x), toward = normalize(vAt - cameraPosition);
vec3 ray = vec3(dot(toward, along), toward.y, max(-dot(toward, face), .07));
vec2 p = vWall.xy, size = vWall.zw, px = fwidth(p);
float foot = max(max(px.x, px.y), 1e-4), fine = 1. - smoothstep(.02, .075, foot);
float lateOpen = shutAt(kind, seed);
pane = face; shine = .075; glassTint = vec3(.80, .92, .92);
frontAt(kind, p, size, seed, mall, foot, fine);
bool gate = doorway; float wide = doorWide, from = doorFrom, frame = framed, low = below, hold = handle;
vec3 metal = mall > .5 ? FRAMES[0] : FRAMES[int(fract(seed * 23.1) * 5.99)];
vec3 base = metal;
base = mix(base, kind == 4 || kind == 5 || kind == 13 ? vec3(.16, .085, .045) : mix(vec3(.36, .34, .31), vec3(.12, .12, .125), step(.5, fract(seed * 9.7))), low * (1. - frame));
base *= mix(1., .88 + .12 * step(.04, fract(p.x / .3)) * step(.04, fract(p.y / .15)), low * fine);
glass = clamp(1. - frame - low - hold, 0., 1.);

if (lateOpen < .5 && mall < .5) { // 문을 닫은 가게는 셔터를 내렸다
  float rib = fract(p.y / .085);
  base = mix(vec3(.30, .31, .32), vec3(.38, .37, .34), step(.5, seed)) * mix(.86, .62 + .5 * smoothstep(.0, .55, rib) * smoothstep(1., .6, rib), fine);
  glass = 0.;
} else {
  vec2 at = p + ray.xy / ray.z * .11; // 유리는 틀보다 11cm 안쪽에 있다
  float lamp = mix(.27, .92, uNight) * lateOpen * (kind == 10 ? 1.25 : kind == 13 ? .7 : 1.) + .02;
  if (glass > .003) behind = inShop(kind, clamp(at, vec2(.02), size - .02), ray / ray.z, size, seed, lamp, fine);
  // 유리 바깥에 붙은 것
  float cover = 0.;
  vec3 paper = vec3(.7);
  if (kind == 0 && !gate) { // 부동산 매물 전단
    vec2 q; float r; cover = flyerAt(at, seed, q, r);
    vec2 id = floor(q), f = fract(q);
    vec3 sheet = r < .62 ? vec3(.72, .71, .67) : r < .82 ? vec3(.74, .60, .18) : r < .92 ? vec3(.66, .42, .40) : vec3(.42, .56, .66);
    float say = step(.70, f.y) * step(f.y, .88) * step(.16, f.x) * step(f.x, .55 + .35 * r) * step(.25, hash(vec2(floor(f.x * 12.), id.x + id.y * 7.))), text = step(f.y, .62) * step(.12, f.y) * step(.45, fract(f.y * 11.)) * step(.13, f.x) * step(f.x, .5 + .4 * hash(vec2(floor(f.y * 11.), r * 50.)));
    sheet = mix(sheet, r < .5 ? vec3(.50, .03, .02) : vec3(.03, .08, .34), say * fine);
    paper = mix(mix(sheet, vec3(.10), text * .75), sheet * .74, 1. - fine);
  } else if ((kind == 1 || kind == 3 || kind == 11) && !gate) { // 안이 덜 보이게 붙인 필름
    float band = step(1.42, at.y) * step(at.y, 1.56);
    cover = step(at.y, 1.62) * .86;
    paper = mix(vec3(.58, .60, .60), pack(fract(seed * 11.3)), band * .9);
  } else { // 포스터 한두 장
    vec2 f; float r; cover = posterAt(kind, at, seed, f, r);
    vec3 tone = pack(fract(r * 9.1));
    float block = step(.45, f.y) * step(f.y, .92) * step(.1, f.x) * step(f.x, .9), lines = step(f.y, .36) * step(.08, f.y) * step(.5, fract(f.y * 13.)) * step(.12, f.x) * step(f.x, .4 + .5 * hash(vec2(floor(f.y * 13.), r)));
    paper = mix(mix(tone, vec3(.62), .25), mix(tone * .5, pack(fract(r * 31.)), step(.5, hash(floor(f * vec2(3., 6.)) + r))), block * .8 * fine);
    paper = mix(paper, vec3(.7), lines * fine);
  }
  if (noteAt(kind, at) > 0.) { cover = .9; paper = mix(vec3(.60, .06, .05), vec3(.7), step(.5, fract(at.y * 14.)) * fine); }
  cover *= glass;
  base = mix(base, paper, cover);
  glowing = paper * cover * lamp * .30 * lateOpen;
  glass *= 1. - cover;
}
open = mix(.55, 1., smoothstep(size.y, size.y - 1.1, p.y)) * mix(.8, 1., smoothstep(0., .5, p.y));
diffuseColor.rgb = base;`;

const STORE_LIGHT = `outgoingLight = withGlass(outgoingLight, sunHit) + glowing;`;
