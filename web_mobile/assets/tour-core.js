// 3D 임장에서 손으로 다듬은 단지를 이어 걷는 동네 위에 얹는다. 지금은 아크로리버파크(원펜타스, 원베일리와 함께) 하나이고, 더하는 차례는 scripts/tour_core.py에 적었다.
// 거리와 땅은 다른 동네와 같은 조각이고, 여기서는 그 위의 집과 마당, 나들목 지하보도만 맡는다. 꼴은 일꾼(tour-maker.js의 core)이 셈하고,
// 여기서는 재료를 입혀 끼웠다가 멀어지면 걷어 낸다. 자료는 scripts/tour_core.py가 만든다.
// 탑(Hull)과 마당(Core)을 따로 세운다. 탑은 도시가 보이는 데까지 그대로 서 있고, 다가가면 마당이 생기고 벽의 그림만 고운 것으로 바뀐다. 그래서 드론으로 멀어져도 같은 건물이다.
import { DataTexture, Group, Vector2, Vector4 } from "./vendor/three.js?v=188c";
import { acro } from "./tour-acro.js?v=20261227hull1";
import { sheetTexture, still } from "./tour-cell.js?v=20261227hull1";
import { leafMaterial, rockMaterial, waterMaterial } from "./tour-garden.js?v=20261227hull1";
import { one } from "./tour-one.js?v=20261227hull1";
import { pentas } from "./tour-pentas.js?v=20261227hull1";
import { Shrubs } from "./tour-shrub.js?v=20261227hull1";
import { Jets } from "./tour-sight.js?v=20261227hull1";
import { glassOf, towerMaterial } from "./tour-tower.js?v=20261227hull1";
import { SCULPT } from "./tour-tree.js?v=20261227hull1";
import { upload } from "./tour-tier.js?v=20261227hull1";
import { paneMaterial } from "./tour-world.js?v=20261227hull1";

export const STYLES = { acro, pentas, one }; // 집과 마당의 꼴. 단지의 자료(c/<번호>.json)가 이름으로 고른다
export const PLOTS = { 107613: [
  [[-190, -115], [-188, -79], [-161, -47], [-147, 15], [121, 164], [199, 24], [-31, -105], [3, -166], [-70, -205], [-98, -216], [-109, -197], [-145, -217], [-186, -137]],
  [[-145, -217], [-109, -197], [-98, -216], [-70, -205], [3, -166], [27, -210], [83, -324], [83, -336], [-95, -394], [-126, -267]],
  [[136, 178], [419, 330], [429, 310], [590, -122], [578, -147], [369, -224], [358, -217], [302, -114]],
] }; // 단지마다의 땅(m, 구역 0,0에서). 단지의 자료를 받지 않고도 먼 집 가운데 어느 것이 단지의 것인지 가린다
export const CUTS = 14; // 도려낸 땅의 토막 수. 셰이더의 배열은 길이가 정해져 있어 미리 잡아 둔다

// 처음 보는 재료 때문에 걷다가 멈칫하지 않게 미리 지어 쥐고 있을 것들
export const coreSkins = () => ({ rock: rockMaterial(), leaf: leafMaterial(), water: waterMaterial(), rails: paneMaterial(), tower: towerMaterial(looks([new Uint8Array(4), 1, 1, 1], [new Float32Array(4), 1, 1], [new Float32Array(4), 1, 1], [new Uint8Array(4), 1, 1], [new Uint8Array(4), 1, 1], [0, 3]).uniforms) });

// 일꾼이 넘긴 그림들을 재료의 값으로
function looks(sheet, plan, ink, cells, marks, floor) {
  const flat = ([data, wide, high]) => still(new DataTexture(data, wide, high, undefined, data instanceof Float32Array ? 1015 : undefined)), list = [sheetTexture(...sheet), ...[plan, ink, cells, marks].map(flat)], [uSheet, uPlan, uInk, uCells, uMarks] = list.map((value) => ({ value }));
  return { textures: list, uniforms: { uSheet, uPlan, uInk, uCells, uMarks, uShow: { value: 0 }, uPick: { value: new Vector4() }, uFloor: { value: new Vector2(...floor) } } };
}

// 온 서울의 아파트가 나눠 입는 겉면(tour-homes.js). 그림은 일꾼이 처음에 한 번 넘긴다
export function homesSkin(images) {
  const dot = [new Uint8Array(4), 1, 1], { textures, uniforms } = looks(...images, dot, [new Uint8Array(4), 1, 1], [0, 3]);
  return { textures, material: towerMaterial(uniforms) };
}

const reader = ({ box: [x0, y0, wide, high], bits }) => (x, y) => { // 50cm 칸마다 한 비트
  const i = Math.floor((x - x0) * 2), j = Math.floor((y - y0) * 2);
  if (i < 0 || j < 0 || i >= wide || j >= high) return false;
  const o = j * wide + i;
  return !!(bits[o >> 3] & (1 << (o & 7)));
};

// 땅을 도려내 지하보도의 하늘을 연다
export function dig({ uCutA, uCutB }, cuts) {
  uCutA.value.forEach((a, i) => {
    const c = cuts[i];
    if (c) a.set(c.a[0] + c.ux * c.from, c.a[1] + c.uy * c.from, c.a[0] + c.ux * c.to, c.a[1] + c.uy * c.to); else a.set(9e4, 9e4, 9e4 + 1, 9e4);
    uCutB.value[i].set(c ? c.half : 0, 0, 0, 0);
  });
}

// 단지의 탑들: 벽과 옥상과 난간과 다리. 그 동네의 땅이 걷혀도 도시와 함께 서 있다
export class Hull {
  constructor({ sheets, towers, cells, high, bays }, renderer) {
    this.renderer = renderer;
    this.textures = [];
    this.skins = {};
    this.rough = [];
    sheets.forEach(({ images, floor }, i) => {
      const { textures, uniforms } = looks(...images, floor);
      this.textures.push(...textures);
      this.skins[`tower${i}`] = towerMaterial(uniforms);
      this.rough.push([uniforms.uSheet, uniforms.uSheet.value]);
      if (!i) this.uniforms = uniforms;
      for (const t of textures) if (t !== uniforms.uMarks.value) renderer.initTexture(t);
    });
    this.towers = { group: new Group(), walls: towers, boards: [], porches: [], values: cells, uniforms: this.uniforms, marks: this.uniforms.uMarks.value, floors: high, bays };
  }

  // 가까이에서 볼 벽의 그림. 멀리서 쓰던 것은 한 단계 줄인 것이라 멀리서는 둘이 같아 보인다
  sharpen(sheets) {
    this.fine = sheets.map((sheet, i) => { const t = sheetTexture(...sheet); this.renderer.initTexture(t); this.rough[i][0].value = t; return t; });
  }

  blunt() {
    for (const [u, t] of this.rough) u.value = t;
    for (const t of this.fine || []) t.dispose();
    this.fine = null;
    this.uniforms.uShow.value = 0;
    this.uniforms.uPick.value.set(0, 0, 0, 0);
  }

  dispose() { this.blunt(); for (const t of this.textures) t.dispose(); }
}

// 단지의 마당과 사람이 닿는 것들. 탑 위에 얹는다
export class Core {
  constructor(out, renderer, hull) {
    const { model } = out;
    this.id = out.name;
    this.model = model;
    this.hull = hull;
    this.skins = {};
    hull.sharpen(out.sheets);
    upload(renderer);
    const glass = out.styles.map((name) => STYLES[name]).map((style) => glassOf({ cell: (name) => style.cells[name === "_" ? "plain" : name] }));
    this.towers = Object.assign(hull.towers, { glassAt: glass[0] });
    this.estates = { walls: out.estates.map((w) => ({ ...w, glassAt: glass[w.style] })) };
    this.yard = { bare: reader(out.bare) };
    this.beds = { has: reader(out.beds) };
    this.shrubs = new Shrubs(out.shrubs);
    this.blocks = out.blocks;
    this.gates = out.gates; // 손으로 지은 이웃 단지의 공동현관
    this.jets = out.fountain.length ? new Jets(out) : null;
    this.tunnels = out.tunnels;
    this.cuts = out.cuts;
  }

  // 새로 선 조각의 벤치 자리를 비우고, 조형소나무에 버팀목을 세운다
  tend(pieces) {
    this.shrubs.pines = pieces.flatMap((p) => p.out.trees.filter((t) => t.kind === SCULPT));
    for (const p of pieces) if (!(p.tended ||= new Set()).has(this.id)) { p.tended.add(this.id); this.shrubs.cut(p.out.seats); }
    this.shrubs.last = null;
  }

  // (x, y)에서 가장 가까운 동까지의 거리
  away(x, y) { return Math.min(...this.blocks.map(({ door: [a, b] }) => Math.hypot(a - x, b - y))); }

  dispose() {
    this.hull.blunt();
    for (const m of Object.values(this.skins)) m.dispose();
    for (const mesh of [...this.shrubs.group, ...(this.jets ? [this.jets.mesh] : [])]) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.customDepthMaterial?.dispose(); mesh.dispose?.(); }
  }
}
