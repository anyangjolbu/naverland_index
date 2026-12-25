// 3D 임장에서 손으로 다듬은 단지(아크로리버파크, 원펜타스, 원베일리)를 이어 걷는 동네 위에 얹는다.
// 거리와 땅은 다른 동네와 같은 조각이고, 여기서는 그 위의 집과 마당, 나들목 지하보도만 맡는다. 꼴은 일꾼(tour-maker.js의 core)이 셈하고,
// 여기서는 재료를 입혀 끼웠다가 멀어지면 걷어 낸다. 자료는 scripts/tour_core.py가 만든다.
import { DataTexture, Group, Vector2, Vector4 } from "./vendor/three.js?v=188c";
import { acro } from "./tour-acro.js?v=20261225core";
import { sheetTexture, still } from "./tour-cell.js?v=20261225core";
import { leafMaterial, rockMaterial, waterMaterial } from "./tour-garden.js?v=20261225core";
import { one } from "./tour-one.js?v=20261225core";
import { pentas } from "./tour-pentas.js?v=20261225core";
import { Shrubs } from "./tour-shrub.js?v=20261225core";
import { Jets } from "./tour-sight.js?v=20261225core";
import { glassOf, towerMaterial } from "./tour-tower.js?v=20261225core";
import { SCULPT } from "./tour-tree.js?v=20261225core";
import { upload } from "./tour-tier.js?v=20261225core";
import { paneMaterial } from "./tour-world.js?v=20261225core";

export const STYLES = [acro, pentas, one];
export const CUTS = 6; // 도려낸 땅의 토막 수. 셰이더의 배열은 길이가 정해져 있어 미리 잡아 둔다

// 처음 보는 재료 때문에 걷다가 멈칫하지 않게 미리 지어 쥐고 있을 것들
export const coreSkins = () => ({ rock: rockMaterial(), leaf: leafMaterial(), water: waterMaterial(), rails: paneMaterial(), tower: towerMaterial(looks([new Uint8Array(4), 1, 1, 1], [new Float32Array(4), 1, 1], [new Float32Array(4), 1, 1], [new Uint8Array(4), 1, 1], [new Uint8Array(4), 1, 1], [0, 3]).uniforms) });

// 일꾼이 넘긴 그림들을 재료의 값으로
function looks(sheet, plan, ink, cells, marks, floor) {
  const flat = ([data, wide, high]) => still(new DataTexture(data, wide, high, undefined, data instanceof Float32Array ? 1015 : undefined)), list = [sheetTexture(...sheet), ...[plan, ink, cells, marks].map(flat)], [uSheet, uPlan, uInk, uCells, uMarks] = list.map((value) => ({ value }));
  return { textures: list, uniforms: { uSheet, uPlan, uInk, uCells, uMarks, uShow: { value: 0 }, uPick: { value: new Vector4() }, uFloor: { value: new Vector2(...floor) } } };
}

const reader = ({ box: [x0, y0, wide, high], bits }) => (x, y) => { // 50cm 칸마다 한 비트
  const i = Math.floor((x - x0) * 2), j = Math.floor((y - y0) * 2);
  if (i < 0 || j < 0 || i >= wide || j >= high) return false;
  const o = j * wide + i;
  return !!(bits[o >> 3] & (1 << (o & 7)));
};

export class Core {
  constructor(out, renderer) {
    const { model, sheets, cells } = out;
    this.model = model;
    this.textures = [];
    this.skins = {};
    sheets.forEach(({ images, floor }, i) => {
      const { textures, uniforms } = looks(...images, floor);
      this.textures.push(...textures);
      this.skins[`tower${i}`] = towerMaterial(uniforms);
      if (!i) this.uniforms = uniforms;
      for (const t of textures) if (t !== uniforms.uMarks.value) renderer.initTexture(t);
    });
    upload(renderer);
    const glass = STYLES.map((style) => glassOf({ cell: (name) => style.cells[name === "_" ? "plain" : name] }));
    this.towers = { group: new Group(), walls: out.towers, boards: [], porches: [], values: cells, uniforms: this.uniforms, marks: this.uniforms.uMarks.value, floors: out.high, bays: out.bays, glassAt: glass[0] };
    this.estates = { walls: out.estates.map((w) => ({ ...w, glassAt: glass[w.style] })) };
    this.yard = { bare: reader(out.bare) };
    this.beds = { has: reader(out.beds) };
    this.shrubs = new Shrubs(out.shrubs);
    this.blocks = out.blocks;
    this.jets = new Jets(out);
    this.tunnels = out.tunnels;
    this.cuts = out.cuts;
  }

  // 새로 선 조각의 벤치 자리를 비우고, 조형소나무에 버팀목을 세운다
  tend(pieces) {
    this.shrubs.pines = pieces.flatMap((p) => p.out.trees.filter((t) => t.kind === SCULPT));
    for (const p of pieces) if (!p.tended) { p.tended = true; this.shrubs.cut(p.out.seats); }
    this.shrubs.last = null;
  }

  // 땅을 도려내 지하보도의 하늘을 연다. open이 아니면 다시 덮는다
  dig({ uCutA, uCutB }, open = true) {
    uCutA.value.forEach((a, i) => {
      const c = open && this.cuts[i];
      if (c) a.set(c.a[0] + c.ux * c.from, c.a[1] + c.uy * c.from, c.a[0] + c.ux * c.to, c.a[1] + c.uy * c.to); else a.set(9e4, 9e4, 9e4 + 1, 9e4);
      uCutB.value[i].set(c ? c.half : 0, 0, 0, 0);
    });
  }

  dispose() {
    for (const t of this.textures) t.dispose();
    for (const m of Object.values(this.skins)) m.dispose();
    for (const mesh of [...this.shrubs.group, this.jets.mesh]) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.customDepthMaterial?.dispose(); mesh.dispose?.(); }
  }
}
