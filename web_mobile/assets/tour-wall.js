// 3D 임장의 뒷골목 벽: 낮은 건물의 벽에 붙은 살림살이. 에어컨 실외기, 빗물 홈통, 노란 가스 배관과 계량기, 빌라의 공동현관.
// 외벽 무늬(tour-facade.js)는 창까지만 그린다. 여기서는 창과 창 사이의 빈 벽을 찾아 실제로 튀어나온 것을 붙인다.
import { doorway, Grid } from "./tour-alley.js?v=20261226inside11";
import { fit } from "./tour-facade.js?v=20261226inside11";
import { tier } from "./tour-tier.js?v=20261226inside11";
import { dice } from "./tour-town.js?v=20261226inside11";
import { inside, MADE, paint } from "./tour-world.js?v=20261226inside11";

const LOW = new Set(["villa", "market", "arcade", "office"]); // 이런 묶음의 낮은 건물에만 붙인다
const BODY = ["#D3D2CC", "#C6C2B4", "#B9B7AE"].map((c) => paint(c)), GRILL = paint("#5A5D5E"), SPOUT = ["#A9A69D", "#8B8880", "#C4BFB2"].map((c) => paint(c)), GAS = paint("#C9A02C"), METER = paint("#C9C6BC");
const STONES = ["#7E776C", "#8E867A", "#6A6660", "#74564A"].map((c) => paint(c, MADE.stone)), FRAME = paint("#3C3F42", MADE.metal), DOOR = paint("#2F2E2A", 0.6), SLAB = paint("#8B877E"), PLATE = paint("#234A80"), LAMP = paint("#FFE9C4", 1.4);

// 벽 side에 붙은 네모 상자: 벽을 따라 s0~s1, 벽에서 o0~o1(m), 높이 low~high. 벽에 닿는 뒷면은 만들지 않는다
function crate(pile, side, s0, s1, o0, o1, low, high, look, { top = true, bottom = false, ends = true } = {}) {
  const at = (s, o) => [side.a[0] + side.ux * s + side.nx * o, side.a[1] + side.uy * s + side.ny * o], p = at(s0, o1), q = at(s1, o1), r = at(s1, o0), t = at(s0, o0);
  pile.wall(p, q, low, high, look);
  if (ends) { pile.wall(t, p, low, high, look); pile.wall(q, r, low, high, look); }
  const lid = (h, up) => { const [a, b, c, d] = [p, q, r, t].map(([x, y]) => pile.point(x, h, y, 0, up, 0, x - p[0], y - p[1], 0, 0, look)); if (up > 0) pile.quad(a, b, c, d); else pile.quad(a, d, c, b); };
  if (top) lid(high, 1);
  if (bottom) lid(low, -1);
}

// 벽을 보고 선 판
function plate(pile, side, s0, s1, o, low, high, look) {
  const at = (s) => [side.a[0] + side.ux * s + side.nx * o, side.a[1] + side.uy * s + side.ny * o];
  pile.wall(at(s0), at(s1), low, high, look);
}

function unit(pile, side, s, h, luck, wide = 0.8) { // 실외기. 둥근 날개 자리가 바깥을 본다
  const lean = tier.level < 2, n = lean ? 6 : 8, tall = 0.56 + luck() * 0.1, o = 0.36, look = BODY[Math.floor(luck() * 3)], r = tall * 0.4, c = [side.a[0] + side.ux * (s - wide * 0.12) + side.nx * (o + 0.006), side.a[1] + side.uy * (s - wide * 0.12) + side.ny * (o + 0.006)];
  crate(pile, side, s - wide / 2, s + wide / 2, 0.06, o, h, h + tall, look, { bottom: true, top: !lean });
  const ids = Array.from({ length: n }, (_, k) => { const t = (k * Math.PI * 2) / n + 0.39, u = Math.cos(t) * r, v = Math.sin(t) * r; return pile.point(c[0] + side.ux * u, h + tall / 2 + v, c[1] + side.uy * u, side.nx, 0, side.ny, u, v, 0, 0, GRILL); });
  for (let k = 1; k < n - 1; k++) pile.face(ids[0], ids[k], ids[k + 1]);
}

// plans: 건물마다 층이 어디서 시작하는지(tour-town.js의 raiseTown). 현관의 등은 lamps에 보탠다. 돌려주는 것은 현관 앞의 자리들: x, y, 문을 따라 비워 둘 줄의 두 끝
export function hangWalls(shape, ground, plans, stuff, lamps) {
  const lean = tier.level < 2; // 메모리가 빠듯한 단계에서는 길에서 보이는 벽만 꾸민다
  const homes = new Grid(), roads = shape.roads.filter((r) => r.level === 0 && r.width > 2.7);
  for (const { ring, style } of shape.around) if (style !== 7) {
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    homes.put(...box, { ring, box });
  }
  const filled = (x, y) => homes.at(x, y).some(({ ring, box }) => x > box[0] && x < box[2] && y > box[1] && y < box[3] && inside(x, y, ring));
  const streets = new Grid();
  for (const { pts, width } of roads) pts.slice(1).forEach((b, i) => { const a = pts[i]; streets.put(Math.min(a[0], b[0]) - 12, Math.min(a[1], b[1]) - 12, Math.max(a[0], b[0]) + 12, Math.max(a[1], b[1]) + 12, { a, b, half: width / 2 }); });
  const toRoad = (x, y) => streets.at(x, y).reduce((best, { a, b, half }) => { const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.min(best, Math.hypot(a[0] + ex * t - x, a[1] + ey * t - y) - half); }, 99);

  const from = stuff.count, doorsteps = [], free = doorway(shape, shape.posts);
  shape.around.forEach((b, i) => {
    const plan = plans.get(i);
    if (!plan || !LOW.has(plan.kit) || b.height > 24 || b.height < 5 || !plan.walls.length) return;
    const luck = dice(b.luck + 77), villa = plan.kit === "villa", { base, top, first } = plan, floors = Math.max(1, Math.round((top - 0.9 - first) / plan.story)), n = villa ? floors : plan.n, story = villa ? (top - 0.9 - first) / floors : plan.story, row = villa ? "villa" : plan.kit === "office" ? "office" : "market", bay = villa ? 6.6 : row === "office" ? 7.2 : 6;
    const walls = plan.walls.filter((w) => w.long > 3.2).map((w) => { const x = (w.a[0] + w.b[0]) / 2, y = (w.a[1] + w.b[1]) / 2, off = (o) => filled(x + w.nx * o, y + w.ny * o); return { ...w, tight: off(1.5), narrow: off(3) || off(6) || off(9), road: toRoad(x + w.nx * 0.5, y + w.ny * 0.5) }; }).filter((w) => !w.tight && !(lean && w.road > 9));
    if (!walls.length) return;
    const front = villa ? walls.filter((w) => w.long > 4.6).sort((p, q) => p.road - q.road)[0] : null, spout = SPOUT[Math.floor(luck() * 3)], yellow = luck() < 0.7;

    for (const w of walls) {
      const [u0, u1] = fit(row, w.long, plan.seed), at = (u) => ((u - u0) / (u1 - u0)) * w.long, sign = !villa && !w.narrow; // 간판이 걸리는 넓은 길 쪽
      if (!sign && luck() < (lean ? 0.5 : 0.75)) crate(stuff, w, 0.18, 0.29, 0, 0.11, base + 0.1, top - 0.25, spout, { top: false }); // 빗물 홈통
      const spots = [];
      for (let k = Math.floor(u0); k < u1; k++) for (const c of villa ? [k % 2 ? 3.25 : 3.35] : [1.5, 4.5]) { const s = at(k + c / bay); if (s > 0.7 && s < w.long - 0.7) spots.push(s); }
      if (!sign) for (const s of spots) for (let f = villa && w !== front ? 0 : 1; f < n; f++) if (luck() < (lean ? 0.28 : 0.5)) unit(stuff, w, s + (villa ? 0 : (luck() - 0.5) * 0.6), first + f * story + (villa ? (f ? 0.35 : 0.9) : 0.12), luck);
      if (!lean && villa && w !== front && w.long > 5 && luck() < 0.6) { // 가스 배관: 벽을 타고 올라가고, 층마다 옆으로 갈라진다
        const joint = Math.ceil(u0 + 0.01), s = at(joint) > 0.6 && at(joint) < w.long - 0.6 ? at(joint) : w.long - 0.5, look = yellow ? GAS : spout, foot = Math.max(base, ground.at(w.a[0] + w.ux * s, w.a[1] + w.uy * s));
        crate(stuff, w, s - 0.025, s + 0.025, 0.03, 0.08, foot + 0.2, first + (n - 0.35) * story, look, { top: false });
        crate(stuff, w, s - 0.34, s - 0.08, 0.02, 0.2, foot + 1.35, foot + 1.68, METER);
        for (let f = 0; f < n; f++) crate(stuff, w, Math.max(0.1, s - 1.1), s, 0.035, 0.075, first + f * story + 2.55, first + f * story + 2.59, look, { ends: false });
      }
    }

    if (!front || front.road > 14) return;
    // 공동현관: 창 하나를 돌 문틀로 덮고 유리문과 처마를 단다
    const [u0, u1] = fit("villa", front.long, plan.seed), doors = [];
    for (let k = Math.floor(u0); k < u1; k++) { const s = ((k + (k % 2 ? 4.8 : 1.8) / 6.6 - u0) / (u1 - u0)) * front.long; if (s > 1.3 && s < front.long - 1.3) doors.push(s); }
    const on = (s, o) => [front.a[0] + front.ux * s + front.nx * o, front.a[1] + front.uy * s + front.ny * o]; // 전봇대가 가로막은 자리에는 내지 않는다
    const s = doors.sort((p, q) => Math.abs(p - front.long / 2) - Math.abs(q - front.long / 2)).find((s) => free(...on(s, 0), [front.ux, front.uy], [front.nx, front.ny], 0.78));
    if (s === undefined) return;
    const x = front.a[0] + front.ux * s + front.nx * 0.7, y = front.a[1] + front.uy * s + front.ny * 0.7, foot = ground.at(x, y);
    if (foot < base - 1.6 || foot > base + 1.4 || top - foot < 4) return;
    doorsteps.push([x + front.nx * 0.6, y + front.ny * 0.6, on(s - 0.6, 0.95), on(s + 0.6, 0.95)]);
    const stone = STONES[Math.floor(luck() * 4)], head = Math.max(foot + 2.75, base + 3);
    crate(stuff, front, s - 1.22, s + 1.22, 0, 0.1, foot - 0.4, head, stone, { top: !lean });
    crate(stuff, front, s - 1.05, s + 1.05, 0.1, 0.55, foot - 0.4, foot + 0.13, SLAB); // 문 앞 디딤돌
    plate(stuff, front, s - 0.78, s + 0.78, 0.108, foot + 0.13, foot + 2.35, FRAME);
    for (const [a, c] of [[-0.72, -0.03], [0.03, 0.72]]) plate(stuff, front, s + a, s + c, 0.116, foot + 0.2, foot + 2.28, DOOR);
    crate(stuff, front, s - 1.35, s + 1.35, 0.02, 1.0, foot + 2.5, foot + 2.63, SLAB, { bottom: true });
    plate(stuff, front, s + 0.9, s + 1.12, 0.112, foot + 1.64, foot + 1.78, PLATE); // 건물번호판
    if (luck() < 0.8) {
      crate(stuff, front, s - 0.13, s + 0.13, 0.42, 0.68, foot + 2.44, foot + 2.5, LAMP, { top: false, bottom: true, ends: !lean }); // 현관등
      lamps.push({ x, y, h: foot + 2.4, reach: 5, power: 0.5, size: 0 });
    }
  });
  stuff.foot(from, (x, y) => ground.foot(x, y));
  return doorsteps;
}
