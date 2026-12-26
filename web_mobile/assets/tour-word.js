// 3D 임장의 글자판: 출입구 간판, 정류장 이름, 도로명판, 건물 이름, 문주의 글자.
// 그림에는 글자의 모양만 한 번씩 적고, 색은 점마다 든다. 같은 말이 색을 바꿔 여러 번 나와도 그림은 하나다.
import {
  BufferAttribute, BufferGeometry, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, RedFormat,
} from "./vendor/three.js?v=188c";
import { easel, soon } from "./tour-tier.js?v=20261226inside17";
import { dress } from "./tour-air.js?v=20261226inside17";

const LINE = 88, INK = 64, WIDE = 2048, PAD = 28, MARK = 74; // 글줄의 높이, 그 가운데 글자가 있어 그림에 담는 높이, 그림의 폭, 글자 양옆의 여백, 앞에 붙는 동그라미의 자리(화소)
const SIZE = 52, FONT = `700 ${SIZE}px Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
const keyOf = ({ text, space }) => (space ? `${text}|${space}` : text);

const tint = (hex) => { const { r, g, b } = new Color(hex); return [r, g, b]; };

export class Words {
  // boards: [{text, x, y, h, nx, ny, tall, most, paper, ink, badge: [글자, 색], glow}]. (x, y, h)는 아랫변의 가운데다.
  // paper가 null이면 바탕 없이 글자만, most는 가장 넓은 폭(m), glow는 밤에 켜지는 세기(2보다 크면 흰빛으로)다.
  // space는 글자 사이를 벌리는 몫(글자 크기의 배수), turn이 있으면 (x, y, h)를 가운데로 오른쪽으로 눕혀 세로로 읽힌다
  constructor(boards) {
    this.cells = new Map();
    const canvas = easel(), ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.font = FONT;
    let x = 0, row = 0;
    const put = (key, wide, look = {}) => {
      if (this.cells.has(key)) return;
      if (x + wide > WIDE) { x = 0; row++; }
      this.cells.set(key, { x, row, wide, text: key.replace(/^●/, ""), ...look });
      x += wide;
    };
    put("", 8); // 글자가 없는 바탕
    for (const { text, badge, space = 0 } of boards) {
      put(keyOf({ text, space }), Math.ceil(Math.min(1016, ctx.measureText(text).width + SIZE * space * (text.length - 1) + PAD * 2)), { text, space });
      if (badge) put(`●${badge[0]}`, LINE);
    }
    canvas.width = WIDE;
    canvas.height = this.high = (row + 1) * INK;
    ctx.font = FONT;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillStyle = "#FFFFFF";
    for (const { text, x: left, row: line, wide, space } of this.cells.values()) {
      const y = (line + 0.5) * INK;
      if (!space) { ctx.fillText(text, left + wide / 2, y, wide - 8); continue; }
      let at = left + PAD;
      for (const c of text) { const w = ctx.measureText(c).width; ctx.fillText(c, at + w / 2, y); at += w + SIZE * space; }
    }
    const { data } = ctx.getImageData(0, 0, WIDE, this.high), mask = new Uint8Array(WIDE * this.high);
    for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4 + 3];
    canvas.width = canvas.height = 1;
    this.map = new DataTexture(mask, WIDE, this.high, RedFormat);
    this.map.magFilter = LinearFilter;
    this.map.minFilter = LinearMipmapLinearFilter;
    this.map.anisotropy = 8;
    this.map.generateMipmaps = this.map.needsUpdate = true;
    soon(this.map);
    this.material = wordMaterial(this.map);
  }

  mesh(boards) {
    const at = [], normal = [], uv = [], ink = [], paper = [], spot = [], index = [];
    // 판 위의 네모: 왼쪽 끝 a와 오른쪽 끝 b(m), 아래 c와 위 d. sort: 1 바탕이 있는 판, 0 글자만, -1 동그라미
    const quad = (o, a, b, c, d, cell, front, back, sort, out) => {
      const n = at.length / 3, { x, row, wide } = this.cells.get(cell);
      for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const u = a + (b - a) * s, v = c + (d - c) * t, side = o.turn ? v - o.tall / 2 : u, up = o.turn ? -u : v;
        at.push(o.x - o.ny * side + o.nx * out, o.h + up, -(o.y + o.nx * side + o.ny * out));
        normal.push(o.nx, 0, -o.ny);
        uv.push((x + s * wide) / WIDE, ((row + 0.5) * INK + (0.5 - t) * LINE - 3) / this.high);
        ink.push(...front);
        paper.push(...back, sort);
        spot.push(s * 2 - 1, t * 2 - 1, o.glow ?? 0.9);
      }
      index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    for (const b of boards) {
      const key = keyOf(b), cell = this.cells.get(key), badge = b.badge ? MARK : 0, wide = cell.wide + badge, k = Math.min(b.tall / LINE, (b.most || 99) / wide), left = (-wide / 2) * k, front = tint(b.ink || "#FFFFFF"), bare = b.paper === null, back = bare ? [0, 0, 0] : tint(b.paper || "#26445F");
      quad(b, left + badge * k, -left, 0, LINE * k, key, front, back, bare ? 0 : 1, 0);
      if (!badge) continue;
      if (!bare) quad(b, left, left + badge * k, 0, LINE * k, "", back, back, 1, 0);
      quad(b, left + 24 * k, left + 88 * k, 12 * k, 76 * k, `●${b.badge[0]}`, [1, 1, 1], tint(b.badge[1]), -1, 0.003);
    }
    const geometry = new BufferGeometry(), part = (name, list, size) => geometry.setAttribute(name, new BufferAttribute(new Float32Array(list), size));
    part("position", at, 3);
    part("normal", normal, 3);
    part("uv", uv, 2);
    part("aInk", ink, 3);
    part("aPaper", paper, 4);
    part("aSpot", spot, 3);
    geometry.setIndex(index);
    const mesh = new Mesh(geometry, this.material);
    mesh.receiveShadow = true;
    return mesh;
  }
}

export function wordMaterial(map) {
  return dress(new MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), "words", {
    uniforms: { uWords: { value: map } },
    vertexHead: "attribute vec3 aInk, aSpot; attribute vec4 aPaper; varying vec2 vCell; varying vec3 vSpot; flat varying vec3 vInk; flat varying vec4 vPaper;",
    vertex: "vCell = uv; vSpot = aSpot; vInk = aInk; vPaper = aPaper;",
    head: "uniform sampler2D uWords; varying vec2 vCell; varying vec3 vSpot; flat varying vec3 vInk; flat varying vec4 vPaper;",
    color: /* glsl */ `
      float texel = max(length(fwidth(vCell * vec2(textureSize(uWords, 0)))) * .7, .16), mask = texture2D(uWords, vCell).r * step(abs(vSpot.y - ${(-6 / LINE).toFixed(4)}), ${((INK - 2) / LINE).toFixed(4)}); // 그림에는 글자가 있는 높이만 담겨 있다
      mask = clamp((mask - .5) * max(1., .8 / texel) + .5, 0., 1.); // 가까이 가도 가장자리가 흐려지지 않게
      if (vPaper.a < -.5 && length(vSpot.xy) > 1.) discard;
      if (abs(vPaper.a) < .5 && mask < .5) discard;
      diffuseColor.rgb = abs(vPaper.a) < .5 ? vInk : mix(vPaper.rgb, vInk, mask);`,
    light: `outgoingLight += (vSpot.z > 1.99 ? vec3(1., .97, .92) * (vSpot.z - 1.) : diffuseColor.rgb * vSpot.z) * uNight;`,
  });
}
