// 3D 임장의 고가도로: 두 오르막과 가운데의 다리. 길바닥, 난간, 옹벽, 다리 밑, 기둥, 길에 그은 선과 가로등을 짓고, 그 위와 밑을 딛는 높이를 알려 준다.
// 어디를 얼마나 높이 지나는지는 단지 자료(street.flyovers)에 있다. s는 북쪽 끝에서 잰 길이, o는 가운데에서 오른쪽으로 잰 거리(m)
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshLambertMaterial } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261227bangbae1";
import { roadLamp } from "./tour-gear.js?v=20261227bangbae1";
import { matter, MATTER, MATTER_GLSL } from "./tour-matter.js?v=20261227bangbae1";
import { layStripes } from "./tour-road.js?v=20261227bangbae1";
import { paint } from "./tour-world.js?v=20261227bangbae1";

const FENCE = 0.86, RAIL = 1.22, WALLS = 7; // 난간벽과 그 위 관의 높이, 난간이 시작되는 곳
const SLAB = 0.34, BEAM = 5.2; // 옆으로 내민 바닥판의 두께, 가운데 상자의 반폭

export class Flyover {
  constructor({ name, line, rise, half, rim, thick, open, piers, high }, ground) { // high: 조각에 실린 고가는 다른 조각까지 뻗어서 제 높이를 들고 온다
    Object.assign(this, { name, half, rim, thick, open, piers, ground, edge: half + rim, pts: line });
    this.at = [0];
    for (let i = 1; i < line.length; i++) this.at.push(this.at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    this.long = this.at[this.at.length - 1];
    this.high = high || line.map(([x, y], i) => ground.at(x, y) - ground.sink(x, y) + rise[i]);
    const dirs = line.slice(1).map((b, i) => { const l = this.at[i + 1] - this.at[i]; return [(b[0] - line[i][0]) / l, (b[1] - line[i][1]) / l]; });
    this.side = line.map((_, i) => { const a = dirs[Math.max(0, i - 1)], b = dirs[Math.min(dirs.length - 1, i)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [y / l, -x / l]; }); // 오른쪽
    const xs = line.map((p) => p[0]), ys = line.map((p) => p[1]);
    this.box = [Math.min(...xs) - this.edge, Math.min(...ys) - this.edge, Math.max(...xs) + this.edge, Math.max(...ys) + this.edge];
  }

  part(s) { let low = 0, high = this.at.length - 2; while (low < high) { const mid = (low + high + 1) >> 1; if (this.at[mid] <= s) low = mid; else high = mid - 1; } return low; }

  level(s) { const i = this.part(s), t = Math.min(1, Math.max(0, (s - this.at[i]) / (this.at[i + 1] - this.at[i]))); return this.high[i] + (this.high[i + 1] - this.high[i]) * t; } // 가운데의 높이

  spot(s, o = 0) { // [x, y, 나아가는 쪽, 오른쪽]
    const i = this.part(s), t = (s - this.at[i]) / (this.at[i + 1] - this.at[i]), a = this.pts[i], b = this.pts[i + 1], m = this.side[i], n = this.side[i + 1], x = m[0] + (n[0] - m[0]) * t, y = m[1] + (n[1] - m[1]) * t, l = Math.hypot(x, y), r = [x / l, y / l];
    return { x: a[0] + (b[0] - a[0]) * t + r[0] * o, y: a[1] + (b[1] - a[1]) * t + r[1] * o, u: [-r[1], r[0]], r };
  }

  find(x, y) { // 그 자리의 [s, o]. 다리를 벗어나면 null
    const { box, pts, at } = this;
    if (x < box[0] || y < box[1] || x > box[2] || y > box[3]) return null;
    let best = null, most = this.edge;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], l = at[i + 1] - at[i], ux = (pts[i + 1][0] - ax) / l, uy = (pts[i + 1][1] - ay) / l, t = (x - ax) * ux + (y - ay) * uy;
      if ((i ? t < -0.3 : t < 0) || (i < pts.length - 2 ? t > l + 0.3 : t > l)) continue;
      const o = (x - ax) * uy - (y - ay) * ux;
      if (Math.abs(o) <= most) { most = Math.abs(o); best = [at[i] + Math.min(l, Math.max(0, t)), o]; }
    }
    return best;
  }

  // 길바닥의 높이. 땅에 닿는 두 끝에서는 땅의 기울기를 따른다
  top(x, y, s) {
    const h = this.level(s);
    return s > 45 && s < this.long - 45 ? h : Math.max(h, this.ground.at(x, y) - this.ground.sink(x, y)) + 0.02;
  }

  deck(x, y) { const f = this.find(x, y); return f && this.top(x, y, f[0]); }

  spans(s) { return s > this.open[0] && s < this.open[1]; } // 밑이 트인 곳

  // 밑을 지나는 사람의 머리 위. 막힌 곳이면 null
  under(x, y) { const f = this.find(x, y); return f && this.spans(f[0]) ? this.level(f[0]) - (Math.abs(f[1]) < BEAM ? this.thick : SLAB) : null; }

  // 몸을 막는 벽: [a, b, 밑, 위, 두께]
  walls() {
    const out = [], STEP = 4, corner = (s, o) => { const p = this.spot(s, o); return [p.x, p.y]; };
    for (const side of [-1, 1]) for (let s = WALLS; s < this.long - WALLS - 0.1; s += STEP) {
      const e = Math.min(this.long - WALLS, s + STEP), mid = (s + e) / 2, h = this.level(mid);
      out.push([corner(s, side * (this.edge - 0.2)), corner(e, side * (this.edge - 0.2)), this.spans(mid) ? h - SLAB : -99, h + RAIL, 0.2]);
    }
    for (const s of this.open) out.push([corner(s, -this.edge), corner(s, this.edge), -99, this.level(s) - 0.6, 0.1]);
    for (const s of this.piers) for (const o of [-2.9, 2.9]) out.push([corner(s, o), corner(s, o + 0.01), -99, this.level(s) - this.thick, 0.8]);
    return out;
  }
}

// kit(x, y): 그 언저리의 것을 모아 짓는 더미. 돌려주는 것: 화면에 올릴 것(meshes), 불빛의 자리(lamps)
export function buildFlyovers(flyovers, pile, kits) {
  const meshes = [], lamps = [];
  for (const fly of flyovers) {
    meshes.push(surface(fly));
    body(fly, pile);
    stripes(fly).forEach((mesh) => meshes.push(mesh));
    for (let s = 24, side = 1; s < fly.long - 20; s += 27, side = -side) {
      const { x, y, r } = fly.spot(s, side * (fly.edge - 0.2)), n = [-r[0] * side, -r[1] * side], h = fly.level(s) + FENCE;
      const { light } = roadLamp(kits.at(x, y), { x, y, h, u: [n[1], -n[0]], n }, { tall: 8.6, arm: 2.2 });
      lamps.push({ x: light[0], y: light[1], h: light[2], reach: 21, power: 0.5, size: 1.5 });
    }
  }
  return { meshes, lamps };
}

const steps = (from, to, every) => { const n = Math.max(1, Math.round((to - from) / every)); return Array.from({ length: n + 1 }, (_, k) => from + ((to - from) * k) / n); };

function surface(fly) { // 아스팔트
  const rows = steps(0, fly.long, 4), across = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((k) => k * fly.edge), at = [], mark = [], normal = [], index = [];
  rows.forEach((s, i) => across.forEach((o, j) => {
    const { x, y, u } = fly.spot(s, o), slope = (fly.level(Math.min(fly.long, s + 1)) - fly.level(Math.max(0, s - 1))) / 2;
    at.push(x, fly.top(x, y, s), -y);
    mark.push(s, o);
    normal.push(-u[0] * slope, 1, u[1] * slope);
    if (i && j) { const d = i * across.length + j, c = d - 1, b = d - across.length, a = b - 1; index.push(a, b, c, b, d, c); } // 위에서 볼 때 시계 반대 방향
  }));
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("aDeck", new BufferAttribute(new Float32Array(mark), 2));
  geometry.setIndex(index);
  const mesh = new Mesh(geometry, deckMaterial());
  mesh.receiveShadow = true;
  return mesh;
}

export function deckMaterial() {
  return dress(new MeshLambertMaterial(), "deck", {
    uniforms: matter, vertexHead: "attribute vec2 aDeck; varying vec2 vDeck; varying vec3 vFace;", vertex: "vDeck = aDeck; vFace = normal;", head: `${MATTER_GLSL}\nvarying vec2 vDeck; varying vec3 vFace;`,
    color: /* glsl */ `
      vec2 q = vDeck, dx = dFdx(q), dy = dFdy(q); float far = distance(cameraPosition, vAt), near = exp(-far / 26.);
      Skin a = skinOf(${MATTER.asphalt}, q, dx, dy);
      vec3 c = vec3(.078, .081, .087) * mix(vec3(1.), patternOf(${MATTER.asphalt}, a.color), .75);
      float lane = abs(fract((abs(q.y) - .2) / 3.4) - .5); // 바퀴가 지나는 두 줄은 닳아 매끈하고 어둡다
      c *= mix(.86, 1.06, smoothstep(.0, .3, abs(lane - .26))) * mix(.86, 1.13, texture2D(uNoise, vec2(q.x * .006, q.y * .16)).r) * mix(.88, 1.1, texture2D(uNoise, q * .11).g);
      c *= mix(.62, 1., smoothstep(0., .5, 7.1 - abs(q.y))); // 난간 밑에 쌓인 먼지와 물때
      bent = normalize(vFace + vec3(a.slope.x, 0., -a.slope.y) * near * .7);
      diffuseColor.rgb = c;`,
    light: "outgoingLight = rained(outgoingLight, vFace.y > .5 ? .9 : 0., .6);",
  });
}

function stripes(fly) { // 선: 가운데 노란 두 줄, 차로 사이의 끊긴 줄, 양옆의 흰 줄, 두 끝에서 갈라지는 빗금
  const along = (from, to, o) => steps(from, to, 4).map((s) => { const p = fly.spot(s, o); return [p.x, p.y]; }), lines = [], L = fly.long, W = 0, Y = 1;
  for (const o of [-0.17, 0.17]) lines.push({ color: Y, wide: 0.13, on: 0, off: 0, pts: along(0, L, o) });
  for (const o of [-3.55, 3.55]) lines.push({ color: W, wide: 0.13, on: 3, off: 5, pts: along(1, L - 1, o) });
  for (const o of [-(fly.half - 0.35), fly.half - 0.35]) lines.push({ color: W, wide: 0.15, on: 0, off: 0, pts: along(0, L, o) });
  for (const s of fly.piers.filter((_, i) => i % 2).concat(fly.open)) lines.push({ color: 4, wide: 0.22, on: 0, off: 0, pts: [-1, 1].map((k) => { const p = fly.spot(s, k * fly.half); return [p.x, p.y]; }) }); // 이음매
  return layStripes(lines, { at: (x, y) => fly.deck(x, y) ?? fly.ground.at(x, y), sink: () => 0 }).children;
}

function body(fly, pile) {
  const { edge, half, long, thick, open, ground } = fly, wall = paint("#8E877B"), cap = paint("#B3AEA3"), low = paint("#8A8780"), dim = paint("#75726C"), pipe = paint("#6B4632"), rows = [...new Set([...steps(0, open[0], 4), ...steps(open[0], open[1], 4), ...steps(open[1], long, 4)])];
  const xy = (s, o) => { const p = fly.spot(s, o); return [p.x, p.y]; };
  // 두 자리를 잇는 기울 수 있는 면. down이면 아래를 본다
  const flat = (s, e, o, w, hs, he, look, down = false) => {
    const v = [[s, o, hs], [s, w, hs], [e, w, he], [e, o, he]].map(([a, b, h]) => { const [x, y] = xy(a, b); return pile.point(x, h, y, 0, down ? -1 : 1, 0, b, a, 0, 0, look); });
    down ? pile.quad(v[3], v[2], v[1], v[0]) : pile.quad(v[0], v[1], v[2], v[3]);
  };
  // s에서 e까지 선 벽. out: 바깥이 오른쪽(1)인지 왼쪽(-1)인지
  const stand = (s, e, o, out, ls, le, hs, he, look) => (out > 0 ? pile.wall(xy(s, o), xy(e, o), ls, hs, look, le, he) : pile.wall(xy(e, o), xy(s, o), le, he, look, ls, hs));
  const foot = (s, o) => ground.at(...xy(s, o)) - 0.6;
  rows.slice(1).forEach((e, i) => {
    const s = rows[i], hs = fly.level(s), he = fly.level(e), free = fly.spans((s + e) / 2);
    for (const side of [-1, 1]) {
      const a = side * half, b = side * edge, inner = Math.min(a, b), outer = Math.max(a, b);
      if (e > WALLS && s < long - WALLS) {
        stand(s, e, a, -side, hs - 0.05, he - 0.05, hs + FENCE, he + FENCE, wall);
        stand(s, e, b, side, hs + 0.1, he + 0.1, hs + FENCE - 0.16, he + FENCE - 0.16, wall);
        stand(s, e, b + side * 0.05, side, hs + FENCE - 0.16, he + FENCE - 0.16, hs + FENCE, he + FENCE, cap);
        flat(s, e, inner - (side < 0 ? 0.05 : 0), outer + (side > 0 ? 0.05 : 0), hs + FENCE, he + FENCE, cap);
        const o = side * (edge - 0.2), p = xy(s, o), q = xy(e, o);
        pile.rod([...p, hs + RAIL], [...q, he + RAIL], 0.045, 0.045, pipe, 6);
        for (let k = 0; k < 2; k++) { const m = s + ((e - s) * (k + 0.5)) / 2, { x, y, u } = fly.spot(m, o), h = fly.level(m); pile.box(x, y, u, 0.07, 0.07, h + FENCE - 0.02, h + RAIL, pipe); }
      }
      if (free) { // 옆으로 내민 바닥판과 가운데 상자의 옆면
        stand(s, e, b, side, hs - SLAB, he - SLAB, hs + 0.1, he + 0.1, cap);
        const g = side * BEAM;
        flat(s, e, Math.min(b, g), Math.max(b, g), hs - SLAB, he - SLAB, dim, true);
        stand(s, e, g, side, hs - thick, he - thick, hs - SLAB, he - SLAB, low);
      } else stand(s, e, b, side, Math.min(foot(s, b), hs), Math.min(foot(e, b), he), hs + 0.1, he + 0.1, wall);
    }
    if (free) flat(s, e, -BEAM, BEAM, hs - thick, he - thick, dim, true);
  });
  for (let s = WALLS + 5; s < long - WALLS; s += 9) if (!fly.spans(s)) for (const side of [-1, 1]) { // 옹벽의 세로 이음매
    const { x, y, u } = fly.spot(s, side * edge), h = fly.level(s);
    pile.box(x, y, u, 0.05, 0.03, Math.min(foot(s, side * edge), h), h + FENCE - 0.16, paint("#4E4A43"));
  }
  for (const [k, s] of open.entries()) { // 다리가 걸리는 벽. 트인 쪽을 본다
    const a = xy(s, -edge), b = xy(s, edge), h = fly.level(s), base = Math.min(foot(s, -edge), foot(s, edge));
    k ? pile.wall(a, b, base, h, wall) : pile.wall(b, a, base, h, wall);
  }
  for (const s of [WALLS, long - WALLS]) for (const side of [-1, 1]) { // 난간의 끝: 노랑과 검정의 충격 흡수대
    const near = s < long / 2, { x, y, u } = fly.spot(s + (near ? -0.9 : 0.9), side * (edge - 0.25)), h = fly.top(x, y, near ? 1 : long - 1);
    for (let k = 0; k < 4; k++) pile.box(x, y, u, 1.7, 0.62, h - 0.1 + k * 0.26, h + (k + 1) * 0.26 - 0.1, paint(k % 2 ? "#D9A514" : "#26272A"));
  }
  for (const s of fly.piers) { // 두 기둥과 그 위의 보
    const { x, y, u, r } = fly.spot(s), h = fly.level(s) - thick, base = ground.at(x, y) - 0.6;
    pile.box(x, y, r, 10.2, 1.7, h - 1.15, h, low, true);
    for (const o of [-2.9, 2.9]) pile.rod([x + r[0] * o, y + r[1] * o, base], [x + r[0] * o, y + r[1] * o, h - 1.1], 0.78, 0.78, low, 16);
    pile.box(x, y, r, 8.4, 2.4, base, base + 0.75, wall);
  }
}
