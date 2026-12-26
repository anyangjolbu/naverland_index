// 3D 임장의 담장과 대문: 오래된 동네에서 집과 골목 사이의 마당을 두른 벽돌담, 기와를 얹은 철대문, 담장 너머의 나무.
// 자료에는 담장이 없다. 골목 가장자리에서 집까지 비어 있는 땅을 재서, 낮은 집의 마당으로 보이는 곳에만 두른다. 거리뷰에서 본 높이와 재료를 따른다.
import { doorway } from "./tour-alley.js?v=20261226inside10";
import { tier } from "./tour-tier.js?v=20261226inside10";
import { MADE, paint } from "./tour-world.js?v=20261226inside10";

const STEP = 0.6, FLUSH = 1.15, DEEP = 9.4, THICK = 0.2; // 골목을 짚는 간격, 이보다 가까우면 길에 붙은 집, 마당의 가장 깊은 곳, 담의 두께(m)
const BRICKS = ["#5F2F26", "#6B3A2E", "#553029", "#75503F", "#5E3E34"].map((c) => paint(c, MADE.brick)), PLAIN = ["#BEB9AC", "#A9A294", "#97958D", "#B5AE9B", "#A3A99E"].map((c) => paint(c)), GRANITE = ["#8E8A82", "#A29C90"].map((c) => paint(c, MADE.stone));
const COPING = ["#A7A298", "#8F8B83", "#BDB8AD"].map((c) => paint(c)), TILES = ["#5B2A24", "#303235", "#63362B", "#2B3C49", "#453A34"].map((c) => paint(c, MADE.tile)), IRON = ["#1C2A3C", "#33241B", "#1A1C1E", "#20332A", "#3E4244", "#43201B"].map((c) => paint(c));
const EDGE = paint("#101213"), KNOB = paint("#B08A3C", MADE.metal), NUMBER = paint("#234A80"), POST = ["#A33A2E", "#B9BCBD"].map((c) => paint(c, MADE.metal)), LAMP = paint("#FFE2B0", 1.4), BELL = paint("#D4D6D5");

// 곧은 담 한 도막: a에서 b로 갈 때 오른쪽이 골목이다
function slab(pile, a, b, thick, low, top, look, { ends = true, lid = false, both = true } = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, n = [(((b[1] - a[1]) / l) * thick) / 2, (((a[0] - b[0]) / l) * thick) / 2], p = [a[0] + n[0], a[1] + n[1]], q = [b[0] + n[0], b[1] + n[1]], r = [b[0] - n[0], b[1] - n[1]], s = [a[0] - n[0], a[1] - n[1]];
  pile.wall(p, q, low, top, look);
  if (both) pile.wall(r, s, low, top, look);
  if (ends) { pile.wall(q, r, low, top, look); pile.wall(s, p, low, top, look); }
  if (lid) pile.quad(...[p, q, r, s].map(([x, y], i) => pile.point(x, top, y, 0, 1, 0, i === 0 || i === 3 ? 0 : l, i < 2 ? 0 : thick, 0, 0, look)));
}

// 기와를 얹은 맞배지붕: a에서 b까지, 처마는 양쪽으로 half만큼, 용마루는 rise만큼 높다
function gable(pile, a, b, half, low, rise, look) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], w = Math.hypot(half, rise), up = half / w, out = rise / w;
  for (const s of [1, -1]) {
    const e = ([x, y]) => [x + n[0] * half * s, y + n[1] * half * s], [p, q] = s > 0 ? [a, b] : [b, a], at = ([x, y], h, u, v) => pile.point(x, h, y, n[0] * out * s, up, n[1] * out * s, u, v, 0, 0, look);
    pile.quad(at(e(p), low, 0, 0), at(e(q), low, l, 0), at(q, low + rise, l, w), at(p, low + rise, 0, w));
  }
  for (const [p, s] of [[a, -1], [b, 1]]) { const at = (o, h) => pile.point(p[0] + n[0] * o * s, h, p[1] + n[1] * o * s, -n[1] * s, 0, n[0] * s, 0, 0, 0, 0, look); pile.face(at(half, low), at(-half, low), at(0, low + rise)); }
}

// shape: 조각의 길과 집, alleys: 골목(tour-park.js), plans: 집마다의 외벽, age(x, y): 동네가 얼마나 오래됐는지(0~1)
// whose(x, y)는 그 자리에 선 집의 번호(옆 조각의 집은 -1, 없으면 undefined), taken(x, y)은 비워 둘 자리인지, claim은 차지했다는 표시, keep은 앞을 비워 두라는 표시
export function raiseFences({ shape, ground, stuff, props, alleys, plans, age, whose, taken, meets, claim, keep, high, luck }) {
  const first = stuff.count, lean = tier.level < 2, garden = (shape.garden ||= []), styles = new Map(), walled = new Map(), gated = new Set(), free = doorway(shape, props.posts);
  const styleOf = (i) => {
    if (!styles.has(i)) {
      const r = luck(), brick = BRICKS[Math.floor(luck() * 5)], plain = PLAIN[Math.floor(luck() * 5)];
      styles.set(i, {
        tall: 1.45 + luck() * 0.6, look: r < 0.56 ? brick : r < 0.88 ? plain : GRANITE[Math.floor(luck() * 2)], pier: r < 0.56 ? brick : luck() < 0.5 ? brick : plain, foot: r < 0.56 && luck() < 0.4 ? COPING[1] : null,
        tiled: luck() < 0.26, roof: TILES[Math.floor(luck() * 5)], coping: COPING[Math.floor(luck() * 3)], iron: IRON[Math.floor(luck() * 6)],
      });
    }
    return styles.get(i);
  };
  const wears = (i) => { // 이 집에 담장이 있는지: 오래된 동네의 낮은 집일수록 그렇다
    if (!walled.has(i)) {
      const { ring, height, style } = shape.around[i], plan = plans.get(i), low = height < 7.6;
      walled.set(i, !!plan && style !== 7 && plan.kit === "villa" && height > 2.4 && height < 11 && !plan.walls.some((w) => w.foot === "garage") && luck() < (low ? 1 : 0.62) * (0.42 + 0.6 * age(...ring[0])));
    }
    return walled.get(i);
  };

  // 담 한 줄: 땅이 기울면 두어 걸음마다 층이 진다
  const row = (a, b, style, bare = true) => { // bare: 끝이 드러나 보이는지
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.12) return;
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (s) => [a[0] + u[0] * s, a[1] + u[1] * s], many = Math.max(1, Math.round(l / 2.2)), hs = Array.from({ length: many + 1 }, (_, k) => high(...at((l * k) / many)));
    const flat = Math.max(...hs) - Math.min(...hs) < 0.2, n = flat ? 1 : many;
    for (let k = 0; k < n; k++) {
      const p = at((l * k) / n), q = at((l * (k + 1)) / n), span = flat ? hs : [hs[k], hs[k + 1]], low = Math.min(...span) - 0.25, base = Math.max(...span), top = base + style.tall;
      slab(stuff, p, q, THICK, low, top, style.look, { ends: !lean || bare || n > 1 });
      if (style.foot && !lean) slab(stuff, p, q, THICK + 0.05, low, base + 0.3, style.foot, { ends: false, both: false });
      if (style.tiled) gable(stuff, p, q, 0.24, top - 0.02, 0.15, style.roof); else slab(stuff, p, q, THICK + 0.1, top, top + 0.07, style.coping, { lid: true, ends: !lean, both: !lean });
      props.walls.push([p, q, low - 1, base + 1, THICK / 2, false, top]); // 뛰면 넘을 수 있다. 마당에 갇히지 않게 한다
    }
  };

  // 대문: 기둥 둘과 철문, 그 위의 지붕. u는 골목에서 볼 때 오른쪽, v는 마당 쪽
  const gate = (x, y, u, v, wide, style, room, narrow) => {
    const at = (s, o = 0) => [x + u[0] * s + v[0] * o, y + u[1] * s + v[1] * o], ends = [high(...at(-wide / 2)), high(...at(wide / 2))], base = Math.max(...ends), low = Math.min(...ends) - 0.25, two = wide > 1.6, tall = 1.95 + luck() * 0.15, pier = 0.36, roofed = room > 1.05 && luck() < 0.62, top = base + tall + 0.12;
    for (const s of [-1, 1]) {
      const m = at(s * (wide / 2 + pier / 2));
      if (lean) slab(stuff, at(s * (wide / 2 + pier / 2) - pier / 2), at(s * (wide / 2 + pier / 2) + pier / 2), pier, low, top, style.pier, { ends: !narrow, both: false, lid: !roofed });
      else {
        stuff.box(...m, u, pier, pier, low, top, style.pier, false, style.coping);
        if (!roofed) stuff.box(...m, u, pier + 0.1, pier + 0.1, top, top + 0.09, style.coping);
      }
    }
    const open = room > 1.9 && luck() < 0.16, iron = style.iron, leaf = wide / (two ? 2 : 1), ajar = open ? 1.25 + luck() * 0.2 : 0, long = leaf - 0.02;
    for (const s of two ? [-1, 1] : [luck() < 0.5 ? -1 : 1]) { // s: 돌쩌귀가 달린 쪽
      const hinge = at((s * wide) / 2), c = Math.cos(ajar), k = Math.sin(ajar), d = [-u[0] * s * c + v[0] * k, -u[1] * s * c + v[1] * k], far = [hinge[0] + d[0] * long, hinge[1] + d[1] * long], [a, b] = s < 0 ? [hinge, far] : [far, hinge];
      const e = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = [e[1], -e[0]], p = (t, o) => [a[0] + e[0] * t + n[0] * o, a[1] + e[1] * t + n[1] * o], strip = (t0, t1, h0, h1, look, o = 0.034) => stuff.wall(p(t0, o), p(t1, o), base + h0, base + h1, look);
      slab(stuff, a, b, 0.05, base + 0.06, base + tall - 0.04, iron, { ends: open, lid: !lean });
      for (const t of lean ? [0.34, 0.66] : [0.2, 0.4, 0.6, 0.8]) strip(leaf * t - 0.018, leaf * t + 0.018, 0.12, tall - 0.42, EDGE); // 세로로 접힌 골
      strip(0.05, leaf - 0.07, tall - 0.4, tall - 0.36, EDGE);
      if (!lean) strip(0.05, leaf - 0.07, 0.62, 0.66, EDGE);
      const grip = s < 0 ? leaf - 0.16 : 0.1;
      strip(grip, grip + 0.06, 0.95, 1.12, KNOB, 0.05);
      if (open) props.walls.push([a, b, base - 1, base + 1, 0.03, false, base + tall]);
    }
    const ledge = [low - 1, base + 1, 0.12, false, top], far = wide / 2 + pier - 0.1;
    if (open) for (const s of [-1, 1]) props.walls.push([at(s * (wide / 2 + 0.12)), at(s * far), ...ledge]); else props.walls.push([at(-far), at(far), ...ledge]);
    const plate = at(wide / 2 + pier / 2, -pier / 2 - 0.012), face = (h0, h1, half, look) => stuff.wall([plate[0] - u[0] * half, plate[1] - u[1] * half], [plate[0] + u[0] * half, plate[1] + u[1] * half], base + h0, base + h1, look);
    face(1.62, 1.78, 0.1, NUMBER); // 건물번호판과 초인종
    if (!lean) face(1.3, 1.46, 0.045, BELL);
    if (!lean && luck() < 0.5) stuff.box(...at(-wide / 2 - pier / 2, -pier / 2 - 0.06), u, 0.26, 0.12, base + 1.22, base + 1.52, POST[Math.floor(luck() * 2)]); // 우편함
    if (roofed) {
      const half = wide / 2 + pier + 0.14, a = at(-half), b = at(half);
      slab(stuff, a, b, 0.86, top, top + 0.13, style.coping);
      stuff.cap([at(-half, -0.43), at(half, -0.43), at(half, 0.43), at(-half, 0.43)], top, style.coping, true);
      gable(stuff, a, b, 0.52, top + 0.11, 0.34, style.roof);
      if (luck() < 0.6) { stuff.box(...at(0, -0.2), u, 0.2, 0.14, top - 0.08, top, LAMP, true); const [lx, ly] = at(0, -0.6); props.lamps.push({ x: lx, y: ly, h: top - 0.1, reach: 4.6, power: 0.5, size: 0 }); }
    }
    keep([at(-wide / 2, -0.9), at(wide / 2, -0.9)], 0.75);
  };

  // 이은 칸(list)에 담을 두른다. o: 길 가운데에서 담까지, tied와 bound: 앞과 뒤가 길에 붙은 집에 닿는지
  const build = (line, side, list, o, tied, bound) => {
    const from = list[0].s - (tied ? STEP : STEP * 0.4), to = list[list.length - 1].s + (bound ? STEP : STEP * 0.4);
    if (to - from < 0.95 || (list.every((c) => !c.slit) && to - from < 2.2)) return;
    const spot = (s) => { const q = line.spot(Math.max(0, Math.min(line.long, s)), o * side); return [q.x, q.y]; }, parts = []; // 집이 바뀌면 담도 바뀐다
    for (const c of list) { const last = parts[parts.length - 1]; if (last && last.who === c.who) last.to = c.s + STEP / 2; else parts.push({ who: c.who, from: c.s - STEP / 2, to: c.s + STEP / 2 }); }
    for (let k = 0; k < parts.length; k++) if (parts.length > 1 && parts[k].to - parts[k].from < 3) { const [p] = parts.splice(k, 1), q = parts[k - 1] || parts[k]; q.from = Math.min(q.from, p.from); q.to = Math.max(q.to, p.to); k = -1; }
    parts[0].from = from;
    parts[parts.length - 1].to = to;
    const lay = (s0, s1, style, bare) => { // 길이 꺾이면 담도 꺾인다
      if (s1 - s0 < 0.12) return;
      const bends = [spot(s0)];
      line.at.forEach((s, k) => { if (s > s0 + 0.2 && s < s1 - 0.2) bends.push([line.pts[k][0] + line.bend[k][0] * o * side, line.pts[k][1] + line.bend[k][1] * o * side]); });
      bends.push(spot(s1));
      if (side > 0) bends.reverse(); // 늘 오른쪽이 골목이 되게
      bends.slice(1).forEach((b, k) => row(bends[k], b, style, bare || bends.length > 2));
    };
    for (const part of parts) {
      const style = styleOf(part.who), l = part.to - part.from, mine = list.filter((c) => c.s >= part.from && c.s <= part.to), deep = Math.min(...mine.map((c) => (c.slit ? 1 : c.edge + c.gap - o)));
      const narrow = l < 2.1, wide = narrow ? Math.min(1.1, l - 0.5) : l > 5.2 && luck() < 0.42 ? 2.2 : 1.05, need = wide / 2 + (narrow ? (l - wide) / 2 : 0.36);
      let at = null;
      if (wide > 0.6 && (narrow || !gated.has(part.who))) for (let t = 0; t < 6 && at === null; t++) { const s = narrow ? (part.from + part.to) / 2 : part.from + need + 0.1 + luck() * Math.max(0, l - need * 2 - 0.2), q = line.spot(s, (o - 0.75) * side); if (l >= need * 2 - 0.01 && !taken(q.x, q.y, true)) at = s; }
      // 전봇대나 표지판이나 가로수가 앞을 가리면 담을 따라 가장 가까운 트인 자리로 비켜 낸다. 비킬 데가 없으면 대문 없이 담만 두른다
      const clear = (s) => { const { x, y, u, n } = line.spot(s, o * side); return free(x, y, u, [-n[0] * side, -n[1] * side], wide / 2); };
      if (at !== null && !clear(at)) {
        const first = at, low = part.from + need + 0.1, most = part.to - need - 0.1;
        at = null;
        for (let d = 0.25; d < l && at === null; d += 0.25) for (const s of [first - d, first + d]) if (at === null && s >= low && s <= most && clear(s)) { const q = line.spot(s, (o - 0.75) * side); if (!taken(q.x, q.y, true)) at = s; }
      }
      if (at === null) lay(part.from, part.to, style, true);
      else {
        const { x, y, u, n } = line.spot(at, o * side), v = [n[0] * side, n[1] * side];
        if (!narrow) gated.add(part.who); // 모퉁이 집도 대문은 하나다
        gate(x, y, side > 0 ? [-u[0], -u[1]] : u, v, wide, style, deep, narrow);
        lay(part.from, at - need, style, part !== parts[0] || !tied);
        lay(at + need, part.to, style, part !== parts[parts.length - 1] || !bound);
      }
      if (deep > 2.4 && l > 4.4 && luck() < 0.55) for (let t = 0; t < 4; t++) { // 담장 너머의 감나무나 단풍나무
        const s = part.from + 1.2 + luck() * (l - 2.4), q = line.spot(s, (o + 1.15 + luck() * Math.max(0, deep - 2.6)) * side);
        if ((at !== null && Math.abs(s - at) < 1.7) || whose(q.x, q.y) !== undefined || taken(q.x, q.y)) continue;
        const tall = 3.4 + luck() * 2, r = luck();
        garden.push([q.x, q.y, tall, r < 0.5 ? 0 : r < 0.72 ? 1 : r < 0.88 ? 4 : 2]);
        props.posts.push([q.x, q.y, 0.09, high(q.x, q.y) + tall * 0.5]);
        break;
      }
    }
    for (const [end, held, k] of [[from, tied, 0], [to, bound, list.length - 1]]) { // 이웃집에 닿지 않는 끝에서는 안쪽으로 꺾어 집까지 두른다
      const q = line.spot(Math.max(0, Math.min(line.long, end))), p = (d) => [q.x + q.n[0] * side * (o + d), q.y + q.n[1] * side * (o + d)], limit = held ? 1.6 : 7;
      let d = 0;
      while (d < limit && whose(...p(d)) === undefined && !taken(...p(d)) && ground.kindAt(...p(d)) !== 0) d += 0.2;
      if (d < 0.25 || (held && d >= limit)) continue;
      const style = styleOf(parts[k ? parts.length - 1 : 0].who);
      if (k > 0 === side > 0) row(p(d), p(0), style); else row(p(0), p(d), style);
    }
    for (const c of list) { const d = c.slit ? 1.4 : Math.max(0.6, c.edge + c.gap - o), [x, y] = c.at(o + d / 2 - 0.1); claim(x, y, line.spot(c.s).u, STEP + 0.1, d + 0.3); }
  };

  const flush = (c) => !!c && c.gap >= 0 && c.gap < FLUSH;
  for (const { pts, width, line } of alleys) for (const side of [-1, 1]) {
    const cells = [];
    for (let s = 0.3; s < line.long; s += STEP) {
      const q = line.spot(s), v = [q.n[0] * side, q.n[1] * side], at = (o) => [q.x + v[0] * o, q.y + v[1] * o], cell = { s, at, edge: null, gap: -1, who: undefined };
      cells.push(cell);
      if (Math.max(Math.abs(q.x), Math.abs(q.y)) > 200 + width) continue;
      for (let o = width / 2 - 1; o < width / 2 + 2.6; o += 0.2) if (ground.kindAt(...at(o)) !== 0) { cell.edge = o; break; }
      if (cell.edge === null) continue;
      for (let o = cell.edge; o < cell.edge + DEEP; o += 0.4) {
        const p = at(o), i = whose(...p);
        if (i !== undefined) { cell.gap = o - cell.edge; cell.who = i; break; }
        if (o > cell.edge + 0.5 && ground.kindAt(...p) === 0) break; // 뒤에 다른 길이 있다
      }
    }
    for (const c of cells) c.open = c.gap >= FLUSH && c.who >= 0 && wears(c.who);
    for (let i = 1; i < cells.length; i++) if (flush(cells[i - 1]) && !flush(cells[i])) { // 나란히 길에 붙어 선 두 집 사이의 좁은 틈.
      const { who } = cells[i - 1];
      let j = i;
      while (j < cells.length && !flush(cells[j]) && cells[j].edge !== null) j++;
      if (j - i <= 6 && flush(cells[j]) && who >= 0 && wears(who)) for (let k = i; k < j; k++) Object.assign(cells[k], { open: true, slit: true, who });
      i = j;
    }
    for (let i = 0; i < cells.length; i++) {
      if (!cells[i].open) continue;
      let j = i;
      while (j + 1 < cells.length && cells[j + 1].open && Math.abs(cells[j + 1].edge - cells[j].edge) < 0.7) j++;
      // 길에서 얼마나 물러 세울지 고르고, 막히는 곳에서는 끊는다
      const list = cells.slice(i, j + 1), edge = Math.max(...list.map((c) => c.edge));
      let best = null;
      for (const off of [0.2, 0.55, 0.9, 1.3, 1.7, 2.2]) {
        const o = edge + off, good = list.map((c) => { const [x, y] = c.at(o); return Math.max(Math.abs(x), Math.abs(y)) < 199.5 && ground.kindAt(x, y) === 1 && whose(x, y) === undefined && !taken(x, y) && !meets(x, y, pts, 0.5) && (c.slit || c.edge + c.gap - o > 0.75); }), many = good.filter(Boolean).length;
        if (!best || many > best.many + 1) best = { o, good, many };
        if (many === list.length) break;
      }
      for (let a = 0; a < list.length; a++) {
        if (!best.good[a]) continue;
        let b = a;
        while (b + 1 < list.length && best.good[b + 1]) b++;
        build(line, side, list.slice(a, b + 1), best.o, a === 0 && flush(cells[i - 1]), b === list.length - 1 && flush(cells[j + 1]));
        a = b;
      }
      i = j;
    }
  }
  stuff.foot(first, (x, y) => ground.foot(x, y));
}
