// 3D 임장의 소리. 내려받는 녹음 없이 잡음과 음을 섞어 그때그때 만든다. 건물 사이로 되돌아오는 메아리는 하나를 같이 쓴다.
// 아이폰의 무음 스위치가 켜져 있으면 나지 않는다.
const BACK = 11; // 이만큼(m) 떨어지면 소리가 절반이 된다

function echoOf(ctx) { // 건물에 부딪혀 돌아오는 소리: 짧은 메아리 몇 개와 잦아드는 웅웅거림
  const rate = ctx.sampleRate, long = Math.floor(rate * 1.5), out = ctx.createBuffer(2, long, rate);
  for (let side = 0; side < 2; side++) {
    const d = out.getChannelData(side), hits = [0.047, 0.083, 0.131, 0.196, 0.29, 0.41].map((t, i) => [Math.floor(rate * t * (side ? 1.07 : 1)), 0.62 * 0.74 ** i]);
    let low = 0, soft = 0;
    for (let i = 0; i < long; i++) {
      const t = i / rate, k = Math.max(0.05, 0.5 * Math.exp(-t * 3.4)); // 뒤로 갈수록 먹먹해진다
      low += k * (Math.random() * 2 - 1 - low);
      soft += 0.5 * (low - soft);
      d[i] = soft * Math.exp(-t * 4.6) * 0.5 * Math.min(1, t / 0.02);
    }
    for (const [at, power] of hits) for (let i = 0; i < rate * 0.02 && at + i < long; i++) d[at + i] += (Math.random() * 2 - 1) * power * Math.exp(-i / (rate * 0.004)) * 0.34;
  }
  return out;
}

export class Sound {
  constructor() { this.ear = { x: 0, y: 0, heading: 0 }; }

  // 손가락을 떼거나 단추를 누른 그 순간에 불러야 브라우저가 소리를 내 준다. 전화 따위로 끊긴 뒤에도 다음 누름에서 이어진다
  wake() {
    if (!this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try { this.build(new Context({ latencyHint: "interactive" })); } catch { return; }
    }
    if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
  }

  build(ctx) {
    this.ctx = ctx;
    // 큰 소리가 겹쳐도 깨지지 않게 끝만 둥글게 깎는다. 자동 음량 조절기는 총소리의 첫 순간을 눌러 버려서 쓰지 않는다
    const soft = ctx.createWaveShaper(), wet = ctx.createGain(), room = ctx.createConvolver();
    this.master = ctx.createGain();
    this.master.gain.value = 0.9 / 4;
    soft.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * 4));
    this.master.connect(soft).connect(ctx.destination);
    room.buffer = echoOf(ctx);
    this.wet = wet;
    wet.connect(room).connect(this.master);
    const grain = this.grain = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = grain.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  // 소리 하나. at은 난 곳 [x, y], power는 크기
  play(name, at, power = 1) {
    const { ctx, ear } = this;
    if (!ctx || ctx.state !== "running") return;
    const out = ctx.createGain(), send = ctx.createGain(), pan = ctx.createStereoPanner?.(), dx = at ? at[0] - ear.x : 0, dy = at ? at[1] - ear.y : 0, far = Math.hypot(dx, dy);
    out.gain.value = power / (1 + far / BACK);
    if (pan) { pan.pan.value = far > 0.5 ? Math.max(-0.8, Math.min(0.8, Math.sin(Math.atan2(dx, dy) - ear.heading) * Math.min(1, far / 4))) : 0; out.connect(pan).connect(this.master); pan.connect(send); } else { out.connect(this.master); out.connect(send); }
    send.connect(this.wet);
    send.gain.value = ECHO[name] ?? 0.12;
    MAKE[name](this, ctx.currentTime + 0.002, out);
    setTimeout(() => { out.disconnect(); pan?.disconnect(); send.disconnect(); }, 4000);
  }

  // 잡음 한 줄기: 걸러 내는 방식과 높이(from에서 to로), 크기, 잦아드는 시간
  hiss(out, t, { type = "lowpass", from, to = from, sweep = 0.1, q = 0.7, gain, up = 0.001, down }) {
    const { ctx } = this, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), env = ctx.createGain();
    source.buffer = this.grain;
    source.playbackRate.value = 0.9 + Math.random() * 0.2;
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t);
    if (to !== from) filter.frequency.exponentialRampToValueAtTime(to, t + sweep);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain, t + up);
    env.gain.setTargetAtTime(0, t + up, down);
    source.connect(filter).connect(env).connect(out);
    source.start(t, Math.random());
    source.stop(t + up + down * 7);
  }

  // 음 하나
  tone(out, t, { type = "sine", from, to = from, sweep = 0.08, gain, up = 0.001, hold = 0, down }) {
    const { ctx } = this, source = ctx.createOscillator(), env = ctx.createGain();
    source.type = type;
    source.frequency.setValueAtTime(from, t);
    if (to !== from) source.frequency.exponentialRampToValueAtTime(to, t + sweep);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain, t + up);
    env.gain.setValueAtTime(gain, t + up + hold);
    env.gain.setTargetAtTime(0, t + up + hold, down);
    source.connect(env).connect(out);
    source.start(t);
    source.stop(t + up + hold + down * 7);
  }

  // 내가 모는 차의 엔진·배기음을 잇는다. voice: v12(람보르기니), flat6(포르쉐 911), v8(스포츠카), bike, diesel, city
  engine(now) {
    const { ctx } = this;
    if (!now || !ctx || ctx.state !== "running") {
      if (this.motor) { const { all, out, echo } = this.motor, t = ctx?.currentTime || 0; this.motor = null; if (ctx && ctx.state !== "closed") { out.gain.setTargetAtTime(0, t, 0.08); echo?.gain.setTargetAtTime(0, t, 0.08); for (const o of all) o.stop(t + 0.5); } }
      return;
    }
    const voice = now.voice || "city", spec = VOICES[voice] || VOICES.city;
    if (this.motor && this.motor.voice !== voice) { const { all, out, echo } = this.motor, t = ctx.currentTime; this.motor = null; out.gain.setTargetAtTime(0, t, 0.04); echo?.gain.setTargetAtTime(0, t, 0.04); for (const o of all) o.stop(t + 0.25); }
    if (!this.motor) {
      const out = ctx.createGain(), echo = ctx.createGain(), drive = ctx.createWaveShaper(), body = ctx.createBiquadFilter(), bark = ctx.createBiquadFilter(), dull = ctx.createBiquadFilter(), rasp = ctx.createBiquadFilter(), raspGain = ctx.createGain(), road = ctx.createGain(), wind = ctx.createBiquadFilter();
      drive.curve = gritCurve(spec.grit);
      body.type = "peaking";
      body.Q.value = spec.bodyQ;
      body.gain.value = spec.bodyGain;
      bark.type = "peaking";
      bark.Q.value = spec.barkQ;
      bark.gain.value = spec.barkGain;
      dull.type = "lowpass";
      dull.Q.value = spec.q;
      rasp.type = "bandpass";
      rasp.Q.value = 1.6;
      const tones = spec.harm.map(([type, times, gain]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.times = times; g.gain.value = gain; o.connect(g).connect(drive); o.start(); return o; });
      const noise = ctx.createBufferSource(), roarNoise = ctx.createBufferSource();
      noise.buffer = roarNoise.buffer = this.grain;
      noise.loop = roarNoise.loop = true;
      wind.type = "bandpass";
      wind.Q.value = 0.5;
      road.gain.value = raspGain.gain.value = out.gain.value = echo.gain.value = 0;
      drive.connect(body).connect(bark).connect(dull).connect(out);
      roarNoise.connect(rasp).connect(raspGain).connect(drive);
      noise.connect(wind).connect(road).connect(out);
      out.connect(this.master);
      out.connect(echo).connect(this.wet);
      noise.start();
      roarNoise.start();
      this.motor = { voice, out, echo, body, bark, dull, rasp, raspGain, road, wind, tones, all: [...tones, noise, roarNoise] };
    }
    const { out, echo, body, bark, dull, rasp, raspGain, road, wind, tones } = this.motor, t = ctx.currentTime, { hum, rev, load, speed } = now, to = (param, v, lag = 0.04) => param.setTargetAtTime(v, t, lag);
    const pitch = hum * (1 + rev * spec.span);
    for (const o of tones) to(o.frequency, pitch * o.times, 0.032);
    to(body.frequency, spec.bodyHz[0] + rev * spec.bodyHz[1], 0.045);
    to(bark.frequency, spec.barkHz[0] + rev * spec.barkHz[1] + load * 320, 0.04);
    to(dull.frequency, spec.cut[0] + rev * spec.cut[1] + load * spec.cut[2], 0.035);
    to(rasp.frequency, 260 + rev * 1150 + load * 450, 0.045);
    to(raspGain.gain, spec.rasp * (0.18 + rev * 0.65 + load * 0.55), 0.045);
    to(out.gain, spec.vol * (0.28 + rev * 0.44 + load * 0.34), 0.035);
    to(echo.gain, spec.echo * (0.25 + rev * 0.55 + load * 0.4), 0.05);
    to(wind.frequency, 280 + speed * 42, 0.06);
    to(road.gain, Math.min(1.15, speed * 0.042), 0.06);
  }

  dispose() { this.motor = null; this.ctx?.close().catch(() => {}); this.ctx = null; }
}

const gritCurve = (k) => Float32Array.from({ length: 1025 }, (_, i) => { const x = (i / 512 - 1) * k; return Math.tanh(x + 0.18 * x * x) / Math.tanh(k + 0.18 * k * k); });
const VOICES = {
  v12: { span: 4.35, grit: 3.1, vol: 0.72, echo: 0.44, rasp: 0.42, q: 2.2, bodyQ: 1.4, bodyGain: 6.5, bodyHz: [145, 220], barkQ: 1.8, barkGain: 8.5, barkHz: [520, 2100], cut: [460, 2600, 1700], harm: [["sawtooth", 0.5, 0.46], ["sawtooth", 1, 0.58], ["sawtooth", 1.5, 0.44], ["sawtooth", 2.004, 0.38], ["sawtooth", 3.008, 0.34], ["triangle", 4.5, 0.16]] },
  flat6: { span: 3.85, grit: 2.5, vol: 0.64, echo: 0.36, rasp: 0.34, q: 1.9, bodyQ: 1.3, bodyGain: 5.5, bodyHz: [165, 240], barkQ: 2.0, barkGain: 7.5, barkHz: [620, 2200], cut: [420, 2300, 1500], harm: [["sawtooth", 0.5, 0.34], ["sawtooth", 1, 0.54], ["sawtooth", 1.503, 0.42], ["square", 2.01, 0.24], ["sawtooth", 3.01, 0.28]] },
  v8: { span: 3.3, grit: 2.6, vol: 0.62, echo: 0.34, rasp: 0.36, q: 1.6, bodyQ: 1.3, bodyGain: 7.5, bodyHz: [110, 175], barkQ: 1.6, barkGain: 6.0, barkHz: [420, 1500], cut: [360, 1850, 1300], harm: [["sawtooth", 0.5, 0.58], ["square", 0.75, 0.24], ["sawtooth", 1, 0.52], ["sawtooth", 1.5, 0.32], ["sawtooth", 2.005, 0.22]] },
  bike: { span: 4.1, grit: 2.0, vol: 0.52, echo: 0.24, rasp: 0.24, q: 1.5, bodyQ: 1.2, bodyGain: 4.0, bodyHz: [210, 320], barkQ: 1.6, barkGain: 5.5, barkHz: [700, 1900], cut: [380, 2200, 1200], harm: [["sawtooth", 1, 0.56], ["square", 1.5, 0.22], ["sawtooth", 2.006, 0.36], ["sawtooth", 3.01, 0.2]] },
  diesel: { span: 1.95, grit: 1.8, vol: 0.42, echo: 0.16, rasp: 0.22, q: 1.1, bodyQ: 1.1, bodyGain: 6.0, bodyHz: [85, 110], barkQ: 1.1, barkGain: 2.5, barkHz: [260, 620], cut: [210, 720, 480], harm: [["sawtooth", 0.5, 0.52], ["square", 0.502, 0.26], ["sawtooth", 1, 0.42], ["sawtooth", 1.507, 0.16]] },
  city: { span: 2.45, grit: 1.2, vol: 0.34, echo: 0.1, rasp: 0.08, q: 0.9, bodyQ: 1.0, bodyGain: 2.5, bodyHz: [120, 160], barkQ: 1.0, barkGain: 2.0, barkHz: [360, 820], cut: [240, 960, 680], harm: [["sawtooth", 1, 0.48], ["square", 0.5, 0.24], ["sawtooth", 1.507, 0.18]] },
};

const ECHO = { shot: 0.9, pop: 0.78, roar: 0.65, crash: 0.3, smash: 0.5, horn: 0.45, metal: 0.35, glass: 0.35, wall: 0.25, shell: 0.05 };
const some = (a, b) => a + Math.random() * (b - a);
// 낮은 울림은 휴대폰 스피커로 거의 안 들리므로 200Hz 위의 소리를 넉넉히 섞는다
const MAKE = {
  shot(s, t, out) {
    s.hiss(out, t, { type: "highpass", from: 1900, gain: 1.25, up: 0.0004, down: 0.011 }); // 딱
    s.hiss(out, t, { from: 6200 * some(0.92, 1.08), to: 420, sweep: 0.11, gain: 2.3, up: 0.0006, down: 0.042 }); // 탕
    s.hiss(out, t + 0.012, { from: 900, to: 160, sweep: 0.28, gain: 1.7, up: 0.004, down: 0.12 }); // 뒤에 남는 울림
    s.tone(out, t, { from: 240 * some(0.95, 1.05), to: 58, sweep: 0.09, gain: 1, up: 0.0008, down: 0.045 });
    s.hiss(out, t + 0.052, { type: "bandpass", from: 3400, q: 3, gain: 0.3, down: 0.008 }); // 슬라이드가 되돌아오는 소리
  },
  shell(s, t, out) { [0.42, 0.55, 0.62].forEach((d, i) => { for (const f of [5400, 7300]) s.tone(out, t + d + some(0, 0.02), { from: f * some(0.96, 1.05), gain: 0.09 / (i + 1), down: 0.022 }); }); },
  draw(s, t, out) { s.hiss(out, t, { type: "bandpass", from: 1100, to: 2400, sweep: 0.09, q: 1, gain: 0.45, up: 0.03, down: 0.03 }); s.hiss(out, t + 0.13, { type: "bandpass", from: 2900, q: 3, gain: 1.3, down: 0.009 }); s.hiss(out, t + 0.19, { type: "bandpass", from: 2100, q: 3, gain: 1.6, down: 0.012 }); },
  reload(s, t, out) { [[0.1, 1700], [0.62, 1250], [0.66, 2300], [0.92, 2700], [1.0, 1900]].forEach(([d, f]) => { s.hiss(out, t + d, { type: "bandpass", from: f, q: 2.6, gain: 1.4, down: 0.011 }); s.tone(out, t + d, { from: f * 0.4, to: f * 0.25, sweep: 0.03, gain: 0.14, down: 0.014 }); }); },
  swing(s, t, out) { s.hiss(out, t, { type: "bandpass", from: 480, to: 1500, sweep: 0.09, q: 1.3, gain: 1.1, up: 0.05, down: 0.032 }); },
  punch(s, t, out) {
    s.tone(out, t, { from: 250 * some(0.9, 1.1), to: 74, sweep: 0.06, gain: 0.85, down: 0.032 });
    s.hiss(out, t, { from: 1900, to: 420, sweep: 0.05, gain: 2.1, down: 0.02 });
    s.hiss(out, t, { type: "bandpass", from: 2300 * some(0.9, 1.1), q: 1, gain: 1.5, down: 0.008 });
  },
  kick(s, t, out) { s.tone(out, t, { from: 190, to: 56, sweep: 0.09, gain: 1, down: 0.05 }); s.hiss(out, t, { from: 1400, to: 260, sweep: 0.07, gain: 2.6, down: 0.03 }); s.hiss(out, t, { type: "bandpass", from: 1700, q: 1, gain: 1.4, down: 0.012 }); },
  fall(s, t, out) { s.tone(out, t, { from: 150, to: 52, sweep: 0.09, gain: 0.6, down: 0.05 }); s.hiss(out, t, { from: 760, to: 200, sweep: 0.1, gain: 2, up: 0.004, down: 0.045 }); s.hiss(out, t + 0.09, { from: 900, to: 280, sweep: 0.08, gain: 1.2, up: 0.004, down: 0.035 }); },
  bump(s, t, out) { s.hiss(out, t, { from: 900, to: 260, sweep: 0.06, gain: 2, up: 0.003, down: 0.028 }); },
  crash(s, t, out) { MAKE.kick(s, t, out); for (const f of [830, 1310, 2140]) s.tone(out, t + 0.01, { type: "triangle", from: f * some(0.97, 1.03), gain: 0.16, down: 0.07 }); s.hiss(out, t + 0.02, { type: "bandpass", from: 3100, q: 0.8, gain: 0.9, down: 0.05 }); },
  smash(s, t, out) { // 차가 우그러지는 소리: 둔탁하게 받히고, 철판이 접히고, 유리가 쏟아진다
    s.tone(out, t, { from: 170, to: 44, sweep: 0.12, gain: 1.1, down: 0.08 });
    s.hiss(out, t, { from: 2600, to: 240, sweep: 0.16, gain: 3, down: 0.06 });
    for (let i = 0; i < 6; i++) s.hiss(out, t + 0.02 + i * some(0.025, 0.045), { type: "bandpass", from: some(700, 2600), q: 1.6, gain: 1.5 / (1 + i * 0.4), down: some(0.012, 0.03) });
    for (const f of [410, 870, 1390, 2230]) s.tone(out, t + some(0, 0.05), { type: "triangle", from: f * some(0.95, 1.05), to: f * 0.86, sweep: 0.2, gain: 0.16, down: 0.1 });
    for (let i = 0; i < 12; i++) s.tone(out, t + 0.06 + some(0, 0.55), { from: some(2700, 7200), gain: some(0.03, 0.1), down: some(0.015, 0.05) });
    s.hiss(out, t + 0.07, { type: "highpass", from: 3400, gain: 0.8, up: 0.01, down: 0.09 });
  },
  wall(s, t, out) { s.hiss(out, t, { type: "bandpass", from: 2100, to: 900, sweep: 0.05, q: 0.8, gain: 2.2, down: 0.018 }); for (let i = 0; i < 5; i++) s.hiss(out, t + 0.05 + i * some(0.03, 0.06), { type: "bandpass", from: some(1500, 3800), q: 2, gain: 0.4, down: 0.006 }); },
  metal(s, t, out) { for (const [f, g] of [[1720, 0.2], [2650, 0.17], [4180, 0.13], [6120, 0.07]]) s.tone(out, t, { from: f * some(0.94, 1.06), gain: g, down: 0.07 }); s.hiss(out, t, { type: "highpass", from: 2600, gain: 0.7, down: 0.012 }); },
  whine(s, t, out) { s.tone(out, t + 0.01, { from: some(2600, 3400), to: some(700, 1000), sweep: 0.4, gain: 0.13, up: 0.01, down: 0.13 }); }, // 튕겨 나가는 총알
  glass(s, t, out) { s.hiss(out, t, { type: "highpass", from: 3600, gain: 0.95, down: 0.03 }); for (let i = 0; i < 9; i++) s.tone(out, t + some(0.01, 0.4), { from: some(2900, 7800), gain: some(0.03, 0.12), down: some(0.02, 0.06) }); },
  dirt(s, t, out) { s.hiss(out, t, { from: 1200, to: 300, sweep: 0.08, gain: 2.4, up: 0.002, down: 0.03 }); },
  water(s, t, out) { s.hiss(out, t, { type: "bandpass", from: 1500, to: 420, sweep: 0.22, q: 0.7, gain: 1.7, up: 0.008, down: 0.085 }); s.tone(out, t + 0.05, { from: 330, to: 620, sweep: 0.07, gain: 0.16, up: 0.01, down: 0.03 }); },
  door(s, t, out) { s.hiss(out, t, { type: "bandpass", from: 1500, q: 2, gain: 1.5, down: 0.011 }); s.tone(out, t + 0.012, { from: 210, to: 110, sweep: 0.05, gain: 0.4, down: 0.03 }); s.hiss(out, t + 0.1, { type: "bandpass", from: 620, to: 380, sweep: 0.2, q: 1.4, gain: 0.35, up: 0.06, down: 0.06 }); }, // 찰칵 하고 열리는 문
  shut(s, t, out) { s.tone(out, t + 0.1, { from: 150, to: 62, sweep: 0.07, gain: 1, down: 0.045 }); s.hiss(out, t + 0.1, { from: 1300, to: 260, sweep: 0.07, gain: 2.2, down: 0.026 }); s.hiss(out, t + 0.115, { type: "bandpass", from: 2100, q: 2, gain: 0.7, down: 0.01 }); }, // 쿵 하고 닫히는 문
  start(s, t, out) { for (let i = 0; i < 5; i++) s.tone(out, t + 0.12 + i * 0.075, { type: "sawtooth", from: 95, to: 68, sweep: 0.05, gain: 0.3, up: 0.008, down: 0.02 }); s.tone(out, t + 0.5, { type: "sawtooth", from: 62, to: 128, sweep: 0.14, gain: 0.42, up: 0.03, hold: 0.06, down: 0.12 }); s.hiss(out, t + 0.5, { from: 700, to: 300, sweep: 0.25, gain: 0.9, up: 0.03, down: 0.12 }); }, // 시동
  roar(s, t, out) { // 슈퍼카 시동 포효: 짧게 크랭킹한 뒤 V12/플랫6가 우렁차게 치솟았다가 떨어지며 툭툭 팝콘이 튄다
    for (let i = 0; i < 3; i++) s.tone(out, t + 0.06 + i * 0.065, { type: "sawtooth", from: 118, to: 86, sweep: 0.04, gain: 0.36, up: 0.006, down: 0.018 });
    for (const [m, g] of [[0.5, 0.52], [1, 0.72], [1.5, 0.52], [2, 0.38], [3, 0.26]]) s.tone(out, t + 0.26, { type: "sawtooth", from: 64 * m, to: 215 * m, sweep: 0.15, gain: g, up: 0.02, hold: 0.14, down: 0.22 });
    s.hiss(out, t + 0.26, { type: "bandpass", from: 1800, to: 420, sweep: 0.35, q: 0.9, gain: 2.1, up: 0.015, down: 0.18 });
    s.tone(out, t + 0.26, { from: 160, to: 52, sweep: 0.24, gain: 1.05, up: 0.012, down: 0.16 });
    MAKE.pop(s, t + 0.62, out);
  },
  pop(s, t, out) { // 슈퍼카 팝콘(백파이어): 고음의 퍽! 파열음 + 머플러 공명 펀치 + 낮은 배기 울림이 건물에 메아리친다
    s.hiss(out, t, { type: "highpass", from: some(1500, 2300), gain: some(1.05, 1.45), up: 0.0005, down: some(0.011, 0.02) });
    s.hiss(out, t, { type: "bandpass", from: some(620, 1180), to: some(240, 420), sweep: 0.06, q: 1.3, gain: some(2.1, 2.8), up: 0.0008, down: some(0.024, 0.042) });
    s.tone(out, t, { type: "triangle", from: some(190, 270), to: some(48, 66), sweep: 0.055, gain: some(0.9, 1.25), up: 0.001, down: some(0.028, 0.048) });
    s.hiss(out, t + 0.012, { from: 520, to: 150, sweep: 0.11, gain: 0.9, up: 0.003, down: 0.045 });
  },
  horn(s, t, out) { const long = some(0.35, 0.8); for (const f of [392, 494]) { s.tone(out, t, { type: "sawtooth", from: f, gain: 0.18, up: 0.012, hold: long, down: 0.025 }); s.tone(out, t, { type: "square", from: f * 1.003, gain: 0.09, up: 0.012, hold: long, down: 0.025 }); } },
};
