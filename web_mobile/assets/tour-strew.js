// 3D 임장의 골목 살림살이를 어디에 놓을지: 전봇대 옆의 의류수거함과 쓰레기, 집 앞의 화분과 자전거, 차를 못 대게 세워 둔 라바콘, 가게 옆의 상자.
// 자료에는 없는 것이라 거리뷰에서 본 만큼만 드문드문 놓는다. 꼴과 움직임은 tour-clutter.js에 있다.
import { dice } from "./tour-mold.js?v=20261226inside17";

export const BIT = { tub: 0, box: 1, pot: 2, cone: 3, stand: 4, clothes: 5, bin: 6, bag: 7, carton: 8, crate: 9, bike: 10 };
const MOST = 220; // 조각 하나에 놓는 수
// 종류마다 [벽을 따라 차지하는 길이, 벽에서 나온 깊이, 키, 무게(클수록 덜 날아간다)]
export const SIZE = [[0.62, 0.62, 0.6, 3], [0.6, 0.42, 0.45, 1.6], [0.4, 0.4, 0.75, 1.2], [0.36, 0.36, 0.72, 0.4], [0.42, 0.42, 1.25, 1], [0.76, 0.66, 1.45, 9], [0.5, 0.56, 0.9, 1.6], [0.5, 0.5, 0.5, 0.6], [0.5, 0.38, 0.36, 0.3], [0.44, 0.34, 0.3, 0.4], [1.75, 0.5, 1.05, 2.6]];

// 일꾼(tour-maker.js)이 차를 세운 다음에 부른다(tour-park.js).
// plans: 건물마다의 외벽(tour-town.js), poles: 전봇대(tour-alley.js), fits·claim: 빈자리인지와 차지했다는 표시, reach: 길에서 바로 보이는 자리인지, high: 바닥의 높이
// 돌려주는 것은 하나에 여섯 수: x, y, 바닥의 높이, 바라보는 쪽, 종류, 주사위
export function strew(around, plans, poles, { fits, claim, reach, high, seed }) {
  const rows = [], luck = dice(seed + 17);
  const put = (x, y, n, kind, l = luck()) => {
    const [long, deep] = SIZE[kind], u = [-n[1], n[0]];
    let floor = null; // 연석에 걸치지 않게 한 가지 바닥 위에만 놓는다: 찻길이거나 보도이거나
    if (!fits(x, y, u, long, deep, (k) => k < 2 && (floor ??= k) === k)) return false;
    claim(x, y, u, long + 0.06, deep + 0.06);
    rows.push([x, y, high(x, y), Math.atan2(n[0], -n[1]) + (luck() - 0.5) * (kind === BIT.bike ? 0.1 : kind > 6 || kind < 5 ? 1.2 : 0.16), kind, l]);
    return true;
  };
  for (const { x, y, n, u } of poles) { // 전봇대 옆: 의류수거함과 쓰레기를 내놓는 자리
    const at = (s, o = 0) => [x + u[0] * s - n[0] * o, y + u[1] * s - n[1] * o], side = luck() < 0.5 ? -1 : 1;
    if (luck() < 0.1) put(...at(side * 0.95), n, BIT.clothes);
    if (luck() < 0.05) put(...at(-side * 0.8), n, BIT.bin);
    if (luck() < 0.26) for (let k = 0, many = 2 + Math.floor(luck() * 5); k < many; k++) put(...at(side * -(0.72 + Math.floor(k / 2) * 0.5), (k % 2) * 0.48 - 0.12), n, k > 2 && luck() < 0.3 ? BIT.carton : BIT.bag);
  }
  around.forEach(({ height, style }, i) => {
    const plan = plans.get(i);
    if (!plan || style === 7 || height > 24 || height < 3) return;
    const home = plan.kit === "villa", shop = plan.foot === "shop";
    if (!home && !shop) return;
    for (const w of plan.walls) {
      if (w.long < 3) continue;
      const n = [w.nx, w.ny], at = (s, o) => [w.a[0] + w.ux * s + w.nx * o, w.a[1] + w.uy * s + w.ny * o];
      if (!reach(...at(w.long / 2, 1.4))) continue;
      const row = (s, kinds) => { for (const kind of kinds) { const long = SIZE[kind][0]; s += long / 2; if (s > w.long - 0.4 || !put(...at(s, 0.1 + SIZE[kind][1] / 2), n, kind)) return; s += long / 2 + 0.05 + luck() * 0.1; } };
      if (shop) { // 가게는 유리문을 비우고 벽의 끝에만
        for (const s of [0.42, w.long - 0.42]) { const r = luck(); if (r < 0.05) put(...at(s, 0.36), n, BIT.pot); else if (r < 0.08) put(...at(s, 0.36), n, luck() < 0.5 ? BIT.crate : BIT.carton); else if (r < 0.095) put(...at(s, 0.4), n, BIT.bin); }
        continue;
      }
      const open = w.foot === "garage", r = open ? 1 : luck(), s = 0.4 + luck() * Math.max(0.1, w.long - 2.6);
      if (r < 0.07) row(s, Array.from({ length: 2 + Math.floor(luck() * 4) }, () => [BIT.tub, BIT.box, BIT.pot, BIT.pot][Math.floor(luck() * 4)])); // 화분은 모여 있다
      else if (r < 0.087) put(...at(s, 0.42), n, BIT.bin);
      else if (r < 0.107) put(...at(s + 0.7, 0.36), n, BIT.bike);
      else if (r < 0.117) row(s, luck() < 0.5 ? [BIT.carton, BIT.carton] : [BIT.crate, BIT.crate]);
      if (luck() < (open ? 0.12 : 0.03)) { const o = 1.3 + luck() * 0.7, kind = luck() < 0.7 ? BIT.cone : BIT.stand, m = w.long / 2; put(...at(m, o), n, kind); if (kind === BIT.cone && luck() < 0.5) put(...at(m + 1.7, o), n, kind); } // 집 앞에 차를 못 대게 세워 둔 것
      if (!open && luck() < 0.045) row(luck() * (w.long - 1.6) + 0.3, Array(1 + Math.floor(luck() * 3)).fill(BIT.bag));
    }
  });
  while (rows.length > MOST) { const last = rows.pop(), k = Math.floor(luck() * (rows.length + 1)); if (k < rows.length) rows[k] = last; } // 너무 많으면 고르게 솎는다
  return rows;
}
