// 경복궁 근정전의 안: 두 층으로 솟은 통칸 하나에 어좌가 놓인 임금의 정전.
// 붉은 높은 기둥, 층층이 내민 초록 공포, 우물천장과 그 한가운데의 칠조룡, 닫집 밑의 어좌와 일월오봉도, 검은 전돌 바닥은 공개된 사진의 모습을 따랐다.
import { box4, skin } from "./tour-nook.js?v=20261227bangbae3";

// 문은 겉모습(tour-site-palace.js의 geunjeongjeon)의 앞면 가운데 칸 [a 0, b -10.5], 바닥은 두 겹 월대와 기단 위
export const SITE = {
  name: "경복궁 근정전", short: "근정전", at: [-1504.7, 8007.01], n: [-0.0471, -0.9989], h: 22.52, wide: 5.3, tall: 4.2, porch: 1.9,
  sure: "정면 5칸 옆면 5칸의 통층, 높은 기둥, 공포와 우물천장, 칠조룡, 어좌와 닫집과 일월오봉도, 전돌 바닥은 공개된 사진을 따랐다. 칸의 너비는 겉모습에 맞춰 고르게 나눴고 높이와 어좌의 크기, 단청 무늬는 어림",
};

const X = 14.8, Y = 20.75, BX = [-15.05, -9.03, -3.01, 3.01, 9.03, 15.05], BY = [0, 4.2, 8.4, 12.6, 16.8, 21], [HX, H0, H1] = [9.03, 4.2, 16.8], LOW = 6.5, TOP = 12.6; // 안벽, 기둥 줄, 높은 칸의 반폭과 앞뒤, 바깥칸 천장, 가운데 천장

const red = skin("#8F2F20", "plain", { gloss: 0.3 }), rust = skin("#6E2A20"), green = skin("#3F8A6E", "plain", { gloss: 0.15 }), back = skin("#2F5548"), jade = skin("#6FB590"), dark = skin("#1F4A41"), blue = skin("#2F4C9C"), orange = skin("#D9703C"), white = skin("#EFE7D8"), pink = skin("#E9A98E"), gilt = skin("#D9AE45", "plain", { gloss: 0.5, emit: 0.08 });
const brick = skin("#4C4F57", "tile", { gloss: 0.42, size: 0.42 }), stone = skin("#C9C3B6", "stone", { gloss: 0.1 }), paper = skin("#EFEBDF", "paper", { emit: 0.16 }), lattice = skin("#B9AE97"), black = skin("#121213"), throne = skin("#A3261C", "plain", { gloss: 0.45 });

export function build(n) {
  n.step = 2;
  n.room("근정전", box4(-X, 0, X, Y), { high: TOP, dark: true });
  n.flat(box4(-X, 0.25, X, Y), 0, brick, { step: 1.8 }); n.flat(box4(-2.65, 0, 2.65, 0.25), 0, stone);
  walls(n); pillars(n); aisle(n); lofty(n); seat(n); things(n);
  for (const x of [-5.4, 0, 5.4]) for (const y of [7.6, 13.4]) n.lamp(x, y, 6.2, { power: 34, warm: 0.45, show: false }); for (const x of [-12, 12]) for (const y of [2.6, 10.5, 18.6]) n.lamp(x, y, 4.4, { power: 12, warm: 0.45, show: false }); for (const x of [-5.6, 5.6]) for (const y of [2.4, 18.8]) n.lamp(x, y, 4.4, { power: 12, warm: 0.45, show: false }); n.lamp(0, 13.4, 4.4, { power: 9, warm: 0.6, show: false });
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 5, tall: 4.2, face: [SITE.wide, SITE.tall] });
  return n;
}

// 단청을 올린 가로 부재. p에서 q까지, 두 끝에 머리초 띠를 두른다
const BAND = [[0.1, rust], [0.09, orange], [0.05, white], [0.16, blue], [0.05, white], [0.12, orange], [0.14, jade]];
const turnOf = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function beam(n, p, q, low, high, thick = 0.36, main = green) {
  const l = long(p, q), t = thick / 2;
  n.put(p[0], p[1], 0, turnOf(p, q), () => { const cut = (a, b, s) => n.box(a, -t, low, b, t, high, s, { faces: "NSB", step: 4 }); let a = 0; for (const [w, s] of BAND) { cut(a, a + w, s); cut(l - a - w, l - a, s); a += w; } cut(a, l - a, main); for (const e of [-1, 1]) n.box(a, e * t - 0.004, low + (high - low) * 0.12, l - a, e * t + 0.004, low + (high - low) * 0.2, blue, { faces: e > 0 ? "N" : "S", step: 4 }); });
}

// 벽: 앞은 가운데 칸이 열린 창살문, 옆과 뒤는 초록 머름 위의 하얀 창살창
function walls(n) {
  const sides = [[[-15.05, 0.25], [15.05, 0.25], BX, true], [[X, 0], [X, 21], BY], [[15.05, Y], [-15.05, Y], BX], [[-X, 21], [-X, 0], BY]];
  for (const [a, b, bays, front] of sides) {
    const l = long(a, b), from = bays[0];
    n.put(a[0], a[1], 0, turnOf(a, b), () => {
      for (let i = 0; i < 5; i++) {
        const p = bays[i] - from + 0.3, q = bays[i + 1] - from - 0.3, open = front && i === 2;
        if (!open) {
          n.sheet([q, 0, 0], [p, 0, 0], [p, 0, 0.95], [q, 0, 0.95], green); n.box(p, 0, 0.95, q, 0.09, 1.07, red, { faces: "NTB" }); n.sheet([q, 0, 1.07], [p, 0, 1.07], [p, 0, 3.9], [q, 0, 3.9], paper); const w = (q - p) / 4;
          for (let k = 0; k <= 4; k++) n.box(p + k * w - 0.05, 0, 0.1, p + k * w + 0.05, 0.07, 3.9, red, { faces: "NEW", step: 4 });
          for (let k = 0; k < 4; k++) for (let j = 1; j < 9; j++) { const s = p + k * w + 0.05 + ((w - 0.1) * j) / 9; n.box(s - 0.012, 0, 1.07, s + 0.012, 0.03, 3.9, lattice, { faces: "N", step: 4 }); }
          for (let h = 1.35; h < 3.9; h += 0.32) n.box(p, 0, h - 0.012, q, 0.032, h + 0.012, lattice, { faces: "N", step: 6 });
          n.bar([p - 0.3, 0], [q + 0.3, 0], 0, 5);
        }
        n.box(p, 0, 3.9, q, 0.12, 4.12, red, { faces: "NB" }); n.sheet([q, 0, 4.12], [p, 0, 4.12], [p, 0, 4.75], [q, 0, 4.75], paper); for (let s = p + 0.1; s < q; s += 0.24) n.box(s, 0, 4.12, s + 0.03, 0.03, 4.75, red, { faces: "N" });
      }
      n.sheet([l, 0, 4.75], [0, 0, 4.75], [0, 0, LOW], [l, 0, LOW], rust, { step: 3 });
    });
    if (!front) n.pane(a, b, 1.1, 3.9, { glass: false, panes: 5, open: 0.34, sky: 0.8 });
  }
  for (const [p, q] of [[-14.7, -3.3], [3.3, 14.7]]) n.pane([p, 0.25], [q, 0.25], 1.1, 3.9, { glass: false, panes: 2, open: 0.34, sky: 0.8 });
  n.pane([-2.65, 0.02], [2.65, 0.02], 0.02, 4.1, { glass: false, panes: 1, open: 1 });
  for (const e of [-1, 1]) { // 가운데 칸의 문틀과 안으로 열어 둔 문짝
    const x = e * 2.7; if (e > 0) n.sheet([x, 0, 0], [x, 0.25, 0], [x, 0.25, 4.2], [x, 0, 4.2], red); else n.sheet([x, 0.25, 0], [x, 0, 0], [x, 0, 4.2], [x, 0.25, 4.2], red); n.bar([x, 0], [x, 0.3], 0, 5); n.bar([e * 3.4, 0.25], [x, 0.25], 0, 5);
    n.put(e * 2.62, 0.3, 0, 90, () => door(n, 1.15));
  }
  n.sheet([-2.7, 0.25, 4.2], [2.7, 0.25, 4.2], [2.7, 0, 4.2], [-2.7, 0, 4.2], red);
}
function door(n, v) { // 창살문 한 짝. 원점에서 +x로 선다
  n.box(0, -0.035, 0.05, v, 0.035, 0.9, green, { faces: "NSEW" }); n.box(0.08, -0.012, 0.98, v - 0.08, 0.012, 3.8, paper, { faces: "NS" });
  for (const [i, j, k, h] of [[0, 0.05, 0.08, 3.88], [v - 0.08, 0.05, v, 3.88], [0, 0.9, v, 0.98], [0, 3.8, v, 3.88]]) n.box(i, -0.04, j, k, 0.04, h, red, { faces: "NSEWT" });
  for (let s = 0.16; s < v - 0.1; s += 0.12) n.box(s, -0.025, 0.98, s + 0.02, 0.025, 3.8, lattice, { faces: "NS" }); for (let h = 1.2; h < 3.8; h += 0.28) n.box(0.08, -0.028, h, v - 0.08, 0.028, h + 0.02, lattice, { faces: "NS" });
  n.stop([[0, -0.05], [v, -0.05], [v, 0.05], [0, 0.05]], 3.9);
}

// 기둥: 벽의 둥근 기둥과 안쪽의 높은 기둥 열둘
function pillars(n) {
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { if (i % 5 && j % 5) continue; const x = Math.sign(BX[i]) * Math.min(Math.abs(BX[i]), X), y = Math.max(0.3, Math.min(Y, BY[j])); n.lathe(x, y, [[0.3, 0], [0.28, 5.2]], red, { n: 12 }); }
  for (const x of [-HX, -3.01, 3.01, HX]) for (const y of [H0, 8.4, 12.6, H1]) {
    if (Math.abs(x) < 4 && y > 5 && y < 16) continue;
    n.lathe(x, y, [[0.8, 0.02], [0.76, 0.1], [0.5, 0.2]], stone, { n: 14 }); n.lathe(x, y, [[0.4, 0.2], [0.38, 5], [0.35, 10.2]], red, { n: 16 }); n.lathe(x, y, [[0.41, 1.95], [0.41, 2.05]], black, { n: 16 }); n.stop(box4(x - 0.38, y - 0.38, x + 0.38, y + 0.38), 9); n.hide(x - 0.28, y - 0.28, 0, x + 0.28, y + 0.28, 9);
  }
}

// 공포 한 벌: 벽(y=0)에서 +y로 층층이 내민다. h는 밑, 혀처럼 말린 끝에 분홍 밑과 옥색 옆
function cluster(n, h, tiers = 4, out = 0.42, up = 0.38, wide = 1.15) {
  for (let k = 0; k < tiers; k++) {
    const y = (k + 1) * out, b = h + k * up;
    n.box(-0.07, 0, b, 0.07, y, b + 0.2, green, { faces: "EWB" }); n.sheet([0.12, y, b], [-0.12, y, b], [-0.09, y + 0.24, b + 0.24], [0.09, y + 0.24, b + 0.24], pink); n.sheet([-0.09, y, b + 0.02], [-0.09, y + 0.24, b + 0.24], [-0.09, y, b + 0.24], [-0.09, y, b + 0.24], jade); n.sheet([0.09, y + 0.24, b + 0.24], [0.09, y, b + 0.02], [0.09, y, b + 0.24], [0.09, y, b + 0.24], jade);
    n.box(-wide / 2, y - 0.3, b + 0.2, wide / 2, y - 0.2, b + 0.34, k % 2 ? dark : green, { faces: "NB" }); for (const e of [-1, 1]) n.box(e * wide * 0.42 - 0.07, y - 0.32, b + 0.3, e * wide * 0.42 + 0.07, y - 0.16, b + 0.4, orange, { faces: "NB" });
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
  c.forEach((a, i) => { const b = c[(i + 1) % 4]; beam(n, a, b, 4.75, 5.15, 0.4); brackets(n, a, b, 5.15, i % 2 ? 9 : 14, { tiers: 3, out: 0.36, up: 0.4 }); });
  for (const r of [[-X + 1.1, 1.35, X - 1.1, H0], [-X + 1.1, H1, X - 1.1, Y - 1.1], [-X + 1.1, H0, -HX, H1], [HX, H0, X - 1.1, H1]]) coffer(n, ...r, LOW, 0.86);
  for (const x of [-3.01, 3.01, -HX, HX]) { beam(n, [x, 0.3], [x, H0 - 0.3], 4.7, 5.3); beam(n, [x, H1 + 0.3], [x, Y - 0.05], 4.7, 5.3); }
  for (const y of [H0, 8.4, 12.6, H1]) for (const e of [-1, 1]) beam(n, [e * (HX + 0.3), y], [e * (X - 0.05), y], 4.7, 5.3);
}

// 가운데의 높은 칸: 창방과 머름, 빛이 드는 윗창, 다섯 줄로 내민 공포, 우물천장과 칠조룡
function lofty(n) {
  const c = [[-HX, H0], [HX, H0], [HX, H1], [-HX, H1]];
  c.forEach((a, i) => {
    const b = c[(i + 1) % 4], l = long(a, b), w = l / 3, on = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let k = 0; k < 3; k++) beam(n, on((k + 0.03) / 3), on((k + 0.97) / 3), 6.35, 7.05, 0.46);
    n.put(a[0], a[1], 0, turnOf(a, b), () => {
      n.box(0, -0.12, 7.05, l, 0.12, 7.16, white, { faces: "NSB", step: 4 }); n.box(0, -0.08, 7.16, l, 0.08, 7.75, rust, { faces: "NS", step: 3 }); for (let s = 0.4; s < l - 0.3; s += 0.72) n.box(s, 0.08, 7.32, s + 0.44, 0.1, 7.58, white, { faces: "N" });
      n.box(0, -0.2, 7.75, l, 0.2, 7.95, jade, { faces: "NSBT", step: 4 }); for (let s = 0.1, k = 0; s < l - 0.2; s += 0.36, k++) n.box(s, 0.2, 7.78, s + 0.2, 0.215, 7.92, k % 2 ? orange : blue, { faces: "N" });
      n.sheet([l, 0, 7.95], [0, 0, 7.95], [0, 0, 9.05], [l, 0, 9.05], paper, { step: 3 }); for (let s = 0.12; s < l; s += 0.3) n.box(s, 0, 7.95, s + 0.035, 0.03, 9.05, red, { faces: "N" }); n.box(0, 0, 8.46, l, 0.04, 8.52, red, { faces: "N", step: 4 });
      n.box(0, 0, 9.05, l, 0.14, 9.5, green, { faces: "NB", step: 4 }); n.box(0, 0.14, 9.2, l, 0.146, 9.32, orange, { faces: "N", step: 6 });
      for (let k = 0; k < 3; k++) for (const e of [0, 1]) for (let j = 0; j < 5; j++) { const s = k * w + (e ? w - 0.42 - j * 0.2 : 0.42 + j * 0.2), q = s + (e ? -0.2 : 0.2); n.box(Math.min(s, q), -0.05, 6.35 - 0.62 * (1 - j / 5), Math.max(s, q), 0.05, 6.35, j % 2 ? jade : orange, { faces: "NSB" }); } // 기둥 옆에 드리운 낙양각
      n.pane([0.3, 0.05], [l - 0.3, 0.05], 8, 9, { glass: false, panes: 3, open: 0.5, sky: 1 });
    });
    brackets(n, a, b, 9.5, i % 2 ? 8 : 12, { tiers: 5, out: 0.4, up: 0.5 });
  });
  const [x, y0, y1] = [HX - 2, H0 + 2, H1 - 2], [wx, w0, w1] = [2, 8.7, 12.3], h = TOP - 0.45, up = h + 0.95, my = (w0 + w1) / 2;
  for (const r of [[-x, y0, x, w0], [-x, w1, x, y1], [-x, w0, -wx, w1], [wx, w0, x, w1]]) coffer(n, ...r, h, 0.82);
  // 한가운데의 깊은 우물과 황금빛 용 두 마리
  const ring = box4(-wx, w0, wx, w1), inner = box4(-wx + 0.35, w0 + 0.35, wx - 0.35, w1 - 0.35);
  ring.forEach((a, i) => { const j = (i + 1) % 4; n.sheet([...ring[j], h], [...a, h], [...inner[i], up], [...inner[j], up], dark); n.sheet([...ring[j], h - 0.06], [...a, h - 0.06], [...a, h + 0.1], [...ring[j], h + 0.1], orange); }); n.flat(inner, up, black, { down: true });
  for (const e of [-1, 1]) dragon(n, 0, my, h + 0.5, e); n.lathe(0, my, [[0, h + 0.3], [0.2, h + 0.42], [0.2, h + 0.5], [0, h + 0.6]], white, { n: 10 });
  for (let k = 0; k < 9; k++) { const t = k * 2.4, r = 0.75 + (k % 3) * 0.32, u = Math.cos(t) * r, v = my + Math.sin(t) * r * 0.8; n.box(u - 0.13, v - 0.07, h + 0.62, u + 0.13, v + 0.07, h + 0.68, [blue, orange, jade][k % 3], { faces: "NSEWB" }); }
}
// 용: S자로 굽은 몸과 갈기, 발가락 일곱의 발 넷
function dragon(n, x, y, h, e) {
  const N = 14, at = (t) => { const a = t * Math.PI * 1.55 - 0.5, r = 1.28 - t * 0.35; return [x + e * Math.cos(a) * r * 1.05, y + e * (Math.sin(a) * r * 0.62 + 0.42), h - Math.sin(t * 9) * 0.08]; };
  for (let i = 0; i < N; i++) { const p = at(i / N), q = at((i + 1) / N), r = 0.13 * (1 - (i / N) * 0.7); n.rod(p, q, r, gilt, { n: 7, cap: false, r2: r * 0.95 }); if (i % 2) n.rod(p, [p[0] + (p[0] - x) * 0.14, p[1] + (p[1] - y) * 0.14, p[2]], 0.05, throne, { n: 4 }); }
  const [a, b] = [at(0), at(0.06)], l = long(b, a), [ux, uy] = [(a[0] - b[0]) / l, (a[1] - b[1]) / l]; n.rod(a, [a[0] + ux * 0.34, a[1] + uy * 0.34, a[2] - 0.05], 0.17, gilt, { n: 7, r2: 0.09 }); for (const s of [-1, 1]) n.rod(a, [a[0] - ux * 0.3 - uy * s * 0.2, a[1] - uy * 0.3 + ux * s * 0.2, a[2]], 0.03, white, { n: 4 });
  for (const t of [0.2, 0.38, 0.6, 0.8]) { const p = at(t), s = t < 0.5 ? 1 : -1, d = [(p[0] - x) * s, (p[1] - y) * s], m = Math.hypot(...d) || 1, q = [p[0] + (d[0] / m) * 0.3, p[1] + (d[1] / m) * 0.3, p[2] - 0.04]; n.rod(p, q, 0.04, gilt, { n: 5 }); for (let k = 0; k < 7; k++) { const w = Math.atan2(d[1], d[0]) + (k - 3) * 0.42; n.rod(q, [q[0] + Math.cos(w) * 0.13, q[1] + Math.sin(w) * 0.13, q[2]], 0.014, gilt, { n: 3, cap: false }); } }
}

// ── 어좌 ────────────────────────────────────────────────────

function seat(n) {
  const y0 = 15.1, y1 = 18.9, W = 2.55, H = 1.25, deep = skin("#7E1B15", "plain", { gloss: 0.4 });
  // 보탑: 돌 댓돌, 붉은 단과 금빛 판, 난간, 앞과 양옆의 계단
  n.box(-W - 0.25, y0 - 0.25, 0, W + 0.25, y1, 0.14, stone, { faces: "NSEWT" }); n.box(-W, y0, 0.14, W, y1, H, throne, { faces: "NSEWT", stop: true }); n.box(-W - 0.08, y0 - 0.08, H - 0.12, W + 0.08, y1, H, deep, { faces: "NSEWTB" });
  for (const h of [0.34, 0.62, 0.9]) for (let x = -W + 0.12; x < W - 0.5; x += 0.52) if (Math.abs(x + 0.21) > 0.72) n.box(x, y0 - 0.02, h, x + 0.42, y0, h + 0.17, h === 0.62 ? gilt : deep, { faces: "S" });
  const rail = (a, b) => { const l = long(a, b), k = Math.max(1, Math.round(l / 0.42)); n.rod([...a, H + 0.42], [...b, H + 0.42], 0.03, throne, { n: 5 }); n.rod([...a, H + 0.2], [...b, H + 0.2], 0.02, gilt, { n: 4 }); for (let i = 0; i <= k; i++) { const p = [a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k]; n.lathe(...p, [[0.035, H], [0.03, H + 0.44], [0.055, H + 0.5], [0, H + 0.58]], throne, { n: 6 }); } };
  rail([-W, y0], [-0.62, y0]); rail([0.62, y0], [W, y0]); for (const e of [-1, 1]) { rail([e * W, y0], [e * W, 16.1]); rail([e * W, 17.1], [e * W, y1]); }
  for (let i = 0; i < 5; i++) { const h = H - (i + 1) * 0.21; n.box(-0.58, y0 - 0.26 * (i + 1), 0.02, 0.58, y0 - 0.26 * i, h, i % 2 ? throne : deep, { faces: "SEWT" }); for (const e of [-1, 1]) n.box(e > 0 ? W + 0.26 * i : -W - 0.26 * (i + 1), 16.15, 0.02, e > 0 ? W + 0.26 * (i + 1) : -W - 0.26 * i, 17.05, h, i % 2 ? throne : deep, { faces: "NSEWT" }); }
  for (const e of [-1, 1]) n.rod([e * 0.6, y0 - 1.3, 0.55], [e * 0.6, y0, H + 0.42], 0.03, throne, { n: 5 }); n.stop(box4(-0.62, y0 - 1.35, 0.62, y0), 1.2); for (const e of [-1, 1]) n.stop(box4(e > 0 ? W : -W - 1.3, 16.1, e > 0 ? W + 1.3 : -W, 17.1), 1.2);
  sunmoon(n, 18.5, H);
  // 어좌: 용을 새긴 등받이와 그 뒤의 낮은 병풍
  n.put(0, 17.75, H, 180, () => {
    for (const [x, w, h, t] of [[0, 1.35, 1.42, 0], [-0.96, 0.58, 1.08, 22], [0.96, 0.58, 1.08, -22]]) n.put(x, t ? 0.1 : 0, 0, t, () => { n.box(-w / 2, -0.05, 0, w / 2, 0, h, throne, { faces: "NSEWT" }); n.box(-w / 2 + 0.07, 0, 0.5, w / 2 - 0.07, 0.012, h - 0.1, gilt, { faces: "N" }); n.box(-w / 2 + 0.13, 0.012, 0.56, w / 2 - 0.13, 0.02, h - 0.17, deep, { faces: "N" }); for (let i = 0; i < 5; i++) n.lathe(-w / 2 + ((i + 0.5) * w) / 5, -0.02, [[0.05, h], [0.07, h + 0.08], [0, h + 0.18 + (i === 2 ? 0.1 : 0)]], gilt, { n: 6 }); });
    n.box(-0.62, 0.12, 0, 0.62, 0.95, 0.42, throne, { faces: "NEW" }); n.box(-0.66, 0.1, 0.42, 0.66, 1, 0.5, deep, { faces: "NEWT" }); n.box(-0.52, 0.2, 0.5, 0.52, 0.92, 0.58, skin("#C9972F", "cloth"), { faces: "NEWT" }); n.box(-0.6, 0.955, 0.08, 0.6, 0.965, 0.36, gilt, { faces: "N" });
    n.box(-0.6, 0.1, 0.5, 0.6, 0.18, 1.12, throne, { faces: "NEWT" }); n.box(-0.44, 0.18, 0.66, 0.44, 0.195, 1.04, gilt, { faces: "N" }); n.lathe(0, 0.2, [[0, 0.68], [0.17, 0.74], [0.2, 0.85], [0.17, 0.96], [0, 1.01]], throne, { n: 10, squash: 0.2 });
    for (const e of [-1, 1]) { n.box(e * 0.64 - 0.04, 0.15, 0.5, e * 0.64 + 0.04, 0.92, 0.84, throne, { faces: "NEWT" }); n.lathe(e * 0.64, 0.95, [[0.05, 0.8], [0.09, 0.88], [0, 1]], gilt, { n: 7 }); } for (let i = -2; i <= 2; i++) n.lathe(i * 0.24, 0.14, [[0.07, 1.12], [0.08, 1.2], [0, 1.32 - Math.abs(i) * 0.05]], gilt, { n: 6 });
  });
  canopy(n, y0 + 0.5, y1, W);
}
// 일월오봉도: 푸른 하늘에 해와 달, 다섯 봉우리, 두 줄기 폭포와 물결, 붉은 소나무
function sunmoon(n, y, H) {
  const w = 1.85, low = H + 0.45, high = H + 3.3, at = (x, h, d = 0) => [x, y - d, h], face = (p, q, r, s, look) => n.sheet(p, q, r, s, look), navy = skin("#22348A"), hill = skin("#5E7A3C"), ridge = skin("#A78F3C"), sea = skin("#3E7C8E"), foam = skin("#DCE6DA"), trunk = skin("#A24A2C");
  n.box(-w - 0.12, y - 0.05, H, w + 0.12, y + 0.08, high + 0.12, throne, { faces: "NSEWT" }); n.box(-w - 0.06, y - 0.055, low - 0.05, w + 0.06, y - 0.05, high + 0.06, gilt, { faces: "S" }); face(at(-w, low, 0.06), at(w, low, 0.06), at(w, high, 0.06), at(-w, high, 0.06), navy);
  const peak = (x, r, h, d, look) => { face(at(x - r, low + 0.5, d), at(x + r, low + 0.5, d), at(x + r * 0.22, h, d), at(x - r * 0.22, h, d), look); n.sheet(at(x - r * 0.22, h, d), at(x + r * 0.22, h, d), at(x, h + 0.16, d), at(x, h + 0.16, d), look); };
  for (const [x, r, h] of [[0, 0.72, low + 2.15], [-0.75, 0.6, low + 1.85], [0.75, 0.6, low + 1.85], [-1.32, 0.5, low + 1.5], [1.32, 0.5, low + 1.5]]) { const d = 0.065 + (Math.abs(x) > 0.5 ? 0.004 : 0) + (Math.abs(x) > 1 ? 0.004 : 0); peak(x, r, h, d, ridge); peak(x, r * 0.72, h - 0.14, d + 0.002, hill); }
  for (const x of [-0.42, 0.42]) face(at(x - 0.035, low + 0.45, 0.08), at(x + 0.035, low + 0.45, 0.08), at(x + 0.025, low + 1.25, 0.08), at(x - 0.025, low + 1.25, 0.08), foam); face(at(-w, low, 0.082), at(w, low, 0.082), at(w, low + 0.55, 0.082), at(-w, low + 0.55, 0.082), sea); for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) { const x = -w + 0.16 + i * 0.31 + (k % 2) * 0.12, h = low + 0.1 + k * 0.17; n.sheet(at(x - 0.1, h, 0.085), at(x + 0.1, h, 0.085), at(x, h + 0.09, 0.085), at(x, h + 0.09, 0.085), foam); }
  const disc = (x, h, r, look) => { for (let i = 0; i < 4; i++) { const p = (k) => { const a = (k * Math.PI) / 4; return at(x + Math.cos(a) * r, h + Math.sin(a) * r, 0.07); }; n.sheet(at(x, h, 0.07), p(i * 2), p(i * 2 + 1), p(i * 2 + 2), look); } }; disc(-1.05, high - 0.4, 0.16, foam); disc(1.05, high - 0.4, 0.16, skin("#C9301F", "plain", { emit: 0.1 }));
  for (const e of [-1, 1]) { const x = e * (w - 0.18); face(at(x - 0.05, low + 0.4, 0.09), at(x + 0.05, low + 0.4, 0.09), at(x - e * 0.12 + 0.03, low + 1.7, 0.09), at(x - e * 0.12 - 0.03, low + 1.7, 0.09), trunk); for (const [u, h] of [[0.02, 1.75], [-0.2, 1.5], [0.06, 1.25]]) face(at(x + e * u - 0.2, low + h - 0.07, 0.094), at(x + e * u + 0.2, low + h - 0.07, 0.094), at(x + e * u + 0.12, low + h + 0.09, 0.094), at(x + e * u - 0.12, low + h + 0.09, 0.094), dark); }
}
// 닫집(당가): 작은 처마처럼 층층이 내민 초록 공포와 금빛 판, 드리운 술
function canopy(n, y0, y1, W) {
  const lift = 4.6; for (const e of [-1, 1]) for (const y of [y0 + 0.2, y1 - 0.15]) n.rod([e * (W - 0.12), y, y > y0 + 1 ? 1.25 : lift + 0.1], [e * (W - 0.12), y, lift + 0.9], 0.07, throne, { n: 8 });
  const tier = (o, low, high, look, more) => n.box(-W + 0.05 - o, y0 - o, low, W - 0.05 + o, y1, high, look, { faces: "SEWB", ...more });
  tier(0, lift, lift + 0.62, throne); for (let i = 0; i < 7; i++) for (const h of [0.1, 0.36]) { const x = -W + 0.2 + i * 0.68; n.box(x, y0 - 0.012, lift + h, x + 0.54, y0, lift + h + 0.18, gilt, { faces: "S" }); n.box(x + 0.05, y0 - 0.02, lift + h + 0.04, x + 0.49, y0 - 0.012, lift + h + 0.14, green, { faces: "S" }); }
  for (let k = 0; k < 5; k++) { tier(0.08 + k * 0.09, lift + 0.62 + k * 0.13, lift + 0.72 + k * 0.13, k % 2 ? dark : green); for (let i = 0; i < 16; i++) { const x = -W + 0.1 + i * 0.32; n.box(x, y0 - 0.12 - k * 0.09, lift + 0.6 + k * 0.13, x + 0.09, y0 - 0.08 - k * 0.09, lift + 0.7 + k * 0.13, k % 2 ? gilt : jade, { faces: "SB" }); } }
  tier(0.6, lift + 1.27, lift + 1.4, orange); tier(0.66, lift + 1.4, lift + 1.62, jade); n.flat(box4(-W - 0.6, y0 - 0.6, W + 0.6, y1), lift + 1.62, dark); for (let i = 0; i < 18; i++) { const x = -W - 0.55 + i * 0.34; n.box(x, y0 - 0.672, lift + 1.44, x + 0.2, y0 - 0.66, lift + 1.56, i % 2 ? pink : blue, { faces: "S" }); }
  for (const x of [-W + 0.3, -0.85, 0.85, W - 0.3]) n.lathe(x, y0 - 0.02, [[0, lift - 0.42], [0.07, lift - 0.32], [0.04, lift - 0.2], [0.09, lift - 0.08], [0.05, lift]], gilt, { n: 7 }); for (let i = 0; i < 12; i++) { const x = -W + 0.25 + i * 0.44; n.sheet([x - 0.16, y0 - 0.01, lift], [x, y0 - 0.01, lift - 0.16], [x + 0.16, y0 - 0.01, lift], [x + 0.16, y0 - 0.01, lift], i % 2 ? orange : green); }
}

// 놓인 것들: 네모난 등, 촛대, 긴 걸상, 붉은 막이, 향로
function things(n) {
  const wood = skin("#6B4630", "grain", { gloss: 0.3 }), warm = skin("#FFE6B4", "plain", { emit: 0.75 });
  for (const [x, y] of [[-3.9, 14.4], [3.9, 14.4], [-8, 5.6], [8, 5.6], [-8, 15.4], [8, 15.4]]) { n.box(x - 0.2, y - 0.2, 0, x + 0.2, y + 0.2, 0.12, black, { faces: "NSEWT" }); n.box(x - 0.15, y - 0.15, 0.32, x + 0.15, y + 0.15, 0.95, warm, { faces: "NSEW" }); for (const a of [-0.16, 0.16]) for (const b of [-0.16, 0.16]) n.box(x + a - 0.02, y + b - 0.02, 0.12, x + a + 0.02, y + b + 0.02, 1.1, black, { faces: "NSEW" }); n.box(x - 0.22, y - 0.22, 1.1, x + 0.22, y + 0.22, 1.18, black, { faces: "NSEWTB" }); n.stop(box4(x - 0.2, y - 0.2, x + 0.2, y + 0.2), 1.2); n.lamp(x, y, 1.6, { power: 0.9, warm: 0.85, show: false }); }
  for (const e of [-1, 1]) for (const y of [7.2, 9.6, 12]) { const x = e * 5.2; n.box(x - 0.16, y - 0.8, 0.36, x + 0.16, y + 0.8, 0.42, wood, { faces: "NSEWTB" }); for (const v of [-0.65, 0.65]) n.box(x - 0.13, y + v - 0.03, 0, x + 0.13, y + v + 0.03, 0.36, wood, { faces: "NSEW" }); n.stop(box4(x - 0.16, y - 0.8, x + 0.16, y + 0.8), 0.5); }
  for (const x of [-1.05, 1.05]) { n.box(x - 0.3, 12.75, 0.7, x + 0.3, 13.15, 0.76, throne, { faces: "NSEWTB" }); for (const a of [-0.26, 0.26]) for (const b of [12.79, 13.11]) n.rod([x + a, b, 0], [x + a, b, 0.7], 0.022, black, { n: 5 }); n.box(x - 0.18, 12.85, 0.76, x + 0.18, 13.05, 0.84, gilt, { faces: "NSEWT" }); n.stop(box4(x - 0.3, 12.75, x + 0.3, 13.15), 0.84); }
  const glaze = skin("#8FC3DC", "marble", { gloss: 0.7, size: 0.3 }); for (const e of [-1, 1]) { const x = e * 6.6, y = 2.6; n.lathe(x, y, [[0.42, 0], [0.46, 0.2], [0.4, 0.42], [0.3, 0.5]], glaze, { n: 14 }); for (let k = 0; k < 3; k++) n.rod([x + Math.cos(k * 2.1) * 0.26, y + Math.sin(k * 2.1) * 0.26, 0.48], [x + Math.cos(k * 2.1) * 0.24, y + Math.sin(k * 2.1) * 0.24, 0.8], 0.06, glaze, { n: 6 }); n.lathe(x, y, [[0.2, 0.76], [0.42, 0.95], [0.44, 1.2], [0.56, 1.26], [0.56, 1.32], [0.4, 1.34], [0.36, 1.55], [0.2, 1.62], [0, 1.64]], glaze, { n: 14 }); n.stop(box4(x - 0.45, y - 0.45, x + 0.45, y + 0.45), 1.6); }
}
