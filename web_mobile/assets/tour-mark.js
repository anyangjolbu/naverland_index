// 3D 임장의 단지 문주와 스카이브릿지. 첫 인자는 kit = { solid, glass, boards }이고, at = { x, y, h, u, n }에서 u는 단지 안쪽, n은 오른쪽이다.
import {
  add, block, board, card, chamferRect, cross, led, lerp, metal, mix3, mul, offsetRing, pane, place, planeFrames, RAD, rect, ringBand, ringStrip, size, slab, stone, sub, sum, sweep, TAU, tube, unit, UP, wallBox, wood, xy,
} from "./tour-solid.js?v=20261227bangbae1";
import { paint } from "./tour-world.js?v=20261227bangbae1";

// 경비실과 차단기(공통 부속)
export function guardBooth(kit, walls, lights, F, a, b, w = 2.6, d = 2.2, h = 2.85, frameHex = "#34373B", roofHex = "#292C30", overhang = 0) {
  const p = kit.solid, g = kit.glass, frame = metal(frameHex), roof = paint(roofHex), base = stone("#4B4D50"), glass = pane("#4B6472"), warm = led("#FFE2B2", 1.25);
  block(p, F, a, b, 0, d, w, 0.22, base, 0.04, 1, 2);
  block(p, F, a, b, 0.22, d - 0.12, w - 0.12, 0.68, frame, 0.03, 1, 2);
  for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) block(p, F, a + sa * (d / 2 - 0.09), b + sb * (w / 2 - 0.09), 0.9, 0.11, 0.11, h - 1.18, frame, 0, 1, 0);
  for (const sa of [-1, 1]) card(g, rect(F.P(a + sa * (d / 2 - 0.08), b, 0.9 + (h - 1.18) / 2), F.N, UP, w - 0.28, h - 1.18), mul(F.U, sa), glass);
  for (const sb of [-1, 1]) card(g, rect(F.P(a, b + sb * (w / 2 - 0.08), 0.9 + (h - 1.18) / 2), F.U, UP, d - 0.28, h - 1.18), mul(F.N, sb), glass);
  block(p, F, a, b - overhang / 2, h - 0.28, d + 0.5, w + 0.5 + Math.abs(overhang), 0.28, roof, 0.05, 1, 3);
  card(p, rect(F.P(a, b - overhang / 2, h - 0.29), F.U, F.N, d * 0.65, w * 0.65 + Math.abs(overhang) * 0.7), [0, 0, -1], warm);
  wallBox(walls, F, a, b, d + 0.1, w + 0.1);
  lights.push([...F.P(a, b, h - 0.35), 0.55]);
}

export function barrierGate(kit, walls, F, a, b, dir, armLen = 3.6) {
  const p = kit.solid, body = metal("#383B40"), cap = metal("#282B2F"), red = paint("#C6382E", 0.35), white = paint("#E6E7E4");
  block(p, F, a, b, 0, 0.46, 0.38, 1.06, body, 0.03, 1, 2);
  block(p, F, a, b, 1.06, 0.5, 0.42, 0.06, cap, 0.03, 1, 3);
  card(p, rect(F.P(a - 0.235, b, 0.94), F.N, UP, 0.24, 0.055), mul(F.U, -1), led("#F09C38", 1.25));
  const pivot = F.P(a, b + dir * 0.16, 0.92), lift = 22 * RAD, tip = F.P(a, b + dir * (0.16 + Math.cos(lift) * armLen), 0.92 + Math.sin(lift) * armLen);
  const segs = 6;
  for (let k = 0; k < segs; k++) {
    tube(p, [mix3(pivot, tip, k / segs), mix3(pivot, tip, (k + 1) / segs)], 0.034, k % 2 ? red : white, 6, { ends: k === segs - 1 ? 2 : 0 });
  }
  wallBox(walls, F, a, b, 0.5, 0.42);
}

// ── 1. 아크로리버파크 문주 ──────────────────────────────────

export function acroGate(kit, at, { car = 13, name = "ACRO RIVER PARK" } = {}) {
  const p = kit.solid, F = place(at), { U, N } = F, walls = [], lights = [];
  const gran = stone("#5B5A57"), gran2 = stone("#6A6864"), seam = paint("#343638"), cap = metal("#3A3D3F");
  const louver = wood("#B5A18D"), louverHi = wood("#C4B09B"), ceilGlow = paint("#D6AE78", 1.12), warm = led("#FFE4B4", 1.44), down = led("#FFF2D4", 1.46);
  const half = car / 2, clearH = 4.75, topH = 6.05, deep = 4.1, walkL = 2.6, walkR = 2.5;

  const pierL2 = -half - walkL - 1.15, pierL1 = -half - 0.55;
  const monoB0 = half + walkR, monoW = 5.3, monoC = monoB0 + monoW / 2;
  const spanL = pierL2 - 0.55, spanR = monoB0 + monoW, spanW = spanR - spanL, spanC = (spanL + spanR) / 2;

  // 왼쪽 보행 포털 기둥 2개 + 오른쪽 거대 화강석 사인 벽체
  for (const [b, w] of [[pierL2, 1.1], [pierL1, 1.1], [monoC, monoW]]) {
    block(p, F, 0, b, 0, deep, w, clearH, b === monoC ? gran : gran2, 0.02, 1, 0);
    wallBox(walls, F, 0, b, deep, w);
    for (const z of [1.18, 2.36, 3.54]) {
      for (const s of [-1, 1]) card(p, rect(F.P(s * (deep / 2 + 0.006), b, z), N, UP, w - 0.04, 0.024), mul(U, s), seam);
    }
  }
  block(p, F, 0, monoC, clearH, deep, monoW, topH - clearH, gran, 0.02, 1, 2);
  for (const s of [-1, 1]) {
    card(p, rect(F.P(s * (deep / 2 + 0.006), monoC, 4.72), N, UP, monoW - 0.04, 0.026), mul(U, s), seam);
    for (const o of [-1.75, 0, 1.75]) card(p, rect(F.P(s * (deep / 2 + 0.006), monoC + o, topH / 2), N, UP, 0.022, topH - 0.1), mul(U, s), seam);
  }

  // 길 위로 길게 뻗은 날렵한 화강석 지붕 보(앞면 얇은 리브 아래로 나무빛 루버가 넉넉히 드러난다, 사진 04!)
  const beamW = monoB0 - spanL, beamC = (spanL + monoB0) / 2, fasciaBot = clearH + 0.34;
  block(p, F, 0, beamC, fasciaBot, deep, beamW, topH - fasciaBot, gran2, 0.02, 1, 3);
  for (const s of [-1, 1]) {
    block(p, F, s * (deep / 2 - 0.12), beamC, clearH + 0.18, 0.24, beamW, 0.18, gran, 0, 1, 3);
    card(p, rect(F.P(s * (deep / 2 + 0.006), beamC, clearH + 0.88), N, UP, beamW - 0.06, 0.024), mul(U, s), seam);
    for (let b = spanL + 2.4; b < monoB0 - 1.2; b += 2.6) {
      card(p, rect(F.P(s * (deep / 2 + 0.006), b, (fasciaBot + topH) / 2), N, UP, 0.02, topH - fasciaBot - 0.08), mul(U, s), seam);
    }
  }
  block(p, F, 0, spanC, topH, deep + 0.16, spanW + 0.16, 0.14, cap, 0.03, 1, 3);

  // 지붕 아래 따뜻한 나무빛 가로 루버 14줄 + 밤에 은은히 우러나는 간접 천장 조명(사진 04!)
  const recessD = deep - 0.52;
  card(p, rect(F.P(0, beamC, fasciaBot - 0.02), U, N, recessD, beamW - 0.08), [0, 0, -1], ceilGlow);
  const rows = 14;
  for (let i = 0; i < rows; i++) {
    const a = lerp(-recessD / 2 + 0.1, recessD / 2 - 0.1, i / (rows - 1));
    block(p, F, a, beamC, clearH + 0.02, 0.095, beamW - 0.14, 0.28, i % 2 ? louver : louverHi, 0, 1, 1);
    // 밤에 간접조명이 루버 아랫면을 따뜻하게 감싸는 반사광
    if (i % 2 === 0) card(p, rect(F.P(a, beamC, clearH + 0.015), U, N, 0.088, beamW - 0.18), [0, 0, -1], paint("#D6AE7A", 0.8));
  }
  for (const s of [-1, 1]) {
    card(p, rect(F.P(s * (recessD / 2 - 0.02), beamC, clearH + 0.26), U, N, 0.14, beamW - 0.2), [0, 0, -1], warm);
    card(p, rect(F.P(s * (deep / 2 - 0.25), beamC, clearH + 0.2), N, UP, beamW - 0.18, 0.085), mul(U, -s), warm);
    card(p, rect(F.P(s * (deep / 2 - 0.12), beamC, clearH + 0.172), U, N, 0.075, beamW - 0.2), [0, 0, -1], warm);
  }
  for (let k = 0; k < 5; k++) {
    const b = lerp(-half + 1.2, half + walkR - 0.8, k / 4);
    card(p, rect(F.P(0, b, clearH + 0.01), U, N, 0.28, 0.28), [0, 0, -1], down);
    lights.push([...F.P(0, b, clearH - 0.1), 0.82]);
  }
  lights.push([...F.P(0, -half - walkL / 2 - 0.6, clearH - 0.1), 0.62]);

  for (const s of [-1, 1]) kit.glow?.line(F.P(s * (deep / 2 + 0.03), spanL, clearH + 0.2), F.P(s * (deep / 2 + 0.03), monoB0, clearH + 0.2), "warm", { power: 0.8, size: 0.045, halo: 1.2 }); // 지붕 아랫변의 줄등
  kit.glow?.wash({ a: xy(F.P(-deep / 2, monoB0)), ux: N[0], uy: N[1], nx: -U[0], ny: -U[1] }, 0.1, monoW - 0.1, F.P(0, 0, 0.1)[2], F.P(0, 0, topH)[2], "warm", { power: 0.5, step: 1.3 }); // 이름을 새긴 돌벽을 아래에서 비춘 빛

  // 오른쪽 돌벽의 부드러운 3봉 아크로 구름 엠블럼(사진 04 우측 하단: 둥근 세 봉우리가 매끈히 이어진 실루엣)
  const faceA = -deep / 2 - 0.045, out = mul(U, -1);
  const lobes = [[-0.42, 0.19, 0.19], [0, 0.25, 0.25], [0.42, 0.19, 0.19]];
  const ring3 = [], bumps = 30, wE = 1.24;
  for (let i = 0; i <= bumps; i++) {
    const u0 = (i / bumps) * 2 - 1, bx = u0 * (wE / 2);
    let topZ = 0.04;
    for (const [cx, rx, rz] of lobes) {
      const q = (bx - cx) / rx;
      if (Math.abs(q) < 1) topZ = Math.max(topZ, 0.06 + Math.sqrt(1 - q * q) * rz);
    }
    ring3.push(F.P(faceA, monoC + bx, 4.18 + topZ));
  }
  for (let i = bumps; i >= 0; i--) {
    const u0 = (i / bumps) * 2 - 1, bx = u0 * (wE / 2);
    ring3.push(F.P(faceA, monoC + bx, 4.18 + (1 - Math.sqrt(Math.max(0, 1 - u0 * u0))) * 0.03));
  }
  slab(p, ring3, mul(out, 0.055), paint("#F1EEE8", 1.0), 3);

  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2 && parts[0].length <= 6) {
    board(kit, F.P(faceA - 0.03, monoC, 3.16), out, 0.98, parts[0], { paper: null, ink: "#F1EFEA", most: monoW - 0.5, glow: 1.15 });
    board(kit, F.P(faceA - 0.03, monoC, 2.66), out, 0.34, parts.slice(1).join(" "), { paper: null, ink: "#E8E6E0", most: monoW - 0.5, glow: 0.98 });
  } else {
    board(kit, F.P(faceA - 0.03, monoC, 3.05), out, 0.7, name, { paper: null, ink: "#F1EFEA", most: monoW - 0.5, glow: 1.15 });
  }
  block(p, F, -deep / 2 - 0.18, monoB0 + monoW - 0.38, 4.35, 0.34, 0.76, 0.96, metal("#2A2D30"), 0.02, 1, 3);
  board(kit, F.P(-deep / 2 - 0.36, monoB0 + monoW - 0.38, 4.66), out, 0.24, "100~114", { paper: "#2A2D30", ink: "#EAECE8", most: 0.68, glow: 0.78 });

  // 안쪽 경비실(짙은 무광 차콜 지붕 캐노피가 문주 안쪽으로 살짝 드리워 사진 04처럼 입체감을 준다)
  guardBooth(kit, walls, lights, F, 4.1, monoB0 + 1.5, 2.6, 2.4, 3.1, "#33363A", "#2C2E30", 1.6);
  barrierGate(kit, walls, F, 2.3, -half - 0.28, 1, half - 0.7);
  barrierGate(kit, walls, F, 2.3, half + 0.28, -1, half - 0.7);
  return { walls, lights, keep: [[-deep / 2 - 1.5, spanL - 1], [6.5, spanL - 1], [6.5, spanR + 1], [-deep / 2 - 1.5, spanR + 1]].map(([a, b]) => xy(F.P(a, b))) };
}

// ── 래미안 원베일리의 문주 ──────────────────────────────────

// 신반포로19길의 정문. 흰 띠가 물 위에서 솟아 S자로 굽어 들어가 단지 길 옆에 내려앉고, 거기서부터 세로살 벽이 길을 따라 낮아진다.
// at은 길 가장자리이고 띠는 길의 왼쪽(flip이면 오른쪽)에 놓인다. way는 길의 폭, wings는 띠 쪽과 건너편 벽의 길이
export function oneGate(kit, at, { flip = false, way = 7, wings = [14, 12], run = 2.2 } = {}) {
  const p = kit.solid, g = kit.glass, F = place(at), { U, N } = F, walls = [], lights = [], f = flip ? -1 : 1, P = (a, b, z = 0) => F.P(a, b * f, z);
  const white = metal("#ECEEEB"), under = paint("#E6D3B8", 0.4), warm = led("#FFE0A8", 1.45), granite = stone("#878B8E"), coping = stone("#A3A7A9"), water = pane("#7CA6B2"), string = paint("#DDE8EA", 0.5);

  // 띠가 지나는 길: 앞으로 run만큼 곧게 가다가 안으로 꺾고 다시 되꺾는다. way는 그 자리에서 나아가는 방위
  const plan = [], turn = 78 * RAD, R = 2.6;
  let a = 0, b = -run - 8.35, h = 0;
  const go = (long, bend, n) => { for (let i = 0; i < n; i++) { h += bend / n / 2; a += (Math.sin(h) * long) / n; b += (Math.cos(h) * long) / n; h += bend / n / 2; plan.push([a, b, h]); } };
  plan.push([a, b, h]);
  go(run, 0, 3); go(R * turn, turn, 9); go(1.2, 0, 2); go(R * turn, -turn, 9); go(0.3, 0, 1);
  const first = plan[0], last = plan[plan.length - 1], spots = [], high = (t) => lerp(5.35, 4.35, t * t * (3 - 2 * t)), leg = [2.0, 1.7];
  const spot = (x, y, z, h) => spots.push({ p: P(x, y, z), D: add(mul(U, Math.sin(h)), mul(N, Math.cos(h) * f)) });
  spot(0, first[1] - leg[0], 0.5, 0);
  for (let i = 0; i < 9; i++) { const c = (i / 9) * (Math.PI / 2); spot(0, first[1] - leg[0] * Math.cos(c), high(0) - leg[0] * (1 - Math.sin(c)), 0); }
  plan.forEach(([x, y, h], i) => spot(x, y, high(i / (plan.length - 1)), h));
  for (let i = 1; i <= 9; i++) { const c = (i / 9) * (Math.PI / 2); spot(last[0], last[1] + leg[1] * Math.sin(c), high(1) - leg[1] * (1 - Math.cos(c)), last[2]); }
  spot(last[0], last[1] + leg[1], 0, last[2]);
  const frames = spots.map(({ p: q, D }, i) => {
    const before = spots[Math.max(0, i - 1)].p, after = spots[Math.min(spots.length - 1, i + 1)].p, T = unit(sub(after, before)), Y = [-D[1], D[0], 0];
    return { p: q, T, Y, X: unit(cross(T, Y)) };
  });
  const thick = (t) => lerp(1.12, 0.84, t), deep = 2.8;
  sweep(p, frames, (k, t) => chamferRect(thick(t), deep, 0.14), white);
  sweep(p, frames, (k, t) => [[-thick(t) / 2 - 0.008, deep / 2 - 0.3], [-thick(t) / 2 - 0.008, 0.3 - deep / 2]], under, { caps: 0, open: true });
  for (const s of [-1, 1]) sweep(p, frames, (k, t) => [[-0.045, -0.05], [0.045, -0.05], [0.045, 0.05], [-0.045, 0.05]].map(([x, y]) => [x - thick(t) / 2 - 0.012, y + s * (deep / 2 - 0.2)]), warm);
  board(kit, P(-deep / 2 - 0.05, first[1] + 1.2, high(0) - 0.4), mul(U, -1), 0.8, "ONE BAILEY", { ink: "#4A5158", most: 5.4, glow: 1.35 });

  // 띠 아래의 수조. 천장에서 물줄기가 실처럼 떨어진다
  const from = first[1] - leg[0] - 0.75, to = -5.1, mid = (from + to) / 2, long = to - from;
  block(p, F, 0.15, mid * f, 0, 3.5, long, 0.5, granite, 1.1, 5, 2);
  block(p, F, 0.15, mid * f, 0.5, 3.6, long + 0.1, 0.07, coping, 1.12, 5, 3);
  const poolB = first[1] + run / 2 + 0.25, poolW = run + 1.7;
  card(g, rect(P(0.15, poolB, 0.6), U, N, 2.5, poolW, 0.8, 4), UP, water);
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const q = [0.15 + s * 0.95, poolB + (i / 12 - 0.5) * (poolW - 1)]; tube(p, [P(q[0], q[1], 0.6), P(q[0], q[1], high(0.1) - 0.55)], 0.007, string, 3, { ends: 0 }); }
  wallBox(walls, F, 0.15, mid * f, 3.5, long);
  const pillar = [1.0, to - 0.75];
  tube(p, [P(...pillar, 0.57), P(...pillar, 3.9), P(...pillar, 4.45)], [0.34, 0.34, 0.6], white, 16, { ends: 0 });
  wallBox(walls, F, last[0], (last[1] + leg[1]) * f, deep, 0.9);

  // 길 양옆의 세로살 벽. 안으로 갈수록 낮아진다
  const wing = (b, s0, s1, z0, z1) => {
    const n = Math.round((s1 - s0) / 0.46), top = (s) => lerp(z0, z1, (s - s0) / (s1 - s0));
    slab(p, [P(s0, b, top(s0) - 0.62), P(s1, b, top(s1) - 0.4), P(s1, b, top(s1)), P(s0, b, top(s0))], mul(N, 0.42 * f), white);
    slab(p, [P(s0, b, 0), P(s1, b, 0), P(s1, b, 0.16), P(s0, b, 0.16)], mul(N, 0.42 * f), coping);
    for (let i = 0; i <= n; i++) { const s = lerp(s0 + 0.1, s1 - 0.1, i / n); block(p, F, s, (b + 0.21) * f, 0.16, 0.09, 0.3, top(s) - 0.6, white, 0, 1, 0); }
    card(g, [P(s0, b + 0.32, 0.16), P(s1, b + 0.32, 0.16), P(s1, b + 0.32, top(s1) - 0.4), P(s0, b + 0.32, top(s0) - 0.6)], N, pane("#9DB4BC"));
    walls.push([xy(P(s0, b + 0.21)), xy(P(s1, b + 0.21))], [xy(P(s1, b + 0.21)), xy(P(s0, b + 0.21))]);
  };
  if (wings[0]) wing(-1.0, last[0] + deep / 2 - 0.05, last[0] + wings[0], 3.7, 1.3);
  if (wings[1]) wing(way + 0.6, last[0] + 2.5, last[0] + 2.5 + wings[1], 2.6, 1.2);
  lights.push([...P(0, first[1] + 1, 4.6), 0.8], [...P(last[0], last[1], 3.7), 0.7]);
  return { walls, lights, keep: [[-6, from - 0.8], [last[0] + deep / 2 + 0.6, from - 0.8], [last[0] + deep / 2 + 0.6, 0], [-1, way + 1], [-6, way + 1]].map(([a, b]) => xy(P(a, b))) };
}

// 신반포로 쪽 중앙로 어귀의 문. 흰 띠 하나가 물이 있는 보행문과 넓은 길을 이어서 넘는다
export function oneArch(kit, at, { car = 11 } = {}) {
  const p = kit.solid, g = kit.glass, F = place(at), { U, N } = F, walls = [], lights = [];
  const ribbon = metal("#ECEEEB"), innerFace = metal("#DFE1DE"), seam = paint("#989CA0"), plinth = stone("#4D5055");
  const warmLed = led("#FFE0A8", 1.45), innerWash = paint("#E8CCA0", 0.56), basinStone = stone("#5D6167"), basinTop = stone("#787C82");
  const waterTint = pane("#7CA6B2"), curtainTint = pane("#C2DCE6");
  const half = car / 2, deep = 3.6, thick = 1.06, out = mul(U, -1);

  const leftFoot = -half - 8.4, midPier = -half - 0.55, rightFoot = half + 3.1;
  const hLeft = 5.1, hMid = 4.72, hRight = 5.82;

  // 매끈하게 이어진 쌍아치 백색 리본 경로
  const pts = [];
  const push = (b, z) => pts.push(F.P(0, b, z));
  push(leftFoot, 0.22);
  push(leftFoot, 2.65);
  for (let i = 1; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    push(leftFoot + (1 - Math.cos(a)) * 2.25, 2.65 + Math.sin(a) * (hLeft - 2.65));
  }
  const leftTopEnd = leftFoot + 2.25, rightTopStart = rightFoot - 2.35;
  const topN = 24;
  for (let i = 1; i <= topN; i++) {
    const t = i / topN, b = lerp(leftTopEnd, rightTopStart, t);
    let z;
    if (b < midPier) {
      const s = Math.max(0, Math.min(1, (b - (leftTopEnd + 2.2)) / (midPier - (leftTopEnd + 2.2))));
      z = lerp(hLeft, hMid, 0.5 - 0.5 * Math.cos(s * Math.PI));
    } else {
      const s = Math.max(0, Math.min(1, (b - midPier) / 4.8));
      z = lerp(hMid, hRight, 0.5 - 0.5 * Math.cos(s * Math.PI));
    }
    push(b, z);
  }
  for (let i = 1; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    push(rightTopStart + Math.sin(a) * 2.35, 2.8 + Math.cos(a) * (hRight - 2.8));
  }
  push(rightFoot, 0.22);

  const frames = planeFrames(pts, U); // +X = 바깥(위), -X = 안쪽(아래)
  sweep(p, frames, chamferRect(thick, deep, 0.16), ribbon, { caps: 3 });

  // 안쪽 천장(-X) 법선이 아래/안쪽을 향하도록 감아 아치 전체에 고른 따뜻한 간접 반사광을 깐다
  sweep(p, frames, [[-thick / 2 - 0.008, deep / 2 - 0.28], [-thick / 2 - 0.008, -(deep / 2 - 0.28)]], innerWash, { caps: 0, open: true });

  // 안쪽 테두리(-X 쪽)를 바닥 끝부터 끝까지 끊김 없이 감싸는 따뜻한 선형 LED
  const ledX = -thick / 2 - 0.016;
  for (const s of [-1, 1]) {
    const rimPts = frames.map(({ p: q, X, Y }, i) => sum(q, mul(X, ledX), mul(Y, s * (deep / 2 - 0.2)), i === 0 || i === frames.length - 1 ? [0, 0, 0.06] : [0, 0, 0]));
    sweep(p, planeFrames(rimPts, U), [[-0.048, -0.058], [0.048, -0.058], [0.048, 0.058], [-0.048, 0.058]], warmLed, { caps: 3 });
  }
  for (let k = 3; k < frames.length - 3; k += 5) {
    const { p: q, X, Y, T } = frames[k];
    for (const s of [-1, 1]) card(p, rect(sum(q, mul(Y, s * (deep / 2 + 0.006))), X, T, thick - 0.32, 0.022), mul(Y, s), seam);
  }

  for (const [b, w] of [[leftFoot, 1.24], [rightFoot, 1.24]]) {
    block(p, F, 0, b, 0, deep + 0.28, w, 0.28, plinth, 0.12, 2, 2);
    wallBox(walls, F, 0, b, deep + 0.2, w);
  }
  // 단지 안쪽으로 부드럽게 뻗는 원베일리 특유의 곡선 백색 유도벽 + 상단 간접 LED
  for (const [b, sign] of [[leftFoot, 1], [rightFoot, -1]]) {
    block(p, F, deep / 2 + 2.1, b, 0, 4.2, 0.56, 1.18, ribbon, 0.08, 1, 2);
    card(p, rect(F.P(deep / 2 + 2.1, b + sign * 0.29, 1.04), U, UP, 4.0, 0.065), mul(N, sign), warmLed);
    wallBox(walls, F, deep / 2 + 2.1, b, 4.2, 0.58);
  }
  block(p, F, 0, midPier, 0, deep - 0.35, 0.96, 0.28, plinth, 0.26, 2, 2);
  block(p, F, 0, midPier, 0.28, deep - 0.52, 0.82, hMid - 0.78, innerFace, 0.3, 2, 0);
  for (const s of [-1, 1]) {
    card(p, rect(F.P(s * (deep / 2 - 0.25), midPier - 0.42, (hMid - 0.42) / 2), U, UP, 0.08, hMid - 0.85), mul(N, -1), warmLed);
    card(p, rect(F.P(s * (deep / 2 - 0.25), midPier + 0.42, (hMid - 0.42) / 2), U, UP, 0.08, hMid - 0.85), N, warmLed);
  }
  wallBox(walls, F, 0, midPier, deep - 0.3, 0.98);

  // 왼쪽 보행 아치 안의 화강석 수조 + 원형 백색 기둥 + 수막
  const poolC = leftFoot + 2.4, poolW = 3.25, poolD = 2.65, poolH = 0.52;
  block(p, F, 0, poolC, 0, poolD, poolW, poolH, basinStone, 0.94, 4, 2);
  block(p, F, 0, poolC, poolH, poolD + 0.18, poolW + 0.18, 0.1, basinTop, 0.98, 4, 3);
  card(g, rect(F.P(0, poolC, poolH + 0.04), U, N, poolD - 0.4, poolW - 0.4, 0.72, 3), UP, waterTint);
  wallBox(walls, F, 0, poolC, poolD + 0.14, poolW + 0.14);

  const colB = poolC + poolW / 2 - 0.46, dropTop = hLeft - thick / 2 + 0.01;
  tube(p, [F.P(0, colB, poolH), F.P(0, colB, dropTop)], [0.33, 0.31], ribbon, 14, { ends: 0 });
  tube(p, [F.P(0, colB, poolH), F.P(0, colB, poolH + 0.14)], 0.42, innerFace, 14, { ends: 2 });

  const slotB = poolC - 0.18, slotW = poolW - 0.78, slotD = poolD - 0.88;
  card(p, rect(F.P(0, slotB, dropTop - 0.008), U, N, slotD + 0.32, slotW + 0.32, 0.56, 4), [0, 0, -1], warmLed);
  card(p, rect(F.P(0, slotB, dropTop - 0.018), U, N, slotD, slotW, 0.44, 4), [0, 0, -1], paint("#2A353B"));
  const ring = rect(F.P(0, slotB, poolH + 0.05), U, N, slotD - 0.06, slotW - 0.06, 0.44, 4);
  ring.forEach((q0, i) => {
    const q1 = ring[(i + 1) % ring.length], q2 = add(q1, [0, 0, dropTop - poolH - 0.06]), q3 = add(q0, [0, 0, dropTop - poolH - 0.06]);
    card(g, [q0, q1, q2, q3], unit(cross(sub(q1, q0), UP)), curtainTint);
    for (const f of [0.33, 0.67]) {
      const m0 = mix3(q0, q1, f), m1 = add(m0, [0, 0, dropTop - poolH - 0.06]);
      tube(p, [m0, m1], 0.008, paint("#E2EFF2", 0.82), 3, { ends: 0 });
    }
  });

  board(kit, F.P(-deep / 2 - 0.05, leftFoot + 3.5, hLeft - 0.36), out, 0.72, "RAEMIAN", { paper: null, ink: "#4A5158", most: 5.8, glow: 1.3 });
  board(kit, F.P(-deep / 2 - 0.05, 1.0, hRight - 0.4), out, 0.86, "ONE BAILEY", { paper: null, ink: "#4A5158", most: 10.6, glow: 1.35 });

  lights.push(
    [...F.P(0, poolC, dropTop - 0.1), 0.84],
    [...F.P(0, midPier - 1.8, hLeft - 0.5), 0.72],
    [...F.P(0, -3.0, hRight - 0.5), 0.88],
    [...F.P(0, 3.0, hRight - 0.5), 0.88],
    [...F.P(0, half + 1.3, hRight - 0.7), 0.7],
  );
  const keep = [[-3.4, leftFoot - 1.2], [6.8, leftFoot - 1.2], [6.8, rightFoot + 1.2], [-3.4, rightFoot + 1.2]].map(([a, b]) => xy(F.P(a, b)));
  return { walls, lights, keep };
}

// ── 래미안 원베일리 스카이브릿지 ─────────────────────────

export function oneBridge(kit, { a, b, h, tall = 6.2, deep = 9, over = 8 }) {
  const p = kit.solid, g = kit.glass, lights = [];
  const dx = b[0] - a[0], dy = b[1] - a[1], span = Math.hypot(dx, dy) || 1;
  const u = [dx / span, dy / span], n = [-u[1], u[0]];
  const F = place({ x: a[0], y: a[1], h, u, n }), { U, N } = F;

  const champ = metal("#C4BEB9"), champHi = metal("#D6D1CC"), mullion = metal("#2A3037"), truss = metal("#4A3F38");
  const floorStone = stone("#B2B6B9"), ceilDark = metal("#3F352E"), glass = pane("#7892A8");
  const warmLed = led("#FFE0AC", 1.44), starLed = led("#FFEBBE", 1.46), loungeGlow = led("#FFD896", 1.28), seam = paint("#74706D");

  // 앞뒤(+N, -N) 두 면의 돌출 샴페인 은색 직사각형 액자 틀(건물 외벽 각도 오차에도 겹침부가 깔끔히 앞으로 돌출!)
  const frameT = 0.82, collarOut = 1.12, s0 = -over, s1 = span + over, totalL = s1 - s0, midS = (s0 + s1) / 2;
  const halfD = deep / 2, innerLow = frameT, innerHigh = tall - frameT, glassH = innerHigh - innerLow;

  for (const s of [-1, 1]) {
    const outB = s * (halfD + collarOut), inB = s * (halfD + 0.46), midB = (outB + inB) / 2, colD = collarOut - 0.36, facing = mul(N, s);
    block(p, F, midS, midB, 0, totalL, colD, frameT, champ, 0.03, 1, 3);
    block(p, F, midS, midB, innerHigh, totalL, colD, frameT, champHi, 0.03, 1, 3);
    for (const endS of [s0 + frameT / 2, s1 - frameT / 2]) block(p, F, endS, midB, innerLow, frameT, colD, glassH, champ, 0.02, 1, 0);

    // 액자 안쪽 테두리를 한 바퀴 선명하게 두르는 따뜻한 LED 선(사진 10)
    const ledB = s * (halfD + collarOut - 0.16);
    card(p, rect(F.P(midS, ledB, innerLow + 0.01), U, N, totalL - frameT * 2, 0.1), UP, warmLed);
    card(p, rect(F.P(midS, ledB, innerHigh - 0.01), U, N, totalL - frameT * 2, 0.1), [0, 0, -1], warmLed);
    card(p, rect(F.P(s0 + frameT + 0.01, ledB, tall / 2), N, UP, 0.1, glassH), U, warmLed);
    card(p, rect(F.P(s1 - frameT - 0.01, ledB, tall / 2), N, UP, 0.1, glassH), mul(U, -1), warmLed);
    card(p, rect(F.P(midS, outB + s * 0.008, innerLow - 0.04), U, UP, totalL - frameT * 1.9, 0.07), facing, warmLed);
    card(p, rect(F.P(midS, outB + s * 0.008, innerHigh + 0.04), U, UP, totalL - frameT * 1.9, 0.07), facing, warmLed);
    card(p, rect(F.P(s0 + frameT - 0.04, outB + s * 0.008, tall / 2), U, UP, 0.07, glassH + 0.14), facing, warmLed);
    card(p, rect(F.P(s1 - frameT + 0.04, outB + s * 0.008, tall / 2), U, UP, 0.07, glassH + 0.14), facing, warmLed);

    // 통유리 커튼월 + 양끝 over 날개의 밝은 반사 유리 뒷판(낮에 한 장의 유리 액자로 읽히고 밤에는 따뜻한 간접등이 번진다)
    card(g, rect(F.P(midS, inB, innerLow + glassH / 2), U, UP, totalL - frameT * 2, glassH), facing, glass);
    for (const [os0, os1] of [[s0 + frameT, 0.02], [span - 0.02, s1 - frameT]]) {
      if (os1 - os0 > 0.2) {
        card(p, rect(F.P((os0 + os1) / 2, inB - s * 0.02, innerLow + glassH / 2), U, UP, os1 - os0, glassH), facing, paint("#6A7C8E"));
        card(p, rect(F.P((os0 + os1) / 2, inB - s * 0.012, innerHigh - 0.35), U, UP, os1 - os0 - 0.2, 0.48), facing, led("#E8B968", 1.15));
      }
    }
    const bayN = Math.max(8, Math.min(26, Math.round((totalL - frameT * 2) / 1.9)));
    for (let i = 1; i < bayN; i++) {
      const ms = lerp(s0 + frameT, s1 - frameT, i / bayN);
      block(p, F, ms, inB + s * 0.03, innerLow, 0.075, 0.09, glassH, mullion, 0, 1, 0);
    }
    for (const f of [0.3, 0.68]) block(p, F, midS, inB + s * 0.03, innerLow + glassH * f, totalL - frameT * 2, 0.08, 0.065, mullion, 0, 1, 3);
    for (let ms = s0 + 3.2; ms < s1 - 2.5; ms += 4.0) {
      card(p, rect(F.P(ms, outB + s * 0.006, frameT / 2), U, UP, 0.022, frameT - 0.08), facing, seam);
      card(p, rect(F.P(ms, outB + s * 0.006, innerHigh + frameT / 2), U, UP, 0.022, frameT - 0.08), facing, seam);
    }
  }

  // 경간(0 ~ span) 지붕과 바닥 슬래브 + 실내 바닥·별빛 천장·라운지 의자 실루엣(사진 04·05·10!)
  block(p, F, span / 2, 0, innerHigh + 0.02, span + 0.4, deep + 0.92, frameT - 0.02, champ, 0, 1, 2);
  block(p, F, span / 2, 0, 0.04, span + 0.4, deep + 0.92, frameT - 0.04, floorStone, 0, 1, 2);
  // 천장은 낮엔 짙은 브론즈 거울천장, 밤엔 은은한 황금빛으로 우러난다
  card(p, rect(F.P(span / 2, 0, innerHigh - 0.02), U, N, span - 0.1, deep + 0.6), [0, 0, -1], paint("#6A5134", 0.85));
  for (const s of [-1, 1]) {
    card(p, rect(F.P(span / 2, s * (halfD - 0.95), innerHigh - 0.035), U, N, span - 0.5, 0.36), [0, 0, -1], loungeGlow);
    card(p, rect(F.P(span / 2, s * (halfD - 0.7), innerLow + 0.02), U, N, span - 0.7, 0.22), UP, led("#FFDC9E", 0.92));
  }
  const starCols = Math.max(6, Math.min(14, Math.round(span / 1.8)));
  for (let i = 0; i < starCols; i++) {
    for (let j = 0; j < 4; j++) {
      const sx = lerp(0.8, span - 0.8, (i + 0.5) / starCols), sy = lerp(-halfD + 0.8, halfD - 0.8, (j + 0.5) / 4);
      const off = ((i * 7 + j * 13) % 5 - 2) * 0.16;
      card(p, rect(F.P(sx + off, sy, innerHigh - 0.03), U, N, 0.12, 0.12), [0, 0, -1], starLed);
    }
  }
  const pierN = Math.max(2, Math.round(span / 7.0));
  for (let i = 1; i < pierN; i++) {
    const ps = (span * i) / pierN;
    block(p, F, ps, 0, innerLow, 0.52, 0.52, glassH, metal("#35343A"), 0.02, 1, 0);
    for (const s of [-1, 1]) card(p, rect(F.P(ps, s * 0.27, innerLow + glassH / 2), U, UP, 0.08, glassH - 0.16), mul(N, s), led("#F2C97E", 1.32));
    lights.push([...F.P(ps, 0, innerHigh - 0.4), 0.68]);
  }
  // 창가 라운지 암체어(좌석+등받이)와 작은 원탁 실루엣(사진 04·05의 라운지 가구 리듬!)
  const seatN = Math.max(3, Math.min(7, Math.round(span / 3.0)));
  for (let i = 0; i < seatN; i++) {
    const sx = lerp(1.6, span - 1.6, (i + 0.5) / seatN);
    for (const s of [-1, 1]) {
      const sb = s * (halfD - 1.55);
      block(p, F, sx, sb, innerLow + 0.08, 0.64, 0.58, 0.34, paint("#34383E"), 0.12, 1, 2);
      block(p, F, sx, sb - s * 0.2, innerLow + 0.42, 0.64, 0.18, 0.36, paint("#2D3036"), 0.06, 1, 2);
      if (i < seatN - 1 && i % 2 === 0) block(p, F, sx + 1.15, sb, innerLow + 0.44, 0.52, 0.52, 0.06, stone("#787A7E"), 0.24, 2, 3);
    }
  }

  const vCount = Math.max(1, Math.min(3, Math.round(span / 8.5)));
  for (const s of [-1, 1]) {
    const tb = s * (halfD - 0.12);
    for (let i = 0; i < vCount; i++) {
      const x0 = (span * i) / vCount, xm = (span * (i + 0.5)) / vCount, x1 = (span * (i + 1)) / vCount;
      const pTopL = F.P(x0 + 0.14, tb, innerHigh - 0.06), pBot = F.P(xm, tb, innerLow + 0.06), pTopR = F.P(x1 - 0.14, tb, innerHigh - 0.06);
      for (const [q0, q1] of [[pTopL, pBot], [pBot, pTopR]]) sweep(p, planeFrames([q0, q1], N), chamferRect(0.36, 0.26, 0.02), truss, { caps: 0 });
    }
  }

  // 밑면의 미디어파사드: 낮에는 짙은 판이고 밤에는 푸른빛과 보랏빛이 물결친다(사진 10!)
  const under = [[0, -halfD - 0.36], [span, -halfD - 0.36], [span, halfD + 0.36], [0, halfD + 0.36]];
  card(p, under.map(([s, d]) => F.P(s, d, 0.008)), [0, 0, -1], metal("#20262E"));
  if (kit.glow) {
    kit.glow.wave(under.map(([s, d]) => F.P(s, d, -0.05)), span, deep + 0.72, 1.1);
    // 액자 틀을 두른 줄등과, 밑면 가장자리의 줄등
    const look = { power: 0.75, size: 0.05, halo: 1.3 };
    for (const s of [-1, 1]) {
      const out = s * (halfD + collarOut + 0.05), a = s0 + frameT, b = s1 - frameT;
      kit.glow.path([[a, innerLow - 0.04], [b, innerLow - 0.04], [b, innerHigh + 0.04], [a, innerHigh + 0.04]].map(([x, z]) => F.P(x, out, z)), "warm", look, true);
      kit.glow.line(F.P(s0, out, 0), F.P(s1, out, 0), "cyan", { power: 0.5, size: 0.04, halo: 1.2 });
    }
  }
  lights.push([...F.P(span * 0.25, 0, -0.35), 0.78], [...F.P(span * 0.75, 0, -0.35), 0.78]);
  return { walls: [], lights };
}

// ── 래미안 원펜타스: 스카이브릿지, 1층 필로티, 모서리의 물결 살 ──

export function pentasBridge(kit, { pts, h, tall = 6, deep = 7 }) {
  const p = kit.solid, g = kit.glass, lights = [];
  const [p0, p1, p2] = pts;
  const bronze = metal("#75583D"), bronzeHi = metal("#937251"), bronzeDark = metal("#4F3E30");
  const trussTone = metal("#EDE0CC"), slate = metal("#273340"), mullion = metal("#191F26");
  const roofDeck = stone("#B6BBC2"), solar = pane("#1D2E44"), solarRim = metal("#9AA2AC"), glass = pane("#213D50");
  const darkBack = paint("#1B3340"), warmLed = led("#FFE0A0", 1.46), innerGlow = led("#FFD684", 1.42);

  const bandLow = 0.88, bandHigh = 0.92, glassH = tall - bandLow - bandHigh;

  // 가운데 꼭짓점(p1)의 검은 격자 유리 탑(폭 8, 다리 바닥보다 1층 아래부터 지붕 위 1층까지)
  const d1 = unit([p0[0] - p1[0], p0[1] - p1[1], 0]), d2 = unit([p2[0] - p1[0], p2[1] - p1[1], 0]);
  const bis = size(add(d1, d2)) > 0.1 ? unit(add(d1, d2)) : [-d1[1], d1[0], 0];
  const crossB = [-bis[1], bis[0], 0];
  const T = place({ x: p1[0], y: p1[1], h, u: [crossB[0], crossB[1]], n: [bis[0], bis[1]] });
  const towW = 8.0, towD = 8.0, towLow = -3.1, towHigh = tall + 3.1;

  block(p, T, 0, 0, towLow, towD - 0.35, towW - 0.35, towHigh - towLow - 0.3, slate, 0, 1, 3);
  for (const [dir, side, w, dist] of [[T.U, T.N, towW, towD / 2], [mul(T.U, -1), T.N, towW, towD / 2], [T.N, T.U, towD, towW / 2], [mul(T.N, -1), T.U, towD, towW / 2]]) {
    card(g, rect(sum(T.P(0, 0, (towLow + towHigh - 0.3) / 2), mul(dir, dist)), side, UP, w, towHigh - towLow - 0.3), dir, glass);
    for (let k = -2; k <= 2; k++) {
      slab(p, rect(sum(T.P(0, 0, towLow), mul(dir, dist + 0.02), mul(side, (w * k) / 4.2)), side, dir, 0.11, 0.12), [0, 0, towHigh - towLow - 0.3], mullion, 0);
    }
    for (let kz = 0; kz <= 4; kz++) {
      const z = lerp(towLow + 0.2, towHigh - 0.55, kz / 4);
      slab(p, rect(sum(T.P(0, 0, z), mul(dir, dist + 0.02)), side, dir, w + 0.06, 0.12), [0, 0, 0.12], mullion, 3);
    }
  }
  block(p, T, 0, 0, towHigh - 0.35, towD + 0.14, towW + 0.14, 0.36, roofDeck, 0.03, 1, 3);
  block(p, T, -0.3, 0.2, towHigh + 0.01, towD * 0.44, towW * 0.4, 0.85, slate, 0.02, 1, 2);

  // 두 경간(p0 → p1, p1 → p2): 중앙 유리 탑 안으로 맞물려 틈이 없다
  for (const [start, end] of [[p0, p1], [p1, p2]]) {
    const vx = end[0] - start[0], vy = end[1] - start[1], full = Math.hypot(vx, vy) || 1;
    const u = [vx / full, vy / full], n = [-u[1], u[0]];
    const F = place({ x: start[0], y: start[1], h, u, n }), { U, N } = F;
    const s0 = start === p1 ? towW * 0.36 : 0, s1 = end === p1 ? full - towW * 0.36 : full;
    const len = Math.max(2, s1 - s0), mid = (s0 + s1) / 2, halfD = deep / 2;

    block(p, F, mid, 0, 0, len, deep + 0.28, 0.42, bronzeDark, 0, 1, 3);
    block(p, F, mid, 0, 0.42, len, deep + 0.58, bandLow - 0.42, bronze, 0, 1, 3);
    block(p, F, mid, 0, tall - bandHigh, len, deep + 0.54, 0.44, bronze, 0, 1, 3);
    block(p, F, mid, 0, tall - bandHigh + 0.44, len, deep + 0.8, bandHigh - 0.44, bronzeHi, 0, 1, 3);
    card(p, rect(F.P(mid, 0, tall + 0.01), U, N, len, deep), UP, roofDeck);

    // 낮에는 어두운 유리·기둥으로 X트러스가 또렷하고, 밤에는 천장·바닥·기둥·간접등이 X트러스를 황금빛으로 감싼다(사진 03·07)
    card(p, rect(F.P(mid, 0, bandLow + 0.02), U, N, len, deep - 0.3), UP, paint("#584634", 1.44));
    card(p, rect(F.P(mid, 0, tall - bandHigh - 0.02), U, N, len - 0.15, deep - 0.35), [0, 0, -1], innerGlow);
    const xCount = Math.max(2, Math.round(len / 5.4));
    for (let i = 1; i < xCount; i++) {
      const cx = lerp(s0 + 0.15, s1 - 0.15, i / xCount);
      block(p, F, cx, 0, bandLow, 0.52, 0.52, glassH, metal("#24303B"), 0.02, 1, 0);
      for (const s of [-1, 1]) card(p, rect(F.P(cx, s * 0.27, bandLow + glassH / 2), U, UP, 0.34, glassH - 0.16), mul(N, s), led("#FFDF8E", 1.48));
    }
    for (const s of [-1, 1]) {
      card(p, rect(F.P(mid, s * (halfD - 0.65), tall - bandHigh - 0.04), U, N, len - 0.3, 0.62), [0, 0, -1], led("#FFE8A8", 1.48));
      card(p, rect(F.P(mid, s * (halfD - 0.55), bandLow + 0.04), U, N, len - 0.3, 0.52), UP, led("#FFD884", 1.46));
      // 안쪽 중앙: 하부 낮은 난간은 어둡게, 상부 깊은 코브는 밤에 은은한 황금빛으로 발광
      card(p, rect(F.P(mid, s * 0.16, bandLow + glassH * 0.66), U, UP, len - 0.3, glassH * 0.52), mul(N, s), paint("#4A361E", 1.48));
      card(p, rect(F.P(mid, s * 0.16, bandLow + glassH * 0.2), U, UP, len - 0.3, glassH * 0.32), mul(N, s), darkBack);
    }
    for (const s of [-1, 1]) {
      const gb = s * halfD, facing = mul(N, s);
      card(g, rect(F.P(mid, gb, bandLow + glassH / 2), U, UP, len, glassH), facing, glass);
      card(p, rect(F.P(mid, s * (halfD + 0.3), bandLow - 0.05), U, UP, len, 0.11), facing, warmLed);
      card(p, rect(F.P(mid, s * (halfD + 0.28), tall - bandHigh + 0.06), U, UP, len, 0.11), facing, warmLed);
      for (const [d, z] of [[0.36, bandLow - 0.05], [0.34, tall - bandHigh + 0.06]]) kit.glow?.line(F.P(s0, s * (halfD + d), z), F.P(s1, s * (halfD + d), z), "gold", { power: 0.8, size: 0.055, halo: 1.5 });

      const tb = s * (halfD - 0.12);
      for (let i = 0; i <= xCount; i++) {
        const sx = lerp(s0 + 0.15, s1 - 0.15, i / xCount);
        block(p, F, sx, tb, bandLow, 0.28, 0.26, glassH, trussTone, 0, 1, 0);
        if (i < xCount) {
          const sx2 = lerp(s0 + 0.15, s1 - 0.15, (i + 1) / xCount);
          const a0 = F.P(sx, tb, bandLow + 0.05), a1 = F.P(sx2, tb, tall - bandHigh - 0.05);
          const b0 = F.P(sx, tb, tall - bandHigh - 0.05), b1 = F.P(sx2, tb, bandLow + 0.05);
          sweep(p, planeFrames([a0, a1], N), chamferRect(0.32, 0.22, 0.02), trussTone, { caps: 0 });
          sweep(p, planeFrames([b0, b1], N), chamferRect(0.32, 0.22, 0.02), trussTone, { caps: 0 });
          block(p, F, (sx + sx2) / 2, gb + s * 0.02, bandLow, 0.07, 0.08, glassH, mullion, 0, 1, 0);
        }
      }
    }

    const pvCols = Math.max(4, Math.min(12, Math.round(len / 2.2)));
    for (const row of [-1, 1]) {
      const rb = row * (deep * 0.24), tilt = 14 * RAD;
      const tiltN = add(mul(UP, Math.cos(tilt)), mul(N, -row * Math.sin(tilt)));
      const tiltS = add(mul(N, Math.cos(tilt)), mul(UP, row * Math.sin(tilt)));
      for (let i = 0; i < pvCols; i++) {
        const px = lerp(s0 + 0.6, s1 - 0.6, (i + 0.5) / pvCols), pw = (len - 1.2) / pvCols - 0.1;
        const c = F.P(px, rb, tall + 0.24);
        slab(p, rect(c, U, tiltS, pw, deep * 0.38), mul(tiltN, 0.045), solarRim, 3);
        card(p, rect(add(c, mul(tiltN, 0.048)), U, tiltS, pw - 0.08, deep * 0.38 - 0.08), tiltN, solar);
      }
    }
    lights.push([...F.P(mid, 0, -0.35), 0.8], [...F.P(mid, 0, bandLow + 1.5), 0.78]);
  }
  return { walls: [], lights };
}

export function pentasFoot(kit, { ring, h, tall = 6.5 }) {
  const p = kit.solid, g = kit.glass, walls = [], lights = [];
  const gran = stone("#4B494F"), granDark = stone("#3B3A40"), lobbyWall = stone("#96938C");
  const bronze = metal("#664C36"), bronzeHi = metal("#806449"), bronzeDark = metal("#433528");
  const darkMetal = metal("#2F3238"), seam = paint("#4C3322"), glass = pane("#5A798C");
  const warmLed = led("#FFE0AC", 1.35), down = led("#FFF0CE", 1.32), lobbyGlow = led("#FFE6BC", 1.25);

  const n = ring.length, eaveBot = h + tall - 1.24, eaveMid = h + tall - 0.66, eaveTop = h + tall;
  const inner = offsetRing(ring, -1.65);
  const eave0 = offsetRing(ring, 0.16), eave1 = offsetRing(ring, 0.44), eave2 = offsetRing(ring, 0.72), doors = [];

  // 1) 안쪽 후퇴 로비 벽과 어두운 필로티 천장 소핏
  for (let i = 0; i < n; i++) {
    const a = inner[i], b = inner[(i + 1) % n];
    p.wall(a, b, h, h + 1.05, granDark);
    p.wall(a, b, h + 1.05, eaveBot + 0.04, lobbyWall);
    walls.push([a, b]);
  }
  ringStrip(p, inner, eave0, eaveBot + 0.02, paint("#282A2F"), true);

  // 2) 위로 두른 두꺼운 3단 계단식 구릿빛 처마(사진 06)
  ringBand(p, eave0, eaveBot, eaveMid, bronzeDark);
  ringStrip(p, eave0, eave1, eaveMid, bronzeDark, true);
  ringBand(p, eave1, eaveMid, eaveTop - 0.36, bronze);
  ringStrip(p, eave1, eave2, eaveTop - 0.36, bronze, true);
  ringBand(p, eave2, eaveTop - 0.36, eaveTop, bronzeHi);
  ringStrip(p, inner, eave2, eaveTop, bronzeDark, false);

  const edgeLens = ring.map((a, i) => ({ i, len: Math.hypot(ring[(i + 1) % n][0] - a[0], ring[(i + 1) % n][1] - a[1]) }));
  const doorEdges = new Set(edgeLens.slice().sort((x, y) => y.len - x.len).slice(0, 2).filter((e) => e.len > 11).map((e) => e.i));

  // 3) 각 변마다 볼록 모서리 구릿빛 기둥 + 뒤쪽 화강석 기둥 + 단차 6면 U/V 곡선 구릿빛 틀 + 로비 유리문(1m당 42삼각형 안쪽!)
  const uProf = [[-0.24, -0.24], [0.24, -0.24], [0.24, 0.28], [0.06, 0.28], [-0.14, 0.16], [-0.24, 0.26]];
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], len = edgeLens[i].len;
    if (len < 1.8) continue;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, nx = uy, ny = -ux;
    const F = place({ x: a[0], y: a[1], h, u: [ux, uy], n: [nx, ny] }), { U, N } = F;

    const prev = ring[(i - 1 + n) % n], px = a[0] - prev[0], py = a[1] - prev[1];
    const isConvex = px * uy - py * ux > 0.08;
    if (isConvex && len > 3.5) {
      block(p, F, 0.3, -0.22, 0, 1.06, 1.06, tall - 1.2, bronzeHi, 0.16, 1, 0);
      for (const z of [1.3, 2.6, 3.9]) block(p, F, 0.3, -0.22, z, 1.08, 1.08, 0.028, seam, 0.16, 1, 0);
      wallBox(walls, F, 0.3, -0.22, 1.08, 1.08);
    }

    card(p, rect(F.P(len / 2, 0.28, tall - 1.25), U, N, len - 0.5, 0.075), [0, 0, -1], warmLed);

    const bays = Math.max(1, Math.round(len / 6.8)), hasDoor = doorEdges.has(i), doorBay = Math.floor(bays / 2);
    for (let k = 0; k < bays; k++) {
      const marginL = k === 0 ? (isConvex ? 0.92 : 0.45) : 0.18;
      const marginR = k === bays - 1 ? 0.92 : 0.18;
      const s0 = (len * k) / bays + marginL, s1 = (len * (k + 1)) / bays - marginR;
      const bw = s1 - s0, bm = (s0 + s1) / 2;
      if (bw < 2.2) continue;

      if (!hasDoor || k !== doorBay) {
        for (const sb of [s0 + 0.62, s1 - 0.62]) {
          block(p, F, sb, -0.78, 0, 0.94, 0.88, tall - 1.22, gran, 0.02, 1, 0);
          // 짙은 화강석 기둥 3면 가로 석재 줄눈(사진 06 디테일!)
          for (const gz of [1.3, 2.6, 3.9]) {
            card(p, rect(F.P(sb, -0.334, gz), U, UP, 0.92, 0.022), N, seam);
            for (const sd of [-1, 1]) card(p, rect(F.P(sb + sd * 0.474, -0.78, gz), N, UP, 0.86, 0.022), mul(U, sd), seam);
          }
          wallBox(walls, F, sb, -0.78, 0.96, 0.9);
        }
      }

      card(p, rect(F.P(bm, -0.68, tall - 1.24), U, N, 0.24, 0.24), [0, 0, -1], down);

      const topH = tall - 1.2, botH = 0.3, lean = Math.min(1.05, bw * 0.21), rad = Math.min(0.74, bw * 0.17);
      if (hasDoor && k === doorBay) {
        for (const side of [-1, 1]) {
          const sx0 = side < 0 ? s0 : s1, sx1 = side < 0 ? s0 + lean * 0.55 : s1 - lean * 0.55;
          sweep(p, planeFrames([F.P(sx0, 0.08, topH), F.P(sx1, 0.08, 0)], N), [[-0.23, -0.25], [0.23, -0.25], [0.23, 0.25], [-0.23, 0.25]], bronze, { caps: 0 });
        }
        const dw = Math.min(3.4, bw - 0.8), dh = 3.05, da = -1.6;
        doors.push({ at: F.P(bm, da + 0.2, 0).slice(0, 2), n: [nx, ny], h: h + 0.03, wide: dw, tall: dh, porch: -da - 0.2 });
        block(p, F, bm, da, dh, dw + 0.38, 0.24, 0.26, darkMetal, 0, 1, 3);
        for (const ds of [-1, 1]) block(p, F, bm + ds * (dw / 2 + 0.09), da, 0, 0.18, 0.24, dh, darkMetal, 0, 1, 0);
        block(p, F, bm, da, 0, 0.07, 0.14, dh, darkMetal, 0, 1, 0);
        card(g, rect(F.P(bm, da + 0.03, dh / 2), U, UP, dw, dh), N, glass);
        card(p, rect(F.P(bm, da - 0.12, dh / 2), U, UP, dw - 0.2, dh - 0.2), N, lobbyGlow);
        for (const ds of [-0.14, 0.14]) block(p, F, bm + ds, da + 0.12, 0.92, 0.03, 0.05, 0.74, bronzeHi, 0, 1, 3);
      } else {
        // 인접 U틀과 겹침 없이 처마에 깔끔히 이어지는 매끈한 U/V 곡선 경로 + 계단식 단일 6면 구릿빛 리본(사진 06!)
        const uPts = [F.P(s0, 0.08, topH + 0.03), F.P(s0 + lean * 0.25, 0.08, topH - 0.65)];
        for (let j = 0; j <= 5; j++) {
          const t = j / 5, it = 1 - t;
          uPts.push(F.P(it * it * (s0 + lean * 0.76) + 2 * it * t * (s0 + lean) + t * t * (s0 + lean + rad), 0.08, it * it * (botH + rad) + 2 * it * t * botH + t * t * botH));
        }
        for (let j = 0; j <= 5; j++) {
          const t = j / 5, it = 1 - t;
          uPts.push(F.P(it * it * (s1 - lean - rad) + 2 * it * t * (s1 - lean) + t * t * (s1 - lean * 0.76), 0.08, it * it * botH + 2 * it * t * botH + t * t * (botH + rad)));
        }
        uPts.push(F.P(s1 - lean * 0.25, 0.08, topH - 0.65), F.P(s1, 0.08, topH + 0.03));
        sweep(p, planeFrames(uPts, N), uProf, bronze, { caps: 0 });
      }
      if (k % 2 === 0) lights.push([...F.P(bm, -0.6, tall - 1.32), 0.65]);
    }
  }
  return { walls, lights, doors };
}

export function pentasWave(kit, { a, b, h0, h1, step = 3.05 }) {
  const p = kit.solid, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const u = [dx / len, dy / len], n = [u[1], -u[0]];
  const F = place({ x: a[0], y: a[1], h: h0, u, n }), { U, N } = F;
  const tall = Math.max(0, h1 - h0), area = len * tall;
  const bronze = metal("#75583D"), bronzeHi = metal("#937251"), warmLed = led("#FFE0A8", 1.46);

  if (area < 4) return { walls: [], lights: [] };
  const floors = Math.max(1, Math.round(tall / step));
  const waveW = Math.min(len * 0.46, 5.6);
  const curveN = len >= 8 ? 8 : 6;
  // 열린 3면 ㄷ자 단면(높이 0.36m, 돌출 0.45m)
  const ribProf = [[-0.18, 0.0], [-0.18, 0.45], [0.18, 0.45], [0.18, 0.0]];

  // 오른쪽 물결 구역의 연속 세로 궤적 3줄(가로 띠가 정확히 이 궤적에 접하며 합류해 가까이에서도 겹침이 없다)
  const tracks = [
    { off: 0.42, amp: 0.32, ledOn: true },
    { off: 1.55, amp: 0.58, ledOn: true },
    { off: 2.75, amp: 0.72, ledOn: false },
  ].filter((t) => t.off < waveW * 0.85);
  const trackS = (tr, z) => {
    const t = Math.max(0, Math.min(1, z / Math.max(1, tall)));
    return len - tr.off - Math.max(0, Math.sin(t * Math.PI * 2.6 + tr.off * 0.9) * tr.amp);
  };

  const vSteps = Math.max(12, Math.min(24, Math.round(tall / 3.8)));
  for (let ti = 0; ti < tracks.length; ti++) {
    const tr = tracks[ti], vPts = [];
    for (let i = 0; i <= vSteps; i++) {
      const z = (tall * i) / vSteps;
      vPts.push(F.P(trackS(tr, z), 0.01, z));
    }
    sweep(p, planeFrames(vPts, N), [[-0.17, 0], [-0.17, 0.46], [0.17, 0.46], [0.17, 0]], ti % 2 ? bronze : bronzeHi, { caps: 0, open: true });
    if (tr.ledOn) {
      const lPts = vPts.map((q) => add(q, mul(N, 0.47)));
      sweep(p, planeFrames(lPts, N), [[-0.045, 0], [-0.045, 0.04], [0.045, 0.04]], warmLed, { caps: 0, open: true });
      kit.glow?.path(lPts.map((q) => add(q, mul(N, 0.05))), "gold", { power: 0.9, size: 0.06, halo: 1.5 });
    }
  }

  // 층마다의 구릿빛 가로 띠가 해당 세로 궤적에 매끄럽게 90도 꺾여 합류한다
  for (let f = 0; f < floors; f++) {
    const z = f * step + 0.04;
    if (z > tall - 0.5) break;
    const tr = tracks[f % tracks.length];
    const bendH = Math.min(tall - z - 0.05, step * 1.45);
    if (bendH < 0.7) continue;
    const mergeS = trackS(tr, z + bendH);
    const bendR = Math.min(2.8, Math.max(1.2, bendH * 0.62));
    const turnS = Math.max(0.35, mergeS - bendR);
    const rPts = [F.P(0.0, 0.01, z)];
    for (let j = 0; j <= curveN; j++) {
      const t = j / curveN, it = 1 - t;
      rPts.push(F.P(it * it * turnS + 2 * it * t * mergeS + t * t * mergeS, 0.01, it * it * z + 2 * it * t * z + t * t * (z + bendH)));
    }
    sweep(p, planeFrames(rPts, N), ribProf, (f % tracks.length) % 2 ? bronze : bronzeHi, { caps: 0, open: true });
    kit.glow?.path(rPts.filter((_, i) => i % 2 === 0 || i === rPts.length - 1).map((q) => add(q, mul(N, 0.47))), "gold", { power: 0.2, size: 0.028, halo: 0.6 }); // 구릿빛 살을 따라 흐르는 금빛
  }
  // 맨 위를 깔끔하게 감싸는 구릿빛 수평 마감 띠
  block(p, F, len / 2, 0.24, tall - 0.14, len + 0.04, 0.48, 0.38, bronzeHi, 0, 1, 3);
  return { walls: [], lights: [] };
}
