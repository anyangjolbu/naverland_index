// GTA × Luxury Banpo Mobile HUD, Multi-Touch Virtual Joystick, Camera Drag & Minimap Radar
import { Vector3 } from "../vendor/three.js?v=188";

function esc(s) {
  return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

export class BaileyHud {
  constructor(root, handlers) {
    this.root = root;
    this.handlers = handlers;
    this.stop = new AbortController();

    root.innerHTML = `
      <canvas class="b3d-canvas" tabindex="0" aria-label="래미안 원베일리 3D 임장2"></canvas>
      <div class="b3d-world-tags" aria-hidden="true"></div>

      <div class="b3d-hud">
        <button class="b3d-radar" data-bact="spots" aria-label="원베일리 지도 및 이동"><canvas></canvas></button>

        <div class="b3d-header">
          <div class="b3d-top-row">
            <div class="b3d-loc-pill">
              <div class="b3d-loc-title" id="b3d-loc">래미안 원베일리 · 석가산 중앙광장</div>
              <div class="b3d-loc-price" id="b3d-price">2,990세대 · 23개동 · 실시간 시세 불러오는 중...</div>
            </div>
            <button class="b3d-close-btn" data-bact="close" aria-label="임장2 닫기">✕</button>
          </div>
          <div class="b3d-tool-row">
            <button class="b3d-chip" data-bact="mood" id="b3d-mood-btn">🌅 골든아워</button>
            <button class="b3d-chip" data-bact="spots">📍 이동·스카이뷰</button>
            <button class="b3d-chip" data-bact="drone" id="b3d-drone-btn">🚁 드론</button>
            <button class="b3d-chip" data-bact="mute" id="b3d-mute-btn">🔊 효과음</button>
          </div>
        </div>

        <div class="b3d-gta-strip">
          <div class="b3d-wanted" id="b3d-wanted" aria-label="수배 등급">
            <span class="star">★</span><span class="star">★</span><span class="star">★</span><span class="star">★</span><span class="star">★</span>
          </div>
          <div class="b3d-combo" id="b3d-combo">3 HIT COMBO!</div>
          <div class="b3d-speedo" id="b3d-speedo">0 km/h</div>
        </div>

        <div class="b3d-toast" id="b3d-toast"></div>

        <!-- Left Floating Virtual Joystick -->
        <div class="b3d-stick-zone" id="b3d-stick">
          <div class="b3d-stick-knob" id="b3d-knob"></div>
          <span class="b3d-stick-hint">밀면 자동 달리기</span>
        </div>

        <!-- Right Ergonomic GTA Action Pad -->
        <div class="b3d-actions" id="b3d-actions">
          <button class="b3d-act-btn b3d-btn-eye" data-bact="eye" id="b3d-eye-btn" title="1인칭/3인칭 전환">
            <strong>👁</strong><span>3인칭</span>
          </button>
          <button class="b3d-act-btn b3d-btn-jump" data-bact="jump" title="점프 (Space)">
            <strong>↑</strong><span>점프</span>
          </button>
          <button class="b3d-act-btn b3d-btn-scooter" data-bact="scooter" id="b3d-scooter-btn" title="전동 퀵보드 (Q)">
            <strong>🛴</strong><span>퀵보드</span>
          </button>
          <button class="b3d-act-btn b3d-btn-punch" data-bact="punch" id="b3d-punch-btn" title="GTA 펀치/발차기 콤보 (F)">
            <strong>👊</strong><span>타격</span>
          </button>
        </div>

        <!-- Skybridge / Drone Mode Return Bar -->
        <div class="b3d-mode-bar hidden" id="b3d-mode-bar">
          <span id="b3d-mode-txt" style="font-size:12px;font-weight:700;color:#E2E8F0;">드론 모드 · 드래그로 둘러보기</span>
          <button data-bact="walk">지상으로 복귀</button>
        </div>

        <div class="b3d-kbd-tip">WASD 달리기 · F/좌클릭 펀치콤보 · Space 점프 · Q 퀵보드 · V 시점 · M 드론 · T 날씨</div>
      </div>

      <!-- Teleport / Skybridge Modal Sheet -->
      <div class="b3d-sheet-wrap hidden" id="b3d-sheet-wrap">
        <div class="b3d-sheet">
          <div class="b3d-sheet-head">
            <h3>래미안 원베일리 순간이동 · 전망대</h3>
            <button class="b3d-close-btn" data-bact="close-sheet" style="width:30px;height:30px;font-size:13px;">✕</button>
          </div>
          <div class="b3d-spot-list" id="b3d-spot-list"></div>
        </div>
      </div>

      <!-- Loading Curtain -->
      <div class="b3d-loader" id="b3d-loader">
        <span class="b3d-loader-badge">RAEMIAN ONE BAILEY · 3D GTA</span>
        <h2>래미안 원베일리 임장2</h2>
        <p id="b3d-load-msg">반포 한강변 23개동 커튼월 타워를 세우는 중...</p>
        <div class="b3d-load-bar"><div class="b3d-load-fill" id="b3d-load-fill"></div></div>
      </div>
    `;

    this.canvas = root.querySelector(".b3d-canvas");
    this.tagsEl = root.querySelector(".b3d-world-tags");
    this.radarCanvas = root.querySelector(".b3d-radar canvas");
    this.stickEl = root.querySelector("#b3d-stick");
    this.knobEl = root.querySelector("#b3d-knob");

    this._initInputs();
    this._wireButtons();
    this._projVec = new Vector3();
    this.comboTimer = null;
    this.toastTimer = null;
    this.popups = []; // Temporary world popups: { x, y, h, text, cls, life, maxLife }
  }

  _wireButtons() {
    const sig = this.stop.signal;
    // Use touchstart for zero-latency GTA action buttons on phones + click fallback for mouse!
    let lastTouchBtn = 0;
    const dispatchBtn = (el) => {
      const act = el.dataset.bact;
      if (act) this.handlers.onAction(act, el.dataset.bval);
    };
    this.root.addEventListener("touchstart", (e) => {
      const b = e.target.closest("[data-bact]");
      if (!b) return;
      if (b.dataset.bact === "punch" || b.dataset.bact === "jump" || b.dataset.bact === "scooter") {
        e.preventDefault();
        lastTouchBtn = performance.now();
        dispatchBtn(b);
      }
    }, { passive: false, signal: sig });

    this.root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-bact]");
      if (!b) {
        if (e.target.id === "b3d-sheet-wrap") this.toggleSheet(false);
        return;
      }
      if ((b.dataset.bact === "punch" || b.dataset.bact === "jump" || b.dataset.bact === "scooter") && performance.now() - lastTouchBtn < 450) {
        return;
      }
      dispatchBtn(b);
    }, { signal: sig });
  }

  _initInputs() {
    const sig = this.stop.signal;
    this.stick = { x: 0, y: 0, power: 0 };
    this.lookDelta = { x: 0, y: 0 };
    this.zoomDelta = 1;
    this.keys = new Set();

    // Hardware Touch tracking (separate joystick finger vs camera look finger — zero ghost pointers!)
    this._stickTouchId = null;
    this._stickCenter = { x: 80, y: window.innerHeight - 86 };
    this._lookTouchId = null;
    this._lookLast = { x: 0, y: 0 };
    this._pinchDist = 0;

    const MAX_R = 46;
    const updateStick = (tx, ty) => {
      const dx = tx - this._stickCenter.x;
      const dy = ty - this._stickCenter.y;
      const d = Math.hypot(dx, dy);
      const clamped = Math.min(MAX_R, d);
      const nx = d > 1 ? dx / d : 0;
      const ny = d > 1 ? dy / d : 0;
      const pwr = clamped / MAX_R;
      this.stick.x = nx * pwr;
      this.stick.y = -ny * pwr;
      this.stick.power = pwr < 0.12 ? 0 : pwr;
      this.knobEl.style.transform = `translate3d(${(nx * clamped).toFixed(1)}px, ${(ny * clamped).toFixed(1)}px, 0)`;
    };

    const resetStick = () => {
      this._stickTouchId = null;
      this.stick.x = this.stick.y = this.stick.power = 0;
      this.knobEl.style.transform = "translate3d(0,0,0)";
      this.stickEl.classList.remove("active");
    };

    this.canvas.addEventListener("touchstart", (e) => {
      e.preventDefault();
      this.handlers.onWakeAudio?.();
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      for (const t of e.changedTouches) {
        const inLeftLower = t.clientX < w * 0.45 && t.clientY > h * 0.45;
        if (inLeftLower && this._stickTouchId === null && !this.freeCam) {
          this._stickTouchId = t.identifier;
          const r = this.stickEl.getBoundingClientRect();
          this._stickCenter = { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
          this.stickEl.classList.add("active");
          updateStick(t.clientX, t.clientY);
        } else if (this._lookTouchId === null) {
          this._lookTouchId = t.identifier;
          this._lookLast = { x: t.clientX, y: t.clientY };
        }
      }
      // Two non-stick touches -> pinch zoom
      const nonStick = [...e.touches].filter((t) => t.identifier !== this._stickTouchId);
      if (nonStick.length >= 2) {
        this._pinchDist = Math.hypot(nonStick[1].clientX - nonStick[0].clientX, nonStick[1].clientY - nonStick[0].clientY);
      }
    }, { passive: false, signal: sig });

    this.canvas.addEventListener("touchmove", (e) => {
      e.preventDefault();
      const nonStick = [...e.touches].filter((t) => t.identifier !== this._stickTouchId);
      if (nonStick.length >= 2) {
        const d = Math.hypot(nonStick[1].clientX - nonStick[0].clientX, nonStick[1].clientY - nonStick[0].clientY);
        if (this._pinchDist > 20 && d > 20) this.zoomDelta *= this._pinchDist / d;
        this._pinchDist = d;
      }
      for (const t of e.changedTouches) {
        if (t.identifier === this._stickTouchId) {
          updateStick(t.clientX, t.clientY);
        } else if (t.identifier === this._lookTouchId && nonStick.length === 1) {
          this.lookDelta.x += t.clientX - this._lookLast.x;
          this.lookDelta.y += t.clientY - this._lookLast.y;
          this._lookLast = { x: t.clientX, y: t.clientY };
        }
      }
    }, { passive: false, signal: sig });

    const onTouchEnd = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this._stickTouchId) resetStick();
        if (t.identifier === this._lookTouchId) this._lookTouchId = null;
      }
      const nonStick = [...e.touches].filter((t) => t.identifier !== this._stickTouchId);
      if (nonStick.length === 1 && this._lookTouchId === null) {
        this._lookTouchId = nonStick[0].identifier;
        this._lookLast = { x: nonStick[0].clientX, y: nonStick[0].clientY };
      }
      if (nonStick.length < 2) this._pinchDist = 0;
    };
    this.canvas.addEventListener("touchend", onTouchEnd, { passive: false, signal: sig });
    this.canvas.addEventListener("touchcancel", onTouchEnd, { passive: false, signal: sig });

    // Desktop Mouse Drag to Orbit + Quick Left-Click to Punch + Wheel Zoom
    let mDown = false, mMoved = false, mx0 = 0, my0 = 0, mlx = 0, mly = 0;
    this.canvas.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      this.handlers.onWakeAudio?.();
      mDown = true; mMoved = false;
      mx0 = mlx = e.clientX; my0 = mly = e.clientY;
    }, { signal: sig });
    window.addEventListener("mousemove", (e) => {
      if (!mDown) return;
      const dx = e.clientX - mlx, dy = e.clientY - mly;
      mlx = e.clientX; mly = e.clientY;
      if (Math.hypot(e.clientX - mx0, e.clientY - my0) > 6) mMoved = true;
      this.lookDelta.x += dx;
      this.lookDelta.y += dy;
    }, { signal: sig });
    window.addEventListener("mouseup", () => {
      if (!mDown) return;
      if (!mMoved && !this.freeCam) this.handlers.onAction("punch");
      mDown = false;
    }, { signal: sig });
    this.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.zoomDelta *= Math.exp(e.deltaY * 0.0012);
    }, { passive: false, signal: sig });

    // Keyboard Controls
    const moveKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"]);
    window.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (moveKeys.has(e.code)) { this.keys.add(e.code); e.preventDefault(); return; }
      if (e.repeat) return;
      if (e.code === "Space") { e.preventDefault(); this.handlers.onAction("jump"); }
      else if (e.code === "KeyF" || e.code === "KeyJ") { e.preventDefault(); this.handlers.onAction("punch"); }
      else if (e.code === "KeyQ" || e.code === "KeyE") { e.preventDefault(); this.handlers.onAction("scooter"); }
      else if (e.code === "KeyV") { e.preventDefault(); this.handlers.onAction("eye"); }
      else if (e.code === "KeyM") { e.preventDefault(); this.handlers.onAction("drone"); }
      else if (e.code === "KeyT") { e.preventDefault(); this.handlers.onAction("mood"); }
      else if (e.code === "Escape") { e.preventDefault(); this.handlers.onAction("close"); }
    }, { signal: sig });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code), { signal: sig });
    window.addEventListener("blur", () => { this.keys.clear(); resetStick(); }, { signal: sig });
  }

  readInput() {
    const k = (a, b) => (this.keys.has(a) || this.keys.has(b) ? 1 : 0);
    const kx = k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft");
    const ky = k("KeyW", "ArrowUp") - k("KeyS", "ArrowDown");
    let moveX = this.stick.x, moveY = this.stick.y, power = this.stick.power;
    if (kx || ky) {
      const l = Math.hypot(kx, ky);
      moveX = kx / l; moveY = ky / l; power = 1.0;
    }
    const lookX = this.lookDelta.x, lookY = this.lookDelta.y, zoom = this.zoomDelta;
    this.lookDelta.x = this.lookDelta.y = 0;
    this.zoomDelta = 1;
    const sprintKey = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    return { moveX, moveY, power, lookX, lookY, zoom, sprintKey };
  }

  setProgress(pct, msg) {
    const fill = this.root.querySelector("#b3d-load-fill");
    const txt = this.root.querySelector("#b3d-load-msg");
    if (fill) fill.style.width = `${Math.round(pct * 100)}%`;
    if (txt && msg) txt.textContent = msg;
  }

  hideLoader() {
    const l = this.root.querySelector("#b3d-loader");
    if (l) {
      l.classList.add("done");
      setTimeout(() => l.remove(), 500);
    }
  }

  setPriceInfo(text) {
    const el = this.root.querySelector("#b3d-price");
    if (el) el.textContent = text;
  }

  setLocation(text) {
    const el = this.root.querySelector("#b3d-loc");
    if (el && el.textContent !== text) el.textContent = text;
  }

  setMoodButton(mood) {
    const icons = { golden: "🌅", noon: "☀️", night: "🌙", rain: "🌧️" };
    const el = this.root.querySelector("#b3d-mood-btn");
    if (el) el.textContent = `${icons[mood.id] || "🌅"} ${mood.label}`;
  }

  setScooterState(on, kmh = 0) {
    const btn = this.root.querySelector("#b3d-scooter-btn");
    const spd = this.root.querySelector("#b3d-speedo");
    btn?.classList.toggle("on", on);
    if (spd) {
      spd.classList.toggle("show", on);
      if (on) spd.textContent = `🛴 ${Math.round(kmh)} km/h`;
    }
  }

  setEyeMode(firstPerson) {
    const btn = this.root.querySelector("#b3d-eye-btn");
    if (!btn) return;
    btn.classList.toggle("on", firstPerson);
    btn.querySelector("span").textContent = firstPerson ? "1인칭" : "3인칭";
  }

  setMuteState(muted) {
    const el = this.root.querySelector("#b3d-mute-btn");
    if (el) el.textContent = muted ? "🔇 음소거" : "🔊 효과음";
  }

  setCameraMode(mode, label = "") {
    this.freeCam = mode !== "play";
    this.stickEl.style.display = this.freeCam ? "none" : "flex";
    this.root.querySelector("#b3d-actions").style.display = this.freeCam ? "none" : "block";
    const bar = this.root.querySelector("#b3d-mode-bar");
    bar.classList.toggle("hidden", !this.freeCam);
    if (this.freeCam) {
      this.root.querySelector("#b3d-mode-txt").textContent = label || "드론 모드 · 드래그/핀치로 원베일리 조망";
    }
    this.root.querySelector("#b3d-drone-btn")?.classList.toggle("on", mode === "drone");
  }

  setWanted(stars, chasing = false) {
    const el = this.root.querySelector("#b3d-wanted");
    if (!el) return;
    el.classList.toggle("show", stars > 0);
    el.classList.toggle("chase", stars > 0 && chasing);
    el.querySelectorAll(".star").forEach((s, i) => s.classList.toggle("lit", i < stars));
  }

  showCombo(text) {
    const el = this.root.querySelector("#b3d-combo");
    if (!el) return;
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(this.comboTimer);
    this.comboTimer = setTimeout(() => el.classList.remove("show"), 1300);
  }

  toast(text, ms = 2200) {
    const el = this.root.querySelector("#b3d-toast");
    if (!el) return;
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove("show"), ms);
  }

  addPopup(x, h, y, text, cls = "") {
    this.popups.push({ x, h, y, text, cls, life: 1.15, maxLife: 1.15 });
  }

  renderSpotsSheet(spots) {
    const host = this.root.querySelector("#b3d-spot-list");
    if (!host) return;
    host.innerHTML = spots.map((s) => `
      <button class="b3d-spot-btn" data-bact="goto" data-bval="${esc(s.id)}">
        <div><b>${esc(s.name)}</b><span>${esc(s.desc)}</span></div>
        <span class="b3d-spot-go">이동 ›</span>
      </button>
    `).join("");
  }

  toggleSheet(show) {
    this.root.querySelector("#b3d-sheet-wrap")?.classList.toggle("hidden", !show);
  }

  drawRadar(radar, hero, camYaw, npcs, wanted) {
    const canvas = this.radarCanvas;
    const S = canvas.clientWidth || 88;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(S * dpr)) {
      canvas.width = canvas.height = Math.round(S * dpr);
    }
    const c = canvas.getContext("2d");
    const m = S * 0.5;
    const range = 210; // meters visible from center to rim
    const k = m / range;
    const [x0, y0, span] = radar.box;

    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, S, S);
    c.save();
    c.beginPath();
    c.arc(m, m, m, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = "#141A24";
    c.fillRect(0, 0, S, S);

    // Rotate radar map so camera forward is always UP!
    c.save();
    c.translate(m, m);
    c.rotate(-camYaw);
    const drawX = (x0 - hero.x) * k;
    const drawY = -(y0 + span - hero.y) * k;
    c.drawImage(radar.canvas, drawX, drawY, span * k, span * k);

    // Plot nearby NPCs & flashing guards
    const flash = Math.floor(performance.now() / 220) % 2 === 0;
    for (const n of npcs) {
      const dx = (n.x - hero.x) * k, dy = -(n.y - hero.y) * k;
      if (dx * dx + dy * dy > m * m) continue;
      c.fillStyle = n.isGuard && wanted > 0 ? (flash ? "#EF4444" : "#3B82F6") : n.state === "down" ? "#F59E0B" : "#E2E8F0";
      c.beginPath();
      c.arc(dx, dy, n.isGuard ? 2.8 : 1.9, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // Center hero directional chevron
    c.fillStyle = "#FACC15";
    c.strokeStyle = "#0F172A";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(m, m - 6);
    c.lineTo(m + 4.5, m + 5);
    c.lineTo(m, m + 2.5);
    c.lineTo(m - 4.5, m + 5);
    c.closePath();
    c.fill();
    c.stroke();

    // North indicator N
    const nx = m - Math.sin(camYaw) * (m - 8);
    const ny = m - Math.cos(camYaw) * (m - 8);
    c.fillStyle = "#F8E5BE";
    c.font = "800 9px sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("N", nx, ny);
    c.restore();
  }

  updateWorldTags(dt, camera, npcs) {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    let html = "";

    const proj = (wx, wh, wy) => {
      this._projVec.set(wx, wh, -wy).project(camera);
      if (this._projVec.z > 1) return null;
      const sx = (this._projVec.x * 0.5 + 0.5) * w;
      const sy = (-this._projVec.y * 0.5 + 0.5) * h;
      if (sx < -40 || sx > w + 40 || sy < -20 || sy > h + 20) return null;
      return [sx, sy];
    };

    // NPC reactive speech bubbles
    for (const n of npcs) {
      if (n.quipT <= 0 || !n.quip) continue;
      if (Math.hypot(n.x - camera.position.x, -n.y - camera.position.z) > 48) continue;
      const pt = proj(n.x, n.h + 2.15, n.y);
      if (!pt) continue;
      html += `<div class="b3d-bubble ${n.isGuard ? "guard" : ""}" style="left:${pt[0].toFixed(0)}px;top:${pt[1].toFixed(0)}px;">${esc(n.quip)}</div>`;
    }

    // Floating impact / K.O. / Smash popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.h += dt * 1.4;
      if (p.life <= 0) { this.popups.splice(i, 1); continue; }
      const pt = proj(p.x, p.h, p.y);
      if (!pt) continue;
      const op = Math.min(1, (p.life / p.maxLife) * 1.6);
      html += `<div class="b3d-bubble ${p.cls}" style="left:${pt[0].toFixed(0)}px;top:${pt[1].toFixed(0)}px;opacity:${op.toFixed(2)};">${esc(p.text)}</div>`;
    }

    this.tagsEl.innerHTML = html;
  }

  dispose() {
    this.stop.abort();
    clearTimeout(this.comboTimer);
    clearTimeout(this.toastTimer);
  }
}
