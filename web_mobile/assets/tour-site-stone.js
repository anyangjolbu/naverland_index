// 돌로 지은 서양식 건물의 꼴: 줄지은 둥근 기둥, 처마 돌림띠, 삼각 박공, 난간, 둥근 지붕과 뾰족지붕, 넓은 돌계단
import { rect } from "./tour-mason.js?v=20261227bangbae2";
import { inset, long, mix, out, shift } from "./tour-site-kit.js?v=20261227bangbae2";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae2";

export const STONE = paint("#CDC5B6", MADE.stone), VERDE = paint("#5E7A6C"), IRON = paint("#2B2D2C");

// 주춧돌과 주두가 있는 기둥
export function pillar(m, a, b, r, low, high, skin = STONE) {
  if (m.lod > 1) { m.box(a, b, r * 1.8, r * 1.8, low, high, skin); return; }
  m.lathe(a, b, [[r * 1.25, low + 0.3], [r, low + 0.55], [r * 0.86, high - r * 1.1]], skin, { n: m.lod ? 6 : 14, smooth: true });
  m.box(a, b, r * 2.7, r * 2.7, low, low + 0.3, skin); m.box(a, b, r * 2.6, r * 1.9, high - r * 1.1, high - r * 0.45, skin); m.box(a, b, r * 2.8, r * 2.5, high - r * 0.45, high, skin);
  if (!m.lod) { const [x, y] = m.at([a, b]); m.posts.push([x, y, r, high + m.base]); }
}
export const row = (m, p, q, n, r, low, high, skin) => { for (let i = 0; i < n; i++) { const [a, b] = mix(p, q, n > 1 ? i / (n - 1) : 0.5); pillar(m, a, b, r, low, high, skin); } };

// 처마의 돌림띠: 벽 밖으로 두 번 내민다
export function cornice(m, ring, h, tall, skin, reach = 0.6) {
  if (m.lod > 1) { m.ring(ring, h, h + tall, skin); return; }
  const low = inset(ring, -reach * 0.45), high = inset(ring, -reach);
  m.ring(ring, h, h + tall * 0.6, skin); m.prism(low, h + tall * 0.6, h + tall * 0.8, skin, skin, { under: skin }); m.prism(high, h + tall * 0.8, h + tall, skin, skin, { under: skin });
}

// 옥상 난간과 그 위의 돌 단지
export function crown(m, ring, h, { tall = 1.1, skin = "empireRail", cap = STONE, urns = 0 } = {}) {
  if (m.lod > 1) return;
  m.ring(ring, h, h + tall, skin); m.ring([...inset(ring, 0.35)].reverse(), h, h + tall, skin);
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], d = out(a, b, -0.4), e = out(a, b, 0.05); m.plate([[...shift(a, e), h + tall], [...shift(b, e), h + tall], [...shift(b, d), h + tall], [...shift(a, d), h + tall]], cap);
    if (!m.lod && urns) { const n = Math.max(1, Math.round(long(a, b) / urns)); for (let k = 0; k < n; k++) { const [x, y] = shift(mix(a, b, k / n), out(a, b, -0.2)); m.box(x, y, 0.6, 0.6, h, h + tall + 0.15, cap); m.lathe(x, y, [[0.14, h + tall + 0.15], [0.32, h + tall + 0.6], [0.2, h + tall + 0.95], [0, h + tall + 1.2]], cap, { n: 7, smooth: true }); } } });
}

// 삼각 박공: 앞을 -b로 보고 a0에서 a1까지, 앞면은 b, 뒤로 deep만큼
export function pediment(m, a0, a1, b, h, rise, deep, skin, { roof = "deonRoof" } = {}) {
  const c = (a0 + a1) / 2, e = 0.5; m.plate([[a0, b, h], [a1, b, h], [c, b, h + rise]], skin); if (m.lod > 1) return;
  for (const [p, q] of [[a0, c], [c, a1]]) { const [hp, hq] = p === c ? [h + rise, h] : [h, h + rise], s = p === c ? 1 : -1, over = s > 0 ? [p, q + e, hp, hq - (e * rise) / (c - a0)] : [p - e, q, hp - (e * rise) / (c - a0), hq];
    const [x0, x1, y0, y1] = over; m.plate([[x0, b - 0.6, y0 + 0.5], [x1, b - 0.6, y1 + 0.5], [x1, b + deep, y1 + 0.5], [x0, b + deep, y0 + 0.5]], roof); m.plate([[x0, b - 0.6, y0], [x1, b - 0.6, y1], [x1, b - 0.6, y1 + 0.5], [x0, b - 0.6, y0 + 0.5]], skin); m.plate([[x0, b, y0], [x1, b, y1], [x1, b - 0.6, y1], [x0, b - 0.6, y0]], skin); }
  if (!m.lod) { m.plate([[a1, b + deep, h], [a0, b + deep, h], [c, b + deep, h + rise]], skin); }
}

// 넓은 돌계단. b0은 위쪽 끝, b1은 땅에 닿는 아래쪽 끝, h는 높이. 양옆에 낮은 돌담
export function stairs(m, a0, a1, b0, b1, h, { skin = "gidan", cheek = 0.7, step = 0.32 } = {}) {
  const n = m.lod ? 1 : Math.max(2, Math.round(h / step)), s = Math.sign(b1 - b0);
  if (n === 1) m.plate(s < 0 ? [[a0, b1, 0], [a1, b1, 0], [a1, b0, h], [a0, b0, h]] : [[a1, b1, 0], [a0, b1, 0], [a0, b0, h], [a1, b0, h]], skin);
  else for (let k = 0; k < n; k++) { const y0 = b0 + ((b1 - b0) * k) / n, y1 = b0 + ((b1 - b0) * (k + 1)) / n, top = h * (1 - (k + 1) / n), r = rect(a0, Math.min(y0, y1), a1, Math.max(y0, y1)); m.cap(r, top + 0.01, skin); s < 0 ? m.wall([a0, y0], [a1, y0], top, top + h / n, skin) : m.wall([a1, y0], [a0, y0], top, top + h / n, skin); m.deck(r, top + 0.05); }
  if (cheek && m.lod < 2) for (const [x, d] of [[a0, -cheek], [a1, cheek]]) { const r = rect(Math.min(x, x + d), Math.min(b0, b1), Math.max(x, x + d), Math.max(b0, b1)), at = (b) => (h * (b - b1)) / (b0 - b1) + 0.35; r.forEach((p, i) => { const q = r[(i + 1) % 4]; m.wall(p, q, -1, at(p[1]), skin, { lowB: -1, highB: at(q[1]) }); }); m.plate(r.map((p) => [...p, at(p[1])]), STONE); }
}

// 둥근 지붕(돔). 아래 반지름 r, 솟은 높이 rise, 꼭대기의 작은 탑 top
export function dome(m, a, b, r, h, rise, skin = VERDE, { top = 0, n = 24, squash = 1 } = {}) {
  const k = m.lod > 1 ? 3 : m.lod ? 5 : 8, line = Array.from({ length: k + 1 }, (_, i) => { const t = ((i / k) * Math.PI) / 2; return [Math.max(i === k ? 0 : 0.01, Math.cos(t) * r), h + Math.sin(t) * rise]; });
  m.lathe(a, b, line, skin, { n: m.lod > 1 ? 10 : m.lod ? 14 : n, smooth: true, squash });
  if (top && m.lod < 2) m.lathe(a, b, [[r * 0.16, h + rise - 0.1], [r * 0.16, h + rise + top * 0.45], [r * 0.22, h + rise + top * 0.5], [0.04, h + rise + top]], skin, { n: 8 });
}

// 네 모나 여덟 모의 뾰족지붕
export function spire(m, ring, h, rise, skin, { cross = 0, metal = IRON } = {}) {
  const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]); ring.forEach((p, i) => m.plate([[...p, h], [...ring[(i + 1) % ring.length], h], [...c, h + rise]], skin));
  if (cross && m.lod < 2) { m.rod([...c, h + rise - 0.2], [...c, h + rise + cross], 0.07, metal, { sides: 4 }); m.box(c[0], c[1], cross * 0.55, 0.12, h + rise + cross * 0.55, h + rise + cross * 0.68, metal); }
}
// 맞배지붕: 용마루가 a쪽으로 놓인다. 처마는 eave만큼 나오고 박공은 벽의 겉감으로 막는다
export function gable(m, a0, b0, a1, b1, h, rise, skin, { eave = 0.5, wall = null, thick = 0.25 } = {}) {
  const c = (b0 + b1) / 2, half = (b1 - b0) / 2, e = (eave * rise) / half;
  m.plate([[a0 - eave * 0.6, b0 - eave, h - e], [a1 + eave * 0.6, b0 - eave, h - e], [a1 + eave * 0.6, c, h + rise], [a0 - eave * 0.6, c, h + rise]], skin); m.plate([[a1 + eave * 0.6, b1 + eave, h - e], [a0 - eave * 0.6, b1 + eave, h - e], [a0 - eave * 0.6, c, h + rise], [a1 + eave * 0.6, c, h + rise]], skin);
  if (wall) { m.plate([[a1, b0, h], [a1, b1, h], [a1, c, h + rise]], wall); m.plate([[a0, b1, h], [a0, b0, h], [a0, c, h + rise]], wall); }
  if (m.lod < 2) for (const [p, q] of [[b0 - eave, 1], [b1 + eave, -1]]) { const l = [a0 - eave * 0.6, p], r = [a1 + eave * 0.6, p]; q > 0 ? m.wall(l, r, h - e - thick, h - e, skin) : m.wall(r, l, h - e - thick, h - e, skin); m.plate([[l[0], p, h - e - thick], [l[0], c, h + rise - thick], [r[0], c, h + rise - thick], [r[0], p, h - e - thick]], wall || skin, { both: true, dim: 0.2 }); }
}
// 모임지붕
export function hip(m, a0, b0, a1, b1, h, rise, skin, { eave = 0.5 } = {}) {
  const r = rect(a0 - eave, b0 - eave, a1 + eave, b1 + eave), w = r[1][0] - r[0][0], d = r[2][1] - r[1][1], ca = (a0 + a1) / 2, cb = (b0 + b1) / 2, k = Math.abs(w - d) / 2, p = w >= d ? [[ca - k, cb], [ca + k, cb]] : [[ca, cb - k], [ca, cb + k]], [s, t] = p.map((x) => [...x, h + rise]), v = r.map((x) => [...x, h]);
  if (w >= d) { m.plate([v[0], v[1], t, s], skin); m.plate([v[1], v[2], t], skin); m.plate([v[2], v[3], s, t], skin); m.plate([v[3], v[0], s], skin); } else { m.plate([v[0], v[1], s], skin); m.plate([v[1], v[2], t, s], skin); m.plate([v[2], v[3], t], skin); m.plate([v[3], v[0], s, t], skin); }
  if (m.lod < 2) m.cap(r, h - 0.02, skin, { down: true, dim: 0.3 });
}
