// 가장 싼 호가를 지난 실거래 고점과 견준다. 표, 히트맵, 카드, 상세 화면이 함께 쓴다.
//   top_deal    2020년 이후 가장 비싼 실거래
//   covid_deal  코로나 시기(2020~2022년)에 가장 비싼 실거래. 그 뒤에 지은 단지에는 없다

/** 기준보다 몇 % 높은지. 낮으면 음수, 기준이 없으면 null */
export const gapFrom = (price, ref) => (ref ? (price / ref - 1) * 100 : null);

export const topGap = (l) => gapFrom(l.price, l.top_deal?.price);
export const covidGap = (l) => gapFrom(l.price, l.covid_deal?.price);

/** -9.84 → "▼9.8%" */
export function gapText(gap, digits = 1) {
  if (gap == null) return "—";
  const size = Math.abs(gap).toFixed(digits);
  return Number(size) === 0 ? "0%" : `${gap < 0 ? "▼" : "▲"}${size}%`;
}

export function median(values) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
