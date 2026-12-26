// 3D 임장의 정원사: 공들여 짓는 단지의 풀밭을 관목 무리로 채운다. 길과 벽을 따라서는 낮고 가지런하게 줄지어, 안쪽에는 크고 높게 무리 지어 심는다.
// 단지마다의 버릇은 모양 파일(tour-acro.js 따위)의 beds가 적는다. deep: 가장자리에서 화단이 들어가는 깊이 [얕게, 깊게](m),
// open: 풀밭이 길까지 트인 몫, fill: 안쪽까지 관목으로 채우는 몫, trim: 길가의 맨 앞줄을 네모나게 깎은 산울타리로 두르는 몫(0~1), mix: 섞어 심는 종류와 몫
import { ease, mix } from "./tour-mold.js?v=20261226inside10";
import { SHADE_ID } from "./tour-shrub.js?v=20261226inside10";

const CELL = 0.5, HEDGE = 0.86; // 풀밭을 살피는 칸과 산울타리의 폭(m)
const MIX = { box: 40, yew: 16, cover: 15, azalea: 17, gold: 5, red: 7 }; // 회양목, 눈주목, 맥문동, 철쭉, 황금사철, 홍가시

const chance = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
// size(m)에 걸쳐 완만하게 오르내리는 0~1
function wave(x, y, size, k) {
  const u = x / size, v = y / size, i = Math.floor(u), j = Math.floor(v), a = ease(0, 1, u - i), b = ease(0, 1, v - j);
  return mix(mix(chance(i, j, k), chance(i + 1, j, k), a), mix(chance(i, j + 1, k), chance(i + 1, j + 1, k), a), b);
}
// size(m)쯤 되는 얼룩마다 다른 0~1. 한 얼룩 안의 관목은 한 가지다
function patch(x, y, size, k) {
  const i = Math.floor(x / size), j = Math.floor(y / size);
  let best = 0, least = 1e9;
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
    const d = Math.hypot((a + chance(a, b, k)) * size - x, (b + chance(b, a, k + 9)) * size - y);
    if (d < least) { least = d; best = chance(a, b, k + 5); }
  }
  return best;
}

// 윤곽 ring 안의 칸을 가로줄마다 run(줄, 첫 칸, 끝 칸)으로 알린다
function scan(ring, [x0, y0, w, h], run) {
  const ys = ring.map((p) => p[1]);
  for (let j = Math.max(0, Math.floor((Math.min(...ys) - y0) / CELL)); j <= Math.min(h - 1, Math.ceil((Math.max(...ys) - y0) / CELL)); j++) {
    const y = y0 + (j + 0.5) * CELL, hits = [];
    ring.forEach(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; if (ay > y !== by > y) hits.push(ax + ((bx - ax) * (y - ay)) / (by - ay)); });
    hits.sort((a, b) => a - b);
    for (let k = 0; k + 1 < hits.length; k += 2) {
      const a = Math.max(0, Math.ceil((hits[k] - x0) / CELL - 0.5)), b = Math.min(w - 1, Math.floor((hits[k + 1] - x0) / CELL - 0.5));
      if (a <= b) run(j, a, b);
    }
  }
}

// 풀밭(1)의 칸마다 가장 가까운 풀밭 아닌 칸까지 몇 m인지
function shore(land, w, h) {
  const far = new Float32Array(w * h), side = CELL, slant = CELL * Math.SQRT2;
  for (let o = 0; o < far.length; o++) far[o] = land[o] === 1 ? 1e3 : 0;
  for (let j = 1; j < h - 1; j++) for (let i = 1, o = j * w + 1; i < w - 1; i++, o++) if (far[o]) far[o] = Math.min(far[o], far[o - 1] + side, far[o - w] + side, far[o - w - 1] + slant, far[o - w + 1] + slant);
  for (let j = h - 2; j > 0; j--) for (let i = w - 2, o = j * w + i; i > 0; i--, o--) if (far[o]) far[o] = Math.min(far[o], far[o + 1] + side, far[o + w] + side, far[o + w + 1] + slant, far[o + w - 1] + slant);
  return far;
}

// plots: [{ ring: 단지의 땅, beds }]. bare(x, y)는 시설을 놓느라 비운 곳이다.
// 돌려주는 것: spots(심을 덩이), has(x, y)(덩이로 덮인 곳인지)
export function bedsOf(shape, ground, plots, bare) {
  const spots = [], grids = [], rings = [...shape.blocks.flatMap((b) => b.wings.map((w) => w.ring)), ...shape.around.map((b) => b.ring)];
  plots.forEach(({ ring, beds }, n) => {
    if (!beds) return;
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), x0 = Math.min(...xs) - 1, y0 = Math.min(...ys) - 1, w = Math.ceil((Math.max(...xs) - x0) / CELL) + 3, h = Math.ceil((Math.max(...ys) - y0) / CELL) + 3;
    const box = [x0, y0, w, h], land = new Uint8Array(w * h), x1 = x0 + w * CELL, y1 = y0 + h * CELL; // 0: 심지 못한다, 1: 풀밭, 2: 덩이로 덮였다
    scan(ring, box, (j, a, b) => { for (let i = a; i <= b; i++) { const x = x0 + (i + 0.5) * CELL, y = y0 + (j + 0.5) * CELL; if (ground.kindAt(x, y) === 2 && !bare(x, y)) land[j * w + i] = 1; } });
    const near = rings.filter((r) => r.some(([x, y]) => x > x0 && y > y0 && x < x1 && y < y1));
    for (const r of near) scan(r, box, (j, a, b) => land.fill(0, j * w + a, j * w + b + 1));
    const far = shore(land, w, h), cellOf = (x, y) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((y - y0) / CELL); return i < 0 || j < 0 || i >= w || j >= h ? 0 : j * w + i; };
    grids.push({ x0, y0, x1, y1, land, cellOf });

    const kinds = Object.entries({ ...MIX, ...beds.mix }), all = kinds.reduce((s, [, k]) => s + k, 0);
    const pick = (t) => { let left = t * all; for (const [kind, share] of kinds) if ((left -= share) <= 0) return kind; return "box"; };
    const taken = new Map(), keyOf = (x, y) => Math.floor(x / 2) * 10007 + Math.floor(y / 2);
    const crowded = (x, y, room) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of taken.get(keyOf(x + i * 2, y + j * 2)) || []) if (Math.hypot(s.x - x, s.y - y) < (s.wide + room) * 0.31) return true; return false; };
    const put = (spot) => {
      spots.push(spot);
      const key = keyOf(spot.x, spot.y);
      (taken.get(key) || taken.set(key, []).get(key)).push(spot);
    };
    // row: 가장자리에서 몇째 줄인지(0, 1, 안쪽은 2), wall: 벽 밑인지, turn: 줄이 뻗은 쪽
    const plant = (x, y, row, wall = false, turn = 0) => {
      const o = cellOf(x, y);
      if (!land[o] || far[o] < 0.3) return;
      if (!row && !wall && wave(x, y, 15, 90 + n) < beds.trim) { // 산울타리는 토막끼리 맞물려 한 줄로 이어진다
        if (!crowded(x, y, HEDGE)) put({ x, y, h: ground.at(x, y) - 0.03, wide: HEDGE, tall: 0.56 + 0.1 * wave(x, y, 40, 91 + n), shade: SHADE_ID.hedge, turn, luck: chance(x, y, 1), hue: 0.5, phase: chance(x, y, 2), rim: true });
        return;
      }
      const [a, b, c, d] = [1, 2, 3, 4].map((k) => chance(Math.round(x * 9), Math.round(y * 9), k + n * 7)), what = patch(x, y, row ? 4.2 : 5.6, 20 + n), kind = pick(what), low = kind === "cover";
      const wide = low ? mix(0.72, 0.9, a) : row === 0 ? mix(0.92, 1.14, a) : row === 1 ? mix(1.05, 1.38, a) : mix(1.35, 1.85, a);
      if (crowded(x, y, wide)) return;
      const swell = mix(0.86, 1.16, wave(x, y, 6, 40 + n)), tall = low ? mix(0.2, 0.3, b) : (row === 0 ? mix(0.46, 0.62, b) : row === 1 ? mix(0.58, 0.82, b) : mix(0.68, 1.08, b)) * swell * (kind === "yew" ? 0.76 : kind === "red" ? 1.12 : 1) * (wall ? 1.3 : 1);
      put({ x, y, h: ground.at(x, y) - 0.03, wide, tall, shade: kind === "azalea" ? 1 + (Math.floor(what * 977) % 3) : SHADE_ID[kind], turn: a * 6.283, luck: b, hue: c, phase: d, rim: row === 0 });
    };
    const depth = (x, y) => (wave(x, y, 9, 50 + n) < beds.open ? 0 : mix(beds.deep[0], beds.deep[1], wave(x, y, 13, 60 + n)));
    // 줄을 따라 왼쪽으로 off(m) 들어간 곳에 step(m)마다
    const along = (pts, off, step, row, wall) => {
      let rest = step * 0.5;
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
        for (; rest < l; rest += step) { const x = a[0] + ux * rest - uy * off, y = a[1] + uy * rest + ux * off; if (depth(x, y) > off) plant(x, y, row, wall, Math.atan2(uy, ux)); }
        rest -= l;
      }
    };
    const shores = ground.lawns.filter(({ pts }) => pts.some(([x, y]) => x > x0 && y > y0 && x < x1 && y < y1)), walls = near.map((r) => { const loop = [...r, r[0]]; return loop.reduce((s, [x, y], i) => (i ? s + loop[i - 1][0] * y - x * loop[i - 1][1] : 0), 0) > 0 ? loop.reverse() : loop; }); // 벽은 바깥이 왼쪽에 오도록 시계 방향으로 돈다
    for (const { pts } of shores) along(pts, 0.47, 0.84, 0, false);
    for (const pts of walls) along(pts, 0.78, 0.92, 0, true);
    for (const { pts } of shores) along(pts, 1.26, 1.08, 1, false);
    for (const pts of walls) along(pts, 1.66, 1.16, 1, true);
    const step = 1.36;
    for (let j = 0, y = y0; y < y1; j++, y += step * 0.866) for (let x = x0 + (j % 2) * step * 0.5; x < x1; x += step) {
      const px = x + (chance(j, x, 70) - 0.5) * 0.5, py = y + (chance(x, j, 71) - 0.5) * 0.5, d = far[cellOf(px, py)];
      if (d > 1.7 && (d < depth(px, py) || wave(px, py, 21, 80 + n) < beds.fill)) plant(px, py, 2);
    }
  });
  for (const { x, y, wide } of spots) for (const { x0, y0, x1, y1, land, cellOf } of grids) if (x > x0 && y > y0 && x < x1 && y < y1) for (let a = -wide / 2; a <= wide / 2; a += CELL) for (let b = -wide / 2; b <= wide / 2; b += CELL) { const o = cellOf(x + a, y + b); if (land[o] === 1) land[o] = 2; }
  return { spots, has: (x, y) => grids.some((g) => g.land[g.cellOf(x, y)] === 2) };
}

// 멀리서와 하늘에서 보이도록 땅 그림에도 덩이를 찍는다
const DOT = ["#3A4827", "#6E3B4C", "#74402F", "#7F7F6C", "#2B3A22", "#4C3327", "#6A7030", "#3A4726", "#33432A"];
export function paintBeds(canvas, [x0, y0, span], spots) {
  const c = canvas.getContext("2d");
  for (const [grow, tone] of [[1.25, "rgba(30,34,20,.5)"], [0.84, null]]) for (const { x, y, wide, shade } of spots) {
    const r = (wide / 2) * grow;
    c.fillStyle = tone || DOT[shade];
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
