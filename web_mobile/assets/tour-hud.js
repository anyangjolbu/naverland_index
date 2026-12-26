// 3D 임장의 조작부: 스틱과 시선, 레이더, 단추, 아래에서 올라오는 창, 건물 위의 이름표.
// 세상은 tour.js가 그리고, 여기서는 화면 위에 얹는 것만 다룬다.
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>'),
  moon: svg('<path d="M19.8 14.2A8.2 8.2 0 0 1 9.8 4.2a8.2 8.2 0 1 0 10 10z"/>'),
  rain: svg('<path d="M7.2 14.6a4 4 0 0 1-.3-8 5.3 5.3 0 0 1 10.1 1.2 3.4 3.4 0 0 1 .3 6.800z"/><path d="M8.600 17.600l-1 2.600M12.600 17.600l-1 2.600M16.600 17.600l-1 2.600"/>'),
  pin: svg('<path d="M12 21s-6.5-5.4-6.5-11a6.5 6.5 0 0 1 13 0c0 5.6-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'),
  drone: svg('<circle cx="5.6" cy="6.6" r="2.6"/><circle cx="18.4" cy="6.6" r="2.6"/><circle cx="5.6" cy="17.4" r="2.6"/><circle cx="18.4" cy="17.4" r="2.6"/><path d="M7.6 8.5l2.6 2M16.4 8.5l-2.6 2M7.6 15.5l2.6-2M16.4 15.5l-2.6-2"/><rect x="10" y="10" width="4" height="4" rx="1"/>'),
  board: svg('<circle cx="5.4" cy="18.6" r="2.2"/><circle cx="18.8" cy="18.6" r="2.2"/><path d="M12.6 3.6h3.1l2.6 12.8M7.6 18.6h5.6c1.9 0 2.4-2.2 5.1-2.2"/>'),
  jump: svg('<path d="M12 17V5M7 10l5-5 5 5M6 20.5h12"/>'),
  fist: svg('<path d="M5.2 11.6V8.9a1.75 1.75 0 0 1 3.5 0V7.4a1.75 1.75 0 0 1 3.5 0v.7a1.75 1.75 0 0 1 3.4 0v1a1.7 1.7 0 0 1 3.300.5v4.300c0 3.700-2.500 6.300-6.200 6.300h-1.700c-3.500 0-5.800-2.300-5.800-5.700z"/><path d="M8.700 8.900v2.400M12.200 8.100v3.200M15.600 9.100v2.200M5.200 11.600h6.200a2 2 0 0 1 0 4H9.600"/>'),
  gun: svg('<path d="M2.800 6.800h18v4.300h-8.200l-1.300 3.200H8.400L7 19.200H3.200l1.600-7.300-2-1.600z"/><path d="M8.400 14.300l1.200-3.200"/>'),
  aim: svg('<circle cx="12" cy="12" r="6.200"/><path d="M12 2.800v5M12 16.200v5M2.800 12h5M16.200 12h5"/>'),
  lean: svg('<rect x="7.500" y="3" width="9" height="18" rx="2.200"/><path d="M3.800 8.500a8 8 0 0 0 0 7M20.200 8.500a8 8 0 0 1 0 7"/>'),
  eye: svg('<path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  person: svg('<circle cx="12" cy="6.2" r="3"/><path d="M5.6 20.4v-2.2a4.6 4.6 0 0 1 4.6-4.6h3.6a4.6 4.6 0 0 1 4.6 4.6v2.2"/>'),
  peers: svg('<circle cx="9" cy="7.5" r="2.7"/><path d="M3.6 19.6v-1.8a4 4 0 0 1 4-4h2.8a4 4 0 0 1 4 4v1.8"/><circle cx="16.8" cy="8.5" r="2.1"/><path d="M16.5 13.8a3.4 3.4 0 0 1 3.9 3.4v2.4"/>'),
  lift: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9.4 10L12 7.2l2.6 2.8M9.4 14l2.6 2.8 2.6-2.8"/>'),
  car: svg('<path d="M4.200 16.500v-3.600l1.900-5A2.200 2.200 0 0 1 8.200 6.500h7.600a2.200 2.200 0 0 1 2.100 1.400l1.900 5v3.600"/><path d="M3.400 12.900h17.200M3.400 12.900v5.200h3v-1.600h11.200v1.600h3v-5.200M6.800 14.900h1.600M15.600 14.900h1.600"/>'),
  bike: svg('<circle cx="5.200" cy="16.800" r="3"/><circle cx="18.800" cy="16.800" r="3"/><path d="M5.200 16.800l3.600-5.300h6l2 5.300h-5.200l-2.800-5.300M14.800 11.500l-1.300-4.300h-2.700M14.800 11.500l4 5.300"/>'),
  door: svg('<path d="M10 4H6.500A1.500 1.500 0 0 0 5 5.500v13A1.500 1.500 0 0 0 6.500 20H10M14.500 8l4 4-4 4M18.500 12H9.500"/>'),
  horn: svg('<path d="M4 10v4h3l7 4.500v-13L7 10zM17.500 9.200a4 4 0 0 1 0 5.600M19.800 6.800a7.400 7.400 0 0 1 0 10.400"/>'),
  free: svg('<path d="M4 12a8 8 0 1 0 2.600-5.900M4 4.500v4.200h4.200"/><path d="M12 8.500v3.800l2.600 1.600"/>'),
  gas: svg('<path d="M6 14l6-6 6 6M6 19.500l6-6 6 6"/>'),
  brake: svg('<circle cx="12" cy="12" r="5.600"/><path d="M4.600 5.800a9.600 9.600 0 0 0 0 12.400M19.400 5.800a9.600 9.600 0 0 1 0 12.400M12 9.300v3M12 14.800v.100"/>'),
  up: svg('<path d="M6 15l6-6 6 6"/>'),
  down: svg('<path d="M6 9l6 6 6-6"/>'),
  play: svg('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
  stop: svg('<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/>'),
};

export const minutes = (long) => Math.max(1, Math.round(long / 67)); // 사이트의 다른 화면과 같은 걸음: 1분에 67m
export const metres = (long) => (long < 1000 ? `${Math.round(long / 10) * 10}m` : `${(long / 1000).toFixed(1)}km`);
export const clock = (minute) => `${Math.floor(minute / 60)}:${String(Math.floor(minute % 60)).padStart(2, "0")}`;
const safe = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// ── 손가락, 마우스, 자판 ────────────────────────────────────

const REACH = 54, NEAR = 84; // 스틱을 끝까지 민 거리, 드론에서 스틱을 잡은 것으로 치는 거리(px)

export class Pad {
  // button: 때리기(쏘기) 단추. 누른 채 밀면 시선도 같이 돈다. onTap(x, y, touch)의 touch는 마우스가 아니라 손가락인지
  constructor(view, base, button, { onTap, onKey }) {
    this.view = view;
    this.base = base;
    this.onTap = onTap;
    this.zone = ""; // 스틱을 받는 자리. half: 왼쪽 아래 어디든(걷기), ring: 보이는 스틱 둘레만(드론), 비면 스틱이 없다
    this.stick = { x: 0, y: 0, power: 0 };
    this.moved = { x: 0, y: 0 }; // 아직 쓰지 않은 시선 움직임(px)
    this.pinch = 1;
    this.pan = { x: 0, y: 0 };
    this.looking = this.touched = 0; // 마지막으로 시선을 돌린 때, 마지막으로 만진 때
    this.turned = { x: 0, y: 0 }; // 폰을 돌린 만큼(라디안). tour-gaze.js가 쌓는다
    this.trigger = false; // 때리기를 누르고 있는지
    this.sight = false; // 마우스 오른쪽 단추로 당겨 보고 있는지
    this.mute = false; // 다음 누름을 흘려보낼지
    this.caught = false; // 마우스를 붙잡고 있는지. 그동안 누르는 것은 tour-gaze.js가 읽는다
    this.pulled = 0; // 아직 쓰지 않은 때리기 누름
    this.fingers = new Map();
    this.keys = new Set();
    this.pedals = { gas: 0, brake: 0 }; // 누르고 있는 가속과 브레이크 단추
    this.stop = new AbortController();
    const on = (target, type, run, options = {}) => target.addEventListener(type, run, { signal: this.stop.signal, ...options });
    on(view, "pointerdown", (e) => this.down(e));
    on(view, "pointermove", (e) => this.move(e));
    for (const type of ["pointerup", "pointercancel"]) on(view, type, (e) => this.up(e, type === "pointerup"));
    on(view, "wheel", (e) => { e.preventDefault(); this.pinch *= Math.exp(e.deltaY * 0.0011); this.touched = performance.now(); }, { passive: false });
    on(view, "contextmenu", (e) => e.preventDefault());
    for (const type of ["gesturestart", "gesturechange"]) on(document, type, (e) => e.preventDefault(), { passive: false });
    on(button, "pointerdown", (e) => {
      if (e.button) return;
      try { button.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ }
      this.grab = { id: e.pointerId, x: e.clientX, y: e.clientY };
      this.pull(true);
    });
    on(button, "pointermove", (e) => {
      const g = this.grab, dx = e.clientX - g?.x, dy = e.clientY - g?.y;
      if (g?.id !== e.pointerId) return;
      this.moved.x += dx;
      this.moved.y += dy;
      if (Math.hypot(dx, dy) > 0.5) this.looking = this.touched = performance.now();
      Object.assign(g, { x: e.clientX, y: e.clientY });
    });
    for (const type of ["pointerup", "pointercancel"]) on(button, type, (e) => { if (this.grab?.id === e.pointerId) this.pull(false); });
    on(button, "contextmenu", (e) => e.preventDefault());
    for (const b of view.parentElement.querySelectorAll("[data-pedal]")) { // 손가락이 단추 밖으로 조금 밀려나도 놓치지 않는다
      const { pedal } = b.dataset, press = (down) => { this.pedals[pedal] = down; b.classList.toggle("held", !!down); this.touched = performance.now(); };
      on(b, "pointerdown", (e) => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ } press(1); });
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) on(b, type, () => press(0));
      on(b, "contextmenu", (e) => e.preventDefault());
    }
    const MOVE = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"];
    on(window, "keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName) && e.code !== "Escape") return;
      this.touched = performance.now();
      if (MOVE.includes(e.code)) { this.keys.add(e.code); e.preventDefault(); } else if (e.code === "KeyQ") { if (!e.repeat) this.pull(true); } else if (e.code === "Space" && this.keys.add("Space") && e.repeat) e.preventDefault(); else if (!e.repeat && onKey(e.code)) e.preventDefault();
    });
    on(window, "keyup", (e) => { this.keys.delete(e.code); if (e.code === "KeyQ") this.pull(false); });
    on(window, "blur", () => this.letGo());
  }

  letGo() {
    this.keys.clear();
    this.fingers.clear();
    this.pull(false);
    this.pulled = 0;
    this.pedals.gas = this.pedals.brake = 0;
    for (const b of this.view.parentElement.querySelectorAll("[data-pedal].held")) b.classList.remove("held");
    this.rest();
  }

  pull(on) {
    this.trigger = on;
    if (on) { this.pulled++; this.touched = performance.now(); } else this.grab = null;
  }

  rest() {
    this.held = null;
    Object.assign(this.stick, { x: 0, y: 0, power: 0 });
    this.base.classList.remove("on");
    this.base.style.cssText = "";
    this.base.firstElementChild.style.transform = "";
  }

  down(e) {
    if (this.caught || (e.pointerType === "mouse" && e.button > 1)) return;
    try { this.view.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ }
    this.touched = performance.now();
    const { clientWidth: w, clientHeight: h } = this.view, both = this.zone === "ring" && [...this.fingers.values()].some((o) => this.touched - o.at < 120 && o.far < 9);
    if (both && this.held) { this.held.stick = false; this.rest(); } // 거의 같이 닿은 두 손가락은 하나가 스틱에 걸쳐도 벌리려는 것이다
    const left = !both && !this.held && e.pointerType !== "mouse" && this.onStick(e.clientX, e.clientY, w, h);
    const f = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: this.touched, far: 0, stick: left, side: e.button === 1 || e.shiftKey };
    this.fingers.set(e.pointerId, f);
    if (!left) return;
    this.held = f;
    f.cx = Math.max(90, Math.min(w * 0.5, e.clientX)); // 왼쪽 끝에서는 뒤로 가기 손짓과 겹치므로 가운데를 안쪽에 둔다
    f.cy = Math.min(h - 78, e.clientY);
    this.base.classList.add("on");
    this.base.style.left = `${f.cx}px`;
    this.base.style.top = `${f.cy}px`;
    this.push(f);
  }

  onStick(x, y, w, h) {
    if (this.zone === "half") return x < w * (w > h ? 0.42 : 0.5) && y > h * (w > h ? 0.35 : 0.52);
    if (this.zone !== "ring") return false;
    const r = this.base.getBoundingClientRect(); // PC에서는 감춰져 있어 폭이 0이다
    return r.width > 0 && Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < NEAR;
  }

  push(f) {
    let dx = f.x - f.cx, dy = f.y - f.cy;
    const l = Math.hypot(dx, dy);
    if (l > REACH * 1.35) { f.cx += dx * (1 - (REACH * 1.35) / l); f.cy += dy * (1 - (REACH * 1.35) / l); this.base.style.left = `${f.cx}px`; this.base.style.top = `${f.cy}px`; dx = f.x - f.cx; dy = f.y - f.cy; } // 멀리 밀면 받침이 따라온다
    const power = Math.min(1, l / REACH), n = l || 1;
    Object.assign(this.stick, { x: (dx / n) * power, y: (-dy / n) * power, power: power < 0.16 ? 0 : power });
    this.base.firstElementChild.style.transform = `translate(${(dx / n) * power * REACH}px, ${(dy / n) * power * REACH}px)`;
  }

  move(e) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y, others = [...this.fingers.values()].filter((o) => o !== f && !o.stick);
    this.touched = performance.now();
    if (!f.stick && others.length) { // 두 손가락: 벌리면 멀어지고 밀면 옮긴다
      const [o] = others, was = Math.hypot(f.x - o.x, f.y - o.y), now = Math.hypot(e.clientX - o.x, e.clientY - o.y);
      if (was > 20 && now > 20) this.pinch *= was / now;
      this.pan.x += dx / 2;
      this.pan.y += dy / 2;
    } else if (!f.stick) {
      if (f.side) { this.pan.x += dx; this.pan.y += dy; } else { this.moved.x += dx; this.moved.y += dy; }
      if (Math.hypot(dx, dy) > 0.5) this.looking = this.touched;
    }
    f.x = e.clientX;
    f.y = e.clientY;
    f.far = Math.max(f.far, Math.hypot(f.x - f.x0, f.y - f.y0));
    if (f.stick) this.push(f);
  }

  up(e, real) {
    const f = this.fingers.get(e.pointerId), { mute } = this;
    this.fingers.delete(e.pointerId);
    this.mute = false;
    if (!f) return;
    if (f === this.held) this.rest();
    if (real && !mute && f.far < 9 && performance.now() - f.at < 320 && !(f.stick && (this.zone === "ring" || this.fingers.size))) this.onTap(f.x, f.y, e.pointerType !== "mouse");
  }

  // 스틱과 자판을 합친 나아갈 방향
  want() {
    const k = (...codes) => codes.some((c) => this.keys.has(c)), x = k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft"), y = k("KeyW", "ArrowUp") - k("KeyS", "ArrowDown");
    if (!x && !y) return this.stick;
    const l = Math.hypot(x, y);
    return { x: x / l, y: y / l, power: k("ShiftLeft", "ShiftRight") ? 1 : 0.62 };
  }

  // 운전할 때의 조작: steer는 오른쪽이 +, gas와 brake는 0~1, hand는 뒤로 가지 않고 멈추기만 하는 브레이크. 단추를 누르지 않을 때는 스틱을 위아래로 밀어서도 몬다
  drive() {
    const k = (...codes) => +codes.some((c) => this.keys.has(c)), x = k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft"), { stick, pedals } = this, part = (v, from) => Math.min(1, Math.max(0, (v - from) / (0.86 - from))), free = !pedals.gas && !pedals.brake;
    return { steer: x || Math.sign(stick.x) * part(Math.abs(stick.x), 0.1) ** 1.4, gas: Math.max(k("KeyW", "ArrowUp"), pedals.gas, free ? part(stick.y, 0.4) : 0), brake: Math.max(k("KeyS", "ArrowDown"), pedals.brake, free ? part(-stick.y, 0.5) : 0), hand: k("Space") };
  }

  take(name) { // 쌓인 움직임을 가져가고 비운다
    const v = this[name];
    this[name] = { pinch: 1, pulled: 0 }[name] ?? { x: 0, y: 0 };
    return v;
  }

  dispose() { this.stop.abort(); }
}

// ── 화면 ────────────────────────────────────────────────────

// PC의 조작. 처음 내려섰을 때 보이고 H로 다시 연다
const KEYS = [["W A S D", "걷기"], ["Shift", "더 빨리"], ["Space", "점프"], ["마우스", "둘러보기"], ["왼쪽_단추", "때리기, 쏘기"], ["오른쪽_단추", "당겨 보기"], ["휠", "멀리, 가까이"], ["G", "총 꺼내기"], ["R", "퀵보드"], ["E", "탈것 타고 내리기, 엘리베이터"], ["Q", "경적"], ["C", "가운데 집의 조망과 햇빛"], ["V", "1인칭, 3인칭"], ["M T F", "이동, 시간, 드론"], ["Esc", "마우스 꺼내기"], ["H", "이 안내"]];

const PAGE = `
<canvas class="tour-view" tabindex="0" aria-label="3D로 걷는 화면"></canvas>
<div class="tour-tags" aria-hidden="true"></div>
<div class="tour-cross" aria-hidden="true" hidden><i></i><i></i><i></i><i></i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 4l5 5M20 4l-5 5M4 20l5-5M20 20l-5-5"/></svg></div>
<div class="tour-dot" aria-hidden="true"></div>
<div class="tour-hud">
  <button class="tour-radar" data-do="places" aria-label="지도 열기"><canvas></canvas></button>
  <div class="tour-where" aria-live="polite"><b></b><span></span></div>
  <div class="tour-speed" aria-hidden="true" hidden><b class="num"></b><span>km/h</span></div>
  <div class="tour-tools">
    <button data-do="close">${ICON.close}<span>나가기</span></button>
    <button data-do="time" data-key="T">${ICON.sun}<span class="num" data-clock></span></button>
    <button data-do="places" data-key="M">${ICON.pin}<span>이동</span></button>
    <button data-do="drone" data-key="F">${ICON.drone}<span>드론</span></button>
    <button data-do="multi">${ICON.peers}<span>같이</span></button>
    <button data-do="lean" aria-pressed="false" hidden>${ICON.lean}<span>자이로</span></button>
  </div>
  <div class="tour-route" hidden><div><b></b><span class="num"></span></div><button data-do="auto"></button><button data-do="unroute" aria-label="길 안내 끝내기">${ICON.close}</button></div>
  <button class="tour-act" data-do="act" data-key="E" hidden></button>
  <div class="tour-stick" aria-hidden="true"><i></i></div>
  <div class="tour-pad">
    <button data-do="jump" data-key="Space">${ICON.jump}<span>점프</span></button>
    <button data-do="gun" data-key="G" aria-pressed="false">${ICON.gun}<span>총</span></button>
    <button data-do="hit" data-key="Q"></button>
    <button data-do="eye" data-key="V"></button>
    <button data-do="board" data-key="R" aria-pressed="false">${ICON.board}<span>퀵보드</span></button>
  </div>
  <div class="tour-pad tour-wheel">
    <button data-do="exit" data-key="E">${ICON.door}<span>내리기</span></button>
    <button data-do="eye" data-key="V"></button>
    <button data-do="horn" data-key="Q">${ICON.horn}<span>경적</span></button>
    <button data-pedal="gas" data-key="W">${ICON.gas}<span>가속</span></button>
    <button data-pedal="brake" data-key="S">${ICON.brake}<span>브레이크</span></button>
  </div>
  <div class="tour-keys" hidden><dl>${KEYS.map(([keys, what]) => `<div><dt>${keys.split(" ").map((k) => `<kbd>${k.replace("_", " ")}</kbd>`).join("")}</dt><dd>${what}</dd></div>`).join("")}</dl></div>
  <button class="tour-help" data-do="keys"><kbd>H</kbd>조작 안내</button>
  <div class="tour-show" role="tablist" aria-label="건물 색칠"><button data-show="0">기본</button><button data-show="1">한강 조망</button><button data-show="2">겨울 햇빛</button><button data-show="3">실거래</button></div>
  <div class="tour-legend" hidden></div>
  <div class="tour-card" hidden></div>
  <p class="tour-say" role="status"></p>
  <div class="tour-credits"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a><a class="more" href="https://www.vworld.kr" target="_blank" rel="noopener noreferrer">건물 국토교통부</a><button data-do="credits">3D 출처</button></div>
</div>
<div class="tour-sheet" hidden><div class="tour-sheet-back" data-do="shut"></div><section role="dialog" aria-modal="true"></section></div>
<div class="tour-fade"></div>`;

export class Hud {
  constructor(root, act) {
    this.root = root;
    root.insertAdjacentHTML("afterbegin", PAGE);
    this.$ = (q) => root.querySelector(q);
    this.view = this.$(".tour-view");
    this.stop = new AbortController();
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-do], [data-show], [data-place], [data-day], [data-spot]");
      if (!b || !root.contains(b)) return;
      const { do: name, show, place, day, spot } = b.dataset;
      if (name === "hit" && e.detail) return; // 손가락과 마우스로 누른 것은 Pad가 닿는 순간 읽는다
      act(name || (show ? "show" : place ? "place" : day ? "day" : "spot"), show ?? place ?? day ?? spot, b);
    }, { signal: this.stop.signal });
    root.addEventListener("input", (e) => { if (e.target.dataset.slide) act(e.target.dataset.slide, +e.target.value, e.target); }, { signal: this.stop.signal });
    this.radarCanvas = this.$(".tour-radar canvas");
    this.tagPool = new Map();
    this.first(false);
    this.armed(false);
  }

  mode(name) { this.root.dataset.mode = name; }

  // PC인지 폰인지에 따라 보이는 것이 다르다
  desk(on) { this.root.classList.toggle("desk", on); this.$('[data-do="lean"]').hidden = on || !("DeviceOrientationEvent" in window); }

  keys(on = this.$(".tour-keys").hidden) { this.$(".tour-keys").hidden = !on; }

  // 드론: 스틱이 아래에 놓인 것(색칠 단추, 범례, 카드) 위에 서도록 그 높이를 알려 준다
  deck() {
    const right = this.$(".tour-stick").offsetLeft + 124, tall = this.root.clientHeight;
    const tops = [".tour-show", ".tour-legend", ".tour-card"].map((q) => this.$(q).getBoundingClientRect()).filter((r) => r.width && r.left < right).map((r) => tall - r.top), high = tops.length ? `${Math.round(Math.max(...tops))}px` : "";
    if (high !== this.decked) this.root.style.setProperty("--deck", (this.decked = high));
  }

  // 드론 단추의 글: 걷는 중에는 드론, 나는 중에는 걷기(서 있던 자리로), 멀리 날아왔을 때는 내리기(드론 아래로)
  landing(here, flying = true) {
    const text = flying ? (here ? "내리기" : "걷기") : "드론", label = this.$('[data-do="drone"]').lastElementChild;
    if (label.textContent !== text) label.textContent = text;
  }

  leaning(on) { const b = this.$('[data-do="lean"]'); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }

  where({ spot, area }) {
    const key = `${spot}|${area}`;
    if (key === this.spot) return;
    this.spot = key;
    const box = this.$(".tour-where");
    box.firstElementChild.textContent = spot;
    box.lastElementChild.textContent = area;
    box.classList.remove("new");
    void box.offsetWidth; // 움직임을 처음부터 다시 보인다
    box.classList.add("new");
  }

  // 탈것의 시속. 타지 않았으면 null
  speed(now) {
    if (now === this.fast) return;
    this.fast = now;
    const box = this.$(".tour-speed");
    box.hidden = now === null;
    if (now !== null) box.firstElementChild.textContent = now;
  }

  drive(on) { this.root.classList.toggle("driving", on); } // 운전하는 동안에는 오른쪽 단추가 페달로 바뀐다

  clock(minute, sky = "sun") { // sky: 낮이면 sun, 해가 졌으면 moon, 비가 오면 rain
    const at = this.$("[data-clock]");
    at.textContent = clock(minute);
    if ((at.dataset.sky || "sun") !== sky) { at.dataset.sky = sky; at.previousElementSibling.outerHTML = ICON[sky]; }
  }

  pressed(name, on) { const b = this.$(`.tour-pad [data-do="${name}"]`); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }

  first(on) { this.root.classList.toggle("mine", on); for (const b of this.root.querySelectorAll('[data-do="eye"]')) b.innerHTML = on ? `${ICON.person}<span>3인칭</span>` : `${ICON.eye}<span>1인칭</span>`; }

  // 총을 꺼냈는지에 따라 단추가 때리기와 쏘기로 바뀐다
  armed(on, rounds) {
    this.pressed("gun", on);
    this.$('[data-do="hit"]').innerHTML = on ? `${ICON.aim}<span>쏘기 <b class="num">${rounds}</b></span>` : `${ICON.fist}<span>때리기</span>`;
  }

  rounds(left) { this.$('[data-do="hit"] b').textContent = left; }

  // 조준점. hot은 사람을 겨누고 있는지, spread는 벌어진 정도(px)
  aim(on, hot = false, spread = 0) {
    const box = this.$(".tour-cross"), key = on ? `${hot}|${Math.round(spread)}` : "";
    if (key === this.aiming) return;
    this.aiming = key;
    box.hidden = !on;
    box.classList.toggle("hot", hot);
    box.style.setProperty("--gap", `${Math.round(spread)}px`);
  }

  struck() { this.$(".tour-cross svg").animate([{ opacity: 1, transform: "scale(1.3)" }, { opacity: 1, transform: "none", offset: 0.35 }, { opacity: 0, transform: "none" }], 280); } // 맞았다는 표시

  act(text, icon = "lift") {
    if (text === this.acting) return;
    this.acting = text;
    const b = this.$(".tour-act");
    b.hidden = !text;
    if (text) b.innerHTML = `${ICON[icon]}<span>${safe(text)}</span>`;
  }

  route(info) {
    const box = this.$(".tour-route"), key = info ? `${info.name}|${metres(info.left)}|${info.auto}` : "";
    if (key === this.routing) return;
    this.routing = key;
    box.hidden = !info;
    if (!info) return;
    box.querySelector("b").textContent = info.name;
    box.querySelector("span").textContent = `${metres(info.left)} · 걸어서 ${minutes(info.left)}분`;
    const b = box.querySelector('[data-do="auto"]');
    b.textContent = info.auto ? "멈추기" : "자동 이동";
    b.classList.toggle("on", info.auto);
  }

  say(text, time = 2600) {
    const p = this.$(".tour-say");
    p.textContent = text;
    p.classList.add("on");
    clearTimeout(this.saying);
    this.saying = setTimeout(() => p.classList.remove("on"), time);
  }

  hush() { this.$(".tour-say").classList.remove("on"); }

  fade(on) { this.$(".tour-fade").classList.toggle("on", on); }

  // 왼쪽 위 레이더. 보는 쪽이 늘 위다
  radar({ plan, box: [x0, y0, span], me, heading, route, goal, blocks, range, peers }) {
    const canvas = this.radarCanvas, S = canvas.clientWidth, dpr = Math.min(3, devicePixelRatio), side = Math.round(S * dpr);
    if (!S) return;
    if (canvas.width !== side || canvas.height !== side) canvas.width = canvas.height = side;
    const c = canvas.getContext("2d"), k = S / 2 / range, cos = Math.cos(heading), sin = Math.sin(heading), m = S / 2;
    const at = (x, y) => { const e = (x - me.x) * k, n = (y - me.y) * k; return [m + e * cos - n * sin, m - (e * sin + n * cos)]; };
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.save();
    c.beginPath();
    c.arc(m, m, m, 0, 7);
    c.clip();
    c.fillStyle = "#39404A";
    c.fillRect(0, 0, S, S);
    c.translate(m, m);
    c.rotate(-heading);
    c.drawImage(plan, (x0 - me.x) * k, -(y0 + span - me.y) * k, span * k, span * k);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (route) {
      c.lineJoin = c.lineCap = "round";
      for (const [wide, look] of [[6, "rgba(20,16,6,.55)"], [3.6, "#FFC247"]]) {
        c.beginPath();
        route.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](...at(x, y)));
        c.lineWidth = wide;
        c.strokeStyle = look;
        c.stroke();
      }
    }
    c.font = '800 10.5px Pretendard, "Apple SD Gothic Neo", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    const put = [];
    for (const [x, y, b] of blocks.map((b) => [...at(b.x, b.y), b]).sort((p, q) => Math.hypot(p[0] - m, p[1] - m) - Math.hypot(q[0] - m, q[1] - m))) {
      if (Math.hypot(x - m, y - m) > m - 8 || put.some(([a, b]) => Math.abs(a - x) < 23 && Math.abs(b - y) < 13)) continue; // 겹치는 동 번호는 가까운 것만
      put.push([x, y]);
      c.lineWidth = 3;
      c.strokeStyle = "rgba(255,248,232,.9)";
      c.strokeText(b.name, x, y);
      c.fillStyle = "#2A2118";
      c.fillText(b.name, x, y);
    }
    if (peers?.length) {
      for (const peer of peers) {
        let [px, py] = at(peer.x, peer.y);
        const far = Math.hypot(px - m, py - m), most = m - 7;
        if (far > most) { px = m + ((px - m) * most) / far; py = m + ((py - m) * most) / far; }
        c.beginPath();
        c.arc(px, py, 4.2, 0, 7);
        c.fillStyle = peer.color || "#38BDF8";
        c.fill();
        c.lineWidth = 1.8;
        c.strokeStyle = "#10141A";
        c.stroke();
      }
    }
    if (goal) { // 도착점. 멀면 테두리에 붙는다
      let [x, y] = at(goal[0], goal[1]);
      const far = Math.hypot(x - m, y - m), most = m - 8;
      if (far > most) { x = m + ((x - m) * most) / far; y = m + ((y - m) * most) / far; }
      c.beginPath();
      c.arc(x, y, 5.5, 0, 7);
      c.fillStyle = "#FFC247";
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = "#1B1406";
      c.stroke();
    }
    c.restore();
    const n = [m - sin * (m - 11), m - cos * (m - 11)]; // 북쪽
    c.beginPath();
    c.arc(...n, 8, 0, 7);
    c.fillStyle = "#10141A";
    c.fill();
    c.fillStyle = "#FFFFFF";
    c.fillText("N", n[0], n[1] + 0.5);
    c.save(); // 나
    c.translate(m, m);
    c.rotate(me.face - heading);
    c.beginPath();
    c.moveTo(0, -8.5);
    c.lineTo(6.4, 6.6);
    c.lineTo(0, 3.2);
    c.lineTo(-6.4, 6.6);
    c.closePath();
    c.lineWidth = 2.4;
    c.strokeStyle = "#10141A";
    c.stroke();
    c.fillStyle = "#FFFFFF";
    c.fill();
    c.restore();
  }

  // 세상 속 자리에 붙는 이름표. list: [{key, left, top, text, note, look, chat}]
  tags(list) {
    const host = this.$(".tour-tags"), seen = new Set();
    for (const { key, left, top, text, note = "", look = "", chat = "" } of list) {
      seen.add(key);
      let tag = this.tagPool.get(key);
      if (!tag) { tag = document.createElement("div"); host.append(tag); this.tagPool.set(key, tag); }
      const now = `${text}|${note}|${look}`;
      if (tag.said !== chat) { // 거리 숫자가 바뀔 때마다 말풍선이 다시 튀어나오지 않게 따로 둔다
        tag.said = chat; tag.bubble?.remove(); tag.bubble = null;
        if (chat) { const q = tag.bubble = document.createElement("div"); q.className = "tour-bubble"; q.textContent = chat; tag.append(q); tag.half = q.offsetWidth / 2; }
      }
      if (tag.now !== now) {
        tag.now = now;
        tag.className = `tour-tag ${look}`;
        for (const el of [...tag.children]) if (el !== tag.bubble) el.remove();
        const b = document.createElement("b"); b.textContent = text; tag.append(b);
        if (note) { const s = document.createElement("span"); s.className = "num"; s.textContent = note; tag.append(s); }
      }
      tag.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) translate(-50%, -100%)`;
      if (tag.bubble) { // 화면 끝에서도 글이 잘리지 않게 말풍선만 안쪽으로 민다
        const far = Math.max(0, tag.half - 16), off = Math.max(-far, Math.min(far, Math.max(0, tag.half + 8 - left) - Math.max(0, left + tag.half + 8 - this.root.clientWidth)));
        tag.bubble.style.setProperty("--off", `${off.toFixed(1)}px`);
      }
    }
    for (const [key, tag] of this.tagPool) if (!seen.has(key)) { tag.remove(); this.tagPool.delete(key); }
  }

  show(now, legend) {
    for (const b of this.root.querySelectorAll("[data-show]")) { b.classList.toggle("on", +b.dataset.show === now); b.setAttribute("aria-selected", +b.dataset.show === now); }
    const box = this.$(".tour-legend");
    box.hidden = !legend;
    if (legend) box.innerHTML = `<p>${safe(legend.text)}</p><div class="num"><span>${safe(legend.low)}</span><i style="background:${legend.ramp}"></i><span>${safe(legend.high)}</span>${legend.none ? `<em><i style="background:${legend.noneColor}"></i>${safe(legend.none)}</em>` : ""}</div>`;
  }

  card(html) {
    const box = this.$(".tour-card");
    box.hidden = !html;
    if (html) box.innerHTML = html;
    return box;
  }

  sheet(html, name = "") {
    const box = this.$(".tour-sheet");
    box.hidden = !html;
    box.dataset.name = name;
    if (html) { box.lastElementChild.innerHTML = html; box.lastElementChild.scrollTop = 0; }
    return box.lastElementChild;
  }

  get sheetName() { const box = this.$(".tour-sheet"); return box.hidden ? "" : box.dataset.name; }

  dispose() { clearTimeout(this.saying); this.stop.abort(); }
}

// ── 창의 내용 ───────────────────────────────────────────────

const spanText = (long) => (long === undefined || !Number.isFinite(long) ? "" : `${metres(long)} · ${minutes(long)}분`);
const row = ({ id, name, note, long }, picked) => `<button class="tour-place${id === picked ? " on" : ""}" data-place="${id}"><b>${safe(name)}</b>${note ? `<small>${safe(note)}</small>` : ""}<span class="num">${spanText(long)}</span></button>`;

export function placesHtml(groups, picked, more) { // more: 다른 동네도 있는지
  const all = groups.flatMap((g) => g.list), now = all.find((p) => p.id === picked);
  return `<header><h2>어디로 갈까요</h2><button data-do="shut" aria-label="닫기">${ICON.close}</button></header>
  <canvas class="tour-plan"></canvas>
  <div class="tour-scroll">${more ? `<button class="tour-place" data-do="towns"><b>다른 동네로</b><small>서울의 다른 역이나 동을 골라 걸어요</small></button>` : ""}${groups.map(({ title, hint, list, chips }) => `<h3>${safe(title)}${hint ? `<small>${safe(hint)}</small>` : ""}</h3>${chips
    ? `<div class="tour-chips num">${list.map((p) => `<button data-place="${p.id}" class="${p.id === picked ? "on" : ""}">${safe(p.short || p.name)}</button>`).join("")}</div>`
    : list.map((p) => row(p, picked)).join("")}`).join("")}</div>
  <footer>${now ? `<p><b>${safe(now.name)}</b><span class="num">${Number.isFinite(now.long) ? `${metres(now.long)} · 걸어서 ${minutes(now.long)}분` : "걸어서 이동 가능"}</span></p><button data-do="guide">길 안내</button><button data-do="jumpto" class="pri">바로 가기</button>` : "<p>갈 곳을 고르면 여기서 걷는 거리와 시간을 보여줍니다.</p>"}</footer>`;
}

// 다른 동네로: 구를 고르면 그 안의 역과 동이 나온다
export function townsHtml(towns, picked) {
  const gu = towns.find((t) => t.name === picked) || towns[0], inner = (gu.sites || []).filter((t) => t.inner), outer = (gu.sites || []).filter((t) => !t.inner), chips = (list) => `<div class="tour-chips">${list.map((t) => `<button data-do="${t.id}">${safe(t.short || t.name)}</button>`).join("")}</div>`;
  return `<header><h2>다른 동네로</h2><button data-do="shut" aria-label="닫기">${ICON.close}</button></header>
  <div class="tour-scroll">${towns.length > 1 ? `<h3>구</h3><div class="tour-chips">${towns.map((t) => `<button data-do="gu:${t.name}" class="${t === gu ? "on" : ""}">${safe(t.name)}</button>`).join("")}</div>` : ""}
  ${inner.length ? `<h3>안으로 들어가 볼 수 있는 곳</h3>${chips(inner)}` : ""}${outer.length ? `<h3>랜드마크</h3>${chips(outer)}` : ""}${gu.made?.length ? `<h3>자세히 만든 단지</h3>${chips(gu.made)}` : ""}${gu.stations.length ? `<h3>${towns.length > 1 ? "역" : `${safe(gu.name)} 역`}</h3>${chips(gu.stations)}` : ""}<h3>동</h3>${chips(gu.dongs)}</div>`;
}

export const DAYS = [["now", "지금"], ["spring", "봄"], ["summer", "여름"], ["fall", "가을"], ["winter", "겨울"]];

export function timeHtml({ day, minute, playing, note, rain }) {
  return `<header><h2>날짜와 시간</h2><button data-do="shut" aria-label="닫기">${ICON.close}</button></header>
  <div class="tour-when"><div class="tour-chips">${DAYS.map(([key, name]) => `<button data-day="${key}" class="${key === day ? "on" : ""}">${name}</button>`).join("")}</div>
  <div class="tour-chips two"><button data-do="dry" class="${rain ? "" : "on"}">맑음</button><button data-do="rain" class="${rain ? "on" : ""}">비</button></div></div>
  <p class="tour-hour num"><b>${clock(minute)}</b><span>${safe(note)}</span></p>
  <input type="range" data-slide="hour" min="300" max="1430" step="5" value="${minute}" aria-label="시각" />
  <div class="tour-ticks num"><span>5시</span><span>9시</span><span>13시</span><span>17시</span><span>21시</span></div>
  <div class="tour-quick"><div class="tour-chips slim"><button data-do="noon">한낮</button><button data-do="dusk">해 질 녘</button><button data-do="night">야경</button></div>
  <button class="tour-play" data-do="play">${playing ? `${ICON.stop}<span>멈추기</span>` : `${ICON.play}<span>하루 빠르게 보기</span>`}</button></div>`;
}

// 창밖을 볼 때와 드론에서 창을 골랐을 때 아래에 놓이는 카드
export function homeHtml({ title, floor, most, spots, spot, river, view, sun, run, deals, open }) {
  const wide = Math.round((river / view) * 100), long = (m) => (m < 5 ? "없음" : `${Math.floor(m / 60) ? `${Math.floor(m / 60)}시간 ` : ""}${m % 60 ? `${m % 60}분` : ""}`.trim());
  return `<header><b>${safe(title)}</b>${open ? `<button data-do="drop" aria-label="닫기">${ICON.close}</button>` : `<div class="tour-lift"><button data-do="leave" class="out">1층으로</button><button data-do="lower" aria-label="한 층 아래">${ICON.down}</button><button data-do="higher" aria-label="한 층 위">${ICON.up}</button></div>`}</header>
  ${open ? "" : `<div class="tour-floor num"><span>1층</span><input type="range" data-slide="floor" min="1" max="${most}" value="${floor}" aria-label="층" /><span>${most}층</span></div>
  <div class="tour-chips slim">${spots.map((s, i) => `<button data-spot="${i}" class="${i === spot ? "on" : ""}">${safe(s)}</button>`).join("")}</div>`}
  <dl>
    <div><dt>한강이 보이는 폭</dt><dd class="num"><b class="river">${river ? `${river}°` : "안 보임"}</b><i><u style="width:${wide}%"></u></i></dd></div>
    <div><dt>동짓날 햇빛</dt><dd class="num"><b class="sun">${long(sun)}</b><small>${run >= 5 ? `이어서 ${long(run)}` : ""}</small></dd></div>
  </dl>
  ${deals ? `<p class="tour-deals num"><span>가까운 층 실거래</span><span>${deals}</span></p>` : ""}
  ${open ? '<footer><button data-do="lookout" data-key="E" class="pri">여기서 내다보기</button></footer>' : ""}`;
}

export function creditsHtml() {
  return `<header><h2>3D 모델·지도 출처</h2><button data-do="shut" aria-label="닫기">${ICON.close}</button></header>
  <div class="tour-scroll"><dl class="tour-credits-list">
    <div><dt>Lamborghini Aventador</dt><dd>제작: <a href="https://poly.pizza/m/5zUWP5UsLg-" target="_blank" rel="noopener noreferrer">Ignition Labs (Poly Pizza)</a><br>라이선스: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · 모바일 경량화·도장·문짝 수정</dd></div>
    <div><dt>(FREE) Porsche 911 Carrera 4S</dt><dd>제작: <a href="https://sketchfab.com/karolmiklas" target="_blank" rel="noopener noreferrer">Karol Miklas (Sketchfab)</a><br>라이선스: <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · 모바일 경량화·바퀴·문짝 수정 (동일 조건 공유)</dd></div>
    <div><dt>Ferrari 458 Italia</dt><dd>제작: <a href="https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/ferrari.glb" target="_blank" rel="noopener noreferrer">vicent091036 (three.js)</a><br>라이선스: <a href="https://github.com/mrdoob/three.js/blob/dev/LICENSE" target="_blank" rel="noopener noreferrer">MIT</a> · 모바일 경량화·도장·번호판·문짝 수정</dd></div>
    <div><dt>Mercedes-Benz E-Class W212</dt><dd>제작: <a href="https://sketchfab.com/better_peter" target="_blank" rel="noopener noreferrer">Peter_D (Sketchfab)</a><br>라이선스: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · 모바일 경량화·도장·번호판·문짝 수정</dd></div>
    <div><dt>BMW M3 E30</dt><dd>제작: <a href="https://sketchfab.com/Bexxie" target="_blank" rel="noopener noreferrer">Martin Trafas (Sketchfab)</a><br>라이선스: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · 모바일 경량화·도장·번호판·문짝 수정</dd></div>
    <div><dt>주인공과 시민 · 동작</dt><dd>제작: <a href="https://quaternius.com/" target="_blank" rel="noopener noreferrer">Quaternius</a> (Universal Base Characters &amp; Animation Library)<br>라이선스: CC0 1.0 Public Domain</dd></div>
    <div><dt>지도 · 건물 · 상가</dt><dd><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors (ODbL)</a><br><a href="https://www.vworld.kr" target="_blank" rel="noopener noreferrer">국토교통부 V-World GIS건물통합정보</a> · 소상공인시장진흥공단</dd></div>
    <div><dt>1층 가게의 안</dt><dd>가게 이름과 업종은 상가 자료를 따랐고, 안의 모습과 직원, 손님은 그 업종에 맞춰 지어낸 것입니다</dd></div>
    <div><dt>산과 땅의 높이</dt><dd><a href="https://doi.org/10.7717/peerj.19673" target="_blank" rel="noopener noreferrer">GEDTM30 (OpenGeoHub)</a><br>라이선스: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · 건물 자리와 강변을 다듬음</dd></div>
    <div><dt>3D 엔진</dt><dd>Three.js (MIT License)</dd></div>
  </dl></div>`;
}

// ── 불러오는 화면 ───────────────────────────────────────────

// 표지 뒤로 게임 안에서 찍은 컷이 이어진다. img는 폰, wide는 가로 화면, v는 그림을 바꿀 때 올린다(표지의 v는 index.html, app.js와 같아야 두 번 받지 않는다)
const POSTER = { img: "load-1-m.webp", wide: "load-1-w.webp", v: "20261225art", cls: "poster", tag: "GRAND TREND APARTMENT" };
const CUTS = [
  { img: "load-lotte-m.webp", wide: "load-lotte-w.webp", v: "20261226cuts", cls: "cut tall", tag: "롯데월드타워 · 석촌호수" },
  { img: "load-acro-m.webp", wide: "load-acro-w.webp", v: "20261227day", cls: "cut", tag: "아크로리버파크 · 반포동" },
  { img: "load-one-m.webp", wide: "load-one-w.webp", v: "20261227day", cls: "cut", tag: "래미안 원베일리 · 반포동" },
  { img: "load-han-m.webp", wide: "load-han-w.webp", v: "20261227day", cls: "cut", tag: "한강 전망 · 성수동 트리마제" },
  { img: "load-coex-m.webp", wide: "load-coex-w.webp", v: "20261226cuts", cls: "cut", tag: "코엑스 · 삼성동" },
  { img: "load-palace-m.webp", wide: "load-palace-w.webp", v: "20261226cuts", cls: "cut", tag: "타워팰리스 · 도곡동" },
  { img: "load-geunjeong-m.webp", wide: "load-geunjeong-w.webp", v: "20261226cuts", cls: "cut", tag: "경복궁 근정전" },
];
const TURN = "tour-cut", HOLD = 4200; // 다음에 열 때 먼저 보일 컷을 적어 두는 이름, 한 컷을 보이는 시간(ms)
function lineup() { // 여는 동안 두세 컷만 지나가므로, 열 때마다 다른 컷부터 보인다
  let n = 0;
  try { n = (+localStorage.getItem(TURN) || 0) % CUTS.length; localStorage.setItem(TURN, (n + 2) % CUTS.length); } catch { /* 적지 못하는 창에서는 늘 같은 차례다 */ }
  return [POSTER, ...CUTS.slice(n), ...CUTS.slice(0, n)];
}
const TIPS = [
  "길 위의 람보르기니·포르쉐 911에 다가가면 문을 열고 빼앗아 탈 수 있어요",
  "서울 어디든 로딩 화면 없이 이어서 걷고 운전할 수 있어요",
  "드론을 띄우면 한강 조망·겨울 햇빛·실거래를 하늘에서 한눈에 봐요",
  "동 현관 빛기둥에서 엘리베이터를 타면 층별 창밖 한강 뷰가 열려요",
  "멀리 갈 땐 퀵보드를 타고, 차 안에서 1인칭으로 핸들을 잡아 보세요",
  "오른쪽 아래에서 주먹을 쓰거나 총을 꺼내 쏠 수 있어요",
];
const DESK = [
  "차나 슈퍼카 옆에서 E를 누르면 운전자를 끌어내리고 빼앗아 타요",
  "서울 어디든 로딩 화면 없이 이어서 걷고 운전할 수 있어요",
  "W A S D로 달리고 마우스로 둘러봐요 · H를 누르면 모든 키가 나와요",
  "드론으로 전환하면 한강 조망·일조량·실거래를 하늘에서 봐요",
  "동 현관 빛기둥에서 E를 눌러 원하는 층의 창밖 한강 뷰를 확인해요",
  "R 키로 퀵보드를 타고, G를 누르면 총을 꺼내요",
];

// last: 옆 구역으로 넘어갈 때 막에 깔 마지막 장면
export function curtain(root, { name, place, desk, last }) {
  const tips = desk ? DESK : TIPS, rows = last ? [] : lineup(), src = (f, v) => new URL(`./tour/${f}?v=${v}`, import.meta.url).href;
  // 표지는 여는 화면이 이미 받아 둔 그림이라 곧바로 풀어 깔고(빈 막이 번쩍이지 않게), 컷은 짓는 일에 회선을 양보한다
  const art = ({ img, wide, v }, first) => `<picture class="tour-load-pic"><source media="(min-aspect-ratio: 11/10)" srcset="${src(wide, v)}"><img class="tour-load-art" src="${src(img, v)}" alt="" ${first ? 'decoding="sync"' : 'decoding="async" fetchpriority="low"'}></picture>`;
  const stage = last
    ? `<div class="tour-load-map"></div>`
    : `<div class="tour-load-stage" aria-hidden="true">${rows.map((s, i) => `<figure class="tour-load-slide ${s.cls}${i ? "" : " on"}">${i ? "" : art(s, true)}</figure>`).join("")}</div>`;
  const dots = last ? "" : `<div class="tour-load-dots" role="tablist" aria-label="로딩 화보">${rows.map((s, i) => `<button type="button" data-slide="${i}" class="${i ? "" : "on"}" aria-label="${safe(s.tag)}"></button>`).join("")}</div>`;
  root.insertAdjacentHTML("beforeend", `<div class="tour-load${last ? " next" : ""}" data-slide="0">
    ${stage}
    <div class="tour-load-scrim" aria-hidden="true"></div>
    <header class="tour-load-top">
      <div class="tour-load-brand"><img src="/assets/icon.svg?v=20261225gta" alt="" width="30" height="30"><div><strong>GRAND TREND APARTMENT</strong><span><i></i>3D SEOUL OPEN WORLD</span></div></div>
      <button data-do="close" aria-label="닫기">${ICON.close}</button>
    </header>
    <div class="tour-load-panel">
      <div class="tour-load-head">
        <div class="tour-load-radar" aria-hidden="true"><div class="tour-load-radar-map"></div><i class="sweep"></i><i class="pin"></i></div>
        <div class="tour-load-title">
          <div class="tour-load-kicker"><span class="pill">3D 임장</span><span>${safe(place)}</span></div>
          <h1>${safe(name)}</h1>
        </div>
        <b class="tour-load-pct num">3%</b>
      </div>
      <div class="tour-bar"><i></i></div>
      <div class="tour-load-meta"><span role="status">준비하는 중</span>${last ? "" : `<span class="tour-load-scene">${safe(rows[0].tag)}</span>`}</div>
      ${last ? "" : `<div class="tour-load-foot"><div class="tour-load-tip"><b>TIP</b><span class="tour-load-tip-text">${safe(tips[0])}</span></div>${dots}</div>`}
    </div>
  </div>`);
  const box = root.lastElementChild, bar = box.querySelector(".tour-bar i"), text = box.querySelector("[role=status]"), pct = box.querySelector(".tour-load-pct");
  if (last) box.querySelector(".tour-load-map").append(last);

  let at = 0, want = 0, tipAt = 0, slideTimer = 0, tipTimer = 0, shown = 0.03;
  const slides = [...box.querySelectorAll(".tour-load-slide")], dotBtns = [...box.querySelectorAll("[data-slide]")], sceneEl = box.querySelector(".tour-load-scene"), tipEl = box.querySelector(".tour-load-tip-text");
  const after = (i) => (i + 1) % slides.length, fill = (i) => { if (!slides[i].firstChild) slides[i].innerHTML = art(rows[i]); return slides[i].querySelector("img"); };
  // 그림은 지금 것과 다음 것만 쥔다. 단지를 짓는 데 쓸 메모리와 회선을 화보가 빼앗지 않게
  const tidy = () => { if (!box.isConnected || box.classList.contains("off")) return; slides.forEach((el, k) => { if (k !== at && k !== want && k !== after(at)) el.replaceChildren(); }); fill(after(at)); };
  const show = (i) => {
    at = i;
    box.dataset.slide = String(at);
    slides.forEach((el, k) => el.classList.toggle("on", k === at));
    dotBtns.forEach((el, k) => el.classList.toggle("on", k === at));
    if (sceneEl) sceneEl.textContent = rows[at].tag;
    setTimeout(tidy, 900); // 앞의 그림이 다 스러진 뒤에
  };
  const pick = (i) => { want = i; fill(i).decode().then(() => { if (want === i && i !== at && box.isConnected) show(i); }, () => {}); }; // 다 받은 그림만 넘긴다. 못 받으면 보던 그림에 머문다
  const stop = () => { clearInterval(slideTimer); clearInterval(tipTimer); slideTimer = tipTimer = 0; };
  const start = () => {
    if (last || slideTimer) return;
    slideTimer = setInterval(() => { if (!box.isConnected) { stop(); return; } pick(after(at)); }, HOLD);
    tipTimer = setInterval(() => {
      if (!box.isConnected || !tipEl) { stop(); return; }
      tipAt = (tipAt + 1) % tips.length;
      tipEl.classList.add("fade");
      setTimeout(() => { if (tipEl.isConnected) { tipEl.textContent = tips[tipAt]; tipEl.classList.remove("fade"); } }, 220);
    }, 3600);
  };
  if (!last) {
    box.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-slide]");
      if (btn) { pick(+btn.dataset.slide); stop(); start(); return; }
      if (e.target.closest(".tour-load-stage, .tour-load-scrim")) { pick(after(at)); stop(); start(); }
    });
    start();
    setTimeout(tidy, 1200); // 코드와 지도를 먼저 받게 하고 다음 컷을 받는다
  }

  return {
    step(part, say) {
      shown = Math.max(0.02, Math.min(1, part));
      bar.style.transform = `scaleX(${shown})`;
      if (pct) pct.textContent = `${Math.round(shown * 100)}%`;
      if (say) text.textContent = say;
    },
    plan(canvas) {
      if (last) return;
      const slot = box.querySelector(".tour-load-radar-map");
      if (slot) { slot.replaceChildren(canvas); box.querySelector(".tour-load-radar")?.classList.add("ready"); }
    },
    fail(say, code) {
      stop();
      box.classList.add("bad");
      text.textContent = say;
      text.insertAdjacentHTML("afterend", `<button data-do="again" class="tour-load-out">다시 열기</button><em>${safe(code)}</em>`);
    },
    again() {
      box.classList.remove("bad");
      box.querySelectorAll(".tour-load-out, em").forEach((e) => e.remove());
      shown = 0.03;
      bar.style.transform = "scaleX(0.03)";
      if (pct) pct.textContent = "3%";
      text.textContent = "다시 여는 중";
      start();
    },
    lift() {
      stop();
      bar.style.transform = "scaleX(1)";
      if (pct) pct.textContent = "100%";
      text.textContent = "출발!";
      box.classList.add("off");
      setTimeout(() => box.remove(), 680);
    },
  };
}
