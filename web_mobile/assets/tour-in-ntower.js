// N서울타워의 안: 둥근 아래채의 매표소에서 엘리베이터를 타고 전망대로 올라간다.
// 전망대는 공개된 사진처럼 천장과 창틀이 어둡고 윤나는 바닥이 한 바퀴를 돌며, 가운데는 한 단 높다. 창마다 그쪽에 있는 도시의 이름과 거리가 붙어 있고 거리는 위도와 경도로 셈한다.
import { dice, skin } from "./tour-nook.js?v=20261226inside11";
import * as D from "./tour-decor.js?v=20261226inside11";
import { CAR, lift } from "./tour-home.js?v=20261226inside11";

// 문은 겉모습(tour-site-namsan.js의 ntower)의 둥근 아래채(반지름 13)에서 서남쪽(202.5도). 플라자의 지붕 마당에 선다. 탑의 한가운데는 [0, 13.03]
export const SITE = {
  name: "N서울타워", short: "N서울타워", at: [-512.04, 4982.01], n: [-0.92388, -0.38268], h: 241.95, wide: 3.8, tall: 3,
  floors: [{ name: "매표소", short: "1", hello: "엘리베이터를 타면 전망대로 올라가요." }, { name: "전망대", short: "T5", h: 354.6, hello: "창마다 그쪽에 있는 도시까지의 거리가 적혀 있어요. 한 바퀴 돌아 보세요." }],
  sure: "실제: 전망대의 둘레 창과 어두운 창틀과 천장, 윤나는 어두운 바닥, 가운데의 한 단 높은 자리와 흰 원반 천장, 창 위쪽에 붙은 도시 글자, 망원경(공개된 사진). 거리와 방향은 위도와 경도로 셈한 값. 어림: 매표소 전체(사진을 찾지 못했다), 전망대의 높이(겉모습의 셋째 유리 띠)와 층 이름, 창의 수, 가운데의 기념품 자리, 창에 고른 도시와 글자의 색",
};

const CY = 13.03, rad = (a) => (a * Math.PI) / 180, on = (r, a) => [Math.cos(rad(a)) * r, CY + Math.sin(rad(a)) * r], arc = (r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => on(r, from + ((to - from) * i) / n));
const white = skin("#ECEDEB", "plain", { gloss: 0.3 }), frame = skin("#C2C5C5", "metal", { gloss: 0.4 }), black = skin("#17191C", "metal", { gloss: 0.5 }), steel = D.METAL.steel, chrome = D.METAL.chrome, glow = skin("#EAF3FF", "plain", { emit: 1 }), navy = skin("#152848", "plain", { gloss: 0.5 }), wood = skin("#8D6A4A", "grain", { gloss: 0.4 });
const front = (n, x0, x1, l, h, y, s) => n.sheet([x1, y, l], [x0, y, l], [x0, y, h], [x1, y, h], s); // +y를 보는 네모
// 가운데 기둥의 고리(열두 모, 한 면이 문 쪽을 본다)와 그 벽. 문 쪽 면에 엘리베이터가 있다
function core(n, room, r, H, look) {
  const ring = arc(r / Math.cos(rad(15)), -105, 225, 11); [...ring].reverse().forEach((a, i, all) => { const b = all[(i + 1) % 12], mid = Math.abs(a[0] + b[0]) < 0.01 && a[1] < CY, l = Math.hypot(b[0] - a[0], b[1] - a[1]); n.wall(a, b, 0, H, look(i, mid), mid ? [[l / 2 - CAR.door / 2, l / 2 + CAR.door / 2, 0, CAR.tall]] : []); });
  n.put(0, CY - r, 0, 0, () => lift(n, room, { hex: "#3A4252" })); return ring;
}

export function build(n, { floor = 0 } = {}) { return floor ? deck(n) : lobby(n); }

// ── 매표소 ────────────────────────────────────────────────

function lobby(n) {
  n.step = 1.5; const H = 5, R = 12.6, ring = [[-2.2, 0.25], [2.2, 0.25], ...arc(R, -72, 252, 18)], floor = skin("#C9C6BF", "marble", { gloss: 0.75, size: 1.3 }), wall = skin("#DAD7D0", "tile", { gloss: 0.3, size: 1.5 }), room = n.room("N서울타워 매표소", [[-2.2, 0], [2.2, 0], ...ring.slice(2)], { high: H, dark: true });
  n.flat(ring, 0, floor); n.flat([[-1.9, 0], [1.9, 0], [1.9, 0.25], [-1.9, 0.25]], 0, floor); n.flat(ring, H, skin("#25282D"), { down: true, step: 3 });
  n.round(ring, 0, H, (i) => (i === 0 ? null : i >= 14 && i <= 17 ? navy : wall)); n.wall(ring[0], ring[1], 0, H, wall, [[0.3, 4.1, 0, 3]]); entrance(n);
  // 가운데 기둥: 서울의 하루가 흐르는 화면
  const dusk = ["#0F1E46", "#1E3F86", "#3E78B8", "#7FB2D6", "#E9B27A", "#D96A5A", "#6E3E7E"], C = 4.3; core(n, room, C, H, (i, mid) => (mid ? skin("#1B1E24", "metal", { gloss: 0.5 }) : black));
  for (let k = 0; k < 12; k++) { if (k === 0) continue; const a = -90 + k * 30, [x, y] = on(C + 0.03, a), w = C * Math.tan(rad(15)) - 0.05; n.put(x, y, 0, a - 90, () => { for (let j = 0; j < 7; j++) front(n, -w, w, 0.5 + j * 0.54, 0.5 + (j + 1) * 0.54, 0, skin(dusk[j], "plain", { emit: 0.55, gloss: 0.8 })); const roll = dice(k * 7 + 3); for (let j = 0; j < 7; j++) { const x0 = -w + (2 * w * j) / 7, h = 0.4 + roll() * 0.8; front(n, x0, x0 + (2 * w) / 7 - 0.02, 0.5, 0.5 + h, 0.008, skin("#0A1022", "plain", { gloss: 0.8 })); front(n, x0 + 0.06, x0 + 0.12, 0.6 + h * 0.3, 0.66 + h * 0.3, 0.012, skin("#FFD28A", "plain", { emit: 1 })); front(n, x0 + 0.18, x0 + 0.24, 0.6 + h * 0.5, 0.66 + h * 0.5, 0.012, skin("#FFE9C0", "plain", { emit: 1 })); } if (k === 6) tower(n, 0, 0.02, 0.5, 3.4); }); }
  n.put(0, CY - C - 0.01, 0, 180, () => { n.sign(0, 0.02, 3.7, 2.1, 0.42, "전망대 입구", { ink: "#F4F6F8", weight: 800 }); n.sign(0, 0.02, 3.3, 2.1, 0.2, "OBSERVATORY", { ink: "#9FC2E6", weight: 700 }); front(n, -1.1, 1.1, 2.86, 2.92, 0.012, glow); });
  // 천장에 도는 빛의 고리
  for (const r of [5.6, 8.2, 10.8]) { const s = 30, p = arc(r - 0.07, 0, 360, s), q = arc(r + 0.07, 0, 360, s); for (let i = 0; i < s; i++) n.sheet([...p[i], H - 0.02], [...p[i + 1], H - 0.02], [...q[i + 1], H - 0.02], [...q[i], H - 0.02], glow); }
  for (let k = 0; k < 10; k++) n.lamp(...on(8.4, k * 36 + 18), H - 0.05, { power: 6, warm: 0.4, show: false, wide: 0.4, deep: 0.4 });
  tickets(n); shop(n);
  // 표 확인하는 문과 줄 세우는 띠
  for (const x of [-1.5, -0.5, 0.5, 1.5]) { n.box(x - 0.09, 6.2, 0, x + 0.09, 7.5, 0.98, steel, { faces: "NSEWT", stop: true }); front(n, x - 0.07, x + 0.07, 0.99, 1, 6.19, glow); }
  for (const e of [-1, 1]) { for (const y of [2.6, 4.4, 6.2]) { n.lathe(e * 2.4, y, [[0.17, 0], [0.17, 0.03], [0.03, 0.05], [0.03, 0.95], [0, 0.97]], chrome, { n: 9 }); } n.box(e * 2.4 - 0.01, 2.6, 0.84, e * 2.4 + 0.01, 6.2, 0.9, skin("#B9302E"), { faces: "EWT" }); n.stop([[e * 2.4 - 0.05, 2.5], [e * 2.4 + 0.05, 2.5], [e * 2.4 + 0.05, 6.3], [e * 2.4 - 0.05, 6.3]], 0.95); }
  // 뒤쪽 벽: 서울을 두른 산과 탑의 그림
  for (const [a, s, w] of [[72, 0.24, "남산의 사계절"], [90, 0.55, "서울의 밤"], [108, 0.83, "탑의 하루"]]) { const [x, y] = on(R * Math.cos(rad(9)) - 0.03, a + 0); n.put(x, y, 0, a + 90, () => { n.box(-1.5, 0, 1, 1.5, 0.06, 3, black, { faces: "NEWTB" }); front(n, -1.42, 1.42, 1.08, 2.92, 0.065, skin(["#3F7F57", "#274B8C", "#C97A3F"][Math.round((a - 72) / 18)], "art", { emit: 0.3, seed: s })); n.sign(0, 0.03, 3.3, 2, 0.28, w, { ink: "#2B2E33", weight: 700 }); }); }
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 3.4, tall: 2.6, face: [SITE.wide, SITE.tall] }); return n;
}
function entrance(n) {
  const W = 1.9, T = 3, g = 1.75; for (const e of [-1, 1]) { const q = [[e * W, 0], [e * W, 0.25]], [a, b] = e > 0 ? q : [q[1], q[0]]; n.sheet([...a, 0], [...b, 0], [...b, T], [...a, T], frame); n.bar(...q, 0, T); n.box(e * W - 0.07, 0.03, 0, e * W + 0.07, 0.2, T, black, { faces: "NSEW" }); } n.sheet([-W, 0.25, T], [W, 0.25, T], [W, 0, T], [-W, 0, T], frame); n.box(-W, 0.06, 2.55, W, 0.18, 2.66, black, { faces: "NSTB" }); n.clear([-W, 0.12], [W, 0.12], 2.66, T);
  const leaf = (a, b) => { for (const [p, q, r, s] of [[a, 0, a + 0.05, 2.54], [b - 0.05, 0, b, 2.54], [a, 0, b, 0.1], [a, 2.46, b, 2.54]]) n.box(p, 0.1, q, r, 0.15, s, black, { faces: "NSEWTB" }); n.clear([a + 0.05, 0.125], [b - 0.05, 0.125], 0.1, 2.46); };
  n.leaf("gateL", { slide: [-g + 0.12, 0], stop: [[-g, 0.12], [0, 0.12]], gate: true }, () => leaf(-g, 0)); n.leaf("gateR", { slide: [g - 0.12, 0], stop: [[0, 0.12], [g, 0.12]], gate: true }, () => leaf(0, g));
  n.pane([-W, 0.02], [W, 0.02], 0.05, T, { glass: false, panes: 2 }); n.put(0, 0.27, 0, 0, () => n.sign(0, 0, 3.5, 2.6, 0.34, "나가는 곳 · 남산공원", { ink: "#33363B", weight: 700 }));
}
// 작은 탑 그림: 아래가 가늘고 둥근 전망대와 철탑이 얹힌다
function tower(n, x, y, h, tall) { const u = tall / 10, s = skin("#F3F6FA", "plain", { emit: 0.5 }); for (const [w, a, b] of [[0.3, 0, 5], [0.9, 5, 5.3], [1.1, 5.3, 6.6], [0.5, 6.6, 7], [0.16, 7, 9], [0.07, 9, 10]]) front(n, x - w * u, x + w * u, h + a * u, h + b * u, y, s); }
function tickets(n) {
  const R = 12.3; for (let i = 0; i < 4; i++) { const a = -46 + i * 18, [x, y] = on(R, a); n.put(x, y, 0, a + 90, () => { const w = 1.92; n.box(-w, 0.9, 0, w, 1.5, 1.05, skin("#2A4F86", "ribs", { gloss: 0.4 }), { faces: "NEW", stop: true }); n.box(-w - 0.02, 0.82, 1.05, w + 0.02, 1.58, 1.11, white, { faces: "NSEWTB" }); n.box(-w, 0.7, 2.5, w, 1.4, 3.1, navy, { faces: "NSEWTB" }); n.box(-0.03, 1.02, 1.11, 0.03, 1.08, 2.5, steel, { faces: "NSEW" }); n.box(-0.95, 0.95, 1.12, -0.5, 1, 1.45, black, { faces: "NSEWT" }); front(n, -1.5, 1.5, 2.55, 2.6, 1.41, glow); n.sign(0, 1.42, 2.83, 2.6, 0.32, ["매표소", "TICKETS", "매표소", "안내"][i], { ink: "#FFFFFF", weight: 800 }); }); n.lamp(...on(R - 2.2, a), 3.4, { power: 2.2, warm: 0.5, show: false }); }
}
// 왼쪽의 기념품 가게: 선반과 색색의 자물쇠
function shop(n) {
  const roll = dice(12), hues = ["#D8433F", "#E7A93B", "#3E8FC9", "#5BA95E", "#C868A5", "#EDEBE4", "#C9A45A"].map((h) => skin(h, "metal", { gloss: 0.6 })); for (const a of [170, 188, 206, 224]) { const [x, y] = on(12.42, a); n.put(x, y, 0, a + 90, () => { n.box(-1.7, 0, 0, 1.7, 0.45, 0.9, wood, { faces: "NEWT", stop: true }); n.box(-1.7, 0, 0.9, 1.7, 0.05, 2.7, skin("#4A3C30", "grain"), { faces: "NEWT" }); for (let j = 0; j < 4; j++) { n.rod([-1.6, 0.12, 1.2 + j * 0.38], [1.6, 0.12, 1.2 + j * 0.38], 0.012, steel, { n: 4, cap: false }); for (let i = 0; i < 9; i++) { const u = -1.5 + i * 0.37 + roll() * 0.08, h = 1.02 + j * 0.38, s = hues[Math.floor(roll() * 7)]; n.box(u - 0.07, 0.09, h, u + 0.07, 0.15, h + 0.12, s, { faces: "NEWB" }); } } n.box(-1.7, 0, 2.7, 1.7, 0.6, 3.05, navy, { faces: "NEWB" }); if (a === 188 || a === 206) n.sign(0, 0.62, 2.88, 2.6, 0.26, a === 188 ? "사랑의 자물쇠" : "기념품", { ink: "#FFFFFF", weight: 800 }); }); n.lamp(...on(10.4, a), 3.6, { power: 2, warm: 0.65, show: false }); }
  for (const [x, y] of [[-7.6, 7.2], [-9, 11.4]]) { n.box(x - 0.7, y - 0.4, 0, x + 0.7, y + 0.4, 0.8, wood, { faces: "NSEWT", stop: true }); for (let i = 0; i < 6; i++) tiny(n, x - 0.55 + i * 0.22, y + (i % 2 ? 0.15 : -0.12), 0.8, 0.34 + roll() * 0.2); }
}
const tiny = (n, x, y, h, t) => n.lathe(x, y, [[0.05, h], [0.022, h + t * 0.08], [0.018, h + t * 0.5], [0.06, h + t * 0.56], [0.055, h + t * 0.68], [0.014, h + t * 0.74], [0, h + t]], skin("#E9E6DE", "metal", { gloss: 0.6 }), { n: 7 });

// ── 전망대 ────────────────────────────────────────────────

const HERE = [37.5512, 126.9882]; // 탑의 위도와 경도
const CITIES = [["부산", 35.18, 129.08], ["제주", 33.5, 126.53], ["독도", 37.24, 131.87], ["평양", 39.04, 125.76], ["백두산", 42.01, 128.08], ["도쿄", 35.68, 139.69], ["오사카", 34.69, 135.5], ["삿포로", 43.06, 141.35], ["베이징", 39.9, 116.41], ["상하이", 31.23, 121.47], ["홍콩", 22.32, 114.17], ["타이베이", 25.03, 121.57], ["마닐라", 14.6, 120.98], ["싱가포르", 1.35, 103.82], ["방콕", 13.76, 100.5], ["하노이", 21.03, 105.85], ["뉴델리", 28.61, 77.21], ["울란바토르", 47.89, 106.91], ["블라디보스토크", 43.12, 131.89], ["모스크바", 55.76, 37.62], ["런던", 51.51, -0.13], ["파리", 48.86, 2.35], ["로마", 41.9, 12.5], ["베를린", 52.52, 13.4], ["카이로", 30.04, 31.24], ["케이프타운", -33.92, 18.42], ["시드니", -33.87, 151.21], ["오클랜드", -36.85, 174.76], ["호놀룰루", 21.31, -157.86], ["로스앤젤레스", 34.05, -118.24], ["밴쿠버", 49.28, -123.12], ["시카고", 41.88, -87.63], ["뉴욕", 40.71, -74.01], ["상파울루", -23.55, -46.63], ["자카르타", -6.21, 106.85], ["두바이", 25.2, 55.27], ["괌", 13.44, 144.79], ["앵커리지", 61.22, -149.9]];
// 큰 원을 따라 잰 거리(km)와 처음 나서는 방향(북에서 시계 방향, 라디안)
function toward(lat, lon) { const a = rad(HERE[0]), b = rad(lat), d = rad(lon - HERE[1]), s = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(d / 2) ** 2; return [12742 * Math.asin(Math.sqrt(s)), Math.atan2(Math.sin(d) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d))]; }

const rod = (n, p, q) => n.rod([...p, 0.16], [...q, 0.16], 0.03, chrome, { n: 6, cap: false });
const N = 20, RW = 8.85, HIGH = 3.5;
function deck(n) {
  n.step = 1.2; const ring = arc(RW / Math.cos(rad(9)), -99, 243, N - 1), floor = skin("#3C464D", "marble", { gloss: 0.92, size: 1 }), room = n.room("전망대", ring, { high: HIGH }), [nx, ny] = SITE.n, side = 2 * RW * Math.tan(rad(9)), low = 0.85, top = 2.9, post = skin("#34363A", "metal", { gloss: 0.45 }), sill = skin("#5B5249", "metal", { gloss: 0.35 });
  n.flat(ring, 0, floor); n.flat(ring, HIGH, skin("#4A4D51"), { down: true });
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % N], mid = -90 + i * 18; n.pane(a, b, low, top, { panes: 2, open: 0.85, sky: 0.7 }); n.bar(a, b, 0, HIGH);
    n.put(...on(RW, mid), 0, mid + 90, () => { const w = side / 2; n.box(-w, -0.05, 0, w, 0.2, low, sill, { faces: "N" }); n.box(-w, -0.05, low - 0.04, w, 0.26, low, post, { faces: "NTB" }); n.box(-w, -0.05, top, w, 0.2, HIGH, post, { faces: "NB" }); for (const e of [-1, 1]) n.box(e * w - 0.17, -0.05, low, e * w + 0.17, 0.2, top, post, { faces: "NEW" }); n.box(-0.14, -0.05, low, 0.14, 0.2, top, post, { faces: "NEW" }); n.stop([[-w - 0.05, -0.1], [w + 0.05, -0.1], [w + 0.05, 0.3], [-w - 0.05, 0.3]], 0.9); });
  });
  // 창에 붙은 도시의 이름과 거리: 그 도시가 있는 쪽 창에, 가까운 것부터 위아래로
  const slots = Array.from({ length: N }, () => []); for (const [name, lat, lon] of CITIES) { const [km, way] = toward(lat, lon), dx = Math.sin(way), dy = Math.cos(way), x = dy * nx - dx * ny, y = -(dx * nx + dy * ny), a = (Math.atan2(y, x) * 180) / Math.PI; slots[(((Math.round((a + 90) / 18) % N) + N) % N)].push([name, km, a]); }
  slots.forEach((list, i) => { list.sort((a, b) => a[1] - b[1]); const mid = -90 + i * 18; n.put(...on(RW - 0.02, mid), 0, mid + 90, () => list.slice(0, 5).forEach(([name, km], k) => { const x = k % 2 ? -0.68 : 0.68, h = 2.72 - Math.floor(k / 2) * 0.5; n.sign(x, 0.02, h, 1, 0.21, name, { ink: "#FFFFFF", weight: 800 }); n.sign(x, 0.02, h - 0.18, 1, 0.14, `${Math.round(km).toLocaleString("en-US")} km`, { ink: "#FFFFFF", weight: 700 }); })); });
  // 네 방위
  for (const [w, t] of [["북", 0], ["동", 90], ["남", 180], ["서", 270]]) { const dx = Math.sin(rad(t)), dy = Math.cos(rad(t)), a = (Math.atan2(-(dx * nx + dy * ny), dy * nx - dx * ny) * 180) / Math.PI; n.put(...on(RW - 0.42, a), 0, a + 90, () => { n.box(-0.55, -0.03, HIGH - 0.44, 0.55, 0.03, HIGH - 0.06, navy, { faces: "NSEWTB" }); n.sign(0, 0.035, HIGH - 0.25, 1, 0.3, `${w}  ${{ 북: "NORTH", 동: "EAST", 남: "SOUTH", 서: "WEST" }[w]}`, { ink: "#FFFFFF", weight: 800 }); }); }
  const C = 4; core(n, room, C, HIGH, (i, mid) => (mid ? skin("#23272E", "metal", { gloss: 0.5 }) : skin("#8E9194", "metal", { gloss: 0.5 })));
  // 가운데의 한 단 높은 자리(엘리베이터 앞은 비운다)와 그 위의 흰 원반
  const inner = arc(C, -54, 234, 24), outer = arc(5.3, -54, 234, 24); for (let i = 0; i < 24; i++) { n.sheet([...inner[i], 0.16], [...outer[i], 0.16], [...outer[i + 1], 0.16], [...inner[i + 1], 0.16], floor); n.sheet([...outer[i + 1], 0], [...outer[i], 0], [...outer[i], 0.16], [...outer[i + 1], 0.16], post); rod(n, outer[i], outer[i + 1]); } n.deck([...outer, ...[...inner].reverse()], 0.16); for (const [q, w, f] of [[inner[0], outer[0], 0], [inner[24], outer[24], 1]]) { const [a, b] = f ? [w, q] : [q, w]; n.sheet([...b, 0], [...a, 0], [...a, 0.16], [...b, 0.16], post); }
  n.lathe(0, CY, [[3.95, HIGH - 0.36], [5.75, HIGH - 0.36], [5.9, HIGH - 0.28], [5.9, HIGH]], skin("#C9CCCD"), { n: 40 });
  n.put(0, CY - C - 0.01, 0, 180, () => { n.sign(0, 0.02, 2.82, 1.7, 0.3, "내려가는 곳", { ink: "#F2F5F8", weight: 800 }); front(n, -1, 1, 2.55, 2.59, 0.012, glow); });
  // 가운데 벽: 사진과 화면, 뒤쪽의 작은 기념품 가게
  const roll = dice(5); for (let k = 1; k < 12; k++) { const a = -90 + k * 30; n.put(...on(C + 0.02, a), 0, a - 90, () => {
    if (k >= 5 && k <= 7) { n.box(-1, 0, 0, 1, 0.4, 0.95, wood, { faces: "NEWT", stop: true }); n.box(-1, 0, 0.95, 1, 0.04, 2.5, skin("#54453A", "grain"), { faces: "N" }); for (let j = 0; j < 3; j++) { n.box(-0.95, 0, 1.3 + j * 0.42, 0.95, 0.28, 1.33 + j * 0.42, wood, { faces: "NTB" }); for (let i = 0; i < 6; i++) tiny(n, -0.8 + i * 0.32, 0.15, 1.33 + j * 0.42, 0.2 + roll() * 0.14); } n.box(-1, 0, 2.6, 1, 0.45, 2.92, skin("#B5342F"), { faces: "NEWB" }); if (k === 6) n.sign(0, 0.47, 2.76, 1.6, 0.25, "기념품", { ink: "#FFFFFF", weight: 800 }); }
    else { n.box(-0.86, 0, 1, 0.86, 0.05, 2.3, black, { faces: "NEWTB" }); front(n, -0.8, 0.8, 1.06, 2.24, 0.055, skin(["#3C6FA8", "#B8743C", "#3F7F6A", "#7A4F92"][k % 4], "art", { emit: 0.35, seed: k / 12 })); if (k === 1 || k === 11) n.sign(0, 0.03, 2.62, 1.5, 0.24, k === 1 ? "서울의 산" : "서울의 밤", { ink: "#33373D", weight: 700 }); }
  }); }
  // 망원경
  for (const a of [-63, -27, 27, 63, 117, 153, 207, 243]) n.put(...on(RW - 1.15, a), 0, a - 90, () => { n.lathe(0, 0, [[0.19, 0], [0.17, 0.05], [0.05, 0.09], [0.045, 1.14]], skin("#6D7278", "metal", { gloss: 0.5 }), { n: 10 }); n.box(-0.12, -0.2, 1.14, 0.12, 0.2, 1.4, steel, { faces: "NSEWTB" }); for (const e of [-0.06, 0.06]) { n.rod([e, 0.18, 1.28], [e, 0.42, 1.3], 0.045, black, { n: 7 }); n.rod([e, -0.2, 1.28], [e, -0.27, 1.28], 0.03, black, { n: 6 }); } n.stop([[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]], 1.4); });
  // 천장의 빛 고리와 등
  const p = arc(7.3, 0, 360, 36), q = arc(7.38, 0, 360, 36), u = arc(5.5, 0, 360, 36), v = arc(5.56, 0, 360, 36); for (let i = 0; i < 36; i++) { n.sheet([...p[i], HIGH - 0.02], [...p[i + 1], HIGH - 0.02], [...q[i + 1], HIGH - 0.02], [...q[i], HIGH - 0.02], glow); n.sheet([...u[i], HIGH - 0.375], [...u[i + 1], HIGH - 0.375], [...v[i + 1], HIGH - 0.375], [...v[i], HIGH - 0.375], skin("#7FB4FF", "plain", { emit: 1 })); }
  for (let k = 0; k < 10; k++) n.lamp(...on(6.9, k * 36), HIGH - 0.04, { wide: 0.3, deep: 0.3, power: 5, warm: 0.35, show: false });
  return n;
}
