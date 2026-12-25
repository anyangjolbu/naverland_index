// 강남대로와 테헤란로의 큰 건물. 윤곽은 건축물대장의 도형이고, 층과 파인 곳의 자리는 2026년에 거리에서 찍은 사진의 비율로 재었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261226site";
import { awning, BLACK, DARK, edges, facade, helipad, inset, lobby, long, mass, mix, out, plant, shift, STEEL, WHITE } from "./tour-site-kit.js?v=20261226site";
import { MADE, paint } from "./tour-world.js?v=20261225crew";

// ── 삼성타운: 유리 덩어리들이 나무 짜맞춤처럼 서로 물려 있다 ──
const SS = [0.935, 0.3546], FIN = "ssGlass", SHADE = paint("#3C4850", MADE.metal);

// 물려 나온 덩어리: 아래쪽이 비어 있어 그늘이 보인다
const lock = (m, ring, low, high) => mass(m, ring, low, high, FIN, { under: low > 1 ? SHADE : null, lip: 1.4 });

export function samsungC(m) { // 삼성전자 서초사옥
  m.frame(2904.7, -1075.1, ...SS, 0, 0.21);
  lock(m, rect(-22, -38, 20, 22), 0, 193);
  lock(m, rect(-27.4, -8, 4, 27.5), 112, 199.3);
  lock(m, rect(2, -41.5, 27.2, 6), 27, 104);
  lock(m, rect(8, 14, 24, 26.3), 0, 150);
  // 북쪽과 남쪽의 낮은 유리 상자. 지붕이 비스듬하다
  const north = [[-31.3, 22.2], [23.6, 22.2], [23.6, 60], [-31.3, 60]], south = [[-19.7, -61], [29.3, -61], [29.3, -30], [-19.7, -30]];
  for (const [r, h] of [[north, [16, 16, 21, 21]], [south, [30, 22, 22, 30]]]) {
    r.forEach((a, i) => m.wall(a, r[(i + 1) % 4], 0, h[i], "ssPod", { highB: h[(i + 1) % 4] }));
    m.plate(r.map((p, i) => [...p, h[i]]), "ssRoof");
    if (m.lod < 2) m.solid(r, 16);
  }
  if (!m.lod) {
    awning(m, [23.6, 26], [23.6, 58], 5, 5.6, { posts: 4, light: 0.8 });
    m.wall([23.66, 30], [23.66, 54], 0, 5.4, "hallGlass");
  }
  plant(m, 191.6, [[-6, -10, 16, 22, 5.5]]); helipad(m, 8, -24, 193.4, 7, "roof");
  m.sign("SAMSUNG", -11.7, 27.5, 189, 90, 6.2, { most: 26 }); m.sign("SAMSUNG", 20, -16, 184, 0, 6.2, { most: 26 });
  m.solid(rect(-27, -41, 27, 27), 190);
}

export function samsungA(m) { // 삼성생명 서초타워
  m.frame(2798.9, -1062.7, ...SS, 0, 0.55);
  lock(m, rect(-19, -31.4, 9.4, 28), 0, 144);
  lock(m, rect(-6.4, 8, 20.8, 32), 58, 149.8);
  lock(m, rect(-22.4, -7.2, -4, 26.2), 20, 92);
  lock(m, rect(0, -34.3, 19.4, 11.4), 0, 118);
  m.ring(rect(-19, -31.5, 9.5, 28.1), 0, 9.5, "hallGlass", (i) => (i === 2 || i === 3 ? {} : null));
  if (!m.lod) { awning(m, [9, 28.1], [-18, 28.1], 5, 9.6, { light: 0.9 }); m.box(7, 20, 24, 22, 0, 12, "ssPod", { roof: "ssRoof" }); }
  plant(m, 142.6, [[-8, -8, 14, 22, 5]]); helipad(m, 8, 20, 149.9, 7, "roof");
  m.sign("SAMSUNG", 7.2, 32, 140.5, 90, 5.6, { most: 23 });
  m.solid(rect(-22, -34, 20.8, 32), 140);
}

export function samsungB(m) { // 삼성화재가 쓰는 B동
  m.frame(2839.8, -1152.5, ...SS, 0, 0.83);
  lock(m, rect(-25, -16.7, 23.8, 11), 0, 144);
  lock(m, rect(2, -4, 28.8, 16.2), 46, 150);
  lock(m, rect(-26.4, -8, -2, 14.6), 0, 98);
  m.ring(rect(-25, -16.8, 23.9, 11), 0, 8.5, "hallGlass", (i) => (i < 2 ? {} : null));
  if (!m.lod) awning(m, [-20, -16.8], [20, -16.8], 4.5, 8.6, { light: 0.9 });
  plant(m, 142.6, [[-8, -4, 22, 12, 5]]);
  m.sign("SAMSUNG", 15, 16.2, 141, 90, 5.4, { most: 22 });
  m.solid(rect(-26, -16.7, 28.8, 16.2), 140);
}

// ── GT타워: 네 모서리가 높이마다 다르게 물결친다 ──
export function gt(m) {
  m.frame(2830, -922.5, 0.933, 0.3599, 0, 0.12);
  const H = 130, steps = m.lod ? 14 : 30, foot = [[-9.5, -21], [13, -21], [13, 33], [-9.5, 33]], sway = [[-1, -1, 0], [1, -1, 1.9], [1, 1, 3.6], [-1, 1, 5.1]];
  const at = (h) => foot.map(([a, b], i) => { const [p, q, o] = sway[i], t = (h / H) * Math.PI * 2.1, k = 2.6 * Math.sin(t + o), l = 3.4 * Math.sin(t * 0.93 + o * 1.3 + 0.8); return [a + p * k, b + q * l]; });
  for (let i = 0; i < steps; i++) {
    const h = 9 + ((H - 9) * i) / steps, k = 9 + ((H - 9) * (i + 1)) / steps, p = at(h), q = at(k);
    for (let j = 0; j < 4; j++) { const e = (j + 1) % 4; m.bend([p[j], mix(p[j], p[e], 0.5), p[e]], h, k, "gtGlass", { tops: [q[j], mix(q[j], q[e], 0.5), q[e]], n: Math.round(long(foot[j], foot[e]) / 1.5), m: 99, v: -(h - 9), u: 0 }); }
  }
  m.cap(at(H), H - 0.4, "roof");
  m.cap(at(9), 9, SHADE, { down: true });
  const base = inset(at(9), 2.6);
  m.ring(base, 0, 9, "hallGlass");
  if (m.lod < 2) for (const p of inset(at(9), 1.2)) m.column(p[0], p[1], 0.75, 0, 9, WHITE);
  mass(m, rect(-22.8, -28, 12.3, -15.5), 0, 13, "gtBase"); // 낮은 상가
  plant(m, H - 0.4, [[2, 6, 12, 22, 3.5]]);
  m.rim(at(H), H + 0.1, "cyan", { width: 0.5 });
  m.sign("GT TOWER", 1.8, -28.05, 9.6, 270, 2.2, { most: 14 });
  if (!m.lod) awning(m, [-20, -28], [10, -28], 3, 4.2, { light: 0.9 });
  m.solid(rect(-22.8, -28, 13, 34), 120);
}

// ── 교보타워: 마리오 보타의 붉은 벽돌 쌍둥이 탑. 두 탑 사이는 깊은 유리 골이다 ──
export function kyobo(m) {
  m.frame(2658.8, -281.3, 0.9349, 0.3549, 0, 0.44);
  const H = 117.9, A = 24.8, brick = "botta", slit = "bottaSlit", slot = paint("#2A2422", 0.5);
  for (const s of [1, -1]) {
    const ring = s > 0 ? rect(-A, 5.2, A, 31.5) : rect(-A, -31.5, A, -5.2), top = s > 0 ? H : H - 9, outer = s > 0 ? 2 : 0;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 4], l = long(a, b);
      if (i === outer) { // 넓은 벽: 가로로 길게 찢어진 창, 양끝은 벽돌 기둥, 세로 틈 하나
        const [p, q, r, t] = [mix(a, b, 5 / l), mix(a, b, (l - 11) / l), mix(a, b, (l - 9.4) / l), b];
        m.wall(a, p, 0, top, brick); m.wall(p, q, 0, 9, brick); m.wall(p, q, 9, top - 9, slit); m.wall(p, q, top - 9, top, brick);
        const d = out(a, b, -2.2), e = shift(q, d), f = shift(r, d);
        m.wall(e, f, 0, top - 4, "bottaSlot"); m.wall(q, e, 0, top - 4, slot); m.wall(f, r, 0, top - 4, slot); m.cap([q, r, f, e], top - 4, slot, { down: true }); m.wall(q, r, top - 4, top, brick);
        m.wall(r, t, 0, top, brick);
      } else if (i === 1 || i === 3) { // 짧은 벽: 가운데 위에 우물창
        facade(m, a, b, 0, top, brick, [[l / 2 - 3.4, l / 2 + 3.4, top - 24, top - 7]]);
        const p = mix(a, b, 0.5 - 3.4 / l), q = mix(a, b, 0.5 + 3.4 / l), d = out(a, b, -1.6), e = shift(p, d), f = shift(q, d);
        m.wall(e, f, top - 24, top - 7, "bottaWell"); m.wall(p, e, top - 24, top - 7, slot); m.wall(f, q, top - 24, top - 7, slot); m.cap([p, q, f, e], top - 24, brick); m.cap([p, q, f, e], top - 7, slot, { down: true });
      } else m.wall(a, b, 0, top, brick);
    });
    m.cap(ring, top - 1.2, "roof");
    ring.forEach((a, i) => m.wall(ring[(i + 1) % 4], a, top - 1.2, top, brick));
    plant(m, top - 1.2, [[0, s * 18, 22, 11, 4]]);
  }
  const core = rect(-16, -5.3, 16, 5.3);
  m.wall(core[1], core[2], 14, 101, "bottaCore"); m.wall(core[3], core[0], 14, 101, "bottaCore"); m.cap(core, 101, "roof");
  for (const s of [1, -1]) { // 골의 아래: 줄무늬 기둥이 선 현관
    const x = s * 16, p = [x, -5.2 * s], q = [x, 5.2 * s];
    m.wall(p, q, 0, 14, "hallGlass");
    m.cap(s > 0 ? rect(15.5, -5.3, A, 5.3) : rect(-A, -5.3, -15.5, 5.3), 14, paint("#4A2E27", 0.5), { down: true });
    m.wall([s * A, -5.2 * s], [s * A, 5.2 * s], 14, 19, brick); m.cap(s > 0 ? rect(15.5, -5.3, A, 5.3) : rect(-A, -5.3, -15.5, 5.3), 19, "roof");
    if (m.lod < 2) for (const b of [-3, 0, 3]) for (let k = 0; k < 8; k++) m.column(s * 23.4, b, 0.62, k * 1.75, (k + 1) * 1.75, paint(k % 2 ? "#E8E4DA" : "#2B2A2A", MADE.stone));
    if (!m.lod) m.pool(s * 27, 0, 9, 1);
  }
  m.sign("교보타워", A, 18.4, H - 5.4, 0, 3, { most: 13 }); m.sign("KYOBO TOWER", -2, 31.5, H - 6, 90, 3, { most: 22 });
  m.sign("교보문고", A, 18, 9, 0, 2.6, { ink: "#F4F1E8", most: 12 });
  if (!m.lod) { m.wall([A + 0.05, 9], [A + 0.05, 28], 0, 6.5, "ssgWindow"); m.wall([10, 31.55], [-18, 31.55], 0, 6.5, "ssgWindow"); for (const s of [-1, 1]) for (let a = -20; a < 20; a += 8) m.wash([a + (s < 0 ? 0 : 6), s * 31.6], [a + (s < 0 ? 6 : 0), s * 31.6], 9, 30, "gold", { power: 0.5 }); }
  m.solid(rect(-A, -31.5, A, 31.5), 110);
}

// ── 부띠크모나코: 흰 뼈대 위에 푸른 유리, 곳곳이 네모나게 비어 있다 ──
export function monaco(m) {
  m.frame(2695.6, -985.9, 0.939, 0.3439, 0, 0.71);
  const LOW = 19, H = 105.9, wood = paint("#5A4438", MADE.wood), ring = [[-28.5, -16], [-23.7, -16], [-23.7, -18.8], [29.5, -18.2], [29.5, 17.8], [10.7, 17.8], [10.7, 13.8], [-10, 13.8], [-10, 21.8], [-28.5, 21.8]];
  const hole = (s, h, w = 9.5, t = 10.5, deep = 4.5) => [s, s + w, h, h + t, deep, "monacoIn"];
  mass(m, ring, LOW, H, "monaco", {
    inside: wood, under: WHITE,
    corners: [[3, 7, 7, 82, 95], [3, 6, 8, 44, 56], [4, 8, 7, 61, 74], [4, 7, 8, 26, 37], [9, 7, 7, 70, 82], [0, 7, 4.7, 34, 46], [9, 7, 8, 40, 51]],
    holes: { 2: [hole(8, 66), hole(24, 30), hole(30, 70), hole(12, 41)], 3: [hole(14, 45), hole(13, 84)], 4: [hole(4, 50), hole(3, 88)], 8: [hole(5, 58), hole(4, 24)], 9: [hole(12, 26), hole(20, 55), hole(10, 84)] },
  });
  m.ring(inset(ring, 1.3), 0, LOW, "hallGlass", { v: 0 });
  // 흰 뼈대: 위로 갈수록 갈라지는 나뭇가지 모양
  const bone = paint("#E9E4D8", MADE.stone), web = inset(ring, 0.5);
  if (m.lod < 2) for (const i of [2, 3, 4, 7, 8, 9]) {
    const a = web[i], b = web[(i + 1) % web.length], n = Math.max(2, Math.round(long(a, b) / 6.4)), p = (s, h) => [...mix(a, b, Math.min(1, Math.max(0, s / n))), h];
    for (let k = 0; k <= n; k++) m.rod(p(k, 0), p(k, 4.6), 0.55, bone, { thin: 0.42 });
    for (let k = 0; k < n; k++) { // 벌집처럼 이어진 살
      const r = m.lod ? 0.4 : 0.42;
      m.rod(p(k, 4.6), p(k + 0.5, 7.2), r, bone); m.rod(p(k + 1, 4.6), p(k + 0.5, 7.2), r, bone); m.rod(p(k + 0.5, 7.2), p(k + 0.5, 11), r, bone);
      m.rod(p(k + 0.5, 11), p(k, 13.4), r, bone); m.rod(p(k + 0.5, 11), p(k + 1, 13.4), r, bone); m.rod(p(k, 13.4), p(k, LOW), r, bone);
    }
    m.rod(p(n, 13.4), p(n, LOW), 0.42, bone);
  }
  m.ring(ring, LOW - 1.4, LOW, WHITE);
  plant(m, H - 1.1, [[0, -4, 26, 12, 3.6]]);
  m.sign("BOUTIQUE MONACO", 6, -18.3, 5.4, 270, 1.5, { most: 16 });
  m.solid(inset(ring, 0.6), 100);
}
