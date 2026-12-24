// Articulated 3D Hero Character (Run Default + 3-Hit GTA Melee Combo + Electric Kickboard),
// 38 Reactive GTA NPCs (Residents, Joggers, Security Guards with Ragdoll Knockback & Chase/Flee AI),
// and Detailed Multi-Part Luxury Cars with Alarm & Suspension Rocking Physics.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Group,
  Mesh, ShaderMaterial, Vector3,
} from "../vendor/three.js?v=188";
import { createSolidMaterial, createVertexColorMaterial } from "./shaders.js?v=20261224a";
import { ColorMeshBuilder } from "./world.js?v=20261224a";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angleGap = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// ── Shared Articulated Humanoid Rig Factory (Smooth Urban Silhouette) ──
function createHumanoidRig(env, palette, { isGuard = false, isHero = false } = {}) {
  const mat = createVertexColorMaterial(env, `hum_${palette.key}`, { metalness: isHero ? 0.14 : 0.06, roughness: 0.62 });
  const root = new Group();
  const body = new Group(); // Pelvis / root pivot at y = 0.92
  body.position.y = 0.92;
  root.add(body);

  const mkPart = (buildFn) => {
    const b = new ColorMeshBuilder();
    buildFn(b);
    const m = new Mesh(b.toGeometry(), mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // Torso (layered athletic jacket + inner tee + collar/zipper)
  const torso = new Group();
  torso.add(mkPart((b) => {
    b.box(0, 0.24, 0, 0.42, 0.50, 0.24, palette.coat);
    b.box(0, 0.46, 0.01, 0.46, 0.11, 0.25, palette.coat); // Broad athletic shoulders
    b.box(0, 0.24, 0.125, 0.10, 0.46, 0.02, palette.inner); // Inner shirt stripe
    b.box(0, 0.02, 0, 0.39, 0.08, 0.23, palette.trim); // Belt / hem trim
    if (isHero) {
      // Hero sleek champagne-gold backpack / collar accent
      b.box(0, 0.28, -0.17, 0.28, 0.36, 0.12, "#242A34");
      b.box(0, 0.38, -0.235, 0.22, 0.05, 0.02, "#E5BD78");
    }
    if (isGuard) {
      // Security guard gold chest badge & radio
      b.box(0.11, 0.36, 0.13, 0.06, 0.07, 0.02, "#F5C542");
      b.box(-0.14, 0.44, 0.08, 0.05, 0.09, 0.05, "#1E2228");
    }
  }));
  body.add(torso);

  // Head + Hair + Expressive Face / Guard Cap
  const head = new Group();
  head.position.set(0, 0.54, 0);
  head.add(mkPart((b) => {
    b.cylinder(0, 0.03, 0, 0.055, 0.062, 0.09, palette.skin, 8);
    b.box(0, 0.16, 0, 0.21, 0.22, 0.21, palette.skin);
    // Hair volume
    b.box(0, 0.25, -0.02, 0.225, 0.10, 0.22, palette.hair);
    b.box(0, 0.18, -0.105, 0.22, 0.16, 0.05, palette.hair);
    // Eyes & sunglasses (Hero wears sleek Banpo shades!)
    if (isHero) {
      b.box(0, 0.17, 0.112, 0.19, 0.055, 0.03, "#141820");
    } else {
      b.box(-0.048, 0.17, 0.108, 0.028, 0.022, 0.015, "#1E1B18");
      b.box(0.048, 0.17, 0.108, 0.028, 0.022, 0.015, "#1E1B18");
    }
    if (isGuard) {
      b.box(0, 0.29, 0.01, 0.23, 0.07, 0.23, "#1B2A4A");
      b.box(0, 0.26, 0.13, 0.21, 0.025, 0.10, "#121D34");
    }
  }));
  torso.add(head);

  // Arms (shoulder pivot -> upper arm + elbow pivot -> forearm & fist)
  const mkArm = (side) => {
    const sh = new Group();
    sh.position.set(side * 0.27, 0.45, 0);
    sh.add(mkPart((b) => {
      b.cylinder(0, -0.14, 0, 0.062, 0.054, 0.28, palette.coat, 8);
    }));
    const el = new Group();
    el.position.set(0, -0.27, 0);
    el.add(mkPart((b) => {
      b.cylinder(0, -0.13, 0, 0.052, 0.044, 0.25, palette.coat, 8);
      b.box(0, -0.27, 0.01, 0.09, 0.10, 0.095, isHero ? "#252930" : palette.skin); // Hero fingerless combat gloves!
    }));
    sh.add(el);
    torso.add(sh);
    return { sh, el };
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);

  // Legs (hip pivot -> thigh + knee pivot -> shin & sneaker)
  const mkLeg = (side) => {
    const hip = new Group();
    hip.position.set(side * 0.115, 0, 0);
    hip.add(mkPart((b) => {
      b.cylinder(0, -0.22, 0, 0.078, 0.066, 0.44, palette.pants, 8);
    }));
    const knee = new Group();
    knee.position.set(0, -0.44, 0);
    knee.add(mkPart((b) => {
      b.cylinder(0, -0.20, 0, 0.064, 0.050, 0.40, palette.pants, 8);
      // Stylish sneaker with crisp white sole
      b.box(0, -0.43, 0.05, 0.11, 0.09, 0.24, palette.shoe);
      b.box(0, -0.465, 0.05, 0.115, 0.032, 0.25, "#F2EFE9");
    }));
    hip.add(knee);
    body.add(hip);
    return { hip, knee };
  };
  const legL = mkLeg(-1);
  const legR = mkLeg(1);

  return { root, body, torso, head, armL, armR, legL, legR, mat };
}

// ── 3D Electric Kickboard (전동 퀵보드) with Upright Wheels, LED Headlight, Cyan Under-Deck Strip & Brake Light ──
function createKickboardMesh(env) {
  const g = new Group();
  const b = new ColorMeshBuilder();
  // Anodized matte-black aluminum standing deck + rear fender
  b.box(0, 0.17, 0.0, 0.25, 0.055, 0.96, "#1E232B");
  b.box(0, 0.20, 0.0, 0.21, 0.015, 0.84, "#303846"); // Non-slip grip tape
  b.box(0, 0.25, -0.49, 0.13, 0.03, 0.20, "#242A33"); // Rear fender
  // Front fork + angled steering stem
  b.box(0, 0.65, 0.45, 0.055, 0.96, 0.055, "#2A303C");
  b.box(0, 0.25, 0.50, 0.13, 0.22, 0.055, "#3A4250"); // Front suspension fork
  // T-Handlebar + rubber grips + digital display pod
  b.box(0, 1.14, 0.44, 0.56, 0.04, 0.04, "#1C2026");
  b.box(-0.24, 1.14, 0.44, 0.12, 0.052, 0.052, "#0EA5E9");
  b.box(0.24, 1.14, 0.44, 0.12, 0.052, 0.052, "#0EA5E9");
  b.box(0, 1.16, 0.44, 0.11, 0.04, 0.07, "#0F172A");

  const scooterMat = createVertexColorMaterial(env, "kickboard", { metalness: 0.62, roughness: 0.28 });
  const bodyMesh = new Mesh(b.toGeometry(), scooterMat);
  bodyMesh.castShadow = true;
  g.add(bodyMesh);

  // Upright Rolling Pneumatic Wheels (oriented along X-axis with alloy rim hubs!)
  const wb = new ColorMeshBuilder();
  wb.cylinder(0, 0, 0, 0.145, 0.145, 0.085, "#15171A", 14);
  wb.cylinder(0, 0, 0, 0.082, 0.082, 0.092, "#C8D0DC", 10);
  const wheelGeo = wb.toGeometry();
  for (const wz of [0.55, -0.51]) {
    const wMesh = new Mesh(wheelGeo, scooterMat);
    wMesh.position.set(0, 0.145, wz);
    wMesh.rotation.z = Math.PI / 2;
    wMesh.castShadow = true;
    g.add(wMesh);
  }

  // Glowing Cyan Under-Deck Neon Accent + Bright White LED Headlight + Red Brake Taillight!
  const glowB = new ColorMeshBuilder();
  glowB.box(0, 0.145, 0, 0.265, 0.024, 0.82, "#22D3EE"); // Electric cyan strip
  glowB.box(0, 1.07, 0.50, 0.09, 0.06, 0.04, "#FFFFFF");  // Bright headlight
  glowB.box(0, 0.21, -0.55, 0.16, 0.04, 0.04, "#FF2E3B"); // Red taillight
  const glowMesh = new Mesh(glowB.toGeometry(), new ShaderMaterial({
    vertexShader: `varying vec3 vCol; void main() { vCol = color; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vCol; void main() { gl_FragColor = vec4(vCol * 1.45, 1.0); }`,
    vertexColors: true,
  }));
  g.add(glowMesh);

  g.visible = false;
  return g;
}

// ── Glowing Melee Slash Arc FX Mesh (flashes during GTA Punch / Roundhouse Kick!) ──
function createSlashArc() {
  const pos = [], uv = [], idx = [];
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const a = -1.2 + (i / segs) * 2.4;
    const cs = Math.cos(a), sn = Math.sin(a);
    pos.push(sn * 0.55, 0, cs * 0.55, sn * 1.55, 0, cs * 1.55);
    uv.push(i / segs, 0, i / segs, 1);
    if (i < segs) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geo.setIndex(idx);
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: { uAlpha: { value: 0 }, uColor: { value: new Vector3(1, 0.72, 0.25) } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uAlpha; uniform vec3 uColor; varying vec2 vUv;
      void main() { float a = sin(vUv.x * 3.14159) * sin(vUv.y * 3.14159) * uAlpha; gl_FragColor = vec4(uColor, a); }`,
  });
  const m = new Mesh(geo, mat);
  m.visible = false;
  m.renderOrder = 25;
  return m;
}

// ── Hero Controller (Run Default + Kickboard + 3-Hit GTA Melee Combat) ──
export class HeroPlayer {
  constructor(scene, env, startX, startY, startH) {
    this.rig = createHumanoidRig(env, {
      key: "hero", coat: "#1D2736", inner: "#ECE7DD", trim: "#D4AE70",
      pants: "#232830", shoe: "#F2EFE8", skin: "#E5B594", hair: "#241D18",
    }, { isHero: true });
    this.kickboard = createKickboardMesh(env);
    this.rig.root.add(this.kickboard);

    this.slash = createSlashArc();
    this.rig.root.add(this.slash);

    scene.add(this.rig.root);

    this.x = startX;
    this.y = startY;
    this.h = startH;
    this.vx = 0;
    this.vy = 0;
    this.vh = 0;
    this.yaw = 0;       // 0 = facing North (+y in world, -z in Three.js)
    this.speed = 0;
    this.step = 0;
    this.idleT = 0;
    this.airborne = false;

    // Modes: Run is DEFAULT!
    this.runDefault = true;
    this.riding = false;
    this.bank = 0;
    this.boostTimer = 0;

    // GTA 3-Hit Combat State Machine
    this.attack = null; // { kind: 1|2|3|'air'|'ram', t, dur, hitDone, lungeDone }
    this.comboStep = 0;
    this.comboResetT = 0;
    this.dustT = 0;
    this.visible = true;
  }

  toggleKickboard(sound, fx) {
    this.riding = !this.riding;
    this.kickboard.visible = this.riding;
    sound.playKickboardToggle(this.riding);
    fx.burstDust(this.x, this.h, this.y, 7, this.riding ? [0.25, 0.85, 1.0] : [0.85, 0.8, 0.72]);
    return this.riding;
  }

  triggerJump(sound, fx) {
    if (this.airborne) return false;
    this.airborne = true;
    this.vh = this.riding ? 7.6 : 6.5;
    sound.playJump(this.riding);
    fx.burstDust(this.x, this.h, this.y, 6);
    return true;
  }

  triggerAttack(sound) {
    // Allow snappy combo cancel in the last 35% of current swing!
    if (this.attack && this.attack.t < this.attack.dur * 0.65) return null;

    if (this.riding) {
      this.boostTimer = 0.55;
      this.attack = { kind: "ram", combo: 3, t: 0, dur: 0.42, hitAt: 0.10, hitDone: false };
      sound.playSwing(true);
      return this.attack;
    }
    if (this.airborne) {
      this.vh = Math.min(this.vh, -6.5);
      this.attack = { kind: "air", combo: 3, t: 0, dur: 0.46, hitAt: 0.14, hitDone: false };
      sound.playSwing(true);
      return this.attack;
    }

    this.comboStep = this.comboResetT > 0 ? (this.comboStep % 3) + 1 : 1;
    this.comboResetT = 1.05;
    const heavy = this.comboStep === 3;
    this.attack = {
      kind: this.comboStep,
      combo: this.comboStep,
      t: 0,
      dur: heavy ? 0.48 : 0.30,
      hitAt: heavy ? 0.16 : 0.09,
      hitDone: false,
      lunge: heavy ? 8.5 : 5.2,
    };
    sound.playSwing(heavy);
    return this.attack;
  }

  update(dt, input, camYaw, collider, fx, sound, onAttackHit) {
    this.idleT += dt;
    if (this.comboResetT > 0) this.comboResetT -= dt;
    if (this.boostTimer > 0) this.boostTimer -= dt;

    // 1. Compute desired velocity (RUN IS DEFAULT! Light tilt = walk, normal/full push = fast athletic run)
    const { moveX, moveY, power, sprintKey } = input;
    let targetVx = 0, targetVy = 0, targetYaw = this.yaw;

    if (power > 0.05) {
      targetYaw = camYaw + Math.atan2(moveX, moveY);
      let topSpeed;
      if (this.riding) {
        const boost = this.boostTimer > 0 ? 1.38 : 1.0;
        topSpeed = (sprintKey ? 17.5 : 15.2) * Math.min(1, power * 1.15) * boost;
      } else if (this.runDefault) {
        // Run default: gentle tilt < 0.35 walks, >= 0.35 runs briskly (7.6 m/s!), Shift = 9.4 m/s!
        topSpeed = power < 0.35 ? lerp(1.6, 3.0, power / 0.35) : lerp(5.4, sprintKey ? 9.4 : 7.8, (power - 0.35) / 0.65);
      } else {
        topSpeed = lerp(1.6, 3.6, power);
      }
      targetVx = Math.sin(targetYaw) * topSpeed;
      targetVy = Math.cos(targetYaw) * topSpeed;
    }

    // Add forward combat lunge when punching/kicking!
    if (this.attack && this.attack.lunge && this.attack.t < this.attack.hitAt + 0.06) {
      targetVx += Math.sin(this.yaw) * this.attack.lunge;
      targetVy += Math.cos(this.yaw) * this.attack.lunge;
    }
    if (this.riding && this.boostTimer > 0 && power <= 0.05) {
      targetVx = Math.sin(this.yaw) * 16.5;
      targetVy = Math.cos(this.yaw) * 16.5;
    }

    const accel = this.airborne ? 2.5 : this.riding ? (power > 0.05 ? 4.8 : 3.2) : (power > 0.05 ? 11.5 : 13.0);
    const k = 1 - Math.exp(-accel * dt);
    this.vx = lerp(this.vx, targetVx, k);
    this.vy = lerp(this.vy, targetVy, k);

    const prevX = this.x, prevY = this.y;
    const next = collider.resolve(this.x + this.vx * dt, this.y + this.vy * dt, this.riding ? 0.65 : 0.50);
    this.x = next.x;
    this.y = next.y;
    if (next.hit && this.riding && Math.hypot(this.vx, this.vy) > 6) {
      this.vx *= 0.45; this.vy *= 0.45;
    }

    const actualSpd = Math.hypot(this.x - prevX, this.y - prevY) / Math.max(dt, 1e-4);
    this.speed = lerp(this.speed, actualSpd, 1 - Math.exp(-14 * dt));

    // Smooth yaw rotation + realistic kickboard banking on turns
    if (power > 0.05 && (!this.attack || this.attack.t < 0.08)) {
      const turnRate = this.riding ? 7.5 : 13.5;
      const g = angleGap(this.yaw, targetYaw);
      this.yaw += g * (1 - Math.exp(-turnRate * dt));
      const desiredBank = this.riding ? clamp(-g * 0.65 * Math.min(1, this.speed / 10), -0.42, 0.42) : 0;
      this.bank = lerp(this.bank, desiredBank, 1 - Math.exp(-10 * dt));
    } else {
      this.bank = lerp(this.bank, 0, 1 - Math.exp(-9 * dt));
    }

    // Vertical gravity & terrain following
    const gh = collider.groundAt(this.x, this.y);
    if (this.airborne || this.h > gh + 0.25) {
      this.vh -= 19.5 * dt;
      this.h += this.vh * dt;
      if (this.h <= gh) {
        const hardLand = this.vh < -9;
        this.h = gh;
        this.vh = 0;
        this.airborne = false;
        if (hardLand) fx.burstDust(this.x, this.h, this.y, 10);
      }
    } else {
      this.h = lerp(this.h, gh, 1 - Math.exp(-22 * dt));
      this.vh = 0;
    }

    // Footstep dust & kickboard tire drift sparks
    if (!this.airborne && this.speed > 3.5) {
      this.dustT += dt * (this.riding ? 14 : 9);
      if (this.dustT >= 1) {
        this.dustT = 0;
        if (this.riding && Math.abs(this.bank) > 0.16) {
          fx.burstDust(this.x, this.h, this.y, 2, [0.3, 0.9, 1.0]);
        } else {
          fx.burstDust(this.x, this.h, this.y, 1);
        }
      }
    }

    // Update electric kickboard motor hum
    sound.updateMotor(this.riding, clamp(this.speed / 16, 0, 1));

    // Advance GTA Attack Combat Swing
    if (this.attack) {
      this.attack.t += dt;
      if (!this.attack.hitDone && this.attack.t >= this.attack.hitAt) {
        this.attack.hitDone = true;
        onAttackHit?.(this.attack);
      }
      if (this.attack.t >= this.attack.dur) {
        this.attack = null;
      }
    }

    this._animatePose(dt);
  }

  _animatePose(dt) {
    const { root, body, torso, head, armL, armR, legL, legR } = this.rig;
    root.visible = this.visible;
    // Three.js +z faces south, our yaw=0 faces north (-z), so Three.js rotation.y = Math.PI - yaw!
    root.position.set(this.x, this.h, -this.y);
    root.rotation.set(0, Math.PI - this.yaw, 0);

    // Reset base transforms
    body.position.set(0, this.riding ? 1.07 : 0.92, 0);
    body.rotation.set(0, 0, this.riding ? this.bank : 0);
    torso.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    this.slash.visible = false;

    if (this.riding) {
      // Cool athletic electric kickboard riding stance!
      body.rotation.y = 0.25;
      torso.rotation.set(0.18, -0.22, 0);
      armL.sh.rotation.set(-0.95, 0.12, 0.14); armL.el.rotation.set(-0.35, 0, 0);
      armR.sh.rotation.set(-0.95, -0.12, -0.14); armR.el.rotation.set(-0.35, 0, 0);
      legL.hip.rotation.set(-0.22, 0, 0); legL.knee.rotation.set(0.32, 0, 0);
      legR.hip.rotation.set(0.28, 0, 0); legR.knee.rotation.set(0.22, 0, 0);
      this.kickboard.rotation.z = this.bank;

      if (this.attack && this.attack.kind === "ram") {
        const u = Math.sin((this.attack.t / this.attack.dur) * Math.PI);
        legR.hip.rotation.set(-0.3, 0, -1.15 * u);
        torso.rotation.y = -0.5 * u;
        this.slash.visible = true;
        this.slash.position.set(0.4, 0.95, 0.2);
        this.slash.rotation.set(0, 0.6, 0.2);
        this.slash.material.uniforms.uAlpha.value = u * 0.85;
        this.slash.material.uniforms.uColor.value.set(0.2, 0.9, 1.0);
      }
      return;
    }

    // Athletic Run / Walk / Jump stride
    this.step += (this.speed > 0.2 ? (2.2 + this.speed * 1.45) : 0) * dt;
    const runF = clamp((this.speed - 2.2) / 4.5, 0, 1);
    const go = clamp(this.speed / 1.4, 0, 1);
    const s = Math.sin(this.step), c = Math.cos(this.step);

    if (this.airborne) {
      body.position.y = 0.98;
      torso.rotation.x = 0.16;
      legL.hip.rotation.x = -0.68; legL.knee.rotation.x = 0.95;
      legR.hip.rotation.x = 0.25; legR.knee.rotation.x = 0.65;
      armL.sh.rotation.set(-0.6, 0, 0.35); armL.el.rotation.x = -0.6;
      armR.sh.rotation.set(-0.6, 0, -0.35); armR.el.rotation.x = -0.6;
    } else {
      const amp = lerp(0.42, 0.98, runF) * go;
      const bounce = Math.abs(c) * lerp(0.025, 0.085, runF) * go;
      body.position.y = 0.92 + bounce;
      torso.rotation.set(lerp(0.02, 0.24, runF) * go + Math.sin(this.idleT * 2.2) * 0.015, -s * 0.18 * go, c * 0.04 * go);
      legL.hip.rotation.x = -s * amp;
      legL.knee.rotation.x = Math.max(0.04, (s * 0.7 + 0.55) * amp * 1.35);
      legR.hip.rotation.x = s * amp;
      legR.knee.rotation.x = Math.max(0.04, (-s * 0.7 + 0.55) * amp * 1.35);
      const armA = lerp(0.38, 1.08, runF) * go;
      armL.sh.rotation.set(s * armA, 0, 0.12);
      armL.el.rotation.x = -lerp(0.25, 1.35, runF) * go - 0.15;
      armR.sh.rotation.set(-s * armA, 0, -0.12);
      armR.el.rotation.x = -lerp(0.25, 1.35, runF) * go - 0.15;
    }

    // Override upper/full body with explosive GTA 3-Hit Combo poses!
    if (this.attack) {
      const u = clamp(this.attack.t / this.attack.dur, 0, 1);
      const snap = Math.sin(Math.min(1, u * 1.65) * Math.PI);
      if (this.attack.kind === 1) {
        // Combo 1: Snappy Right Cross Straight Punch!
        torso.rotation.y = 0.75 * snap;
        torso.rotation.x = 0.22 * snap;
        armR.sh.rotation.set(-1.55 * snap, -0.2 * snap, -0.12);
        armR.el.rotation.x = -0.12;
        armL.sh.rotation.set(-0.55 * snap, 0.2, 0.25);
        armL.el.rotation.x = -1.45;
        this.slash.visible = true;
        this.slash.position.set(0.15, 1.32, 0.55);
        this.slash.rotation.set(0.2, 0, -0.35);
        this.slash.material.uniforms.uAlpha.value = snap * 0.78;
        this.slash.material.uniforms.uColor.value.set(1.0, 0.82, 0.35);
      } else if (this.attack.kind === 2) {
        // Combo 2: Wide Left Hook Sweep!
        torso.rotation.y = -0.95 * snap;
        torso.rotation.x = 0.25 * snap;
        armL.sh.rotation.set(-1.42 * snap, 0.65 * snap, 0.55 * snap);
        armL.el.rotation.x = -0.75 * snap;
        armR.sh.rotation.set(-0.4, 0, -0.2);
        armR.el.rotation.x = -1.35;
        this.slash.visible = true;
        this.slash.position.set(0, 1.30, 0.45);
        this.slash.rotation.set(0.15, -0.4 + u * 1.4, 0.1);
        this.slash.material.uniforms.uAlpha.value = snap * 0.88;
        this.slash.material.uniforms.uColor.value.set(1.0, 0.52, 0.16);
      } else {
        // Combo 3 / Air Slam: 360° Spinning Roundhouse Kick Finisher!
        body.rotation.y = u * Math.PI * 2;
        body.position.y += Math.sin(u * Math.PI) * 0.42;
        torso.rotation.x = -0.28 * snap;
        legR.hip.rotation.set(-1.35 * snap, 0, -0.55 * snap);
        legR.knee.rotation.x = 0.15;
        armL.sh.rotation.set(-0.4, 0, 0.85 * snap);
        armR.sh.rotation.set(-0.4, 0, -0.85 * snap);
        this.slash.visible = true;
        this.slash.position.set(0, 1.12, 0.1);
        this.slash.rotation.set(0.08, u * Math.PI * 2, 0);
        this.slash.material.uniforms.uAlpha.value = snap * 1.0;
        this.slash.material.uniforms.uColor.value.set(1.0, 0.32, 0.12);
      }
    }
  }

  dispose() {
    this.rig.mat.dispose();
    this.slash.geometry.dispose();
    this.slash.material.dispose();
  }
}

// ── 38 Reactive GTA NPCs (Banpo Residents, Joggers & Chasing Security Guards!) ──
const NPC_PALETTES = [
  { key: "n1", coat: "#D8CFC2", inner: "#FFFFFF", trim: "#9A8F7E", pants: "#2D3138", shoe: "#ECE8DF", skin: "#E8BA9A", hair: "#2B221B" },
  { key: "n2", coat: "#32445C", inner: "#DCE4EE", trim: "#253345", pants: "#3E434B", shoe: "#292725", skin: "#DFAD8D", hair: "#1F1B18" },
  { key: "n3", coat: "#8C4A42", inner: "#F4ECE4", trim: "#6B342E", pants: "#24272C", shoe: "#E6E2DA", skin: "#EBC0A3", hair: "#473225" },
  { key: "n4", coat: "#526B56", inner: "#F2EFE8", trim: "#3A4E3E", pants: "#7D705C", shoe: "#EDEAE2", skin: "#E2B292", hair: "#2A211B" },
  { key: "n5", coat: "#3A3B40", inner: "#D5B886", trim: "#222428", pants: "#23252A", shoe: "#F0ECE4", skin: "#E7B798", hair: "#3B2B20" },
];
const GUARD_PALETTE = {
  key: "guard", coat: "#1D325C", inner: "#E8EEF7", trim: "#D4AF37",
  pants: "#162442", shoe: "#181A1E", skin: "#DFAD8D", hair: "#1E1B18",
};

const HIT_QUIPS = [
  "어이쿠!!",
  "원베일리에서 뭐하는 거야!!",
  "보안실 불러!!",
  "내 50억 아파트 앞이야!!",
  "아악!! 112 신고!!",
  "진정하세요!!",
  "살려줘요!!",
  "미쳤나 봐!!",
];
const GUARD_QUIPS = [
  "거기 서!! 보안팀이다!!",
  "난동꾼 확보 중!!",
  "멈춰! 당장 멈춰!!",
];

export class NpcCrowd {
  constructor(scene, env, collider) {
    this.scene = scene;
    this.list = [];

    // Curated patrol routes inside One Bailey Central Plaza, Tea House, Gate/Square, Riverfront, Hangang Park!
    const routes = [
      [[362, -16], [362, 22], [382, 22], [382, -16]],
      [[356, -40], [388, -40], [388, 42], [356, 42]],
      [[454, 155], [482, 155], [482, 182], [454, 182]],
      [[434, -32], [456, -32], [456, -8], [434, -8]],
      [[455, -135], [488, -145], [472, -118]],
      [[336, 180], [360, 225], [344, 260], [332, 210]],
      [[336, 372], [382, 375], [378, 405], [336, 398]],
      [[275, 20], [345, 18], [350, -14], [280, -10]],
      [[155, 50], [210, 62], [195, 95], [145, 80]],
    ];

    let idx = 0;
    for (let r = 0; r < routes.length; r++) {
      const pts = routes[r];
      const perRoute = r < 4 ? 5 : 3;
      for (let k = 0; k < perRoute; k++) {
        const isGuard = (idx % 6 === 2);
        const isJogger = !isGuard && (idx % 4 === 1);
        const pal = isGuard ? GUARD_PALETTE : NPC_PALETTES[idx % NPC_PALETTES.length];
        const rig = createHumanoidRig(env, pal, { isGuard });
        const startPt = pts[k % pts.length];
        const sx = startPt[0] + (Math.random() - 0.5) * 8;
        const sy = startPt[1] + (Math.random() - 0.5) * 8;
        const res = collider.resolve(sx, sy, 0.6);
        const sh = collider.groundAt(res.x, res.y);
        rig.root.position.set(res.x, sh, -res.y);
        scene.add(rig.root);

        this.list.push({
          id: idx++,
          rig,
          isGuard,
          isJogger,
          route: pts,
          wp: (k + 1) % pts.length,
          x: res.x, y: res.y, h: sh,
          vx: 0, vy: 0, vh: 0,
          yaw: Math.random() * 6.28,
          step: Math.random() * 6.28,
          speed: isJogger ? 3.8 : 1.55 + Math.random() * 0.45,
          state: "patrol", // 'patrol' | 'ragdoll' | 'down' | 'flee' | 'chase'
          stateT: 0,
          rotX: 0, rotZ: 0, vRotX: 0, vRotZ: 0,
          hp: isGuard ? 3 : 2,
          quip: "",
          quipT: 0,
        });
      }
    }
  }

  hitNpc(npc, fromX, fromY, power, heavy) {
    const dx = npc.x - fromX, dy = npc.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d, ny = dy / d;
    const launch = heavy ? 14.5 : 8.2;
    npc.vx = nx * launch * power;
    npc.vy = ny * launch * power;
    npc.vh = heavy ? 7.8 : 4.2;
    npc.vRotX = (Math.random() - 0.5) * 14 + (heavy ? 10 : 5);
    npc.vRotZ = (Math.random() - 0.5) * 14;
    npc.state = "ragdoll";
    npc.stateT = 0;
    npc.hp = Math.max(0, npc.hp - (heavy ? 2 : 1));
    npc.quip = HIT_QUIPS[Math.floor(Math.random() * HIT_QUIPS.length)];
    npc.quipT = 2.8;
    return npc.hp <= 0;
  }

  update(dt, hero, wanted, collider, fx) {
    for (const n of this.list) {
      if (n.quipT > 0) n.quipT -= dt;

      if (n.state === "ragdoll") {
        n.stateT += dt;
        n.vh -= 19.5 * dt;
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.h += n.vh * dt;
        n.rotX += n.vRotX * dt;
        n.rotZ += n.vRotZ * dt;

        const res = collider.resolve(n.x, n.y, 0.5);
        if (res.hit) { n.x = res.x; n.y = res.y; n.vx *= -0.4; n.vy *= -0.4; }
        const gh = collider.groundAt(n.x, n.y);
        if (n.h <= gh) {
          n.h = gh;
          if (Math.abs(n.vh) > 2.4) {
            n.vh = -n.vh * 0.35;
            n.vx *= 0.58; n.vy *= 0.58;
            fx.burstDust(n.x, n.h, n.y, 4);
          } else {
            n.vh = 0;
            n.state = "down";
            n.stateT = 0;
            n.rotX = Math.PI * 0.48;
            n.rotZ = (Math.random() - 0.5) * 0.6;
          }
        }
        n.rig.root.position.set(n.x, n.h + 0.18, -n.y);
        n.rig.root.rotation.set(n.rotX, Math.PI - n.yaw, n.rotZ);
        continue;
      }

      if (n.state === "down") {
        n.stateT += dt;
        n.vx *= Math.exp(-8 * dt);
        n.vy *= Math.exp(-8 * dt);
        n.rig.root.position.set(n.x, n.h + 0.14, -n.y);
        n.rig.root.rotation.set(n.rotX, Math.PI - n.yaw, n.rotZ);
        if (n.stateT > 2.4) {
          n.rotX = n.rotZ = 0;
          n.hp = n.isGuard ? 3 : 2;
          n.state = n.isGuard ? "chase" : "flee";
          n.stateT = 0;
          if (n.isGuard) {
            n.quip = GUARD_QUIPS[Math.floor(Math.random() * GUARD_QUIPS.length)];
            n.quipT = 2.6;
          }
        }
        continue;
      }

      // Active AI: Guards chase player if Wanted >= 1!
      const distHero = Math.hypot(hero.x - n.x, hero.y - n.y);
      if (n.isGuard && wanted >= 1 && distHero < 140) {
        if (n.state !== "chase") {
          n.state = "chase";
          n.quip = GUARD_QUIPS[Math.floor(Math.random() * GUARD_QUIPS.length)];
          n.quipT = 2.4;
        }
      } else if (n.isGuard && wanted === 0 && n.state === "chase") {
        n.state = "patrol";
      }

      let tx = n.x, ty = n.y, spd = n.speed;
      if (n.state === "flee") {
        n.stateT += dt;
        const dx = n.x - hero.x, dy = n.y - hero.y, l = Math.hypot(dx, dy) || 1;
        tx = n.x + (dx / l) * 12;
        ty = n.y + (dy / l) * 12;
        spd = 5.4;
        if (n.stateT > 8 || distHero > 65) n.state = "patrol";
      } else if (n.state === "chase") {
        tx = hero.x; ty = hero.y;
        spd = 5.2 + Math.min(2.2, wanted * 0.45);
        // Guard bump pushes player slightly if very close
        if (distHero < 1.35 && !hero.attack) {
          const dx = hero.x - n.x, dy = hero.y - n.y, l = Math.hypot(dx, dy) || 1;
          hero.vx += (dx / l) * 4.5;
          hero.vy += (dy / l) * 4.5;
          n.quip = "잡았다!! 진정하세요!!";
          n.quipT = 1.6;
        }
      } else {
        const wp = n.route[n.wp];
        tx = wp[0]; ty = wp[1];
        if (Math.hypot(tx - n.x, ty - n.y) < 3.2) n.wp = (n.wp + 1) % n.route.length;
      }

      const dx = tx - n.x, dy = ty - n.y;
      const dist = Math.hypot(dx, dy) || 1;
      const desiredYaw = Math.atan2(dx, dy);
      n.yaw += angleGap(n.yaw, desiredYaw) * (1 - Math.exp(-7 * dt));
      const next = collider.resolve(n.x + Math.sin(n.yaw) * spd * dt, n.y + Math.cos(n.yaw) * spd * dt, 0.48);
      if (next.hit && n.state === "patrol") n.wp = (n.wp + 1) % n.route.length;
      n.x = next.x; n.y = next.y;
      n.h = lerp(n.h, collider.groundAt(n.x, n.y), 1 - Math.exp(-16 * dt));

      // Animate walk / jog / panic flee arms
      n.step += (2.4 + spd * 1.45) * dt;
      const s = Math.sin(n.step);
      const runF = clamp((spd - 1.8) / 3.5, 0, 1);
      const amp = lerp(0.45, 0.9, runF);
      const { root, body, torso, armL, armR, legL, legR } = n.rig;
      root.position.set(n.x, n.h, -n.y);
      root.rotation.set(0, Math.PI - n.yaw, 0);
      body.position.y = 0.92 + Math.abs(Math.cos(n.step)) * lerp(0.02, 0.07, runF);
      torso.rotation.set(lerp(0.02, 0.22, runF), -s * 0.14, 0);
      legL.hip.rotation.x = -s * amp; legL.knee.rotation.x = Math.max(0.05, (s * 0.6 + 0.5) * amp);
      legR.hip.rotation.x = s * amp;  legR.knee.rotation.x = Math.max(0.05, (-s * 0.6 + 0.5) * amp);
      if (n.state === "flee") {
        // Panic wave arms overhead!
        armL.sh.rotation.set(-2.5 + s * 0.4, 0, 0.45); armL.el.rotation.x = -0.35;
        armR.sh.rotation.set(-2.5 - s * 0.4, 0, -0.45); armR.el.rotation.x = -0.35;
      } else {
        armL.sh.rotation.set(s * amp, 0, 0.1); armL.el.rotation.x = -lerp(0.2, 1.1, runF);
        armR.sh.rotation.set(-s * amp, 0, -0.1); armR.el.rotation.x = -lerp(0.2, 1.1, runF);
      }
    }
  }

  dispose() {
    for (const n of this.list) n.rig.mat.dispose();
  }
}

// ── Detailed Multi-Part Luxury Cars (Cruising Roads + Interactive Parked Supercars/SUVs!) ──
function makeCarGeometry(kind, bodyHex) {
  const b = new ColorMeshBuilder();
  if (kind === "suv") {
    // Genesis GV80 / G-Wagen Luxury Banpo SUV
    b.box(0, 0.68, 0, 1.92, 0.68, 4.75, bodyHex);
    b.box(0, 1.32, -0.32, 1.72, 0.66, 2.85, bodyHex);
    b.box(0, 1.30, -0.32, 1.76, 0.52, 2.50, "#1A222C"); // Tinted side windows
    b.box(0, 1.30, 1.12, 1.56, 0.54, 0.12, "#1A222C");  // Windshield
    b.box(0, 0.62, 2.38, 1.32, 0.34, 0.06, "#8F97A3");  // Chrome front grille
  } else {
    // Sleek Luxury Sedan / Coupe
    b.box(0, 0.58, 0, 1.88, 0.56, 4.65, bodyHex);
    b.box(0, 1.10, -0.25, 1.62, 0.52, 2.35, bodyHex);
    b.box(0, 1.08, -0.25, 1.66, 0.40, 2.05, "#17202B");
    b.box(0, 1.08, 0.96, 1.48, 0.42, 0.12, "#17202B");
    b.box(0, 0.52, 2.34, 1.24, 0.24, 0.06, "#9AA2AE");
  }
  // 4 Tires + Alloy Rims + Headlights + Red Brake Bar
  for (const sx of [-0.94, 0.94]) {
    for (const sz of [-1.45, 1.48]) {
      b.box(sx, 0.36, sz, 0.24, 0.68, 0.68, "#16181C");
      b.box(sx * 1.02, 0.36, sz, 0.22, 0.38, 0.38, "#C8CFD8");
    }
  }
  b.box(-0.68, 0.68, 2.36, 0.36, 0.14, 0.08, "#FFF5D6");
  b.box(0.68, 0.68, 2.36, 0.36, 0.14, 0.08, "#FFF5D6");
  b.box(0, 0.68, -2.35, 1.68, 0.12, 0.08, "#E6222E");
  return b.toGeometry();
}

export class VehicleFleet {
  constructor(scene, env, roads, ground) {
    this.mat = createVertexColorMaterial(env, "bailey-cars", { metalness: 0.68, roughness: 0.22 });
    const palette = ["#F0F0EE", "#1B1E24", "#7C848E", "#233B5E", "#9E2A2B", "#C5A876"];
    const geos = palette.map((hex, i) => makeCarGeometry(i % 2 ? "suv" : "sedan", hex));

    // 1. 7 Parked Luxury Banpo Cars near Grand Gate, One Bailey Square & Acro border (interactive when punched!)
    this.parked = [];
    const parkSpots = [
      [430, -40, 0.3, 0], [456, -46, 0.3, 1], [468, -118, 0.4, 4],
      [480, -124, 0.4, 5], [354, -46, 1.57, 3], [392, -46, -1.57, 2], [136, 48, 0.1, 1],
    ];
    for (const [x, y, yaw, gi] of parkSpots) {
      const m = new Mesh(geos[gi], this.mat);
      const h = ground.at(x, y);
      m.position.set(x, h, -y);
      m.rotation.y = yaw;
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
      this.parked.push({ mesh: m, x, y, h, yaw, rockT: 0, alarmT: 0 });
    }

    // 2. 40 Moving Traffic Cars cruising Banpo-daero, Sinbanpo-ro & Olympic Highway
    this.traffic = [];
    const driveKinds = new Set(["trunk", "primary", "secondary", "tertiary"]);
    const lanes = roads
      .filter((r) => driveKinds.has(r.kind) && r.level >= 0 && r.pts.length >= 2 && r.pts.some(([x, y]) => Math.hypot(x - 370, y - 35) < 700))
      .map((r) => {
        const acc = [0];
        for (let i = 1; i < r.pts.length; i++) acc.push(acc[i - 1] + Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]));
        return { pts: r.pts, acc, len: acc[acc.length - 1], speed: r.kind === "trunk" ? 18 : 11 };
      })
      .filter((l) => l.len > 65);

    if (lanes.length) {
      for (let i = 0; i < 40; i++) {
        const lane = lanes[i % lanes.length];
        const m = new Mesh(geos[i % geos.length], this.mat);
        m.castShadow = false;
        m.receiveShadow = true;
        scene.add(m);
        this.traffic.push({
          mesh: m,
          lane,
          s: Math.random() * lane.len,
          speed: lane.speed * (0.8 + Math.random() * 0.4),
          rev: i % 2 === 1,
          off: (i % 2 ? 1 : -1) * 2.2,
        });
      }
    }
    this.geos = geos;
  }

  hitParkedCar(car, sound) {
    car.rockT = 1.2;
    car.alarmT = 3.5;
    sound.playCarAlarm();
  }

  update(dt, ground) {
    for (const c of this.parked) {
      if (c.rockT > 0) {
        c.rockT = Math.max(0, c.rockT - dt);
        const w = Math.sin(c.rockT * 28) * 0.14 * (c.rockT / 1.2);
        c.mesh.rotation.set(w * 0.6, c.yaw, w);
        c.mesh.position.y = c.h + Math.abs(Math.sin(c.rockT * 18)) * 0.12 * (c.rockT / 1.2);
      } else {
        c.mesh.rotation.set(0, c.yaw, 0);
        c.mesh.position.y = c.h;
      }
      if (c.alarmT > 0) c.alarmT = Math.max(0, c.alarmT - dt);
    }

    for (const t of this.traffic) {
      t.s = (t.s + t.speed * dt) % t.lane.len;
      const dist = t.rev ? t.lane.len - t.s : t.s;
      const { pts, acc } = t.lane;
      let i = 0;
      while (i < acc.length - 2 && acc[i + 1] < dist) i++;
      const seg = acc[i + 1] - acc[i] || 1;
      const u = (dist - acc[i]) / seg;
      const ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0], by = pts[i + 1][1];
      const sign = t.rev ? -1 : 1;
      const ux = ((bx - ax) / seg) * sign, uy = ((by - ay) / seg) * sign;
      const x = ax + (bx - ax) * u + uy * t.off;
      const y = ay + (by - ay) * u - ux * t.off;
      const h = ground.at(x, y);
      t.mesh.position.set(x, h, -y);
      t.mesh.rotation.y = Math.atan2(ux, -uy);
    }
  }

  dispose() {
    this.mat.dispose();
    for (const g of this.geos) g.dispose();
  }
}
