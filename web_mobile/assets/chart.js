// 시간에 따라 움직인 값 하나를 선으로 그린다. 지수 탭의 차트가 모두 이것을 쓴다.
// 손가락을 대면 그때의 값을 위 줄에 읽어 준다. 위아래로 밀면 평소처럼 화면이 움직인다.

const TOP = 10, FOOT = 22, SIDE = 53; // 그림의 위, 아래, 오른쪽에 남기는 자리
const NEAR = 15; // 옆 눈금의 글자가 이보다 가까우면 하나만 쓴다
const APART = 34; // 아래 눈금 사이의 간격
const HOLE = 3; // 값이 이보다 오래 비면 선을 끊는다. 분기 자료는 석 달에 하나씩 있다

/** "2026-11" 에서 n달 뒤 */
export function addMonths(ym, n) {
  const at = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + n;
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}`;
}

/** 달마다 하나씩 놓인 값의 아래 눈금. 길면 해마다, 짧으면 달마다 */
export function monthMarks(from, count) {
  const months = Array.from({ length: count }, (_, i) => ({ i, ym: addMonths(from, i) }));
  if (count > 30) return months.filter((m) => m.ym.endsWith("-01")).map((m) => ({ i: m.i, text: `'${m.ym.slice(2, 4)}` }));
  return months.map((m) => ({ i: m.i, text: `${Number(m.ym.slice(5))}월` }));
}

/**
 * box      그릴 상자. 폭은 상자에 맞춘다
 * values   차례로 놓인 값. 없는 때는 null
 * marks    아래 눈금 [{i, text}]. 자리가 모자라면 고르게 솎는다
 * levels   옆 눈금 [{value, text}]. 겹치면 앞의 것을 남긴다
 * tag      마지막 값의 딱지 {text, color}
 * low,high 그림이 담을 범위. log 면 같은 배수를 같은 높이로 그린다
 * back     (place) => 선 뒤에 깔 그림. place 는 {x, y, right, bottom, free}. free(x, y) 는 그 자리에 두 글자를 써도 선과 겹치지 않는지
 * second   함께 그릴 흐린 점선의 값들
 * read     (i) => 읽어 줄 {title, text}. i 가 null 이면 손을 대지 않았을 때의 말
 */
export function drawChart(box, { values, marks, levels, tag, low, high, height, label, read, log = false, back = () => "", second = null }) {
  const width = box.clientWidth;
  if (!width) return;
  const known = values.flatMap((v, i) => (v == null ? [] : [i])), last = known[known.length - 1];
  const left = 1, right = width - SIDE, bottom = height - FOOT;
  const scale = log ? Math.log : (v) => v;
  const x = (i) => left + 4 + (i / Math.max(1, values.length - 1)) * (right - left - 10);
  const y = (v) => TOP + ((scale(high) - scale(v)) / (scale(high) - scale(low))) * (bottom - TOP);
  const line = (row) => {
    let path = "", before = null;
    row.forEach((v, i) => {
      if (v == null) return;
      path += `${before == null || i - before > HOLE ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      before = i;
    });
    return path;
  };
  const free = (px, py) => known.every((i, k) => {
    const next = known[Math.min(k + 1, known.length - 1)], x0 = x(i), x1 = x(next);
    if (x1 < px - 3 || x0 > px + 27) return true;
    const ys = [Math.max(x0, px - 3), Math.min(x1, px + 27)].map((at) => y(values[i]) + (y(values[next]) - y(values[i])) * (x1 > x0 ? Math.min(1, Math.max(0, (at - x0) / (x1 - x0))) : 0));
    return Math.max(...ys) < py - 12 || Math.min(...ys) > py + 5;
  });

  const sides = tag ? [{ value: values[last] }] : [];
  for (const level of levels) if (level.text && sides.every((s) => Math.abs(y(s.value) - y(level.value)) >= NEAR)) sides.push(level);
  const step = Math.max(1, Math.ceil((APART * marks.length) / (right - left)));
  const under = marks.filter((_, k) => (marks.length - 1 - k) % step === 0 && x(marks[k].i) < right - 8);

  box.innerHTML = `
    <div class="scrub-bar num" aria-live="off"></div>
    <svg width="${width}" height="${height}" class="chart-svg" role="img" aria-label="${label}">
      ${back({ x, y, right, bottom, free })}
      ${sides.filter((s) => s.text).map((s) => `<line x1="${left}" x2="${right}" y1="${y(s.value).toFixed(1)}" y2="${y(s.value).toFixed(1)}" stroke="#0F172A" stroke-opacity="0.13" stroke-dasharray="2 3" />
        <text x="${right + 5}" y="${(y(s.value) + 4).toFixed(1)}" class="chart-side num">${s.text}</text>`).join("")}
      ${under.map((m) => `<line x1="${x(m.i).toFixed(1)}" x2="${x(m.i).toFixed(1)}" y1="${bottom}" y2="${bottom + 4}" stroke="#CBD5E1" />
        <text x="${Math.max(12, x(m.i)).toFixed(1)}" y="${height - 4}" text-anchor="middle" class="chart-side num">${m.text}</text>`).join("")}
      ${second ? `<path d="${line(second)}" fill="none" stroke="#94A3B8" stroke-width="1.6" stroke-dasharray="4 3" />` : ""}
      <path d="${line(values)}" fill="none" stroke="#1E293B" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
      <circle cx="${x(last).toFixed(1)}" cy="${y(values[last]).toFixed(1)}" r="4" fill="${tag?.color ?? "#1E293B"}" stroke="#FFFFFF" stroke-width="1.6" />
      ${tag ? `<rect x="${right + 1}" y="${(y(values[last]) - 9).toFixed(1)}" width="${SIDE - 1}" height="18" rx="4" fill="${tag.color}" />
        <text x="${right + 1 + (SIDE - 1) / 2}" y="${(y(values[last]) + 4).toFixed(1)}" text-anchor="middle" class="chart-tag num">${tag.text}</text>` : ""}
      <line data-scrub y1="0" y2="${bottom}" stroke="#0F172A" stroke-width="1.2" stroke-dasharray="3 2" opacity="0" />
      <circle data-scrub r="4.5" fill="#1E293B" stroke="#FFFFFF" stroke-width="2" opacity="0" />
    </svg>`;

  const svg = box.querySelector("svg"), readout = box.querySelector(".scrub-bar"), [rule, dot] = box.querySelectorAll("[data-scrub]");
  const show = (i) => {
    const { title, text } = read(i);
    readout.innerHTML = `<b>${title}</b><span>${text}</span>`;
    rule.setAttribute("opacity", i == null ? 0 : 0.5);
    dot.setAttribute("opacity", i == null ? 0 : 1);
    if (i == null) return;
    rule.setAttribute("x1", x(i));
    rule.setAttribute("x2", x(i));
    dot.setAttribute("cx", x(i));
    dot.setAttribute("cy", y(values[i]));
  };
  const scrub = (e) => {
    const px = e.clientX - svg.getBoundingClientRect().left;
    show(known.reduce((best, i) => (Math.abs(x(i) - px) < Math.abs(x(best) - px) ? i : best)));
  };
  svg.addEventListener("pointermove", scrub);
  svg.addEventListener("pointerdown", scrub);
  svg.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") show(null); }); // 손가락은 떼어도 값을 남긴다
  show(null);
}
