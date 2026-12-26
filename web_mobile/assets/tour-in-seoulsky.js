// 롯데월드타워의 전망대 서울스카이: 매표소에서 엘리베이터를 타고 118층 스카이데크로 올라간다.
// 빛나는 젖빛 벽과 화면을 두른 기둥, 볼록한 매표창구, 모서리의 유리 바닥과 검은 틀은 2017년에 공개된 사진의 모습을 따랐다.
// 118층의 둘레는 겉모습(tour-site-jamsil.js의 tower)이 그 높이에서 갖는 윤곽 그대로다.
import { skin, tint } from "./tour-nook.js?v=20261226inside17";
import * as D from "./tour-decor.js?v=20261226inside17";
import { CAR, lift } from "./tour-home.js?v=20261226inside17";

// 문은 탑의 남쪽 얼굴, 기둥 사이의 유리 [a 5, b -33.08]. 서쪽은 에비뉴엘이 맞붙어 있다
export const SITE = {
  name: "롯데월드타워 서울스카이", short: "서울스카이", at: [9610.68, 661.67], n: [0.373, -0.9278], h: 0.05, wide: 7, tall: 4.2, porch: 3,
  floors: [{ name: "매표소", short: "1", hello: "실제 매표소는 지하 1층에 있어요. 엘리베이터를 타면 118층 전망대로 올라가요." }, { name: "스카이데크", short: "118", h: 478, under: true, hello: "높이 478m예요. 두 모서리의 유리 바닥에서 발밑을 내려다보세요." }],
  sure: "실제: 118층의 높이 478m와 두 모서리의 유리 바닥, 빛나는 벽과 화면 기둥과 매표창구(공개된 사진). 어림: 매표소의 크기와 자리(실제로는 지하 1층), 유리 바닥의 크기, 한가운데 벽의 자리, 안내판",
};

const MID = [-5, 33.08], turn = (a) => (a * Math.PI) / 180, on = (x, y, r, a) => [x + Math.cos(turn(a)) * r, y + Math.sin(turn(a)) * r], arc = (x, y, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => on(x, y, r, from + ((to - from) * i) / n));
const black = skin("#17181A", "metal", { gloss: 0.45 }), dark = skin("#232427", "plain", { gloss: 0.15 }), chrome = D.METAL.chrome, bronze = skin("#8C6B49", "metal", { gloss: 0.6 }), milk = skin("#D3EFE0", "plain", { gloss: 0.5, emit: 0.42 }), white = skin("#F2F3F2", "plain", { gloss: 0.2, emit: 0.12 });

export function build(n, { floor = 0 } = {}) { return floor ? deck(n) : lobby(n); }

// 칸의 벽 세 면과 천장이 화면이다: 밤의 서울이 아래로 흘러간다
function shuttle(n, room, x, y, way) {
  n.put(x, y, 0, way, () => {
    lift(n, room, { hex: "#2A2C31" }); n.mirrors.pop(); // 뒷벽의 거울은 화면이 가린다
    const W = CAR.wide / 2 - 0.012, y0 = CAR.gap + 0.03, y1 = CAR.gap + CAR.deep - 0.018, sky = skin("#16264E", "plain", { gloss: 0.9, emit: 0.5 }), dusk = skin("#6A3F78", "plain", { gloss: 0.9, emit: 0.5 }), wall = (a, b) => {
      const at = (t, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, h], face = (t0, t1, h0, h1, s, up = 0) => n.sheet(...[at(t1, h0), at(t0, h0), at(t0, h1), at(t1, h1)].map(([p, q, h]) => [p - (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]) * up, q + (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]) * up, h]), s);
      face(0, 1, 1.35, 2.3, sky); face(0, 1, 0.95, 1.35, dusk);
      for (let i = 0; i < 13; i++) { const s = Math.abs(Math.sin(i * 12.9 + a[0] * 7 + a[1] * 3) * 43.7) % 1, t = i / 13; face(t + 0.008, t + 0.07, 0.95, 1.12 + s * 0.62, skin("#0C1226", "plain", { gloss: 0.9 }), 0.003); for (let k = 0; k < 3; k++) face(t + 0.018, t + 0.058, 1.0 + k * 0.1 * (0.6 + s), 1.03 + k * 0.1 * (0.6 + s), skin(k % 2 ? "#FFD28A" : "#9FD0FF", "plain", { emit: 1 }), 0.006); }
    };
    wall([W, y1], [-W, y1]); wall([-W, y1], [-W, y0 + 0.02]);
  });
}

// ── 매표소 ────────────────────────────────────────────────

const ROUND = [-4, 17, 7.5], LENS = [21, 10.5, 14];
function lobby(n) {
  n.step = 1.4;
  const front = [[-13, 0.25], [6, 0.25]], lens = arc(...LENS, 210, 150, 12), back = arc(...ROUND, 22.5, 202.5, 12), ring = [...front, ...lens, ...back, [-13, 12]], H = 4.6, C = 4.25, i0 = front.length, i1 = i0 + lens.length, room = n.room("서울스카이 매표소", [[-13, 0], [6, 0], ...ring.slice(2)], { high: H, dark: true });
  const door = i1 + 4, stone = skin("#ECEFEE", "tile", { gloss: 0.9, size: 1.2 });
  n.flat(ring, 0, stone); n.sheet([-3.5, 0, 0], [3.5, 0, 0], [3.5, 0.25, 0], [-3.5, 0.25, 0], stone);
  const round = arc(...ROUND, 0, 345, 23); n.flat(ring, H, dark, { down: true, step: 3 });
  // 둥근 방의 흰 천장과 빛의 고리
  n.flat(round, C, white, { down: true }); round.forEach((a, i) => { const b = round[(i + 1) % round.length]; n.sheet([...a, C], [...b, C], [...b, H], [...a, H], black); });
  for (const r of [2.2, 3.7, 5.2, 6.6]) n.flat(arc(ROUND[0], ROUND[1], r + 0.09, 0, 348, 29), C - 0.012 - r * 0.0005, skin("#DDE6FF", "plain", { emit: 1 }), { down: true, holes: [arc(ROUND[0], ROUND[1], r - 0.09, 0, 348, 29)], step: 9 });
  // 벽: 앞은 검은 돌, 볼록한 매표창구와 둥근 방은 안에서 빛나는 젖빛 유리
  n.round(ring, 0, H, (i) => (i < 1 ? null : i >= i0 - 1 && i < i1 - 1 ? milk : i >= i1 && i < i1 + 12 ? milk : skin("#2B2725", "marble", { gloss: 0.7, size: 1.2 })), (i) => { if (i !== door) return []; const l = Math.hypot(ring[i + 1][0] - ring[i][0], ring[i + 1][1] - ring[i][1]); return [[l / 2 - CAR.door / 2, l / 2 + CAR.door / 2, 0, CAR.tall]]; });
  for (const [i, a] of ring.entries()) if ((i >= i0 && i < i1) || i >= i1 + 1) if (i < i1 + 13) n.rod([a[0], a[1], 0.1], [a[0], a[1], H - 0.02], 0.012, skin("#9FB5AA", "plain", { gloss: 0.4 }), { n: 4, cap: false });
  n.wall([-13, 0.25], [6, 0.25], 0, H, skin("#2B2725", "marble", { gloss: 0.7, size: 1.2 }), [[9.5, 16.5, 0, SITE.tall]]);
  tickets(n); pillar(n); entrance(n);
  const [dx, dy] = [(ring[door][0] + ring[door + 1][0]) / 2, (ring[door][1] + ring[door + 1][1]) / 2];
  shuttle(n, room, dx, dy, 0);
  n.put(dx, dy - 0.02, 0, 180, () => { n.box(-1, 0, 0, -0.545, 0.05, 2.62, black, { faces: "NEWT" }); n.box(0.545, 0, 0, 1, 0.05, 2.62, black, { faces: "NEWT" }); n.box(-0.545, 0, 2.17, 0.545, 0.05, 2.62, black, { faces: "NTB" }); n.sign(0, 0.06, 2.86, 1.9, 0.3, "SKY GATE", { ink: "#1B1D1F", weight: 800 }); n.sign(0, 0.056, 2.5, 1.0, 0.13, "118층 전망대", { ink: "#EAF3EE" }); });
  // 등
  for (const [x, y] of [[-9, 3.6], [-3, 3.6], [3, 3.6], [-9, 8], [-3, 8], [3, 8], [5, 12.6], [5.5, 16.4]]) n.lamp(x, y, H - 0.01, { wide: 0.34, deep: 0.34, power: 3.2, warm: 0.4 });
  for (let i = 0; i < 6; i++) { const [x, y] = on(...ROUND.slice(0, 2), 4.4, i * 60); n.lamp(x, y, C - 0.03, { wide: 0.5, deep: 0.5, power: 2.6, warm: 0.12, show: false }); }
  for (const a of [168, 180, 192]) { const [x, y] = on(...LENS.slice(0, 2), 14.6, a); n.lamp(x, y, 3.2, { wide: 0.2, deep: 0.2, power: 2.4, warm: 0.1, show: false }); }
  n.put(-12.98, 6.2, 0, -90, () => { n.sign(0, 0.02, 2.5, 5.2, 0.9, "SEOUL SKY", { ink: "#C9B79A", weight: 800 }); n.sign(0, 0.02, 1.86, 5.2, 0.32, "OBSERVATION DECK", { ink: "#C9B79A" }); n.sign(0, 0.02, 1.4, 2.6, 0.2, "해발 500m의 서울 하늘", { ink: "#B7AFA4" }); });
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 3.2, tall: 2.6, face: [SITE.wide, SITE.tall] });
  return n;
}

// 볼록한 벽에 가로로 길게 뚫린 매표창구: 검은 안쪽에 파란 화면과 계산대가 늘어섰다
function tickets(n) {
  const [x, y, r] = LENS, glass = skin("#0B0D0F", "plain", { gloss: 0.95 }), at = (a, d) => on(x, y, r + d, a), strip = (a0, a1, h0, h1, d, s) => { const p = at(a0, d), q = at(a1, d); n.sheet([...p, h0], [...q, h0], [...q, h1], [...p, h1], s); };
  for (let a = 163; a < 197; a += 2) strip(a, a + 2, 1.02, 2.5, 0.03, glass);
  for (let a = 163; a < 197; a += 2) { const p = at(a, 0.02), q = at(a + 2, 0.02), u = at(a, 0.3), v = at(a + 2, 0.3); n.sheet([...p, 1.02], [...u, 1.02], [...v, 1.02], [...q, 1.02], black); n.sheet([...u, 0.95], [...v, 0.95], [...v, 1.02], [...u, 1.02], black); }
  for (let i = 0; i < 5; i++) { const a = 167.4 + i * 6.3; strip(a - 1.7, a + 1.7, 1.98, 2.4, 0.05, skin("#2D5BC4", "plain", { emit: 0.85, gloss: 0.8 })); for (let k = 0; k < 4; k++) strip(a - 1.4, a + (k % 2 ? 0.6 : 1.3), 2.05 + k * 0.08, 2.075 + k * 0.08, 0.056, skin("#DDE8FF", "plain", { emit: 0.9 })); }
  for (let i = 0; i < 9; i++) { const a = 165.4 + i * 3.7, [p, q] = at(a, 0.14); n.put(p, q, 1.02, a - 90, () => { n.box(-0.15, -0.04, 0.02, 0.15, 0.03, 0.24, black, { faces: "NSEWT" }); n.sheet([0.13, 0.032, 0.05], [-0.13, 0.032, 0.05], [-0.13, 0.032, 0.22], [0.13, 0.032, 0.22], skin("#BFE0F2", "plain", { emit: 0.7 })); }); }
  for (const a of [169, 191]) { const [p, q] = at(a, 0.035); n.put(p, q, 0, a - 90, () => { n.sign(0, 0, 3.0, 1.5, 0.34, "TICKET", { ink: "#16181A", weight: 800 }); n.sign(0, 0, 2.72, 1.5, 0.15, "매표소 · 售票处 · チケット", { ink: "#2A2D30" }); }); }
  // 줄을 세우는 난간
  for (const [x0, y0, x1, y1] of [[4.6, 8.2, 4.6, 13], [3.1, 8.2, 3.1, 13]]) { for (const t of [0, 0.5, 1]) n.rod([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0], [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.96], 0.025, chrome); n.rod([x0, y0, 0.96], [x1, y1, 0.96], 0.028, chrome); n.stop([[x0 - 0.04, y0], [x0 + 0.04, y0], [x1 + 0.04, y1], [x1 - 0.04, y1]], 0.96); }
}

// 화면을 두른 기둥
function pillar(n) {
  const [x, y] = ROUND, hues = ["#0E1B4D", "#1B2F8C", "#2F55C8", "#4A7BE8", "#5A56C9", "#8446B4", "#B43B96", "#DB3A78", "#F0527A", "#F58A8E", "#E8487E", "#A83A9C", "#5B3AA8", "#26257A"]; const h = 3.9 / hues.length;
  hues.forEach((c, i) => n.lathe(x, y, [[1.02, 0.14 + i * h], [1.02, 0.14 + (i + 1) * h]], skin(c, "plain", { gloss: 0.9, emit: 0.7 }), { n: 24 }));
  n.lathe(x, y, [[1.1, 0], [1.1, 0.14], [1.02, 0.14]], black, { n: 24 }); n.lathe(x, y, [[1.02, 4.04], [1.12, 4.04], [1.12, 4.25]], black, { n: 24 });
  n.stop(arc(x, y, 1.1, 0, 330, 11), 4.2); n.hide(x - 0.8, y - 0.8, 0, x + 0.8, y + 0.8, 4.2);
  for (const a of [215, 250, 290, 325]) { const [p, q] = on(x, y, 1.9, a); n.rod([p, q, 0], [p, q, 0.85], 0.018, chrome); n.lathe(p, q, [[0.14, 0], [0.14, 0.015], [0.02, 0.03]], chrome, { n: 12 }); }
}

// 구릿빛 틀의 유리문. 위에 이름이 섰다
function entrance(n) {
  const W = 3.5, g = 1.6, T = 2.6, top = SITE.tall, pane = (x0, x1, y, h0, h1) => { for (const [a, b, c, d] of [[x0, h0, x0 + 0.06, h1], [x1 - 0.06, h0, x1, h1], [x0, h0, x1, h0 + 0.09], [x0, h1 - 0.07, x1, h1]]) n.box(a, y - 0.03, b, c, y + 0.03, d, bronze, { faces: "NSEWTB" }); n.clear([x0 + 0.06, y], [x1 - 0.06, y], h0 + 0.09, h1 - 0.07, "#A9BBB8"); };
  n.sheet([-W, 0.25, 0], [-W, 0, 0], [-W, 0, top], [-W, 0.25, top], bronze); n.sheet([W, 0, 0], [W, 0.25, 0], [W, 0.25, top], [W, 0, top], bronze); n.sheet([-W, 0.25, top], [W, 0.25, top], [W, 0, top], [-W, 0, top], bronze);
  for (const e of [-1, 1]) { pane(Math.min(e * g, e * W), Math.max(e * g, e * W), 0.1, 0, T); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); }
  n.box(-W, 0.02, T, W, 0.18, T + 0.2, bronze, { faces: "NSTB" }); pane(-W, 0, 0.1, T + 0.2, top); pane(0, W, 0.1, T + 0.2, top);
  n.leaf("gateL", { slide: [-g + 0.08, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => pane(-g, 0, 0.16, 0, T)); n.leaf("gateR", { slide: [g - 0.08, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => pane(0, g, 0.16, 0, T));
  n.pane([-W, 0.02], [W, 0.02], 0.05, top, { glass: false, panes: 4, open: 0.85 });
  n.box(-1.9, 0.5, 0, 1.9, 2.6, 0.012, skin("#3B3734", "rug"), { faces: "T" });
}

// ── 118층 ─────────────────────────────────────────────────

// 탑의 윤곽(겉모습과 같은 점들)과 높이마다의 줄어듦
const E = [[35.7, 0], [35.5, 10], [34.8, 16.5], [33.6, 22], [31.6, 26.4], [29.2, 29.2], [26.4, 31.6], [22, 33.6], [16.5, 34.8], [10, 35.5]], spin = ([a, b], q) => [[a, b], [-b, a], [-a, -b], [b, -a]][q], SHELL = [0, 1, 2, 3].flatMap((q) => E.map((p) => spin(p, q))), slim = (h) => 1 - 0.1 * (h / 555) - 0.56 * (h / 555) ** 3;
const HIGH = 478, UP = 5.6, CORE = 6.6, edge = ([a, b], h, off = 0) => { const l = Math.hypot(a, b), k = slim(h) - off / l; return [MID[0] + a * k, MID[1] + b * k]; };
const SIGHTS = [["N서울타워", -500, 4987], ["63빌딩", -4750, 1501], ["잠실종합운동장", 6960, 1070], ["코엑스", 5841, 415], ["올림픽공원", 11270, 1590], ["북한산", -1404, 16927], ["관악산", -2620, -6800], ["남한산성", 16520, -3060], ["아차산", 9700, 7220], ["청계산", 5180, -8450]];

function deck(n) {
  n.step = 1.8;
  const ring = SHELL.filter((_, i) => i % 2 === 1).map((p) => edge(p, HIGH + UP, 0.35)), room = n.room("118층 스카이데크", ring, { high: UP }), [cx, cy] = MID, inner = (p, r) => { const l = Math.hypot(p[0] - cx, p[1] - cy); return [cx + ((p[0] - cx) * r) / l, cy + ((p[1] - cy) * r) / l]; };
  const stone = skin("#54575B", "marble", { gloss: 0.75, size: 1.5 }), beam = skin("#1B1D20", "metal", { gloss: 0.5 }), holes = [];
  const R1 = 20, reach = (a) => { const [u, v] = on(0, 0, 1, a); let best = 99; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], ex = q[0] - p[0], ey = q[1] - p[1], k = u * ey - v * ex, t = ((p[0] - cx) * ey - (p[1] - cy) * ex) / k, s = ((p[0] - cx) * v - (p[1] - cy) * u) / k; if (t > 0 && s >= 0 && s <= 1) best = t; }); return best; }; // 그 방향의 창까지의 거리
  // 두 모서리의 유리 바닥: 부챗살로 뻗은 검은 들보 사이로 발밑이 비친다
  const R0 = 12.2, A = 21, cuts = [-21, -12.6, -4.2, 4.2, 12.6, 21];
  for (const mid of [135, 315]) {
    const at = (a, r) => on(cx, cy, r === R0 ? R0 / Math.cos(turn(a)) : reach(mid + a) - 0.42 + (r - R1), mid + a), hole = [...cuts.map((a) => at(a, R0)).reverse(), ...cuts.map((a) => at(a, R1))]; holes.push(hole);
    for (let i = 0; i + 1 < cuts.length; i++) n.sheet([...at(cuts[i], R0), -0.004], [...at(cuts[i], R1), -0.004], [...at(cuts[i + 1], R1), -0.004], [...at(cuts[i + 1], R0), -0.004], skin("#8FA9AD", "plain", { gloss: 1 }), { heap: n.glass });
    for (const a of cuts) { const p = at(a, R0 - 0.1), q = at(a, R1 + 0.1), l = Math.hypot(q[0] - p[0], q[1] - p[1]); n.put(p[0], p[1], 0, (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, () => n.box(0, -0.13, -0.62, l, 0.13, 0.004, beam, { faces: "NSTB", step: 3 })); }
    for (const r of [R0, 17, R1]) for (let i = 0; i + 1 < cuts.length; i++) { const p = at(cuts[i], r), q = at(cuts[i + 1], r), l = Math.hypot(q[0] - p[0], q[1] - p[1]), w = r === 17 ? 0.05 : 0.11; n.put(p[0], p[1], 0, (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, () => n.box(0, -w, -0.5, l, w, 0.003, beam, { faces: "NSTB" })); }
    // 유리 아래로 땅까지 내려가는 탑의 옆면 둘과 그 사이의 유리
    const flank = skin("#8D969C", "tile", { gloss: 0.35, size: 3 }), seam = skin("#2C3942", "tile", { gloss: 0.9, size: 1.6 }), LOW = [-0.6, -30, -90, -200, -470];
    for (let k = 0; k + 1 < LOW.length; k++) { const [t, b] = [LOW[k], LOW[k + 1]], q = (a, r, h) => [...at(a, r), h]; n.sheet(q(A + 1, R1 + 0.6, b), q(A + 1, R0, b), q(A + 1, R0, t), q(A + 1, R1 + 0.6, t), flank); n.sheet(q(-A - 1, R0, b), q(-A - 1, R1 + 0.6, b), q(-A - 1, R1 + 0.6, t), q(-A - 1, R0, t), flank); n.sheet(q(A + 1, R0, b), q(-A - 1, R0, b), q(-A - 1, R0, t), q(A + 1, R0, t), seam); }
    n.put(...on(cx, cy, 13.6, mid - 28), 0, mid - 28 + 90, () => { n.rod([0, 0, 0], [0, 0, 1.1], 0.02, chrome); n.lathe(0, 0, [[0.16, 0], [0.16, 0.02], [0.02, 0.04]], chrome, { n: 14 }); n.box(-0.24, -0.015, 1.05, 0.24, 0.015, 1.55, black, { faces: "NSEWT" }); n.sign(0, 0.018, 1.4, 0.44, 0.13, "유리 바닥", { ink: "#F2F4F5", weight: 800 }); n.sign(0, 0.018, 1.22, 0.44, 0.09, "발밑 478m", { ink: "#BFD8E8" }); n.stop([[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]], 1.5); });
  }
  const core = [[cx - CORE, cy - CORE], [cx + CORE, cy - CORE], [cx + CORE, cy + CORE], [cx - CORE, cy + CORE]];
  n.flat(ring, 0, stone, { holes }); n.flat(ring, UP, dark, { down: true, step: 3 });
  // 창: 바닥부터 천장까지 유리이고 검은 틀이 선다
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], k = Math.max(1, Math.round(l / 2.1)), way = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
    n.pane(a, b, 0.06, UP - 0.3, { panes: k, open: 0.94 }); n.bar(a, b, 0, UP);
    n.put(a[0], a[1], 0, way, () => { for (let j = 0; j < k; j++) { const x = (l * j) / k; n.box(x - 0.07, -0.05, 0, x + 0.07, 0.24, UP, beam, { faces: "NEW", step: 3 }); } n.box(0, -0.05, 0, l, 0.2, 0.09, beam, { faces: "NT" }); n.box(0, -0.05, UP - 0.34, l, 0.2, UP, beam, { faces: "NB", step: 3 }); });
  });
  // 창가에 붙은, 그쪽에 무엇이 보이는지 적은 판
  const inset = ring.map((p) => inner(p, Math.hypot(p[0] - cx, p[1] - cy) - 0.36));
  const [nx, ny] = SITE.n, out = (dx, dy) => [dy * nx - dx * ny, -(dx * nx + dy * ny)]; // 세상의 방향을 제자리로
  for (const [name, x, y] of SIGHTS) {
    const dx = x - 9593.7, dy = y - 690.5, far = Math.hypot(dx, dy), [u, v] = out(dx / far, dy / far); let best = 99; for (let i = 0; i < inset.length; i++) { const a = inset[i], b = inset[(i + 1) % inset.length], ex = b[0] - a[0], ey = b[1] - a[1], k = u * ey - v * ex; if (Math.abs(k) < 1e-9) continue; const t = ((a[0] - cx) * ey - (a[1] - cy) * ex) / k, s = ((a[0] - cx) * v - (a[1] - cy) * u) / k; if (t > 0 && s >= 0 && s <= 1) best = t; }
    n.put(cx + u * (best - 0.05), cy + v * (best - 0.05), 0, (Math.atan2(-v, -u) * 180) / Math.PI - 90, () => { n.box(-0.5, -0.02, 0.98, 0.5, 0.03, 1.24, black, { faces: "NSEWTB" }); n.sign(0, 0.034, 1.145, 0.92, 0.12, name, { ink: "#F4F6F7", weight: 700 }); n.sign(0, 0.034, 1.035, 0.92, 0.075, `${(far / 1000).toFixed(1)}km`, { ink: "#9FC6E0" }); });
  }
  // 한가운데 벽: 엘리베이터와 큰 글자, 빛나는 띠
  const slab = skin("#2A2C30", "marble", { gloss: 0.7, size: 1.4 }); n.round([...core].reverse(), 0, UP, slab, (i) => (i === 3 ? [[CORE - CAR.door / 2, CORE + CAR.door / 2, 0, CAR.tall]] : []));
  shuttle(n, room, cx, cy - CORE, 0);
  [180, 90, 0, 270].forEach((w, i) => { const p = on(cx, cy, CORE + 0.015, w === 180 ? 270 : w === 0 ? 90 : w === 90 ? 180 : 0); n.put(p[0], p[1], 0, w === 90 ? 90 : w === 270 ? -90 : w, () => {
    n.sheet([CORE - 0.2, 0, 3.9], [-CORE + 0.2, 0, 3.9], [-CORE + 0.2, 0, 4.0], [CORE - 0.2, 0, 4.0], skin("#BFE3FF", "plain", { emit: 1 }));
    n.sign(0, 0.01, i ? 3.0 : 3.15, 4.6, 0.72, i % 2 ? "SEOUL SKY" : "SKY DECK 478m", { ink: "#EAF1F5", weight: 800 });
    if (i) { for (const x of [-4.6, 4.6]) { n.box(x - 1.1, 0, 1.0, x + 1.1, 0.06, 2.35, black, { faces: "NEWTB" }); n.sheet([x + 1.05, 0.065, 1.05], [x - 1.05, 0.065, 1.05], [x - 1.05, 0.065, 2.3], [x + 1.05, 0.065, 2.3], skin(x < 0 ? "#2C5E94" : "#9A5A7E", "art", { emit: 0.35, gloss: 0.8 })); } n.box(-2.2, 0.35, 0.36, 2.2, 0.85, 0.44, skin("#7A5C42", "grain", { gloss: 0.4 }), { stop: true, faces: "NSEWTB" }); for (const x of [-1.8, 1.8]) n.box(x - 0.05, 0.4, 0, x + 0.05, 0.8, 0.36, beam); }
    else for (const e of [-1, 1]) { n.box(e * 1.25 - 0.4, 0, 0, e * 1.25 + 0.4, 0.04, 2.6, skin(tint("#8C6B49", -0.1), "metal", { gloss: 0.6 }), { faces: "NEWT" }); }
  }); });
  // 망원경
  for (const a of [5, 45, 95, 185, 225, 265]) { const [p, q] = on(cx, cy, 17.2, a); n.put(p, q, 0, a - 90, () => { n.lathe(0, 0, [[0.2, 0], [0.18, 0.04], [0.05, 0.08], [0.045, 1.12]], D.METAL.steel, { n: 12 }); n.box(-0.13, -0.2, 1.12, 0.13, 0.22, 1.38, D.METAL.steel, { faces: "NSEWTB" }); for (const e of [-0.06, 0.06]) { n.rod([e, 0.2, 1.27], [e, 0.4, 1.28], 0.045, black); n.rod([e, -0.2, 1.27], [e, -0.27, 1.27], 0.03, black); } n.stop([[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]], 1.4); }); }
  // 천장: 한가운데서 창 쪽으로 뻗는 가는 등
  for (let a = 0; a < 360; a += 22.5) { const p = on(cx, cy, 10.5, a), q = on(cx, cy, 16.5, a); n.put(p[0], p[1], 0, a, () => n.box(0, -0.04, UP - 0.03, 6, 0.04, UP - 0.005, skin("#EAF2FF", "plain", { emit: 0.9 }), { faces: "B" })); n.lamp(...on(cx, cy, 13.5, a), UP - 0.04, { wide: 0.4, deep: 0.4, power: 2.2, warm: 0.3, show: false }); }
  return n;
}
