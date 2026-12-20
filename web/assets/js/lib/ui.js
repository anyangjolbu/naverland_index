// Small shared pieces of interface.

import { h, icon } from "./dom.js";
import { dayName, clock, pct, when } from "./format.js";

/** Coloured change with an arrow, so direction never depends on colour alone. */
export function delta(value, format = pct) {
  if (value == null) return h("span", { class: "delta" }, "–");
  const text = format(value);
  // judge by what is printed: "+0.00%" is no change
  const flat = !/[1-9]/.test(text);
  if (flat) return h("span", { class: "delta" }, "변동 없음");
  const up = value > 0;
  return h("span", { class: ["delta", up ? "up" : "down"] }, h("i", { "aria-hidden": "true" }, up ? "▲" : "▼"), text);
}

/** Segmented control. options: [{ value, label }] */
export function seg({ label, options, value, onChange }) {
  const buttons = options.map((o) =>
    h("button", {
      type: "button",
      "aria-pressed": String(o.value === value),
      onClick: (e) => {
        if (e.currentTarget.getAttribute("aria-pressed") === "true") return;
        for (const b of buttons) b.setAttribute("aria-pressed", String(b === e.currentTarget));
        onChange(o.value);
      },
    }, o.label));
  return h("div", { class: "seg", role: "group", "aria-label": label }, buttons);
}

export const skeleton = (height, width = "100%") =>
  h("div", { class: "skeleton", style: { height: `${height}px`, width }, "aria-hidden": "true" });

export const emptyState = (title, text) => h("div", { class: "state" }, h("strong", {}, title), text && h("p", {}, text));

export const errorState = (error, retry) =>
  h("div", { class: "state", role: "alert" },
    h("strong", {}, "불러오지 못했습니다"),
    h("p", {}, error?.message ?? "알 수 없는 오류"),
    retry && h("button", { class: "btn", type: "button", onClick: retry }, "다시 시도"));

const EVENT_ICON = { new_listing: "plus", new_low: "down", new_deal: "deal" };
const EVENT_NAME = { new_listing: "신규 매물", new_low: "최저가 하락", new_deal: "실거래" };

/** One row of the event feed, linking to its complex. */
export function eventItem(event) {
  return h("a", { class: "event", href: `#/complex/${event.complex_no}` },
    h("span", { class: ["event-icon", event.kind === "new_low" && "down"], title: EVENT_NAME[event.kind] }, icon(EVENT_ICON[event.kind], 18)),
    h("span", {},
      h("span", { class: "event-title" }, event.title, !event.read && h("i", { class: "dot", title: "읽지 않음" })),
      h("br"),
      h("span", { class: "event-body" }, event.body)),
    h("time", { datetime: event.created_at, title: `${dayName(event.created_at)} ${clock(event.created_at)}` }, when(event.created_at)));
}

export function toast(title, body, href) {
  const el = h(href ? "a" : "div", { class: "toast", href }, h("strong", {}, title), body);
  const list = document.getElementById("toasts");
  list.append(el);
  while (list.children.length > 3) list.firstChild.remove();
  setTimeout(() => el.remove(), 7000);
  el.addEventListener("click", () => el.remove());
}
