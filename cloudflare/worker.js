// The app's front door on Cloudflare. Pages, code and the 3D pieces come straight from Cloudflare's own store and cost
// nothing to send. Everything under /api and /ws goes to the Python server (server/cloud.py) in a container, which only
// runs while it is needed: Home starts it, hands it the data, takes changed data back and stops it when nobody is left.
import { DurableObject } from "cloudflare:workers";
import { CODE, TAGS } from "./made/build.js";

const RAILWAY = "https://naverlandindex-production.up.railway.app"; // until the move is done
const PORT = 8080;
const SIZE = { vcpu: 1, memoryMib: 512, diskMb: 2000 };
export const TIMES = {
  look: 10_000, // how often a running server is asked for news
  idle: 5 * 60_000, // nobody asked anything for so long: stop it
  least: 30_000, // a server started for the daily work runs at least so long
};
const PART = 1 << 20; // the data lies in pieces of 1 MB
const DAY = 86_400_000;
const LARGEST = 4 << 20; // an answer above this is not kept
const LIVE = /^\/api\/(stream|health|status|tour\/|move\/|multi\/)/; // answers that are never kept
const BRIEF = "/api/ingest/"; // asking prices sent in by a program every few minutes: nobody waits for more afterwards

const tags = new Set(TAGS), bytes = new TextEncoder();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const say = (detail, status) => Response.json({ detail }, { status });

// ── the front ────────────────────────────────────────────────────────────

/** The same rules as in server/main.py. Older iOS WebViews do not count wss: as 'self'. */
const rules = (host) => ({
  "Content-Security-Policy": `default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' ws://${host} wss://${host}; frame-ancestors 'none'`,
  "X-Content-Type-Options": "nosniff",
});

async function page(env, url, file) {
  const r = await env.ASSETS.fetch(new URL(file, url));
  if (!r.ok) return r;
  const html = (await r.text()).replaceAll(RAILWAY, url.origin); // the picture of a shared link needs a full address
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", ...rules(url.host) } });
}

async function file(request, env, url) {
  const r = await env.ASSETS.fetch(request);
  if (r.status !== 200 && r.status !== 304) return r;
  const headers = new Headers(r.headers), v = url.searchParams.get("v");
  for (const [k, value] of Object.entries(rules(url.host))) headers.set(k, value);
  // A tag this version does not know belongs to a page of another version: its answer must not stay on the phone
  headers.set("Cache-Control", !v ? "no-cache" : tags.has(v) ? `public, max-age=${DAY / 1000}` : "no-store");
  if (r.status === 304 || !url.pathname.endsWith(".br")) return new Response(r.body, { status: r.status, headers });
  headers.set("Content-Encoding", "br"); // packed when it was made, the browser unpacks it
  headers.set("Content-Type", url.pathname.endsWith(".json.br") ? "application/json" : "application/octet-stream");
  return new Response(r.body, { headers, encodeBody: "manual" });
}

const home = (env) => env.HOME.get(env.HOME.idFromName("home"), { locationHint: "apac-ne" });

export default {
  async fetch(request, env) {
    const url = new URL(request.url), at = url.pathname;
    if (at.startsWith("/api/") || at.startsWith("/ws/")) return home(env).fetch(request);
    if (at === "/") return page(env, url, "/index.html");
    if (at === "/desktop") return page(env, url, "/desktop.html");
    return file(request, env, url);
  },
  /** Once an hour by day: a start is enough, the server then asks for the deals and statistics of the day by itself. */
  async scheduled(_, env) { await home(env).wake(); },
};

// ── the home of the server and its data ──────────────────────────────────

export class Home extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS state (part INTEGER PRIMARY KEY, data BLOB NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS answer (url TEXT PRIMARY KEY, stamp TEXT NOT NULL, type TEXT, data BLOB NOT NULL, used INTEGER NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS note (name TEXT PRIMARY KEY, value)");
    this.sure = false; // the server runs and has its data
    this.asked = 0; // requests on their way
    this.pages = new Set(); // open pages that listen for news
  }

  get machine() { return this.ctx.container; }

  note(name, value) {
    if (value === undefined) return this.sql.exec("SELECT value FROM note WHERE name = ?", name).toArray()[0]?.value;
    this.sql.exec("INSERT INTO note (name, value) VALUES (?1, ?2) ON CONFLICT (name) DO UPDATE SET value = ?2", name, value);
    return value;
  }

  // ── requests ───────────────────────────────────────────────────────────

  async fetch(request) {
    const url = new URL(request.url), at = url.pathname;
    if (at === "/api/stream") return this.listen();
    if (at === "/api/move" && request.method === "POST") return this.move(request.headers.get("X-Move-Key") || "");
    const socket = request.headers.get("Upgrade")?.toLowerCase() === "websocket";
    const key = request.method === "GET" && !socket && !LIVE.test(at) ? this.key(url) : null;
    if (key && !this.sure) { const known = this.known(key); if (known) return known; }
    this.asked++;
    try {
      if (!at.startsWith(BRIEF)) this.used(url.host);
      await this.ready().catch((e) => { console.error("once more", e); return this.ready(); });
      const r = await this.pass(request, url);
      if (socket) return r;
      if (request.method !== "GET" && request.method !== "HEAD" && r.status < 400) this.ctx.waitUntil(this.save().catch((e) => console.error("the data could not be kept", e)));
      return await this.keep(key, r);
    } catch (e) {
      console.error(request.method, at, e);
      return say("서버를 깨우지 못했습니다. 잠시 뒤에 다시 해 주세요", 503);
    } finally {
      this.asked--;
      if (!at.startsWith(BRIEF)) this.used(); // it may have waited long for the start
    }
  }

  async pass(request, url) {
    const to = new URL(url.pathname + url.search, `http://${url.host}`); // the server compares Host and Origin
    try { return await this.machine.getTcpPort(PORT).fetch(new Request(to, request.clone())); } catch (e) {
      this.sure = false; // it stopped by itself, for example because Cloudflare restarted the computer under it
      if (request.method !== "GET") throw e;
      await this.ready();
      return await this.machine.getTcpPort(PORT).fetch(new Request(to, request));
    }
  }

  ask(path, init) { return this.machine.getTcpPort(PORT).fetch(`http://home${path}`, init); }

  used(host) {
    const now = Date.now();
    if (host && host !== this.host) this.host = this.note("host", host);
    if (now - (this.last || 0) < TIMES.idle / 15) return; // not a write for every request
    this.last = this.note("used", now);
  }

  // ── answers kept for the time when the server sleeps ───────────────────

  key(url) { return url.pathname + "?" + [...url.searchParams].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).sort().join("&"); }

  /** An answer holds for one state of the data, one version of the server and one day in Seoul. */
  stamp() { return `${this.note("edition") || 0}|${CODE}|${new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10)}`; }

  known(key) {
    const row = this.sql.exec("SELECT type, data, used FROM answer WHERE url = ? AND stamp = ?", key, this.stamp()).toArray()[0];
    if (!row) return null;
    if (Date.now() - row.used > 3_600_000) this.sql.exec("UPDATE answer SET used = ? WHERE url = ?", Date.now(), key);
    return new Response(row.data, { headers: { "Content-Type": row.type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  }

  async keep(key, r, used = Date.now()) {
    const headers = new Headers(r.headers), version = headers.get("x-home-version");
    headers.delete("x-home-version");
    const type = headers.get("Content-Type") || "";
    if (!key || r.status !== 200 || !type.startsWith("application/json")) return new Response(r.body, { status: r.status, headers });
    if (!version || version !== this.note("kept")) { // made from data that is just changing: only remember the question, warm() asks it again
      this.sql.exec("INSERT INTO answer (url, stamp, type, data, used) VALUES (?1, '', '', x'', ?2) ON CONFLICT (url) DO UPDATE SET stamp = '', data = x'', used = ?2", key, used);
      return new Response(r.body, { headers });
    }
    const stamp = this.stamp(), data = await r.arrayBuffer();
    if (data.byteLength <= LARGEST && version === this.note("kept")) this.sql.exec("INSERT INTO answer (url, stamp, type, data, used) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (url) DO UPDATE SET stamp = ?2, type = ?3, data = ?4, used = ?5", key, stamp, type, data, used);
    return new Response(data, { headers });
  }

  /** Before the server goes to sleep: ask it once more for what was looked at lately and is out of date by now. */
  async warm() {
    this.sql.exec("DELETE FROM answer WHERE used < ?", Date.now() - 14 * DAY);
    for (const { url, used } of this.sql.exec("SELECT url, used FROM answer WHERE stamp <> ? AND used > ? ORDER BY used DESC LIMIT 16", this.stamp(), Date.now() - 4 * DAY).toArray()) {
      const to = new URL(url, `http://${this.note("host") || "localhost"}`);
      const r = await this.machine.getTcpPort(PORT).fetch(to);
      await (await this.keep(url, r, used)).body?.cancel();
    }
  }

  // ── starting and stopping ──────────────────────────────────────────────

  ready() {
    if (this.sure && this.machine.running) return Promise.resolve();
    this.sure = false;
    return this.starting ??= this.start().finally(() => { this.starting = null; });
  }

  async start() {
    if (this.closing) await this.closing;
    const m = this.machine;
    if (m.running && !this.end) { // a new version of this file took over a running server
      const now = await m.inspect();
      if (now?.labels?.code && now.labels.code !== CODE) await this.stop().catch((e) => { console.error("the old server did not answer", e); return m.destroy(); });
    }
    if (!m.running) {
      const t = Date.now(), env = { PORT: String(PORT), TZ: "Asia/Seoul", MALLOC_ARENA_MAX: "2", PYTHONUNBUFFERED: "1" };
      for (const name of ["NAVERLAND_INGEST_TOKEN", "NAVERLAND_RICHGO_PERMIT", "NAVERLAND_COLLECT"]) if (this.env[name]) env[name] = this.env[name];
      m.start({ image: m.images?.app, instance: SIZE, enableInternet: true, env, labels: { code: CODE } });
      this.end = m.monitor().catch((e) => console.error("the server ended", e)).finally(() => { this.sure = false; this.end = null; });
      this.note("started", t);
    }
    await m.setInactivityTimeout(3 * TIMES.idle); // only if this object itself should be lost; it stops the server by itself
    const now = await this.status(60_000);
    if (!now.ready) {
      const r = await this.ask("/_home/state", { method: "PUT", body: this.state() });
      if (!r.ok) { const why = await r.text(); await m.destroy(); throw new Error(`the data was not accepted: ${why}`); }
      this.note("kept", (await r.json()).version);
    }
    this.sure = true;
    console.log(`the server is ready after ${Date.now() - this.note("started")} ms`);
    await this.ctx.storage.setAlarm(Date.now() + TIMES.look);
    this.wire();
  }

  async status(patience = 5000) {
    for (const until = Date.now() + patience; ;) {
      try {
        const r = await this.ask("/_home/status", { signal: AbortSignal.timeout(5000) });
        if (r.ok) return await r.json();
      } catch (e) { if (Date.now() > until || !this.machine.running) throw e; }
      await wait(150);
    }
  }

  state() {
    const parts = this.sql.exec("SELECT data FROM state ORDER BY part").toArray().map((r) => new Uint8Array(r.data));
    const whole = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) { whole.set(p, at); at += p.length; }
    return whole;
  }

  put(data, version) {
    this.ctx.storage.transactionSync(() => {
      this.sql.exec("DELETE FROM state");
      for (let i = 0; i * PART < data.length; i++) this.sql.exec("INSERT INTO state (part, data) VALUES (?, ?)", i, data.slice(i * PART, (i + 1) * PART));
      this.note("kept", version);
      this.note("edition", (this.note("edition") || 0) + 1);
      this.note("size", data.length);
      this.note("at", new Date().toISOString());
    });
  }

  /** Take the data back if it has changed. Asked for again meanwhile, it looks once more. */
  save() {
    this.again = true;
    return this.saving ??= (async () => {
      while (this.again) {
        this.again = false;
        if ((await this.status()).version === this.note("kept")) continue;
        const r = await this.ask("/_home/state");
        if (!r.ok) throw new Error(`the data was not given: ${r.status}`);
        this.put(new Uint8Array(await r.arrayBuffer()), r.headers.get("x-home-version"));
      }
    })().finally(() => { this.saving = null; });
  }

  stop() {
    this.sure = false;
    return this.closing ??= (async () => {
      const m = this.machine;
      await this.save();
      const end = this.end || m.monitor().catch(() => {});
      m.signal(15);
      await Promise.race([end, wait(8000)]);
      if (m.running) await m.destroy();
      this.end = null;
    })().finally(() => { this.closing = null; });
  }

  async wake() {
    await this.ready();
  }

  /** Looks after the running server every few seconds. */
  async alarm() {
    if (!this.machine.running) return;
    let next = TIMES.look;
    try {
      await this.ready();
      const now = await this.status(), t = Date.now();
      if (now.version !== this.note("kept")) await this.save();
      if (now.busy || now.sockets) this.used();
      else if (!this.asked && t - (this.note("used") || 0) > TIMES.idle && t - (this.note("started") || 0) > TIMES.least) {
        await this.warm();
        if (!this.asked && t - (this.note("used") || 0) > TIMES.idle) { await this.stop(); return; }
      }
    } catch (e) { console.error("looking after the server", e); this.sure = false; next = 3 * TIMES.look; }
    if (this.machine.running) await this.ctx.storage.setAlarm(Date.now() + next);
  }

  // ── news for open pages, which must not keep the server awake ──────────

  listen() {
    let page;
    const body = new ReadableStream({
      start: (c) => { page = c; this.pages.add(c); c.enqueue(bytes.encode("event: sweep\ndata: {}\n\n")); },
      cancel: () => { this.pages.delete(page); if (!this.pages.size) { clearInterval(this.beat); this.beat = null; } },
    });
    this.beat ??= setInterval(() => this.tell(": ping\n\n"), 20_000);
    if (this.sure) this.wire();
    return new Response(body, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" } });
  }

  tell(text) {
    const data = bytes.encode(text);
    for (const p of this.pages) try { p.enqueue(data); } catch { this.pages.delete(p); }
  }

  /** One line to the server for all pages. */
  async wire() {
    if (this.line || !this.pages.size) return;
    this.line = true;
    try {
      const r = await this.machine.getTcpPort(PORT).fetch(`http://${this.note("host") || "localhost"}/api/stream`);
      const read = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = "", first = true;
      for (;;) {
        const { value, done } = await read.read();
        if (done) break;
        text += value;
        for (let i; (i = text.indexOf("\n\n")) >= 0; text = text.slice(i + 2)) {
          const news = text.slice(0, i);
          if (news.startsWith("event:") && !first) this.tell(news + "\n\n");
          if (news.startsWith("event:")) first = false; // the first one only says that the line stands
        }
      }
    } catch { /* the server went to sleep */ } finally { this.line = false; }
  }

  // ── moving in ──────────────────────────────────────────────────────────

  /** Fetch the data from Railway and start over with it. The key is the one of server/move.py, which Railway checks. */
  async move(key) {
    const r = await fetch(`${RAILWAY}/api/move/state`, { headers: { "X-Move-Key": key } });
    if (!r.ok) return say("Not Found", 404);
    const data = new Uint8Array(await r.arrayBuffer());
    if (data[0] !== 0x1f || data[1] !== 0x8b) return say("자료가 아닙니다", 502);
    if (this.starting) await this.starting.catch(() => {});
    if (this.machine.running) { this.sure = false; await this.stop(); }
    this.put(data, "");
    await this.ready();
    return Response.json({ bytes: data.length, edition: this.note("edition") });
  }
}
