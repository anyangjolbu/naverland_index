// 3D 임장의 건물 안. 문 앞에 다가서면 안을 짓고, 문을 지나 걸어 들어가고, 엘리베이터로 올라간다. 로딩 화면은 없다.
// 안은 그 건물이 서 있는 바로 그 자리에 놓인다. 그래서 창밖은 진짜 바깥이고 해도 그 시각 그대로 든다.
//   밖에서: 바깥을 다 그린 뒤 문의 네모에만 안을 그린다(스텐실)
//   안에서: 안을 먼저 앞쪽 깊이에 그리고, 창과 문으로 보이는 바깥만 그 뒤에 채운 다음 유리를 덧그린다
// 멀어지면 모두 비운다. 안에 있지 않을 때 드는 메모리는 없다.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, Group, Matrix4, Mesh, PerspectiveCamera, Scene, ShaderMaterial, SRGBColorSpace, Vector3, Vector4 } from "./vendor/three.js?v=188c";
import { air, AIR } from "./tour-air.js?v=20261226inside10";
import { Indoor, within } from "./tour-indoor.js?v=20261226inside10";
import { LAMP, SKY } from "./tour-nook.js?v=20261226inside10";
import { bookOf } from "./tour-plans.js?v=20261226inside10";
import { SITES_IN } from "./tour-in.js?v=20261226inside10";
import { tier } from "./tour-tier.js?v=20261226inside10";

const PANES = 8, PANELS = 6, HERO = 7, REACH = 34, LEAVE = 60; // HERO: 주인공만 따로 그릴 때 쓰는 층
const hold = (v, a, b) => Math.max(a, Math.min(b, v)), drift = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = (t) => t * t * (3 - 2 * t);

// ── 그리는 법 ───────────────────────────────────────────────

const VERTEX = /* glsl */ `
attribute vec4 aLook, aMat, aBake;
varying vec3 vAt, vPos, vN; varying vec2 vUv2; varying vec4 vMat; varying vec3 vBake; flat varying vec3 vSkin; flat varying float vKind, vRoom, vDark;
void main() {
  vPos = position; vN = normal; vUv2 = uv; vMat = aMat; vBake = aBake.xyz; vSkin = pow(aLook.rgb, vec3(2.2)); vKind = floor(aLook.a * 255. + .5);
  float r = floor(aBake.w * 255. + .5); vDark = step(127.5, r); vRoom = r - vDark * 128.;
  vAt = (modelMatrix * vec4(position, 1.)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;
const COMMON = /* glsl */ `
${AIR}
varying vec3 vPos, vN; varying vec2 vUv2; varying vec4 vMat; varying vec3 vBake; flat varying vec3 vSkin; flat varying float vKind, vRoom, vDark;
uniform vec4 uPaneA[${PANES}], uPaneB[${PANES}], uPaneC[${PANES}], uPanel[${PANELS}], uPanelMore[${PANELS}];
uniform vec3 uEye, uRay, uSkyTint, uLampTint, uRoomGlow; uniform float uLamp, uSunny, uGain, uTurn;
vec3 turned(vec3 v) { float c = cos(uTurn), s = sin(uTurn); return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c); }
// 창 i의 유리를 지나는지. blur는 흐려지는 폭(m)
float through(int i, vec3 p, vec3 d, float blur, out float far) {
  vec4 a = uPaneA[i], b = uPaneB[i], c = uPaneC[i]; vec2 run = b.xz - a.xz; float long_ = length(run); run /= long_; vec2 n = vec2(run.y, -run.x); // 안쪽
  float s = dot(d.xz, n); far = dot(a.xz - p.xz, n) / s; if (s > -.004 || far < 0.) return 0.;
  vec3 q = p + d * far; float u = dot(q.xz - a.xz, run), e = blur * (.4 + far) + .004;
  float m = smoothstep(-e, e, u) * smoothstep(-e, e, long_ - u) * smoothstep(-e, e, q.y - a.y) * smoothstep(-e, e, b.y - q.y);
  float w = long_ / c.x, k = abs(fract(u / w + .5) - .5) * w; m *= mix(1., smoothstep(.028 - e, .028 + e, k), step(1.5, c.x) * step(w * .5, u) * step(u, long_ - w * .5)); // 창틀
  if (c.y > 0.) m *= smoothstep(.028 - e, .028 + e, abs(q.y - mix(a.y, b.y, c.y)));
  return m;
}
vec3 outside(vec3 r) { vec3 w = turned(r); return mix(uHorizon * (.34 + .1 * uNight), skyColor(vec3(w.x, max(w.y, .02), w.z)), smoothstep(-.04, .06, w.y)) + uNight * vec3(.05, .04, .03); }`;

const SOLID = /* glsl */ `
${COMMON}
float n2(vec2 p) { return texture2D(uNoise, p).r; }
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vPos), albedo = vSkin, bump = vec3(0.); int kind = int(vKind + .5); float gloss = vMat.x, size = max(vMat.z * 255. / 20., .05), seed = vMat.w, metal = 0., rough = 1. - gloss, emit = vMat.y;
  vec2 q = vUv2, px = max(fwidth(q), vec2(1e-5));
  if (kind == 1) { // 마루: 널마다 빛깔이 조금씩 다르고 이음매가 가늘다
    float row = floor(q.x / size), at = q.y / 1.2 + hash(vec2(row, 3.)), piece = floor(at), h = hash(vec2(row, piece)); vec2 g = vec2(q.x * 1.7 + h * 7., q.y * .11 + h * 3.);
    float grain = n2(g) * .6 + n2(g * vec2(3.1, 1.7)) * .4; albedo *= mix(.84, 1.13, h) * mix(.86, 1.12, grain);
    float gap = min(band(q.x / size, .012, .988, px.x / size), band(at, .0016, .9984, px.y / 1.2)); albedo *= mix(.5, 1., gap); gloss *= mix(.55, 1., gap) * mix(.8, 1.1, grain);
  } else if (kind == 2 || kind == 3) { // 타일과 대리석
    vec2 t = q / size, w = px / size, id = floor(t); float h = hash(id), g = kind == 2 ? .0022 / size : .0011 / size, line = band(t.x, g, 1. - g, w.x) * band(t.y, g, 1. - g, w.y);
    if (kind == 3) { vec2 m = q * .31 + h * 5.; float a = n2(m * .7), b = n2(m * 1.9 + .3), vein = abs(sin(dot(m, vec2(5.1, 3.3)) + a * 9. + b * 2.5)), fine = abs(sin(dot(m, vec2(-4.2, 7.9)) + a * 6. + b * 5.)); albedo *= 1. - .2 * smoothstep(.09, 0., vein) * smoothstep(.3, .7, b) - .1 * smoothstep(.06, 0., fine) * smoothstep(.45, .8, a); albedo *= mix(.94, 1.05, a); }
    else albedo *= mix(.95, 1.05, h) * mix(.96, 1.03, n2(q * 1.1));
    albedo = mix(albedo * .62, albedo, line); gloss *= mix(.2, 1., line);
  } else if (kind == 4) { float fade = 1. - smoothstep(.0008, .004, max(px.x, px.y)); vec2 w = q * 900.; albedo *= mix(1., .82 + .3 * (.5 + .5 * sin(w.x) * sin(w.y)), fade * .7) * mix(.9, 1.07, n2(q * .9)) * mix(.94, 1.05, texture2D(uNoise, q * 9.).a); } // 천
  else if (kind == 5) { vec2 g = q.x > 1e4 ? q : vec2(q.x * 1.3 + seed, q.y * .12); albedo *= mix(.8, 1.14, n2(g) * .6 + n2(g * vec2(4., 2.)) * .4); }
  else if (kind == 6) albedo *= mix(.985, 1.012, texture2D(uNoise, q * 5.).a) * mix(.985, 1.01, n2(q * .3)); // 벽지
  else if (kind == 7) { metal = 1.; albedo *= mix(.93, 1.05, texture2D(uNoise, vec2(q.x * .4, q.y * 14.)).a); }
  else if (kind == 9) albedo *= mix(.78, 1.12, texture2D(uNoise, q * 13.).a) * mix(.92, 1.06, n2(q * 1.7)); // 양탄자
  else if (kind == 11) albedo *= mix(.8, 1.12, n2(q * 2.3)) * mix(.9, 1.06, texture2D(uNoise, q * 6.).a);
  else if (kind == 12) { // 벽에 건 그림: 씨앗마다 다른 추상화
    vec2 p = q * (1.2 + seed) + seed * 9.; float a = n2(p * .22), b = n2(p * .13 + .4), h = seed * 6.28; vec3 one = .5 + .3 * cos(h + vec3(0., 2.1, 4.2)), two = .55 + .25 * cos(h * 2.3 + 1.8 + vec3(0., 1.6, 3.5)); one = mix(vec3(dot(one, vec3(.33))), one, .5); two = mix(vec3(dot(two, vec3(.33))), two, .55);
    albedo = mix(vec3(.82, .79, .72), one * one, smoothstep(.5, .54, a)); albedo = mix(albedo, two * two, smoothstep(.6, .63, b)); albedo = mix(albedo, vec3(.05), smoothstep(.012, .006, abs(a - .47)) * .7); albedo *= mix(.9, 1.05, texture2D(uNoise, q * 7.).a);
  } else if (kind == 13) { albedo = mix(vec3(.006), vSkin, .4); }
  else if (kind == 14) { // 책등
    float col = floor(q.x * 34. + seed * 20.), h = hash(vec2(col, floor(seed * 40.))), k = hash(vec2(col, 7.)); vec3 c = .48 + .3 * cos(h * 6.28 + vec3(0., 2., 4.)); c = mix(vec3(dot(c, vec3(.33))) * mix(.5, 1.5, hash(vec2(col, 11.))), c, .42); albedo = mix(vec3(.72, .68, .6), c * c, step(.35, k)) * mix(.55, 1., band(q.x * 34. + seed * 20., .08, .92, px.x * 34.)); if (abs(N.y) > .5) albedo = vec3(.75, .72, .66);
  } else if (kind == 15) albedo *= mix(.7, 1.3, n2(q * 1.9));
  else if (kind == 16) { if (hash(floor(gl_FragCoord.xy)) > .8) discard; albedo *= .92; }
  else if (kind == 18) { float a = texture2D(uNoise, q * 2.6).a, b = texture2D(uNoise, q * 3.7 + .3).a; albedo = mix(albedo, vec3(.16, .15, .14), smoothstep(.72, .8, a) * .7); albedo = mix(albedo, vec3(.8, .77, .7), smoothstep(.72, .8, b) * .7); vec2 t = q / size, w = px / size; albedo *= mix(.7, 1., band(t.x, .004, .996, w.x) * band(t.y, .004, .996, w.y)); }
  else if (kind == 20) { float s = q.x / size, w = px.x / size; albedo *= mix(.3, 1., band(s, .05, .95, w)) * mix(.88, 1.06, n2(q * 1.3)); } // 나란한 객석: 한 자리마다 틈이 있다
  else if (kind == 19) { float s = q.x * 26., w = px.x * 26.; albedo *= mix(.36, 1.04, band(s, .22, 1., w)); }

  // 빛: 창으로 든 하늘빛, 등, 그 시각의 햇빛
  float sky = vBake.x * vBake.x * ${SKY.toFixed(2)}, lamp = vBake.y * vBake.y * ${LAMP.toFixed(2)}, ao = vBake.z, on = max(uLamp, vDark), far;
  vec3 light = uSkyTint * sky + uLampTint * lamp * on, spec = vec3(0.), R = reflect(-V, N); float NV = max(dot(N, V), 0.), rim = mix(.045, 1., pow(1. - NV, 5.)) * gloss;
  if (kind == 7) rim = .62 * gloss + .1; if (kind == 8) rim = .86;
  float blur = kind == 8 ? 0. : kind == 13 ? .01 : rough * .22 + .012, face = dot(N, uRay);
  vec3 room = light * mix(.75, 1.15, .5 + .5 * R.y); // 창이 비치지 않는 데에는 방의 어스름한 빛이 비친다
  spec = kind == 8 ? room * .62 + uRoomGlow * .3 : room * (kind == 7 ? .8 : .55);
  for (int i = 0; i < ${PANES}; i++) {
    if (uPaneC[i].x < .5) break;
    if (abs(uPaneA[i].w - vRoom) > .5) continue;
    if (uSunny > .01 && face > .01 && uPaneB[i].w > .01) light += uSunColor * (face * through(i, vPos, uRay, .009, far) * uPaneB[i].w * uSunny * mix(.55, 1., ao));
    if (rim > .004) { float m = through(i, vPos, R, blur, far); if (m > .002) spec = mix(spec, outside(R) * 1.05, m * uPaneC[i].z * mix(1., .55, rough)); }
  }
  if (rim > .004 && R.y > .02 && on > .05) for (int i = 0; i < ${PANELS}; i++) { // 천장의 등이 바닥과 상판에 비친다
    vec4 l = uPanel[i], k = uPanelMore[i]; if (k.x < .001 || abs(k.w - vRoom) > .5) continue; float t = (l.y - vPos.y) / R.y; vec2 o = abs(vPos.xz + R.xz * t - l.xz) - k.xy * .5; float e = .01 + blur * (.3 + t); if (t > 0.) spec += uLampTint * on * k.z * smoothstep(e, -e, max(o.x, o.y)) * mix(1., .3, rough);
  }
  if (N.y < -.7) light *= 1.22; // 바닥에서 되비친 빛이 천장을 밝힌다
  vec3 c = albedo * light;
  if (metal > .5) c = albedo * (light * .35 + spec * .9); else if (kind == 8) c = mix(c, vec3(.9, .95, .95) * spec, rim); else c += spec * rim;
  if (emit > .0) c = mix(c, albedo * (light + uLampTint * 2.6 * emit), mix(.12, 1., on));
  c += flashLight() * albedo * .5;
  gl_FragColor = vec4(c * uGain, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(gl_FragCoord.xy) - .5) / 200.;
}`;
// 유리: 낮에는 거의 보이지 않고, 밤에는 방 안이 어렴풋이 비친다
const GLASS = /* glsl */ `
${COMMON}
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vPos); if (dot(N, V) < 0.) N = -N; float NV = max(dot(N, V), 0.), f = .04 + .96 * pow(1. - NV, 5.), on = max(uLamp, vDark);
  vec3 R = reflect(-V, N), room = (uSkyTint * uRoomGlow.x + uLampTint * uRoomGlow.y * on) * mix(.7, 1.3, smoothstep(-.4, .7, R.y)); float streak = smoothstep(.4, .6, texture2D(uNoise, vUv2 * .07).r);
  vec3 c = room * .8 + vSkin * .02; float a = clamp(f * 1.5 + .035 + .02 * streak, 0., .85);
  gl_FragColor = vec4(c * uGain, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// 글자판과 문의 네모
const inkOf = (map) => new ShaderMaterial({
  uniforms: { map: { value: map }, uBright: { value: 1 } }, transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  vertexShader: "varying vec2 vUv2; void main() { vUv2 = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: `uniform sampler2D map; uniform float uBright; varying vec2 vUv2; void main() { vec4 t = texture2D(map, vUv2); if (t.a < .02) discard; gl_FragColor = vec4(t.rgb * uBright, t.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
});
// 벽과 살림, 유리
const skinsOf = (uniforms) => [new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: SOLID }), new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: GLASS, transparent: true, depthWrite: false, side: 2 })];
const square = () => { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

const FACE = { position: 3, normal: 4, uv: 2, look: 4, mat: 4, bake: 4 }, NAME = { look: "aLook", mat: "aMat", bake: "aBake" };
function geometryOf(g) {
  const out = new BufferGeometry();
  for (const [k, n] of Object.entries(FACE)) out.setAttribute(NAME[k] || k, new BufferAttribute(g[k], n, k !== "position" && k !== "uv"));
  out.setIndex(new BufferAttribute(g.index, 1)); out.computeBoundingSphere();
  for (const a of [...Object.values(out.attributes), out.index]) a.onUpload(function () { this.array = null; }); // 그래픽 카드로 넘긴 원본은 버린다
  return out;
}

// ── 지어 놓은 안 한 채 ──────────────────────────────────────

class Space {
  // out: 일꾼이 지은 것, put: 세상에서의 자리 { x, y, h, turn(라디안) }
  constructor(out, put, more = {}) {
    Object.assign(this, { ...out, put, c: Math.cos(put.turn), s: Math.sin(put.turn), live: new Map(), ...more });
    const uniforms = this.uniforms = {
      ...air, uPaneA: { value: Array.from({ length: PANES }, () => new Vector4()) }, uPaneB: { value: Array.from({ length: PANES }, () => new Vector4()) }, uPaneC: { value: Array.from({ length: PANES }, () => new Vector4()) },
      uPanel: { value: Array.from({ length: PANELS }, () => new Vector4()) }, uPanelMore: { value: Array.from({ length: PANELS }, () => new Vector4()) },
      uEye: { value: new Vector3() }, uRay: { value: new Vector3() }, uSkyTint: { value: new Color() }, uLampTint: { value: new Color() }, uRoomGlow: { value: new Vector3(0.05, 0.2, 0) }, uLamp: { value: 1 }, uSunny: { value: 0 }, uGain: { value: 1 }, uTurn: { value: put.turn },
    };
    const [solid, glass] = [this.solid_, this.glass_] = skinsOf(uniforms);
    this.scene = new Scene(); this.clear = new Scene(); this.group = new Group(); this.panesGroup = new Group();
    for (const [scene, group] of [[this.scene, this.group], [this.clear, this.panesGroup]]) { group.position.set(put.x, put.h, -put.y); group.rotation.y = put.turn; scene.add(group); }
    const add = (group, g, m) => { const mesh = new Mesh(geometryOf(g), m); mesh.frustumCulled = false; group.add(mesh); return mesh; };
    add(this.group, out.solid, solid); if (out.glass) add(this.panesGroup, out.glass, glass);
    this.leaves = out.leaves.map((l) => ({ ...l, at: l.open || 0, to: l.open || 0, parts: [add(this.group, l.solid, solid), ...(l.glass ? [add(this.panesGroup, l.glass, glass)] : [])] }));
    this.solid = this.glass = null; for (const l of this.leaves) l.solid = l.glass = null;
    this.write();
    this.suns = this.panes.map(() => 1);
    this.footing = new Indoor(this);
    this.moveLeaves(0);
  }

  to(x, y) { const dx = x - this.put.x, dy = y - this.put.y; return [dx * this.c + dy * this.s, -dx * this.s + dy * this.c]; }
  from(x, y) { return [this.put.x + x * this.c - y * this.s, this.put.y + x * this.s + y * this.c]; }
  way(x, y) { return [x * this.c - y * this.s, x * this.s + y * this.c]; }
  // h를 주면(제자리 높이) 위아래로 겹친 방 가운데 발밑의 방을 고른다
  roomAt(x, y, h = null) { let best; for (const r of this.rooms) if (within(x, y, r.ring) && (h === null || r.floor <= h + 0.6) && (!best || (h !== null && r.floor > best.floor))) best = r; return best; }

  // 글자판. 바뀌지 않는 글자는 그림 한 장에 모으고, 층수처럼 바뀌는 것은 따로 둔다
  write() {
    // 창에 붙은 글자는 바깥 경치를 그린 뒤에 그려야 경치에 덮이지 않는다. 밝은 하늘에서도 읽히게 어두운 테를 두른다
    const onGlass = (s) => this.panes.some((w) => { const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], l = Math.hypot(dx, dy) || 1, u = ((s.x - w.a[0]) * dx + (s.y - w.a[1]) * dy) / l, v = ((s.x - w.a[0]) * dy - (s.y - w.a[1]) * dx) / l; return s.h > w.low && s.h < w.high && u > 0 && u < l && Math.abs(v) < 0.12; });
    for (const s of this.signs) s.glazed = !s.paper && onGlass(s);
    const still = this.signs.filter((s) => !s.key), lively = this.signs.filter((s) => s.key), font = (s, h) => `${s.weight} ${h}px Pretendard, "Apple SD Gothic Neo", sans-serif`, draw = (c, s, x, y, w, h, text) => { if (s.paper) { c.fillStyle = s.paper; c.fillRect(x, y, w, h); } else c.clearRect(x, y, w, h); c.fillStyle = s.ink; c.textAlign = "center"; c.textBaseline = "middle"; let size = h * 0.74; c.font = font(s, size); const wide = c.measureText(text).width; if (wide > w * 0.92) c.font = font(s, (size *= (w * 0.92) / wide)); if (s.glazed) { c.strokeStyle = "rgba(18,24,32,.6)"; c.lineWidth = Math.max(2, size * 0.14); c.lineJoin = "round"; c.strokeText(text, x + w / 2, y + h * 0.53); } c.fillText(text, x + w / 2, y + h * 0.53); };
    const mesh = (s, map, box) => { const w = s.wide / 2, h = s.tall / 2, tx = -s.ny, ty = s.nx, g = new BufferGeometry(), at = (e, f) => [s.x + tx * e * w, s.h + f * h, -(s.y + ty * e * w)]; g.setAttribute("position", new BufferAttribute(new Float32Array([...at(-1, -1), ...at(1, -1), ...at(1, 1), ...at(-1, 1)]), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array([box[0], box[1], box[2], box[1], box[2], box[3], box[0], box[3]]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const m = new Mesh(g, map); m.frustumCulled = false; (s.glazed ? this.panesGroup : this.group).add(m); return m; };
    const ink = (canvas) => { const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace; map.anisotropy = 4; const m = inkOf(map); (this.inks ||= []).push(m); return m; };
    if (still.length) {
      const W = 512, K = 190, rows = []; let x = 0, y = 0, tall = 0; for (const s of still) { const w = Math.min(W, Math.ceil(s.wide * K)), h = Math.min(96, Math.max(16, Math.ceil((s.tall * w) / s.wide))); if (x + w > W) { x = 0; y += tall + 2; tall = 0; } rows.push([s, x, y, w, h]); x += w + 2; tall = Math.max(tall, h); }
      const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = Math.max(32, y + tall); const c = canvas.getContext("2d"), H = canvas.height, m = ink(canvas); m.userData.dim = true;
      for (const [s, a, b, w, h] of rows) { draw(c, s, a, b, w, h, s.text); mesh(s, m, [a / W, 1 - (b + h) / H, (a + w) / W, 1 - b / H]); }
    }
    for (const key of new Set(lively.map((s) => s.key))) { const list = lively.filter((s) => s.key === key), canvas = document.createElement("canvas"); canvas.width = 128; canvas.height = 64; const c = canvas.getContext("2d"), m = ink(canvas); m.userData.dim = !list[0].glow; for (const s of list) mesh(s, m, [0, 0, 1, 1]); this.live.set(key, (text) => { if (m.userData.text === text) return; m.userData.text = text; draw(c, list[0], 0, 0, 128, 64, text); m.uniforms.map.value.needsUpdate = true; }); this.live.get(key)(list[0].text); }
  }

  tell(key, text) { for (const [k, run] of this.live) if (k === key || k.startsWith(key)) run(text); }

  open(name, to) { for (const l of this.leaves) if (l.name === name || l.lift === name) l.to = to; }

  moveLeaves(dt) {
    for (const l of this.leaves) {
      const was = l.at; l.at = l.at < l.to ? Math.min(l.to, l.at + dt / (l.lift ? 1 : l.slide ? 0.7 : 0.75)) : Math.max(l.to, l.at - dt / (l.lift ? 1 : 0.9));
      if (l.at === was && l.set) continue;
      l.set = true; const k = ease(l.at);
      for (const mesh of l.parts) if (l.slide) mesh.position.set(l.slide[0] * k, 0, -l.slide[1] * k); else { const a = (l.swing * Math.PI * k) / 180, [x, y] = l.hinge, c = Math.cos(a), s = Math.sin(a); mesh.rotation.y = a; mesh.position.set(x - (x * c - y * s), 0, -(y - (x * s + y * c))); }
    }
  }

  dispose() { for (const g of [this.group, this.panesGroup]) g.traverse((o) => o.geometry?.dispose()); for (const m of this.inks || []) { m.uniforms.map.value.dispose(); m.dispose(); } this.solid_.dispose(); this.glass_.dispose(); }
}

// ── 들고 나기 ───────────────────────────────────────────────

export class Inside {
  constructor(tour) {
    Object.assign(this, { tour, space: null, now: null, want: null, waits: new Map(), told: new Set(), count: 0, lights: null, stop: new AbortController(), clock: 0 });
    for (const m of tour.hero.group) m.layers.enable(HERO); tour.sky.sun.layers.enable(HERO); tour.sky.fill.layers.enable(HERO);
    this.mark = new Mesh(square(), new ShaderMaterial({ colorWrite: false, depthWrite: false, side: 2, vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", uniforms: { uTone: { value: new Color(0) } }, fragmentShader: "uniform vec3 uTone; void main() { gl_FragColor = vec4(uTone, 1.); }" })); this.mark.frustumCulled = false; this.marks = new Scene(); this.marks.add(this.mark);
    this.panel = new Panel(this);
    // 문 앞을 지날 때마다 셰이더를 새로 짓느라 화면이 멈추지 않게, 걷기 시작할 때 화면을 막지 않고 하나씩 지어 쥐고 있는다. 쓰던 것을 버려도 이것이 남아 다시 짓지 않는다
    this.kept = new Scene(); this.kept.add(...[...skinsOf({ ...air }), inkOf(null)].map((m) => new Mesh(this.mark.geometry, m)));
    this.warm = Promise.all([this.kept, this.marks].map((scene) => tour.renderer.compileAsync(scene, tour.camera)));
    this.flip = new Matrix4(); this.twin = new PerspectiveCamera(); this.twin.matrixAutoUpdate = this.twin.matrixWorldAutoUpdate = false; // 거울에 비친 눈
  }

  get footing() { if (!this.now) return null; this.now.footing.outer = this.tour.footing; return this.now.footing; }
  passing() { const { wheel, multi, me } = this.tour; return (wheel?.driving || !!multi?.riding) && me.speed > 7; } // 차로 휙 지나가는 문 안은 짓지 않는다. 다 짓기 전에 지나간다
  get pace() { return this.now ? (this.now.kind === "home" || this.now.kind === "lobby" ? 0.42 : 0.62) : 1; }
  get close() { return this.now ? (this.now.kind === "site" ? 3.4 : 2.1) : 99; } // 안에서는 눈이 바짝 따라온다

  call(job, ask) {
    if (!this.worker) { this.worker = new Worker(new URL("./tour-nook-maker.js?v=20261226inside10", import.meta.url), { type: "module" }); this.worker.onmessage = ({ data: { id, out, error } }) => { const w = this.waits.get(id); this.waits.delete(id); if (w) error ? w[1](new Error(error)) : w[0](out); if (error && !this.waits.size) this.rest(); }; this.worker.onerror = (e) => { for (const [, fail] of this.waits.values()) fail(new Error(e.message || "nook worker")); this.waits.clear(); }; }
    const id = ++this.count; return new Promise((done, fail) => { this.waits.set(id, [done, fail]); this.worker.postMessage({ id, job, ask }); });
  }
  rest() { this.worker?.terminate(); this.worker = null; this.waits.clear(); }

  // 가까이 있는, 들어갈 수 있는 문
  doors() {
    const { tour } = this, { me } = tour, list = [], far = ([x, y]) => Math.hypot(x - me.x, y - me.y);
    for (const p of tour.stream?.near.values() || []) for (const b of p.out.gates || []) { if (/^\d+$/.test(b.number)) b.number += "동"; b.doors.forEach((d, i) => { const f = far(d.at); if (f < REACH) list.push({ ...d, far: f, block: b, line: i, id: `${d.at.map((v) => v.toFixed(1))}` }); }); }
    for (const c of tour.stream?.owns?.() || []) for (const b of c.gates || []) { b.fronts ||= frontsOf(b.ring); b.doors.forEach((d, i) => { const f = far(d.at); if (f < REACH) list.push({ ...d, own: true, far: f, block: b, line: i, id: `core${b.name}${b.number}${i}` }); }); }
    const { blocks } = tour.shape, floor = tour.core?.model?.floor || tour.data?.floor;
    if (blocks?.length && floor) blocks.forEach((b, i) => { const [x, y, nx, ny] = b.door, at = [x + nx * 3, y + ny * 3], f = far(at); if (f < REACH) list.push({ at, n: [nx, ny], h: 0.12, wide: 6.1, tall: 4, far: f, line: 0, id: `core${b.name}`, own: true, block: { name: tour.core?.model.name || tour.data.name, number: `${b.name}동`, set: "lux", year: 2016, base: 0, plinth: floor[0], story: floor[1], levels: b.levels || Math.max(...b.wings.map((w) => w.levels || 1)), fronts: b.wings.flatMap((w) => frontsOf(w.ring)) } }); });
    for (const s of SITES_IN) { const at = tour.stream?.home ? this.fromHome(s.at) : null; if (at && far(at) < (s.reach || REACH)) list.push({ ...s, at, far: far(at), id: s.file, site: s }); }
    return list.sort((a, b) => a.far - b.far);
  }
  fromHome([x, y]) { const [a, b] = this.tour.stream.home(0, 0); return [x - a, y - b]; }

  // ── 때마다 ──────────────────────────────────────────────

  tick(dt) {
    const { tour } = this, { me } = tour; this.clock += dt;
    if (this.trip) this.travel(dt);
    if (!this.now && this.clock > (this.looked || 0)) {
      this.looked = this.clock + 0.4; const [door] = this.doors();
      if (this.space && (!door || door.id !== this.space.id)) { const [x, y] = this.space.from(0, 0); if (Math.hypot(x - me.x, y - me.y) > (door ? 8 : LEAVE)) this.drop(); }
      if (door && !this.space && this.want !== door.id && !this.passing()) this.build(door);
      if (door?.site && !this.told.has(door.id) && tour.mode === "walk") { this.told.add(door.id); tour.hud.say(`${door.site.name}: 문으로 걸어가면 안으로 들어가요`); }
      if (!door && !this.space && !this.want && this.worker) this.rest();
    }
    const s = this.space; if (!s) return;
    s.moveLeaves(dt);
    const [x, y] = s.to(me.x, me.y), g = s.gate;
    if (g) { // 공동현관을 드나든다
      const porch = s.door.porch || 0, on = Math.abs(x) < g.wide / 2 - 0.05, low = Math.abs(me.h - s.put.h) < 1.6;
      if (!this.now && y > -1.05 - porch && y < 3 && on && low && !tour.wheel.car && !tour.multi?.riding) this.enter(s); else if (this.now === s && y < 0 && (y < -1.15 - porch || Math.abs(x) > g.wide / 2 + 0.25)) this.leave();
      s.open("gateL", y > -3.4 && y < 3.4 && Math.abs(x) < g.wide / 2 + 1.5 ? 1 : 0); s.open("gateR", s.leaves.find((l) => l.name === "gateL")?.to ?? 0);
    }
    if (this.now !== s) return;
    for (const l of s.leaves) if (l.auto) { const [a, b] = l.stop, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, d = Math.hypot(x - cx, y - cy); l.to = d < l.auto || (l.to && d < l.auto + 0.8) ? 1 : 0; }
    this.lift(dt, x, y);
    s.run?.(s, dt, x, y);
  }

  // 퀵보드 단추는 안에서 '밖으로' 단추가 된다
  dress(on) {
    const b = this.tour.root.querySelector('.tour-pad [data-do="board"]'); if (!b || !!on === !!this.worn) return; this.worn = on;
    if (on) { this.was = b.innerHTML; b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4H6v16h8M11 12h10M17 8l4 4-4 4"/></svg>밖으로`; } else b.innerHTML = this.was;
  }
  out() { // 어느 층에 있든 공동현관 앞으로 바로 나간다
    if (!this.now || this.going) return; this.going = true; const { tour, now: s } = this, { door } = s, { me } = tour, [nx, ny] = door.n, away = 1.9 + (door.porch || 0), x = door.at[0] + nx * away, y = door.at[1] + ny * away; tour.hud.fade(true);
    setTimeout(() => { this.going = false; if (!tour.scene) return; this.drop(); const face = Math.atan2(nx, ny), h = tour.footing.floor(x, y, Math.max(tour.ground.at(x, y) + 0.4, door.site ? door.h ?? -99 : -99)).h; Object.assign(me, { x, y, h, vx: 0, vy: 0, vh: 0, face, turn: Math.PI - face }); Object.assign(tour.pivot, { x, y, h }); tour.view.heading = face; tour.feet.reset?.(me); tour.hero.reset(); tour.hud.fade(false); }, 260);
  }

  enter(s) { this.now = s; const { tour } = this; this.dress(true); if (tour.riding) tour.act("board"); if (tour.route && tour.auto) tour.auto = false; tour.fight.armed && tour.fight.arm(); this.said = ""; }
  leave() { this.now = null; this.dress(false); this.panel.show(false); this.tour.view.back = Math.min(this.tour.view.back, 0.6); }
  drop() { if (this.now === this.space) this.leave(); this.space?.dispose(); this.space = null; this.trip = null; this.want = null; }

  async build(door) {
    this.want = door.id;
    try {
      const s = await this.make(door); if (!s) return; await this.warm; if (this.want !== door.id || !this.tour.scene) { s.dispose(); return; }
      this.space?.dispose(); this.space = s;
    } catch (e) { console.warn("건물 안을 짓지 못했다", e); this.bad = (this.bad || 0) + 1; this.looked = this.clock + 4 * 2 ** this.bad; } finally { if (this.want === door.id) this.want = null; }
  }

  // 문 안의 첫 방(공동현관이나 이름난 건물의 로비). floor는 여러 층인 이름난 건물의 몇째 층인지
  async make(door, floor = 0) {
    const { block } = door, put = { x: door.at[0], y: door.at[1], turn: Math.atan2(-door.n[0], door.n[1]) + Math.PI }, { tour } = this, ground = tour.ground.at(door.at[0] + door.n[0] * 0.6, door.at[1] + door.n[1] * 0.6);
    put.h = door.h !== undefined && door.own ? door.h : Math.max(ground + 0.03, (door.h ?? ground) + 0.02);
    let out, more; const level = door.site?.floors?.[floor];
    if (floor) put.h = level.h;
    if (door.site) { out = await this.call("site", { file: door.site.file, floor, ...door.site.ask }); more = { kind: "site", site: door.site, level: floor, under: level?.under }; } else { const wide = Math.min(6.1, door.wide), tall = door.tall; out = await this.call("lobby", { wide, tall, name: block.name, no: block.number, year: block.year || (block.set === "old" ? 1990 : 2012), room: [Math.max(3.4, Math.min(wide + 1.2, 6.6)), block.set === "old" ? 4.6 : 5.8] }); more = { kind: "lobby" }; }
    if (!tour.scene) return null;
    const s = new Space(out, put, { ...more, id: door.id, door, block, gate: out.spots.find((o) => o.name === "gate") }); this.ready(s); return s;
  }

  // ── 엘리베이터 ──────────────────────────────────────────

  lift(dt, x, y) {
    const s = this.now, car = s.spots.find((o) => o.name === "car"); if (!car || this.trip) return;
    const [wx, wy] = car.way, dx = x - car.x, dy = y - car.y, deep = dx * wx + dy * wy, side = Math.abs(dx * -wy + dy * wx), aboard = deep > -0.72 && deep < 0.8 && side < 0.82, front = deep > -2.7 && deep < 0.9 && side < 1.3;
    const doors = s.leaves.filter((l) => l.lift === car.key), to = front || aboard ? 1 : 0; if (to && !doors[0].to) this.ding(); for (const l of doors) l.to = to;
    if (!aboard) s.rode = false; this.panel.show(aboard && !s.rode && doors[0].at > 0.5, s);
  }

  ding() { const { sound } = this.tour.fight; if (!sound?.ctx || sound.ctx.state !== "running") return; const t = sound.ctx.currentTime + 0.01, out = sound.ctx.createGain(); out.gain.value = 0.5; out.connect(sound.master); sound.tone(out, t, { from: 1318, gain: 0.35, down: 0.25 }); sound.tone(out, t + 0.22, { from: 1046, gain: 0.35, down: 0.4 }); setTimeout(() => out.disconnect(), 3000); }

  // floor층으로. floor가 0이면 공동현관으로 내려간다. pick: 고른 집 { book, plan, unit }
  ride(floor, pick) {
    if (this.trip || !this.now) return; const from = this.now, { block, door } = from, now = from.level || 0; if (floor === now && !pick) return;
    if (pick) { const side = pick.line ? (pick.line % 2 ? -1 : 1) : -1; pick = { ...pick, side, line: pick.line || (door.line || 0) * 2 + (side > 0 ? 2 : 1) }; }
    this.panel.show(false); this.trip = { from, block, door, floor, pick, now, t: 0, phase: "shut" };
    for (const l of from.leaves) if (l.lift) l.to = 0;
    this.trip.ready = (floor && !door.site ? this.upstairs(block, door, floor, pick) : this.make(door, floor)).then((made) => { if (this.trip) this.trip.made = made; }).catch((e) => { console.warn("집을 짓지 못했다", e); if (this.trip) { this.trip = null; for (const l of from.leaves) if (l.lift) l.to = 1; this.tour.hud.say("그 층에 멈추지 못했어요. 다시 눌러 주세요."); } });
  }

  label(floor, block) { if (!block) return +String((this.now?.site || this.trip?.from.site).floors[floor].short).replace(/\D/g, ""); return floor + (block.plinth - block.base > 3 ? 1 : 0); } // 필로티가 1층이면 첫 집은 2층이다

  async upstairs(block, door, floor, pick) {
    const { size: [w], sure } = pick.unit_, spot = this.slot(block, door, w, pick), h = block.plinth + (floor - 1) * block.story + 0.05, level = this.label(floor, block), no = `${level}${String(pick.line).padStart(2, "0")}`;
    const out = await this.call("home", { book: pick.book, plan: pick.plan, unit: pick.unit, flipped: spot.flipped, seed: floor * 7 + pick.line, no: `${no}호`, floor: level, year: block.year || 2015 });
    if (!this.tour.scene) return null;
    const s = new Space(out, { x: spot.x, y: spot.y, h, turn: spot.turn }, { kind: "home", block, door, level: floor, pick, no, sure }); this.ready(s);
    return s;
  }

  // 집이 놓일 자리: 공동현관이 난 줄의 거실 쪽 벽. side는 계단실의 왼쪽(-1)이나 오른쪽(1) 집
  slot(block, door, w, { side, front }) {
    const [x, y] = door.at, [nx, ny] = door.n; let best = null;
    for (const f of block.fronts) { const s = (x - f.a[0]) * f.u[0] + (y - f.a[1]) * f.u[1], off = s < 0 ? -s : s > f.long ? s - f.long : 0, away = Math.abs((x - f.a[0]) * f.n[0] + (y - f.a[1]) * f.n[1]), v = Math.min(f.long, w * 2) * 1.2 - off * 1.5 - away * 0.25 + (f.n[0] * nx + f.n[1] * ny < -0.3 ? 4 : 0); if (!best || v > best.v) best = { f, s, v }; }
    const f = best?.f || { a: [x + ny * w / 2, y - nx * w / 2], u: [-ny, nx], n: [-nx, -ny], long: w }, mid = hold(best?.s ?? w / 2, 0, f.long), left = f.long < w * 1.6 ? (f.long - w) / 2 : hold(side < 0 ? mid - w : mid, 0, f.long - w), turn = Math.atan2(f.u[1], f.u[0]);
    return { x: f.a[0] + f.u[0] * left, y: f.a[1] + f.u[1] * left, turn, flipped: Math.abs(w - front - (mid - left)) < Math.abs(front - (mid - left)) - 0.3 }; // 현관문이 엘리베이터 쪽에 오게 한다
  }

  travel(dt) {
    const T = this.trip, { from } = T; T.t += dt; const a = T.now || !T.block ? this.label(T.now, T.block) : 1, b = T.floor || !T.block ? this.label(T.floor, T.block) : 1;
    if (T.phase === "shut" && T.t > 1.05) { T.phase = "go"; T.t = 0; T.need = Math.min(9, 2.6 + Math.abs(b - a) * 0.2); }
    if (T.phase === "go") {
      if (T.turn === undefined) { const car = from.spots.find((o) => o.name === "car"), [wx, wy] = from.way(...car.way), { view } = this.tour, to = Math.atan2(-wx, -wy); T.turn = Math.atan2(Math.sin(to - view.heading), Math.cos(to - view.heading)); T.spun = 0; }
      const spun = T.turn * ease(hold((T.t - 0.2) / 1.5, 0, 1)); this.tour.view.heading += spun - T.spun; this.tour.me.face += spun - T.spun; T.spun = spun; // 타고 나면 문 쪽으로 돌아선다
      const k = T.made ? hold(T.t / T.need, 0, 1) : Math.min(0.92, T.t / (T.need * 1.4)); T.k = Math.max(T.k || 0, k); const at = Math.round(a + (b - a) * ease(T.k)); from.tell("floor", at === 1 ? "1" : String(at));
      if (T.made && T.k >= 1) { this.swap(from, T.made); T.made.tell("floor", b === 1 ? "1" : String(b)); T.phase = "open"; T.t = 0; this.ding(); }
    }
    if (T.phase === "open" && T.t > 0.35) { const s = T.made; this.trip = null; for (const l of s.leaves) if (l.lift === "A") l.to = 1; if (s.kind === "home") this.greet(s); else if (s.site?.floors) this.tour.hud.say(s.site.floors[s.level].hello, 5200); }
  }

  // 문이 닫힌 칸 안에서 아래층 칸을 위층 칸으로 바꾼다. 칸의 생김새가 같아 바뀐 줄 모른다
  swap(a, b) {
    const { tour } = this, { me, view, pivot } = tour, p = a.spots.find((o) => o.name === "car"), q = b.spots.find((o) => o.name === "car"), angle = (s, o) => { const [x, y] = s.way(...o.way); return Math.atan2(x, y); }, spin = angle(b, q) - angle(a, p), c = Math.cos(-spin), s = Math.sin(-spin), [px, py] = a.from(p.x, p.y), [qx, qy] = b.from(q.x, q.y), rise = b.put.h - a.put.h;
    const move = (o) => { const dx = o.x - px, dy = o.y - py; o.x = qx + dx * c - dy * s; o.y = qy + dx * s + dy * c; if (o.h !== undefined) o.h += rise; };
    move(me); move(pivot); const v = { x: me.vx, y: me.vy }; me.vx = v.x * c - v.y * s; me.vy = v.x * s + v.y * c; me.face += spin; view.heading += spin; me.turn = Math.PI - me.face;
    tour.feet.reset?.(me); if (tour.hero.was) move(tour.hero.was); tour.hero.reset();
    this.now = b; this.space = b; b.rode = true; a.dispose(); tour.blend = null; this.lit = null;
  }

  greet(s) { const u = s.pick.unit_, { tour } = this; tour.hud.say(`${s.no}호 · ${u.id} · 전용 ${u.area}㎡`, 3200); clearTimeout(this.later); this.later = setTimeout(() => { if (this.now === s) tour.hud.say(s.pick.sure === 2 && s.pick.known ? "방의 크기와 이 호수의 타입은 분양 자료 그대로예요. 가구와 마감은 어림이에요." : s.pick.sure === 2 ? "방의 크기와 자리는 분양 평면도의 치수예요. 가구와 마감, 이 호수의 타입은 어림이에요." : s.pick.sure === 1 ? "실제 평면도의 비율로 옮겼어요. 치수와 가구, 이 호수의 타입은 어림이에요." : "이 단지의 평면도를 찾지 못해 같은 넓이의 흔한 평면으로 어림했어요.", 5200); }, 3600); }

  // 이 단지에서 고를 수 있는 집들
  choices(block) { return bookOf(block); }

  where() { // 화면 위의 글
    const s = this.now; if (!s) return null; const { tour } = this, [x, y] = s.to(tour.me.x, tour.me.y), room = s.roomAt(x, y, tour.me.h - s.put.h)?.name;
    if (s.gate && y < 0) return null;
    if (s.kind === "site") return { spot: room || s.site.name, area: s.site.name };
    if (s.kind === "lobby") return { spot: `${s.block.number ? `${s.block.number} ` : ""}${room || "공동현관"}`, area: s.block.name };
    return { spot: room || "집 안", area: `${s.block.name} ${s.no}호 · ${s.pick.unit_.id}${s.pick.sure ? "" : " (어림한 평면)"}` };
  }

  // ── 빛 ──────────────────────────────────────────────────

  ready(s) { this.sunlit(s); for (const m of s.inks || []) this.tour.renderer.initTexture(m.uniforms.map.value); }

  // 창마다 그 시각의 해가 앞 건물에 가리지 않는지 본다
  sunlit(s) {
    const sun = air.uSun.value, [sx, sy] = [sun.x, -sun.z], up = sun.y, flat = Math.hypot(sx, sy) || 1e-6; s.seenSun = `${sun.x.toFixed(2)}${sun.y.toFixed(2)}`; if (up < 0.01) { s.suns = s.panes.map(() => 0); return; }
    const rise = up / flat, dx = sx / flat, dy = sy / flat, around = this.tour.shape.around || [], own = this.tour.shape.blocks?.flatMap((b) => b.wings.map((w) => ({ ring: w.ring, base: 0, height: w.top }))) || [];
    s.suns = s.panes.map((w) => {
      const [x, y] = s.from((w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2), n = s.way(-(w.b[1] - w.a[1]), w.b[0] - w.a[0]), h = s.put.h + (w.low + w.high) / 2; if (n[0] * dx + n[1] * dy > 0) return 0;
      const ox = x + dx * 2.5, oy = y + dy * 2.5;
      for (const { ring, base, height } of [...around, ...own]) { const top = base + height; if (top < h) continue; const [cx, cy] = ring[0], a = (cx - ox) * dx + (cy - oy) * dy; if (a < -90 || a > (top - h) / rise + 90 || Math.abs((cx - ox) * dy - (cy - oy) * dx) > 110) continue; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], ex = q[0] - p[0], ey = q[1] - p[1], k = dx * ey - dy * ex; if (Math.abs(k) < 1e-9) continue; const t = ((p[0] - ox) * ey - (p[1] - oy) * ex) / k, u = ((p[0] - ox) * dy - (p[1] - oy) * dx) / k; if (t > 0 && u >= 0 && u <= 1 && h + rise * t < top) return 0; } }
      return 1;
    });
  }

  light(s, eye) {
    const { uniforms: u } = s, { renderer } = this.tour, sun = air.uSun.value, night = air.uNight.value, day = 1 - night, turn = s.put.turn, c = Math.cos(turn), z = Math.sin(turn), [ex, ey] = s.to(eye.x, eye.y);
    u.uEye.value.set(ex, eye.h - s.put.h, -ey); u.uRay.value.set(sun.x * c - sun.z * z, sun.y, sun.x * z + sun.z * c);
    const zen = air.uZenith.value, hor = air.uHorizon.value; u.uSkyTint.value.setRGB((zen.r * 0.3 + hor.r * 0.7) * 0.35 + 0.65, (zen.g * 0.3 + hor.g * 0.7) * 0.35 + 0.64, (zen.b * 0.3 + hor.b * 0.7) * 0.35 + 0.6).multiplyScalar(day * 15 + 0.12);
    u.uLampTint.value.setRGB(1, 0.86, 0.68).multiplyScalar(1.15 + 0.35 * night); u.uLamp.value = drift(u.uLamp.value, this.lamps ?? 1, 0.12, 1); u.uSunny.value = sun.y > 0.01 ? 1.5 * day : 0; const at = s.roomAt(ex, ey, eye.h - s.put.h) || s.rooms[0], seen = at.light[0] * u.uSkyTint.value.g + at.light[1] * u.uLampTint.value.g * (at.dark ? 1 : u.uLamp.value), want = hold(0.62 / (seen + 0.16), 0.8, 1.9); this.gain = this.gain && s === this.now ? drift(this.gain, want, 0.05, 1) : want; u.uGain.value = (1.36 * this.gain) / renderer.toneMappingExposure; // 눈이 방의 밝기에 익는다
    if (s.seenSun !== `${sun.x.toFixed(2)}${sun.y.toFixed(2)}`) this.sunlit(s);
    // 눈에서 가까운 창과 등만 셈에 넣는다
    const mid = (w) => Math.hypot((w.a[0] + w.b[0]) / 2 - ex, (w.a[1] + w.b[1]) / 2 - ey), list = s.panes.map((w, i) => [w, s.suns[i], mid(w)]).sort((a, b) => a[2] - b[2]).slice(0, PANES);
    for (let i = 0; i < PANES; i++) { const o = list[i]; if (!o) { u.uPaneC.value[i].x = 0; continue; } const [w, lit] = o; u.uPaneA.value[i].set(w.a[0], w.low, -w.a[1], w.room); u.uPaneB.value[i].set(w.b[0], w.high, -w.b[1], lit); u.uPaneC.value[i].set(w.panes || 1, w.bars || 0, 1, 0); }
    const lamps = s.lamps.filter((l) => l.wide * l.deep > 0.05 && !l.up && l.power > 0.6).sort((a, b) => Math.hypot(a.x - ex, a.y - ey) - Math.hypot(b.x - ex, b.y - ey)).slice(0, PANELS);
    for (let i = 0; i < PANELS; i++) { const l = lamps[i]; if (!l) { u.uPanelMore.value[i].x = 0; continue; } u.uPanel.value[i].set(l.x, l.h, -l.y, 0); u.uPanelMore.value[i].set(l.wide, l.deep, 2.2, l.room); }
    const room = at; u.uRoomGlow.value.set(room.light[0], room.light[1], 0);
    const bright = Math.min(1, u.uLampTint.value.g * Math.max(u.uLamp.value, room.dark ? 1 : 0) * (room.light[1] + 0.15) + u.uSkyTint.value.g * room.light[0]); for (const m of s.inks || []) m.uniforms.uBright.value = m.userData.dim ? hold(0.25 + bright * 1.1, 0.2, 1) * u.uGain.value * 0.9 : 1.25 * u.uGain.value;
  }

  // 눈에 보이는 창과 문
  views(s, x, y, h, heading, list = s.panes) {
    const seen = [], fx = Math.sin(heading + s.put.turn), fy = Math.cos(heading + s.put.turn), wall = s.footing;
    for (const w of list) {
      if (w.sky === 0) continue; const nx = -(w.b[1] - w.a[1]), ny = w.b[0] - w.a[0], l = Math.hypot(nx, ny), away = ((x - w.a[0]) * nx + (y - w.a[1]) * ny) / l; if (away < 0.01) continue;
      let some = 0; for (const [u, v] of [...SPOTS, [Math.random() * 0.96 + 0.02, Math.random() * 0.9 + 0.05], [Math.random() * 0.96 + 0.02, Math.random() * 0.9 + 0.05]]) { const p = w.a[0] + (w.b[0] - w.a[0]) * u + (nx / l) * 0.06, q = w.a[1] + (w.b[1] - w.a[1]) * u + (ny / l) * 0.06, r = w.low + (w.high - w.low) * v; if ((p - x) * fx + (q - y) * fy < -0.35) continue; const a = s.from(x, y), b = s.from(p, q); if (wall.clear(a[0], a[1], h + s.put.h, b[0], b[1], r + s.put.h) > 0.985) some++; }
      if (some) w.glimpse = this.clock; else if (this.clock - (w.glimpse ?? -9) < 0.6) some = 1; // 좁은 틈으로 보이는 창은 점 몇 개로 놓치기 쉽다. 조금 전에 보였으면 보이는 것으로 친다
      if (some) seen.push({ w, away, n: [nx / l, ny / l], size: (some * l * (w.high - w.low) * away) / (Math.hypot(x - w.a[0], y - w.a[1]) ** 3 + 0.5) });
    }
    return seen;
  }

  // ── 그리기 ──────────────────────────────────────────────

  // 바깥을 그리는 일(render)을 감싼다
  paint(render) {
    const s = this.space, { tour } = this, { renderer, camera, eye, hero } = tour, gl = renderer.getContext();
    if (!s || tour.mode !== "walk" || tour.blend && !this.now) { render(); return; }
    const [x, y] = s.to(eye.x, eye.y), h = eye.h - s.put.h, g = s.gate, within_ = this.now === s && (!g || y > -0.3), [mx, my] = s.to(tour.me.x, tour.me.y); void mx;
    if (!within_) {
      render();
      if (!g || y > -0.02 || !this.facing(s, x, y)) return;
      this.light(s, eye); this.portal(s, gl, my > -0.7 && this.now === s);
      return;
    }
    this.light(s, eye);
    const { state, shadowMap } = renderer, auto = renderer.autoClear, needs = tour.sky.sun.shadow.needsUpdate, seen = this.trip && this.trip.phase !== "open" && !this.aboard(s) ? [] : this.views(s, x, y, h, eye.heading);
    if (seen.length) this.stay = this.clock + 0.25;
    renderer.getClearColor(wash); const wet = renderer.getClearAlpha(); renderer.setClearColor(dusk.copy(air.uHorizon.value).multiplyScalar(0.55), 1); // 창을 놓친 순간에도 까만 구멍이 되지 않게
    renderer.autoClear = false; renderer.clear(); renderer.setClearColor(wash, wet); shadowMap.autoUpdate = false; if (tier.level) this.reflect(s, gl, x, y, h);
    gl.depthRange(0, 0.12); renderer.render(s.scene, camera); this.figure(s);
    if (seen.length || this.clock < (this.stay || 0) || needs) {
      shadowMap.autoUpdate = true; gl.depthRange(0.12, 1); const shown = hero.group.map((m) => m.visible); hero.group.forEach((m) => { m.visible = false; });
      const was = camera.projectionMatrix.clone(), one = !s.under && seen.length && seen.every((o) => Math.abs(o.n[0] * seen[0].n[0] + o.n[1] * seen[0].n[1] - 1) < 1e-3) ? seen.reduce((a, b) => (b.away < a.away ? b : a)) : null, near_ = camera.near;
      if (one && one.away > 0.35) slant(camera, s, one); else if (seen.length > 1 && !s.under) { camera.near = Math.max(0.2, Math.min(...seen.map((o) => o.away)) * 0.75); camera.updateProjectionMatrix(); }
      render();
      camera.near = near_; camera.projectionMatrix.copy(was); camera.projectionMatrixInverse.copy(was).invert(); hero.group.forEach((m, i) => { m.visible = shown[i]; });
    }
    shadowMap.autoUpdate = false; gl.depthRange(0, 0.12); renderer.render(s.clear, camera); gl.depthRange(0, 1); shadowMap.autoUpdate = true; renderer.autoClear = auto; void state;
  }

  // 거울: 가장 크게 보이는 하나만, 거울 너머의 눈에서 방과 주인공을 한 번 더 그린다
  reflect(s, gl, x, y, h) {
    const one = this.views(s, x, y, h, this.tour.eye.heading, s.mirrors).filter((o) => o.away > 0.05 && o.size > 0.012).sort((a, b) => b.size - a.size)[0]; if (!one) return;
    const { renderer, camera, hero } = this.tour, { twin, mark } = this, { stencil, depth } = renderer.state.buffers, { w, n } = one, u = s.uniforms, m = mark.material, long = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), [X, Y] = s.way(...n), [px, py] = s.from(w.a[0], w.a[1]), [cx, cy] = s.from((w.a[0] + w.b[0]) / 2 + n[0] * 0.006, (w.a[1] + w.b[1]) / 2 + n[1] * 0.006), nx = X, nz = -Y, d = nx * px + nz * -py;
    mark.position.set(cx, s.put.h + (w.low + w.high) / 2, -cy); mark.rotation.y = Math.atan2(Y, X) + Math.PI / 2; mark.scale.set(long, w.high - w.low, 1);
    const room = s.rooms[w.room], t = u.uGain.value * (room.light[0] * 14 + room.light[1] + 0.12); m.uniforms.uTone.value.setRGB(t * 0.8, t * 0.82, t * 0.84); m.colorWrite = true;
    gl.depthRange(0, 0.12); stencil.setTest(true); stencil.setMask(255); stencil.setFunc(gl.ALWAYS, 1, 255); stencil.setOp(gl.KEEP, gl.KEEP, gl.REPLACE); stencil.setLocked(true); renderer.render(this.marks, camera); m.colorWrite = false;
    // 면이 뒤집히므로 앞뒤를 가리는 순서도 뒤집는다
    const flip = this.flip.set(1 - 2 * nx * nx, 0, -2 * nx * nz, 2 * d * nx, 0, 1, 0, 0, -2 * nx * nz, 0, 1 - 2 * nz * nz, 2 * d * nz, 0, 0, 0, 1), front = gl.frontFace, eye = u.uEye.value.clone(), hide = [...hero.hide.value];
    twin.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, flip); twin.matrixWorld.multiplyMatrices(flip, camera.matrixWorld); twin.projectionMatrix.copy(camera.projectionMatrix); twin.layers.mask = 1; slant(twin, s, { w, n: [-n[0], -n[1]] }, -0.002);
    const away = one.away; u.uEye.value.set(eye.x - 2 * n[0] * away, eye.y, eye.z + 2 * n[1] * away); if (hide[2] === 2) hero.hide.value.splice(0, 4, 0, 0, 0, 0);
    renderer.state.setFlipSided(false); gl.frontFace = (way) => front.call(gl, way === gl.CW ? gl.CCW : gl.CW); front.call(gl, gl.CW);
    try { stencil.setFunc(gl.EQUAL, 1, 255); stencil.setOp(gl.KEEP, gl.KEEP, gl.KEEP); renderer.render(s.scene, twin); const flat = [hero.shadow.visible, hero.blob.visible]; hero.shadow.visible = hero.blob.visible = false; this.figure(s, twin); [hero.shadow.visible, hero.blob.visible] = flat; } finally { delete gl.frontFace; renderer.state.setFlipSided(false); gl.frontFace(gl.CCW); }
    u.uEye.value.copy(eye); hero.hide.value.splice(0, 4, ...hide); stencil.setLocked(false); stencil.setTest(false); renderer.clearDepth(); renderer.clearStencil();
    m.depthWrite = true; renderer.render(this.marks, camera); m.depthWrite = false; void depth;
  }

  aboard(s) { const car = s.spots.find((o) => o.name === "car"); return !car; }
  facing(s, x, y) { const { eye } = this.tour, h = eye.heading + s.put.turn, w = s.gate.face[0] / 2; return [-w, 0, w].some((u) => (u - x) * Math.sin(h) + (0 - y) * Math.cos(h) > 0) && Math.hypot(x, y) < LEAVE; }

  // 주인공만 안의 빛으로 한 번 더 그린다
  figure(s, camera = this.tour.camera) {
    const { renderer, scene, sky, me } = this.tour, { sun, fill } = sky, [x, y] = s.to(me.x, me.y), room = s.roomAt(x, y, me.h - s.put.h) || s.rooms[0], u = s.uniforms, on = Math.max(u.uLamp.value, room.dark ? 1 : 0), k = u.uSkyTint.value, l = u.uLampTint.value, g = u.uGain.value * 2.4;
    const kept = [sun.intensity, fill.intensity, fill.color.clone(), fill.groundColor.clone(), air.uSunColor.value.clone(), air.uNight.value, camera.layers.mask], tone = (c) => (k[c] * room.light[0] * 1.4 + l[c] * (room.light[1] + 0.18) * on * 1.25) * g;
    sun.intensity = 0; fill.intensity = 1; fill.color.setRGB(tone("r"), tone("g"), tone("b")); fill.groundColor.copy(fill.color).multiplyScalar(0.55); air.uSunColor.value.multiplyScalar(0.05); camera.layers.set(HERO);
    renderer.render(scene, camera);
    [sun.intensity, fill.intensity] = kept; fill.color.copy(kept[2]); fill.groundColor.copy(kept[3]); air.uSunColor.value.copy(kept[4]); camera.layers.mask = kept[6];
  }

  // 밖에서 문으로 들여다보이는 안. 문의 네모에 표시를 하고, 그 안에서만 깊이를 새로 재어 그린다
  portal(s, gl, body) {
    const { renderer, camera } = this.tour, { stencil } = renderer.state.buffers, auto = renderer.autoClear, [wide, tall] = s.gate.face, [x, y] = s.from(0, 0), [nx, ny] = s.way(0, -1);
    this.mark.position.set(x + nx * 0.03, s.put.h + tall / 2, -(y + ny * 0.03)); this.mark.rotation.y = s.put.turn; this.mark.scale.set(wide, tall, 1);
    renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; renderer.clearStencil();
    stencil.setTest(true); stencil.setMask(255); stencil.setFunc(gl.ALWAYS, 1, 255); stencil.setOp(gl.KEEP, gl.KEEP, gl.REPLACE); stencil.setLocked(true); renderer.render(this.marks, camera);
    stencil.setLocked(false); stencil.setFunc(gl.EQUAL, 1, 255); stencil.setOp(gl.KEEP, gl.KEEP, gl.KEEP); stencil.setLocked(true); renderer.clearDepth();
    renderer.render(s.scene, camera); if (body) { this.figure(s); stencil.setFunc(gl.EQUAL, 1, 255); stencil.setOp(gl.KEEP, gl.KEEP, gl.KEEP); } renderer.render(s.clear, camera);
    stencil.setLocked(false); stencil.setTest(false); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = true;
  }

  dispose() { this.stop.abort(); clearTimeout(this.later); this.dress(false); this.rest(); this.space?.dispose(); if (this.trip?.made && this.trip.made !== this.space) this.trip.made.dispose(); this.space = this.now = null; this.panel.dispose(); for (const { material } of this.kept.children) material.dispose(); this.mark.geometry.dispose(); this.mark.material.dispose(); }
}

const SPOTS = [[0.5, 0.5], [0.03, 0.2], [0.97, 0.2], [0.03, 0.85], [0.97, 0.85], [0.26, 0.5], [0.74, 0.5]];
// 창의 면 바로 바깥부터만 그리게 가까운 면을 비스듬히 자른다. 이 건물의 바깥벽이 눈앞에 뜨지 않는다
const plane = new Vector4(), corner = new Vector4(), wash = new Color(), dusk = new Color();
function slant(camera, s, { w, n }, off = 0.05) {
  const [nx, ny] = s.way(-n[0], -n[1]), [px, py] = s.from(w.a[0] - n[0] * off, w.a[1] - n[1] * off), e = camera.matrixWorldInverse.elements, X = nx, Z = -ny; // 바깥을 보는 방향
  const a = e[0] * X + e[8] * Z, b = e[1] * X + e[9] * Z, c = e[2] * X + e[10] * Z, vx = e[0] * px + e[4] * s.put.h - e[8] * py + e[12], vy = e[1] * px + e[5] * s.put.h - e[9] * py + e[13], vz = e[2] * px + e[6] * s.put.h - e[10] * py + e[14];
  plane.set(a, b, c, -(a * vx + b * vy + c * vz)); if (plane.w > -0.02) return;
  const m = camera.projectionMatrix, q = m.elements; corner.set((Math.sign(plane.x) + q[8]) / q[0], (Math.sign(plane.y) + q[9]) / q[5], -1, (1 + q[10]) / q[14]);
  plane.multiplyScalar(2 / plane.dot(corner)); q[2] = plane.x; q[6] = plane.y; q[10] = plane.z + 1; q[14] = plane.w; camera.projectionMatrixInverse.copy(m).invert();
}

function frontsOf(ring) { // 남쪽을 보는 긴 벽
  return ring.map((a, i) => { const b = ring[(i + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]; return { a, u, n: [u[1], -u[0]], long }; }).filter(({ n, long }) => long > 6 && -n[1] + n[0] * 0.35 > -0.12);
}

// ── 층과 집을 고르는 판 ─────────────────────────────────────

const STYLE = `.tour-floors{position:absolute;left:50%;bottom:calc(var(--bottom) + 8px);transform:translateX(-50%);width:min(420px,calc(100% - 20px));padding:14px;border-radius:22px;background:rgba(13,17,23,.86);box-shadow:inset 0 0 0 1px var(--line),0 12px 40px rgba(0,0,0,.4);z-index:6;touch-action:auto}
.tour-floors header{display:flex;align-items:baseline;gap:8px;margin:0 2px 10px}.tour-floors header b{font-size:17px;font-weight:800}.tour-floors header small{font-size:12.5px;color:rgba(255,255,255,.72)}
.tour-floors .types{display:flex;gap:7px;overflow-x:auto;margin:0 -14px 10px;padding:0 14px;scrollbar-width:none}.tour-floors .types button{flex:none;min-width:74px;padding:8px 12px;border-radius:13px;background:rgba(255,255,255,.1);text-align:left}.tour-floors .types b{display:block;font-size:15px;font-weight:800}.tour-floors .types small{font-size:11.5px;opacity:.75}
.tour-floors .rows{display:grid;grid-template-columns:repeat(7,1fr);gap:7px;max-height:168px;overflow-y:auto;scrollbar-width:none}.tour-floors .rows button{height:46px;border-radius:12px;background:rgba(255,255,255,.12);font-size:16px;font-weight:700}
.tour-floors .stops{display:grid;gap:7px;max-height:236px;overflow-y:auto}.tour-floors .stops button{display:flex;align-items:center;gap:12px;height:52px;padding:0 16px;border-radius:14px;background:rgba(255,255,255,.12);font-size:15.5px;font-weight:700}.tour-floors .stops b{min-width:56px;font-size:17px;font-weight:800;text-align:left}
.tour-floors button.on{background:var(--amber)!important;color:#201703!important}.tour-floors .down{width:100%;height:50px;margin-top:10px;border-radius:14px;background:rgba(255,255,255,.14);font-size:15px;font-weight:800}
.tour.lifted :is(.tour-pad,.tour-act,.tour-credits){display:none!important}@media (max-height:560px){.tour-floors .rows{grid-template-columns:repeat(10,1fr);max-height:100px}.tour-floors{width:min(640px,calc(100% - 260px))}}`;

class Panel {
  constructor(inside) { this.inside = inside; }
  make() {
    const box = this.box = document.createElement("div"), style = document.createElement("style"); style.textContent = STYLE; box.className = "tour-floors"; box.hidden = true; this.style = style;
    for (const type of ["pointerdown", "pointermove", "pointerup", "touchstart", "touchmove", "wheel", "contextmenu"]) box.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
    box.addEventListener("click", (e) => { e.stopPropagation(); const b = e.target.closest("button"); if (!b) return; if (b.dataset.type) { this.type = +b.dataset.type; this.fill(this.space); } if (b.dataset.floor && this.space.site) this.inside.ride(+b.dataset.floor); else if (b.dataset.floor) { const list = this.inside.choices(this.space.block), pick = list[this.type]; this.inside.ride(+b.dataset.floor, +b.dataset.floor ? pick : null); } });
    this.inside.tour.root.append(style, box);
  }
  show(on, space) { if (!!on === !!this.on && space === this.space) return; if (!on && !this.on) return; this.on = !!on; if (on) { if (!this.box) this.make(); document.exitPointerLock?.(); this.space = space; this.fill(space); } this.box.hidden = !on; this.inside.tour.root.classList.toggle("lifted", !!on); }
  fill(space) {
    if (space.site) { this.box.innerHTML = `<header><b>${space.site.short || space.site.name}</b><small>층을 고르세요</small></header><div class="stops">${space.site.floors.map((f, i) => `<button data-floor="${i}" class="${i === (space.level || 0) ? "on" : ""}"><b>${f.short}층</b>${f.name}</button>`).reverse().join("")}</div>`; return; }
    const { block, level = 0 } = space, list = this.inside.choices(block), up = this.inside.label(1, block) - 1, most = Math.max(1, block.levels), safe = (t) => String(t).replace(/[<&]/g, ""); this.type = Math.min(this.type ?? 0, list.length - 1);
    if (this.for !== block) { this.for = block; this.type = 0; }
    this.box.innerHTML = `<header><b>${safe(block.name)}${block.number ? ` ${safe(block.number)}` : ""}</b><small>${list[0].sure ? "실제 평면도" : "어림한 평면"} · 층을 고르세요</small></header>${list.length > 1 ? `<div class="types">${list.map((p, i) => `<button data-type="${i}" class="${i === this.type ? "on" : ""}"><b>${safe(p.unit_.id)}</b><small>전용 ${Math.floor(p.unit_.area)}㎡</small></button>`).join("")}</div>` : ""}<div class="rows">${Array.from({ length: most }, (_, i) => most - i).map((f) => `<button data-floor="${f}" class="${f === level ? "on" : ""}">${f + up}</button>`).join("")}</div>${level ? `<button class="down" data-floor="0">1층 공동현관으로</button>` : ""}`;
  }
  dispose() { this.box?.remove(); this.style?.remove(); this.inside.tour.root?.classList.remove("lifted"); }
}
