// 지수 탭에 나오는 지표의 이름과 말. 값과 구간은 서버(server/market.py)가 정하고, 여기서는 읽기 쉽게 풀어 쓴다.
//   sub    이름 아래 한 줄
//   show   값을 쓰는 법. 차트의 좁은 옆 눈금에는 tick 으로 짧게 쓴다
//   bad, good   위험·추천일 때 한마디로 무슨 일인지
//   why    왜 보는지, 어느 쪽이 유리한지
//   more   곁들일 숫자
//   rule   지난 기록이 아니라 정해 둔 숫자로 구간을 나눈 지표의 기준
//   where  값이 가리키는 곳. 없으면 고른 범위의 단지들이다

import { gapText } from "./gap.js?v=20261222c";

export const ZONES = { good: "추천", fair: "중립", bad: "위험" };

export const GROUPS = {
  price: { name: "가격", ask: "집값이 비싼 편인가" },
  rates: { name: "금리·대출", ask: "돈 빌리기 좋은 때인가" },
  flow: { name: "시장 흐름", ask: "살아나는 중인가, 식는 중인가" },
  stock: { name: "매물·협상력", ask: "값을 깎을 수 있는가" },
  supply: { name: "심리·공급", ask: "기대와 새집 물량은 어떤가" },
};

const pct = (digits) => (v) => `${v.toFixed(digits)}%`;
const brief = (v) => gapText(v, Math.abs(v) < 9.95 ? 1 : 0);
const size = (v, digits = 1) => Math.abs(v).toFixed(digits);
const count = (unit) => (v) => `${Math.round(v).toLocaleString()}${unit}`;
const homes = (v) => (v >= 10000 ? `${(v / 10000).toFixed(1)}만 채` : `${Math.round(v).toLocaleString()}채`);
const homesTick = (v) => (v >= 10000 ? `${(v / 10000).toFixed(1)}만` : Math.round(v).toLocaleString());
const plain = (v) => String(Math.round(v)).replace("-", "−");
const times = (percent) => `${(1 + percent / 100).toFixed(1)}배`;

const PRICES = "리치고 시세", DEALS = "리치고 실거래", OFFERS = "리치고 매물";
const HOUSING = "국토교통부 통계 (한국주택금융공사 HOUSTAT)";

export const SIGNALS = {
  jeonse_ratio: {
    name: "전세가율", sub: "집값에서 전셋값이 차지하는 몫", show: pct(1),
    bad: (x) => `전세가율이 ${size(x.value)}%로 낮음`, good: (x) => `전세가율이 ${size(x.value)}%로 높음`,
    why: () => "전셋값은 그 집에 실제로 사는 값입니다. 전세가율이 낮으면 집값에 앞으로 오를 거라는 기대가 많이 섞인 것이고, 전세를 끼고 살 때 내 돈도 많이 듭니다.",
    more: ({ jeonse_year, price_year }) => jeonse_year != null && `1년 사이 전셋값은 ${gapText(jeonse_year)}, 집값은 ${gapText(price_year)} 움직였습니다.`,
    source: PRICES,
  },
  long_mean: {
    name: "10년 평균 대비", sub: "지난 10년 평균 시세와의 차이", show: gapText, tick: brief,
    bad: (x) => `10년 평균보다 ${size(x.value, 0)}% 비쌈`, good: () => "10년 평균과 차이가 작음",
    why: () => "집값은 길게 보면 오르기 때문에 10년 평균보다 높은 것이 보통입니다. 그 차이가 평소보다 크면 너무 빨리 오른 것으로 봅니다.",
    source: PRICES,
  },
  affordability: {
    name: "구입부담지수", sub: "소득에 견준 대출 원리금, 100이 적정", show: plain,
    bad: () => "소득에 견줘 대출 부담이 큼", good: () => "소득에 견줘 대출 부담이 작음",
    why: (x, { area }) => `중간 소득 가구가 대출을 받아 중간 가격 아파트(전용 ${area === "59" ? "60㎡ 이하" : "60~85㎡"})를 살 때의 부담입니다. 100이면 소득의 약 25%를 원리금으로 냅니다. 지금은 약 ${Math.round(x.value / 4)}%입니다.`,
    more: ({ buyable, year }, { place }) => `${year}년 기준으로 중간 소득 가구가 살 수 있는 아파트는 ${place} 전체의 ${buyable}%입니다.`,
    source: "한국주택금융공사 주택구입부담지수·물량지수", where: "region", quarterly: true,
  },
  from_top: {
    name: "전고점 대비", sub: "가장 높았던 시세와의 차이", show: gapText, tick: brief,
    bad: (x) => (x.value > -0.5 ? "지금이 역대 최고 시세" : `최고 시세보다 ${size(x.value)}%만 내려옴`), good: (x) => `최고 시세보다 ${size(x.value, 0)}% 내려옴`,
    why: () => "최고가 근처에서 사면 집값이 내릴 때 버틸 여유가 없습니다. 많이 내려온 뒤에 살수록 안전합니다.",
    rule: "최고가보다 15% 넘게 내려왔으면 추천, 5%도 안 내려왔으면 위험",
    source: PRICES,
  },
  from_covid: {
    name: "코로나 고점 대비", sub: "2020~22년 최고 시세와의 차이", show: gapText, tick: brief,
    bad: (x) => `코로나 고점보다 ${size(x.value, 0)}% 비쌈`, good: (x) => (x.value > -0.5 ? "코로나 고점까지 내려옴" : `코로나 고점보다 ${size(x.value, 0)}% 쌈`),
    why: () => "코로나 때의 고점이 다음 바닥권이 될 수 있다고 보고 견주는 값입니다. 그 높이까지 내려오면 추천으로 봅니다.",
    more: ({ below }) => below != null && (below ? `지금 시세가 코로나 고점보다 낮은 단지는 ${below}%입니다.` : "지금 시세가 코로나 고점보다 낮은 단지는 없습니다."),
    rule: "코로나 고점 아래면 추천, 15% 넘게 비싸면 위험",
    source: PRICES,
  },
  mortgage_rate: {
    name: "주택담보대출 금리", sub: "은행이 새로 내준 대출의 평균", show: pct(2),
    bad: (x) => `대출 금리가 ${size(x.value, 2)}%로 높은 편`, good: (x) => `대출 금리가 ${size(x.value, 2)}%로 낮은 편`,
    why: () => "금리가 높으면 같은 돈을 빌려도 다달이 내는 돈이 늘고, 살 수 있는 사람이 줄어 집값을 누릅니다.",
    source: "한국은행 예금은행 신규취급액 금리 (한국주택금융공사 HOUSTAT)", where: "country",
  },
  rate_move: {
    name: "기준금리 방향", sub: "한국은행 기준금리의 6개월 변화", show: (v) => (v ? `${v < 0 ? "▼" : "▲"}${size(v, 2)}%p` : "그대로"), tick: (v) => (v ? `${v < 0 ? "▼" : "▲"}${size(v, 2)}` : "0"),
    bad: (x) => `반년 사이 기준금리 ${size(x.value, 2)}%p 인상`, good: (x) => `반년 사이 기준금리 ${size(x.value, 2)}%p 인하`,
    why: () => "금리를 올리는 동안에는 집값이 힘을 잃기 쉽고, 내리기 시작하면 살아나는 편이었습니다.",
    more: ({ rate }) => `지금 기준금리는 ${rate}%입니다.`,
    rule: "반년 전보다 내렸으면 추천, 올랐으면 위험, 그대로면 중립",
    source: "한국은행 기준금리 (국제결제은행 BIS)", where: "country",
  },
  rate_outlook: {
    name: "금리 전망", sub: "100 위면 오른다는 사람이 더 많음", show: plain,
    bad: () => "금리가 더 오른다고 보는 사람이 많음", good: () => "금리가 내린다고 보는 사람이 많음",
    why: () => "한국은행이 다달이 소비자에게 6개월 뒤 금리를 물어 만든 지수입니다. 높을수록 이자 부담이 더 커진다고 보는 사람이 많습니다.",
    source: "한국은행 소비자동향조사 (한국주택금융공사 HOUSTAT)", where: "country",
  },
  loan_attitude: {
    name: "은행 대출 태도", sub: "높을수록 집 살 돈을 빌리기 쉬움", show: (v) => `${v > 0 ? "+" : ""}${plain(v)}`,
    bad: () => "은행들이 주택대출을 조이는 중", good: () => "은행들이 주택대출을 푸는 중",
    why: () => "한국은행이 은행들에게 이번 분기에 주택대출을 어떻게 할지 물은 결과입니다. 0보다 크면 풀겠다는 곳이, 작으면 조이겠다는 곳이 많습니다.",
    source: "한국은행 대출행태서베이 (한국주택금융공사 HOUSTAT)", where: "country", quarterly: true,
  },
  household_loans: {
    name: "가계대출 증가", sub: "1년 전과 견준 대출 잔액", show: gapText, tick: brief,
    bad: (x) => `가계대출이 1년 새 ${size(x.value)}% 늘어 과열`, good: () => "가계대출이 천천히 늘어남",
    why: () => "대출이 빠르게 불어날 때는 빚이 집값을 밀어 올리는 과열일 때가 많았습니다. 천천히 늘면 그런 걱정이 적습니다.",
    source: "한국은행 예금취급기관 가계대출 (한국주택금융공사 HOUSTAT)", where: "country",
  },
  volume: {
    name: "거래량", sub: "지난 5년 평균을 100%로 본 값", show: pct(0),
    bad: (x) => `거래가 평소의 ${size(x.value, 0)}%뿐`, good: (x) => `거래가 평소의 ${size(x.value, 0)}%로 활발`,
    why: () => "거래는 집값보다 먼저 움직이는 편입니다. 사는 사람이 사라지면 값도 따라 내리기 쉽습니다. 신고에 30일까지 걸리므로 한 달 전까지의 3개월을 셉니다.",
    more: ({ deals }) => `그 3개월 동안 ${deals.toLocaleString()}건 거래됐습니다.`,
    source: DEALS,
  },
  price_move: {
    name: "집값 흐름", sub: "시세의 3개월 변화", show: gapText, tick: brief,
    bad: (x) => (x.value < -0.05 ? `시세가 3개월 새 ${size(x.value)}% 내림` : "시세 오름세가 멈춤"), good: (x) => `시세가 3개월 새 ${size(x.value)}% 오름`,
    why: () => "집값은 한번 방향을 잡으면 한동안 그쪽으로 갑니다. 내리는 중에 사면 더 내릴 수 있어 위험으로, 오름세로 돌아서면 추천으로 봅니다.",
    more: ({ year }) => year != null && `1년 변화는 ${gapText(year)}입니다.`,
    source: PRICES,
  },
  falling_deals: {
    name: "하락 거래", sub: "지난 반년보다 싸게 팔린 비율", show: pct(0),
    bad: (x) => `거래의 ${size(x.value, 0)}%가 전보다 싸게 팔림`, good: (x) => `하락 거래가 ${size(x.value, 0)}%로 적음`,
    why: () => "같은 단지의 지난 반년 실거래 중간값보다 싸게 팔린 거래의 비율입니다. 높아지면 파는 쪽이 값을 낮추고 있는 것입니다.",
    source: DEALS,
  },
  ask_move: {
    name: "호가 흐름", sub: "단지별 최저호가의 3개월 변화", show: gapText, tick: brief,
    bad: (x) => `최저호가가 3개월 새 ${size(x.value)}% 내림`, good: (x) => `최저호가가 3개월 새 ${size(x.value)}% 오름`,
    why: () => "파는 사람이 부르는 값은 실거래보다 먼저 움직입니다. 내리는 중이면 기다릴수록 더 싸게 살 수도 있습니다.",
    rule: "3개월 새 2% 넘게 올랐으면 추천, 2% 넘게 내렸으면 위험",
    source: OFFERS,
  },
  record_deals: {
    name: "신고가 거래", sub: "단지 최고가를 새로 쓴 비율", show: pct(0),
    bad: (x) => `거래의 ${size(x.value, 0)}%가 신고가, 과열`, good: (x) => `신고가 거래가 ${size(x.value, 0)}%로 드묾`,
    why: () => "신고가가 쏟아질 때는 이미 달아오른 뒤일 때가 많습니다. 드물수록 차분한 시장입니다.",
    source: DEALS,
  },
  listings: {
    name: "매물 수", sub: "1년 전과 견준 매매 매물", show: count("건"),
    headline: (x) => (x.more.year == null ? null : x.more.year >= 100 ? times(x.more.year) : gapText(x.more.year, 0)),
    bad: () => "매물이 적어 고를 것이 없음", good: (x) => (x.more.year >= 100 ? `매물이 1년 전의 ${times(x.more.year)}` : "매물이 많아 고르기 좋음"),
    why: () => "매물이 많으면 고를 것이 많고 값을 깎기도 쉽습니다. 다만 한꺼번에 늘어나면 집값을 누르기도 합니다.",
    more: (_, __, x) => `지금 ${Math.round(x.value).toLocaleString()}건이 나와 있습니다. 같은 집을 여러 중개소가 올린 것도 셉니다.`,
    source: OFFERS,
  },
  stock_months: {
    name: "매물 소진 기간", sub: "지금 거래 속도로 다 팔릴 때까지", show: count("개월"),
    bad: () => "매물이 나오는 대로 팔리는 중", good: (x) => `매물이 다 팔리려면 ${Math.round(x.value)}개월`,
    why: () => "나와 있는 매물을 지금의 거래 속도로 나눈 값입니다. 길수록 사는 쪽이 유리합니다. 같은 집이 여러 번 올라와 실제보다 길게 나오니, 숫자보다 변화를 보세요.",
    source: OFFERS,
  },
  below_deals: {
    name: "실거래보다 싼 단지", sub: "최저호가가 최근 거래보다 낮은 곳", show: pct(0),
    bad: () => "실거래보다 싼 매물이 드묾", good: (x) => `단지 ${size(x.value, 0)}%에 실거래보다 싼 매물`,
    why: () => "가장 싼 매물이 최근 3개월 실거래 중간값보다도 싼 단지의 비율입니다. 높을수록 급하게 파는 집이 많습니다.",
    more: ({ gap }) => gap != null && `단지마다 최저호가를 실거래와 견주면 중간값은 ${gapText(gap)}입니다.`,
    rule: "절반이 넘으면 추천, 30%가 안 되면 위험",
    source: OFFERS,
  },
  price_outlook: {
    name: "집값 전망 심리", sub: "100 위면 오른다는 사람이 더 많음", show: plain,
    bad: () => "집값이 오른다는 기대가 지나침", good: () => "집값이 오른다는 기대가 식음",
    why: () => "한국은행이 소비자에게 1년 뒤 집값을 물어 만든 지수입니다. 모두가 오른다고 볼 때는 이미 비쌀 때가 많았습니다. 기대가 식었을수록 사는 쪽에 유리하게 봅니다.",
    source: "한국은행 소비자동향조사 (한국주택금융공사 HOUSTAT)", where: "outlook",
  },
  completions: {
    name: "새집 준공", sub: "최근 1년 동안 다 지은 집", show: homes, tick: homesTick,
    bad: () => "새집이 한꺼번에 들어서는 중", good: (x) => `새집 준공이 ${homes(x.value)}로 적음`,
    why: () => "새집이 한꺼번에 들어서면 전셋값과 집값이 눌리고, 적으면 집값을 받쳐 줍니다. 공식 통계에 2019년 5월부터 1년 남짓이 비어 있어 그 기간은 뺐습니다.",
    source: HOUSING, where: "region",
  },
  starts: {
    name: "새집 착공", sub: "최근 1년 동안 짓기 시작한 집", show: homes, tick: homesTick,
    bad: () => "착공이 많아 앞으로 새집이 늘어남", good: () => "착공이 적어 앞으로 새집이 부족",
    why: () => "지금 짓기 시작한 집은 2~3년 뒤에 들어섭니다. 적을수록 그때 새집이 부족해집니다.",
    source: HOUSING, where: "region",
  },
  unsold: {
    name: "미분양", sub: "팔리지 않고 남은 새집", show: homes, tick: homesTick,
    bad: (x) => `미분양이 ${homes(x.value)} 쌓임`, good: (x) => `미분양이 ${homes(x.value)}뿐`,
    why: () => "새집도 안 팔리면 살 사람이 없다는 뜻입니다. 적을수록 수요가 튼튼합니다.",
    source: HOUSING, where: "region",
  },
  jeonse_listings: {
    name: "전세 매물", sub: "적을수록 전셋값이 오르기 쉬움", show: count("건"),
    bad: () => "전세가 넉넉해 전셋값이 눌림", good: () => "전세가 귀해 전셋값이 오를 여지",
    why: () => "전세가 귀해지면 전셋값이 오르고, 전셋값은 집값을 아래에서 받칩니다.",
    source: OFFERS,
  },
};

/** 종합 판정을 한 문장으로. 매물 쪽이 유리한지에 따라 할 일이 달라진다. */
export const ADVICE = {
  bad: {
    title: "불리한 조건이 더 많습니다",
    much: "매물이 쌓여 값을 깎기는 좋습니다. 서두르기보다 확실한 급매만 골라 볼 때입니다.",
    little: "조건이 나아질 때까지 지켜보는 쪽이 낫습니다.",
  },
  fair: {
    title: "유리한 조건과 불리한 조건이 섞여 있습니다",
    much: "매물이 많아 고르고 깎을 여지가 있습니다. 마음에 드는 집이 있을 때 움직여도 됩니다.",
    little: "서두를 이유는 없습니다. 마음에 드는 집이 있을 때만 움직여도 됩니다.",
  },
  good: {
    title: "사기 좋은 조건이 더 많습니다",
    much: "고를 매물도 많습니다. 마음에 드는 집을 찾아 값을 깎아 볼 때입니다.",
    little: "다만 매물이 많지 않습니다. 마음에 드는 집이 나오면 빨리 움직이는 편이 낫습니다.",
  },
};

/** 지난 기록에서 이 지표가 맞았는지 */
export const PROOF = {
  clear: "기록을 앞뒤 절반으로 나눠 봐도 두 쪽 모두 유리한 때 산 편이 더 올랐습니다.",
  mixed: "기록을 앞뒤 절반으로 나눠 보면 한쪽에서만 맞았습니다. 참고만 하세요.",
  none: "지난 기록에서는 맞지 않았습니다. 참고만 하세요.",
  short: "기록이 짧아 맞는 지표인지 아직 확인할 수 없습니다. 참고만 하세요.",
};
