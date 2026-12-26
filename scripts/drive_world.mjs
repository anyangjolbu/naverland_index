// 화면 없이 서울을 세운다: 조각 파일(web_mobile/assets/tour/t/n)과 앱의 코드(tour-walk.js, tour-wheel.js, tour-span.js)로 땅과 다리와 벽을 만들어, 게임과 똑같은 물리로 차를 굴려 보게 한다.
// check_decks.mjs와 check_drive.mjs가 쓴다. 자리는 모두 구역 0,0의 한가운데에서 잰 m다.
import { existsSync, readFileSync } from "node:fs";
import { brotliDecompressSync } from "node:zlib";

export const ROOT = new URL("../web_mobile/assets/", import.meta.url), SIDE = 400; // 조각의 변
const NEAR = 34; // 옆 조각의 것을 이만큼(m)까지 함께 본다
const BLANK = { blocks: [], bridges: [], floats: [], footbridges: [], rails: [], pools: [], tunnels: [] }, BARE = { bands: [], isles: [], flyovers: [] };

export async function world(dir, most = 60) {
  const tag = readFileSync(new URL("tour-maker.js", ROOT), "utf8"), from = (file) => import(new URL(tag.match(new RegExp(`\\./(${file}\\?v=\\w+)`))[1], ROOT)); // 앱이 부르는 것과 같은 이름으로 불러야 한 벌만 실린다
  const [{ Footing, reach }, span, { shapes }, { groundOf }, { Flyover }, { sitesIn }] = await Promise.all(["tour-walk.js", "tour-span.js", "tour-paint.js", "tour-land.js", "tour-fly.js", "tour-sites.js"].map(from));
  const { Wheel, RIDES } = await import(new URL(readFileSync(new URL("tour.js", ROOT), "utf8").match(/\.\/(tour-wheel\.js\?v=\w+)/)[1], ROOT)), { Spans } = span;
  class Ledger extends Footing { wall(a, b, low, high, thick = 0, thin = false, top = high, rail = false) { (this.rows ||= []).push([a, b, low, high, thick, thin, top, rail]); } }

  const kept = new Map();
  const piece = (i, j) => {
    const key = `${i}_${j}`;
    if (kept.has(key)) { const p = kept.get(key); kept.delete(key); kept.set(key, p); return p; }
    const file = `${dir}/${key}.json.br`, x = i * SIDE - SIDE / 2, y = j * SIDE - SIDE / 2;
    let p = null;
    if (existsSync(file)) {
      const model = JSON.parse(brotliDecompressSync(readFileSync(file))), shape = shapes({ ...BLANK, ...model, blocks: [], bridges: [], street: { ...BARE, ...model.street }, fountain: [], yard: null }), { side, size, unit, heights } = model.ground;
      const ground = groundOf({ ground: { side, sizes: [size], units: [unit], heights: [heights] } }, true), sites = sitesIn(x, y, SIDE / 2);
      Object.assign(ground, { sink: () => 0, foot: ground.at, kindAt: () => 1 });
      shape.around = shape.around.filter(({ ring }) => !sites.gone(ring, x, y));
      shape.decks = shape.decks.filter(({ pts }) => !sites.decked(pts, x, y));
      shape.flyovers = shape.street.flyovers.map((f) => new Flyover(f, ground));
      shape.spans = span.spansOf ? span.spansOf(shape, ground) : shape.decks.length ? new Spans(shape.decks, ground) : null;
      const before = { trees: shape.trees.length / 3, lamps: shape.street.lamps.length };
      span.clearUnder?.(shape, ground);
      const rows = [], part = (more) => { const own = { ...shape, around: [], areas: [], water: [], pools: [], rails: [], tunnels: [], floats: [], footbridges: [], trees: [], flyovers: [], spans: null, ...more }; const made = new Ledger(own, ground); rows.push(...(made.rows || [])); return made; };
      const { tunnels, cuts } = part({ spans: shape.spans, flyovers: shape.flyovers, tunnels: shape.tunnels });
      const solids = part({ around: shape.around }).solids;
      part({ trees: shape.trees });
      part({ water: shape.water, pools: shape.pools });
      part({ areas: shape.areas });
      const post = (x, y, thick, tall) => rows.push([[x, y], [x, y], -99, 99, thick, true, ground.at(x, y) + tall]);
      for (const { x, y, tall } of shape.street.lamps) post(x, y, 0.13, tall);
      for (const { x, y } of [...shape.street.masts, ...shape.street.boards]) post(x, y, 0.2, 7);
      for (const { x, y } of shape.street.posts) post(x, y, 0.1, 3.4);
      for (const pts of shape.street.fences) pts.slice(1).forEach((q, k) => rows.push([pts[k], q, ground.at(...q) - 1, ground.at(...q) + 0.9, 0.05, true]));
      p = { i, j, x, y, model, shape, ground, rows, solids, tunnels, cuts, before };
    }
    kept.set(key, p);
    if (kept.size > most) kept.delete(kept.keys().next().value);
    return p;
  };

  // 조각 하나와 둘레 여덟 조각을 앱에서처럼 함께 세운 발판. 자리는 그 조각의 한가운데에서 잰다
  const stand = (i, j) => {
    const me = piece(i, j), all = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => piece(i + a, j + b))).filter(Boolean), move = (ring, dx, dy) => ring.map(([x, y]) => [x + dx, y + dy]);
    const at = (x, y) => { const p = piece(i + Math.floor((x + SIDE / 2) / SIDE), j + Math.floor((y + SIDE / 2) / SIDE)) || me; return p.ground.at(x - (p.i - i) * SIDE, y - (p.j - j) * SIDE); };
    const ground = { at, foot: at, kindAt: () => 1, sink: () => 0 }, footing = new Footing({ ...BLANK, around: [], areas: [], water: [], trees: [], flyovers: [], spans: null }, ground), most = SIDE / 2 + NEAR;
    footing.beyond = () => false;
    footing.spans = new Spans(all.flatMap((p) => p.shape.decks.map((d) => ({ ...d, pts: move(d.pts, (p.i - i) * SIDE, (p.j - j) * SIDE) }))), ground, 1e9);
    footing.flyovers = me.shape.flyovers;
    for (const p of all) {
      const dx = (p.i - i) * SIDE, dy = (p.j - j) * SIDE;
      for (const c of p.cuts) footing.cuts.push({ ...c, a: [c.a[0] + dx, c.a[1] + dy] });
      for (const t of p.tunnels) footing.tunnels.push({ ...t, a: [t.a[0] + dx, t.a[1] + dy], b: [t.b[0] + dx, t.b[1] + dy] });
      for (const [a, b, low, high, thick, thin, top, rail] of p.rows) {
        const q = [a[0] + dx, a[1] + dy], r = [b[0] + dx, b[1] + dy];
        if (Math.min(q[0], r[0]) > most || Math.max(q[0], r[0]) < -most || Math.min(q[1], r[1]) > most || Math.max(q[1], r[1]) < -most) continue;
        footing.wall(q, r, low, high, thick, thin, top, rail);
      }
      for (const { ring } of p.solids) { const moved = move(ring, dx, dy); footing.solids.push({ ring: moved, box: moved.reduce((s, [x, y]) => [Math.min(s[0], x), Math.min(s[1], y), Math.max(s[2], x), Math.max(s[3], y)], [1e9, 1e9, -1e9, -1e9]) }); }
    }
    for (const [spot, walls] of footing.cells) { const v = ((spot % 10007) + 10007) % 10007, y = (v > 5000 ? v - 10007 : v) * 8 + 4, x = Math.round((spot - (y - 4) / 8) / 10007) * 8 + 4; if (Math.max(Math.abs(x), Math.abs(y)) > SIDE / 2 - 24) footing.cells.set(spot, footing.sift(walls)); }
    return { me, footing, at };
  };

  const wheelOn = (footing, knock = () => {}) => Object.assign(Object.create(Wheel.prototype), { tour: { footing, me: {}, time: 0, fight: { sound: { play() {} } }, cars: { near: [], hurt() {} } }, car: null, say() {}, knock });
  const what = (footing, car) => { // 무엇에 닿았는지
    let best = 9, name = "벽";
    for (const w of new Set([-2, 0, 2].flatMap((s) => [-0.8, 0.8].flatMap((o) => footing.near(car.x + (car.ux || 0) * s - (car.uy || 0) * o, car.y + (car.uy || 0) * s + (car.ux || 0) * o))))) { if (car.h + 0.4 > w.high || car.h + 1.5 < w.low || w.high < -6 || footing.below(w, car.h)) continue; const [d] = reach(w, car.x, car.y); if (d - w.thick < best) { best = d - w.thick; what.last = w; name = w.thin && w.ax === w.bx && w.ay === w.by ? "나무나 기둥" : w.high > 900 ? "건물" : w.rail ? "난간" : "다른 벽"; } }
    return name;
  };
  return { piece, stand, wheelOn, what, Spans, Footing, RIDES, BLANK };
}
