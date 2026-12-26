// 3D 임장의 단지 마당: 조경 시설과 문주를 제자리에 놓고, 그 자리의 나무와 풀을 비우고, 막히는 곳과 딛는 곳을 모은다.
// 무엇을 어디에 놓을지는 단지의 모양 파일(tour-acro.js의 yard)이 적는다: [무엇, x, y, 앞이 보는 방위(°), 설정]. 길을 따라 놓는 것은 [무엇, [[x, y], …], 설정]이다.
// 문주는 앞이 아니라 단지 안쪽을 보는 방위를 적는다.
import { Mesh } from "./vendor/three.js?v=188c";
import {
  corten, gym, lantern, leafMaterial, mosaic, pavilion, playground, rampRoof, rockFalls, rockMaterial, slabPath, waterMaterial, waterWall, zigzag,
} from "./tour-garden.js?v=20261227bangbae2";
import { estateGate } from "./tour-gate.js?v=20261227bangbae2";
import { acroGate, oneArch, oneGate } from "./tour-mark.js?v=20261227bangbae2";
import { inside, paneMaterial, Pile } from "./tour-world.js?v=20261227bangbae2";

const SPOTS = { rockFalls, zigzag, waterWall, pavilion, mosaic, playground, gym, rampRoof, lantern }, GATES = { acroGate, oneArch, oneGate, estateGate }, LINES = { corten, slabPath };
const REACH = 5.5; // 정원등 불빛이 바닥에 번지는 반지름(m)

// solid: 무늬 없이 색만 있는 것들이 모이는 상자. shape.trees에서 자리를 비킬 나무를 빼고 소나무를 더하므로, 나무를 쓰는 것보다 먼저 부른다
export function layYard(list, shape, ground, solid, glow) {
  const kit = { solid, glow, rock: new Pile(24000), leaf: new Pile(16000), glass: new Pile(2048), water: new Pile(4096), boards: [] };
  const yard = { boards: kit.boards, walls: [], posts: [], decks: [], lights: [], keep: [] }, pines = [];
  for (const [what, ...rest] of list) {
    let made, base = 0;
    if (LINES[what]) made = LINES[what](kit, rest[0], { ...rest[1], h: ground.at });
    else {
      const [x, y, deg, opts] = rest, r = (deg * Math.PI) / 180, front = [Math.sin(r), Math.cos(r)], right = [front[1], -front[0]];
      base = ground.at(x, y);
      made = GATES[what] ? GATES[what](kit, { x, y, h: base, u: front, n: right }, opts) : SPOTS[what](kit, { x, y, h: base, u: right, n: front }, opts);
    }
    yard.walls.push(...made.walls.map(([a, b]) => [a, b, base - 1, base + 3.5]));
    yard.posts.push(...(made.posts || []).map(([x, y, thick, top]) => [x, y, thick, base + top]));
    yard.decks.push(...(made.decks || []).map(([ring, top]) => [ring, base + top]));
    yard.lights.push(...made.lights.map(([x, y, , power]) => ({ x, y, reach: REACH, power: power * 0.8 })));
    pines.push(...(made.trees || []));
    if (made.keep.length) yard.keep.push(made.keep);
  }

  const kept = new Set(), key = (x, y) => Math.floor(x * 2) * 8192 + Math.floor(y * 2); // 비워 둘 땅을 50cm 칸으로 적는다
  for (const ring of yard.keep) {
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
    for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x += 0.5) for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y += 0.5) if (inside(x + 0.25, y + 0.25, ring)) kept.add(key(x + 0.25, y + 0.25));
  }
  yard.bare = (x, y) => kept.has(key(x, y));

  const near = (x, y) => [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].some(([a, b]) => yard.bare(x + a, y + b)), trees = [];
  let first = -1;
  for (let i = 0; i < shape.trees.length; i += 3) {
    if (first < 0 && i >= (shape.pines ?? Infinity)) first = trees.length;
    if (!near(shape.trees[i], shape.trees[i + 1])) trees.push(shape.trees[i], shape.trees[i + 1], shape.trees[i + 2]);
  }
  shape.pines = first < 0 ? trees.length : first; // 여기부터는 소나무
  shape.trees = [...trees, ...pines.flatMap(([x, y, tall]) => [x, y, tall])];

  yard.meshes = [["rock", kit.rock, rockMaterial, 0], ["leaf", kit.leaf, leafMaterial, 0], ["water", kit.water, waterMaterial, 15], ["pane", kit.glass, paneMaterial, 20]].filter(([, pile]) => pile.count).map(([skin, pile, material, order]) => {
    const mesh = new Mesh(pile.geometry(), material());
    mesh.userData.skin = skin;
    mesh.renderOrder = order; // 물과 유리는 뒤에 그린다
    mesh.castShadow = !order;
    mesh.receiveShadow = true;
    return mesh;
  });
  return yard;
}
