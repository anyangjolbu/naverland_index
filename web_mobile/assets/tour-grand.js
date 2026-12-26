// 3D 임장의 큰 건물(백화점, 공연장, 경기장, 궁궐, 마천루)의 겉면. 그림 없이 셰이더로만 그려서 아무리 많이 세워도 그래픽 메모리는 거의 점의 수만큼만 든다.
// 겉감 하나는 표의 한 줄이다: 벽의 재질과 판의 크기, 창 한 칸의 크기와 깊이와 창살, 유리의 빛깔, 줄무늬.
// 점의 aWall은 [벽 따라 m, 위로 m, 창이 몇 칸, 몇 층], aLook은 [겉감, 건물마다 다른 수, 땅의 높이, 그늘]이다. 칸 밖은 창 없는 벽이 된다.
// 건물의 모양은 tour-mason.js로 쌓고, 어디에 무엇을 세우는지는 tour-sites.js에 적는다.
import { DataTexture, FloatType, MeshLambertMaterial, RGBAFormat } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261226inside7";
import { still } from "./tour-cell.js?v=20261226inside7";
import { INDOORS, PANE } from "./tour-facade.js?v=20261226inside7";
import { hex, MATTER, matter, MATTER_GLSL } from "./tour-matter.js?v=20261226inside7";
import { PILE_FRAGMENT, PILE_HEAD, PILE_VERTEX } from "./tour-world.js?v=20261226inside7";

const HOME = 0, SHOP = 2, WORK = 3, HALL = 8; // 창 안쪽. HALL은 밤에 환한 로비
const STONE = -1, METAL = -2, PAINT = -3, COPPER = -4, CAST = -5; // 그림을 쓰지 않는 벽: 화강석, 금속판, 칠, 녹슨 동판, 노출 콘크리트
const LINE = 1, POST = 2, TILE = 3, SLAT = 4, POSTER = 5, DOTS = 6, SEAM = 7, SCREEN = 8, BRACKET = 9, LATTICE = 10, BEAM = 11, GLINT = 12; // 덧무늬: 가로줄, 세로줄, 기와, 가로살, 걸개그림, 뚫린 구멍, 거멀접기, 움직이는 전광판, 공포, 문살, 창방의 단청

// wall 벽의 색, made 재질, cell 창 한 칸 [폭, 높이], hole 창 [왼쪽, 오른쪽, 아래, 위], deep 들어간 깊이, inner 안쪽, panes 창살로 나눈 칸 [가로, 세로], bar 창살, rim 창틀의 두께,
// frame 창틀의 색, shine 유리가 비치는 정도, tint 유리의 빛깔, lit 밤에 안이 환한 정도, joint 판 [폭, 높이, 줄눈, 엇갈림], gloss 벽의 윤, wear 때, groove 줄눈의 밝기, lean 유리마다 기운 정도,
// flood 밤에 벽을 비추는 조명의 세기(0보다 작으면 땅에서 위로 비춘 빛이라 높이 갈수록 옅다), extra 덧무늬 [갈래, 색, 시작, 끝, 되풀이]
const RECIPES = {
  // ── 신세계백화점 강남점과 센트럴시티
  ssgStone: { wall: "#B39C94", made: STONE, joint: [1.5, 0.75, 0.02, 0.5], gloss: 0.12, wear: 0.35, groove: 0.7, extra: [LINE, "#CFC0B8", 0, 0.12, 5.1] },
  ssgTop: { wall: "#B39C94", made: STONE, cell: [3.35, 5.1], hole: [0.72, 2.63, 1.1, 4.1], deep: 0.7, inner: WORK, panes: [1, 2], bar: 0.07, rim: 0.08, frame: "#4A3B36", lit: 0.9, joint: [1.5, 0.75, 0.02, 0.5], gloss: 0.12, wear: 0.3, groove: 0.7 },
  ssgShop: { wall: "#B39C94", made: STONE, cell: [6, 5.1], hole: [0.7, 5.3, 0.45, 4.1], deep: 0.35, inner: SHOP, panes: [2, 1], bar: 0.06, rim: 0.12, frame: "#2B2522", shine: 0.08, lit: 0.5, joint: [1.5, 0.75, 0.02, 0.5], gloss: 0.15, wear: 0.3, groove: 0.7 },
  ssgWindow: { wall: "#2B2522", made: METAL, cell: [2.3, 2.4], hole: [0.1, 2.2, 0.1, 2.3], deep: 0.2, inner: SHOP, rim: 0.04, frame: "#1F1B19", shine: 0.07, lit: 0.6 },
  ssgSlot: { wall: "#7F868B", made: METAL, cell: [2.4, 2.55], hole: [0.03, 2.37, 0.2, 2.53], deep: 0.1, inner: WORK, panes: [1, 1], rim: 0.03, frame: "#8D949A", shine: 0.2, tint: "#4F7C98", lit: 0.12, gloss: 0.5, lean: 1 },
  ssgBay: { wall: "#A9B9C0", made: METAL, cell: [1.7, 2.55], hole: [0.04, 1.66, 0.06, 2.49], deep: 0.05, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#C5D0D4", shine: 0.38, tint: "#93C3D6", lit: 0.25, gloss: 0.5, lean: 0.5 },
  cityStone: { wall: "#A39B90", made: STONE, joint: [1.8, 0.6, 0.018, 0.5], gloss: 0.12, wear: 0.4, groove: 0.75, extra: [LINE, "#B79F90", 0, 0.1, 5.1] },
  cityWindow: { wall: "#A39B90", made: STONE, cell: [5.1, 5.1], hole: [1.5, 3.6, 0.9, 3.7], deep: 0.45, inner: WORK, panes: [2, 2], bar: 0.06, rim: 0.07, frame: "#3B4247", shine: 0.2, tint: "#7E97A6", lit: 0.25, joint: [1.8, 0.6, 0.018, 0.5], gloss: 0.12, wear: 0.4, groove: 0.75, extra: [LINE, "#B79F90", 0, 0.1, 5.1] },
  cityDark: { wall: "#30363A", made: METAL, cell: [1.6, 1.7], hole: [0.05, 1.55, 0.05, 1.65], deep: 0.12, inner: WORK, panes: [1, 1], rim: 0.03, frame: "#4B5358", shine: 0.2, tint: "#4C6270", lit: 0.2, gloss: 0.5, lean: 1 },
  cityBox: { wall: "#C2D2D8", made: METAL, joint: [1.55, 2.6, 0.02, 0], gloss: 0.62, wear: 0.12, groove: 0.62, lean: 1, extra: [LINE, "#E3ECEE", 0, 0.16, 2.6] },
  cityStrip: { wall: "#C2D2D8", made: METAL, cell: [1.55, 5.2], hole: [0.03, 1.52, 1.5, 3.4], deep: 0.12, inner: WORK, panes: [1, 1], rim: 0.03, frame: "#73828A", shine: 0.2, tint: "#8FAAB6", lit: 0.8, joint: [1.55, 2.6, 0.02, 0], gloss: 0.62, wear: 0.12, groove: 0.62, lean: 1 },
  jwFloor: { wall: "#DCDDDA", made: METAL, cell: [3, 3.24], hole: [0, 3, 1.42, 3.2], deep: 0.12, inner: HOME, panes: [2, 1], bar: 0.06, rim: 0.05, frame: "#5F6B74", shine: 0.3, tint: "#6F90A8", joint: [1.5, 1.42, 0.014, 0], gloss: 0.3, wear: 0.25, groove: 0.7, lean: 0.6 },
  jwCrown: { wall: "#DCDDDA", made: METAL, joint: [1.5, 1.2, 0.016, 0], gloss: 0.3, wear: 0.25, groove: 0.7 },
  louver: { wall: "#4A5056", made: METAL, gloss: 0.3, extra: [SLAT, "#1C2023", 0, 0, 0.32] },
  terrace: { wall: "#7B4A3C", made: MATTER.block, wear: 0.3 },
  deckRoof: { wall: "#8B8A85", made: MATTER.concrete, joint: [4.5, 4.5, 0.02, 0], wear: 0.6, groove: 0.7 },
  roof: { wall: "#77766F", made: MATTER.concrete, joint: [3, 3, 0.014, 0], wear: 0.7, groove: 0.8 },
  roofGreen: { wall: "#3F6F55", made: MATTER.concrete, wear: 0.7 },
  dark: { wall: "#26282A", made: PAINT, wear: 0.2 },
  busBay: { wall: "#C4BCAE", made: MATTER.concrete, cell: [9, 6], hole: [0.7, 8.6, 0, 4.6], deep: 3, inner: HALL, panes: [4, 2], bar: 0.06, rim: 0.05, frame: "#59646A", shine: 0.08, lit: 0.7, wear: 0.5 },
  door: { wall: "#33393C", made: METAL, cell: [2.2, 4.2], hole: [0.03, 2.17, 0, 4.05], deep: 0.06, inner: HALL, panes: [2, 1], bar: 0.07, rim: 0.05, frame: "#A9AEB0", shine: 0.1, tint: "#9FB3BA", lit: 0.9, gloss: 0.4 },
  clear: { wall: "#C8D2D4", made: METAL, cell: [1.8, 1.8], hole: [0.04, 1.76, 0.04, 1.76], deep: 0.03, inner: HALL, panes: [1, 1], rim: 0.01, frame: "#D9E0E1", shine: 0.3, tint: "#BFD6D8", lit: 0.35, gloss: 0.5 },
  poster: { wall: "#E9E4DB", made: PAINT, extra: [POSTER, "#B02330", 0, 0, 1] },

  // ── 서울고속버스터미널
  expBand: { wall: "#CFC5B8", made: MATTER.plaster, joint: [6, 3, 0.02, 0], wear: 0.75, groove: 0.85 },
  expBrown: { wall: "#A4705F", made: MATTER.plaster, joint: [6, 3, 0.02, 0], wear: 0.55, groove: 0.85 },
  expWhite: { wall: "#E4E1DA", made: MATTER.plaster, wear: 0.4 },
  expRoof: { wall: "#8E867B", made: MATTER.concrete, wear: 0.7 },
  expGlass: { wall: "#B9AFA3", made: MATTER.plaster, cell: [5.6, 3.4], hole: [0.35, 5.25, 0.5, 2.7], deep: 0.7, inner: WORK, panes: [4, 2], bar: 0.06, rim: 0.05, frame: "#4B5054", shine: 0.16, lit: 0.45, wear: 0.7 },

  // ── 여러 건물이 나눠 쓰는 것
  hallGlass: { wall: "#4A5257", made: METAL, cell: [3, 4.6], hole: [0.05, 2.95, 0.04, 4.5], deep: 0.12, inner: HALL, panes: [2, 1], bar: 0.06, rim: 0.05, frame: "#59636A", shine: 0.16, tint: "#A8BCC4", lit: 0.7, gloss: 0.4 },

  // ── 강남대로와 테헤란로
  ssGlass: { wall: "#6C8CA6", made: METAL, cell: [1.5, 4.2], hole: [0.04, 1.46, 0.3, 4.16], deep: 0.08, inner: WORK, rim: 0.02, frame: "#87A5BC", shine: 0.42, tint: "#4F8AC2", lit: 0.05, gloss: 0.5, wear: 0.05, lean: 0.8 },
  ssPod: { wall: "#93B0A8", made: METAL, cell: [3, 3.4], hole: [0.04, 2.96, 0.04, 3.36], deep: 0.06, inner: WORK, rim: 0.02, frame: "#A9C2BA", shine: 0.36, tint: "#8DB8AC", lit: 0.12, gloss: 0.5, wear: 0.1, lean: 1 },
  ssRoof: { wall: "#8FA39C", made: METAL, joint: [3, 3, 0.03, 0], gloss: 0.4, wear: 0.4 },
  gtGlass: { wall: "#7D97AB", made: METAL, cell: [1.5, 1.3], hole: [0, 1.5, 0.09, 1.3], deep: 0.16, inner: WORK, rim: 0, frame: "#5B7488", shine: 0.22, tint: "#2F5F92", lit: 0.05, gloss: 0.5, wear: 0.05, lean: 0.5 },
  gtBase: { wall: "#33414C", made: METAL, cell: [2.4, 4.2], hole: [0.06, 2.34, 0.5, 4.1], deep: 0.12, inner: SHOP, rim: 0.03, frame: "#5C6A74", shine: 0.24, tint: "#6C8CA2", lit: 0.6, gloss: 0.5 },
  botta: { wall: "#8F6152", made: MATTER.brown, joint: [60, 1.05, 0.05, 0], wear: 0.35, groove: 0.62 },
  bottaSlit: { wall: "#8F6152", made: MATTER.brown, cell: [3.1, 2.1], hole: [0, 3.1, 1.05, 1.86], deep: 0.7, inner: WORK, rim: 0.03, frame: "#2A2220", shine: 0.16, tint: "#7C8488", lit: 0.1, joint: [60, 1.05, 0.05, 0], wear: 0.35, groove: 0.62 },
  bottaSlot: { wall: "#2B2523", made: METAL, cell: [1.6, 4.2], hole: [0.1, 1.5, 0.3, 4.1], deep: 0.1, inner: WORK, rim: 0.03, frame: "#3B3330", shine: 0.25, tint: "#6D7F88", lit: 0.6 },
  bottaWell: { wall: "#8F6152", made: MATTER.brown, cell: [3.4, 4.2], hole: [0.5, 2.9, 0.5, 3.6], deep: 0.4, inner: WORK, panes: [2, 2], rim: 0.06, frame: "#C9C2B6", shine: 0.2, lit: 0.5, wear: 0.3 },
  bottaCore: { wall: "#39444A", made: METAL, cell: [1.75, 4.2], hole: [0.06, 1.69, 0.5, 4.1], deep: 0.1, inner: WORK, rim: 0.03, frame: "#54626A", shine: 0.3, tint: "#5F8296", lit: 0.25, gloss: 0.5 },
  monaco: { wall: "#9FBDD2", made: METAL, cell: [1.6, 3.2], hole: [0.1, 1.5, 0.35, 3.02], deep: 0.25, inner: HOME, rim: 0.05, frame: "#8FA9BA", shine: 0.4, tint: "#5C9AD0", lit: 0.04, gloss: 0.5, wear: 0.08, lean: 1 },
  monacoIn: { wall: "#5A4438", made: PAINT, cell: [2.4, 3.2], hole: [0.15, 2.25, 0.1, 2.7], deep: 0.2, inner: HOME, panes: [2, 1], rim: 0.05, frame: "#3A2E28", shine: 0.2, lit: 0.4 },

  // ── 서초동 법조타운
  scStone: { wall: "#CBC5B8", made: STONE, joint: [1.2, 0.6, 0.016, 0.5], gloss: 0.08, wear: 0.4, groove: 0.75 },
  scGrid: { wall: "#CBC5B8", made: STONE, cell: [3.7, 3.9], hole: [0.95, 2.75, 0.95, 2.85], deep: 0.6, inner: WORK, panes: [2, 1], rim: 0.05, frame: "#3E4244", shine: 0.2, tint: "#7C8A90", lit: 0.05, joint: [1.23, 0.65, 0.016, 0], gloss: 0.08, wear: 0.4, groove: 0.75 },
  scTall: { wall: "#CBC5B8", made: STONE, cell: [3.1, 10], hole: [0.95, 2.15, 1.6, 8.2], deep: 0.9, inner: WORK, panes: [1, 3], rim: 0.05, frame: "#3E4244", shine: 0.18, tint: "#6E7A80", lit: 0.05, joint: [1.55, 0.6, 0.016, 0], gloss: 0.08, wear: 0.4, groove: 0.75 },
  scRow: { wall: "#CBC5B8", made: STONE, cell: [2.6, 4.4], hole: [0.5, 2.1, 1.3, 3.2], deep: 0.45, inner: WORK, panes: [2, 1], rim: 0.05, frame: "#3E4244", shine: 0.2, tint: "#7C8A90", lit: 0.08, joint: [1.3, 0.55, 0.016, 0], gloss: 0.08, wear: 0.4, groove: 0.75 },
  scStripe: { wall: "#CFCABF", made: STONE, joint: [1.2, 0.62, 0.03, 0.5], gloss: 0.08, wear: 0.4, groove: 0.6, extra: [LINE, "#A9A395", 0, 0.14, 1.24] },
  courtStone: { wall: "#D6D1C5", made: STONE, joint: [1.6, 0.9, 0.02, 0.5], gloss: 0.08, wear: 0.4, groove: 0.7 },
  courtSlot: { wall: "#D6D1C5", made: STONE, cell: [2.27, 3.5], hole: [0.6, 1.72, 0, 3.5], deep: 0.7, inner: WORK, panes: [1, 2], bar: 0.09, rim: 0.05, frame: "#4A4541", shine: 0.2, tint: "#6F797C", lit: 0.04, gloss: 0.08, wear: 0.45, groove: 0.75 },
  courtSmall: { wall: "#D6D1C5", made: STONE, cell: [3.2, 4.4], hole: [1.1, 2.1, 1.5, 3.1], deep: 0.45, inner: WORK, rim: 0.05, frame: "#4A4541", shine: 0.2, lit: 0.06, joint: [1.6, 0.9, 0.02, 0.5], gloss: 0.08, wear: 0.4, groove: 0.7 },
  courtBig: { wall: "#D6D1C5", made: STONE, cell: [6.4, 6], hole: [0.8, 5.6, 0.7, 5], deep: 0.8, inner: WORK, panes: [4, 2], bar: 0.07, rim: 0.07, frame: "#33383A", shine: 0.22, tint: "#7E8F96", lit: 0.25, joint: [1.6, 0.9, 0.02, 0.5], gloss: 0.08, wear: 0.4, groove: 0.7 },
  spoGrid: { wall: "#DDDBD4", made: STONE, cell: [5.3, 4], hole: [1.7, 3.6, 1.05, 2.95], deep: 0.5, inner: WORK, panes: [2, 1], rim: 0.05, frame: "#3B4246", shine: 0.22, tint: "#73858E", lit: 0.05, joint: [1.77, 0.8, 0.018, 0], gloss: 0.1, wear: 0.35, groove: 0.75 },
  spoTall: { wall: "#DDDBD4", made: STONE, cell: [5.3, 9], hole: [1.2, 4.1, 0.4, 7.8], deep: 1.1, inner: WORK, panes: [3, 3], rim: 0.06, frame: "#3B4246", shine: 0.22, tint: "#73858E", lit: 0.2, joint: [1.77, 0.8, 0.018, 0], gloss: 0.1, wear: 0.35, groove: 0.75 },
  dpoGrid: { wall: "#94816E", made: STONE, cell: [3, 3.9], hole: [0.75, 2.25, 1, 2.7], deep: 0.5, inner: WORK, rim: 0.05, frame: "#2F2B28", shine: 0.2, tint: "#6F7A7E", lit: 0.05, joint: [1.5, 0.65, 0.018, 0], gloss: 0.12, wear: 0.35, groove: 0.72 },
  dpoStone: { wall: "#94816E", made: STONE, joint: [1.5, 0.65, 0.018, 0.5], gloss: 0.12, wear: 0.35, groove: 0.72 },
  hpoBand: { wall: "#C9C9C4", made: STONE, cell: [3.3, 3.9], hole: [0, 3.3, 1.2, 2.9], deep: 0.4, inner: WORK, panes: [2, 1], rim: 0.04, frame: "#444A4D", shine: 0.24, tint: "#71848D", lit: 0.06, joint: [1.65, 0.6, 0.016, 0], gloss: 0.1, wear: 0.4, groove: 0.75 },

  // ── 반포대로의 병원과 도서관, 교회
  smBand: { wall: "#DCE1E2", made: METAL, cell: [1.5, 4.2], hole: [0, 1.5, 1.05, 4.05], deep: 0.12, inner: WORK, rim: 0.03, frame: "#9FB2BC", shine: 0.34, tint: "#5C97BE", lit: 0.12, gloss: 0.35, wear: 0.15, lean: 0.5 },
  smGlass: { wall: "#7F9DAD", made: METAL, cell: [1.6, 4.4], hole: [0.04, 1.56, 0.12, 4.32], deep: 0.08, inner: HALL, rim: 0.02, frame: "#A7BAC4", shine: 0.36, tint: "#6FA4C4", lit: 0.3, gloss: 0.45, lean: 0.7 },
  smPanel: { wall: "#E2E3E1", made: METAL, joint: [2.4, 1.2, 0.02, 0], gloss: 0.3, wear: 0.2, groove: 0.72 },
  smStrip: { wall: "#E2E3E1", made: METAL, cell: [2.4, 4.8], hole: [0, 2.4, 1.6, 3.5], deep: 0.35, inner: WORK, rim: 0.04, frame: "#23282B", shine: 0.2, tint: "#55656E", lit: 0.25, joint: [2.4, 1.2, 0.02, 0], gloss: 0.3, wear: 0.2, groove: 0.72 },
  smStone: { wall: "#D3C8BD", made: STONE, cell: [3, 4.6], hole: [0.1, 2.9, 1.3, 3.5], deep: 0.3, inner: WORK, panes: [2, 1], rim: 0.05, frame: "#5A6469", shine: 0.24, tint: "#86A3B2", lit: 0.25, joint: [1.5, 0.65, 0.016, 0], gloss: 0.1, wear: 0.3, groove: 0.75 },
  smOrange: { wall: "#A9583A", made: MATTER.plaster, joint: [1.2, 0.4, 0.02, 0.5], wear: 0.25, groove: 0.75 },
  annex: { wall: "#DCD9D1", made: METAL, cell: [3.3, 3.7], hole: [1.1, 2.2, 1.2, 2.4], deep: 0.2, inner: WORK, rim: 0.05, frame: "#6C767A", shine: 0.22, tint: "#80939C", lit: 0.12, joint: [3.3, 1.23, 0.02, 0], gloss: 0.15, wear: 0.4, groove: 0.75 },
  labGlass: { wall: "#D9DDDD", made: METAL, cell: [2.2, 4.2], hole: [0.06, 2.14, 1.1, 4], deep: 0.12, inner: WORK, rim: 0.03, frame: "#8B9AA1", shine: 0.32, tint: "#67A0B8", lit: 0.12, gloss: 0.3, lean: 0.6 },
  libStone: { wall: "#CCC6BA", made: STONE, joint: [1.2, 0.9, 0.018, 0.5], gloss: 0.06, wear: 0.55, groove: 0.72 },
  libGlass: { wall: "#6F787A", made: METAL, cell: [1.5, 3.3], hole: [0.04, 1.46, 0.06, 3.24], deep: 0.1, inner: WORK, panes: [1, 2], bar: 0.05, rim: 0.03, frame: "#59666B", shine: 0.26, tint: "#79A9B4", lit: 0.12, gloss: 0.35, lean: 0.7 },
  libRibbon: { wall: "#CCC6BA", made: STONE, cell: [1.5, 2.6], hole: [0, 1.5, 0.12, 2.48], deep: 0.7, inner: WORK, rim: 0.03, frame: "#59666B", shine: 0.24, tint: "#739FAB", lit: 0.12, wear: 0.5 },
  libSide: { wall: "#CCC6BA", made: STONE, cell: [4.4, 4.2], hole: [1.2, 3.2, 1.1, 3.1], deep: 0.4, inner: WORK, panes: [2, 1], rim: 0.05, frame: "#59666B", shine: 0.2, lit: 0.1, joint: [1.1, 0.7, 0.018, 0], gloss: 0.06, wear: 0.55, groove: 0.72 },
  lawn: { wall: "#6B8145", made: MATTER.grass, wear: 0.3 },
  goldFin: { wall: "#A28A66", made: METAL, cell: [3, 1.15], hole: [0, 3, 0.34, 1.15], deep: 0.3, inner: WORK, rim: 0, frame: "#4F6674", shine: 0.28, tint: "#6E93A6", lit: 0.06, gloss: 0.4, wear: 0.1, lean: 0.4 },
  churchGlass: { wall: "#7892A0", made: METAL, cell: [1.5, 3.9], hole: [0.04, 1.46, 0.16, 3.84], deep: 0.07, inner: WORK, rim: 0.02, frame: "#93A9B5", shine: 0.38, tint: "#6C9DB8", lit: 0.08, gloss: 0.45, lean: 0.8 },

  // ── 남부터미널과 양재
  ietcGrid: { wall: "#DEDFDB", made: METAL, cell: [3.3, 4], hole: [0.45, 2.85, 1.1, 3.1], deep: 0.2, inner: WORK, panes: [2, 1], rim: 0.05, frame: "#7C8A92", shine: 0.28, tint: "#5E93B4", lit: 0.08, joint: [3.3, 1.33, 0.02, 0], gloss: 0.25, wear: 0.3, groove: 0.75 },
  ietcTop: { wall: "#DEDFDB", made: METAL, cell: [4.2, 5], hole: [0.7, 3.5, 0.8, 4], deep: 0.4, inner: WORK, panes: [2, 1], rim: 0.06, frame: "#7C8A92", shine: 0.28, tint: "#5E93B4", lit: 0.3, gloss: 0.25, wear: 0.3 },
  kepcoSlot: { wall: "#DAD6CC", made: STONE, cell: [3.1, 4], hole: [1.05, 2.05, 0, 4], deep: 0.6, inner: WORK, panes: [1, 2], bar: 0.09, rim: 0.05, frame: "#4B4F50", shine: 0.22, tint: "#6E828C", lit: 0.06, gloss: 0.08, wear: 0.4, groove: 0.75 },
  hyGrid: { wall: "#DFE4E7", made: METAL, cell: [3, 4.1], hole: [0.4, 2.6, 0.85, 3.45], deep: 0.25, inner: WORK, rim: 0.03, frame: "#A9BCC8", shine: 0.4, tint: "#2F6FAE", lit: 0.06, gloss: 0.3, wear: 0.15, lean: 0.6 },
  hyCorner: { wall: "#DFE4E7", made: METAL, cell: [2.4, 12.3], hole: [0, 2.4, 0.9, 12.3], deep: 0.08, inner: WORK, panes: [1, 3], bar: 0.05, rim: 0.02, frame: "#3D6C92", shine: 0.34, tint: "#1F63AC", lit: 0.05, gloss: 0.4, wear: 0.1, lean: 0.8 },
  hyCore: { wall: "#5B8494", made: METAL, cell: [1.6, 4.1], hole: [0.05, 1.55, 0.14, 4.02], deep: 0.06, inner: WORK, rim: 0.02, frame: "#7FA3AF", shine: 0.38, tint: "#4C97AE", lit: 0.15, gloss: 0.45, wear: 0.1, lean: 0.7 },
  hyBase: { wall: "#DADCDC", made: METAL, cell: [3, 5.2], hole: [0.1, 2.9, 1.3, 3.9], deep: 0.35, inner: WORK, panes: [2, 1], rim: 0.04, frame: "#6E7E88", shine: 0.3, tint: "#5B87A6", lit: 0.25, joint: [3, 1.3, 0.02, 0], gloss: 0.25, wear: 0.25, groove: 0.75 },
  lgFin: { wall: "#B4BABC", made: METAL, cell: [1.45, 4.6], hole: [0.42, 1.03, 0, 4.6], deep: 0.2, inner: WORK, rim: 0.02, frame: "#8C989E", shine: 0.32, tint: "#7C98A8", lit: 0.05, gloss: 0.35, wear: 0.2, lean: 0.4 },
  lgGlass: { wall: "#46525A", made: METAL, cell: [3, 12], hole: [0.03, 2.97, 0.1, 11.9], deep: 0.05, inner: WORK, panes: [1, 3], bar: 0.05, rim: 0.02, frame: "#33424B", shine: 0.42, tint: "#5E8AA6", lit: 0.1, gloss: 0.5, lean: 0.9 },
  lgTerra: { wall: "#B7A48F", made: STONE, joint: [1.8, 0.45, 0.02, 0.5], gloss: 0.08, wear: 0.3, groove: 0.7 },
  lgLouver: { wall: "#A9988A", made: METAL, gloss: 0.2, extra: [SLAT, "#3A4248", 0, 0, 0.62] },
  atGlass: { wall: "#5E9AA0", made: METAL, cell: [1.5, 4.1], hole: [0.04, 1.46, 0.75, 4.05], deep: 0.06, inner: WORK, rim: 0.02, frame: "#86B6BA", shine: 0.38, tint: "#3F9CA8", lit: 0.08, gloss: 0.45, wear: 0.1, lean: 0.7 },
  atHall: { wall: "#A9BDC0", made: METAL, cell: [2.4, 4.7], hole: [0.05, 2.35, 0.06, 4.64], deep: 0.05, inner: HALL, rim: 0.02, frame: "#C4D2D4", shine: 0.34, tint: "#9CC6CA", lit: 0.35, gloss: 0.45, lean: 0.6 },

  // ── 예술의전당과 국립국악원
  artStone: { wall: "#E2D6C4", made: STONE, joint: [1.5, 0.75, 0.016, 0.5], gloss: 0.06, wear: 0.4, groove: 0.72 },
  artPale: { wall: "#BDB9AE", made: MATTER.concrete, joint: [4, 4, 0.02, 0], wear: 0.6, groove: 0.8 },
  copper: { wall: "#94A69C", made: COPPER, gloss: 0.12, wear: 0.4, extra: [SEAM, "#000000", 0, 0, 1.6] },
  copperSeam: { wall: "#94A69C", made: COPPER, gloss: 0.12, wear: 0.4, extra: [SEAM, "#000000", 0, 0, 1.2] },
  copperDark: { wall: "#56685F", made: COPPER, gloss: 0.12, wear: 0.3 },
  artSoffit: { wall: "#DCCFB8", made: PAINT, wear: 0.15, flood: 0.35, extra: [POST, "#A8967A", 0, 0.34, 1.15] },
  artHall: { wall: "#D6C8B2", made: STONE, cell: [4.6, 6.7], hole: [0.1, 4.5, 0.12, 6.4], deep: 0.25, inner: HALL, panes: [3, 3], bar: 0.09, rim: 0.08, frame: "#3A3F40", shine: 0.2, tint: "#C9B98F", lit: 0.6 },
  artDoor: { wall: "#D6C8B2", made: STONE, cell: [3.2, 5.6], hole: [0.08, 3.12, 0, 5.4], deep: 0.3, inner: HALL, panes: [2, 2], bar: 0.09, rim: 0.08, frame: "#2A3032", shine: 0.12, tint: "#9FB7BE", lit: 0.7 },
  artSkirt: { wall: "#8E9C98", made: METAL, cell: [1.9, 4.4], hole: [0.06, 1.84, 0.1, 4.3], deep: 0.06, inner: WORK, rim: 0.03, frame: "#6C7B77", shine: 0.32, tint: "#8FB0AE", lit: 0.35, gloss: 0.4, lean: 1 },
  artGlass: { wall: "#2A3033", made: METAL, cell: [1.9, 2.2], hole: [0.05, 1.85, 0.05, 2.15], deep: 0.08, inner: WORK, rim: 0.03, frame: "#1D2224", shine: 0.26, tint: "#54666C", lit: 0.35, gloss: 0.5, lean: 1 },
  artRibbon: { wall: "#D6C8B2", made: STONE, cell: [1.9, 2.5], hole: [0.03, 1.87, 0.02, 2.48], deep: 0.2, inner: WORK, rim: 0.03, frame: "#4C5B5E", shine: 0.26, tint: "#7FA3AC", lit: 0.6 },
  artRows: { wall: "#E2D6C4", made: STONE, cell: [6, 4.2], hole: [1, 5, 1.1, 3.1], deep: 0.35, inner: WORK, panes: [3, 1], rim: 0.05, frame: "#3A3F40", lit: 0.3, joint: [1.5, 0.75, 0.016, 0.5], gloss: 0.06, wear: 0.6, groove: 0.72 },
  artGlassCeil: { wall: "#4A5C66", made: PAINT, cell: [1.4, 1.4], hole: [0.05, 1.35, 0.05, 1.35], deep: 0.03, inner: HALL, rim: 0.01, frame: "#20272A", shine: 0.1, tint: "#B9C6E8", lit: 1.6 },
  hallRoof: { wall: "#5C5F63", made: METAL, gloss: 0.16, wear: 0.3, extra: [SEAM, "#000000", 0, 0, 1.1] },
  teal: { wall: "#7FA79E", made: METAL, cell: [2, 2.8], hole: [0.04, 1.96, 0.05, 2.75], deep: 0.05, inner: HALL, rim: 0.02, frame: "#6E9088", shine: 0.26, tint: "#7FC2B2", lit: 0.4, gloss: 0.5 },
  tealBand: { wall: "#4F7F76", made: METAL, joint: [2, 1.8, 0.02, 0], gloss: 0.45, wear: 0.2 },
  paving: { wall: "#A9A59C", made: MATTER.slab, wear: 0.4 },
  gugak: { wall: "#B9B2A6", made: STONE, joint: [1.1, 0.5, 0.02, 0.5], wear: 0.5, groove: 0.7 },
  gugakWall: { wall: "#B9B2A6", made: STONE, cell: [5, 4.4], hole: [1.2, 3.8, 1.1, 3.3], deep: 0.4, inner: WORK, panes: [4, 1], bar: 0.08, rim: 0.08, frame: "#4C3A2C", lit: 0.3, joint: [1.1, 0.5, 0.02, 0.5], wear: 0.5, groove: 0.7 },
  eaveWood: { wall: "#6B4A36", made: PAINT, extra: [POST, "#3D5A4C", 0, 0.3, 0.6] },
  giwa: { wall: "#54585B", made: MATTER.concrete, wear: 0.3, extra: [TILE, "#000000", 0, 0, 0.42] },

  // ── 삼성동: 트레이드타워와 코엑스 둘레
  tradeGlass: { wall: "#93A6B0", made: METAL, cell: [1.95, 2], hole: [0.05, 1.9, 0.07, 1.95], deep: 0.06, inner: WORK, rim: 0.02, frame: "#B4C2C9", shine: 0.46, tint: "#86AEC4", lit: 0.08, gloss: 0.5, wear: 0.06, lean: 0.7 },
  tradePanel: { wall: "#CBD0D0", made: METAL, joint: [2.9, 1.25, 0.03, 0], gloss: 0.36, wear: 0.15, groove: 0.68, lean: 0.6 },
  tradeSlot: { wall: "#33505F", made: METAL, cell: [2, 4], hole: [0.05, 1.95, 0.12, 3.92], deep: 0.05, inner: WORK, rim: 0.02, frame: "#5F8296", shine: 0.44, tint: "#3E8FD2", lit: 0.12, gloss: 0.5, lean: 0.8 },
  tradeRamp: { wall: "#C3C9CA", made: METAL, cell: [2.3, 2.3], hole: [0.12, 2.18, 0.12, 2.18], deep: 0.05, inner: HALL, rim: 0.02, frame: "#C3C9CA", shine: 0.34, tint: "#5E7682", lit: 0.45, gloss: 0.4 },
  tradePortal: { wall: "#A98373", made: STONE, joint: [1.4, 0.9, 0.02, 0], gloss: 0.25, wear: 0.2, groove: 0.7 },
  parnas: { wall: "#5B7280", made: METAL, cell: [1.55, 4.3], hole: [0.03, 1.52, 0.62, 4.24], deep: 0.06, inner: WORK, rim: 0.02, frame: "#7C95A3", shine: 0.44, tint: "#6F9BB8", lit: 0.08, gloss: 0.55, wear: 0.05, lean: 0.6 },
  parnasLow: { wall: "#8FB0AC", made: METAL, cell: [3.1, 4.4], hole: [0.05, 3.05, 0.1, 4.3], deep: 0.1, inner: HALL, panes: [2, 1], bar: 0.05, rim: 0.02, frame: "#B5CFCA", shine: 0.3, tint: "#A6DACF", lit: 0.5, gloss: 0.5, lean: 0.6 },
  icGrid: { wall: "#8E979A", made: METAL, cell: [1.7, 3.35], hole: [0.04, 1.66, 0.85, 3.3], deep: 0.1, inner: HOME, rim: 0.03, frame: "#6E7B82", shine: 0.36, tint: "#7F9FB2", lit: 0.05, gloss: 0.35, wear: 0.15, lean: 0.6 },
  icStone: { wall: "#43464A", made: STONE, joint: [1.5, 0.75, 0.016, 0.5], gloss: 0.25, wear: 0.15, groove: 0.7 },
  icBase: { wall: "#96948F", made: STONE, cell: [4.2, 5], hole: [0.5, 3.7, 0.7, 3.9], deep: 0.4, inner: WORK, panes: [3, 1], rim: 0.05, frame: "#3A3E40", shine: 0.22, tint: "#7E9199", lit: 0.35, joint: [1.4, 0.7, 0.016, 0], gloss: 0.18, wear: 0.25, groove: 0.72 },
  soffit: { wall: "#33373A", made: METAL, joint: [1.9, 1.9, 0.02, 0], gloss: 0.4, wear: 0.1, groove: 0.6, flood: 0.25 },
  coexRoof: { wall: "#8D8F8A", made: METAL, gloss: 0.14, wear: 0.35, extra: [SEAM, "#000000", 0, 0, 2.4] },
  coexEave: { wall: "#3D4145", made: METAL, joint: [1.6, 3.2, 0.03, 0], gloss: 0.35, wear: 0.1, groove: 0.55, flood: 0.18 },
  coexStone: { wall: "#C6C1B5", made: STONE, joint: [2.4, 1.2, 0.02, 0], gloss: 0.1, wear: 0.4, groove: 0.75 },
  coexHall: { wall: "#36444C", made: METAL, cell: [3, 5.2], hole: [0.06, 2.94, 0.08, 5.12], deep: 0.08, inner: HALL, panes: [2, 2], bar: 0.05, rim: 0.03, frame: "#54646C", shine: 0.32, tint: "#7295A6", lit: 0.4, gloss: 0.45, lean: 0.7 },
  coexGlass: { wall: "#8C9CA2", made: METAL, cell: [2.5, 2.2], hole: [0.05, 2.45, 0.06, 2.14], deep: 0.05, inner: HALL, rim: 0.02, frame: "#AEBCC1", shine: 0.42, tint: "#86AABB", lit: 0.3, gloss: 0.5, lean: 0.9 },
  coexFin: { wall: "#BCC0BE", made: METAL, cell: [2.2, 5], hole: [0.5, 1.7, 0, 5], deep: 0.4, inner: WORK, rim: 0.03, frame: "#7E898D", shine: 0.26, tint: "#7C98A4", lit: 0.12, gloss: 0.25, wear: 0.25 },
  led: { wall: "#0C0E12", made: PAINT, wear: 0, extra: [SCREEN, "#000000", 0, 0, 1] },
  asemBand: { wall: "#E9E8E3", made: METAL, cell: [1.6, 4.05], hole: [0, 1.6, 1.25, 3.15], deep: 0.18, inner: WORK, rim: 0.03, frame: "#8FA0A9", shine: 0.32, tint: "#6E9BB8", lit: 0.06, gloss: 0.25, wear: 0.2, lean: 0.5 },
  asemPunch: { wall: "#E9E8E3", made: METAL, cell: [3.1, 4.05], hole: [0.6, 2.5, 1.2, 3.2], deep: 0.25, inner: WORK, panes: [2, 1], rim: 0.04, frame: "#8FA0A9", shine: 0.3, tint: "#6E9BB8", lit: 0.06, joint: [3.1, 1.35, 0.02, 0], gloss: 0.25, wear: 0.2, groove: 0.75, lean: 0.5 },
  asemBay: { wall: "#D9DEDF", made: METAL, cell: [1.5, 4.05], hole: [0.03, 1.47, 0.85, 3.98], deep: 0.06, inner: WORK, rim: 0.02, frame: "#A9B9C1", shine: 0.42, tint: "#8CB4CC", lit: 0.08, gloss: 0.45, lean: 0.7 },
  hdStone: { wall: "#786F66", made: STONE, joint: [1.2, 0.45, 0.018, 0.5], gloss: 0.12, wear: 0.25, groove: 0.7 },
  hdSlit: { wall: "#2C3136", made: METAL, cell: [2, 2.6], hole: [0.03, 1.97, 0.1, 2.5], deep: 0.1, inner: WORK, rim: 0.03, frame: "#4C555B", shine: 0.3, tint: "#5E7E92", lit: 0.7, gloss: 0.4, lean: 0.7 },
  kcat: { wall: "#C9CCCB", made: METAL, cell: [3, 4.4], hole: [0, 3, 1.4, 3.2], deep: 0.3, inner: WORK, panes: [2, 1], rim: 0.04, frame: "#68747A", shine: 0.26, tint: "#73909F", lit: 0.15, joint: [3, 1.4, 0.02, 0], gloss: 0.2, wear: 0.4, groove: 0.75 },
  kcatTower: { wall: "#DDD2BC", made: STONE, cell: [3, 3.5], hole: [0.65, 2.35, 1, 2.6], deep: 0.35, inner: WORK, rim: 0.05, frame: "#6A6A64", shine: 0.24, tint: "#7D919B", lit: 0.06, joint: [1.5, 0.87, 0.016, 0], gloss: 0.1, wear: 0.35, groove: 0.76 },
  oakwood: { wall: "#C9C6BF", made: STONE, cell: [3.1, 3.3], hole: [0.5, 2.6, 0.85, 2.65], deep: 0.25, inner: HOME, panes: [2, 1], rim: 0.04, frame: "#6F7A80", shine: 0.28, tint: "#6E8FA6", joint: [3.1, 1.1, 0.018, 0], gloss: 0.12, wear: 0.3, groove: 0.75 },
  oakDark: { wall: "#5E5A55", made: STONE, cell: [3.1, 3.3], hole: [0.5, 2.6, 0.85, 2.65], deep: 0.25, inner: HOME, panes: [2, 1], rim: 0.04, frame: "#3C4144", shine: 0.28, tint: "#6E8FA6", joint: [1.55, 1.1, 0.018, 0], gloss: 0.2, wear: 0.2, groove: 0.72 },
  westin: { wall: "#E6E5E0", made: MATTER.plaster, cell: [3.6, 3.15], hole: [0.35, 3.25, 0.9, 2.55], deep: 0.35, inner: HOME, panes: [2, 1], rim: 0.05, frame: "#77848B", shine: 0.26, tint: "#7698AF", wear: 0.35 },
  sevenStone: { wall: "#77797A", made: STONE, joint: [1.8, 1.1, 0.02, 0.5], gloss: 0.18, wear: 0.25, groove: 0.72 },

  // ── 테헤란로
  gfc: { wall: "#3E5F86", made: METAL, cell: [1.5, 2.1], hole: [0.03, 1.47, 0.08, 2.04], deep: 0.05, inner: WORK, rim: 0.02, frame: "#5C7DA2", shine: 0.42, tint: "#2E62B4", lit: 0.07, gloss: 0.5, wear: 0.05, lean: 0.5 },
  gfcStone: { wall: "#8D8A86", made: STONE, joint: [1.6, 0.8, 0.018, 0.5], gloss: 0.16, wear: 0.25, groove: 0.7 },
  gfcDoor: { wall: "#33383B", made: METAL, cell: [2.2, 5.6], hole: [0.05, 2.15, 0.05, 5.5], deep: 0.1, inner: HALL, panes: [2, 1], bar: 0.06, rim: 0.04, frame: "#4C5458", shine: 0.2, tint: "#8FA9BA", lit: 0.7, gloss: 0.4 },
  gsGlass: { wall: "#3F474D", made: METAL, cell: [1.6, 4.1], hole: [0, 1.6, 0.9, 4.05], deep: 0.08, inner: WORK, rim: 0.02, frame: "#59646B", shine: 0.42, tint: "#5A7282", lit: 0.06, gloss: 0.5, wear: 0.06, lean: 0.5 },
  gsFin: { wall: "#D5D9D9", made: METAL, cell: [3.1, 4.1], hole: [0.5, 2.6, 0, 4.1], deep: 0.5, inner: WORK, panes: [2, 1], bar: 0.06, rim: 0.02, frame: "#49535A", shine: 0.4, tint: "#4F6776", lit: 0.06, gloss: 0.35, wear: 0.1, lean: 0.5 },
  mobis: { wall: "#ECECE8", made: STONE, cell: [3.35, 3.85], hole: [0.75, 2.6, 0.95, 2.9], deep: 0.75, inner: WORK, rim: 0.05, frame: "#6B7C88", shine: 0.32, tint: "#5F93BC", lit: 0.06, joint: [3.35, 1.28, 0.016, 0], gloss: 0.12, wear: 0.25, groove: 0.8 },
  mobisSolid: { wall: "#ECECE8", made: STONE, joint: [1.7, 1.28, 0.016, 0], gloss: 0.12, wear: 0.25, groove: 0.8 },
  posco: { wall: "#7FA9A6", made: METAL, cell: [1.5, 2.05], hole: [0.03, 1.47, 0.07, 2], deep: 0.05, inner: WORK, rim: 0.02, frame: "#A5C8C4", shine: 0.42, tint: "#6DB4B2", lit: 0.09, gloss: 0.5, wear: 0.05, lean: 0.8 },
  poscoHall: { wall: "#86A6A4", made: METAL, cell: [3, 4.6], hole: [0.05, 2.95, 0.06, 4.54], deep: 0.08, inner: HALL, panes: [2, 2], bar: 0.05, rim: 0.02, frame: "#B4CECB", shine: 0.32, tint: "#8CC4C2", lit: 0.45, gloss: 0.45, lean: 0.7 },
  dbGlass: { wall: "#33454C", made: METAL, cell: [1.6, 4.1], hole: [0.03, 1.57, 0.5, 4.05], deep: 0.06, inner: WORK, rim: 0.02, frame: "#5E757C", shine: 0.42, tint: "#4F7F8C", lit: 0.08, gloss: 0.5, wear: 0.05, lean: 0.7 },
  dbSlot: { wall: "#20292E", made: METAL, cell: [1.6, 4.1], hole: [0.03, 1.57, 0.3, 4.05], deep: 0.06, inner: WORK, rim: 0.02, frame: "#3B484E", shine: 0.36, tint: "#334C57", lit: 0.2, gloss: 0.5, lean: 0.7 },
  textile: { wall: "#C5D2DA", made: METAL, cell: [3.3, 3.9], hole: [0.4, 2.9, 0.75, 3.25], deep: 0.12, inner: WORK, panes: [2, 1], rim: 0.03, frame: "#8CA3B2", shine: 0.42, tint: "#4C8EC6", lit: 0.07, gloss: 0.45, wear: 0.1, lean: 0.8 },
  glassTower: { wall: "#D8DCDB", made: METAL, cell: [1.5, 4], hole: [0, 1.5, 1.2, 3.9], deep: 0.16, inner: WORK, rim: 0.02, frame: "#5B7078", shine: 0.38, tint: "#3F6E80", lit: 0.12, gloss: 0.35, wear: 0.15, lean: 0.5 },
  hyatt: { wall: "#9CC0BC", made: METAL, cell: [1.9, 3.7], hole: [0.03, 1.87, 0.34, 3.68], deep: 0.05, inner: HOME, rim: 0.02, frame: "#C5DAD7", shine: 0.4, tint: "#8CC8C2", lit: 0.12, gloss: 0.5, wear: 0.05, lean: 0.9 },
  ktng: { wall: "#CFC6B6", made: STONE, cell: [3.2, 3.9], hole: [0.8, 2.4, 0.9, 2.9], deep: 0.4, inner: WORK, panes: [2, 1], rim: 0.05, frame: "#5D6468", shine: 0.26, tint: "#6C8798", lit: 0.06, joint: [1.6, 0.78, 0.018, 0], gloss: 0.1, wear: 0.3, groove: 0.74 },
  ktngGlass: { wall: "#7E95A2", made: METAL, cell: [1.75, 3.9], hole: [0.04, 1.71, 0.4, 3.85], deep: 0.07, inner: WORK, rim: 0.02, frame: "#A5B6C0", shine: 0.42, tint: "#3E80C0", lit: 0.12, gloss: 0.45, lean: 0.8 },

  // ── 잠실의 롯데 단지
  lwtGlass: { wall: "#C6D0D5", made: METAL, cell: [1.5, 4.1], hole: [0.1, 1.5, 0.34, 4.08], deep: 0.12, inner: WORK, rim: 0.02, frame: "#D5DDE0", shine: 0.5, tint: "#86A9BF", lit: 0.12, gloss: 0.55, wear: 0.04, lean: 0.5 },
  lwtBelt: { wall: "#9AA8B0", made: METAL, gloss: 0.4, extra: [POST, "#5E6C74", 0, 0.3, 1.5] },
  lwtSeam: { wall: "#4A565E", made: METAL, cell: [1.4, 4.1], hole: [0.02, 1.38, 0.3, 4.06], deep: 0.05, inner: WORK, rim: 0.02, frame: "#5E6B73", shine: 0.4, tint: "#48606E", lit: 0.2, gloss: 0.5 },
  mallShell: { wall: "#DADDDD", made: METAL, joint: [1.5, 0.62, 0.05, 0.5], gloss: 0.5, wear: 0.08, groove: 0.62, lean: 0.35 },
  mallPanel: { wall: "#CFD0CD", made: METAL, joint: [5.4, 3.3, 0.06, 0.5], gloss: 0.42, wear: 0.12, groove: 0.62, lean: 1.2 },
  mallClay: { wall: "#B08D78", made: STONE, joint: [2.6, 0.5, 0.03, 0.5], gloss: 0.1, wear: 0.22, groove: 0.72 },
  mallBrick: { wall: "#C9B4A6", made: STONE, joint: [0.9, 0.3, 0.02, 0.5], gloss: 0.08, wear: 0.3, groove: 0.74 },
  mallStrip: { wall: "#B9BDBB", made: METAL, cell: [1.4, 7.8], hole: [0.1, 1.3, 0.1, 7.7], deep: 0.2, inner: HALL, panes: [1, 2], bar: 0.05, rim: 0.03, frame: "#D3D6D3", shine: 0.4, tint: "#A8B4B4", lit: 0.6, gloss: 0.5, lean: 0.4 },
  mallGlass: { wall: "#7F9196", made: METAL, cell: [2.6, 4.4], hole: [0.06, 2.54, 0.9, 4.3], deep: 0.08, inner: SHOP, rim: 0.03, frame: "#A7B6BA", shine: 0.34, tint: "#7DA3AE", lit: 0.5, gloss: 0.45, lean: 0.6 },
  mallDark: { wall: "#33434C", made: METAL, cell: [2, 2.6], hole: [0.04, 1.96, 0.04, 2.56], deep: 0.05, inner: HALL, rim: 0.02, frame: "#566A74", shine: 0.42, tint: "#4C7488", lit: 0.35, gloss: 0.5, lean: 0.5 },
  avePanel: { wall: "#E3E6E6", made: METAL, joint: [4.3, 2.6, 0.03, 0], gloss: 0.3, wear: 0.1, groove: 0.72 },
  aveGlass: { wall: "#2D3437", made: METAL, cell: [3, 4.6], hole: [0.03, 2.97, 0.35, 4.55], deep: 0.1, inner: SHOP, rim: 0.03, frame: "#8D9699", shine: 0.36, tint: "#33434A", lit: 0.4, gloss: 0.5, lean: 0.5 },
  aveShop: { wall: "#34302D", made: METAL, cell: [5, 6], hole: [0.25, 4.75, 0.1, 5], deep: 0.4, inner: SHOP, panes: [2, 1], bar: 0.05, rim: 0.05, frame: "#B79C6C", shine: 0.1, lit: 0.9, gloss: 0.4 },
  lwWall: { wall: "#EDEBE6", made: PAINT, joint: [3.95, 3, 0.03, 0], gloss: 0.08, wear: 0.35, groove: 0.8 },
  lwRoof: { wall: "#E3D3CC", made: MATTER.concrete, wear: 0.35 },
  lwBlue: { wall: "#8CC3DC", made: MATTER.concrete, wear: 0.3 },
  lwBrown: { wall: "#7E6A5C", made: METAL, joint: [1.2, 6, 0.04, 0], gloss: 0.4, wear: 0.3, groove: 0.7 },
  lwTeal: { wall: "#5E9C94", made: METAL, cell: [2.4, 2.6], hole: [0.05, 2.35, 0.05, 2.55], deep: 0.05, inner: HALL, rim: 0.02, frame: "#C4DAD5", shine: 0.4, tint: "#6FBDB0", lit: 0.35, gloss: 0.5, lean: 0.6 },
  lwSlit: { wall: "#2C2A2B", made: METAL, cell: [1.1, 3], hole: [0.06, 1.04, 0.05, 2.95], deep: 0.05, inner: HALL, rim: 0.02, frame: "#4A4546", shine: 0.3, tint: "#3C4850", lit: 0.6, gloss: 0.4 },
  lwVault: { wall: "#4B5C62", made: METAL, joint: [2.4, 2.4, 0.16, 0], gloss: 0.75, wear: 0.05, groove: 1.75, lean: 0.8 },
  lwStore: { wall: "#DEDCD6", made: METAL, joint: [3, 1.5, 0.02, 0], gloss: 0.16, wear: 0.35, groove: 0.74 },
  lwGrid: { wall: "#D8D6CF", made: METAL, cell: [4.2, 5.2], hole: [0.7, 3.5, 1.9, 3.6], deep: 0.35, inner: WORK, panes: [2, 1], rim: 0.05, frame: "#6A7276", shine: 0.24, tint: "#63767F", lit: 0.35, joint: [2.1, 1.3, 0.02, 0], gloss: 0.16, wear: 0.35, groove: 0.74 },
  lwPark: { wall: "#C9C6BE", made: MATTER.concrete, cell: [8, 3], hole: [0.3, 7.7, 1.15, 2.7], deep: 1.4, inner: HALL, panes: [1, 1], rim: 0, frame: "#8A8A86", shine: 0, lit: 0.35, wear: 0.5 },
  hotelGrid: { wall: "#E4E2DC", made: METAL, cell: [2.05, 3.15], hole: [0.42, 1.63, 0.95, 2.5], deep: 0.38, inner: HOME, rim: 0.04, frame: "#5C666B", shine: 0.26, tint: "#4E6470", lit: 0.2, joint: [2.05, 3.15, 0.02, 0], gloss: 0.16, wear: 0.3, groove: 0.74 },
  hotelTop: { wall: "#E4E2DC", made: METAL, cell: [6.1, 8.6], hole: [0.9, 5.2, 1, 7.8], deep: 0.8, inner: HALL, panes: [2, 2], bar: 0.06, rim: 0.05, frame: "#5C666B", shine: 0.28, tint: "#4E6470", lit: 0.7, gloss: 0.16, wear: 0.3 },
  hotelWall: { wall: "#E4E2DC", made: METAL, joint: [2.05, 2, 0.02, 0], gloss: 0.16, wear: 0.35, groove: 0.74 },
  charStone: { wall: "#CDB892", made: STONE, joint: [1.5, 0.6, 0.022, 0.5], gloss: 0.08, wear: 0.4, groove: 0.72 },
  charBay: { wall: "#CDB892", made: STONE, cell: [5.6, 7.6], hole: [2, 3.6, 1.8, 5.2], deep: 0.4, inner: HALL, panes: [2, 3], bar: 0.06, rim: 0.07, frame: "#5E5242", shine: 0.18, tint: "#6E7C84", lit: 0.5, joint: [1.5, 0.6, 0.022, 0.5], gloss: 0.08, wear: 0.4, groove: 0.72 },

  // ── 석촌호수 매직아일랜드
  castle: { wall: "#E6DFD4", made: STONE, joint: [1.1, 0.5, 0.03, 0.5], gloss: 0.06, wear: 0.3, groove: 0.76 },
  rock: { wall: "#A39A8E", made: CAST, gloss: 0.03, wear: 1 },
  timber: { wall: "#E9DFCB", made: MATTER.plaster, cell: [3, 3.4], hole: [0.95, 2.05, 1, 2.4], deep: 0.12, inner: SHOP, panes: [2, 2], bar: 0.07, rim: 0.1, frame: "#4B3527", shine: 0.12, lit: 0.8, wear: 0.4, extra: [POST, "#4A382C", 0, 0.2, 3] },
  slateBlue: { wall: "#6FB2D2", made: MATTER.concrete, wear: 0.25, extra: [TILE, "#000000", 0, 0, 0.36] },
  slateGreen: { wall: "#9DAE8A", made: MATTER.concrete, wear: 0.3, extra: [TILE, "#000000", 0, 0, 0.36] },
  slateRed: { wall: "#B96A54", made: MATTER.concrete, wear: 0.3, extra: [TILE, "#000000", 0, 0, 0.36] },
  slateLilac: { wall: "#B394BE", made: MATTER.concrete, wear: 0.25, extra: [TILE, "#000000", 0, 0, 0.36] },
  slateDark: { wall: "#55585A", made: MATTER.concrete, wear: 0.3, extra: [TILE, "#000000", 0, 0, 0.4] },
  domeGrey: { wall: "#7F8C86", made: METAL, joint: [1.3, 2, 0.1, 0], gloss: 0.45, wear: 0.25, groove: 1.5 },
  gyroBlue: { wall: "#E8ECEE", made: PAINT, extra: [POST, "#4B7FC0", 0, 0.8, 1.6] },
  tentRed: { wall: "#EDE7DD", made: PAINT, extra: [POST, "#C8463F", 0, 0.9, 1.8] },
  tentGreen: { wall: "#EDE7DD", made: PAINT, extra: [POST, "#4F9A66", 0, 0.9, 1.8] },

  // ── 잠실종합운동장
  stadWall: { wall: "#BDB7AA", made: CAST, cell: [5.2, 7.4], hole: [0.5, 4.7, 1.2, 5.6], deep: 1.4, inner: HALL, panes: [2, 1], bar: 0.08, rim: 0.05, frame: "#6F7779", shine: 0.1, tint: "#6C7F88", lit: 0.35, wear: 0.6 },
  stadRoof: { wall: "#6E7E80", made: METAL, joint: [5.6, 3, 0.1, 0], gloss: 0.22, wear: 0.4, groove: 0.6 },
  stadUnder: { wall: "#8C9698", made: METAL, extra: [SLAT, "#5F6B6E", 0, 0, 2.4], wear: 0.3 },
  seatPale: { wall: "#E4DDD4", made: PAINT, wear: 0.3, extra: [LINE, "#D28478", 0.2, 0.62, 0.85] },
  seatRose: { wall: "#E0D4CA", made: PAINT, wear: 0.3, extra: [LINE, "#C96A60", 0.16, 0.62, 0.85] },
  seatNavy: { wall: "#B9BFC6", made: PAINT, wear: 0.3, extra: [LINE, "#2C4B86", 0.16, 0.66, 0.85] },
  seatBlue: { wall: "#C2C8CE", made: PAINT, wear: 0.3, extra: [LINE, "#3F7FC2", 0.16, 0.66, 0.85] },
  seatRed: { wall: "#C9BFBA", made: PAINT, wear: 0.3, extra: [LINE, "#C2423A", 0.16, 0.66, 0.85] },
  seatGreen: { wall: "#B9C2BB", made: PAINT, wear: 0.3, extra: [LINE, "#3E7D5A", 0.16, 0.66, 0.85] },
  track: { wall: "#B4553F", made: MATTER.concrete, wear: 0.25 },
  turf: { wall: "#4F8E3F", made: MATTER.plaster, wear: 0.2, extra: [POST, "#5EA04B", 0, 5.4, 10.8] },
  dirt: { wall: "#A97B52", made: MATTER.concrete, wear: 0.4 },
  ballWall: { wall: "#D9D8D2", made: MATTER.concrete, cell: [4.2, 5], hole: [0.3, 3.9, 1.3, 4.3], deep: 1, inner: HALL, panes: [2, 1], bar: 0.08, rim: 0.05, frame: "#5D6B7A", shine: 0.12, tint: "#6E8698", lit: 0.35, wear: 0.5 },
  arenaGlass: { wall: "#B9BCB8", made: METAL, cell: [3.2, 4.6], hole: [0.15, 3.05, 0.5, 4.3], deep: 0.2, inner: HALL, panes: [2, 1], bar: 0.06, rim: 0.04, frame: "#7E898E", shine: 0.26, tint: "#6F93A6", lit: 0.6, gloss: 0.3 },
  arenaWhite: { wall: "#E9EAE7", made: METAL, gloss: 0.2, wear: 0.3, extra: [SEAM, "#000000", 0, 0, 1.6] },
  arenaBlue: { wall: "#A9C6D6", made: METAL, joint: [3, 3, 0.1, 0], gloss: 0.5, wear: 0.15, groove: 1.25 },
  poolBlue: { wall: "#2E78C6", made: METAL, gloss: 0.26, wear: 0.3, extra: [SEAM, "#000000", 0, 0, 1.2] },
  poolBand: { wall: "#C9CFD2", made: METAL, cell: [2.4, 4.2], hole: [0.1, 2.3, 0.5, 3.7], deep: 0.12, inner: HALL, rim: 0.03, frame: "#7E898E", shine: 0.3, tint: "#5E8296", lit: 0.5, gloss: 0.3 },
  // ── 한남더힐의 낮은 동
  hillStone: { wall: "#E1DED5", made: STONE, joint: [1.2, 0.6, 0.014, 0.5], gloss: 0.06, wear: 0.35, groove: 0.8 },
  hillBase: { wall: "#A89F90", made: STONE, joint: [0.9, 0.3, 0.02, 0.5], gloss: 0.05, wear: 0.5, groove: 0.7 },
  hillWall: { wall: "#E1DED5", made: STONE, cell: [4.6, 3.45], hole: [0.75, 3.85, 0.25, 2.95], deep: 0.7, inner: HOME, panes: [3, 1], bar: 0.06, rim: 0.07, frame: "#2E3335", shine: 0.2, tint: "#5E7478", lit: 0.35, joint: [1.2, 0.6, 0.014, 0.5], gloss: 0.06, wear: 0.35, groove: 0.8 },
  hillGlass: { wall: "#DAD8D0", made: STONE, cell: [3.2, 3.3], hole: [0.2, 3, 0.1, 2.75], deep: 0.15, inner: HOME, panes: [2, 1], bar: 0.06, rim: 0.05, frame: "#34393B", shine: 0.24, tint: "#6C858A", lit: 0.35, wear: 0.2 },

  // ── 궁궐과 성문
  danDoor: { wall: "#6A2C21", made: PAINT, wear: 0.15, extra: [LATTICE, "#3E6B53", 0.27, 0.76, 1.3], flood: 0.07 },
  danSash: { wall: "#642A20", made: PAINT, wear: 0.15, extra: [LATTICE, "#3E6B53", 0.12, 0.98, 1.1], flood: 0.05 },
  danBeam: { wall: "#33644C", made: PAINT, wear: 0.1, extra: [BEAM, "#A24C30", 0, 0, 1], flood: 0.42 },
  gongpo: { wall: "#4A231C", made: PAINT, wear: 0.1, extra: [BRACKET, "#346850", 0, 0, 1.5], flood: 0.45 },
  rafter: { wall: "#552A1F", made: PAINT, wear: 0.1, extra: [POST, "#38664F", 0, 0.18, 0.36], flood: 0.3 },
  makse: { wall: "#3D4246", made: MATTER.concrete, wear: 0.2, extra: [DOTS, "#868C8F", 0.3, 0.36, 0.36] },
  ridgeTile: { wall: "#4A4F52", made: MATTER.concrete, wear: 0.3, extra: [LINE, "#7E8385", 0, 0.03, 0.13] },
  danBoard: { wall: "#642A20", made: PAINT, wear: 0.3, extra: [POST, "#451B14", 0, 0.05, 0.4] },
  danLime: { wall: "#CFC7B3", made: MATTER.plaster, wear: 0.4, extra: [POST, "#642A20", 0, 0.24, 3.6] },
  palaceWall: { wall: "#B5A690", made: STONE, joint: [0.34, 0.22, 0.02, 0.5], gloss: 0.02, wear: 0.4, groove: 1.32 },
  brickWall: { wall: "#77736A", made: STONE, joint: [0.34, 0.09, 0.011, 0.5], gloss: 0.02, wear: 0.4, groove: 1.5 },
  gidan: { wall: "#C6BDAC", made: STONE, joint: [1.5, 0.42, 0.018, 0.5], gloss: 0.03, wear: 0.45, groove: 0.6 },
  paving: { wall: "#C3B9A5", made: STONE, joint: [0.9, 0.7, 0.02, 0.5], gloss: 0.03, wear: 0.4, groove: 0.62 },
  gateStone: { wall: "#CDC5B6", made: STONE, joint: [1.2, 0.58, 0.02, 0.5], gloss: 0.03, wear: 0.45, groove: 0.6, flood: -0.9 },
  courtSand: { wall: "#CDB995", made: MATTER.concrete, wear: 0.35 },
  danCoffer: { wall: "#642D22", made: PAINT, joint: [0.85, 0.85, 0.09, 0], groove: 1.7, wear: 0.1, flood: 0.1 },
  lawn: { wall: "#6C8347", made: MATTER.plaster, wear: 0.7 },
  pine: { wall: "#38522F", made: MATTER.plaster, wear: 1.2 },
  giwaGreen: { wall: "#4C5F5B", made: MATTER.concrete, wear: 0.35, extra: [TILE, "#000000", 0, 0, 0.42] },
  folkWhite: { wall: "#D8D6CD", made: MATTER.plaster, cell: [6.4, 3.8], hole: [1.6, 4.8, 1, 2.4], deep: 0.5, inner: WORK, panes: [3, 1], bar: 0.06, rim: 0.12, frame: "#A7A59C", lit: 0.3, wear: 0.55 },
  folkStone: { wall: "#BDB9AE", made: STONE, joint: [2.2, 1.1, 0.05, 0.5], gloss: 0.03, wear: 0.6, groove: 0.6 },
  royalStone: { wall: "#C6C0B3", made: STONE, cell: [4.6, 7], hole: [0.9, 3.7, 1, 5.6], deep: 0.5, inner: HALL, panes: [2, 3], bar: 0.07, rim: 0.08, frame: "#5B564D", lit: 0.35, joint: [1.2, 0.6, 0.012, 0.5], gloss: 0.06, wear: 0.4 },
  danGold: { wall: "#6A2C21", made: PAINT, wear: 0.15, extra: [LATTICE, "#A97C35", 0.2, 0.78, 1.3], flood: 0.1 },
  hanokWood: { wall: "#5A3A28", made: PAINT, wear: 0.3, flood: 0.05 },
  rafterWood: { wall: "#3F2B20", made: PAINT, wear: 0.2, extra: [POST, "#76573E", 0, 0.42, 0.36], flood: 0.08 },
  hanokSash: { wall: "#5A3A28", made: PAINT, wear: 0.15, extra: [LATTICE, "#6B4A35", 0.3, 0.98, 1.2], flood: 0.04 },
  empireStone: { wall: "#C9C0AF", made: STONE, joint: [1.3, 0.62, 0.02, 0.5], gloss: 0.04, wear: 0.4, groove: 0.62, flood: 0.12 },
  empireBase: { wall: "#BDB3A2", made: STONE, cell: [4.1, 3.9], hole: [1.3, 2.8, 1.1, 2.9], deep: 0.45, inner: WORK, panes: [2, 1], bar: 0.06, rim: 0.12, frame: "#4B4A44", lit: 0.3, joint: [1.1, 0.56, 0.05, 0.5], gloss: 0.03, wear: 0.5, groove: 0.45, flood: 0.1 },
  empireHall: { wall: "#CCC4B4", made: STONE, cell: [4.1, 4.6], hole: [1.2, 2.9, 0.4, 3.4], deep: 0.35, inner: HALL, panes: [2, 3], bar: 0.05, rim: 0.16, frame: "#5F5A50", lit: 0.6, joint: [1.3, 0.62, 0.014, 0.5], gloss: 0.04, wear: 0.35, groove: 0.7, flood: 0.3 },
  empireRail: { wall: "#C9C0AF", made: STONE, extra: [POST, "#6B665B", 0.4, 0.72, 0.42], gloss: 0.04, wear: 0.4, flood: 0.12 },
  deonBrick: { wall: "#8A4A38", made: MATTER.red, cell: [2.6, 5], hole: [0.6, 2, 0.9, 3.8], deep: 0.4, inner: HALL, panes: [2, 3], bar: 0.07, rim: 0.12, frame: "#2F8F80", shine: 0.2, lit: 0.5, wear: 0.4 },
  deonRoof: { wall: "#5C6468", made: METAL, extra: [SEAM, "#000000", 0, 0, 0.5], gloss: 0.12, wear: 0.4 },
  cityWave: { wall: "#31474A", made: METAL, cell: [2.4, 1.6], hole: [0.05, 2.35, 0.05, 1.55], deep: 0.12, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#46585B", shine: 0.42, tint: "#3F746E", lit: 0.28, gloss: 0.4, wear: 0.1 },
  cityEnd: { wall: "#4B5D60", made: METAL, cell: [2.2, 2.2], hole: [0.06, 2.14, 0.06, 2.14], deep: 0.15, inner: WORK, panes: [1, 1], rim: 0.03, frame: "#6C7B7D", shine: 0.4, tint: "#9CC0BA", lit: 0.35, gloss: 0.4, wear: 0.1 },
  cityEave: { wall: "#97A5A4", made: METAL, joint: [2.4, 0.55, 0.03, 0], gloss: 0.35, wear: 0.15, groove: 0.45, flood: 0.12 },
  cityRoof: { wall: "#7F8F93", made: METAL, joint: [2.4, 1.1, 0.05, 0], gloss: 0.3, wear: 0.25, groove: 0.55 },
  cityBack: { wall: "#9AA09E", made: METAL, cell: [3, 3.9], hole: [0.1, 2.9, 1, 3.5], deep: 0.2, inner: WORK, panes: [2, 1], rim: 0.04, frame: "#5C6668", shine: 0.25, tint: "#86A5A2", lit: 0.35, gloss: 0.2, wear: 0.3 },
  oldHall: { wall: "#A59A8A", made: STONE, cell: [2.75, 3.6], hole: [0.72, 2.03, 0.55, 3.15], deep: 0.55, inner: WORK, panes: [2, 2], bar: 0.06, rim: 0.07, frame: "#4C5A50", lit: 0.35, joint: [2.75, 0.6, 0.014, 0.5], gloss: 0.04, wear: 0.5, groove: 0.7, flood: 0.05 },
  oldHallBase: { wall: "#B2A798", made: STONE, cell: [5.5, 6.9], hole: [1.7, 3.8, 3, 5.9], deep: 0.6, inner: WORK, panes: [3, 2], bar: 0.06, rim: 0.08, frame: "#3B4540", lit: 0.35, joint: [1.6, 0.72, 0.04, 0.5], gloss: 0.03, wear: 0.5, groove: 0.5 },
  oldHallTop: { wall: "#A99E8E", made: STONE, joint: [1.8, 0.9, 0.016, 0.5], gloss: 0.04, wear: 0.55, groove: 0.7, flood: 0.08 },
  oldHallWhite: { wall: "#C9C1B4", made: STONE, joint: [1.7, 0.72, 0.03, 0.5], gloss: 0.04, wear: 0.4, groove: 0.6, flood: 0.08 },
  oldHallTower: { wall: "#A99E8E", made: STONE, cell: [1.5, 4.2], hole: [0.35, 1.15, 1, 3.1], deep: 0.5, inner: HALL, panes: [1, 2], bar: 0.05, rim: 0.05, frame: "#4C5A50", lit: 0.7, joint: [1.5, 0.6, 0.014, 0.5], gloss: 0.04, wear: 0.5, groove: 0.7, flood: 0.12 },
  angliStone: { wall: "#C6BBA8", made: STONE, joint: [0.95, 0.42, 0.018, 0.5], gloss: 0.04, wear: 0.5, groove: 0.62, flood: 0.03 },
  angliArch: { wall: "#C2B6A2", made: STONE, cell: [3.8, 5.4], hole: [1.1, 2.7, 1.5, 4.2], deep: 0.5, inner: HALL, panes: [2, 1], bar: 0.12, rim: 0.32, frame: "#8D4A35", lit: 0.6, joint: [0.95, 0.42, 0.018, 0.5], gloss: 0.04, wear: 0.5, groove: 0.62 },
  angliBell: { wall: "#C2B6A2", made: STONE, cell: [1.7, 3.8], hole: [0.35, 1.35, 0.7, 3.2], deep: 0.7, inner: HALL, panes: [1, 1], rim: 0.1, frame: "#8D4A35", lit: 0.7, joint: [0.95, 0.42, 0.018, 0.5], gloss: 0.04, wear: 0.5, groove: 0.62 },
  terraTile: { wall: "#B05A38", made: MATTER.concrete, wear: 0.4, extra: [TILE, "#000000", 0, 0, 0.3] },
  stationBase: { wall: "#7E8483", made: METAL, cell: [4, 4.2], hole: [0.1, 3.9, 0.3, 3.7], deep: 0.4, inner: HALL, panes: [3, 1], rim: 0.04, frame: "#59605F", shine: 0.3, tint: "#7E9C98", lit: 0.6, gloss: 0.2, wear: 0.4 },
  stationGlass: { wall: "#AEB7B7", made: METAL, cell: [2.2, 2.1], hole: [0.05, 2.15, 0.05, 2.05], deep: 0.3, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#B9C2C2", shine: 0.32, tint: "#A8CFC8", lit: 0.95, gloss: 0.3, wear: 0.15 },
  stationRoof: { wall: "#B7BCBB", made: METAL, extra: [SEAM, "#000000", 0, 0, 1.2], gloss: 0.3, wear: 0.3 },
  stationSoffit: { wall: "#C6CCCB", made: METAL, extra: [POST, "#7B8584", 0, 0.12, 1.6], gloss: 0.2, wear: 0.15, flood: 0.35 },
  stationMall: { wall: "#33464B", made: METAL, cell: [3, 4.6], hole: [0.06, 2.94, 0.06, 4.2], deep: 0.2, inner: WORK, panes: [2, 2], rim: 0.03, frame: "#4B5C60", shine: 0.45, tint: "#4F7F8B", lit: 0.5, gloss: 0.3, wear: 0.2 },
  stationPanel: { wall: "#A9ACAA", made: METAL, joint: [3, 1.2, 0.03, 0], gloss: 0.25, wear: 0.4, groove: 0.6 },
  stationDrum: { wall: "#2F4A50", made: METAL, cell: [2.4, 4.4], hole: [0.05, 2.35, 0.05, 4.1], deep: 0.15, inner: WORK, panes: [1, 2], rim: 0.03, frame: "#4B6468", shine: 0.5, tint: "#4C8896", lit: 0.5, gloss: 0.35, wear: 0.1 },
  yeokBrick: { wall: "#8F6350", made: MATTER.red, cell: [3.1, 4.5], hole: [0.85, 2.25, 0.9, 3.5], deep: 0.4, inner: HALL, panes: [2, 3], bar: 0.07, rim: 0.2, frame: "#4B7463", shine: 0.2, lit: 0.4, wear: 0.45, extra: [LINE, "#B9AE9D", 0, 0.16, 1.5], flood: -0.5 },
  yeokStone: { wall: "#B7AD9C", made: STONE, joint: [1.1, 0.5, 0.025, 0.5], gloss: 0.04, wear: 0.55, groove: 0.55, flood: -0.5 },
  yeokFan: { wall: "#3B4543", made: METAL, cell: [1.2, 1.2], hole: [0.05, 1.15, 0.05, 1.15], deep: 0.1, inner: HALL, panes: [1, 1], rim: 0.04, frame: "#3E4A46", shine: 0.35, lit: 0.8, wear: 0.2 },
  yeokSlate: { wall: "#6A7270", made: STONE, joint: [0.5, 0.32, 0.03, 0.5], gloss: 0.08, wear: 0.4, groove: 0.6 },
  squareRed: { wall: "#7E6357", made: PAINT, cell: [1.6, 3.55], hole: [0.28, 1.32, 0.95, 3.05], deep: 0.45, inner: WORK, panes: [1, 1], rim: 0.04, frame: "#4A2E24", shine: 0.25, tint: "#8A9AA0", lit: 0.45, wear: 0.3 },
  squareSide: { wall: "#7E6357", made: PAINT, joint: [1.6, 3.55, 0.05, 0], gloss: 0.05, wear: 0.3, groove: 0.7 },
  squareBase: { wall: "#775C50", made: PAINT, cell: [4.8, 4.9], hole: [0.3, 4.5, 0.6, 4.2], deep: 0.7, inner: HALL, panes: [3, 1], rim: 0.05, frame: "#3B2C26", shine: 0.25, lit: 0.7, wear: 0.35 },
  ssgStone: { wall: "#A7A298", made: STONE, cell: [5.6, 3.9], hole: [0.75, 4.85, 0.75, 3.2], deep: 0.45, inner: WORK, panes: [3, 1], bar: 0.09, rim: 0.05, frame: "#4A4B49", shine: 0.2, lit: 0.6, joint: [1.4, 0.65, 0.014, 0.5], gloss: 0.06, wear: 0.4, groove: 0.7, flood: 0.08 },
  ssgBase: { wall: "#8F8A81", made: STONE, cell: [5.6, 4.9], hole: [0.7, 4.9, 0.3, 4], deep: 0.7, inner: HALL, panes: [2, 1], rim: 0.06, frame: "#3A3A38", shine: 0.22, lit: 0.95, joint: [1.4, 0.8, 0.03, 0.5], gloss: 0.06, wear: 0.4, groove: 0.6 },
  heriStone: { wall: "#AFA99D", made: STONE, cell: [4.24, 4.1], hole: [1.1, 3.14, 0.7, 3.3], deep: 0.6, inner: HALL, panes: [2, 2], bar: 0.06, rim: 0.05, frame: "#3E413F", shine: 0.2, lit: 0.6, joint: [1.4, 0.65, 0.014, 0.5], gloss: 0.05, wear: 0.4, groove: 0.7, flood: 0.08 },
  annexStone: { wall: "#6F675E", made: STONE, joint: [1.6, 0.8, 0.018, 0.5], gloss: 0.14, wear: 0.25, groove: 0.7, extra: [LINE, "#544E47", 0, 0.12, 5.6] },
  annexGrid: { wall: "#7C7368", made: STONE, cell: [3.2, 3.8], hole: [0.6, 2.6, 0.9, 2.95], deep: 0.45, inner: WORK, panes: [2, 1], rim: 0.05, frame: "#34383A", shine: 0.28, tint: "#6F8794", lit: 0.35, joint: [1.6, 0.95, 0.016, 0], gloss: 0.12, wear: 0.25, groove: 0.72 },
  annexBridge: { wall: "#3E4143", made: METAL, cell: [2.6, 5.4], hole: [0.08, 2.52, 0.6, 4.8], deep: 0.15, inner: HALL, panes: [1, 1], rim: 0.04, frame: "#5B6062", shine: 0.35, lit: 0.8, gloss: 0.3, wear: 0.15 },
  annexArt: { wall: "#D8D2C6", made: PAINT, wear: 0.05, flood: 0.75, extra: [POSTER, "#8E2F3C", 0, 0, 1] },
  bokStone: { wall: "#A29C90", made: STONE, cell: [5.7, 6.3], hole: [1.75, 3.95, 1.35, 5.1], deep: 0.6, inner: HALL, panes: [3, 4], bar: 0.05, rim: 0.2, frame: "#3E4442", shine: 0.18, lit: 0.5, joint: [1.4, 0.78, 0.035, 0.5], gloss: 0.04, wear: 0.6, groove: 0.55, flood: -0.55 },
  bokGrid: { wall: "#DEDCD4", made: STONE, cell: [3.03, 3.5], hole: [0.62, 2.41, 0.8, 2.6], deep: 0.5, inner: WORK, panes: [1, 1], rim: 0.05, frame: "#4A5054", shine: 0.26, tint: "#7690A0", lit: 0.35, joint: [3.03, 1.75, 0.014, 0], gloss: 0.08, wear: 0.35, groove: 0.76 },
  bokFin: { wall: "#DEDCD4", made: STONE, cell: [3.03, 7.6], hole: [0.62, 2.41, 0.4, 7], deep: 0.9, inner: WORK, panes: [1, 2], rim: 0.05, frame: "#4A5054", shine: 0.26, tint: "#7690A0", lit: 0.55, gloss: 0.08, wear: 0.35, groove: 0.76 },
  bokWhite: { wall: "#DEDCD4", made: STONE, joint: [3.03, 1.75, 0.014, 0], gloss: 0.08, wear: 0.4, groove: 0.76 },
  lotteDark: { wall: "#4B4642", made: METAL, cell: [1.86, 3.45], hole: [0.3, 1.86, 0.55, 3.45], deep: 0.3, inner: HOME, panes: [1, 1], rim: 0.03, frame: "#312E2C", shine: 0.32, tint: "#5A6066", lit: 0.42, gloss: 0.25, wear: 0.2 },
  lotteFin: { wall: "#B9B7AF", made: METAL, cell: [1.86, 3.45], hole: [0.5, 1.86, 0.45, 3.45], deep: 0.45, inner: HOME, panes: [1, 1], rim: 0.03, frame: "#4B4B49", shine: 0.3, tint: "#6B7880", lit: 0.42, gloss: 0.15, wear: 0.3 },
  lotteEnd: { wall: "#C8C4BA", made: STONE, joint: [2.6, 3.45, 0.02, 0], gloss: 0.06, wear: 0.4, groove: 0.74 },
  lotteHead: { wall: "#2F2D2C", made: METAL, joint: [1.86, 4, 0.03, 0], gloss: 0.3, wear: 0.2, groove: 0.6 },
  lotteStore: { wall: "#CBC7BE", made: STONE, cell: [7.2, 6.2], hole: [0.9, 2.5, 0.4, 5.8], deep: 0.25, inner: WORK, panes: [1, 3], rim: 0.05, frame: "#6E7F7A", shine: 0.32, tint: "#7FA39B", lit: 0.7, joint: [2.4, 1.24, 0.018, 0], gloss: 0.1, wear: 0.3, groove: 0.75, flood: 0.18 },
  lotteBase: { wall: "#8A6B5C", made: STONE, cell: [6, 6.2], hole: [0.8, 5.2, 0.6, 4.9], deep: 0.5, inner: HALL, panes: [3, 1], rim: 0.05, frame: "#443833", shine: 0.25, lit: 0.6, joint: [1.5, 0.75, 0.016, 0.5], gloss: 0.12, wear: 0.3, groove: 0.7, flood: 0.08 },
  lotteGlass: { wall: "#7D9A92", made: METAL, cell: [1.5, 3.1], hole: [0.05, 1.45, 0.05, 2.9], deep: 0.1, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#8FAAA2", shine: 0.4, tint: "#7FB0A4", lit: 0.8, gloss: 0.35, wear: 0.1 },
  avenuel: { wall: "#BDB5A6", made: STONE, joint: [2.2, 1.1, 0.018, 0.5], gloss: 0.08, wear: 0.35, groove: 0.74, flood: 0.12, extra: [LINE, "#9E8F7C", 0, 0.14, 5.5] },
  avenuelTower: { wall: "#C6BFB1", made: STONE, cell: [3.1, 3.6], hole: [0.7, 2.4, 1, 2.8], deep: 0.35, inner: WORK, panes: [2, 1], rim: 0.05, frame: "#5C6260", shine: 0.26, tint: "#7E949C", lit: 0.35, joint: [3.1, 1.8, 0.016, 0], gloss: 0.08, wear: 0.35, groove: 0.75 },
  avenuelRib: { wall: "#A7A8A1", made: METAL, cell: [2.4, 3.6], hole: [0.9, 2.4, 0.15, 3.45], deep: 0.5, inner: WORK, panes: [1, 1], rim: 0.04, frame: "#5C6260", shine: 0.3, tint: "#7E949C", lit: 0.35, gloss: 0.15, wear: 0.3 },
  ddp: { wall: "#A9AFB3", made: METAL, extra: [GLINT, "#000000", 1.9, 1.3, 1], joint: [1.9, 1.3, 0.022, 0], gloss: 0.42, wear: 0.18, groove: 0.6, flood: -0.6 },
  ddpRoof: { wall: "#A7ADB0", made: METAL, joint: [1.9, 1.3, 0.022, 0], gloss: 0.35, wear: 0.25, groove: 0.65 },
  ddpGrass: { wall: "#6E7A45", made: MATTER.grass, wear: 0.4 },
  mdBrick: { wall: "#8A5E4F", made: MATTER.red, wear: 0.5, flood: -0.35 },
  mdGrey: { wall: "#77736C", made: STONE, joint: [0.46, 0.155, 0.02, 0.5], groove: 1.25, wear: 0.4, flood: -0.3 },
  mdCopper: { wall: "#7E9A8B", made: COPPER, extra: [SEAM, "#000000", 0, 0, 0.7], wear: 0.45, gloss: 0.12 },
  ntDrum: { wall: "#B7BBBA", made: METAL, cell: [2, 3.4], hole: [0.06, 1.94, 0.4, 3.1], deep: 0.15, inner: HALL, panes: [1, 1], rim: 0.04, frame: "#7F8A8E", shine: 0.35, tint: "#83A7A6", lit: 0.7, gloss: 0.25, wear: 0.3 },
  ntShaft: { wall: "#CFCFC8", made: MATTER.concrete, joint: [40, 4.2, 0.03, 0], wear: 0.4, groove: 0.8, flood: 0.5 },
  ntCage: { wall: "#8A9194", made: METAL, cell: [1.2, 3.4], hole: [0.12, 1.08, 0.2, 3.2], deep: 0.3, inner: HALL, panes: [1, 1], rim: 0.04, frame: "#6E777B", shine: 0.25, lit: 0.6, gloss: 0.25, wear: 0.3 },
  ntUnder: { wall: "#C6C8C5", made: METAL, joint: [1.6, 1.2, 0.04, 0], gloss: 0.2, wear: 0.3, groove: 0.6, flood: 0.6 },
  ntGlass: { wall: "#8D979B", made: METAL, cell: [1.45, 4.2], hole: [0.05, 1.4, 0.3, 4], deep: 0.12, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#A8B1B4", shine: 0.4, tint: "#5E7F96", lit: 0.75, gloss: 0.35, wear: 0.15 },
  kingGold: { wall: "#917C56", made: CAST, gloss: 0.35, wear: 0.35, flood: -0.42 },
  navyBronze: { wall: "#4C5247", made: CAST, gloss: 0.3, wear: 0.4, flood: -1.5 },
  sejongStone: { wall: "#C9C5BB", made: STONE, joint: [1.3, 0.75, 0.016, 0], gloss: 0.06, wear: 0.45, groove: 0.75, flood: -0.4 },
  sejongWall: { wall: "#C4BFB4", made: STONE, cell: [4.2, 3.9], hole: [1.5, 2.6, 1.2, 2.8], deep: 0.4, inner: WORK, panes: [1, 1], rim: 0.05, frame: "#4C4A46", shine: 0.2, lit: 0.3, joint: [1.4, 0.78, 0.016, 0], gloss: 0.06, wear: 0.45, groove: 0.75 },
  sejongBeam: { wall: "#9A968C", made: CAST, joint: [1.2, 40, 0.03, 0], wear: 0.55, groove: 0.7, flood: 0.03 },
  sejongSoffit: { wall: "#7F7B73", made: CAST, extra: [POST, "#5C5953", 0, 0.5, 1.6], wear: 0.35, flood: 0.28 },
  sejongConc: { wall: "#B5B1A7", made: CAST, joint: [3, 3, 0.03, 0], wear: 0.5, groove: 0.7 },
  sejongLattice: { wall: "#4E3A2C", made: PAINT, cell: [0.8, 0.8], hole: [0.12, 0.68, 0.12, 0.68], deep: 0.2, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#2E241D", shine: 0.15, lit: 0.8, wear: 0.2 },
  kyobo: { wall: "#7E6456", made: PAINT, cell: [2.9, 3.8], hole: [1.15, 2.9, 0.1, 3.8], deep: 0.6, inner: WORK, panes: [1, 1], rim: 0.05, frame: "#3E302A", shine: 0.3, tint: "#5F7780", lit: 0.42, wear: 0.3 },
  kyoboEnd: { wall: "#7E6456", made: PAINT, joint: [1.2, 0.6, 0.016, 0], gloss: 0.1, wear: 0.3, groove: 0.75 },
  kyoboHead: { wall: "#715A4D", made: PAINT, joint: [1.2, 0.6, 0.016, 0], gloss: 0.1, wear: 0.3, groove: 0.75, flood: 0.1 },
  kyoboHall: { wall: "#4F6A5C", made: METAL, cell: [2.4, 6], hole: [0.05, 2.35, 0.05, 5.9], deep: 0.15, inner: HALL, panes: [1, 2], rim: 0.04, frame: "#5F7A6C", shine: 0.3, tint: "#86B09A", lit: 0.95, gloss: 0.3, wear: 0.15 },
  govRib: { wall: "#8B7E6F", made: CAST, cell: [3.4, 3.7], hole: [1, 3.4, 0.75, 3.7], deep: 1, inner: WORK, panes: [2, 1], rim: 0.05, frame: "#33302C", shine: 0.26, tint: "#4F5A5E", lit: 0.4, wear: 0.4 },
  govEnd: { wall: "#978A7A", made: CAST, joint: [3.4, 3.7, 0.04, 0], wear: 0.45, groove: 0.7 },
  govBase: { wall: "#7E7366", made: STONE, cell: [6.8, 9.6], hole: [0.9, 5.9, 3, 8.6], deep: 0.8, inner: HALL, panes: [3, 1], rim: 0.05, frame: "#33302C", shine: 0.25, lit: 0.8, joint: [1.7, 0.8, 0.018, 0], wear: 0.35, groove: 0.7 },
  sfcGlass: { wall: "#9BA3A5", made: STONE, cell: [1.55, 4], hole: [0.12, 1.43, 0.95, 3.9], deep: 0.15, inner: WORK, panes: [1, 1], rim: 0.03, frame: "#6E7C82", shine: 0.4, tint: "#6A8AA0", lit: 0.4, joint: [1.55, 1, 0.016, 0], gloss: 0.2, wear: 0.2, groove: 0.75 },
  sfcStone: { wall: "#B2AFA7", made: STONE, cell: [4.6, 4], hole: [0.9, 3.7, 0.95, 3.2], deep: 0.3, inner: WORK, panes: [2, 1], rim: 0.04, frame: "#6E7C82", shine: 0.32, tint: "#6A8AA0", lit: 0.4, joint: [1.15, 1, 0.016, 0], gloss: 0.12, wear: 0.3, groove: 0.75 },
  sfcBase: { wall: "#8F8A82", made: STONE, cell: [5.2, 13], hole: [0.7, 4.5, 3.2, 12], deep: 0.7, inner: HALL, panes: [2, 3], rim: 0.05, frame: "#4C5458", shine: 0.32, lit: 0.9, joint: [1.3, 0.8, 0.018, 0], gloss: 0.2, wear: 0.25, groove: 0.7 },
  jongnoGlass: { wall: "#7F9492", made: METAL, cell: [1.6, 4], hole: [0.04, 1.56, 0.5, 3.96], deep: 0.12, inner: WORK, panes: [1, 2], rim: 0.03, frame: "#A7B7B5", shine: 0.42, tint: "#5F9A94", lit: 0.55, gloss: 0.35, wear: 0.12 },
  jongnoBox: { wall: "#8A9A9D", made: METAL, cell: [1.6, 3.9], hole: [0.04, 1.56, 0.4, 3.86], deep: 0.1, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#A7B7B5", shine: 0.45, tint: "#8FC0C4", lit: 0.55, gloss: 0.35, wear: 0.1 },
  jongnoCore: { wall: "#8E979A", made: METAL, cell: [1.4, 3.9], hole: [0.08, 1.32, 0.3, 3.7], deep: 0.15, inner: HALL, panes: [1, 1], rim: 0.04, frame: "#737D80", shine: 0.3, lit: 0.45, gloss: 0.25, wear: 0.25 },
  jongnoDish: { wall: "#AEB6B7", made: METAL, joint: [2.4, 1.6, 0.03, 0], gloss: 0.3, wear: 0.2, groove: 0.6, flood: 0.35 },
  // ── 여의도
  parcGlass: { wall: "#A9B3BA", made: METAL, cell: [1.55, 4.5], hole: [0.03, 1.52, 1.05, 4.46], deep: 0.12, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#7F8E99", shine: 0.42, tint: "#7398B4", lit: 0.14, gloss: 0.35, wear: 0.12 },
  parcNook: { wall: "#33383C", made: METAL, cell: [1.4, 4.5], hole: [0.06, 1.34, 0.5, 4.4], deep: 0.2, inner: WORK, panes: [1, 2], rim: 0.04, frame: "#24282B", shine: 0.34, tint: "#5C6F7A", lit: 0.1, gloss: 0.3, wear: 0.15 },
  parcVent: { wall: "#3A4045", made: METAL, extra: [SLAT, "#23282C", 0, 0.5, 1], gloss: 0.2, wear: 0.25 },
  parcSide: { wall: "#B9C3CA", made: METAL, cell: [3.1, 4.5], hole: [0.5, 2.6, 0.9, 4.1], deep: 0.12, inner: WORK, panes: [2, 1], rim: 0.03, frame: "#8D9AA4", shine: 0.38, tint: "#8FB0C6", lit: 0.14, joint: [1.55, 2.25, 0.02, 0], gloss: 0.35, wear: 0.12, groove: 0.75 },
  parcHall: { wall: "#4A5054", made: METAL, cell: [3, 9], hole: [0.06, 2.94, 0.1, 8.8], deep: 0.12, inner: HALL, panes: [2, 3], rim: 0.04, frame: "#3A4044", shine: 0.32, lit: 0.95, gloss: 0.3, wear: 0.12 },
  fairGlass: { wall: "#767D82", made: METAL, cell: [3.4, 3.7], hole: [0.2, 3.2, 0.5, 3.5], deep: 0.25, inner: HOME, panes: [2, 1], rim: 0.04, frame: "#3A4044", shine: 0.32, tint: "#7F98A6", lit: 0.22, gloss: 0.3, wear: 0.15 },
  hyunGlass: { wall: "#C6CED0", made: METAL, cell: [2.6, 4.3], hole: [0.04, 2.56, 0.1, 4.2], deep: 0.12, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#AEB9BC", shine: 0.34, tint: "#9FC2C2", lit: 0.42, gloss: 0.35, wear: 0.1 },
  hyunPale: { wall: "#C3CCCB", made: METAL, joint: [2.6, 1.45, 0.02, 0], gloss: 0.35, wear: 0.15, groove: 0.7, flood: 0.18 },
  hyunShop: { wall: "#B9C0C1", made: METAL, cell: [5.2, 7], hole: [0.15, 5.05, 0.1, 6.2], deep: 0.2, inner: SHOP, panes: [2, 1], rim: 0.05, frame: "#6E7779", shine: 0.2, lit: 0.95, gloss: 0.3, wear: 0.12 },
  hyunSky: { wall: "#B4C4C4", made: METAL, cell: [2.6, 2.6], hole: [0.08, 2.52, 0.08, 2.52], deep: 0.05, inner: HALL, panes: [1, 1], rim: 0.04, frame: "#D3DCDB", shine: 0.35, tint: "#9CCBC6", lit: 0.7, gloss: 0.35, wear: 0.15 },
  ifcGlass: { wall: "#9AA9B0", made: METAL, cell: [1.5, 4.2], hole: [0.03, 1.47, 0.55, 4.17], deep: 0.05, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#8FA2AC", shine: 0.5, tint: "#8DB0BD", lit: 0.1, gloss: 0.5, wear: 0.06, lean: 0.6 },
  ifcRim: { wall: "#8B989E", made: METAL, joint: [1.5, 1.5, 0.02, 0], gloss: 0.3, wear: 0.15, groove: 0.7 },
  ifcGate: { wall: "#B9C4C7", made: METAL, cell: [2.2, 3.2], hole: [0.05, 2.15, 0.05, 3.15], deep: 0.08, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#C9D3D6", shine: 0.36, tint: "#A5C4C8", lit: 0.95, gloss: 0.4, wear: 0.08 },
  conradGlass: { wall: "#4E5B63", made: METAL, cell: [1.5, 3.7], hole: [0.04, 1.46, 0.7, 3.66], deep: 0.06, inner: HOME, panes: [1, 1], rim: 0.02, frame: "#46545C", shine: 0.42, tint: "#5F7E8E", lit: 0.2, gloss: 0.45, wear: 0.08, lean: 0.5 },
  gold63: { wall: "#A5835C", made: METAL, cell: [1.5, 3.8], hole: [0.03, 1.47, 2.5, 3.74], deep: 0.03, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#8E714C", shine: 0.24, tint: "#C99A60", lit: 0.12, joint: [1.5, 1.25, 0.014, 0], gloss: 0.8, wear: 0.05, lean: 0.5, groove: 0.78 },
  dark63: { wall: "#4A3A2C", made: METAL, cell: [1.5, 3.8], hole: [0.04, 1.46, 0.6, 3.76], deep: 0.06, inner: WORK, panes: [1, 1], rim: 0.03, frame: "#3C2F24", shine: 0.4, tint: "#7D6044", lit: 0.1, gloss: 0.4, wear: 0.1 },
  goldRim: { wall: "#B08A60", made: METAL, joint: [1.5, 3.8, 0.02, 0], gloss: 0.5, wear: 0.1, groove: 0.65 },
  goldLow: { wall: "#96765A", made: METAL, cell: [3, 5], hole: [0.06, 2.94, 0.9, 4.9], deep: 0.12, inner: HALL, panes: [2, 1], rim: 0.03, frame: "#7A5F46", shine: 0.4, tint: "#BC9468", lit: 0.7, gloss: 0.4, wear: 0.12 },
  fkiGlass: { wall: "#8D969B", made: METAL, cell: [1.65, 4], hole: [0.03, 1.62, 1.3, 3.96], deep: 0.12, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#6E7B83", shine: 0.44, tint: "#6F8C9C", lit: 0.14, gloss: 0.4, wear: 0.1 },
  fkiRim: { wall: "#7F8A90", made: METAL, joint: [1.65, 1.1, 0.02, 0], gloss: 0.4, wear: 0.15, groove: 0.65 },
  fkiHall: { wall: "#7A8388", made: METAL, cell: [3.3, 7], hole: [0.06, 3.24, 0.1, 6.8], deep: 0.15, inner: HALL, panes: [2, 2], rim: 0.04, frame: "#5C666B", shine: 0.32, lit: 0.9, gloss: 0.3, wear: 0.12 },
  lgStone: { wall: "#A5A39E", made: STONE, cell: [2.85, 3.9], hole: [0.6, 2.25, 0.85, 3.05], deep: 0.35, inner: WORK, panes: [1, 1], rim: 0.04, frame: "#4C5254", shine: 0.32, tint: "#5F6E78", lit: 0.2, joint: [1.42, 1.3, 0.016, 0], gloss: 0.12, wear: 0.3, groove: 0.72 },
  lgBase: { wall: "#96948F", made: STONE, cell: [5.7, 11], hole: [0.7, 5, 2.6, 10], deep: 0.8, inner: HALL, panes: [3, 2], rim: 0.05, frame: "#3E4446", shine: 0.28, lit: 0.9, joint: [1.42, 0.9, 0.018, 0], gloss: 0.12, wear: 0.3, groove: 0.7 },
  asmWall: { wall: "#C6C1B6", made: STONE, cell: [3.15, 5.2], hole: [0.62, 2.53, 1.5, 4.7], deep: 0.9, inner: WORK, panes: [2, 1], bar: 0.06, rim: 0.08, frame: "#3A3832", shine: 0.26, tint: "#6E7F86", lit: 0.3, joint: [1.05, 0.65, 0.016, 0], gloss: 0.06, wear: 0.4, groove: 0.75, flood: -0.4 },
  asmDark: { wall: "#8E887B", made: STONE, joint: [1.05, 0.65, 0.016, 0], wear: 0.3, groove: 0.75 },
  asmScreen: { wall: "#5A4C3C", made: METAL, cell: [1.6, 2.4], hole: [0.14, 1.46, 0.14, 2.26], deep: 0.3, inner: HALL, panes: [2, 2], bar: 0.07, rim: 0.06, frame: "#4A3E30", shine: 0.22, tint: "#9A8B72", lit: 0.7, gloss: 0.2, wear: 0.25 },
  asmDoor: { wall: "#3E352B", made: METAL, cell: [2.4, 5.2], hole: [0.12, 2.28, 0, 5], deep: 0.15, inner: HALL, panes: [2, 1], bar: 0.08, rim: 0.05, frame: "#6E5A40", shine: 0.2, lit: 0.9, gloss: 0.25, wear: 0.15 },
  asmBase: { wall: "#B4AFA3", made: STONE, joint: [1.4, 0.7, 0.018, 0.5], gloss: 0.04, wear: 0.5, groove: 0.7 },
  asmEave: { wall: "#CDC9BF", made: STONE, joint: [1.6, 3, 0.02, 0], gloss: 0.06, wear: 0.5, groove: 0.75, flood: 0.1 },
  asmSoffit: { wall: "#B9B3A6", made: CAST, joint: [4, 4, 0.05, 0], wear: 0.3, groove: 0.6, flood: 0.3 },
  asmDrum: { wall: "#CFCBC2", made: STONE, cell: [3.5, 5], hole: [0.9, 2.6, 0.9, 4.1], deep: 1.4, inner: HALL, panes: [1, 1], rim: 0.05, frame: "#4A4840", shine: 0.2, lit: 0.6, wear: 0.35, flood: 0.12 },
  asmDome: { wall: "#97B3A8", made: COPPER, extra: [SEAM, "#7C9A8F", 0, 0.1, 1.6], wear: 0.45, flood: 0.14 },
  asmLibrary: { wall: "#C3BEB3", made: STONE, cell: [3.3, 5], hole: [0.95, 2.35, 0.5, 4.8], deep: 0.7, inner: WORK, panes: [1, 2], bar: 0.06, rim: 0.06, frame: "#3A3832", shine: 0.26, tint: "#6E7F86", lit: 0.35, joint: [1.1, 0.62, 0.016, 0], gloss: 0.06, wear: 0.4, groove: 0.75, flood: -0.3 },
  gospelWall: { wall: "#6B4A40", made: PAINT, cell: [7.8, 16], hole: [1.7, 6.1, 0.8, 15.2], deep: 0.5, inner: HALL, panes: [4, 8], bar: 0.06, rim: 0.08, frame: "#5F8088", shine: 0.26, tint: "#7FB4BC", lit: 0.7, joint: [1.2, 0.6, 0.016, 0], wear: 0.35, groove: 0.75 },
  gospelBase: { wall: "#64473E", made: PAINT, cell: [7.8, 9], hole: [0.8, 7, 3.2, 8], deep: 0.4, inner: HALL, panes: [4, 1], rim: 0.06, frame: "#3A2E2A", shine: 0.25, lit: 0.8, joint: [1.2, 0.6, 0.016, 0], wear: 0.35, groove: 0.75 },
  gospelBand: { wall: "#5B3F37", made: PAINT, joint: [2.4, 1.8, 0.03, 0], gloss: 0.1, wear: 0.3, groove: 0.7 },
  gospelTower: { wall: "#77564A", made: PAINT, joint: [1.2, 0.6, 0.016, 0], gloss: 0.06, wear: 0.35, groove: 0.75, flood: -0.3 },
  gospelDome: { wall: "#A3AE9C", made: METAL, extra: [SEAM, "#5F6A67", 0, 0.1, 1.2], gloss: 0.15, wear: 0.4 },
  // ── 용산
  nmkWall: { wall: "#C2BCB0", made: STONE, joint: [2.4, 1.2, 0.02, 0.5], gloss: 0.05, wear: 0.4, groove: 0.76, flood: -0.4 },
  nmkLow: { wall: "#A8A297", made: STONE, joint: [1.6, 0.6, 0.03, 0.5], gloss: 0.04, wear: 0.5, groove: 0.62 },
  nmkCeil: { wall: "#B3ADA1", made: CAST, joint: [6, 6, 0.06, 0], wear: 0.25, groove: 0.6, flood: 0.3 },
  nmkDisc: { wall: "#6F7B74", made: METAL, extra: [SEAM, "#57625C", 0, 0.08, 0.9], gloss: 0.15, wear: 0.4 },
  nmkGlass: { wall: "#7F8C8F", made: METAL, cell: [2, 3.4], hole: [0.06, 1.94, 0.06, 3.34], deep: 0.12, inner: HALL, panes: [1, 1], rim: 0.04, frame: "#8E9B9E", shine: 0.34, tint: "#8DB0B4", lit: 0.75, gloss: 0.3, wear: 0.15 },
  warStone: { wall: "#B1A99B", made: STONE, joint: [1.3, 0.65, 0.02, 0.5], gloss: 0.04, wear: 0.5, groove: 0.7, flood: -0.4 },
  warWall: { wall: "#B1A99B", made: STONE, cell: [4.4, 12], hole: [1.1, 3.3, 5.4, 10.6], deep: 0.8, inner: HALL, panes: [2, 3], bar: 0.07, rim: 0.08, frame: "#3E3B36", shine: 0.24, lit: 0.45, joint: [1.1, 0.65, 0.02, 0], gloss: 0.04, wear: 0.5, groove: 0.7, flood: -0.4 },
  warGlass: { wall: "#3C4A48", made: METAL, cell: [2.2, 3.2], hole: [0.08, 2.12, 0.08, 3.12], deep: 0.2, inner: HALL, panes: [1, 1], rim: 0.05, frame: "#31504B", shine: 0.26, tint: "#7FA8A0", lit: 0.85, gloss: 0.25, wear: 0.15 },
  warTeal: { wall: "#3F8079", made: METAL, cell: [1.8, 4.2], hole: [0.08, 1.72, 0.2, 4], deep: 0.1, inner: HALL, panes: [1, 1], rim: 0.04, frame: "#2F6660", shine: 0.35, tint: "#6FB8AE", lit: 0.8, gloss: 0.3, wear: 0.15 },
  warDrum: { wall: "#A9A294", made: STONE, cell: [2.6, 5.4], hole: [0.7, 1.9, 1, 4.4], deep: 0.7, inner: HALL, panes: [1, 2], rim: 0.06, frame: "#3E3B36", shine: 0.22, lit: 0.7, wear: 0.4, flood: 0.1 },
  warDome: { wall: "#7E948A", made: COPPER, extra: [SEAM, "#667A71", 0, 0.1, 1.2], wear: 0.45 },
  warName: { wall: "#2E2F30", made: STONE, joint: [1.2, 2, 0.02, 0], gloss: 0.4, wear: 0.15, groove: 1.5 },
  iparkPanel: { wall: "#A7ABAC", made: METAL, joint: [2.4, 1.2, 0.022, 0], extra: [LINE, "#7D8385", 0, 0.12, 7.2], gloss: 0.16, wear: 0.4, groove: 0.68, flood: 0.05 },
  iparkShop: { wall: "#7F8587", made: METAL, cell: [6, 9], hole: [0.3, 5.7, 0.2, 5.4], deep: 0.4, inner: SHOP, panes: [3, 1], rim: 0.06, frame: "#4A5052", shine: 0.2, lit: 0.8, joint: [2, 1.2, 0.022, 0], gloss: 0.16, wear: 0.35, groove: 0.68 },
  iparkDrum: { wall: "#4A5E6E", made: METAL, cell: [1.9, 5.1], hole: [0.05, 1.85, 0.4, 5.05], deep: 0.1, inner: HALL, panes: [1, 2], rim: 0.03, frame: "#3C5060", shine: 0.42, tint: "#4F7FA6", lit: 0.5, gloss: 0.35, wear: 0.12 },
  iparkHall: { wall: "#C9CDCD", made: METAL, cell: [4.5, 11], hole: [0.06, 4.44, 0.1, 10.8], deep: 0.12, inner: HALL, panes: [2, 2], rim: 0.04, frame: "#8D9496", shine: 0.26, lit: 0.95, gloss: 0.25, wear: 0.1 },
  amoreFin: { wall: "#D3D5D3", made: METAL, cell: [1.35, 4.6], hole: [0.62, 1.35, 0.5, 4.6], deep: 0.5, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#A4ACAF", shine: 0.2, tint: "#9FB2BA", lit: 0.12, joint: [0.27, 4.6, 0.05, 0], gloss: 0.12, wear: 0.12, groove: 0.6 },
  amoreGlass: { wall: "#B5BCBD", made: METAL, cell: [2.7, 4.6], hole: [0.06, 2.64, 0.4, 4.5], deep: 0.12, inner: WORK, panes: [1, 1], rim: 0.03, frame: "#8D979B", shine: 0.3, tint: "#8FA9B4", lit: 0.4, gloss: 0.2, wear: 0.12 },
  amoreWhite: { wall: "#C9CCCA", made: CAST, joint: [2.7, 4.6, 0.02, 0], wear: 0.2, groove: 0.8, flood: 0.16 },
  domeHall: { wall: "#9C9A94", made: MATTER.concrete, cell: [6, 8], hole: [0.35, 5.65, 0, 6.2], deep: 1.2, inner: HALL, panes: [4, 1], bar: 0.06, rim: 0.05, frame: "#3B4043", shine: 0.2, tint: "#8FA0A6", lit: 0.7, wear: 0.35 },
  domeLow: { wall: "#7E8487", made: METAL, extra: [SLAT, "#5B6164", 0, 0, 1.2], wear: 0.3 },
  domeShell: { wall: "#AEB9BF", made: METAL, joint: [4.6, 1.55, 0.05, 0.5], gloss: 0.42, wear: 0.2, groove: 0.5, extra: [SLAT, "#6E7B83", 0, 0, 3.1] },
  domeBrow: { wall: "#8E999F", made: METAL, joint: [6, 6, 0.05, 0], gloss: 0.3, wear: 0.3, groove: 0.6 },
  domeGap: { wall: "#2C3336", made: METAL, cell: [3, 4.2], hole: [0.1, 2.9, 0.2, 4], deep: 0.3, inner: HALL, panes: [1, 1], rim: 0.04, frame: "#2A2F32", shine: 0.2, lit: 0.6 },
  domeSkin: { wall: "#E9EBEA", made: PAINT, joint: [5.2, 40, 0.09, 0], gloss: 0.06, wear: 0.12, groove: 0.82, flood: 0.1 },
  squareWall: { wall: "#BDB8AE", made: STONE, joint: [2.4, 1.2, 0.02, 0.5], gloss: 0.1, wear: 0.25, groove: 0.75, extra: [LINE, "#8E8A82", 0.18, 0, 6] },
  squareGrey: { wall: "#878C8E", made: METAL, joint: [3, 1.5, 0.03, 0], gloss: 0.22, wear: 0.2, groove: 0.7, extra: [LINE, "#5E6467", 0.3, 0, 6] },
  squareShop: { wall: "#5F6467", made: METAL, cell: [6, 8.4], hole: [0.25, 5.75, 0.1, 6.4], deep: 0.35, inner: SHOP, panes: [3, 1], bar: 0.05, rim: 0.05, frame: "#3E4447", shine: 0.18, tint: "#A8BCC4", lit: 0.95, gloss: 0.2 },
  squareGlass: { wall: "#A9B2B5", made: METAL, cell: [2.35, 3], hole: [0.05, 2.3, 0.05, 2.95], deep: 0.1, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#C5CCCE", shine: 0.3, tint: "#93B3BE", lit: 0.5, gloss: 0.4 },
  squareRoof: { wall: "#C9CFD0", made: METAL, cell: [2.2, 2.2], hole: [0.08, 2.12, 0.08, 2.12], deep: 0.05, inner: HALL, panes: [1, 1], rim: 0.02, frame: "#D4D9DA", shine: 0.35, tint: "#86AFC0", lit: 0.4, gloss: 0.4 },
  squareLouver: { wall: "#8C958F", made: METAL, cell: [6, 3.9], hole: [0.1, 5.9, 0.2, 3.7], deep: 0.7, inner: WORK, panes: [4, 1], bar: 0.05, rim: 0.03, frame: "#6E7974", shine: 0.2, tint: "#7F958F", lit: 0.12, gloss: 0.2, extra: [SLAT, "#5E6763", 0, 0, 0.65] },
  squareTower: { wall: "#A7B0AB", made: METAL, cell: [1.2, 3.9], hole: [0.07, 1.13, 1.1, 3.85], deep: 0.14, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#8D9792", shine: 0.34, tint: "#86A39C", lit: 0.13, gloss: 0.35, wear: 0.12 },
  technoWall: { wall: "#C2BFB6", made: STONE, joint: [1.8, 1.2, 0.02, 0.5], gloss: 0.08, wear: 0.35, groove: 0.75, extra: [LINE, "#8B9BA3", 0.24, 0, 4.8] },
  technoGlass: { wall: "#6E8794", made: METAL, cell: [1.6, 4], hole: [0.04, 1.56, 1.2, 3.96], deep: 0.12, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#5F7786", shine: 0.42, tint: "#5F8296", lit: 0.13, gloss: 0.4, wear: 0.12 },
  technoFrame: { wall: "#D3D3CD", made: PAINT, joint: [2.2, 4, 0.03, 0], gloss: 0.12, wear: 0.3, groove: 0.8, flood: 0.03 },
  dcubeStore: { wall: "#B8B0A2", made: STONE, joint: [1.6, 5.2, 0.05, 0.5], gloss: 0.12, wear: 0.2, groove: 0.7, extra: [POST, "#94897A", 0, 0.35, 3.2] },
  dcubeGlass: { wall: "#7C8C96", made: METAL, cell: [1.5, 4], hole: [0.04, 1.46, 0.95, 3.96], deep: 0.12, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#6B7E8A", shine: 0.42, tint: "#6E8DA0", lit: 0.13, gloss: 0.42, wear: 0.1 },
  dcubeFin: { wall: "#B9C1C5", made: METAL, extra: [POST, "#7C868B", 0, 0.5, 1.5], gloss: 0.25, wear: 0.2 },
  kbsWall: { wall: "#8E9291", made: MATTER.concrete, cell: [5.25, 5.4], hole: [0.4, 4.85, 1.1, 4.7], deep: 0.4, inner: WORK, panes: [3, 1], bar: 0.06, rim: 0.05, frame: "#3E4446", shine: 0.24, tint: "#7C9099", lit: 0.25, wear: 0.4 },
  kbsFascia: { wall: "#D2D0C8", made: STONE, joint: [2.6, 1.7, 0.02, 0], gloss: 0.06, wear: 0.4, groove: 0.75 },
  kbsNew: { wall: "#C6C4BD", made: STONE, cell: [3.6, 4.2], hole: [0.35, 3.25, 1.2, 3.3], deep: 0.25, inner: WORK, panes: [2, 1], bar: 0.05, rim: 0.05, frame: "#5C6467", shine: 0.26, tint: "#7F97A2", lit: 0.2, joint: [1.2, 0.7, 0.018, 0], gloss: 0.08, wear: 0.35, groove: 0.75 },
  kbsDrum: { wall: "#C9C6BC", made: STONE, joint: [1.6, 1.1, 0.025, 0.5], gloss: 0.08, wear: 0.35, groove: 0.7 },
  cupMall: { wall: "#B0ACA3", made: MATTER.concrete, cell: [7.2, 7], hole: [0.7, 6.5, 1.6, 6], deep: 0.8, inner: SHOP, panes: [4, 1], bar: 0.05, rim: 0.05, frame: "#4A5053", shine: 0.2, tint: "#93A6AD", lit: 0.8, joint: [1.8, 1.4, 0.02, 0], wear: 0.45, groove: 0.75 },
  cupDeck: { wall: "#A89F92", made: STONE, joint: [1.6, 1.6, 0.03, 0.5], wear: 0.45, groove: 0.75 },
  cupHall: { wall: "#83888A", made: MATTER.concrete, cell: [6, 7], hole: [0.4, 5.6, 0, 5], deep: 1.2, inner: HALL, panes: [3, 1], bar: 0.06, rim: 0.04, frame: "#3B4144", shine: 0.16, lit: 0.6, wear: 0.4 },
  cupRib: { wall: "#6B6C69", made: METAL, extra: [SLAT, "#44474A", 0, 0, 0.9], gloss: 0.14, wear: 0.35 },
  cupSeat: { wall: "#B9B4B0", made: PAINT, wear: 0.3, extra: [LINE, "#5C6064", 0.16, 0.66, 0.85] },
  cupSkin: { wall: "#F0F1EE", made: PAINT, gloss: 0.05, wear: 0.08, flood: 0.12 },
  cupSign: { wall: "#A7ABAB", made: METAL, joint: [4.6, 4.2, 0.03, 0], gloss: 0.2, wear: 0.25, groove: 0.7 },
  cupUnder: { wall: "#E8E6DE", made: PAINT, wear: 0.08, flood: 0.3 },
  cupLow: { wall: "#A9A29E", made: PAINT, wear: 0.3, extra: [LINE, "#9E3A34", 0.05, 0.76, 0.85] },
  mbcWall: { wall: "#8A7466", made: STONE, cell: [3.2, 4.6], hole: [0.3, 1.5, 1.2, 3.9], deep: 0.3, inner: WORK, panes: [1, 1], rim: 0.05, frame: "#3E4244", shine: 0.26, tint: "#7F97A2", lit: 0.2, joint: [1.6, 0.9, 0.02, 0.5], gloss: 0.12, wear: 0.25, groove: 0.7 },
  mbcGlass: { wall: "#8FA3A8", made: METAL, cell: [1.6, 4.4], hole: [0.04, 1.56, 0.8, 4.36], deep: 0.12, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#A8B8BC", shine: 0.4, tint: "#7FA5AC", lit: 0.15, gloss: 0.4, wear: 0.1 },
  mbcLouver: { wall: "#DADDDC", made: METAL, cell: [9.6, 1.6], hole: [0.04, 9.56, 0.85, 1.56], deep: 0.45, inner: WORK, panes: [6, 1], bar: 0.03, rim: 0.02, frame: "#9AA6A9", shine: 0.22, tint: "#7E979D", lit: 0.14, gloss: 0.16, wear: 0.12 },
  mbcEgg: { wall: "#E6E8E7", made: METAL, joint: [2.4, 1.8, 0.03, 0.5], gloss: 0.22, wear: 0.08, groove: 0.82, flood: 0.08 },
  dmcStone: { wall: "#B4B1A8", made: STONE, cell: [4.2, 5.4], hole: [0.4, 3.8, 1, 4.4], deep: 0.3, inner: WORK, panes: [2, 1], bar: 0.05, rim: 0.05, frame: "#4A5154", shine: 0.26, lit: 0.3, joint: [1.4, 0.9, 0.02, 0], gloss: 0.08, wear: 0.3, groove: 0.75 },
  dmcGlass: { wall: "#93A2A6", made: METAL, cell: [1.5, 4.2], hole: [0.04, 1.46, 0.9, 4.16], deep: 0.1, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#9FAFB4", shine: 0.42, tint: "#739AA6", lit: 0.14, gloss: 0.42, wear: 0.1 },
  dmcPrism: { wall: "#A5B7BD", made: METAL, joint: [1.5, 2.1, 0.05, 0], gloss: 0.6, wear: 0.06, groove: 0.6, flood: 0.1 },
  dokStone: { wall: "#A29885", made: STONE, joint: [1.05, 0.5, 0.03, 0.5], gloss: 0.03, wear: 0.75, groove: 0.5, flood: -0.45 },
  jailBrick: { wall: "#80574A", made: MATTER.red, cell: [2.5, 3.6], hole: [0.75, 1.75, 1.3, 2.75], deep: 0.32, inner: WORK, panes: [3, 2], bar: 0.05, rim: 0.1, frame: "#4D5557", shine: 0.16, lit: 0.12, wear: 0.55, flood: -0.2 },
  jailPlain: { wall: "#7E5548", made: MATTER.red, wear: 0.6, flood: -0.2 },
  jailTile: { wall: "#5B5F60", made: MATTER.concrete, wear: 0.45, extra: [TILE, "#000000", 0, 0, 0.36] },
  jailHall: { wall: "#85604F", made: MATTER.red, cell: [2.7, 4.1], hole: [0.7, 2, 1, 3.1], deep: 0.3, inner: HALL, panes: [2, 3], bar: 0.06, rim: 0.14, frame: "#D8D2C4", shine: 0.22, lit: 0.35, wear: 0.45, flood: -0.22 },
  eccFloor: { wall: "#A39E95", made: STONE, joint: [1.8, 0.9, 0.03, 0.5], wear: 0.4, groove: 0.7 },
  eccStep: { wall: "#B3AEA4", made: STONE, joint: [2.2, 40, 0.02, 0], wear: 0.35, groove: 0.8, extra: [LINE, "#7F7A72", 0, 0.12, 0.8] },
  eccLawn: { wall: "#66733E", made: MATTER.grass, wear: 0.4 },
  eccGlass: { wall: "#8E9C9A", made: METAL, cell: [2, 4.4], hole: [0.04, 1.96, 0.35, 4.34], deep: 0.12, inner: HALL, panes: [2, 1], bar: 0.05, rim: 0.03, frame: "#A8B2B0", shine: 0.34, tint: "#86A39E", lit: 0.45, gloss: 0.35, wear: 0.12 },
  sevBase: { wall: "#BDB6A8", made: STONE, cell: [3.6, 4.4], hole: [0.4, 3.2, 1.1, 3.6], deep: 0.25, inner: WORK, panes: [2, 1], bar: 0.05, rim: 0.05, frame: "#59615F", shine: 0.28, tint: "#7F97A2", lit: 0.3, joint: [1.2, 0.7, 0.018, 0], gloss: 0.08, wear: 0.25, groove: 0.75 },
  sevGrid: { wall: "#E2E1DB", made: PAINT, cell: [3.2, 3.9], hole: [0.45, 2.75, 1, 3.3], deep: 0.55, inner: HOME, panes: [2, 1], bar: 0.05, rim: 0.05, frame: "#8D989B", shine: 0.26, tint: "#8FA9B2", lit: 0.35, joint: [3.2, 3.9, 0.05, 0], gloss: 0.1, wear: 0.15, groove: 0.7 },
  dokBlock: { wall: "#A59B89", made: STONE, joint: [2.4, 1.2, 0.02, 0.5], gloss: 0.03, wear: 0.7, groove: 0.7, flood: -0.4 },
  dokPale: { wall: "#BDB5A6", made: STONE, wear: 0.6, flood: -0.4 },
  gimWall: { wall: "#77706A", made: STONE, cell: [6, 8.5], hole: [0.5, 5.5, 0.7, 7.6], deep: 0.9, inner: HALL, panes: [4, 3], bar: 0.06, rim: 0.05, frame: "#4A423B", shine: 0.26, tint: "#7F8F93", lit: 0.5, joint: [1.5, 1.1, 0.02, 0], gloss: 0.1, wear: 0.35, groove: 0.75 },
  gimShop: { wall: "#66615C", made: STONE, cell: [6, 7.4], hole: [0.35, 5.65, 0, 6], deep: 1, inner: HALL, panes: [4, 1], bar: 0.06, rim: 0.05, frame: "#3E3A36", shine: 0.2, tint: "#93A2A6", lit: 0.8, gloss: 0.1, wear: 0.35 },
  gimEave: { wall: "#5F5650", made: METAL, joint: [3, 2, 0.03, 0], gloss: 0.18, wear: 0.35, groove: 0.7 },
  gimRoof: { wall: "#62564F", made: MATTER.concrete, joint: [3, 3, 0.03, 0], wear: 0.6, groove: 0.75 },
  gimSky: { wall: "#9FB4BE", made: METAL, cell: [2.4, 2.4], hole: [0.06, 2.34, 0.06, 2.34], deep: 0.04, inner: HALL, panes: [1, 1], rim: 0.02, frame: "#B7C7CE", shine: 0.42, tint: "#5F93B4", lit: 0.35, gloss: 0.4 },
  gimBridge: { wall: "#D2D5D4", made: METAL, cell: [3, 3], hole: [0.3, 2.7, 1.1, 2.2], deep: 0.08, inner: HALL, panes: [1, 1], rim: 0.04, frame: "#6E777A", shine: 0.26, lit: 0.6, gloss: 0.15, wear: 0.3 },
  gimGlass: { wall: "#A7B2B5", made: METAL, cell: [2.5, 4], hole: [0.06, 2.44, 0.1, 3.94], deep: 0.12, inner: HALL, panes: [1, 2], bar: 0.05, rim: 0.03, frame: "#BAC4C6", shine: 0.32, tint: "#86A6AC", lit: 0.55, gloss: 0.35, wear: 0.12 },
  gimSilver: { wall: "#B9C1C3", made: METAL, gloss: 0.4, wear: 0.15, extra: [SEAM, "#7E898D", 0, 0, 1.6] },
  lgaWall: { wall: "#B5B1A8", made: CAST, joint: [1.8, 0.9, 0.018, 0], gloss: 0.05, wear: 0.4, groove: 0.72, extra: [DOTS, "#8D8981", 0.05, 0, 0.9] },
  lgaDrum: { wall: "#BCB9B1", made: CAST, joint: [1.8, 0.9, 0.018, 0], gloss: 0.05, wear: 0.35, groove: 0.75 },
  lgaGlass: { wall: "#9A9890", made: CAST, cell: [3.6, 16], hole: [0.12, 3.48, 0.3, 12.4], deep: 0.8, inner: HALL, panes: [2, 4], bar: 0.06, rim: 0.05, frame: "#5C6163", shine: 0.3, tint: "#8FA5AA", lit: 0.6, wear: 0.3 },
  lgaRoof: { wall: "#7D8382", made: METAL, joint: [6, 1.2, 0.04, 0], gloss: 0.15, wear: 0.35, groove: 0.75 },
  lgaMouth: { wall: "#4A4844", made: CAST, joint: [30, 1.1, 0.03, 0], wear: 0.3, groove: 0.6, flood: 0.5 },
  peaceRoof: { wall: "#8FA294", made: METAL, joint: [1.2, 6, 0.04, 0], gloss: 0.12, wear: 0.35, groove: 0.75 },
  peaceStone: { wall: "#C9C5BB", made: STONE, joint: [1.8, 1.2, 0.02, 0.5], gloss: 0.05, wear: 0.3, groove: 0.72, flood: -0.35 },
  peaceRail: { wall: "#9FB4BA", made: METAL, extra: [POST, "#C9CED0", 1.35, 0.07, 1.4], gloss: 0.5, wear: 0.05 },
  kspoGlass: { wall: "#7D8A90", made: METAL, cell: [2.4, 4.6], hole: [0.06, 2.34, 0.4, 4.5], deep: 0.14, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#B9C1C4", shine: 0.32, tint: "#7E99A4", lit: 0.6, gloss: 0.35, wear: 0.12 },
  kspoRoof: { wall: "#D9DBD8", made: METAL, joint: [1.1, 9, 0.03, 0], gloss: 0.12, wear: 0.22, groove: 0.8, flood: 0.03 },
  kspoFin: { wall: "#EEF0EF", made: PAINT, gloss: 0.06, wear: 0.12, flood: 0.14 },
  arenaBand: { wall: "#E3E5E3", made: METAL, joint: [3.2, 2.8, 0.03, 0], gloss: 0.2, wear: 0.15, groove: 0.75, flood: 0.08 },
  arenaSkin: { wall: "#F1F2EF", made: PAINT, gloss: 0.04, wear: 0.1, flood: 0.14 },
  poolWall: { wall: "#C6C3BA", made: MATTER.concrete, cell: [4.8, 8.8], hole: [0.5, 4.3, 1.2, 7.6], deep: 0.5, inner: HALL, panes: [3, 3], bar: 0.06, rim: 0.05, frame: "#8D999C", shine: 0.3, tint: "#8CA6AE", lit: 0.45, joint: [2.4, 2.2, 0.02, 0], wear: 0.35, groove: 0.75 },
  poolRoof: { wall: "#DEDFDA", made: METAL, joint: [1.4, 12, 0.03, 0], gloss: 0.1, wear: 0.25, groove: 0.82 },
  poolSky: { wall: "#6F93B4", made: METAL, joint: [6, 2, 0.12, 0], gloss: 0.55, wear: 0.06, groove: 1.5, flood: 0.08 },
  wooriSkin: { wall: "#DCDDDA", made: METAL, joint: [1.5, 3.5, 0.03, 0], gloss: 0.22, wear: 0.15, groove: 0.7, flood: 0.03 },
  hallSkin: { wall: "#7F8688", made: METAL, extra: [SLAT, "#565D60", 0, 0, 0.5], gloss: 0.2, wear: 0.25 },
  olyGlass: { wall: "#96A4A8", made: METAL, cell: [2, 4.4], hole: [0.05, 1.95, 0.1, 4.34], deep: 0.12, inner: HALL, panes: [1, 2], bar: 0.04, rim: 0.03, frame: "#C3CBCD", shine: 0.34, tint: "#8FAAB2", lit: 0.65, gloss: 0.35, wear: 0.1 },
  olyRoof: { wall: "#E4E5E1", made: METAL, joint: [2, 14, 0.025, 0], gloss: 0.08, wear: 0.15, groove: 0.85, flood: 0.02 },
  buddhaWall: { wall: "#B9B4A8", made: STONE, joint: [0.6, 0.78, 0.09, 0], extra: [POST, "#6E6A61", 0.6, 0.56, 0.3], gloss: 0.03, wear: 0.4, groove: 0.6 },
  buddhaStone: { wall: "#CBC7BD", made: STONE, gloss: 0.03, wear: 0.3, flood: 0.3 },
  gangWall: { wall: "#CFC7BA", made: STONE, cell: [5.4, 5.2], hole: [0.7, 4.7, 1.5, 3.9], deep: 0.25, inner: WORK, panes: [3, 1], bar: 0.06, rim: 0.05, frame: "#5C6568", shine: 0.32, tint: "#6E8C9C", lit: 0.2, joint: [1.35, 1.3, 0.02, 0.5], gloss: 0.06, wear: 0.4, groove: 0.72 },
  gangGlass: { wall: "#6E8894", made: METAL, cell: [1.8, 4.2], hole: [0.04, 1.76, 0.9, 4.16], deep: 0.1, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#8FA2AA", shine: 0.4, tint: "#5F8AA2", lit: 0.25, gloss: 0.4, wear: 0.12 },
  gangTower: { wall: "#8E9DA3", made: METAL, cell: [1.93, 3.85], hole: [0.04, 1.89, 0.95, 3.8], deep: 0.1, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#A7B3B8", shine: 0.42, tint: "#5C869C", lit: 0.14, gloss: 0.4, wear: 0.1 },
  gangEnd: { wall: "#C9CCC9", made: METAL, cell: [3.2, 3.85], hole: [0.03, 3.17, 1.5, 3.8], deep: 0.12, inner: WORK, panes: [2, 1], bar: 0.04, rim: 0.02, frame: "#8FA0A6", shine: 0.4, tint: "#6A929F", lit: 0.12, gloss: 0.3, wear: 0.15 },
  gangBase: { wall: "#8A6A57", made: STONE, joint: [1.4, 0.9, 0.02, 0.5], extra: [LINE, "#C8BFB2", 0.3, 0, 3.9], gloss: 0.12, wear: 0.3, groove: 0.7 },
  gangSlope: { wall: "#C0A198", made: METAL, extra: [SEAM, "#000000", 0, 0, 1.4], gloss: 0.14, wear: 0.35 },
  greenhouse: { wall: "#C6CFD2", made: METAL, cell: [2.5, 2.6], hole: [0.06, 2.44, 0.06, 2.54], deep: 0.08, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#DDE3E4", shine: 0.4, tint: "#6C97B0", lit: 0.7, gloss: 0.4, wear: 0.1 },
  bitWall: { wall: "#D2D0CA", made: METAL, cell: [6, 5.4], hole: [0.4, 5.6, 2.1, 3.9], deep: 0.2, inner: SHOP, panes: [4, 1], bar: 0.05, rim: 0.05, frame: "#6D777B", shine: 0.3, tint: "#7E9AA6", lit: 0.35, joint: [1.5, 1.35, 0.02, 0], gloss: 0.14, wear: 0.25, groove: 0.75 },
  bitGlass: { wall: "#AEBBC0", made: METAL, cell: [1.8, 4.4], hole: [0.04, 1.76, 0.06, 4.34], deep: 0.1, inner: SHOP, panes: [1, 1], rim: 0.02, frame: "#C9D1D3", shine: 0.38, tint: "#7DA6B4", lit: 0.55, gloss: 0.4, wear: 0.1 },
  bitSkin: { wall: "#E6E7E4", made: METAL, joint: [3.2, 1.6, 0.03, 0], gloss: 0.12, wear: 0.15, groove: 0.78, flood: 0.05 },
  bitRoof: { wall: "#DDE2E2", made: METAL, cell: [3.4, 3.8], hole: [0.1, 3.3, 0.1, 3.7], deep: 0.1, inner: HALL, panes: [2, 2], bar: 0.05, rim: 0.03, frame: "#EDF0F0", shine: 0.35, tint: "#6FA3A8", lit: 0.8, gloss: 0.35, wear: 0.15 },
  iparkGlass: { wall: "#7F939B", made: METAL, cell: [1.6, 4], hole: [0.03, 1.57, 0.9, 3.96], deep: 0.1, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#93A5AC", shine: 0.42, tint: "#6A919E", lit: 0.16, gloss: 0.45, wear: 0.08 },
  iparkBack: { wall: "#B9C2C3", made: METAL, cell: [2.8, 4], hole: [0.05, 2.75, 1.2, 3.8], deep: 0.12, inner: WORK, panes: [2, 1], bar: 0.04, rim: 0.02, frame: "#8D9A9E", shine: 0.36, tint: "#739AA2", lit: 0.12, gloss: 0.3, wear: 0.15 },
  iparkFin: { wall: "#DDE0DE", made: METAL, extra: [SLAT, "#9FABAD", 0, 0, 1.3], gloss: 0.2, wear: 0.15, flood: 0.04 },
  ipkPanel: { wall: "#4C5B63", made: METAL, joint: [1.6, 1.6, 0.03, 0], gloss: 0.4, wear: 0.1, groove: 0.7 },
  iparkStone: { wall: "#77766F", made: STONE, joint: [1.2, 0.8, 0.02, 0.5], gloss: 0.1, wear: 0.3, groove: 0.7 },
  walkerWall: { wall: "#C4B9A7", made: STONE, cell: [5, 4.7], hole: [0.5, 4.5, 0.9, 3.7], deep: 0.35, inner: HALL, panes: [3, 1], bar: 0.06, rim: 0.05, frame: "#57524B", shine: 0.26, tint: "#8C9A9A", lit: 0.45, joint: [1.25, 0.8, 0.02, 0.5], gloss: 0.05, wear: 0.35, groove: 0.7 },
  walkerPanel: { wall: "#D0C7B7", made: MATTER.concrete, joint: [3, 3.6, 0.03, 0], gloss: 0.05, wear: 0.35, groove: 0.76, flood: 0.04 },
  walkerRoof: { wall: "#A2937E", made: METAL, extra: [SEAM, "#000000", 0, 0, 3.4], gloss: 0.08, wear: 0.4 },
  walkerBase: { wall: "#8E8272", made: STONE, cell: [4, 4.5], hole: [0.3, 3.7, 0.2, 3.7], deep: 0.4, inner: HALL, panes: [2, 1], bar: 0.06, rim: 0.05, frame: "#3F3B36", shine: 0.24, tint: "#90938A", lit: 0.7, gloss: 0.08, wear: 0.3 },
  walkerRoom: { wall: "#D6CDBD", made: MATTER.concrete, cell: [4, 3.15], hole: [0.28, 3.72, 0.95, 2.85], deep: 1.1, inner: HOME, panes: [2, 1], bar: 0.06, rim: 0.06, frame: "#5D564C", shine: 0.24, tint: "#7F8B8C", lit: 0.4, gloss: 0.04, wear: 0.3, flood: 0.03 },
  walkerDisc: { wall: "#BDB6A8", made: STONE, joint: [1.4, 1.4, 0.03, 0.5], wear: 0.4, groove: 0.75 },
  walkerLight: { wall: "#E8DCC2", made: PAINT, joint: [2.4, 2.4, 0.05, 0], wear: 0.08, groove: 0.8, flood: 0.75 },
  vistaGlass: { wall: "#5E6A6C", made: METAL, cell: [2.2, 4.8], hole: [0.05, 2.15, 0.1, 4.7], deep: 0.12, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#3E4648", shine: 0.38, tint: "#7F9CA2", lit: 0.6, gloss: 0.4, wear: 0.1 },
  vistaRoom: { wall: "#E3E1DB", made: PAINT, cell: [4.4, 3.35], hole: [0.3, 4.1, 0.55, 3.1], deep: 0.5, inner: HOME, panes: [2, 1], bar: 0.05, rim: 0.05, frame: "#4A5153", shine: 0.34, tint: "#6F8F9A", lit: 0.4, gloss: 0.1, wear: 0.12, flood: 0.05 },
  asanStone: { wall: "#B7B5AE", made: STONE, joint: [1.6, 1.1, 0.02, 0.5], gloss: 0.06, wear: 0.35, groove: 0.72 },
  asanWard: { wall: "#C1BFB8", made: STONE, cell: [6.6, 3.8], hole: [0.7, 5.9, 0.75, 3.2], deep: 0.3, inner: HOME, panes: [4, 1], bar: 0.06, rim: 0.05, frame: "#7F8C8E", shine: 0.34, tint: "#5F9498", lit: 0.45, joint: [3.3, 1.9, 0.02, 0], gloss: 0.07, wear: 0.3, groove: 0.74 },
  asanGlass: { wall: "#8FA5A7", made: METAL, cell: [2, 3.8], hole: [0.04, 1.96, 0.7, 3.76], deep: 0.1, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#A9B9BA", shine: 0.4, tint: "#5C9096", lit: 0.3, gloss: 0.4, wear: 0.1 },
  asanLow: { wall: "#BBB9B1", made: STONE, cell: [8, 5], hole: [0.8, 7.2, 1.1, 4], deep: 0.35, inner: WORK, panes: [5, 1], bar: 0.06, rim: 0.05, frame: "#7F8C8E", shine: 0.32, tint: "#6B979B", lit: 0.35, joint: [2, 1.25, 0.02, 0.5], gloss: 0.07, wear: 0.35, groove: 0.74 },
  asanSolar: { wall: "#2E3B47", made: METAL, joint: [2, 1.1, 0.06, 0], gloss: 0.4, wear: 0.08, groove: 2 },
  smcStone: { wall: "#A9A59B", made: STONE, joint: [1.5, 0.9, 0.02, 0.5], gloss: 0.05, wear: 0.35, groove: 0.7 },
  smcWall: { wall: "#CDCEC9", made: METAL, cell: [6, 4.2], hole: [0.3, 5.7, 1.1, 3.3], deep: 0.2, inner: WORK, panes: [4, 1], bar: 0.05, rim: 0.05, frame: "#7F898A", shine: 0.34, tint: "#78989A", lit: 0.35, joint: [3, 2.1, 0.02, 0], gloss: 0.14, wear: 0.2, groove: 0.78 },
  smcBand: { wall: "#D6D8D4", made: METAL, cell: [3, 4.2], hole: [0, 3, 1.45, 3.75], deep: 0.16, inner: HOME, panes: [2, 1], bar: 0.04, rim: 0.03, frame: "#93A09F", shine: 0.38, tint: "#6F9795", lit: 0.4, joint: [3, 4.2, 0.02, 0], gloss: 0.16, wear: 0.15, groove: 0.8, flood: 0.02 },
  smcAtrium: { wall: "#C9D2D2", made: METAL, cell: [2.4, 2.4], hole: [0.06, 2.34, 0.06, 2.34], deep: 0.08, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#D9DFDF", shine: 0.36, tint: "#84A9AB", lit: 0.7, gloss: 0.35, wear: 0.1 },
  asanRoof: { wall: "#7B9683", made: MATTER.concrete, wear: 0.7 },
  giwaBlue: { wall: "#2F5F78", made: MATTER.concrete, wear: 0.25, gloss: 0.18, extra: [TILE, "#000000", 0, 0, 0.42] },
  shrineDoor: { wall: "#6A2C21", made: PAINT, joint: [1.84, 4.8, 0.05, 0], wear: 0.25, groove: 0.6 },
  ironGlass: { wall: "#E3E8E6", made: PAINT, cell: [0.92, 1.5], hole: [0.05, 0.87, 0.05, 1.45], deep: 0.06, inner: HALL, panes: [1, 2], bar: 0.03, rim: 0.02, frame: "#EEF1EF", shine: 0.3, tint: "#8FB0AE", lit: 0.7, gloss: 0.3, wear: 0.12 },
  mosqueWhite: { wall: "#DEDCD5", made: MATTER.plaster, wear: 0.3, flood: 0.08 },
  mosqueSchool: { wall: "#D3CFC4", made: MATTER.plaster, cell: [2.9, 3.2], hole: [0.7, 2.2, 0.95, 2.5], deep: 0.18, inner: SHOP, panes: [2, 1], bar: 0.05, rim: 0.07, frame: "#5E7F78", shine: 0.2, tint: "#8FA5A8", lit: 0.25, wear: 0.35 },
  mosqueLattice: { wall: "#E2E0D9", made: MATTER.plaster, extra: [DOTS, "#76878E", 0.3, 0.3, 0.62], wear: 0.2, flood: 0.1 },
  mosqueStone: { wall: "#A8A59D", made: STONE, joint: [0.9, 0.42, 0.02, 0.5], gloss: 0.04, wear: 0.4, groove: 0.68, flood: 0.03 },
  mosqueBlue: { wall: "#5B70A4", made: PAINT, extra: [DOTS, "#C6CEDF", 0.2, 0.2, 0.34], wear: 0.1, flood: 0.16 },
  mosqueTile: { wall: "#C9D3DB", made: PAINT, extra: [DOTS, "#7F95BC", 0.16, 0.24, 0.4], wear: 0.15, flood: 0.14 },
  mosqueDome: { wall: "#6A98BA", made: PAINT, extra: [DOTS, "#A9C6D6", 0.14, 0.3, 0.5], gloss: 0.3, wear: 0.15, flood: 0.12 },
  jcBase: { wall: "#C3C0B8", made: STONE, cell: [5.4, 4.6], hole: [0.7, 4.7, 0.6, 3.4], deep: 0.4, inner: HALL, panes: [3, 1], bar: 0.06, rim: 0.05, frame: "#566166", shine: 0.26, tint: "#7E97A2", lit: 0.6, joint: [1.35, 0.9, 0.02, 0.5], gloss: 0.06, wear: 0.35, groove: 0.72 },
  jcGlass: { wall: "#A9B4B8", made: METAL, cell: [1.95, 3.1], hole: [0.05, 1.9, 0.08, 3.02], deep: 0.12, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#C3CCCF", shine: 0.38, tint: "#5E8CA6", lit: 0.7, gloss: 0.35, wear: 0.1 },
  jcHall: { wall: "#7D888C", made: METAL, cell: [2.2, 7.2], hole: [0.05, 2.15, 0.05, 7.05], deep: 0.12, inner: HALL, panes: [1, 3], bar: 0.06, rim: 0.03, frame: "#99A4A8", shine: 0.32, tint: "#7FA3B2", lit: 0.8, gloss: 0.35, wear: 0.1 },
  jcWhite: { wall: "#D8DAD7", made: METAL, joint: [1.6, 1.9, 0.02, 0], gloss: 0.2, wear: 0.2, groove: 0.72, flood: 0.06 },
  jcRoof: { wall: "#D5D6D2", made: METAL, extra: [SEAM, "#000000", 0, 0, 1.3], gloss: 0.18, wear: 0.25, flood: 0.03 },
  shillaRoom: { wall: "#876B5B", made: STONE, cell: [4, 3.33], hole: [0.95, 3.05, 0.95, 2.55], deep: 0.35, inner: HOME, panes: [2, 1], bar: 0.06, rim: 0.06, frame: "#4A3D34", shine: 0.26, tint: "#6E7F86", lit: 0.35, joint: [1, 1.11, 0.02, 0.5], gloss: 0.06, wear: 0.3, groove: 0.76, flood: 0.03 },
  shillaEnd: { wall: "#876B5B", made: STONE, cell: [10.5, 3.33], hole: [4.6, 5.9, 0.6, 2.8], deep: 0.35, inner: HOME, rim: 0.06, frame: "#4A3D34", shine: 0.26, tint: "#6E7F86", lit: 0.3, joint: [1, 1.11, 0.02, 0.5], gloss: 0.06, wear: 0.3, groove: 0.76, flood: 0.03 },
  shillaWall: { wall: "#82665A", made: STONE, joint: [1, 1.11, 0.02, 0.5], gloss: 0.06, wear: 0.35, groove: 0.76, flood: 0.03 },
  shillaTop: { wall: "#745A4E", made: STONE, cell: [4, 7.4], hole: [0.4, 3.6, 0.9, 3.7], deep: 0.4, inner: HALL, panes: [2, 1], bar: 0.06, rim: 0.06, frame: "#3C312A", shine: 0.26, tint: "#74858B", lit: 0.6, joint: [1, 1.11, 0.02, 0.5], gloss: 0.06, wear: 0.3, groove: 0.76 },
  shillaBase: { wall: "#B9A892", made: STONE, cell: [6, 5.7], hole: [0.6, 5.4, 0.6, 4.5], deep: 0.45, inner: HALL, panes: [3, 1], bar: 0.07, rim: 0.06, frame: "#4B4238", shine: 0.22, tint: "#8C8F84", lit: 0.7, joint: [1.5, 0.95, 0.02, 0.5], gloss: 0.08, wear: 0.3, groove: 0.74 },
  shillaTile: { wall: "#34373A", made: MATTER.concrete, extra: [TILE, "#24272A", 0, 0, 0.42], wear: 0.25 },
  shillaDoor: { wall: "#5B4A3B", made: METAL, cell: [2.2, 8.4], hole: [0.08, 2.12, 0.2, 8.1], deep: 0.15, inner: HALL, panes: [1, 4], bar: 0.07, rim: 0.05, frame: "#4B3E32", shine: 0.2, tint: "#A8A08C", lit: 0.85, gloss: 0.25 },
  ntsConc: { wall: "#A99C85", made: CAST, joint: [3.6, 2.4, 0.02, 0], gloss: 0.04, wear: 0.45, groove: 0.76, flood: 0.03 },
  ntsGlass: { wall: "#6E6555", made: METAL, cell: [3.2, 4.3], hole: [0.08, 3.12, 0.08, 4.22], deep: 0.15, inner: HALL, panes: [2, 2], bar: 0.07, rim: 0.05, frame: "#7E735F", shine: 0.34, tint: "#5B87A4", lit: 0.45, gloss: 0.3, wear: 0.15 },
  ntsFar: { wall: "#5E7382", made: METAL, cell: [6.4, 12], hole: [0.9, 5.5, 0.3, 11.6], deep: 0.3, inner: HALL, panes: [2, 3], bar: 0.1, rim: 0.1, frame: "#A99C85", shine: 0.34, tint: "#5B87A4", lit: 0.7 },
  ntsRoof: { wall: "#A5A7A3", made: MATTER.concrete, wear: 0.55 },
  ntsWhite: { wall: "#C6C8C4", made: MATTER.concrete, joint: [6, 6, 0.02, 0], wear: 0.5, groove: 0.85 },
  ntsTan: { wall: "#8A806A", made: MATTER.concrete, wear: 0.55 },
  ntsStage: { wall: "#B5AA95", made: CAST, joint: [3.6, 2.4, 0.02, 0], extra: [POST, "#988D78", 0, 0.7, 4.7], gloss: 0.04, wear: 0.45, groove: 0.76 },
  ntsBack: { wall: "#AFA48E", made: CAST, cell: [4.6, 4.2], hole: [0.7, 3.9, 1.1, 3], deep: 0.3, inner: WORK, panes: [3, 1], bar: 0.06, rim: 0.06, frame: "#5D5A50", shine: 0.28, tint: "#6F8793", lit: 0.25, joint: [2.3, 2.1, 0.02, 0], gloss: 0.04, wear: 0.45, groove: 0.78 },
  ntsDrum: { wall: "#B9BFC0", made: METAL, cell: [2.6, 5.5], hole: [0.08, 2.52, 0.1, 5.3], deep: 0.15, inner: HALL, panes: [1, 2], bar: 0.06, rim: 0.04, frame: "#D2D7D7", shine: 0.34, tint: "#7C9AA6", lit: 0.7, gloss: 0.3, wear: 0.15 },
  ntsDome: { wall: "#8E989B", made: METAL, extra: [SEAM, "#000000", 0, 0, 1.1], gloss: 0.18, wear: 0.35 },
  hillMirror: { wall: "#A7BCC8", made: METAL, cell: [3.6, 3.4], hole: [0.035, 3.565, 0.05, 3.35], deep: 0.05, inner: HOME, panes: [2, 1], bar: 0.035, rim: 0.02, frame: "#B5C7D1", shine: 0.62, tint: "#3F7BAC", lit: 0.1, gloss: 0.5, wear: 0.05, lean: 0.9 },
  hyattStone: { wall: "#B7AD9B", made: STONE, joint: [1.4, 0.8, 0.02, 0.5], gloss: 0.05, wear: 0.4, groove: 0.72 },
  hyattCrown: { wall: "#55606A", made: METAL, joint: [2.4, 2.2, 0.03, 0], gloss: 0.3, wear: 0.15, groove: 0.6 },
  hyattLow: { wall: "#BFB5A3", made: STONE, cell: [5, 5.4], hole: [0.4, 4.6, 0.7, 4.5], deep: 0.4, inner: HALL, panes: [3, 1], bar: 0.06, rim: 0.06, frame: "#4E5254", shine: 0.28, tint: "#7F969C", lit: 0.6, joint: [1.25, 0.9, 0.02, 0.5], gloss: 0.05, wear: 0.35, groove: 0.72 },
  gwDisc: { wall: "#7F9094", made: METAL, extra: [DOTS, "#C2CECD", 0.43, 0.46, 0.83], gloss: 0.4, wear: 0.05 },
  gwBase: { wall: "#5C6164", made: STONE, joint: [1.5, 0.9, 0.02, 0.5], gloss: 0.1, wear: 0.3, groove: 0.7 },
  gwShop: { wall: "#2C3134", made: METAL, cell: [4.2, 5], hole: [0.1, 4.1, 0.1, 4.7], deep: 0.2, inner: SHOP, panes: [2, 1], bar: 0.06, rim: 0.05, frame: "#4B5256", shine: 0.16, tint: "#93A6AC", lit: 0.6, gloss: 0.35 },
  gwBack: { wall: "#A9ABA8", made: METAL, joint: [2.4, 1.2, 0.02, 0], gloss: 0.15, wear: 0.3, groove: 0.74 },
  geStone: { wall: "#C6B99F", made: STONE, joint: [1.4, 0.75, 0.02, 0.5], gloss: 0.06, wear: 0.3, groove: 0.76, flood: 0.03 },
  geShop: { wall: "#C6B99F", made: STONE, cell: [8.43, 7.4], hole: [1.2, 7.2, 0.35, 5.9], deep: 0.5, inner: SHOP, panes: [3, 1], bar: 0.07, rim: 0.12, frame: "#4A3E30", shine: 0.14, tint: "#A7AFA9", lit: 0.7, joint: [1.4, 0.75, 0.02, 0.5], gloss: 0.06, wear: 0.3, groove: 0.76 },
  geUpper: { wall: "#C9BCA3", made: STONE, cell: [8.43, 6.8], hole: [2.6, 5.8, 1.5, 5.1], deep: 0.4, inner: SHOP, panes: [2, 2], bar: 0.07, rim: 0.1, frame: "#5A4C3B", shine: 0.18, tint: "#9AA6A2", lit: 0.4, joint: [1.4, 0.75, 0.02, 0.5], gloss: 0.06, wear: 0.3, groove: 0.76, flood: 0.04 },
  geArch: { wall: "#6B665A", made: METAL, cell: [1.7, 2.1], hole: [0.05, 1.65, 0.05, 2.05], deep: 0.12, inner: HALL, panes: [1, 1], rim: 0.04, frame: "#5A4C3B", shine: 0.26, tint: "#8FA1A3", lit: 0.8, gloss: 0.3 },
  hdStoneWhite: { wall: "#CFCCC3", made: STONE, joint: [1.8, 1.2, 0.02, 0.5], gloss: 0.08, wear: 0.3, groove: 0.76, flood: 0.03 },
  hdFront: { wall: "#D8D6CF", made: STONE, joint: [2.4, 1.2, 0.02, 0], gloss: 0.1, wear: 0.2, groove: 0.78, flood: 0.08 },
  hdGreen: { wall: "#4B6B5C", made: METAL, cell: [1.8, 2.6], hole: [0.05, 1.75, 0.06, 2.54], deep: 0.1, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#6E8A7B", shine: 0.3, tint: "#5E9C7C", lit: 0.6, gloss: 0.3 },
  dragonFin: { wall: "#BFC5C6", made: METAL, cell: [1.65, 3.5], hole: [0.42, 1.6, 0.55, 3.35], deep: 0.3, inner: HOME, panes: [1, 1], rim: 0.04, frame: "#5A6368", shine: 0.36, tint: "#5D7684", lit: 0.18, gloss: 0.25, wear: 0.15 },
  dragonSide: { wall: "#B4BBBD", made: METAL, cell: [3.3, 3.5], hole: [0.9, 2.4, 0.55, 3.2], deep: 0.25, inner: HOME, panes: [1, 1], rim: 0.04, frame: "#5A6368", shine: 0.34, tint: "#5D7684", lit: 0.15, joint: [3.3, 3.5, 0.02, 0], gloss: 0.25, wear: 0.15, groove: 0.74 },
  dragonGlass: { wall: "#8FA1AA", made: METAL, cell: [2.35, 4], hole: [0.04, 2.31, 0.2, 3.95], deep: 0.1, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#B5C2C8", shine: 0.42, tint: "#5F8CA6", lit: 0.6, gloss: 0.4, wear: 0.08 },
  dragonBase: { wall: "#A7A49B", made: STONE, cell: [4.4, 5], hole: [0.35, 4.05, 0.4, 4.4], deep: 0.35, inner: HALL, panes: [2, 1], bar: 0.06, rim: 0.06, frame: "#4F565A", shine: 0.28, tint: "#7E939B", lit: 0.55, joint: [1.1, 1, 0.02, 0.5], gloss: 0.08, wear: 0.3, groove: 0.72 },
  dragonFrame: { wall: "#C6CBCB", made: METAL, extra: [POST, "#8D979B", 0, 0.5, 1.65], gloss: 0.2, wear: 0.15 },
  dragonRoof: { wall: "#77807F", made: METAL, extra: [SEAM, "#000000", 0, 0, 1.6], gloss: 0.15, wear: 0.3 },
  hybeGlass: { wall: "#4B5358", made: METAL, cell: [1.7, 4.2], hole: [0.04, 1.66, 0.55, 4.14], deep: 0.1, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#6E787D", shine: 0.42, tint: "#4C6877", lit: 0.25, gloss: 0.4, wear: 0.08 },
  hybeBase: { wall: "#3E4347", made: METAL, cell: [3.4, 5.6], hole: [0.08, 3.32, 0.1, 5.2], deep: 0.15, inner: HALL, panes: [2, 1], bar: 0.06, rim: 0.04, frame: "#6E787D", shine: 0.24, tint: "#8397A0", lit: 0.6, gloss: 0.35 },
  hybeFrame: { wall: "#C9CCCB", made: METAL, joint: [4, 4, 0.02, 0], gloss: 0.2, wear: 0.12, groove: 0.75, flood: 0.05 },
  lsBand: { wall: "#AEB7BA", made: METAL, cell: [3, 3.9], hole: [0, 3, 1.5, 3.55], deep: 0.12, inner: WORK, panes: [2, 1], bar: 0.04, rim: 0.03, frame: "#7F8D93", shine: 0.42, tint: "#4C7F9E", lit: 0.12, joint: [1.5, 3.9, 0.018, 0], gloss: 0.35, wear: 0.15, groove: 0.72 },
  lsPanel: { wall: "#AEB7BA", made: METAL, joint: [1.5, 1.95, 0.018, 0], gloss: 0.35, wear: 0.15, groove: 0.72 },
  lsSlope: { wall: "#8FA7B2", made: METAL, cell: [1.5, 1.95], hole: [0.05, 1.45, 0.05, 1.9], deep: 0.05, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#AEB7BA", shine: 0.45, tint: "#5C8CA8", lit: 0.1, gloss: 0.4, wear: 0.1 },
  lsBase: { wall: "#8E908D", made: STONE, cell: [4.6, 9], hole: [0.5, 4.1, 0.2, 7.6], deep: 0.6, inner: HALL, panes: [2, 3], bar: 0.07, rim: 0.06, frame: "#5C666B", shine: 0.26, tint: "#7E96A0", lit: 0.6, joint: [1.15, 0.9, 0.02, 0.5], gloss: 0.1, wear: 0.3, groove: 0.7 },
  bottaBrick: { wall: "#8E6551", made: PAINT, extra: [LINE, "#7B5341", 0, 0.12, 0.62], wear: 0.25, flood: 0.04 },
  bottaTop: { wall: "#A08674", made: MATTER.concrete, joint: [3, 3, 0.02, 0], wear: 0.4, groove: 0.8 },
  nouvelGlass: { wall: "#30363A", made: METAL, cell: [2.2, 4.6], hole: [0.05, 2.15, 0.06, 4.5], deep: 0.12, inner: HALL, panes: [1, 2], bar: 0.05, rim: 0.03, frame: "#4A5257", shine: 0.4, tint: "#4E656F", lit: 0.4, gloss: 0.4, wear: 0.08 },
  nouvelBox: { wall: "#3A322D", made: METAL, joint: [1.4, 1.4, 0.02, 0], gloss: 0.22, wear: 0.5, groove: 0.7 },
  nouvelRoof: { wall: "#6B6D6C", made: METAL, joint: [2.4, 1.2, 0.02, 0], gloss: 0.14, wear: 0.4, groove: 0.75 },
  koolGlass: { wall: "#454C50", made: METAL, cell: [2.6, 5.4], hole: [0.05, 2.55, 0.05, 5.25], deep: 0.15, inner: HALL, panes: [1, 2], bar: 0.06, rim: 0.03, frame: "#5F686C", shine: 0.32, tint: "#7E959C", lit: 0.6, gloss: 0.35 },
  koolBlack: { wall: "#343536", made: CAST, joint: [2.4, 1.2, 0.02, 0], gloss: 0.08, wear: 0.35, groove: 0.7 },
  koolRoof: { wall: "#7D7468", made: MATTER.concrete, joint: [3, 1.5, 0.02, 0], wear: 0.45, groove: 0.8 },
  bsqWall: { wall: "#A9A8A2", made: CAST, joint: [3.6, 1.8, 0.02, 0], gloss: 0.05, wear: 0.4, groove: 0.75 },
  bsqBase: { wall: "#6D7173", made: CAST, joint: [1.8, 0.9, 0.02, 0], gloss: 0.06, wear: 0.4, groove: 0.72 },
  bsqBlue: { wall: "#5F7285", made: METAL, cell: [2, 5], hole: [0.05, 1.95, 0.05, 4.92], deep: 0.12, inner: HALL, panes: [1, 2], bar: 0.05, rim: 0.03, frame: "#8396A8", shine: 0.38, tint: "#4C7AA8", lit: 0.6, gloss: 0.35, wear: 0.1 },
  centroPlain: { wall: "#4B4640", made: METAL, joint: [1.5, 2.1, 0.02, 0], gloss: 0.3, wear: 0.2, groove: 0.7 },
  centroFin: { wall: "#5B544B", made: METAL, cell: [1.5, 4.25], hole: [0.13, 1.37, 0.55, 4.25], deep: 0.3, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#3D3A36", shine: 0.32, tint: "#5F6E72", lit: 0.16, gloss: 0.35, wear: 0.12, lean: 0.5 },
  centroFine: { wall: "#6A6257", made: METAL, cell: [1.5, 4.25], hole: [0.13, 1.37, 0.3, 4.25], deep: 0.36, inner: WORK, panes: [2, 3], bar: 0.12, rim: 0.03, frame: "#6A6257", shine: 0.28, tint: "#586568", lit: 0.16, gloss: 0.35, wear: 0.12, lean: 0.4 },
  centroCrown: { wall: "#5B544B", made: METAL, gloss: 0.3, wear: 0.15, extra: [POST, "#35322E", 0.24, 0.75, 0.75] },
  centroStone: { wall: "#C2B8A5", made: STONE, cell: [4.6, 4.66], hole: [0.75, 3.85, 0.7, 4.2], deep: 0.8, inner: SHOP, panes: [2, 1], bar: 0.06, rim: 0.06, frame: "#46423C", shine: 0.22, tint: "#7C8C90", lit: 0.42, joint: [1.53, 0.7, 0.014, 0], gloss: 0.1, wear: 0.3, groove: 0.76 },
  coreGrid: { wall: "#B6AC9B", made: STONE, cell: [1.5, 4.1], hole: [0.52, 1.5, 0, 4.1], deep: 0.28, inner: WORK, panes: [1, 2], bar: 0.05, rim: 0.02, frame: "#35474A", shine: 0.36, tint: "#3F6468", lit: 0.16, gloss: 0.12, wear: 0.2, groove: 0.76, lean: 0.5 },
  coreEnd: { wall: "#B9AF9E", made: STONE, joint: [1.5, 1.37, 0.018, 0], gloss: 0.1, wear: 0.28, groove: 0.74 },
  coreSlit: { wall: "#3B4648", made: METAL, cell: [1.2, 4.1], hole: [0.06, 1.14, 0.5, 4.1], deep: 0.12, inner: WORK, rim: 0.03, frame: "#4A5759", shine: 0.3, tint: "#466A6E", lit: 0.2, gloss: 0.35 },
  coreBase: { wall: "#A99F8F", made: STONE, cell: [6, 6.1], hole: [0.5, 5.5, 0.3, 5.6], deep: 0.5, inner: HALL, panes: [4, 2], bar: 0.06, rim: 0.06, frame: "#3F4A4C", shine: 0.2, tint: "#7E9A9C", lit: 0.5, joint: [1.5, 1.22, 0.018, 0], gloss: 0.12, wear: 0.28, groove: 0.74 },
  coreCrown: { wall: "#B6AC9B", made: STONE, gloss: 0.1, wear: 0.22, extra: [POST, "#7F8C90", 0.75, 3, 3] },
  ferrumGlass: { wall: "#4C5E5C", made: METAL, cell: [1.5, 4.4], hole: [0.03, 1.47, 0.4, 4.38], deep: 0.08, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#5F726F", shine: 0.42, tint: "#3D605C", lit: 0.14, gloss: 0.5, wear: 0.08, lean: 0.7 },
  ferrumFacet: { wall: "#B7C0BB", made: METAL, cell: [1.5, 1.1], hole: [0, 1.5, 0.12, 1.1], deep: 0.1, inner: WORK, rim: 0, frame: "#93A19C", shine: 0.42, tint: "#4C726D", lit: 0.2, gloss: 0.45, wear: 0.08, lean: 0.7 },
  ferrumBand: { wall: "#C6BBA3", made: STONE, cell: [1.5, 4.4], hole: [0, 1.5, 1.5, 4.4], deep: 0.24, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#4F605D", shine: 0.36, tint: "#3D605C", lit: 0.16, joint: [1.5, 0.75, 0.012, 0], gloss: 0.12, wear: 0.2, groove: 0.8, lean: 0.4 },
  ferrumSide: { wall: "#A9B0A6", made: METAL, cell: [3, 4.4], hole: [0, 3, 0.24, 4.4], deep: 0.16, inner: WORK, panes: [2, 1], bar: 0.05, rim: 0.02, frame: "#495A57", shine: 0.38, tint: "#3D605C", lit: 0.15, gloss: 0.35, wear: 0.12, lean: 0.5 },
  ferrumPlain: { wall: "#C6BBA3", made: STONE, joint: [1.5, 1.1, 0.014, 0], gloss: 0.12, wear: 0.25, groove: 0.78 },
  seorinGlass: { wall: "#262A2D", made: METAL, cell: [1.65, 4.15], hole: [0.1, 1.55, 0.85, 3.95], deep: 0.16, inner: WORK, rim: 0.03, frame: "#1C1F21", shine: 0.34, tint: "#46525A", lit: 0.18, gloss: 0.45, wear: 0.06, lean: 0.3 },
  seorinHall: { wall: "#262A2D", made: METAL, cell: [3.3, 6.3], hole: [0.05, 3.25, 0.05, 6.25], deep: 0.1, inner: HALL, panes: [1, 2], bar: 0.07, rim: 0.04, frame: "#1F2326", shine: 0.2, tint: "#94A4AA", lit: 0.65, gloss: 0.45 },
  seorinStone: { wall: "#57585A", made: STONE, joint: [1.65, 0.8, 0.014, 0], gloss: 0.25, wear: 0.25, groove: 0.7 },
  granFin: { wall: "#947A54", made: METAL, cell: [2.2, 4.2], hole: [0.3, 1.9, 0.5, 4.2], deep: 0.3, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#6B5B42", shine: 0.32, tint: "#4C7375", lit: 0.16, gloss: 0.3, wear: 0.15, lean: 0.4 },
  granGlass: { wall: "#6E8E90", made: METAL, cell: [1.5, 4.2], hole: [0.03, 1.47, 0.3, 4.17], deep: 0.08, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#87A3A4", shine: 0.42, tint: "#4F8184", lit: 0.16, gloss: 0.45, wear: 0.08, lean: 0.7 },
  granStone: { wall: "#C1B59C", made: STONE, joint: [2.2, 1.05, 0.016, 0], gloss: 0.12, wear: 0.28, groove: 0.76 },
  granShop: { wall: "#C1B59C", made: STONE, cell: [4.4, 4.33], hole: [0.4, 4, 0.35, 3.75], deep: 0.45, inner: SHOP, panes: [3, 1], bar: 0.06, rim: 0.06, frame: "#5F5140", shine: 0.16, tint: "#93A6A6", lit: 0.6, joint: [2.2, 1.08, 0.016, 0], gloss: 0.12, wear: 0.28, groove: 0.76 },
  stackRust: { wall: "#8D674A", made: METAL, cell: [2.2, 4.2], hole: [0.28, 1.92, 0.4, 4.2], deep: 0.3, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#5B4433", shine: 0.3, tint: "#5F6E72", lit: 0.18, gloss: 0.3, wear: 0.18, lean: 0.4 },
  stackCoal: { wall: "#48453F", made: METAL, cell: [2.2, 4.2], hole: [0.3, 1.9, 0.4, 4.2], deep: 0.3, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#2F2D2A", shine: 0.32, tint: "#55636A", lit: 0.18, gloss: 0.32, wear: 0.14, lean: 0.4 },
  stackNavy: { wall: "#33404B", made: METAL, cell: [1.5, 4.2], hole: [0.03, 1.47, 0.3, 4.17], deep: 0.08, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#445360", shine: 0.42, tint: "#3F566B", lit: 0.16, gloss: 0.45, wear: 0.08, lean: 0.7 },
  stackShop: { wall: "#7A6C5D", made: METAL, cell: [4.2, 5.2], hole: [0.2, 4, 0.55, 5], deep: 0.4, inner: SHOP, panes: [3, 1], bar: 0.06, rim: 0.05, frame: "#4A4038", shine: 0.16, tint: "#A0ACAC", lit: 0.65, gloss: 0.25, wear: 0.2 },
  stackPlain: { wall: "#6B6258", made: STONE, joint: [2.1, 0.9, 0.016, 0], gloss: 0.12, wear: 0.3, groove: 0.7 },
  treeBand: { wall: "#AAB2B4", made: METAL, cell: [1.6, 3.88], hole: [0, 1.6, 0.26, 3.88], deep: 0.14, inner: WORK, panes: [1, 4], bar: 0.26, rim: 0, frame: "#AAB2B4", shine: 0.34, tint: "#3C5056", lit: 0.2, gloss: 0.4, wear: 0.12, lean: 0.3 },
  treeFoot: { wall: "#8C8D88", made: STONE, joint: [1.6, 0.8, 0.016, 0.5], gloss: 0.08, wear: 0.4, groove: 0.7 },
  kcciGlass: { wall: "#BDC5C9", made: METAL, cell: [1.5, 3.9], hole: [0.03, 1.47, 0.42, 3.88], deep: 0.12, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#7D8C96", shine: 0.4, tint: "#41586B", lit: 0.18, gloss: 0.4, wear: 0.12, lean: 0.6 },
  kcciDeep: { wall: "#8E9BA3", made: METAL, cell: [3, 4], hole: [0.08, 2.92, 0.35, 3.92], deep: 0.14, inner: WORK, panes: [2, 1], bar: 0.05, rim: 0.03, frame: "#6C7B85", shine: 0.3, tint: "#5A7488", lit: 0.35, gloss: 0.35, wear: 0.12 },
  kcciRock: { wall: "#A0978A", made: STONE, joint: [1.3, 0.65, 0.035, 0.5], wear: 0.6, groove: 0.55 },
  semaBrick: { wall: "#7F6455", made: MATTER.brown, wear: 0.4, flood: 0.03 },
  semaStone: { wall: "#C6BFAF", made: STONE, joint: [1.2, 0.6, 0.016, 0.5], gloss: 0.04, wear: 0.45, groove: 0.68, flood: 0.03 },
  semaNew: { wall: "#C3BCAE", made: STONE, cell: [5.6, 5], hole: [2, 3.6, 0.9, 4.1], deep: 0.35, inner: HALL, panes: [2, 1], bar: 0.3, rim: 0.05, frame: "#A9A396", shine: 0.2, tint: "#7E8F94", lit: 0.25, joint: [1.4, 1, 0.014, 0], gloss: 0.06, wear: 0.35, groove: 0.72 },
  semaClear: { wall: "#8D989B", made: METAL, cell: [1.6, 2.1], hole: [0.04, 1.56, 0.05, 2.05], deep: 0.06, inner: HALL, panes: [1, 1], rim: 0.02, frame: "#A5AFB1", shine: 0.34, tint: "#8FB0B4", lit: 0.45, gloss: 0.4, wear: 0.12 },
  semaGrill: { wall: "#B3AEA3", made: CAST, wear: 0.4, extra: [SLAT, "#6E6A62", 0, 0, 0.55] },
  semaPane: { wall: "#D2CBBC", made: PAINT, cell: [0.55, 1.2], hole: [0.05, 0.5, 0.05, 1.15], deep: 0.06, inner: WORK, rim: 0.02, frame: "#D2CBBC", shine: 0.22, tint: "#6F7E82", lit: 0.3, wear: 0.2 },
  semaHall: { wall: "#C6BFAF", made: STONE, cell: [5.72, 6], hole: [1.3, 4.42, 0, 4.7], deep: 0.4, inner: HALL, panes: [4, 2], bar: 0.07, rim: 0.08, frame: "#3E3B37", shine: 0.14, tint: "#A9B6B6", lit: 0.75, wear: 0.35 },
  semaTooth: { wall: "#C2BBAB", made: STONE, wear: 0.35, extra: [POST, "#6E5C4E", 0, 0.2, 0.48] },
  pixelShut: { wall: "#D3D7D8", made: METAL, cell: [1.5, 2.05], hole: [0.42, 1.08, 0.75, 1.5], deep: 0.24, inner: WORK, rim: 0.03, frame: "#B4BBBD", shine: 0.3, tint: "#50636C", lit: 0.12, joint: [1.5, 2.05, 0.02, 0], gloss: 0.25, wear: 0.14, groove: 0.75, lean: 0.4 },
  pixelHalf: { wall: "#D3D7D8", made: METAL, cell: [1.5, 4.1], hole: [0.24, 1.26, 1.5, 3.7], deep: 0.24, inner: WORK, rim: 0.03, frame: "#B4BBBD", shine: 0.32, tint: "#4C626C", lit: 0.16, joint: [1.5, 2.05, 0.02, 0], gloss: 0.25, wear: 0.14, groove: 0.75, lean: 0.4 },
  pixelOpen: { wall: "#D3D7D8", made: METAL, cell: [1.5, 4.1], hole: [0.13, 1.37, 0.5, 3.95], deep: 0.24, inner: WORK, panes: [1, 1], rim: 0.03, frame: "#B4BBBD", shine: 0.36, tint: "#4C626C", lit: 0.2, gloss: 0.25, wear: 0.14, lean: 0.4 },
  pixelWide: { wall: "#D3D7D8", made: METAL, cell: [3, 4.1], hole: [0.13, 2.87, 0.3, 3.98], deep: 0.24, inner: WORK, panes: [2, 1], bar: 0.05, rim: 0.03, frame: "#8D999D", shine: 0.38, tint: "#4C626C", lit: 0.22, gloss: 0.25, wear: 0.14, lean: 0.5 },
  pixelHall: { wall: "#C4C9CA", made: METAL, cell: [3.1, 6.1], hole: [0.1, 3, 0.1, 5.7], deep: 0.2, inner: HALL, panes: [2, 2], bar: 0.06, rim: 0.04, frame: "#8D999D", shine: 0.2, tint: "#93A6AC", lit: 0.6, gloss: 0.3, wear: 0.15 },
  pixelCrown: { wall: "#D3D7D8", made: METAL, joint: [3, 1.7, 0.03, 0], gloss: 0.25, wear: 0.15, groove: 0.7 },
  pixelPlain: { wall: "#BFC4C5", made: METAL, joint: [1.5, 1.4, 0.02, 0], gloss: 0.2, wear: 0.25, groove: 0.72 },
  dootaWhite: { wall: "#D6D3CC", made: STONE, joint: [1.6, 1.2, 0.016, 0], gloss: 0.08, wear: 0.3, groove: 0.76 },
  dootaRow: { wall: "#D6D3CC", made: STONE, cell: [3.2, 4.75], hole: [0.5, 2.7, 1.2, 3.7], deep: 0.3, inner: SHOP, panes: [2, 1], bar: 0.06, rim: 0.05, frame: "#6D7679", shine: 0.26, tint: "#657780", lit: 0.35, joint: [1.6, 1.19, 0.016, 0], gloss: 0.08, wear: 0.3, groove: 0.76 },
  dootaBand: { wall: "#CBBFAA", made: STONE, cell: [1.6, 3.92], hole: [0, 1.6, 1.35, 3.4], deep: 0.2, inner: WORK, panes: [1, 1], rim: 0.03, frame: "#5A6468", shine: 0.32, tint: "#4E6069", lit: 0.2, joint: [1.6, 1.3, 0.014, 0], gloss: 0.1, wear: 0.25, groove: 0.78, lean: 0.4 },
  dootaRung: { wall: "#D6D3CC", made: STONE, cell: [4.8, 3.92], hole: [1.6, 3.2, 1.1, 3.3], deep: 0.24, inner: WORK, panes: [2, 1], bar: 0.05, rim: 0.04, frame: "#6D7679", shine: 0.3, tint: "#5B6D75", lit: 0.2, joint: [1.6, 1.3, 0.014, 0], gloss: 0.08, wear: 0.28, groove: 0.78 },
  dootaBlank: { wall: "#CBBFAA", made: STONE, joint: [1.5, 1.3, 0.016, 0], gloss: 0.1, wear: 0.28, groove: 0.74, extra: [LINE, "#B3A68F", 0, 0.3, 3.92] },
  khStone: { wall: "#A39D90", made: STONE, joint: [0.9, 0.42, 0.026, 0.5], gloss: 0.03, wear: 0.5, groove: 0.6, flood: -0.4 },
  khPier: { wall: "#B3ADA0", made: STONE, joint: [1.1, 0.6, 0.02, 0.5], gloss: 0.03, wear: 0.45, groove: 0.66, flood: -0.35 },
  khRail: { wall: "#B3ADA0", made: STONE, extra: [POST, "#5F594D", 0.16, 0.5, 0.66], gloss: 0.03, wear: 0.4 },
  khGallery: { wall: "#B3ADA0", made: STONE, extra: [POST, "#4B4A44", 0.12, 0.46, 0.6], gloss: 0.03, wear: 0.4, flood: 0.1 },
  khCorbel: { wall: "#B8B2A5", made: STONE, extra: [POST, "#6E675A", 0.14, 0.56, 0.7], gloss: 0.03, wear: 0.45 },
  khRelief: { wall: "#A19B8D", made: STONE, extra: [DOTS, "#7F7667", 0.18, 0.36, 0.5], gloss: 0.03, wear: 0.4, flood: 0.08 },
  khGlass: { wall: "#ADA79A", made: STONE, cell: [1, 1.7], hole: [0.08, 0.92, 0.05, 1.65], deep: 0.16, inner: HALL, panes: [2, 3], bar: 0.035, rim: 0.03, frame: "#4C524E", shine: 0.2, tint: "#B2CEC6", lit: 0.5, gloss: 0.03, wear: 0.3 },
  khFar: { wall: "#A39D90", made: STONE, cell: [7.2, 14.5], hole: [1.5, 5.7, 2.5, 12.6], deep: 0.4, inner: HALL, panes: [4, 6], bar: 0.12, rim: 0.05, frame: "#A79F90", shine: 0.16, tint: "#A3BDB6", lit: 0.4, wear: 0.4, flood: -0.4 },
  khRoof: { wall: "#5D6660", made: METAL, extra: [SEAM, "#000000", 0, 0, 0.6], gloss: 0.1, wear: 0.45 },
  khDoor: { wall: "#5E4433", made: PAINT, extra: [POST, "#35261C", 0, 0.06, 0.52], gloss: 0.08, wear: 0.3 },
  ysStone: { wall: "#746B5D", made: STONE, joint: [0.62, 0.3, 0.035, 0.5], gloss: 0.03, wear: 0.65, groove: 1.3, flood: -0.18 },
  ysWin: { wall: "#B9AC97", made: STONE, cell: [0.98, 2.5], hole: [0.14, 0.84, 0.22, 2.3], deep: 0.18, inner: WORK, panes: [2, 4], bar: 0.03, rim: 0.04, frame: "#2F3231", shine: 0.2, tint: "#A9B6B4", lit: 0.2, gloss: 0.03, wear: 0.4 },
  ysLow: { wall: "#B9AC97", made: STONE, cell: [0.98, 1.5], hole: [0.14, 0.84, 0.18, 1.32], deep: 0.18, inner: WORK, panes: [2, 2], bar: 0.03, rim: 0.04, frame: "#2F3231", shine: 0.18, tint: "#A9B6B4", lit: 0.15, gloss: 0.03, wear: 0.45 },
  ysSlate: { wall: "#5F5851", made: MATTER.concrete, joint: [0.42, 0.3, 0.018, 0.5], gloss: 0.05, wear: 0.5, groove: 0.62 },
  ysIvy: { wall: "#4B5531", made: MATTER.grass, wear: 0.7 },
  ysIvyDark: { wall: "#3B4428", made: MATTER.grass, wear: 0.7 },
  gothGlass: { wall: "#474A45", made: METAL, cell: [0.42, 0.8], hole: [0.025, 0.395, 0.03, 0.77], deep: 0.05, inner: HALL, panes: [2, 3], bar: 0.016, rim: 0.012, frame: "#434640", shine: 0.22, tint: "#A8BAB2", lit: 0.42, wear: 0.2 },
  kuStone: { wall: "#B7B2A8", made: STONE, joint: [0.95, 0.45, 0.022, 0.5], gloss: 0.03, wear: 0.55, groove: 0.64, flood: -0.32 },
  kuWin: { wall: "#C2BCB0", made: STONE, cell: [1.15, 2.6], hole: [0.15, 1, 0.22, 2.4], deep: 0.18, inner: WORK, panes: [2, 4], bar: 0.035, rim: 0.045, frame: "#4B524E", shine: 0.2, tint: "#A9B8B8", lit: 0.22, gloss: 0.03, wear: 0.35 },
  kuLow: { wall: "#6F7D72", made: PAINT, cell: [0.95, 1.25], hole: [0.09, 0.86, 0.1, 1.15], deep: 0.08, inner: WORK, panes: [2, 2], bar: 0.035, rim: 0.03, frame: "#8D988E", shine: 0.2, tint: "#A9B8B8", lit: 0.12, wear: 0.4 },
  kuSlate: { wall: "#4F5760", made: MATTER.concrete, joint: [0.42, 0.3, 0.018, 0.5], gloss: 0.06, wear: 0.45, groove: 0.66 },
  snWard: { wall: "#D6D5CF", made: PAINT, cell: [3.2, 3.9], hole: [0.5, 2.7, 1, 2.95], deep: 0.3, inner: HOME, panes: [2, 1], bar: 0.14, rim: 0.05, frame: "#C4C6C3", shine: 0.26, tint: "#7F9BA6", lit: 0.28, joint: [6.4, 3.9, 0.05, 0], wear: 0.35, groove: 0.82 },
  snBar: { wall: "#D6D5CF", made: PAINT, cell: [2.2, 3.9], hole: [0.24, 1.96, 0.95, 3], deep: 0.25, inner: WORK, panes: [1, 1], rim: 0.05, frame: "#A9AFB0", shine: 0.28, tint: "#7693A6", lit: 0.25, joint: [2.2, 3.9, 0.04, 0], wear: 0.35, groove: 0.82 },
  snLow: { wall: "#CFCEC7", made: PAINT, cell: [5.2, 4.1], hole: [0.5, 4.7, 1, 3.2], deep: 0.25, inner: WORK, panes: [3, 1], bar: 0.08, rim: 0.05, frame: "#8E9596", shine: 0.24, tint: "#7F9BA6", lit: 0.28, wear: 0.4 },
  snPanel: { wall: "#D6D5CF", made: PAINT, joint: [3.2, 3.9, 0.04, 0], wear: 0.4, groove: 0.84 },
  snRoof: { wall: "#8A7060", made: MATTER.concrete, joint: [3, 3, 0.015, 0], wear: 0.6, groove: 0.8 },
  snTeal: { wall: "#5E8785", made: METAL, cell: [2.5, 2.6], hole: [0.05, 2.45, 0.1, 2.5], deep: 0.08, inner: WORK, panes: [1, 1], rim: 0.03, frame: "#8FAAA8", shine: 0.32, tint: "#7DA8A6", lit: 0.35, gloss: 0.3, wear: 0.15 },
  snGlass: { wall: "#C3CBCB", made: METAL, cell: [2.7, 2.1], hole: [0.04, 2.66, 0.06, 2.04], deep: 0.08, inner: HALL, panes: [1, 1], rim: 0.025, frame: "#C9D0D0", shine: 0.32, tint: "#9BBFC1", lit: 0.5, gloss: 0.3, wear: 0.15, lean: 0.5 },
  snCanopy: { wall: "#93A8A1", made: METAL, joint: [2.2, 1.4, 0.05, 0], gloss: 0.4, wear: 0.2, groove: 0.62 },
  dhBrick: { wall: "#845B4D", made: MATTER.red, wear: 0.45, flood: -0.3 },
  dhBase: { wall: "#6B4A40", made: MATTER.brown, wear: 0.55, flood: -0.2 },
  dhGlass: { wall: "#CFC9BC", made: STONE, cell: [1.2, 3], hole: [0.07, 1.13, 0.07, 2.95], deep: 0.14, inner: WORK, panes: [2, 4], bar: 0.05, rim: 0.05, frame: "#D8D4C8", shine: 0.18, tint: "#A3B2B2", lit: 0.22, wear: 0.3 },
  dhWin: { wall: "#CFC9BC", made: STONE, cell: [1.2, 2.5], hole: [0.08, 1.12, 0.08, 2.42], deep: 0.14, inner: WORK, panes: [2, 3], bar: 0.05, rim: 0.05, frame: "#D8D4C8", shine: 0.18, tint: "#A3B2B2", lit: 0.22, wear: 0.3 },
  dhRail: { wall: "#48413B", made: METAL, extra: [POST, "#1D1A18", 0.12, 0.3, 0.4], gloss: 0.12, wear: 0.35 },
  dhRoof: { wall: "#6A736D", made: MATTER.concrete, joint: [0.42, 0.3, 0.018, 0.5], gloss: 0.05, wear: 0.45, groove: 0.7 },
  ltPanel: { wall: "#CDC6B8", made: METAL, joint: [3.6, 1.8, 0.024, 0], gloss: 0.14, wear: 0.25, groove: 0.7, flood: 0.03 },
  ltBand: { wall: "#B9AF9F", made: METAL, extra: [POST, "#8D8475", 0, 0.12, 0.6], gloss: 0.14, wear: 0.25, flood: 0.05 },
  ltGlass: { wall: "#8E9A9D", made: METAL, cell: [2.4, 4.4], hole: [0.05, 2.35, 0.5, 4.34], deep: 0.12, inner: SHOP, panes: [1, 1], rim: 0.03, frame: "#A5AFB1", shine: 0.34, tint: "#86A2AB", lit: 0.4, gloss: 0.35, wear: 0.12 },
  ltShop: { wall: "#8B857A", made: STONE, cell: [5, 6], hole: [0.3, 4.7, 0.25, 5.1], deep: 0.3, inner: SHOP, panes: [2, 1], bar: 0.07, rim: 0.08, frame: "#3A3D3F", shine: 0.12, lit: 0.6, joint: [1.2, 0.9, 0.02, 0], gloss: 0.14, wear: 0.25 },
  csGlass: { wall: "#8EA39B", made: METAL, cell: [1.8, 3.3], hole: [0.05, 1.75, 0.75, 3.25], deep: 0.1, inner: HOME, panes: [1, 1], rim: 0.025, frame: "#A4B3AC", shine: 0.38, tint: "#76A095", lit: 0.16, gloss: 0.4, wear: 0.1 },
  csPod: { wall: "#B5AD9E", made: STONE, cell: [4, 5.2], hole: [0.5, 3.5, 0.8, 4.3], deep: 0.25, inner: WORK, panes: [2, 1], bar: 0.06, rim: 0.06, frame: "#5A6365", shine: 0.26, tint: "#7D9C98", lit: 0.3, joint: [2, 1.3, 0.02, 0], gloss: 0.12, wear: 0.3, groove: 0.72 },
  csBase: { wall: "#A79F91", made: STONE, joint: [1.6, 0.8, 0.02, 0.5], gloss: 0.08, wear: 0.4, groove: 0.7 },
  csCrown: { wall: "#C9CFCC", made: METAL, extra: [SLAT, "#7C8885", 0, 0, 0.6], gloss: 0.25, wear: 0.15 },
  ewStone: { wall: "#AEA693", made: STONE, joint: [0.6, 0.36, 0.03, 0.5], gloss: 0.03, wear: 0.6, groove: 0.62, flood: -0.3 },
  ewRoof: { wall: "#8AA294", made: METAL, extra: [SEAM, "#000000", 0, 0, 0.55], gloss: 0.1, wear: 0.5 },
  ewWin: { wall: "#B8B09F", made: STONE, cell: [1.15, 2.3], hole: [0.08, 1.07, 0.1, 2.2], deep: 0.16, inner: HALL, panes: [2, 3], bar: 0.03, rim: 0.04, frame: "#434843", shine: 0.2, tint: "#A8BAB2", lit: 0.4, gloss: 0.03, wear: 0.3 },
  mmcaTile: { wall: "#CBC1AE", made: MATTER.plaster, joint: [0.6, 1.5, 0.02, 0], gloss: 0.06, wear: 0.3, groove: 0.78, flood: 0.1 },
  mmcaStone: { wall: "#B9B7B0", made: STONE, joint: [1.2, 0.6, 0.016, 0.5], gloss: 0.06, wear: 0.4, groove: 0.7 },
  mmcaGlass: { wall: "#3F474B", made: METAL, cell: [1.5, 3.6], hole: [0.04, 1.46, 0.05, 3.5], deep: 0.12, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#4C555A", shine: 0.24, tint: "#7D9AA4", lit: 0.5, gloss: 0.35 },
  mmcaRoof: { wall: "#7E6656", made: MATTER.concrete, joint: [2.4, 1.2, 0.02, 0], wear: 0.5, groove: 0.78 },
  mmcaSeam: { wall: "#7F8A86", made: METAL, extra: [SEAM, "#000000", 0, 0, 0.6], gloss: 0.14, wear: 0.35 },
  mmcaBanner: { wall: "#C9C3B4", made: PAINT, wear: 0.1, extra: [LINE, "#8F4A3C", 0, 2.4, 9], flood: 0.12 },
  mmcaPave: { wall: "#A6A39B", made: STONE, joint: [1.2, 0.6, 0.016, 0.5], gloss: 0.03, wear: 0.45, groove: 0.72 },
  gimuBrick: { wall: "#7E5849", made: MATTER.red, cell: [3.4, 3.95], hole: [0.85, 2.55, 0.95, 2.95], deep: 0.3, inner: WORK, panes: [2, 2], bar: 0.08, rim: 0.12, frame: "#D9D5CB", shine: 0.2, lit: 0.15, wear: 0.45 },
  gimuPlain: { wall: "#7E5849", made: MATTER.red, wear: 0.45 },
  judgeStone: { wall: "#C9C7C0", made: STONE, joint: [1.4, 0.7, 0.02, 0.5], gloss: 0.05, wear: 0.4, groove: 0.7, flood: 0.08 },
  judgeBase: { wall: "#BFBDB5", made: STONE, joint: [1.6, 0.62, 0.05, 0.5], gloss: 0.04, wear: 0.45, groove: 0.45, flood: -0.3 },
  judgeRock: { wall: "#B9B4A9", made: STONE, joint: [1.5, 0.56, 0.06, 0.5], gloss: 0.02, wear: 0.6, groove: 0.4, flood: -0.3 },
  judgeTall: { wall: "#C9C7C0", made: STONE, cell: [4.12, 9.8], hole: [0.82, 3.3, 0.25, 9.5], deep: 0.8, inner: WORK, panes: [2, 6], bar: 0.09, rim: 0.12, frame: "#2B2D30", shine: 0.2, tint: "#4E5960", lit: 0.2, joint: [1.4, 0.7, 0.02, 0.5], gloss: 0.05, wear: 0.4, groove: 0.7 },
  judgeAttic: { wall: "#C9C7C0", made: STONE, cell: [4.12, 2.8], hole: [1.08, 3.04, 0.5, 2.3], deep: 0.45, inner: WORK, panes: [2, 1], bar: 0.07, rim: 0.1, frame: "#2B2D30", shine: 0.2, tint: "#4E5960", lit: 0.15, joint: [1.4, 0.7, 0.02, 0.5], gloss: 0.05, wear: 0.4, groove: 0.7 },
  judgeRelief: { wall: "#B7B3A9", made: STONE, gloss: 0.03, wear: 0.6, extra: [DOTS, "#9A968C", 0.3, 0.44, 0.5], flood: -0.5 },
  judgeGarden: { wall: "#66734A", made: MATTER.grass, wear: 0.7 },
  judgeFin: { wall: "#D0CEC7", made: STONE, cell: [1.65, 3.93], hole: [0.3, 1.35, 0.5, 3.5], deep: 0.45, inner: WORK, panes: [1, 2], bar: 0.05, rim: 0.05, frame: "#4B5156", shine: 0.22, tint: "#66757D", lit: 0.25, joint: [1.65, 1.31, 0.016, 0], gloss: 0.06, wear: 0.3, groove: 0.75 },
  chdBrick: { wall: "#7D4F41", made: MATTER.red, wear: 0.45, flood: -0.25 },
  chdStone: { wall: "#BDB6A7", made: STONE, joint: [1.1, 0.48, 0.03, 0.5], gloss: 0.03, wear: 0.5, groove: 0.5, flood: -0.3 },
  chdRoof: { wall: "#6C7274", made: METAL, extra: [SEAM, "#000000", 0, 0, 0.55], gloss: 0.12, wear: 0.45 },
  chdCap: { wall: "#5F5446", made: COPPER, extra: [SEAM, "#000000", 0, 0, 0.4], gloss: 0.14, wear: 0.5 },
  yangStone: { wall: "#C4BDAE", made: STONE, joint: [1.1, 0.5, 0.016, 0.5], gloss: 0.04, wear: 0.5, groove: 0.7, flood: 0.08 },
  yangSlate: { wall: "#5A6063", made: MATTER.concrete, joint: [0.3, 0.24, 0.016, 0.5], gloss: 0.1, wear: 0.5, groove: 0.6 },
  smhPanel: { wall: "#C9C3B3", made: STONE, joint: [1.8, 0.9, 0.022, 0], gloss: 0.06, wear: 0.35, groove: 0.68, flood: 0.08 },
  smhGlass: { wall: "#6A3530", made: METAL, cell: [1.8, 1.9], hole: [0.07, 1.73, 0.07, 1.83], deep: 0.1, inner: HALL, panes: [1, 1], rim: 0.03, frame: "#7A423B", shine: 0.32, tint: "#4D6A86", lit: 0.45, gloss: 0.35, wear: 0.1 },
  smhVault: { wall: "#6F7F7E", made: METAL, extra: [SEAM, "#000000", 0, 0, 1], gloss: 0.22, wear: 0.3 },
  otWhite: { wall: "#D9DBD7", made: METAL, joint: [2.4, 1.2, 0.02, 0], gloss: 0.22, wear: 0.2, groove: 0.78, flood: 0.05 },
  otDome: { wall: "#C9D0D0", made: METAL, cell: [2.9, 5.1], hole: [0.05, 2.85, 0.06, 5.04], deep: 0.08, inner: HALL, panes: [1, 2], bar: 0.06, rim: 0.03, frame: "#DDE2E1", shine: 0.36, tint: "#86AAA6", lit: 0.65, gloss: 0.4, wear: 0.1, lean: 0.8 },
  otEtfe: { wall: "#D5DAD8", made: METAL, cell: [4, 4.4], hole: [0.14, 3.86, 0.14, 4.26], deep: 0.06, inner: HALL, panes: [1, 1], rim: 0.04, frame: "#E4E7E5", shine: 0.3, tint: "#C3D2D2", lit: 0.55, gloss: 0.4, wear: 0.15, lean: 1 },
  otCity: { wall: "#D6D7D2", made: METAL, cell: [4.6, 4.4], hole: [0.5, 4.1, 0.9, 3.5], deep: 0.28, inner: WORK, panes: [3, 1], bar: 0.06, rim: 0.05, frame: "#A9B0B0", shine: 0.28, tint: "#7E9BA0", lit: 0.2, joint: [2.3, 2.2, 0.02, 0], gloss: 0.18, wear: 0.2, groove: 0.8 },
  otTile: { wall: "#35474E", made: MATTER.concrete, wear: 0.25, extra: [TILE, "#000000", 0, 0, 0.42] },
  otPlaster: { wall: "#D5D3C9", made: MATTER.plaster, wear: 0.35, flood: 0.05 },
  otBeam: { wall: "#D8D6CC", made: PAINT, wear: 0.25, extra: [LINE, "#B4B3AA", 0.36, 0.5, 0.9], flood: 0.08 },
  otBracket: { wall: "#DAD8CE", made: PAINT, wear: 0.25, extra: [POST, "#B1B0A7", 0, 0.44, 1.24], flood: 0.12 },
  otRafter: { wall: "#D2D0C6", made: PAINT, wear: 0.25, extra: [POST, "#B0AFA6", 0, 0.18, 0.5], flood: 0.1 },
  otBrick: { wall: "#5B5D5E", made: STONE, joint: [0.36, 0.14, 0.02, 0.5], gloss: 0.03, wear: 0.4, groove: 1.5 },
  otWing: { wall: "#D5D3C9", made: MATTER.plaster, cell: [2.7, 2.5], hole: [0.8, 1.9, 0.75, 1.85], deep: 0.14, inner: WORK, panes: [2, 1], bar: 0.07, rim: 0.08, frame: "#5A5C5B", shine: 0.12, lit: 0.12, wear: 0.35, flood: 0.05 },
  otTap: { wall: "#C6C4BC", made: STONE, joint: [1.5, 0.75, 0.018, 0.5], gloss: 0.08, wear: 0.45, groove: 0.72, flood: 0.05 },
  otRelief: { wall: "#A9A293", made: MATTER.concrete, joint: [1.3, 0.9, 0.05, 0.5], wear: 1.1, groove: 0.55, flood: 0.03 },
  otHall: { wall: "#CDCDC6", made: MATTER.plaster, cell: [3.4, 4.6], hole: [0.35, 3.05, 1.3, 3.5], deep: 0.25, inner: WORK, panes: [3, 1], bar: 0.07, rim: 0.06, frame: "#5E6464", shine: 0.2, tint: "#7E9A94", lit: 0.2, wear: 0.4 },
  otPod: { wall: "#D3CFC3", made: METAL, extra: [LINE, "#A9A69B", 0, 0.12, 1.5], gloss: 0.16, wear: 0.4, flood: 0.05 },
  otTerra: { wall: "#A26A4D", made: MATTER.plaster, cell: [7.2, 5], hole: [0, 7.2, 1.7, 3.5], deep: 0.2, inner: WORK, panes: [5, 1], bar: 0.07, rim: 0.05, frame: "#6B6F70", shine: 0.26, tint: "#6E8A98", lit: 0.18, joint: [1.44, 0.6, 0.02, 0], wear: 0.3, groove: 0.8 },
  otPier: { wall: "#8E9290", made: METAL, cell: [7.2, 5.4], hole: [0.7, 6.5, 0.1, 4.3], deep: 1.2, inner: SHOP, panes: [4, 1], bar: 0.07, rim: 0.06, frame: "#5F6667", shine: 0.12, lit: 0.55, joint: [1.2, 1.35, 0.02, 0], gloss: 0.2, wear: 0.35, groove: 0.75 },
  otBlue: { wall: "#7F949C", made: METAL, cell: [1.6, 2.5], hole: [0.04, 1.56, 0.05, 2.45], deep: 0.07, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#A7B5B9", shine: 0.38, tint: "#5E8799", lit: 0.2, gloss: 0.45, wear: 0.1, lean: 1 },
  otGray: { wall: "#A0A4A3", made: METAL, joint: [2.4, 1.2, 0.02, 0], gloss: 0.22, wear: 0.3, groove: 0.76 },
  otMoss: { wall: "#6F6C4C", made: MATTER.grass, wear: 0.9 },
  otSand: { wall: "#A5936E", made: MATTER.grass, wear: 0.7 },
  otRamp: { wall: "#B3B0A7", made: MATTER.concrete, extra: [LINE, "#4F514F", 1.2, 2.5, 3.6], wear: 0.5 },
  otLife: { wall: "#C8C2B5", made: STONE, cell: [5.4, 4.56], hole: [0.3, 5.1, 1.15, 3.35], deep: 0.24, inner: SHOP, panes: [4, 1], bar: 0.06, rim: 0.05, frame: "#777E7F", shine: 0.26, tint: "#7391A0", lit: 0.2, joint: [1.35, 1.14, 0.02, 0], gloss: 0.1, wear: 0.3, groove: 0.76 },
  otCourt: { wall: "#98A5A9", made: METAL, cell: [1.8, 4.56], hole: [0.05, 1.75, 0.5, 4.5], deep: 0.09, inner: SHOP, panes: [1, 2], bar: 0.05, rim: 0.03, frame: "#B9C3C5", shine: 0.32, tint: "#6F93A2", lit: 0.35, gloss: 0.4, wear: 0.12, lean: 0.8 },
  otSky: { wall: "#B9C3C5", made: METAL, cell: [3.4, 3.72], hole: [0.06, 3.34, 0.06, 3.66], deep: 0.05, inner: HALL, panes: [1, 1], rim: 0.02, frame: "#D5DADA", shine: 0.4, tint: "#7E9CA6", lit: 0.35, gloss: 0.5, wear: 0.1, lean: 0.7 },
  otTruss: { wall: "#DADCD8", made: METAL, extra: [POST, "#8D9696", 0, 0.9, 1.9], gloss: 0.2, wear: 0.15, flood: 0.08 },
  otSeedFin: { wall: "#D3D5D2", made: METAL, cell: [1.62, 3.3], hole: [0.62, 1.52, 0.35, 3.1], deep: 0.22, inner: HOME, panes: [1, 1], rim: 0.04, frame: "#8E9799", shine: 0.3, tint: "#6C8794", lit: 0.22, joint: [1.62, 3.3, 0.02, 0], gloss: 0.2, wear: 0.12, groove: 0.8 },
  otSeedDark: { wall: "#39434A", made: METAL, cell: [1.62, 3.3], hole: [0.08, 1.54, 0.45, 3.22], deep: 0.1, inner: HOME, panes: [1, 1], rim: 0.03, frame: "#56626A", shine: 0.36, tint: "#48626F", lit: 0.22, gloss: 0.45, wear: 0.1, lean: 0.7 },
  otSeedGlass: { wall: "#5E6A6F", made: METAL, cell: [1.6, 4.2], hole: [0.05, 1.55, 0.35, 4.12], deep: 0.09, inner: WORK, panes: [1, 1], rim: 0.03, frame: "#8B989C", shine: 0.38, tint: "#5F8290", lit: 0.25, gloss: 0.45, wear: 0.1, lean: 0.8 },
  otLattice: { wall: "#C9CDCB", made: METAL, extra: [LINE, "#5B676C", 0, 0.7, 1.65], gloss: 0.2, wear: 0.1 },
  otBronze: { wall: "#6B5746", made: METAL, cell: [4.6, 4.2], hole: [2.5, 4.3, 0.15, 4.05], deep: 0.3, inner: WORK, panes: [3, 1], bar: 0.16, rim: 0.03, frame: "#4E4034", shine: 0.24, tint: "#54646B", lit: 0.16, gloss: 0.2, wear: 0.25, extra: [SLAT, "#584738", 0, 0, 0.42] },
  otBronzeTrim: { wall: "#7A6654", made: METAL, joint: [2.3, 1.4, 0.02, 0], gloss: 0.22, wear: 0.2, groove: 0.75 },
  otMall: { wall: "#C4C6C3", made: METAL, joint: [2.1, 0.92, 0.02, 0], gloss: 0.2, wear: 0.25, groove: 0.8, extra: [LINE, "#A5AAA9", 0, 0.34, 3.65] },
  otGrove: { wall: "#C9CCC9", made: METAL, cell: [1.6, 4.32], hole: [0, 1.6, 0.95, 3.85], deep: 0.22, inner: WORK, panes: [1, 1], rim: 0.03, frame: "#66747A", shine: 0.34, tint: "#557582", lit: 0.2, joint: [3.2, 4.32, 0.02, 0], gloss: 0.22, wear: 0.12, groove: 0.8 },
  otGroveSouth: { wall: "#CBCDCA", made: METAL, cell: [3.2, 4.32], hole: [0.25, 2.95, 1.15, 3.3], deep: 0.3, inner: WORK, panes: [2, 1], bar: 0.05, rim: 0.04, frame: "#66747A", shine: 0.3, tint: "#5F7D89", lit: 0.2, joint: [1.6, 1.08, 0.02, 0], gloss: 0.2, wear: 0.15, groove: 0.8 },
  otMuse: { wall: "#C9CBC8", made: METAL, extra: [SEAM, "#000000", 0, 0, 0.6], gloss: 0.18, wear: 0.3, flood: 0.06 },
  otLobby: { wall: "#8B9494", made: METAL, cell: [2.4, 4.2], hole: [0.06, 2.34, 0.08, 4.1], deep: 0.14, inner: HALL, panes: [1, 2], bar: 0.06, rim: 0.04, frame: "#A9B1B1", shine: 0.28, tint: "#8FA9AC", lit: 0.65, gloss: 0.3, wear: 0.15 },
  otCorten: { wall: "#6A3F30", made: PAINT, joint: [2.4, 1.2, 0.02, 0], wear: 0.8, groove: 0.8 },
  otSci: { wall: "#A9AFB0", made: METAL, joint: [3, 1, 0.02, 0.5], gloss: 0.24, wear: 0.25, groove: 0.76, extra: [LINE, "#969DA0", 0, 1, 4] },
  otKrx: { wall: "#C3BDB1", made: STONE, cell: [3.2, 4], hole: [0.62, 2.58, 1.15, 2.95], deep: 0.4, inner: WORK, panes: [2, 1], bar: 0.06, rim: 0.06, frame: "#5C6568", shine: 0.26, tint: "#52707F", lit: 0.16, joint: [1.6, 1, 0.018, 0], gloss: 0.08, wear: 0.4, groove: 0.75 },
  otKrxTop: { wall: "#C3BDB1", made: STONE, cell: [3.2, 6], hole: [0.5, 2.7, 0.6, 3.1], deep: 1.4, inner: WORK, panes: [1, 1], rim: 0.02, frame: "#4B5153", shine: 0.05, tint: "#30383B", lit: 0.02, joint: [1.6, 1, 0.018, 0], gloss: 0.08, wear: 0.4, groove: 0.75 },
  otKrxTrim: { wall: "#B5AFA3", made: STONE, joint: [1.6, 1, 0.018, 0], gloss: 0.08, wear: 0.35, groove: 0.75 },
  otMint: { wall: "#7FA886", made: MATTER.concrete, wear: 0.6 },
  otHana: { wall: "#CBC2B0", made: STONE, cell: [2.72, 3.95], hole: [1.05, 2.72, 0.02, 3.95], deep: 0.4, inner: WORK, panes: [1, 2], bar: 0.08, rim: 0.03, frame: "#5C5F5E", shine: 0.32, tint: "#4C5F68", lit: 0.16, joint: [2.72, 1.32, 0.018, 0], gloss: 0.12, wear: 0.3, groove: 0.78 },
  otTp: { wall: "#7E908D", made: METAL, cell: [2.92, 4.64], hole: [0.13, 2.79, 0.3, 4.6], deep: 0.12, inner: WORK, panes: [2, 1], bar: 0.05, rim: 0.03, frame: "#93A5A1", shine: 0.4, tint: "#3E6660", lit: 0.18, gloss: 0.45, wear: 0.08, lean: 0.7 },
  otConc: { wall: "#A39F94", made: CAST, joint: [2.4, 0.9, 0.018, 0], gloss: 0.03, wear: 0.7, groove: 0.8, flood: 0.04 },
  otLodge: { wall: "#8A5A47", made: MATTER.red, cell: [4.8, 4.2], hole: [0.5, 4.3, 0.9, 3.4], deep: 0.3, inner: HALL, panes: [4, 1], bar: 0.07, rim: 0.06, frame: "#4B4A46", shine: 0.2, tint: "#7C9189", lit: 0.45, wear: 0.4 },
  otPeach: { wall: "#C9B593", made: PAINT, joint: [3.2, 4.3, 0.09, 0], wear: 0.35, groove: 0.62 },
  otDan: { wall: "#33644C", made: PAINT, wear: 0.15, extra: [POST, "#7A3A2C", 0, 0.36, 2.1], flood: 0.12 },
  otBalu: { wall: "#7E3329", made: PAINT, wear: 0.2, extra: [POST, "#C9BFA9", 0.35, 0.85, 1.2], flood: 0.08 },
  gatePanel: { wall: "#5E2A1F", made: PAINT, joint: [1.15, 2.4, 0.07, 0], groove: 0.45, wear: 0.2, flood: 0.05 },
  fortStone: { wall: "#C9C1B2", made: STONE, joint: [0.8, 0.52, 0.03, 0.5], gloss: 0.03, wear: 0.4, groove: 0.5, flood: -0.5 },
  fortBlock: { wall: "#B9B2A5", made: STONE, joint: [0.42, 0.24, 0.022, 0.5], gloss: 0.03, wear: 0.45, groove: 0.5 },
  deckWood: { wall: "#7A5E46", made: PAINT, joint: [0.24, 3.6, 0.01, 0.5], groove: 0.5, wear: 0.4 },
  bell: { wall: "#4B4538", made: COPPER, gloss: 0.3, wear: 0.4 },
  oldStone: { wall: "#A39A89", made: STONE, joint: [0.95, 0.5, 0.03, 0.5], gloss: 0.03, wear: 0.75, groove: 0.42, flood: -0.6 },
};

export const RECIPE = Object.fromEntries(Object.keys(RECIPES).map((name, i) => [name, i]));
export const cellOf = (name) => RECIPES[name].cell || [1, 1];
export const holed = (name) => !!RECIPES[name].hole;

const WIDE = 10;
function table() {
  const names = Object.keys(RECIPES), out = new Float32Array(WIDE * names.length * 4);
  names.forEach((name, j) => {
    const { wall, made = PAINT, cell = [1, 1], hole = [0, 0, 0, 0], deep = 0, inner = 0, panes = [1, 1], bar = 0.05, rim = 0.04, frame = "#555555", shine = 0.16, tint = "#FFFFFF", lit = 0, joint = [0, 0, 0, 0], gloss = 0, wear = 0.3, groove = 0.7, lean = 0.3, flood = 0, extra = [0, "#000000", 0, 0, 1] } = RECIPES[name];
    [[...hex(wall), made], [...cell, hole[0], hole[1]], [hole[2], hole[3], deep, inner], [...panes, bar, rim], [...hex(frame), shine], [...hex(tint), lit], joint, [gloss, wear, groove, lean], [...hex(extra[1]), extra[0]], [extra[2], extra[3], extra[4], flood]].forEach((four, k) => out.set(four, (j * WIDE + k) * 4));
  });
  return still(new DataTexture(out, WIDE, names.length, RGBAFormat, FloatType));
}

const HEAD = /* glsl */ `
${MATTER_GLSL}
${PANE}
${INDOORS}
uniform highp sampler2D uGrand;
float polish = 0.;
vec3 wallFace = vec3(0.);
vec4 cloth(int k) { return texelFetch(uGrand, ivec2(k, int(vLook.x + .5)), 0); }
// 걸개그림: 큰 색면 위에 동그라미와 띠를 얹은 광고
vec3 poster(vec2 q, float s) {
  float a = hash(vec2(s, 1.)), b = hash(vec2(s, 2.)), c = hash(vec2(s, 3.));
  vec3 paper = a < .3 ? vec3(.86, .83, .77) : a < .55 ? vec3(.62, .05, .06) : a < .8 ? vec3(.05, .10, .17) : vec3(.80, .60, .42), ink = a < .3 ? vec3(.08) : vec3(.92, .88, .80), pop = .5 + .5 * cos(6.283 * (b + vec3(0., .33, .67)));
  vec2 d = q - vec2(.5 + .16 * (b - .5), .58);
  d.x *= vWall.z / max(vWall.w, .1);
  float r = length(d);
  vec3 k = mix(paper, paper * .72, smoothstep(.2, 1., q.y));
  k = mix(k, pop * .8, smoothstep(.31, .305, r));
  k = mix(k, paper * .8, smoothstep(.22, .215, r) * step(.4, c));
  k = mix(k, ink, smoothstep(.13, .125, length(d - vec2(.05, .12 * (c - .5)))));
  float line = step(.1, q.y) * step(q.y, .155) * step(abs(q.x - .5), .26 + .12 * c) * step(.3, fract(q.x * 17. + c)) + step(.06, q.y) * step(q.y, .075) * step(abs(q.x - .5), .14);
  k = mix(k, ink, clamp(line, 0., 1.));
  return mix(k, vec3(.9), step(min(min(q.x, 1. - q.x), min(q.y, 1. - q.y) * 1.4), .012));
}
// 전광판: 물결치는 빛의 띠가 천천히 흐르고, 십몇 초마다 빛깔이 바뀐다
vec3 screen(vec2 m, float s) {
  float t = uTime * .22 + s * 9., turn = uTime * .07 + s * 5., k = floor(turn), f = smoothstep(.9, 1., fract(turn)), a = hash(vec2(k, s)), b = hash(vec2(k + 1., s)), y = m.y / 20.;
  float w = sin(m.x * .09 + t * 2.) * .5 + sin(m.x * .043 - t * 1.3 + s * 4.) * .7, n = texture2D(uNoise, m * vec2(.007, .02) + vec2(t * .05, -t * .03)).r;
  vec3 hue = .5 + .5 * cos(6.283 * (mix(a, b, f) + m.x * .003 + y * .22 + vec3(0., .33, .67))), other = .5 + .5 * cos(6.283 * (mix(b, a, f) + .45 + vec3(0., .33, .67)));
  float ribbon = exp(-pow((y - .5 - .2 * w) * 5., 2.)), thread = pow(abs(sin((y + w * .13 + n * .5) * 26.)), 18.);
  return vec3(.012, .015, .03) + hue * (ribbon * .8 + thread * .3) + other * smoothstep(.45, .8, n) * .55;
}`;

const COLOR = /* glsl */ `
float seed = vLook.y;
vec4 g0 = cloth(0), g1 = cloth(1), g2 = cloth(2), g3 = cloth(3), g4 = cloth(4), g5 = cloth(5), g6 = cloth(6), g7 = cloth(7), g8 = cloth(8), g9 = cloth(9);
vec3 face = normalize(vFace), toward = vAt - cameraPosition;
float far = length(toward);
toward /= far;
vec3 along = abs(face.y) > .92 ? vec3(1., 0., 0.) : normalize(vec3(face.z, 0., -face.x)), up = cross(face, along);
pane = wallFace = face;
shine = g4.a;
glassTint = g5.rgb;
vec2 m = vWall.xy, mx = dFdx(m), my = dFdy(m);
float foot = max(length(mx), length(my)), fine = 1. - smoothstep(.06, .4, foot);

// 벽: 판마다 조금씩 다른 색, 줄눈, 결
int made = int(g0.a - (g0.a < 0. ? .5 : -.5)), extra = int(g8.a + .5);
vec3 skin = g0.rgb;
float joint = 0.;
if (g6.x > .01) {
  vec2 q = m / g6.xy;
  vec2 w = fwidth(q) + 1e-5;
  q.x += g6.w * mod(floor(q.y), 2.);
  joint = 1. - band(q.x, g6.z / g6.x, 1. - g6.z / g6.x, w.x) * band(q.y, g6.z / g6.y, 1. - g6.z / g6.y, w.y);
  float panel = hash(floor(q) + seed * 17.), blur = smoothstep(.3, 1., max(w.x, w.y));
  skin *= mix(made == ${METAL} ? .95 + .1 * panel : .93 + .14 * panel, 1., blur);
  vec2 lie = vec2(hash(floor(q) * 1.7 + 3.), hash(floor(q) * 2.3 + 5.)) - .5;
  bent = normalize(face + (along * lie.x + up * lie.y) * (made == ${METAL} ? .02 * g7.w : .012) * (1. - blur));
  wallFace = bent;
}
if (made >= 0) {
  if (fine > 0.) {
    Skin s = skinOf(made, m, mx, my);
    skin *= mix(vec3(1.), patternOf(made, s.color), fine * .8);
    bent = normalize(face + (along * s.slope.x + up * s.slope.y) * fine * .7);
  }
} else if (made == ${STONE}) skin *= mix(1., mix(.72, 1.26, smoothstep(.25, .75, texture2D(uNoise, m * 3.3).a)), fine) * mix(.92, 1.08, texture2D(uNoise, m * .21 + seed).r);
else if (made == ${COPPER}) skin = mix(skin, skin * vec3(.55, .68, .66), smoothstep(.35, .8, texture2D(uNoise, vec2(m.x * .23, m.y * .03) + seed).r)) * mix(.84, 1.14, texture2D(uNoise, m * .37).g);
else if (made == ${CAST}) skin *= mix(.86, 1.1, texture2D(uNoise, m * vec2(.11, .3) + seed).r) * mix(1., mix(.9, 1.08, texture2D(uNoise, m * 2.1).a), fine);
skin = mix(skin, skin * g7.z, joint);
if (extra == ${LINE} || extra == ${POST}) { // 줄무늬
  float v = (extra == ${LINE} ? m.y : m.x) / g9.z;
  skin = mix(skin, g8.rgb, band(v, g9.x / g9.z, g9.y / g9.z, fwidth(v) + 1e-5));
} else if (extra == ${SLAT}) { // 가로살
  float v = m.y / g9.z, w = fwidth(v);
  skin = mix(skin, g8.rgb, mix(smoothstep(.75, .0, fract(v)), .5, smoothstep(.25, .8, w)));
} else if (extra == ${SEAM}) { // 거멀접기 지붕: 솟은 이음매
  float u = m.x / g9.z, w = fwidth(u) + 1e-5, e = band(u, 0., .07, w), s = band(u, .07, .16, w);
  skin *= 1. + .35 * e - .4 * s;
} else if (extra == ${TILE}) { // 기와: 둥근 수키와가 골을 이룬다
  float u = m.x / g9.z, w = fwidth(u), x = fract(u) - .5, close = 1. - smoothstep(.25, .8, w), bulge = step(abs(x), .27);
  float row = m.y / (g9.z * 1.15), step2 = smoothstep(.82, 1., fract(row));
  skin *= mix(.72, mix(.5, 1.12, bulge) * (1. - .45 * step2) * (.88 + .24 * hash(floor(vec2(u, row)))), close);
  bent = normalize(face + along * (bulge > .5 ? x * 2.6 : -x * .9) * close);
} else if (extra == ${BRACKET}) { // 공포: 위로 갈수록 넓어지는 세 겹의 초록 첨차와 그 사이의 소로
  float P = g9.z, x = abs(fract(m.x / P) - .5) * P, y = m.y / max(vWall.w, .1) * 3., k = floor(clamp(y, 0., 2.99)), f = y - k, wide = P * (.14 + .12 * k), w = fwidth(m.x) + 1e-5;
  float arm = step(.42, f) * smoothstep(wide + w, wide - w, x), block = step(f, .42) * max(smoothstep(.13 + w, .13 - w, x), smoothstep(.09 + w, .09 - w, abs(x - wide * .8)));
  vec3 paint3 = mix(skin, k == 1. ? mix(g8.rgb, vec3(.09, .22, .36), .55) : g8.rgb, arm);
  paint3 = mix(paint3, vec3(.72, .67, .54), arm * smoothstep(.42, .46, f) * smoothstep(.6, .52, f));
  paint3 = mix(paint3, vec3(.48, .17, .10), block);
  skin = mix(paint3, mix(skin, g8.rgb, .52), smoothstep(.12, .6, w / P * 3.));
} else if (extra == ${LATTICE}) { // 문짝: 아래는 널, 가운데와 위는 빗살 무늬 창호
  vec2 s = max(vWall.zw, vec2(.3));
  float n = max(1., floor(s.x / g9.z + .5)), wide = s.x / n, x = fract(m.x / wide) * wide, side = min(x, wide - x), w = foot + 1e-5, sill = s.y * g9.x, head = s.y * g9.y;
  vec2 p = vec2(m.x + m.y, m.x - m.y) / .3, pw = fwidth(p) + 1e-5, d = smoothstep(.36 - pw, .36 + pw, abs(fract(p) - .5));
  float bars = mix(max(d.x, d.y), .48, smoothstep(.3, 1., max(pw.x, pw.y))), panel = smoothstep(sill + w, sill - w, m.y), rail = smoothstep(.075 + w, .075 - w, min(side, min(abs(m.y - sill), min(abs(m.y - head), min(m.y, s.y - m.y)))));
  vec3 paper = vec3(.40, .38, .29), leaf = mix(paper, g8.rgb, bars);
  spill += paper * vec3(1., .72, .42) * (1. - bars) * (1. - panel) * (1. - rail) * uNight * step(.45, hash(vec2(seed * 7., 3.))) * .9;
  leaf = mix(leaf, mix(skin, g8.rgb * .7, smoothstep(.16 + w, .16 - w, side) * .6), panel);
  skin = mix(leaf, g8.rgb * .72, rail);
} else if (extra == ${BEAM}) { // 창방의 단청: 양끝의 머리초와 가운데의 초록
  vec2 s = max(vWall.zw, vec2(.3));
  float t = min(m.x, s.x - m.x) + abs(m.y / s.y - .5) * .5, w = fwidth(t) + 1e-5, e = min(m.y, s.y - m.y) / s.y;
  vec3 k = skin;
  k = mix(vec3(.46, .60, .42), k, smoothstep(1.02 - w, 1.02 + w, t));
  k = mix(vec3(.78, .72, .58), k, smoothstep(.84 - w, .84 + w, t));
  k = mix(g8.rgb, k, smoothstep(.76 - w, .76 + w, t));
  k = mix(vec3(.10, .24, .42), k, smoothstep(.5 - w, .5 + w, t));
  k = mix(vec3(.72, .56, .22), k, smoothstep(.3 - w, .3 + w, t));
  k = mix(g8.rgb * .7, k, smoothstep(.2 - w, .2 + w, t));
  k = mix(vec3(.42, .15, .10), k, smoothstep(.05, .09, e));
  skin = k;
} else if (extra == ${POSTER}) skin = poster(m / max(vWall.zw, vec2(.1)), seed);
else if (extra == ${SCREEN}) { skin = screen(m, seed); spill += vec3(.55 + .35 * uNight); }
else if (extra == ${GLINT}) { // 판마다 빛깔이 조금씩 다르고, 뚫린 판은 밤에 무리를 지어 빛난다
  vec2 q = m / g9.xy, w = fwidth(q), id = floor(q), at = fract(q) - .5; float close = 1. - smoothstep(.4, 1.1, max(w.x, w.y)), crowd = clamp((texture2D(uNoise, id * vec2(.0061, .0085) + seed).r - .38) * 4., 0., .85), on = step(hash(id * .37 + seed), crowd);
  skin *= mix(1., (.93 + .12 * hash(id * .71 + 3.)) * (1. - .13 * on), close);
  spill += vec3(1., .84, .58) * uNight * mix(crowd * .3, on * (.25 + .75 * hash(id * 1.3)) * (.35 + .9 * exp(-dot(at, at) * 9.)), close);
}
else if (extra == ${DOTS}) {
  vec2 q = m / g9.z, w = fwidth(q);
  float close = 1. - smoothstep(.2, .7, max(w.x, w.y)), big = mix(g9.x, g9.y, texture2D(uNoise, floor(q) * g9.z * .021 + seed).r), d = length(fract(q) - .5);
  skin = mix(skin, g8.rgb, mix(3.1 * big * big, smoothstep(big + .5 * w.x, big - .5 * w.x, d), close));
}

// 창
vec4 hole = vec4(g1.zw, g2.xy);
float inHole = 0.;
if (hole.y > hole.x && extra != ${POSTER}) {
  vec2 cell = g1.xy, c = m / cell, w = fwidth(c) + 1e-5, id = floor(c), at = (c - id) * cell, size = hole.yw - hole.xz;
  float room = step(-.5, id.x) * step(id.x, vWall.z - .5) * step(-.5, id.y) * step(id.y, vWall.w - .5);
  inHole = band(c.x, hole.x / cell.x, hole.y / cell.x, w.x) * band(c.y, hole.z / cell.y, hole.w / cell.y, w.y) * room;
  if (inHole > .003) {
    float deep = g2.z, close = 1. - smoothstep(.35, .9, foot / max(deep, .04)), coarse = smoothstep(.3, .9, max(w.x, w.y)), sun = 1.;
    int inner = int(g2.w + .5);
    vec2 on = clamp(at, hole.xz + .002, hole.yw - .002), ray = vec2(dot(toward, along), dot(toward, up)) / max(-dot(toward, face), .1), g = on + ray * deep * close;
    vec3 toSun = vec3(dot(uSun, along), dot(uSun, up), max(dot(uSun, face), .05)), color = skin * .9;
    float clearGlass = 0.;
    if (g.x > hole.x && g.x < hole.y && g.y > hole.z && g.y < hole.w) {
      vec2 q = (g - hole.xz) / size, e = min(g - hole.xz, hole.yw - g), n = q * g3.xy, b = g3.z * .5 * g3.xy / size, wn = foot * g3.xy / size + 1e-5;
      float pass = band(n.x, b.x, 1. - b.x, wn.x) * band(n.y, b.y, 1. - b.y, wn.y) * mix(smoothstep(g3.w - foot * .5, g3.w + foot * .5 + 1e-4, min(e.x, e.y)), 1. - 2. * g3.w * (1. / size.x + 1. / size.y), coarse);
      sun = mix(1., within(g + toSun.xy / toSun.z * deep, hole, .012), close);
      open = mix(1., .5 + .5 * smoothstep(0., max(deep, .3) * 1.4, min(e.x, hole.w - g.y)), close);
      sunny = sun;
      color = g4.rgb;
      clearGlass = pass;
      vec2 key = id + seed * 91.;
      vec3 look = vec3(dot(toward, along), dot(toward, up), max(-dot(toward, face), .02)), lobby = vec3(1., .80, .55) * g5.a * uNight * (.55 + .45 * hash(key * .7));
      vec3 mean = uHorizon * .085 * (1. - uNight * .9) + vec3(1., .82, .58) * uNight * (g5.a * .55 + (inner == ${HALL} ? 0. : uLit * .3));
      if (coarse < 1.) {
        vec3 seen = indoors(inner == ${HALL} ? ${SHOP} : inner, q, size, key, look, sun, foot);
        if (inner == ${HALL}) seen = mix(seen, lobby * (.5 + .7 * q.y) + uHorizon * .12 * (1. - uNight), .75); else seen += lobby * (.35 + .5 * q.y) * step(.12, hash(key * 1.31));
        behind = mix(seen, mean, coarse);
      } else behind = mean;
      vec2 turn = floor(n), tip = vec2(hash(key + turn * 3.7), hash(key * 1.9 + turn)) - .5;
      pane = normalize(face + (along * (tip.x * .022 + (fract(n.x) - .5) * .008) + up * (tip.y * .015 + (fract(n.y) - .5) * .006)) * g7.w * (1. - coarse));
      bent = face;
    } else { // 창틀 옆면
      vec2 to = vec2(ray.x > 0. ? hole.y - on.x : on.x - hole.x, ray.y > 0. ? hole.w - on.y : on.y - hole.z) / max(abs(ray), vec2(1e-4));
      float reach = min(to.x, to.y);
      vec2 r = on + ray * reach;
      bent = to.x < to.y ? along * -sign(ray.x) : up * -sign(ray.y);
      sunny = within(r + toSun.xy / toSun.z * reach + vec2(0., .001), hole + vec4(-.02, .02, -.02, .02), .012);
      open = .7;
      spill = vec3(1., .80, .55) * uNight * g5.a * .25;
    }
    glass = clearGlass * inHole;
    float bare = max(1. - glass, .02);
    skin = (skin * (1. - inHole) + color * inHole * (1. - clearGlass)) / bare;
  }
}

// 비바람 자국
float streak = texture2D(uNoise, vec2(m.x * .31, m.y * .011 + seed)).r * .6 + texture2D(uNoise, vec2(m.x * 1.3, m.y * .03)).g * .4, blot = texture2D(uNoise, m * .023 + seed).b;
skin *= 1. - g7.y * (.36 * smoothstep(.45, .85, streak) * (1. - abs(face.y)) + .2 * smoothstep(.4, .8, blot)) * (1. - inHole);
polish = g7.x * (1. - inHole);
spill += vec3(1., .78, .50) * uNight * (g9.w < 0. ? -g9.w * exp(-max(vAt.y - vLook.z, 0.) * .2) * (1. - .8 * abs(face.y)) : g9.w) * (1. - inHole);
open *= (abs(face.y) < .7 ? mix(.55, 1., smoothstep(-.3, 6., vAt.y - vLook.z)) : 1.) * (1. - vLook.w);
diffuseColor.rgb = skin;`;

const LIGHT = /* glsl */ `
if (polish > .004) {
  vec3 v = normalize(vAt - cameraPosition), r = reflect(v, wallFace);
  float edge = (.12 + .88 * pow(1. - clamp(-dot(v, wallFace), 0., 1.), 4.)) * polish;
  outgoingLight = mix(outgoingLight, mirrored(r, vAt.y) * mix(vec3(1.), diffuseColor.rgb * 1.3, .5), edge) + sunHit * pow(max(dot(r, uSun), 0.), 90.) * polish * .25;
}
outgoingLight = withGlass(outgoingLight + diffuseColor.rgb * spill, sunHit);`;

export function grandMaterial() {
  return dress(new MeshLambertMaterial(), "grand", { uniforms: { ...matter, uGrand: { value: table() } }, vertexHead: PILE_HEAD, vertex: PILE_VERTEX, head: PILE_FRAGMENT + HEAD, color: COLOR, light: LIGHT });
}
