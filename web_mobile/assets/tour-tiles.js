// 3D 임장의 구역: 도시를 800m 네모로 나눠, 걷는 사람이 선 구역 하나만 세운다. 끝에 다가가면 옆 구역을 미리 받아 두었다가 이어서 연다.
// 구역 0,0은 손으로 다듬은 아크로리버파크이고, 나머지는 scripts/build_region.py가 지도에서 만든다.
// 앱의 첫 화면도 어느 단지에 3D가 있는지 보느라 이 파일을 읽으므로, 다른 파일은 부르지 않는다.
const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

export const HOME = "0_0";
const LAT = 37.50632, LNG = 126.99402, KY = 110990, KX = 111320 * Math.cos((LAT * Math.PI) / 180); // 구역 0,0의 가운데. build_tour.py의 Frame과 같다
const CORE = [-460, -460, 640, 460]; // 손으로 다듬은 동네의 네모(서, 남, 동, 북). 이 안에서는 늘 그 모델을 보여 준다
const PAST = 50; // 경계를 이만큼(m) 넘어서야 바꾼다. 경계 위를 서성일 때 자꾸 바뀌지 않게
const SOON = 170; // 경계까지 이만큼 남으면 옆 구역을 미리 받는다

const V = new URL(import.meta.url).search;
const within = ([x0, y0, x1, y1], x, y, pad) => x > x0 - pad && x < x1 + pad && y > y0 - pad && y < y1 + pad;

// 이 브라우저가 화면 뒤에서 그림을 그릴 수 있는지. 아니면 구역마다 로딩 화면을 두는 예전 방식으로 걷고, 조각만 있는 구역(light)은 빼 둔다
export const able = () => typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap !== "undefined";

export class Tiles {
  constructor() { this.kept = new Map(); this.step = 800; this.list = {}; this.visits = []; } // visits: 찾아갈 큰 건물. tour-sites.js의 VISITS

  // 어느 구역이 있는지. 받지 못하면 처음 연 구역만 걷는다
  async open() {
    try {
      const r = await fetch(new URL(`./tour/t/tiles.json${V}`, import.meta.url));
      if (r.ok) Object.assign(this, await r.json(), { list: null });
      this.list = this.tiles || {};
      if (!able()) this.list = Object.fromEntries(Object.entries(this.list).filter(([, row]) => !row.light));
    } catch { this.list = {}; }
  }

  // 그 위도와 경도가 어느 구역의 어디인지. 만들지 않은 곳이면 null
  spot(lat, lng) {
    const gx = (lng - LNG) * KX, gy = (lat - LAT) * KY, id = this.owner(HOME, gx, gy, 0), [x, y] = this.shift(HOME, id, gx, gy);
    return id === HOME && !within(CORE, gx, gy, 0) ? null : { tile: id, at: [x, y] };
  }

  // 구역 0,0의 가운데에서 동쪽으로 x, 북쪽으로 y(m) 떨어진 자리의 구와 동. scripts/tour_dongs.py가 건물마다 적힌 법정동으로 서울을 25m 칸으로 나눠 두었다.
  // 처음 물을 때 받기 시작한다. 아직 받지 못했거나 서울 밖이면 ""
  dongAt(x, y) {
    if (!this.land) {
      this.land = {};
      fetch(new URL(`./tour/dongs.json.br${V}`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }).then(({ runs, ...land }) => {
        let end = 0;
        this.land = { ...land, ends: Uint32Array.from(bare(runs[0]), (n) => (end += n & 65535)), which: bare(runs[1]) };
      }).catch(() => { setTimeout(() => { this.land = null; }, 30000); }); // 조금 있다가 다시 받아 본다
    }
    const { at, cell, wide, high, names, ends, which } = this.land;
    if (!ends) return "";
    const i = Math.floor((x - at[0]) / cell), j = Math.floor((y - at[1]) / cell), spot = j * wide + i;
    if (i < 0 || j < 0 || i >= wide || j >= high) return "";
    let low = 0, top = ends.length - 1;
    while (low < top) { const m = (low + top) >> 1; if (ends[m] > spot) top = m; else low = m + 1; }
    return names[which[low] - 1] || "";
  }

  // 골라서 갈 동네: 구마다 역과 동. 여러 구역에 걸친 이름은 그 이름에 가장 가까운 구역 하나로
  towns() {
    const all = new Map();
    for (const [id, { name, dong, station, away }] of Object.entries(this.list)) {
      const gu = dong.split(" ")[0], here = all.get(gu) || all.set(gu, { stations: new Map(), dongs: new Map() }).get(gu), last = here.stations.get(station);
      if (station && (!last || away < last.away)) here.stations.set(station, { id, name: `${station}역`, away });
      if (name !== gu) here.dongs.set(name, [...(here.dongs.get(name) || []), id]);
    }
    const middle = (ids) => { const at = ids.map((id) => this.at(id)), [x, y] = [0, 1].map((k) => at.reduce((s, p) => s + p[k], 0) / at.length); return ids[at.map(([a, b]) => Math.hypot(a - x, b - y)).reduce((best, d, i, l) => (d < l[best] ? i : best), 0)]; };
    const sorted = (list) => list.sort((a, b) => a.name.localeCompare(b.name, "ko"));
    const own = Object.entries(this.cores || {}).map(([id, { name, tile }]) => ({ id: id === this.home ? HOME : `core:${id}`, name, gu: tile === HOME ? "서초구" : this.list[tile]?.dong.split(" ")[0] })); // 공들여 만든 단지
    return sorted([...all].map(([name, { stations, dongs }]) => ({ name, made: sorted(own.filter((o) => o.gu === name)), sites: this.visits.filter((v) => v.gu === name), stations: sorted([...stations.values()]), dongs: sorted([...dongs].map(([dong, ids]) => ({ name: dong, id: middle(ids) }))) })));
  }

  // 로딩 화면 없이 이어 걸을 수 있는 구역인지. 그러면 조각들의 목록을 돌려준다
  async flow(id) {
    if (!this.pieces) return null;
    try {
      const whole = await (this.whole ||= fetch(new URL(`./tour/t/pieces.json.br${V}`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }));
      this.cores = whole.cores || {};
      return this.start(whole, id) ? whole : null;
    } catch { this.whole = null; return null; }
  }

  // 구역 하나, 손으로 다듬은 단지 하나(core:번호, 처음 여는 단지는 HOME으로도 부른다), 큰 건물 하나(site:이름)에서 처음 설 구역과 자리
  start({ starts, cores = {} }, id) {
    const site = this.visits.find((v) => v.id === id);
    if (site) { const [i, j] = [site.x, site.y].map((v) => Math.round(v / this.step)); return { tile: `${i}_${j}`, at: [site.x - i * this.step, site.y - j * this.step, site.turn], name: site.name }; }
    const own = cores[id === HOME ? this.home : id.split(":").pop()];
    if (!own) return id !== HOME && starts[id] ? { tile: id, at: starts[id], name: this.list[id]?.name } : null;
    const [i, j] = this.at(own.tile), [x, y, turn] = own.start;
    return { tile: own.tile, at: [own.at[0] + x - i * this.step, own.at[1] + y - j * this.step, turn], name: own.name };
  }

  core(x, y, pad) { return within(CORE, x, y, pad); } // 구역 0,0에서 본 자리가 손으로 다듬은 동네 안인지

  has(id) { return id === HOME || id in this.list; }

  at(id) { return id.split("_").map(Number); }

  // 구역 from의 자리를 구역 to에서 본 자리로
  shift(from, to, x, y) { const [a, b] = this.at(from), [c, d] = this.at(to); return [x + (a - c) * this.step, y + (b - d) * this.step]; }

  // 구역 id의 (x, y)를 맡을 구역. pad만큼 넘어서야 넘긴다
  owner(id, x, y, pad = PAST) {
    const [gx, gy] = this.shift(id, HOME, x, y), half = this.step / 2;
    if (within(CORE, gx, gy, id === HOME ? pad : -pad)) return HOME;
    if (id !== HOME && Math.abs(x) < half + pad && Math.abs(y) < half + pad) return id;
    const next = `${Math.round(gx / this.step)}_${Math.round(gy / this.step)}`;
    return next !== HOME && this.has(next) ? next : id;
  }

  // 곧 필요할 구역. 없으면 null
  ahead(id, x, y, vx, vy) {
    for (const t of [1.2, 3]) {
      const l = Math.hypot(vx, vy) || 1, far = Math.max(SOON * (t / 3), Math.hypot(vx, vy) * t), next = this.owner(id, x + (vx / l) * far, y + (vy / l) * far, 0);
      if (next !== id) return next;
    }
    return null;
  }

  // 구역의 자료(글자 그대로). 지금 것과 다음 것만 들고 있는다
  text(id) {
    if (!this.kept.has(id)) {
      const file = id === HOME ? `./tour/${this.home || "107613"}.json${V}` : `./tour/t/${id}.json.br${V}`;
      const wait = fetch(new URL(file, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); });
      wait.catch(() => this.kept.delete(id)); // 다음에 다시 받아 본다
      this.kept.set(id, wait);
      if (this.kept.size > 2) this.kept.delete(this.kept.keys().next().value);
    }
    return this.kept.get(id);
  }
}

// ── 접어 둔 자료 펴기: scripts/tour_fold.py의 fold를 되돌린다 ──

export const bare = (text) => { const raw = bytes(text), n = raw.length / 2, out = new Int16Array(n); for (let i = 0; i < n; i++) out[i] = raw[i] | (raw[n + i] << 8); return out; };
export const steps = (text) => { const out = bare(text); for (let i = 1; i < out.length; i++) out[i] += out[i - 1]; return out; }; // 16비트를 넘으면 돌아 제 값이 된다
const text = (list) => { const raw = new Uint8Array(list.buffer), parts = []; for (let i = 0; i < raw.length; i += 32768) parts.push(String.fromCharCode(...raw.subarray(i, i + 32768))); return btoa(parts.join("")); };

export function unfold(data) {
  if (!data.folded) return data;
  const { ground, far } = data, wide = ground.side + 1;
  ground.heights = ground.heights.map((h, k) => {
    const out = steps(h);
    for (let i = wide; i < out.length; i++) out[i] += out[i - wide];
    return text(out.map((v) => v * ground.steps[k]));
  });
  if (far.length) {
    const [corners, x, y, dx, dy, height, look, base] = [bare(far[0]), steps(far[1]), steps(far[2]), bare(far[3]), bare(far[4]), bare(far[5]), bare(far[6]), steps(far[7])];
    let at = 0;
    corners.forEach((n, i) => {
      const ring = [x[i] * 10, y[i] * 10];
      for (let k = 1; k < n; k++, at++) ring.push(dx[at] * 10, dy[at] * 10);
      data.around.push([ring, height[i] * 10, look[i], base[i] * 10]);
    });
  }
  const trees = data.trees.map(steps), flat = new Int16Array(trees[0].length * 3);
  for (let i = 0; i < trees[0].length; i++) for (let k = 0; k < 3; k++) flat[i * 3 + k] = trees[k][i];
  const [px, py, one, two] = [steps(data.paths[0]), steps(data.paths[1]), steps(data.paths[2]), bare(data.paths[3])], at = new Int16Array(px.length * 2), pairs = new Uint16Array(one.length * 2);
  px.forEach((v, i) => { at[i * 2] = v; at[i * 2 + 1] = py[i]; });
  one.forEach((v, i) => { pairs[i * 2] = v; pairs[i * 2 + 1] = v + two[i]; });
  return Object.assign(data, { trees: text(flat), paths: [text(at), text(pairs)], folded: 0, far: null });
}
