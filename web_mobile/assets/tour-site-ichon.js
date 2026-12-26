// 동부이촌동: 래미안첼리투스의 세 탑을 17층에서 잇는 유리 구름다리. 탑은 다른 단지처럼 tour-homes.js가 짓고, 여기서는 다리와 그 높이의 흰 띠만 단다.
// 2017년의 항공 사진에서 다리가 101동에서 102동과 103동으로 갈라지는 것을 보았고, 높이는 층수로 어림했다.
import { inset, long, mix, out, plot, shift, WHITE } from "./tour-site-kit.js?v=20261226inside10";

const TOWERS = [ // 건물 자료의 윤곽
  [[-1284.4, 1161], [-1272.9, 1133.7], [-1245.2, 1145.3], [-1256.8, 1172.6]],
  [[-1232.1, 1221.9], [-1219.2, 1193.5], [-1192.4, 1205.5], [-1205.3, 1233.9]],
  [[-1279.7, 1239.2], [-1266.8, 1210.8], [-1240.1, 1222.9], [-1253, 1251.2]],
];
const FLOOR = 60, ROOF = 65.4, HALF = 2.2; // 바닥과 지붕의 높이, 폭의 반(m)

export function chelitus(m) {
  m.frame(-1264.8, 1153.1, 27.7, 11.6, 0, 0.41);
  m.base = m.foot(0, 0);
  const [one, two, three] = TOWERS.map((ring) => plot(m, ring));
  // 다리의 끝은 벽 속에 묻는다
  const spans = [[shift(one[3], [-3, -3]), mix(two[1], two[3], 0.1)], [mix(one[3], one[0], 0.35), mix(three[1], three[2], 0.45)]];
  for (const [p, q] of spans) {
    const d = out(p, q, HALF), e = out(p, q, -HALF), ring = [shift(p, d), shift(q, d), shift(q, e), shift(p, e)], wide = inset(ring, -0.35);
    m.prism(wide, FLOOR - 1, FLOOR, WHITE); m.cap(wide, FLOOR - 1, WHITE, { down: true });
    for (const i of [0, 2]) m.wall(ring[i], ring[i + 1], FLOOR, ROOF, "poscoHall", { v: 0, n: Math.round(long(p, q) / 3) });
    m.prism(wide, ROOF, ROOF + 0.7, WHITE); m.cap(wide, ROOF, WHITE, { down: true });
    if (m.lod < 2) for (const i of [0, 2]) m.line([...wide[i], FLOOR - 1.05], [...wide[i + 1], FLOOR - 1.05], "pure", { power: 0.8 });
  }
  if (m.lod < 2) for (const ring of [one, two, three]) for (const [low, high] of [[FLOOR - 1, FLOOR], [ROOF, ROOF + 0.7]]) { const wide = inset(ring, -0.9); m.prism(wide, low, high, WHITE); m.cap(wide, low, WHITE, { down: true }); }
}
