// 3D 임장의 둘레 건물 외벽. 창 배치를 무늬 한 장씩으로 그려 두고 벽마다 이어 붙인다.
// 멀리서는 줄인 무늬를 그대로 쓰고, 가까이에서는 창이 벽보다 안쪽에 있는 깊이, 창틀 옆면, 처마 그늘까지 셈한다.
import { DataArrayTexture, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping, RGBAFormat } from "./vendor/three.js?v=188c";
import { ALL } from "./tour-cards.js?v=20261227bangbae2";
import { HUE } from "./tour-glow.js?v=20261227bangbae2";
import { hex, MATTER, MATTER_GLSL } from "./tour-matter.js?v=20261227bangbae2";
import { soon, tier } from "./tour-tier.js?v=20261227bangbae2";

const HOLES = 16;
// 창 안쪽이 무엇인지: 집, 환기창, 가게, 사무실, 계단, 색유리, 뚫린 골조, 교실
export const HOME = 0, GRILLE = 1, STAIR = 4;
const SHOP = 2, WORK = 3, STAINED = 5, OPEN = 6, CLASS = 7, GARAGE = 8; // GARAGE: 기둥만 세우고 비워 둔 1층의 주차장(필로티)

// 외벽 무늬 하나: 폭과 층 높이(m), 창 [왼쪽, 오른쪽, 아래, 위, 안쪽, 깊이, 생김새], 끊어도 되는 자리, 칠을 달리하는 곳
const w = (x0, x1, y0, y1, inner = HOME, deep = 0.16, look = {}) => ({ x0, x1, y0, y1, inner, deep, look });
const ROWS = {
  modern: { wide: 14.4, story: 2.95, cuts: [0, 4.85, 7.95, 9.2, 12.25, 14.4], trims: [[7.95, 9.2, 0, 2.95]], lines: [0],
    holes: [w(0.35, 4.6, 0.1, 2.58, HOME, 0.22, { panes: 3, glassRail: 1.1 }), w(5.1, 7.7, 0.1, 2.58, HOME, 0.22, { panes: 2, glassRail: 1.1 }), w(8.12, 9.03, 0.25, 2.62, GRILLE, 0.08), w(9.45, 12, 0.1, 2.58, HOME, 0.22, { panes: 2, glassRail: 1.1 }), w(12.6, 14.05, 0.85, 2.5, HOME, 0.2, { panes: 1 })] },
  modernBack: { wide: 12.4, story: 2.95, cuts: [0, 4.2, 8.6, 12.4], trims: [[8.75, 11.1, 0, 2.95]], lines: [0],
    holes: [w(0.7, 2.3, 0.95, 2.45, HOME, 0.18, { panes: 2 }), w(3, 3.75, 1.3, 2.35, HOME, 0.18, { panes: 1 }), w(4.5, 5.5, 0.35, 2.55, GRILLE, 0.08), w(6.1, 8.1, 0.95, 2.45, HOME, 0.18, { panes: 2 }), w(9.3, 10.5, 0.12, 2.83, STAIR, 0.12, { panes: 1, transom: 1.4 })] },
  curtain: { wide: 9.6, story: 2.95, cuts: [0, 3.2, 6.4, 9.6], trims: [[0, 9.6, 0, 0.42]], lines: [],
    holes: [w(0.04, 9.56, 0.45, 2.93, HOME, 0.07, { panes: 7, frame: 0.04, bar: 0.06, glassRail: 0.7 })] },
  painted: { wide: 12.6, story: 2.82, cuts: [0, 4.2, 7.15, 10.05, 12.6], trims: [[0, 12.6, 0.98, 1.1], [0, 0.12, 0, 2.82], [12.48, 12.6, 0, 2.82]], lines: [0, 1.08],
    holes: [w(0.2, 4.05, 1.12, 2.55, HOME, 0.2, { panes: 4, frame: 0.05, rail: 0.36 }), w(4.35, 7, 1.12, 2.55, HOME, 0.2, { panes: 3, frame: 0.05, rail: 0.36 }), w(7.3, 9.9, 1.12, 2.55, HOME, 0.2, { panes: 3, frame: 0.05, rail: 0.36 }), w(10.2, 12.4, 1.12, 2.55, HOME, 0.2, { panes: 2, frame: 0.05, rail: 0.36 })] },
  paintedBack: { wide: 11.4, story: 2.82, cuts: [0, 4.4, 7.1, 11.4], trims: [[4.55, 6.95, 0, 2.82]], lines: [0],
    holes: [w(0.8, 2.3, 1.05, 2.35, HOME, 0.16, { panes: 2, frame: 0.05 }), w(3.1, 3.8, 1.4, 2.25, HOME, 0.16, { panes: 1, frame: 0.05 }), w(5.05, 6.45, 1.5, 2.7, STAIR, 0.14, { panes: 2, frame: 0.05 }), w(7.7, 9.3, 1.05, 2.35, HOME, 0.16, { panes: 2, frame: 0.05 }), w(10.1, 10.8, 1.4, 2.25, HOME, 0.16, { panes: 1, frame: 0.05 })] },
  slab: { wide: 8.4, story: 2.66, cuts: [0, 2.8, 5.6, 8.4], trims: [], lines: [0, 1.02],
    holes: [w(0.1, 2.7, 1.06, 2.42, HOME, 0.24, { panes: 3, frame: 0.045, rail: 0.3 }), w(2.9, 5.5, 1.06, 2.42, HOME, 0.24, { panes: 4, frame: 0.045, rail: 0.3 }), w(5.7, 8.3, 1.06, 2.42, HOME, 0.24, { panes: 3, frame: 0.045, rail: 0.3 })] },
  slabBack: { wide: 8.4, story: 2.66, cuts: [0, 3.6, 5.3, 8.4], trims: [], lines: [0],
    holes: [w(0.6, 2, 1, 2.2, HOME, 0.14, { panes: 2, frame: 0.045 }), w(2.6, 3.2, 1.45, 2.1, HOME, 0.14, { panes: 1, frame: 0.045 }), w(3.95, 4.95, 1.35, 2.5, STAIR, 0.14, { panes: 2, frame: 0.045 }), w(5.75, 7.4, 1, 2.2, HOME, 0.14, { panes: 2, frame: 0.045 })] },
  gable: { wide: 7.2, story: 2.85, cuts: [0, 2.4, 4.8, 7.2], trims: [], lines: [0], holes: [w(3.1, 3.85, 1.25, 2.25, HOME, 0.15, { panes: 1 })] },
  glass: { wide: 6, story: 3.95, cuts: [0, 1.5, 3, 4.5, 6], trims: [[0, 6, 0, 0.95]], lines: [0.95],
    holes: [w(0.02, 5.98, 0.98, 3.93, WORK, 0.06, { panes: 4, frame: 0.03, bar: 0.07 })] },
  office: { wide: 7.2, story: 3.65, cuts: [0, 7.2], trims: [[0, 0.32, 0, 3.65], [6.88, 7.2, 0, 3.65]], lines: [0, 0.9],
    holes: [w(0.4, 6.8, 0.95, 2.95, WORK, 0.18, { panes: 5, frame: 0.05, transom: 1.45 })] },
  villa: { wide: 6.6, story: 2.9, cuts: [0, 3.3, 6.6], trims: [[0.75, 2.85, 0.84, 0.94], [3.85, 5.15, 0.94, 1.04]], lines: [],
    holes: [w(0.85, 2.75, 0.95, 2.35, HOME, 0.14, { panes: 2, rail: 0.9 }), w(3.95, 5.05, 1.05, 2.3, HOME, 0.14, { panes: 2, rail: 0.8 }), w(5.7, 6.1, 1.5, 2.15, HOME, 0.12, { panes: 1 })] },
  // 아래 셋은 villa와 폭, 층, 끊는 자리가 같다. 골목의 벽 장식(tour-wall.js)이 창과 창 사이를 찾을 때 villa로 셈한다
  villaBand: { wide: 6.6, story: 2.9, cuts: [0, 3.3, 6.6], trims: [[0, 6.6, 0, 0.26], [0.5, 3, 2.4, 2.52]], lines: [0.27], // 층마다 콘크리트 띠를 두른 벽돌집
    holes: [w(0.6, 2.9, 0.98, 2.4, HOME, 0.1, { panes: 2, frame: 0.07, bar: 0.07 }), w(4.15, 5.4, 1.08, 2.3, HOME, 0.12, { panes: 2, rail: 1.18 }), w(5.85, 6.25, 1.6, 2.15, HOME, 0.1, { panes: 1 })] },
  villaBay: { wide: 6.6, story: 2.9, cuts: [0, 3.3, 6.6], trims: [[0.3, 2.9, 0.72, 0.92], [0.3, 2.9, 2.42, 2.58], [0.3, 0.42, 0.92, 2.42], [2.78, 2.9, 0.92, 2.42], [4.05, 5.25, 1.06, 1.16]], lines: [], // 창 둘레를 흰 틀로 두른 벽돌집
    holes: [w(0.42, 2.78, 0.92, 2.42, HOME, 0.08, { panes: 3, frame: 0.06 }), w(4.1, 5.2, 1.16, 2.24, HOME, 0.12, { panes: 2 }), w(5.8, 6.15, 1.66, 2.12, GRILLE, 0.05)] },
  villaNew: { wide: 6.6, story: 2.9, cuts: [0, 3.3, 6.6], trims: [[0.62, 2.98, 0.3, 0.42]], lines: [0], // 큰 창에 난간을 두른 요즘 빌라
    holes: [w(0.7, 2.9, 0.42, 2.44, HOME, 0.12, { panes: 2, frame: 0.05, rail: 0.95 }), w(4.1, 5.15, 1.05, 2.34, HOME, 0.12, { panes: 1, frame: 0.05 }), w(5.75, 6.1, 1.05, 2.34, HOME, 0.12, { panes: 1, frame: 0.05 })] },
  garage: { wide: 5.4, story: 2.7, cuts: [0, 5.4], trims: [], lines: [], stone: true, holes: [w(0.24, 5.16, 0.03, 2.3, GARAGE, 0.3, { open: true })] },
  school: { wide: 9, story: 3.6, cuts: [0, 9], trims: [[0, 0.3, 0, 3.6], [8.7, 9, 0, 3.6], [0.3, 8.7, 0, 0.42]], lines: [0, 0.9],
    holes: [w(0.4, 2.95, 0.95, 3.05, CLASS, 0.24, { panes: 3, frame: 0.05, transom: 1.45 }), w(3.15, 5.85, 0.95, 3.05, CLASS, 0.24, { panes: 3, frame: 0.05, transom: 1.45 }), w(6.05, 8.6, 0.95, 3.05, CLASS, 0.24, { panes: 3, frame: 0.05, transom: 1.45 })] },
  schoolBack: { wide: 4.6, story: 3.6, cuts: [0, 4.6], trims: [[0, 4.6, 0, 0.42]], lines: [0],
    holes: [w(0.45, 2.05, 1.2, 2.8, CLASS, 0.2, { panes: 2, frame: 0.05 }), w(2.55, 4.15, 1.2, 2.8, CLASS, 0.2, { panes: 2, frame: 0.05 })] },
  church: { wide: 4.8, story: 6.2, cuts: [0, 4.8], trims: [[1.5, 3.3, 0.5, 0.66], [0, 0.4, 0, 6.2], [4.4, 4.8, 0, 6.2]], lines: [0],
    holes: [w(1.75, 3.05, 0.7, 5.3, STAINED, 0.3, { panes: 2, frame: 0.06, transom: 1.5, arch: true })] },
  shop: { wide: 5.2, story: 3.9, cuts: [0, 5.2], trims: [[0, 5.2, 2.72, 3.8]], lines: [2.72], stone: true,
    holes: [w(0.14, 5.06, 0.1, 2.62, SHOP, 0.2, { door: 1.05, frame: 0.05, panes: 3 })] },
  hall: { wide: 8.4, story: 4.3, cuts: [0, 4.2, 8.4], trims: [], lines: [0, 1.4, 2.8], stone: true,
    holes: [w(0.7, 3.5, 0.08, 3.2, SHOP, 0.45, { door: 1.1, frame: 0.06, panes: 2 }), w(5, 7.4, 1.1, 3.1, HOME, 0.25, { panes: 2 })] },
  market: { wide: 6, story: 3.5, cuts: [0, 6], trims: [[0, 6, 0, 0.9]], lines: [0, 0.9],
    holes: [w(0.22, 5.78, 0.98, 2.8, WORK, 0.2, { panes: 5, frame: 0.05 })] },
  block: { wide: 6, story: 3.5, cuts: [0, 6], trims: [[0.35, 2.75, 0.8, 0.9], [3.25, 5.65, 0.8, 0.9], [0, 6, 3.38, 3.5]], lines: [0], // 창을 하나씩 낸 상가
    holes: [w(0.42, 2.68, 0.9, 2.75, WORK, 0.16, { panes: 2, frame: 0.06 }), w(3.32, 5.58, 0.9, 2.75, WORK, 0.16, { panes: 2, frame: 0.06 })] },
  mall: { wide: 6.6, story: 4.3, cuts: [0, 6.6], trims: [[0, 6.6, 3.3, 4.3]], lines: [0, 3.3, 4.28],
    holes: [w(0.35, 6.25, 0.12, 3.2, WORK, 0.24, { panes: 4, frame: 0.05, bar: 0.06 })] },
  frame: { wide: 7.8, story: 3, cuts: [0, 3.9, 7.8], trims: [], lines: [0, 2.68],
    holes: [w(0.35, 3.75, 0.2, 2.7, OPEN, 1.6, { bare: true }), w(4.15, 7.45, 0.2, 2.7, OPEN, 1.6, { bare: true })] },
};
// 멀리서 보는 아파트(tour-afar.js). tour-homes.js의 칸을 세대 하나의 차례대로 이어 붙인 것이라 창과 띠의 자리가 가까이에서 볼 때와 같다
//   every  되풀이하는 폭. short  벽이 짧을 때 무늬의 어디(m)를 쓸지: [이 길이까지, 왼쪽, 오른쪽]
//   low    아랫단 돌을 붙인 층수. dye  칠을 달리하는 곳의 색(PAINTS의 자리). shade  어둡게 깔리는 곳 [왼쪽, 오른쪽, 아래, 위, 밝기]. posts  창틀 색을 칠하는 곳
const T = 2.9, bath = { panes: 1 }, pair = { panes: 2 };
export const ALT = 1, STONED = 3, ACCENT = 6, DARK = 7, STAIRS = 8, STRIPE = 9, SHADE = 64, HAT = 10, HATS = Object.keys(HUE); // 팔레트에서의 자리. 무늬의 번호에 자리 x SHADE를 더하면 벽을 그 색으로 칠한다
const HOMES = {
  homeOld: { wide: 8.9, every: 8.9, short: [[4.6, 5, 8.4], [7, 0, 5]], trims: [[0, 8.4, 0.05, 0.44]], lines: [0], shade: [[0, 8.4, 2.64, T, 178]],
    holes: [w(0.12, 4.88, 0.47, 2.62, HOME, 0.14, { panes: 4, frame: 0.045, bar: 0.045, rail: 0.78, transom: 0.8 }), w(5.12, 8.28, 0.47, 2.62, HOME, 0.14, { panes: 3, frame: 0.045, bar: 0.045, rail: 0.78, transom: 0.8 })] },
  homeOldBack: { wide: 10.4, every: 10.6, short: [[7, 0, 3.8]], trims: [[3.85, 6.55, 0, T]], dye: STAIRS, lines: [0],
    holes: [w(0.6, 2.1, 1, 2.35, HOME, 0.1, pair), w(2.75, 3.3, 1.45, 2.2, HOME, 0.1, bath), w(4.35, 6.05, 1.5, 2.72, STAIR, 0.12, pair), w(7.1, 7.65, 1.45, 2.2, HOME, 0.1, bath), w(8.3, 9.8, 1, 2.35, HOME, 0.1, pair)] },
  homeHall: { wide: 6.4, every: 6.4, trims: [], lines: [0], shade: [[0, 6.4, 1.14, 2.74, 112], [0, 6.4, 2.5, 2.74, 70], [0.6, 1.55, 1.14, 2.2, 52], [2.2, 3.7, 1.42, 2.28, 36], [4.9, 5.85, 1.14, 2.2, 56]], holes: [] }, // 복도식
  homeMid: { wide: 8.2, every: 8.4, low: 2, short: [[4.4, 4.8, 8.2], [7, 0, 4.8]], trims: [[0.2, 4.6, 0.05, 0.3], [5, 8, 0.05, 0.3]], lines: [0],
    holes: [w(0.25, 4.55, 0.33, 2.6, HOME, 0.2, { panes: 4, rail: 0.92 }), w(5.05, 7.95, 0.33, 2.6, HOME, 0.2, { panes: 3, rail: 0.92 })] },
  homeMidBack: { wide: 13.3, every: 13.6, low: 2, short: [[5, 0, 3.4], [9, 0, 5.3]], trims: [[5.35, 7.95, 0, T]], dye: STAIRS, lines: [0],
    holes: [w(0.8, 2.6, 1, 2.45, HOME, 0.16, pair), w(4, 4.7, 1.45, 2.35, HOME, 0.14, bath), w(5.8, 7.5, 0.5, 2.3, STAIR, 0.14, { panes: 2, transom: 1 }), w(8.6, 9.3, 1.45, 2.35, HOME, 0.14, bath), w(10.7, 12.5, 1, 2.45, HOME, 0.16, pair)] },
  homeNew: { wide: 13.2, every: 12.2, low: 3, short: [[4.4, 5, 8.5], [6.6, 0, 5], [10, 0, 8.5]], trims: [[7.62, 8.36, 0.14, 2.6], [11.12, 11.86, 0.14, 2.6], [12.1, 13.1, 0.12, 2.62]], lines: [0],
    holes: [w(0.22, 4.78, 0.14, 2.6, HOME, 0.24, { panes: 3, rail: 1.1 }), w(5.22, 7.6, 0.5, 2.6, HOME, 0.24, { panes: 2, rail: 0.75 }), w(8.72, 11.1, 0.5, 2.6, HOME, 0.24, { panes: 2, rail: 0.75 }), w(12.12, 13.08, 0.14, 2.6, GRILLE, 0.08)] },
  homeNewBack: { wide: 10.5, every: 11.2, low: 3, short: [[5, 0, 2.6], [9, 0, 3.8]], trims: [[3.85, 6.35, 0, T]], dye: STAIRS, lines: [0],
    holes: [w(0.45, 2.15, 0.85, 2.5, HOME, 0.2, pair), w(2.72, 3.68, 0.14, 2.6, GRILLE, 0.08), w(4.2, 6, 0.12, 2.8, STAIR, 0.16, { panes: 2, transom: 1.2 }), w(6.8, 7.5, 0.85, 2.5, HOME, 0.2, bath), w(8.35, 10.05, 0.85, 2.5, HOME, 0.2, pair)] },
  homeLux: { wide: 12.8, every: 12.6, low: 3, short: [[4.4, 5, 8.4], [6.6, 0, 5], [10, 0, 8.4]], trims: [[0.34, 4.66, 0.02, 0.4], [5.3, 7.4, 0.02, 0.4], [7.4, 8.1, 0.02, 2.82], [8.7, 10.8, 0.02, 0.4], [10.8, 11.5, 0.02, 2.82]], lines: [], posts: [[11.8, 12.8, 0, T]], shade: [[11.94, 12.66, 0, T, 110]],
    holes: [w(0.34, 4.66, 0.42, 2.82, HOME, 0.34, { panes: 3, frame: 0.05, transom: 0.67 }), w(5.3, 7.4, 0.42, 2.82, HOME, 0.34, { panes: 2, frame: 0.05, transom: 0.67 }), w(8.7, 10.8, 0.42, 2.82, HOME, 0.34, { panes: 2, frame: 0.05, transom: 0.67 })] },
  homeCurtain: { wide: 14, every: 14, low: 3, short: [[4.4, 9.6, 13], [7, 0, 4.8]], trims: [[0, 9.6, 0, 0.5], [9.9, 12, 0.02, 0.4], [12, 12.7, 0.02, 2.82]], lines: [], posts: [[13, 14, 0, T]], shade: [[13.14, 13.86, 0, T, 110]],
    holes: [w(0, 9.6, 0.52, T, HOME, 0.08, { panes: 8, frame: 0.03, bar: 0.06, transom: 0.72 }), w(9.9, 12, 0.42, 2.82, HOME, 0.34, { panes: 2, frame: 0.05, transom: 0.67 })] },
  homeLuxBack: { wide: 11.8, every: 11.4, low: 3, short: [[3, 3.4, 5.8], [5, 0, 3.4], [9, 0, 5.8]], trims: [[0.3, 2.4, 0.02, 0.4], [2.4, 3.1, 0.02, 2.82], [4, 5.2, 0.02, 0.4], [9, 10.2, 0.02, 0.4]], lines: [0], posts: [[5.8, 8.4, 0, T], [10.8, 11.8, 0, T]], shade: [[10.94, 11.66, 0, T, 110]],
    holes: [w(0.3, 2.4, 0.42, 2.82, HOME, 0.34, { panes: 2, frame: 0.05, transom: 0.67 }), w(4, 5.2, 0.42, 2.82, HOME, 0.3, { panes: 1, transom: 0.67 }), w(6.1, 8.1, 0.04, 2.86, STAIR, 0.2, { panes: 2, bar: 0.07, transom: 1.4 }), w(9, 10.2, 0.42, 2.82, HOME, 0.3, { panes: 1, transom: 0.67 })] },
  homeSide: { wide: 12, every: 1e9, low: 2, trims: [[4.05, 6.05, 0, T]], dye: STRIPE, lines: [0], holes: [w(6.65, 7.35, 1.2, 2.4, HOME, 0.16, bath)] }, // 창이 거의 없는 옆벽
  homeLuxSide: { wide: 12, every: 1e9, low: 3, trims: [[5.5, 8.9, 0, T]], dye: STRIPE, lines: [0], shade: [[5.64, 6.36, 0, T, 110], ...[0, 0.6, 1.2, 1.8].map((x) => [6.6 + x, 6.9 + x, 0, T, 150])], holes: [w(3.7, 4.9, 0.42, 2.82, HOME, 0.3, { panes: 1, transom: 0.67 })] },
};
for (const row of Object.values(HOMES)) Object.assign(row, { story: T, cuts: [0, row.wide] });
Object.assign(ROWS, HOMES);
export const ROW = Object.fromEntries(Object.keys(ROWS).map((name, i) => [name, i]));
export const ROOF = 40, PLAIN = 41, STONE = 42, TRIM = 43; // 창이 없는 면: 지붕, 벽, 아랫단 돌, 띠
export const storyOf = (name) => ROWS[name].story;

// 먼 아파트의 벽에 세대를 몇 번 되풀이할지. 단위는 무늬 폭
export function spread(name, long) {
  const { wide, every, short = [] } = ROWS[name], part = short.find(([most]) => long < most);
  return part ? [part[1] / wide, part[2] / wide] : [0, Math.max(1, Math.round(long / every))];
}

// 길이 long(m)의 벽에 무늬를 어디서부터 어디까지 붙일지. 창이 잘리지 않게 끊는 자리끼리 맞춘다. 단위는 무늬 폭
export function fit(name, long, luck) {
  const { wide, cuts } = ROWS[name], stops = [];
  for (let k = 0; k * wide < long * 1.5 + wide * 2; k++) for (const c of cuts.slice(0, -1)) stops.push(k * wide + (k % 2 ? wide - cuts[cuts.length - 1 - cuts.indexOf(c)] : c));
  let best = [0, long / wide], least = 1e9;
  for (const from of stops) {
    if (from >= wide * 2) break;
    for (const to of stops) {
      if (to <= from) continue;
      const miss = Math.abs(Math.log((to - from) / long)) + (from ? 0.012 + 0.02 * ((luck * 97 + from * 7.3) % 1) : 0);
      if (miss < least) { least = miss; best = [from / wide, to / wide]; }
    }
  }
  return best;
}

// ── 색 ──────────────────────────────────────────────────────

// 재료의 사진 없이 셰이더가 줄눈을 그리는 판: 돌 판과 타일
const SLAB = 12, TILE = 13;
// 벽 [색, 재료], 띠 [색, 재료], 창틀, 아랫단 돌 [색, 재료], 때 묻은 정도, 유리에 비치는 세기, 유리 빛깔
const { concrete, plaster, brown, red } = MATTER;
const PAINTS = {
  onebailey: ["#D9D5CC", plaster, "#5A5B5E", concrete, "#37393C", "#8E8981", concrete, 0.12, 0.24, "#8FA6B4"],
  pentas: ["#DAD2C5", plaster, "#6E6359", concrete, "#3C3936", "#9B9183", concrete, 0.1, 0.24, "#93A7B0"],
  xi: ["#D2D2CF", plaster, "#545A60", concrete, "#3E4246", "#878A8C", concrete, 0.14, 0.22, "#8BA3B2"],
  hillstate: ["#DED8CC", plaster, "#8C7C6A", plaster, "#5B5650", "#A69B8B", concrete, 0.2, 0.18, "#93A8B2"],
  firstige: ["#D8CBB5", plaster, "#A08A70", plaster, "#DEDAD0", "#A8987F", concrete, 0.3, 0.15, "#8DA4A8"],
  prugio: ["#DAD6CB", plaster, "#A3B2A6", plaster, "#E2E0D8", "#B2A999", concrete, 0.42, 0.13, "#8AA3A6"],
  shin2: ["#DDD6C7", plaster, "#C4B095", plaster, "#C9C5BA", "#B6AD9E", concrete, 0.7, 0.11, "#86A09F"],
  new1: ["#D7D8D5", plaster, "#7B848C", plaster, "#45494D", "#92928E", concrete, 0.2, 0.2, "#8CA4B2"],
  new2: ["#DCD3C4", plaster, "#A18E77", plaster, "#5A544D", "#A3978A", concrete, 0.24, 0.18, "#93A7AE"],
  new3: ["#CFC9BF", plaster, "#6F6B67", concrete, "#3F4042", "#8B8781", concrete, 0.18, 0.22, "#8AA1AE"],
  new4: ["#E0DCD2", plaster, "#93A0A8", plaster, "#6A6F73", "#A7A39A", concrete, 0.26, 0.17, "#90A6B0"],
  old1: ["#DAD4C6", plaster, "#93A5AE", plaster, "#D9D6CD", "#B0A898", concrete, 0.6, 0.12, "#86A0A2"],
  old2: ["#DBD1BF", plaster, "#BC9582", plaster, "#D2CEC3", "#B3A794", concrete, 0.65, 0.12, "#88A09E"],
  old3: ["#D5D4CB", plaster, "#A9AB86", plaster, "#CBC8BE", "#ABA596", concrete, 0.7, 0.12, "#86A09C"],
  blue: ["#8E979E", concrete, "#3B5468", concrete, "#5B646B", "#7F858A", concrete, 0.08, 0.38, "#6C93B0"],
  green: ["#8A9490", concrete, "#3C5650", concrete, "#59625E", "#7D8480", concrete, 0.1, 0.36, "#76A096"],
  dark: ["#77797B", concrete, "#2C3034", concrete, "#3C4043", "#6E7072", concrete, 0.08, 0.34, "#7C8E9C"],
  granite: ["#C2BBB0", concrete, "#A79F94", concrete, "#4B4F52", "#A39B8F", concrete, 0.3, 0.2, "#86A0AC"],
  tile: ["#CFC8B8", concrete, "#9C9384", concrete, "#7A7C7C", "#A89F8F", concrete, 0.55, 0.16, "#86A0A4"],
  brick1: ["#8E6A58", brown, "#B9AFA0", concrete, "#D6D3CA", "#8F887E", concrete, 0.35, 0.14, "#8AA0A4"],
  brick2: ["#95614D", red, "#C3B8A6", concrete, "#5F5A55", "#938B80", concrete, 0.3, 0.14, "#8AA0A4"],
  brick3: ["#B08B6E", brown, "#D2C8B6", concrete, "#6A655E", "#9E9484", concrete, 0.35, 0.14, "#8AA0A4"],
  villa1: ["#D8D2C5", plaster, "#8F8A82", concrete, "#5E6062", "#9B958B", concrete, 0.5, 0.15, "#8AA0A6"],
  villa2: ["#B9B4AA", concrete, "#7D7A74", concrete, "#4F5254", "#8D8981", concrete, 0.45, 0.16, "#8AA0A6"],
  // 서울 골목의 낮은 집. 거리뷰에서 본 벽을 옮겼다: 짙은 적벽돌이 절반쯤이고, 화강석 판, 타일, 회벽, 두 빛깔 벽돌이 그다음이다
  rust: ["#714D43", red, "#CFC7B6", concrete, "#DEDBD2", "#7F7A72", concrete, 0.34, 0.14, "#8AA0A4"],
  umber: ["#5F463F", brown, "#BDB4A4", concrete, "#D5D2C8", "#76706A", concrete, 0.36, 0.14, "#8AA0A4"],
  crimson: ["#865647", red, "#D9D4C7", concrete, "#E0DDD4", "#8C857B", concrete, 0.34, 0.14, "#8AA0A4"],
  cocoa: ["#58403A", brown, "#8E877C", concrete, "#5A5450", "#6B6661", concrete, 0.34, 0.14, "#8AA0A4"],
  amber: ["#85705C", brown, "#6E4C39", red, "#3F4443", "#7A7168", concrete, 0.34, 0.14, "#8AA0A4"],
  ash: ["#BDBAB4", SLAB, "#D2CFC8", concrete, "#4A403A", "#56575A", SLAB, 0.26, 0.17, "#8AA0A6"],
  blush: ["#C4B2A4", SLAB, "#D8CEC2", concrete, "#D8D5CC", "#A08F82", SLAB, 0.36, 0.15, "#8AA0A6"],
  snow: ["#D3D0C9", SLAB, "#8E867B", concrete, "#D9D7D0", "#A7A198", SLAB, 0.34, 0.16, "#8AA0A6"],
  steel: ["#A4A6A9", TILE, "#4A4D51", concrete, "#3B3E41", "#404347", SLAB, 0.2, 0.18, "#86A0AE"],
  clay: ["#B39A86", TILE, "#D0C5B5", concrete, "#D6D3CA", "#8F8377", concrete, 0.4, 0.14, "#8AA0A4"],
  ivory: ["#C6BFB0", brown, "#4B4E51", concrete, "#3A3D40", "#5A5D61", brown, 0.18, 0.18, "#7FA0B4"],
  slate: ["#7A7C7E", brown, "#37393C", concrete, "#33363A", "#494B4E", brown, 0.18, 0.18, "#7FA0B4"],
  coal: ["#4A4B4D", brown, "#2E3033", concrete, "#2F3235", "#3C3E41", SLAB, 0.16, 0.18, "#86A0AE"],
  cream: ["#D2C0A0", plaster, "#8E4F40", red, "#D8D5CC", "#A2947E", concrete, 0.55, 0.14, "#8AA0A6"],
  rose: ["#C0A192", plaster, "#D9CFC2", plaster, "#DDDAD1", "#958175", concrete, 0.55, 0.14, "#8AA0A6"],
  chalk: ["#DAD8D2", plaster, "#4C4F52", concrete, "#34373A", "#6A6B6C", concrete, 0.24, 0.17, "#86A0AE"],
  school1: ["#B07C5E", red, "#DDD4C2", plaster, "#E4E2DA", "#A79C8B", concrete, 0.4, 0.14, "#88A2A6"],
  school2: ["#DFD6C3", plaster, "#8FA9B8", plaster, "#E6E4DD", "#ADA392", concrete, 0.45, 0.14, "#88A2A6"],
  school3: ["#C49A76", brown, "#E1D8C6", plaster, "#DAD7CE", "#A99E8D", concrete, 0.35, 0.14, "#88A2A6"],
  chapel1: ["#9C6550", red, "#CFC4B1", concrete, "#4A4038", "#A0958A", concrete, 0.35, 0.12, "#A08E70"],
  chapel2: ["#CBC2B2", concrete, "#A2937E", concrete, "#5A5148", "#A69B8A", concrete, 0.35, 0.14, "#9A9280"],
  market: ["#D3CBBB", concrete, "#B4AB9B", concrete, "#8C8F90", "#A79E8F", concrete, 0.75, 0.13, "#7F9CA2"],
  arcade: ["#CFCAC0", concrete, "#A8A297", concrete, "#7D8182", "#9D978C", concrete, 0.85, 0.12, "#7F9CA2"],
  mall: ["#C9C2B6", concrete, "#4C4A47", concrete, "#2F3133", "#B3AB9E", concrete, 0.1, 0.24, "#8BA0AC"],
  mall2: ["#D2C5AE", concrete, "#8B7760", concrete, "#5A554D", "#A8977E", concrete, 0.25, 0.2, "#8BA0A8"],
  works: ["#B0ACA4", concrete, "#8E8B85", concrete, "#7B7873", "#A5A199", concrete, 0.35, 0.1, "#7F8A8C"],
};
// 옥상의 칠(tour-roof.js). 항공 사진에서 본 빛깔: 방수칠의 여러 초록, 흰 칠, 맨 콘크리트, 때 묻은 바닥, 기와와 철판
for (const [name, color, wear] of [
  ["deckJade", "#4C6E5E", 0.4], ["deckTeal", "#44706A", 0.36], ["deckMoss", "#5E7060", 0.7], ["deckMint", "#66897A", 0.46], ["deckSnow", "#B3B3AE", 0.4], ["deckPearl", "#92918C", 0.46], ["deckAsh", "#74716B", 0.6], ["deckDirt", "#645B51", 0.8],
  ["deckBrick", "#5F4038", 0.5], ["deckRust", "#66453A", 0.3], ["deckBrown", "#554037", 0.3], ["deckNight", "#3C3E41", 0.24], ["deckBlue", "#50636F", 0.5], ["deckLawn", "#3F4D33", 0.4],
]) PAINTS[name] = [color, concrete, color, concrete, color, color, concrete, wear, 0.1, "#8AA0A4"];
// 사진의 색은 그림자와 하늘빛이 든 색이라 그대로 칠하면 진하다. to 쪽으로 k만큼 가라앉힌다
export const calm = (color, k, to) => { const v = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)), grey = to || Array(3).fill(v[0] * 0.3 + v[1] * 0.6 + v[2] * 0.1); return `#${v.map((c, i) => Math.round(c + (grey[i] - c) * k).toString(16).padStart(2, "0")).join("")}`; };
export const WEAR = { old: 0.62, mid: 0.4, new: 0.2, lux: 0.1 };
const NAMED = Object.keys(PAINTS).length; // 여기까지가 이름을 붙인 색이고, 그 뒤는 단지마다의 색이다
// 하나하나 지은 단지(tour-one.js, tour-pentas.js)를 멀리서 볼 때의 색. 가까이에서 쓰는 paints에서 옮겨 온다. glass는 가라앉히지 않는다
const BUILT = {
  래미안원베일리: { wall: "#DCDDD9", para: "#CFCFCB", accent: "#59455E", dark: "#415465", stone: "#4A4748", frame: "#1E2228", glass: "#1E2D3C", shine: 0.14 },
  래미안원펜타스: { wall: "#8E8E8F", para: "#757883", accent: "#5F626D", dark: "#40434C", stone: "#4A4748", frame: "#181C22", glass: "#1A1D22", shine: 0.1 },
};
for (const card of ALL) { // 멀리서 본 단지의 색. tour-homes.js가 가까이에서 칠하는 색과 같다
  const own = BUILT[card.name], c = { ...card, ...own }, soft = own ? (color) => color : calm, para = soft(c.para || c.wall, 0.2), accent = soft(c.accent, 0.3), dark = soft(c.dark, 0.2), lux = c.set === "lux", of = { wall: c.wall, accent, dark, para, stone: c.stone }, stair = c.stair || "accent", stripe = c.stripe || "accent";
  PAINTS[`card${c.id}`] = [c.wall, plaster, c.set === "new" ? accent : para, plaster, c.frame, c.stone, concrete, WEAR[c.set], c.shine ?? (lux ? 0.26 : c.set === "new" ? 0.2 : 0.14), soft(c.glass, 0.5, [168, 172, 170]), [accent, dark, lux ? (stair === "dark" ? para : stair === "accent" ? dark : para) : of[stair] || accent, of[stripe] || accent], !!c.deck];
}
export const PAINT = Object.fromEntries(Object.keys(PAINTS).map((name, i) => [name, i]));
export const paintColor = (name, k = 0) => PAINTS[name][k * 2];
export const LOWER = Object.keys(PAINTS).length; // 색 번호에 더하면 벽을 칠 대신 아랫단 돌로 덮은 층이 된다

function paletteSheet() {
  const wide = 10, out = new Float32Array(wide * (LOWER + NAMED) * 4); // 아랫단 돌로 덮은 줄은 이름을 붙인 색에만 있다
  Object.entries(PAINTS).forEach(([name, [wall, wallSkin, trim, trimSkin, frame, stone, stoneSkin, wear, shine, tint, more, deck]], j) => {
    for (const lower of more ? [0] : [0, 1]) [
      lower ? [...hex(stone), stoneSkin] : [...hex(wall), wallSkin], [...hex(trim), trimSkin], [...hex(frame), 0], [...hex(stone), stoneSkin], [wear, shine, (more ? deck : wear > 0.32) ? 1 : 0, more ? -1 : name.startsWith("deck") ? 1 : 0], [...hex(tint), 0],
      ...(more || []).map((color) => [...hex(color), plaster]),
    ].forEach((v, i) => out.set(v, ((j + lower * LOWER) * wide + i) * 4));
  });
  return still(new DataTexture(out, wide, LOWER + NAMED, RGBAFormat, FloatType));
}

const still = (texture) => { texture.magFilter = texture.minFilter = NearestFilter; texture.needsUpdate = true; return texture; };

// ── 무늬 그리기 ─────────────────────────────────────────────

// 빨강: 유리, 초록: 띠 칠, 파랑: 창틀. 나머지는 벽이다. 투명도 자리에는 밝기(줄눈과 그늘)를 넣는다
function drawRow(row, look, tone) {
  const { width: WIDE, height: TALL } = look.canvas, { wide, story, holes, trims, lines, posts = [], shade = [] } = row, sx = WIDE / wide, sy = TALL / story;
  for (const c of [look, tone]) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = c === look ? "#000" : "#FFF"; c.fillRect(0, 0, WIDE, TALL); c.setTransform(sx, 0, 0, -sy, 0, TALL); }
  const mask = (color, x0, x1, y0, y1) => { look.fillStyle = color; look.fillRect(x0, y0, x1 - x0, y1 - y0); };
  const dim = (level, x0, x1, y0, y1) => { tone.fillStyle = `rgb(${level},${level},${level})`; tone.fillRect(x0, y0, x1 - x0, y1 - y0); };
  for (const [x0, x1, y0, y1] of trims) mask("#0F0", x0, x1, y0, y1);
  for (const [x0, x1, y0, y1] of posts) mask("#00F", x0, x1, y0, y1);
  for (const [x0, x1, y0, y1, level] of shade) dim(level, x0, x1, y0, y1);
  for (const y of lines) { dim(150, 0, wide, y - 0.012, y + 0.012); if (!y) dim(150, 0, wide, story - 0.012, story); }
  for (const { x0, x1, y0, y1, inner, look: { panes = 2, frame = 0.055, bar = 0.05, rail = 0, glassRail = 0, transom = 0, door = 0, arch = false, bare = false, open = false } } of holes) {
    // 창 아래 벽에 흘러내린 물때
    for (const x of [x0 + 0.04, x1 - 0.1]) dim(226, x, x + 0.06, Math.max(0, y0 - 0.9), y0);
    dim(170, x0 - 0.05, x1 + 0.05, y0 - 0.05, y0 - 0.015); // 창턱 아래의 가는 그늘
    dim(255, x0, x1, y0, y1);
    if (inner === GRILLE) {
      mask("#00F", x0, x1, y0, y1);
      for (let y = y0 + 0.05; y < y1 - 0.03; y += 0.085) dim(70, x0 + 0.04, x1 - 0.04, y, y + 0.045);
      continue;
    }
    if (open) { mask("#F00", x0, x1, y0, y1); continue; }
    if (bare) { mask("#F00", x0, x1, y0, y1); for (const y of [y0 + 0.55, y0 + 1.05]) mask("#00F", x0, x1, y, y + 0.03); continue; }
    mask("#00F", x0, x1, y0, y1);
    const free = door ? door + bar : 0, left = x0 + frame, right = x1 - frame, each = (right - left - free) / panes;
    if (door) { mask("#F00", left, left + door - 0.04, y0 + 0.1, y0 + 2.12); mask("#F00", left, left + door - 0.04, y0 + 2.2, y1 - frame); mask("#00F", left + door - 0.16, left + door - 0.12, y0 + 0.85, y0 + 1.35); }
    for (let k = 0; k < panes; k++) mask("#F00", left + free + k * each + (k ? bar / 2 : 0), left + free + (k + 1) * each - (k < panes - 1 ? bar / 2 : 0), y0 + frame, y1 - frame);
    if (transom) mask("#00F", x0, x1, y0 + transom - 0.025, y0 + transom + 0.025);
    if (glassRail) { mask("#A80052", left, right, y0 + frame, y0 + glassRail); mask("#00F", x0, x1, y0 + glassRail, y0 + glassRail + 0.045); }
    if (rail) { for (let x = x0 + 0.06; x < x1; x += 0.12) mask("#00F", x, x + 0.018, y0, y0 + rail); mask("#00F", x0, x1, y0 + rail, y0 + rail + 0.04); }
    if (arch) { // 위가 둥근 창
      look.fillStyle = "#000";
      const cx = (x0 + x1) / 2, r = (x1 - x0) / 2;
      look.beginPath(); look.moveTo(x0 - 0.02, y1 + 0.02); look.lineTo(x0 - 0.02, y1 - r); look.arc(cx, y1 - r, r, Math.PI, 0, true); look.lineTo(x1 + 0.02, y1 + 0.02); look.closePath(); look.fill();
    }
  }
}

function facadeSheets(anisotropy) {
  const WIDE = 1024 / tier.wall, TALL = 256 / tier.wall, names = Object.keys(ROWS), many = names.length, thin = tier.wall > 1, out = thin ? new Uint16Array(WIDE * TALL * many) : new Uint8Array(WIDE * TALL * 4 * many), // 휴대폰에서는 한 점을 네 비트씩만 담아 메모리를 반으로 줄인다. 유리와 띠의 자리라서 그걸로 넉넉하다
    bays = new Uint8Array(256 * many * 4).fill(255), holes = new Float32Array((HOLES * 2 + 1) * many * 4);
  const canvases = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = WIDE; c.height = TALL; return c; }), [look, tone] = canvases.map((c) => c.getContext("2d", { alpha: false, willReadFrequently: true }));
  names.forEach((name, j) => {
    const row = ROWS[name], base = j * WIDE * TALL * 4;
    drawRow(row, look, tone);
    const a = look.getImageData(0, 0, WIDE, TALL).data, b = tone.getImageData(0, 0, WIDE, TALL).data;
    if (thin) for (let i = 0, o = base / 4, to4 = (v) => (v + 8) / 17 | 0; i < a.length; i += 4) out[o++] = to4(a[i]) << 12 | to4(a[i + 1]) << 8 | to4(a[i + 2]) << 4 | to4(b[i]);
    else for (let i = 0; i < a.length; i += 4) { out[base + i] = a[i]; out[base + i + 1] = a[i + 1]; out[base + i + 2] = a[i + 2]; out[base + i + 3] = b[i]; }
    row.holes.forEach(({ x0, x1, y0, y1, inner, deep, look: { panes = 2, door = 0 } }, k) => {
      const at = (i) => (j * (HOLES * 2 + 1) + i) * 4;
      holes.set([x0, x1, y0, y1], at(k));
      holes.set([inner, deep, panes, door], at(k + HOLES));
      for (let i = Math.floor((x0 / row.wide) * 256); i <= Math.min(255, Math.floor((x1 / row.wide) * 256)); i++) bays[(j * 256 + i) * 4] = k;
    });
    holes.set([row.wide, row.story, row.low || (row.stone ? 1 : 0), row.dye || 0], (j * (HOLES * 2 + 1) + HOLES * 2) * 4);
  });
  for (const c of canvases) c.width = c.height = 1;
  const sheet = new DataArrayTexture(out, WIDE, TALL, many);
  sheet.format = RGBAFormat;
  if (thin) sheet.type = 1017; // three의 UnsignedShort4444Type. 줄인 three.js에는 이름이 없다
  sheet.wrapS = sheet.wrapT = RepeatWrapping;
  sheet.magFilter = LinearFilter;
  sheet.minFilter = LinearMipmapLinearFilter;
  sheet.generateMipmaps = true;
  sheet.anisotropy = anisotropy;
  sheet.needsUpdate = true;
  return { sheet: soon(sheet), bays: still(new DataTexture(bays, 256, many, RGBAFormat)), holes: still(new DataTexture(holes, HOLES * 2 + 1, many, RGBAFormat, FloatType)) };
}

export function facadeUniforms(renderer) {
  const { sheet, bays, holes } = facadeSheets(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  return { uFacade: { value: sheet }, uBays: { value: bays }, uHoles: { value: holes }, uPalette: { value: paletteSheet() } };
}

// ── 셰이더 ──────────────────────────────────────────────────

// 유리. behind는 안쪽의 색, pane은 유리의 방향, shine은 똑바로 볼 때 비치는 정도
export const PANE = /* glsl */ `
float glass = 0., shine = .16;
vec3 behind = vec3(0.), pane = vec3(0.), glassTint = vec3(1.), spill = vec3(0.);
vec3 withGlass(vec3 c, vec3 hit) {
  if (glass < .004) return c;
  vec3 v = normalize(vAt - cameraPosition), r = reflect(v, pane);
  if (shine < 0.) return mix(c, behind, glass); // 유리가 없는 트인 자리
  float f = shine + (1. - shine) * pow(1. - clamp(-dot(v, pane), 0., 1.), 5.);
  float seen = clamp(dot(hit, vec3(.333)) / max(dot(uSunColor, vec3(.333)) * max(dot(pane, uSun), .04), .02), 0., 1.);
  vec3 g = mix(behind, mirrored(r, vAt.y - vLook.w) * mix(vec3(1.), glassTint * 1.45, .45), f);
  g += uSunColor * seen * (pow(max(dot(r, uSun), 0.), 2600.) * 5. + pow(max(dot(r, uSun), 0.), 140.) * .05);
  return mix(c, g, glass);
}`;

export const INDOORS = /* glsl */ `
float within(vec2 p, vec4 r, float soft) {
  vec2 a = smoothstep(vec2(-soft), vec2(soft), p - r.xz), b = smoothstep(vec2(-soft), vec2(soft), r.yw - p);
  return a.x * a.y * b.x * b.y;
}
// 창마다 켜 둔 등의 빛깔과 세기. 꺼졌으면 0이다. 폭이 넓은 거실은 더 자주 켜져 있다
vec3 bulbOf(int inner, vec2 id, float wide) {
  float c = hash(id * 2.9 + 4.7), on = step(1. - min(uLit * (wide > 2.2 ? 1.2 : .94), .92), hash(id * 3.1 + .7));
  vec3 tone = c < .44 ? vec3(1., .765, .49) : c < .84 ? vec3(1., .87, .68) : vec3(.88, .95, 1.);
  if (inner == ${STAIR}) { on = step(.18, c); tone = vec3(1., .94, .83) * .75; }
  return tone * on * uNight * mix(.55, 1.2, hash(id * 4.3 + 1.9));
}
// 켜진 창에서 창틀과 둘레의 벽으로 새어 나온 빛
vec3 spilled(int inner, vec2 at, vec4 hole, vec3 lit) {
  if (inner != ${HOME}) return vec3(0.);
  float away = max(max(hole.z - at.y, at.y - hole.w), 0.), inward = smoothstep(-.05, .3, min(at.x - hole.x, hole.y - at.x));
  return lit * (away > 0. ? .13 * exp(-away * 5.5) * inward : .1);
}
// 창 안쪽. q는 창 안의 자리(0~1), size는 창의 크기(m), id는 창마다 다른 수, ray는 안쪽으로 가는 시선, foot은 화소 하나의 크기(m)
vec3 indoors(int inner, vec2 q, vec2 size, vec2 id, vec3 ray, float sun, float foot) {
  float a = hash(id), b = hash(id * 1.7 + 3.1), c = hash(id * 2.3 + 7.7), fine = 1. - smoothstep(.02, .09, foot);
  vec3 day = (uHorizon * .34 + uSunColor * .11 * sun) * (1. - uNight * .93);
  if (inner == ${OPEN}) { // 골조만 선 층: 바닥과 천장, 안쪽 기둥
    float deep = min(q.y > .5 ? .5 : .5, 1.), post = step(.86, fract(q.x * 2.3 + ray.x * .35));
    return mix(vec3(.10, .098, .092), vec3(.25, .245, .235), post * .6 + (1. - q.y) * .25) * (uHorizon * .55 + .02) * (1. - uNight * .9);
  }
  if (inner == ${SHOP}) { // 가게: 안이 들여다보인다
    vec3 to = 1. / (abs(ray) + 1e-4), at = vec3(q * size, 0.), room = vec3(size.x, size.y + .5, 6.);
    float tx = (ray.x > 0. ? room.x - at.x : at.x) * to.x, ty = (ray.y > 0. ? room.y - at.y : at.y) * to.y, tz = room.z * to.z, t = min(min(tx, ty), tz);
    vec3 hit = at + ray * t;
    vec3 wall = mix(vec3(.56, .54, .50), mix(vec3(.36, .27, .19), vec3(.46, .48, .49), step(.5, b)), step(.4, a));
    vec3 k;
    if (t == ty) k = ray.y > 0. ? vec3(.85) + step(abs(fract(hit.x / 1.6) - .5), .07) * step(fract(hit.z / 2.), .62) * 1.6 : mix(vec3(.46, .42, .37), vec3(.55), step(.5, c)) * (.85 + .15 * step(.5, fract(hit.x / .6)));
    else { // 선반과 물건
      vec2 s = t == tz ? vec2(hit.x, hit.y) : vec2(hit.z, hit.y), cell = floor(s / vec2(.17, .38));
      float r = hash(cell * 1.3 + id), goods = step(hit.y, 1.9) * step(.12, fract(s.y / .38)) * step(fract(s.y / .38), .5 + .45 * hash(cell + 9.)) * step(.2, r) * step(.3, a);
      vec3 tone = r < .4 ? vec3(.48, .46, .42) : r < .55 ? vec3(.40, .08, .05) : r < .68 ? vec3(.50, .34, .08) : r < .8 ? vec3(.08, .16, .30) : r < .9 ? vec3(.10, .22, .10) : vec3(.05);
      k = mix(wall, mix(vec3(.24, .21, .18), tone, fine), goods);
    }
    float busy = mix(1., step(hash(id * 1.3 + 2.), .15 + uLit * 1.1), uNight);
    return k * (mix(vec3(1., .86, .68), vec3(.95, .98, 1.), step(.45, c)) * mix(.24, .8, uNight) * busy + day * .7 * exp(-hit.z * .55));
  }
  if (inner == ${STAINED}) {
    vec2 cell = floor(q * size / vec2(.22, .3));
    vec3 tone = .5 + .5 * cos(6.283 * (hash(cell) + vec3(0., .33, .67)));
    return mix(vec3(.05, .045, .06), tone * tone, .45) * (day * .5 + vec3(1., .82, .6) * uNight * .5);
  }
  if (inner == ${WORK} || inner == ${CLASS}) { // 사무실과 교실: 천장에 줄지은 등, 책상, 반쯤 내린 가리개
    vec2 team = vec2(floor(id.x / 3.), id.y); // 창 몇 칸이 한 사무실이다
    float shade = step(1. - .55 * b * step(.45, a), q.y), high = max(size.y + .25, 2.7), t = min((ray.y > 0. ? high - q.y * size.y - .15 : q.y * size.y + .1) / max(abs(ray.y), 1e-3), 8. / ray.z);
    vec3 hit = vec3(q * size, 0.) + ray * t, k = hit.z > 7.9 ? mix(vec3(.62, .60, .56), vec3(.30, .26, .22), step(hit.y, 1.1 + .8 * hash(vec2(floor(hit.x / 1.7), id.y)))) : ray.y > 0. ? vec3(.78) : mix(vec3(.20, .20, .21), vec3(.44, .38, .30), step(.45, hash(floor(hit.xz / vec2(1.6, 1.9)) + id.y)));
    float lights = step(0., ray.y) * step(hit.z, 7.9) * smoothstep(.1, .05, abs(fract(hit.z / 2.2) - .5)) * step(abs(fract(hit.x / 1.6) - .5), .38), busy = step(hash(team * 1.9 + .3), uLit * (inner == ${CLASS} ? .14 : .7)) * mix(.5, 1.15, hash(team + 4.));
    vec3 cool = mix(vec3(1., .85, .64), vec3(.88, .95, 1.), step(.35, hash(vec2(id.y, 6.)))) * busy * uNight;
    vec3 seen = k * (day * (exp(-hit.z * .45) + .1) + .02 + cool * .75) + lights * (cool * 2.4 + .16 * (1. - uNight));
    return mix(seen, vec3(.62, .62, .59) * (day * 1.1 + cool * .5), shade * .85);
  }
  // 집: 창 하나가 방 하나다. 천장의 등이 벽과 천장을 비추고, 그 앞에 커튼이나 블라인드가 드리운다
  float side = .3 + .8 * b, high = max(size.y + .2, 2.3);
  vec3 lit = bulbOf(inner, id, size.x), room = vec3(size.x + side + .7, high, inner == ${STAIR} ? 1.5 : 2.7 + 1.6 * c), at = vec3(q.x * size.x + side, q.y * size.y + high - size.y - .1, 0.);
  vec3 way = step(0., ray), to = (room * way - at) / (ray + (way * 2. - 1.) * 1e-4);
  float t = min(to.x, min(to.y, to.z)), lamp = 0.;
  vec3 hit = at + ray * t, d = hit - room * vec3(.5, 1., .5), k = b < .6 ? vec3(.80, .765, .70) : vec3(.66, .67, .67); // 벽지
  float bright = 1. / (.55 + .2 * dot(d, d));
  if (t == to.y && ray.y > 0.) { // 천장과 네모난 등
    vec2 e = abs(d.xz) - vec2(.34 + .4 * a, .3);
    lamp = smoothstep(.08, -.03, max(e.x, e.y));
    k = vec3(.86, .85, .82);
    bright = .34 + .8 * exp(-.45 * dot(d.xz, d.xz));
  } else if (t == to.y) k = vec3(.42, .30, .19); // 마루
  else if (inner != ${STAIR}) { // 벽에 붙인 가구와 액자
    float s = hash(vec2(floor((t == to.z ? hit.x : hit.z + 7.) / .85), id.x + id.y)), tall = s * s * 2.1;
    k = mix(k, mix(vec3(.34, .23, .14), vec3(.60, .58, .55), step(.6, fract(s * 13.))) * (.5 + s), smoothstep(.03, -.03, hit.y - tall));
  }
  vec3 seen = k * (day * (1.1 * exp(-hit.z * .8) + .07) + .02) + lit * (k * bright * 1.3 + lamp * 3.4);
  if (inner == ${STAIR}) return seen;
  if (uNight > .01 && lit.r < .001) { // 불 꺼진 방: 열린 문으로 새어 든 빛과 텔레비전
    float s = hash(id * 5.7 + 2.2);
    seen += k * uNight * (s < .2 ? vec3(.10, .07, .04) * (1. - q.y * .5) : s > .9 ? vec3(.07, .13, .26) * (.75 + .25 * sin(uTime * (1.7 + b) + 2. * sin(uTime * 3.1))) : vec3(.008, .010, .014));
  }
  float edge = min(q.x, 1. - q.x) * size.x, along = q.x * size.x, fold = mix(1., .78 + .22 * sin(along * (24. + 9. * c) + a * 9. + 1.6 * sin(along * 6.3)), fine), cover = 0., soft = 0.;
  if (a < .36) { cover = mix(.58, .86, c); soft = fold * (.42 + .62 * smoothstep(-.15, 1.05, q.y)); } // 속이 비치는 커튼을 다 쳤다
  else if (a < .56) { cover = smoothstep(-.006, .006, q.y - .9 * b) * .97; soft = mix(.72, .48 + .5 * step(.36, fract(q.y * size.y / .055)), fine) * (.5 + .45 * q.y); } // 블라인드
  else { cover = smoothstep(.03, 0., edge - .1 - .34 * b) * .97; soft = fold * .36; } // 두꺼운 커튼을 양옆으로 걷었다
  vec3 linen = b < .6 ? vec3(.78, .75, .69) : c < .5 ? vec3(.64, .58, .49) : vec3(.54, .57, .60);
  return mix(seen, linen * (day * fold + lit * soft * 1.3), cover);
}`;

export const FACADE_HEAD = /* glsl */ `
${MATTER_GLSL}
${PANE}
uniform sampler2DArray uFacade;
uniform sampler2D uBays, uHoles, uPalette;
${INDOORS}
// 필로티 안: 콘크리트 천장과 뒷벽, 세워 둔 차의 앞모습. 차는 1.1m 안쪽에 선 판이다
vec3 garage(vec2 q, vec2 size, vec2 id, vec3 ray, float foot) {
  vec3 at = vec3(q * size, 0.), to = vec3(0.);
  float tz = 5.6 / ray.z, ty = (ray.y > 0. ? size.y + .25 - at.y : at.y) / max(abs(ray.y), 1e-3), t = min(tz, ty), lamp = step(.4, hash(id + 5.1)) * uNight;
  vec3 hit = at + ray * t, k = tz < ty ? mix(vec3(.30, .29, .27), vec3(.16, .155, .15), step(.93, fract(hit.x / 2.6 + .1))) : ray.y > 0. ? vec3(.42, .41, .39) : vec3(.17, .168, .16);
  vec3 day = uHorizon * .5 * (1. - uNight * .94), glow = vec3(1., .9, .72) * lamp;
  vec3 c = k * (day * (exp(-hit.z * .42) + .06) + glow * .5 / (.6 + .12 * dot(hit - vec3(size.x * .5, size.y, 2.4), hit - vec3(size.x * .5, size.y, 2.4))));
  vec3 p = at + ray * (1.1 / ray.z);
  float n = floor(p.x / 2.46), r = hash(vec2(n, 3.) + id), u = abs(p.x - (n + .5) * 2.46 - (r - .5) * .16), soft = .012 + foot;
  if (r > .42 && p.y < 2. && n >= 0. && n < 2.) {
    float tone = hash(vec2(n, 8.) + id), tall = 1.42 + .22 * step(.6, tone), body = smoothstep(soft, -soft, max(u - .91, max(.2 - p.y, p.y - .98))), cab = smoothstep(soft, -soft, max(u - (.84 - max(p.y - .95, 0.) * .3), max(.95 - p.y, p.y - tall + u * u * .09)));
    float wheel = smoothstep(soft, -soft, max(abs(u - .74) - .11, p.y - .34));
    vec3 paint = tone < .34 ? vec3(.46, .46, .45) : tone < .56 ? vec3(.025) : tone < .8 ? vec3(.14, .143, .147) : tone < .9 ? vec3(.05, .08, .16) : vec3(.24, .03, .025);
    paint *= .75 + .5 * smoothstep(.2, 1., p.y);
    paint = mix(paint, vec3(.02), smoothstep(soft, -soft, max(u - .5, abs(p.y - .56) - .1))); // 앞 그릴
    paint = mix(paint, vec3(.40, .41, .41), smoothstep(soft, -soft, max(abs(u - .7) - .15, abs(p.y - .72) - .06))); // 등
    paint = mix(paint, vec3(.36), smoothstep(soft, -soft, max(u - .26, abs(p.y - .4) - .055))); // 번호판
    vec3 pane = mix(vec3(.03, .036, .042), vec3(.12, .15, .18), smoothstep(1., tall, p.y));
    paint = mix(paint, pane, cab * smoothstep(soft, -soft, max(u - (.77 - max(p.y - .95, 0.) * .3), max(1. - p.y, p.y - tall + .06 + u * u * .09))));
    c = mix(c, vec3(.012), wheel);
    c = mix(c, paint * (day * .62 + glow * .35 + .004), max(body, cab));
  }
  return c;
}`;

export const FACADE_COLOR = /* glsl */ `
int code = int(vLook.x + .5), row = code & ${SHADE - 1};
float corners = floor(vLook.z * .5), seed = vLook.z - corners * 2.;
ivec2 pal = ivec2(0, int(vLook.y + .5));
vec4 wallP = texelFetch(uPalette, pal, 0), trimP = texelFetch(uPalette, pal + ivec2(1, 0), 0), frameP = texelFetch(uPalette, pal + ivec2(2, 0), 0), stoneP = texelFetch(uPalette, pal + ivec2(3, 0), 0), wearP = texelFetch(uPalette, pal + ivec2(4, 0), 0);
int dyed = code / ${SHADE}, bulb = dyed < ${HAT} ? -1 : (dyed - ${HAT}) % ${HATS.length}; // HAT부터는 밤에 켜지는 조명의 빛깔(tour-glow.js의 HUE)까지 담은 번호다
if (bulb >= 0) dyed = dyed < ${HAT + HATS.length} ? 0 : ${DARK};
if (dyed > 0) wallP = texelFetch(uPalette, pal + ivec2(dyed, 0), 0);
bool homely = wearP.w < -.5; // 멀리서 보는 아파트. 가까이에서 보는 벽(tour-tower.js)과 같은 셈으로 칠한다
vec3 face = normalize(vFace), along = vec3(face.z, 0., -face.x), toward = vAt - cameraPosition;
float far = length(toward), rise = vAt.y - vLook.w;
toward /= far;
pane = face;
shine = wearP.y;
glassTint = texelFetch(uPalette, pal + ivec2(5, 0), 0).rgb;
vec2 m = row == ${ROOF} ? vec2(vAt.x, -vAt.z) : vec2(dot(vAt, along), vAt.y), mx = dFdx(m), my = dFdy(m);
float foot = max(length(mx), length(my)), fine = 1. - smoothstep(.06, .4, foot);
vec4 base = wallP, t = vec4(0., 0., 0., 1.);
if (row == ${ROOF}) {
  if (homely) base.rgb = wearP.z > .5 ? vec3(${hex("#6F9A82").map((v) => v.toFixed(4))}) : vec3(${hex("#A9A9A4").map((v) => v.toFixed(4))});
  else if (wearP.w < .5) base.rgb = seed < .62 && wearP.z > .5 ? mix(vec3(.15, .29, .20), vec3(.21, .33, .27), hash(vec2(seed, 2.))) : mix(vec3(.36, .35, .33), vec3(.25, .245, .235), hash(vec2(seed, 5.))); // 오래된 건물은 초록 방수칠
  else base.rgb *= .84 + .3 * hash(vec2(seed, 7.));
  base.a = ${concrete.toFixed(1)};
} else if (row == ${STONE} || row < ${ROOF} && vWall.y < 0.) base = stoneP;
else if (row == ${TRIM}) t.g = 1.;
else if (row < ${ROOF}) {
  vec4 spec = texelFetch(uHoles, ivec2(${HOLES * 2}, row), 0);
  if (spec.z > .5 && (spec.z < 1.5 || vWall.y < spec.z)) base = stoneP;
  if (spec.w > .5) trimP = texelFetch(uPalette, pal + ivec2(int(spec.w + .5), 0), 0);
  float flip = mod(floor(vWall.x), 2.) > .5 ? -1. : 1.;
  vec2 f = fract(vWall.xy), px = dFdx(vWall.xy), py = dFdy(vWall.xy), cell = floor(vWall.xy);
  if (flip < 0.) f.x = 1. - f.x;
  px.y = -px.y; py.y = -py.y;
  vec2 at = f * spec.xy, ray = vec2(dot(toward, along) * flip, toward.y) / max(-dot(toward, face), .1);
  t = textureGrad(uFacade, vec3(f.x, 1. - f.y, float(row)), px, py);
  int bay = int(texelFetch(uBays, ivec2(int(f.x * 256.), row), 0).r * 255. + .5);
  if (bay < ${HOLES}) {
    vec4 hole = texelFetch(uHoles, ivec2(bay, row), 0), kind = texelFetch(uHoles, ivec2(bay + ${HOLES}, row), 0);
    vec2 size = hole.yw - hole.xz, q = clamp((at - hole.xz) / size, 0., 1.), id = vec2(cell.x * 16. + float(bay), cell.y) + seed * 91.;
    float close = 1. - smoothstep(.03, .085, foot), sun = 1., deep = kind.y, turn = kind.w > 0. && at.x < hole.x + kind.w ? 9. : floor(q.x * kind.z);
    vec3 toSun = vec3(dot(uSun, along) * flip, uSun.y, max(dot(uSun, face), .05));
    spill = spilled(int(kind.x + .5), at, hole, bulbOf(int(kind.x + .5), id, size.x));
    if (close > 0. && at.x > hole.x && at.x < hole.y && at.y > hole.z && at.y < hole.w) {
      vec2 g = at + ray * deep;
      if (g.x > hole.x && g.x < hole.y && g.y > hole.z && g.y < hole.w) { // 시선이 유리에 닿는다
        t = mix(t, textureGrad(uFacade, vec3(g.x / spec.x, 1. - g.y / spec.y, float(row)), px, py), close);
        sun = mix(1., within(g + toSun.xy / toSun.z * deep, hole, .012), close);
        q = mix(q, (g - hole.xz) / size, close);
        vec2 e = min(g - hole.xz, hole.yw - g);
        open = mix(1., .55 + .45 * smoothstep(0., .35, min(e.x, hole.w - g.y)), close);
        sunny = sun;
        turn = kind.w > 0. && g.x < hole.x + kind.w ? 9. : floor(q.x * kind.z);
      } else { // 창틀 옆면
        vec2 to = vec2(ray.x > 0. ? hole.y - at.x : at.x - hole.x, ray.y > 0. ? hole.w - at.y : at.y - hole.z) / max(abs(ray), vec2(1e-4));
        float reach = min(to.x, to.y);
        vec2 r = at + ray * reach;
        bent = to.x < to.y ? along * flip * -sign(ray.x) : vec3(0., -sign(ray.y), 0.);
        spill *= mix(1., 4., close);
        t = mix(t, vec4(0., 0., 0., .92), close);
        sunny = mix(1., within(r + toSun.xy / toSun.z * reach + vec2(0., .001), hole + vec4(-.02, .02, -.02, .02), .012), close);
        open = .72;
      }
    }
    if (t.r > .003) {
      vec3 look = vec3(dot(toward, along) * flip, toward.y, max(-dot(toward, face), .02));
      bool below = kind.x > ${GARAGE}. - .5;
      behind = below ? garage(q, size, id, look, foot) : indoors(int(kind.x + .5), q, size, id, look, sun, foot);
      if (below) shine = -1.;
      if (homely) behind *= mix(glassTint * glassTint * 1.3, vec3(mix(.45, .8, smoothstep(.03, .2, glassTint.g))), .75 * uNight); // 낮에는 색유리를 두 번 지나온 빛이라 어둡다
      // 유리마다 아주 조금씩 다르게 기울어 비친 풍경이 조각난다
      vec2 lean = vec2(hash(id + turn * 3.7), hash(id * 1.9 + turn)) - .5;
      pane = normalize(face + along * (lean.x * .022 + (fract(q.x * kind.z) - .5) * .007) + vec3(0., lean.y * .014 + (q.y - .5) * .006, 0.));
    }
  }
}
glass = t.r;
vec3 skin = base.rgb;
float bare = 1. - t.r, grit = 1.;
if (fine > 0.) {
  int k = int((t.g > .5 ? trimP.a : base.a) + .5), cut = k - ${SLAB - 1};
  if (cut > 0) k = ${concrete};
  Skin s = skinOf(k, m, mx, my);
  float strong = k == ${plaster} || k == ${concrete} ? .75 : 1.;
  vec3 print = mix(vec3(1.), patternOf(k, s.color), fine * strong);
  if (k == ${brown} || k == ${red}) { // 벽돌 사진의 얼룩덜룩한 빛깔을 눌러, 회색과 상아색 벽돌이 푸르거나 붉게 뜨지 않게 한다
    vec3 tint = t.g > .5 ? trimP.rgb : base.rgb;
    float most = max(tint.r, max(tint.g, tint.b));
    print = mix(vec3(dot(print, vec3(.3, .5, .2))), print, .42 * smoothstep(.12, .6, 1. - min(tint.r, min(tint.g, tint.b)) / max(most, .01)));
  }
  skin *= print;
  trimP.rgb *= print;
  if (cut > 0) { // 돌 판과 타일: 한 장마다 빛깔이 조금씩 다르고 사이에 줄눈이 있다
    vec2 size = cut == 1 ? vec2(1.12, .58) : vec2(.62, .31), at = vec2(m.x, rise) / size, wide = (abs(mx) + abs(my)) / size;
    float near = smoothstep(.75, .2, max(wide.x, wide.y)), seam = cut == 1 ? .009 : .012;
    skin *= mix(1., (.93 + .14 * hash(floor(at) + seed * 7.)) * (1. - (cut == 1 ? .36 : .3) * (1. - band(at.x, seam, 1. - seam, wide.x) * band(at.y, seam * 1.9, 1. - seam * 1.9, wide.y))), near);
  }
  if (row != ${ROOF} && dot(bent, bent) < .5) bent = normalize(face + (along * s.slope.x + vec3(0., 1., 0.) * s.slope.y) * fine * .8 * (1. - t.b));
}
skin = (skin * max(bare - t.g - t.b, 0.) + trimP.rgb * t.g + frameP.rgb * t.b) / max(bare, .02) * mix(1., t.a, .9);
// 비바람 자국: 위에서 아래로 흐른 줄무늬와 넓은 얼룩
vec2 run = row == ${ROOF} ? vec2(.09, .083) : vec2(.31, .011); // 옥상에서는 흐르지 않고 고였다 마른다
float streak = texture2D(uNoise, m * run + vec2(0., seed)).r * .6 + texture2D(uNoise, m * (row == ${ROOF} ? vec2(.37) : vec2(1.3, .03))).g * .4, blot = texture2D(uNoise, m * .023 + seed).b;
skin *= 1. - wearP.x * (.42 * smoothstep(.45, .85, streak) + .22 * smoothstep(.4, .8, blot)) * (row == ${ROOF} && !homely ? mix(1.5, .45 + 1.1 * hash(vec2(seed, 9.)), wearP.w) : 1.) * (1. - t.b * .7);
skin *= .96 + .08 * hash(vec2(seed, 4.4));
if (row != ${ROOF}) {
  open *= mix(.5, 1., smoothstep(-.3, 7., rise));
  if (corners == 1. || corners == 3.) open *= mix(.5, 1., smoothstep(0., 3.6, vWall.z));
  if (corners > 1.5) open *= mix(.5, 1., smoothstep(0., 3.6, vWall.w - vWall.z));
}
if (bulb >= 0) { // 옥탑의 지붕 밑에서 벽을 비추는 조명(tour-glow.js의 hat)
  const vec3 HUES[${HATS.length}] = vec3[${HATS.length}](${HATS.map((v) => `vec3(${hex(HUE[v]).map((c) => c.toFixed(3))})`).join(", ")});
  spill = HUES[bulb] * uNight * (.16 + 1.5 * vWall.y * vWall.y) * (dyed > 0 ? 2.4 : 1.);
}
if (homely) skin *= 1.25;
diffuseColor.rgb = skin;`;

export const FACADE_LIGHT = `if (homely) outgoingLight += diffuseColor.rgb * diffuseColor.g * open * uHorizon * .32 * (1. - uNight); // 흰 벽끼리 주고받는 빛
outgoingLight = withGlass(outgoingLight + diffuseColor.rgb * spill, sunHit);`;
