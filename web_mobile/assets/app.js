import { mountReportTab } from "./report.js?v=20261222a";
import { createBasemap } from "./basemap.js?v=20261222c";
import { covidGap, gapText, median, topGap } from "./gap.js?v=20261222c";
import { createHeatLayer, HEAT_METRICS, heatStyle, legendHTML } from "./heat.js?v=20261222c";
import { drawHistory } from "./history.js?v=20261222c";
import { badgesHTML, createSubwayLayer, HUBS_ZOOM, loadSubway, nearestStations, overlaps, textWidth, walkText } from "./subway.js?v=20261222c";
import { renderBargainTable, syncJumpChips } from "./table.js?v=20261222c";

// Seoul & Gyeonggi 59㎡/84㎡ Mobile Lowest-Listing Radar — live API + SSE + dual real basemaps

const SEOUL_MAP_META = {
  src: "/mobile/assets/seoul_map.webp",
  z: 13,
  x0: 6983.63448889,
  y0: 3171.75341057,
  x1: 6990.46115556,
  y1: 3175.54065153,
};

const METRO_MAP_META = {
  src: "/mobile/assets/metro_map.webp",
  z: 11,
  x0: 1743.36000000,
  y0: 791.84600379,
  x1: 1749.61777778,
  y1: 796.00225961,
};

const SEOUL_AREAS = [
  { text: "여의도", lat: 37.5255, lng: 126.9245 },
  { text: "마포구", lat: 37.559, lng: 126.932 },
  { text: "용산구", lat: 37.5345, lng: 126.982 },
  { text: "성동구", lat: 37.551, lng: 127.041 },
  { text: "동작구", lat: 37.498, lng: 126.942 },
  { text: "서초구", lat: 37.488, lng: 127.015 },
  { text: "강남구", lat: 37.503, lng: 127.053 },
  { text: "송파구", lat: 37.507, lng: 127.116 },
  { text: "강동구", lat: 37.542, lng: 127.145 },
  { text: "올림픽공원", lat: 37.519, lng: 127.1225 },
];

const METRO_AREAS = [
  { text: "서울", lat: 37.54, lng: 127.01 },
  { text: "분당·판교", lat: 37.382, lng: 127.12 },
  { text: "과천", lat: 37.432, lng: 126.99 },
  { text: "광명", lat: 37.472, lng: 126.865 },
  { text: "평촌·안양", lat: 37.392, lng: 126.955 },
  { text: "수원·광교", lat: 37.285, lng: 127.045 },
  { text: "수지", lat: 37.322, lng: 127.095 },
  { text: "하남", lat: 37.552, lng: 127.205 },
  { text: "동탄", lat: 37.205, lng: 127.095 },
  { text: "일산", lat: 37.668, lng: 126.775 },
  { text: "파주", lat: 37.72, lng: 126.745 },
  { text: "안산", lat: 37.308, lng: 126.835 },
];

// "한강" 글자를 놓을 수 있는, 강폭이 넓은 곳들
const RIVER_SPOTS = [
  [37.5107, 126.9755], [37.5284, 127.098], [37.5387, 126.9252], [37.5247, 127.0675], [37.5375, 127.024], [37.5165, 126.9982],
  [37.5232, 126.9478], [37.5582, 126.8805], [37.5711, 127.1452], [37.5495, 127.115], [37.5841, 126.8348], [37.5672, 127.2198], [37.6131, 126.792],
];

const DISTRICT_CENTERS = {
  "송파구": { lat: 37.509, lng: 127.104, zoom: 1.9 },
  "강동구": { lat: 37.54, lng: 127.148, zoom: 1.85 },
  "성동구": { lat: 37.56, lng: 127.03, zoom: 1.95 },
  "강남구": { lat: 37.49, lng: 127.056, zoom: 1.85 },
  "서초구": { lat: 37.5, lng: 127.01, zoom: 1.9 },
  "마포구": { lat: 37.553, lng: 126.95, zoom: 1.95 },
  "용산구": { lat: 37.526, lng: 126.976, zoom: 1.95 },
  "동작구": { lat: 37.502, lng: 126.955, zoom: 1.95 },
};

const DISTRICT_ORDER = ["송파구", "강동구", "성동구", "강남구", "서초구", "마포구", "용산구", "동작구"];

const BUDGET_SLIDER_MAX_EOK = 60;

// 상세 화면 차트의 기간. 13개월까지는 호가와 실거래, 2020~ 은 그때부터의 실거래 전부
const SHEET_RANGES = { "1M": "1개월", "3M": "3개월", "6M": "6개월", "13M": "13개월", "2020~": "2020~" };

// 저장소를 막아 둔 브라우저에서도 화면은 떠야 한다
const memory = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* 이번 방문에만 적용된다 */ } },
};

const state = {
  data: null,
  region: "seoul", // default: Seoul ('seoul' | 'seoul100' | 'gyeonggi' | 'all')
  area: "59",      // '59' | '84'
  tab: "home",
  district: null,
  minBudget: 0,    // 만원 (0 = 하한 없음)
  maxBudget: 0,    // 만원 (0 = 상한 없음 / 60억+)
  budgetOpen: false,
  sort: "smart",
  search: "",
  noLowFloor: false,
  belowDealOnly: false,
  visibleLimit: 24,
  focusedNo: null,
  mapExpanded: false, // 홈의 지도를 펼친 상태
  subwayOn: { home: memory.get("subway") !== "off", heat: memory.get("subway-heat") === "on" },
  heatMetric: memory.get("heat-metric"),
  scrollByTab: {},
  sheetNo: null,
  sheetRange: "6M",
  sheetLayers: { offer: true, deal: true, supply: true, vol: true },
  scale: 1,
  tx: 0,
  ty: 0,
  baseScale: 1,
  loading: true,
  pollTimer: null,
};

function isSeoulRegion(reg = state.region) {
  return reg === "seoul" || reg === "seoul100";
}

function apiRegionParam(reg = state.region) {
  return reg === "seoul100" ? "seoul" : reg;
}

function fmtShortDistrict(d) {
  return String(d || "")
    .replace("성남시 분당구", "분당")
    .replace("성남시 수정구", "성남수정")
    .replace("성남시 중원구", "성남중원")
    .replace("안양시 동안구", "평촌·동안")
    .replace("안양시 만안구", "안양만안")
    .replace("수원시 영통구", "광교·영통")
    .replace("수원시 장안구", "수원장안")
    .replace("수원시 팔달구", "수원팔달")
    .replace("수원시 권선구", "수원권선")
    .replace("용인시 수지구", "수지")
    .replace("용인시 기흥구", "기흥")
    .replace("화성시 동탄구", "동탄")
    .replace("화성시 병점구", "병점")
    .replace("고양시 일산동구", "일산동")
    .replace("고양시 일산서구", "일산서")
    .replace("부천시 원미구", "부천원미")
    .replace("부천시 소사구", "부천소사")
    .replace("안산시 상록구", "안산상록")
    .replace(/시$|구$/, "");
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtEok(manwon) {
  if (manwon == null) return "—";
  const e = manwon / 10000;
  return (Number.isInteger(e) ? e.toFixed(1) : parseFloat(e.toFixed(2)).toString()) + "억";
}

const SHORT_NAME = 7;

/** 지도에 쓸 짧은 이름. 그래도 길면 앞의 브랜드를 떼고, 남은 것을 자른다. */
function fmtShortName(name) {
  const short = name
    .replace("올림픽파크포레온", "올파포")
    .replace("디에이치퍼스티어아이파크", "디에이치")
    .replace("마포래미안푸르지오", "마래푸")
    .replace("헬리오시티", "헬리오")
    .replace("고덕래미안힐스테이트", "고래힐")
    .replace("고덕그라시움", "그라시움")
    .replace("고덕아르테온", "아르테온")
    .replace("래미안원베일리", "원베일리")
    .replace("래미안퍼스티지", "퍼스티지")
    .replace("마포프레스티지자이", "마프자")
    .replace("개포자이프레지던스", "개포자이")
    .replace("아크로리버파크", "아리팍")
    .replace("아크로리버하임", "아리하임")
    .replace("e편한세상옥수파크힐스", "옥수파크")
    .replace("잠실래미안아이파크", "잠래아")
    .replace("방배롯데캐슬아르떼", "방배아르떼")
    .replace("서초교대e편한세상", "교대e편한")
    .replace("래미안서초스위트", "서초스위트")
    .replace("철산자이더헤리티지", "철산자이")
    .replace("산성역포레스티아", "포레스티아")
    .replace("광교중흥에스클래스", "광교중흥")
    .replace("성복역롯데캐슬골드타운", "성복롯데")
    .replace("래미안안양메가트리아", "메가트리아")
    .replace("송파위례24단지꿈에그린", "위례24단지")
    .replace("IPARK", "아이파크")
    .replace(/\(주상복합\)/g, "");
  if (short.length <= SHORT_NAME) return short;
  return short.replace(/^(래미안|힐스테이트|디에이치|두산(?=위브))/, "").replace("힐스테이트", "힐스").replace(/^(.{5,})(II|\d차)$/, "$1").slice(0, SHORT_NAME).replace(/(\([^)]*|e-)$/, "");
}

function fmtRelativeTime(iso) {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(5, 16).replace("-", "/");
  const diffMin = Math.floor((Date.now() - dt.getTime()) / 60000);
  if (diffMin < 1) return "방금 전";
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}시간 전`;
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${mm}/${dd}`;
}

function fmtClock(iso) {
  if (!iso) return "대기";
  return iso.slice(11, 16);
}

function peakTroughChipHTML(l) {
  const fp = l.from_peak_pct;
  const ft = l.from_trough_pct;
  if (fp != null && fp <= -0.5) {
    return `<span class="peak-badge-down num" title="최근 ${l.history_months || 13}개월 호가 최고점(${fmtEok(l.peak_price)}, ${l.peak_date}) 대비">호가 고점 ▼${Math.abs(fp).toFixed(1)}%</span>`;
  }
  if (ft != null && ft >= 0.5) {
    return `<span class="peak-badge-up num" title="최근 ${l.history_months || 13}개월 호가 최저점(${fmtEok(l.trough_price)}, ${l.trough_date}) 대비">호가 저점 ▲${ft.toFixed(1)}%</span>`;
  }
  return "";
}

function poolBadgeHTML(l) {
  if (l.pool === "seoul_2008") return `<span class="badge badge-pool">신축 300+</span>`;
  if (l.pool === "gyeonggi_top100") return `<span class="badge badge-pool">경기 시총 #${l.rank}</span>`;
  return "";
}

function floorBadgeHTML(item) {
  const ft = item.floor_type;
  const fl = item.floor_label;
  if (!ft) return "";
  const exact = fl && fl !== ft ? `${fl} · ` : "";
  if (ft === "저층") return `<span class="badge badge-floor-low">▼ ${esc(exact)}저층</span>`;
  if (ft === "고층") return `<span class="badge badge-floor-high">▲ ${esc(exact)}고층</span>`;
  return `<span class="badge badge-floor-mid">${esc(exact)}${esc(ft)}</span>`;
}

/** 가까운 역 한 줄: 노선 배지, 역 이름, 도보 시간 */
function stationLineHTML(l, count = 1) {
  if (!l.stations?.length) return "";
  return `<div class="station-line num">${l.stations.slice(0, count).map((near) =>
    `<span>${badgesHTML(near.station, 9)}<b>${esc(near.station.name)}</b>${walkText(near)}</span>`).join("")}</div>`;
}

// ---- Self-Hosted Leaflet 1.9.4 Map Engine (Native Mobile Touch Physics + Zero Edge Reset) ----
// 지도는 하나이고 홈과 히트맵이 같이 쓴다. 보던 위치는 따로 기억하고, 지역을 바꾸면 잊는다.
const onMap = () => state.tab === "home" || state.tab === "heat";
let mapViews = {};

const mapViewport = document.getElementById("map-viewport");
const leafletHost = document.getElementById("leaflet-map");

function tileXYToLatLng(x, y, z) {
  const n = Math.pow(2, z);
  const lng = (x / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
  return [(latRad * 180) / Math.PI, lng];
}

function metaToLatLngBounds(m) {
  const nw = tileXYToLatLng(m.x0, m.y0, m.z);
  const se = tileXYToLatLng(m.x1, m.y1, m.z);
  return L.latLngBounds([se[0], nw[1]], [nw[0], se[1]]);
}

const METRO_BOUNDS = metaToLatLngBounds(METRO_MAP_META);
const SEOUL_BOUNDS = metaToLatLngBounds(SEOUL_MAP_META);

const leafletMap = L.map(leafletHost, {
  crs: L.CRS.EPSG3857,
  center: [37.518, 127.035],
  zoom: 11.4,
  minZoom: 9.2,
  maxZoom: 15.0,
  zoomSnap: 0,
  zoomDelta: 0.75,
  wheelPxPerZoomLevel: 90,
  zoomControl: false,
  attributionControl: false,
  doubleClickZoom: false,
  boxZoom: false,
  keyboard: false,
  inertia: true,
  inertiaDeceleration: 2400,
  inertiaMaxSpeed: 1200,
  maxBounds: METRO_BOUNDS,
  maxBoundsViscosity: 0.85,
  bounceAtZoomLimits: true,
});

// 그림 지도 두 장은 선으로 그리는 바탕 지도가 올 때까지만 보인다. 그 자료를 못 읽으면 그대로 쓴다.
const pictureBase = L.layerGroup([
  L.imageOverlay(METRO_MAP_META.src, METRO_BOUNDS, { interactive: false }),
  L.imageOverlay(SEOUL_MAP_META.src, SEOUL_BOUNDS, { interactive: false }),
]).addTo(leafletMap);
const basemap = createBasemap(leafletMap, {
  base: "/mobile/assets/basemap.json?v=20261222",
  near: "/mobile/assets/basemap-near.json?v=20261222",
  onNear: () => renderMapPinsOnly(),
});
basemap.ready.then(() => pictureBase.remove(), () => {});

leafletMap.createPane("focus-site").style.zIndex = 407;
const focusSite = { pane: "focus-site", interactive: false, color: "#2563EB", weight: 1.6, opacity: 0.75, fillColor: "#2563EB", fillOpacity: 0.13 };
const SITE_ZOOM = 12.4;

leafletMap.createPane("area-labels").style.zIndex = 430;
leafletMap.createPane("complex-dots").style.zIndex = 440;
const complexDot = {
  pane: "complex-dots", renderer: L.svg({ pane: "complex-dots", padding: 0.4 }), interactive: false,
  weight: 1.2, color: "#FFFFFF", fillOpacity: 1,
};
const mapLabelLayer = L.layerGroup().addTo(leafletMap);
const mapPinLayer = L.layerGroup().addTo(leafletMap);
const heatLayer = createHeatLayer(leafletMap);
let subwayLayer = null; // 자료를 읽은 뒤에 생긴다
let dotted = []; // 이름표를 놓을 자리가 없어 점으로만 그린 단지

// 점은 작아서 바로 누르기 어렵다. 누른 곳에서 가장 가까운 점을 고른다.
leafletMap.on("click", (e) => {
  let best = null, bestDistance = 24;
  for (const l of dotted) {
    const d = leafletMap.latLngToContainerPoint([l.lat, l.lng]).distanceTo(e.containerPoint);
    if (d < bestDistance) { best = l; bestDistance = d; }
  }
  if (best) handlePinSelect(best.complex_no);
});

let mapMoveTimer = null;
leafletMap.on("moveend zoomend", () => {
  if (!state.data) return;
  clearTimeout(mapMoveTimer);
  mapMoveTimer = setTimeout(() => {
    renderMapPinsOnly();
  }, 60);
});

function syncMinZoom() {
  const zMin = Math.max(9.2, leafletMap.getBoundsZoom(METRO_BOUNDS, true));
  leafletMap.setMinZoom(zMin);
  return zMin;
}
syncMinZoom();

// 지도 상자 크기가 바뀌면(펼치기, 화면 돌리기) 가운데를 지킨 채 다시 그린다
leafletMap.on("resize", syncMinZoom);
new ResizeObserver(() => {
  if (onMap()) leafletMap.invalidateSize({ animate: false });
}).observe(mapViewport);

function zoomMultToLeafletZoom(zoomMult = 1.9) {
  const baseZ = isSeoulRegion() ? 11.2 : 9.6;
  return Math.max(9.4, Math.min(14.5, baseZ + Math.log2(Math.max(1, zoomMult))));
}

function flyToLatLng(lat, lng, zoomMult = 1.9) {
  if (lat == null || lng == null) return;
  const targetZ = Math.max(leafletMap.getZoom(), zoomMultToLeafletZoom(zoomMult));
  leafletMap.setView([lat, lng], targetZ, { animate: true, duration: 0.32 });
}

function panToLatLngKeepZoom(lat, lng) {
  if (lat == null || lng == null) return;
  const pt = leafletMap.latLngToContainerPoint([lat, lng]);
  const sz = leafletMap.getSize();
  // Only pan gently if pin is close to the edge — NEVER alters zoom!
  if (pt.x >= 70 && pt.x <= sz.x - 110 && pt.y >= 76 && pt.y <= sz.y - 48) return;
  leafletMap.panTo([lat, lng], { animate: true, duration: 0.25 });
}

// 단지가 모두 들어오는 범위
const SEOUL_VIEW = L.latLngBounds([37.447, 126.877], [37.589, 127.183]);
const METRO_VIEW = L.latLngBounds([37.195, 126.703], [37.717, 127.198]);
const METRO_ZOOM = 9.8; // 작은 지도에 경기를 다 넣으면 너무 작다. 이보다 줄이지 않고 단지가 많은 곳을 비춘다
const METRO_MIDDLE = [37.42, 127.02];

function resetMapView(animate = true) {
  if (!onMap()) return; // 숨은 지도는 크기가 0이라 배율을 정할 수 없다. 다음에 열 때 맞춘다
  leafletMap.invalidateSize({ pan: false });
  const zMin = syncMinZoom();
  const view = isSeoulRegion() ? SEOUL_VIEW : METRO_VIEW;
  const top = state.mapExpanded || state.tab === "heat" ? 48 : 8; // 큰 지도에서는 위쪽 단추 줄을 비워 둔다
  const motion = { animate, duration: 0.3 };
  if (leafletMap.getBoundsZoom(view, false, L.point(24, top + 12)) < METRO_ZOOM) {
    leafletMap.setView(METRO_MIDDLE, Math.max(zMin, METRO_ZOOM), motion);
  } else {
    leafletMap.fitBounds(view, { paddingTopLeft: [12, top], paddingBottomRight: [12, 12], ...motion });
  }
}

function zoomAroundCenter(factor) {
  const delta = Math.log2(factor);
  const nextZ = Math.max(leafletMap.getMinZoom(), Math.min(leafletMap.getMaxZoom(), leafletMap.getZoom() + delta));
  leafletMap.setZoom(nextZ, { animate: true });
}

function handlePinSelect(no) {
  const all = getBudgetListings();
  const item = all.find((x) => x.complex_no === no);
  if (!item) return;
  if (state.focusedNo === no) {
    openSheet(no);
    return;
  }
  state.focusedNo = no;
  renderMapPinsAndMini();
  panToLatLngKeepZoom(item.lat, item.lng);
}

// ---- Filtering & Sorting ----
function getAllListings() {
  const all = state.data?.listings || [];
  if (state.region === "seoul100") {
    return all.filter((l) => l.pool === "seoul_top100");
  }
  return all;
}

function inBudget(l) {
  return !(state.minBudget > 0 && l.price < state.minBudget) && !(state.maxBudget > 0 && l.price > state.maxBudget);
}

function getBudgetListings() {
  return getAllListings().filter((l) => inBudget(l) && !(state.noLowFloor && l.floor_type === "저층"));
}

function getFeedListings() {
  let arr = getBudgetListings().filter((l) => {
    if (state.district && l.district !== state.district) return false;
    if (state.belowDealOnly && !(l.gap_pct != null && l.gap_pct < 0)) return false;
    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      if (!`${l.name} ${l.district} ${l.dong}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  if (state.sort === "discount") {
    arr.sort((a, b) => (a.gap_pct ?? 99) - (b.gap_pct ?? 99));
  } else if (state.sort === "price") {
    arr.sort((a, b) => a.price - b.price);
  }
  return arr;
}

const PIN_COLORS = { new_low: "#2563EB", floor_add: "#059669" };
const pinColor = (l) => PIN_COLORS[l.kind] || "#64748B";
const MAX_BUBBLES = 26;

function byPinPriority(a, b) {
  const weight = (l) => (l.kind === "new_low" ? 0 : l.kind === "floor_add" ? 1 : l.watched ? 2 : 3);
  return weight(a) - weight(b) || a.rank - b.rank;
}

/** 가격표가 차지하는 자리. 꼬리 끝이 단지 위치이고, 보통 그 위에, below 면 아래에 놓인다. */
function bubbleRect(l, scale = 1, below = false) {
  const p = leafletMap.latLngToContainerPoint([l.lat, l.lng]);
  const w = (textWidth(fmtShortName(l.name), "700 12px") + textWidth(fmtEok(l.price), "800 12px") + 36) * scale;
  const top = below ? p.y : p.y - 29 * scale;
  return { x0: p.x - w / 2, x1: p.x + w / 2, y0: top, y1: top + 29 * scale };
}

/** 역이 단지보다 북쪽이면 가격표를 아래로 내려, 역까지 가는 길을 가리지 않는다. */
function stationIsAbove(l) {
  if (!subwayLayer || !subwayShown() || !l.stations?.length) return false;
  const home = leafletMap.latLngToContainerPoint([l.lat, l.lng]);
  const exit = leafletMap.latLngToContainerPoint(l.stations[0].exit);
  return home.distanceTo(exit) > 14 && exit.y < home.y - 6;
}

function mapControlRects() {
  const box = mapViewport.getBoundingClientRect();
  return [...mapViewport.querySelectorAll(".map-top-left > *, .map-top-right, .heat-metrics")]
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width > 0)
    .map((r) => ({ x0: r.left - box.left, y0: r.top - box.top, x1: r.right - box.left, y1: r.bottom - box.top }));
}

/** 한강과 지역 이름. 다른 표시를 피해 둘레까지 자리를 찾아보고, 없으면 쓰지 않는다. */
function drawAreaNames(taken, withAreas) {
  mapLabelLayer.clearLayers();
  const size = leafletMap.getSize();
  const put = (text, spots, river = false) => {
    const half = textWidth(text, "800 12px") / 2 + 2;
    for (const p of spots) {
      const r = { x0: p.x - half, x1: p.x + half, y0: p.y - 8, y1: p.y + 8 };
      if (r.x0 < 2 || r.x1 > size.x - 2 || r.y0 < 2 || r.y1 > size.y - 2 || taken.some((t) => overlaps(t, r, 2))) continue;
      taken.push(r);
      const icon = L.divIcon({ className: "lf-label-wrap", html: `<div class="map-label ${river ? "river" : ""}">${text}</div>`, iconSize: [0, 0] });
      L.marker(leafletMap.containerPointToLatLng(p), { icon, pane: "area-labels", interactive: false, keyboard: false }).addTo(mapLabelLayer);
      return true;
    }
    return false;
  };
  if (withAreas) {
    for (const area of isSeoulRegion() ? SEOUL_AREAS : METRO_AREAS) {
      const p = leafletMap.latLngToContainerPoint([area.lat, area.lng]);
      const side = textWidth(area.text, "800 12px") / 2 + 14;
      put(area.text, [[0, 0], [0, -16], [0, 16], [side, 0], [-side, 0], [side + 14, 0], [-side - 14, 0], [0, -32], [0, 32]].map((d) => p.add(d)));
    }
  }
  const placed = [];
  for (const at of RIVER_SPOTS) {
    const p = leafletMap.latLngToContainerPoint(at);
    if (placed.every((q) => q.distanceTo(p) > 170) && put("한강", [p], true)) placed.push(p);
  }
}

function drawBubble(l, active = false, below = false) {
  const kindCls = l.kind === "floor_add" ? "kind-add" : l.kind === "new_low" ? "" : "kind-normal";
  const icon = L.divIcon({
    className: "lf-pin-wrap",
    html: `<div class="map-pin ${active ? "is-active" : ""} ${below ? "is-below" : ""}" data-pin="${esc(l.complex_no)}">
      ${active ? `<span class="pin-pulse"></span>` : ""}
      <div class="pin-bubble ${kindCls} num">
        <span class="pin-dot" style="background:${active ? "#FFFFFF" : pinColor(l)};"></span>
        <span>${esc(fmtShortName(l.name))}</span>
        <span class="pin-price">${esc(fmtEok(l.price))}</span>
      </div>
      <div class="pin-tail ${kindCls}"></div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
  L.marker([l.lat, l.lng], { icon, zIndexOffset: active ? 1000 : 0 })
    .on("click", () => handlePinSelect(l.complex_no))
    .addTo(mapPinLayer);
}

const heatMetric = () => HEAT_METRICS.find((m) => m.id === state.heatMetric) || HEAT_METRICS[0];

function renderMapPinsOnly() {
  if (!onMap()) return;
  const heat = state.tab === "heat"; // 히트맵은 구를 골라도 둘레 단지까지 함께 보여준다
  const items = getBudgetListings().filter((l) => l.lat != null && (heat || !state.district || l.district === state.district));
  const focused = items.find((l) => l.complex_no === state.focusedNo);
  const taken = mapControlRects();
  mapPinLayer.clearLayers();
  if (heat) {
    dotted = heatLayer.draw({
      items, focused, taken, metric: heatMetric(), shortName: fmtShortName, siteOf: basemap.siteOf, dots: complexDot.renderer, onSelect: handlePinSelect,
    });
    subwayLayer?.drawFocus(null, taken);
  } else {
    dotted = drawPrices(items.sort(byPinPriority), focused, taken);
  }
  for (const l of dotted) {
    const p = leafletMap.latLngToContainerPoint([l.lat, l.lng]);
    taken.push({ x0: p.x - 5, x1: p.x + 5, y0: p.y - 5, y1: p.y + 5 });
  }
  const stationNames = subwayLayer && subwayShown() && leafletMap.getZoom() >= HUBS_ZOOM;
  drawAreaNames(taken, !stationNames); // 역 이름이 나오면 구 이름 대신 길잡이가 된다
  subwayLayer?.drawNames(taken);
}

/** 가격표는 서로도, 지도 단추도 가리지 않게 놓는다. 자리가 없는 단지는 점으로 그리고 그 목록을 돌려준다. */
function drawPrices(items, focused, taken) {
  const size = leafletMap.getSize();
  const around = leafletMap.getBounds().pad(0.4); // 지도를 밀 때 빈 곳이 드러나지 않게
  const radius = Math.min(5, Math.max(2.8, 2.8 + (leafletMap.getZoom() - 11.2) * 0.8));
  const rest = [];
  let bubbles = 0;

  if (focused) {
    const below = stationIsAbove(focused);
    drawBubble(focused, true, below);
    taken.push(bubbleRect(focused, 1.06, below));
    const site = leafletMap.getZoom() >= SITE_ZOOM && basemap.siteOf(focused);
    if (site) L.polygon(site, focusSite).addTo(mapPinLayer);
  }
  const near = focused?.stations?.[0];
  const stationRect = subwayLayer?.drawFocus(near ? { lat: focused.lat, lng: focused.lng, near } : null, taken);
  if (stationRect) taken.push(stationRect);

  for (const l of items) {
    if (l === focused || !around.contains([l.lat, l.lng])) continue;
    const r = bubbleRect(l);
    const inside = r.x0 >= 2 && r.x1 <= size.x - 2 && r.y0 >= 2 && r.y1 <= size.y - 2;
    if (inside && bubbles < MAX_BUBBLES && !taken.some((t) => overlaps(t, r, 3))) {
      bubbles++;
      taken.push(r);
      drawBubble(l);
    } else {
      rest.push(l);
      L.circleMarker([l.lat, l.lng], { ...complexDot, radius, fillColor: pinColor(l) }).addTo(mapPinLayer);
    }
  }
  return rest;
}

function renderMapPinsAndMini() {
  renderMapSummary();
  renderMapPinsOnly();
}

/** 지도 위 이름표와 아래 요약 줄. 고른 단지가 범위 밖이면 첫 단지를 대신 고른다. */
function renderMapSummary() {
  const all = getBudgetListings();
  const scoped = state.district ? all.filter((l) => l.district === state.district) : all;
  const scopeLabel =
    state.region === "seoul100"
      ? "서울 TOP100"
      : state.region === "seoul"
        ? "서울 8구"
        : state.region === "gyeonggi"
          ? "경기 시총100"
          : "수도권 전체";
  document.getElementById("map-badge-text").textContent = state.district
    ? `${fmtShortDistrict(state.district)} · ${scoped.length}단지`
    : `${scopeLabel} · ${scoped.length}단지`;
  document.getElementById("map-reset-dist").classList.toggle("hidden", !state.district);

  if (!scoped.some((l) => l.complex_no === state.focusedNo)) state.focusedNo = scoped[0]?.complex_no || null;

  const foc = all.find((x) => x.complex_no === state.focusedNo);
  const mini = document.getElementById("map-mini-card");
  if (!foc) {
    mini.classList.add("hidden");
    return;
  }
  mini.classList.remove("hidden");
  const diff = foc.price - (foc.prev_price ?? foc.price);
  const gText = foc.gap_pct != null ? ` · 실거래 ${foc.gap_pct < 0 ? "▼" : "▲"}${Math.abs(foc.gap_pct).toFixed(1)}%` : "";
  const diffText = diff < 0 ? `▼${Math.abs(diff).toLocaleString()}만` : foc.kind === "floor_add" ? `바닥 +${foc.delta_count}건` : `매물 ${foc.total_count}건`;
  const figures = state.tab === "heat"
    ? peakPartsHTML(foc, true)
    : `<span style="font-weight:700;color:#2563EB;">${esc(diffText)}</span><span style="color:#64748B;">${esc(gText)}</span>`;
  mini.innerHTML = `<div style="min-width:0;flex:1;">
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
      <span class="truncate" style="font-size:13px;font-weight:800;color:#0F172A;">${esc(foc.name)}</span>
      <span style="font-size:12px;color:#64748B;">${esc(foc.dong || foc.district)}</span>
      ${floorBadgeHTML(foc)}
    </div>
    <div class="num" style="display:flex;flex-wrap:wrap;align-items:center;gap:0 6px;font-size:12px;margin-top:2px;">
      <span style="font-weight:800;color:#2563EB;">${esc(fmtEok(foc.price))}</span>${figures}
    </div>
    ${stationLineHTML(foc, 2)}
  </div>
  <span class="mini-bar-cta">상세 ›</span>`;
  mini.onclick = () => openSheet(foc.complex_no);
}

/** 실거래 최고가와 코로나 고점에 견준 값. withPrice 면 그 거래가도 적는다. */
function peakPartsHTML(l, withPrice = false) {
  return [["최고가", topGap(l), l.top_deal], ["코로나 고점", covidGap(l), l.covid_deal]].filter(([, gap]) => gap != null)
    .map(([label, gap, deal]) => `<span class="peak-part">${label}${withPrice ? `(${esc(fmtEok(deal.price))}${deal.similar === 1 ? "·1건" : ""})` : ""} <b class="${gap < 0 ? "gap-down" : "gap-up"}">${gapText(gap)}</b></span>`).join("");
}

/** 홈의 지도를 펼치고, 단지와 가장 가까운 역이 함께 보이게 맞춘다. */
function showOnMap(no) {
  const item = getAllListings().find((x) => x.complex_no === no);
  if (item?.lat == null) return;
  if (state.sheetNo) closeSheet();
  state.focusedNo = no;
  if (state.district && state.district !== item.district) state.district = null;
  switchTab("home", true);
  renderDistrictStrip();
  renderFeed();
  renderMapPinsAndMini();
  const near = item.stations?.[0];
  if (!near || !subwayShown() || walkText(near, "").endsWith("km")) {
    flyToLatLng(item.lat, item.lng, 2.6);
    return;
  }
  leafletMap.fitBounds([[item.lat, item.lng], [near.station.lat, near.station.lng]], {
    paddingTopLeft: [80, 84], paddingBottomRight: [110, 56], maxZoom: 13.8, animate: true, duration: 0.32,
  });
}

function flyToDistrict(distName) {
  if (!distName) {
    resetMapView(true);
    return;
  }
  if (isSeoulRegion() && DISTRICT_CENTERS[distName]) {
    const dc = DISTRICT_CENTERS[distName];
    flyToLatLng(dc.lat, dc.lng, dc.zoom);
    return;
  }
  const pts = getBudgetListings().filter((l) => l.district === distName && l.lat != null && l.lng != null);
  if (pts.length) {
    const avgLat = pts.reduce((a, b) => a + b.lat, 0) / pts.length;
    const avgLng = pts.reduce((a, b) => a + b.lng, 0) / pts.length;
    flyToLatLng(avgLat, avgLng, isSeoulRegion() ? 1.9 : 2.6);
  } else {
    resetMapView(true);
  }
}

function renderDistrictStrip() {
  const all = getBudgetListings();
  let distPills;
  if (isSeoulRegion()) {
    distPills = DISTRICT_ORDER.map((d) => ({ name: d, label: d.replace("구", ""), count: all.filter((l) => l.district === d).length }));
  } else {
    const counts = new Map();
    for (const l of all) counts.set(l.district, (counts.get(l.district) || 0) + 1);
    distPills = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 14)
      .map(([d, c]) => ({ name: d, label: fmtShortDistrict(d), count: c }));
  }
  const pills = [{ name: null, label: "전체", count: all.length }, ...distPills];
  const metric = state.tab === "heat" ? heatMetric() : null;
  const el = document.getElementById("district-strip");
  el.innerHTML = pills.map((p) => {
    const active = state.district === p.name;
    // 히트맵에서는 단지 수 대신 그 구의 중간값을 색과 함께 보여준다
    const middle = metric && median(all.filter((l) => !p.name || l.district === p.name).map(metric.of).filter((v) => v != null));
    return `<button data-dist="${esc(p.name || "")}" class="dist-pill num ${active ? "active" : ""}" style="${metric ? heatStyle(metric, middle) : ""}">
      <span>${esc(p.label)}</span><span class="cnt">${metric ? gapText(middle) : p.count}</span>
    </button>`;
  }).join("");

  el.querySelectorAll("button").forEach((b) => {
    b.addEventListener("click", () => pickDistrict(b.dataset.dist === state.district ? null : b.dataset.dist || null));
  });
}

function pickDistrict(name) {
  state.district = name;
  state.visibleLimit = 24;
  mapViews = {}; // 다른 탭의 지도도 다음에 열 때 이 구에 맞춘다
  renderAll();
  flyToDistrict(name);
}

function top3MiniChartSVG(l) {
  const o = l.trend.offer.slice(-6);
  const d = l.trend.deal.slice(-6);
  const dates = l.trend.dates.slice(-6);
  if (o.length < 2) return "";
  const W = 264, H = 56, pL = 4, pR = 4, pT = 5, pB = 18;
  const all = [...o, ...d];
  const mn = Math.min(...all) - 0.15;
  const mx = Math.max(...all) + 0.15;
  const sp = Math.max(mx - mn, 0.5);
  const xS = (i) => pL + (i / (o.length - 1)) * (W - pL - pR);
  const yS = (v) => pT + ((mx - v) / sp) * (H - pT - pB);
  const oPath = o.map((v, i) => `${i === 0 ? "M" : "L"}${xS(i).toFixed(1)},${yS(v).toFixed(1)}`).join(" ");
  const dPath = d.map((v, i) => `${i === 0 ? "M" : "L"}${xS(i).toFixed(1)},${yS(v).toFixed(1)}`).join(" ");
  const area = `${oPath} L${xS(o.length - 1).toFixed(1)},${H - pB} L${xS(0).toFixed(1)},${H - pB} Z`;
  const gid = `t3_${esc(l.complex_no)}`;
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:56px;display:block;margin-top:6px;">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2563EB" stop-opacity="0.16"/><stop offset="100%" stop-color="#2563EB" stop-opacity="0.01"/></linearGradient></defs>
    <path d="${area}" fill="url(#${gid})" />
    <path d="${dPath}" fill="none" stroke="#F97316" stroke-width="1.4" stroke-dasharray="3 2.5" stroke-linecap="round" />
    <path d="${oPath}" fill="none" stroke="#2563EB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="${xS(o.length - 1).toFixed(1)}" cy="${yS(o[o.length - 1]).toFixed(1)}" r="3.2" fill="#2563EB" stroke="#FFFFFF" stroke-width="1.2" />
    <text x="${pL}" y="${H - 2}" text-anchor="start" font-size="12" fill="#94A3B8" class="num">${esc(dates[0])}</text>
    <text x="${(W / 2).toFixed(1)}" y="${H - 2}" text-anchor="middle" font-size="12" fill="#94A3B8" class="num">${esc(dates[Math.floor(dates.length / 2)])}</text>
    <text x="${W - pR}" y="${H - 2}" text-anchor="end" font-size="12" font-weight="600" fill="#64748B" class="num">${esc(dates[dates.length - 1])}</text>
  </svg>`;
}

function curateTop10(listings) {
  const out = [];
  const used = new Set();
  const pickOne = (arr, badge) => {
    for (const item of arr) {
      if (!used.has(item.complex_no)) {
        used.add(item.complex_no);
        out.push({ badge, item });
        return;
      }
    }
  };
  const byDrop = [...listings]
    .filter((x) => x.price < (x.prev_price ?? x.price))
    .sort((a, b) => (a.price - a.prev_price) / Math.max(a.prev_price, 1) - (b.price - b.prev_price) / Math.max(b.prev_price, 1) || a.rank - b.rank);
  pickOne(byDrop.length ? byDrop : listings, "01 · 최저가 하락 주목");

  const byGap = [...listings]
    .filter((x) => x.gap_pct != null)
    .sort((a, b) => a.gap_pct - b.gap_pct || a.rank - b.rank);
  pickOne(byGap.length ? byGap : listings, "02 · 실거래 최대 할인");

  const byPeak = [...listings]
    .filter((x) => x.from_peak_pct < 0)
    .sort((a, b) => a.from_peak_pct - b.from_peak_pct || a.rank - b.rank);
  pickOne(byPeak.length ? byPeak : listings, "03 · 고점 최대 하락");

  const byComp = [...listings].sort((a, b) => {
    const pa = a.kind === "new_low" ? 0 : a.kind === "floor_add" ? 1 : 2;
    const pb = b.kind === "new_low" ? 0 : b.kind === "floor_add" ? 1 : 2;
    if (pa !== pb) return pa - pb;
    const sa = (a.gap_pct ?? 0) * 0.6 + (a.from_peak_pct ?? 0) * 0.4;
    const sb = (b.gap_pct ?? 0) * 0.6 + (b.from_peak_pct ?? 0) * 0.4;
    return sa - sb || a.rank - b.rank;
  });
  for (const item of byComp) {
    if (out.length >= 10) break;
    if (used.has(item.complex_no)) continue;
    used.add(item.complex_no);
    const num = String(out.length + 1).padStart(2, "0");
    let label = `${num} · 주목 급매`;
    if (item.kind === "new_low") label = `${num} · 최저가 하락`;
    else if (item.kind === "floor_add") label = `${num} · 바닥가 신규`;
    else if (item.gap_pct != null && item.gap_pct <= -5) label = `${num} · 실거래↓ 급매`;
    else if (item.from_peak_pct <= -10) label = `${num} · 고점↓ 주목`;
    out.push({ badge: label, item });
  }
  return out;
}

function renderTop3() {
  const pool = getBudgetListings();
  const items = curateTop10(pool);
  const wrap = document.getElementById("top3-carousel");
  const counterEl = document.getElementById("top10-counter");
  const barEl = document.getElementById("top10-progress-fill");

  if (!items.length) {
    if (counterEl) counterEl.textContent = "0 / 0";
    if (barEl) barEl.style.width = "0%";
    wrap.innerHTML = `<div class="card-soft empty-box" style="width:100%;">설정한 가격·필터 조건에 맞는 주목 급매가 없습니다.</div>`;
    return;
  }

  const total = items.length;
  const updateInd = (idx) => {
    const clamped = Math.max(0, Math.min(total - 1, idx));
    if (counterEl) counterEl.textContent = `${clamped + 1} / ${total}`;
    if (barEl) barEl.style.width = `${(((clamped + 1) / total) * 100).toFixed(1)}%`;
  };
  updateInd(0);

  wrap.innerHTML = items.map(({ badge, item: l }) => {
    const diff = l.price - (l.prev_price ?? l.price);
    const g = l.gap_pct;
    const summaryLine = l.event_body
      ? l.event_body
      : g != null && g < 0
        ? `최근 실거래(${fmtEok(l.last_deal.price)}) 대비 ${Math.abs(g).toFixed(1)}% 낮고, 최빈 매물벽(${fmtEok(l.mode_price)})보다 저렴합니다.`
        : `현재 바닥가 ${l.floor_count}건 (전체 ${l.total_count}건) · 최빈 매물벽 ${fmtEok(l.mode_price)}`;
    return `<article class="card-soft top3-card" data-top="${esc(l.complex_no)}">
      <div>
        <div class="card-meta-row">
          <span class="badge badge-low">${esc(badge)}</span>
          <span class="cx-sub num" style="margin:0;">${esc(fmtRelativeTime(l.event_time))}</span>
        </div>
        <div class="card-head-row">
          <div style="min-width:0;">
            <h3 class="cx-name truncate">${esc(l.name)}</h3>
            <div class="badge-row" style="margin-top:3px;">
              <span class="cx-sub" style="margin:0;">${esc(l.district)} ${esc(l.dong)}</span>
              ${floorBadgeHTML(l)}
            </div>
            ${stationLineHTML(l)}
          </div>
          <div class="price-col num">
            <div class="price-now">${esc(fmtEok(l.price))}</div>
            <div class="price-diff">${diff < 0 ? `▼${Math.abs(diff).toLocaleString()}만` : `바닥 ${l.floor_count}건`}</div>
          </div>
        </div>
        ${top3MiniChartSVG(l)}
        <p style="margin:6px 0 0;font-size:12px;color:#334155;line-height:1.45;">${esc(summaryLine)}</p>
      </div>
      <div style="padding-top:8px;border-top:1px solid #F1F5F9;display:flex;justify-content:space-between;font-size:12px;" class="num">
        <span class="gap-text ${g != null && g < 0 ? "gap-down" : "gap-flat"}">${g != null ? `실거래 대비 ${g < 0 ? "▼" : "▲"}${Math.abs(g).toFixed(1)}%` : `총 매물 ${l.total_count}건`}</span>
        <span style="color:#475569;font-weight:600;">지도에서 보기 ›</span>
      </div>
    </article>`;
  }).join("");

  wrap.scrollLeft = 0;
  wrap.querySelectorAll("[data-top]").forEach((el) => {
    el.addEventListener("click", () => showOnMap(el.dataset.top));
  });

  wrap.onscroll = () => {
    const cardW = wrap.firstElementChild ? wrap.firstElementChild.offsetWidth + 10 : 298;
    const idx = Math.round(wrap.scrollLeft / Math.max(cardW, 1));
    updateInd(idx);
  };
}

// Stock-style Dual Trend (최저호가 vs 실거래가, last 6M slice on cards) + Volume Sub-panel + MM/DD axis + Peak/Trough
function stockTrendCardHTML(l) {
  const raw = l.trend;
  const sliceStart = Math.max(0, raw.dates.length - 12);
  const dates = raw.dates.slice(sliceStart);
  const offer = raw.offer.slice(sliceStart);
  const deal = raw.deal.slice(sliceStart);
  const supply = raw.supply.slice(sliceStart);
  const vol = raw.vol.slice(sliceStart);
  const N = offer.length;
  if (N < 2) return "";
  const W = 368, H = 142;
  const pL = 8, pR = 44;
  const priceTop = 8, priceBot = 74;
  const volTop = 86, volBot = 114;
  const axisY = 135;

  const allP = [...offer, ...deal];
  const mnP = Math.min(...allP) - 0.25;
  const mxP = Math.max(...allP) + 0.25;
  const spP = Math.max(mxP - mnP, 0.6);

  const xS = (i) => pL + (i / (N - 1)) * (W - pL - pR);
  const yP = (v) => priceTop + ((mxP - v) / spP) * (priceBot - priceTop);

  const offerPts = offer.map((v, i) => [xS(i), yP(v)]);
  const dealPts = deal.map((v, i) => [xS(i), yP(v)]);

  const offerPath = offerPts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const dealPath = dealPts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const spreadPoly = [
    ...offerPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`),
    ...[...dealPts].reverse().map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`),
  ].join(" ");

  const maxSup = Math.max(...supply, 1);
  const maxVol = Math.max(...vol, 2);
  const slotW = (W - pL - pR) / N;

  const volBars = supply.map((sVal, i) => {
    const cx = xS(i);
    const sH = Math.max(3, (sVal / maxSup) * (volBot - volTop));
    const vVal = vol[i];
    const vH = vVal > 0 ? Math.max(4, (vVal / maxVol) * (volBot - volTop)) : 0;
    const bwSup = Math.min(13, slotW * 0.44);
    const bwVol = Math.min(7, slotW * 0.24);
    return `
      <rect x="${(cx - bwSup * 0.62).toFixed(1)}" y="${(volBot - sH).toFixed(1)}" width="${bwSup.toFixed(1)}" height="${sH.toFixed(1)}" rx="2" fill="#BFDBFE" />
      ${vH > 0 ? `<rect x="${(cx + bwSup * 0.08).toFixed(1)}" y="${(volBot - vH).toFixed(1)}" width="${bwVol.toFixed(1)}" height="${vH.toFixed(1)}" rx="1.5" fill="#F97316" />` : ""}
    `;
  }).join("");

  const tickIdx = [0, Math.floor(N / 3), Math.floor((N * 2) / 3), N - 1];
  const dateTicks = tickIdx.map((idx, pos) => {
    const anchor = pos === 0 ? "start" : pos === tickIdx.length - 1 ? "end" : "middle";
    const isLast = idx === N - 1;
    return `<line x1="${xS(idx).toFixed(1)}" y1="${volBot}" x2="${xS(idx).toFixed(1)}" y2="${volBot + 4}" stroke="#CBD5E1" />
      <text x="${xS(idx).toFixed(1)}" y="${axisY}" text-anchor="${anchor}" font-size="12" font-weight="${isLast ? "700" : "500"}" fill="${isLast ? "#334155" : "#64748B"}" class="num">${esc(dates[idx])}</text>`;
  }).join("");

  const hiP = Math.max(...allP);
  const loP = Math.min(...allP);
  const lastO = offerPts[N - 1];
  const lastD = dealPts[N - 1];
  const chg6m = offer[0] ? ((offer[N - 1] / offer[0]) - 1) * 100 : 0;
  const totVol = vol.reduce((a, b) => a + b, 0);
  const supDeltaText = l.supply_delta > 0 ? `+${l.supply_delta}` : l.supply_delta < 0 ? `${l.supply_delta}` : "보합";

  return `<div class="trend-box">
    <div class="trend-legend">
      <div class="legend-items">
        <span class="lg-blue"><span class="lg-line-blue"></span>최저호가</span>
        <span class="lg-orange"><span class="lg-line-orange"></span>실거래가</span>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
        <span class="num" style="font-weight:700;color:${chg6m <= 0 ? "#2563EB" : "#E11D48"};">
          6개월 ${chg6m <= 0 ? "▼" : "▲"}${Math.abs(chg6m).toFixed(1)}%
        </span>
        ${peakTroughChipHTML(l)}
      </div>
    </div>

    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:134px;display:block;user-select:none;">
      <line x1="${pL}" y1="${yP(hiP).toFixed(1)}" x2="${W - pR}" y2="${yP(hiP).toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="2 3" />
      <line x1="${pL}" y1="${yP(loP).toFixed(1)}" x2="${W - pR}" y2="${yP(loP).toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="2 3" />
      <text x="${W - 2}" y="${(yP(hiP) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="#94A3B8" class="num">${hiP.toFixed(1)}</text>
      <text x="${W - 2}" y="${(yP(loP) + 4).toFixed(1)}" text-anchor="end" font-size="12" font-weight="700" fill="#2563EB" class="num">${loP.toFixed(1)}</text>

      <polygon points="${spreadPoly}" fill="#2563EB" fill-opacity="0.08" />
      <path d="${dealPath}" fill="none" stroke="#F97316" stroke-width="1.6" stroke-dasharray="4 3" stroke-linecap="round" />
      ${dealPts.map((pt, i) => (vol[i] > 0 ? `<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="2.4" fill="#F97316" stroke="#FFFFFF" stroke-width="1" />` : "")).join("")}
      <path d="${offerPath}" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="${lastO[0].toFixed(1)}" cy="${lastO[1].toFixed(1)}" r="4" fill="#2563EB" stroke="#FFFFFF" stroke-width="1.6" />
      <circle cx="${lastD[0].toFixed(1)}" cy="${lastD[1].toFixed(1)}" r="2.8" fill="#F97316" stroke="#FFFFFF" stroke-width="1.2" />

      <line x1="${pL}" y1="81" x2="${W - pR}" y2="81" stroke="#E2E8F0" />
      ${volBars}
      <text x="${W - 2}" y="97" text-anchor="end" font-size="12" fill="#64748B">매물</text>
      <text x="${W - 2}" y="112" text-anchor="end" font-size="12" fill="#EA580C">거래</text>

      <line x1="${pL}" y1="${volBot}" x2="${W - pR}" y2="${volBot}" stroke="#E2E8F0" />
      ${dateTicks}
    </svg>

    <div class="trend-substrip num">
      <span style="display:inline-flex;align-items:center;gap:5px;color:#475569;">
        <span class="sq-blue"></span>
        매물 <strong style="color:#0F172A;">${l.total_count}건</strong>
        <span style="color:#64748B;">(${supDeltaText} · 바닥 ${l.floor_count})</span>
      </span>
      <span style="display:inline-flex;align-items:center;gap:5px;color:#EA580C;font-weight:700;">
        <span class="sq-orange"></span>
        6M 거래 ${totVol}건
      </span>
    </div>
  </div>`;
}

function buildListingCardHTML(l) {
  const diff = l.price - (l.prev_price ?? l.price);
  const g = l.gap_pct;
  const kindBadge =
    l.kind === "new_low"
      ? `<span class="badge badge-low">▼ 최저가 하락</span>`
      : l.kind === "floor_add"
        ? `<span class="badge badge-add">+ 바닥가 신규 ${l.delta_count}건</span>`
        : l.pool === "seoul_top100"
          ? `<span class="badge badge-normal">Top #${l.rank}</span>`
          : "";
  const yearTag = l.build_year ? ` · '${String(l.build_year).slice(-2)}년` : "";

  return `<article class="card-soft listing-card" data-card="${esc(l.complex_no)}">
    <div class="card-meta-row">
      <div class="badge-row">
        ${kindBadge}
        ${poolBadgeHTML(l)}
        ${floorBadgeHTML(l)}
        ${!l.exact ? `<span class="badge badge-amber">가격조정</span>` : ""}
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
        <span class="cx-sub num" style="margin:0;">${esc(fmtRelativeTime(l.event_time))}</span>
        <button class="star-btn" data-star="${esc(l.complex_no)}" style="color:${l.watched ? "#F59E0B" : "#CBD5E1"};" aria-label="관심단지 토글">${l.watched ? "★" : "☆"}</button>
      </div>
    </div>

    <div class="card-head-row">
      <div style="min-width:0;">
        <h3 class="cx-name truncate">${esc(l.name)}</h3>
        <p class="cx-sub num">${esc(l.district)} ${esc(l.dong)} · ${esc(l.pyeong_label)}${esc(yearTag)}</p>
        ${stationLineHTML(l)}
      </div>
      <div class="price-col num">
        <div class="price-line">
          ${diff < 0 ? `<span class="price-prev">${esc(fmtEok(l.prev_price))}</span>` : ""}
          <span class="price-now ${l.kind === "normal" ? "normal" : ""}">${esc(fmtEok(l.price))}</span>
        </div>
        <div class="price-diff ${diff < 0 ? "" : l.kind === "floor_add" ? "green" : "muted"}">
          ${diff < 0 ? `▼${Math.abs(diff).toLocaleString()}만` : `최빈벽 ${fmtEok(l.mode_price)}`}
        </div>
      </div>
    </div>

    ${stockTrendCardHTML(l)}

    <div class="card-foot-row">
      <div class="num">
        <span class="gap-text ${g == null ? "gap-flat" : g < 0 ? "gap-down" : "gap-up"}">
          ${l.last_deal ? `실거래(${fmtEok(l.last_deal.price)}) 대비 ${g < 0 ? "▼" : "▲"}${Math.abs(g).toFixed(1)}%` : "최근 실거래 기록 없음"}
        </span>
        <div class="peak-parts">${peakPartsHTML(l)}</div>
      </div>
      <div class="card-btns">
        ${l.lat != null ? `<button class="btn-soft" data-focus-map="${esc(l.complex_no)}">지도</button>` : ""}
        <button class="btn-blue-soft" data-open-sheet="${esc(l.complex_no)}">차트·호가창 ›</button>
      </div>
    </div>
  </article>`;
}

function wireCardEvents(root) {
  root.querySelectorAll("[data-star]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleWatch(btn.dataset.star);
    });
  });
  root.querySelectorAll("[data-focus-map]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      showOnMap(btn.dataset.focusMap);
    });
  });
  root.querySelectorAll("[data-open-sheet]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openSheet(btn.dataset.openSheet);
    });
  });
  root.querySelectorAll("[data-card]").forEach((card) => {
    card.addEventListener("click", () => openSheet(card.dataset.card));
  });
}

function renderFeed() {
  const list = getFeedListings();
  document.getElementById("feed-title").textContent = state.district ? `${state.district} 최저매물` : "최저매물 트랜드";
  document.getElementById("feed-count").textContent = `${list.length}단지`;

  const feed = document.getElementById("listing-feed");
  if (!list.length) {
    const boot = state.data?.summary?.bootstrap;
    const msg = boot?.running
      ? `초기 시세 데이터를 수집하는 중입니다 (${boot.done}/${boot.total}). 잠시 후 자동으로 표시됩니다.`
      : "선택한 조건에 맞는 단지가 없습니다.";
    feed.innerHTML = `<div class="card-soft empty-box">${esc(msg)}</div>`;
    return;
  }

  const shown = list.slice(0, state.visibleLimit);
  feed.innerHTML =
    shown.map(buildListingCardHTML).join("") +
    (list.length > state.visibleLimit
      ? `<button id="btn-load-more" class="load-more-btn num">나머지 ${list.length - state.visibleLimit}개 단지 더 보기 ▾</button>`
      : "");
  wireCardEvents(feed);
  document.getElementById("btn-load-more")?.addEventListener("click", () => {
    state.visibleLimit += 30;
    renderFeed();
  });
}

function renderWatchTab() {
  const watched = getAllListings().filter((l) => l.watched);
  document.getElementById("nav-watch-dot").textContent = watched.length;
  document.getElementById("watch-badge-big").textContent = `${watched.length}단지`;
  const el = document.getElementById("watch-list");
  if (!watched.length) {
    el.innerHTML = `<div class="card-soft empty-box">관심 단지가 비어 있습니다. 카드의 ☆ 버튼을 눌러 추가해 보세요.</div>`;
    return;
  }
  el.innerHTML = watched.map(buildListingCardHTML).join("");
  wireCardEvents(el);
}

function renderIndexTab() {
  const sum = state.data?.summary;
  const idx = sum?.index;
  const points = state.data?.index_series?.points || [];

  document.getElementById("index-mean-val").textContent = idx?.mean ? fmtEok(idx.mean) : "—";
  const c7 = idx?.change?.["7d"];
  const med = idx?.median ? `중위 ${fmtEok(idx.median)}` : "";
  const c7Text = c7 != null ? `${c7 <= 0 ? "▼" : "▲"}${Math.abs(c7).toFixed(1)}% (7일)` : "";
  document.getElementById("index-sub-val").textContent = [c7Text, med].filter(Boolean).join(" · ") || "데이터 누적 중";

  if (points.length >= 2) {
    const first = points[0].date.slice(5).replace("-", "/");
    const last = points[points.length - 1].date.slice(5).replace("-", "/");
    document.getElementById("index-range-sub").textContent = `${points[0].date.slice(0, 4)}.${first} ~ ${last} (${points.length}일 누적)`;
    // Sample up to 40 points cleanly
    const step = Math.max(1, Math.floor(points.length / 40));
    const sampled = points.filter((_, i) => i % step === 0 || i === points.length - 1);
    const W = 360, H = 148, pL = 38, pR = 14, pT = 16, pB = 26;
    const vals = sampled.flatMap((p) => [p.mean / 10000, p.median / 10000]).filter(Boolean);
    const mn = Math.floor((Math.min(...vals) - 0.3) * 2) / 2;
    const mx = Math.ceil((Math.max(...vals) + 0.3) * 2) / 2;
    const sp = Math.max(mx - mn, 1);
    const xS = (i) => pL + (i / (sampled.length - 1)) * (W - pL - pR);
    const yS = (v) => pT + ((mx - v) / sp) * (H - pT - pB);
    const aPath = sampled.map((p, i) => `${i === 0 ? "M" : "L"}${xS(i).toFixed(1)},${yS(p.mean / 10000).toFixed(1)}`).join(" ");
    const mPath = sampled.map((p, i) => `${i === 0 ? "M" : "L"}${xS(i).toFixed(1)},${yS(p.median / 10000).toFixed(1)}`).join(" ");
    const area = `${aPath} L${xS(sampled.length - 1).toFixed(1)},${H - pB} L${xS(0).toFixed(1)},${H - pB} Z`;
    const yTicks = [mn, (mn + mx) / 2, mx];

    document.getElementById("index-svg-wrap").innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:148px;display:block;">
      <defs><linearGradient id="idxG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2563EB" stop-opacity="0.18"/><stop offset="100%" stop-color="#2563EB" stop-opacity="0.01"/></linearGradient></defs>
      ${yTicks.map((v) => `<line x1="${pL}" y1="${yS(v).toFixed(1)}" x2="${W - pR}" y2="${yS(v).toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="2 3" />
        <text x="${pL - 6}" y="${(yS(v) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="#64748B" class="num">${v.toFixed(1)}억</text>`).join("")}
      <path d="${area}" fill="url(#idxG)" />
      <path d="${aPath}" fill="none" stroke="#2563EB" stroke-width="2.4" stroke-linecap="round" />
      <path d="${mPath}" fill="none" stroke="#94A3B8" stroke-width="1.8" stroke-dasharray="4 3" />
      <text x="${pL}" y="${H - 6}" text-anchor="start" font-size="12" fill="#64748B" class="num">${esc(first)}</text>
      <text x="${W - pR}" y="${H - 6}" text-anchor="end" font-size="12" font-weight="700" fill="#334155" class="num">${esc(last)}</text>
      <circle cx="${xS(sampled.length - 1).toFixed(1)}" cy="${yS(sampled[sampled.length - 1].mean / 10000).toFixed(1)}" r="4.2" fill="#2563EB" />
    </svg>`;
  } else {
    document.getElementById("index-svg-wrap").innerHTML = `<div class="empty-box">지수 이력을 불러오는 중입니다.</div>`;
  }

  const dists = state.data?.districts || [];
  document.getElementById("district-stats-list").innerHTML = dists.map((d) => {
    const chg = d.change_7d;
    const chgStr = chg == null ? "—" : `${chg <= 0 ? "▼" : "▲"}${Math.abs(chg).toFixed(1)}%`;
    const chgCol = chg == null ? "#64748B" : chg <= 0 ? "#2563EB" : "#E11D48";
    return `<div class="dist-stat-row num">
      <div style="display:flex;align-items:center;gap:8px;">
        <span style="font-weight:800;color:#0F172A;">${esc(d.name)}</span>
        <span class="badge badge-low">매물 ${d.listing_count}건</span>
      </div>
      <div style="display:flex;align-items:center;gap:12px;">
        <span style="font-weight:700;color:#0F172A;">평균 ${esc(fmtEok(d.mean))}</span>
        <span style="font-weight:800;color:${chgCol};min-width:48px;text-align:right;">${esc(chgStr)}</span>
      </div>
    </div>`;
  }).join("");
}

// ---- Interactive Bottom Sheet Detail Drawer ----
/** 지난 고점 하나와 비교한 상자 */
function peakBoxHTML(label, gap, deal) {
  const where = deal && [fmtEok(deal.price), deal.date.slice(2, 7).replace("-", "."), deal.floor != null ? `${deal.floor}층` : ""].filter(Boolean).join(" · ");
  return `<div class="metric-box">
    <div class="metric-lbl">${label}</div>
    <div class="metric-val ${gap == null ? "" : gap < 0 ? "gap-down" : "gap-up"}">${gapText(gap)}</div>
    <div class="metric-sub">${where ? esc(where) : "그 기간 거래 없음"}</div>
    ${deal?.similar === 1 ? `<div class="metric-sub">그 가격대 거래는 1건뿐</div>` : ""}
  </div>`;
}

function getRangeSlice(l, range) {
  const N = l.trend.dates.length;
  const count =
    range === "1M" ? Math.min(4, N)
      : range === "3M" ? Math.min(7, N)
      : range === "6M" ? Math.min(12, N)
      : N;
  const start = N - count;
  return {
    dates: l.trend.dates.slice(start),
    offer: l.trend.offer.slice(start),
    deal: l.trend.deal.slice(start),
    supply: l.trend.supply.slice(start),
    vol: l.trend.vol.slice(start),
  };
}

function renderSheetStockChart(l) {
  const wrap = document.getElementById("sheet-stock-chart");
  if (!wrap) return;
  const s = getRangeSlice(l, state.sheetRange);
  const ly = state.sheetLayers;
  const N = s.dates.length;
  if (N < 2) {
    wrap.innerHTML = `<div class="empty-box">차트 데이터 준비 중</div>`;
    return;
  }

  const W = 376, H = 204, pL = 10, pR = 46;
  const priceTop = 14, priceBot = 116;
  const volTop = 132, volBot = 178;

  const visP = [];
  if (ly.offer) visP.push(...s.offer);
  if (ly.deal) visP.push(...s.deal);
  if (!visP.length) visP.push(...s.offer);

  const mnP = Math.min(...visP) - 0.3;
  const mxP = Math.max(...visP) + 0.3;
  const spP = Math.max(mxP - mnP, 0.7);
  const midP = (mnP + mxP) / 2;

  const xS = (i) => pL + (i / (N - 1)) * (W - pL - pR);
  const yP = (v) => priceTop + ((mxP - v) / spP) * (priceBot - priceTop);

  const oPts = s.offer.map((v, i) => [xS(i), yP(v)]);
  const dPts = s.deal.map((v, i) => [xS(i), yP(v)]);
  const oPath = oPts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const dPath = dPts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const spreadPoly = [
    ...oPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`),
    ...[...dPts].reverse().map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`),
  ].join(" ");

  const maxSup = Math.max(...s.supply, 1);
  const maxVol = Math.max(...s.vol, 2);
  const slotW = (W - pL - pR) / N;

  const barsSVG = s.supply.map((sv, i) => {
    const cx = xS(i);
    const sH = Math.max(4, (sv / maxSup) * (volBot - volTop));
    const vv = s.vol[i];
    const vH = vv > 0 ? Math.max(5, (vv / maxVol) * (volBot - volTop)) : 0;
    const bwSup = Math.min(18, slotW * 0.46);
    const bwVol = Math.min(10, slotW * 0.28);
    return `
      ${ly.supply ? `<rect x="${(cx - bwSup * 0.65).toFixed(1)}" y="${(volBot - sH).toFixed(1)}" width="${bwSup.toFixed(1)}" height="${sH.toFixed(1)}" rx="2.5" fill="#BFDBFE" />` : ""}
      ${ly.vol && vH > 0 ? `<rect x="${(cx + bwSup * 0.08).toFixed(1)}" y="${(volBot - vH).toFixed(1)}" width="${bwVol.toFixed(1)}" height="${vH.toFixed(1)}" rx="2" fill="#F97316" />` : ""}
    `;
  }).join("");

  const modeY = yP(l.mode_price / 10000);
  const showMode = modeY >= priceTop && modeY <= priceBot;

  wrap.innerHTML = `<div>
    <div id="scrub-readout" class="scrub-bar num">
      <span style="font-weight:800;color:#0F172A;">${esc(s.dates[N - 1])} (최신)</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <span style="font-weight:800;color:#2563EB;">호가 ${s.offer[N - 1].toFixed(2).replace(/\.00$/, ".0")}억</span>
        <span style="font-weight:800;color:#EA580C;">실거래 ${s.deal[N - 1].toFixed(2).replace(/\.00$/, ".0")}억</span>
        <span>매물 <strong>${s.supply[N - 1]}</strong></span>
        <span style="color:#EA580C;">거래 <strong>${s.vol[N - 1]}</strong></span>
      </div>
    </div>

    <svg id="sheet-svg" viewBox="0 0 ${W} ${H}" style="width:100%;height:204px;display:block;touch-action:none;cursor:crosshair;user-select:none;">
      ${[mxP - 0.15, midP, mnP + 0.15].map((val) => {
        const y = yP(val);
        return `<line x1="${pL}" y1="${y.toFixed(1)}" x2="${W - pR}" y2="${y.toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="2 3" />
          <text x="${W - 2}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="#94A3B8" class="num">${val.toFixed(1)}억</text>`;
      }).join("")}

      ${showMode ? `<line x1="${pL}" y1="${modeY.toFixed(1)}" x2="${W - pR}" y2="${modeY.toFixed(1)}" stroke="#94A3B8" stroke-dasharray="2 2" stroke-opacity="0.7" />
        <text x="${pL + 2}" y="${(modeY - 3).toFixed(1)}" font-size="12" fill="#64748B">매물벽 ${esc(fmtEok(l.mode_price))}</text>` : ""}

      ${ly.offer && ly.deal ? `<polygon points="${spreadPoly}" fill="#2563EB" fill-opacity="0.09" />` : ""}
      ${ly.deal ? `<path d="${dPath}" fill="none" stroke="#F97316" stroke-width="1.9" stroke-dasharray="4 3" stroke-linecap="round" />
        ${dPts.map((pt, i) => (s.vol[i] > 0 ? `<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="3.2" fill="#F97316" stroke="#FFFFFF" stroke-width="1.3" />` : "")).join("")}` : ""}
      ${ly.offer ? `<path d="${oPath}" fill="none" stroke="#2563EB" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="${oPts[N - 1][0].toFixed(1)}" cy="${oPts[N - 1][1].toFixed(1)}" r="4.5" fill="#2563EB" stroke="#FFFFFF" stroke-width="1.8" />` : ""}

      <line x1="${pL}" y1="125" x2="${W - pR}" y2="125" stroke="#E2E8F0" />
      <text x="${W - 2}" y="145" text-anchor="end" font-size="12" fill="#64748B">매물량</text>
      <text x="${W - 2}" y="170" text-anchor="end" font-size="12" fill="#EA580C">거래량</text>
      ${barsSVG}

      <line x1="${pL}" y1="${volBot}" x2="${W - pR}" y2="${volBot}" stroke="#E2E8F0" />
      ${s.dates.map((dt, i) => {
        const show = N <= 4 ? true : i === 0 || i === Math.floor((N - 1) / 3) || i === Math.floor(((N - 1) * 2) / 3) || i === N - 1;
        if (!show) return "";
        const anchor = i === 0 ? "start" : i === N - 1 ? "end" : "middle";
        return `<line x1="${xS(i).toFixed(1)}" y1="${volBot}" x2="${xS(i).toFixed(1)}" y2="${volBot + 4}" stroke="#CBD5E1" />
          <text x="${xS(i).toFixed(1)}" y="198" text-anchor="${anchor}" font-size="12" font-weight="${i === N - 1 ? "700" : "500"}" fill="${i === N - 1 ? "#334155" : "#64748B"}" class="num">${esc(dt)}</text>`;
      }).join("")}

      <line id="scrub-line" x1="0" y1="${priceTop}" x2="0" y2="${volBot}" stroke="#0F172A" stroke-width="1.2" stroke-dasharray="3 2" opacity="0" />
      <circle id="scrub-dot-o" cx="0" cy="0" r="4.8" fill="#2563EB" stroke="#FFFFFF" stroke-width="2" opacity="0" />
      <circle id="scrub-dot-d" cx="0" cy="0" r="4" fill="#F97316" stroke="#FFFFFF" stroke-width="1.8" opacity="0" />
    </svg>
  </div>`;

  const svg = document.getElementById("sheet-svg");
  const sLine = document.getElementById("scrub-line");
  const sDotO = document.getElementById("scrub-dot-o");
  const sDotD = document.getElementById("scrub-dot-d");
  const readout = document.getElementById("scrub-readout");

  function updateScrub(clientX) {
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * W;
    let best = 0, bestDist = Infinity;
    for (let i = 0; i < N; i++) {
      const dist = Math.abs(xS(i) - relX);
      if (dist < bestDist) { bestDist = dist; best = i; }
    }
    const cx = xS(best);
    sLine.setAttribute("x1", cx.toFixed(1));
    sLine.setAttribute("x2", cx.toFixed(1));
    sLine.setAttribute("opacity", "0.55");
    if (ly.offer) {
      sDotO.setAttribute("cx", oPts[best][0].toFixed(1));
      sDotO.setAttribute("cy", oPts[best][1].toFixed(1));
      sDotO.setAttribute("opacity", "1");
    }
    if (ly.deal) {
      sDotD.setAttribute("cx", dPts[best][0].toFixed(1));
      sDotD.setAttribute("cy", dPts[best][1].toFixed(1));
      sDotD.setAttribute("opacity", "1");
    }
    readout.innerHTML = `<span style="font-weight:800;color:#0F172A;">${esc(s.dates[best])}</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <span style="font-weight:800;color:#2563EB;">호가 ${s.offer[best].toFixed(2).replace(/\.00$/, ".0")}억</span>
        <span style="font-weight:800;color:#EA580C;">실거래 ${s.deal[best].toFixed(2).replace(/\.00$/, ".0")}억</span>
        <span>매물 <strong>${s.supply[best]}건</strong></span>
        <span style="color:#EA580C;">거래 <strong>${s.vol[best]}건</strong></span>
      </div>`;
  }

  svg.addEventListener("pointermove", (e) => updateScrub(e.clientX));
  svg.addEventListener("pointerdown", (e) => { svg.setPointerCapture(e.pointerId); updateScrub(e.clientX); });
  svg.addEventListener("pointerleave", () => {
    sLine.setAttribute("opacity", "0");
    sDotO.setAttribute("opacity", "0");
    sDotD.setAttribute("opacity", "0");
  });
}

let sheetDismissTimer = null;
const sheetDrag = {
  active: false,
  pendingBody: false,
  pointerId: null,
  startY: 0,
  startX: 0,
  lastY: 0,
  lastTime: 0,
  dy: 0,
  velocity: 0,
};

function resetSheetStyles() {
  const panel = document.getElementById("sheet-panel");
  const backdrop = document.getElementById("sheet-backdrop");
  const header = panel?.querySelector(".sheet-header");
  if (panel) {
    panel.style.transform = "";
    panel.style.transition = "";
    panel.style.animation = "";
  }
  if (backdrop) {
    backdrop.style.background = "";
    backdrop.style.transition = "";
  }
  header?.classList.remove("dragging");
}

function openSheet(complexNo) {
  if (sheetDrag.active) return;
  const l = getAllListings().find((x) => x.complex_no === complexNo);
  if (!l) return;
  clearTimeout(sheetDismissTimer);
  const backdrop = document.getElementById("sheet-backdrop");
  const wasHidden = backdrop.classList.contains("hidden");
  state.sheetNo = complexNo;
  syncScrollTopBtn();
  const diff = l.price - (l.prev_price ?? l.price);
  const g = l.gap_pct;
  const maxC = Math.max(...(l.book || []).map((b) => b.count), 1);
  const longChart = state.sheetRange === "2020~";

  document.getElementById("sheet-kicker").textContent = `${l.district} ${l.dong} · ${l.pyeong_label}`;
  document.getElementById("sheet-body").innerHTML = `
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">
      <div>
        <h2 style="margin:0;font-size:18px;font-weight:800;color:#0F172A;">${esc(l.name)}</h2>
        <div class="badge-row" style="margin-top:4px;">
          ${poolBadgeHTML(l)}
          ${floorBadgeHTML(l)}
          <span class="cx-sub num" style="margin:0;">${l.households.toLocaleString()}세대${l.build_year ? ` · ${l.build_year}년` : ""}${l.market_cap_eok ? ` · 시총 ${(l.market_cap_eok / 10000).toFixed(1)}조` : ""}</span>
        </div>
      </div>
      <div class="price-col num">
        <div class="price-now" style="font-size:22px;">${esc(fmtEok(l.price))}</div>
        <div class="price-diff">${diff < 0 ? `직전 대비 ▼${Math.abs(diff).toLocaleString()}만` : `바닥 ${l.floor_count}건 / 총 ${l.total_count}건`}</div>
      </div>
    </div>

    <div class="metric-grid two num">
      ${peakBoxHTML("실거래 최고가 대비 (2020년~)", topGap(l), l.top_deal)}
      ${peakBoxHTML("코로나 고점 대비 (20~22년)", covidGap(l), l.covid_deal)}
    </div>

    ${l.stations?.length ? `<div class="sheet-stations num">
      <ul>${l.stations.map((near) => `<li>${badgesHTML(near.station)}<b>${esc(near.station.name)}</b>
        <span>${near.min <= 25 ? `도보 약 ${near.min}분 · ${Math.round(near.m / 10) * 10}m` : walkText(near)}</span></li>`).join("")}</ul>
      <button id="sheet-show-map" class="btn-blue-soft">지도에서 보기</button>
    </div>` : ""}

    <div class="card-soft" style="padding:12px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
        <span style="font-size:12px;font-weight:800;color:#0F172A;">최저호가 · 실거래 트랜드</span>
        <div id="sheet-range-tabs" class="range-tabs">
          ${Object.entries(SHEET_RANGES).map(([r, label]) => `<button data-range="${r}" class="range-btn ${state.sheetRange === r ? "active" : ""}">${label}</button>`).join("")}
        </div>
      </div>
      <div class="peak-strip num ${longChart ? "hidden" : ""}">
        <span style="color:#475569;font-weight:700;">호가 ${l.history_months || 13}개월</span>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="color:#2563EB;font-weight:800;">고점(${esc(fmtEok(l.peak_price))}) 대비 ${l.from_peak_pct <= 0 ? "▼" : "▲"}${Math.abs(l.from_peak_pct || 0).toFixed(1)}%</span>
          <span style="color:#E11D48;font-weight:800;">저점(${esc(fmtEok(l.trough_price))}) 대비 ▲${Math.abs(l.from_trough_pct || 0).toFixed(1)}%</span>
        </div>
      </div>
      <div id="sheet-stock-chart"></div>
      <div id="sheet-layer-toggles" class="layer-row ${longChart ? "hidden" : ""}">
        <button data-layer="offer" class="layer-chip ${state.sheetLayers.offer ? "on-blue" : ""}">━ 최저호가</button>
        <button data-layer="deal" class="layer-chip ${state.sheetLayers.deal ? "on-orange" : ""}">┄ 실거래가</button>
        <button data-layer="supply" class="layer-chip ${state.sheetLayers.supply ? "on-blue" : ""}">▮ 매물량</button>
        <button data-layer="vol" class="layer-chip ${state.sheetLayers.vol ? "on-orange" : ""}">▮ 거래량</button>
      </div>
    </div>

    <div class="metric-grid num">
      <div class="metric-box">
        <div class="metric-lbl">실거래 대비</div>
        <div class="metric-val ${g == null ? "" : g < 0 ? "gap-down" : "gap-up"}">${g != null ? `${g < 0 ? "▼" : "▲"}${Math.abs(g).toFixed(1)}%` : "—"}</div>
        <div class="metric-sub">${l.last_deal ? esc(fmtEok(l.last_deal.price)) : "기록 없음"}</div>
      </div>
      <div class="metric-box">
        <div class="metric-lbl">전체 매물량</div>
        <div class="metric-val">${l.total_count}건</div>
        <div class="metric-sub">바닥 ${l.floor_count}건</div>
      </div>
      <div class="metric-box">
        <div class="metric-lbl">최빈 매물벽</div>
        <div class="metric-val">${esc(fmtEok(l.mode_price))}</div>
        <div class="metric-sub" style="color:#2563EB;font-weight:700;">▼${Math.max(0, (1 - l.price / Math.max(l.mode_price, 1)) * 100).toFixed(1)}%</div>
      </div>
    </div>

    <div>
      <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;">
        <span style="font-weight:800;color:#0F172A;">호가창 분포 (직전 스냅샷 대비)</span>
        <span style="color:#64748B;">가격 오름차순</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;">
        ${(l.book || []).map((b, i) => {
          const w = Math.max(8, Math.round((b.count / maxC) * 100));
          const isLow = i === 0 && b.price === l.price;
          const dStr = b.delta > 0 ? `<strong style="color:#2563EB;">+${b.delta}</strong>` : b.delta < 0 ? `<span style="color:#94A3B8;">${b.delta}</span>` : "";
          return `<div class="ob-row num ${isLow ? "low" : ""}">
            <span style="font-weight:800;color:${isLow ? "#2563EB" : "#0F172A"};">${esc(fmtEok(b.price))}${isLow ? " 최저" : ""}</span>
            <div class="ob-track"><div class="ob-fill" style="width:${w}%;background:${isLow ? "#2563EB" : "#94A3B8"};"></div></div>
            <span style="text-align:right;font-weight:600;color:#334155;">${b.count}건 ${dStr}</span>
          </div>`;
        }).join("")}
      </div>
    </div>

    <div>
      <div style="font-size:12px;font-weight:800;color:#0F172A;margin-bottom:6px;">최근 실거래 비교</div>
      <div class="deal-list num">
        ${(l.deals || []).length
          ? l.deals.map((d) => {
              const dg = ((l.price / d.price) - 1) * 100;
              return `<div class="deal-row">
                <span style="color:#64748B;">${esc(d.date.slice(5).replace("-", "/"))} · ${d.floor != null ? d.floor + "층" : "—"}</span>
                <span style="font-weight:800;color:#0F172A;">${esc(fmtEok(d.price))}</span>
                <span style="font-weight:800;color:${dg < 0 ? "#2563EB" : "#E11D48"};">현재가 ${dg < 0 ? "▼" : "▲"}${Math.abs(dg).toFixed(1)}%</span>
              </div>`;
            }).join("")
          : `<div class="empty-box" style="padding:14px;">최근 실거래 기록이 없습니다.</div>`}
      </div>
    </div>
  `;

  if (longChart) drawHistory(document.getElementById("sheet-stock-chart"), l, { area: state.area, eok: fmtEok });
  else renderSheetStockChart(l);
  document.getElementById("sheet-show-map")?.addEventListener("click", () => showOnMap(l.complex_no));

  document.querySelectorAll("#sheet-range-tabs [data-range]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.sheetRange = btn.dataset.range;
      openSheet(l.complex_no);
    });
  });
  document.querySelectorAll("#sheet-layer-toggles [data-layer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.layer;
      state.sheetLayers[k] = !state.sheetLayers[k];
      openSheet(l.complex_no);
    });
  });

  document.getElementById("sheet-footer").innerHTML = `
    <button id="sheet-star-btn" class="sheet-star" style="color:${l.watched ? "#F59E0B" : "#94A3B8"};">${l.watched ? "★" : "☆"}</button>
    <a href="https://m.richgo.ai/realty/danji/${esc(l.richgo_id)}" target="_blank" rel="noopener noreferrer" class="sheet-link-sec">리치고 ↗</a>
    <a href="https://fin.land.naver.com/complexes/${esc(l.complex_no)}" target="_blank" rel="noopener noreferrer" class="sheet-link-pri">네이버 부동산 매물 확인 ↗</a>
  `;
  document.getElementById("sheet-star-btn").onclick = () => toggleWatch(l.complex_no);
  if (wasHidden) {
    resetSheetStyles();
    backdrop.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }
}

function closeSheet() {
  clearTimeout(sheetDismissTimer);
  sheetDrag.active = false;
  sheetDrag.pendingBody = false;
  state.sheetNo = null;
  document.getElementById("sheet-backdrop").classList.add("hidden");
  document.body.style.overflow = "";
  resetSheetStyles();
  syncScrollTopBtn();
}

function dismissSheetAnimated() {
  const panel = document.getElementById("sheet-panel");
  const backdrop = document.getElementById("sheet-backdrop");
  const header = panel?.querySelector(".sheet-header");
  header?.classList.remove("dragging");
  sheetDrag.active = false;
  sheetDrag.pendingBody = false;
  if (!panel || !backdrop) {
    closeSheet();
    return;
  }
  panel.style.animation = "none";
  panel.style.transition = "transform 0.2s cubic-bezier(0.32, 0.72, 0, 1)";
  panel.style.transform = "translateY(100%)";
  backdrop.style.transition = "background-color 0.2s ease";
  backdrop.style.background = "rgba(15, 23, 42, 0)";
  clearTimeout(sheetDismissTimer);
  sheetDismissTimer = setTimeout(closeSheet, 205);
}

function snapSheetBack() {
  const panel = document.getElementById("sheet-panel");
  const backdrop = document.getElementById("sheet-backdrop");
  const header = panel?.querySelector(".sheet-header");
  header?.classList.remove("dragging");
  sheetDrag.active = false;
  sheetDrag.pendingBody = false;
  if (!panel || !backdrop) return;
  panel.style.animation = "none";
  panel.style.transition = "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)";
  panel.style.transform = "translateY(0)";
  backdrop.style.transition = "background-color 0.24s ease";
  backdrop.style.background = "";
  setTimeout(() => {
    if (!sheetDrag.active && state.sheetNo) {
      panel.style.transition = "";
      panel.style.transform = "";
    }
  }, 250);
}

function initSheetDrag() {
  const backdrop = document.getElementById("sheet-backdrop");
  const panel = document.getElementById("sheet-panel");
  const header = panel?.querySelector(".sheet-header");
  const body = document.getElementById("sheet-body");
  if (!backdrop || !panel || !header || !body) return;

  function beginDrag(clientY) {
    clearTimeout(sheetDismissTimer);
    sheetDrag.active = true;
    sheetDrag.startY = clientY;
    sheetDrag.lastY = clientY;
    sheetDrag.lastTime = performance.now();
    sheetDrag.dy = 0;
    sheetDrag.velocity = 0;
    panel.style.animation = "none";
    panel.style.transition = "none";
    backdrop.style.transition = "none";
    header.classList.add("dragging");
  }

  function moveDrag(clientY) {
    const now = performance.now();
    const dt = Math.max(1, now - sheetDrag.lastTime);
    const dy = Math.max(0, clientY - sheetDrag.startY);
    sheetDrag.velocity = (clientY - sheetDrag.lastY) / dt;
    sheetDrag.lastY = clientY;
    sheetDrag.lastTime = now;
    sheetDrag.dy = dy;

    panel.style.transform = `translateY(${dy.toFixed(1)}px)`;
    const ratio = Math.min(1, dy / Math.max(panel.offsetHeight || 360, 260));
    backdrop.style.background = `rgba(15, 23, 42, ${(0.44 * (1 - ratio * 0.85)).toFixed(3)})`;
  }

  function endDrag() {
    if (!sheetDrag.active) return;
    const h = panel.offsetHeight || 400;
    const threshold = Math.min(115, Math.max(70, h * 0.2));
    const shouldDismiss = sheetDrag.dy >= threshold || (sheetDrag.dy >= 28 && sheetDrag.velocity >= 0.42);
    if (shouldDismiss) dismissSheetAnimated();
    else snapSheetBack();
  }

  // 1) Grab top handle / header bar (touch + mouse via Pointer Events)
  header.addEventListener("pointerdown", (e) => {
    if (e.target.closest("#sheet-close") || e.button > 0) return;
    sheetDrag.pointerId = e.pointerId;
    header.setPointerCapture(e.pointerId);
    beginDrag(e.clientY);
  });
  header.addEventListener("pointermove", (e) => {
    if (!sheetDrag.active || sheetDrag.pointerId !== e.pointerId) return;
    moveDrag(e.clientY);
  });
  header.addEventListener("pointerup", (e) => {
    if (sheetDrag.pointerId !== e.pointerId) return;
    sheetDrag.pointerId = null;
    endDrag();
  });
  header.addEventListener("pointercancel", (e) => {
    if (sheetDrag.pointerId !== e.pointerId) return;
    sheetDrag.pointerId = null;
    snapSheetBack();
  });

  // 2) Pull down smoothly from scrolled-to-top body on mobile touch (skip chart scrub area)
  body.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1 || body.scrollTop > 0) return;
    if (e.target.closest("#sheet-stock-chart") || e.target.closest("#sheet-svg")) return;
    const t = e.touches[0];
    sheetDrag.pendingBody = true;
    sheetDrag.startX = t.clientX;
    sheetDrag.startY = t.clientY;
  }, { passive: true });

  body.addEventListener("touchmove", (e) => {
    if (!sheetDrag.pendingBody && !sheetDrag.active) return;
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (sheetDrag.pendingBody && !sheetDrag.active) {
      const dx = t.clientX - sheetDrag.startX;
      const dy = t.clientY - sheetDrag.startY;
      if (dy < -4 || Math.abs(dx) > Math.abs(dy)) {
        sheetDrag.pendingBody = false;
        return;
      }
      if (dy > 8 && body.scrollTop <= 0) {
        sheetDrag.pendingBody = false;
        beginDrag(t.clientY);
      } else {
        return;
      }
    }
    if (sheetDrag.active) {
      e.preventDefault();
      moveDrag(t.clientY);
    }
  }, { passive: false });

  body.addEventListener("touchend", () => {
    sheetDrag.pendingBody = false;
    if (sheetDrag.active) endDrag();
  });
  body.addEventListener("touchcancel", () => {
    sheetDrag.pendingBody = false;
    if (sheetDrag.active) snapSheetBack();
  });
}

// ---- Header & Progress Status ----
function renderBudgetControls() {
  const minE = Math.round(state.minBudget / 10000);
  const maxE = state.maxBudget > 0 ? Math.round(state.maxBudget / 10000) : BUDGET_SLIDER_MAX_EOK;
  const hasFilter = minE > 0 || maxE < BUDGET_SLIDER_MAX_EOK;

  const minInput = document.getElementById("budget-min-range");
  const maxInput = document.getElementById("budget-max-range");
  const fill = document.getElementById("budget-fill");
  const lbl = document.getElementById("budget-range-label");
  const pill = document.getElementById("btn-budget-toggle");

  if (minInput) {
    minInput.value = String(minE);
    minInput.style.zIndex = minE >= BUDGET_SLIDER_MAX_EOK - 4 ? "5" : "3";
  }
  if (maxInput) {
    maxInput.value = String(maxE);
    maxInput.style.zIndex = "4";
  }
  if (fill) {
    fill.style.left = `${(minE / BUDGET_SLIDER_MAX_EOK) * 100}%`;
    fill.style.right = `${((BUDGET_SLIDER_MAX_EOK - maxE) / BUDGET_SLIDER_MAX_EOK) * 100}%`;
  }

  let longTxt = "전체 (제한 없음)";
  let shortTxt = "예산 전체";
  if (minE > 0 && maxE < BUDGET_SLIDER_MAX_EOK) {
    longTxt = `${minE}억 ~ ${maxE}억`;
    shortTxt = `${minE}~${maxE}억`;
  } else if (minE > 0) {
    longTxt = `${minE}억 이상`;
    shortTxt = `${minE}억~`;
  } else if (maxE < BUDGET_SLIDER_MAX_EOK) {
    longTxt = `${maxE}억 이하`;
    shortTxt = `~${maxE}억`;
  }
  if (lbl) lbl.textContent = longTxt;
  if (pill) {
    pill.textContent = `${shortTxt} ${state.budgetOpen ? "▴" : "▾"}`;
    pill.classList.toggle("active", hasFilter || state.budgetOpen);
    pill.setAttribute("aria-expanded", String(state.budgetOpen));
  }
  document.getElementById("budget-panel")?.classList.toggle("hidden", !state.budgetOpen || state.tab === "report");

  const curKey = `${minE},${maxE}`;
  document.querySelectorAll("[data-bpreset]").forEach((b) => {
    b.classList.toggle("active", b.dataset.bpreset === curKey);
  });
}

function setBudgetRangeEok(minE, maxE, { triggerRender = true } = {}) {
  const cMin = Math.max(0, Math.min(BUDGET_SLIDER_MAX_EOK, Math.round(minE)));
  const cMax = Math.max(cMin, Math.min(BUDGET_SLIDER_MAX_EOK, Math.round(maxE)));
  state.minBudget = cMin * 10000;
  state.maxBudget = cMax >= BUDGET_SLIDER_MAX_EOK ? 0 : cMax * 10000;
  state.visibleLimit = 24;
  renderBudgetControls();
  if (triggerRender) renderAll();
}

function renderScopeControls() {
  const regLabel =
    state.region === "seoul100"
      ? "서울 TOP100"
      : state.region === "seoul"
        ? "서울"
        : state.region === "gyeonggi"
          ? "경기"
          : "수도권";
  document.getElementById("brand-title").textContent = `${regLabel} ${state.area}㎡ 급매`;
  document.getElementById("dist-stats-title").textContent =
    state.region === "seoul100"
      ? `서울 TOP100 ${state.area}㎡ 최저가 요약`
      : state.region === "seoul"
        ? `서울 8구 ${state.area}㎡ 최저가 요약`
        : state.region === "gyeonggi"
          ? `경기도 주요 시·구 ${state.area}㎡ 최저가 요약`
          : `수도권 주요 지역 ${state.area}㎡ 최저가 요약`;

  const rc = state.data?.region_counts;
  if (rc) {
    const sCnt = rc.seoul?.[state.area] ?? "";
    const tCnt = rc.seoul_top100?.[state.area] ?? "";
    const gCnt = rc.gyeonggi?.[state.area] ?? "";
    document.getElementById("cnt-seoul").textContent = sCnt !== "" ? sCnt : "";
    const topEl = document.getElementById("cnt-top100");
    if (topEl) topEl.textContent = tCnt !== "" ? tCnt : "";
    document.getElementById("cnt-gyeonggi").textContent = gCnt !== "" ? gCnt : "";
  }
  document.querySelectorAll("[data-region]").forEach((b) => b.classList.toggle("active", b.dataset.region === state.region));
  document.querySelectorAll("[data-area]").forEach((b) => b.classList.toggle("active", b.dataset.area === state.area));
  renderBudgetControls();
}

function renderStatus() {
  renderScopeControls();
  const sum = state.data?.summary;
  if (!sum) return;
  const boot = sum.bootstrap || {};
  const sw = sum.sweep || {};
  const busy = Boolean(boot.running || sw.running);

  document.getElementById("live-dot").classList.toggle("busy", busy);
  document.getElementById("header-time").textContent = busy
    ? "수집 중"
    : fmtClock(sum.checked_at || sum.updated_at);

  const sweepBtn = document.getElementById("btn-sweep");
  sweepBtn.disabled = busy;
  sweepBtn.textContent = busy ? "수집 중..." : "수집 ↻";

  const banner = document.getElementById("progress-banner");
  if (boot.running) {
    const pct = Math.max(4, Math.min(100, Math.round((boot.done / Math.max(boot.total || 100, 1)) * 100)));
    document.getElementById("progress-text").textContent = `초기 데이터 수집 중 (${boot.done}/${boot.total}) · ${boot.message || ""}`;
    document.getElementById("progress-pct").textContent = `${pct}%`;
    document.getElementById("progress-fill").style.width = `${pct}%`;
    banner.classList.remove("hidden");
  } else if (sw.running) {
    document.getElementById("progress-text").textContent = `실시간 호가 확인 중 (${sw.mode || "sweep"})...`;
    document.getElementById("progress-pct").textContent = "진행중";
    document.getElementById("progress-fill").style.width = "65%";
    banner.classList.remove("hidden");
  } else {
    banner.classList.add("hidden");
  }
}

function showToast(title, sub) {
  document.getElementById("toast-title").textContent = title;
  document.getElementById("toast-sub").textContent = sub;
  const el = document.getElementById("live-toast");
  el.classList.remove("hidden");
  clearTimeout(window.__toastT);
  window.__toastT = setTimeout(() => el.classList.add("hidden"), 5500);
}

function renderTableTab() {
  if (state.tab !== "table") return;
  renderBargainTable(document.getElementById("view-table"), {
    listings: getAllListings().filter(inBudget),
    districts: DISTRICT_ORDER,
    shortDistrict: fmtShortDistrict,
    eok: fmtEok,
    esc,
    badges: badgesHTML,
    walkText,
    memory,
    emptyText: state.data ? "설정한 가격 범위에 맞는 단지가 없습니다." : "시세 데이터를 불러오는 중입니다...",
    onOpen: openSheet,
  });
}

function renderAll() {
  renderStatus();
  renderDistrictStrip();
  renderTop3();
  renderFeed();
  renderTableTab();
  renderWatchTab();
  renderIndexTab();
  renderMapPinsAndMini();
  if (state.sheetNo) openSheet(state.sheetNo);
}

function attachStations() {
  for (const l of state.data?.listings || []) l.stations = l.lat != null ? nearestStations(l.lat, l.lng) : [];
}

// ---- API Calls & SSE ----
/** 지하철은 덤이다. 못 읽으면 역 정보 없이 나머지가 그대로 돈다. */
async function initSubway() {
  try {
    await loadSubway("/mobile/assets/subway.json?v=20261222");
  } catch {
    return;
  }
  subwayLayer = createSubwayLayer(leafletMap);
  document.getElementById("btn-subway").classList.remove("hidden");
  applySubway();
  attachStations();
  if (state.data) renderAll();
}

/** 지하철을 켰는지는 홈 지도와 히트맵이 따로 기억한다. 히트맵은 색이 잘 보이게 꺼진 채로 시작한다. */
const subwayShown = () => state.subwayOn[state.tab === "heat" ? "heat" : "home"];

function applySubway() {
  const on = subwayShown();
  const btn = document.getElementById("btn-subway");
  btn.classList.toggle("active", on);
  btn.setAttribute("aria-pressed", String(on));
  subwayLayer?.setVisible(on);
}

function renderHeatControls() {
  const metric = heatMetric();
  document.getElementById("heat-metrics").innerHTML = HEAT_METRICS.map((m) =>
    `<button data-heat="${m.id}" class="seg-btn ${m === metric ? "active" : ""}" aria-pressed="${m === metric}">${m.label}</button>`).join("");
  document.getElementById("heat-legend").innerHTML = `<p><b>0% = ${metric.base}</b><br>회색 점: ${metric.missing}</p><div class="heat-scale">${legendHTML(metric)}</div>`;
}

async function loadDashboard(resetMap = false) {
  try {
    const qs = new URLSearchParams({ region: apiRegionParam(), area: state.area }).toString();
    const r = await fetch(`/api/mobile/dashboard?${qs}`, { headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    state.data = await r.json();
    state.loading = false;
    attachStations();
    renderAll();
    if (resetMap) resetMapView(false);

    // Auto-poll every 4s while initial bootstrap or sweep is running
    const busy = Boolean(state.data?.summary?.bootstrap?.running || state.data?.summary?.sweep?.running);
    clearTimeout(state.pollTimer);
    if (busy) {
      state.pollTimer = setTimeout(() => loadDashboard(false), 4000);
    }
  } catch (err) {
    document.getElementById("header-time").textContent = "연결 재시도";
    clearTimeout(state.pollTimer);
    state.pollTimer = setTimeout(() => loadDashboard(false), 5000);
  }
}

async function toggleWatch(complexNo) {
  const item = getAllListings().find((x) => x.complex_no === complexNo);
  if (item) {
    item.watched = !item.watched;
    renderAll();
  }
  try {
    const r = await fetch(`/api/watch/${encodeURIComponent(complexNo)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (r.ok) {
      const res = await r.json();
      if (item) item.watched = Boolean(res.watched);
      renderAll();
    }
  } catch {
    // ignore transient error
  }
}

async function triggerSweep() {
  try {
    const r = await fetch("/api/sweep", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (r.status === 409) {
      showToast("이미 수집이 진행 중입니다", "완료되면 자동으로 화면이 갱신됩니다.");
      return;
    }
    if (r.ok) {
      showToast("실시간 호가 수집을 시작했습니다", "변동이 감지되면 바로 알려드립니다.");
      setTimeout(loadDashboard, 1000);
    }
  } catch {
    showToast("수집 요청 실패", "잠시 후 다시 시도해 주세요.");
  }
}

function connectSSE() {
  if (typeof EventSource === "undefined") return;
  const es = new EventSource("/api/stream");
  es.addEventListener("events", (e) => {
    try {
      const evs = JSON.parse(e.data);
      if (Array.isArray(evs) && evs.length) {
        const top = evs.find((x) => x.kind === "new_low") || evs[0];
        showToast(top.title || `${top.complex_name} 새 최저매물`, top.body || "");
        loadDashboard();
      }
    } catch { /* noop */ }
  });
  // 서버는 연결되자마자 지금 상태를 한 번 보낸다. 처음에는 화면이 이미 읽고 있으니 넘기고, 끊겼다 이어지면 새로 읽는다
  let connected = false;
  es.addEventListener("sweep", () => {
    if (connected) loadDashboard();
    connected = true;
  });
}

// ---- Tab & UI Controls ----
/** 탭마다 보던 위치를 기억하고, 보고 있는 탭을 다시 누르면 맨 위로 간다. expanded 는 홈의 지도를 펼친 상태다. */
function switchTab(name, expanded = false) {
  const from = state.tab;
  if (name === from && expanded === state.mapExpanded) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (!state.mapExpanded) state.scrollByTab[from] = window.scrollY;
  if (onMap()) mapViews[from] = { center: leafletMap.getCenter(), zoom: leafletMap.getZoom() };
  state.tab = name;
  state.mapExpanded = expanded;

  const heat = name === "heat";
  for (const view of ["home", "table", "report", "watch", "index"]) {
    document.getElementById(`view-${view}`).classList.toggle("hidden", view !== (heat ? "home" : name));
  }
  document.getElementById("view-home").classList.toggle("heat-view", heat);
  const report = name === "report";
  document.querySelector(".scope-row").classList.toggle("hidden", report);
  document.getElementById("budget-panel").classList.toggle("hidden", !state.budgetOpen || report);
  document.getElementById("btn-budget-toggle").classList.toggle("hidden", report);
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  mapViewport.parentElement.classList.toggle("expanded", expanded || heat);
  document.getElementById("btn-map-expand").textContent = expanded ? "⤡" : "⤢";

  if (report) mountReportTab(document.getElementById("view-report"), { onOpenComplex: openSheet });
  renderTableTab();
  if (onMap() && name !== from) {
    heatLayer.setVisible(heat);
    basemap.setCalm(heat);
    applySubway();
    renderDistrictStrip();
    renderMapSummary(); // 요약 줄까지 채워야 지도 높이가 정해진다
    const seen = mapViews[name];
    leafletMap.invalidateSize({ animate: false });
    if (seen) leafletMap.setView(seen.center, seen.zoom, { animate: false });
    else resetMapView(false);
    renderMapPinsOnly();
    clearTimeout(mapMoveTimer); // 옮긴 자리에 방금 그렸다
    if (!seen && state.district) flyToDistrict(state.district);
  }
  window.scrollTo(0, expanded ? 0 : state.scrollByTab[name] || 0);
}

// Event Listeners
document.querySelectorAll("[data-region]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const reg = btn.dataset.region;
    if (state.region === reg) return;
    const prevApiReg = apiRegionParam(state.region);
    const nextApiReg = apiRegionParam(reg);
    state.region = reg;
    state.district = null;
    state.focusedNo = null;
    state.visibleLimit = 24;
    renderScopeControls();
    // Instant 0ms local filter when switching between 'seoul' and 'seoul100'!
    if (prevApiReg === nextApiReg && state.data) {
      renderAll();
      return;
    }
    mapViews = {};
    resetMapView(false);
    loadDashboard(true);
  });
});

document.querySelectorAll("[data-area]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const ar = btn.dataset.area;
    if (state.area === ar) return;
    state.area = ar;
    state.focusedNo = null;
    state.visibleLimit = 24;
    renderScopeControls();
    loadDashboard(false);
  });
});

// Dual-thumb budget slider bar
document.getElementById("btn-budget-toggle")?.addEventListener("click", () => {
  state.budgetOpen = !state.budgetOpen;
  renderBudgetControls();
});
document.getElementById("btn-budget-close")?.addEventListener("click", () => {
  state.budgetOpen = false;
  renderBudgetControls();
});
document.getElementById("btn-budget-reset")?.addEventListener("click", () => {
  setBudgetRangeEok(0, BUDGET_SLIDER_MAX_EOK);
});
document.getElementById("budget-min-range")?.addEventListener("input", (e) => {
  let v = Number(e.target.value);
  const curMax = state.maxBudget > 0 ? Math.round(state.maxBudget / 10000) : BUDGET_SLIDER_MAX_EOK;
  if (v > curMax) v = curMax;
  setBudgetRangeEok(v, curMax);
});
document.getElementById("budget-max-range")?.addEventListener("input", (e) => {
  let v = Number(e.target.value);
  const curMin = Math.round(state.minBudget / 10000);
  if (v < curMin) v = curMin;
  setBudgetRangeEok(curMin, v);
});
document.querySelectorAll("[data-bpreset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const [mn, mx] = btn.dataset.bpreset.split(",").map(Number);
    setBudgetRangeEok(mn, mx);
  });
});

// Floating Scroll-to-Top button
const scrollTopBtn = document.getElementById("btn-scroll-top");
function syncScrollTopBtn() {
  if (!scrollTopBtn) return;
  const show = window.scrollY > 360 && !state.sheetNo && state.tab !== "table"; // 표에서는 할인율을 가린다
  scrollTopBtn.classList.toggle("visible", show);
}
window.addEventListener("scroll", () => {
  syncScrollTopBtn();
  if (state.tab === "table") syncJumpChips(document.getElementById("view-table"));
}, { passive: true });
scrollTopBtn?.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});
document.getElementById("btn-sweep").addEventListener("click", triggerSweep);
document.getElementById("btn-map-expand").addEventListener("click", () => switchTab("home", !state.mapExpanded));
document.getElementById("btn-subway").addEventListener("click", () => {
  const heat = state.tab === "heat", on = !subwayShown();
  state.subwayOn[heat ? "heat" : "home"] = on;
  memory.set(heat ? "subway-heat" : "subway", on ? "on" : "off");
  applySubway();
  renderMapPinsOnly();
});
document.getElementById("heat-metrics").addEventListener("click", (e) => {
  const picked = e.target.closest("[data-heat]")?.dataset.heat;
  if (!picked) return;
  state.heatMetric = picked;
  memory.set("heat-metric", picked);
  renderHeatControls();
  renderDistrictStrip();
  renderMapPinsOnly();
});
document.getElementById("btn-zoom-in").addEventListener("click", () => zoomAroundCenter(1.38));
document.getElementById("btn-zoom-out").addEventListener("click", () => zoomAroundCenter(0.72));
document.getElementById("btn-zoom-reset").addEventListener("click", () => pickDistrict(null));
document.getElementById("map-reset-dist").addEventListener("click", () => pickDistrict(null));

document.querySelectorAll(".sort-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.sort = btn.dataset.sort;
    document.querySelectorAll(".sort-pill").forEach((b) => b.classList.toggle("active", b.dataset.sort === state.sort));
    renderFeed();
  });
});

document.getElementById("search-input").addEventListener("input", (e) => {
  state.search = e.target.value;
  state.visibleLimit = 24;
  renderFeed();
});
document.getElementById("btn-no-lowfloor").addEventListener("click", (e) => {
  state.noLowFloor = !state.noLowFloor;
  e.currentTarget.classList.toggle("active", state.noLowFloor);
  renderAll();
});
document.getElementById("btn-below-deal").addEventListener("click", (e) => {
  state.belowDealOnly = !state.belowDealOnly;
  e.currentTarget.classList.toggle("active", state.belowDealOnly);
  renderFeed();
});

document.querySelectorAll(".nav-btn").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
document.getElementById("sheet-close").addEventListener("click", dismissSheetAnimated);
document.getElementById("sheet-backdrop").addEventListener("click", (e) => {
  if (e.target.id === "sheet-backdrop") dismissSheetAnimated();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.sheetNo) dismissSheetAnimated();
});
initSheetDrag();
document.getElementById("toast-close").addEventListener("click", () => document.getElementById("live-toast").classList.add("hidden"));

// Desktop mobile/wide switcher
const shell = document.getElementById("app-shell");
const bNav = document.getElementById("bottom-nav");
const sPanel = document.getElementById("sheet-panel");
document.getElementById("btn-width-mobile")?.addEventListener("click", () => {
  shell.classList.remove("wide-mode");
  bNav.style.maxWidth = "440px";
  sPanel.style.maxWidth = "440px";
  document.getElementById("btn-width-mobile").classList.add("active");
  document.getElementById("btn-width-wide").classList.remove("active");
  setTimeout(() => resetMapView(true), 260);
});
document.getElementById("btn-width-wide")?.addEventListener("click", () => {
  shell.classList.add("wide-mode");
  bNav.style.maxWidth = "760px";
  sPanel.style.maxWidth = "760px";
  document.getElementById("btn-width-wide").classList.add("active");
  document.getElementById("btn-width-mobile").classList.remove("active");
  setTimeout(() => resetMapView(true), 260);
});

// 위아래 막대의 실제 높이. 그 사이에 붙는 것들(구 이름줄, 펼친 지도)이 이 값을 쓴다.
const bars = { "--header-h": document.querySelector(".top-header"), "--nav-h": bNav };
const barSizes = new ResizeObserver(() => {
  for (const [name, el] of Object.entries(bars)) document.documentElement.style.setProperty(name, `${el.offsetHeight}px`);
});
Object.values(bars).forEach((el) => barSizes.observe(el));

// Boot
renderHeatControls();
resetMapView(false);
loadDashboard(true);
initSubway();
connectSSE();
