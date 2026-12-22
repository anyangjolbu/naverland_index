// 지하철: 지도에 노선과 역을 그리고, 단지에서 가까운 역을 찾는다.
// 자료는 subway.json (scripts/build_subway.py 로 만든다). Leaflet 은 전역 L 을 쓴다.

import { decode } from "./polyline.js?v=20261222b";

const WALK_M_PER_MIN = 67; // 시속 4km
const DETOUR = 1.3; // 직선거리에 곱해 실제로 걷는 거리를 어림한다
const FAR_MIN = 25; // 이보다 오래 걸리면 분 대신 거리를 보여준다

const TRANSFER_STOPS_ZOOM = 10.6; // 환승역 점이 나오는 배율
const STOPS_ZOOM = 11.8; // 나머지 역 점
export const HUBS_ZOOM = 10.7; // 큰 환승역 이름
const TRANSFERS_ZOOM = 11.9; // 모든 환승역 이름
const NAMES_ZOOM = 12.8; // 모든 역 이름
const MAX_HUBS = 12;

let lines = []; // { name, badge, color, paths, darkText }
let stations = []; // { name, lat, lng, lines: [번호], exits: [[lat, lng]] }

function contrastWithWhite(hex) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const v = parseInt(hex.slice(at, at + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

export async function loadSubway(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const raw = await r.json();
  lines = raw.lines.map((l) => ({ ...l, paths: l.paths.map(decode), darkText: contrastWithWhite(l.color) < 2.6 }));
  stations = raw.stations.map(([name, lat, lng, on, exits]) => ({
    name, lat, lng, lines: on, exits: exits ? decode(exits) : [[lat, lng]],
  }));
}

/** 가까운 역부터 n개. m 은 가장 가까운 출구까지의 직선거리, min 은 어림한 도보 시간(분). */
export function nearestStations(lat, lng, n = 3) {
  const perLng = 111320 * Math.cos((lat * Math.PI) / 180);
  const found = [];
  for (const station of stations) {
    if (Math.abs(station.lat - lat) > 0.04 || Math.abs(station.lng - lng) > 0.05) continue;
    let m = Infinity, exit = null;
    for (const e of station.exits) {
      const d = Math.hypot((e[1] - lng) * perLng, (e[0] - lat) * 110950);
      if (d < m) { m = d; exit = e; }
    }
    found.push({ station, m, exit, min: Math.max(1, Math.ceil((m * DETOUR) / WALK_M_PER_MIN)) });
  }
  return found.sort((a, b) => a.m - b.m).slice(0, n);
}

/** "도보 4분". 걷기 먼 역은 "2.1km". */
export function walkText({ min, m }, prefix = "도보 ") {
  return min <= FAR_MIN ? `${prefix}${min}분` : `${(m / 1000).toFixed(1)}km`;
}

/** 노선 배지. room 은 글자 수로 센 너비이고, 넘치는 노선은 "+2"처럼 줄인다. */
export function badgesHTML(station, room = Infinity) {
  let used = 0, html = "";
  for (const [i, index] of station.lines.entries()) {
    const { name, badge, color, darkText } = lines[index];
    const round = /^\d$/.test(badge);
    used += round ? 1.5 : badge.length + 1;
    if (i > 0 && used > room) return `${html}<span class="line-more">+${station.lines.length - i}</span>`;
    html += `<i class="line-badge${round ? " round" : ""}${darkText ? " dark" : ""}" style="background:${color}" title="${name}">${badge}</i>`;
  }
  return html;
}

export const overlaps = (a, b, gap = 0) =>
  a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.y0 < b.y1 + gap && b.y0 < a.y1 + gap;

/** 선분 a-b 가 사각형 r 을 지나는가 */
function crosses(r, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  let from = 0, to = 1;
  for (const [p, q] of [[-dx, a.x - r.x0], [dx, r.x1 - a.x], [-dy, a.y - r.y0], [dy, r.y1 - a.y]]) {
    if (p === 0 && q < 0) return false;
    if (p < 0) from = Math.max(from, q / p);
    if (p > 0) to = Math.min(to, q / p);
    if (from > to) return false;
  }
  return true;
}

/** 역 둘레 1.5km 의 선로 조각들. 이름이 노선을 덮지 않게 놓는 데 쓴다. */
function tracksAround(s) {
  if (!s.tracks) {
    const near = (a, b, at, reach) => Math.min(a, b) < at + reach && Math.max(a, b) > at - reach;
    s.tracks = lines.flatMap((l) => l.paths).flatMap((path) =>
      path.slice(1).map((to, i) => [path[i], to]).filter(([a, b]) => near(a[0], b[0], s.lat, 0.014) && near(a[1], b[1], s.lng, 0.017)));
  }
  return s.tracks;
}

const ruler = document.createElement("canvas").getContext("2d");
const widths = new Map(); // 지도를 옮길 때마다 같은 글자를 다시 재지 않는다
document.fonts?.addEventListener("loadingdone", () => widths.clear()); // 글꼴이 늦게 오면 너비가 달라진다

export function textWidth(text, font) {
  const key = `${font}|${text}`;
  if (!widths.has(key)) {
    ruler.font = `${font} Pretendard, sans-serif`;
    widths.set(key, ruler.measureText(text).width);
  }
  return widths.get(key);
}

/** 지도에 노선·역·역 이름을 그린다. 자료를 읽은 뒤에 부른다. */
export function createSubwayLayer(map) {
  const pane = (name, z) => {
    const el = map.createPane(name);
    el.style.zIndex = z;
    el.style.pointerEvents = "none";
    return { pane: name, renderer: L.svg({ pane: name, padding: 0.4 }), interactive: false };
  };
  const onLines = pane("subway-lines", 410);
  const onStops = pane("subway-stops", 420);
  const onNames = pane("subway-names", 590); // 가격표(600) 바로 아래

  const casing = L.layerGroup(lines.map((l) => L.polyline(l.paths, { ...onLines, color: "#FFFFFF", opacity: 0.7 })));
  const tracks = L.layerGroup(lines.map((l) => L.polyline(l.paths, { ...onLines, color: l.color, opacity: 0.8 })));
  const dots = (transfer) => L.layerGroup(stations.filter((s) => s.lines.length > 1 === transfer).map((s) => L.circleMarker([s.lat, s.lng], {
    ...onStops, transfer, color: transfer ? "#475569" : lines[s.lines[0]].color, fillColor: "#FFFFFF", fillOpacity: 1,
  })));
  const stops = [ // 환승역이 위에 오게 나중에 그린다
    { group: dots(false), from: STOPS_ZOOM },
    { group: dots(true), from: TRANSFER_STOPS_ZOOM },
  ];
  const names = L.layerGroup();
  const focusLink = L.layerGroup();
  const shown = new Map(); // 이미 놓인 이름. 지도를 밀 때 깜박이지 않게 그대로 둔다

  let visible = false;
  let styledZoom = null;
  let focusStation = null;
  let want = new Set(); // 이번에 그릴 이름들

  function stopRadius(z, transfer) {
    return Math.min(4.2, 1.2 * 2 ** ((z - 11) / 2)) * (transfer ? 1.4 : 1);
  }

  function restyle() {
    const z = map.getZoom();
    if (z === styledZoom) return;
    styledZoom = z;
    const weight = Math.min(2.8, 0.9 * 2 ** ((z - 11) / 2.4)); // 배율 11에서 0.9px, 14에서 2px
    casing.eachLayer((l) => l.setStyle({ weight: weight + 1.2 }));
    tracks.eachLayer((l) => l.setStyle({ weight }));
    for (const { group, from } of stops) {
      group.eachLayer((l) => l.setStyle({ radius: stopRadius(z, l.options.transfer), weight: 0.7 + weight / 3 }));
      if (z >= from) group.addTo(map);
      else group.remove();
    }
  }

  const toPixels = (segments) => segments.map((ends) => ends.map((at) => map.latLngToContainerPoint(at)));

  /** 점 p 둘레 여덟 자리 가운데, 빈자리이면서 선(rails)을 가장 적게 덮는 곳 */
  function findSpot(p, r, w, h, taken, rails) {
    const side = r + 3, corner = r * 0.7 + 1;
    const spots = [
      [side, -h / 2], [-side - w, -h / 2], [-w / 2, side - 1], [-w / 2, 1 - side - h],
      [corner, corner], [corner, -corner - h], [-corner - w, corner], [-corner - w, -corner - h],
    ];
    const size = map.getSize();
    let best = null, fewest = Infinity;
    for (const [dx, dy] of spots) {
      const rect = { x0: p.x + dx, y0: p.y + dy, x1: p.x + dx + w, y1: p.y + dy + h };
      if (rect.x0 < 2 || rect.y0 < 2 || rect.x1 > size.x - 2 || rect.y1 > size.y - 2) continue;
      if (taken.some((t) => overlaps(t, rect, 2))) continue;
      const covered = rails.filter(([a, b]) => crosses(rect, a, b)).length;
      if (covered < fewest) { best = rect; fewest = covered; }
      if (!covered) break;
    }
    return best;
  }

  function put(key, at, dx, dy, html) {
    const id = `${key}|${Math.round(dx)}|${Math.round(dy)}`;
    want.add(id);
    if (shown.has(id)) return;
    const icon = L.divIcon({
      className: "station-name-wrap", iconSize: [0, 0],
      html: `<div style="left:${dx.toFixed(1)}px;top:${dy.toFixed(1)}px" class="station-name">${html}</div>`,
    });
    shown.set(id, L.marker(at, { ...onNames, icon, keyboard: false }).addTo(names));
  }

  /**
   * 고른 단지에서 가장 가까운 역까지 점선을 긋고 "역 이름 + 걸리는 시간"을 붙인다. 이름표가 차지한 사각형을 돌려준다.
   * focus: { lat, lng, near } 또는 null.  taken: 이미 찬 자리의 사각형들
   */
  function drawFocus(focus, taken) {
    focusLink.clearLayers();
    focusStation = focus?.near.station ?? null;
    want = new Set();
    if (!visible || !focus) return null;
    restyle();

    const { station, exit } = focus.near;
    const home = map.latLngToContainerPoint([focus.lat, focus.lng]);
    if (home.distanceTo(map.latLngToContainerPoint(exit)) > 14) {
      L.polyline([[focus.lat, focus.lng], exit], { ...onStops, color: "#0F172A", weight: 2.5, dashArray: "1 5", opacity: 0.85 }).addTo(focusLink);
      L.circleMarker(exit, { ...onStops, radius: 3, weight: 1.5, color: "#FFFFFF", fillColor: "#0F172A", fillOpacity: 1 }).addTo(focusLink);
    }
    const p = map.latLngToContainerPoint([station.lat, station.lng]);
    const time = walkText(focus.near, "");
    const badges = station.lines.reduce((sum, i) => sum + (lines[i].badge.length === 1 ? 18 : lines[i].badge.length * 9.5 + 11), 0);
    const w = textWidth(station.name + time, "800 12px") + badges + 21, h = 24;
    const walk = [home, map.latLngToContainerPoint(exit)];
    const spot = findSpot(p, stopRadius(map.getZoom(), true) + 1, w, h, taken, [walk, ...toPixels(tracksAround(station))])
      ?? { x0: home.x - w / 2, y0: home.y + 7, x1: home.x + w / 2, y1: home.y + 7 + h };
    put(`focus:${station.name}:${time}`, [station.lat, station.lng], spot.x0 - p.x, spot.y0 - p.y,
      `<span class="station-focus num">${badgesHTML(station)}<b>${station.name}</b>${time}</span>`);
    return spot;
  }

  /** 나머지 역 이름을 빈자리에 놓는다. drawFocus 다음에 부른다. */
  function drawNames(taken) {
    if (!visible) return;
    restyle();
    const z = map.getZoom();
    if (z >= HUBS_ZOOM) {
      const view = map.getBounds();
      const size = (s) => s.lines.length * 3 + s.exits.length; // 노선과 출구가 많은 큰 역부터
      taken = [...taken];
      let room = z < TRANSFERS_ZOOM ? MAX_HUBS : Infinity;
      stations
        .filter((s) => (z >= NAMES_ZOOM || s.lines.length > 1) && s !== focusStation && view.contains([s.lat, s.lng]))
        .sort((a, b) => size(b) - size(a))
        .forEach((s) => {
          if (room <= 0) return;
          const p = map.latLngToContainerPoint([s.lat, s.lng]);
          const w = textWidth(s.name, "700 11.5px") + 1;
          const spot = findSpot(p, stopRadius(z, s.lines.length > 1) + 1, w, 14, taken, toPixels(tracksAround(s)));
          if (!spot) return;
          room--;
          taken.push(spot);
          put(`${s.name}:${s.lat}`, [s.lat, s.lng], spot.x0 - p.x, spot.y0 - p.y, s.name);
        });
    }
    for (const [id, marker] of shown) {
      if (want.has(id)) continue;
      names.removeLayer(marker);
      shown.delete(id);
    }
  }

  return {
    drawFocus,
    drawNames,
    setVisible(on) {
      visible = on;
      styledZoom = null;
      for (const group of [casing, tracks, names, focusLink]) on ? group.addTo(map) : group.remove();
      if (!on) stops.forEach(({ group }) => group.remove());
    },
  };
}
