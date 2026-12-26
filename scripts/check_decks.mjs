// 서울의 모든 다리와 고가를 차로 달려 보고, 그 위에서 무엇에 부딪히는지 센다. 화면 없이 앱의 코드(tour-walk.js, tour-wheel.js, tour-span.js)를 그대로 쓴다.
//   node scripts/check_decks.mjs [--jobs 4] [--only 3_5,4_5] [--more 20] [--dir web_mobile/assets/tour/t/n]
// --paths를 붙이면 다리 대신 물가의 자전거길을 타 보고, 1m마다 앞뒤로 꺾이는 각과 옆으로 기우는 각을 잰다.
// 조각마다 제 판을 가운데 줄과 차로마다 1m씩 앞뒤로 달린다. 둘레 여덟 조각의 벽과 판도 앱에서처럼 함께 세운다.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { brotliDecompressSync } from "node:zlib";

const ROOT = new URL("../web_mobile/assets/", import.meta.url), option = (name, other) => { const at = process.argv.indexOf(`--${name}`); return at < 0 ? other : process.argv[at + 1]; };
const SIDE = 400, NEAR = 34; // 조각의 변, 옆 조각의 것을 이만큼(m)까지 함께 본다

async function drive({ dir, names, paths }) {
  const tag = readFileSync(new URL("tour-maker.js", ROOT), "utf8"), from = (file) => import(new URL(tag.match(new RegExp(`\\./(${file}\\?v=\\w+)`))[1], ROOT)); // 앱이 부르는 것과 같은 이름으로 불러야 한 벌만 실린다
  const [{ Footing, reach }, span, { shapes }, { groundOf, firmGround }, { Flyover }, { sitesIn }] = await Promise.all(["tour-walk.js", "tour-span.js", "tour-paint.js", "tour-land.js", "tour-fly.js", "tour-sites.js"].map(from));
  const { Wheel } = await import(new URL(readFileSync(new URL("tour.js", ROOT), "utf8").match(/\.\/(tour-wheel\.js\?v=\w+)/)[1], ROOT)), { Spans } = span;
  class Ledger extends Footing { wall(a, b, low, high, thick = 0, thin = false, top = high, rail = false) { (this.rows ||= []).push([a, b, low, high, thick, thin, top, rail]); } }
  const BLANK = { blocks: [], bridges: [], floats: [], footbridges: [], rails: [], pools: [], tunnels: [] }, BARE = { bands: [], isles: [], flyovers: [] };

  const kept = new Map(), piece = (i, j) => {
    const key = `${i}_${j}`;
    if (kept.has(key)) { const p = kept.get(key); kept.delete(key); kept.set(key, p); return p; }
    const file = `${dir}/${key}.json.br`;
    let p = null;
    if (existsSync(file)) {
      const model = JSON.parse(brotliDecompressSync(readFileSync(file))), shape = shapes({ ...BLANK, ...model, blocks: [], bridges: [], street: { ...BARE, ...model.street }, fountain: [], yard: null }), { side, size, unit, heights } = model.ground;
      const ground = groundOf({ ground: { side, sizes: [size], units: [unit], heights: [heights] } }, true), px = i * SIDE - SIDE / 2, py = j * SIDE - SIDE / 2, sites = sitesIn(px, py, SIDE / 2);
      Object.assign(ground, { sink: () => 0, foot: ground.at, kindAt: () => 1 });
      shape.around = shape.around.filter(({ ring }) => !sites.gone(ring, px, py));
      shape.flyovers = shape.street.flyovers.map((f) => new Flyover(f, ground));
      shape.spans = shape.decks.length ? new Spans(shape.decks, ground) : null;
      const before = { trees: shape.trees.length / 3, lamps: shape.street.lamps.length };
      span.clearUnder?.(shape, ground);
      const rows = [], part = (more) => { const own = { ...shape, around: [], areas: [], water: [], pools: [], rails: [], tunnels: [], floats: [], footbridges: [], trees: [], flyovers: [], spans: null, ...more }; const made = new Ledger(own, ground); rows.push(...(made.rows || [])); return made; };
      part({ spans: shape.spans, flyovers: shape.flyovers });
      const solids = part({ around: shape.around }).solids;
      part({ trees: shape.trees });
      part({ water: shape.water, pools: shape.pools });
      part({ tunnels: shape.tunnels });
      part({ areas: shape.areas });
      const post = (x, y, thick, tall) => rows.push([[x, y], [x, y], -99, 99, thick, true, ground.at(x, y) + tall]);
      for (const { x, y, tall } of shape.street.lamps) post(x, y, 0.13, tall);
      for (const { x, y } of [...shape.street.masts, ...shape.street.boards]) post(x, y, 0.2, 7);
      for (const { x, y } of shape.street.posts) post(x, y, 0.1, 3.4);
      for (const pts of shape.street.fences) pts.slice(1).forEach((q, k) => rows.push([pts[k], q, ground.at(...q) - 1, ground.at(...q) + 0.9, 0.05, true]));
      p = { i, j, shape, ground, rows, solids, before };
    }
    kept.set(key, p);
    if (kept.size > 60) kept.delete(kept.keys().next().value);
    return p;
  };

  // 조각의 자전거길을 자전거의 높이로 달린다. 물가에서 60m 안만 본다
  const ride = (me, i, j) => {
    const { shape, ground } = me, footing = new Footing({ ...BLANK, around: [], areas: [], water: [], trees: [], flyovers: [], spans: shape.spans }, ground), found = [], shores = [...shape.water, ...shape.pools].flat(), spots = new Set();
    let long = 0;
    for (const ring of shores) ring.forEach((a, k) => { const b = ring[(k + 1) % ring.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 15) || 1; for (let s = 0; s <= n; s++) for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) spots.add((Math.floor((a[0] + ((b[0] - a[0]) * s) / n) / 30) + u) * 999 + Math.floor((a[1] + ((b[1] - a[1]) * s) / n) / 30) + v); });
    for (const { kind, level, pts } of shape.roads) if (kind === "cycleway" && level === 0) {
      let h = null, last = null, before = null;
      for (let k = 0; k < pts.length - 1; k++) {
        const [ax, ay] = pts[k], [bx, by] = pts[k + 1], l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l;
        for (let s = 0; s < l; s += 1) {
          const x = ax + ux * s, y = ay + uy * s;
          if (Math.max(Math.abs(x), Math.abs(y)) > 198 || !spots.has(Math.floor(x / 30) * 999 + Math.floor(y / 30))) { h = last = before = null; continue; }
          const near = footing.spans ? footing.base(x, y) : ground.at(x, y), top = (px, py) => footing.floor(px, py, (h ?? near) + 0.4).h, now = top(x, y), tilt = Math.abs(top(x + uy * 0.8, y - ux * 0.8) - top(x - uy * 0.8, y + ux * 0.8)) / 1.6;
          long++;
          const slope = last === null ? null : now - last, bend = slope === null || before === null ? 0 : Math.abs(slope - before);
          found.push([Math.atan(bend) * 57.3, Math.atan(tilt) * 57.3, slope === null ? 0 : Math.abs(slope) * 100, Math.round(x + i * SIDE - SIDE / 2), Math.round(y + j * SIDE - SIDE / 2)]);
          before = slope; last = h = now;
        }
      }
    }
    return { long: long * 2, found };
  };

  const move = (ring, dx, dy) => ring.map(([x, y]) => [x + dx, y + dy]);
  for (const name of names) {
    const [i, j] = name.split("_").map(Number), me = piece(i, j), roads = me?.shape.decks.filter((d) => d.kind === 0) || [], found = [];
    let long = 0;
    if (paths) { parentPort.postMessage({ name, ...(me ? ride(me, i, j) : { long: 0, found: [] }), trees: [0, 0], lamps: [0, 0] }); continue; }
    if (roads.length || me?.shape.flyovers.length) {
      const all = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => piece(i + a, j + b))).filter(Boolean), at = (x, y) => { const p = piece(i + Math.floor((x + SIDE / 2) / SIDE), j + Math.floor((y + SIDE / 2) / SIDE)) || me; return p.ground.at(x - (p.i - i) * SIDE, y - (p.j - j) * SIDE); };
      const ground = { at, foot: at, kindAt: () => 1, sink: () => 0 }, footing = new Footing({ ...BLANK, around: [], areas: [], water: [], trees: [], flyovers: [], spans: null }, ground), most = SIDE / 2 + NEAR;
      footing.beyond = () => false;
      footing.spans = new Spans(all.flatMap((p) => p.shape.decks.map((d) => ({ ...d, pts: move(d.pts, (p.i - i) * SIDE, (p.j - j) * SIDE) }))), ground, 1e9);
      footing.flyovers = me.shape.flyovers;
      for (const p of all) {
        const dx = (p.i - i) * SIDE, dy = (p.j - j) * SIDE;
        for (const [a, b, low, high, thick, thin, top, rail] of p.rows) {
          const q = [a[0] + dx, a[1] + dy], r = [b[0] + dx, b[1] + dy];
          if (Math.min(q[0], r[0]) > most || Math.max(q[0], r[0]) < -most || Math.min(q[1], r[1]) > most || Math.max(q[1], r[1]) < -most) continue;
          const cells = footing.cells.size;
          footing.wall(q, r, low, high, thick, thin, top, rail);
          void cells;
        }
        for (const { ring } of p.solids) { const moved = move(ring, dx, dy); footing.solids.push({ ring: moved, box: moved.reduce((s, [x, y]) => [Math.min(s[0], x), Math.min(s[1], y), Math.max(s[2], x), Math.max(s[3], y)], [1e9, 1e9, -1e9, -1e9]) }); }
      }
      for (const [spot, walls] of footing.cells) { const v = ((spot % 10007) + 10007) % 10007, y = (v > 5000 ? v - 10007 : v) * 8 + 4, x = Math.round((spot - (y - 4) / 8) / 10007) * 8 + 4; if (Math.max(Math.abs(x), Math.abs(y)) > SIDE / 2 - 24) footing.cells.set(spot, footing.sift(walls)); }
      const wheel = Object.assign(Object.create(Wheel.prototype), { tour: { footing, me: {}, fight: { sound: { play() {} } }, cars: { hurt() {} } }, car: null, say() {}, knock() {} });
      const what = (car) => { // 무엇에 닿았는지
        let best = 9, name = "벽";
        for (const w of footing.near(car.x, car.y)) { if (car.h + 0.4 > w.high || car.h + 1.5 < w.low || w.high < -6 || footing.below(w, car.h)) continue; const [d] = reach(w, car.x, car.y); if (d - w.thick < best) { best = d - w.thick; name = w.thin && w.ax === w.bx && w.ay === w.by ? "나무나 기둥" : w.high > 900 ? "건물" : w.rail ? "난간" : "다른 벽"; } }
        return name;
      };
      const lines = roads.map((d) => ({ half: d.half, pts: d.pts })).concat(me.shape.flyovers.map((f) => ({ half: f.half, pts: f.pts, fly: f })));
      for (const { half, pts, fly } of lines) for (const back of [false, true]) {
        const way = back ? [...pts].reverse() : pts, room = half - 1.75, lanes = room <= 0 ? [0] : Array.from({ length: Math.max(2, Math.round((room * 2) / 3.2) + 1) }, (_, k, n = Math.max(2, Math.round((room * 2) / 3.2) + 1)) => -room + (2 * room * k) / (n - 1));
        for (const o of lanes) {
          let axle = null, last = -99, s0 = 0;
          for (let k = 0; k < way.length - 1; k++) {
            const [ax, ay] = way[k], [bx, by] = way[k + 1], l = Math.hypot(bx - ax, by - ay);
            if (l < 0.05) continue;
            const ux = (bx - ax) / l, uy = (by - ay) / l;
            for (let s = 0; s < l; s += 1) {
              const x = ax + ux * s + uy * o, y = ay + uy * s - ux * o, on = s0 + s;
              let h = null;
              if (fly) h = fly.deck(x, y); else footing.spans.over(x, y, (t, d, [u, v]) => { if (d.kind === 0 && Math.abs(d.half - half) < 0.06 && Math.abs(u * ux + v * uy) > 0.9 && (h === null || Math.abs(t - (axle?.[1] ?? t)) < Math.abs(h - (axle?.[1] ?? h)))) h = t; }, 0.05);
              if (h === null) continue;
              if (o === lanes[0]) long++;
              const car = { kind: 0, x, y, ux, uy, h, go: 0, slip: 0, spin: 0, bend: 0, nose: 0, tilt: 0, fixed: 1, axle }, note = (cause) => { if (on - last > 6) found.push([cause, Math.round(x + i * SIDE - SIDE / 2), Math.round(y + j * SIDE - SIDE / 2), +h.toFixed(1), +(h - at(x, y)).toFixed(1)]); last = on; };
              wheel.walls(car);
              if (Math.hypot(car.x - x, car.y - y) > 0.1) { note(what({ x, y, h })); axle = null; continue; }
              if (!wheel.ride(car, 0.016)) { const both = [1.4, -1.4].map((s) => [x + ux * s, y + uy * s]); if (!both.some(([a, b]) => footing.ground.at(a, b) > h + 3)) note(both.some(([a, b]) => footing.blocked(a, b)) ? "건물 안" : "턱"); axle = null; continue; } // 산속으로 들어가는 끝은 터널의 어귀라 막혀 있는 것이 맞다
              axle = car.axle;
              if (Math.abs(axle[0] - h) > 1.2 || Math.abs(axle[1] - h) > 1.2) axle = null;
            }
            s0 += l;
          }
        }
      }
    }
    parentPort.postMessage({ name, long, found, trees: me ? [me.before.trees, me.shape.trees.length / 3] : [0, 0], lamps: me ? [me.before.lamps, me.shape.street.lamps.length] : [0, 0] });
  }
}

if (isMainThread) {
  const dir = option("dir", fileURLToPath(new URL("tour/t/n", ROOT))), only = option("only", ""), jobs = Number(option("jobs", Math.min(4, availableParallelism()))), more = Number(option("more", 12)), started = Date.now();
  const names = only ? only.split(",") : readdirSync(dir).filter((f) => f.endsWith(".br")).map((f) => f.split(".")[0]).sort((a, b) => { const [p, q] = a.split("_").map(Number), [r, s] = b.split("_").map(Number); return p - r || q - s; }), share = Math.ceil(names.length / jobs), hits = [], sum = { long: 0, trees: [0, 0], lamps: [0, 0] };
  await Promise.all(Array.from({ length: jobs }, (_, k) => new Promise((done, fail) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { dir, paths: process.argv.includes("--paths"), names: names.slice(k * share, (k + 1) * share) } });
    worker.on("message", ({ name, long, found, trees, lamps }) => { sum.long += long; for (const n of [0, 1]) { sum.trees[n] += trees[n]; sum.lamps[n] += lamps[n]; } for (const f of found) hits.push([name, ...f]); });
    worker.on("error", fail);
    worker.on("exit", done);
  })));
  if (process.argv.includes("--paths")) {
    const at = (k, q) => hits.map((h) => h[k]).sort((a, b) => a - b)[Math.min(hits.length - 1, Math.floor(hits.length * q))]?.toFixed(1), worst = hits.sort((a, b) => b[1] + b[2] - a[1] - a[2]), rough = hits.filter((h) => h[1] > 4 || h[2] > 8);
    console.log(`물가의 자전거길 ${(sum.long / 2000).toFixed(1)}km, ${((Date.now() - started) / 1000).toFixed(0)}초\n  1m마다 꺾이는 각: 보통 ${at(1, 0.5)}도, 열에 하나 ${at(1, 0.9)}도, 백에 하나 ${at(1, 0.99)}도, 가장 심한 곳 ${at(1, 1)}도\n  옆으로 기우는 각: 보통 ${at(2, 0.5)}도, 열에 하나 ${at(2, 0.9)}도, 백에 하나 ${at(2, 0.99)}도, 가장 심한 곳 ${at(2, 1)}도\n  오르막: 열에 하나 ${at(3, 0.9)}%, 백에 하나 ${at(3, 0.99)}%\n  울퉁불퉁한 자리(4도 넘게 꺾이거나 8도 넘게 기우는 1m) ${rough.length}곳:`, worst.slice(0, more).map((h) => `${h[0]}(${h[4]},${h[5]} ${h[1].toFixed(0)}도 ${h[2].toFixed(0)}도)`).join(" "));
    process.exit(0);
  }
  const by = Map.groupBy(hits, (h) => h[1]);
  console.log(`조각 ${names.length}개, 찻길 다리 ${(sum.long / 2000).toFixed(1)}km, 부딪히는 자리 ${hits.length}곳 (나무 ${sum.trees.join(" → ")}, 가로등 ${sum.lamps.join(" → ")}), ${((Date.now() - started) / 1000).toFixed(0)}초`);
  for (const [cause, list] of [...by].sort((a, b) => b[1].length - a[1].length)) console.log(`  ${cause} ${list.length}곳:`, list.slice(0, more).map(([name, , x, y, h, up]) => `${name}(${x},${y} 높이 ${h}, 땅에서 ${up})`).join(" "));
  process.exitCode = hits.length ? 1 : 0;
} else await drive(workerData);
