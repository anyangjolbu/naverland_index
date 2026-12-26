// 엔진 하나를 소리로 돌린다. 녹음을 쓰지 않고, 실린더가 점화 순서대로 배기관에 내뿜는 압력을 관 속에서 울려 머플러 밖으로 내보낸다.
// 오디오 전용 스레드(AudioWorklet)에서 도는 코드라 다른 파일을 부르지 않는다. scripts/hear_motor.mjs가 같은 코드로 소리 파일을 만든다.
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const hold = (x, a, b) => Math.max(a, Math.min(b, x));

// 엔진마다의 짜임. idle과 red 공회전과 한계 회전수(rpm), fire 두 바퀴(720도) 안에서 배기가 터지는 [각도, 왼쪽 0 오른쪽 1]
// wide 압력이 빠지는 폭(도), uneven 실린더마다의 고르지 않음, loose 터질 때마다의 흔들림, pipe 배기관과 뒤쪽 관의 길이(m)와 되돌아오는 세기
// twin 배기관이 둘인지, cross 두 배기관이 섞이는 정도, brass 압력이 가팔라지는 정도, muffle 머플러가 막는 높이[닫힘, 열림](Hz), tone 울림통 [Hz, Q, 크기(dB)], drive 거친 정도, air 바람 소리, intake 흡기 소리, tick 기계 소리, vol 크기, calm 공회전을 키우는 정도
const even = (n, banks = 1) => Array.from({ length: n }, (_, i) => [(720 / n) * i, banks > 1 ? i % 2 : 0]);
export const MOTORS = {
  // 승용차, 경차, SUV, 택시: 4기통. 조용하고 부드럽게
  city: { idle: 720, red: 6200, fire: even(4), wide: 88, uneven: 0.05, loose: 0.05, pipe: [1.9, 0.5, 0.8, 0.35], cross: 0, muffle: [520, 1300], tone: [[150, 1.1, 3], [420, 1.2, 2]], brass: 0.12, drive: 0.5, air: 0.05, intake: 0.3, tick: 0.012, vol: 1.29 },
  // 트럭: 4기통 디젤
  diesel: { calm: 1.8, idle: 680, red: 3400, fire: even(4), wide: 70, uneven: 0.09, loose: 0.07, pipe: [2.3, 0.5, 1.0, 0.35], cross: 0, muffle: [560, 1200], tone: [[120, 1.2, 4], [520, 1.6, 2]], brass: 0.2, drive: 0.8, air: 0.07, intake: 0.22, tick: 0.05, vol: 1.99 },
  // 버스: 뒤에 실린 6기통
  bus: { calm: 1.8, idle: 560, red: 2300, fire: even(6), wide: 76, uneven: 0.08, loose: 0.05, pipe: [2.8, 0.5, 1.2, 0.35], cross: 0, muffle: [520, 1050], tone: [[110, 1.2, 4], [380, 1.4, 2]], brass: 0.15, drive: 0.7, air: 0.08, intake: 0.25, tick: 0.035, vol: 2.02 },
  // 오토바이: 270도 크랭크의 2기통
  bike: { idle: 1250, red: 8800, fire: [[0, 0], [270, 0]], wide: 82, uneven: 0.05, loose: 0.05, pipe: [1.1, 0.52, 0.45, 0.3], cross: 0, muffle: [900, 2600], tone: [[190, 1.1, 3], [640, 1.3, 3]], brass: 0.35, drive: 0.9, air: 0.05, intake: 0.3, tick: 0.016, vol: 1.15 },
  // 스포츠카: 크로스플레인 8기통. 좌우 배기 간격이 고르지 않아 그르렁거린다
  v8: { twin: true, idle: 760, red: 6900, fire: [[0, 0], [90, 1], [180, 1], [270, 0], [360, 1], [450, 0], [540, 0], [630, 1]], wide: 84, uneven: 0.06, loose: 0.05, pipe: [1.7, 0.56, 0.7, 0.36], cross: 0.35, muffle: [850, 3000], tone: [[115, 1.0, 4], [360, 1.2, 3], [1100, 1.4, 1]], brass: 0.5, drive: 1.1, air: 0.05, intake: 0.35, tick: 0.008, vol: 1.90 },
  // GT 쿠페: 플랫플레인 8기통. 고르고 높게 노래한다
  flat8: { twin: true, idle: 880, red: 8000, fire: even(8, 2), wide: 86, uneven: 0.07, loose: 0.035, pipe: [1.15, 0.55, 0.6, 0.34], cross: 0.4, muffle: [900, 3400], tone: [[170, 1.0, 3], [520, 1.2, 3], [1300, 1.5, 2]], brass: 0.5, drive: 1.0, air: 0.045, intake: 0.4, tick: 0.006, vol: 1.61 },
  // 포르쉐 911: 수평대향 6기통
  flat6: { twin: true, idle: 850, red: 7500, fire: even(6, 2), wide: 80, uneven: 0.09, loose: 0.04, pipe: [1.3, 0.56, 0.55, 0.36], cross: 0.45, muffle: [900, 3300], tone: [[200, 1.0, 3], [480, 1.3, 4], [1250, 1.6, 2]], brass: 0.5, drive: 1.0, air: 0.06, intake: 0.45, tick: 0.01, vol: 1.60 },
  // 아벤타도르: 12기통. 낮게는 묵직하고 높게는 맑게 뻗는다
  v12: { twin: true, idle: 920, red: 8500, fire: even(12, 2), wide: 92, uneven: 0.09, loose: 0.03, pipe: [1.05, 0.58, 0.62, 0.36], cross: 0.3, muffle: [900, 3600], tone: [[160, 0.9, 4], [430, 1.2, 3], [980, 1.4, 3]], brass: 0.45, drive: 1.1, air: 0.04, intake: 0.4, tick: 0.005, vol: 1.32 },
  // 전기차: 터지는 것이 없다. 바퀴와 함께 도는 모터와 톱니가 가늘게 운다(Hum)
  ev: { hum: true, idle: 0, red: 15000, vol: 0.5 },
};

// 배기 밸브가 열려 압력이 빠져나가는 한 번의 모양: 확 솟았다 잦아들고, 피스톤이 밀어내는 나머지가 뒤따른다. 가로는 0~360도
const SLOTS = 1440;
function puff(wide) {
  const out = new Float32Array(SLOTS + 2);
  for (let i = 0; i <= SLOTS; i++) {
    const a = (i / SLOTS) * 360, x = a / (wide * 0.16);
    out[i] = Math.pow(x, 1.1) * Math.exp(1.1 * (1 - x)) + (a < 215 ? 0.24 * Math.sin((Math.PI * a) / 215) ** 2 : 0);
  }
  return out;
}

// 한쪽이 열린 관: 끝에서 뒤집혀 되돌아온다. 되돌아올 때마다 높은 소리가 깎인다
class Pipe {
  constructor(rate, long, back, dull) { this.line = new Float32Array(Math.max(2, Math.round((rate * 2 * long) / 480))); this.at = 0; this.back = -back; this.low = 0; this.k = 1 - Math.exp((-TAU * dull) / rate); }
  run(x) {
    this.low += this.k * (this.line[this.at] - this.low);
    const y = x + this.back * this.low;
    this.line[this.at] = y;
    if (++this.at === this.line.length) this.at = 0;
    return y;
  }
}

class Peak { // 한 높이만 키우는 거르개
  constructor(rate, [hz, q, db]) {
    const w = (TAU * Math.min(hz, rate * 0.45)) / rate, a = 10 ** (db / 40), s = Math.sin(w) / (2 * q), n = 1 + s / a;
    Object.assign(this, { b0: (1 + s * a) / n, b1: (-2 * Math.cos(w)) / n, b2: (1 - s * a) / n, a2: (1 - s / a) / n, x1: 0, x2: 0, y1: 0, y2: 0 });
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.b1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

// 센 압력은 소리보다 빨리 달려 앞쪽이 가팔라진다. 끝까지 밟을 때의 쨍한 배기음이 여기서 나온다
class Steep {
  constructor(rate) { this.line = new Float32Array(64); this.at = 0; this.far = 14 * (rate / 48000); }
  run(x, by) {
    this.line[this.at] = x;
    const back = this.far * (1 - hold(x * by, -0.92, 0.92)), k = back | 0, r = back - k, a = this.line[(this.at - k) & 63], b = this.line[(this.at - k - 1) & 63];
    this.at = (this.at + 1) & 63;
    return a + (b - a) * r;
  }
}

export class Motor {
  constructor(rate, name) {
    const m = this.m = MOTORS[name] || MOTORS.city;
    this.rate = rate;
    this.shape = puff(m.wide);
    let seed = 7;
    const lot = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // 실린더마다의 버릇은 늘 같다
    this.pots = m.fire.map(([angle, side], i) => ({ start: angle / 720, side, own: 1 + m.uneven * (lot() * 2 - 1) * 1.7, late: Math.round(rate * 0.0011 * lot() * (m.fire.length > 4 ? 1 : 0.6)), angle: 999, from: 0, wait: -1, power: 0, id: i }));
    this.turn = 0; // 두 바퀴 가운데 어디쯤인지 0~1
    this.next = 0;
    this.rpm = m.idle;
    this.load = 0;
    this.open = 0;
    this.pipes = [0, 1].map((s) => new Pipe(rate, m.pipe[0] * (s ? 1.06 : 1), m.pipe[1], 2600));
    this.tails = [0, 1].map((s) => new Pipe(rate, m.pipe[2] * (s ? 0.93 : 1), m.pipe[3], 3400));
    this.steeps = [0, 1].map(() => new Steep(rate));
    this.throat = new Pipe(rate, 0.42, 0.45, 1500); // 흡기관
    this.peaks = [0, 1].map(() => m.tone.map((t) => new Peak(rate, t)));
    this.low = [0, 0, 0, 0]; this.dc = [0, 0]; this.was = [0, 0];
    this.pops = [];
    this.wind = 0; this.sway = 0; this.fade = 0; this.click = 0; this.goal = 1;
    this.born = Infinity; // 시동을 건 뒤 지난 칸
  }

  // 시동 모터가 돌다가 불이 붙으며 회전수가 한 번 치솟는다
  start() { this.born = 0; this.rpm = 200; this.load = 0; this.fade = 0.6; }

  // 덜 탄 연료가 배기관에서 터진다
  pop(power = 1) { if (this.pops.length < 6) this.pops.push({ t: 0, long: this.rate * mix(0.0035, 0.007, Math.random()), power: power * mix(0.7, 1.25, Math.random()), side: Math.random() < 0.5 ? 0 : 1 }); }

  // left와 right를 n칸 채운다. rpm과 load(0~1)는 가 닿을 값
  render(left, right, n, rpm, load) {
    const { m, rate, shape, pots, steeps, pipes, tails, throat, peaks, low, dc, was } = this, quick = 1 - Math.exp(-1 / (rate * 0.028)), press = 1 - Math.exp(-1 / (rate * 0.045)), two = right !== left;
    const crank = rate * 0.55, flare = rate * 0.95, asked = rpm, wanted = load, lively = m.red > 6500 ? 0.42 : 0.24;
    for (let i = 0; i < n; i++) {
      this.born++;
      if (this.born < crank) { rpm = 230; load = 0; } else if (this.born < flare) { rpm = Math.max(asked, m.idle + (m.red - m.idle) * lively); load = 0.7; } else { rpm = asked; load = wanted; }
      this.rpm += quick * (this.born < flare + rate * 0.5 ? 0.35 : 1) * (rpm - this.rpm);
      this.load += press * (load - this.load);
      if ((i & 63) === 0) { // 천천히 변하는 것들은 가끔만 셈한다
        const high = hold((this.rpm - m.idle) / (m.red - m.idle), 0, 1);
        this.sway += 0.02 * ((Math.random() * 2 - 1) - this.sway);
        this.high = high;
        this.open += 0.03 * (hold(this.load * 0.62 + high * 0.55, 0, 1) - this.open);
        const cut = mix(m.muffle[0], m.muffle[1], this.open);
        this.k = 1 - Math.exp((-TAU * cut) / rate);
        this.push = this.born < crank ? 0.16 : (0.5 + 0.5 * this.load) * mix(0.9, 1.05, high);
        this.gain = m.vol * mix(m.calm || 2.6, 1, Math.min(1, high * 1.5 + this.load * 0.75) ** 0.7); // 공회전은 실제보다 조금 크게 들려준다
      }
      this.fade += (this.goal - this.fade) * 0.0006;
      const pace = (this.rpm * (1 + this.sway * (0.006 + 0.03 * (1 - this.high)))) / 120 / rate, degrees = pace * 720;
      this.turn += pace;
      if (this.turn >= 1) { this.turn -= 1; this.next = 0; }
      while (this.next < pots.length && this.turn >= pots[this.next].start) {
        const p = pots[this.next++];
        p.wait = p.late;
        p.from = (this.turn - p.start) * 720; // 칸 사이에서 터진 만큼 앞서 간다
        p.power = p.own * (1 + m.loose * (Math.random() * 2 - 1) * (this.load > 0.3 ? 1 : 2.2)) * this.push;
        if (m.tick) this.click = m.tick * (0.6 + 0.8 * Math.random());
      }
      let a = 0, b = 0, suck = 0;
      for (const p of pots) {
        if (p.wait >= 0 && --p.wait < 0) p.angle = p.from;
        if (p.angle < 360) {
          const at = p.angle * (SLOTS / 360), k = at | 0, v = p.power * (shape[k] + (shape[k + 1] - shape[k]) * (at - k));
          if (p.side) b += v; else a += v;
          suck += p.side ? v : v * 0.9;
          p.angle += degrees;
        }
      }
      for (let j = this.pops.length - 1; j >= 0; j--) {
        const p = this.pops[j], x = p.t / p.long, v = p.power * 3.2 * x * Math.exp(1 - x * 1.0) * (0.75 + 0.5 * Math.random());
        if (p.side) b += v; else a += v;
        if (++p.t > p.long * 9) this.pops.splice(j, 1);
      }
      this.wind += 0.32 * ((Math.random() * 2 - 1) - this.wind);
      a += a * this.wind * m.air * 6; b += b * this.wind * m.air * 6;
      const brass = m.brass * (0.25 + 0.75 * this.load) * (0.4 + 0.6 * this.high);
      a = steeps[0].run(pipes[0].run(a), brass); b = m.twin ? steeps[1].run(pipes[1].run(b), brass) : a;
      const l = a + (b - a) * m.cross, r = b + (a - b) * m.cross, breath = throat.run(suck * this.load * m.intake);
      let L = 0, R = 0;
      for (let s = 0; s < 2; s++) {
        let x = tails[s].run(s ? r : l) + breath * 0.5;
        const c = s * 2;
        low[c] += this.k * (x - low[c]); low[c + 1] += this.k * (low[c] - low[c + 1]); x = low[c + 1];
        dc[s] += 0.0085 * (x - dc[s]); x -= dc[s]; // 관 밖으로는 변하는 압력만 나온다
        const sharp = x - was[s]; was[s] = x;
        x = x * 0.55 + sharp * (rate / 48000) * 5.5;
        for (const f of peaks[s]) x = f.run(x);
        x += this.click * (Math.random() * 2 - 1);
        x *= 0.42;
        x = (Math.tanh(x * m.drive + 0.08) - 0.0798) / m.drive;
        if (s) R = x; else L = x;
      }
      this.click *= 0.992;
      if (this.born < crank) { // 시동 모터
        this.whir = ((this.whir || 0) + (390 * (1 + 0.12 * Math.sin(this.turn * TAU * 4))) / rate) % 1;
        const z = (Math.abs(this.whir * 2 - 1) - 0.5) * (0.035 / m.vol) * Math.min(1, this.born / 900, (crank - this.born) / 900); L += z; R += z;
      }
      const g = this.gain * this.fade;
      if (two) { left[i] = (L * 0.8 + R * 0.2) * g; right[i] = (R * 0.8 + L * 0.2) * g; } else left[i] = (L + R) * 0.5 * g;
    }
  }
}

// 전기 모터: 회전수를 따라 오르는 몇 가닥의 맑은 울음과, 밟을 때 짙어지는 낮은 떨림. 천천히 갈 때는 둘레에 알리는 은은한 소리를 낸다
class Hum {
  constructor(rate) { Object.assign(this, { rate, m: MOTORS.ev, rpm: 0, load: 0, fade: 0, goal: 1, wind: 0, low: 0, sway: 0, at: new Float64Array(7) }); }

  start() { this.rpm = 0; this.fade = 0; }

  pop() {}

  render(left, right, n, rpm, load) {
    const { m, rate, at } = this, quick = 1 - Math.exp(-1 / (rate * 0.06)), press = 1 - Math.exp(-1 / (rate * 0.08));
    const wave = (k, hz) => { at[k] = (at[k] + hz / rate) % 1; return Math.sin(at[k] * TAU); };
    for (let i = 0; i < n; i++) {
      this.rpm += quick * (rpm - this.rpm);
      this.load += press * (load - this.load);
      this.fade += (this.goal - this.fade) * 0.0004;
      const spin = this.rpm / 60, high = hold(this.rpm / m.red, 0, 1), pull = 0.22 + 0.78 * this.load, slow = Math.max(0, 1 - high * 7), rise = Math.min(1, high * 9);
      if ((i & 63) === 0) this.sway += 0.03 * ((Math.random() * 2 - 1) - this.sway);
      this.wind += 0.05 * ((Math.random() * 2 - 1) - this.wind);
      const whine = wave(0, spin * 7.2) * 0.085 * pull * rise * (1 - high * 0.55) + wave(1, spin * 14.5 * (1 + this.sway * 0.002)) * 0.028 * pull * rise * (1 - high * 0.75);
      const deep = wave(2, 46 + spin * 1.5) * 0.12 * this.load + wave(3, 92 + spin * 3) * 0.075 * this.load * (0.6 + 0.4 * rise);
      const soft = (wave(4, 233 + spin * 2.2) * 0.02 + wave(5, 311 + spin * 2.9) * 0.014) * slow * (0.8 + this.sway);
      const x = (whine + deep + soft + this.wind * 0.35 * (0.12 + high) * pull) * m.vol * 1.7 * this.fade;
      left[i] = x;
      if (right !== left) right[i] = x;
    }
  }
}

export const motorOf = (rate, name) => (MOTORS[name]?.hum ? new Hum(rate) : new Motor(rate, name));

// 자동 변속기. 속도와 가속 페달에서 회전수를 얻는다. 살살 밟으면 일찍 올리고, 끝까지 밟으면 늦게 올린다
export class Gearbox {
  constructor({ top, gears, voice }) {
    const m = this.m = MOTORS[voice] || MOTORS.city, n = gears;
    this.sport = m.red > 6500;
    this.ends = Array.from({ length: n }, (_, i) => (top / 3.6) * mix(0.29, 1.16, n > 1 ? (i / (n - 1)) ** 0.94 : 1)); // 단마다 한계 회전수에 닿는 속도(m/s)
    Object.assign(this, { gear: 0, mood: 0, cut: 0, rest: 0, rpm: m.idle, load: 0, shifted: 0 });
  }

  // speed는 m/s, gas는 0~1. shifted는 이번에 단을 올렸으면 1, 내렸으면 -1
  step(dt, speed, gas) {
    const { m, ends, sport } = this, at = (g) => (m.red * speed) / ends[g];
    this.mood += (gas - this.mood) * Math.min(1, dt * (gas > this.mood ? 7 : sport ? 0.75 : 1.3));
    this.cut = Math.max(0, this.cut - dt);
    this.rest = Math.max(0, this.rest - dt);
    this.shifted = 0;
    const up = m.red * mix(0.36, sport ? 0.92 : 0.7, this.mood), down = m.red * mix(0.18, sport ? 0.44 : 0.3, this.mood);
    if (!this.rest) {
      if (at(this.gear) > up && this.gear < ends.length - 1) { this.gear++; this.shifted = 1; this.cut = sport ? 0.09 : 0.24; this.rest = sport ? 0.42 : 0.8; }
      else if (this.gear && at(this.gear) < down && at(this.gear - 1) < up * 0.97) { this.gear--; this.shifted = -1; this.cut = sport ? 0.05 : 0.2; this.rest = sport ? 0.3 : 0.6; }
    }
    const slip = m.hum ? 0 : m.idle + gas * (m.red - m.idle) * (sport ? 0.34 : 0.24); // 막 출발할 때는 클러치가 미끄러진다
    this.rpm = Math.min(m.red, Math.max(m.idle, at(this.gear), this.gear ? 0 : slip));
    this.load = gas * (this.cut ? (sport ? 0.12 : 0.55) : 1) * mix(1, 0.75, (this.rpm / m.red) ** 4);
    return this;
  }
}

// 오디오 스레드 안이면 거기에 올린다
if (typeof registerProcessor === "function") {
  registerProcessor("tour-motor", class extends AudioWorkletProcessor {
    static get parameterDescriptors() { return [{ name: "rpm", defaultValue: 800, automationRate: "k-rate" }, { name: "load", defaultValue: 0, automationRate: "k-rate" }]; }
    constructor(options) {
      super();
      this.motor = motorOf(sampleRate, options.processorOptions.voice);
      this.port.onmessage = ({ data }) => { if (data.start) this.motor.start(); if (data.pop) this.motor.pop(data.pop); if (data.stop) this.motor.goal = 0; if (data.end) this.over = true; };
    }
    process(inputs, [out], { rpm, load }) { this.motor.render(out[0], out[1] || out[0], out[0].length, rpm[0], load[0]); return !this.over; }
  });
}
