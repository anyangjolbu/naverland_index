// 소공동과 남대문로: 신세계 본점(본관의 큰 전광판, 신관, 옛 제일은행), 한국은행과 화폐박물관, 롯데백화점과 롯데호텔, 에비뉴엘
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae2";
import { DARK, helipad, inset, mass, mix, plant, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae2";
import { put } from "./tour-site-hanok.js?v=20261227bangbae2";
import { cornice, crown, dome, hip, IRON, pediment, pillar, row, stairs, STONE } from "./tour-site-stone.js?v=20261227bangbae2";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae2";

const GOLD = paint("#B59A62", MADE.metal), LEAD = paint("#5C6561"), RED = "#D8232A", GLASS = paint("#6E8C86", MADE.glass);

// ── 신세계 본점 본관: 모서리가 둥근 1930년 백화점, 바깥을 감싼 신세계스퀘어 전광판 ──
export function shinsegae(m) {
  put(m, -1137.2, 6061.1, -3.9, 56, 46); const P = [10, 24.7], A = [34.4, -11.2], B = [-25.2, 24.5], k = m.lod > 1 ? 1 : m.lod ? 4 : 10, a = mix(P, A, 0.3), b = mix(P, B, 0.34), round = Array.from({ length: k + 1 }, (_, i) => { const t = i / k, p = mix(a, P, t), q = mix(P, b, t); return mix(p, q, t); });
  const ring = [[-26, -21], [33.3, -21], A, ...round, B], H = 21.4;
  m.ring(ring, -2, 4.9, "ssgBase"); m.ring(ring, 4.9, H - 1.2, "ssgStone"); cornice(m, ring, H - 1.2, 1.5, "oldHallTop", 0.7); m.cap(ring, H, "roofGreen"); m.solid(ring, H);
  const turn = [mix(P, A, 0.36), ...round, mix(P, B, 0.4)], head = [...turn, ...[...turn].map(([x, y]) => [x - 2.6, y - 3.4]).reverse()]; m.prism(head, H, H + 3.4, "oldHallTop", "roof"); if (m.lod < 2) cornice(m, head, H + 3.2, 0.9, "oldHallTop", 0.5);
  // 전광판: 두 벽과 둥근 모서리를 한 장으로 잇는다
  const face = [mix(A, P, 0.1), mix(A, P, 0.35), ...round, mix(P, B, 0.7), mix(P, B, 0.84)], off = (d) => face.map((p, i) => { const q = face[Math.max(0, i - 1)], r = face[Math.min(face.length - 1, i + 1)], l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [p[0] + ((r[1] - q[1]) / l) * d, p[1] - ((r[0] - q[0]) / l) * d]; });
  const front = off(1.5), back = off(0.1); m.bend(front, 5.4, 24.6, "led"); m.bend([...back].reverse(), 5.4, 24.6, DARK); m.prism([...front, ...[...back].reverse()], 5, 5.4, WHITE, WHITE, { under: WHITE }); m.prism([...front, ...[...back].reverse()], 24.6, 25.1, WHITE, WHITE); m.wall(back[0], front[0], 5.4, 24.6, WHITE); m.wall(front[front.length - 1], back[back.length - 1], 5.4, 24.6, WHITE);
  if (m.lod < 2) { m.sign("SHINSEGAE", (front[6] || a)[0], (front[6] || a)[1], 25.5, 62, 1.7, { ink: "#FFFFFF", glow: 2.4, out: 0.1 }); const c = round[k >> 1]; if (!m.lod) { m.box(c[0] - 0.3, c[1] - 0.2, 4.6, 0.5, 0.2, 4, GOLD, { turn: -26 }); for (const p of [mix(A, P, 0.25), mix(A, P, 0.6), c, mix(P, B, 0.45), mix(P, B, 0.8)]) m.pool(p[0] + 3, p[1] + 5, 11, 1); } }
}

// ── 신세계 신관: 갈색 화강석의 낮은 덩어리와 네모 창의 높은 덩어리 ──
export function annex(m) {
  put(m, -1170.1, 5996.9, -3.7, 94, 64); const low = [[51.3, 28.7], [-41.6, 28.7], [-41.7, -35.6], [0, -35.7], [44.4, -7.9], [44, -6.9], [41.3, -6.8], [41.1, -4.1], [51.3, -4.2]], top = rect(-41.7, -20, 4, 28.7);
  mass(m, low, -3, 50, "annexStone", { roof: "roofGreen" }); m.solid(low, 50); mass(m, top, 50, 84, "annexGrid", { roof: null }); mass(m, inset(top, 1.2), 84, 90, "louver", { roof: "roof" }); m.solid(top, 90); helipad(m, -20, 4, 90, 8);
  m.wall([-41.8, -20], [-41.8, 28.7], 50, 84, "annexGrid"); m.sign("SHINSEGAE", 51.3, 12, 44.5, 0, 3, { ink: "#E9E4D8", glow: 1.6 }); m.sign("SHINSEGAE", -19, 28.7, 85, 90, 4, { ink: "#FFFFFF", glow: 2.4 }); m.sign("SHINSEGAE", -19, -20, 85, 270, 4, { ink: "#FFFFFF", glow: 2.4 });
  if (m.lod < 2) { m.wall([51.5, 3], [51.5, 21], 5, 16, "hallGlass"); m.wall([51.5, 5], [51.5, 19], 0, 4.4, "door", { v: 0 }); m.box(53, 12, 3.4, 17, 4.6, 5.1, GOLD, { under: WHITE }); m.wall([51.45, -1], [51.45, 25], 19, 40, "annexArt"); m.box(26, 36, 13, 15, 13.5, 19.5, "annexBridge", { roof: "roof", under: STEEL }); if (!m.lod) { m.pool(57, 12, 12, 1); m.pool(0, 34, 12, 0.7); m.pool(-24, 34, 12, 0.7); } }
}

// ── 옛 제일은행 본점(신세계 더 헤리티지): 줄지은 반기둥의 1935년 은행 ──
export function heritage(m) {
  put(m, -1192.4, 6074.3, -4, 44, 32); const ring = [[-25.6, -15.6], [22.2, -16], [22.4, 15.7], [-19.1, 15.7]], H = 21; m.ring(ring, -2, 5, "ssgBase"); m.ring(ring, 5, H - 3.6, "heriStone"); m.ring(ring, H - 3.6, H - 1.4, "oldHallTop"); cornice(m, ring, H - 1.4, 1.6, "oldHallTop", 0.8); m.cap(ring, H - 0.2, "roofGreen"); m.solid(ring, H);
  row(m, [18.6, 16], [-15.3, 16], m.lod > 1 ? 4 : 9, 0.62, 5, H - 3.6, "oldHallTop"); m.box(1.6, 0, 30, 17, H, H + 5, "ssgStone", { roof: "roof" }); if (m.lod < 2) { m.box(1.6, 16.2, 5.4, 1, 0, 6.2, STONE); m.box(1.6, 16.8, 3, 0.1, 0.1, 4.4, IRON); m.sign("신세계 더 헤리티지", 1.6, 16.9, 5, 90, 0.6, { ink: "#EDE7D8", glow: 1.4 }); } if (!m.lod) { m.wash([22, 15.8], [-19, 15.8], 5, H - 3, "warm", { power: 0.9, step: 4 }); m.pool(1.6, 22, 10, 0.7); }
}

// ── 한국은행 앞 분수대 ──
export function fountain(m) {
  put(m, -1139, 6126, 20, 24, 20); const C = (r) => circle(0, 0, r, m.lod ? 14 : 30); m.lathe(0, 0, [[9.6, -0.5], [9.6, 0.75], [9, 0.8], [9, 0.3]], STONE, { n: m.lod ? 14 : 30 }); m.cap(C(9), 0.45, "water"); m.solid(C(9.6), 0.8);
  m.lathe(0, 0, [[3.4, 0], [3.2, 1.5], [3.9, 1.7], [3.9, 2], [1.5, 2], [1.2, 4], [2.4, 4.3], [2.4, 4.6], [0.8, 4.6], [0.7, 6.4], [1.2, 6.7], [0, 7.4]], STONE, { n: 12 });
  if (!m.lod) { for (let i = 0; i < 12; i++) { const t = (i * Math.PI) / 6, line = [0, 0.33, 0.66, 1].map((s) => [Math.cos(t) * (4.2 + s * 3.6), Math.sin(t) * (4.2 + s * 3.6), 0.6 + 3.4 * s * (1 - s) * 2.2]); for (let j = 0; j < 3; j++) m.rod(line[j], line[j + 1], 0.06, paint("#DDE8EC", 0.4), { sides: 4 }); } m.rim(C(9), 0.7, "warm", { power: 0.7 }); }
}

// ── 한국은행 화폐박물관: 둥근 탑 둘을 거느린 1912년 석조 은행 ──
export function bokmuseum(m) {
  put(m, -1197.1, 6187.3, 35.8, 80, 58); const S = "bokStone", T = "yeokStone", H = 12.6, main = rect(-19.6, -21.8, 31.4, 15.4);
  m.ring(main, -2, H, S); m.solid(main, 16); cornice(m, main, H, 1.2, T, 0.7); hip(m, -19.6, -21, 31.4, 15.4, H + 1.3, 3.6, "yeokSlate", { eave: -0.3 }); if (m.lod < 2) crown(m, [[-8.4, -21.7], [20.2, -21.7], [20.2, -20.9], [-8.4, -20.9]], H + 1.2, { tall: 1.1 });
  for (const [a0, a1] of [[-19.7, -8.3], [20.3, 31.7]]) { const p = rect(a0, -28.9, a1, -21.8); m.ring(p, -2, H, S); m.solid(p, 16); cornice(m, p, H, 1.2, T, 0.7); pediment(m, a0 - 0.5, a1 + 0.5, -29.2, H + 1.2, 3.4, 16, T, { roof: "yeokSlate" }); if (!m.lod) for (const a of [a0 + 0.6, a1 - 0.6]) m.box(a, -29, 1, 0.4, 1.6, H, STONE); }
  for (const [a, b] of [[-23, -22.4], [35.4, -21.2], [35.2, 14.6]]) { const n = m.lod ? 12 : 28; m.lathe(a, b, [[4.15, -2], [4.15, 1.6], [3.9, 1.7], [3.9, 15.4]], T, { n, smooth: false }); m.lathe(a, b, [[3.9, 11.2], [4.2, 11.4], [4.2, 11.7], [3.95, 11.8]], STONE, { n }); m.lathe(a, b, [[3.95, 15.4], [4.6, 15.9], [4.7, 16.4], [4.2, 16.6]], STONE, { n }); dome(m, a, b, 4.1, 16.5, 3.9, LEAD, { top: 0, n }); m.solid(circle(a, b, 4, 8), 17); if (m.lod < 2) { m.lathe(a, b, [[1, 20], [1, 20.9], [1.5, 21.1], [0.9, 22], [0.12, 22.4], [0.05, 24.6]], LEAD, { n: 10 }); for (const t of [-150, -90, -30]) { const x = Math.cos((t * Math.PI) / 180), y = Math.sin((t * Math.PI) / 180), at = (w, h) => [a + x * 3.98 - y * w, b + y * 3.98 + x * w, h]; m.plate([at(-0.6, 12), at(0.6, 12), at(0.6, 14), ...arc(0, 14, 0.6, 30, 150, 4).map(([w, h]) => at(w, h)), at(-0.6, 14)], IRON); m.plate([at(-0.55, 3), at(0.55, 3), at(0.55, 5.4), at(-0.55, 5.4)], IRON); m.plate([at(-0.5, 7.4), at(0.5, 7.4), at(0.5, 9.2), at(-0.5, 9.2)], IRON); } } }
  const back = rect(-41.9, 13.4, -18.1, 28.8), wing = rect(-23, -17, -19.6, 13.4), rear = rect(19.7, 15.4, 31, 22); for (const r of [back, wing, rear]) { m.ring(r, -2, H - 1, S); cornice(m, r, H - 1, 1, T, 0.5); m.cap(r, H, "yeokSlate"); m.solid(r, H); } hip(m, -41.9, 13.4, -18.1, 28.8, H, 3, "yeokSlate", { eave: 0.2 });
  const c = 6; if (m.lod < 2) { // 현관과 지붕창
    const por = rect(c - 4.6, -27.6, c + 4.6, -21.8); m.prism(por, 5.6, 6.9, T, T, { under: STONE }); cornice(m, por, 6.9, 0.5, T, 0.4); crown(m, por, 7.3, { tall: 0.9 }); for (const [a, b] of [[-3.8, -26.8], [-1.6, -26.8], [1.6, -26.8], [3.8, -26.8], [-3.8, -23], [3.8, -23]]) pillar(m, c + a, b, 0.42, 0.9, 5.6, STONE); m.cap(por, 0.9, "paving"); m.ring(por, 0, 0.9, T); m.deck(por, 0.9); stairs(m, c - 3, c + 3, -27.6, -30, 0.9); m.box(c, -21.95, 2.6, 0.2, 0.9, 4.6, IRON);
    m.box(c, -20.4, 7, 2.6, H + 1.2, H + 3.4, T); m.vault([c, -21.7], [c, -19], 5.4, H + 3.4, 2.7, "yeokSlate", { n: 12, ends: T }); m.plate(arc(c, H + 3.4, 1.7, 0, 180, 10).map(([a, h]) => [a, -21.8, h]), IRON); m.plate([[c - 1.7, -21.75, H + 1.8], [c + 1.7, -21.75, H + 1.8], [c + 1.7, -21.75, H + 3.5], [c - 1.7, -21.75, H + 3.5]], IRON);
  }
  if (!m.lod) for (const a of [-14, c, 26]) m.pool(a, -33, 10, 0.7);
}

// ── 한국은행 본부: 흰 격자의 높은 건물 ──
export function bok(m) {
  put(m, -1260.9, 6237.4, 37.2, 76, 37); const T = rect(-14.7, -17.9, 33.8, 17.3), low = rect(-41.7, -11.5, -14.7, 11.8); m.ring(T, -2, 8, "bokFin"); m.ring(T, 8, 50, "bokGrid"); m.ring(T, 50, 57.5, "bokFin"); mass(m, T, 57.5, 62, "bokWhite"); m.solid(T, 63); mass(m, low, -2, 12, "bokGrid"); m.solid(low, 12); plant(m, 61, [[4, 2, 14, 12, 4], [22, 4, 10, 10, 3]]); helipad(m, 22, -7, 61.5, 6);
  m.sign("한국은행", 2, -17.9, 58, 270, 3.2, { ink: "#3A3F42", glow: 1.2 }); m.sign("한국은행", 33.8, -6, 58, 0, 3.2, { ink: "#3A3F42", glow: 1.2 }); if (!m.lod) for (const a of [-8, 8, 24]) m.pool(a, -23, 10, 0.6);
}

// ── 롯데백화점 본점과 롯데호텔 서울: 나란히 선 두 개의 높은 판 ──
export function lotte(m) {
  put(m, -1150.1, 6551.9, -0.35, 212, 73); const k = m.lod ? 3 : 9, edge = arc(-60, -24, 168.5, -9.5, 12, k), store = [[40, -36], [100.8, -52.3], ...edge.slice(1), [64.2, 12.3], [40, 12.3]], base = [[-104, -7.8], [-87, -13.2], [-75, -19], [-41.4, -24.5], [40, -24.5], [40, 19.3], [-48, 19.3], [-48, 50.8], [-102.6, 50.8]];
  mass(m, store, -2, 5.4, "ssgBase", { roof: null }); mass(m, store, 5.4, 43, "lotteStore", { roof: "roof" }); m.solid(store, 43); mass(m, base, -2, 19, "lotteBase", { roof: "roofGreen" }); m.solid(base, 19); mass(m, rect(-102, 12, -52, 50), 19, 34, "lotteBase", { roof: "roof" });
  const E = rect(32, -21, 88, 0), W = rect(-34, -24, 24, -3), ends = (i) => (i % 2 ? { skin: "lotteEnd" } : null); mass(m, E, 19, 130, "lotteDark", { side: ends, roof: null }); mass(m, E, 130, 138, "lotteHead"); mass(m, W, 19, 122, "lotteFin", { side: ends, roof: null }); mass(m, W, 122, 129, "lotteHead"); m.solid(E, 140); m.solid(W, 131);
  plant(m, 137, [[52, -10, 16, 12, 7], [74, -11, 10, 9, 5]]); plant(m, 128, [[-6, -14, 20, 11, 6]]); helipad(m, 62.5, -10.5, 138, 7); m.sign("LOTTE HOTEL", 60, 0, 131.4, 90, 5.4, { ink: "#FFFFFF", glow: 2.6 }); m.sign("LOTTE HOTEL", 60, -21, 131.4, 270, 5.4, { ink: "#FFFFFF", glow: 2.6 }); m.sign("LOTTE HOTEL", -5, 0 - 3, 123.2, 90, 4.8, { ink: "#FFFFFF", glow: 2.6 });
  if (m.lod < 2) { const [p, q] = [edge[k - 1], edge[k]]; m.box(107.6, 7, 2, 12, 26, 38, WHITE); m.wall([108.7, 1.6], [108.7, 12.4], 26.6, 37.4, "led"); m.wall([108, 12.5], [96, 12.5], 26.6, 37.4, "led"); m.sign("LOTTE", 86, 12.4, 37.6, 90, 4.4, { ink: RED, glow: 2.2 }); m.sign("롯데백화점", 108.6, -20, 37.4, -2, 4.2, { ink: RED, glow: 2.2, out: 0.4 }); if (!m.lod) { m.bend(edge.map(([a, b]) => [a + 1.6, b]), 5, 5.6, GOLD); m.cap([...edge.map(([a, b]) => [a + 1.6, b]), [mix(p, q, 1)[0] - 1, 12], [100, -52]], 5, WHITE, { down: true }); for (let i = 1; i < k; i += 2) m.pool(edge[i][0] + 5, edge[i][1], 11, 0.9); for (const a of [-60, -30, 0, 30]) m.pool(a, 24, 11, 0.7); m.wash([88, 0.1], [32, 0.1], 43, 60, "white", { power: 0.5 }); } }
}

// ── 롯데 에비뉴엘 ──
export function avenuel(m) {
  put(m, -1083.1, 6482.5, -15.8, 67, 47); const low = rect(-33.4, -23.4, 33, 23.4), T = rect(-27, -17, 26, 17); mass(m, low, -2, 44, "avenuel", { roof: "roofGreen" }); m.solid(low, 44); mass(m, T, 44, 100, "avenuelTower", { side: (i) => (i % 2 ? { skin: "avenuelRib" } : null) }); mass(m, rect(-20, -12, 20, 12), 99, 105.5, "louver"); m.solid(T, 106); m.sign("AVENUEL", 26, 0, 96.4, 0, 2.6, { ink: "#FFFFFF", glow: 2 });
  if (m.lod < 2) { for (const [a, b] of [[33, -23.4], [33, 23.4], [-33.4, -23.4], [-33.4, 23.4]]) { const s = [Math.sign(a), Math.sign(b)]; m.box(a - s[0] * 5, b, 3, 1.4, 6, 47, "lotteGlass", { roof: GLASS }); m.box(a, b - s[1] * 5, 1.4, 3, 6, 47, "lotteGlass", { roof: GLASS }); } m.box(33.3, 0, 0.5, 13, 16, 34, DARK); m.wall([33.6, -6], [33.6, 6], 16.6, 33.4, "annexArt"); m.sign("AVENUEL", 33, 0, 36.5, 0, 2.6, { ink: "#2A2C2C", glow: 1.4 }); m.box(33.8, 0, 2.4, 16, 5, 5.5, GOLD, { under: WHITE }); m.wall([33.1, -7], [33.1, 7], 0, 4.8, "door", { v: 0 }); if (!m.lod) { m.pool(38, 0, 11, 1); for (const a of [-20, 0, 20]) { m.pool(a, -28, 9, 0.6); m.pool(a, 28, 9, 0.6); } } }
}
