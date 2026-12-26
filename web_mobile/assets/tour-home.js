// 3D 임장의 집 안: 평면도(tour-plans.js) 하나로 방과 벽, 문과 창, 마감과 가구를 세운다. 화면 뒤의 일꾼에서 돈다.
// 자리는 평면도 그대로다: 거실 창이 있는 앞면이 y=0이고 y가 커질수록 집 안쪽, 거실 바닥이 높이 0이다.
import * as D from "./tour-decor.js?v=20261227inside3";
import { box4, dice, inRing, skin, tint } from "./tour-nook.js?v=20261227inside3";

const TURN = { N: 0, S: 180, E: -90, W: 90 }, WET = new Set(["bath", "entry", "balcony", "utility", "ac", "shelter"]);
const ringOf = (r) => (Array.isArray(r[2]) ? r[2] : box4(r[2], r[3], r[4], r[5]));
const boxOf = (ring) => [Math.min(...ring.map((p) => p[0])), Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[1]))];
const over = (p, q, k = 0) => p[0] < q[2] + k && p[2] > q[0] - k && p[1] < q[3] + k && p[3] > q[1] - k;
const areaOf = (ring) => Math.abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0) / 2);

// 좌우가 뒤집힌 집
export function flip(unit) {
  const w = unit.size[0], x = (a, b, c, d) => [+(w - c).toFixed(3), b, +(w - a).toFixed(3), d], side = { E: "W", W: "E", N: "N", S: "S" };
  return { ...unit, flipped: !unit.flipped, rooms: unit.rooms.map((r) => (Array.isArray(r[2]) ? [r[0], r[1], r[2].map(([a, b]) => [+(w - a).toFixed(3), b]).reverse()] : [r[0], r[1], ...x(r[2], r[3], r[4], r[5])])), ways: unit.ways.map(([k, ...b]) => [k, ...x(...b)]), fit: unit.fit?.map(([k, a, b, c, d, f]) => [k, ...x(a, b, c, d), side[f]]) };
}

const LOOK = { floor: "wood", wood: "#B99C78", tile: "#D8D3C8", wall: "#EEEBE4", art: "#D3CCC0", door: "#E9E6DF", kitchen: ["#EFEDE8", "#EFEDE8"], top: "#E3DED5", bath: ["#D9D5CD", "#A7A197"] };

export function buildHome(n, unit, { ceil = 2.35, look = {}, seed = 1, year = 2015 } = {}) {
  const k = { ...LOOK, ...look }, roll = dice(seed * 97 + 13), pick = (list) => list[Math.floor(roll() * list.length)], C = ceil, old = year < 2006;
  const wall = skin(k.wall, "paper"), white = skin("#F4F2ED", "plain", { gloss: 0.12 }), roof = skin("#F5F3EE"), trim = skin(tint(k.door, 0.25), "plain", { gloss: 0.3 }), doorSkin = skin(k.door, old ? "grain" : "plain", { gloss: 0.3 }), frame = skin(old ? "#EDEBE5" : "#4A4B4C", "plain", { gloss: 0.4 }), tileWall = skin(k.bath[0], "tile", { gloss: 0.55, size: 0.6 }), tileFloor = skin(k.bath[1], "tile", { gloss: 0.3, size: 0.3 }), plain = skin("#D9D7D1"), cement = skin("#C9C7C1", "tile", { gloss: 0.25, size: 0.3 });
  const main = k.floor === "tile" ? skin(k.tile, "marble", { gloss: 0.72, size: 0.8 }) : skin(k.wood, "plank", { gloss: 0.42, size: 0.15 }), wood = skin(k.wood, "plank", { gloss: 0.4, size: 0.15 }), stone = skin(tint(k.tile, -0.08), "marble", { gloss: 0.75, size: 0.6 });
  const floorOf = { entry: stone, bath: tileFloor, balcony: cement, utility: cement, ac: cement, shelter: cement, bed: wood, master: wood, study: wood, dress: wood, store: wood }, low = { entry: -0.06, bath: -0.05, balcony: -0.08, utility: -0.06, ac: -0.08, shelter: -0.03 };

  // ── 방과 문 ─────────────────────────────────────────────
  const rooms = unit.rooms.map((r) => { const ring = ringOf(r), use = r[0]; return { use, label: r[1], ring, box: boxOf(ring), area: areaOf(ring), floor: low[use] || 0, high: use === "bath" ? Math.min(2.25, C) : C, taken: [], zones: [], holes: ring.map(() => []), sun: [] }; });
  for (const r of rooms) r.i = n.room(r.label, r.ring, { floor: r.floor, high: r.high - r.floor, use: r.use });
  const at = (x, y) => rooms.find((r) => inRing(x, y, r.ring));
  const ways = unit.ways.map(([kind, x0, y0, x1, y1]) => {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, e = 0.04, L = at(x0 - e, my), R = at(x1 + e, my), B = at(mx, y0 - e), T = at(mx, y1 + e), thin = x1 - x0 < y1 - y0, flat = !!(thin && (L || R)) || !(B || T); // flat이면 벽이 세로로 서 있다
    const a = flat ? L : B, b = flat ? R : T, out = !a || !b, big = kind === "big", sill = kind === "win" ? ((a || b).use === "kitchen" || (a || b).use === "bath" || Math.max(x1 - x0, y1 - y0) < 0.95 ? 1.15 : old ? 0.9 : 0.62) : big ? 0.1 : 0;
    const floor = Math.max(...[a, b].filter(Boolean).map((r) => r.floor)), top = kind === "win" || big ? C - (old ? 0.3 : 0.16) : kind === "open" ? C - 0.08 : kind === "slide" ? C - 0.16 : 2.1;
    return { kind, x0, y0, x1, y1, a, b, flat, out, low: kind === "win" || big ? sill : floor, high: Math.min(top, ...[a, b].filter(Boolean).map((r) => r.high - 0.03)), wide: flat ? y1 - y0 : x1 - x0, thick: flat ? x1 - x0 : y1 - y0 };
  });
  for (const r of rooms) r.ring.forEach((p, i) => { // 벽마다 뚫린 곳
    const q = r.ring[(i + 1) % r.ring.length], long = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / long, uy = (q[1] - p[1]) / long, upright = Math.abs(ux) < 0.5;
    for (const w of ways) {
      if ((w.a !== r && w.b !== r) || w.flat !== upright) continue;
      const line = upright ? p[0] : p[1], near = w.a === r ? (upright ? w.x0 : w.y0) : upright ? w.x1 : w.y1;
      if (Math.abs(line - near) > 0.06) continue;
      const s = [[w.x0, w.y0], [w.x1, w.y1]].map(([x, y]) => (x - p[0]) * ux + (y - p[1]) * uy).sort((m, o) => m - o);
      if (s[1] < 0.05 || s[0] > long - 0.05) continue;
      const hole = { from: Math.max(0, s[0]), to: Math.min(long, s[1]), low: w.low, high: w.high, way: w };
      r.holes[i].push(hole);
      const deep = { door: 0.82, slide: 0.55, open: 0.6, front: 0.8, big: 0.32, win: 0 }[w.kind];
      if (deep) { const c = (v, o) => [p[0] + ux * v - uy * o, p[1] + uy * v + ux * o], [e, f] = [c(hole.from, 0), c(hole.to, deep)]; r.zones.push([Math.min(e[0], f[0]), Math.min(e[1], f[1]), Math.max(e[0], f[0]), Math.max(e[1], f[1])]); }
      if (w.kind !== "win" && w.kind !== "big") { const m = (hole.from + hole.to) / 2; (r.gates ||= []).push([p[0] + ux * m - uy * 0.36, p[1] + uy * m + ux * 0.36]); }
    }
  });

  const edges = (r) => r.ring.map((p, i) => { const q = r.ring[(i + 1) % r.ring.length], long = Math.hypot(q[0] - p[0], q[1] - p[1]); return { i, p, q, long, ux: (q[0] - p[0]) / long, uy: (q[1] - p[1]) / long, holes: r.holes[i], turn: (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI }; });

  // ── 벽과 바닥과 천장 ────────────────────────────────────
  for (const r of rooms) {
    n.in(r.i);
    const wet = r.use === "bath", bare = ["balcony", "utility", "ac", "shelter"].includes(r.use), s = wet ? tileWall : bare ? plain : wall;
    n.flat(r.ring, r.floor, floorOf[r.use] || main);
    n.round(r.ring, r.floor, r.high, s, (i) => r.holes[i].map((h) => [h.from, h.to, h.low, h.high]));
    // 걸레받이와 천장 몰딩
    if (!wet) for (const e of edges(r)) n.put(e.p[0], e.p[1], r.floor, e.turn, () => {
      const gaps = e.holes.filter((h) => h.low < 0.12).sort((a, b) => a.from - b.from); let from = 0;
      for (const [a, b] of [...gaps.map((h) => [h.from, h.to]), [e.long, e.long]]) { if (a - from > 0.03) n.box(from, 0, 0, a, 0.012, bare ? 0.06 : 0.075, bare ? cement : trim, { faces: "NT" }); from = b; }
      if (!bare) n.box(0, 0, r.high - r.floor - 0.035, e.long, 0.02, r.high - r.floor, white, { faces: "NB" });
    });
  }
  // 천장: 거실과 안방은 가운데를 한 단 올리고 그 둘레에 간접등을 넣는다
  const seatOf = (r) => { // 큰 창이 있는 쪽의 네모난 자리
    const w = r.holes.flat().filter((h) => h.way.kind === "big" || (h.way.kind === "slide" && [h.way.a, h.way.b].some((o) => o?.use === "balcony")) || h.way.kind === "win").sort((p, q) => q.way.wide * (q.way.kind === "win" ? 0.5 : 1) - p.way.wide * (p.way.kind === "win" ? 0.5 : 1))[0]?.way;
    if (!w || w.flat) return null;
    const south = w.b === r, y = south ? w.y1 : w.y0, d = south ? 1 : -1, cx = (w.x0 + w.x1) / 2;
    const cut = (h) => { const xs = []; r.ring.forEach(([a, b], i) => { const [p, q] = r.ring[(i + 1) % r.ring.length]; if (b > h !== q > h) xs.push(a + ((h - b) / (q - b)) * (p - a)); }); xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) if (cx > xs[i] && cx < xs[i + 1]) return [xs[i], xs[i + 1]]; return null; };
    const [L, R] = cut(y + d * 1.4) || cut(y + d * 0.3) || [0, 0]; let deep = 0.2; while (deep < 9) { const c = cut(y + d * (deep + 0.1)); if (!c || c[0] > L + 0.35 || c[1] < R - 0.35) break; deep += 0.1; }
    return { L, R, y, d, deep, way: w, wide: R - L };
  };
  for (const r of rooms) {
    n.in(r.i);
    const fine = r.use === "living" || r.use === "master", seat = fine && seatOf(r); r.seat = seat;
    if (!seat || seat.wide < 2.6 || C < 2.28) { n.flat(r.ring, r.high, r.use === "bath" ? white : roof, { down: true }); continue; }
    const m = 0.42, far = Math.min(seat.deep, r.use === "living" ? 4.4 : 3.6), [y0, y1] = [seat.y + seat.d * m, seat.y + seat.d * (far - m * 0.7)].sort((a, b) => a - b), t = [seat.L + m, y0, seat.R - m, y1], up = 0.11; r.tray = t;
    n.flat(r.ring, C, roof, { down: true, holes: [box4(...t)] }); n.flat(box4(t[0] - 0.09, t[1] - 0.09, t[2] + 0.09, t[3] + 0.09), C + up, roof, { down: true });
    const c = box4(...t), glow = skin("#FFE8C6", "plain", { emit: 0.62 });
    c.forEach((p, i) => { const q = c[(i + 1) % 4]; n.wall(p, q, C, C + 0.035, roof, [], { stop: false }); }); // 안쪽을 보는 턱
    const o = box4(t[0] - 0.09, t[1] - 0.09, t[2] + 0.09, t[3] + 0.09); o.forEach((p, i) => n.wall(p, o[(i + 1) % 4], C, C + up, glow, [], { stop: false }));
    for (const [x, y, w, d] of [[(t[0] + t[2]) / 2, t[1], t[2] - t[0], 0.2], [(t[0] + t[2]) / 2, t[3], t[2] - t[0], 0.2], [t[0], (t[1] + t[3]) / 2, 0.2, t[3] - t[1]], [t[2], (t[1] + t[3]) / 2, 0.2, t[3] - t[1]]]) n.lamp(x, y, C - 0.02, { wide: w, deep: d, power: 0.32, warm: 0.95, show: false });
  }

  // ── 문과 창 ─────────────────────────────────────────────
  for (const w of ways) {
    const r = w.a && w.b ? (WET.has(w.a.use) ? w.b : w.a) : w.a || w.b, inner = w.a || w.b; n.in(inner.i);
    // 제자리: x는 벽을 따라, y는 두께. 방(inner)에서 바깥을 볼 때가 -y가 되게 돌린다
    const outWay = w.out ? (w.flat ? (w.a ? "E" : "W") : w.a ? "N" : "S") : w.flat ? "E" : "N", turn = { N: 180, S: 0, E: 90, W: -90 }[outWay], cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2, W = w.wide / 2, H = w.thick / 2, h0 = w.low, h1 = w.high;
    n.put(cx, cy, 0, turn, () => {
      const lined = w.kind === "door" || w.kind === "front" || w.kind === "slide" ? trim : w.out ? skin(tint(k.wall, 0.1), "plain", { gloss: 0.15 }) : wall;
      n.sheet([-W, -H, h0], [-W, H, h0], [-W, H, h1], [-W, -H, h1], lined); n.sheet([W, H, h0], [W, -H, h0], [W, -H, h1], [W, H, h1], lined); n.sheet([-W, H, h1], [W, H, h1], [W, -H, h1], [-W, -H, h1].map((v) => v), lined);
      n.sheet([-W, -H, h0], [W, -H, h0], [W, H, h0], [-W, H, h0], w.out && w.kind !== "front" ? skin("#E6E2DA", "marble", { gloss: 0.6, size: 1.2 }) : w.kind === "open" ? main : skin(tint(k.door, -0.12), "plain", { gloss: 0.4 }));
      for (const e of [-W, W]) n.bar([e, H], [e, -H], h0, h1); // 문설주의 두께: 눈이 벽 속으로 들지 않게
      if (w.kind === "win" || w.kind === "big") {
        const y = -H + 0.05, bar = (x0, z0, x1, z1, d = 0.05) => n.box(x0, y - d / 2, z0, x1, y + d / 2, z1, frame, { faces: "NSEWTB" }), t = 0.045, parts = w.wide > 2.7 ? 3 : w.wide > 1 ? 2 : 1, mid = w.kind === "big" && !old && h0 < 0.4 ? 1.05 : 0;
        bar(-W, h0, W, h0 + t, 0.08); bar(-W, h1 - t, W, h1, 0.08); bar(-W, h0, -W + t, h1, 0.08); bar(W - t, h0, W, h1, 0.08); for (let i = 1; i < parts; i++) { const x = -W + (w.wide * i) / parts; bar(x - 0.028, h0, x + 0.028, h1); } if (mid) bar(-W, mid - 0.028, W, mid + 0.028);
        n.pane([-W + t, y], [W - t, y], h0 + t, h1 - t, { panes: parts, bars: mid ? (mid - h0) / (h1 - h0) : 0, open: 0.86 });
        n.bar([W, y], [-W, y], -0.2, Math.max(h0, 1.1)); inner.sun.push(w);
      } else if (w.kind === "door") {
        // 활짝 열어 둔 문짝. 벽 쪽으로 붙는 쪽과 여는 방을 고른다
        const into = [w.a, w.b].sort((p, q) => rank(q) - rank(p))[0], side = into === (w.flat ? w.a : w.a) ? (turn === 90 ? 1 : 1) : -1, dirs = [[-1, side], [1, side]].map(([e, f]) => { const p = n.at(e * W, f * H), v = n.way(0, f), u = n.way(e, 0), rect = [Math.min(p[0], p[0] + v[0] * w.wide, p[0] + u[0] * 0.06), Math.min(p[1], p[1] + v[1] * w.wide, p[1] + u[1] * 0.06), Math.max(p[0], p[0] + v[0] * w.wide, p[0] + u[0] * 0.06), Math.max(p[1], p[1] + v[1] * w.wide, p[1] + u[1] * 0.06)], room = [w.a, w.b].find((o) => inRing(p[0] + v[0] * 0.3 - u[0] * 0.05, p[1] + v[1] * 0.3 - u[1] * 0.05, o.ring)); return { e, f, rect, room, bad: !room || (unit.fit || []).some((b) => over(rect, b.slice(1, 5), -0.03)) || !inRing(p[0] + v[0] * (w.wide - 0.05) + u[0] * 0.02, p[1] + v[1] * (w.wide - 0.05) + u[1] * 0.02, room.ring) }; }), best = dirs.find((d) => !d.bad) || dirs[0], glassy = into?.use === "utility" || into?.use === "balcony";
        n.in((best.room || inner).i);
        n.put(best.e * W, best.f * (H + 0.004), 0, best.e * best.f > 0 ? -4 : 4, () => {
          const e = best.e, f = best.f, x0 = Math.min(0, e * 0.038), x1 = Math.max(0, e * 0.038), y0 = Math.min(0, f * (w.wide - 0.01)), y1 = Math.max(0, f * (w.wide - 0.01));
          n.box(x0, y0, h0 + 0.008, x1, y1, h1 - 0.004, doorSkin, { faces: "NSEWT", step: 0.7 });
          n.solids.push({ ring: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((q) => n.at(...q).slice(0, 2)), low: h0, top: h1, eye: true }); // 열린 문짝은 눈(카메라)만 막는다
          if (!old) for (const q of [0.02]) n.box(e > 0 ? x0 - 0.001 : x1 - q + 0.001, y0 + 0.1, h0 + 0.15, e > 0 ? x0 + q - 0.001 : x1 + 0.001, y1 - 0.1, h0 + 0.158, skin(tint(k.door, -0.15)), { faces: "EW" });
          for (const x of [x0 - 0.05, x1 + 0.012]) { n.rod([x < x0 ? x0 : x1, f * (w.wide - 0.07), 1], [x < x0 ? x0 - 0.045 : x1 + 0.045, f * (w.wide - 0.07), 1], 0.009, D.METAL.steel, { n: 6 }); n.rod([x < x0 ? x0 - 0.045 : x1 + 0.045, f * (w.wide - 0.07), 1], [x < x0 ? x0 - 0.045 : x1 + 0.045, f * (w.wide - 0.19), 1], 0.009, D.METAL.steel, { n: 6 }); }
          if (glassy) n.sheet([e > 0 ? x0 - 0.002 : x1 + 0.002, e > 0 ? y1 - 0.12 : y0 + 0.12, h0 + 0.9], [e > 0 ? x0 - 0.002 : x1 + 0.002, e > 0 ? y0 + 0.12 : y1 - 0.12, h0 + 0.9], [e > 0 ? x0 - 0.002 : x1 + 0.002, e > 0 ? y0 + 0.12 : y1 - 0.12, h1 - 0.15], [e > 0 ? x0 - 0.002 : x1 + 0.002, e > 0 ? y1 - 0.12 : y0 + 0.12, h1 - 0.15], skin("#B9C6C4", "plain", { gloss: 0.9 }));
        });
        n.in(inner.i);
        for (const f of [1, -1]) for (const [a, b, c, d] of [[-W - 0.05, h0, -W + 0.004, h1 + 0.05], [W - 0.004, h0, W + 0.05, h1 + 0.05], [-W, h1 - 0.004, W, h1 + 0.05]]) n.box(a, f > 0 ? H : -H - 0.012, b, c, f > 0 ? H + 0.012 : -H, d, trim, { faces: f > 0 ? "NEWTB" : "SEWTB" });
      } else if (w.kind === "slide") { // 유리 미닫이. 한 짝은 열려 있다
        const many = w.wide > 2.2 ? 4 : 2, p = w.wide / many, dark = skin([w.a, w.b].some((o) => o.use === "entry") ? "#33343A" : old ? "#E9E6DF" : "#55575A", "plain", { gloss: 0.4 });
        const three = [w.a, w.b].some((o) => o.use === "entry") && w.wide < 2.2, wing_ = three ? w.wide / 3 : p, from = three ? W / 3 : 0; // 현관의 중문은 세 짝이 한쪽으로 포개져 넓게 열린다
        for (let i = 0; i < (three ? 3 : many); i++) { const shut = i >= many / 2, x = three ? from : shut ? -W + p * i : -W + p * (i + many / 2), y = three ? (i - 1) * 0.036 : shut ? 0.022 : -0.022, p_ = wing_; for (const [a, b, c, d] of [[x, h0, x + 0.035, h1], [x + p_ - 0.035, h0, x + p_, h1], [x, h0, x + p_, h0 + 0.06], [x, h1 - 0.05, x + p_, h1]]) n.box(a, y - 0.017, b, c, y + 0.017, d, dark, { faces: "NSEWTB" }); n.clear([x + 0.035, y], [x + p_ - 0.035, y], h0 + 0.06, h1 - 0.05, "#AFC0BE"); }
        n.bar([from, 0], [W, 0], h0 - 0.1, h0 + 0.9);
        for (const o of [w.a, w.b]) if (o.use !== "balcony" && [w.a, w.b].some((q) => q.use === "balcony")) { n.in(o.i); const up = o === (turn === 90 ? w.a : w.a) ? 1 : -1; n.pane([-W * up, 0], [W * up, 0], h0 + 0.06, h1 - 0.05, { glass: false, sky: 0, panes: many }); } // 발코니를 지나 드는 햇빛
      } else if (w.kind === "front") {
        n.leaf("front", { hinge: [-W, H - 0.05], swing: -96, stop: [[-W, 0], [W, 0]], auto: 1.5 }, () => {
          const steelDoor = skin(tint(k.door === LOOK.door ? "#5B5650" : k.door, -0.35), "grain", { gloss: 0.4 });
          n.box(0.012, -0.05, h0 + 0.01, w.wide - 0.012, 0, h1 - 0.01, steelDoor, { faces: "NSEWTB", step: 0.6, skins: { N: white } });
          n.box(w.wide - 0.16, -0.075, 0.92, w.wide - 0.07, -0.05, 1.28, D.METAL.black); n.box(w.wide - 0.15, 0, 0.94, w.wide - 0.08, 0.03, 1.26, D.METAL.black); for (const y of [-0.12, 0.075]) n.rod([w.wide - 0.115, y, 0.88], [w.wide - 0.115, y, 1.2], 0.013, D.METAL.steel, { n: 7 });
          n.lathe(w.wide / 2, 0.003, [[0.014, 1.5], [0.014, 1.501]], D.METAL.dark, { n: 8 });
        });
        for (const [a, b, c, d] of [[-W - 0.06, h0, -W + 0.004, h1 + 0.06], [W - 0.004, h0, W + 0.06, h1 + 0.06], [-W, h1 - 0.004, W, h1 + 0.06]]) { n.box(a, H, b, c, H + 0.014, d, trim, { faces: "NEWTB" }); n.box(a, -H - 0.014, b, c, -H, d, skin("#57534D", "metal", { gloss: 0.4 }), { faces: "SEWTB" }); }
      }
    });
    if (w.a && w.b) n.link(w.a.i, w.b.i, w.wide * (h1 - h0) * (w.kind === "slide" ? 0.85 : 1));
  }
  function rank(r) { return { bath: 1, store: 0, utility: 0, balcony: 0, entry: 0, living: 1, hall: 1 }[r?.use] ?? 3; }

  // ── 붙박이 ──────────────────────────────────────────────
  // 네모 자리 [x0, y0, x1, y1]에 앞이 face를 보게 놓는다
  const set = (r, b, face, run, { solid = true } = {}) => { const [x0, y0, x1, y1] = b, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, tall = face === "E" || face === "W"; n.in(r.i); n.put(face === "E" ? x0 : face === "W" ? x1 : cx, face === "N" ? y0 : face === "S" ? y1 : cy, r.floor, TURN[face], () => run(tall ? y1 - y0 : x1 - x0, tall ? x1 - x0 : y1 - y0)); if (solid) r.taken.push([...b]); };
  const lit = (r, b, face) => ways.some((w) => (w.kind === "win" || w.kind === "slide") && (w.a === r || w.b === r) && over([w.x0, w.y0, w.x1, w.y1], b, 0.12) && ({ N: w.y1 < b[1] + 0.1, S: w.y0 > b[3] - 0.1, E: w.x1 < b[0] + 0.1, W: w.x0 > b[2] - 0.1 })[face]); // 등 뒤에 창이 있는지
  const install = ([kind, x0, y0, x1, y1, face]) => {
    const b = [x0, y0, x1, y1], r = at((x0 + x1) / 2, (y0 + y1) / 2); if (!r) return;
    const H = r.high - r.floor;
    set(r, b, face, (w, d) => {
      if (kind === "sink" || kind === "cook") D.counter(n, { wide: w, deep: d, kind, low: k.kitchen[0], high: k.kitchen[1], top: k.top, up: !lit(r, b, face), ceil: H });
      else if (kind === "island") D.island(n, { wide: w, deep: d, low: k.kitchen[1] === k.kitchen[0] ? tint(k.kitchen[0], -0.05) : k.kitchen[1], top: k.top, stools: w > 1.5 ? 3 : 2 });
      else if (kind === "fridge") D.fridge(n, { wide: w, deep: d, ceil: H, frame: k.kitchen[0] });
      else if (kind === "tall") D.closet(n, { wide: w, deep: d, tall: H - 0.01, hex: k.kitchen[1] });
      else if (kind === "closet") D.closet(n, { wide: w, deep: d, tall: H - 0.01, hex: tint(k.door, 0.1), mirror: r.use === "dress" });
      else if (kind === "shoes") D.shoes(n, { wide: w, deep: d, tall: H - 0.01, hex: tint(k.door, 0.1) });
      else if (kind === "toilet") D.toilet(n); else if (kind === "basin") D.basin(n, { wide: w, deep: Math.min(d, 0.52), hex: k.bath[0], high: H }); else if (kind === "tub") D.tub(n, w, d); else if (kind === "shower") D.shower(n, w, d, H);
      else if (kind === "washer") D.washer(n, { stack: H > 2.1 }); else if (kind === "vanity") D.vanity(n, { wide: w, hex: tint(k.door, 0.05) }); else if (kind === "desk") D.desk(n, { wide: w, deep: d });
    });
    if (kind === "shower") { r.taken.pop(); r.keep = [...(r.keep || []), b]; }
  };
  (unit.fit || []).forEach(install);

  // ── 가구를 놓을 자리 찾기 ───────────────────────────────
  // 문과 문 사이를 사람이 다닐 수 있는지
  const passable = (r) => {
    if (!r.gates || r.gates.length < 1) return true;
    const [x0, y0, x1, y1] = r.box, e = 0.1, m = 0.23, nx = Math.ceil((x1 - x0) / e), ny = Math.ceil((y1 - y0) / e), free = (x, y) => [[m, 0], [-m, 0], [0, m], [0, -m]].every(([a, b]) => inRing(x + a, y + b, r.ring)) && !r.taken.some((b) => x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m), seen = new Uint8Array(nx * ny), cell = ([x, y]) => { let best = -1, far = 0.6; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = x0 + (i + 0.5) * e, b = y0 + (j + 0.5) * e, d = Math.hypot(a - x, b - y); if (d < far && free(a, b)) { far = d; best = j * nx + i; } } return best; }, starts = r.gates.map(cell);
    if (starts.some((s) => s < 0)) return false;
    const todo = [starts[0]]; seen[starts[0]] = 1; let room = 0;
    while (todo.length) { const c = todo.pop(), i = c % nx, j = (c - i) / nx; room++; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const q = b * nx + a; if (a < 0 || b < 0 || a >= nx || b >= ny || seen[q] || !free(x0 + (a + 0.5) * e, y0 + (b + 0.5) * e)) continue; seen[q] = 1; todo.push(q); } }
    return starts.every((s) => seen[s]) && room * e * e > Math.min(0.5, r.area * 0.12);
  };
  const fits = (r, b, gap = 0) => { const [x0, y0, x1, y1] = b, e = 0.015; for (const [x, y] of [[x0 + e, y0 + e], [x1 - e, y0 + e], [x1 - e, y1 - e], [x0 + e, y1 - e], [(x0 + x1) / 2, y0 + e], [(x0 + x1) / 2, y1 - e], [x0 + e, (y0 + y1) / 2], [x1 - e, (y0 + y1) / 2]]) if (!inRing(x, y, r.ring)) return false; return !r.taken.some((t) => over(b, t, gap)) && !r.zones.some((t) => over(b, t, -0.01)) && !(r.keep || []).some((t) => over(b, t)); };
  // 벽에 등을 대고 w×d를 놓을 가장 좋은 자리
  const against = (r, w, d, { tall = false, gap = 0.02, score = () => 0, front = 0, off = 0, step = 0.1 } = {}) => {
    const list = [];
    for (const e of edges(r)) {
      if (e.long < w + 0.02) continue;
      const face = Math.abs(e.ux) > 0.5 ? (e.ux > 0 ? "N" : "S") : e.uy > 0 ? "W" : "E", spots = [w / 2 + 0.005, e.long - w / 2 - 0.005]; for (let s = w / 2 + step; s < e.long - w / 2; s += step) spots.push(s);
      for (const s of spots) {
        if (tall && e.holes.some((h) => h.from < s + w / 2 && h.to > s - w / 2)) continue;
        if (e.holes.some((h) => h.low < 0.3 && h.from < s + w / 2 && h.to > s - w / 2)) continue;
        const c = (v, o) => [e.p[0] + e.ux * v - e.uy * o, e.p[1] + e.uy * v + e.ux * o], box = (deep) => { const [p, q] = [c(s - w / 2, off), c(s + w / 2, deep + off)]; return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; }, b = box(d);
        if (!fits(r, b, gap) || (front && !fits(r, box(d + front), 0))) continue;
        const lone = Math.min(s - w / 2, e.long - s - w / 2), pane = e.holes.some((h) => h.low >= 0.3 && h.from < s + w / 2 && h.to > s - w / 2);
        list.push({ box: b, face, edge: e, s, lone, pane, v: score({ edge: e, s, lone, pane, box: b, face }) });
      }
    }
    return list.sort((a, b) => b.v - a.v);
  };
  const lay = (r, list, run, tries = 14) => { let i = 0; for (const o of list) { if (i++ > tries * 6 || (i > tries && i % 5)) { if (i > tries * 6) break; continue; } r.taken.push(o.box); if (passable(r)) { r.taken.pop(); set(r, o.box, o.face, (w, d) => run(w, d, o)); return o; } r.taken.pop(); } return null; };

  // ── 붙박이를 적지 않은 평면: 욕실, 부엌, 현관, 드레스룸, 다용도실을 스스로 채운다 ──
  const own = unit.fit || []; if (!unit.fit) {
    const mid = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], gapOf = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));
    const put = (r, one) => { install(one); own.push(one); };
    const add = (r, kind, wides, d, score, { slim = 0, bonus = 0, also = null, dry = false, ...opt } = {}) => { // 넓은 것부터 놓아 보고, 사람이 지나갈 수 있는 첫 자리에 놓는다. bonus가 있으면 폭과 자리를 함께 견준다
      const spots = (w) => against(r, w, d, { ...opt, score }).slice(0, 40), list = bonus ? wides.flatMap((w) => spots(w).map((o) => ({ ...o, v: o.v + w * bonus }))).sort((a, b) => b.v - a.v).slice(0, 60) : null;
      for (const w of bonus ? [0] : wides) for (const o of list || spots(w)) {
        r.taken.push(o.box); const ok = passable(r) && (!also || also(o)); r.taken.pop(); if (!ok) continue;
        const b = [...o.box]; if (slim) { const i = o.face === "N" || o.face === "S" ? 0 : 1; b[i] += slim; b[i + 2] -= slim; }
        const one = [kind, ...b, o.face]; if (dry) return one; put(r, one); return b;
      }
      return null;
    };
    const spans = (r, lo, hi) => [...new Set(edges(r).map((e) => Math.floor(e.long * 100 - 2) / 100).filter((v) => v >= lo && v <= hi))].sort((a, b) => b - a), corner = (o) => (o.lone < 0.06 ? 1 : 0);
    const doorOf = (r) => r.gates?.[0] || mid(r.box), leads = (r) => ways.filter((w) => w.a === r || w.b === r).map((w) => (w.a === r ? w.b : w.a)?.use), baths = rooms.filter((r) => r.use === "bath");
    for (const r of baths) {
      const from = doorOf(r), far = (o) => { const [x, y] = mid(o.box); return Math.hypot(x - from[0], y - from[1]); }, suite = baths.length > 1 && leads(r).some((u) => ["master", "dress", "bed"].includes(u));
      const spare = (o) => !!add(r, "toilet", [0.56], 0.66, () => 0, { front: 0.35, step: 0.05, dry: true }); // 변기 놓을 자리가 남아야 한다
      const wash = (!suite && r.area > 2.6 && add(r, "tub", [...spans(r, 1.35, 1.85), 1.5, 1.35], 0.72, (o) => far(o) + corner(o) + (o.edge.long - (o.box[2] - o.box[0]) < 0.1 || o.edge.long - (o.box[3] - o.box[1]) < 0.1 ? 1.5 : 0), { also: spare })) || add(r, "shower", [...spans(r, 0.85, 1.5), 1, 0.85], 0.9, (o) => far(o) + corner(o), { also: spare });
      const wides = [1, 0.8, 0.65, 0.5, 0.42], tap = (bowl) => (o) => (bowl ? -gapOf(o.box, bowl) : 0) - far(o) * 0.4 - (o.pane ? 2 : 0), seat = (also) => add(r, "toilet", [0.68, 0.56], 0.66, (o) => (wash ? -gapOf(o.box, wash) * 1.5 : 0) + far(o) * 0.3 - (o.pane ? 0.2 : 0), { slim: 0.09, front: 0.35, also, step: 0.05 });
      // 세면대까지 놓을 수 있는 변기 자리를 고른다
      const bowl = seat(() => wides.some((w) => against(r, w, 0.48, { front: 0.3, gap: 0, step: 0.04 }).slice(0, 12).some((o) => { r.taken.push(o.box); const ok = passable(r); r.taken.pop(); return ok; }))) || seat(); add(r, "basin", wides, 0.48, tap(bowl), { front: 0.3, gap: 0, step: 0.04 }) || add(r, "basin", [0.42], 0.36, tap(bowl), { front: 0.25, gap: 0, step: 0.04 });
    }
    const cookery = rooms.find((r) => r.use === "kitchen") || rooms.find((r) => r.use === "living");
    if (cookery) {
      const s = cookery.seat, z = unit.kit, away = (o) => { const [x, y] = mid(o.box); if (z) return 6 - 3 * Math.hypot(Math.max(0, z[0] - x, x - z[2]), Math.max(0, z[1] - y, y - z[3])); return s ? Math.min(6, Math.hypot(x - (s.L + s.R) / 2, (y - s.y) * 1.4)) : 0; };
      const sink = add(cookery, "sink", [3, 2.7, 2.4, 2.1, 1.8, 1.5], 0.62, (o) => away(o) + corner(o) * 0.5 + (o.pane ? 0.7 : 0), { front: 0.75, bonus: 0.7, dry: true });
      if (sink) {
        const [, x0, y0, x1, y1, face] = sink, spot = [x0, y0, x1, y1]; cookery.taken.push(spot); const near = (o) => -gapOf(o.box, spot) * 3 + corner(o) * 0.5 - (o.pane ? 3 : 0), stove = add(cookery, "cook", [1.8, 1.5, 1.2, 0.9], 0.62, near, { front: 0.7, gap: -0.01, dry: true, also: (o) => gapOf(o.box, spot) < 0.75 }); cookery.taken.pop();
        if (stove) { put(cookery, sink); put(cookery, stove); } else { // 곁에 자리가 없으면 한 줄에 나란히: 짧은 쪽이 가스레인지
          const i = face === "N" || face === "S" ? 0 : 1, long = spot[i + 2] - spot[i], c = long > 2 ? 0.9 : 0.6, first = cookery.seat && i === 1 ? Math.abs(spot[1] - cookery.seat.y) > Math.abs(spot[3] - cookery.seat.y) : false, a = [...spot], b = [...spot]; if (first) { a[i + 2] = spot[i] + c; b[i] = spot[i] + c; } else { a[i] = spot[i + 2] - c; b[i + 2] = spot[i + 2] - c; }
          put(cookery, ["sink", ...b, face]); put(cookery, ["cook", ...a, face]);
        }
        const by = (o) => Math.min(...own.filter((f) => f[0] === "sink" || f[0] === "cook").map((f) => gapOf(o.box, f.slice(1, 5)))); add(cookery, "fridge", [0.95, 0.8], 0.72, (o) => -by(o) * 2 + corner(o), { tall: true, front: 0.6, gap: -0.01, also: (o) => by(o) < 2.2 });
      }
    }
    for (const r of rooms) {
      if (r.use === "entry") add(r, "shoes", [...spans(r, 0.8, 2.4), 1.2, 0.9], 0.35, (o) => corner(o), { tall: true, front: 0.5 });
      if (r.use === "dress") { add(r, "closet", [...spans(r, 0.9, 3.6), 1.8, 1.2, 0.9], 0.58, (o) => corner(o), { tall: true, front: 0.5 }); if (r.area > 4.5) add(r, "vanity", [0.9], 0.45, () => 0, { front: 0.5 }); }
      if (r.use === "utility") add(r, "washer", [0.68], 0.68, (o) => corner(o) - (o.pane ? 1 : 0), { front: 0.4 });
    }
  }

  // ── 방마다 꾸미기 ───────────────────────────────────────
  const drape = (r, hex) => { for (const e of edges(r)) for (const h of e.holes) if ((h.way.kind === "win" && h.way.wide > 1) || h.way.kind === "big" || (h.way.kind === "slide" && [h.way.a, h.way.b].some((o) => o.use === "balcony") && r.use !== "balcony")) n.put(e.p[0], e.p[1], r.floor, e.turn, () => D.curtains(n, Math.max(0.1, h.from - 0.08), Math.min(e.long - 0.1, h.to + 0.08), r.high - r.floor - 0.03, { hex, low: 0.02 })); };
  const spots = (r, step, { power = 0.55, avoid = null, warm = 0.55 } = {}) => { const [x0, y0, x1, y1] = r.box, nx = Math.max(1, Math.round((x1 - x0) / step)), ny = Math.max(1, Math.round((y1 - y0) / step)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / nx, y = y0 + ((y1 - y0) * (j + 0.5)) / ny; if (![[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]].every(([a, b]) => inRing(x + a, y + b, r.ring)) || (avoid && over([x - 0.1, y - 0.1, x + 0.1, y + 0.1], avoid, 0.15))) continue; n.lamp(x, y, r.high - 0.004, { wide: 0.085, deep: 0.085, power, warm }); } };
  const panel = (r, x, y, w, d, power, h = r.high) => { n.box(x - w / 2 - 0.012, y - d / 2 - 0.012, h - 0.03, x + w / 2 + 0.012, y + d / 2 + 0.012, h, white, { faces: "NSEW" }); n.lamp(x, y, h - 0.031, { wide: w, deep: d, power, warm: 0.35 }); };
  const cloth = pick(["#E7E1D6", "#DAD8D3", "#D9D2C4", "#C9CEC9"]), sofaHex = pick(["#B9B0A3", "#A6A39D", "#C8BFB1", "#8D8A84", "#B59F86"]), timber = pick(["#9A7A5B", "#7C5C43", "#B8977263".slice(0, 7), "#A98B6D"]), bedHex = [pick(["#D9D2C6", "#CFD3D1", "#D8CBBE"]), pick(["#B9C4CB", "#D6C9BC", "#C7CDBD"]), pick(["#CDC5D0", "#C9CFD6", "#DAD0BF"])];
  let kids = 0;
  const living = rooms.find((r) => r.use === "living"), sinkAt = own.find((f) => f[0] === "sink");

  for (const r of rooms) {
    n.in(r.i);
    const [x0, y0, x1, y1] = r.box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, H = r.high - r.floor;
    if (r.use === "living") {
      const s = r.seat;
      if (s && s.wide > 2.5) {
        // 양쪽 벽에서 문이 없는 자리를 재어, 넓은 쪽에 텔레비전을 둔다
        const side = (x, face) => { const e = edges(r).filter((o) => Math.abs(o.ux) < 0.5 && Math.abs(o.p[0] - x) < 0.02 && Math.sign(o.uy) === (face === "E" ? -1 : 1)).sort((a, b) => Math.abs((a.p[1] + a.q[1]) / 2 - s.y) - Math.abs((b.p[1] + b.q[1]) / 2 - s.y))[0]; if (!e) return null; const [n0, n1] = [s.y, s.y + s.d * 5.4].sort((a, b) => a - b), lo = Math.max(n0, Math.min(e.p[1], e.q[1])), hi = Math.min(n1, Math.max(e.p[1], e.q[1])), cuts = [...e.holes.map((h) => [Math.min(e.p[1] + e.uy * h.from, e.p[1] + e.uy * h.to), Math.max(e.p[1] + e.uy * h.from, e.p[1] + e.uy * h.to)]), ...r.taken.filter((t) => (face === "E" ? t[0] - x < 0.7 && t[0] - x > -0.1 : x - t[2] < 0.7 && x - t[2] > -0.1)).map((t) => [t[1], t[3]])].sort((a, b) => a[0] - b[0]); let best = [lo, lo], from = lo; for (const [a, b] of [...cuts, [hi, hi]]) { if (a - from > best[1] - best[0]) best = [from, a]; from = Math.max(from, b); } return { x, face, lo: best[0], hi: best[1] }; };
        const A = side(s.L, "E"), B = side(s.R, "W"), long = (o) => (o ? o.hi - o.lo : 0), [tv, seat] = long(A) >= long(B) - 0.05 ? [A, B] : [B, A];
        if (tv && long(tv) > 1.7) {
          const mid = Math.max(tv.lo + 0.9, Math.min(tv.hi - 0.9, s.y + s.d * Math.min(2.05, s.deep / 2 + 0.2))), m = seat && long(seat) > 1.5 ? Math.max(seat.lo + 0.8, Math.min(seat.hi - 0.8, mid)) : mid, tw = Math.min(2.7, 2 * Math.min(tv.hi - m, m - tv.lo) - 0.2), center = Math.max(tv.lo + 0.85, Math.min(tv.hi - 0.85, m));
          const face = tv.face, artSkin = skin(k.art, "marble", { gloss: 0.6, size: 1.2 });
          n.put(tv.x, (tv.lo + tv.hi) / 2, 0, TURN[face], () => { const w = (tv.hi - tv.lo) / 2 - 0.02; n.box(-w, 0, 0.075, w, 0.018, C - 0.035, artSkin, { faces: "NEW", step: 0.4 }); });
          const wide = Math.max(1.5, Math.min(2.6, tw)), tb = face === "E" ? [tv.x, center - wide / 2, tv.x + 0.42, center + wide / 2] : [tv.x - 0.42, center - wide / 2, tv.x, center + wide / 2];
          if (!r.taken.some((t) => over(t, tb))) set(r, tb, face, () => { n.put(0, 0.018, 0, 0, () => D.tv(n, { wide, inch: s.wide > 4 ? 1.66 : 1.45, stand: tint(k.door, 0.1) })); });
          if (seat) {
            const room = 2 * Math.min(seat.hi - center, center - seat.lo) - 0.1, sw = Math.max(1.7, Math.min(s.wide > 4.2 ? 3 : 2.5, room)), b = seat.face === "E" ? [seat.x + 0.03, center - sw / 2, seat.x + 0.98, center + sw / 2] : [seat.x - 0.98, center - sw / 2, seat.x - 0.03, center + sw / 2];
            r.taken.push(b); const good = !r.taken.slice(0, -1).some((t) => over(t, b)) && passable(r); r.taken.pop();
            if (good || room > 1.6) { set(r, b, seat.face, () => D.sofa(n, { wide: sw, hex: sofaHex, seats: sw > 2.3 ? 3 : 2 })); }
            const mx = (s.L + s.R) / 2 + (seat.face === "E" ? 0.12 : -0.12); n.put(mx, center, 0, 90, () => D.rug(n, Math.min(2.6, sw + 0.2), Math.min(1.9, s.wide - 1.9), pick(["#CFC6B6", "#C4C5C1", "#D8D0C2"])));
            if (s.wide > 3.3) { r.taken.push([mx - 0.32, center - 0.55, mx + 0.32, center + 0.55]); if (passable(r)) n.put(mx, center, 0.012, 90, () => D.lowTable(n, { stone: roll() > 0.5 ? "#D9D4CB" : null, hex: timber })); else r.taken.pop(); }
            n.put(seat.x, center, 0, TURN[seat.face], () => D.picture(n, 0.9, 0.62, 1.35, roll()));
          }
          for (const [o, make] of [[tv, () => D.plant(n, 1.55, roll())], [seat, () => D.floorLamp(n)]]) if (o) { const y = s.y + s.d * 0.42, b = o.face === "E" ? [o.x + 0.02, y - 0.2, o.x + 0.42, y + 0.2] : [o.x - 0.42, y - 0.2, o.x - 0.02, y + 0.2]; if (Math.abs(center - y) > (o === tv ? wide : 2.6) / 2 + 0.2 && inRing(b[0], b[1], r.ring) && inRing(b[2], b[3], r.ring) && !r.taken.some((t) => over(t, b))) { r.taken.push(b); if (passable(r)) { r.taken.pop(); set(r, b, o.face, make); } else r.taken.pop(); } }
        }
        drape(r, cloth);
        const t = r.tray; if (t) { const w = t[2] - t[0], d = t[3] - t[1], h = C + 0.11; for (const y of d > 2.6 ? [t[1] + d * 0.28, t[1] + d * 0.72] : [t[1] + d / 2]) panel(r, t[0] + w / 2, y, Math.min(1.25, w * 0.5), 0.42, 1.9, h); n.put((t[0] + t[2]) / 2, (t[1] + t[3]) / 2, 0, 0, () => D.cassette(n, h)); }
      }
      spots(r, 1.55, { power: 0.62, avoid: r.tray });
      table(r);
      const g = r.gates?.[0]; if (g) { const w = against(r, 0.3, 0.05, { tall: true, score: (o) => -Math.hypot(o.box[0] - g[0], o.box[1] - g[1]) })[0]; if (w) set(r, w.box, w.face, () => { D.wallpad(n); n.put(-0.28, 0, 0, 0, () => D.switches(n)); }, { solid: false }); }
    } else if (r.use === "kitchen") { spots(r, 1.4, { power: 0.7 }); if (!living || r.area > 9) table(r); }
    else if (r.use === "master") {
      let bw = Math.min(x1 - x0, y1 - y0) > 3 ? 1.7 : 1.5, best = null; for (const w of [bw, 1.5, 1.2]) if (!best) best = lay(r, against(r, (bw = w) + 0.1, 2.1, { score: ({ edge, lone, pane, face }) => (pane ? -6 : 0) + Math.min(lone, 0.75) * 4 + (edge.long > 2.6 ? 1 : 0) + (face === "S" || face === "N" ? 0 : 0.6) }), (w, d) => D.bed(n, { wide: bw, hex: bedHex[0], frame: pick(["#9C8468", "#B3A48F", "#77736C"]) }));
      if (best) { for (const e of [-1, 1]) { const o = best.edge, s = best.s + e * (bw / 2 + 0.05 + 0.26), p = [o.p[0] + o.ux * s, o.p[1] + o.uy * s], c = (v, u) => [p[0] + o.ux * v - o.uy * u, p[1] + o.uy * v + o.ux * u], [a, b] = [c(-0.22, 0), c(0.22, 0.4)], q = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; if (s > 0.22 && s < o.long - 0.22 && fits(r, q)) set(r, q, best.face, () => D.nightstand(n, { hex: timber })); } n.put(best.edge.p[0] + best.edge.ux * best.s, best.edge.p[1] + best.edge.uy * best.s, 0, best.edge.turn, () => { if (!best.pane) D.picture(n, 1.1, 0.5, 1.45, roll()); }); }
      if (!own.some((f) => f[0] === "vanity")) lay(r, against(r, 0.9, 0.46, { front: 0.45, score: ({ pane, lone }) => (pane ? 1 : 0) - lone }), (w) => D.vanity(n, { wide: w }));
      if (!rooms.some((o) => o.use === "dress") && !r.taken.some((t) => own.some((f) => f[0] === "closet" && f[1] === t[0]))) lay(r, against(r, Math.min(2.4, Math.max(x1 - x0, y1 - y0) - 1), 0.6, { tall: true, front: 0.35, score: ({ lone }) => -lone }), (w, d) => D.closet(n, { wide: w, deep: d, tall: Math.min(2.25, H - 0.02), hex: "#E4DFD6", mirror: true }));
      drape(r, pick(["#CFC7BA", "#C2C4C2", "#D8CEC0"])); if (r.tray) { const t = r.tray; panel(r, (t[0] + t[2]) / 2, (t[1] + t[3]) / 2, 0.62, 0.62, 1.7, C + 0.11); } else panel(r, cx, cy, 0.62, 0.62, 1.8);
    } else if (r.use === "bed") {
      const no = kids++, small = r.area < 7.4;
      panel(r, cx, cy, 0.52, 0.52, 1.5);
      if (!own.some((f) => f[0] === "closet" && over(f.slice(1, 5), r.box))) lay(r, against(r, small ? 0.9 : 1.35, 0.6, { tall: true, front: 0.4, score: ({ lone }) => -lone * 2 }), (w, d) => D.closet(n, { wide: w, deep: d, tall: Math.min(2.1, H - 0.05), hex: pick(["#E9E6DF", "#DDD6C9", "#D5D8D6"]), grain: false }));
      if (no !== 1 || !small) lay(r, against(r, small ? 1.02 : 1.22, 2.02, { score: ({ pane, lone, edge }) => (pane ? -1.5 : 0) - Math.min(lone, 1) * 2 - (edge.long < 1.6 ? 2 : 0) }), (w) => D.bed(n, { wide: w - 0.12, long: 1.98, hex: bedHex[1 + (no % 2)], frame: no % 2 ? "#A9B0AF" : "#B79F82", throwHex: no % 2 ? "#C98F6B" : "#6F8791" }));
      lay(r, against(r, small ? 1 : 1.2, 0.6, { front: 0.5, score: ({ pane, lone }) => (pane ? 2.5 : 0) - lone * 0.5 }), (w) => D.desk(n, { wide: w, hex: timber }));
      lay(r, against(r, 0.78, 0.3, { tall: true, front: 0.35, score: ({ lone }) => -lone }), (w, d) => D.shelf(n, { wide: w, deep: d, tall: Math.min(1.95, H - 0.3), seed: roll() }));
      drape(r, pick(["#C9D0D2", "#DAD3C6", "#D3CFD6"]));
      const free = against(r, 0.7, 0.05, { tall: true, score: ({ lone }) => lone })[0]; if (free) set(r, free.box, free.face, () => D.picture(n, 0.55, 0.7, 1.2, roll()), { solid: false });
    } else if (r.use === "study") { panel(r, cx, cy, 0.5, 0.5, 1.4); lay(r, against(r, Math.min(1.5, Math.max(1, Math.min(x1 - x0, y1 - y0) - 0.3)), 0.6, { front: 0.5, score: ({ pane }) => (pane ? 1 : 0) }), (w) => D.desk(n, { wide: w, hex: timber })); for (let i = 0; i < 2; i++) lay(r, against(r, 0.9, 0.3, { tall: true, front: 0.35, score: ({ lone }) => -lone }), (w, d) => D.shelf(n, { wide: w, deep: d, tall: Math.min(2.1, H - 0.2), seed: roll(), rows: 6 })); drape(r, cloth); }
    else if (r.use === "dress") { spots(r, 1.4, { power: 0.8 }); if (!r.taken.length) for (let i = 0; i < 2; i++) { const w = Math.max(x1 - x0, y1 - y0) - 0.1; for (const l of [w, w * 0.75, 1.2, 0.8]) if (lay(r, against(r, l, 0.55, { tall: true, front: 0.5 }), (a, d) => D.closet(n, { wide: a, deep: d, tall: H - 0.02, hex: tint(k.door, 0.05), mirror: i > 0 }))) break; } if (!own.some((f) => f[0] === "vanity")) lay(r, against(r, 0.85, 0.45, { front: 0.4 }), (w) => D.vanity(n, { wide: w })); }
    else if (r.use === "bath") { spots(r, 1.2, { power: 0.85, warm: 0.3 }); n.box(cx - 0.12, cy + 0.16, r.high - 0.012, cx + 0.12, cy + 0.4, r.high, skin("#E3E3E0", "ribs"), { faces: "NSEWB" }); const w = against(r, 0.6, 0.08, { tall: true, score: ({ lone }) => lone })[0]; if (w) set(r, w.box, w.face, () => { n.rod([-0.28, 0.06, 1.2], [0.28, 0.06, 1.2], 0.009, D.METAL.chrome, { n: 7 }); n.soft(-0.2, 0.045, 0.86, 0.14, 0.078, 1.215, 0.014, skin(pick(["#E9E4DA", "#BFC9C6", "#D8C4B2"]), "cloth"), { under: true }); }, { solid: false }); }
    else if (r.use === "utility") { panel(r, cx, cy, 0.3, 0.3, 0.9); if (!own.some((f) => f[0] === "washer")) lay(r, against(r, 0.66, 0.64, { tall: true, front: 0.35, score: ({ lone }) => -lone }), () => D.washer(n)); lay(r, against(r, 0.8, 0.36, { tall: true, front: 0.35, score: ({ lone }) => -lone }), (w, d) => D.closet(n, { wide: w, deep: d, tall: 2, hex: "#EDEBE6" })); }
    else if (r.use === "balcony") { spots(r, 2.6, { power: 0.5 }); if (x1 - x0 > 1.7) n.put(cx, y0 + 0.1, r.floor, 0, () => D.airing(n, Math.min(1.8, x1 - x0 - 0.4), H)); }
    else if (r.use === "ac") { n.lamp(cx, cy, r.high - 0.01, { wide: 0.12, deep: 0.12, power: 0.3 }); lay(r, against(r, 0.85, 0.36, { score: ({ pane }) => (pane ? 1 : 0) }), () => { n.box(-0.42, 0.02, 0.08, 0.42, 0.34, 0.95, skin("#DCDDDA", "plain", { gloss: 0.3 }), { hide: true }); n.box(-0.38, 0.34, 0.14, 0.2, 0.345, 0.88, skin("#54585A", "ribs"), { faces: "N" }); }); }
    else if (r.use === "store") { n.lamp(cx, cy, r.high - 0.004, { wide: 0.1, deep: 0.1, power: 0.7 }); for (let i = 0; i < 2; i++) lay(r, against(r, Math.max(0.6, Math.max(x1 - x0, y1 - y0) - 0.1), 0.34, { tall: true, front: 0.4 }), (w, d) => D.shelf(n, { wide: w, deep: d, tall: 2.05, seed: roll() })); }
    else if (r.use === "entry") { n.lamp(cx, cy, r.high - 0.02, { wide: 0.16, deep: 0.16, power: 1.1, warm: 0.6 }); for (const [x, y, c] of [[0.12, 0, "#3C3A39"], [0.3, 0.02, "#C9C2B6"]]) { const g = r.gates?.[0]; if (g) n.put(g[0] + x, g[1] + 0.2 + y, r.floor, 0, () => { for (const e of [-0.045, 0.045]) n.soft(e - 0.04, -0.13, 0, e + 0.04, 0.13, 0.07, 0.03, skin(c, "cloth"), { n: 2 }); }); } }
    else { spots(r, 1.6, { power: 0.6 }); const w = against(r, 0.7, 0.05, { tall: true, score: ({ lone }) => lone })[0]; if (w) set(r, w.box, w.face, () => D.picture(n, 0.5, 0.65, 1.25, roll()), { solid: false }); }
  }

  // 식탁: 조리대 가까이에서 둘레가 비는 자리
  function table(r) {
    if (r.fed || (r !== living && living && !sinkAt)) return; const near = sinkAt ? [(sinkAt[1] + sinkAt[3]) / 2, (sinkAt[2] + sinkAt[4]) / 2] : [r.box[0], r.box[3]], list = [], [x0, y0, x1, y1] = r.box, isle = own.find((f) => f[0] === "island");
    for (const wide of [1.8, 1.4, 1.2]) for (const up of [0, 1]) { const w = wide + 0.06, d = 1.5, [a, b] = up ? [d, w] : [w, d]; for (let x = x0 + a / 2 + 0.1; x < x1 - a / 2; x += 0.15) for (let y = y0 + b / 2 + 0.1; y < y1 - b / 2; y += 0.15) { const box = [x - a / 2, y - b / 2, x + a / 2, y + b / 2], far = Math.hypot(x - near[0], y - near[1]); if (far > 4.6 || (isle && over(box, isle.slice(1, 5), 0.5)) || !fits(r, box, 0.32) || (r.tray && over(box, r.tray, -0.6))) continue; list.push({ box, wide, up, x, y, v: wide * 3 - far * 0.8 - Math.abs(far - 2) * 0.4 }); } }
    let i = 0; for (const o of list.sort((a, b) => b.v - a.v)) { if (i++ > 400) break; if (i > 12 && i % 9) continue; r.taken.push(o.box); if (passable(r)) { n.in(r.i); n.put(o.x, o.y, 0, o.up ? 90 : 0, () => D.dining(n, { wide: o.wide, hex: timber, cloth: sofaHex, high: C, stone: k.floor === "tile" && roll() > 0.5 ? "#E2DDD4" : null })); r.fed = true; return; } r.taken.pop(); }
  }
  const door = ways.find((w) => w.kind === "front");
  return { rooms, ways, door, ceil: C };
}

// ── 엘리베이터와 복도 ─────────────────────────────────────

export const CAR = { wide: 1.6, deep: 1.5, high: 2.4, door: 0.95, tall: 2.1, gap: 0.22 };
// 엘리베이터 한 칸. 제자리: 타는 문이 y=0(복도 쪽 벽면)이고 y가 커지는 쪽이 칸 안이다
export function lift(n, hallRoom, { hex = "#B7B2A8", key = "", live = true } = {}) {
  const { wide, deep, high, door, tall, gap } = CAR, steel = skin("#A9A7A2", "metal", { gloss: 0.62 }), jamb = skin("#6F6B65", "metal", { gloss: 0.6 }), W = wide / 2, D0 = door / 2;
  n.in(hallRoom);
  for (const [a, b] of [[-D0 - 0.07, -D0], [D0, D0 + 0.07]]) n.box(a, -0.02, 0, b, gap, tall + 0.07, jamb, { faces: "SEW" }); n.box(-D0 - 0.07, -0.02, tall, D0 + 0.07, gap, tall + 0.07, jamb, { faces: "SB" }); n.sheet([-D0, 0, 0.002], [D0, 0, 0.002], [D0, gap, 0.002], [-D0, gap, 0.002], skin("#8D8F90", "ribs"));
  n.put(0, -0.003, 0, 180, () => { n.box(-D0 - 0.3, 0, 1.0, -D0 - 0.19, 0.012, 1.26, D.METAL.steel); n.lathe(-D0 - 0.245, 0.02, [[0.018, 1.13], [0.018, 1.131]], skin("#FFC27A", "plain", { emit: 0.9 }), { n: 10 }); n.sign(0, 0.012, tall + 0.2, 0.34, 0.15, "1", { key: `floor${key}`, paper: "#101214", ink: "#FF9B3D", glow: 1 }); });
  n.leaf(`lift${key}L`, { slide: [-D0 + 0.03, 0], stop: [[-D0, 0.08], [0, 0.08]], lift: key }, () => n.box(-D0, 0.05, 0.005, -0.002, 0.09, tall, steel, { step: 0.5 }));
  n.leaf(`lift${key}R`, { slide: [D0 - 0.03, 0], stop: [[0, 0.08], [D0, 0.08]], lift: key }, () => n.box(0.002, 0.05, 0.005, D0, 0.09, tall, steel, { step: 0.5 }));
  if (!live) { n.bar([D0, 0.08], [-D0, 0.08], 0, tall); return null; } // 열리지 않는 옆 승강기
  const ring = [[-W, gap], [W, gap], [W, gap + deep], [-W, gap + deep]], room = n.room("엘리베이터", ring, { high, use: "lift", dark: true }), panelSkin = skin(hex, "grain", { gloss: 0.35 }), inox = skin("#BDBBB6", "metal", { gloss: 0.75 });
  n.flat(ring, 0, skin("#8B857B", "marble", { gloss: 0.7, size: 0.8 })); n.flat(ring, high, skin("#E9E6DF", "metal", { gloss: 0.4 }), { down: true });
  n.round(ring, 0, high, (i) => (i === 0 ? inox : panelSkin), (i) => (i === 0 ? [[W - D0, W + D0, 0, tall]] : [])); n.sheet([-W + 0.02, gap + deep - 0.012, 0.95], [W - 0.02, gap + deep - 0.012, 0.95], [W - 0.02, gap + deep - 0.012, 2.1], [-W + 0.02, gap + deep - 0.012, 2.1], skin("#C6CFD1", "mirror", { gloss: 1 }));
  for (const [a, b] of [[[-W + 0.05, gap + deep - 0.06], [W - 0.05, gap + deep - 0.06]], [[-W + 0.06, gap + 0.25], [-W + 0.06, gap + deep - 0.06]]]) n.rod([...a, 0.88], [...b, 0.88], 0.017, D.METAL.chrome, { n: 8 });
  n.lamp(0, gap + deep / 2, high - 0.012, { wide: 0.95, deep: 0.8, power: 1.5, warm: 0.45 });
  n.put(W, gap + 0.42, 0, 90, () => { n.box(-0.13, 0, 0.8, 0.13, 0.012, 1.85, D.METAL.steel, { faces: "NSEWTB" }); n.sign(0, 0.0135, 1.7, 0.2, 0.17, "1", { key: `floor${key}`, paper: "#0C0E10", ink: "#FF9B3D", glow: 1 }); for (let i = 0; i < 18; i++) n.lathe(-0.075 + (i % 3) * 0.075, 0.02, [[0.022, 0.92 + Math.floor(i / 3) * 0.095], [0.022, 0.921 + Math.floor(i / 3) * 0.095]], skin("#F2F1ED", "plain", { emit: 0.25 }), { n: 10 }); });
  n.link(hallRoom, room, door * tall * 0.1);
  n.spot("car", 0, gap + deep / 2, 0, { way: n.way(0, 1), room, key });
  return room;
}

// 현관문 밖 복도(엘리베이터 홀)
export function buildHall(n, home, { no = "", floor = 1, look = {}, name = "" } = {}) {
  const { door, rooms, ceil } = home, k = { ...LOOK, ...look }, d = door.flat ? (door.a ? [1, 0] : [-1, 0]) : door.a ? [0, 1] : [0, -1], turn = (Math.atan2(d[1], d[0]) * 180) / Math.PI - 90, o = [door.flat ? (d[0] > 0 ? door.x1 : door.x0) : (door.x0 + door.x1) / 2, door.flat ? (door.y0 + door.y1) / 2 : d[1] > 0 ? door.y1 : door.y0], own = door.a || door.b;
  // 집의 다른 방과 겹치지 않게 옆으로 넓힌다
  const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180), seen = rooms.map((r) => boxOf(r.ring.map(([x, y]) => [(x - o[0]) * c + (y - o[1]) * s, -(x - o[0]) * s + (y - o[1]) * c]))), free = (b) => !seen.some((r) => over(b, r, 0.16));
  let L = -0.62, R = 0.62, deep = 1.9; while (deep > 1.3 && !free([L, 0.03, R, deep])) deep -= 0.1; while (L > -2.9 && free([L - 0.1, 0.17, R, deep])) L -= 0.1; while (R < 2.9 && free([L, 0.17, R + 0.1, deep])) R += 0.1;
  const spots = []; for (let x = L + 0.85; x <= R - 0.85 + 1e-6; x += 0.1) if (free([x - 0.85, deep, x + 0.85, deep + CAR.gap + CAR.deep + 0.1])) spots.push(x);
  const many = spots.length && spots[spots.length - 1] - spots[0] > 1.75 ? 2 : 1, x0 = spots.length ? (many > 1 ? spots[0] : spots.reduce((p, q) => (Math.abs(q - 0.4) < Math.abs(p - 0.4) ? q : p))) : 0, x1 = many > 1 ? Math.max(...spots.filter((x) => x - spots[0] >= 1.75).slice(0, 4)) : null, xs = many > 1 ? [x0, x1] : [x0];
  n.put(o[0], o[1], 0, turn, () => {
    const ring = [[L, 0], [R, 0], [R, deep], [L, deep]], high = ceil, room = n.room("엘리베이터 홀", ring, { high, use: "hall", dark: true }), stone = skin("#D3CEC4", "marble", { gloss: 0.6, size: 0.6 }), tile = skin("#BDB7AB", "tile", { gloss: 0.62, size: 0.6 }), paint = skin("#E9E6DF", "plain", { gloss: 0.1 }), W = door.wide / 2;
    n.flat(ring, 0, tile); n.flat(ring, high, skin("#F1EFEA"), { down: true });
    n.round(ring, 0, high, (i) => (i === 2 ? stone : paint), (i) => (i === 0 ? [[-L - W, -L + W, door.low, door.high]] : i === 2 ? xs.map((x) => [R - x - CAR.door / 2, R - x + CAR.door / 2, 0, CAR.tall]) : []));
    n.round(ring.map(([x, y], i) => [x + [0.012, -0.012, -0.012, 0.012][i], y + [0.012, 0.012, -0.012, -0.012][i]]), 0, 0.09, skin("#8E877B", "marble", { gloss: 0.5 }), (i) => (i === 0 ? [[-L - W - 0.05, -L + W + 0.05, 0, 1]] : i === 2 ? xs.map((x) => [R - x - 0.56, R - x + 0.56, 0, 1]) : []), { stop: false });
    for (let x = L + 0.7; x < R - 0.3; x += 1.5) n.lamp(x, deep / 2, high - 0.005, { wide: 0.3, deep: 0.3, power: 1.05, warm: 0.4 });
    n.link(own.i, room, 1.2);
    // 옆집 문과 비상계단 문
    const shut = (x, y, t, w, hex, text) => n.put(x, y, 0, t, () => { n.box(-w / 2 - 0.05, 0, 0, w / 2 + 0.05, 0.02, 2.15, skin(tint(hex, -0.3), "metal", { gloss: 0.4 }), { faces: "NEWT" }); n.box(-w / 2, 0.02, 0.01, w / 2, 0.034, 2.1, skin(hex, "grain", { gloss: 0.35 }), { faces: "NEWT", step: 0.6 }); n.rod([w / 2 - 0.09, 0.07, 0.9], [w / 2 - 0.09, 0.07, 1.2], 0.013, D.METAL.steel, { n: 7 }); if (text) n.sign(0, 0.036, 1.62, 0.34, 0.12, text, { ink: "#F3F1EA" }); });
    if (deep > 1.6) { if (R > 1.6) shut(R - 0.004, deep / 2, 90, 0.95, "#5B5650", ""); else if (L < -1.6) shut(L + 0.004, deep / 2, -90, 0.95, "#5B5650", ""); if (L < -1.6 && R > 1.6) shut(L + 0.004, deep / 2, -90, 0.95, "#8C9A92", "비상계단"); }
    n.put(W + 0.24, 0.004, 0, 0, () => { n.box(-0.085, 0, 1.5, 0.085, 0.012, 1.6, D.METAL.dark); n.sign(0, 0.0135, 1.55, 0.15, 0.08, String(no), { ink: "#F4F2EC", key: "unit" }); n.box(-0.05, 0, 1.2, 0.05, 0.025, 1.36, D.METAL.black); });
    n.put(xs[0] + (many > 1 ? (x1 - x0) / 2 : xs[0] > (L + R) / 2 ? -0.95 : 0.95), deep - 0.003, 0, 180, () => n.sign(0, 0.006, 1.72, 0.42, 0.34, `${floor}F`, { ink: "#5F574B", key: "storey", weight: 700 }));
    n.put(xs[0], deep, 0, 0, () => lift(n, room, { key: "A" })); if (many > 1) n.put(xs[1], deep, 0, 0, () => lift(n, room, { key: "B", live: false }));
  });
}

// 1층 공동현관 로비. 제자리: 밖으로 난 문이 y=0이고 y가 커지는 쪽이 건물 안이다
export function buildLobby(n, { wide = 2, tall = 2.5, name = "", no = "", year = 2015, look = {}, room: [RW, RD] = [5.4, 5.6], step = 0 } = {}) {
  const old = year < 2004, k = { ...LOOK, ...look }, high = Math.max(old ? 2.5 : 3, Math.min(tall + 0.12, 4.2)), L = -RW / 2, R = RW / 2, W = wide / 2, TT = Math.min(tall, high - 0.1), T = TT > 3 ? 2.6 : TT, t = 0.22, ring = [[L, t], [R, t], [R, RD], [L, RD]], room = n.room("공동현관", ring, { high, use: "lobby", dark: true });
  const floor = old ? skin("#A9A296", "dots", { gloss: 0.45, size: 0.6 }) : skin("#CFC8BB", "marble", { gloss: 0.75, size: 0.8 }), stone = old ? skin("#C9C3B7", "tile", { gloss: 0.4, size: 0.3 }) : skin("#CBC3B4", "marble", { gloss: 0.55, size: 0.9 }), wood = skin("#8E6E51", "ribs", { gloss: 0.25 }), xs = RW > 4.4 ? [-0.95, 0.95] : [0];
  n.flat(ring, 0, floor); n.flat([[-W, 0], [W, 0], [W, t], [-W, t]], 0, floor);
  const T0 = [L + 0.5, 0.9, R - 0.5, RD - 0.9];
  if (old) n.flat(ring, high, skin("#EFEDE7"), { down: true }); else { n.flat(ring, high, skin("#F1EEE7"), { down: true, holes: [box4(...T0)] }); n.flat(box4(T0[0] - 0.1, T0[1] - 0.1, T0[2] + 0.1, T0[3] + 0.1), high + 0.14, skin("#F4F1EA"), { down: true }); const o = box4(T0[0] - 0.1, T0[1] - 0.1, T0[2] + 0.1, T0[3] + 0.1); o.forEach((p, i) => n.wall(p, o[(i + 1) % 4], high, high + 0.14, skin("#FFE3B8", "plain", { emit: 0.75 }), [], { stop: false })); for (const y of [T0[1], T0[3]]) n.lamp(0, y, high - 0.02, { wide: T0[2] - T0[0], deep: 0.25, power: 1, warm: 0.95, show: false }); }
  n.round(ring, 0, high, (i) => (old ? (i === 2 ? stone : skin("#E7E3DA")) : i === 1 ? wood : stone), (i) => (i === 0 ? [[-L - W, -L + W, 0, TT]] : i === 2 ? xs.map((x) => [R - x - CAR.door / 2, R - x + CAR.door / 2, 0, CAR.tall]) : []));
  // 자동 유리문
  const frame = skin(old ? "#B9BBBB" : "#4B463F", "metal", { gloss: 0.6 }), pane = (x0, x1, y) => { for (const [a, b, c, d] of [[x0, 0, x0 + 0.045, T], [x1 - 0.045, 0, x1, T], [x0, 0, x1, 0.09], [x0, T - 0.06, x1, T]]) n.box(a, y - 0.02, b, c, y + 0.02, d, frame, { faces: "NSEWTB" }); n.clear([x0 + 0.045, y], [x1 - 0.045, y], 0.09, T - 0.06, "#A9BBB8"); };
  n.sheet([-W, 0, 0], [-W, t, 0], [-W, t, TT], [-W, 0, TT], frame); n.sheet([W, t, 0], [W, 0, 0], [W, 0, TT], [W, t, TT], frame); n.sheet([-W, t, TT], [W, t, TT], [W, 0, TT], [-W, 0, TT], frame);
  const m = wide > 2.6 ? W - 1.1 : 0, g = W - m; // 넓은 문은 양옆이 붙박이 유리다
  if (TT > T) { n.box(-W, 0.02, T, W, 0.16, T + 0.12, frame, { faces: "NSTB" }); for (const [a, b] of m ? [[-W, -g], [-g, g], [g, W]] : [[-W, W]]) { n.box(a, 0.08, T + 0.12, a + 0.05, 0.12, TT, frame, { faces: "NSEW" }); n.box(b - 0.05, 0.08, T + 0.12, b, 0.12, TT, frame, { faces: "NSEW" }); n.clear([a + 0.05, 0.1], [b - 0.05, 0.1], T + 0.12, TT, "#A9BBB8"); } }
  if (m) for (const e of [-1, 1]) { pane(Math.min(e * W, e * g), Math.max(e * W, e * g), 0.1); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); }
  n.leaf("gateL", { slide: [-g + 0.08, 0], stop: [[-g, 0.12], [0, 0.12]], gate: true }, () => pane(-g, 0, 0.12)); n.leaf("gateR", { slide: [g - 0.08, 0], stop: [[0, 0.12], [g, 0.12]], gate: true }, () => pane(0, g, 0.12));
  n.pane([-W, 0.02], [W, 0.02], 0.05, TT, { glass: false, panes: 2, open: 0.9 });
  for (const [x, y] of xs.length > 1 ? [[-1.5, 1.4], [1.5, 1.4], [-1.5, RD - 1.4], [1.5, RD - 1.4], [0, RD / 2]] : [[0, 1.3], [0, RD - 1.2]]) n.lamp(x, y, old ? high - 0.01 : high + 0.13, { wide: old ? 0.6 : 0.12, deep: old ? 0.3 : 0.12, power: old ? 1.2 : 1.5, warm: old ? 0.2 : 0.7 });
  // 우편함
  n.put(L, RD * 0.45, 0, -90, () => { const cols = old ? 5 : 6, c = 0.3, w = (cols * c) / 2, s = skin(old ? "#A8ADAE" : "#6E665B", "metal", { gloss: 0.5 }); n.box(-w - 0.03, 0, 0.62, w + 0.03, 0.26, 1.86, skin(tint(old ? "#A8ADAE" : "#6E665B", -0.35)), { faces: "NEWTB", hide: true }); for (let i = 0; i < cols; i++) for (let j = 0; j < 8; j++) { n.box(-w + c * i + 0.006, 0.26, 0.65 + j * 0.148, -w + c * (i + 1) - 0.006, 0.272, 0.65 + j * 0.148 + 0.14, s, { faces: "NT" }); n.box(-w + c * i + 0.05, 0.2725, 0.65 + j * 0.148 + 0.1, -w + c * (i + 1) - 0.05, 0.273, 0.65 + j * 0.148 + 0.112, D.METAL.dark, { faces: "N" }); } n.stop(box4(-w, 0, w, 0.27), 1.9); n.sign(0, 0.02, 2.05, 0.6, 0.14, "우편함", { ink: "#5C5347" }); });
  if (!old) { n.put(R, RD * 0.42, 0, 90, () => { n.soft(-0.95, 0.06, 0.3, 0.95, 0.55, 0.45, 0.04, skin("#A99B87", "cloth"), { under: true, stop: true }); n.box(-0.85, 0.12, 0, 0.85, 0.48, 0.3, D.METAL.dark, { faces: "NSEW" }); D.picture(n, 1.5, 0.9, 1.25, 0.37); }); for (const y of [0.62, RD - 0.62]) n.put(R, y, 0, 90, () => D.plant(n, 1.7, y / RD)); }
  if (name) { // 천장이 낮으면 층수판에 가리니 문 옆에 줄을 나눠 붙인다. 폰의 좁은 화면에도 다 들어온다
    const low = high < CAR.tall + 0.7, ink = { ink: old ? "#4A463F" : "#5A4E3E", weight: 700 }, words = name.split(" "), cut = name.length > 6 && words.length > 1 ? words.reduce((b, _, i) => (i && Math.abs(words.slice(0, i).join(" ").length * 2 - name.length) < Math.abs(words.slice(0, b).join(" ").length * 2 - name.length) ? i : b), 1) : 0;
    if (!low) n.put(0, RD - 0.003, 0, 180, () => n.sign(0, 0.01, CAR.tall + 0.5, 2.2, 0.26, no ? `${name} ${no}` : name, ink));
    else n.put(xs.length > 1 ? (L + xs[0] - 0.55) / 2 : -0.9, RD - 0.003, 0, 180, () => [...(cut ? [words.slice(0, cut).join(" "), words.slice(cut).join(" ")] : [name]).map((t) => [t, 0.13]), ...(no ? [[no, 0.19]] : [])].reduce((h, [t, tall]) => { n.sign(0, 0.01, h - tall / 2, 0.58, tall, t, ink); return h - tall - 0.02; }, 1.9));
  }
  n.put(xs.length > 1 ? 0 : 0.95, RD - 0.003, 0, 180, () => { n.box(-0.17, 0, 1.2, 0.17, 0.015, 1.66, D.METAL.black); n.sign(0, 0.017, 1.43, 0.3, 0.42, "1F", { ink: "#F3EFE6", weight: 700 }); });
  n.put(xs[0], RD, 0, 0, () => lift(n, room, { key: "A" })); if (xs.length > 1) n.put(xs[1], RD, 0, 0, () => lift(n, room, { key: "B", live: false }));
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: g * 2, tall: T, face: [wide, TT] });
  return n;
}
