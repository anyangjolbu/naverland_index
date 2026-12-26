// 브랜드 차의 그림: scripts/build_brands.py 와 scripts/sculpt_cars.py 가 구운 작은 파일을 그 차가 처음 나올 때 받아 편다.
// 차마다 셰이더를 따로 굳히면 새 차가 나올 때마다 화면이 끊기므로, 브랜드 차는 모두 한 셰이더를 나눠 쓰고 차마다 다른 것(칠, 크기, 바퀴, 문 자리)만 값으로 넘긴다.
import { BufferAttribute, BufferGeometry, Color, MeshLambertMaterial, Vector2, Vector3, Vector4 } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261227bangbae3";
import { CARS, DOORS, FRAG_LIGHT, PRELUDE, SCARS, TRIM_IN, VERTEX_BODY, VERTEX_HEAD, headFor, lowSeat } from "./tour-car.js?v=20261227bangbae3";

const STEP = 4000; // 자리의 한 칸은 1/4000 m

export async function openBrand(file) {
  const answer = await fetch(new URL(`./tour/cars/${file}.bin?v=20261227bangbae3`, import.meta.url));
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  const raw = await answer.arrayBuffer(), long = new DataView(raw).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, long))), base = 4 + long;
  const KIND = { pos: Int16Array, norm: Int8Array, part: Uint8Array, tone: Uint8Array, idx: Uint16Array };
  return head.lods.map((lod) => Object.fromEntries(Object.entries(lod).map(([k, [at, n]]) => [k, new KIND[k](raw.slice(base + at, base + at + n * KIND[k].BYTES_PER_ELEMENT))])));
}

export function brandGeometry({ pos, norm, part, tone, idx }) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 4));
  g.setAttribute("normal", new BufferAttribute(norm, 4, true));
  g.setAttribute("aKit", new BufferAttribute(part, 4));
  g.setAttribute("aTone", new BufferAttribute(tone, 4, true));
  g.setIndex(new BufferAttribute(idx, 1));
  return g;
}

// 그림자를 드리울 몸. 그림자의 셰이더는 다른 차와 함께 쓰므로 자리를 미터로 편다
export function brandShade({ pos, idx }) {
  const g = new BufferGeometry(), n = pos.length / 4, at = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) at[i * 3 + k] = pos[i * 4 + k] / STEP;
  g.setAttribute("position", new BufferAttribute(at, 3));
  g.setIndex(new BufferAttribute(idx, 1));
  return g;
}

// side(왼쪽 1, 오른쪽 -1) 앞문의 문짝: 몸에서 문이 난 자리를 오려 내고 안쪽 면을 덧댄다(tour-car.js의 doorGeometry와 같은 일)
export function brandDoor(kind, { pos, norm, part, tone, idx }, side) {
  const { z: [z0, z1], y: [y0, y1], pillar: [[pz, py], [qz, qy]] } = DOORS[kind], P = [], N = [], K = [], T = [], faces = [];
  const planes = [(v) => v[2] - z0, (v) => z1 - v[2], (v) => v[1] - y0, (v) => y1 - v[1], (v) => v[0] * side - 0.45, (v) => pz + ((qz - pz) * (v[1] - py)) / (qy - py) - v[2]];
  const read = (i) => [pos[i * 4] / STEP, pos[i * 4 + 1] / STEP, pos[i * 4 + 2] / STEP, norm[i * 4], norm[i * 4 + 1], norm[i * 4 + 2], tone[i * 4], tone[i * 4 + 1], tone[i * 4 + 2], tone[i * 4 + 3]];
  const put = (v, kit, flip) => {
    P.push(Math.round((v[0] - (flip ? side * 0.045 : 0)) * STEP), Math.round(v[1] * STEP), Math.round(v[2] * STEP), 0);
    N.push(...[3, 4, 5].map((k) => Math.round(flip ? -v[k] : v[k])), 0);
    K.push(kit, 0, 0, 0);
    T.push(...(flip ? [128, 128, 128, 128] : [6, 7, 8, 9].map((k) => Math.round(v[k]))));
    return P.length / 4 - 1;
  };
  const a0 = z0 * STEP, a1 = z1 * STEP, b0 = y0 * STEP, b1 = y1 * STEP, deep = 0.45 * STEP;
  for (let t = 0; t < idx.length; t += 3) {
    const i = idx[t] * 4, j = idx[t + 1] * 4, k = idx[t + 2] * 4, kit = part[i];
    if (Math.max(pos[i] * side, pos[j] * side, pos[k] * side) < deep || Math.max(pos[i + 2], pos[j + 2], pos[k + 2]) < a0 || Math.min(pos[i + 2], pos[j + 2], pos[k + 2]) > a1 || Math.max(pos[i + 1], pos[j + 1], pos[k + 1]) < b0 || Math.min(pos[i + 1], pos[j + 1], pos[k + 1]) > b1) continue; // 문에서 먼 면은 펴 보지도 않는다
    if (part[idx[t] * 4 + 1]) continue; // 바퀴는 두고 간다
    let poly = [read(idx[t]), read(idx[t + 1]), read(idx[t + 2])];
    if (((poly[0][3] + poly[1][3] + poly[2][3]) / 381) * side < 0.25) continue; // 지붕·보닛처럼 위를 보는 면은 문짝에서 떼지 않는다
    for (const inside of planes) {
      const next = [];
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length], p = inside(a), q = inside(b);
        if (p >= 0) next.push(a);
        if (p >= 0 !== q >= 0) { const m = p / (p - q); next.push(a.map((v, k) => v + (b[k] - v) * m)); }
      });
      poly = next;
      if (poly.length < 3) break;
    }
    if (poly.length < 3) continue;
    const front = poly.map((v) => put(v, kit)), back = kit ? null : poly.map((v) => put(v, 10, true));
    for (let i = 2; i < front.length; i++) { faces.push(front[0], front[i - 1], front[i]); if (back) faces.push(back[0], back[i], back[i - 1]); }
  }
  return brandGeometry({ pos: new Int16Array(P), norm: new Int8Array(N), part: new Uint8Array(K), tone: new Uint8Array(T), idx: new Uint16Array(faces) });
}

// ── 함께 쓰는 셰이더 ────────────────────────────────────────

const PAINTS = 8;
const SAME = /* glsl */ `uniform vec2 uHalf;\n#define HALF uHalf\n`;
const VERTEX = VERTEX_HEAD.replace("attribute vec2 aPart;\nattribute vec3 aWheel;", "attribute vec4 aKit, aTone;\nuniform vec3 uWheels[4];\nvarying vec3 vTone;\nvec2 aPart;\nvec3 aWheel;");
const MOVE = `vec3 spot = position * ${(1 / STEP).toFixed(6)};\ntransformed = spot;\naPart = vec2(aKit.x, aTone.w);\naWheel = aKit.y > .5 ? uWheels[int(aKit.y + .5) - 1] : vec3(0.);\nvTone = aTone.rgb;\n${VERTEX_BODY.replaceAll("position", "spot")}`;

// 부품마다의 빛깔. 칠과 유리와 번호판 말고는 꼭짓점에 적힌 빛깔(vTone)을 그대로 쓴다
const COLOR = /* glsl */ `
vec3 tone = pow(max(vTone, vec3(0.)), vec3(2.2));
if (part == 0 || part == 11) {
  vec3 base = part == 11 ? tone : uPaints[int(min(pick * ${PAINTS}., ${PAINTS - 1}.))];
  float gap = smoothstep(.2, .62, sh), dust = smoothstep(.42, .15, pt.y) * .13;
  col = mix(base * sh, ${"vec3(.137, .125, .107)"} * (.4 + .6 * sh), dust);
  cCoat = .95 * gap * (1. - dust * 1.2); cRough = .1; cTint = base; cMetal = uBare; // 칠하지 않은 강철 차체
} else if (part == 1) {
  col = mix(vec3(.01, .015, .02), cabinHint(pt, vViewLoc, rn, 0), .68);
  cGlass = 1.; cCoat = 1.; cRough = .04;
} else if (part == 2) {
  col = tone * 2.2 * (.6 + .4 * sh);
  float rad = vWheelInfo.z > .01 ? length(vec2(pt.y - vWheelInfo.z, pt.z - vWheelInfo.y)) / vWheelInfo.z : 1.;
  col *= 1. - .24 * aaStroke(rad - .86, .03, 1. / max(vWheelInfo.z, .01));
  cRough = .86;
} else if (part == 3) {
  col = tone * (.25 + .75 * sh);
  cMetal = .92; cCoat = .9 * smoothstep(.25, .8, sh); cRough = .14; cTint = tone;
} else if (part == 4) {
  col = tone * (.35 + .65 * sh);
  cCoat = .22 * smoothstep(.3, .9, sh); cRough = .4;
} else if (part == 5) {
  col = tone * (.5 + .5 * sh);
  cMetal = .95; cCoat = .95 * smoothstep(.2, .7, sh); cRough = .08; cTint = tone;
} else if (part == 6) { // 전조등과 주간등. 빛깔이 밝을수록 환하다
  col = tone * (.6 + .4 * sh);
  cCoat = 1.; cRough = .04;
  cEmit = vec3(1.2, 1.26, 1.36) * tone * tone * (.42 + uNight * 2.5);
} else if (part == 7) { // 미등. 빛깔이 어두운 자리는 불이 들어오지 않는 렌즈다
  float glow = smoothstep(.08, .5, tone.r);
  col = tone * (.55 + .45 * sh);
  cCoat = .95; cRough = .05;
  cEmit = vec3(1.55, .012, .01) * glow * min(.1 + uNight * .85 + brakeOn * .75, 1.5);
} else if (part == 8) {
  col = tone * (.6 + .4 * sh);
  cCoat = .85; cRough = .12;
  cEmit = vec3(3.2, 1.3, .04) * ((pt.x > 0. && leftOn > .5) || (pt.x < 0. && rightOn > .5) ? blink : 0.);
} else if (part == 9) {
  vec3 pe;
  col = drawPlate(clamp(vTone.xy, 0., 1.), 0, uElectric > .5 ? .9 : pick * .85, pe);
  cCoat = .25; cRough = .35; cEmit = pe;
} else if (part == 12) {
  col = tone * (.55 + .45 * sh);
  cCoat = .8; cRough = .18;
} else {
${TRIM_IN}
}
`;

// seat: 운전자의 눈 [왼쪽, 높이, 앞]. 유리 너머로 어른거리는 좌석과 운전대의 자리가 된다
export function brandMaterial(kind, seat) {
  const { size: [long, wide], wheels, paints, bare = 0, electric = false } = CARS[kind], { z, y, pillar: [[pz, py], [qz, qy]] } = DOORS[kind];
  return dress(new MeshLambertMaterial(), "brand", {
    uniforms: {
      uHalf: { value: new Vector2(wide / 2, long / 2) }, uGate: { value: new Vector4(...z, ...y) }, uPillar: { value: new Vector3(pz, py, (qz - pz) / (qy - py)) },
      uWheels: { value: wheels.map(([x, along, r]) => new Vector3(x, along, r)) }, uPaints: { value: Array.from({ length: PAINTS }, (_, i) => new Color(paints[i % paints.length])) },
      uSeat: { value: new Vector2(seat[1] - 0.06, seat[2] - 0.19) }, uBare: { value: bare }, uElectric: { value: +electric }, uLow: { value: +lowSeat(DOORS[kind]) },
    },
    vertexHead: `${SAME}${VERTEX}`,
    vertex: MOVE,
    head: `${SAME}uniform vec4 uGate;\nuniform vec3 uPillar;\nuniform vec3 uPaints[${PAINTS}];\nuniform vec2 uSeat;\nuniform float uBare, uElectric, uLow;\nvarying vec3 vTone;\n#define GATE uGate\n#define PILLAR uPillar\n#define LOW (uLow > .5)\nconst int kind = 0;\n${headFor(0).replace(/float seatY = [^;]+;/, "float seatY = uSeat.x;").replace(/float seatZ = [^;]+;/, "float seatZ = uSeat.y;")}`,
    color: `${PRELUDE}${COLOR}${SCARS}`,
    light: FRAG_LIGHT,
  });
}
