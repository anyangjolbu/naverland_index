// 1층 가게로 걸어 들어가기. 거리에서 유리 너머로 보던 바로 그 방(tour-shops.js)에, 문을 드나드는 일과 부딪히는 것(tour-inside.js, tour-indoor.js)을 잇는다.
// 방을 새로 짓지 않는다. 같은 그림과 같은 사람들을 깊이를 당기지 않고 제자리에 한 번 더 그릴 뿐이다.

// 일꾼이 지은 방(out)을 문의 가운데가 (0, 0)인 자리로 옮긴다. tour-inside.js의 Space와 tour-indoor.js가 읽는 모양이다
export function indoors({ walk, door: [d0, d1], high, deep }, { wide }) {
  const mid = (d0 + d1) / 2, at = ([x, y]) => [x - mid, y], gate = walk.spots.find((s) => s.name === "gate"), bars = [], solids = [];
  for (const [x0, y0, x1, y1, tall] of walk.boxes) { const ring = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(at); solids.push({ ring, top: 1.5, low: 0 }); if (tall) ring.forEach((a, i) => bars.push([...a, ...ring[(i + 1) % 4], 0, 1.95])); } // 눈높이까지 차는 가구는 벽처럼 카메라도 막는다
  const wall = (a, b) => bars.push([...at(a), ...at(b), 0, high]); wall([-0.1, deep], [-0.1, 0]); wall([wide + 0.1, 0], [wide + 0.1, deep]); wall([wide + 0.1, deep], [-0.1, deep]);
  return {
    mid, gate: { ...gate, x: 0, y: 0 }, bars, solids, decks: [], signs: [], spots: [], links: [], lamps: [],
    rooms: walk.rooms.map((r) => ({ ...r, ring: [[-0.1, 0], [wide + 0.1, 0], [wide + 0.1, deep], [-0.1, deep]].map(at) })),
    mirrors: walk.mirrors.map((m) => ({ ...m, a: at(m.a), b: at(m.b) })),
    leaves: walk.leaves.map((l) => ({ ...l, stop: l.stop.map(at) })), // 경첩은 방의 자리 그대로 둔다. 문짝의 점들이 방의 자리로 적혀 있다
    panes: [{ a: at([0, -0.05]), b: at([wide, -0.05]), low: 0.05, high: 2.6, room: 0, open: 1, panes: 1, sky: 1, bars: 0 }],
  };
}
