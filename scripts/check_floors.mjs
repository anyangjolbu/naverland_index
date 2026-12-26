// 이름난 건물의 바닥과 발이 딛는 높이가 맞는지 잰다: 땅보다 높이 깔아 놓고 딛는 곳(deck)으로 적지 않은 돌바닥에서는 신발이 묻힌다.
//   node scripts/check_floors.mjs [--jobs 4] [--only palace,deoksu] [--more 30]
// 앱의 코드(tour-sites.js, tour-mason.js, tour-walk.js)로 건물을 그대로 지어, 1m마다 위를 보는 면이 발보다 얼마나 높은지 본다.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { brotliDecompressSync } from "node:zlib";

const ROOT = new URL("../web_mobile/assets/", import.meta.url), option = (name, other) => { const at = process.argv.indexOf(`--${name}`); return at < 0 ? other : process.argv[at + 1]; };
const SIDE = 400, LOW = 0.03, STEP = 0.75; // 조각의 변, 이만큼은 묻혀도 보이지 않는다, 한 번에 오르는 높이

const load = () => {
  const maker = readFileSync(new URL("tour-maker.js", ROOT), "utf8");
  return Promise.all(["tour-walk.js", "tour-land.js", "tour-sites.js", "tour-mason.js", "tour-pave.js"].map((file) => import(new URL(maker.match(new RegExp(`\\./(${file}\\?v=\\w+)`))[1], ROOT))));
};

async function measure(names) {
  const [{ Footing }, { groundOf }, { shapeOf, sitesIn }, { Mason }, { paveOf, paveAt }] = await load(), rows = [];
  const lands = new Map(), landOf = (i, j) => {
    const key = `${i}_${j}`, file = new URL(`tour/t/n/${key}.json.br`, ROOT);
    if (!lands.has(key)) { const g = existsSync(file) ? JSON.parse(brotliDecompressSync(readFileSync(file))).ground : null; lands.set(key, g && groundOf({ ground: { side: g.side, sizes: [g.size], units: [g.unit], heights: [g.heights] } }, true)); }
    return lands.get(key);
  };
  for (const name of names) {
    const [i, j] = name.split("_").map(Number), px = i * SIDE - SIDE / 2, py = j * SIDE - SIDE / 2, { parts } = sitesIn(px, py, SIDE / 2);
    const at = (x, y) => { const u = Math.max(-1, Math.min(1, Math.floor(x / SIDE + 0.5))), v = Math.max(-1, Math.min(1, Math.floor(y / SIDE + 0.5))), land = landOf(i + u, j + v) || landOf(i, j); return land ? land.at(x - u * SIDE, y - v * SIDE) : 0; }, ground = { at, foot: (x, y, most = 1e9) => made.reduce((h, [, , pave]) => { const v = pave && paveAt(pave, x, y); return v !== null && v <= most ? Math.max(h, v) : h; }, at(x, y)) }, made = [];
    const footing = Object.assign(Object.create(Footing.prototype), { ground, movers: [], cells: new Map(), solids: [], decks: [], flyovers: [], tunnels: [], cuts: [], spans: null });
    for (const part of parts) {
      const m = new Mason(px, py, 0, ground);
      try { (await shapeOf(part))(m); } catch (error) { rows.push({ shape: part.shape, book: part.book, error: String(error) }); continue; }
      for (const { ring } of m.solids) footing.solid(ring, 99);
      for (const [ring, top] of m.decks) footing.deck(ring, top);
      const pave = paveOf([{ pile: m.grand }, { pile: m.stuff, painted: true }], ground, m.decks);
      made.push([part, m, pave && new Map(pave)]);
    }
    const paved = ground.foot, settle = (x, y) => { let h = at(x, y); for (let k = 0; k < 4; k++) { const f = footing.floor(x, y, h).h, done = f - h < 0.01; h = f; if (done) break; } return h; };
    const step = (x, y, u, v) => { let h = settle(x, y), f = null; for (const k of [0.25, 0.5, 0.75, 1]) { f = footing.floor(x + (u - x) * k, y + (v - y) * k, h); if (f.place === "high") return f; h = f.h; } return f; };
    for (const [part, m] of made) {
      const tops = new Map(); // 1m 칸마다 위를 보는 면의 높이들
      for (const { spots, index, used } of [m.grand, m.stuff]) for (let k = 0; k < used; k += 3) {
        const [a, b, c] = [0, 1, 2].map((e) => { const o = index[k + e] * 3; return [spots[o], -spots[o + 2], spots[o + 1]]; }), d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (d < 1e-6) continue; // 아래를 보는 면과 곧은 벽
        const tilt = Math.hypot((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (c[2] - a[2]) * (b[0] - a[0])) / d;
        if (tilt > 0.6) continue;
        for (let x = Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5); x + 0.5 <= Math.max(a[0], b[0], c[0]); x++) for (let y = Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5); y + 0.5 <= Math.max(a[1], b[1], c[1]); y++) {
          const p = x + 0.5, q = y + 0.5, u = ((p - a[0]) * (c[1] - a[1]) - (q - a[1]) * (c[0] - a[0])) / d, v = ((b[0] - a[0]) * (q - a[1]) - (b[1] - a[1]) * (p - a[0])) / d;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const key = x * 100003 + y; (tops.get(key) || tops.set(key, [p, q]).get(key)).push(a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v);
        }
      }
      let sunk = 0, worst = 0, sum = 0, float = 0, ledge = 0, spot = null, cliff = null;
      for (const [p, q, ...high] of tops.values()) {
        if (footing.blocked(p, q, 0.3)) continue;
        for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // 전에는 (깔린 바닥을 모를 때는) 건너가던 옆 칸으로 못 건너가게 된 자리
          if (footing.blocked(p + u, q + v, 0.3) || step(p, q, p + u, q + v).place !== "high") continue;
          ground.foot = at;
          if (step(p, q, p + u, q + v).place !== "high") { ledge++; cliff = [Math.round(p + px), Math.round(q + py), +(paved(p + u, q + v) - paved(p, q)).toFixed(2)]; }
          ground.foot = paved;
        }
        const h = settle(p, q);
        const over = Math.max(...high.filter((z) => z - h < STEP), -1e9) - h;
        if (over > LOW) { sunk++; sum += over; if (over > worst && over < 0.3) { worst = over; spot = [Math.round(p + px), Math.round(q + py)]; } } else if (h - at(p, q) > 0.02 && over < -0.06) float++;
      }
      rows.push({ shape: part.shape, book: part.book, seen: tops.size, sunk, mean: sunk ? sum / sunk : 0, worst, spot, float, ledge, cliff });
    }
  }
  return rows;
}

if (!isMainThread) measure(workerData).then((rows) => parentPort.postMessage(rows));
else {
  const [, , { SITES }] = await load(), only = option("only", "").split(",").filter(Boolean), tiles = [...new Set(SITES.filter(({ book }) => !only.length || only.includes(book)).flatMap(({ parts }) => parts.map(([, x, y]) => `${Math.floor(x / SIDE) + 1}_${Math.floor(y / SIDE) + 1}`)))];
  const jobs = Math.min(tiles.length, +option("jobs", Math.max(1, availableParallelism() >> 1))), rows = (await Promise.all(Array.from({ length: jobs }, (_, k) => new Promise((done, fail) => new Worker(fileURLToPath(import.meta.url), { workerData: tiles.filter((_, i) => i % jobs === k) }).on("message", done).on("error", fail))))).flat();
  for (const r of rows.filter((r) => r.error)) console.log("못 지음", r.book, r.shape, r.error);
  const bad = rows.filter((r) => r.sunk).sort((a, b) => b.sunk - a.sunk);
  for (const r of bad.slice(0, +option("more", 20))) console.log(`${r.book}/${r.shape}: 묻히는 곳 ${r.sunk}㎡ (바닥 ${r.seen}㎡ 가운데), 평균 ${Math.round(r.mean * 100)}cm, 예 ${r.spot}`);
  for (const r of rows.filter((r) => r.ledge).sort((a, b) => b.ledge - a.ledge).slice(0, 12)) console.log(`막힘 ${r.book}/${r.shape}: ${r.ledge}걸음, 예 ${r.cliff}`);
  console.log(`건물 ${rows.length}, 신발이 묻히는 건물 ${bad.length}, 묻히는 넓이 ${bad.reduce((s, r) => s + r.sunk, 0)}㎡, 뜨는 넓이 ${rows.reduce((s, r) => s + (r.float || 0), 0)}㎡, 새로 막히는 걸음 ${rows.reduce((s, r) => s + (r.ledge || 0), 0)}`);
}
