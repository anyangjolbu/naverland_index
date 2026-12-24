// Raemian One Bailey 3D World Builder (임장2)
// Promotes the 23 real OSM towers + 5 commercial plazas of 래미안 원베일리 inside 107613.json into
// hero-grade curtainwall architecture with Sky Bridges, Grand Gate, Seokgasan Waterfall, Tea House,
// Banpo Moonlight Fountain, lush multi-type trees, and 48 physics-enabled destructible GTA street props.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide,
  Group, InstancedBufferAttribute, InstancedMesh, Mesh, MeshLambertMaterial, ShaderMaterial,
  ShapeUtils, SRGBColorSpace, Vector2, Vector3,
} from "../vendor/three.js?v=188";
import {
  createBaileyTowerMaterial, createCityMaterial, createGroundMaterial,
  createSolidMaterial, createVertexColorMaterial, createWaterFeatureMaterial, enhanceMaterial, rgb,
} from "./shaders.js?v=20261224a";

// ── Shared Geometry Helpers ──
export function unpack(flat) {
  const out = [];
  for (let i = 0, x = 0, y = 0; i < flat.length; i += 2) {
    x += flat[i];
    y += flat[i + 1];
    out.push([x / 10, y / 10]);
  }
  return out;
}

export function decodeBytes(b64) {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

export function pointInRing(x, y, ring) {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
}

function ringCenter(ring) {
  let sx = 0, sy = 0;
  for (const [x, y] of ring) { sx += x; sy += y; }
  return [sx / ring.length, sy / ring.length];
}

function ringArea(ring) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % ring.length];
    a += x0 * y1 - x1 * y0;
  }
  return Math.abs(a) * 0.5;
}

function ensureCCW(ring) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % ring.length];
    a += x0 * y1 - x1 * y0;
  }
  return a < 0 ? [...ring].reverse() : ring;
}

function makeRng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// ── Building Mesh Batcher (matches shaders.js aWall + aLook attributes) ──
const STRIDE = 14;
class ArchBatch {
  constructor(cap = 8192) {
    this.data = new Float32Array(cap * STRIDE);
    this.idx = new Uint32Array(cap * 2);
    this.vc = 0;
    this.ic = 0;
  }

  vert(x, h, y, nx, nh, ny, u, v, w, tall, look) {
    if ((this.vc + 1) * STRIDE > this.data.length) {
      const next = new Float32Array(this.data.length * 2);
      next.set(this.data);
      this.data = next;
    }
    const o = this.vc * STRIDE, d = this.data;
    d[o] = x; d[o + 1] = h; d[o + 2] = -y;
    d[o + 3] = nx; d[o + 4] = nh; d[o + 5] = -ny;
    d[o + 6] = u; d[o + 7] = v; d[o + 8] = w; d[o + 9] = tall;
    d[o + 10] = look[0]; d[o + 11] = look[1]; d[o + 12] = look[2]; d[o + 13] = look[3];
    return this.vc++;
  }

  tri(a, b, c) {
    if (this.ic + 3 > this.idx.length) {
      const next = new Uint32Array(this.idx.length * 2);
      next.set(this.idx);
      this.idx = next;
    }
    this.idx[this.ic++] = a;
    this.idx[this.ic++] = b;
    this.idx[this.ic++] = c;
  }

  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }

  wall([ax, ay], [bx, by], low, high, look) {
    const len = Math.hypot(bx - ax, by - ay) || 1e-6;
    const nx = (by - ay) / len, ny = (ax - bx) / len;
    const tall = high - low;
    const v0 = this.vert(ax, low, ay, nx, 0, ny, 0, 0, len, tall, look);
    const v1 = this.vert(bx, low, by, nx, 0, ny, len, 0, len, tall, look);
    const v2 = this.vert(bx, high, by, nx, 0, ny, len, tall, len, tall, look);
    const v3 = this.vert(ax, high, ay, nx, 0, ny, 0, tall, len, tall, look);
    this.quad(v0, v1, v2, v3);
  }

  cap(ring, h, look, flip = false) {
    if (ring.length < 3) return;
    const first = this.vc;
    for (const [x, y] of ring) this.vert(x, h, y, 0, flip ? -1 : 1, 0, x, y, 0, 0, look);
    const tris = ShapeUtils.triangulateShape(ring.map(([x, y]) => new Vector2(x, y)), []);
    for (const [a, b, c] of tris) flip ? this.tri(first + a, first + c, first + b) : this.tri(first + a, first + b, first + c);
  }

  prism(ring, low, high, wallLook, roofLook = wallLook) {
    const ccw = ensureCCW(ring);
    for (let i = 0; i < ccw.length; i++) {
      this.wall(ccw[i], ccw[(i + 1) % ccw.length], low, high, wallLook);
    }
    this.cap(ccw, high, roofLook, false);
  }

  box(cx, cy, [cos, sin], len, dep, low, high, wallLook, roofLook = wallLook, bottom = false) {
    const pt = (a, b) => [
      cx + (cos * a * len) * 0.5 - (sin * b * dep) * 0.5,
      cy + (sin * a * len) * 0.5 + (cos * b * dep) * 0.5,
    ];
    const ring = [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)];
    this.prism(ring, low, high, wallLook, roofLook);
    if (bottom) this.cap(ring, low, wallLook, true);
  }

  toGeometry() {
    const geo = new BufferGeometry();
    const pull = (name, off, sz) => {
      const arr = new Float32Array(this.vc * sz);
      for (let i = 0; i < this.vc; i++) for (let k = 0; k < sz; k++) arr[i * sz + k] = this.data[i * STRIDE + off + k];
      geo.setAttribute(name, new BufferAttribute(arr, sz));
    };
    pull("position", 0, 3);
    pull("normal", 3, 3);
    pull("aWall", 6, 4);
    pull("aLook", 10, 4);
    geo.setIndex(new BufferAttribute(this.idx.slice(0, this.ic), 1));
    this.data = this.idx = null;
    return geo;
  }
}

// ── Vertex-Colored Geometry Builder (for Landmarks, Props, Tea House, Gate, Rocks) ──
export class ColorMeshBuilder {
  constructor() {
    this.pos = [];
    this.norm = [];
    this.col = [];
    this.idx = [];
  }

  box(cx, cy, cz, sx, sy, sz, hex, rotY = 0) {
    const c = new Color(hex);
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const cs = Math.cos(rotY), sn = Math.sin(rotY);
    const xf = (x, y, z) => [cx + x * cs - z * sn, cy + y, cz + x * sn + z * cs];
    const nf = (x, y, z) => [x * cs - z * sn, y, x * sn + z * cs];
    const faces = [
      [[0, 0, 1],  [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]]],
      [[0, 0, -1], [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]]],
      [[1, 0, 0],  [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]]],
      [[-1, 0, 0], [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]]],
      [[0, 1, 0],  [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]]],
      [[0, -1, 0], [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]]],
    ];
    for (const [n, pts] of faces) {
      const base = this.pos.length / 3;
      const rn = nf(...n);
      for (const p of pts) {
        this.pos.push(...xf(...p));
        this.norm.push(...rn);
        this.col.push(c.r, c.g, c.b);
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  cylinder(cx, cy, cz, rTop, rBot, h, hex, segs = 10) {
    const c = new Color(hex);
    const hy = h * 0.5;
    const base = this.pos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const cs = Math.cos(a), sn = Math.sin(a);
      this.pos.push(cx + cs * rBot, cy - hy, cz + sn * rBot);
      this.norm.push(cs, 0, sn);
      this.col.push(c.r, c.g, c.b);
      this.pos.push(cx + cs * rTop, cy + hy, cz + sn * rTop);
      this.norm.push(cs, 0, sn);
      this.col.push(c.r, c.g, c.b);
      if (i < segs) {
        const k = base + i * 2;
        this.idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
    // Top cap
    const tc = this.pos.length / 3;
    this.pos.push(cx, cy + hy, cz);
    this.norm.push(0, 1, 0);
    this.col.push(c.r, c.g, c.b);
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      this.pos.push(cx + Math.cos(a) * rTop, cy + hy, cz + Math.sin(a) * rTop);
      this.norm.push(0, 1, 0);
      this.col.push(c.r, c.g, c.b);
      if (i < segs) this.idx.push(tc, tc + 1 + i + 1, tc + 1 + i);
    }
  }

  rock(cx, cy, cz, rx, ry, rz, hex, seed = 1) {
    const c = new Color(hex);
    const rng = makeRng(seed);
    const latS = 5, lonS = 8;
    const base = this.pos.length / 3;
    for (let i = 0; i <= latS; i++) {
      const phi = (i / latS) * Math.PI;
      for (let j = 0; j <= lonS; j++) {
        const th = (j / lonS) * Math.PI * 2;
        const n = 0.78 + 0.42 * (0.5 + 0.5 * Math.sin(th * 3 + seed) * Math.cos(phi * 2 + seed * 0.7)) * (0.85 + 0.3 * rng());
        const nx = Math.sin(phi) * Math.cos(th);
        const ny = Math.cos(phi);
        const nz = Math.sin(phi) * Math.sin(th);
        this.pos.push(cx + nx * rx * n, cy + ny * ry * n, cz + nz * rz * n);
        this.norm.push(nx, ny, nz);
        const shade = 0.8 + 0.32 * (ny * 0.5 + 0.5);
        this.col.push(c.r * shade, c.g * shade, c.b * shade);
      }
    }
    const stride = lonS + 1;
    for (let i = 0; i < latS; i++) {
      for (let j = 0; j < lonS; j++) {
        const a = base + i * stride + j;
        const b = a + stride;
        this.idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  toGeometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(this.norm), 3));
    g.setAttribute("color", new BufferAttribute(new Float32Array(this.col), 3));
    g.setIndex(this.idx);
    return g;
  }
}

// ── Ground Height Sampler & Nested Terrain Mesh ──
function makeGround(raw) {
  const { side, sizes } = raw.ground;
  const wide = side + 1;
  const grids = raw.ground.heights.map((h) => new Int16Array(decodeBytes(h).buffer));
  const at = (x, y) => {
    // Pedestrian sky-ramp bridge from One Bailey north riverfront (342, 272 -> 352, 345) over Olympic Hwy down to Hangang Park!
    if (x >= 332 && x <= 364 && y >= 262 && y <= 360) {
      const t = Math.max(0, Math.min(1, (y - 266) / 88));
      const arch = Math.sin(t * Math.PI) * 3.8;
      return (1 - t) * 0.2 + t * (-5.3) + arch;
    }
    for (let k = 0; k < sizes.length; k++) {
      const s = sizes[k], half = (side * s) * 0.5;
      if (Math.abs(x) >= half || Math.abs(y) >= half) continue;
      const u = (x + half) / s, v = (y + half) / s;
      const i = Math.min(side - 1, Math.floor(u)), j = Math.min(side - 1, Math.floor(v));
      const a = u - i, b = v - j, g = grids[k], o = j * wide + i;
      return (a + b <= 1
        ? g[o] + (g[o + 1] - g[o]) * a + (g[o + wide] - g[o]) * b
        : g[o + wide + 1] + (g[o + wide] - g[o + wide + 1]) * (1 - a) + (g[o + 1] - g[o + wide + 1]) * (1 - b)) * 0.5;
    }
    return 0;
  };
  return { at, grids, side, sizes };
}

function buildTerrainGeometry({ grids, side, sizes }) {
  const wide = side + 1, count = wide * wide;
  const pos = new Float32Array(sizes.length * count * 3);
  const norm = new Float32Array(pos.length);
  const idx = [];
  sizes.forEach((s, k) => {
    const g = grids[k], first = k * count;
    for (let j = 0; j < wide; j++) {
      for (let i = 0; i < wide; i++) {
        const o = j * wide + i, p = (first + o) * 3;
        pos[p] = (i - side / 2) * s;
        pos[p + 1] = g[o] * 0.5;
        pos[p + 2] = (side / 2 - j) * s;
        const west = g[j * wide + Math.max(0, i - 1)], east = g[j * wide + Math.min(side, i + 1)];
        const south = g[Math.max(0, j - 1) * wide + i], north = g[Math.min(side, j + 1) * wide + i];
        const nx = (west - east) / (4 * s), nz = (north - south) / (4 * s), l = Math.hypot(nx, 1, nz);
        norm[p] = nx / l; norm[p + 1] = 1 / l; norm[p + 2] = nz / l;
      }
    }
    const hole = k ? (side * sizes[k - 1]) / s / 2 : 0;
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) {
        if (Math.abs(i + 0.5 - side / 2) < hole && Math.abs(j + 0.5 - side / 2) < hole) continue;
        const o = first + j * wide + i;
        idx.push(o, o + 1, o + wide, o + wide + 1, o + wide, o + 1);
      }
    }
  });
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("normal", new BufferAttribute(norm, 3));
  geo.setIndex(new BufferAttribute(new Uint32Array(idx), 1));
  return geo;
}

// ── Paint High-Res Ground Textures Centered on Raemian One Bailey (370, 35) ──
function paintGroundSheet(parsed, box, size, kindSize, renderer) {
  const colorC = document.createElement("canvas");
  const kindC = document.createElement("canvas");
  colorC.width = colorC.height = size;
  kindC.width = kindC.height = kindSize;
  const c = colorC.getContext("2d", { alpha: false });
  const k = kindC.getContext("2d", { alpha: false });
  const [x0, y0, span] = box;
  const px = size / span;
  c.setTransform(px, 0, 0, -px, -x0 * px, size + y0 * px);
  k.setTransform(kindSize / span, 0, 0, -kindSize / span, (-x0 * kindSize) / span, kindSize + (y0 * kindSize) / span);

  for (const ctx of [c, k]) {
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.fillStyle = ctx === c ? "#B9B5AC" : "rgb(0,255,0)";
    ctx.fillRect(x0, y0, span, span);
  }
  const trace = (ctx, rings) => {
    ctx.beginPath();
    for (const r of rings) {
      r.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
    }
  };
  const stroke = (ctx, pts, w, col, dash) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.setLineDash(dash || []);
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  const both = (fn, col, kindCol) => { fn(c, col); fn(k, kindCol); };

  const AREA_COL = {
    site: "#7A9853", home: "#7E9C57", park: "#799B52", wood: "#5E7E44",
    garden: "#769D50", school: "#C6B28E", works: "#AE9778", pitch: "#629660",
    playground: "#CCA06E", parking: "#727579",
  };
  const SOFT = new Set(["site", "home", "park", "wood", "garden"]);
  for (const [kindName, polys] of parsed.areas) {
    const sort = SOFT.has(kindName) ? "rgb(0,0,255)" : kindName === "parking" ? "rgb(0,0,0)" : "rgb(90,0,0)";
    both((ctx, col) => {
      ctx.fillStyle = col;
      for (const poly of polys) { trace(ctx, poly); ctx.fill("evenodd"); }
    }, AREA_COL[kindName] || "#B9B5AC", sort);
  }

  // Highlight Raemian One Bailey grounds with luxury lush turf + granite plaza promenades!
  if (parsed.obSite) {
    both((ctx, col) => {
      ctx.fillStyle = col;
      trace(ctx, [parsed.obSite]);
      ctx.fill();
    }, "#73944C", "rgb(0,0,255)");
    // Luxury granite plaza promenades connecting Central Plaza -> Seokgasan -> East Tea House -> Grand Gate -> Riverfront
    const promenades = [
      [[372, -165], [372, -12], [372, 24], [360, 120], [346, 210], [342, 268]],
      [[220, 130], [305, 80], [372, 24], [444, -12], [478, -145]],
      [[372, 24], [428, 100], [468, 168], [405, 225]],
      [[190, 65], [275, 25], [372, -12], [465, -75]],
    ];
    for (const p of promenades) {
      both((ctx, col) => stroke(ctx, p, 9.5, col), "#CFC7B9", "rgb(0,255,0)");
    }
    // Central Granite Plaza Circle around Seokgasan & Spawn
    both((ctx, col) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(372, 10, 29, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(468, 168, 25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(444, -12, 21, 0, Math.PI * 2); ctx.fill();
    }, "#D4CCC0", "rgb(0,255,0)");
  }

  // Roads & Sidewalks
  const DRIVE = new Set(["trunk", "motorway", "primary", "secondary", "tertiary", "residential", "unclassified", "trunk_link", "motorway_link", "primary_link"]);
  const openRoads = parsed.roads.filter((r) => r.level === 0);
  for (const r of openRoads) {
    if (DRIVE.has(r.kind)) both((ctx, col) => stroke(ctx, r.pts, r.width + 5.0, col), "#CBC3B4", "rgb(0,255,0)");
  }
  for (const r of openRoads) {
    if (!DRIVE.has(r.kind) && r.kind !== "service" && r.kind !== "crossing") {
      both((ctx, col) => stroke(ctx, r.pts, r.width, col), r.kind === "cycleway" ? "#A06958" : "#CFC7B8", r.kind === "cycleway" ? "rgb(0,0,0)" : "rgb(0,255,0)");
    }
  }
  for (const r of openRoads) {
    if (DRIVE.has(r.kind) || r.kind === "service") {
      both((ctx, col) => stroke(ctx, r.pts, r.width, col), "#4A4E55", "rgb(0,0,0)");
    }
  }
  if (px > 1.2) {
    for (const r of openRoads) {
      if (DRIVE.has(r.kind) && r.width >= 6.5) {
        stroke(c, r.pts, 0.18, r.oneway ? "#EAE8E0" : "#E5B43B", r.oneway ? [3, 5] : []);
      }
      if (r.kind === "crossing") {
        c.lineCap = "butt";
        stroke(c, r.pts, 4.2, "#4A4E55");
        stroke(c, r.pts, 4.0, "#EFECE4", [0.55, 0.55]);
        c.lineCap = "round";
      }
    }
  }

  // Soft building contact ambient-occlusion shadow painted onto ground
  c.save();
  c.shadowColor = "rgba(28, 25, 22, 0.55)";
  c.shadowBlur = Math.min(22, px * 2.8);
  c.fillStyle = "#6F6B62";
  for (const t of parsed.obTowers) { trace(c, [t.ring]); c.fill(); }
  c.restore();

  // Han River water mask (red channel in kind texture)
  both((ctx, col) => {
    ctx.fillStyle = col;
    for (const poly of parsed.water) { trace(ctx, poly); ctx.fill("evenodd"); }
  }, "#2A4C58", "rgb(255,0,0)");

  const mkTex = (canvas, srgb) => {
    const tex = new CanvasTexture(canvas);
    if (srgb) tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    tex.onUpdate = () => { canvas.width = canvas.height = 1; };
    return tex;
  };
  return { box, colorTex: mkTex(colorC, true), kindTex: mkTex(kindC, false) };
}

// ── Build Radar Minimap Plan Texture Centered on One Bailey ──
export function paintBaileyRadar(parsed) {
  const size = 1024;
  const box = [-100, -340, 960]; // Covers One Bailey + Acro River Park + Banpo Hangang Park + Sebitseom + Banpo Bridge!
  const [x0, y0, span] = box;
  const px = size / span;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d", { alpha: false });
  c.setTransform(px, 0, 0, -px, -x0 * px, size + y0 * px);
  c.lineJoin = c.lineCap = "round";

  c.fillStyle = "#141A24";
  c.fillRect(x0, y0, span, span);

  const trace = (rings) => {
    c.beginPath();
    for (const r of rings) { r.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
  };
  // Parks
  c.fillStyle = "#1E3028";
  for (const [k, polys] of parsed.areas) {
    if (k === "park" || k === "garden" || k === "site" || k === "home") {
      for (const p of polys) { trace(p); c.fill("evenodd"); }
    }
  }
  // One Bailey site highlight
  if (parsed.obSite) {
    c.fillStyle = "#22382E";
    trace([parsed.obSite]);
    c.fill();
  }
  // Han River
  c.fillStyle = "#163B5E";
  for (const p of parsed.water) { trace(p); c.fill("evenodd"); }
  // Roads
  for (const r of parsed.roads) {
    if (r.level < 0) continue;
    c.strokeStyle = r.width >= 8 ? "#3A4658" : "#283241";
    c.lineWidth = Math.max(2.2, r.width * 0.85);
    c.beginPath();
    r.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  // Bridges
  c.fillStyle = "#4A5970";
  for (const b of parsed.bridges) { trace([b.ring]); c.fill(); }
  // Surrounding buildings
  c.fillStyle = "#293242";
  for (const b of parsed.others) {
    if (Math.hypot(b.cx - 370, b.cy - 35) < 620) { trace([b.ring]); c.fill(); }
  }
  // Acro River Park (neighbor)
  c.fillStyle = "#4A566B";
  for (const b of parsed.acroBlocks) for (const w of b.wings) { trace([w.ring]); c.fill(); }
  // Hero Raemian One Bailey 23 Towers in Champagne Gold!
  c.fillStyle = "#E7C582";
  for (const t of parsed.obTowers) { trace([t.ring]); c.fill(); }
  c.fillStyle = "#9BA8BC";
  for (const s of parsed.obComm) { trace([s.ring]); c.fill(); }
  return { canvas, box };
}

// ── Building Sign Boards (101동~123동 + RAEMIAN ONE BAILEY Grand Gate Sign) ──
function buildTowerSigns(obTowers, env) {
  const cols = 6, rows = Math.ceil(obTowers.length / cols);
  const canvas = document.createElement("canvas");
  canvas.width = cols * 192;
  canvas.height = rows * 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#2A2521";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  obTowers.forEach((t, i) => {
    const cx = (i % cols) * 192 + 96;
    const cy = Math.floor(i / cols) * 128 + 64;
    ctx.strokeStyle = "#D4B684";
    ctx.lineWidth = 4;
    ctx.strokeRect((i % cols) * 192 + 8, Math.floor(i / cols) * 128 + 8, 176, 112);
    ctx.fillStyle = "#F5DFB8";
    ctx.font = '800 72px Pretendard, "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(t.name, cx, cy + 4);
  });
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;

  const pos = [], norm = [], uv = [], idx = [];
  const addBoard = (i, x, y, h, nx, ny, w) => {
    const n = pos.length / 3, tall = w * 0.62;
    const u0 = (i % cols) / cols, u1 = u0 + 1 / cols;
    const v1 = 1 - Math.floor(i / cols) / rows, v0 = v1 - 1 / rows;
    const pts = [[-1, 0, u0, v0], [1, 0, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]];
    for (const [a, b, uu, vv] of pts) {
      pos.push(x - (ny * a * w) * 0.5, h + b * tall, -(y + (nx * a * w) * 0.5));
      norm.push(nx, 0, -ny);
      uv.push(uu, vv);
    }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };

  obTowers.forEach((t, i) => {
    const ring = ensureCCW(t.ring);
    // Find longest exterior wall for rooftop penthouse sign + lobby sign
    let bestLen = 0, bestWall = null;
    for (let k = 0; k < ring.length; k++) {
      const a = ring[k], b = ring[(k + 1) % ring.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len > bestLen) { bestLen = len; bestWall = [a, b, len]; }
    }
    if (bestWall) {
      const [a, b, len] = bestWall;
      const nx = (b[1] - a[1]) / len, ny = (a[0] - b[0]) / len;
      const mx = (a[0] + b[0]) * 0.5, my = (a[1] + b[1]) * 0.5;
      addBoard(i, mx + nx * 0.55, my + ny * 0.55, t.height - 4.2, nx, ny, Math.min(7.2, Math.max(4.5, len * 0.45)));
      addBoard(i, mx + nx * 0.6, my + ny * 0.6, 3.9, nx, ny, 2.2);
    }
  });

  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("normal", new BufferAttribute(new Float32Array(norm), 3));
  geo.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geo.setIndex(idx);
  const mat = enhanceMaterial(new MeshLambertMaterial({ map }), env, "bailey-signs", {
    fLight: `outgoingLight += diffuseColor.rgb * (0.28 + uNight * 1.15);`,
  });
  return new Mesh(geo, mat);
}

// ── Grand Gate Illuminated Emblem Board ("RAEMIAN ONE BAILEY") ──
function buildGateSign(x, y, h, angle, env) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#1E1C1A";
  ctx.fillRect(0, 0, 1024, 192);
  ctx.strokeStyle = "#DFC08A";
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 1004, 172);
  ctx.fillStyle = "#F7E2B8";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '800 62px Pretendard, "Apple SD Gothic Neo", sans-serif';
  ctx.fillText("RAEMIAN  ONE BAILEY", 512, 82);
  ctx.fillStyle = "#C6A46D";
  ctx.font = '700 32px Pretendard, "Apple SD Gothic Neo", sans-serif';
  ctx.fillText("래미안 원베일리 · BANPO SIGNATURE", 512, 144);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;

  const w = 13.5, tall = 2.4;
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array([
    -w / 2, 0, 0,  w / 2, 0, 0,  w / 2, tall, 0,  -w / 2, tall, 0,
  ]), 3));
  geo.setAttribute("normal", new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  geo.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const mat = enhanceMaterial(new MeshLambertMaterial({ map, side: DoubleSide }), env, "gate-sign", {
    fLight: `outgoingLight += diffuseColor.rgb * (0.42 + uNight * 1.35);`,
  });
  const m = new Mesh(geo, mat);
  m.position.set(x, h, -y);
  m.rotation.y = angle;
  return m;
}

// ── High-Detail Multi-Type Instanced Trees (Korean Pine + Broadleaf + Cherry Blossom) ──
function makeTreeGeometry(kind) {
  const b = new ColorMeshBuilder();
  if (kind === "pine") {
    // Sculpted Korean Red Pine (소나무) with slightly curved warm-bark trunk & layered needle cushions
    b.cylinder(0, 0.25, 0, 0.042, 0.056, 0.50, "#6E4C36", 7);
    b.cylinder(0.025, 0.62, 0.01, 0.028, 0.040, 0.30, "#7A5238", 6);
    const puffs = [
      [0.02, 0.90, 0.00, 0.26, 0.11, 0.24, "#2F5232"],
      [0.20, 0.78, 0.08, 0.22, 0.09, 0.20, "#375D38"],
      [-0.19, 0.75, 0.06, 0.22, 0.09, 0.21, "#2A4B2D"],
      [0.04, 0.72, -0.20, 0.21, 0.09, 0.19, "#355934"],
      [-0.10, 0.84, 0.14, 0.18, 0.08, 0.17, "#3E663D"],
    ];
    puffs.forEach(([x, y, z, rx, ry, rz, hex], i) => b.rock(x, y, z, rx, ry, rz, hex, 11 + i * 7));
  } else {
    // Lush multi-clustered canopy tree (느티나무 / 벚꽃)
    b.cylinder(0, 0.24, 0, 0.036, 0.052, 0.48, "#5C4B3B", 7);
    const tint = kind === "blossom"
      ? ["#F4C2CE", "#F9D6DF", "#EBA8B8", "#FBE4EA", "#E598AC"]
      : ["#4A7235", "#5C853E", "#3F642E", "#6C9448", "#4E7838"];
    const puffs = [
      [0.0, 0.76, 0.0, 0.30, 0.26, 0.30],
      [0.19, 0.64, 0.11, 0.22, 0.20, 0.22],
      [-0.19, 0.66, 0.08, 0.23, 0.19, 0.22],
      [0.06, 0.63, -0.20, 0.22, 0.20, 0.21],
      [-0.10, 0.86, -0.06, 0.20, 0.17, 0.20],
    ];
    puffs.forEach(([x, y, z, rx, ry, rz], i) => b.rock(x, y, z, rx, ry, rz, tint[i], 31 + i * 13));
  }
  return b.toGeometry();
}

// ── Destructible GTA Street Props (Benches, Cafe Umbrellas, Bollards, Planters, Trash Bins) ──
function makePropGeometries() {
  // 0: Designer Granite/Timber Bench
  const bench = new ColorMeshBuilder();
  bench.box(0, 0.45, 0, 1.85, 0.10, 0.52, "#A67C52");
  bench.box(0, 0.78, -0.22, 1.85, 0.36, 0.08, "#936A44");
  bench.box(-0.72, 0.22, 0, 0.14, 0.44, 0.46, "#3C4046");
  bench.box(0.72, 0.22, 0, 0.14, 0.44, 0.46, "#3C4046");

  // 1: Luxury Cafe Table + Colorful Umbrella
  const umb = new ColorMeshBuilder();
  umb.cylinder(0, 0.42, 0, 0.05, 0.24, 0.84, "#3A3E44", 8);
  umb.cylinder(0, 0.84, 0, 0.56, 0.54, 0.06, "#EFEAE0", 12);
  umb.cylinder(0, 1.55, 0, 0.04, 0.04, 1.65, "#C7A66E", 8);
  umb.cylinder(0, 2.38, 0, 0.15, 1.48, 0.42, "#D64933", 10);

  // 2: Stainless Illuminated Bollard
  const boll = new ColorMeshBuilder();
  boll.cylinder(0, 0.42, 0, 0.11, 0.12, 0.84, "#4A4F57", 10);
  boll.cylinder(0, 0.78, 0, 0.115, 0.115, 0.10, "#FFE2A8", 10);
  boll.cylinder(0, 0.87, 0, 0.11, 0.11, 0.08, "#2C3036", 10);

  // 3: Designer Stone Planter Pot + Shrub
  const pot = new ColorMeshBuilder();
  pot.cylinder(0, 0.34, 0, 0.48, 0.38, 0.68, "#C8C1B4", 10);
  pot.rock(0, 0.85, 0, 0.46, 0.36, 0.46, "#4A7A3A", 43);

  // 4: Traffic Cone (orange & white stripes — classic GTA fly-across-the-street prop!)
  const cone = new ColorMeshBuilder();
  cone.box(0, 0.03, 0, 0.44, 0.06, 0.44, "#2A2C30");
  cone.cylinder(0, 0.36, 0, 0.05, 0.17, 0.64, "#F05A1A", 10);
  cone.cylinder(0, 0.42, 0, 0.10, 0.12, 0.12, "#F5F5F5", 10);

  return [bench, umb, boll, pot, cone].map((b) => b.toGeometry());
}

// ── Spatial Collision & Height System ──
export class WorldCollider {
  constructor(ground, solidRings) {
    this.ground = ground;
    this.solids = solidRings.map((ring) => {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const [x, y] of ring) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      return { ring, x0, x1, y0, y1 };
    });
  }

  groundAt(x, y) {
    return this.ground.at(x, y);
  }

  // Push circle (x, y, r) out of any solid building footprint + river water
  resolve(x, y, r = 0.55) {
    let rx = x, ry = y, hit = false;
    // Keep within Banpo/OneBailey/Acro/Hangang explorable arena
    const dxC = rx - 350, dyC = ry - 60;
    const distC = Math.hypot(dxC, dyC);
    if (distC > 720) {
      rx = 350 + (dxC / distC) * 720;
      ry = 60 + (dyC / distC) * 720;
      hit = true;
    }
    // Keep out of deep Han River water (y > 540 or ground < -8.2)
    if (this.ground.at(rx, ry) < -8.2) {
      ry = Math.min(ry, 535);
      hit = true;
    }

    for (let sIdx = 0; sIdx < this.solids.length; sIdx++) {
      const s = this.solids[sIdx];
      if (rx + r < s.x0 || rx - r > s.x1 || ry + r < s.y0 || ry - r > s.y1) continue;
      const ring = s.ring;
      const inside = pointInRing(rx, ry, ring);
      let bestD = 1e9, bestPx = rx, bestPy = ry;
      for (let i = 0; i < ring.length; i++) {
        const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length];
        const ex = bx - ax, ey = by - ay;
        const l2 = ex * ex + ey * ey || 1e-6;
        const t = Math.max(0, Math.min(1, ((rx - ax) * ex + (ry - ay) * ey) / l2));
        const px = ax + ex * t, py = ay + ey * t;
        const d = Math.hypot(rx - px, ry - py);
        if (d < bestD) { bestD = d; bestPx = px; bestPy = py; }
      }
      if (inside) {
        const vx = bestPx - rx, vy = bestPy - ry;
        const l = Math.hypot(vx, vy) || 1;
        rx = bestPx + (vx / l) * (r + 0.08);
        ry = bestPy + (vy / l) * (r + 0.08);
        hit = true;
      } else if (bestD < r) {
        const vx = rx - bestPx, vy = ry - bestPy;
        const l = Math.hypot(vx, vy) || 1;
        rx = bestPx + (vx / l) * r;
        ry = bestPy + (vy / l) * r;
        hit = true;
      }
    }
    return { x: rx, y: ry, hit };
  }
}

// ── Main World Builder Entry ──
export function buildBaileyWorld(raw, scene, renderer, env) {
  const ground = makeGround(raw);

  // 1. Parse One Bailey Zone & Split Real Buildings into Hero One Bailey vs Neighboring City
  const obZoneEntry = raw.zones[0].find((z) => z[0].includes("원베일리"));
  const obSite = obZoneEntry ? unpack(obZoneEntry[2][0][0]) : null;
  const water = raw.water.map((p) => p.map(unpack));
  const areas = raw.areas.map(([kind, polys]) => [kind, polys.map((p) => p.map(unpack))]);
  const roads = raw.roads.map(([kind, width, pts, level, oneway]) => ({ kind, width: width / 10, pts: unpack(pts), level, oneway }));
  const bridges = raw.bridges.map((b) => ({ ...b, ring: unpack(b.ring) }));
  const acroBlocks = raw.blocks.map((b) => ({ ...b, wings: b.wings.map((w) => ({ ...w, ring: unpack(w.ring) })) }));

  const obTowers = [];
  const obComm = [];
  const others = [];

  for (const [flatRing, h10, style, base10] of raw.around) {
    const ring = unpack(flatRing);
    const [cx, cy] = ringCenter(ring);
    const height = h10 / 10;
    const base = base10 / 10;
    if (obSite && pointInRing(cx, cy, obSite)) {
      if (style === 1 && height >= 30) {
        obTowers.push({ ring, cx, cy, height, base, levels: Math.max(10, Math.round((height - 3.0) / 3.15)) });
      } else {
        obComm.push({ ring, cx, cy, height, base });
      }
    } else {
      others.push({ ring, cx, cy, height, style, base });
    }
  }

  // Assign authentic One Bailey dong numbers 101동 -> 123동 (West riverfront 101동 -> East riverfront 123동)
  obTowers.sort((a, b) => a.cx - b.cx || b.cy - a.cy);
  obTowers.forEach((t, idx) => { t.name = String(101 + idx); });

  const parsed = { obSite, obTowers, obComm, others, acroBlocks, water, areas, roads, bridges };
  const disposables = [];
  const track = (obj) => { disposables.push(obj); return obj; };

  // 2. Terrain Mesh + 3-Sheet High-Res Ground Textures centered on Raemian One Bailey
  const groundSheets = [
    [[-120, -400, 960], Math.min(2048, renderer.capabilities.maxTextureSize), 1024],
    [[-900, -1100, 2400], 1536, 768],
    [[-8192, -8192, 16384], 1024, 512],
  ].map(([box, sz, ksz]) => paintGroundSheet(parsed, box, sz, ksz, renderer));

  const groundMat = track(createGroundMaterial(env, groundSheets));
  const groundGeo = track(buildTerrainGeometry(ground));
  const groundMesh = new Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;
  groundMesh.frustumCulled = false;
  scene.add(groundMesh);

  // 3. Build 23 Hero Raemian One Bailey Curtainwall Towers + 5 Square Retail Buildings + Sky Bridges + Grand Gate
  const heroBatch = new ArchBatch(24000);
  obTowers.forEach((t, i) => {
    const seed = ((i * 0.61803) % 1) + 0.05;
    heroBatch.prism(t.ring, -1.0, t.height, [i, seed, t.levels, 0], [i, seed, t.levels, 2]);
    // Signature Champagne-Gold Metallic Crown Box atop every tower!
    const ccw = ensureCCW(t.ring);
    const crownRing = ccw.map(([x, y]) => [t.cx + (x - t.cx) * 0.82, t.cy + (y - t.cy) * 0.82]);
    heroBatch.prism(crownRing, t.height - 0.5, t.height + 4.4, [i, seed, 1, 1], [i, seed, 1, 2]);
  });
  // One Bailey Square (Luxury Retail & Community)
  obComm.forEach((c, i) => {
    heroBatch.prism(c.ring, -1.0, Math.max(12, c.height), [i, 0.3, 4, 5], [i, 0.3, 4, 2]);
  });

  // Iconic Sky Bridge 1 (스카이11 · 11F Han River Panorama Bridge: (303.2, 235.7) <-> (364.4, 259.4))
  const addSkyBridge = (ax, ay, bx, by, floorH, deckH = 5.4, width = 9.5) => {
    const len = Math.hypot(bx - ax, by - ay);
    const dir = [(bx - ax) / len, (by - ay) / len];
    const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5;
    // Lower architectural metallic structural truss slab + glow underside
    heroBatch.box(mx, my, dir, len, width + 0.8, floorH, floorH + 1.3, [0, 0.5, 1, 3], [0, 0.5, 1, 3], true);
    // Panoramic reflective sky-lounge glass gallery
    heroBatch.box(mx, my, dir, len - 2, width - 0.6, floorH + 1.3, floorH + deckH - 1.1, [0, 0.5, 1, 4], [0, 0.5, 1, 4]);
    // Upper champagne-gold crown roof beam
    heroBatch.box(mx, my, dir, len + 0.6, width + 1.2, floorH + deckH - 1.1, floorH + deckH, [0, 0.5, 1, 1], [0, 0.5, 1, 2], true);
  };
  addSkyBridge(303.2, 235.7, 364.4, 259.4, 35.0, 5.8, 9.8); // 11F 스카이11 (강변 1열)
  addSkyBridge(352.0, 202.8, 411.8, 197.3, 88.0, 6.2, 9.0); // 30F 초고층 스카이워크 (강변 2열 트윈타워)

  // Raemian One Bailey Grand Main Gate (그랜드 게이트 문주 at south entrance (444, -12))
  heroBatch.box(432, -26, [0.94, 0.34], 3.4, 4.2, 0, 11.2, [0, 0.2, 1, 3]);
  heroBatch.box(456, -18, [0.94, 0.34], 3.4, 4.2, 0, 11.2, [0, 0.2, 1, 3]);
  heroBatch.box(444, -22, [0.94, 0.34], 30.0, 6.2, 9.6, 12.6, [0, 0.2, 1, 1], [0, 0.2, 1, 2], true);

  // Water Lounge Tea House Pavilion at East Garden Plaza (468, 168)
  heroBatch.box(468, 168, [1, 0], 14.5, 9.5, 0, 0.55, [0, 0.1, 1, 3]);
  heroBatch.box(468, 168, [1, 0], 11.8, 7.2, 0.55, 4.4, [0, 0.1, 1, 4]);
  heroBatch.box(468, 168, [1, 0], 16.5, 11.2, 4.4, 5.3, [0, 0.1, 1, 1], [0, 0.1, 1, 2], true);

  // North Pedestrian Sky-Bridge Ramp from One Bailey riverfront down to Banpo Hangang Park!
  const rampSteps = 12;
  for (let s = 0; s < rampSteps; s++) {
    const t0 = s / rampSteps, t1 = (s + 1) / rampSteps;
    const yA = 266 + t0 * 88, yB = 266 + t1 * 88;
    const hA = ground.at(348, yA), hB = ground.at(348, yB);
    const hMid = (hA + hB) * 0.5;
    heroBatch.box(348, (yA + yB) * 0.5, [0, 1], 8.2, 6.8, hMid - 0.7, hMid, [0, 0.2, 1, 3], [0, 0.2, 1, 2], true);
  }

  const baileyMat = track(createBaileyTowerMaterial(env));
  const baileyGeo = track(heroBatch.toGeometry());
  const baileyMesh = new Mesh(baileyGeo, baileyMat);
  baileyMesh.castShadow = baileyMesh.receiveShadow = true;
  baileyMesh.frustumCulled = false;
  scene.add(baileyMesh);

  // Illuminated 동 번호판 (101~123) + RAEMIAN ONE BAILEY Grand Gate Sign
  const signsMesh = buildTowerSigns(obTowers, env);
  const gateSign = buildGateSign(444, -25.2, 9.8, -0.35, env);
  scene.add(signsMesh, gateSign);

  // 4. Seokgasan Basalt Waterfall + Mirror Pond (석가산 폭포 · 생태연못 at (372, 24))
  const landB = new ColorMeshBuilder();
  const sx = 372, sy = 24;
  // Multi-tiered natural basalt mountain rocks
  const rockCfg = [
    [0, 3.2, -3.5, 4.6, 3.6, 3.4, "#5C5852", 3],
    [-4.2, 2.2, -2.0, 3.4, 2.6, 2.8, "#67625B", 7],
    [4.4, 2.4, -1.8, 3.6, 2.8, 2.9, "#54504A", 11],
    [-1.8, 4.8, -4.4, 3.2, 2.8, 2.6, "#6D6860", 17],
    [2.1, 4.4, -4.2, 3.1, 2.6, 2.5, "#5A554E", 23],
    [0.2, 5.9, -4.8, 2.5, 2.2, 2.1, "#746E66", 29],
    [-6.6, 1.1, 0.6, 2.2, 1.4, 2.0, "#625E58", 31],
    [6.5, 1.2, 0.8, 2.4, 1.5, 2.1, "#59554F", 37],
  ];
  for (const [dx, h, dz, rx, ry, rz, hex, sd] of rockCfg) {
    landB.rock(sx + dx, h, -(sy + dz), rx, ry, rz, hex, sd);
  }
  // Stone pond rim + stepping stones across the mirror pond!
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    landB.box(sx + Math.cos(a) * 10.6, 0.25, -(sy + 2.2 + Math.sin(a) * 7.8), 2.1, 0.52, 0.65, "#B6AEA2", -a);
  }
  for (let i = -3; i <= 3; i++) {
    landB.box(sx + i * 2.1, 0.16, -(sy + 6.8), 1.3, 0.22, 0.9, "#DDD6CA");
  }
  // Sculpted Banpo Bridges & Sebitseom & Namsan Tower / Lotte World Tower Landmarks
  for (const br of bridges) {
    const ring = ensureCCW(br.ring);
    const [bx, by] = ringCenter(ring);
    const top = br.top;
    // Simple crisp bridge deck prism
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [px, py] of ring) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
    landB.box((x0 + x1) * 0.5, top - br.thick * 0.5, -((y0 + y1) * 0.5), Math.max(8, x1 - x0), br.thick, Math.max(8, y1 - y0), "#8A8E94");
  }
  // Iconic N Seoul Tower on Namsan & Lotte World Tower Spire on Horizon!
  for (const [lname, lx, ly, lfoot, ltall, look] of raw.landmarks || []) {
    if (look === "tower") {
      landB.cylinder(lx, lfoot + 100, -ly, 6.5, 9.5, 200, "#E2E0DC", 10);
      landB.cylinder(lx, lfoot + 178, -ly, 22, 18, 22, "#2A3240", 12);
      landB.cylinder(lx, lfoot + 215, -ly, 1.5, 4.5, 65, "#E04438", 8);
    } else if (look === "spire") {
      landB.cylinder(lx, lfoot + 275, -ly, 10, 42, 555, "#B8C6D6", 8);
    }
  }
  // Sebitseom glowing floating pavilions
  for (const fl of raw.floats || []) {
    const ring = unpack(fl.ring);
    const [fx, fy] = ringCenter(ring);
    landB.cylinder(fx, -9.8, -fy, 22, 24, 2.2, "#8F99A6", 14);
    landB.cylinder(fx, -5.0, -fy, 13, 17, 7.5, "#C7D8EB", 12);
  }

  const landFeatMat = track(createVertexColorMaterial(env, "bailey-feat", { metalness: 0.18, roughness: 0.55 }));
  const landFeatGeo = track(landB.toGeometry());
  const landFeatMesh = new Mesh(landFeatGeo, landFeatMat);
  landFeatMesh.castShadow = landFeatMesh.receiveShadow = true;
  scene.add(landFeatMesh);

  // Animated Waterfall Sheet + Mirror Pond Water Surface
  const wfPos = [], wfNorm = [], wfUv = [], wfFlow = [], wfIdx = [];
  const addQuad = (pts, n, flow) => {
    const b = wfPos.length / 3;
    const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
    pts.forEach((p, i) => {
      wfPos.push(...p); wfNorm.push(...n); wfUv.push(...uvs[i]); wfFlow.push(...flow);
    });
    wfIdx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  // Cascading front waterfall curtains
  addQuad([[sx - 2.6, 0.25, -(sy - 1.2)], [sx + 2.6, 0.25, -(sy - 1.2)], [sx + 1.9, 5.2, -(sy - 3.6)], [sx - 1.9, 5.2, -(sy - 3.6)]], [0, 0.35, -0.94], [0, 1]);
  addQuad([[sx - 4.8, 0.25, -(sy - 0.6)], [sx - 2.3, 0.25, -(sy - 0.6)], [sx - 2.6, 3.1, -(sy - 2.1)], [sx - 4.4, 3.1, -(sy - 2.1)]], [0, 0.35, -0.94], [0, 0.9]);
  // Shimmering Mirror Pond horizontal disk
  const pBase = wfPos.length / 3;
  wfPos.push(sx, 0.22, -(sy + 2.2)); wfNorm.push(0, 1, 0); wfUv.push(0.5, 0.5); wfFlow.push(0, 0);
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    wfPos.push(sx + Math.cos(a) * 10.3, 0.22, -(sy + 2.2 + Math.sin(a) * 7.5));
    wfNorm.push(0, 1, 0);
    wfUv.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    wfFlow.push(0, 0);
    if (i < 24) wfIdx.push(pBase, pBase + 1 + i, pBase + 2 + i);
  }
  const wfGeo = track(new BufferGeometry());
  wfGeo.setAttribute("position", new BufferAttribute(new Float32Array(wfPos), 3));
  wfGeo.setAttribute("normal", new BufferAttribute(new Float32Array(wfNorm), 3));
  wfGeo.setAttribute("uv", new BufferAttribute(new Float32Array(wfUv), 2));
  wfGeo.setAttribute("aFlow", new BufferAttribute(new Float32Array(wfFlow), 2));
  wfGeo.setIndex(wfIdx);
  const wfMat = track(createWaterFeatureMaterial(env));
  const wfMesh = new Mesh(wfGeo, wfMat);
  wfMesh.renderOrder = 10;
  scene.add(wfMesh);

  // Banpo Bridge Moonlight Rainbow Fountain (달빛무지개분수 — shimmering glowing arcs!)
  const fPts = raw.fountain ? unpack(raw.fountain) : [];
  let fountainMesh = null;
  if (fPts.length >= 2) {
    const [fa, fb] = fPts;
    const fPos = [], fUv = [], fIdx = [];
    const segs = 28;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = fa[0] + (fb[0] - fa[0]) * t;
      const y = fa[1] + (fb[1] - fa[1]) * t;
      fPos.push(x, 8.2, -y, x - 14, -10.8, -(y + 3));
      fUv.push(t, 0, t, 1);
      if (i < segs) { const k = i * 2; fIdx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const fg = track(new BufferGeometry());
    fg.setAttribute("position", new BufferAttribute(new Float32Array(fPos), 3));
    fg.setAttribute("uv", new BufferAttribute(new Float32Array(fUv), 2));
    fg.setIndex(fIdx);
    const fm = track(new ShaderMaterial({
      uniforms: env,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uTime, uNight; varying vec2 vUv;
        void main() {
          float stream = smoothstep(0.25, 0.85, sin(vUv.x * 95.0) * 0.5 + 0.5);
          float fall = fract(vUv.y * 2.5 - uTime * 1.15);
          float hue = fract(vUv.x * 2.2 + uTime * 0.08);
          vec3 rainbow = 0.55 + 0.45 * cos(6.2831 * (hue + vec3(0.0, 0.33, 0.67)));
          vec3 col = mix(vec3(0.85, 0.94, 1.0), rainbow * 1.35, 0.35 + uNight * 0.65);
          float a = stream * (0.28 + 0.42 * fall) * sin(vUv.y * 3.14159) * (0.35 + uNight * 0.65);
          gl_FragColor = vec4(col, a);
        }`,
    }));
    fountainMesh = new Mesh(fg, fm);
    fountainMesh.renderOrder = 14;
    scene.add(fountainMesh);
  }

  // 5. Neighboring Acro River Park + Banpo / Gangnam / Gangbuk City Skyline
  const nearCity = new ArchBatch(36000);
  const farCity = new ArchBatch(54000);
  // Neighboring Acro River Park (style 5 = warm ivory/bronze signature)
  acroBlocks.forEach((b, i) => {
    const seed = ((i * 0.37) % 1) + 0.05;
    for (const w of b.wings) nearCity.prism(w.ring, -1, w.top, [5, seed, w.top, 0], [5, seed, w.top, 1]);
  });
  others.forEach((b, i) => {
    const d = Math.hypot(b.cx - 370, b.cy - 35);
    if (d > 4800) return;
    const batch = d < 920 ? nearCity : farCity;
    const seed = ((i * 0.61803) % 1) + 0.01;
    batch.prism(b.ring, b.base - (b.base > 6 ? 10 : 1), b.base + b.height, [b.style, seed, b.height, 0], [b.style, seed, b.height, 1]);
  });
  const cityMat = track(createCityMaterial(env));
  [nearCity, farCity].forEach((batch, i) => {
    const mesh = new Mesh(track(batch.toGeometry()), cityMat);
    mesh.castShadow = i === 0;
    mesh.receiveShadow = i === 0;
    mesh.frustumCulled = false;
    scene.add(mesh);
  });

  // 6. Lush Multi-Type Instanced Trees (Korean Pines + Broadleaf + Cherry Blossoms)
  const treeMat = track(createVertexColorMaterial(env, "bailey-trees", { metalness: 0.02, roughness: 0.85 }));
  const pineGeo = track(makeTreeGeometry("pine"));
  const oakGeo = track(makeTreeGeometry("oak"));
  const blossomGeo = track(makeTreeGeometry("blossom"));

  const rawTrees = Array.from(new Int16Array(decodeBytes(raw.trees).buffer), (v) => v / 10);
  const rngT = makeRng(109);
  const buckets = { pine: [], oak: [], blossom: [] };
  const solidRings = [...obTowers.map((t) => t.ring), ...obComm.map((c) => c.ring), ...acroBlocks.flatMap((b) => b.wings.map((w) => w.ring))];
  for (const o of others) if (Math.hypot(o.cx - 370, o.cy - 35) < 620) solidRings.push(o.ring);

  // Add curated luxury landscape trees inside One Bailey gardens!
  const curatedTrees = [
    [354, 24, 9.5, "pine"], [390, 24, 9.2, "pine"], [360, 38, 8.8, "pine"], [384, 38, 9.4, "pine"],
    [355, -2, 8.2, "blossom"], [389, -2, 8.5, "blossom"], [356, -24, 7.8, "blossom"], [388, -24, 8.0, "blossom"],
    [452, 158, 9.8, "pine"], [484, 158, 9.5, "pine"], [455, 182, 8.4, "blossom"], [482, 182, 8.2, "blossom"],
    [426, -8, 8.8, "pine"], [462, -10, 9.0, "pine"], [332, 85, 8.6, "blossom"], [392, 88, 8.5, "blossom"],
    [328, 175, 8.4, "oak"], [390, 172, 8.8, "oak"], [286, 60, 8.5, "blossom"], [438, 66, 8.6, "oak"],
  ];
  for (const [tx, ty, tall, k] of curatedTrees) {
    buckets[k].push([tx, ground.at(tx, ty) - 0.06, ty, tall, rngT() * 6.28]);
  }
  for (let i = 0; i < rawTrees.length; i += 3) {
    const tx = rawTrees[i], ty = rawTrees[i + 1], tall = rawTrees[i + 2];
    if (Math.hypot(tx - 370, ty - 35) > 580) continue;
    if (Math.hypot(tx - sx, ty - sy) < 16 || Math.hypot(tx - 468, ty - 168) < 13) continue;
    const r = rngT();
    const kind = r < 0.28 ? "pine" : r < 0.50 ? "blossom" : "oak";
    buckets[kind].push([tx, ground.at(tx, ty) - 0.06, ty, tall, rngT() * 6.28]);
  }

  const placeInst = (geo, list, cap) => {
    const n = Math.min(list.length, cap);
    const im = new InstancedMesh(geo, treeMat, Math.max(1, n));
    im.castShadow = true;
    im.receiveShadow = true;
    im.count = n;
    for (let i = 0; i < n; i++) {
      const [x, h, y, s, rot] = list[i];
      const cs = Math.cos(rot) * s, sn = Math.sin(rot) * s;
      const m = im.instanceMatrix.array, o = i * 16;
      m[o] = cs; m[o + 1] = 0; m[o + 2] = -sn; m[o + 3] = 0;
      m[o + 4] = 0; m[o + 5] = s; m[o + 6] = 0; m[o + 7] = 0;
      m[o + 8] = sn; m[o + 9] = 0; m[o + 10] = cs; m[o + 11] = 0;
      m[o + 12] = x; m[o + 13] = h; m[o + 14] = -y; m[o + 15] = 1;
    }
    im.instanceMatrix.needsUpdate = true;
    im.frustumCulled = false;
    scene.add(im);
  };
  placeInst(pineGeo, buckets.pine, 420);
  placeInst(oakGeo, buckets.oak, 520);
  placeInst(blossomGeo, buckets.blossom, 360);

  // 7. Street Lamps with Warm Evening Halos along One Bailey Promenades
  const lampB = new ColorMeshBuilder();
  const lampCoords = [];
  for (let y = -130; y <= 240; y += 26) lampCoords.push([362, y], [382, y]);
  for (let x = 250; x <= 480; x += 28) lampCoords.push([x, 12], [x, -16]);
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    lampCoords.push([468 + Math.cos(ang) * 18, 168 + Math.sin(ang) * 18]);
  }
  const cleanLamps = lampCoords.filter(([x, y]) => !solidRings.some((r) => pointInRing(x, y, r)) && Math.hypot(x - sx, y - sy) > 12);
  for (const [lx, ly] of cleanLamps) {
    const lh = ground.at(lx, ly);
    lampB.cylinder(lx, lh + 2.2, -ly, 0.06, 0.09, 4.4, "#2B2E33", 6);
    lampB.box(lx, lh + 4.45, -ly, 0.45, 0.22, 0.45, "#FFE5B4");
  }
  const lampMesh = new Mesh(
    track(lampB.toGeometry()),
    track(enhanceMaterial(new MeshLambertMaterial({ vertexColors: true }), env, "bailey-lamps", {
      fLight: `if (diffuseColor.r > 0.85 && diffuseColor.g > 0.75) outgoingLight += vec3(1.0, 0.82, 0.46) * (0.35 + uNight * 2.2);`,
    })),
  );
  scene.add(lampMesh);

  // 8. 48 Destructible / Interactive GTA Street Props with Live Rigid-Body Physics!
  const propGeos = makePropGeometries().map(track);
  const propMat = track(createVertexColorMaterial(env, "bailey-props", { metalness: 0.28, roughness: 0.38 }));
  const propSpots = [
    // Central Plaza & Seokgasan seating + bollards + planters
    [359, 6, 0, 1.57], [385, 6, 0, -1.57], [359, -6, 0, 1.57], [385, -6, 0, -1.57],
    [364, -18, 3, 0], [380, -18, 3, 0], [364, 38, 3, 0], [380, 38, 3, 0],
    [365, -28, 2, 0], [372, -28, 2, 0], [379, -28, 2, 0], [368, 46, 2, 0], [376, 46, 2, 0],
    [356, 15, 1, 0], [388, 15, 1, 0], [356, -15, 1, 0], [388, -15, 1, 0],
    // Tea House East Plaza outdoor cafe umbrellas & benches
    [456, 162, 1, 0], [456, 174, 1, 0], [480, 162, 1, 0], [480, 174, 1, 0],
    [468, 155, 0, 0], [468, 181, 0, 3.14], [460, 154, 3, 0], [476, 154, 3, 0],
    // Grand Main Gate & One Bailey Square retail street props + GTA traffic cones!
    [438, -14, 2, 0], [444, -14, 2, 0], [450, -14, 2, 0],
    [435, -34, 4, 0], [439, -35, 4, 0], [443, -36, 4, 0], [447, -37, 4, 0],
    [462, -132, 1, 0], [470, -135, 1, 0], [478, -138, 1, 0], [466, -125, 0, 0.3],
    [456, -140, 4, 0], [460, -141, 4, 0], [452, -128, 3, 0],
    // Riverfront Promenade & Banpo Hangang Park props
    [340, 212, 0, 0], [356, 212, 0, 0], [338, 250, 1, 0], [358, 250, 1, 0],
    [345, 365, 0, 0], [362, 365, 1, 0], [372, 365, 1, 0], [354, 378, 4, 0], [358, 378, 4, 0],
  ];

  const props = [];
  for (const [px, py, kind, yaw] of propSpots) {
    const mesh = new Mesh(propGeos[kind], propMat);
    const h = ground.at(px, py);
    mesh.position.set(px, h, -py);
    mesh.rotation.y = yaw;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    props.push({
      mesh, kind, x: px, y: py, h,
      homeX: px, homeY: py, homeYaw: yaw,
      vx: 0, vy: 0, vh: 0,
      rx: 0, ry: yaw, rz: 0,
      vrx: 0, vry: 0, vrz: 0,
      radius: kind === 1 ? 0.9 : kind === 0 ? 0.95 : 0.45,
      moving: false,
      resetTimer: 0,
    });
  }

  function updateProps(dt, collider) {
    for (const p of props) {
      if (!p.moving) continue;
      p.vh -= 18 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.h += p.vh * dt;
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      p.rz += p.vrz * dt;

      const gh = collider.groundAt(p.x, p.y);
      if (p.h <= gh) {
        p.h = gh;
        if (Math.abs(p.vh) > 1.8) {
          p.vh = -p.vh * 0.42;
          p.vx *= 0.68; p.vy *= 0.68;
          p.vrx *= 0.65; p.vry *= 0.65; p.vrz *= 0.65;
        } else {
          p.vh = 0;
          p.vx *= Math.exp(-9 * dt);
          p.vy *= Math.exp(-9 * dt);
          p.vrx *= Math.exp(-9 * dt);
          p.vry *= Math.exp(-9 * dt);
          p.vrz *= Math.exp(-9 * dt);
        }
      }
      const res = collider.resolve(p.x, p.y, 0.35);
      if (res.hit) { p.x = res.x; p.y = res.y; p.vx *= -0.45; p.vy *= -0.45; }

      p.mesh.position.set(p.x, p.h, -p.y);
      p.mesh.rotation.set(p.rx, p.ry, p.rz);

      if (Math.hypot(p.vx, p.vy, p.vh) < 0.08 && Math.hypot(p.vrx, p.vry, p.vrz) < 0.1) {
        p.resetTimer += dt;
        if (p.resetTimer > 14) {
          // Gently stand prop back up after 14s so plaza stays lively!
          p.x = p.homeX; p.y = p.homeY; p.h = collider.groundAt(p.homeX, p.homeY);
          p.rx = 0; p.ry = p.homeYaw; p.rz = 0;
          p.vx = p.vy = p.vh = p.vrx = p.vry = p.vrz = 0;
          p.moving = false; p.resetTimer = 0;
          p.mesh.position.set(p.x, p.h, -p.y);
          p.mesh.rotation.set(0, p.homeYaw, 0);
        }
      } else {
        p.resetTimer = 0;
      }
    }
  }

  const collider = new WorldCollider(ground, solidRings);
  const radar = paintBaileyRadar(parsed);

  // Curated Teleport / Viewpoint Spots
  const spots = [
    { id: "plaza", name: "석가산 중앙광장", desc: "원베일리 중심 · 폭포와 커튼월 타워", x: 372, y: -6, h: null, yaw: 0 },
    { id: "sky11", name: "스카이브릿지 전망대 (11F)", desc: "123동·122동 스카이11 · 한강 파노라마", x: 334, y: 248, h: 41.6, yaw: 0, viewOnly: true },
    { id: "sky30", name: "초고층 스카이워크 (30F)", desc: "지상 95m · 반포대교·남산·세빛섬 조망", x: 382, y: 200, h: 95.0, yaw: -0.25, viewOnly: true },
    { id: "gate", name: "그랜드 게이트 & 원베일리 스퀘어", desc: "고속터미널 방면 정문 · 럭셔리 카 & 카페", x: 444, y: -44, h: null, yaw: 0.2 },
    { id: "teahouse", name: "워터라운지 티하우스 정원", desc: "동측 소나무 숲 · 야외 테라스", x: 468, y: 150, h: null, yaw: 0 },
    { id: "hangang", name: "반포한강공원 · 잠수교", desc: "퀵보드 질주 코스 · 달빛무지개분수", x: 356, y: 382, h: null, yaw: -0.15 },
    { id: "sebit", name: "세빛섬 앞 수변광장", desc: "한강 야경 & 원베일리 스카이라인", x: 165, y: 460, h: null, yaw: 2.4 },
    { id: "acro", name: "아크로리버파크 경계 (옆단지)", desc: "클로드 임장 단지와 원베일리 비교", x: 120, y: 55, h: null, yaw: 1.5 },
  ];

  return {
    ground,
    collider,
    obTowers,
    roads,
    props,
    updateProps,
    radar,
    spots,
    waterfallPos: [sx, sy, 0.5],
    dispose() {
      for (const s of groundSheets) { s.colorTex.dispose(); s.kindTex.dispose(); }
      for (const d of disposables) d.dispose?.();
      signsMesh.geometry.dispose();
      signsMesh.material.dispose();
      gateSign.geometry.dispose();
      gateSign.material.dispose();
    },
  };
}
