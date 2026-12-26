// 3D 임장의 소리. 내려받는 녹음 없이 잡음과 음을 섞어 그때그때 만든다. 내가 모는 차의 엔진은 tour-motor.js가 소리 전용 스레드에서 돌린다. 건물 사이로 되돌아오는 메아리는 하나를 같이 쓴다.
// 아이폰의 무음 스위치가 켜져 있으면 나지 않는다.
import { Motor } from "./tour-motor.js?v=20261226inside11";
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
    this.bench = false; // 엔진을 돌릴 전용 스레드가 준비되었는지
    ctx.audioWorklet?.addModule(new URL("./tour-motor.js?v=20261226inside11", import.meta.url)).then(() => { this.bench = true; }, () => {});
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

  // 내가 모는 차의 엔진 소리를 잇는다. voice 엔진 종류(tour-motor.js의 MOTORS), rpm 회전수, load 밟은 정도(0~1), speed 속도(m/s), inside 차 안에서 듣는지, fresh 막 시동을 걸었는지
  engine(now) {
    const { ctx } = this, on = now && ctx && ctx.state === "running";
    if (this.motor && (!on || this.motor.voice !== now.voice)) this.motor = void this.motor.stop();
    if (!on) return;
    const { rpm, load, speed, inside, voice } = now, t = ctx.currentTime;
    if (!this.motor) {
      this.motor = this.mount(voice);
      if (now.fresh) this.motor.tell({ start: true });
    }
    const { air, dull, out, echo } = this.motor;
    this.motor.set(rpm, load);
    dull.frequency.setTargetAtTime(inside ? 1500 : 15000, t, 0.12); // 차 안에서는 먹먹하게 들린다
    out.gain.setTargetAtTime(inside ? 0.85 : 1, t, 0.12);
    echo.gain.setTargetAtTime(inside ? 0.015 : 0.045, t, 0.12);
    air.gain.setTargetAtTime(Math.min(0.05, Math.max(0, speed - 8) * 0.0011), t, 0.2); // 바람과 바퀴 구르는 소리는 엔진 아래에 옅게 깔린다
  }

  // 빗소리. power: 비가 오는 정도(0~1), under: 지붕 밑이나 차 안이라 먹먹한지
  rain(power, under) {
    const { ctx } = this;
    if (!ctx || ctx.state !== "running" || (!this.shower && power < 0.02)) return;
    if (!this.shower) { // 잎과 땅에 부딪는 높은 소리와, 멀리서 웅웅거리는 낮은 소리
      const out = ctx.createGain(), dull = ctx.createBiquadFilter(), parts = [["highpass", 1700, 0.055, 0.83], ["bandpass", 620, 0.05, 0.61]].map(([type, at, loud, rate]) => {
        const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
        source.buffer = this.grain; source.loop = true; source.playbackRate.value = rate; filter.type = type; filter.frequency.value = at; filter.Q.value = 0.4; gain.gain.value = loud;
        source.connect(filter).connect(gain).connect(dull); source.start(0, Math.random());
        return source;
      });
      dull.type = "lowpass"; dull.frequency.value = 9000; out.gain.value = 0;
      dull.connect(out).connect(this.master);
      this.shower = { out, dull, parts };
    }
    const { out, dull, parts } = this.shower, t = ctx.currentTime;
    out.gain.setTargetAtTime(power * (under ? 0.5 : 1), t, 0.3);
    dull.frequency.setTargetAtTime(under ? 750 : 9000, t, 0.15);
    if (power < 0.02) { this.shower = null; setTimeout(() => { for (const s of parts) if (ctx.state !== "closed") s.stop(); out.disconnect(); }, 1500); }
  }

  // 배기관에서 덜 탄 연료가 터지는 소리. 엔진과 같은 배기관을 지나므로 한 차에서 나는 소리로 들린다
  pop(power) { this.motor?.tell({ pop: power }); }

  mount(voice) {
    const { ctx } = this, out = ctx.createGain(), echo = ctx.createGain(), dull = ctx.createBiquadFilter(), hush = ctx.createBufferSource(), low = ctx.createBiquadFilter(), air = ctx.createGain();
    let node, set, tell, end;
    if (this.bench) {
      node = new AudioWorkletNode(ctx, "tour-motor", { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { voice } });
      const rpm = node.parameters.get("rpm"), load = node.parameters.get("load");
      set = (r, l) => { rpm.setTargetAtTime(r, ctx.currentTime, 0.01); load.setTargetAtTime(l, ctx.currentTime, 0.01); };
      tell = (what) => node.port.postMessage(what);
      end = () => tell({ end: true });
    } else { // 전용 스레드가 없는 브라우저에서는 화면과 같은 스레드에서 돌린다
      const motor = new Motor(ctx.sampleRate, voice);
      let at = [motor.m.idle, 0];
      node = ctx.createScriptProcessor(1024, 0, 2);
      node.onaudioprocess = ({ outputBuffer: b }) => motor.render(b.getChannelData(0), b.getChannelData(1), b.length, ...at);
      set = (...next) => { at = next; };
      tell = (what) => { if (what.start) motor.start(); if (what.pop) motor.pop(what.pop); if (what.stop) motor.goal = 0; };
      end = () => { node.onaudioprocess = null; };
    }
    dull.type = low.type = "lowpass";
    dull.frequency.value = 15000;
    low.frequency.value = 420;
    hush.buffer = this.grain;
    hush.loop = true;
    air.gain.value = 0;
    echo.gain.value = 0;
    node.connect(dull).connect(out).connect(this.master);
    hush.connect(low).connect(air).connect(out);
    out.connect(echo).connect(this.wet);
    hush.start();
    const stop = () => {
      tell({ stop: true });
      air.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      setTimeout(() => { end(); node.disconnect(); out.disconnect(); echo.disconnect(); if (ctx.state !== "closed") hush.stop(); }, 700);
    };
    return { voice, out, echo, dull, air, set, tell, stop };
  }

  dispose() { this.motor = null; this.ctx?.close().catch(() => {}); this.ctx = null; }
}

const ECHO = { shot: 0.9, crash: 0.3, smash: 0.5, horn: 0.45, metal: 0.35, glass: 0.35, wall: 0.25, shell: 0.05 };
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
  horn(s, t, out) { const long = some(0.35, 0.8); for (const f of [392, 494]) { s.tone(out, t, { type: "sawtooth", from: f, gain: 0.18, up: 0.012, hold: long, down: 0.025 }); s.tone(out, t, { type: "square", from: f * 1.003, gain: 0.09, up: 0.012, hold: long, down: 0.025 }); } },
};
