// 3D 임장의 먼 아파트. 가까이에서 tour-homes.js가 칸마다 짓는 벽을 벽 하나에 한 장으로 붙이되,
// 단지의 색(tour-cards.js), 벽마다의 구실, 층의 자리, 지붕 위의 기계실은 가까이에서 보는 것과 같게 둔다.
// 그래야 드론으로 다가갈 때 단지가 다른 건물로 바뀌지 않는다. 창 무늬는 tour-facade.js에 HOMES로 적는다
import { ACCENT, ALT, DARK, HAT, HATS, PAINT, PLAIN, ROOF, ROW, SHADE, spread, STONED } from "./tour-facade.js?v=20261227bangbae2";
import { homeOf, roles } from "./tour-homes.js?v=20261227bangbae2";
import { spine } from "./tour-town.js?v=20261227bangbae2";
import { sides } from "./tour-world.js?v=20261227bangbae2";

const TONE = { wall: 0, para: ALT, accent: ACCENT, dark: DARK, stone: STONED }; // 벽을 다른 색으로 칠할 때 쓰는 색의 자리
const FRONT = { old: "homeOld", mid: "homeMid", new: "homeNew", lux: "homeLux" }, BACK = { old: "homeOldBack", mid: "homeMidBack", new: "homeNewBack", lux: "homeLuxBack" };
const BANDS = { 래미안원베일리: [ACCENT, DARK, STONED, DARK, ACCENT], 래미안원펜타스: [ACCENT, DARK] }; // 하나하나 지은 단지: 넓은 벽의 한쪽을 세로로 길게 칠하는 색
const LEAST = { old: 3, mid: 2.4, new: 1.4, lux: 1.4 }; // 이보다 좁은 벽에는 창이 없다

// 800m 밖에서는 보이지 않는 벽의 자잘한 꺾임을 편다. near(m)보다 덜 튀어나온 모서리를 덜 튀어나온 것부터 지운다. 꼭짓점이 줄어든 만큼 메모리가 남는다
export function slim(ring, near) {
  const out = ring.slice();
  while (out.length > 4) {
    let least = near, k = -1;
    for (let i = 0; i < out.length; i++) {
      const [ax, ay] = out[(i || out.length) - 1], [x, y] = out[i], [bx, by] = out[(i + 1) % out.length], away = Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / (Math.hypot(bx - ax, by - ay) || 1e-6);
      if (away < least) { least = away; k = i; }
    }
    if (k < 0) break;
    out.splice(k, 1);
  }
  return out;
}

// pile에 한 동을 더한다. whole이면 난간벽과 물탱크까지 나눠 세우고, 아니면 더 멀어서 벽 한 장으로 끝낸다
export function raiseAfar(pile, b, whole = true) {
  const block = homeOf(b, b.home), { card, base, plinth, story, levels, odd, long, ring } = block, { set } = card, faces = sides(ring), kinds = roles(faces), top = base + b.height, line = plinth + story * levels;
  const seed = 0.02 + block.luck * 0.96, look = (row, tone = 0) => [row + tone * SHADE, PAINT[`card${card.id}`], seed, base], low = base - (base > 6 ? 10 : 1.5), hall = set === "old" && !card.stairs && long > 45 && odd;
  const crowned = card.top && levels > 12 ? levels - card.top[0] : 0, brow = crowned ? TONE[card.top[1]] || 0 : 0;
  faces.forEach((f, i) => {
    const kind = kinds[i], tone = kind === "side" ? TONE[card.gable] || 0 : 0, row = f.long < LEAST[set] || kind === "side" && (set === "old" || f.long < 4) ? "" : kind === "front" ? (card.front === "curtain" ? "homeCurtain" : FRONT[set]) : kind === "back" ? (hall ? "homeHall" : BACK[set]) : set === "lux" ? "homeLuxSide" : "homeSide";
    const units = row ? spread(row, f.long) : undefined, floor = (h) => (h - plinth) / story, end = whole ? line : top, put = (y0, y1, paint) => pile.pane(f, y0, y1, look(row ? ROW[row] : PLAIN, paint), units, [floor(y0), Math.min(levels, floor(y1))]);
    if (!row) { pile.pane(f, low, plinth, look(PLAIN, STONED)); pile.pane(f, plinth, top, look(PLAIN, tone)); return; }
    const bands = BANDS[card.name], n = units?.[1] || 0;
    if (bands && f.long > 11 && kind !== "side") { // 벽을 둘로 나눠 한쪽만 짙게 칠한다
      const at = (i + Math.floor(block.luck * 7)) % 2 ? 0.66 : 0.34, cut = f.long * at, m = [f.a[0] + f.ux * cut, f.a[1] + f.uy * cut], deep = bands[(i + Math.floor(block.luck * 91)) % bands.length];
      for (const [part, from, to, paint] of [[{ ...f, b: m, long: cut }, 0, at, at > 0.5 ? tone : deep], [{ ...f, a: m, long: f.long - cut }, at, 1, at > 0.5 ? deep : tone]]) pile.pane(part, low, top, look(ROW[row], paint), [n * from, n * to], [floor(low), levels + (top - line) / story]);
      return;
    }
    const split = crowned ? plinth + story * crowned : end;
    put(low, split, tone);
    if (crowned) put(split, end, brow || tone);
    if (whole) pile.pane(f, line, top, look(PLAIN, crowned ? brow || tone : tone));
  });
  pile.cap(ring, top, look(ROOF));
  const { points, dir } = spine(ring, set === "old" ? 34 : set === "mid" ? 26 : 22), tank = card.crown === "tank", tall = tank ? 3.4 : card.crown === "box" ? 4.4 : 5.6, dark = card.crown === "frame", lamp = HATS.indexOf(card.night?.hat), tone = lamp < 0 ? (dark ? DARK : 0) : HAT + lamp + (dark ? HATS.length : 0), lid = look(PLAIN, card.crown === "cap" || card.crown === "frame" ? DARK : tank ? ACCENT : 0);
  for (const [x, y, wide] of points) {
    if (wide < 6.5) continue;
    const span = Math.min(set === "old" ? 6.5 : 9.5, long * 0.8), deep = Math.min(wide - 2.6, set === "old" ? 5 : 7.5), at = (s) => [x + dir[0] * s, y + dir[1] * s];
    if (!tank) { pile.block(x, y, dir, span, deep, top - 1, line + 0.1 + tall, look(PLAIN, tone), false, lid); continue; }
    pile.block(...at(-span * 0.225), dir, span * 0.55, deep, top - 1, line + 0.1 + tall, look(PLAIN), false, lid);
    if (whole) pile.block(...at(span * 0.31), dir, span * 0.38, deep * 0.7, top - 1, line + 2.9, look(PLAIN, ALT));
  }
}
