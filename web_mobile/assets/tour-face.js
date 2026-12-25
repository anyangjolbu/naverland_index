// 3D 임장 사람의 머리: 얼굴과 머리카락과 귀의 모양, 그리고 화소마다 그리는 눈썹·눈·코·입.
// 머리카락과 살의 경계는 화소마다 셈해서, 바로 앞에서 봐도 삐죽하지 않다.
import { brick, ease, melt, mold, tube } from "./tour-mold.js?v=20261225songpa";
import { rgb } from "./tour-world.js?v=20261225songpa";

// 큰 덩어리들. 모양을 떠낼 때와 화소에서 경계를 셈할 때 같은 숫자를 쓴다
const SKULL = [0, 1.655, 0.012, 0, 1.64, 0.02, 0.09, 0.088, 0.86, 1.02], JAW = [0, 1.602, 0.034, 0, 1.588, 0.052, 0.056, 0.043, 0.9, 1], NECK = [0, 1.44, 0, 0, 1.58, 0.006, 0.054, 0.05, 1, 1];
const CROWN = [0, 1.682, -0.012, 0, 1.655, -0.03, 0.103, 0.1, 0.94, 1.04], NAPE = [0, 1.63, -0.05, 0, 1.55, -0.052, 0.082, 0.062, 1.08, 0.86], OPEN = [0, 1.6, 0.115, 0.075, 0.108, 0.085, 0.035];

const mirror = (f) => (x, y, z) => f(Math.abs(x), y, z);
const [skull, jaw, neck, crown, nape] = [SKULL, JAW, NECK, CROWN, NAPE].map((t) => tube(...t)), open = brick(...OPEN);
const rough = (x, y, z) => melt(melt(skull(x, y, z), jaw(x, y, z), 0.05), neck(x, y, z), 0.03);
const hair = (x, y, z) => Math.max(melt(crown(x, y, z), nape(x, y, z), 0.05), -open(x, y, z));
const ADD = [ // 살을 붙인다: [모양, 번지는 폭]
  [mirror(tube(0.043, 1.631, 0.057, 0.033, 1.614, 0.064, 0.0275, 0.024)), 0.028], // 광대와 볼
  [tube(0, 1.557, 0.073, 0, 1.561, 0.075, 0.0205, 0.0205, 1.15), 0.03], // 턱끝
  [mirror(tube(0.012, 1.6735, 0.096, 0.044, 1.672, 0.08, 0.01, 0.009)), 0.022], // 눈두덩
];
const NOSE = [[tube(0, 1.658, 0.099, 0, 1.624, 0.114, 0.0062, 0.0092), 0.014], [tube(0, 1.6165, 0.1165, 0, 1.6155, 0.117, 0.0108, 0.0108), 0.01], [mirror(tube(0.0098, 1.6125, 0.1085, 0.0105, 1.613, 0.106, 0.0068, 0.0066)), 0.008], [tube(-0.014, 1.5868, 0.0985, 0.014, 1.5868, 0.0985, 0.0062, 0.0062), 0.012]];
const socket = mirror(tube(0.033, 1.653, 0.118, 0.034, 1.653, 0.118, 0.0195, 0.0195));

function skin(x, y, z) {
  let d = rough(x, y, z);
  if (z < 0.01 || y < 1.5) return d;
  for (const [f, k] of ADD) d = melt(d, f(x, y, z), k);
  d = -melt(-d, socket(x, y, z), 0.02); // 눈 자리는 파낸다
  for (const [f, k] of NOSE) d = melt(d, f(x, y, z), k);
  return d;
}

// 머리의 겉면. trim은 머리가 짧은 사람에게서 머리카락을 살갗 쪽으로 당길 몫, ear는 귀에 붙은 꼭짓점인지
export function headMesh(s) {
  const { at, normal, index } = mold((x, y, z) => Math.min(skin(x, y, z), hair(x, y, z)), [-0.115, 1.42, -0.15], [0.115, 1.8, 0.15], s), n = at.length / 3, trim = new Float32Array(at.length), ear = new Array(n).fill(false);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at.slice(i * 3, i * 3 + 3), far = rough(x, y, z), e = 0.004;
    if (hair(x, y, z) > far || far < 0.004) continue;
    const g = [rough(x + e, y, z) - rough(x - e, y, z), rough(x, y + e, z) - rough(x, y - e, z), rough(x, y, z + e) - rough(x, y, z - e)], l = Math.hypot(...g) || 1, k = -(far - 0.0045) * ease(1.725, 1.665, y) / l;
    trim.set(g.map((v) => v * k), i * 3);
  }
  if (s > 0.02) return { at, normal, index, trim: [...trim], ear };
  // 귀는 따로 떠낸다. 머리가 길면 머리카락에 묻힌다
  const lobe = tube(0.0825, 1.6505, -0.004, 0.0795, 1.626, 0.004, 0.0165, 0.0105, 0.46), hole = tube(0.0925, 1.646, 0.001, 0.089, 1.634, 0.005, 0.0075, 0.006), leaf = mold(mirror((x, y, z) => -melt(-lobe(x, y, z), hole(x, y, z), 0.006)), [-0.1, 1.604, -0.03], [0.1, 1.676, 0.026], Math.min(s, 0.0062));
  return { at: [...at, ...leaf.at], normal: [...normal, ...leaf.normal], index: [...index, ...leaf.index.map((i) => i + n)], trim: [...trim, ...leaf.at.map(() => 0)], ear: [...ear, ...new Array(leaf.at.length / 3).fill(true)] };
}

const f = (v) => v.toFixed(5), glsl = ([ax, ay, az, bx, by, bz, ra, rb, wide, deep]) => `tube(p, vec3(${f(ax)}, ${f(ay)}, ${f(az)}), vec3(${f(bx)}, ${f(by)}, ${f(bz)}), ${f(ra)}, ${f(rb)}, vec2(${f(wide)}, ${f(deep)}))`;

// 짧은 머리인지. 꼭짓점과 화소에서 같이 쓴다
export const SHORT = "float shortHair(vec4 luck) { return luck.w > .5 ? 1. : step(.42, fract(luck.x * 9.7)); }";

export const FACE_HEAD = /* glsl */ `
float tube(vec3 p, vec3 a, vec3 b, float ra, float rb, vec2 wide) {
  vec3 q = p - a, e = b - a;
  q.xz /= wide; e.xz /= wide;
  float t = clamp(dot(q, e) / max(dot(e, e), 1e-9), 0., 1.);
  return (length(q - e * t) - mix(ra, rb, t)) * min(min(wide.x, wide.y), 1.);
}
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
// 머리카락이면 1, 살이면 0. px는 화소 하나의 너비(m)
float hairAt(vec3 p, float cropped, float px) {
  vec3 q = abs(p - vec3(${OPEN.slice(0, 3).map(f)})) - vec3(${OPEN.slice(3, 6).map(f)}) + ${f(OPEN[6])};
  float open = length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - ${f(OPEN[6])}, wisp = (texture2D(uNoise, vec2(p.x * 26., p.y * 5. + p.z * 9.)).a - .5) * .0045;
  float skin = melt(melt(${glsl(SKULL)}, ${glsl(JAW)}, .05), ${glsl(NECK)}, .03), hair = max(melt(${glsl(CROWN)}, ${glsl(NAPE)}, .05), -open);
  float w = px + .0008, k = smoothstep(w, -w, hair - skin - .0035 + wisp);
  if (cropped < .5) return k;
  // 짧은 머리의 가장자리: 구레나룻, 귀 둘레, 목덜미
  float low = mix(mix(1.578, 1.647, smoothstep(-.056, -.026, p.z)), mix(1.6715, 1.638, smoothstep(.014, .022, p.z)), smoothstep(-.028, -.016, p.z));
  k *= smoothstep(-w - .002, w + .002, p.y - low + wisp * 1.6);
  return k * smoothstep(w, -w, max(p.z - .046 - (p.y - 1.66) * .45, p.y - 1.7) > 0. && p.y < 1.7 ? 1. : -1.);
}
float line(float d, float half_, float px) { return clamp((half_ - abs(d)) / px + .5, 0., 1.) * min(1., half_ * 2. / px); }
// 앞에서 본 얼굴에 그늘과 눈썹, 눈, 입을 그린다. cry가 1이면 소리치고, -1이면 눈을 감고 있다
vec3 faceAt(vec3 p, vec3 c, vec3 lock, float cry, float luck, float px) {
  float x = abs(p.x), y = p.y, side = p.x < 0. ? -1. : 1.;
  c *= 1. - .2 * smoothstep(.021, .003, length((vec2(x, y) - vec2(.029, 1.6585)) * vec2(.8, 1.25)));
  c *= 1. - .55 * smoothstep(.0046, .0012, length((vec2(x, y) - vec2(.0062, 1.6066)) * vec2(1., 1.5)));
  c *= 1. - .16 * smoothstep(.011, .002, abs(y - 1.6015)) * smoothstep(.016, .004, x);
  c *= 1. - .14 * smoothstep(.007, .001, abs(y - 1.5755)) * smoothstep(.02, .004, x);
  c = mix(c, c * vec3(1.05, .85, .81), .5 * smoothstep(.03, .0, length(vec2(x - .046, y - 1.621))));
  // 눈썹
  vec2 b = vec2(x - .0325, y - 1.6735 - .0035 * max(cry, 0.));
  float thick = .0029 * (1. - .7 * smoothstep(-.006, .0185, b.x));
  c = mix(c, lock * .75, .82 * line(b.y - .002 + b.x * b.x * 12., thick, px) * smoothstep(.0195, .0165, abs(b.x)));
  // 눈
  vec2 e = vec2(x - .0318, y - 1.6525);
  e.y -= e.x * .09;
  float beat = fract(uTime * .21 + luck * 7.3), wink = max(smoothstep(0., .01, beat) * smoothstep(.036, .02, beat), smoothstep(-.2, -.8, cry));
  float bow = 1. - e.x * e.x / (.0152 * .0152), arch = sqrt(max(bow, 0.)), low = -.0036 * arch, top = mix((.0062 + .0016 * max(cry, 0.)) * arch, low + .0004, wink);
  float seen = smoothstep(-px, px, min(top - e.y, e.y - low)) * step(0., bow);
  vec2 g = e - vec2(side * .0017 * sin(uTime * .6 + luck * 50.), .0011);
  float ring = length(g);
  vec3 ball = vec3(.74, .71, .68) * mix(.55, 1., smoothstep(0., .0045, top - e.y));
  ball = mix(ball, mix(vec3(.012), vec3(.085, .045, .028), smoothstep(.0022, .0036, ring)), smoothstep(.0061 + px, .0061 - px, ring));
  ball += .7 * smoothstep(.0012, .0004, length(g - vec2(-.0016, .0021))) * step(px, .0012);
  c = mix(c, ball, seen);
  float lash = step(abs(e.x), .0162);
  c = mix(c, vec3(.03, .018, .015), lash * .92 * line(e.y - top - .0004, .00115, px));
  c = mix(c, c * .62, lash * .7 * line(e.y - low, .0005, px));
  c = mix(c, c * .66, lash * .6 * line(e.y - top - .0036, .00055, px));
  // 입
  float m = y - 1.5868, q = x / .0222, lip = max(0., 1. - q * q), upper = (.0040 - .0012 * smoothstep(.006, .0, x)) * lip, lower = -.0056 * max(0., 1. - q * q * 1.15);
  c = mix(c, ${rgb("#B06A5E")}, .72 * smoothstep(-px, px, min(upper - m, m - lower)) * step(q, 1.));
  c = mix(c, vec3(.13, .04, .035), .85 * line(m + .0008 - x * x * 2.4 * (1. - 2. * max(cry, 0.)), .0007, px) * step(q, 1.));
  if (cry > .02) {
    vec2 o = (vec2(x, m + .0045 * cry)) / vec2(.0135, .0112 * cry);
    float gape = smoothstep(1.08, .94, length(o));
    c = mix(c, mix(vec3(.05, .012, .01), vec3(.62, .59, .55), smoothstep(.34, .46, o.y) * smoothstep(.95, .8, abs(o.x))), gape);
  }
  return c;
}`;
