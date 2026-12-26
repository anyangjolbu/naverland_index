// 어느 단지에 어떤 평면도가 있는지. 방과 벽의 숫자는 책(tour-plan-*.js)에 있고 일꾼이 필요할 때 하나씩 받는다.
const plain = (name) => String(name || "").replace(/\(.*?\)|\s|아파트|단지|·|-/g, "").toLowerCase();

let shelf = null;
const found = new Map();

// 그 동에서 고를 수 있는 집들. 단지의 평면도가 없으면 비슷한 때 지은 흔한 평면(sure 0)을 준다
export function bookOf(block) {
  if (found.has(block)) return found.get(block);
  if (!shelf) { shelf = new Map(); for (const r of LIST) if (!r[3]) (shelf.get(plain(r[0])) || shelf.set(plain(r[0]), []).get(plain(r[0]))).push(r); } // 한 단지의 평면이 여러 책에 나뉘어 있어도 된다
  const name = plain(block.name) /* 이름이 꼭 같아야 한다: 반포자이와 신반포자이는 다른 곳 */, own = shelf.get(name), no = String(block.number || "").replace(/\D/g, ""), year = block.year || 2012;
  const rows = own || LIST.filter((r) => r[3] && year >= r[3][0] && year < r[3][1]), out = [];
  for (const [, book, plan, common, units] of rows.length ? rows : LIST.slice(0, 1)) units.forEach(([id, area, sure, wide, front, lines], unit) => {
    const line = lines && Object.entries(lines).find(([k]) => k.split(",").includes(no))?.[1]; // 이 동에 이 타입이 몇 호인지 아는 곳
    out.push({ book, plan, unit, sure: common || !own ? 0 : sure, known: !!line, line: line?.[0], front, unit_: { id: common || !own ? `${Math.round(area)}㎡` : id, area, size: [wide], sure } });
  });
  out.sort((a, b) => (b.known - a.known) || (Math.abs(a.unit_.area - 84) - Math.abs(b.unit_.area - 84)));
  found.set(block, out);
  return out;
}

// 차례 (scripts/tour_rooms.mjs가 적는다): 단지, 책, 책 안의 순서, 어느 해의 단지에 쓰는지, [타입, 전용면적, 확실함, 폭, 현관문의 자리, 동마다의 호수]
const LIST = [
  ["아크로리버파크","tour-plan-acro",0,0,[["84A",84.97,2,14.6,2.5,{"111":[5],"112":[2,4,5,6],"104,107":[4],"105,106,110":[2,3]}]]],
  ["2009년부터 지은 흔한 평면","tour-plan-common",0,[2009,2100],[["84",84.9,0,14.5,2.5,0],["59",59.9,0,10.6,1.02,0],["114",114.9,0,16.9,2.83,0]]],
  ["1996~2008년에 지은 흔한 평면","tour-plan-common",1,[1996,2009],[["84",84.9,0,11.7,1,0],["59",59.9,0,9,0.97,0]]],
  ["1995년까지 지은 흔한 평면","tour-plan-common",2,[0,1996],[["84",84.5,0,10.9,0.95,0],["106",106,0,13.5,1.02,0]]],
  ["래미안원베일리","tour-plan-seocho1",0,0,[["84A",84.98,2,14.51,11.28,{"102":[3,5],"103":[1],"117":[2],"118":[1,2],"122":[4],"113, 123":[2,3]}],["133D",133.95,2,19.72,6.27,0],["46A",46.93,2,7.06,2.83,0]]],
  ["래미안원펜타스","tour-plan-seocho1",1,0,[["84C",84.9,2,9.69,8.06,0],["84B",84.81,2,10.55,7.7,0],["84A",84.9,1,15.02,2.88,0]]],
  ["래미안트리니원","tour-plan-seocho1",2,0,[["84B",84.96,1,10.85,8.75,0]]],
  ["신반포메이플자이1단지","tour-plan-seocho1",3,0,[["84A",84.26,2,14.73,3.03,0],["43A",43.05,2,6.45,2.5,0]]],
  ["신반포메이플자이2단지","tour-plan-seocho1",3,0,[["84A",84.26,2,14.73,3.03,0],["43A",43.05,2,6.45,2.5,0]]],
  ["반포자이","tour-plan-seocho1",4,0,[["84",84.94,2,14,3.96,0],["59A",59.98,2,10.51,2.96,0]]],
  ["신반포자이","tour-plan-seocho1",5,0,[["59A",59.93,2,11.47,2.74,0]]],
  ["디에이치방배","tour-plan-seocho1",6,0,[["84A",84.98,1,14.54,11.44,0],["59A",59.72,2,10.89,2.55,0]]],
  ["서초그랑자이","tour-plan-seocho1",7,0,[["84A",84.9,1,15.05,11.75,0]]],
];
