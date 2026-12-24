// 바탕 지도: 물, 녹지, 도로, 아파트 단지. 그림 파일이 아니라 선으로 그려서 확대해도 또렷하다.
// 자료는 scripts/build_basemap.py 로 만든다. basemap.json 은 처음에, basemap-near.json(골목과 단지)은
// 확대할 때 읽는다. Leaflet 은 전역 L 을 쓴다.

import { decode } from "./polyline.js?v=20261222b";

const NEAR_ZOOM = 12;

// 아래부터 그리는 순서. from 은 보이기 시작하는 배율, width 는 배율 13에서의 굵기(px).
const AREAS = [
  { kind: "wood", color: "#E4EFE4" },
  { kind: "park", color: "#D9EBDA" },
  { kind: "site", color: "#E0E6F0", from: 12.4 },
  { kind: "water", color: "#BEDFFA" },
];
const ROADS = [
  { kind: "street", width: 1.6, from: 12.9 },
  { kind: "tertiary", width: 2.4, from: 11.8 },
  { kind: "ramp", width: 2, from: 12.4 },
  { kind: "secondary", width: 3.2, from: 10.6 },
  { kind: "primary", width: 4 },
  { kind: "highway", width: 4.6 },
];
const ROAD_COLOR = "#FFFFFF";
const EDGE_COLOR = "#D5DDE8"; // 확대하면 도로에 가는 테두리를 둘러 바탕과 나눈다
const EDGE_ZOOM = 12.6;
const FINEST = 0.6; // 이보다 촘촘한 점(px)은 건너뛴다
const MARGIN = 12; // 굵은 선의 가장자리까지 보이게 화면 밖으로 이만큼 더 그린다

// 배율 0 지도(한 변 256px)에서의 위치. 자릿수를 아끼려고 가운데(37.46, 127)로부터의 거리로 담는다.
const mapX = (lng) => ((lng + 180) / 360) * 256;
const mapY = (lat) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256;
};
const X0 = mapX(127), Y0 = mapY(37.46);

/** 여러 선을 배열 하나에 이어 담는다. 확대할 때마다 위치를 다시 계산하지 않고 곱하기만 하면 된다. */
function pack(paths) {
  const xy = new Float32Array(paths.reduce((n, path) => n + path.length, 0) * 2);
  let at = 0;
  const lines = paths.map((path) => {
    const line = { from: at, to: 0, left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    for (const [lat, lng] of path) {
      const x = mapX(lng) - X0, y = mapY(lat) - Y0;
      line.left = Math.min(line.left, x);
      line.right = Math.max(line.right, x);
      line.top = Math.min(line.top, y);
      line.bottom = Math.max(line.bottom, y);
      xy[at++] = x;
      xy[at++] = y;
    }
    line.to = at;
    return line;
  });
  return { xy, lines };
}

/**
 * 화면에 걸치는 선만 골라 캔버스 경로로 만든다. 면을 칠할 때는 저절로 닫히니 closePath 를 부르지 않는다
 * (부를 때마다 경로 전체의 범위를 다시 재서 그리는 시간의 대부분을 쓴다).
 */
function trace({ xy, lines }, { k, dx, dy, width, height }) {
  const path = new Path2D();
  for (const line of lines) {
    if (line.right * k + dx < -MARGIN || line.left * k + dx > width + MARGIN) continue;
    if (line.bottom * k + dy < -MARGIN || line.top * k + dy > height + MARGIN) continue;
    let x = xy[line.from] * k + dx, y = xy[line.from + 1] * k + dy;
    path.moveTo(x, y);
    const last = line.to - 2;
    for (let i = line.from + 2; i <= last; i += 2) {
      const nx = xy[i] * k + dx, ny = xy[i + 1] * k + dy;
      if (i < last && Math.abs(nx - x) < FINEST && Math.abs(ny - y) < FINEST) continue;
      path.lineTo(nx, ny);
      x = nx;
      y = ny;
    }
  }
  return path;
}

function paint(ctx, shapes, view, zoom) {
  for (const { kind, color, from = 0 } of AREAS) {
    if (!shapes[kind] || zoom < from) continue;
    ctx.fillStyle = color;
    ctx.fill(trace(shapes[kind], view), "nonzero"); // 구멍은 반대 방향으로 저장돼 있다
  }
  const roads = ROADS.filter(({ kind, from = 0 }) => shapes[kind] && zoom >= from)
    .map(({ kind, width }) => ({ path: trace(shapes[kind], view), width: Math.max(0.7, width * 2 ** ((zoom - 13) * 0.7)) }));
  ctx.lineCap = ctx.lineJoin = "round";
  for (const [color, extra] of [[EDGE_COLOR, 1.4], [ROAD_COLOR, 0]]) {
    if (extra && zoom < EDGE_ZOOM) continue;
    ctx.strokeStyle = color;
    for (const { path, width } of roads) {
      ctx.lineWidth = width + extra;
      ctx.stroke(path);
    }
  }
}

/** 지도와 함께 움직이는 캔버스. 옮기거나 확대하는 동안은 그려 둔 것을 늘려 보이고, 멈추면 새로 그린다. */
const BaseCanvas = L.Renderer.extend({
  options: { pane: "basemap", padding: 0.4 },
  _initContainer() {
    this._container = L.DomUtil.create("canvas");
  },
  _destroyContainer() {
    cancelAnimationFrame(this._frame);
    this._frame = null;
    this._container.remove();
    delete this._container;
  },
  /** 크기, 자리, 배율이 한꺼번에 바뀌면 잇달아 불린다. 화면에 나가기 직전에 한 번만 그린다. */
  _update() {
    if (this._bounds) this._frame ??= requestAnimationFrame(() => this._draw());
    else this._draw();
  },
  _reset() {
    this._update();
    this._updateTransform(this._map.getCenter(), this._map.getZoom()); // 그때까지는 먼저 그린 것을 맞는 자리에 둔다
  },
  _draw() {
    this._frame = null;
    if (this.resting || (this._map._animatingZoom && this._bounds)) return; // 확대가 끝나면 다시 불린다
    L.Renderer.prototype._update.call(this);
    const { min } = this._bounds, size = this._bounds.getSize();
    const sharp = Math.min(3, window.devicePixelRatio || 1);
    const box = this._container;
    L.DomUtil.setPosition(box, min);
    box.width = Math.round(size.x * sharp); // 크기를 넣으면 지워지기도 한다
    box.height = Math.round(size.y * sharp);
    box.style.width = `${size.x}px`;
    box.style.height = `${size.y}px`;
    const ctx = box.getContext("2d");
    ctx.scale(sharp, sharp);
    const k = 2 ** this._zoom, corner = this._map.getPixelOrigin().add(min);
    paint(ctx, this.options.shapes, { k, dx: X0 * k - corner.x, dy: Y0 * k - corner.y, width: size.x, height: size.y }, this._zoom);
  },
});

async function load(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

const contains = (ring, lat, lng) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b > lng !== d > lng && lat < ((c - a) * (lng - b)) / (d - b) + a) inside = !inside;
  }
  return inside;
};

const squareMetres = (ring) => {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += ring[j][1] * ring[i][0] - ring[i][1] * ring[j][0];
  return Math.abs(sum / 2) * 110950 * 111320 * Math.cos((ring[0][0] * Math.PI) / 180);
};

/** onNear 는 골목과 단지 자료가 도착했을 때 한 번 불린다. */
export function createBasemap(map, { base, near, onNear }) {
  const pane = map.createPane("basemap");
  pane.style.zIndex = 405;
  pane.style.pointerEvents = "none";
  const shapes = {};
  const canvas = new BaseCanvas({ shapes }).addTo(map);
  let sites = [];
  let nearState = "waiting";

  function add(raw) {
    for (const { kind } of AREAS) if (raw[kind]) shapes[kind] = pack(raw[kind].flat().map(decode));
    for (const { kind } of ROADS) if (raw[kind]) shapes[kind] = pack(raw[kind].map(decode));
    canvas._update();
  }

  function loadNear() {
    if (map.getZoom() < NEAR_ZOOM || nearState !== "waiting") return;
    nearState = "loading";
    load(near).then((raw) => {
      sites = raw.site.map((rings) => rings.map(decode));
      add(raw);
      onNear();
    }, () => { nearState = "waiting"; }); // 다음에 확대할 때 다시 시도
  }

  return {
    /** 다른 화면이 앞을 다 가린 동안 그림을 비워 둔다. 폰에서는 이 한 장이 10MB를 넘는다. */
    rest() { canvas.resting = true; canvas._container.width = canvas._container.height = 1; },
    wake() { if (canvas.resting) { canvas.resting = false; canvas._update(); } },
    ready: load(base).then((raw) => {
      add(raw);
      map.on("zoomend", loadNear);
      loadNear();
    }),
    /** 단지의 경계. 세대수에 견주어 너무 작거나(여러 블록 가운데 하나) 크면(동네 전체) null. */
    siteOf({ lat, lng, households }) {
      const found = sites
        .filter(([outer]) => contains(outer, lat, lng))
        .map((rings) => ({ rings, area: squareMetres(rings[0]) }))
        .sort((a, b) => a.area - b.area)[0];
      const each = found && households ? found.area / households : 0;
      return each >= 15 && each <= 200 ? found.rings : null;
    },
  };
}
