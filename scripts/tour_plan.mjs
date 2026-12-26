// 옮겨 적은 평면도를 다듬고 검사해 평면도 책(web_mobile/assets/tour-plan-<이름>.js)으로 적는다.
//   node scripts/tour_plan.mjs <적은 파일.js> [이름]     이름을 빼면 검사만 한다(이름 자리에 ""를 두고 파일 이름을 더 적으면 거기에 적는다). 틀린 집은 책에 넣지 않는다
// 가장 쉬운 꼴은 모눈이다. 벽의 가운뎃줄을 모눈의 금으로 보고, 칸마다 방의 글자를 적는다(점은 배관, 바깥). 벽은 저절로 생겨 방이 겹치지 않는다.
//   { id: "84A", area: 84.97, sure: 2, x: [왼쪽부터 칸의 폭 m], y: [위부터 칸의 높이 m], map: ["AABB", "AALL"] (위에서 아래로, 거실 큰 창이 맨 아래),
//     소문자 k는 거실(L) 가운데 싱크대가 있는 자리다. 거실 큰 창이 오른쪽에 있으면 turn: 1, 위에 있으면 2, 왼쪽에 있으면 3을 적는다. 시계 방향으로 돌려 아래로 오게 한다.
//     치수가 없는 그림은 x, y 대신 금의 자리를 그림의 점으로 적는다: px: [140, 241, ...], py: [258, 297, ...], scale: 1m의 점 수
//     names: { A: ["bed", "침실 2"], L: ["living", "거실·주방"] },
//     ways: [["door", "A", "L", 자리 0~1, 폭], ["big", "L", "S"], ["win", "A", "N"], ["front", "E", "N"]] }   자리와 폭은 빼도 된다. 두 방이 여러 벽을 나누면 여섯째에 앞 방의 어느 쪽 벽인지(N S E W) 적는다. 바깥 창과 현관문은 방과 벽의 쪽(N 위, S 아래, E 오른쪽, W 왼쪽)
// 지도에서 단지가 여러 이름으로 나뉘어 있으면 name을 [이름, 이름]으로 적는다.
// 숫자로 적을 때도 적을 것은 방과 문과 창뿐이다. 문과 창은 어림잡아 적어도 가까운 벽에 맞춰 끼우고, 붙박이(fit)는 적지 않으면 tour-home.js가 채운다.
import { existsSync, writeFileSync } from "node:fs"; import { dirname, join, resolve } from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const USES = ["entry", "hall", "living", "kitchen", "bed", "master", "study", "dress", "bath", "balcony", "utility", "store", "ac", "shelter"], KINDS = ["door", "open", "slide", "front", "win", "big"];
const root = join(dirname(fileURLToPath(import.meta.url)), "../web_mobile/assets"), [file, name, to] = process.argv.slice(2), { PLANS } = await import(pathToFileURL(resolve(file)).href), r3 = (v) => Math.round(v * 1000) / 1000;
const inside = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [p, q] = r[j]; if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };
const ringOf = (r) => (Array.isArray(r[2]) ? r[2] : [[r[2], r[3]], [r[4], r[3]], [r[4], r[5]], [r[2], r[5]]]), areaOf = (r) => r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0) / 2;
const OUTER = 0.2, REACH = 0.7; // 바깥벽 두께, 문을 이만큼까지 옮겨 끼운다

const HALF = 0.075; // 안쪽 벽 두께의 절반
function grid(u, say) { // 모눈을 방의 고리로 바꾼다
  const sum = (list) => list.reduce((o, v) => [...o, o[o.length - 1] + v], [0]), X = sum(u.x), H = sum(u.y), top = H[H.length - 1], pad = OUTER - HALF, rooms = [];
  if (u.map.length !== u.y.length || u.map.some((r) => r.length !== u.x.length)) { say(`map은 ${u.x.length}칸 × ${u.y.length}줄이어야 한다 (지금 ${u.map.map((r) => r.length)})`); return null; }
  const kit = []; u.map.forEach((row, j) => [...row].forEach((c, i) => { if (c === "k") kit.push([X[i] + pad, top - H[j + 1] + pad, X[i + 1] + pad, top - H[j] + pad]); })); // 거실에 이어진 부엌 자리
  const cell = (i, j) => (u.map[j]?.[i] ?? ".").replace("k", "L"), letters = [...new Set(u.map.join("").replaceAll("k", "L"))].filter((c) => c !== ".");
  for (const c of letters) {
    if (!u.names[c]) { say(`names에 ${c}가 없다`); continue; }
    const next = new Map(), key = (x, y) => `${x},${y}`; let n = 0; // 칸의 바깥 변을 시계 반대 방향으로 잇는다 (y는 위로)
    for (let j = 0; j < u.y.length; j++) for (let i = 0; i < u.x.length; i++) if (cell(i, j) === c) { const [l, r, t, b] = [i, i + 1, j, j + 1], put = (p, q) => { (next.get(key(...p)) || next.set(key(...p), []).get(key(...p))).push(q); n++; }; if (cell(i, j + 1) !== c) put([l, b], [r, b]); if (cell(i + 1, j) !== c) put([r, b], [r, t]); if (cell(i, j - 1) !== c) put([r, t], [l, t]); if (cell(i - 1, j) !== c) put([l, t], [l, b]); }
    const first = next.keys().next().value.split(",").map(Number), ring = []; let p = first; do { ring.push(p); const o = next.get(key(...p)); p = o.shift(); n--; } while (key(...p) !== key(...first) && ring.length < 400);
    if (n) { say(`${u.names[c][1]}(${c})의 칸이 떨어져 있거나 가운데가 비어 있다`); continue; }
    const turns = ring.filter((q, i) => { const a = ring.at(i - 1), b = ring[(i + 1) % ring.length]; return !((a[0] === q[0] && b[0] === q[0]) || (a[1] === q[1] && b[1] === q[1])); }).map(([i, j]) => [X[i] + pad, top - H[j] + pad]);
    const inner = turns.map((q, i) => { const a = turns.at(i - 1), b = turns[(i + 1) % turns.length], u0 = [Math.sign(q[0] - a[0]), Math.sign(q[1] - a[1])], u1 = [Math.sign(b[0] - q[0]), Math.sign(b[1] - q[1])]; return [r3(q[0] - (u0[1] + u1[1]) * HALF), r3(q[1] + (u0[0] + u1[0]) * HALF)]; });
    rooms.push([...u.names[c], inner.length === 4 ? inner : inner, c]);
  }
  return { ...u, ...(kit.length ? { kit: [0, 1, 2, 3].map((k) => r3(Math[k < 2 ? "min" : "max"](...kit.map((b) => b[k])))) } : {}), size: [r3(X[X.length - 1] + pad * 2), r3(top + pad * 2)], rooms };
}
function tidy(u, say) {
  if (u.px) { const off = (list, k) => list.slice(1).map((v, i) => (v - list[i]) / k), [sx, sy = sx] = [u.scale].flat(); u = { ...u, x: off(u.px, sx), y: off(u.py, sy) }; } // 그림에서 읽은 금의 자리와 1m의 점 수
  for (let k = 0; k < +(u.turn || 0); k++) { const w = { N: "E", E: "S", S: "W", W: "N" }; u = { ...u, x: [...u.y].reverse(), y: u.x, map: u.x.map((_, i) => u.map.map((_, j) => u.map[u.map.length - 1 - j][i]).join("")), ways: u.ways.map(([k, a, b, at, wide, side]) => [k, a, ["win", "big", "front"].includes(k) ? w[b] : b, at, wide, w[side]]) }; } // 시계 방향으로 90도씩 돌린다
  if (u.map) { u = grid(u, say); if (!u) return { moved: 0, own: 0, unit: null }; }
  const rooms = u.rooms.map((r) => { let ring = ringOf(r).map((p) => p.map(r3)); if (areaOf(ring) < 0) ring = ring.slice().reverse(); return { use: r[0], label: r[1], ring, square: !Array.isArray(r[2]) || r[2].length === 4, key: r[3] }; }), at = (x, y) => rooms.findIndex((r) => inside(x, y, r.ring));
  for (const r of rooms) { if (!USES.includes(r.use)) say(`모르는 쓰임 ${r.use}`); if (r.ring.some(([x, y], i) => { const [a, b] = r.ring[(i + 1) % r.ring.length]; return Math.abs(x - a) > 0.001 && Math.abs(y - b) > 0.001; })) say(`${r.label}: 비스듬한 변이 있다`); }
  const names = new Map(); for (const r of rooms) names.set(r.label, (names.get(r.label) || 0) + 1); for (const [k, c] of names) if (c > 1) say(`방 이름이 겹친다: ${k}`);
  const over = new Set(); for (let x = 0.025; x < u.size[0]; x += 0.05) for (let y = 0.025; y < u.size[1]; y += 0.05) { const on = rooms.filter((r) => inside(x, y, r.ring)); if (on.length > 1) over.add(on.map((r) => r.label).join("+")); } for (const o of over) say(`방이 겹친다: ${o}`);
  // 벽의 토막: 방의 변. flat이면 세로로 선 벽, dir은 방에서 벽 쪽
  const edges = rooms.flatMap((r, i) => r.ring.map((p, k) => { const q = r.ring[(k + 1) % r.ring.length], flat = Math.abs(p[0] - q[0]) < 0.001; return { room: i, flat, at: flat ? p[0] : p[1], lo: Math.min(flat ? p[1] : p[0], flat ? q[1] : q[0]), hi: Math.max(flat ? p[1] : p[0], flat ? q[1] : q[0]), dir: flat ? Math.sign(q[1] - p[1]) : -Math.sign(q[0] - p[0]) }; }));
  const spots = []; // 끼울 수 있는 자리 [방, 방(-1이면 바깥), flat, 벽의 두 면, 길이의 두 끝]
  for (const e of edges) {
    for (const f of edges) if (e.flat === f.flat && e.dir > 0 && f.dir < 0 && f.room !== e.room && f.at - e.at > 0.02 && f.at - e.at < 0.62) { const lo = Math.max(e.lo, f.lo), hi = Math.min(e.hi, f.hi); if (hi - lo > 0.5) { const m = (e.at + f.at) / 2, c = (lo + hi) / 2; if (at(...(e.flat ? [m, c] : [c, m])) < 0) spots.push({ a: e.room, b: f.room, flat: e.flat, near: e.at, far: f.at, lo, hi }); } }
    // 바깥벽: 변에서 밖으로 나가 방을 만나지 않는 토막
    let from = null; const push = (to) => { if (from !== null && to - from > 0.4) spots.push({ a: e.room, b: -1, flat: e.flat, near: e.dir > 0 ? e.at : e.at - OUTER, far: e.dir > 0 ? e.at + OUTER : e.at, lo: from, hi: to }); from = null; };
    for (let t = e.lo + 0.025; t < e.hi; t += 0.05) { let free = true; for (const d of [0.12, 0.3, 0.55, 0.9, 1.3]) if (at(...(e.flat ? [e.at + e.dir * d, t] : [t, e.at + e.dir * d])) >= 0) free = false; if (free) from ??= t - 0.025; else push(t - 0.025); } push(e.hi);
  }
  const ways = [], links = rooms.map(() => []), sunny = new Set(); let front = null, moved = 0;
  u.ways.forEach((w, k) => {
    const [kind, x0, y0, x1, y1] = w, label = `${k + 1}번째 ${kind} [${[x0, y0, x1, y1]}]`; if (!KINDS.includes(kind)) return say(`모르는 문 ${kind}`);
    if (typeof x0 === "string") { // 글자로 적은 문: [무엇, 방, 방이나 벽의 쪽, 자리, 폭]
      const A = rooms.findIndex((r) => r.key === x0), B = rooms.findIndex((r) => r.key === y0), side = "NSEW".includes(y0) && ["win", "big", "front"].includes(kind) ? y0 : null; if (A < 0 || (!side && B < 0)) return say(`${kind} ${x0}-${y0}: 그런 방이 없다`);
      const s = spots.filter((o) => (side ? o.b < 0 && o.a === A && edgeSide(o, rooms[A].ring) === side : ((o.a === A && o.b === B) || (o.a === B && o.b === A)) && (!w[5] || w[5] === (o.flat ? (o.a === A ? "E" : "W") : o.a === A ? "N" : "S")))).sort((p, q) => q.hi - q.lo - (p.hi - p.lo))[0]; if (!s) return say(`${kind} ${x0}-${y0}: ${side ? `${rooms[A].label}의 ${side}쪽에 바깥벽이 없다` : `${rooms[A].label}과 ${rooms[B].label}이 벽을 나누지 않는다`}`);
      const room = s.hi - s.lo - 0.1, L = Math.min(room, y1 ?? { door: 0.9, slide: 2.4, open: room, big: room - 0.3, win: 1.8, front: 1 }[kind]), c = Math.max(s.lo + 0.05 + L / 2, Math.min(s.hi - 0.05 - L / 2, s.lo + (s.hi - s.lo) * ((s.flat ? [1, 1, 0, 0] : [0, 1, 1, 0])[+(u.turn || 0)] ? 1 - (x1 ?? 0.5) : x1 ?? 0.5))); // 자리는 왼쪽에서 오른쪽, 위에서 아래
      if (L < (kind === "win" ? 0.4 : 0.62)) return say(`${kind} ${x0}-${y0}: 벽이 좁다 (${L.toFixed(2)}m)`);
      ways.push([kind, ...(s.flat ? [s.near, c - L / 2, s.far, c + L / 2] : [c - L / 2, s.near, c + L / 2, s.far]).map(r3)]); if (kind === "front") front = A; else if (side) sunny.add(A); else { links[A].push(B); links[B].push(A); } return;
    }
    const out = kind === "win" || kind === "big" || kind === "front", flat = Math.abs(x1 - x0) < Math.abs(y1 - y0), wide = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, across = flat ? mx : my, along = flat ? my : mx;
    const best = spots.filter((s) => (s.b < 0) === out && s.flat === flat && (kind !== "front" || ["entry", "hall", "living"].includes(rooms[s.a].use))).map((s) => { const L = Math.min(wide, s.hi - s.lo - 0.06), c = Math.max(s.lo + 0.03 + L / 2, Math.min(s.hi - 0.03 - L / 2, along)), off = Math.abs((s.near + s.far) / 2 - across) * 1.3 + Math.abs(c - along) + (wide - L) * 0.6 + (kind === "front" && rooms[s.a].use !== "entry" ? 0.4 : 0); return { s, L, c, off }; }).sort((a, b) => a.off - b.off)[0];
    if (!best || best.off > REACH) return say(`${label}: 맞는 벽이 가까이에 없다${best ? ` (가장 가까운 곳은 ${rooms[best.s.a].label}${best.s.b >= 0 ? `과 ${rooms[best.s.b].label} 사이` : "의 바깥벽"}, ${best.off.toFixed(2)}m)` : ""}`);
    const { s, L, c } = best; if (best.off > 0.08) moved++; if (L < (out ? 0.4 : 0.6)) return say(`${label}: ${rooms[s.a].label}의 벽이 좁다 (${L.toFixed(2)}m)`);
    if (kind === "door" && L > 1.3) return say(`${label}: 문 폭 ${L.toFixed(2)}m`);
    ways.push([kind, ...(s.flat ? [s.near, c - L / 2, s.far, c + L / 2] : [c - L / 2, s.near, c + L / 2, s.far]).map(r3)]);
    if (kind === "front") front = s.a; else if (out) sunny.add(s.a); else { links[s.a].push(s.b); links[s.b].push(s.a); }
  });
  if (front === null) say("현관문(front)이 없다"); else { const seen = new Set([front]), todo = [front]; while (todo.length) for (const n of links[todo.pop()]) if (!seen.has(n)) { seen.add(n); todo.push(n); } rooms.forEach((r, i) => { if (!seen.has(i)) say(`${r.label}에 가는 문이 없다`); }); }
  rooms.forEach((r, i) => { if (["living", "bed", "master"].includes(r.use) && !sunny.has(i) && !links[i].some((n) => sunny.has(n))) say(`${r.label}에 창이 없다`); });
  const own = rooms.filter((r) => !["balcony", "ac", "shelter", "utility"].includes(r.use)).reduce((s, r) => s + areaOf(r.ring), 0); if (!(u.area > 10)) say("전용면적(area)이 없다"); else if (own < u.area * 0.76 || own > u.area * 1.46) say(`발코니를 뺀 방 넓이 ${own.toFixed(1)}㎡가 전용 ${u.area}㎡와 맞지 않는다`);
  if (![0, 1, 2].includes(u.sure)) say("sure는 0(어림), 1(실제 그림의 비율), 2(치수)");
  const xs = rooms.flatMap((r) => r.ring.map((p) => p[0])), ys = rooms.flatMap((r) => r.ring.map((p) => p[1])); if (Math.min(...xs) < 0 || Math.min(...ys) < 0 || Math.max(...xs) > u.size[0] + 0.01 || Math.max(...ys) > u.size[1] + 0.01) say(`방이 size ${u.size} 밖으로 나간다 (${[Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]})`);
  const fits = u.fit?.filter(([, a, b, c, d]) => new Set([[a + 0.03, b + 0.03], [c - 0.03, b + 0.03], [c - 0.03, d - 0.03], [a + 0.03, d - 0.03]].map(([x, y]) => at(x, y))).size === 1 && at((a + c) / 2, (b + d) / 2) >= 0);
  if (fits && fits.length < u.fit.length) say(`붙박이 ${u.fit.length - fits.length}개가 방 안에 들지 않는다. fit을 통째로 빼면 스스로 채운다`);
  return { moved, own, unit: { id: u.id, area: u.area, sure: u.sure, size: u.size, ...(u.lines ? { lines: u.lines } : {}), ...(u.kit ? { kit: u.kit } : {}), rooms: rooms.map((r) => (r.square ? [r.use, r.label, Math.min(...r.ring.map((p) => p[0])), Math.min(...r.ring.map((p) => p[1])), Math.max(...r.ring.map((p) => p[0])), Math.max(...r.ring.map((p) => p[1]))] : [r.use, r.label, r.ring])), ways, ...(u.fit ? { fit: fits } : {}) } };
}

const edgeSide = (s, ring) => { const on = ring.some((p, i) => { const q = ring[(i + 1) % ring.length], k = s.flat ? 0 : 1; return Math.abs(p[k] - s.near) < 0.002 && Math.abs(q[k] - s.near) < 0.002 && Math.min(p[1 - k], q[1 - k]) < s.lo + 0.03 && Math.max(p[1 - k], q[1 - k]) > s.hi - 0.03; }); return s.flat ? (on ? "E" : "W") : on ? "N" : "S"; };

let bad = 0, good = 0; const books = [];
for (const p of PLANS) { const units = []; for (const u of p.units) { const wrong = [], made = tidy(u, (t) => wrong.push(t)); console.log(`${wrong.length ? "✗" : "✓"} ${p.name} ${u.id} 전용 ${u.area}㎡ 확실함 ${u.sure}, 방 ${made.unit?.rooms.length ?? 0}개 ${made.own.toFixed(1)}㎡, 옮겨 끼운 문 ${made.moved}개`); wrong.forEach((t) => console.log(`    ${t}`)); if (wrong.length) bad++; else { good++; units.push(made.unit); } } if (units.length) books.push({ ...p, units }); }
console.log(`맞는 집 ${good}, 고칠 집 ${bad}`);
if ((name || to) && good) { const path = to || join(root, `tour-plan-${name}.js`), row = (v) => JSON.stringify(v).replace(/"(\w+)":/g, "$1: ").replace(/,/g, ", ").replace(/,  /g, ", "); writeFileSync(path, `// 평면도 책: ${[...new Set(books.flatMap((b) => b.name))].join(", ")}\n// scripts/tour_plan.mjs가 적었다\nexport const PLANS = [\n${books.map(({ units, ...p }) => `  { ${row(p).slice(1, -1)}, units: [\n${units.map(({ rooms, ways, fit, ...u }) => `    { ${row(u).slice(1, -1)},\n      rooms: [${rooms.map(row).join(", ")}],\n      ways: [${ways.map(row).join(", ")}]${fit ? `,\n      fit: [${fit.map(row).join(", ")}]` : ""} },`).join("\n")}\n  ] },`).join("\n")}\n];\n`); console.log(`${existsSync(path) ? "적음" : "못 적음"}: ${path}`); }
