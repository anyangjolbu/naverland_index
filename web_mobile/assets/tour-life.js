// 3D 임장의 거리에 있는 것: 가로등, 의자, 차.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, InstancedMesh, LinearFilter, Mesh, MeshLambertMaterial, ShaderMaterial,
} from "./vendor/three.js?v=188b";
import { AIR, air, dress } from "./tour-air.js?v=20261224h";
import { brick, dice, Herd, melt, mix, mold } from "./tour-mold.js?v=20261224h";
import { across, Pile, rgb, stuffMaterial } from "./tour-world.js?v=20261224h";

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
        if (Math.hypot(x, y) > (foot ? 640 : 940) || solid(x, y, 1) || sunk(x, y) || [0, 3, 4].includes(ground.kindAt(x, y)) || lamps.some((o) => Math.hypot(o.x - x, o.y - y) < (foot ? 15 : 22))) continue;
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
      this.cars.push({ line, at: luck() * line.long, lane: Math.floor(luck() * line.lanes), pace: line.speed * mix(0.8, 1.12, luck()), kind: bus ? 2 : luck() < 0.38 ? 1 : 0, luck: luck(), back: line.both && luck() < 0.5, go: 0, x: 0, y: 0, h: 0, ux: 0, uy: 1, seen: false, waited: 0, scare: 0 });
    }
    // 같은 차로에서 바로 앞에 가는 차
    const rows = new Map();
    for (const car of this.cars) { const key = `${this.lines.indexOf(car.line)}.${car.lane}.${car.back}`; rows.set(key, [...(rows.get(key) || []), car]); }
    for (const row of rows.values()) { row.sort((a, b) => a.at - b.at); if (row.length > 1) row.forEach((car, i) => { car.lead = row[(i + 1) % row.length]; }); }
    for (const car of this.cars) car.go = car.pace;
  }

  size({ kind }) { return [[4.6, 1.84, 1.45], [4.6, 1.84, 1.66], [10.8, 2.48, 3.1]][kind]; } // 길이, 폭, 높이(m)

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

  // height(x, y, 나아가는 방향)는 길바닥의 높이. ahead(차의 자리, 나아가는 방향)가 참이면 멈춰 선다.
  // waited는 그렇게 막혀 서 있은 시간, scare는 총에 놀라 서두르는 시간이 남은 만큼이다
  move(dt, height, ahead = () => false) {
    for (const h of this.herds) h.clear();
    for (const car of this.cars) {
      const { line, lead } = car, free = lead ? ((lead.at - car.at + line.long) % line.long) - (this.size(car)[0] + this.size(lead)[0]) / 2 : 1e3;
      car.scare = Math.max(0, car.scare - dt);
      car.waited = car.held ? car.waited + dt : Math.min(0, car.waited + dt);
      const want = car.held && !car.scare ? 0 : Math.min(car.pace * (car.scare ? 1.7 : 1), Math.max(0, (free - 2.2) * 0.8)); // 앞차와 거리를 둔다
      car.go = car.go > want ? Math.max(want, car.go - dt * 11) : Math.min(want, car.go + dt * (car.scare ? 7 : 3.2));
      car.at = (car.at + car.go * dt) % line.long;
      car.seen = false;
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
      Object.assign(car, { x, y, h, ux, uy, seen: true });
      this.herds[car.kind].add(x, h, y, 1, Math.atan2(ux, -uy), car.luck, car.kind);
    }
    for (const h of this.herds) h.done();
  }
}
