// 3D 임장의 큰 건물을 쌓는 연장. 건물마다 제 자리와 방향을 정해 두고(frame) 그 안의 자리 [a, b]로 벽과 지붕을 놓는다.
// 겉감이 글자면 tour-grand.js의 표에서 고르고, 숫자 묶음이면 paint()로 칠한 색이다. 높이는 모두 건물의 바닥(base)에서 잰다.
// 고리는 위에서 볼 때 시계 반대 방향이고, 벽은 바깥에서 볼 때 a가 왼쪽이다.
import { ShapeUtils, Vector2 } from "./vendor/three.js?v=188c";
import { Glow } from "./tour-glow.js?v=20261227bangbae2";
import { cellOf, holed, RECIPE } from "./tour-grand.js?v=20261227bangbae2";
import { MADE, near, paint, Pile } from "./tour-world.js?v=20261227bangbae2";


const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1e-9; return v.map((x) => x / l); };
export const area = (ring) => ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0) / 2;
export const rect = (a0, b0, a1, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
// 둥근 줄: 가운데 [a, b], 반지름 r, 각도(도, a쪽이 0이고 시계 반대 방향) from에서 to까지. rb를 주면 길쭉한 동그라미
export const arc = (a, b, r, from, to, n = 16, rb = r) => Array.from({ length: n + 1 }, (_, i) => { const t = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [a + Math.cos(t) * r, b + Math.sin(t) * rb]; });
export const circle = (a, b, r, n = 32, rb = r) => arc(a, b, r, 0, 360, n, rb).slice(0, n);

export class Mason {
  // ox, oy: 조각의 한가운데(세상의 자리), lod: 0 걸어가는 곳, 1 수백 m 밖, 2 수 km 밖
  constructor(ox, oy, lod, ground, piles = {}) {
    Object.assign(this, { ox, oy, lod, ground, grand: piles.grand || new Pile(8000), stuff: piles.stuff || new Pile(400), pane: piles.pane || new Pile(400), glow: piles.glow || new Glow(400), boards: [], trees: [], solids: [], walls: [], posts: [], decks: [] });
    this.frame(ox, oy, 1, 0);
  }

  // 건물의 자리: 원점 (x, y)와 a쪽의 방향 (dx, dy). base는 바닥의 높이
  frame(x, y, dx, dy, base = 0, seed = 0.37) {
    const l = Math.hypot(dx, dy);
    Object.assign(this, { x: x - this.ox, y: y - this.oy, ux: dx / l, uy: dy / l, base, seed });
    return this;
  }

  at([a, b]) { return [this.x + a * this.ux - b * this.uy, this.y + a * this.uy + b * this.ux]; }
  way([a, b]) { return [a * this.ux - b * this.uy, a * this.uy + b * this.ux]; }
  // 나무 한 그루. kind는 tour-tree.js의 KINDS 차례(0 느티나무, 3 소나무, 4 단풍나무), h는 땅이 아닌 데(섬, 옥상)에 설 때 그 높이
  tree(a, b, tall, kind = 0, h = this.foot(a, b)) { if (this.lod < 2) this.trees.push([...this.at([a, b]), tall, kind, h + this.base - 0.06]); }
  foot(a, b) { return this.ground.at(...this.at([a, b])) - this.base; } // 그 자리의 땅 높이

  pileOf(skin) { return typeof skin === "string" ? this.grand : skin.pane ? this.pane : this.stuff; }
  lookOf(skin, dim = 0) { return typeof skin === "string" ? [RECIPE[skin], this.seed, this.base, dim] : skin; }

  // 점 하나. n은 건물 안에서의 방향 [a, b, 위]
  point(pile, [a, b, h], n, u, v, p, q, look) { const [x, y] = this.at([a, b]), [nx, ny] = this.way(n); return pile.point(x, h + this.base, y, nx, n[2], ny, u, v, p, q, look); }

  // 창이 몇 칸, 몇 층 들어가는지. more: { n, m 칸과 층의 수, u, v 첫 칸이 시작하는 자리(m), blank 창 없이 }
  grid(skin, long, tall, { n, m, u, v = 0, blank } = {}) {
    if (typeof skin !== "string") return [0, 0, 0, 0];
    const [w, h] = cellOf(skin);
    if (blank || !holed(skin)) return [0, 0, long, tall];
    n ??= Math.max(1, Math.floor((long - (u || 0)) / w + 0.02));
    m ??= Math.max(1, Math.floor((tall - v) / h + 0.02));
    return [-(u ?? (long - n * w) / 2), -v, n, m];
  }

  // 곧은 벽. lowB와 highB는 b쪽 끝의 높이
  wall(a, b, low, high, skin, more = {}) {
    const pile = this.pileOf(skin), look = this.lookOf(skin, more.dim), long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, n = [(b[1] - a[1]) / long, (a[0] - b[0]) / long, 0], { lowB = low, highB = high } = more, [u, v, p, q] = this.grid(skin, long, Math.max(high, highB) - Math.min(low, lowB), more), put = (e, h, s) => this.point(pile, [...e, h], n, u + s, v + h - Math.min(low, lowB), p, q, look);
    pile.quad(put(a, low, 0), put(b, lowB, long), put(b, highB, long), put(a, high, 0));
  }

  // 고리를 두른 벽. more를 함수로 주면 변마다 다르게 하고, null을 돌려주면 그 변은 비운다
  ring(ring, low, high, skin, more = {}) {
    ring.forEach((a, i) => { const m = typeof more === "function" ? more(i, a, ring[(i + 1) % ring.length]) : more; if (m) this.wall(a, ring[(i + 1) % ring.length], low, high, m.skin || skin, m); });
  }

  // 위를 보는 판. down이면 아래를 본다. holes는 뚫린 자리
  cap(ring, h, skin, { down = false, dim = 0, holes = [] } = {}) {
    const pile = this.pileOf(skin), look = this.lookOf(skin, dim), all = [...ring, ...holes.flat()], world = all.map((p) => this.at(p)), x0 = near(world[0][0]), y0 = near(world[0][1]), first = pile.count;
    for (const [x, y] of world) pile.point(x, h + this.base, y, 0, down ? -1 : 1, 0, x - x0, y - y0, 0, 0, look);
    for (const [a, b, c] of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), holes.map((r) => r.map((p) => new Vector2(...p))))) down ? pile.face(first + a, first + c, first + b) : pile.face(first + a, first + b, first + c);
  }

  prism(ring, low, high, skin, roof = skin, more = {}) {
    this.ring(ring, low, high, skin, more);
    if (roof) this.cap(ring, high, roof);
    if (more.under) this.cap(ring, low, more.under, { down: true, dim: 0.35 });
  }

  // 난간벽이 솟은 옥상: 벽은 high까지, 지붕은 lip만큼 아래
  block(ring, low, high, skin, roof = "roof", lip = 1.1, more = {}) {
    this.ring(ring, low, high, skin, more);
    if (this.lod > 1 || lip < 0.05) { this.cap(ring, high, roof); return; }
    this.cap(ring, high - lip, roof);
    ring.forEach((a, i) => this.wall(ring[(i + 1) % ring.length], a, high - lip, high, typeof skin === "string" ? more.lip || skin : skin, { blank: true }));
  }

  // 비탈에서 바닥이 뜨지 않게 땅속까지 내린 밑동
  plinth(ring, skin, deep = 5) { if (this.lod < 2) this.ring(ring, -deep, 0, skin, { blank: true }); }

  // 가운데 [a, b], 폭 wide(a쪽)와 deep(b쪽)의 네모 기둥. turn(도)만큼 돌린다
  box(a, b, wide, deep, low, high, skin, { roof = skin, turn = 0, under = null, ...more } = {}) {
    const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180), ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [a + (p * wide * c) / 2 - (q * deep * s) / 2, b + (p * wide * s) / 2 + (q * deep * c) / 2]);
    this.prism(ring, low, high, skin, roof, { ...more, under });
    return ring;
  }

  // 부드럽게 굽은 벽. line은 자리의 줄, tops를 주면 위쪽 줄이 달라 기운 벽이 된다. closed면 고리다
  bend(line, low, high, skin, { tops = line, closed = false, flip = false, dim = 0, ...more } = {}) {
    const pile = this.pileOf(skin), look = this.lookOf(skin, dim), pts = closed ? [...line, line[0]] : line, up = closed ? [...tops, tops[0]] : tops, n = pts.length, along = [0], lows = typeof low === "function" ? low : () => low, highs = typeof high === "function" ? high : () => high;
    for (let i = 1; i < n; i++) along.push(along[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const tall = Math.max(...pts.map((_, i) => highs(i) - lows(i))), [u, v, p, q] = this.grid(skin, along[n - 1], tall, more), k = flip ? -1 : 1;
    const turn = (i) => { // 앞뒤 토막의 방향을 고르게 섞는다
      const side = (s, e) => { const t = [pts[e][0] - pts[s][0], pts[e][1] - pts[s][1], 0], l = [(up[s][0] + up[e][0] - pts[s][0] - pts[e][0]) / 2, (up[s][1] + up[e][1] - pts[s][1] - pts[e][1]) / 2, Math.max(0.01, highs(s) - lows(s))]; return unit(cross(t, l)); };
      const from = i > 0 ? side(i - 1, i) : closed ? side(n - 2, n - 1) : null, to = i < n - 1 ? side(i, i + 1) : closed ? side(0, 1) : null, [a, b] = [from || to, to || from];
      return unit(a.map((x, j) => (x + b[j]) * k));
    };
    const rows = pts.map((a, i) => { const m = turn(i), s = flip ? along[n - 1] - along[i] : along[i], slant = Math.hypot(up[i][0] - a[0], up[i][1] - a[1], highs(i) - lows(i)); return [this.point(pile, [...a, lows(i)], m, u + s, v, p, q, look), this.point(pile, [...up[i], highs(i)], m, u + s, v + slant, p, q, look)]; });
    for (let i = 0; i + 1 < n; i++) { const [a, d] = rows[i], [b, c] = rows[i + 1]; flip ? pile.quad(b, a, d, c) : pile.quad(a, b, c, d); }
  }

  // 돌림꼴: profile [[반지름, 높이], ...]을 [a, b] 둘레로 돌린다. 아래에서 위로 적으면 바깥을 본다. 토막마다 제 겉감을 줄 수 있다: [반지름, 높이, 겉감]
  lathe(a, b, profile, skin, { from = 0, to = 360, n = 48, smooth = false, dim = 0, squash = 1, ...more } = {}) {
    const turns = profile.slice(1).map(([r, h], i) => { const [r0, h0] = profile[i]; return unit([h - h0, r0 - r]); }); // [바깥, 위]
    profile.slice(1).forEach(([r1, h1, own, shade = dim], i) => {
      const [r0, h0] = profile[i], use = own || skin, slant = Math.hypot(r1 - r0, h1 - h0);
      if (slant < 1e-4 || use === "none") return;
      const pile = this.pileOf(use), look = this.lookOf(use, shade), wide = Math.max(r0, r1) * ((to - from) * Math.PI) / 180, [u, v, p, q] = this.grid(use, wide, slant, more), blend = (k) => unit([0, 1].map((j) => turns[Math.min(turns.length - 1, Math.max(0, k))][j] + turns[i][j])), low = smooth ? blend(i - 1) : turns[i], high = smooth ? blend(i + 1) : turns[i];
      let last = null;
      for (let k = 0; k <= n; k++) {
        const t = ((from + ((to - from) * k) / n) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), put = (r, h, [o, z], w) => this.point(pile, [a + c * r, b + s * r * squash, h], unit([c * o, (s * o) / squash, z]), u + (wide * k) / n, v + w, p, q, look), now = [put(r0, h0, low, 0), put(r1, h1, high, slant)];
        if (last) { if (r1 < 1e-4) pile.face(last[0], now[0], now[1]); else if (r0 < 1e-4) pile.face(last[0], now[1], last[1]); else pile.quad(last[0], now[0], now[1], last[1]); }
        last = now;
      }
    });
  }

  // 아무렇게나 기운 판. pts [[a, b, 높이], ...]는 바깥에서 볼 때 시계 반대 방향
  plate(pts, skin, { dim = 0, both = false, ...more } = {}) {
    const pile = this.pileOf(skin), look = this.lookOf(skin, dim), n = unit(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return [s[0] + (p[1] - q[1]) * (p[2] + q[2]), s[1] + (p[2] - q[2]) * (p[0] + q[0]), s[2] + (p[0] - q[0]) * (p[1] + q[1])]; }, [0, 0, 0]));
    const side = Math.abs(n[2]) > 0.92 ? [this.ux, -this.uy, 0] : unit([-n[1], n[0], 0]), up = cross(n, side), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], us = pts.map((p) => dot(p, side)), vs = pts.map((p) => dot(p, up)), u0 = Math.min(...us), v0 = Math.min(...vs), [u, v, p, q] = this.grid(skin, Math.max(...us) - u0, Math.max(...vs) - v0, more);
    const ids = pts.map((at, i) => this.point(pile, at, n, u + us[i] - u0, v + vs[i] - v0, p, q, look));
    if (pts.length < 5) for (let i = 2; i < pts.length; i++) pile.face(ids[0], ids[i - 1], ids[i]);
    else for (const tri of ShapeUtils.triangulateShape(pts.map((x) => new Vector2(dot(x, side), dot(x, up))), [])) { // 어느 쪽으로 도는지는 판의 방향에 맞춘다
      const [a, b, c] = tri.map((i) => pts[i]), [i, j, k] = tri.map((x) => ids[x]);
      dot(cross(b.map((x, y) => x - a[y]), c.map((x, y) => x - a[y])), n) > 0 ? pile.face(i, j, k) : pile.face(i, k, j);
    }
    if (both) this.plate([...pts].reverse(), skin, { dim, ...more });
  }

  // 둥근 지붕을 덮은 통로: a에서 b까지, 폭 wide, 처마 높이 low, 솟은 높이 rise. ends면 양끝도 막는다
  vault(a, b, wide, low, rise, skin, { n = 10, ends = null, under = null, ...more } = {}) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], side = [-d[1], d[0]], pile = this.pileOf(skin), look = this.lookOf(skin), R = (wide * wide / 4 + rise * rise) / (2 * rise), half = Math.asin(Math.min(1, wide / 2 / R)), full = R * half * 2, [u, v, p, q] = this.grid(skin, long, full, more);
    const at = (e, t) => { const o = Math.sin(t) * R, h = low + rise - R + Math.cos(t) * R; return [e[0] + side[0] * o, e[1] + side[1] * o, h]; };
    let last = null;
    for (let k = 0; k <= n; k++) {
      const t = -half + (half * 2 * k) / n, m = [side[0] * Math.sin(t), side[1] * Math.sin(t), Math.cos(t)], w = (full * k) / n, now = [this.point(pile, at(a, t), m, u, v + w, p, q, look), this.point(pile, at(b, t), m, u + long, v + w, p, q, look)];
      if (last) pile.quad(last[0], last[1], now[1], now[0]);
      last = now;
    }
    const arch = (e) => Array.from({ length: n + 1 }, (_, k) => at(e, -half + (half * 2 * k) / n));
    if (ends) { this.plate(arch(a).reverse(), ends); this.plate(arch(b), ends); }
    if (under) for (let k = 0; k < n; k++) { // 밑에서 올려다본 쪽
      const [s, t] = [k, k + 1].map((i) => -half + (half * 2 * i) / n), low = (e, i) => { const [x, y, h] = at(e, i); return [x, y, h - 0.12]; };
      this.plate([low(a, s), low(a, t), low(b, t), low(b, s)], under, { dim: 0.3 });
    }
  }

  // 둥근 막대. 양끝은 [a, b, 높이]
  rod(p, q, r, skin, { thin = r, sides = this.lod ? 4 : 8 } = {}) {
    const pile = this.pileOf(skin), look = this.lookOf(skin), d = unit(q.map((v, i) => v - p[i])), long = Math.hypot(...q.map((v, i) => v - p[i])), u = unit(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), w = cross(d, u);
    let last = null;
    for (let k = 0; k <= sides; k++) {
      const t = (k / sides) * Math.PI * 2, n = u.map((v, i) => v * Math.cos(t) + w[i] * Math.sin(t)), now = [this.point(pile, p.map((v, i) => v + n[i] * r), n, t * r, 0, 0, 0, look), this.point(pile, q.map((v, i) => v + n[i] * thin), n, t * r, long, 0, 0, look)];
      if (last) pile.quad(last[0], now[0], now[1], last[1]);
      last = now;
    }
  }

  // 기둥. 주두가 있으면 [벌어지는 반지름, 높이]
  column(a, b, r, low, high, skin, { n = this.lod ? 6 : 14, head = null, foot = null } = {}) {
    const line = [[r, foot ? low + foot[1] : low], [r, head ? high - head[1] : high]];
    if (foot) line.unshift([foot[0], low]);
    if (head) line.push([head[0], high]);
    this.lathe(a, b, line, skin, { n });
    if (!this.lod) { const [x, y] = this.at([a, b]); this.posts.push([x, y, r, high + this.base]); }
  }

  // 벽에 붙인 글자. (a, b)는 아랫변의 가운데, face는 글자가 보는 쪽(도, a쪽이 0)
  sign(text, a, b, h, face, tall, { out = 0.12, ink = "#FFFFFF", glow = 3, most = 200, ...more } = {}) {
    const t = (face * Math.PI) / 180, n = [Math.cos(t), Math.sin(t)], [x, y] = this.at([a + n[0] * out, b + n[1] * out]), [nx, ny] = this.way(n);
    this.boards.push({ text, x, y, h: h + this.base, nx, ny, tall, most, paper: null, ink, glow, ...more });
  }

  // 벽을 훑는 빛: a에서 b까지의 벽을 from에서 to 높이로
  wash(a, b, from, to, hue = "warm", more = {}) {
    const p = this.at(a), q = this.at(b), long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-6, ux = (q[0] - p[0]) / long, uy = (q[1] - p[1]) / long;
    this.glow.wash({ a: p, b: q, long, ux, uy, nx: uy, ny: -ux }, 0, long, from + this.base, to + this.base, hue, more);
  }

  line(p, q, hue = "warm", more = {}) { this.glow.line([...this.at(p), p[2] + this.base], [...this.at(q), q[2] + this.base], hue, more); }
  rim(ring, h, hue = "warm", more = {}, closed = true) { this.glow.path(ring.map((p) => [...this.at(p), h + this.base]), hue, more, closed); }
  spot(p, hue, more) { this.glow.spot([...this.at(p), p[2] + this.base], hue, more); }
  pool(a, b, reach, power) { this.glow.pool(...this.at([a, b]), reach, power); }

  // 몸이 막히는 자리와 올라설 수 있는 자리
  solid(ring, top) { this.solids.push({ ring: ring.map((p) => this.at(p)), top: top + this.base }); }
  fence(a, b, low, high) { this.walls.push([this.at(a), this.at(b), low + this.base, high + this.base]); }
  deck(ring, top) { this.decks.push([ring.map((p) => this.at(p)), top + this.base]); }
}
