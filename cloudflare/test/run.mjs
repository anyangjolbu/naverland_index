// Tries the front with the Python server of this folder: node test/run.mjs [app.db]
import http from "node:http";
import net from "node:net";
import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), REPO = join(HERE, "../.."), MACHINE = 8971, SERVER = 8972, FRONT = 8973;
const spare = mkdtempSync(join(tmpdir(), "imjang-")), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let server = null, ends = [], label = null, starts = 0, folder = null;

function start({ env = {}, labels }) {
  folder = join(spare, `data${++starts}`); // an empty disk every time, like the real one
  label = labels;
  server = spawn("python", ["-m", "server.cloud"], { cwd: REPO, env: { ...process.env, ...env, PORT: String(SERVER), NAVERLAND_DATA_DIR: folder }, stdio: ["ignore", "ignore", process.env.LOUD ? "inherit" : "ignore"] });
  server.on("exit", () => { server = null; ends.forEach((f) => f()); ends = []; });
}
const machine = http.createServer(async (q, s) => {
  let body = ""; const m = /^\/_machine\/(\w+)/.exec(q.url)?.[1];
  if (m) {
    for await (const c of q) body += c;
    if (m === "start") start(JSON.parse(body));
    if (m === "term" || m === "kill") server?.kill();
    if (m === "end" && server) await new Promise((r) => ends.push(r));
    return s.end(JSON.stringify(server ? { image: "local", labels: label } : null));
  }
  const { "x-host": host, ...headers } = q.headers;
  const to = http.request({ port: SERVER, host: "127.0.0.1", method: q.method, path: q.url, headers: { ...headers, host } }, (r) => { s.writeHead(r.statusCode, r.headers); r.pipe(s); });
  to.on("error", () => s.destroy()); s.on("close", () => to.destroy()); q.pipe(to);
}).on("upgrade", (q, a) => {
  const { "x-host": host, ...headers } = q.headers, b = net.connect(SERVER, "127.0.0.1", () => {
    b.write(`${q.method} ${q.url} HTTP/1.1\r\n` + Object.entries({ ...headers, host }).map(([k, v]) => `${k}: ${v}\r\n`).join("") + "\r\n"); a.pipe(b); b.pipe(a);
  });
  for (const x of [a, b]) x.on("error", () => { a.destroy(); b.destroy(); });
}).listen(MACHINE, "127.0.0.1");

const wrangler = spawn(process.execPath, [join(HERE, "../node_modules/wrangler/bin/wrangler.js"), "dev", "-c", join(HERE, "wrangler.jsonc"), "--port", String(FRONT), "--persist-to", join(spare, "store"), "--test-scheduled", "--show-interactive-dev-session=false"], { env: { ...process.env, CI: "1", WRANGLER_SEND_METRICS: "false" }, stdio: ["ignore", process.env.LOUD ? "inherit" : "ignore", process.env.LOUD ? "inherit" : "ignore"] });
const at = `http://127.0.0.1:${FRONT}`;
let bad = 0;
const check = (what, ok, more = "") => { if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", what, more); };
const get = async (path, init) => { const t = performance.now(), r = await fetch(at + path, init), data = Buffer.from(await r.arrayBuffer()); return { r, data, ms: Math.round(performance.now() - t), json: () => JSON.parse(data) }; };
const put = (path, method, body) => get(path, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
const until = async (f, ms = 20000) => { for (const t = Date.now(); Date.now() - t < ms; await wait(100)) if (await f()) return true; return false; };

try {
  if (!await until(() => fetch(at + "/assets/icon.svg").then((r) => r.ok, () => false), 60000)) throw new Error("the front did not start");
  let a = await get("/");
  check("the page", a.r.ok && /GTA임장/.test(a.data) && a.data.includes(`content="${at}/assets/og-image.jpg`), a.r.headers.get("content-security-policy")?.slice(-70));
  check("the desktop page", (await get("/desktop")).r.ok);
  a = await get("/mobile/assets/tour/t/pieces.json.br?v=20261226inside10");
  check("a packed piece", a.r.ok && typeof a.json() === "object" && /max-age=86400/.test(a.r.headers.get("cache-control")), a.r.headers.get("content-type"));
  a = await get("/mobile/assets/app.js?v=nobodyknows"); check("an unknown tag stays nowhere", a.r.ok && a.r.headers.get("cache-control") === "no-store", a.r.headers.get("content-type"));
  a = await get("/mobile/assets/app.js", { headers: { "If-None-Match": a.r.headers.get("etag") } }); check("not sent twice", a.r.status === 304);
  check("a file that is not there", (await get("/mobile/assets/none.js")).r.status === 404);
  check("no server for all this", starts === 0);

  a = await get("/api/health"); check("the first request starts the server", a.r.ok && starts === 1, `${a.ms} ms`);
  a = await put("/api/settings", "PUT", { alerts: { max_price: 230000 } }); check("a change", a.r.ok);
  check("it is asleep when nobody asks", await until(() => !server, 40000));
  a = await get("/api/settings"); check("the change outlives the server and its disk", a.json().alerts.max_price === 230000 && starts === 2, `${a.ms} ms`);
  check("the addresses for the front are closed", (await get("/_home/state")).r.status === 404 && (await get("/api/../_home/status")).r.status === 404);

  const list = "/api/mobile/dashboard?region=seoul&area=59";
  await until(async () => (await get("/api/status")).r.ok); await get(list); await wait(1500); a = await get(list); check("the list", a.r.ok && a.r.headers.get("x-home-version") === null, `${a.ms} ms`);
  const news = await fetch(at + "/api/stream"), reader = news.body.getReader(); check("the line for news", /event: sweep/.test(Buffer.from((await reader.read()).value)));
  check("an open page does not keep the server awake", await until(() => !server, 40000));
  const was = starts; let b = await get("/api/mobile/dashboard?area=59&region=seoul"); check("the list without a server", b.r.ok && b.data.equals(a.data) && starts === was, `${b.ms} ms`);
  await reader.cancel();

  a = await put("/api/multi/room", "POST", {}); const { room } = a.json(); check("a room", a.r.ok && !!room);
  const talk = () => new Promise((done, no) => { const w = new WebSocket(`${at.replace("http", "ws")}/ws/tour/${room}?cid=abcdefgh${Math.floor(Math.random() * 1e6)}`); w.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === "welcome") done([w, m]); }; w.onerror = no; setTimeout(() => no(new Error("no welcome")), 8000); });
  const [one] = await talk(), [two, hello] = await talk(); check("two in the room", hello.count === 2);
  const heard = new Promise((r) => { two.onmessage = (e) => { if (e.data.includes('"x":12')) r(true); }; setTimeout(() => r(false), 5000); });
  for (const [w, x] of [[two, 10], [one, 12]]) w.send(JSON.stringify({ t: "u", x, y: 5, h: 0, f: 0, v: 0, a: "walk", c: -1 }));
  check("one sees the other", await heard);
  await wait(6000); check("a talk keeps the server awake", !!server);
  one.close(); two.close(); check("and then it sleeps", await until(() => !server, 40000));
  const before = starts; a = await get("/__scheduled?cron=50+0-14+*+*+*"); check("the clock starts it", await until(() => starts > before, 5000)); check("and it goes to sleep again", await until(() => !server, 60000));
  server?.kill();
} catch (e) { bad++; console.log("BAD ", e); }
wrangler.kill(); server?.kill(); machine.close(); machine.closeAllConnections?.();
await wait(800); try { rmSync(spare, { recursive: true, force: true }); } catch { /* Windows still holds a file */ }
console.log(bad ? `${bad} bad` : "all good"); process.exit(bad ? 1 : 0);
