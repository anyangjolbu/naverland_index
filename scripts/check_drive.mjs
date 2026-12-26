// 게임의 실제 운전 물리(tour-wheel.js의 slide)로 서울의 길을 달려 보고, 박히거나 떨어지거나 튀는 곳을 찾는다. 화면은 없다.
//   node scripts/check_drive.mjs [--jobs 4] [--box -1500,-500,2500,3000] [--all] [--more 20] [--dir web_mobile/assets/tour/t/n] [--save 자리.json]
// 올림픽대로와 강변북로 같은 빠른 길 모두와, 그 밖의 다리와 고가를 달린다. --box는 구역 0,0에서 잰 네모(m) 안의 길만, --all은 큰길까지 모두 본다.
// 길마다 모든 차로를 빠르게, 양 끝 차로를 느리게, 그리고 난간에 붙어서, 차로를 넘나들며 달린다. 진출입로는 본선에서 나가고 본선으로 들어가는 데까지 이어 달린다.
// 세는 것: 벽에 닿음, 막힘(턱이나 건물), 떨어짐, 튐(1m 사이에 길이 4도 넘게 꺾임), 길을 벗어남, 판에서 빠짐. 배포하기 전에 돌려 본다.
import { readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { ROOT, SIDE, world } from "./drive_world.mjs";

const option = (name, other) => { const at = process.argv.indexOf(`--${name}`); return at < 0 ? other : process.argv[at + 1]; }, flag = (name) => process.argv.includes(`--${name}`);
const FAST = new Set(["motorway", "trunk", "motorway_link", "trunk_link"]), BIG = new Set(["primary", "secondary", "tertiary", "primary_link", "secondary_link", "tertiary_link"]);
const DT = 1 / 60, LONG = 1500, LEAD = 90, KIND = 9; // 화면 한 장, 한 번에 달리는 길이(m), 앞뒤로 덧붙이는 길이(m), 아벤타도르
const hold = (v, a, b) => Math.min(b, Math.max(a, v));

// ── 길 ──────────────────────────────────────────────────────

// 조각들의 길을 토막으로 모은다: {pts, half, lanes(-면 양방향), high(판이면 높이), fast}
function gather(piece, names) {
  const out = [];
  for (const name of names) {
    const p = piece(...name.split("_").map(Number));
    if (!p) continue;
    const move = (pts) => pts.map(([x, y]) => [x + p.x, y + p.y]);
    for (const d of p.shape.decks) if (d.kind === 0 && d.lanes !== 0) out.push({ pts: move(d.pts), high: d.high, half: d.half, lanes: d.lanes ?? -2, deck: true });
    for (const t of p.shape.tunnels) if (t.car && t.dug) out.push({ pts: move(t.pts), high: t.floor, half: t.half, lanes: t.marks.some(([, yellow], i) => yellow && i) ? -2 : t.marks.length - 1, deck: true });
    const low = [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => { const q = piece(p.i + a, p.j + b); return q ? q.shape.decks.filter((d) => d.low).map((d) => d.pts.map(([x, y]) => [x + q.x - p.x, y + q.y - p.y])) : []; }));
    const over = ([x, y], ux, uy) => low.some((pts) => pts.some((a, i) => { // 매끈한 판을 깐 길은 판으로 이미 셌다
      const b = pts[i + 1]; if (!b) return false;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = Math.min(l, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l));
      return Math.hypot(x - a[0] - ((b[0] - a[0]) * s) / l, y - a[1] - ((b[1] - a[1]) * s) / l) < 4.5 && Math.abs(((b[0] - a[0]) * ux + (b[1] - a[1]) * uy) / l) > 0.75;
    }));
    for (const r of p.shape.roads) if (r.level === 0 && !r.avenue && (FAST.has(r.kind) || BIG.has(r.kind))) {
      const pts = move(r.pts), row = { half: r.width / 2, lanes: r.oneway ? Math.max(1, r.lanes) : -2 * Math.max(1, r.lanes), fast: FAST.has(r.kind), deck: false }; let run = [];
      const end = () => { if (run.length > 1) out.push({ ...row, pts: run }); run = []; };
      r.pts.slice(1).forEach((q, k) => { // 판이 깔린 토막에서 끊는다
        const o = r.pts[k], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
        if (row.fast && over([(o[0] + q[0]) / 2, (o[1] + q[1]) / 2], (q[0] - o[0]) / l, (q[1] - o[1]) / l)) end(); else run.push(...(run.length ? [pts[k + 1]] : [pts[k], pts[k + 1]]));
      });
      end();
    }
    for (const f of p.shape.flyovers) out.push({ pts: move(f.pts.map(([x, y]) => [x, y])), half: f.half, lanes: -4, deck: true, fly: true });
  }
  return out.flatMap((s) => {
    const pts = s.pts.filter((q, i) => !i || Math.hypot(q[0] - s.pts[i - 1][0], q[1] - s.pts[i - 1][1]) > 0.02);
    return pts.length < 2 ? [] : [{ ...s, pts, long: pts.slice(1).reduce((sum, q, i) => sum + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0) }];
  });
}

const heading = (pts, end) => { // 끝에서 8m쯤의 방향
  const list = end ? [...pts].reverse() : pts;
  let k = 1;
  while (k < list.length - 1 && Math.hypot(list[k][0] - list[0][0], list[k][1] - list[0][1]) < 8) k++;
  const x = list[k][0] - list[0][0], y = list[k][1] - list[0][1], l = Math.hypot(x, y) || 1;
  return end ? [-x / l, -y / l] : [x / l, y / l];
};

// 토막을 달리는 방향으로 이어 긴 길로 만든다. 이미 쓴 토막에서 시작하거나 끝나는 길에는 앞뒤로 조금씩 덧붙인다
function chain(parts, all) {
  const runs = parts.flatMap((s) => [s, ...(s.lanes < 0 ? [{ ...s, pts: [...s.pts].reverse(), high: s.high && [...s.high].reverse() }] : [])]).map((s, id) => ({ ...s, id, into: heading(s.pts, false), out: heading(s.pts, true) }));
  const cells = new Map(), spot = ([x, y]) => `${Math.round(x / 3)},${Math.round(y / 3)}`, put = (map, p, s) => { const k = spot(p); if (map.has(k)) map.get(k).push(s); else map.set(k, [s]); };
  const starts = cells, ends = new Map();
  for (const s of runs) { put(starts, s.pts[0], s); put(ends, s.pts.at(-1), s); }
  const next = (map, p, dir, pick, s, key) => { // p에서 이어지는 토막
    let best = null, most = 0.86;
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const t of map.get(`${Math.round(p[0] / 3) + u},${Math.round(p[1] / 3) + v}`) || []) {
      const q = key === "into" ? t.pts[0] : t.pts.at(-1), off = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (off > 2 || t === s) continue;
      const dot = t[key][0] * dir[0] + t[key][1] * dir[1] + (pick.has(t.id) ? -0.05 : 0) - off * 0.01 + (t.lanes > 0 === s.lanes > 0 ? 0.02 : 0);
      if (dot > most) { most = dot; best = t; }
    }
    return best;
  };
  const used = new Set(), out = [];
  for (const first of runs.sort((a, b) => Math.abs(b.lanes) - Math.abs(a.lanes) || b.long - a.long)) {
    if (used.has(first.id) || !(first.deck || first.fast || all)) continue;
    const list = [first];
    used.add(first.id);
    for (const front of [true, false]) for (let extra = 0; ;) {
      const s = front ? list.at(-1) : list[0], t = front ? next(starts, s.pts.at(-1), s.out, used, s, "into") : next(ends, s.pts[0], s.into, used, s, "out");
      if (!t || list.includes(t) || extra > LEAD) break;
      if (used.has(t.id) || !(t.deck || t.fast || all)) extra += t.long; else { used.add(t.id); extra = 0; }
      if (front) list.push(t); else list.unshift(t);
    }
    out.push(list);
  }
  // 한 줄로 편다: 자리 [x, y, 판의 높이나 null, 반폭, 차로 수]를 2m마다
  return out.flatMap((list) => {
    const row = [];
    for (const s of list) s.pts.forEach((p, i) => { if (!row.length || Math.hypot(p[0] - row.at(-1)[0], p[1] - row.at(-1)[1]) > 0.3) row.push([p[0], p[1], s.deck && s.high ? s.high[i] : null, s.half, s.lanes, s.deck]); });
    const fine = [];
    for (let i = 0; i < row.length - 1; i++) {
      const [a, b] = [row[i], row[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2));
      for (let k = 0; k < n; k++) { const t = k / n; fine.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] === null || b[2] === null ? null : a[2] + (b[2] - a[2]) * t, a[3], a[4], a[5]]); }
    }
    if (row.length) fine.push(row.at(-1));
    const step = Math.round(LONG / 2), chunks = [];
    for (let from = 0; from < fine.length - 10; from += step) chunks.push(fine.slice(Math.max(0, from - 45), from + step + 45));
    return chunks;
  });
}

// ── 달리기 ──────────────────────────────────────────────────

// 길 위의 달릴 줄: lane(-1~1)은 왼쪽 끝에서 오른쪽 끝까지. 양방향 길에서는 가운데 줄의 오른쪽만 쓴다. weave면 그 사이를 오간다
function track(road, lane, weave, wide) {
  const slim = road.map(([, , , half], i) => { let a = half, long = 0; for (let j = i + 1; j < road.length && long < 60; j++) { long += Math.hypot(road[j][0] - road[j - 1][0], road[j][1] - road[j - 1][1]); a = Math.min(a, road[j][3] + long / 20); } return a; }); // 좁은 길로 바뀌기 전에 천천히 비켜선다
  road = road.map(([x, y, h, , ...more], i) => { let half = slim[i]; for (let j = Math.max(0, i - 6); j < i; j++) half = Math.min(half, road[j][3]); return [x, y, h, half, ...more]; });
  const n = road.length, dir = road.map((_, i) => { const a = road[Math.max(0, i - 2)], b = road[Math.min(n - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const turn = (i) => { const a = dir[Math.max(0, i - 3)], b = dir[Math.min(n - 1, i + 3)]; return Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) / Math.max(1, Math.hypot(road[Math.min(n - 1, i + 3)][0] - road[Math.max(0, i - 3)][0], road[Math.min(n - 1, i + 3)][1] - road[Math.max(0, i - 3)][1])); }; // 굽은 길에서는 차의 모서리가 바깥으로 나간다
  let off = road.map(([, , , half, lanes], i) => {
    const f = weave ? Math.sin((i * 2 * Math.PI * 2) / weave) * 0.85 : lane, edge = Math.max(0, half - 0.12 - wide / 2 - 0.35 - Math.min(0.6, 5 * turn(i))), low = lanes > 0 ? -edge : Math.min(edge, wide / 2 + 0.3);
    return low + ((edge - low) * (f + 1)) / 2;
  });
  for (let turn = 0; turn < 3; turn++) off = off.map((v, i) => { let sum = 0, k = 0; for (let j = Math.max(0, i - 5); j <= Math.min(n - 1, i + 5); j++) { sum += off[j]; k++; } return sum / k; }); // 폭이 바뀌는 자리에서는 천천히 옮긴다
  // 좁아지기 전에 미리 비켜선다
  const most = road.map(([, , , half]) => Math.max(0, half - 0.12 - wide / 2 - 0.3));
  for (let i = 0; i < n; i++) off[i] = hold(off[i], -most[i], most[i]);
  for (let i = n - 2; i >= 0; i--) off[i] = hold(off[i], off[i + 1] - 0.14, off[i + 1] + 0.14);
  for (let i = 1; i < n; i++) off[i] = hold(off[i], off[i - 1] - 0.14, off[i - 1] + 0.14);
  let line = road.map(([x, y], i) => [x + dir[i][1] * off[i], y - dir[i][0] * off[i]]);
  for (let turn = 0; turn < 2; turn++) line = line.map((p, i) => (i && i < n - 1 ? [(line[i - 1][0] + 2 * p[0] + line[i + 1][0]) / 4, (line[i - 1][1] + 2 * p[1] + line[i + 1][1]) / 4] : p));
  return line;
}

async function drive({ dir, roads }) {
  const { piece, stand, wheelOn, what, RIDES } = await world(dir, 90), { SHAPE } = await import(new URL((await import("node:fs")).readFileSync(new URL("tour-wheel.js", ROOT), "utf8").match(/\.\/(tour-drive\.js\?v=\w+)/)[1], ROOT));
  const { grip, lock: turn, top } = RIDES[KIND], body = SHAPE[KIND], stands = new Map();
  const at = (x, y) => {
    const i = Math.floor(x / SIDE) + 1, j = Math.floor(y / SIDE) + 1, key = `${i}_${j}`;
    if (!stands.has(key)) {
      if (!piece(i, j)) return null; // 자료가 끝나는 곳
      const s = stand(i, j), box = { hits: [] };
      s.wheel = wheelOn(s.footing);
      const { bounce, ride } = s.wheel;
      s.wheel.bounce = function (...a) { const v = bounce.apply(this, a); if (v > 0.25) box.hits.push(v); return v; };
      s.wheel.ride = function (...a) { const ok = ride.apply(this, a); if (!ok) box.shut = true; return ok; };
      Object.assign(s, { box, x: i * SIDE - SIDE / 2, y: j * SIDE - SIDE / 2, key });
      stands.set(key, s);
      if (stands.size > 14) stands.delete(stands.keys().next().value);
    }
    return stands.get(key);
  };
  const go = (road, lane, weave, speed, note) => {
    const line = track(road, lane, weave, body.wide), n = line.length, high = road.map((r) => r[2]);
    // 굽은 데에서는 접지력이 버티는 만큼만 달린다
    const most = line.map((p, i) => { const a = line[Math.max(0, i - 4)], b = line[Math.min(n - 1, i + 4)], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v); if (lu < 0.5 || lv < 0.5) return speed; const bend = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) / ((lu + lv) / 2); return Math.min(speed, Math.sqrt((grip * 0.6) / Math.max(bend, 1e-5))); });
    for (let i = n - 2; i >= 0; i--) most[i] = Math.min(most[i], Math.sqrt(most[i + 1] ** 2 + 2 * 6 * 2));
    let k = 2, car = null, here = null, long = 0, last = null, kink = null, quiet = 0;
    const put = (i) => { // i번째 자리에 세우고 달리던 빠르기로 놓는다
      const [x, y] = line[i], [u, v] = [line[Math.min(n - 1, i + 2)][0] - line[i - 2][0], line[Math.min(n - 1, i + 2)][1] - line[i - 2][1]], l = Math.hypot(u, v) || 1;
      here = at(x, y);
      if (!here) return false;
      let h = high[i];
      if (h === null) { const g = here.footing.ground.at(x - here.x, y - here.y); h = here.footing.floor(x - here.x, y - here.y, g + 0.3).h; }
      else { let best = null; here.footing.spans.over(x - here.x, y - here.y, (t, d) => { if (d.kind === 0 && (best === null || Math.abs(t - h) < Math.abs(best - h))) best = t; }); for (const t of here.footing.tunnels) { const f = here.footing.under(t, x - here.x, y - here.y); if (f !== null && (best === null || Math.abs(f - h) < Math.abs(best - h))) best = f; } h = best ?? h; }
      const kick = most[i];
      car = { kind: KIND, x: x - here.x, y: y - here.y, ux: u / l, uy: v / l, h, go: kick, slip: 0, spin: 0, bend: 0, nose: 0, tilt: 0, lean: 0, sway: 0, brake: 0, fixed: 0, fall: 0, axle: null, harm: 0, rolled: 0, dents: [], open: [0, 0] };
      last = kink = null; quiet = 12; k = i;
      here.box.hits.length = 0; here.box.shut = false;
      return true;
    };
    if (!put(2) && !put(Math.min(n - 5, 24))) return long;
    let lost = 0;
    for (let frame = 0; frame < 60 * 400 && k < n - 4; frame++) {
      // 달린 데까지의 자리와, 앞의 볼 자리
      const gx = car.x + here.x, gy = car.y + here.y;
      while (k < n - 2 && (line[k + 1][0] - gx) * (line[k + 1][0] - line[k][0]) + (line[k + 1][1] - gy) * (line[k + 1][1] - line[k][1]) < 0) k++;
      const v = Math.max(2, car.go), see = hold(v * 0.38, 5, 26);
      let m = k, run = Math.hypot(line[k + 1][0] - gx, line[k + 1][1] - gy);
      while (m < n - 2 && run < see) { m++; run += Math.hypot(line[m + 1][0] - line[m][0], line[m + 1][1] - line[m][1]); }
      const [tx, ty] = line[Math.min(n - 1, m + 1)], rx = gx + car.ux * body.rear, ry = gy + car.uy * body.rear, dx = tx - rx, dy = ty - ry, d = Math.hypot(dx, dy) || 1, side = (dx * car.uy - dy * car.ux) / d; // 오른쪽이 +
      const want = Math.atan((2 * side * body.base) / d), lock = Math.min(turn, Math.atan((body.base * grip) / Math.max(1, car.go * car.go))), pace = most[k], act = { gas: 0, brake: 0, steer: hold(want / lock, -1, 1), park: false };
      if (car.go < pace - 0.3) act.gas = hold((pace - car.go) * 0.5, 0.25, 1); else if (car.go > pace + 0.5) act.brake = hold((car.go - pace) * 0.25, 0.1, 1); else act.gas = 0.22;
      const was = car.go, before = car.h;
      here.wheel.tour.time += DT;
      here.wheel.slide(car, DT, act);
      long += Math.abs(car.go) * DT;
      const x = car.x + here.x, y = car.y + here.y, off = Math.abs((x - line[k][0]) * (line[k + 1][1] - line[k][1]) - (y - line[k][1]) * (line[k + 1][0] - line[k][0])) / (Math.hypot(line[k + 1][0] - line[k][0], line[k + 1][1] - line[k][1]) || 1);
      let bad = "", wall = null;
      const hit = Math.max(0, ...here.box.hits), slope = car.go > 1 ? (car.h - before) / (car.go * DT) : null;
      if (here.box.shut) bad = "막힘"; else if (hit > 0.25) { what.last = null; bad = `벽(${what(here.footing, car)})`; const w = what.last; wall = w && [w.ax + here.x, w.ay + here.y, w.bx + here.x, w.by + here.y, w.low, w.high, w.thick, w.rail].map((v) => (typeof v === "number" ? +v.toFixed(2) : v)); }
      else if (car.fall > 2.5) bad = "떨어짐";
      else if (off > 3) bad = "벗어남";
      else if (high[k] !== null && high[k + 1] !== null && Math.abs(car.h - high[k]) > 1.6 && here.footing.spans.road(car.x, car.y, car.ux, car.uy) !== null) { if (++lost > 6) bad = "판에서 빠짐"; } else lost = 0;
      // 튐: 차 높이의 기울기가 갑자기 바뀐다. 바퀴가 디딘 높이로 잰다
      if (!bad && car.axle && quiet <= 0) {
        const pitch = (car.axle[0] - car.axle[1]) / body.base;
        if (last !== null && frame % 3 === 0) { const go_ = car.go * DT * 3; if (Math.abs(pitch - last) > 0.075 + go_ * 0.012) kink = Math.abs(pitch - last); last = pitch; } else if (last === null) last = pitch;
        if (kink) { note("튐", x, y, car.h, car.go, lane, kink); kink = null; quiet = 20; last = null; }
      }
      quiet--;
      here.box.hits.length = 0; here.box.shut = false;
      if (bad) { note(bad, x, y, car.h, was, lane, hit, { off: +off.toFixed(2), half: road[k][3], lanes: road[k][4], high: high[k], wall }); lost = 0; const next = k + 8; if (next >= n - 6 || !put(next)) break; continue; }
      const i = Math.floor(x / SIDE) + 1, j = Math.floor(y / SIDE) + 1; // 다음 조각의 발판으로 옮겨 탄다. 금 언저리에서 왔다 갔다 하지 않게 5m를 더 간다
      if (`${i}_${j}` !== here.key && Math.max(Math.abs(car.x), Math.abs(car.y)) > SIDE / 2 + 5) { const s = at(x, y); if (!s) break; car.x = x - s.x; car.y = y - s.y; here = s; }
    }
    return long;
  };
  for (const { road, id } of roads) {
    const found = [], count = Math.max(...road.map((r) => (r[4] > 0 ? r[4] : Math.ceil(-r[4] / 2)))), spread = count > 1 ? Array.from({ length: count }, (_, k) => -0.8 + (1.6 * k) / (count - 1)) : [0];
    let long = 0;
    const plans = [...spread.map((f) => [f, 0, top / 3.6]), ...[spread[0], spread.at(-1)].map((f) => [f, 0, 11]), [-1, 0, 24], [1, 0, 24], [0, 150, 26], [0, 260, 45]];
    for (const [f, weave, speed] of plans) long += go(road, f, weave, speed, (cause, x, y, h, v, lane, more, info) => found.push([cause, x, y, h, v, weave ? 9 : lane, more, info]));
    parentPort.postMessage({ id, long, found });
  }
}

if (isMainThread) {
  const dir = option("dir", fileURLToPath(new URL("tour/t/n", ROOT))), jobs = Number(option("jobs", Math.min(4, availableParallelism()))), more = Number(option("more", 15)), area = option("box", "").split(",").map(Number), started = Date.now();
  const names = readdirSync(dir).filter((f) => f.endsWith(".br")).map((f) => f.split(".")[0]).filter((n) => { if (area.length < 4) return true; const [i, j] = n.split("_").map(Number); return i * SIDE > area[0] && i * SIDE - SIDE < area[2] && j * SIDE > area[1] && j * SIDE - SIDE < area[3]; });
  const { piece } = await world(dir, 2), roads = chain(gather(piece, names), flag("all")).filter((r) => r.length > 12).map((road, id) => ({ road, id }));
  roads.sort((a, b) => { const c = ({ road }) => [Math.floor(road[0][0] / 1600), road[0][1]], [p, q] = c(a), [r, s] = c(b); return p - r || q - s; });
  const share = Math.max(1, Math.min(6, Math.ceil(roads.length / jobs / 8))), queue = [], hits = [], km = roads.reduce((s, { road }) => s + road.length * 2, 0) / 1000;
  for (let i = 0; i < roads.length; i += share) queue.push(roads.slice(i, i + share));
  console.log(`길 ${roads.length}토막 ${km.toFixed(0)}km, ${((Date.now() - started) / 1000).toFixed(0)}초`);
  let long = 0, done = 0, told = Date.now();
  const size = Math.ceil(queue.length / jobs);
  await Promise.all(Array.from({ length: jobs }, (_, k) => new Promise((end, fail) => {
    const mine = queue.slice(k * size, (k + 1) * size).flat();
    if (!mine.length) { end(); return; }
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { dir, roads: mine }, resourceLimits: { maxOldGenerationSizeMb: 3000 } });
    worker.on("message", (m) => { long += m.long; done++; hits.push(...m.found); if (Date.now() - told > 20000) { told = Date.now(); console.log(`  ${done}/${roads.length}, ${hits.length}번`); } });
    worker.on("error", fail);
    worker.on("exit", end);
  })));
  // 같은 까닭으로 12m 안에서 일어난 것은 한 곳으로 센다
  const spots = [];
  for (const h of hits.sort((a, b) => b[6] - a[6])) { const same = spots.find((s) => s.cause === h[0] && Math.hypot(s.x - h[1], s.y - h[2]) < 12 && Math.abs(s.h - h[3]) < 3); if (same) { same.times++; same.lanes.add(h[5]); } else spots.push({ cause: h[0], x: h[1], y: h[2], h: h[3], v: h[4], more: h[6], info: h[7], times: 1, lanes: new Set([h[5]]) }); }
  console.log(`달린 거리 ${(long / 1000).toFixed(0)}km, 나쁜 자리 ${spots.length}곳, ${((Date.now() - started) / 1000).toFixed(0)}초`);
  for (const [cause, list] of [...Map.groupBy(spots, (s) => s.cause)].sort((a, b) => b[1].length - a[1].length)) console.log(`  ${cause} ${list.length}곳: ${list.sort((a, b) => b.times - a.times).slice(0, more).map((s) => `(${s.x.toFixed(0)},${s.y.toFixed(0)} 높이 ${s.h.toFixed(1)}, ${(s.v * 3.6).toFixed(0)}km/h, ${s.times}번)`).join(" ")}`);
  if (option("save", "")) writeFileSync(option("save", ""), JSON.stringify(spots.map((s) => ({ ...s, lanes: [...s.lanes] }))));
  process.exitCode = spots.length ? 1 : 0;
} else await drive(workerData);
