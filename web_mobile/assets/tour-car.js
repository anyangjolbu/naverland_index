// 3D 임장의 서울 자동차 11종: 그랜저(GN7), 쏘렌토(MQ4), 카니발(KA4), 레이, 쏘나타 택시(DN8), 포터2 탑차, 저상버스, 배달 스쿠터(PCX), 자체 스포츠카, 람보르기니 아벤타도르 SVJ, 포르쉐 911 카레라 4S.
// 앞이 +z, 위가 +y, 바닥이 y=0, 가운데가 원점이다. 왼쪽(운전석)은 +x, 오른쪽(보도쪽)은 -x.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, SRGBColorSpace } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261227inside3";
import { soon } from "./tour-tier.js?v=20261227inside3";
import { trim } from "./tour-trim.js?v=20261227inside3";
import { BRANDS } from "./tour-brands.js?v=20261227inside3";

const PI = Math.PI, TAU = PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rgb = (hex) => { const c = new Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

// ── 차종 제원 (한국 길 실제 치수 m) ─────────────────────────
// 한국 승용차 도장 비율: 흰색 38%(6/16), 검정 20%(3/16), 회색·은색 28%(5/16), 짙은 파랑 7%(1/16), 기타 7%(1/16)

const KR_PAINTS = [
  "#F1F2EE", "#ECEEE9", "#F3F4F0", "#E8EAE5", "#EFF0EC", "#E6E8E2",
  "#15171B", "#1B1D22", "#121418",
  "#4A4F57", "#676C74", "#B8BDC3", "#8E939A", "#32363D",
  "#1B2B44", "#3E4A45",
];

const SUV_PAINTS = [
  "#F1F2EE", "#ECEEE9", "#F3F4F0", "#E8EAE5", "#EFF0EC", "#E5E7E1",
  "#15171B", "#1B1D22", "#14161A",
  "#4D525A", "#686E76", "#B6BBC1", "#8B9097", "#343940",
  "#1D2F49", "#3B4A42",
];

export const CARS = [
  {
    name: "세단", size: [5.035, 1.88, 1.46],
    wheels: [[-0.80, 1.5825, 0.352], [0.80, 1.5825, 0.352], [-0.80, -1.3125, 0.352], [0.80, -1.3125, 0.352]],
    often: 0.28, paints: KR_PAINTS,
  },
  {
    name: "SUV", size: [4.81, 1.90, 1.70],
    wheels: [[-0.802, 1.475, 0.372], [0.802, 1.475, 0.372], [-0.802, -1.340, 0.372], [0.802, -1.340, 0.372]],
    often: 0.24, paints: SUV_PAINTS,
  },
  {
    name: "미니밴", size: [5.155, 1.995, 1.775],
    wheels: [[-0.852, 1.6425, 0.36], [0.852, 1.6425, 0.36], [-0.852, -1.4475, 0.36], [0.852, -1.4475, 0.36]],
    often: 0.13, paints: KR_PAINTS,
  },
  {
    name: "경차", size: [3.595, 1.595, 1.70],
    wheels: [[-0.69, 1.1675, 0.285], [0.69, 1.1675, 0.285], [-0.69, -1.3525, 0.285], [0.69, -1.3525, 0.285]],
    often: 0.08, paints: [
      "#EFF1ED", "#E8EAE5", "#DFD8C6", "#F2F3EF", "#DFD8C6", "#EAECE7",
      "#181B20", "#1E2126", "#16191D",
      "#6B7078", "#B4B9BF", "#4F545C", "#8E939A", "#688296",
      "#7FA9A5", "#4D5D56",
    ],
  },
  {
    name: "택시", size: [4.91, 1.86, 1.445],
    wheels: [[-0.792, 1.505, 0.336], [0.792, 1.505, 0.336], [-0.792, -1.335, 0.336], [0.792, -1.335, 0.336]],
    often: 0.11, paints: ["#E06B22", "#E06B22", "#C4C9CF", "#C4C9CF", "#EEF0EC", "#EEF0EC"],
  },
  {
    name: "탑차", size: [5.20, 1.78, 2.60],
    wheels: [[-0.74, 1.47, 0.33], [0.74, 1.47, 0.33], [-0.72, -1.17, 0.27], [0.72, -1.17, 0.27]],
    often: 0.06, paints: ["#1D4F9A", "#1D4F9A", "#ECEFEB", "#ECEFEB", "#1A3B73", "#B9BEC4"],
  },
  {
    name: "버스", size: [10.955, 2.49, 3.33],
    wheels: [[-1.08, 2.8775, 0.478], [1.08, 2.8775, 0.478], [-1.06, -2.5225, 0.478], [1.06, -2.5225, 0.478]],
    often: 0.05, paints: ["#0068B7", "#0068B7", "#0068B7", "#53B332", "#53B332", "#E60012"],
  },
  {
    name: "오토바이", size: [1.94, 0.74, 1.11],
    wheels: [[0, 0.66, 0.25], [0, -0.65, 0.25]],
    often: 0.05, paints: ["#1F2329", "#ECEEE9", "#8E2626", "#233A61", "#9FA5AC"],
  },
  { // 어느 회사의 차도 아닌, 쐐기 모양으로 지어낸 스포츠카
    name: "스포츠카", size: [4.78, 2.03, 1.16],
    wheels: [[-0.845, 1.38, 0.345], [0.845, 1.38, 0.345], [-0.835, -1.32, 0.36], [0.835, -1.32, 0.36]],
    often: 0.025, paints: ["#F2A900", "#F2A900", "#E4570F", "#63B31C", "#F1F2EE", "#17191D", "#C3151B"],
  },
  { // 실제 람보르기니 아벤타도르 SVJ (CC BY, Ignition Labs / poly.pizza)
    name: "아벤타도르", size: [4.90, 2.09, 1.177],
    wheels: [[-0.855, 1.266, 0.346], [0.855, 1.266, 0.346], [-0.855, -1.486, 0.364], [0.855, -1.486, 0.364]],
    often: 0.045, paints: ["#F5A600", "#F5A600", "#E84C08", "#48A812", "#ECEFE9", "#15171B", "#BD1016", "#1668C4"],
  },
  { // 실제 포르쉐 911 카레라 4S (CC BY-SA 4.0, Karol Miklas / sketchfab)
    name: "포르쉐 911", size: [4.50, 1.88, 1.29],
    wheels: [[-0.764, 1.229, 0.337], [0.764, 1.229, 0.337], [-0.772, -1.279, 0.337], [0.772, -1.279, 0.337]],
    often: 0.055, paints: ["#C0C5CC", "#C91B1E", "#EFC015", "#1B8FB5", "#F1F2EE", "#16181D", "#D2CFC7", "#1B2D52"],
  },
  { // 어느 회사의 차도 아닌, 엔진이 앞에 있는 매끈한 쿠페
    name: "GT 쿠페", size: [4.74, 1.97, 1.29],
    wheels: [[-0.835, 1.40, 0.345], [0.835, 1.40, 0.345], [-0.825, -1.27, 0.355], [0.825, -1.27, 0.355]],
    often: 0.04, paints: ["#B3121A", "#B3121A", "#B3121A", "#8E1016", "#8F969E", "#1B2A44", "#E9EAE6", "#15171A"],
  },
  ...BRANDS, // 벤츠, BMW, 테슬라 같은 브랜드 차(tour-brands.js). 몸은 tour-brand.js가 그때그때 받아 편다
];

// 앞문이 난 자리(앞바퀴 쪽이 경첩): z는 [뒤 끝, 앞 끝], y는 [아래, 위], pillar는 앞유리 기둥이 문을 비스듬히 자르는 선의 두 점 [z, y].
// 버스는 보도 쪽 앞문이고 접혀 들어가므로 문짝(leaf)이 없다. 이륜차에는 문이 없다.
// up이면 문이 앞쪽을 축으로 위로 들린다
export const DOORS = [
  { z: [-0.1, 0.8], y: [0.25, 1.37], pillar: [[0.94, 0.95], [0.2, 1.37]], leaf: true },
  { z: [-0.1, 0.8], y: [0.29, 1.56], pillar: [[0.95, 1.1], [0.32, 1.57]], leaf: true },
  { z: [0.24, 1.12], y: [0.27, 1.63], pillar: [[1.27, 1.08], [0.5, 1.63]], leaf: true },
  { z: [0.16, 0.9], y: [0.24, 1.58], pillar: [[1.14, 0.96], [0.54, 1.58]], leaf: true },
  { z: [-0.1, 0.8], y: [0.24, 1.35], pillar: [[0.9, 0.91], [0.17, 1.36]], leaf: true },
  { z: [1.32, 2.18], y: [0.36, 1.87], pillar: [[2.3, 1.18], [2.08, 1.87]], leaf: true },
  { z: [3.94, 4.9], y: [0.36, 2.6], pillar: [[9, 0], [9, 3]], leaf: false, flat: true },
  null,
  { z: [-0.36, 0.7], y: [0.2, 1.075], pillar: [[0.7, 0.8], [-0.06, 1.09]], leaf: true, up: true },
  { z: [-0.40, 0.64], y: [0.28, 1.03], pillar: [[0.66, 0.78], [-0.06, 1.05]], leaf: true, up: true },
  { z: [-0.46, 0.64], y: [0.24, 1.18], pillar: [[0.72, 0.86], [0.08, 1.20]], leaf: true },
  { z: [-0.52, 0.56], y: [0.2, 1.16], pillar: [[0.60, 0.86], [-0.12, 1.17]], leaf: true },
  ...BRANDS.map(({ door }) => ({ ...door, leaf: true })),
];

// ── 단조 3차 보간 (Fritsch-Carlson PCHIP) ───────────────────

function makeSpline(pts) {
  const n = pts.length;
  const xs = new Float64Array(n), ys = new Float64Array(n);
  for (let i = 0; i < n; i++) { xs[i] = pts[i][0]; ys[i] = pts[i][1]; }
  const h = new Float64Array(n - 1), d = new Float64Array(n - 1), m = new Float64Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else {
      const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  if (n === 2) { m[0] = m[1] = d[0]; }
  else {
    const endSlope = (h0, h1, d0, d1) => {
      let s = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
      if (Math.sign(s) !== Math.sign(d0)) s = 0;
      else if (Math.sign(d0) !== Math.sign(d1) && Math.abs(s) > Math.abs(3 * d0)) s = 3 * d0;
      return s;
    };
    m[0] = endSlope(h[0], h[1], d[0], d[1]);
    m[n - 1] = endSlope(h[n - 2], h[n - 3], d[n - 2], d[n - 3]);
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const hi = h[i], t = (x - xs[i]) / hi, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * hi * m[i]
      + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * hi * m[i + 1];
  };
}

// ── 정점/삼각형 버퍼 도구 ───────────────────────────────────

class Buf {
  constructor(room = 4096) {
    this.pos = new Float32Array(room * 3);
    this.norm = new Float32Array(room * 3);
    this.part = new Float32Array(room * 2);
    this.wheel = new Float32Array(room * 3);
    this.idx = new Uint32Array(room * 3);
    this.nv = 0;
    this.ni = 0;
  }

  growV(need) {
    if (this.nv + need <= this.pos.length / 3) return;
    let cap = this.pos.length / 3;
    while (cap < this.nv + need) cap *= 2;
    const cp = (a, k) => { const b = new Float32Array(cap * k); b.set(a); return b; };
    this.pos = cp(this.pos, 3);
    this.norm = cp(this.norm, 3);
    this.part = cp(this.part, 2);
    this.wheel = cp(this.wheel, 3);
  }

  growI(need) {
    if (this.ni + need <= this.idx.length) return;
    let cap = this.idx.length;
    while (cap < this.ni + need) cap *= 2;
    const b = new Uint32Array(cap);
    b.set(this.idx);
    this.idx = b;
  }

  v(x, y, z, nx, ny, nz, p, sh, w) {
    this.growV(1);
    const i = this.nv++, o3 = i * 3, o2 = i * 2;
    this.pos[o3] = x; this.pos[o3 + 1] = y; this.pos[o3 + 2] = z;
    this.norm[o3] = nx; this.norm[o3 + 1] = ny; this.norm[o3 + 2] = nz;
    this.part[o2] = p; this.part[o2 + 1] = sh;
    if (w) { this.wheel[o3] = w[0]; this.wheel[o3 + 1] = w[1]; this.wheel[o3 + 2] = w[2]; }
    return i;
  }

  tri(a, b, c) {
    this.growI(3);
    this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c;
  }

  quad(a, b, c, d, flip = false) {
    if (flip) { this.tri(a, c, b); this.tri(a, d, c); }
    else { this.tri(a, b, c); this.tri(a, c, d); }
  }

  // 함수 eval(u, v)에서 위치와 차분 법선을 직접 뽑아 좌우 대칭 격자 곡면을 만든다
  gridSym(us, vs, evalPt, part, {
    flip = false,
    uSplit = null,
    vSplit = null,
    du = 1e-3,
    dv = 1e-3,
    wheelFn = null,
    shadeFn = null,
  } = {}) {
    const buildSide = (sgn) => {
      const m = us.length, n = vs.length;
      const v0 = this.nv;
      this.growV(m * n);
      for (let i = 0; i < m; i++) {
        const u = us[i];
        const uMin = i > 0 && uSplit && uSplit(i, u, -1) ? u : Math.max(us[0], u - du);
        const uMax = i < m - 1 && uSplit && uSplit(i, u, 1) ? u : Math.min(us[m - 1], u + du);
        for (let j = 0; j < n; j++) {
          const v = vs[j];
          const vMin = j > 0 && vSplit && vSplit(j, v, -1) ? v : Math.max(vs[0], v - dv);
          const vMax = j < n - 1 && vSplit && vSplit(j, v, 1) ? v : Math.min(vs[n - 1], v + dv);
          const p = evalPt(u, v);
          const pu0 = evalPt(uMin, v), pu1 = evalPt(uMax, v);
          const pv0 = evalPt(u, vMin), pv1 = evalPt(u, vMax);
          const ux = pu1[0] - pu0[0], uy = pu1[1] - pu0[1], uz = pu1[2] - pu0[2];
          const vx = pv1[0] - pv0[0], vy = pv1[1] - pv0[1], vz = pv1[2] - pv0[2];
          // quad(a, b, c, d)의 바깥 방향은 dv x du 이므로 그 부호에 맞춘다
          let nx = vy * uz - vz * uy;
          let ny = vz * ux - vx * uz;
          let nz = vx * uy - vy * ux;
          if (flip) { nx = -nx; ny = -ny; nz = -nz; }
          if (Math.abs(p[0]) < 1e-4) nx = 0;
          const len = Math.hypot(nx, ny, nz) || 1;
          nx = (nx / len) * sgn; ny /= len; nz /= len;
          const sh = shadeFn ? shadeFn(u, v, p) : 0.92;
          const w = wheelFn ? wheelFn(u, v, p, i, j) : null;
          this.v(p[0] * sgn, p[1], p[2], nx, ny, nz, part, sh, w);
        }
      }
      const fl = sgn < 0 ? !flip : flip;
      for (let i = 0; i < m - 1; i++) {
        if (Math.abs(us[i + 1] - us[i]) < 1e-6) continue;
        for (let j = 0; j < n - 1; j++) {
          if (Math.abs(vs[j + 1] - vs[j]) < 1e-6) continue;
          const a = v0 + i * n + j, b = v0 + i * n + j + 1;
          const c = v0 + (i + 1) * n + j + 1, d = v0 + (i + 1) * n + j;
          this.quad(a, b, c, d, fl);
        }
      }
    };
    buildSide(1);
    buildSide(-1);
  }

  smoothRange(v0, v1, i0, i1, symZero = false) {
    const pos = this.pos, norm = this.norm, idx = this.idx;
    for (let v = v0 * 3; v < v1 * 3; v++) norm[v] = 0;
    for (let i = i0; i < i1; i += 3) {
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      norm[a] += nx; norm[a + 1] += ny; norm[a + 2] += nz;
      norm[b] += nx; norm[b + 1] += ny; norm[b + 2] += nz;
      norm[c] += nx; norm[c + 1] += ny; norm[c + 2] += nz;
    }
    for (let v = v0; v < v1; v++) {
      const o = v * 3;
      if (symZero && Math.abs(pos[o]) < 1e-4) norm[o] = 0;
      const l = Math.hypot(norm[o], norm[o + 1], norm[o + 2]) || 1;
      norm[o] /= l; norm[o + 1] /= l; norm[o + 2] /= l;
    }
  }

  loft(rings, part, { shade = 0.88, flip = false, close = false, wheel = null, symZero = false } = {}) {
    const m = rings.length, n = rings[0].length;
    if (m < 2 || n < 2) return;
    const v0 = this.nv, i0 = this.ni;
    this.growV(m * n);
    for (let i = 0; i < m; i++) {
      const ring = rings[i];
      for (let j = 0; j < n; j++) {
        const pt = ring[j];
        this.v(pt[0], pt[1], pt[2], 0, 1, 0, part, pt.length > 3 ? pt[3] : shade, wheel);
      }
    }
    const cols = close ? n : n - 1;
    for (let i = 0; i < m - 1; i++) {
      for (let j = 0; j < cols; j++) {
        const jn = (j + 1) % n;
        const a = v0 + i * n + j, b = v0 + i * n + jn, c = v0 + (i + 1) * n + jn, d = v0 + (i + 1) * n + j;
        this.quad(a, b, c, d, flip);
      }
    }
    this.smoothRange(v0, this.nv, i0, this.ni, symZero);
  }

  loftSym(rings, part, opts = {}) {
    this.loft(rings, part, { ...opts, flip: !!opts.flip, symZero: true });
    const mir = rings.map((r) => r.map((p) => (p.length > 3 ? [-p[0], p[1], p[2], p[3]] : [-p[0], p[1], p[2]])));
    this.loft(mir, part, { ...opts, flip: !opts.flip, symZero: true });
  }

  panel(a, b, c, d, part, shade = 0.88, wheel = null, flip = false) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const p0 = this.v(a[0], a[1], a[2], nx, ny, nz, part, shade, wheel);
    const p1 = this.v(b[0], b[1], b[2], nx, ny, nz, part, shade, wheel);
    const p2 = this.v(c[0], c[1], c[2], nx, ny, nz, part, shade, wheel);
    const p3 = this.v(d[0], d[1], d[2], nx, ny, nz, part, shade, wheel);
    this.quad(p0, p1, p2, p3, flip);
  }

  panelSym(a, b, c, d, part, shade = 0.88, wheel = null, flip = false) {
    this.panel(a, b, c, d, part, shade, wheel, flip);
    this.panel([-a[0], a[1], a[2]], [-b[0], b[1], b[2]], [-c[0], c[1], c[2]], [-d[0], d[1], d[2]], part, shade, wheel, !flip);
  }

  box(cx, cy, cz, sx, sy, sz, part, shade = 0.88, wheel = null) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const x0 = cx - hx, x1 = cx + hx, y0 = cy - hy, y1 = cy + hy, z0 = cz - hz, z1 = cz + hz;
    this.panel([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], part, shade, wheel);
    this.panel([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], part, shade, wheel);
    this.panel([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], part, shade, wheel);
    this.panel([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], part, shade, wheel);
    this.panel([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], part, shade, wheel);
    this.panel([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], part, shade * 0.7, wheel);
  }

  // 모서리가 둥근 상자 (배달통, 냉동탑 등)
  roundBox(cx, cy, cz, sx, sy, sz, r, seg, part, shade = 0.92) {
    const hx = sx * 0.5 - r, hy = sy * 0.5 - r, hz = sz * 0.5 - r;
    const rings = [];
    const nY = seg * 2 + 2;
    const profY = [];
    for (let i = 0; i <= seg; i++) {
      const a = -PI * 0.5 + (i / seg) * (PI * 0.5);
      profY.push([-hy + Math.sin(a) * r, Math.cos(a) * r]);
    }
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * (PI * 0.5);
      profY.push([hy + Math.sin(a) * r, Math.cos(a) * r]);
    }
    for (let j = 0; j < nY; j++) {
      const [yo, rad] = profY[j];
      const ring = [];
      for (let c = 0; c < 4; c++) {
        const sxC = c === 0 || c === 3 ? 1 : -1;
        const szC = c < 2 ? 1 : -1;
        for (let k = 0; k <= seg; k++) {
          const a = (c * 0.5 + (k / seg) * 0.5) * PI;
          const x = cx + sxC * hx + Math.cos(a) * rad;
          const z = cz + szC * hz + Math.sin(a) * rad;
          ring.push([x, cy + yo, z, shade]);
        }
      }
      rings.push(ring);
    }
    this.loft(rings, part, { shade, close: true, flip: true });
    // 위·아래 닫기
    const cap = (ring, y, ny, rev) => {
      const c = this.v(cx, y, cz, 0, ny, 0, part, shade);
      const vs = ring.map((pt) => this.v(pt[0], pt[1], pt[2], 0, ny, 0, part, shade));
      const m = vs.length;
      for (let k = 0; k < m; k++) rev ? this.tri(c, vs[(k + 1) % m], vs[k]) : this.tri(c, vs[k], vs[(k + 1) % m]);
    };
    cap(rings[0], cy - sy * 0.5, -1, false);
    cap(rings[rings.length - 1], cy + sy * 0.5, 1, true);
  }

  tube(pts, rads, sides, part, { shade = 0.88, wheel = null, capA = true, capB = true } = {}) {
    const m = pts.length;
    if (m < 2) return;
    const rings = [];
    let prevS = null;
    for (let i = 0; i < m; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      let sx, sy, sz;
      if (!prevS) {
        const ux = Math.abs(tx) < 0.85 ? 1 : 0, uy = Math.abs(tx) < 0.85 ? 0 : 1, uz = 0;
        sx = ty * uz - tz * uy; sy = tz * ux - tx * uz; sz = tx * uy - ty * ux;
      } else {
        const dot = prevS[0] * tx + prevS[1] * ty + prevS[2] * tz;
        sx = prevS[0] - tx * dot; sy = prevS[1] - ty * dot; sz = prevS[2] - tz * dot;
      }
      const sl = Math.hypot(sx, sy, sz) || 1;
      sx /= sl; sy /= sl; sz /= sl;
      prevS = [sx, sy, sz];
      const vx = sy * tz - sz * ty, vy = sz * tx - sx * tz, vz = sx * ty - sy * tx;
      const r = Array.isArray(rads[i]) ? rads[i] : [rads[i], rads[i]];
      const ring = [];
      for (let k = 0; k < sides; k++) {
        const ang = (k / sides) * TAU, ca = Math.cos(ang), sa = Math.sin(ang);
        ring.push([
          p[0] + sx * ca * r[0] + vx * sa * r[1],
          p[1] + sy * ca * r[0] + vy * sa * r[1],
          p[2] + sz * ca * r[0] + vz * sa * r[1],
        ]);
      }
      rings.push(ring);
    }
    this.loft(rings, part, { shade, close: true, flip: true, wheel });
    const cap = (ring, o, rev) => {
      const p0 = ring[0], p1 = ring[1];
      let nx = (p0[1] - o[1]) * (p1[2] - o[2]) - (p0[2] - o[2]) * (p1[1] - o[1]);
      let ny = (p0[2] - o[2]) * (p1[0] - o[0]) - (p0[0] - o[0]) * (p1[2] - o[2]);
      let nz = (p0[0] - o[0]) * (p1[1] - o[1]) - (p0[1] - o[1]) * (p1[0] - o[0]);
      if (rev) { nx = -nx; ny = -ny; nz = -nz; }
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      const c = this.v(o[0], o[1], o[2], nx, ny, nz, part, shade, wheel);
      const vs = ring.map((pt) => this.v(pt[0], pt[1], pt[2], nx, ny, nz, part, shade, wheel));
      for (let k = 0; k < sides; k++) rev ? this.tri(c, vs[(k + 1) % sides], vs[k]) : this.tri(c, vs[k], vs[(k + 1) % sides]);
    };
    if (capA) cap(rings[0], pts[0], false);
    if (capB) cap(rings[m - 1], pts[m - 1], true);
  }

  ellipsoid(cx, cy, cz, rx, ry, rz, segU, segV, part, shade = 0.88, wheel = null) {
    const v0 = this.nv;
    this.growV((segV + 1) * segU);
    for (let j = 0; j <= segV; j++) {
      const phi = (j / segV) * PI, sp = Math.sin(phi), cp = Math.cos(phi);
      for (let i = 0; i < segU; i++) {
        const th = (i / segU) * TAU, ct = Math.cos(th), st = Math.sin(th);
        const x = ct * sp, y = cp, z = st * sp;
        let nx = x / rx, ny = y / ry, nz = z / rz;
        const l = Math.hypot(nx, ny, nz) || 1;
        this.v(cx + x * rx, cy + y * ry, cz + z * rz, nx / l, ny / l, nz / l, part, shade, wheel);
      }
    }
    for (let j = 0; j < segV; j++) {
      for (let i = 0; i < segU; i++) {
        const inx = (i + 1) % segU;
        const a = v0 + j * segU + i, b = v0 + j * segU + inx;
        const c = v0 + (j + 1) * segU + inx, d = v0 + (j + 1) * segU + i;
        this.quad(a, b, c, d, false);
      }
    }
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(this.pos.slice(0, this.nv * 3), 3));
    g.setAttribute("normal", new BufferAttribute(this.norm.slice(0, this.nv * 3), 3));
    g.setAttribute("aPart", new BufferAttribute(this.part.slice(0, this.nv * 2), 2));
    g.setAttribute("aWheel", new BufferAttribute(this.wheel.slice(0, this.nv * 3), 3));
    const idx = this.nv < 65535 ? new Uint16Array(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni);
    g.setIndex(new BufferAttribute(idx, 1));
    return g;
  }
}

// ── 바퀴 (LOD 0 원둘레 28칸, 셰이더 투톤 알로이 휠 + 디스크) ─

function addWheel(buf, wx, wz, wr, width, level, { rimRatio = 0.67, dish = 0.045, bus = false, moto = false } = {}) {
  const wheel = [wx, wz, wr];
  const seg = level === 0 ? 28 : level === 1 ? 14 : 7;
  const hw = width * 0.5, side = moto ? 0 : (wx >= 0 ? 1 : -1);
  const rr = wr * (bus ? 0.54 : moto ? 0.62 : rimRatio);

  // 타이어: 얇은 옆벽 + 둥근 어깨
  const tireProf = level === 0
    ? [
      [-hw * 0.88, rr, 0.30],
      [-hw * 1.02, mix(rr, wr, 0.52), 0.45],
      [-hw * 0.90, wr * 0.988, 0.40],
      [0, wr, 0.38],
      [hw * 0.90, wr * 0.988, 0.40],
      [hw * 1.02, mix(rr, wr, 0.52), 0.64],
      [hw * 0.88, rr, 0.52],
    ]
    : level === 1
      ? [[-hw * 0.88, rr, 0.34], [-hw * 0.96, wr * 0.99, 0.42], [hw * 0.96, wr * 0.99, 0.42], [hw * 0.88, rr, 0.58]]
      : [[-hw * 0.92, wr, 0.42], [hw * 0.92, wr, 0.42]];

  const rings = tireProf.map(([dx, rad, sh]) => {
    const x = wx + (side < 0 ? -dx : dx);
    const ring = [];
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * TAU;
      ring.push([x, wr + Math.cos(a) * rad, wz + Math.sin(a) * rad, sh]);
    }
    return ring;
  });
  buf.loft(rings, 2, { close: true, flip: side < 0, wheel });

  if (level === 2) {
    const disc = (sx, part, sh, flip) => {
      const nx = flip ? -1 : 1;
      const c = buf.v(wx + sx, wr, wz, nx, 0, 0, part, sh, wheel);
      const vs = [];
      for (let k = 0; k < seg; k++) {
        const a = (k / seg) * TAU;
        vs.push(buf.v(wx + sx, wr + Math.cos(a) * wr, wz + Math.sin(a) * wr, nx, 0, 0, part, sh, wheel));
      }
      for (let k = 0; k < seg; k++) flip ? buf.tri(c, vs[(k + 1) % seg], vs[k]) : buf.tri(c, vs[k], vs[(k + 1) % seg]);
    };
    if (moto) { disc(hw * 0.92, 3, 0.72, false); disc(-hw * 0.92, 3, 0.72, true); }
    else { disc(side * hw * 0.92, 3, 0.72, side < 0); disc(-side * hw * 0.92, 2, 0.24, side > 0); }
    return;
  }

  // 휠 림 & 오목한 휠 면 (살 무늬·브레이크 디스크는 셰이더에서 vRest로 회전하며 그린다)
  const sides = moto ? [1, -1] : [side];
  for (const s of sides) {
    const outX = wx + s * hw * 0.88;
    const inX = wx + s * (hw * 0.88 - dish);
    const rimProf = level === 0
      ? [
        [outX, rr * 1.005, 0.86],
        [outX + s * 0.008, rr * 0.94, 0.94],
        [mix(outX, inX, 0.45), rr * 0.86, 0.78],
        [inX, rr * 0.24, 0.72],
      ]
      : [
        [outX, rr * 1.005, 0.84],
        [inX, rr * 0.24, 0.72],
      ];
    const rRings = rimProf.map(([x, rad, sh]) => {
      const ring = [];
      for (let k = 0; k < seg; k++) {
        const a = (k / seg) * TAU;
        ring.push([x, wr + Math.cos(a) * rad, wz + Math.sin(a) * rad, sh]);
      }
      return ring;
    });
    buf.loft(rRings, 3, { close: true, flip: s < 0, wheel });

    // 중앙 허브 캡
    const hubX = inX + s * (bus ? 0.028 : 0.012);
    const hc = buf.v(hubX, wr, wz, s, 0, 0, 3, 0.78, wheel);
    const hv = [];
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * TAU;
      hv.push(buf.v(inX, wr + Math.cos(a) * rr * 0.24, wz + Math.sin(a) * rr * 0.24, s, 0, 0, 3, 0.72, wheel));
    }
    for (let k = 0; k < seg; k++) s < 0 ? buf.tri(hc, hv[(k + 1) % seg], hv[k]) : buf.tri(hc, hv[k], hv[(k + 1) % seg]);
  }

  // 안쪽 막음판
  if (!moto) {
    const ix = wx - side * hw * 0.88;
    const c = buf.v(ix, wr, wz, -side, 0, 0, 4, 0.14, wheel);
    const vs = [];
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * TAU;
      vs.push(buf.v(ix, wr + Math.cos(a) * rr, wz + Math.sin(a) * rr, -side, 0, 0, 4, 0.16, wheel));
    }
    for (let k = 0; k < seg; k++) side > 0 ? buf.tri(c, vs[(k + 1) % seg], vs[k]) : buf.tri(c, vs[k], vs[(k + 1) % seg]);
  }
}

// ── 휠하우스 안쪽 어두운 반원통 (셰이더 discard 구멍 뒤) ────

function addWheelWells(buf, axles, bodyHalfX, sillY, level, wxRef = null) {
  if (level === 2) return;
  const seg = level === 0 ? 18 : 8;
  for (const [wz, wr, wwid] of axles) {
    // 휠하우스 안벽: 차체 겉면 바로 안쪽까지 빈틈없이 밀착 + 안쪽 막음판 정방향 와인딩
    const rA = wr + 0.048;
    const rFlange = wr + 0.074;
    const xOuter = bodyHalfX - 0.008;
    const xRim = wxRef ? Math.min(bodyHalfX - 0.014, wxRef + wwid * 0.5 + 0.022) : (bodyHalfX - 0.014);
    const xIn = xRim - wwid - 0.20;
    const yBot = Math.max(0.06, sillY - 0.05);
    const rLip = [], rOut = [], rIn = [];
    for (let i = 0; i <= seg; i++) {
      const a = mix(-0.22, PI + 0.22, i / seg);
      const ca = Math.cos(a), sa = Math.sin(a);
      const z = wz + ca * rA, y = Math.max(yBot, wr + sa * rA);
      const zF = wz + ca * rFlange, yF = Math.max(yBot, wr + sa * rFlange);
      rLip.push([xOuter - 0.012, yF, zF, 0.04]);
      rOut.push([xRim, y, z, 0.06]);
      rIn.push([xIn, y - 0.006, z, 0.03]);
    }
    buf.loftSym(level === 0 ? [rIn, rOut, rLip] : [rIn, rOut], 4, { flip: false });
    // 안쪽 막음판: 바깥(+x/-x)에서 보일 때 앞면이 되도록 정방향 와인딩!
    const c = buf.v(xIn, wr, wz, 1, 0, 0, 4, 0.04);
    const cM = buf.v(-xIn, wr, wz, -1, 0, 0, 4, 0.04);
    const vs = [], vsM = [];
    for (let i = 0; i <= seg; i++) {
      const a = mix(-0.22, PI + 0.22, i / seg);
      const z = wz + Math.cos(a) * rFlange;
      const y = Math.max(yBot, wr + Math.sin(a) * rFlange);
      vs.push(buf.v(xIn, y, z, 1, 0, 0, 4, 0.04));
      vsM.push(buf.v(-xIn, y, z, -1, 0, 0, 4, 0.04));
    }
    for (let i = 0; i < seg; i++) {
      buf.tri(c, vs[i + 1], vs[i]);
      buf.tri(cM, vsM[i], vsM[i + 1]);
    }
  }
}

// ── 승용차 5종 제원 (실제 치수 m, 앞바퀴 기준 "뒤" 환산) ────

function makeCarSpec(o) {
  const hz = o.L * 0.5;
  const wf = hz - o.fOver;
  const wr = wf - o.wb;
  const zAt = (back) => wf - back;
  const zNose = hz, zTail = -hz;
  const zWf = zAt(o.wfBack), zRf = zAt(o.rfBack), zPeak = zAt(o.peakBack);
  const zRr = zAt(o.rrBack), zWr = zAt(o.wrBack);
  return {
    ...o,
    hx: o.W * 0.5,
    hz, wf, wr, zNose, zTail, zWf, zRf, zPeak, zRr, zWr,
    yBelt: makeSpline(o.beltPts.map(([back, y]) => [back === "tail" ? zTail : back === "nose" ? zNose : zAt(back), y]).sort((a, b) => a[0] - b[0])),
    yLow: makeSpline(o.lowPts.map(([back, y]) => [back === "tail" ? zTail : back === "nose" ? zNose : zAt(back), y]).sort((a, b) => a[0] - b[0])),
    yHood: makeSpline(o.hoodPts.map(([back, y]) => [back === "nose" ? zNose : zAt(back), y]).sort((a, b) => a[0] - b[0])),
    yDeck: makeSpline(o.deckPts.map(([back, y]) => [back === "tail" ? zTail : zAt(back), y]).sort((a, b) => a[0] - b[0])),
    yRoof: makeSpline(o.roofPts.map(([back, y]) => [zAt(back), y]).sort((a, b) => a[0] - b[0])),
    wBody: makeSpline(o.widthPts.map(([back, w]) => [back === "tail" ? zTail : back === "nose" ? zNose : zAt(back), w]).sort((a, b) => a[0] - b[0])),
  };
}

const PASSENGER_SPECS = [
  // 0: 그랜저 (GN7) 5.035 x 1.88 x 1.46, 축거 2.895, 앞 0.935, 반지름 0.352
  makeCarSpec({
    kind: 0, L: 5.035, W: 1.88, H: 1.46, wb: 2.895, fOver: 0.935, wrad: 0.352, wwid: 0.24, wx: 0.80,
    wfBack: 0.55, rfBack: 1.38, peakBack: 1.75, rrBack: 2.55, wrBack: 3.35,
    rF: 0.44, rR: 0.42, pF: 2.75, pR: 2.85,
    roofCrown: 0.048, windBow: 0.068, rearBow: 0.055, wRoof: 0.635, wTuck: 0.93,
    charV: 0.72, charOut: 0.018, sill: 0.17,
    beltPts: [["tail", 1.02], [3.35, 1.00], [2.55, 0.99], [1.40, 0.97], [0.55, 0.95], [-0.20, 0.88], ["nose", 0.70]],
    lowPts: [["tail", 0.24], [3.35, 0.18], [2.60, 0.17], [0.0, 0.17], [-0.55, 0.18], ["nose", 0.21]],
    hoodPts: [[0.55, 0.99], [0.10, 0.95], [-0.45, 0.87], [-0.78, 0.80], ["nose", 0.74]],
    deckPts: [["tail", 1.05], [3.75, 1.07], [3.35, 1.08]],
    roofPts: [[2.55, 1.38], [2.15, 1.435], [1.75, 1.455], [1.38, 1.40]],
    widthPts: [["tail", 0.90], [3.40, 0.935], [2.895, 0.94], [1.45, 0.932], [0.0, 0.94], ["nose", 0.91]],
    rails: false, spoiler: false, taxi: false, mirrorBack: 0.72, handlesBack: [1.35, 2.32],
  }),
  // 1: 쏘렌토 (MQ4 FL) 4.81 x 1.90 x 1.70, 축거 2.815, 앞 0.93, 반지름 0.372
  makeCarSpec({
    kind: 1, L: 4.81, W: 1.90, H: 1.70, wb: 2.815, fOver: 0.93, wrad: 0.372, wwid: 0.255, wx: 0.802,
    wfBack: 0.42, rfBack: 1.15, peakBack: 1.70, rrBack: 3.38, wrBack: 3.68,
    rF: 0.42, rR: 0.26, pF: 2.80, pR: 2.95, hatch: true,
    roofCrown: 0.040, windBow: 0.062, rearBow: 0.028, wRoof: 0.725, wTuck: 0.94,
    charV: 0.70, charOut: 0.020, sill: 0.20,
    beltPts: [["tail", 1.13], [3.60, 1.16], [2.60, 1.14], [1.20, 1.11], [0.42, 1.10], [-0.30, 1.06], ["nose", 0.96]],
    lowPts: [["tail", 0.29], [3.45, 0.21], [2.60, 0.20], [0.0, 0.20], [-0.55, 0.22], ["nose", 0.26]],
    hoodPts: [[0.42, 1.16], [0.0, 1.12], [-0.45, 1.07], [-0.76, 1.03], ["nose", 1.00]],
    deckPts: [["tail", 1.13], [3.68, 1.16]],
    roofPts: [[3.38, 1.60], [2.60, 1.64], [1.70, 1.66], [1.15, 1.58]],
    widthPts: [["tail", 0.91], [3.35, 0.945], [2.815, 0.95], [1.40, 0.942], [0.0, 0.95], ["nose", 0.92]],
    rails: true, spoiler: true, taxi: false, mirrorBack: 0.62, handlesBack: [1.26, 2.24],
  }),
  // 2: 카니발 (KA4) 5.155 x 1.995 x 1.775, 축거 3.09, 앞 0.935, 반지름 0.36
  makeCarSpec({
    kind: 2, L: 5.155, W: 1.995, H: 1.775, wb: 3.09, fOver: 0.935, wrad: 0.36, wwid: 0.25, wx: 0.852,
    wfBack: 0.22, rfBack: 1.12, peakBack: 1.95, rrBack: 3.74, wrBack: 4.02,
    rF: 0.44, rR: 0.26, pF: 2.75, pR: 3.00, hatch: true,
    roofCrown: 0.042, windBow: 0.068, rearBow: 0.028, wRoof: 0.785, wTuck: 0.945,
    charV: 0.72, charOut: 0.018, sill: 0.19,
    beltPts: [["tail", 1.12], [3.95, 1.13], [2.80, 1.11], [1.20, 1.09], [0.22, 1.08], [-0.35, 1.03], ["nose", 0.94]],
    lowPts: [["tail", 0.26], [3.80, 0.20], [2.80, 0.19], [0.0, 0.19], [-0.55, 0.20], ["nose", 0.23]],
    hoodPts: [[0.22, 1.12], [-0.15, 1.08], [-0.55, 1.03], [-0.80, 1.00], ["nose", 0.98]],
    deckPts: [["tail", 1.12], [4.02, 1.14]],
    roofPts: [[3.74, 1.69], [2.85, 1.725], [1.95, 1.735], [1.12, 1.66]],
    widthPts: [["tail", 0.955], [3.65, 0.992], [3.09, 0.997], [1.55, 0.99], [0.0, 0.997], ["nose", 0.96]],
    rails: true, spoiler: true, taxi: false, mirrorBack: 0.48, handlesBack: [1.42, 1.72],
  }),
  // 3: 레이 3.595 x 1.595 x 1.70, 축거 2.52, 앞 0.63, 반지름 0.285
  makeCarSpec({
    kind: 3, L: 3.595, W: 1.595, H: 1.70, wb: 2.52, fOver: 0.63, wrad: 0.285, wwid: 0.175, wx: 0.69,
    wfBack: -0.05, rfBack: 0.55, peakBack: 1.50, rrBack: 2.66, wrBack: 2.82,
    rF: 0.36, rR: 0.20, pF: 2.65, pR: 3.10, hatch: true,
    roofCrown: 0.036, windBow: 0.048, rearBow: 0.018, wRoof: 0.695, wTuck: 0.955,
    charV: 0.68, charOut: 0.012, sill: 0.17,
    beltPts: [["tail", 0.97], [2.80, 0.98], [1.50, 0.96], [-0.05, 0.95], [-0.35, 0.90], ["nose", 0.83]],
    lowPts: [["tail", 0.22], [2.70, 0.18], [2.20, 0.17], [0.0, 0.17], [-0.40, 0.18], ["nose", 0.20]],
    hoodPts: [[-0.05, 1.02], [-0.28, 0.96], [-0.48, 0.90], ["nose", 0.86]],
    deckPts: [["tail", 0.98], [2.82, 1.00]],
    roofPts: [[2.66, 1.655], [2.00, 1.668], [1.50, 1.668], [0.55, 1.62]],
    widthPts: [["tail", 0.77], [2.65, 0.795], [2.52, 0.797], [1.20, 0.795], [0.0, 0.797], ["nose", 0.77]],
    rails: false, spoiler: false, taxi: false, mirrorBack: 0.20, handlesBack: [0.92, 1.82],
  }),
  // 4: 쏘나타 택시 (DN8) 4.91 x 1.86 x 1.445, 축거 2.84, 앞 0.95, 반지름 0.336
  makeCarSpec({
    kind: 4, L: 4.91, W: 1.86, H: 1.445, wb: 2.84, fOver: 0.95, wrad: 0.336, wwid: 0.23, wx: 0.792,
    wfBack: 0.54, rfBack: 1.34, peakBack: 1.72, rrBack: 2.40, wrBack: 3.42,
    rF: 0.48, rR: 0.44, pF: 2.60, pR: 2.75,
    roofCrown: 0.045, windBow: 0.072, rearBow: 0.062, wRoof: 0.62, wTuck: 0.93,
    charV: 0.72, charOut: 0.018, sill: 0.16,
    beltPts: [["tail", 0.97], [3.42, 0.98], [2.40, 0.96], [1.30, 0.93], [0.54, 0.91], [-0.25, 0.83], ["nose", 0.66]],
    lowPts: [["tail", 0.22], [3.35, 0.17], [2.50, 0.16], [0.0, 0.16], [-0.58, 0.17], ["nose", 0.19]],
    hoodPts: [[0.54, 0.95], [0.08, 0.90], [-0.45, 0.82], [-0.78, 0.75], ["nose", 0.69]],
    deckPts: [["tail", 0.98], [3.68, 1.00], [3.42, 1.01]],
    roofPts: [[2.40, 1.36], [2.04, 1.41], [1.72, 1.44], [1.34, 1.385]],
    widthPts: [["tail", 0.885], [3.35, 0.925], [2.84, 0.93], [1.40, 0.922], [0.0, 0.93], ["nose", 0.89]],
    rails: false, spoiler: false, taxi: true, mirrorBack: 0.72, handlesBack: [1.32, 2.26],
  }),
];

// ── 매끈한 곡면 승용차 생성기 ────────────────────────────────

function buildSmoothCar(buf, s, level) {
  const zMid = (s.wf + s.wr) * 0.5;
  const zEndR = s.zTail + s.rR, zEndF = s.zNose - s.rF;
  const wEndR = s.wBody(zEndR), wEndF = s.wBody(zEndF);

  // 평면도 외곽선: s in [0, 1] (뒷중앙 0 -> 뒷모서리 0.14 -> 옆면 -> 앞모서리 0.86 -> 앞중앙 1)
  const sA = 0.14, sB = 0.86;
  const planAt = (u) => {
    if (u <= sA) {
      const t = clamp(u / sA, 0, 1);
      const ang = t * PI * 0.5;
      const x = wEndR * Math.pow(Math.sin(ang), 2 / s.pR);
      const z = zEndR - s.rR * Math.pow(Math.cos(ang), 2 / s.pR);
      return { x, z, endR: 1 - t, endF: 0 };
    }
    if (u >= sB) {
      const t = clamp((u - sB) / (1 - sB), 0, 1);
      const ang = t * PI * 0.5;
      const x = wEndF * Math.pow(Math.cos(ang), 2 / s.pF);
      const z = zEndF + s.rF * Math.pow(Math.sin(ang), 2 / s.pF);
      return { x, z, endR: 0, endF: t };
    }
    const t = (u - sA) / (sB - sA);
    const z = mix(zEndR, zEndF, t);
    return { x: s.wBody(z), z, endR: 0, endF: 0 };
  };

  // 임의의 z에 대응하는 평면도 폭 (보닛/트렁크 가장자리와 100% 일치!)
  const planWidthAtZ = (z) => {
    if (z >= zEndF) {
      const q = clamp((z - zEndF) / s.rF, 0, 1);
      const sVal = Math.pow(q, s.pF * 0.5);
      const cVal = Math.sqrt(Math.max(0, 1 - sVal * sVal));
      return wEndF * Math.pow(cVal, 2 / s.pF);
    }
    if (z <= zEndR) {
      const q = clamp((zEndR - z) / s.rR, 0, 1);
      const cVal = Math.pow(q, s.pR * 0.5);
      const sVal = Math.sqrt(Math.max(0, 1 - cVal * cVal));
      return wEndR * Math.pow(sVal, 2 / s.pR);
    }
    return s.wBody(z);
  };

  // 하부 랩어라운드 차체 곡면 함수 P(u, v), v in [0, 1] (스커트 0 -> 캐릭터라인 charV -> 벨트라인 1)
  const evalLower = (u, v) => {
    const pl = planAt(u);
    const z = pl.z;
    const y0 = s.yLow(z), y1 = s.yBelt(z);
    const y = mix(y0, y1, v);
    const isEnd = Math.max(pl.endF, pl.endR);

    // 옆면 단면 곡선: 아래쪽은 살짝 안쪽으로 말리고, 중간이 볼록하며, 캐릭터라인(charV)에서 미세하게 꺾여 벨트라인으로 좁아짐
    let radS;
    if (v <= s.charV) {
      const q = v / s.charV;
      // 아래 턱 + 볼록한 도어 면 + 어깨선
      radS = s.wTuck + (1.0 - s.wTuck) * smooth(0.0, 0.45, q) + s.charOut * Math.sin(q * PI) + 0.012 * q * q;
    } else {
      const q = (v - s.charV) / (1.0 - s.charV);
      radS = 1.012 - 0.048 * Math.pow(q, 1.35);
    }
    // 앞/뒤 범퍼의 세로 프로파일: 아래 턱이 안으로 감기고 범퍼 허리가 도톰하며 상단이 보닛으로 말림
    const endBulge = (Math.sin(v * PI) * 0.052 - smooth(0.76, 1.0, v) * 0.068 - (1 - smooth(0.0, 0.28, v)) * 0.055);
    const rad = mix(radS, 0.964 + (radS - 0.964) * 0.35, isEnd * isEnd);
    const zOff = (pl.endF - pl.endR) * endBulge;
    return [pl.x * rad, y, z + zOff];
  };

  // u 분할: 앞/뒤 둥근 모서리 + 옆면(zMid에서 정확히 끊어 aWheel 보간 오차 0!)
  const uMid = sA + ((zMid - zEndR) / (zEndF - zEndR)) * (sB - sA);
  const mkUs = () => {
    const nEnd = level === 0 ? 8 : level === 1 ? 3 : 2;
    const nSideH = level === 0 ? 16 : level === 1 ? 6 : 3;
    const arr = [];
    for (let i = 0; i < nEnd; i++) arr.push((i / nEnd) * sA);
    for (let i = 0; i <= nSideH; i++) arr.push(mix(sA, uMid, i / nSideH));
    // zMid에서 같은 위치에 점 둘을 두어 앞/뒤 바퀴 중심(aWheel)이 문 가운데서 섞이지 않게 한다
    arr.push(uMid);
    for (let i = 1; i <= nSideH; i++) arr.push(mix(uMid, sB, i / nSideH));
    for (let i = 1; i <= nEnd; i++) arr.push(mix(sB, 1.0, i / nEnd));
    return arr;
  };
  const us = mkUs();
  const midIdx = us.indexOf(uMid);

  // v 분할: 캐릭터라인(charV)에서 점 둘로 나누어 선명한 어깨 굴곡 표현
  const vs = level === 0
    ? [0.0, 0.09, 0.20, 0.35, 0.52, 0.64, s.charV, s.charV, 0.84, 0.94, 1.0]
    : level === 1
      ? [0.0, 0.24, 0.52, s.charV, 0.86, 1.0]
      : [0.0, 0.55, 1.0];
  const charIdx = level === 0 ? vs.indexOf(s.charV) : -1;

  buf.gridSym(us, vs, evalLower, 0, {
    flip: false,
    du: 0.002,
    dv: 0.004,
    vSplit: charIdx >= 0 ? (j, v, dir) => (j === charIdx && dir > 0) || (j === charIdx + 1 && dir < 0) : null,
    wheelFn: (u, v, p, i) => (i <= midIdx ? [s.wr, s.wrad, s.wrad] : [s.wf, s.wrad, s.wrad]),
    shadeFn: (u, v) => 0.72 + 0.28 * smooth(0.0, 0.78, v),
  });

  // 2. 보닛 상면 곡면 (하부 차체 v=1 가장자리와 정확히 같은 점으로 이어 틈새 0!)
  const uWf = sA + ((s.zWf - zEndR) / (zEndF - zEndR)) * (sB - sA);
  const nHoodU = level === 0 ? 14 : level === 1 ? 6 : 3;
  const nHoodT = level === 0 ? 5 : level === 1 ? 3 : 2;
  const hoodUs = Array.from({ length: nHoodU + 1 }, (_, i) => mix(uWf, 1.0, i / nHoodU));
  const hoodVs = Array.from({ length: nHoodT + 1 }, (_, j) => j / nHoodT);
  const evalHood = (u, t) => {
    const edge = evalLower(u, 1.0);
    const x = edge[0] * (1 - t);
    const zCenter = u >= sB ? mix(edge[2], evalLower(1.0, 1.0)[2], 0.12 * t) : edge[2];
    const yMid = s.yHood(zCenter);
    const tipFade = 1 - smooth(0.92, 1.0, u);
    const dome = level === 0 ? 0.008 * Math.exp(-Math.pow((t - 0.36) / 0.14, 2)) * tipFade * smooth(uWf, uWf + 0.06, u) : 0;
    const y = mix(edge[1], Math.max(edge[1], yMid), (1 - Math.pow(1 - t, 1.9)) * tipFade) + dome;
    const z = mix(edge[2], zCenter, t * t);
    return [x, y, z];
  };
  buf.gridSym(hoodUs, hoodVs, evalHood, 0, {
    flip: false,
    du: 0.002,
    dv: 0.008,
    shadeFn: (u, t) => 0.94 + 0.06 * t,
  });

  // 3. 트렁크/테일게이트 상면 (하부 차체 v=1 가장자리와 정확히 같은 점으로 이어 틈새 0!)
  const uWr = sA + ((Math.max(s.zWr, zEndR) - zEndR) / (zEndF - zEndR)) * (sB - sA);
  const nDeckU = level === 0 ? 8 : level === 1 ? 4 : 2;
  const nDeckT = level === 0 ? 4 : level === 1 ? 2 : 1;
  const deckUs = Array.from({ length: nDeckU + 1 }, (_, i) => mix(0.0, uWr, i / nDeckU));
  const deckVs = Array.from({ length: nDeckT + 1 }, (_, j) => j / nDeckT);
  const evalDeck = (u, t) => {
    const edge = evalLower(u, 1.0);
    const x = edge[0] * (1 - t);
    const zCenter = u <= sA ? mix(edge[2], evalLower(0.0, 1.0)[2], 0.10 * t) : edge[2];
    const yMid = s.yDeck(zCenter);
    const tipFade = smooth(0.0, 0.08, u);
    const y = mix(edge[1], Math.max(edge[1], yMid), (1 - Math.pow(1 - t, 1.8)) * tipFade);
    const z = mix(edge[2], zCenter, t * t);
    return [x, y, z];
  };
  buf.gridSym(deckUs, deckVs, evalDeck, 0, {
    flip: false,
    du: 0.002,
    dv: 0.01,
    shadeFn: (u, t) => 0.92 + 0.08 * t,
  });

  // 4. 캐빈 온실 (옆유리 + A/B/C필러 + 휜 앞/뒷유리 + 솟은 지붕 하나의 매끈한 곡면!)
  const evalCabin = (u, t) => {
    const z = mix(s.zWr, s.zWf, u);
    const wBelt = s.wBody(z) * 0.964;
    const yBelt = s.yBelt(z);

    // 지붕 모서리 높이와 폭 (뒷유리 -> 지붕 -> 앞유리 부드럽게 이어짐)
    let yRail, wRail, bow = 0;
    if (z > s.zRf) {
      const f = clamp((z - s.zRf) / (s.zWf - s.zRf), 0, 1);
      const arc = Math.sin(f * PI);
      yRail = mix(s.yRoof(s.zRf), yBelt + 0.004, Math.pow(f, 1.04)) + 0.022 * arc;
      wRail = mix(s.wRoof, wBelt * 0.96, smooth(0.0, 1.0, f));
      bow = s.windBow * Math.pow(arc, 0.78);
    } else if (z < s.zRr) {
      const r = clamp((s.zRr - z) / (s.zRr - s.zWr), 0, 1);
      const arc = Math.sin(r * PI);
      yRail = mix(s.yRoof(s.zRr), yBelt + 0.004, Math.pow(r, 1.06)) + 0.012 * arc;
      wRail = mix(s.wRoof, wBelt * 0.96, smooth(0.0, 1.0, r));
      bow = -s.rearBow * Math.pow(arc, 0.85);
    } else {
      const m = clamp((z - s.zRr) / (s.zRf - s.zRr), 0, 1);
      yRail = s.yRoof(z);
      wRail = s.wRoof * (1 + 0.024 * Math.sin(m * PI));
    }

    // 단면 t in [0, 1]: 0..tRail은 휜 옆유리(텀블홈), tRail..1은 둥근 지붕 모서리 + 솟은 지붕/앞뒤유리
    const tRail = 0.56;
    const endFade = smooth(0.0, 0.12, Math.min(u, 1 - u));
    const yRailSide = yRail - s.roofCrown * endFade;
    if (t <= tRail) {
      const q = t / tRail;
      const h = Math.max(0.004, yRailSide - yBelt);
      const bulge = 0.024 * Math.sin(q * PI) * endFade;
      const x = mix(wBelt, wRail, Math.pow(q, 0.92)) + bulge;
      const y = yBelt + h * q;
      const zOut = z + bow * Math.pow(q, 1.5) * 0.22;
      return [x, y, zOut];
    } else {
      const q = (t - tRail) / (1 - tRail);
      const x = wRail * (1 - q);
      const crownArc = Math.sin(q * PI * 0.5);
      const y = mix(yRailSide, yRail + 0.006, Math.pow(crownArc, 0.88));
      const zOut = z + bow * Math.pow(crownArc, 0.85);
      return [x, y, zOut];
    }
  };

  // 캐빈 u 분할: zRr과 zRf 근처에 점을 모아 지붕-앞유리/뒷유리 전환이 매끈
  const uRr = (s.zRr - s.zWr) / (s.zWf - s.zWr);
  const uRf = (s.zRf - s.zWr) / (s.zWf - s.zWr);
  const cabUs = level === 0
    ? [
      0, uRr * 0.25, uRr * 0.55, uRr * 0.82, uRr,
      mix(uRr, uRf, 0.12), mix(uRr, uRf, 0.28), mix(uRr, uRf, 0.45), mix(uRr, uRf, 0.62), mix(uRr, uRf, 0.78), mix(uRr, uRf, 0.90), uRf,
      mix(uRf, 1, 0.18), mix(uRf, 1, 0.42), mix(uRf, 1, 0.68), mix(uRf, 1, 0.88), 1,
    ]
    : level === 1
      ? [0, uRr * 0.5, uRr, mix(uRr, uRf, 0.35), mix(uRr, uRf, 0.68), uRf, mix(uRf, 1, 0.5), 1]
      : [0, uRr, uRf, 1];
  const cabVs = level === 0
    ? [0.0, 0.16, 0.34, 0.50, 0.56, 0.63, 0.75, 0.88, 1.0]
    : level === 1
      ? [0.0, 0.30, 0.56, 0.78, 1.0]
      : [0.0, 0.56, 1.0];

  buf.gridSym(cabUs, cabVs, evalCabin, 0, {
    flip: false,
    du: 0.004,
    dv: 0.006,
    shadeFn: (u, t) => 0.88 + 0.12 * t,
  });

  // 5. 하부 언더바디 바닥판 & 휠하우스 안벽
  buf.panel(
    [-s.hx * 0.78, s.sill - 0.012, s.zNose - 0.28],
    [s.hx * 0.78, s.sill - 0.012, s.zNose - 0.28],
    [s.hx * 0.78, s.sill - 0.012, s.zTail + 0.28],
    [-s.hx * 0.78, s.sill - 0.012, s.zTail + 0.28],
    4, 0.08
  );
  addWheelWells(buf, [[s.wf, s.wrad, s.wwid], [s.wr, s.wrad, s.wwid]], s.hx, s.sill, level, s.wx);

  // 6. 입체 부속: 투톤 사이드미러, 손잡이, 와이퍼, 샤크핀, 루프레일, 스포일러, 택시 표시등
  if (level < 2) {
    const mz = s.wf - s.mirrorBack;
    const mx0 = s.wBody(mz) * 0.96, my0 = s.yBelt(mz) + 0.005;
    for (const side of [-1, 1]) {
      // 도어 플래그형 검은 받침대
      buf.box(side * (mx0 + 0.042), my0 + 0.024, mz, 0.095, 0.024, 0.048, 4, 0.24);
      const cx = side * (mx0 + 0.125), cy = my0 + 0.066, cz = mz - 0.012;
      if (level === 0) {
        // 위쪽은 차체 칠, 아래쪽은 검은 플라스틱 투톤 미러 하우징 + 얇은 사이드 리피터
        buf.ellipsoid(cx, cy + 0.006, cz, 0.078, 0.042, 0.056, 10, 6, 0, 0.95);
        buf.ellipsoid(cx, cy - 0.012, cz, 0.072, 0.028, 0.050, 8, 5, 4, 0.24);
        buf.box(cx + side * 0.006, cy + 0.002, cz + 0.050, 0.068, 0.006, 0.010, 8, 0.85);
        buf.panel(
          [cx + side * 0.066, cy - 0.028, cz - 0.048], [cx - side * 0.056, cy - 0.030, cz - 0.048],
          [cx - side * 0.056, cy + 0.034, cz - 0.048], [cx + side * 0.066, cy + 0.032, cz - 0.048],
          1, 0.85, null, side < 0
        );
      } else {
        buf.box(cx, cy, cz, 0.14, 0.082, 0.078, 0, 0.94);
      }
    }
  }

  if (level === 0) {
    // 문 손잡이 (그랜저는 매립형 얇게, 나머지는 입체 그립형)
    const flush = s.kind === 0;
    for (const back of s.handlesBack) {
      const hz = s.wf - back;
      const hx = s.wBody(hz) * 1.008;
      const hy = s.yBelt(hz) - (s.kind === 1 || s.kind === 2 ? 0.12 : 0.10);
      for (const side of [-1, 1]) {
        buf.box(side * (hx + (flush ? 0.004 : 0.012)), hy, hz, flush ? 0.010 : 0.024, 0.024, 0.15, flush ? 0 : 0, 0.94);
      }
    }
    // 앞유리 아래 와이퍼
    const yW = s.yHood(s.zWf);
    buf.tube([[0.04, yW + 0.018, s.zWf + 0.01], [0.54, yW + 0.068, s.zWf - 0.075]], [0.009, 0.007], 5, 4, { shade: 0.20 });
    buf.tube([[-0.52, yW + 0.018, s.zWf + 0.01], [-0.03, yW + 0.064, s.zWf - 0.070]], [0.009, 0.007], 5, 4, { shade: 0.20 });

    // 샤크핀 안테나
    const za = s.zRr + 0.22, ya = s.yRoof(za);
    buf.loft([
      [[-0.018, ya - 0.006, za - 0.09], [0.018, ya - 0.006, za - 0.09], [0.012, ya - 0.006, za + 0.09], [-0.012, ya - 0.006, za + 0.09]],
      [[-0.005, ya + 0.060, za - 0.08], [0.005, ya + 0.060, za - 0.08], [0.004, ya + 0.010, za + 0.07], [-0.004, ya + 0.010, za + 0.07]],
    ], 4, { shade: 0.24, close: true });

    // SUV·미니밴 루프레일 (양끝이 지붕에 매끈하게 안착) & 리어 스포일러
    if (s.rails) {
      const z0 = s.zRr + 0.14, z1 = s.zRf - 0.10;
      for (const side of [-1, 1]) {
        const pts = [
          [side * (s.wRoof - 0.036), s.yRoof(z0) - s.roofCrown + 0.004, z0],
          [side * (s.wRoof - 0.038), s.yRoof(mix(z0, z1, 0.12)) - s.roofCrown + 0.040, mix(z0, z1, 0.12)],
          [side * (s.wRoof - 0.038), s.yRoof(mix(z0, z1, 0.50)) - s.roofCrown + 0.044, mix(z0, z1, 0.50)],
          [side * (s.wRoof - 0.038), s.yRoof(mix(z0, z1, 0.88)) - s.roofCrown + 0.040, mix(z0, z1, 0.88)],
          [side * (s.wRoof - 0.036), s.yRoof(z1) - s.roofCrown + 0.004, z1],
        ];
        buf.tube(pts, [0.014, 0.017, 0.018, 0.017, 0.014], 6, 5, { shade: 0.86 });
      }
    }
    if (s.spoiler) {
      const ys = s.yRoof(s.zRr);
      buf.box(0, ys - 0.012, s.zRr - 0.075, s.wRoof * 1.92, 0.046, 0.16, 0, 0.92);
    }
  }

  // 택시 지붕 표시등 (aPart = 12)
  if (s.taxi) {
    const zt = s.zPeak + 0.12, yt = s.yRoof(zt);
    if (level < 2) buf.box(0, yt + 0.014, zt, 0.44, 0.030, 0.20, 4, 0.22);
    buf.loft([
      [[-0.20, yt + 0.024, zt - 0.085], [0.20, yt + 0.024, zt - 0.085], [0.20, yt + 0.024, zt + 0.085], [-0.20, yt + 0.024, zt + 0.085]],
      [[-0.145, yt + 0.162, zt - 0.055], [0.145, yt + 0.162, zt - 0.055], [0.145, yt + 0.162, zt + 0.055], [-0.145, yt + 0.162, zt + 0.055]],
    ], 12, { shade: 0.96, close: true, flip: true });
    buf.panel([-0.145, yt + 0.162, zt + 0.055], [0.145, yt + 0.162, zt + 0.055], [0.145, yt + 0.162, zt - 0.055], [-0.145, yt + 0.162, zt - 0.055], 12, 0.98);
  }

  // 바퀴 4개 (바깥면이 차체 옆면보다 0.02m 안쪽)
  const rimR = s.kind === 3 ? 0.62 : s.kind === 0 ? 0.70 : 0.67;
  for (const [wx, wz] of [[-s.wx, s.wf], [s.wx, s.wf], [-s.wx, s.wr], [s.wx, s.wr]]) {
    addWheel(buf, wx, wz, s.wrad, s.wwid, level, { rimRatio: rimR, dish: 0.048 });
  }
}

// ── 5: 포터2 냉동탑차 (5.20 x 1.74/1.78 x 2.60) ──────────────

function buildTruck(buf, level) {
  // 축거 2.64, 앞 1.13 -> wf = 2.60 - 1.13 = 1.47, wr = -1.17
  const wf = 1.47, wr = -1.17, rF = 0.33, rR = 0.27;
  const hxCab = 0.87, hxBox = 0.89;
  const zCabBack = 0.96, zCabFront = 2.60, rCorner = 0.30;

  // 캡 매끈한 랩어라운드 (연속 zP 기반 기울기로 지붕 앞턱이 매끈하게 이어짐)
  const evalCab = (u, v) => {
    const uTurn = 0.72;
    let xP, zP;
    if (u <= uTurn) {
      xP = hxCab;
      zP = mix(zCabBack, zCabFront - rCorner, u / uTurn);
    } else {
      const t = (u - uTurn) / (1 - uTurn);
      const ang = t * PI * 0.5;
      xP = hxCab * Math.pow(Math.cos(ang), 0.70);
      zP = (zCabFront - rCorner) + rCorner * Math.pow(Math.sin(ang), 0.70);
    }
    const frontFactor = smooth(1.92, zCabFront, zP);
    let y, xS = 1.0, zOff = 0;
    if (v <= 0.52) {
      const q = v / 0.52;
      y = mix(0.30, 1.16, q);
      xS = 0.95 + 0.055 * Math.sin(q * PI * 0.85);
      zOff = frontFactor * (0.025 * Math.sin(q * PI) - 0.025 * Math.pow(q, 2.2));
    } else if (v <= 0.90) {
      const q = (v - 0.52) / 0.38;
      y = mix(1.16, 1.92, q);
      xS = mix(0.99, 0.89, Math.pow(q, 1.12));
      zOff = frontFactor * (-0.025 - 0.25 * Math.pow(q, 1.10) + 0.028 * Math.sin(q * PI));
    } else {
      const q = (v - 0.90) / 0.10;
      y = mix(1.92, 1.97, Math.sin(q * PI * 0.5));
      xS = mix(0.89, 0.0, q);
      zOff = frontFactor * (-0.275 - 0.04 * q);
    }
    return [xP * xS, y, zP + zOff];
  };

  const cabUs = level === 0
    ? [0, 0.08, 0.16, 0.26, 0.36, 0.46, 0.56, 0.64, 0.72, 0.76, 0.80, 0.84, 0.88, 0.92, 0.96, 1.0]
    : level === 1
      ? [0, 0.20, 0.42, 0.62, 0.72, 0.82, 0.92, 1.0]
      : [0, 0.45, 0.72, 0.88, 1.0];
  const cabVs = level === 0
    ? [0, 0.14, 0.28, 0.42, 0.52, 0.64, 0.78, 0.88, 0.90, 0.95, 1.0]
    : level === 1
      ? [0, 0.28, 0.52, 0.74, 0.90, 1.0]
      : [0, 0.52, 0.90, 1.0];

  buf.gridSym(cabUs, cabVs, evalCab, 0, {
    flip: false,
    du: 0.004,
    dv: 0.005,
    wheelFn: () => [wf, rF, rF],
    shadeFn: (u, v) => 0.76 + 0.24 * smooth(0.0, 0.85, v),
  });
  // 캡 뒷벽 닫기
  buf.panel([hxCab * 0.96, 0.30, zCabBack], [-hxCab * 0.96, 0.30, zCabBack], [-hxCab * 0.89, 1.94, zCabBack], [hxCab * 0.89, 1.94, zCabBack], 0, 0.72);
  addWheelWells(buf, [[wf, rF, 0.21]], hxCab, 0.30, level, 0.74);

  // 캡 사이드미러, 와이퍼
  if (level < 2) {
    for (const side of [-1, 1]) {
      buf.box(side * 0.98, 1.46, 2.06, 0.11, 0.26, 0.05, 4, 0.26);
      buf.panel(
        [side * 1.03, 1.35, 2.032], [side * 0.93, 1.35, 2.032],
        [side * 0.93, 1.57, 2.032], [side * 1.03, 1.57, 2.032],
        1, 0.85, null, side < 0
      );
      if (level === 0) {
        buf.tube(
          [[side * 0.82, 1.66, 1.98], [side * 0.98, 1.66, 2.06], [side * 0.98, 1.28, 2.06], [side * 0.86, 1.24, 1.96]],
          [0.011, 0.011, 0.011, 0.011], 6, 4, { shade: 0.24 }
        );
      }
    }
    if (level === 0) {
      buf.tube([[0.06, 1.20, 2.53], [0.54, 1.32, 2.48]], [0.010, 0.008], 5, 4, { shade: 0.20 });
      buf.tube([[-0.52, 1.20, 2.53], [-0.04, 1.32, 2.48]], [0.010, 0.008], 5, 4, { shade: 0.20 });
    }
  }

  // 뒤 흰 냉동탑 (폭 1.78, 높이 2.60, 길이 3.50, z = -2.60..+0.90)
  if (level === 0) {
    buf.roundBox(0, 1.69, -0.85, hxBox * 2, 1.82, 3.50, 0.04, 2, 11, 0.96);
  } else {
    buf.box(0, 1.69, -0.85, hxBox * 2, 1.82, 3.50, 11, 0.96);
  }
  // 캡 위 유선형 냉동기 포드
  buf.loftSym([
    [[0.54, 2.02, 0.90, 0.90], [0.54, 2.50, 0.90, 0.97], [0, 2.54, 0.90, 1.0]],
    [[0.46, 2.05, 1.44, 0.90], [0.43, 2.42, 1.40, 0.96], [0, 2.46, 1.44, 0.99]],
  ], 11, { flip: false });
  buf.panel([-0.46, 2.05, 1.44], [0.46, 2.05, 1.44], [0.43, 2.42, 1.40], [-0.43, 2.42, 1.40], 11, 0.94);
  buf.panel([-0.34, 2.12, 1.448], [0.34, 2.12, 1.448], [0.32, 2.36, 1.416], [-0.32, 2.36, 1.416], 4, 0.22);

  // 알루미늄 테두리 몰딩, 뒷문 잠금봉, 하부 프레임, 측면 보호대, 후미등, 번호판
  if (level < 2) {
    for (const sx of [-1, 1]) {
      buf.box(sx * hxBox, 2.58, -0.85, 0.036, 0.036, 3.52, 5, 0.88);
      buf.box(sx * hxBox, 0.80, -0.85, 0.036, 0.036, 3.52, 5, 0.80);
      buf.box(sx * hxBox, 1.69, 0.90, 0.036, 1.82, 0.036, 5, 0.86);
      buf.box(sx * hxBox, 1.69, -2.60, 0.036, 1.82, 0.036, 5, 0.86);
      buf.box(sx * 0.82, 0.44, 0.04, 0.036, 0.11, 1.66, 5, 0.78);
    }
    if (level === 0) {
      for (const sx of [-0.18, 0.18]) buf.box(sx, 1.69, -2.615, 0.022, 1.66, 0.022, 5, 0.90);
      for (const sx of [-0.74, 0.74]) buf.box(sx, 2.51, -2.61, 0.11, 0.042, 0.02, 7, 0.90);
    }
  }
  buf.box(0, 0.58, -0.82, 1.24, 0.34, 3.30, 4, 0.20);
  buf.box(0, 0.46, -2.54, 1.68, 0.16, 0.14, 4, 0.24);
  buf.panelSym([0.74, 0.54, -2.615], [0.46, 0.54, -2.615], [0.46, 0.67, -2.615], [0.74, 0.67, -2.615], 7, 0.95, null, false);
  buf.panelSym([0.84, 0.54, -2.615], [0.74, 0.54, -2.615], [0.74, 0.67, -2.615], [0.84, 0.67, -2.615], 8, 0.95, null, false);
  buf.panel([0.24, 0.39, -2.618], [-0.24, 0.39, -2.618], [-0.24, 0.51, -2.618], [0.24, 0.51, -2.618], 9, 0.95);

  // 앞바퀴(0.33), 뒤 복륜(0.27)
  for (const [wx, wz, rad, ww] of [
    [-0.74, wf, rF, 0.21], [0.74, wf, rF, 0.21],
    [-0.72, wr, rR, 0.27], [0.72, wr, rR, 0.27],
  ]) addWheel(buf, wx, wz, rad, ww, level, { bus: true, dish: 0.042 });
}

// ── 6: 뉴 슈퍼 에어로시티 저상버스 (10.955 x 2.49 x 3.33) ────

function buildBus(buf, level) {
  // 축거 5.40, 앞 2.60 -> wf = 5.4775 - 2.60 = 2.8775, wr = -2.5225
  const L = 10.955, hz = L * 0.5, hx = 2.49 * 0.5;
  const wf = 2.8775, wr = -2.5225, wrad = 0.478, zMid = (wf + wr) * 0.5;
  const rF = 0.36, rR = 0.28, zEndF = hz - rF, zEndR = -hz + rR;

  // 버스 전체를 하나의 매끈한 둥근 곡면으로 뽑는다 (유리·문·등·번호판·휠아치는 셰이더 SDF & discard!)
  const sA = 0.10, sB = 0.90;
  const evalBus = (u, v) => {
    let xP, zP, fW = 0, rW = 0;
    if (u <= sA) {
      const t = clamp(u / sA, 0, 1);
      const ang = t * PI * 0.5;
      xP = hx * Math.pow(Math.sin(ang), 0.56);
      zP = zEndR - rR * Math.pow(Math.cos(ang), 0.56);
      rW = 1 - t;
    } else if (u >= sB) {
      const t = clamp((u - sB) / (1 - sB), 0, 1);
      const ang = t * PI * 0.5;
      xP = hx * Math.pow(Math.cos(ang), 0.58);
      zP = zEndF + rF * Math.pow(Math.sin(ang), 0.58);
      fW = t;
    } else {
      xP = hx;
      zP = mix(zEndR, zEndF, (u - sA) / (sB - sA));
    }
    // 세로 v in [0, 1]: 0(바닥 0.27) -> 0.32(창 아래 1.15) -> 0.80(창 위 2.66) -> 0.92(지붕 모서리 3.04) -> 1.0(지붕 중앙 3.10)
    let y, xS = 1.0, zOff = 0;
    if (v <= 0.32) {
      const q = v / 0.32;
      y = mix(0.27, 1.15, q);
      xS = 0.97 + 0.03 * smooth(0.0, 0.35, q);
      zOff = fW * (0.045 * Math.sin(q * PI) + 0.02) - rW * 0.015;
    } else if (v <= 0.82) {
      const q = (v - 0.32) / 0.50;
      y = mix(1.15, 2.74, q);
      xS = mix(1.0, 0.975, q * q);
      // 앞유리는 위로 살짝 뒤로 눕고 중앙이 살짝 볼록
      zOff = fW * (0.02 - 0.14 * Math.pow(q, 1.25) + 0.035 * Math.sin(q * PI)) - rW * (-0.04 * q);
    } else if (v <= 0.92) {
      const q = (v - 0.82) / 0.10;
      y = mix(2.74, 3.04, Math.sin(q * PI * 0.5));
      xS = mix(0.975, 0.88, q * q);
      zOff = fW * (-0.12 - 0.14 * q) + rW * (0.04 + 0.06 * q);
    } else {
      const q = (v - 0.92) / 0.08;
      y = mix(3.04, 3.10, Math.sin(q * PI * 0.5));
      xS = mix(0.88, 0.0, q);
      zOff = fW * (-0.26 - 0.04 * q) + rW * (0.10 + 0.02 * q);
    }
    return [xP * xS, y, zP + zOff];
  };

  const uMid = sA + ((zMid - zEndR) / (zEndF - zEndR)) * (sB - sA);
  const mkUs = () => {
    const nEnd = level === 0 ? 7 : level === 1 ? 4 : 2;
    const nSideH = level === 0 ? 15 : level === 1 ? 6 : 2;
    const arr = [];
    for (let i = 0; i < nEnd; i++) arr.push((i / nEnd) * sA);
    for (let i = 0; i <= nSideH; i++) arr.push(mix(sA, uMid, i / nSideH));
    arr.push(uMid);
    for (let i = 1; i <= nSideH; i++) arr.push(mix(uMid, sB, i / nSideH));
    for (let i = 1; i <= nEnd; i++) arr.push(mix(sB, 1.0, i / nEnd));
    return arr;
  };
  const busUs = mkUs();
  const midIdx = busUs.indexOf(uMid);
  const busVs = level === 0
    ? [0.0, 0.10, 0.22, 0.32, 0.48, 0.65, 0.82, 0.87, 0.92, 0.96, 1.0]
    : level === 1
      ? [0.0, 0.32, 0.62, 0.82, 0.92, 1.0]
      : [0.0, 0.32, 0.82, 1.0];

  buf.gridSym(busUs, busVs, evalBus, 0, {
    flip: false,
    du: 0.002,
    dv: 0.004,
    wheelFn: (u, v, p, i) => (i <= midIdx ? [wr, wrad, wrad] : [wf, wrad, wrad]),
    shadeFn: (u, v) => 0.78 + 0.22 * smooth(0.0, 0.85, v),
  });

  // 바닥판 + 휠하우스 안벽
  buf.panel([-1.15, 0.26, 5.1], [1.15, 0.26, 5.1], [1.15, 0.26, -5.1], [-1.15, 0.26, -5.1], 4, 0.10);
  addWheelWells(buf, [[wf, wrad, 0.30], [wr, wrad, 0.36]], hx, 0.27, level, 1.08);

  // 지붕 에어컨·CNG 유선형 덮개 (높이 3.33m까지)
  const podZ = level === 2 ? [-3.4, 3.2] : [-3.8, -3.1, 2.8, 3.6];
  buf.loftSym(podZ.map((z, i) => {
    const end = level < 2 && (i === 0 || i === podZ.length - 1);
    const pw = end ? 0.66 : 0.86, ph = end ? 3.16 : 3.33;
    return [[pw, 3.06, z, 0.86], [pw * 0.88, ph - 0.03, z, 0.96], [0, ph, z, 1.0]];
  }), 11, { flip: false });

  // 앞유리 상단 LED 노선번호판 (aPart = 14, 곡면에 살짝 안쪽/밀착)
  const ledSeg = level === 0 ? 4 : 2;
  const r0 = [], r1 = [];
  for (let i = 0; i <= ledSeg; i++) {
    const x = mix(-0.88, 0.88, i / ledSeg);
    const zCurve = hz - 0.08 + 0.025 * (1 - (x / 0.88) * (x / 0.88));
    r0.push([x, 2.44, zCurve + 0.015, 1.0]);
    r1.push([x, 2.70, zCurve - 0.025, 1.0]);
  }
  buf.loft([r0, r1], 14, { flip: false });
  if (level < 2) {
    buf.panel([-hx - 0.008, 2.38, 2.72], [-hx - 0.008, 2.38, 3.64], [-hx - 0.008, 2.58, 3.64], [-hx - 0.008, 2.58, 2.72], 14, 0.96);
    buf.panel([0.46, 2.46, -hz - 0.012], [-0.46, 2.46, -hz - 0.012], [-0.46, 2.68, -hz - 0.012], [0.46, 2.68, -hz - 0.012], 14, 0.96);
  }

  // 사이드미러 & 대형 와이퍼
  if (level < 2) {
    for (const side of [-1, 1]) {
      buf.tube([[side * 1.16, 2.50, 5.10], [side * 1.38, 2.46, 5.52], [side * 1.38, 2.22, 5.54]], [0.020, 0.020, 0.018], 6, 4, { shade: 0.26 });
      buf.box(side * 1.38, 2.10, 5.54, 0.13, 0.34, 0.075, 4, 0.30);
    }
    if (level === 0) {
      buf.tube([[0.10, 1.16, hz + 0.048], [0.76, 1.88, hz - 0.028]], [0.015, 0.012], 5, 4, { shade: 0.20 });
      buf.tube([[-0.10, 1.16, hz + 0.048], [-0.76, 1.88, hz - 0.028]], [0.015, 0.012], 5, 4, { shade: 0.20 });
    }
  }

  // 바퀴 4개
  for (const [wx, wz, ww] of [
    [-1.08, wf, 0.29], [1.08, wf, 0.29],
    [-1.06, wr, 0.35], [1.06, wr, 0.35],
  ]) addWheel(buf, wx, wz, wrad, ww, level, { bus: true, dish: 0.070 });
}

// ── 7: 배달 스쿠터 (PCX 1.94 x 0.74 x 1.11) + 매끈한 라이더 ──

function buildMoto(buf, level) {
  const rW = 0.25;
  const segBody = level === 0 ? 16 : level === 1 ? 8 : 5;
  const segLimb = level === 0 ? 16 : level === 1 ? 6 : 5;

  // 바퀴 (r = 0.25, 앞 0.66, 뒤 -0.65)
  addWheel(buf, 0, 0.66, rW, 0.105, level, { rimRatio: 0.64, dish: 0.022, moto: true });
  addWheel(buf, 0, -0.65, rW, 0.125, level, { rimRatio: 0.64, dish: 0.022, moto: true });

  // PCX 매끈한 전면 카울 (너무 뾰족하지 않게 PCX 특유의 도톰하고 유선형인 전면부)
  const cowlZ = level === 2 ? [0.34, 0.93] : [0.32, 0.48, 0.66, 0.80, 0.90, 0.96];
  buf.loftSym(cowlZ.map((z) => {
    const t = clamp((z - 0.32) / 0.64, 0, 1);
    const w = mix(0.25, 0.105, Math.pow(t, 1.45));
    const y0 = mix(0.28, 0.56, Math.pow(t, 0.85));
    const y1 = mix(0.92, 0.76, Math.pow(t, 1.35));
    return level === 2
      ? [[w, y0, z, 0.80], [0, y1, z, 0.96]]
      : [
        [w * 0.62, y0, z, 0.72],
        [w * 0.98, mix(y0, y1, 0.36), z, 0.88],
        [w * 0.95, mix(y0, y1, 0.74), z, 0.95],
        [0, y1, z, 0.99],
      ];
  }), 0, { flip: false });
  // 전면 노즈 닫기
  buf.loftSym([
    [[0, 0.56, 0.975, 0.84], [0.105, 0.56, 0.955, 0.82]],
    [[0, 0.76, 0.965, 0.96], [0.105, 0.75, 0.945, 0.94]],
  ], 0, { flip: false });

  // 앞 둥근 흙받이 (프론트 펜더)
  if (level < 2) {
    const fSeg = level === 0 ? 8 : 4;
    const fRings = [];
    for (let i = 0; i <= fSeg; i++) {
      const a = mix(-0.65, 0.95, i / fSeg);
      const rF = rW + 0.032;
      const z = 0.66 + Math.sin(a) * rF, y = rW + Math.cos(a) * rF;
      fRings.push([[0.072, y - 0.025, z, 0.82], [0.048, y - 0.005, z, 0.92], [0, y, z, 0.98]]);
    }
    buf.loftSym(fRings, 0, { flip: false });
  }

  // PCX 흐르는 측면/후면 카울
  const sideZ = level === 2 ? [-0.76, 0.34] : [-0.78, -0.52, -0.22, 0.08, 0.34];
  buf.loftSym(sideZ.map((z) => {
    const t = clamp((z + 0.78) / 1.12, 0, 1);
    const w = mix(0.13, 0.24, Math.sin(t * PI * 0.82));
    const y0 = mix(0.48, 0.24, t);
    const y1 = mix(0.75, 0.54, t);
    return level === 2
      ? [[w, y0, z, 0.78], [w * 0.8, y1, z, 0.92]]
      : [[w * 0.65, y0, z, 0.70], [w, mix(y0, y1, 0.48), z, 0.90], [w * 0.86, mix(y0, y1, 0.82), z, 0.95], [w * 0.60, y1, z, 0.92]];
  }), 0, { flip: false });

  // 둥근 모서리 스모크 방풍막 (윈드스크린)
  const wSeg = level === 0 ? 6 : level === 1 ? 3 : 1;
  const wRings = [];
  for (let i = 0; i <= wSeg; i++) {
    const t = i / wSeg;
    const w = mix(0.16, 0.10, t * t) * Math.sqrt(Math.max(0.08, 1 - Math.pow(t * 0.85, 4)));
    const y = mix(0.84, 1.14, t);
    const z = mix(0.76, 0.50, t);
    wRings.push(level === 2 ? [[w, y, z - 0.02, 0.85], [0, y + 0.01, z + 0.015, 0.95]]
      : [[w, y, z - 0.03, 0.82], [w * 0.55, y + 0.005, z, 0.92], [0, y + 0.01, z + 0.018, 0.96]]);
  }
  buf.loftSym(wRings, 1, { flip: false });

  // 발판, 중앙 터널, 단차 안장
  buf.box(0, 0.26, 0.02, 0.42, 0.06, 0.72, 4, 0.24);
  if (level < 2) buf.box(0, 0.40, 0.06, 0.16, 0.22, 0.58, 4, 0.28);
  if (level === 2) {
    buf.box(0, 0.72, -0.18, 0.30, 0.10, 0.52, 10, 0.32);
  } else {
    buf.loftSym([-0.46, -0.18, 0.10].map((z) => {
      const w = z < -0.15 ? 0.175 : 0.155, y = z < -0.15 ? 0.76 : 0.71;
      return [[w, y - 0.06, z, 0.26], [w * 0.86, y, z, 0.34], [0, y + 0.02, z, 0.38]];
    }), 10, { flip: false });
  }

  // 앞 포크, 핸들, 머플러, 미러
  if (level < 2) {
    const tS = level === 0 ? 8 : 5;
    for (const sx of [-0.088, 0.088]) buf.tube([[sx, rW, 0.66], [sx, 0.80, 0.46]], [0.019, 0.021], tS, 5, { shade: 0.86 });
    buf.tube([[-0.35, 0.96, 0.34], [-0.14, 0.99, 0.42], [0.14, 0.99, 0.42], [0.35, 0.96, 0.34]], [0.018, 0.015, 0.015, 0.018], tS, 4, { shade: 0.22 });
    buf.tube([[-0.14, 0.26, -0.16], [-0.18, 0.36, -0.72]], [0.034, 0.048], tS, 4, { shade: 0.26 });
    buf.tube([[-0.18, 0.36, -0.72], [-0.18, 0.38, -0.80]], [0.045, 0.038], tS, 5, { shade: 0.88 });
    if (level === 0) {
      for (const sx of [-0.18, 0.18]) {
        buf.tube([[sx, 0.99, 0.41], [sx * 1.48, 1.14, 0.40]], [0.006, 0.006], 6, 4, { shade: 0.22 });
        buf.ellipsoid(sx * 1.56, 1.15, 0.39, 0.052, 0.034, 0.014, 8, 5, 4, 0.28);
      }
    }
  }

  // 전조등(V자 랩어라운드, 카울 바깥 1cm에 깔끔히 밀착), 후미등, 번호판
  buf.loftSym(level === 2
    ? [[[0, 0.58, 0.986, 0.94], [0.145, 0.67, 0.905, 0.88]], [[0, 0.72, 0.976, 0.98], [0.155, 0.76, 0.885, 0.90]]]
    : [
      [[0, 0.58, 0.986, 0.94], [0.095, 0.61, 0.964, 0.92], [0.155, 0.68, 0.905, 0.88]],
      [[0, 0.72, 0.976, 0.98], [0.102, 0.74, 0.952, 0.94], [0.165, 0.77, 0.885, 0.90]],
    ], 6, { flip: false });
  buf.panel([0.09, 0.62, -0.79], [-0.09, 0.62, -0.79], [-0.09, 0.71, -0.79], [0.09, 0.71, -0.79], 7, 0.95);
  buf.panel([0.092, 0.44, -0.83], [-0.092, 0.44, -0.83], [-0.092, 0.56, -0.83], [0.092, 0.56, -0.83], 9, 0.95);

  // 모서리가 둥근 배달통 (aPart = 11)
  if (level < 2) buf.box(0, 0.74, -0.68, 0.34, 0.036, 0.42, 4, 0.24);
  if (level === 0) {
    buf.roundBox(0, 0.99, -0.70, 0.52, 0.46, 0.52, 0.055, 3, 11, 0.94);
    buf.box(0, 1.16, -0.70, 0.525, 0.018, 0.525, 4, 0.24);
    buf.panel([0.19, 0.90, -0.964], [-0.19, 0.90, -0.964], [-0.19, 0.94, -0.964], [0.19, 0.94, -0.964], 5, 0.95);
  } else {
    buf.box(0, 0.99, -0.70, 0.52, 0.46, 0.52, 11, 0.94);
  }

  // 오토바이 탄 사람 (aPart = 13): 타원 단면 16칸 매끈한 관 + 모든 관절에 구!
  if (level === 2) {
    buf.box(0, 1.08, -0.10, 0.36, 0.52, 0.24, 13, 0.54);
    buf.box(0, 1.48, 0.03, 0.24, 0.25, 0.26, 13, 0.92);
    for (const side of [-1, 1]) {
      buf.box(side * 0.22, 1.04, 0.14, 0.095, 0.11, 0.34, 13, 0.52);
      buf.box(side * 0.17, 0.54, 0.12, 0.115, 0.42, 0.26, 13, 0.32);
    }
    return;
  }

  // 몸통 (골반 -> 허리 -> 가슴 -> 어깨 -> 목)
  buf.tube(
    [[0, 0.76, -0.18], [0, 0.96, -0.13], [0, 1.16, -0.06], [0, 1.29, -0.01], [0, 1.35, 0.01]],
    [[0.145, 0.105], [0.165, 0.115], [0.195, 0.125], [0.185, 0.11], [0.085, 0.075]],
    segBody, 13, { shade: 0.54 }
  );
  buf.tube([[0, 1.34, 0.01], [0, 1.42, 0.025]], [0.056, 0.052], level === 0 ? 10 : 6, 13, { shade: 0.72 });

  // 둥근 풀페이스 헬멧 + 휜 스모크 바이저
  const hSeg = level === 0 ? 16 : 8;
  buf.ellipsoid(0, 1.50, 0.045, 0.128, 0.138, 0.148, hSeg, level === 0 ? 10 : 5, 13, 0.92);
  const vRow = (yOff, radS) => {
    const pts = [];
    const vn = level === 0 ? 5 : 3;
    for (let i = 0; i <= vn; i++) {
      const a = (i / vn) * 1.15;
      pts.push([Math.sin(a) * 0.134 * radS, 1.50 + yOff, 0.045 + Math.cos(a) * 0.154 * radS, 0.92]);
    }
    return pts;
  };
  buf.loftSym([vRow(-0.044, 0.96), vRow(0.0, 1.02), vRow(0.046, 0.96)], 1, { flip: false });

  // 팔(둥근 곡선 7점 연속 타원관 + 관절구 자연스럽게 내장) & 다리(7점 연속 타원관 + 관절구)
  const jSeg = level === 0 ? 10 : 5, jV = level === 0 ? 5 : 3;
  for (const side of [-1, 1]) {
    const sh = [side * 0.175, 1.24, -0.02];
    const el = [side * 0.258, 1.055, 0.115];
    const wr = [side * 0.315, 0.97, 0.31];
    const armPts = [
      sh,
      [mix(sh[0], el[0], 0.45), mix(sh[1], el[1], 0.45), mix(sh[2], el[2], 0.45)],
      [mix(sh[0], el[0], 0.82), mix(sh[1], el[1], 0.82), mix(sh[2], el[2], 0.82)],
      el,
      [mix(el[0], wr[0], 0.22), mix(el[1], wr[1], 0.22), mix(el[2], wr[2], 0.22)],
      [mix(el[0], wr[0], 0.62), mix(el[1], wr[1], 0.62), mix(el[2], wr[2], 0.62)],
      wr,
    ];
    buf.tube(
      armPts,
      [[0.056, 0.052], [0.053, 0.049], [0.050, 0.046], [0.047, 0.044], [0.045, 0.042], [0.041, 0.038], [0.036, 0.034]],
      segLimb, 13, { shade: 0.53 }
    );
    if (level === 0) {
      buf.ellipsoid(sh[0], sh[1], sh[2], 0.050, 0.049, 0.048, jSeg, jV, 13, 0.53);
      buf.ellipsoid(el[0], el[1], el[2], 0.043, 0.042, 0.042, jSeg, jV, 13, 0.53);
    }
    buf.ellipsoid(side * 0.325, 0.965, 0.34, 0.040, 0.035, 0.046, jSeg, jV, 13, 0.12);

    const hip = [side * 0.12, 0.77, -0.14];
    const kn = [side * 0.205, 0.645, 0.165];
    const an = [side * 0.195, 0.34, 0.22];
    const legPts = [
      hip,
      [mix(hip[0], kn[0], 0.45), mix(hip[1], kn[1], 0.45), mix(hip[2], kn[2], 0.45)],
      [mix(hip[0], kn[0], 0.84), mix(hip[1], kn[1], 0.84), mix(hip[2], kn[2], 0.84)],
      kn,
      [mix(kn[0], an[0], 0.20), mix(kn[1], an[1], 0.20), mix(kn[2], an[2], 0.20)],
      [mix(kn[0], an[0], 0.62), mix(kn[1], an[1], 0.62), mix(kn[2], an[2], 0.62)],
      an,
    ];
    buf.tube(
      legPts,
      [[0.076, 0.068], [0.070, 0.064], [0.062, 0.058], [0.057, 0.054], [0.054, 0.050], [0.049, 0.046], [0.043, 0.041]],
      segLimb, 13, { shade: 0.32 }
    );
    if (level === 0) {
      buf.ellipsoid(hip[0], hip[1], hip[2], 0.068, 0.063, 0.064, jSeg, jV, 13, 0.32);
      buf.ellipsoid(kn[0], kn[1], kn[2], 0.052, 0.050, 0.051, jSeg, jV, 13, 0.32);
    }
    buf.ellipsoid(side * 0.195, 0.30, 0.27, 0.048, 0.040, 0.102, jSeg, jV, 13, 0.12);
  }
}

// ── 기하 내보내기 ───────────────────────────────────────────

// ── 8: 쐐기 모양 스포츠카 (4.78 x 2.03 x 1.16) ─────────────

// 앞에서 뒤로 이어지는 모서리 선 다섯. 점은 [왼쪽, 높이, 앞]이고 오른쪽은 거울이다
const EDGES = {
  spine: [[0, 0.50, 2.39], [0, 0.625, 1.95], [0, 0.72, 1.38], [0, 0.80, 0.80]], // 보닛 가운데
  hood: [[0.42, 0.50, 2.33], [0.47, 0.655, 1.93], [0.53, 0.757, 1.38], [0.62, 0.82, 0.72]], // 보닛의 꺾인 선
  shoulder: [[0.84, 0.50, 2.10], [0.91, 0.695, 1.86], [0.95, 0.81, 1.38], [0.925, 0.775, 0.72], [0.89, 0.80, 0], [0.925, 0.865, -0.62], [0.975, 0.915, -1.32], [0.90, 0.905, -2.25]],
  waist: [[0.88, 0.40, 2.08], [0.975, 0.52, 1.80], [1.0, 0.585, 1.38], [0.955, 0.50, 0.72], [0.935, 0.47, 0], [0.98, 0.55, -0.62], [1.015, 0.67, -1.32], [0.93, 0.66, -2.26]],
  sill: [[0.80, 0.17, 2.12], [0.95, 0.15, 1.80], [0.97, 0.15, 1.38], [0.94, 0.13, 0.72], [0.945, 0.13, 0], [0.975, 0.13, -0.62], [0.985, 0.16, -1.32], [0.86, 0.24, -2.16]],
};

function buildWedge(buf, level) {
  const { spine, hood, shoulder, waist, sill } = EDGES, front = [1.38, 0.345, 0.345], rear = [-1.32, 0.36, 0.36], fine = level === 0 ? 3 : 1;
  const between = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), on = ([a, b, c, d], s, t) => between(between(a, b, s), between(d, c, s), t);
  const outward = ([a, b, c, d]) => {
    const mid = a.map((v, i) => (v + b[i] + c[i] + d[i]) / 4), p = c.map((v, i) => v - a[i]), q = d.map((v, i) => v - b[i]);
    return (p[1] * q[2] - p[2] * q[1]) * mid[0] + (p[2] * q[0] - p[0] * q[2]) * (mid[1] - 0.42) + (p[0] * q[1] - p[1] * q[0]) * mid[2] * 0.35 > 0;
  };
  // over면 차 안쪽을 보게 감는다(낮은 자리의 윗면).
  // 두 모서리 선 사이를 좌우에 붙인다. 앞뒤로는 매끈하고, 선에서만 꺾인다. 가까이에서는 우그러질 수 있게 잘게 나눈다
  const strip = (a, b, part = 0, shade = 0.92, wheel = null, cells = fine, over = false) => {
    const at = (line, i) => { const k = Math.min(line.length - 2, Math.floor(i / cells)); return between(line[k], line[k + 1], i / cells - k); };
    const rings = Array.from({ length: cells + 1 }, (_, j) => Array.from({ length: (a.length - 1) * cells + 1 }, (_, i) => between(at(a, i), at(b, i), j / cells)));
    buf.loftSym(rings, part, { shade, wheel, flip: outward([a[0], a[1], b[1], b[0]]) === over });
  };
  const face = ([a, b, c, d], part, shade, wheel, cells, over) => strip([a, b], [d, c], part, shade, wheel, cells, over);
  const wedge = (a, b, c, part, shade, wheel) => face([a, b, c, between(c, a, 0.5)], part, shade, wheel);
  const rod = (points, r, part, shade) => { for (const s of [1, -1]) buf.tube(points.map(([x, y, z]) => [x * s, y, z]), points.map(() => r), 4, part, { shade }); };
  const glassLow = [hood[3], [0.745, 0.845, 0], [0.80, 0.885, -0.62]], brow = [0, 1.125, -0.03], crown = [0, 1.155, -0.50], roofA = [0.50, 1.085, -0.08], roofB = [0.50, 1.10, -0.50], spur = [0.60, 0.985, -1.45], ridge = [0, 0.995, -1.45], kickA = [0, 0.95, -2.16], kickB = [0.615, 0.935, -2.13], kickC = between(shoulder[6], shoulder[7], 0.84), lipA = [0, 0.985, -2.42], lipB = [0.62, 0.965, -2.36]; // kick에서 lip까지는 살짝 들린 꼬리

  strip(spine, hood, 0, 0.95);
  strip(hood, shoulder.slice(0, 4), 0, 0.93, front);
  for (const [from, to, wheel] of [[0, 3, front], [3, 4, null], [4, 7, rear]]) {
    strip(shoulder.slice(from, to + 1), waist.slice(from, to + 1), 0, 0.92, wheel);
    strip(waist.slice(from, to + 1), sill.slice(from, to + 1), 0, 0.82, wheel);
  }
  // 유리와 지붕, 엔진 덮개 양옆의 날개
  face([spine[3], hood[3], roofA, brow], 1, 0.9);
  wedge(glassLow[0], glassLow[1], roofA, 1, 0.9);
  face([glassLow[1], glassLow[2], roofB, roofA], 1, 0.9);
  strip(glassLow, shoulder.slice(3, 6), 0, 0.94);
  face([brow, roofA, roofB, crown], 0, 0.96);
  face([roofB, glassLow[2], shoulder[6], spur], 0, 0.94, rear);
  wedge(glassLow[2], shoulder[5], shoulder[6], 0, 0.93, rear);
  strip([spur, kickB, lipB], [shoulder[6], kickC, shoulder[7]], 0, 0.93, rear);
  face([crown, roofB, spur, ridge], 4, 0.3);
  face([ridge, spur, kickB, kickA], 0, 0.94);
  face([kickA, kickB, lipB, lipA], 0, 0.95);
  rod([hood[3], roofA, roofB], 0.017, 0, 0.9);
  // 앞: 코, 삼각형 흡기구, 아래 날
  const chinA = [0, 0.33, 2.37], chinB = [0.36, 0.34, 2.32], cheekA = [0.46, 0.42, 2.31], cheekB = [0.85, 0.41, 2.095];
  face([spine[0], hood[0], chinB, chinA], 0, 0.9);
  face([hood[0], shoulder[0], cheekB, cheekA], 0, 0.9);
  wedge(hood[0], cheekA, chinB, 0, 0.88);
  face([chinB, cheekA, [0.40, 0.21, 2.25], [0.40, 0.21, 2.29]], 0, 0.84);
  wedge(shoulder[0], waist[0], cheekB, 0, 0.88);
  face([cheekB, waist[0], sill[0], [0.83, 0.21, 2.07]], 0, 0.84);
  face([[0, 0.21, 2.34], [0.40, 0.21, 2.29], [0.44, 0.21, 2.33], [0, 0.21, 2.39]], 4, 0.7, null, 1, true);
  face([[0.40, 0.21, 2.25], [0.83, 0.21, 2.07], [0.87, 0.21, 2.11], [0.44, 0.21, 2.33]], 4, 0.7, null, 1, true);
  face([[0, 0.15, 2.38], [0.5, 0.15, 2.28], [0.5, 0.15, -2.05], [0, 0.15, -2.05]], 4, 0.2, null, 1); // 바닥
  face([cheekA, cheekB, [0.83, 0.21, 2.07], [0.40, 0.21, 2.25]], 4, 0.22);
  face([chinA, chinB, [0.40, 0.21, 2.29], [0, 0.21, 2.34]], 4, 0.3);
  face([[0, 0.21, 2.39], [0.44, 0.21, 2.33], [0.42, 0.15, 2.32], [0, 0.15, 2.38]], 4, 0.6);
  face([[0.44, 0.21, 2.33], [0.87, 0.21, 2.11], [0.82, 0.15, 2.12], [0.42, 0.15, 2.32]], 4, 0.6);
  // 뒤: 어두운 띠에 등, 범퍼, 아래로 말려 올라간 바닥
  const midA = [0, 0.67, -2.39], midB = [0.62, 0.67, -2.36], lowA = [0, 0.36, -2.36], lowB = [0.60, 0.36, -2.33], lowC = between(waist[7], sill[7], 0.57);
  const inner = [lipA, lipB, midB, midA], outer = [lipB, shoulder[7], waist[7], midB], lamp = (s, t) => { const [x, y, z] = s < 1 ? on(inner, s, t) : on(outer, s - 1, t); return [x, y, z - 0.008]; };
  face(inner, 4, 0.3);
  face(outer, 4, 0.3);
  face([midA, midB, lowB, lowA], 0, 0.86);
  face([midB, waist[7], lowC, lowB], 0, 0.86);
  face([lowA, lowB, [0.56, 0.2, -2.05], [0, 0.2, -2.05]], 4, 0.4);
  face([lowB, lowC, sill[7], [0.56, 0.2, -2.05]], 4, 0.4);
  // 등
  const lens = [hood[0], shoulder[0], shoulder[1], hood[1]], raise = ([x, y, z]) => [x + 0.002, y + 0.007, z + 0.003], eye = (s, t) => { const [x, y, z] = raise(on(lens, s, t)); return [x, y + 0.004, z]; };
  face([[0.3, 0.1], [0.95, 0.1], [0.98, 0.62], [0.52, 0.4]].map(([s, t]) => raise(on(lens, s, t))), 1, 0.3, null, 1);
  const beam = level === 2 ? 0.02 : 0.0095;
  rod([eye(0.36, 0.17), eye(0.66, 0.25), eye(0.93, 0.5)], beam, 6, 0.9);
  rod([lamp(0.6, 0.5), lamp(1.05, 0.5), lamp(1.92, 0.18)], beam * 1.2, 7, 0.9);
  if (level < 2) {
    rod([eye(0.66, 0.25), eye(0.9, 0.17)], beam, 6, 0.9);
    rod([lamp(1.05, 0.5), lamp(1.92, 0.74)], beam * 1.2, 7, 0.9);
    rod([lamp(1.2, 0.9), lamp(1.9, 0.92)], 0.009, 8, 0.8);
    rod([[0.875, 0.45, 2.085], [0.955, 0.50, 1.87]], 0.008, 8, 0.8);
  }
  buf.panel([0.24, 0.39, -2.385], [-0.24, 0.39, -2.385], [-0.24, 0.51, -2.392], [0.24, 0.51, -2.392], 9, 0.95);
  // 옆: 문 뒤의 흡기구와 아래 날
  const skin = (i, t) => { const k = Math.floor(i), pick = (line) => between(line[k], line[k + 1], i - k), [x, y, z] = t > 0 ? between(pick(waist), pick(shoulder), t) : between(pick(waist), pick(sill), -t); return [x + 0.009, y, z]; }; // 옆구리의 자리
  strip([skin(4.7, 0.62), skin(5, 0.74), skin(5.3, 0.84)], [skin(4.74, 0), skin(5, 0), skin(5.36, 0)], 4, 0.16, null, 1);
  strip([skin(4.74, 0), skin(5, 0), skin(5.36, 0)], [skin(4.9, -0.42), skin(5, -0.5), skin(5.26, -0.56)], 4, 0.16, null, 1);
  const blade = [[0.968, 0.205, 0.94], [0.992, 0.215, -0.87], [0.998, 0.12, -0.87], [0.975, 0.12, 0.94]], root = blade.map(([, y, z]) => [0.93, y + 0.012, z]);
  face(blade, 4, 0.6, null, 1);
  face([blade[0], blade[1], root[1], root[0]], 4, 0.7, null, 1, true);
  for (const [a, b] of [[0, 3], [1, 2]]) face([blade[a], blade[b], root[b], root[a]], 4, 0.5, null, 1);
  if (level < 2) for (const s of [1, -1]) { // 거울
    buf.tube([[s * 0.86, 0.79, 0.73], [s * 1.0, 0.9, 0.58]], [0.014, 0.011], 5, 4, { shade: 0.5 });
    if (level === 0) buf.roundBox(s * 1.045, 0.925, 0.565, 0.18, 0.085, 0.09, 0.028, 2, 0, 0.94); else buf.box(s * 1.045, 0.925, 0.565, 0.17, 0.08, 0.08, 0, 0.94);
    buf.panel([s * 1.045 + 0.074, 0.893, 0.518], [s * 1.045 - 0.074, 0.893, 0.518], [s * 1.045 - 0.074, 0.957, 0.518], [s * 1.045 + 0.074, 0.957, 0.518], 1, 0.85);
  }
  for (let i = 0; i < (level === 0 ? 6 : level === 1 ? 3 : 0); i++) { // 엔진 덮개의 살
    const t = (i + 0.6) / (level === 0 ? 6 : 3), y = mix(1.135, 1.0, t) + 0.012, z = mix(-0.56, -1.4, t), x = mix(0.44, 0.54, t);
    for (const s of [1, -1]) buf.panel([s * x, y - 0.03, z + 0.045], [0, y, z + 0.045], [0, y - 0.012, z - 0.06], [s * x, y - 0.042, z - 0.06], 4, 0.85, null, s < 0);
  }
  if (level === 0) {
    for (const s of [1, -1]) { buf.tube([[s * 0.1, 0.31, -2.1], [s * 0.1, 0.31, -2.4]], [0.058, 0.062], 12, 5, { shade: 0.6, capB: false }); buf.tube([[s * 0.1, 0.31, -2.36], [s * 0.1, 0.31, -2.394]], [0.055, 0.055], 12, 4, { shade: 0.05 }); }
    for (const x of [-0.5, -0.27, 0.27, 0.5]) buf.box(x, 0.25, -2.24, 0.014, 0.13, 0.26, 4, 0.5);
    buf.tube([[0.02, 0.832, 0.80], [0.52, 0.87, 0.67]], [0.008, 0.006], 5, 4, { shade: 0.2 });
  }
  // 바퀴집: 셰이더가 둥글게 오려 낸 구멍의 테두리에서 안쪽으로 이어진다
  const side = (z, y) => { const cut = (line) => { let k = 0; while (k < line.length - 2 && line[k + 1][2] > z) k++; return between(line[k], line[k + 1], (z - line[k][2]) / (line[k + 1][2] - line[k][2])); }, [a, b, c] = [shoulder, waist, sill].map(cut); return y > b[1] ? mix(b[0], a[0], (y - b[1]) / (a[1] - b[1])) : mix(b[0], c[0], (y - b[1]) / (c[1] - b[1])); };
  for (const [z, , r] of level === 2 ? [] : [front, rear]) {
    const n = level === 0 ? 22 : 9, ring = Array.from({ length: n + 1 }, (_, i) => { const a = mix(-0.5, PI + 0.5, i / n); return [z + Math.cos(a) * (r + 0.045), Math.max(0.13, r + Math.sin(a) * (r + 0.045))]; });
    buf.loftSym([ring.map(([at, y]) => [0.5, y, at, 0.03]), ring.map(([at, y]) => [side(at, y) - 0.001, y, at, 0.08])], 4);
    for (const s of [1, -1]) {
      const mid = buf.v(s * 0.5, r, z, s, 0, 0, 4, 0.04), rim = ring.map(([at, y]) => buf.v(s * 0.5, y, at, s, 0, 0, 4, 0.04));
      for (let i = 0; i < n; i++) s > 0 ? buf.tri(mid, rim[i + 1], rim[i]) : buf.tri(mid, rim[i], rim[i + 1]);
    }
  }
  for (const s of [1, -1]) { addWheel(buf, s * 0.845, 1.38, 0.345, 0.26, level, { rimRatio: 0.74, dish: 0.05 }); addWheel(buf, s * 0.835, -1.32, 0.36, 0.31, level, { rimRatio: 0.74, dish: 0.07 }); }
}

// ── 11: 엔진이 앞에 있는 매끈한 쿠페 (4.74 x 1.97 x 1.29) ───

// 어느 회사의 차도 아니다. 앞에서 뒤로 흐르는 선 여덟을 휜 면으로 잇는다. 점은 [왼쪽, 높이, 앞]이고 오른쪽은 거울이다.
// 자리는 코 0, 앞바퀴 3, 앞유리 아래 5, 앞유리 위 7, 지붕 끝 9, 뒷유리 끝 11, 꼬리 13
const FLOW = [
  [[0, 0.600, 2.325], [0, 0.683, 2.12], [0, 0.762, 1.76], [0, 0.812, 1.40], [0, 0.842, 1.08], [0, 0.860, 0.80], [0, 1.072, 0.34], [0, 1.238, -0.10], [0, 1.286, -0.45], [0, 1.258, -0.84], [0, 1.150, -1.25], [0, 1.004, -1.66], [0, 0.938, -1.95], [0, 0.948, -2.30]], // 가운데
  [[0.44, 0.594, 2.255], [0.47, 0.674, 2.06], [0.50, 0.746, 1.73], [0.53, 0.794, 1.40], [0.59, 0.836, 1.05], [0.685, 0.872, 0.56], [0.620, 1.045, 0.17], [0.545, 1.172, -0.18], [0.525, 1.216, -0.50], [0.525, 1.186, -0.86], [0.535, 1.085, -1.25], [0.550, 0.968, -1.62], [0.565, 0.918, -1.90], [0.560, 0.932, -2.235]], // 보닛의 결, 앞유리 기둥, 지붕 모서리
  [[0.66, 0.598, 2.135], [0.70, 0.697, 1.97], [0.735, 0.805, 1.69], [0.76, 0.868, 1.40], [0.77, 0.874, 1.05], [0.775, 0.872, 0.52], [0.785, 0.876, 0.15], [0.785, 0.884, -0.18], [0.775, 0.898, -0.52], [0.758, 0.926, -0.92], [0.735, 0.945, -1.27], [0.705, 0.932, -1.62], [0.695, 0.908, -1.87], [0.690, 0.912, -2.165]], // 옆유리 아래
  [[0.815, 0.580, 1.985], [0.855, 0.685, 1.87], [0.885, 0.792, 1.66], [0.902, 0.848, 1.40], [0.895, 0.828, 1.08], [0.878, 0.800, 0.60], [0.872, 0.790, 0.20], [0.872, 0.795, -0.18], [0.882, 0.815, -0.52], [0.910, 0.858, -0.90], [0.935, 0.890, -1.27], [0.915, 0.880, -1.62], [0.882, 0.862, -1.86], [0.848, 0.862, -2.075]], // 어깨
  [[0.875, 0.490, 1.935], [0.925, 0.560, 1.84], [0.960, 0.640, 1.65], [0.975, 0.680, 1.40], [0.955, 0.665, 1.08], [0.925, 0.650, 0.60], [0.915, 0.645, 0.20], [0.915, 0.645, -0.18], [0.928, 0.655, -0.52], [0.962, 0.690, -0.90], [0.985, 0.715, -1.27], [0.970, 0.710, -1.62], [0.930, 0.695, -1.88], [0.890, 0.680, -2.08]],
  [[0.895, 0.36, 1.92], [0.940, 0.41, 1.83], [0.970, 0.46, 1.65], [0.983, 0.50, 1.40], [0.938, 0.47, 1.08], [0.894, 0.45, 0.60], [0.882, 0.44, 0.20], [0.884, 0.44, -0.18], [0.908, 0.45, -0.52], [0.960, 0.48, -0.90], [0.985, 0.52, -1.27], [0.972, 0.51, -1.62], [0.925, 0.49, -1.88], [0.885, 0.48, -2.08]], // 허리
  [[0.885, 0.24, 1.92], [0.935, 0.26, 1.83], [0.965, 0.28, 1.65], [0.975, 0.30, 1.40], [0.955, 0.27, 1.08], [0.935, 0.25, 0.60], [0.930, 0.245, 0.20], [0.930, 0.245, -0.18], [0.940, 0.25, -0.52], [0.960, 0.27, -0.90], [0.975, 0.31, -1.27], [0.960, 0.31, -1.62], [0.910, 0.32, -1.88], [0.865, 0.33, -2.06]],
  [[0.845, 0.15, 1.92], [0.900, 0.15, 1.83], [0.930, 0.15, 1.65], [0.940, 0.15, 1.40], [0.930, 0.14, 1.08], [0.915, 0.135, 0.60], [0.910, 0.135, 0.20], [0.910, 0.135, -0.18], [0.915, 0.135, -0.52], [0.930, 0.14, -0.90], [0.940, 0.16, -1.27], [0.920, 0.19, -1.62], [0.870, 0.22, -1.88], [0.805, 0.25, -2.02]], // 문턱
];
// 코와 꼬리의 얼굴. 위 가장자리와 옆 가장자리는 위의 선들에서 온다
const FACES = [
  [[[0, 0.50, 2.374], [0.46, 0.497, 2.294], [0.70, 0.494, 2.150]], [[0, 0.38, 2.376], [0.47, 0.375, 2.294], [0.72, 0.37, 2.145]], [[0, 0.25, 2.352], [0.46, 0.245, 2.268], [0.71, 0.242, 2.120]], [[0, 0.155, 2.30], [0.44, 0.155, 2.215], [0.68, 0.152, 2.075]]],
  [[[0, 0.770, -2.285], [0.52, 0.765, -2.228], [0.72, 0.745, -2.145]], [[0, 0.555, -2.362], [0.53, 0.545, -2.300], [0.73, 0.520, -2.200]], [[0, 0.390, -2.330], [0.52, 0.380, -2.270], [0.72, 0.360, -2.170]], [[0, 0.280, -2.230], [0.50, 0.275, -2.170], [0.66, 0.262, -2.085]]],
];

// 점들을 지나는 매끈한 선. hard는 그 점에서 꺾이는 정도(0~1)이고, before와 after는 양 끝 너머의 점이다
function flowing(points, { hard = [], before = null, after = null } = {}) {
  const all = [before || points[0], ...points, after || points[points.length - 1]], step = all.slice(1).map((p, i) => Math.max(1e-5, Math.hypot(...p.map((v, k) => v - all[i][k])))), pace = (i, k) => (all[i + 1][k] - all[i][k]) / step[i];
  const lean = (i, k, seg) => { // i번째 점을 지나는 기울기. 끝점에는 그 변의 기울기만 있다
    const own = pace(seg, k), a = step[i - 1], b = step[i], h = hard[i - 1] || 0;
    return a < 2e-5 || b < 2e-5 ? own : mix((pace(i - 1, k) * b + pace(i, k) * a) / (a + b), own, h);
  };
  return (u) => {
    const s = Math.min(points.length - 2, Math.max(0, Math.floor(u))), t = u - s, i = s + 1, l = step[i], t2 = t * t, t3 = t2 * t;
    return [0, 1, 2].map((k) => (2 * t3 - 3 * t2 + 1) * all[i][k] + (t3 - 2 * t2 + t) * l * lean(i, k, i) + (3 * t2 - 2 * t3) * all[i + 1][k] + (t3 - t2) * l * lean(i + 1, k, i));
  };
}

// 맞닿은 조각의 법선을 잇는다. 많이 꺾인 모서리만 남긴다
function knit(buf, v0, i0) {
  const { pos, norm, part, idx } = buf, spots = new Map(), key = (v) => `${part[v * 2]}:${Math.round(pos[v * 3] * 4000)},${Math.round(pos[v * 3 + 1] * 4000)},${Math.round(pos[v * 3 + 2] * 4000)}`, keys = Array.from({ length: buf.nv - v0 }, (_, i) => key(v0 + i));
  for (let i = i0; i < buf.ni; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], p = [0, 1, 2].map((k) => pos[b + k] - pos[a + k]), q = [0, 1, 2].map((k) => pos[c + k] - pos[a + k]), n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n);
    if (l > 1e-9) for (const o of [a, b, c]) { const at = keys[o / 3 - v0], list = spots.get(at); list ? list.push([n, l]) : spots.set(at, [[n, l]]); }
  }
  for (let v = v0; v < buf.nv; v++) {
    const o = v * 3, sum = [0, 0, 0];
    for (const [n, l] of spots.get(keys[v - v0]) || []) if ((n[0] * norm[o] + n[1] * norm[o + 1] + n[2] * norm[o + 2]) / l > 0.72) for (let k = 0; k < 3; k++) sum[k] += n[k];
    const l = Math.hypot(...sum);
    if (l > 1e-9) for (let k = 0; k < 3; k++) norm[o + k] = sum[k] / l;
  }
}

function buildCoupe(buf, level) {
  const front = [1.40, 0.345, 0.345], rear = [-1.27, 0.355, 0.355], end = FLOW[0].length - 1, v0 = buf.nv, i0 = buf.ni, [nose, tail] = FACES;
  const fine = level === 0 ? 4 : level === 1 ? 2 : 1, cells = level === 0 ? [6, 2, 2, 3, 3, 2, 2, 2] : level === 1 ? [3, 1, 1, 2, 1, 1, 1, 1] : [2, 1, 1, 1, 1, 1, 1, 1];
  const lines = FLOW.map((line, j) => flowing(line, { hard: j < 2 ? [0, 0, 0, 0, 0, 1] : [], before: nose[Math.max(0, j - 4)][Math.min(2, j)], after: j < 4 ? null : tail[j - 4][2] }));
  // 옆유리와 칠의 경계: 뒤로 갈수록 위로 좁아지는 쪽창
  const parting = (u) => (u < 4 ? 0.5 : u < 5.3 ? mix(0.5, 1, (u - 4) / 1.3) : u < 7.7 ? 1 : u < 9 ? mix(1, 0.03, smooth(7.6, 9, u)) : mix(0.03, 0.5, smooth(9, 12, u)));
  const roofEdge = [0, 0, 0, 0, 0.3, 1, 1, 1, 1, 0.8, 0.5, 0.3, 0.2, 0.2], belt = [0, 0, 0, 0, 0, 0.7, 1, 1, 1, 0.8, 0.3, 0, 0, 0], sampled = (list, u) => { const k = Math.min(list.length - 2, Math.floor(u)); return mix(list[k], list[k + 1], u - k); };
  const slice = (u) => { const p = lines.map((line) => line(u)); return flowing(p, { hard: [0, sampled(roofEdge, u), sampled(belt, u)], before: [-p[1][0], p[1][1], p[1][2]] }); }; // 한 자리를 가로로 자른 선
  const skin = (u, w) => slice(u)(w);
  const cuts = (u) => { const q = parting(u), spans = [[0, 1], [1, 1 + q], [1 + q, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]], line = slice(u); return spans.map(([a, b], s) => Array.from({ length: cells[s] + 1 }, (_, i) => line(mix(a, b, i / cells[s])))); };
  const us = Array.from({ length: end * fine + 1 }, (_, i) => i / fine), body = us.map(cuts);
  const lay = (from, to, a, b, part, shade, wheel) => { for (let s = a; s < b; s++) buf.loftSym(body.slice(from * fine, to * fine + 1).map((row) => row[s]), part, { shade: typeof shade === "function" ? shade(s) : shade, wheel }); };
  const tint = (s) => [0.96, 0.95, 0.95, 0.94, 0.92, 0.88, 0.84, 0.76][s];
  lay(0, 5, 0, 3, 0, tint, front); // 보닛
  lay(5, 7, 0, 1, 1, 0.9); // 앞유리
  lay(7, 9, 0, 1, 0, 0.97); // 지붕
  lay(9, 11, 0, 1, 1, 0.8); // 뒷유리
  lay(11, end, 0, 1, 0, 0.95, rear);
  lay(5, 9, 1, 2, 1, 0.9); // 옆유리
  lay(9, end, 1, 2, 0, tint, rear);
  lay(5, 7, 2, 3, 0, tint, front);
  lay(7, end, 2, 3, 0, tint, rear);
  lay(0, 7, 3, 8, 0, tint, front);
  lay(7, end, 3, 8, 0, tint, rear);
  // 코와 꼬리
  const face = (rows, at, wheel, flip) => {
    const top = FLOW.slice(0, 3).map((line) => line[at]), sides = FLOW.slice(3).map((line) => line[at]), next = at ? at - 1 : 1, across = [top, ...rows].map((row, r) => flowing([...row, sides[r]], { before: [-row[1][0], row[1][1], row[1][2]], after: FLOW[Math.max(3, r + 3)][next] }));
    const spots = [0, 1, 1.5, 2, 3].flatMap((a, s, all) => (s < 4 ? Array.from({ length: cells[s] }, (_, i) => mix(a, all[s + 1], i / cells[s])) : [3])), downs = [0, 1, 2, 3].flatMap((a) => Array.from({ length: cells[a + 4] }, (_, i) => a + i / cells[a + 4])).concat(4);
    const edge = body[at * fine], over = edge.slice(0, 4).flatMap((s, k) => (k < 3 ? s.slice(0, -1) : s)), beside = edge.slice(4).flatMap((s, k) => (k < 3 ? s.slice(0, -1) : s));
    const at2 = (c) => flowing(across.map((f) => f(c)), { before: at ? null : lines[Math.min(2, Math.round(c))](1) }), columns = spots.map(at2), grid = downs.map((d, r) => columns.map((f, c) => (r === 0 ? over[c] : c === columns.length - 1 ? beside[r] : f(d))));
    buf.loftSym(grid, 0, { shade: 0.9, wheel, flip });
    return (c, d, out = 0) => { const [x, y, z] = at2(c)(d); return [x, y, z + (at ? -out : out)]; };
  };
  const bow = face(nose, 0, front, true), stern = face(tail, end, rear, false);
  knit(buf, v0, i0);
  const rod = (points, r, part, shade) => { for (const s of [1, -1]) buf.tube(points.map(([x, y, z]) => [x * s, y, z]), points.map(() => r), level === 0 ? 6 : 4, part, { shade }); };
  const patch = (corners, part, shade, n, lift) => { // 몸 위에 덧댄 얇은 조각. corners는 [앞뒤 자리, 가로 자리] 넷
    const [a, b, c, d] = corners, grid = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => { const s = i / n, t = j / n, [u, w] = [0, 1].map((k) => mix(mix(a[k], b[k], t), mix(d[k], c[k], t), s)), p = skin(u, w); return [p[0] + lift * 0.5, p[1] + lift, p[2] + lift * 0.6]; }));
    buf.loftSym(grid, part, { shade });
  };
  // 앞유리 기둥에서 지붕 모서리를 지나 뒷유리 옆까지 흐르는 칠한 살, 옆유리 아래의 검은 고무
  if (level < 2) rod(Array.from({ length: 6 * (level ? 1 : 3) + 1 }, (_, i, all = 6 * (level ? 1 : 3)) => { const [x, y, z] = skin(5 + (6.2 * i) / all, 1); return [x, i % all ? y : y - 0.017, z]; }), 0.016, 0, 0.92); // 양 끝은 몸속에 묻힌다
  if (level === 0) rod(Array.from({ length: 12 }, (_, i) => { const u = 5.2 + (3.75 * i) / 11, p = skin(u, 1 + parting(u)); return [p[0] + 0.002, p[1], p[2]]; }), 0.007, 4, 0.3);
  // 등: 뒤로 흐르는 앞등과 그 안의 가는 불, 뒤에는 한쪽에 둘씩 떠 있는 납작한 등
  patch([[0.10, 1.75], [0.12, 2.82], [1.55, 2.78], [0.95, 2.05]], 1, 0.3, level === 0 ? 5 : 2, 0.003);
  const beam = level === 2 ? 0.018 : 0.0085, raised = (u, w) => { const [x, y, z] = skin(u, w); return [x + 0.004, y + 0.008, z + 0.005]; };
  rod([raised(0.32, 1.95), raised(0.52, 2.3), raised(0.85, 2.66), raised(1.25, 2.72)], beam, 6, 0.9);
  const band = (c, drop, out) => { let a = 0, b = 1.6; for (let i = 0; i < 16; i++) { const m = (a + b) / 2, [x, y] = stern(c, m); if (y > 0.822 - x * x * 0.035 - drop) a = m; else b = m; } return stern(c, a, out); }; // 셰이더가 그리는 검은 띠 위의 자리
  for (const [a, b] of [[0.80, 1.40], [1.62, 2.50]]) rod(Array.from({ length: level ? 3 : 6 }, (_, i, k = level ? 2 : 5) => band(mix(a, b, i / k), -0.004, 0.003)), level === 2 ? [0.014, 0.026] : [0.009, 0.0165], 7, 0.9);
  if (level < 2) rod(Array.from({ length: 4 }, (_, i) => band(mix(1.62, 2.50, i / 3), 0.032, 0.003)), [0.006, 0.006], 8, 0.8);
  if (level < 2) rod([skin(1.35, 4.2), skin(1.75, 4.15)].map(([x, y, z]) => [x + 0.004, y, z]), 0.008, 8, 0.8);
  // 바닥과 번호판
  buf.panel([0.80, 0.145, 1.95], [-0.80, 0.145, 1.95], [-0.80, 0.145, -1.72], [0.80, 0.145, -1.72], 4, 0.1);
  buf.panel([0.80, 0.145, -1.72], [-0.80, 0.145, -1.72], [-0.66, 0.285, -2.19], [0.66, 0.285, -2.19], 4, 0.05);
  if (level === 0) for (const x of [-0.27, -0.09, 0.09, 0.27]) buf.box(x, 0.29, -2.17, 0.014, 0.085, 0.22, 4, 0.5);
  buf.panel([-0.24, 0.32, 2.392], [0.24, 0.32, 2.392], [0.24, 0.44, 2.392], [-0.24, 0.44, 2.392], 9, 0.95);
  buf.panel([0.24, 0.41, -2.368], [-0.24, 0.41, -2.368], [-0.24, 0.53, -2.374], [0.24, 0.53, -2.374], 9, 0.95);
  if (level < 2) for (const s of [1, -1]) { // 거울
    buf.tube([[s * 0.79, 0.88, 0.45], [s * 0.93, 0.93, 0.39]], [0.018, 0.013], 5, 4, { shade: 0.5 });
    if (level === 0) buf.roundBox(s * 0.985, 0.958, 0.375, 0.18, 0.095, 0.115, 0.044, 4, 0, 0.94); else buf.box(s * 0.985, 0.958, 0.375, 0.17, 0.085, 0.09, 0, 0.94);
    buf.panel([s * 0.985 + 0.07, 0.925, 0.316], [s * 0.985 - 0.07, 0.925, 0.316], [s * 0.985 - 0.07, 0.99, 0.316], [s * 0.985 + 0.07, 0.99, 0.316], 1, 0.85);
  }
  if (level === 0) for (const s of [1, -1]) for (const x of [0.44, 0.56]) { buf.tube([[s * x, 0.30, -2.05], [s * x, 0.30, -2.30]], [0.043, 0.047], 12, 5, { shade: 0.7, capB: false }); buf.tube([[s * x, 0.30, -2.26], [s * x, 0.30, -2.294]], [0.041, 0.041], 12, 4, { shade: 0.05 }); }
  // 바퀴집: 셰이더가 둥글게 오려 낸 구멍의 테두리에서 안쪽으로 이어진다
  const side = (z, y) => { for (let i = 0; i + 1 < body.length; i++) { const at = (row) => row.slice(3).flat(), [a, b] = [at(body[i]), at(body[i + 1])]; for (let j = 0; j + 1 < a.length; j++) for (const [p, q, r] of [[a[j], a[j + 1], b[j + 1]], [a[j], b[j + 1], b[j]]]) { const d = (q[2] - p[2]) * (r[1] - p[1]) - (r[2] - p[2]) * (q[1] - p[1]); if (Math.abs(d) < 1e-9) continue; const s = ((z - p[2]) * (r[1] - p[1]) - (r[2] - p[2]) * (y - p[1])) / d, t = ((q[2] - p[2]) * (y - p[1]) - (z - p[2]) * (q[1] - p[1])) / d; if (s >= -1e-3 && t >= -1e-3 && s + t <= 1.001) return p[0] + (q[0] - p[0]) * s + (r[0] - p[0]) * t; } } return 0.92; };
  for (const [z, , r] of level === 2 ? [] : [front, rear]) {
    const n = level === 0 ? 22 : 9, ring = Array.from({ length: n + 1 }, (_, i) => { const a = mix(-0.5, PI + 0.5, i / n); return [z + Math.cos(a) * (r + 0.045), Math.max(0.145, r + Math.sin(a) * (r + 0.045))]; });
    buf.loftSym([ring.map(([at, y]) => [0.5, y, at, 0.03]), ring.map(([at, y]) => [side(at, y) - 0.001, y, at, 0.08])], 4);
    for (const s of [1, -1]) {
      const mid = buf.v(s * 0.5, r, z, s, 0, 0, 4, 0.04), rim = ring.map(([at, y]) => buf.v(s * 0.5, y, at, s, 0, 0, 4, 0.04));
      for (let i = 0; i < n; i++) s > 0 ? buf.tri(mid, rim[i + 1], rim[i]) : buf.tri(mid, rim[i], rim[i + 1]);
    }
  }
  for (const s of [1, -1]) { addWheel(buf, s * 0.835, 1.40, 0.345, 0.25, level, { rimRatio: 0.74, dish: 0.045 }); addWheel(buf, s * 0.825, -1.27, 0.355, 0.29, level, { rimRatio: 0.74, dish: 0.06 }); }
}

// ── 실제 슈퍼카(아벤타도르, 포르쉐 911) 자료 읽기 ───────────

let exoticCache = null;
export const fetchExotics = () => (exoticCache ||= Promise.all([
  fetch(new URL("./tour/exotics.bin?v=20261227inside3", import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); }),
  new Promise((done, fail) => { const picture = new Image(); picture.onload = () => done(picture); picture.onerror = () => fail(new Error("aventador.webp")); picture.src = new URL("./tour/aventador.webp?v=20261227inside3", import.meta.url).href; }),
]).then(([raw, picture]) => ({ ...unpackExotics(raw), picture })).catch((e) => { exoticCache = null; throw e; }));

function unpackExotics(raw) {
  const long = new DataView(raw).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, long))), base = 4 + long;
  const KIND = { i2: Int16Array, i1: Int8Array, u1: Uint8Array, u2: Uint16Array };
  const out = {};
  for (const [name, lods] of Object.entries(head)) {
    out[name] = lods.map((lod) => Object.fromEntries(Object.entries(lod).map(([k, [at, n, kind]]) => [k, new KIND[kind](raw, base + at, n)])));
  }
  return out;
}

function exoticGeometry(lod) {
  const g = new BufferGeometry();
  const pos = new Float32Array(lod.pos.length);
  for (let i = 0; i < pos.length; i++) pos[i] = lod.pos[i] / 4000;
  const norm = new Float32Array(lod.norm.length);
  for (let i = 0; i < norm.length; i++) norm[i] = lod.norm[i] / 127;
  const part = new Float32Array(lod.part.length);
  for (let i = 0; i < part.length; i += 2) { part[i] = lod.part[i]; part[i + 1] = lod.part[i + 1] / 255; }
  const wheel = new Float32Array(lod.wheel.length);
  for (let i = 0; i < wheel.length; i++) wheel[i] = lod.wheel[i] / 4000;
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("normal", new BufferAttribute(norm, 3));
  g.setAttribute("aPart", new BufferAttribute(part, 2));
  g.setAttribute("aWheel", new BufferAttribute(wheel, 3));
  if (lod.uv) {
    const uv = new Float32Array(lod.uv.length);
    for (let i = 0; i < uv.length; i++) uv[i] = lod.uv[i] / 65535;
    g.setAttribute("aUv", new BufferAttribute(uv, 2));
  }
  g.setIndex(new BufferAttribute(lod.idx.slice(), 1));
  return g;
}

export function carGeometry(kind, level = 0, exotics = null) {
  const k = clamp(Math.round(kind), 0, CARS.length - 1);
  const lv = clamp(Math.round(level), 0, 2);
  if (k === 9 && exotics?.aventador?.[lv]) return exoticGeometry(exotics.aventador[lv]);
  if (k === 10 && exotics?.porsche?.[lv]) return exoticGeometry(exotics.porsche[lv]);
  const buf = new Buf(lv === 0 ? 4096 : lv === 1 ? 1024 : 256);
  if (k <= 4) buildSmoothCar(buf, PASSENGER_SPECS[k], lv);
  else if (k === 5) buildTruck(buf, lv);
  else if (k === 6) buildBus(buf, lv);
  else if (k === 7) buildMoto(buf, lv);
  else if (k === 11) buildCoupe(buf, lv);
  else buildWedge(buf, lv);
  return buf.geometry();
}

// side(왼쪽 1, 오른쪽 -1) 앞문의 문짝: 차의 몸에서 문이 난 자리만 오려 내고, 안쪽 면을 덧댄다. 자리는 차의 몸과 같은 자리에 둔다
export function doorGeometry(kind, body, side) {
  const { z: [z0, z1], y: [y0, y1], pillar: [[pz, py], [qz, qy]] } = DOORS[kind], hasUv = !!body.attributes.aUv;
  const names = hasUv ? ["position", "normal", "aPart", "aWheel", "aUv"] : ["position", "normal", "aPart", "aWheel"], lists = names.map((n) => body.attributes[n]), sizes = lists.map((a) => a.itemSize), index = body.index.array;
  const planes = [([, , z]) => z - z0, ([, , z]) => z1 - z, ([, y]) => y - y0, ([, y]) => y1 - y, ([x]) => x * side - 0.45, ([, y, z]) => pz + ((qz - pz) * (y - py)) / (qy - py) - z];
  const read = (i) => lists.flatMap((a, k) => Array.from({ length: sizes[k] }, (_, j) => a.array[i * sizes[k] + j])), out = lists.map(() => []), faces = [];
  const put = (v) => { let o = 0; lists.forEach((_, k) => { out[k].push(...v.slice(o, o + sizes[k])); o += sizes[k]; }); return out[0].length / 3 - 1; };
  for (let t = 0; t < index.length; t += 3) {
    let poly = [read(index[t]), read(index[t + 1]), read(index[t + 2])];
    const part = Math.round(poly[0][6]);
    if (part === 2 || part === 3) continue; // 바퀴는 두고 간다
    const nx = (poly[0][3] + poly[1][3] + poly[2][3]) / 3;
    if (nx * side < 0.25) continue; // 지붕·보닛처럼 위를 보는 면은 문짝에서 떼지 않는다
    for (const inside of planes) {
      const next = [];
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length], p = inside(a), q = inside(b);
        if (p >= 0) next.push(a);
        if (p >= 0 !== q >= 0) { const m = p / (p - q); next.push(a.map((v, k) => v + (b[k] - v) * m)); }
      });
      poly = next;
      if (poly.length < 3) break;
    }
    if (poly.length < 3) continue;
    const front = poly.map(put), back = part ? null : poly.map((v) => put(hasUv ? [v[0] - side * 0.045, v[1], v[2], -v[3], -v[4], -v[5], 10, 0.5, 0, 0, 0, 0, 0] : [v[0] - side * 0.045, v[1], v[2], -v[3], -v[4], -v[5], 10, 0.5, 0, 0, 0]));
    for (let i = 2; i < front.length; i++) { faces.push(front[0], front[i - 1], front[i]); if (back) faces.push(back[0], back[i], back[i - 1]); }
  }
  const g = new BufferGeometry();
  names.forEach((n, k) => g.setAttribute(n, new BufferAttribute(new Float32Array(out[k]), sizes[k])));
  g.setIndex(new BufferAttribute(new Uint16Array(faces), 1));
  return g;
}

// ── 통합 셰이더 재질 (단일 재질, 텍스처 0, SDF + discard) ────

// 그 차종이 입는 칠의 표
const paintGlsl = ({ paints }) => `vec3 pickPaint(float u) { return ${paints.slice(0, -1).map((hex, i) => `u < ${((i + 1) / paints.length).toFixed(4)} ? ${rgb(hex)} : `).join("")}${rgb(paints[paints.length - 1])}; }`;

export const VERTEX_HEAD = /* glsl */ `
attribute vec2 aPart;
attribute vec3 aWheel;
attribute vec4 aLuck;
attribute vec4 aDentA, aDentB, aDentC; // 우그러진 자리: 왼쪽, 앞, 맞은 높이(0이면 사람 몸 전체에 받힌 것), 깊이(m)
varying vec3 vRest, vRestNorm, vFace, vViewLoc, vWheelInfo;
varying vec2 vPart;
varying float vCrush;
flat varying vec4 vLuck, vDent;

vec4 crush(vec3 p, vec4 d) { // 그 자리가 점 p를 민 만큼(xyz)과 구겨진 정도(w)
  vec2 q = d.xy / HALF, w = smoothstep(.72, 1., abs(q)) * sign(q), n = -w / max(length(w), .01), r = p.xz - d.xy;
  float into = dot(r, n), off = abs(dot(r, vec2(-n.y, n.x))), wide = .2 + d.w * .8, zone = .35 + d.w * 2., nose = abs(n.y) * smoothstep(.12, .4, d.w);
  float deep = pow(max(0., 1. - max(into, 0.) / zone), 1.4), near = mix(exp(-max(off - .2, 0.) / wide), 1., .42 * nose);
  float high = d.z > 0. ? exp(-pow((p.y - d.z) / (.16 + d.w * .7), 2.)) : 1. - smoothstep(1.5, 2.3, p.y), a = near * deep * high;
  float fold = sin(3.1416 * clamp(into / zone, 0., 1.)) * near * high * smoothstep(.55, .85, p.y) * nose; // 보닛이 접혀 솟는다
  float ripple = sin(off * 19. + into * 8. + d.x * 9.) * sin(into * 27. + p.y * 13.) * .05 * a * smoothstep(.1, .45, d.w);
  return vec4(n.x * (d.w * a - ripple), d.w * .5 * fold - .1 * d.w * a * step(p.y, .5), n.y * (d.w * a - ripple), max(a, fold * .8) * smoothstep(0., .3, d.w));
}

vec3 dented(vec3 p, inout float worn) {
  vec4 a = crush(p, aDentA);
  if (aDentB.w > 0.) { vec4 b = crush(p, aDentB); a = vec4(a.xyz + b.xyz, max(a.w, b.w)); }
  if (aDentC.w > 0.) { vec4 b = crush(p, aDentC); a = vec4(a.xyz + b.xyz, max(a.w, b.w)); }
  worn = a.w;
  return p + a.xyz;
}
`;

export const VERTEX_BODY = /* glsl */ `
vRest = position;
vRestNorm = normal;
vPart = aPart;
vLuck = aLuck;
vWheelInfo = aWheel;
vec3 rNorm = normal;
// 바퀴(part 2, 3)만 굴러간 거리와 조향각으로 회전시킨다. 차체(part 0)의 aWheel은 휠하우스 절단용이다.
if (aPart.x > 1.5 && aPart.x < 3.5 && aWheel.z > 0.001) {
  vec3 wc = vec3(aWheel.x, aWheel.z, aWheel.y);
  vec3 lp = transformed - wc;
  float rollA = aLuck.z / aWheel.z;
  float cr = cos(rollA), sr = sin(rollA);
  lp.yz = vec2(lp.y * cr - lp.z * sr, lp.y * sr + lp.z * cr);
  rNorm.yz = vec2(rNorm.y * cr - rNorm.z * sr, rNorm.y * sr + rNorm.z * cr);
  if (aWheel.y > 0.0) {
    float sigW = floor(aLuck.w + 0.5);
    float stA = (aLuck.w - sigW) * 10.0;
    float cs = cos(stA), ss = sin(stA);
    lp.xz = vec2(lp.x * cs + lp.z * ss, -lp.x * ss + lp.z * cs);
    rNorm.xz = vec2(rNorm.x * cs + rNorm.z * ss, -rNorm.x * ss + rNorm.z * cs);
  }
  transformed = wc + lp;
}
vCrush = 0.;
vDent = aDentB.w > aDentA.w ? aDentB : aDentA;
if (aDentC.w > vDent.w) vDent = aDentC;
if (aDentA.w > 0. && abs(aPart.x - 13.) > .5) { // 탄 사람(part 13)은 그대로 둔다
  if (aPart.x > 1.5 && aPart.x < 3.5) { vec3 hub = vec3(aWheel.x, aWheel.z, aWheel.y); transformed.xz += (dented(hub, vCrush) - hub).xz * .8; vCrush = 0.; }
  else {
    float skip;
    vec3 at = dented(transformed, vCrush), t = normalize(abs(rNorm.y) < .8 ? vec3(-rNorm.z, 0., rNorm.x) : vec3(0., rNorm.z, -rNorm.y)), b = cross(rNorm, t);
    vec3 n = cross(dented(transformed + t * .05, skip) - at, dented(transformed + b * .05, skip) - at);
    rNorm = normalize(n + rNorm * 1e-6);
    transformed = at;
  }
}
if (HALF.x < .4 && mod(floor(floor(aLuck.w + .5) * .125), 2.) > .5 && (aPart.x > 12.5 || (abs(aPart.x - 1.) < .5 && position.y > 1.36))) transformed = vec3(0., .4, 0.); // 내린 뒤의 이륜차: 탄 사람을 접어 감춘다
vec3 ax = vec3(1.0, 0.0, 0.0), ay = vec3(0.0, 1.0, 0.0), az = vec3(0.0, 0.0, 1.0);
vec4 wPos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  mat3 instM = mat3(instanceMatrix);
  ax = instM[0]; ay = instM[1]; az = instM[2];
  rNorm = instM * rNorm;
  wPos = instanceMatrix * wPos;
#endif
mat3 modM = mat3(modelMatrix);
ax = modM * ax; ay = modM * ay; az = modM * az;
vFace = modM * rNorm;
vec3 wView = (modelMatrix * wPos).xyz - cameraPosition;
vViewLoc = vec3(dot(ax, wView), dot(ay, wView), dot(az, wView));
`;

const FRAG_HEAD = /* glsl */ `
varying vec3 vRest, vRestNorm, vFace, vViewLoc, vWheelInfo;
varying vec2 vPart;
varying float vCrush;
flat varying vec4 vLuck, vDent;
float cCoat = 0.0, cMetal = 0.0, cGlass = 0.0, cRough = 0.5;
vec3 cEmit = vec3(0.0), cTint = vec3(1.0);

highp float sdBox2(highp vec2 p, highp vec2 b) {
  highp vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

highp float sdRBox2(highp vec2 p, highp vec2 b, highp float r) {
  return sdBox2(p, b - vec2(r)) - r;
}

highp float sdSeg2(highp vec2 p, highp vec2 a, highp vec2 b) {
  highp vec2 pa = p - a, ba = b - a;
  highp float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

highp float sdQuad2(highp vec2 p, highp vec2 a, highp vec2 b, highp vec2 c, highp vec2 d, highp float r) {
  highp vec2 e0 = b - a, e1 = c - b, e2 = d - c, e3 = a - d;
  highp vec2 v0 = p - a, v1 = p - b, v2 = p - c, v3 = p - d;
  highp vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / max(dot(e0, e0), 1e-6), 0.0, 1.0);
  highp vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / max(dot(e1, e1), 1e-6), 0.0, 1.0);
  highp vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / max(dot(e2, e2), 1e-6), 0.0, 1.0);
  highp vec2 pq3 = v3 - e3 * clamp(dot(v3, e3) / max(dot(e3, e3), 1e-6), 0.0, 1.0);
  highp float s = sign(e0.x * e3.y - e0.y * e3.x);
  highp vec2 dd = min(
    min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
        vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))),
    min(vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)),
        vec2(dot(pq3, pq3), s * (v3.x * e3.y - v3.y * e3.x)))
  );
  return -sqrt(dd.x) * sign(dd.y) - r;
}

// 화면의 한 점이 차 몸에서 차지하는 길이(m). 가지마다 미분하면 윈도우에서 셰이더를 굳히는 데 수십 초가 걸려, 맨 앞에서 한 번만 잰다
float grain = 0.001;

// k는 d의 1이 몇 m인지의 역수
float aaFill(highp float d, float k) {
  highp float fw = max(grain * k, 0.0008);
  return 1.0 - smoothstep(-fw * 0.75, fw * 0.75, d);
}
float aaFill(highp float d) { return aaFill(d, 1.0); }

float aaStroke(highp float d, float w, float k) {
  highp float fw = max(grain * k, 0.0008);
  float fade = clamp(w / fw, 0.0, 1.0);
  return (1.0 - smoothstep(w * 0.5 - fw * 0.5, w * 0.5 + fw * 0.8, abs(d))) * fade;
}
float aaStroke(highp float d, float w) { return aaStroke(d, w, 1.0); }

float seg7(vec2 uv, int d, float fw) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  int m = 0;
  if (d == 0) m = 63; else if (d == 1) m = 6; else if (d == 2) m = 91;
  else if (d == 3) m = 79; else if (d == 4) m = 102; else if (d == 5) m = 109;
  else if (d == 6) m = 125; else if (d == 7) m = 7; else if (d == 8) m = 127;
  else if (d == 9) m = 111;
  float t = 0.13, g = 0.07, h = 0.0;
  float sA = smoothstep(t + fw, t - fw, abs(uv.y - 0.90)) * step(g, uv.x) * step(uv.x, 1.0 - g);
  float sD = smoothstep(t + fw, t - fw, abs(uv.y - 0.10)) * step(g, uv.x) * step(uv.x, 1.0 - g);
  float sG = smoothstep(t + fw, t - fw, abs(uv.y - 0.50)) * step(g, uv.x) * step(uv.x, 1.0 - g);
  float sB = smoothstep(t + fw, t - fw, abs(uv.x - 0.86)) * step(0.52, uv.y) * step(uv.y, 0.90);
  float sC = smoothstep(t + fw, t - fw, abs(uv.x - 0.86)) * step(0.10, uv.y) * step(uv.y, 0.48);
  float sF = smoothstep(t + fw, t - fw, abs(uv.x - 0.14)) * step(0.52, uv.y) * step(uv.y, 0.90);
  float sE = smoothstep(t + fw, t - fw, abs(uv.x - 0.14)) * step(0.10, uv.y) * step(uv.y, 0.48);
  if ((m & 1) != 0) h = max(h, sA);
  if ((m & 2) != 0) h = max(h, sB);
  if ((m & 4) != 0) h = max(h, sC);
  if ((m & 8) != 0) h = max(h, sD);
  if ((m & 16) != 0) h = max(h, sE);
  if ((m & 32) != 0) h = max(h, sF);
  if ((m & 64) != 0) h = max(h, sG);
  return h;
}

float busNumber(vec2 uv, float pick, float k) { // k: 글자 높이의 역수
  int n0 = 1, n1 = 4, n2 = 3, n3 = -1;
  if (pick < 0.17) { n0 = 1; n1 = 4; n2 = 3; }
  else if (pick < 0.34) { n0 = 4; n1 = 0; n2 = 1; }
  else if (pick < 0.50) { n0 = 4; n1 = 7; n2 = 2; }
  else if (pick < 0.67) { n0 = 3; n1 = 4; n2 = 1; n3 = 2; }
  else if (pick < 0.83) { n0 = 4; n1 = 3; n2 = 1; n3 = 8; }
  else { n0 = 9; n1 = 4; n2 = 0; n3 = 8; }
  float cnt = n3 >= 0 ? 4.0 : 3.0;
  float x = uv.x * cnt;
  int idx = int(floor(x));
  vec2 cell = vec2(fract(x) * 1.25 - 0.125, uv.y);
  int dig = idx == 0 ? n0 : idx == 1 ? n1 : idx == 2 ? n2 : n3;
  float h = 0.0;
  if (idx >= 0 && idx < int(cnt) && dig >= 0) h = seg7(cell, dig, max(grain * k * 1.6, 0.015));
  return h;
}

vec3 lot(vec2 id) { return fract(sin(vec3(dot(id, vec2(12.9, 78.2)), dot(id, vec2(39.3, 11.1)), dot(id, vec2(73.1, 52.2)))) * 4375.85); }

// 금이 간 유리. p는 맞은 곳에서 잰 자리(m)
float web(vec2 p, float seed) {
  float r = length(p), a = (atan(p.y, p.x) / 6.2832 + .5) * 15.;
  vec3 k = lot(vec2(floor(a), seed));
  float ray = abs(fract(a) - .2 - .6 * k.x) * r * .42, ring = abs(fract(r * (3. + 3. * k.z) + k.y + (fract(a) - .5) * (k.z - .5)) - .5) * .22;
  return max(aaStroke(ray, .005) * step(r, .5 + k.z), aaStroke(ring, .0035) * .6 * step(.35, k.x)) * exp(-r * 1.2);
}

vec3 cabinHint(vec3 pt, vec3 vd, vec3 rn, int k) {
  vec3 dir = normalize(vd);
  vec3 res = vec3(0.015);
  if (k == 6) {
    float tMid = -pt.x / (abs(dir.x) > 0.18 ? dir.x : 0.18);
    vec3 hit = pt + dir * clamp(tMid, 0.25, 2.0);
    float seatRow = smoothstep(0.20, 0.06, abs(fract(hit.z * 1.12) - 0.5)) * smoothstep(1.88, 1.48, hit.y);
    float pole = smoothstep(0.042, 0.014, abs(fract(hit.z * 0.64) - 0.5));
    float ceilBand = smoothstep(1.75, 2.55, pt.y);
    float isFront = smoothstep(0.45, 0.78, rn.z);
    vec3 dayCab = mix(vec3(0.025, 0.032, 0.040), vec3(0.008, 0.010, 0.014), max(seatRow, pole * 0.7));
    vec3 nightSide = mix(vec3(0.06, 0.05, 0.035), vec3(0.44, 0.36, 0.24), ceilBand * ceilBand) * (1.0 - 0.72 * max(seatRow, pole * 0.7));
    vec3 nightFront = vec3(0.030, 0.024, 0.018) * (0.4 + 0.6 * ceilBand);
    res = mix(dayCab, mix(nightSide, nightFront, isFront), uNight);
  } else {
    float depth = k == 5 ? 0.42 : 0.56;
    vec3 inPt = pt + dir * depth;
    float seatY = k == 1 ? 1.34 : k == 2 ? 1.38 : k == 3 ? 1.34 : k == 5 ? 1.56 : 1.14;
    float seatZ = k == 5 ? 1.50 : k == 3 ? 0.12 : -0.14;
    float headL = smoothstep(0.15, 0.05, length(vec2((inPt.x - 0.36) * 1.15, (inPt.y - seatY) * 0.9)));
    float headR = smoothstep(0.15, 0.05, length(vec2((inPt.x + 0.36) * 1.15, (inPt.y - seatY) * 0.9)));
    float backL = smoothstep(0.24, 0.12, abs(inPt.x - 0.36)) * smoothstep(seatY - 0.06, seatY - 0.32, inPt.y);
    float backR = smoothstep(0.24, 0.12, abs(inPt.x + 0.36)) * smoothstep(seatY - 0.06, seatY - 0.32, inPt.y);
    float wheelR = abs(length(vec2(inPt.x - 0.38, inPt.y - (seatY - 0.24))) - 0.15);
    float steer = smoothstep(0.038, 0.014, wheelR) * smoothstep(0.48, 0.05, abs(inPt.z - (seatZ + 0.54)));
    float dash = smoothstep(seatY - 0.22, seatY - 0.36, inPt.y);
    float rMir = smoothstep(0.10, 0.04, abs(inPt.x)) * smoothstep(0.04, 0.014, abs(inPt.y - (seatY + 0.22)));
    float occ = clamp(max(max(headL, headR), max(max(backL, backR) * 0.85, max(steer, max(dash * 0.72, rMir)))), 0.0, 1.0);
    res = mix(vec3(0.028, 0.036, 0.044), vec3(0.008, 0.011, 0.015), occ * 0.72);
  }
  return res;
}

// 한국 번호판 셰이더 (흰/파랑 전기차/노랑 영업용)
vec3 drawPlate(highp vec2 uv, int kind, float pick, out vec3 pEmit) {
  bool comm = (kind == 4 || kind == 5 || kind == 6);
  bool ev = (!comm && kind <= 2 && pick > 0.86);
  vec3 bg = comm ? ${rgb("#E5AF1E")} : ev ? ${rgb("#C9DFEE")} : ${rgb("#EFF1ED")};
  if (!comm && kind != 7 && uv.x < 0.10) bg = ${rgb("#1C4EA0")};
  float chars = band(uv.x * 9.0, 0.24, 0.72, max(grain * 17.3, 0.04)) * step(0.15, uv.x) * step(uv.x, 0.92);
  float midY = band(uv.y * 1.0, 0.22, 0.78, max(grain * 9.0, 0.04));
  vec3 col = mix(bg, vec3(0.04, 0.05, 0.06), chars * midY * 0.78);
  // 얇은 검은 테두리
  float bord = aaStroke(sdBox2(uv - 0.5, vec2(0.48, 0.44)), 0.04, 5.0);
  col = mix(col, vec3(0.03), bord * 0.6);
  pEmit = bg * uNight * 0.16;
  return col;
}
`;

const FRAG_COLOR = /* glsl */ `
highp vec3 pt = vRest;
grain = max(length(dFdx(vRest)), length(dFdy(vRest)));
vec3 rn = normalize(vRestNorm);
bent = normalize(vFace);
vec2 creased = vec2(pt.z + pt.y * .5, pt.x - pt.y * .8);
if (vCrush > .004) { // 구겨진 철판: 접힌 면마다 다른 쪽을 본다
  creased = creased * 3.6 + (texture2D(uNoise, creased * .22).rg - .5) * 2.2;
  bent = normalize(bent + ((lot(floor(creased)) - .5) * .62 + (lot(floor(creased.yx * 2.3 + 7.)) - .5) * .34) * min(vCrush * 1.5, 1.));
}
int part = int(floor(vPart.x + 0.5));
float sh = clamp(vPart.y, 0.0, 1.0);
float pick = vLuck.x;
float sig = floor(vLuck.w + 0.5);
float brakeOn = mod(sig, 2.0);
float leftOn = mod(floor(sig * 0.5), 2.0);
float rightOn = mod(floor(sig * 0.25), 2.0);
float blink = step(0.5, fract(uTime * 1.45 + pick));

vec3 col = vec3(0.5);
cCoat = 0.0; cMetal = 0.0; cGlass = 0.0; cRough = 0.6; cEmit = vec3(0.0); cTint = vec3(1.0);

// ── B. 휠하우스 완벽한 원형 절단 (차체 part == 0) ───────────
float archTrim = 0.0;
if (part == 0 && vWheelInfo.z > 0.05) {
  highp float dW = length(vec2(pt.z - vWheelInfo.x, pt.y - vWheelInfo.y));
  float pad = kind == 6 ? 0.052 : (kind == 1 ? 0.048 : 0.044);
  float cutR = vWheelInfo.z + pad;
  float minX = kind == 6 ? 0.85 : (kind == 3 ? 0.50 : 0.58);
  if (abs(pt.x) > minX && dW < cutR) discard;
  float rimW = kind == 1 ? 0.054 : (kind == 6 ? 0.042 : 0.028);
  if (abs(pt.x) > minX) {
    archTrim = 1.0 - smoothstep(cutR, cutR + rimW, dW);
  }
}

if (part == 0 || part == 11) {
  vec3 base = pickPaint(pick);
  if (part == 11) {
    if (kind == 5) base = ${rgb("#F0F2EF")};
    else if (kind == 6) base = ${rgb("#E8EAE6")};
    else if (kind == 7) {
      base = pick < 0.30 ? ${rgb("#38B2AE")} : pick < 0.55 ? ${rgb("#202328")} : pick < 0.78 ? ${rgb("#E6E8E5")} : ${rgb("#274472")};
    }
  }
  col = base * (0.78 + 0.22 * sh);
  cCoat = (kind == 5 && part == 11) ? 0.28 : 0.95;
  cRough = (kind == 5 && part == 11) ? 0.34 : 0.10;
  cTint = base;

  // 아래로 갈수록 은은한 길 먼지
  float dust = smoothstep(0.42, 0.15, pt.y) * (kind == 6 ? 0.16 : 0.14);
  col = mix(col, ${rgb("#68645D")} * (0.65 + 0.35 * sh), dust);
  cCoat *= (1.0 - dust * 1.2);

  // 휠아치 테두리: SUV는 0.05m 검은 플라스틱 클래딩, 일반 차는 0.03m 은은한 음영
  if (archTrim > 0.01 && part == 0) {
    if (kind == 1 || kind == 6 || kind == 5) {
      float clad = smoothstep(0.15, 0.35, archTrim);
      col = mix(col, vec3(0.028, 0.030, 0.034), clad);
      cCoat = mix(cCoat, 0.15, clad);
      cRough = mix(cRough, 0.55, clad);
    } else {
      col *= (1.0 - archTrim * 0.26);
    }
  }

  // 하단 검은 플라스틱 사이드 스커트 (SUV는 두껍게)
  if (part == 0 && kind <= 4) {
    float skirtH = kind == 1 ? 0.295 : (kind == 2 ? 0.255 : 0.215);
    float skirtM = 1.0 - smoothstep(skirtH - 0.008, skirtH + 0.008, pt.y);
    if (skirtM > 0.01) {
      col = mix(col, vec3(0.025, 0.027, 0.031), skirtM * 0.92);
      cCoat = mix(cCoat, 0.16, skirtM);
      cRough = mix(cRough, 0.52, skirtM);
    }
  }

  if (part == 0 && kind == 9) {
    // 람보르기니 아벤타도르 SVJ: 원본 텍스처의 카본·엠블럼·그릴·후미등은 살리고 노란 도장만 다채로운 람보르기니 색으로 칠한다
    vec3 tx = texture2D(uExotic, vCarUv).rgb;
    float isYellow = smoothstep(0.06, 0.20, tx.r - tx.b) * smoothstep(0.14, 0.32, tx.r) * smoothstep(0.07, 0.18, tx.g);
    float isTail = step(pt.z, -2.05) * smoothstep(0.08, 0.22, tx.r - tx.g * 2.2) * step(tx.b, 0.08);
    float shadeTx = clamp(dot(tx, vec3(0.45, 0.45, 0.10)) / 0.58, 0.28, 1.12);
    vec3 painted = base * (0.28 + 0.72 * shadeTx);
    col = mix(tx, painted, isYellow);
    cCoat = mix(0.26, 0.96, isYellow);
    cRough = mix(0.40, 0.09, isYellow);
    cTint = mix(vec3(1.0), base, isYellow);
    if (isTail > 0.05) {
      cCoat = 0.95; cRough = 0.05;
      cEmit += vec3(1.75, 0.012, 0.010) * isTail * (0.28 + uNight * 1.15 + brakeOn * 1.35);
    }
    if (abs(pt.x) > 0.62 && pt.z < -2.25 && pt.y > 0.62 && pt.y < 0.78) {
      float tOn = ((pt.x > 0.0 && leftOn > 0.5) || (pt.x < 0.0 && rightOn > 0.5)) ? blink : 0.0;
      cEmit += vec3(2.8, 1.15, 0.04) * tOn * 0.6;
    }
  }

  if (part == 0 && kind == 8 && abs(rn.x) > .5) { // 스포츠카의 문틈
    highp vec2 q = pt.zy;
    float seam = min(min(sdSeg2(q, vec2(.66, .2), vec2(.7, .78)), sdSeg2(q, vec2(-.36, .2), vec2(-.42, .87))), sdSeg2(q, vec2(.66, .2), vec2(-.36, .2)));
    col *= 1. - .8 * aaFill(seam - .004);
  }

  if (part == 0 && kind == 11) { // 쿠페의 문틈, 보닛의 틈, 코의 흡기구, 아래 날
    highp float ax = abs(pt.x);
    float black = 1. - smoothstep(.182, .19, pt.y - smoothstep(.2, 1.4, abs(pt.z)) * .02);
    if (abs(rn.x) > .5) {
      highp vec2 q = pt.zy;
      highp float seam = min(min(sdSeg2(q, vec2(.60, .21), vec2(.62, .80)), sdSeg2(q, vec2(-.50, .21), vec2(-.62, .90))), sdSeg2(q, vec2(.60, .21), vec2(-.50, .21)));
      col *= 1. - .8 * aaFill(seam - .0035);
      black = max(black, aaFill(sdSeg2(q, vec2(-.30, .765), vec2(-.44, .772)) - .009)); // 매립형 손잡이
      black = max(black, aaFill(sdSeg2(q, vec2(.80, .40), vec2(.73, .70)) - .013 * smoothstep(.36, .5, q.y))); // 앞바퀴 뒤의 숨구멍
    } else if (rn.y > .6 && pt.z > .58) {
      col *= 1. - .7 * aaFill(abs(ax - mix(.665, .50, (pt.z - .6) / 1.45)) - .0035) * step(pt.z, 2.02);
    }
    if (pt.z > 1.85) {
      highp vec2 q = vec2(ax, pt.y);
      float mouth = aaFill(sdRBox2(q - vec2(0., .345), vec2(.57 - (q.y - .345) * .5, .108), .06)), cheek = aaFill(sdRBox2(vec2(q.x - .735 - (q.y - .33) * .25, q.y - .33), vec2(.055, .085), .03));
      black = max(black, max(mouth, cheek));
      float bars = band(pt.y * 36., .3, .7, max(grain * 36., .05)) * mouth;
      col = mix(col, vec3(.012, .013, .015) + vec3(.05) * bars, max(mouth, cheek));
      cCoat *= 1. - .8 * max(mouth, cheek);
    }
    if (pt.z < -1.95 && rn.y < .6) { // 뒤 아래의 디퓨저와 등이 앉는 검은 띠
      black = max(black, 1. - smoothstep(.392, .398, pt.y - ax * ax * .06));
      black = max(black, aaFill(sdRBox2(vec2(ax, pt.y - .822 + ax * ax * .035), vec2(.835, .046), .03)));
    }
    if (black > .01) {
      float hole = pt.z > 1.85 && pt.y > .2 ? 1. : 0.;
      col = mix(col, vec3(.022, .024, .027), black * (1. - hole));
      cCoat = mix(cCoat, .2, black); cRough = mix(cRough, .5, black);
    }
  }

  // ── C & D. 승용차 5종: 유리창, 필러, 문틈, 등, 그릴, 번호판 (SDF) ─
  if (part == 0 && kind <= 4) {
    highp float ax = abs(pt.x);
    // 1. 앞유리 & 뒷유리 (x-y/z 투영, 두꺼운 A/C필러 >= 0.08m 확보)
    float zWf = kind == 0 ? 1.0325 : kind == 1 ? 1.055 : kind == 2 ? 1.4225 : kind == 3 ? 1.2175 : 0.965;
    float zRf = kind == 0 ? 0.2025 : kind == 1 ? 0.325 : kind == 2 ? 0.5225 : kind == 3 ? 0.6175 : 0.165;
    float zRr = kind == 0 ? -0.9675 : kind == 1 ? -1.975 : kind == 2 ? -2.1375 : kind == 3 ? -1.5725 : -0.895;
    float zWr = kind == 0 ? -1.7675 : kind == 1 ? -2.265 : kind == 2 ? -2.4375 : kind == 3 ? -1.7425 : -1.915;
    float wRoof = kind == 0 ? 0.635 : kind == 1 ? 0.715 : kind == 2 ? 0.770 : kind == 3 ? 0.675 : 0.620;
    float wBodyH = kind == 0 ? 0.90 : kind == 1 ? 0.91 : kind == 2 ? 0.96 : kind == 3 ? 0.76 : 0.89;

    float glassMask = 0.0;
    float fritMask = 0.0;
    float chromeMask = 0.0;
    float blackTrim = 0.0;

    // 앞유리 (z in [zRf, zWf], 앞·위 향한 면)
    if (pt.z > zRf - 0.04 && pt.z < zWf + 0.04 && rn.z > 0.25 && rn.y > 0.15) {
      highp float uW = (pt.z - zRf) / max(0.1, zWf - zRf);
      highp float halfW = mix(wRoof - 0.085, wBodyH - 0.115, clamp(uW, 0.0, 1.0));
      highp float dF = sdRBox2(vec2(ax, uW - 0.50), vec2(halfW, 0.44), 0.055);
      glassMask = max(glassMask, aaFill(dF));
      fritMask = max(fritMask, aaStroke(dF, 0.032) * aaFill(dF - 0.012));
    }

    // 뒷유리 (z in [zWr, zRr], 뒤·위 향한 면 — 레이는 거의 수직이므로 y 높이로 직접 투영)
    if (kind == 3) {
      if (pt.z < zRr + 0.04 && rn.z < -0.35 && pt.y > 1.02 && pt.y < 1.62) {
        highp float dR = sdRBox2(vec2(ax, pt.y - 1.33), vec2(0.57, 0.24), 0.065);
        glassMask = max(glassMask, aaFill(dR));
        fritMask = max(fritMask, aaStroke(dR, 0.026) * aaFill(dR - 0.010));
      }
    } else if (pt.z > zWr - 0.04 && pt.z < zRr + 0.04 && rn.z < -0.22 && rn.y > 0.05) {
      highp float uR = (zRr - pt.z) / max(0.1, zRr - zWr);
      float padSide = kind == 0 || kind == 4 ? 0.095 : 0.105;
      highp float halfW = mix(wRoof - padSide, wBodyH - padSide - 0.04, clamp(uR, 0.0, 1.0));
      highp float dR = sdRBox2(vec2(ax, uR - 0.50), vec2(halfW, 0.43), 0.055);
      glassMask = max(glassMask, aaFill(dR));
      fritMask = max(fritMask, aaStroke(dR, 0.030) * aaFill(dR - 0.012));
    }

    // 옆유리 (z-y 평면 투영, 실제 창 모양 + 얇은 크롬 테 + 검은 B필러)
    if (abs(rn.x) > 0.42 && pt.z > zWr - 0.05 && pt.z < zWf + 0.05) {
      highp vec2 zy = vec2(pt.z, pt.y);
      highp float dSide = 1.0;
      if (kind == 0) {
        // 그랜저 GN7: 매끈한 세단 DLO + C필러 오페라 글래스
        highp float dMain = sdQuad2(zy, vec2(-1.02, 1.00), vec2(0.84, 0.97), vec2(0.14, 1.35), vec2(-0.92, 1.33), 0.032);
        highp float dOp = sdQuad2(zy, vec2(-1.46, 1.02), vec2(-1.14, 1.00), vec2(-1.02, 1.31), vec2(-1.24, 1.24), 0.025);
        dSide = min(dMain, dOp);
      } else if (kind == 1) {
        // 쏘렌토 MQ4: SUV DLO + 뒤쪽 살짝 올라가는 벨트라인
        dSide = sdQuad2(zy, vec2(-1.92, 1.18), vec2(0.86, 1.12), vec2(0.24, 1.54), vec2(-1.82, 1.54), 0.035);
      } else if (kind == 2) {
        // 카니발 KA4: 길고 웅장한 MPV 옆유리
        dSide = sdQuad2(zy, vec2(-2.22, 1.14), vec2(1.18, 1.10), vec2(0.42, 1.61), vec2(-2.06, 1.62), 0.035);
      } else if (kind == 3) {
        // 레이: 높고 둥그스름한 박스형 창문
        dSide = sdQuad2(zy, vec2(-1.54, 1.00), vec2(1.06, 0.97), vec2(0.46, 1.56), vec2(-1.48, 1.58), 0.045);
      } else {
        // 쏘나타 택시 DN8: 뒤로 날렵하게 좁아지는 패스트백 쿠페형 DLO
        dSide = sdQuad2(zy, vec2(-1.42, 0.99), vec2(0.80, 0.93), vec2(0.10, 1.34), vec2(-0.88, 1.32), 0.034);
      }
      float sm = aaFill(dSide);
      glassMask = max(glassMask, sm);
      // 크롬 창 테두리 (레이 제외)
      if (kind != 3) {
        chromeMask = max(chromeMask, aaStroke(dSide - 0.008, 0.016));
      } else {
        blackTrim = max(blackTrim, aaStroke(dSide - 0.006, 0.018));
      }
      // B필러 (검은 유광), SUV/미니밴 C필러·카니발 크롬 핀
      if (sm > 0.05) {
        float zB = kind == 3 ? 0.16 : (kind == 2 ? 0.24 : -0.10);
        float bP = aaStroke(pt.z - zB, 0.095);
        blackTrim = max(blackTrim, bP * sm);
        if (kind == 1) {
          float cP = aaStroke(pt.z - (-1.08), 0.085);
          blackTrim = max(blackTrim, cP * sm);
          // 쏘렌토 C필러 하단 날렵한 실버 장식 핀
          float fin = aaFill(sdQuad2(zy, vec2(-1.42, 1.15), vec2(-1.14, 1.14), vec2(-1.20, 1.22), vec2(-1.38, 1.20), 0.01));
          chromeMask = max(chromeMask, fin * sm);
        } else if (kind == 2) {
          // 카니발 시그니처 크롬 C필러 핀 (미세 가로 결)
          float cFin = aaFill(sdQuad2(zy, vec2(-1.26, 1.11), vec2(-1.13, 1.11), vec2(-1.03, 1.62), vec2(-1.15, 1.62), 0.012));
          float finTex = 0.85 + 0.15 * band(pt.y * 42.0, 0.30, 0.70, max(grain * 42.0, 0.04));
          chromeMask = max(chromeMask, cFin * sm * finTex);
        } else if (kind == 3) {
          float cP = aaStroke(pt.z - (-0.82), 0.080);
          blackTrim = max(blackTrim, cP * sm);
        }
      }
    }

    // 유리 적용 (어두운 실내 실루엣 + 하늘 반사)
    if (glassMask > 0.01) {
      vec3 cab = cabinHint(pt, vViewLoc, rn, kind);
      vec3 gCol = mix(vec3(0.010, 0.014, 0.020), cab, 0.72);
      gCol = mix(gCol, vec3(0.008, 0.009, 0.011), fritMask * 0.85);
      col = mix(col, gCol, glassMask);
      cGlass = mix(cGlass, 1.0, glassMask);
      cCoat = mix(cCoat, 1.0, glassMask);
      cRough = mix(cRough, 0.035, glassMask);
    }
    if (blackTrim > 0.01) {
      col = mix(col, vec3(0.016, 0.018, 0.022), blackTrim);
      cGlass = mix(cGlass, 0.0, blackTrim);
      cCoat = mix(cCoat, 0.88, blackTrim);
      cRough = mix(cRough, 0.08, blackTrim);
    }
    if (chromeMask > 0.01) {
      col = mix(col, vec3(0.76, 0.79, 0.84), chromeMask);
      cGlass = mix(cGlass, 0.0, chromeMask);
      cMetal = mix(cMetal, 0.94, chromeMask);
      cCoat = mix(cCoat, 0.95, chromeMask);
      cRough = mix(cRough, 0.08, chromeMask);
    }

    // 2. 문틈, 주유구, 카니발 슬라이딩 레일, 보닛 옆선 (1픽셀 아래 자동 페이드)
    if (abs(rn.x) > 0.50 && glassMask < 0.3 && pt.y > 0.22) {
      float zF = kind == 3 ? 0.90 : (kind == 2 ? 1.12 : 0.80);
      float zB = kind == 3 ? 0.16 : (kind == 2 ? 0.24 : -0.10);
      float zR = kind == 3 ? -0.82 : (kind == 2 ? -1.16 : -1.04);
      float yBeltLim = kind == 0 || kind == 4 ? 0.98 : (kind == 3 ? 0.98 : 1.14);
      float inDoor = step(pt.y, yBeltLim);
      float gap = max(aaStroke(pt.z - zF, 0.007), max(aaStroke(pt.z - zB, 0.009), aaStroke(pt.z - zR, 0.007))) * inDoor;
      // 카니발 슬라이딩 도어 레일 홈
      if (kind == 2 && pt.z < -1.16 && pt.z > -2.36) {
        gap = max(gap, aaStroke(pt.y - 1.07, 0.014));
      }
      // 주유구 뚜껑 (+x 왼쪽 뒤 휀더)
      if (pt.x > 0.0) {
        float fuelY = kind == 0 || kind == 4 ? 0.84 : 0.98;
        float fuelZ = zR - 0.36;
        float fuel = aaStroke(sdRBox2(vec2(pt.z - fuelZ, pt.y - fuelY), vec2(0.085, 0.072), 0.02), 0.006);
        gap = max(gap, fuel * 0.72);
      }
      col *= (1.0 - gap * 0.65);
    }
    // 보닛 파팅 라인 & 쏘나타 보닛 옆선 DRL 등줄
    if (rn.y > 0.45 && pt.z > zWf) {
      float hEdge = kind == 3 ? 0.64 : (kind == 2 ? 0.80 : 0.76);
      float seam = aaStroke(ax - hEdge, 0.007) * smoothstep(zWf, zWf + 0.15, pt.z);
      col *= (1.0 - seam * 0.45);
      // 쏘나타 DN8: 전조등 외곽에서 보닛 옆을 타고 A필러까지 이어지는 히든 라이팅 주간등 줄!
      if (kind == 4) {
        highp float dStrip = sdSeg2(vec2(ax, pt.z), vec2(0.79, 2.34), vec2(0.74, 1.02));
        float blade = aaFill(dStrip - 0.012);
        if (blade > 0.01) {
          float fadeUp = smoothstep(1.22, 2.10, pt.z);
          col = mix(col, mix(vec3(0.78, 0.81, 0.86), vec3(0.98, 0.99, 1.0), fadeUp), blade);
          cMetal = mix(cMetal, 0.90, blade * (1.0 - fadeUp));
          cEmit += vec3(1.15, 1.20, 1.30) * blade * fadeUp * (0.68 + uNight * 0.65);
        }
      }
    }

    // 택시 옆면 간결한 서울 택시 띠와 단순 기하 표식 (상표 없음)
    if (kind == 4 && abs(rn.x) > 0.65 && glassMask < 0.2) {
      float stripe = aaStroke(pt.y - 0.56, 0.044) * step(-1.18, pt.z) * step(pt.z, 0.96);
      float barA = aaFill(sdRBox2(vec2(pt.z - 0.28, pt.y - 0.69), vec2(0.16, 0.026), 0.005));
      float barCut = aaStroke(pt.z - 0.28, 0.024) + aaStroke(pt.y - 0.69, 0.016);
      float badge = barA * (1.0 - clamp(barCut, 0.0, 1.0));
      vec3 sCol = pick < 0.34 ? ${rgb("#F2EFEA")} : ${rgb("#E06B22")};
      col = mix(col, sCol, clamp(stripe * 0.90 + badge * 0.86, 0.0, 1.0));
    }

    // 3. 전면부: 그릴, 어두운 유리 전조등(내부 렌즈 + 주간등), 번호판 (x-y 투영)
    if (rn.z > 0.30 && pt.z > 1.0) {
      highp vec2 xy = vec2(ax, pt.y);
      highp vec2 xys = vec2(pt.x, pt.y);

      if (kind == 0) {
        // 그랜저 GN7: 차폭 전체 일자 LED 주간등 + 넓고 어두운 마름모 파라메트릭 그릴 + 양옆 묻힌 사각 전조등
        highp float dGrille = sdQuad2(xy, vec2(0.0, 0.23), vec2(0.81, 0.25), vec2(0.83, 0.615), vec2(0.0, 0.625), 0.036);
        float gm = aaFill(dGrille);
        if (gm > 0.01) {
          // 진짜 45도 기울어진 가로형 파라메트릭 마름모 금속 격자선 (L1 노름 = 마름모!)
          highp vec2 mp = vec2(pt.x * 9.5, pt.y * 19.0);
          highp float dDia = abs(fract(mp.x) - 0.5) + abs(fract(mp.y) - 0.5);
          float wire = aaStroke(dDia - 0.44, 0.090, 20.0);
          float depthSh = 0.62 + 0.38 * smoothstep(0.61, 0.25, pt.y);
          vec3 gCol = mix(vec3(0.008, 0.010, 0.013), vec3(0.15, 0.16, 0.18) * depthSh, wire);
          col = mix(col, gCol, gm);
          cCoat = mix(cCoat, 0.68, gm); cMetal = mix(cMetal, 0.80 * wire, gm); cRough = mix(cRough, 0.16, gm);
        }
        // 하단 미세 다크크롬 범퍼 립
        float lipG = aaFill(sdRBox2(xy - vec2(0.0, 0.23), vec2(0.76, 0.011), 0.005));
        col = mix(col, vec3(0.32, 0.34, 0.38), lipG); cMetal = mix(cMetal, 0.88, lipG);
        // 그릴 양옆에 묻힌 전조등 (어두운 스모크 유리 + 세로 3구 LED 큐브 + 다크크롬 베젤)
        highp float dLamp = sdRBox2(xy - vec2(0.67, 0.470), vec2(0.112, 0.108), 0.025);
        float lm = aaFill(dLamp);
        if (lm > 0.01) {
          vec3 lCol = vec3(0.012, 0.015, 0.020);
          float bezel = aaStroke(dLamp + 0.007, 0.011);
          lCol = mix(lCol, vec3(0.28, 0.30, 0.35), bezel);
          highp vec2 lp = xy - vec2(0.67, 0.470);
          float c1 = aaFill(sdRBox2(lp - vec2(0.0, 0.048), vec2(0.050, 0.019), 0.007));
          float c2 = aaFill(sdRBox2(lp, vec2(0.050, 0.019), 0.007));
          float c3 = aaFill(sdRBox2(lp - vec2(0.0, -0.048), vec2(0.050, 0.019), 0.007));
          float cells = clamp(c1 + c2 + c3, 0.0, 1.0);
          float core = clamp(
            aaFill(sdRBox2(lp - vec2(0.0, 0.048), vec2(0.030, 0.010), 0.004)) +
            aaFill(sdRBox2(lp, vec2(0.030, 0.010), 0.004)) +
            aaFill(sdRBox2(lp - vec2(0.0, -0.048), vec2(0.030, 0.010), 0.004)), 0.0, 1.0);
          lCol = mix(lCol, vec3(0.11, 0.13, 0.16), cells);
          lCol = mix(lCol, vec3(0.32, 0.36, 0.42), core);
          col = mix(col, lCol, lm);
          cCoat = mix(cCoat, 1.0, lm); cGlass = mix(cGlass, 0.88, lm); cRough = mix(cRough, 0.035, lm);
          cEmit += vec3(3.6, 3.45, 3.10) * core * lm * (0.04 + uNight * 1.45);
        }
        // 차폭 전체를 가로지르는 가는 LED 일자 주간등 (보닛 앞턱 바로 아래 어두운 홈 안)
        float drlSlot = aaFill(sdRBox2(xy - vec2(0.0, 0.654), vec2(0.86, 0.017), 0.008));
        float drl = aaFill(sdRBox2(xy - vec2(0.0, 0.654), vec2(0.845, 0.0085), 0.004));
        if (drlSlot > 0.01) {
          col = mix(col, vec3(0.014, 0.017, 0.021), drlSlot);
          float turnSide = (pt.x > 0.52 && leftOn > 0.5) || (pt.x < -0.52 && rightOn > 0.5) ? blink : 0.0;
          vec3 dCol = mix(vec3(0.95, 0.97, 1.0), vec3(1.0, 0.52, 0.04), turnSide);
          col = mix(col, dCol, drl);
          cCoat = mix(cCoat, 1.0, drlSlot); cRough = mix(cRough, 0.04, drlSlot);
          cEmit += mix(vec3(1.25, 1.30, 1.42), vec3(3.2, 1.35, 0.05), turnSide) * drl * (0.78 + uNight * 0.72);
        }
        // 전면 번호판
        highp float dPl = sdRBox2(xys - vec2(0.0, 0.355), vec2(0.26, 0.056), 0.006);
        float pm = aaFill(dPl);
        if (pm > 0.01) {
          vec3 pe; vec3 pc = drawPlate((xys - vec2(-0.26, 0.299)) / vec2(0.52, 0.112), kind, pick, pe);
          col = mix(col, pc, pm); cCoat = mix(cCoat, 0.25, pm); cEmit = mix(cEmit, pe, pm);
        }
      } else if (kind == 1) {
        // 쏘렌토 MQ4 FL: 중앙이 살짝 오목한 타이거노즈 그릴 + 세로 4구 전조등 + 가는 L 스타맵 주간등
        highp float pinch = 0.022 * exp(-ax * ax * 18.0);
        highp float dGrille = sdQuad2(vec2(ax, pt.y + pinch), vec2(0.0, 0.65), vec2(0.47, 0.67), vec2(0.54, 0.915), vec2(0.0, 0.91), 0.032);
        float gm = aaFill(dGrille);
        if (gm > 0.01) {
          highp vec2 mp = vec2(pt.x * 16.0, pt.y * 26.0);
          float gx = aaStroke(fract(mp.x + 0.5 * floor(mp.y)) - 0.5, 0.14, 16.0);
          float gy = aaStroke(fract(mp.y) - 0.5, 0.16, 26.0);
          float mesh = max(gx, gy);
          col = mix(col, mix(vec3(0.008, 0.010, 0.013), vec3(0.068, 0.072, 0.080), mesh * 0.7), gm);
          cCoat = mix(cCoat, 0.45, gm); cRough = mix(cRough, 0.28, gm);
        }
        // 타이거노즈 상/하단 다크크롬 테두리
        float gTrim = aaStroke(dGrille, 0.013);
        col = mix(col, vec3(0.32, 0.35, 0.39), gTrim * 0.85); cMetal = mix(cMetal, 0.8, gTrim);
        // 하단 범퍼 에어인테이크 + 좌우 세로 에어커튼 + 실버 스키드플레이트
        float lowIn = aaFill(sdRBox2(xy - vec2(0.0, 0.40), vec2(0.52, 0.090), 0.024));
        float airCurt = aaFill(sdRBox2(xy - vec2(0.74, 0.42), vec2(0.042, 0.085), 0.014));
        float skid = aaFill(sdRBox2(xy - vec2(0.0, 0.285), vec2(0.54, 0.034), 0.012));
        col = mix(col, vec3(0.014, 0.016, 0.020), max(lowIn, airCurt));
        col = mix(col, vec3(0.62, 0.65, 0.69), skid); cMetal = mix(cMetal, 0.78, skid);
        // 세로로 긴 사각 전조등 묶음 (어두운 스모크 유리 + 세로 4구 큐브 렌즈 + 가는 스타맵 주간등)
        highp float dLamp = sdQuad2(xy, vec2(0.59, 0.66), vec2(0.76, 0.67), vec2(0.80, 0.93), vec2(0.58, 0.92), 0.024);
        float lm = aaFill(dLamp);
        if (lm > 0.01) {
          vec3 lCol = vec3(0.012, 0.015, 0.020);
          highp vec2 lp = xy - vec2(0.68, 0.79);
          float cells = 0.0, cores = 0.0;
          for (int ci = 0; ci < 4; ci++) {
            float cy = -0.075 + float(ci) * 0.050;
            cells = max(cells, aaFill(sdRBox2(lp - vec2(-0.018, cy), vec2(0.032, 0.016), 0.005)));
            cores = max(cores, aaFill(sdRBox2(lp - vec2(-0.018, cy), vec2(0.018, 0.009), 0.003)));
          }
          lCol = mix(lCol, vec3(0.11, 0.13, 0.16), cells);
          lCol = mix(lCol, vec3(0.32, 0.36, 0.42), cores);
          // 가는 L자 스타맵 주간등 (두께 0.009m!)
          float drlV = aaFill(sdSeg2(lp, vec2(0.055, -0.095), vec2(0.068, 0.110)) - 0.007);
          float drlH = aaFill(sdSeg2(lp, vec2(0.068, 0.110), vec2(-0.088, 0.102)) - 0.007);
          float drl = max(drlV, drlH);
          float turnOn = ((pt.x > 0.0 && leftOn > 0.5) || (pt.x < 0.0 && rightOn > 0.5)) ? blink : 0.0;
          vec3 drlC = mix(vec3(0.98, 0.88, 0.72), vec3(1.0, 0.50, 0.04), turnOn);
          lCol = mix(lCol, drlC, drl);
          col = mix(col, lCol, lm);
          cCoat = mix(cCoat, 1.0, lm); cGlass = mix(cGlass, 0.88, lm); cRough = mix(cRough, 0.035, lm);
          cEmit += vec3(3.6, 3.45, 3.10) * cores * lm * (0.04 + uNight * 1.45);
          cEmit += mix(vec3(1.18, 0.88, 0.48), vec3(3.2, 1.30, 0.04), turnOn) * drl * lm * (0.72 + uNight * 0.75);
        }
        highp float dPl = sdRBox2(xys - vec2(0.0, 0.42), vec2(0.26, 0.056), 0.006);
        float pm = aaFill(dPl);
        if (pm > 0.01) {
          vec3 pe; vec3 pc = drawPlate((xys - vec2(-0.26, 0.364)) / vec2(0.52, 0.112), kind, pick, pe);
          col = mix(col, pc, pm); cCoat = mix(cCoat, 0.25, pm); cEmit = mix(cEmit, pe, pm);
        }
      } else if (kind == 2) {
        // 카니발 KA4: 넓은 금속 마름모 그릴 + 가로 전조등 + 계단식 주간등 + 하단 인테이크
        highp float dGrille = sdQuad2(xy, vec2(0.0, 0.62), vec2(0.50, 0.64), vec2(0.58, 0.90), vec2(0.0, 0.89), 0.028);
        float gm = aaFill(dGrille);
        if (gm > 0.01) {
          highp vec2 mp = vec2(pt.x * 11.0, pt.y * 15.0);
          highp float dDia = abs(fract(mp.x) - 0.5) + abs(fract(mp.y) - 0.5);
          float wire = aaStroke(dDia - 0.44, 0.10, 18.0);
          col = mix(col, mix(vec3(0.010, 0.012, 0.015), vec3(0.30, 0.32, 0.36), wire * 0.88), gm);
          cMetal = mix(cMetal, 0.84 * wire, gm); cCoat = mix(cCoat, 0.72, gm);
        }
        float crLip = aaStroke(dGrille, 0.015);
        col = mix(col, vec3(0.76, 0.79, 0.84), crLip); cMetal = mix(cMetal, 0.9, crLip);
        float lowIn = aaFill(sdRBox2(xy - vec2(0.0, 0.34), vec2(0.62, 0.080), 0.02));
        float fogV = aaFill(sdQuad2(xy, vec2(0.64, 0.28), vec2(0.84, 0.30), vec2(0.82, 0.42), vec2(0.68, 0.38), 0.015));
        col = mix(col, vec3(0.014, 0.016, 0.020), max(lowIn, fogV));
        // 가로로 긴 전조등 (어두운 유리 + 2구 프로젝터 + 가는 Z 주간등)
        highp float dLamp = sdQuad2(xy, vec2(0.56, 0.76), vec2(0.86, 0.79), vec2(0.88, 0.90), vec2(0.56, 0.89), 0.018);
        float lm = aaFill(dLamp);
        if (lm > 0.01) {
          vec3 lCol = vec3(0.012, 0.015, 0.020);
          float c1 = aaFill(sdRBox2(xy - vec2(0.66, 0.84), vec2(0.032, 0.020), 0.006));
          float c2 = aaFill(sdRBox2(xy - vec2(0.76, 0.848), vec2(0.032, 0.020), 0.006));
          float cells = max(c1, c2);
          float drl1 = aaFill(sdSeg2(xy, vec2(0.57, 0.78), vec2(0.72, 0.79)) - 0.007);
          float drl2 = aaFill(sdSeg2(xy, vec2(0.72, 0.79), vec2(0.85, 0.82)) - 0.007);
          float drl = max(drl1, drl2);
          lCol = mix(lCol, vec3(0.28, 0.32, 0.38), cells);
          lCol = mix(lCol, vec3(0.96, 0.98, 1.0), drl);
          col = mix(col, lCol, lm);
          cCoat = mix(cCoat, 1.0, lm); cGlass = mix(cGlass, 0.88, lm); cRough = mix(cRough, 0.035, lm);
          cEmit += vec3(3.5, 3.35, 3.0) * cells * lm * (0.05 + uNight * 1.40);
          cEmit += vec3(1.2, 1.25, 1.35) * drl * lm * (0.72 + uNight * 0.72);
        }
        highp float dPl = sdRBox2(xys - vec2(0.0, 0.42), vec2(0.26, 0.056), 0.006);
        float pm = aaFill(dPl);
        if (pm > 0.01) {
          vec3 pe; vec3 pc = drawPlate((xys - vec2(-0.26, 0.364)) / vec2(0.52, 0.112), kind, pick, pe);
          col = mix(col, pc, pm); cCoat = mix(cCoat, 0.25, pm); cEmit = mix(cEmit, pe, pm);
        }
      } else if (kind == 3) {
        // 레이: 둥그스름한 세로 전조등(어두운 유리 + 원형 프로젝터 + 가는 주간등) + 작은 그릴
        highp float dUpBar = sdRBox2(xy - vec2(0.0, 0.73), vec2(0.43, 0.036), 0.018);
        highp float dLowG = sdRBox2(xy - vec2(0.0, 0.36), vec2(0.42, 0.072), 0.030);
        float gm = max(aaFill(dUpBar), aaFill(dLowG));
        if (gm > 0.01) {
          float gPat = band(pt.x * 24.0, 0.30, 0.70, max(grain * 24.0, 0.04));
          col = mix(col, mix(vec3(0.012, 0.014, 0.018), vec3(0.045, 0.049, 0.055), gPat * 0.55), gm);
          cCoat = mix(cCoat, 0.42, gm);
        }
        float fogR = aaFill(sdRBox2(xy - vec2(0.58, 0.38), vec2(0.032, 0.058), 0.016));
        col = mix(col, vec3(0.025, 0.028, 0.034), fogR);
        highp float dLamp = sdRBox2(xy - vec2(0.56, 0.67), vec2(0.112, 0.128), 0.052);
        float lm = aaFill(dLamp);
        if (lm > 0.01) {
          vec3 lCol = vec3(0.016, 0.020, 0.026);
          float bowl = aaFill(length(xy - vec2(0.56, 0.67)) - 0.056);
          float core = aaFill(length(xy - vec2(0.56, 0.67)) - 0.032);
          float ring = aaStroke(length(xy - vec2(0.56, 0.67)) - 0.058, 0.008);
          float drl = aaStroke(dLamp + 0.014, 0.008) * step(0.54, xy.x);
          lCol = mix(lCol, vec3(0.16, 0.19, 0.23), bowl);
          lCol = mix(lCol, vec3(0.42, 0.46, 0.52), max(core, ring));
          lCol = mix(lCol, vec3(0.95, 0.97, 1.0), drl);
          col = mix(col, lCol, lm);
          cCoat = mix(cCoat, 1.0, lm); cGlass = mix(cGlass, 0.88, lm); cRough = mix(cRough, 0.035, lm);
          cEmit += vec3(3.3, 3.15, 2.85) * core * lm * (0.05 + uNight * 1.40);
          cEmit += vec3(1.15, 1.20, 1.30) * drl * lm * (0.70 + uNight * 0.68);
        }
        highp float dPl = sdRBox2(xys - vec2(0.0, 0.34), vec2(0.24, 0.054), 0.006);
        float pm = aaFill(dPl);
        if (pm > 0.01) {
          vec3 pe; vec3 pc = drawPlate((xys - vec2(-0.24, 0.286)) / vec2(0.48, 0.108), kind, pick, pe);
          col = mix(col, pc, pm); cCoat = mix(cCoat, 0.25, pm); cEmit = mix(cEmit, pe, pm);
        }
      } else {
        // 쏘나타 택시 DN8: 넓은 어두운 육각 그릴 + 얇게 째진 전조등 + 위로 올라가는 주간등
        highp float dGrille = sdQuad2(xy, vec2(0.0, 0.25), vec2(0.58, 0.33), vec2(0.46, 0.54), vec2(0.0, 0.56), 0.030);
        float gm = aaFill(dGrille);
        if (gm > 0.01) {
          highp vec2 mp = vec2(pt.x * 11.5, pt.y * 20.0);
          highp float dDia = abs(fract(mp.x) - 0.5) + abs(fract(mp.y) - 0.5);
          float wire = aaStroke(dDia - 0.44, 0.095, 21.0);
          col = mix(col, mix(vec3(0.008, 0.010, 0.013), vec3(0.095, 0.100, 0.112), wire), gm);
          cCoat = mix(cCoat, 0.55, gm);
        }
        float vent = aaFill(sdQuad2(xy, vec2(0.62, 0.25), vec2(0.80, 0.27), vec2(0.76, 0.38), vec2(0.58, 0.37), 0.018));
        col = mix(col, vec3(0.012, 0.014, 0.018), vent);
        // 얇게 째진 전조등
        highp float dLamp = sdQuad2(xy, vec2(0.48, 0.54), vec2(0.82, 0.60), vec2(0.80, 0.67), vec2(0.52, 0.63), 0.016);
        float lm = aaFill(dLamp);
        if (lm > 0.01) {
          vec3 lCol = vec3(0.012, 0.015, 0.022);
          float p1 = aaFill(length(xy - vec2(0.60, 0.595)) - 0.022);
          float p2 = aaFill(length(xy - vec2(0.69, 0.612)) - 0.022);
          float p3 = aaFill(length(xy - vec2(0.77, 0.628)) - 0.020);
          float cells = clamp(p1 + p2 + p3, 0.0, 1.0);
          float drl = aaFill(sdSeg2(xy, vec2(0.49, 0.562), vec2(0.80, 0.648)) - 0.007);
          lCol = mix(lCol, vec3(0.32, 0.36, 0.42), cells);
          lCol = mix(lCol, vec3(0.96, 0.98, 1.0), drl);
          col = mix(col, lCol, lm);
          cCoat = mix(cCoat, 1.0, lm); cGlass = mix(cGlass, 0.88, lm); cRough = mix(cRough, 0.035, lm);
          cEmit += vec3(3.5, 3.35, 3.0) * cells * lm * (0.05 + uNight * 1.40);
          cEmit += vec3(1.2, 1.25, 1.35) * drl * lm * (0.72 + uNight * 0.72);
        }
        highp float dPl = sdRBox2(xys - vec2(0.0, 0.35), vec2(0.26, 0.056), 0.006);
        float pm = aaFill(dPl);
        if (pm > 0.01) {
          vec3 pe; vec3 pc = drawPlate((xys - vec2(-0.26, 0.294)) / vec2(0.52, 0.112), kind, pick, pe);
          col = mix(col, pc, pm); cCoat = mix(cCoat, 0.25, pm); cEmit = mix(cEmit, pe, pm);
        }
      }
    }

    // 4. 후면부: 어두운 루비 유리 후미등 + 선명한 LED 가이드 + 다크 가니시 + 디퓨저 + 번호판
    if (rn.z < -0.35 && pt.z < -1.0 && glassMask < 0.2) {
      highp vec2 xy = vec2(ax, pt.y);
      highp vec2 xys = vec2(pt.x, pt.y);
      float diffH = kind == 0 || kind == 4 ? 0.36 : 0.40;
      float diffM = 1.0 - smoothstep(diffH - 0.01, diffH + 0.01, pt.y);
      col = mix(col, vec3(0.018, 0.020, 0.024), diffM * 0.94);
      // 하단 리플렉터 반사판 & 은색 디퓨저/머플러 가니시
      float refl = aaFill(sdRBox2(xy - vec2(kind == 3 ? 0.58 : 0.68, diffH + 0.05), vec2(0.095, 0.014), 0.006));
      col = mix(col, vec3(0.38, 0.015, 0.015), refl * 0.90);
      if (kind != 3) {
        float exh = aaStroke(sdRBox2(xy - vec2(0.56, diffH - 0.07), vec2(0.11, 0.028), 0.012), 0.010);
        col = mix(col, vec3(0.62, 0.65, 0.70), exh * 0.85); cMetal = mix(cMetal, 0.85, exh);
      }

      // 그랜저·쏘나타 후면 유광 블랙 가니시 띠
      if (kind == 0) {
        float bandG = aaFill(sdRBox2(xy - vec2(0.0, 0.935), vec2(0.86, 0.055), 0.014));
        col = mix(col, vec3(0.014, 0.016, 0.020), bandG * 0.95);
        cCoat = mix(cCoat, 0.98, bandG);
      }

      float tm = 0.0, ledBlade = 0.0, turnMask = 0.0;
      if (kind == 0) {
        // 그랜저 GN7: 좌우 전체를 가로지르는 가는 수평 LED 후미등
        highp float dH = sdRBox2(xy - vec2(0.0, 0.945), vec2(0.84, 0.024), 0.010);
        tm = aaFill(dH);
        ledBlade = aaFill(sdRBox2(xy - vec2(0.0, 0.948), vec2(0.82, 0.008), 0.004));
        turnMask = aaFill(sdRBox2(xy - vec2(0.68, 0.925), vec2(0.12, 0.007), 0.004));
      } else if (kind == 1) {
        // 쏘렌토 MQ4: 어두운 유리 덮개 안에 세로 두 줄 LED 후미등!
        highp float dH = sdRBox2(xy - vec2(0.73, 0.98), vec2(0.115, 0.145), 0.024);
        tm = aaFill(dH);
        float b1 = aaFill(sdRBox2(xy - vec2(0.685, 0.98), vec2(0.016, 0.115), 0.007));
        float b2 = aaFill(sdRBox2(xy - vec2(0.775, 0.98), vec2(0.016, 0.115), 0.007));
        float topLink = aaFill(sdRBox2(xy - vec2(0.73, 1.090), vec2(0.062, 0.011), 0.005));
        ledBlade = clamp(b1 + b2 + topLink, 0.0, 1.0);
        turnMask = aaFill(sdRBox2(xy - vec2(0.73, 0.865), vec2(0.075, 0.013), 0.005));
      } else if (kind == 2) {
        // 카니발 KA4: 좌우가 이어진 수평 LED 후미등
        highp float dH = sdRBox2(xy - vec2(0.0, 1.015), vec2(0.88, 0.038), 0.014);
        tm = aaFill(dH);
        ledBlade = aaFill(sdRBox2(xy - vec2(0.0, 1.020), vec2(0.85, 0.012), 0.005));
        turnMask = aaFill(sdRBox2(xy - vec2(0.74, 0.992), vec2(0.10, 0.010), 0.004));
      } else if (kind == 3) {
        // 레이: 둥그스름한 세로 후미등 (벨트라인 아래 깔끔히 배치)
        highp float dH = sdRBox2(xy - vec2(0.63, 0.82), vec2(0.092, 0.145), 0.038);
        tm = aaFill(dH);
        ledBlade = aaStroke(dH + 0.020, 0.018);
        turnMask = aaFill(sdRBox2(xy - vec2(0.63, 0.72), vec2(0.050, 0.022), 0.008));
      } else {
        // 쏘나타 DN8: 좌우 이어진 C자형 후미등
        highp float dBar = sdRBox2(xy - vec2(0.0, 0.88), vec2(0.82, 0.030), 0.012);
        highp float dHook = sdRBox2(xy - vec2(0.76, 0.925), vec2(0.062, 0.065), 0.016);
        tm = aaFill(min(dBar, dHook));
        float bMain = aaFill(sdRBox2(xy - vec2(0.0, 0.88), vec2(0.80, 0.010), 0.005));
        float bUp = aaFill(sdRBox2(xy - vec2(0.79, 0.925), vec2(0.012, 0.055), 0.005));
        ledBlade = max(bMain, bUp);
        turnMask = aaFill(sdRBox2(xy - vec2(0.70, 0.86), vec2(0.08, 0.009), 0.004));
      }

      if (tm > 0.01) {
        // 어두운 스모크 루비 하우징 + 선명한 내부 LED 광원만 밝게!
        vec3 tCol = mix(vec3(0.028, 0.003, 0.004), vec3(0.42, 0.006, 0.006), ledBlade);
        col = mix(col, tCol, tm);
        cCoat = mix(cCoat, 1.0, tm); cGlass = mix(cGlass, 0.80, tm); cRough = mix(cRough, 0.04, tm);
        float lit = 0.06 * ledBlade + uNight * (0.06 + 1.35 * ledBlade) + brakeOn * (0.08 + 1.45 * ledBlade);
        cEmit += vec3(1.75, 0.006, 0.005) * lit * tm;
        float tOn = ((pt.x > 0.0 && leftOn > 0.5) || (pt.x < 0.0 && rightOn > 0.5)) ? blink : 0.0;
        cEmit += vec3(3.0, 1.25, 0.04) * turnMask * tOn * tm;
      }

      // 뒤 번호판
      float pyR = kind == 0 ? 0.50 : kind == 4 ? 0.52 : kind == 3 ? 0.62 : 0.72;
      highp float dPlR = sdRBox2(xys - vec2(0.0, pyR), vec2(0.26, 0.056), 0.006);
      float pmR = aaFill(dPlR);
      if (pmR > 0.01) {
        vec3 pe; vec3 pc = drawPlate((vec2(-pt.x, pt.y) - vec2(-0.26, pyR - 0.056)) / vec2(0.52, 0.112), kind, pick, pe);
        col = mix(col, pc, pmR); cCoat = mix(cCoat, 0.25, pmR); cEmit = mix(cEmit, pe, pmR);
      }
    }
  }

  // ── 5: 포터2 캡 전면/측면 유리, 큰 네모 전조등, 검은 아래 범퍼 ─
  if (kind == 5 && part == 0) {
    highp float ax = abs(pt.x);
    float gm = 0.0;
    // 캡 앞유리
    if (rn.z > 0.45 && pt.y > 1.18 && pt.y < 1.90) {
      highp float dW = sdQuad2(vec2(ax, pt.y), vec2(0.0, 1.24), vec2(0.76, 1.24), vec2(0.68, 1.84), vec2(0.0, 1.85), 0.035);
      gm = max(gm, aaFill(dW));
    }
    // 캡 옆유리 (앞쪽이 살짝 내려오는 포터 특유 창 + 뒤 작은 세로창)
    if (abs(rn.x) > 0.55 && pt.y > 1.14 && pt.y < 1.88) {
      highp vec2 zy = vec2(pt.z, pt.y);
      highp float dDoor = sdQuad2(zy, vec2(1.36, 1.24), vec2(2.14, 1.18), vec2(2.04, 1.82), vec2(1.36, 1.82), 0.032);
      highp float dQtr = sdRBox2(zy - vec2(1.16, 1.54), vec2(0.11, 0.27), 0.030);
      gm = max(gm, aaFill(min(dDoor, dQtr)));
    }
    if (gm > 0.01) {
      vec3 cab = cabinHint(pt, vViewLoc, rn, kind);
      col = mix(col, mix(vec3(0.012, 0.016, 0.022), cab, 0.72), gm);
      cGlass = mix(cGlass, 1.0, gm); cCoat = mix(cCoat, 1.0, gm); cRough = mix(cRough, 0.04, gm);
    }
    // 검은 하단 범퍼 (y < 0.62 전면 & 앞모서리)
    if (pt.z > 2.05 && pt.y < 0.64) {
      float bmp = 1.0 - smoothstep(0.58, 0.61, pt.y);
      col = mix(col, vec3(0.028, 0.030, 0.035), bmp);
      cCoat = mix(cCoat, 0.16, bmp); cRough = mix(cRough, 0.56, bmp);
    }
    // 캡 전면: 큰 네모 전조등 + 상단 주황 깜빡이 + 하단 그릴 + 안개등 + 노란 번호판
    if (rn.z > 0.40 && pt.z > 2.20) {
      highp vec2 xy = vec2(ax, pt.y);
      // 얇은 검은 상단 가로 그릴
      float upG = aaFill(sdRBox2(xy - vec2(0.0, 0.88), vec2(0.42, 0.042), 0.014));
      float lowG = aaFill(sdRBox2(xy - vec2(0.0, 0.44), vec2(0.46, 0.085), 0.018));
      col = mix(col, vec3(0.014, 0.016, 0.020), max(upG, lowG));
      // 포터 큰 네모 전조등 (멀티 리플렉터 반사경 + 원형 벌브 + 상단 호박색 방향지시등)
      highp float dLamp = sdRBox2(xy - vec2(0.64, 0.84), vec2(0.145, 0.165), 0.036);
      float lm = aaFill(dLamp);
      if (lm > 0.01) {
        vec3 lCol = vec3(0.08, 0.09, 0.105);
        float bezel = aaStroke(dLamp + 0.007, 0.012);
        float amb = smoothstep(0.915, 0.930, xy.y);
        float bowl = aaFill(length(xy - vec2(0.64, 0.79)) - 0.082);
        float bulb = aaFill(length(xy - vec2(0.64, 0.79)) - 0.044);
        float ring = aaStroke(length(xy - vec2(0.64, 0.79)) - 0.082, 0.010);
        lCol = mix(lCol, vec3(0.32, 0.35, 0.40), max(bowl * 0.75, max(ring, bezel)));
        lCol = mix(lCol, vec3(0.62, 0.66, 0.72), bulb);
        lCol = mix(lCol, vec3(0.72, 0.36, 0.03), amb);
        col = mix(col, lCol, lm);
        cCoat = mix(cCoat, 0.98, lm); cGlass = mix(cGlass, 0.82, lm); cRough = mix(cRough, 0.05, lm);
        cEmit += vec3(3.2, 3.0, 2.55) * bulb * lm * (0.06 + uNight * 1.45);
        float tOn = ((pt.x > 0.0 && leftOn > 0.5) || (pt.x < 0.0 && rightOn > 0.5)) ? blink : 0.0;
        cEmit += vec3(3.0, 1.25, 0.04) * amb * tOn * lm;
      }
      // 검은 범퍼 양끝 안개등
      float fogP = aaFill(sdRBox2(xy - vec2(0.64, 0.44), vec2(0.075, 0.038), 0.014));
      if (fogP > 0.01) {
        col = mix(col, vec3(0.28, 0.31, 0.35), fogP);
        cCoat = mix(cCoat, 0.92, fogP);
        cEmit += vec3(2.4, 2.2, 1.8) * fogP * uNight * 0.55;
      }
      // 노란 번호판
      highp float dPl = sdRBox2(vec2(pt.x, pt.y) - vec2(0.0, 0.44), vec2(0.24, 0.056), 0.006);
      float pm = aaFill(dPl);
      if (pm > 0.01) {
        vec3 pe; vec3 pc = drawPlate((vec2(pt.x, pt.y) - vec2(-0.24, 0.384)) / vec2(0.48, 0.112), kind, pick, pe);
        col = mix(col, pc, pm); cCoat = mix(cCoat, 0.25, pm); cEmit = mix(cEmit, pe, pm);
      }
    }
    // 문틈 + 포터 특유 앞모서리 주황 사이드리피터
    if (abs(rn.x) > 0.65 && gm < 0.2) {
      float gap = max(aaStroke(pt.z - 1.32, 0.009), aaStroke(pt.z - 2.18, 0.009));
      col *= (1.0 - gap * 0.62);
      float rep = aaFill(sdRBox2(vec2(pt.z - 2.02, pt.y - 0.88), vec2(0.036, 0.018), 0.012));
      col = mix(col, vec3(0.76, 0.34, 0.02), rep);
    }
  }
  // 1톤 냉동탑 세로 골판
  if (kind == 5 && part == 11 && abs(rn.x) > 0.75 && pt.y > 0.84 && pt.y < 2.54 && pt.z < 0.86) {
    float rib = band(pt.z * 6.0, 0.42, 0.58, max(grain * 6.0, 0.02));
    col *= (0.94 + 0.06 * rib);
  }

  // ── 6: 뉴 슈퍼 에어로시티 저상버스 (단색, 검은 창틀, 앞/중문, LED, 노선번호) ─
  if (kind == 6 && part == 0) {
    highp float ax = abs(pt.x);
    float gm = 0.0, frameM = 0.0;
    // 앞유리 (크고 살짝 휘며 검은 테두리)
    if (rn.z > 0.45 && pt.y > 1.05 && pt.y < 2.84) {
      highp float dFW = sdRBox2(vec2(ax, pt.y - 1.94), vec2(1.06, 0.80), 0.09);
      gm = max(gm, aaFill(dFW));
      frameM = max(frameM, aaStroke(dFW - 0.012, 0.048));
    }
    // 옆유리 + 앞문(앞바퀴 앞 z=3.90..4.95) + 가운데 문(앞뒤 바퀴 사이 z=-0.45..+0.88) (-x 보도쪽)
    if (abs(rn.x) > 0.55 && pt.z > -5.18 && pt.z < 5.05) {
      highp vec2 zy = vec2(pt.z, pt.y);
      highp float dSW = sdRBox2(zy - vec2(-0.08, 1.92), vec2(5.05, 0.70), 0.04);
      float sw = aaFill(dSW);
      float swFrame = aaStroke(dSW - 0.01, 0.045);
      // 창틀 검은 세로 기둥 & 상단 작은 개폐창 가로바
      float mull = band(pt.z * 0.68, 0.47, 0.53, max(grain * 0.68, 0.012));
      float trans = aaStroke(pt.y - 2.34, 0.024);
      gm = max(gm, sw);
      frameM = max(frameM, max(swFrame, clamp(mull + trans, 0.0, 1.0) * sw));

      // -x 보도쪽 앞문(앞바퀴 앞)과 가운데 문(앞뒤 바퀴 사이)
      if (pt.x < 0.0) {
        highp float dDoorF = sdRBox2(zy - vec2(4.42, 1.48), vec2(0.48, 1.14), 0.03);
        highp float dDoorM = sdRBox2(zy - vec2(0.22, 1.48), vec2(0.64, 1.14), 0.03);
        highp float dDoors = min(dDoorF, dDoorM);
        float dm = aaFill(dDoors);
        float dLeaf = max(aaStroke(pt.z - 4.42, 0.035) * aaFill(dDoorF), aaStroke(pt.z - 0.22, 0.035) * aaFill(dDoorM));
        gm = max(gm, dm);
        frameM = max(frameM, max(aaStroke(dDoors, 0.042), dLeaf));
      }
    }
    // 뒷유리
    if (rn.z < -0.55 && pt.y > 1.56 && pt.y < 2.66) {
      highp float dRW = sdRBox2(vec2(ax, pt.y - 2.12), vec2(1.02, 0.46), 0.06);
      gm = max(gm, aaFill(dRW));
      frameM = max(frameM, aaStroke(dRW - 0.01, 0.045));
    }

    if (gm > 0.01) {
      vec3 cab = cabinHint(pt, vViewLoc, rn, kind);
      col = mix(col, mix(vec3(0.010, 0.014, 0.019), cab, 0.72), gm);
      cGlass = mix(cGlass, 1.0, gm); cCoat = mix(cCoat, 1.0, gm); cRough = mix(cRough, 0.04, gm);
      cEmit += cab * uNight * gm * (1.0 - frameM) * 0.80;
    }
    if (frameM > 0.01) {
      col = mix(col, vec3(0.016, 0.018, 0.021), frameM);
      cGlass = mix(cGlass, 0.0, frameM); cCoat = mix(cCoat, 0.45, frameM); cRough = mix(cRough, 0.26, frameM);
    }

    // 버스 전면: 어두운 범퍼 + 경사 전조등 + 중앙 가로 은색 바(상표 없음) + 번호판 + 큰 노선번호
    if (rn.z > 0.40 && pt.z > 5.0) {
      highp vec2 xy = vec2(ax, pt.y);
      float bmp = 1.0 - smoothstep(0.50, 0.53, pt.y);
      col = mix(col, vec3(0.032, 0.035, 0.040), bmp);
      cCoat = mix(cCoat, 0.18, bmp);
      float barM = aaFill(sdRBox2(xy - vec2(0.0, 0.68), vec2(0.52, 0.018), 0.008));
      col = mix(col, vec3(0.76, 0.79, 0.84), barM); cMetal = mix(cMetal, 0.9, barM);
      // 뉴 슈퍼 에어로시티 특유의 비스듬한 전조등 (어두운 유리 + 2구 렌즈 + 바깥 주황 깜빡이)
      highp float dLamp = sdQuad2(xy, vec2(0.74, 0.50), vec2(1.09, 0.56), vec2(1.11, 0.86), vec2(0.84, 0.76), 0.032);
      float lm = aaFill(dLamp);
      if (lm > 0.01) {
        vec3 lCol = vec3(0.03, 0.034, 0.042);
        float p1 = aaFill(length(xy - vec2(0.90, 0.62)) - 0.068);
        float p2 = aaFill(length(xy - vec2(1.01, 0.72)) - 0.056);
        float amb = aaFill(sdRBox2(xy - vec2(1.05, 0.78), vec2(0.035, 0.065), 0.012));
        lCol = mix(lCol, vec3(0.45, 0.48, 0.54), max(p1, p2));
        lCol = mix(lCol, vec3(0.72, 0.36, 0.04), amb);
        col = mix(col, lCol, lm);
        cCoat = mix(cCoat, 1.0, lm); cGlass = mix(cGlass, 0.85, lm);
        cEmit += vec3(3.3, 3.1, 2.7) * max(p1, p2) * lm * (0.08 + uNight * 1.45);
        float tOn = ((pt.x > 0.0 && leftOn > 0.5) || (pt.x < 0.0 && rightOn > 0.5)) ? blink : 0.0;
        cEmit += vec3(3.0, 1.25, 0.04) * amb * tOn * lm;
      }
      // 노란 번호판
      highp float dPl = sdRBox2(vec2(pt.x, pt.y) - vec2(0.0, 0.42), vec2(0.26, 0.062), 0.006);
      float pm = aaFill(dPl);
      if (pm > 0.01) {
        vec3 pe; vec3 pc = drawPlate((vec2(pt.x, pt.y) - vec2(-0.26, 0.358)) / vec2(0.52, 0.124), kind, pick, pe);
        col = mix(col, pc, pm); cCoat = mix(cCoat, 0.25, pm); cEmit = mix(cEmit, pe, pm);
      }
    }
    // 버스 후면: 세로 후미등, 깜빡이, 번호판, 엔진 루버
    if (rn.z < -0.45 && pt.z < -5.1) {
      highp vec2 xy = vec2(ax, pt.y);
      highp float dTail = sdRBox2(xy - vec2(1.03, 0.96), vec2(0.085, 0.30), 0.022);
      float tm = aaFill(dTail);
      if (tm > 0.01) {
        float amb = smoothstep(1.10, 1.13, xy.y);
        vec3 tCol = mix(vec3(0.24, 0.006, 0.006), vec3(0.56, 0.24, 0.02), amb);
        col = mix(col, tCol, tm);
        cCoat = mix(cCoat, 0.95, tm);
        cEmit += vec3(1.65, 0.008, 0.006) * (1.0 - amb) * tm * (0.10 + uNight * 0.90 + brakeOn * 0.90);
        float tOn = ((pt.x > 0.0 && leftOn > 0.5) || (pt.x < 0.0 && rightOn > 0.5)) ? blink : 0.0;
        cEmit += vec3(3.0, 1.25, 0.04) * amb * tOn * tm;
      }
      highp float dPlR = sdRBox2(vec2(pt.x, pt.y) - vec2(0.0, 0.44), vec2(0.26, 0.062), 0.006);
      float pmR = aaFill(dPlR);
      if (pmR > 0.01) {
        vec3 pe; vec3 pc = drawPlate((vec2(-pt.x, pt.y) - vec2(-0.26, 0.378)) / vec2(0.52, 0.124), kind, pick, pe);
        col = mix(col, pc, pmR); cCoat = mix(cCoat, 0.25, pmR); cEmit = mix(cEmit, pe, pmR);
      }
      if (pt.y > 0.54 && pt.y < 0.84 && ax < 0.78) {
        float louv = band(pt.y * 22.0, 0.35, 0.65, max(grain * 22.0, 0.03));
        col *= (0.62 + 0.38 * louv);
      }
    }
    // 버스 큰 흰색 노선번호 (앞, 옆, 뒤)
    float num = 0.0;
    if (abs(rn.x) > 0.70 && pt.y > 0.62 && pt.y < 1.06 && gm < 0.2) {
      float sx = rn.x > 0.0 ? (-pt.z + 2.05) / 1.15 : (pt.z - 1.10) / 1.15;
      num = max(num, busNumber(vec2(sx, (pt.y - 0.66) / 0.34), pick, 2.9));
    }
    if (rn.z > 0.70 && pt.y > 0.84 && pt.y < 1.04 && ax < 0.48 && gm < 0.2) {
      num = max(num, busNumber(vec2((pt.x + 0.36) / 0.72, (pt.y - 0.86) / 0.15), pick, 6.7));
    }
    if (rn.z < -0.70 && pt.y > 0.90 && pt.y < 1.44 && ax < 0.64 && gm < 0.2) {
      num = max(num, busNumber(vec2((-pt.x + 0.56) / 1.12, (pt.y - 0.96) / 0.40), pick, 2.5));
    }
    col = mix(col, vec3(0.95, 0.96, 0.94), num * 0.94);
  }
} else if (part == 1) {
  vec3 cab = cabinHint(pt, vViewLoc, rn, kind);
  col = mix(vec3(0.010, 0.015, 0.020), cab, 0.68);
  cGlass = 1.0; cCoat = 1.0; cRough = 0.04;
  if (kind == 11 && pt.z > 1.2) col = vec3(.014, .016, .02); // 앞등 덮개
  if (kind == 9 && pt.z > 1.38 && pt.y < 0.76) { // 아벤타도르 전조등 하우징과 주간등
    float drl = smoothstep(0.04, 0.14, abs(pt.x) - 0.52) * smoothstep(0.68, 0.44, pt.y);
    col = mix(vec3(0.018, 0.022, 0.028), vec3(0.92, 0.96, 1.0), drl * 0.78);
    cEmit += vec3(1.45, 1.50, 1.62) * (0.25 + 0.75 * drl) * (0.62 + uNight * 2.15);
  }
} else if (part == 2) {
  if (kind == 9) { // 아벤타도르 원본 휠·타이어 (바깥쪽 타이어는 매트 고무, 안쪽 휠은 단조 알로이)
    vec3 wtx = texture2D(uExotic, vCarUv).rgb;
    float nr = vWheelInfo.z > 0.01 ? length(vec2(pt.y - vWheelInfo.z, pt.z - vWheelInfo.y)) / vWheelInfo.z : 1.0;
    float rim = 1.0 - smoothstep(0.66, 0.74, nr);
    float dark = dot(wtx, vec3(0.3, 0.55, 0.15));
    vec3 tireCol = vec3(0.022, 0.023, 0.026) * (0.76 + 0.32 * sh);
    vec3 rimCol = mix(vec3(0.032, 0.035, 0.040), vec3(0.22, 0.24, 0.28), smoothstep(0.04, 0.26, dark)) * (0.65 + 0.45 * sh);
    col = mix(tireCol, rimCol, rim);
    cMetal = rim * 0.78; cCoat = rim * 0.68; cRough = mix(0.86, 0.22, rim);
  } else {
    // 타이어: 얇은 옆벽 음영 + 고무 질감
    col = vec3(0.022, 0.023, 0.026) * (0.76 + 0.34 * sh);
    if (vWheelInfo.z > 0.01) {
      highp float rad = length(vec2(pt.y - vWheelInfo.z, pt.z - vWheelInfo.y)) / vWheelInfo.z;
      float sideRing = aaStroke(rad - 0.84, 0.032, 1.0 / vWheelInfo.z);
      col *= (1.0 - sideRing * 0.24);
    }
    cRough = 0.86;
  }
} else if (part == 3) {
  if (kind == 10) { // 포르쉐 911 실제 다중 살 알로이 휠
    col = vec3(0.66, 0.69, 0.74) * (0.45 + 0.55 * sh);
    cMetal = 0.92; cCoat = 0.90; cRough = 0.14;
  } else {
  // E. 휠 셰이더: 투톤 5-twin spoke(10살) 알로이 + 어두운 빈틈 + 브레이크 디스크 (회전 연동!)
  vec3 rimCol = vec3(0.58, 0.61, 0.66) * (0.42 + 0.58 * sh);
  cMetal = 0.88; cCoat = 0.82; cRough = 0.14;
  if (vWheelInfo.z > 0.01) {
    highp vec2 wp = vec2(pt.z - vWheelInfo.y, pt.y - vWheelInfo.z);
    highp float nr = length(wp) / vWheelInfo.z;
    highp float ang = atan(wp.y, wp.x);
    float rimMax = kind == 6 || kind == 5 ? 0.54 : (kind == 3 ? 0.62 : (kind == 0 ? 0.70 : (kind == 8 || kind == 11 ? 0.74 : 0.67)));
    if (nr > rimMax + 0.015) {
      // LOD 2 타이어 바깥쪽 처리
      rimCol = vec3(0.022, 0.023, 0.026);
      cMetal = 0.0; cCoat = 0.0; cRough = 0.88;
    } else if (kind == 5 || kind == 6) {
      // 상용차(포터·버스) 스틸/알루미늄 딥디시 휠 + 통풍구멍 8개
      float uR = nr / rimMax, wk = 1.0 / (vWheelInfo.z * rimMax);
      float holes = 0.0;
      float sector = mod(ang + 3.14159265, 0.78539816) - 0.39269908;
      highp vec2 hp = vec2(uR * cos(sector) - 0.64, uR * sin(sector));
      holes = aaFill(length(hp) - 0.11, wk);
      float bolts = aaFill(length(vec2(uR * cos(sector) - 0.34, uR * sin(sector))) - 0.036, wk);
      float hub = aaFill(uR - 0.24, wk);
      vec3 steel = vec3(0.46, 0.49, 0.53) * (0.55 + 0.45 * sh);
      rimCol = mix(steel, vec3(0.025, 0.027, 0.030), holes * 0.92);
      rimCol = mix(rimCol, vec3(0.18, 0.20, 0.22), bolts * 0.7);
      rimCol = mix(rimCol, vec3(0.24, 0.26, 0.29), hub * 0.6);
      cMetal = mix(0.70, 0.05, holes);
      cRough = mix(0.26, 0.85, holes);
    } else {
      // 승용차/스쿠터 투톤 알로이 휠: 5쌍 살(5-twin spoke) 또는 5살 + 브레이크 디스크
      float uR = nr / rimMax, wk = 1.0 / (vWheelInfo.z * rimMax);
      float nGrp = 5.0;
      float stepA = 6.2831853 / nGrp;
      float aLoc = mod(ang + 3.14159265, stepA) - stepA * 0.5;
      highp float dSpk;
      if (kind == 3) {
        // 레이: 5살 깔끔한 은색 휠
        dSpk = abs(aLoc) * uR - mix(0.068, 0.095, uR);
      } else {
        // 그랜저·쏘렌토·카니발·쏘나타·PCX: 5쌍 살 (10살) 투톤 절삭 휠
        float pairOff = mix(0.20, 0.155, uR);
        float d1 = abs(aLoc - pairOff) * uR - mix(0.032, 0.044, uR);
        float d2 = abs(aLoc + pairOff) * uR - mix(0.032, 0.044, uR);
        dSpk = min(d1, d2);
      }
      float spokeSilver = aaFill(dSpk, wk);
      float spokeDark = aaFill(dSpk - 0.024, wk);
      float lipM = smoothstep(0.88, 0.93, uR);
      float hubM = aaFill(uR - 0.24, wk);
      float capM = aaFill(uR - 0.14, wk);
      float lugM = aaFill(length(vec2(uR * cos(aLoc) - 0.19, uR * sin(aLoc))) - 0.024, wk);

      // 살 사이 깊은 어둠 + 브레이크 디스크 로터 (uR 0.30..0.76) + 캘리퍼 힌트
      float discM = smoothstep(0.28, 0.33, uR) * (1.0 - smoothstep(0.72, 0.77, uR));
      float discGroove = 0.82 + 0.18 * sin(uR * 95.0);
      vec3 cavity = mix(vec3(0.018, 0.020, 0.024), vec3(0.16, 0.17, 0.19) * discGroove, discM * 0.72);
      // 브레이크 캘리퍼 (오른쪽 상단 살짝 비침)
      float calip = aaFill(sdRBox2(vec2(uR * cos(ang) - 0.55, uR * sin(ang) - 0.12), vec2(0.14, 0.20), 0.04), wk);
      cavity = mix(cavity, vec3(0.09, 0.10, 0.11), calip * 0.7);

      // 투톤 휠: 어두운 회색 안쪽 살 + 밝은 은색 절삭면 + 림 테두리 + 중앙 캡
      vec3 gunmetal = vec3(0.14, 0.15, 0.17);
      vec3 silver = vec3(0.74, 0.77, 0.82);
      float faceM = clamp(max(spokeSilver, max(lipM, hubM)), 0.0, 1.0);
      rimCol = mix(cavity, gunmetal, spokeDark);
      rimCol = mix(rimCol, silver, faceM);
      rimCol = mix(rimCol, vec3(0.04, 0.045, 0.055), max(capM * 0.9, lugM * 0.85));
      rimCol = mix(rimCol, silver * 0.9, aaStroke(uR - 0.14, 0.022, wk));

      cMetal = mix(mix(0.15, 0.65, discM), 0.94, max(faceM, spokeDark * 0.6));
      cCoat = mix(0.20, 0.92, max(faceM, spokeDark * 0.5));
      cRough = mix(0.55, 0.12, faceM);
    }
  }
  col = rimCol;
  }
} else if (part == 4) {
  col = vec3(0.024, 0.026, 0.030) * (0.55 + 0.65 * sh);
  cCoat = 0.16; cRough = 0.48;
} else if (part == 5) {
  col = vec3(0.76, 0.79, 0.84) * (0.68 + 0.32 * sh);
  cMetal = 0.95; cCoat = 0.95; cRough = 0.08;
} else if (part == 6 && (kind == 8 || kind == 10 || kind == 11)) { // 스포츠카·포르쉐·쿠페의 LED 전조등
  col = vec3(.96, .98, 1.);
  cCoat = 1.; cRough = .04;
  cEmit = vec3(1.25, 1.30, 1.40) * (.72 + uNight * 2.4);
} else if (part == 6) {
  // 스쿠터 PCX 전조등 (어두운 스모크 유리 + 가는 V자 날개 LED 주간등 + 듀얼 프로젝터)
  highp float ax = abs(pt.x);
  float proj = aaFill(length(vec2(ax - 0.048, pt.y - 0.675)) - 0.022);
  float vDrl = aaFill(sdSeg2(vec2(ax, pt.y), vec2(0.010, 0.615), vec2(0.145, 0.745)) - 0.0075);
  col = mix(vec3(0.016, 0.020, 0.026), vec3(0.38, 0.42, 0.48), proj);
  col = mix(col, vec3(0.96, 0.98, 1.0), vDrl);
  cCoat = 1.0; cGlass = 0.88; cRough = 0.035;
  cEmit = vec3(3.4, 3.2, 2.8) * proj * (0.06 + uNight * 1.45) + vec3(1.2, 1.25, 1.35) * vDrl * (0.72 + uNight * 0.75);
} else if (part == 7) {
  float blade = band(pt.y * 22.0, 0.25, 0.75, max(grain * 22.0, 0.06));
  col = mix(vec3(0.10, 0.004, 0.005), vec3(0.36, 0.006, 0.006), blade);
  cCoat = 0.95; cRough = 0.05;
  float lit = min(0.08 * blade + uNight * (0.45 + 0.70 * blade) + brakeOn * 0.70, 1.50);
  cEmit = vec3(1.55, 0.006, 0.005) * lit;
} else if (part == 8) {
  col = vec3(0.46, 0.20, 0.02);
  cCoat = 0.85; cRough = 0.12;
  float on = ((pt.x > 0.0 && leftOn > 0.5) || (pt.x < 0.0 && rightOn > 0.5)) ? blink : 0.0;
  cEmit = vec3(3.2, 1.30, 0.04) * on;
} else if (part == 9) {
  float pw = kind == 7 ? 0.184 : 0.48;
  float ph = kind == 7 ? 0.12 : 0.12;
  float py0 = kind == 7 ? 0.44 : kind == 10 || kind == 11 ? (rn.z > 0.0 ? 0.32 : 0.41) : 0.39;
  highp vec2 puv = vec2((pt.x * (rn.z > 0.0 ? 1.0 : -1.0)) / pw + 0.5, (pt.y - py0) / ph);
  vec3 pe;
  col = drawPlate(clamp(puv, 0.0, 1.0), kind, pick, pe);
  cCoat = 0.25; cRough = 0.35; cEmit = pe;
} else if (part == 10) {
  // 열린 앞문 안쪽 내장재: 어두운 가죽 패널, 팔걸이, 은색 문손잡이, 하단 스피커
  float uZ = clamp((pt.z - GATE.x) / max(0.2, GATE.y - GATE.x), 0.0, 1.0);
  float uY = clamp((pt.y - GATE.z) / max(0.2, GATE.w - GATE.z), 0.0, 1.0);
  vec3 trimCol = mix(vec3(0.036, 0.039, 0.045), vec3(0.068, 0.072, 0.080), smoothstep(0.45, 0.82, uY));
  float armRest = aaFill(sdRBox2(vec2(uZ - 0.46, uY - 0.40), vec2(0.32, 0.055), 0.025), 1.4);
  float handle = aaFill(sdRBox2(vec2(uZ - 0.72, uY - 0.62), vec2(0.07, 0.028), 0.01), 1.4);
  float spk = aaFill(length(vec2(uZ - 0.72, (uY - 0.18) * 1.25)) - 0.095, 1.4);
  float seamM = aaStroke(uY - 0.56, 0.014, 1.4);
  col = trimCol * (0.72 + 0.35 * sh);
  col = mix(col, vec3(0.11, 0.115, 0.125), armRest * 0.9);
  col = mix(col, vec3(0.022, 0.024, 0.028), max(spk * 0.85, seamM * 0.7));
  col = mix(col, vec3(0.68, 0.72, 0.78), handle * 0.92);
  cMetal = handle * 0.88;
  cRough = mix(0.68, 0.16, handle);
} else if (part == 12 && kind == 10) { // 포르쉐 911 주황/금색 브레이크 캘리퍼
  col = vec3(0.92, 0.42, 0.025) * (0.72 + 0.35 * sh);
  cCoat = 0.82; cRough = 0.18;
} else if (part == 12) {
  vec3 base = pick < 0.34 ? ${rgb("#F5F2EA")} : ${rgb("#F5A23B")};
  float txt = step(abs(pt.x), 0.11) * step(abs(pt.y - 1.52), 0.028) * band(pt.x * 26.0, 0.22, 0.78, max(grain * 26.0, 0.04));
  col = mix(base, vec3(0.10, 0.08, 0.06), txt * 0.75);
  cCoat = 0.6; cRough = 0.2;
  cEmit = mix(vec3(1.8, 1.35, 0.65), vec3(0.25), txt * 0.7) * (0.24 + uNight * 1.35);
} else if (part == 13) {
  if (sh < 0.22) { col = vec3(0.032, 0.035, 0.040); cRough = 0.75; }
  else if (sh < 0.42) { col = ${rgb("#232B39")}; cRough = 0.85; }
  else if (sh < 0.65) {
    col = pick < 0.3 ? ${rgb("#242B36")} : pick < 0.6 ? ${rgb("#28394B")} : pick < 0.82 ? ${rgb("#3B4136")} : ${rgb("#522828")};
    float safety = aaStroke(pt.y - 1.10, 0.026) * step(abs(pt.x), 0.19);
    col = mix(col, vec3(0.75, 0.78, 0.82), safety * 0.85);
    cRough = 0.72;
  } else if (sh < 0.80) { col = ${rgb("#D1A382")}; cRough = 0.70; }
  else {
    col = pick < 0.4 ? ${rgb("#ECEEEB")} : pick < 0.75 ? ${rgb("#202328")} : ${rgb("#9AA0A6")};
    cCoat = 0.88; cRough = 0.12;
  }
} else if (part == 14) {
  col = vec3(0.015, 0.016, 0.018);
  vec2 uv = vec2(0.0);
  if (rn.z > 0.65) uv = vec2((pt.x + 0.82) / 0.88, (pt.y - 2.46) / 0.22);
  else if (rn.z < -0.65) uv = vec2((-pt.x + 0.38) / 0.76, (pt.y - 2.48) / 0.18);
  else uv = vec2((pt.z - 2.80) / 0.76, (pt.y - 2.40) / 0.16);
  float led = busNumber(uv, pick, 5.2);
  vec3 ledCol = pick < 0.50 ? vec3(2.5, 1.35, 0.14) : pick < 0.83 ? vec3(0.45, 2.3, 0.45) : vec3(2.6, 0.45, 0.18);
  cEmit = ledCol * led * (0.90 + uNight * 0.85);
  if (rn.z > 0.65 && pt.x > 0.14 && pt.x < 0.82 && pt.y > 2.47 && pt.y < 2.67) {
    float bars = band((pt.x - 0.14) * 14.0, 0.22, 0.78, max(grain * 14.0, 0.04));
    vec3 card = mix(vec3(0.90, 0.91, 0.89), vec3(0.20, 0.22, 0.26), bars * 0.45);
    col = card;
    cEmit = card * uNight * 0.35;
  }
  cCoat = 0.88; cRough = 0.08;
}

if (vDent.w > .02) { // 벗겨진 칠, 금 간 유리, 꺼진 등
  if (cGlass > .5 && kind != 7) {
    vec2 q = vDent.xy / HALF;
    bool side = abs(rn.x) > .5;
    float same = side ? step(.8, q.x * sign(rn.x)) : step(.8, q.y * sign(rn.z)), high = vDent.z > 0. ? vDent.z : kind == 6 ? 1.5 : 1.12;
    vec2 g = side ? vec2(pt.z - vDent.y, pt.y - high) : vec2(pt.x - vDent.x * .8, (pt.y - high) * (kind > 4 ? 1. : 2.1));
    float crack = web(g, pick * 5.) * same * smoothstep(.1, .3, vDent.w), turn = atan(g.y, g.x) * 3.5, hole = side ? same * step(length(g), (vDent.w - .3) * 4. * (.55 + .9 * mix(lot(vec2(floor(turn), pick)).x, lot(vec2(mod(floor(turn) + 1., 22.), pick)).x, abs(fract(turn) - .5) * 2.))) : 0.; // 조각조각 떨어져 나간 옆유리
    col = mix(mix(col, vec3(.55, .6, .63), crack), vec3(.012), hole);
    cGlass *= 1. - max(crack, hole);
    cCoat *= 1. - max(crack * .7, hole);
  } else if (vCrush > .004 && part != 2 && part != 3) {
    vec2 edge = abs(fract(creased) - .5); // 접힌 금을 따라 칠이 벗겨진다
    float torn = texture2D(uNoise, vec2(pt.z * .5 + pt.y, pt.x * .5 + pt.y) * .9).g, scar = smoothstep(.46, .5, max(edge.x, edge.y)) * smoothstep(.5, .9, vCrush + (torn - .5) * .8), bare = smoothstep(1.12, 1.2, vCrush + (torn - .5) * .8);
    col = mix(col * (1. - .18 * smoothstep(.1, .8, vCrush)), vec3(.16, .16, .165), max(scar * .45, bare * .7));
    cCoat *= 1. - max(scar, bare) * .8;
  }
  cEmit *= 1. - smoothstep(.25, .5, vCrush);
}
if (kind != 7 && part != 2 && part != 3 && pt.x * sign(pt.x) > .45 && rn.x * sign(pt.x) > .25 && mod(floor(sig * (pt.x > 0. ? .125 : .0625)), 2.) > .5) { // 열린 문: 옆면 문 자리만 오려 내고 지붕은 남긴 채 안쪽의 3D 실내(tour-cabin.js)를 보여 준다
  vec2 q = vec2(pt.z, pt.y);
  float gate = step(GATE.x, q.x) * step(q.x, min(GATE.y, PILLAR.x + (q.y - PILLAR.y) * PILLAR.z)) * step(GATE.z, q.y) * step(q.y, GATE.w);
  if (gate > .5) discard;
}
if (kind != 7) { // 운전석에서 내다볼 때: 앞유리 아래 끝보다 뒤에 있는 겉몸의 속살(지붕 안쪽, 기둥, 모델에 든 운전대)은 그리지 않는다. 그 자리는 tour-cabin.js가 맡는다
  vec3 eye = vRest - vViewLoc;
  float q = pt.x / HALF.x;
  if (abs(eye.x) < HALF.x - .15 && abs(eye.z) < HALF.y - .3 && eye.y > .5 && eye.y < 2.6 && (LOW || abs(pt.x) < HALF.x - .1 && (kind == 6 || pt.z < PILLAR.x + .34 * (1. - q * q)))) discard; // LOW는 보닛과 거울까지 tour-cabin.js가 그린다
}
diffuseColor.rgb = col;
`;

export const FRAG_LIGHT = /* glsl */ `
vec3 vw = normalize(vAt - cameraPosition);
vec3 m = normalize(bent);
float ndv = max(dot(-vw, m), 0.0);
vec3 rf = reflect(vw, m);

if (cCoat > 0.01) {
  vec3 skyR = skyWhole(normalize(vec3(rf.x, max(rf.y, 0.02), rf.z)), 1.1);
  vec3 groundR = mix(uHorizon * 0.28, vec3(0.020, 0.023, 0.027), smoothstep(0.03, -0.16, rf.y)) * (1.0 - uNight * 0.75);
  vec3 env = mix(groundR, skyR * 1.04, smoothstep(-0.02, 0.08, rf.y));
  float f0 = cMetal > 0.5 ? 0.56 : (cGlass > 0.5 ? 0.14 : 0.045);
  float fres = f0 + (1.0 - f0) * pow(1.0 - ndv, cGlass > 0.5 ? 3.2 : 4.2);
  vec3 envTint = mix(vec3(1.0), cTint * 0.65 + 0.35, cMetal);
  float cap = cGlass > 0.5 ? 0.90 : (cMetal > 0.5 ? 0.80 : 0.48);
  float mixK = clamp(fres * cCoat * (cGlass > 0.5 ? 1.0 : 0.85), 0.0, cap);
  outgoingLight = mix(outgoingLight, env * envTint, mixK);

  vec3 hv = normalize(uSun - vw);
  float ndh = max(dot(m, hv), 0.0);
  float specPow = mix(320.0, 24.0, cRough);
  float sharp = pow(ndh, specPow) * (cGlass > 0.5 ? 1.95 : 1.55);
  float broad = pow(ndh, 28.0) * 0.14 * (1.0 - cGlass);
  float sunVis = clamp(dot(sunHit, vec3(0.333)), 0.0, 1.0);
  outgoingLight += uSunColor * (sharp + broad) * cCoat * (0.18 + 0.82 * sunVis) * (1.0 - uNight);
}

outgoingLight += cEmit * step(0., vLuck.y); // 사람이 타지 않은 차는 등이 모두 꺼져 있다
`;

const SAME = { "==": (a, b) => a === b, "!=": (a, b) => a !== b, "<=": (a, b) => a <= b, ">=": (a, b) => a >= b, "<": (a, b) => a < b, ">": (a, b) => a > b };

// 브랜드 차(tour-brand.js)가 나눠 쓰는 토막: 첫머리, 열린 문 안쪽의 내장재, 우그러진 자리와 열린 문
const cut = (from, to) => FRAG_COLOR.slice(FRAG_COLOR.indexOf(from), to ? FRAG_COLOR.indexOf(to) : undefined), known = (kind) => (name, op, n) => (name === "kind" || name === "k" ? SAME[op](kind, n) : null);
export const PRELUDE = cut("\n", "// ── B. 휠하우스"), TRIM_IN = cut("  // 열린 앞문 안쪽 내장재", "} else if (part == 12 && kind == 10)"), SCARS = trim(cut("if (vDent.w > .02)"), known(0));
export const headFor = (kind) => trim(FRAG_HEAD, known(kind));

// 운전석에서 볼 때 겉몸을 감추고 보닛을 따로 그리는 차. 보닛이 둥글지 않은 차(flat)와 버스는 제 몸의 앞쪽을 그대로 보인다
export const lowSeat = ({ flat }) => !flat;

// 차종마다 재질이 따로다. 셰이더 하나에 모두 담으면 굳히는 데 너무 오래 걸린다. bodies는 그 차종의 모양들
export function carMaterial(kind, bodies, exotics = null) {
  const used = new Set(bodies.flatMap((g) => Array.from(g.attributes.aPart.array).filter((_, i) => i % 2 === 0).map(Math.round))), door = DOORS[kind] || { z: [9, 9], y: [9, 9], pillar: [[9, 0], [9, 1]] }, [[pz, py], [qz, qy]] = door.pillar, num = (...list) => list.map((v) => v.toFixed(4)).join(", ");
  if (door.leaf) used.add(10); // 문짝의 안쪽
  const hasUv = kind === 9 && !!exotics?.picture, sk = kind === 9 && !hasUv ? 8 : kind;
  const own = (code) => trim(code, (name, op, n) => (name === "kind" || name === "k" ? SAME[op](sk, n) : name === "part" && op === "==" && !used.has(n) ? false : null));
  const [long, wide] = CARS[kind].size, half = `vec2(${(wide / 2).toFixed(3)}, ${(long / 2).toFixed(3)})`;
  let tex = null;
  if (hasUv) {
    tex = soon(new CanvasTexture(exotics.picture));
    Object.assign(tex, { flipY: false, colorSpace: SRGBColorSpace, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
  }
  const mat = dress(new MeshLambertMaterial(), `car${kind}`, {
    uniforms: tex ? { uExotic: { value: tex } } : {},
    vertexHead: `${hasUv ? "attribute vec2 aUv; varying vec2 vCarUv;\n" : ""}const vec2 HALF = ${half};\n${VERTEX_HEAD}`,
    vertex: `${hasUv ? "vCarUv = aUv;\n" : ""}${VERTEX_BODY}`,
    head: `${hasUv ? "uniform sampler2D uExotic; varying vec2 vCarUv;\n" : ""}const int kind = ${sk};\nconst vec2 HALF = ${half};\nconst vec4 GATE = vec4(${num(...door.z, ...door.y)});\nconst vec3 PILLAR = vec3(${num(pz, py, (qz - pz) / (qy - py))});\nconst bool LOW = ${lowSeat(door)};\n${paintGlsl(CARS[kind])}\n${own(FRAG_HEAD)}`,
    color: own(FRAG_COLOR),
    light: FRAG_LIGHT,
  });
  if (tex) mat.userData.textures = [tex];
  return mat;
}
