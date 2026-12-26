// 3D 임장의 1층 가게 안을 보여 준다. 가까이 있고 눈에 보이는 몇 곳만 일꾼(tour-shop.js)이 지은 방으로 바꾸고, 나머지는 앞면의 셰이더(tour-stores.js)가 그린 어림으로 둔다.
// 방은 건물 벽 뒤에 있으므로 그대로 그리면 벽에 가린다. 그래서 깊이만 유리 바로 앞으로 옮기고, 유리가 트인 자리에서만 그린다.
// 앞을 지나는 사람과 차는 그보다 앞이라 제대로 가리고, 벽을 뚫거나 화면을 한 번 더 그릴 일이 없다.
import { BufferAttribute, BufferGeometry, Color, DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, SRGBColorSpace, ShaderMaterial, Vector2, Vector3, Vector4 } from "./vendor/three.js?v=188c";
import { air, AIR } from "./tour-air.js?v=20261227afar3";
import { slices } from "./tour-feed.js?v=20261227afar3";
import { People } from "./tour-body.js?v=20261227afar3";
import { stride } from "./tour-gait.js?v=20261227afar3";
import { dressed } from "./tour-look.js?v=20261227afar3";
import { LAMP, SKY } from "./tour-nook.js?v=20261227afar3";
import { SKINS } from "./tour-skins.js?v=20261227afar3";
import { enter, meet, paneOf } from "./tour-shop-door.js?v=20261227afar3";
import { STORE_FRONT } from "./tour-stores.js?v=20261227afar3";
import { tier } from "./tour-tier.js?v=20261227afar3";

const MOST = [1, 3, 4, 7], REACH = [14, 20, 26, 38], CROWD = [3, 7, 9, 16]; // 기기의 단계마다 한 번에 짓는 가게, 닿는 거리(m), 그리는 사람
const STEP = 0.5, HERO = { look: { size: 1.03 } }; // STEP: 이보다 높거나 낮은 문턱(m)으로는 들어가지 않는다
const FAST = 8, HIGH = 14, LAMPS = 8, FEET = 6; // 이보다 빠르거나(m/s) 높으면(m) 새로 짓지 않는다
const hold = (v, a, b) => Math.max(a, Math.min(b, v)), drift = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), mix = (a, b, t) => a + (b - a) * t;

// ── 그리는 법 ───────────────────────────────────────────────
// 가게의 자리: 앞면의 왼쪽 아래가 0, x는 옆, y는 위, z는 길 쪽. E는 눈, P는 방 안의 점이다

// 깊이를 유리 앞 s(m)까지 끌어온다. 방 안의 앞뒤는 그대로 남는다. e: 유리에서 눈까지, d: 유리에서 그 점까지(m)
const NEARER = (e, d, deep) => `{ float e = ${e}, d = ${d}, s = clamp((e - .25) * .5, .02, .15), k = .95 * s * (e + ${deep}) / ((e - s) * ${deep}); gl_Position.z += projectionMatrix[3][2] * ((e + d) / (e - s) - 1. - k * d / e); }`;

const WINDOW = (edge) => /* glsl */ `
${STORE_FRONT}
// 유리가 트여 P가 보이는 정도. g는 눈길이 유리를 지나는 자리
float seenThrough(int kind, vec3 E, vec3 P, vec2 size, float seed, float mall, out vec2 g) {
  g = mix(E.xy, P.xy, E.z / (E.z - P.z)); vec2 px = fwidth(g); float foot = max(max(px.x, px.y), 1e-4);
  if (g.x < 0. || g.x > size.x || g.y < 0. || g.y > size.y) return 0.;
  frontAt(kind, g, size, seed, mall, foot, 1. - smoothstep(.02, .075, foot));
  return clamp(1. - framed - below - handle, 0., 1.) * (1. - paperAt(kind, mix(E.xy, P.xy, (E.z + .11) / (E.z - P.z)), seed));
}
vec3 overGlass(vec3 c, vec3 face, float high, float sunny) { // 유리에 비친 거리를 얹는다. tour-facade.js의 withGlass와 같은 셈이고, 밤에는 안이 밝아 덜 비친다
  vec3 v = normalize(vAt - cameraPosition), r = reflect(v, face); float f = .075 + .925 * pow(1. - clamp(-dot(v, face), 0., 1.), 5.), s = max(dot(r, uSun), 0.);
  return mix(c, mirrored(r, high) * mix(vec3(1.), vec3(.80, .92, .92) * 1.45, .45) * (1. - .8 * uNight), f) + uSunColor * sunny * (pow(s, 2600.) * 5. + pow(s, 140.) * .05);
}
bool atGate(vec2 g, float mall) { float beam = mall > .5 ? .035 : .045; return g.x > doorFrom + beam && g.x < doorFrom + doorWide - beam && g.y < 2.16 - beam; } // 열린 문의 네모. 그 안은 제자리에 그린 방이 채운다(tour-shop-door.js)
void sift(float glass, float show) { // 테두리는 매끈하게(여러 점을 찍는 화면에서), 막 지은 가게는 알갱이로 스며든다
  if (glass < ${edge} || (show < .999 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) > show)) discard;
}`;

const VERTEX = /* glsl */ `
attribute vec4 aLook, aMat, aBake;
uniform vec3 uEye; uniform float uDeep, uPass;
varying vec3 vAt, vPos, vN; varying vec2 vUv2; varying vec3 vMat; varying vec3 vBake; flat varying vec3 vSkin; flat varying float vKind, vSeed;
void main() {
  vPos = position; vN = normal; vUv2 = uv; vMat = aMat.xyz; vSeed = aMat.w; vBake = aBake.xyz; vSkin = pow(aLook.rgb, vec3(2.2)); vKind = floor(aLook.a * 255. + .5);
  vAt = (modelMatrix * vec4(position, 1.)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  if (uPass < .5) ${NEARER("uEye.z", "max(-position.z, 0.)", "uDeep")}
}`;

const SOLID = (edge, rich) => /* glsl */ `
${AIR}
varying vec3 vPos, vN; varying vec2 vUv2; varying vec3 vMat; varying vec3 vBake; flat varying vec3 vSkin; flat varying float vKind, vSeed;
uniform vec4 uFront, uLampAt[${LAMPS}], uFeet[${FEET}]; uniform vec2 uLampSize[${LAMPS}];
uniform vec3 uEye, uFace, uRay, uShopSky, uShopLamp; uniform float uDeep, uHigh, uKind, uPower, uShow, uSunny, uPass, uOpen, uGain;
uniform sampler2D uPrint;
${WINDOW(edge)}
${SKINS}
vec3 roomAt(vec3 p, vec3 r) { // 거울에 비친 방: 상자 모양의 방에서 r 쪽에 있는 면의 빛깔
  vec3 a = (vec3(-.1, 0., -uDeep) - p) / r, b = (vec3(uFront.x + .1, uHigh, 0.) - p) / r, m = max(a, b); float t = min(m.x, min(m.y, m.z)); vec3 q = p + r * t;
  vec3 lamp = uShopLamp * uPower, c = (t == m.y ? (r.y > 0. ? vec3(.62) + .9 * step(abs(fract(q.z / 1.3) - .5), .09) : vec3(.24, .2, .16)) : mix(vec3(.3, .27, .24), vec3(.52, .5, .47), smoothstep(.02, .14, q.y)) * mix(.7, 1.05, smoothstep(-uDeep, 0., q.z)) + (t == m.x ? .3 * step(abs(fract(q.z / 1.5) - .5), .24) * step(abs(q.y - 1.41), .58) : 0.)) * (lamp * .5 + uShopSky * .14);
  if (t == m.z && r.z > 0. && q.x > 0. && q.x < uFront.x && q.y < uFront.y) c = uHorizon * mix(.35, .75, smoothstep(.5, 2.4, q.y)) * (1. - .75 * uNight) + uNight * vec3(.05, .04, .03);
  for (int i = 0; i < ${FEET}; i++) { // 거울 앞의 사람들: 몸과 머리의 윤곽
    vec2 o = uFeet[i].xy - p.xz; float far = dot(o, r.xz) / max(dot(r.xz, r.xz), 1e-4), y = p.y + r.y * far, top = uFeet[i].w, side = length(o - r.xz * far); if (uFeet[i].z < .5 || far < .05 || far > t) continue;
    if (length(vec2(side * 1.3, y - top + .125)) < .125) { t = far; c = (y > top - .09 || r.z * o.y < 0. ? vec3(.03, .025, .02) : vec3(.46, .30, .22)) * (lamp * .8 + uShopSky * .2); }
    else if (y < top - .25 && y > top - .95 && side < .2 - .1 * smoothstep(top - .36, top - .25, y)) { t = far; c = mix(vec3(.05, .07, .13), vec3(.10, .10, .11), step(1.5, top)) * (lamp * .8 + uShopSky * .2); }
  }
  return c;
}
void main() {
  int shop = int(uKind + .5); float mall = step(.9999, uFront.z), own_ = uFront.z - mall; vec2 g;
  float seen = 1.;
  if (uPass < .5) { if (vPos.z > -.0195) discard; seen = seenThrough(shop, uEye, vPos, uFront.xy, own_, mall, g); if (uOpen > .5 && atGate(g, mall)) discard; sift(seen, uShow); } else if (abs(vPos.z + .0197) < .0001) discard;
  vec3 N = normalize(vN), V = normalize(uEye - vPos), albedo = vSkin; int kind = int(vKind + .5); float gloss = vMat.x, size = max(vMat.z * 255. / 20., .05), metal = 0., emit = vMat.y, rough = 1. - gloss;
  if (kind == 15 && uPass > .5 && uPass < 1.5) sift(1., smoothstep(.45, 1., distance(uEye, vPos))); // 눈앞을 가리는 잎은 걷힌다
  bool behind = dot(N, V) < 0.; if (behind) N = -N; // 인쇄물의 뒷면은 비어 있다
  vec2 q = vUv2, px = max(fwidth(q), vec2(1e-5));
  if (kind == 23) albedo *= behind ? vec3(.62) : texture2D(uPrint, q).rgb; else skinned(kind, q, px, size, vSeed, N, albedo, gloss, metal);

  float sky = vBake.x * vBake.x * ${SKY.toFixed(2)}, lamp = vBake.y * vBake.y * ${LAMP.toFixed(2)}, ao = vBake.z;
  vec3 lit = uShopLamp * uPower, light = uShopSky * sky + lit * lamp;
  if (uSunny > .01 && uRay.z > .03) { // 유리로 든 햇빛
    float face = dot(N, uRay); vec2 s = vPos.xy - uRay.xy * (vPos.z / uRay.z);
    if (face > .01 && s.x > 0. && s.x < uFront.x && s.y > .1 && s.y < uFront.y - .06) { float e = .012 - vPos.z * .02; ${rich ? "frontAt(shop, s, uFront.xy, own_, mall, e, 0.); float in_ = clamp(1. - framed - below, 0., 1.) * (1. - paperAt(shop, s, own_));" : "float in_ = 1.;"} light += uSunColor * (face * in_ * uSunny * .3 * mix(.6, 1., ao)); }
  }
  if (N.y > .9 && vPos.y < .05) { float dark = 0.; for (int i = 0; i < ${FEET}; i++) { vec2 o = vPos.xz - uFeet[i].xy; dark = max(dark, uFeet[i].z * exp(-dot(o, o) * 11.)); } light *= 1. - .5 * dark; } // 발밑의 그늘
  if (N.y < -.7) light *= 1.25;
  vec3 R = reflect(-V, N), c = albedo * light; float NV = max(dot(N, V), 0.), rim = mix(.045, 1., pow(1. - NV, 5.)) * gloss;
  if (kind == 8) c = roomAt(vPos, R) * .86;
  else if (rim > .004 || metal > .5) {
    vec3 spec = light * mix(.45, .8, .5 + .5 * R.y); float blur = .01 + rough * .2;
    ${rich ? `if (R.y > .03) for (int i = 0; i < ${LAMPS}; i++) { vec4 l = uLampAt[i]; if (l.w < .01) break; float t = (l.y - vPos.y) / R.y; if (t < 0.) continue; vec2 o = abs(vPos.xz + R.xz * t - l.xz) - uLampSize[i] * .5; float e = .01 + blur * (.3 + t); spec += lit * 2.4 * smoothstep(e, -e, max(o.x, o.y)) * mix(1., .3, rough); }` : ""}
    if (R.z > .02) { vec2 s = vPos.xy - R.xy * (vPos.z / R.z), o = max(-s, s - uFront.xy); float e = .05 + blur * (1. - vPos.z); spec = mix(spec, uHorizon * mix(.22, .6, smoothstep(.0, 2.2, s.y)) * (1. - .8 * uNight), smoothstep(e, -e, max(o.x, o.y))); } // 바닥에 비친 길 쪽의 빛
    if (metal > .5) c = albedo * (light * .35 + spec * .9); else c += spec * min(rim, .75);
  }
  if (emit > 0.) c = mix(c, albedo * (light + lit * 2.1 * emit), mix(.3, 1., smoothstep(.05, .5, uPower)));
  c += flashLight() * albedo * .5;
  gl_FragColor = vec4(uPass > .5 ? c * uGain : airOver(overGlass(c, uFace, g.y, uSunny)), seen);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(gl_FragCoord.xy) - .5) / 220.;
}`;

// 가게 안의 사람: 몸은 거리의 시민과 같고(tour-body.js), 빛과 깊이만 방에 맞춘다
const OWN = `vec4 at_ = own(12), way_ = own(13), how_ = own(14);`, INTO = (v) => `vec3(dot(${v}, vec3(way_.x, 0., -way_.y)), (${v}).y, dot(${v}, vec3(way_.y, 0., way_.x)))`;
const PERSON = (edge) => ({
  head: `uniform vec3 uShopSky, uShopLamp; uniform float uInGain, uPass; ${WINDOW(edge)} vec2 crossed; float seen_ = 0.;`,
  vertex: "uniform float uPass;", // 0 거리에서 본 가게들, 1 들어선 가게의 안, 2 그 안에서 내다본 거리
  place: `if (uPass > .5 && (uPass < 1.5) != (own(12).w > 1.5)) gl_Position = vec4(2., 2., 2., 1.); else if (uPass < .5 || uPass > 1.5) { ${OWN} vec3 rel = vAt - at_.xyz, eye = cameraPosition - at_.xyz; ${NEARER(`${INTO("eye")}.z`, `max(-${INTO("rel")}.z, 0.)`, "how_.z")} }`,
  color: `{ ${OWN} vec3 rel = vAt - at_.xyz, eye = cameraPosition - at_.xyz; float mall = step(.9999, how_.x); if (uPass > .5 && uPass < 1.5) { seen_ = 1.; sift(1., at_.w - 2.); } else { seen_ = seenThrough(int(how_.y + .5), ${INTO("eye")}, ${INTO("rel")}, way_.zw, how_.x - mall, mall, crossed); if (at_.w > 1.5 && atGate(crossed, mall)) discard; sift(seen_, at_.w); } }`,
  light: /* glsl */ `{ ${OWN} vec3 face = vec3(way_.y, 0., way_.x), n = normalize((vec4(normal, 0.) * viewMatrix).xyz), v = normalize(cameraPosition - vAt), P = ${INTO("vAt - at_.xyz")};
    float up = n.y * .5 + .5, front = max(dot(n, face), 0.), dim = mix(.72, 1., smoothstep(.1, .55, vShine)), rim = pow(1. - max(dot(n, v), 0.), 3.) * (1. - still);
    vec3 lamp = uShopLamp * how_.w * (mix(.26, .74, smoothstep(.15, .95, up)) + .2 * front), sky = uShopSky * exp(P.z * .55) * (.05 + .3 * front);
    outgoingLight = diffuseColor.rgb * (lamp + sky) * dim * mix(vec3(1.), vec3(1.07, .98, .95), flesh) + (diffuseColor.rgb * .8 + .02) * rim * (lamp * .35 + sky * .3);
    if (gloss > 1. || hairy > .5) outgoingLight += lamp * .07 * smoothstep(.86, .97, dot(n, normalize(v + vec3(0., 1.4, 0.)))) * (hairy > .5 ? diffuseColor.rgb * 3. + .02 : vec3(1.));
    if (uPass > .5 && uPass < 1.5) outgoingLight *= uInGain; else outgoingLight = overGlass(outgoingLight, face, crossed.y, 0.); diffuseColor.a = seen_; }`,
});

// 셰이더의 hash와 같은 셈. 문을 닫은 가게인지 화면과 같이 안다
const f = Math.fround, part = (v) => v - Math.floor(v);
function hash(x, y) { let a = part(f(x * 0.1031)), b = part(f(y * 0.1031)), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return part((a + b) * c); }
const isOpen = (kind, seed) => kind === 10 || hash(seed, 5) <= mix(1, 0.2 + air.uLit.value * 1.15, air.uNight.value);

const FACE = { position: 3, normal: 4, uv: 2, look: 4, mat: 4, bake: 4 }, NAME = { look: "aLook", mat: "aMat", bake: "aBake" };
function geometryOf(g) {
  const out = new BufferGeometry();
  for (const [k, n] of Object.entries(FACE)) out.setAttribute(NAME[k] || k, new BufferAttribute(g[k], n, k !== "position" && k !== "uv"));
  out.setIndex(new BufferAttribute(g.index, 1)); out.computeBoundingSphere();
  for (const a of [...Object.values(out.attributes), out.index]) a.onUpload(function () { this.array = null; }); // 그래픽 카드로 넘긴 원본은 버린다
  return out;
}

// ── 직원과 손님 ─────────────────────────────────────────────
// 하는 일(act)마다의 옷과 몸짓. 자리는 tour-shop.js가 정한다

const STAFF = { stylist: ["stylist", "stylist", "barber"], clerk: ["stylist", "clerk"], till: ["clerk", "cashier"], type: ["agent", "broker"], call: ["agent", "broker"], explain: ["broker", "agent"], order: ["baker", "barista"], barista: ["barista", "baker"], cook: ["cook", "matron", "cook"], serve: ["waitress", "waiter"], dispense: ["druggist", "pharmacist"] };
const COLD = ["coated", "casual", "trench", "driver", "padded", "bundled", "office"], WARM = ["casual", "lady", "campus", "office", "driver", "summer", "sporty"], SEATED = ["casual", "driver", "office", "sporty", "summer"], LAP = ["casual", "driver", "sporty"];
const VEST = new Set(["till"]), HELD = { wait: "phone", sip: "cup", serve: "phone" };

function lookOf(who, seed, hue, month, turn) { // turn: 한 가게에 같은 차림이 거듭되지 않게 차례로 고른다
  const list = STAFF[who.act] || (who.act === "trim" ? LAP : who.seat ? (month > 10 || month < 4 ? [...SEATED, "bundled", "padded"] : SEATED) : month > 10 || month < 4 ? COLD : WARM);
  const look = dressed(list[turn % list.length], part(seed * 613.7), { hold: HELD[who.act] || "", stoop: 0, ...(VEST.has(who.act) ? { top: hue } : who.apron ? { extra: who.apron } : {}) });
  const parts = look.parts.filter((p) => !p.endsWith(".shades")); // 방 안에서는 선글라스를 벗는다
  return parts.length === look.parts.length ? look : { ...look, parts, key: parts.join(" ") };
}

// 세상의 한 점을 그 사람이 본 자리 [왼쪽, 위, 앞]으로
function from(p, [x, y, h]) { const s = Math.sin(p.face), c = Math.cos(p.face), dx = x - p.x, dy = y - p.y, k = 1 / p.look.size; return [(dy * s - dx * c) * k, (h - p.h) * k, (dx * s + dy * c) * k]; }
const wave = (t, a, b = 0) => Math.sin(t * a + b), beat = (t, long, on) => { const u = part(t / long); return u < on ? Math.sin((u / on) * Math.PI) : 0; }; // long초마다 한 번, 그 가운데 on만큼 하는 몸짓

function sitDown(p, { floor = 0, ahead = 0.42, wide = 0.12, lean = -0.12 } = {}) {
  const k = 1 / p.look.size, h = (p.seat + 0.1) * k;
  p.sit = { k: 1, hip: [0, h, -0.06], tilt: [lean, 0], feet: [1, -1].map((s) => ({ x: s * wide, y: (floor + 0.09) * k, z: ahead, yaw: s * 0.14, pitch: 0, toe: 0 })) };
  p.lap = h + 0.13;
}
const lap = (p, s, more = 0) => ({ at: [s * 0.11, p.lap + more, 0.24], want: 1, pole: [0.75, -0.8, -0.5] });

const ACTS = {
  stylist(p, t) { // 두 손이 손님의 머리 둘레를 옮겨 다니고, 가위를 든 손이 잘게 움직인다
    const [x, y, z] = from(p, p.focus), snip = beat(t, 1.5, 0.75) * wave(t, 17), slide = wave(t, 0.33) * 0.07, up = 0.05 * wave(t, 0.21, 1), near = Math.min(z - 0.08, 0.4);
    p.hands = [{ at: [x + 0.1 + slide, y + 0.03 + up, near + 0.03], want: 1, pole: [1, -0.5, -0.2] }, { at: [x - 0.07 + slide + 0.008 * snip, y + 0.06 + up, near - 0.02 + 0.012 * snip], want: 1, pole: [1, -0.5, -0.2] }];
    p.nod = [0.36 + 0.04 * wave(t, 0.5), -slide * 1.2]; p.twist = [0, slide * 0.7, 0.1];
  },
  trim(p, t) { sitDown(p, { floor: 0.19, ahead: 0.44, wide: 0.1 }); p.hands = [1, -1].map((s) => ({ at: [s * 0.08, p.lap + 0.03, 0.2], want: 1, pole: [0.5, -1, -0.4] })); p.nod = [0.1 + 0.03 * wave(t, 0.4), 0.02 * wave(t, 0.23)]; },
  wait(p, t) { sitDown(p); p.hands = [lap(p, 1), { at: [-0.07, p.lap + 0.2, 0.3], want: 1, pole: [0.5, -1, -0.1] }]; p.nod = [0.2 + 0.03 * wave(t, 0.3), 0]; },
  clerk(p, t) { const [x, y, z] = from(p, p.focus), near = Math.min(z, 0.42); p.hands = [1, -1].map((s) => ({ at: [x + s * 0.13, y + 0.012 * Math.max(0, wave(t, 9 + s, s)), near], want: 1, pole: [0.7, -1, -0.3] })); p.nod = [0.24 - 0.2 * beat(t, 9, 0.35), 0.25 * beat(t, 9, 0.35)]; },
  till(p, t) { // 물건을 집어 찍고 옮긴다. 이따금 손님을 본다
    const [x, y, z] = from(p, p.focus), k = Math.sin(t * 1.3), lift = 0.09 * Math.abs(Math.cos(t * 1.3)), near = Math.min(z, 0.44), rest = beat(t, 11, 0.4);
    p.hands = [{ at: [x + 0.2 + 0.05 * k, y + 0.05, near], want: 1, pole: [0.7, -1, -0.3] }, { at: [x - 0.02 - 0.15 * k, y + 0.05 + lift, near], want: 1, pole: [0.7, -1, -0.3] }]; p.nod = [0.26 - 0.24 * rest, -0.1 * k * (1 - rest)];
  },
  pay(p, t) { const [x, y, z] = from(p, p.focus), k = beat(t, 6.5, 0.45); p.hands = [null, k > 0.01 ? { at: [x - 0.04, y + 0.04, Math.min(z, 0.5)], want: Math.min(1, k * 1.6), pole: [0.6, -1, -0.2] } : null]; p.nod = [0.16 * k, 0.05 * wave(t, 0.4)]; },
  eat(p, t) { // 높은 의자에서는 발을 가로대에 얹는다. 떠서 입으로 나르고, 이따금 앞을 본다
    sitDown(p, p.seat > 0.6 ? { floor: 0.27, ahead: 0.27, wide: 0.13, lean: 0.06 } : { ahead: 0.36, wide: 0.13, lean: 0.05 });
    const [x, y, z] = from(p, p.focus), bite = beat(t, 4.6, 0.42), near = Math.min(z, 0.44), up = beat(t, 17, 0.3) * (1 - bite);
    p.hands = [{ at: [x + 0.09, y - 0.03, near], want: 1, pole: [0.8, -1, -0.2] }, { at: [mix(x - 0.05, -0.03, bite), mix(y + 0.04, p.sit.hip[1] + 0.6, bite), mix(near, 0.2, bite)], want: 1, pole: [0.8, -1, -0.2] }]; p.nod = [0.34 - 0.12 * bite - 0.26 * up, 0.12 * up * wave(t, 0.9)];
  },
  talk(p, t) { // 마주 앉은 사람에게 손짓하며 말한다
    sitDown(p, { ahead: 0.34, lean: 0.04 }); const say = beat(t, 6.3, 0.62), h = 0.8 / p.look.size;
    p.hands = [{ at: [0.15 + 0.05 * say * wave(t, 1.9), h + 0.17 * say * (0.6 + 0.4 * wave(t, 2.9)), 0.36], want: 1, pole: [0.8, -1, -0.2] }, { at: [-0.13, h + 0.01 + 0.07 * say * Math.max(0, wave(t, 2.3, 1)), 0.38], want: 1, pole: [0.8, -1, -0.2] }]; p.nod = [0.05 + 0.07 * wave(t, 2.2) * say, 0.12 * wave(t, 0.43)];
  },
  sip(p, t) { // 잔을 들고 있다가 이따금 마신다
    sitDown(p, { ahead: 0.36 }); const h = 0.84 / p.look.size, k = beat(t, 8.5, 0.34);
    p.hands = [{ at: [0.12, h - 0.03, 0.34], want: 1, pole: [0.8, -1, -0.2] }, { at: [mix(-0.12, -0.035, k), mix(h + 0.03, p.sit.hip[1] + 0.56, k), mix(0.35, 0.19, k)], want: 1, pole: [0.8, -1, -0.2] }]; p.nod = [0.1 - 0.14 * k, 0.16 * wave(t, 0.31) * (1 - k)];
  },
  laptop(p, t) { ACTS.type(p, t); p.nod[0] += 0.16; },
  grill(p, t) { // 집게로 불판의 고기를 뒤집는다
    sitDown(p, { ahead: 0.3, wide: 0.17, lean: 0.12 }); const [x, y, z] = from(p, p.focus), near = Math.min(z, 0.47), flip = beat(t, 2.6, 0.4);
    p.hands = [{ at: [x + 0.17, y - 0.03, Math.min(near, 0.36)], want: 1, pole: [0.8, -1, -0.2] }, { at: [x - 0.03 + 0.07 * wave(t, 0.8), y + 0.09 + 0.05 * flip, near + 0.03 * wave(t, 1.1)], want: 1, pole: [0.8, -1, -0.1] }]; p.nod = [0.36 - 0.2 * beat(t, 14, 0.3), 0.05 * wave(t, 0.8)];
  },
  cook(p, t) { // 한 손은 손잡이를 쥐고 한 손은 젓는다
    const [x, y, z] = from(p, p.focus), near = Math.min(z, 0.44), toss = beat(t, 7.2, 0.18);
    p.hands = [{ at: [x + 0.17, y + 0.01 + 0.05 * toss, near - 0.03], want: 1, pole: [0.8, -1, -0.3] }, { at: [x - 0.03 + 0.05 * wave(t, 3.4), y + 0.07, near + 0.04 * wave(t, 3.4, 1.57)], want: 1, pole: [0.8, -1, -0.2] }]; p.nod = [0.36 - 0.24 * beat(t, 12, 0.25), 0.2 * beat(t, 12, 0.25)]; p.twist = [0, 0.05 * wave(t, 1.7), 0.06];
  },
  barista(p, t) { // 기계에서 내리고, 잔을 옮긴다
    const [x, y, z] = from(p, p.focus), near = Math.min(z, 0.42), go = wave(t, 0.55), press = beat(t, 5.4, 0.5);
    p.hands = [{ at: [x + 0.13 - 0.05 * go, y - 0.06, near], want: 1, pole: [0.8, -1, -0.3] }, { at: [x - 0.12 + 0.1 * go, y - 0.02 + 0.07 * press, near + 0.02], want: 1, pole: [0.8, -1, -0.3] }]; p.nod = [0.32 - 0.1 * press, -0.12 * go];
  },
  order(p, t) { ACTS.clerk(p, t); },
  dispense(p, t) { ACTS.till(p, t); },
  type(p, t) { sitDown(p, { lean: -0.05 }); const h = 0.8 / p.look.size, busy = 1 - beat(t, 13, 0.3); p.hands = [1, -1].map((s) => ({ at: [s * 0.12 + 0.01 * wave(t, 3, s), h + 0.012 * busy * Math.max(0, wave(t, 11 + s * 2, s)), 0.4], want: 1, pole: [0.8, -1, -0.3] })); p.nod = [0.14 * busy, 0.3 * (1 - busy)]; },
  call(p, t) { sitDown(p, { lean: -0.16 }); const h = p.sit.hip[1] + 0.67; p.hands = [{ at: [0.14, 0.8 / p.look.size, 0.36], want: 1, pole: [0.8, -1, -0.3] }, { at: [-0.115, h, 0.045], want: 1, pole: [1, -0.7, 0.3] }]; p.nod = [0.04 + 0.05 * wave(t, 1.1) * beat(t, 5, 0.6), 0.22 * wave(t, 0.27)]; },
  explain(p, t) { sitDown(p, { lean: 0.02 }); const talk = beat(t, 5.2, 0.7), h = 0.8 / p.look.size; p.hands = [{ at: [0.17 + 0.05 * talk * wave(t, 2.1), h + 0.16 * talk * (0.6 + 0.4 * wave(t, 2.7)), 0.4], want: 1, pole: [0.8, -1, -0.2] }, { at: [-0.1 + 0.06 * wave(t, 0.6), h + 0.01, 0.44], want: 1, pole: [0.8, -1, -0.2] }]; p.nod = [0.2 - 0.18 * talk, 0.1 * wave(t, 0.5)]; },
  listen(p, t) { sitDown(p); p.hands = [lap(p, 1, 0.01), lap(p, -1)]; p.nod = [0.05 + 0.09 * Math.max(0, wave(t, 2.4)) * beat(t, 6, 0.35), 0.08 * wave(t, 0.37)]; },
  browse(p, t, dt) { // 선반 사이를 거닐고, 멈춰 서서 물건을 살핀다
    const [x, y, fx, fy] = p.path[p.leg], dx = x - p.x, dy = y - p.y, far = Math.hypot(dx, dy);
    if (far > 0.06 && !p.pause) { const v = p.speed = drift(p.speed, p.held ? 0 : Math.min(0.85, 0.25 + far), p.held ? 9 : 3, dt), go = Math.min(far, v * dt); p.x += (dx / far) * go; p.y += (dy / far) * go; p.goal = Math.atan2(dx, dy); p.hands = null; p.nod = [0.08, 0.25 * wave(t, 0.7)]; }
    else {
      if (!p.pause) p.pause = 5 + 7 * p.luck[0];
      p.speed = drift(p.speed, 0, 6, dt); p.goal = Math.atan2(fx - x, fy - y); p.pause = Math.max(0, p.pause - dt); const pick = beat(t, 5.5, 0.5);
      p.hands = [null, pick > 0.02 ? { at: [-0.16, 1.12 + 0.12 * wave(t, 0.23), 0.42], want: Math.min(1, pick * 1.5), pole: [0.6, -1, -0.1] } : null]; p.nod = [0.14 + 0.12 * wave(t, 0.31), 0.2 * wave(t, 0.19)];
      if (!p.pause) p.leg = (p.leg + 1) % p.path.length;
    }
    const turn = Math.atan2(Math.sin(p.goal - p.face), Math.cos(p.goal - p.face)); p.face += turn * (1 - Math.exp(-5 * dt)); p.turn = Math.PI - p.face; p.step += stride(p.speed) * dt;
  },
  serve(p, t, dt) { // 통로를 오가고, 멈춰 서면 손에 든 단말기에 주문을 적는다
    ACTS.browse(p, t, dt); const k = p.pause > 0 ? 1 : 0, tap = 0.012 * Math.max(0, wave(t, 7)) * k;
    p.hands = k ? [{ at: [0.03 + 0.02 * wave(t, 1.3), 1.17 - tap, 0.31], want: 1, pole: [0.8, -1, -0.3] }, { at: [-0.075, 1.13, 0.29], want: 1, pole: [0.8, -1, -0.3] }] : [null, { at: [-0.17, 1.05, 0.24], want: 0.9, pole: [0.8, -1, -0.3] }]; if (k) p.nod = [0.3 - 0.26 * beat(t, 6, 0.4), 0.1 * wave(t, 0.6)];
  },
};

// ── 가게 한 곳 ──────────────────────────────────────────────

class Shop {
  constructor(shops, one, out) {
    const { at: [x, y], way: [ux, uy], base, wide, high, kind, seed, mall } = one, n = [uy, -ux], both = Math.fround(seed + (mall ? 1 : 0));
    const mid = (out.door[0] + out.door[1]) / 2; // door: 문의 가운데, held: 들어갈 채비를 한 가게(tour-shop-door.js)
    Object.assign(this, { one, n, out, show: 0, h: base + 0.04, deep: out.deep, dim: out.dim, door: [x + ux * mid, y + uy * mid], held: false, mid: [x + (ux * wide) / 2, y + (uy * wide) / 2], power: 0, sunny: 0 });
    const vec = (list, make) => Array.from({ length: list }, make);
    this.uniforms = {
      ...air, ...shops.shared, uFront: { value: new Vector4(wide, high, both, kind) }, uKind: { value: kind }, uDeep: { value: out.deep }, uHigh: { value: out.high }, uFace: { value: new Vector3(uy, 0, ux) }, uEye: { value: new Vector3(0, 0, 9) }, uRay: { value: new Vector3() }, uPower: { value: 0 }, uShow: { value: 0 }, uSunny: { value: 0 }, uOpen: { value: 0 }, uGain: shops.shared.uInGain,
      uFeet: { value: vec(FEET, () => new Vector4()) }, uLampAt: { value: vec(LAMPS, (_, i) => { const l = out.lamps[i]; return l ? new Vector4(l[0], l[2], -l[1], 1) : new Vector4(); }) }, uLampSize: { value: vec(LAMPS, (_, i) => new Vector2(...(out.lamps[i]?.slice(3) || [0, 0]))) },
    };
    this.mesh = new Mesh(geometryOf(out.solid), new ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERTEX, fragmentShader: SOLID(tier.smooth ? ".02" : ".5", tier.level > 1), alphaToCoverage: tier.smooth, side: 2 }));
    out.solid = null; this.mesh.position.set(x, this.h, -y); this.mesh.rotation.y = Math.atan2(uy, ux); this.mesh.renderOrder = -2;
    this.room = new Float32Array([x, this.h, -y, 0, ux, uy, wide, high, both, kind, out.deep, 0]);
    this.folk = out.folk.map((w, i) => this.stand(w, i, shops.month));
  }

  stand({ act, x, y, h, face: [fx, fy], focus, seat, path, apron }, i, month) {
    const { one: { at, way: [ux, uy], seed, hues }, n } = this, put = (a, b) => [at[0] + ux * a - n[0] * b, at[1] + uy * a - n[1] * b], [px, py] = put(x, y), face = Math.atan2(ux * fx - n[0] * fy, uy * fx - n[1] * fy), luck = part(seed * 97.3 + i * 0.377);
    const vivid = hues.filter(Boolean).sort((a, b) => spread(b) - spread(a))[0], look = lookOf({ act, seat, apron }, luck, vivid && spread(vivid) > 40 ? vivid : "#2C7A5B", month, Math.floor(seed * 7919) + i);
    return { act, x: px, y: py, h: this.h + h, face, goal: face, turn: Math.PI - face, step: luck * 6, speed: 0, still: luck * 30, luck: [luck, part(luck * 7.1), part(luck * 13.7), part(luck * 3.3) * 0.5], look, seat, focus: focus && [...put(focus[0], focus[1]), this.h + focus[2]], path: path?.map(([a, b, c, d]) => [...put(a, b), ...put(c, d)]), leg: 0, room: this.room };
  }

  eye(eye) { const { one: { at: [x, y], way: [ux, uy] }, n } = this, dx = eye.x - x, dy = eye.y - y; return [dx * ux + dy * uy, eye.h - this.h, dx * n[0] + dy * n[1]]; }
  dispose(kept) { this.mesh.geometry.dispose(); if (this.mesh.material !== kept) this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}
const near = (p, room, eye, from) => { const own = (p.own ||= new Float32Array(room.length)); own.set(room); // 들어선 가게에서는 눈에 바짝 붙은 사람을 걷어 낸다
  own[3] = 2 + hold((Math.hypot(p.x - eye.x, p.y - eye.y) - from) / 0.16, 0, 1); return own; };
const spread = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v); };

// ── 어느 가게를 지을지 ──────────────────────────────────────

export class Shops {
  constructor(tour) {
    Object.assign(this, { tour, all: new Map(), clock: 0, looked: 0, since: 0, making: null, group: new Group(), late: new Map() });
    this.month = tour.date?.[1] || new Date().getMonth() + 1;
    this.shared = { uShopSky: { value: new Color() }, uShopLamp: { value: new Color() }, uPrint: { value: null }, uPass: { value: 0 }, uInGain: { value: 1 } };
    this.people = new People(CROWD[tier.level], tour.clothes, { people: tour.people, uniforms: this.shared, order: -3, ...PERSON(tier.smooth ? ".02" : ".5") });
    this.people.material.alphaToCoverage = tier.smooth;
    this.group.add(this.people.bodies); tour.scene.add(this.group);
  }

  // 눈 가까이의, 유리 앞쪽에서 보이는 가게들. 가깝고 화면에 드는 것부터
  near() {
    const { eye, stream, footing } = this.tour, reach = REACH[tier.level], list = [], ax = Math.sin(eye.heading), ay = Math.cos(eye.heading);
    for (const p of stream.near.values()) for (const one of p.out.shops || []) {
      const [ux, uy] = one.way, mx = one.at[0] + (ux * one.wide) / 2, my = one.at[1] + (uy * one.wide) / 2, dx = mx - eye.x, dy = my - eye.y, far = Math.hypot(dx, dy);
      if (far > reach * 1.2) continue;
      const out = -dx * uy + dy * ux, ahead = dx * ax + dy * ay, kept = this.all.has(one); // out: 유리 앞으로 나온 거리
      if (out < 0.3 || (!kept && (far > reach || out < far * 0.12)) || !isOpen(one.kind, one.seed)) continue;
      list.push({ one, mx, my, far, kept, rank: far * (ahead < -one.wide / 2 - 1 ? 2.2 : 1) - (kept ? 2.5 : 0) });
    }
    list.sort((a, b) => a.rank - b.rank);
    const most = MOST[tier.level], found = [];
    for (const s of list.slice(0, most * 2 + 4)) {
      if (found.length === most) break;
      const { one: { base, way: [ux, uy], wide } } = s, sees = (k) => { const x = s.mx + ux * wide * k + uy * 0.4, y = s.my + uy * wide * k - ux * 0.4; return footing.clear(eye.x, eye.y, eye.h, x, y, base + 1.6) === 1; };
      if (s.far < 5 || sees(0) || sees(0.4) || sees(-0.4)) found.push(s);
    }
    return found;
  }

  // 걸어 들어갈 수 있는, 코앞의 가게 문들. tour-inside.js가 아파트의 공동현관과 같이 살핀다
  doors({ x, y }) {
    const list = [], { ground } = this.tour;
    for (const s of this.all.values()) {
      const [ax, ay] = s.door, far = Math.hypot(ax - x, ay - y); if (!s.ready || s.show < 1 || far > (s.held ? 6 : 3.4)) continue;
      if (Math.abs(ground.at(ax + s.n[0] * 0.6, ay + s.n[1] * 0.6) - s.h) < STEP) list.push({ at: s.door, n: s.n, h: s.h, far, id: `shop${s.one.at.map((v) => v.toFixed(1))}`, shop: s, open: (Space) => enter(Space, this, s) });
    }
    return list;
  }

  tick(dt) {
    const { tour } = this, { eye, stream, me } = tour, inner = tour.inside?.now?.shop; // inner: 지금 들어와 있는 가게
    this.clock += dt;
    if (this.clock > this.looked) {
      this.looked = this.clock + 0.3;
      const above = eye.h - tour.ground.at(eye.x, eye.y), idle = tour.mode === "fly" || (tour.inside?.now && !inner), want = inner ? [...this.all.values()] : above < HIGH && !idle ? this.near() : [], wanted = new Set(want.map((s) => s.one)), pace = tour.mode === "walk" ? me.speed || 0 : 0;
      for (const [one, s] of this.all) { s.wanted = s.held || wanted.has(one); if (!s.wanted && s.show < 0.02) { s.dispose(this.kept); this.all.delete(one); } }
      const next = pace < FAST && this.all.size < MOST[tier.level] + 1 && want.find((s) => !this.all.has(s.one) && (this.late.get(s.one) || 0) < this.clock);
      if (!next) this.since = this.clock;
      if (next && !this.making && ((!stream.making && !stream.tray.length) || (next.far < 14 && this.clock - this.since > 1.5))) { // 동네를 짓는 일이 먼저다. 코앞의 가게만 그 사이에 끼어든다
        this.making = this.build(next.one).catch((e) => { this.late.set(next.one, this.clock + 20); console.warn("가게 안을 짓지 못했다", e); }).finally(() => { this.making = null; });
      }
      const list = [...this.all.values()], s = list[(this.turn = ((this.turn || 0) + 1) % Math.max(1, list.length))], sun = air.uSun.value; // 해가 드는지는 한 번에 한 곳씩 살핀다
      if (s) { const x = s.mid[0] + s.n[0] * 0.5, y = s.mid[1] + s.n[1] * 0.5, h = s.h + 1.3; s.sunny = sun.y > 0.03 && sun.x * s.n[0] - sun.z * s.n[1] > 0.02 && tour.footing.clear(x, y, h, x + sun.x * 150, y - sun.z * 150, h + sun.y * 150) === 1 ? 1 - air.uWet.value : 0; }
    }
    if (!this.all.size) return;
    // 빛: 낮에는 길에서 드는 하늘빛이 세고, 밤에는 가게의 등이 밝다
    const night = air.uNight.value, hor = air.uHorizon.value, grey = hor.r * 0.3 + hor.g * 0.5 + hor.b * 0.2, sky = this.shared.uShopSky.value.setRGB(mix(hor.r, grey, 0.6), mix(hor.g, grey, 0.6), mix(hor.b, grey, 0.6)).multiplyScalar(2.5 * (1 - 0.93 * night)); // 유리와 바닥과 벽을 거치며 푸른 기가 옅어진다
    sky.r += 0.02 * night; sky.g += 0.02 * night; sky.b += 0.03 * night;
    this.shared.uShopLamp.value.setRGB(1, 0.9, 0.74).multiplyScalar(mix(0.8, 1.0, night));
    for (const s of this.all.values()) {
      s.show = hold(s.show + (s.wanted !== false && s.ready ? dt / 0.45 : -dt / 0.3), 0, 1); s.power = s.one.kind === 10 ? 1.2 : 1;
      for (const p of s.folk) { p.still += dt; if (s.seen || p.path) { if (s === inner) meet(p, me, dt); ACTS[p.act](p, p.still, dt); if (p.heed > 0.01) p.nod = [mix(p.nod[0], 0.04, p.heed), mix(p.nod[1], p.gaze, p.heed)]; } }
    }
  }

  async build(one) {
    const { stream } = this.tour;
    if (!this.shared.uPrint.value) {
      const { data, wide, high } = await stream.call("prints", { part: tier.level > 1 ? 1 : 2 }), t = new DataTexture(data, wide, high);
      Object.assign(t, { colorSpace: SRGBColorSpace, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true }); await new Promise((done) => stream.tray.push(...slices(this.tour.renderer, t), done)); // 큰 그림은 여러 화면에 나눠 올린다
      this.shared.uPrint.value = t; if (!this.tour.scene) return;
    }
    const { label, wide, high, kind, seed, mall, hues } = one, out = await stream.call("shop", { one: { label, wide, high, kind, seed, mall, hues } });
    if (!this.tour.scene) return;
    const s = new Shop(this, one, out); s.mesh.visible = false; this.all.set(one, s); this.group.add(s.mesh);
    if (!this.warm) { // 첫 가게는 셰이더가 다 지어진 뒤에 보인다. 그동안은 앞면의 어림이 그대로 보인다
      this.group.add(...this.warmers()); const trial = s.folk.slice(0, 1).map((p) => { ACTS[p.act](p, 0, 0); return [p, 1, false]; }); s.mesh.visible = true; this.people.draw(trial);
      await this.tour.renderer.compileAsync(this.group, this.tour.camera, this.tour.scene).catch(() => {});
      this.warm = true; this.kept = s.mesh.material; // 첫 가게의 재료는 버리지 않는다. 가게가 모두 치워진 뒤에 셰이더를 다시 짓느라 화면이 멈추지 않게
    }
    s.ready = true;
  }

  // 화면에 그리기 바로 앞. 눈의 자리가 정해진 뒤에 부른다
  paint() {
    if (!this.all.size || !this.warm) { this.group.visible = false; return; }
    this.group.visible = true;
    const { eye, me } = this.tour, inner = this.tour.inside?.now?.shop, ax = Math.sin(eye.heading), ay = Math.cos(eye.heading), sun = air.uSun.value, rows = [];
    this.shared.uPass.value = this.pass = inner ? 2 : 0;
    for (const s of this.all.values()) {
      const u = s.uniforms, [x, y, z] = s.eye(eye), ahead = (s.mid[0] - eye.x) * ax + (s.mid[1] - eye.y) * ay;
      s.mesh.visible = s.show > 0.01 && z > 0.29 && ahead > -s.one.wide / 2 - 0.5 && s !== inner; s.seen = s.mesh.visible || s === inner;
      if (!s.seen) continue;
      u.uEye.value.set(x, y, z); u.uShow.value = s.show; s.room[3] = s.held ? 2 : s.show; u.uOpen.value = s.held ? 1 : 0; u.uPower.value = s.power; s.room[11] = s.power * s.dim; u.uSunny.value = drift(u.uSunny.value, s.sunny, 0.2, 1);
      const [ux, uy] = s.one.way; u.uRay.value.set(sun.x * ux - sun.z * uy, sun.y, sun.x * s.n[0] - sun.z * s.n[1]);
      u.uFeet.value.forEach((v, i) => { const p = i === FEET - 1 && s === inner ? HERO : s.folk[i]; if (!p) { v.z = 0; return; } if (p === HERO) Object.assign(p, { x: me.x, y: me.y, h: me.h }); const dx = p.x - s.one.at[0], dy = p.y - s.one.at[1]; v.set(dx * ux + dy * uy, dx * s.n[0] + dy * s.n[1], p === HERO ? 0.5 : 1, p.h - s.h + (p.seat ? p.seat + 0.86 : 1.7) * p.look.size); }); // 자리와 머리끝의 높이
      for (const p of s.folk) p.room = s.held ? near(p, s.room, eye, this.tour.first ? 0.2 : 0.6) : s.room;
      for (const p of s.folk) rows.push([Math.hypot(p.x - eye.x, p.y - eye.y) - (s === inner ? 50 : 0), p]);
    }
    const zoom = Math.tan((this.tour.camera.fov * Math.PI) / 360) / 0.55;
    this.people.draw(rows.sort((a, b) => a[0] - b[0]).slice(0, CROWD[tier.level]).map(([rank, p], i) => { const far = rank < 0 ? rank + 50 : rank; return [p, far * zoom < 7 && i < (tier.level > 1 ? 4 : 2) ? 0 : far * zoom < 20 ? 1 : 2, false]; }));
  }

  // 문의 유리도 첫 가게와 같이 셰이더를 지어 둔다. 자리와 방향이 있는 도형이어야 들어갈 때의 것과 같은 셰이더가 된다
  warmers() {
    if (!this.pane) { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(9), 3)); g.setAttribute("normal", new BufferAttribute(new Int8Array(12), 4, true)); this.pane = new Mesh(g, paneOf(this.shared)); this.pane.visible = false; }
    return [this.pane];
  }

  dispose() { for (const s of this.all.values()) s.dispose(); this.kept?.dispose(); this.pane?.material.dispose(); this.all.clear(); this.shared.uPrint.value?.dispose(); this.people.bones.dispose(); this.people.material.dispose(); this.people.dark.dispose(); for (const l of this.people.lumps.values()) l.mesh.geometry.dispose(); }
}
