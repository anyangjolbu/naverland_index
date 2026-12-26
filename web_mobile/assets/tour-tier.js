// 3D 임장을 기기가 버틸 만큼만 그린다.
// 아이폰의 사파리는 그래픽 메모리가 넘치면 화면을 통째로 버린다. 카카오톡 안의 창은 그보다도 적게 준다(폰 단계는 빛을 맞추다 죽고 가장 가벼운 단계는 버텼다). 그래서 폰에서는 그림과 그림자를 줄여 시작하고, 그래도 끊기면
// 한 단계 더 가볍게 다시 연다. 어느 단계까지 버텼는지는 기기에 적어 두고 다음에는 거기서 시작한다.

const TIERS = [
  { // 가장 가볍게: 폰에서도 끊겼을 때
    ratios: [1.3, 1.15, 1], smooth: false, shadow: 1024, close: 70, ground: [1024, 2048], wall: 2, matter: 256, leaf: 2, cloud: 2, tree: 128, glow: 1024, letter: 0.5, old: 2, plans: [1024, 1024], body: 1024, folk: 18, cars: 40, rest: 30, brands: 4,
  },
  { // 카카오톡 같은 앱 안의 창: 폰과 같이 촘촘하게 그리되, 이런 창이 버틴 가장 가벼운 단계만큼만 메모리를 쓴다
    ratios: [1.7, 1.45, 1.2, 1], smooth: false, shadow: 1024, close: 70, ground: [1024, 2048], wall: 2, matter: 256, leaf: 2, cloud: 2, tree: 128, glow: 1024, letter: 0.75, old: 2, plans: [1024, 1024], body: 1024, folk: 30, cars: 60, rest: 90, brands: 8,
  },
  { // 폰의 사파리와 크롬
    ratios: [1.7, 1.45, 1.2, 1], smooth: true, shadow: 2048, close: 100, ground: [1536, 2048], wall: 2, matter: 384, leaf: 2, cloud: 2, tree: 128, glow: 1024, letter: 0.75, old: 2, plans: [1536, 1400], body: 1536, folk: 30, cars: 60, rest: 90, brands: 14,
  },
  { // PC
    ratios: [2, 1.7, 1.45, 1.2, 1], smooth: true, shadow: 4096, close: 130, ground: [2048, 2048], wall: 1, matter: 512, leaf: 1, cloud: 1, tree: 256, glow: 2048, letter: 1, old: 1, plans: [2048, 1700], body: 2048, folk: 44, cars: 85, rest: 150, brands: 99,
  },
];
// ratios: 화면 화소의 촘촘한 정도(느리면 뒤로 간다), smooth: 가장자리를 매끈하게, shadow: 그림자 지도 한 장의 화소, close: 또렷한 그림자가 닿는 거리(m),
// ground: 땅의 색과 종류를 그린 그림의 화소, wall·leaf·cloud·old: 벽·잎·구름·오래된 상가의 그림을 몇 분의 1로 줄이는지, matter: 사진 재료 한 칸의 화소,
// tree: 먼 나무 그림 한 칸의 화소, glow: 밤의 불빛을 그린 그림의 화소, letter: 간판 글자 그림의 배율, plans: 작은 지도와 큰 지도의 화소, body: 내가 조종하는 사람의 살갗과 옷 그림의 화소, folk·cars: 둘레의 사람과 달리는 차, rest: 세워 둔 차(tour-park.js)

export const tier = { level: 3, ...TIERS[3] };
export const use = (level) => Object.assign(tier, TIERS[level], { level });

const BEST = "tour-best", OPEN = "tour-open", WEEK = 7 * 864e5; // 일주일 뒤에는 다시 제 단계로 해 본다
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, value) => { try { if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key); } catch { /* 적지 못하는 창에서는 매번 처음부터 고른다 */ } };

// 다른 앱 안에서 열린 창인지
const inApp = () => /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|\bLine\//i.test(navigator.userAgent);

// 이 기기에 맞는 단계를 고른다. 지난번에 열다가 창이 통째로 죽었으면(적어 둔 것이 남아 있으면) 그보다 가볍게 시작한다
export function choose(phone, now = Date.now()) {
  const best = read(BEST), died = read(OPEN), asked = new URLSearchParams(location.search).get("tier");
  let level = !phone ? 3 : inApp() ? 1 : 2;
  if (best && now - best.at < WEEK) level = Math.min(level, best.level);
  if (died) { level = Math.max(0, Math.min(level, died.level - 1)); write(BEST, { level, at: now }); }
  write(OPEN, null);
  use(TIERS[asked] ? +asked : level);
  return died;
}

// 한 단계 내린다. 더 내릴 곳이 없으면 false
export function lower(now = Date.now()) {
  if (!tier.level) return false;
  use(tier.level - 1);
  write(BEST, { level: tier.level, at: now });
  return true;
}

export const opening = (step) => write(OPEN, { level: tier.level, step }); // 여는 중이라고 적어 둔다. 창이 죽으면 이것이 남는다
export const opened = () => write(OPEN, null);

// 그림을 그릴 화폭. 화면 뒤의 일꾼(tour-maker.js)에게는 문서가 없다
export const behind = typeof document === "undefined"; // 화면 뒤의 일꾼인지. 일꾼이 그래픽 카드로 그리면 화면이 멈칫하므로 셈으로만 그린다
export const easel = () => (behind ? new OffscreenCanvas(1, 1) : document.createElement("canvas"));

// 넷씩 묶인 숫자를 반으로 줄여 담는다(16비트 소수). 벗어나는 값이 near보다 크면 그대로 둔다
const Half = typeof Float16Array === "undefined" ? null : Float16Array;
export function half(values, near) {
  if (!Half) return values;
  const out = new Half(values);
  for (let i = 0; i < out.length; i++) if (Math.abs(out[i] - values[i]) > near[i & 3]) return values;
  return out;
}

// 새로 그린 그림. 만든 단계에서 바로 그래픽 카드로 넘기고 원본은 버린다. 마지막에 몰아 올리면 폰이 버티지 못한다
const fresh = [];
export const soon = (texture) => { fresh.push(texture); return texture; };
export function upload(renderer) {
  for (const texture of fresh.splice(0)) {
    renderer.initTexture(texture);
    const { image } = texture;
    if (image instanceof HTMLCanvasElement) image.width = image.height = 1; else if (image?.data) image.data = null;
  }
}
export const forget = () => { fresh.length = 0; };
