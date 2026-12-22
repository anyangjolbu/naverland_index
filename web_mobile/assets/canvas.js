// 지도와 함께 움직이는 캔버스. 옮기거나 확대하는 동안은 그려 둔 것을 늘려 보이고, 멈추면 새로 그린다.
// 바탕 지도와 히트맵의 번지는 색이 쓴다. Leaflet 은 전역 L 을 쓴다.

/** options.paint(ctx, { width, height, zoom, corner }) 가 내용을 그린다. corner 는 캔버스 왼쪽 위의 지도 픽셀 좌표. */
export const MapCanvas = L.Renderer.extend({
  options: { padding: 0.4, sharp: 3 }, // sharp: 화면이 더 촘촘해도 이 배율까지만 또렷하게
  _initContainer() {
    this._container = L.DomUtil.create("canvas");
  },
  _destroyContainer() {
    cancelAnimationFrame(this._frame);
    this._frame = null;
    this._container.remove();
    delete this._container;
  },
  /** 크기, 자리, 배율이 한꺼번에 바뀌면 잇달아 불린다. 화면에 나가기 직전에 한 번만 그린다. */
  _update() {
    if (this._bounds) this._frame ??= requestAnimationFrame(() => this._draw());
    else this._draw();
  },
  _reset() {
    this._update();
    this._updateTransform(this._map.getCenter(), this._map.getZoom()); // 그때까지는 먼저 그린 것을 맞는 자리에 둔다
  },
  _draw() {
    this._frame = null;
    if (this._map._animatingZoom && this._bounds) return; // 확대가 끝나면 다시 불린다
    L.Renderer.prototype._update.call(this);
    const { min } = this._bounds, size = this._bounds.getSize();
    const sharp = Math.min(this.options.sharp, window.devicePixelRatio || 1);
    const box = this._container;
    L.DomUtil.setPosition(box, min);
    box.width = Math.round(size.x * sharp); // 크기를 넣으면 지워지기도 한다
    box.height = Math.round(size.y * sharp);
    box.style.width = `${size.x}px`;
    box.style.height = `${size.y}px`;
    const ctx = box.getContext("2d");
    ctx.scale(sharp, sharp);
    this.options.paint(ctx, { width: size.x, height: size.y, zoom: this._zoom, corner: this._map.getPixelOrigin().add(min) });
  },
  repaint() {
    if (this._map) this._update();
  },
});
