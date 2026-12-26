// 3D 임장의 차량 내부: 차를 빼앗아 탈 때 열린 문 안으로 보이는 실내와 1인칭 운전석의 대시보드, 계기판, 운전대, 좌석, 문 안쪽 내장재.
// 차의 겉면이 열린 문 자리에서 오려지므로, 실내의 모든 요소는 차체 외곽 안쪽에 맞추어 배치하고 문이 열린 쪽 내장판만 감춘다.
import { Group, Mesh } from "./vendor/three.js?v=188c";
import { gear } from "./tour-arms.js?v=20261227bangbae3";
import { paint, Pile } from "./tour-world.js?v=20261227bangbae3";

const SKIN = paint("#2B2D31", 0.05), SOFT = paint("#1C1D20", 0.03), SEAM = paint("#4E5258", 0.16), TRIM = paint("#9EA3AC", 0.25), RUG = paint("#151619"), ROOF = paint("#8C8982"), MIRROR = paint("#8FA3B4", 0.35);
const SEAT = paint("#302D2A", 0.05), BOLSTER = paint("#1F1E1D", 0.04), SPORT_SEAT = paint("#1E2024", 0.05), SPORT_RED = paint("#521114", 0.07), BUS_SEAT = paint("#254A7C", 0.06), BUS_POLE = paint("#E0B028", 0.14);
const GLASS = paint("#0A0E14", 0.5), GLOW = paint("#7FC4FF", 0.24), RED_GLOW = paint("#FF5B47", 0.22), MARK = paint("#F2F6FA");
const TILT = 0.42, BUS_TILT = 0.72; // 운전대가 누운 각(라디안)

// 앞뒤와 높이로 그린 옆모습 line([앞, 높이])을 왼쪽 a에서 b까지 이은 판들
function strip(pile, line, a, b, look) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [z0, h0] = line[i], [z1, h1] = line[i + 1], l = Math.hypot(z1 - z0, h1 - h0) || 1, nz = -(h1 - h0) / l, nh = (z1 - z0) / l;
    const p = (x, z, h) => pile.point(x, h, -z, 0, nh, -nz, x * 9, (z + h) * 9, 0, 0, look);
    pile.quad(p(a, z0, h0), p(b, z0, h0), p(b, z1, h1), p(a, z1, h1));
    pile.quad(p(a, z1, h1), p(b, z1, h1), p(b, z0, h0), p(a, z0, h0));
  }
}

// 문 안쪽처럼 앞뒤로 선 판. side는 바라보는 쪽(1 왼쪽, -1 오른쪽)
function board(pile, x, side, [z0, z1], [h0, h1], look) {
  const p = (z, h) => pile.point(x, h, -z, side, 0, 0, z * 9, h * 9, 0, 0, look), v = [p(z0, h0), p(z1, h0), p(z1, h1), p(z0, h1)];
  pile.quad(...(side > 0 ? [...v].reverse() : v));
}

const cube = (pile, [x, h, z], [wide, high, deep], look, roof) => pile.box(x, -z, [1, 0], wide, deep, h - high / 2, h + high / 2, look, true, roof);

// 운전대. 가운데가 원점이고 -z가 운전자 쪽이다
function wheel(r, sport) {
  const pile = new Pile(1300), n = 28, at = (k, by = r) => [Math.cos((k / n) * Math.PI * 2) * by, 0, Math.sin((k / n) * Math.PI * 2) * by];
  for (let k = 0; k < n; k++) {
    const top = sport && (k === 6 || k === 7);
    pile.rod(at(k), at(k + 1), 0.015, 0.015, top ? SPORT_RED : k % 7 === 3 ? SEAM : SOFT, 8);
  }
  for (const k of [0, n / 2, n * 0.75]) pile.rod(at(k, r * 0.2), at(k, r * 0.96), 0.02, 0.012, sport ? TRIM : SKIN, 6);
  pile.rod([0, 0.032, 0], [0, -0.022, 0], r * 0.34, r * 0.3, SKIN, 18);
  pile.rod([0, 0.036, 0], [0, 0.03, 0], 0.02, 0.02, sport ? SPORT_RED : TRIM, 12);
  return new Mesh(pile.geometry(), gear());
}

// 좌석 한 개(방석, 옆 볼스터, 등받이). headPile이 주어지면 머리받침을 거기에 넣어 1인칭 운전 시 시야에서 숨길 수 있게 한다
function seat(pile, x, floor, z, { wide = 0.44, sport = false, high = 0.62, headPile = pile } = {}) {
  const main = sport ? SPORT_SEAT : SEAT, edge = sport ? SPORT_RED : BOLSTER, base = floor + 0.14;
  cube(pile, [x, base, z + 0.04], [wide * 0.78, 0.12, 0.46], main);
  for (const s of [1, -1]) cube(pile, [x + s * wide * 0.42, base + 0.035, z + 0.05], [wide * 0.18, 0.15, 0.44], edge);
  // 등받이는 살짝 뒤로 기울여 세운다
  const backH = sport ? Math.min(high, 0.54) : high;
  cube(pile, [x, base + backH * 0.52, z - 0.22], [wide * 0.76, backH, 0.11], main);
  for (const s of [1, -1]) cube(pile, [x + s * wide * 0.42, base + backH * 0.5, z - 0.19], [wide * 0.17, backH * 0.92, 0.14], edge);
  // 머리받침과 쇠기둥
  const hy = base + backH + 0.11;
  for (const s of [1, -1]) headPile.rod([x + s * 0.06, -(z - 0.23), base + backH - 0.02], [x + s * 0.06, -(z - 0.24), hy - 0.05], 0.008, 0.008, TRIM, 6);
  cube(headPile, [x, hy, z - 0.24], [wide * 0.48, 0.14, 0.085], sport ? edge : main);
}

// 닫혀 있을 때만 보이는 앞문 안쪽 내장판. side: 1 왼쪽(+x), -1 오른쪽(-x)
function doorCard(side, w, [z0, z1], floor, sill, sport) {
  const pile = new Pile(320), x = side * w, inX = side * (w - 0.038);
  board(pile, x, -side, [z0, z1], [floor, sill], SKIN);
  strip(pile, [[z0, sill], [z1, sill]], side * (w - 0.05), side * (w + 0.01), SOFT);
  cube(pile, [inX, (floor + sill) * 0.52, (z0 + z1) * 0.5], [0.055, 0.055, (z1 - z0) * 0.62], sport ? SPORT_RED : SEAM);
  cube(pile, [inX - side * 0.01, sill - 0.09, z1 - 0.18], [0.02, 0.026, 0.1], TRIM); // 안쪽 문손잡이
  cube(pile, [inX, floor + 0.11, z1 - 0.2], [0.025, 0.12, 0.16], SOFT); // 하단 스피커 그릴
  const mesh = new Mesh(pile.geometry(), gear());
  mesh.receiveShadow = true;
  return mesh;
}

// 운전석에서만 보이는 것: 실제 자리에 선 앞기둥과, 보닛 밑의 빈속을 가리는 판. 보닛은 위에서 볼 때만 그려지므로, 눈보다 높이 솟은 보닛 자리에는 이 판이 대신 보인다
// line은 옆에서 본 윤곽 [앞뒤, 높이], pillar는 앞기둥의 아래와 위 [앞뒤, 높이], dash는 대시보드 끝 [앞뒤, 높이]
function outlook({ long, wide, tops }, { pillar, low }, [dz, dh], eh, look) {
  const pile = new Pile(900), half = wide / 2, [[z0, h0], [z1, h1]] = pillar;
  const at = (z) => { const i = tops.findIndex((q) => q[0] <= z), [a, p] = tops[Math.max(0, i - 1)], [b, q] = tops[i < 0 ? tops.length - 1 : i]; return a === b ? p : p + ((q - p) * (a - z)) / (a - b); };
  const rise = (h1 + 0.45 - h0) / (h1 - h0), inset = 0.08 + Math.max(0, z0 - z1) * 0.3; // 지붕 너머까지 잇는다. 끝이 보이면 허공에 뜬 막대가 된다
  for (const s of [1, -1]) pile.rod([s * (half - 0.08), -z0 - 0.06, h0 - 0.06], [s * (half - 0.08 - (inset - 0.08) * rise), -(z0 + (z1 - z0) * rise), h1 + 0.45], 0.034, 0.03, SOFT, 8);
  const from = Math.max(dz, z0 + 0.36), to = long / 2 - 0.16;
  if (low) for (const s of [1, -1]) {
    pile.rod([s * (half - 0.12), -z0 + 0.12, h0 + 0.02], [s * (half + 0.02), -z0 + 0.1, h0 + 0.07], 0.016, 0.016, SOFT, 6);
    cube(pile, [s * (half + 0.08), h0 + 0.1, z0 - 0.08], [0.2, 0.11, 0.07], look);
    cube(pile, [s * (half + 0.08), h0 + 0.1, z0 - 0.118], [0.175, 0.088, 0.006], MIRROR);
  }
  if (to - from > 0.25) {
    const rows = [[dz, dh]], n = low ? 10 : 4; // low: 겉몸은 그리지 않고, 흙받이가 양옆으로 솟은 보닛을 여기서 다 그린다
    for (let i = 0; i <= 7; i++) { const z = from + ((to - from) * i) / 7; rows.push([z, low ? Math.min(at(z), eh - 0.1) : Math.min(rows[rows.length - 1][1] + (i ? 0 : 0.2), at(z) - 0.055, eh - 0.1)]); }
    const drop = low ? (k) => (k < 0.72 ? (h0 < 0.9 ? 0.075 : 0.045) * (0.5 + 0.5 * Math.cos((k / 0.72) * Math.PI)) : 1.9 * (k - 0.72) ** 2) : (k) => 0.07 * k * k;
    const p = ([z, h], k) => { const a = Math.abs(k), tilt = (drop(a + 0.02) - drop(Math.max(0, a - 0.02))) / 0.04 / half; return pile.point(k * half * (low ? 0.94 : 0.86), h - drop(a), -z, Math.sign(k) * tilt, 1, 0.12, 0, 0, 0, 0, look); };
    for (let i = 0; i + 1 < rows.length; i++) for (let k = -n; k < n; k++) pile.quad(p(rows[i], k / n), p(rows[i + 1], k / n), p(rows[i + 1], (k + 1) / n), p(rows[i], (k + 1) / n));
  }
  return new Mesh(pile.geometry(), gear());
}

// 차종 하나의 실내. eye: 운전자의 눈 [왼쪽, 높이, 앞], size: 차 크기, door: 앞문 범위
function cabin([ex, eh, ez], { long, wide, tall }, bus, door) {
  const sport = !bus && tall < 1.36, truck = !bus && tall > 2;
  const w = wide / 2 - (sport ? 0.12 : 0.11); // 문 안쪽 하단 반폭 (외피 안쪽)
  const wTop = wide / 2 - (bus ? 0.20 : truck ? 0.20 : sport ? 0.56 : tall < 1.5 ? 0.40 : 0.28); // 지붕 안쪽 반폭 (앞유리보다 항상 안쪽)
  const floor = Math.max(door ? door.y[0] - 0.02 : 0.22, eh - (bus ? 1.45 : sport ? 0.70 : 0.86));
  const sill = Math.min(eh - (sport ? 0.16 : 0.24), door ? door.y[1] - (sport ? 0.24 : 0.35) : eh - 0.25);
  const front = bus ? Math.min(ez + 0.78, long / 2 - 0.12) : Math.min(ez + (sport ? 0.62 : truck ? 0.62 : 0.78), door ? door.z[1] + (sport ? 0.02 : 0.08) : long / 2 - 0.24);
  const back = bus ? ez - 4.4 : truck ? Math.max(ez - 0.44, (door?.z[0] ?? ez - 0.3) - 0.12) : sport ? ez - 0.56 : Math.max(ez - 1.38, -long / 2 + 0.92);
  const top = Math.min(tall - (sport ? 0.14 : 0.16), eh + (bus ? 0.50 : sport ? 0.08 : 0.16));
  const dz = door ? door.z : [ez - 0.35, ez + 0.55];

  const pile = new Pile(3400), headPile = new Pile(520); // headPile: 1인칭에서는 숨길 것(머리받침, 문 너머로만 볼 기둥)

  // 대시보드 앞면·상판·발밑 격벽
  const dashTop = eh - (sport ? 0.20 : 0.27), dashMid = eh - (sport ? 0.31 : 0.43), dashZ = ez + (sport ? 0.48 : 0.56);
  strip(pile, [[dashZ + 0.12, floor], [dashZ + 0.08, dashMid - 0.1], [dashZ, dashMid], [dashZ + 0.02, dashTop - 0.04], [dashZ + 0.1, dashTop], [front, dashTop + 0.015], [front, floor]], -w, w, SKIN);
  strip(pile, [[dashZ + 0.005, dashMid + 0.03], [dashZ + 0.01, dashMid + 0.05]], -w + 0.03, w - 0.03, sport ? SPORT_RED : TRIM); // 대시보드 가로 트림
  // 바닥 카펫과 문턱 금속 발판
  strip(pile, [[back, floor], [front, floor]], -w, w, RUG);
  for (const s of [1, -1]) cube(pile, [s * (w - 0.025), floor + 0.015, (dz[0] + dz[1]) * 0.5], [0.05, 0.024, dz[1] - dz[0] - 0.04], TRIM);
  // 천장(차체 지붕 폭 wTop 안쪽에 맞춤)과 뒷격벽
  const roofFront = Math.min(front - 0.26, ez + (sport ? 0.06 : 0.18));
  strip(pile, [[back + 0.06, top], [roofFront, top]], -wTop, wTop, ROOF);
  strip(pile, [[back, floor], [back, Math.min(sill + 0.08, top - 0.06)]], -w, w, SOFT);
  strip(pile, [[back, Math.min(sill + 0.08, top - 0.06)], [back + 0.06, top]], -wTop, wTop, SOFT);

  // 뒷쪽 좌우 내장 벽(앞문 뒤쪽만 막아 앞문 개구부는 뚫어 둔다) + A/B 필러 기둥(앞유리 안쪽에 단정히 배치)
  const wA = Math.min(w - 0.12, wTop + 0.08);
  for (const s of [1, -1]) {
    if (dz[0] - back > 0.08) {
      board(pile, s * w, -s, [back, dz[0]], [floor, sill], SKIN);
      strip(pile, [[back, sill], [dz[0], sill]], s * (w - 0.05), s * (w + 0.01), SOFT);
    }
    if (front - dz[1] > 0.06) board(pile, s * w, -s, [dz[1], front], [floor, dashTop], SKIN);
    // 문턱 바깥 가장자리를 얇게 감싸 바깥에서 문 아래 틈이 비치지 않게 막는다
    board(pile, s * (w + 0.01), s, [dz[0], dz[1]], [floor - 0.04, floor + 0.04], SOFT);
    headPile.rod([s * wA, -(front - 0.08), dashTop - 0.03], [s * (wTop - 0.02), -(roofFront - 0.04), top - 0.01], 0.022, 0.024, SOFT, 6);
    if (!bus) headPile.rod([s * (w - 0.05), -dz[0], sill], [s * (wTop - 0.02), -(dz[0] - 0.06), top - 0.01], 0.028, 0.026, SOFT, 6);
  }

  // 계기판(속도계/회전계 두 원과 중앙 표시)과 가운데 디스플레이·송풍구
  const hoodZ = dashZ + 0.12;
  cube(pile, [ex, dashTop + 0.03, hoodZ], [0.34, 0.085, 0.14], SOFT);
  cube(pile, [ex, dashTop + 0.025, hoodZ - 0.072], [0.30, 0.064, 0.006], GLASS);
  for (const s of [1, -1]) {
    cube(pile, [ex + s * 0.085, dashTop + 0.024, hoodZ - 0.076], [0.052, 0.044, 0.004], sport ? RED_GLOW : GLOW);
    cube(pile, [ex + s * 0.085, dashTop + 0.024, hoodZ - 0.078], [0.032, 0.026, 0.004], GLASS);
  }
  cube(pile, [ex, dashTop + 0.03, hoodZ - 0.076], [0.04, 0.024, 0.004], MARK);

  // 센터 디스플레이
  const cx = bus ? ex - 0.52 : 0;
  cube(pile, [cx, dashTop - 0.02, dashZ + 0.05], [0.25, 0.135, 0.018], GLASS);
  cube(pile, [cx + 0.062, dashTop - 0.015, dashZ + 0.039], [0.085, 0.068, 0.002], GLOW);
  for (let i = 0; i < 3; i++) cube(pile, [cx - 0.058, dashTop + 0.005 - i * 0.026, dashZ + 0.039], [0.085, 0.007, 0.002], MARK);
  // 송풍구 2개
  for (const s of [1, -1]) cube(pile, [cx + s * 0.07, dashMid + 0.035, dashZ + 0.015], [0.075, 0.028, 0.015], SOFT);
  // 룸미러와 선바이저
  if (!bus) {
    const mirY = Math.min(top - 0.05, eh + (sport ? 0.07 : 0.15)), mirZ = Math.min(front - 0.08, ez + 0.42);
    cube(pile, [0, mirY, mirZ], [0.21, 0.055, 0.024], SOFT);
    cube(pile, [0, mirY, mirZ - 0.013], [0.196, 0.043, 0.004], MIRROR);
    pile.rod([0, -mirZ, mirY + 0.02], [0, -(mirZ - 0.03), top], 0.008, 0.008, SOFT, 6);
  }

  // 운전대 칼럼(대시보드와 핸들 축을 잇는다)과 발밑 페달
  const wy = eh - (bus ? 0.4 : sport ? 0.28 : 0.39), wz = ez + (bus ? 0.42 : sport ? 0.38 : 0.45);
  pile.rod([ex, -(wz + 0.02), wy], [ex, -(dashZ + 0.16), wy + 0.05], 0.034, 0.044, SOFT, 8);
  for (const [px, pw] of [[ex - 0.09, 0.05], [ex + 0.02, 0.07]]) cube(pile, [px, floor + 0.12, dashZ + 0.1], [pw, 0.09, 0.02], TRIM);

  if (!bus) {
    // 센터 콘솔 터널, 팔걸이, 변속 레버
    const conH = sport ? 0.24 : 0.28, conZ = ez + 0.06;
    cube(pile, [0, floor + conH * 0.5, conZ], [sport ? 0.24 : 0.20, conH, Math.min(0.92, front - back - 0.15)], SKIN, SOFT);
    cube(pile, [0, floor + conH + 0.02, ez - 0.16], [sport ? 0.20 : 0.18, 0.055, 0.28], sport ? SPORT_RED : SEAM);
    pile.rod([0, -(ez + 0.24), floor + conH - 0.02], [0, -(ez + 0.22), floor + conH + 0.12], 0.011, 0.022, TRIM, 8);
    // 운전석(+ex)과 조수석(-ex). 열린 문으로 안을 볼 때 두 좌석이 모두 뚜렷하게 보인다
    const seatZ = ez - 0.08, seatW = Math.min(0.45, Math.max(0.36, w - Math.abs(ex) - 0.03 + 0.22));
    seat(pile, ex, floor, seatZ, { wide: seatW, sport, high: Math.min(0.62, top - floor - 0.28), headPile });
    seat(pile, -ex, floor, seatZ, { wide: seatW, sport, high: Math.min(0.62, top - floor - 0.28) });
    // 4도어 승용/SUV/미니밴/경차는 뒷좌석 벤치까지 배치
    if (!sport && !truck && back < ez - 1.05) {
      const rz = back + 0.34, rw = Math.max(0.95, w * 1.68);
      cube(pile, [0, floor + 0.16, rz + 0.14], [rw, 0.15, 0.44], SEAT);
      cube(pile, [0, floor + 0.48, rz - 0.12], [rw, 0.54, 0.12], SEAT);
      for (const s of [1, -1]) cube(pile, [s * ex, floor + 0.80, rz - 0.14], [0.22, 0.14, 0.08], BOLSTER);
    }
  } else {
    // 버스 내부: 앞문 계단, 노란 손잡이 기둥, 카드 단말기, 운전석, 승객 좌석 줄
    cube(pile, [-w + 0.26, floor - 0.22, (dz[0] + dz[1]) * 0.5], [0.46, 0.12, dz[1] - dz[0]], SOFT);
    cube(pile, [-w + 0.26, floor - 0.06, (dz[0] + dz[1]) * 0.5], [0.34, 0.12, dz[1] - dz[0]], RUG);
    pile.rod([-w + 0.35, -(dz[0] + 0.08), floor - 0.25], [-w + 0.35, -(dz[0] + 0.08), top], 0.022, 0.022, BUS_POLE, 8);
    cube(pile, [-w + 0.38, floor + 0.65, dz[0] + 0.08], [0.16, 0.22, 0.12], GLASS); // 교통카드 단말기
    seat(pile, ex, floor, ez - 0.12, { wide: 0.48, high: 0.66, headPile });
    for (let r = 0; r < 4; r++) {
      const rz = ez - 1.05 - r * 0.82;
      if (rz < back + 0.25) break;
      for (const sx of [w - 0.34, -w + 0.34]) {
        cube(pile, [sx, floor + 0.24, rz], [0.46, 0.09, 0.42], BUS_SEAT);
        cube(pile, [sx, floor + 0.56, rz - 0.19], [0.46, 0.56, 0.08], BUS_SEAT);
        pile.rod([sx, -(rz - 0.19), floor + 0.85], [sx, -(rz - 0.19), top], 0.016, 0.016, BUS_POLE, 6);
      }
    }
  }

  const body = new Mesh(pile.geometry(), gear()), headrest = new Mesh(headPile.geometry(), gear()), hoop = wheel(bus ? 0.23 : sport ? 0.165 : 0.18, sport);
  const doorL = doorCard(1, w, dz, floor, sill, sport), doorR = doorCard(-1, w, dz, floor, sill, sport);
  body.receiveShadow = headrest.receiveShadow = hoop.receiveShadow = true;
  hoop.position.set(ex, wy, wz);
  hoop.rotation.order = "XYZ";
  hoop.rotation.x = bus ? BUS_TILT : TILT;
  const all = new Group();
  all.add(body, headrest, hoop, doorL, doorR);
  Object.assign(all, { hoop, headrest, dash: [front, dashTop + 0.015], doorL, doorR, visible: false, matrixAutoUpdate: false });
  return all;
}

export class Cabin {
  // eyes: 차종마다의 눈자리, sizes: 차종마다의 크기, doors: 앞문 자리. 오토바이에는 없다
  constructor(eyes, sizes, bus, doors = [], paints = []) {
    this.paints = paints;
    this.kinds = eyes.map(() => null); // 타는 차의 실내만 그때 짓는다
    this.doors = doors;
    this.group = new Group();
    this.eyes = eyes;
    this.sizes = sizes;
    this.bus = bus;
  }

  // 차 car의 실내를 보인다. 문이 열린 쪽 내장판은 숨겨 바깥에서 안이 트여 보이게 하고, 1인칭에서는 운전석 머리받침을 숨긴다
  show(car, turn = 0, first = false) {
    if (car && !this.kinds[car.kind] && this.sizes[car.kind].wide >= 1) this.group.add(this.kinds[car.kind] = cabin(this.eyes[car.kind], this.sizes[car.kind], car.kind === this.bus, this.doors[car.kind]));
    this.kinds.forEach((c, kind) => {
      if (!c) return;
      c.visible = car?.kind === kind;
      if (!c.visible) return;
      const { ux, uy, nose, lean } = car, cn = Math.cos(nose), sn = Math.sin(nose), cl = Math.cos(lean), sl = Math.sin(lean), ahead = [ux * cn, sn, -uy * cn], left = [-uy, 0, -ux], up = [-ux * sn, cn, uy * sn];
      const l = left.map((v, i) => v * cl + up[i] * sl), u = up.map((v, i) => v * cl - left[i] * sl);
      c.matrix.set(l[0], u[0], ahead[0], car.x, l[1], u[1], ahead[1], car.h, l[2], u[2], ahead[2], -car.y, 0, 0, 0, 1);
      c.matrixWorldNeedsUpdate = true;
      c.hoop.rotation.z = turn;
      c.doorL.visible = !(car.open[0] > 0.02);
      c.doorR.visible = !(car.open[1] > 0.02);
      c.headrest.visible = !first;
      if (first && kind !== this.bus) {
        const { paints } = this.paints[kind], look = paints[Math.floor(car.luck * paints.length) % paints.length];
        if (c.look !== look) { // 처음 앉았거나 칠이 다른 차로 갈아탔을 때만 짓는다
          if (c.hood) { c.remove(c.hood); c.hood.geometry.dispose(); }
          c.add(c.hood = outlook(this.sizes[kind], this.doors[kind], c.dash, this.eyes[kind][1], paint(look, 0.42)));
          c.look = look;
        }
      }
      if (c.hood) c.hood.visible = first;
    });
  }

  // 운전대를 잡은 두 손목의 자리 [왼손, 오른손]: 차를 기준으로 [왼쪽, 높이, 앞]
  grips(kind, turn) {
    const [ex, eh, ez] = this.eyes[kind], bus = kind === this.bus, sport = !bus && this.sizes[kind].tall < 1.36;
    const r = (bus ? 0.23 : sport ? 0.165 : 0.18), tilt = bus ? BUS_TILT : TILT, held = Math.max(-0.5, Math.min(0.5, turn * 0.6));
    const wy = eh - (bus ? 0.4 : sport ? 0.28 : 0.39), wz = ez + (bus ? 0.42 : sport ? 0.38 : 0.45);
    return [1, -1].map((s) => {
      const by = s * 1.35 - held, x = Math.sin(by) * r, up = Math.cos(by) * r;
      return [ex + x, wy + up * Math.cos(tilt), wz + up * Math.sin(tilt)];
    });
  }
}
