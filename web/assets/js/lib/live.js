// One live connection shared by the whole app.
//
//   live.summary                       latest GET /api/summary, or null before the first answer
//   live.on("summary", fn, signal)     summary or connection state changed
//   live.on("events", fn, signal)      new events arrived: fn([Event…])
//   live.on("sweep", fn, signal)       a check finished: fn(sweep). Reload data here
//   live.complexes()                   cached GET /api/complexes, dropped after every check

import { get } from "./api.js";

class Live extends EventTarget {
  summary = null;
  connected = false;
  #timer = 0;
  #complexes = null;

  start() {
    this.refresh();
    this.#connect();
  }

  on(type, fn, signal) {
    this.addEventListener(type, (e) => fn(e.detail), { signal });
  }

  complexes() {
    this.#complexes ??= get("/api/complexes").then((r) => r.complexes).catch((e) => {
      this.#complexes = null;
      throw e;
    });
    return this.#complexes;
  }

  async refresh() {
    try {
      this.summary = await get("/api/summary");
    } catch {
      // keep the last known summary; the connection state tells the reader it is old
    }
    this.#emit("summary", this.summary);
  }

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  #refreshSoon() {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.refresh(), 150);
  }

  #connect() {
    const source = new EventSource("/api/stream");
    source.addEventListener("open", () => {
      this.connected = true;
      this.#refreshSoon();
    });
    source.addEventListener("error", () => {
      this.connected = false;
      this.#emit("summary", this.summary);
      if (source.readyState === EventSource.CLOSED) setTimeout(() => this.#connect(), 5000);
    });
    source.addEventListener("events", (e) => {
      this.#emit("events", JSON.parse(e.data));
      this.#refreshSoon();
    });
    source.addEventListener("sweep", (e) => {
      const sweep = JSON.parse(e.data);
      if (this.summary) this.summary.sweep = sweep;
      if (!sweep.running) {
        this.#complexes = null;
        this.#emit("sweep", sweep);
        this.#refreshSoon();
      }
      this.#emit("summary", this.summary);
    });
  }
}

export const live = new Live();
