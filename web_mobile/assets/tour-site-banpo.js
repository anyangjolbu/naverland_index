// 반포의 큰 건물: 신세계백화점 강남점, JW 메리어트, 센트럴시티, 서울고속버스터미널.
// 윤곽은 건축물대장의 도형이고, 층과 창의 자리는 거리와 하늘에서 찍은 사진의 비율로 재었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const long = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const turned = (pts, back) => (back ? [...pts].reverse() : pts);
const DARK = paint("#23262A", MADE.metal), STEEL = paint("#8E979C", MADE.metal), WHITE = paint("#D9DCDB", MADE.metal), RED = paint("#B3202A", 0.5);

// 벽 a-b를 앞에서부터 m 길이로 나눈다. 마지막은 남는 만큼
function cuts(a, b, ...sizes) { const l = long(a, b), at = [0]; for (const s of sizes) at.push(at[at.length - 1] + s); at.push(l); return at.slice(1).map((t, i) => [mix(a, b, at[i] / l), mix(a, b, t / l)]); }

// 세로로 선 고리 모양의 판. face는 보는 쪽(도)
function disc(m, a, b, h, face, r0, r1, skin, n = 24) {
  const t = (face * Math.PI) / 180, side = [-Math.sin(t), Math.cos(t)], at = (r, k) => { const u = (k / n) * Math.PI * 2; return [a + side[0] * Math.cos(u) * r, b + side[1] * Math.cos(u) * r, h + Math.sin(u) * r]; };
  for (let k = 0; k < n; k++) m.plate(r0 > 0.01 ? [at(r0, k), at(r1, k), at(r1, k + 1), at(r0, k + 1)] : [at(0, 0), at(r1, k), at(r1, k + 1)], skin);
}

// 벽에 붙은 액자: 테두리와 그 안의 판. p는 벽 위의 가운데, out은 바깥 방향
function framed(m, a, b, wide, low, high, skin, { frame = DARK, thick = 0.25, rim = 0.18 } = {}) { // a-b는 벽. 그 가운데에 건다
  const l = long(a, b), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], p = mix(a, b, 0.5 - wide / 2 / l), q = mix(a, b, 0.5 + wide / 2 / l), shift = ([x, y], d) => [x + n[0] * d, y + n[1] * d], P = shift(p, thick), Q = shift(q, thick);
  m.wall(P, Q, low, high, skin);
  if (m.lod) return;
  m.wall(p, P, low, high, frame); m.wall(Q, q, low, high, frame);
  m.cap([P, Q, q, p], high, frame); m.cap([P, Q, q, p], low, frame, { down: true });
  const R = shift(P, 0.03), S = shift(Q, 0.03), d = [(b[0] - a[0]) / l * rim, (b[1] - a[1]) / l * rim], add = ([x, y], k) => [x + d[0] * k, y + d[1] * k];
  m.wall(R, S, low, low + rim, frame); m.wall(R, S, high - rim, high, frame); m.wall(R, add(R, 1), low, high, frame); m.wall(add(S, -1), S, low, high, frame);
}

const STORY = 5.1, TOP = 57, STEP = 37, GLASS = 48.5, POD = 28.7, BOX = 55.5, W = 59.6;

export function shinsegae(m) {
  m.frame(860, -115.1, 0.9351, 0.3543, 2.4, 0.31);
  const near = !m.lod, stone = "ssgStone";

  // 네 귀퉁이의 돌탑. 꼭대기에 네모 창이 줄지어 있다
  const towers = [[0, -30, 17.85, 0], [41.9, -29.4, W, 0], [0, -83, 17.85, -53], [41.9, -83, W, -53]];
  for (const [a0, b0, a1, b1] of towers) {
    const ring = rect(a0, b0, a1, b1);
    m.ring(ring, 0, 51, stone);
    m.ring(ring, 51, TOP, "ssgTop", { v: 0.6, m: 1 });
    m.cap(ring, TOP - 0.9, "roof");
    if (near) { ring.forEach((p, i) => m.wall(ring[(i + 1) % 4], p, TOP - 0.9, TOP, stone)); m.box((a0 + a1) / 2, (b0 + b1) / 2, 7, 9, TOP - 0.9, TOP + 1.6, "louver", { roof: "roof" }); }
  }
  // 탑 사이의 낮은 어깨와 가운데 몸통
  const shoulders = [[17.85, 23.1, -3.2, 2], [36.9, 41.9, -3.2, 2], [0, 0, -35.3, 3, -30], [0, 0, -53, 3, -47.2], [W - 3.4, 0, -34.4, 1, -29.4], [W - 3.4, 0, -53, 1, -48]];
  for (const [a0, a1, b0, side, b1] of shoulders) {
    const [p, q, deep] = side === 2 ? [[a1, b0], [a0, b0], [0, -6]] : side === 3 ? [[0, b1], [0, b0], [6, 0]] : [[a0, b0], [a0, b1], [-6, 0]], p2 = [p[0] + deep[0], p[1] + deep[1]], q2 = [q[0] + deep[0], q[1] + deep[1]];
    m.wall(p, q, 0, STEP, stone);
    m.wall(q, q2, 0, STEP, stone); m.wall(p2, p, 0, STEP, stone);
    m.cap([p, q, q2, p2], STEP, "roof");
    if (near) for (let k = 0; k < 6; k++) framed(m, p, q, 1.9, 8.3 + k * STORY, 10.2 + k * STORY, "cityDark", { frame: paint("#6E5349", MADE.stone), thick: 0.45, rim: 0.42 });
  }
  const core = rect(4, -83, 55.5, -5);
  m.cap(core, GLASS, "roofGreen");
  m.wall([41.9, -4.6], [17.85, -4.6], STEP, GLASS, "ssgBay"); // 어깨 위의 넓은 유리
  m.wall([2.8, -30], [2.8, -53], STEP, GLASS, "ssgSlot");
  m.wall([W - 4.6, -53], [W - 4.6, -29.4], STEP, GLASS, "ssgSlot");
  for (const ring of [rect(17.85, -5, 41.9, -4.6), rect(2.8, -53, 4, -30), rect(55.4, -53, W - 4.6, -29.4)]) m.cap(ring, GLASS, WHITE);
  // 북쪽: 둥근 유리가 떠 있고 그 밑으로 깊이 들어간 검은 유리와 문
  const bay = arc(30, -11.6, 10.8, 40, 140, 14);
  m.bend(bay, 23.8, 40.8, "ssgBay");
  m.cap(bay, 40.8, WHITE); m.cap(bay, 23.8, paint("#4B5156"), { down: true });
  m.wall([36.9, -8.2], [23.1, -8.2], 5, 23.8, "ssgSlot");
  m.wall([36.9, -8.2], [23.1, -8.2], 0, 5, "door");
  m.wall([36.9, -4.6], [23.1, -4.6], 40.8, STEP + 0.05, WHITE);
  // 서쪽과 동쪽의 깊은 유리 골
  m.wall([2.8, -35.3], [2.8, -47.2], 4.6, STEP, "ssgSlot");
  m.wall([W - 5.6, -48], [W - 5.6, -34.4], 5, STEP, "ssgSlot");
  m.wall([W - 5.6, -48], [W - 5.6, -34.4], 0, 5, "door");

  // 유리 처마
  const canopy = (p, q, out, high, low) => { // p에서 q까지의 벽에서 out만큼 내민다
    const l = long(p, q), n = [((q[1] - p[1]) / l) * out, ((p[0] - q[0]) / l) * out], r = [q[0] + n[0], q[1] + n[1]], s = [p[0] + n[0], p[1] + n[1]];
    m.plate([[...p, high], [...s, low], [...r, low], [...q, high]], "clear", { both: near });
    if (near) for (let k = 0; k <= 4; k++) { const e = mix(p, q, k / 4), f = mix(s, r, k / 4); m.rod([...e, high + 0.1], [...f, low + 0.1], 0.09, STEEL); if (k % 2 === 0) m.rod([...f, -4], [...f, low], 0.12, STEEL); }
  };
  canopy([38.4, -3.2], [21.6, -3.2], 7, 9.2, 4.9);
  canopy([0, -34.6], [0, -47.9], 6, 12.6, 9);
  canopy([W - 3.4, -49], [W - 3.4, -33.4], 6.4, 5.4, 5);

  if (near) {
    // 1층과 2층의 진열창
    for (const [p, q, base] of [[[W, 0], [41.9, 0], 0], [[17.85, 0], [0, 0], 0], [[0, -17], [0, -30], 4.6], [[0, -53], [0, -66], 4.6], [[W, -14], [W, -1], 0], [[W, -68], [W, -54], 0]]) {
      const l = long(p, q), n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
      for (const k of [0.27, 0.73]) {
        const e = mix(p, q, k - 0.2), f = mix(p, q, k + 0.2), wide = Math.min(5.2, long(e, f)), hang = ([x, y], d, h) => [x + n[0] * d, y + n[1] * d, h];
        framed(m, e, f, wide, base + 0.35, base + 3.9, "ssgWindow");
        framed(m, e, f, 2.3, base + 6.2, base + 8.6, "ssgWindow");
        m.plate([hang(e, 0.05, base + 5), hang(e, 1.3, base + 3.9), hang(f, 1.3, base + 3.9), hang(f, 0.05, base + 5)], RED, { both: true }); // 붉은 차양
      }
    }
    // 걸개그림
    for (const [p, q, wide, low, high, seed] of [[[W, 0], [41.9, 0], 9.6, 11, 25.5, 0.1], [[17.85, 0], [0, 0], 10, 13, 28.5, 0.62], [[0, -4], [0, -26], 12, 24, 41.5, 0.35], [[W, -26], [W, -4], 11, 20, 36, 0.83]]) { const old = m.seed; m.seed = seed; framed(m, p, q, wide, low, high, "poster", { frame: WHITE, thick: 0.2, rim: 0.1 }); m.seed = old; }
    for (const [a, b] of [[43.5, 6], [45, 8.5], [46.5, 6.5], [16.5, 6], [15, 8.5], [13.5, 6.5]]) { m.rod([a, b, 0], [a, b, 9.5], 0.08, STEEL); m.plate([[a - 0.6, b, 1.6], [a + 0.6, b, 1.6], [a + 0.6, b, 9], [a - 0.6, b, 9]], paint("#C9CCCB"), { both: true }); }
  }
  flower(m, 15.4, 0.15, 47.6, 90, 1.5);
  m.sign("SHINSEGAE", 7.6, 0, 44.6, 90, 4.6, { most: 12.5 });
  m.sign("SHINSEGAE", 0, -68, 44.2, 180, 6, { most: 20 });
  m.sign("SHINSEGAE", W, -68, 44.2, 0, 6, { most: 20 });

  // 회색 돌의 아랫단. 남쪽은 유리벽이 둥글게 나와 있다
  const S = -203, city = "cityStone", window = "cityWindow", face = (a, b, plan) => { // plan: [길이, 창의 칸, 층, 창이 시작하는 층]
    let from = 0;
    const l = long(a, b);
    for (const [size, n, rows, first] of plan) {
      const p = mix(a, b, from / l), q = mix(a, b, Math.min(1, (from + size) / l));
      from += size;
      if (!n) { m.wall(p, q, 0, POD, city); continue; }
      const low = first * STORY, high = (first + rows) * STORY;
      if (low) m.wall(p, q, 0, low, city);
      m.wall(p, q, low, high, window, { n, m: rows });
      if (high < POD) m.wall(p, q, high, POD, city);
    }
  };
  face([0, -83], [0, S], [[9.6, 0], [6.3, 0], [5, 0], [16, 3, 2, 2], [6, 0], [8.4, 0], [3, 0], [11, 2, 3, 1], [7, 0], [11, 2, 4, 1], [6, 0], [30.7, 6, 5, 0]]);
  face([W, S], [W, -83], [[30.7, 6, 5, 0], [6, 0], [11, 2, 4, 1], [7, 0], [11, 2, 3, 1], [3, 0], [8.4, 0], [6, 0], [16, 3, 2, 2], [20.9, 0]]);
  m.wall([0, S], [15, S], 0, POD, window, { n: 2, m: 5 });
  m.wall([42.5, S], [W, S], 0, POD, window, { n: 3, m: 5 });
  const belly = arc(28.7, S + 16.5, 21.4, 230, 310, 16);
  m.bend(belly, 0, POD - 3, "cityDark");
  m.bend(belly, POD - 3, POD, city);
  m.wall([15, S], belly[0], 0, POD, city); m.wall(belly[16], [42.5, S], 0, POD, city);
  m.cap([[0, S], [15, S], ...belly, [42.5, S], [W, S], [W, -83], [0, -83]], POD - 1, "terrace");
  // 어두운 유리 골과 삼각기둥 유리
  for (const [e, dir] of [[0, 180], [W, 0]]) {
    const s = dir ? -1 : 1, at = (d, out) => [e + out * s, -83 - d], seq = (d0, d1, out0, out1, ...h) => (s < 0 ? m.wall(at(d0, out0), at(d1, out1), ...h) : m.wall(at(d1, out1), at(d0, out0), ...h));
    seq(9.6, 15.9, 0.12, 0.12, 2, 20.5, "cityDark");
    for (const d of [43.2, 47.3]) { seq(d, d + 2.05, 0, 2.2, 5, 21, "cityDark"); seq(d + 2.05, d + 4.1, 2.2, 0, 5, 21, "cityDark"); m.plate([[...at(d, 0), 21], [...at(d + 4.1, 0), 21], [...at(d + 2.05, 2.2), 21]], DARK, { both: true }); }
    seq(41, 53.4, 0.15, 0.15, 0, 4.6, "door");
    if (near) { const p = at(40, 0), q = at(54.4, 0); s < 0 ? canopy(p, q, 4.5, 5.4, 5) : canopy(q, p, 4.5, 5.4, 5); }
  }
  m.sign("CENTRAL CITY", 0, -186, 24.6, 180, 3.2, { most: 24 });

  // 2016년에 올린 유리와 금속판의 상자
  const box = rect(0.3, -147, W - 0.3, -83), strip = (a, b) => {
    const [p, q, r] = cuts(a, b, 17.5, 34);
    for (const e of [p, r]) m.wall(...e, POD, BOX, "cityBox");
    m.wall(...q, POD, 35.6, "cityBox"); m.wall(...q, 35.6, 51.2, "cityStrip", { m: 3 }); m.wall(...q, 51.2, BOX, "cityBox");
  };
  strip(box[3], box[0]); strip(box[1], box[2]);
  m.wall(box[0], box[1], POD, BOX, "cityBox"); m.wall(box[2], box[3], GLASS, BOX, "cityBox");
  m.cap(box, BOX - 0.6, "roof");
  if (near) for (const [a, b, w, d, h] of [[14, -100, 16, 20, 3.4], [40, -96, 18, 14, 2.6], [30, -126, 26, 18, 3.8], [48, -132, 10, 14, 2.4]]) m.box(a, b, w, d, BOX - 0.6, BOX + h, "louver", { roof: "roof" });

  hotel(m);

  if (near) {
    for (const [a, b, w, d] of [[8, -186, 9, 18], [51, -186, 9, 18], [29, -192, 22, 6]]) m.box(a, b, w, d, POD - 1, POD + 0.4, paint("#3F5B32"));
    for (const [p, q] of [[[0, 0], [0, -30]], [[0, -53], [0, -83]], [[0, -83], [0, S]], [[W, -30], [W, 0]], [[W, -83], [W, -53]], [[W, S], [W, -83]], [[W, 0], [41.9, 0]], [[17.85, 0], [0, 0]]]) m.wash(p, q, 5, p[1] < -90 || q[1] < -90 ? POD - 0.5 : 54, "warm", { power: 0.6, step: 6 });
    m.line([41.9, -4.4, GLASS + 0.2], [17.85, -4.4, GLASS + 0.2], "warm", { power: 0.9, size: 0.09 });
    m.line([2.6, -30, GLASS + 0.2], [2.6, -53, GLASS + 0.2], "warm", { power: 0.9, size: 0.09 });
    m.line([41.7, -3, STEP], [41.7, -3, 51], "warm", { power: 0.6 }); m.line([18, -3, STEP], [18, -3, 51], "warm", { power: 0.6 });
    for (const a of [6, 14, 30, 46, 54]) m.pool(a, 6, 12, 0.9);
    for (let b = -8; b > -200; b -= 16) { m.pool(W + 4, b, 9, 0.7); }
  }
  const rim = [[0, 0], [17.85, 0], [17.85, -3.2], [23.1, -3.2], [23.1, -8.2], [36.9, -8.2], [36.9, -3.2], [41.9, -3.2], [41.9, 0], [W, 0], [W, -29.4], [W - 3.4, -29.4], [W - 3.4, -53], [W, -53], [W, S], [42.5, S], ...belly.slice().reverse(), [15, S], [0, S]].reverse();
  m.plinth(rim, stone);
  m.solid(rim, TOP);
}

// 백화점의 붉은 꽃무늬
function flower(m, a, b, h, face, r) {
  const t = (face * Math.PI) / 180, side = [-Math.sin(t), Math.cos(t)], at = (u, v) => [a + side[0] * u, b + side[1] * u, h + v];
  for (let k = 0; k < 6; k++) { const c = (k / 6) * Math.PI * 2, p = (d, w) => at(Math.cos(c) * d - Math.sin(c) * w, Math.sin(c) * d + Math.cos(c) * w); m.plate([p(r * 0.18, 0), p(r * 0.62, -r * 0.27), p(r, 0), p(r * 0.62, r * 0.27)], paint("#D3232E", 2.2)); }
}

// JW 메리어트: 흰 띠와 푸른 띠가 번갈아 도는 판
function hotel(m) {
  const near = !m.lod, a0 = 2, a1 = 58, b0 = -173, b1 = -152, c = 1.5, H = 144.5, low = 31.2, floors = 31, band = low + floors * 3.24;
  const notch = m.lod > 1 ? rect(a0, b0, a1, b1) : [[a0 + c, b0], [a1 - c, b0], [a1 - c, b0 + c], [a1, b0 + c], [a1, b1 - c], [a1 - c, b1 - c], [a1 - c, b1], [a0 + 16, b1], [a0 + 16, b1 - 1.2], [a0 + 14.4, b1 - 1.2], [a0 + 14.4, b1], [a0 + c, b1], [a0 + c, b1 - c], [a0, b1 - c], [a0, b0 + c], [a0 + c, b0 + c]];
  m.ring(rect(a0 + 1.5, b0 + 1.5, a1 - 1.5, b1 - 1.5), POD - 1, low, "louver");
  m.cap(notch, low, WHITE, { down: true });
  m.ring(notch, low, band, "jwFloor", { m: floors });
  m.ring(notch, band, band + 2.4, "louver");
  m.block(notch, band + 2.4, H, "jwCrown", "roof", 2.5);
  for (const [a, face] of [[a0, 180], [a1, 0]]) {
    const s = face ? -1 : 1, x = a + 0.35 * s, y = (b0 + b1) / 2, wall = (w, l, h, skin, d) => (s < 0 ? m.wall([a + d * s, y + w / 2], [a + d * s, y - w / 2], l, h, skin) : m.wall([a + d * s, y - w / 2], [a + d * s, y + w / 2], l, h, skin));
    wall(9, H - 9.2, H - 0.6, DARK, 0.06); wall(6.6, H - 8, H - 1.8, paint("#8C6A3F", MADE.metal), 0.3);
    if (near) { disc(m, x + 0.05 * s, y, H - 4.9, face, 1.6, 2.1, paint("#D9B777", MADE.metal)); m.wash(s < 0 ? [a, y + 5] : [a, y - 5], s < 0 ? [a, y - 5] : [a, y + 5], H - 9, H, "warm", { power: 0.8 }); }
    wall(2.6, low, band, "cityDark", 0.1);
  }
  m.sign("JW MARRIOTT", 33, b1, H - 8.6, 90, 9.4, { ink: "#2E3A48", glow: 3.4, most: 40 });
  m.sign("JW MARRIOTT", 30, b0, H - 8.6, -90, 9.4, { ink: "#2E3A48", glow: 3.4, most: 40 });
  for (const p of [[a0, b0], [a1, b1]]) m.spot([...p, H + 1.4], "red", { size: 2, blink: 2.4 });
}

// 센트럴시티 정문: 두 돌벽 사이에 둥근 유리 처마와 검은 과녁 모양의 조각
export function centralGate(m) {
  m.frame(860, -115.1, 0.9351, 0.3543, 2.4, 0.52);
  const near = !m.lod;
  m.block(rect(-15, -6, -4.6, 0), 0, 17, "ssgStone", "roof", 0.6);
  m.block(rect(-36, -6, -23.5, 0), 0, 17, "ssgStone", "roof", 0.6);
  m.wall([-15, -4], [-23.5, -4], 0, 4.6, "door");
  m.box(-19.25, -4, 8.5, 1, 4.6, 8.4, paint("#1E4A44"), { under: DARK });
  m.block(rect(-4.6, -5, 0, -1), 0, 8, "ssgStone", "roof", 0.4);
  m.sign("센트럴시티", -19.25, -3.5, 6.1, 90, 2.5, { most: 7.6 });
  if (near) {
    m.sign("CENTRAL CITY", -19.25, -3.5, 5, 90, 1.2, { most: 7 });
    m.vault([-24.2, -2], [-14.3, -2], 7, 13, 2.6, "clear", { under: "clear" });
    for (const a of [-23, -15.5]) for (const b of [-5, 1]) m.rod([a, b, 11.4], [a, b, 13.2], 0.12, STEEL);
    disc(m, -19.25, -1.2, 10.6, 90, 1.1, 2.6, DARK); disc(m, -19.25, -1.25, 10.6, 90, 0, 0.75, paint("#C9A24B", MADE.metal)); disc(m, -19.25, -1.35, 10.6, 270, 0, 2.6, DARK);
    m.wash([-4.6, 0], [-15, 0], 0.5, 13, "warm", { power: 0.6, step: 5 }); m.wash([-23.5, 0], [-36, 0], 0.5, 13, "warm", { power: 0.6, step: 5 });
    for (const [a, b, r, c] of [[-10, 24, 1.9, "#4B4F4C"], [-3, 21, 1.5, "#6A4A40"], [4, 22, 1.7, "#55585A"]]) { const h = m.foot(a, b); m.lathe(a, b, Array.from({ length: 9 }, (_, i) => { const t = (-80 + i * 21.25) * Math.PI / 180; return [Math.max(0, Math.cos(t) * r), h + r * 0.97 + Math.sin(t) * r]; }), paint(c, MADE.stone), { n: 18, smooth: true }); m.posts.push([...m.at([a, b]), r * 0.8, 4]); }
  }
  m.plinth(rect(-36, -6, 0, 0), "ssgStone", 3);
  m.solid(rect(-15, -6, 0, 0), 17); m.solid(rect(-36, -6, -23.5, 0), 17); m.solid(rect(-23.5, -6, -15, -4), 9);
}

// 고속버스 한 대. (a, b)에 face(도)를 보고 선다
export function coach(m, a, b, face, h, color) {
  const t = (face * Math.PI) / 180, at = (l, w) => [a + Math.cos(t) * l - Math.sin(t) * w, b + Math.sin(t) * l + Math.cos(t) * w], body = paint(color, MADE.metal), GLASS = paint("#1B2228", MADE.metal);
  m.box(a, b, 11.6, 2.5, h + 0.35, h + 3.45, body, { turn: face });
  for (const s of [-1, 1]) { const p = at(-5.2 * s, 1.27 * s), q = at(5.0 * s, 1.27 * s); m.wall(q, p, h + 1.75, h + 2.95, GLASS); }
  m.wall(at(5.82, -1.12), at(5.82, 1.12), h + 1.35, h + 3.05, GLASS);
  for (const l of [-3.6, 3.7]) for (const w of [-1.26, 1.26]) { const [x, y] = at(l, w * 0.86); m.box(x, y, 1, 0.34, h, h + 0.95, DARK, { turn: face }); }
}

// 센트럴시티터미널: 주차장 데크 밑과 옆으로 버스가 서고, 남쪽에 맞이방이 있다
export function centralDeck(m) {
  m.frame(0, 0, 1, 0, 1.1, 0.2);
  const near = !m.lod, H = 6.4, deck = [[811, -287.8], [844.5, -274.8], [819.4, -208.4], [786.4, -220.8]], hall = [[809.3, -379.3], [935.3, -328.5], [929.7, -311.1], [914, -270], [890, -278], [869.5, -317.2], [796.5, -345.4]];
  m.ring(deck, 0, H, "busBay", (i, a, b) => (long(a, b) > 50 ? { m: 1 } : { skin: "ssgStone" }));
  m.cap(deck, H, "deckRoof");
  deck.forEach((a, i) => { const b = deck[(i + 1) % 4]; m.wall(a, b, H, H + 1.1, "ssgStone", { blank: true }); m.wall(b, a, H, H + 1.1, "ssgStone", { blank: true }); });
  m.ring(hall, 0, 9.6, "ssgShop", (i, a, b) => (long(a, b) > 30 ? { m: 1 } : { blank: true, skin: "ssgStone" }));
  m.block(hall, 9.6, 11.2, "ssgStone", "deckRoof", 1);
  m.sign("센트럴시티터미널", 872, -354.6, 7.2, -68, 2.2, { most: 30, out: 0.3 });
  if (near) {
    const [ux, uy] = [0.3543, -0.9351];
    for (const [x, y, turn, n] of [[822.6, -211, 21, 15], [784, -222.5, 201, 15], [837, -155, 21, 11]]) for (let k = 0; k < n; k++) { // 플랫폼에 나란히 선 버스
      if ((k * 7 + n) % 5 === 0) continue;
      const a = x + ux * k * 4.4 + Math.cos((turn * Math.PI) / 180) * 7, b = y + uy * k * 4.4 + Math.sin((turn * Math.PI) / 180) * 7;
      coach(m, a, b, turn + 180, m.foot(a, b), ["#C2352D", "#E4E2DC", "#C2352D", "#D8DADB", "#2F5E8C"][(k * 3 + n) % 5]);
    }
    for (let k = 1; k < 15; k++) for (const [x, y] of [[793.5, -224], [813, -216.5]]) { const p = [x + ux * k * 4.4, y + uy * k * 4.4]; m.plate([[p[0] - 2.2, p[1] - 0.9, H + 0.02], [p[0] - 2.1, p[1] - 1.02, H + 0.02], [p[0] + 2.4, p[1] + 0.7, H + 0.02], [p[0] + 2.3, p[1] + 0.82, H + 0.02]], WHITE); }
    for (const [x, y] of [[800, -230], [812, -262], [828, -246]]) { m.rod([x, y, H], [x, y, H + 6], 0.1, DARK); m.box(x, y, 1.2, 0.4, H + 6, H + 6.2, paint("#FFE9C4", 1.4)); }
    for (let k = 0; k < 6; k++) m.pool(826 + ux * k * 14, -214 + uy * k * 14, 11, 0.7);
  }
  m.plinth(deck, "ssgStone"); m.plinth(hall, "ssgStone");
  m.solid(deck, H + 1); m.solid(hall, 11);
}

// 파미에스테이션의 둥근 유리 지붕
export function famille(m) {
  m.frame(914.8, -356.4, 1, 0, 3.4, 0.4);
  m.lathe(0, 0, [[16.4, 0], [16.4, 0.9, "ssgStone"], [16.2, 0.9, STEEL], [16.2, 3.8, "door"], [17.2, 3.9, WHITE], [17.2, 4.3, WHITE], [12.6, 7.4, "clear"], [6.6, 10.2, "clear"], [2, 11.6, "clear"], [2, 12.3, WHITE], [0, 12.9, WHITE]], "clear", { n: 36 });
  if (!m.lod) { for (let k = 0; k < 18; k++) { const t = (k / 18) * Math.PI * 2, p = (r, h) => [Math.cos(t) * r, Math.sin(t) * r, h + 0.08]; m.rod(p(17.1, 4.2), p(6.6, 10.2), 0.08, WHITE, { sides: 5 }); } for (let k = 0; k < 6; k++) m.pool(Math.cos(k) * 19, Math.sin(k) * 19, 9, 0.5); }
  m.solid(circle(0, 0, 16.6, 16), 5);
}

// 서울고속버스터미널: 층마다 난간벽이 기울어 내민 1981년의 건물. 양끝에 갈색 계단탑이 비스듬히 선다
export function express(m) {
  m.frame(1025.95, -141, 0.3555, -0.9347, 0.1, 0.66); // a는 북에서 남으로, b는 서에서 동으로
  const near = !m.lod, L = 77, ends = (h) => L - 2 - h * 0.28;
  const floors = [[24.4, 7, 9.6, 22, 13.4], [22.6, 13.4, 16, 20.2, 19.6], [20.8, 19.6, 22.2, 18.6, 25.6], [19.2, 25.6, 28.6, 17.4, 30.6], [18, 30.6, 34.6, 15.8, 36]];
  const slab = (w, h, low, high, skin, more) => m.prism(rect(-ends(h), -w, ends(h), w), low, high, skin, "expRoof", more);
  slab(16.5, 7, 0, 7, "expGlass", { m: 2 });
  for (const [w, low, high, inner, next] of floors) { // 기운 난간벽과 그 위로 물러난 창
    const l = ends(low), lean = 1.1, p = rect(-l, -w + lean, l, w - lean), q = rect(-l - 0.4, -w, l + 0.4, w);
    m.cap(p, low, "expBand", { down: true, dim: 0.4 });
    p.forEach((a, i) => { const b = p[(i + 1) % 4]; m.plate([[...a, low], [...b, low], [...q[(i + 1) % 4], high], [...q[i], high]], low > 25 && low < 30 ? "expBrown" : "expBand"); });
    m.cap(q, high, "expRoof");
    m.ring(rect(-l + 1, -inner, l - 1, inner), high, next, "expGlass", { m: 1, v: 0 });
    if (near && next - high > 2.5) for (let a = -l + 6; a < l - 4; a += 6.1) for (const s of [-1, 1]) { // 창 앞의 기운 기둥
      const y0 = s * (w - 0.5), y1 = s * (inner + 0.2);
      m.plate(turned([[a, y0, high], [a, y1, high], [a, y1, next], [a, y1 + s * 0.1, next]], s < 0), "expBand", { both: true });
      m.plate(turned([[a + 0.5, y0, high], [a, y0, high], [a, y1 + s * 0.1, next], [a + 0.5, y1 + s * 0.1, next]], s < 0), "expBand");
    }
  }
  slab(15.4, 36, 36, 42, "expBand");
  if (near) for (let a = -L + 8; a < L - 6; a += 9.5) for (const s of [-1, 1]) m.plate(turned([[a, s * 24.2, 0], [a + 1.1, s * 24.2, 0], [a + 1.1, s * 21.4, 7], [a, s * 21.4, 7]], s > 0), "expBand", { both: true });
  m.box(-38, 0, 24, 13, 42, 50.4, "louver"); m.box(44, 0, 16, 12, 42, 47, paint("#2B3034")); // 옥상의 광고판
  for (const s of [-1, 1]) { // 양끝의 갈색 벽과 흰 간판탑
    const x = s * L, foot = [[x, -s * 15, 0], [x, s * 15, 0], [x, s * 6, 44], [x, -s * 6, 44]], back = foot.map(([a, b, h]) => [a - s * (h > 1 ? 16 : 6), b, h]);
    m.plate(foot, "expBrown");
    for (let i = 0; i < 4; i++) if (i !== 0) { const j = (i + 1) % 4; m.plate([foot[j], foot[i], back[i], back[j]], "expBrown"); }
    m.box(x + s * 0.9, s * 5, 1.8, 6.4, 0, 43, "expWhite");
    "서울고속버스터미널".split("").forEach((c, i) => m.sign(c, x + s * 1.8, s * 5, 36 - i * 3.75, s > 0 ? 0 : 180, 5.6, { ink: "#2B4F9A", glow: 1.4, most: 5 }));
  }
  for (const s of [-1, 1]) {
    m.sign("서울고속버스터미널", 0, s * 15.4, 36.8, s * 90, 6.8, { ink: "#2B4F9A", glow: 1.6, most: 78, space: 0.45 });
    if (near) { m.sign("3층 꽃상가   2·4층 혼수·커튼·홈패션   6·7·8층 의류 도매상가   B1 한가람문구", 0, s * 18, 31, s * 90, 3.6, { ink: "#2B4F9A", glow: 0.9, most: 104, out: 0.5 }); for (let a = -60; a < 64; a += 15) m.pool(a, s * 27, 12, 0.7); }
  }
  m.plinth(rect(-L + 1, -16.4, L - 1, 16.4), "expBand");
  m.solid(rect(-L, -24.4, L, 24.4), 42);
}
