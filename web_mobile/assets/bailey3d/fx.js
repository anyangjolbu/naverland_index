// Particle FX (Impact Sparks, Shockwave Rings, Footstep Dust, Waterfall Mist, Petals, Rain)
// + 100% Procedural WebAudio Synthesized GTA Foley & Sound Engine (zero external MP3s).
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide,
  Mesh, ShaderMaterial, Vector3,
} from "../vendor/three.js?v=188";

// ── Procedural WebAudio GTA Sound Engine ──
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.motorOsc = null;
    this.motorGain = null;
    this.noiseBuf = null;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      // Pre-build 1s white noise buffer for punches, swooshes, footsteps, and crashes
      const sr = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, sr, sr);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < sr; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }

  setMuted(m) {
    this.muted = m;
    if (m && this.motorGain && this.ctx) {
      this.motorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
  }

  _noise(dur, freq, q, gainVal, type = "bandpass") {
    if (this.muted || !this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(freq, t);
    flt.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt).connect(g).connect(this.ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  _tone(f0, f1, dur, gainVal, wave = "sine") {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  playSwing(heavy = false) {
    this.unlock();
    this._noise(heavy ? 0.22 : 0.12, heavy ? 520 : 900, 1.4, heavy ? 0.22 : 0.14);
    this._tone(heavy ? 240 : 340, heavy ? 95 : 150, heavy ? 0.18 : 0.1, 0.08, "triangle");
  }

  playImpact(combo = 1) {
    this.unlock();
    const heavy = combo >= 3;
    // Meaty GTA sub-bass punch thud + crisp slap crack
    this._tone(heavy ? 185 : 145, 34, heavy ? 0.26 : 0.15, heavy ? 0.42 : 0.28, "sine");
    this._tone(heavy ? 320 : 220, 58, heavy ? 0.18 : 0.1, heavy ? 0.22 : 0.14, "triangle");
    this._noise(heavy ? 0.19 : 0.1, heavy ? 1100 : 1500, 0.9, heavy ? 0.34 : 0.22, "lowpass");
  }

  playPropHit() {
    this.unlock();
    this._tone(480, 180, 0.12, 0.16, "square");
    this._noise(0.14, 1800, 1.2, 0.18);
  }

  playCarAlarm() {
    this.unlock();
    if (this.muted || !this.ctx) return;
    // Double GTA car horn / alarm chirp
    [0, 0.22, 0.44].forEach((d) => {
      setTimeout(() => {
        if (this.muted || !this.ctx) return;
        this._tone(440, 430, 0.14, 0.14, "sawtooth");
        this._tone(554, 548, 0.14, 0.12, "sawtooth");
      }, d * 1000);
    });
  }

  playSirenChirp() {
    this.unlock();
    if (this.muted || !this.ctx) return;
    this._tone(620, 1180, 0.22, 0.11, "sawtooth");
    setTimeout(() => {
      if (!this.muted && this.ctx) this._tone(1180, 620, 0.24, 0.09, "sawtooth");
    }, 220);
  }

  playJump(kickboard = false) {
    this.unlock();
    this._tone(kickboard ? 220 : 170, kickboard ? 480 : 320, 0.12, 0.1, "sine");
  }

  playKickboardToggle(on) {
    this.unlock();
    this._tone(on ? 320 : 540, on ? 720 : 240, 0.14, 0.13, "triangle");
  }

  updateMotor(riding, speedRatio) {
    if (this.muted || !this.ctx) return;
    if (riding && !this.motorOsc) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = 110;
      gain.gain.value = 0;
      osc.connect(gain).connect(this.ctx.destination);
      osc.start();
      this.motorOsc = osc;
      this.motorGain = gain;
    }
    if (this.motorOsc && this.motorGain) {
      const t = this.ctx.currentTime;
      const targetGain = riding ? Math.min(0.055, speedRatio * 0.055) : 0;
      const targetFreq = 95 + speedRatio * 230;
      this.motorGain.gain.setTargetAtTime(targetGain, t, 0.06);
      this.motorOsc.frequency.setTargetAtTime(targetFreq, t, 0.06);
    }
  }

  dispose() {
    try {
      this.motorOsc?.stop();
      this.ctx?.close();
    } catch { /* noop */ }
    this.ctx = null;
    this.motorOsc = null;
    this.motorGain = null;
  }
}

// ── GPU Particle + Shockwave Ring System ──
const MAX_PARTICLES = 640;

export class FxSystem {
  constructor(scene, env) {
    this.scene = scene;
    this.env = env;
    this.items = [];

    // Billboard point-like triangles (6 verts per quad particle — ultra crisp & works on all mobile GPUs)
    const maxV = MAX_PARTICLES * 4;
    this.pos = new Float32Array(maxV * 3);
    this.col = new Float32Array(maxV * 4);
    this.uvs = new Float32Array(maxV * 2);
    this.idx = new Uint16Array(MAX_PARTICLES * 6);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const v = i * 4;
      this.uvs.set([0, 0, 1, 0, 1, 1, 0, 1], v * 2);
      this.idx.set([v, v + 1, v + 2, v, v + 2, v + 3], i * 6);
    }

    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(this.pos, 3));
    geo.setAttribute("aCol", new BufferAttribute(this.col, 4));
    geo.setAttribute("uv", new BufferAttribute(this.uvs, 2));
    geo.setIndex(new BufferAttribute(this.idx, 1));
    geo.setDrawRange(0, 0);

    this.mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      vertexShader: `
        attribute vec4 aCol;
        varying vec4 vCol; varying vec2 vUv;
        void main() {
          vCol = aCol; vUv = uv;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        varying vec4 vCol; varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.15, d) * vCol.a;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vCol.rgb, a);
        }`,
    });

    this.mesh = new Mesh(geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 30;
    scene.add(this.mesh);

    // Expanding 3D Impact Shockwave Rings (for Combo 3 Finisher & Air Slam!)
    this.rings = [];
    this.ringGeo = this._makeRingGeo(32);
    this.ringMat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      uniforms: { uColor: { value: new Vector3(1.0, 0.68, 0.22) }, uAlpha: { value: 1.0 } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uAlpha; varying vec2 vUv;
        void main() { float a = sin(vUv.y * 3.14159) * uAlpha; gl_FragColor = vec4(uColor, a); }`,
    });

    this._right = new Vector3();
    this._up = new Vector3();
    this.rainTimer = 0;
    this.petalTimer = 0;
  }

  _makeRingGeo(segs) {
    const p = [], u = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      p.push(c * 0.72, 0.08, s * 0.72, c * 1.0, 0.08, s * 1.0);
      u.push(i / segs, 0, i / segs, 1);
      if (i < segs) {
        const k = i * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(u), 2));
    g.setIndex(idx);
    return g;
  }

  spawn(x, y, z, vx, vy, vz, { r = 1, g = 0.8, b = 0.4, a = 0.9, size = 0.25, life = 0.5, grav = -9.8, stretch = 0 } = {}) {
    if (this.items.length >= MAX_PARTICLES) this.items.shift();
    this.items.push({ x, y, z, vx, vy, vz, r, g, b, a, size, life, maxLife: life, grav, stretch });
  }

  burstHit(x, h, y, heavy = false) {
    const count = heavy ? 28 : 14;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (heavy ? 3.5 : 2.0) + Math.random() * (heavy ? 6.5 : 4.2);
      const vy = (heavy ? 2.5 : 1.2) + Math.random() * (heavy ? 5.0 : 3.2);
      const gold = Math.random() < 0.65;
      this.spawn(x, h, -y, Math.cos(ang) * spd, vy, Math.sin(ang) * spd, {
        r: 1.0,
        g: gold ? 0.72 : 0.25,
        b: gold ? 0.18 : 0.12,
        a: 1.0,
        size: heavy ? 0.34 : 0.22,
        life: heavy ? 0.55 : 0.34,
        grav: -11,
      });
    }
    if (heavy) this.spawnRing(x, h - 0.6, y, 4.8, [1.0, 0.62, 0.18]);
  }

  burstDust(x, h, y, count = 4, color = [0.85, 0.80, 0.72]) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.4 + Math.random() * 1.4;
      this.spawn(x + (Math.random() - 0.5) * 0.4, h + 0.12, -(y + (Math.random() - 0.5) * 0.4), Math.cos(a) * spd, 0.5 + Math.random() * 0.9, Math.sin(a) * spd, {
        r: color[0], g: color[1], b: color[2], a: 0.45, size: 0.35 + Math.random() * 0.2, life: 0.45, grav: -1.5,
      });
    }
  }

  spawnRing(x, h, y, maxRadius = 4.2, color = [1.0, 0.68, 0.22]) {
    const mat = this.ringMat.clone();
    mat.uniforms.uColor.value.set(...color);
    const mesh = new Mesh(this.ringGeo, mat);
    mesh.position.set(x, h, -y);
    mesh.renderOrder = 29;
    this.scene.add(mesh);
    this.rings.push({ mesh, t: 0, dur: 0.38, maxRadius });
  }

  emitAmbient(dt, playerX, playerH, playerY, waterfallPos) {
    // Seokgasan waterfall mist shimmer
    if (waterfallPos && Math.hypot(playerX - waterfallPos[0], playerY - waterfallPos[1]) < 90 && Math.random() < dt * 24) {
      this.spawn(
        waterfallPos[0] + (Math.random() - 0.5) * 5.0,
        waterfallPos[2] + 0.5 + Math.random() * 1.4,
        -(waterfallPos[1] + (Math.random() - 0.5) * 3.5),
        (Math.random() - 0.5) * 0.8, 0.6 + Math.random() * 0.9, (Math.random() - 0.5) * 0.8,
        { r: 0.85, g: 0.95, b: 1.0, a: 0.32, size: 0.9, life: 1.1, grav: -0.4 },
      );
    }

    // Golden-hour / Noon floating blossoms / sunlight dust motes around One Bailey gardens
    if (this.env.uRain.value < 0.2 && this.env.uNight.value < 0.6) {
      this.petalTimer += dt;
      if (this.petalTimer > 0.14) {
        this.petalTimer = 0;
        this.spawn(
          playerX + (Math.random() - 0.5) * 26,
          playerH + 3.5 + Math.random() * 6,
          -(playerY + (Math.random() - 0.5) * 26),
          0.9 + Math.random() * 0.6, -0.55 - Math.random() * 0.3, 0.35 + Math.random() * 0.4,
          { r: 1.0, g: 0.86, b: 0.88, a: 0.68, size: 0.14, life: 3.4, grav: 0 },
        );
      }
    }

    // 3D Rain streaks in Rain mood
    if (this.env.uRain.value > 0.3) {
      const drops = Math.min(24, Math.ceil(dt * 420));
      for (let i = 0; i < drops; i++) {
        this.spawn(
          playerX + (Math.random() - 0.5) * 34,
          playerH + 14 + Math.random() * 6,
          -(playerY + (Math.random() - 0.5) * 34),
          -1.2, -24.0, 0.6,
          { r: 0.78, g: 0.88, b: 0.98, a: 0.45, size: 0.06, life: 0.7, grav: 0, stretch: 0.95 },
        );
      }
    }
  }

  update(dt, camera) {
    // Extract camera right & up vectors for crisp billboarding
    const m = camera.matrixWorld.elements;
    this._right.set(m[0], m[1], m[2]).normalize();
    this._up.set(m[4], m[5], m[6]).normalize();
    const rx = this._right.x, ry = this._right.y, rz = this._right.z;
    const ux = this._up.x, uy = this._up.y, uz = this._up.z;

    let write = 0;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.items.splice(i, 1);
        continue;
      }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const frac = p.life / p.maxLife;
      const s = p.size * (0.4 + 0.6 * frac);
      const sy = p.stretch ? p.stretch : s;
      const v = write * 4;
      const o = v * 3;
      this.pos[o]     = p.x - rx * s - ux * sy; this.pos[o + 1]  = p.y - ry * s - uy * sy; this.pos[o + 2]  = p.z - rz * s - uz * sy;
      this.pos[o + 3] = p.x + rx * s - ux * sy; this.pos[o + 4]  = p.y + ry * s - uy * sy; this.pos[o + 5]  = p.z + rz * s - uz * sy;
      this.pos[o + 6] = p.x + rx * s + ux * sy; this.pos[o + 7]  = p.y + ry * s + uy * sy; this.pos[o + 8]  = p.z + rz * s + uz * sy;
      this.pos[o + 9] = p.x - rx * s + ux * sy; this.pos[o + 10] = p.y - ry * s + uy * sy; this.pos[o + 11] = p.z - rz * s + uz * sy;
      const alpha = p.a * frac;
      const co = v * 4;
      for (let k = 0; k < 4; k++) {
        this.col[co + k * 4] = p.r;
        this.col[co + k * 4 + 1] = p.g;
        this.col[co + k * 4 + 2] = p.b;
        this.col[co + k * 4 + 3] = alpha;
      }
      write++;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.aCol.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, write * 6);

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.t += dt;
      const u = r.t / r.dur;
      if (u >= 1) {
        this.scene.remove(r.mesh);
        r.mesh.material.dispose();
        this.rings.splice(i, 1);
      } else {
        const sc = 0.5 + (1 - Math.pow(1 - u, 3)) * r.maxRadius;
        r.mesh.scale.set(sc, 1, sc);
        r.mesh.material.uniforms.uAlpha.value = (1 - u) * 0.9;
      }
    }
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
    this.ringGeo.dispose();
    this.ringMat.dispose();
    for (const r of this.rings) {
      this.scene.remove(r.mesh);
      r.mesh.material.dispose();
    }
  }
}
