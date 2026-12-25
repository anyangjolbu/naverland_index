// 차종마다의 엔진 소리를 게임과 같은 코드로 만들어 WAV 파일로 남긴다: 시동, 공회전, 끝까지 밟기, 떼기, 멈추기
// node scripts/hear_motor.mjs <내보낼 폴더>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url)), assets = path.join(here, "..", "web_mobile", "assets"), out = process.argv[2] || ".", RATE = 48000;
const { Motor, Gearbox } = await import(pathToFileURL(path.join(assets, "tour-motor.js")).href);
const table = readFileSync(path.join(assets, "tour-wheel.js"), "utf-8").split("export const RIDES = [")[1].split("\n];")[0], RIDES = new Function(`return [${table}]`)();

export function wav(channels, rate) {
  const n = channels[0].length, c = channels.length, b = Buffer.alloc(44 + n * c * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, channels[k][i])) * 32767), 44 + (i * c + k) * 2);
  return b;
}

mkdirSync(out, { recursive: true });
for (const ride of RIDES) {
  const motor = new Motor(RATE, ride.voice), box = new Gearbox(ride), long = 14, n = RATE * long, L = new Float32Array(n), R = new Float32Array(n), dt = 1 / 60, step = RATE / 60, log = [];
  let v = 0, left = 0, wait = 0, was = 0;
  motor.start();
  for (let f = 0; f * step < n; f++) {
    const t = f * dt, gas = t > 2.6 && t < 8.2 ? 1 : 0, brake = t > 10.4 ? 1 : 0;
    v = Math.max(0, v + dt * (gas ? ride.pull * 0.8 * (1 - (v / (ride.top / 3.6)) ** 2) : brake ? -ride.stop * 0.7 : -1.6));
    box.step(dt, v, gas);
    if (ride.pop && was && !gas && box.rpm > motor.m.red * 0.5) { left = 0.9 * ride.pop; wait = 0.1; }
    if (left > 0 && !gas) { left -= dt; wait -= dt; if (wait <= 0) { motor.pop(ride.pop * (0.4 + Math.random() * 0.6)); wait = 0.07 + Math.random() * 0.16; } }
    was = gas;
    motor.render(L.subarray(f * step, (f + 1) * step), R.subarray(f * step, (f + 1) * step), step, box.rpm, box.load);
    if (f % 30 === 0) log.push(`${t}s ${Math.round(v * 3.6)}km/h ${box.gear + 1}단 ${Math.round(box.rpm)}`);
  }
  for (let i = 0; i < RATE * 0.25; i++) { const k = i / (RATE * 0.25); L[n - 1 - i] *= k; R[n - 1 - i] *= k; }
  writeFileSync(path.join(out, `${ride.name}.wav`), wav([L, R], RATE));
  if (process.argv[3]) console.log(ride.name, log.join(" | "));
}
