// 더현대 서울의 안: 서쪽 문으로 들면 유리 천장까지 트인 워터폴 가든이다. 흰 물결 발코니가 다섯 층을 두르고, 에스컬레이터로 5층 사운즈 포레스트까지 오른다.
// 검은 못과 흰 물그릇, 가는 물줄기의 폭포, 떠 있는 둥근 화단, 5층의 잔디와 나무와 둥근 정자, 천막 같은 흰 천장과 붉은 뼈대는 공개된 사진의 모습을 따랐다.
import { box4, dice, skin } from "./tour-nook.js?v=20261226inside17";
import * as D from "./tour-decor.js?v=20261226inside17";

// 문은 겉모습(tour-site-yeouido.js의 hyundai)에서 처마 밑으로 들어간 서쪽 가게 벽 [a -53.1, b 0]
export const SITE = {
  name: "더현대 서울", short: "더현대", at: [-5832.77, 2143.19], n: [-0.7864, -0.6177], wide: 12, tall: 4, porch: 3.3,
  sure: "실제: 흰 물결 발코니와 유리 난간, 검은 못과 흰 물그릇, 가는 물줄기로 떨어지는 12m 폭포(3층에서 1층), 가는 기둥 위의 둥근 화단, 5층의 잔디와 나무와 둥근 정자, 붉은 뼈대의 흰 천막 천장과 유리 띠(공개된 사진과 기사). 어림: 층높이와 발코니의 굽은 꼴, 에스컬레이터의 자리, 가게의 모습과 이름(지어낸 것), 사운즈 포레스트의 넓이와 찻집, 이 문에서 워터폴 가든까지의 거리",
};

const C = [0, 40], L = [0, 6, 12, 16.8, 21.6], SLAB = 1.1, TOP = 33, K = 72, X = 30, Y0 = 6, Y1 = 71, R = 10, E = 4.8, FX = 20, FY = 101; // 빈 곳의 가운데, 층의 높이, 판의 두께, 천장, 벽의 반폭과 앞뒤와 모서리, 입구 높이, 사운즈 포레스트
const LAND = [null, [46.4, 50.6], [29.4, 33.6], [46.4, 50.6], [29.4, 33.6]], EX = -9.6, EA = -10.6, EB = -12.6; // 층마다 에스컬레이터가 닿는 발판의 앞뒤, 그 끝, 두 줄의 자리

const white = skin("#F3F3F0", "plain", { gloss: 0.25 }), stone = skin("#D8D6D0", "stone", { gloss: 0.6 }), floor = skin("#DAD7D0", "tile", { gloss: 0.55, size: 1.2 }), ceil = skin("#E6E5E1"), glow = skin("#FFF6E6", "plain", { emit: 0.9 }), steel = skin("#B9BDBF", "metal", { gloss: 0.6 }), wood = skin("#B98D62", "grain", { gloss: 0.3 }), dark = skin("#2C2E30", "plain", { gloss: 0.4 }), water = skin("#15191C", "plain", { gloss: 1 }), stream = skin("#EAF4FA", "plain", { gloss: 0.8, emit: 0.35 }), speck = skin("#B7B2A8", "stone", { gloss: 0.3 });
const rib = skin("#F1F2F0", "ribs", { gloss: 0.2 }), grass = skin("#4E7B36", "leaf"), soil = skin("#4A3B2C"), sky = skin("#CFE6F7", "plain", { emit: 0.95, gloss: 0.4 }), tent = skin("#EFEDE8", "plain", { emit: 0.25 }), red = skin("#8E2A2C", "metal", { gloss: 0.4 }), slate = skin("#5E6B78", "metal", { gloss: 0.3 }), bark = skin("#7A6650");

const TAU = Math.PI * 2, wrap = (i) => ((i % K) + K) % K;
const edge = (l) => Array.from({ length: K }, (_, i) => { // 층마다 조금씩 다르게 굽은 발코니의 끝
  const t = (i / K) * TAU, c = Math.cos(t), s = Math.sin(t), r = 1 / (Math.abs(c / 17) ** 2.7 + Math.abs(s / (s < 0 ? 26.5 : 21)) ** 2.7) ** (1 / 2.7), w = 1 + 0.045 * Math.sin(3 * t + l * 1.9) + 0.02 * Math.sin(5 * t - l), push = l === 4 ? 1 - 0.3 * Math.exp(-(((t - Math.PI / 2) / 0.62) ** 2)) : 1;
  return [C[0] + c * r * w * push, C[1] + s * r * w * push];
});
const VOID = L.map((_, l) => (l ? edge(l) : null));
const wallRing = (() => { const out = []; for (const [x, y, a] of [[X - R, Y1 - R, 0], [-X + R, Y1 - R, 90], [-X + R, Y0 + R, 180], [X - R, Y0 + R, 270]]) for (let i = 0; i <= 6; i++) { const t = ((a + i * 15) * Math.PI) / 180; out.push([x + Math.cos(t) * R, y + Math.sin(t) * R]); } return out; })();
const rim = Array.from({ length: K }, (_, i) => { // 벽 뒤로 조금 넘긴 바닥의 끝
  const t = (i / K) * TAU, u = [Math.cos(t), Math.sin(t)]; let best = 99; for (let j = 0; j < wallRing.length; j++) { const a = wallRing[j], b = wallRing[(j + 1) % wallRing.length], e = [b[0] - a[0], b[1] - a[1]], w = [a[0] - C[0], a[1] - C[1]], d = u[0] * e[1] - u[1] * e[0]; if (Math.abs(d) < 1e-9) continue; const r = (w[0] * e[1] - w[1] * e[0]) / d, q = (w[0] * u[1] - w[1] * u[0]) / d; if (r > 0 && q >= -1e-6 && q <= 1 + 1e-6) best = Math.min(best, r); } return [C[0] + u[0] * (best + 0.2), C[1] + u[1] * (best + 0.2)];
});
const inward = (P, i) => { const a = P[wrap(i - 1)], b = P[wrap(i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
// 닫힌 길을 따라 옆모습 [안쪽으로 나온 길이, 높이](아래에서 위로)을 두른 면. 빈 곳에서 보인다
function loop(n, P, prof, s, skip = () => false) {
  const turn = prof.map((_, i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }), ids = [];
  for (let j = 0; j <= K; j++) { const p = P[wrap(j)], N = inward(P, wrap(j)); ids.push(prof.map(([o, h], i) => n.dot([p[0] + N[0] * o, p[1] + N[1] * o, h], [N[0] * turn[i][0], N[1] * turn[i][0], turn[i][1]], j * 1.5, h, s))); }
  for (let j = 0; j < K; j++) if (!skip(j)) for (let i = 0; i + 1 < prof.length; i++) n.heap.quad(ids[j + 1][i], ids[j][i], ids[j][i + 1], ids[j + 1][i + 1]);
}
function ring(n, P, Q, h, s, down = false) { // 두 길 사이의 바닥이나 천장
  const parts = 2, ids = Array.from({ length: K + 1 }, (_, j) => Array.from({ length: parts + 1 }, (_, i) => { const a = P[wrap(j)], b = Q[wrap(j)], t = i / parts, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; return n.dot([x, y, h], [0, 0, down ? -1 : 1], x, y, s); }));
  for (let j = 0; j < K; j++) for (let i = 0; i < parts; i++) { const q = [ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]]; n.heap.quad(...(down ? q.reverse() : q)); }
}

export function build(n) {
  n.step = 3;
  const gate = n.room("입구", box4(-9, 0, 9, Y0), { high: E, dark: true }); entry(n);
  const hall = n.room("워터폴 가든", wallRing, { high: TOP, dark: true }); shell(n); for (let l = 1; l < 5; l++) balcony(n, l); moving(n); garden(n); ground(n); roof(n); green(n);
  const wood5 = n.room("사운즈 포레스트", box4(-FX, Y1, FX, FY), { floor: L[4], high: TOP - L[4], dark: true }); forest(n);
  n.link(gate, hall, 60); n.link(hall, wood5, 300); n.in(gate);
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 4.4, tall: 2.8, face: [SITE.wide, SITE.tall] });
  return n;
}

// ── 입구 ───────────────────────────────────────────────────

function entry(n) {
  const G = SITE.wide / 2, T = 2.8, g = 2.2, W = 9, y1 = Y0;
  n.flat(box4(-W, 0.25, W, y1 + 0.3), 0, floor); n.flat(box4(-G, 0, G, 0.25), 0, dark); n.flat(box4(-W, 0.25, W, y1), E, ceil, { down: true });
  n.wall([-W, 0.25], [W, 0.25], 0, E, white, [[W - G, W + G, 0, SITE.tall]]); n.wall([W, 0.25], [W, y1], 0, E, white); n.wall([-W, y1], [-W, 0.25], 0, E, white);
  for (const e of [-1, 1]) { n.sheet(...(e > 0 ? [[G, 0, 0], [G, 0.25, 0], [G, 0.25, SITE.tall], [G, 0, SITE.tall]] : [[-G, 0.25, 0], [-G, 0, 0], [-G, 0, SITE.tall], [-G, 0.25, SITE.tall]]), steel); n.bar([e * G, 0], [e * G, 0.25], 0, SITE.tall); } n.sheet([-G, 0.25, SITE.tall], [G, 0.25, SITE.tall], [G, 0, SITE.tall], [-G, 0, SITE.tall], steel);
  const pane = (x0, x1, y, h0, h1) => { for (const [a, b, c, d] of [[x0, h0, x0 + 0.05, h1], [x1 - 0.05, h0, x1, h1], [x0, h0, x1, h0 + 0.1], [x0, h1 - 0.06, x1, h1]]) n.box(a, y - 0.025, b, c, y + 0.025, d, steel, { faces: d - b > c - a ? "NSEW" : "NSTB" }); n.clear([x0 + 0.05, y], [x1 - 0.05, y], h0 + 0.1, h1 - 0.06, "#B4C2C2"); };
  for (const e of [-1, 1]) { pane(Math.min(e * g, e * 4.1), Math.max(e * g, e * 4.1), 0.1, 0, T); pane(Math.min(e * 4.1, e * G), Math.max(e * 4.1, e * G), 0.1, 0, T); n.bar([e * G, 0.1], [e * g, 0.1], 0, T); }
  n.box(-G, 0.03, T, G, 0.17, T + 0.14, steel, { faces: "NSTB" }); for (let i = 0; i < 5; i++) pane(-G + i * 2.4, -G + (i + 1) * 2.4, 0.1, T + 0.14, SITE.tall);
  n.leaf("gateL", { slide: [-g + 0.1, 0], stop: [[-g, 0.15], [0, 0.15]], gate: true }, () => { pane(-g, -g / 2, 0.17, 0, T); pane(-g / 2, 0, 0.17, 0, T); }); n.leaf("gateR", { slide: [g - 0.1, 0], stop: [[0, 0.15], [g, 0.15]], gate: true }, () => { pane(0, g / 2, 0.17, 0, T); pane(g / 2, g, 0.17, 0, T); });
  n.pane([-G, 0.02], [G, 0.02], 0.05, SITE.tall, { glass: false, panes: 5, open: 0.86, sky: 0.45 });
  n.box(-3, 0.5, 0, 3, 2.4, 0.012, skin("#5C5F61", "rug"), { faces: "T" });
  for (const e of [-1, 1]) { n.put(e * W, 3.2, 0, e * 90, () => { n.box(-2.6, 0, 0.5, 2.6, 0.08, 3.6, wood, { faces: "NEWTB" }); n.sign(0, 0.1, 2.7, 3.4, 0.5, e < 0 ? "워터폴 가든" : "사운즈 포레스트 5층", { ink: "#FFFFFF", weight: 700 }); n.sign(0, 0.1, 1.9, 3, 0.26, e < 0 ? "Waterfall Garden 1F" : "Sounds Forest 5F", { ink: "#F4E9D8" }); }); n.put(e * 7.9, 1.2, 0, 0, () => D.plant(n, 2, 0.4)); }
  for (const x of [-4.5, 4.5]) for (const y of [2, 4.6]) n.lamp(x, y, E - 0.02, { wide: 3, deep: 0.3, power: 9, warm: 0.3 });
}

// ── 둘레 벽과 가게 ─────────────────────────────────────────

const NAMES = ["향수", "시계", "가죽", "안경", "문구", "그릇", "꽃집", "책방", "운동화", "모자", "찻집", "옷방", "가구", "음반", "빵집", "향초"];
function shell(n) {
  const roll = dice(77), N = wallRing.length; n.flat(wallRing, 0, stone, { step: 4 });
  let shop = 0;
  for (let l = 0; l < 5; l++) { const low = L[l], high = l < 4 ? L[l + 1] - SLAB + 0.05 : TOP; for (let j = 0; j < N; j++) {
    const a = wallRing[j], b = wallRing[(j + 1) % N], long = Math.hypot(b[0] - a[0], b[1] - a[1]); if (long < 0.01) continue;
    const north = a[1] > Y1 - 0.01 && b[1] > Y1 - 0.01, south = a[1] < Y0 + 0.01 && b[1] < Y0 + 0.01, flat = long > 12;
    if (north && l === 4) continue; // 5층의 뒤는 숲으로 트인다
    const holes = [], count = flat ? Math.floor((long - 1) / 6.7) : 0, w = 5.5, gap = count ? long / count : 0, tall = Math.min(3.7, high - low - 0.5);
    for (let i = 0; i < count; i++) { const m = gap * (i + 0.5); if (south && l === 0 && Math.abs(m - long / 2) < 12) continue; holes.push([m - w / 2, m + w / 2, low, low + tall]); }
    const open = south && l === 0 ? [[long / 2 - 9, long / 2 + 9, 0, E]] : [];
    n.wall(a, b, low, high, l === 4 ? rib : white, [...holes, ...open], { stop: false, step: 4 }); const u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], P = (s) => [a[0] + u[0] * s, a[1] + u[1] * s];
    if (open.length) { n.bar(a, P(long / 2 - 9), low, high); n.bar(P(long / 2 + 9), b, low, high); n.bar(a, b, E, high); } else n.bar(a, b, low, high);
    for (const [s, t] of holes) { const m = (s + t) / 2, p = P(m); n.put(p[0], p[1], low, Math.atan2(u[1], u[0]) * 180 / Math.PI, () => store(n, w, tall, roll, NAMES[shop++ % NAMES.length], l)); }
  } }
}
// 벽에 파인 가게 하나. 들어가지는 않는다
function store(n, w, h, roll, name, l) {
  const W = w / 2, d = 2.2, tone = [["#E9E2D6", "plain"], ["#C9A77E", "grain"], ["#D9DAD8", "plain"], ["#8F6B4D", "grain"], ["#C4CCC6", "plain"], ["#3A3E42", "plain"]][Math.floor(roll() * 6)], back = skin(tone[0], tone[1], { gloss: 0.2 }), hue = ["#B5523F", "#2F4C63", "#D8B25A", "#6A7F5F", "#E9E6DF", "#46403B", "#A9BCC9", "#C98D9A"];
  n.sheet([W, -d, 0], [-W, -d, 0], [-W, -d, h], [W, -d, h], back); n.sheet([-W, -d, 0], [-W, 0, 0], [-W, 0, h], [-W, -d, h], back); n.sheet([W, 0, 0], [W, -d, 0], [W, -d, h], [W, 0, h], back); n.sheet([-W, -d, 0.01], [W, -d, 0.01], [W, 0, 0.01], [-W, 0, 0.01], wood); n.sheet([-W, 0, h], [W, 0, h], [W, -d, h], [-W, -d, h], ceil); n.sheet([-W + 0.4, -0.7, h - 0.02], [W - 0.4, -0.7, h - 0.02], [W - 0.4, -1.1, h - 0.02], [-W + 0.4, -1.1, h - 0.02], glow);
  for (const k of l > 1 && l < 4 ? [1.2] : [0.95, 1.75]) { n.box(-W + 0.4, -d, k, W - 0.4, -d + 0.4, k + 0.05, white, { faces: "NT" }); for (let x = -W + 0.7; x < W - 0.7; x += 0.85) if (roll() < 0.62) { const t = 0.16 + roll() * 0.42, q = 0.14 + roll() * 0.16; n.box(x - q, -d + 0.08, k + 0.05, x + q, -d + 0.32, k + 0.05 + t, skin(hue[Math.floor(roll() * hue.length)], "plain", { gloss: 0.3 }), { faces: "NT" }); } }
  const c = roll() * 1.6 - 0.8; n.box(c - 0.8, -1.3, 0, c + 0.8, -0.7, 0.85, tone[0] === "#3A3E42" ? wood : dark, { faces: "NEWT" });
  for (const e of [-1, 1]) n.box(e * (W - 0.03) - 0.03, -0.06, 0, e * (W - 0.03) + 0.03, 0.03, h, dark, { faces: "N" }); n.box(-W, -0.06, h - 0.55, W, 0.05, h, dark, { faces: "N" }); if (l === 0 || roll() < 0.12) n.sign(0, 0.06, h - 0.27, 1.5, 0.36, name, { ink: "#FFF4DE", glow: 0.8, weight: 700 });
}

// ── 흰 물결 발코니 ─────────────────────────────────────────

const outside = (a, b, range) => { // 발판이 닿는 자리를 뺀 난간의 토막
  if (!range || (a[0] + b[0]) / 2 > 0) return [[a, b]]; const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], cut = range.map((y) => (y - a[1]) / (b[1] - a[1] || 1e-9)).sort((p, q) => p - q), s = Math.max(0, cut[0]), t = Math.min(1, cut[1]); if (t <= 0 || s >= 1) return [[a, b]];
  return [s > 0.02 ? [a, at(s)] : null, t < 0.98 ? [at(t), b] : null].filter(Boolean);
};
const rail = (n, a, b, h) => { // 유리 난간. a에서 b로 갈 때 왼쪽이 빈 곳
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], q = (p, o) => [p[0] + m[0] * o, p[1] + m[1] * o];
  n.clear(q(a, -0.1), q(b, -0.1), h + 0.1, h + 1.06, "#B9CCCB"); n.rod([...q(a, -0.1), h + 1.1], [...q(b, -0.1), h + 1.1], 0.032, wood, { n: 4, cap: false }); n.stop([q(a, 0.02), q(b, 0.02), q(b, -0.2), q(a, -0.2)], h + 1.12, h - 0.2);
};
function balcony(n, l) {
  const P = VOID[l], h = L[l], range = LAND[l];
  ring(n, P, rim, h, l === 4 ? floor : stone); ring(n, P, rim, h - SLAB, ceil, true); n.deck([...rim, rim[0], P[0], ...P.slice().reverse()], h);
  loop(n, P, [[-0.7, h - SLAB], [-0.3, h - SLAB], [-0.06, h - SLAB + 0.14], [0, h - SLAB + 0.4], [0, h - 0.06], [-0.12, h + 0.1], [-0.3, h + 0.09]], white); loop(n, P, [[-1.15, h - SLAB - 0.012], [-0.95, h - SLAB - 0.012]], glow);
  for (let i = 0; i < K; i++) for (const [a, b] of outside(P[i], P[wrap(i + 1)], range)) rail(n, a, b, h);
  // 둥근 기둥과 천장등
  for (let i = 0; i < 12; i++) { const j = 3 + i * 6, a = P[j], N = inward(P, j), x = a[0] - N[0] * 3, y = a[1] - N[1] * 3, low = L[l - 1]; if (y < 20 && Math.abs(x) < 9) continue; if (l > 1 && LAND[l - 1] && x < 0 && y > LAND[l - 1][0] - 1 && y < LAND[l - 1][1] + 1) continue; n.lathe(x, y, [[0.46, low], [0.46, h - SLAB]], speck, { n: 9 }); n.stop(Array.from({ length: 6 }, (_, k) => [x + Math.cos((k * TAU) / 6) * 0.48, y + Math.sin((k * TAU) / 6) * 0.48]), h - SLAB, low); }
  for (let i = 0; i < 8; i++) { const j = Math.round((i + 0.5) * (K / 8)), a = P[wrap(j)], b = rim[wrap(j)]; n.lamp((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, h - SLAB - 0.02, { wide: 1.2, deep: 1.2, power: 15, warm: 0.3 }); }
  // 에스컬레이터가 닿는 발판
  const side = (x) => P.reduce((m, p) => (p[0] < 0 && Math.abs(p[1] - x) < Math.abs(m[1] - x) ? p : m), [0, -99])[0]; const [y0, y1] = range, X0 = Math.min(side(y0), side(y1)) - 0.6, H = h + 0.012, up = l % 2 === 1, mouth = up ? y0 : y1, far = up ? y1 : y0;
  n.box(X0, y0, h - 0.7, EX, y1, H, white, { faces: "NSEB", step: 4 }); n.flat(box4(X0, y0, EX, y1), H, l === 4 ? floor : stone); n.deck(box4(X0, y0, EX, y1), H);
  up ? rail(n, [side(far), far], [EX, far], h) : rail(n, [EX, far], [side(far), far], h); rail(n, [EX, y1], [EX, y0], h);
  const gaps = [[side(mouth), EB - 0.72], [EB + 0.72, EA - 0.72], ...(l === 4 ? [[EA - 0.72, EX]] : [[EA + 0.72, EX]])]; for (const [a, b] of gaps) if (b - a > 0.05) up ? rail(n, [b, mouth], [a, mouth], h) : rail(n, [a, mouth], [b, mouth], h);
}
function moving(n) { // 두 줄로 엇갈려 오르는 에스컬레이터
  for (let l = 0; l < 4; l++) { const rise = L[l + 1] - L[l], long = 12.8, up = l % 2 === 0; n.put(up ? EA : EB, up ? 33.6 : 46.4, L[l] + (l ? 0.012 : 0), up ? 0 : 180, () => { D.escalator(n, { wide: 1, rise, long, hex: "#E4E6E6" }); for (const e of [-1, 1]) { const x = e * 0.6; for (const [a, p, b, q] of [[0, 0, 1.2, 0], [1.2, 0, long - 1.2, rise], [long - 1.2, rise, long, rise]]) { n.sheet([x, a, p + 0.16], [x, b, q + 0.16], [x, b, q + 0.92], [x, a, p + 0.92], skin("#B9CCCB", "plain", { gloss: 1 }), { heap: n.glass }); n.rod([x, a, p + 0.95], [x, b, q + 0.95], 0.035, dark, { n: 6, cap: false }); } } if (!l) for (const [a, b, t] of [[3.8, 5, 0.7], [5, 6.4, 1.3]]) n.stop(box4(-0.7, a, 0.7, b), t); }); }
}

// ── 1층: 못과 폭포와 떠 있는 화단 ──────────────────────────

const POOL = { x: 5, y: 45, a: 8.6, b: 10.4 }, TRAY = { x: 5, y: 52.5, a: 7.2, b: 11.2, h: L[2] };
const pot = (n, x, y, a, b, h, seed) => { const k = b / a; n.lathe(x, y, [[a, h], [a + 0.12, h + 0.3], [a + 0.06, h + 0.48], [a - 0.12, h + 0.48], [a - 0.16, h + 0.3]], white, { n: 24, squash: k }); n.lathe(x, y, [[a - 0.14, h + 0.36], [0, h + 0.42]], soil, { n: 20, squash: k }); const roll = dice(seed); for (let i = 0; i < 9; i++) { const t = roll() * TAU, r = Math.sqrt(roll()) * (a - 0.4); bush(n, x + Math.cos(t) * r, y + Math.sin(t) * r * k, h + 0.36, 0.28 + roll() * 0.3, seed + i); } };
function pond(n, x, y, a, b) { // 두 겹의 흰 테를 두른 검은 못
  const k = b / a; n.lathe(x, y, [[a + 1.1, 0], [a + 1.05, 0.3], [a + 0.9, 0.38], [a + 0.52, 0.4], [a + 0.5, 0.78], [a + 0.36, 0.88], [a + 0.1, 0.88], [a, 0.78], [a, 0.5]], white, { n: 48, squash: k }); n.lathe(x, y, [[a + 0.02, 0.56], [a * 0.55, 0.56], [0, 0.56]], water, { n: 36, squash: k }); n.stop(Array.from({ length: 28 }, (_, i) => [x + Math.cos((i / 28) * TAU) * (a + 1), y + Math.sin((i / 28) * TAU) * (a + 1) * k]), 0.9);
}
function garden(n) {
  const { x, y, a, b } = POOL; pond(n, x, y, a, b); pot(n, x - 4.6, y - 3.4, 1.9, 1.5, 0.56, 5); pot(n, x + 5.2, y + 1.6, 1.2, 1.5, 0.56, 9);
  n.lathe(x, y, [[a * 0.62, 0.56], [a * 0.62, 0.72], [a * 0.36, 0.72]], water, { n: 26, from: 205, to: 335, squash: b / a });
  // 3층 발코니에서 내민 물그릇. 그 앞 가장자리에서 물이 떨어진다
  const t = TRAY, k = t.b / t.a, h = t.h; n.lathe(t.x, t.y, [[0, h - 1.6], [t.a * 0.6, h - 1.55], [t.a - 0.5, h - 1.35], [t.a - 0.1, h - 1], [t.a, h - 0.6], [t.a, h + 0.28], [t.a - 0.1, h + 0.36], [t.a - 0.3, h + 0.36], [t.a - 0.34, h + 0.1]], white, { n: 52, from: 176, to: 364, squash: k }); n.lathe(t.x, t.y, [[t.a - 0.32, h + 0.16], [0, h + 0.16]], water, { n: 32, from: 176, to: 364, squash: k });
  n.stop(Array.from({ length: 21 }, (_, i) => { const q = ((176 + (188 * i) / 20) * Math.PI) / 180; return [t.x + Math.cos(q) * t.a, t.y + Math.sin(q) * t.b]; }), h + 1.1, h - 1.6);
  n.lathe(x + 0.6, y + 1.4, [[0.62, 0.5], [0.62, h - 1.4]], white, { n: 20 }); pot(n, t.x - 0.4, t.y - 5.6, 4.4, 1.5, h + 0.1, 21); for (const [dx, tall, s] of [[-3, 4.6, 3], [-0.2, 5.4, 8], [2.8, 4.2, 13]]) n.put(t.x + dx, t.y - 5.6, h + 0.5, 0, () => tree(n, tall, s));
  for (let i = 0; i <= 104; i++) { const q = ((198 + (144 * i) / 104) * Math.PI) / 180, c = Math.cos(q), s = Math.sin(q), px = t.x + c * (t.a - 0.55), py = t.y + s * (t.b - 0.8), l = Math.hypot(c / t.a, s / t.b), u = [-(s / t.b) / l, c / t.a / l], w = 0.022, top = h - 1.3; if (((px - x) / a) ** 2 + ((py - y) / b) ** 2 > 0.97) continue; const A = [px - u[0] * w, py - u[1] * w], B = [px + u[0] * w, py + u[1] * w]; n.sheet([...A, 0.56], [...B, 0.56], [...B, top], [...A, top], stream); n.sheet([...B, 0.56], [...A, 0.56], [...A, top], [...B, top], stream); }
  // 가는 기둥 셋 위에 뜬 둥근 화단
  const p = { x: 4.6, y: 26, h: 8.4 }; pond(n, p.x, p.y, 4.6, 3.2); n.lathe(p.x, p.y, [[0, p.h - 0.62], [2, p.h - 0.6], [3, p.h - 0.4], [3.3, p.h - 0.1], [3.3, p.h + 0.12], [3.1, p.h + 0.18], [2.9, p.h + 0.16]], white, { n: 40, squash: 0.72 }); n.lathe(p.x, p.y, [[3, p.h + 0.1], [0, p.h + 0.1]], water, { n: 30, squash: 0.72 }); for (const [dx, dy] of [[-0.9, 0.3], [0.7, 0.6], [0.4, -0.7]]) n.rod([p.x + dx, p.y + dy, 0.5], [p.x + dx, p.y + dy, p.h - 0.5], 0.17, white, { n: 12, cap: false });
  n.put(p.x - 0.2, p.y, p.h + 0.1, 0, () => tree(n, 5, 31)); for (let i = 0; i < 6; i++) bush(n, p.x - 1.6 + i * 0.62, p.y + Math.sin(i * 2.2) * 0.8, p.h + 0.06, 0.42, i + 50); pot(n, p.x - 2.6, p.y + 0.6, 0.9, 0.8, 0.56, 33); pot(n, p.x + 2.9, p.y - 0.4, 0.8, 0.7, 0.56, 37);
}
// 잎 뭉치
function bush(n, x, y, h, r, seed, s = null) { const roll = dice(seed * 31 + 7), g = s || skin(["#4F7A3A", "#5F8A44", "#3F6A35", "#6B9150"][Math.floor(roll() * 4)], "leaf"); n.lathe(x, y, [[r * 0.6, h], [r * (0.95 + roll() * 0.15), h + r * 0.55], [r * 0.75, h + r * 1.15], [0, h + r * (1.45 + roll() * 0.3)]], g, { n: 6 }); }
// 성긴 가지의 나무
function tree(n, tall, seed) {
  const roll = dice(seed * 97 + 3), g = [skin("#6C8F45", "leaf"), skin("#567B3B", "leaf"), skin("#83A556", "leaf")]; n.rod([0, 0, 0], [0.04, 0.03, tall * 0.92], 0.055, bark, { r2: 0.015, n: 6, cap: false });
  for (let i = 0; i < 15; i++) { const k = 0.3 + (i / 15) * 0.66, t = i * 2.4 + seed, l = tall * (0.3 - 0.2 * k) * (0.8 + roll() * 0.5), c = Math.cos(t), s = Math.sin(t), a = [0, 0, tall * k * 0.92], b = [c * l, s * l, tall * k * 0.92 + l * 0.75]; n.rod(a, b, 0.018, bark, { r2: 0.006, n: 3, cap: false });
    for (let j = 0; j < 3; j++) { const m = 0.5 + j * 0.27, x = b[0] * m + (roll() - 0.5) * 0.3, y = b[1] * m + (roll() - 0.5) * 0.3, h = a[2] + (b[2] - a[2]) * m, r = 0.15 + roll() * 0.13, q = roll() * TAU, u = [Math.cos(q) * r, Math.sin(q) * r, roll() * r - r / 2], v = [-Math.sin(q) * r * 0.8, Math.cos(q) * r * 0.8, r * 0.7], P = (e, f) => [x + u[0] * e + v[0] * f, y + u[1] * e + v[1] * f, h + u[2] * e + v[2] * f], f = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], z = g[Math.floor(roll() * 3)]; n.sheet(...f, z); n.sheet(...f.reverse(), z); } }
}
function ground(n) {
  // 1층의 안내대와 긴 의자
  n.put(-5.5, 17.5, 0, 90, () => { n.lathe(0, 0, [[1.7, 0], [1.7, 1], [1.76, 1.02], [1.76, 1.08], [1.2, 1.08], [1.2, 1.02]], white, { n: 32 }); n.lathe(0, 0, [[1.2, 1.02], [1.2, 0]], wood, { n: 24 }); n.stop(Array.from({ length: 12 }, (_, i) => [Math.cos((i * TAU) / 12) * 1.76, Math.sin((i * TAU) / 12) * 1.76]), 1.1); n.lathe(0, 0, [[1.3, 3.1], [1.3, 3.45]], wood, { n: 24 }); for (const x of [-0.8, 0.8]) n.rod([x, 0, 3.4], [x, 0, 4.9], 0.015, dark, { n: 4, cap: false }); n.sign(0, 1.34, 3.27, 0.9, 0.26, "안내", { ink: "#FFFFFF", weight: 700 }); });
  for (const [x, y, d] of [[-4.5, 57, 20], [14.5, 34, 80], [-21, 24, 90], [21, 50, 90], [21, 32, 90]]) n.put(x, y, 0, d, () => { n.soft(-1.5, -0.4, 0.12, 1.5, 0.4, 0.44, 0.1, skin("#C9C2B4", "cloth"), { n: 1, under: true }); n.box(-1.4, -0.32, 0, 1.4, 0.32, 0.12, dark, { faces: "NSEW" }); n.stop(box4(-1.5, -0.4, 1.5, 0.4), 0.5); });
  for (const [x, y] of [[-11, 11], [11, 11], [-26, 14.5], [26, 14.5], [-26, 65], [26, 65]]) n.put(x, y, 0, 0, () => D.plant(n, 2.3, 0.6));
}

// ── 천장: 유리 띠와 붉은 뼈대의 흰 천막 ────────────────────

function roof(n) {
  const a = 23, b0 = 17, b1 = 63, H = TOP - 1.4, r0 = 28, r1 = 52, cap = TOP + 1.2, X2 = X + 0.3, f0 = Y0 - 0.3, f1 = Y1;
  // 바깥 유리 띠와 흰 살
  for (const [x0, y0, x1, y1] of [[-X2, f0, X2, b0], [-X2, b1, X2, f1], [-X2, b0, -a, b1], [a, b0, X2, b1]]) { n.flat(box4(x0, y0, x1, y1), TOP - 0.01, sky, { down: true, step: 8 }); const along = x1 - x0 > y1 - y0, l0 = along ? x0 : y0, l1 = along ? x1 : y1; for (let k = l0 + 1; k < l1; k += 2) n.box(...(along ? [k - 0.05, y0, TOP - 0.28, k + 0.05, y1] : [x0, k - 0.05, TOP - 0.28, x1, k + 0.05]), TOP - 0.02, white, { faces: along ? "EWB" : "NSB" }); for (const m of [0.33, 0.67]) n.box(...(along ? [x0, y0 + (y1 - y0) * m - 0.06, TOP - 0.34, x1, y0 + (y1 - y0) * m + 0.06] : [x0 + (x1 - x0) * m - 0.06, y0, TOP - 0.34, x0 + (x1 - x0) * m + 0.06, y1]), TOP - 0.02, white, { faces: along ? "NSB" : "EWB" }); }
  // 천막: 네 귀에서 가운데 마루로 모인다
  const p = [[-a, b0, H], [a, b0, H], [a, b1, H], [-a, b1, H]], q = [[0, r0, cap], [0, r1, cap]], mix = (u, v, t) => u.map((e, i) => e + (v[i] - e) * t), rib = (u, v, r = 0.12) => n.rod([u[0], u[1], u[2] - 0.12], [v[0], v[1], v[2] - 0.12], r, red, { n: 5, cap: false });
  const face = (u, v, s, t) => n.sheet(v, u, t, s, tent, { step: 9 });
  face(p[0], p[1], q[0], q[0]); face(p[2], p[3], q[1], q[1]); face(p[1], p[2], q[1], q[0]); face(p[3], p[0], q[0], q[1]);
  rib(p[0], q[0], 0.16); rib(p[1], q[0], 0.16); rib(p[2], q[1], 0.16); rib(p[3], q[1], 0.16); rib(q[0], q[1], 0.16); for (const t of [0.25, 0.5, 0.75]) { rib(mix(p[1], p[2], t), mix(q[0], q[1], t)); rib(mix(p[0], p[3], t), mix(q[0], q[1], t)); } for (const t of [0.33, 0.67]) { rib(mix(p[0], p[1], t), q[0]); rib(mix(p[2], p[3], t), q[1]); }
  for (let i = 0; i < 4; i++) { const u = p[i], v = p[(i + 1) % 4]; n.rod([...u.slice(0, 2), H + 0.1], [...v.slice(0, 2), H + 0.1], 0.3, white, { n: 8, cap: false }); n.sheet([u[0], u[1], TOP], [v[0], v[1], TOP], [v[0], v[1], H], [u[0], u[1], H], white); n.sheet([v[0], v[1], TOP], [u[0], u[1], TOP], [u[0], u[1], H], [v[0], v[1], H], white); }
  for (const y of [27, 40, 53]) for (const e of [-1, 1]) n.rod([e * a, y, H], [e * X, y, H - 1.6], 0.16, white, { n: 8, cap: false });
  for (const [x, y] of [[-9, 26], [9, 26], [-9, 54], [9, 54], [0, 40]]) n.lamp(x, y, TOP - 2.4, { wide: 8, deep: 8, power: 230, warm: 0.08, show: false });
}

// ── 5층: 사운즈 포레스트 ───────────────────────────────────

function lawn(n, pts, h) { n.flat(pts, h + 0.14, grass, { step: 3 }); for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; n.sheet([...a, h], [...b, h], [...b, h + 0.16], [...a, h + 0.16], stone); } n.deck(pts, h + 0.14); }
function pine(n, x, y, h, tall, seed) { const roll = dice(seed * 13 + 5), g = skin(["#3E5F33", "#4B6E3A", "#355430", "#587B42"][seed % 4], "leaf"), r = tall * 0.24; n.rod([x, y, h], [x, y, h + tall * 0.4], 0.06, bark, { n: 5, cap: false }); let low = h + tall * 0.18; for (let i = 0; i < 3; i++) { const w = r * (1.05 - i * 0.24), t = tall * 0.36; n.lathe(x + (roll() - 0.5) * 0.2, y + (roll() - 0.5) * 0.2, [[w * 0.55, low], [w, low + t * 0.34], [w * 0.72, low + t * 0.72], [w * 0.12, low + t * 1.05]], g, { n: 7 }); low += t * 0.66; } n.stop(box4(x - 0.25, y - 0.25, x + 0.25, y + 0.25), h + 2, h); }
function bower(n, x, y, h, deg) { n.put(x, y, h, deg, () => { const W = 1.5, l = 3.2; // 둥근 지붕의 작은 정자
  for (const e of [0, l]) for (const s of [-1, 1]) n.rod([s * W, e, 0], [s * W, e, 2.1], 0.04, slate, { n: 5, cap: false }); const arc = Array.from({ length: 7 }, (_, i) => { const t = (i / 6) * Math.PI; return [Math.cos(t) * W, 2.1 + Math.sin(t) * 0.95]; });
  for (let i = 0; i < 6; i++) { const [a, p] = arc[i], [b, q] = arc[i + 1]; for (const e of [0, l / 2, l]) n.rod([a, e, p], [b, e, q], 0.035, slate, { n: 4, cap: false }); if (i % 2 === 0) n.rod([a, 0, p], [a, l, p], 0.025, slate, { n: 4, cap: false }); n.sheet([a, 0, p], [b, 0, q], [b, l * 0.45, q], [a, l * 0.45, p], slate); n.sheet([b, 0, q], [a, 0, p], [a, l * 0.45, p], [b, l * 0.45, q], slate); }
  for (const s of [-1, 1]) { n.box(s * W - 0.03, 0, 0, s * W + 0.03, l, 0.7, slate, { faces: "NSEWT", stop: true }); n.box(Math.min(s * 0.9, s * 1.4), 0.3, 0, Math.max(s * 0.9, s * 1.4), l - 0.3, 0.42, wood, { faces: "NSEWT", stop: true }); } n.lathe(0, l / 2, [[0.4, 0.7], [0, 0.7]], wood, { n: 12 }); n.rod([0, l / 2, 0], [0, l / 2, 0.7], 0.04, slate, { n: 5, cap: false }); }); }
function post(n, x, y, h) { n.rod([x, y, h], [x, y, h + 2.7], 0.035, dark, { n: 6, cap: false }); n.lathe(x, y, [[0, h + 2.68], [0.14, h + 2.76], [0.14, h + 2.94], [0, h + 3.02]], glow, { n: 8 }); }
function table(n, x, y, h, seed) { n.lathe(x, y, [[0.42, h + 0.72], [0, h + 0.72]], slate, { n: 12 }); n.rod([x, y, h], [x, y, h + 0.72], 0.03, slate, { n: 5, cap: false }); for (let i = 0; i < 3; i++) { const t = seed + i * 2.1, a = x + Math.cos(t) * 0.8, b = y + Math.sin(t) * 0.8; n.put(a, b, h, (t * 180) / Math.PI + 90, () => { n.box(-0.2, -0.2, 0.42, 0.2, 0.2, 0.46, slate, { faces: "NSEWTB" }); n.box(-0.2, -0.22, 0.5, 0.2, -0.19, 0.84, slate, { faces: "NSEWT" }); for (const s of [-0.17, 0.17]) n.rod([s, 0, 0], [s, 0, 0.42], 0.014, slate, { n: 3, cap: false }); }); } n.stop(box4(x - 0.4, y - 0.4, x + 0.4, y + 0.4), h + 0.75, h); }
function green(n) { // 빈 곳으로 내민 앞쪽 숲
  const h = L[4], P = VOID[4]; for (const e of [-1, 1]) {
    const js = []; for (let j = 0; j < K; j++) { const t = (j / K) * 360; if (e > 0 ? t >= 62 && t <= 84 : t >= 96 && t <= 118) js.push(j); }
    const front = js.map((j) => { const N = inward(P, j); return [P[j][0] - N[0] * 0.9, P[j][1] - N[1] * 0.9]; }), first = front[0], last = front[front.length - 1]; lawn(n, e > 0 ? [[last[0], Y1 - 0.3], [last[0], last[1]], ...front.slice().reverse().slice(1), [15, 58], [15, Y1 - 0.3]].reverse() : [[-15, Y1 - 0.3], [-15, 58], ...front.slice().reverse(), [first[0], Y1 - 0.3]], h);
    const roll = dice(e > 0 ? 5 : 11); for (const [i, [x, y]] of [[4.4, 56.8], [7.6, 58.6], [10.8, 61], [13.4, 64.8], [5.2, 62], [8.8, 65.4], [5.8, 68.6], [12, 69]].entries()) pine(n, e * (x + roll() * 0.6), y + roll() * 0.6, h + 0.14, 2.8 + roll() * 1.7, i + (e > 0 ? 0 : 3)); for (let i = 0; i < 7; i++) bush(n, e * (4 + i * 1.5), 58.4 + i * 1.1 + roll(), h + 0.12, 0.35 + roll() * 0.2, i + 70);
    for (const [x, y] of [[22, 30], [25, 40], [22, 52]]) n.put(e * x, y, h, 0, () => D.plant(n, 2.2, 0.6)); post(n, e * 2.6, 59, h); post(n, e * 2.6, 67, h);
  }
  n.put(0, 57.4, h, 0, () => n.sign(0, 0, 0.9, 1.6, 0.3, "사운즈 포레스트", { ink: "#2C4A2A", weight: 700 }));
}
function forest(n) {
  const h = L[4], W = FX, top = TOP; n.flat(box4(-W, Y1 - 0.05, W, FY), h, floor, { step: 5 }); n.deck(box4(-W, Y1 - 0.4, W, FY), h);
  for (const e of [-1, 1]) { const a = [e * W, Y1], b = [e * W, FY], holes = [0, 1, 2, 3].map((i) => [i * 7.2 + 1, i * 7.2 + 6.5, h, h + 3.7]); e > 0 ? n.wall(a, b, h, top, rib, holes, { step: 4, stop: false }) : n.wall(b, a, h, top, rib, holes, { step: 4, stop: false }); n.bar(a, b, h, top); const roll = dice(e > 0 ? 91 : 93); for (const [i, [s, t]] of holes.entries()) { const y = e > 0 ? Y1 + (s + t) / 2 : FY - (s + t) / 2; n.put(e * W, y, h, e * 90, () => store(n, 5.5, 3.7, roll, NAMES[(i * 3 + (e > 0 ? 1 : 6)) % NAMES.length], 0)); } n.box(e > 0 ? W - 3.2 : -W, Y1, h + 4.6, e > 0 ? W : -W + 3.2, FY, h + 5.4, white, { faces: e > 0 ? "WSTB" : "ESTB", step: 6 }); }
  n.wall([W, FY], [-W, FY], h, top, white, [[3, 2 * W - 3, h + 5, top - 1]], { step: 4, stop: false }); n.bar([W, FY], [-W, FY], h, top); n.sheet([-W + 3, FY + 0.05, h + 5], [W - 3, FY + 0.05, h + 5], [W - 3, FY + 0.05, top - 1], [-W + 3, FY + 0.05, top - 1], sky); for (let x = -W + 3; x <= W - 2.9; x += 2) n.box(x - 0.06, FY - 0.1, h + 5, x + 0.06, FY + 0.04, top - 1, white, { faces: "SEW" }); for (const k of [h + 7, h + 9]) n.box(-W + 3, FY - 0.1, k, W - 3, FY + 0.04, k + 0.1, white, { faces: "STB" });
  // 천장: 흰 천막과 양옆의 유리 띠
  for (const e of [-1, 1]) { const s = [e * W, e * 14]; n.flat(box4(Math.min(...s), Y1, Math.max(...s), FY), top, sky, { down: true, step: 8 }); for (let y = Y1 + 1; y < FY; y += 2) n.box(Math.min(...s), y - 0.05, top - 0.3, Math.max(...s), y + 0.05, top - 0.02, white, { faces: "NSB" }); n.rod([e * 14, Y1, top - 0.4], [e * 14, FY, top - 0.4], 0.24, white, { n: 8, cap: false }); const p = [[e * 14, Y1, top - 0.6], [e * 14, FY, top - 0.6], [0, FY, top + 0.9], [0, Y1, top + 0.9]]; n.sheet(...(e > 0 ? [p[1], p[0], p[3], p[2]] : p), tent, { step: 8 }); for (let y = Y1 + 5; y < FY; y += 6) n.rod([e * 14, y, top - 0.7], [0, y, top + 0.8], 0.1, red, { n: 5, cap: false }); }
  n.sheet([-14, FY, top - 1], [14, FY, top - 1], [14, FY, top + 1], [-14, FY, top + 1], white); n.sheet([-14, Y1, top - 0.6], [14, Y1, top - 0.6], [14, Y1, top + 1], [-14, Y1, top + 1], white); n.sheet([-X, Y1 - 0.02, top - 0.6], [X, Y1 - 0.02, top - 0.6], [X, Y1 - 0.02, top], [-X, Y1 - 0.02, top], white); n.sheet([X, Y1 + 0.02, top - 0.6], [-X, Y1 + 0.02, top - 0.6], [-X, Y1 + 0.02, top], [X, Y1 + 0.02, top], white);
  // 잔디와 나무, 정자, 탁자
  for (const e of [-1, 1]) { const at = (x0, y0, x1, y1) => box4(Math.min(e * x0, e * x1), y0, Math.max(e * x0, e * x1), y1); lawn(n, at(5.5, 72.5, 14.5, 80), h); lawn(n, at(8.5, 84, 15, 97), h); const roll = dice(e > 0 ? 41 : 47); for (const [i, [x, y]] of [[6.6, 74], [9.6, 73.4], [13.2, 74.6], [7, 78.4], [13.6, 78.6], [10, 86], [13.6, 88], [10, 91.5], [13.4, 95], [9.6, 95.6]].entries()) pine(n, e * x, y + roll(), h + 0.14, 2.6 + roll() * 2, i + 2); bower(n, e * 10.4, 75.4, h + 0.14, 0); bower(n, e * 12.2, 89.6, h + 0.14, e * 90); for (let i = 0; i < 8; i++) bush(n, e * (6 + roll() * 8), 73 + roll() * 6.4, h + 0.1, 0.3 + roll() * 0.25, i + 90); post(n, e * 4.6, 74, h); post(n, e * 4.6, 82, h); post(n, e * 7.4, 90, h); table(n, e * 2.4, 77.5, h, 0.4); table(n, e * 3.2, 82.4, h, 1.4); }
  // 끝의 둥근 유리 정자와 찻집
  const y0 = 90, y1 = 98, R5 = 6.2; for (let i = 0; i <= 6; i++) { const y = y0 + ((y1 - y0) * i) / 6; let last = null; for (let k = 0; k <= 12; k++) { const t = (k / 12) * Math.PI, p = [Math.cos(t) * R5, y, h + 3.4 + Math.sin(t) * 3.4]; if (last) n.rod(last, p, 0.045, white, { n: 4, cap: false }); last = p; } for (const e of [-1, 1]) n.rod([e * R5, y, h], [e * R5, y, h + 3.4], 0.06, white, { n: 5, cap: false }); }
  for (let k = 0; k <= 12; k += 1) { const t = (k / 12) * Math.PI; n.rod([Math.cos(t) * R5, y0, h + 3.4 + Math.sin(t) * 3.4], [Math.cos(t) * R5, y1, h + 3.4 + Math.sin(t) * 3.4], 0.03, white, { n: 4, cap: false }); } n.box(-R5, y0 - 0.08, h + 3.2, R5, y0 + 0.08, h + 3.5, white, { faces: "NSTB" }); n.put(0, y0 - 0.1, h + 2.9, 180, () => n.sign(0, 0, 0, 2.6, 0.4, "숲속 찻집", { ink: "#2C4A2A", weight: 700 }));
  n.put(0, y1 - 1.4, h, 180, () => { D.reception(n, { wide: 6, hex: "#B98D62", top: "#F0EDE6" }); }); n.box(-3.4, y1 - 0.4, h, 3.4, y1, h + 2.6, wood, { faces: "NSEWT", stop: true }); for (const k of [1.1, 1.6, 2.1]) for (let x = -3; x < 3.1; x += 0.6) n.lathe(x, y1 - 0.55, [[0.07, h + k], [0.08, h + k + 0.18], [0, h + k + 0.18]], k > 1.5 ? glow : white, { n: 5 }); for (const e of [-1, 1]) table(n, e * 3.6, 92.6, h, e);
  for (const [x, y] of [[-8, 78], [8, 78], [-8, 92], [8, 92]]) n.lamp(x, y, top - 1.6, { wide: 5, deep: 5, power: 70, warm: 0.1, show: false }); n.lamp(0, 95, h + 5.8, { wide: 3, deep: 1, power: 5, warm: 0.8, show: false });
}
