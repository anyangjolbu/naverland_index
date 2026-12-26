// 3D 임장 멀티플레이 (1단계 + 2단계 가):
// - 초대 링크 방 입장, 근접(AOI) 동기화, 묶음(0.1s) 수신 및 부드러운 보간, 자동 재연결
// - 운전 중인 친구의 실제 차종·도장·바퀴 회전·언덕 기울기를 기존 Garage로 추가 텍스처 0개로 렌더링
// - 서버 권위 옆자리 "같이 타기", 안전 하차, 초대 입장 시 2~3m 비켜 서기
// 멀티플레이를 켜지 않으면 소켓·타이머를 전혀 만들지 않아 싱글플레이와 완전히 똑같이 동작한다.
import { Color } from "./vendor/three.js?v=188c";
import { SHAPE } from "./tour-drive.js?v=20261227inside3";
import { dressed } from "./tour-look.js?v=20261227inside3";
import { tier } from "./tour-tier.js?v=20261227inside3";
import { HOME } from "./tour-tiles.js?v=20261227inside3";
import { brush } from "./tour-walk.js?v=20261227inside3";
import { RIDES } from "./tour-wheel.js?v=20261227inside3";

const ROOM_RE = /^[A-Za-z0-9_-]{8,32}$/;
const NAME_KEY = "tour-mp-name";
const RELOAD_KEY = "tour-mp-reloaded";
const LOOK_KEY = "tour-mp-look";
const SEND_FAST = 0.1; // 이동·동작 중 10Hz
const SEND_IDLE = 1.0; // 정지 시 1Hz 하트비트
const BEAT = 0.12; // 보내는 간격. 가장 늦은 소식보다 이만큼 뒤를 그리면 늘 앞뒤 두 소식 사이에 있다(초)
const SWAY = 0.35; // 소식이 늦고 빠른 차이를 이만큼까지만 기다려 준다(초)
const EXTRAP_MAX = 0.15; // 최대 외삽 시간(초)
const SNAP_DIST = 25; // 이보다 멀리 튀면 보간 대신 즉시 이동(m)
const STALE_CLEAR = 2.0; // 연결 끊김 뒤 유령 아바타 정리 유예(초)
const SILENT = 45; // 서버는 20초마다 말을 건다. 이만큼 조용하면 와이파이가 바뀌어 죽은 줄로 보고 다시 잇는다(초)
const BIKE = 7;
const BUS = 6;
const HERO_LAYER = 7; // tour-inside.js의 HERO 층과 같은 번호
const GRAB_PEER = 2.8; // 친구 차 옆에서 "같이 타기"가 뜨는 거리(m)
const GRAB_PARK = 2.0; // 방 공유 주차 차량 옆에서 "타기"가 뜨는 거리(m)
const PARK_FAR = 260; // 이보다 먼 공유 주차 차량은 그리지 않아 메모리·부하를 아낀다(m)
const CHAT_MAX_LEN = 60;
const CHAT_HISTORY_MAX = 50; // 입장 후 받은 글 최대 50개 보관
const CHAT_FEED_MAX = 4; // 화면 겹침 최근 글 4줄
const CHAT_FADE_MS = 8000; // 8초 뒤 흐려짐
const CHAT_BUBBLE_MS = 5000; // 이름표 위 말풍선 5초 유지
const PEER_LANE = { loose: true, link: null };
const PROTOCOL = 3; // server/multiplayer.py의 PROTOCOL과 같은 수. 열려 있던 쪽이 새 서버의 말을 잘못 알아들을 때만 둘 다 올린다

// 기기 단계별 동시 렌더링 상한(0: 최저, 1: 카카오톡 인앱, 2: 모바일 브라우저, 3: PC)
const PEER_CAP = [4, 6, 10, 16];
const PRESETS = [
  ["casual", 0.11],
  ["student", 0.37],
  ["summer", 0.61],
  ["runner", 0.83],
];
const ACCENTS = [
  "#FF4D6D", "#3B82F6", "#10B981", "#F59E0B",
  "#A855F7", "#06B6D4", "#F97316", "#EC4899",
];
const ACT_LABEL = {
  drive: "운전 중",
  ride: "동승",
  board: "퀵보드",
  drone: "드론",
  home: "집 구경",
};
const SADDLE = { hip: [0, 0.87, -0.14], feet: [0.195, 0.37, 0.24], hands: [0.32, 1.02, 0.26] };

const mix = (a, b, t) => a + (b - a) * t;
const hold = (v, a, b) => Math.min(b, Math.max(a, v));
const drift = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const gap = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const safe = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const metres = (long) => (long < 1000 ? `${Math.round(long)}m` : `${(long / 1000).toFixed(1)}km`);

const readStore = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const writeStore = (key, val) => { try { if (val == null) localStorage.removeItem(key); else localStorage.setItem(key, String(val)); } catch { /* noop */ } };

export function parseInvite(search = location.search) {
  const q = new URLSearchParams(search), room = q.get("room") || "";
  if (!ROOM_RE.test(room)) return null;
  const tile = q.get("t") || "", x = Number(q.get("x")), y = Number(q.get("y"));
  const validTile = /^-?\d{1,2}_-?\d{1,2}$/.test(tile) ? tile : null;
  const h = q.has("h") ? Number(q.get("h")) : NaN, high = Number.isFinite(h) && Math.abs(h) <= 1000 ? [h] : []; // 발의 높이. 예전 링크에는 없다
  const validAt = validTile && Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) <= 1000 && Math.abs(y) <= 1000 ? [x, y, ...high] : null;
  return { room, tile: validTile, at: validAt };
}

function cleanName(raw, fallback) {
  const s = String(raw || "").replace(/[\x00-\x1f\x7f<>'"&]/g, "").replace(/\s+/g, " ").trim().slice(0, 14);
  return s || fallback;
}

const HELD_PARTS = new Set(["m.case", "m.tote", "m.purse", "m.sacks", "m.cane", "m.phone", "m.cup"]);

// 4종의 기본 의상 키를 순환 배정해 People.lump(키당 최대 6명) 한도에 걸리지 않게 한다
function makeLook(slot, lookIdx) {
  const [kind, seed] = PRESETS[slot & 3];
  const base = dressed(kind, seed);
  const parts = base.parts.filter((p) => !HELD_PARTS.has(p));
  const hues = new Float32Array(base.hues);
  const c = new Color(ACCENTS[lookIdx % ACCENTS.length]);
  hues[0] = c.r;
  hues[1] = c.g;
  hues[2] = c.b;
  return { ...base, parts, key: parts.join(" "), hold: "", hues };
}

function makeCid() {
  const bytes = new Uint8Array(12);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  return [...bytes].map((b) => chars[b & 63]).join("");
}

function hashAngle(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return ((h >>> 0) % 360) * (Math.PI / 180);
}

// 오토바이 탑승 자세 계산 (tour-wheel.js와 같은 뼈대 기준)
function bikePose(nose, lean, speed, back = 0) {
  const cn = Math.cos(nose), sn = Math.sin(nose), cl = Math.cos(lean), sl = Math.sin(lean);
  const put = ([x, y, z]) => { const h = y * cn + z * sn, along = z * cn - y * sn; return [x * cl - h * sl, x * sl + h * cl, along]; };
  const [fx, fy, fz] = SADDLE.feet, [hx, hy, hz] = SADDLE.hands;
  const hip = put([SADDLE.hip[0], SADDLE.hip[1] + (back ? 0.04 : 0), SADDLE.hip[2] - back]);
  const foot = (s) => { const [x, y, z] = put([s * fx, fy, fz - back * 0.85]); return { x, y, z, yaw: s * 0.12, pitch: 0, toe: 0 }; };
  const sit = { k: 1, hip, feet: [foot(1), foot(-1)], tilt: [-nose + 0.14 + 0.08 * Math.min(1, speed / 12), lean] };
  const hands = back ? null : [1, -1].map((s) => ({ at: put([s * hx, hy, hz]), want: 1, pole: [0.9, -0.8, -0.3] }));
  return { sit, hands };
}

export class Multi {
  constructor(tour, initialRoom = null) {
    this.tour = tour;
    this.room = initialRoom && ROOM_RE.test(initialRoom) ? initialRoom : null;
    this.cid = makeCid();
    this.status = "off"; // off | connecting | on | reconnecting
    this.ws = null;
    this.selfId = null;
    this.roomCount = 0;
    this.peers = new Map();
    this.parked = new Map(); // 방 공유 주차 차량 id -> { id, gx, gy, x, y, h, face, kind, luck, nose, tilt, carProxy }
    this.rendered = [];
    this.indoorRows = [];
    this.outdoorRows = [];
    this.carList = [];
    this.slotSeq = 0;
    this.lastSend = 0;
    this.lastSentKey = "";
    this.ackSeq = 0;
    this.lastAcked = 0;
    this.retryTimer = 0;
    this.retryStep = 0;
    this.dropAt = 0;
    this.heardAt = 0;
    this.disposed = false;
    // 판 번호 불일치 시 방 링크를 지킨 채 새로 고침 (운전 중에는 내린 뒤에 실행)
    this.staleVersion = false;
    this.reloading = false;
    this.reloadTimer = 0;
    this.reload = (url) => location.replace(url);
    // 동승(같이 타기) 및 공유 주차 차량 탑승 상태
    this.nearRide = null;
    this.nearPark = null;
    this.dropped = null; // 방금 내린 차 { car, at }. 서버가 방에 세웠다고 알릴 때까지 그대로 둔다
    this.riding = null; // { driverId, name, carKind, carLuck, turned, prevFace }
    this.passenger = null; // 내가 운전 중일 때 옆자리에 탄 친구 { id, name }
    this.boardWait = 0;
    this.spawnOffset = 0;
    // 방 채팅 상태 (서버 미저장, 입장 후 최근 50개만 메모리에 보관)
    this.chatLog = []; // { id, name, text, n, at, self }
    this.bubbles = new Map(); // peerId -> { text, until }
    this.muted = new Set(); // 글을 숨긴 친구의 who (내 화면에서만). id는 다시 연결할 때마다 바뀌어 쓰지 않는다
    this.chatSpeakers = new Map(); // who -> name (멀리 있는 화자도 목록에서 숨기기 가능)
    this.chatSent = ""; // 서버가 너무 빠르다고 돌려보내면 입력칸에 되살릴 글
    this.chatOpen = false;
    this.chatReady = false;
    this.lockedW = 0;
    this.lockedH = 0;
    this.chatTickAt = 0;
    this.chatBtn = null;
    this.chatFeed = null;
    this.chatBack = null;
    this.chatBox = null;
    this.chatList = null;
    this.chatInput = null;

    const savedName = readStore(NAME_KEY);
    this.name = cleanName(savedName, `임장러${Math.floor(10 + Math.random() * 90)}`);
    const savedLook = Number(readStore(LOOK_KEY));
    this.look = Number.isInteger(savedLook) && savedLook >= 0 && savedLook <= 15 ? savedLook : Math.floor(Math.random() * 16);
    writeStore(NAME_KEY, this.name);
    writeStore(LOOK_KEY, this.look);

    this.stop = new AbortController();
    const { signal } = this.stop;
    tour.root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mp]");
      if (!btn || !tour.root.contains(btn)) return;
      this.onAction(btn.dataset.mp, btn);
    }, { signal });
    tour.root.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.classList?.contains("tour-mp-input")) { e.preventDefault(); this.onAction("save"); }
    }, { signal });
    window.addEventListener("online", () => { if (this.room && this.status === "reconnecting") this.connect(true); }, { signal });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && this.room && this.status === "reconnecting") this.connect(true);
    }, { signal });

    this.syncBadge();
  }

  get active() { return this.status !== "off" || this.peers.size > 0 || this.parked.size > 0; }

  get cap() { return PEER_CAP[tier.level] ?? 6; }

  get inside() { return !!this.riding && this.riding.carKind !== BIKE; }

  get icon() {
    if (this.riding) return "door";
    if (this.nearRide) return this.nearRide.car === BIKE ? "bike" : "car";
    if (this.nearPark) return this.nearPark.kind === BIKE ? "bike" : "car";
    return "car";
  }

  start() {
    if (this.room) this.connect(false);
  }

  // 초대 링크로 입장했을 때 초대한 사람과 겹치지 않게 2~3m 옆의 설 수 있는 자리로 비켜 세운다
  offsetSpawn() {
    const { tour } = this, { me, footing, ground } = tour;
    if (!me || !footing) return;
    const bx = me.x, by = me.y, bh = me.h, baseAng = hashAngle(this.cid);
    const ok = (cx, cy, allowRoad) => {
      if (footing.beyond(cx, cy) || footing.blocked(cx, cy, 0.55)) return false;
      const kind = ground.kindAt(cx, cy);
      if (kind === 3 || (!allowRoad && kind === 0)) return false;
      const f = footing.floor(cx, cy, bh + 0.3);
      if (f.place === "high" || f.h < -8 || Math.abs(f.h - bh) > 1.2) return false;
      return footing.clear(bx, by, bh + 0.9, cx, cy, f.h + 0.9) === 1;
    };
    for (const allowRoad of [false, true]) {
      for (const r of [2.5, 3.0, 2.2]) {
        for (let k = 0; k < 8; k++) {
          const ang = baseAng + (k * Math.PI) / 4;
          const cx = bx + Math.sin(ang) * r, cy = by + Math.cos(ang) * r;
          if (!ok(cx, cy, allowRoad)) continue;
          tour.stand(cx, cy, Math.atan2(bx - cx, by - cy), bh);
          this.spawnOffset = Math.hypot(me.x - bx, me.y - by);
          return;
        }
      }
    }
  }

  // ── 좌표 변환 (서울 전역 0_0 기준 ↔ 로컬 씬) ──────────────

  toGlobal(x, y) {
    const { tour } = this;
    if (tour.stream) return tour.stream.home(x, y);
    return tour.tiles.shift(tour.tile, HOME, x, y);
  }

  toLocal(gx, gy) {
    const { tour } = this;
    if (tour.stream) return [gx - tour.stream.origin[0], gy - tour.stream.origin[1]];
    return tour.tiles.shift(HOME, tour.tile, gx, gy);
  }

  // ── 초대 링크 & 시트 UI ───────────────────────────────────

  inviteUrl() {
    if (!this.room) return "";
    const u = new URL(location.href);
    u.search = "";
    u.searchParams.set("room", this.room);
    if (this.tour.me) {
      const [gx, gy] = this.toGlobal(this.tour.me.x, this.tour.me.y);
      const ti = Math.round(gx / 800), tj = Math.round(gy / 800), tile = `${ti}_${tj}`;
      if (this.tour.tiles.has(tile)) {
        u.searchParams.set("t", tile);
        u.searchParams.set("x", String(Math.round(gx - ti * 800)));
        u.searchParams.set("y", String(Math.round(gy - tj * 800)));
        u.searchParams.set("h", this.tour.me.h.toFixed(1));
      }
    }
    return u.toString();
  }

  // 판 번호가 달라 새로 고칠 때 현재 방 링크와 자리, 기존 옵션(?tier 등)을 함께 지킨다
  reloadUrl() {
    const u = new URL(location.href);
    if (this.room) u.searchParams.set("room", this.room);
    if (this.tour.me) {
      const [gx, gy] = this.toGlobal(this.tour.me.x, this.tour.me.y);
      const ti = Math.round(gx / 800), tj = Math.round(gy / 800), tile = `${ti}_${tj}`;
      if (this.tour.tiles.has(tile)) {
        u.searchParams.set("t", tile);
        u.searchParams.set("x", String(Math.round(gx - ti * 800)));
        u.searchParams.set("y", String(Math.round(gy - tj * 800)));
        u.searchParams.set("h", this.tour.me.h.toFixed(1));
      }
    }
    return u.toString();
  }

  noteStaleVersion(ver) {
    if (this.reloading || this.staleVersion) return;
    try { // 같은 판 때문에 두 번 새로 고치지 않는다. 옛 쪽이 저장된 채 다시 열리면 끝없이 되풀이된다
      if (sessionStorage.getItem(RELOAD_KEY) === String(ver)) return;
      sessionStorage.setItem(RELOAD_KEY, String(ver));
    } catch { return; }
    this.staleVersion = true;
    if (this.tour.wheel?.car || this.riding) {
      this.tour.hud.say("새 버전이 나왔어요 · 차에서 내리면 새로 고쳐요", 4200);
      return;
    }
    this.startVersionReload();
  }

  startVersionReload() {
    if (this.reloading || this.disposed) return;
    this.reloading = true;
    this.tour.hud.say("새 버전이 나왔어요", 3000);
    const target = this.reloadUrl();
    clearTimeout(this.reloadTimer);
    this.reloadTimer = setTimeout(() => { if (!this.disposed) this.reload(target); }, 1100);
  }

  open() {
    this.tour.hud.sheet(this.sheetHtml(), "multi");
    this.fillPeerList();
  }

  refreshSheet() {
    if (this.tour.hud.sheetName !== "multi") return;
    const focused = document.activeElement?.classList.contains("tour-mp-input");
    if (focused) return;
    this.tour.hud.sheet(this.sheetHtml(), "multi");
    this.fillPeerList();
  }

  sheetHtml() {
    const { status, room, roomCount, name, peers } = this;
    const stateText = { off: "혼자 걷는 중", connecting: "방에 연결 중…", on: "연결됨", reconnecting: "다시 연결 중 (혼자 계속 걷기)" }[status];
    const url = room ? this.inviteUrl() : "";
    const shownCount = Math.min(this.cap, peers.size);

    return `<header><h2>함께 임장</h2><button data-do="shut" aria-label="닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
    <div class="tour-scroll tour-mp-body">
      <div class="tour-mp-status ${status}"><i></i><b>${safe(stateText)}</b>${room ? `<span class="num">방 ${Math.max(1, roomCount)}명 · 근처 ${peers.size}명</span>` : ""}</div>
      <label class="tour-mp-field">
        <span>내 이름</span>
        <div class="tour-mp-row">
          <input class="tour-mp-input" type="text" maxlength="14" value="${safe(name)}" placeholder="이름 입력 (최대 14자)" autocomplete="off" />
          <button type="button" class="tour-mp-btn" data-mp="save">적용</button>
        </div>
      </label>
      ${room ? `
        <div class="tour-mp-card">
          <p class="tour-mp-hint">초대 링크를 받은 친구만 이 방에 들어올 수 있어요. 가까이(320m) 있는 친구와 차가 보이며, 친구 차 옆에서 같이 탈 수 있어요.</p>
          <div class="tour-mp-url">${safe(url)}</div>
          <div class="tour-mp-actions">
            <button type="button" class="tour-mp-btn pri" data-mp="copy">초대 링크 복사</button>
            ${status === "reconnecting" ? `<button type="button" class="tour-mp-btn" data-mp="retry">지금 재연결</button>` : ""}
            <button type="button" class="tour-mp-btn out" data-mp="leave">방 나가기</button>
          </div>
        </div>
        <h3>함께 있는 친구 (${shownCount} / 최대 표시 ${this.cap}명)</h3>
        <div class="tour-mp-peers"></div>
      ` : `
        <div class="tour-mp-card">
          <p class="tour-mp-hint">초대 링크를 만들어 친구에게 보내면 같은 서울 지도에서 서로의 위치와 차를 보고 함께 탈 수 있어요.</p>
          <button type="button" class="tour-mp-btn pri wide" data-mp="create">초대 링크 만들기</button>
        </div>
      `}
    </div>`;
  }

  // 친구 목록과 "이 친구 글 숨기기" 단추를 textContent로만 안전하게 채운다
  fillPeerList() {
    const host = this.tour.root.querySelector(".tour-mp-peers");
    if (!host) return;
    host.replaceChildren();
    const me = this.tour.me;
    const rows = [...this.peers.values()]
      .map((p) => ({ id: p.who || p.id, name: p.name, color: p.color, p, d: me ? Math.hypot(p.x - me.x, p.y - me.y) : 0 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, this.cap);
    const seen = new Set(rows.map((r) => r.id));
    for (const [id, name] of this.chatSpeakers) {
      if (seen.has(id)) continue;
      rows.push({ id, name, color: "#94A3B8", p: null, d: null });
    }
    if (!rows.length) {
      const p = document.createElement("p");
      p.className = "tour-mp-empty";
      p.textContent = "아직 320m 안에 있는 친구가 없어요. 링크를 공유해 불러 보세요.";
      host.append(p);
      return;
    }
    const ul = document.createElement("ul");
    ul.className = "tour-mp-list";
    for (const row of rows) {
      const li = document.createElement("li");
      const dot = document.createElement("i");
      dot.style.background = row.color;
      const b = document.createElement("b");
      b.textContent = row.name;
      const info = document.createElement("span");
      if (row.p) {
        const p = row.p;
        info.textContent = p.room ? "실내" : p.act === "drive" && p.car >= 0 && RIDES[p.car] ? RIDES[p.car].name : ACT_LABEL[p.act] || "";
      } else {
        info.textContent = "근처에 없음";
      }
      const dist = document.createElement("em");
      dist.className = "num";
      dist.textContent = row.d === null ? "" : metres(row.d);
      const muteBtn = document.createElement("button");
      muteBtn.type = "button";
      const isMuted = this.muted.has(row.id);
      muteBtn.className = `tour-mp-mute${isMuted ? " on" : ""}`;
      muteBtn.dataset.mp = "mute";
      muteBtn.dataset.peer = row.id;
      muteBtn.setAttribute("aria-pressed", String(isMuted));
      muteBtn.textContent = isMuted ? "글 보기" : "글 숨기기";
      li.append(dot, b, info);
      if (dist.textContent) li.append(dist);
      li.append(muteBtn);
      ul.append(li);
    }
    host.append(ul);
  }

  async onAction(action, btn = null) {
    const { hud } = this.tour;
    if (action === "chat") {
      this.openChat();
      return;
    }
    if (action === "chat-close") {
      this.closeChat();
      return;
    }
    if (action === "mute") {
      const pid = btn?.dataset?.peer;
      if (!pid) return;
      if (this.muted.has(pid)) this.muted.delete(pid);
      else {
        this.muted.add(pid);
      }
      this.renderChatFeed();
      if (this.chatOpen) this.renderChatLog();
      this.fillPeerList();
      return;
    }
    if (action === "save") {
      const input = this.tour.root.querySelector(".tour-mp-input");
      if (!input) return;
      const next = cleanName(input.value, this.name);
      this.name = next;
      input.value = next;
      writeStore(NAME_KEY, next);
      if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ t: "name", name: next }));
      hud.say(`이름을 '${next}'으로 바꿨어요`, 2200);
      this.refreshSheet();
      return;
    }
    if (action === "create") {
      try {
        const res = await fetch("/api/multi/room", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!ROOM_RE.test(data.room || "")) throw new Error("bad room");
        this.room = data.room;
        this.connect(false);
        this.open();
        await this.copyLink(true);
      } catch {
        hud.say("초대 방을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.", 3200);
      }
      return;
    }
    if (action === "copy") {
      await this.copyLink(false);
      return;
    }
    if (action === "retry") {
      if (this.room) this.connect(true);
      return;
    }
    if (action === "leave") {
      this.leave(true);
      hud.sheet(null);
      hud.say("방에서 나와 혼자 걷기로 돌아왔어요", 2400);
    }
  }

  async copyLink(silentFail = false) {
    const url = this.inviteUrl();
    if (!url) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        this.tour.hud.say("초대 링크를 복사했어요! 카톡으로 보내 보세요.", 3000);
        return;
      }
    } catch { /* fallback below */ }
    const box = document.createElement("textarea");
    box.value = url;
    box.style.cssText = "position:fixed;opacity:0;pointer-events:none";
    document.body.append(box);
    box.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    box.remove();
    if (ok) this.tour.hud.say("초대 링크를 복사했어요!", 2800);
    else if (!silentFail) this.tour.hud.say("링크를 길게 눌러 복사해 주세요.", 2800);
  }

  // ── WebSocket 연결 · 자동 재연결 ──────────────────────────

  connect(immediate = false) {
    if (this.disposed || !this.room) return;
    clearTimeout(this.retryTimer);
    this.retryTimer = 0;
    if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) {
      if (!immediate) return;
      try { this.ws.close(1000); } catch { /* noop */ }
    }
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${proto}//${location.host}/ws/tour/${encodeURIComponent(this.room)}?cid=${encodeURIComponent(this.cid)}&v=${PROTOCOL}`;
    this.status = this.retryStep ? "reconnecting" : "connecting";
    this.syncBadge();
    let ws;
    try {
      ws = new WebSocket(url);
    } catch {
      this.scheduleRetry();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws || this.disposed) { try { ws.close(); } catch { /* noop */ } return; }
      const wasRetry = this.retryStep > 0;
      this.retryStep = 0;
      this.dropAt = 0;
      this.heardAt = performance.now() * 0.001;
      this.ackSeq = 0;
      this.lastAcked = 0;
      this.peers.clear();
      this.parked.clear();
      this.nearPark = null;
      this.rendered = [];
      this.indoorRows = [];
      this.carList = [];
      this.passenger = null;
      this.status = "on";
      this.lastSend = 0;
      this.lastSentKey = "";
      this.syncBadge();
      ws.send(JSON.stringify({ t: "hello", name: this.name, look: this.look, cap: this.cap, k: 0 })); // k: 묶음을 읽을 줄 안다는 표시
      this.sendState(true);
      if (wasRetry) this.tour.hud.say("다시 연결됐어요", 2200);
      this.refreshSheet();
    };

    ws.onmessage = (e) => {
      if (this.ws !== ws || this.disposed || typeof e.data !== "string") return;
      let msg;
      try { msg = JSON.parse(e.data); } catch { return; }
      this.onMessage(msg);
    };

    ws.onerror = () => { /* onclose handles reconnect cleanly */ };

    ws.onclose = (e) => {
      if (this.ws !== ws) return;
      this.ws = null;
      if (this.riding) this.exitRide("disconnect");
      this.passenger = null;
      if (this.disposed || !this.room) return;
      // 방 만료(4404), 정원 초과(4409), 권한 거절(4403)은 무한 재시도 없이 종료
      if (e.code === 4404 || e.code === 4409 || e.code === 4403) {
        const reason = e.code === 4409 ? "방 인원이 가득 차 혼자 걷기로 이어가요." : "초대 방이 종료되어 혼자 걷기로 이어가요.";
        this.leave(false);
        this.tour.hud.say(reason, 3600);
        return;
      }
      const wasOn = this.status === "on";
      this.dropAt = performance.now() * 0.001;
      this.status = "reconnecting";
      this.syncBadge();
      if (wasOn) this.tour.hud.say("연결이 끊겨 혼자 계속 걷는 중 · 다시 연결하고 있어요", 3000);
      this.scheduleRetry();
      this.refreshSheet();
    };
  }

  scheduleRetry() {
    if (this.disposed || !this.room) return;
    clearTimeout(this.retryTimer);
    const base = Math.min(15000, 1000 * 2 ** Math.min(4, this.retryStep));
    const jitter = Math.random() * 400;
    this.retryStep++;
    this.retryTimer = setTimeout(() => this.connect(false), base + jitter);
  }

  leave(clearUrl = true) {
    this.closeChat();
    if (this.riding) this.exitRide("left", true);
    clearTimeout(this.retryTimer);
    this.retryTimer = 0;
    this.retryStep = 0;
    this.room = null;
    this.selfId = null;
    this.roomCount = 0;
    this.status = "off";
    this.nearRide = null;
    this.nearPark = null;
    this.passenger = null;
    const ws = this.ws;
    this.ws = null;
    if (ws) { try { ws.close(1000, "leave"); } catch { /* noop */ } }
    this.peers.clear();
    this.parked.clear();
    this.chatLog = [];
    this.bubbles.clear();
    this.muted.clear();
    this.chatSpeakers.clear();
    this.renderChatFeed();
    this.rendered = [];
    this.indoorRows = [];
    this.carList = [];
    if (clearUrl && new URLSearchParams(location.search).has("room")) {
      const u = new URL(location.href);
      for (const k of ["room", "t", "x", "y", "h"]) u.searchParams.delete(k);
      try { history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch { /* noop */ }
    }
    this.syncBadge();
    this.refreshSheet();
  }

  syncBadge() {
    const { root } = this.tour;
    root.dataset.mp = this.status;
    root.dataset.mpRoom = this.room ? "1" : "0";
    root.dataset.mpRide = this.riding ? "1" : "0";
    if (this.room) this.ensureChatUi();
    const btn = root.querySelector('[data-do="multi"]');
    if (!btn) return;
    btn.classList.toggle("mp-on", this.status === "on");
    btn.classList.toggle("mp-wait", this.status === "connecting" || this.status === "reconnecting");
    btn.dataset.mpPeers = String(this.peers.size);
    const label = btn.lastElementChild;
    if (label) label.textContent = this.status === "on" ? `같이 ${Math.max(1, this.roomCount)}` : this.status === "reconnecting" ? "재연결" : "같이";
  }

  // ── 방 안 글 채팅 (혼자일 때는 DOM을 만들지 않는다) ─────────

  ensureChatUi() {
    if (this.chatReady || this.disposed) return;
    const hud = this.tour.root.querySelector(".tour-hud");
    if (!hud) return;
    this.chatReady = true;
    const { signal } = this.stop;

    const feed = document.createElement("div");
    feed.className = "tour-chat-feed";
    feed.setAttribute("aria-live", "polite");
    hud.append(feed);
    this.chatFeed = feed;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tour-chat-btn";
    btn.dataset.mp = "chat";
    btn.dataset.key = "Enter";
    btn.setAttribute("aria-label", "채팅 열기");
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H7l-4 3v-7a8 8 0 1 1 18-4z"/></svg><span>채팅</span>';
    hud.append(btn);
    this.chatBtn = btn;

    const back = document.createElement("div");
    back.className = "tour-chat-back";
    back.hidden = true;
    back.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.closeChat();
    }, { signal });
    this.tour.root.append(back);
    this.chatBack = back;

    const box = document.createElement("section");
    box.className = "tour-chat-box";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "방 채팅");
    box.hidden = true;
    box.addEventListener("pointerdown", (e) => e.stopPropagation(), { signal });

    const head = document.createElement("header");
    const title = document.createElement("b");
    title.textContent = "방 채팅";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.dataset.mp = "chat-close";
    closeBtn.setAttribute("aria-label", "닫기");
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    head.append(title, closeBtn);

    const log = document.createElement("div");
    log.className = "tour-chat-log";
    this.chatList = log;

    const form = document.createElement("form");
    form.className = "tour-chat-form";
    const input = document.createElement("input");
    input.type = "text";
    input.className = "tour-chat-input";
    input.maxLength = CHAT_MAX_LEN;
    input.placeholder = "메시지 입력 (최대 60자)";
    input.autocomplete = "off";
    input.enterKeyHint = "send";
    const sendBtn = document.createElement("button");
    sendBtn.type = "submit";
    sendBtn.className = "tour-chat-send";
    sendBtn.textContent = "전송";
    form.append(input, sendBtn);
    box.append(head, log, form);
    this.tour.root.append(box);
    this.chatBox = box;
    this.chatInput = input;

    let composing = false;
    input.addEventListener("compositionstart", () => { composing = true; }, { signal });
    input.addEventListener("compositionend", () => { composing = false; }, { signal });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        this.closeChat();
        return;
      }
      if (e.key === "Enter") {
        // 한글 등 조합 중 Enter로 마지막 글자가 잘리거나 두 번 가는 것을 막는다
        if (e.isComposing || e.keyCode === 229 || composing) return;
        e.preventDefault();
        e.stopPropagation();
        this.sendChat();
      }
    }, { signal });
    sendBtn.addEventListener("mousedown", (e) => e.preventDefault(), { signal }); // 전송을 눌러도 자판이 내려가지 않게
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (composing) { input.blur(); input.focus({ preventScroll: true }); } // 휴대폰 자판의 보내기: 조합 중이던 글자를 마저 굳힌다
      this.sendChat();
    }, { signal });
    log.addEventListener("click", () => { if (this.tour.root.classList.contains("desk") && getSelection()?.isCollapsed !== false) input.focus({ preventScroll: true }); }, { signal });

    const onViewport = () => { if (this.chatOpen) this.positionChatBox(); };
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", onViewport, { signal });
      window.visualViewport.addEventListener("scroll", onViewport, { signal });
    }
    window.addEventListener("resize", onViewport, { signal });
  }

  openChat() {
    if (!this.room || this.disposed) return;
    this.ensureChatUi();
    if (this.chatOpen) {
      this.chatInput?.focus({ preventScroll: true });
      return;
    }
    if (this.tour.hud.sheetName) this.tour.hud.sheet(null);
    // 누르고 있던 스틱·페달·키를 모두 놓아 차가 혼자 달리지 않게 한다
    this.tour.pad?.letGo();
    const { root } = this.tour;
    // 자판이 올라와 창 높이가 줄어도 WebGL 그림판을 다시 만들지 않도록 높이를 묶는다
    if (!this.lockedW) { // 닫히는 중에 다시 열면 아직 묶여 있다
      this.lockedW = root.clientWidth || window.innerWidth;
      this.lockedH = root.clientHeight || window.innerHeight;
      root.style.height = `${this.lockedH}px`;
      root.style.bottom = "auto";
    }
    this.chatOpen = true;
    root.dataset.mpChat = "1";
    this.chatBack.hidden = false;
    this.chatBox.hidden = false;
    this.renderChatLog();
    this.positionChatBox();
    this.chatInput?.focus({ preventScroll: true });
    requestAnimationFrame(() => { if (this.chatOpen) this.positionChatBox(); });
  }

  closeChat() {
    if (!this.chatOpen) return;
    this.chatOpen = false;
    const { root } = this.tour;
    root.dataset.mpChat = "0";
    if (this.chatBack) this.chatBack.hidden = true;
    if (this.chatBox) this.chatBox.hidden = true;
    if (document.activeElement === this.chatInput) this.chatInput.blur();
    try { window.scrollTo(0, 0); } catch { /* noop */ }
    if (this.disposed || window.innerHeight >= this.lockedH - 2) { this.unlockHeight(); this.tour.resize(); }
    setTimeout(() => { // 안드로이드는 자판이 다 내려가야 창 높이가 돌아온다. 그 전에 풀면 그림판을 두 번 다시 만든다
      if (this.chatOpen || this.disposed) return;
      try { window.scrollTo(0, 0); } catch { /* noop */ }
      if (this.lockedW) { this.unlockHeight(); this.tour.resize(); }
    }, 700);
  }

  unlockHeight() {
    const { style } = this.tour.root;
    style.height = style.bottom = "";
    this.lockedW = this.lockedH = 0;
  }

  // tour.js의 resize() 맨 앞에서 호출: 자판으로 세로만 줄면 setSize를 건너뛰고, 가로가 바뀌면 맞춘다
  chatResizeLocked() {
    if (!this.lockedW) return false;
    const { root } = this.tour;
    if (!this.chatOpen) { // 닫힌 뒤 자판이 내려가는 중
      if (window.innerHeight < this.lockedH - 2 && Math.abs(window.innerWidth - this.lockedW) <= 2) return true;
      this.unlockHeight();
      return false;
    }
    const w = root.clientWidth || window.innerWidth;
    if (Math.abs(w - this.lockedW) <= 2) {
      this.positionChatBox();
      return true;
    }
    root.style.height = "";
    root.style.bottom = "";
    this.lockedW = root.clientWidth || window.innerWidth;
    this.lockedH = root.clientHeight || window.innerHeight;
    root.style.height = `${this.lockedH}px`;
    root.style.bottom = "auto";
    this.positionChatBox();
    return false;
  }

  positionChatBox() {
    if (!this.chatOpen || !this.chatBox) return;
    const box = this.chatBox;
    if (this.tour.root.classList.contains("desk")) {
      box.style.top = "";
      box.style.bottom = "";
      box.style.transform = "";
      box.style.maxHeight = "";
      return;
    }
    const vv = window.visualViewport;
    const top = vv ? vv.offsetTop : 0;
    const height = vv ? vv.height : window.innerHeight;
    const bottomY = Math.round(top + height - 10);
    const maxH = Math.max(120, Math.min(260, Math.round(height - 24)));
    box.style.top = `${bottomY}px`;
    box.style.bottom = "auto";
    box.style.transform = "translateY(-100%)";
    box.style.maxHeight = `${maxH}px`;
  }

  sendChat() {
    if (!this.chatInput) return;
    const raw = this.chatInput.value;
    const text = raw.replace(/[\r\n\t]+/g, "").trim().slice(0, CHAT_MAX_LEN);
    if (!text) return;
    if (this.status !== "on" || this.ws?.readyState !== 1) {
      this.tour.hud.say("연결이 끊겨 보낼 수 없어요", 2200);
      return;
    }
    this.ws.send(JSON.stringify({ t: "chat", m: text }));
    this.chatSent = text;
    this.chatInput.value = "";
  }

  onChat(msg) {
    if (msg.ok === false) {
      this.tour.hud.say("채팅을 너무 빨리 보내고 있어요. 잠시 뒤 다시 보내 주세요.", 2400);
      if (this.chatInput && !this.chatInput.value) this.chatInput.value = this.chatSent;
      return;
    }
    if (typeof msg.m !== "string" || !msg.m) return;
    const id = typeof msg.id === "string" ? msg.id : "";
    const name = typeof msg.name === "string" && msg.name ? msg.name : "친구";
    const who = typeof msg.who === "string" && msg.who ? msg.who : id;
    const nowMs = performance.now();
    const entry = {
      id,
      who,
      name,
      text: msg.m,
      n: Number.isInteger(msg.n) ? msg.n : 0,
      at: nowMs,
      self: !!id && id === this.selfId,
    };
    this.chatLog.push(entry);
    if (this.chatLog.length > CHAT_HISTORY_MAX) this.chatLog.shift();
    if (id && id !== this.selfId) {
      if (this.chatSpeakers.get(who) !== name) {
        this.chatSpeakers.set(who, name);
        if (this.tour.hud.sheetName === "multi") this.fillPeerList();
      }
      if (!this.muted.has(who)) this.bubbles.set(id, { text: entry.text, until: nowMs + CHAT_BUBBLE_MS });
    }
    this.renderChatFeed();
    if (this.chatOpen) this.renderChatLog();
  }

  renderChatFeed() {
    if (!this.chatFeed) return;
    const nowMs = performance.now();
    const visible = [];
    for (let i = this.chatLog.length - 1; i >= 0 && visible.length < CHAT_FEED_MAX; i--) {
      const m = this.chatLog[i];
      if (m.who && this.muted.has(m.who)) continue;
      visible.push(m);
    }
    visible.reverse();
    this.chatFeed.replaceChildren();
    for (const m of visible) {
      const row = document.createElement("div"); // p는 .tour p가 여백을 지운다
      row.className = "tour-chat-line";
      if (nowMs - m.at >= CHAT_FADE_MS) row.classList.add("dim");
      row.dataset.at = String(Math.round(m.at));
      const who = document.createElement("b");
      who.textContent = m.name;
      const body = document.createElement("span");
      body.textContent = m.text;
      row.append(who, body);
      this.chatFeed.append(row);
    }
  }

  renderChatLog() {
    if (!this.chatList) return;
    const list = this.chatList, top = list.scrollTop, end = !list.children.length || list.scrollHeight - top - list.clientHeight < 40; // 위로 올려 읽는 중이면 그 자리에 둔다
    list.replaceChildren();
    let count = 0;
    for (const m of this.chatLog) {
      if (m.who && this.muted.has(m.who)) continue;
      const row = document.createElement("div");
      row.className = `tour-chat-item${m.self ? " self" : ""}`;
      const who = document.createElement("b");
      who.textContent = m.name;
      const body = document.createElement("span");
      body.textContent = m.text;
      row.append(who, body);
      this.chatList.append(row);
      count++;
    }
    if (!count) {
      const empty = document.createElement("div");
      empty.className = "tour-chat-empty";
      empty.textContent = "방 친구들과 글을 나눠 보세요. 대화는 저장되지 않아요.";
      this.chatList.append(empty);
    }
    list.scrollTop = end ? list.scrollHeight : top;
  }

  updateChatTimers(nowMs) {
    if (nowMs - this.chatTickAt < 250) return;
    this.chatTickAt = nowMs;
    if (this.chatFeed?.children.length) {
      for (const el of this.chatFeed.children) {
        const at = Number(el.dataset.at || 0);
        if (at && nowMs - at >= CHAT_FADE_MS) el.classList.add("dim");
      }
    }
    for (const [pid, b] of this.bubbles) {
      if (nowMs >= b.until) this.bubbles.delete(pid);
    }
  }

  // ── 수신 처리 (묶음 프레임 'b' 및 단건 모두 지원) ──────────

  onMessage(msg) {
    const now = this.heardAt = performance.now() * 0.001;
    if (msg.t === "b") {
      if (Number.isInteger(msg.s) && msg.s > this.ackSeq) this.ackSeq = msg.s;
      if (Array.isArray(msg.e)) for (const ev of msg.e) this.handleEvent(ev, now);
      if (Array.isArray(msg.u)) for (const u of msg.u) this.upsertPeer(u, now, false);
      // 정지 중에도 ack가 밀리지 않게 2배치마다 가벼운 pong으로 수신 확인
      if (this.ackSeq - this.lastAcked >= 2 && now - this.lastSend > 0.25 && this.ws?.readyState === 1) {
        this.lastAcked = this.ackSeq;
        this.ws.send(JSON.stringify({ t: "pong", k: this.ackSeq }));
      }
      return;
    }
    this.handleEvent(msg, now);
  }

  handleEvent(msg, now) {
    switch (msg.t) {
      case "ping":
        if (this.ws?.readyState === 1) {
          this.lastAcked = this.ackSeq;
          this.ws.send(JSON.stringify({ t: "pong", k: this.ackSeq }));
        }
        break;
      case "welcome":
        this.selfId = msg.id;
        this.roomCount = msg.count || 1;
        this.syncBadge();
        this.refreshSheet();
        if (msg.stale) this.noteStaleVersion(msg.ver);
        break;
      case "count":
        this.roomCount = msg.n || 1;
        this.syncBadge();
        this.refreshSheet();
        break;
      case "join":
        this.upsertPeer(msg, now, true);
        this.syncBadge();
        this.refreshSheet();
        break;
      case "u":
        this.upsertPeer(msg, now, false);
        break;
      case "meta": {
        const p = this.peers.get(msg.id);
        if (p) {
          if (typeof msg.name === "string") p.name = msg.name;
          if (Number.isInteger(msg.look)) {
            p.lookIdx = msg.look;
            p.color = ACCENTS[msg.look % ACCENTS.length];
            p.look = makeLook(p.slot, msg.look);
          }
          this.refreshSheet();
        }
        break;
      }
      case "gone":
        if (this.riding?.driverId === msg.id) this.exitRide("driver_gone");
        if (this.peers.delete(msg.id)) {
          this.syncBadge();
          this.refreshSheet();
        }
        break;
      case "ride":
        this.onRideReply(msg);
        break;
      case "unride":
        if (this.riding) this.exitRide(msg.reason || "driver_left");
        break;
      case "rider":
        if (msg.id) {
          this.passenger = { id: msg.id, name: msg.name || "친구" };
          this.tour.hud.say(`${this.passenger.name}님이 ${this.tour.wheel.car?.kind === BIKE ? "뒷자리" : "옆자리"}에 탔어요!`, 2600);
        } else if (this.passenger) {
          const leftName = this.passenger.name;
          this.passenger = null;
          this.tour.hud.say(`${leftName}님이 차에서 내렸어요`, 2200);
        }
        break;
      case "park":
        this.upsertParked(msg);
        break;
      case "unpark":
        if (this.parked.delete(msg.id) && this.nearPark?.id === msg.id) this.nearPark = null;
        break;
      case "claim":
        this.onClaimReply(msg);
        break;
      case "chat":
        this.onChat(msg);
        break;
      default:
        break;
    }
  }

  upsertPeer(msg, now, isJoin) {
    if (!msg.id || msg.id === this.selfId) return;
    const gx = Number(msg.x), gy = Number(msg.y), h = Number(msg.h), f = Number(msg.f), v = Number(msg.v || 0);
    if (!Number.isFinite(gx) || !Number.isFinite(gy) || !Number.isFinite(h) || !Number.isFinite(f)) return;
    const act = typeof msg.a === "string" ? msg.a : "idle";
    const car = Number.isInteger(msg.c) ? msg.c : -1;
    const cl = Number.isFinite(Number(msg.cl)) ? hold(Number(msg.cl), 0, 0.9999) : 0;
    const no = Number.isFinite(Number(msg.no)) ? hold(Number(msg.no), -0.8, 0.8) : 0;
    const ti = Number.isFinite(Number(msg.ti)) ? hold(Number(msg.ti), -0.8, 0.8) : 0;
    const st = Number.isFinite(Number(msg.st)) ? hold(Number(msg.st), -0.6, 0.6) : 0;
    const br = msg.br ? 1 : 0;
    const rv = msg.rv ? 1 : 0;
    const ps = !!msg.ps;
    const rd = typeof msg.rd === "string" ? msg.rd : null;
    const rm = typeof msg.rm === "string" ? msg.rm : "";
    const [lx, ly] = this.toLocal(gx, gy);
    const sent = Number.isInteger(msg.ts) && msg.ts > 0 ? msg.ts * 0.001 : now; // 보낸 쪽 시계로 잰 때
    const snap = { t: sent, gx, gy, h, f, v, act, car, cl, no, ti, st, br, rv };

    let p = this.peers.get(msg.id);
    if (!p) {
      const slot = this.slotSeq++;
      const lookIdx = Number.isInteger(msg.look) ? msg.look : slot & 15;
      const look = makeLook(slot, lookIdx);
      p = {
        id: msg.id,
        who: typeof msg.who === "string" ? msg.who : msg.id,
        slot,
        lookIdx,
        color: ACCENTS[lookIdx % ACCENTS.length],
        name: typeof msg.name === "string" ? msg.name : "친구",
        look,
        size: look.size,
        luck: [0.5, (slot * 0.23) % 0.85, 0.5, 0],
        // 보간 상태 (로컬 씬 좌표)
        x: lx, y: ly, h, face: f, turn: Math.PI - f, speed: act === "drive" ? 0 : v,
        carSpeed: v, carLuck: cl, nose: no, lean: ti, tilt: ti, steer: st, brake: br, carRev: rv,
        rolled: (slot * 2.3) % 100, hasPassenger: ps, ridingDriver: rd, room: rm,
        step: (slot * 1.7) % 6.28, still: slot * 3,
        air: 0, vh: 0, ride: 0, bank: 0, aim: 0, brace: 0, kick: 0, side: 0, sit: null, hands: null,
        act, car,
        gx, gy,
        snaps: [snap],
        late: now - sent, soon: now - sent, behind: now - sent + BEAT, fresh: true, // 두 시계의 차이와 지연: 가장 늦은 것, 가장 빠른 것, 지금 그리는 때
        seenAt: now,
        carProxy: null,
      };
      this.peers.set(msg.id, p);
      return;
    }

    if (isJoin) {
      if (typeof msg.name === "string") p.name = msg.name;
      if (Number.isInteger(msg.look) && msg.look !== p.lookIdx) {
        p.lookIdx = msg.look;
        p.color = ACCENTS[msg.look % ACCENTS.length];
        p.look = makeLook(p.slot, msg.look);
      }
    }
    const prev = p.snaps[p.snaps.length - 1];
    const off = now - sent, step = sent - prev.t, again = step <= 0 && step > -5; // again: 자리는 그대로고 옆자리 같은 것만 바뀐 소식
    if (step <= -5) p.fresh = true; // 상대의 시계가 처음부터 다시 간다
    if (!again) {
      if (p.fresh) { p.fresh = false; p.late = p.soon = off; p.behind = off + BEAT; } // 첫 소식(join)은 한참 전에 잰 것일 수 있다
      p.soon = off < p.soon ? off : p.soon + (off - p.soon) * 0.03;
      p.late = off > p.late ? off : p.late + (off - p.late) * 0.03;
    }
    const jumped = Math.hypot(gx - prev.gx, gy - prev.gy) > SNAP_DIST + Math.max(v, prev.v) * hold(step, 0, 1.5);
    p.gx = gx;
    p.gy = gy;
    p.act = act;
    p.car = car;
    if (car >= 0) p.carLuck = cl;
    p.brake = br;
    p.carRev = rv;
    p.hasPassenger = ps;
    p.ridingDriver = rd;
    p.room = rm;
    p.seenAt = now;
    if (jumped || step <= -5) {
      p.snaps = [snap];
      p.x = lx; p.y = ly; p.h = h;
      p.face = f; p.turn = Math.PI - f;
      p.speed = act === "drive" ? 0 : v;
      p.carSpeed = v; p.nose = no; p.lean = ti; p.tilt = ti; p.steer = st;
    } else if (!again) {
      p.snaps.push(snap);
      if (p.snaps.length > 8) p.snaps.shift();
    }
    if (this.riding?.driverId === p.id && (act !== "drive" || car < 0)) {
      this.exitRide("driver_left");
    }
  }

  // ── 방 공유 주차 차량 ─────────────────────────────────────

  upsertParked(msg) {
    if (!msg.id) return;
    const gx = Number(msg.x), gy = Number(msg.y), h = Number(msg.h), f = Number(msg.f);
    const kind = Number.isInteger(msg.c) ? msg.c : -1;
    if (!Number.isFinite(gx) || !Number.isFinite(gy) || !Number.isFinite(h) || !Number.isFinite(f) || kind < 0 || kind >= SHAPE.length) return;
    const [lx, ly] = this.toLocal(gx, gy);
    const luck = Number.isFinite(Number(msg.cl)) ? hold(Number(msg.cl), 0, 0.9999) : 0;
    const nose = Number.isFinite(Number(msg.no)) ? hold(Number(msg.no), -0.8, 0.8) : 0;
    const tilt = Number.isFinite(Number(msg.ti)) ? hold(Number(msg.ti), -0.8, 0.8) : 0;
    const mine = this.dropped, own = mine && mine.car.kind === kind && Math.hypot(mine.car.x - lx, mine.car.y - ly) < 4 && mine.car !== this.tour.wheel.car;
    this.parked.set(msg.id, {
      id: msg.id, gx, gy, x: lx, y: ly, h, face: f, kind, luck, nose, tilt,
      dents: own ? mine.car.dents : [], harm: own ? mine.car.harm : 0, // 찌그러진 자국은 아직 몰던 사람의 화면에만 남는다
      carProxy: null,
    });
    if (own) { this.dropped = null; this.tour.cars.leave(mine.car); } // 같은 자리의 내 차와 맞바꾼다
  }

  onDriverDrop(car) {
    if (this.status !== "on" || this.ws?.readyState !== 1 || !car || car.kind < 0 || car.kind >= SHAPE.length || car.h < -7.5) return false;
    const [gx, gy] = this.toGlobal(car.x, car.y);
    const f = Math.round(Math.atan2(car.ux, car.uy) * 1000) / 1000;
    this.dropped = { car, at: performance.now() };
    this.sendState(true);
    this.ws.send(JSON.stringify({
      t: "park",
      x: Math.round(gx * 100) / 100,
      y: Math.round(gy * 100) / 100,
      h: Math.round(car.h * 100) / 100,
      f,
      c: car.kind,
      cl: Math.round(hold(car.luck ?? 0, 0, 0.999) * 1000) / 1000,
      no: Math.round(hold(car.nose || 0, -0.8, 0.8) * 1000) / 1000,
      ti: Math.round(hold(car.tilt || 0, -0.8, 0.8) * 1000) / 1000,
    }));
    return true;
  }

  onClaimReply(msg) {
    const { tour } = this, { hud } = tour;
    if (!msg.ok) {
      const say = {
        taken: "다른 친구가 먼저 탔어요",
        too_far: "차에 더 가까이 다가가 주세요",
      }[msg.reason] || "지금은 탈 수 없어요";
      hud.say(say, 2200);
      return;
    }
    const was = this.parked.get(msg.car);
    this.parked.delete(msg.car);
    if (this.nearPark?.id === msg.car) this.nearPark = null;
    const [lx, ly] = this.toLocal(Number(msg.x), Number(msg.y));
    const kind = Number(msg.c);
    if (!Number.isInteger(kind) || kind < 0 || kind >= SHAPE.length) return;
    if (tour.wheel.car || this.riding || tour.mode !== "walk" || tour.inside?.now) { // 답을 기다리는 사이에 다른 일을 시작했다: 차를 방에 돌려놓는다
      const { x, y, h, f, c, cl, no, ti } = msg;
      if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ t: "park", x, y, h, f, c, cl, no, ti }));
      return;
    }
    const car = tour.cars.bring(kind, lx, ly, Number(msg.h), Number(msg.f));
    const luck = Number.isFinite(Number(msg.cl)) ? hold(Number(msg.cl), 0, 0.9999) : 0;
    const nose = Number.isFinite(Number(msg.no)) ? hold(Number(msg.no), -0.8, 0.8) : 0;
    const tilt = Number.isFinite(Number(msg.ti)) ? hold(Number(msg.ti), -0.8, 0.8) : 0;
    Object.assign(car, { luck, nose, tilt, lean: kind === BIKE ? -0.17 : tilt, empty: true, bare: kind === BIKE, claimed: true, dents: was?.dents || [], harm: was?.harm || 0 });
    if (!tour.wheel.take(car)) this.onDriverDrop(car);
  }

  // ── 같이 타기 · 공유 주차 차량 타기 (서버 권위) ────────────

  offer() {
    if (this.riding) { this.nearRide = this.nearPark = null; return "내리기"; }
    const { tour } = this, { me, wheel } = tour;
    if (!this.active || !me || wheel.car || tour.inside?.now || tour.mode !== "walk") { this.nearRide = this.nearPark = null; return null; }
    let best = GRAB_PEER, found = null;
    for (const p of this.peers.values()) {
      if (p.room || p.act !== "drive" || p.car < 0 || p.car >= SHAPE.length || p.hasPassenger || p.carSpeed > 11.5) continue;
      if (Math.abs(p.h - me.h) > 2.2) continue;
      const body = SHAPE[p.car], ux = Math.sin(p.face), uy = Math.cos(p.face);
      const { d } = brush({ x: p.x, y: p.y, ux, uy, long: body.long / 2, wide: body.wide / 2 }, me.x, me.y);
      if (d - (p === this.nearRide ? 0.35 : 0) < best) { best = d; found = p; }
    }
    this.nearRide = found;
    if (found) { this.nearPark = null; return "같이 타기"; }

    let bestPark = GRAB_PARK, foundPark = null;
    for (const c of this.parked.values()) {
      if (Math.abs(c.h - me.h) > 2.0) continue;
      const [lx, ly] = this.toLocal(c.gx, c.gy);
      c.x = lx; c.y = ly;
      const body = SHAPE[c.kind], ux = Math.sin(c.face), uy = Math.cos(c.face);
      const { d } = brush({ x: lx, y: ly, ux, uy, long: body.long / 2, wide: body.wide / 2 }, me.x, me.y);
      if (d - (c === this.nearPark ? 0.3 : 0) < bestPark) { bestPark = d; foundPark = c; }
    }
    this.nearPark = foundPark;
    return foundPark ? `${RIDES[foundPark.kind].name} 타기` : null;
  }

  board() {
    if (this.riding || this.ws?.readyState !== 1) return false;
    const now = performance.now();
    if (now - this.boardWait < 450) return false;
    if (this.nearRide) {
      this.boardWait = now;
      this.sendState(true);
      this.ws.send(JSON.stringify({ t: "ride", driver: this.nearRide.id }));
      return true;
    }
    if (this.nearPark) {
      this.boardWait = now;
      this.sendState(true);
      this.ws.send(JSON.stringify({ t: "claim", car: this.nearPark.id }));
      return true;
    }
    return false;
  }

  onRideReply(msg) {
    const { tour } = this, { hud } = tour;
    if (!msg.ok) {
      const say = {
        full: "옆자리가 이미 찼어요",
        too_far: "차에 더 가까이 다가가 주세요",
        too_fast: "차가 천천히 갈 때 같이 탈 수 있어요",
      }[msg.reason] || "지금은 같이 탈 수 없어요";
      hud.say(say, 2400);
      return;
    }
    const driver = this.peers.get(msg.driver);
    if (!driver) { this.ws?.send('{"t":"unride"}'); return; } // 태워 줄 차를 아직 모르면 자리를 돌려준다
    if (tour.riding) { tour.riding = false; hud.pressed("board", false); }
    tour.auto = false;
    tour.dodge = null;
    tour.fight?.rest();
    this.nearRide = null;
    this.riding = {
      driverId: msg.driver,
      name: msg.name || driver.name,
      carKind: Number.isInteger(msg.c) && msg.c >= 0 ? msg.c : driver.car,
      carLuck: Number.isFinite(Number(msg.cl)) ? Number(msg.cl) : driver.carLuck,
      prevFace: driver.face,
      swing: 1.2,
    };
    tour.blend = { from: { ...tour.eye }, t: 0, time: 0.55 };
    this.syncBadge();
    this.sendState(true);
    const seat = this.riding.carKind === BIKE ? "오토바이 뒷자리" : "차 옆자리";
    hud.say(`${this.riding.name} ${seat}에 탔어요${tour.gaze.desk ? " · E로 내리기" : ""}`, 2800);
  }

  unride(silent = false) {
    if (!this.riding) return;
    if (this.ws?.readyState === 1) this.ws.send('{"t":"unride"}');
    this.exitRide("left", silent);
  }

  exitRide(reason = "left", silent = false) {
    const ride = this.riding;
    if (!ride) return;
    const { tour } = this, { me, footing, ground, hud, pivot, hero } = tour;
    const driver = this.peers.get(ride.driverId);
    const cx = driver ? driver.x : me.x, cy = driver ? driver.y : me.y, ch = driver ? driver.h : me.h;
    const face = driver ? driver.face : me.face, ux = Math.sin(face), uy = Math.cos(face);
    const body = SHAPE[ride.carKind] || SHAPE[0];
    const at = (side, along) => [cx + ux * along - uy * side, cy + uy * along + ux * side];
    const safeSpot = (x, y) => {
      if (footing.beyond(x, y) || footing.blocked(x, y, 0.45) || ground.kindAt(x, y) === 3) return null;
      const f = footing.floor(x, y, ch + 0.5);
      if (f.place === "high" || f.h < -8 || Math.abs(f.h - ch) > 2.2) return null;
      return [x, y, f.h];
    };
    const candidates = [
      at(-(body.wide / 2 + 0.75), 0),
      at(body.wide / 2 + 0.75, 0),
      at(0, -(body.long / 2 + 0.9)),
      at(0, body.long / 2 + 0.9),
      at(-(body.wide / 2 + 1.4), -0.8),
      at(body.wide / 2 + 1.4, -0.8),
    ];
    let spot = null;
    for (const [tx, ty] of candidates) { spot = safeSpot(tx, ty); if (spot) break; }
    if (!spot && tour.paths?.at?.length) {
      const [px, py] = tour.paths.at[tour.paths.nearest(cx, cy)];
      spot = [px, py, tour.standHigh(px, py, ch)];
    }
    this.riding = null;
    this.nearRide = null;
    if (spot) {
      Object.assign(me, { x: spot[0], y: spot[1], h: spot[2], vx: 0, vy: 0, vh: 0, speed: 0, up: false, on: null, sit: null, hands: null });
      Object.assign(pivot, { x: spot[0], y: spot[1], h: spot[2] });
      hero?.reset();
    }
    tour.wheel?.cabin?.show(null);
    tour.blend = { from: { ...tour.eye }, t: 0, time: 0.55 };
    this.syncBadge();
    this.sendState(true);
    if (!silent) {
      const text = {
        driver_left: "운전자가 차에서 내려 함께 내렸어요",
        driver_gone: "운전자 연결이 끊겨 안전하게 내렸어요",
        disconnect: "연결이 끊겨 안전하게 차에서 내렸어요",
      }[reason] || "차에서 내렸어요";
      hud.say(text, 2800);
    }
  }

  // 옆자리에 앉아 친구 차와 함께 움직이며 카메라(1인칭 조수석 / 3인칭)를 계산한다
  rideMove(dt) {
    const ride = this.riding, { tour } = this, { me, view, pad, footing, pivot, first, wide } = tour;
    const driver = this.peers.get(ride.driverId);
    if (!driver || driver.act !== "drive" || driver.car < 0) {
      this.exitRide("driver_left");
      return tour.lens(dt, 0);
    }
    tour.fight?.sheathe(dt);
    pad.take("pulled");
    const kind = ride.carKind = driver.car;
    const r = RIDES[kind] || RIDES[0];
    const ux = Math.sin(driver.face), uy = Math.cos(driver.face);
    const nose = driver.nose || 0, lean = driver.lean || 0;
    const sideSeat = kind === BIKE ? 0 : kind === BUS ? -r.eye[0] : -r.eye[0];
    const alongSeat = kind === BIKE ? -0.46 : kind === BUS ? r.eye[2] - 0.5 : r.eye[2];
    const seatX = driver.x + ux * alongSeat - uy * sideSeat;
    const seatY = driver.y + uy * alongSeat + ux * sideSeat;
    const turned = gap(ride.prevFace ?? driver.face, driver.face);
    ride.prevFace = driver.face;

    Object.assign(me, {
      x: seatX, y: seatY, h: driver.h,
      vx: ux * driver.carSpeed, vy: uy * driver.carSpeed, vh: 0,
      face: driver.face, turn: Math.PI - driver.face,
      speed: driver.carSpeed, up: false, on: null,
    });
    me.still += dt;
    if (kind === BIKE) {
      const pose = bikePose(nose, lean, driver.carSpeed, 0.46);
      me.sit = pose.sit;
      tour.hero.move(me, dt);
    } else {
      me.sit = null;
    }

    const fast = hold(driver.carSpeed / (r.top / 3.6), 0, 1);
    const idle = performance.now() - pad.looking;
    if (Math.hypot(pivot.x - driver.x, pivot.y - driver.y) > 9) Object.assign(pivot, { x: driver.x, y: driver.y, h: driver.h });
    pivot.x = drift(pivot.x, driver.x, 22 + 24 * fast, dt);
    pivot.y = drift(pivot.y, driver.y, 22 + 24 * fast, dt);
    pivot.h = drift(pivot.h, driver.h, 12, dt);

    if (first) {
      const eyeSide = kind === BIKE ? 0 : -r.eye[0];
      const eyeHigh = kind === BIKE ? 1.66 : r.eye[1];
      const eyeAlong = kind === BIKE ? -0.62 : kind === BUS ? r.eye[2] - 0.5 : r.eye[2];
      const cn = Math.cos(nose), sn = Math.sin(nose), cl = Math.cos(lean), sl = Math.sin(lean);
      const outSide = eyeSide * cl - eyeHigh * sl, outUp = eyeSide * sl + eyeHigh * cl;
      const ex = driver.x + ux * (eyeAlong * cn - outUp * sn) - uy * outSide;
      const ey = driver.y + uy * (eyeAlong * cn - outUp * sn) + ux * outSide;
      view.heading += turned;
      if (idle > 1400) {
        view.heading += gap(view.heading, driver.face) * (1 - Math.exp(-2.2 * dt));
        view.pitch = drift(view.pitch, -0.08, 1.5, dt);
      }
      tour.hidden = true;
      return {
        x: ex, y: ey, h: driver.h + eyeAlong * sn + outUp * cn,
        heading: view.heading, pitch: view.pitch + nose * 0.7,
        fov: (360 / Math.PI) * Math.atan(Math.tan(((wide ? 58 : 74) + 14 * fast) * (Math.PI / 360)) / (view.zoom * view.near)),
      };
    }

    ride.swing = idle < 700 ? 0 : Math.max(0, (ride.swing || 0) - dt);
    if (ride.swing) view.heading += gap(view.heading, driver.face) * (1 - Math.exp(-3.4 * dt));
    else if (idle > 900) {
      view.heading += Math.sin(gap(view.heading, driver.face)) * 2.4 * Math.min(1, driver.carSpeed / 3) * dt;
      view.pitch = drift(view.pitch, -0.1, 0.9 * Math.min(1, driver.carSpeed / 3), dt);
    }
    const H = view.heading, P = view.pitch, flat = Math.cos(P);
    const far = r.far * (view.far / 3.9) * (1 + 0.16 * fast), up = pivot.h + r.high;
    const tx = pivot.x - Math.sin(H) * flat * far, ty = pivot.y - Math.cos(H) * flat * far, th = up - Math.sin(P) * far;
    footing.movers = [];
    const free = footing.clear(pivot.x, pivot.y, up, tx, ty, th);
    const near = free < 1 ? Math.max(0.12, free - 0.3 / far) : 1;
    const b = view.back = free < view.back ? near : drift(view.back, near, 4, dt);
    const x = mix(pivot.x, tx, b), y = mix(pivot.y, ty, b), low = footing.floor(x, y, driver.h);
    tour.hidden = false;
    view.gap = far * b;
    return { x, y, h: Math.min(Math.max(mix(up, th, b), low.h + 0.35), low.roof - 0.22), heading: H, pitch: P, fov: (wide ? 54 : 70) + 16 * fast };
  }

  paintCabin() {
    if (!this.riding || this.tour.mode !== "walk" || !this.tour.first || this.riding.carKind === BIKE) return;
    const driver = this.peers.get(this.riding.driverId);
    if (!driver?.carProxy) return;
    this.tour.wheel.cabin.show(driver.carProxy, -(driver.steer || 0) * 3.2, true);
  }

  // ── 송신 · 매 프레임 보간 ─────────────────────────────────

  // 현재 들어와 있는 실내 칸의 짧은 고유 이름 (밖이면 ""). 랜드마크(21곳)와 아파트(로비·승강기·호수) 모두 건물마다 겹치지 않는다
  currentRoom() {
    const inside = this.tour.inside, s = inside?.now;
    if (!s) return "";
    if (s.kind === "site" && s.site?.file) {
      const slug = s.site.file.replace(/^tour-in-/, "");
      return inside.trip ? `s:${slug}:lift` : `s:${slug}:${s.level || 0}`;
    }
    if (s.door?.at) {
      const [gx, gy] = this.toGlobal(s.door.at[0], s.door.at[1]);
      const base = `a:${Math.round(gx)},${Math.round(gy)}`;
      if (inside.trip) return `${base}:lift`;
      if (s.kind === "home") return `${base}:${s.no || 0}:${s.pick?.unit ?? 0}`;
      return `${base}:0`;
    }
    return "";
  }

  currentAction() {
    const { tour } = this;
    if (tour.mode === "drone") return "drone";
    if (tour.mode === "home") return "home";
    if (this.riding) return "ride";
    if (tour.wheel?.driving) return "drive";
    if (tour.me?.up) return "jump";
    if (tour.riding) return "board";
    if (tour.fight?.blow) return "hit";
    if (tour.fight?.armed) return "aim";
    const s = tour.me?.speed || 0;
    if (s > 3.6) return "run";
    if (s > 0.25) return "walk";
    return "idle";
  }

  sendState(force = false) {
    if (this.ws?.readyState !== 1 || !this.tour.me) return;
    const now = performance.now() * 0.001;
    const { me, wheel } = this.tour;
    const [gx, gy] = this.toGlobal(me.x, me.y);
    const a = this.currentAction();
    const rm = this.currentRoom();
    const driving = a === "drive" && wheel?.car;
    const c = driving ? wheel.car.kind : this.riding ? this.riding.carKind : -1;
    const x = Math.round(gx * 100) / 100;
    const y = Math.round(gy * 100) / 100;
    const h = Math.round(me.h * 100) / 100;
    const f = Math.round(Math.atan2(Math.sin(me.face), Math.cos(me.face)) * 1000) / 1000;
    const v = Math.round(hold(me.speed || 0, 0, 85) * 100) / 100;
    const payload = { t: "u", x, y, h, f, v, a, c, k: this.ackSeq, ts: Math.round(performance.now()) % 2147483647 };
    if (rm) payload.rm = rm.replace(/[^\w:.,-]/g, "").slice(0, 40); // 서버는 모르는 글자를 잘못된 소식으로 센다
    let key = `${Math.round(x * 10)},${Math.round(y * 10)},${Math.round(h * 10)},${Math.round(f * 20)},${a},${c},${rm}`;
    if (driving) {
      const car = wheel.car;
      payload.cl = Math.round(hold(car.luck ?? 0, 0, 0.999) * 1000) / 1000;
      payload.no = Math.round(hold(car.nose || 0, -0.8, 0.8) * 1000) / 1000;
      payload.ti = Math.round(hold(car.lean || 0, -0.8, 0.8) * 1000) / 1000;
      payload.st = Math.round(hold(car.steer || 0, -0.6, 0.6) * 100) / 100;
      payload.br = car.brake > 0.45 ? 1 : 0;
      payload.rv = car.go < -0.25 ? 1 : 0;
      key += `,${Math.round(payload.no * 30)},${Math.round(payload.ti * 30)},${payload.br}`;
    }
    const moved = key !== this.lastSentKey;
    const wait = moved ? SEND_FAST : SEND_IDLE;
    if (!force && now - this.lastSend < wait) return;
    this.lastSend = now;
    this.lastSentKey = key;
    this.lastAcked = this.ackSeq;
    this.ws.send(JSON.stringify(payload));
  }

  tick(dt) {
    if (!this.active) return;
    const nowMs = performance.now();
    const now = nowMs * 0.001;
    this.updateChatTimers(nowMs);

    if (this.status === "on" && now - this.heardAt > SILENT) {
      this.dropAt = now;
      this.retryStep = 1;
      this.connect(true);
    }
    if (this.staleVersion && !this.reloading && !this.tour.wheel?.car && !this.riding) {
      this.startVersionReload();
    }
    if (this.status === "on") this.sendState(false);
    else if (this.status === "reconnecting" && this.dropAt && now - this.dropAt > STALE_CLEAR && (this.peers.size || this.parked.size)) {
      this.peers.clear();
      this.parked.clear();
      this.nearPark = null;
      this.rendered = [];
      this.indoorRows = [];
      this.carList = [];
      this.syncBadge();
    }

    for (const p of this.peers.values()) {
      const snaps = p.snaps;
      if (!snaps.length) continue;
      // 묶음과 통신망 때문에 소식이 들쭉날쭉 와도 보낸 쪽 시계의 간격 그대로 되살린다. 그리는 때는 조금씩만 당기거나 늦춘다
      const miss = Math.min(p.late, p.soon + SWAY) + BEAT - p.behind;
      p.behind += Math.abs(miss) > 0.8 ? miss : hold(miss, -0.08 * dt, 0.15 * dt); // 크게 어긋나면(폰이 잠들었다 깸) 바로 맞춘다
      const renderAt = now - p.behind;

      let tx, ty, th, tf, tv, tno, tti, tst;
      if (snaps.length === 1 || renderAt <= snaps[0].t) {
        const s = snaps[0];
        [tx, ty] = this.toLocal(s.gx, s.gy);
        th = s.h; tf = s.f; tv = s.v; tno = s.no; tti = s.ti; tst = s.st;
      } else {
        let b = snaps.length - 1;
        while (b > 1 && snaps[b - 1].t > renderAt) b--;
        const s0 = snaps[b - 1], s1 = snaps[b];
        const span = Math.max(0.016, s1.t - s0.t);
        const [x0, y0] = this.toLocal(s0.gx, s0.gy);
        const [x1, y1] = this.toLocal(s1.gx, s1.gy);
        if (renderAt <= s1.t) {
          const k = hold((renderAt - s0.t) / span, 0, 1);
          tx = mix(x0, x1, k);
          ty = mix(y0, y1, k);
          th = mix(s0.h, s1.h, k);
          tf = s0.f + gap(s0.f, s1.f) * k;
          tv = mix(s0.v, s1.v, k);
          tno = mix(s0.no, s1.no, k);
          tti = mix(s0.ti, s1.ti, k);
          tst = mix(s0.st, s1.st, k);
        } else {
          // 패킷이 살짝 늦을 때 최대 150ms까지만 속도로 외삽
          const extra = Math.min(EXTRAP_MAX, renderAt - s1.t);
          const vx = (x1 - x0) / span, vy = (y1 - y0) / span;
          const speedCap = Math.max(s1.v, 1.5) * 1.25;
          const vMag = Math.hypot(vx, vy);
          const scale = vMag > speedCap && vMag > 0 ? speedCap / vMag : 1;
          tx = x1 + vx * scale * extra;
          ty = y1 + vy * scale * extra;
          th = s1.h;
          tf = s1.f;
          tv = s1.v * Math.max(0, 1 - extra / EXTRAP_MAX);
          tno = s1.no; tti = s1.ti; tst = s1.st;
        }
      }

      const prevH = p.h;
      const isCar = p.act === "drive" && p.car >= 0;
      const rate = isCar ? 20 : 14;
      p.x = drift(p.x, tx, rate, dt);
      p.y = drift(p.y, ty, rate, dt);
      p.h = drift(p.h, th, 16, dt);
      p.face += gap(p.face, tf) * (1 - Math.exp(-(isCar ? 18 : 15) * dt));
      p.turn = Math.PI - p.face;
      p.carSpeed = drift(p.carSpeed, tv, 12, dt);
      p.speed = drift(p.speed, isCar || p.act === "ride" ? 0 : tv, 10, dt);

      if (isCar) {
        // 바퀴 구름 & 언덕 기울기 보간 (상대가 기울기를 안 보냈으면 바닥 높이로 보조 추정)
        p.rolled = (p.rolled + (p.carRev ? -1 : 1) * p.carSpeed * dt + 1000) % 1000;
        let goalNo = tno, goalTi = tti;
        if (!goalNo && !goalTi && p.car < SHAPE.length && this.tour.footing) {
          const body = SHAPE[p.car], ux = Math.sin(p.face), uy = Math.cos(p.face);
          const hf = this.tour.footing.floor(p.x + ux * body.front, p.y + uy * body.front, p.h + 0.5).h;
          const hr = this.tour.footing.floor(p.x + ux * body.rear, p.y + uy * body.rear, p.h + 0.5).h;
          if (Math.abs(hf - hr) < body.base * 0.55) goalNo = hold(Math.atan2(hf - hr, body.base), -0.6, 0.6);
        }
        p.nose = drift(p.nose, goalNo, 18, dt);
        p.lean = drift(p.lean, goalTi, 16, dt);
        p.tilt = p.car === BIKE ? 0 : p.lean;
        p.steer = drift(p.steer, tst, 14, dt);
      }

      // 동작 애니메이션 블렌드
      p.still += dt;
      if (!isCar && p.act !== "ride" && p.act !== "board") p.step += Math.min(18, p.speed * 3.1) * dt;
      p.air = drift(p.air, p.act === "jump" ? 1 : 0, 14, dt);
      p.vh = (p.h - prevH) / Math.max(dt, 0.01);
      p.ride = drift(p.ride, p.act === "board" ? 1 : 0, 12, dt);
      p.aim = drift(p.aim, p.act === "aim" ? 0.9 : 0, 12, dt);
      p.brace = p.aim;
      p.kick = drift(p.kick, p.act === "hit" ? 0.85 : 0, 16, dt);
      // 비 오는 날 야외 도보 친구만 우산을 쓰고 실내·퀵보드·오토바이·조준 중에는 접는다
      p.luck[1] = (p.room || isCar || p.act === "ride" || p.act === "board" || p.act === "aim" || p.act === "hit") ? 0.95 : ((p.slot * 0.23) % 0.85);
      if (isCar && p.car === BIKE) {
        const pose = bikePose(p.nose, p.lean, p.carSpeed, 0);
        p.sit = pose.sit;
        p.hands = pose.hands;
      } else if (p.act === "ride" && p.car === BIKE) {
        const drv = p.ridingDriver ? this.peers.get(p.ridingDriver) : null;
        const pose = bikePose(drv?.nose || 0, drv?.lean || 0, drv?.carSpeed || 0, 0.46);
        p.sit = pose.sit;
        p.hands = null;
      } else {
        p.sit = null;
        p.hands = null;
      }
    }
  }

  // ── 경량 렌더링 (실제 차는 Garage, 사람은 People 공유 · 텍스처 0) ──

  // tour-drive.js의 Cars.move(..., extra)와 Cars.paint(eye, dt, extra)에 넘길 친구 차 + 공유 주차 차량 목록
  cars(eye) {
    this.carList.length = 0;
    if (!this.peers.size && !this.parked.size) return null;
    const cap = this.cap;
    const ranked = [...this.peers.values()]
      .filter((p) => !p.room && p.act === "drive" && p.car >= 0 && p.car < SHAPE.length)
      .map((p) => [Math.hypot(p.x - eye.x, p.y - eye.y), p])
      .sort((a, b) => a[0] - b[0]);

    for (const [far, p] of ranked) {
      if (this.carList.length >= cap) break;
      if (far > 360) continue;
      const ux = Math.sin(p.face), uy = Math.cos(p.face), body = SHAPE[p.car];
      const car = (p.carProxy ||= {
        lane: PEER_LANE, seen: true, exit: null, s: 0, open: [0, 0], dents: [], harm: 0, dwell: 0, rock: null, empty: false, peer: true, shared: null,
      });
      car.kind = p.car;
      car.x = p.x;
      car.y = p.y;
      car.h = p.h;
      car.ux = ux;
      car.uy = uy;
      car.go = p.carRev ? -p.carSpeed : p.carSpeed;
      car.long = body.long;
      car.wide = body.wide;
      car.far = far;
      car.luck = p.carLuck;
      car.rolled = p.rolled;
      car.steer = p.steer;
      car.brake = p.brake;
      car.nose = p.nose;
      car.lean = p.lean;
      car.tilt = p.tilt;
      car.bare = p.car === BIKE;
      car.empty = false;
      car.peer = true;
      car.shared = null;
      car.seen = true;
      this.carList.push(car);
    }

    if (this.parked.size) {
      const parkedList = [...this.parked.values()]
        .map((c) => {
          const [lx, ly] = this.toLocal(c.gx, c.gy);
          c.x = lx; c.y = ly;
          return [Math.hypot(lx - eye.x, ly - eye.y), c];
        })
        .filter(([far]) => far <= PARK_FAR)
        .sort((a, b) => a[0] - b[0]);
      let added = 0;
      for (const [far, c] of parkedList) {
        if (added >= cap) break;
        const ux = Math.sin(c.face), uy = Math.cos(c.face), body = SHAPE[c.kind];
        const car = (c.carProxy ||= {
          lane: PEER_LANE, seen: true, exit: null, s: 0, open: [0, 0], dents: c.dents, harm: c.harm, dwell: 0, rock: null, empty: true, peer: false, shared: c.id,
        });
        car.kind = c.kind;
        car.x = c.x;
        car.y = c.y;
        car.h = c.h;
        car.ux = ux;
        car.uy = uy;
        car.go = 0;
        car.long = body.long;
        car.wide = body.wide;
        car.far = far;
        car.luck = c.luck;
        car.rolled = (c.luck * 9) % 100;
        car.steer = 0;
        car.brake = 0;
        car.nose = c.nose;
        car.lean = c.kind === BIKE ? -0.17 : c.tilt;
        car.tilt = c.kind === BIKE ? 0 : c.tilt;
        car.bare = c.kind === BIKE;
        car.empty = true;
        car.peer = false;
        car.shared = c.id;
        car.seen = true;
        this.carList.push(car);
        added++;
      }
    }
    return this.carList.length ? this.carList : null;
  }

  // tour.js의 paint()에서 People.draw(rows) 앞에 호출: 가까운 친구부터 최대 cap명만 넣는다
  // 같은 실내 칸(로비·승강기·호수·랜드마크 층)에 있는 친구만 실내 패스(indoorRows)로 따로 모아 벽 너머로 비치지 않게 한다
  collect(rows, eye, ahead, zoom) {
    this.rendered = [];
    this.indoorRows = [];
    if (!this.peers.size) return;
    const lowMem = tier.level <= 1; // tier 0 또는 카카오톡 인앱(tier 1)
    const cap = this.cap;
    const myRoom = this.currentRoom();
    const ranked = [...this.peers.values()]
      .map((p) => [Math.hypot(p.x - eye.x, p.y - eye.y), p])
      .sort((a, b) => a[0] - b[0]);

    for (const [far, p] of ranked) {
      if (this.rendered.length >= cap) break;
      if (far > 360 || p.act === "home") continue;
      const peerRoom = p.room || "";
      if (myRoom) {
        if (peerRoom === myRoom) {
          this.rendered.push([far, p]);
          if (far < 0.8 && !this.tour.first && Math.abs(eye.h - p.h - 1.2) < 1.2) continue;
          const near = far * zoom;
          const level = tier.level === 0 ? 2 : lowMem ? (near < 20 ? 1 : 2) : (near < 14 ? 0 : near < 45 ? 1 : 2);
          this.indoorRows.push([p, level, false]);
        } else if (!peerRoom) {
          // 내가 실내에 있을 때 창밖의 야외 친구는 바깥 패스(rows)에만 넣어 창문 너머로만 보이게 한다
          const inFront = (p.x - eye.x) * ahead[0] + (p.y - eye.y) * ahead[1] >= -5;
          if (!inFront) continue;
          if ((p.act === "drive" || p.act === "ride") && p.car >= 0 && p.car !== BIKE) continue;
          const near = far * zoom;
          const level = tier.level === 0 ? 2 : lowMem ? (near < 20 ? 1 : 2) : (near < 14 ? 0 : near < 45 ? 1 : 2);
          rows.push([p, level, tier.level > 0 && far < (lowMem ? 25 : 70)]);
        }
        continue;
      }
      // 내가 야외에 있을 때 실내에 들어간 친구는 벽 너머로 그리지 않는다
      if (peerRoom) continue;

      const inFront = (p.x - eye.x) * ahead[0] + (p.y - eye.y) * ahead[1] >= -5;
      this.rendered.push([far, p]);
      if (!inFront) continue;
      // 닫힌 차 안에 앉아 있는 운전자·동승자는 차체(Garage)만 그려 경량·깔끔하게 유지
      if ((p.act === "drive" || p.act === "ride") && p.car >= 0 && p.car !== BIKE) continue;
      if (far < 0.8 && !this.tour.first && Math.abs(eye.h - p.h - 1.2) < 1.2) continue; // 벽에 밀린 카메라가 친구 머리 속에 들어가면 그리지 않는다

      const near = far * zoom;
      const level = tier.level === 0 ? 2 : lowMem ? (near < 20 ? 1 : 2) : (near < 14 ? 0 : near < 45 ? 1 : 2);
      const shade = tier.level > 0 && far < (lowMem ? 25 : 70);
      rows.push([p, level, shade]);
    }
  }

  keepOutdoor(rows) {
    this.outdoorRows = rows;
  }

  // tour-inside.js의 figure()에서 호출: 같은 실내 칸 친구를 기존 People로 추가 텍스처 0개로 그린다
  indoorDraw(on, mirror = false) {
    if (!this.indoorRows.length) return;
    const { people } = this.tour;
    if (!people) return;
    if (on) {
      for (const [p] of this.indoorRows) p.brolly = false;
      people.draw(this.indoorRows);
      for (const [key, l] of people.lumps) {
        if (key[0] !== "3") l.mesh.layers.enable(HERO_LAYER);
      }
      if (!mirror) people.under.mesh.layers.enable(HERO_LAYER);
    } else {
      for (const l of people.lumps.values()) l.mesh.layers.disable(HERO_LAYER);
      people.under.mesh.layers.disable(HERO_LAYER);
      people.draw(this.outdoorRows || []);
    }
  }

  // 이름표: 기존 tour.js DOM 풀에 얹는다 (최근 5초 말풍선도 HTML로 함께 표시)
  tags(put, eye, mode) {
    if (!this.rendered.length || mode === "home") return;
    const nowMs = performance.now();
    for (const [far, p] of this.rendered) {
      if (far > 260) continue;
      if (this.riding?.driverId === p.id && this.tour.first) continue; // 1인칭 동승 중 운전자 이름표가 시야를 가리지 않게
      const label = p.act === "drive" && p.car >= 0 && RIDES[p.car] ? RIDES[p.car].name : ACT_LABEL[p.act] || "";
      const note = label ? (far > 8 ? `${label} · ${metres(far)}` : label) : far > 18 ? metres(far) : "";
      const high = p.h + (p.act === "ride" ? 2.55 : p.act === "drive" && p.car >= 0 && SHAPE[p.car] ? SHAPE[p.car].tall + 0.65 : 2.12);
      const b = !this.muted.has(p.who || p.id) ? this.bubbles.get(p.id) : null;
      const chat = b && nowMs < b.until ? b.text : "";
      put(`mp_${p.id}`, p.x, p.y, high, p.name, note, "peer", -0.8 + far / 1e4, chat);
    }
  }

  // 레이더 점 목록
  radar() {
    if (!this.peers.size) return null;
    const out = [];
    for (const p of this.peers.values()) out.push({ x: p.x, y: p.y, color: p.color, face: p.face });
    return out;
  }

  dispose() {
    this.disposed = true;
    this.closeChat();
    clearTimeout(this.retryTimer);
    clearTimeout(this.reloadTimer);
    this.stop.abort();
    for (const el of [this.chatBtn, this.chatFeed, this.chatBack, this.chatBox]) el?.remove();
    this.chatBtn = this.chatFeed = this.chatBack = this.chatBox = this.chatList = this.chatInput = null;
    this.riding = null;
    this.nearRide = null;
    this.nearPark = null;
    this.passenger = null;
    const ws = this.ws;
    this.ws = null;
    if (ws) { try { ws.close(1000, "dispose"); } catch { /* noop */ } }
    this.peers.clear();
    this.parked.clear();
    this.chatLog = [];
    this.bubbles.clear();
    this.muted.clear();
    this.chatSpeakers.clear();
    this.rendered = [];
    this.indoorRows = [];
    this.outdoorRows = [];
    this.carList = [];
  }
}
