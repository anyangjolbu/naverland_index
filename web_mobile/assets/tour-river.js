// 한강 강변 시설: 세빛섬(가빛·채빛·솔빛·예빛), 네 다리(반포·잠수·동작·한남)와 보행교, 반포한강공원 돌 호안.
import { DoubleSide, Mesh, MeshLambertMaterial } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261226inside11";
import {
  FOOTBRIDGE, GLASS, inside, MADE, near, paint, paneMaterial, Pile, PILE_FRAGMENT, PILE_HEAD, PILE_VERTEX, spans, stuffMaterial,
} from "./tour-world.js?v=20261226inside11";

const ISLET = -5.16; // 세빛섬 데크 높이
const WATER = -11.0; // 실제 자료(107613.json)의 한강 수면 높이

// ── 도형 보조 함수 ──────────────────────────────────────────

const area2 = (ring) => ring.reduce((s, [x, y], i) => {
  const [a, b] = ring[(i + 1) % ring.length];
  return s + x * b - a * y;
}, 0);

const ccw = (ring) => (area2(ring) < 0 ? [...ring].reverse() : ring);

const middle = (ring) => ring.reduce(([a, b], [x, y]) => [a + x / ring.length, b + y / ring.length], [0, 0]);

// 들쭉날쭉한 모서리를 완화한 뒤 Catmull-Rom 곡선으로 다시 나눈다(모서리마다 3~4점)
function smoothRing(raw, subs = 3, relax = 0) {
  let base = ccw(raw);
  for (let pass = 0; pass < relax; pass++) {
    const n = base.length, next = [];
    for (let i = 0; i < n; i++) {
      const p0 = base[(i - 1 + n) % n], p1 = base[i], p2 = base[(i + 1) % n];
      next.push([p0[0] * 0.25 + p1[0] * 0.5 + p2[0] * 0.25, p0[1] * 0.25 + p1[1] * 0.5 + p2[1] * 0.25]);
    }
    base = next;
  }
  const n = base.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = base[(i - 1 + n) % n], p1 = base[i], p2 = base[(i + 1) % n], p3 = base[(i + 2) % n];
    for (let k = 0; k < subs; k++) {
      const t = k / subs, t2 = t * t, t3 = t2 * t;
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  return out;
}

// 둘레 길이 기준으로 균일하게 다시 나눈 닫힌 고리
function resampleRing(ring, count) {
  const n = ring.length, acc = [0];
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    acc.push(acc[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = acc[n] || 1, out = [];
  let idx = 0;
  for (let k = 0; k < count; k++) {
    const target = (k / count) * total;
    while (idx < n - 1 && acc[idx + 1] < target) idx++;
    const seg = acc[idx + 1] - acc[idx] || 1, t = (target - acc[idx]) / seg;
    const a = ring[idx], b = ring[(idx + 1) % n];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

// 닫힌 고리 위 연속 파라미터 u(0..1)의 보간점
function evalRing(ring, u) {
  const n = ring.length, f = (((u % 1) + 1) % 1) * n, i = Math.floor(f), t = f - i;
  const a = ring[i % n], b = ring[(i + 1) % n];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// 모서리를 깎은 사각형(예빛섬 바지선용)
function chamferRing(raw, cut = 1.4) {
  const ring = ccw(raw), n = ring.length, out = [];
  for (let i = 0; i < n; i++) {
    const prev = ring[(i - 1 + n) % n], cur = ring[i], next = ring[(i + 1) % n];
    const l1 = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]) || 1, l2 = Math.hypot(next[0] - cur[0], next[1] - cur[1]) || 1;
    const c = Math.min(cut, l1 * 0.25, l2 * 0.25);
    out.push([cur[0] - ((cur[0] - prev[0]) / l1) * c, cur[1] - ((cur[1] - prev[1]) / l1) * c]);
    out.push([cur[0] + ((next[0] - cur[0]) / l2) * c, cur[1] + ((next[1] - cur[1]) / l2) * c]);
  }
  return out;
}

// 고리의 법선 방향으로 offset만큼 이동한 고리 (+는 바깥, -는 안쪽)
function offsetRing(ring, dist, closed = true) {
  const n = ring.length;
  return ring.map((p, i) => {
    const a = i > 0 ? ring[i - 1] : closed ? ring[n - 1] : ring[0];
    const b = i < n - 1 ? ring[i + 1] : closed ? ring[0] : ring[n - 1];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]);
    const l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const n1 = l1 > 1e-4 ? [(p[1] - a[1]) / l1, (a[0] - p[0]) / l1] : null;
    const n2 = l2 > 1e-4 ? [(b[1] - p[1]) / l2, (p[0] - b[0]) / l2] : null;
    let mx, my, dot = 1;
    if (n1 && n2) {
      mx = n1[0] + n2[0]; my = n1[1] + n2[1];
      const ml = Math.hypot(mx, my) || 1;
      mx /= ml; my /= ml;
      dot = Math.max(0.65, n1[0] * mx + n1[1] * my);
    } else if (n1) { [mx, my] = n1; } else if (n2) { [mx, my] = n2; } else { mx = 1; my = 0; }
    return [p[0] + mx * (dist / dot), p[1] + my * (dist / dot)];
  });
}

// 둘레를 따라 높이·배율이 바뀌는 매끄러운 곡면(loft)
function loftSurface(pile, ring, layers, look, { closed = true, capTop = null, back = false, center = null } = {}) {
  const [cx, cy] = center || middle(ring), n = ring.length, segs = closed ? n : n - 1;
  const grid = layers.map((layer) => Array.from({ length: closed ? n + 1 : n }, (_, i) => {
    const p = ring[i % n], [h, s] = layer(i, n);
    return [cx + (p[0] - cx) * s, cy + (p[1] - cy) * s, h];
  }));
  const rows = grid.length, cols = grid[0].length;
  const norms = grid.map((row, k) => row.map((_, i) => {
    const prev = row[i > 0 ? i - 1 : closed ? n - 1 : 0], next = row[i < cols - 1 ? i + 1 : closed ? 1 : cols - 1];
    const lo = grid[Math.max(0, k - 1)][i], hi = grid[Math.min(rows - 1, k + 1)][i];
    const ux = next[0] - prev[0], uy = next[1] - prev[1], uh = next[2] - prev[2];
    const vx = hi[0] - lo[0], vy = hi[1] - lo[1], vh = hi[2] - lo[2];
    const nx = uy * vh - uh * vy, ny = uh * vx - ux * vh, nh = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nh) || 1;
    return [nx / l, nh / l, ny / l];
  }));
  const along = Array.from({ length: cols }, () => 0);
  for (let i = 1; i < cols; i++) {
    const a = grid[0][i - 1], b = grid[0][i];
    along[i] = along[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const baseH = grid[0][0][2];
  for (let k = 0; k < rows - 1; k++) {
    const idsA = [], idsB = [];
    for (let i = 0; i < cols; i++) {
      const a = grid[k][i], b = grid[k + 1][i], na = norms[k][i], nb = norms[k + 1][i];
      idsA.push(pile.point(a[0], a[2], a[1], na[0], na[1], na[2], along[i], a[2] - baseH, along[cols - 1], 20, look));
      idsB.push(pile.point(b[0], b[2], b[1], nb[0], nb[1], nb[2], along[i], b[2] - baseH, along[cols - 1], 20, look));
    }
    for (let i = 0; i < segs; i++) pile.quad(idsA[i], idsA[i + 1], idsB[i + 1], idsB[i]);
    if (back) {
      const bA = [], bB = [];
      for (let i = 0; i < cols; i++) {
        const a = grid[k][i], b = grid[k + 1][i], na = norms[k][i], nb = norms[k + 1][i];
        bA.push(pile.point(a[0], a[2], a[1], -na[0], -na[1], -na[2], along[i], a[2] - baseH, along[cols - 1], 20, look));
        bB.push(pile.point(b[0], b[2], b[1], -nb[0], -nb[1], -nb[2], along[i], b[2] - baseH, along[cols - 1], 20, look));
      }
      for (let i = 0; i < segs; i++) pile.quad(bA[i + 1], bA[i], bB[i], bB[i + 1]);
    }
  }
  if (capTop && closed) {
    const topRing = grid[rows - 1].slice(0, n);
    const meanH = topRing.reduce((s, p) => s + p[2], 0) / n;
    const spread = Math.max(...topRing.map((p) => p[2])) - Math.min(...topRing.map((p) => p[2]));
    if (spread < 0.08) {
      pile.cap(topRing.map((p) => [p[0], p[1]]), meanH, capTop);
    } else {
      const cId = pile.point(cx, meanH - 0.15, cy, 0, 1, 0, cx, cy, 0, 0, capTop);
      const rIds = topRing.map((p) => pile.point(p[0], p[2], p[1], 0, 1, 0, p[0], p[1], 0, 0, capTop));
      for (let i = 0; i < n; i++) pile.face(cId, rIds[i], rIds[(i + 1) % n]);
    }
  }
}

// 3D 두 점 사이를 사각 단면 들보(삼각형 8개)로 잇는다
function beam(pile, a, b, w, h, look) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz);
  if (l < 1e-4) return;
  const tx = dx / l, ty = dy / l, tz = dz / l;
  let ux = -ty, uy = tx, uz = 0, ul = Math.hypot(ux, uy);
  if (ul < 0.1) { ux = 1; uy = 0; ul = 1; }
  ux /= ul; uy /= ul;
  const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
  const vl = Math.hypot(vx, vy, vz) || 1;
  const nxV = vx / vl, nyV = vy / vl, nzV = vz / vl;
  const sx = nxV * (h * 0.5), sy = nyV * (h * 0.5), sz = nzV * (h * 0.5);
  const rx = ux * (w * 0.5), ry = uy * (w * 0.5), rz = uz * (w * 0.5);
  const c = [
    [-rx - sx, -ry - sy, -rz - sz],
    [rx - sx, ry - sy, rz - sz],
    [rx + sx, ry + sy, rz + sz],
    [-rx + sx, -ry + sy, -rz + sz],
  ];
  const ns = [[-nxV, -nzV, -nyV], [ux, 0, uy], [nxV, nzV, nyV], [-ux, 0, -uy]];
  for (let f = 0; f < 4; f++) {
    const p0 = c[f], p1 = c[(f + 1) % 4], n = ns[f];
    const q0 = pile.point(a[0] + p0[0], a[2] + p0[2], a[1] + p0[1], n[0], n[1], n[2], 0, 0, l, w, look);
    const q1 = pile.point(a[0] + p1[0], a[2] + p1[2], a[1] + p1[1], n[0], n[1], n[2], w, 0, l, w, look);
    const q2 = pile.point(b[0] + p1[0], b[2] + p1[2], b[1] + p1[1], n[0], n[1], n[2], w, l, l, w, look);
    const q3 = pile.point(b[0] + p0[0], b[2] + p0[2], b[1] + p0[1], n[0], n[1], n[2], 0, l, l, w, look);
    pile.quad(q0, q1, q2, q3);
  }
}

// 곡선 고리를 따라 얇은 금속 띠(층 띠, 지붕 테두리, LED 라인)를 두른다
function ribbonRing(pile, ring, heightAt, thick, outW, look, closed = true) {
  const n = ring.length, segs = closed ? n : n - 1;
  const outer = offsetRing(ring, outW, closed), inner = offsetRing(ring, -outW * 0.35, closed);
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % n;
    const h0 = heightAt(i), h1 = heightAt(j);
    const aO = outer[i], bO = outer[j], aI = inner[i], bI = inner[j];
    pile.wall(aO, bO, h0 - thick * 0.5, h0 + thick * 0.5, look, h1 - thick * 0.5, h1 + thick * 0.5);
    pile.wall(bI, aI, h0 - thick * 0.5, h0 + thick * 0.5, look, h1 - thick * 0.5, h1 + thick * 0.5);
    const u0 = pile.point(aI[0], h0 + thick * 0.5, aI[1], 0, 1, 0, 0, 0, 1, 1, look);
    const u1 = pile.point(aO[0], h0 + thick * 0.5, aO[1], 0, 1, 0, 1, 0, 1, 1, look);
    const u2 = pile.point(bO[0], h1 + thick * 0.5, bO[1], 0, 1, 0, 1, 1, 1, 1, look);
    const u3 = pile.point(bI[0], h1 + thick * 0.5, bI[1], 0, 1, 0, 0, 1, 1, 1, look);
    pile.quad(u0, u1, u2, u3);
    const d0 = pile.point(aO[0], h0 - thick * 0.5, aO[1], 0, -1, 0, 0, 0, 1, 1, look);
    const d1 = pile.point(aI[0], h0 - thick * 0.5, aI[1], 0, -1, 0, 1, 0, 1, 1, look);
    const d2 = pile.point(bI[0], h1 - thick * 0.5, bI[1], 0, -1, 0, 1, 1, 1, 1, look);
    const d3 = pile.point(bO[0], h1 - thick * 0.5, bO[1], 0, -1, 0, 0, 1, 1, 1, look);
    pile.quad(d0, d1, d2, d3);
  }
}

// ── 1. 세빛섬 (가빛·채빛·솔빛·예빛) ─────────────────────────

const ISLET_GLASS = /* glsl */ `
float bars = 0., spandrel = 0., litWin = 0., roomShade = .5;
float isletMode = vLook.w;
vec2 fw = fwidth(vWall.xy) + 1e-4;
if (isletMode < 1.5) {
  float mSpan = isletMode < .5 ? 1.55 : 1.85;
  float fSpan = isletMode < .5 ? 4.4 : 4.1;
  float fy = fract(vWall.y / fSpan);
  float mull = 1. - band(vWall.x / mSpan, .048, .952, fw.x / mSpan);
  float trans = 1. - band(vWall.y / (fSpan * .5), .024, .976, fw.y / (fSpan * .5));
  spandrel = 1. - band(vWall.y / fSpan, .055, .945, fw.y / fSpan);
  bars = max(mull, max(trans * .68, spandrel));
  float fl = floor(vWall.y / fSpan), col = floor(vWall.x / mSpan);
  float roomRnd = hash(vec2(col * 1.13 + vLook.x * 17., fl * 2.71));
  litWin = step(.44, roomRnd) * smoothstep(.08, .35, fy) * smoothstep(.92, .65, fy);
  roomShade = mix(.34, 1.0, smoothstep(.85, .18, fy));
  vec3 tint = mix(vec3(.11, .22, .28), vec3(.09, .18, .25), isletMode);
  vec3 frameCol = mix(vec3(.26, .31, .36), vec3(.64, .68, .72), spandrel);
  diffuseColor.rgb = mix(tint, frameCol, bars);
  glass = clamp(1. - bars * .94, 0., 1.);
  // 야간 높은 노출(2.55)에서도 실내 색이 하얗게 뜨지 않도록 절제된 깊이감 유지
  behind = mix(vec3(.02, .036, .05) * roomShade, vec3(.52, .38, .20) * (.18 + .55 * litWin), uNight * .5 + .06);
} else if (isletMode < 2.5) {
  float grid = max(1. - band(vWall.x / 3.4, .03, .97, fw.x / 3.4), 1. - band(vWall.y / 3.4, .03, .97, fw.y / 3.4));
  diffuseColor.rgb = mix(vec3(.24, .28, .31), vec3(.42, .46, .50), grid * .55);
  glass = .22 * (1. - grid);
  behind = vec3(.04, .05, .06);
} else {
  diffuseColor.rgb = vec3(.07, .10, .14);
  glass = .26;
  behind = vec3(.025, .035, .05);
}`;

const ISLET_LIGHT = /* glsl */ `
outgoingLight = throughGlass(outgoingLight, isletMode > 2.5 ? .14 : .34);
if (isletMode < 1.5) {
  // 야간 노출(2.55) + AgX 곡선에서 백화되지 않고 실제 sebit_0.jpg처럼 깊고 영롱한 보석빛을 유지한다
  float hue = fract(vLook.x + uTime * .014 + vWall.y * .009 + sin(vWall.x * .02 - uTime * .035) * .04);
  vec3 cBlue = vec3(.02, .22, .86), cEmerald = vec3(.02, .68, .34), cViolet = vec3(.56, .06, .78), cAmber = vec3(.90, .34, .04);
  float t4 = hue * 4.;
  vec3 led = t4 < 1. ? mix(cBlue, cEmerald, t4) : t4 < 2. ? mix(cEmerald, cViolet, t4 - 1.) : t4 < 3. ? mix(cViolet, cAmber, t4 - 2.) : mix(cAmber, cBlue, t4 - 3.);
  float ripple = .78 + .22 * texture2D(uNoise, vWall.xy * .015 + uTime * .004).r;
  float pane = (1. - bars * .96);
  float vertFade = .35 + .65 * smoothstep(.5, 19., vWall.y);
  vec3 warmIn = vec3(.88, .58, .22) * litWin * pane * .13;
  outgoingLight += (led * ripple * pane * vertFade * .25 + warmIn + led * spandrel * .07) * uNight;
} else if (isletMode < 2.5) {
  outgoingLight += vec3(.018, .03, .045) * uNight;
} else {
  // 예빛섬 미디어아트 스크린: 깊은 밤하늘·한강 청록·보라·금빛의 선명한 대비 (노출 보정)
  vec2 uvS = vec2(vWall.x / max(vWall.z, 1.), vWall.y / max(vWall.w, 1.));
  float flow = sin(uvS.x * 4.8 - uTime * .38 + sin(uvS.y * 3.4 + uTime * .22) * 1.4) * .5 + .5;
  float nM = texture2D(uNoise, uvS * vec2(1.4, .9) + uTime * vec2(.02, .01)).g;
  vec3 deepNavy = vec3(.02, .09, .36), cyan = vec3(.03, .48, .66), magenta = vec3(.58, .08, .44), warmGold = vec3(.92, .48, .08);
  vec3 art = mix(mix(deepNavy, cyan, flow), mix(magenta, warmGold, uvS.x), smoothstep(.46, .84, nM * .7 + (1. - uvS.y) * .3));
  float border = smoothstep(.0, .028, uvS.x) * smoothstep(.0, .028, 1. - uvS.x) * smoothstep(.0, .04, uvS.y) * smoothstep(.0, .04, 1. - uvS.y);
  outgoingLight += art * border * mix(.22, .46, uNight);
}`;

function entryPoints(shape) {
  const pts = [];
  for (const { pts: line } of shape.footbridges) {
    if (line.length >= 2) pts.push(line[0], line[line.length - 1]);
  }
  return pts;
}

// 세빛섬 부유체(받침), 목재 데크, 화단 경계석, 유리·스테인리스 난간
function buildPontoon(base, panes, rawRing, entries, isYevit) {
  const ring = isYevit ? chamferRing(rawRing, 1.4) : resampleRing(smoothRing(rawRing, 2, 1), 52);
  const hullLow = paint("#32363B", MADE.metal);
  const hullMid = paint("#52463E");
  const bumper = paint("#3A3430");
  const trim = paint("#786D62");
  const ledStrip = paint("#7A98B0", 0.65);
  const deckWood = paint("#8A6751", MADE.wood);
  const steel = paint("#B2B8BE", MADE.metal);
  const glassRail = paint("#7291A2");

  loftSurface(base, ring, [() => [-11.6, 1.008], () => [-9.7, 1.0]], hullLow);
  loftSurface(base, ring, [() => [-9.7, 1.0], () => [-6.05, 0.996]], hullMid);
  ribbonRing(base, ring, () => -7.8, 0.28, 0.18, bumper);
  ribbonRing(base, ring, () => -5.88, 0.13, 0.12, ledStrip);
  loftSurface(base, ring, [() => [-5.78, 1.008], () => [ISLET, 1.012]], trim, { capTop: deckWood });

  const railRing = offsetRing(ring, -0.32), n = railRing.length;
  const blocked = (x, y) => entries.some(([ex, ey]) => Math.hypot(x - ex, y - ey) < 4.8);
  for (let i = 0; i < n; i++) {
    const a = railRing[i], b = railRing[(i + 1) % n];
    if (blocked((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5)) continue;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.round(l / 2.6));
    for (let k = 0; k < steps; k++) {
      const p0 = [a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps];
      const p1 = [a[0] + ((b[0] - a[0]) * (k + 1)) / steps, a[1] + ((b[1] - a[1]) * (k + 1)) / steps];
      if (blocked((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5)) continue;
      beam(base, [p0[0], p0[1], ISLET + 1.06], [p1[0], p1[1], ISLET + 1.06], 0.06, 0.06, steel);
      beam(base, [p0[0], p0[1], ISLET + 0.12], [p1[0], p1[1], ISLET + 0.12], 0.05, 0.05, steel);
      base.box(p0[0], p0[1], [1, 0], 0.06, 0.06, ISLET, ISLET + 1.06, steel);
      panes.wall(p0, p1, ISLET + 0.15, ISLET + 1.0, glassRail);
    }
  }

  if (!isYevit) {
    const planterCurb = paint("#9E9A90", MADE.stone);
    const planterSoil = paint("#4C633A");
    const bollard = paint("#464C52", MADE.metal);
    const innerRing = offsetRing(ring, -2.4);
    for (let i = 0; i < n; i += 9) {
      const p = innerRing[i], q = innerRing[(i + 2) % n];
      const mx = (p[0] + q[0]) * 0.5, my = (p[1] + q[1]) * 0.5;
      if (blocked(mx, my)) continue;
      const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
      if (l > 2.5 && l < 11) {
        base.box(mx, my, [dx / l, dy / l], l * 0.85, 1.5, ISLET, ISLET + 0.42, planterCurb);
        base.box(mx, my, [dx / l, dy / l], l * 0.78, 1.25, ISLET + 0.42, ISLET + 0.48, planterSoil);
      }
    }
    for (let i = 3; i < n; i += 10) {
      const p = railRing[i];
      if (!blocked(p[0], p[1])) base.box(p[0], p[1], [1, 0], 0.28, 0.28, ISLET, ISLET + 0.45, bollard);
    }
  }
}

// 건축 입구: 유리 현관 박스 + 캔틸레버 금속 캐노피 + 따뜻한 내부 천장등
function buildEntrance(base, panes, houseRing, entries, baseScale = 0.85) {
  const [cx, cy] = middle(houseRing);
  let best = null, bestD = 1e9;
  for (const e of entries) {
    const d = Math.hypot(e[0] - cx, e[1] - cy);
    if (d < bestD) { bestD = d; best = e; }
  }
  if (!best) return;
  let nearest = houseRing[0], nd = 1e9;
  for (const p of houseRing) {
    const px = cx + (p[0] - cx) * baseScale, py = cy + (p[1] - cy) * baseScale;
    const d = Math.hypot(px - best[0], py - best[1]);
    if (d < nd) { nd = d; nearest = [px, py]; }
  }
  const dx = best[0] - cx, dy = best[1] - cy, dl = Math.hypot(dx, dy) || 1;
  const nx = dx / dl, ny = dy / dl, dir = [-ny, nx];
  const at = (out, side = 0) => [nearest[0] + nx * out - ny * side, nearest[1] + ny * out + nx * side];
  const darkMetal = paint("#363C43", MADE.metal);
  const brightMetal = paint("#CFD4D8", MADE.metal);
  const warmLight = paint("#FFD89A", 0.72);
  const doorGlass = paint("#3C5663", 0.25);
  base.box(...at(0.55), dir, 5.2, 1.4, ISLET, ISLET + 3.45, darkMetal);
  base.box(...at(1.26), dir, 3.6, 0.14, ISLET + 0.08, ISLET + 2.95, doorGlass);
  for (const s of [-2.4, -0.9, 0.9, 2.4]) base.box(...at(1.3, s), dir, 0.12, 0.14, ISLET, ISLET + 3.55, darkMetal);
  base.box(...at(1.7), dir, 6.6, 3.4, ISLET + 3.52, ISLET + 3.82, brightMetal, true);
  base.box(...at(2.1), dir, 4.8, 0.26, ISLET + 3.44, ISLET + 3.52, warmLight, true);
  panes.cap([at(0.4, -3.1), at(3.3, -3.1), at(3.3, 3.1), at(0.4, 3.1)], ISLET + 3.84, paint("#88AAB8"));
}

// 가빛섬: 활짝 핀 꽃잎처럼 위로 벌어지며 매끄럽게 겹친 유리 커튼월 + 흰 루버 + 루프탑 왕관
function buildGavit(base, shell, panes, house, entries) {
  const smooth = resampleRing(smoothRing(house, 3, 5), 72), n = smooth.length;
  const [cx, cy] = middle(smooth);
  const whiteMetal = paint("#DCDFE0", MADE.metal);
  const silverFin = paint("#C6CCD0", MADE.metal);
  const darkMetal = paint("#474E55", MADE.metal);
  const glassLook = [0.06, 25, 0, 0];
  const roofLook = [0.06, 25, 0, 2];

  const topAt = (i) => {
    const a = (i / n) * Math.PI * 2;
    return 19.2 + 2.4 * Math.sin(a * 3 + 0.5) + 0.8 * Math.cos(a * 2 - 0.4);
  };
  const coreScale = (t) => 0.84 + 0.215 * Math.pow(t, 0.85);
  const tiers = [0, 0.22, 0.48, 0.75, 1.0];
  loftSurface(shell, smooth, tiers.map((t) => (i) => [ISLET + t * topAt(i), coreScale(t)]), glassLook, { capTop: roofLook, center: [cx, cy] });

  // 물결치는 상단 흰색 파사드 테두리 + 옥상 테라스 난간 + 층 띠
  const rimPts = smooth.map((p) => [cx + (p[0] - cx) * 1.056, cy + (p[1] - cy) * 1.056]);
  ribbonRing(base, rimPts, (i) => ISLET + topAt(i) - 0.14, 0.54, 0.28, whiteMetal);
  ribbonRing(base, smooth.map((p) => [cx + (p[0] - cx) * 1.02, cy + (p[1] - cy) * 1.02]), (i) => ISLET + topAt(i) + 0.85, 0.08, 0.06, silverFin);
  for (const [fH, fS] of [[4.4, 0.905], [8.8, 0.962], [13.2, 1.008]]) {
    const fRing = smooth.map((p) => [cx + (p[0] - cx) * fS, cy + (p[1] - cy) * fS]);
    ribbonRing(base, fRing, () => ISLET + fH, 0.22, 0.18, silverFin);
  }

  // 3겹 외측 유리 꽃잎 (양 끝과 리본 모두 본체 안으로 매끄럽게 스며든다)
  const petals = [
    { from: 0.04, to: 0.34, tall: 11.4, bulge: 0.082, hue: 0.12 },
    { from: 0.37, to: 0.67, tall: 16.0, bulge: 0.072, hue: 0.02 },
    { from: 0.70, to: 1.00, tall: 21.8, bulge: 0.068, hue: 0.16 },
  ];
  for (const pt of petals) {
    const i0 = Math.floor(pt.from * n), i1 = Math.floor(pt.to * n);
    const arc = [];
    for (let idx = i0; idx <= i1; idx++) arc.push(smooth[idx % n]);
    const m = arc.length;
    const tuck = (i) => Math.pow(Math.sin((i / (m - 1)) * Math.PI), 1.35);
    const petalH = (i) => pt.tall * (0.76 + 0.24 * Math.sin((i / (m - 1)) * Math.PI));
    const scaleAt = (i, t) => coreScale(t) - 0.04 + (0.05 + pt.bulge * (0.35 + 0.65 * t)) * tuck(i);
    const pLayers = [0, 0.3, 0.65, 1.0].map((t) => (i) => [ISLET + t * petalH(i), scaleAt(i, t)]);
    loftSurface(shell, arc, pLayers, [pt.hue, pt.tall, 0, 0], { closed: false, back: true, center: [cx, cy] });

    // 꽃잎 위쪽 매끄러운 흰색 금속 테두리 (끝부분에서 들뜨지 않게 유리 끝선을 따라 직결)
    const topPts = arc.slice(1, m - 1).map((p, idx) => {
      const i = idx + 1, s = scaleAt(i, 1.0);
      return [cx + (p[0] - cx) * s, cy + (p[1] - cy) * s, ISLET + petalH(i) - 0.08];
    });
    for (let r = 0; r < topPts.length - 1; r++) {
      const edgeFade = r === 0 || r === topPts.length - 2 ? 0.55 : 1.0;
      beam(base, topPts[r], topPts[r + 1], 0.22 * edgeFade, 0.34 * edgeFade, whiteMetal);
    }
    for (let i = 4; i < m - 4; i += 4) {
      const p = arc[i], hMax = petalH(i);
      const ts = [0, 0.33, 0.66, 1.0];
      for (let r = 0; r < ts.length - 1; r++) {
        const sA = scaleAt(i, ts[r]) + 0.004, sB = scaleAt(i, ts[r + 1]) + 0.004;
        beam(
          base,
          [cx + (p[0] - cx) * sA, cy + (p[1] - cy) * sA, ISLET + ts[r] * hMax],
          [cx + (p[0] - cx) * sB, cy + (p[1] - cy) * sB, ISLET + ts[r + 1] * hMax],
          0.11, 0.17, whiteMetal,
        );
      }
    }
  }

  // 중앙 상단 루프탑 유리 파빌리온
  const crown = resampleRing(smooth, 36);
  loftSurface(shell, crown, [
    () => [ISLET + 18.8, 0.52],
    () => [ISLET + 22.0, 0.56],
    () => [ISLET + 25.0, 0.59],
  ], [0.10, 25, 0, 0], { capTop: roofLook, center: [cx, cy] });
  ribbonRing(base, crown.map((p) => [cx + (p[0] - cx) * 0.592, cy + (p[1] - cy) * 0.592]), () => ISLET + 24.9, 0.38, 0.22, whiteMetal);
  ribbonRing(base, crown.map((p) => [cx + (p[0] - cx) * 0.562, cy + (p[1] - cy) * 0.562]), () => ISLET + 22.0, 0.22, 0.16, darkMetal);

  buildEntrance(base, panes, smooth, entries, 0.84);
}

// 채빛섬: 깊은 유리 봉오리 본체 + 양옆을 감싸며 풍성하게 아치진 2겹 흰색 다이아그리드 격자
function buildChavit(base, shell, panes, house, entries) {
  const smooth = resampleRing(smoothRing(house, 3, 2), 64);
  const [cx, cy] = middle(smooth);
  const whiteTube = paint("#E0E3E5", MADE.metal);
  const silverPanel = paint("#C6CCD1", MADE.metal);
  // hue 0.52 = 로열바이올렛~마젠타
  const glassLook = [0.52, 20, 0, 1];
  const roofLook = [0.52, 20, 0, 2];

  const profile = [
    [0.0, 0.84], [0.16, 0.94], [0.36, 1.00], [0.58, 0.98], [0.76, 0.89], [0.90, 0.72], [1.0, 0.48],
  ];
  loftSurface(shell, smooth, profile.map(([t, s]) => () => [ISLET + t * 18.4, s]), glassLook, { capTop: roofLook, center: [cx, cy] });

  for (const [t, s] of [[0.26, 0.98], [0.52, 0.99], [0.74, 0.90]]) {
    const fRing = smooth.map((p) => [cx + (p[0] - cx) * (s + 0.008), cy + (p[1] - cy) * (s + 0.008)]);
    ribbonRing(base, fRing, () => ISLET + t * 18.4, 0.22, 0.16, silverPanel);
  }

  const shells = [
    { start: 0.02, span: 0.41, topH: 22.2, lift: 1.12 },
    { start: 0.52, span: 0.41, topH: 21.0, lift: 1.10 },
  ];
  const ringsV = 6, colsU = 12;
  for (const sh of shells) {
    const gridPt = (u, v) => {
      const p = evalRing(smooth, sh.start + u * sh.span);
      const arch = Math.sin(u * Math.PI);
      const bulge = 0.88 + 0.24 * Math.sin(v * Math.PI * 0.82) - 0.36 * Math.pow(Math.max(0, v - 0.65) / 0.35, 1.7);
      const rad = bulge * sh.lift * (0.93 + 0.09 * arch);
      const h = ISLET + sh.topH * Math.pow(v, 0.78) * (0.86 + 0.14 * arch);
      return [cx + (p[0] - cx) * rad, cy + (p[1] - cy) * rad, h];
    };
    for (const uEdge of [0, 1]) {
      for (let r = 0; r < ringsV; r++) {
        beam(base, gridPt(uEdge, r / ringsV), gridPt(uEdge, (r + 1) / ringsV), 0.4, 0.4, whiteTube);
      }
    }
    // 꼭대기 능선, 중간 보강 링, 데크 바닥 고정 칼라 링
    for (let c = 0; c < colsU; c++) {
      beam(base, gridPt(c / colsU, 1), gridPt((c + 1) / colsU, 1), 0.36, 0.36, whiteTube);
      beam(base, gridPt(c / colsU, 0.5), gridPt((c + 1) / colsU, 0.5), 0.16, 0.16, silverPanel);
      beam(base, gridPt(c / colsU, 0), gridPt((c + 1) / colsU, 0), 0.28, 0.24, silverPanel);
    }
    for (let c = 0; c < colsU; c++) {
      for (let r = 0; r < ringsV; r++) {
        const u0 = c / colsU, u1 = (c + 1) / colsU, v0 = r / ringsV, v1 = (r + 1) / ringsV;
        beam(base, gridPt(u0, v0), gridPt(u1, v1), 0.2, 0.25, whiteTube);
        beam(base, gridPt(u1, v0), gridPt(u0, v1), 0.2, 0.25, whiteTube);
      }
    }
    // 양쪽 끝 은색 외장 패널 (외향 법선 자동 보정 + 뒷면 포함)
    for (const uPanel of [0, 0.91]) {
      for (let r = 0; r < ringsV; r++) {
        const q0 = gridPt(uPanel, r / ringsV), q1 = gridPt(uPanel + 0.09, r / ringsV);
        const q2 = gridPt(uPanel + 0.09, (r + 1) / ringsV), q3 = gridPt(uPanel, (r + 1) / ringsV);
        const e1 = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]], e2 = [q3[0] - q0[0], q3[1] - q0[1], q3[2] - q0[2]];
        const fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const fl = Math.hypot(...fn) || 1;
        const outDot = fn[0] * (q0[0] - cx) + fn[1] * (q0[1] - cy);
        const sgn = outDot < 0 ? -1 : 1;
        const nx = (fn[0] / fl) * sgn, nh = (fn[2] / fl) * sgn, ny = (fn[1] / fl) * sgn;
        const p0 = base.point(q0[0], q0[2], q0[1], nx, nh, ny, 0, r, 1, 1, silverPanel);
        const p1 = base.point(q1[0], q1[2], q1[1], nx, nh, ny, 1, r, 1, 1, silverPanel);
        const p2 = base.point(q2[0], q2[2], q2[1], nx, nh, ny, 1, r + 1, 1, 1, silverPanel);
        const p3 = base.point(q3[0], q3[2], q3[1], nx, nh, ny, 0, r + 1, 1, 1, silverPanel);
        sgn > 0 ? base.quad(p0, p1, p2, p3) : base.quad(p0, p3, p2, p1);
      }
    }
  }

  buildEntrance(base, panes, smooth, entries, 0.84);
}

// 솔빛섬: 따뜻한 브론즈·우드 수평 루버 껍질 + 경사 유리 쐐기 + 지붕 노출 목재 아치
function buildSolvit(base, shell, panes, house, entries) {
  const smooth = resampleRing(smoothRing(house, 3, 2), 48), n = smooth.length;
  const [cx, cy] = middle(smooth);
  const woodClad = paint("#8B6549", MADE.wood);
  const woodRib = paint("#A88160", MADE.wood);
  const bronzeTrim = paint("#5B473B", MADE.metal);
  // hue 0.78 = 앰버~코랄
  const glassLook = [0.78, 12.5, 0, 1];
  const roofLook = [0.78, 12.5, 0, 2];

  const layers = [0, 0.25, 0.55, 0.82, 1.0].map((t) => (i) => {
    const a = (i / n) * Math.PI * 2;
    const wedge = Math.max(0, Math.cos(a + 2.2));
    const s = 0.88 + 0.11 * Math.sin(t * Math.PI * 0.85) - 0.15 * t * t * (1 - wedge) + 0.12 * t * wedge;
    return [ISLET + t * 12.2, s];
  });
  loftSurface(shell, smooth, layers, glassLook, { capTop: roofLook, center: [cx, cy] });

  const i0 = Math.floor(0.60 * n), i1 = Math.floor(1.24 * n);
  const woodArc = [];
  for (let i = i0; i <= i1; i++) woodArc.push(smooth[i % n]);
  loftSurface(base, woodArc, [
    () => [ISLET + 0.2, 0.94],
    () => [ISLET + 3.4, 1.03],
    () => [ISLET + 6.8, 1.05],
    () => [ISLET + 9.8, 0.98],
    () => [ISLET + 12.2, 0.84],
  ], woodClad, { closed: false, back: true, center: [cx, cy] });

  for (const [h, s] of [[1.8, 0.99], [3.5, 1.035], [5.2, 1.055], [6.9, 1.055], [8.6, 1.02], [10.3, 0.95], [11.9, 0.86]]) {
    const rArc = woodArc.map((p) => [cx + (p[0] - cx) * s, cy + (p[1] - cy) * s]);
    ribbonRing(base, rArc, () => ISLET + h, 0.14, 0.14, woodRib, false);
  }
  for (let i = 0; i < woodArc.length; i += 3) {
    const p = woodArc[i];
    const pts = [[0.96, 0.2], [1.06, 4.5], [1.03, 9.0], [0.86, 12.5], [0.35, 13.1]];
    for (let r = 0; r < pts.length - 1; r++) {
      const a = [cx + (p[0] - cx) * pts[r][0], cy + (p[1] - cy) * pts[r][0], ISLET + pts[r][1]];
      const b = [cx + (p[0] - cx) * pts[r + 1][0], cy + (p[1] - cy) * pts[r + 1][0], ISLET + pts[r + 1][1]];
      beam(base, a, b, 0.16, 0.22, i === 0 || i >= woodArc.length - 3 ? bronzeTrim : woodRib);
    }
  }
  ribbonRing(base, smooth.map((p) => [cx + (p[0] - cx) * 0.96, cy + (p[1] - cy) * 0.96]), () => ISLET + 5.6, 0.2, 0.16, bronzeTrim);
  ribbonRing(base, smooth.map((p) => [cx + (p[0] - cx) * 0.86, cy + (p[1] - cy) * 0.86]), () => ISLET + 12.2, 0.26, 0.14, bronzeTrim);
  // 옥상 채광 랜턴
  const cap = resampleRing(smooth, 24);
  loftSurface(shell, cap, [() => [ISLET + 12.1, 0.34], () => [ISLET + 13.7, 0.30]], [0.78, 12.5, 0, 1], { capTop: roofLook, center: [cx, cy] });
  buildEntrance(base, panes, smooth, entries, 0.88);
}

// 예빛섬: 반포공원 객석을 정면으로 바라보는 대형 미디어아트 LED 스크린 + 수변 공연 무대
function buildYevit(base, shell, ring, k) {
  const pts = ccw(ring), [cx, cy] = middle(pts);
  let best = 0, dir = [1, 0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > best) { best = l; dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  }
  let norm = [-dir[1], dir[0]];
  if (norm[1] < 0) { norm = [-norm[0], -norm[1]]; dir = [-dir[0], -dir[1]]; }

  const frameCol = paint("#34393F", MADE.metal);
  const legCol = paint("#495058", MADE.metal);
  const stageWood = paint("#9C785E", MADE.wood);
  const ledEdge = paint("#7896B0", 0.65);
  const at = (along, out) => [cx + dir[0] * along + norm[0] * out, cy + dir[1] * along + norm[1] * out];

  base.box(...at(0, 0.8), dir, 24, 12, ISLET, ISLET + 0.65, stageWood);
  base.box(...at(0, -5.8), dir, 22, 1.4, ISLET, ISLET + 0.44, stageWood);
  base.box(...at(0, -7.1), dir, 20, 1.3, ISLET, ISLET + 0.22, stageWood);
  base.box(...at(0, -5.15), dir, 23.8, 0.12, ISLET + 0.56, ISLET + 0.64, ledEdge);

  const scW = 21.0, scH = 10.5, scLow = ISLET + 1.8, scHigh = scLow + scH;
  for (const s of [-8.2, -2.7, 2.7, 8.2]) {
    base.box(...at(s, 3.6), dir, 0.58, 0.82, ISLET + 0.6, scLow + 0.2, legCol);
  }
  base.box(...at(0, 3.6), dir, scW + 1.2, 0.98, scLow - 0.45, scLow, frameCol, true);
  base.box(...at(0, 3.6), dir, scW + 1.2, 0.98, scHigh, scHigh + 0.55, frameCol, true);
  for (const s of [-1, 1]) {
    base.box(...at(s * (scW * 0.5 + 0.3), 3.6), dir, 0.6, 0.98, scLow, scHigh, frameCol);
  }
  for (let s = -9; s <= 9; s += 3) {
    base.box(...at(s, 4.18), dir, 0.18, 0.28, scLow, scHigh, legCol);
  }
  for (const s of [-11.0, 11.0]) {
    base.box(...at(s, -3.6), dir, 0.24, 0.24, ISLET + 0.65, ISLET + 6.4, legCol);
    base.box(...at(s, -3.6), dir, 0.55, 0.28, ISLET + 6.1, ISLET + 6.4, paint("#FFDCA8", 0.8), true);
  }
  const fL = at(-scW * 0.5, 3.09), fR = at(scW * 0.5, 3.09);
  shell.wall(fL, fR, scLow, scHigh, [k / 4, scH, scW, 3]);
  const bL = at(scW * 0.5, 4.11), bR = at(-scW * 0.5, 4.11);
  shell.wall(bL, bR, scLow, scHigh, [k / 4 + 0.5, scH, scW, 3]);
}

export const isletGlass = () => dress(new MeshLambertMaterial({ side: DoubleSide }), "islets-glass", {
  vertexHead: PILE_HEAD, vertex: PILE_VERTEX, head: PILE_FRAGMENT + GLASS,
  color: ISLET_GLASS, light: ISLET_LIGHT,
});

export function buildIslets(shape) {
  const base = new Pile(16000), shell = new Pile(12000), panes = new Pile(4000);
  const entries = entryPoints(shape);

  shape.floats.forEach(({ name, ring, houses }, k) => {
    const isYevit = !houses.length;
    buildPontoon(base, panes, ring, entries, isYevit);
    if (name === "가빛섬" && houses[0]) buildGavit(base, shell, panes, houses[0], entries);
    else if (name === "채빛섬" && houses[0]) buildChavit(base, shell, panes, houses[0], entries);
    else if (name === "솔빛섬" && houses[0]) buildSolvit(base, shell, panes, houses[0], entries);
    else if (isYevit) buildYevit(base, shell, ring, k);
    else if (houses[0]) buildSolvit(base, shell, panes, houses[0], entries);
  });

  const body = new Mesh(base.geometry(), stuffMaterial());
  body.castShadow = body.receiveShadow = true;

  const glassMesh = new Mesh(shell.geometry(), isletGlass());
  glassMesh.castShadow = glassMesh.receiveShadow = true;

  const railMesh = new Mesh(panes.geometry(), paneMaterial());
  return [body, glassMesh, railMesh];
}

// ── 2. 다리 (반포·잠수·동작·한남대교 + 보행교) ──────────────

function bridgeAxis(ring) {
  let best = 0, ux = 1, uy = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > best) { best = l; ux = (b[0] - a[0]) / l; uy = (b[1] - a[1]) / l; }
  }
  let sMin = 1e9, sMax = -1e9;
  for (const [x, y] of ring) {
    const s = x * ux + y * uy;
    if (s < sMin) sMin = s;
    if (s > sMax) sMax = s;
  }
  return { ux, uy, sMin, sMax };
}

function sliceBridge(ring, ux, uy, s) {
  const hits = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const da = a[0] * ux + a[1] * uy - s, db = b[0] * ux + b[1] * uy - s;
    if ((da < 0) !== (db < 0)) {
      const t = da / (da - db);
      const px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t;
      hits.push(px * -uy + py * ux);
    }
  }
  hits.sort((a, b) => a - b);
  const segs = [];
  for (let i = 0; i + 1 < hits.length; i += 2) segs.push([hits[i], hits[i + 1]]);
  return segs;
}

const ptOf = (ux, uy, s, lat) => [ux * s - uy * lat, uy * s + ux * lat];

function roundPier(pile, x, y, r, low, high, look, sides = 6) {
  const ring = Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
  pile.prism(ring, low, high, look, look);
}

// 반포대교: 강철 상자거더, 포털 기둥·헌치 가로보, 방호벽·난간, 한쪽 팔 가로등, 분수 노즐·관
function buildBanpo(pile, bridge, shape, ground) {
  const { ring, top, thick } = bridge;
  const { ux, uy, sMin, sMax } = bridgeAxis(ring);
  const deckCol = paint("#4D5156");
  const stripeCol = paint("#D2D0C8");
  const curbCol = paint("#C5C2B9");
  const girderCol = paint("#8F98A0", MADE.metal);
  const girderDark = paint("#6E777F", MADE.metal);
  const railCol = paint("#A4ABB2", MADE.metal);
  const concrete = paint("#C4C0B7", MADE.stone);
  // 실제 banpo_0.jpg처럼 기둥 하단은 은은하고 상단 주두는 조금 더 밝은 황금빛 업라이트
  const pierLowGlow = paint("#C8BCA4", 0.16);
  const pierHiGlow = paint("#D4C29E", 0.34);
  const footing = paint("#8C8982");
  const poleCol = paint("#B0B6BC", MADE.metal);
  const lampGlow = paint("#EDF5FF", 1.35);
  const soffitLamp = paint("#E6DFD0", 1.05);
  const pipeCol = paint("#B5BDC3", MADE.metal);
  const nozzleCol = paint("#767E85", MADE.metal);
  const fntLamp = paint("#94B2C8", 0.9);

  pile.cap(ring, top, deckCol);
  pile.cap(ring, top - 0.55, girderDark, true);
  const girderRing = offsetRing(ccw(ring), -1.1);
  pile.cap(girderRing, top - thick, girderDark, true);
  girderRing.forEach((a, i) => {
    const b = girderRing[(i + 1) % girderRing.length];
    pile.wall(a, b, top - thick, top - 0.55, girderCol);
  });

  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const mx = (a[0] + b[0]) * 0.5, my = (a[1] + b[1]) * 0.5;
    const over = ground.at(mx, my) < top - 1.4;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    pile.wall(a, b, top - 0.55, top + (over ? 0.82 : 0.05), curbCol);
    if (over) {
      pile.wall(b, a, top, top + 0.82, curbCol);
      if (l > 4) {
        const dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l;
        const inX = -dy * 0.16, inY = dx * 0.16;
        const pA = [a[0] + inX, a[1] + inY], pB = [b[0] + inX, b[1] + inY];
        beam(pile, [pA[0], pA[1], top + 0.82], [pB[0], pB[1], top + 0.82], 0.32, 0.08, curbCol);
        beam(pile, [pA[0], pA[1], top + 1.15], [pB[0], pB[1], top + 1.15], 0.08, 0.08, railCol);
        const posts = Math.max(1, Math.floor(l / 14));
        for (let k = 1; k < posts; k++) {
          const t = k / posts;
          pile.box(pA[0] + (pB[0] - pA[0]) * t, pA[1] + (pB[1] - pA[1]) * t, [dx, dy], 0.1, 0.1, top + 0.82, top + 1.15, railCol);
        }
      }
    }
  });

  for (let s = sMin + 24; s < sMax - 18; s += 40) {
    const segs = sliceBridge(ring, ux, uy, s);
    for (const [l0, r0] of segs) {
      const wide = r0 - l0, mid = (l0 + r0) * 0.5;
      if (wide < 8 || wide > 42) continue;
      const [cx, cy] = ptOf(ux, uy, s, mid);
      const foot = ground.at(cx, cy);
      if (foot > top - thick - 2.2) continue;

      const colOff = wide * 0.37;
      for (const side of [-1, 1]) {
        const [px, py] = ptOf(ux, uy, s, mid + side * colOff);
        const pf = ground.at(px, py);
        const pLow = Math.max(pf + 1.0, WATER + 0.55);
        const pTop = top - thick - 1.1;
        const pMid = (pLow + pTop) * 0.5;
        pile.box(px, py, [-uy, ux], 3.5, 4.0, pf - 1.2, Math.max(pf + 1.2, WATER + 0.7), footing);
        pile.box(px, py, [-uy, ux], 2.2, 2.8, pLow, pTop, concrete);
        // 기둥 바깥쪽 자연스러운 2단 그라데이션 황금빛 업라이트
        const [ex, ey] = ptOf(ux, uy, s, mid + side * (colOff + 1.08));
        pile.box(ex, ey, [ux, uy], 1.15, 0.1, pLow + 0.4, pMid, pierLowGlow);
        pile.box(ex, ey, [ux, uy], 1.15, 0.1, pMid, pTop - 0.1, pierHiGlow);
        // 기둥 상부 스포트라이트
        const [fx, fy] = ptOf(ux, uy, s, mid + side * (colOff + 1.16));
        pile.box(fx, fy, [ux, uy], 0.9, 0.24, pTop - 0.28, pTop + 0.04, soffitLamp, true);
      }
      // 가로보 + 좌우 헌치 + 하부 교량등
      pile.box(cx, cy, [-uy, ux], wide * 0.88, 2.5, top - thick - 1.35, top - thick, concrete, true);
      for (const side of [-1, 1]) {
        const [hx, hy] = ptOf(ux, uy, s, mid + side * (colOff - 1.9));
        pile.box(hx, hy, [-uy, ux], 2.1, 2.3, top - thick - 2.15, top - thick - 1.3, concrete, true);
      }
      pile.box(cx, cy, [ux, uy], 0.7, 0.7, top - thick - 1.48, top - thick - 1.34, soffitLamp, true);

      pile.box(cx, cy, [ux, uy], 40, 0.55, top, top + 0.72, curbCol);
      if (wide > 18) {
        for (const off of [-wide * 0.25, wide * 0.25]) {
          pile.box(...ptOf(ux, uy, s, mid + off), [ux, uy], 18, 0.16, top, top + 0.025, stripeCol);
        }
        // 양쪽 한쪽 팔 가로등 (가는 기둥 + ㄱ-자 팔 + 경사 보강재 + LED 등기구)
        for (const side of [-1, 1]) {
          const edgeLat = side < 0 ? l0 + 0.45 : r0 - 0.45;
          const [lx, ly] = ptOf(ux, uy, s, edgeLat);
          const armDir = [-uy * -side, ux * -side];
          const topH = top + 8.8;
          pile.box(lx, ly, [ux, uy], 0.16, 0.16, top + 0.75, topH, poleCol);
          const [ax, ay] = ptOf(ux, uy, s, edgeLat - side * 1.65);
          pile.box(ax, ay, armDir, 3.3, 0.12, topH - 0.14, topH, poleCol, true);
          const [gx, gy] = ptOf(ux, uy, s, edgeLat - side * 3.0);
          pile.box(gx, gy, armDir, 1.05, 0.42, topH - 0.42, topH - 0.1, lampGlow, true);
        }
      }
    }
  }

  // 거더 캔틸레버 브래킷 (16m 간격)
  for (let s = sMin + 32; s < sMax - 24; s += 16) {
    const segs = sliceBridge(ring, ux, uy, s);
    for (const [l0, r0] of segs) {
      if (r0 - l0 < 14 || r0 - l0 > 36) continue;
      const [cx, cy] = ptOf(ux, uy, s, (l0 + r0) * 0.5);
      if (ground.at(cx, cy) > top - 4) continue;
      for (const [edge, sign] of [[l0, -1], [r0, 1]]) {
        const [ex, ey] = ptOf(ux, uy, s, edge - sign * 0.55);
        pile.box(ex, ey, [-uy, ux], 1.2, 0.24, top - 1.35, top - 0.52, girderDark, true);
      }
    }
  }

  // 달빛무지개분수 급수관(2줄) + 점검 레일 + 촘촘한 노즐 + 조명
  if (shape.fountain && shape.fountain.length >= 2) {
    const [fa, fb] = shape.fountain;
    const fS0 = fa[0] * ux + fa[1] * uy, fS1 = fb[0] * ux + fb[1] * uy;
    const sA = Math.min(fS0, fS1), sB = Math.max(fS0, fS1);
    const segLen = 28;
    for (let s = sA; s < sB; s += segLen) {
      const sNext = Math.min(sB, s + segLen);
      const seg0 = sliceBridge(ring, ux, uy, s + 0.5).find(([l, r]) => r - l > 14 && r - l < 36);
      const seg1 = sliceBridge(ring, ux, uy, sNext - 0.5).find(([l, r]) => r - l > 14 && r - l < 36);
      if (!seg0 || !seg1) continue;
      for (const k of [0, 1]) {
        const sign = k === 0 ? -1 : 1;
        const p0 = ptOf(ux, uy, s, seg0[k] + sign * 0.5);
        const p1 = ptOf(ux, uy, sNext, seg1[k] + sign * 0.5);
        beam(pile, [p0[0], p0[1], top - 0.32], [p1[0], p1[1], top - 0.32], 0.2, 0.2, pipeCol);
        beam(pile, [p0[0], p0[1], top - 0.92], [p1[0], p1[1], top - 0.92], 0.16, 0.16, pipeCol);
        // 하부 점검 발판 프레임 바
        const c0 = ptOf(ux, uy, s, seg0[k] + sign * 0.72), c1 = ptOf(ux, uy, sNext, seg1[k] + sign * 0.72);
        beam(pile, [c0[0], c0[1], top - 1.02], [c1[0], c1[1], top - 1.02], 0.12, 0.08, nozzleCol);
        for (let m = 0; m < 6; m++) {
          const t = m / 6;
          const sx = s + (sNext - s) * t;
          const lat = seg0[k] + (seg1[k] - seg0[k]) * t;
          const [bx, by] = ptOf(ux, uy, sx, lat + sign * 0.28);
          const [nx, ny] = ptOf(ux, uy, sx, lat + sign * 0.84);
          if (m % 2 === 0) pile.box(bx, by, [-uy, ux], 0.75, 0.15, top - 1.04, top - 0.24, nozzleCol, true);
          beam(pile, [bx, by, top - 0.3], [nx, ny, top - 0.02], 0.1, 0.1, pipeCol);
          if (m % 2 === 0) pile.box(nx, ny, [ux, uy], 0.48, 0.2, top - 0.62, top - 0.42, fntLamp, true);
        }
      }
    }
  }
}

// 잠수교: 낮은 다리, 촘촘한 기둥, 보행로·자전거길 구분과 촘촘한 금속 난간
function buildJamsu(pile, bridge, ground) {
  const { ring, top, thick } = bridge;
  const { ux, uy, sMin, sMax } = bridgeAxis(ring);
  const roadCol = paint("#54585D");
  const bikeCol = paint("#8F5849");
  const walkCol = paint("#B0A99D");
  const slabCol = paint("#B6B2A9");
  const concrete = paint("#B4B0A7", MADE.stone);
  const footing = paint("#85827B");
  const railDark = paint("#4F565E", MADE.metal);
  const railTop = paint("#949BA2", MADE.metal);
  const bollardGlow = paint("#C6B8A2", 0.85);

  pile.cap(ring, top, roadCol);
  pile.cap(ring, top - thick, slabCol, true);

  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const mx = (a[0] + b[0]) * 0.5, my = (a[1] + b[1]) * 0.5;
    const over = ground.at(mx, my) < top - 0.6;
    pile.wall(a, b, top - thick, top + (over ? 0.22 : 0), slabCol);
    if (over && l > 8) {
      const dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l;
      const inX = -dy * 0.16, inY = dx * 0.16;
      const pA = [a[0] + inX, a[1] + inY], pB = [b[0] + inX, b[1] + inY];
      beam(pile, [pA[0], pA[1], top + 1.08], [pB[0], pB[1], top + 1.08], 0.09, 0.06, railTop);
      beam(pile, [pA[0], pA[1], top + 0.66], [pB[0], pB[1], top + 0.66], 0.06, 0.05, railDark);
      beam(pile, [pA[0], pA[1], top + 0.30], [pB[0], pB[1], top + 0.30], 0.05, 0.05, railDark);
      const posts = Math.max(2, Math.floor(l / 3.4));
      for (let k = 0; k <= posts; k++) {
        const t = k / posts;
        const px = pA[0] + (pB[0] - pA[0]) * t, py = pA[1] + (pB[1] - pA[1]) * t;
        pile.box(px, py, [dx, dy], 0.08, 0.08, top + 0.2, top + 1.08, railDark);
        if (k % 5 === 0) pile.box(px, py, [dx, dy], 0.15, 0.15, top + 0.94, top + 1.04, bollardGlow);
      }
    }
  });

  for (let s = sMin + 14; s < sMax - 12; s += 20) {
    const segs = sliceBridge(ring, ux, uy, s);
    for (const [l0, r0] of segs) {
      const wide = r0 - l0, mid = (l0 + r0) * 0.5;
      if (wide < 3) continue;
      const [cx, cy] = ptOf(ux, uy, s, mid);
      const foot = ground.at(cx, cy);
      if (foot < top - thick - 0.5) {
        pile.box(cx, cy, [-uy, ux], wide * 0.94, 2.2, foot - 1.2, Math.max(foot + 1.0, WATER + 0.6), footing);
        for (const side of [-0.32, 0.32]) {
          const [px, py] = ptOf(ux, uy, s, mid + side * wide);
          pile.box(px, py, [-uy, ux], 1.1, 1.4, Math.max(foot + 0.8, WATER + 0.45), top - thick - 0.5, concrete);
        }
        pile.box(cx, cy, [-uy, ux], wide * 0.96, 1.5, top - thick - 0.55, top - thick, concrete, true);
      }
      const stripLen = Math.min(20, sMax - s);
      if (wide > 5.0 && stripLen > 2) {
        const [wx, wy] = ptOf(ux, uy, s + stripLen * 0.5, l0 + 1.05);
        const [bx, by] = ptOf(ux, uy, s + stripLen * 0.5, r0 - 1.05);
        pile.box(wx, wy, [ux, uy], stripLen, 1.45, top, top + 0.04, walkCol);
        pile.box(bx, by, [ux, uy], stripLen, 1.45, top, top + 0.04, bikeCol);
      }
    }
  }
}

// 동작대교: 가운데 전철 구간의 7연속 파란 랭거 아치 + 아치 절점에 맞춘 원형 콘크리트 교각
function buildDongjak(pile, bridge, ground) {
  const { ring, top, thick } = bridge;
  const { ux, uy, sMin, sMax } = bridgeAxis(ring);
  const deckCol = paint("#54585D");
  const blueGirder = paint("#5B92B8", MADE.metal);
  const blueArch = paint("#4988B8", 0.16);
  const blueBrace = paint("#639EC8", MADE.metal);
  const yellowTrim = paint("#D69E42");
  const concrete = paint("#B7B3AA", MADE.stone);
  const footing = paint("#89867F");
  const railBed = paint("#6D6861");
  const poleCol = paint("#AEB4BA", MADE.metal);
  const lampGlow = paint("#E8F2FF", 1.25);

  pile.cap(ring, top, deckCol);
  pile.cap(ring, top - thick, blueGirder, true);

  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const over = ground.at((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5) < top - 1.5;
    pile.wall(a, b, top - thick, top - 0.15, blueGirder);
    pile.wall(a, b, top - 0.15, top + (over ? 0.92 : 0.06), yellowTrim);
    if (over) pile.wall(b, a, top, top + 0.92, concrete);
  });

  const waterS = [];
  for (let s = sMin + 20; s < sMax - 20; s += 20) {
    const seg = sliceBridge(ring, ux, uy, s).find(([l, r]) => r - l > 26 && r - l < 55);
    if (!seg) continue;
    const [cx, cy] = ptOf(ux, uy, s, (seg[0] + seg[1]) * 0.5);
    if (ground.at(cx, cy) < -8.0) waterS.push({ s, mid: (seg[0] + seg[1]) * 0.5, wide: seg[1] - seg[0] });
  }

  const pierStations = [];
  if (waterS.length > 4) {
    const aStart = waterS[0].s + 16, aEnd = waterS[waterS.length - 1].s - 16;
    const arches = 7, span = (aEnd - aStart) / arches, rise = 20.0, halfRail = 5.5;
    const midAt = (s) => {
      const seg = sliceBridge(ring, ux, uy, s).find(([l, r]) => r - l > 22 && r - l < 58);
      return seg ? (seg[0] + seg[1]) * 0.5 : waterS[0].mid;
    };
    const mMid = midAt((aStart + aEnd) * 0.5);
    pile.box(...ptOf(ux, uy, (aStart + aEnd) * 0.5, mMid), [ux, uy], aEnd - aStart, halfRail * 2 - 0.6, top, top + 0.16, railBed);

    for (let a = 0; a < arches; a++) {
      const s0 = aStart + a * span, segs = 12;
      pierStations.push(s0, s0 + span * 0.5);
      if (a === arches - 1) pierStations.push(s0 + span);
      const ribPt = (side, k) => {
        const u = k / segs, s = s0 + u * span;
        const h = top + 0.25 + rise * Math.pow(Math.sin(u * Math.PI), 0.85);
        const [x, y] = ptOf(ux, uy, s, midAt(s) + side * halfRail);
        return [x, y, h];
      };
      for (const side of [-1, 1]) {
        for (let k = 0; k < segs; k++) {
          beam(pile, ribPt(side, k), ribPt(side, k + 1), 0.86, 1.15, blueArch);
        }
        for (let k = 1; k <= segs - 1; k++) {
          const p = ribPt(side, k);
          beam(pile, [p[0], p[1], top + 0.1], p, 0.26, 0.26, blueBrace);
        }
      }
      for (let k = 2; k <= segs - 2; k++) {
        const lP = ribPt(-1, k), rP = ribPt(1, k);
        beam(pile, lP, rP, 0.44, 0.52, blueArch);
        if (k < segs - 2) {
          const lN = ribPt(-1, k + 1), rN = ribPt(1, k + 1);
          beam(pile, lP, rN, 0.28, 0.3, blueBrace);
          beam(pile, rP, lN, 0.28, 0.3, blueBrace);
        }
      }
    }
    for (let s = aStart - 48; s > sMin + 30; s -= 48) pierStations.push(s);
    for (let s = aEnd + 48; s < sMax - 30; s += 48) pierStations.push(s);
  } else {
    for (let s = sMin + 40; s < sMax - 30; s += 50) pierStations.push(s);
  }

  pierStations.forEach((s, idx) => {
    for (const [l0, r0] of sliceBridge(ring, ux, uy, s)) {
      const wide = r0 - l0, mid = (l0 + r0) * 0.5;
      if (wide < 10) continue;
      const [cx, cy] = ptOf(ux, uy, s, mid);
      const foot = ground.at(cx, cy);
      if (foot > top - thick - 2.2) continue;
      const cols = wide > 26 ? [-0.34, 0, 0.34] : [-0.28, 0.28];
      for (const f of cols) {
        const [px, py] = ptOf(ux, uy, s, mid + f * wide);
        const pf = ground.at(px, py);
        roundPier(pile, px, py, 2.3, pf - 1.2, Math.max(pf + 1.0, WATER + 0.8), footing, 6);
        roundPier(pile, px, py, 1.6, Math.max(pf + 0.8, WATER + 0.6), top - thick - 1.2, concrete, 6);
      }
      pile.box(cx, cy, [-uy, ux], wide * 0.86, 3.2, top - thick - 1.35, top - thick, concrete, true);
      if (wide > 24 && idx % 2 === 0) {
        for (const side of [-1, 1]) {
          const [lx, ly] = ptOf(ux, uy, s, side < 0 ? l0 + 0.6 : r0 - 0.6);
          pile.box(lx, ly, [ux, uy], 0.18, 0.18, top + 0.8, top + 8.5, poleCol);
          const [gx, gy] = ptOf(ux, uy, s, (side < 0 ? l0 + 0.6 : r0 - 0.6) - side * 1.8);
          pile.box(gx, gy, [-uy, ux], 1.2, 0.28, top + 8.3, top + 8.5, lampGlow, true);
        }
      }
    }
  });
}

// 한남대교: 단순하고 정갈한 강철 거더교
function buildHannam(pile, bridge, ground) {
  const { ring, top, thick } = bridge;
  const { ux, uy, sMin, sMax } = bridgeAxis(ring);
  const deckCol = paint("#565A5F");
  const girderCol = paint("#5E7992", MADE.metal);
  const railCol = paint("#BEBBAE");
  const concrete = paint("#B0ACA3", MADE.stone);
  const footing = paint("#86837C");
  const poleCol = paint("#A4ABB2", MADE.metal);
  const lampGlow = paint("#FFE4B8", 1.15);

  pile.cap(ring, top, deckCol);
  pile.cap(ring, top - thick, girderCol, true);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const over = ground.at((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5) < top - 1.5;
    pile.wall(a, b, top - thick, top, girderCol);
    if (over) {
      pile.wall(a, b, top, top + 0.9, railCol);
      pile.wall(b, a, top, top + 0.9, railCol);
    }
  });
  for (let s = sMin + 35; s < sMax - 25; s += 56) {
    for (const [l0, r0] of sliceBridge(ring, ux, uy, s)) {
      const wide = r0 - l0, mid = (l0 + r0) * 0.5;
      if (wide < 12) continue;
      const [cx, cy] = ptOf(ux, uy, s, mid);
      const foot = ground.at(cx, cy);
      if (foot > top - thick - 2.2) continue;
      for (const f of [-0.34, 0, 0.34]) {
        const [px, py] = ptOf(ux, uy, s, mid + f * wide);
        const pf = ground.at(px, py);
        roundPier(pile, px, py, 2.4, pf - 1.2, Math.max(pf + 1.0, WATER + 0.8), footing, 6);
        roundPier(pile, px, py, 1.7, Math.max(pf + 0.8, WATER + 0.6), top - thick - 1.3, concrete, 6);
      }
      pile.box(cx, cy, [-uy, ux], wide * 0.86, 3.2, top - thick - 1.4, top - thick, concrete, true);
      pile.box(cx, cy, [ux, uy], 56, 0.65, top, top + 0.72, railCol);
      for (const side of [-1, 1]) {
        const lat = side < 0 ? l0 + 0.8 : r0 - 0.8;
        const [lx, ly] = ptOf(ux, uy, s, lat);
        pile.box(lx, ly, [ux, uy], 0.18, 0.18, top + 0.8, top + 7.6, poleCol);
        const [gx, gy] = ptOf(ux, uy, s, lat - side * 1.6);
        pile.box(gx, gy, [-uy, ux], 1.6, 0.35, top + 7.35, top + 7.6, lampGlow, true);
      }
    }
  }
}

// 세빛섬·서래섬 연결 보행교
function buildFootbridges(pile, shape, ground) {
  const deckWood = paint("#946E56", MADE.wood);
  const stringer = paint("#494D52", MADE.metal);
  const railSteel = paint("#A7AEB3", MADE.metal);
  const pylonWhite = paint("#DCDFE2", MADE.metal);
  const cableCol = paint("#C0C6CC", MADE.metal);
  const deckGlow = paint("#C8BDA8", 0.75);

  const onIsle = (p) => shape.floats.some(({ ring }) => inside(p[0], p[1], ring));
  for (const { half, a, dir, from, to } of spans(shape, ground)) {
    const spanLen = to - from;
    const at = (s, o = 0) => [a[0] + dir[0] * s - dir[1] * o, a[1] + dir[1] * s + dir[0] * o];
    // 섬 데크 위로 겹치는 구간은 난간만 살짝 줄여 진입부가 트이게 한다
    const rFrom = onIsle(at(from + 0.5)) ? Math.min(to - 1, from + 1.8) : from;
    const rTo = onIsle(at(to - 0.5)) ? Math.max(rFrom + 1, to - 1.8) : to;
    const rLen = rTo - rFrom;
    pile.box(...at((from + to) * 0.5), dir, spanLen, half * 2, FOOTBRIDGE - 0.18, FOOTBRIDGE, deckWood, true);
    for (const s of [-1, 1]) {
      pile.box(...at((from + to) * 0.5, s * (half - 0.08)), dir, spanLen, 0.22, FOOTBRIDGE - 0.52, FOOTBRIDGE - 0.14, stringer, true);
      if (rLen > 0.5) {
        pile.box(...at((rFrom + rTo) * 0.5, s * half), dir, rLen, 0.07, FOOTBRIDGE + 1.0, FOOTBRIDGE + 1.07, railSteel, true);
        pile.box(...at((rFrom + rTo) * 0.5, s * half), dir, rLen, 0.05, FOOTBRIDGE + 0.52, FOOTBRIDGE + 0.57, railSteel, true);
        const step = Math.max(1.9, rLen / Math.min(24, Math.max(2, Math.round(rLen / 2.2))));
        for (let k = rFrom; k <= rTo + 0.01; k += step) {
          pile.box(...at(Math.min(rTo, k), s * half), dir, 0.05, 0.05, FOOTBRIDGE, FOOTBRIDGE + 1.02, railSteel);
        }
        for (let k = rFrom + 3; k < rTo - 2; k += 8) {
          pile.box(...at(k, s * (half - 0.05)), dir, 0.35, 0.06, FOOTBRIDGE + 0.94, FOOTBRIDGE + 0.99, deckGlow, true);
        }
      }
    }
    const midPt = at((from + to) * 0.5);
    if (spanLen > 24 && midPt[1] > 520) {
      const pS = from + spanLen * 0.24;
      for (const side of [-1, 1]) {
        const baseP = at(pS, side * (half + 0.22));
        const topP = at(pS - 1.5, side * (half + 0.08));
        const backP = at(pS - 4.4, side * (half + 0.18));
        beam(pile, [baseP[0], baseP[1], FOOTBRIDGE - 0.4], [topP[0], topP[1], FOOTBRIDGE + 6.4], 0.26, 0.3, pylonWhite);
        beam(pile, [topP[0], topP[1], FOOTBRIDGE + 6.4], [backP[0], backP[1], FOOTBRIDGE], 0.13, 0.13, stringer);
        for (const f of [0.44, 0.64, 0.84]) {
          const anchor = at(from + spanLen * f, side * (half + 0.06));
          beam(pile, [topP[0], topP[1], FOOTBRIDGE + 6.1 - (1 - f) * 1.1], [anchor[0], anchor[1], FOOTBRIDGE + 0.1], 0.045, 0.045, cableCol);
        }
      }
    }
  }
}

export function buildBridges(pile, shape, ground) {
  for (const bridge of shape.bridges) {
    if (bridge.name === "반포대교") buildBanpo(pile, bridge, shape, ground);
    else if (bridge.name === "잠수교") buildJamsu(pile, bridge, ground);
    else if (bridge.name === "동작대교") buildDongjak(pile, bridge, ground);
    else if (bridge.name === "한남대교") buildHannam(pile, bridge, ground);
    else buildHannam(pile, bridge, ground);
  }
  buildFootbridges(pile, shape, ground);
}

// ── 3. 반포한강공원 물가 돌 호안과 경계석 ───────────────────

// 부드러운 곡면 법선 + 뚜렷한 입체감을 가진 둥근 강돌 호안석 (가까운 곳 6각, 먼 곳 5각)
function embedBoulder(pile, cx, cy, ch, tx, ty, lx, ly, slopeRise, rx, ry, rot, bump, jitter, look, sides = 6) {
  const uLen = Math.hypot(1, slopeRise), ux = lx / uLen, uy = ly / uLen, uh = slopeRise / uLen;
  const nx = (-lx * slopeRise) / uLen, ny = (-ly * slopeRise) / uLen, nh = 1 / uLen;
  const cos = Math.cos(rot), sin = Math.sin(rot), x0 = near(cx), y0 = near(cy);
  const toWorld = (a, b, lift) => {
    const la = a * cos - b * sin, lb = a * sin + b * cos;
    return [cx + tx * la + ux * lb + nx * lift, cy + ty * la + uy * lb + ny * lift, ch + uh * lb + nh * lift];
  };
  const topP = toWorld((jitter[0] - 0.5) * rx * 0.2, (jitter[1] - 0.5) * ry * 0.2, bump);
  const cId = pile.point(topP[0], topP[2], topP[1], nx, nh, ny, topP[0] - x0, topP[1] - y0, 1, 1, look);
  const rimIds = [];
  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * Math.PI * 2 + jitter[i % 5] * 0.24;
    const rad = 0.84 + jitter[(i + 2) % 5] * 0.3;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const p = toWorld(ca * rx * rad, sa * ry * rad, -0.05);
    const la = ca * cos - sa * sin, lb = ca * sin + sa * cos;
    const vx = tx * la + ux * lb + nx * 0.45, vy = ty * la + uy * lb + ny * 0.45, vh = uh * lb + nh * 0.45;
    const vl = Math.hypot(vx, vy, vh) || 1;
    rimIds.push(pile.point(p[0], p[2], p[1], vx / vl, vh / vl, vy / vl, p[0] - x0, p[1] - y0, 1, 1, look));
  }
  for (let i = 0; i < sides; i++) pile.face(rimIds[i], rimIds[(i + 1) % sides], cId);
}

export function buildQuay(pile, shape, ground) {
  // 돌 사이로 어둡게 잡히는 거친 콘크리트 모르타르 경사면 + 밝은 화강석 경계석
  const mortarDry = paint("#6E6B63");
  const mortarWet = paint("#474E47");
  const curbStone = paint("#B6B2A8", MADE.stone);
  const stoneTones = [
    paint("#948E84"), paint("#A89E90"), paint("#7D8285"),
    paint("#B0A697"), paint("#727069"), paint("#8A8277"), paint("#9E9A90"),
  ];
  const wetTones = [paint("#4F5750"), paint("#5B625A"), paint("#47504A"), paint("#63675E")];

  let seed = 41;
  const luck = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // 조각(half)의 강은 네모로 잘려 있다. 잘린 금은 물가가 아니고, 조각 밖의 물가는 옆 조각이 쌓는다
  const { half = Infinity, rim = Infinity } = shape, cut = (p, q) => [0, 1].some((k) => Math.abs(p[k]) > rim - 0.3 && Math.abs(p[k] - q[k]) < 0.3);

  for (const poly of shape.water) {
    for (const ring of poly) {
      const n = ring.length;
      if (n < 3) continue;
      // 각 변의 육지 쪽 단위 법선을 구한 뒤, 꼭짓점마다 마이터(miter) 법선으로 이어 꺾인 모서리에 틈이 없게 한다
      const edgeLand = Array.from({ length: n }, (_, i) => {
        const a = ring[i], b = ring[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        let lx = -dy / l, ly = dx / l;
        const mx = (a[0] + b[0]) * 0.5, my = (a[1] + b[1]) * 0.5;
        if (ground.at(mx + lx * 8, my + ly * 8) < ground.at(mx - lx * 8, my - ly * 8)) { lx = -lx; ly = -ly; }
        return [lx, ly];
      });
      const vertLand = Array.from({ length: n }, (_, i) => {
        const p = edgeLand[(i - 1 + n) % n], q = edgeLand[i];
        const mx = p[0] + q[0], my = p[1] + q[1], ml = Math.hypot(mx, my);
        if (ml < 0.2) return q;
        const ux = mx / ml, uy = my / ml, dot = Math.max(0.6, p[0] * ux + p[1] * uy);
        return [ux / dot, uy / dot];
      });

      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const a = ring[i], b = ring[j];
        const mx = (a[0] + b[0]) * 0.5, my = (a[1] + b[1]) * 0.5;
        const dist = Math.hypot(mx, my);
        if (Math.min(Math.hypot(...a), Math.hypot(...b), dist) > 900 || cut(a, b)) continue;

        const dx = b[0] - a[0], dy = b[1] - a[1], totalLen = Math.hypot(dx, dy);
        if (totalLen < 0.5) continue;
        const tx = dx / totalLen, ty = dy / totalLen;
        const [elx, ely] = edgeLand[i], nA = vertLand[i], nB = vertLand[j];
        const waterH = Math.min(-5.5, ground.at(mx - elx * 8, my - ely * 8));

        const subStep = dist < 680 ? 5.5 : 9.0;
        const subs = Math.max(1, Math.round(totalLen / subStep));
        const toeOff = -5.4, wetOff = -2.8, midOff = -0.3, topOff = 2.2, curbW = 0.44;
        const toeH = waterH - 1.0;

        // 각 분할점의 위치·마이터 법선·높이를 미리 계산해 인접 구간과 빈틈없이 연결한다
        const nodes = Array.from({ length: subs + 1 }, (_, k) => {
          const f = k / subs;
          const x = a[0] + dx * f, y = a[1] + dy * f;
          const lx = nA[0] + (nB[0] - nA[0]) * f, ly = nA[1] + (nB[1] - nA[1]) * f;
          const topH = Math.max(
            waterH + 2.4,
            ground.at(x + lx * topOff, y + ly * topOff) + 0.45,
            ground.at(x + lx * (topOff - 1.5), y + ly * (topOff - 1.5)) + 0.78,
          );
          const wetH = Math.max(toeH + ((topH - toeH) * (wetOff - toeOff)) / (topOff - toeOff), ground.at(x + lx * wetOff, y + ly * wetOff) + 0.14);
          const midH = Math.max((wetH + topH) * 0.5, ground.at(x + lx * midOff, y + ly * midOff) + 0.22);
          return { x, y, lx, ly, topH, wetH, midH };
        });

        for (let k = 0; k < subs; k++) {
          const p0 = nodes[k], p1 = nodes[k + 1];
          const smx = (p0.x + p1.x) * 0.5, smy = (p0.y + p1.y) * 0.5;
          if (Math.hypot(smx, smy) > 905 || Math.abs(smx) > half || Math.abs(smy) > half) continue;
          const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y);

          const offPt = (nd, o, h) => [nd.x + nd.lx * o, nd.y + nd.ly * o, h];
          const addStrip = (q0, q1, q2, q3, look) => {
            const e1 = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]], e2 = [q3[0] - q0[0], q3[1] - q0[1], q3[2] - q0[2]];
            const fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
            const fl = Math.hypot(...fn) || 1;
            const flip = fn[2] < 0 ? -1 : 1;
            const nx = (fn[0] / fl) * flip, nh = (fn[2] / fl) * flip, ny = (fn[1] / fl) * flip;
            const v0 = pile.point(q0[0], q0[2], q0[1], nx, nh, ny, 0, 0, segLen, 2, look);
            const v1 = pile.point(q1[0], q1[2], q1[1], nx, nh, ny, segLen, 0, segLen, 2, look);
            const v2 = pile.point(q2[0], q2[2], q2[1], nx, nh, ny, segLen, 2, segLen, 2, look);
            const v3 = pile.point(q3[0], q3[2], q3[1], nx, nh, ny, 0, 2, segLen, 2, look);
            flip > 0 ? pile.quad(v0, v1, v2, v3) : pile.quad(v0, v3, v2, v1);
          };

          addStrip(offPt(p0, toeOff, toeH), offPt(p1, toeOff, toeH), offPt(p1, wetOff, p1.wetH), offPt(p0, wetOff, p0.wetH), mortarWet);
          addStrip(offPt(p0, wetOff, p0.wetH), offPt(p1, wetOff, p1.wetH), offPt(p1, midOff, p1.midH), offPt(p0, midOff, p0.midH), mortarDry);
          addStrip(offPt(p0, midOff, p0.midH), offPt(p1, midOff, p1.midH), offPt(p1, topOff, p1.topH), offPt(p0, topOff, p0.topH), mortarDry);

          const c0 = offPt(p0, topOff, p0.topH + 0.25), c1 = offPt(p1, topOff, p1.topH + 0.25);
          const b0 = offPt(p0, topOff + curbW, p0.topH + 0.25), b1 = offPt(p1, topOff + curbW, p1.topH + 0.25);
          const d0 = offPt(p0, topOff + curbW, p0.topH - 0.85), d1 = offPt(p1, topOff + curbW, p1.topH - 0.85);
          addStrip(offPt(p0, topOff, p0.topH), offPt(p1, topOff, p1.topH), c1, c0, curbStone);
          addStrip(c0, c1, b1, b0, curbStone);
          addStrip(b0, b1, d1, d0, curbStone);

          // 크고 작은 둥근 강돌 호안석 배치 (가까운 물가 6각 둥근 돌, 먼 곳 5각)
          const nearShore = dist < 640;
          const rows = nearShore ? 4 : 2;
          const spacing = nearShore ? 1.38 : 2.85;
          const perRow = Math.max(1, Math.round(segLen / spacing));
          const slopeRise = ((p0.topH + p1.topH) * 0.5 - toeH) / (topOff - toeOff);
          const interpH = (u, lat) => {
            const wH = p0.wetH + (p1.wetH - p0.wetH) * u, mH = p0.midH + (p1.midH - p0.midH) * u, tH = p0.topH + (p1.topH - p0.topH) * u;
            if (lat < wetOff) return toeH + ((wH - toeH) * (lat - toeOff)) / (wetOff - toeOff);
            if (lat < midOff) return wH + ((mH - wH) * (lat - wetOff)) / (midOff - wetOff);
            return mH + ((tH - mH) * (lat - midOff)) / (topOff - midOff);
          };
          for (let r = 0; r < rows; r++) {
            for (let m = 0; m < perRow; m++) {
              const stagger = (r % 2) * 0.5;
              const u = Math.min(0.96, Math.max(0.04, (m + stagger * 0.65 + 0.15 + luck() * 0.55) / perRow));
              const vFrac = (r + 0.15 + luck() * 0.65) / rows;
              const lat = toeOff + 1.1 + (topOff - toeOff - 1.65) * vFrac;
              const lx = p0.lx + (p1.lx - p0.lx) * u, ly = p0.ly + (p1.ly - p0.ly) * u;
              const sx = p0.x + (p1.x - p0.x) * u + lx * lat;
              const sy = p0.y + (p1.y - p0.y) * u + ly * lat;
              const sh = interpH(u, lat);
              const big = luck() < 0.44 ? 1.34 : 0.76 + luck() * 0.45;
              const sizeScale = (1.16 - vFrac * 0.2) * big * (nearShore ? 1.0 : 1.42);
              const rx = Math.min(0.88, 0.62 * sizeScale), ry = Math.min(0.76, 0.54 * sizeScale);
              const bump = 0.14 + luck() * 0.11;
              const rot = luck() * Math.PI * 2;
              const jitter = [luck(), luck(), luck(), luck(), luck()];
              const tone = sh < waterH + 0.65
                ? wetTones[Math.floor(luck() * wetTones.length)]
                : stoneTones[Math.floor(luck() * stoneTones.length)];
              embedBoulder(pile, sx, sy, sh, tx, ty, elx, ely, slopeRise, rx, ry, rot, bump, jitter, tone, nearShore ? 6 : 5);
            }
          }
        }
      }
    }
  }
}
