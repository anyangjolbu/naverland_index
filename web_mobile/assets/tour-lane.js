// 3D 임장의 찻길 그물: 지도에서 뽑은 차로를 둘레만큼 잘라 다듬고, 교차로에서 꺾거나 이어지는 짧은 길을 놓아 하나로 엮는다.
// 모든 길(Lane)은 한쪽으로만 간다. 길마다 exits에 다른 길로 옮겨 타는 자리가 앞에서부터 적혀 있다.

const EDGE = 1080, REACH = 16; // 이보다 먼 곳은 달리지 않는다(m), 차로 끝을 이만큼 늘여 만나는 자리를 찾는다(m)
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const bend = (ax, ay, bx, by) => Math.atan2(ay * bx - ax * by, ax * bx + ay * by); // a쪽에서 b쪽으로 도는 각. 오른쪽이 +

export class Lane {
  // link: 옮겨 타는 짧은 길이면 그 꼴(on, right, left, back)
  constructor(pts, { speed, bus = false, share = 1, gates = [], link = "", deck = 0, part = null }) {
    const at = [0];
    for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + far(pts[i], pts[i - 1]));
    Object.assign(this, { pts, at, long: at[at.length - 1], speed, bus, share, gates, link, deck, part, cars: [], exits: [], rests: [], zebras: [], open: false, dead: false });
    // 굽이마다 낼 수 있는 빠르기. 굽이 앞에서 미리 줄인다
    this.most = Float32Array.from(at, (s) => { const [, , ax, ay] = this.on(s - 4), [, , bx, by] = this.on(s + 4); return Math.min(speed, Math.max(2.3, Math.sqrt(2.3 / Math.max(Math.abs(bend(ax, ay, bx, by)) / 8, 1e-4)))); });
    for (let i = at.length - 2; i >= 0; i--) this.most[i] = Math.min(this.most[i], Math.sqrt(this.most[i + 1] ** 2 + 3.2 * (at[i + 1] - at[i])));
  }

  index(s) { // s(m)가 든 토막의 번호
    let low = 0, high = this.at.length - 2;
    while (low < high) { const mid = (low + high + 1) >> 1; if (this.at[mid] <= s) low = mid; else high = mid - 1; }
    return low;
  }

  on(s) { // s에 있는 자리와 나아가는 쪽. 양 끝 너머로는 곧게 늘인다
    const i = this.index(s), a = this.pts[i], b = this.pts[i + 1], l = this.at[i + 1] - this.at[i] || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, t = s - this.at[i];
    return [a[0] + ux * t, a[1] + uy * t, ux, uy];
  }

  apart(s) { const { part } = this; return !!part && (part.more ? part.more.some(([a, b]) => s > a && s < b) : s > part.from && s < part.to); } // 지하차도 안이나 다리 위라서 둘레의 길과 높이가 다른 곳

  limit(s) { const i = this.index(s); return Math.min(this.speed, Math.sqrt(this.most[i + 1] ** 2 + 3.2 * Math.max(0, this.at[i + 1] - s))); }
}

const fine = (pts) => pts.flatMap((p, i) => { const q = pts[i + 1], n = q ? Math.max(1, Math.ceil(far(p, q) / 12)) : 1; return Array.from({ length: n }, (_, k) => (q ? [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n] : p)); });

// 둘레에 드는 가장 긴 토막. shift는 앞에서 잘려 나간 길이다
function clip(all) {
  const pts = fine(all);
  let best = [0, -1], from = -1;
  pts.forEach((p, i) => {
    const inside = Math.hypot(...p) < EDGE;
    if (inside && from < 0) from = i;
    if (from >= 0 && (!inside || i === pts.length - 1)) { const to = inside ? i : i - 1; if (to - from > best[1] - best[0]) best = [from, to]; from = -1; }
  });
  let shift = 0;
  for (let i = 0; i < best[0]; i++) shift += far(pts[i], pts[i + 1]);
  return { pts: pts.slice(best[0], best[1] + 1), shift, open: best[1] < pts.length - 1 };
}

const curve = (p, c, d, q, n) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n, a = 1 - t; return [0, 1].map((i) => a * a * a * p[i] + 3 * a * a * t * c[i] + 3 * a * t * t * d[i] + t * t * t * q[i]); });

// street: tour-paint.js의 shape.street, paved(x, y): 그 자리가 찻길인지
export function weave(street, paved) {
  const lanes = [];
  for (const { bus, speed, share, pts, gates, deck, part, ends, from } of street.drives) { // ends: 조각을 이은 길. [앞이 트였는지, 뒤가 트였는지]
    const cut = ends ? { pts: fine(pts), shift: 0 } : clip(pts);
    if (cut.pts.length < 2) continue;
    const lane = new Lane(cut.pts, { speed, bus: !!bus, share, deck, part: part && { way: part.way, low: part.low, from: part.from - cut.shift, to: part.to - cut.shift, more: part.more?.map((o) => o.map((s) => s - cut.shift)) }, gates: gates.map((g) => ({ ...g, at: g.at - cut.shift })).filter((g) => g.at > 4) });
    if (lane.long < 30) continue;
    lane.open = ends ? ends[1] : cut.open || Math.hypot(...cut.pts[cut.pts.length - 1]) > 700; // 멀리서 끝나는 길은 거기서 사라져도 보이지 않는다
    lane.fresh = ends ? ends[0] : cut.shift > 0 || Math.hypot(...cut.pts[0]) > EDGE - 40; // 둘레 밖에서 들어오는 길
    if (from) lane.from = from; // 어느 조각의 어느 차로에서 왔는지: [[이름, 어디부터], …]
    lanes.push(lane);
  }

  // 토막을 20m 칸에 나눠 적어 두고, 가까운 것만 견준다. 양 끝은 조금 늘여 적는다
  const cells = new Map(), key = (x, y) => Math.floor(x / 20) * 10007 + Math.floor(y / 20);
  const longer = (lane) => { const [ax, ay] = lane.on(-REACH), [bx, by] = lane.on(lane.long + REACH); return [[ax, ay], ...lane.pts, [bx, by]]; };
  for (const lane of lanes) {
    lane.reach = longer(lane);
    if (lane.deck) continue; // 고가도로는 밑의 길과 만나지 않는다. 두 끝만 따로 잇는다
    lane.reach.slice(1).forEach((b, i) => {
      const a = lane.reach[i], n = Math.max(1, Math.ceil(far(a, b) / 10)), seen = new Set();
      for (let k = 0; k <= n; k++) { const id = key(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n); if (!seen.has(id)) { seen.add(id); (cells.get(id) || cells.set(id, []).get(id)).push([lane, i]); } }
    });
  }
  const close = (x, y) => { const out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(...(cells.get(key(x + i * 20, y + j * 20)) || [])); return out; };
  const place = (lane, i, t) => (i ? lane.at[i - 1] + t * (i <= lane.pts.length - 1 ? lane.at[i] - lane.at[i - 1] : REACH) : (t - 1) * REACH); // reach의 i번 토막에서 t만큼 간 곳의 s

  // pts와 만나는 차로들: [{lane, s, along: pts에서 간 거리}]
  const meets = (pts, skip, high = null) => { // high(간 거리): pts가 거기서 땅과 떨어져 있는지
    const out = [], done = new Set();
    let base = 0;
    pts.slice(1).forEach((b, k) => {
      const a = pts[k], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey);
      for (let m = 0; m <= Math.ceil(l / 18); m++) {
        const t0 = Math.min(1, (m * 18) / (l || 1));
        for (const [lane, i] of cells.get(key(a[0] + ex * t0, a[1] + ey * t0)) ? close(a[0] + ex * t0, a[1] + ey * t0) : []) {
          if (skip.includes(lane) || done.has(lane.reach[i])) continue;
          const c = lane.reach[i], d = lane.reach[i + 1], fx = d[0] - c[0], fy = d[1] - c[1], cross = ex * fy - ey * fx;
          if (Math.abs(cross) < 1e-6) continue;
          const t = ((c[0] - a[0]) * fy - (c[1] - a[1]) * fx) / cross, u = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / cross;
          if (t < 0 || t > 1 || u < 0 || u > 1) continue;
          if (lane.apart(place(lane, i, u)) !== !!high?.(base + l * t)) continue;
          done.add(lane.reach[i]);
          out.push({ lane, s: place(lane, i, u), along: base + l * t });
        }
      }
      base += l;
    });
    return out;
  };
  // 그 자리의 오른쪽(1)이나 왼쪽(-1)에 같은 쪽으로 가는 차로가 또 있는지
  const flanked = (lane, s, side) => {
    const [x, y, ux, uy] = lane.on(s), qx = x + uy * 3.2 * side, qy = y - ux * 3.2 * side;
    return close(qx, qy).some(([o, i]) => {
      if (o === lane || o.bus !== lane.bus) return false;
      const a = o.reach[i], b = o.reach[i + 1], l = far(a, b) || 1, vx = (b[0] - a[0]) / l, vy = (b[1] - a[1]) / l, t = (qx - a[0]) * vx + (qy - a[1]) * vy;
      return ux * vx + uy * vy > 0.9 && t > 0 && t < l && Math.abs((qx - a[0]) * -vy + (qy - a[1]) * vx) < 1.4;
    });
  };
  const fenced = (pts) => street.fences.some((line) => line.slice(1).some((d, i) => {
    const c = line[i];
    return pts.slice(1).some((b, k) => {
      const a = pts[k], ex = b[0] - a[0], ey = b[1] - a[1], fx = d[0] - c[0], fy = d[1] - c[1], cross = ex * fy - ey * fx;
      if (Math.abs(cross) < 1e-9) return false;
      const t = ((c[0] - a[0]) * fy - (c[1] - a[1]) * fx) / cross, u = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / cross;
      return t >= 0 && t <= 1 && u >= 0 && u <= 1;
    });
  }));

  const links = [];
  // a의 from에서 b의 to로 옮겨 타는 길을 놓는다
  const link = (a, from, b, to, kind, weight, pts) => {
    if (fenced(pts) || (kind !== "on" && pts.filter(([x, y]) => paved(x, y)).length < pts.length * 0.8)) return null;
    const lane = new Lane(pts, { speed: kind === "on" ? Math.min(a.speed, b.speed) : 7, link: kind });
    lane.exits.push({ from: lane.long, lane: b, to, kind: "on", cross: [], weight: 1 });
    const cross = kind === "on" && to < 6 ? [] : meets(pts, [a, b]).filter(({ lane: o, s }) => s > 0 && s < o.long);
    a.exits.push({ from, lane, to: 0, into: b, at: to, kind, weight, cross, yields: to > 6 || cross.length > 0 });
    links.push(lane);
    b.fed = true;
    return lane;
  };

  // ── 모퉁이 돌기 ── 두 번째에는 갈 곳이 없는 차로만 다시 보아, 맨 바깥 차로가 아니어도 돌게 한다
  const stuck = (a) => !a.open && !a.bus && !a.exits.some((e) => e.from > a.long - 60), single = (a) => !flanked(a, a.long - 9, 1) && !flanked(a, a.long - 9, -1);
  for (const loose of [false, true]) for (const a of lanes) {
    if (a.bus || a.deck || (loose && !stuck(a))) continue;
    for (const { lane: b, s: sb, along } of meets(a.reach, [a], (along) => a.apart(along - REACH))) {
      if (a.apart(along - REACH)) continue;
      const sa = along - REACH, last = sa > a.long - 24;
      if (b.bus || sa < 12 || sb > b.long - 12 || (loose && !last)) continue;
      const [x, y] = b.on(sb), [, , ax, ay] = a.on(Math.min(a.long - 0.1, sa - 9)), [, , bx, by] = b.on(Math.max(0.1, sb + 9)), turn = bend(ax, ay, bx, by), size = Math.abs(turn);
      if (size < 0.6 || size > 2.5) continue;
      const kind = turn > 0 ? "right" : "left", round = (kind === "right" ? 5.6 : 9.5) * Math.tan(size / 2), from = Math.min(a.long, a.apart(sa - round) ? a.part.to : sa - round), to = Math.max(0, b.apart(sb + round) ? b.part.from : sb + round); // 지하차도의 벽을 가로질러 돌지 않는다
      if (from < 8 || to > b.long - 6 || (kind === "left" && a.speed > 10 && !last)) continue;
      const side = kind === "right" ? 1 : -1;
      if (!loose && (flanked(a, from, side) || (flanked(b, Math.min(b.long, to + 3), side) && !(last && single(a))))) continue; // 오른쪽으로 도는 차는 맨 오른쪽 차로에서 맨 오른쪽 차로로
      if (a.exits.some((e) => e.into === b)) continue;
      const p = a.on(from), q = b.on(to), arm = (u, v) => 0.62 * Math.hypot(u, v);
      const c = [p[0] + p[2] * arm(x - p[0], y - p[1]), p[1] + p[3] * arm(x - p[0], y - p[1])], d = [q[0] - q[2] * arm(x - q[0], y - q[1]), q[1] - q[3] * arm(x - q[0], y - q[1])];
      link(a, from, b, to, kind, last ? 0.5 : kind === "right" ? (a.speed > 10 && !a.gates.some((g) => from - g.at < 45 && g.at < from + 4) ? 0.06 : 0.2) : 0.15, curve(p, c, d, q, 12));
    }
  }
  // ── 고가도로의 두 끝 ── 앞뒤로 30m쯤 되는 곳에서, 가운데 쪽 차로부터 차례로 짝을 짓는다
  const decks = lanes.filter((a) => a.deck);
  for (const end of [false, true]) for (const a of decks) {
    const [x, y, ux, uy] = a.on(end ? a.long : 0), sign = end ? 1 : -1, found = [];
    const rank = decks.filter((o) => { const [px, py, vx, vy] = o.on(end ? o.long : 0); return Math.hypot(px - x, py - y) < 9 && vx * ux + vy * uy > 0.9 && (px - x) * uy - (py - y) * ux < -0.5; }).length;
    for (const b of lanes) {
      if (b.deck || b.bus) continue;
      let best = null;
      for (let s = 3; s < b.long - 3; s += 1.5) {
        const [px, py, vx, vy] = b.on(s), on = ((px - x) * ux + (py - y) * uy) * sign, off = (px - x) * uy - (py - y) * ux, far = Math.abs(on - 30);
        if (on > 12 && on < 48 && Math.abs(off) < 14 && vx * ux + vy * uy > 0.85 && (!best || far < best.far)) best = { b, s, off, far };
      }
      if (best) found.push(best);
    }
    const kept = found.sort((p, q) => p.off - q.off).filter((p, i, all) => !all.some((q, j) => j !== i && Math.abs(q.off - p.off) < 1.2 && (q.far < p.far || (q.far === p.far && j < i)))), to = kept[Math.min(rank, kept.length - 1)]; // 이어지는 두 토막이 겹치면 가까운 것 하나만
    if (!to) continue;
    const from = end ? a : to.b, p = end ? a.on(a.long) : to.b.on(to.s), q = end ? to.b.on(to.s) : a.on(2), l = far(p, q) / 3;
    link(from, end ? a.long : to.s, end ? to.b : a, end ? to.s : 2, "on", end ? 1 : 0.5, curve(p, [p[0] + p[2] * l, p[1] + p[3] * l], [q[0] - q[2] * l, q[1] - q[3] * l], q, 10));
  }
  // ── 곧장 이어지는 길 ── 끊어진 차로의 다음 토막, 또는 지나가는 차로에 끼어들기
  for (const a of lanes) {
    if (a.open || a.exits.some((e) => e.from > a.long - 60 && e.weight > 0.3)) continue;
    const [x, y, ux, uy] = a.on(a.long);
    let best = null;
    for (const b of lanes) {
      if (b === a || b.bus !== a.bus) continue;
      const [px, py, vx, vy] = b.on(0), on = (px - x) * ux + (py - y) * uy, off = Math.abs((px - x) * -uy + (py - y) * ux);
      if (on > -1 && on < 100 && off < 5.5 && Math.abs(bend(ux, uy, vx, vy)) < 0.6) { const score = on + off * 8; if (!best || score < best.score) best = { b, to: 0, score }; }
    }
    if (!best) for (const [b] of close(x + ux * 10, y + uy * 10)) { // 옆으로 스며든다
      if (b === a || b.bus !== a.bus || b === best?.b) continue;
      for (let s = 6; s < b.long - 8; s += 2) { const [px, py, vx, vy] = b.on(s), on = (px - x) * ux + (py - y) * uy, off = Math.abs((px - x) * -uy + (py - y) * ux); if (on > 7 && on < 16 && off < 4.5 && Math.abs(bend(ux, uy, vx, vy)) < 0.75) { const score = 200 + off * 8 + on; if (!best || score < best.score) best = { b, to: s, score }; } }
    }
    if (!best) continue;
    const q = best.b.on(best.to), l = far([x, y], q) / 3;
    link(a, a.long, best.b, best.to, "on", 1, curve([x, y], [x + ux * l, y + uy * l], [q[0] - q[2] * l, q[1] - q[3] * l], q, Math.max(4, Math.ceil(l))));
  }
  // ── 아무도 들어오지 않는 길 ── 둘레를 지나는 차로에서 갈라져 들어오게 한다
  for (const b of lanes) {
    if (b.fed || b.fresh || b.bus) continue;
    const [x, y, ux, uy] = b.on(0);
    let best = null;
    for (const a of new Set(close(x - ux * 9, y - uy * 9).map(([o]) => o))) {
      if (a === b || a.bus) continue;
      for (let s = 8; s < a.long - 2; s += 2) { const [px, py, vx, vy] = a.on(s), on = (x - px) * ux + (y - py) * uy, off = Math.abs((px - x) * -uy + (py - y) * ux); if (on > 6 && on < 15 && off < 4.5 && Math.abs(bend(vx, vy, ux, uy)) < 0.75) { const score = off * 8 + on; if (!best || score < best.score) best = { a, s, score }; } }
    }
    if (!best) continue;
    const p = best.a.on(best.s), q = b.on(3), l = far(p, q) / 3;
    link(best.a, best.s, b, 3, "on", 0.4, curve(p, [p[0] + p[2] * l, p[1] + p[3] * l], [q[0] - q[2] * l, q[1] - q[3] * l], q, 6));
  }
  // ── 막다른 길 ── 끝에서 돌아 나온다
  for (const a of lanes) {
    if (a.open || a.bus || a.exits.some((e) => e.from > a.long - 60)) continue;
    const [x, y, ux, uy] = a.on(a.long), b = lanes.find((o) => { const [px, py, vx, vy] = o.on(0); return o !== a && !o.bus && Math.hypot(px - x, py - y) < 9 && ux * vx + uy * vy < -0.6; });
    if (b) { const q = b.on(1); link(a, a.long, b, 1, "back", 1, curve([x, y], [x + ux * 9 + uy * 4, y + uy * 9 - ux * 4], [q[0] - q[2] * 9 - q[3] * -4, q[1] - q[3] * 9 + q[2] * -4], q, 14)); } else a.dead = true;
  }
  for (const lane of lanes) lane.exits.sort((p, q) => p.from - q.from);

  // ── 버스가 서는 자리 ── 중앙 승강장은 전용차로에, 길가 정류장은 바로 옆 차로에
  const rest = (list, x, y, ux, uy, most) => {
    let best = null;
    for (const lane of list) for (let s = 10; s < lane.long; s += 3) { const [px, py, vx, vy] = lane.on(s), d = Math.hypot(px - x, py - y); if (d < most && vx * ux + vy * uy > 0.8 && (!best || d < best.d)) best = { d, lane, s }; }
    if (best) best.lane.rests.push(best.s);
  };
  for (const { a, b } of street.isles) {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = far(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], near = lanes.filter((o) => o.bus).map((o) => { let d = 1e9, w = u; for (let s = 0; s < o.long; s += 4) { const [px, py, vx, vy] = o.on(s), e = Math.hypot(px - mid[0], py - mid[1]); if (e < d) { d = e; w = [vx, vy]; } } return { o, d, w }; }).sort((p, q) => p.d - q.d)[0];
    if (near && near.d < 9) { const v = near.w; rest([near.o], mid[0] + v[0] * (l / 2 - 7), mid[1] + v[1] * (l / 2 - 7), ...v, 9); }
  }
  for (const { x, y, u } of street.stops) rest(lanes.filter((o) => !o.bus), x + u[0] * 5, y + u[1] * 5, ...u, 10);
  for (const lane of lanes) { lane.rests.sort((p, q) => p - q); delete lane.reach; }
  return { lanes, links };
}
