// 3D 임장에서 튀고 번지는 것: 총구의 불, 날아간 빛줄기, 불꽃, 먼지, 유리와 잎 조각, 탄피, 벽에 남은 자국.
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, MeshLambertMaterial, ShaderMaterial } from "./vendor/three.js?v=188c";
import { AIR, air, dress } from "./tour-air.js?v=20261226inside15";

const SMOKE = 0, STREAK = 1, FLASH = 2, FLAKE = 3, STAR = 4; // 뿌연 것, 빛줄기, 총구의 불, 조각, 맞은 자리의 번쩍임
const some = (a, b) => a + Math.random() * (b - a);
const around = (n, spread) => { const v = [n[0] + some(-spread, spread), n[1] + some(-spread, spread), n[2] + some(-spread, spread)], l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

function quad() {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

export class Burst {
  constructor(ground, most = 320, marks = 140) {
    this.ground = ground; // (x, y, h) 아래의 바닥 높이
    this.most = most;
    this.list = [];
    const g = quad(), field = (name, size) => { const a = new InstancedBufferAttribute(new Float32Array(most * size), size); a.setUsage(DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.fields = [field("aSpot", 4), field("aAxis", 4), field("aTint", 4), field("aKind", 2)];
    this.mesh = new InstancedMesh(g, new ShaderMaterial({
      uniforms: { ...air }, transparent: true, depthWrite: false, premultipliedAlpha: true,
      vertexShader: `attribute vec4 aSpot, aAxis, aTint; attribute vec2 aKind; varying vec3 vAt; varying vec2 vQ; flat varying vec4 vTint; flat varying vec2 vKind;
        void main() {
          vec3 at = aSpot.xyz, eye = cameraPosition - at; vec2 q = position.xy;
          if (dot(aAxis.xyz, aAxis.xyz) > 1e-7) at += aAxis.xyz * q.y + normalize(cross(aAxis.xyz, eye) + vec3(1e-6)) * q.x * aSpot.w;
          else { float c = cos(aAxis.w), s = sin(aAxis.w); vec2 r = vec2(c * q.x - s * q.y, s * q.x + c * q.y) * aSpot.w;
            if (aKind.x > 2.5 && aKind.x < 3.5) r *= vec2(.42 + .58 * abs(cos(aAxis.w * 1.7)), .7); // 돌면서 떨어지는 조각
            at += vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * r.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * r.y; }
          vAt = at; vQ = q; vTint = aTint; vKind = aKind;
          gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
        }`,
      fragmentShader: `${AIR} varying vec2 vQ; flat varying vec4 vTint; flat varying vec2 vKind;
        void main() {
          int kind = int(vKind.x + .5); float d = length(vQ), solid = 0.; vec3 c = vTint.rgb, day = uHorizon * .62 + uSunColor * .16 + lampLight() * .8 + .015;
          if (kind == ${SMOKE}) { float n = texture2D(uNoise, vQ * .16 + vKind.y * 7.).r * .7 + texture2D(uNoise, vQ * .42 + vKind.y * 3.).g * .5; solid = vTint.a * smoothstep(1., .15, d + (n - .6) * .7); c *= day; }
          else if (kind == ${STREAK}) { float w = 1. - abs(vQ.x); c *= vTint.a * (w * w * .7 + smoothstep(.55, 1., w) * 1.5) * smoothstep(-1., -.2, vQ.y) * smoothstep(1., .82, vQ.y); }
          else if (kind == ${FLASH}) { float a = atan(vQ.y, vQ.x), ray = .34 + .66 * pow(abs(cos(a * 2.5 + vKind.y * 6.)), 5.) * (.6 + .4 * sin(a * 3. + vKind.y * 40.)); c *= vTint.a * (pow(max(0., 1. - d / ray), 1.3) * 3.4 + exp(-d * d * 16.) * 3. + max(0., 1. - d) * .25); }
          else if (kind == ${FLAKE}) { if (max(abs(vQ.x), abs(vQ.y)) > .98) discard; solid = vTint.a; c *= day * (.75 + .5 * abs(vQ.x)); }
          else { float a = atan(vQ.y, vQ.x), ray = .3 + .7 * pow(abs(cos(a * 3. + vKind.y * 5.)), 7.); solid = vTint.a * smoothstep(ray, ray * .55, d); c *= 1.15; }
          gl_FragColor = vec4(c, solid);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          if (kind == ${SMOKE} || kind == ${FLAKE} || kind == ${STAR}) gl_FragColor.rgb *= solid; // 나머지는 빛이라 그대로 더한다
        }`,
    }), most);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 62;
    this.mesh.count = 0;

    // 자국. 벽에 붙은 얇은 네모에 그린다
    this.scars = [];
    this.next = 0;
    const h = quad();
    this.scar = new InstancedMesh(h, dress(new MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), "scars", {
      vertexHead: "attribute vec2 aKind; varying vec2 vQ; flat varying vec2 vKind;", vertex: "vQ = position.xy; vKind = aKind;", head: "varying vec2 vQ; flat varying vec2 vKind;",
      color: `float d = length(vQ), a = atan(vQ.y, vQ.x), jag = texture2D(uNoise, vec2(cos(a), sin(a)) * .09 + vKind.y).r + (texture2D(uNoise, vec2(cos(a), sin(a)) * .3 + vKind.y).g - .5) * .6, grain = texture2D(uNoise, vQ * .3 + vKind.y).a;
        float hole = smoothstep(.2, .13, d + (jag - .5) * .09), chip = smoothstep(.06, -.04, d - .3 - jag * .42);
        if (vKind.x < .5) { diffuseColor.rgb = mix(vec3(.52, .50, .46) * (.72 + .5 * grain), vec3(.018), hole); diffuseColor.a = max(hole, chip * .92); } // 콘크리트와 돌
        else if (vKind.x < 1.5) { float ray = pow(abs(cos(a * 4.5 + vKind.y * 31. + jag * 2.)), 90.), ring = smoothstep(.02, .0, abs(d - .34 - jag * .1)) * step(.45, fract(a * 1.3 + vKind.y)) + smoothstep(.02, .0, abs(d - .62 - jag * .14)) * step(.6, fract(a * .9 + vKind.y * 2.)); diffuseColor.rgb = mix(vec3(.86, .9, .92), vec3(.02), hole); diffuseColor.a = max(hole, max(ray * smoothstep(1., .3, d), ring * .8) * .85); } // 유리
        else if (vKind.x < 2.5) { diffuseColor.rgb = mix(vec3(.10, .08, .06), vec3(.02), hole); diffuseColor.a = max(hole, smoothstep(.75, .1, d + (jag - .5) * .5) * .5); } // 흙, 나무, 쇠
        else { float blob = smoothstep(.78, .22, d + (jag - .5) * .42 + (grain - .5) * .18), core = smoothstep(.52, .12, d + (jag - .5) * .25), drops = smoothstep(.18, .08, abs(d - .74 - (jag - .5) * .28)) * step(.66, grain) * smoothstep(1., .62, d); diffuseColor.rgb = mix(vec3(.26, .010, .012), vec3(.075, .003, .005), core * .78 + (1. - grain) * .18); diffuseColor.a = clamp(max(blob * .92, drops * .86), 0., .94); } // 피 자국과 웅덩이`,
    }), marks);
    this.scarKind = new InstancedBufferAttribute(new Float32Array(marks * 2), 2);
    h.setAttribute("aKind", this.scarKind);
    this.scar.instanceMatrix.setUsage(DynamicDrawUsage);
    this.scar.frustumCulled = false;
    this.scar.receiveShadow = true;
    this.scar.renderOrder = 9;
    this.scar.count = 0;
    this.group = [this.scar, this.mesh];
  }

  // 조각 하나. 자리 at과 빠르기 v는 [동쪽, 북쪽, 위]
  add(kind, at, v, { size, grow = 0, life, tint, cover = 1, fall = 0, drag = 0, spin = 0, axis = null, trail = 0, bounce = 0, wait = 0 }) {
    if (this.list.length >= this.most) this.list.shift();
    this.list.push({ kind, at: [...at], v: [...v], size, grow, life, age: -wait, tint, cover, fall, drag, spin, axis, trail, bounce, angle: some(0, 6.3), seed: Math.random() });
  }

  smoke(at, n, many, { size = 0.16, tint = [0.62, 0.59, 0.54], speed = 1.1, life = 0.8, cover = 0.5 } = {}) {
    for (let i = 0; i < many; i++) this.add(SMOKE, at, around(n, 0.55).map((x) => x * some(0.25, 1) * speed), { size: size * some(0.7, 1.3), grow: size * 2.6, life: life * some(0.7, 1.3), tint, cover, drag: 3.2, fall: -0.25, spin: some(-0.8, 0.8) });
  }

  sparks(at, n, many, { speed = 5.5, tint = [2.6, 1.5, 0.55] } = {}) {
    for (let i = 0; i < many; i++) this.add(STREAK, at, around(n, 0.8).map((x) => x * some(0.3, 1) * speed), { size: 0.007, life: some(0.12, 0.42), tint, fall: 9, drag: 1.2, trail: 0.022, bounce: 0.35 });
  }

  chips(at, n, many, { size = 0.018, tint, speed = 3, life = 1.1, fall = 9.5, bounce = 0.25, drag = 0.4 } = {}) {
    for (let i = 0; i < many; i++) this.add(FLAKE, at, around(n, 0.75).map((x) => x * some(0.25, 1) * speed), { size: size * some(0.5, 1.4), life: life * some(0.7, 1.4), tint: tint.map((c) => c * some(0.75, 1.2)), fall, bounce, drag, spin: some(-14, 14) });
  }

  // 부서진 차에서 피어오르는 김이나 검은 연기
  fume(at, black, big = 1) {
    this.add(SMOKE, at, [some(-0.1, 0.5), some(-0.2, 0.3), some(0.9, 1.5)], { size: some(0.1, 0.17) * big, grow: some(0.35, 0.6) * big, life: some(1.5, 2.3), tint: black ? [0.07, 0.066, 0.062] : [0.9, 0.92, 0.95], cover: black ? 0.66 : 0.5, drag: 0.35, fall: -0.15, spin: some(-0.7, 0.7) });
  }

  // 총구에서 d 쪽으로 터지는 불과 옅은 연기. big은 불의 크기
  muzzle(at, d, big = 1) {
    const tip = at.map((v, i) => v + d[i] * 0.05 * big);
    this.add(FLASH, tip, [0, 0, 0], { size: some(0.13, 0.18) * big, life: 0.045, tint: [3.2, 2, 0.8] });
    this.add(STREAK, at.map((v, i) => v + d[i] * 0.12 * big), [0, 0, 0], { size: 0.045 * big, life: 0.04, tint: [3, 1.7, 0.6], axis: d.map((v) => v * 0.13 * big) });
    this.smoke(tip, d, 3, { size: 0.035, tint: [0.75, 0.75, 0.75], speed: 1.6, life: 0.6, cover: 0.22 });
  }

  tracer(a, b) {
    const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d);
    if (l < 1.5) return;
    const from = Math.min(0.5, 0.6 / l), mid = a.map((v, i) => v + d[i] * (0.5 + from / 2));
    this.add(STREAK, mid, [0, 0, 0], { size: 0.012 + l * 0.00012, life: 0.07, tint: [1.5, 1.15, 0.6], cover: 0.8, axis: d.map((v) => (v * (1 - from)) / 2) });
  }

  // 주먹이나 발이 사람에 맞은 자리의 번쩍임
  pow(at, n, power = 1) {
    this.add(STAR, at, [0, 0, 0], { size: 0.16 * power, grow: 1.5 * power, life: 0.1, tint: [1, 0.96, 0.82], cover: 0.95 });
    this.smoke(at, n, 5, { size: 0.07 * power, tint: [0.78, 0.74, 0.68], speed: 1.8 * power, life: 0.45, cover: 0.4 });
  }

  // 총에 맞은 자리에서 튀는 피: 붉은 안개, 방울, 바닥에 떨어지는 핏자국
  blood(at, dir, power = 1) {
    const back = dir.map((v) => -v);
    this.smoke(at, back, 4, { size: 0.065 * power, tint: [0.36, 0.012, 0.016], speed: 1.4 * power, life: 0.42, cover: 0.68 });
    this.smoke(at, dir, 3, { size: 0.08 * power, tint: [0.3, 0.01, 0.014], speed: 2.2 * power, life: 0.48, cover: 0.62 });
    const spray = (n, many, speed) => {
      for (let i = 0; i < many; i++) {
        const v = around(n, 0.72).map((x) => x * some(0.35, 1.15) * speed * power);
        v[2] += some(0.2, 1.3);
        const dark = some(0.55, 1.15);
        this.add(FLAKE, at, v, { size: some(0.012, 0.028) * Math.min(1.3, power), life: some(0.45, 0.9), tint: [0.38 * dark, 0.013 * dark, 0.016 * dark], fall: 9.8, drag: 0.65, spin: some(-10, 10), bounce: 0 });
      }
    };
    spray(dir, Math.round(12 * power), 4.2);
    spray(back, Math.round(8 * power), 2.4);
    for (let i = 0; i < (power > 1.2 ? 3 : 2); i++) {
      const far = some(0.15, 0.95) * power, side = some(-0.35, 0.35), x = at[0] + dir[0] * far - dir[1] * side, y = at[1] + dir[1] * far + dir[0] * side;
      this.mark([x, y, this.ground(x, y, at[2] + 0.2)], [0, 0, 1], 3, some(0.14, 0.26) * Math.min(1.25, power));
    }
  }

  // 치명상을 입고 쓰러진 사람 아래 고이는 핏자국 웅덩이
  pool(x, y, h) {
    const base = this.ground(x, y, h + 0.35);
    this.mark([x, y, base], [0, 0, 1], 3, some(0.46, 0.58));
    for (let i = 0; i < 2; i++) {
      const a = some(0, 6.28), r = some(0.16, 0.34), ox = x + Math.cos(a) * r, oy = y + Math.sin(a) * r;
      this.mark([ox, oy, this.ground(ox, oy, h + 0.35)], [0, 0, 1], 3, some(0.28, 0.42));
    }
  }

  shell(at, v) { this.add(FLAKE, at, v, { size: 0.0085, life: 3.4, tint: [1.15, 0.78, 0.3], fall: 9.8, bounce: 0.42, drag: 0.1, spin: some(-26, 26) }); }

  // 면(보는 쪽 n)에 남는 자국. kind: 0 돌, 1 유리, 2 흙이나 쇠. hold는 움직이는 차처럼 자국이 붙어 다닐 것
  mark(at, n, kind, size, hold = null) {
    const i = this.next;
    this.next = (i + 1) % this.scarKind.count;
    this.scar.count = Math.max(this.scar.count, i + 1);
    this.scars[i] = hold ? { hold, at, n, size } : null;
    this.scarKind.setXY(i, kind, Math.random());
    this.scarKind.needsUpdate = true;
    this.lay(i, at, n, size);
  }

  lay(i, [x, y, h], [nx, ny, nh], size) {
    const z = [nx, nh, -ny], side = Math.abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], turn = i * 2.4, c = Math.cos(turn) * size, s = Math.sin(turn) * size;
    const u = [side[1] * z[2] - side[2] * z[1], side[2] * z[0] - side[0] * z[2], side[0] * z[1] - side[1] * z[0]], l = Math.hypot(...u), a = u.map((v) => v / l), b = [z[1] * a[2] - z[2] * a[1], z[2] * a[0] - z[0] * a[2], z[0] * a[1] - z[1] * a[0]];
    this.scar.instanceMatrix.array.set([...a.map((v, k) => v * c + b[k] * s), 0, ...b.map((v, k) => v * c - a[k] * s), 0, ...z, 0, x + nx * 0.012, h + nh * 0.012, -(y + ny * 0.012), 1], i * 16);
    this.scar.instanceMatrix.needsUpdate = true;
  }

  // carry(붙어 있는 것)는 그것의 지금 자리 { x, y, h, ux, uy }
  move(dt) {
    this.scars.forEach((o, i) => { // 차에 난 자국은 차를 따라간다
      if (!o) return;
      const { x, y, h, ux, uy, seen } = o.hold, [along, out, up] = o.at, [a, b, c] = o.n;
      this.lay(i, seen ? [x + ux * along - uy * out, y + uy * along + ux * out, h + up] : [0, 0, -999], [ux * a - uy * b, uy * a + ux * b, c], o.size);
    });
    this.list = this.list.filter((o) => (o.age += dt) < o.life);
    for (const o of this.list) {
      if (o.age < 0) continue;
      const drag = Math.exp(-o.drag * dt);
      o.v = [o.v[0] * drag, o.v[1] * drag, o.v[2] * drag - o.fall * dt];
      for (let k = 0; k < 3; k++) o.at[k] += o.v[k] * dt;
      o.angle += o.spin * dt;
      o.size += o.grow * dt;
      if (o.bounce && o.v[2] < 0) {
        const low = this.ground(o.at[0], o.at[1], o.at[2]) + 0.008;
        if (o.at[2] < low) { o.at[2] = low; if (o.v[2] < -0.5) { o.v = [o.v[0] * 0.55, o.v[1] * 0.55, -o.v[2] * o.bounce]; o.spin *= 0.6; } else { o.v = [0, 0, 0]; o.fall = o.spin = 0; } }
      }
    }
    const [spot, axis, tint, kind] = this.fields;
    let n = 0;
    for (const o of this.list) {
      if (o.age < 0) continue;
      const t = o.age / o.life, fade = o.kind === SMOKE ? Math.min(1, t * 9) * (1 - t) ** 1.4 : o.kind === FLAKE ? Math.min(1, (1 - t) * 5) : 1 - t * t, long = o.axis || (o.trail ? o.v.map((v) => v * o.trail) : [0, 0, 0]);
      spot.setXYZW(n, o.at[0], o.at[2], -o.at[1], o.size);
      axis.setXYZW(n, long[0], long[2], -long[1], o.angle);
      tint.setXYZW(n, ...o.tint, o.cover * fade);
      kind.setXY(n, o.kind, o.seed);
      n++;
    }
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    if (n) for (const f of this.fields) f.needsUpdate = true;
  }
}
