// 1977년 지은 4층 낡은 단지 상가(신반포상가). 수십 년 덧칠한 회백색 벽, 빗물·녹물 얼룩,
// 깊이 있는 알루미늄·PVC 미닫이창, 실외기·배관·덕트, 초록 우레탄·골함석 옥상, 바깥 철제 계단을 만든다.
import {
  DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial,
  RepeatWrapping, RGBAFormat, ShapeUtils, Vector2, Vector4,
} from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261227bangbae1";
import { PANE } from "./tour-facade.js?v=20261227bangbae1";
import { MATTER, MATTER_GLSL, matter } from "./tour-matter.js?v=20261227bangbae1";
import { easel, soon, tier } from "./tour-tier.js?v=20261227bangbae1";
import { inside, MADE, paint, Pile, PILE_FRAGMENT, PILE_HEAD, PILE_VERTEX, rgb } from "./tour-world.js?v=20261227bangbae1";

const TAU = Math.PI * 2;
const steel = (hex) => paint(hex, MADE.metal);
const stone = (hex) => paint(hex, MADE.stone);

function dice(seed) {
  let s = (Math.floor(Math.abs(Number(seed) || 0) * 1e6) % 2147483646) + 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// ── 1024×1024 절차적 노후 텍스처 (R 빗물줄무늬, G 실금·보수, B 벗겨짐, A 덧칠·물고임) ──

let wearCache = null;

function wearTexture() {
  if (wearCache?.image.data) return wearCache;
  const N = 1024, out = new Uint8Array(N * N * 4), luck = dice(19770604);
  const canvas = easel();
  canvas.width = canvas.height = N;
  const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  const wrap = (fn) => {
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
      ctx.save(); ctx.translate(ox, oy); fn(); ctx.restore();
    }
  };
  const take = (ch) => {
    const { data } = ctx.getImageData(0, 0, N, N);
    for (let i = 0; i < N * N; i++) out[i * 4 + ch] = data[i * 4];
  };

  // R: 위에서 아래로 진하게 흘러내린 빗물 줄무늬와 거친 오염 커튼
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, N, N);
  for (let i = 0; i < 560; i++) {
    const x = luck() * N, y = luck() * N, w = 2.5 + luck() * 28, h = 80 + luck() * 480, a = 0.11 + luck() * 0.28;
    wrap(() => {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, `rgba(255,255,255,${a * 0.4})`);
      g.addColorStop(0.11, `rgba(255,255,255,${a})`);
      g.addColorStop(0.68, `rgba(255,255,255,${a * 0.6})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - w / 2, y, w, h);
    });
  }
  for (let i = 0; i < 780; i++) {
    const x = luck() * N, y = luck() * N, h = 30 + luck() * 230, w = 1.1 + luck() * 4.2, a = 0.14 + luck() * 0.36;
    const drift = (luck() - 0.5) * 4.0;
    wrap(() => {
      ctx.strokeStyle = `rgba(255,255,255,${a})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + drift, y + h * 0.5, x + drift * 0.4, y + h);
      ctx.stroke();
    });
  }
  take(0);

  // G: 군데군데 몰려 있는 실금과 시멘트 보수 흔적
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, N, N);
  for (let row = 0; row < 3; row++) {
    const y = Math.floor((row + 0.3) * (N / 3));
    ctx.strokeStyle = "rgba(85,85,85,0.34)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(N, y); ctx.stroke();
  }
  for (let c = 0; c < 15; c++) {
    const cx = luck() * N, cy = luck() * N, branches = 2 + Math.floor(luck() * 3);
    for (let b = 0; b < branches; b++) {
      let x = cx + (luck() - 0.5) * 52, y = cy + (luck() - 0.5) * 52;
      let ang = (luck() < 0.5 ? Math.PI * 0.5 : 0) + (luck() - 0.5) * 1.05;
      const steps = 9 + Math.floor(luck() * 14), pts = [[x, y]], patched = luck() < 0.72;
      for (let k = 0; k < steps; k++) {
        ang += (luck() - 0.5) * 0.56;
        const len = 7 + luck() * 16;
        x += Math.cos(ang) * len;
        y += Math.sin(ang) * len;
        pts.push([x, y]);
      }
      const trace = (lw, col) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        pts.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.stroke();
      };
      wrap(() => {
        if (patched) trace(8 + luck() * 8, "rgba(155,155,155,0.72)");
        trace(1.3 + luck() * 1.1, "rgba(255,255,255,0.92)");
      });
    }
  }
  take(1);

  // B: 들뜨고 벗겨진 페인트·우레탄 패치 (거친 톱니 가장자리)
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, N, N);
  for (let i = 0; i < 36; i++) {
    const cx = luck() * N, cy = luck() * N, r = 24 + luck() * 88, lobes = 11 + Math.floor(luck() * 8);
    const pts = [];
    for (let k = 0; k < lobes; k++) {
      const a = (k / lobes) * TAU, rr = r * (0.42 + luck() * 0.85);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * (0.48 + luck() * 0.68)]);
    }
    const val = Math.floor(165 + luck() * 90);
    wrap(() => {
      const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.12);
      g.addColorStop(0, `rgba(${val},${val},${val},0.86)`);
      g.addColorStop(0.68, `rgba(${val},${val},${val},0.58)`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      pts.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath();
      ctx.fill();
    });
  }
  for (let i = 0; i < 240; i++) {
    const x = luck() * N, y = luck() * N, rx = 3 + luck() * 12, ry = 2 + luck() * 9;
    wrap(() => {
      ctx.fillStyle = `rgba(195,195,195,${0.20 + luck() * 0.36})`;
      ctx.fillRect(x, y, rx, ry);
    });
  }
  take(2);

  // A: 넓은 덧칠 얼룩, 옥상 물고임 자국, 거친 롤러 자국
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, N, N);
  for (let i = 0; i < 115; i++) {
    const x = luck() * N, y = luck() * N, w = 60 + luck() * 260, h = 44 + luck() * 190;
    const tone = luck() < 0.5 ? Math.floor(155 + luck() * 88) : Math.floor(28 + luck() * 76);
    wrap(() => {
      ctx.fillStyle = `rgba(${tone},${tone},${tone},${0.15 + luck() * 0.22})`;
      ctx.fillRect(x, y, w, h);
    });
  }
  for (let i = 0; i < 48; i++) {
    const x = luck() * N, y = luck() * N, r = 60 + luck() * 170;
    const dark = luck() < 0.65;
    wrap(() => {
      const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
      const v = dark ? 14 : 240;
      g.addColorStop(0, `rgba(${v},${v},${v},0.36)`);
      g.addColorStop(0.72, `rgba(${v},${v},${v},0.46)`);
      g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    });
  }
  take(3);

  canvas.width = canvas.height = 1;
  const by = tier.old, n = N / by, small = by === 1 ? out : new Uint8Array(n * n * 4);
  if (by > 1) for (let i = 0; i < small.length; i++) { // 네모 칸의 평균으로 줄인다
    const x = (i >> 2) % n, y = Math.floor((i >> 2) / n);
    let sum = 0;
    for (let v = 0; v < by; v++) for (let u = 0; u < by; u++) sum += out[((y * by + v) * N + x * by + u) * 4 + (i & 3)];
    small[i] = sum / (by * by);
  }
  return (wearCache = soon(wearSheet(small, n)));
}

export function wearSheet(data, n) {
  const tex = new DataTexture(data, n, n, RGBAFormat);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// ── 셰이더 (재질 1: 노후 벽·옥상·처마·타일·셔터 / 재질 2: 미닫이 창유리) ──

const OLD_WALL_HEAD = /* glsl */ `
${MATTER_GLSL}
uniform sampler2D uWear;
uniform vec4 uFloor; // base, first, story, height
float puddleWet = 0., tileGloss = 0.;
vec4 wearSample(vec2 p, float s) {
  vec2 w = texture2D(uNoise, p * .034 + s).rg * .85;
  vec4 a = texture2D(uWear, p * .058 + w * .065 + vec2(s * .37, s * .71));
  vec4 b = texture2D(uWear, p * .165 - w * .045 + vec2(s * .83, s * .19));
  return vec4(max(a.r, b.r * .85), max(a.g * .88, b.g * .58), a.b * .74 + b.b * .42, a.a * .65 + b.a * .35);
}`;

const OLD_WALL_COLOR = /* glsl */ `
int kind = int(vLook.x + .5);
float seed = vLook.y, aux = vLook.z, tag = vLook.w;
vec3 face = normalize(vFace), along = abs(face.y) > .85 ? vec3(1., 0., 0.) : normalize(vec3(face.z, 0., -face.x));
vec3 upDir = abs(face.y) > .85 ? vec3(0., 0., -1.) : vec3(0., 1., 0.);
vec2 m = kind == 1 ? vec2(vAt.x, -vAt.z) : vWall.xy;
vec2 mx = dFdx(m), my = dFdy(m);
float foot = max(length(mx), length(my)), fine = 1. - smoothstep(.05, .36, foot);
vec4 w = wearSample(m, seed);
float n1 = texture2D(uNoise, m * .025 + seed * 3.1).r;
float n2 = texture2D(uNoise, m * .11 + seed * 1.7).g;
float n3 = texture2D(uNoise, m * .68 + seed * 5.3).b;
float grit = texture2D(uNoise, m * 2.4 + seed * 9.1).a;
float macro = texture2D(uNoise, vec2(vAt.x + vAt.z, vAt.y) * .019 + seed).r;
vec3 skin = ${rgb("#C4C3BC")};

if (kind == 0) { // 수십 년 덧칠한 회백색 콘크리트 외벽 (#BEBDB8 바탕)
  float v = vAt.y - uFloor.x;
  bool isPent = tag > .5;
  // 옥탑은 자체 지붕(uFloor.w + 2.23) 기준으로 처마 빗물을 계산해 까맣게 뭉개지지 않게 한다
  float topRef = isPent ? (uFloor.w + 2.25) : uFloor.w;
  float fromTop = max(0., topRef - v);
  if (isPent) skin = ${rgb("#CFCFC8")};
  vec2 pCell = floor((m + vec2(n1 * .65, n2 * .30)) / vec2(4.6, 2.7));
  vec2 sCell = floor((m + vec2(n2 * .42, n1 * .24)) / vec2(2.0, 1.3));
  float ph = hash(pCell + seed * 41.), sh = hash(sCell + seed * 73.);
  vec3 patchCol = mix(${rgb("#B4B8BA")}, ${rgb("#D0CABD")}, ph);
  skin = mix(skin, patchCol, .56);
  skin = mix(skin, mix(${rgb("#D7D6D0")}, ${rgb("#AAA69C")}, sh), smoothstep(.56, .92, sh) * .38);
  skin *= mix(.90, 1.07, w.a * .62 + macro * .38);

  // 간판 뗀 자국과 층간 슬래브 수평 이음선
  float upper = v - (uFloor.y - uFloor.x);
  float flY = mod(max(upper, 0.), uFloor.z);
  float ghostBand = !isPent ? step(0., upper) * step(flY, .94) * smoothstep(.40, .80, hash(vec2(floor(m.x / 5.0), floor(upper / uFloor.z)) + seed * 19.)) : 0.;
  skin *= 1. - ghostBand * .11 * smoothstep(.05, .14, flY) * smoothstep(.92, .80, flY);
  float seam = !isPent ? (1. - smoothstep(0., .034, abs(flY - .02))) * step(0., upper) : 0.;
  skin *= 1. - seam * .22;

  // 처마·파라펫·창틀 모서리 아래 진한 검은 빗물 줄무늬 (#6E7070 -> #484B4C)
  float rainCol = texture2D(uWear, vec2(m.x * .17 + seed * .31, m.y * .042 + n1 * .05)).r;
  float rainFine = texture2D(uWear, vec2(m.x * .46 + seed * .73, m.y * .10)).r;
  float streak = max(rainCol, rainFine * .85);
  float eavesDrop = exp(-fromTop * (isPent ? 1.1 : .38)) * (.56 + 1.18 * streak) + exp(-fromTop * 1.45) * .36;
  float midStreak = smoothstep(.28, .82, streak) * (.22 + .42 * macro);
  float belowSill = !isPent ? step(0., upper) * smoothstep(1.04, .96, flY) * smoothstep(-.12, .88, flY) : 0.;
  float drop = max(0., 1.0 - flY);
  float cornerBand = exp(-abs(vWall.z) / (.10 + drop * .28));
  float sillStain = belowSill * cornerBand * (.72 + .95 * streak) * exp(-drop * .82);
  float lintelStain = !isPent ? step(0., upper) * smoothstep(.32, .0, abs(uFloor.z - flY)) * (.28 + .48 * streak) : 0.;
  float soot = clamp(eavesDrop * .94 + sillStain * 1.10 + midStreak * .42 + lintelStain * .34, 0., .94);
  skin = mix(skin, ${rgb("#4D5052")} * (.74 + .32 * n2), soot * .86);

  // 실외기·간판 받침 뒤 녹물: 받침 높이 아래쪽으로 흘러내림
  if (!isPent && vWall.w >= 0.) {
    float belowMount = smoothstep(.98, .66, flY);
    float rust = exp(-vWall.w * 2.2) * belowMount * (.58 + .95 * streak) * smoothstep(.08, .66, streak + n2 * .44);
    skin = mix(skin, ${rgb("#7D4222")}, clamp(rust * .86, 0., .76));
  }

  // 거친 가장자리로 들뜨고 벗겨진 페인트 아래 드러난 시멘트
  float sillPeel = belowSill * exp(-abs(vWall.z) * 2.5) * .16;
  float baseH = isPent ? max(0., v - (uFloor.w - .72)) : v;
  float peelSignal = w.b * .78 + (n3 - .44) * .36 + (grit - .5) * .28 + smoothstep(1.5, 0., baseH) * .22 + smoothstep(1.5, 0., fromTop) * .18 + sillPeel;
  float peel = smoothstep(.62, .71, peelSignal);
  float peelRim = smoothstep(.57, .63, peelSignal) * (1. - peel);
  vec3 rawCement = ${rgb("#8C8A83")} * (.86 + .28 * grit);
  skin = mix(skin, rawCement, peel * .76);
  skin *= 1. - peelRim * .24 * fine;

  // 국소 실금과 시멘트 보수 자국 (가까이서 또렷하고 멀리서 자연스럽게)
  float crackZone = smoothstep(.38, .76, n1);
  float putty = smoothstep(.26, .54, w.g) * (1. - smoothstep(.68, .84, w.g)) * crackZone;
  float crack = smoothstep(.66, .86, w.g) * crackZone;
  skin = mix(skin, ${rgb("#A4A39B")}, putty * .54);
  skin = mix(skin, ${rgb("#3E3F3D")}, crack * .66 * fine);

  // 아랫단 매연·흙탕물 때
  float baseGrime = smoothstep(isPent ? 1.0 : 2.4, .0, baseH) * (.48 + .52 * n2 + .40 * streak);
  skin = mix(skin, ${rgb("#50504B")}, clamp(baseGrime * .64, 0., .68));

  if (fine > .01) {
    Skin s = skinOf(${MATTER.concrete}, m, mx, my);
    skin *= mix(vec3(1.), patternOf(${MATTER.concrete}, s.color), fine * (.68 + peel * .32));
    vec2 sl = s.slope * (.65 + peel * .85);
    bent = normalize(face + (along * sl.x + upDir * sl.y) * fine * .70);
  }
  open *= mix(.56, 1., smoothstep(-.2, isPent ? 1.4 : 3.6, baseH)) * (1. - exp(-fromTop * 1.9) * .34);
} else if (kind == 1) { // 옥상 벗겨진 초록 우레탄 (#538078 바탕, 양지 민트·물고임·벗겨진 콘크리트)
  vec3 ur = mix(${rgb("#4D8876")}, ${rgb("#3B6F61")}, n1);
  ur = mix(ur, ${rgb("#88C4AE")}, smoothstep(.46, .84, n1 * .65 + w.a * .48) * .58);
  float patchSq = hash(floor((m + vec2(n2 * .6)) / 6.2) + seed * 17.);
  ur = mix(ur, ${rgb("#3B8466")}, step(.74, patchSq) * .42);
  float puddle = smoothstep(.60, .78, 1. - w.a + (n1 - .5) * .38);
  float rim = smoothstep(.50, .62, 1. - w.a + (n1 - .5) * .38) * (1. - puddle);
  ur = mix(ur, ${rgb("#274742")}, puddle * .68);
  ur = mix(ur, ${rgb("#3D4844")}, rim * .48);
  puddleWet = puddle * .65;
  float peel = smoothstep(.62, .73, w.b * .82 + (macro - .45) * .35 + (grit - .5) * .25);
  ur = mix(ur, ${rgb("#928E86")} * (.88 + .24 * grit), peel * .84);
  float edgeDirt = exp(-max(vWall.w, 0.) * .85);
  ur = mix(ur, ${rgb("#343E3A")}, edgeDirt * .66);
  if (fine > .01) {
    Skin s = skinOf(${MATTER.concrete}, m, mx, my);
    ur *= mix(vec3(1.), patternOf(${MATTER.concrete}, s.color), fine * (.48 + peel * .52));
    bent = normalize(face + (along * s.slope.x + upDir * s.slope.y) * fine * (.35 + peel * .68));
  }
  skin = ur;
} else if (kind == 2) { // 초록 골함석 처마 (#4E7B77)
  float pitch = .076, phase = m.x / pitch * 6.283185;
  float wave = sin(phase), slope = cos(phase);
  vec3 tin = mix(${rgb("#477873")}, ${rgb("#2F5754")}, .5 - .5 * wave);
  tin = mix(tin, ${rgb("#699890")}, smoothstep(.42, .85, n1) * .38);
  float seam = 1. - smoothstep(0., .032, abs(fract(m.x / .76) - .5));
  float bottomRust = smoothstep(.24, .0, m.y) * (.50 + .50 * w.r);
  float topGrime = smoothstep(.72, .98, m.y) * .42;
  tin = mix(tin, ${rgb("#7A4728")}, clamp((bottomRust + seam * .68) * (.38 + .62 * n2), 0., .76));
  tin *= 1. - topGrime - (.5 - .5 * wave) * .26 * fine;
  if (fine > .01) bent = normalize(face + along * slope * .52 * fine);
  skin = tin;
} else if (kind == 3) { // 1층·출입구 낡은 도기 타일
  vec2 tileSz = aux > .5 ? vec2(.21, .072) : vec2(.15, .15);
  vec2 q = m / tileSz;
  if (aux > .5) q.x += .5 * mod(floor(q.y), 2.);
  vec2 id = floor(q), fw = fwidth(q) + 1e-4;
  float grout = 1. - band(q.x, .055, .945, fw.x) * band(q.y, .065, .935, fw.y);
  float h = hash(id + seed * 31.);
  vec3 baseT = aux > .5 ? ${rgb("#9B8A76")} : ${rgb("#8E8579")};
  vec3 tc = baseT * (.82 + .30 * h) * mix(vec3(1.), vec3(.80, .70, .60), step(.82, h));
  float miss = step(.965, hash(id * 2.1 + seed * 53.));
  tc = mix(tc, ${rgb("#64615A")}, miss * .80);
  tc = mix(tc, ${rgb("#43413B")}, grout * .80 * fine);
  float grime = smoothstep(1.35, 0., vAt.y - uFloor.x) * (.50 + .50 * n2);
  tc = mix(tc, ${rgb("#44423E")}, grime * .55);
  tileGloss = (1. - grout) * (1. - miss) * .26;
  skin = tc;
} else if (kind == 4) { // 낡은 셔터와 셔터 상자
  float slat = fract(m.y / .076);
  float rib = sin(slat * 6.283185);
  vec3 sh = mix(${rgb("#868985")}, ${rgb("#9A9282")}, aux);
  sh *= .80 + .22 * smoothstep(.0, .45, slat) * smoothstep(1., .55, slat);
  sh *= mix(.84, 1.06, n2);
  float rust = smoothstep(.52, 0., m.y) * (.48 + .52 * n1) + smoothstep(.60, .86, w.r) * .32;
  sh = mix(sh, ${rgb("#74442A")}, clamp(rust * .64, 0., .70));
  if (fine > .01) bent = normalize(face + upDir * rib * .40 * fine);
  skin = sh;
} else { // 노출 콘크리트·창턱·두겁
  skin = ${rgb("#8C8A83")} * mix(.86, 1.08, n2);
  skin = mix(skin, ${rgb("#545551")}, smoothstep(.35, .80, w.r) * .52 + (face.y > .5 ? .18 : 0.));
  if (fine > .01) {
    Skin s = skinOf(${MATTER.concrete}, m, mx, my);
    skin *= mix(vec3(1.), patternOf(${MATTER.concrete}, s.color), fine * .85);
    bent = normalize(face + (along * s.slope.x + upDir * s.slope.y) * fine * .68);
  }
}
diffuseColor.rgb = skin;`;

const OLD_WALL_LIGHT = /* glsl */ `
float wet = max(puddleWet, tileGloss);
if (wet > .01) {
  vec3 v = normalize(vAt - cameraPosition), n = normalize(vFace), r = reflect(v, n);
  float f = .06 + .94 * pow(1. - clamp(-dot(v, n), 0., 1.), 4.);
  outgoingLight = mix(outgoingLight, skyWhole(normalize(vec3(r.x, max(abs(r.y), .05), r.z)), 1.5) * .88, clamp(f * wet, 0., .65));
}`;

const OLD_GLASS_HEAD = /* glsl */ `
${PANE}
vec3 winGlow = vec3(0.);
vec3 oldRoom(vec2 q, vec2 sz, vec3 ray, float s, float on, vec3 lampCol, float fine) {
  vec3 to = 1. / max(abs(ray), vec3(1e-4)), at = vec3(q * sz, 0.), box = vec3(sz.x, sz.y + .36, 4.0);
  float tx = (ray.x > 0. ? box.x - at.x : at.x) * to.x;
  float ty = (ray.y > 0. ? box.y - at.y : at.y) * to.y;
  float tz = box.z * to.z, t = min(min(tx, ty), tz);
  vec3 h = at + ray * t;
  vec3 wall = mix(vec3(.50, .48, .42), vec3(.43, .45, .44), hash(vec2(s, 2.3)));
  vec3 c;
  float tube = 0.;
  if (t == ty && ray.y > 0.) {
    c = vec3(.54, .53, .50) * (.90 + .10 * step(.04, fract(h.x / .6)) * step(.04, fract(h.z / .6)));
    tube = step(abs(fract(h.z / 1.45) - .5), .045) * step(abs(fract(h.x / 1.2) - .5), .36) * fine;
  } else if (t == ty) {
    c = vec3(.26, .24, .21);
  } else {
    float wallX = t == tz ? h.x : h.z;
    c = wall * (t == tz ? .88 : .74);
    float furn = step(h.y, .84) * (.48 + .32 * step(.06, fract(wallX * .9 + s)));
    float shelf = step(.84, h.y) * step(h.y, 1.48) * step(.52, hash(vec2(floor(wallX * .7 + s * 7.), 3.1))) * (.42 + .18 * step(.16, fract(h.y * 2.6)));
    c *= 1. - furn * .34 - shelf * .22;
    c *= .88 + .12 * smoothstep(0., 1.6, h.y);
  }
  vec3 day = (uHorizon * .20 + uSunColor * .03) * (1. - uNight * .96) * exp(-h.z * .58);
  return c * (day + lampCol * on * .82 * (.60 + .40 * smoothstep(0., 1.8, h.y))) + lampCol * tube * on * 2.4;
}`;

const OLD_GLASS_COLOR = /* glsl */ `
int style = int(vLook.x + .5);
float seed = vLook.y, litVal = vLook.z, temp = vLook.w;
vec3 face = normalize(vFace), along = vec3(face.z, 0., -face.x), toward = normalize(vAt - cameraPosition);
vec3 ray = vec3(dot(toward, along), toward.y, max(-dot(toward, face), .06));
vec2 p = vWall.xy, sz = max(vWall.zw, vec2(.05)), q = clamp(p / sz, 0., 1.);
vec2 px = fwidth(p);
float foot = max(max(px.x, px.y), 1e-4), fine = 1. - smoothstep(.018, .08, foot);
float dust = texture2D(uNoise, p * 1.4 + seed * 11.).r;
float rimDust = smoothstep(.18, .0, min(min(p.x, sz.x - p.x), min(p.y, sz.y - p.y))) * (.42 + .58 * dust);
float gasket = 1. - smoothstep(.008, .016, min(min(p.x, sz.x - p.x), min(p.y, sz.y - p.y)));

// 밤에만 켜지는 형광등 (litVal 0~1.5)
float on = litVal * uNight;
vec3 lampCol = mix(vec3(.86, .95, 1.), vec3(1., .86, .62), step(.70, temp));
vec2 lean = (vec2(hash(vec2(seed, 1.7)), hash(vec2(seed, 5.3))) - .5) * .028;
pane = normalize(face + along * lean.x + vec3(0., lean.y, 0.));
glassTint = vec3(.78, .88, .86);
shine = .15;
glass = .92;

vec3 room = oldRoom(q, sz, ray / ray.z, seed, on, lampCol, fine);
vec3 dayAmb = (uHorizon * .42 + uSunColor * .06) * (1. - uNight * .96);

if (style == 0) { // 일반 먼지 낀 유리
  behind = mix(room, vec3(.40, .39, .36) * (dayAmb + .02), rimDust * .38);
  shine = .16;
  glass = .92 - rimDust * .18;
} else if (style == 1) { // 선팅 필름
  vec3 tint = temp < .38 ? vec3(.08, .16, .20) : temp < .72 ? vec3(.10, .15, .13) : vec3(.13, .12, .11);
  glassTint = tint * 3.2;
  behind = room * .28 + tint * (dayAmb * .45 + lampCol * on * .10);
  shine = .30;
  glass = .95;
} else if (style == 2) { // 블라인드
  float drop = .38 + .58 * hash(vec2(seed, 9.1));
  float cov = step(1. - drop, q.y);
  float slat = fract(p.y / .034);
  float slatShade = mix(.76, 1.06, smoothstep(.12, .52, slat) * smoothstep(.96, .58, slat));
  vec3 bCol = mix(vec3(.68, .66, .60), vec3(.58, .62, .64), step(.55, temp)) * mix(1., slatShade, fine);
  float gap = smoothstep(.78, .96, slat) * fine;
  vec3 bl = bCol * (dayAmb + lampCol * on * (.24 + .58 * gap));
  behind = mix(room, bl, cov * .94);
  winGlow = bCol * lampCol * on * (.14 + .28 * gap) * cov;
  shine = .14;
  glass = .86;
} else if (style == 3) { // 학원·병원·부동산 시트지
  float h1 = hash(vec2(seed, 3.7)), h2 = hash(vec2(seed, 7.1));
  vec3 sheet = h1 < .55 ? vec3(.80, .82, .80) : h1 < .82 ? vec3(.72, .80, .84) : vec3(.84, .80, .64);
  vec3 bandCol = h2 < .4 ? vec3(.16, .34, .60) : h2 < .72 ? vec3(.68, .24, .20) : vec3(.16, .48, .34);
  float stripe = step(.04, q.y) * step(q.y, .16) + step(.82, q.y) * step(q.y, .90) * step(.45, h2);
  vec2 gc = vec2(p.x / .12, (q.y - .26) / .10);
  float glyphs = step(.26, q.y) * step(q.y, .72) * step(.20, fract(gc.y)) * step(fract(gc.y), .76) * step(.16, fract(gc.x)) * step(fract(gc.x), .84) * step(.35, hash(floor(gc) + seed * 31.));
  vec3 sc = mix(sheet, bandCol, clamp(stripe, 0., 1.));
  sc = mix(sc, bandCol * .72, glyphs * .55 * fine);
  sc *= .88 + .16 * dust;
  float cover = step(.45, h1) > .5 ? 1. : step(q.y, .68);
  behind = mix(room, sc * (dayAmb * 1.15 + lampCol * on * .68), cover * .94);
  winGlow = sc * lampCol * on * .36 * cover;
  shine = .14;
  glass = .80;
} else if (style == 4) { // 신문지 붙인 창
  vec2 ns = p / vec2(.38, .54), id = floor(ns), f = fract(ns);
  float edge = step(.028, f.x) * step(f.x, .972) * step(.025, f.y) * step(f.y, .975);
  vec3 paper = mix(vec3(.74, .70, .59), vec3(.66, .62, .51), hash(id + seed * 13.));
  float head = step(.78, f.y) * step(f.y, .91) * step(.08, f.x) * step(f.x, .88);
  float cols = step(.08, f.y) * step(f.y, .72) * step(.15, fract(f.x * 4.)) * step(.4, fract(f.y * 26.)) * step(.25, hash(floor(vec2(f.x * 16., f.y * 26.)) + id));
  paper = mix(paper, vec3(.22, .21, .19), (head * .65 + cols * .45) * fine);
  float tape = step(.84, max(abs(f.x - .5) * 2., abs(f.y - .5) * 2.)) * step(.82, hash(id * 3. + floor(f * 3.)));
  paper = mix(paper, vec3(.78, .72, .50), tape * .45);
  behind = mix(room, paper * (dayAmb * 1.15 + lampCol * on * .34), edge * .95);
  winGlow = paper * lampCol * on * .16 * edge;
  shine = .10;
  glass = .76;
} else if (style == 5) { // 불투명·모루 유리
  float rib = .92 + .08 * sin(p.x * 160.) * fine;
  float frost = texture2D(uNoise, p * 4.5 + seed * 7.).a;
  vec3 milk = vec3(.64, .68, .66) * rib * (.9 + .18 * frost);
  behind = mix(milk * (dayAmb * 1.15 + .01), milk * lampCol * .92, clamp(on * .75, 0., 1.));
  behind = mix(behind, room * .45, .16);
  winGlow = milk * lampCol * on * .32;
  shine = .16;
  glass = .84;
} else { // 열린 창 + 방충망 틀
  float sRim = 1. - smoothstep(.016, .026, min(min(p.x, sz.x - p.x), min(p.y, sz.y - p.y)));
  float meshX = abs(sin(p.x * 230.)), meshY = abs(sin(p.y * 230.));
  float screen = (1. - meshX * meshY) * fine * .44;
  behind = mix(room * .75, vec3(.24, .25, .26) * (dayAmb + .01), screen);
  behind = mix(behind, vec3(.52, .54, .53) * (dayAmb + .04), sRim * .85);
  shine = .02;
  glass = .96;
}
behind = mix(behind, vec3(.12, .12, .12), gasket * fine * .72);
diffuseColor.rgb = behind;`;

const OLD_GLASS_LIGHT = /* glsl */ `
if (glass > .004) {
  vec3 v = normalize(vAt - cameraPosition), r = reflect(v, pane);
  float f = shine + (1. - shine) * pow(1. - clamp(-dot(v, pane), 0., 1.), 5.);
  float seen = clamp(dot(sunHit, vec3(.333)) / max(dot(uSunColor, vec3(.333)) * max(dot(pane, uSun), .04), .02), 0., 1.);
  vec3 refDay = mirrored(r, vAt.y) * mix(vec3(1.), glassTint * 1.4, .45);
  vec3 refNight = skyWhole(normalize(vec3(r.x, max(abs(r.y), .08), r.z)), 2.) * .65 + vec3(.04, .045, .06);
  vec3 g = mix(behind, mix(refDay, refNight, uNight), f * mix(1., .42, uNight));
  g += uSunColor * seen * (pow(max(dot(r, uSun), 0.), 2600.) * 4.5 + pow(max(dot(r, uSun), 0.), 140.) * .045) * (1. - uNight);
  outgoingLight = mix(outgoingLight, g, glass);
}
outgoingLight += winGlow;`;

// ── 도형·배치 도우미 ────────────────────────────────────────

const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; };

function quad3(pile, p0, p1, p2, p3, uv, look, n = null) {
  const N = n || unit3(cross3(sub3(p1, p0), sub3(p3, p0)));
  const put = (p, u, v, z, w) => pile.point(p[0], p[2], p[1], N[0], N[2], N[1], u, v, z, w, look);
  pile.quad(put(p0, ...uv[0]), put(p1, ...uv[1]), put(p2, ...uv[2]), put(p3, ...uv[3]));
}

const onWall = (w, s, out, h) => [w.a[0] + w.ux * s + w.nx * out, w.a[1] + w.uy * s + w.ny * out, h];

function wallQuad(pile, w, s0, s1, h0, h1, out, look, z0 = 9, z1 = 9, w0 = -1, w1 = -1, flip = false) {
  const p0 = onWall(w, s0, out, h0), p1 = onWall(w, s1, out, h0), p2 = onWall(w, s1, out, h1), p3 = onWall(w, s0, out, h1);
  const n = flip ? [-w.nx, -w.ny, 0] : [w.nx, w.ny, 0];
  if (!flip) quad3(pile, p0, p1, p2, p3, [[s0, h0, z0, w0], [s1, h0, z1, w1], [s1, h1, z1, w1], [s0, h1, z0, w0]], look, n);
  else quad3(pile, p1, p0, p3, p2, [[s1, h0, z1, w1], [s0, h0, z0, w0], [s0, h1, z0, w0], [s1, h1, z1, w1]], look, n);
}

function wallBox(pile, w, s0, s1, h0, h1, out0, out1, look, sides = 63) {
  const f = (s, o, h) => onWall(w, s, o, h);
  if (sides & 1) wallQuad(pile, w, s0, s1, h0, h1, out1, look);
  if (sides & 2) wallQuad(pile, w, s0, s1, h0, h1, out0, look, 9, 9, -1, -1, true);
  if (sides & 4) quad3(pile, f(s0, out0, h0), f(s0, out1, h0), f(s0, out1, h1), f(s0, out0, h1), [[out0, h0, 9, -1], [out1, h0, 9, -1], [out1, h1, 9, -1], [out0, h1, 9, -1]], look, [-w.ux, -w.uy, 0]);
  if (sides & 8) quad3(pile, f(s1, out1, h0), f(s1, out0, h0), f(s1, out0, h1), f(s1, out1, h1), [[out1, h0, 9, -1], [out0, h0, 9, -1], [out0, h1, 9, -1], [out1, h1, 9, -1]], look, [w.ux, w.uy, 0]);
  if (sides & 16) quad3(pile, f(s0, out1, h1), f(s1, out1, h1), f(s1, out0, h1), f(s0, out0, h1), [[s0, out1, 9, -1], [s1, out1, 9, -1], [s1, out0, 9, -1], [s0, out0, 9, -1]], look, [0, 0, 1]);
  if (sides & 32) quad3(pile, f(s0, out0, h0), f(s1, out0, h0), f(s1, out1, h0), f(s0, out1, h0), [[s0, out0, 9, -1], [s1, out0, 9, -1], [s1, out1, 9, -1], [s0, out1, 9, -1]], look, [0, 0, -1]);
}

// kit.solid(stuffMaterial)용 상자: vWall.w = 0 (지하보도 상시점등 -1 회피)
function solidBox(pile, w, s0, s1, h0, h1, out0, out1, look, sides = 63) {
  const f = (s, o, h) => onWall(w, s, o, h);
  if (sides & 1) wallQuad(pile, w, s0, s1, h0, h1, out1, look, 1, 1, 0, 0);
  if (sides & 2) wallQuad(pile, w, s0, s1, h0, h1, out0, look, 1, 1, 0, 0, true);
  if (sides & 4) quad3(pile, f(s0, out0, h0), f(s0, out1, h0), f(s0, out1, h1), f(s0, out0, h1), [[out0, h0, 1, 0], [out1, h0, 1, 0], [out1, h1, 1, 0], [out0, h1, 1, 0]], look, [-w.ux, -w.uy, 0]);
  if (sides & 8) quad3(pile, f(s1, out1, h0), f(s1, out0, h0), f(s1, out0, h1), f(s1, out1, h1), [[out1, h0, 1, 0], [out0, h0, 1, 0], [out0, h1, 1, 0], [out1, h1, 1, 0]], look, [w.ux, w.uy, 0]);
  if (sides & 16) quad3(pile, f(s0, out1, h1), f(s1, out1, h1), f(s1, out0, h1), f(s0, out0, h1), [[s0, out1, 1, 0], [s1, out1, 1, 0], [s1, out0, 1, 0], [s0, out0, 1, 0]], look, [0, 0, 1]);
  if (sides & 32) quad3(pile, f(s0, out0, h0), f(s1, out0, h0), f(s1, out1, h0), f(s0, out1, h0), [[s0, out0, 1, 0], [s1, out0, 1, 0], [s1, out1, 1, 0], [s0, out1, 1, 0]], look, [0, 0, -1]);
}

function wallDisc(pile, w, sc, hc, out, r, look, segs = 10) {
  const c = onWall(w, sc, out, hc), ids = [];
  const cId = pile.point(c[0], c[2], c[1], w.nx, 0, w.ny, 0, 0, 1, 0, look);
  for (let k = 0; k < segs; k++) {
    const a = (k / segs) * TAU, p = onWall(w, sc + Math.cos(a) * r, out, hc + Math.sin(a) * r);
    ids.push(pile.point(p[0], p[2], p[1], w.nx, 0, w.ny, Math.cos(a), Math.sin(a), 1, 0, look));
  }
  for (let k = 0; k < segs; k++) pile.face(cId, ids[k], ids[(k + 1) % segs]);
}

function makeWalls(ring) {
  const n = ring.length;
  return ring.map((a, i) => {
    const b = ring[(i + 1) % n], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
    const ux = (b[0] - a[0]) / long, uy = (b[1] - a[1]) / long;
    return { a, b, long, ux, uy, nx: uy, ny: -ux };
  });
}

function offsetRing(ring, walls, d) {
  const n = ring.length;
  return ring.map((p, i) => {
    const w0 = walls[(i + n - 1) % n], w1 = walls[i];
    const det = w0.nx * w1.ny - w0.ny * w1.nx;
    if (Math.abs(det) < 1e-4) return [p[0] + w1.nx * d, p[1] + w1.ny * d];
    const mx = w0.nx + w1.nx, my = w0.ny + w1.ny, dot = w0.nx * w1.nx + w0.ny * w1.ny;
    const k = d / Math.max(0.35, 1 + dot);
    const lim = Math.min(Math.abs(d) * 2.2, Math.hypot(mx * k, my * k));
    const ml = Math.hypot(mx, my) || 1;
    return [p[0] + (mx / ml) * lim * Math.sign(d), p[1] + (my / ml) * lim * Math.sign(d)];
  });
}

function edgeDist(x, y, walls) {
  let best = 1e9;
  for (const w of walls) {
    const t = Math.max(0, Math.min(w.long, (x - w.a[0]) * w.ux + (y - w.a[1]) * w.uy));
    const d = Math.hypot(x - (w.a[0] + w.ux * t), y - (w.a[1] + w.uy * t));
    if (d < best) best = d;
  }
  return best;
}

// ── 창문 (깊이 있는 알루미늄·PVC 미닫이창 + 짝별 유리) ──

function buildWindow(solid, glass, wallMesh, w, s0, s1, h0, h1, { luck, seed, pvc, panes, floor, back }) {
  const deep = 0.22, wallConcrete = [5, seed, 0, 0];
  quad3(wallMesh, onWall(w, s0, -deep, h0), onWall(w, s0, 0, h0), onWall(w, s0, 0, h1), onWall(w, s0, -deep, h1), [[0, h0, 9, -1], [deep, h0, 9, -1], [deep, h1, 9, -1], [0, h1, 9, -1]], wallConcrete, [w.ux, w.uy, 0]);
  quad3(wallMesh, onWall(w, s1, 0, h0), onWall(w, s1, -deep, h0), onWall(w, s1, -deep, h1), onWall(w, s1, 0, h1), [[0, h0, 9, -1], [deep, h0, 9, -1], [deep, h1, 9, -1], [0, h1, 9, -1]], wallConcrete, [-w.ux, -w.uy, 0]);
  quad3(wallMesh, onWall(w, s0, 0, h1), onWall(w, s1, 0, h1), onWall(w, s1, -deep, h1), onWall(w, s0, -deep, h1), [[s0, 0, 9, -1], [s1, 0, 9, -1], [s1, deep, 9, -1], [s0, deep, 9, -1]], wallConcrete, [0, 0, -1]);
  quad3(wallMesh, onWall(w, s0, -deep, h0), onWall(w, s1, -deep, h0), onWall(w, s1, 0, h0), onWall(w, s0, 0, h0), [[s0, -deep, 9, -1], [s1, -deep, 9, -1], [s1, 0, 9, -1], [s0, 0, 9, -1]], wallConcrete, [0, 0, 1]);
  const sillOut = back ? 0.08 : 0.055;
  wallBox(wallMesh, w, s0 - 0.04, s1 + 0.04, h0 - 0.05, h0 + 0.005, -0.02, sillOut, wallConcrete, 1 | 4 | 8 | 16 | 32);

  const bronze = !pvc && luck() < 0.24;
  const frameCol = pvc ? paint("#EAEAE4") : bronze ? steel("#524A42") : steel("#A2A6A4");
  const railCol = pvc ? paint("#C2C2BC") : steel("#6C7070");
  const fw = pvc ? 0.068 : 0.044, fd = 0.125, fo = -0.105;
  solidBox(solid, w, s0, s1, h0, h0 + fw, fo - fd, fo, frameCol, 1 | 16);
  solidBox(solid, w, s0, s1, h1 - fw, h1 + 0.01, fo - fd, fo, frameCol, 1 | 32);
  solidBox(solid, w, s0, s0 + fw, h0 + fw, h1 - fw, fo - fd, fo, frameCol, 1 | 8);
  solidBox(solid, w, s1 - fw, s1, h0 + fw, h1 - fw, fo - fd, fo, frameCol, 1 | 4);
  solidBox(solid, w, s0 + fw, s1 - fw, h0 + fw, h0 + fw + 0.015, fo - 0.028, fo - 0.016, railCol, 1 | 16);
  solidBox(solid, w, s0 + fw, s1 - fw, h0 + fw, h0 + fw + 0.015, fo - 0.068, fo - 0.056, railCol, 1 | 16);

  const inS0 = s0 + fw, inS1 = s1 - fw, inH0 = h0 + fw, inH1 = h1 - fw;
  const each = (inS1 - inS0) / panes, st = pvc ? 0.048 : 0.032;
  const unitLit = luck() < (floor === 2 ? 0.62 : floor === 3 ? 0.46 : 0.32) ? 0.65 + luck() * 0.78 : 0;
  const unitTemp = luck();
  const unitMode = luck();
  const openIdx = luck() < 0.16 ? Math.floor(luck() * panes) : -1;
  const hasFan = back && panes >= 2 && luck() < 0.24;

  for (let k = 0; k < panes; k++) {
    const a = inS0 + k * each - (k > 0 ? 0.008 : 0), b = inS0 + (k + 1) * each + (k < panes - 1 ? 0.008 : 0);
    const track = k % 2 === 0 ? fo - 0.022 : fo - 0.062;
    const isOpen = k === openIdx && panes >= 2;
    const shift = isOpen ? (k === 0 ? each * 0.48 : -each * 0.48) : 0;

    const sa = Math.max(inS0, Math.min(inS1 - 0.12, a + shift)), sb = Math.max(sa + 0.1, Math.min(inS1, b + shift));
    solidBox(solid, w, sa, sb, inH0, inH0 + st, track - 0.014, track + 0.012, frameCol, 1 | 16);
    solidBox(solid, w, sa, sb, inH1 - st, inH1, track - 0.014, track + 0.012, frameCol, 1 | 32);
    solidBox(solid, w, sa, sa + st, inH0 + st, inH1 - st, track - 0.014, track + 0.012, frameCol, 1 | 8);
    solidBox(solid, w, sb - st, sb, inH0 + st, inH1 - st, track - 0.014, track + 0.012, frameCol, 1 | 4);

    let style = 0;
    const r = luck();
    if (isOpen) style = 6;
    else if (unitMode < 0.22) style = r < 0.72 ? 3 : 2;
    else if (unitMode < 0.42) style = r < 0.65 ? 2 : 0;
    else if (unitMode < 0.60) style = r < 0.7 ? 1 : 2;
    else if (unitMode < 0.74) style = r < 0.6 ? 5 : 0;
    else if (unitMode < 0.84) style = r < 0.55 ? 4 : 5;
    else style = r < 0.45 ? 0 : r < 0.7 ? 2 : 1;

    const pSeed = (seed * 37.3 + k * 7.13 + floor * 13.7) % 97;
    const gOut = isOpen ? fo - 0.088 : track - 0.004;
    const gs0 = isOpen ? a + st * 0.5 : sa + st, gs1 = isOpen ? b - st * 0.5 : sb - st;
    const pw = Math.max(0.05, gs1 - gs0), ph = Math.max(0.05, inH1 - inH0 - st * 2);
    const p0 = onWall(w, gs0, gOut, inH0 + st), p1 = onWall(w, gs1, gOut, inH0 + st);
    const p2 = onWall(w, gs1, gOut, inH1 - st), p3 = onWall(w, gs0, gOut, inH1 - st);
    quad3(glass, p0, p1, p2, p3, [[0, 0, pw, ph], [pw, 0, pw, ph], [pw, ph, pw, ph], [0, ph, pw, ph]], [style, pSeed, unitLit, unitTemp], [w.nx, w.ny, 0]);

    if (hasFan && k === panes - 1 && !isOpen) {
      const fz0 = inH1 - st - 0.36, fz1 = inH1 - st - 0.02, fs0 = gs0 + 0.04, fs1 = Math.min(gs1 - 0.04, fs0 + 0.34);
      if (fs1 - fs0 > 0.22) {
        solidBox(solid, w, fs0, fs1, fz0, fz1, track - 0.01, track + 0.06, paint("#8D8B82"), 1 | 4 | 8 | 16 | 32);
        solidBox(solid, w, fs0 + 0.04, fs1 - 0.04, fz0 + 0.04, fz1 - 0.04, track + 0.06, track + 0.072, paint("#2F3130"), 1);
      }
    }
  }

  if (luck() < (back ? 0.34 : 0.14)) {
    const barCol = luck() < 0.5 ? steel("#858988") : paint("#5B4539");
    const bo = back ? -0.04 : -0.065;
    for (const z of [h0 + 0.16, h1 - 0.16]) solidBox(solid, w, s0 + 0.02, s1 - 0.02, z - 0.01, z + 0.01, bo - 0.008, bo + 0.008, barCol, 1 | 16);
    const nb = Math.max(4, Math.round((s1 - s0) / 0.23));
    for (let j = 1; j < nb; j++) {
      const sx = s0 + ((s1 - s0) * j) / nb;
      solidBox(solid, w, sx - 0.008, sx + 0.008, h0 + 0.02, h1 - 0.02, bo - 0.008, bo + 0.008, barCol, 1 | 4);
    }
  }
}

// ── 설비: 실외기, 배관, 주방 덕트, 위성 안테나, 계량기함, 출입구, 철제 계단 ──

function wallAC(solid, w, s, h, luck, tall = false) {
  const aged = luck();
  const body = aged < 0.30 ? paint("#D2D1CA") : aged < 0.70 ? paint("#C3B9A3") : paint("#B5A88C");
  const topCol = aged < 0.30 ? paint("#BAB9B2") : paint("#A49B87");
  const rust = paint("#68412C"), dark = paint("#2A2C2F"), ringCol = steel("#7E8284"), grille = steel("#585C5E");
  const W = tall ? 0.86 : 0.78 + luck() * 0.12, H = tall ? 0.92 : 0.54 + luck() * 0.08, D = 0.34;
  const o0 = 0.06, o1 = o0 + D;
  for (const dx of [-W * 0.36, W * 0.36]) {
    solidBox(solid, w, s + dx - 0.02, s + dx + 0.02, h - 0.04, h, 0, o1 + 0.04, rust, 1 | 4 | 8 | 32);
    solid.rod(onWall(w, s + dx, 0.02, h - 0.30), onWall(w, s + dx, o1 - 0.03, h - 0.02), 0.014, 0.014, rust, 4);
  }
  solidBox(solid, w, s - W / 2, s + W / 2, h, h + H, o0, o1, body, 1 | 4 | 8 | 32);
  solidBox(solid, w, s - W / 2 - 0.01, s + W / 2 + 0.01, h + H, h + H + 0.018, o0 - 0.005, o1 + 0.008, topCol, 1 | 4 | 8 | 16);
  const fans = tall ? [h + H * 0.28, h + H * 0.72] : [h + H * 0.52];
  const fr = Math.min(H * 0.37, W * 0.27);
  for (const fz of fans) {
    const fc = s - W * 0.12;
    wallDisc(solid, w, fc, fz, o1 + 0.004, fr * 1.08, ringCol, 10);
    wallDisc(solid, w, fc, fz, o1 + 0.009, fr * 0.94, dark, 10);
    for (const k of [-0.55, 0, 0.55]) {
      const half = fr * Math.sqrt(Math.max(0.1, 1 - k * k)) * 0.92;
      solidBox(solid, w, fc - half, fc + half, fz + fr * k - 0.007, fz + fr * k + 0.007, o1 + 0.010, o1 + 0.015, grille, 1);
    }
    wallDisc(solid, w, fc, fz, o1 + 0.016, fr * 0.22, grille, 6);
  }
  solidBox(solid, w, s + W * 0.26, s + W * 0.44, h + H * 0.18, h + H * 0.78, o1, o1 + 0.008, paint("#AEA696"), 1);
  const px = s + W / 2 + 0.04;
  solid.rod(onWall(w, px - 0.04, o0 + 0.12, h + 0.14), onWall(w, px + 0.06, 0.035, h + 0.10), 0.024, 0.024, paint("#282A2D"), 4);
  solid.rod(onWall(w, px + 0.06, 0.035, h + 0.10), onWall(w, px + 0.06, 0.035, h - 0.24), 0.022, 0.022, paint("#282A2D"), 4);
  solid.rod(onWall(w, px + 0.06, 0.035, h - 0.24), onWall(w, px + 0.06, -0.02, h - 0.24), 0.022, 0.022, paint("#282A2D"), 4);
}

function wallPipe(solid, w, s, h0, h1, out, r, col, clamps = 5) {
  solid.rod(onWall(w, s, out, h0), onWall(w, s, out, h1), r, r, col, 4);
  const clamp = paint("#494846");
  for (let i = 1; i < clamps; i++) {
    const z = h0 + ((h1 - h0) * i) / clamps;
    solidBox(solid, w, s - r - 0.015, s + r + 0.015, z - 0.014, z + 0.014, 0, out + r + 0.01, clamp, 1 | 4 | 8);
  }
}

function kitchenDuct(solid, w, s, base, top, luck) {
  const galv = steel("#9BA0A3"), dark = steel("#565B5E"), band = steel("#7B8083");
  const W = 0.42, D = 0.32, o0 = 0.06, o1 = o0 + D;
  solidBox(solid, w, s - W / 2, s + W / 2, base + 2.3, top + 1.05, o0, o1, galv, 1 | 4 | 8 | 16 | 32);
  solidBox(solid, w, s - W / 2, s + W / 2, base + 2.3, base + 2.75, -0.02, o0, galv, 4 | 8 | 16 | 32);
  for (let z = base + 3.2; z < top + 0.7; z += 2.2) {
    solidBox(solid, w, s - W / 2 - 0.025, s + W / 2 + 0.025, z - 0.022, z + 0.022, o0 - 0.01, o1 + 0.025, band, 1 | 4 | 8 | 16);
    solidBox(solid, w, s - W / 2 - 0.08, s + W / 2 + 0.08, z - 0.018, z + 0.018, 0, o0 + 0.02, dark, 1 | 4 | 8);
  }
  solidBox(solid, w, s - W * 0.62, s + W * 0.62, top + 1.05, top + 1.52, o0 - 0.06, o1 + 0.16, galv, 1 | 2 | 4 | 8 | 16 | 32);
  solidBox(solid, w, s - W * 0.56, s + W * 0.56, top + 1.1, top + 1.46, o1 + 0.16, o1 + 0.18, paint("#252729"), 1);
  if (luck() < 0.65) solid.rod(onWall(w, s, o0 + D * 0.5, base + 2.1), onWall(w, s, o0 + D * 0.5, base + 2.32), 0.08, 0.08, paint("#58524A"), 5);
}

function wallVentHood(solid, w, s, h) {
  const galv = steel("#868B8E"), dark = paint("#2A2B2A");
  solidBox(solid, w, s - 0.20, s + 0.20, h - 0.18, h + 0.18, 0, 0.24, galv, 1 | 4 | 8 | 16);
  solidBox(solid, w, s - 0.16, s + 0.16, h - 0.18, h - 0.15, 0.04, 0.22, dark, 32);
}

function satDish(solid, p, nx, ny, luck) {
  const dish = paint("#CFD0CA"), rust = paint("#6B4E3C"), arm = steel("#686C70");
  const yaw = Math.atan2(nx, ny) + (luck() - 0.5) * 0.7;
  const d = unit3([Math.sin(yaw), Math.cos(yaw), 0.42]);
  const up = unit3(cross3(cross3(d, [0, 0, 1]), d)), right = unit3(cross3(d, up));
  const c = add3(p, mul3(d, 0.22));
  solid.rod(p, add3(p, [0, 0, 0.26]), 0.02, 0.02, rust, 4);
  solid.rod(add3(p, [0, 0, 0.22]), c, 0.016, 0.016, rust, 4);
  const R = 0.32, ctr = add3(c, mul3(d, -0.05));
  const rim = Array.from({ length: 8 }, (_, k) => {
    const a = (k / 8) * TAU;
    return add3(c, add3(mul3(right, Math.cos(a) * R), mul3(up, Math.sin(a) * R)));
  });
  for (let k = 0; k < 8; k++) {
    const a = rim[k], b = rim[(k + 1) % 8], nF = unit3(cross3(sub3(a, ctr), sub3(b, ctr)));
    const q0 = solid.point(ctr[0], ctr[2], ctr[1], nF[0], nF[2], nF[1], 0, 0, 1, 0, dish);
    const q1 = solid.point(a[0], a[2], a[1], nF[0], nF[2], nF[1], 1, 0, 1, 0, dish);
    const q2 = solid.point(b[0], b[2], b[1], nF[0], nF[2], nF[1], 1, 1, 1, 0, dish);
    solid.face(q0, q1, q2);
    const nB = mul3(nF, -1);
    const r0 = solid.point(ctr[0], ctr[2], ctr[1], nB[0], nB[2], nB[1], 0, 0, 1, 0, paint("#9EA09C"));
    const r1 = solid.point(b[0], b[2], b[1], nB[0], nB[2], nB[1], 1, 1, 1, 0, paint("#9EA09C"));
    const r2 = solid.point(a[0], a[2], a[1], nB[0], nB[2], nB[1], 1, 0, 1, 0, paint("#9EA09C"));
    solid.face(r0, r1, r2);
  }
  const lnb = add3(c, add3(mul3(d, 0.32), mul3(up, -0.06)));
  solid.rod(add3(c, mul3(up, -R * 0.85)), lnb, 0.009, 0.009, arm, 4);
  solid.rod(lnb, add3(lnb, mul3(d, -0.06)), 0.025, 0.02, paint("#3A3C3E"), 4);
}

function meterBoxes(solid, w, s, base, count, luck) {
  const boxCol = paint("#9E9E96"), dark = paint("#2E3032"), pipe = steel("#6F7376");
  for (let i = 0; i < count; i++) {
    const sx = s + i * 0.62, bw = 0.52, bh = 0.72 + (i % 2) * 0.16, h0 = base + 1.05;
    solidBox(solid, w, sx - bw / 2, sx + bw / 2, h0, h0 + bh, 0, 0.20, boxCol, 1 | 4 | 8 | 16 | 32);
    solidBox(solid, w, sx - bw / 2 - 0.015, sx + bw / 2 + 0.015, h0 + bh, h0 + bh + 0.025, 0, 0.23, paint("#7A7C78"), 1 | 4 | 8 | 16);
    solidBox(solid, w, sx - 0.12, sx + 0.12, h0 + bh * 0.48, h0 + bh * 0.74, 0.20, 0.21, dark, 1);
    solidBox(solid, w, sx - 0.16, sx + 0.16, h0 + bh * 0.22, h0 + bh * 0.30, 0.20, 0.208, paint("#D4A62A"), 1);
    wallPipe(solid, w, sx - 0.12, base, h0, 0.06, 0.018, pipe, 2);
    wallPipe(solid, w, sx + 0.10, h0 + bh, base + 3.45 + luck() * 0.6, 0.06, 0.018, pipe, 3);
  }
}

function buildEntrance(solid, glass, wallMesh, w, s0, s1, base, first, seed, luck) {
  const mid = (s0 + s1) / 2, dw = Math.min(2.3, (s1 - s0) - 0.6), a = mid - dw / 2, b = mid + dw / 2;
  const tileLook = [3, seed, 1, 0], concLook = [5, seed, 0, 0];
  wallBox(wallMesh, w, s0, a, base, base + 2.85, -0.02, 0.06, tileLook, 1 | 4 | 8 | 16);
  wallBox(wallMesh, w, b, s1, base, base + 2.85, -0.02, 0.06, tileLook, 1 | 4 | 8 | 16);
  wallBox(wallMesh, w, a, b, base + 2.55, base + 2.85, -0.02, 0.06, tileLook, 1 | 16 | 32);
  wallBox(wallMesh, w, s0 - 0.18, s1 + 0.18, base + 2.85, base + 3.06, 0, 1.02, concLook, 1 | 4 | 8 | 16 | 32);
  solidBox(solid, w, mid - 0.45, mid + 0.45, base + 2.80, base + 2.85, 0.38, 0.50, paint("#F2F5E8", 1.35), 1 | 4 | 8 | 32);
  wallBox(wallMesh, w, a - 0.22, b + 0.22, base, base + 0.16, 0, 0.88, concLook, 1 | 4 | 8 | 16);
  wallBox(wallMesh, w, a - 0.12, b + 0.12, base + 0.16, base + 0.30, 0, 0.50, concLook, 1 | 4 | 8 | 16);
  const deep = 0.55;
  quad3(wallMesh, onWall(w, a, -deep, base + 0.3), onWall(w, a, 0, base + 0.3), onWall(w, a, 0, base + 2.55), onWall(w, a, -deep, base + 2.55), [[0, 0, 9, -1], [deep, 0, 9, -1], [deep, 2.25, 9, -1], [0, 2.25, 9, -1]], tileLook, [w.ux, w.uy, 0]);
  quad3(wallMesh, onWall(w, b, 0, base + 0.3), onWall(w, b, -deep, base + 0.3), onWall(w, b, -deep, base + 2.55), onWall(w, b, 0, base + 2.55), [[0, 0, 9, -1], [deep, 0, 9, -1], [deep, 2.25, 9, -1], [0, 2.25, 9, -1]], tileLook, [-w.ux, -w.uy, 0]);
  quad3(wallMesh, onWall(w, a, 0, base + 2.55), onWall(w, b, 0, base + 2.55), onWall(w, b, -deep, base + 2.55), onWall(w, a, -deep, base + 2.55), [[0, 0, 9, -1], [dw, 0, 9, -1], [dw, deep, 9, -1], [0, deep, 9, -1]], concLook, [0, 0, -1]);
  const alu = steel("#9A9E9C"), dh = base + 2.15, doorO = -deep + 0.05;
  solidBox(solid, w, a, b, base + 0.3, base + 0.46, doorO - 0.03, doorO + 0.03, alu, 1 | 16);
  solidBox(solid, w, a, b, dh - 0.06, dh + 0.04, doorO - 0.03, doorO + 0.03, alu, 1 | 16 | 32);
  solidBox(solid, w, a, b, base + 2.49, base + 2.55, doorO - 0.03, doorO + 0.03, alu, 1 | 32);
  for (const sx of [a + 0.04, mid - 0.03, mid + 0.03, b - 0.04]) solidBox(solid, w, sx - 0.035, sx + 0.035, base + 0.3, base + 2.55, doorO - 0.03, doorO + 0.03, alu, 1 | 4 | 8);
  for (const dx of [-0.14, 0.14]) solid.rod(onWall(w, mid + dx, doorO + 0.07, base + 1.05), onWall(w, mid + dx, doorO + 0.07, base + 1.48), 0.015, 0.015, steel("#C0C4C2"), 4);
  const p0 = onWall(w, a + 0.07, doorO, base + 0.46), p1 = onWall(w, b - 0.07, doorO, base + 0.46);
  const p2 = onWall(w, b - 0.07, doorO, base + 2.49), p3 = onWall(w, a + 0.07, doorO, base + 2.49);
  const gw = dw - 0.14, gh = 2.03;
  quad3(glass, p0, p1, p2, p3, [[0, 0, gw, gh], [gw, 0, gw, gh], [gw, gh, gw, gh], [0, gh, gw, gh]], [0, seed * 19 + luck(), 1.25, 0.85], [w.nx, w.ny, 0]);
  wallQuad(wallMesh, w, s0, s1, base + 2.85, first, 0, [0, seed, 9, -1]);
}

function exteriorStair(solid, w, sCenter, base, first, story, n, roof) {
  const frame = steel("#4B5456"), rust = paint("#6E4832"), tread = steel("#42484A"), doorCol = paint("#545E60");
  const W = 4.6, D = 2.05, s0 = sCenter - W / 2, s1 = sCenter + W / 2, o0 = 0.04, o1 = o0 + D, oMid = o0 + D * 0.5;
  const levels = [base, first];
  for (let f = 1; f < n; f++) levels.push(first + f * story);
  levels.push(roof);

  solidBox(solid, w, s0 - 0.15, s1 + 0.15, base - 0.1, base + 0.08, 0, o1 + 0.15, stone("#8A8882"), 1 | 4 | 8 | 16);
  for (const sx of [s0 + 0.08, s1 - 0.08]) for (const ox of [o0 + 0.08, o1 - 0.08]) {
    solidBox(solid, w, sx - 0.06, sx + 0.06, base, roof + 1.05, ox - 0.06, ox + 0.06, frame, 1 | 2 | 4 | 8);
  }
  const rail = (a, b) => {
    solid.rod(a, b, 0.022, 0.022, frame, 4);
    solid.rod([a[0], a[1], a[2] - 0.45], [b[0], b[1], b[2] - 0.45], 0.014, 0.014, rust, 4);
  };
  const flight = (sa, sb, ha, hb, oa, ob) => {
    const steps = 8;
    for (const ox of [oa + 0.05, ob - 0.05]) solid.rod(onWall(w, sa, ox, ha - 0.05), onWall(w, sb, ox, hb - 0.05), 0.045, 0.045, frame, 4);
    for (let k = 0; k < steps; k++) {
      const t = (k + 0.5) / steps, sx = sa + (sb - sa) * t, hz = ha + (hb - ha) * t;
      solidBox(solid, w, sx - 0.14, sx + 0.14, hz - 0.035, hz, oa + 0.04, ob - 0.04, tread, 1 | 16 | 32);
    }
    rail(onWall(w, sa, ob - 0.04, ha + 0.96), onWall(w, sb, ob - 0.04, hb + 0.96));
    if (Math.abs((oa + ob) * 0.5 - oMid) > 0.1) rail(onWall(w, sa, oa + 0.04, ha + 0.96), onWall(w, sb, oa + 0.04, hb + 0.96));
  };

  for (let i = 0; i < levels.length - 1; i++) {
    const hA = levels[i], hB = levels[i + 1], hM = (hA + hB) * 0.5;
    solidBox(solid, w, s1 - 1.15, s1, hM - 0.08, hM, o0, o1, frame, 1 | 2 | 4 | 8 | 16 | 32);
    rail(onWall(w, s1 - 0.04, o0 + 0.05, hM + 0.96), onWall(w, s1 - 0.04, o1 - 0.05, hM + 0.96));
    rail(onWall(w, s1 - 1.15, o1 - 0.05, hM + 0.96), onWall(w, s1 - 0.04, o1 - 0.05, hM + 0.96));
    solidBox(solid, w, s0, s0 + 1.35, hB - 0.08, hB, o0, o1, frame, 1 | 2 | 4 | 8 | 16 | 32);
    rail(onWall(w, s0 + 0.04, o0 + 0.05, hB + 0.96), onWall(w, s0 + 0.04, o1 - 0.05, hB + 0.96));
    rail(onWall(w, s0 + 0.04, o1 - 0.05, hB + 0.96), onWall(w, s0 + 1.35, o1 - 0.05, hB + 0.96));
    if (i < levels.length - 2) {
      const ds = s0 + 0.68;
      solidBox(solid, w, ds - 0.46, ds + 0.46, hB, hB + 2.02, -0.02, 0.055, doorCol, 1 | 4 | 8 | 16);
      solidBox(solid, w, ds - 0.42, ds + 0.42, hB + 0.04, hB + 1.98, 0.055, 0.07, paint("#667072"), 1);
      solidBox(solid, w, ds - 0.14, ds + 0.14, hB + 2.08, hB + 2.20, 0, 0.12, paint("#FFE8B8", 1.3), 1 | 4 | 8 | 32);
    }
    flight(s0 + 1.32, s1 - 1.12, hA, hM, o0 + 0.04, oMid - 0.02);
    flight(s1 - 1.12, s0 + 1.32, hM, hB, oMid + 0.02, o1 - 0.04);
  }
}

// ── 옥상 설비 (계단실 옥탑, 환기통, 물탱크, 실외기 무더기, 원형 환풍기, 덕트, 잡동사니) ──

function roofUnit(solid, x, y, h, dir, luck, big = false) {
  const c = dir[0], s = dir[1], at = (a, b) => [x + c * a - s * b, y + s * a + c * b];
  const aged = luck();
  const body = aged < 0.34 ? paint("#D4D3CC") : aged < 0.72 ? paint("#C2B9A4") : paint("#B3A98F");
  const lid = paint("#ABA9A2"), dark = paint("#282B2D"), block = stone("#87857E"), pipe = paint("#27292C");
  const W = big ? 1.38 : 0.92, D = big ? 0.62 : 0.40, H = big ? 1.54 : 0.80 + luck() * 0.36;
  solid.box(x, y, dir, W + 0.08, D + 0.06, h, h + 0.14, block, false);
  solid.box(x, y, dir, W, D, h + 0.14, h + 0.14 + H, body, false, lid);
  solid.box(...at(-W * 0.08, D / 2 + 0.01), dir, W * 0.62, 0.018, h + 0.14 + H * 0.18, h + 0.14 + H * 0.86, dark, false);
  if (big) solid.box(x, y, dir, W * 0.56, D * 0.56, h + 0.14 + H, h + 0.16 + H, dark, false);
  const p0 = at(W * 0.52, -0.05), p1 = at(W * 0.52, -0.78);
  solid.rod([...p0, h + 0.38], [...p1, h + 0.16], 0.028, 0.028, pipe, 4);
}

function roofVentBox(solid, x, y, h, dir) {
  solid.box(x, y, dir, 1.35, 1.05, h, h + 0.78, paint("#38665C"), false, paint("#2E554D"));
  solid.box(x, y, dir, 1.48, 1.18, h + 0.78, h + 0.90, steel("#586260"), false);
}

function yellowTank(solid, x, y, h, dir, r = 0.88, tall = 1.8) {
  const yellow = paint("#D8A628"), darkY = paint("#B6851A"), rust = paint("#684836"), black = paint("#25272A");
  const baseH = h + 0.6;
  for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]) {
    const px = x + dir[0] * a - dir[1] * b, py = y + dir[1] * a + dir[0] * b;
    solid.box(px, py, dir, 0.09, 0.09, h, baseH, rust, false);
  }
  solid.box(x, y, dir, r * 1.68, r * 1.68, baseH - 0.06, baseH, rust, true);
  solid.rod([x, y, baseH], [x, y, baseH + tall * 0.35], r, r * 0.96, yellow, 9);
  solid.rod([x, y, baseH + tall * 0.35], [x, y, baseH + tall * 0.43], r * 0.96, r * 1.03, darkY, 9);
  solid.rod([x, y, baseH + tall * 0.43], [x, y, baseH + tall * 0.95], r * 1.03, r, yellow, 9);
  solid.rod([x, y, baseH + tall * 0.95], [x, y, baseH + tall + 0.24], r, r * 0.34, yellow, 9);
  solid.rod([x, y, baseH + tall + 0.24], [x, y, baseH + tall + 0.36], 0.28, 0.26, black, 6);
  const px = x + dir[0] * (r + 0.18), py = y + dir[1] * (r + 0.18);
  solid.rod([px, py, h], [px, py, baseH + tall * 0.85], 0.036, 0.036, steel("#7E8488"), 4);
  solid.rod([px, py, baseH + tall * 0.85], [x + dir[0] * r * 0.6, y + dir[1] * r * 0.6, baseH + tall * 0.85], 0.036, 0.036, steel("#7E8488"), 4);
}

function steelTank(solid, x, y, h, dir, r = 1.08, tall = 2.15) {
  const sts = steel("#BCC3C8"), band = steel("#8C949A"), stand = paint("#5E534B");
  const baseH = h + 0.65;
  solid.box(x, y, dir, r * 1.75, r * 1.75, h, baseH, stand, false);
  solid.rod([x, y, baseH], [x, y, baseH + tall], r, r, sts, 10);
  for (const f of [0.33, 0.66]) solid.rod([x, y, baseH + tall * f - 0.03], [x, y, baseH + tall * f + 0.03], r + 0.025, r + 0.025, band, 10);
  solid.rod([x, y, baseH + tall], [x, y, baseH + tall + 0.38], r, 0.18, sts, 10);
  for (const s of [-0.18, 0.18]) {
    const lx = x + dir[0] * (r + 0.15) - dir[1] * s, ly = y + dir[1] * (r + 0.15) + dir[0] * s;
    solid.rod([lx, ly, h], [lx, ly, baseH + tall + 0.28], 0.018, 0.018, band, 4);
  }
  for (let z = h + 0.40; z < baseH + tall + 0.15; z += 0.44) {
    const a = [x + dir[0] * (r + 0.15) - dir[1] * 0.18, y + dir[1] * (r + 0.15) + dir[0] * 0.18, z];
    const b = [x + dir[0] * (r + 0.15) + dir[1] * 0.18, y + dir[1] * (r + 0.15) - dir[0] * 0.18, z];
    solid.rod(a, b, 0.012, 0.012, band, 4);
  }
}

function whirlyVent(solid, x, y, h, dir) {
  const galv = steel("#AEB4B8"), dark = steel("#6C7276");
  solid.box(x, y, dir, 0.62, 0.62, h, h + 0.42, dark, false);
  solid.rod([x, y, h + 0.42], [x, y, h + 0.78], 0.22, 0.21, galv, 7);
  solid.rod([x, y, h + 0.78], [x, y, h + 0.96], 0.21, 0.36, galv, 9);
  solid.rod([x, y, h + 0.96], [x, y, h + 1.16], 0.36, 0.28, dark, 9);
  solid.rod([x, y, h + 1.16], [x, y, h + 1.26], 0.28, 0.08, galv, 9);
}

function penthouse(wallMesh, solid, x, y, roof, dir, long, deep, tall, seed) {
  const c = dir[0], s = dir[1];
  const corner = (a, b) => [x + (c * a * long) / 2 - (s * b * deep) / 2, y + (s * a * long) / 2 + (c * b * deep) / 2];
  const pring = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  const pwalls = makeWalls(pring);
  pwalls.forEach((pw, idx) => {
    wallQuad(wallMesh, pw, 0, pw.long, roof, roof + tall, 0, [0, seed + idx * 0.17, 9, 1]);
    wallBox(wallMesh, pw, -0.22, pw.long + 0.22, roof + tall, roof + tall + 0.22, -0.1, 0.26, [5, seed, 0, 0], 1 | 4 | 8 | 16 | 32);
    if (idx === 0) {
      const m = pw.long * 0.5;
      solidBox(solid, pw, m - 0.50, m + 0.50, roof + 0.12, roof + 2.12, -0.02, 0.08, paint("#50605E"), 1 | 4 | 8 | 16);
      solidBox(solid, pw, m - 0.58, m + 0.58, roof, roof + 0.12, 0, 0.48, stone("#8A8882"), 1 | 4 | 8 | 16);
      solidBox(solid, pw, m - 0.14, m + 0.14, roof + 2.20, roof + 2.32, 0, 0.12, paint("#FFF0CC", 1.2), 1 | 4 | 8 | 32);
    } else if (idx === 1) {
      const m = pw.long * 0.5;
      for (const ds of [-0.18, 0.18]) solid.rod(onWall(pw, m + ds, 0.14, roof + 0.1), onWall(pw, m + ds, 0.14, roof + tall + 0.4), 0.016, 0.016, steel("#686C6E"), 4);
      for (let z = roof + 0.4; z < roof + tall + 0.1; z += 0.44) solid.rod(onWall(pw, m - 0.18, 0.14, z), onWall(pw, m + 0.18, 0.14, z), 0.012, 0.012, steel("#686C6E"), 4);
    } else if (idx === 2) {
      const m = pw.long * 0.5;
      solidBox(solid, pw, m - 0.55, m + 0.55, roof + tall - 0.9, roof + tall - 0.34, 0, 0.07, steel("#5E6466"), 1 | 4 | 8 | 16 | 32);
    }
  });
  const topRing = offsetRing(pring, pwalls, 0.22);
  const firstIdx = wallMesh.count;
  topRing.forEach(([px, py]) => wallMesh.point(px, roof + tall + 0.22, py, 0, 1, 0, px, py, 0, 0.9, [1, seed + 0.4, 0, 0]));
  for (const [a, b, c2] of ShapeUtils.triangulateShape(topRing.map(([px, py]) => new Vector2(px, py)), [])) wallMesh.face(firstIdx + a, firstIdx + b, firstIdx + c2);
}

function roofJunk(solid, x, y, h, dir, luck) {
  const pick = luck();
  const c = dir[0], s = dir[1], at = (a, b) => [x + c * a - s * b, y + s * a + c * b];
  if (pick < 0.35) {
    const cols = [paint("#2E5C96"), paint("#B84232"), paint("#C99E2C"), paint("#4B7B58")];
    const n = 2 + Math.floor(luck() * 3);
    for (let i = 0; i < n; i++) {
      const [px, py] = at((i % 2) * 0.52, Math.floor(i / 2) * 0.42);
      solid.box(px, py, dir, 0.48, 0.38, h, h + 0.32 + (i === 0 ? 0.30 : 0), cols[Math.floor(luck() * cols.length)], false);
    }
  } else if (pick < 0.62) {
    solid.rod([x, y, h], [x, y, h + 0.90], 0.30, 0.30, paint(luck() < 0.5 ? "#3E5C6E" : "#7A4C34"), 6);
    const [px, py] = at(0.60, 0.22);
    solid.rod([px, py, h], [px, py, h + 0.42], 0.18, 0.18, paint("#C5C2B6"), 5);
  } else if (pick < 0.84) {
    solid.box(x, y, dir, 1.35, 0.85, h, h + 0.48, stone("#8A8780"), false);
    solid.box(...at(0.14, 0.10), [c * 0.96 - s * 0.28, s * 0.96 + c * 0.28], 1.6, 0.26, h + 0.48, h + 0.58, paint("#8D7356", MADE.wood), true);
  } else {
    const pole = steel("#7E8285");
    solid.box(x, y, dir, 0.48, 0.48, h, h + 0.28, stone("#8A8882"), false);
    solid.rod([x, y, h + 0.28], [x, y, h + 4.1], 0.036, 0.024, pole, 4);
    for (const z of [2.9, 3.65]) solid.rod([...at(-0.68, 0), h + z], [...at(0.68, 0), h + z], 0.014, 0.014, pole, 4);
    solid.rod([...at(0, -0.5), h + 3.3], [...at(0, 0.5), h + 3.3], 0.014, 0.014, pole, 4);
  }
}

// 벽과 유리의 재료. floor: [땅, 1층 천장, 한 층, 키]
export function mallMaterials(floor, wear = wearTexture()) {
  const wallMat = dress(new MeshLambertMaterial(), "oldWall", {
    uniforms: { ...matter, uWear: { value: wear }, uFloor: { value: new Vector4(...floor) } },
    vertexHead: PILE_HEAD, vertex: PILE_VERTEX, head: PILE_FRAGMENT + OLD_WALL_HEAD, color: OLD_WALL_COLOR, light: OLD_WALL_LIGHT,
  });
  const glassMat = dress(new MeshLambertMaterial(), "oldGlass", {
    vertexHead: PILE_HEAD, vertex: PILE_VERTEX, head: PILE_FRAGMENT + OLD_GLASS_HEAD, color: OLD_GLASS_COLOR, light: OLD_GLASS_LIGHT,
  });
  return { wall: wallMat, glass: glassMat, wear };
}

// ── 본체 조립 ───────────────────────────────────────────────

export function buildOldMall(kit, { ring, base = 0, height = 12.5, seed = 0.42 }) {
  const luck = dice(seed), solid = kit.solid;
  const walls = makeWalls(ring);
  const top = base + height;
  const first = base + Math.min(3.70, height * 0.34);
  const parapet = 0.72;
  const roof = top - parapet;
  const n = 3;
  const story = (roof - first) / n;

  const wallMesh = new Pile(16000);
  const glassMesh = new Pile(4000);

  const maxLong = Math.max(...walls.map((w) => w.long));
  const longestBack = walls.reduce((best, w, i) => (w.long > maxLong * 0.65 && w.ny > 0.25 && (!best || w.ny > best.w.ny) ? { w, i } : best), null);
  const stairWallIdx = longestBack ? longestBack.i : walls.reduce((bi, w, i) => (w.ny > walls[bi].ny ? i : bi), 0);

  // 모서리가 정확히 맞물리는 초록 골함석 처마 고리
  const eTop = top + 0.04, eBot = top - 0.92, eOut = 0.54;
  const eavesTop = offsetRing(ring, walls, 0.04);
  const eavesBot = offsetRing(ring, walls, eOut);
  const eavesLip = offsetRing(ring, walls, eOut + 0.03);
  const eavesBack = offsetRing(ring, walls, 0);

  walls.forEach((w, wi) => {
    const wSeed = (seed * 19.3 + wi * 3.17) % 10;
    const street = w.ny < 0.22;
    const isBack = wi === stairWallIdx;
    const blank = w.long < 2.6;
    const wn = (wi + 1) % walls.length;

    wallQuad(wallMesh, w, 0, w.long, base - 0.8, base + 0.02, 0, [5, wSeed, 0, 0]);

    // 초록 골함석 처마와 밑면·빗물받이 띠
    const ep0 = [eavesBot[wi][0], eavesBot[wi][1], eBot], ep1 = [eavesBot[wn][0], eavesBot[wn][1], eBot];
    const ep2 = [eavesTop[wn][0], eavesTop[wn][1], eTop], ep3 = [eavesTop[wi][0], eavesTop[wi][1], eTop];
    const ebLen = Math.hypot(ep1[0] - ep0[0], ep1[1] - ep0[1]);
    quad3(wallMesh, ep0, ep1, ep2, ep3, [[0, 0, 0, 0], [ebLen, 0, 0, 0], [ebLen, 1.10, 0, 0], [0, 1.10, 0, 0]], [2, wSeed, 0, 0]);
    quad3(wallMesh, [eavesBack[wi][0], eavesBack[wi][1], eBot], [eavesBack[wn][0], eavesBack[wn][1], eBot], ep1, ep0, [[0, 0, 9, -1], [w.long, 0, 9, -1], [w.long, eOut, 9, -1], [0, eOut, 9, -1]], [5, wSeed, 0, 0], [0, 0, -1]);
    quad3(solid, [eavesLip[wi][0], eavesLip[wi][1], eBot - 0.06], [eavesLip[wn][0], eavesLip[wn][1], eBot - 0.06], [eavesLip[wn][0], eavesLip[wn][1], eBot + 0.03], [eavesLip[wi][0], eavesLip[wi][1], eBot + 0.03], [[0, 0, 1, 0], [ebLen, 0, 1, 0], [ebLen, 0.09, 1, 0], [0, 0.09, 1, 0]], steel("#32524F"), [w.nx, w.ny, 0]);

    if (blank) {
      wallQuad(wallMesh, w, 0, w.long, base, top, 0, [0, wSeed, 9, -1]);
      wallQuad(wallMesh, w, 0, w.long, roof, top, -0.24, [0, wSeed, 9, -1], 9, 9, -1, -1, true);
      return;
    }

    const bays1 = Math.max(1, Math.round(w.long / 5.2));
    const step1 = w.long / bays1;
    const stairS = isBack && w.long > 14 ? w.long * (0.28 + luck() * 0.14) : -100;
    const nearStair = (s0, s1) => isBack && s1 > stairS - 2.65 && s0 < stairS + 2.65;

    // 1층 조립
    for (let k = 0; k < bays1; k++) {
      const s0 = k * step1, s1 = (k + 1) * step1;
      const isEntrance = !street && !nearStair(s0, s1) && ((isBack && k === Math.floor(bays1 * 0.72)) || (!isBack && k === Math.floor(bays1 * 0.5)));

      if (street) {
        const pL = k === 0 ? 0.28 : 0.12, pR = k === bays1 - 1 ? 0.28 : 0.12;
        wallBox(wallMesh, w, s0, s0 + pL, base, base + 2.75, -0.02, 0.05, [3, wSeed + k * 0.3, 1, 0], 1 | 4 | 8 | 16);
        wallBox(wallMesh, w, s1 - pR, s1, base, base + 2.75, -0.02, 0.05, [3, wSeed + (k + 1) * 0.3, 1, 0], 1 | 4 | 8 | 16);
        wallBox(wallMesh, w, s0 + pL, s1 - pR, base, base + 0.15, -0.02, 0.042, [5, wSeed, 0, 0], 1 | 16);
        wallBox(wallMesh, w, s0 + pL, s1 - pR, base + 2.58, base + 2.75, -0.02, 0.052, [4, wSeed + k * 0.2, luck(), 0], 1 | 32);
        solidBox(solid, w, s0 + pL + 0.02, s1 - pR - 0.02, base + 2.55, base + 2.58, -0.02, 0.036, paint("#26282A"), 1 | 32);
        const shopRoll = luck();
        if (shopRoll < 0.36) {
          wallQuad(wallMesh, w, s0 + pL, s1 - pR, base + 0.15, base + 2.58, -0.10, [4, wSeed + k * 0.7, luck(), 0]);
        } else {
          const halfShut = shopRoll < 0.58;
          const topG = halfShut ? base + 1.65 : base + 2.56;
          if (halfShut) wallQuad(wallMesh, w, s0 + pL, s1 - pR, topG, base + 2.58, -0.08, [4, wSeed + k * 0.8, luck(), 0]);
          const g0 = onWall(w, s0 + pL + 0.04, -0.09, base + 0.16), g1 = onWall(w, s1 - pR - 0.04, -0.09, base + 0.16);
          const g2 = onWall(w, s1 - pR - 0.04, -0.09, topG), g3 = onWall(w, s0 + pL + 0.04, -0.09, topG);
          const gw = s1 - s0 - pL - pR - 0.08, gh = topG - (base + 0.16);
          quad3(glassMesh, g0, g1, g2, g3, [[0, 0, gw, gh], [gw, 0, gw, gh], [gw, gh, gw, gh], [0, gh, gw, gh]], [shopRoll < 0.8 ? 0 : 1, wSeed + k * 5.1, luck() < 0.7 ? 1.05 : 0, 0.78], [w.nx, w.ny, 0]);
        }
        wallQuad(wallMesh, w, s0, s1, base + 2.75, first, 0, [0, wSeed, 9, -1]);
      } else if (isEntrance) {
        buildEntrance(solid, glassMesh, wallMesh, w, s0, s1, base, first, wSeed + k * 0.4, luck);
      } else if (nearStair(s0, s1)) {
        wallQuad(wallMesh, w, s0, s1, base, first, 0, [0, wSeed, 9, -1]);
      } else {
        const r = luck();
        if (r < 0.52) {
          const pad = 0.55;
          wallQuad(wallMesh, w, s0, s0 + pad, base, first, 0, [0, wSeed, 9, -1]);
          wallQuad(wallMesh, w, s1 - pad, s1, base, first, 0, [0, wSeed, 9, -1]);
          wallQuad(wallMesh, w, s0 + pad, s1 - pad, base + 2.65, first, 0, [0, wSeed, 9, -1]);
          wallBox(wallMesh, w, s0 + pad, s1 - pad, base + 2.45, base + 2.68, -0.02, 0.08, [4, wSeed + k, 0.2, 0], 1 | 4 | 8 | 16 | 32);
          wallQuad(wallMesh, w, s0 + pad, s1 - pad, base + 0.06, base + 2.45, -0.10, [4, wSeed + k * 0.9, luck(), 0]);
          quad3(wallMesh, onWall(w, s0 + pad, -0.10, base), onWall(w, s0 + pad, 0, base), onWall(w, s0 + pad, 0, base + 2.45), onWall(w, s0 + pad, -0.10, base + 2.45), [[0, 0, 9, -1], [0.1, 0, 9, -1], [0.1, 2.45, 9, -1], [0, 2.45, 9, -1]], [5, wSeed, 0, 0], [w.ux, w.uy, 0]);
          quad3(wallMesh, onWall(w, s1 - pad, 0, base), onWall(w, s1 - pad, -0.10, base), onWall(w, s1 - pad, -0.10, base + 2.45), onWall(w, s1 - pad, 0, base + 2.45), [[0, 0, 9, -1], [0.1, 0, 9, -1], [0.1, 2.45, 9, -1], [0, 2.45, 9, -1]], [5, wSeed, 0, 0], [-w.ux, -w.uy, 0]);
        } else {
          wallQuad(wallMesh, w, s0, s1, base, first, 0, [0, wSeed, 9, -1]);
          if (r > 0.68) meterBoxes(solid, w, (s0 + s1) * 0.5 - 0.65, base, 2 + Math.floor(luck() * 2), luck);
          else if (luck() < 0.6) wallVentHood(solid, w, (s0 + s1) * 0.5, base + 2.35);
        }
      }
    }

    // 양쪽 모서리 기둥 (2~4층 건물 모서리에 굵직한 콘크리트 기둥 입체감 부여, 돌출 0.052m)
    wallBox(wallMesh, w, 0, 0.28, first, roof, -0.01, 0.052, [0, wSeed, 9, -1], 1 | 8);
    wallBox(wallMesh, w, w.long - 0.28, w.long, first, roof, -0.01, 0.052, [0, wSeed + 0.5, 9, -1], 1 | 4);

    // 2~4층 조립 (0~0.95m 간판 띠 비움, 창 1.00~2.45m)
    const baysU = bays1, stepU = w.long / baysU;
    for (let f = 0; f < n; f++) {
      const fy = first + f * story, fTop = fy + story;
      const winH0 = fy + 1.00, winH1 = Math.min(fTop - 0.16, fy + 2.45);
      // 층간 수평 슬래브 돌출 띠 (돌출 0.04m — 0.06m 한도 내, 사진 22의 층간 그림자선)
      wallBox(wallMesh, w, 0, w.long, fy - 0.08, fy + 0.02, -0.01, 0.042, [5, wSeed + f * 0.2, 0, 0], 1 | 16 | 32);

      for (let k = 0; k < baysU; k++) {
        const s0 = k * stepU, s1 = (k + 1) * stepU;
        if (k > 0) wallBox(wallMesh, w, s0 - 0.18, s0 + 0.18, fy, fTop, -0.01, 0.052, [0, wSeed + k * 0.11, 9, -1], 1 | 4 | 8);

        if (nearStair(s0, s1)) {
          wallQuad(wallMesh, w, s0, s1, fy, fTop, 0, [0, wSeed, 9, -1]);
          continue;
        }

        const smallWin = !street && luck() < 0.24;
        const marginL = smallWin ? 1.15 : 0.38, marginR = smallWin ? 1.35 : 0.38;
        const ws0 = s0 + marginL, ws1 = s1 - marginR;
        if (ws1 - ws0 <= 0.9) {
          wallQuad(wallMesh, w, s0, s1, fy, fTop, 0, [0, wSeed, 9, -1]);
          continue;
        }

        const midW = (ws0 + ws1) * 0.5;
        const hasACBelow = !street && luck() < 0.48;
        const acS = hasACBelow ? ws0 + 0.55 + luck() * Math.max(0.2, ws1 - ws0 - 1.1) : -99;
        const pierAC = street && luck() < 0.28;
        const sidePierAC = !street && smallWin && luck() < 0.55;
        const rustCenter = hasACBelow ? acS : pierAC ? s0 + 0.56 : -99;
        const rustAt = (sx) => (rustCenter > -50 ? Math.abs(sx - rustCenter) : -1);

        wallQuad(wallMesh, w, s0, ws0, fy, winH0, 0, [0, wSeed, 9, -1], ws0 - s0, 0, rustAt(s0), rustAt(ws0));
        wallQuad(wallMesh, w, ws0, midW, fy, winH0, 0, [0, wSeed, 9, -1], 0, midW - ws0, rustAt(ws0), rustAt(midW));
        wallQuad(wallMesh, w, midW, ws1, fy, winH0, 0, [0, wSeed, 9, -1], ws1 - midW, 0, rustAt(midW), rustAt(ws1));
        wallQuad(wallMesh, w, ws1, s1, fy, winH0, 0, [0, wSeed, 9, -1], 0, s1 - ws1, rustAt(ws1), rustAt(s1));

        wallQuad(wallMesh, w, s0, ws0, winH0, winH1, 0, [0, wSeed, 9, -1]);
        wallQuad(wallMesh, w, ws1, s1, winH0, winH1, 0, [0, wSeed, 9, -1]);
        wallQuad(wallMesh, w, s0, s1, winH1, fTop, 0, [0, wSeed, 9, -1]);

        const pvc = luck() < 0.20;
        const panes = smallWin ? 2 : ws1 - ws0 > 3.6 ? (luck() < 0.45 ? 4 : 3) : (luck() < 0.5 ? 3 : 2);
        buildWindow(solid, glassMesh, wallMesh, w, ws0, ws1, winH0, winH1, { luck, seed: wSeed + f * 3.1 + k * 0.73, pvc, panes, floor: f + 2, back: !street });

        if (pierAC) wallAC(solid, w, s0 + 0.56, fy + 1.02, luck, false);
        else if (hasACBelow) wallAC(solid, w, acS, fy + 0.26, luck, false);
        if (sidePierAC) wallAC(solid, w, ws1 + 0.65, fy + 1.02, luck, true);

        if (!street && luck() < 0.16) wallVentHood(solid, w, s1 - 0.24, fy + 2.15);
        if (f >= 1 && luck() < (street ? 0.05 : 0.09)) satDish(solid, onWall(w, s0 + 0.24, 0.08, fy + 1.55), w.nx, w.ny, luck);
      }
    }

    // 옥상 난간벽(파라펫)
    wallQuad(wallMesh, w, 0, w.long, roof, top, 0, [0, wSeed, 9, -1]);
    wallQuad(wallMesh, w, 0, w.long, roof, top, -0.28, [0, wSeed, 9, -1], 9, 9, -1, -1, true);
    wallBox(wallMesh, w, -0.02, w.long + 0.02, top, top + 0.08, -0.30, 0.06, [5, wSeed, 0, 0], 1 | 2 | 16 | 32);

    // 빗물 홈통 + 길쪽 기둥에 바짝 붙은 낡은 전선관 (0.055m 이하)
    const bayStep = Math.max(2, Math.round(bays1 / Math.max(1, Math.round(w.long / 20))));
    for (let k = 0; k <= bays1; k += bayStep) {
      const ds = k === 0 ? 0.14 : k >= bays1 ? w.long - 0.14 : k * step1;
      if (nearStair(ds - 0.4, ds + 0.4)) continue;
      const outP = street ? 0.032 : 0.065, rad = street ? 0.024 : 0.042;
      wallPipe(solid, w, ds, base + 0.18, eBot - 0.02, outP, rad, steel("#787D80"), 5);
      solid.rod(onWall(w, ds, outP, eBot - 0.02), onWall(w, ds, eOut - 0.06, eBot - 0.02), rad, rad, steel("#787D80"), 4);
    }
    if (street) {
      for (let k = 1; k < bays1; k += 4) {
        const ps = k * step1 + 0.13;
        wallPipe(solid, w, ps, base + 0.3, roof - 0.1, 0.036, 0.015, paint("#282A2C"), 4);
      }
    }

    if (!street) {
      const gBay = Math.max(1, Math.floor(bays1 * (isBack ? 0.14 : 0.25)));
      const gs = gBay * step1;
      if (!nearStair(gs - 0.5, gs + 0.5)) {
        const gasCol = paint("#C8A234");
        wallPipe(solid, w, gs, base + 0.15, roof - 0.35, 0.075, 0.034, gasCol, 6);
        solidBox(solid, w, gs - 0.16, gs + 0.16, base + 0.95, base + 1.35, 0, 0.14, paint("#969894"), 1 | 4 | 8 | 16);
        for (let f = 0; f < n; f++) {
          const gy = first + f * story + 0.18;
          solid.rod(onWall(w, gs, 0.075, gy), onWall(w, Math.min(w.long - 0.6, gs + 10.2), 0.075, gy), 0.022, 0.022, gasCol, 4);
        }
      }
      for (let k = 2; k < bays1; k += 3) {
        const ps = k * step1 + 0.12;
        if (nearStair(ps - 0.5, ps + 0.5)) continue;
        wallPipe(solid, w, ps, base + 0.25, roof + 0.05, 0.05, 0.026, paint("#26282B"), 5);
        wallPipe(solid, w, ps + 0.06, base + 1.1, roof - 0.2, 0.045, 0.015, paint("#4A4C4F"), 4);
      }
    }
    if (isBack) {
      for (const frac of [0.16, 0.56, 0.84]) {
        const ds = Math.round(bays1 * frac) * step1;
        if (Math.abs(ds - stairS) > 3.6 && ds > 1.5 && ds < w.long - 1.5) kitchenDuct(solid, w, ds, base, top, luck);
      }
      if (stairS > 0) exteriorStair(solid, w, stairS, base, first, story, n, roof);
    }
  });

  // ── 2. 옥상 바닥 (초록 우레탄, 오목 다각형도 대응)과 설비 군집 ──
  const innerRing = offsetRing(ring, walls, -0.26);
  const rStart = wallMesh.count;
  innerRing.forEach(([px, py]) => {
    const ed = edgeDist(px, py, walls);
    wallMesh.point(px, roof, py, 0, 1, 0, px, py, 0, ed, [1, seed, 0, 0]);
  });
  for (const [a, b, c] of ShapeUtils.triangulateShape(innerRing.map(([px, py]) => new Vector2(px, py)), [])) {
    wallMesh.face(rStart + a, rStart + b, rStart + c);
  }

  const mainWall = walls.reduce((a, b) => (b.long > a.long ? b : a));
  const dir = [mainWall.ux, mainWall.uy], perp = [-mainWall.uy, mainWall.ux];
  const origin = ring[0];
  const proj = ring.map(([x, y]) => [(x - origin[0]) * dir[0] + (y - origin[1]) * dir[1], (x - origin[0]) * perp[0] + (y - origin[1]) * perp[1]]);
  const uMin = Math.min(...proj.map((p) => p[0])), uMax = Math.max(...proj.map((p) => p[0]));
  const vMin = Math.min(...proj.map((p) => p[1])), vMax = Math.max(...proj.map((p) => p[1]));
  const toXY = (u, v) => [origin[0] + dir[0] * u + perp[0] * v, origin[1] + dir[1] * u + perp[1] * v];
  const safe = (x, y, margin = 1.6) => inside(x, y, ring) && edgeDist(x, y, walls) >= margin;

  // 옥상 연속 신축줄눈 콘크리트 턱 (오목 다각형에서도 빈 공간을 가로지르지 않게 5점 검사)
  const spanU = uMax - uMin, spanV = vMax - vMin, vMid = (vMin + vMax) * 0.5;
  const lineSafe = (u0, v0, u1, v1, m = 1.0) => [0, 0.25, 0.5, 0.75, 1].every((t) => safe(...toXY(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t), m));
  for (let u = uMin + 17; u < uMax - 12; u += 18) {
    if (lineSafe(u, vMin + 1.2, u, vMax - 1.2, 0.9)) {
      const [px, py] = toXY(u, vMid);
      solid.box(px, py, dir, 0.28, spanV - 2.4, roof, roof + 0.22, stone("#7B7A74"), false);
    }
  }

  const houses = spanU > 45 ? [uMin + spanU * 0.24, uMin + spanU * 0.72] : [uMin + spanU * 0.5];
  const occupied = [];
  const free = (x, y, rad) => safe(x, y, rad + 0.5) && occupied.every(([ox, oy, or]) => Math.hypot(x - ox, y - oy) > rad + or);

  // 계단실 옥탑 + 물탱크 군집 + 탱크 연결 배관
  houses.forEach((hu, hi) => {
    const [hx, hy] = toXY(hu, vMid + (hi % 2 ? 2.2 : -1.8));
    if (safe(hx, hy, 3.4)) {
      penthouse(wallMesh, solid, hx, hy, roof, dir, 5.8, 4.4, 2.95, seed + hi * 1.9);
      occupied.push([hx, hy, 3.8]);
      const offsets = hi === 0 ? [[4.8, 0.8, 0], [6.8, 0.8, 1], [5.8, -1.6, 0]] : [[4.8, -0.8, 1], [6.9, -0.8, 0], [4.8, 1.5, 0]];
      let prevTank = null;
      for (const [du, dv, isSts] of offsets) {
        const [tx, ty] = toXY(hu + du, vMid + (hi % 2 ? 2.2 : -1.8) + dv);
        if (free(tx, ty, 1.1)) {
          if (isSts) steelTank(solid, tx, ty, roof, dir, 1.05, 2.15);
          else yellowTank(solid, tx, ty, roof, dir, 0.85, 1.75);
          if (prevTank) solid.rod([prevTank[0], prevTank[1], roof + 0.35], [tx, ty, roof + 0.35], 0.036, 0.036, steel("#7E8488"), 4);
          prevTank = [tx, ty];
          occupied.push([tx, ty, 1.25]);
        }
      }
    }
  });

  // 구반포 상가 옥상의 초록 사각 환기구 박스 줄
  for (let u = uMin + 9; u < uMax - 8; u += 13.5) {
    const [bx, by] = toXY(u, vMin + 6.2);
    if (free(bx, by, 1.0)) { roofVentBox(solid, bx, by, roof, dir); occupied.push([bx, by, 1.1]); }
  }

  // 옥상 줄지어 선 실외기 (2~4대씩 무리 지어 배치)
  for (const vOff of [vMin + 2.0, vMax - 2.0, vMid + 5.5]) {
    let u = uMin + 3.0;
    while (u < uMax - 3.5) {
      const groupN = 2 + Math.floor(luck() * 3);
      for (let g = 0; g < groupN; g++) {
        const [ax, ay] = toXY(u + g * 1.38, vOff + (luck() - 0.5) * 0.25);
        if (free(ax, ay, 0.65)) {
          roofUnit(solid, ax, ay, roof, dir, luck, g === 0 && luck() < 0.45);
          occupied.push([ax, ay, 0.65]);
        }
      }
      u += groupN * 1.38 + 4.2 + luck() * 5.8;
    }
  }

  // 원형 회전 환풍기 (벤틸레이터)
  for (let u = uMin + 6.5; u < uMax - 5; u += 9.2) {
    const [vx, vy] = toXY(u + (luck() - 0.5) * 2.0, vMid + (luck() - 0.5) * (spanV * 0.45));
    if (free(vx, vy, 0.85)) { whirlyVent(solid, vx, vy, roof, dir); occupied.push([vx, vy, 0.85]); }
  }

  // 옥상 바닥 배관과 대형 함석 덕트 (플랜지 띠 포함, 오목 다각형 안전 검사)
  for (let k = 0; k < 3; k++) {
    const vLine = vMin + spanV * (0.24 + k * 0.26);
    if (lineSafe(uMin + 4, vLine, uMax - 4, vLine, 1.4)) {
      const a = toXY(uMin + 4, vLine), b = toXY(uMax - 4, vLine);
      solid.rod([a[0], a[1], roof + 0.16], [b[0], b[1], roof + 0.16], 0.045, 0.045, steel("#7C8284"), 4);
      if (k === 1) {
        const dLen = spanU * 0.36, dMidU = (uMin + uMax) * 0.5;
        const [dx, dy] = toXY(dMidU, vLine);
        solid.box(dx, dy, dir, dLen, 0.46, roof + 0.08, roof + 0.48, steel("#90969A"), false);
        for (let du = -dLen * 0.45; du <= dLen * 0.46; du += 3.2) {
          const [fx, fy] = toXY(dMidU + du, vLine);
          solid.box(fx, fy, dir, 0.06, 0.52, roof + 0.06, roof + 0.52, steel("#6F7578"), false);
        }
      }
    }
  }

  // 잡동사니와 안테나
  for (let i = 0; i < 22; i++) {
    const u = uMin + 2.5 + luck() * Math.max(1, spanU - 5);
    const v = vMin + 2.5 + luck() * Math.max(1, spanV - 5);
    const [jx, jy] = toXY(u, v);
    if (free(jx, jy, 1.0)) { roofJunk(solid, jx, jy, roof, dir, luck); occupied.push([jx, jy, 1.0]); }
  }

  // 옥상 난간 위 녹슨 안전 난간과 옥상 위성 안테나
  const railCol = steel("#585D60");
  walls.forEach((w, wi) => {
    if (w.long < 10) return;
    const o = -0.14;
    solid.rod(onWall(w, 0.5, o, top + 0.48), onWall(w, w.long - 0.5, o, top + 0.48), 0.018, 0.018, railCol, 4);
    for (let s = 0.5; s <= w.long - 0.4; s += 5.2) solid.rod(onWall(w, s, o, top), onWall(w, s, o, top + 0.50), 0.018, 0.018, railCol, 4);
    if (wi % 2 === 1) satDish(solid, onWall(w, w.long * (0.28 + luck() * 0.44), o, top + 0.06), w.nx, w.ny, luck);
  });

  // ── 3. 재질 2개와 그룹 ──
  const { wall: wallMat, glass: glassMat, wear } = mallMaterials([base, first, story, height]);

  const group = new Group();
  const body = new Mesh(wallMesh.geometry(), wallMat);
  body.castShadow = body.receiveShadow = true;
  body.userData.textures = [wear];
  const panes = new Mesh(glassMesh.geometry(), glassMat);
  panes.receiveShadow = true;
  group.add(body, panes);

  const plan = { kit: "arcade", paint: "arcade", foot: "shop", seed, base, top, first, story, n, walls };
  return { group, plan };
}
