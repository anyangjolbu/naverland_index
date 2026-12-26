// 1층 가게(web_mobile/assets/tour-shop.js)를 업종과 폭과 씨앗마다 지어, 문으로 들어가 안쪽까지 걸어갈 수 있는지 본다.
//   node scripts/tour_shops.mjs            모든 업종
//   node scripts/tour_shops.mjs 카페 편의점   적은 업종만
import { registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

registerHooks({ resolve: (s, c, next) => next(s.replace(/\?v=.*$/, ""), c), load: (u, c, next) => next(u, u.includes("/assets/") ? { ...c, format: "module" } : c) });
const root = join(dirname(fileURLToPath(import.meta.url)), "../web_mobile/assets"), bring = (f) => import(pathToFileURL(join(root, f)).href);
const { buildShop } = await bring("tour-shop.js"), { FITTED } = await bring("tour-stores.js"), { Indoor, within } = await bring("tour-indoor.js"), { indoors } = await bring("tour-shop-door.js");

const KINDS = { agency: 0, pharmacy: 2, diner: 4, cafe: 5, bakery: 5, salon: 6, mart: 10 }, labels = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(FITTED), STEP = 0.1;
let all = 0, bad = 0;
for (const label of labels) {
  let least = [2, ""], shallow = [2, ""]; const tight = [];
  for (const [i, wide] of [2.3, 2.8, 3.4, 4.0, 4.2, 5, 6.4, 8.4].entries()) for (let k = 0; k < 4; k++) {
    const mall = (i + k) % 3 === 0, seed = Math.floor((((k + i * 0.29) % 4 + 0.13) / 4) * 1022) / 1024, one = { label, wide, high: 2.62, kind: KINDS[FITTED[label][0]], seed, mall, hues: ["#2255aa", "#ffffff"] }, [out] = buildShop(one), walk = indoors(out, one), { gate } = walk;
    const s = { ...walk, put: { x: 0, y: 0, h: 0 }, from: (x, y) => [x, y], to: (x, y) => [x, y], roomAt: (x, y) => walk.rooms.find((r) => within(x, y, r.ring)) }; for (const l of s.leaves) l.at = 1;
    const foot = new Indoor(s), key = (x, y) => `${Math.round(x / STEP)},${Math.round(y / STEP)}`, todo = [[0, -0.3]], met = new Map([[key(0, -0.3), [0, -0.3]]]); foot.outer = { floor: () => ({ h: 0, place: "ground" }) };
    while (todo.length) { const [x, y] = todo.pop(); for (const [dx, dy] of [[0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]]) { const q = { x, y, h: 0 }; foot.move(q, dx, dy); const id = key(q.x, q.y); if (q.y > -0.6 && (q.y > 0 || Math.abs(q.x) < 1) && !met.has(id) && Math.hypot(q.x - x, q.y - y) > 0.04) { met.set(id, [q.x, q.y]); todo.push([q.x, q.y]); } } if (met.size > 30000) throw new Error(`${label} ${wide}m: 벽 밖으로 샜다`); }
    // 서 있을 수 있는 자리 가운데 닿은 몫(직원의 자리는 막혀 있어도 된다)과 가장 깊이 들어간 곳
    const spots = [...met.values()].filter(([, y]) => y > 0.2), deep = Math.max(0, ...spots.map(([, y]) => y)) / out.deep, area = (spots.length * STEP * STEP) / (wide * out.deep), swing = Math.min(...walk.leaves.map((l) => Math.abs(l.swing))), name = `${wide}m ${mall ? "새 상가" : "옛 상가"} ${seed.toFixed(2)}`;
    all++; if (area < least[0]) least = [area, name]; if (deep < shallow[0]) shallow = [deep, name];
    if (deep < 0.38 || spots.length < 60) { bad++; if (process.env.SAY) console.log(`${label} ${name}: 깊이 ${(deep * out.deep).toFixed(1)}/${out.deep}m, 걸을 수 있는 넓이 ${(spots.length * STEP * STEP).toFixed(1)}㎡, 문이 ${swing}도 열림`); } if (swing < 60) tight.push(`${name} ${swing}도`);
  }
  console.log(`${label}: 가장 좁게 ${(least[0] * 100).toFixed(0)}% (${least[1]}), 가장 얕게 ${(shallow[0] * 100).toFixed(0)}% (${shallow[1]})${tight.length ? `, 문이 덜 열리는 곳 ${tight.length}: ${tight.slice(0, 4).join(", ")}` : ""}`);
}
console.log(`가게 ${all}곳 가운데 안쪽까지 못 가는 곳 ${bad}곳`); if (bad) process.exitCode = 1;
