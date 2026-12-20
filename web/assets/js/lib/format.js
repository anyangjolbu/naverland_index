// Numbers and times as the reader sees them. Prices come in as integers in 만원.

const comma = new Intl.NumberFormat("ko-KR");
const MINUS = "\u2212";
const NONE = "–";

export const num = (n) => (n == null ? NONE : comma.format(n));

/** 235000 → "23억 5,000만", 230000 → "23억", 9800 → "9,800만" */
export function won(v) {
  if (v == null) return NONE;
  const abs = Math.abs(Math.round(v));
  const eok = Math.floor(abs / 10000);
  const man = abs % 10000;
  const text = [eok && `${comma.format(eok)}억`, (man || !eok) && `${comma.format(man)}만`].filter(Boolean).join(" ");
  return (v < 0 ? MINUS : "") + text;
}

/** 235000 → "23.5억": short, for tight spaces */
export const eok = (v) => (v == null ? NONE : `${comma.format(Math.round(v / 100) / 100)}억`);

/** 235000 → "23.50": fixed decimals for aligned columns whose header names the unit */
export const eokFixed = (v, digits = 2) => (v == null ? NONE : (v / 10000).toFixed(digits));

export const signed = (v, format = num) => (v == null ? NONE : v > 0 ? `+${format(v)}` : v < 0 ? `${MINUS}${format(-v)}` : format(0));
export const pct = (v, digits = 2) => signed(v == null ? null : Number(v.toFixed(digits)), (x) => `${x.toFixed(digits)}%`);

// Stored times are KST; show them in KST whatever the PC's time zone is.
const part = (options) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", ...options });
const CLOCK = part({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const DAY = part({ month: "long", day: "numeric" });
const DAY_KEY = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" });

export const clock = (iso) => (iso ? CLOCK.format(new Date(iso)) : NONE);
export const dayKey = (iso) => DAY_KEY.format(iso ? new Date(iso) : new Date());
export const day = (iso) => (iso ? DAY.format(new Date(iso)) : NONE);

/** "오늘", "어제" or "12월 18일" */
export function dayName(iso) {
  const key = dayKey(iso);
  if (key === dayKey()) return "오늘";
  if (key === dayKey(Date.now() - 86_400_000)) return "어제";
  return day(iso);
}

/** Feed timestamp: time today, date otherwise */
export const when = (iso) => (!iso ? NONE : dayKey(iso) === dayKey() ? clock(iso) : day(iso));

/** "2026-12-08" → "26.12.08", "2026-12" → "26.12" */
export const shortDate = (d) => (d ? d.slice(2).replaceAll("-", ".") : NONE);
