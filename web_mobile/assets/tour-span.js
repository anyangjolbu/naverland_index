// 3D 임장의 다리와 고가: 서울 어디에나 있는 다리, 고가도로, 육교, 땅 위의 철길. 자료만으로 짓는다(scripts/tour_decks.py).
// 반포대교처럼 따로 지은 다리는 tour-river.js에, 강남터미널고가도로는 tour-fly.js에 있다
import { tier } from "./tour-tier.js?v=20261226cards11";
import { MADE, paint } from "./tour-world.js?v=20261226cards11";

const [ROAD, FOOT, RAIL, STAIRS] = [0, 1, 2, 3], CELL = 40, NEAR = 950;
const THICK = [1.1, 0.5, 1.4, 0.35], RAILING = [0.95, 1.1, 0.9, 1];

export class Spans {
  constructor(rows, ground, most = 1500) { // most: 이보다 먼 판은 디디지 않는다(m)
    this.cells = new Map();
    this.list = rows.map(({ kind, half, pts, high }) => {
      const n = pts.length, way = pts.slice(1).map((b, i) => { const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
      const side = pts.map((_, i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(n - 2, i)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1, k = Math.min(1.5, 2 / l); return [(y / l) * k, (-x / l) * k]; }); // 오른쪽. 꺾인 곳에서는 조금 길다
      const top = high.map((h, i) => (Math.hypot(...pts[i]) < most ? Math.max(h, ground.at(...pts[i]) + 0.05) : h));
      return { kind, half, pts, top, side, way };
    });
    this.list.forEach((d, n) => {
      for (let i = 0; i < d.pts.length - 1; i++) {
        const [a, b] = [d.pts[i], d.pts[i + 1]], r = d.half + 1;
        if (Math.min(Math.hypot(...a), Math.hypot(...b)) > most) continue;
        for (let u = Math.floor((Math.min(a[0], b[0]) - r) / CELL); u <= Math.floor((Math.max(a[0], b[0]) + r) / CELL); u++) for (let v = Math.floor((Math.min(a[1], b[1]) - r) / CELL); v <= Math.floor((Math.max(a[1], b[1]) + r) / CELL); v++) {
          const key = u * 4096 + v, cell = this.cells.get(key);
          if (cell) cell.push([n, i]); else this.cells.set(key, [[n, i]]);
        }
      }
    });
  }

  // (x, y)를 지나는 판들: visit(높이, 판, 방향, 가운데에서 떨어진 거리)
  over(x, y, visit, slack = 0) {
    for (const [n, i] of this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(y / CELL)) || []) {
      const d = this.list[n], [ax, ay] = d.pts[i], [bx, by] = d.pts[i + 1], [ux, uy] = d.way[i], l = Math.hypot(bx - ax, by - ay), s = (x - ax) * ux + (y - ay) * uy, o = (x - ax) * uy - (y - ay) * ux;
      if (s < -0.4 || s > l + 0.4 || Math.abs(o) > d.half + slack) continue;
      visit(d.top[i] + ((d.top[i + 1] - d.top[i]) * Math.min(l, Math.max(0, s))) / (l || 1), d, d.way[i], o, n);
    }
  }

  // 그 방향으로 달리는 차가 놓일 찻길의 높이. 없으면 null
  road(x, y, ux, uy) {
    let best = null, least = 1e9;
    this.over(x, y, (h, d, [a, b], o) => { if (d.kind === ROAD && Math.abs(a * ux + b * uy) > 0.75 && Math.abs(o) - d.half < least) { least = Math.abs(o) - d.half; best = h; } }, 2.5);
    return best;
  }

  // 난간이 다른 판을 가로막지 않는지: 이 자리에 높이가 비슷한 다른 판이 있는지
  shared(x, y, h, n) { let found = false; this.over(x, y, (t, _, __, o, m) => { if (m !== n && Math.abs(t - h) < 1.6) found = true; }, -0.3); return found; }

  // 몸을 막는 벽: [a, b, 밑, 위, 두께]
  walls(ground) {
    const out = [];
    this.list.forEach((d, n) => {
      if (d.kind === RAIL && !d.pts.some((p) => Math.hypot(...p) < NEAR)) return;
      for (let i = 0; i < d.pts.length - 1; i++) {
        if (Math.hypot(...d.pts[i]) > NEAR) continue;
        const h = (d.top[i] + d.top[i + 1]) / 2, under = h - THICK[d.kind], land = ground.at((d.pts[i][0] + d.pts[i + 1][0]) / 2, (d.pts[i][1] + d.pts[i + 1][1]) / 2);
        if (h - land < 0.5) continue; // 땅에 거의 붙은 곳은 어디로든 드나든다
        for (const k of [-1, 1]) {
          const [a, b] = [i, i + 1].map((j) => [d.pts[j][0] + d.side[j][0] * d.half * k, d.pts[j][1] + d.side[j][1] * d.half * k]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
          if (!this.shared(x, y, h, n)) out.push([a, b, under - land < 2.1 ? -99 : under, h + RAILING[d.kind], 0.12]);
        }
      }
    });
    return out;
  }
}

export function buildSpans(spans, pile, ground, rough = false) { // rough: 멀리서만 볼 다리
  const tar = paint("#4A4B4E"), slab = paint("#A5A196", MADE.stone), low = paint("#827F77"), rail = paint("#B9B7AF", MADE.stone), steel = paint("#8D9499", MADE.metal), stone = paint("#B4AC9F", MADE.stone), gravel = paint("#7B756C"), track = paint("#5A5552", MADE.metal), white = paint("#DADAD4"), yellow = paint("#D8A93A");
  spans.list.forEach((d, n) => {
    const { kind, half, pts, top, side } = d, thick = THICK[kind], floor = [tar, stone, gravel, stone][kind], last = pts.length - 1;
    const at = (i, o) => [pts[i][0] + side[i][0] * o, pts[i][1] + side[i][1] * o];
    // i와 i+1 사이에 놓이는 띠: 가운데에서 o부터 w까지, 판보다 up만큼 위에
    const strip = (i, o, w, up, look, down = false) => {
      const long = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), v = [[i, o, 0], [i, w, 0], [i + 1, w, long], [i + 1, o, long]].map(([j, k, s]) => { const [x, y] = at(j, k); return pile.point(x, top[j] + up, y, 0, down ? -1 : 1, 0, k, s, 0, 0, look); });
      if (down) pile.quad(v[3], v[2], v[1], v[0]); else pile.quad(v[0], v[1], v[2], v[3]);
    };
    // 띠의 옆에 선 벽. 바깥에서 볼 때 a가 왼쪽이다
    const wall = (i, o, from, to, look, out) => { const [j, k] = out > 0 ? [i, i + 1] : [i + 1, i]; pile.wall(at(j, o), at(k, o), top[j] + from, top[j] + to, look, top[k] + from, top[k] + to); };
    let since = 14;
    for (let i = 0; i < last; i++) {
      const away = Math.hypot(...pts[i]), long = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), land = away < 1500 ? ground.at(...pts[i]) : 0, tall = top[i] - land, high = RAILING[kind], plain = rough || (away > 900 && tier.level < 3); // 폰에서 먼 다리는 판과 옆면, 기둥만
      strip(i, -half, half, 0, floor);
      if (tall > thick + 0.3 && !plain) strip(i, -half, half, -thick, low, true);
      for (const k of [-1, 1]) {
        const [x, y] = [0, 1].map((c) => (at(i, half * k)[c] + at(i + 1, half * k)[c]) / 2), h = (top[i] + top[i + 1]) / 2, open = away < 1500 && spans.shared(x, y, h, n);
        wall(i, half * k, -(tall < 3 ? Math.max(thick, tall + 1) : thick), plain && kind !== STAIRS ? high : 0, slab, k); // 낮은 곳은 땅까지 막힌 벽이다
        if (plain || open || (h - land < 0.5 && kind !== RAIL)) continue;
        if (kind === ROAD || kind === RAIL) {
          wall(i, half * k, 0, high, rail, k);
          if (away < (tier.level < 3 ? 600 : 1500)) { wall(i, (half - 0.25) * k, 0, high, rail, -k); strip(i, k > 0 ? half - 0.25 : -half, k > 0 ? half : -half + 0.25, high, rail); }
        } else for (const up of away < 600 ? [high, high * 0.66, high * 0.33] : [high]) { wall(i, half * k, up - 0.06, up, steel, k); wall(i, half * k, up - 0.06, up, steel, -k); }
      }
      if (kind === ROAD && away < 1100) {
        for (const k of [-1, 1]) strip(i, k * (half - 1.1) - 0.08, k * (half - 1.1) + 0.08, 0.03, white);
        if (half > 6 && i % 2) strip(i, -0.08, 0.08, 0.03, yellow);
      }
      if (kind === RAIL && away < 1500) for (const o of [-0.72, 0.72]) strip(i, o - 0.05, o + 0.05, 0.16, track);
      since += long;
      const room = tall - thick; // 기둥: 서른 걸음마다, 다른 판을 뚫지 않게
      if (kind !== STAIRS && room > 2.4 && since > (kind === FOOT ? 16 : 32) && i) {
        since = 0;
        let hit = false;
        if (away < 1500) spans.over(...pts[i], (h, _, __, ___, m) => { if (m !== n && h < top[i] - 2) hit = true; });
        if (!hit && !(away < 700 && ground.kindAt?.(...pts[i]) === 0)) {
          const [ux, uy] = d.way[i], wide = kind === FOOT ? 0.7 : Math.min(half * 1.1, 7);
          pile.box(...pts[i], [uy, -ux], wide, kind === FOOT ? 0.7 : 1.6, land - 12, top[i] - thick - (kind === FOOT ? 0 : 0.9), slab);
          if (kind !== FOOT && !plain) pile.box(...pts[i], [uy, -ux], half * 1.7, 1.8, top[i] - thick - 0.95, top[i] - thick + 0.05, slab, true);
        }
      }
    }
  });
}
