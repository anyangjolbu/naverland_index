// 창덕궁 인정전의 안: 두 층으로 솟은 통칸에 노란 비단 커튼과 전등이 걸리고, 어긋 짠 마루 위에 어좌가 놓인 정전.
// 순종 때 서양식으로 고친 모습 그대로다. 술 달린 등갓, 창마다 걸린 커튼, 유리창, 보개천장의 봉황 한 쌍, 어좌 뒤의 일월오봉도와 푸른 문판은 공개된 사진을 따랐다.
import { box4, skin } from "./tour-nook.js?v=20261227bangbae2";

// 문은 겉모습(tour-site-changdeok.js의 injeong)의 앞면 가운데 칸 [a 0, b -8.8], 바닥은 두 겹 월대와 기단 위
export const SITE = {
  name: "창덕궁 인정전", short: "인정전", at: [-259.02, 8108.6], n: [0.0993, -0.9951], h: 24.1, wide: 4.3, tall: 4.1, porch: 1.6,
  sure: "실제: 정면 5칸 옆면 4칸의 통층, 헤링본 마루, 노란 커튼과 술 달린 전등, 창살창과 유리창, 보개천장의 봉황 한 쌍, 나무 빛 어좌와 곡병, 일월오봉도와 푸른 문판(공개된 사진과 서울시 소식의 글). 어림: 칸의 너비(겉모습에 맞춰 고르게 나눔), 높이와 어좌의 크기, 전등의 수와 자리, 단청 무늬",
};

const X = 12.1, Y = 17.35, BX = [-12.3, -7.38, -2.46, 2.46, 7.38, 12.3], BY = [0, 4.4, 8.8, 13.2, 17.6], [HX, H0, H1] = [7.38, 4.4, 13.2], LOW = 6.4, TOP = 12.4; // 안벽, 기둥 줄, 높은 칸의 반폭과 앞뒤, 바깥칸 천장, 가운데 천장

const red = skin("#8F2F20", "plain", { gloss: 0.3 }), rust = skin("#6E2A20"), green = skin("#3F8A6E", "plain", { gloss: 0.15 }), back = skin("#2F5548"), jade = skin("#6FB590"), dark = skin("#1F4A41"), blue = skin("#2F4C9C"), orange = skin("#D9703C"), white = skin("#EFE7D8"), pink = skin("#E9A98E"), gilt = skin("#D9AE45", "plain", { gloss: 0.5, emit: 0.08 });
const parquet = skin("#5B2C1C", "herring", { gloss: 0.86, size: 0.7 }), stone = skin("#8F897C", "stone", { gloss: 0.1 }), paper = skin("#EFEBDF", "paper", { emit: 0.2 }), lattice = skin("#C9BFA6"), black = skin("#121213"), throne = skin("#6E3A1E", "grain", { gloss: 0.45 }), carved = skin("#A8692C", "grain", { gloss: 0.45 }), wood = skin("#7A3F28", "plain", { gloss: 0.3 });
const silk = skin("#C9921F", "cloth", { gloss: 0.25 }), fringe = skin("#A86F12", "cloth"), shade = skin("#E3B24A", "cloth", { emit: 0.28 }), globe = skin("#FFF0CC", "plain", { emit: 0.9 }), brass = skin("#5C6B4C", "metal", { gloss: 0.5 });

export function build(n) {
  n.step = 2;
  n.room("인정전", box4(-X, 0, X, Y), { high: TOP, dark: true });
  n.flat(box4(-X, 0.25, X, Y), 0, parquet, { step: 1.8 }); n.flat(box4(-2.15, 0, 2.15, 0.25), 0, stone);
  walls(n); pillars(n); aisle(n); lofty(n); seat(n); lights(n); things(n);
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 4, tall: 3.8, face: [SITE.wide, SITE.tall] }); return n;
}

// 단청을 올린 가로 부재. p에서 q까지, 두 끝에 머리초 띠를 두른다
const BAND = [[0.1, rust], [0.09, orange], [0.05, white], [0.16, blue], [0.05, white], [0.12, orange], [0.14, jade]];
const turnOf = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function beam(n, p, q, low, high, thick = 0.36, main = green) {
  const l = long(p, q), t = thick / 2;
  n.put(p[0], p[1], 0, turnOf(p, q), () => { const cut = (a, b, s) => n.box(a, -t, low, b, t, high, s, { faces: "NSB", step: 4 }); let a = 0; for (const [w, s] of BAND) { cut(a, a + w, s); cut(l - a - w, l - a, s); a += w; } cut(a, l - a, main); for (const e of [-1, 1]) n.box(a, e * t - 0.004, low + (high - low) * 0.12, l - a, e * t + 0.004, low + (high - low) * 0.2, blue, { faces: e > 0 ? "N" : "S", step: 4 }); });
}

// 점들의 그물. 앞은 줄을 따라가는 방향×위쪽
function web(n, g, s) {
  const sub = (p, q) => p.map((v, k) => v - q[k]), J = g.length, I = g[0].length, id = g.map((row, j) => row.map((p, i) => { const u = sub(row[Math.min(I - 1, i + 1)], row[Math.max(0, i - 1)]), v = sub(g[Math.min(J - 1, j + 1)][i], g[Math.max(0, j - 1)][i]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c) || 1; return n.dot(p, c.map((e) => e / l), p[0] + p[1], p[2], s); }));
  for (let j = 0; j + 1 < J; j++) for (let i = 0; i + 1 < I; i++) n.heap.quad(id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j + 1][i]);
}
// 창 하나에 걸린 비단 커튼: 물결처럼 늘어진 윗자락과 양옆으로 묶어 둔 자락. p~q는 창의 왼쪽과 오른쪽 끝
function curtain(n, p, q, h) {
  const k = Math.max(2, Math.round((q - p) / 0.95)), w = (q - p) / k; n.box(p, 0.1, h, q, 0.24, h + 0.07, gilt, { faces: "NEWTB" });
  for (let j = 0; j < k; j++) { const line = (t, d) => Array.from({ length: 5 }, (_, i) => { const u = i / 4, s = Math.sin(u * Math.PI); return [p + (j + 1 - u) * w, 0.17 + 0.09 * s * t + (i % 2) * 0.03, h - d * (0.42 + 0.58 * s)]; }); web(n, [line(1, 0.5), line(0.9, 0.28), line(0, 0)], silk); web(n, [line(1, 0.57), line(1, 0.5)], fringe); }
  for (const e of [0, 1]) { const x = e ? q : p, s = e ? -1 : 1, row = (hh, a, b) => { const r = Array.from({ length: 7 }, (_, i) => [x + s * (a + ((b - a) * i) / 6), 0.12 + (i % 2) * 0.07, hh]); return s > 0 ? r.reverse() : r; }; web(n, [row(0.95, 0.02, 0.34), row(1.5, 0, 0.3), row(1.85, 0, 0.13), row(2.4, 0, 0.3), row(h, 0, 0.52)], silk); n.box(x + (s > 0 ? 0 : -0.16), 0.1, 1.8, x + (s > 0 ? 0.16 : 0), 0.21, 1.9, fringe, { faces: "NEWTB" }); }
}
// 벽: 나무 머름 위에 창살창과 유리창을 끼우고 커튼을 걸었다. 앞의 가운데 칸은 열려 있다
function walls(n) {
  const sides = [[[-12.3, 0.25], [12.3, 0.25], BX, true], [[X, 0], [X, 17.6], BY], [[12.3, Y], [-12.3, Y], BX], [[-X, 17.6], [-X, 0], BY]];
  for (const [a, b, bays, front] of sides) {
    const l = long(a, b), from = bays[0];
    n.put(a[0], a[1], 0, turnOf(a, b), () => {
      for (let i = 0; i + 1 < bays.length; i++) {
        const p = bays[i] - from + 0.28, q = bays[i + 1] - from - 0.28, open = front && i === 2, w = (q - p) / 3;
        if (!open) {
          n.sheet([q, 0, 0], [p, 0, 0], [p, 0, 0.95], [q, 0, 0.95], wood); n.box(p, 0, 0.95, q, 0.1, 1.07, red, { faces: "NTB" }); for (let k = 0; k < 3; k++) { n.box(p + k * w + 0.12, 0, 0.2, p + (k + 1) * w - 0.12, 0.02, 0.42, green, { faces: "N" }); n.box(p + k * w + 0.2, 0.02, 0.26, p + (k + 1) * w - 0.2, 0.026, 0.36, k % 2 ? orange : jade, { faces: "N" }); }
          for (let k = 0; k <= 3; k++) n.box(p + k * w - 0.05, 0, 0.95, p + k * w + 0.05, 0.08, 4.1, wood, { faces: "NEW", step: 4 });
          for (let k = 0; k < 3; k++) { const u = p + k * w + 0.05, v = p + (k + 1) * w - 0.05;
            if (k === 1) { for (let j = 1; j < 3; j++) { const s = u + ((v - u) * j) / 3; n.box(s - 0.018, 0, 1.07, s + 0.018, 0.04, 4.1, black, { faces: "NEW" }); } for (let h = 1.6; h < 4; h += 0.55) n.box(u, 0, h - 0.016, v, 0.036, h + 0.016, black, { faces: "NTB" }); }
            else { n.sheet([v, 0, 1.07], [u, 0, 1.07], [u, 0, 4.1], [v, 0, 4.1], paper); for (let j = 1; j < 6; j++) { const s = u + ((v - u) * j) / 6; n.box(s - 0.012, 0, 1.07, s + 0.012, 0.03, 4.1, lattice, { faces: "N", step: 4 }); } for (let h = 1.33; h < 4.1; h += 0.27) n.box(u, 0, h - 0.012, v, 0.032, h + 0.012, lattice, { faces: "N", step: 6 }); } }
          n.bar([p - 0.3, 0], [q + 0.3, 0], 0, 5); curtain(n, p, q, 4.16);
        }
        n.box(p, 0, 4.1, q, 0.12, 4.3, red, { faces: "NB" });
      }
      n.sheet([l, 0, 4.3], [0, 0, 4.3], [0, 0, LOW], [l, 0, LOW], rust, { step: 3 });
    });
    if (!front) n.pane(a, b, 1.1, 4.1, { glass: false, panes: 4, open: 0.5, sky: 1 });
  }
  for (const [p, q] of [[-12, -2.8], [2.8, 12]]) n.pane([p, 0.25], [q, 0.25], 1.1, 4.1, { glass: false, panes: 2, open: 0.5, sky: 1 });
  n.pane([-2.15, 0.02], [2.15, 0.02], 0.02, 4, { glass: false, panes: 1, open: 1 });
  for (const e of [-1, 1]) { // 가운데 칸의 문틀과 안으로 열어 둔 문짝
    const x = e * 2.18; if (e > 0) n.sheet([x, 0, 0], [x, 0.25, 0], [x, 0.25, 4.1], [x, 0, 4.1], red); else n.sheet([x, 0.25, 0], [x, 0, 0], [x, 0, 4.1], [x, 0.25, 4.1], red); n.bar([x, 0], [x, 0.3], 0, 5); n.bar([e * 2.8, 0.25], [x, 0.25], 0, 5);
    n.put(e * 2.1, 0.3, 0, 90, () => door(n, 1));
  }
  n.sheet([-2.18, 0.25, 4.1], [2.18, 0.25, 4.1], [2.18, 0, 4.1], [-2.18, 0, 4.1], red); n.put(0, 0.27, 0, 0, () => curtain(n, -2.1, 2.1, 4.16));
}
function door(n, v) { // 창살문 한 짝. 원점에서 +x로 선다
  n.box(0, -0.035, 0.05, v, 0.035, 0.9, green, { faces: "NSEW" }); n.box(0.08, -0.012, 0.98, v - 0.08, 0.012, 3.8, paper, { faces: "NS" });
  for (const [i, j, k, h] of [[0, 0.05, 0.08, 3.88], [v - 0.08, 0.05, v, 3.88], [0, 0.9, v, 0.98], [0, 3.8, v, 3.88]]) n.box(i, -0.04, j, k, 0.04, h, red, { faces: "NSEWT" });
  for (let s = 0.16; s < v - 0.1; s += 0.12) n.box(s, -0.025, 0.98, s + 0.02, 0.025, 3.8, lattice, { faces: "NS" }); for (let h = 1.2; h < 3.8; h += 0.28) n.box(0.08, -0.028, h, v - 0.08, 0.028, h + 0.02, lattice, { faces: "NS" });
  n.stop([[0, -0.05], [v, -0.05], [v, 0.05], [0, 0.05]], 3.9);
}

// 기둥: 벽의 둥근 기둥과 안쪽의 높은 기둥 열
function pillars(n) {
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { if (i % 5 && j % 4) continue; const x = Math.sign(BX[i]) * Math.min(Math.abs(BX[i]), X), y = Math.max(0.3, Math.min(Y, BY[j])); n.lathe(x, y, [[0.29, 0], [0.27, 5]], red, { n: 12 }); }
  for (const x of [-HX, -2.46, 2.46, HX]) for (const y of [H0, 8.8, H1]) {
    if (Math.abs(x) < 4 && y === 8.8) continue;
    n.lathe(x, y, [[0.48, 0], [0.44, 0.08], [0.38, 0.1]], stone, { n: 14 }); n.lathe(x, y, [[0.38, 0.1], [0.36, 5], [0.33, 10.2]], red, { n: 16 }); n.stop(box4(x - 0.36, y - 0.36, x + 0.36, y + 0.36), 9); n.hide(x - 0.26, y - 0.26, 0, x + 0.26, y + 0.26, 9);
  }
}

// 공포 한 벌: 벽(y=0)에서 +y로 층층이 내민다. h는 밑, 혀처럼 말린 끝에 분홍 밑과 옥색 옆
function cluster(n, h, tiers = 4, out = 0.42, up = 0.38, wide = 1.15) {
  for (let k = 0; k < tiers; k++) {
    const y = (k + 1) * out, b = h + k * up;
    n.box(-0.07, 0, b, 0.07, y, b + 0.2, green, { faces: "EWB" }); n.sheet([0.12, y, b], [-0.12, y, b], [-0.09, y + 0.24, b + 0.24], [0.09, y + 0.24, b + 0.24], pink); n.sheet([-0.09, y, b + 0.02], [-0.09, y + 0.24, b + 0.24], [-0.09, y, b + 0.24], [-0.09, y, b + 0.24], jade); n.sheet([0.09, y + 0.24, b + 0.24], [0.09, y, b + 0.02], [0.09, y, b + 0.24], [0.09, y, b + 0.24], jade);
    n.box(-wide / 2, y - 0.3, b + 0.2, wide / 2, y - 0.2, b + 0.34, k % 2 ? dark : green, { faces: "NB" }); if (k % 2 === 0) for (const e of [-1, 1]) n.box(e * wide * 0.42 - 0.07, y - 0.32, b + 0.3, e * wide * 0.42 + 0.07, y - 0.16, b + 0.4, orange, { faces: "NB" });
  }
}
// 공포가 늘어선 한 줄. a→b의 왼쪽이 방 안. 뒤에는 붉은 비탈판을 댄다
function brackets(n, a, b, h, many, { tiers = 4, out = 0.42, up = 0.38 } = {}) {
  const l = long(a, b), d = tiers * out, t = tiers * up;
  n.put(a[0], a[1], 0, turnOf(a, b), () => {
    n.sheet([l, 0, h], [0, 0, h], [d, d, h + t + 0.1], [l - d, d, h + t + 0.1], back, { step: 3 });
    for (let k = 0; k < many; k++) n.put(((k + 0.5) * l) / many, 0, 0, 0, () => cluster(n, h, tiers, out, up, Math.min(1.15, (l / many) * 0.86)));
  });
}
// 우물천장: 반자틀 사이마다 꽃을 그린 판
function coffer(n, x0, y0, x1, y1, h, size) {
  const nx = Math.max(1, Math.round((x1 - x0) / size)), ny = Math.max(1, Math.round((y1 - y0) / size)), w = (x1 - x0) / nx, d = (y1 - y0) / ny;
  n.flat(box4(x0, y0, x1, y1), h, dark, { down: true, step: 2.4 }); const strip = (a, b, c, e) => n.sheet([a, e, h - 0.05], [c, e, h - 0.05], [c, b, h - 0.05], [a, b, h - 0.05], rust, { step: 6 });
  for (let i = 0; i <= nx; i++) strip(x0 + i * w - 0.06, y0, x0 + i * w + 0.06, y1); for (let j = 0; j <= ny; j++) strip(x0, y0 + j * d - 0.06, x1, y0 + j * d + 0.06);
  const disc = (x, y, r, dh, s) => n.sheet([x - r, y, h - dh], [x, y + r, h - dh], [x + r, y, h - dh], [x, y - r, h - dh], s);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = x0 + (i + 0.5) * w, y = y0 + (j + 0.5) * d, r = Math.min(w, d) * 0.4; disc(x, y, r, 0.012, green); disc(x, y, r * 0.55, 0.02, (i + j) % 2 ? orange : pink); }
}

// 바깥칸(퇴칸): 벽 위의 창방과 공포, 낮은 우물천장, 높은 기둥을 잇는 들보
function aisle(n) {
  const c = [[-X, 0.25], [X, 0.25], [X, Y], [-X, Y]];
  c.forEach((a, i) => { const b = c[(i + 1) % 4]; beam(n, a, b, 4.62, 5.02, 0.4); brackets(n, a, b, 5.02, i % 2 ? 6 : 9, { tiers: 3, out: 0.36, up: 0.42 }); });
  for (const r of [[-X + 1.1, 1.35, X - 1.1, H0], [-X + 1.1, H1, X - 1.1, Y - 1.1], [-X + 1.1, H0, -HX, H1], [HX, H0, X - 1.1, H1]]) coffer(n, ...r, LOW, 0.86);
  for (const x of [-2.46, 2.46, -HX, HX]) { beam(n, [x, 0.3], [x, H0 - 0.3], 4.6, 5.2); beam(n, [x, H1 + 0.3], [x, Y - 0.05], 4.6, 5.2); }
  for (const y of [H0, 8.8, H1]) for (const e of [-1, 1]) beam(n, [e * (HX + 0.3), y], [e * (X - 0.05), y], 4.6, 5.2);
}

// 가운데의 높은 칸: 창방과 머름, 빛이 드는 윗창, 다섯 줄로 내민 공포, 우물천장과 보개
function lofty(n) {
  const c = [[-HX, H0], [HX, H0], [HX, H1], [-HX, H1]];
  c.forEach((a, i) => {
    const b = c[(i + 1) % 4], l = long(a, b), many = i % 2 ? 2 : 3, w = l / many, on = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let k = 0; k < many; k++) beam(n, on((k + 0.03) / many), on((k + 0.97) / many), 6.2, 6.9, 0.46);
    n.put(a[0], a[1], 0, turnOf(a, b), () => {
      n.box(0, -0.12, 6.9, l, 0.12, 7.01, white, { faces: "NSB", step: 4 }); n.box(0, -0.08, 7.01, l, 0.08, 7.6, rust, { faces: "NS", step: 3 }); for (let s = 0.4; s < l - 0.3; s += 0.72) n.box(s, 0.08, 7.17, s + 0.44, 0.1, 7.43, white, { faces: "N" });
      n.box(0, -0.2, 7.6, l, 0.2, 7.8, jade, { faces: "NSBT", step: 4 }); for (let s = 0.1, k = 0; s < l - 0.2; s += 0.36, k++) n.box(s, 0.2, 7.63, s + 0.2, 0.215, 7.77, k % 2 ? orange : blue, { faces: "N" });
      n.sheet([l, 0, 7.8], [0, 0, 7.8], [0, 0, 9], [l, 0, 9], skin("#F4F1E8", "paper", { emit: 0.42 }), { step: 3 }); for (let s = 0.12; s < l; s += 0.42) n.box(s, 0, 7.8, s + 0.04, 0.04, 9, wood, { faces: "N" }); for (const h of [8.4]) n.box(0, 0, h - 0.02, l, 0.045, h + 0.02, wood, { faces: "N", step: 4 });
      n.box(0, 0, 9, l, 0.14, 9.4, green, { faces: "NB", step: 4 }); n.box(0, 0.14, 9.12, l, 0.146, 9.24, orange, { faces: "N", step: 6 });
      for (let k = 0; k < many; k++) for (const e of [0, 1]) for (let j = 0; j < 5; j++) { const s = k * w + (e ? w - 0.4 - j * 0.2 : 0.4 + j * 0.2), q = s + (e ? -0.2 : 0.2); n.box(Math.min(s, q), -0.05, 6.2 - 0.62 * (1 - j / 5), Math.max(s, q), 0.05, 6.2, j % 2 ? jade : orange, { faces: "NSB" }); } // 기둥 옆에 드리운 낙양각
      n.pane([0.3, 0.05], [l - 0.3, 0.05], 7.85, 8.95, { glass: false, panes: 3, open: 0.6, sky: 1.2 });
    });
    brackets(n, a, b, 9.4, i % 2 ? 4 : 8, { tiers: 5, out: 0.4, up: 0.5 });
  });
  const [x, y0, y1] = [HX - 2, H0 + 2, H1 - 2], [wx, w0, w1] = [2.6, 6.95, 10.65], h = TOP - 0.45, my = (w0 + w1) / 2;
  for (const r of [[-x, y0, x, w0], [-x, w1, x, y1], [-x, w0, -wx, w1], [wx, w0, x, w1]]) coffer(n, ...r, h, 0.82);
  // 보개: 네모난 우물이 초록 공포를 겹겹이 좁히며 여덟모로 깊어지고, 검은 바탕에 금빛 봉황 한 쌍이 난다
  for (let k = 0; k < 4; k++) { const o = k * 0.24, v = h + k * 0.24, r = box4(-wx + o, w0 + o, wx - o, w1 - o), s = box4(-wx + o + 0.24, w0 + o + 0.24, wx - o - 0.24, w1 - o - 0.24); r.forEach((a, i) => { const j = (i + 1) % 4; n.sheet([...r[j], v], [...a, v], [...a, v + 0.24], [...r[j], v + 0.24], k % 2 ? dark : green); n.sheet([...r[j], v + 0.24], [...a, v + 0.24], [...s[i], v + 0.24], [...s[j], v + 0.24], k % 2 ? green : jade); n.sheet([...r[j], v - 0.02], [...a, v - 0.02], [...a, v + 0.05], [...r[j], v + 0.05], k ? jade : orange); const l = long(a, r[j]), m = Math.round(l / 0.3); for (let t = 1; t < m; t++) { const u = [a[0] + ((r[j][0] - a[0]) * t) / m, a[1] + ((r[j][1] - a[1]) * t) / m]; n.box(u[0] - 0.05, u[1] - 0.05, v + 0.02, u[0] + 0.05, u[1] + 0.05, v + 0.22, k % 2 ? green : dark, { faces: "NSEWB" }); } }); }
  const up = h + 0.96, ix = wx - 0.96, i0 = w0 + 0.96, i1 = w1 - 0.96; n.flat(box4(-ix, i0, ix, i1), up, black, { down: true }); for (const a of [-1, 1]) for (const b of [0, 1]) { const px = a * ix, py = b ? i1 : i0, dy = b ? -0.3 : 0.3, t = [[px, py, up - 0.02], [px - a * 0.4, py, up - 0.02], [px, py + dy, up - 0.02]]; const q = (a > 0) === (b > 0) ? [t[0], t[2], t[1]] : t; n.sheet(q[0], q[1], q[2], q[2], blue); n.sheet(q[0], q[2], q[1], q[1], blue); }
  for (const e of [-1, 1]) phoenix(n, 0, my, h + 0.52, e);
  n.lathe(0, my, [[0, h + 0.36], [0.13, h + 0.44], [0.13, h + 0.52], [0, h + 0.6]], gilt, { n: 9 }); for (let k = 0; k < 6; k++) { const t = k * 1.05; n.rod([Math.cos(t) * 0.1, my + Math.sin(t) * 0.1, h + 0.48], [Math.cos(t + 0.5) * 0.3, my + Math.sin(t + 0.5) * 0.26, h + 0.52], 0.03, gilt, { n: 4, r2: 0.006 }); }
  for (let k = 0; k < 14; k++) { const t = k * 2.4, r = 0.45 + (k % 4) * 0.2, u = Math.cos(t) * r * 1.05, v = my + (Math.sin(t) > 0 ? 1 : -1) * (0.3 + (k % 3) * 0.12); n.box(u - 0.1, v - 0.05, h + 0.66, u + 0.1, v + 0.05, h + 0.71, [pink, jade, orange][k % 3], { faces: "NSEWB" }); }
}
// 봉황: 가운데를 보고 나는 몸, 활짝 편 날개, 길게 휘는 꼬리깃
function phoenix(n, x, y, h, e) {
  const P = (u, v, d = 0) => [x + e * u * 1.36, y + v * 1.3, h + d]; n.rod(P(0.95, 0), P(0.62, 0, -0.02), 0.09, gilt, { n: 7, r2: 0.075 }); n.rod(P(0.62, 0, -0.02), P(0.42, 0.03, -0.05), 0.05, gilt, { n: 6, r2: 0.035 }); n.lathe(...P(0.38, 0.03).slice(0, 2), [[0, h - 0.13], [0.075, h - 0.06], [0, h + 0.01]], gilt, { n: 7 }); n.rod(P(0.35, 0.03, -0.05), P(0.26, 0.03, -0.07), 0.025, gilt, { n: 4, r2: 0.004 });
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const a = [P(0.62 + k * 0.05, s * 0.06), P(0.7 + k * 0.05, s * 0.06), P(0.62 + k * 0.1, s * (0.82 - k * 0.09), 0.06), P(0.55 + k * 0.1, s * (0.86 - k * 0.09), 0.06)]; n.sheet(...a, gilt); n.sheet(...[...a].reverse(), gilt); }
  for (let k = 0; k < 5; k++) { const v = (k - 2) * 0.16; let p = P(0.92, v * 0.3); for (let i = 1; i <= 4; i++) { const q = P(0.92 + i * 0.17, v * (0.3 + i * 0.42) + Math.sin(i * 1.4 + k) * 0.05, 0.03 * i); n.rod(p, q, 0.032 - i * 0.004, gilt, { n: 4, cap: false }); p = q; } }
}

// ── 어좌 ────────────────────────────────────────────────────

function seat(n) {
  const y0 = 9.7, y1 = 12.95, W = 1.95, H = 1.3;
  // 좌탑: 나무 빛의 높은 단과 새긴 판, 난간, 앞과 양옆의 계단
  n.box(-W, y0, 0, W, y1, H, throne, { faces: "NSEWT", stop: true }); n.box(-W - 0.07, y0 - 0.07, H - 0.12, W + 0.07, y1, H, carved, { faces: "SEWTB" }); n.box(-W - 0.07, y0 - 0.07, 0, W + 0.07, y1, 0.12, carved, { faces: "SEWT" });
  for (const h of [0.2, 0.68]) { for (let x = -W + 0.1; x < W - 0.4; x += 0.48) if (Math.abs(x + 0.21) > 0.72) n.box(x, y0 - 0.025, h, x + 0.42, y0, h + 0.42, carved, { faces: "SEWTB" }); for (const e of [-1, 1]) for (let y = y0 + 0.1; y < y1 - 0.4; y += 0.5) if (y < 10.3 || y > 11.5) n.box(e > 0 ? W : -W - 0.025, y, h, e > 0 ? W + 0.025 : -W, y + 0.42, h + 0.42, carved, { faces: "NSEWTB" }); }
  const rail = (a, b) => { const l = long(a, b), k = Math.max(1, Math.round(l / 0.5)); n.rod([...a, H + 0.42], [...b, H + 0.42], 0.03, throne, { n: 5 }); n.rod([...a, H + 0.2], [...b, H + 0.2], 0.02, carved, { n: 4 }); for (let i = 0; i <= k; i++) { const p = [a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k]; n.lathe(...p, [[0.035, H], [0.03, H + 0.44], [0.055, H + 0.5], [0, H + 0.58]], carved, { n: 6 }); } };
  rail([-W, y0], [-0.62, y0]); rail([0.62, y0], [W, y0]); for (const e of [-1, 1]) { rail([e * W, y0], [e * W, 10.4]); rail([e * W, 11.4], [e * W, y1]); }
  for (let i = 0; i < 6; i++) { const h = H - (i + 1) * 0.186; n.box(-0.58, y0 - 0.27 * (i + 1), 0.01, 0.58, y0 - 0.27 * i, h, i % 2 ? throne : wood, { faces: "SEWT" }); for (const e of [-1, 1]) n.box(e > 0 ? W + 0.27 * i : -W - 0.27 * (i + 1), 10.45, 0.01, e > 0 ? W + 0.27 * (i + 1) : -W - 0.27 * i, 11.35, h, i % 2 ? throne : wood, { faces: "NSEWT" }); }
  for (const e of [-1, 1]) { n.rod([e * 0.62, y0 - 1.6, 0.6], [e * 0.62, y0, H + 0.42], 0.035, throne, { n: 5 }); n.lathe(e * 0.62, y0 - 1.6, [[0.05, 0], [0.045, 0.6], [0.075, 0.68], [0, 0.8]], carved, { n: 7 }); for (const y of [10.41, 11.39]) { n.rod([e * (W + 1.6), y, 0.6], [e * W, y, H + 0.42], 0.035, throne, { n: 5 }); n.lathe(e * (W + 1.6), y, [[0.05, 0], [0.045, 0.6], [0.075, 0.68], [0, 0.8]], carved, { n: 7 }); } }
  n.stop(box4(-0.62, y0 - 1.65, 0.62, y0), 1.2); for (const e of [-1, 1]) n.stop(box4(e > 0 ? W : -W - 1.65, 10.4, e > 0 ? W + 1.65 : -W, 11.4), 1.2);
  // 뒤쪽 높은 기둥 사이의 벽: 푸른 틀에 둥근 그림을 넣은 문판 넷, 그 위가 일월오봉도
  n.box(-2.12, 13.05, 0, 2.12, 13.2, 6.2, blue, { faces: "NSEW" }); n.bar([-2.1, 13.05], [2.1, 13.05], 0, 6); n.bar([2.1, 13.2], [-2.1, 13.2], 0, 6); const ochre = skin("#B98A4A"); for (const x of [-1.7, -0.95, 0.95, 1.7]) { const s = x * 0.97; n.box(s - 0.24, 13.03, 0.5, s + 0.24, 13.05, 2.35, ochre, { faces: "SEWTB" }); n.put(s, 13.02, 0, 180, () => { n.sheet([0, 0, 1.05], [-0.17, 0, 1.45], [0, 0, 1.85], [0.17, 0, 1.45], blue); n.sheet([0, 0.004, 1.2], [-0.1, 0.004, 1.45], [0, 0.004, 1.7], [0.1, 0.004, 1.45], x < 0 ? green : orange); }); } n.put(0, 13.22, 0, 0, () => { for (let k = 0; k < 4; k++) n.box(-2 + k * 1.02, 0, 0.4, -1.06 + k * 1.02, 0.02, 4.4, ochre, { faces: "NEWTB" }); });
  sunmoon(n, 12.98, H);
  // 용상과 세 폭의 곡병: 용을 새긴 나무 빛 등받이
  n.put(0, 12.5, H, 180, () => {
    for (const [x, w, h, t] of [[0, 1.45, 1.75, 0], [-1.02, 0.66, 1.4, 24], [1.02, 0.66, 1.4, -24]]) n.put(x, t ? 0.12 : 0, 0, t, () => { n.box(-w / 2, -0.06, 0, w / 2, 0, h, throne, { faces: "NSEWT" }); for (let i = 0; i < Math.round(w / 0.34); i++) for (let j = 0; j < 3; j++) { const c = w / Math.round(w / 0.34), u = -w / 2 + i * c + 0.035; n.box(u, 0, 0.12 + j * ((h - 0.2) / 3), u + c - 0.07, 0.02, 0.06 + (j + 1) * ((h - 0.2) / 3), carved, { faces: "NEWT" }); } for (let i = 0; i < 5; i++) n.lathe(-w / 2 + ((i + 0.5) * w) / 5, -0.02, [[0.07, h], [0.09, h + 0.07], [0, h + 0.16 + (i === 2 ? 0.12 : 0)]], carved, { n: 6 }); });
    n.box(-0.7, 0.14, 0, 0.7, 1.05, 0.4, throne, { faces: "NEW" }); for (let i = 0; i < 4; i++) n.box(-0.64 + i * 0.33, 1.05, 0.08, -0.36 + i * 0.33, 1.065, 0.34, carved, { faces: "N" }); n.box(-0.74, 0.12, 0.4, 0.74, 1.1, 0.47, carved, { faces: "NEWT" }); n.box(-0.58, 0.24, 0.47, 0.58, 1, 0.55, silk, { faces: "NEWT" });
    n.box(-0.7, 0.12, 0.47, 0.7, 0.2, 1.08, throne, { faces: "NEWT" }); for (let i = 0; i < 5; i++) n.box(-0.64 + i * 0.262, 0.2, 0.6, -0.41 + i * 0.262, 0.215, 1.02, carved, { faces: "NEWT" }); for (let i = -2; i <= 2; i++) n.lathe(i * 0.28, 0.16, [[0.08, 1.08], [0.09, 1.15], [0, 1.28 - Math.abs(i) * 0.05]], carved, { n: 6 });
    for (const e of [-1, 1]) { n.box(e * 0.68 - 0.04, 0.2, 0.47, e * 0.68 + 0.04, 1.02, 0.8, throne, { faces: "NEWT" }); n.lathe(e * 0.68, 1.03, [[0.05, 0.76], [0.08, 0.84], [0, 0.94]], carved, { n: 7 }); }
  });
  canopy(n, y0 + 0.4, y1 + 0.05, W);
}
// 일월오봉도: 푸른 하늘에 해와 달, 다섯 봉우리, 두 줄기 폭포와 물결, 붉은 소나무
function sunmoon(n, y, H) {
  const w = 1.85, low = H + 0.45, high = H + 3.3, at = (x, h, d = 0) => [x, y - d, h], face = (p, q, r, s, look) => n.sheet(p, q, r, s, look), navy = skin("#1F4FA0"), hill = skin("#2C5F9E"), ridge = skin("#6FAF8C"), sea = skin("#2F6FA8"), foam = skin("#DCE6DA"), trunk = skin("#B4482E");
  n.box(-w - 0.12, y - 0.05, H, w + 0.12, y + 0.08, high + 0.12, throne, { faces: "NSEWT" }); n.box(-w - 0.06, y - 0.055, low - 0.05, w + 0.06, y - 0.05, high + 0.06, gilt, { faces: "S" }); face(at(-w, low, 0.06), at(w, low, 0.06), at(w, high, 0.06), at(-w, high, 0.06), navy);
  const peak = (x, r, h, d, look) => { face(at(x - r, low + 0.5, d), at(x + r, low + 0.5, d), at(x + r * 0.22, h, d), at(x - r * 0.22, h, d), look); n.sheet(at(x - r * 0.22, h, d), at(x + r * 0.22, h, d), at(x, h + 0.16, d), at(x, h + 0.16, d), look); };
  for (const [x, r, h] of [[0, 0.72, low + 2.15], [-0.75, 0.6, low + 1.85], [0.75, 0.6, low + 1.85], [-1.32, 0.5, low + 1.5], [1.32, 0.5, low + 1.5]]) { const d = 0.065 + (Math.abs(x) > 0.5 ? 0.004 : 0) + (Math.abs(x) > 1 ? 0.004 : 0); peak(x, r, h, d, ridge); peak(x, r * 0.72, h - 0.14, d + 0.002, hill); }
  for (const x of [-0.42, 0.42]) face(at(x - 0.035, low + 0.45, 0.08), at(x + 0.035, low + 0.45, 0.08), at(x + 0.025, low + 1.25, 0.08), at(x - 0.025, low + 1.25, 0.08), foam); face(at(-w, low, 0.082), at(w, low, 0.082), at(w, low + 0.55, 0.082), at(-w, low + 0.55, 0.082), sea); for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) { const x = -w + 0.16 + i * 0.31 + (k % 2) * 0.12, h = low + 0.1 + k * 0.17; n.sheet(at(x - 0.1, h, 0.085), at(x + 0.1, h, 0.085), at(x, h + 0.09, 0.085), at(x, h + 0.09, 0.085), foam); }
  const disc = (x, h, r, look) => { for (let i = 0; i < 4; i++) { const p = (k) => { const a = (k * Math.PI) / 4; return at(x + Math.cos(a) * r, h + Math.sin(a) * r, 0.07); }; n.sheet(at(x, h, 0.07), p(i * 2), p(i * 2 + 1), p(i * 2 + 2), look); } }; disc(-1.05, high - 0.4, 0.16, foam); disc(1.05, high - 0.4, 0.16, skin("#C9301F", "plain", { emit: 0.1 }));
  for (const e of [-1, 1]) { const x = e * (w - 0.18); face(at(x - 0.05, low + 0.4, 0.09), at(x + 0.05, low + 0.4, 0.09), at(x - e * 0.12 + 0.03, low + 1.7, 0.09), at(x - e * 0.12 - 0.03, low + 1.7, 0.09), trunk); for (const [u, h] of [[0.02, 1.75], [-0.2, 1.5], [0.06, 1.25]]) face(at(x + e * u - 0.2, low + h - 0.07, 0.094), at(x + e * u + 0.2, low + h - 0.07, 0.094), at(x + e * u + 0.12, low + h + 0.09, 0.094), at(x + e * u - 0.12, low + h + 0.09, 0.094), dark); }
}
// 닫집(당가): 작은 처마처럼 층층이 내민 초록 공포와 금빛 판, 드리운 술
function canopy(n, y0, y1, W) {
  const lift = 5; for (const e of [-1, 1]) for (const y of [y0 + 0.2, y1 - 0.15]) n.rod([e * (W - 0.12), y, y > y0 + 1 ? 1.25 : lift + 0.1], [e * (W - 0.12), y, lift + 0.9], 0.07, throne, { n: 8 });
  const tier = (o, low, high, look, more) => n.box(-W + 0.05 - o, y0 - o, low, W - 0.05 + o, y1, high, look, { faces: "SEWB", ...more });
  tier(0, lift, lift + 0.62, throne); for (let i = 0; i < 7; i++) for (const h of [0.1, 0.36]) { const x = -W + 0.2 + i * 0.68; n.box(x, y0 - 0.012, lift + h, x + 0.54, y0, lift + h + 0.18, gilt, { faces: "S" }); n.box(x + 0.05, y0 - 0.02, lift + h + 0.04, x + 0.49, y0 - 0.012, lift + h + 0.14, green, { faces: "S" }); }
  for (let k = 0; k < 5; k++) { tier(0.08 + k * 0.09, lift + 0.62 + k * 0.13, lift + 0.72 + k * 0.13, k % 2 ? dark : green); for (let i = 0; i < 16; i++) { const x = -W + 0.1 + i * 0.32; n.box(x, y0 - 0.12 - k * 0.09, lift + 0.6 + k * 0.13, x + 0.09, y0 - 0.08 - k * 0.09, lift + 0.7 + k * 0.13, k % 2 ? gilt : jade, { faces: "SB" }); } }
  tier(0.6, lift + 1.27, lift + 1.4, orange); tier(0.66, lift + 1.4, lift + 1.62, jade); n.flat(box4(-W - 0.6, y0 - 0.6, W + 0.6, y1), lift + 1.62, dark); for (let i = 0; i < 18; i++) { const x = -W - 0.55 + i * 0.34; n.box(x, y0 - 0.672, lift + 1.44, x + 0.2, y0 - 0.66, lift + 1.56, i % 2 ? pink : blue, { faces: "S" }); }
  for (const x of [-W + 0.3, -0.85, 0.85, W - 0.3]) n.lathe(x, y0 - 0.02, [[0, lift - 0.42], [0.07, lift - 0.32], [0.04, lift - 0.2], [0.09, lift - 0.08], [0.05, lift]], gilt, { n: 7 }); for (let i = 0; i < 12; i++) { const x = -W + 0.25 + i * 0.44; n.sheet([x - 0.16, y0 - 0.01, lift], [x, y0 - 0.01, lift - 0.16], [x + 0.16, y0 - 0.01, lift], [x + 0.16, y0 - 0.01, lift], i % 2 ? orange : green); }
}

// ── 전등과 놓인 것들 ───────────────────────────────────────

// 술 달린 비단 갓을 쓴 둥근 등 하나
function lampshade(n, x, y, h, r = 0.24) { const m = 8, ring = (k, d) => Array.from({ length: m + 1 }, (_, i) => { const a = (-i / m) * Math.PI * 2, s = r * k * (i % 2 ? 1.1 : 0.94); return [x + Math.cos(a) * s, y + Math.sin(a) * s, h - d - (i % 2 ? 0.03 : 0)]; }); web(n, [ring(1.25, 0.2), ring(1.05, 0.1), ring(0.35, 0)].map((q) => [...q].reverse()), shade); n.lathe(x, y, [[0, h - 0.34], [r * 0.6, h - 0.24], [r * 0.6, h - 0.12], [0, h - 0.04]], globe, { n: 8 }); }
// 큰 등: 북처럼 둥근 갓 둘레에 작은 등 여섯이 매달린다
function chandelier(n, x, y, h, top, big = 1) {
  n.rod([x, y, h + 0.5], [x, y, top], 0.03, brass, { n: 5, cap: false }); n.lathe(x, y, [[0.6 * big, h - 0.1], [0.63 * big, h - 0.06], [0.63 * big, h + 0.24], [0.56 * big, h + 0.27]], shade, { n: 16 }); n.lathe(x, y, [[0.64 * big, h - 0.13], [0.65 * big, h - 0.08]], fringe, { n: 16 }); n.lathe(x, y, [[0.56 * big, h + 0.27], [0.36 * big, h + 0.42], [0.08, h + 0.52], [0, h + 0.6]], brass, { n: 14 }); n.lathe(x, y, [[0, h - 0.32], [0.26 * big, h - 0.2], [0.3 * big, h - 0.04], [0, h + 0.1]], globe, { n: 10 });
  if (big >= 1) for (let k = 0; k < 6; k++) { const a = k * (Math.PI / 3) + 0.3, u = x + Math.cos(a) * 1.05, v = y + Math.sin(a) * 1.05; n.rod([x + Math.cos(a) * 0.4, y + Math.sin(a) * 0.4, h + 0.42], [u, v, h + 0.5], 0.018, brass, { n: 4, cap: false }); lampshade(n, u, v, h + 0.5, 0.26); }
  n.lamp(x, y, h - 0.35, { power: big >= 1 ? 34 : 13, warm: 0.75, show: false });
}
function lights(n) {
  for (const x of [-4.4, 4.4]) for (const y of [6.7, 11.1]) chandelier(n, x, y, 6.1, 10.8);
  for (const [x, y] of [[-9.8, 2.6], [-9.8, 8.8], [-9.8, 15], [9.8, 2.6], [9.8, 8.8], [9.8, 15], [-4.9, 2.4], [4.9, 2.4], [0, 15.2]]) chandelier(n, x, y, 4.2, LOW, 0.62);
  for (const x of [-HX, -2.46, 2.46, HX]) for (const y of [H0, H1]) { const s = y === H0 ? -1 : 1; for (const [a, b] of [[s * 0, 0.55], [0.55, 0]]) { const u = x + a * (x > 0 ? -1 : 1), v = y - s * b; n.rod([x, y, 4], [u, v, 4.12], 0.02, brass, { n: 4, cap: false }); lampshade(n, u, v, 4.12, 0.2); } }
}
function things(n) {
  // 네모난 유리 등 둘
  for (const x of [-3.3, 3.3]) { const y = 3; n.box(x - 0.24, y - 0.24, 0, x + 0.24, y + 0.24, 0.16, black, { faces: "NSEWT" }); n.box(x - 0.17, y - 0.17, 0.3, x + 0.17, y + 0.17, 1.25, skin("#FFE6B4", "plain", { emit: 0.7 }), { faces: "NSEW" }); for (const a of [-0.19, 0.19]) for (const b of [-0.19, 0.19]) n.box(x + a - 0.02, y + b - 0.02, 0.16, x + a + 0.02, y + b + 0.02, 1.4, wood, { faces: "NSEW" }); for (const h of [0.6, 0.95]) n.box(x - 0.2, y - 0.2, h, x + 0.2, y + 0.2, h + 0.025, wood, { faces: "NSEW" }); n.box(x - 0.26, y - 0.26, 1.4, x + 0.26, y + 0.26, 1.48, wood, { faces: "NSEWTB" }); n.stop(box4(x - 0.24, y - 0.24, x + 0.24, y + 0.24), 1.4); n.lamp(x, y, 1.7, { power: 2, warm: 0.85, show: false }); }
  // 어좌를 두른 나무 기둥과 줄
  const post = [[-4.9, 12.6], [-4.9, 10.8], [-4.9, 9], [-3.4, 7.4], [-1.7, 7.1], [0, 7], [1.7, 7.1], [3.4, 7.4], [4.9, 9], [4.9, 10.8], [4.9, 12.6]]; post.forEach(([x, y], i) => { n.lathe(x, y, [[0.15, 0], [0.13, 0.05], [0.035, 0.09], [0.03, 0.82], [0.055, 0.88], [0, 0.95]], carved, { n: 8 }); const q = post[i + 1]; if (!q) return; const c = [(x + q[0]) / 2, (y + q[1]) / 2, 0.6]; n.rod([x, y, 0.82], c, 0.018, white, { n: 4, cap: false }); n.rod(c, [...q, 0.82], 0.018, white, { n: 4, cap: false }); n.bar([x, y], q, 0, 0.9); n.bar(q, [x, y], 0, 0.9); });
}
