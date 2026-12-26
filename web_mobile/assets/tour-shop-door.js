// 1층 가게로 걸어 들어가기. 거리에서 유리 너머로 보던 바로 그 방(tour-shops.js)에, 문을 드나드는 일과 부딪히는 것(tour-inside.js, tour-indoor.js)을 잇는다.
// 방을 새로 짓지 않는다. 같은 그림과 같은 사람들을 깊이를 당기지 않고 제자리에 한 번 더 그릴 뿐이다.
import { Color, ShaderMaterial, Vector3 } from "./vendor/three.js?v=188c";
import { air, AIR } from "./tour-air.js?v=20261227afar3";

const hold = (v, a, b) => Math.max(a, Math.min(b, v)), drift = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// 일꾼이 지은 방(out)을 문의 가운데가 (0, 0)인 자리로 옮긴다. tour-inside.js의 Space와 tour-indoor.js가 읽는 모양이다
export function indoors({ walk, door: [d0, d1], high, deep }, { wide }) {
  const mid = (d0 + d1) / 2, at = ([x, y]) => [x - mid, y], gate = walk.spots.find((s) => s.name === "gate"), bars = [], solids = [];
  for (const [x0, y0, x1, y1, tall] of walk.boxes) { const ring = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(at); solids.push({ ring, top: 1.5, low: 0 }); if (tall) ring.forEach((a, i) => bars.push([...a, ...ring[(i + 1) % 4], 0, 1.95])); } // 눈높이까지 차는 가구는 벽처럼 카메라도 막는다
  const wall = (a, b) => bars.push([...at(a), ...at(b), 0, high]); wall([-0.1, deep], [-0.1, 0]); wall([wide + 0.1, 0], [wide + 0.1, deep]); wall([wide + 0.1, deep], [-0.1, deep]);
  return {
    mid, gate: { ...gate, x: 0, y: 0 }, bars, solids, decks: [], signs: [], spots: [], links: [], lamps: [],
    rooms: walk.rooms.map((r) => ({ ...r, ring: [[-0.1, 0], [wide + 0.1, 0], [wide + 0.1, deep], [-0.1, deep]].map(at) })),
    mirrors: walk.mirrors.map((m) => ({ ...m, a: at(m.a), b: at(m.b) })),
    leaves: walk.leaves.map((l) => ({ ...l, stop: l.stop.map(at) })), // 경첩은 방의 자리 그대로 둔다. 문짝의 점들이 방의 자리로 적혀 있다
    panes: [{ a: at([0, -0.05]), b: at([wide, -0.05]), low: 0.05, high: 2.6, room: 0, open: 1, panes: 1, sky: 1, bars: 0 }],
  };
}

// 문과 앞면의 유리. 거리에서 보면 tour-shops.js의 overGlass처럼 거리가 비치고, 안에서 보면 방의 빛이 어렴풋이 비친다
export const paneOf = (uniforms) => new ShaderMaterial({
  uniforms: { ...air, uEye: { value: new Vector3() }, ...uniforms }, transparent: true, depthWrite: false, side: 2,
  vertexShader: "varying vec3 vAt, vN; void main() { vec4 p = modelMatrix * vec4(position, 1.); vAt = p.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }",
  fragmentShader: /* glsl */ `
${AIR}
varying vec3 vN; uniform vec3 uEye, uShopSky, uShopLamp;
void main() {
  vec3 v = normalize(vAt - cameraPosition), n = normalize(vN); if (dot(n, v) > 0.) n = -n;
  vec3 r = reflect(v, n), c; float k = pow(1. - clamp(-dot(v, n), 0., 1.), 5.), a;
  if (uEye.z > 0.) { a = .075 + .925 * k; c = mirrored(r, 2.) * mix(vec3(1.), vec3(.80, .92, .92) * 1.45, .45) * (1. - .8 * uNight); }
  else { a = min(.05 + .95 * k, .8); c = (uShopLamp * .3 + uShopSky * .12) * mix(.6, 1.3, smoothstep(-.4, .7, r.y)); }
  gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
});

// 들어온 사람을 만난 가게 사람: 거닐던 이는 앞이 막히면 서고, 서 있는 직원은 이따금 쳐다본다
export function meet(p, me, dt) {
  const dx = me.x - p.x, dy = me.y - p.y, far = Math.hypot(dx, dy), side = Math.atan2(dx, dy) - p.face, turn = Math.atan2(Math.sin(side), Math.cos(side));
  p.held = !!p.path && far < 0.95 && Math.abs(turn) < 1.3;
  const met = STAFF.has(p.act) && far < 3.6 && Math.abs(turn) < 1.5; p.met = met ? (p.met || 0) + dt : 0;
  p.heed = drift(p.heed || 0, met && (p.met < 3.5 || p.met % 11 < 2.4) ? 0.9 : 0, 4, dt); p.gaze = drift(p.gaze || 0, hold(-turn, -1, 1), 6, dt);
}
const STAFF = new Set(["clerk", "till", "order", "barista", "serve", "dispense"]);

// s는 거리에서 보던 가게(tour-shops.js의 Shop). 그 방과 사람을 담은, tour-inside.js의 Space를 돌려준다
export function enter(Space, shops, s) {
  const { tour, shared, people } = shops, { one, out } = s, { mid, ...inner } = indoors(out, one), [ux, uy] = one.way, { me } = tour, tint = new Color();
  const space = new Space({ ...inner, glass: out.walk.glass }, { x: s.door[0], y: s.door[1], h: s.h, turn: Math.atan2(uy, ux) }, {
    kind: "shop", shop: s, id: `shop${one.at.map((v) => v.toFixed(1))}`, door: { at: s.door, n: s.n, h: s.h }, block: { name: one.name || one.label, number: "" }, reach: 2.2,
    name: { spot: one.name || one.label, area: one.name ? one.label : "1층 가게" },
    skins: (u) => [s.mesh.material, paneOf({ uEye: (u.uEye = s.uniforms.uEye), uShopSky: shared.uShopSky, uShopLamp: shared.uShopLamp })],
  });
  s.held = true;
  // 문짝과 유리의 점들은 방의 자리로 적혀 있다
  for (const g of [space.group, space.panesGroup]) g.position.set(one.at[0], s.h, -one.at[1]);
  // 방과 사람과 해는 거리의 장면에 그대로 두고 여기서도 같이 그린다. 등의 수가 같아야 셰이더를 다시 짓지 않는다
  const { sun, fill } = tour.sky;
  space.scene.children.push(s.mesh, people.bodies, sun, fill); space.clear.children.push(sun, fill);
  let seen = true;
  space.scene.onBeforeRender = () => { seen = s.mesh.visible; s.mesh.visible = true; shared.uPass.value = 1; s.uniforms.uShow.value = 1; };
  space.scene.onAfterRender = () => { s.mesh.visible = seen; shared.uPass.value = shops.pass; s.uniforms.uShow.value = s.show; };

  // 주인공에게 드는 빛은 가게 사람에게 드는 것과 같게(PERSON의 light), 눈은 방의 밝기에 조금 익는다
  const [room] = space.rooms; Object.assign(room, { light: [0, 0.82], dark: false }); space.uniforms.uSkyTint.value.setRGB(0, 0, 0); space.uniforms.uGain.value = 1 / 2.4;
  space.shine = (eye) => {
    const [, y] = space.to(me.x, me.y), lamp = shared.uShopLamp.value, sky = shared.uShopSky.value, near = Math.exp(-Math.max(y, 0) * 0.55) * 0.13, on = s.power * s.dim, in_ = space.to(eye.x, eye.y)[1] > -0.3;
    tint.copy(lamp).multiplyScalar(on * 0.62); tint.r += sky.r * near; tint.g += sky.g * near; tint.b += sky.b * near;
    shared.uInGain.value = drift(shared.uInGain.value, in_ ? GAIN(air.uNight.value) : 1, 0.05, 1);
    space.uniforms.uLampTint.value.copy(tint).multiplyScalar(LIKE * shared.uInGain.value);
  };
  // 사람과 부딪히면 비켜 선다
  space.run = (_, dt) => {
    for (const p of s.folk) {
      if (p.seat) continue; const dx = me.x - p.x, dy = me.y - p.y, far = Math.hypot(dx, dy) || 0.01, room = ROOM - 0.28 * hold((p.press || 0) - 0.5, 0, 1); // 좁은 통로에서 계속 밀면 스쳐 지나간다
      p.press = far < room + 0.04 ? Math.min(1.8, (p.press || 0) + dt) : far > 0.7 ? 0 : p.press; if (far > room) continue;
      const k = Math.min(room - far, 0.12) / far; space.footing.move(me, dx * k, dy * k);
    }
  };
  space.greet = (inside) => {
    inside.chime?.();
    if (!inside.told.has("inshop")) { inside.told.add("inshop"); tour.hud.say("가게의 이름과 업종은 실제 자료예요. 안의 모습과 사람은 어림해서 꾸몄어요.", 4600); }
  };
  const drop = space.dispose;
  space.dispose = function () { s.held = false; space.scene.children.length = space.clear.children.length = 0; this.solid_ = { dispose() {} }; drop.call(this); };
  return space;
}
const ROOM = 0.46, LIKE = 2.5, GAIN = (night) => 1.42 - 0.24 * night; // ROOM: 사람과 사람 사이(m), LIKE: 주인공의 재료가 같은 빛에서 같은 밝기로 보이게 하는 배수
