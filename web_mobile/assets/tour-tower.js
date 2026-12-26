// 3D 임장의 공들여 짓는 단지. 외벽은 칸 그림(tour-cell.js)을 이어 붙이고, 발코니와 옥상은 모양대로 세운다.
// 단지마다 다른 것은 tour-acro.js(이 단지), tour-pentas.js(둘레의 단지)처럼 따로 적는다. 다른 단지로 넓힐 때 더할 파일은 그것 하나다:
//   cells   칸의 생김새. 한 층이나 두 층 높이의 벽 한 토막에 창, 살대, 줄눈, 골판이 어디 있는지 m로 적는다
//   paints  색. 벽, 덧댄 판, 창틀, 유리와 저마다의 재질
//   plan    벽마다 칸을 어떤 차례로 늘어놓을지. "corner wide mid*2 _ stair:3.6@silver"처럼 쓴다
//   mass    날개 하나 안에서 지붕 높이가 다른 조각들. roof 옥상에 세울 것과 벽에 붙일 글자
//   trim    벽마다 덧붙이는 것(층마다 두른 띠, 세로 살). 없어도 된다
//   foot    땅에서 1층 바닥까지의 벽마다 늘어놓을 칸(로비의 유리문, 창). 칸 하나가 그 높이를 다 차지한다. 없으면 민무늬 돌벽이다
// 둘레의 단지는 자료에 윤곽뿐이어서 of(자료에 적힌 이름), floors(동마다의 층수), story, plinth(1층 바닥의 높이), lift(난간벽)도 적는다.
// 배치도를 옮긴 단지는 동마다 doors([몇 번째 벽, 바깥에서 본 왼쪽 끝부터 m])로 현관이 온다(scripts/tour_plans.py).
// stone이 없으면 1층 바닥 아래를 비우고, marks가 하늘다리와 필로티처럼 동을 넘나드는 것을 세운다
import {
  DataTexture, Group, Mesh, MeshLambertMaterial, RGBAFormat, ShapeUtils, Vector2, Vector4,
} from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261227hull1";
import { FOLD, glazed, GRANITE, GRAVEL, HOLES, INKS, lay, LOBBY, MAP, SEDUM, Sheet, still, storeys } from "./tour-cell.js?v=20261227hull1";
import { HOME, INDOORS, STAIR } from "./tour-facade.js?v=20261227hull1";
import { matter, MATTER, MATTER_GLSL } from "./tour-matter.js?v=20261227hull1";
import { trim } from "./tour-trim.js?v=20261227hull1";
import { bytes, inside, paneMaterial, Pile, PILE_FRAGMENT, PILE_HEAD, PILE_VERTEX, rgb, sides } from "./tour-world.js?v=20261227hull1";

// ── 면 붙이기 ───────────────────────────────────────────────

class Shell extends Pile {
  // 벽 f의 s0~s1, 높이 y0~y1(m)에 칸을 붙인다. u와 v는 몇 번째 칸부터 몇 번째 칸까지인지
  on(f, s0, s1, y0, y1, look, u = [0, 1], v = [0, 1]) {
    const dent = (s) => (f.dent === 3 ? ((s0 + s1) / 2 < f.long / 2 ? s : f.long - s) : f.dent === 1 ? s : f.dent === 2 ? f.long - s : 9), bay = (s) => (f.bays ? 1 + f.first + (s / f.long) * f.bays : 0);
    const p = (s, h, a, b) => this.point(f.a[0] + f.ux * s, h, f.a[1] + f.uy * s, f.nx, 0, f.ny, a, b, bay(s), dent(s), look);
    this.quad(p(s0, y0, u[0], v[0]), p(s1, y0, u[1], v[0]), p(s1, y1, u[1], v[1]), p(s0, y1, u[0], v[1]));
  }

  // 벽이 아닌 것의 면은 층의 색칠도 구석의 그늘도 없다. 골판처럼 되풀이되는 칸(look.tile)은 크기에 맞게 되풀이해 붙인다
  wall([ax, ay], [bx, by], low, high, look, lowB = low, highB = high) {
    const long = Math.hypot(bx - ax, by - ay) || 1e-6, nx = (by - ay) / long, ny = (ax - bx) / long, p = (x, y, h, u, v) => this.point(x, h, y, nx, 0, ny, u, v, 0, 9, look), [w, t] = look.tile || [long, 0], v = (h, from, to) => (t ? (h - low) / t : h > from ? 1 : 0);
    this.quad(p(ax, ay, low, 0, v(low, low, high)), p(bx, by, lowB, long / w, v(lowB, lowB, highB)), p(bx, by, highB, long / w, v(highB, lowB, highB)), p(ax, ay, high, 0, v(high, low, high)));
  }

  cap(ring, h, look, down = false) {
    const from = this.count;
    super.cap(ring, h, look.plain || look, down);
    this.mark(from, 9);
  }
}

const clip = (ring, side) => ring.flatMap((p, i) => { // 고리에서 side가 0보다 큰 쪽만 남긴다
  const q = ring[(i + 1) % ring.length], a = side(p), b = side(q), t = a / (a - b);
  return [...(a >= 0 ? [p] : []), ...(a * b < 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [])];
});

// 날개 하나를 지붕 높이가 다른 조각으로 나눈 것
class Mass {
  // list: [[층수, "6<5.6 17-2.6", 드러난 벽의 글, 난간벽의 높이], …]. 6<5.6은 6번 벽을 따라 5.6m까지, 17-2.6은 17번 벽에서 2.6m 안쪽까지이고 >와 +는 그 너머다
  constructor(ring, faces, levels, list = [[levels, ""]]) {
    this.ring = ring;
    this.pieces = list.map(([floors, cuts, text = "_", lift]) => {
      const edges = cuts.split(" ").filter(Boolean).map((word) => {
        const [, i, way, at] = /^(\d+)([<>+-])(-?[\d.]+)$/.exec(word), f = faces[i], along = way === "<" || way === ">", k = way === "<" || way === "-" ? 1 : -1;
        return ([x, y]) => { const dx = x - f.a[0], dy = y - f.a[1]; return k * (at - (along ? dx * f.ux + dy * f.uy : -dx * f.nx - dy * f.ny)); };
      });
      return { levels: floors, text, lift, edges, ring: edges.reduce(clip, ring) };
    });
  }

  at(p) { return this.pieces.length < 2 ? this.pieces[0] : this.pieces.find(({ edges }) => edges.every((edge) => edge(p) > 0)); }

  // 벽 f를 따라 바로 안쪽(out < 0)이나 바깥쪽에 있는 조각: [[어디부터, 어디까지, 조각], …]
  along(f, out) {
    if (this.pieces.length < 2) return [[0, f.long, this.pieces[0]]];
    const here = (s) => { const p = [f.a[0] + f.ux * s + f.nx * out, f.a[1] + f.uy * s + f.ny * out]; return inside(...p, this.ring) ? this.at(p) : undefined; }, list = [], step = 0.2;
    let from = 0, now = here(Math.min(0.05, f.long / 2));
    for (let s = 0.05 + step; s < f.long; s += step) {
      const next = here(s);
      if (next === now) continue;
      let a = s - step, b = s;
      for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (here(m) === now) a = m; else b = m; }
      list.push([from, b, now]);
      from = b;
      now = here(b + 0.01);
    }
    return [...list, [from, f.long, now]];
  }
}

// 단지의 모양을 적는 파일이 쓰는 연장
class Kit {
  constructor(parts) { Object.assign(this, parts); }

  height(floor) { return this.plinth + floor * this.story; }

  cell(name) {
    const cell = this.sheet.cells.get(name === "_" ? "plain" : name);
    if (!cell) throw new Error(`모르는 칸: ${name}`);
    return cell;
  }

  // 면의 생김새: 짝수 번째 칸, 홀수 번째 칸, 색, 창마다 다른 살림을 정하는 수
  // 벽 f를 따라 (s0, y0)에서 (s1, y1)까지 켠 줄등(tour-glow.js). 벽에서 out만큼 나온다
  led(f, s0, y0, s1, y1, out, hue, look) { this.glow?.line([...this.at(f, s0, out), y0], [...this.at(f, s1, out), y1], hue, look); }

  // 벽 f의 s0~s1과 그 안쪽 d0~d1에 선 상자의 윗변과 세로 모서리를 따라 켠 줄등
  cage(f, s0, s1, d0, d1, y0, y1, hue, look, posts = true) {
    if (!this.glow) return;
    const ring = [[s0, -d0], [s1, -d0], [s1, -d1], [s0, -d1]].map(([s, o]) => this.at(f, s, o));
    this.glow.path(ring.map((p) => [...p, y1]), hue, look, true);
    if (posts) for (const p of ring) this.glow.line([...p, y0], [...p, y1], hue, look);
  }

  // 날개의 꼭대기를 두른 줄등과, 벽 아래 화단에서 올려 비춘 등
  crest(wing, hue, look, least = 2) {
    for (const f of wing.faces) for (const [a, b, piece] of wing.mass.along(f, -0.15)) if (piece?.levels && b - a >= least) { const y = this.height(piece.levels) + (piece.lift ?? wing.lift) + 0.05; this.led(f, a, y, b, y, 0.1, hue, look); }
  }

  // 창 없는 옆벽을 아래에서 비추고, 꼭대기에서도 조금 내려 비춘다
  bathe(wing, hue, power, { from = 0, high = 11, down = 0.8 } = {}) {
    for (const f of this.glow ? wing.faces : []) for (const [s0, s1] of f.bare || []) for (const [from0, to0, piece] of wing.mass.along(f, -0.15)) {
      const a = Math.max(from0, s0), b = Math.min(to0, s1);
      if (!piece?.levels || b - a < 2) continue;
      const top = this.height(piece.levels), low = this.height(from) + 0.3, step = (b - a) / Math.max(1, Math.round((b - a) / 2.4));
      this.glow.wash(f, a + 0.05, b - 0.05, low, Math.min(top, low + high * this.story), hue, { power, step, out: 0.12 });
      if (down && piece.levels > 8) this.glow.wash(f, a + 0.05, b - 0.05, top + 0.4, top - Math.min(top * 0.4, 6 * this.story), hue, { power: power * down, step, out: 0.12 });
    }
  }

  garden({ faces }, power = 0.5) { for (const f of faces) for (let s = 3; s < f.long - 1 && this.glow; s += 8) this.glow.pool(...this.at(f, s, 2.4), 6.5, power); }

  look(name, color, seed = 0.5, { turn = false, other = name, back = turn } = {}) {
    const id = (n, t) => this.cell(n).layer * 2 + (t ? 1 : 0), ink = this.sheet.paints.get(color);
    if (ink === undefined) throw new Error(`모르는 색: ${color}`);
    return [id(name, turn) + id(other, back) * 256, ink, seed, this.base];
  }

  flat(color) { return this.look("flat", color); }

  // 되풀이되는 칸을 입힌 덩어리의 생김새. 누운 면은 민무늬다
  clothe(name, color, seed) { const { wide, tall } = this.cell(name); return Object.assign(this.look(name, color, seed), { tile: [wide, tall], plain: this.flat(color) }); }

  at(f, s, out) { return [f.a[0] + f.ux * s + f.nx * out, f.a[1] + f.uy * s + f.ny * out]; } // 벽 f의 s 자리에서 out만큼 나온 곳

  // 벽 f 앞의 네모: s0~s1, 벽에서 o0~o1만큼 나오고 높이 y0~y1. faces는 만들 면
  slab(f, s0, s1, o0, o1, y0, y1, look, faces = "front left right top under") {
    const { shell } = this, ring = [this.at(f, s0, o0), this.at(f, s0, o1), this.at(f, s1, o1), this.at(f, s1, o0)];
    if (faces.includes("front")) shell.wall(ring[1], ring[2], y0, y1, look);
    if (faces.includes("left")) shell.wall(ring[0], ring[1], y0, y1, look);
    if (faces.includes("right")) shell.wall(ring[2], ring[3], y0, y1, look);
    if (faces.includes("back")) shell.wall(ring[3], ring[0], y0, y1, look);
    if (faces.includes("top")) shell.cap(ring, y1, look);
    if (faces.includes("under")) shell.cap(ring, y0, look, true);
  }

  // 벽 f와 나란한 유리(s0~s1, 벽에서 out)와 벽에서 나오는 유리(s 자리에서 o0~o1)
  pane(f, s0, s1, out, y0, y1, tint) { this.rails.wall(this.at(f, s0, out), this.at(f, s1, out), y0, y1, tint); }

  fin(f, s, o0, o1, y0, y1, tint) { this.rails.wall(this.at(f, s, o0), this.at(f, s, o1), y0, y1, tint); }

  // a에서 b까지(바깥에서 보아 a가 왼쪽) low부터 세운 벽에 칸을 되풀이해 붙인다. 윗변은 highA에서 highB로 기울 수 있고 both면 뒷면도 만든다
  screen(a, b, low, highA, highB, name, color, both = false) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), { wide, tall } = this.cell(name), n = Math.max(1, Math.round(long / wide)), look = this.look(name, color), nx = (b[1] - a[1]) / long, ny = (a[0] - b[0]) / long, high = (k) => highA + ((highB - highA) * k) / n;
    const put = (k, h, u, side) => this.shell.point(a[0] + ((b[0] - a[0]) * k) / n, h, a[1] + ((b[1] - a[1]) * k) / n, nx * side, 0, ny * side, u, (h - low) / tall, 0, 9, look);
    for (let k = 0; k < n; k++) {
      this.shell.quad(put(k, low, 0, 1), put(k + 1, low, 1, 1), put(k + 1, high(k + 1), 1, 1), put(k, high(k), 0, 1));
      if (both) this.shell.quad(put(k + 1, low, 0, -1), put(k, low, 1, -1), put(k, high(k), 1, -1), put(k + 1, high(k + 1), 0, -1));
    }
  }

  // 벽 밖으로 튀어나온 발코니: 벽과 같은 색의 두툼한 바닥판, 맑은 유리난간, 가는 기둥과 손잡이
  balcony(f, s0, s1, deep, y, paint, tint, metal) {
    const slab = this.flat(paint), bar = this.flat(metal), top = y + 1.2, out = deep - 0.04;
    this.slab(f, s0, s1, 0, deep, y - 0.24, y + 0.1, slab, "front left right top under");
    this.pane(f, s0 + 0.04, s1 - 0.04, out, y + 0.14, top, tint);
    for (const s of [s0 + 0.04, s1 - 0.04]) this.fin(f, s, 0, out, y + 0.14, top, tint);
    for (const s of [s0 + 0.02, (s0 + s1) / 2, s1 - 0.06]) this.slab(f, s, s + 0.04, deep - 0.08, deep - 0.01, y + 0.1, top, bar, "front");
    this.slab(f, s0 + 0.02, s1 - 0.02, deep - 0.08, deep - 0.01, top, top + 0.04, bar, "front top");
  }
  // 벽 f에서 out만큼 나온 판. 테두리는 [벽을 따라, 높이]로 적는다
  plate(f, pts, out, look) {
    const [first] = pts.map(([s, h]) => this.shell.point(f.a[0] + f.ux * s + f.nx * out, h, f.a[1] + f.uy * s + f.ny * out, f.nx, 0, f.ny, 0, 0, 0, 9, look));
    for (const [a, b, c] of ShapeUtils.triangulateShape(pts.map(([s, h]) => new Vector2(s, h)), [])) this.shell.face(first + a, first + b, first + c);
  }

  // 벽 f를 따라 s0~s1에 세운 속이 빈 틀: 뒤로 deep만큼, 높이 low~high. post는 기둥의 굵기, beam은 보의 두께, bays는 앞뒤로 낸 구멍의 수
  frame(f, s0, s1, deep, low, high, look, { post = 1, beam = 1.2, bays = 1, out = 0.03 } = {}) {
    const back = out - deep, put = (a, b, o0, o1, y0, y1, faces) => this.slab(f, a, b, o0, o1, y0, y1, look, faces), step = (s1 - s0 - post) / bays, under = high - beam;
    for (let k = 0; k <= bays; k++) for (const o of [out, back + post]) put(s0 + step * k, s0 + step * k + post, o - post, o, low, under, "front left right back");
    for (const o of [out, back + post]) put(s0, s1, o - post, o, under, high, "front left right back top under");
    for (const s of [s0, s1 - post]) put(s, s + post, back + post, out - post, under, high, "left right top under");
  }

  // 벽 f의 토막 위로 솟은 것: 기계실(높이 m)이나 단지마다 모양을 정한 옥탑 틀("o")
  rise(f, { from, to, rise }, top, paint, cap) {
    if (rise === "o") { this.style.loft(this, f, from, to, top, paint, cap); return; }
    const y1 = top + +rise, tall = this.cell(cap).tall, deep = this.style.core || 6.4;
    this.shell.on(f, from, to, top, y1, this.look(cap, paint), [0, Math.max(1, Math.round((to - from) / this.cell(cap).wide))], [0, +rise / tall]);
    this.slab(f, from, to, -deep, 0, top - 1.2, y1, this.clothe(this.cell(cap).tile ? cap : "flat", paint), "left right back");
    const ring = [this.at(f, from, -deep), this.at(f, from, 0), this.at(f, to, 0), this.at(f, to, -deep)];
    this.busy.push(ring);
    this.lid(ring, y1, this.flat("roof"), this.flat(paint));
  }

  // 낮은 턱을 두른 지붕: 턱의 윗면이 y이고 지붕은 deep만큼 낮다
  lid(ring, y, roof, rim, deep = 0.35) {
    for (const f of sides(ring)) this.shell.wall(f.b, f.a, y - deep, y, rim);
    this.shell.cap(ring, y - deep, roof);
  }

  // 벽 f에 붙인 글자. (s, h)는 글자의 한가운데, cap은 대문자의 키(m)다
  word(f, s, h, text, { cap = 0.5, out = 0.1, ...look } = {}) { const [x, y] = this.at(f, s, out), tall = cap / 0.42; this.boards.push({ text, x, y, h: look.turn ? h : h - tall / 2, nx: f.nx, ny: f.ny, tall, paper: null, ink: "#2B2F31", glow: 0, ...look }); }

  // 고리를 따라 선 벽에 칸을 붙이고 턱 있는 지붕을 덮는다. 옥상 위의 집이나 기계실에 쓴다. text가 목록이면 벽마다의 글이고 "문 | ^1 _"처럼 층을 나눌 수 있다
  house(ring, y0, y1, text, color, { roof = "roof", rim = color, deep = 0.35, seed = 0.5, story = this.story } = {}) {
    sides(ring).forEach((f, i) => {
      for (const { from, to, text: words, paint } of storeys(Array.isArray(text) ? text[i] : text, Math.max(1, Math.ceil((y1 - y0) / story - 0.05)), color, 0, color)) lay(words, f.long, (name) => this.cell(name)).forEach((t, k) => {
        const { wide, tall, tile } = this.cell(t.name), many = t.name === "_" || tile ? Math.max(1, Math.round((t.to - t.from) / wide)) : 1, low = y0 + from * story, high = Math.min(y1, y0 + to * story);
        const [p, q] = [t.by[0], t.by[t.by.length - 1]], name = (o) => (o.name === "_" ? "plain" : o.name); // 두 가지까지는 층마다 번갈아 나온다
        this.shell.on({ ...f, dent: 0 }, t.from, t.to, low, high, this.look(name(p), t.paint || paint, (seed + k * 0.137 + i * 0.31) % 1, { turn: p.turn, other: name(q), back: q.turn }), [0, many], [0, (high - low) / (story > 6 ? story : tall)]);
        const s0 = t.from, s1 = t.to;
        for (let n = from; n < to; n++) this.cell(t.by[(n - from) % t.by.length].name).out?.(this, f, s0, s1, 9, y0 + n * story, t.by[(n - from) % t.by.length].turn);
      });
    });
    this.busy.push(ring);
    if (roof) this.lid(ring, y1, this.flat(roof), this.flat(rim), deep);
  }

  // 벽 f에서 안으로 d0~d1, 벽을 따라 s0~s1에 앉은 네모난 집. text가 목록이면 왼쪽, 앞, 오른쪽, 뒤 차례다
  box(f, s0, s1, d0, d1, y0, y1, text, color, look) { this.house([this.at(f, s0, -d1), this.at(f, s0, -d0), this.at(f, s1, -d0), this.at(f, s1, -d1)], y0, y1, text, color, look); }

  // 윗변이 기운 벽들과 그 안의 지붕. high(s, d)는 벽 f의 자리에서 잰 윗변의 높이다
  hull(f, pts, y0, high, names, color, { roof = "roof", deep = 1.1, both = true } = {}) {
    const ring = pts.map(([s, d]) => this.at(f, s, -d));
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], name = Array.isArray(names) ? names[i] : names, [cell, ink = color] = (name || "").split("@"); if (cell) this.screen(ring[i], ring[(i + 1) % ring.length], y0, high(...p), high(...q), cell, ink, both); });
    if (roof) this.shell.cap(ring, (x, y) => { const dx = x - f.a[0], dy = y - f.a[1]; return high(dx * f.ux + dy * f.uy, -dx * f.nx - dy * f.ny) - deep; }, this.flat(roof));
  }

  // 둥근 떨기나무 한 포기. (s, out)은 벽 f에서 잰 자리, wide는 반지름, tall은 키
  bush(f, s, out, y, wide, tall, color = "plant") {
    const [x, z] = this.at(f, s, out), { shell } = this, look = this.flat(color), rows = [[0, 0.62], [0.3, 1], [0.68, 0.86], [0.94, 0.38]], n = 7, turn = (s * 3.7 + out * 1.3) % 6.28, put = (i, k) => {
      const [t, r] = rows[i], a = turn + ((k + i * 0.5) / n) * 6.2832, lump = 0.86 + 0.28 * Math.abs(Math.sin(k * 2.4 + i * 1.7 + turn)), c = Math.cos(a), d = Math.sin(a), up = 0.15 + t * 0.9, l = Math.hypot(1, up);
      return shell.point(x + c * wide * r * lump, y + tall * t, z + d * wide * r * lump, c / l, up / l, d / l, 0.5, 0.5, 0, 9, look);
    }, rings = rows.map((_, i) => Array.from({ length: n + 1 }, (_, k) => put(i, k)));
    for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) shell.quad(rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]);
    const top = shell.point(x, y + tall, z, 0, 1, 0, 0.5, 0.5, 0, 9, look);
    for (let k = 0; k < n; k++) shell.face(rings[3][k], rings[3][k + 1], top);
  }

  // 지붕의 풀밭: 긴 난간벽을 따라 길쭉한 네모를 늘어놓는다. 옥상에 이미 선 것(busy)의 자리는 비운다
  beds(ring, h, look, { long = 6, deep = 3, gap = 1.3, edge = 1, tall = 0.14 } = {}) {
    const taken = [...this.busy];
    for (const f of sides(ring).sort((a, b) => b.long - a.long)) {
      if (f.long < 6) break;
      const n = Math.max(1, Math.round((f.long - edge * 2 + gap) / (long + gap))), wide = Math.min(long * 1.25, (f.long - edge * 2 + gap) / n - gap);
      for (let k = 0; k < n; k++) for (const size of [wide, wide * 0.6]) {
        const s = edge + (wide + gap) * k, spots = [0, 0.5, 1].flatMap((u) => [0, 0.5, 1].map((v) => this.at(f, s + size * u, -edge - deep * v))), room = [0, 0.5, 1].flatMap((u) => [0, 0.5, 1].map((v) => this.at(f, s - 0.7 + (size + 1.4) * u, -edge + 0.7 - (deep + 1.4) * v)));
        if (!room.every(([x, y]) => inside(x, y, ring)) || spots.some(([x, y]) => taken.some((r) => inside(x, y, r)))) continue;
        taken.push([this.at(f, s - gap, -edge - deep - gap), this.at(f, s - gap, -edge + gap), this.at(f, s + size + gap, -edge + gap), this.at(f, s + size + gap, -edge - deep - gap)]);
        this.slab(f, s, s + size, -edge - deep, -edge, h, h + tall, look, "front left right back top");
        break;
      }
    }
  }

  // 벽 f 앞에 두른 띠. path는 바깥 가장자리 [벽을 따라, 높이]이고 가는 방향의 왼쪽이 바깥이다. 안쪽으로 thick만큼 두껍고 벽에서 o0~o1만큼 나온다.
  // face는 앞면, skin은 바깥면, inner는 안쪽 면, glow는 안쪽 모서리를 따라 켜진 가는 등의 생김새다
  hoop(f, path, thick, o0, o1, { face, skin = face, inner = skin, glow }) {
    const n = path.length, turn = path.map((p, i) => { // 가장자리마다 바깥을 향한 방향과 모퉁이에서 늘어나는 두께
      const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], one = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, two = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
      const x = -(i ? (p[1] - a[1]) / one : 0) - (i < n - 1 ? (b[1] - p[1]) / two : 0), y = (i ? (p[0] - a[0]) / one : 0) + (i < n - 1 ? (b[0] - p[0]) / two : 0), l = Math.hypot(x, y) || 1;
      return [x / l, y / l, Math.min(1.6, i && i < n - 1 ? 2 / l : 1)];
    }), rim = (i, deep) => [path[i][0] - turn[i][0] * turn[i][2] * deep, path[i][1] - turn[i][1] * turn[i][2] * deep], far = [0];
    for (let i = 1; i < n; i++) far.push(far[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const put = ([s, h], out, a, b, c, u, v, look) => this.shell.point(f.a[0] + f.ux * s + f.nx * out, h, f.a[1] + f.uy * s + f.ny * out, f.ux * a + f.nx * c, b, f.uy * a + f.ny * c, u, v, 0, 9, look), wide = face.tile?.[0] || 1, { shell } = this;
    for (let i = 0; i + 1 < n; i++) {
      const j = i + 1, [a, b] = turn[i], [c, d] = turn[j], u = far[i] / wide, w = far[j] / wide;
      shell.quad(put(rim(i, thick), o1, 0, 0, 1, u, 0, face), put(rim(j, thick), o1, 0, 0, 1, w, 0, face), put(path[j], o1, 0, 0, 1, w, 1, face), put(path[i], o1, 0, 0, 1, u, 1, face));
      shell.quad(put(path[i], o0, a, b, 0, 0, 0, skin), put(path[i], o1, a, b, 0, 1, 0, skin), put(path[j], o1, c, d, 0, 1, 1, skin), put(path[j], o0, c, d, 0, 0, 1, skin));
      shell.quad(put(rim(i, thick), o1, -a, -b, 0, 0, 0, inner), put(rim(i, thick), o0, -a, -b, 0, 1, 0, inner), put(rim(j, thick), o0, -c, -d, 0, 1, 1, inner), put(rim(j, thick), o1, -c, -d, 0, 0, 1, inner));
      if (glow) shell.quad(...[[i, thick + 0.012], [j, thick + 0.012], [j, thick - 0.055], [i, thick - 0.055]].map(([k, deep]) => put(rim(k, deep), o1 + 0.012, 0, 0, 1, 0, 0, glow)));
    }
    if (glow) this.glow?.path(path.map((_, i) => { const [s, h] = rim(i, thick); return [...this.at(f, s, o1 + 0.04), h]; }), "warm", { power: 0.7, size: 0.04, halo: 1.1 });
    for (const [i, k] of [[0, -1], [n - 1, 1]]) { // 양 끝
      const [a, b] = turn[i], x = b * k, y = -a * k, ends = [put(rim(i, thick), o0, x, y, 0, 0, 0, skin), put(rim(i, thick), o1, x, y, 0, 1, 0, skin), put(path[i], o1, x, y, 0, 1, 1, skin), put(path[i], o0, x, y, 0, 0, 1, skin)];
      shell.quad(...(k < 0 ? ends : ends.reverse()));
    }
  }

  // 벽 f의 땅에서 1층 바닥까지. text의 칸 하나가 그 높이를 다 차지한다
  foot(f, text, paint, seed) {
    const { base, plinth, story, shell } = this, high = plinth - base, from = -high / story;
    shell.on(f, 0, f.long, base - 1.5, base, this.look("plain", paint, seed), [0, Math.max(1, Math.round(f.long / 2.4))], [0, 1.5 / story]);
    return lay(text, f.long, (name) => this.cell(name)).map((t, k) => {
      const [{ name, turn }] = t.by, { wide, tall, out } = this.cell(name), plain = name === "_" || name === "plain", many = plain ? Math.max(0.5, Math.round(((t.to - t.from) / wide) * 2) / 2) : 1;
      shell.on(f, t.from, t.to, base, plinth, this.look(plain ? "plain" : name, t.paint || paint, (seed + k * 0.137) % 1, { turn }), [0, many], [0, plain ? high / tall : 1]);
      out?.(this, f, t.from, t.to, 0, base, turn);
      return { from: t.from, to: t.to, by: t.by, low: from, high: 0, first: from, step: high / story, many };
    });
  }

  // 칸 하나를 from층부터 to층까지 붙인다
  strip(f, t, from, to, paint, seed) {
    const { wide, tall, tile } = this.cell(t.name), step = Math.max(1, Math.round(tall / this.story)), long = t.to - t.from, plain = t.name === "_" || t.name === "plain", name = (n) => (n === "_" ? "plain" : n);
    const many = plain ? Math.max(0.5, Math.round((long / wide) * 2) / 2) : tile ? Math.max(1, Math.round(long / wide)) : 1, first = step > 1 ? from : 0, n = t.by.length, which = (floor) => t.by[Math.floor((floor - first) / step) % n]; // 두 층짜리 칸은 구간의 첫 층에서 시작한다
    for (let a = from; a < to;) {
      let b = to;
      if (n > 2) { b = a + step; while (b < to && which(b) === which(a)) b += step; b = Math.min(b, to); }
      const p = n > 2 ? which(a) : t.by[0], q = n > 2 ? p : t.by[n - 1];
      this.shell.on(f, t.from, t.to, this.height(a), this.height(b), this.look(name(p.name), paint, seed, { turn: p.turn, other: name(q.name), back: q.turn }), [0, many], [(a - first) / step, (b - first) / step]);
      a = b;
    }
    for (let floor = from; floor < to; floor += step) { const { name: key, turn } = which(floor); this.cell(key).out?.(this, f, t.from, t.to, floor, this.height(floor), turn, paint); }
    return { from: t.from, to: t.to, by: t.by, low: from, high: to, first, step, many };
  }

  // 벽 f를 칸으로 덮고 난간벽을 올린다. zones는 층의 구간, tops는 벽을 따라 어느 조각의 높이까지 올라가는지, lift는 난간벽의 높이
  clad(f, zones, tops, seed, lift) {
    const strips = [], { shell, story, style } = this;
    for (const { from, to, text, paint: color } of zones) lay(text, f.long, (name) => this.cell(name)).forEach((t, k) => {
      const { tile, cap = "plain" } = this.cell(t.name), mid = (t.from + t.to) / 2, paint = t.paint || color, luck = (seed + k * 0.137) % 1;
      const parts = t.name === "_" || tile ? tops.map(([a, b, piece]) => [Math.max(a, t.from), Math.min(b, t.to), piece]).filter(([a, b]) => b - a > 0.02) : [[t.from, t.to, tops.find(([a, b]) => mid >= a && mid <= b)?.[2]]];
      for (const [a, b, piece] of parts) {
        const end = Math.min(to, piece?.levels ?? 0), y = this.height(end), up = piece?.lift ?? lift;
        if (end <= from) continue;
        strips.push(this.strip(f, { ...t, from: a, to: b }, from, end, paint, luck));
        if (end < piece.levels) continue;
        shell.on(f, a, b, y, y + up, this.look(cap, paint, luck), [0, Math.max(0.5, Math.round(((b - a) / this.cell(cap).wide) * 2) / 2)], [0, up / story]);
        if (t.rise) this.rise(f, { ...t, from: a, to: b }, y + up, paint, cap);
      }
    });
    const lip = this.flat(zones[zones.length - 1].paint);
    for (const [a, b, piece] of tops) { // 난간벽의 안쪽과 윗면, 그 위의 유리
      if (!piece) continue;
      const y = this.height(piece.levels) + (piece.lift ?? lift);
      shell.wall(this.at(f, b, -0.3), this.at(f, a, -0.3), y - 1.2, y, lip);
      shell.cap([this.at(f, a - 0.05, -0.3), this.at(f, b + 0.05, -0.3), this.at(f, b + 0.05, 0.05), this.at(f, a - 0.05, 0.05)], y + 0.01, lip);
      if (style.rail && !piece.lift && y - this.base > 20) this.pane(f, a, b, -0.12, y, y + style.rail.high, style.rail.tint);
    }
    return strips;
  }
}

// ── 셰이더 ──────────────────────────────────────────────────

const centered = (glsl) => glsl.split("varying vec4 vWall").join("centroid varying vec4 vWall"); // 모서리의 화소가 면 바깥의 칸을 읽어 점점이 튀지 않게

const TOWER_HEAD = /* glsl */ `
${MATTER_GLSL}
uniform sampler2DArray uSheet;
uniform sampler2D uPlan, uInk, uCells, uMarks;
uniform int uShow;
uniform vec4 uPick;
uniform vec2 uFloor;
float glass = 0., rail = 0., film = 0., dimmed = 0., shine = .2, gloss = 0., lamp = 0., painted = 0.;
vec3 behind = vec3(0.), pane = vec3(0.), glassTint = vec3(1.), spill = vec3(0.);
${trim(INDOORS, (name, op, value) => (name === "inner" && op === "==" && ![HOME, STAIR].includes(value) ? false : null))}
// 로비의 안벽: 나무 살, 돌판, 짙은 판이 번갈아 오고 천장 모서리에서 빛이 흘러내린다
vec3 hallWall(vec2 p, float seed) {
  float x = fract(p.x / 2.7), r = hash(vec2(floor(p.x / 2.7), floor(seed * 61.)));
  vec3 c = r < .42 ? vec3(.30, .185, .105) * mix(.6, 1.05, step(.24, fract(p.x / .09))) : r < .8 ? vec3(.50, .48, .44) * mix(.7, 1., step(.014, abs(fract(p.y / 1.3) - .5))) : vec3(.10, .105, .11);
  return c * step(.012, x) * (.34 + 1.5 * exp(-max(3.9 - p.y, 0.) * .8));
}
vec3 hallTop(vec2 p) { return vec3(.6) + step(abs(fract(p.y / 1.5) - .5), .03) * 4.5; } // 천장의 가는 등
// 1층의 로비. at은 벽을 따라 잰 자리와 땅에서의 높이라서, 창이 나뉘어 있어도 방 하나로 이어져 보인다
vec3 lobby(vec2 at, vec3 ray, float seed, float sun, float near) {
  float deep = 5.4, high = 3.9, t = min(ray.y < 0. ? max(at.y, .01) / -ray.y : max(high - at.y, .01) / max(ray.y, 1e-4), deep / ray.z);
  vec3 hit = vec3(at + ray.xy * t, ray.z * t), c, warm = mix(vec3(1., .78, .54), vec3(1., .91, .80), hash(vec2(floor(seed * 61.), 4.)));
  if (hit.z > deep - .001) c = hallWall(hit.xy, seed);
  else if (ray.y > 0.) c = hallTop(hit.xz);
  else { // 돌바닥에 안벽과 등이 비친다
    vec3 up = hit + vec3(ray.x, -ray.y, ray.z) * min((deep - hit.z) / ray.z, high / max(-ray.y, 1e-4));
    vec2 slab = abs(fract(hit.xz / vec2(1.2, .8)) - .5);
    c = vec3(.30, .285, .26) * step(max(slab.x, slab.y), .494) + (up.y > high - .01 ? hallTop(up.xz) : hallWall(up.xy, seed)) * .2;
  }
  c = mix(vec3(.30, .26, .21), c, near);
  return c * (warm * mix(.24, .8, uNight) + (uHorizon * .3 + uSunColor * .1 * sun) * exp(-hit.z * .42) * (1. - uNight * .93));
}
vec3 riverColor(float v) { return v < .5 ? ${rgb("#B9B1A4")} : mix(${rgb("#CFE0F2")}, ${rgb("#0F4FB4")}, pow(clamp(v / 120., 0., 1.), .8)); }
vec3 sunColor(float v) { return v < .5 ? ${rgb("#8792A0")} : mix(${rgb("#F5E8CB")}, ${rgb("#E06A00")}, pow(clamp(v / 96., 0., 1.), .9)); }
// 유리와 반들반들한 판에 비친 바깥을 얹는다
vec3 polished(vec3 c, vec3 hit) {
  if (glass < .004 && gloss < .01) return c;
  vec3 v = normalize(vAt - cameraPosition), r = reflect(v, pane);
  vec3 m = glass > .004 || gloss > .3 ? mirrored(r, vAt.y) : mix(uHorizon * .3 * (1. - uNight * .7), skyColor(normalize(vec3(r.x, max(r.y, .02), r.z))), smoothstep(-.05, .4, r.y)); // 돌과 판에는 흐릿하게만 비친다
  float f = pow(1. - clamp(-dot(v, pane), 0., 1.), 5.), s = max(dot(r, uSun), 0.);
  float seen = clamp(dot(hit, vec3(.333)) / max(dot(uSunColor, vec3(.333)) * max(dot(pane, uSun), .04), .02), 0., 1.);
  vec3 sun = uSunColor * seen * (pow(s, 2600.) * 5. + pow(s, 140.) * .05);
  vec3 g = mix(behind, m * mix(vec3(1.), glassTint * 1.45, .45), shine + (1. - shine) * f) + sun;
  return mix(mix(c, m, gloss * (.35 + .65 * f)) + sun * gloss * .5, g, glass);
}`;

const TOWER_COLOR = /* glsl */ `
int code = int(vLook.x + .5), id = (int(floor(vWall.y) + 64.) & 1) == 0 ? code & 255 : code >> 8, layer = id >> 1;
float flip = (id & 1) == 1 ? -1. : 1., seed = vLook.z;
int dye = int(vLook.y + .5); ivec2 ink = ivec2(dye % ${FOLD} * ${INKS}, dye / ${FOLD});
vec4 wallP = texelFetch(uInk, ink, 0), altP = texelFetch(uInk, ink + ivec2(1, 0), 0), frameP = texelFetch(uInk, ink + ivec2(2, 0), 0), glassP = texelFetch(uInk, ink + ivec2(3, 0), 0), moreP = texelFetch(uInk, ink + ivec2(4, 0), 0);
vec3 face = normalize(vFace), toward = vAt - cameraPosition;
bool lying = abs(face.y) > .5;
vec3 along = lying ? vec3(1., 0., 0.) : normalize(vec3(face.z, 0., -face.x));
vec2 m = lying ? vec2(vAt.x, -vAt.z) : vec2(dot(vAt, along), vAt.y), mx = dFdx(m), my = dFdy(m);
float far = length(toward), rise = vAt.y - vLook.w, foot = max(length(mx), length(my)), fine = 1. - smoothstep(.06, .4, foot);
toward /= far;
pane = face;
shine = glassP.a;
glassTint = glassP.rgb;
vec2 size = texelFetch(uPlan, ivec2(0, layer), 0).xy, f = vec2(fract(vWall.x), fract(vWall.y)), px = mx / size, py = my / size;
if (flip < 0.) f.x = 1. - f.x;
px *= vec2(flip, -1.); py *= vec2(flip, -1.);
vec2 at = f * size;
vec4 t = textureGrad(uSheet, vec3(f.x, 1. - f.y, float(layer)), px, py);
int k = int(texelFetch(uPlan, ivec2(${1 + HOLES * 2} + int(f.x * ${MAP}.) + (f.y < .5 ? 0 : ${MAP}), layer), 0).r + .5);
if (k < ${HOLES}) {
  vec4 hole = texelFetch(uPlan, ivec2(1 + k, layer), 0), kind = texelFetch(uPlan, ivec2(${1 + HOLES} + k, layer), 0);
  float fence = floor(kind.x / 16.);
  kind.x -= fence * 16.;
  if (at.x > hole.x && at.x < hole.y && at.y > hole.z && at.y < hole.w) {
    vec4 room = vec4(max(hole.x, 0.), min(hole.y, size.x), hole.zw);
    vec2 span = room.yw - room.xz, q = clamp((at - room.xz) / span, 0., 1.), who = vec2(floor(vWall.x) * 8. + float(k) + seed * 97., floor(vWall.y) + floor(seed * 53.)), ray = vec2(dot(toward, along) * flip, toward.y) / max(-dot(toward, face), .1);
    float close = 1. - smoothstep(.03, .085, foot), sun = 1., deep = kind.y;
    if (kind.x < .5) spill = bulbOf(${HOME}, who, span.x) * .12;
    if (close > 0.) {
      vec3 toSun = vec3(dot(uSun, along) * flip, uSun.y, max(dot(uSun, face), .05));
      vec2 g = at + ray * deep;
      if (g.x > hole.x && g.x < hole.y && g.y > hole.z && g.y < hole.w) { // 시선이 안쪽 면에 닿는다
        t = mix(t, textureGrad(uSheet, vec3(clamp(g.x / size.x, 0., 1.), 1. - g.y / size.y, float(layer)), px, py), close);
        sun = mix(1., within(g + toSun.xy / toSun.z * deep, hole, .012), close);
        q = mix(q, clamp((g - room.xz) / span, 0., 1.), close);
        vec2 e = min(g - hole.xz, hole.yw - g);
        open = mix(1., .55 + .45 * smoothstep(0., .35, min(e.x, hole.w - g.y)), close);
        sunny = sun;
      } else { // 창틀 옆면
        vec2 to = vec2(ray.x > 0. ? hole.y - at.x : at.x - hole.x, ray.y > 0. ? hole.w - at.y : at.y - hole.z) / max(abs(ray), vec2(1e-4));
        float reach = min(to.x, to.y);
        vec2 r = at + ray * reach;
        bent = to.x < to.y ? along * flip * -sign(ray.x) : vec3(0., -sign(ray.y), 0.);
        spill *= mix(1., 4., close); // 켜진 창에서 창틀 옆면으로 새어 나온 빛
        t = mix(t, vec4(0., 0., 0., .76), close);
        sunny = mix(1., within(r + toSun.xy / toSun.z * reach + vec2(0., .001), hole + vec4(-.02, .02, -.02, .02), .012), close);
        open = .72;
      }
    }
    if (kind.x > .5 && kind.x < 1.5) { float dark = hash(who); t.a = mix(t.a, t.a * mix(.3, 2.3, step(.62, dark) * dark), t.g); } // 살창은 검은 것과 회색이 섞여 있다
    if (t.r > .003) {
      vec3 look = vec3(dot(toward, along), toward.y, max(-dot(toward, face), .02));
      int inner = int(kind.x + .5);
      float near = 1. - smoothstep(.02, .09, foot);
      behind = (inner == ${LOBBY} ? lobby(vec2(m.x, rise), look, seed, sun, near) : indoors(inner, q, span, who, vec3(look.x * flip, look.yz), sun, foot)) * mix(glassP.rgb * glassP.rgb * 1.3, vec3(.9), .75 * uNight); // 낮에는 색유리를 두 번 지나온 빛이라 어둡다
      if (inner == ${LOBBY}) shine *= mix(1., .3, uNight); // 불 켜진 로비에는 바깥이 거의 비치지 않는다
      // 유리마다 아주 조금씩 다르게 기울어 비친 풍경이 조각난다
      float turn = floor(q.x * kind.z);
      vec2 lean = (vec2(hash(who + turn * 3.7), hash(who * 1.9 + turn)) - .5) * kind.w;
      pane = normalize(face + along * (lean.x * .022 + (fract(q.x * kind.z) - .5) * .007) + vec3(0., lean.y * .014 + (q.y - .5) * .006, 0.));
    }
    if (fence > .5) { // 창 앞의 난간: 바닥에서 1.25m쯤인 손잡이 아래에 쇠창살이나 유리를 세운다. 멀면 살이 덮는 만큼만 옅게 칠한다
      vec2 p = vec2(at.x - room.x, at.y - max(hole.z, 0.)), w = max(vec2(length(vec2(mx.x, my.x)), length(vec2(mx.y, my.y))), vec2(1e-4));
      float high = max(1.25 - hole.z, .5), top = band(p.y, high - .055, high, w.y), low = band(p.y, .07, .105, w.y), under = 1. - smoothstep(high - w.y * .5, high + w.y * .5, p.y);
      if (fence < 1.5) {
        float bars = mix(band(fract(p.x / .115), .38, .62, w.x / .115), .24, smoothstep(.35, .9, w.x / .115)), posts = band(abs(fract(p.x / 1.15) - .5), -1., .02, w.x / 1.15);
        rail = max(max(top, low), max(bars, posts) * under);
        dimmed = under * .16;
      } else {
        float posts = band(abs(fract(p.x / 1.3) - .5), -1., .014, w.x / 1.3);
        rail = max(top * .85, posts * under * .7);
        film = under;
      }
    }
  }
}
t.rgb = clamp((t.rgb - .5) * clamp(size.y / (foot * 1.37 * float(textureSize(uSheet, 0).y)), 1., 4.) + .5, 0., 1.); // 가까이에서도 창틀의 가장자리가 흐려지지 않게
t = mix(t, vec4(0., 1., 0., .84), rail); // 난간은 창틀과 같은 색이고 벽면에서 볕을 다 받는다
sunny = mix(sunny, 1., rail);
open = mix(open, 1., rail);
if (rail > .5) pane = face;
behind = mix(behind * (1. - dimmed), behind * .72 + vec3(.13, .165, .16) * (uHorizon * .5 + uSunColor * .08) * (1. - uNight * .9), film * .8);
shine += film * .1;
glass = t.r;
float bare = 1. - t.r;
bool other = t.b > .5;
int stuff = int((other ? altP.a : wallP.a) + .5);
vec3 skin = wallP.rgb, second = altP.rgb, grain = vec3(1.);
gloss = (other ? moreP.z : moreP.y) * bare * (1. - t.g);
if (fine > 0.) { // 가까이에서 보이는 재질의 결
  int photo = stuff == ${SEDUM} ? ${MATTER.grass} : stuff == ${GRAVEL} || stuff == ${GRANITE} ? ${MATTER.concrete} : ${MATTER.plaster};
  Skin s = skinOf(photo, m, mx, my);
  float strong = fine * (stuff == ${SEDUM} ? .9 : stuff == ${GRAVEL} ? .8 : moreP.w);
  grain = mix(vec3(1.), patternOf(photo, s.color), strong);
  if (stuff == ${GRANITE}) grain *= mix(1., mix(.6, 1.46, smoothstep(.22, .78, texture2D(uNoise, m * 2.9).a)), 1. - smoothstep(.01, .08, foot));
  if (!lying && dot(bent, bent) < .5) bent = normalize(face + (along * s.slope.x + vec3(0., 1., 0.) * s.slope.y) * strong * .5 * (1. - t.g));
}
if (stuff == ${GRANITE} && !lying) { // 돌판의 줄눈과 판마다 다른 빛깔
  vec2 q = vec2(m.x / 1.2, (m.y - uFloor.x) / uFloor.y * 4.), w = max(fwidth(q), vec2(1e-4));
  grain *= (.9 + .2 * hash(floor(q))) * (1. - .5 * (1. - band(q.x, .004, .996, w.x) * band(q.y, .008, .992, w.y)) * (1. - smoothstep(.05, .3, foot)));
}
skin = ((skin * max(bare - t.g - t.b, 0.) + second * t.b) * grain + frameP.rgb * t.g) / max(bare, .02) * t.a * 1.25;
// 비바람 자국
float streak = texture2D(uNoise, vec2(m.x * .31, m.y * .011 + seed)).r * .6 + texture2D(uNoise, vec2(m.x * 1.3, m.y * .03)).g * .4, blot = texture2D(uNoise, m * .023 + seed).b;
skin *= 1. - moreP.x * (.42 * smoothstep(.45, .85, streak) + .22 * smoothstep(.4, .8, blot));
if (!lying) {
  open *= mix(.5, 1., smoothstep(-.3, 7., rise));
  if (vWall.w < 8.9) open *= mix(.5, 1., smoothstep(0., 3.6, vWall.w));
}
lamp = frameP.a < 0. ? -frameP.a : frameP.a * uNight; // 0보다 작으면 늘 켜져 있다
if (uShow > 0 && vWall.z >= 1.) { // 드론에서 고른 색: 칸은 자료의 창 폭을 따른다
  vec2 b = vec2(vWall.z - 1., (vAt.y - uFloor.x) / uFloor.y), w = max(fwidth(b), vec2(1e-4));
  ivec2 q = ivec2(floor(b));
  if (q.y >= 0 && q.y < textureSize(uCells, 0).y) {
    vec4 c = texelFetch(uCells, q, 0) * 255., mark = texelFetch(uMarks, q, 0);
    if (c.r < 254.5) {
      vec3 tint = uShow == 1 ? riverColor(c.r) : uShow == 2 ? sunColor(c.g) : mix(vec3(.72, .71, .68), mark.rgb, mark.a);
      skin = mix(skin, tint, .94) * (1. - (1. - band(b.x, .04, .96, w.x) * band(b.y, .05, .95, w.y)) * .3);
      painted = uShow == 3 ? mark.a : 1.;
      glass *= .1;
      gloss = 0.;
    }
    if (uPick.z > .5 && q.x == int(uPick.x) && q.y == int(uPick.y)) { skin = vec3(1., .82, .2); painted = 1.; glass = 0.; gloss = 0.; }
  }
}
diffuseColor.rgb = skin;`;

// ── 세우기 ──────────────────────────────────────────────────

// 단지 하나의 벽과 지붕을 모은다. blocks의 동마다 base는 땅, plinth는 1층 바닥의 높이, story는 한 층의 높이다
// sheet: 이미 만들어 둔 칸 그림(tour-homes.js). 그때는 동마다 돌의 색이 다를 수 있다(style.stoneOf)
export function raise(style, blocks, renderer, size, glow, sheet = new Sheet(style, renderer, size)) {
  const shell = new Shell(style.stoneOf ? 4000 : 60000), rails = new Pile(style.stoneOf ? 16 : 12000), boards = [], porches = [], walls = [], lamps = [], bars = [], kit = new Kit({ sheet, style, shell, rails, boards, porches, lamps, bars, glow, busy: [] });
  let bay = 0;
  blocks.forEach((block, b) => {
    const { base, plinth, story } = block, stone = style.stoneOf?.(block) ?? style.stone;
    Object.assign(kit, { block, base, plinth, story });
    kit.busy.length = 0;
    const wings = block.wings.map(({ ring, top, levels, bays }, w) => {
      const lift = top - kit.height(levels), seedOf = (i) => ((b * 7 + w * 3 + i) * 0.6180339) % 1, many = (i) => bays?.[i] || 0;
      const faces = sides(ring).map((f, i) => { const first = bay; bay += many(i); return { ...f, i, wing: w, levels, top, bays: many(i), first }; }), mass = new Mass(ring, faces, levels, style.mass?.(block, w)), foots = style.foot?.(block, w, faces);
      style.plan(block, w, faces).forEach((zones, i) => {
        const f = faces[i], seed = seedOf(i), tops = mass.along(f, -0.15);
        if (style.stoneOf && base > 6) shell.on(f, 0, f.long, base - 10, base - 1.5, kit.look("plain", stone, seed), [0, Math.max(1, Math.round(f.long / 2.4))], [0, 3]); // 비탈에 선 동의 축대
        if (stone && !foots) shell.on(f, 0, f.long, base - 1.5, plinth, kit.look("plain", stone, seed), [0, Math.max(1, Math.round(f.long / 2.4))], [0, (plinth - base + 1.5) / story]);
        const strips = [...(foots ? kit.foot(f, foots[i], stone, seed) : []), ...kit.clad(f, zones, tops, seed, lift)];
        // 조명으로 훑을 빈 벽: 6층에 창이 없는 칸들을 이어 붙인다
        f.bare = [];
        for (const t of strips.filter((t) => t.low <= 5 && t.high > 5).sort((a, b) => a.from - b.from)) {
          const last = f.bare[f.bare.length - 1];
          if (t.by.some(({ name }) => name !== "_" && kit.cell(name).holes?.length)) continue;
          if (last && t.from - last[1] < 0.05) last[1] = t.to; else f.bare.push([t.from, t.to]);
        }
        style.trim?.(kit, f, { tops, lift, strips });
        walls.push({ block: b, wing: w, a: f.a, c: f.b, long: f.long, bays: f.bays, first: f.first, levels, top, nx: f.nx, ny: f.ny, plinth, story, tops: tops.map(([, to, piece]) => [to, piece?.levels ?? 0]), strips });
      });
      for (const piece of mass.pieces) {
        piece.deck = kit.height(piece.levels) + (piece.lift ? piece.lift - 0.8 : 0.1);
        shell.cap(piece.ring, piece.deck, kit.flat("roof"));
        if (mass.pieces.length > 1) sides(piece.ring).forEach((f, i) => { // 낮은 지붕 위로 드러난 벽
          for (const [from, to, low] of f.long > 0.3 ? mass.along(f, 0.15) : []) {
            if (!low || low === piece || to - from < 0.2 || low.levels > piece.levels || (low.levels === piece.levels && (low.lift ?? lift) >= (piece.lift ?? lift))) continue;
            const g = { ...f, a: kit.at(f, from, 0), b: kit.at(f, to, 0), long: to - from, dent: 0, bays: 0 }, zones = [{ from: low.levels, to: piece.levels, text: piece.text, paint: style.skin }];
            if (low.levels < piece.levels) { kit.clad(g, zones, [[0, g.long, piece]], seedOf(i + 40), lift); style.trim?.(kit, g, { tops: [[0, g.long, piece]], lift, from: low.levels }); continue; }
            shell.on(g, 0, g.long, kit.height(low.levels), kit.height(piece.levels) + piece.lift, kit.look("plain", style.skin), [0, Math.max(1, Math.round(g.long / 2.4))], [0, piece.lift / story]); // 층수는 같고 난간벽만 높다
          }
        });
      }
      return { ring, faces, mass, levels, lift };
    });
    style.roof(kit, block, wings);
    style.porch?.(kit, block);
    if (glow) style.night?.(kit, block, wings);
  });
  return { sheet, shell, rails, boards, porches, walls, lamps, bars, kit, bay };
}

export function towerMaterial(uniforms) {
  return dress(new MeshLambertMaterial(), "towers", {
    uniforms: { ...uniforms, ...matter }, vertexHead: centered(PILE_HEAD), vertex: PILE_VERTEX, head: centered(PILE_FRAGMENT) + TOWER_HEAD, color: TOWER_COLOR,
    light: `outgoingLight = polished(outgoingLight + diffuseColor.rgb * diffuseColor.g * open * uHorizon * .32 * (1. - uNight), sunHit) + diffuseColor.rgb * (lamp + painted * uNight * .5 + spill * (1. - glass));`, // 흰 벽끼리 주고받는 빛
  });
}

function meshesOf({ sheet, shell, rails }, uniforms) {
  const body = new Mesh(shell.geometry(), towerMaterial({ ...uniforms, ...sheet.uniforms })), glass = new Mesh(rails.geometry(), paneMaterial());
  body.castShadow = body.receiveShadow = glass.receiveShadow = true;
  glass.renderOrder = 6;
  body.userData.textures = [...Object.values(sheet.uniforms), uniforms.uCells, uniforms.uMarks].map((u) => u.value);
  return [body, glass];
}

// 벽의 s, h(m) 자리에 유리가 끼어 있는지
export const glassOf = (kit) => (wall, s, h) => {
  const level = (h - wall.plinth) / wall.story, t = wall.strips.find((o) => s >= o.from && s <= o.to && level >= o.low && level < o.high);
  if (!t) return false;
  const row = Math.floor((level - t.first) / t.step), { name, turn } = t.by[row % t.by.length], { wide, holes = [] } = kit.cell(name), u = (((s - t.from) / (t.to - t.from)) * t.many) % 1, x = (turn ? 1 - u : u) * wide, y = (level - t.first - row * t.step) * wall.story;
  return holes.some((o) => glazed(o) && x > o.x0 + o.left && x < o.x1 - o.right && y > o.y0 + o.sill && y < o.y1);
};

const blank = (wide, tall, data) => still(new DataTexture(data || new Uint8Array(wide * tall * 4), wide, tall, RGBAFormat));

// 이 단지. 벽마다 한강이 보이는 각도와 햇빛 시간을 칠하고 고른 집을 짚을 수 있다
export function buildTowers(data, shape, renderer, style, glow) {
  const [plinth, story] = data.floor, made = raise(style, shape.blocks.map((b) => ({ ...b, base: 0, plinth, story })), renderer, undefined, glow), { bay, kit, boards, porches } = made, walls = made.walls.filter((w) => w.bays);
  // 칸마다 한강이 보이는 각도와 햇빛 시간: 가로가 칸, 세로가 층
  const floors = Math.max(...walls.map((w) => w.levels)), cells = new Uint8Array(bay * floors * 4).fill(255);
  const { river, sun, run } = Object.fromEntries(Object.entries(data.cells).map(([k, v]) => [k, bytes(v)]));
  let from = 0;
  for (const wall of walls) {
    wall.cell = from;
    for (let k = 0; k < wall.bays; k++) for (let f = 0; f < wall.levels; f++, from++) cells.set([river[from], sun[from]], (f * bay + wall.first + k) * 4);
  }
  if (from !== river.length) throw new Error("창의 수가 자료와 다르다");
  const marks = blank(bay, floors), uniforms = { uCells: { value: blank(bay, floors, cells) }, uMarks: { value: marks }, uShow: { value: 0 }, uPick: { value: new Vector4() }, uFloor: { value: new Vector2(plinth, story) } }, group = new Group();
  group.add(...meshesOf(made, uniforms));
  return { group, walls, uniforms, marks, floors, bays: bay, boards, porches, glassAt: glassOf(kit), values: { river, sun, run } };
}

export const ESTATE = [192, 320]; // 둘레 단지의 칸 그림 하나의 화소

// 둘레의 이름난 단지들. 멀찍이서 보는 일이 많아 칸 그림은 작게 굳힌다. stuff는 무늬 없는 것을 모으는 더미, bars는 사람이 지나가지 못하는 벽이다
export function buildEstates(data, shape, renderer, styles, stuff, glow) {
  const names = new Map(data.labels), empty = blank(1, 1), meshes = [], boards = [], porches = [], walls = [], bars = [], lights = [], gates = []; // gates: 걸어 들어갈 공동현관(tour-inside.js)
  for (const style of styles) {
    const look = data.looks.findIndex(([name]) => name === style.of) + 1, { floors, story, plinth, lift = 1.2 } = style;
    const blocks = shape.around.flatMap(({ ring, base, look: own }, i) => {
      const name = names.get(i), levels = floors[name];
      return own === look && levels ? [{ name, base, plinth: base + plinth, story, doors: data.entries.filter(([n]) => n === i).map(([, wall, s]) => [wall, s / 100]), wings: [{ ring, levels, top: base + plinth + levels * story + lift }] }] : [];
    });
    const made = raise(style, blocks, renderer, ESTATE, glow), glassAt = glassOf(made.kit), more = style.marks?.({ solid: stuff, glass: made.rails, boards: made.boards, glow }, blocks);
    bars.push(...made.bars, ...(more?.walls || []));
    lights.push(...made.lamps, ...(more?.lights || []));
    for (const b of blocks) {
      const { ring, levels } = b.wings[0], faces = sides(ring), doors = more?.doors?.filter(([name]) => name === b.name).map(([, d]) => d) || b.doors.map(([i, s]) => { const f = faces[i], half = Math.min(3.2, s - 0.2, f.long - s - 0.2); return { at: [f.a[0] + f.ux * s + f.nx * 0.05, f.a[1] + f.uy * s + f.ny * 0.05], n: [f.nx, f.ny], h: b.base + 0.035, wide: half * 2 - 0.5, tall: 3.4 }; });
      if (doors.length) gates.push({ name: style.of, number: `${b.name}동`, set: "lux", year: style.year, base: b.base, plinth: b.plinth, story, levels, doors, ring });
    }
    meshes.push(...meshesOf(made, { uCells: { value: empty }, uMarks: { value: empty }, uShow: { value: 0 }, uPick: { value: new Vector4() }, uFloor: { value: new Vector2(plinth, story) } }));
    boards.push(...made.boards);
    porches.push(...made.porches);
    walls.push(...made.walls.map((w) => ({ ...w, glassAt, of: style.of })));
  }
  return { meshes, boards, porches, walls, bars, lights, gates };
}
