// 3D 임장의 골목 살림살이: 화분, 라바콘, 주차금지 표지, 의류수거함, 음식물 수거통, 상자, 자전거, 저녁에 내놓는 쓰레기봉투.
// 자료에는 없는 것이라 거리뷰에서 본 만큼만 드문드문 놓는다. 자리는 조각을 지을 때 셈하고(tour-strew.js), 꼴은 종류마다 하나씩만 만들어 눈 둘레의 것만 그린다.
// 차로 치면 날아가고, 걷다가 부딪히면 밀린다.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, MeshLambertMaterial } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261227bangbae3";
import { flatShadow } from "./tour-body.js?v=20261227bangbae3";
import { gloom, plate, SHAPE } from "./tour-drive.js?v=20261227bangbae3";
import { dice, Herd } from "./tour-mold.js?v=20261227bangbae3";
import { BIT, SIZE } from "./tour-strew.js?v=20261227bangbae3";
import { tier } from "./tour-tier.js?v=20261227bangbae3";

// ── 꼴 ── x는 벽을 따라, y는 위, z는 길 쪽. 색은 제곱근으로 적어 어두운 색도 곱게 담고, 넷째 값이 1이면 하나하나의 색을 곱한다

const tone = (hex) => { const c = new Color(hex); return [c.r, c.g, c.b].map(Math.sqrt); };
const GREENS = ["#4F6B2A", "#5F7F30", "#3E5A26", "#6E8C3A", "#486428"].map(tone), FRESH = ["#7E9E3C", "#8FAE48", "#6C8C32", "#9AB658"].map(tone);
const SOIL = tone("#3A2C22"), WHITE = tone("#DAD9D3"), DARK = tone("#1C1D1F"), RUBBER = tone("#6A2F27"), STEEL = tone("#8E9396"), PLAIN = [1, 1, 1], ORANGE = tone("#D24A1C");

class Shape {
  constructor(seed) { Object.assign(this, { spots: [], turns: [], tones: [], index: [], luck: dice(seed) }); }

  point([x, y, z], [a, b, c], [r, g, d], own = 0) {
    this.spots.push(x, y, z);
    this.turns.push(a * 127, b * 127, c * 127, 0);
    this.tones.push(r * 255, g * 255, d * 255, own * 255);
    return this.spots.length / 3 - 1;
  }

  quad(p, n, color, own) { const [a, b, c, d] = p.map((q) => this.point(q, n, color, own)); this.index.push(a, b, c, a, c, d); }

  // 네모 상자. 위는 top배로 넓어진다. skip에 든 면은 만들지 않는다: 0 앞, 1 오른쪽, 2 뒤, 3 왼쪽, 4 위, 5 아래. hollow이면 안쪽 면이다
  box([cx, y0, cz], [w, h, d], color, { own = 0, top = 1, skip = [5], hollow = false } = {}) {
    const p = (s, t, up) => [cx + (s * w * (up ? top : 1)) / 2, y0 + (up ? h : 0), cz + (t * d * (up ? top : 1)) / 2], add = (k, list, n) => { if (!skip.includes(k)) this.quad(hollow ? [...list].reverse() : list, hollow ? n.map((v) => -v) : n, color, own); };
    add(0, [p(-1, 1), p(1, 1), p(1, 1, 1), p(-1, 1, 1)], [0, 0, 1]);
    add(1, [p(1, 1), p(1, -1), p(1, -1, 1), p(1, 1, 1)], [1, 0, 0]);
    add(2, [p(1, -1), p(-1, -1), p(-1, -1, 1), p(1, -1, 1)], [0, 0, -1]);
    add(3, [p(-1, -1), p(-1, 1), p(-1, 1, 1), p(-1, -1, 1)], [-1, 0, 0]);
    add(4, [p(-1, 1, 1), p(1, 1, 1), p(1, -1, 1), p(-1, -1, 1)], [0, 1, 0]);
    add(5, [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], [0, -1, 0]);
  }

  // 돌려 깎은 것: 줄 prof는 [반지름, 높이]. colors는 토막마다의 색
  lathe([cx, y0, cz], prof, color, { own = 0, sides = 10, colors = null } = {}) {
    for (let k = 1; k < prof.length; k++) {
      const [r0, a] = prof[k - 1], [r1, b] = prof[k], l = Math.hypot(r1 - r0, b - a) || 1, up = (r0 - r1) / l, out = (b - a) / l, first = this.spots.length / 3, [c, o] = colors?.[k - 1] || [color, own];
      for (let i = 0; i <= sides; i++) { const t = (i / sides) * Math.PI * 2, x = Math.cos(t), z = -Math.sin(t); for (const [r, h] of [[r0, a], [r1, b]]) this.point([cx + x * r, y0 + h, cz + z * r], [x * out, up, z * out], c, o); }
      for (let i = 0; i < sides; i++) { const q = first + i * 2; this.index.push(q, q + 2, q + 3, q, q + 3, q + 1); }
    }
  }

  tube(a, b, r, color, own = 0, sides = 5) {
    const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), w = d.map((v) => v / l), s = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [w[1] * s[2] - w[2] * s[1], w[2] * s[0] - w[0] * s[2], w[0] * s[1] - w[1] * s[0]], m = Math.hypot(...x), u = x.map((v) => v / m), v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], first = this.spots.length / 3;
    for (let i = 0; i <= sides; i++) { const t = (i / sides) * Math.PI * 2, n = u.map((q, k) => q * Math.cos(t) + v[k] * Math.sin(t)); for (const p of [a, b]) this.point(p.map((q, k) => q + n[k] * r), n, color, own); }
    for (let i = 0; i < sides; i++) { const q = first + i * 2; this.index.push(q, q + 2, q + 3, q, q + 3, q + 1); }
  }

  // 잎 한 장은 끝이 뾰족한 마름모다. 덩어리의 바깥을 보게 놓아 빛을 둥글게 받는다
  leaves([cx, cy, cz], [rx, ry, rz], many, size, colors) {
    const { luck } = this;
    for (let k = 0; k < many; k++) {
      const t = luck() * Math.PI * 2, up = luck() * 1.7 - 0.7, side = Math.sqrt(Math.max(0, 1 - up * up)), out = [Math.cos(t) * side, up, Math.sin(t) * side], deep = 0.45 + 0.55 * Math.sqrt(luck()), at = [cx + out[0] * rx * deep, cy + out[1] * ry * deep, cz + out[2] * rz * deep];
      const a = luck() * Math.PI * 2, along = [Math.cos(a) * 0.8 + out[0] * 0.6, 0.25 + luck() * 0.5, Math.sin(a) * 0.8 + out[2] * 0.6], l = Math.hypot(...along), g = along.map((v) => v / l), w = [g[2], 0, -g[0]], m = Math.hypot(...w) || 1, s = size * (0.7 + luck() * 0.6), n = [out[0] * 0.7, 0.55 + out[1] * 0.45, out[2] * 0.7], nl = Math.hypot(...n), dim = 0.62 + 0.38 * deep, c = colors[Math.floor(luck() * colors.length)].map((v) => v * dim);
      const p = (f, o) => at.map((v, i) => v + g[i] * s * f + (w[i] / m) * s * o);
      this.quad([p(-0.5, 0), p(0, 0.26), p(0.5, 0), p(0, -0.26)], n.map((v) => v / nl), c);
    }
  }

  // 만들어 둔 것을 x축 둘레로 기울인다
  lean(by) { const c = Math.cos(by), s = Math.sin(by); for (const [list, step] of [[this.spots, 3], [this.turns, 4]]) for (let i = 0; i < list.length; i += step) { const y = list[i + 1], z = list[i + 2]; list[i + 1] = y * c - z * s; list[i + 2] = y * s + z * c; } }

  geometry() {
    const out = new BufferGeometry();
    out.setAttribute("position", new BufferAttribute(new Float32Array(this.spots), 3));
    out.setAttribute("normal", new BufferAttribute(new Int8Array(this.turns.map(Math.round)), 4, true));
    out.setAttribute("aTone", new BufferAttribute(new Uint8Array(this.tones.map((v) => Math.max(0, Math.min(255, Math.round(v))))), 4, true));
    out.setIndex(new BufferAttribute(new Uint16Array(this.index), 1));
    return out;
  }
}

const MAKE = [
  (s) => { // 고무 다라이에 심은 고추와 상추
    s.lathe([0, 0, 0], [[0.2, 0], [0.27, 0.22], [0.29, 0.23], [0.29, 0.25], [0.255, 0.25], [0.25, 0.2], [0, 0.2]], RUBBER, { colors: [0, 1, 2, 3, 4].map(() => [RUBBER, 0]).concat([[SOIL, 0]]) });
    for (let k = 0; k < 4; k++) { const x = [-0.1, 0.1, 0.02, -0.06][k], z = [0.06, 0.04, -0.12, -0.05][k]; s.tube([x, 0.2, z], [x * 1.3, 0.52, z * 1.3], 0.006, GREENS[2], 0, 3); s.leaves([x * 1.4, 0.42, z * 1.4], [0.16, 0.18, 0.16], 26, 0.12, GREENS); }
  },
  (s) => { // 스티로폼 상자 텃밭
    s.box([0, 0, 0], [0.52, 0.24, 0.32], WHITE, { top: 1.06, skip: [4, 5] });
    s.quad([[-0.24, 0.21, 0.14], [0.24, 0.21, 0.14], [0.24, 0.21, -0.14], [-0.24, 0.21, -0.14]], [0, 1, 0], SOIL);
    for (const x of [-0.17, 0, 0.17]) s.leaves([x, 0.27, 0], [0.11, 0.09, 0.14], 22, 0.14, FRESH);
  },
  (s) => { // 화분에 심은 작은 나무
    s.lathe([0, 0, 0], [[0.11, 0], [0.15, 0.24], [0.17, 0.24], [0.17, 0.28], [0.145, 0.28], [0.14, 0.25], [0, 0.25]], PLAIN, { own: 1, colors: [0, 1, 2, 3, 4].map(() => [PLAIN, 1]).concat([[SOIL, 0]]) });
    s.tube([0, 0.25, 0], [0.01, 0.42, 0], 0.012, tone("#5B4632"), 0, 4);
    s.leaves([0, 0.53, 0], [0.2, 0.24, 0.2], 90, 0.11, GREENS);
    s.leaves([0, 0.58, 0], [0.2, 0.2, 0.2], 5, 0.07, [tone("#C2476A"), tone("#D66A7C")]);
  },
  (s) => { // 라바콘
    s.box([0, 0, 0], [0.36, 0.035, 0.36], ORANGE);
    s.lathe([0, 0.035, 0], [[0.135, 0], [0.095, 0.26], [0.066, 0.44], [0.026, 0.68], [0, 0.68]], ORANGE, { sides: 9, colors: [[ORANGE, 0], [WHITE, 0], [ORANGE, 0], [ORANGE, 0]] });
  },
  (s) => { // 주차금지 표지: 시멘트를 부은 깡통에 꽂은 막대
    const red = tone("#B3261E"), blue = tone("#1F4E9A"), disc = (r0, r1, c, z) => { for (let i = 0; i < 16; i++) { const p = (r, k) => [Math.cos((k / 16) * Math.PI * 2) * r, 1.08 + Math.sin((k / 16) * Math.PI * 2) * r, z]; s.quad(z > 0 ? [p(r0, i), p(r1, i), p(r1, i + 1), p(r0, i + 1)] : [p(r0, i + 1), p(r1, i + 1), p(r1, i), p(r0, i)], [0, 0, Math.sign(z)], c); } };
    s.lathe([0, 0, 0], [[0.19, 0], [0.19, 0.17], [0.17, 0.17], [0, 0.16]], PLAIN, { sides: 9, colors: [[PLAIN, 1], [PLAIN, 1], [STEEL, 0]] });
    s.tube([0, 0.15, 0], [0, 1.02, 0], 0.017, STEEL);
    disc(0.15, 0.19, red, 0.022); disc(0, 0.15, blue, 0.022); disc(0, 0.19, STEEL, -0.022);
    s.quad([[-0.125, 1.175, 0.025], [-0.095, 1.205, 0.025], [0.125, 0.985, 0.025], [0.095, 0.955, 0.025]].reverse(), [0, 0, 1], red);
  },
  (s) => { // 의류수거함: 앞으로 낮아지는 지붕, 옷을 넣는 문, 이름표
    const w = 0.36, d = 0.31, low = 1.24, top = 1.44;
    s.box([0, 0, 0], [0.68, 0.06, 0.58], DARK, { skip: [4, 5] });
    s.quad([[-w, 0.06, d], [w, 0.06, d], [w, low, d], [-w, low, d]], [0, 0, 1], PLAIN, 1);
    s.quad([[w, 0.06, -d], [-w, 0.06, -d], [-w, top, -d], [w, top, -d]], [0, 0, -1], PLAIN, 1);
    s.quad([[w, 0.06, d], [w, 0.06, -d], [w, top, -d], [w, low, d]], [1, 0, 0], PLAIN, 1);
    s.quad([[-w, 0.06, -d], [-w, 0.06, d], [-w, low, d], [-w, top, -d]], [-1, 0, 0], PLAIN, 1);
    s.quad([[-w - 0.02, low, d + 0.03], [w + 0.02, low, d + 0.03], [w + 0.02, top + 0.01, -d], [-w - 0.02, top + 0.01, -d]], [0, 0.95, 0.31], [0.93, 0.93, 0.93], 1);
    s.box([0, 0.93, d], [0.5, 0.24, 0.05], [0.8, 0.8, 0.8], { own: 1, skip: [2] });
    s.box([0, 0.97, d + 0.05], [0.3, 0.025, 0.03], STEEL, { skip: [2] });
    s.quad([[-0.25, 0.42, d + 0.004], [0.25, 0.42, d + 0.004], [0.25, 0.8, d + 0.004], [-0.25, 0.8, d + 0.004]], [0, 0, 1], WHITE);
    for (const [y, h, a] of [[0.68, 0.07, 0.2], [0.6, 0.025, 0.17], [0.55, 0.025, 0.19], [0.47, 0.03, 0.12]]) s.quad([[-a, y, d + 0.007], [a, y, d + 0.007], [a, y + h, d + 0.007], [-a, y + h, d + 0.007]], [0, 0, 1], [0.42, 0.42, 0.44]);
  },
  (s) => { // 바퀴 달린 음식물 수거통
    s.box([0, 0.06, 0], [0.38, 0.7, 0.4], PLAIN, { own: 1, top: 1.2 });
    s.box([0, 0.76, -0.01], [0.48, 0.05, 0.53], [0.84, 0.84, 0.84], { own: 1, skip: [] });
    s.box([0, 0.72, -0.27], [0.34, 0.035, 0.05], [0.7, 0.7, 0.7], { own: 1, skip: [] });
    s.quad([[-0.13, 0.36, 0.222], [0.13, 0.36, 0.222], [0.133, 0.54, 0.232], [-0.133, 0.54, 0.232]], [0, 0, 1], WHITE);
    for (const x of [-0.17, 0.17]) s.tube([x - 0.025, 0.08, -0.19], [x + 0.025, 0.08, -0.19], 0.08, DARK, 0, 8);
  },
  (s) => { // 종량제 봉투: 구겨진 자루와 묶은 매듭
    const prof = [[0, 0.01], [0.17, 0], [0.235, 0.07], [0.25, 0.16], [0.225, 0.25], [0.15, 0.33], [0.05, 0.385], [0.035, 0.41], [0.075, 0.47], [0.02, 0.5]], sides = 12, grid = prof.map(([r, y], k) => Array.from({ length: sides }, (_, i) => { const t = (i / sides) * Math.PI * 2, q = r * (1 + (s.luck() - 0.5) * (k > 5 ? 0.5 : 0.26)); return [Math.cos(t) * q * 1.05, Math.max(0, y + (k > 1 ? (s.luck() - 0.5) * 0.035 : 0)), -Math.sin(t) * q * 0.92]; }));
    for (let k = 1; k < prof.length; k++) for (let i = 0; i < sides; i++) { // 면마다 따로 꺾여 비닐이 구겨져 보인다
      const p = [grid[k - 1][i], grid[k - 1][(i + 1) % sides], grid[k][(i + 1) % sides], grid[k][i]], e = [0, 1, 2].map((j) => p[2][j] - p[0][j]), f = [0, 1, 2].map((j) => p[3][j] - p[1][j]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1, v = 0.93 + s.luck() * 0.07;
      s.quad(p, n.map((q) => q / l), [v, v, v], 1);
    }
  },
  (s) => { // 종이 상자
    s.box([0, 0, 0], [0.46, 0.34, 0.34], PLAIN, { own: 1 });
    s.quad([[-0.23, 0.343, 0.025], [0.23, 0.343, 0.025], [0.23, 0.343, -0.025], [-0.23, 0.343, -0.025]], [0, 1, 0], tone("#C8B48C"));
    s.quad([[-0.13, 0.12, 0.172], [0.13, 0.12, 0.172], [0.13, 0.22, 0.172], [-0.13, 0.22, 0.172]], [0, 0, 1], [0.62, 0.6, 0.58], 1);
  },
  (s) => { // 플라스틱 상자
    s.box([0, 0, 0], [0.42, 0.29, 0.32], PLAIN, { own: 1, top: 1.04, skip: [4, 5] });
    s.quad([[-0.21, 0.06, 0.16], [0.21, 0.06, 0.16], [0.21, 0.06, -0.16], [-0.21, 0.06, -0.16]], [0, 1, 0], [0.5, 0.5, 0.5], 1);
    s.box([0, 0.06, 0], [0.4, 0.23, 0.3], [0.62, 0.62, 0.62], { own: 1, top: 1.04, skip: [4, 5], hollow: true });
    for (const [x, z, w, d] of [[0, 0.161, 0.437, 0.012], [0, -0.161, 0.437, 0.012], [0.213, 0, 0.012, 0.33], [-0.213, 0, 0.012, 0.33]]) s.box([x, 0.28, z], [w, 0.012, d], [0.9, 0.9, 0.9], { own: 1 });
    for (const z of [1, -1]) for (const y of [0.07, 0.15]) for (const x of [-0.13, 0, 0.13]) s.quad([[x - 0.05, y, z * 0.1665], [x + 0.05, y, z * 0.1665], [x + 0.05, y + 0.05, z * 0.1665], [x - 0.05, y + 0.05, z * 0.1665]], [0, 0, z], [0.45, 0.45, 0.45], 1);
  },
  (s) => { // 벽에 기댄 자전거
    const back = [-0.52, 0.33, 0], front = [0.52, 0.33, 0], crank = [-0.08, 0.3, 0], seat = [-0.2, 0.8, 0], head = [0.36, 0.82, 0], n = 16;
    for (const [cx, cy] of [back, front]) {
      for (let i = 0; i < n; i++) { const p = (k) => [cx + Math.cos((k / n) * Math.PI * 2) * 0.32, cy + Math.sin((k / n) * Math.PI * 2) * 0.32, 0]; s.tube(p(i), p(i + 1.06), 0.016, DARK, 0, 4); }
      for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI; s.tube([cx - Math.cos(t) * 0.31, cy - Math.sin(t) * 0.31, 0], [cx + Math.cos(t) * 0.31, cy + Math.sin(t) * 0.31, 0], 0.0025, STEEL, 0, 3); }
    }
    for (const [a, b, r] of [[crank, seat, 0.016], [crank, head, 0.02], [[-0.17, 0.72, 0], [0.35, 0.76, 0], 0.015], [back, crank, 0.011], [back, [-0.17, 0.72, 0], 0.01], [head, front, 0.014]]) s.tube(a, b, r, PLAIN, 1);
    s.tube([-0.2, 0.8, 0], [-0.22, 0.9, 0], 0.012, STEEL);
    s.box([-0.24, 0.9, 0], [0.24, 0.05, 0.14], DARK, { skip: [] });
    s.tube(head, [0.33, 1.0, 0], 0.012, STEEL);
    s.tube([0.3, 1.0, -0.27], [0.3, 1.0, 0.27], 0.012, STEEL);
    for (const z of [-0.22, 0.22]) s.tube([0.3, 1.0, z - 0.05], [0.24, 1.0, z + 0.05], 0.016, DARK);
    s.box([0.56, 0.72, 0], [0.24, 0.2, 0.3], STEEL, { top: 1.15, skip: [4] }); // 앞바구니
    s.box([0, 0.27, 0.04], [0.14, 0.06, 0.03], DARK, { skip: [] });
    s.lean(-0.13);
  },
];

// 종류마다 하나하나의 색
const HUES = {
  2: ["#6B4436", "#7E5A48", "#C9C6BE", "#343435", "#57443B", "#4A5E6C"], 4: ["#C9A02A", "#8C8A84", "#B63A28", "#3D3F42"], 5: ["#3F6B52", "#4A6684", "#5E8468", "#A89A55", "#7F8E96", "#A77482"], 6: ["#B4953F", "#5C7650", "#6D7074", "#55585B"],
  7: ["#D8D5CA", "#CFCBB8", "#E0DFDA", "#C9CFD2", "#D9C9A0", "#B7C3C8", "#2B2D30"], 8: ["#A47E54", "#94704A", "#B08C62"], 9: ["#B08F38", "#3F6B52", "#8E4238", "#42608A"], 10: ["#7A2B2B", "#2E4C6E", "#3B3D40", "#8C9296", "#3F6B56"],
};
const TINTS = MAKE.map((_, kind) => (HUES[kind] || ["#FFFFFF"]).map((hex) => { const c = new Color(hex); return [c.r, c.g, c.b]; }));

function clutterMaterial(leafy) {
  return dress(new MeshLambertMaterial(leafy ? { side: DoubleSide } : {}), leafy ? "clutter-leaf" : "clutter", {
    vertexHead: "attribute vec4 aTone, aLuck; varying vec4 vTone; varying vec3 vTint; varying vec3 vOwn;",
    vertex: "vTone = aTone; vTint = aLuck.rgb; vOwn = position;",
    head: "varying vec4 vTone; varying vec3 vTint; varying vec3 vOwn;",
    color: `diffuseColor.rgb = vTone.rgb * vTone.rgb * mix(vec3(1.), vTint, step(.5, vTone.a)) * mix(.84, 1.1, texture2D(uNoise, vOwn.xy * .9 + vOwn.z * .7).r);
      open = mix(.45, 1., smoothstep(-.02, .3, vOwn.y)); // 바닥에 닿는 쪽은 어둡다`,
  });
}

// ── 둘레의 것만 그린다 ──────────────────────────────────────

const REACH = [45, 60, 75, 110], ROOM = [16, 24, 34, 70], CAST = [0, 22, 30, 45]; // 단계마다 그리는 거리(m), 종류 하나에 그리는 수, 그림자를 눕히는 거리
const DUSK = 19 * 60, DAWN = 5.5 * 60; // 쓰레기봉투를 내놓는 때
const G = 9.8, BODY = 0.26, SOUND = { [BIT.tub]: "bump", [BIT.box]: "bump", [BIT.pot]: "glass", [BIT.stand]: "metal", [BIT.clothes]: "metal", [BIT.bike]: "metal" };

export class Clutter {
  constructor() {
    const skins = [clutterMaterial(false), clutterMaterial(true)], flat = flatShadow("clutter-shadow");
    this.herds = MAKE.map((make, kind) => { const s = new Shape(kind * 31 + 7); make(s); return new Herd(s.geometry(), skins[kind < 3 ? 1 : 0], ROOM[tier.level] * (kind === BIT.bag ? 2 : 1)); });
    this.shades = CAST[tier.level] ? this.herds.map((h) => { const herd = new Herd(h.mesh.geometry.clone(), flat, 20); herd.mesh.renderOrder = 8; return herd; }) : [];
    this.under = new Herd(plate(0.02), gloom(), ROOM[tier.level] * 5);
    this.under.mesh.renderOrder = 7;
    this.under.mesh.receiveShadow = false;
    this.all = [...this.herds, ...this.shades, this.under];
    this.group = this.all.map((h) => h.mesh);
    this.here = [];
    this.time = this.counted = 0;
  }

  // lots: 서 있는 조각들(tour-stream.js), minute: 하루의 몇 분째, cars: 둘레의 차, me: 걷는 나
  move(dt, { lots, eye, minute, cars, me, footing, sound }) {
    this.time += dt;
    if (this.time > this.counted) { this.counted = this.time + 0.25; this.gather(lots, eye, minute >= DUSK || minute < DAWN); this.stale = true; }
    for (const c of cars) if (c.lane?.loose && !c.parked && Math.abs(c.go) > 0.4) for (const it of this.here) if (Math.abs(it.x - c.x) < 8 && Math.abs(it.y - c.y) < 8) this.ram(it, c, sound);
    if (me) for (const it of this.here) if (Math.abs(it.x - me.x) < 1.5 && Math.abs(it.y - me.y) < 1.5) this.brush(it, me, footing, sound);
    for (const it of this.here) if (it.loose) this.fly(it, Math.min(dt, 0.05), footing, sound);
    if (this.stale) this.draw(eye);
  }

  gather(lots, eye, night) {
    const far = REACH[tier.level], room = this.herds.map((h) => h.most), list = [];
    for (const { bits, things } of lots) for (let o = 0, i = 0; o < bits.length; o += 6, i++) {
      const at = things[i], d = Math.hypot((at ? at.x : bits[o]) - eye.x, (at ? at.y : bits[o + 1]) - eye.y, (eye.h - bits[o + 2]) * 0.8);
      if (d > far || (bits[o + 4] === BIT.bag && !night && bits[o + 5] > 0.07)) continue; // 낮에는 거의 치워 간 뒤다
      const it = at || (things[i] = { x: bits[o], y: bits[o + 1], h: bits[o + 2], turn: bits[o + 3], kind: bits[o + 4], luck: bits[o + 5], tilt: 0, way: 0 });
      it.far = d;
      list.push(it);
    }
    this.here = list.sort((a, b) => a.far - b.far).filter((it) => room[it.kind]-- > 0);
  }

  // 차에 받히면 날아간다
  ram(it, c, sound) {
    const [long, deep, tall, mass] = SIZE[it.kind], body = SHAPE[c.kind], r = Math.max(long, deep) * 0.42, dx = it.x - c.x, dy = it.y - c.y, a = dx * c.ux + dy * c.uy, b = dy * c.ux - dx * c.uy, v = Math.abs(c.go), way = Math.sign(c.go);
    if (it.h > c.h + 1.5 || it.h + tall < c.h || Math.abs(a) > body.long / 2 + r || Math.abs(b) > body.wide / 2 + r) return;
    const share = 1.2 / (1 + mass * 0.09), side = b / (body.wide / 2 + r);
    if (it.loose && (it.loose.vx * c.ux + it.loose.vy * c.uy) * way > v * share * 0.8) return; // 이미 앞서 날아가고 있다
    it.loose = { vx: c.ux * share * c.go - c.uy * side * 0.35 * v, vy: c.uy * share * c.go + c.ux * side * 0.35 * v, vh: Math.min(6.5, (0.6 + v * 0.26) / (1 + mass * 0.12)), roll: Math.min(11, v * 0.9) / (1 + mass * 0.1), spin: (Math.random() - 0.5) * 3 };
    it.way = Math.atan2(c.ux * way, -c.uy * way);
    this.thud(it, Math.min(1, 0.25 + v * 0.05), sound);
  }

  // 걷다가 닿으면 밀리고, 뛰다가 닿으면 걷어차인다. 의류수거함은 꿈쩍하지 않는다
  brush(it, me, footing, sound) {
    const [long, deep, tall, mass] = SIZE[it.kind], dx = it.x - me.x, dy = it.y - me.y, d = Math.hypot(dx, dy) || 1e-3, gap = Math.max(long, deep) * 0.42 + BODY - d;
    if (gap <= 0 || it.loose || it.h > me.h + 1.6 || it.h + tall < me.h + 0.05) return;
    if (mass > 5) { footing.move(me, (-dx / d) * gap, (-dy / d) * gap); return; }
    const v = Math.hypot(me.vx, me.vy);
    if (v > 3.4 && mass < 2) {
      it.loose = { vx: me.vx, vy: me.vy, vh: 1.5, roll: 5 / (1 + mass), spin: 1 };
      it.way = Math.atan2(me.vx, -me.vy);
      this.thud(it, 0.35, sound);
      return;
    }
    const x = it.x + (dx / d) * gap, y = it.y + (dy / d) * gap;
    if (footing.clear(it.x, it.y, it.h + 0.3, x + (dx / d) * 0.2, y + (dy / d) * 0.2, it.h + 0.3) < 1) return; // 벽에 붙어 더는 밀리지 않는다
    Object.assign(it, { x, y, h: footing.floor(x, y, it.h + 0.3).h });
    this.stale = true;
  }

  thud(it, power, sound) { sound.play(SOUND[it.kind] || "bump", [it.x, it.y], power); }

  fly(it, dt, footing, sound) {
    const p = it.loose, tall = SIZE[it.kind][2], quarter = Math.PI / 2, x = it.x + p.vx * dt, y = it.y + p.vy * dt;
    this.stale = true;
    if (footing.clear(it.x, it.y, it.h + 0.3, x, y, it.h + 0.3) < 1) { p.vx *= -0.3; p.vy *= -0.3; } else { it.x = x; it.y = y; } // 벽에 부딪히면 튕긴다
    p.vh -= G * dt;
    it.h += p.vh * dt;
    it.turn += p.spin * dt;
    it.tilt += p.roll * dt;
    const { h } = footing.floor(it.x, it.y, it.h + 0.3);
    if (it.h > h) return;
    const hit = -p.vh, drag = Math.exp(-dt * 3.4), stood = Math.round(it.tilt / quarter) * quarter, rest = tall > 0.6 && Math.cos(stood) < -0.5 ? stood + quarter : stood; // 키 큰 것은 거꾸로 서지 않는다
    it.h = h;
    p.vh = hit > 1.6 ? hit * 0.32 : 0;
    if (hit > 1.6) this.thud(it, Math.min(0.5, hit * 0.07), sound);
    p.vx *= drag; p.vy *= drag; p.spin *= drag;
    p.roll = p.roll * Math.exp(-dt * 9) + (rest - it.tilt) * dt * 60; // 구르던 것은 가까운 쪽으로 눕거나 선다
    if (Math.hypot(p.vx, p.vy) < 0.15 && !p.vh && Math.abs(p.roll) < 0.4 && Math.abs(rest - it.tilt) < 0.06) { it.tilt = rest; it.loose = null; }
  }

  draw(eye) {
    const far = REACH[tier.level], cast = CAST[tier.level];
    this.stale = false;
    for (const h of this.all) h.clear();
    for (const it of this.here) {
      const { kind, luck } = it, tints = TINTS[kind], [r, g, b] = tints[Math.floor(((luck * 7.31) % 1) * tints.length)], [long, deep, tall] = SIZE[kind], soft = kind < 3 || kind === BIT.bag || kind === BIT.carton;
      const size = (soft ? 0.82 + ((luck * 13.7) % 1) * 0.4 : 1) * Math.min(1, Math.max(0, (far - it.far) / 6)), lift = it.tilt ? (Math.max(long, deep) * 0.42 * Math.abs(Math.sin(it.tilt)) + Math.max(0, -Math.cos(it.tilt)) * tall) * size : 0;
      if (size < 0.02) continue;
      for (const herd of it.far < cast ? [this.herds[kind], this.shades[kind]] : [this.herds[kind]]) {
        if (herd.mesh.count >= herd.most) continue;
        herd.add(it.x, it.h + lift, it.y, size, it.turn, r, g, b, luck);
        if (it.tilt) topple(herd, it.way, it.tilt);
      }
      if (!it.loose) this.under.add(it.x, it.h, it.y, 1, it.turn, long * size * 0.42, deep * size * 0.42);
    }
    if (this.time < 3) for (const h of this.all) if (!h.mesh.count) h.add(eye.x, eye.h - 1, eye.y, 1e-3, 0); // 셰이더를 막 뒤에서 미리 굳힌다. 걷다가 처음 보이는 순간에 굳히면 화면이 멈칫한다
    for (const h of this.all) h.done();
  }
}

// 마지막에 놓은 것을 way 쪽으로 by만큼 넘어뜨린다. way는 놓는 방향과 같은 각이다
function topple(herd, way, by) {
  const m = herd.mesh.instanceMatrix.array, o = (herd.mesh.count - 1) * 16, ax = Math.cos(way), az = -Math.sin(way), c = Math.cos(by), s = Math.sin(by); // 넘어지는 축은 나아가는 쪽의 옆이다
  for (let k = 0; k < 3; k++) {
    const x = m[o + k * 4], y = m[o + k * 4 + 1], z = m[o + k * 4 + 2], d = (x * ax + z * az) * (1 - c);
    m[o + k * 4] = x * c - az * y * s + ax * d;
    m[o + k * 4 + 1] = y * c + (az * x - ax * z) * s;
    m[o + k * 4 + 2] = z * c + ax * y * s + az * d;
  }
}
