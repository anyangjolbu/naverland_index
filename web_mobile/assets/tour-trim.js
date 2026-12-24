// 셰이더 글 다듬기. 한 재질에서 일어날 수 없는 가지를 넘기기 전에 지운다.
// 윈도우의 브라우저는 셰이더를 굳힐 때 쓰지 않는 가지까지 따지느라 오래 걸린다. 지우면 절반으로 준다.

function shut(s, i) { // i에 있는 괄호가 닫히는 자리
  const open = s[i], end = open === "(" ? ")" : "}";
  for (let deep = 0; ; i++) if (s[i] === open) deep++; else if (s[i] === end && !--deep) return i;
}

function parts(s, mark) { // 괄호 밖의 mark(&&나 ||)로 나눈다
  const out = [];
  let deep = 0, from = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "(") deep++; else if (s[i] === ")") deep--;
    else if (!deep && s.startsWith(mark, i)) { out.push(s.slice(from, i)); from = i + 2; }
  }
  return [...out, s.slice(from)];
}

function judge(s, known) { // 조건이 늘 맞으면 true, 늘 틀리면 false, 모르면 null
  s = s.trim();
  if (s[0] === "(" && shut(s, 0) === s.length - 1) return judge(s.slice(1, -1), known);
  for (const [mark, sure] of [["||", true], ["&&", false]]) {
    const all = parts(s, mark);
    if (all.length < 2) continue;
    const said = all.map((t) => judge(t, known));
    return said.includes(sure) ? sure : said.every((v) => v === !sure) ? !sure : null;
  }
  const m = /^(\w+) (==|!=|<=|>=|<|>) (\d+)$/.exec(s);
  return m ? known(m[1], m[2], +m[3]) : null;
}

// known(이름, 연산자, 수): 그 비교가 늘 맞는지(true), 늘 틀리는지(false), 모르는지(null)
export function trim(code, known) {
  const s = code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").replace(/\n\s*\n+/g, "\n");
  const one = (i) => { // 문장 하나와 그다음 자리
    while (/\s/.test(s[i])) i++;
    if (s[i] === "{") { const j = shut(s, i); return [`{${many(i + 1, j)}}`, j + 1]; }
    if (s.startsWith("if (", i)) return branch(i);
    if (s.startsWith("for (", i)) { const j = shut(s, i + 4), [body, k] = one(j + 1); return [`${s.slice(i, j + 1)} ${body}`, k]; }
    const j = s.indexOf(";", i) + 1;
    return [s.slice(i, j), j];
  };
  const branch = (i) => {
    const j = shut(s, i + 3), test = s.slice(i + 4, j), so = judge(test, known), [yes, k] = one(j + 1), more = /^\s*else\b/.exec(s.slice(k, k + 60));
    const [no, end] = more ? one(k + more[0].length) : ["", k];
    if (so !== null) return [so ? yes : no, end];
    return [`if (${test}) ${yes[0] === "{" ? yes : `{ ${yes} }`}${no ? ` else ${no}` : ""}`, end];
  };
  const many = (i, end) => {
    let out = "";
    const next = /\b(?:if|for) \(/g;
    while (i < end) {
      next.lastIndex = i;
      const hit = next.exec(s);
      if (!hit || hit.index >= end) return out + s.slice(i, end);
      const [text, j] = one(hit.index);
      out += s.slice(i, hit.index) + text;
      i = j;
    }
    return out;
  };
  return many(0, s.length);
}
