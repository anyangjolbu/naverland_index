// 히트맵: 핵심 단지를 색 타일로 놓고, 그 둘레를 번지는 색으로 칠한다.
// 파랑은 기준보다 싼 곳, 빨강은 비싼 곳이고 진할수록 차이가 크다. Leaflet 은 전역 L 을 쓴다.

import { MapCanvas } from "./canvas.js?v=20261222c";
import { covidGap, gapText, topGap } from "./gap.js?v=20261222c";
import { overlaps, textWidth } from "./subway.js?v=20261222c";

/** 가장 싼 호가가 한 달 사이 몇 % 움직였는지. 흐름 자료는 15일 간격이다. */
function monthChange(l) {
  const offer = l.trend?.offer || [];
  const now = offer[offer.length - 1], before = offer[offer.length - 3];
  return now && before ? (now / before - 1) * 100 : null;
}

// low 와 high 에서 색이 가장 진하다
export const HEAT_METRICS = [
  { id: "top", label: "최고가 대비", of: topGap, low: -20, high: 20, base: "2020년 이후 실거래 최고가", missing: "그동안 거래 없음" },
  { id: "covid", label: "코로나 고점 대비", of: covidGap, low: -20, high: 60, base: "2020~2022년 실거래 최고가", missing: "그때 거래 없음(신축 등)" },
  { id: "month", label: "한 달 변동", of: monthChange, low: -8, high: 8, base: "한 달 전 최저호가", missing: "한 달 전 기록 없음" },
];

const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const COLD = ["#E8ECF2", "#BCD0F7", "#7FA6F2", "#3F74E6", "#1B46BE"].map(rgb);
const HOT = ["#E8ECF2", "#F9C6CC", "#F08A98", "#DE3F58", "#AE0F32"].map(rgb);
const UNKNOWN = "#94A3B8";

function shade({ low, high }, value) {
  const ramp = value < 0 ? COLD : HOT;
  const at = Math.min(1, value / (value < 0 ? low : high)) * (ramp.length - 1);
  const i = Math.min(ramp.length - 2, Math.floor(at));
  return ramp[i].map((c, k) => Math.round(c + (ramp[i + 1][k] - c) * (at - i)));
}

/** 값의 바탕색과 그 위에 쓸 글자색. 값이 없으면 회색 */
export function heatStyle(metric, value) {
  if (value == null) return "background:#CBD5E1;color:#0F172A";
  const [r, g, b] = shade(metric, value);
  return `background:rgb(${r},${g},${b});color:${r * 0.299 + g * 0.587 + b * 0.114 < 136 ? "#FFFFFF" : "#0F172A"}`;
}

export function legendHTML(metric) {
  const { low, high } = metric;
  const steps = Array.from({ length: 13 }, (_, i) => low + ((high - low) * i) / 12);
  const zero = (-low / (high - low)) * 100;
  return `<span>▼${-low}%</span><i style="background:linear-gradient(90deg,${steps.map((v) => `rgb(${shade(metric, v)})`).join(",")})"><em style="left:${zero.toFixed(1)}%">0</em></i><span>▲${high}%</span>`;
}

const short = (value) => gapText(value, Math.abs(value) < 9.95 ? 1 : 0);

const SITE_ZOOM = 12.4; // 단지 땅 모양대로 칠하기 시작하는 배율
const CROWD_ZOOM = 11.7; // 이보다 줄이면 작은 단지는 점도 찍지 않는다
const KEY_COMPLEXES = 100;
const MAX_TILES = 60;
const CELL = 5; // 번지는 색은 이 크기(px)의 칸으로 계산해서 부드럽게 늘린다
// 단지 자리에 못 놓으면 타일 크기의 이만큼 비켜 본다
const NUDGES = [[0, 0], [0, -0.6], [0, 0.6], [0.5, 0], [-0.5, 0], [0.45, -0.6], [-0.45, -0.6], [0.45, 0.6], [-0.45, 0.6]];

/** 색은 가까운 단지들의 평균값이고 큰 단지일수록 많이 친다. 단지에서 멀어지면 옅어진다. */
function paintGlow(ctx, points, metric, { width, height, zoom, corner }, project) {
  const spread = 22 + Math.max(0, zoom - 11) * 8;
  const reach = Math.ceil((spread * 2.4) / CELL);
  const cols = Math.ceil(width / CELL), rows = Math.ceil(height / CELL);
  const near = new Float32Array(cols * rows), sum = new Float32Array(cols * rows);
  for (const { at, value, weight } of points) {
    const p = project(at, zoom).subtract(corner);
    const cx = p.x / CELL - 0.5, cy = p.y / CELL - 0.5;
    for (let y = Math.max(0, Math.ceil(cy - reach)); y <= Math.min(rows - 1, cy + reach); y++) {
      for (let x = Math.max(0, Math.ceil(cx - reach)); x <= Math.min(cols - 1, cx + reach); x++) {
        const g = weight * Math.exp((-((x - cx) ** 2 + (y - cy) ** 2) * CELL * CELL) / (2 * spread * spread));
        near[y * cols + x] += g;
        sum[y * cols + x] += g * value;
      }
    }
  }
  const strength = 205 * Math.min(1, Math.max(0.3, 1 - (zoom - 12) * 0.45)); // 확대하면 단지 땅이 칠해지므로 옅게
  const image = new ImageData(cols, rows);
  for (let i = 0; i < near.length; i++) {
    if (near[i] < 0.02) continue;
    image.data.set(shade(metric, sum[i] / near[i]), i * 4);
    image.data[i * 4 + 3] = strength * (1 - Math.exp(-1.5 * near[i]));
  }
  const small = document.createElement("canvas");
  small.width = cols;
  small.height = rows;
  small.getContext("2d").putImageData(image, 0, 0);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(small, 0, 0, cols * CELL, rows * CELL);
}

export function createHeatLayer(map) {
  const glowPane = map.createPane("heat-glow");
  glowPane.style.zIndex = 406; // 바탕 지도(405) 바로 위
  glowPane.style.pointerEvents = "none";
  let points = [], metric = HEAT_METRICS[0], painted = "";
  const glow = new MapCanvas({
    pane: "heat-glow", sharp: 1,
    paint: (ctx, box) => paintGlow(ctx, points, metric, box, (at, zoom) => map.project(at, zoom)),
  });
  const sites = L.layerGroup(), tiles = L.layerGroup();
  const dot = { pane: "complex-dots", interactive: false, radius: 4.5, weight: 1.2, color: "#FFFFFF", fillOpacity: 1 };

  /**
   * 큰 단지부터 빈자리에 타일을 놓는다. 자리가 없는 단지는 점으로 그리고 그 목록을 돌려준다.
   * taken 은 이미 찬 자리들이고, 놓은 타일을 여기에 더한다.
   */
  function draw({ items, metric: chosen, focused, taken, shortName, siteOf, dots, onSelect }) {
    const zoom = map.getZoom(), size = map.getSize(), around = map.getBounds().pad(0.4);
    const rated = items.map((l) => ({ l, value: chosen.of(l), cap: l.households * l.price })).sort((a, b) => b.cap - a.cap);
    const largest = rated[0]?.cap || 1;

    metric = chosen;
    points = rated.filter((r) => r.value != null).map(({ l, value, cap }) => ({ at: [l.lat, l.lng], value, weight: 0.35 + Math.sqrt(cap / largest) }));
    const now = `${chosen.id} ${rated.map((r) => `${r.l.complex_no}:${r.value?.toFixed(1)}`)}`;
    if (now !== painted) {
      painted = now;
      glow.repaint();
    }
    sites.clearLayers();
    tiles.clearLayers();

    const rest = [];
    let placed = 0;
    rated.sort((a, b) => (b.l === focused) - (a.l === focused)); // 고른 단지는 늘 보이게 가장 먼저
    for (const [order, { l, value, cap }] of rated.entries()) {
      if (!around.contains([l.lat, l.lng])) continue;
      const site = value != null && zoom >= SITE_ZOOM && siteOf(l);
      if (site) {
        const color = `rgb(${shade(chosen, value)})`;
        L.polygon(site, { pane: "focus-site", interactive: false, color: "#FFFFFF", weight: 1, fillColor: color, fillOpacity: 0.8 }).addTo(sites);
      }
      const p = map.latLngToContainerPoint([l.lat, l.lng]);
      const spot = (l === focused || (value != null && placed < MAX_TILES)) && place(l, value, cap, p);
      if (spot) {
        placed++;
        taken.push(spot.rect);
        L.marker([l.lat, l.lng], { icon: spot.icon, zIndexOffset: l === focused ? 1000 : 0 }).on("click", () => onSelect(l.complex_no)).addTo(tiles);
      } else if (order < KEY_COMPLEXES || zoom >= CROWD_ZOOM) {
        rest.push(l);
        const fillColor = value == null ? UNKNOWN : `rgb(${shade(chosen, value)})`;
        L.circleMarker([l.lat, l.lng], { ...dot, renderer: dots, fillColor }).addTo(tiles);
      }
    }
    return rest;

    function place(l, value, cap, p) {
      const scale = 0.9 + 0.3 * Math.sqrt(cap / largest);
      const name = shortName(l.name), text = short(value);
      const w = (Math.max(textWidth(name, "700 11px"), textWidth(text, "800 12.5px")) + 13) * scale, h = 34 * scale;
      for (const [nx, ny] of l === focused ? NUDGES.slice(0, 1) : NUDGES) {
        const x = p.x + nx * w, y = p.y + ny * h;
        const rect = { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 };
        const free = rect.x0 >= 2 && rect.x1 <= size.x - 2 && rect.y0 >= 2 && rect.y1 <= size.y - 2 && !taken.some((t) => overlaps(t, rect, 2));
        if (!free && l !== focused) continue;
        const html = `<div class="heat-tile num ${l === focused ? "is-active" : ""}" data-pin="${l.complex_no}" style="${heatStyle(chosen, value)};left:${(nx * w).toFixed(1)}px;top:${(ny * h).toFixed(1)}px;font-size:${(11 * scale).toFixed(1)}px">${name}<b>${text}</b></div>`;
        return { rect, icon: L.divIcon({ className: "lf-pin-wrap", html, iconSize: [0, 0] }) };
      }
      return null;
    }
  }

  return {
    draw,
    setVisible(on) {
      for (const layer of [glow, sites, tiles]) on ? layer.addTo(map) : layer.remove();
    },
  };
}
