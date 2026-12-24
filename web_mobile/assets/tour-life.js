// 3D 임장에서 살아 있는 것과 거리의 물건: 나무, 덤불, 풀, 가로등, 의자, 사람, 차.
// 사람과 차는 거리 함수(SDF)로 모양을 정의하고 겉면을 떠내서 만든다. 내려받는 모델 파일이 없다.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, DoubleSide, DynamicDrawUsage, EqualStencilFunc, IncrementStencilOp,
  InstancedBufferAttribute, InstancedMesh, KeepStencilOp, LinearFilter, Mesh, MeshDepthMaterial, MeshLambertMaterial, NearestFilter, RGBAFormat,
  ShaderMaterial, ShadowMaterial, FloatType,
} from "./vendor/three.js?v=188b";
import { AIR, air, dress, SHADE } from "./tour-air.js?v=20261224e";
import { across, Pile, rgb, stuffMaterial } from "./tour-world.js?v=20261224e";

function dice(seed) { // 늘 같은 순서가 나오는 주사위
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// 여러 개를 한 번에 그리는 덩어리. 놓는 자리는 옮김, 크기, 방향만 쓴다
class Herd {
  constructor(geometry, material, most, { shadow = false } = {}) {
    this.mesh = new InstancedMesh(geometry, material, most);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = shadow;
    this.luck = new InstancedBufferAttribute(new Float32Array(most * 4), 4);
    this.luck.setUsage(DynamicDrawUsage);
    geometry.setAttribute("aLuck", this.luck);
    this.most = most;
  }

  clear() { this.mesh.count = 0; }

  add(x, h, y, size, turn, a = 0, b = 0, c = 0, d = 0, tall = size) {
    const i = this.mesh.count;
    if (i >= this.most) return;
    const m = this.mesh.instanceMatrix.array, o = i * 16, cos = Math.cos(turn) * size, sin = Math.sin(turn) * size;
    m[o] = cos; m[o + 1] = 0; m[o + 2] = -sin; m[o + 3] = 0;
    m[o + 4] = 0; m[o + 5] = tall; m[o + 6] = 0; m[o + 7] = 0;
    m[o + 8] = sin; m[o + 9] = 0; m[o + 10] = cos; m[o + 11] = 0;
    m[o + 12] = x; m[o + 13] = h; m[o + 14] = -y; m[o + 15] = 1;
    this.luck.array.set([a, b, c, d], i * 4);
    this.mesh.count++;
  }

  done() {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.luck.needsUpdate = true;
    this.mesh.visible = this.mesh.count > 0;
  }
}

// ── 나무 ────────────────────────────────────────────────────

// 잎 그림: 빨강은 밝기, 초록은 잎이 있는 곳. 색은 셰이더가 계절에 맞춰 입힌다
function leafSheet() {
  const canvas = document.createElement("canvas"), size = 256, ctx = canvas.getContext("2d"), luck = dice(5);
  canvas.width = size * 2;
  canvas.height = size;
  ctx.fillStyle = "rgb(84,0,0)"; // 잎 가장자리가 밝게 번지지 않게 어둡게 깐다
  ctx.fillRect(0, 0, size * 2, size);
  const tone = (v) => `rgb(${Math.round(v)},255,0)`;
  for (let i = 0; i < 190; i++) { // 넓은 잎 한 무더기
    const r = Math.sqrt(luck()) * 104, a = luck() * 6.3, far = r / 104;
    ctx.save();
    ctx.translate(size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r);
    ctx.rotate(luck() * 6.3);
    ctx.fillStyle = tone(mix(70, 245, luck()) * mix(0.8, 1, far));
    ctx.beginPath();
    ctx.ellipse(0, 0, mix(7, 13, luck()), mix(3.6, 6.4, luck()), 0, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  ctx.lineCap = "round";
  for (let i = 0; i < 46; i++) { // 솔잎 다발
    const r = Math.sqrt(luck()) * 82, a = luck() * 6.3, x = size * 1.5 + Math.cos(a) * r, y = size / 2 + Math.sin(a) * r;
    for (let k = 0; k < 15; k++) {
      const b = luck() * 6.3, l = mix(20, 40, luck());
      ctx.strokeStyle = tone(mix(60, 240, luck()));
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l);
      ctx.stroke();
    }
  }
  return canvas;
}

// 키가 1인 나무 하나. 잎은 네모 카드를 공처럼 둘러 붙이고, 방향은 공의 바깥을 보게 해서 둥글게 빛난다
function treeGeometry(kind, cards, seed) {
  const luck = dice(seed), at = [], normal = [], uv = [], tone = [], index = [], drawn = [];
  const stick = (a, b, ra, rb, sides = 6) => {
    const n = at.length / 3, dir = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...dir), up = dir.map((v) => v / l);
    const side = Math.abs(up[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const u = [up[1] * side[2] - up[2] * side[1], up[2] * side[0] - up[0] * side[2], up[0] * side[1] - up[1] * side[0]], ul = Math.hypot(...u);
    const p = u.map((v) => v / ul), q = [up[1] * p[2] - up[2] * p[1], up[2] * p[0] - up[0] * p[2], up[0] * p[1] - up[1] * p[0]];
    for (let k = 0; k <= sides; k++) {
      const c = Math.cos((k / sides) * Math.PI * 2), s = Math.sin((k / sides) * Math.PI * 2);
      const out = p.map((v, j) => v * c + q[j] * s);
      for (const [end, r] of [[a, ra], [b, rb]]) { at.push(...end.map((v, j) => v + out[j] * r)); normal.push(...out); uv.push(0, 0); tone.push(-1); }
      if (k < sides) { const i = n + k * 2; index.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
    }
  };
  const leaf = (c, size, face, soft, shade) => { // 가운데, 크기, 카드가 보는 쪽, 빛을 받는 방향, 밝기
    const n = at.length / 3, l = Math.hypot(...face), f = face.map((v) => v / l), spin = luck() * 6.3;
    const side = Math.abs(f[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    let u = [f[1] * side[2] - f[2] * side[1], f[2] * side[0] - f[0] * side[2], f[0] * side[1] - f[1] * side[0]];
    const ul = Math.hypot(...u); u = u.map((v) => v / ul);
    const v = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]], cs = Math.cos(spin), sn = Math.sin(spin);
    const a = u.map((x, j) => (x * cs + v[j] * sn) * size), b = u.map((x, j) => (v[j] * cs - x * sn) * size);
    for (const [s, t] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      at.push(...c.map((x, j) => x + a[j] * s + b[j] * t));
      normal.push(...soft);
      uv.push((kind === "pine" ? 0.5 : 0) + (s + 0.5) / 2, t + 0.5);
      tone.push(shade);
    }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    drawn.push({ c, a, b, shade });
  };
  if (kind === "pine") { // 소나무: 높고 휜 줄기 위에 납작한 솔잎 뭉치
    const bend = [[0, 0, 0], [0.03, 0.3, 0.01], [-0.015, 0.55, 0.03], [0.02, 0.8, 0]];
    bend.slice(1).forEach((b, i) => stick(bend[i], b, 0.022 - i * 0.005, 0.017 - i * 0.005));
    const puffs = [[0.02, 0.93, 0, 0.17], [0.17, 0.8, 0.05, 0.15], [-0.17, 0.77, 0.08, 0.15], [0.02, 0.76, -0.18, 0.15], [-0.08, 0.86, 0.13, 0.13], [0.2, 0.66, -0.1, 0.12], [-0.2, 0.63, -0.08, 0.12], [0.08, 0.68, 0.2, 0.11]];
    for (const [x, y, z, r] of puffs) {
      stick([x * 0.15, y - 0.1, z * 0.15], [x, y - 0.02, z], 0.008, 0.003, 4);
      for (let i = 0; i < cards / puffs.length; i++) {
        const a = luck() * 6.3, q = Math.sqrt(luck()) * r, h = (luck() - 0.35) * r * 0.5;
        const soft = [Math.cos(a) * q * 2.2, 0.35 + h * 3, Math.sin(a) * q * 2.2], sl = Math.hypot(...soft);
        leaf([x + Math.cos(a) * q, y + h, z + Math.sin(a) * q], r * mix(1, 1.35, luck()), [luck() - 0.5, 0.55 + luck() * 0.8, luck() - 0.5], soft.map((v) => v / sl), 0.62 + 0.38 * ease(-0.05, 0.06, h) + (y - 0.75) * 0.3);
      }
    }
  } else if (kind === "bush") {
    for (let i = 0; i < cards; i++) {
      const a = luck() * 6.3, t = Math.acos(luck()), r = 0.36 * mix(0.5, 1, Math.sqrt(luck())), d = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
      leaf([d[0] * r * 1.15, 0.12 + d[1] * r * 1.5, d[2] * r * 1.15], mix(0.3, 0.42, luck()), [d[0] + luck() - 0.5, d[1] + luck() - 0.5, d[2] + luck() - 0.5], [d[0], d[1] * 0.7 + 0.5, d[2]], 0.5 + 0.5 * d[1]);
    }
  } else {
    stick([0, 0, 0], [0.01, 0.42, 0.005], 0.024, 0.014, 7);
    const core = [0, 0.65, 0];
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4, r = 0.17 + 0.06 * luck(); stick([0.008, 0.3 + i * 0.03, 0.004], [Math.cos(a) * r, 0.58 + 0.12 * luck(), Math.sin(a) * r], 0.01, 0.004, 4); }
    for (let i = 0; i < cards; i++) {
      const y = 1 - (2 * (i + 0.5)) / cards, a = i * 2.39996 + luck() * 0.5, s = Math.sqrt(1 - y * y), d = [Math.cos(a) * s, y, Math.sin(a) * s];
      const r = mix(0.55, 1, Math.sqrt(luck())) * (1 + 0.16 * Math.sin(a * 3 + y * 4)), c = [core[0] + d[0] * r * 0.27, core[1] + d[1] * r * 0.29, core[2] + d[2] * r * 0.27];
      const soft = [d[0], d[1] * 0.8 + 0.35, d[2]], sl = Math.hypot(...soft);
      leaf(c, mix(0.19, 0.27, luck()), [d[0] + (luck() - 0.5) * 1.3, d[1] + (luck() - 0.5) * 1.3, d[2] + (luck() - 0.5) * 1.3], soft.map((v) => v / sl), mix(0.42, 1, r) * mix(0.68, 1, (d[1] + 1) / 2));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setAttribute("aTone", new BufferAttribute(new Float32Array(tone), 1));
  geometry.setIndex(index);
  return { geometry, drawn };
}

// 멀리 있는 나무는 옆에서 본 그림 한 장으로 바꾼다. 가까운 나무의 카드를 그대로 그려 모양이 이어진다
function treePicture(trees, sheet) {
  const canvas = document.createElement("canvas"), size = 256, ctx = canvas.getContext("2d");
  canvas.width = size * trees.length;
  canvas.height = size;
  ctx.fillStyle = "rgb(120,0,0)";
  ctx.fillRect(0, 0, canvas.width, size);
  const LEVELS = 7, sprites = [0, 1].map((k) => Array.from({ length: LEVELS }, (_, level) => { // 초록 채널을 투명도로 옮긴 잎 그림을 밝기별로
    const one = document.createElement("canvas"), s = sheet.height / 2;
    one.width = one.height = s;
    const c = one.getContext("2d");
    c.drawImage(sheet, k * sheet.height, 0, sheet.height, sheet.height, 0, 0, s, s);
    const image = c.getImageData(0, 0, s, s), d = image.data, light = (level + 1) / LEVELS;
    for (let i = 0; i < d.length; i += 4) { d[i] *= light; d[i + 3] = d[i + 1]; d[i + 1] = 255; }
    c.putImageData(image, 0, 0);
    return one;
  }));
  trees.forEach(({ drawn, pine }, k) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(k * size, 0, size, size);
    ctx.clip();
    ctx.translate((k + 0.5) * size, size);
    ctx.scale(size, -size);
    ctx.strokeStyle = "rgb(20,255,0)";
    ctx.lineWidth = 0.028;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(pine ? 0.02 : 0, pine ? 0.8 : 0.5);
    ctx.stroke();
    for (const { c, a, b, shade } of [...drawn].sort((p, q) => p.c[2] - q.c[2])) {
      ctx.save();
      ctx.transform(a[0], a[1], b[0], b[1], c[0], c[1]);
      ctx.drawImage(sprites[pine ? 1 : 0][Math.min(LEVELS - 1, Math.max(0, Math.round(shade * LEVELS) - 1))], -0.5, -0.5, 1, 1);
      ctx.restore();
    }
    ctx.restore();
  });
  return canvas;
}

const sheetOf = (canvas) => { const t = new CanvasTexture(canvas); t.anisotropy = 4; return t; };

const LEAF_TINT = /* glsl */ `
uniform sampler2D uLeaf;
uniform float uNear;
uniform vec3 uSeason; // 잎의 푸르름, 단풍, 앙상함
varying vec2 vLeaf;
varying float vTone;
varying vec4 vLuck;
vec3 leafColor(float luck, float pine) {
  vec3 green = mix(${rgb("#4E6B2C")}, ${rgb("#86A046")}, luck), fall = mix(${rgb("#C98A2E")}, ${rgb("#A8482A")}, step(.6, luck)), bare = mix(${rgb("#8A7A5C")}, ${rgb("#9C8A66")}, luck);
  vec3 c = mix(mix(green, fall, uSeason.y), bare, uSeason.z);
  return mix(c, mix(${rgb("#3E5A30")}, ${rgb("#54703A")}, luck), pine);
}`;

// 계절, 그리고 눈과 사람 사이를 가로막는 나무를 비켜 주는 거리(m)
export const season = { uSeason: { value: [1, 0, 0] }, uNear: { value: 1.5 } };

export class Trees {
  constructor(shape, ground, detail = 1) {
    const sheet = leafSheet();
    this.leaf = sheetOf(sheet);
    const round = treeGeometry("round", Math.round(92 * detail), 21), pine = treeGeometry("pine", Math.round(104 * detail), 9), bush = treeGeometry("bush", 30, 33);
    this.picture = sheetOf(treePicture([{ drawn: round.drawn }, { drawn: pine.drawn, pine: true }], sheet));
    const uniforms = { uLeaf: { value: this.leaf }, ...season };
    const vertexHead = `attribute float aTone; attribute vec4 aLuck; varying vec2 vLeaf; varying float vTone; varying vec4 vLuck;`;
    const sway = `vLeaf = uv; vTone = aTone; vLuck = aLuck;
      { vec3 o = instanceMatrix[3].xyz; float wind = sin(uTime * 1.1 + o.x * .13 + o.z * .1) * .6 + sin(uTime * 2.7 + o.x * .5 + position.y * 3.) * .4;
        transformed.xz += vec2(.013, .009) * wind * position.y * position.y + (aTone > 0. ? sin(uTime * 3.1 + position.zx * 21. + o.xz) * .0035 : vec2(0.)); }`;
    const cut = `float pine = step(.5, vLeaf.x);
      if (vTone > 0.) { vec4 t = texture2D(uLeaf, vLeaf); diffuseColor.a = t.g * mix(1., .55 + .45 * step(fract(vLuck.z * 91. + vTone * 37.), .35), uSeason.z * (1. - pine)); diffuseColor.rgb = leafColor(vLuck.x, pine) * (.45 + 1.05 * t.r) * vTone * (1. - .3 * vLuck.w); }
      else diffuseColor.rgb = mix(${rgb("#6A5847")}, ${rgb("#8A5E42")}, step(.5, vLuck.y));
      diffuseColor.a *= mix(.3, 1., smoothstep(uNear * .8, uNear + .6, distance(vAt, cameraPosition)));`;
    const material = dress(new MeshLambertMaterial({ side: DoubleSide, alphaTest: 0.42, alphaToCoverage: true }), "leaves", { uniforms, vertexHead: `uniform float uTime;${vertexHead}`, vertex: sway, head: LEAF_TINT, color: cut, light: THROUGH });
    // 잎은 앞뒤가 없으므로 뒷면에서도 바깥을 보는 방향을 그대로 쓴다
    const first = material.onBeforeCompile;
    material.onBeforeCompile = (s) => { first(s); s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); };
    this.near = [round, pine].map(({ geometry }) => new Herd(geometry, material, 700));
    this.bush = new Herd(bush.geometry, material, 1500);

    // 그림자는 나무 전부를 한 번만 그린다
    const depth = new MeshDepthMaterial({ side: DoubleSide, alphaTest: 0.4 });
    depth.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vLeaf; varying float vTone; attribute float aTone;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLeaf = uv; vTone = aTone;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vLeaf; varying float vTone; uniform sampler2D uLeaf; uniform vec3 uSeason;")
        .replace("#include <map_fragment>", "if (vTone > 0.) diffuseColor.a = texture2D(uLeaf, vLeaf).g * (1. - uSeason.z * .5 * step(vLeaf.x, .5));");
    };
    depth.customProgramCacheKey = () => "leaves-depth";
    this.shade = [round, pine].map(({ geometry }) => {
      const herd = new Herd(geometry.clone(), material, 4200, { shadow: true });
      herd.mesh.customDepthMaterial = depth;
      herd.mesh.layers.set(SHADE);
      return herd;
    });

    const card = new BufferGeometry();
    card.setAttribute("position", new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
    card.setAttribute("normal", new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    card.setIndex([0, 1, 2, 0, 2, 3]);
    this.far = new Herd(card, dress(new MeshLambertMaterial({ alphaTest: 0.4, alphaToCoverage: true, side: DoubleSide }), "far-trees", {
      uniforms: { uLeaf: { value: this.picture }, ...season },
      vertexHead: `attribute vec4 aLuck; varying vec2 vLeaf; varying float vTone; varying vec4 vLuck; varying vec3 vSide, vRise;`,
      vertex: `vec3 o = instanceMatrix[3].xyz, eye = normalize(cameraPosition - o - vec3(0., instanceMatrix[1].y * .6, 0.));
        vec3 side = normalize(vec3(eye.z, 0., -eye.x)), rise = normalize(mix(vec3(0., 1., 0.), cross(eye, side), smoothstep(.3, .75, eye.y)));
        vLeaf = vec2((position.x + .5) * .5 + (aLuck.y > .5 ? .5 : 0.), position.y); vTone = 1.; vLuck = aLuck; vSide = side; vRise = rise;
        transformed = side * position.x + rise * position.y; if (eye.y > .3) transformed.y += .1 * smoothstep(.3, .75, eye.y);`,
      head: LEAF_TINT + "varying vec3 vSide, vRise;",
      color: `vec4 t = texture2D(uLeaf, vLeaf); float pine = step(.5, vLuck.y);
        diffuseColor.a = t.g; diffuseColor.rgb = leafColor(vLuck.x, pine) * (.36 + 1.25 * t.r);
        if (vLeaf.y < .36) diffuseColor.rgb = mix(${rgb("#6A5847")}, diffuseColor.rgb, smoothstep(.28, .36, vLeaf.y));`,
      light: THROUGH,
    }), 6000);
    const flat = this.far.mesh.material.onBeforeCompile;
    this.far.mesh.material.onBeforeCompile = (s) => {
      flat(s);
      s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", `vec2 ball = vec2(fract(vLeaf.x * 2.) - .5, vLeaf.y - .62) * 2.4;
        vec3 bulge = normalize(vSide * ball.x + vRise * (ball.y + .35) + cross(vSide, vRise) * sqrt(max(.05, 1. - dot(ball, ball))));
        vec3 normal = normalize((viewMatrix * vec4(bulge, 0.)).xyz); vec3 nonPerturbedNormal = normal;`);
    };

    const luck = dice(77), { trees } = shape;
    this.all = [];
    for (let i = 0; i < trees.length; i += 3) {
      const x = trees[i], y = trees[i + 1], tall = trees[i + 2];
      const kind = luck() < 0.24 && Math.hypot(x, y) < 330 ? 1 : 0;
      this.all.push({ x, y, h: ground.at(x, y) - 0.05, tall: kind ? tall * 1.12 : tall, kind, turn: luck() * 6.3, a: luck(), c: luck() });
    }
    this.bushes = [];
    this.group = [...this.near, this.bush, this.far, ...this.shade].map((h) => h.mesh);
  }

  // 풀밭과 길이 만나는 가장자리에 덤불을 두른다
  hedge(ground, inside) {
    const luck = dice(4);
    for (let x = -330; x < 330; x += 1) for (let y = -330; y < 330; y += 1) {
      if (ground.kindAt(x, y) !== 2 || !inside(x, y)) continue;
      const edge = [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([a, b]) => ground.kindAt(x + a, y + b) === 1);
      if (!edge || luck() > 0.62) continue;
      const px = x + luck() * 0.8 - 0.4, py = y + luck() * 0.8 - 0.4;
      this.bushes.push({ x: px, y: py, h: ground.at(px, py) - 0.06, size: mix(0.7, 1.25, luck()), turn: luck() * 6.3, a: luck(), c: luck() });
    }
  }

  // 눈의 자리에서 가까운 나무만 잎까지 그린다. high면 위에서 내려다보는 중이다
  sort(x, y, high = false, reach = 85) {
    const { near, far, bush } = this;
    for (const h of [...near, far, bush]) h.clear();
    const limit = high ? 0 : reach;
    for (const t of this.all) {
      const d = Math.hypot(t.x - x, t.y - y);
      if (d < limit) near[t.kind].add(t.x, t.h, t.y, t.tall, t.turn, t.a, t.kind, t.c);
      else if (d < 2600) far.add(t.x, t.h, t.y, t.tall, 0, t.a, t.kind, t.c);
    }
    if (!high) for (const b of this.bushes) if (Math.hypot(b.x - x, b.y - y) < 75) bush.add(b.x, b.h, b.y, b.size, b.turn, b.a, 0, b.c, 1, b.size * 0.95);
    for (const h of [...near, far, bush]) h.done();
  }

  // 그림자를 다시 만들 때, 그 둘레의 나무를 고른다
  castFrom(x, y) {
    for (const h of this.shade) h.clear();
    for (const t of this.all) if (Math.hypot(t.x - x, t.y - y) < 620) this.shade[t.kind].add(t.x, t.h, t.y, t.tall, t.turn, t.a, t.kind, t.c);
    for (const h of this.shade) h.done();
  }

  dispose() { this.leaf.dispose(); this.picture.dispose(); }
}

// 해를 등진 잎은 빛이 비쳐 노르스름하게 밝다
const THROUGH = `outgoingLight += diffuseColor.rgb * uSunColor * pow(max(dot(normalize(vAt - cameraPosition), uSun), 0.), 3.) * .1;`;

// 발 둘레의 풀. 사람을 따라다니며 풀밭인 곳에만 돋는다
export class Grass {
  constructor() {
    const at = [], normal = [], tip = [], index = [], luck = dice(8);
    for (let i = 0; i < 9; i++) {
      const a = luck() * 6.3, r = luck() * 0.15, x = Math.cos(a) * r, z = Math.sin(a) * r, b = luck() * 6.3, w = 0.006, h = mix(0.045, 0.1, luck()), lean = mix(0.015, 0.05, luck()), n = at.length / 3;
      const c = Math.cos(b), s = Math.sin(b);
      at.push(x - c * w, 0, z - s * w, x + c * w, 0, z + s * w, x - s * lean, h, z + c * lean);
      normal.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      tip.push(0, 0, 1);
      index.push(n, n + 1, n + 2);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
    geometry.setAttribute("aTone", new BufferAttribute(new Float32Array(tip), 1));
    geometry.setIndex(index);
    this.herd = new Herd(geometry, dress(new MeshLambertMaterial({ side: DoubleSide }), "grass", {
      uniforms: season,
      vertexHead: `uniform float uTime; attribute float aTone; attribute vec4 aLuck; varying float vTone; varying vec4 vLuck;`,
      vertex: `vTone = aTone; vLuck = aLuck; vec3 o = instanceMatrix[3].xyz; float d = distance(o.xz, cameraPosition.xz);
        transformed *= smoothstep(11.5, 6., d); transformed.x += aTone * sin(uTime * 2.3 + o.x * 2. + o.z) * .012;`,
      head: `varying float vTone; varying vec4 vLuck; uniform vec3 uSeason;`,
      color: `diffuseColor.rgb = mix(mix(${rgb("#4E6C2C")}, ${rgb("#93AB55")}, vTone * .7 + vLuck.x * .3), ${rgb("#B09C66")}, uSeason.z * .75);`,
    }), 7000);
    this.herd.mesh.material.onBeforeCompile = keepUp(this.herd.mesh.material.onBeforeCompile);
    this.last = [1e9, 1e9];
  }

  // bare(x, y)가 참인 곳(지하보도로 도려낸 땅)에는 심지 않는다
  follow(x, y, ground, on, bare = () => false) {
    if (!on) { if (this.herd.mesh.count) { this.herd.clear(); this.herd.done(); this.last = [1e9, 1e9]; } return; }
    if (Math.hypot(x - this.last[0], y - this.last[1]) < 1.5) return;
    this.last = [x, y];
    this.herd.clear();
    const step = 0.26, n = 46, i0 = Math.round(x / step), j0 = Math.round(y / step);
    for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) {
      const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, a = s - Math.floor(s), t = Math.sin(i * 269.5 + j * 183.3) * 23421.631, b = t - Math.floor(t);
      const px = (i + a - 0.5) * step, py = (j + b - 0.5) * step;
      if ((px - x) ** 2 + (py - y) ** 2 > 140 || a > 0.9 || ground.kindAt(px, py) !== 2 || [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].some(([u, v]) => ground.kindAt(px + u, py + v) !== 2) || bare(px, py)) continue;
      this.herd.add(px, ground.at(px, py) - 0.01, py, mix(0.7, 1.3, b), a * 9, b);
    }
    this.herd.done();
  }
}

const keepUp = (first) => (s) => { first(s); s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); };

// ── 가로등과 의자 ───────────────────────────────────────────

// glows: 가게 앞을 밝히는 간판 [x, y, 벽을 따라가는 방향 x, y, 폭, 색]
export function buildStreet(shape, ground, solid, glows) {
  const lamps = [], seats = [], luck = dice(13);
  const FOOT = new Set(["footway", "pedestrian", "path", "cycleway"]), CAR = new Set(["residential", "tertiary", "secondary", "primary"]);
  const sunk = (x, y) => shape.tunnels.some((t) => Math.abs(across(t, x, y)) < t.half + 1);
  for (const { kind, width, pts, level } of shape.roads) {
    const foot = FOOT.has(kind);
    if (level || (!foot && !CAR.has(kind))) continue;
    let rest = 6;
    pts.slice(1).forEach((b, i) => {
      const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
      for (let k = 0; rest < l; k++, rest += foot ? 22 : width > 13 ? 15 : 28) { // 넓은 길에는 양쪽에 번갈아 세운다
        const side = foot || width <= 13 ? (luck() < 0.5 ? -1 : 1) : k % 2 ? 1 : -1, off = (width / 2 + (foot ? 0.45 : 0.9)) * side, x = a[0] + ux * rest - uy * off, y = a[1] + uy * rest + ux * off;
        if (Math.hypot(x, y) > (foot ? 640 : 940) || solid(x, y, 1) || sunk(x, y) || [0, 3].includes(ground.kindAt(x, y)) || lamps.some((o) => Math.hypot(o.x - x, o.y - y) < (foot ? 15 : 22))) continue;
        lamps.push({ x, y, h: ground.at(x, y), tall: foot ? 3.7 : 7.4, turn: Math.atan2(uy * side, ux * side) });
        const s = 7, sx = a[0] + ux * (rest + s) + uy * (width / 2 + 0.55) * side, sy = a[1] + uy * (rest + s) - ux * (width / 2 + 0.55) * side;
        if (foot && luck() < 0.45 && ground.kindAt(sx, sy) === 2 && !solid(sx, sy, 1.2) && !sunk(sx, sy)) seats.push({ x: sx, y: sy, h: ground.at(sx, sy), dir: [ux, uy], face: side });
      }
      rest -= l;
    });
  }
  const pile = new Pile(9000), c = (r, g, b, a = 0) => [r, g, b, a];
  const metal = c(0.045, 0.045, 0.05), wood = c(0.30, 0.17, 0.09), glow = c(1, 0.78, 0.5, 1.6 - 0.2);
  for (const { x, y, h, tall, turn } of lamps) {
    const dir = [Math.cos(turn), Math.sin(turn)];
    pile.box(x, y, dir, 0.1, 0.1, h - 0.2, h + tall, metal);
    pile.box(x, y, dir, 0.24, 0.24, h - 0.2, h + 0.3, metal);
    if (tall > 5) { pile.box(x + dir[1] * 0.9, y - dir[0] * 0.9, [dir[1], -dir[0]], 1.9, 0.09, h + tall - 0.06, h + tall + 0.05, metal); pile.box(x + dir[1] * 1.6, y - dir[0] * 1.6, [dir[1], -dir[0]], 0.7, 0.26, h + tall - 0.1, h + tall - 0.03, glow, true); }
    else { pile.box(x, y, dir, 0.3, 0.3, h + tall - 0.42, h + tall - 0.06, glow); pile.box(x, y, dir, 0.4, 0.4, h + tall - 0.06, h + tall + 0.02, metal); }
  }
  for (const { x, y, h, dir, face } of seats) {
    for (const k of [-0.12, 0.06, 0.24]) pile.box(x + dir[1] * k * -face, y - dir[0] * k * -face, dir, 1.7, 0.14, h + 0.4, h + 0.45, wood, true);
    pile.box(x + dir[1] * 0.27 * face, y - dir[0] * 0.27 * face, dir, 1.7, 0.05, h + 0.55, h + 0.86, wood, true);
    for (const k of [-0.7, 0.7]) pile.box(x + dir[0] * k, y + dir[1] * k, dir, 0.07, 0.5, h - 0.05, h + 0.4, metal);
  }
  const mesh = new Mesh(pile.geometry(), stuffMaterial());
  mesh.receiveShadow = mesh.castShadow = true;

  // 불빛이 닿는 바닥을 그린 그림
  const canvas = document.createElement("canvas"), size = 2048, box = [-960, -960, 1920], px = size / box[2];
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "lighter";
  const pool = (x, y, r, power) => {
    const cx = (x - box[0]) * px, cy = size - (y - box[1]) * px, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * px);
    g.addColorStop(0, `rgba(255,213,161,${power})`);
    g.addColorStop(0.45, `rgba(255,213,161,${power * 0.42})`);
    g.addColorStop(1, "rgba(255,213,161,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - r * px, cy - r * px, r * px * 2, r * px * 2);
  };
  for (const { x, y, tall, turn } of lamps) tall > 5 ? pool(x + Math.sin(turn) * 2.5, y - Math.cos(turn) * 2.5, 22, 0.92) : pool(x, y, 11, 0.95);
  for (const { door: [x, y, nx, ny] } of shape.blocks) pool(x + nx * 4, y + ny * 4, 12, 0.95);
  for (const [x, y, ux, uy, wide, tone] of glows) { // 가게와 간판에서 새어 나온 빛
    ctx.save();
    ctx.translate((x - box[0]) * px, size - (y - box[1]) * px);
    ctx.transform(ux, -uy, uy, ux, 0, 0);
    ctx.scale(wide * 0.8 * px, 5.5 * px);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [at, a] of [[0, 0.44], [0.4, 0.24], [1, 0]]) { g.addColorStop(at, `rgba(255,236,210,${a})`); }
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.arc(0, 0, 0.55, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  const map = new CanvasTexture(canvas);
  map.minFilter = LinearFilter;
  map.generateMipmaps = false;
  air.uLamps.value = map;
  air.uLampBox.value.set(...box);

  // 밤에 등 둘레로 번지는 빛
  const quad = new BufferGeometry();
  quad.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const halo = new InstancedMesh(quad, new ShaderMaterial({
    uniforms: { ...air }, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `varying vec2 vQ; varying vec3 vAt; uniform float uNight;
      void main() { vQ = position.xy; vec4 o = viewMatrix * vec4(instanceMatrix[3].xyz, 1.); float r = instanceMatrix[0].x * (1. + min(-o.z, 260.) * .012);
        vAt = instanceMatrix[3].xyz; o.xyz += vec3(position.xy * r, .35); gl_Position = projectionMatrix * o; if (uNight < .02) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `${AIR} varying vec2 vQ; void main() { float d = max(0., 1. - length(vQ)); gl_FragColor = vec4(vec3(1., .72, .42) * (pow(d, 3.) * .5 + pow(d, 14.) * 1.6) * uNight, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }), lamps.length);
  lamps.forEach(({ x, y, h, tall, turn }, i) => {
    const out = tall > 5 ? 1.6 : 0;
    halo.instanceMatrix.array.set([tall > 5 ? 1.5 : 1.0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x + Math.sin(turn) * out, h + tall - 0.2, -(y - Math.cos(turn) * out), 1], i * 16);
  });
  halo.frustumCulled = false;
  halo.renderOrder = 60;
  return { mesh, halo, lamps, seats };
}

// ── 거리 함수에서 겉면 떠내기 (surface nets) ────────────────

function mold(field, low, high, s) {
  const [nx, ny, nz] = [0, 1, 2].map((k) => Math.ceil((high[k] - low[k]) / s) + 2), far = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0, o = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) far[o] = field(low[0] + i * s, low[1] + j * s, low[2] + k * s);
  const at = [], normal = [], index = [], corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const pairs = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + nx * (j + ny * k);
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of pairs) {
      const p = far[o + corner[a]], q = far[o + corner[b]];
      if (p < 0 === q < 0) continue;
      const t = p / (p - q);
      x += mix(a & 1, b & 1, t); y += mix((a >> 1) & 1, (b >> 1) & 1, t); z += mix(a >> 2, b >> 2, t);
      n++;
    }
    if (!n) continue;
    id[o] = at.length / 3;
    const px = low[0] + (i + x / n) * s, py = low[1] + (j + y / n) * s, pz = low[2] + (k + z / n) * s, e = s * 0.6;
    const gx = field(px + e, py, pz) - field(px - e, py, pz), gy = field(px, py + e, pz) - field(px, py - e, pz), gz = field(px, py, pz + e) - field(px, py, pz - e), l = Math.hypot(gx, gy, gz) || 1;
    at.push(px, py, pz);
    normal.push(gx / l, gy / l, gz / l);
  }
  const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; flip ? index.push(a, b, c, a, c, d) : index.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + nx * (j + ny * k), inside = far[o] < 0;
    if (inside !== far[o + 1] < 0) quad(id[o], id[o - nx], id[o - nx - nx * ny], id[o - nx * ny], inside);
    if (inside !== far[o + nx] < 0) quad(id[o], id[o - nx * ny], id[o - 1 - nx * ny], id[o - 1], inside);
    if (inside !== far[o + nx * ny] < 0) quad(id[o], id[o - 1], id[o - 1 - nx], id[o - nx], inside);
  }
  return { at, normal, index };
}

const tube = (ax, ay, az, bx, by, bz, ra, rb, wide = 1, deep = 1) => {
  const dx = bx - ax, dy = by - ay, dz = bz - az, l = dx * dx + dy * dy + dz * dz || 1e-9, thin = Math.min(wide, deep, 1);
  return (x, y, z) => {
    const px = (x - ax) / wide, py = y - ay, pz = (z - az) / deep, ex = dx / wide, ez = dz / deep, m = ex * ex + dy * dy + ez * ez || l;
    const t = Math.min(1, Math.max(0, (px * ex + py * dy + pz * ez) / m)), qx = px - ex * t, qy = py - dy * t, qz = pz - ez * t;
    return (Math.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * t)) * thin;
  };
};
const brick = (cx, cy, cz, hx, hy, hz, r) => (x, y, z) => {
  const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
};
const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// ── 사람 ────────────────────────────────────────────────────

const BONES = 13; // 골반, 가슴, 머리, 왼 위팔·아래팔, 오른 위팔·아래팔, 왼 허벅지·정강이·발, 오른 허벅지·정강이·발
// 팔이 몸통에 붙지 않게 벌린 채로 떠내고, 움직일 때 내린다
const SHOULDER = [0.185, 1.405, 0], ELBOW = [0.3, 1.175, -0.012], WRIST = [0.392, 0.985, 0.022], LEAN = 0.455;
const PIVOT = [[0, 0.96, 0], [0, 1.1, 0], [0, 1.5, 0], SHOULDER, ELBOW, [-SHOULDER[0], SHOULDER[1], 0], [-ELBOW[0], ELBOW[1], ELBOW[2]], [0.09, 0.93, 0], [0.096, 0.51, 0.008], [0.1, 0.09, -0.02], [-0.09, 0.93, 0], [-0.096, 0.51, 0.008], [-0.1, 0.09, -0.02]];
const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11];

function personGeometry(s) {
  // 부위: 0 살, 1 머리카락, 2 겉옷, 3 바지, 4 신발, 5 가방
  const m = (f) => (x, y, z) => f(Math.abs(x), y, z);
  const head = [tube(0, 1.655, 0.012, 0, 1.64, 0.02, 0.09, 0.088, 0.86, 1.02), tube(0, 1.6, 0.036, 0, 1.592, 0.052, 0.058, 0.046, 0.95), tube(0, 1.44, 0, 0, 1.58, 0.008, 0.054, 0.05), tube(0, 1.632, 0.108, 0, 1.618, 0.118, 0.011, 0.014)];
  const palm = m(tube(0.398, 0.968, 0.026, 0.424, 0.912, 0.042, 0.034, 0.033, 0.66, 1.08)), fingers = m(tube(0.424, 0.912, 0.042, 0.434, 0.868, 0.064, 0.03, 0.021, 0.7, 1.1)), thumb = m(tube(0.4, 0.945, 0.052, 0.402, 0.912, 0.082, 0.014, 0.012)), hand = (x, y, z) => melt(melt(palm(x, y, z), fingers(x, y, z), 0.02), thumb(x, y, z), 0.012), ear = m(tube(0.08, 1.645, 0.004, 0.083, 1.63, 0, 0.016, 0.012, 0.6));
  const hair0 = tube(0, 1.682, -0.012, 0, 1.655, -0.03, 0.103, 0.1, 0.94, 1.04), back = tube(0, 1.63, -0.05, 0, 1.55, -0.052, 0.082, 0.062, 1.08, 0.86), face = brick(0, 1.6, 0.115, 0.075, 0.108, 0.085, 0.035);
  const torso = [tube(0, 1.02, 0, 0, 1.34, 0.004, 0.128, 0.142, 1.3, 0.94), tube(0, 1.03, 0, 0, 1.08, 0, 0.136, 0.13, 1.24, 0.96)];
  const yoke = tube(-0.135, 1.408, -0.008, 0.135, 1.408, -0.008, 0.07, 0.07), hood = tube(-0.055, 1.475, -0.062, 0.055, 1.475, -0.062, 0.062, 0.062, 1, 0.92), collar = tube(0, 1.47, 0, 0, 1.51, 0.004, 0.078, 0.07);
  const upper = m(tube(...SHOULDER, ...ELBOW, 0.066, 0.055)), fore = m(tube(...ELBOW, ...WRIST, 0.054, 0.042)), cuff = m(tube(0.372, 1.026, 0.016, 0.383, 1.004, 0.02, 0.044, 0.044));
  const hip = tube(0, 0.93, 0, 0, 0.99, 0, 0.122, 0.12, 1.22, 0.98), thigh = m(tube(0.086, 0.91, 0, 0.096, 0.51, 0.008, 0.088, 0.064)), shin = m(tube(0.096, 0.51, 0.008, 0.1, 0.12, -0.014, 0.063, 0.055));
  const shoe = m((x, y, z) => Math.max(melt(tube(0.1, 0.062, -0.05, 0.108, 0.05, 0.142, 0.052, 0.045, 0.98)(x, y, z), tube(0.1, 0.1, -0.03, 0.1, 0.06, 0.02, 0.046, 0.05)(x, y, z), 0.05), 0.004 - y));
  const bag = brick(0, 1.23, -0.205, 0.135, 0.185, 0.075, 0.055), pocket = brick(0, 1.15, -0.275, 0.1, 0.08, 0.035, 0.028), band = [[0.118, 1.37, -0.16], [0.13, 1.468, -0.06], [0.128, 1.464, 0.04], [0.121, 1.4, 0.088], [0.123, 1.22, 0.132], [0.166, 1.1, 0.06], [0.125, 1.07, -0.15]], straps = band.slice(1).map((b, i) => m(tube(...band[i], ...b, 0.019, 0.019, 1.2, 1)));
  const parts = [
    (x, y, z) => Math.min(melt(melt(melt(head[0](x, y, z), head[1](x, y, z), 0.05), head[2](x, y, z), 0.03), head[3](x, y, z), 0.025), hand(x, y, z), ear(x, y, z)),
    (x, y, z) => Math.max(melt(hair0(x, y, z), back(x, y, z), 0.05), -face(x, y, z)),
    (x, y, z) => {
      let d = melt(torso[0](x, y, z), torso[1](x, y, z), 0.05);
      d = melt(d, yoke(x, y, z), 0.07);
      d = melt(d, melt(upper(x, y, z), fore(x, y, z), 0.03), 0.04);
      return Math.min(melt(melt(d, hood(x, y, z), 0.03), collar(x, y, z), 0.02), cuff(x, y, z));
    },
    (x, y, z) => melt(hip(x, y, z), melt(thigh(x, y, z), shin(x, y, z), 0.03), 0.04),
    shoe,
    (x, y, z) => Math.min(melt(bag(x, y, z), pocket(x, y, z), 0.02), ...straps.map((f) => f(x, y, z))),
  ];
  const body = parts.slice(0, 5), { at, normal, index } = mold((x, y, z) => { let d = 9; for (const p of body) d = Math.min(d, p(x, y, z)); return d; }, [-0.5, -0.03, -0.2], [0.5, 1.82, 0.24], s);
  const own = at.length / 3, pack = mold(parts[5], [-0.22, 1, -0.36], [0.22, 1.54, 0.2], s * 0.72); // 가방은 따로 떠내야 등과의 경계가 깨끗하고, 안 멘 사람의 등이 뚫리지 않는다
  at.push(...pack.at);
  normal.push(...pack.normal);
  index.push(...pack.index.map((i) => i + own));
  const n = at.length / 3, part = new Float32Array(n), bone = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = at[i * 3], y = at[i * 3 + 1], z = at[i * 3 + 2], d = body.map((p) => p(x, y, z)), k = i < own ? d.indexOf(Math.min(...d)) : 5, right = x < 0, a = Math.abs(x);
    part[i] = k;
    let b = [0, 0, 0];
    const arm = right ? 5 : 3, leg = right ? 10 : 7;
    if (k === 1 || (k === 0 && y > 1.4)) b = [1, 2, ease(1.45, 1.55, y)];
    else if ((k === 0 && y < 1.2) || (k === 2 && Math.min(upper(x, y, z), fore(x, y, z), cuff(x, y, z)) < Math.min(torso[0](x, y, z), yoke(x, y, z)))) {
      const u = [0, 1, 2].map((j) => ELBOW[j] - SHOULDER[j]), t = ((a - SHOULDER[0]) * u[0] + (y - SHOULDER[1]) * u[1]) / (u[0] * u[0] + u[1] * u[1]); // 어깨 0, 팔꿈치 1
      b = t < 0.6 ? [1, arm, ease(-0.25, 0.3, t)] : [arm, arm + 1, ease(0.84, 1.14, t)];
    }
    else if (k === 2) b = [0, 1, ease(1.0, 1.2, y)];
    else if (k === 5) b = [1, 1, 0];
    else if (k === 4) b = [leg + 1, leg + 2, 1];
    else b = y > 0.75 ? [0, leg, ease(0.96, 0.82, y) * ease(0, 0.05, a)] : y > 0.25 ? [leg, leg + 1, ease(0.57, 0.45, y)] : [leg + 1, leg + 2, ease(0.13, 0.07, y)];
    bone.set(b, i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("aPart", new BufferAttribute(part, 1));
  geometry.setAttribute("aBone", new BufferAttribute(bone, 3));
  geometry.setIndex(index);
  return geometry;
}

// 뼈마다 돌린 각(x축, y축, z축, 떠낼 때 벌어져 있던 각)으로 3×4 행렬을 만들어 texture 한 줄에 적는다
function pose(out, row, angles, lift) {
  const world = [];
  for (let b = 0; b < BONES; b++) {
    const [ax, ay, wide, lean = 0] = angles[b] || [0, 0, 0], az = wide - lean, [px, py, pz] = PIVOT[b];
    const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
    const r = [cy * cz + sy * sx * sz, sy * sx * cz - cy * sz, sy * cx, cx * sz, cx * cz, -sx, cy * sx * sz - sy * cz, sy * sz + cy * sx * cz, cy * cx];
    if (lean) { const cl = Math.cos(lean), sl = Math.sin(lean); for (let k = 0; k < 3; k++) { const u = r[k], v = r[3 + k]; r[k] = cl * u - sl * v; r[3 + k] = sl * u + cl * v; } }
    const t = [px - (r[0] * px + r[1] * py + r[2] * pz), py - (r[3] * px + r[4] * py + r[5] * pz), pz - (r[6] * px + r[7] * py + r[8] * pz)];
    if (b === 0) { t[0] += lift[0]; t[1] += lift[1]; t[2] += lift[2]; }
    const p = world[PARENT[b]];
    let m = [r[0], r[1], r[2], t[0], r[3], r[4], r[5], t[1], r[6], r[7], r[8], t[2]];
    if (p) m = [0, 1, 2].flatMap((i) => { const o = i * 4; return [0, 1, 2, 3].map((j) => p[o] * m[j] + p[o + 1] * m[4 + j] + p[o + 2] * m[8 + j] + (j === 3 ? p[o + 3] : 0)); });
    world.push(m);
    out.set(m, (row * BONES * 3 + b * 3) * 4);
  }
}

// 퀵보드에 선 자세: 두 발을 앞뒤로 딛고 손잡이를 잡는다
const RIDE = [[0.12, -0.34, 0], [0.1, 0.26, 0], [-0.16, 0.08, 0], [-0.5, 0, -0.33], [-0.62, 0, 0], [-0.5, 0, 0.33], [-0.62, 0, 0], [-0.58, 0.12, -0.08], [0.42, 0, 0], [0.1, 0.2, 0], [-0.02, 0.1, 0.07], [0.42, 0, 0], [-0.44, 0.24, 0]];

// 걸음: step은 두 걸음에 2π, speed는 m/s, air는 공중에 뜬 정도, ride는 퀵보드에 올라선 정도, bank는 기운 각
function gait(step, speed, still, air = 0, ride = 0, bank = 0) {
  const run = ease(2.1, 3.6, speed), go = Math.min(1, speed / 1.1), A = mix(0.4, 0.72, run) * go, a = {}, s = Math.sin(step), c = Math.cos(step);
  const breath = Math.sin(still * 1.7) * 0.012, look = Math.sin(still * 0.37) * 0.35 * (1 - go);
  const leg = (sin, cos) => { // 앞으로 나간 정도와 무릎
    const swing = Math.max(0, Math.cos(Math.atan2(sin, cos) + 0.55));
    const knee = (0.1 + mix(0.95, 1.75, run) * swing ** 1.4) * go + 0.03, thigh = -A * sin - mix(0.02, 0.16, run) * go;
    return [thigh, knee, -(thigh + knee) * mix(0.75, 0.55, run) + Math.max(0, -sin) * 0.35 * go];
  };
  const [lt, lk, lf] = leg(s, c), [rt, rk, rf] = leg(-s, -c), bend = mix(0.22, 1.45, run), arm = mix(0.42, 0.78, run) * go;
  a[0] = [mix(0.02, 0.1, run) * go, s * 0.09 * go, c * 0.025 * go];
  a[1] = [mix(0.03, 0.14, run) * go + breath, -s * 0.2 * go, -c * 0.03 * go];
  a[2] = [-mix(0.03, 0.16, run) * go - breath, s * 0.1 * go + look, 0];
  a[3] = [arm * s + breath, 0, -0.34 + 0.08 * run]; a[4] = [-bend - 0.18 * Math.max(0, -s) * go, -0.42 * run, 0, LEAN];
  a[5] = [-arm * s + breath, 0, 0.34 - 0.08 * run]; a[6] = [-bend - 0.18 * Math.max(0, s) * go, 0.42 * run, 0, -LEAN];
  a[7] = [lt, 0, 0]; a[8] = [lk, 0, 0]; a[9] = [lf, 0, 0];
  a[10] = [rt, 0, 0]; a[11] = [rk, 0, 0]; a[12] = [rf, 0, 0];
  if (air > 0) {
    const set = (b, v) => { a[b] = a[b].map((x, i) => (i < 3 ? mix(x, v[i], air) : x)); };
    set(7, [-0.75, 0, 0]); set(8, [1.0, 0, 0]); set(10, [-0.15, 0, 0]); set(11, [0.7, 0, 0]); set(3, [-0.5, 0, 0.25]); set(5, [-0.3, 0, -0.25]);
  }
  // 두 발 가운데 낮은 쪽이 땅에 닿게 골반 높이를 맞춘다
  const reach = (thigh, knee) => 0.42 * Math.cos(thigh) + 0.42 * Math.cos(thigh + knee), drop = 0.84 - Math.max(reach(lt, lk), reach(rt, rk)), lift = [s * 0.012 * go, -drop * (1 - air) + mix(0, 0.045, run) * go * Math.abs(c), 0];
  if (ride > 0) {
    const crouch = reach(RIDE[7][0], RIDE[8][0]) - 0.84;
    RIDE.forEach((v, b) => { a[b] = a[b].map((x, i) => (i < 3 ? mix(x, v[i], ride) : x)); });
    a[0][2] += bank * ride;
    [-Math.sin(bank) * 1.1, crouch + 0.15 - (1 - Math.cos(bank)) * 1.1, -0.03].forEach((v, i) => { lift[i] = mix(lift[i], v, ride); });
  }
  return { angles: a, lift };
}

const PERSON_VERTEX_HEAD = /* glsl */ `
attribute float aPart; attribute vec3 aBone; attribute vec4 aLuck;
uniform sampler2D uBones;
varying vec3 vRest; flat varying float vPart; flat varying vec4 vLuck;
mat4x3 boneAt(float b) { // 세 줄로 적힌 3×4 행렬
  int o = int(b + .5) * 3;
  vec4 r0 = texelFetch(uBones, ivec2(o, gl_InstanceID), 0), r1 = texelFetch(uBones, ivec2(o + 1, gl_InstanceID), 0), r2 = texelFetch(uBones, ivec2(o + 2, gl_InstanceID), 0);
  return mat4x3(r0.x, r1.x, r2.x, r0.y, r1.y, r2.y, r0.z, r1.z, r2.z, r0.w, r1.w, r2.w);
}`;
const PERSON_MOVE = `mat4x3 skin = boneAt(aBone.x) * (1. - aBone.z) + boneAt(aBone.y) * aBone.z; transformed = skin * vec4(position, 1.); vRest = position; vPart = aPart; vLuck = aLuck;`;

const PERSON_COLOR = /* glsl */ `
int part = int(vPart + .5);
if (part == 3 || part == 4) part = vRest.y > .096 + .012 * smoothstep(-.02, .08, vRest.z) ? 3 : 4; // 바짓단은 곧게 자른다
if (part == 2 || part == 3) part = abs(vRest.x) < .24 && vRest.y < 1. ? (vRest.y > .957 ? 2 : 3) : part; // 겉옷의 아랫단과 소매 끝도 곧게
if (part < 3 && part != 1 && abs(vRest.x) > .3 && vRest.y < 1.06) part = dot(vec3(abs(vRest.x), vRest.yz) - vec3(.392, .985, .022), vec3(.43, -.889, .159)) > .004 ? 0 : 2;
float luck = vLuck.x, own = vLuck.w; // own이 1이면 내가 조종하는 사람
vec3 p = vRest, c;
vec3 coat = own > .5 ? ${rgb("#2F3A4A")} : luck < .2 ? ${rgb("#26282C")} : luck < .36 ? ${rgb("#7A6A58")} : luck < .5 ? ${rgb("#8E9398")} : luck < .62 ? ${rgb("#D8D0C2")} : luck < .74 ? ${rgb("#3E5470")} : luck < .86 ? ${rgb("#7C3B36")} : ${rgb("#4F6150")};
vec3 pants = own > .5 ? ${rgb("#3B4048")} : vLuck.y < .4 ? ${rgb("#34405A")} : vLuck.y < .7 ? ${rgb("#2B2C30")} : ${rgb("#8A7C66")};
if (part == 0) {
  c = ${rgb("#D9A583")};
  if (p.z > .04 && p.y > 1.5) {
    vec2 e = vec2(abs(p.x) - .032, p.y - 1.652);
    c = mix(c, vec3(.03, .02, .02), smoothstep(.0125, .009, length(e * vec2(.85, 1.35))));
    c = mix(c, vec3(.09, .05, .035), smoothstep(.0055, .003, abs(e.y - .024 + e.x * e.x * 6.)) * smoothstep(.022, .017, abs(e.x)));
    c = mix(c, ${rgb("#A8584C")}, smoothstep(.0055, .003, abs(p.y - 1.594 - p.x * p.x * 4.)) * smoothstep(.024, .018, abs(p.x)));
    c = mix(c, c * vec3(1.05, .86, .82), smoothstep(.03, .0, length(vec2(abs(p.x) - .047, p.y - 1.622))) * .5);
  }
} else if (part == 1) c = mix(${rgb("#33281F")}, ${rgb("#5A4231")}, step(.7, vLuck.z)) * (.7 + .6 * texture2D(uNoise, vec2(atan(p.x, p.z) * 2.2, p.y * .7)).r);
else if (part == 2) {
  c = coat * (.94 + .12 * texture2D(uNoise, p.xy * 2.3 + p.z).g);
  float quilt = own > .5 && p.y < 1.4 ? smoothstep(.0, .12, abs(fract(p.y * 9.5) - .5) * 2.) : 1.; // 누빈 겉옷
  c *= mix(.62, 1., quilt);
  if (p.z > .05 && abs(p.x) < .006 && p.y < 1.45) c = mix(c, vec3(.55), .6);
  if (own > .5 && p.y > 1.43) c = mix(c, ${rgb("#C9BFAE")}, .85);
} else if (part == 3) c = pants * (.92 + .16 * texture2D(uNoise, p.xy * 4.1).b) * (1. - .25 * smoothstep(.004, .0, abs(p.z)) * step(.06, abs(p.x)));
else if (part == 4) c = p.y < .028 ? ${rgb("#EDEAE3")} : own > .5 ? ${rgb("#E9E4DA")} : vLuck.y < .5 ? ${rgb("#E4E1DA")} : ${rgb("#33302E")};
else {
  if (own < .5 && vLuck.z < .55) discard; // 가방은 멘 사람만
  c = own > .5 ? ${rgb("#D9822B")} : luck < .5 ? ${rgb("#2E3136")} : ${rgb("#6D5B48")};
  c *= p.z < -.262 && p.z > -.268 ? .5 : 1.;
  if (abs(p.y - 1.335) < .006 && p.z < -.1) c *= .45;
  if (p.z > -.12) c *= .62;
}
diffuseColor.rgb = c;`;

// 움직이는 것의 그림자: 같은 몸을 해의 반대쪽 땅바닥에 납작하게 눕힌다. 건물 그늘 안에서는 저절로 사라진다
export function flatShadow(name, uniforms = {}, head = "", move = "") {
  const flat = new ShadowMaterial({ transparent: true, depthWrite: false, stencilWrite: true, stencilFunc: EqualStencilFunc, stencilRef: 0, stencilZPass: IncrementStencilOp, stencilFail: KeepStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  flat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, air, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nuniform vec3 uSun;\n${head}`)
      .replace("#include <skinning_vertex>", `${move}
        mat4 put = modelMatrix;
        #ifdef USE_INSTANCING
          put = put * instanceMatrix;
        #endif
        vec3 stood = (put * vec4(transformed, 1.)).xyz; float foot = put[3].y + .02;
        stood -= uSun * (stood.y - foot) / max(uSun.y, .09);`)
      .replace("#include <project_vertex>", "vec4 mvPosition = viewMatrix * vec4(stood, 1.); gl_Position = projectionMatrix * mvPosition;")
      .replace("#include <worldpos_vertex>", "vec4 worldPosition = vec4(stood, 1.);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNight;")
      .replace("opacity * ( 1.0 - getShadowMask() )", ".5 * getShadowMask() * (1. - uNight)");
  };
  flat.customProgramCacheKey = () => name;
  return flat;
}

export class People {
  constructor(most, { fine = 0.017 } = {}) {
    this.most = most;
    this.values = new Float32Array(BONES * 3 * most * 4);
    this.bones = new DataTexture(this.values, BONES * 3, most, RGBAFormat, FloatType);
    this.bones.magFilter = this.bones.minFilter = NearestFilter;
    const geometry = personGeometry(fine), uniforms = { uBones: { value: this.bones } };
    const material = dress(new MeshLambertMaterial(), "people", {
      uniforms, vertexHead: PERSON_VERTEX_HEAD, vertex: PERSON_MOVE,
      head: `varying vec3 vRest; flat varying float vPart; flat varying vec4 vLuck;`, color: PERSON_COLOR,
      light: `{ vec3 v = normalize(cameraPosition - vAt); outgoingLight += diffuseColor.rgb * uHorizon * pow(1. - max(dot(normalize((vec4(normal, 0.) * viewMatrix).xyz), v), 0.), 3.) * .5; }`,
    });
    const move = material.onBeforeCompile;
    material.onBeforeCompile = (s) => {
      move(s);
      // 방향도 뼈를 따라 돈다
      s.vertexShader = s.vertexShader.replace("#include <beginnormal_vertex>", "vec3 objectNormal = mat3(boneAt(aBone.x) * (1. - aBone.z) + boneAt(aBone.y) * aBone.z) * normal;");
    };
    this.herd = new Herd(geometry, material, most);

    this.shadow = new InstancedMesh(geometry, flatShadow("people-shadow", uniforms, PERSON_VERTEX_HEAD, PERSON_MOVE), most);
    this.shadow.instanceMatrix = this.herd.mesh.instanceMatrix;
    this.shadow.frustumCulled = false;
    this.shadow.receiveShadow = true;
    this.shadow.renderOrder = 8;

    // 발밑에 늘 있는 옅은 그늘
    const quad = new BufferGeometry();
    quad.setAttribute("position", new BufferAttribute(new Float32Array([-0.42, 0.03, 0.42, 0.42, 0.03, 0.42, 0.42, 0.03, -0.42, -0.42, 0.03, -0.42]), 3));
    quad.setIndex([0, 1, 2, 0, 2, 3]);
    this.blob = new InstancedMesh(quad, new ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: `varying vec2 vQ; void main() { vQ = position.xz / .42; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec2 vQ; void main() { gl_FragColor = vec4(0., 0., 0., .42 * pow(max(0., 1. - length(vQ)), 1.4)); }`,
    }), most);
    this.blob.instanceMatrix = this.herd.mesh.instanceMatrix;
    this.blob.frustumCulled = false;
    this.blob.renderOrder = 7;
    this.group = [this.herd.mesh, this.shadow, this.blob];
  }

  // list: [{x, y, h, turn, step, speed, still, air, size, luck: [넷]}]
  draw(list) {
    this.herd.clear();
    list.slice(0, this.most).forEach((p, i) => {
      const { angles, lift } = gait(p.step, p.speed * (1 - (p.ride || 0)), p.still, p.air || 0, p.ride, p.bank);
      pose(this.values, i, angles, lift);
      this.herd.add(p.x, p.h, p.y, p.size || 1, p.turn, ...p.luck);
    });
    this.herd.done();
    this.shadow.count = this.blob.count = this.herd.mesh.count;
    this.bones.needsUpdate = true;
  }
}

// ── 차 ──────────────────────────────────────────────────────

function carGeometry(kind) {
  // 앞이 +z. 부위는 셰이더가 자리로 나눈다
  const wheel = (z, r, w) => (x, y, zz) => Math.max(Math.hypot(y - r, zz - z) - r, Math.abs(Math.abs(x) - w) - 0.12);
  let field, low, high, s;
  if (kind === "bus") {
    const body = brick(0, 1.72, 0, 1.24, 1.4, 5.4, 0.24), wheels = [wheel(3.3, 0.48, 1.12), wheel(-2.9, 0.48, 1.12)];
    field = (x, y, z) => Math.min(body(x, y, z), ...wheels.map((w) => w(x, y, z)));
    [low, high, s] = [[-1.4, -0.1, -5.6], [1.4, 3.3, 5.6], 0.17];
  } else {
    const suv = kind === "suv", h = suv ? 1.66 : 1.45, body = brick(0, suv ? 0.68 : 0.6, 0, 0.92, suv ? 0.38 : 0.31, 2.3, 0.2), hood = brick(0, suv ? 0.9 : 0.78, 0, 0.86, 0.2, 2.12, 0.16);
    const cabin = (x, y, z) => { // 앞뒤로 기운 유리
      const t = (y - 0.8) / (h - 0.8), front = mix(1.05, suv ? 0.35 : 0.2, t), rear = mix(suv ? -2.1 : -1.75, suv ? -1.85 : -1.1, t), wide = mix(0.86, 0.62, t);
      return Math.max(Math.abs(x) - wide, (z - front) * 0.8, (rear - z) * 0.8, y - h, 0.7 - y) - 0.02;
    };
    const wheels = [wheel(1.42, 0.34, 0.82), wheel(-1.4, 0.34, 0.82)];
    field = (x, y, z) => { const c = cabin(x, y, z), b = Math.min(body(x, y, z), hood(x, y, z)); return Math.min(melt(b, c, 0.12), ...wheels.map((w) => w(x, y, z))); };
    [low, high, s] = [[-1.1, -0.1, -2.5], [1.1, 1.8, 2.5], 0.105];
  }
  const { at, normal, index } = mold(field, low, high, s), geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setIndex(index);
  return geometry;
}

const CAR_COLOR = /* glsl */ `
vec3 p = vRest, n = normalize(vRestNormal);
float luck = vLuck.x, bus = vLuck.y > 1.5 ? 1. : 0., suv = vLuck.y > .5 ? 1. : 0.;
vec3 body = bus > .5 ? (luck < .55 ? ${rgb("#2B62B8")} : ${rgb("#3C8C4A")}) : luck < .27 ? ${rgb("#E9E9E6")} : luck < .5 ? ${rgb("#1D1F22")} : luck < .68 ? ${rgb("#8D9196")} : luck < .78 ? ${rgb("#D7762C")} : luck < .88 ? ${rgb("#2F4468")} : ${rgb("#5A5D60")};
vec3 c = body;
shine = .25;
float r = bus > .5 ? .5 : .35, wz = bus > .5 ? min(abs(p.z - 3.3), abs(p.z + 2.9)) : min(abs(p.z - 1.42), abs(p.z + 1.4));
float roofY = bus > .5 ? 3.05 : mix(1.4, 1.6, suv), sill = bus > .5 ? 1.55 : mix(.93, 1.08, suv);
if (length(vec2(wz, p.y - r)) < r + .035 && abs(p.x) > (bus > .5 ? 1. : .7)) { c = length(vec2(wz, p.y - r)) < r * .58 ? vec3(.42) : vec3(.018); shine = .0; }
else if (p.y > sill && p.y < roofY - .1 && n.y < .75) {
  float post = bus > .5 ? step(.09, abs(fract(p.z / 1.55) - .5)) : step(.045, abs(p.z + .38)) * step(abs(p.x), 9.);
  c = mix(body * .8, vec3(.022, .026, .03), abs(p.z) > (bus > .5 ? 5.2 : 9.) ? 1. : post); shine = .75;
} else if (p.y < (bus > .5 ? .5 : .36)) { c = vec3(.03); shine = 0.; }
float end = bus > .5 ? 5.25 : 2.1, lampY = bus > .5 ? .95 : mix(.7, .82, suv);
if (abs(p.y - lampY) < .09 && abs(p.x) > .5 && abs(p.x) < (bus > .5 ? 1.15 : .84) && abs(p.z) > end) { shine = 0.; c = p.z > 0. ? vec3(.9) : vec3(.35, .01, .01); lamps = p.z > 0. ? vec3(2.4, 2.2, 1.8) : vec3(1.2, .04, .03); }
diffuseColor.rgb = c;`;

export class Cars {
  constructor(shape, ground, count = 110) {
    const material = dress(new MeshLambertMaterial(), "cars", {
      vertexHead: `attribute vec4 aLuck; varying vec3 vRest, vRestNormal, vFace; flat varying vec4 vLuck;`,
      vertex: `vRest = position; vRestNormal = normal; vLuck = aLuck; vFace = mat3(instanceMatrix) * normal;`,
      head: `varying vec3 vRest, vRestNormal, vFace; flat varying vec4 vLuck; float shine = 0.; vec3 lamps = vec3(0.);`, color: CAR_COLOR,
      light: `if (shine > 0.) { vec3 v = normalize(vAt - cameraPosition), m = normalize(vFace), r = reflect(v, m); outgoingLight = mix(outgoingLight, skyColor(normalize(vec3(r.x, abs(r.y) + .05, r.z))), shine * (.12 + .88 * pow(1. - abs(dot(v, m)), 3.)) * .8); outgoingLight += uSunColor * pow(max(dot(r, uSun), 0.), 160.) * shine; }
        outgoingLight += lamps * (.15 + uNight);`,
    });
    this.herds = ["sedan", "suv", "bus"].map((kind) => new Herd(carGeometry(kind), material, count));
    this.group = this.herds.map((h) => h.mesh);
    this.ground = ground;
    this.lines = this.routes(shape);
    const luck = dice(41), total = this.lines.reduce((s, l) => s + l.long * l.weight, 0);
    this.cars = [];
    for (let i = 0; i < count && total; i++) {
      let r = luck() * total, line = this.lines[0];
      for (line of this.lines) { r -= line.long * line.weight; if (r <= 0) break; }
      const bus = !line.fast && luck() < 0.16;
      this.cars.push({ line, at: luck() * line.long, lane: Math.floor(luck() * line.lanes), pace: line.speed * mix(0.8, 1.12, luck()), kind: bus ? 2 : luck() < 0.38 ? 1 : 0, luck: luck(), back: line.both && luck() < 0.5 });
    }
  }

  // 끊어진 길을 앞뒤로 이어 차가 오래 달릴 수 있게 한다
  routes(shape) {
    const SPEED = { trunk: 19, primary: 11, secondary: 10, tertiary: 8, residential: 5.5 };
    const under = (r) => shape.tunnels.some((t) => t.car && r.pts.some(([x, y]) => Math.abs(across(t, x, y)) < t.half));
    const roads = shape.roads.filter((r) => SPEED[r.kind] && (r.level >= 0 || under(r)) && r.pts.some(([x, y]) => Math.hypot(x, y) < 1000)), used = new Set(), out = [];
    for (const start of roads) {
      if (used.has(start)) continue;
      used.add(start);
      let pts = start.pts, grown = true;
      const same = (r) => !used.has(r) && r.kind === start.kind && r.oneway === start.oneway && Math.abs(r.width - start.width) < 5;
      while (grown) {
        grown = false;
        const end = pts[pts.length - 1], first = pts[0];
        const next = roads.find((r) => same(r) && Math.hypot(r.pts[0][0] - end[0], r.pts[0][1] - end[1]) < 1.5), before = roads.find((r) => same(r) && Math.hypot(r.pts[r.pts.length - 1][0] - first[0], r.pts[r.pts.length - 1][1] - first[1]) < 1.5);
        if (next) { pts = [...pts, ...next.pts.slice(1)]; used.add(next); grown = true; } else if (before) { pts = [...before.pts, ...pts.slice(1)]; used.add(before); grown = true; }
      }
      const at = [0];
      pts.slice(1).forEach((b, i) => at.push(at[i] + Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1])));
      const long = at[at.length - 1];
      if (long < 90) continue;
      const lanes = Math.max(1, Math.round(start.oneway ? (start.width - 1) / 3.3 : (start.width - 1) / 6.6));
      out.push({ pts, at, long, lanes, width: start.width, both: !start.oneway, speed: SPEED[start.kind], fast: start.kind === "trunk", weight: start.kind === "trunk" ? 2.4 : start.kind === "residential" ? 0.25 : 1 });
    }
    return out;
  }

  // height(x, y, 나아가는 방향)는 길바닥의 높이. ahead(차의 자리, 나아가는 방향)가 참이면 멈춰 선다
  move(dt, height, ahead = () => false) {
    for (const h of this.herds) h.clear();
    for (const car of this.cars) {
      const { line } = car;
      car.go = Math.min(1, Math.max(0, (car.go ?? 1) + (car.held ? -dt * 1.8 : dt * 0.5)));
      car.at = (car.at + car.pace * car.go * dt) % line.long;
      const s = car.back ? line.long - car.at : car.at;
      let i = car.i || 0;
      if (i >= line.at.length - 1 || line.at[i] > s) i = 0;
      while (i < line.at.length - 2 && line.at[i + 1] < s) i++;
      car.i = i;
      const a = line.pts[i], b = line.pts[i + 1], l = line.at[i + 1] - line.at[i] || 1, t = (s - line.at[i]) / l, sign = car.back ? -1 : 1;
      const ux = ((b[0] - a[0]) / l) * sign, uy = ((b[1] - a[1]) / l) * sign, off = line.both ? 1.8 + car.lane * 3.3 : -line.width / 2 + 2.1 + car.lane * 3.3;
      const x = a[0] + (b[0] - a[0]) * t + uy * off, y = a[1] + (b[1] - a[1]) * t - ux * off;
      if (Math.hypot(x, y) > 1100) continue;
      car.held = ahead(x, y, ux, uy);
      const h = height(x, y, ux, uy), fade = Math.min(1, s / 14, (line.long - s) / 14);
      if (fade < 0.1) continue;
      this.herds[car.kind].add(x, h, y, 1, Math.atan2(ux, -uy) , car.luck, car.kind);
    }
    for (const h of this.herds) h.done();
  }
}
