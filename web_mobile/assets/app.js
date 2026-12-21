import { mountReportTab } from "./report.js?v=20261221c";

// Seoul & Gyeonggi 59㎡/84㎡ Mobile Lowest-Listing Radar — live API + SSE + dual real basemaps

const SEOUL_MAP_META = {
  src: "/mobile/assets/seoul_map.webp",
  z: 13,
  x0: 6983.63448889,
  y0: 3171.75341057,
  x1: 6990.46115556,
  y1: 3175.54065153,
  w: 1080,
  h: 599,
};

const METRO_MAP_META = {
  src: "/mobile/assets/metro_map.webp",
  z: 11,
  x0: 1743.36000000,
  y0: 791.84600379,
  x1: 1749.61777778,
  y1: 796.00225961,
  w: 1080,
  h: 717,
};

const SEOUL_MAP_LABELS = [
  { text: "한 강", lat: 37.5235, lng: 127.032, river: true },
  { text: "한 강", lat: 37.529, lng: 126.935, river: true },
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

const METRO_MAP_LABELS = [
  { text: "한 강", lat: 37.532, lng: 126.96, river: true },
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

const state = {
  data: null,
  region: "seoul", // default: Seoul only ('seoul' | 'gyeonggi' | 'all')
  area: "59",      // '59' | '84'
  tab: "home",
  district: null,
  maxBudget: 0,
  sort: "smart",
  search: "",
  noLowFloor: false,
  belowDealOnly: false,
  visibleLimit: 24,
  focusedNo: null,
  mapExpanded: false,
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

function getMapMeta() {
  return state.region === "seoul" ? SEOUL_MAP_META : METRO_MAP_META;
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

function fmtShortName(name) {
  return name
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
    .replace(/\(주상복합\)/g, "")
    .slice(0, 6);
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

function latLngToMapPx(lat, lng) {
  const m = getMapMeta();
  const n = Math.pow(2, m.z);
  const tx = ((lng + 180) / 360) * n;
  const rad = (lat * Math.PI) / 180;
  const ty = ((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * n;
  return {
    x: ((tx - m.x0) / (m.x1 - m.x0)) * m.w,
    y: ((ty - m.y0) / (m.y1 - m.y0)) * m.h,
  };
}

function peakTroughChipHTML(l) {
  const fp = l.from_peak_pct;
  const ft = l.from_trough_pct;
  if (fp != null && fp <= -0.5) {
    return `<span class="peak-badge-down num" title="보유 ${l.history_months || 13}개월 최고점(${fmtEok(l.peak_price)}, ${l.peak_date}) 대비">고점 대비 ▼${Math.abs(fp).toFixed(1)}%</span>`;
  }
  if (ft != null && ft >= 0.5) {
    return `<span class="peak-badge-up num" title="보유 ${l.history_months || 13}개월 최저점(${fmtEok(l.trough_price)}, ${l.trough_date}) 대비">저점 대비 ▲${ft.toFixed(1)}%</span>`;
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

// ---- Map Pan/Zoom Engine (Native TouchEvents + 1:1 Screen-Space Overlay) ----
const mapViewport = document.getElementById("map-viewport");
const mapWorld = document.getElementById("map-world");
const mapImg = document.getElementById("map-img");

let mapLabelNodes = []; // [{ el, wx, wy }]
let mapPinNodes = [];   // [{ el, wx, wy }]
let mapRafId = 0;
let animRafId = 0;
let lastViewportW = 0;

function syncMapBasemap() {
  const m = getMapMeta();
  mapWorld.style.width = m.w + "px";
  mapWorld.style.height = m.h + "px";
  if (!mapImg.getAttribute("src") || !mapImg.getAttribute("src").endsWith(m.src)) {
    mapImg.src = m.src;
  }
  renderMapLabels();
}

function computeFitTransform(zoomMult = 1.15) {
  const m = getMapMeta();
  const vw = mapViewport.clientWidth || 396;
  const vh = mapViewport.clientHeight || 238;
  const minS = Math.max(vw / m.w, vh / m.h);
  const s = minS * zoomMult;
  return { minS, s, tx: (vw - m.w * s) / 2, ty: (vh - m.h * s) / 2 };
}

function clampTransform(s, tx, ty) {
  const m = getMapMeta();
  const vw = mapViewport.clientWidth || 396;
  const vh = mapViewport.clientHeight || 238;
  const minS = Math.max(vw / m.w, vh / m.h);
  const maxS = minS * (state.region === "seoul" ? 4.0 : 4.8);
  const cs = Math.max(minS, Math.min(maxS, s));
  const minTx = vw - m.w * cs;
  const minTy = vh - m.h * cs;
  return { s: cs, tx: Math.min(0, Math.max(minTx, tx)), ty: Math.min(0, Math.max(minTy, ty)) };
}

function stopMapAnimation() {
  if (animRafId) {
    cancelAnimationFrame(animRafId);
    animRafId = 0;
  }
}

function renderMapFrame(s, tx, ty) {
  const c = clampTransform(s, tx, ty);
  state.scale = c.s;
  state.tx = c.tx;
  state.ty = c.ty;
  mapWorld.style.transform = `translate3d(${c.tx.toFixed(2)}px, ${c.ty.toFixed(2)}px, 0) scale(${c.s.toFixed(5)})`;

  for (let i = 0; i < mapLabelNodes.length; i++) {
    const n = mapLabelNodes[i];
    const sx = n.wx * c.s + c.tx;
    const sy = n.wy * c.s + c.ty;
    n.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
  }
  for (let i = 0; i < mapPinNodes.length; i++) {
    const n = mapPinNodes[i];
    const sx = n.wx * c.s + c.tx;
    const sy = n.wy * c.s + c.ty;
    n.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
  }
}

function animateMapTo(targetS, targetTx, targetTy, durationMs = 260) {
  stopMapAnimation();
  if (mapRafId) {
    cancelAnimationFrame(mapRafId);
    mapRafId = 0;
  }
  const dest = clampTransform(targetS, targetTx, targetTy);
  const startS = state.scale || dest.s;
  const startTx = state.tx;
  const startTy = state.ty;
  if (
    Math.abs(dest.s - startS) < 0.0005 &&
    Math.abs(dest.tx - startTx) < 0.5 &&
    Math.abs(dest.ty - startTy) < 0.5
  ) {
    renderMapFrame(dest.s, dest.tx, dest.ty);
    return;
  }
  const t0 = performance.now();
  function tick(now) {
    const u = Math.min(1, (now - t0) / durationMs);
    const e = 1 - Math.pow(1 - u, 3); // cubic ease-out
    renderMapFrame(
      startS + (dest.s - startS) * e,
      startTx + (dest.tx - startTx) * e,
      startTy + (dest.ty - startTy) * e
    );
    if (u < 1) {
      animRafId = requestAnimationFrame(tick);
    } else {
      animRafId = 0;
    }
  }
  animRafId = requestAnimationFrame(tick);
}

function applyMapTransform(animate = false) {
  if (animate) {
    animateMapTo(state.scale, state.tx, state.ty);
    return;
  }
  if (!mapRafId) {
    mapRafId = requestAnimationFrame(() => {
      mapRafId = 0;
      renderMapFrame(state.scale, state.tx, state.ty);
    });
  }
}

function flyToLatLng(lat, lng, zoomMult = 1.9) {
  if (lat == null || lng == null) return;
  const vw = mapViewport.clientWidth || 396;
  const vh = mapViewport.clientHeight || 238;
  const fit = computeFitTransform(1.0);
  const targetS = fit.minS * zoomMult;
  const pt = latLngToMapPx(lat, lng);
  animateMapTo(targetS, vw / 2 - pt.x * targetS, vh * 0.54 - pt.y * targetS, 280);
}

function panToLatLngKeepZoom(lat, lng) {
  if (lat == null || lng == null) return;
  const vw = mapViewport.clientWidth || 396;
  const vh = mapViewport.clientHeight || 238;
  const pt = latLngToMapPx(lat, lng);
  const sx = pt.x * state.scale + state.tx;
  const sy = pt.y * state.scale + state.ty;
  // Only pan gently if pin is close to or outside the viewport edge — NEVER zoom!
  if (sx >= 56 && sx <= vw - 56 && sy >= 58 && sy <= vh - 32) return;
  animateMapTo(state.scale, vw / 2 - pt.x * state.scale, vh * 0.56 - pt.y * state.scale, 240);
}

function resetMapView(animate = true) {
  stopMapAnimation();
  const fit = computeFitTransform(1.15);
  state.baseScale = fit.minS;
  lastViewportW = mapViewport.clientWidth || 396;
  if (animate) {
    animateMapTo(fit.s, fit.tx, fit.ty, 260);
  } else {
    renderMapFrame(fit.s, fit.tx, fit.ty);
  }
}

function zoomAroundPoint(px, py, factor, animate = true) {
  stopMapAnimation();
  const oldS = state.scale;
  const newS = clampTransform(oldS * factor, state.tx, state.ty).s;
  const nextTx = px - ((px - state.tx) / oldS) * newS;
  const nextTy = py - ((py - state.ty) / oldS) * newS;
  if (animate) {
    animateMapTo(newS, nextTx, nextTy, 220);
  } else {
    renderMapFrame(newS, nextTx, nextTy);
  }
}

function zoomAroundCenter(factor) {
  const vw = mapViewport.clientWidth || 396;
  const vh = mapViewport.clientHeight || 238;
  zoomAroundPoint(vw / 2, vh / 2, factor, true);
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

// ---- Ground-Truth Hardware Touch Engine (e.touches — zero ghost fingers, 1-finger NEVER zooms) ----
let lastTouchEndMs = 0;
const touchState = {
  mode: "none", // 'none' | 'pan' | 'pinch'
  moved: false,
  everPinched: false,
  tappedPinNo: null,
  startX: 0,
  startY: 0,
  origTx: 0,
  origTy: 0,
  lastX: 0,
  lastY: 0,
  lastT: 0,
  vx: 0,
  vy: 0,
  pinchStartDist: 1,
  pinchStartScale: 1,
  pinchWx: 0,
  pinchWy: 0,
};

function touchLocal(t) {
  const rect = mapViewport.getBoundingClientRect();
  return { x: t.clientX - rect.left, y: t.clientY - rect.top };
}

function beginTouchPan(t, { preserveMoved = false, pinNo = null } = {}) {
  const p = touchLocal(t);
  touchState.mode = "pan";
  touchState.startX = p.x;
  touchState.startY = p.y;
  touchState.origTx = state.tx;
  touchState.origTy = state.ty;
  touchState.lastX = p.x;
  touchState.lastY = p.y;
  touchState.lastT = performance.now();
  touchState.vx = 0;
  touchState.vy = 0;
  if (!preserveMoved) touchState.moved = false;
  touchState.tappedPinNo = preserveMoved ? null : pinNo;
}

function beginTouchPinch(t0, t1) {
  const p0 = touchLocal(t0);
  const p1 = touchLocal(t1);
  const dist = Math.max(20, Math.hypot(p1.x - p0.x, p1.y - p0.y));
  const midX = (p0.x + p1.x) / 2;
  const midY = (p0.y + p1.y) / 2;
  touchState.mode = "pinch";
  touchState.moved = true;
  touchState.everPinched = true;
  touchState.tappedPinNo = null;
  touchState.pinchStartDist = dist;
  touchState.pinchStartScale = state.scale;
  touchState.pinchWx = (midX - state.tx) / state.scale;
  touchState.pinchWy = (midY - state.ty) / state.scale;
  touchState.vx = 0;
  touchState.vy = 0;
}

function startInertiaGlide(initVx, initVy) {
  let vx = initVx;
  let vy = initVy;
  const mag = Math.hypot(vx, vy);
  if (mag < 0.08) return;
  const maxV = 1.4;
  if (mag > maxV) {
    vx = (vx / mag) * maxV;
    vy = (vy / mag) * maxV;
  }
  stopMapAnimation();
  let prevT = performance.now();
  function step(now) {
    const dt = Math.min(32, Math.max(1, now - prevT));
    prevT = now;
    const decay = Math.pow(0.91, dt / 16.67);
    vx *= decay;
    vy *= decay;
    const prevTx = state.tx;
    const prevTy = state.ty;
    renderMapFrame(state.scale, state.tx + vx * dt, state.ty + vy * dt);
    if (Math.hypot(vx, vy) < 0.03 || (Math.abs(state.tx - prevTx) < 0.05 && Math.abs(state.ty - prevTy) < 0.05)) {
      animRafId = 0;
      return;
    }
    animRafId = requestAnimationFrame(step);
  }
  animRafId = requestAnimationFrame(step);
}

// Block iOS Safari native page pinch-zoom inside map box
mapViewport.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });
mapViewport.addEventListener("gesturechange", (e) => e.preventDefault(), { passive: false });
mapViewport.addEventListener("gestureend", (e) => e.preventDefault(), { passive: false });

mapViewport.addEventListener("touchstart", (e) => {
  if (e.target.closest("button")) return;
  e.preventDefault();
  stopMapAnimation();

  if (e.touches.length === 1) {
    const pinEl = e.target.closest("[data-pin]");
    touchState.everPinched = false;
    beginTouchPan(e.touches[0], { preserveMoved: false, pinNo: pinEl ? pinEl.dataset.pin : null });
  } else if (e.touches.length >= 2) {
    beginTouchPinch(e.touches[0], e.touches[1]);
  }
}, { passive: false });

mapViewport.addEventListener("touchmove", (e) => {
  if (touchState.mode === "none") return;
  e.preventDefault();

  if (e.touches.length >= 2) {
    // 2 fingers -> focal-point pinch zoom + simultaneous pan
    if (touchState.mode !== "pinch") {
      beginTouchPinch(e.touches[0], e.touches[1]);
      return;
    }
    const p0 = touchLocal(e.touches[0]);
    const p1 = touchLocal(e.touches[1]);
    const curDist = Math.max(20, Math.hypot(p1.x - p0.x, p1.y - p0.y));
    const midX = (p0.x + p1.x) / 2;
    const midY = (p0.y + p1.y) / 2;
    const rawS = touchState.pinchStartScale * (curDist / touchState.pinchStartDist);
    const nextS = clampTransform(rawS, state.tx, state.ty).s;
    state.scale = nextS;
    state.tx = midX - touchState.pinchWx * nextS;
    state.ty = midY - touchState.pinchWy * nextS;
    applyMapTransform(false);
    return;
  }

  if (e.touches.length === 1) {
    // 1 finger -> STRICT PAN ONLY (never alters state.scale)
    if (touchState.mode !== "pan") {
      beginTouchPan(e.touches[0], { preserveMoved: true });
      return;
    }
    const p = touchLocal(e.touches[0]);
    const dx = p.x - touchState.startX;
    const dy = p.y - touchState.startY;
    if (!touchState.moved && Math.hypot(dx, dy) > 8) {
      touchState.moved = true;
      touchState.tappedPinNo = null;
    }
    if (touchState.moved) {
      const now = performance.now();
      const dt = Math.max(1, now - touchState.lastT);
      touchState.vx = touchState.vx * 0.45 + ((p.x - touchState.lastX) / dt) * 0.55;
      touchState.vy = touchState.vy * 0.45 + ((p.y - touchState.lastY) / dt) * 0.55;
      touchState.lastX = p.x;
      touchState.lastY = p.y;
      touchState.lastT = now;

      state.tx = touchState.origTx + dx;
      state.ty = touchState.origTy + dy;
      applyMapTransform(false);
    }
  }
}, { passive: false });

function handleTouchEndOrCancel(e) {
  if (touchState.mode === "none") return;
  lastTouchEndMs = performance.now();

  if (e.touches.length >= 2) {
    beginTouchPinch(e.touches[0], e.touches[1]);
    return;
  }
  if (e.touches.length === 1) {
    // Smoothly continue panning with the remaining finger — zero jump
    beginTouchPan(e.touches[0], { preserveMoved: true });
    return;
  }

  // All fingers lifted (e.touches.length === 0)
  const wasMode = touchState.mode;
  const hadMoved = touchState.moved;
  const hadPinched = touchState.everPinched;
  const pinNo = touchState.tappedPinNo;
  const vx = touchState.vx;
  const vy = touchState.vy;
  const dtSinceMove = performance.now() - touchState.lastT;

  touchState.mode = "none";
  touchState.tappedPinNo = null;
  touchState.moved = false;
  touchState.everPinched = false;

  if (!hadMoved && !hadPinched && pinNo) {
    handlePinSelect(pinNo);
  } else if (hadMoved && wasMode === "pan" && dtSinceMove < 85) {
    startInertiaGlide(vx, vy);
  }
}

mapViewport.addEventListener("touchend", handleTouchEndOrCancel, { passive: false });
mapViewport.addEventListener("touchcancel", handleTouchEndOrCancel, { passive: false });

// ---- Desktop Mouse Pan + Wheel Zoom (strictly ignored right after touch) ----
const mouseDrag = { active: false, moved: false, startX: 0, startY: 0, origTx: 0, origTy: 0, suppressClick: false };

mapViewport.addEventListener("mousedown", (e) => {
  if (performance.now() - lastTouchEndMs < 500) return;
  if (e.button !== 0 || e.target.closest("button")) return;
  stopMapAnimation();
  const rect = mapViewport.getBoundingClientRect();
  mouseDrag.active = true;
  mouseDrag.moved = false;
  mouseDrag.startX = e.clientX - rect.left;
  mouseDrag.startY = e.clientY - rect.top;
  mouseDrag.origTx = state.tx;
  mouseDrag.origTy = state.ty;
});

window.addEventListener("mousemove", (e) => {
  if (!mouseDrag.active) return;
  const rect = mapViewport.getBoundingClientRect();
  const dx = (e.clientX - rect.left) - mouseDrag.startX;
  const dy = (e.clientY - rect.top) - mouseDrag.startY;
  if (!mouseDrag.moved && Math.hypot(dx, dy) > 5) mouseDrag.moved = true;
  if (mouseDrag.moved) {
    state.tx = mouseDrag.origTx + dx;
    state.ty = mouseDrag.origTy + dy;
    applyMapTransform(false);
  }
});

window.addEventListener("mouseup", () => {
  if (!mouseDrag.active) return;
  if (mouseDrag.moved) {
    mouseDrag.suppressClick = true;
    setTimeout(() => { mouseDrag.suppressClick = false; }, 120);
  }
  mouseDrag.active = false;
});

mapViewport.addEventListener("click", (e) => {
  if (e.target.closest("button")) return;
  if (performance.now() - lastTouchEndMs < 500 || mouseDrag.suppressClick) {
    e.stopPropagation();
    e.preventDefault();
  }
}, true);

mapViewport.addEventListener("wheel", (e) => {
  e.preventDefault();
  const rect = mapViewport.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;
  const factor = e.deltaY < 0 ? 1.18 : 0.85;
  zoomAroundPoint(px, py, factor, false);
}, { passive: false });

function renderMapLabels() {
  const labels = state.region === "seoul" ? SEOUL_MAP_LABELS : METRO_MAP_LABELS;
  const container = document.getElementById("map-labels");
  container.innerHTML = labels.map((lb) => `<div class="map-label ${lb.river ? "river" : ""}">${esc(lb.text)}</div>`).join("");
  const els = container.children;
  mapLabelNodes = labels.map((lb, idx) => {
    const pt = latLngToMapPx(lb.lat, lb.lng);
    return { el: els[idx], wx: pt.x, wy: pt.y };
  });
}

// ---- Filtering & Sorting ----
function getAllListings() {
  return state.data?.listings || [];
}

function getBudgetListings() {
  return getAllListings().filter((l) => {
    if (state.maxBudget > 0 && l.price > state.maxBudget) return false;
    if (state.noLowFloor && l.floor_type === "저층") return false;
    return true;
  });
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

// Spatial decluttering so compact map never becomes an overlapping mess of pills
function selectMapPins(items) {
  const withCoords = items.filter((l) => l.lat != null && l.lng != null);
  const scoped = state.district ? withCoords.filter((l) => l.district === state.district) : withCoords;
  const minDistPx = state.district ? 32 : 54;
  const maxPins = state.district ? 28 : 18;
  const chosen = [];
  const prioritized = [...scoped].sort((a, b) => {
    if (a.complex_no === state.focusedNo) return -1;
    if (b.complex_no === state.focusedNo) return 1;
    const pa = a.kind === "new_low" ? 0 : a.kind === "floor_add" ? 1 : a.watched ? 2 : 3;
    const pb = b.kind === "new_low" ? 0 : b.kind === "floor_add" ? 1 : b.watched ? 2 : 3;
    return pa - pb || a.rank - b.rank;
  });
  for (const item of prioritized) {
    const pt = latLngToMapPx(item.lat, item.lng);
    const tooClose = chosen.some((c) => {
      const cpt = latLngToMapPx(c.lat, c.lng);
      return Math.hypot(pt.x - cpt.x, pt.y - cpt.y) < minDistPx;
    });
    if (!tooClose || item.complex_no === state.focusedNo) {
      chosen.push(item);
      if (chosen.length >= maxPins) break;
    }
  }
  return chosen;
}

function renderMapPinsAndMini() {
  const all = getBudgetListings();
  const distCount = state.district ? all.filter((l) => l.district === state.district).length : all.length;
  const scopeLabel = state.region === "seoul" ? "서울 8구" : state.region === "gyeonggi" ? "경기 시총100" : "수도권 전체";
  document.getElementById("map-badge-text").textContent = state.district
    ? `${fmtShortDistrict(state.district)} · ${distCount}단지`
    : `${scopeLabel} · ${distCount}단지`;
  document.getElementById("map-reset-dist").classList.toggle("hidden", !state.district);

  if (!state.focusedNo || !all.some((l) => l.complex_no === state.focusedNo)) {
    state.focusedNo = (state.district ? all.find((l) => l.district === state.district) : all[0])?.complex_no || null;
  }

  const pins = selectMapPins(all);
  const pinsEl = document.getElementById("map-pins");
  pinsEl.innerHTML = pins.map((l) => {
    const active = l.complex_no === state.focusedNo;
    const kindCls = l.kind === "floor_add" ? "kind-add" : l.kind === "new_low" ? "" : "kind-normal";
    const dotColor = active ? "#FFFFFF" : l.kind === "floor_add" ? "#059669" : l.kind === "new_low" ? "#2563EB" : "#64748B";
    return `<div class="map-pin ${active ? "is-active" : ""}" data-pin="${esc(l.complex_no)}">
      ${active ? `<span class="pin-pulse"></span>` : ""}
      <div class="pin-bubble ${kindCls} num">
        <span class="pin-dot" style="background:${dotColor};"></span>
        <span>${esc(fmtShortName(l.name))}</span>
        <span class="pin-price">${esc(fmtEok(l.price))}</span>
      </div>
      <div class="pin-tail ${kindCls}"></div>
    </div>`;
  }).join("");

  const pinChildren = pinsEl.children;
  mapPinNodes = pins.map((l, idx) => {
    const pt = latLngToMapPx(l.lat, l.lng);
    return { el: pinChildren[idx], wx: pt.x, wy: pt.y };
  });

  pinsEl.querySelectorAll("[data-pin]").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (performance.now() - lastTouchEndMs < 500 || mouseDrag.suppressClick) return;
      e.stopPropagation();
      handlePinSelect(el.dataset.pin);
    });
  });

  renderMapFrame(state.scale || computeFitTransform(1.15).s, state.tx, state.ty);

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
  mini.innerHTML = `<div style="min-width:0;flex:1;">
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
      <span class="truncate" style="font-size:13px;font-weight:800;color:#0F172A;">${esc(foc.name)}</span>
      <span style="font-size:12px;color:#64748B;">${esc(foc.dong || foc.district)}</span>
      ${floorBadgeHTML(foc)}
    </div>
    <div class="num" style="display:flex;align-items:center;gap:6px;font-size:12px;margin-top:2px;">
      <span style="font-weight:800;color:#2563EB;">${esc(fmtEok(foc.price))}</span>
      <span style="font-weight:700;color:#2563EB;">${esc(diffText)}</span>
      <span style="color:#64748B;">${esc(gText)}</span>
    </div>
  </div>
  <span class="mini-bar-cta">상세 ›</span>`;
  mini.onclick = () => openSheet(foc.complex_no);
}

function flyToDistrict(distName) {
  if (!distName) {
    resetMapView(true);
    return;
  }
  if (state.region === "seoul" && DISTRICT_CENTERS[distName]) {
    const dc = DISTRICT_CENTERS[distName];
    flyToLatLng(dc.lat, dc.lng, dc.zoom);
    return;
  }
  const pts = getBudgetListings().filter((l) => l.district === distName && l.lat != null && l.lng != null);
  if (pts.length) {
    const avgLat = pts.reduce((a, b) => a + b.lat, 0) / pts.length;
    const avgLng = pts.reduce((a, b) => a + b.lng, 0) / pts.length;
    flyToLatLng(avgLat, avgLng, state.region === "seoul" ? 1.9 : 2.6);
  } else {
    resetMapView(true);
  }
}

function renderDistrictStrip() {
  const all = getBudgetListings();
  let distPills;
  if (state.region === "seoul") {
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
  const el = document.getElementById("district-strip");
  el.innerHTML = pills.map((p) => {
    const active = state.district === p.name;
    return `<button data-dist="${esc(p.name || "")}" class="dist-pill num ${active ? "active" : ""}">
      <span>${esc(p.label)}</span><span class="cnt">${p.count}</span>
    </button>`;
  }).join("");

  el.querySelectorAll("button").forEach((b) => {
    b.addEventListener("click", () => {
      const d = b.dataset.dist || null;
      state.district = state.district === d ? null : d;
      state.visibleLimit = 24;
      renderAll();
      flyToDistrict(state.district);
    });
  });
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

function renderTop3() {
  const spots = state.data?.spotlight || [];
  const byNo = new Map(getAllListings().map((l) => [l.complex_no, l]));
  const items = spots.map((s) => ({ badge: s.badge, item: byNo.get(s.complex_no) })).filter((x) => x.item);
  const wrap = document.getElementById("top3-carousel");
  if (!items.length) {
    wrap.innerHTML = `<div class="card-soft empty-box" style="width:100%;">초기 데이터 수집 완료 후 오늘의 주목 급매 TOP 3가 표시됩니다.</div>`;
    return;
  }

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

  wrap.querySelectorAll("[data-top]").forEach((el) => {
    el.addEventListener("click", () => {
      const no = el.dataset.top;
      const item = byNo.get(no);
      if (!item) return;
      state.focusedNo = no;
      state.district = null;
      renderAll();
      if (item.lat != null && item.lng != null) flyToLatLng(item.lat, item.lng, 2.1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  wrap.onscroll = () => {
    const idx = Math.min(2, Math.round(wrap.scrollLeft / 298));
    document.querySelectorAll("#top3-dots .top3-dot").forEach((d, i) => d.classList.toggle("active", i === idx));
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
      <span class="gap-text num ${g == null ? "gap-flat" : g < 0 ? "gap-down" : "gap-up"}">
        ${l.last_deal ? `실거래(${fmtEok(l.last_deal.price)}) 대비 ${g < 0 ? "▼" : "▲"}${Math.abs(g).toFixed(1)}%` : "최근 실거래 기록 없음"}
      </span>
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
      const no = btn.dataset.focusMap;
      const item = getAllListings().find((x) => x.complex_no === no);
      if (!item) return;
      if (state.tab !== "home") switchTab("home");
      state.focusedNo = no;
      renderMapPinsAndMini();
      flyToLatLng(item.lat, item.lng, 2.1);
      window.scrollTo({ top: 0, behavior: "smooth" });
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
  const diff = l.price - (l.prev_price ?? l.price);
  const g = l.gap_pct;
  const maxC = Math.max(...(l.book || []).map((b) => b.count), 1);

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

    <div class="card-soft" style="padding:12px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
        <span style="font-size:12px;font-weight:800;color:#0F172A;">최저호가 · 실거래 트랜드</span>
        <div id="sheet-range-tabs" class="range-tabs">
          ${["1M", "3M", "6M", "13M"].map((r) => `<button data-range="${r}" class="range-btn ${state.sheetRange === r ? "active" : ""}">${r === "1M" ? "1개월" : r === "3M" ? "3개월" : r === "6M" ? "6개월" : "13개월"}</button>`).join("")}
        </div>
      </div>
      <div class="peak-strip num">
        <span style="color:#475569;font-weight:700;">보유 ${l.history_months || 13}개월</span>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="color:#2563EB;font-weight:800;">고점(${esc(fmtEok(l.peak_price))}) 대비 ${l.from_peak_pct <= 0 ? "▼" : "▲"}${Math.abs(l.from_peak_pct || 0).toFixed(1)}%</span>
          <span style="color:#E11D48;font-weight:800;">저점(${esc(fmtEok(l.trough_price))}) 대비 ▲${Math.abs(l.from_trough_pct || 0).toFixed(1)}%</span>
        </div>
      </div>
      <div id="sheet-stock-chart"></div>
      <div id="sheet-layer-toggles" class="layer-row">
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

  renderSheetStockChart(l);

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
function renderScopeControls() {
  const regLabel = state.region === "seoul" ? "서울" : state.region === "gyeonggi" ? "경기" : "수도권";
  document.getElementById("brand-title").textContent = `${regLabel} ${state.area}㎡ 급매`;
  document.getElementById("dist-stats-title").textContent =
    state.region === "seoul" ? `서울 8구 ${state.area}㎡ 최저가 요약`
      : state.region === "gyeonggi" ? `경기도 주요 시·구 ${state.area}㎡ 최저가 요약`
      : `수도권 주요 지역 ${state.area}㎡ 최저가 요약`;

  const rc = state.data?.region_counts;
  if (rc) {
    const sCnt = rc.seoul?.[state.area] ?? "";
    const gCnt = rc.gyeonggi?.[state.area] ?? "";
    document.getElementById("cnt-seoul").textContent = sCnt !== "" ? sCnt : "";
    document.getElementById("cnt-gyeonggi").textContent = gCnt !== "" ? gCnt : "";
  }
  document.querySelectorAll("[data-region]").forEach((b) => b.classList.toggle("active", b.dataset.region === state.region));
  document.querySelectorAll("[data-area]").forEach((b) => b.classList.toggle("active", b.dataset.area === state.area));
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

function renderAll() {
  renderStatus();
  renderDistrictStrip();
  renderTop3();
  renderFeed();
  renderWatchTab();
  renderIndexTab();
  renderMapPinsAndMini();
  if (state.sheetNo) openSheet(state.sheetNo);
}

// ---- API Calls & SSE ----
async function loadDashboard(resetMap = false) {
  try {
    const qs = new URLSearchParams({ region: state.region, area: state.area }).toString();
    const r = await fetch(`/api/mobile/dashboard?${qs}`, { headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    state.data = await r.json();
    state.loading = false;
    syncMapBasemap();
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
  es.addEventListener("sweep", () => {
    loadDashboard();
  });
}

// ---- Tab & UI Controls ----
function switchTab(tabName) {
  if (tabName === "mapbig") {
    state.tab = "home";
    state.mapExpanded = !state.mapExpanded;
    updateMapHeight();
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else {
    state.tab = tabName;
    if (tabName === "report") window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.getElementById("view-home").classList.toggle("hidden", state.tab !== "home");
  document.getElementById("view-watch").classList.toggle("hidden", state.tab !== "watch");
  document.getElementById("view-index").classList.toggle("hidden", state.tab !== "index");
  document.getElementById("view-report").classList.toggle("hidden", state.tab !== "report");
  document.querySelector(".scope-row")?.classList.toggle("hidden", state.tab === "report");

  document.querySelectorAll(".nav-btn").forEach((b) => {
    const active = b.dataset.tab === state.tab || (b.dataset.tab === "mapbig" && state.tab === "home" && state.mapExpanded);
    b.classList.toggle("active", active);
  });
  if (state.tab === "home") requestAnimationFrame(() => applyMapTransform(false));
  if (state.tab === "report") {
    mountReportTab(document.getElementById("view-report"), { onOpenComplex: openSheet });
  }
}

function updateMapHeight() {
  mapViewport.classList.toggle("expanded", state.mapExpanded);
  document.getElementById("btn-map-expand").textContent = state.mapExpanded ? "⤡" : "⤢";
  setTimeout(() => {
    flyToDistrict(state.district);
  }, 290);
}

// Event Listeners
document.querySelectorAll("[data-region]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const reg = btn.dataset.region;
    if (state.region === reg) return;
    state.region = reg;
    state.district = null;
    state.focusedNo = null;
    state.visibleLimit = 24;
    renderScopeControls();
    syncMapBasemap();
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

document.getElementById("budget-select").addEventListener("change", (e) => {
  state.maxBudget = Number(e.target.value);
  state.visibleLimit = 24;
  renderAll();
});
document.getElementById("btn-sweep").addEventListener("click", triggerSweep);
document.getElementById("btn-map-expand").addEventListener("click", () => {
  state.mapExpanded = !state.mapExpanded;
  updateMapHeight();
});
document.getElementById("btn-zoom-in").addEventListener("click", () => zoomAroundCenter(1.38));
document.getElementById("btn-zoom-out").addEventListener("click", () => zoomAroundCenter(0.72));
document.getElementById("btn-zoom-reset").addEventListener("click", () => {
  state.district = null;
  renderAll();
  resetMapView(true);
});
document.getElementById("map-reset-dist").addEventListener("click", () => {
  state.district = null;
  renderAll();
  resetMapView(true);
});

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
  bNav.style.maxWidth = "430px";
  sPanel.style.maxWidth = "430px";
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

window.addEventListener("resize", () => {
  const vw = mapViewport.clientWidth || 396;
  if (Math.abs(vw - lastViewportW) > 4) resetMapView(false);
});

// Boot
syncMapBasemap();
resetMapView(false);
loadDashboard(true);
connectSSE();
