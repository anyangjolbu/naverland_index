// 3D 임장의 탈것: 퀵보드. 앞이 z 쪽이고, 발판 위에 선 사람과 같이 움직인다.
import { Group, Mesh } from "./vendor/three.js?v=188c";
import { flatShadow } from "./tour-body.js?v=20261227bangbae1";
import { paint, Pile, stuffMaterial } from "./tour-world.js?v=20261227bangbae1";

export const DECK = 0.15; // 발판의 높이(m)

export class Board {
  constructor() {
    const pile = new Pile(2600), at = (side, front, high) => [side, -front, high], X = [1, 0];
    const black = paint("#24272B"), grey = paint("#5C6167"), grip = paint("#121315"), tyre = paint("#16171A"), hub = paint("#A9AEB3"), amber = paint("#E08A1E"), white = paint("#F2EFE6", 1.2), red = paint("#C22B20", 0.9);
    const bar = (a, b, r, look, sides = 10, end = r) => pile.rod(at(...a), at(...b), r, end, look, sides);
    pile.box(0, 0.02, X, 0.21, 0.66, 0.095, 0.135, black, true); // 발판과 미끄럼막이
    pile.box(0, 0.02, X, 0.17, 0.6, 0.135, DECK - 0.002, grip);
    for (const s of [-1, 1]) pile.box(s * 0.107, 0.02, X, 0.008, 0.6, 0.105, 0.125, amber);
    for (const front of [0.55, -0.44]) {
      bar([-0.028, front, 0.115], [0.028, front, 0.115], 0.115, tyre, 20);
      bar([-0.034, front, 0.115], [0.034, front, 0.115], 0.062, hub, 14);
    }
    bar([0, 0.3, 0.12], [0, 0.45, 0.2], 0.034, black); // 발판에서 앞바퀴로 올라가는 목
    for (const s of [-0.047, 0.047]) bar([s, 0.55, 0.115], [s * 0.7, 0.49, 0.3], 0.014, grey);
    bar([0, 0.505, 0.27], [0, 0.39, 1.06], 0.03, black, 12, 0.025); // 손잡이 기둥
    bar([-0.25, 0.375, 1.08], [0.25, 0.375, 1.08], 0.014, grey);
    for (const s of [-1, 1]) {
      bar([s * 0.15, 0.375, 1.08], [s * 0.265, 0.37, 1.08], 0.021, grip);
      bar([s * 0.14, 0.4, 1.075], [s * 0.24, 0.425, 1.07], 0.006, grey, 6); // 브레이크
    }
    pile.box(0, -0.385, X, 0.09, 0.05, 1.06, 1.12, black);
    pile.box(0, -0.46, X, 0.055, 0.04, 0.94, 0.99, white, true); // 앞등
    pile.box(0, 0.5, X, 0.07, 0.2, 0.235, 0.25, black, true); // 뒷바퀴 덮개와 뒷등
    pile.box(0, 0.6, X, 0.06, 0.02, 0.2, 0.235, red, true);
    const body = new Mesh(pile.geometry(), stuffMaterial());
    body.receiveShadow = true;
    this.shadow = new Mesh(body.geometry, flatShadow("board-shadow"));
    this.shadow.renderOrder = 8;
    this.mesh = new Group();
    this.mesh.add(body, this.shadow);
    this.mesh.rotation.order = "YXZ";
    this.mesh.visible = false;
  }

  // 사람 me가 선 자리로 옮긴다. ride는 탄 정도, bank는 기운 각
  draw(me, seen) {
    this.mesh.visible = seen && me.ride > 0.4;
    this.mesh.position.set(me.x, me.h, -me.y);
    this.mesh.rotation.set(me.nose || 0, me.turn, me.bank || 0);
    this.shadow.visible = !(me.roof < 99);
  }
}
