// Raemian One Bailey 3D (임장2) — Atmospheric Sky, Lighting Moods & PBR-Inspired Custom Shaders
// Uses only exports bundled in ../vendor/three.js?v=188 (zero external CDNs, strict CSP safe).
import {
  BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, HemisphereLight,
  LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, RepeatWrapping,
  RGBAFormat, ShaderMaterial, SunLight, Vector2, Vector3,
} from "../vendor/three.js?v=188";

export const rgb = (hex) => {
  const c = new Color(hex);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};

// 4 Cinematic Moods — Default: Golden Hour (instant photorealistic Banpo warmth!)
export const MOODS = {
  golden: {
    id: "golden",
    label: "골든아워",
    short: "석양",
    sunAz: 244,   // WSW low dramatic afternoon sun glinting off curtainwall & Han River
    sunAlt: 15.5,
    zenith: "#2557A7",
    horizon: "#F2B980",
    glow: "#FF7B33",
    sunColor: "#FFC68A",
    sunInt: 3.9,
    hemiSky: "#A8C6E8",
    hemiGround: "#7D6856",
    hemiInt: 1.55,
    night: 0.08,
    lit: 0.22,
    rain: 0.0,
    haze: 1 / 5600,
    exposure: 1.02,
  },
  noon: {
    id: "noon",
    label: "맑은 한낮",
    short: "낮",
    sunAz: 175,
    sunAlt: 54,
    zenith: "#1E5CB8",
    horizon: "#C2DDF4",
    glow: "#FFE6C2",
    sunColor: "#FFF5E4",
    sunInt: 4.1,
    hemiSky: "#C4DFF7",
    hemiGround: "#8E8476",
    hemiInt: 1.85,
    night: 0.0,
    lit: 0.0,
    rain: 0.0,
    haze: 1 / 7800,
    exposure: 0.94,
  },
  night: {
    id: "night",
    label: "반포 야경",
    short: "야경",
    sunAz: 215,
    sunAlt: -14,
    zenith: "#060C1D",
    horizon: "#1A2948",
    glow: "#3B4A70",
    sunColor: "#8EAEE8",
    sunInt: 0.55,
    hemiSky: "#304875",
    hemiGround: "#1A1E2A",
    hemiInt: 0.72,
    night: 1.0,
    lit: 0.72,
    rain: 0.0,
    haze: 1 / 5200,
    exposure: 1.38,
  },
  rain: {
    id: "rain",
    label: "비 오는 날",
    short: "비",
    sunAz: 210,
    sunAlt: 26,
    zenith: "#3D4B5E",
    horizon: "#8D9AA8",
    glow: "#A2AEBA",
    sunColor: "#CFD8E0",
    sunInt: 1.35,
    hemiSky: "#94A4B6",
    hemiGround: "#4D545E",
    hemiInt: 1.65,
    night: 0.22,
    lit: 0.42,
    rain: 1.0,
    haze: 1 / 2400,
    exposure: 0.98,
  },
};

export const MOOD_ORDER = ["golden", "noon", "night", "rain"];

// Seamless 4-channel multi-octave tileable procedural noise (clouds, granite, ripples, micro-grain)
function createNoiseTexture(size = 256) {
  const out = new Uint8Array(size * size * 4);
  let seed = 29;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let ch = 0; ch < 4; ch++) {
    const sum = new Float32Array(size * size);
    const startCell = ch === 3 ? 64 : 8;
    const maxCell = ch === 3 ? 256 : 64;
    for (let cells = startCell, w = ch === 3 ? 1.15 : 1.0; cells <= maxCell; cells *= 2, w *= 0.55) {
      const grid = Float32Array.from({ length: cells * cells }, rand);
      const step = size / cells;
      for (let y = 0; y < size; y++) {
        const j = Math.floor(y / step);
        const b = y / step - j;
        const v = b * b * (3 - 2 * b);
        const row0 = j * cells;
        const row1 = ((j + 1) % cells) * cells;
        for (let x = 0; x < size; x++) {
          const i = Math.floor(x / step);
          const a = x / step - i;
          const u = a * a * (3 - 2 * a);
          const i1 = (i + 1) % cells;
          const n0 = grid[row0 + i] * (1 - u) + grid[row0 + i1] * u;
          const n1 = grid[row1 + i] * (1 - u) + grid[row1 + i1] * u;
          sum[y * size + x] += w * (n0 * (1 - v) + n1 * v);
        }
      }
    }
    for (let i = 0; i < sum.length; i++) {
      out[i * 4 + ch] = Math.min(255, Math.max(0, Math.round((sum[i] / 2.02 - 0.5) * 1.9 * 255 + 127.5)));
    }
  }
  const tex = new DataTexture(out, size, size, RGBAFormat);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function createEnvUniforms() {
  return {
    uSun: { value: new Vector3(0.6, 0.3, 0.7) },
    uSunColor: { value: new Color("#FFC68A") },
    uZenith: { value: new Color("#2557A7") },
    uHorizon: { value: new Color("#F2B980") },
    uGlow: { value: new Color("#FF7B33") },
    uNight: { value: 0.08 },
    uLit: { value: 0.22 },
    uRain: { value: 0.0 },
    uTime: { value: 0.0 },
    uHaze: { value: 1 / 5600 },
    uNoise: { value: createNoiseTexture(256) },
    uHeadPos: { value: new Vector3(372, -100, 0) },
    uHeadDir: { value: new Vector3(0, 0, -1) },
    uHeadOn: { value: 0.0 },
  };
}

export const ENV_GLSL = /* glsl */ `
uniform vec3 uSun, uSunColor, uZenith, uHorizon, uGlow, uHeadPos, uHeadDir;
uniform float uNight, uLit, uRain, uTime, uHaze, uHeadOn;
uniform sampler2D uNoise;
varying vec3 vWPos;

float bHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float bBand(float x, float a, float b, float w) {
  vec2 e = vec2(x - w * 0.5, x + w * 0.5);
  vec2 i = floor(e) * (b - a) + clamp(fract(e) - a, 0.0, b - a);
  return clamp((i.y - i.x) / max(w, 1e-4), 0.0, 1.0);
}

vec3 bSkyColor(vec3 d) {
  float up = max(d.y, 0.0);
  vec3 c = mix(uHorizon, uZenith, pow(up, 0.50));
  float s = max(dot(d, uSun), 0.0);
  c += uGlow * (pow(s, 4.5) * 0.42 * pow(1.0 - up, 2.8) + pow(s, 36.0) * 0.55) * (1.0 - uRain * 0.78);
  return c * (1.0 - 0.42 * smoothstep(0.0, -0.25, d.y));
}

vec3 bFogOver(vec3 c) {
  vec3 v = vWPos - cameraPosition;
  float dist = length(v);
  float f = 1.0 - exp(-pow(dist * uHaze, 1.22));
  vec3 fogCol = bSkyColor(normalize(vec3(v.x, max(v.y, 0.0) * 0.45 + dist * 0.018, v.z)));
  return mix(c, fogCol, clamp(f, 0.0, 0.96));
}

// Kickboard bright LED headlight spotlight on ground & nearby props
vec3 bHeadlight(vec3 baseCol) {
  if (uHeadOn < 0.05) return vec3(0.0);
  vec3 toP = vWPos - uHeadPos;
  float dist = length(toP);
  if (dist > 28.0 || dist < 0.2) return vec3(0.0);
  float cone = smoothstep(0.68, 0.94, dot(toP / dist, uHeadDir));
  float att = 1.0 / (1.0 + dist * dist * 0.045);
  return baseCol * vec3(0.92, 0.97, 1.0) * cone * att * uHeadOn * (0.45 + 1.45 * uNight + 0.5 * uRain);
}
`;

export function enhanceMaterial(mat, env, key, { uniforms = {}, vHead = "", vBody = "", fHead = "", fColor = "", fLight = "" } = {}) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, env, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vWPos;\n${vHead}`)
      .replace("#include <project_vertex>", `${vBody}
        #include <project_vertex>
        vec4 bPlaced = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          bPlaced = instanceMatrix * bPlaced;
        #endif
        vWPos = (modelMatrix * bPlaced).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${ENV_GLSL}\n${fHead}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n${fColor}`)
      .replace("#include <opaque_fragment>", `outgoingLight += bHeadlight(diffuseColor.rgb);\n${fLight}\noutgoingLight = bFogOver(outgoingLight);\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `bailey2_${key}`;
  return mat;
}

const SKY_FRAG = /* glsl */ `
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  vec3 c = bSkyColor(d);
  float up = max(d.y, 0.0);

  // Twinkling night starfield + crisp crescent moon
  if (uNight > 0.25 && uRain < 0.5) {
    vec2 g = vec2(atan(d.z, d.x) * 95.0, d.y * 135.0);
    float s = bHash(floor(g));
    float nr = length(fract(g) - 0.5);
    float tw = 0.65 + 0.35 * sin(uTime * 2.5 + s * 60.0);
    c += step(0.984, s) * smoothstep(0.22, 0.0, nr) * (uNight - 0.25) * smoothstep(0.10, 0.45, up) * 0.7 * tw;
    vec3 mDir = normalize(vec3(0.48, 0.56, 0.62));
    c += vec3(0.96, 0.94, 0.86) * smoothstep(0.99982, 0.99991, dot(d, mDir)) * 1.8 * uNight;
    c += vec3(0.28, 0.35, 0.52) * pow(max(dot(d, mDir), 0.0), 180.0) * 0.45 * uNight;
  }

  // Multi-octave backlit drifting Seoul clouds
  vec2 q = d.xz / (up + 0.15) * 0.052 + vec2(uTime * 0.00055, uTime * 0.00018);
  float n1 = texture2D(uNoise, q).r;
  float n2 = texture2D(uNoise, q * 2.6 + vec2(0.31, -0.17)).g;
  float n3 = texture2D(uNoise, q * 6.8 + vec2(-0.5, 0.4)).b;
  float puff = n1 * 0.58 + n2 * 0.29 + n3 * 0.13;
  float covLow = mix(0.49, 0.26, uRain);
  float cloud = smoothstep(covLow, covLow + 0.28, puff) * smoothstep(0.015, 0.20, up);
  float sunDot = max(dot(d, uSun), 0.0);
  vec3 cloudBase = mix(uHorizon * 1.1, vec3(1.0), 0.38) * mix(1.0, 0.58, uRain);
  vec3 cloudRim = uGlow * pow(sunDot, 5.0) * 1.35 * (1.0 - uRain * 0.85);
  c = mix(c, (cloudBase + cloudRim) * (1.0 - uNight * 0.84), cloud * mix(0.74, 0.92, uRain));

  // Solar disc & atmospheric corona
  float disc = smoothstep(0.99990, 0.99997, sunDot);
  c += uSunColor * (disc * 8.5 + pow(sunDot, 1600.0) * 0.45 + pow(sunDot, 180.0) * 0.04) * (1.0 - cloud * 0.82) * (1.0 - uNight) * (1.0 - uRain);

  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export class SkyRig {
  constructor(scene, renderer, env) {
    this.scene = scene;
    this.renderer = renderer;
    this.env = env;

    this.sun = new SunLight(0xffffff, 3.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 0.5;
    this.sun.shadow.camera.far = 520;
    this.sun.shadow.bias = -0.00055;
    this.sun.shadow.normalBias = 0.09;
    this.sun.shadow.radius = 1.8;

    this.hemi = new HemisphereLight(0xa8c6e8, 0x7d6856, 1.55);

    const tri = new BufferGeometry();
    tri.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.skyMesh = new Mesh(tri, new ShaderMaterial({
      uniforms: env,
      vertexShader: `
        varying vec3 vDir; varying vec3 vWPos;
        void main() {
          gl_Position = vec4(position.xy, 1.0, 1.0);
          vec4 p = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
          vDir = (inverse(viewMatrix) * vec4(p.xyz / p.w, 0.0)).xyz;
          vWPos = vec3(0.0);
        }`,
      fragmentShader: `${ENV_GLSL}\n${SKY_FRAG}`,
      depthWrite: false,
    }));
    this.skyMesh.frustumCulled = false;
    this.skyMesh.renderOrder = 50;

    scene.add(this.sun, this.hemi, this.skyMesh);
    this.moodId = "golden";
    this.applyMood("golden");
  }

  applyMood(id) {
    const m = MOODS[id] || MOODS.golden;
    this.moodId = m.id;
    const rad = Math.PI / 180;
    const az = m.sunAz * rad;
    const alt = m.sunAlt * rad;
    const dir = new Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt)).normalize();

    this.env.uSun.value.copy(dir);
    this.env.uZenith.value.set(m.zenith);
    this.env.uHorizon.value.set(m.horizon);
    this.env.uGlow.value.set(m.glow);
    this.env.uSunColor.value.set(m.sunColor).multiplyScalar(m.sunInt * 0.72);
    this.env.uNight.value = m.night;
    this.env.uLit.value = m.lit;
    this.env.uRain.value = m.rain;
    this.env.uHaze.value = m.haze;

    // Moon shines from upper-south-east at night so shadows stay sculpted
    if (m.sunAlt < 0) {
      this.sun.position.set(0.48, 0.56, 0.62);
    } else {
      this.sun.position.copy(dir);
    }
    this.sun.color.set(m.sunColor);
    this.sun.intensity = m.sunInt;
    this.hemi.color.set(m.hemiSky);
    this.hemi.groundColor.set(m.hemiGround);
    this.hemi.intensity = m.hemiInt;
    this.renderer.toneMappingExposure = m.exposure;
    return m;
  }

  dispose() {
    this.skyMesh.geometry.dispose();
    this.skyMesh.material.dispose();
    this.sun.shadow.dispose();
  }
}

// ── Raemian One Bailey Hero Curtainwall + Titanium/Champagne-Gold Louver Shader ──
export function createBaileyTowerMaterial(env) {
  const fHead = /* glsl */ `
    varying vec4 vWall, vLook;
    varying vec3 vFace;
    float bGlass = 0.0;
    float bMetal = 0.0;
    float bGlow = 0.0;
    vec3 bInterior = vec3(0.0);

    vec3 bRoomParallax(vec2 at, vec2 sz, vec3 ray, float seed, float lit) {
      vec3 inv = 1.0 / (abs(ray) + 1e-4);
      float tx = (ray.x > 0.0 ? sz.x - at.x : at.x) * inv.x;
      float ty = (ray.y > 0.0 ? sz.y - at.y : at.y) * inv.y;
      float tz = 4.6 * inv.z;
      float t = min(min(tx, ty), tz);
      vec3 hit = vec3(at, 0.0) + ray * t;
      vec3 col = t == ty
        ? (ray.y > 0.0 ? vec3(0.84, 0.82, 0.78) : ${rgb("#8D6D4E")})
        : mix(vec3(0.76, 0.73, 0.68), vec3(0.62, 0.64, 0.66), step(0.55, seed)) * (t == tz ? 0.92 : 0.82);
      // Luxury warm recessed ceiling cove lighting
      vec3 lampP = vec3(sz.x * 0.5, sz.y - 0.12, 2.2) - hit;
      float glow = lit * (0.65 + 1.35 / (0.65 + dot(lampP, lampP)));
      vec3 warm = mix(vec3(1.0, 0.79, 0.52), vec3(0.95, 0.97, 1.0), step(0.78, seed));
      return col * (warm * glow * 0.78 + (uHorizon * 0.34 + uSunColor * 0.03) * exp(-hit.z * 0.4) * (1.0 - uNight * 0.88));
    }
  `;

  const fColor = /* glsl */ `
    int kind = int(vLook.w + 0.5);
    float dist = distance(cameraPosition, vWPos);
    vec2 px = fwidth(vWall.xy);
    float grain = texture2D(uNoise, vWall.xy * 0.042).r;
    float micro = texture2D(uNoise, vWall.xy * 0.55).g;

    // Raemian One Bailey flagship palette: Champagne Gold, Dark Titanium Bronze, Cool Silver Stone
    vec3 champagne = ${rgb("#CBB799")};
    vec3 titanium = ${rgb("#3B3D42")};
    vec3 bronze = ${rgb("#685748")};
    vec3 stone = ${rgb("#CFC7BA")};
    vec3 skin = champagne;

    if (kind == 0) {
      // Curtainwall Look Residential Facade
      float bays = max(1.0, floor(vWall.z / 3.4 + 0.5));
      float wide = vWall.z / bays;
      float x = vWall.x / wide;
      float y = (vWall.y - 3.6) / 3.15;
      float wx = max(px.x / wide, 1e-4);
      float wy = max(px.y / 3.15, 1e-4);
      float blur = smoothstep(0.22, 0.95, max(wx, wy));
      float bayId = vLook.x * 17.0 + floor(x);
      float fl = floor(y);
      vec2 f = vec2(fract(x), fract(y));

      if (vWall.y < 3.6) {
        // 1F Grand Stone Podium (large natural honed travertine granite slabs)
        vec2 sq = vec2(vWall.x / 1.5 + 0.5 * mod(floor(vWall.y / 0.75), 2.0), vWall.y / 0.75);
        float jt = 1.0 - bBand(sq.x, 0.015, 0.985, px.x / 1.5 + 1e-4) * bBand(sq.y, 0.02, 0.98, px.y / 0.75 + 1e-4);
        skin = mix(${rgb("#A89E90")}, ${rgb("#C5BCAE")}, bHash(floor(sq))) * (1.0 - jt * 0.35 * exp(-dist / 90.0));
        // Warm architectural lobby glow strip along upper podium trim
        float trim = bBand(vWall.y, 3.32, 3.56, px.y + 1e-4);
        skin = mix(skin, champagne * 1.15, trim);
        bMetal = trim * 0.8;
        bGlow = bBand(vWall.y, 3.24, 3.33, px.y + 1e-4) * (0.25 + uNight * 1.4);
      } else {
        // Upper floors: Sleek One Bailey Curtainwall Glass + Champagne-Gold Vertical Fins
        float mullion = 1.0 - bBand(f.x, 0.06, 0.94, wx);
        float spandrel = bBand(f.y, 0.0, 0.16, wy);
        float accentFin = 1.0 - bBand(fract(x * 0.5), 0.04, 0.96, wx * 0.5);
        skin = mix(titanium, champagne, max(accentFin * 0.9, spandrel * 0.35));
        bMetal = max(mullion, spandrel) * 0.75;

        float isGlass = bBand(f.x, 0.06, 0.94, wx) * bBand(f.y, 0.16, 0.95, wy);
        // Subtle window divider line
        isGlass *= 1.0 - bBand(f.x, 0.485, 0.515, wx) * 0.85;
        bGlass = clamp(isGlass, 0.0, 1.0);

        float seed = bHash(vec2(bayId * 1.37, fl * 2.13 + vLook.y));
        float lit = mix(step(1.0 - (uLit + 0.06), bHash(vec2(fl * 1.7 + vLook.y, bayId * 0.9))), uLit, blur);
        vec3 plainInt = vec3(0.038, 0.048, 0.062) + vec3(1.0, 0.80, 0.52) * lit * 0.65;
        if (dist < 210.0 && blur < 0.95 && bGlass > 0.05) {
          vec3 n = normalize(vFace);
          vec3 v = normalize(vWPos - cameraPosition);
          vec3 along = vec3(n.z, 0.0, -n.x);
          bInterior = bRoomParallax(vec2(f.x * wide, f.y * 3.15), vec2(wide, 3.0), vec3(dot(v, along), v.y, max(-dot(v, n), 0.04)), seed, lit);
          // Luxury sheer curtains
          float curt = smoothstep(0.18, 0.04, min(f.x - 0.06, 0.94 - f.x)) * step(0.38, seed);
          bInterior = mix(bInterior, vec3(0.75, 0.72, 0.68) * (0.3 + lit * 0.5), curt * 0.65);
          bInterior = mix(bInterior, plainInt, max(blur, smoothstep(130.0, 210.0, dist)));
        } else {
          bInterior = plainInt;
        }
        // Subtle horizontal gold architectural band every 5 floors (One Bailey rhythm)
        float band5 = step(4.5, mod(fl, 5.0)) * spandrel;
        skin = mix(skin, champagne * 1.15, band5 * 0.8);
      }
    } else if (kind == 1) {
      // Metallic Champagne-Gold Architectural Crown / Louver Fins
      float louver = bBand(fract(vWall.x / 0.85), 0.0, 0.48, px.x / 0.85 + 1e-4);
      skin = mix(bronze, champagne * 1.2, louver);
      bMetal = 0.88;
      // Glowing linear crown LED accent at dusk & night!
      float led = bBand(vWall.y, vWall.w - 0.55, vWall.w - 0.12, px.y + 1e-4) + bBand(vWall.y, 0.1, 0.45, px.y + 1e-4) * 0.5;
      bGlow = clamp(led, 0.0, 1.0) * (0.35 + uNight * 2.1);
    } else if (kind == 2) {
      // Penthouse Roof Deck
      skin = mix(${rgb("#6A6D72")}, ${rgb("#8A8D92")}, grain);
    } else if (kind == 3) {
      // Grand Sky Bridge & Gate Architectural Bronze/Gold
      skin = mix(titanium, champagne, 0.58);
      bMetal = 0.92;
      bGlow = bBand(vWall.y, 0.0, 0.22, px.y + 1e-4) * (0.4 + uNight * 1.9);
    } else if (kind == 4) {
      // High-gloss Panoramic Sky Bridge / Tea House Glass
      skin = ${rgb("#1C2C3B")};
      bGlass = 0.94;
      bInterior = mix(vec3(0.10, 0.12, 0.16), vec3(1.0, 0.82, 0.55) * 0.85, 0.35 + uNight * 0.65);
    } else if (kind == 5) {
      // One Bailey Square luxury retail facade
      skin = mix(stone, champagne, 0.35);
      if (vWall.y < 4.5) {
        float shop = bBand(fract(vWall.x / 5.4), 0.07, 0.93, px.x / 5.4 + 1e-4) * bBand(vWall.y, 0.3, 3.8, px.y + 1e-4);
        bGlass = shop;
        bInterior = vec3(0.18, 0.15, 0.12) + vec3(1.0, 0.84, 0.58) * (0.35 + uNight * 0.95);
        float fascia = bBand(vWall.y, 3.9, 4.45, px.y + 1e-4);
        skin = mix(skin, titanium, fascia);
        bGlow = fascia * (0.25 + uNight * 1.1) * bBand(fract(vWall.x / 5.4), 0.18, 0.82, px.x / 5.4 + 1e-4);
      }
    }

    skin *= mix(0.94, 1.06, grain) * mix(0.96, 1.03, micro);
    // Ground ambient occlusion darkening near base
    if (kind != 2) skin *= mix(0.76, 1.0, smoothstep(-0.3, 4.5, vWPos.y));
    diffuseColor.rgb = skin;
  `;

  const fLight = /* glsl */ `
    vec3 V = normalize(cameraPosition - vWPos);
    vec3 N = normalize(vFace);
    vec3 R = reflect(-V, N);
    vec3 H = normalize(V + uSun);
    float NoV = max(dot(N, V), 0.0);
    float NoH = max(dot(N, H), 0.0);

    // Specular metallic sheen on titanium & champagne-gold louvers
    if (bMetal > 0.05) {
      float specM = pow(NoH, 48.0) * (1.0 - uNight * 0.8) * (1.0 - uRain * 0.6);
      vec3 envR = bSkyColor(normalize(vec3(R.x, abs(R.y) + 0.04, R.z)));
      outgoingLight = mix(outgoingLight, envR * diffuseColor.rgb * 1.4, bMetal * (0.14 + 0.36 * pow(1.0 - NoV, 3.0)));
      outgoingLight += uSunColor * diffuseColor.rgb * specM * bMetal * 0.85;
    }

    // Crisp Fresnel Curtainwall Glass Reflection + Sun Glint!
    if (bGlass > 0.01) {
      float fres = 0.12 + 0.88 * pow(1.0 - NoV, 3.8);
      vec3 skyRef = bSkyColor(normalize(vec3(R.x, abs(R.y) + 0.03, R.z)));
      vec3 glassCol = mix(bInterior, skyRef * mix(0.95, 0.72, uRain), clamp(fres, 0.0, 0.94));
      glassCol += uSunColor * pow(NoH, 220.0) * 1.9 * (1.0 - uNight) * (1.0 - uRain * 0.85);
      outgoingLight = mix(outgoingLight, glassCol, bGlass);
    }

    // Architectural LED warm-gold glow strips
    if (bGlow > 0.01) {
      outgoingLight += vec3(1.0, 0.84, 0.56) * bGlow;
    }
  `;

  return enhanceMaterial(new MeshLambertMaterial(), env, "bailey-tower", {
    vHead: `attribute vec4 aWall, aLook; varying vec4 vWall, vLook; varying vec3 vFace;`,
    vBody: `vWall = aWall; vLook = aLook; vFace = normal;`,
    fHead,
    fColor,
    fLight,
  });
}

// ── Realistic Ground + Wet Rain Asphalt + Shimmering Han River Water Shader ──
export function createGroundMaterial(env, sheets) {
  const uniforms = {
    uTurn: { value: new Vector2(1, 0) },
  };
  sheets.forEach((s, i) => {
    uniforms[`uLand${i}`] = { value: s.colorTex };
    uniforms[`uKind${i}`] = { value: s.kindTex };
    uniforms[`uBox${i}`] = { value: new Vector3(...s.box) };
  });

  const fHead = /* glsl */ `
    uniform sampler2D uLand0, uLand1, uLand2, uKind0, uKind1, uKind2;
    uniform vec3 uBox0, uBox1, uBox2;
    uniform vec2 uTurn;
    float gWater = 0.0;
    float gPaved = 0.0;
    float gRoad = 0.0;
    float gRim(vec2 q) { vec2 e = min(q, 1.0 - q); return min(e.x, e.y); }
  `;

  const fColor = /* glsl */ `
    vec2 p = vec2(vWPos.x, -vWPos.z);
    float dist = distance(cameraPosition, vWPos);
    vec2 gx = dFdx(p), gy = dFdy(p);
    vec2 q0 = (p - uBox0.xy) / uBox0.z;
    vec2 q1 = (p - uBox1.xy) / uBox1.z;
    vec2 q2 = (p - uBox2.xy) / uBox2.z;
    float in0 = smoothstep(0.001, 0.014, gRim(q0));
    float in1 = smoothstep(0.0, 0.02, gRim(q1));
    float in2 = smoothstep(0.0, 0.02, gRim(q2));

    vec3 land = ${rgb("#9EA09C")};
    vec3 k = vec3(0.0, 1.0, 0.0);
    if (in1 < 1.0 && in2 > 0.0) {
      land = mix(land, textureGrad(uLand2, q2, gx / uBox2.z, gy / uBox2.z).rgb, in2);
      k = mix(k, textureGrad(uKind2, q2, gx / uBox2.z, gy / uBox2.z).rgb, in2);
    }
    if (in0 < 1.0 && in1 > 0.0) {
      land = mix(land, textureGrad(uLand1, q1, gx / uBox1.z, gy / uBox1.z).rgb, in1);
      k = mix(k, textureGrad(uKind1, q1, gx / uBox1.z, gy / uBox1.z).rgb, in1);
    }
    if (in0 > 0.0) {
      land = mix(land, textureGrad(uLand0, q0, gx / uBox0.z, gy / uBox0.z).rgb, in0);
      k = mix(k, textureGrad(uKind0, q0, gx / uBox0.z, gy / uBox0.z).rgb, in0);
    }

    vec3 soft = max(fwidth(k) * 0.75, 0.03);
    k = smoothstep(0.5 - soft, 0.5 + soft, k);
    gWater = k.r;
    float turf = k.b * (1.0 - k.r);
    gPaved = k.g * (1.0 - k.b) * (1.0 - k.r);
    gRoad = (1.0 - gWater) * (1.0 - turf) * (1.0 - gPaved);

    float near = exp(-dist / 26.0);
    float mid = exp(-dist / 135.0);
    vec2 rotP = mat2(0.8, 0.6, -0.6, 0.8) * p;
    vec4 n1 = texture2D(uNoise, p * 0.015);
    vec4 n2 = texture2D(uNoise, p * 0.12);
    vec4 n3 = texture2D(uNoise, rotP * 0.42);
    vec4 gr = texture2D(uNoise, p * 0.92);
    float speck = (gr.a - 0.5) * near;

    // Lush layered Korean landscaping grass
    vec3 grass = land * mix(vec3(0.56, 0.68, 0.46), vec3(1.12, 1.08, 0.88), n1.r * 0.35 + n2.g * 0.35 + n3.b * 0.30) * (1.0 + speck * 1.15);

    // Designer granite plaza block paving (Raemian One Bailey luxury walkway)
    vec2 s = vec2(dot(p, uTurn), dot(p, vec2(-uTurn.y, uTurn.x)));
    vec2 t = vec2(s.x / 0.65 + 0.5 * mod(floor(s.y / 0.35), 2.0), s.y / 0.35);
    vec2 tw = vec2(fwidth(s.x) / 0.65, fwidth(s.y) / 0.35) + 1e-4;
    float joint = 1.0 - bBand(t.x, 0.018, 0.982, tw.x) * bBand(t.y, 0.025, 0.975, tw.y);
    vec3 tile = land * (1.0 + (bHash(floor(t)) - 0.5) * 0.16 * mid) * (1.0 - joint * 0.36 * mid) * mix(0.92, 1.08, n2.r) * (1.0 + speck * 0.35);

    // Realistic grained dark asphalt (darkens further when wet in rain mode)
    vec3 road = land * mix(0.82, 1.12, n2.b * 0.5 + n3.r * 0.5) * (1.0 + speck * 0.85);
    vec3 dryCol = mix(mix(road, tile, gPaved), grass, turf);
    // Rain darkens pavement & asphalt naturally
    dryCol *= 1.0 - uRain * (gRoad * 0.36 + gPaved * 0.24);
    diffuseColor.rgb = dryCol;
  `;

  const fLight = /* glsl */ `
    vec3 V = normalize(cameraPosition - vWPos);
    float dist = length(cameraPosition - vWPos);

    // Wet rain-slicked reflections on roads & granite plazas!
    if (uRain > 0.05 && gWater < 0.5) {
      float puddle = smoothstep(0.36, 0.68, texture2D(uNoise, vWPos.xz * 0.09).r);
      float wet = uRain * (gRoad * (0.45 + 0.45 * puddle) + gPaved * (0.3 + 0.4 * puddle));
      vec2 rip = (texture2D(uNoise, vWPos.xz * 0.8 + uTime * vec2(0.0, 0.3)).xy - 0.5) * 0.04;
      vec3 N = normalize(vec3(rip.x, 1.0, rip.y));
      vec3 R = reflect(-V, N);
      float fres = 0.08 + 0.92 * pow(1.0 - max(dot(V, N), 0.0), 3.5);
      outgoingLight = mix(outgoingLight, bSkyColor(R) * 0.92, clamp(wet * fres, 0.0, 0.72));
    }

    // Animated multi-wave Fresnel Han River water with golden sun glitter & night reflections
    if (gWater > 0.005) {
      float calm = 1.0 / (1.0 + dist * 0.004);
      vec2 w = vWPos.xz;
      vec2 r = (texture2D(uNoise, w * 0.016 + uTime * vec2(0.005, 0.002)).xy - 0.5) * 0.55
             + (texture2D(uNoise, w * 0.068 - uTime * vec2(0.007, 0.010)).yz - 0.5) * 0.72
             + (texture2D(uNoise, w * 0.28 + uTime * vec2(0.022, -0.014)).zx - 0.5) * 0.50 * calm;
      vec3 N = normalize(vec3(r.x * 0.32, 1.0, r.y * 0.32));
      vec3 R = reflect(-V, N);
      R.y = abs(R.y) + 0.02;
      R = normalize(R);
      float fres = 0.04 + 0.96 * pow(1.0 - max(dot(V, N), 0.0), 4.0);
      vec3 deep = ${rgb("#1C3A45")} * (uHorizon * 0.5 + 0.05);
      vec3 wet = mix(deep, bSkyColor(R), clamp(fres, 0.0, 0.93));
      // Sun sparkle path across the Han River
      wet += uSunColor * (pow(max(dot(R, uSun), 0.0), 260.0) * 3.0 + pow(max(dot(R, uSun), 0.0), 36.0) * 0.08) * (1.0 - uRain * 0.85);
      // Night Seoul skyline reflections shimmering on river
      if (uNight > 0.05) {
        float side = atan(R.x, R.z) * 65.0;
        float shimmer = smoothstep(0.58, 0.90, texture2D(uNoise, vec2(side * 0.022, 0.35 + sin(uTime) * 0.02)).r) * exp(-R.y * 8.0);
        vec3 neon = mix(vec3(1.0, 0.62, 0.30), vec3(0.45, 0.78, 1.0), step(0.48, texture2D(uNoise, vec2(side * 0.014, 0.82)).g));
        wet += neon * shimmer * uNight * 0.52;
      }
      outgoingLight = mix(outgoingLight, wet, gWater);
    }
  `;

  return enhanceMaterial(new MeshLambertMaterial(), env, "bailey-ground", {
    uniforms,
    fHead,
    fColor,
    fLight,
  });
}

// ── Surrounding Banpo / Acro / Gangnam / Gangbuk City Buildings Shader ──
export function createCityMaterial(env) {
  const fHead = /* glsl */ `
    varying vec4 vWall, vLook;
    varying vec3 vFace;
    float cGlass = 0.0;
    float cLamp = 0.0;
    vec3 cBehind = vec3(0.0);
  `;

  const fColor = /* glsl */ `
    int style = int(vLook.x + 0.5);
    float seed = vLook.y;
    float dist = distance(cameraPosition, vWPos);
    float detail = exp(-dist / 260.0);
    vec3 skin;
    if (vLook.w > 0.5) {
      skin = seed < 0.38 && vLook.z < 42.0
        ? mix(${rgb("#6E947A")}, ${rgb("#7F9F88")}, bHash(vec2(seed, 2.0)))
        : mix(${rgb("#9EA09C")}, ${rgb("#848682")}, bHash(vec2(seed, 5.0)));
      skin *= mix(0.84, 1.08, texture2D(uNoise, vWall.xy * 0.04).r);
    } else {
      float pick = bHash(vec2(seed, 9.0));
      float wide = vWall.z, tall = vWall.w;
      float bayW = 3.5, story = 3.15;
      vec4 hole = vec4(0.16, 0.84, 0.28, 0.82);
      vec3 trim = vec3(0.0);
      if (style == 5) {
        // Neighboring Acro River Park warm ivory + bronze signature next door
        skin = ${rgb("#DCD3C2")};
        trim = ${rgb("#6B5848")};
        hole = vec4(0.10, 0.90, 0.18, 0.92);
      } else if (style == 1) {
        skin = pick < 0.4 ? ${rgb("#D8D3C8")} : pick < 0.72 ? ${rgb("#CFD0CC")} : ${rgb("#C9BCA8")};
        trim = ${rgb("#757069")};
        hole = vec4(0.08, 0.92, 0.20, 0.88);
      } else if (style == 2) {
        skin = pick < 0.55 ? ${rgb("#DAD4C8")} : ${rgb("#CFC6B6")};
        trim = ${rgb("#9B9283")};
        hole = vec4(0.04, 0.96, 0.36, 0.92);
      } else if (style == 3) {
        skin = pick < 0.5 ? ${rgb("#7F8C96")} : ${rgb("#9FA4A8")};
        trim = ${rgb("#4D5862")};
        bayW = 1.9; story = 3.8;
        hole = vec4(0.05, 0.95, 0.10, 0.94);
      } else if (style == 4) {
        skin = ${rgb("#C49D7B")};
        trim = ${rgb("#9C7255")};
        bayW = 4.2; story = 3.5;
        hole = vec4(0.10, 0.90, 0.30, 0.82);
      } else {
        skin = pick < 0.35 ? ${rgb("#A47964")} : pick < 0.68 ? ${rgb("#C5B9A6")} : ${rgb("#B2B0AA")};
        trim = skin * 0.8;
      }
      if ((style == 1 || style == 2 || style == 5) && wide < 14.0) hole = vec4(0.36, 0.64, 0.40, 0.84);
      float bays = max(1.0, floor(wide / bayW + 0.5));
      float floors = max(1.0, floor(tall / story + 0.2));
      vec2 g = vec2(vWall.x / wide * bays, vWall.y / tall * floors);
      vec2 w = max(fwidth(vWall.xy) * vec2(bays / wide, floors / tall), 1e-4);
      float blur = smoothstep(0.25, 1.05, max(w.x, w.y));
      vec2 cell = floor(g);
      float grid = bBand(g.x, hole.x, hole.y, w.x) * bBand(g.y, hole.z, hole.w, w.y);
      if (wide < 2.2) grid = 0.0;
      skin *= mix(0.88, 1.08, texture2D(uNoise, vWall.xy * 0.02 + seed).g);
      if (style == 1 || style == 5) skin = mix(skin, trim, bBand(g.y, 0.0, 0.08, w.y) * 0.75);
      cGlass = grid;
      cBehind = mix(vec3(0.035, 0.042, 0.052), vec3(0.18, 0.17, 0.15), step(0.7, bHash(cell + seed * 31.0)) * (1.0 - blur) * 0.6);
      if ((style == 0 || style == 3) && vWall.y < 3.8 && tall > 6.0) {
        float shop = floor(vWall.x / 5.2), sx = fract(vWall.x / 5.2), br = bHash(vec2(shop, seed * 77.0));
        cGlass = bBand(vWall.x / 5.2, 0.05, 0.95, w.x) * step(0.35, vWall.y) * step(vWall.y, 2.8);
        cBehind = vec3(0.10, 0.09, 0.08) + vec3(0.6, 0.48, 0.34) * uNight * step(0.3, br);
        vec3 signC = br < 0.22 ? ${rgb("#D13B32")} : br < 0.44 ? ${rgb("#2E67B2")} : br < 0.66 ? ${rgb("#2E8A57")} : ${rgb("#E5A932")};
        float board = step(2.85, vWall.y) * step(vWall.y, 3.6) * step(0.05, sx) * step(sx, 0.95);
        skin = mix(skin, signC, board * detail * 0.92);
        cLamp += board * (0.2 + uNight * 1.1) * detail * step(0.25, br);
      }
      float crowd = bHash(floor(cell / vec2(3.0, 2.0)) + seed * 19.0);
      float lit = mix(step(1.0 - uLit, bHash(cell * 1.7 + seed * 57.0)), uLit * crowd * crowd * 1.15, blur);
      cBehind += mix(vec3(1.0, 0.75, 0.45), vec3(0.8, 0.9, 1.0), step(0.7, bHash(cell + seed * 13.0)) * (1.0 - blur)) * lit * 0.75;
      skin *= mix(0.74, 1.0, smoothstep(0.0, 5.0, vWall.y));
    }
    diffuseColor.rgb = skin;
  `;

  const fLight = /* glsl */ `
    if (cGlass > 0.01) {
      vec3 V = normalize(cameraPosition - vWPos);
      vec3 N = normalize(vFace);
      vec3 R = reflect(-V, N);
      R.y = abs(R.y) + 0.03;
      float fres = 0.14 + 0.86 * pow(1.0 - max(dot(V, N), 0.0), 4.0);
      outgoingLight = mix(outgoingLight, mix(cBehind, bSkyColor(normalize(R)) * 0.9, clamp(fres, 0.0, 0.95)), cGlass);
    }
    outgoingLight += diffuseColor.rgb * cLamp;
  `;

  return enhanceMaterial(new MeshLambertMaterial(), env, "bailey-city", {
    vHead: `attribute vec4 aWall, aLook; varying vec4 vWall, vLook; varying vec3 vFace;`,
    vBody: `vWall = aWall; vLook = aLook; vFace = normal;`,
    fHead,
    fColor,
    fLight,
  });
}

// ── General Architectural / Props / Waterfall / Characters Specular Material ──
export function createSolidMaterial(env, { key = "solid", color = 0xffffff, emissiveNight = 0, metalness = 0.15, roughness = 0.5, side } = {}) {
  const mat = new MeshLambertMaterial({ color, ...(side !== undefined ? { side } : {}) });
  return enhanceMaterial(mat, env, key, {
    uniforms: {
      uMetal: { value: metalness },
      uRough: { value: roughness },
      uEmisNight: { value: emissiveNight },
    },
    vHead: `varying vec3 vWNorm;`,
    vBody: `#ifdef USE_INSTANCING
      vWNorm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
    #else
      vWNorm = normalize(mat3(modelMatrix) * normal);
    #endif`,
    fHead: `uniform float uMetal, uRough, uEmisNight; varying vec3 vWNorm;`,
    fLight: `
      vec3 V = normalize(cameraPosition - vWPos);
      vec3 N = normalize(vWNorm);
      vec3 H = normalize(V + uSun);
      float shininess = mix(128.0, 12.0, uRough);
      float spec = pow(max(dot(N, H), 0.0), shininess) * (1.0 - uRough) * (1.0 - uNight * 0.75);
      outgoingLight += uSunColor * spec * (0.25 + uMetal * 0.75);
      if (uMetal > 0.25) {
        vec3 R = reflect(-V, N);
        float fres = pow(1.0 - max(dot(V, N), 0.0), 3.0);
        outgoingLight = mix(outgoingLight, bSkyColor(normalize(vec3(R.x, abs(R.y) + 0.05, R.z))), uMetal * (0.12 + 0.45 * fres));
      }
      outgoingLight += diffuseColor.rgb * uEmisNight * (0.35 + uNight * 1.5);
    `,
  });
}

// ── Vertex-Colored Specular Material (for multi-part props, bridges, gates, rocks) ──
export function createVertexColorMaterial(env, key = "vcol", { metalness = 0.2, roughness = 0.45 } = {}) {
  const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  return enhanceMaterial(mat, env, key, {
    uniforms: { uMetal: { value: metalness }, uRough: { value: roughness } },
    vHead: `varying vec3 vWNorm;`,
    vBody: `#ifdef USE_INSTANCING
      vWNorm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
    #else
      vWNorm = normalize(mat3(modelMatrix) * normal);
    #endif`,
    fHead: `uniform float uMetal, uRough; varying vec3 vWNorm;`,
    fLight: `
      vec3 V = normalize(cameraPosition - vWPos);
      vec3 N = normalize(vWNorm);
      vec3 H = normalize(V + uSun);
      float spec = pow(max(dot(N, H), 0.0), mix(96.0, 14.0, uRough)) * (1.0 - uRough) * (1.0 - uNight * 0.7);
      outgoingLight += uSunColor * spec * 0.45;
      if (uMetal > 0.2) {
        vec3 R = reflect(-V, N);
        outgoingLight = mix(outgoingLight, bSkyColor(normalize(vec3(R.x, abs(R.y) + 0.06, R.z))), uMetal * 0.28 * pow(1.0 - max(dot(V, N), 0.0), 2.5));
      }
    `,
  });
}

// ── Animated Seokgasan Waterfall & Mirror Pond Shader ──
export function createWaterFeatureMaterial(env) {
  return new ShaderMaterial({
    uniforms: { ...env },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: `
      attribute vec2 aFlow;
      varying vec2 vUv; varying vec2 vFlow; varying vec3 vWPos; varying vec3 vWNorm;
      void main() {
        vUv = uv;
        vFlow = aFlow;
        vWNorm = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `${ENV_GLSL}
      varying vec2 vUv; varying vec2 vFlow; varying vec3 vWNorm;
      void main() {
        vec2 uvMove = vUv * vec2(2.4, 3.6) - vFlow * uTime * 1.4;
        float n1 = texture2D(uNoise, uvMove).r;
        float n2 = texture2D(uNoise, uvMove * 2.1 + vec2(0.2, -uTime * 0.5)).g;
        float foam = smoothstep(0.45, 0.85, n1 * 0.6 + n2 * 0.55);
        vec3 V = normalize(cameraPosition - vWPos);
        vec3 N = normalize(vWNorm + vec3((n1 - 0.5) * 0.25, 0.0, (n2 - 0.5) * 0.25));
        vec3 R = reflect(-V, N);
        float fres = 0.15 + 0.85 * pow(1.0 - max(dot(V, N), 0.0), 3.0);
        vec3 waterCol = mix(${rgb("#256A78")}, bSkyColor(normalize(vec3(R.x, abs(R.y) + 0.05, R.z))), clamp(fres, 0.0, 0.88));
        float isFall = step(0.1, length(vFlow));
        vec3 col = mix(waterCol, vec3(0.92, 0.97, 1.0), foam * (0.28 + 0.58 * isFall));
        col += vec3(0.18, 0.72, 0.85) * uNight * 0.45; // Subtle emerald-cyan underwater LED glow at night!
        col = bFogOver(col);
        gl_FragColor = vec4(col, mix(0.84, 0.78 + foam * 0.2, isFall));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
