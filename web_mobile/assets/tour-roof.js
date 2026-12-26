// 3D 임장의 옥상: 바닥의 칠, 기와와 판자 지붕, 옥탑방, 물탱크, 태양광 판, 화분, 빨래, 큰 건물의 냉각탑과 헬기장.
// 자료에는 옥상이 없다. 항공 사진에서 본 비율로 섞되 같은 때 지은 동네는 비슷해지게 한다. 아파트와 손으로 지은 건물의 옥상은 여기서 다루지 않는다.
// 같은 집은 멀리서나 가까이에서나 같은 칠이다. 그래서 칠은 집의 luck과 동네만 보고 고른다.
import { tier } from "./tour-tier.js?v=20261226inside10";
import { inside, MADE, paint } from "./tour-world.js?v=20261226inside10";

// 바닥 칠의 이름(tour-facade.js의 PAINTS)과 무게: 오래된 동네, 새 동네
const HOUSE = [["deckJade", 26, 13], ["deckTeal", 13, 7], ["deckMoss", 13, 4], ["deckMint", 6, 5], ["deckSnow", 11, 34], ["deckPearl", 11, 24], ["deckAsh", 11, 9], ["deckDirt", 9, 3], ["deckBrick", 3, 1]];
const SHOP = [["deckJade", 26, 14], ["deckTeal", 9, 6], ["deckMint", 10, 6], ["deckMoss", 8, 3], ["deckSnow", 14, 28], ["deckPearl", 15, 28], ["deckAsh", 14, 12], ["deckDirt", 5, 2]];
const TOWER = [["deckPearl", 5, 8], ["deckSnow", 3, 5], ["deckAsh", 5, 4], ["deckMint", 4, 1], ["deckJade", 3, 1], ["deckLawn", 1, 2]];
const CLASS = [["deckJade", 5, 3], ["deckMint", 3, 2], ["deckPearl", 3, 4], ["deckAsh", 2, 2], ["deckSnow", 1, 3]];
const LISTS = { villa: HOUSE, market: SHOP, arcade: SHOP, office: TOWER, glass: TOWER, mall: TOWER, school: CLASS };
const WET = new Set(["deckJade", "deckTeal", "deckMoss", "deckMint", "deckBrick"]); // 방수칠은 난간벽 안쪽까지 올려 바른다
// 비탈진 지붕: [멀리서 보이는 칠, 가까이에서 덮는 것, 무게]
const TILES = [["deckRust", paint("#664438", MADE.tile), 30], ["deckBrown", paint("#554037", MADE.tile), 26], ["deckNight", paint("#3C3E41", MADE.tile), 28], ["deckBlue", paint("#485C69", MADE.tile), 10], ["deckBrick", paint("#5F342D", MADE.tile), 8]];
const SHEETS = [["deckBlue", paint("#50636F", MADE.sheet), 40], ["deckPearl", paint("#A9ABA8", MADE.sheet), 26], ["deckTeal", paint("#44665B", MADE.sheet), 16], ["deckSnow", paint("#B4B5B0", MADE.sheet), 14], ["deckBrick", paint("#5F4038", MADE.sheet), 8]];

const draw = (list, r, at) => { let left = r * list.reduce((s, row) => s + at(row), 0); for (const row of list) if ((left -= at(row)) <= 0) return row; return list[0]; };
const mix = (a, b, t) => a + (b - a) * t;

// 집을 감싸는 네모: 가운데, 긴 쪽 방향, 길이와 폭, 집이 네모를 채우는 몫
function plot(ring) {
  let best = [1, 0], most = 0;
  ring.forEach(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length], l = Math.hypot(bx - ax, by - ay); if (l > most) { most = l; best = [(bx - ax) / l, (by - ay) / l]; } });
  const [ux, uy] = best, s = ring.map(([x, y]) => x * ux + y * uy), t = ring.map(([x, y]) => y * ux - x * uy), [s0, s1, t0, t1] = [Math.min(...s), Math.max(...s), Math.min(...t), Math.max(...t)], a = (s0 + s1) / 2, b = (t0 + t1) / 2;
  const area = Math.abs(ring.reduce((sum, [x, y], i) => { const [p, q] = ring[(i + 1) % ring.length]; return sum + x * q - p * y; }, 0) / 2), long = s1 - s0, wide = t1 - t0;
  return { x: a * ux - b * uy, y: a * uy + b * ux, dir: [ux, uy], long, wide, full: area / (long * wide || 1), area };
}

// 먼 집의 자료는 1m로 반올림되어 있다(파이썬의 round: 딱 반이면 짝수 쪽). 가까운 집도 같은 숫자로 바꿔 골라야 다가갈 때 지붕이 바뀌지 않는다
export const snap = (v) => { const r = Math.round(v); return Math.abs(v % 1) === 0.5 && r % 2 ? r - 1 : r; };

// 이 집의 옥상. kind: 건물의 무늬, age와 tone: 동네(0~1), luck: 이 집만의 주사위. 돌려주는 값이 없으면 여기서 다루지 않는 건물이다
export function deckOf(kind, { ring, height }, age, tone, luck) {
  const list = LISTS[kind];
  if (!list) return null;
  const pick = luck(), slope = luck(), which = luck(), box = plot(ring), seen = plot(ring.map(([x, y]) => [snap(x), snap(y)])), tall = snap(height), low = tall < 7.6, house = kind === "villa";
  if (house || kind === "market" || kind === "arcade") {
    const tiled = house ? (low ? mix(0.09, 0.24, age) : tall < 11.4 ? 0.07 : 0.05) : 0, sheet = tiled + (house ? (low ? mix(0.03, 0.11, age) : 0.02) : low ? 0.16 : 0.03);
    if (slope < sheet && seen.wide > 4.01 && seen.wide < (slope < tiled ? 15.01 : 22.01) && seen.full > 0.9001 && seen.long * seen.wide - seen.area < 12.01) { // 네모에서 많이 비는 집은 처마가 골목까지 나온다
      const [skin, look] = draw(slope < tiled ? TILES : SHEETS, which, (row) => row[2]);
      return { skin, look, box, steep: slope < tiled ? 0.46 : 0.13, form: slope < tiled ? "hip" : "sheet" };
    }
  }
  const [skin] = draw(list, pick, ([name, old, fresh]) => mix(fresh, old, age) * (WET.has(name) ? 0.55 + 0.9 * tone : 1.45 - 0.9 * tone));
  return { skin, box, wet: WET.has(skin), form: "flat" };
}

// 네모를 덮는 비탈 지붕. 처마는 벽보다 조금 나온다
export function slopes(stuff, { box, look, steep, form }, top) {
  const { x, y, dir: [ux, uy], long, wide } = box, out = form === "hip" ? 0.38 : 0.22, L = long / 2 + out, W = wide / 2 + out, low = top - out * steep + 0.03, high = low + W * steep, cut = form === "hip" ? Math.min(W, L * 0.86) : 0;
  const at = (s, t) => [x + ux * s - uy * t, y + uy * s + ux * t], l = Math.hypot(1, steep), tall = W * l;
  const face = (list, [ns, nt]) => list.map(([s, t, h, u, v]) => { const [px, py] = at(s, t); return stuff.point(px, h, py, ((ux * ns - uy * nt) * steep) / l, 1 / l, ((uy * ns + ux * nt) * steep) / l, u, v, 0, 0, look); });
  for (const f of [-1, 1]) {
    stuff.quad(...face([[L * f, W * f, low, 0, 0], [-L * f, W * f, low, 2 * L, 0], [(cut - L) * f, 0, high, 2 * L - cut, tall], [(L - cut) * f, 0, high, cut, tall]], [0, f]));
    if (cut) stuff.face(...face([[L * f, -W * f, low, 0, 0], [L * f, W * f, low, 2 * W, 0], [(L - cut) * f, 0, high, W, tall]], [f, 0]));
    else { const p = (t, h) => { const [px, py] = at((L - 0.2) * f, t); return stuff.point(px, h, py, ux * f, 0, uy * f, t, h - low, 0, 0, GABLE); }; stuff.face(p(-W * f, low), p(W * f, low), p(0, high)); } // 박공
  }
  stuff.cap([at(-L, -W), at(L, -W), at(L, W), at(-L, W)], low - 0.02, EAVES, true);
  if (cut) for (const [p, q] of [[[cut - L, 0, high], [L - cut, 0, high]], ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [[L * i, W * j, low], [(L - cut) * i, 0, high]])]) { // 마루: 기와보다 옅은 줄
    const l2 = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, a = (-(q[1] - p[1]) / l2) * 0.13, b = ((q[0] - p[0]) / l2) * 0.13, put = ([s, t, h], f) => { const [px, py] = at(s + a * f, t + b * f); return stuff.point(px, h + 0.05, py, 0, 1, 0, 0, 0, 0, 0, RIDGE); };
    if (l2 > 0.4) stuff.quad(put(p, -1), put(q, -1), put(q, 1), put(p, 1));
  }
}

const RIDGE = paint("#8F8A82"), VENT = paint("#777C7E", MADE.sheet), GABLE = paint("#A8A299"), EAVES = paint("#8D877C"), DOOR = ["#4A4F55", "#5E4636", "#6E7276", "#38505C"].map((c) => paint(c)), GLASS = paint("#7F929C", MADE.glass), LIT = paint("#B9A47C", 0.55), DARK = paint("#4B4D4E"), CASE = paint("#D3D2CC"), POLE = paint("#8B9092", MADE.metal);
const TANK = ["#D8B43C", "#4C86B8", "#D8B43C", "#B9BDBE"].map((c, i) => paint(c, i === 3 ? MADE.metal : 0)), PANEL = paint("#121821", MADE.metal), BACK = paint("#A9ADAF"), COVER = ["#5B7280", "#BFC2BE", "#7B9389", "#9FA3A2"].map((c) => paint(c, MADE.sheet));
const POT = ["#8A5A44", "#6B6660", "#9A9488"].map((c) => paint(c)), LEAF = ["#4C6230", "#5F7339", "#3E5630"].map((c) => paint(c)), JAR = paint("#3E2A22"), BENCH = paint("#8A6B4A", MADE.wood), CLOTH = ["#C9CDD0", "#A9B9C9", "#C7A9A2", "#D6CFB8", "#8093A8"].map((c) => paint(c)), WHITE = paint("#D8DAD8"), PAD = paint("#5B7F6C"), LAMP = paint("#FF3524", 1.4);

// 바닥에 세운 실외기. 작은 것은 앞에, 큰 것(system)은 위에 둥근 날개가 있다
export function machine(stuff, x, y, h, [u, v], system = false) {
  const [long, deep, tall] = system ? [1.22, 0.76, 1.6] : [0.9, 0.36, 0.68], n = tier.level < 2 ? 6 : 8, turn = Array.from({ length: n }, (_, k) => [Math.cos((k / n) * 6.2832 + 0.39), Math.sin((k / n) * 6.2832 + 0.39)]);
  stuff.box(x, y, [u, v], long, deep, h, h + tall, CASE);
  if (system) stuff.cap(turn.map(([c, s]) => [x + c * 0.33, y + s * 0.33]), h + tall + 0.015, DARK);
  else { const ids = turn.map(([c, s]) => stuff.point(x + u * (c * 0.27 - 0.1) + v * (deep / 2 + 0.008), h + tall / 2 + s * 0.27, y + v * (c * 0.27 - 0.1) - u * (deep / 2 + 0.008), v, 0, -u, c, s, 0, 0, DARK)); for (let k = 1; k < n - 1; k++) stuff.face(ids[0], ids[k], ids[k + 1]); }
}

// 두 겹으로 보이는 얇은 판
function sheet(stuff, a, b, c, d, n, look) {
  const put = (p, s, u, v) => stuff.point(p[0], p[2] + s * 0.01, p[1], n[0] * s, n[2] * s, n[1] * s, u, v, 0, 0, look), long = Math.hypot(b[0] - a[0], b[1] - a[1]), deep = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
  for (const s of [1, -1]) { const p = [put(a, s, 0, 0), put(b, s, long, 0), put(c, s, long, deep), put(d, s, 0, deep)]; stuff.quad(...(s > 0 ? p : p.reverse())); }
}

// 건물의 네 방향 가운데 남쪽에 가장 가까운 쪽. 태양광 판은 난간과 나란히 놓고 이쪽을 보게 한다
const south = ([u, v]) => [[u, v], [-u, -v], [-v, u], [v, -u]].reduce((a, b) => (b[1] < a[1] ? b : a));

// [fx, fy]쪽으로 기울인 태양광 판 한 줄. (x, y)는 가운데
function solar(stuff, x, y, h, [fx, fy], many, tilt = 0.42) {
  const deep = 1.72, rise = deep * Math.sin(tilt), run = deep * Math.cos(tilt), at = (a, b) => [x - fy * a - fx * b, y + fx * a - fy * b]; // a: 줄을 따라, b: 등 쪽으로
  for (let k = 0; k < many; k++) {
    const l = (k - many / 2) * 1.08, p = (a, b, ph, u, v) => { const [px, py] = at(a, b); return stuff.point(px, ph, py, fx * Math.sin(tilt), Math.cos(tilt), fy * Math.sin(tilt), u, v, 0, 0, PANEL); };
    stuff.quad(p(l, -run / 2, h + 0.35, 0, 0), p(l + 1.03, -run / 2, h + 0.35, 1, 0), p(l + 1.03, run / 2, h + 0.35 + rise, 1, deep), p(l, run / 2, h + 0.35 + rise, 0, deep));
  }
  stuff.wall(at(many * 0.54, run / 2 + 0.02), at(-many * 0.54, run / 2 + 0.02), h, h + 0.35 + rise, BACK);
}

// 큰 건물의 옥탑에 붙는 문과 환기창, 한 단 낮은 옥탑
export function annex(pile, stuff, { ring }, { roof, luck }, { x, y, dir: [u, v], long, deep, tall }, room) {
  const at = (s, t) => [x + u * s - v * t, y + v * s + u * t], f = luck() < 0.5 ? -1 : 1, g = luck() < 0.5 ? -1 : 1, a = 2.6 + luck() * 2, b = deep * (0.55 + luck() * 0.4);
  const panel = (from, to, low, high, look) => stuff.wall(at(from * f, -(deep / 2 + 0.03) * f), at(to * f, -(deep / 2 + 0.03) * f), roof + low, roof + high, look);
  panel(-long * 0.36, -long * 0.36 + 0.95, 0.02, 2.05, DOOR[Math.floor(luck() * 4)]);
  panel(-long * 0.05, long * 0.38, tall * 0.42, tall * 0.8, VENT);
  const s = g * (long / 2 + a / 2 - 0.02), t = ((deep - b) / 2) * f;
  if ([[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([i, j]) => inside(...at(s + i * (a / 2 + 0.4), t + j * (b / 2 + 0.4)), ring))) { pile.block(...at(s, t), [u, v], a, b, roof, roof + tall * 0.6, room); return { x: at(s, t)[0], y: at(s, t)[1], dir: [u, v], long: a, deep: b }; }
  return null;
}

// 낮은 집과 상가의 옥상에 놓인 것. pile: 집의 벽을 모으는 더미, skin(칠, 벽인지): 그 칠을 한 면, plain: 이 집의 벽
export function furnish(pile, stuff, { ring }, { deck, roof, plain, skin }, age, luck, shop) {
  const { x, y, dir, long, wide } = deck.box, [ux, uy] = dir, at = (s, t) => [x + ux * s - uy * t, y + uy * s + ux * t], lean = tier.level < 2, busy = [];
  const fits = (s, t, a, b, gap = 0.25) => busy.every(([p, q, c, d]) => Math.abs(s - p) > (a + c) / 2 + gap || Math.abs(t - q) > (b + d) / 2 + gap) && [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]].every(([i, j]) => inside(...at(s + (i * a) / 2, t + (j * b) / 2), ring));
  const place = (a, b, edge = 0.1, tries = 5) => { // 가장자리에 붙는 자리를 몇 번 찾아 본다
    for (let k = 0; k < tries; k++) {
      const f = luck() < 0.5 ? -1 : 1, g = luck() < 0.5 ? -1 : 1, side = luck() < 0.6, s = f * (long / 2 - a / 2 - edge) * (side ? 1 : luck()), t = g * (wide / 2 - b / 2 - edge) * (side ? 1 : luck() < 0.5 ? 1 : luck());
      if (fits(s, t, a, b)) { busy.push([s, t, a, b]); return [s, t, f, g]; }
    }
    return null;
  };
  if (Math.min(long, wide) < 4.6) return;

  // 옥탑: 계단실이거나, 지붕의 반쯤을 차지하는 옥탑방
  const big = luck() < (shop ? 0.16 : 0.34) && long > 8 && wide > 6.4, a = big ? Math.min(9, long * (0.42 + luck() * 0.18)) : 2.8 + luck() * 0.9, b = big ? Math.min(6.6, wide * (0.5 + luck() * 0.2)) : Math.min(3.1, wide - 1.8), tall = 2.4 + luck() * 0.4, spot = place(a, b, 0.06, 6);
  if (spot) {
    const [s, t, , g] = spot, own = luck(), white = big ? own < 0.5 : own < 0.3, walls = white ? skin(own < 0.2 ? "chalk" : own < 0.36 ? "snow" : "ash", true) : plain, [cx, cy] = at(s, t), lid = luck();
    pile.block(cx, cy, dir, a, b, roof, roof + tall, walls, false, lid < 0.36 ? skin(deck.skin) : lid < 0.66 ? skin("deckSnow") : lid < 0.95 ? skin("deckAsh") : skin("deckBlue"));
    const inner = -g, face = t + inner * (b / 2 + 0.03), opening = (from, to, low, high, look) => { const [p, q] = inner < 0 ? [from, to] : [to, from]; stuff.wall(at(p, face), at(q, face), roof + low, roof + high, look); }; // 지붕 안쪽을 보는 면
    const d = s - a / 2 + 0.5 + luck() * Math.max(0, a - 2);
    opening(d, d + 0.85, 0.05, 2, DOOR[Math.floor(luck() * 4)]);
    if (big) { const w = d + 1.3 + 1.4 < s + a / 2 ? d + 1.3 : d - 1.9 > s - a / 2 ? d - 1.9 : null; if (w !== null) opening(w, w + 1.4, 0.95, 2, luck() < 0.4 ? LIT : GLASS); }
    if (luck() < mix(0.1, 0.27, age)) { // 문 앞에 덧댄 차양
      const reach = 1.5 + luck() * 0.9, wide2 = Math.min(a, 3.4), from = t + inner * (b / 2), mid = from + (inner * reach) / 2;
      if (fits(s, mid + inner * 0.2, wide2, reach - 0.1, 0.05)) {
        const h = roof + tall - 0.12, p = (i, o, z) => [...at(s + (i * wide2) / 2, from + inner * o), z], corners = [p(-1, 0, h), p(1, 0, h), p(1, reach, h - 0.35), p(-1, reach, h - 0.35)];
        sheet(stuff, ...(inner < 0 ? corners.reverse() : corners), [0, 0, 1], COVER[Math.floor(luck() * 4)]);
        for (const i of [-1, 1]) { const [px, py] = p(i * 0.94, reach - 0.08, 0); stuff.rod([px, py, roof], [px, py, h - 0.33], 0.04, 0.04, POLE, 3, 0); }
        busy.push([s, mid, wide2, reach]);
      }
    }
  }
  const shade = luck() < (shop ? 0.06 : mix(0.05, 0.2, age)) && place(long * (0.36 + luck() * 0.14), wide - 1, 0.35, 4); // 옥상의 반쯤을 덮은 판자 지붕. 그 밑의 살림은 보이지 않는다
  if (shade) {
    const [s, t] = shade, a = busy.at(-1)[2], b = wide - 1, h = roof + 2.3 + luck() * 0.3, lift = (i) => h + i * 0.16, p = (i, j) => [...at(s + (i * a) / 2, t + (j * b) / 2), lift(i)];
    sheet(stuff, p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), [0, 0, 1], COVER[Math.floor(luck() * 4)]);
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [px, py] = at(s + i * (a / 2 - 0.12), t + j * (b / 2 - 0.12)); stuff.rod([px, py, roof], [px, py, lift(i) - 0.03], 0.045, 0.045, POLE, 3, 0); }
  }
  if (luck() < mix(0.14, 0.46, age)) { // 물탱크
    const at2 = place(1.5, 1.5, 0.3, 3);
    if (at2) { const [px, py] = at(at2[0], at2[1]), look = TANK[Math.floor(luck() * 4)], r = 0.6 + luck() * 0.16, n = lean ? 6 : 9; stuff.rod([px, py, roof], [px, py, roof + 1.5], r, r, look, n, 0); stuff.rod([px, py, roof + 1.5], [px, py, roof + 1.78], r, 0.22, look, n, 1); }
  }
  if (luck() < (shop ? 0.75 : 0.34)) { // 실외기는 난간 앞에 한 줄로 선다
    const n = 1 + Math.floor(luck() * (shop ? Math.min(5, long / 4) : 2)), system = shop && luck() < 0.5, step = system ? 1.4 : 1.15, at2 = place(n * step, system ? 1 : 0.7, 0.4, 4), f = at2 && at2[1] > 0 ? 1 : -1;
    if (at2) for (let k = 0; k < n; k++) machine(stuff, ...at(at2[0] + (k - (n - 1) / 2) * step, at2[1]), roof, [ux * f, uy * f], system);
  }
  if (!shade && luck() < mix(0.12, 0.06, age) && long > 7) { // 태양광 판
    const f = south(dir), along = Math.abs(f[0] * ux + f[1] * uy) < 0.5, many = Math.max(3, Math.min(6, Math.floor(((along ? long : wide) - 1.6) / 1.08))), rows = (along ? wide : long) > 9 ? 2 : 1, size = [many * 1.1, rows * 2.2], at2 = place(size[along ? 0 : 1], size[along ? 1 : 0], 0.35, 5);
    if (at2) for (let k = 0; k < rows; k++) { const [px, py] = at(at2[0], at2[1]), o = (k - (rows - 1) / 2) * 2.3; solar(stuff, px - f[0] * o, py - f[1] * o, roof, f, many); }
  }
  if (luck() < 0.3) for (let k = 0, n = 1 + Math.floor(luck() * 3); k < n; k++) { // 환기통
    const at2 = place(0.5, 0.5, 0.5, 1);
    if (at2) { const [px, py] = at(at2[0], at2[1]); stuff.rod([px, py, roof], [px, py, roof + 0.7], 0.09, 0.09, POLE, 4, 0); stuff.rod([px, py, roof + 0.62], [px, py, roof + 0.86], 0.2, 0.1, POLE, 5, 1); }
  }
  if (!shop && luck() < mix(0.05, 0.16, age)) { const at2 = place(2.1, 1.5, 0.5, 2); if (at2) stuff.box(...at(at2[0], at2[1]), dir, 2.1, 1.5, roof + 0.3, roof + 0.42, BENCH); } // 평상
  const life = shade ? 1 : luck();
  if (life < mix(0.09, 0.2, age)) for (let k = 0; k < 3; k++) { // 상자 텃밭
    const l = 1.6 + luck() * 1.8, at2 = place(l, 0.6, 0.25, 2);
    if (at2) { stuff.box(...at(at2[0], at2[1]), dir, l, 0.6, roof, roof + 0.36 + luck() * 0.2, POT[Math.floor(luck() * 3)], false, LEAF[Math.floor(luck() * 3)]); if (!lean) for (const e of [-0.3, 0.25]) { const [px, py] = at(at2[0] + l * e, at2[1]); stuff.rod([px, py, roof + 0.3], [px, py, roof + 0.75 + luck() * 0.5], 0.28, 0.12, LEAF[Math.floor(luck() * 3)], 5, 1); } }
  } else if (life < mix(0.13, 0.32, age) && !shop) { // 빨랫줄
    const l = 2.6 + luck() * 1.4, at2 = place(l, 0.7, 0.6, 3);
    if (at2) {
      for (const e of [-0.5, 0.5]) { const [px, py] = at(at2[0] + l * e, at2[1]); stuff.rod([px, py, roof], [px, py, roof + 1.75], 0.03, 0.03, POLE, 3, 0); }
      stuff.rod([...at(at2[0] - l / 2, at2[1]), roof + 1.69], [...at(at2[0] + l / 2, at2[1]), roof + 1.69], 0.012, 0.012, POLE, 3, 0);
      for (let s = -l / 2 + 0.25; s < l / 2 - 0.5;) { const w = 0.4 + luck() * 0.8, h = 0.5 + luck() * 0.7, p = at(at2[0] + s, at2[1]), q = at(at2[0] + Math.min(l / 2 - 0.1, s + w), at2[1]), look = CLOTH[Math.floor(luck() * 5)]; stuff.wall(p, q, roof + 1.68 - h, roof + 1.68, look); stuff.wall(q, p, roof + 1.68 - h, roof + 1.68, look); s += w + 0.12 + luck() * 0.4; }
    }
  } else if (life < mix(0.13, 0.4, age) && !shop && !lean) { // 장독대
    const at2 = place(1.8, 1.1, 0.3, 3);
    if (at2) for (let k = 0; k < 5; k++) { const [px, py] = at(at2[0] - 0.7 + (k % 3) * 0.62, at2[1] - 0.25 + Math.floor(k / 3) * 0.55), r = 0.2 + luck() * 0.09, h = 0.4 + luck() * 0.35; stuff.rod([px, py, roof], [px, py, roof + h], r * 0.85, r, JAR, 6, 1); }
  }
}

// 이 자리(반지름 r)가 옥탑들과 겹치지 않는지
const free = ([x, y], r, blocks) => blocks.every((b) => { const dx = x - b.x, dy = y - b.y; return Math.hypot(Math.max(0, Math.abs(dx * b.dir[0] + dy * b.dir[1]) - b.long / 2), Math.max(0, Math.abs(dy * b.dir[0] - dx * b.dir[1]) - b.deep / 2)) > r; });

// 큰 건물의 옥상: 냉각탑, 줄지은 실외기, 헬기장, 붉은 등
export function plant(stuff, { ring, height }, { deck, roof }, luck, hats, blocks) {
  const { x, y, dir, long, wide } = deck.box, [ux, uy] = dir, at = (s, t) => [x + ux * s - uy * t, y + uy * s + ux * t], clear = (s, t, r) => [0, 1, 2, 3, 4, 5, 6, 7].every((k) => inside(...at(s + Math.cos(k * 0.785) * r, t + Math.sin(k * 0.785) * r), ring)) && free(at(s, t), r, blocks) && taken.every(([p, q, o]) => Math.hypot(p - s, q - t) > r + o), taken = [];
  if (height > 58) for (const { walls: [{ a, b }], high } of hats.slice(0, 1)) for (const [p, q] of [[a, b], [b, a]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], f = p === a ? 1 : -1; stuff.box(p[0] + e[0] * 0.4 - e[1] * 0.4 * f, p[1] + e[1] * 0.4 + e[0] * 0.4 * f, dir, 0.2, 0.2, high, high + 0.4, LAMP); }
  if (height > 66 && Math.min(long, wide) > 21) for (const f of luck() < 0.5 ? [1, -1] : [-1, 1]) { // 헬기장
    const s = f * (long / 2 - 9.5), r = 7.6, h = roof + 1;
    if (!clear(s, 0, r + 0.6) || ![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([i, j]) => inside(...at(s + i * r, j * r), ring))) continue;
    const [cx, cy] = at(s, 0), put = (q, t, look) => stuff.point(...((p) => [p[0], h + 0.03, p[1]])(at(s + q, t)), 0, 1, 0, q, t, 0, 0, look);
    stuff.box(cx, cy, dir, r * 2, r * 2, roof, h, BACK, false, PAD);
    const n = tier.level < 2 ? 14 : 24, rim = Array.from({ length: n + 1 }, (_, k) => { const c = Math.cos((k / n) * Math.PI * 2), d = Math.sin((k / n) * Math.PI * 2); return [put(c * 6.3, d * 6.3, WHITE), put(c * 5.7, d * 5.7, WHITE)]; });
    for (let k = 0; k < n; k++) stuff.quad(rim[k][0], rim[k + 1][0], rim[k + 1][1], rim[k][1]);
    for (const [s0, s1, t0, t1] of [[-1.9, -1.2, -2.6, 2.6], [1.2, 1.9, -2.6, 2.6], [-1.2, 1.2, -0.35, 0.35]]) stuff.quad(put(s0, t0, WHITE), put(s1, t0, WHITE), put(s1, t1, WHITE), put(s0, t1, WHITE));
    taken.push([s, 0, r * 1.42]);
    break;
  }
  const many = Math.min(4, Math.floor((long * wide) / 260)), r = 1.3 + luck() * 0.5; // 냉각탑은 나란히 선다
  if (many && height > 20) for (const f of [-0.27, 0.27, -0.4, 0.4]) {
    const step = r * 2 + 0.7, t = (luck() < 0.5 ? -1 : 1) * (wide / 2 - r - 1.4), s0 = f * long, all = Array.from({ length: many }, (_, k) => s0 + (k - (many - 1) / 2) * step);
    if (!all.every((s) => clear(s, t, r + 0.3))) continue;
    for (const s of all) { const [px, py] = at(s, t); stuff.rod([px, py, roof], [px, py, roof + 2.5], r, r * 0.96, CASE, tier.level < 2 ? 8 : 12, 1); stuff.rod([px, py, roof + 2.5], [px, py, roof + 2.52], r * 0.72, r * 0.7, DARK, 8, 1); taken.push([s, t, r]); }
    break;
  }
  for (let k = 0, left = height > 20 ? 2 : 1; k < 6 && left; k++) { // 시스템 에어컨 실외기가 난간을 따라 줄지어 선다
    const n = 3 + Math.floor(luck() * Math.min(6, long / 6)), g = luck() < 0.5 ? -1 : 1, t = g * (wide / 2 - 1.5), s0 = (luck() - 0.5) * Math.max(0, long - n * 1.4 - 3), all = Array.from({ length: n }, (_, i) => s0 + (i - (n - 1) / 2) * 1.4);
    if (!all.every((s) => clear(s, t, 0.85))) continue;
    for (const s of all) { machine(stuff, ...at(s, t), roof, dir, true); }
    for (const s of all) taken.push([s, t, 0.75]);
    left--;
  }
}

// 학교 옥상에 줄지은 태양광 판
export function classes(stuff, { ring }, { deck, roof }, luck, blocks) {
  if (luck() > 0.45) return;
  const { x, y, dir, long, wide } = deck.box, [fx, fy] = south(dir), along = Math.abs(fx * dir[0] + fy * dir[1]) < 0.5, A = along ? long : wide, B = along ? wide : long, many = Math.min(tier.level < 2 ? 4 : 6, Math.floor((A - 2.4) / 1.08)), w = many * 1.08;
  if (many < 3) return;
  let left = tier.level < 2 ? 20 : 36; // 큰 학교도 이만큼만 단다
  const cols = Math.max(1, Math.floor((A - 1.2) / (w + 1.2))), rows = Math.max(1, Math.floor((B - 1) / 2.7));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = (i - (cols - 1) / 2) * (w + 1.2), b = (j - (rows - 1) / 2) * 2.7, at = (p, q) => [x - fy * p - fx * q, y + fx * p - fy * q], spots = [-1, -0.33, 0.33, 1].flatMap((p) => [-1, 1].map((q) => at(a + (p * w) / 2, b + q * 1.1)));
    if (left > 0 && spots.every((p) => inside(...p, ring) && free(p, 0.6, blocks)) && left--) solar(stuff, ...at(a, b), roof, [fx, fy], many, 0.3);
  }
}
