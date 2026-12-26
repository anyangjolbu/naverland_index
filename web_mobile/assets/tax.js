// 보유세 셈. 재산세(도시지역분, 지방교육세 포함)와 종합부동산세(농어촌특별세 포함)를 해마다 구한다. 화면은 tax-view.js 가 그린다.
//
// 금액은 모두 만원이다. 근거(2026-12-26에 국가법령정보센터 원문으로 확인):
//   종합부동산세법 [법률 제22153호, 2026-12-22 공포, 2027-01-01 시행] 제7조~제10조의2, 시행령 제2조의4·제4조의3·제5조
//   지방세법 [법률 제21308호] 제110조~제112조·제122조·제151조, 시행령 제109조·제109조의2·제118조
// 법에 없는 값은 셋뿐이고 화면에 그렇다고 적는다.
//   ① 종부세 공정시장가액비율은 시행령이 정한다. 2027년부터 법의 하한이 70%라 70%로, 2028년 다주택 80%는 정부안으로 셈한다.
//   ② 재산세 1주택 특례(비율 43~45%, 9억 이하 세율)는 2026년분까지다. 해마다 이어져 왔고 3년 연장안이 국회에 있어 이어진다고 본다(keep).
//   ③ 앞날의 공시가격. 지난 해들의 비율(현실화율)이 그대로라고 보고 시세를 따라 움직인다.
// 셈이 맞는지는 tests/test_tax.py 가 국토교통부와 언론이 낸 단지별 모의계산으로 확인한다.

const EOK = 10000;
export const FIRST_YEAR = 2026, LAST_YEAR = 2030;

/** 누진세. steps: [구간의 시작, 그 구간의 세율] */
function progressive(base, steps) {
  return steps.reduce((sum, [from, rate], i) => {
    const to = steps[i + 1]?.[0] ?? Infinity;
    return base > from ? sum + (Math.min(base, to) - from) * rate : sum;
  }, 0);
}

// ── 재산세 ──────────────────────────────────────────────────────────────
const LOCAL = [[0, 0.001], [6000, 0.0015], [15000, 0.0025], [30000, 0.004]];
const LOCAL_ONE_HOME = [[0, 0.0005], [6000, 0.001], [15000, 0.002], [30000, 0.0035]]; // 공시가격 9억 이하 1세대 1주택
const CITY = 0.0014, EDUCATION = 0.2, TOP_LOCAL_RATE = 0.004;

const localShare = (price, one) => (!one ? 0.6 : price <= 3 * EOK ? 0.43 : price <= 6 * EOK ? 0.44 : 0.45);

/** 재산세 과세표준. 지난해 공시가격에 올해 비율을 곱한 값보다 5%까지만 오른다(과세표준상한) */
function localBase(price, before, one) {
  const share = localShare(price, one);
  return Math.min(price * share, before * share + price * share * 0.05);
}

/** 집 하나의 재산세 본세와 도시지역분. last 는 지난해의 같은 값이고, 2024년 전에 과세된 집은 2028년까지 오르는 폭이 묶인다 */
function localTax({ price, before, one, year, old, last }) {
  const base = localBase(price, before, one);
  let main = progressive(base, one && price <= 9 * EOK ? LOCAL_ONE_HOME : LOCAL), city = base * CITY;
  if (old && last && year <= 2028) {
    const most = price <= 3 * EOK ? 1.05 : price <= 6 * EOK ? 1.1 : 1.3;
    main = Math.min(main, last.main * most);
    city = Math.min(city, last.city * most);
  }
  return { base, main, city };
}

// ── 종합부동산세 ─────────────────────────────────────────────────────────
const LIGHT_2026 = [[0, 0.005], [3 * EOK, 0.007], [6 * EOK, 0.01], [12 * EOK, 0.013], [25 * EOK, 0.015], [50 * EOK, 0.02], [94 * EOK, 0.027]];
const HEAVY_2026 = [[0, 0.005], [3 * EOK, 0.007], [6 * EOK, 0.01], [12 * EOK, 0.02], [25 * EOK, 0.03], [50 * EOK, 0.04], [94 * EOK, 0.05]];
const LIGHT_2027 = [[0, 0.005], [3 * EOK, 0.007], [6 * EOK, 0.013], [12 * EOK, 0.015], [25 * EOK, 0.02], [50 * EOK, 0.027], [94 * EOK, 0.035]];
const SAME_2028 = [[0, 0.005], [3 * EOK, 0.007], [6 * EOK, 0.013], [12 * EOK, 0.02], [25 * EOK, 0.03], [50 * EOK, 0.04], [94 * EOK, 0.05]];
const RURAL = 0.2;

const stateRates = (year, count) => (year <= 2026 ? (count >= 3 ? HEAVY_2026 : LIGHT_2026) : year === 2027 && count < 3 ? LIGHT_2027 : SAME_2028);
const stateShare = (year, count, watched) => (year <= 2026 ? 0.6 : year === 2027 || count === 1 ? 0.7 : count >= 3 || watched ? 0.8 : 0.7);

const byYears = (years, [five, ten, fifteen]) => (years >= 15 ? fifteen : years >= 10 ? ten : years >= 5 ? five : 0);

/** 1세대 1주택 세액공제율과 금액 한도. 2027년부터 보유가 아니라 거주가 기준이고, 2027년만 둘 가운데 큰 쪽이다 */
export function credit(year, { age, owned, lived }) {
  const old = age >= 70 ? 0.4 : age >= 65 ? 0.3 : age >= 60 ? 0.2 : 0;
  const stay = byYears(lived, [0.2, 0.4, 0.5]);
  const term = year <= 2026 ? byYears(owned, [0.2, 0.4, 0.5]) : year === 2027 ? Math.max(stay, byYears(owned, [0.1, 0.2, 0.25])) : stay;
  return { rate: Math.min(0.8, old + term), most: year <= 2026 ? Infinity : year === 2027 ? 800 : 600 };
}

/** 납세의무가 생기는 금액과 빼 주는 금액. mode: one(1세대 1주택) | half(부부가 반씩, 한 사람 몫) | many */
function allowance(year, mode, living, total) {
  if (mode === "one") return year <= 2026 ? [12 * EOK, 12 * EOK] : [14 * EOK, (living ? 14 : 12) * EOK];
  if (mode === "half") return [9 * EOK, (year <= 2026 || living ? 9 : 6) * EOK];
  return [9 * EOK, year <= 2026 ? 9 * EOK : 4 * EOK + (total ? 5 * EOK * (living / total) : 0)];
}

/**
 * 한 사람의 종합부동산세 본세(농특세 전). 세부담상한은 뺀 값이다.
 *   total 공시가격 합, main 낸 재산세 본세, standard 표준세율로 셈한 재산세
 */
function stateTax({ year, mode, total, count, watched, living, main, standard, one, person }) {
  const [over, minus] = allowance(year, mode, living, total);
  const none = { gross: 0, twice: 0, cut: 0, tax: 0, minus, share: stateShare(year, count, watched), base: 0 };
  if (total <= over) return none;
  const share = none.share, base = Math.max(0, total - minus) * share;
  const gross = progressive(base, stateRates(year, count));
  // 같은 값에 매긴 재산세는 빼 준다
  const twice = Math.min(gross, main * Math.min(1, (base * (one ? 0.45 : 0.6) * TOP_LOCAL_RATE) / standard));
  const { rate, most } = mode === "one" ? credit(year, person) : { rate: 0, most: 0 };
  const cut = Math.min((gross - twice) * rate, most);
  return { ...none, base, gross, twice, cut, rate, tax: gross - twice - cut };
}

/** 한 해의 종합부동산세. 재산세와 더해 지난해의 150%를 넘는 만큼은 내지 않는다 */
function stateTaxCapped(now, before) {
  const s = stateTax(now), last = stateTax(before), most = (before.main + last.tax) * 1.5;
  const tax = Math.max(0, Math.min(s.tax, most - now.main));
  return { ...s, tax, held: s.tax - tax };
}

// ── 한 경우의 여러 해 ────────────────────────────────────────────────────
/**
 * who: { live: "here" | "other" | "rent", joint, age, owned, lived, others: [공시가격] }  나이와 햇수는 2026년 6월 1일 기준
 *   live 는 사는 곳. here 이 집, other 다른 내 집(others 의 첫 집), rent 남의 집
 * home: { prices: { 2025: .., 2026: .., ... }, old(2024년 전에 과세된 집인지), watched(조정대상지역인지) }
 * 다른 집의 공시가격은 이 집과 같은 비율로 움직인다고 본다.
 */
export function plan(who, home, { keep = true, last = LAST_YEAR } = {}) {
  const others = who.others || [], count = 1 + others.length, one = count === 1;
  const priceOf = (year) => [home.prices[year], ...others.map((p) => (p * home.prices[year]) / home.prices[2026])];
  const personIn = (year) => {
    const on = year - 2026, lives = who.live === "here";
    return { age: who.age + on, owned: Math.max(0, who.owned + on), lived: Math.max(0, who.lived + (lives ? on : 0)) };
  };
  const special = (year) => one && (keep || year <= 2026);
  const livingIn = (year) => (one ? who.live === "here" : who.live === "here" ? priceOf(year)[0] : who.live === "other" ? priceOf(year)[1] : 0);

  /** 그해의 법과 값으로 종부세를 셈할 재료. 지난해 몫(상한의 기준)은 과세표준상한을 쓰지 않는다 */
  const facts = (year, locals, half) => {
    const all = priceOf(year), share = half ? 0.5 : 1, main = locals.reduce((a, l) => a + l.main, 0) * share;
    const standard = progressive(locals.reduce((a, l) => a + l.base, 0), LOCAL) * share;
    return { year, count, main, standard, watched: home.watched, total: all.reduce((a, b) => a + b, 0) * share, living: livingIn(year), one: special(year), person: personIn(year) };
  };
  const plain = (year) => priceOf(year).map((price) => localTax({ price, before: price, one: special(year), year })); // 상한 없이

  let before = plain(2025);
  const years = [];
  for (let year = FIRST_YEAR; year <= last; year++) {
    const now = priceOf(year), past = priceOf(year - 1);
    const locals = now.map((price, i) => localTax({ price, before: past[i], one: special(year), year, old: i > 0 || home.old, last: before[i] }));
    before = locals;
    const owe = (mode) => stateTaxCapped({ ...facts(year, locals, mode === "half"), mode }, { ...facts(year - 1, plain(year - 1), mode === "half"), mode });
    let state = owe(one ? "one" : "many"), times = 1;
    if (one && who.joint) { // 부부 공동명의는 각자 내는 것과 한 사람 이름으로 내는 것 가운데 적은 쪽
      const half = owe("half");
      if (half.tax * 2 <= state.tax) [state, times] = [half, 2];
    }
    const main = locals.reduce((a, l) => a + l.main, 0), city = locals.reduce((a, l) => a + l.city, 0);
    const local = main * (1 + EDUCATION) + city, high = state.tax * times * (1 + RURAL);
    years.push({
      year, price: now[0], sum: now.reduce((a, b) => a + b, 0), local, high, total: local + high,
      parts: { main, city, education: main * EDUCATION, state: state.tax * times, rural: state.tax * times * RURAL },
      state: { ...state, times }, count,
    });
  }
  return years;
}

// ── 공시가격 ─────────────────────────────────────────────────────────────
/**
 * 해마다의 공시가격. known: { 2025, 2026 } 만원(없는 해는 비운다), worth: { 2025, 2026, 2027 } 그해 1월 1일 무렵의 시세,
 * grow: 2028년부터 한 해에 오르는 비율(%). 지난 값이 없으면 시세의 비율로 거슬러 셈한다.
 */
export function pricePath({ known, worth, grow, last = LAST_YEAR }) {
  const ratio = (a, b) => (worth[a] && worth[b] ? worth[a] / worth[b] : 1), out = {};
  out[2026] = known[2026];
  out[2025] = known[2025] || out[2026] * ratio(2025, 2026);
  out[2027] = known[2027] || out[2026] * ratio(2027, 2026);
  for (let year = 2028; year <= last; year++) out[year] = known[year] || out[year - 1] * (1 + grow / 100);
  return out;
}

/** 공시가격이 아직 없는 새 단지의 어림. 2026년 공시가격이 시세(리치고)의 몇 배였는지를 541곳에서 재면 비쌀수록 높다. 스무 곳에 한 곳은 11% 넘게 어긋난다 */
export const guessPrice = (worth) => Math.round((worth * (worth < 20 * EOK ? 0.62 : worth < 40 * EOK ? 0.66 : 0.68)) / 100) * 100;
