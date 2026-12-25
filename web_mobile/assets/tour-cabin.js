// 3D 임장의 운전석: 1인칭으로 몰 때 눈앞에 보이는 대시보드, 계기판, 운전대, 문 안쪽과 옆자리.
// 차의 겉은 안쪽 면을 그리지 않으므로, 이것이 없으면 바닥이 뚫려 길이 보인다. 자리는 모두 운전자의 눈을 기준으로 잡아 차종마다 저절로 맞는다.
import { Group, Mesh } from "./vendor/three.js?v=188c";
import { gear } from "./tour-arms.js?v=20261225yard";
import { paint, Pile } from "./tour-world.js?v=20261225yard";

const SKIN = paint("#2B2D31", 0.05), SOFT = paint("#1D1E21", 0.02), SEAM = paint("#45484D", 0.12), RUG = paint("#141517"), ROOF = paint("#8A8780"), SEAT = paint("#33302D", 0.04), GLASS = paint("#0A0E14", 0.5), GLOW = paint("#7FC4FF", 0.2), MARK = paint("#F2F6FA");
const TILT = 0.42, BUS_TILT = 0.95; // 운전대가 누운 각(라디안)

// 앞뒤와 높이로 그린 옆모습 line([앞, 높이], 운전자 쪽에서 앞으로)을 왼쪽 a에서 b까지 이은 판들
function strip(pile, line, a, b, look) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [z0, h0] = line[i], [z1, h1] = line[i + 1], l = Math.hypot(z1 - z0, h1 - h0) || 1, nz = -(h1 - h0) / l, nh = (z1 - z0) / l, p = (x, z, h) => pile.point(x, h, -z, 0, nh, -nz, x * 9, (z + h) * 9, 0, 0, look);
    pile.quad(p(a, z0, h0), p(b, z0, h0), p(b, z1, h1), p(a, z1, h1));
    pile.quad(p(a, z1, h1), p(b, z1, h1), p(b, z0, h0), p(a, z0, h0)); // 어느 쪽에서 보아도 막혀 있게
  }
}

// 문 안쪽처럼 앞뒤로 선 판. side는 바라보는 쪽(1 왼쪽, -1 오른쪽)
function board(pile, x, side, [z0, z1], [h0, h1], look) {
  const p = (z, h) => pile.point(x, h, -z, side, 0, 0, z * 9, h * 9, 0, 0, look), v = [p(z0, h0), p(z1, h0), p(z1, h1), p(z0, h1)];
  pile.quad(...(side > 0 ? [...v].reverse() : v));
}

const cube = (pile, [x, h, z], [wide, high, deep], look, roof) => pile.box(x, -z, [1, 0], wide, deep, h - high / 2, h + high / 2, look, true, roof);

// 운전대. 가운데가 원점이고 -z가 운전자 쪽이다
function wheel(r) {
  const pile = new Pile(1200), n = 28, at = (k, by = r) => [Math.cos((k / n) * Math.PI * 2) * by, 0, Math.sin((k / n) * Math.PI * 2) * by];
  for (let k = 0; k < n; k++) pile.rod(at(k), at(k + 1), 0.0145, 0.0145, k % 7 === 3 ? SEAM : SOFT, 8);
  for (const k of [0, n / 2, n * 0.75]) pile.rod(at(k, r * 0.2), at(k, r * 0.97), 0.02, 0.012, SKIN, 6);
  pile.rod([0, 0.03, 0], [0, -0.02, 0], r * 0.34, r * 0.3, SKIN, 18);
  pile.rod([0, 0.034, 0], [0, 0.029, 0], 0.018, 0.018, SEAM, 12);
  return new Mesh(pile.geometry(), gear());
}

// 차종 하나의 운전석. eye: 운전자의 눈 [왼쪽, 높이, 앞], 나머지는 차의 크기
function cabin([ex, eh, ez], { long, wide, tall }, bus) {
  const pile = new Pile(2400), w = wide / 2 - 0.09, front = Math.min(ez + 1.22, long / 2 - 0.07), floor = eh - (bus ? 1.45 : 0.92), back = ez - (bus ? 2.6 : tall > 2 ? 0.55 : 1.5), top = Math.min(tall - 0.09, eh + (bus ? 0.72 : 0.34));
  strip(pile, [[ez + 0.72, floor], [ez + 0.68, eh - 0.6], [ez + 0.58, eh - 0.47], [ez + 0.6, eh - 0.35], [ez + 0.68, eh - 0.29], [front, eh - 0.27], [front, floor]], -w, w, SKIN);
  strip(pile, [[ez + 0.585, eh - 0.44], [ez + 0.59, eh - 0.425]], -w, w, SEAM);
  strip(pile, [[back, floor], [ez + 0.75, floor]], -w, w, RUG);
  strip(pile, [[back, top], [ez + Math.min(0.3, top - eh), top]], -w + 0.08, w - 0.08, ROOF);
  strip(pile, [[back, floor], [back - 0.05, top]], -w, w, SOFT);
  for (const s of [1, -1]) { // 문 안쪽, 창턱, 손잡이, 앞 기둥
    board(pile, s * w, -s, [back, front], [floor, eh - 0.25], SKIN);
    strip(pile, [[back, eh - 0.25], [front, eh - 0.25]], s * (w - 0.05), s * (w + 0.05), SOFT);
    cube(pile, [s * (w - 0.04), eh - 0.5, ez + 0.15], [0.07, 0.05, 0.5], SEAM);
    pile.rod([s * w, -front + 0.02, eh - 0.27], [s * (w - 0.1), -(ez + 0.32), top], 0.032, 0.036, SOFT, 6);
  }
  // 계기판과 가운데 화면
  cube(pile, [ex, eh - 0.27, ez + 0.74], [0.36, 0.09, 0.14], SOFT);
  cube(pile, [ex, eh - 0.27, ez + 0.668], [0.31, 0.068, 0.006], GLASS);
  for (const s of [1, -1]) cube(pile, [ex + s * 0.085, eh - 0.272, ez + 0.664], [0.05, 0.004, 0.004], GLOW);
  cube(pile, [ex, eh - 0.262, ez + 0.664], [0.028, 0.02, 0.004], MARK);
  cube(pile, [ex - (bus ? 0.5 : ex), eh - 0.3, ez + 0.62], [0.27, 0.15, 0.018], GLASS);
  cube(pile, [ex - (bus ? 0.5 : ex) + 0.07, eh - 0.29, ez + 0.609], [0.09, 0.07, 0.002], GLOW);
  for (let i = 0; i < 3; i++) cube(pile, [ex - (bus ? 0.5 : ex) - 0.06, eh - 0.265 - i * 0.03, ez + 0.609], [0.09, 0.007, 0.002], MARK);
  cube(pile, [0, eh + 0.17, ez + 0.5], [0.24, 0.065, 0.025], SOFT); // 룸미러
  if (!bus) {
    cube(pile, [0, floor + 0.17, ez + 0.2], [0.2, 0.34, 0.95], SKIN, SOFT);
    pile.rod([0, -(ez + 0.35), floor + 0.33], [0, -(ez + 0.33), floor + 0.46], 0.012, 0.022, SEAM, 8);
    cube(pile, [-ex, floor + 0.17, ez - 0.12], [0.46, 0.22, 0.52], SEAT); // 옆자리
    cube(pile, [-ex, floor + 0.55, ez - 0.4], [0.44, 0.62, 0.13], SEAT);
    cube(pile, [-ex, floor + 0.95, ez - 0.42], [0.24, 0.16, 0.09], SEAT);
  }
  const body = new Mesh(pile.geometry(), gear()), hoop = wheel(bus ? 0.23 : 0.18), all = new Group();
  body.receiveShadow = hoop.receiveShadow = true;
  hoop.position.set(ex, eh - (bus ? 0.44 : 0.39), ez + (bus ? 0.42 : 0.45));
  hoop.rotation.order = "XYZ";
  hoop.rotation.x = bus ? BUS_TILT : TILT;
  all.add(body, hoop);
  Object.assign(all, { hoop, visible: false, matrixAutoUpdate: false });
  return all;
}

export class Cabin {
  // eyes: 차종마다의 눈자리, sizes: 차종마다의 크기. 오토바이에는 없다
  constructor(eyes, sizes, bus) {
    this.kinds = eyes.map((eye, kind) => (sizes[kind].wide < 1 ? null : cabin(eye, sizes[kind], kind === bus)));
    this.group = new Group();
    this.group.add(...this.kinds.filter(Boolean));
    this.eyes = eyes;
    this.bus = bus;
  }

  // 차 car의 운전석을 보인다. 차의 기울기는 겉모습과 같다. turn: 운전대가 돌아간 각(오른쪽이 +)
  show(car, turn = 0) {
    this.kinds.forEach((c, kind) => {
      if (!c) return;
      c.visible = car?.kind === kind;
      if (!c.visible) return;
      const { ux, uy, nose, lean } = car, cn = Math.cos(nose), sn = Math.sin(nose), cl = Math.cos(lean), sl = Math.sin(lean), ahead = [ux * cn, sn, -uy * cn], left = [-uy, 0, -ux], up = [-ux * sn, cn, uy * sn];
      const l = left.map((v, i) => v * cl + up[i] * sl), u = up.map((v, i) => v * cl - left[i] * sl);
      c.matrix.set(l[0], u[0], ahead[0], car.x, l[1], u[1], ahead[1], car.h, l[2], u[2], ahead[2], -car.y, 0, 0, 0, 1);
      c.matrixWorldNeedsUpdate = true;
      c.hoop.rotation.z = turn;
    });
  }

  // 운전대를 잡은 두 손목의 자리 [왼손, 오른손]: 차를 기준으로 [왼쪽, 높이, 앞]
  grips(kind, turn) {
    const [ex, eh, ez] = this.eyes[kind], bus = kind === this.bus, r = (bus ? 0.23 : 0.18) + 0.015, tilt = bus ? BUS_TILT : TILT, held = Math.max(-0.5, Math.min(0.5, turn * 0.6)); // 많이 돌리면 손은 미끄러진다
    return [1, -1].map((s) => {
      const by = s * 1.35 - held, x = Math.sin(by) * r, up = Math.cos(by) * r; // 열 시와 두 시 조금 아래
      return [ex + x, eh - (bus ? 0.44 : 0.39) + up * Math.cos(tilt) + 0.05 * Math.sin(tilt), ez + (bus ? 0.42 : 0.45) + up * Math.sin(tilt) - 0.075];
    });
  }
}
