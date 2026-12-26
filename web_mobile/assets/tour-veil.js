// 3D 임장에서 먼 모습과 가까운 모습을 갈아 끼우는 막.
// 새 모습을 있던 모습 위에 서서히 겹쳐 올리고, 다 올라오면 있던 모습을 서서히 걷는다. 한순간에 바뀌지 않으므로 드론으로 다가가도 눈에 띄지 않는다.
// 조각끼리 나눠 쓰는 재료는 비치는 것을 따로 베껴 두고 버리지 않는다. 조각마다 따로 있는 재료(userData.own)는 그 자리에서 잠깐 비치게 했다가 되돌린다.
// 밑바탕의 섞는 법을 '섞지 않음'으로 적어 두면(ready) 비치는 것과 셰이더가 같아져서 새로 지을 것이 없다.
// 한 번에 한 차례씩만 갈아 끼운다. 그동안 새로 온 조각은 다음 차례를 기다린다

const NONE = 0, NORMAL = 1; // three의 NoBlending, NormalBlending
const COME = 420, GO = 340; // 올라오고 걷히는 데 걸리는 시간(ms)

const solid = (m) => !!m && !m.isShaderMaterial && !Array.isArray(m) && (!m.transparent || !!m.userData.was); // was: 지금 잠깐 비치게 해 둔 것
export const ready = (m) => { if (solid(m)) m.blending = NONE; return m; };
const ease = (t) => t * t * (3 - 2 * t);
const AHEAD = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }; // 같은 자리의 벽끼리 번갈아 비치지 않게 새것을 앞에 둔다
const opened = (way) => ({ transparent: true, blending: NORMAL, ...(way ? {} : AHEAD) });

export class Veil {
  constructor() { Object.assign(this, { kept: new Map(), gone: [], act: null, stale: false }); }

  // 재료 하나에 베낀 것이 둘: 올라오는 것과 걷히는 것
  thin(base, way) {
    if (base.userData.own) {
      const { transparent, blending, polygonOffset, polygonOffsetFactor, polygonOffsetUnits } = base;
      base.userData.was ||= { transparent, blending, polygonOffset, polygonOffsetFactor, polygonOffsetUnits, opacity: 1 };
      return Object.assign(base, opened(way));
    }
    let two = this.kept.get(base);
    if (!two) this.kept.set(base, two = []);
    if (!two[way]) {
      const m = two[way] = base.clone();
      Object.assign(m, { onBeforeCompile: base.onBeforeCompile, customProgramCacheKey: base.customProgramCacheKey, ...opened(way) });
    }
    return two[way];
  }

  // 다 갈아 끼운 겉면을 제 재료로 되돌린다
  back(mesh, base, shown) { mesh.material = base; mesh.visible = shown; if (base.userData?.was) { Object.assign(base, base.userData.was); delete base.userData.was; } }

  // 나눠 쓰는 재료의 비치는 것을 미리 베껴 둔다. 처음 갈아 끼울 때 화면이 멈칫하지 않게 막 뒤에서 한 번 그려 본다
  warm(base) { return solid(base) ? [this.thin(base, 0), this.thin(base, 1)] : []; }

  forget(base) { for (const m of this.kept.get(base) || []) m?.dispose(); this.kept.delete(base); } // 조각과 함께 버리는 재료

  // 치울 조각. 다 걷힌 뒤에 done을 부른다
  leave(meshes, done) { for (const m of meshes) m.userData.on = false; this.gone.push({ meshes: [...meshes], done }); this.stale = true; }

  // all: 서 있는 조각의 모든 겉면. userData.on은 보여야 하는지, userData.up은 지금 서 있는지. quick이면 곧바로 바꾼다
  tick(all, quick, now = performance.now()) {
    const { act } = this;
    if (act) {
      const t = quick ? 1e9 : now - act.at;
      if (t < COME) { for (const m of act.thin[0]) m.opacity = ease(Math.max(0, t) / COME); return; }
      if (!act.half) {
        act.half = true;
        for (const [mesh, base] of act.come) this.back(mesh, base, true);
        for (const [mesh, base] of act.go) if (solid(base)) act.thin[1].add(mesh.material = this.thin(base, 1)); else mesh.visible = false;
      }
      if (t < COME + GO) { for (const m of act.thin[1]) m.opacity = 1 - ease((t - COME) / GO); return; }
      for (const [mesh, base] of act.go) this.back(mesh, base, false);
      for (const { done } of act.gone) done();
      this.act = null;
    }
    if (!this.stale) return;
    this.stale = false;
    const come = [], go = [], gone = this.gone.splice(0), one = { come, go, gone, thin: [new Set(), new Set()], at: now };
    const look = (mesh) => { const { on = true, up = false } = mesh.userData; if (on !== up) { mesh.userData.up = on; (on ? come : go).push([mesh, mesh.material]); } };
    for (const mesh of all()) look(mesh);
    for (const { meshes } of gone) meshes.forEach(look);
    if (quick) {
      for (const [mesh] of come) mesh.visible = true;
      for (const [mesh] of go) mesh.visible = false;
      for (const { done } of gone) done();
      return;
    }
    if (!come.length && !go.length) { for (const { done } of gone) done(); return; }
    for (const [mesh, base] of come) if (solid(base)) { const m = mesh.material = this.thin(base, 0); m.opacity = 0; one.thin[0].add(m); mesh.visible = true; } else mesh.visible = false;
    if (!come.length) one.at -= COME;
    this.act = one;
  }

  dispose() { for (const { done } of [...(this.act?.gone || []), ...this.gone]) done(); for (const base of [...this.kept.keys()]) this.forget(base); this.gone = []; this.act = null; }
}
