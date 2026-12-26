// 3D 임장의 시선. PC에서는 1인칭 게임처럼 마우스를 붙잡아 움직이는 대로 둘러보고, 폰에서는 원하면 폰을 돌리는 대로 둘러본다.
// 돌아간 만큼은 모두 tour-hud.js의 Pad에 쌓아 두고, 걷기와 창밖 보기가 가져다 쓴다.
const SPEED = 0.5, WALK = /^(Key[WASD]|Arrow\w+|Space)$/; // 마우스를 붙잡고 본 것은 끌어서 본 것보다 천천히 돈다
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const quiet = () => {};

export class Gaze {
  // freed(): 사람이 Esc로 마우스를 꺼냈을 때, middle(): 가운데 단추를 눌렀을 때
  constructor(view, pad, { freed, middle }) {
    Object.assign(this, {
      view, pad,
      desk: matchMedia("(hover: hover) and (pointer: fine)").matches,
      caught: false, // 마우스를 붙잡고 있는지
      loose: false, // 사람이 꺼냈는지. 그 뒤로는 화면을 눌러야 다시 붙잡는다
      ready: false, // 붙잡아도 되는 때인지: 걷는 중이고 창이 닫혀 있다
      again: false, // 창을 여느라 잠깐 놓았는지
      at: -1e9, // 마지막으로 놓은 때
      raw: true, // 운영체제가 마우스를 빠르게 하지 않은 값을 받을 수 있는지
      barred: 0, // 붙잡지 못한 횟수
      last: null, // 폰이 마지막으로 보던 쪽
    });
    this.stop = new AbortController();
    const on = (target, type, run) => target.addEventListener(type, run, { signal: this.stop.signal });
    if (!this.desk) return;
    on(document, "mousemove", (e) => {
      if (!this.caught && (!this.ready || this.loose || e.buttons || e.target !== view)) return;
      const { movementX: x, movementY: y } = e;
      if (Math.abs(x) + Math.abs(y) > (this.caught ? 600 : 160)) return; // 창 밖에서 들어올 때와 브라우저가 가끔 내는 튀는 값
      pad.moved.x += x * SPEED;
      pad.moved.y += y * SPEED;
      if (x || y) pad.looking = pad.touched = performance.now();
    });
    on(view, "pointerdown", (e) => { if (e.pointerType === "mouse" && !e.button) this.catch(); });
    on(window, "keydown", (e) => { if (!this.loose && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA/.test(e.target?.tagName || "") && !e.target?.isContentEditable && WALK.test(e.code)) this.catch(); });
    on(document, "mousedown", (e) => {
      if (!this.caught) return;
      if (e.button === 0) pad.pull(true); else if (e.button === 2) pad.sight = true; else if (e.button === 1) middle();
      e.preventDefault();
    });
    on(document, "mouseup", (e) => { if (e.button === 0 && this.caught) pad.pull(false); else if (e.button === 2) pad.sight = false; });
    on(document, "pointerlockchange", () => {
      const was = this.caught;
      this.caught = pad.caught = document.pointerLockElement === view;
      if (this.caught) { this.again = this.loose = false; pad.fingers.clear(); return; } // 붙잡으려고 누른 것은 때리기로 치지 않는다
      if (!was) return;
      this.at = performance.now();
      pad.sight = false;
      pad.pull(false);
      if (!this.again) { this.loose = true; freed(); }
    });
  }

  // 마우스를 붙잡는다. 브라우저가 막으면 화면을 끌어서 둘러본다
  async catch() {
    if (!this.desk || !this.ready || this.caught || !this.view.requestPointerLock || this.barred > 2) return;
    this.pad.mute = true; // 붙잡으려고 누른 것은 창을 고른 것으로 치지 않는다
    try {
      await this.view.requestPointerLock(this.raw ? { unadjustedMovement: true } : undefined);
      this.barred = 0;
    } catch (e) {
      if (this.raw && e.name === "NotSupportedError") { this.raw = false; this.catch(); } else this.barred++;
    }
  }

  free() { if (this.caught) document.exitPointerLock(); }

  // 때마다 부른다. ready는 붙잡아도 되는 때인지. 창을 열면 놓고 닫으면 다시 붙잡는다
  watch(ready) {
    if (ready === this.ready) return;
    this.ready = ready;
    if (!ready && this.caught) { this.again = true; this.free(); } else if (ready && this.again) this.catch();
  }

  // ── 폰을 돌려 보기 ────────────────────────────────────────

  get tilting() { return !!this.tilt; }

  // 켜거나 끈다. 켜졌는지를 돌려준다. 아이폰은 사람이 누른 때에만 물어볼 수 있다
  async lean() {
    if (this.tilt) { this.tilt.abort(); this.tilt = null; return false; }
    const Turn = window.DeviceOrientationEvent;
    if (!Turn) return false;
    if (Turn.requestPermission && (await Turn.requestPermission().catch(quiet)) !== "granted") return false;
    const tilt = this.tilt = new AbortController();
    this.last = null;
    window.addEventListener("deviceorientation", (e) => this.turn(e), { signal: AbortSignal.any ? AbortSignal.any([tilt.signal, this.stop.signal]) : tilt.signal });
    await new Promise((done) => setTimeout(done, 700));
    if (!this.last && this.tilt === tilt) { tilt.abort(); this.tilt = null; } // 돌아간 각을 알려 주지 않는 기기
    return this.tilting;
  }

  // 폰의 뒷면이 보는 쪽이 얼마나 돌았는지 쌓는다
  turn({ alpha, beta, gamma }) {
    if (alpha === null || beta === null || gamma === null) return;
    const [a, b, c] = [alpha, beta, gamma].map((v) => (v * Math.PI) / 180), { sin, cos } = Math;
    const x = -cos(a) * sin(c) - sin(a) * sin(b) * cos(c), y = -sin(a) * sin(c) + cos(a) * sin(b) * cos(c), h = -cos(b) * cos(c);
    const now = { heading: Math.atan2(x, y), pitch: Math.asin(Math.max(-1, Math.min(1, h))) }, { last, pad } = this;
    this.last = now;
    if (!last) return;
    const side = Math.abs(now.pitch) > 1.35 ? 0 : wrap(now.heading - last.heading), up = now.pitch - last.pitch; // 똑바로 위나 아래를 볼 때는 옆으로 도는 각이 흔들린다
    pad.turned.x += side;
    pad.turned.y += up;
    if (Math.abs(side) + Math.abs(up) > 0.002) pad.looking = pad.touched = performance.now();
  }

  dispose() { this.stop.abort(); this.tilt?.abort(); this.free(); }
}
