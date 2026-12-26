// 어느 단지에 어떤 평면도가 있는지. 방과 벽의 숫자는 책(tour-plan-*.js)에 있고 일꾼이 필요할 때 하나씩 받는다.
const plain = (name) => String(name || "").replace(/\(.*?\)|\s|아파트|단지|·|-/g, "").toLowerCase();

let shelf = null;
const found = new Map();

// 그 동에서 고를 수 있는 집들. 단지의 평면도가 없으면 비슷한 때 지은 흔한 평면(sure 0)을 준다
export function bookOf(block) {
  if (found.has(block)) return found.get(block);
  shelf ||= new Map(LIST.filter((r) => !r[3]).map((r) => [plain(r[0]), r]));
  const name = plain(block.name), own = shelf.get(name) || [...shelf].find(([k]) => k.length > 3 && (name.includes(k) || k.includes(name)) && name.length > 3)?.[1], no = String(block.number || "").replace(/\D/g, ""), year = block.year || 2012;
  const rows = own ? [own] : LIST.filter((r) => r[3] && year >= r[3][0] && year < r[3][1]), out = [];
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
];
