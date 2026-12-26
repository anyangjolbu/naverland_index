// 이름난 건물이 땅 위에 깐 바닥(궁궐의 박석, 절 마당, 경기장 앞)의 높이. 땅보다 몇 cm 높이 그려져서, 땅을 딛고 서면 신발이 묻힌다.
// 일꾼이 건물을 지으면서 그린 그대로의 높이를 칸마다 적어 두고(paveOf), 발은 그 높이를 딛는다(paveAt).

import { inside } from "./tour-world.js?v=20261227bangbae1";

const CELL = 0.5, SIDE = 32; // 칸의 크기(m), 한 묶음의 한 변(칸)
const LOW = 0.012, KERB = 0.35, TALL = 0.65, DECK = 1.5; // 땅과 같다고 볼 높이, 좁아도 올라서는 높이, 넓을 때만 올라서는 높이, 적어 둔 판(decks)에 한 겹 더 깔았을 때의 높이(m)
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const keyOf = (i, j) => Math.floor(i / SIDE) * 10007 + Math.floor(j / SIDE), spot = (i, j) => (((j % SIDE) + SIDE) % SIDE) * SIDE + (((i % SIDE) + SIDE) % SIDE);
const read = (blocks, i, j) => { const b = blocks.get(keyOf(i, j)); return b ? b[spot(i, j)] : NaN; };
const write = (blocks, i, j, h) => { const key = keyOf(i, j), b = blocks.get(key) || blocks.set(key, new Float32Array(SIDE * SIDE).fill(NaN)).get(key), o = spot(i, j); if (!(b[o] >= h)) b[o] = h; };

// piles: 건물을 쌓은 더미들, ground: 그 건물이 딛고 선 땅. painted 더미의 푸르거나 초록인 면은 못과 분수의 물이라 딛지 않는다. decks: 따로 적어 둔 딛는 판 [[고리, 높이], ...]
export function paveOf(piles, ground, decks = []) {
  const low = new Map(), tall = new Map(), p = [0, 1, 2].map(() => [0, 0, 0]);
  for (const { pile, painted } of piles) {
    const { spots, index, used, looks } = pile;
    for (let k = 0; k < used; k += 3) {
      for (let e = 0; e < 3; e++) { const o = index[k + e] * 3; p[e][0] = spots[o]; p[e][1] = -spots[o + 2]; p[e][2] = spots[o + 1]; }
      const [a, b, c] = p, d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (d < 1e-6) continue; // 곧은 벽과 아래를 보는 면
      const sx = ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])) / d, sy = ((c[2] - a[2]) * (b[0] - a[0]) - (b[2] - a[2]) * (c[0] - a[0])) / d;
      if (sx * sx + sy * sy > 0.3 || p.every(([x, y, h]) => h - ground.at(x, y) > DECK)) continue;
      if (painted) { const o = index[k] * 4; if (looks[o] < looks[o + 1] || looks[o] < looks[o + 2]) continue; }
      const i1 = Math.floor(Math.max(a[0], b[0], c[0]) / CELL), j1 = Math.floor(Math.max(a[1], b[1], c[1]) / CELL);
      for (let j = Math.floor(Math.min(a[1], b[1], c[1]) / CELL); j <= j1; j++) for (let i = Math.floor(Math.min(a[0], b[0], c[0]) / CELL); i <= i1; i++) {
        const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL, u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d;
        if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
        const h = a[2] + sx * (x - a[0]) + sy * (y - a[1]), over = h - ground.at(x, y);
        if (over > LOW && over <= DECK && (over <= TALL || decks.some(([ring, top]) => h >= top && h - top < 0.15 && inside(x, y, ring)))) write(over > KERB && over <= TALL ? tall : low, i, j, h);
      }
    }
  }
  // 무릎까지 오는 것은 둘레 1m가 함께 평평할 때만 바닥으로 본다. 긴 의자나 화단 턱에 올라서지 않게
  const same = (blocks, i, j, h) => Math.abs(read(blocks, i, j) - h) < 0.08, each = (blocks, on) => { for (const [key, b] of blocks) { const I = Math.round(key / 10007), J = key - I * 10007; for (let o = 0; o < b.length; o++) if (b[o] === b[o]) on(I * SIDE + (o % SIDE), J * SIDE + Math.floor(o / SIDE), b[o]); } };
  each(tall, (i, j, h) => { if (AROUND.every(([u, v]) => [tall, low].some((blocks) => same(blocks, i + u * 2, j + v * 2, h)))) write(low, i, j, h); });
  return low.size ? [...low] : null;
}

// 적어 둔 칸들에서 (x, y)의 높이. 바닥이 깔리지 않은 자리면 null. 이웃한 칸과 고르게 잇되, 턱이 진 데서는 잇지 않는다
export function paveAt(blocks, x, y) {
  const u = x / CELL - 0.5, v = y / CELL - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = read(blocks, i + (a > 0.5), j + (b > 0.5));
  if (h !== h) return null;
  const at = (p, q) => { const w = read(blocks, i + p, j + q); return Math.abs(w - h) < 0.12 ? w : h; };
  return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b;
}
