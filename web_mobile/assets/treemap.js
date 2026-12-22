// 히트맵의 칸을 나누고 그 안에 이름을 앉힌다. 칸의 넓이가 규모이고, 위에서부터 한 줄씩 채워 같은 줄은 높이가 같다.
// 한 줄에 몇 칸을 둘지는 이름이 가장 잘 읽히는 쪽으로 고른다. 값과는 무관해서, 무엇을 색으로 보든 단지의 자리가 같다.

import { textWidth } from "./subway.js?v=20261222c";

const total = (values) => values.reduce((a, b) => a + b, 0);

// ---- 이름 ----
const LINE = 1.2, VALUE = 1.16, PRICE = 0.9, MIDDLE = 0.92; // 줄 높이, 이름에 대한 값과 호가의 크기, 구 이름에 대한 값의 크기
// 이름을 여러 줄로 쓸 때 나눠도 되는 곳: 이 말들의 앞뒤, "파크" 뒤, 괄호 앞, 동네 이름의 앞뒤
const WORDS = /래미안|힐스테이트|디에이치|아크로|[e이]-?편한세상|롯데캐슬|아이파크|IPARK|푸르지오|그랑자이|자이|더샵|두산위브|스위첸|아너스빌|꿈에그린|와이시티|팰리스|퍼스트|센트럴파크|센트럴|^..역|서울숲|고덕|위례|광교|평촌|인덕원|강변|\d+단지|\d+차|\s/g;
const ENDS = /파크(?!데일)|스퀘어|,/g;

/** 글자 크기가 1px 일 때의 너비 */
const widthAt1 = (text, weight) => textWidth(text, `${weight} 10px`) / 10;
const valueAt1 = (weight) => widthAt1("▼8.8%", weight); // 10% 부터는 소수점을 쓰지 않아 이보다 넓지 않다

/** 이름을 뜻이 끊기지 않는 곳에서 나눠 count 줄로 쓴다. 가장 긴 줄이 짧은 것을 고르고, 나눌 곳이 없으면 null */
function wrap(name, count, { dong, district }) {
  const cuts = new Set();
  for (const m of name.matchAll(WORDS)) cuts.add(m.index).add(m.index + m[0].length);
  for (const m of name.matchAll(ENDS)) cuts.add(m.index + m[0].length);
  for (const place of `${district} ${dong}`.split(" ")) {
    const word = place.replace(/[시구]$|동\d*가?$/, ""), at = name.indexOf(word);
    if (word.length > 1 && at >= 0) cuts.add(at).add(at + word.length);
  }
  const bracket = name.indexOf("(");
  cuts.add(bracket).delete(bracket + 1);
  let best = null;
  const cutFrom = (from, lines) => {
    if (lines.length === count - 1) {
      const all = [...lines, name.slice(from)].map((t) => t.trim());
      const longest = Math.max(...all.map((t) => t.length));
      if (all.every((t) => t.length > 1) && (!best || longest < best.longest)) best = { all, longest };
    } else for (const cut of cuts) if (cut > from && cut < name.length) cutFrom(cut, [...lines, name.slice(from, cut)]);
  };
  cutFrom(0, []);
  return best?.all;
}

/** 이름을 쓰는 방법들. 앞의 것일수록 좋다: 온전한 이름을 한 줄, 두 줄, 세 줄로, 그다음에 짧은 이름 */
export function waysToWrite(l, nick) {
  const ways = [[l.name], wrap(l.name, 2, l), wrap(l.name, 3, l)];
  if (nick !== l.name) ways.push([nick], wrap(nick, 2, l));
  return ways.map((lines, i) => lines && { lines, width: Math.max(...lines.map((t) => widthAt1(t, 700))), worse: i * 0.6 }).filter(Boolean);
}

/** 칸에 맞는 이름과 글자 크기. extra 는 이름과 값 말고 더 쓸 줄이고, cost 는 보기 좋은 크기와 모양에서 벗어난 정도다. */
function fitLabel(ways, { w, h }, extra) {
  const want = Math.min(19, Math.max(11, Math.sqrt(w * h) / 6));
  const value = valueAt1(800) * VALUE;
  let best = null;
  for (const { lines, width, worse } of ways) {
    const size = Math.min(want, (w - 6) / Math.max(width, value), (h - 3) / (LINE * (lines.length + VALUE + extra)));
    const cost = (want - size) ** 2 + worse + 10 * Math.max(0, 10 - size) ** 2;
    if (!best || cost < best.cost) best = { lines, size, cost };
  }
  return { ...best, cost: best.cost + 0.4 * Math.log(w / h / 1.6) ** 2 };
}

// ---- 칸 ----
const MIN_TILE = 2400; // 이름과 값이 읽히는 가장 작은 칸(px²)
const MUST = 3; // 구마다 이만큼은 꼭 보인다
const MAX_IN_ROW = 10;
const GROUP_GAP = 8, TILE_GAP = 2;
export const HEAD = 20; // 구 이름 줄의 높이
const HEAD_SIZE = 13; // 구 이름의 글자 크기. 자리가 좁으면 줄인다
const FRAME = 5000; // 구 하나의 이름 줄과 틈이 차지하는 넓이의 어림값(px²)
const ROW_COST = 5; // 구가 놓인 줄이 하나 늘면 이름 줄만큼 칸이 작아진다

/** 차례로 놓인 n 개를 줄로 나눈다. costOf(from, to) 의 합이 가장 작은 나눔을 [[from, to], …] 로 돌려준다. */
function splitRows(n, costOf) {
  const best = [{ cost: 0, rows: [] }];
  for (let to = 1; to <= n; to++) {
    for (let from = Math.max(0, to - MAX_IN_ROW); from < to; from++) {
      const cost = best[from].cost + costOf(from, to);
      if (!best[to] || cost < best[to].cost) best[to] = { cost, rows: [...best[from].rows, [from, to]] };
    }
  }
  return best[n];
}

/** 상자를 칸으로 채운다. withPrice 면 자리가 넉넉한 줄에는 호가도 쓴다. */
function fill(items, box, withPrice = false) {
  const unit = (box.w * box.h) / total(items.map((i) => i.area));
  const layRow = (from, to, y) => {
    const row = items.slice(from, to), h = (total(row.map((i) => i.area)) * unit) / box.w;
    let x = box.x;
    const places = row.map((item) => {
      const w = (item.area * unit) / h;
      x += w;
      return { x: x - w + TILE_GAP / 2, y: y + TILE_GAP / 2, w: w - TILE_GAP, h: h - TILE_GAP };
    });
    const write = (extra) => row.map((item, i) => ({ ...item, at: places[i], ...fitLabel(item.ways, places[i], extra), price: extra > 0 }));
    const full = withPrice && write(PRICE);
    return full && full.every((t) => t.size >= 11) ? full : write(0);
  };
  const { rows, cost } = splitRows(items.length, (from, to) => total(layRow(from, to, 0).map((t) => t.cost)));
  let y = box.y;
  const tiles = rows.flatMap(([from, to]) => {
    const row = layRow(from, to, y);
    y += row[0].at.h + TILE_GAP;
    return row;
  });
  return { tiles, cost };
}

/** 단지마다의 칸 넓이. 너무 작은 칸은 읽히는 크기까지 키운다. */
function sizeUp(items, area) {
  const sorted = [...items].sort((a, b) => b.weight - a.weight);
  let n = sorted.length, left = area, sum = total(sorted.map((i) => i.weight));
  while (n > 1 && (sorted[n - 1].weight / sum) * left < MIN_TILE) {
    left -= MIN_TILE;
    sum -= sorted[--n].weight;
  }
  sorted.forEach((item, i) => { item.area = i < n ? (item.weight / sum) * Math.max(left, MIN_TILE) : MIN_TILE; });
}

/** 읽히는 크기로 들어가는 만큼만 고른다. 구마다 가장 큰 곳들은 꼭 넣고, 남는 자리는 규모 순서로 채운다. */
function pickKey(groups, area) {
  const line = groups.flatMap((g) => g.items.map((item, i) => ({ item, must: i < MUST })))
    .sort((a, b) => b.must - a.must || b.item.weight - a.item.weight);
  const kept = new Set();
  let sum = 0;
  for (const { item, must } of line) {
    if (!must && (item.weight / (sum + item.weight)) * area < MIN_TILE) break;
    sum += item.weight;
    kept.add(item);
  }
  return kept;
}

/** 한 구의 단지를 모두 놓는다. items: [{ weight, ways }] 큰 것부터. 칸마다 at, lines, size, price(호가를 쓸지)가 붙는다. */
export function layTiles(items, w, h) {
  const box = { x: -TILE_GAP / 2, y: -TILE_GAP / 2, w: w + TILE_GAP, h: h + TILE_GAP }; // 둘레의 틈은 화면 밖으로 내보낸다
  sizeUp(items, box.w * box.h);
  return fill(items, box, true).tiles;
}

/** 여러 구를 그 핵심 단지와 함께 놓는다. groups: [{ label, items }]. 구마다 at, size, tiles 가 붙고, 어느 구에서나 같은 규모면 칸의 넓이가 같다. */
export function layGroups(groups, w, h) {
  const area = w * h - groups.length * FRAME;
  const key = pickKey(groups, area);
  sizeUp(key, area);
  const shown = groups.map((g) => ({ ...g, items: g.items.filter((i) => key.has(i)), headAt1: widthAt1(g.label, 800) + valueAt1(700) * MIDDLE }));
  const areas = shown.map((g) => total(g.items.map((i) => i.area)));

  let per = 1; // 칸의 넓이에 곱해 높이를 꼭 맞춘다
  const rowHeight = ([from, to]) => (total(areas.slice(from, to)) * per) / (w - (to - from - 1) * GROUP_GAP); // 이름 줄을 뺀 높이
  const layRow = (from, to, y) => {
    const high = rowHeight([from, to]);
    let x = 0;
    return shown.slice(from, to).map((g, i) => {
      const at = { x, y, w: (areas[from + i] * per) / high, h: HEAD + high };
      x += at.w + GROUP_GAP;
      const { tiles, cost } = fill(g.items, { ...at, y: y + HEAD, h: high });
      const size = Math.min(HEAD_SIZE, (at.w - 7) / g.headAt1);
      return { ...g, at, tiles, size, cost: cost + 4 * (HEAD_SIZE - size) ** 2 };
    });
  };
  let rows;
  for (let turn = 0; turn < 3; turn++) {
    rows = splitRows(shown.length, (from, to) => ROW_COST + total(layRow(from, to, 0).map((g) => g.cost))).rows;
    per *= (h - rows.length * HEAD - (rows.length - 1) * GROUP_GAP) / total(rows.map(rowHeight));
  }
  let y = 0;
  return rows.flatMap(([from, to]) => {
    const row = layRow(from, to, y);
    y += row[0].at.h + GROUP_GAP;
    return row;
  });
}
