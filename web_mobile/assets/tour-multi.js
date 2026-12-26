// 3D 임장 멀티플레이 1단계: 초대 링크 방 입장, 근접(AOI) 동기화, 부드러운 보간, 자동 재연결, 카카오톡 경량 렌더링.
// 멀티플레이를 켜지 않으면 소켓·타이머·3D 메시를 전혀 만들지 않아 싱글플레이와 완전히 똑같이 동작한다.
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshLambertMaterial } from "./vendor/three.js?v=188c";
import { dressed } from "./tour-look.js?v=20261226inside2";
import { tier } from "./tour-tier.js?v=20261226inside2";
import { HOME } from "./tour-tiles.js?v=20261226inside2";

const ROOM_RE = /^[A-Za-z0-9_-]{8,32}$/;
const NAME_KEY = "tour-mp-name";
const LOOK_KEY = "tour-mp-look";
const SEND_FAST = 0.1; // 이동·동작 중 10Hz
const SEND_IDLE = 1.0; // 정지 시 1Hz 하트비트
const INTERP_DELAY = 0.11; // 패킷 지터 흡수 버퍼(초)
const EXTRAP_MAX = 0.15; // 최대 외삽 시간(초)
const SNAP_DIST = 25; // 이보다 멀리 튀면 보간 대신 즉시 이동(m)
const STALE_CLEAR = 2.0; // 연결 끊김 뒤 유령 아바타 정리 유예(초)
const SILENT = 45; // 서버는 20초마다 말을 건다. 이만큼 조용하면 와이파이가 바뀌어 죽은 줄로 보고 다시 잇는다(초)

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
  board: "퀵보드",
  drone: "드론",
  home: "집 구경",
};
const CAR_DIM = [
  [1.82, 1.44, 4.55], [1.94, 1.68, 4.72], [1.96, 1.92, 5.05], [1.62, 1.56, 3.62],
  [1.82, 1.46, 4.62], [2.05, 2.35, 5.35], [2.48, 3.05, 10.6], [0.76, 1.12, 2.05],
  [1.94, 1.24, 4.52], [2.04, 1.14, 4.78], [1.86, 1.28, 4.52], [1.92, 1.26, 4.62],
];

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
  const validAt = validTile && Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) <= 1000 && Math.abs(y) <= 1000 ? [x, y] : null;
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

// 운전 중인 친구를 가볍게 표시할 공유 저폴리곤 차체(박스 2개 = 24삼각형, 텍스처 0)
function boxVerts(cx, cy, cz, sx, sy, sz) {
  const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
  const faces = [
    [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]],
    [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]],
    [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]],
    [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]],
    [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]],
    [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]],
  ];
  const pos = [], norm = [];
  for (const [a, b, c, d, n] of faces) {
    for (const v of [a, b, c, a, c, d]) { pos.push(...v); norm.push(...n); }
  }
  return { pos, norm };
}

function peerCarGeometry() {
  const low = boxVerts(0, 0.36, 0, 1, 0.44, 1);
  const top = boxVerts(0, 0.72, 0.06, 0.82, 0.36, 0.54);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([...low.pos, ...top.pos]), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array([...low.norm, ...top.norm]), 3));
  return g;
}

function makeCid() {
  const bytes = new Uint8Array(12);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  return [...bytes].map((b) => chars[b & 63]).join("");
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
    this.rendered = [];
    this.slotSeq = 0;
    this.lastSend = 0;
    this.lastSentKey = "";
    this.retryTimer = 0;
    this.retryStep = 0;
    this.dropAt = 0;
    this.heardAt = 0;
    this.disposed = false;
    this.carMesh = null;
    this.carMat = null;
    this.mat4 = new Matrix4();
    this.tmpColor = new Color();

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

  get active() { return this.status !== "off" || this.peers.size > 0; }

  get cap() { return PEER_CAP[tier.level] ?? 6; }

  start() {
    if (this.room) this.connect(false);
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
      }
    }
    return u.toString();
  }

  open() {
    this.tour.hud.sheet(this.sheetHtml(), "multi");
  }

  refreshSheet() {
    if (this.tour.hud.sheetName !== "multi") return;
    const focused = document.activeElement?.classList.contains("tour-mp-input");
    if (focused) return;
    this.tour.hud.sheet(this.sheetHtml(), "multi");
  }

  sheetHtml() {
    const { status, room, roomCount, name, peers } = this;
    const stateText = { off: "혼자 걷는 중", connecting: "방에 연결 중…", on: "연결됨", reconnecting: "다시 연결 중 (혼자 계속 걷기)" }[status];
    const url = room ? this.inviteUrl() : "";
    const me = this.tour.me;
    const list = [...peers.values()]
      .map((p) => ({ p, d: me ? Math.hypot(p.x - me.x, p.y - me.y) : 0 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, this.cap);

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
          <p class="tour-mp-hint">초대 링크를 받은 친구만 이 방에 들어올 수 있어요. 가까이(320m) 있는 친구가 보입니다.</p>
          <div class="tour-mp-url">${safe(url)}</div>
          <div class="tour-mp-actions">
            <button type="button" class="tour-mp-btn pri" data-mp="copy">초대 링크 복사</button>
            ${status === "reconnecting" ? `<button type="button" class="tour-mp-btn" data-mp="retry">지금 재연결</button>` : ""}
            <button type="button" class="tour-mp-btn out" data-mp="leave">방 나가기</button>
          </div>
        </div>
        <h3>근처 친구 (${list.length} / 최대 표시 ${this.cap}명)</h3>
        ${list.length
          ? `<ul class="tour-mp-list">${list.map(({ p, d }) => `<li><i style="background:${p.color}"></i><b>${safe(p.name)}</b><span>${safe(ACT_LABEL[p.act] || "")}</span><em class="num">${metres(d)}</em></li>`).join("")}</ul>`
          : `<p class="tour-mp-empty">아직 320m 안에 있는 친구가 없어요. 링크를 공유해 불러 보세요.</p>`}
      ` : `
        <div class="tour-mp-card">
          <p class="tour-mp-hint">초대 링크를 만들어 친구에게 보내면 같은 서울 지도에서 서로의 위치와 동작을 보며 걸을 수 있어요.</p>
          <button type="button" class="tour-mp-btn pri wide" data-mp="create">초대 링크 만들기</button>
        </div>
      `}
    </div>`;
  }

  async onAction(action) {
    const { hud } = this.tour;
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
    const url = `${proto}//${location.host}/ws/tour/${encodeURIComponent(this.room)}?cid=${encodeURIComponent(this.cid)}`;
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
      this.peers.clear();
      this.rendered = [];
      if (this.carMesh) this.carMesh.visible = false;
      this.status = "on";
      this.lastSend = 0;
      this.lastSentKey = "";
      this.syncBadge();
      ws.send(JSON.stringify({ t: "hello", name: this.name, look: this.look, cap: this.cap }));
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
    clearTimeout(this.retryTimer);
    this.retryTimer = 0;
    this.retryStep = 0;
    this.room = null;
    this.selfId = null;
    this.roomCount = 0;
    this.status = "off";
    const ws = this.ws;
    this.ws = null;
    if (ws) { try { ws.close(1000, "leave"); } catch { /* noop */ } }
    this.peers.clear();
    this.rendered = [];
    if (this.carMesh) this.carMesh.visible = false;
    if (clearUrl && new URLSearchParams(location.search).has("room")) {
      const u = new URL(location.href);
      for (const k of ["room", "t", "x", "y"]) u.searchParams.delete(k);
      try { history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch { /* noop */ }
    }
    this.syncBadge();
    this.refreshSheet();
  }

  syncBadge() {
    const { root } = this.tour;
    root.dataset.mp = this.status;
    const btn = root.querySelector('[data-do="multi"]');
    if (!btn) return;
    btn.classList.toggle("mp-on", this.status === "on");
    btn.classList.toggle("mp-wait", this.status === "connecting" || this.status === "reconnecting");
    btn.dataset.mpPeers = String(this.peers.size);
    const label = btn.lastElementChild;
    if (label) label.textContent = this.status === "on" ? `같이 ${Math.max(1, this.roomCount)}` : this.status === "reconnecting" ? "재연결" : "같이";
  }

  // ── 수신 처리 ─────────────────────────────────────────────

  onMessage(msg) {
    const now = this.heardAt = performance.now() * 0.001;
    switch (msg.t) {
      case "ping":
        if (this.ws?.readyState === 1) this.ws.send('{"t":"pong"}');
        break;
      case "welcome":
        this.selfId = msg.id;
        this.roomCount = msg.count || 1;
        this.syncBadge();
        this.refreshSheet();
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
        if (this.peers.delete(msg.id)) {
          this.syncBadge();
          this.refreshSheet();
        }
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
    const [lx, ly] = this.toLocal(gx, gy);

    let p = this.peers.get(msg.id);
    if (!p) {
      const slot = this.slotSeq++;
      const lookIdx = Number.isInteger(msg.look) ? msg.look : slot & 15;
      const look = makeLook(slot, lookIdx);
      p = {
        id: msg.id,
        slot,
        lookIdx,
        color: ACCENTS[lookIdx % ACCENTS.length],
        name: typeof msg.name === "string" ? msg.name : "친구",
        look,
        size: look.size,
        luck: [0.5, 0.5, 0.5, 0],
        // 보간 상태 (로컬 씬 좌표)
        x: lx, y: ly, h, face: f, turn: Math.PI - f, speed: v,
        step: (slot * 1.7) % 6.28, still: slot * 3,
        air: 0, vh: 0, ride: 0, bank: 0, aim: 0, brace: 0, kick: 0, side: 0, sit: null,
        act, car,
        gx, gy,
        snaps: [{ t: now, gx, gy, h, f, v, act, car }],
        seenAt: now,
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
    const jumped = prev && Math.hypot(gx - prev.gx, gy - prev.gy) > SNAP_DIST;
    p.gx = gx;
    p.gy = gy;
    p.act = act;
    p.car = car;
    p.seenAt = now;
    if (jumped) {
      p.snaps = [{ t: now, gx, gy, h, f, v, act, car }];
      p.x = lx;
      p.y = ly;
      p.h = h;
      p.face = f;
      p.turn = Math.PI - f;
      p.speed = v;
    } else {
      p.snaps.push({ t: now, gx, gy, h, f, v, act, car });
      if (p.snaps.length > 5) p.snaps.shift();
    }
  }

  // ── 송신 · 매 프레임 보간 ─────────────────────────────────

  currentAction() {
    const { tour } = this;
    if (tour.mode === "drone") return "drone";
    if (tour.mode === "home") return "home";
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
    const c = wheel?.driving && wheel.car ? wheel.car.kind : -1;
    const x = Math.round(gx * 100) / 100;
    const y = Math.round(gy * 100) / 100;
    const h = Math.round(me.h * 100) / 100;
    const f = Math.round(Math.atan2(Math.sin(me.face), Math.cos(me.face)) * 1000) / 1000;
    const v = Math.round(hold(me.speed || 0, 0, 85) * 100) / 100;
    const key = `${Math.round(x * 10)},${Math.round(y * 10)},${Math.round(h * 10)},${Math.round(f * 20)},${a},${c}`;
    const moved = key !== this.lastSentKey;
    const wait = moved ? SEND_FAST : SEND_IDLE;
    if (!force && now - this.lastSend < wait) return;
    this.lastSend = now;
    this.lastSentKey = key;
    this.ws.send(JSON.stringify({ t: "u", x, y, h, f, v, a, c }));
  }

  tick(dt) {
    if (!this.active) return;
    const now = performance.now() * 0.001;

    if (this.status === "on" && now - this.heardAt > SILENT) {
      this.dropAt = now;
      this.retryStep = 1;
      this.connect(true);
    }
    if (this.status === "on") this.sendState(false);
    else if (this.status === "reconnecting" && this.dropAt && now - this.dropAt > STALE_CLEAR && this.peers.size) {
      this.peers.clear();
      this.rendered = [];
      if (this.carMesh) this.carMesh.visible = false;
      this.syncBadge();
    }

    const renderAt = now - INTERP_DELAY;
    for (const p of this.peers.values()) {
      const snaps = p.snaps;
      if (!snaps.length) continue;

      let tx, ty, th, tf, tv;
      if (snaps.length === 1 || renderAt <= snaps[0].t) {
        const s = snaps[0];
        [tx, ty] = this.toLocal(s.gx, s.gy);
        th = s.h; tf = s.f; tv = s.v;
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
        }
      }

      const prevH = p.h;
      const rate = p.act === "drive" ? 18 : 14;
      p.x = drift(p.x, tx, rate, dt);
      p.y = drift(p.y, ty, rate, dt);
      p.h = drift(p.h, th, 16, dt);
      p.face += gap(p.face, tf) * (1 - Math.exp(-15 * dt));
      p.turn = Math.PI - p.face;
      p.speed = drift(p.speed, p.act === "drive" ? 0 : tv, 10, dt);

      // 동작 애니메이션 블렌드
      p.still += dt;
      if (p.act !== "drive" && p.act !== "board") p.step += Math.min(18, p.speed * 3.1) * dt;
      p.air = drift(p.air, p.act === "jump" ? 1 : 0, 14, dt);
      p.vh = (p.h - prevH) / Math.max(dt, 0.01);
      p.ride = drift(p.ride, p.act === "board" ? 1 : 0, 12, dt);
      p.aim = drift(p.aim, p.act === "aim" ? 0.9 : 0, 12, dt);
      p.brace = p.aim;
      p.kick = drift(p.kick, p.act === "hit" ? 0.85 : 0, 16, dt);
      p.sit = p.act === "drive" ? { k: 1, hip: [0, 0.72, 0], tilt: [0.05, 0], feet: [] } : null;
    }
  }

  // ── 경량 렌더링 (People 공유 + 운전 차체 지연 생성) ─────────

  ensureCarMesh() {
    if (this.carMesh) return this.carMesh;
    const mat = this.carMat = new MeshLambertMaterial({ color: 0xffffff });
    const mesh = this.carMesh = new InstancedMesh(peerCarGeometry(), mat, PEER_CAP[3]);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.visible = false;
    this.tour.scene.add(mesh);
    return mesh;
  }

  // tour.js의 paint()에서 People.draw(rows) 앞에 호출: 가까운 친구부터 최대 cap명만 넣는다
  collect(rows, eye, ahead, zoom) {
    this.rendered = [];
    if (!this.peers.size) {
      if (this.carMesh) this.carMesh.visible = false;
      return;
    }
    const lowMem = tier.level <= 1; // tier 0 또는 카카오톡 인앱(tier 1)
    const cap = this.cap;
    const ranked = [...this.peers.values()]
      .map((p) => [Math.hypot(p.x - eye.x, p.y - eye.y), p])
      .sort((a, b) => a[0] - b[0]);

    let cars = 0;
    for (const [far, p] of ranked) {
      if (this.rendered.length >= cap) break;
      if (far > 360 || p.act === "home") continue;
      const inFront = (p.x - eye.x) * ahead[0] + (p.y - eye.y) * ahead[1] >= -5;
      this.rendered.push([far, p]);
      if (!inFront) continue;

      if (p.act === "drive") {
        const mesh = this.ensureCarMesh();
        const [w, h, l] = CAR_DIM[p.car >= 0 && p.car < CAR_DIM.length ? p.car : 0];
        const cos = Math.cos(p.face), sin = Math.sin(p.face);
        this.mat4.set(
          cos * w, 0, -sin * l, p.x,
          0, h, 0, p.h,
          sin * w, 0, cos * l, -p.y,
          0, 0, 0, 1,
        );
        mesh.setMatrixAt(cars, this.mat4);
        this.tmpColor.set(p.color);
        mesh.setColorAt(cars, this.tmpColor);
        cars++;
        if (p.car !== 7) continue; // 오토바이(7)가 아니면 차체만 그려 경량 유지
      }

      const near = far * zoom;
      const level = tier.level === 0 ? 2 : lowMem ? (near < 20 ? 1 : 2) : (near < 14 ? 0 : near < 45 ? 1 : 2);
      const shade = tier.level > 0 && far < (lowMem ? 25 : 70);
      rows.push([p, level, shade]);
    }

    if (this.carMesh) {
      this.carMesh.count = cars;
      this.carMesh.visible = cars > 0;
      if (cars > 0) {
        this.carMesh.instanceMatrix.needsUpdate = true;
        if (this.carMesh.instanceColor) this.carMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  // 이름표: 기존 tour.js DOM 풀에 얹는다
  tags(put, eye, mode) {
    if (!this.rendered.length || mode === "home") return;
    for (const [far, p] of this.rendered) {
      if (far > 260) continue;
      const note = ACT_LABEL[p.act] ? `${ACT_LABEL[p.act]} · ${metres(far)}` : far > 18 ? metres(far) : "";
      const high = p.h + (p.act === "drive" ? 2.15 : 2.12);
      put(`mp_${p.id}`, p.x, p.y, high, p.name, note, "peer", -0.8 + far / 1e4);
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
    clearTimeout(this.retryTimer);
    this.stop.abort();
    const ws = this.ws;
    this.ws = null;
    if (ws) { try { ws.close(1000, "dispose"); } catch { /* noop */ } }
    this.peers.clear();
    this.rendered = [];
    if (this.carMesh) {
      this.tour.scene?.remove(this.carMesh);
      this.carMesh.geometry.dispose();
      this.carMat?.dispose();
      this.carMesh = this.carMat = null;
    }
  }
}
