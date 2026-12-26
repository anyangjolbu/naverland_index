// 한 단지의 자세한 기록(/api/complexes/…). "2020~" 차트와 보유세가 함께 써서 한 번만 받는다.

const answers = new Map(); // "단지/면적" → 답을 담은 Promise

export function loadDetail(no, area) {
  const key = `${no}/${area}`;
  if (!answers.has(key)) {
    answers.set(key, fetch(`/api/complexes/${encodeURIComponent(no)}?area=${area}`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    }));
    answers.get(key).catch(() => answers.delete(key)); // 다음에 다시 시도할 수 있게
  }
  return answers.get(key);
}
