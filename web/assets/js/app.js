// Shell: routing, live status, search, theme. Pages live in views/ and export
//   async function mount(root, { params, query, signal }) → optional cleanup function
// `signal` aborts when the reader leaves the page; pass it to api calls and live.on().

import { post } from "./lib/api.js";
import { h, icon } from "./lib/dom.js";
import { clock, dayName, eok, num } from "./lib/format.js";
import { live } from "./lib/live.js";
import { errorState, toast } from "./lib/ui.js";

const $ = (id) => document.getElementById(id);

// ── routing ────────────────────────────────────────────────────────────────

const ROUTES = [
  { path: /^\/$/, view: "home", title: "시장", nav: "/" },
  { path: /^\/complexes$/, view: "complexes", title: "단지", nav: "/complexes" },
  { path: /^\/complex\/(\d+)$/, view: "complex", title: "단지", nav: "/complexes" },
  { path: /^\/alerts$/, view: "alerts", title: "알림", nav: "/alerts" },
  { path: /^\/settings$/, view: "settings", title: "설정", nav: "/settings" },
];
const NAV = [["/", "시장", "home"], ["/complexes", "단지", "list"], ["/alerts", "알림", "bell"], ["/settings", "설정", "gear"]];

let current = null; // { controller, cleanup }

async function navigate() {
  const hash = location.hash || "#/";
  if (!hash.startsWith("#/")) return;
  const [pathname, query = ""] = hash.slice(1).split("?");
  const route = ROUTES.find((r) => r.path.test(pathname));
  if (!route) return location.replace("#/");

  current?.controller.abort();
  current?.cleanup?.();
  const visit = (current = { controller: new AbortController(), cleanup: null });
  const { signal } = visit.controller;

  document.title = `${route.title} · GTA임장`;
  for (const a of document.querySelectorAll("[data-nav] a")) a.toggleAttribute("aria-current", a.hash === `#${route.nav}`);
  const page = h("div", { class: "page" });
  $("main").replaceChildren(page);
  scrollTo(0, 0);

  try {
    const { mount } = await import(`./views/${route.view}.js`);
    if (signal.aborted) return;
    const cleanup = await mount(page, { params: pathname.match(route.path).slice(1), query: new URLSearchParams(query), signal });
    if (signal.aborted) cleanup?.();
    else visit.cleanup = cleanup;
  } catch (e) {
    if (signal.aborted) return;
    console.error(e);
    page.replaceChildren(h("div", { class: "card" }, errorState(e, navigate)));
  }
}

for (const nav of document.querySelectorAll("[data-nav]")) {
  nav.append(...NAV.map(([path, label, name]) =>
    h("a", { href: `#${path}` }, icon(name, 22), label, path === "/alerts" && h("span", { class: "count", hidden: true, dataset: { unread: "" } }))));
}
$("skip").addEventListener("click", () => $("main").focus());
addEventListener("hashchange", navigate);

// ── live status ────────────────────────────────────────────────────────────

function drawStatus() {
  const s = live.summary;
  const el = $("status");
  const [state, text] = !s
    ? ["", "연결 중"]
    : !live.connected ? ["bad", "연결 끊김"]
    : s.sweep?.running ? ["busy", "확인 중"]
    : s.sweep?.error ? ["bad", "확인 실패"]
    : s.checked_at ? ["ok", `${clock(s.checked_at)} 확인`]
    : ["", "확인 전"];
  el.dataset.state = state;
  if (el.textContent !== text) el.textContent = text;
  el.title = s ? [
    s.sweep?.error,
    s.updated_at && `마지막 변동 ${dayName(s.updated_at)} ${clock(s.updated_at)}`,
    s.next_check_at && `다음 확인 ${clock(s.next_check_at)}`,
  ].filter(Boolean).join("\n") : "";
  $("refresh").disabled = !live.connected || !!s?.sweep?.running || !!s?.sweep?.paused;
  $("refresh").classList.toggle("spin", !!s?.sweep?.running);
  for (const badge of document.querySelectorAll("[data-unread]")) {
    badge.hidden = !s?.unread;
    badge.textContent = s?.unread > 99 ? "99+" : s?.unread ?? "";
    badge.setAttribute("aria-label", `읽지 않은 알림 ${s?.unread ?? 0}건`);
  }
}

live.on("summary", drawStatus);
live.on("sweep", (sweep) => {
  if (sweep.mode === "manual" && !sweep.error) toast("확인을 마쳤습니다", sweep.changed ? `${num(sweep.changed)}개 평형에서 변동이 있었습니다.` : "새로운 변동은 없습니다.");
});
live.on("events", (events) => {
  if (location.hash.startsWith("#/alerts")) return; // the feed shows them itself
  if (events.length === 1) toast(events[0].title, events[0].body, `#/complex/${events[0].complex_no}`);
  else if (events.length) toast(`새 소식 ${num(events.length)}건`, events.slice(0, 2).map((e) => e.title).join(", ") + (events.length > 2 ? " 등" : ""), "#/alerts");
});

$("refresh").append(icon("refresh"));
$("refresh").addEventListener("click", async () => {
  $("refresh").disabled = true;
  try {
    await post("/api/sweep");
  } catch (e) {
    toast("확인을 시작하지 못했습니다", e.message);
    drawStatus();
  }
});

// ── theme ──────────────────────────────────────────────────────────────────

const drawTheme = () => $("theme").replaceChildren(icon(document.documentElement.dataset.theme === "dark" ? "sun" : "moon"));
$("theme").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
  drawTheme();
});
drawTheme();

// ── search ─────────────────────────────────────────────────────────────────

const dialog = $("search");
const input = $("search-input");
const list = $("search-list");
let all = [];
let hits = [];
let active = 0;

$("search-open").append(icon("search"));
$("search-open").addEventListener("click", openSearch);
addEventListener("keydown", (e) => {
  const typing = e.target.closest?.("input, textarea, select, [contenteditable]");
  if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) {
    e.preventDefault();
    openSearch();
  }
});

async function openSearch() {
  if (dialog.open) return;
  input.value = "";
  dialog.showModal();
  try {
    all = await live.complexes();
    drawHits();
  } catch (e) {
    list.replaceChildren(h("li", { class: "none" }, e.message));
  }
}

function drawHits() {
  const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  hits = all.filter((c) => words.every((w) => `${c.name} ${c.district} ${c.dong ?? ""}`.toLowerCase().includes(w))).slice(0, 30);
  active = 0;
  list.replaceChildren(...(hits.length
    ? hits.map((c, i) => h("li", { role: "option", id: `hit-${i}`, onClick: () => go(c), onPointermove: () => mark(i) },
        h("strong", {}, c.name), h("span", { class: "muted" }, [c.district, c.dong].filter(Boolean).join(" ")), h("span", { class: "num" }, eok(c.min_price))))
    : [h("li", { class: "none" }, "찾는 단지가 없습니다")]));
  list.scrollTop = 0;
  mark(0);
}

function mark(i) {
  active = i;
  [...list.children].forEach((li, n) => li.setAttribute("aria-selected", String(n === i)));
  if (hits.length) input.setAttribute("aria-activedescendant", `hit-${i}`);
  else input.removeAttribute("aria-activedescendant");
}

function go(complex) {
  dialog.close();
  location.hash = `#/complex/${complex.complex_no}`;
}

input.addEventListener("input", drawHits);
input.addEventListener("keydown", (e) => {
  if (e.isComposing || !hits.length) return; // Enter that only commits a Hangul syllable
  if (e.key === "Enter") return go(hits[active]);
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  mark((active + step + hits.length) % hits.length);
  list.children[active].scrollIntoView({ block: "nearest" });
});
dialog.addEventListener("click", (e) => e.target === dialog && dialog.close());

live.start();
navigate();
