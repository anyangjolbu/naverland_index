// 3D 임장의 볼거리와 표지: 달빛무지개분수, 멀리 선 타워, 공사장, 이름을 거는 곳, 현관의 빛기둥, 땅에 그리는 길 안내선, 내다보는 방.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, InstancedMesh, Mesh, ShaderMaterial,
} from "./vendor/three.js?v=188c";
import { AIR, air } from "./tour-air.js?v=20261226cards8";
import { cutsOf, paint, Pile, stuffMaterial } from "./tour-world.js?v=20261226cards8";

export const ISLET = -5.16; // 세빛섬 바닥의 높이. 섬으로 건너는 다리와 이어진다

const middle = (ring) => ring.reduce(([a, b], [x, y]) => [a + x / ring.length, b + y / ring.length], [0, 0]);
const round = (x, y, r, sides = 12) => Array.from({ length: sides }, (_, i) => [x + Math.cos((i / sides) * Math.PI * 2) * r, y + Math.sin((i / sides) * Math.PI * 2) * r]);
const DONE = `#include <tonemapping_fragment>
#include <colorspace_fragment>`;

// 높이마다 크기가 달라지는 기둥. steps: [[높이, 배율], …]
function loft(pile, ring, steps, look, roof) {
  const [cx, cy] = middle(ring), at = ([h, s], [x, y]) => [cx + (x - cx) * s, cy + (y - cy) * s, h];
  steps.slice(1).forEach((up, k) => {
    let along = 0;
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], a = at(steps[k], p), b = at(steps[k], q), c = at(up, q), d = at(up, p);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, long = Math.hypot(...u);
      const put = ([x, y, h], s) => pile.point(x, h, y, n[0] / l, n[2] / l, n[1] / l, along + s, h - steps[0][0], long, up[0] - steps[k][0], look);
      pile.quad(put(a, 0), put(b, long), put(c, long), put(d, 0));
      along += long;
    });
  });
  if (roof) pile.cap(ring.map((p) => at(steps[steps.length - 1], p).slice(0, 2)), steps[steps.length - 1][0], roof);
}

// ── 달빛무지개분수 ──────────────────────────────────────────

export class Jets {
  constructor(shape) {
    const [a, b] = shape.fountain, bridge = shape.bridges.find((o) => o.name === "반포대교"), long = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / long, uy = (b[1] - a[1]) / long;
    const at = [], look = [], index = [], rows = 14, columns = Math.round(long / 5);
    // 다리의 두 가장자리: 가운데 줄에서 옆으로 재서, 램프로 갈라지는 곳은 가운뎃값으로 누른다
    const edges = Array.from({ length: columns + 1 }, (_, k) => {
      const s = (long * k) / columns, x = a[0] + ux * s, y = a[1] + uy * s, hits = [];
      bridge.ring.forEach((p, i) => {
        const q = bridge.ring[(i + 1) % bridge.ring.length], dp = (p[0] - x) * ux + (p[1] - y) * uy, dq = (q[0] - x) * ux + (q[1] - y) * uy;
        if (dp < 0 !== dq < 0) { const t = dp / (dp - dq); hits.push((p[0] + (q[0] - p[0]) * t - x) * -uy + (p[1] + (q[1] - p[1]) * t - y) * ux); }
      });
      return [Math.min(...hits.filter((h) => h < 0 && h > -60)), Math.max(...hits.filter((h) => h > 0 && h < 60))];
    });
    const usual = [0, 1].map((k) => edges.map((e) => e[k]).filter(Number.isFinite).sort((p, q) => p - q)).map((l) => l[l.length >> 1]);
    [0, 1].forEach((k) => {
      const sign = k ? 1 : -1, first = at.length / 3;
      for (let i = 0; i <= columns; i++) for (let j = 0; j <= rows; j++) {
        const s = (long * i) / columns, t = j / rows, out = usual[k] + sign * (0.4 + 21 * t);
        at.push(a[0] + ux * s - uy * out, bridge.top + 1 + 7 * t - 27 * t * t, -(a[1] + uy * s + ux * out));
        look.push(s, t);
        if (i < columns && j < rows) { const o = first + i * (rows + 1) + j; index.push(o, o + rows + 1, o + 1, o + 1, o + rows + 1, o + rows + 2); }
      }
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(look), 2));
    geometry.setIndex(index);
    this.mesh = new Mesh(geometry, new ShaderMaterial({
      uniforms: { ...air }, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
      vertexShader: `varying vec2 vQ; varying vec3 vAt; void main() { vQ = uv; vAt = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      fragmentShader: `${AIR} varying vec2 vQ;
        void main() {
          float spray = texture2D(uNoise, vec2(vQ.x * .11, vQ.y * .5 - uTime * .34)).g * texture2D(uNoise, vec2(vQ.x * .031, vQ.y * .22 - uTime * .19)).r;
          float swell = .62 + .38 * sin(vQ.x * .02 + uTime * .7);
          vec3 rainbow = .5 + .5 * cos(6.283 * (vQ.x / 300. - uTime * .05 + vec3(0., .33, .67)));
          vec3 c = mix(uHorizon * .55, rainbow * rainbow * 1.5 + .06, uNight);
          float a = smoothstep(.05, .5, spray) * smoothstep(1., .55, vQ.y) * smoothstep(0., .04, vQ.y) * step(vQ.y, swell);
          gl_FragColor = vec4(c * a * .8, 1.);
          ${DONE}
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 58;
  }

  // 4월부터 10월까지, 낮 한 번과 저녁에 물을 뿜는다
  set([, month], minute) { this.mesh.visible = month >= 4 && month <= 10 && ((minute >= 720 && minute < 740) || (minute >= 1170 && minute < 1290)); }
}

// ── 멀리 선 타워와 공사장 ───────────────────────────────────

// sites: 짓고 있는 건물의 자리 [x, y, 꼭대기 높이, 길이]. 그 옆에 타워크레인을 세운다
export function buildFar(data, shape, ground, sites) {
  const pile = new Pile(9000), white = paint("#D9D8D2", 0.1), grey = paint("#9A9C9C"), red = paint("#B5473A", 0.25);
  for (const [, x, y, foot, height, look] of data.landmarks) {
    if (look === "tower") { // N서울타워
      const h = (t) => foot + t;
      loft(pile, round(x, y, 17), [[h(-14), 1], [h(12), 0.86]], grey, grey);
      loft(pile, round(x, y, 5), [[h(8), 1], [h(118), 0.7]], paint("#CFCFC8", 0.22), white);
      loft(pile, round(x, y, 11), [[h(108), 0.42], [h(114), 1], [h(134), 1], [h(140), 0.5]], paint("#8FA3B0", 0.5), white);
      loft(pile, round(x, y, 11.3), [[h(119), 1], [h(129), 1]], paint("#4F8FD6", 1.2));
      for (let k = 0; k < 6; k++) loft(pile, round(x, y, 3.4 - k * 0.45, 6), [[h(140 + (k * (height - 140)) / 6), 1], [h(140 + ((k + 1) * (height - 140)) / 6), 0.86]], k % 2 ? white : red, white);
    }
    if (look === "spire" && !shape.around.some((b) => b.height > 500)) loft(pile, round(x, y, 38, 8), [[foot, 1], [foot + height * 0.55, 0.84], [foot + height * 0.86, 0.52], [foot + height, 0.2]], paint("#A9BBC8", 0.35), grey); // 롯데월드타워
  }
  let seed = 23;
  const luck = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), fence = paint("#D8DAD6"), stripe = paint("#3F7C68");
  for (const [kind, polygons] of shape.areas) if (kind === "works") for (const [ring] of polygons) {
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], size = (box[2] - box[0]) * (box[3] - box[1]);
    if (size < 4000 || Math.hypot(...middle(ring)) > 1700) continue;
    ring.forEach((a, i) => { // 가림막
      const b = ring[(i + 1) % ring.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 25);
      for (let k = 0; k < n; k++) {
        const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], q = [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n], hp = ground.at(...p), hq = ground.at(...q);
        for (const [s, t, hs, ht] of [[p, q, hp, hq], [q, p, hq, hp]]) {
          pile.wall(s, t, hs - 0.5, hs + 3.4, fence, ht - 0.5, ht + 3.4);
          pile.wall(s, t, hs + 3.4, hs + 4, stripe, ht + 3.4, ht + 4);
        }
      }
    });
  }
  sites.forEach(([x, y, top], i) => { if (i % 2 === 0) crane(pile, x + 6, y - 11, ground.at(x, y), top - ground.at(x, y) + 16 + luck() * 12, luck() * 6.3, luck() < 0.55 ? paint("#D9A02A", 0.02) : paint("#C9CBC8", 0.02)); });
  const mesh = new Mesh(pile.geometry(), stuffMaterial());
  mesh.frustumCulled = false;
  return mesh;
}

function crane(pile, x, y, foot, tall, turn, look) {
  const dir = [Math.cos(turn), Math.sin(turn)], top = foot + tall, bar = (s, long, deep, low, high, l = look) => pile.box(x + dir[0] * s, y + dir[1] * s, dir, long, deep, low, high, l, true);
  for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) pile.box(x + a, y + b, [1, 0], 0.3, 0.3, foot - 1, top, look);
  for (let h = foot + 3; h < top; h += 4) pile.box(x, y, [1, 0], 1.7, 1.7, h, h + 0.25, look, true);
  bar(22, 46, 1.1, top, top + 0.35);
  bar(22, 46, 0.25, top + 1.3, top + 1.6);
  for (let s = 2; s < 44; s += 3) bar(s, 0.25, 0.25, top + 0.3, top + 1.4);
  bar(-8, 15, 1.3, top, top + 0.5);
  bar(-13.5, 3.2, 2, top - 2, top + 0.6, paint("#8D8C87"));
  bar(0, 1.6, 1.6, top, top + 7);
  bar(1.8, 1.8, 1.6, top - 2.2, top - 0.1, paint("#E4E3DD"));
}

// ── 이름을 거는 곳 ──────────────────────────────────────────

// 이름을 걸 곳: 나들목 어귀, 이름이 알려진 둘레 건물, 세빛섬으로 건너는 다리. 표지판의 기둥은 pile에 더한다
export function boardsOf(data, shape, ground, pile) {
  const boards = [], steel = paint("#5A6066");
  const gate = shape.tunnels.find((t) => !t.car);
  if (gate) { // 나들목 입구의 보에 붙인 안내
    const roofed = gate.pts.slice(1).flatMap((b, i) => {
      const a = gate.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.ceil(l / 1.5);
      return Array.from({ length: n + 1 }, (_, k) => ({ u, x: a[0] + (u[0] * l * k) / n, y: a[1] + (u[1] * l * k) / n, f: gate.floor[i] + ((gate.floor[i + 1] - gate.floor[i]) * k) / n }));
    }).filter(({ u, x, y, f }) => [-1, 0, 1].every((o) => ground.at(x - u[1] * o * gate.half, y + u[0] * o * gate.half) > f + 3.05));
    if (roofed.length) for (const [{ u, x, y, f }, sign, text] of [[roofed[0], -1, "반포한강공원 나들목"], [roofed[roofed.length - 1], 1, `${data.name} 방면`]]) {
      boards.push({ text, x: x + u[0] * sign * 0.45, y: y + u[1] * sign * 0.45, h: f + 3.0, nx: u[0] * sign, ny: u[1] * sign, tall: 0.62, most: 4.6, paper: "#1F5C45" });
    }
  }
  for (const t of shape.tunnels) if (t.sign) { // 지하차도 어귀의 보에 건 초록 표지
    const c = cutsOf({ tunnels: [t] }, ground).find((c, i, all) => c.to < c.l - 0.1 || !all.some((o) => o.i === c.i + 1));
    if (c) boards.push({ text: t.sign, x: c.a[0] + c.ux * (c.to - 0.45), y: c.a[1] + c.uy * (c.to - 0.45), h: c.low + c.fall * c.to + t.clear + 0.16, nx: -c.ux, ny: -c.uy, tall: 0.8, most: 4, paper: "#1F5C45" });
  }
  // 이름이 알려진 둘레 건물은 가장 긴 벽 위쪽에 이름을 건다
  const used = new Set();
  for (const [name, x, y, high] of data.names) {
    if (used.has(name)) continue;
    const own = shape.around.map((b) => ({ b, d: Math.hypot(middle(b.ring)[0] - x, middle(b.ring)[1] - y) })).sort((p, q) => p.d - q.d)[0]?.b;
    if (!own) continue;
    used.add(name);
    const walls = own.ring.map((a, i) => { const c = own.ring[(i + 1) % own.ring.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return { a, c, l, nx: (c[1] - a[1]) / l, ny: (a[0] - c[0]) / l }; }).sort((p, q) => q.l - p.l);
    const first = walls[0], second = walls.find((w) => w.nx * first.nx + w.ny * first.ny < 0.5 && w.l > first.l * 0.3);
    const school = /학교|칼리지/.test(name), tall = school ? 1.5 : 1.05;
    for (const w of [first, second]) if (w) boards.push({ text: name, x: (w.a[0] + w.c[0]) / 2 + w.nx * 0.12, y: (w.a[1] + w.c[1]) / 2 + w.ny * 0.12, h: own.base + Math.min(own.height, high) - tall - 0.5, nx: w.nx, ny: w.ny, tall, most: w.l * 0.86, paper: school ? "#EDE7D8" : name === "GS25" ? "#1E6FB8" : "#2D3A44", ink: school ? "#2B3A2F" : "#FFFFFF" });
  }
  const link = shape.footbridges.find(({ pts }) => Math.hypot(pts[0][0] - 135.6, pts[0][1] - 529.8) < 3);
  if (link) {
    const [a, b] = link.pts, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], h = ground.at(...a), x = a[0] - u[0] * 1.5, y = a[1] - u[1] * 1.5;
    for (const o of [-2.6, 2.6]) pile.box(x - u[1] * o, y + u[0] * o, u, 0.24, 0.24, h - 0.5, h + 3.9, steel);
    pile.box(x, y, u, 0.3, 5.5, h + 3.1, h + 4.05, paint("#35506B"), true);
    for (const s of [-1, 1]) boards.push({ text: "세빛섬", x: x + u[0] * 0.17 * s, y: y + u[1] * 0.17 * s, h: h + 3.2, nx: u[0] * s, ny: u[1] * s, tall: 0.75, paper: "#35506B" });
  }
  return boards;
}

// ── 현관의 빛기둥과 길 안내 ─────────────────────────────────

const AMBER = "vec3(1., .62, .12)";

export class Marks {
  // most: 현관이 가장 많을 때의 수
  constructor(shape, ground, most = shape.blocks.length) {
    const at = [], uv = [], index = [], sides = 28;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      at.push(Math.cos(a), 0, Math.sin(a), Math.cos(a), 1, Math.sin(a));
      uv.push(i / sides, 0, i / sides, 1);
      if (i < sides) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    geometry.setIndex(index);
    // 인스턴스 하나가 빛기둥 하나: 현관마다 하나, 마지막은 길 안내의 도착점
    this.pillars = new InstancedMesh(geometry, new ShaderMaterial({
      uniforms: { ...air }, transparent: true, depthWrite: false, side: DoubleSide,
      vertexShader: `varying vec2 vQ; varying vec3 vAt; varying float vTall; void main() { vQ = uv; vTall = instanceMatrix[1].y; vec4 p = instanceMatrix * vec4(position, 1.); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
      fragmentShader: `${AIR} varying vec2 vQ; varying float vTall;
        void main() {
          float h = vQ.y * vTall, wave = fract(h * .5 - uTime * .35), a = pow(1. - vQ.y, 1.6) * (.34 + .22 * smoothstep(.7, 1., wave)) + smoothstep(.12, .0, h) * .8;
          gl_FragColor = vec4(${AMBER} * mix(1.25, .8, uNight), min(a, 1.) * (1. - smoothstep(160., 260., distance(vAt, cameraPosition)) * step(vTall, 9.)));
          ${DONE}
        }`,
    }), most + 1);
    this.last = most;
    this.open(shape.blocks, ground);
    this.put(most, 0, -99, 0, 0.001, 0.001);
    this.pillars.frustumCulled = false;
    this.pillars.renderOrder = 61;

    this.most = 900;
    const ribbon = new BufferGeometry(), points = new BufferAttribute(new Float32Array(this.most * 6), 3), along = new BufferAttribute(new Float32Array(this.most * 4), 2), order = [];
    points.setUsage(DynamicDrawUsage);
    along.setUsage(DynamicDrawUsage);
    for (let i = 0; i < this.most - 1; i++) order.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    ribbon.setAttribute("position", points);
    ribbon.setAttribute("uv", along);
    ribbon.setIndex(order);
    this.past = { value: 0 };
    this.line = new Mesh(ribbon, new ShaderMaterial({
      uniforms: { ...air, uPast: this.past }, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
      vertexShader: `varying vec2 vQ; varying vec3 vAt; void main() { vQ = uv; vAt = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      fragmentShader: `${AIR} uniform float uPast; varying vec2 vQ;
        void main() {
          float s = vQ.x - uPast, side = abs(vQ.y), w = fwidth(vQ.x) + 1e-3, arrow = fract((vQ.x + side * .55 - uTime * 1.6) / 1.5);
          float on = smoothstep(.0, w, arrow - .06) * smoothstep(w, .0, arrow - .5);
          float far = distance(vAt, cameraPosition), a = mix(on, .5, smoothstep(.4, 1.2, w)) * smoothstep(1., .86, side) * smoothstep(1.2, 2.4, s);
          gl_FragColor = vec4(vec3(1., .66, .16) * mix(1., .75, uNight), a * .92 * (1. - smoothstep(230., 330., far)));
          ${DONE}
        }`,
    }));
    this.line.frustumCulled = false;
    this.line.renderOrder = 9;
    this.line.visible = false;
    this.group = [this.pillars, this.line];
  }

  // 현관마다 빛기둥을 세운다
  open(blocks, ground) {
    this.doors = blocks.map(({ door: [x, y, nx, ny] }) => ({ x: x + nx * 6.2, y: y + ny * 6.2 }));
    for (let i = 0; i < this.last; i++) { const d = this.doors[i]; if (d) this.put(i, d.x, ground.at(d.x, d.y), d.y, 0.95, 1.9); else this.put(i, 0, -99, 0, 0.001, 0.001); }
  }

  put(i, x, h, y, wide, tall) {
    this.pillars.instanceMatrix.array.set([wide, 0, 0, 0, 0, tall, 0, 0, 0, 0, wide, 0, x, h + 0.03, -y, 1], i * 16);
    this.pillars.instanceMatrix.needsUpdate = true;
  }

  // pts: [[x, y, 높이], …]. 땅에 깔리는 화살표 띠와 도착점의 빛기둥
  route(pts) {
    const { last } = this;
    if (!pts) { this.line.visible = false; this.put(last, 0, -99, 0, 0.001, 0.001); return; }
    const { position, uv } = this.line.geometry.attributes, n = Math.min(this.most, pts.length);
    let far = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * 0.42, ny = ((b[0] - a[0]) / l) * 0.42;
      if (i) far += Math.hypot(p[0] - a[0], p[1] - a[1]);
      position.array.set([p[0] + nx, p[2] + 0.05, -(p[1] + ny), p[0] - nx, p[2] + 0.05, -(p[1] - ny)], i * 6);
      uv.array.set([far, 1, far, -1], i * 4);
    }
    position.needsUpdate = uv.needsUpdate = true;
    this.line.geometry.setDrawRange(0, (n - 1) * 6);
    this.line.visible = true;
    this.past.value = -9;
    const [x, y, h] = pts[pts.length - 1];
    this.put(last, x, h, y, 1.3, 26);
  }
}

// ── 내다보는 방 ─────────────────────────────────────────────

// 창 하나 폭의 거실. 창은 y = 0에 있고 방은 y < 0 쪽이다. 높이 0은 바닥
export function buildRoom(wide) {
  const pile = new Pile(1200), half = wide / 2, X = [1, 0], wall = paint("#DAD5CB", 0.05), floor = paint("#8E6C4C", 0.03), white = paint("#ECE9E2", 0.06), frame = paint("#3A3E40"), cloth = paint("#CFC8BB", 0.04), sofa = paint("#77756F", 0.03), deep = 5.2, tall = 2.42;
  const from = pile.count;
  pile.box(0, -deep / 2, X, wide + 0.02, deep, -0.1, 0, floor);
  for (let k = 0; k < Math.floor(wide / 0.24); k++) pile.box(-half + 0.24 * (k + 1), -deep / 2, X, 0.008, deep, 0, 0.002, paint("#6E5238", 0.02));
  pile.cap([[-half, -deep], [half, -deep], [half, 0.05], [-half, 0.05]], tall, white, true);
  for (const s of [-1, 1]) { pile.box(s * (half + 0.05), -deep / 2, X, 0.1, deep, 0, tall, wall); pile.box(s * (half - 0.01), -deep / 2, X, 0.02, deep, 0, 0.09, white); }
  pile.box(0, -deep - 0.05, X, wide, 0.1, 0, tall, wall);
  pile.box(0, -deep + 0.02, X, 1.5, 0.04, 1.15, 1.95, paint("#8AA1A9", 0.04)); // 벽에 건 그림
  pile.box(0, -deep + 0.55, X, Math.min(2.3, wide - 0.5), 0.9, 0.08, 0.42, sofa);
  pile.box(0, -deep + 0.2, X, Math.min(2.3, wide - 0.5), 0.24, 0.42, 0.84, sofa);
  pile.box(0, -deep + 1.75, X, 1.1, 0.55, 0.3, 0.34, paint("#B08A62", 0.03), true);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) pile.box(s * (half - 0.06 - k * 0.075), -0.24 - (k % 2) * 0.05, X, 0.075, 0.05, 0.02, tall - 0.05, cloth); // 옆으로 걷은 커튼
  for (const s of [-1, 1]) pile.box(s * (half - 0.03), -0.05, X, 0.07, 0.1, 0, tall, frame);
  pile.box(0, -0.05, X, wide, 0.1, tall - 0.12, tall, frame, true);
  pile.box(0, -0.05, X, wide, 0.1, 0, 0.1, frame);
  pile.box(-half * 0.34, -0.05, X, 0.045, 0.08, 0.1, tall - 0.12, frame);
  for (const s of [-0.9, 0, 0.9]) pile.box(s * (half - 0.1), 0.12, X, 0.035, 0.035, 0.05, 1.08, frame);
  pile.box(0, 0.12, X, wide, 0.05, 1.06, 1.11, frame, true); // 난간
  pile.mark(from, -2); // 방 안은 바깥보다 어둡다
  const mesh = new Mesh(pile.geometry(), stuffMaterial());
  mesh.frustumCulled = false;
  return mesh;
}
