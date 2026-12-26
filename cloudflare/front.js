// The app's front door on Cloudflare. Pages, code and the 3D pieces come straight from Cloudflare's own store and cost
// nothing to send. Everything under /api and /ws goes on to the Python server.
import { TAGS } from "./made/build.js";
import { RAILWAY } from "./railway.js";

const DAY = 86_400_000;
const tags = new Set(TAGS);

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

/** The Python server: in its own home on Cloudflare (home.js), or still on Railway. */
function server(request, env, url) {
  if (env.HOME) return home(env).fetch(request);
  const to = new URL(url.pathname + url.search, env.SERVER || RAILWAY), headers = new Headers(request.headers);
  if (headers.get("Origin") === url.origin) headers.set("Origin", to.origin); // it lets in only pages of its own address
  return fetch(new Request(to, new Request(request, { headers, redirect: "manual" })));
}

const home = (env) => env.HOME.get(env.HOME.idFromName("home"), { locationHint: "apac-ne" });

export default {
  async fetch(request, env) {
    const url = new URL(request.url), at = url.pathname;
    if (at.startsWith("/api/") || at.startsWith("/ws/")) return server(request, env, url);
    if (at === "/") return page(env, url, "/pages/home.txt");
    if (at === "/desktop") return page(env, url, "/pages/desktop.txt");
    return file(request, env, url);
  },
  /** Once an hour by day: a start is enough, the server then asks for the deals and statistics of the day by itself. */
  async scheduled(_, env) { if (env.HOME) await home(env).wake(); },
};
