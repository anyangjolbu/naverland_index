// Raemian One Bailey 3D 임장2 (GTA Edition) — Main Entry & 60fps Engine
// Completely isolated under web_mobile/assets/bailey3d/ to never collide with Claude's tour*.js!
import {
  ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer,
} from "../vendor/three.js?v=188";
import { HeroPlayer, NpcCrowd, VehicleFleet } from "./entities.js?v=20261224a";
import { FxSystem, SoundEngine } from "./fx.js?v=20261224a";
import { BaileyHud } from "./hud.js?v=20261224a";
import { createEnvUniforms, MOOD_ORDER, MOODS, SkyRig } from "./shaders.js?v=20261224a";
import { buildBaileyWorld } from "./world.js?v=20261224a";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angleGap = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const pauseFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

let activeRoot = null;

function loadStyle() {
  const href = new URL("./bailey.css?v=20261224a", import.meta.url).href;
  if (document.querySelector(`link[href="${href}"]`)) return Promise.resolve();
  return new Promise((done) => {
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href });
    link.onload = link.onerror = done;
    document.head.appendChild(link);
  });
}

export async function openBaileyTour({ area = "84" } = {}) {
  if (activeRoot) return;
  await loadStyle();

  const root = document.createElement("div");
  root.className = "b3d-root";
  document.body.appendChild(root);
  document.body.classList.add("b3d-lock");
  activeRoot = root;

  let game = null;
  let closed = false;
  let popped = false;

  const closeClean = () => {
    if (closed) return;
    closed = true;
    activeRoot = null;
    window.removeEventListener("popstate", closeClean);
    game?.dispose();
    root.remove();
    document.body.classList.remove("b3d-lock");
  };
  const requestClose = () => {
    if (!popped) {
      popped = true;
      history.back();
    } else {
      closeClean();
    }
  };
  history.pushState({ bailey3d: true }, "");
  window.addEventListener("popstate", closeClean);

  try {
    game = new BaileyTourApp(root, { area, onClose: requestClose });
    await game.boot(() => closed);
    if (closed) { game.dispose(); return; }
    game.start();
  } catch (err) {
    console.error("Bailey3D failed:", err);
    if (!closed) {
      const msg = root.querySelector("#b3d-load-msg");
      if (msg) msg.textContent = "3D 초기화에 실패했습니다. WebGL 지원 브라우저에서 다시 열어 주세요.";
    }
  }
}

class BaileyTourApp {
  constructor(root, { area, onClose }) {
    this.root = root;
    this.area = area;
    this.onClose = onClose;

    this.mode = "play"; // 'play' | 'skyview' | 'drone'
    this.firstPerson = false;
    this.moodIdx = 0;
    this.wanted = 0;
    this.wantedDecayT = 0;
    this.comboCount = 0;
    this.comboDecayT = 0;
    this.hitStopT = 0;
    this.shakeT = 0;
    this.shakeAmp = 0;
    this.camYaw = 0;
    this.camPitch = 0.22;
    this.camDist = 5.0;
    this.camCurFov = 64;
    this.drone = { x: 372, y: 45, yaw: -0.35, pitch: 0.65, dist: 310 };
    this.skyView = { x: 334, y: 248, h: 41.2, yaw: 0, pitch: 0.05, label: "" };

    this.sound = new SoundEngine();
    this.hud = new BaileyHud(root, {
      onAction: (act, val) => this.handleAction(act, val),
      onWakeAudio: () => this.sound.unlock(),
    });
    this.stop = new AbortController();
  }

  async boot(isClosed) {
    const { hud } = this;
    hud.setProgress(0.12, "반포 지형 및 래미안 원베일리 23개동 데이터 로드 중...");

    const raw = await fetch(new URL("../tour/107613.json?v=20261224b", import.meta.url)).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    });
    if (isClosed()) return;

    hud.setProgress(0.32, "WebGL PBR 셰이더 및 대기 하늘 초기화 중...");
    await pauseFrame();

    this.scene = new Scene();
    this.renderer = new WebGLRenderer({
      canvas: hud.canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.camera = new PerspectiveCamera(64, 1, 0.25, 14000);
    this.camera.rotation.order = "YXZ";
    this.resize();
    window.addEventListener("resize", () => this.resize(), { signal: this.stop.signal });

    this.env = createEnvUniforms();
    this.skyRig = new SkyRig(this.scene, this.renderer, this.env);
    hud.setMoodButton(MOODS.golden);

    hud.setProgress(0.55, "래미안 원베일리 커튼월 · 스카이브릿지 · 석가산 폭포 건축 중...");
    await pauseFrame();
    if (isClosed()) return;

    this.world = buildBaileyWorld(raw, this.scene, this.renderer, this.env);
    hud.renderSpotsSheet(this.world.spots);

    hud.setProgress(0.80, "캐릭터 · 전동 퀵보드 · 주민 NPC · 럭셔리 차량 배치 중...");
    await pauseFrame();
    if (isClosed()) return;

    const startX = 372, startY = -6;
    this.hero = new HeroPlayer(this.scene, this.env, startX, startY, this.world.collider.groundAt(startX, startY));
    this.npcs = new NpcCrowd(this.scene, this.env, this.world.collider);
    this.cars = new VehicleFleet(this.scene, this.env, this.world.roads, this.world.ground);
    this.fx = new FxSystem(this.scene, this.env);

    this.loadLivePrice();
    hud.setProgress(1.0, "입장 완료!");
    await pauseFrame();
    hud.hideLoader();
    hud.toast("래미안 원베일리 입장! 달리기 기본 · 🛴 퀵보드 · 👊 3연타 GTA 타격", 3600);
  }

  async loadLivePrice() {
    try {
      const [r59, r84] = await Promise.all([
        fetch("/api/mobile/dashboard?region=seoul&area=59").then((r) => (r.ok ? r.json() : null)),
        fetch("/api/mobile/dashboard?region=seoul&area=84").then((r) => (r.ok ? r.json() : null)),
      ]);
      const findOB = (d) => (d?.listings || []).find((l) => l.complex_no === "142155" || l.name.includes("원베일리"));
      const l59 = findOB(r59);
      const l84 = findOB(r84);
      const fmt = (p) => `${(p / 10000).toFixed(2).replace(/\.00$/, "")}억`;
      const parts = [];
      if (l59) parts.push(`59㎡ ${fmt(l59.price)}`);
      if (l84) parts.push(`84㎡ ${fmt(l84.price)}`);
      if (parts.length) {
        this.hud.setPriceInfo(`실시간 최저호가 · ${parts.join(" · ")} (2,990세대)`);
      } else {
        this.hud.setPriceInfo("서초구 반포동 · 2,990세대 · 23개동 · 2023년 준공");
      }
    } catch {
      this.hud.setPriceInfo("서초구 반포동 · 2,990세대 · 23개동 · 2023년 준공");
    }
  }

  resize() {
    const w = this.root.clientWidth || window.innerWidth;
    const h = this.root.clientHeight || window.innerHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  handleAction(act, val) {
    this.sound.unlock();
    if (act === "close") {
      this.onClose();
    } else if (act === "close-sheet") {
      this.hud.toggleSheet(false);
    } else if (act === "spots") {
      this.hud.toggleSheet(true);
    } else if (act === "mood") {
      this.moodIdx = (this.moodIdx + 1) % MOOD_ORDER.length;
      const m = this.skyRig.applyMood(MOOD_ORDER[this.moodIdx]);
      this.hud.setMoodButton(m);
      this.hud.toast(`배경 전환: ${m.label}`);
    } else if (act === "mute") {
      this.sound.setMuted(!this.sound.muted);
      this.hud.setMuteState(this.sound.muted);
    } else if (act === "scooter") {
      if (this.mode !== "play") this.setMode("play");
      const on = this.hero.toggleKickboard(this.sound, this.fx);
      this.hud.setScooterState(on, 0);
      this.hud.toast(on ? "🛴 전동 퀵보드 탑승! 최고 60km/h 질주 & 돌진 타격" : "도보 달리기 복귀");
    } else if (act === "jump") {
      if (this.mode === "play") this.hero.triggerJump(this.sound, this.fx);
    } else if (act === "punch") {
      if (this.mode === "play") this.hero.triggerAttack(this.sound);
    } else if (act === "eye") {
      if (this.mode !== "play") this.setMode("play");
      this.firstPerson = !this.firstPerson;
      this.hud.setEyeMode(this.firstPerson);
    } else if (act === "drone") {
      if (this.mode === "drone") {
        this.setMode("play");
      } else {
        this.drone.x = this.hero.x;
        this.drone.y = this.hero.y;
        this.setMode("drone", "드론 뷰 · 래미안 원베일리 & 한강 전체 조망");
      }
    } else if (act === "walk") {
      this.setMode("play");
    } else if (act === "goto") {
      const spot = this.world.spots.find((s) => s.id === val);
      this.hud.toggleSheet(false);
      if (!spot) return;
      if (spot.viewOnly) {
        this.skyView = { x: spot.x, y: spot.y, h: spot.h, yaw: spot.yaw, pitch: 0.06, label: `${spot.name} · 드래그로 한강뷰 둘러보기` };
        this.setMode("skyview", this.skyView.label);
        this.hud.toast(`${spot.name} 도착!`);
      } else {
        this.setMode("play");
        this.hero.x = spot.x;
        this.hero.y = spot.y;
        this.hero.h = this.world.collider.groundAt(spot.x, spot.y);
        this.hero.vx = this.hero.vy = this.hero.vh = 0;
        this.hero.yaw = this.camYaw = spot.yaw;
        this.fx.burstDust(spot.x, this.hero.h, spot.y, 8, [0.9, 0.78, 0.5]);
        this.hud.toast(`${spot.name} 이동 완료!`);
      }
    }
  }

  setMode(mode, label = "") {
    this.mode = mode;
    this.hero.visible = !(mode === "play" && this.firstPerson);
    this.hud.setCameraMode(mode, label);
    if (mode !== "play") this.sound.updateMotor(false, 0);
  }

  // ── GTA Melee Hitbox Resolution (NPCs + Destructible Props + Parked Cars!) ──
  resolveAttackHit(atk) {
    const hero = this.hero;
    const fx = Math.sin(hero.yaw), fy = Math.cos(hero.yaw);
    const heavy = atk.combo >= 3 || atk.kind === "air" || atk.kind === "ram";
    const reach = atk.kind === "ram" ? 3.2 : heavy ? 3.0 : 2.35;
    const hitCx = hero.x + fx * (reach * 0.55);
    const hitCy = hero.y + fy * (reach * 0.55);
    let hits = 0;

    // 1. Check NPCs in strike zone
    for (const n of this.npcs.list) {
      if (n.state === "ragdoll") continue;
      const d = Math.hypot(n.x - hitCx, n.y - hitCy);
      if (d <= reach * 0.85) {
        const ko = this.npcs.hitNpc(n, hero.x, hero.y, heavy ? 1.25 : 0.95, heavy);
        this.fx.burstHit(n.x, n.h + 1.25, n.y, heavy);
        this.hud.addPopup(n.x, n.h + 1.9, n.y, ko ? "K.O.!!" : heavy ? "SUPER KICK!" : "POW!", ko ? "ko" : "");
        hits++;
        this.addCrime(n.isGuard ? 1.4 : 0.9);
      }
    }

    // 2. Check 48 Destructible Street Props (benches, umbrellas, cones, bollards, planters!)
    for (const p of this.world.props) {
      const d = Math.hypot(p.x - hitCx, p.y - hitCy);
      if (d <= reach * 0.9 + p.radius) {
        const dx = p.x - hero.x, dy = p.y - hero.y, dl = Math.hypot(dx, dy) || 1;
        const pwr = (heavy ? 15.5 : 9.2) * (p.kind === 4 ? 1.35 : 1.0);
        p.vx = (dx / dl) * pwr + fx * 3.5;
        p.vy = (dy / dl) * pwr + fy * 3.5;
        p.vh = heavy ? 8.2 : 4.8;
        p.vrx = (Math.random() - 0.5) * 16;
        p.vry = (Math.random() - 0.5) * 16;
        p.vrz = (Math.random() - 0.5) * 16;
        p.moving = true;
        p.resetTimer = 0;
        this.fx.burstHit(p.x, p.h + 0.7, p.y, heavy);
        this.sound.playPropHit();
        this.hud.addPopup(p.x, p.h + 1.3, p.y, "SMASH!");
        hits++;
        this.addCrime(0.35);
      }
    }

    // 3. Check Parked Luxury Cars -> Alarm + Horn + Suspension Rock!
    for (const c of this.cars.parked) {
      if (Math.hypot(c.x - hitCx, c.y - hitCy) <= reach + 2.4) {
        this.cars.hitParkedCar(c, this.sound);
        this.fx.burstHit(c.x, c.h + 1.1, c.y, true);
        this.hud.addPopup(c.x, c.h + 2.0, c.y, "🚨 경보기 발동!", "ko");
        hits++;
        this.addCrime(0.8);
      }
    }

    if (hits > 0) {
      this.sound.playImpact(heavy ? 3 : atk.combo);
      this.hitStopT = heavy ? 0.055 : 0.028; // Crisp GTA tactile hit-stop!
      this.shakeT = heavy ? 0.28 : 0.14;
      this.shakeAmp = heavy ? 0.34 : 0.14;
      this.comboCount += hits;
      this.comboDecayT = 3.0;
      const label = atk.kind === "ram" ? `🛴 퀵보드 돌진 ×${this.comboCount}!`
        : heavy ? `🔥 피니시 콤보 ×${this.comboCount}!`
        : `👊 ${this.comboCount} HIT!`;
      this.hud.showCombo(label);
    }
  }

  // Passive Kickboard High-Speed Ram Collision against Props & NPCs!
  checkKickboardRam() {
    if (!this.hero.riding || this.hero.speed < 9.5) return;
    const h = this.hero;
    for (const p of this.world.props) {
      if (p.moving && Math.hypot(p.vx, p.vy) > 5) continue;
      if (Math.hypot(p.x - h.x, p.y - h.y) < 1.1 + p.radius * 0.6) {
        p.vx = h.vx * 1.35 + (Math.random() - 0.5) * 3;
        p.vy = h.vy * 1.35 + (Math.random() - 0.5) * 3;
        p.vh = 6.2;
        p.vrx = (Math.random() - 0.5) * 18;
        p.vrz = (Math.random() - 0.5) * 18;
        p.moving = true;
        this.fx.burstHit(p.x, p.h + 0.6, p.y, false);
        this.sound.playPropHit();
      }
    }
    for (const n of this.npcs.list) {
      if (n.state === "ragdoll" || n.state === "down") continue;
      if (Math.hypot(n.x - h.x, n.y - h.y) < 1.25) {
        this.npcs.hitNpc(n, h.x, h.y, 1.3, true);
        this.fx.burstHit(n.x, n.h + 1.1, n.y, true);
        this.sound.playImpact(3);
        this.shakeT = 0.2; this.shakeAmp = 0.22;
        this.hud.addPopup(n.x, n.h + 1.9, n.y, "🛴 비켜요!!", "ko");
        this.addCrime(1.0);
      }
    }
  }

  addCrime(amount) {
    const prevStars = Math.floor(this.wanted);
    this.wanted = Math.min(5, this.wanted + amount);
    this.wantedDecayT = 16; // Stay out of trouble for 16s to cool down Wanted level
    const curStars = Math.floor(this.wanted);
    if (curStars > prevStars) {
      this.sound.playSirenChirp();
      if (curStars === 1) this.hud.toast("🚨 반포 보안관 출동! 퀵보드로 도망치거나 맞서 싸우세요!", 3000);
    }
    this.hud.setWanted(curStars, curStars >= 1);
  }

  updateZoneLabel() {
    const { x, y } = this.hero;
    let loc = "래미안 원베일리 · 단지 산책로";
    if (y > 330) loc = "반포한강공원 · 잠수교 수변";
    else if (y > 260) loc = "원베일리 한강 연결 보행교";
    else if (Math.hypot(x - 372, y - 20) < 34) loc = "래미안 원베일리 · 석가산 폭포 광장";
    else if (Math.hypot(x - 468, y - 168) < 34) loc = "래미안 원베일리 · 워터라운지 티하우스";
    else if (Math.hypot(x - 444, y + 22) < 32) loc = "래미안 원베일리 · 그랜드 게이트 문주";
    else if (y < -110 && x > 420) loc = "원베일리 스퀘어 · 반포대로 상가";
    else if (x < 145) loc = "아크로리버파크 경계 (옆단지)";
    else {
      // Find nearest One Bailey tower!
      let best = null, bd = 48;
      for (const t of this.world.obTowers) {
        const d = Math.hypot(t.cx - x, t.cy - y);
        if (d < bd) { bd = d; best = t; }
      }
      if (best) loc = `래미안 원베일리 · ${best.name}동 (${best.levels}층) 앞`;
    }
    this.hud.setLocation(loc);
  }

  start() {
    this.lastT = performance.now();
    this.loop = requestAnimationFrame(this._frame);
  }

  _frame = (now) => {
    this.loop = requestAnimationFrame(this._frame);
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastT) / 1000));
    this.lastT = now;

    // Crisp GTA Hit-Stop freeze frame on heavy impacts!
    if (this.hitStopT > 0) {
      this.hitStopT -= rawDt;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const dt = rawDt;
    this.env.uTime.value += dt;

    // Decay combo & wanted level
    if (this.comboDecayT > 0) {
      this.comboDecayT -= dt;
      if (this.comboDecayT <= 0) this.comboCount = 0;
    }
    if (this.wanted > 0) {
      this.wantedDecayT -= dt;
      if (this.wantedDecayT <= 0) {
        this.wanted = Math.max(0, this.wanted - dt * 0.45);
        this.hud.setWanted(Math.floor(this.wanted), this.wanted >= 1);
      }
    }

    const inp = this.hud.readInput();

    if (this.mode === "play") {
      this.camYaw += inp.lookX * 0.0052;
      this.camPitch = clamp(this.camPitch + inp.lookY * 0.0042, -0.35, 1.05);
      this.camDist = clamp(this.camDist * inp.zoom, 2.6, 11.5);

      this.hero.visible = !this.firstPerson;
      this.hero.update(dt, inp, this.camYaw, this.world.collider, this.fx, this.sound, (atk) => this.resolveAttackHit(atk));
      this.checkKickboardRam();

      // Gentle auto-align behind hero when riding kickboard at speed and not dragging look
      if (this.hero.riding && this.hero.speed > 4 && Math.abs(inp.lookX) < 0.2) {
        this.camYaw += angleGap(this.camYaw, this.hero.yaw) * (1 - Math.exp(-2.2 * dt));
      }

      // Dynamic Speed-Warp FOV (thrilling sense of speed on electric kickboard!)
      const targetFov = this.firstPerson ? 76 : (62 + clamp(this.hero.speed / 16, 0, 1) * (this.hero.riding ? 16 : 5));
      this.camCurFov = lerp(this.camCurFov, targetFov, 1 - Math.exp(-8 * dt));
      this.camera.fov = this.camCurFov;
      this.camera.updateProjectionMatrix();

      // Update Kickboard LED Headlight beam uniform!
      this.env.uHeadOn.value = this.hero.riding ? 1.0 : 0.0;
      if (this.hero.riding) {
        this.env.uHeadPos.value.set(this.hero.x, this.hero.h + 1.0, -this.hero.y);
        this.env.uHeadDir.value.set(Math.sin(this.hero.yaw), -0.14, -Math.cos(this.hero.yaw)).normalize();
      }

      // Compute Camera Shake offset
      let shX = 0, shY = 0;
      if (this.shakeT > 0) {
        this.shakeT = Math.max(0, this.shakeT - dt);
        const amp = this.shakeAmp * (this.shakeT / 0.28);
        shX = (Math.random() - 0.5) * amp;
        shY = (Math.random() - 0.5) * amp;
      }

      if (this.firstPerson) {
        const bob = !this.hero.riding && !this.hero.airborne ? Math.abs(Math.sin(this.hero.step)) * 0.055 * Math.min(1, this.hero.speed / 4) : 0;
        this.camera.position.set(this.hero.x + shX, this.hero.h + 1.62 + bob + shY, -this.hero.y);
        this.camera.rotation.set(-this.camPitch, -this.camYaw, 0);
      } else {
        const flat = Math.cos(this.camPitch);
        const cx = this.hero.x - Math.sin(this.camYaw) * flat * this.camDist;
        const cy = this.hero.y - Math.cos(this.camYaw) * flat * this.camDist;
        const ch = Math.max(this.world.collider.groundAt(cx, cy) + 0.5, this.hero.h + 1.75 + Math.sin(this.camPitch) * this.camDist);
        this.camera.position.set(cx + shX, ch + shY, -cy);
        this.camera.rotation.set(-this.camPitch, -this.camYaw, 0);
      }

      this.hud.setScooterState(this.hero.riding, this.hero.speed * 3.6);
      this.updateZoneLabel();
    } else if (this.mode === "skyview") {
      this.skyView.yaw += inp.lookX * 0.0045;
      this.skyView.pitch = clamp(this.skyView.pitch + inp.lookY * 0.0038, -0.6, 0.75);
      this.camera.fov = clamp(this.camera.fov * inp.zoom, 30, 82);
      this.camera.updateProjectionMatrix();
      this.camera.position.set(this.skyView.x, this.skyView.h, -this.skyView.y);
      this.camera.rotation.set(-this.skyView.pitch, -this.skyView.yaw, 0);
    } else if (this.mode === "drone") {
      this.drone.yaw += inp.lookX * 0.005 + (Math.abs(inp.lookX) < 0.1 ? 0.06 * dt : 0);
      this.drone.pitch = clamp(this.drone.pitch + inp.lookY * 0.004, 0.15, 1.35);
      this.drone.dist = clamp(this.drone.dist * inp.zoom, 70, 850);
      if (inp.power > 0.05) {
        const dSpd = this.drone.dist * 0.65 * dt;
        const a = this.drone.yaw + Math.atan2(inp.moveX, inp.moveY);
        this.drone.x += Math.sin(a) * dSpd;
        this.drone.y += Math.cos(a) * dSpd;
      }
      const flat = Math.cos(this.drone.pitch);
      const cx = this.drone.x - Math.sin(this.drone.yaw) * flat * this.drone.dist;
      const cy = this.drone.y - Math.cos(this.drone.yaw) * flat * this.drone.dist;
      const ch = Math.max(15, 25 + Math.sin(this.drone.pitch) * this.drone.dist);
      this.camera.fov = 56;
      this.camera.updateProjectionMatrix();
      this.camera.position.set(cx, ch, -cy);
      this.camera.rotation.set(-this.drone.pitch, -this.drone.yaw, 0);
    }

    this.camera.updateMatrixWorld();

    // Update World Entities, Physics Props, Cars & Ambient/Impact Particles
    this.world.updateProps(dt, this.world.collider);
    this.npcs.update(dt, this.hero, Math.floor(this.wanted), this.world.collider, this.fx);
    this.cars.update(dt, this.world.ground);
    this.fx.emitAmbient(dt, this.hero.x, this.hero.h, this.hero.y, this.world.waterfallPos);
    this.fx.update(dt, this.camera);

    // Update Radar & Floating World Speech Tags
    const viewYaw = this.mode === "drone" ? this.drone.yaw : this.mode === "skyview" ? this.skyView.yaw : this.camYaw;
    this.hud.drawRadar(this.world.radar, this.hero, viewYaw, this.npcs.list, Math.floor(this.wanted));
    this.hud.updateWorldTags(dt, this.camera, this.npcs.list);

    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.loop);
    this.stop.abort();
    this.sound.dispose();
    this.hud.dispose();
    this.fx?.dispose();
    this.hero?.dispose();
    this.npcs?.dispose();
    this.cars?.dispose();
    this.world?.dispose();
    this.skyRig?.dispose();
    this.renderer?.dispose();
  }
}
