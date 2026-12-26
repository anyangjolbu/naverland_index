// 건물 안에서 딛고 부딪히는 것. 그림과 떨어져 있어 node에서도 돌려 볼 수 있다(scripts/tour_rooms.mjs가 모든 집을 걸어 본다).
export const BODY = 0.2; // 몸의 반지름(m). 밖보다 가늘게 잡아 문과 가구 사이를 지난다
const hold = (v, a, b) => Math.max(a, Math.min(b, v));
export const within = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [p, q] = r[j]; if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };

// tour-walk.js의 Footing과 같은 것을 묻고 답한다
export class Indoor {
  constructor(space) {
    Object.assign(this, { space, movers: [], tunnels: [], decks: [], flyovers: [], cells: new Map(), outer: null });
    for (const [ax, ay, bx, by, low, high] of space.bars) this.wall([ax, ay], [bx, by], low, high);
    for (const { ring, top, low, eye } of space.solids) ring.forEach((a, i) => this.wall(a, ring[(i + 1) % ring.length], low, top, !eye, eye));
    if (!space.gate) for (const w of space.panes || []) if (w.sky !== 0) this.wall(w.a, w.b, w.low, w.high, false, true).glass = true; // 유리는 눈이 나가지 못하게만 막는다. 창밖을 그릴지 셈할 때는 지난다
    if (space.gate) { const { wide } = space.gate, w = wide / 2; for (const e of [-1, 1]) { const p = space.door?.porch; if (p) this.wall([e * w, 0], [e * w, -p], -9, 99); // 문 앞 처마 밑: 겉모습의 몸 안을 지나므로 양옆을 막는다
      this.wall([e * w, 0], [e * (w + 14), 0], -9, 99); this.wall([e * w, 0], [e * w, 0.25], -9, 99); } }
  }
  wall([ax, ay], [bx, by], low, high, thin = false, eye = false) { // thin: 몸만 막는 가구, eye: 눈만 막는 문짝
    const [px, py] = this.space.from(ax, ay), [qx, qy] = this.space.from(bx, by), h = this.space.put.h, w = { ax: px, ay: py, bx: qx, by: qy, low: low + h, high: high + h, thin, eye }, e = BODY + 0.1;
    for (let i = Math.floor(Math.min(px, qx) - e); i <= Math.floor(Math.max(px, qx) + e); i++) for (let j = Math.floor(Math.min(py, qy) - e); j <= Math.floor(Math.max(py, qy) + e); j++) { const [d] = near(w, i + 0.5, j + 0.5); if (d < 0.72 + e) { const k = i * 100003 + j; (this.cells.get(k) || this.cells.set(k, []).get(k)).push(w); } }
    return w;
  }
  near(x, y) { return this.cells.get(Math.floor(x) * 100003 + Math.floor(y)) || []; }
  gates() { return this.space.leaves.filter((l) => l.stop && l.at < 0.75).map((l) => { const [a, b] = l.stop, [ax, ay] = this.space.from(a[0], a[1]), [bx, by] = this.space.from(b[0], b[1]); return { ax, ay, bx, by, low: this.space.put.h - 1, high: this.space.put.h + 2.2 }; }); }
  out(x, y) { const [, v] = this.space.to(x, y); return this.space.gate && v < 0; }
  blocked(x, y) { const [u, v] = this.space.to(x, y); return !this.out(x, y) && !this.space.roomAt(u, v) && !this.space.ways?.(u, v); }
  beyond() { return false; }
  floor(x, y, h, riding) {
    if (this.out(x, y) && this.outer) return this.outer.floor(x, y, h, riding);
    const { space } = this, [u, v] = space.to(x, y), own = space.roomAt(u, v, h - space.put.h) || space.roomAt(u, v), room = own || space.rooms.reduce((a, r) => { const d = r.ring.reduce((m, p) => Math.min(m, Math.hypot(p[0] - u, p[1] - v)), 99) + (r.floor > h - space.put.h + 0.5 ? 50 : 0); return d < a[0] ? [d, r] : a; }, [199, space.rooms[0]])[1]; // 문턱에서는 가까운 방. 머리 위의 층은 아니다
    let best = space.put.h + (own ? room.floor : Math.max(room.floor, -0.02));
    for (const d of space.decks) if (within(u, v, d.ring)) { const t = d.tilt, top = space.put.h + (t ? mixed(t, u, v) : d.top); if (top <= h + 0.5 && top > best) best = top; }
    return { h: best, place: "in", roof: space.put.h + room.floor + room.high, on: null };
  }
  move(p, dx, dy) {
    const parts = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.1)), shut = this.gates();
    for (let part = 0; part < parts; part++) {
      const x0 = p.x, y0 = p.y; let x = x0 + dx / parts, y = y0 + dy / parts;
      for (let k = 0; k < 4; k++) for (const w of k < 3 ? [...this.near(x, y), ...shut] : shut) { if (w.eye || p.h + 0.35 > w.high || p.h + 1.5 < w.low) continue; const [d, cx, cy] = near(w, x, y), gap = w.thin ? BODY - 0.04 : BODY; if (d >= gap) continue; const l = d || 1; x += d ? ((x - cx) / l) * (gap - d) : gap; y += d ? ((y - cy) / l) * (gap - d) : 0; }
      // 구석에 끼어 벽을 넘어가려 하면 그 자리에 선다
      if (this.near(x, y).some((w) => !w.thin && !w.eye && p.h + 0.35 < w.high && p.h + 1.5 > w.low && crosses(w, x0, y0, x, y)) || shut.some((w) => crosses(w, x0, y0, x, y))) break;
      p.x = x; p.y = y;
    }
    return "";
  }
  clear(x0, y0, h0, x1, y1, h1, eye = false) {
    let best = 1; const dx = x1 - x0, dy = y1 - y0, parts = Math.max(2, Math.ceil(Math.hypot(dx, dy) / 0.45)), seen = new Set(), test = (w) => { if (w.thin || (w.glass && !eye) || seen.has(w)) return; seen.add(w); const ex = w.bx - w.ax, ey = w.by - w.ay, k = dx * ey - dy * ex; if (Math.abs(k) < 1e-9) return; const t = ((w.ax - x0) * ey - (w.ay - y0) * ex) / k, u = ((w.ax - x0) * dy - (w.ay - y0) * dx) / k, h = h0 + (h1 - h0) * t; if (t > 0 && t < best && u >= -0.02 && u <= 1.02 && h > w.low && h < w.high) best = t; };
    for (let s = 0; s <= parts; s++) this.near(x0 + (dx * s) / parts, y0 + (dy * s) / parts).forEach(test); this.gates().forEach(test);
    return best;
  }
  // 벽에 바짝 붙은 눈을 조금 떼어 놓는다. 화면의 모서리가 벽 속으로 들어가면 속이 빈 벽과 바깥이 비친다
  ease(x, y, h, gap = 0.15) {
    for (let k = 0; k < 3; k++) for (const w of this.near(x, y)) { if (w.thin || h < w.low || h > w.high) continue; const [d, cx, cy] = near(w, x, y); if (d >= gap || d < 1e-4) continue; x += ((x - cx) / d) * (gap - d); y += ((y - cy) / d) * (gap - d); }
    return [x, y];
  }
  // 눈과 몸 사이에 문틀 같은 가는 것이 와도 주인공이 가려지지 않게, 앞에 그려도 되는지. 낮은 가구 뒤에 섰을 때는 가구가 다리를 가려야 한다
  veil(eye, me) {
    const dx = me.x - eye.x, dy = me.y - eye.y, long = Math.hypot(dx, dy), parts = Math.max(2, Math.ceil(long / 0.45)), seen = new Set(); let tall = !this.space.site;
    for (let s = 0; s <= parts; s++) for (const w of this.near(eye.x + (dx * s) / parts, eye.y + (dy * s) / parts)) {
      if (!w.thin || seen.has(w)) continue; seen.add(w);
      for (const o of [-0.3, 0, 0.3]) { const x1 = dx + (dy / long) * o, y1 = dy - (dx / long) * o, ex = w.bx - w.ax, ey = w.by - w.ay, k = x1 * ey - y1 * ex; if (Math.abs(k) < 1e-9) continue; const t = ((w.ax - eye.x) * ey - (w.ay - eye.y) * ex) / k, u = ((w.ax - eye.x) * y1 - (w.ay - eye.y) * x1) / k; if (t < 0.02 || t > 0.98 || u < 0 || u > 1) continue; if (w.high > eye.h + (me.h + 1.7 - eye.h) * t) tall = true; else if (w.high > eye.h + (me.h + 0.05 - eye.h) * t) return false; }
    }
    return tall;
  }
  hit() { return null; }
}
const mixed = ([[a, b, c], [p, q, r]], x, y) => c + (r - c) * hold(((x - a) * (p - a) + (y - b) * (q - b)) / ((p - a) ** 2 + (q - b) ** 2), 0, 1);
const near = ({ ax, ay, bx, by }, x, y) => { const ex = bx - ax, ey = by - ay, t = hold(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1), cx = ax + ex * t, cy = ay + ey * t; return [Math.hypot(x - cx, y - cy), cx, cy]; };
const crosses = (w, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, ex = w.bx - w.ax, ey = w.by - w.ay, k = dx * ey - dy * ex; if (Math.abs(k) < 1e-12) return false; const t = ((w.ax - x0) * ey - (w.ay - y0) * ex) / k, u = ((w.ax - x0) * dy - (w.ay - y0) * dx) / k; return t >= 0 && t <= 1 && u >= 0 && u <= 1; };
