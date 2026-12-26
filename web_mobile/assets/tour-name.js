// 지도와 건축물대장에 적힌 건물 이름을 부르는 말로 다듬는다. 자료를 찾는 열쇠로는 적힌 그대로를 쓰고, 화면에 보일 때만 이것을 지난다.
const TRUE = { "현대6,7차아파트압구": "압구정 현대6,7차" }; // 대장에서 스무 자리로 잘린 이름

// 괄호 속의 사람 이름, 회사, 입주 예정, 몇 동은 뗀다
export function spoken(name) {
  if (TRUE[name]) return TRUE[name];
  let out = name.replace(/\((\d+차)\)/g, " $1"); while (/\([^()]*\)/.test(out)) out = out.replace(/\s*\([^()]*\)/g, "");
  out = out.replace(/\s*\(.*$/, "").replace(/\s+/g, " ").trim();
  return out.length > 1 ? out : name;
}
// 단지 이름에서는 끝의 "아파트"도 뗀다
export const complex = (name) => { const out = spoken(name), bare = out.replace(/\s*아파트(먼트)?$/, ""); return bare.length > 1 ? bare : out; };
