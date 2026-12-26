// 삼각형 그물을 모양이 덜 다치는 모서리부터 합쳐 줄인다(Garland와 Heckbert의 2차 오차). scripts/build_exotics.py 가 부른다.
//   node scripts/simplify.mjs <넣는 파일> <나오는 파일>
// 넣는 파일: u32 점의 수, u32 면의 수, u32 남길 면의 수, u32 표가 있는가(0이나 1), f64 자리[점×3], u32 면[면×3], (표: u32 부품[면], f32 무게[면]). 나오는 파일: u32 점, u32 면, f64 자리, u32 면, u32 살아남은 면의 옛 번호
// 표가 있으면 부품이 갈리는 금을 지키고(양쪽이 함께 움직여 틈이 벌어지지 않는다), 무게가 큰 면일수록 늦게 줄인다
import { readFileSync, writeFileSync } from "node:fs";

const raw = readFileSync(process.argv[2]), buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), [nv, nf, goal, told] = new Uint32Array(buf, 0, 4);
const P = new Float64Array(buf, 16, nv * 3).slice(), F = new Uint32Array(buf, 16 + nv * 24, nf * 3).slice(), Q = new Float64Array(nv * 10), dead = new Uint8Array(nf), stamp = new Int32Array(nv), rim = new Uint8Array(nv), of = Array.from({ length: nv }, () => []);

const LABEL = told ? new Uint32Array(buf.slice(16 + nv * 24 + nf * 12, 16 + nv * 24 + nf * 16)) : null, HEAVY = told ? new Float32Array(buf.slice(16 + nv * 24 + nf * 16, 16 + nv * 24 + nf * 20)) : null;
const cross = (a, b, c) => { // 면 abc의 법선 × 넓이의 두 배
  const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
};
function plane(v, x, y, z, d, w) { // 평면 xyz·p + d = 0 에서 벗어난 만큼의 오차를 점 v에 더한다
  const q = v * 10;
  Q[q] += w * x * x; Q[q + 1] += w * x * y; Q[q + 2] += w * x * z; Q[q + 3] += w * x * d; Q[q + 4] += w * y * y; Q[q + 5] += w * y * z; Q[q + 6] += w * y * d; Q[q + 7] += w * z * z; Q[q + 8] += w * z * d; Q[q + 9] += w * d * d;
}

const edges = new Map(), key = (a, b) => (a < b ? a * nv + b : b * nv + a);
for (let f = 0; f < nf; f++) {
  const t = [F[f * 3], F[f * 3 + 1], F[f * 3 + 2]], n = cross(...t), l = Math.hypot(...n);
  for (const v of t) of[v].push(f);
  for (let k = 0; k < 3; k++) { const e = key(t[k], t[(k + 1) % 3]), had = edges.get(e); if (had) { had[1]++; had[2] = f; } else edges.set(e, [f, 1, f]); }
  if (l < 1e-14) continue;
  const [x, y, z] = n.map((c) => c / l), d = -(x * P[t[0] * 3] + y * P[t[0] * 3 + 1] + z * P[t[0] * 3 + 2]);
  for (const v of t) plane(v, x, y, z, d, (l / 6) * (HEAVY ? HEAVY[f] : 1));
}
for (const [e, [first, count, last]] of edges) { // 열린 가장자리와 부품이 갈리는 금은 옆으로 움직이지 않게, 그 자리에 선 벽만큼의 오차를 더한다
  const seam = count === 2 && LABEL && LABEL[first] !== LABEL[last];
  if (count === 2 && !seam) continue;
  const b = e % nv, a = (e - b) / nv, ex = P[b * 3] - P[a * 3], ey = P[b * 3 + 1] - P[a * 3 + 1], ez = P[b * 3 + 2] - P[a * 3 + 2];
  if (!seam) rim[a] = rim[b] = 1;
  for (const f of seam ? [first, last] : [first]) {
    const n = cross(F[f * 3], F[f * 3 + 1], F[f * 3 + 2]);
    let x = ey * n[2] - ez * n[1], y = ez * n[0] - ex * n[2], z = ex * n[1] - ey * n[0]; const l = Math.hypot(x, y, z);
    if (l < 1e-16) continue;
    x /= l; y /= l; z /= l;
    const d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]), w = (ex * ex + ey * ey + ez * ez) * (seam ? 0.9 : 1.5) * (HEAVY ? HEAVY[f] : 1);
    plane(a, x, y, z, d, w); plane(b, x, y, z, d, w);
  }
}

// ── 값이 싼 모서리부터 꺼내는 더미 ──
let size = 0, room = edges.size * 3 + 1024, C = new Float64Array(room), A = new Int32Array(room), B = new Int32Array(room), S = new Int32Array(room);
const copy = (from, to) => { C[to] = C[from]; A[to] = A[from]; B[to] = B[from]; S[to] = S[from]; };
function push(c, a, b, s) {
  if (size + 1 >= room) { room *= 2; [C, A, B, S] = [C, A, B, S].map((old) => { const more = new old.constructor(room); more.set(old); return more; }); }
  let i = size++;
  while (i) { const up = (i - 1) >> 1; if (C[up] <= c) break; copy(up, i); i = up; }
  C[i] = c; A[i] = a; B[i] = b; S[i] = s;
}
function pop() {
  const top = [C[0], A[0], B[0], S[0]], c = C[--size], a = A[size], b = B[size], s = S[size];
  let i = 0;
  for (;;) { let k = i * 2 + 1; if (k >= size) break; if (k + 1 < size && C[k + 1] < C[k]) k++; if (C[k] >= c) break; copy(k, i); i = k; }
  C[i] = c; A[i] = a; B[i] = b; S[i] = s;
  return top;
}

const q = new Float64Array(10), spot = [0, 0, 0];
const cost = (x, y, z) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
function best(a, b) { // a와 b를 합칠 때 가장 덜 다치는 자리를 spot에 두고 그 오차를 돌려준다
  for (let i = 0; i < 10; i++) q[i] = Q[a * 10 + i] + Q[b * 10 + i];
  const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], bx = P[b * 3], by = P[b * 3 + 1], bz = P[b * 3 + 2], mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2, long = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2;
  const calm = (q[0] + q[4] + q[7]) * 1e-4 + 1e-18; // 평평한 곳에서는 가운데로 끌리게
  const m0 = q[0] + calm, m4 = q[4] + calm, m7 = q[7] + calm, r0 = calm * mx - q[3], r1 = calm * my - q[6], r2 = calm * mz - q[8];
  const c0 = m4 * m7 - q[5] * q[5], c1 = q[2] * q[5] - q[1] * m7, c2 = q[1] * q[5] - q[2] * m4, det = m0 * c0 + q[1] * c1 + q[2] * c2;
  let low = Infinity;
  const look = (x, y, z) => { const c = cost(x, y, z); if (c < low) { low = c; spot[0] = x; spot[1] = y; spot[2] = z; } };
  if (Math.abs(det) > 1e-40) {
    const x = (r0 * c0 + r1 * c1 + r2 * c2) / det, y = (r0 * c1 + r1 * (m0 * m7 - q[2] * q[2]) + r2 * (q[1] * q[2] - m0 * q[5])) / det, z = (r0 * c2 + r1 * (q[1] * q[2] - m0 * q[5]) + r2 * (m0 * m4 - q[1] * q[1])) / det;
    if ((x - mx) ** 2 + (y - my) ** 2 + (z - mz) ** 2 < long * 2.2) look(x, y, z);
  }
  if (low === Infinity) { look(mx, my, mz); look(ax, ay, az); look(bx, by, bz); }
  return Math.max(0, low) + long * 1e-9 + long * long * 1e-5; // 긴 모서리는 조금 늦게
}
const offer = (a, b) => push(best(a, b), a, b, stamp[a] + stamp[b]);
for (const e of edges.keys()) { const b = e % nv; offer((e - b) / nv, b); }

const around = (v) => { const s = new Set(); for (const f of of[v]) for (let k = 0; k < 3; k++) if (F[f * 3 + k] !== v) s.add(F[f * 3 + k]); return s; };
function holds(v, w) { // v를 spot으로 옮겨도 뒤집히거나 바늘처럼 가늘어지는 면이 없는가
  const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
  for (const f of of[v]) {
    const a = F[f * 3], b = F[f * 3 + 1], c = F[f * 3 + 2];
    if (a === w || b === w || c === w) continue;
    const n = cross(a, b, c), l = Math.hypot(...n);
    [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]] = spot;
    const m = cross(a, b, c), k = Math.hypot(...m); let long = 0;
    for (const [i, j] of [[a, b], [b, c], [c, a]]) long = Math.max(long, (P[i * 3] - P[j * 3]) ** 2 + (P[i * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[i * 3 + 2] - P[j * 3 + 2]) ** 2);
    P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z;
    if (l > 1e-13 && (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < (0.35 - 0.11 * ease) * l * k || k < long * (ease ? 0.004 / ease : 0.012))) return false;
  }
  return true;
}

let left = nf, ease = 0;
while (left > goal) {
  if (!size) { // 더 합칠 모서리가 없는데 아직 많으면, 가늘어지거나 조금 뒤집히는 것을 봐주며 남은 모서리를 다시 본다
    if (++ease > 6) break;
    const seen = new Set();
    for (let f = 0; f < nf; f++) if (!dead[f]) for (let k = 0; k < 3; k++) { const a = F[f * 3 + k], b = F[f * 3 + ((k + 1) % 3)], e = key(a, b); if (!seen.has(e)) { seen.add(e); offer(a, b); } }
    if (!size) break;
  }
  const [, a, b, s] = pop();
  if (stamp[a] < 0 || stamp[b] < 0 || s !== stamp[a] + stamp[b]) continue;
  const shared = of[a].filter((f) => F[f * 3] === b || F[f * 3 + 1] === b || F[f * 3 + 2] === b);
  if (!shared.length || (rim[a] && rim[b] && shared.length > 1 && ease < 2)) continue;
  const na = around(a), nb = around(b); let both = 0;
  for (const v of na) if (nb.has(v)) both++;
  if (both > shared.length + (ease > 2 ? ease - 2 : 0)) continue;
  best(a, b);
  if (!holds(a, b) || !holds(b, a)) continue;
  [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]] = spot;
  for (let i = 0; i < 10; i++) Q[a * 10 + i] = q[i];
  for (const f of shared) { dead[f] = 1; left--; for (let k = 0; k < 3; k++) { const v = F[f * 3 + k]; if (v !== a && v !== b) of[v] = of[v].filter((g) => g !== f); } }
  of[a] = of[a].filter((f) => !dead[f]);
  for (const f of of[b]) if (!dead[f]) { for (let k = 0; k < 3; k++) if (F[f * 3 + k] === b) F[f * 3 + k] = a; of[a].push(f); }
  of[b] = []; stamp[b] = -1e9; rim[a] |= rim[b];
  const near = around(a);
  stamp[a]++;
  for (const v of near) offer(a, v);
}

const to = new Int32Array(nv).fill(-1), at = [], out = [], kept = [];
for (let f = 0; f < nf; f++) if (!dead[f]) { kept.push(f); for (let k = 0; k < 3; k++) { const v = F[f * 3 + k]; if (to[v] < 0) { to[v] = at.length / 3; at.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } out.push(to[v]); } }
writeFileSync(process.argv[3], Buffer.concat([Buffer.from(new Uint32Array([at.length / 3, out.length / 3]).buffer), Buffer.from(new Float64Array(at).buffer), Buffer.from(new Uint32Array(out).buffer), Buffer.from(new Uint32Array(kept).buffer)]));
