// Tries the front with the Python server of this folder: node test/run.mjs [app.db]
import http from "node:http";
import net from "node:net";
import { join } from "node:path";
import { TAGS } from "../made/build.js";
import { at, check, done, front, get, meet, put, python, spare, until, wait } from "./tools.mjs";

const MACHINE = 8971, SERVER = 8972;
// The real server, only without asking the statistics offices for their numbers at every start
const PROGRAM = "from server import cloud, market_data, seoul_deals\nmarket_data.refresh = lambda path: None\nseoul_deals.refresh = lambda path: []\ncloud.main()";
let shop = null, server = null, ends = [], label = null, starts = 0, folder = null;

function start({ env = {}, labels }) {
  folder = join(spare, `data${++starts}`); // an empty disk every time, like the real one
  label = labels;
  server = python(PROGRAM, { ...env, PORT: String(SERVER), NAVERLAND_DATA_DIR: folder });
  server.on("exit", (code, by) => { if (process.env.LOUD) console.log(`-- the server left: ${code} ${by} [${Math.round(performance.now() / 1000)} s]`); server = null; ends.forEach((f) => f()); ends = []; });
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

try {
  shop = await front("wrangler.jsonc");
  let a = await get("/");
  check("the page", a.r.ok && /GTA임장/.test(a.data) && a.data.includes(`content="${at}/assets/og-image.jpg`), a.r.headers.get("content-security-policy")?.slice(-70));
  check("the desktop page", (await get("/desktop")).r.ok);
  a = await get(`/mobile/assets/tour/t/pieces.json.br?v=${TAGS.find((t) => /inside/.test(t)) || TAGS[0]}`);
  check("a packed piece", a.r.ok && typeof a.json() === "object" && /max-age=86400/.test(a.r.headers.get("cache-control")), a.r.headers.get("content-type"));
  a = await get("/mobile/assets/app.js?v=nobodyknows"); check("an unknown tag stays nowhere", a.r.ok && a.r.headers.get("cache-control") === "no-store", a.r.headers.get("content-type"));
  a = await get("/mobile/assets/app.js", { headers: { "If-None-Match": a.r.headers.get("etag") } }); check("not sent twice", a.r.status === 304);
  check("a file that is not there", (await get("/mobile/assets/none.js")).r.status === 404);
  check("no server for all this", starts === 0);

  a = await get("/api/health"); check("the first request starts the server", a.r.ok && starts === 1, `${a.ms} ms`);
  a = await put("/api/settings", "PUT", { alerts: { max_price: 230000 } }); check("a change", a.r.ok);
  check("it is asleep when nobody asks", await until(() => !server, 12000));
  a = await get("/api/settings"); check("the change outlives the server and its disk", a.json().alerts.max_price === 230000 && starts === 2, `${a.ms} ms`);
  check("the addresses for the front are closed", (await get("/_home/state")).r.status === 404 && (await get("/api/../_home/status")).r.status === 404);

  await until(() => !server, 12000); let was = starts; a = await get("/api/settings"); check("the watch list without a server", a.json().alerts.max_price === 230000 && starts === was && !server);
  let t = Date.now(); a = await get("/api/ingest/offers", { method: "POST", headers: { "Content-Type": "application/json", "X-Ingest-Token": "try" }, body: "{}" }); check("prices sent in", a.r.status === 422 && starts === was + 1, a.r.status); t = Date.now(); check("they keep the server only for a moment", await until(() => !server, 12000) && Date.now() - t < 3500, `${Date.now() - t} ms`);

  const list = "/api/mobile/dashboard?region=seoul&area=59";
  await until(async () => (await get("/api/status")).r.ok); await get(list); await wait(1500); a = await get(list); check("the list", a.r.ok && a.r.headers.get("x-home-version") === null, `${a.ms} ms`);
  const news = await fetch(at + "/api/stream"), reader = news.body.getReader(); check("the line for news", /event: sweep/.test(Buffer.from((await reader.read()).value)));
  check("an open page does not keep the server awake", await until(() => !server, 12000));
  was = starts; let b = await get("/api/mobile/dashboard?area=59&region=seoul"); check("the list without a server", b.r.ok && b.data.equals(a.data) && starts === was, `${b.ms} ms`);
  await reader.cancel();

  const [one, two] = await meet();
  await wait(6000); check("a talk keeps the server awake", !!server);
  one.close(); two.close(); check("and then it sleeps", await until(() => !server, 12000));
  const before = starts; a = await get("/__scheduled?cron=50+0-14+*+*+*"); check("the clock starts it", await until(() => starts > before, 5000)); check("and it goes to sleep again", await until(() => !server, 12000));
  server?.kill();
} catch (e) { check("the trial went to its end", false, e); }
machine.close(); machine.closeAllConnections?.();
await done(shop, server);
