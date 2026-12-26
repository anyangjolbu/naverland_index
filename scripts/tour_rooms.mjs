// 아파트 평면도 책(web_mobile/assets/tour-plan-*.js)과 이름난 건물 안(tour-in-*.js)의 차례를 만들어 tour-plans.js와 tour-in.js에 적는다.
//   node scripts/tour_rooms.mjs         차례를 새로 적는다
//   node scripts/tour_rooms.mjs walk    모든 집을 지어 엘리베이터에서 방마다 걸어갈 수 있는지 본다 (뒤에 책 이름을 적으면 그 책만)
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

registerHooks({ resolve: (s, c, next) => next(s.replace(/\?v=.*$/, ""), c), load: (u, c, next) => next(u, u.includes("/assets/") ? { ...c, format: "module" } : c) });
const root = join(dirname(fileURLToPath(import.meta.url)), "../web_mobile/assets"), bring = (f) => import(pathToFileURL(join(root, f)).href), books = readdirSync(root).filter((f) => /^tour-plan-.+\.js$/.test(f)).sort();

if (process.argv[2] === "walk") {
  const { Nook } = await bring("tour-nook.js"), { buildHall, buildHome, flip } = await bring("tour-home.js"), { Indoor, within } = await bring("tour-indoor.js"), only = process.argv[3]; let bad = 0, all = 0;
  for (const file of books.filter((f) => !only || f.includes(only))) for (const p of (await bring(file)).PLANS) for (const u of p.units) for (const turned of [false, true]) {
    const n = new Nook(), home = buildHome(n, turned ? flip(u) : u, { ceil: p.ceil, look: p.look, seed: 7, year: 2016 }); buildHall(n, home, { no: "1201", floor: 12, look: p.look });
    const s = { rooms: n.rooms, bars: n.bars, solids: n.solids, decks: n.decks, leaves: [], put: { x: 0, y: 0, h: 0 }, from: (x, y) => [x, y], to: (x, y) => [x, y], roomAt: (x, y) => n.rooms.find((r) => within(x, y, r.ring)) }, foot = new Indoor(s), car = n.spots.find((o) => o.name === "car"), key = (x, y) => `${Math.round(x / 0.07)},${Math.round(y / 0.07)}`, todo = [[car.x, car.y]], met = new Set([key(car.x, car.y)]), been = new Set();
    while (todo.length) { const [x, y] = todo.pop(), r = s.roomAt(x, y); if (r) been.add(r.name); for (const [dx, dy] of [[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]]) { const q = { x, y, h: r?.floor || 0 }; foot.move(q, dx, dy); const k = key(q.x, q.y); if (!met.has(k) && Math.hypot(q.x - x, q.y - y) > 0.03) { met.add(k); todo.push([q.x, q.y]); } } if (met.size > 90000) throw new Error(`${p.name} ${u.id}: 벽 밖으로 샜다`); }
    const lost = n.rooms.map((r) => r.name).filter((r) => !been.has(r)); all++; if (lost.length) { bad++; console.log(`${p.name} ${u.id}${turned ? " (뒤집음)" : ""}: 갈 수 없는 방 ${lost.join(", ")}`); }
  }
  console.log(`집 ${all}채 가운데 막힌 곳이 있는 집 ${bad}채`);
} else {
  const write = (file, mark, name, rows) => { const path = join(root, file), text = readFileSync(path, "utf8"), i = text.indexOf(mark); if (i < 0) throw new Error(`${file}에 표시가 없다`); const j = text.indexOf("\n", i) + 1; writeFileSync(path, `${text.slice(0, j)}${name} = [\n${rows.map((r) => `  ${JSON.stringify(r)},\n`).join("")}];\n`); }, rows = [], sites = [];
  for (const file of books) (await bring(file)).PLANS.forEach((p, plan) => [p.name].flat().forEach((called) => rows.push([called, file.replace(".js", ""), plan, p.when || 0, p.units.map((u) => { const [, a, , b] = u.ways.find((w) => w[0] === "front"); return [u.id, u.area, u.sure, +u.size[0].toFixed(2), +((a + b) / 2).toFixed(2), u.lines || 0]; })])));
  for (const file of readdirSync(root).filter((f) => /^tour-in-.+\.js$/.test(f)).sort()) { const { SITE } = await bring(file); sites.push({ file: file.replace(".js", ""), ...SITE }); }
  write("tour-plans.js", "// 차례 (scripts/tour_rooms.mjs가 적는다)", "const LIST", rows); write("tour-in.js", "// 차례 (scripts/tour_rooms.mjs가 적는다)", "export const SITES_IN", sites);
  console.log(`단지 이름 ${rows.length}개, 평면 ${new Set(rows.flatMap((r) => r[4].map((u, i) => `${r[1]} ${r[2]} ${i}`))).size}가지, 이름난 건물 ${sites.length}곳`);
}
