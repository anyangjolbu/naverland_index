// 3D 임장의 모양 만드는 도구: 거리 함수(SDF)에서 겉면 떠내기, 같은 것을 여러 개 한 번에 그리기, 늘 같은 주사위.
import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh } from "./vendor/three.js?v=188c";

export function dice(seed) { // 늘 같은 순서가 나오는 주사위
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// 여러 개를 한 번에 그리는 덩어리. 놓는 자리는 옮김, 크기, 방향만 쓴다
export class Herd {
  constructor(geometry, material, most, { shadow = false } = {}) {
    this.mesh = new InstancedMesh(geometry, material, most);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = shadow;
    this.luck = new InstancedBufferAttribute(new Float32Array(most * 4), 4);
    this.luck.setUsage(DynamicDrawUsage);
    geometry.setAttribute("aLuck", this.luck);
    this.most = most;
  }

  clear() { this.mesh.count = 0; }

  add(x, h, y, size, turn, a = 0, b = 0, c = 0, d = 0, tall = size) {
    const i = this.mesh.count;
    if (i >= this.most) return;
    const m = this.mesh.instanceMatrix.array, o = i * 16, cos = Math.cos(turn) * size, sin = Math.sin(turn) * size;
    m[o] = cos; m[o + 1] = 0; m[o + 2] = -sin; m[o + 3] = 0;
    m[o + 4] = 0; m[o + 5] = tall; m[o + 6] = 0; m[o + 7] = 0;
    m[o + 8] = sin; m[o + 9] = 0; m[o + 10] = cos; m[o + 11] = 0;
    m[o + 12] = x; m[o + 13] = h; m[o + 14] = -y; m[o + 15] = 1;
    this.luck.array.set([a, b, c, d], i * 4);
    this.mesh.count++;
  }

  done() {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.luck.needsUpdate = true;
    this.mesh.visible = this.mesh.count > 0;
  }
}

// ── 거리 함수에서 겉면 떠내기 (surface nets) ────────────────

export function mold(field, low, high, s) {
  const [nx, ny, nz] = [0, 1, 2].map((k) => Math.ceil((high[k] - low[k]) / s) + 2), far = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0, o = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) far[o] = field(low[0] + i * s, low[1] + j * s, low[2] + k * s);
  const at = [], normal = [], index = [], corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const pairs = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + nx * (j + ny * k);
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of pairs) {
      const p = far[o + corner[a]], q = far[o + corner[b]];
      if (p < 0 === q < 0) continue;
      const t = p / (p - q);
      x += mix(a & 1, b & 1, t); y += mix((a >> 1) & 1, (b >> 1) & 1, t); z += mix(a >> 2, b >> 2, t);
      n++;
    }
    if (!n) continue;
    id[o] = at.length / 3;
    const px = low[0] + (i + x / n) * s, py = low[1] + (j + y / n) * s, pz = low[2] + (k + z / n) * s, e = s * 0.6;
    const gx = field(px + e, py, pz) - field(px - e, py, pz), gy = field(px, py + e, pz) - field(px, py - e, pz), gz = field(px, py, pz + e) - field(px, py, pz - e), l = Math.hypot(gx, gy, gz) || 1;
    at.push(px, py, pz);
    normal.push(gx / l, gy / l, gz / l);
  }
  const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; flip ? index.push(a, b, c, a, c, d) : index.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + nx * (j + ny * k), inside = far[o] < 0;
    if (inside !== far[o + 1] < 0) quad(id[o], id[o - nx], id[o - nx - nx * ny], id[o - nx * ny], inside);
    if (inside !== far[o + nx] < 0) quad(id[o], id[o - nx * ny], id[o - 1 - nx * ny], id[o - 1], inside);
    if (inside !== far[o + nx * ny] < 0) quad(id[o], id[o - 1], id[o - 1 - nx], id[o - nx], inside);
  }
  return { at, normal, index };
}

export const tube = (ax, ay, az, bx, by, bz, ra, rb, wide = 1, deep = 1) => {
  const dx = bx - ax, dy = by - ay, dz = bz - az, l = dx * dx + dy * dy + dz * dz || 1e-9, thin = Math.min(wide, deep, 1);
  return (x, y, z) => {
    const px = (x - ax) / wide, py = y - ay, pz = (z - az) / deep, ex = dx / wide, ez = dz / deep, m = ex * ex + dy * dy + ez * ez || l;
    const t = Math.min(1, Math.max(0, (px * ex + py * dy + pz * ez) / m)), qx = px - ex * t, qy = py - dy * t, qz = pz - ez * t;
    return (Math.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * t)) * thin;
  };
};
export const brick = (cx, cy, cz, hx, hy, hz, r) => (x, y, z) => {
  const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
};
export const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
