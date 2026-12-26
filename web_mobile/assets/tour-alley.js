// 3D 임장의 골목: 전봇대와 그 사이로 늘어진 전깃줄, 밤길을 비추는 보안등. 서울의 골목이 서울로 보이게 하는 것들이다.
// 자료에는 전봇대가 없다. 작은 건물이 늘어선 좁은 길을 찾아 그 가장자리에 세운다. 단지 안이나 큰길은 전선이 땅에 묻혀 있어 세우지 않는다.
// 조각(400m)마다 따로 짓지만, 조각의 금을 넘는 길에는 양쪽이 같은 셈으로 같은 자리에 전봇대를 두어 줄이 끊기지 않는다.
import { BufferAttribute, BufferGeometry, MeshLambertMaterial } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261227hull2";
import { utilityPole } from "./tour-gear.js?v=20261227hull2";
import { inside } from "./tour-world.js?v=20261227hull2";

const ALLEY = new Set(["residential", "service", "unclassified", "living_street"]), HALF = 200, WIDEST = 11.5, CELL = 12;
const NEAR = 15, FAR = 38; // 전봇대 사이(m)
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const apart = ([ax, ay], [bx, by], x, y) => { const ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1))); return [Math.hypot(ax + ex * t - x, ay + ey * t - y), ax + ex * t, ay + ey * t]; };
const luck = (x, y, k) => { const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };

// 칸마다 나눠 담아 가까운 것만 본다
export class Grid {
  constructor() { this.cells = new Map(); }

  put(x0, y0, x1, y1, it) {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) { const key = i * 4096 + j, had = this.cells.get(key); if (had) had.push(it); else this.cells.set(key, [it]); }
  }

  at(x, y) { return this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(y / CELL)) || []; }
}

// 문 앞이 트였는지 보는 셈. 기둥(posts: 전봇대, 가로등, 표지판, 볼라드, 휴지통)과 가로수는 대문과 현관보다 먼저 서 있으므로 문이 비켜난다(tour-fence.js, tour-wall.js)
// (x, y)는 문의 한가운데, u는 문을 따라, out은 길 쪽, half는 문 폭의 반. 양옆으로 0.3m 넓게, 앞으로 1.5m를 본다
export function doorway(shape, posts = []) {
  const stands = new Grid(), put = (x, y, r) => stands.put(x - 3.2, y - 3.2, x + 3.2, y + 3.2, [x, y, r]);
  for (const [x, y, thick] of posts) put(x, y, thick);
  for (let i = 0; i < shape.trees.length; i += 3) put(shape.trees[i], shape.trees[i + 1], 0.25);
  return (x, y, u, out, half) => !stands.at(x, y).some(([a, b, r]) => { const dx = a - x, dy = b - y, d = dx * out[0] + dy * out[1]; return Math.abs(dx * u[0] + dy * u[1]) < half + 0.3 + r && d > -r && d < 1.5 + r; });
}

// 가장 가까운 벽까지의 거리(m). 건물 안이면 0, 6m 안에 벽이 없으면 99. 가로수의 크기를 여기에 맞춘다(tour-tree.js)
export function elbow(rings) {
  const walls = new Grid();
  for (const ring of rings) {
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    walls.put(x0 - 6, y0 - 6, x1 + 6, y1 + 6, { ring, x0: x0 - 6, x1: x1 + 6, y0: y0 - 6, y1: y1 + 6 });
  }
  return (x, y) => {
    let best = 99;
    for (const { ring, x0, x1, y0, y1 } of walls.at(x, y)) {
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      if (inside(x, y, ring)) return 0;
      for (let i = 0; i < ring.length; i++) best = Math.min(best, apart(ring[i], ring[(i + 1) % ring.length], x, y)[0]);
    }
    return best < 6 ? best : 99;
  };
}

// ── 전깃줄 ──────────────────────────────────────────────────

// 줄 하나는 늘 눈을 마주 보는 띠다. 화소보다 가늘어지면 한 화소 너비로 두고 그만큼 옅게 그려, 계단 현상 없이 멀어진다
export class Wires {
  constructor() { Object.assign(this, { spots: [], lines: [], index: [], poles: [] }); } // poles: 줄을 맨 전봇대

  // a에서 b까지 sag(m)만큼 늘어진 굵기(반지름) r의 줄
  hang(a, b, sag, r, parts = 6) {
    const first = this.spots.length / 3;
    for (let k = 0; k <= parts; k++) {
      const t = k / parts, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2] - 4 * sag * (1 - 2 * t)], l = Math.hypot(...d) || 1, h = a[2] + (b[2] - a[2]) * t - 4 * sag * t * (1 - t);
      for (const s of [-1, 1]) { this.spots.push(a[0] + (b[0] - a[0]) * t, h, -a[1] - (b[1] - a[1]) * t); this.lines.push((d[0] / l) * 127, (d[2] / l) * 127, (-d[1] / l) * 127, s * r * 1000); }
      if (k) { const o = first + k * 2; this.index.push(o - 2, o - 1, o + 1, o - 2, o + 1, o); }
    }
  }

  geometry() {
    if (!this.index.length) return null;
    const out = new BufferGeometry(), many = this.spots.length / 3;
    out.setAttribute("position", new BufferAttribute(new Float32Array(this.spots), 3));
    out.setAttribute("aWire", new BufferAttribute(new Int8Array(this.lines.map(Math.round)), 4)); // 줄이 뻗은 쪽과, 어느 쪽 가장자리인지를 부호로 단 굵기(mm)
    out.setIndex(new BufferAttribute(new (many > 65535 ? Uint32Array : Uint16Array)(this.index), 1));
    return out;
  }
}

export function wireMaterial() {
  return dress(new MeshLambertMaterial({ color: "#141518", transparent: true, depthWrite: false }), "wires", {
    vertexHead: "attribute vec4 aWire; varying float vThin; uniform float uFine;",
    vertex: `vec3 toEye = cameraPosition - (modelMatrix * vec4(transformed, 1.)).xyz;
      float away = length(toEye), pixel = away * uFine / projectionMatrix[1][1], thick = abs(aWire.w) * .001;
      vec3 aside = cross(normalize(aWire.xyz), toEye / away);
      transformed += aside / max(length(aside), .05) * sign(aWire.w) * max(thick, pixel * .62);
      vThin = min(1., thick / (pixel * .62)) * smoothstep(230., 120., away);
      vNormal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);`,
    head: "varying float vThin;",
    color: "diffuseColor.a = vThin;",
  });
}

// ── 어디에 세울지 ───────────────────────────────────────────

// 네모 안에 드는 토막들. cut은 [앞이, 뒤가] 조각의 금에서 끊겼는지
function clip(pts) {
  const out = [];
  let run = null;
  pts.slice(1).forEach((b, i) => {
    const a = pts[i], d = [b[0] - a[0], b[1] - a[1]], p = (t) => [a[0] + d[0] * t, a[1] + d[1] * t];
    let from = 0, to = 1;
    for (const k of [0, 1]) for (const s of [-1, 1]) { const v = d[k] * s, q = HALF - a[k] * s; if (Math.abs(v) < 1e-9) { if (q < 0) from = 2; } else if (v > 0) to = Math.min(to, q / v); else from = Math.max(from, q / v); }
    if (from >= to) { run = null; return; }
    if (!run || from > 0) out.push((run = { pts: [p(from)], cut: [from > 0, false] }));
    run.pts.push(p(to));
    if (to < 1) { run.cut[1] = true; run = null; }
  });
  return out;
}

// 줄을 따라 s(m)의 자리와 방향
function walk(pts) {
  const at = [0];
  pts.slice(1).forEach((b, i) => at.push(at[i] + far(pts[i], b)));
  const of = (s) => {
    let i = 0;
    while (i < pts.length - 2 && at[i + 1] < s) i++;
    const a = pts[i], b = pts[i + 1], l = at[i + 1] - at[i] || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    return { x: a[0] + u[0] * (s - at[i]), y: a[1] + u[1] * (s - at[i]), u };
  };
  return { long: at[at.length - 1], of };
}

// 모양을 버리는 상자. 옆 조각에서 세울 전봇대에 줄을 걸 자리만 셈할 때 쓴다
const NOTHING = { solid: { point: () => 0, quad() {}, face() {}, mark() {} }, boards: [] };

// beside: 옆 조각의 건물. props: tour-props.js의 furnish가 놓은 것으로, 여기서 세운 전봇대의 불빛과 기둥도 거기에 보탠다.
// spot: 조각의 한가운데가 있는 자리(주사위를 자리마다 다르게 굴린다). calm: 전봇대를 세우지 않을 자리인지
export function stringAlleys(shape, beside, ground, props, kits, spot, calm = () => false) {
  shape.posts = props.posts; // 현관을 낼 때 본다(tour-wall.js)
  const wires = new Wires(), alleys = shape.roads.filter((r) => r.level === 0 && ALLEY.has(r.kind) && r.width <= WIDEST);
  if (!alleys.length) return wires;

  // ── 둘레에 있는 것 ──
  const homes = new Grid(), streets = new Grid(), busy = new Grid(), posts = new Grid(), stood = [], spans = [];
  for (const [list, known] of [[shape.around, true], [beside, false]]) for (const { ring, base = 0, height = 0, style } of list) {
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (Math.max(x0, y0) > HALF + 40 || Math.min(x1, y1) < -HALF - 40) continue;
    homes.put(x0 - 9, y0 - 9, x1 + 9, y1 + 9, { ring, x0, y0, x1, y1, small: Math.hypot(x1 - x0, y1 - y0) < 42, high: known ? height : 0, top: known ? base + height : 999, known, open: style === 7 });
  }
  const line = (grid, pts, pad, more) => pts.slice(1).forEach((b, i) => { const a = pts[i]; grid.put(Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad, { a, b, ...more }); });
  const dot = (x, y, gap) => busy.put(x - gap, y - gap, x + gap, y + gap, { a: [x, y], b: [x, y], gap });
  for (const r of shape.roads) if (r.level === 0) line(streets, r.pts, r.width / 2 + 1, { road: r });
  for (const d of shape.street.drives) line(busy, d.pts, 1.5, { gap: 1.45 }); // 차가 지나가는 자리
  for (const w of shape.street.walks) line(busy, [w.a, w.b], w.half + 1, { gap: w.half + 0.4 });
  for (const [x, y, thick] of props.posts) dot(x, y, thick + 0.9);
  for (const [a, b] of props.walls) line(busy, [a, b], 1, { gap: 0.9 });
  for (let i = 0; i < shape.trees.length; i += 3) dot(shape.trees[i], shape.trees[i + 1], 1.4);

  const wall = (h, x, y) => h.ring.reduce((best, a, i) => { const hit = apart(a, h.ring[(i + 1) % h.ring.length], x, y); return hit[0] < best[0] ? hit : best; }, [1e9, 0, 0]);
  const about = (h, x, y, pad) => x > h.x0 - pad && x < h.x1 + pad && y > h.y0 - pad && y < h.y1 + pad;
  const hard = (x, y, pad) => homes.at(x, y).some((h) => about(h, x, y, pad) && (inside(x, y, h.ring) || wall(h, x, y)[0] < pad));

  // 길 위의 한 자리에서 side 쪽 가장자리. 세울 수 없으면 null. blind면 옆 조각도 아는 것만 보고 정한다
  const edge = (road, { x, y, u }, side, blind = false) => {
    const nx = -u[1] * side, ny = u[0] * side;
    let best = 0, tar = 0;
    for (let o = 0.6; o < road.width / 2 + 2.2; o += 0.2) {
      const kind = ground.kindAt(x + nx * o, y + ny * o);
      if (kind > 1 || hard(x + nx * o, y + ny * o, 0.28)) break;
      if (kind === 0) tar = o;
      best = o;
      if (kind === 1 && o > tar + 0.4) break;
    }
    if (best < Math.max(1.35, road.width / 2 - 1.1)) return null;
    const px = x + nx * best, py = y + ny * best, by = homes.at(px, py);
    if (calm(px, py)) return null; // 큰 건물의 앞뜰
    if (shape.room?.(px, py, 1) < 12) return null; // 다리 밑
    if (Math.max(Math.abs(px), Math.abs(py)) > (blind ? 204 : HALF - 0.5) || !by.some((h) => h.small && about(h, px, py, 8) && (blind || h.high < 26))) return null;
    if (streets.at(px, py).some((s) => s.road !== road && apart(s.a, s.b, px, py)[0] < s.road.width / 2 - 0.1)) return null; // 길과 길이 만나는 한가운데
    if (!blind && (by.some((h) => h.high > 45 && !h.small) || busy.at(px, py).some((b) => apart(b.a, b.b, px, py)[0] < b.gap) || shape.tunnels.some((t) => t.pts.some((p) => far(p, [px, py]) < 12)))) return null;
    return { x: px, y: py, n: [-nx, -ny], u, wide: road.width, h: ground.at(px, py) - ground.sink(px, py) };
  };
  const clear = (p, q) => { // 두 전봇대 사이를 막는 건물이 없는지
    const n = Math.ceil(far([p.x, p.y], [q.x, q.y]) / 2), low = Math.min(p.h, q.h) + 5;
    for (let k = 1; k < n; k++) { const x = p.x + ((q.x - p.x) * k) / n, y = p.y + ((q.y - p.y) * k) / n; if (shape.room?.(x, y) < 12) return false; if (homes.at(x, y).some((h) => !h.open && h.top > low && about(h, x, y, 0) && inside(x, y, h.ring))) return false; }
    return true;
  };
  const stand = (at, own = false) => {
    const by = !own && posts.at(at.x, at.y).find((q) => far([q.x, q.y], [at.x, at.y]) < 11);
    if (by) return by;
    const p = { ...at, tied: [] };
    posts.put(p.x - 11, p.y - 11, p.x + 11, p.y + 11, p);
    stood.push(p);
    return p;
  };
  const tie = (p, q) => { if (p !== q && !p.tied.includes(q)) { p.tied.push(q); q.tied.push(p); spans.push([p, q]); } };

  // ── 조각의 금을 넘는 자리부터 ── 옆 조각도 똑같이 셈한다. 네 조각이 만나는 모퉁이에서는 전봇대가 그 길을 모르는 셋째 조각에 떨어질 수 있어 비워 둔다
  const runs = alleys.flatMap((road) => clip(road.pts).map(({ pts, cut }) => ({ road, ...walk(pts), cut, ends: [null, null] }))).filter((r) => r.long > 1).sort((a, b) => b.long - a.long);
  for (const { road, long, of, cut, ends } of runs) for (const k of [0, 1]) if (cut[k]) {
    const { x, y, u } = of(k ? long : 0), at = { x: x + u[0] * 0.7, y: y + u[1] * 0.7, u }, found = Math.min(Math.abs(x), Math.abs(y)) > HALF - 9 ? null : edge(road, at, 1, true) || edge(road, at, -1, true);
    if (found) (ends[k] = stand(found, true)).seam = true;
  }
  // ── 길을 따라 ── 되도록 멀리, 되도록 같은 쪽에, 건물에 걸리지 않게
  for (const { road, long, of, ends } of runs) {
    let side = 1, last = ends[0], s = last ? 0 : Math.min(3, long / 3);
    const stop = ends[1] ? long - 9 : long - 2.5;
    for (let turn = 0; turn < 80; turn++) {
      if (last && ends[1] && long - s < FAR && clear(last, ends[1])) { tie(last, ends[1]); break; }
      let next = null;
      if (last) {
        const most = Math.min(stop, s + (ends[1] && long - s < FAR * 1.7 ? (long - s) / 2 + 3 : 33));
        for (const way of [side, -side]) for (let at = most; at > s + NEAR && !next; at -= 2) { const found = edge(road, of(at), way); if (found && clear(last, found)) next = [found, way, at]; }
      } else for (let at = s; at < stop && !next; at += 2) for (const way of [side, -side]) if (!next) { const found = edge(road, of(at), way); if (found) next = [found, way, at]; }
      if (!next) { if (!last) break; last = null; s += NEAR; continue; }
      const p = stand(next[0]);
      if (last && far([last.x, last.y], [p.x, p.y]) < FAR + 6 && clear(last, p)) tie(last, p);
      [, side, s] = next;
      last = p;
    }
  }
  // 갈림길에서는 줄의 끝을 가까운 다른 줄에 잇는다. 한가운데가 옆 조각에 드는 줄은 거기서 걸 수 없으니 잇지 않는다
  for (const p of stood) if (p.tied.length < 2) {
    const gap = (q) => far([p.x, p.y], [q.x, q.y]), own = (q) => { const x = (p.x + q.x) / 2, y = (p.y + q.y) / 2; return x >= -HALF && x < HALF && y >= -HALF && y < HALF; }, [q] = stood.filter((q) => q !== p && own(q) && !p.tied.includes(q) && !p.tied.some((t) => t.tied.includes(q)) && gap(q) < FAR).sort((a, b) => gap(a) - gap(b));
    if (q && clear(p, q)) tie(p, q);
  }

  // ── 세우고 건다 ──
  for (const p of stood) {
    if (!p.tied.length && !p.seam) continue; // 금 위의 전봇대는 여기서 맨 줄이 없어도 세운다. 옆 조각의 줄이 거기에 걸린다
    const mine = p.x >= -HALF && p.x < HALF && p.y >= -HALF && p.y < HALF, roll = (k) => luck(Math.round((p.x + spot[0]) * 2), Math.round((p.y + spot[1]) * 2), k), big = (p.big = p.wide >= 5.6);
    const lamp = !props.lamps.some((l) => Math.hypot(l.x - p.x, l.y - p.y) < 13), tall = big ? 11.4 : 8.6;
    p.hook = utilityPole(mine ? kits.at(p.x, p.y) : NOTHING, { x: p.x, y: p.y, h: p.h, u: [p.n[1], -p.n[0]], n: p.n }, { tall, big, lamp, cans: big && roll(1) < 0.3 ? 1 + Math.floor(roll(2) * 3) : 0, box: roll(3) < 0.4, band: roll(4) < 0.55 ? 0 : 1 });
    if (!mine) continue;
    if (lamp) { const [x, y, h] = p.hook.light; props.lamps.push({ x, y, h, reach: 15, power: 0.62, size: 0.8 }); }
    props.posts.push([p.x, p.y, big ? 0.18 : 0.16, p.h + tall]);
    wires.poles.push(p);
    // 집집마다 들어가는 줄
    const doors = homes.at(p.x, p.y).filter((h) => h.known && h.high > 3 && h.high < 30 && !h.open).map((h) => [h, ...wall(h, p.x, p.y)]).filter(([, d]) => d > 1.6 && d < 12).sort((a, b) => a[1] - b[1]).slice(0, 3);
    doors.forEach(([h, d, x, y], i) => wires.hang(p.hook.low[1 + (i % 2)], [x, y, Math.min(h.top - 0.35, p.h + 5.4 - i * 0.5)], 0.12 + d * 0.025, 0.007, 4));
  }
  for (const [p, q] of spans) {
    const l = far([p.x, p.y], [q.x, q.y]), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, flip = p.n[0] * q.n[0] + p.n[1] * q.n[1] < 0;
    if (mx < -HALF || mx >= HALF || my < -HALF || my >= HALF) continue; // 옆 조각이 거는 줄
    const pair = (key, sag, thick, parts) => p.hook[key].forEach((a, i) => wires.hang(a, q.hook[key][key === "high" && flip ? 2 - i : i], (l / 30) ** 2 * sag * (1 + 0.35 * luck(mx, my, i)), thick[i], parts));
    if (p.big && q.big) pair("high", 0.42, [0.009, 0.009, 0.009], 6);
    pair("low", 0.5, [0.01, 0.01, 0.01], 6);
    pair("soft", 0.78, [0.024, 0.017, 0.011], 8);
  }
  return wires;
}
