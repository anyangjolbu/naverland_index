// 3D 임장의 거리에 세우는 것을 자리에 놓는다: 가로등, 신호등, 버스 승강장, 중앙분리대, 역 출입구, 표지판, 따릉이, 길가의 작은 것들.
// 모양은 tour-gear.js에 있고 자리는 단지 자료(street)에 있다. 자료에 없는 작은 것(변압기, 휴지통, 볼라드)은 빈 자리를 찾아 세운다.
import { laid } from "./tour-span.js?v=20261227bangbae3";
import { Mesh } from "./vendor/three.js?v=188c";
import {
  bench, bikeDock, bollard, busStop, camera, guideSign, hydrant, medianFence, metroExit, phoneBooth, powerBox, roadLamp, sideFence, signalBox,
  signalMast, streetSign, trashBin, walkLamp, walkSignal,
} from "./tour-gear.js?v=20261227bangbae3";
import { dice } from "./tour-mold.js?v=20261227bangbae3";
import { CURB, unpack } from "./tour-paint.js?v=20261227bangbae3";
import { across, paneMaterial, Pile, stuffMaterial } from "./tour-world.js?v=20261227bangbae3";

const ROOM = 200; // 이만큼(m)씩 나눠 담아, 화면 밖의 것은 통째로 그리지 않는다
const FOOT = new Set(["footway", "pedestrian", "path", "cycleway"]);
const left = ([x, y]) => [-y, x], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// 자리마다 나눠 담는 상자. solid와 glass는 면, boards는 글자판이다
export class Kits {
  constructor() { this.rooms = new Map(); }

  at(x, y) {
    const key = `${Math.floor(x / ROOM)}.${Math.floor(y / ROOM)}`;
    return this.rooms.get(key) || this.rooms.set(key, { solid: new Pile(8000), glass: new Pile(600), boards: [] }).get(key);
  }

  get boards() { return [...this.rooms.values()].flatMap((r) => r.boards); }

  meshes(words) {
    const stuff = stuffMaterial(), pane = paneMaterial(), out = [];
    for (const { solid, glass, boards } of this.rooms.values()) {
      if (solid.used) { const mesh = new Mesh(solid.geometry(), stuff); mesh.castShadow = mesh.receiveShadow = true; out.push(mesh); }
      if (glass.used) { const mesh = new Mesh(glass.geometry(), pane); mesh.renderOrder = 20; out.push(mesh); }
      if (boards.length) out.push(words.mesh(boards));
    }
    return out;
  }
}

// solid(x, y, pad)는 건물 안이거나 pad보다 가까운지. 돌려주는 것: 불빛의 자리(lamps), 몸을 막는 기둥(posts)과 벽(walls),
// 지하철 출구에 들어서는 자리(fronts), 신호등의 렌즈(lenses), 벤치의 자리와 앉아서 보는 쪽(seats)
// own(x, y)는 이 조각의 땅인지. 옆 조각과 함께 받은 산책로의 등이 두 번 서지 않게 한다
export function furnish(data, shape, ground, solid, kits, own = () => true) {
  const { street } = shape, out = { lamps: [], posts: [], walls: [], fronts: {}, lenses: [] }, luck = dice(29);
  const at = (x, y, n, h = ground.at(x, y)) => ({ x, y, h, u: [n[1], -n[0]], n }); // 찻길 쪽 n이 u의 왼쪽이다
  const post = (x, y, thick, tall) => out.posts.push([x, y, thick, ground.at(x, y) + tall]);
  const sunk = (x, y) => shape.tunnels.some((t) => Math.abs(across(t, x, y)) < t.half + 1);
  const paved = (x, y) => ground.kindAt(x, y) === 1;

  // 이미 무엇이 서 있는 자리를 적어 두고, 새로 세울 것은 빈 곳에만 놓는다
  const taken = new Map(), keyOf = (x, y) => Math.floor(x / 8) * 10007 + Math.floor(y / 8);
  const take = (x, y, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const key = keyOf(x + i * 8, y + j * 8); (taken.get(key) || taken.set(key, []).get(key)).push([x, y, r]); } };
  const free = (x, y, r) => paved(x, y) && paved(x + r, y) && paved(x - r, y) && paved(x, y + r) && paved(x, y - r) && !solid(x, y, r + 0.3) && !sunk(x, y) && !(taken.get(keyOf(x, y)) || []).some(([a, b, s]) => Math.hypot(a - x, b - y) < r + s);
  for (let i = 0; i < shape.trees.length; i += 3) take(shape.trees[i], shape.trees[i + 1], 0.9);
  for (const { a, b, half } of street.walks) for (const [p, q] of [[a, b], [b, a]]) { const l = far(p, q), v = [(p[0] - q[0]) / l, (p[1] - q[1]) / l]; take(p[0] + v[0] * 1.5, p[1] + v[1] * 1.5, half); }

  // (x, y)에서 가장 가까운 찻길: 그쪽 방향 n과 거리 d
  const kerb = (x, y, most = 9) => {
    let best = null;
    for (let k = 0; k < 32; k++) {
      const n = [Math.sin((k * Math.PI) / 16), Math.cos((k * Math.PI) / 16)];
      for (let d = 0.2; d < (best ? best.d : most); d += 0.2) if (ground.kindAt(x + n[0] * d, y + n[1] * d) === 0) { best = { n, d }; break; }
    }
    return best;
  };
  // 경계석에서 back(m) 물러난 보도 위의 자리
  const beside = (x, y, back) => { const k = kerb(x, y); return k && { x: x + k.n[0] * (k.d - back), y: y + k.n[1] * (k.d - back), n: k.n }; };

  // ── 가로등과 보행등 ──
  street.lamps.forEach(({ x, y, n, tall, arm }, i) => {
    const { light } = roadLamp(kits.at(x, y), at(x, y, n), { tall, arm, banner: tall > 10 && i % 3 === 0 });
    out.lamps.push({ x: light[0], y: light[1], h: light[2], reach: tall * 2.3, power: 0.5, size: 1.5 });
    post(x, y, 0.13, tall);
    take(x, y, 0.5);
  });
  const feet = [], seats = out.seats = [];
  for (const { kind, width, pts, level } of shape.roads) {
    if (level || !FOOT.has(kind)) continue;
    const wide = kind === "cycleway" && shape.spans ? Math.max(width / 2, 2) : width / 2; // 물가의 자전거길은 땅 위에 따로 깔려 있다
    let rest = 6;
    pts.slice(1).forEach((b, i) => {
      const a = pts[i], l = far(a, b), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
      for (; rest < l; rest += 22) {
        const side = luck() < 0.5 ? -1 : 1, spot = (s, off) => [a[0] + ux * s - uy * off * side, a[1] + uy * s + ux * off * side], [x, y] = spot(rest, wide + 0.45);
        if (Math.hypot(x, y) > 640 || !own(x, y) || solid(x, y, 1) || sunk(x, y) || [0, 3, 4].includes(ground.kindAt(x, y)) || feet.some((o) => far(o, [x, y]) < 15) || street.lamps.some((o) => Math.hypot(o.x - x, o.y - y) < 14)) continue;
        feet.push([x, y]);
        let up = 0; // 길이 땅보다 높은 곳에서는 등도 그만큼 길다
        shape.spans?.over(...spot(rest, 0), (top, d) => { if (laid(d)) up = Math.max(up, top - ground.at(x, y)); });
        const { light } = walkLamp(kits.at(x, y), at(x, y, [uy * side, -ux * side]), { tall: 4 + up });
        out.lamps.push({ x: light[0], y: light[1], h: light[2], reach: 11, power: 0.7, size: 1 });
        post(x, y, 0.1, 4 + up);
        const [sx, sy] = spot(rest + 7, -(wide + 0.62));
        if (up < 0.4 && luck() < 0.45 && ground.kindAt(sx, sy) === 2 && !solid(sx, sy, 1.2) && !sunk(sx, sy)) seats.push([sx, sy, [-uy * side, ux * side]]);
      }
      rest -= l;
    });
  }
  for (const [x, y, n] of seats) {
    const o = at(x, y, n), back = luck() < 0.7;
    bench(kits.at(x, y), o, { back });
    out.walls.push([[x - o.u[0] * 0.9, y - o.u[1] * 0.9], [x + o.u[0] * 0.9, y + o.u[1] * 0.9], o.h - 1, o.h + (back ? 0.85 : 0.45), 0.24, true]);
  }

  // ── 신호등 ──
  for (const { x, y, u, light, group, arm, lanes } of street.masts) {
    for (const lens of signalMast(kits.at(x, y), at(x, y, left(u)), { arm, lanes }).lenses) out.lenses.push({ ...lens, light, group });
    post(x, y, 0.2, 7);
    take(x, y, 0.6);
    const box = beside(x - u[0] * 2.4, y - u[1] * 2.4, 0.75); // 신호 제어함
    if (box && free(box.x, box.y, 0.55)) { signalBox(kits.at(x, y), at(box.x, box.y, box.n)); post(box.x, box.y, 0.42, 1.5); take(box.x, box.y, 0.6); }
  }
  for (const { x, y, n, light, group } of street.posts) {
    for (const lens of walkSignal(kits.at(x, y), at(x, y, n)).lenses) out.lenses.push({ ...lens, light, group, walk: true });
    post(x, y, 0.1, 3.4);
    take(x, y, 0.5);
  }

  // ── 버스 승강장 ──
  const shelter = (o, long, name, median) => {
    busStop(kits.at(o.x, o.y), o, { long, name, median });
    const p = (a, b) => [o.x + o.u[0] * a + o.n[0] * b, o.y + o.u[1] * a + o.n[1] * b], back = median ? -1.24 : -0.82, foot = o.h - 0.5, top = o.h + 2.6;
    out.walls.push([p(-long / 2 + 0.3, back), p(long / 2 - 0.3, back), foot, top, 0.06], [p(long / 2 - 0.3, back + 0.2), p(long / 2 - 0.3, back + 1.3), foot, top, 0.1]);
    out.lamps.push({ x: o.x, y: o.y, h: o.h + 2.5, reach: 7, power: 0.7, size: 0 });
  };
  for (const { x, y, u, name } of street.stops) {
    const o = at(x, y, left(u));
    shelter(o, 7.2, name.replace(/^.*번\./, ""), false);
    for (const s of [-3, -1, 1, 3]) take(x + u[0] * s, y + u[1] * s, 1.5);
    const bin = [x + u[0] * 5, y + u[1] * 5];
    if (free(...bin, 0.35)) { trashBin(kits.at(x, y), at(...bin, o.n)); post(...bin, 0.28, 1); take(...bin, 0.4); }
  }
  const lanes = street.drives.filter((d) => d.bus);
  for (const { name, a, b } of street.isles) { // 중앙버스전용차로의 승강장: 버스가 서는 쪽을 보고 선다
    const long = far(a, b), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let best = 1e9, n = [0, 1];
    for (const { pts } of lanes) pts.slice(1).forEach((q, i) => {
      const p = pts[i], l = far(p, q) || 1, s = Math.min(l, Math.max(0, ((mid[0] - p[0]) * (q[0] - p[0]) + (mid[1] - p[1]) * (q[1] - p[1])) / l)), foot = [p[0] + ((q[0] - p[0]) * s) / l, p[1] + ((q[1] - p[1]) * s) / l], d = far(foot, mid);
      if (d < best) { best = d; n = [(foot[0] - mid[0]) / d, (foot[1] - mid[1]) / d]; }
    });
    shelter(at(...mid, n, ground.at(...mid) - CURB), long, name.replace(/\..*$/, ""), true);
  }

  // ── 중앙분리대 ── 자리마다 나눠 담도록 짧게 끊는다
  for (const pts of street.fences) {
    let part = [pts[0]], long = 0;
    const flush = () => { if (part.length > 1) { const [x, y] = part[part.length >> 1]; medianFence(kits.at(x, y), part, (a, b) => ground.at(a, b) - ground.sink(a, b)); part.slice(1).forEach((q, i) => out.walls.push([part[i], q, ground.at(...q) - 1, ground.at(...q) + 0.9, 0.05, true])); } part = part.slice(-1); long = 0; };
    pts.slice(1).forEach((b, i) => {
      const a = pts[i], l = far(a, b), n = Math.max(1, Math.round(l / 40));
      for (let k = 1; k <= n; k++) { part.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); long += l / n; if (long > 60) flush(); }
    });
    flush();
  }

  // ── 지하철 출구 ──
  for (const [ref, [x, y, turn]] of Object.entries(data.exits)) {
    const u = [Math.sin((turn * Math.PI) / 180), Math.cos((turn * Math.PI) / 180)], toRoad = [left(u), left(u).map((v) => -v)].map((n) => { let d = 0.5; while (d < 20 && ground.kindAt(x + n[0] * d, y + n[1] * d) !== 0) d += 0.1; return { n, d }; }).sort((p, q) => p.d - q.d)[0];
    const { n, d } = toRoad, h = ground.at(x, y), kit = kits.at(x, y), p = (a, b) => [x + u[0] * a + n[0] * b, y + u[1] * a + n[1] * b];
    const { walls, front } = metroExit(kit, { x, y, h, u, n }, { ref, station: data.station, line: data.line.slice(1), deep: 7 });
    for (const [a, b] of walls) out.walls.push([a, b, -99, h + 3.2]);
    out.fronts[ref] = front;
    out.lamps.push({ x: p(-0.8, 0)[0], y: p(-0.8, 0)[1], h: h + 2.4, reach: 8, power: 0.8, size: 0 });
    for (const s of [0, 2, 4, 6]) take(...p(s, 0), 2.8);
    const rail = [p(-1.2, d - 0.38), p(9.5, d - 0.38)]; // 찻길 쪽 난간
    if (rail.every(([a, b]) => paved(a, b))) { sideFence(kit, rail, (a, b) => ground.at(a, b)); out.walls.push([...rail, h - 1, h + 0.95, 0.04, true]); }
    const booth = p(-4.6, d - 1.1), chest = p(12.2, d - 1.0); // 공중전화와 변압기
    if (ref === data.booth && free(...booth, 0.5)) { phoneBooth(kits.at(...booth), at(...booth, n)); out.posts.push([...booth, 0.5, h + 2.4]); take(...booth, 0.8); }
    if (free(...chest, 0.7)) { powerBox(kits.at(...chest), at(...chest, n)); out.posts.push([...chest, 0.62, h + 1.4]); take(...chest, 1); }
  }

  // ── 표지판과 작은 것들 ──
  for (const { x, y, u, lines } of street.boards) { guideSign(kits.at(x, y), at(x, y, left(u)), { lines, arm: 6 }); post(x, y, 0.22, 7); take(x, y, 0.6); }
  for (const { x, y, n, text } of corners(data, ground, free)) { streetSign(kits.at(x, y), at(x, y, n), { text }); post(x, y, 0.06, 3.2); take(x, y, 0.4); }
  for (const { what, x, y, u } of street.marks) { // 어린이보호구역의 단속 카메라
    const o = what.startsWith("어린이") && beside(x - u[1] * -4, y - u[0] * 4, 0.6);
    if (o && free(o.x, o.y, 0.4)) { camera(kits.at(x, y), at(o.x, o.y, o.n)); post(o.x, o.y, 0.1, 5.6); take(o.x, o.y, 0.4); }
  }
  for (const { a, b, half } of street.walks) for (const [p, q] of [[a, b], [b, a]]) { // 횡단보도 어귀의 볼라드. 가운데로는 사람이 다닌다
    const l = far(p, q), v = [(p[0] - q[0]) / l, (p[1] - q[1]) / l], t = left(v);
    for (const s of [-1, 1]) for (let o = 0.95; o < half + 0.3; o += 1.6) {
      const x = p[0] + v[0] * 0.55 + t[0] * o * s, y = p[1] + v[1] * 0.55 + t[1] * o * s;
      if (Math.hypot(x, y) > 700 || !paved(x, y) || solid(x, y, 0.5) || street.posts.some((g) => Math.hypot(g.x - x, g.y - y) < 0.6)) continue;
      bollard(kits.at(x, y), at(x, y, v, ground.foot(x, y)));
      post(x, y, 0.09, 0.9);
    }
  }
  for (const [px, py] of street.bikes) { // 따릉이 대여소: 이름난 자리에서 가장 가까운 빈 보도
    let done = false;
    for (let r = 0; r < 16 && !done; r += 1.5) for (let k = 0; k < 16 && !done; k++) {
      const o = beside(px + Math.sin(k * 0.3927) * r, py + Math.cos(k * 0.3927) * r, 1.75);
      if (!o) continue;
      const w = at(o.x, o.y, o.n);
      if (![-2.1, 0, 2.1].every((s) => free(o.x + w.u[0] * s, o.y + w.u[1] * s, 1.1))) continue;
      bikeDock(kits.at(o.x, o.y), w, { bikes: 6 });
      out.walls.push([[o.x - w.u[0] * 2.2, o.y - w.u[1] * 2.2], [o.x + w.u[0] * 2.2, o.y + w.u[1] * 2.2], w.h - 1, w.h + 1, 0.75, true]);
      for (const s of [-2, 0, 2]) take(o.x + w.u[0] * s, o.y + w.u[1] * s, 1.2);
      done = true;
    }
  }
  street.lamps.forEach(({ x, y, n, tall }, i) => { // 큰길가의 변압기와 소화전
    if (tall < 9 || i % 5 > 1) return;
    const s = 3.1 * (i % 2 ? 1 : -1), o = beside(x + n[1] * s, y - n[0] * s, i % 5 ? 0.5 : 0.95), r = i % 5 ? 0.3 : 0.75;
    if (!o || !free(o.x, o.y, r)) return;
    (i % 5 ? hydrant : powerBox)(kits.at(o.x, o.y), at(o.x, o.y, o.n));
    post(o.x, o.y, i % 5 ? 0.16 : 0.62, i % 5 ? 0.7 : 1.4);
    take(o.x, o.y, r);
  });
  return out;
}

// 이름이 다른 두 길이 만나는 모퉁이마다 도로명판을 하나씩 세운다. 판은 제 길과 나란하다
function corners(data, ground, free) {
  const roads = data.zones[1].flatMap(([name, lines]) => lines.map((l) => ({ name, pts: unpack(l) }))), out = [], done = [];
  for (const one of roads) one.pts.forEach((p, i) => {
    if (Math.hypot(...p) > 560 || done.some(([q, a, b]) => far(p, q) < 30 && [a, b].includes(one.name))) return;
    for (const two of roads) {
      if (two.name === one.name) continue;
      const k = two.pts.findIndex((q, j) => { const r = two.pts[j + 1]; if (!r) return far(p, q) < 1.5; const l = far(q, r) || 1, s = ((p[0] - q[0]) * (r[0] - q[0]) + (p[1] - q[1]) * (r[1] - q[1])) / l; return s > -1 && s < l + 1 && Math.abs((p[0] - q[0]) * (r[1] - q[1]) - (p[1] - q[1]) * (r[0] - q[0])) / l < 1.5; });
      if (k < 0) continue;
      done.push([p, one.name, two.name]);
      const way = (pts, j) => { const a = pts[Math.max(0, Math.min(j, pts.length - 2))], b = pts[Math.max(1, Math.min(j + 1, pts.length - 1))], l = far(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      const spots = [];
      for (let t = 0; t < 24; t++) { // 둘레를 돌며 찻길을 막 벗어난 모퉁이를 찾는다
        const d = [Math.sin(t * 0.2618), Math.cos(t * 0.2618)];
        for (let r = 5; r < 34; r += 0.5) { const x = p[0] + d[0] * r, y = p[1] + d[1] * r; if (ground.kindAt(x, y) === 1) { const q = [x + d[0] * 0.7, y + d[1] * 0.7]; if (free(...q, 0.3)) spots.push({ r, d, q }); break; } }
      }
      spots.sort((a, b) => a.r - b.r);
      const first = spots[0], second = first && spots.find((s) => far(s.q, first.q) > 9);
      for (const [s, name, u] of [[first, one.name, way(one.pts, i)], [second, two.name, way(two.pts, k)]]) if (s) out.push({ x: s.q[0], y: s.q[1], n: u[0] * s.d[0] + u[1] * s.d[1] > 0 ? u : [-u[0], -u[1]], text: name });
      return;
    }
  });
  return out;
}
