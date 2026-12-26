// 3D 임장의 하늘과 빛. 날짜와 시각으로 해의 자리를 구해 하늘색, 햇빛, 그림자, 안개를 정한다.
// 모든 재질이 air의 값을 같이 쓰므로 여기만 바꾸면 세상 전체의 시각이 바뀐다.
// 세계의 축: x는 동쪽, y는 위, z는 남쪽. 단위는 m.
import {
  CanvasTexture, Color, DataTexture, DepthTexture, HemisphereLight, LessEqualCompare, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, RedFormat,
  RepeatWrapping, RGBAFormat, ShaderChunk, ShaderMaterial, SunLight, SunLightShadow, UnsignedShortType, Vector2, Vector3, Vector4, WebGLRenderTarget,
} from "./vendor/three.js?v=188c";
import { cover, shrink } from "./tour-matter.js?v=20261226inside10";
import { soon, tier } from "./tour-tier.js?v=20261226inside10";

const RAD = Math.PI / 180;
const slide = (from, to, v) => { const t = Math.min(1, Math.max(0, (v - from) / (to - from))); return t * t * (3 - 2 * t); };

// 한국 시각 minute(분)의 해. 북쪽에서 시계 방향으로 잰 방위와 높이(라디안), 오차는 0.1도쯤
function sunAt([year, month, day], minute, lat, lng) {
  const n = (Date.UTC(year, month - 1, day) - Date.UTC(2000, 0, 1)) / 864e5 + (minute / 60 - 9) / 24 - 0.5;
  const mean = (280.46 + 0.9856474 * n) * RAD, anomaly = (357.528 + 0.9856003 * n) * RAD;
  const ecliptic = mean + 1.915 * RAD * Math.sin(anomaly) + 0.02 * RAD * Math.sin(2 * anomaly);
  const tilt = (23.439 - 4e-7 * n) * RAD;
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(ecliptic), Math.cos(ecliptic));
  const declination = Math.asin(Math.sin(tilt) * Math.sin(ecliptic));
  const hour = (280.46062 + 360.98564737 * n + lng) * RAD - ascension, phi = lat * RAD;
  return {
    altitude: Math.asin(Math.sin(phi) * Math.sin(declination) + Math.cos(phi) * Math.cos(declination) * Math.cos(hour)),
    azimuth: Math.atan2(-Math.sin(hour), Math.tan(declination) * Math.cos(phi) - Math.sin(phi) * Math.cos(hour)),
  };
}

// 해 높이(도)마다: 하늘 꼭대기, 지평선, 해 둘레, 햇빛 색과 세기, 하늘빛 세기, 땅에서 되비치는 색, 노출, 구름의 그늘진 쪽
const HOURS = [
  [-16, "#050A18", "#1C2438", "#000000", "#9DB0D8", 0.13, 0.52, "#16181F", 1.7, "#0B1020"],
  [-8, "#0D1A38", "#39415E", "#2B1510", "#8EA8DC", 0.14, 0.85, "#1E2028", 1.5, "#1A2136"],
  [-3, "#25406C", "#B28A84", "#A34A28", "#E08A60", 0.0, 1.35, "#4A4340", 1.25, "#544C5C"],
  [1, "#42648F", "#E7BC92", "#F0843C", "#FF8A4A", 0.9, 1.6, "#6E5F52", 1.12, "#7C7480"],
  [6, "#4677AC", "#E2D0B6", "#C98448", "#FFB576", 2.9, 1.7, "#867868", 1.04, "#8F92A0"],
  [16, "#3F76B6", "#CAD8E1", "#6E5238", "#FFDDB4", 4.4, 1.75, "#92887A", 0.98, "#A2ABBA"],
  [32, "#336DB4", "#BBD0E2", "#3A322A", "#FFF0DA", 5.2, 1.8, "#9A9184", 0.94, "#A8B3C3"],
  [70, "#2B64AE", "#B4CCE2", "#2C2824", "#FFF7EA", 5.6, 1.85, "#9E968A", 0.92, "#AAB6C6"],
];

export const air = {
  uSun: { value: new Vector3(0, 1, 0) }, uSunColor: { value: new Color() }, uZenith: { value: new Color() }, uHorizon: { value: new Color() }, uGlow: { value: new Color() },
  uNight: { value: 0 }, uLit: { value: 0 }, uTime: { value: 0 }, uHaze: { value: 1 / 7000 }, uNoise: { value: null },
  uLamps: { value: null }, uLampBox: { value: new Vector3(0, 0, 1) }, uLampFoot: { value: new Vector2(0, 0) }, // 불빛 그림의 넷째 값은 그 자리 땅의 높이: 가장 낮은 높이와, 거기서 1까지의 높이(m)
  uFlash: { value: new Vector4() }, // 총구에서 터진 빛: 자리와 세기
  uWet: { value: 0 }, // 날이 궂은 정도(0~1). 앞의 절반에 구름이 덮이고 뒤의 절반에 비가 온다
  uRoof: { value: null }, uRoofAt: { value: [] }, // 그림자 지도와 그 자리. 비가 오는 동안에는 해 대신 비가 떨어져 오는 쪽을 본다
  uDusk: { value: new Vector4(0, 0, 0, 0) }, // 해 질 녘: 해가 지는 쪽 x, z(길이는 물드는 정도), 세기(낮에는 0), 눈이 선 골목이 좁은 정도
  uClouds: { value: null }, uCloudLit: { value: new Color() }, uCloudDim: { value: new Color() }, uCover: { value: 1 }, uSunTurn: { value: 0 },
  uFine: { value: 1 / 900 }, // 화소 하나가 화면 높이의 절반에서 차지하는 몫. 전깃줄처럼 화소보다 가는 것의 굵기를 정한다
};

export const AIR = /* glsl */ `
uniform vec3 uSun, uSunColor, uZenith, uHorizon, uGlow, uLampBox, uCloudLit, uCloudDim;
uniform vec4 uFlash, uDusk;
uniform vec2 uLampFoot;
uniform float uNight, uLit, uTime, uHaze, uCover, uSunTurn, uWet;
uniform sampler2D uNoise, uLamps, uClouds;
varying vec3 vAt;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// 0~1이 되풀이되는 칸에서 a~b가 차지하는 몫. 화소보다 잘아지면 저절로 평균이 되어 멀리서 자글거리지 않는다
float band(float x, float a, float b, float w) {
  vec2 e = vec2(x - w * .5, x + w * .5);
  vec2 i = floor(e) * (b - a) + clamp(fract(e) - a, 0., b - a);
  return clamp((i.y - i.x) / w, 0., 1.);
}
vec3 skyColor(vec3 d) {
  float up = max(d.y, 0.);
  vec3 c = mix(uHorizon, uZenith, pow(up, .52));
  float s = max(dot(d, uSun), 0.);
  c += uGlow * (pow(s, 5.) * .34 * pow(1. - up, 3.) + pow(s, 48.) * .5);
  return c * (1. - .45 * smoothstep(0., -.25, d.y));
}
// 사진에서 얻은 구름. 돌려주는 값은 구름의 색과 짙기다
vec4 cloudAt(vec3 d, float blur) {
  float up = max(d.y, 0.), turn = (atan(d.x, -d.z) - uSunTurn) * .1591549 + .5 + uTime * .00001;
  vec2 q = vec2(turn, asin(clamp(up, 0., 1.)) * .6366198);
  vec2 c = textureLod(uClouds, q, blur).rg;
  float lit = c.g * c.g * 1.25, s = max(dot(d, uSun), 0.);
  vec3 tint = mix(uCloudDim, uCloudLit, smoothstep(.12, 1.05, lit)) * mix(.8, 1.12, lit);
  tint = mix(uHorizon, tint, smoothstep(0., .16, up)) + uGlow * pow(s, 8.) * .8;
  return vec4(tint, c.r * uCover * smoothstep(.0, .05, up));
}
vec3 skyWhole(vec3 d, float blur) {
  vec4 c = cloudAt(d, blur);
  return mix(skyColor(d), c.rgb, c.a);
}
// 높이 high(m)의 창에 비치는 바깥. 위로는 하늘과 구름, 아래로는 건너편 건물들의 어스름한 윤곽이다
vec3 mirrored(vec3 r, float high) {
  float turn = atan(r.x, r.z) * 5.2, cell = floor(turn), f = fract(turn);
  float roof = max(.05 + .42 * hash(vec2(cell, 3.)) * step(.12, f) + .12 * hash(vec2(floor(turn * 2.3), 8.)) - high * .0042, .015);
  vec3 sky = skyWhole(normalize(vec3(r.x, max(abs(r.y), .015), r.z)), 1.5);
  vec3 town = uHorizon * mix(.26, .5, hash(vec2(cell, 5.))) * (.8 + .2 * step(.45, fract(r.y * 46.))) + uSunColor * .018 * hash(vec2(cell, 7.));
  if (uNight > .01 && high > 0.) { // 건너편 동의 불 켜진 창들과 거리의 불빛. 젖은 길(high가 음수)에서는 거칠어 점점이 비치지 않는다
    vec2 g = vec2(turn * 17., r.y * 105.), e = fract(g) - .5;
    float s = hash(floor(g));
    town += uNight * (mix(vec3(1., .72, .42), vec3(.86, .93, 1.), step(.93, s)) * step(.7, s) * exp(-dot(e, e) * 17.) * (.06 + .16 * fract(s * 37.)) + vec3(1., .62, .34) * .035 * exp(-abs(r.y) * 9.));
  }
  float below = smoothstep(roof + .012, roof - .012, r.y);
  return mix(sky, mix(town, uHorizon * .2 * (1. - uNight * .8), smoothstep(.02, -.3, r.y)), below);
}
// 눈과 그 자리 사이의 공기 두께
float airThick(float far) {
  float a = max(cameraPosition.y + 11., 0.) / 95., b = max(vAt.y + 11., 0.) / 95., d = b - a;
  if (abs(d) < .01) { d = .01; b = a + d; }
  return .8 * pow(far * uHaze, 1.25) + .7 * far * uHaze * (exp(-a) - exp(-b)) / d;
}
vec3 airOver(vec3 c) {
  vec3 v = vAt - cameraPosition;
  float far = length(v);
  float f = 1. - exp(-airThick(far));
  return mix(c, skyColor(normalize(vec3(v.x, max(v.y, 0.) * .5 + far * .015, v.z))), f);
}
bool lampKnown = false;
vec3 lampSeen = vec3(0.);
float lampUp = 99.; // 제 땅에서 잰 높이(m)
void lampRead() { // 불빛 그림은 화소마다 한 번만 읽는다
  lampKnown = true;
  vec2 q = (vec2(vAt.x, -vAt.z) - uLampBox.xy) / uLampBox.z;
  if (min(q.x, q.y) < 0. || max(q.x, q.y) > 1.) return;
  vec4 s = textureLod(uLamps, q, 0.);
  lampSeen = s.rgb;
  lampUp = vAt.y - uLampFoot.x - s.a * uLampFoot.y; // 언덕 위의 동네도 제 땅에서 잰 높이로 밝힌다
}
// 해 질 녘의 하늘빛에 곱할 값. 하늘빛은 위에서만 드니 벽은 낮을수록 어둡고, 좁은 골목에서는 바닥까지 어둡고 푸르다. 해가 지는 쪽을 보는 면은 붉고 밝다
vec3 duskLight(vec3 n) {
  if (!lampKnown) lampRead();
  vec3 v = vAt - cameraPosition;
  float lies = max(n.y, 0.), low = 1. - smoothstep(1.2 * lies, mix(9., 4., lies), lampUp); // 땅의 높이는 1m쯤 어긋나므로 바닥은 1.2m까지 똑같이 본다
  float lane = uDusk.w * low * smoothstep(5600., 900., dot(v, v)); // 골목은 눈에서 30~75m까지만
  float lean = dot(n.xz, uDusk.xy) * (1. - .6 * lane) - .6 * uDusk.z * lane;
  return (1. - uDusk.z * mix(.22 * low * (1. - lies), .45, lane)) * (1. + lean * vec3(.26, .14, -.03));
}
vec3 lampLight() {
  if (uNight < .01) return vec3(0.);
  if (!lampKnown) lampRead();
  vec3 l = lampSeen;
  float up = lampUp;
  vec3 pool = l * l * 2.6;
  pool /= 1. + .6 * max(pool.r, max(pool.g, pool.b)); // 등과 간판이 겹친 곳도 하얗게 타지 않게
  return (pool * (1. - smoothstep(2.5, 9., up)) + l * vec3(1., .82, .62) * .11 * exp(-max(up, 0.) * .045)) * uNight; // 마당과 거리의 불빛은 벽을 타고 옅게 번져 오른다
}
// 비에 젖은 바닥. 젖으면 짙어지고, 비스듬히 볼수록 하늘과 건너편 건물이 비치고, 군데군데 물이 고인다. even: 매끈한 정도, dark: 젖었을 때 곱할 밝기
float roofed = 0.; // 지붕, 처마, 다리가 비를 가린 정도. dress가 채운다
vec3 rained(vec3 c, float even, float dark) {
  float fall = smoothstep(.5, 1., uWet) * (1. - roofed);
  if (fall < .01) return c;
  vec3 v = vAt - cameraPosition; float far = length(v); v /= far;
  float pool = smoothstep(.5, .72, texture2D(uNoise, vAt.xz * .031).r * .8 + texture2D(uNoise, vAt.xz * .16).g * .2) * even;
  vec2 lean = (texture2D(uNoise, vAt.xz * .83 + uTime * vec2(.11, .07)).xy - .5) * mix(.075, .022, pool) * smoothstep(45., 4., far);
  vec3 r = reflect(v, normalize(vec3(lean.x, 1., lean.y))); r.y = max(abs(r.y), .03);
  vec3 glass = mix(mirrored(r, -1.), uHorizon * (.55 + .35 * r.y), .45);
  if (uNight > .01 && far < 90.) for (int i = 0; i < 3; i++) { // 가게, 간판, 가로등 높이에 있는 불빛이 바닥에 길게 비친다
    vec2 d = r.xz / r.y * (i == 0 ? 1.6 : i == 1 ? 3.6 : 7.); d *= min(1., 60. / max(length(d), 1.));
    vec2 q = (vec2(vAt.x + d.x, -vAt.z - d.y) - uLampBox.xy) / uLampBox.z;
    if (min(q.x, q.y) < 0. || max(q.x, q.y) > 1.) continue;
    vec3 l = textureLod(uLamps, q, 0.).rgb;
    glass += l * l * .75 * uNight;
  }
  float f = .03 + mix(.42, .97, pool) * pow(1. - clamp(-v.y, 0., 1.), 4.);
  return mix(c * mix(1., mix(dark, dark * .88, pool), fall), glass, clamp(f * even * fall, 0., .92));
}
// 그늘은 하늘빛만 받는 것이 아니라 해가 든 땅과 벽에서 되비친 빛도 받는다. 그 몫을 그늘에만 더한다. 해가 지면 거둔다
vec3 bounced(vec3 n, vec3 hit) {
  float lean = dot(n, uSun), whole = dot(uSunColor, vec3(.333)) * max(lean, .04);
  float shut = 1. - clamp(dot(hit, vec3(.333)) / max(whole, 1e-3), 0., 1.) * smoothstep(0., .15, lean);
  return vec3(1.) + .9 * shut * mix(.45, 1., max(n.y, 0.)) * smoothstep(.02, .2, uSun.y) * smoothstep(.28, .6, dot(uSunColor, vec3(.333))) * vec3(1.1, 1., .86); // 건물 안에서 주인공을 그릴 때는 햇빛을 스무 배 낮추므로 0이 된다
}
vec3 flashLight() {
  vec3 d = vAt - uFlash.xyz;
  return vec3(2.6, 1.7, .8) * uFlash.w / (.5 + dot(d, d));
}
`;

// 재질에 하늘, 안개, 가로등 빛을 붙인다. color는 빛을 받기 전 색, light는 빛을 받은 뒤의 색을 손본다.
// color에서 정해 둘 수 있는 값: bent(결이 기운 면의 방향), open(하늘빛이 드는 정도), sunny(햇빛이 드는 정도).
// light에서 sunHit는 그늘까지 셈한 햇빛의 세기다
export function roofs(map, turn) { // 비가 떨어져 오는 쪽을 덮은 것이 있으면 1
  return /* glsl */ `
float roofOver(vec3 p) {
  vec4 q = ${turn}[0] * vec4(p, 1.);
  vec2 s = vec2(q.x * 2., q.y), e = min(s, 1. - s);
  if (min(e.x, e.y) < .004) { // 또렷한 상자의 바깥
    q = ${turn}[1] * vec4(p, 1.);
    s = vec2(q.x * 2. - 1., q.y); e = min(s, 1. - s);
    if (min(e.x, e.y) < .002) return 0.;
  }
  return 1. - texture(${map}, q.xyz);
}`;
}
const ROOFS = `#include <shadowmap_pars_fragment>
#if defined(USE_SHADOWMAP) && NUM_SUN_LIGHT_SHADOWS > 0
${roofs("sunShadowMap[0]", "sunShadowMatrix")}
#else
float roofOver(vec3 p) { return 0.; }
#endif`;
export function dress(material, name, { uniforms = {}, vertexHead = "", vertex = "", placed = "", head = "", color = "", light = "" } = {}) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, air, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vAt;\n${vertexHead}`)
      .replace("#include <project_vertex>", `${vertex}
        #include <project_vertex>
        vec4 placed = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          placed = instanceMatrix * placed;
        #endif
        vAt = (modelMatrix * placed).xyz;
        ${placed}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${AIR}\nvec3 bent = vec3(0.);\nfloat open = 1., sunny = 1.;\n${head}`)
      .replace("#include <shadowmap_pars_fragment>", light.includes("rained(") ? ROOFS : "#include <shadowmap_pars_fragment>")
      .replace("#include <map_fragment>", `#include <map_fragment>\n${color}`)
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nif (dot(bent, bent) > .01) normal = normalize((viewMatrix * vec4(bent, 0.)).xyz);")
      .replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse *= open;\nif (uDusk.z > .01) reflectedLight.indirectDiffuse *= duskLight((vec4(normal, 0.) * viewMatrix).xyz);\nreflectedLight.directDiffuse *= sunny;\nvec3 sunHit = reflectedLight.directDiffuse / max(diffuseColor.rgb * RECIPROCAL_PI, vec3(1e-3));\nreflectedLight.indirectDiffuse *= bounced((vec4(normal, 0.) * viewMatrix).xyz, sunHit);")
      .replace("#include <opaque_fragment>", `outgoingLight += diffuseColor.rgb * (lampLight() + flashLight());\n${light.includes("rained(") ? "if (uWet > .5) roofed = roofOver(vAt + vec3((texture2D(uNoise, vAt.xz * .21).xy - .5) * .9, .5).xzy);" : ""}\n${light}\noutgoingLight = airOver(outgoingLight);\n#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => name;
  return material;
}

// 이어 붙여도 티가 안 나는 얼룩. 세 채널은 서로 다른 구름무늬, 마지막은 모래알처럼 고운 무늬다
function noise(size = 256) {
  const out = new Uint8Array(size * size * 4);
  let seed = 11;
  const luck = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let channel = 0; channel < 4; channel++) {
    const sum = new Float32Array(size * size);
    for (let cells = channel === 3 ? 64 : 8, weight = channel === 3 ? 1.15 : 1; cells <= (channel === 3 ? 256 : 64); cells *= 2, weight *= 0.55) {
      const grid = Float32Array.from({ length: cells * cells }, luck), step = size / cells;
      for (let y = 0; y < size; y++) {
        const j = Math.floor(y / step), b = y / step - j, v = b * b * (3 - 2 * b), low = j * cells, high = ((j + 1) % cells) * cells;
        for (let x = 0; x < size; x++) {
          const i = Math.floor(x / step), a = x / step - i, u = a * a * (3 - 2 * a), next = (i + 1) % cells;
          sum[y * size + x] += weight * ((grid[low + i] * (1 - u) + grid[low + next] * u) * (1 - v) + (grid[high + i] * (1 - u) + grid[high + next] * u) * v);
        }
      }
    }
    for (let i = 0; i < sum.length; i++) out[i * 4 + channel] = Math.min(255, Math.max(0, (sum[i] / 2.02 - 0.5) * 1.9 * 255 + 127.5));
  }
  const texture = new DataTexture(out, size, size, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export const SHADE = 1; // 그림자를 그릴 때만 보이는 층

// 그림자 지도 두 장: 둘레 (half m)를 또렷하게, 단지 전체를 성기게. 해나 자리가 바뀔 때만 다시 그린다
class StillShadow extends SunLightShadow {
  constructor(size) {
    super();
    this.camera.layers.enable(SHADE);
    this.mapSize.set(size, size);
    // 라이브러리에 맡기면 화소마다 8바이트를 쓴다. 쓰지 않는 색은 한 바이트로, 깊이는 두 바이트(4cm 눈금)로 줄여 미리 만들어 둔다
    this.map = new WebGLRenderTarget(size * 2, size, { format: RedFormat, minFilter: NearestFilter, magFilter: NearestFilter });
    const depth = this.map.depthTexture = new DepthTexture(size * 2, size, UnsignedShortType);
    depth.compareFunction = LessEqualCompare;
    depth.minFilter = depth.magFilter = LinearFilter;
    this.boxes = [{ x: 0, z: 0, half: tier.close }, { x: 0, z: 0, half: 760 }];
    this.bias = -0.0006;
    this.normalBias = 0.12;
    this.radius = 1.6;
    this.autoUpdate = false;
    this._viewports.forEach((v, i) => v.set(i, 0, 1, 1));
  }

  updateMatrices(light) {
    const from = light.position.clone().normalize();
    this.boxes.forEach(({ x, z, half }, i) => {
      const camera = this._cameras[i];
      camera.position.set(x, 0, z).addScaledVector(from, 1500);
      camera.up.set(0, 1, 0);
      camera.lookAt(x, 0, z);
      camera.left = camera.bottom = -half;
      camera.right = camera.top = half;
      camera.near = 200;
      camera.far = 2900;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      this._updateMatrix(camera, this._matrices[i], this._frustums[i], this._viewports[i]);
    });
  }
}

// 라이브러리는 눈에서 떨어진 거리로 두 장을 고르지만, 여기서는 가까운 상자 안이면 또렷한 쪽을 쓴다
const chunk = ShaderChunk.shadowmap_pars_fragment, reader = chunk.indexOf("float getSunShadow("), from = chunk.indexOf("for (", reader), to = chunk.indexOf("return shadow;", from);
if (reader < 0 || from < 0 || to < 0) throw new Error("three.js에서 햇빛 그림자를 읽는 자리를 못 찾았다");
ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, from) + `
    vec4 close = sunShadowMatrix[cascadeOffset] * shadowWorldPosition, wide = sunShadowMatrix[cascadeOffset + 1] * shadowWorldPosition;
    vec2 e = min(vec2(close.x * 2., close.y), vec2(1. - close.x * 2., 1. - close.y));
    float inner = smoothstep(.004, .03, min(e.x, e.y));
    vec2 o = min(vec2(wide.x * 2. - 1., wide.y), vec2(2. - wide.x * 2., 1. - wide.y));
    if (inner < 1. && min(o.x, o.y) > .002)
      shadow = getShadow(shadowMap, sunLightShadow.shadowMapSize, sunLightShadow.shadowIntensity, sunLightShadow.shadowBias, 1., wide);
    if (inner > 0.)
      shadow = mix(shadow, getShadow(shadowMap, sunLightShadow.shadowMapSize, sunLightShadow.shadowIntensity, sunLightShadow.shadowBias * .4, sunLightShadow.shadowRadius, close), inner);
    ` + chunk.slice(to);

// 빛의 세기를 화면의 밝기로 옮기는 곡선. 사진처럼 밝은 곳은 서서히 바래고 그늘은 뭉개지지 않는 AgX에 대비와 채도를 조금 더했다
export const TONE = 5; // three.js의 CustomToneMapping
const curves = ShaderChunk.tonemapping_pars_fragment, film = curves.slice(curves.indexOf("vec3 AgXToneMapping("), curves.indexOf("vec3 NeutralToneMapping("));
const own = film.replace("vec3 AgXToneMapping(", "vec3 CustomToneMapping(").replace("color = agxDefaultContrastApprox( color );", `color = pow(max(agxDefaultContrastApprox(color), 0.), vec3(1.2));
	float grey = dot(color, vec3(.2126, .7152, .0722));
	color = max(grey + 1.26 * (color - grey), 0.);`);
if (!own.includes("grey")) throw new Error("three.js에서 밝기 곡선을 못 찾았다");
ShaderChunk.tonemapping_pars_fragment = curves.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", own);

const SKY = /* glsl */ `
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  vec3 c = skyColor(d);
  float up = max(d.y, 0.);
  // 별과 달
  if (uNight > .3 && uWet < .5) {
    vec2 g = vec2(atan(d.z, d.x) * 90., d.y * 130.);
    float s = hash(floor(g)), near = length(fract(g) - .5);
    c += step(.9955, s) * smoothstep(.2, .0, near) * (uNight - .3) * smoothstep(.15, .6, up) * .4;
    vec3 m = normalize(vec3(.55, .62, .56));
    c += vec3(.95, .93, .85) * smoothstep(.99985, .99992, dot(d, m)) * 1.6 * uNight + vec3(.3, .33, .42) * pow(max(dot(d, m), 0.), 260.) * .5 * uNight;
  }
  vec4 cloud = cloudAt(d, 0.);
  float s = max(dot(d, uSun), 0.);
  c = mix(c, cloud.rgb, cloud.a);
  // 해
  float disc = smoothstep(.99994, .99998, dot(d, uSun));
  c += uSunColor * (disc * 9. + pow(s, 3000.) * .3 + pow(s, 320.) * .022) * (1. - cloud.a * .8) * (1. - uNight);
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Air {
  // clouds: 구름 그림
  constructor(scene, renderer, data, shadowSize, clouds) {
    this.renderer = renderer;
    this.place = data;
    this.tight = this.glanced = this.eased = 0; // 골목이 좁은 정도와, 그것을 잰 때
    air.uNoise.value = soon(noise());
    const puffs = air.uClouds.value = soon(new CanvasTexture(shrink(clouds, tier.cloud)));
    puffs.wrapS = RepeatWrapping;
    puffs.flipY = false; // 그림의 첫 줄이 지평선이다
    this.sun = new SunLight(0xffffff, 3);
    this.sun.shadow.dispose();
    this.sun.shadow = new StillShadow(shadowSize);
    this.sun.castShadow = true;
    air.uRoof.value = this.sun.shadow.map.depthTexture;
    air.uRoofAt.value = this.sun.shadow._matrices;
    this.falling = false; // 비가 와서 그림자 지도가 비를 따라 보는지
    this.fill = new HemisphereLight(0xffffff, 0x888888, 1);
    this.sky = new Mesh(cover(), new ShaderMaterial({
      uniforms: { ...air },
      vertexShader: `varying vec3 vDir; varying vec3 vAt;
        void main() {
          gl_Position = vec4(position.xy, 1., 1.);
          vec4 p = inverse(projectionMatrix) * vec4(position.xy, 1., 1.);
          vDir = (inverse(viewMatrix) * vec4(p.xyz / p.w, 0.)).xyz;
          vAt = vec3(0.);
        }`,
      fragmentShader: `${AIR}\n${SKY}`,
      depthWrite: false,
    }));
    this.sky.frustumCulled = false;
    this.sky.renderOrder = 50; // 다른 것이 가리지 않은 곳에만 칠한다
    scene.add(this.sun, this.fill, this.sky);
  }

  // date: [해, 달, 날], minute: 자정부터 몇 분. shade가 false면 그림자는 그대로 둔다
  set(date, minute, shade = true) {
    const { azimuth, altitude } = sunAt(date, minute, this.place.lat, this.place.lng);
    const high = altitude / RAD;
    let i = 0;
    while (i < HOURS.length - 2 && high > HOURS[i + 1][0]) i++;
    const a = HOURS[i], b = HOURS[i + 1], t = Math.min(1, Math.max(0, (high - a[0]) / (b[0] - a[0])));
    const color = (k) => new Color(a[k]).lerp(new Color(b[k]), t), value = (k) => a[k] + (b[k] - a[k]) * t;
    const day = high > -3;
    const beam = air.uSun.value.set(Math.sin(azimuth) * Math.cos(altitude), Math.sin(altitude), -Math.cos(azimuth) * Math.cos(altitude));
    air.uZenith.value.copy(color(1));
    air.uHorizon.value.copy(color(2));
    air.uGlow.value.copy(color(3));
    air.uSunColor.value.copy(color(4)).multiplyScalar(day ? value(5) : 0);
    air.uNight.value = Math.min(1, Math.max(0, (2 - high) / 9));
    air.uSunTurn.value = azimuth;
    const dusk = slide(12, 5, high), warm = dusk * slide(-8, -2, high); // 해가 12도 밑으로 내려오면 들기 시작해 5도에서 다 들고, 밤에는 옅게 남는다
    Object.assign(air.uDusk.value, { x: Math.sin(azimuth) * warm, y: -Math.cos(azimuth) * warm, z: dusk * (1 - 0.75 * slide(-4, -10, high)) });
    // 구름의 해 받는 쪽은 햇빛 색, 그늘진 쪽은 하늘빛이 감돈다
    air.uCloudDim.value.copy(color(9));
    air.uCloudLit.value.copy(color(4)).lerp(new Color(0xffffff), 0.35).multiplyScalar(Math.max(0.05, Math.min(1.25, 0.2 + value(5) * 0.24)) * (1 - air.uNight.value * 0.75)).add(color(2).multiplyScalar(0.12));
    const clock = minute / 60;
    air.uLit.value = air.uNight.value * (clock > 23 || clock < 5 ? 0.2 : clock > 22 ? 0.42 : 0.6);
    // 밤에는 달이 비춘다
    this.sun.position.copy(day ? beam : new Vector3(0.55, 0.62, 0.56));
    if (day && this.sun.position.y < 0.02) this.sun.position.y = 0.02;
    this.sun.color.copy(color(4));
    this.sun.intensity = value(5);
    this.fill.color.copy(color(1).lerp(color(2), 0.72)).lerp(new Color(0xffffff), 0.22 * (1 - air.uNight.value));
    const { r, g, b: blue } = this.fill.color, grey = r * 0.3 + g * 0.59 + blue * 0.11;
    this.fill.color.lerp(new Color(grey, grey, grey), 0.45 * (1 - air.uNight.value)); // 사람 눈과 사진은 그늘의 푸른빛을 덜어 낸다
    this.fill.color.add(new Color(0.25, 0.222, 0.2).multiplyScalar(air.uNight.value)); // 구름에 되비친 도시의 불빛
    this.fill.groundColor.copy(color(7));
    this.fill.intensity = value(6);
    const wet = slide(0, 0.55, air.uWet.value), falling = air.uWet.value >= 0.5; // 구름이 해를 다 가린 다음에 비가 오므로, 그림자 지도를 돌려도 해 그림자가 튀지 않는다
    if (falling !== this.falling) { this.falling = falling; shade = true; }
    if (falling) this.sun.position.set(-1.5, 9.7, 1.1); // 빗줄기(tour-rain.js의 drop)가 떨어져 오는 쪽
    if (wet > 0) { // 비구름이 하늘을 덮는다. 해는 거의 가려지고 빛은 온 하늘에서 고르게 온다
      const far = air.uHorizon.value, low = 0.42 + 0.58 * Math.min(1, Math.max(0, (high + 4) / 30)), g = (far.r * 0.3 + far.g * 0.59 + far.b * 0.11) * 0.74 * low, city = new Color(0.05, 0.038, 0.03);
      const cloud = (k, t) => new Color(g * 0.95 * k, g * k, g * 1.06 * k).lerp(city, t * air.uNight.value);
      const [rim, top, lit, dim] = [cloud(1, 0.35), cloud(0.72, 0.2), cloud(0.94, 0.3), cloud(0.76, 0.25)];
      air.uHorizon.value.lerp(rim, 0.92 * wet);
      air.uZenith.value.lerp(top, 0.97 * wet);
      air.uCloudLit.value.lerp(lit, 0.985 * wet);
      air.uCloudDim.value.lerp(dim, 0.985 * wet);
      air.uGlow.value.multiplyScalar(1 - wet);
      air.uSunColor.value.multiplyScalar(1 - 0.95 * wet);
      this.sun.intensity *= 1 - 0.985 * wet;
      const { color } = this.fill, light = color.r * 0.3 + color.g * 0.59 + color.b * 0.11;
      color.lerp(new Color(light * 0.97, light, light * 1.04), 0.8 * wet);
      this.fill.intensity *= 1 + (1.5 * low - 1) * wet * (1 - air.uNight.value);
    }
    air.uHaze.value = (1 + 2.6 * wet) / 7000;
    this.renderer.toneMappingExposure = this.bright = value(8) * 1.5;
    this.altitude = high;
    this.azimuth = ((azimuth / RAD) % 360 + 360) % 360;
    if (shade) this.shadows();
  }

  // 오후에 해가 이 높이(도)까지 내려오는 때(자정부터 몇 분)
  when(date, high) {
    let minute = 750;
    while (minute < 1430 && sunAt(date, minute, this.place.lat, this.place.lng).altitude / RAD > high) minute += 5;
    return minute;
  }

  // 그림자를 다음 그리기에서 새로 만든다. 자리를 주면 또렷한 그림자를 그 둘레로 옮긴다
  shadows(x, z) {
    const { boxes } = this.sun.shadow;
    if (x !== undefined) Object.assign(boxes[0], { x, z });
    this.sun.shadow.needsUpdate = true;
  }

  // 해 질 녘에 눈이 선 골목이 얼마나 좁은지 살핀다. free(x, y)는 그쪽 벽까지의 거리(m)이고, 하늘에 떠 있으면 주지 않는다
  narrow(time, free) {
    const d = air.uDusk.value, dt = Math.min(0.3, Math.max(0, time - this.eased));
    this.eased = time;
    if (d.z < 0.01) return; // 낮에는 재지 않는다
    if (Math.abs(time - this.glanced) > 0.35) {
      this.glanced = time;
      const wide = free ? Math.min(...[[1, 0], [0.707, 0.707], [0, 1], [-0.707, 0.707]].map(([x, y]) => free(x, y) + free(-x, -y))) : 99; // 네 방향으로 잰 폭 가운데 가장 좁은 것
      this.tight = slide(16, 6, wide);
    }
    d.w += (this.tight - d.w) * Math.min(1, dt * 1.6);
    this.renderer.toneMappingExposure = this.bright * (1 + 0.18 * d.z * d.w); // 어두운 골목에 들어서면 눈이 익는다
  }

  // 또렷한 그림자 상자에서 벗어났으면 옮긴다
  follow(x, z) {
    const box = this.sun.shadow.boxes[0];
    if (Math.hypot(x - box.x, z - box.z) > box.half * 0.42) this.shadows(x, z);
  }

  dispose() {
    air.uRoof.value = null;
    this.sun.shadow.map.depthTexture.dispose();
    air.uNoise.value?.dispose();
    air.uClouds.value?.dispose();
    air.uLamps.value?.dispose();
    this.sun.dispose();
    this.sky.geometry.dispose();
    this.sky.material.dispose();
  }
}
