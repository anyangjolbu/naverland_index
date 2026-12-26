// 3D 임장의 산: 나무 사이의 덤불과 화강암 바위.
// 자료에는 숲의 테두리와 나무만 있어 비탈이 휑했다. 서울의 산에서 흔한 것만 둔다: 국수나무 같은 여린 덤불, 진달래, 그늘의 짙은 떨기, 사초, 풍화된 화강암.
// 바위는 조각을 지을 때 자리를 정해 몸과 차를 막고(rocksOf), 덤불은 눈 둘레에만 그때그때 놓는다. 같은 자리에는 언제나 같은 것이 난다.
import { BufferAttribute, BufferGeometry, DoubleSide, MeshDepthMaterial, MeshLambertMaterial } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261227bangbae3";
import { crag, rockMaterial } from "./tour-garden.js?v=20261227bangbae3";
import { foliage, LEAF } from "./tour-matter.js?v=20261227bangbae3";
import { dice, ease, Herd, mix } from "./tour-mold.js?v=20261227bangbae3";
import { tier } from "./tour-tier.js?v=20261227bangbae3";
import { season } from "./tour-tree.js?v=20261227bangbae3";
import { rgb } from "./tour-world.js?v=20261227bangbae3";

const REACH = [42, 52, 68, 90], NEAR = 19, STEP = 1.7, BLOCK = 5, ROCK = 6, SHAPES = 3; // 덤불을 그리는 거리(단계마다)와 가까운 꼴의 거리, 덤불의 간격(m), 한 번에 살피는 칸, 바위 한 줄의 수

const hash = (i, j, k = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const cloud = (x, y, k) => { // 0~1 사이의 부드러운 얼룩
  const i = Math.floor(x), j = Math.floor(y), u = ease(0, 1, x - i), v = ease(0, 1, y - j);
  return mix(mix(hash(i, j, k), hash(i + 1, j, k), u), mix(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v);
};
const AROUND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
const wooded = (ground, x, y, r) => AROUND.every(([u, v]) => ground.wildAt(x + u * r, y + v * r));

// ── 바위의 자리 ── [ox, oy]는 조각의 한가운데, half는 그 반 너비, taken(x, y)는 비워 둘 곳인지. 한 줄에 x, y, 놓이는 높이, 반지름, 키, 방향과 꼴(정수가 꼴, 소수가 방향)
export function rocksOf(ground, [ox, oy], half, trees, taken) {
  const rows = [], step = 5, stems = new Map(), key = (x, y) => Math.floor(x / 4) * 10007 + Math.floor(y / 4);
  for (let i = 0; i < trees.length; i += 3) { const k = key(trees[i], trees[i + 1]); (stems.get(k) || stems.set(k, []).get(k)).push([trees[i], trees[i + 1]]); }
  const clear = (x, y, r) => { for (let u = -4; u <= 4; u += 4) for (let v = -4; v <= 4; v += 4) if ((stems.get(key(x + u, y + v)) || []).some(([a, b]) => Math.hypot(a - x, b - y) < r + 0.35)) return false; return true; };
  const put = (x, y, r, luck) => {
    if (Math.abs(x) >= half || Math.abs(y) >= half || !wooded(ground, x, y, r + 0.5) || !clear(x, y, r * 0.8) || taken(x, y)) return;
    const tall = r * mix(0.75, 1.25, luck), low = Math.min(...AROUND.map(([u, v]) => ground.at(x + u * r * 0.7, y + v * r * 0.7)));
    rows.push(x, y, low + tall * 0.12, r, tall, Math.floor(luck * 97) % SHAPES + ((luck * 31.7) % 1) * 0.999);
  };
  const i0 = Math.ceil((ox - half) / step), i1 = (ox + half) / step, j0 = Math.ceil((oy - half) / step), j1 = (oy + half) / step;
  for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
    const a = hash(i, j, 1), b = hash(i, j, 2), c = hash(i, j, 3), x = (i + b * 0.9) * step - ox, y = (j + c * 0.9) * step - oy;
    if (!ground.wildAt(x, y)) continue;
    const slope = Math.hypot(ground.at(x + 2, y) - ground.at(x - 2, y), ground.at(x, y + 2) - ground.at(x, y - 2)) / 4;
    if (a > 0.03 + ease(0.5, 0.8, cloud((i * step) / 17, (j * step) / 17, 4)) * (0.22 + Math.min(slope, 0.6) * 0.9)) continue; // 가파른 데일수록 흙이 씻겨 바위가 드러난다
    const r = mix(0.28, 1.5, hash(i, j, 5) ** 2.6);
    put(x, y, r, b);
    for (let k = 0, n = Math.floor(c * 3.4); k < n; k++) { const t = hash(i, j, 6 + k) * 6.283, far = r + 0.3 + hash(i, j, 9 + k) * 1.1; put(x + Math.cos(t) * far, y + Math.sin(t) * far, r * mix(0.25, 0.5, hash(i, j, 12 + k)), hash(i, j, 15 + k)); } // 곁에 떨어져 나온 조각
  }
  return Float32Array.from(rows);
}

// ── 덤불의 꼴 ── 밑동에서 비스듬히 퍼지는 잔가지 사진들. 키가 1쯤이고 폭도 그만하다
function bush(count, seed) {
  const at = [], normal = [], uv = [], index = [], luck = dice(seed);
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996 + luck() * 0.5, lean = mix(0.08, 1.12, ((i + 0.5) / count) ** 1.2) * mix(0.75, 1.2, luck()), c = Math.cos(a), s = Math.sin(a), up = Math.cos(lean), out = Math.sin(lean), size = mix(0.42, 1.06, luck() ** 0.8) * (count < 9 ? 1.15 : 1), wide = size * mix(0.7, 1.1, luck()) * (count < 9 ? 1.2 : 1), foot = 0.04 + luck() * 0.2; // 여러 줄기가 제멋대로 벋는다
    const spin = luck() * 1.2 - 0.6, ax = -s * Math.cos(spin) - c * up * Math.sin(spin), ay = out * Math.sin(spin), az = c * Math.cos(spin) - s * up * Math.sin(spin), n = at.length / 3, flip = luck() < 0.5;
    for (const [u, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
      const x = c * (foot + out * v * size) + ax * u * wide, y = v * size * up + ay * u * wide - 0.03, z = s * (foot + out * v * size) + az * u * wide, l = Math.hypot(x, y * 0.5 + 0.45, z);
      at.push(x, y, z);
      normal.push(x / l, (y * 0.5 + 0.45) / l, z / l);
      uv.push(flip ? 0.5 - u : u + 0.5, v);
    }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new BufferGeometry();
  for (const [name, list, size] of [["position", at, 3], ["normal", normal, 3], ["uv", uv, 2]]) g.setAttribute(name, new BufferAttribute(new Float32Array(list), size));
  g.setIndex(index);
  return g;
}

const CELL = `int cell = kind == ${LEAF.reed} ? ${LEAF.reed} : uSeason.z > .5 ? ${LEAF.bare} : kind == ${LEAF.azalea} && uSeason.x < .5 ? ${LEAF.box} : kind;`; // 진달래는 봄에만 꽃이 피고, 겨울에는 가지만 남는다
const SPRAY = "texture2D(uLeaf, (vec2(float(cell % 4), float(cell / 4)) + vec2(vUv.x, 1. - vUv.y)) * vec2(.25, .5))";

function bushMaterial(reach) {
  return dress(new MeshLambertMaterial({ side: DoubleSide, alphaTest: 0.4, alphaToCoverage: true }), "wild", {
    uniforms: { ...foliage, ...season, uReach: { value: reach } },
    vertexHead: "attribute vec4 aLuck; uniform float uTime, uReach; varying vec2 vUv; varying vec4 vLuck; varying vec3 vOut; varying float vTall;",
    vertex: /* glsl */ `
      vec3 o = instanceMatrix[3].xyz;
      vUv = uv; vLuck = aLuck; vTall = clamp(position.y, 0., 1.); vOut = mat3(instanceMatrix) * normal;
      transformed *= smoothstep(uReach, uReach * .8, distance(o.xz, cameraPosition.xz));
      transformed.xz += vec2(.022, .016) * vTall * vTall * (sin(uTime * 1.3 + o.x * .3 + o.z * .2 + aLuck.x * 6.) * .7 + sin(uTime * 3.1 + position.x * 5. + aLuck.x * 9.) * .3);`,
    head: "uniform sampler2D uLeaf; uniform vec3 uSeason; uniform float uNear; varying vec2 vUv; varying vec4 vLuck; varying vec3 vOut; varying float vTall;",
    color: /* glsl */ `
      int kind = int(vLuck.y + .5); ${CELL}
      vec4 t = ${SPRAY};
      vec2 dx = dFdx(vUv), dy = dFdy(vUv);
      t.a *= 1. + max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)) * 262144.)) * .26; // 멀어져도 잎이 성겨지지 않게
      if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > smoothstep(uNear * .55, uNear, distance(vAt, cameraPosition))) discard; // 눈앞을 가리지 않는다
      float lum = dot(t.rgb, vec3(.2126, .7152, .0722)), petal = cell == ${LEAF.azalea} ? smoothstep(.05, .15, t.r - t.g) : 0.;
      vec3 leaf = mix(vec3(lum), t.rgb, .66) * mix(vec3(.44, .50, .38), vec3(.76, .72, .52), vLuck.x);
      vec3 rust = (kind == ${LEAF.reed} ? ${rgb("#A9905C")} : mix(${rgb("#8C4A26")}, ${rgb("#A67A34")}, vLuck.z)) * clamp(lum * 4.6, .3, .95);
      leaf = mix(leaf, rust, clamp(uSeason.y * mix(.45, .95, vLuck.z) + (kind == ${LEAF.reed} ? uSeason.z * .9 : 0.), 0., 1.));
      leaf = mix(leaf, mix(${rgb("#4A4A2C")}, mix(${rgb("#A8658C")}, ${rgb("#D6A2BE")}, clamp(lum * 5., 0., 1.)), smoothstep(.42, .6, texture2D(uNoise, vAt.xy * 1.7 + vAt.z).r)), petal); // 진달래는 잎보다 먼저 드문드문 핀다
      diffuseColor = vec4(leaf * mix(.46, 1.06, smoothstep(0., .75, vTall)) * mix(.82, 1.16, texture2D(uNoise, vAt.xz * .9).g), t.a);
      bent = normalize(vOut);
      open = mix(.5, 1.15, smoothstep(0., .7, vTall));`,
    light: "outgoingLight += diffuseColor.rgb * sunHit * vec3(.42, .40, .16) * pow(max(dot(normalize(vAt - cameraPosition), uSun), 0.), 3.);", // 해를 마주 보면 잎이 비친다
  });
}

function bushShadow() {
  const depth = new MeshDepthMaterial({ side: DoubleSide, alphaTest: 0.4 });
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, foliage, season);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aLuck; varying vec2 vUv; flat varying float vKind;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvUv = uv; vKind = aLuck.y;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uLeaf; uniform vec3 uSeason; varying vec2 vUv; flat varying float vKind;")
      .replace("#include <map_fragment>", `int kind = int(vKind + .5); ${CELL} diffuseColor.a = ${SPRAY}.a;`);
  };
  depth.customProgramCacheKey = () => "wild-depth";
  return depth;
}

export class Wild {
  constructor() {
    this.reach = REACH[tier.level];
    const leaves = bushMaterial(this.reach), stone = rockMaterial(true), casts = tier.level > 1;
    this.near = new Herd(bush(17, 5), leaves, 420, { shadow: casts });
    this.near.mesh.customDepthMaterial = bushShadow();
    this.far = new Herd(bush(6, 6), leaves, [900, 1300, 2200, 3600][tier.level]);
    this.rocks = Array.from({ length: SHAPES * 2 }, (_, i) => new Herd(crag(31 + (i >> 1) * 7, i & 1 ? 1 : 2), stone, i & 1 ? 160 : 40, { shadow: casts && !(i & 1) })); // 짝수는 가까운 꼴, 홀수는 먼 꼴
    this.herds = [this.near, this.far, ...this.rocks];
    this.group = this.herds.map((h) => h.mesh);
    this.clear();
  }

  clear() { for (const h of this.herds) { h.clear(); h.done(); } this.last = null; }

  // lots: 서 있는 조각들의 바위, pace: 눈이 움직이는 빠르기(m/s), bare(x, y): 비워 둘 곳인지
  follow(x, y, { ground, lots, on, pace, bare }) {
    if (!on) { if (this.last) this.clear(); return; }
    if (this.last && this.last[2] === lots && Math.hypot(x - this.last[0], y - this.last[1]) < 2.5 + pace * 0.4) return;
    this.last = [x, y, lots];
    for (const h of this.herds) h.clear();
    this.grow(x, y, ground, bare);
    for (const rows of lots) for (let i = 0; i < rows.length; i += ROCK) {
      const d = Math.hypot(rows[i] - x, rows[i + 1] - y), r = rows[i + 3];
      if (d > this.reach + 30 || d > 25 + r * 90) continue; // 작은 것은 가까이서만
      const look = rows[i + 5], shape = Math.floor(look);
      this.rocks[shape * 2 + (d > 16 ? 1 : 0)].add(rows[i], rows[i + 2], rows[i + 1], r, (look - shape) * 6.283, 0, 0, 0, 0, rows[i + 4]);
    }
    for (const h of this.herds) h.done();
  }

  grow(x, y, ground, bare) {
    const wide = STEP * BLOCK, n = Math.ceil(this.reach / wide), i0 = Math.round(x / wide), j0 = Math.round(y / wide), far = this.reach ** 2;
    for (let bi = i0 - n; bi <= i0 + n; bi++) for (let bj = j0 - n; bj <= j0 + n; bj++) {
      if (!AROUND.some(([u, v]) => ground.wildAt((bi + 0.5 + u * 0.4) * wide, (bj + 0.5 + v * 0.4) * wide))) continue; // 거리에서는 여기서 끝난다
      for (let i = bi * BLOCK; i < (bi + 1) * BLOCK; i++) for (let j = bj * BLOCK; j < (bj + 1) * BLOCK; j++) {
        const a = hash(i, j, 21), b = hash(i, j, 22), c = hash(i, j, 23), px = (i + b) * STEP, py = (j + c) * STEP, d = (px - x) ** 2 + (py - y) ** 2;
        if (d > far || a > 0.07 + 0.62 * ease(0.38, 0.72, cloud(px / 8, py / 8, 24))) continue;
        if (!wooded(ground, px, py, 0.8) || bare(px, py)) continue;
        const sort = cloud(px / 21, py / 21, 25) + (hash(i, j, 26) - 0.5) * 0.5, kind = b < 0.24 ? LEAF.reed : sort < 0.14 ? LEAF.azalea : sort < 0.52 ? LEAF.box : LEAF.elm;
        const tall = kind === LEAF.reed ? mix(0.35, 0.7, c) : kind === LEAF.box ? mix(0.45, 0.9, c) : mix(0.6, 1.45, c * c), size = kind === LEAF.reed ? tall * 0.8 : mix(0.75, 1.15, a * 1.4) * Math.max(0.6, tall * 0.85);
        (d < NEAR * NEAR ? this.near : this.far).add(px, ground.at(px, py), py, size, a * 97, hash(i, j, 27), kind, b, 0, tall);
      }
    }
  }
}
