// 3D 임장의 권총과 그것을 쥔 손, 그리고 주먹. 총은 옆모습을 밀어내 모서리를 깎고, 손은 거리 함수에서 떠낸다.
// 총의 축: x는 왼쪽, y는 위, z는 총구 쪽. 원점은 엄지와 검지 사이가 닿는 손잡이 위쪽이다.
import { BufferAttribute, BufferGeometry, Color, Mesh, MeshLambertMaterial } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261225d";
import { HERO } from "./tour-hero.js?v=20261225d";
import { brick, melt, mold, tube } from "./tour-mold.js?v=20261225d";
import { paint, Pile, PILE_FRAGMENT, PILE_HEAD } from "./tour-world.js?v=20261225d";

const { elbow: ELBOW, wrist: WRIST } = HERO.rig;
export const MUZZLE = [0, 0.031, 0.18], PORT = [-0.013, 0.036, 0.08]; // 총구와 탄피가 나오는 곳
export const GRIP = [-0.006, -0.04, -0.078], HOLD = [0.052, -0.072, -0.058]; // 쥔 손과 받친 손의 손목

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], less = (a, b) => a.map((v, i) => v - b[i]);

// 볼록한 면 하나. 바깥이 n 쪽이 되게 감는 방향을 맞춘다
function face(pile, points, n, look) {
  const list = dot(cross(less(points[1], points[0]), less(points[2], points[0])), n) < 0 ? [...points].reverse() : points, v = list.map(([x, y, z]) => pile.point(x, y, -z, n[0], n[1], -n[2], x * 40, (y + z) * 40, 0, 0, look));
  for (let i = 1; i + 1 < v.length; i++) pile.face(v[0], v[i], v[i + 1]);
}

// 옆모습 ring([앞, 위], mm, 시계 반대 방향)을 두께 wide(mm)로 밀어낸다. 모서리는 edge만큼 깎고, at만큼 왼쪽으로 옮긴다
function slab(pile, ring, wide, edge, look, at = 0) {
  const n = ring.length, m = (z, y, x) => [(at + x) / 1000, y / 1000, z / 1000], half = wide / 2;
  const sides = ring.map((p, i) => { const q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; }); // 바깥쪽 [앞, 위]
  const inner = ring.map(([z, y], i) => { const a = sides[(i + n - 1) % n], b = sides[i], k = edge / (1 + a[0] * b[0] + a[1] * b[1]); return [z - (a[0] + b[0]) * k, y - (a[1] + b[1]) * k]; });
  for (const s of [1, -1]) face(pile, inner.map(([z, y]) => m(z, y, half * s)), [s, 0, 0], look);
  ring.forEach((p, i) => {
    const j = (i + 1) % n, q = ring[j], [oz, oy] = sides[i], rim = half - edge;
    face(pile, [m(...p, rim), m(...q, rim), m(...q, -rim), m(...p, -rim)], [0, oy, oz], look);
    for (const s of [1, -1]) face(pile, [m(...p, rim * s), m(...q, rim * s), m(...inner[j], half * s), m(...inner[i], half * s)], [s * 0.707, oy * 0.707, oz * 0.707], look);
  });
}

// 쇠와 플라스틱: 색의 네 번째 값은 하늘이 비치는 정도다
const GUN = {
  vertexHead: PILE_HEAD, vertex: "vWall = aWall; vLook = aLook; vFace = mat3(modelMatrix) * normal;", head: PILE_FRAGMENT,
  color: "diffuseColor.rgb = vLook.rgb * mix(.86, 1.1, texture2D(uNoise, vWall.xy).a);",
  light: `if (vLook.a > 0.) { vec3 v = normalize(vAt - cameraPosition), m = normalize(vFace), r = reflect(v, m); float f = vLook.a * (.35 + .65 * pow(1. - abs(dot(v, m)), 3.));
    outgoingLight = mix(outgoingLight, skyColor(normalize(vec3(r.x, abs(r.y) + .04, r.z))) * mix(vec3(1.), vLook.rgb * 1.6, .6), f * .75) + uSunColor * pow(max(dot(r, uSun), 0.), 60.) * vLook.a * .16; }`,
};

// 몸통과, 쏠 때 뒤로 밀리는 위쪽(slide)
export function pistol() {
  const body = new Pile(900), top = new Pile(700), steel = paint("#A4A8AE", 0.6), dark = paint("#4B4E53", 0.45), black = paint("#1C1D20", 0.1), rough = paint("#26272A", 0.04), bore = paint("#050505"), white = paint("#E8E6E0");
  slab(top, [[-13, 15], [174, 15], [176, 18], [176, 38], [171, 43], [-9, 43], [-13, 39]], 25.5, 2.6, steel);
  for (let i = 0; i < 6; i++) slab(top, [[-7 + i * 5, 18], [-4.8 + i * 5, 18], [-3.8 + i * 5, 38], [-6 + i * 5, 38]], 26.3, 0.4, dark);
  slab(top, [[64, 27], [101, 27], [101, 43.4], [64, 43.4]], 10, 0.4, dark, -8.3); // 탄피가 나오는 구멍
  slab(top, [[163, 43], [170, 43], [169, 47.6], [164, 47.6]], 3.6, 0.4, black);
  for (const x of [-6.4, 6.4]) slab(top, [[-7, 43], [1, 43], [1, 48.4], [-5, 48.4]], 6, 0.5, black, x);
  slab(top, [[-7.6, 44.6], [-6.9, 44.6], [-6.9, 46.6], [-7.6, 46.6]], 14, 0.1, white);
  body.rod([0, -0.15, 0.031], [0, -0.1785, 0.031], 0.0072, 0.0072, dark, 14);
  body.rod([0, -0.1784, 0.031], [0, -0.1788, 0.031], 0.0048, 0.0048, bore, 12);
  slab(body, [[-16, 0], [90, 0], [150, 1], [166, 6], [166, 15], [-15, 15]], 25.6, 2, black);
  slab(body, [[-37, -97], [15, -97], [35, -34], [43, 1], [-15, 1], [-18, -20], [-30, -62]], 29, 6, rough);
  for (let i = 0; i < 7; i++) slab(body, [[-26 + i * 2.6, -78 + i * 9], [16 + i * 2.6, -78 + i * 9], [16.7 + i * 2.6, -75.6 + i * 9], [-25.3 + i * 2.6, -75.6 + i * 9]], 29.8, 0.4, black);
  slab(body, [[-40, -105], [16, -105], [16.5, -97], [-38, -97]], 30.5, 2, black);
  slab(body, [[36, -34], [82, -32], [84, -27.6], [38, -28.8]], 11, 1.4, black);
  slab(body, [[82, -32], [94, -2], [88, 0], [79.5, -26]], 11, 1.4, black);
  slab(body, [[56, 0], [54.6, -12], [51.4, -22], [55.6, -23], [59.6, -12], [62, 0]].reverse(), 7, 1, dark);
  slab(body, [[28, 8.6], [60, 8.6], [60, 12], [28, 12]], 2.4, 0.6, dark, 13.4);
  slab(body, [[43, -9], [51, -9], [51, -2], [43, -2]], 2.4, 0.8, dark, 14.4);
  return [body, top].map((pile) => { const mesh = new Mesh(pile.geometry(), dress(new MeshLambertMaterial(), "gun", GUN)); mesh.receiveShadow = true; return mesh; });
}

const round = (k, ...fields) => (x, y, z) => fields.reduce((d, f) => (d === null ? f(x, y, z) : melt(d, f(x, y, z), k)), null);
const bent = (points, r) => round(0.004, ...points.slice(1).map((b, i) => tube(...points[i], ...b, r, r * 0.96))); // 마디로 이은 손가락

// 손잡이를 쥐고 검지를 방아쇠에 건 오른손
function gripHand() {
  const back = (y) => ((y + 0.02) * 0.375) / 0.927; // 손잡이가 뒤로 기운 만큼
  const palm = round(0.02, tube(...GRIP, -0.02, -0.05, -0.03, 0.026, 0.024), tube(-0.022, -0.028, -0.03, -0.026, -0.03, 0.006, 0.02, 0.014), tube(-0.021, -0.062, -0.044, -0.026, -0.064, -0.012, 0.021, 0.014), tube(0, -0.014, -0.042, 0.012, -0.006, -0.02, 0.0165, 0.013));
  const fingers = [-0.041, -0.06, -0.078].map((y, i) => { const z = back(y); return bent([[-0.029, y, 0.008 + z], [-0.0215, y - 0.001, 0.045 + z], [-0.004, y - 0.002, 0.058 + z], [0.016, y - 0.002, 0.043 + z], [0.0225, y - 0.001, 0.018 + z]], 0.0094 - i * 0.0005); });
  const index = bent([[-0.028, -0.02, 0.012], [-0.0225, -0.0135, 0.048], [-0.012, -0.0125, 0.063], [0.002, -0.0135, 0.061]], 0.0086), thumb = bent([[0.008, -0.009, -0.03], [0.021, -0.001, 0.004], [0.0215, 0.005, 0.038]], 0.0098);
  return mold(round(0.0055, palm, index, thumb, ...fingers), [-0.06, -0.105, -0.115], [0.05, 0.03, 0.09], 0.0046);
}

// 쥔 손을 왼쪽 앞에서 감싸 받치는 왼손
function holdHand() {
  const palm = round(0.02, tube(...HOLD, 0.041, -0.056, 0, 0.026, 0.021), tube(0.04, -0.044, -0.012, 0.036, -0.04, 0.022, 0.018, 0.014), tube(0.042, -0.068, -0.02, 0.036, -0.072, 0.014, 0.018, 0.013));
  const fingers = [-0.041, -0.058, -0.075, -0.09].map((y, i) => { const z = -0.011 - i * 0.007; return bent([[0.034, y, 0.03 + z], [0.022, y, 0.066 + z], [-0.004, y - 0.001, 0.08 + z], [-0.03, y - 0.002, 0.064 + z], [-0.041, y - 0.002, 0.034 + z]], 0.0094 - i * 0.0004); });
  const thumb = bent([[0.036, -0.03, -0.012], [0.0285, -0.012, 0.022], [0.0265, -0.006, 0.056]], 0.0096);
  return mold(round(0.0055, palm, thumb, ...fingers), [-0.062, -0.115, -0.1], [0.09, 0.02, 0.1], 0.0048);
}

// 꽉 쥔 왼주먹. 몸을 떠낸 그대로의 자리에 있어 아래팔의 뼈를 따라 움직인다
function fist() {
  const u = less(WRIST, ELBOW).map((v) => v / Math.hypot(...less(WRIST, ELBOW))), side = [0, 0, 1].map((v, i) => v - u[i] * u[2]), l = Math.hypot(...side), b = side.map((v) => v / l), c = cross(b, u); // 앞, 엄지 쪽, 손등 쪽
  const at = (p, q, r) => WRIST.map((v, i) => v + u[i] * p + b[i] * q + c[i] * r), line = (points, r) => bent(points.map((p) => at(...p)), r), out = (x, y, z) => { const d = [x - WRIST[0], y - WRIST[1], z - WRIST[2]]; return [dot(d, u), dot(d, b), dot(d, c)]; };
  const block = brick(0.054, 0.001, 0.001, 0.034, 0.041, 0.0165, 0.013), palm = (x, y, z) => block(...out(x, y, z)), wrist = tube(...at(-0.035, 0, 0), ...at(0.03, 0, 0), 0.029, 0.029, 1, 1);
  const fingers = [0.03, 0.0105, -0.0095, -0.028].map((q, i) => line([[0.084 - i * 0.003, q, 0.006], [0.091 - i * 0.004, q, -0.032], [0.063 - i * 0.002, q, -0.041], [0.054, q, -0.022]], 0.0102 - i * 0.0005)), thumb = line([[0.028, 0.034, -0.008], [0.062, 0.044, -0.026], [0.079, 0.014, -0.05]], 0.0112);
  const low = at(0.03, 0, -0.01).map((v) => v - 0.1), high = low.map((v) => v + 0.2);
  return mold(round(0.006, round(0.016, palm, wrist), thumb, ...fingers), low, high, 0.0048);
}

const SKIN = { color: "diffuseColor.rgb *= mix(.9, 1.06, texture2D(uNoise, vAt.xy * 3. + vAt.z).r);", light: "{ vec3 v = normalize(cameraPosition - vAt); outgoingLight += diffuseColor.rgb * uHorizon * pow(1. - max(dot(normalize((vec4(normal, 0.) * viewMatrix).xyz), v), 0.), 3.) * .4; }" };

// 쥔 손, 받친 손, 왼주먹, 오른주먹
export function hands() {
  const material = dress(new MeshLambertMaterial({ color: new Color("#C8987A") }), "hands", SKIN), left = fist();
  const right = { at: left.at.map((v, i) => (i % 3 ? v : -v)), normal: left.normal.map((v, i) => (i % 3 ? v : -v)), index: left.index.map((_, i, all) => all[i - (i % 3) + 2 - (i % 3)]) };
  return [gripHand(), holdHand(), left, right].map(({ at, normal, index }) => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
    g.setIndex(index);
    const mesh = new Mesh(g, material);
    mesh.receiveShadow = true;
    return mesh;
  });
}
