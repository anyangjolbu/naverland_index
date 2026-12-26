// The real front and the real Home, but the container is a Python process of this PC, held by run.mjs.
import front from "../front.js";
import { Home as Real, TIMES } from "../home.js";

Object.assign(TIMES, { look: 500, idle: 4000, least: 1500 });

class Local {
  constructor(at) { this.at = at; this.running = false; this.images = { app: "local" }; }
  tell(what, body) { return fetch(`${this.at}/_machine/${what}`, { method: "POST", body: JSON.stringify(body || {}) }); }
  start(options) { this.running = true; this.turn = (this.turn || 0) + 1; this.up = this.tell("start", options); }
  async monitor() { const { turn } = this; await this.up; await this.tell("end"); if (turn === this.turn) this.running = false; }
  async inspect() { return (await this.tell("inspect")).json(); }
  async setInactivityTimeout() {}
  signal() { this.tell("term"); }
  async destroy() { await this.tell("kill"); this.running = false; }
  getTcpPort() {
    return { fetch: async (to, init) => {
      await this.up;
      const r = new Request(to, init), url = new URL(r.url), headers = new Headers(r.headers);
      headers.set("X-Host", url.host);
      return fetch(new Request(this.at + url.pathname + url.search, new Request(r, { headers })));
    } };
  }
}

export class Home extends Real {
  get machine() { return this.local ||= new Local(this.env.MACHINE); }
}
export default front;
