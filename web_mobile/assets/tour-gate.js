// 3D 임장의 아파트 문주. 자리는 scripts/tour_yards.py가 지도에서 찾고, 생김새는 단지의 카드(tour-cards.js)를 따른다.
// old 돌기둥 한 쌍과 이름을 새긴 낮은 담, mid 기둥 위에 보를 얹은 아치, new 네모난 틀, lux 한쪽의 큰 돌벽에서 내민 지붕
// at의 u는 단지 안쪽, n은 오른쪽이다. way는 찻길 폭의 절반, wide는 길 가운데에서 집에 닿지 않는 데까지의 거리
import { complex } from "./tour-name.js?v=20261227inside3";
import { cardOf } from "./tour-cards.js?v=20261227inside3";
import { barrierGate, guardBooth } from "./tour-mark.js?v=20261227inside3";
import { block, board, card, led, metal, mul, place, rect, stone, UP, wallBox, wood, xy } from "./tour-solid.js?v=20261227inside3";
import { paint } from "./tour-world.js?v=20261227inside3";

const CLEAR = 4.6, SUNK = 1.2; // 차가 지나는 높이, 비탈에서 뜨지 않게 땅에 묻는 깊이
const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r * 0.3 + g * 0.6 + b * 0.1 > 140; };
const inkOn = (hex, own) => (light(hex) ? (own && !light(own) ? own : "#3A3E42") : "#F4F1EA");

export function estateGate(kit, at, { name, year, way = 3.4, wide = 9, blocks = 5 }) {
  const c = cardOf(name, year, 12), p = kit.solid, F = place(at), { U, N } = F, out = mul(U, -1), walls = [], lights = [], half = Math.max(3, way) + 0.55, spare = Math.max(0.5, wide - half);
  const base = stone(c.stone), body = paint(c.wall, 0.35), trim = paint(c.accent, 0.35), dark = metal("#34373B"), warm = led("#FFE2B0", 1.4), text = (P, tall, most, back, glow) => board(kit, P, out, tall, complex(name), { ink: inkOn(back, c.ink), most, glow });
  const post = (b, w, l, top, look, foot = 0.9) => {
    block(p, F, 0, b, -SUNK, l + 0.12, w + 0.12, SUNK + foot, base, 0.03, 1, 2);
    block(p, F, 0, b, foot, l, w, top - foot, look, 0.03, 1, 2);
    wallBox(walls, F, 0, b, l, w);
  };
  let left = half, right = half, deep = 1.2; // 문주가 차지한 땅
  if (c.set === "old") {
    const w = Math.min(0.95, spare);
    for (const s of [-1, 1]) {
      post(s * (half + w / 2), w, w, 2.7, base, 0.35);
      block(p, F, 0, s * (half + w / 2), 2.7, w + 0.18, w + 0.18, 0.14, stone("#8F8C86"), 0.03, 1, 3);
      block(p, F, 0, s * (half + w / 2), 2.84, 0.34, 0.34, 0.34, led("#FFF0D0", 1.1), 0.08, 2, 2);
      lights.push([...F.P(0, s * (half + w / 2), 2.9), 0.5]);
    }
    const run = Math.min(4.4, spare - w - 0.1);
    if (run > 1.6) { // 이름을 새긴 담
      const b = half + w + run / 2;
      block(p, F, 0.1, b, -SUNK, 0.42, run, SUNK + 1.35, stone(c.stone), 0.03, 1, 2);
      block(p, F, 0.1, b, 1.35, 0.56, run + 0.08, 0.1, stone("#8F8C86"), 0.02, 1, 3);
      text(F.P(-0.13, b, 0.5), 0.6, run - 0.4, c.stone, 0.6);
      wallBox(walls, F, 0.1, b, 0.42, run);
      right = b + run / 2;
    } else { text(F.P(-w / 2 - 0.02, half + w / 2, 1.5), 0.42, w - 0.1, c.stone, 0.6); right += w; }
    left += w;
  } else if (c.set === "mid") {
    const w = Math.min(1.1, spare), top = CLEAR + 0.15, long = half * 2 + w * 2 + 0.5;
    for (const s of [-1, 1]) {
      post(s * (half + w / 2), w, 1.3, top, body, 1.1);
      for (const a of [-1, 1]) card(p, rect(F.P(a * 0.657, s * (half + w / 2), 2.9), N, UP, w * 0.34, 3), mul(U, a), trim);
    }
    block(p, F, 0, 0, top, 1.5, long, 0.95, trim, 0.04, 1, 3);
    const n = 7, rise = 0.55; // 가운데가 솟은 지붕
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * 2 - 1; block(p, F, 0, (t * long) / 2, top + 0.95, 1.7, long / n + 0.01, 0.16 + rise * (1 - t * t), body, 0, 1, 3); }
    text(F.P(-0.79, 0, top + 0.14), 0.68, half * 2 - 0.4, c.accent, 1.1);
    card(p, rect(F.P(0, 0, top - 0.01), U, N, 0.24, half * 2 - 0.6), [0, 0, -1], warm);
    lights.push([...F.P(0, -half / 2, top - 0.1), 0.6], [...F.P(0, half / 2, top - 0.1), 0.6]);
    left = right = half + w;
  } else {
    const lux = c.set === "lux", wall = Math.min(lux ? 4.2 : 2.8, spare), thin = Math.min(0.7, spare), top = CLEAR + 0.25, tall = lux ? 6.3 : 5.7, face = lux ? c.dark : c.wall, l = lux ? 3.4 : 2.6, look = lux ? stone(c.dark) : body, roof = lux ? stone(c.stone) : trim;
    const b0 = -half - thin, b1 = half + wall, mid = half + wall / 2;
    post(mid, wall, l, tall, look, 0.3); // 이름이 걸리는 벽
    post(-half - thin / 2, thin, l * 0.8, top, lux ? dark : body, 0.3);
    block(p, F, 0, (b0 + half) / 2, top, l, half - b0, tall - top - (lux ? 0.35 : 0), roof, 0.03, 1, 3);
    const inner = half * 2 - 0.3, slats = lux ? 11 : 7;
    for (let i = 0; i < slats; i++) block(p, F, (i / (slats - 1) - 0.5) * (l - 0.5), 0, top - 0.2, 0.1, inner, 0.2, wood(i % 2 ? "#B5A18D" : "#C4B09B"), 0, 1, 1); // 천장의 나무 살
    for (const a of [-1, 1]) card(p, rect(F.P(a * (l / 2 - 0.12), 0, top - 0.02), U, N, 0.1, inner), [0, 0, -1], warm);
    for (const a of [-1, 1]) for (const z of [0.25, 0.5]) card(p, rect(F.P(a * (l / 2 + 0.006), mid, tall * z), N, UP, wall - 0.06, 0.024), mul(U, a), dark); // 돌의 이음매
    if (wall > 1.8) card(p, rect(F.P(-l / 2 - 0.006, b1 - 0.16, tall * 0.5), N, UP, 0.12, tall * 0.92), out, trim);
    const words = name.split(" "), two = wall < 3.4 && words.length > 1 && name.length > 7, lines = two ? [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")] : [name];
    if (wall > 1.8) lines.forEach((line, i) => board(kit, F.P(-l / 2 - 0.03, mid, tall * 0.7 - i * 0.66), out, 0.72, line, { ink: inkOn(face, c.ink), most: wall - 0.35, glow: 1.2 }));
    else text(F.P(-l / 2 - 0.03, 0, top + 0.12), 0.7, half * 2 - 0.6, lux ? c.stone : c.accent, 1.2);
    if (c.logo && wall > 1.8) board(kit, F.P(-l / 2 - 0.03, 0, top + 0.16), out, 0.62, c.logo, { ink: inkOn(lux ? c.stone : c.accent, "#F4F1EA"), most: 4, glow: 1.2 });
    for (const s of [-1, 0, 1]) lights.push([...F.P(0, s * half * 0.6, top - 0.2), 0.7]);
    kit.glow?.line(F.P(-l / 2 - 0.03, b0, top + 0.05), F.P(-l / 2 - 0.03, half, top + 0.05), lux ? "gold" : "warm", { power: 0.8, size: 0.045, halo: 1.1 });
    kit.glow?.wash({ a: xy(F.P(-l / 2, half)), ux: N[0], uy: N[1], nx: out[0], ny: out[1] }, 0.1, wall - 0.1, F.P(0, 0, 0.1)[2], F.P(0, 0, tall)[2], lux ? "gold" : "warm", { power: 0.45, step: 1.4 });
    left = -b0;
    right = b1;
    deep = l;
  }
  if (blocks > 3 && spare > 2.6) guardBooth(kit, walls, lights, F, deep / 2 + 2.4, half + 1.35, 2.3, 2.1, 2.7, "#3A3E42", "#2C2E30", 0); // 경비실
  if (blocks > 3) for (const s of [-1, 1]) barrierGate(kit, walls, F, deep / 2 + 1.1, s * (half - 0.1), -s, half - 0.9);
  return { walls, lights, keep: [[-deep / 2 - 1.5, -left - 1], [deep / 2 + 4.5, -left - 1], [deep / 2 + 4.5, right + 1], [-deep / 2 - 1.5, right + 1]].map(([a, b]) => xy(F.P(a, b))) };
}
