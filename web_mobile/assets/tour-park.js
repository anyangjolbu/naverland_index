// 3D 임장의 세워 둔 차와 골목 바닥: 주차장과 건물 앞, 골목 가장자리의 주차 자리와 거기 선 차, 가장자리 선, 과속방지턱, 맨홀.
// 자료에는 차가 어디 서 있는지가 없다. 차 한 대가 들어갈 만한 빈 자리를 찾아 세운다. 달리는 차의 길(drives)과 사람이 다니는 길(strolls, paths), 문 앞은 비워 둔다.
// 차의 몸은 달리는 차의 것(tour-drive.js의 Garage)을 나눠 쓰므로, 여기서는 자리만 셈해 화면 쪽으로 넘긴다.
import { apart, Grid } from "./tour-alley.js?v=20261226inside11";
import { raiseFences } from "./tour-fence.js?v=20261226inside11";
import { dice } from "./tour-mold.js?v=20261226inside11";
import { Line, Paint, PAINT, runs } from "./tour-road.js?v=20261226inside11";
import { strew } from "./tour-strew.js?v=20261226inside11";
import { inside } from "./tour-world.js?v=20261226inside11";

export const SAID = ["30", "천천히", "주차금지"]; // 골목 바닥에 쓰는 글자
const HALF = 200, MOST = 110; // 조각의 반쪽(m), 조각 하나에 세우는 차의 수
const SIZES = { 0: [5.04, 1.88], 1: [4.81, 1.9], 2: [5.16, 2], 3: [3.6, 1.6], 4: [4.91, 1.86], 5: [5.2, 1.78], 7: [1.94, 0.74], 10: [4.5, 1.88], 11: [4.74, 1.97] }; // tour-car.js의 CARS
const BIKE = 7, ALLEY = new Set(["residential", "service", "unclassified", "living_street"]);
const LANE = 1.4, WALK = 0.6; // 차가 달리는 줄과 사람이 걷는 줄에서 비워 두는 거리(m)

const kindFor = (r) => (r < 0.3 ? 0 : r < 0.62 ? 1 : r < 0.73 ? 2 : r < 0.88 ? 3 : r < 0.965 ? 5 : r < 0.98 ? 4 : r < 0.99 ? 10 : 11);
const span = (pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
const cast = (grid, pts, pad, it) => pts.slice(1).forEach((b, i) => { const a = pts[i]; grid.put(Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad, { a, b, ...it }); });

// beside: 옆 조각의 건물, plans: 건물마다의 외벽, poles: 전봇대(살림살이를 놓을 때 쓴다), stuff: 담장을 쌓을 곳, age: 동네의 나이(tour-town.js), paths: 길 찾기의 줄, doors: 비워 둘 문 앞 [x, y], plots: 손으로 다듬은 단지의 땅
// 돌려주는 것: rows는 한 대에 여섯 수(x, y, 앞쪽 x, 앞쪽 y, 차종, 주사위), bits는 골목 살림살이(tour-strew.js), sheet는 바닥에 칠한 것
export function parkCars(shape, beside, ground, props, { paths, doors, plans, poles, stuff, age, plots = [], words, spot, calm = () => false }) {
  const luck = dice(Math.abs(Math.round(spot[0] * 3 + spot[1] * 7)) + 5), homes = new Grid(), busy = new Grid(), taken = new Grid(), rows = [], paint = new Paint(ground, HALF * 4), { street } = shape;
  [...shape.around, ...beside].forEach(({ ring, style }, i) => {
    if (style === 7) return;
    const box = span(ring);
    if (box[0] < HALF + 20 && box[2] > -HALF - 20 && box[1] < HALF + 20 && box[3] > -HALF - 20) homes.put(box[0] - 1, box[1] - 1, box[2] + 1, box[3] + 1, { ring, box, i: i < shape.around.length ? i : -1 });
  });
  const keep = (pts, gap) => cast(busy, pts, gap, { gap }), dot = (x, y, gap) => keep([[x, y], [x, y]], gap);
  for (const d of street.drives) keep(d.pts, LANE);
  for (const s of street.strolls) keep(s, WALK);
  for (const p of paths) keep(p, WALK);
  for (const w of street.walks) keep([w.a, w.b], w.half + 1.2);
  for (const [x, y, thick] of props.posts) cast(busy, [[x, y], [x, y]], thick + 0.25, { gap: thick + 0.25, near: thick + 0.13 }); // near: 담장은 전봇대 바로 뒤에도 선다
  for (const [a, b] of props.walls) keep([a, b], 0.35);
  for (const [x, y, a, b] of doors) { dot(x, y, 1.25); keep([a, b], 0.95); }
  for (const { x, y } of street.stops) dot(x, y, 9);
  for (const t of shape.tunnels) keep(t.pts, 6);
  for (let i = 0; i < shape.trees.length; i += 3) dot(shape.trees[i], shape.trees[i + 1], 0.55);

  const own = (x, y) => plots.some((ring) => inside(x, y, ring)), high = (x, y) => ground.at(x, y) - ground.sink(x, y);
  const built = (x, y) => calm(x, y) || homes.at(x, y).some(({ ring, box }) => x > box[0] && x < box[2] && y > box[1] && y < box[3] && inside(x, y, ring));
  const blocked = (x, y) => busy.at(x, y).some(({ a, b, gap }) => apart(a, b, x, y)[0] < gap);
  const covered = (x, y, pad = 0) => taken.at(x, y).some((t) => { const dx = x - t.x, dy = y - t.y; return Math.abs(dx * t.u[0] + dy * t.u[1]) < t.long / 2 + pad && Math.abs(dy * t.u[0] - dx * t.u[1]) < t.wide / 2 + pad; });
  // 가운데 (x, y), 앞쪽 u, 길이와 폭의 네모가 비었는지. on(종류)은 설 수 있는 바닥인지
  const fits = (x, y, u, long, wide, on) => {
    if (Math.max(Math.abs(x), Math.abs(y)) > HALF - 1) return false;
    const n = Math.ceil(long / 0.8), m = Math.ceil(wide / 0.7), ends = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const a = (i / n - 0.5) * long, b = (j / m - 0.5) * wide, px = x + u[0] * a - u[1] * b, py = y + u[1] * a + u[0] * b;
      if (!on(ground.kindAt(px, py)) || built(px, py) || blocked(px, py) || covered(px, py)) return false;
      if ((i === 0 || i === n) && (j === 0 || j === m)) ends.push(high(px, py));
    }
    const mid = ends.reduce((s, h) => s + h, 0) / 4;
    return Math.max(...ends) - Math.min(...ends) < long * 0.2 && Math.abs(high(x, y) - mid) < 0.12 && !own(x, y);
  };
  const claim = (x, y, u, long, wide) => { const r = Math.hypot(long, wide) / 2 + 1; taken.put(x - r, y - r, x + r, y + r, { x, y, u, long, wide }); };
  let last = -1;
  const pick = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); }; // 칠의 색
  const leave = (x, y, u, room) => { // 차 한 대를 세운다. room은 자리의 길이
    let kind = kindFor(luck());
    if (kind === last) kind = kindFor(luck()); // 같은 차가 나란히 서는 일을 줄인다
    if (SIZES[kind][0] > room + 0.1) kind = [0, 1, 3][Math.floor(luck() * 3)];
    last = kind;
    const turn = (luck() - 0.5) * 0.06, back = luck() < 0.5 ? -1 : 1, slide = (luck() - 0.5) * Math.min(0.5, Math.max(0, room - SIZES[kind][0])), c = Math.cos(turn), s = Math.sin(turn), v = [u[0] * c - u[1] * s, u[1] * c + u[0] * s];
    rows.push([x + u[0] * slide + spot[0], y + u[1] * slide + spot[1], v[0] * back, v[1] * back, kind, pick(x, y)]);
  };
  const bay = (x, y, u, long, wide, ends) => { // 자리의 금: 양옆과, ends가 가리키는 앞뒤
    const n = [-u[1], u[0]];
    for (const s of [-1, 1]) paint.slab(x + (n[0] * s * wide) / 2, y + (n[1] * s * wide) / 2, u, long, 0.11, PAINT.white, true);
    for (const e of ends) paint.slab(x + (u[0] * e * long) / 2, y + (u[1] * e * long) / 2, n, wide, 0.11, PAINT.white, true);
  };
  const tar = (kind) => kind === 0, hard = (kind) => kind < 2, cross = new Grid();
  for (const r of shape.roads) if (r.level === 0 && r.width > 2.8 && !["footway", "steps", "path"].includes(r.kind)) cast(cross, r.pts, r.width / 2 + 6, { pts: r.pts, half: r.width / 2 });
  const meets = (x, y, pts, pad) => cross.at(x, y).some((r) => r.pts !== pts && apart(r.a, r.b, x, y)[0] < r.half + pad); // pts가 아닌 다른 길에 가까운지

  // ── 주차장 ── 가장 긴 변을 따라 줄을 맞춘다: 한 줄, 차가 드나드는 길, 등을 맞댄 두 줄, 다시 길
  for (const [name, polygons] of shape.areas) if (name === "parking") for (const p of polygons) {
    const ring = p[0], box = span(ring);
    if (box[0] > HALF || box[2] < -HALF || box[1] > HALF || box[3] < -HALF) continue;
    let most = 0, a = ring[0], u = [1, 0];
    ring.forEach((q, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - q[0], b[1] - q[1]); if (l > most) { most = l; a = q; u = [(b[0] - q[0]) / l, (b[1] - q[1]) / l]; } });
    let n = [-u[1], u[0]];
    if (!inside(a[0] + (u[0] * most) / 2 + n[0] * 0.5, a[1] + (u[1] * most) / 2 + n[1] * 0.5, ring)) n = [u[1], -u[0]];
    const [s0, , s1, o1] = span(ring.map(([x, y]) => [(x - a[0]) * u[0] + (y - a[1]) * u[1], (x - a[0]) * n[0] + (y - a[1]) * n[1]])), within = (x, y) => inside(x, y, ring) && !p.slice(1).some((hole) => inside(x, y, hole));
    for (let o = 2.7, k = 0; o < o1 - 2; o += k++ % 2 ? 5 : 11) for (let s = s0 + 1.45; s < s1 - 1.2; s += 2.5) {
      const x = a[0] + u[0] * s + n[0] * o, y = a[1] + u[1] * s + n[1] * o;
      if (![[-1.2, -2.4], [1.2, -2.4], [1.2, 2.4], [-1.2, 2.4]].every(([c, d]) => within(x + u[0] * c + n[0] * d, y + u[1] * c + n[1] * d)) || !fits(x, y, n, 4.8, 2.2, tar)) continue;
      claim(x, y, n, 4.8, 2.4);
      bay(x, y, n, 4.8, 2.5, [k % 2 ? 1 : -1]);
      if (luck() < 0.7) leave(x, y, n, 5.1);
    }
  }

  // ── 담장과 대문 ── 마당에는 차를 대지 않으므로 먼저 두른다(tour-fence.js)
  const alleys = shape.roads.filter((r) => r.level === 0 && ALLEY.has(r.kind) && r.width >= 4 && r.width <= 14).map((r) => ({ ...r, line: new Line(r.pts) })).filter((r) => r.line.pts.length > 1 && r.line.long > 8);
  raiseFences({
    shape, ground, stuff, props, alleys, plans, age, meets, claim, keep, high, luck,
    whose: (x, y) => homes.at(x, y).find(({ ring, box }) => x > box[0] && x < box[2] && y > box[1] && y < box[3] && inside(x, y, ring))?.i,
    taken: (x, y, whole) => calm(x, y) || own(x, y) || covered(x, y) || busy.at(x, y).some(({ a, b, gap, near }) => apart(a, b, x, y)[0] < (whole ? gap : near ?? gap)),
  });

  // ── 골목 가장자리 ── 차로를 비켜 나란히 댄다. 한쪽에 몰아 대고 사이사이를 비운다
  for (const { pts, width, line } of alleys) for (let s = 6 + luck() * 6, side = luck() < 0.5 ? 1 : -1; s < line.long - 6; s += 5.9) {
    if (luck() < 0.12) side = -side;
    const { x, y, u, n } = line.spot(s);
    if (Math.max(Math.abs(x), Math.abs(y)) > HALF + 6) continue;
    for (const o of [width / 2 - 1.1, width / 2 - 0.5, width / 2 + 0.4]) {
      const px = x + n[0] * o * side, py = y + n[1] * o * side, lies = o < width / 2 - 1;
      if (meets(px, py, pts, 5) || !fits(px, py, u, 5.5, 1.95, lies ? tar : hard)) continue; // 모퉁이에는 대지 않는다
      claim(px, py, u, 5.9, 2.1);
      if (lies) bay(px, py, u, 5.9, 2.05, [-1, 1]);
      if (luck() < 0.74) leave(px, py, u, 5.3);
      break;
    }
  }

  // ── 건물 앞 ── 벽과 길 사이가 넉넉하면 머리를 벽에 대고, 좁으면 벽을 따라 댄다. 벽 앞에는 오토바이도 세운다
  const roads = new Grid(), { porches = [] } = shape; // porches: 가게 문 앞(tour-signs.js). 차는 대도 오토바이와 살림살이는 두지 않는다
  for (const r of shape.roads) if (r.level === 0 && r.width >= 3.4 && r.kind !== "footway" && r.kind !== "steps") cast(roads, r.pts, r.width / 2 + 5, { half: r.width / 2 });
  const onRoad = (x, y) => meets(x, y, null, -0.2), reach = (x, y) => roads.at(x, y).some(({ a, b, half }) => apart(a, b, x, y)[0] < half + 2.2); // 길에서 바로 드나들 수 있는지
  for (const { ring, height, style } of shape.around) {
    if (style === 7 || height < 3) continue;
    const area = ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0), way = area > 0 ? 1 : -1, keen = luck();
    if (Math.abs(area) > 4000) continue; // 큰 건물은 지하에 댄다
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 3.2) return;
      const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1] * way, -u[0] * way], at = (s, o) => [a[0] + u[0] * s + n[0] * o, a[1] + u[1] * s + n[1] * o];
      if (keen < 0.8) {
        for (let s = 1.35; s < l - 1.2; s += 2.45) {
          const [x, y] = at(s, 2.85), out = at(s, 5.6);
          if (!reach(...out) || built(...out) || onRoad(...at(s, 5.2)) || !fits(x, y, n, 4.9, 2.15, hard)) continue;
          claim(x, y, n, 5.1, 2.4);
          if (keen < 0.4) bay(x, y, n, 4.9, 2.4, [-1]);
          if (luck() < 0.62) leave(x, y, n, 5);
        }
        for (let s = 2.9; s < l - 2.6; s += 5.7) {
          const [x, y] = at(s, 1.35), out = at(s, 2.9);
          if (!reach(...out) || built(...out) || onRoad(...at(s, 2.2)) || !fits(x, y, u, 5.2, 1.9, hard)) continue;
          claim(x, y, u, 5.6, 2.1);
          if (luck() < 0.5) leave(x, y, u, 5);
        }
      }
      if (luck() < 0.16) { // 오토바이
        const s = 0.9 + luck() * (l - 1.8), [x, y] = at(s, 1.3);
        if (reach(...at(s, 2.6)) && !porches.some(([p, q]) => apart(p, q, x, y)[0] < 0.85) && fits(x, y, n, 1.9, 0.8, hard)) { claim(x, y, n, 2.1, 1.1); rows.push([x + spot[0], y + spot[1], -n[0], -n[1], BIKE, pick(x, y)]); }
      }
    });
  }

  // ── 골목 바닥 ── 자료에 이미 그려진 선과 글자, 횡단보도, 갈림길, 차가 선 자리는 비켜 그린다
  const drawn = new Grid();
  for (const { pts } of street.lines) cast(drawn, pts, 2);
  for (const { x, y } of street.marks) cast(drawn, [[x, y], [x, y]], 3);
  const mine = (x, y) => x > -HALF && x <= HALF && y > -HALF && y <= HALF, marked = (x, y, gap) => drawn.at(x, y).some(({ a, b }) => apart(a, b, x, y)[0] < gap);
  const walked = (x, y, pad) => street.walks.some((w) => apart(w.a, w.b, x, y)[0] < w.half + pad);
  for (const { pts, width, line } of alleys) {
    const clear = (s, o) => { const { x, y } = line.spot(s, o); return mine(x, y) && ground.kindAt(x, y) === 0 && !covered(x, y, 0.2) && !own(x, y); };
    const edge = luck() < 0.72 ? PAINT.yellow : PAINT.white; // 골목의 가장자리 선은 거의 노란색이다
    if (width >= 5.6) for (const side of [-1, 1]) { // 가장자리 선
      const o = side * (width / 2 - 0.55), good = (s) => { const { x, y } = line.spot(s, o); return clear(s, o) && clear(s, o + side * 0.2) && !marked(x, y, 0.9) && !meets(x, y, pts, 0.4) && !walked(x, y, 0.5); };
      for (const [a, b] of runs(line, good, 1, 4)) paint.strip(line, a, b, o, 0.13, edge, true);
    }
    if (width <= 9.5) for (let s = 16 + luck() * 26; s < line.long - 12; s += 52 + luck() * 46) { // 과속방지턱
      const { x, y, u } = line.spot(s), half = width / 2 - 0.35, p = line.spot(s - 1.7).u, q = line.spot(s + 1.7).u;
      if (luck() < 0.3 || p[0] * q[0] + p[1] * q[1] < 0.995 || meets(x, y, pts, 4) || walked(x, y, 5) || !mine(x, y) || ![-1.7, 0, 1.7].every((a) => [-half, 0, half].every((o) => clear(s + a, o)))) continue;
      paint.slab(x, y, u, 3.6, half * 2, PAINT.bump, true);
      claim(x, y, u, 5, half * 2);
    }
    for (let s = 5 + luck() * 14; s < line.long - 3; s += 9 + luck() * 17) { // 맨홀: 둥근 하수도 뚜껑, 네모난 통신구, 작은 밸브 뚜껑
      const r = luck(), small = r > 0.72, o = (luck() - 0.5) * (width - (small ? 1 : 2.2)), { x, y, u } = line.spot(s, o);
      if (![0, 0.6, -0.6].every((a) => clear(s + a, o)) || walked(x, y, 0.6) || marked(x, y, 0.5)) continue;
      if (small) paint.slab(x, y, u, 0.34, 0.34, PAINT.cap, true); else if (r > 0.5) paint.slab(x, y, u, 1.16, 0.62, PAINT.box, true); else paint.slab(x, y, u, 0.76, 0.76, PAINT.lid, true);
    }
    if (words && line.long > 46 && width > 4.6) for (const [from, sign] of [[14 + luck() * 8, 1], [line.long - 14 - luck() * 8, -1]]) { // 골목에 들어서는 차에게 보이는 글자
      const what = SAID[Math.floor(luck() * 4) % 3], o = width > 6.4 ? (width / 4) * sign : 0, { x, y, u } = line.spot(from, o), v = [u[0] * sign, u[1] * sign], wide = what === "30" ? 1.25 : 1.7, long = 3;
      if (luck() < 0.35 || meets(x, y, pts, 2.5) || walked(x, y, 3) || marked(x, y, 1.2) || ![-1.6, 0, 1.6].every((a) => [-0.9, 0.9].every((b) => clear(from + a, o + b)))) continue;
      const at = (s, b) => [x + v[0] * s + v[1] * b, y + v[1] * s - v[0] * b];
      paint.add([at(-long / 2, wide / 2), at(long / 2, wide / 2), at(long / 2, -wide / 2), at(-long / 2, -wide / 2)], (px, py) => words.spot(what, ((px - x) * v[1] - (py - y) * v[0]) / wide + 0.5, 0.5 - ((px - x) * v[0] + (py - y) * v[1]) / long), PAINT.word, true);
    }
  }
  while (rows.length > MOST) { const last = rows.pop(), k = Math.floor(luck() * (rows.length + 1)); if (k < rows.length) rows[k] = last; } // 너무 많으면 고르게 솎는다
  for (const p of porches) keep(p, 0.95);
  const bits = strew(shape.around, plans, poles, { fits, claim, reach, high, seed: Math.abs(Math.round(spot[0] * 5 + spot[1] * 3)) });
  return { rows: Float32Array.from(rows.flat()), bits: Float32Array.from(bits.flatMap(([x, y, ...more]) => [x + spot[0], y + spot[1], ...more])), sheet: paint.sheet() };
}
