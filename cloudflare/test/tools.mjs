// What both trials need: the front under wrangler with a few of the files, and short ways to ask it
import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), FRONT = 8973;
export const REPO = join(HERE, "../.."), at = `http://127.0.0.1:${FRONT}`;
export const spare = mkdtempSync(join(tmpdir(), "imjang-")), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = process.env.LOUD ? "inherit" : "ignore";
let bad = 0;

export function python(program, env) { return spawn(process.env.PYTHON || "python", ["-c", program], { cwd: REPO, env: { ...process.env, ...env }, stdio: ["ignore", "ignore", out] }); }

/** Starts the front and waits until it answers: as Pages does it, or as a Worker with this settings file. Returns the program. */
export async function front(settings, ...more) {
  const few = join(spare, "public"); // not all files, so that it starts quickly
  for (const f of ["pages/home.txt", "pages/desktop.txt", "_worker.js", ".assetsignore", "mobile/assets/app.js", "mobile/assets/tour/t/pieces.json.br", "assets/icon.svg"]) { mkdirSync(dirname(join(few, f)), { recursive: true }); copyFileSync(join(HERE, "../made/public", f), join(few, f)); }
  const program = spawn(process.execPath, [join(HERE, "../node_modules/wrangler/bin/wrangler.js"), ...(settings ? ["dev", "-c", join(HERE, settings), "--assets", few, "--test-scheduled"] : ["pages", "dev", few, "--compatibility-date", "2026-12-20"]), "--port", String(FRONT), "--persist-to", join(spare, "store"), "--show-interactive-dev-session=false", ...more], { cwd: settings ? undefined : spare, env: { ...process.env, CI: "1", IMJANG_TRIAL: "1", WRANGLER_SEND_METRICS: "false", WRANGLER_HIDE_BANNER: "true" }, stdio: ["ignore", out, out] });
  if (!await until(() => fetch(at + "/assets/icon.svg").then((r) => r.ok, () => false), 25000)) { program.kill(); throw new Error("the front did not start"); }
  return program;
}

export const check = (what, ok, more = "") => { if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", what, more, `[${Math.round(performance.now() / 1000)} s]`); };
export const get = async (path, init) => { const t = performance.now(), r = await fetch(at + path, init), data = Buffer.from(await r.arrayBuffer()); return { r, data, ms: Math.round(performance.now() - t), json: () => JSON.parse(data) }; };
export const put = (path, method, body) => get(path, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
export const until = async (f, ms = 20000) => { for (const t = Date.now(); Date.now() - t < ms; await wait(100)) if (await f()) return true; return false; };

/** Two people open one room and one of them moves. Returns their lines. */
export async function meet() {
  const { room } = (await put("/api/multi/room", "POST", {})).json(); check("a room", !!room);
  const talk = () => new Promise((done, no) => { const w = new WebSocket(`${at.replace("http", "ws")}/ws/tour/${room}?cid=abcdefgh${Math.floor(Math.random() * 1e6)}`, { headers: { Origin: at } }); w.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === "welcome") done([w, m]); }; w.onerror = no; setTimeout(() => no(new Error("no welcome")), 8000); });
  const [one] = await talk(), [two, hello] = await talk(); check("two in the room", hello.count === 2);
  const heard = new Promise((r) => { two.onmessage = (e) => { if (e.data.includes('"x":12')) r(true); }; setTimeout(() => r(false), 5000); });
  for (const [w, x] of [[two, 10], [one, 12]]) w.send(JSON.stringify({ t: "u", x, y: 5, h: 0, f: 0, v: 0, a: "walk", c: -1 }));
  check("one sees the other", await heard);
  return [one, two];
}

export async function done(...programs) {
  for (const p of programs) p?.kill();
  await wait(800); try { rmSync(spare, { recursive: true, force: true }); } catch { /* Windows still holds a file */ }
  console.log(bad ? `${bad} bad` : "all good"); process.exit(bad ? 1 : 0);
}
