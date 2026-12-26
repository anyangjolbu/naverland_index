// 3D 임장의 나눠 올리기: 큰 그림을 한꺼번에 그래픽 카드로 넘기면 그동안 화면이 멈춘다(가로세로 2048 그림 한 장에 15~30ms).
// 달리는 동안에는 몇 줄씩 잘라 여러 화면에 걸쳐 올린다.
import { RedFormat, RGFormat, UnsignedShort5551Type } from "./vendor/three.js?v=188c";

const SLICE = 1 << 19; // 한 번에 올리는 양(바이트)

// 그림 t를 올리는 일들. 차례대로 하면 되고, 다 올리면 원본을 버린다. 숫자로 된 그림(DataTexture)만 받는다
export function slices(renderer, t) {
  const gl = renderer.getContext(), { state } = renderer, { image, mipmaps } = t, steps = mipmaps.length ? [...mipmaps] : [image], short = t.type === UnsignedShort5551Type;
  const parts = short ? 1 : t.format === RedFormat ? 1 : t.format === RGFormat ? 2 : 4, bytes = short ? 2 : parts; // 화소 하나에 든 수와 바이트
  const kept = () => { image.data = null; mipmaps.length = 0; };
  if (steps.reduce((sum, { width, height }) => sum + width * height * bytes, 0) <= SLICE) return [() => { renderer.initTexture(t); kept(); }];
  const format = t.format === RedFormat ? gl.RED : t.format === RGFormat ? gl.RG : gl.RGBA, type = short ? gl.UNSIGNED_SHORT_5_5_5_1 : gl.UNSIGNED_BYTE;
  const hold = () => { state.activeTexture(gl.TEXTURE0); state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture); };
  const jobs = [() => { t.source.dataReady = false; renderer.initTexture(t); }]; // 자리만 잡는다
  let batch = [], size = 0;
  const flush = () => {
    if (!batch.length) return;
    const now = batch;
    batch = [];
    size = 0;
    jobs.push(() => {
      hold();
      state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      state.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      for (const name of ["UNPACK_ROW_LENGTH", "UNPACK_SKIP_PIXELS", "UNPACK_SKIP_ROWS"]) state.pixelStorei(gl[name], 0);
      for (const [level, { data, width }, from, rows] of now) state.texSubImage2D(gl.TEXTURE_2D, level, 0, from, width, rows, format, type, data, from * width * parts);
      state.unbindTexture();
    });
  };
  steps.forEach((step, level) => {
    const line = step.width * bytes, most = Math.max(1, Math.floor(SLICE / line));
    for (let from = 0; from < step.height; from += most) {
      const rows = Math.min(most, step.height - from);
      if (size + rows * line > SLICE) flush();
      batch.push([level, step, from, rows]);
      size += rows * line;
    }
  });
  flush();
  const last = jobs.pop();
  jobs.push(() => { last(); if (t.generateMipmaps) { hold(); gl.generateMipmap(gl.TEXTURE_2D); state.unbindTexture(); } t.source.dataReady = true; kept(); });
  return jobs;
}
