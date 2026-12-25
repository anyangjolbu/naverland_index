// 3D 임장의 아파트 단지마다의 생김새. 단지 하나가 한 줄이고, 사진과 견주어 적는다. 집을 짓는 것은 tour-homes.js, 단지와 동의 이름은 scripts/tour_homes.py가 준다.
//   이름   흔한 이름은 뒤에 지은 해를 붙여 가린다(신동아@1978)
//   set     창과 벽의 짜임: old 1990년대 초까지의 판상형, mid 2004년쯤까지의 칠한 아파트, new 2015년쯤까지, lux 그 뒤의 유리와 판을 섞은 외벽
//   wall 벽, accent 포인트 색, dark 짙은 판, stone 아랫단 돌, glass 유리, frame 창틀, para 창 아래 난간벽
//   gable   옆벽의 색(wall, accent, dark)과 stripe: 옆벽에 세로로 넣은 띠의 색
//   stair   계단실 줄의 색, pier: 세대 사이 기둥 줄의 색, top: 꼭대기 몇 층을 두른 색 [층수, 색], bands: [몇 층마다, 색]
//   fade    아래로 갈수록 짙어지는 벽(색의 목록, 아래부터), mosaic: 창 옆 판에 층마다 달리 넣는 색들
//   crown   지붕 위: box 기계실, cap 처마를 내민 기계실, frame 속이 빈 틀, fin 옆벽이 지붕 위로 솟은 것, tank 옛 물탱크실
//   front, back, side  벽에 늘어놓는 칸을 바꿔 쓸 때
//   logo    옆벽 위쪽에 거는 이름, ink 글자의 색, lit 밤에 켜지는 세기
//   night   경관조명(tour-glow.js의 light)

const xi = { logo: "XI", ink: "#F4F6F8", lit: 2.2 }, raemian = { logo: "來美安", ink: "#1D7F78", lit: 1.6 };

export const CARDS = {
  // ── 반포동 ──
  반포자이: { set: "new", wall: "#DCD0BC", accent: "#A98F72", dark: "#7C6A58", stone: "#A8957F", glass: "#8FA3A8", frame: "#6E675E", para: "#C9BAA2", stair: "accent", gable: "wall", stripe: "accent", top: [2, "accent"], crown: "cap", ...xi, ink: "#6B5442", night: { hat: "warm", crown: "warm", side: "warm", foot: "warm" } },
  "래미안 퍼스티지": { set: "new", wall: "#DEDBD3", accent: "#8E857B", dark: "#8A6F63", stone: "#A29A8D", glass: "#86A09F", frame: "#E6E4DE", para: "#CFCAC0", stair: "accent", gable: "wall", stripe: "accent", top: [2, "dark"], crown: "cap", ...raemian, night: { hat: "pure", side: "pure", foot: "warm" } },
  "래미안 트리니원": { set: "lux", wall: "#E3E4E4", accent: "#B9BDC0", dark: "#3A3C40", stone: "#4A4744", glass: "#6F8AA6", frame: "#2F3236", para: "#55585D", stair: "dark", gable: "dark", stripe: "wall", pier: "wall", crown: "frame", logo: "RAEMIAN", ink: "#F2F4F5", lit: 2, night: { hat: "pure", edge: "pure", crown: "pure", foot: "warm" } },
  반포리체: { set: "new", wall: "#DDD6C4", accent: "#9C8B7A", dark: "#6F6258", stone: "#A7998A", glass: "#93B0A8", frame: "#EDEBE2", para: "#C8D0C2", pier: "wall", stair: "accent", gable: "accent", stripe: "wall", crown: "cap", logo: "반포리체", ink: "#C8542C", lit: 1.4, night: { hat: "warm", side: "warm", foot: "warm" } },
  반포래미안아이파크: { set: "lux", wall: "#E4E3DE", accent: "#C2A566", dark: "#5A5B5D", stone: "#6E6A66", glass: "#7F95A2", frame: "#3E4347", para: "#8A8B8C", stair: "dark", gable: "dark", stripe: "accent", pier: "dark", crown: "fin", logo: "RAEMIAN  I'PARK", ink: "#F2F2EE", lit: 1.8, night: { hat: "gold", edge: "gold", foot: "gold" } },
  신반포센트럴자이: { set: "lux", wall: "#D8D5CF", accent: "#74625A", dark: "#4F4A47", stone: "#6C625B", glass: "#7C93A6", frame: "#34383C", para: "#5C5450", stair: "accent", gable: "accent", stripe: "wall", pier: "accent", top: [3, "dark"], crown: "frame", ...xi, night: { hat: "white", edge: "white", crown: "white", foot: "warm" } },
  반포르엘: { set: "lux", wall: "#E6E7E6", accent: "#9BA1A6", dark: "#55606A", stone: "#B7A890", glass: "#7298BA", frame: "#5B6670", para: "#7D8D9B", stair: "accent", gable: "wall", stripe: "dark", pier: "wall", front: "curtain", crown: "frame", logo: "LE-EL", ink: "#5A4632", lit: 1.8, night: { hat: "pure", crown: "pure", foot: "warm" } },
  반포르엘2차: { like: "반포르엘", glass: "#7A9CB8" },
  디에이치반포라클라스: { set: "lux", wall: "#E3E4E2", accent: "#2F4D73", dark: "#3E444B", stone: "#77736D", glass: "#7492A8", frame: "#3B4046", para: "#9DA1A3", stair: "accent", gable: "dark", stripe: "accent", pier: "wall", crown: "fin", logo: "THE H", ink: "#F3F3F0", lit: 2.2, night: { hat: "white", edge: "cyan", foot: "warm" } },
  반포센트럴푸르지오써밋: { set: "lux", wall: "#E7E6E1", accent: "#8C8984", dark: "#4B4846", stone: "#6B6762", glass: "#7F98A6", frame: "#45484A", para: "#CFCDC7", stair: "dark", gable: "dark", stripe: "wall", pier: "wall", top: [2, "dark"], crown: "frame", logo: "SUMMIT", ink: "#EDE6D6", lit: 2, night: { hat: "gold", crown: "gold", foot: "gold" } },
  신반포메이플자이1단지: { set: "lux", wall: "#D9D6CE", accent: "#8B847B", dark: "#4D4C4C", stone: "#807970", glass: "#7E94A0", frame: "#46494B", para: "#BDB8AF", stair: "dark", gable: "wall", stripe: "dark", pier: "accent", top: [2, "accent"], crown: "frame", ...xi, night: { hat: "pure", edge: "pure", crown: "pure", foot: "warm" } },
  신반포메이플자이2단지: { like: "신반포메이플자이1단지" },
  "반포 힐스테이트": { set: "new", wall: "#E2E0DA", accent: "#B4705A", dark: "#6E7073", stone: "#8C8A86", glass: "#8BA2AE", frame: "#55595C", para: "#D2D0CA", stair: "dark", gable: "wall", mosaic: ["#BC6A4C", "#D29A62", "#96574A", "#D9B878"], fade: ["#77797C", "#9A9B9B", "#BEBDB9"], crown: "cap", logo: "H", ink: "#2E6B5E", lit: 1.8, night: { hat: "gold", crown: "gold", foot: "gold" } },
  "래미안 신반포팰리스": { set: "new", wall: "#E6E5E1", accent: "#A9A8A6", dark: "#6B6D70", stone: "#6E6C69", glass: "#8DA2AD", frame: "#6B7074", para: "#D5D4CF", stair: "accent", gable: "wall", stripe: "dark", top: [2, "accent"], crown: "frame", ...raemian, night: { hat: "white", crown: "white", foot: "warm" } },
  래미안신반포리오센트: { set: "lux", wall: "#E3E1DC", accent: "#9B938A", dark: "#55565A", stone: "#77726C", glass: "#7E97A6", frame: "#44484C", para: "#BDBAB4", stair: "dark", gable: "dark", stripe: "wall", pier: "wall", crown: "frame", ...raemian, ink: "#EDEDE8", night: { hat: "white", edge: "white", foot: "warm" } },
  아크로리버뷰: { set: "lux", wall: "#E3E2DD", accent: "#8F8C88", dark: "#4C5054", stone: "#6D6A66", glass: "#6F8896", frame: "#3D4246", para: "#6C7276", stair: "dark", gable: "dark", stripe: "wall", pier: "wall", front: "curtain", crown: "frame", logo: "ACRO", ink: "#F0EDE6", lit: 2, night: { hat: "pure", rain: "pure", crown: "pure", foot: "gold" } },
  신반포자이: { set: "lux", wall: "#DEDCD6", accent: "#7F8A92", dark: "#4B545C", stone: "#76726D", glass: "#7A9AA6", frame: "#40464A", para: "#A9ACAC", stair: "dark", gable: "wall", stripe: "dark", pier: "accent", crown: "frame", ...xi, ink: "#3A4652", night: { hat: "white", edge: "white", crown: "white" } },
  반포센트레빌아스테리움: { set: "lux", wall: "#DBD6CC", accent: "#8E7C68", dark: "#54504C", stone: "#8A7E70", glass: "#8299A2", frame: "#494A4A", para: "#BDB4A6", stair: "accent", gable: "accent", stripe: "wall", crown: "cap", logo: "ASTERIUM", ink: "#F1ECE2", lit: 1.8, night: { hat: "warm", crown: "warm", foot: "warm" } },
  래미안원베일리: { set: "lux", wall: "#E2DFD8", accent: "#8E8981", dark: "#4C4D50", stone: "#8E8981", glass: "#8FA6B4", frame: "#37393C", para: "#BDB8AE", gable: "dark", stripe: "wall", crown: "frame", ...raemian, night: { hat: "cyan", crown: "warm", foot: "warm" } },
  래미안원펜타스: { set: "lux", wall: "#C9C4BB", accent: "#6E6359", dark: "#4A4541", stone: "#7B736A", glass: "#93A7B0", frame: "#3C3936", para: "#8C8379", gable: "dark", crown: "frame", ...raemian, night: { hat: "gold", edge: "gold", foot: "gold" } },
  아크로리버파크: { set: "lux", wall: "#E4E3DE", accent: "#9A9A98", dark: "#5E6163", stone: "#77736D", glass: "#7F98A8", frame: "#3E4347", para: "#BDBDBA", gable: "wall", crown: "frame", logo: "ACRO", ink: "#4A4A48", lit: 1.8, night: { hat: "pure", crown: "pure", foot: "warm" } },
  "반포미도1차": { set: "old", wall: "#E2E1DB", accent: "#A9B0AE", para: "#ECEBE6", dark: "#7C8482", stone: "#B9B5AC", glass: "#7F9C9C", frame: "#C9CCCB", gable: "wall", stair: "accent", crown: "tank", ink: "#5A6060" },
  "반포미도2차": { set: "old", wall: "#E3E0D6", accent: "#D7B23C", para: "#ECE9E0", dark: "#7F8F62", stone: "#BDB6A8", glass: "#7F9C9C", frame: "#C9CCCB", gable: "wall", stripe: "accent", patch: ["#D7B23C", "#8FA24E", "#E9D9A0"], crown: "tank", ink: "#5C5F58" },
  신반포2차: { set: "old", wall: "#DDD6C5", accent: "#9DB09A", para: "#E6E0D0", dark: "#6F9A82", stone: "#B7AF9F", glass: "#7E9A98", frame: "#C6C6BE", stair: "accent", gable: "wall", crown: "tank", deck: "#6F9A82", ink: "#55605A" },
  신반포4차: { set: "old", wall: "#E0D9C9", accent: "#C2A07C", para: "#E9E3D5", dark: "#A2785A", stone: "#B9AF9E", glass: "#7E9A98", frame: "#C8C7BE", stair: "accent", gable: "wall", stripe: "accent", crown: "tank", ink: "#5E564C" },
  신반포: { set: "old", wall: "#DED7C6", accent: "#B7A78A", para: "#E8E1D1", dark: "#8A9A86", stone: "#B7AE9D", glass: "#7E9A98", frame: "#C6C5BB", stair: "accent", gable: "wall", crown: "tank", deck: "#7F9E86", ink: "#5B574D" },
  삼풍: { set: "old", wall: "#E3DDCF", accent: "#B98A6C", para: "#EDE8DC", dark: "#8E6A54", stone: "#B8AD9C", glass: "#809C9B", frame: "#D2CFC5", stair: "accent", gable: "wall", stripe: "accent", crown: "tank", ink: "#6A4F3F" },
  한신서래: { set: "old", wall: "#DDD8CC", accent: "#9FB0B4", para: "#E7E3D9", dark: "#75878C", stone: "#B4ADA0", glass: "#7F9B9B", frame: "#C9C8C0", stair: "accent", crown: "tank", ink: "#50595C" },
  "삼호가든5차": { set: "old", wall: "#E2DBCB", accent: "#A8B79C", para: "#EBE5D7", dark: "#7D8F72", stone: "#B7AE9D", glass: "#7F9B9B", frame: "#C9C8C0", stair: "accent", crown: "tank", ink: "#4F584A" },
  반포푸르지오: { set: "mid", wall: "#DEDACE", accent: "#8FA79A", para: "#CFD2C4", dark: "#66807A", stone: "#A79F90", glass: "#8AA3A6", frame: "#E2E0D8", stair: "accent", gable: "wall", stripe: "accent", crown: "box", logo: "푸르지오", ink: "#2F7A5C", lit: 1.2, night: { hat: "pure", side: "warm" } },
  잠원동아: { set: "mid", wall: "#DAD9D4", accent: "#8E979B", para: "#CBCCC9", dark: "#666F75", stone: "#9D9A94", glass: "#88A0A8", frame: "#D3D4D1", stair: "accent", gable: "wall", stripe: "accent", crown: "box", ink: "#4C565C" },
  잠원한신: { set: "old", wall: "#E3E1DA", accent: "#A9B4B4", para: "#EDEBE5", dark: "#7E8B8D", stone: "#B5AFA4", glass: "#7F9B9C", frame: "#CBCDCB", stair: "accent", gable: "wall", crown: "tank", ink: "#4E595C" },
  잠원한신로얄: { like: "잠원한신" },
  잠원롯데캐슬: { set: "mid", wall: "#E4E2DC", accent: "#B5664E", para: "#D9D6CE", dark: "#8A4E3E", stone: "#A8705E", glass: "#89A2AA", frame: "#DCDAD4", stair: "accent", gable: "wall", crown: "cap", logo: "LOTTE CASTLE", ink: "#7A3E2E", lit: 1.2, night: { hat: "warm" } },
  금호베스트빌: { set: "mid", wall: "#DEDCD4", accent: "#8C9A92", para: "#CFD0C8", dark: "#66756E", stone: "#A39C90", glass: "#88A0A4", frame: "#D6D6D0", stair: "accent", gable: "wall", stripe: "accent", crown: "box", ink: "#4C5A54" },
  오티에르반포: { set: "lux", wall: "#DDDAD3", accent: "#8A7F74", dark: "#4A4846", stone: "#75706A", glass: "#7C95A3", frame: "#3F4245", para: "#A9A5A0", stair: "dark", gable: "dark", stripe: "wall", pier: "wall", crown: "frame", logo: "HAUTERRE", ink: "#EFE9DD", lit: 2, night: { hat: "gold", edge: "gold", foot: "gold" } },
  "강변@1987": { set: "old", wall: "#DEDAD1", accent: "#A79A8A", para: "#E8E5DD", dark: "#7C7064", stone: "#B0A698", glass: "#7F999C", frame: "#CACAC5", stair: "accent", gable: "wall", crown: "tank", ink: "#554B41", stripe: "accent" },
  신반포청구: { set: "mid", wall: "#E3E0D6", accent: "#B3B09F", para: "#DAD7CC", dark: "#7D7B6C", stone: "#ABA496", glass: "#829C96", frame: "#D2D1CA", stair: "accent", gable: "wall", crown: "box", ink: "#55534A" },
  반포한신타워: { set: "mid", wall: "#DFDAD5", accent: "#B49F98", para: "#D6D1CC", dark: "#80706A", stone: "#A89E96", glass: "#869CA3", frame: "#D2D0CC", stair: "accent", gable: "wall", crown: "box", ink: "#5A4B46", stripe: "accent" },
  잠원훼미리: { set: "old", wall: "#E4E3DD", accent: "#A3B0A8", para: "#EBEAE4", dark: "#71807A", stone: "#AFA99E", glass: "#7C9A92", frame: "#CDCFCB", stair: "accent", gable: "wall", crown: "tank", ink: "#4A5751" },
  잠원현대: { set: "old", wall: "#DFDED9", accent: "#9DA8A6", para: "#E8E7E2", dark: "#6E7A79", stone: "#ABA69C", glass: "#7D9A95", frame: "#CBCDCA", stair: "accent", gable: "wall", crown: "tank", ink: "#48524F", stripe: "accent" },
  잠원중앙하이츠: { set: "mid", wall: "#DCD8D0", accent: "#A08C7C", para: "#D3CFC6", dark: "#75665A", stone: "#A39A8E", glass: "#859BA2", frame: "#D0CEC8", stair: "accent", gable: "wall", crown: "box", ink: "#54483F", stripe: "accent" },
  신반포궁전: { set: "old", wall: "#D9CDB8", accent: "#A6826A", para: "#E3D9C7", dark: "#8A6650", stone: "#AFA28E", glass: "#7F9B9B", frame: "#BEB9AC", stair: "accent", crown: "tank", ink: "#5B4A3D" },
  // ── 방배동 ──
  디에이치방배: { set: "lux", wall: "#E2DED5", accent: "#A3978A", dark: "#4A4947", stone: "#6F6A64", glass: "#8C9CA2", frame: "#3E4144", para: "#C6BFB3", stair: "dark", gable: "wall", stripe: "dark", pier: "wall", top: [2, "dark"], crown: "frame", logo: "THE H", ink: "#3A3835", lit: 2.2, night: { hat: "gold", edge: "gold", foot: "gold" } },
  레미안원페를라: { set: "lux", wall: "#DAD6CE", accent: "#7A5C4C", dark: "#5A5048", stone: "#6E655D", glass: "#8FA0AA", frame: "#3B3C3E", para: "#B5ADA4", stair: "dark", gable: "accent", stripe: "wall", pier: "dark", top: [3, "dark"], crown: "frame", ...raemian, ink: "#EFECE4", night: { hat: "gold", crown: "gold", edge: "gold", foot: "gold" } },
  방배그랑자이: { set: "lux", wall: "#E0DDD4", accent: "#7F8488", dark: "#474C53", stone: "#86817A", glass: "#7B95A6", frame: "#3F4549", para: "#A9ABAA", stair: "dark", gable: "dark", stripe: "wall", pier: "wall", crown: "frame", ...xi, night: { hat: "gold", edge: "gold", side: "gold", foot: "warm" } },
  방배아트자이: { set: "lux", wall: "#E3E1DB", accent: "#8A8D90", dark: "#54585D", stone: "#7F7A74", glass: "#7D96A6", frame: "#454A4E", para: "#B3B4B2", stair: "dark", gable: "dark", stripe: "wall", pier: "accent", crown: "cap", ...xi, night: { hat: "white", edge: "white", foot: "warm" } },
  "방배서리풀e편한세상": { set: "new", wall: "#E0DED8", accent: "#D2A254", dark: "#A4604A", stone: "#A98577", glass: "#8CA2AC", frame: "#6E7072", para: "#A9ACAC", stair: "accent", gable: "wall", stripe: "accent", mosaic: ["#D2A254", "#DEDCD5", "#B9745C", "#CFCBC2"], crown: "cap", logo: "e편한세상", ink: "#C26A2C", lit: 1.6, night: { hat: "warm", side: "warm", foot: "warm" } },
  방배롯데캐슬아르떼: { set: "new", wall: "#DDD2BE", accent: "#A58D70", dark: "#6E5C4C", stone: "#9D8D7A", glass: "#8AA6AA", frame: "#5F5A52", para: "#CDBFA8", stair: "accent", gable: "wall", stripe: "dark", top: [2, "accent"], crown: "frame", logo: "LOTTE CASTLE", ink: "#6A4E32", lit: 1.6, night: { hat: "gold", crown: "gold", foot: "gold" } },
  래미안방배아트힐: { set: "mid", wall: "#D8D6D0", accent: "#8E979C", para: "#C6C6C2", dark: "#66707A", stone: "#9C978F", glass: "#88A0AA", frame: "#CFCFCB", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", ...raemian, night: { hat: "white" } },
  방배현대홈타운: { set: "mid", wall: "#E1D9C9", accent: "#B79C82", para: "#D8CDBA", dark: "#8A6C58", stone: "#A79A88", glass: "#8BA2A4", frame: "#DBD7CC", stair: "accent", gable: "wall", stripe: "accent", crown: "box", logo: "現代", ink: "#6E4A38", lit: 0 },
  방배현대: { like: "방배현대홈타운" },
  방배삼호: { set: "old", wall: "#E4E3DE", accent: "#A9B2B4", para: "#EFEEEA", dark: "#8A9093", stone: "#9A9C9B", glass: "#7F9A9B", frame: "#CDCFCE", stair: "accent", gable: "wall", crown: "tank", ink: "#4E565A" },
  방배롯데캐슬로제: { set: "new", wall: "#DCC9A8", accent: "#A88468", para: "#CFB993", dark: "#7E5E4C", stone: "#B08A78", glass: "#5FA3AE", frame: "#E4DCCB", stair: "accent", gable: "wall", stripe: "accent", top: [2, "accent"], crown: "cap", logo: "LOTTE CASTLE", ink: "#7A4A34", lit: 1.4, night: { hat: "gold", crown: "gold", foot: "warm" } },
  방배롯데캐슬파크: { set: "mid", wall: "#E0DDD3", accent: "#9AA79C", para: "#D3D2C7", dark: "#6C7B72", stone: "#A8A092", glass: "#7FA0A4", frame: "#DCDBD3", stair: "accent", gable: "wall", crown: "cap", logo: "LOTTE CASTLE", ink: "#5C6A60", lit: 1.2, night: { hat: "warm" } },
  방배아이파크: { set: "mid", wall: "#E4E2DC", accent: "#C79A86", para: "#DAD6CE", dark: "#8E6A5C", stone: "#ACA398", glass: "#86A0A8", frame: "#DADAD5", stair: "accent", gable: "wall", stripe: "accent", crown: "box", logo: "I'PARK", ink: "#A83A30", lit: 1.2 },
  방배어울림: { set: "new", wall: "#DED6C6", accent: "#A98D74", para: "#D2C8B6", dark: "#6F5E50", stone: "#A79A88", glass: "#879EA2", frame: "#D9D4C8", stair: "accent", gable: "wall", top: [2, "accent"], crown: "cap", logo: "어울림", ink: "#6B4B36", lit: 1.2, night: { hat: "warm", foot: "warm" } },
  // ── 서초동, 양재동, 우면동 ──
  방배래미안타워: { set: "new", wall: "#DCD3C5", accent: "#8E5F50", para: "#CFC6B8", dark: "#6A473C", stone: "#9C8C7C", glass: "#84A0AA", frame: "#CBC6BD", stair: "accent", gable: "wall", crown: "cap", ink: "#5E3C32", stripe: "accent", ...raemian },
  "임광@1985": { set: "old", wall: "#E2D3C8", accent: "#C29E8C", para: "#EBE3DA", dark: "#94776A", stone: "#B3A396", glass: "#7F999B", frame: "#CDC9C3", stair: "accent", gable: "accent", crown: "tank", ink: "#624B41" },
  래미안서초스위트: { set: "new", wall: "#D8D5CD", accent: "#8D8A84", para: "#C9C6BE", dark: "#5F5D59", stone: "#96908A", glass: "#83A0AC", frame: "#C6C5C1", stair: "accent", gable: "wall", crown: "cap", ink: "#45433F", stripe: "accent", ...raemian },
  서초교대e편한세상: { set: "new", wall: "#E2DED5", accent: "#BC7A54", para: "#D5D0C6", dark: "#865640", stone: "#A48E7C", glass: "#84A0A9", frame: "#CFCCC5", stair: "accent", gable: "accent", crown: "cap", ink: "#F2ECE2" },
  아크로비스타: { set: "lux", wall: "#A9B4B6", accent: "#5D7F86", para: "#93A1A4", dark: "#3F5A61", stone: "#8C8F8E", glass: "#5F8E98", frame: "#7E8B8E", stair: "accent", gable: "dark", crown: "frame", ink: "#EDF1F0", logo: "ACROVISTA" },
  서초아트자이: { set: "new", wall: "#E3E2DE", accent: "#8FA3AE", para: "#D2D3D1", dark: "#5C6E79", stone: "#9A9691", glass: "#7CA0B2", frame: "#D0D2D2", stair: "accent", gable: "wall", crown: "frame", ink: "#445560", stripe: "accent" },
  방배우성: { set: "old", wall: "#E0DCD2", accent: "#B08A72", para: "#EAE6DD", dark: "#8A6A56", stone: "#B2A899", glass: "#7F9A9A", frame: "#CBCAC4", stair: "accent", gable: "accent", crown: "tank", ink: "#5C483C" },
  양재우성: { set: "old", wall: "#E3DFD5", accent: "#B59A80", para: "#ECE8DF", dark: "#8C735E", stone: "#B4AA9B", glass: "#7F9B9B", frame: "#CCCBC5", stair: "accent", gable: "wall", stripe: "accent", crown: "tank", ink: "#5C4C40" },
  서초래미안: { set: "mid", wall: "#DEDBD3", accent: "#8F9AA0", para: "#CFCEC8", dark: "#66727A", stone: "#A19A90", glass: "#87A0AA", frame: "#D5D4CF", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", ...raemian, night: { hat: "white" } },
  "진흥@1979": { set: "old", wall: "#E2E1DA", accent: "#9FAEA6", para: "#EAE9E3", dark: "#6F7F78", stone: "#AEA89D", glass: "#7B9A91", frame: "#CDCFCA", stair: "accent", gable: "wall", crown: "tank", ink: "#48564F" },
  "신동아@1978": { set: "old", wall: "#E1D8C8", accent: "#A98468", para: "#E9E2D5", dark: "#83664F", stone: "#B1A492", glass: "#7F9999", frame: "#CBC8C0", stair: "accent", gable: "accent", crown: "tank", ink: "#574536" },
  "신동아@1982": { set: "old", wall: "#DDCFB0", accent: "#B39A6E", para: "#E6DBC3", dark: "#86734F", stone: "#AFA088", glass: "#7F9896", frame: "#CBC6B8", stair: "accent", gable: "wall", crown: "tank", ink: "#5A4D35", stripe: "accent" },
  "신동아@1984": { set: "old", wall: "#E6DCC9", accent: "#BE9C80", para: "#EBE8E0", dark: "#7B7067", stone: "#B1A99D", glass: "#7F9A9B", frame: "#CCCBC6", stair: "accent", gable: "wall", crown: "tank", ink: "#50483F", stripe: "accent" },
  방배대우효령: { set: "old", wall: "#DEDCDA", accent: "#A9A3AE", para: "#E8E6E4", dark: "#79737F", stone: "#ABA6A2", glass: "#7E98A0", frame: "#CBCBCB", stair: "accent", gable: "wall", crown: "tank", ink: "#4C4752", stripe: "accent" },
  서초자이: { set: "new", wall: "#DCD5C8", accent: "#9A8B7A", para: "#CDC5B6", dark: "#6E6256", stone: "#A09586", glass: "#86A0A6", frame: "#CFCAC1", stair: "accent", gable: "wall", crown: "cap", ink: "#5E4F40", stripe: "accent", ...xi, ink: "#5E4F40" },
  서초롯데캐슬프레지던트: { set: "new", wall: "#E1D6C4", accent: "#8C6A52", para: "#CFC2AE", dark: "#5D473A", stone: "#9A8672", glass: "#7F9CAC", frame: "#B9B0A3", stair: "accent", gable: "wall", crown: "cap", ink: "#5A3F2E", stripe: "accent", pier: "accent", logo: "LOTTE CASTLE", night: { hat: "gold", foot: "warm" } },
  서초푸르지오써밋: { set: "lux", wall: "#E3E2DE", accent: "#B39A66", para: "#A9A9A7", dark: "#45484B", stone: "#74716C", glass: "#7C96A5", frame: "#404548", stair: "accent", gable: "dark", crown: "frame", ink: "#F0E6CF", pier: "wall", stripe: "accent", logo: "SUMMIT", night: { hat: "gold", edge: "white", foot: "warm" } },
  서초센트럴아이파크: { set: "lux", wall: "#DDDDD9", accent: "#8C9094", para: "#B5B8B9", dark: "#565D63", stone: "#817E79", glass: "#7598B4", frame: "#5B6469", stair: "accent", gable: "wall", crown: "frame", ink: "#3F474D", stripe: "dark", logo: "I'PARK", night: { hat: "white", foot: "warm" } },
  양재리본타워: { set: "new", wall: "#E3DFD5", accent: "#A59C8C", para: "#D8D3C8", dark: "#70685C", stone: "#A29A8E", glass: "#86A0A8", frame: "#D3D0C8", stair: "accent", gable: "wall", crown: "cap", ink: "#544C40", stripe: "accent" },
  서초호반써밋: { set: "new", wall: "#E0DFDA", accent: "#7F8890", para: "#CFCFCB", dark: "#50585F", stone: "#8F8C86", glass: "#809BA9", frame: "#B9BCBC", stair: "accent", gable: "wall", crown: "frame", ink: "#3D464D", stripe: "dark", logo: "SUMMIT" },
  호반써밋서초파크: { like: "서초호반써밋" },
  호반써밋서초파크뷰: { like: "서초호반써밋" },
  "임광@1988": { like: "임광@1985" },
  황실자이: { set: "new", wall: "#CFC9BF", accent: "#8F8479", para: "#C0B9AE", dark: "#655C54", stone: "#938A80", glass: "#839CA6", frame: "#C3BFB8", stair: "accent", gable: "wall", crown: "cap", ink: "#4F463E", stripe: "accent", ...xi, ink: "#4F463E" },
  방배브라운스톤: { set: "new", wall: "#E0DDD6", accent: "#7E6250", para: "#D2CEC6", dark: "#58453A", stone: "#998F85", glass: "#839DA6", frame: "#C9C6C0", stair: "accent", gable: "accent", crown: "box", ink: "#F0EAE0", stripe: "wall" },
  "삼익@1981": { set: "old", wall: "#E0DED7", accent: "#A99F8E", para: "#E9E7E1", dark: "#7D7466", stone: "#AFA89B", glass: "#7E9999", frame: "#CCCBC6", stair: "accent", gable: "accent", crown: "tank", ink: "#4F473B" },
  방배3차e편한세상: { set: "new", wall: "#DFD3BF", accent: "#A88D70", para: "#D0C2AC", dark: "#75614D", stone: "#A29179", glass: "#7FA098", frame: "#D6D0C4", stair: "accent", gable: "wall", crown: "cap", ink: "#5D4A38", stripe: "accent" },
  방배동부센트레빌: { set: "mid", wall: "#DADAD6", accent: "#7C8288", para: "#CCCDCA", dark: "#555C63", stone: "#97948F", glass: "#839DA9", frame: "#CBCCCB", stair: "accent", gable: "wall", crown: "cap", ink: "#434A51", stripe: "accent", logo: "CENTREVILLE" },
  유원서초: { set: "old", wall: "#DEDDD6", accent: "#A7ABA0", para: "#E6E5DF", dark: "#767C70", stone: "#ACA79C", glass: "#7B9A8F", frame: "#CBCCC7", stair: "accent", gable: "wall", crown: "box", ink: "#4B5046", stripe: "accent" },
  우면한라: { set: "mid", wall: "#E3E0D9", accent: "#C08A66", para: "#D8D4CB", dark: "#8A614A", stone: "#A89C8E", glass: "#859E9F", frame: "#D3D1CB", stair: "accent", gable: "accent", crown: "box", ink: "#5F4231" },
  "대림@1995": { set: "mid", wall: "#DAD5CB", accent: "#A3917E", para: "#CEC8BC", dark: "#746656", stone: "#A0968A", glass: "#849C9F", frame: "#CECCC5", stair: "accent", gable: "accent", crown: "box", ink: "#52473B", stripe: "wall" },
  우면대림: { like: "대림@1995" },
  삼성서초트라팰리스: { set: "new", wall: "#B9A998", accent: "#7B6656", para: "#A99A8A", dark: "#574840", stone: "#82756A", glass: "#7A939F", frame: "#A59D94", stair: "accent", gable: "wall", crown: "cap", ink: "#3F332C", stripe: "accent", pier: "accent" },
  서초삼성래미안: { set: "mid", wall: "#E1E0DB", accent: "#9AA3A6", para: "#D5D5D1", dark: "#6B7579", stone: "#A29D95", glass: "#87A0A9", frame: "#D3D4D2", stair: "accent", gable: "wall", crown: "box", ink: "#48545A", stripe: "accent", ...raemian },
  현대멤피스: { set: "mid", wall: "#E2E2DE", accent: "#93A2AB", para: "#D6D7D5", dark: "#65747E", stone: "#A29D96", glass: "#87A1AE", frame: "#D5D6D5", stair: "accent", gable: "wall", crown: "box", ink: "#46535C", stripe: "accent" },
  "월드메르디앙@2002": { set: "mid", wall: "#A8694F", accent: "#D9CDB9", para: "#C9BBA6", dark: "#7A4636", stone: "#9A8876", glass: "#849BA2", frame: "#D2CCC2", stair: "accent", gable: "wall", crown: "box", ink: "#F2EADC", stripe: "accent" },
  서초e편한세상: { set: "mid", wall: "#E4E0D7", accent: "#BE7F5C", para: "#D8D3C9", dark: "#8A5A42", stone: "#A5917F", glass: "#869FA5", frame: "#D2CFC8", stair: "accent", gable: "accent", crown: "box", ink: "#F2ECE2", stripe: "wall" },
  서초1차이편한세상: { like: "서초e편한세상" },
  서초5차이편한세상: { like: "서초e편한세상" },
  "서초3차대림이-편한세상": { like: "서초e편한세상" },
  "방배 e-편한세상": { like: "서초e편한세상" },
  동양고속건설: { set: "mid", wall: "#E3E2DC", accent: "#A8B0A8", para: "#D8D8D2", dark: "#747F77", stone: "#A7A198", glass: "#84A09B", frame: "#D3D4D0", stair: "accent", gable: "wall", crown: "box", ink: "#4B564F", stripe: "accent" },
  LH서초: { set: "new", wall: "#E1DCD0", accent: "#B7A387", para: "#D5CFC2", dark: "#7D6D58", stone: "#A29889", glass: "#86A0A8", frame: "#D2CFC7", stair: "accent", gable: "wall", crown: "cap", ink: "#5A4C3A", stripe: "accent" },
  삼환나띠르빌: { set: "mid", wall: "#DDDCD6", accent: "#929C94", para: "#D0D0CA", dark: "#67726B", stone: "#A19B92", glass: "#86A09F", frame: "#D2D2CD", stair: "accent", gable: "wall", crown: "box", ink: "#4A544E", stripe: "accent" },
  래미안서초: { like: "서초래미안" },
  서초그랑자이: { set: "lux", wall: "#D9DCDC", accent: "#7F8C94", dark: "#454C52", stone: "#6F6D6A", glass: "#6F92A4", frame: "#3B4247", para: "#8C979C", stair: "dark", gable: "dark", stripe: "wall", pier: "wall", front: "curtain", crown: "frame", ...xi, night: { hat: "pure", edge: "pure", crown: "pure", foot: "warm" } },
  래미안리더스원: { set: "lux", wall: "#E6E6E3", accent: "#8D979D", dark: "#50585E", stone: "#75726E", glass: "#7597A6", frame: "#434A4E", para: "#BFC3C3", stair: "accent", gable: "wall", stripe: "dark", pier: "wall", crown: "frame", ...raemian, night: { hat: "white", crown: "white", edge: "white", foot: "warm" } },
  래미안서초에스티지S: { set: "lux", wall: "#DDD8CF", accent: "#8B7D70", dark: "#544C46", stone: "#6B6059", glass: "#8199A4", frame: "#45423F", para: "#A69C91", stair: "accent", gable: "wall", stripe: "accent", pier: "accent", crown: "cap", ...raemian, night: { hat: "pure", side: "pure", foot: "warm" } },
  래미안서초에스티지: { like: "래미안서초에스티지S" },
  서초롯데캐슬클래식: { set: "new", wall: "#DDD5C6", accent: "#A08F7E", dark: "#75665A", stone: "#A59A8C", glass: "#8CA6A6", frame: "#77736B", para: "#CFC5B4", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "LOTTE CASTLE", ink: "#6A4E32", lit: 1.4, night: { hat: "warm", foot: "warm" } },
  현대슈퍼빌: { set: "lux", wall: "#DCDDDA", accent: "#8FA0A4", dark: "#66757C", stone: "#B9AE9C", glass: "#83A3A8", frame: "#D5D8D6", para: "#A5B4B6", stair: "accent", gable: "wall", stripe: "accent", pier: "wall", front: "curtain", crown: "frame", logo: "", ink: "#48565C", lit: 0, night: { hat: "white", crown: "white" } },
  서초네이처힐: { set: "new", wall: "#DEDACF", accent: "#A39A8C", dark: "#6C675F", stone: "#97908A", glass: "#8BA1A6", frame: "#5E605F", para: "#CBC6BA", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "네이처힐", ink: "#4F5A48", lit: 0, night: { hat: "warm" } },
  서초힐스: { set: "new", wall: "#E3E1DB", accent: "#B9A58F", dark: "#7D7065", stone: "#A89A8B", glass: "#8AA3AC", frame: "#6A6E70", para: "#D3D0C8", stair: "accent", gable: "wall", stripe: "dark", crown: "cap", logo: "서초힐스", ink: "#6B5442", lit: 0, night: { hat: "warm" } },
  서초4차현대: { set: "mid", wall: "#D9D2C6", accent: "#A2958A", para: "#CEC7BA", dark: "#756A62", stone: "#A39A8E", glass: "#869BA0", frame: "#D2CFC7", stair: "accent", gable: "wall", crown: "box", ink: "#54493F" },
  서초한빛삼성: { set: "mid", wall: "#E3E2DD", accent: "#B98F86", para: "#DAD9D3", dark: "#7F6A66", stone: "#ABA59B", glass: "#869EA4", frame: "#D8D8D3", stair: "accent", gable: "wall", stripe: "accent", crown: "box", ink: "#4E5458" },
  서초현대홈타운: { set: "mid", wall: "#E2E1DB", accent: "#9DA7A8", para: "#D6D7D2", dark: "#6B7678", stone: "#A6A299", glass: "#87A0A8", frame: "#D9DAD6", stair: "accent", gable: "wall", stripe: "accent", crown: "box", ink: "#4B5659" },
  우면코오롱하늘채: { set: "old", wall: "#E4E3DD", accent: "#8FA08C", para: "#EDECE7", dark: "#66766A", stone: "#B1ABA0", glass: "#7E9A98", frame: "#CDCFCA", stair: "accent", gable: "wall", crown: "box", ink: "#4E5C50" },
  // ── 송파구 ──
  "송파헬리오시티": { set: "lux", wall: "#E2E2DE", accent: "#8E9498", dark: "#575E65", stone: "#7A7672", glass: "#7D97A5", frame: "#42474B", para: "#B5B8B8", stair: "accent", gable: "wall", stripe: "dark", pier: "accent", crown: "cap", logo: "HELIO CITY", ink: "#4A5258", lit: 1.6, night: { hat: "white", side: "white", foot: "warm" } },
  "잠실엘스": { set: "new", wall: "#E1DED5", accent: "#9CA6A8", dark: "#6E7C80", stone: "#A29B8F", glass: "#89A2A6", frame: "#7B7F80", para: "#CFCFC8", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "LLLs", ink: "#4F6A78", lit: 1.2, night: { hat: "warm" } },
  "잠실리센츠": { set: "new", wall: "#DFDACE", accent: "#A8957F", dark: "#7A695A", stone: "#A3988A", glass: "#8AA2A8", frame: "#7B7F80", para: "#CDC5B6", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "RICENZ", ink: "#6A5442", lit: 1.2, night: { hat: "warm", foot: "warm" } },
  "잠실트리지움": { set: "new", wall: "#E0DBCF", accent: "#B08E72", dark: "#826A58", stone: "#A59A8C", glass: "#8AA1A8", frame: "#7B7F80", para: "#CFC8BA", stair: "accent", gable: "wall", stripe: "accent", top: [2, "accent"], crown: "cap", logo: "TRIZIUM", ink: "#7A563C", lit: 1.2, night: { hat: "white" } },
  "잠실파크리오": { set: "new", wall: "#E3E1D9", accent: "#8FA2B0", dark: "#647888", stone: "#A09B92", glass: "#88A2AE", frame: "#7B7F80", para: "#D0D2CE", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "PARKRIO", ink: "#48647A", lit: 1.2, night: { hat: "warm" } },
  "잠실주공5단지": { set: "old", wall: "#E3E0D6", accent: "#B9BDB6", para: "#EBE7DC", dark: "#8D948E", stone: "#B4AB9B", glass: "#7E9A99", frame: "#CACAC2", stair: "accent", gable: "wall", crown: "tank", ink: "#4E5552" },
  "올림픽선수기자촌": { set: "old", wall: "#D9D9D3", accent: "#A9AEAE", para: "#EBE7DC", dark: "#7C8587", stone: "#B4AB9B", glass: "#7E9A99", frame: "#CACAC2", stair: "accent", gable: "wall", crown: "tank", ink: "#4E5552" },
  "올림픽훼밀리타운": { set: "old", wall: "#DEDACE", accent: "#A8B0A4", para: "#EBE7DC", dark: "#7E8A7C", stone: "#B4AB9B", glass: "#7E9A99", frame: "#CACAC2", stair: "accent", gable: "wall", crown: "tank", ink: "#4E5552" },
  // ── 강남구 ──
  "디에이치퍼스티어아이파크": { set: "lux", wall: "#E4E5E2", accent: "#8E959A", dark: "#474D54", stone: "#8A8883", glass: "#7394A8", frame: "#42474B", para: "#9FA6AA", stair: "dark", gable: "dark", stripe: "wall", pier: "wall", front: "curtain", crown: "frame", logo: "THE H  I'PARK", ink: "#F2F2EE", lit: 2, night: { hat: "gold", edge: "gold", crown: "gold", foot: "gold" } },
  "래미안대치팰리스": { set: "lux", wall: "#E4E3DE", accent: "#99A3A6", dark: "#5C656A", stone: "#6F6C68", glass: "#83A0AA", frame: "#42474B", para: "#C3C6C4", stair: "accent", gable: "wall", stripe: "dark", pier: "wall", crown: "cap", ...raemian, night: { hat: "pure", foot: "warm" } },
  "도곡렉슬": { set: "new", wall: "#DEDCD5", accent: "#9A9FA2", dark: "#6C757A", stone: "#9F9990", glass: "#89A0A8", frame: "#7B7F80", para: "#CBCBC6", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "REXLE", ink: "#4A5A6A", lit: 1.2, night: { hat: "warm" } },
  "타워팰리스": { set: "lux", wall: "#C9CCC6", accent: "#93A19C", dark: "#5E6E6C", stone: "#A08C7A", glass: "#7C9C98", frame: "#42474B", para: "#9DAAA6", stair: "accent", gable: "wall", stripe: "accent", pier: "wall", front: "curtain", crown: "fin", night: { hat: "white", crown: "white" } },
  "은마": { set: "old", wall: "#DDD6C6", accent: "#B6AE9C", para: "#EBE7DC", dark: "#8A8674", stone: "#B4AB9B", glass: "#7E9A99", frame: "#CACAC2", stair: "accent", gable: "wall", crown: "tank", ink: "#4E5552" },
  "압구정현대": { set: "old", wall: "#DBCFB6", accent: "#B08F6C", para: "#EBE7DC", dark: "#8C6E52", stone: "#B4AB9B", glass: "#7E9A99", frame: "#CACAC2", stair: "accent", gable: "wall", crown: "tank", ink: "#4E5552", deck: "#8F9C8C" },
  "신현대": { set: "old", wall: "#DED6C4", accent: "#B49C80", para: "#EBE7DC", dark: "#8E7660", stone: "#B4AB9B", glass: "#7E9A99", frame: "#CACAC2", stair: "accent", gable: "wall", crown: "tank", ink: "#4E5552" },
  // ── 강동구, 마포구, 종로구, 성동구, 양천구, 노원구, 영등포구 ──
  "올림픽파크포레온아파트": { set: "lux", wall: "#E3E3E0", accent: "#979DA1", dark: "#4F565D", stone: "#7B7874", glass: "#7C96A5", frame: "#42474B", para: "#AEB2B3", stair: "dark", gable: "dark", stripe: "wall", pier: "accent", crown: "frame", logo: "FOREON", ink: "#F0F0EC", lit: 1.8, night: { hat: "white", edge: "white", foot: "warm" } },
  "고덕그라시움": { set: "lux", wall: "#E5E3DD", accent: "#8B8986", dark: "#55565A", stone: "#7E7973", glass: "#7F97A3", frame: "#42474B", para: "#BFBEB9", stair: "dark", gable: "wall", stripe: "dark", pier: "wall", crown: "cap", logo: "GRACIUM", ink: "#4B4846", lit: 1.6, night: { hat: "white", side: "white", foot: "warm" } },
  "마포래미안푸르지오": { set: "new", wall: "#E1E0DA", accent: "#7E8B87", dark: "#56635F", stone: "#8E8A84", glass: "#88A1A8", frame: "#7B7F80", para: "#C9CBC6", stair: "accent", gable: "wall", stripe: "dark", top: [2, "accent"], crown: "cap", ...raemian, night: { hat: "pure", foot: "warm" } },
  "경희궁자이": { set: "new", wall: "#DEDACF", accent: "#A58A6C", dark: "#5C5852", stone: "#8D857A", glass: "#86A0AC", frame: "#7B7F80", para: "#C6C0B2", stair: "accent", gable: "wall", stripe: "dark", top: [2, "dark"], crown: "frame", ...xi, ink: "#4F4A42", night: { hat: "warm", crown: "warm", foot: "warm" } },
  "서울숲트리마제": { set: "lux", wall: "#D3D8DB", accent: "#7D93A5", dark: "#3F5468", stone: "#8C8780", glass: "#6489A8", frame: "#42474B", para: "#7E97AA", stair: "accent", gable: "wall", stripe: "dark", pier: "wall", front: "curtain", crown: "fin", logo: "TRIMAGE", ink: "#F0F2F4", lit: 1.8, night: { hat: "cyan", edge: "white", foot: "warm" } },
  "목동신시가지": { set: "old", wall: "#E1DCCF", accent: "#A9B79F", para: "#EBE7DC", dark: "#6F9A82", stone: "#B4AB9B", glass: "#7E9A99", frame: "#CACAC2", stair: "accent", gable: "wall", crown: "tank", ink: "#4E5552", deck: "#7FA08A" },
  "상계주공": { set: "old", wall: "#E2E0D8", accent: "#B3BEB0", para: "#EBE7DC", dark: "#7F9084", stone: "#B4AB9B", glass: "#7E9A99", frame: "#CACAC2", stair: "accent", gable: "wall", crown: "tank", ink: "#4E5552" },
  "시범@1971": { set: "old", wall: "#DCD5C5", accent: "#B3A68F", para: "#EBE7DC", dark: "#8A806C", stone: "#B4AB9B", glass: "#7E9A99", frame: "#CACAC2", stair: "accent", gable: "wall", crown: "tank", ink: "#4E5552" },
  // ── 새로 지은 단지(scripts/tour_fresh.py) ──
  서대문센트럴아이파크: { set: "lux", wall: "#DDDDDB", accent: "#A9ABAC", dark: "#6B6966", stone: "#5B5855", glass: "#7C93A4", frame: "#45494C", para: "#B9BABA", stair: "dark", gable: "dark", stripe: "wall", pier: "accent", crown: "fin", logo: "I'PARK", ink: "#C8372E", lit: 2, night: { hat: "white", crown: "white", foot: "warm" } },
  "서울숲아이파크리버포레 1차": { set: "lux", wall: "#E8E8E6", accent: "#C9CCCE", dark: "#2F4560", stone: "#6F6C68", glass: "#6E8CA6", frame: "#3E4852", para: "#D6D8D8", stair: "dark", gable: "dark", stripe: "wall", pier: "wall", crown: "fin", logo: "I'PARK", ink: "#C8372E", lit: 2, night: { hat: "pure", edge: "pure", crown: "pure", foot: "warm" } },
  서울숲아이파크리버포레2차: { like: "서울숲아이파크리버포레 1차" },
  보문센트럴아이파크: { set: "lux", wall: "#E2DDD3", accent: "#A08F7C", dark: "#5D4A3E", stone: "#8C7E70", glass: "#7E93A0", frame: "#46423E", para: "#CFC7BA", stair: "dark", gable: "dark", stripe: "wall", pier: "accent", crown: "fin", logo: "I'PARK", ink: "#C8372E", lit: 2, night: { hat: "warm", crown: "warm", foot: "gold" } },
  e편한세상답십리아르테포레: { set: "lux", wall: "#DEDEDA", accent: "#8E9A9C", dark: "#5C6E74", stone: "#77736D", glass: "#7E98A2", frame: "#474D50", para: "#BFC2C0", stair: "dark", gable: "dark", stripe: "wall", pier: "accent", crown: "cap", logo: "e편한세상", ink: "#E08A3C", lit: 1.8, night: { hat: "warm", crown: "warm", foot: "warm" } },
  이수스위첸포레힐즈: { set: "lux", wall: "#E1DDD3", accent: "#9A9A96", dark: "#5A5E62", stone: "#7F7A73", glass: "#6F9AB0", frame: "#454B50", para: "#C9C5BB", stair: "dark", gable: "wall", stripe: "dark", pier: "accent", top: [2, "dark"], crown: "cap", logo: "SWITZEN", ink: "#3A444C", lit: 1.8, night: { hat: "warm", foot: "warm" } },
  센트레빌아스테리움시그니처: { set: "lux", wall: "#E6E8E9", accent: "#A5ACB0", dark: "#3B424A", stone: "#5E5B58", glass: "#7490A2", frame: "#353B41", para: "#C6CACC", stair: "dark", gable: "dark", stripe: "wall", pier: "wall", crown: "frame", logo: "ASTERIUM", ink: "#D8B36A", lit: 2, night: { hat: "gold", crown: "gold", foot: "gold" } },
  호반써밋개봉: { set: "lux", wall: "#E3E1DC", accent: "#9C5A44", dark: "#5C4A44", stone: "#77706A", glass: "#7892A4", frame: "#46494C", para: "#C3C0BA", stair: "accent", gable: "accent", stripe: "wall", pier: "accent", crown: "frame", logo: "SUMMIT", ink: "#F1ECE4", lit: 2, night: { hat: "warm", edge: "warm", foot: "warm" } },
};

// 이름난 곳이 아니면 이름에 든 상표와 지은 해로 고른다
const BRANDS = [
  [/아크로/, { set: "lux", wall: "#E3E2DD", accent: "#8F8C88", dark: "#4C5054", stone: "#6D6A66", glass: "#6F8896", frame: "#3D4246", para: "#6C7276", stair: "dark", gable: "dark", stripe: "wall", pier: "wall", crown: "frame", logo: "ACRO", ink: "#F0EDE6", lit: 2, night: { hat: "pure", rain: "pure", crown: "pure", foot: "gold" } }],
  [/디에이치|THE ?H/, { set: "lux", wall: "#DFDFDC", accent: "#6C7884", dark: "#3E444B", stone: "#77736D", glass: "#7492A8", frame: "#3B4046", para: "#9DA1A3", stair: "dark", gable: "dark", stripe: "accent", pier: "wall", crown: "fin", logo: "THE H", ink: "#F3F3F0", lit: 2.2, night: { hat: "white", edge: "white", foot: "warm" } }],
  [/르엘/, { like: "반포르엘" }],
  [/써밋/, { like: "반포센트럴푸르지오써밋" }],
  [/자이/, { set: "new", wall: "#DAD8D2", accent: "#7B848C", dark: "#4E565E", stone: "#8C8984", glass: "#8BA3B2", frame: "#454A4E", para: "#C6C5C0", stair: "accent", gable: "wall", stripe: "accent", top: [2, "accent"], crown: "frame", ...xi, ink: "#46525E", night: { hat: "white", edge: "white", crown: "white" } }],
  [/[래레]미안/, { set: "new", wall: "#E0DDD5", accent: "#9B9287", dark: "#6A645E", stone: "#99928A", glass: "#8AA1A8", frame: "#6C7073", para: "#CFCAC0", stair: "accent", gable: "wall", stripe: "dark", crown: "cap", ...raemian, night: { hat: "pure", side: "pure", foot: "warm" } }],
  [/푸르지오/, { set: "new", wall: "#E0DDD3", accent: "#8CA394", dark: "#5C6F68", stone: "#A39C8E", glass: "#8AA3A6", frame: "#8B9190", para: "#CDD0C4", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "푸르지오", ink: "#2F7A5C", lit: 1.6, night: { hat: "pure", side: "warm" } }],
  [/힐스테이트|현대홈타운/, { set: "new", wall: "#E0D9CC", accent: "#8E5F4A", dark: "#6A5A50", stone: "#A29686", glass: "#93A8B2", frame: "#5B5650", para: "#CFC6B6", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "HILLSTATE", ink: "#6E4636", lit: 1.6, night: { hat: "gold", crown: "gold", foot: "gold" } }],
  [/롯데캐슬|캐슬/, { set: "new", wall: "#DCCFB8", accent: "#9C7F5E", dark: "#6E5844", stone: "#9C8B74", glass: "#8FA2A4", frame: "#6B6256", para: "#CDBEA4", stair: "accent", gable: "wall", stripe: "accent", top: [2, "accent"], crown: "cap", logo: "LOTTE CASTLE", ink: "#7A5A34", lit: 1.6, night: { hat: "gold", crown: "gold", side: "gold", foot: "gold" } }],
  [/[e이] ?-?편한/, { set: "new", wall: "#E1DDD2", accent: "#C08A4E", dark: "#6F6A64", stone: "#A0988B", glass: "#90A6AC", frame: "#7A7D7E", para: "#D0CBBE", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "e편한세상", ink: "#C06A2A", lit: 1.6, night: { hat: "warm", side: "warm", foot: "warm" } }],
  [/아이파크|I ?'?PARK/i, { set: "new", wall: "#DEDCD6", accent: "#8A4A40", dark: "#5C5A58", stone: "#8E8A84", glass: "#8AA0AC", frame: "#4B4E50", para: "#C9C6BF", stair: "accent", gable: "wall", stripe: "accent", crown: "fin", logo: "I'PARK", ink: "#A03A30", lit: 1.6, night: { hat: "white", edge: "white", foot: "warm" } }],
  [/더 ?샵/, { set: "new", wall: "#DEDCD8", accent: "#5F7690", dark: "#46515E", stone: "#8E8B87", glass: "#86A0B2", frame: "#4A5056", para: "#C8C8C6", stair: "accent", gable: "wall", stripe: "accent", crown: "frame", logo: "THE SHARP", ink: "#2C4E78", lit: 1.6, night: { hat: "white", crown: "white", side: "white" } }],
  [/SK ?뷰|에스케이 ?뷰/i, { set: "new", wall: "#E1DDD4", accent: "#B0604A", dark: "#6A6664", stone: "#A09A90", glass: "#8CA3AC", frame: "#6B6F71", para: "#CFCAC0", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "SK VIEW", ink: "#C0442E", lit: 1.6, night: { hat: "warm", crown: "warm" } }],
  [/센트레빌/, { set: "new", wall: "#DDD8CD", accent: "#7F6E5E", dark: "#5A5049", stone: "#978C7F", glass: "#8CA1A8", frame: "#55524E", para: "#C9C2B4", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "CENTREVILLE", ink: "#5E4A3A", lit: 1.6, night: { hat: "warm", side: "warm", foot: "warm" } }],
  [/스위첸|KCC/, { set: "new", wall: "#DFDDD7", accent: "#6C8C9C", dark: "#4E5A62", stone: "#938F89", glass: "#88A1AE", frame: "#54595C", para: "#CAC9C4", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "SWITZEN", ink: "#2E5A74", lit: 1.6, night: { hat: "white", side: "white" } }],
  [/위브/, { set: "new", wall: "#DFDAD0", accent: "#A65A46", dark: "#665C56", stone: "#9C9488", glass: "#8CA2AA", frame: "#65686A", para: "#CCC6BA", stair: "accent", gable: "wall", stripe: "accent", crown: "cap", logo: "We've", ink: "#A83E34", lit: 1.6, night: { hat: "warm", foot: "warm" } }],
];

// 상표가 없는 단지: 지은 때의 흔한 색에서 고른다. 같은 단지의 동은 같은 것을 입는다
const PLAIN = {
  old: [
    { wall: "#DFD8C8", accent: "#A9B3AE", para: "#E9E3D5", dark: "#7E8A88", stone: "#B5AC9C", glass: "#7E9A98", frame: "#C8C7BE", stair: "accent", ink: "#55605E" },
    { wall: "#E1DACB", accent: "#C3A083", para: "#EAE4D7", dark: "#9A7459", stone: "#B7AC9A", glass: "#7F9B99", frame: "#CBC9C0", stair: "accent", stripe: "accent", ink: "#6A5342" },
    { wall: "#DCDAD0", accent: "#9DB2BC", para: "#E7E5DC", dark: "#6F8894", stone: "#B1ACA0", glass: "#7E9AA0", frame: "#C9CAC6", stair: "accent", stripe: "accent", ink: "#48606C" },
    { wall: "#DED8C6", accent: "#A3B08C", para: "#E8E3D3", dark: "#76865E", stone: "#B3AB99", glass: "#7E9A96", frame: "#C7C6BB", stair: "accent", ink: "#525C44" },
  ],
  mid: [
    { wall: "#E0DACC", accent: "#A8876C", para: "#D6CDBB", dark: "#7E6452", stone: "#A89D8C", glass: "#8AA2A4", frame: "#D9D6CC", stair: "accent", stripe: "accent", ink: "#6A5140" },
    { wall: "#DFDDD5", accent: "#7E98A8", para: "#D0D2CE", dark: "#5A7280", stone: "#A29E96", glass: "#87A0AA", frame: "#D8D8D2", stair: "accent", stripe: "accent", ink: "#44606E" },
    { wall: "#DEDACB", accent: "#93A486", para: "#D0CFBC", dark: "#6B7E60", stone: "#A59E8D", glass: "#88A19E", frame: "#D8D6CA", stair: "accent", stripe: "accent", ink: "#4E5E42" },
    { wall: "#E2D8CB", accent: "#B5766A", para: "#D9CABA", dark: "#8A5248", stone: "#A99B8C", glass: "#8AA1A2", frame: "#DAD5CB", stair: "accent", stripe: "accent", ink: "#7A463C" },
  ],
  new: [
    { wall: "#DDDAD2", accent: "#7F878D", para: "#C9C7C0", dark: "#525A60", stone: "#93908A", glass: "#8AA2AF", frame: "#4A4F52", stair: "accent", stripe: "accent", ink: "#48525A" },
    { wall: "#DFD6C6", accent: "#9A8168", para: "#CDC0AC", dark: "#6B5848", stone: "#A09280", glass: "#8FA3A8", frame: "#5C564E", stair: "accent", stripe: "accent", ink: "#6A5038" },
    { wall: "#E2DFD8", accent: "#A65F48", para: "#D0CCC3", dark: "#6C625C", stone: "#9A948C", glass: "#8CA3AE", frame: "#5A5D5F", stair: "accent", stripe: "accent", ink: "#8E4630" },
  ],
  lux: [
    { wall: "#E1E0DB", accent: "#8D8B88", para: "#B9B8B4", dark: "#4D5155", stone: "#75726D", glass: "#7B95A4", frame: "#3E4347", stair: "dark", gable: "dark", stripe: "wall", pier: "wall", ink: "#EFEDE8" },
    { wall: "#D9D3C8", accent: "#7A6A5C", para: "#A89D8F", dark: "#4B4642", stone: "#7C7268", glass: "#8096A0", frame: "#403E3C", stair: "accent", gable: "accent", stripe: "wall", pier: "accent", ink: "#F0EBE2" },
  ],
};
const CROWN = { old: "tank", mid: "box", new: "cap", lux: "frame" };
const NIGHT = { new: [{ hat: "warm", crown: "warm", foot: "warm" }, { hat: "white", side: "white" }, { hat: "pure", side: "pure", foot: "warm" }], lux: [{ hat: "white", edge: "white", foot: "warm" }, { hat: "gold", rain: "gold", foot: "gold" }] };

const bare = (name) => name.replace(/\s|-/g, "").replace(/^[레]미안/, "래미안"), made = new Map(), index = new Map();
export const ALL = []; // 쓰는 카드의 목록. 차례가 곧 그림에서의 자리라서 일꾼과 화면에서 같아야 한다
const keep = (id, card) => { const own = card.like ? { ...CARDS[card.like], ...card } : card, one = { gable: "wall", crown: CROWN[own.set], ...own, id: ALL.length, name: id }; ALL.push(one); return one; };
for (const [name, card] of Object.entries(CARDS)) index.set(bare(name), keep(name, card));
const BRANDED = BRANDS.map(([rule, card]) => [rule, { new: keep(rule.source, card), lux: keep(`${rule.source}+`, { ...(card.like ? CARDS[card.like] : card), set: "lux", pier: "wall" }), mid: keep(`${rule.source}-`, { ...(card.like ? CARDS[card.like] : card), set: "mid", crown: "box", top: null, night: null }) }]);
const COMMON = Object.fromEntries(Object.entries(PLAIN).map(([set, list]) => [set, list.map((card, i) => keep(`${set}${i}`, { set, ...card, night: NIGHT[set]?.[i % NIGHT[set].length] }))]));

const hash = (text) => { let h = 7; for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };

// 단지의 이름, 지은 해, 층수로 카드를 고른다
export function cardOf(name, year, floors, spot = 0) {
  const plain = bare(name), own = index.get(`${plain}@${year}`) || index.get(plain) || index.get(plain.replace(/제?\d+(차|단지)|\(.*\)/g, "")); // 몇 차, 몇 단지는 같은 옷을 입는다
  if (own && !(own.set === "old" && year > 2004)) return own; // 헌 단지의 이름으로 새로 지은 집은 제 해의 옷을 입는다
  const era = !year ? (floors > 25 ? "lux" : floors > 16 ? "new" : "mid") : year < 1994 ? "old" : year < 2005 ? "mid" : year < 2015 ? "new" : "lux", key = `${name || spot}|${era}${floors > 6 ? "" : "|low"}`;
  if (made.has(key)) return made.get(key);
  const brand = era !== "old" && floors > 6 && BRANDED.find(([rule]) => rule.test(name)), list = COMMON[era], one = brand ? brand[1][era] : list[hash(key) % list.length];
  made.set(key, one);
  return one;
}
