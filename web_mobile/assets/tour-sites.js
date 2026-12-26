// 3D 임장에서 하나하나 공들여 세우는 큰 건물의 자리표. 모양은 tour-site-<책>.js에 있고, 그 동네에 다가갈 때만 받아 온다.
// 자리는 모두 0_0 조각의 한가운데(아크로리버파크)에서 동쪽 x, 북쪽 y(m)다. 조각 파일은 그대로 두고, 지도에서 온 집 가운데
// drops에 든 것(가운데가 [x, y]에서 r m 안)만 빼고 그 자리에 세우므로 자료를 다시 만들지 않아도 된다.
//   name  이동 메뉴와 드론에서 붙는 이름, short 좁은 단추에 넣을 이름, gu 구, at 이름이 붙는 자리와 높이 [x, y, 높이], stand 이동 메뉴로 찾아가면 서는 자리(at을 보고 선다. 없으면 메뉴에 넣지 않는다)
//   clear 지도에는 공사장으로 적힌 땅 [x, y, r]. 그 안에는 짓다 만 아파트를 세우지 않는다
//   calm 가로등과 세워 둔 차를 놓지 않을 뜰 [[서, 남, 동, 북], ...]
//   parts 따로 지을 덩어리 [모양, x, y, far 2km 밖에서도 보일지]. (x, y)가 든 조각이 짓는다
export const SITES = [
  { name: "신세계백화점 강남점", short: "신세계 강남점", gu: "서초구", book: "banpo", at: [895, -150, 66], stand: [872, -72], drops: [[924.5, -201.4, 8]], parts: [["shinsegae", 905, -160, true]] },
  { name: "JW 메리어트 호텔 서울", gu: "서초구", book: "banpo", at: [947, -250, 152], drops: [], parts: [] },
  { name: "센트럴시티터미널", gu: "서초구", book: "banpo", at: [850, -300, 14], drops: [[869.5, -263, 8], [815.3, -248, 8], [915, -356, 10]], parts: [["centralGate", 845, -118], ["centralDeck", 850, -270], ["famille", 915, -356]] },
  { name: "서울고속버스터미널", short: "고속버스터미널", gu: "서초구", book: "banpo", at: [1029, -145, 58], stand: [1000, -48], drops: [[1026.6, -143.3, 8]], parts: [["express", 1029, -145, true]] },
  { name: "예술의전당 오페라하우스", short: "예술의전당", gu: "서초구", book: "arts", at: [1744, -3003, 98], stand: [1652, -3041], drops: [[1764, -3003, 12], [1821.5, -2952.5, 6]], parts: [["opera", 1744, -3003, true], ["plaza", 1660, -3012]] },
  { name: "예술의전당 음악당", gu: "서초구", book: "arts", at: [1553, -3022, 92], drops: [[1565, -3022, 8]], parts: [["concert", 1553, -3022, true]] },
  { name: "한가람미술관", gu: "서초구", book: "arts", at: [1773, -2898, 72], drops: [[1785, -2894, 8], [1650, -2935, 10]], parts: [["hangaram", 1773, -2898], ["design", 1650, -2935], ["vitamin", 1705, -2905]] },
  { name: "서예박물관", gu: "서초구", book: "arts", at: [1580, -3104, 88], drops: [[1580, -3108, 10], [1653, -3165, 14]], parts: [["calligraphy", 1580, -3104], ["studios", 1653, -3165]] },
  { name: "국립국악원", gu: "서초구", book: "arts", at: [1290, -3175, 96], drops: [[1295, -3172, 14], [1368, -3115, 6], [1371, -3211, 6]], parts: [["gugak", 1295, -3172]] },
  { name: "삼성전자 서초사옥", short: "삼성타운", gu: "서초구", book: "gangnam", at: [2905, -1075, 200], stand: [2884, -984], drops: [[2904.7, -1075.1, 8]], parts: [["samsungC", 2905, -1075, true]] },
  { name: "삼성생명 서초타워", gu: "서초구", book: "gangnam", at: [2799, -1063, 151], drops: [[2798.9, -1062.7, 6]], parts: [["samsungA", 2799, -1063, true]] },
  { name: "삼성화재 서초사옥", gu: "서초구", book: "gangnam", at: [2840, -1153, 151], drops: [[2839.8, -1152.5, 6]], parts: [["samsungB", 2840, -1153, true]] },
  { name: "GT타워", gu: "서초구", book: "gangnam", at: [2830, -922, 132], stand: [2795, -1000], drops: [[2830, -922.5, 6], [2822.1, -937.2, 3]], parts: [["gt", 2830, -922, true]] },
  { name: "부띠크모나코", gu: "서초구", book: "gangnam", at: [2696, -986, 108], stand: [2760, -1012], drops: [[2695.6, -985.9, 6]], parts: [["monaco", 2696, -986, true]] },
  { name: "교보타워", gu: "서초구", book: "gangnam", at: [2659, -281, 120], stand: [2716, -196], drops: [[2658.8, -281.3, 6]], parts: [["kyobo", 2659, -281, true]] },
  { name: "대법원", gu: "서초구", book: "seocho", at: [994, -1547, 108], stand: [1034, -1652], drops: [[994.3, -1546.7, 8]], parts: [["supreme", 994, -1547, true]] },
  { name: "서울법원종합청사", short: "법원종합청사", gu: "서초구", book: "seocho", at: [1541, -1140, 122], stand: [1582, -1244], drops: [[1543.7, -1136.6, 8], [1553.8, -1172, 4]], parts: [["court", 1544, -1137, true]] },
  { name: "대검찰청", gu: "서초구", book: "seocho", at: [990, -1373, 95], drops: [[990, -1373.1, 6]], parts: [["spo", 990, -1373, true]] },
  { name: "서울중앙지방검찰청", gu: "서초구", book: "seocho", at: [1236, -1249, 105], drops: [[1241.6, -1245.5, 8]], parts: [["dpo", 1242, -1246, true]] },
  { name: "서울고등검찰청", gu: "서초구", book: "seocho", at: [1149, -1224, 99], drops: [[1148.8, -1224, 6]], parts: [["hpo", 1149, -1224, true]] },
  { name: "서울성모병원", gu: "서초구", book: "seocho", at: [954, -509, 108], stand: [846, -462], drops: [[953.9, -509.2, 8]], parts: [["stmary", 954, -509, true]] },
  { name: "가톨릭대학교 성의교정", gu: "서초구", book: "seocho", at: [1003, -783, 46], drops: [[1003.2, -783.1, 8], [1107.4, -635.3, 8]], parts: [["annex", 1003, -783], ["lab", 1107, -635, true]] },
  { name: "국립중앙도서관", gu: "서초구", book: "seocho", at: [787, -964, 64], stand: [903, -996], drops: [[787.2, -964.2, 6], [856.3, -926.6, 6], [849.4, -887.4, 5], [894, -957.5, 4]], parts: [["library", 787, -964, true], ["digital", 856, -927]] },
  { name: "사랑의교회", gu: "서초구", book: "seocho", at: [1205, -1733, 66], stand: [1262, -1790], drops: [[1205.1, -1733.1, 6], [1230.0, -1771.4, 22], [1220.3, -1748.4, 20], [1186.9, -1695.2, 5], [1188.9, -1663.9, 18], [1208.1, -1693.9, 14]], parts: [["sarang", 1205, -1733, true]] },
  { name: "국제전자센터", gu: "서초구", book: "yangjae", at: [2096, -2388, 148], stand: [2056, -2331], drops: [[2101.8, -2395.5, 6]], parts: [["ietc", 2102, -2395, true]] },
  { name: "한전아트센터", gu: "서초구", book: "yangjae", at: [2990, -2278, 88], stand: [3038, -2202], drops: [[2979.6, -2296, 6]], parts: [["kepco", 2980, -2296, true]] },
  { name: "현대자동차그룹 본사", short: "현대차 본사", gu: "서초구", book: "yangjae", at: [4301, -4653, 112], stand: [4401, -4551], drops: [[4271.4, -4681.2, 6], [4330.1, -4625.9, 6]], parts: [["hyundai", 4301, -4653, true]] },
  { name: "LG전자 서초R&D캠퍼스", gu: "서초구", book: "yangjae", at: [3619, -5046, 130], stand: [3645, -4991], drops: [[3569.7, -5016.5, 8]], parts: [["lg", 3590, -5030, true]] },
  { name: "aT센터", gu: "서초구", book: "yangjae", at: [4022, -4245, 66], stand: [4076, -4186], drops: [[3984, -4224.6, 8]], parts: [["at", 4000, -4225, true]] },
  { name: "트레이드타워", short: "코엑스", gu: "강남구", book: "coex", at: [5911, 442, 238], stand: [5994, 446], drops: [[5911, 442.2, 6]], parts: [["trade", 5911, 442, true]] },
  { name: "파르나스타워", gu: "강남구", book: "coex", at: [5926, 352, 192], stand: [5978, 296], drops: [[5894.5, 325.7, 6]], parts: [["parnas", 5895, 326, true]] },
  { name: "그랜드 인터컨티넨탈 서울 파르나스", gu: "강남구", book: "coex", at: [5895, 288, 118], drops: [], parts: [] },
  { name: "코엑스", gu: "강남구", book: "coex", at: [5752, 780, 46], stand: [5688, 812], drops: [[5718.2, 692.3, 8], [5818.4, 510.1, 6]], parts: [["coex", 5718, 692, true], ["drum", 5818, 510]] },
  { name: "별마당도서관", gu: "강남구", book: "coex", at: [5841, 415, 32], drops: [[5840.9, 415.2, 5]], parts: [["library", 5841, 415]] },
  { name: "케이팝스퀘어", gu: "강남구", book: "coex", at: [5962, 391, 38], stand: [6012, 378], drops: [[5943.5, 400.7, 5]], parts: [["artium", 5944, 401]] },
  { name: "아셈타워", gu: "강남구", book: "coex", at: [5808, 737, 180], drops: [[5807.7, 737.2, 6]], parts: [["asem", 5808, 737, true]] },
  { name: "현대백화점 무역센터점", short: "현대백화점 무역점", gu: "강남구", book: "coex", at: [5806, 255, 74], stand: [5850, 196], drops: [[5805.9, 254.7, 6]], parts: [["hyundaiStore", 5806, 255]] },
  { name: "한국도심공항터미널", gu: "강남구", book: "coex", at: [5779, 368, 56], drops: [[5779, 368.2, 6], [5754.9, 357.7, 4], [5682.2, 432.4, 4]], parts: [["airport", 5779, 368], ["airTower", 5682, 432, true]] },
  { name: "오크우드 프리미어 코엑스센터", gu: "강남구", book: "coex", at: [5649, 512, 134], drops: [[5649.4, 511.6, 4]], parts: [["oakwood", 5649, 512, true]] },
  { name: "웨스틴 서울 파르나스", gu: "강남구", book: "coex", at: [5578, 720, 120], drops: [[5578.2, 720.4, 6]], parts: [["westin", 5578, 720, true]] },
  { name: "세븐럭카지노 강남코엑스점", gu: "강남구", book: "coex", at: [5609, 614, 38], drops: [[5609.4, 613.9, 6]], parts: [["sevenluck", 5609, 614]] },
  { name: "강남파이낸스센터", gu: "강남구", book: "teheran", at: [3752, -699, 246], stand: [3716, -622], drops: [[3752.1, -698.8, 6]], parts: [["gfc", 3752, -699, true]] },
  { name: "GS타워", gu: "강남구", book: "teheran", at: [3850, -465, 218], drops: [[3849.9, -464.7, 5]], parts: [["gs", 3850, -465, true]] },
  { name: "현대모비스 본사", gu: "강남구", book: "teheran", at: [3806, -494, 160], drops: [[3806.1, -494, 5]], parts: [["mobis", 3806, -494, true]] },
  { name: "포스코센터", gu: "강남구", book: "teheran", at: [5490, -50, 160], stand: [5452, 34], drops: [[5484.9, -56.1, 6]], parts: [["posco", 5485, -56, true]] },
  { name: "DB금융센터", gu: "강남구", book: "teheran", at: [5362, -54, 178], drops: [[5362.1, -54.3, 4]], parts: [["db", 5362, -54, true]] },
  { name: "섬유센터", gu: "강남구", book: "teheran", at: [5879, 130, 96], drops: [[5879.2, 130, 5]], parts: [["textile", 5879, 130]] },
  { name: "글라스타워", gu: "강남구", book: "teheran", at: [6075, 191, 154], drops: [[6075.1, 191.2, 5]], parts: [["glasstower", 6075, 191, true]] },
  { name: "파크 하얏트 서울", gu: "강남구", book: "teheran", at: [6195, 246, 118], drops: [[6195.7, 248.1, 5]], parts: [["hyatt", 6196, 248, true]] },
  { name: "KT&G타워", gu: "강남구", book: "teheran", at: [6296, 29, 146], drops: [[6295.9, 28.8, 6]], parts: [["ktng", 6296, 29, true]] },
  { name: "롯데월드타워", gu: "송파구", book: "jamsil", at: [9594, 690, 572], stand: [9500, 610], drops: [[9593.7, 690.5, 8]], parts: [["tower", 9594, 690, true]] },
  { name: "롯데월드몰", gu: "송파구", book: "jamsil", at: [9742, 800, 78], stand: [9668, 716], drops: [[9741.7, 823.3, 8]], parts: [["mall", 9742, 823, true]] },
  { name: "에비뉴엘 월드타워점", gu: "송파구", book: "jamsil", at: [9510, 735, 74], drops: [[9531.1, 725.3, 8]], parts: [["avenuel", 9531, 725, true]] },
  { name: "롯데월드 어드벤처", short: "롯데월드", gu: "송파구", book: "jamsil", at: [9198, 525, 58], stand: [9216, 412], drops: [[9198.1, 525.2, 8], [9039, 587.1, 6], [9033.9, 514.5, 6], [9066.7, 458.1, 6], [8953.4, 517.3, 6]], parts: [["adventure", 9199, 525, true], ["annex", 9039, 560, true]] },
  { name: "롯데호텔 월드", gu: "송파구", book: "jamsil", at: [9337, 563, 142], drops: [[9365.5, 569.7, 6]], parts: [["hotel", 9337, 563, true]] },
  { name: "롯데백화점 잠실점", gu: "송파구", book: "jamsil", at: [9310, 650, 68], stand: [9374, 688], drops: [[9301.7, 646.3, 6], [9162.7, 625.4, 6]], parts: [["store", 9302, 646, true]] },
  { name: "샤롯데씨어터", gu: "송파구", book: "jamsil", at: [9349, 488, 40], stand: [9416, 486], drops: [[9348.9, 487.7, 6]], parts: [["charlotte", 9349, 488]] },
  { name: "서울놀이마당", gu: "송파구", book: "jamsil", at: [9196, 341, 18], drops: [[9199.8, 338.2, 5]], parts: [["yard", 9196, 341]] },
  { name: "매직아일랜드", gu: "송파구", book: "magic", at: [9358, 287, 64], stand: [9376, 252], drops: [[9360, 285, 112]], parts: [["castle", 9359, 287, true], ["atlantis", 9285, 281, true], ["rides", 9390, 270, true], ["village", 9390, 245], ["monorail", 9345, 310]] },
  { name: "올림픽주경기장", gu: "송파구", book: "sports", at: [6957, 1059, 66], stand: [6998, 902], drops: [[6956.6, 1059.2, 8]], clear: [7010, 960, 620], parts: [["olympic", 6957, 1059, true]] },
  { name: "잠실야구장", gu: "송파구", book: "sports", at: [6873, 651, 48], stand: [6924, 780], drops: [[6873.2, 650.9, 8]], parts: [["ballpark", 6873, 651, true]] },
  { name: "잠실체육관", gu: "송파구", book: "sports", at: [7236, 1097, 40], drops: [[7235.8, 1097.3, 6]], parts: [["arena", 7236, 1097, true]] },
  { name: "잠실학생체육관", gu: "송파구", book: "sports", at: [7180, 652, 40], stand: [7110, 640], drops: [[7180.3, 651.9, 6]], parts: [["students", 7180, 652, true]] },
  { name: "잠실실내수영장", gu: "송파구", book: "sports", at: [7248, 903, 36], drops: [[7248.5, 903.2, 6], [7275.2, 818.4, 5], [7291, 793.1, 4]], parts: [["pool", 7248, 903, true]] },
  { name: "한남더힐 테라스하우스", gu: "용산구", book: "hannam", at: [1378, 3505, 24], drops: [[1343.1, 3409.5, 5], [1292.5, 3405.2, 5], [1303, 3452.5, 9], [1379.3, 3478.8, 5], [1331.3, 3496.7, 5], [1331.2, 3560.1, 5], [1377.1, 3529.3, 5], [1403.7, 3555.7, 5], [1440.5, 3520.6, 5], [1472.8, 3558.2, 5], [1441.5, 3598.2, 9]], parts: [["theHill", 1378, 3480, true], ["hillNorth", 1443, 3604, true]] },
  { name: "래미안첼리투스 구름다리", gu: "용산구", book: "ichon", at: [-1237, 1186, 68], drops: [], parts: [["chelitus", -1238, 1184, true]] },
  { name: "광화문", gu: "종로구", book: "palace", at: [-1517, 7726, 42], stand: [-1514, 7652], drops: [[-1505, 7765, 76]], parts: [["gwanghwamun", -1517, 7726, true], ["dongsip", -1290, 7746]] },
  { name: "경복궁 근정전", short: "경복궁", gu: "종로구", book: "palace", at: [-1504, 8018, 52], stand: [-1509, 7955], drops: [[-1480, 7985, 185]], calm: [[-1692, 7664, -1345, 8210], [-1545, 8210, -1375, 8600]], parts: [["heungnyemun", -1513, 7900], ["geunjeongjeon", -1504, 8018, true], ["inner", -1500, 8110], ["east", -1400, 8110], ["eastWall", -1288, 7990]] },
  { name: "경회루", gu: "종로구", book: "palace", at: [-1590, 8151, 46], stand: [-1640, 8088], drops: [[-1592.5, 8151.1, 8], [-1762.7, 8041.1, 6], [-1616, 8016.9, 5], [-1667, 8017.2, 5], [-1732, 7959.4, 6], [-1721.8, 7994, 5], [-1640, 7984.3, 5], [-1657, 7985, 8], [-1673.8, 7985, 5]], parts: [["gyeonghoeru", -1592, 8151, true], ["yeongchumun", -1763, 8041]] },
  { name: "향원정", gu: "종로구", book: "palace", at: [-1497, 8440, 46], stand: [-1500, 8384], drops: [[-1470, 8190, 130], [-1515, 8350, 45], [-1493, 8535, 75], [-1500.2, 8441.1, 6]], parts: [["north", -1500, 8270], ["hyangwonjeong", -1497, 8440]] },
  { name: "국립민속박물관", gu: "종로구", book: "palace", at: [-1338, 8340, 70], stand: [-1346, 8262], drops: [[-1330, 8360.4, 8], [-1365.8, 8339.2, 6], [-1290.1, 8340.7, 8], [-1360, 8432, 16]], parts: [["folk", -1330, 8360, true]] },
  { name: "숭례문", gu: "중구", book: "gates", at: [-1648, 5957, 38], stand: [-1678, 5921], drops: [[-1648, 5956.5, 22]], clear: [-1652, 5945, 34], calm: [[-1684, 5896, -1614, 5984]], parts: [["sungnyemun", -1648, 5957, true]] },
  { name: "흥인지문", gu: "종로구", book: "gates", at: [1376, 7194, 38], stand: [1341, 7180], drops: [[1383.2, 7193, 14], [1373.5, 7194.3, 10]], clear: [1388, 7193, 30], calm: [[1356, 7160, 1416, 7222]], parts: [["heunginjimun", 1376, 7194, true]] },
  { name: "보신각", gu: "종로구", book: "gates", at: [-913, 7044, 32], stand: [-914, 7016], drops: [[-913, 7044, 6]], clear: [-913, 7036, 20], parts: [["bosingak", -913, 7044]] },
  { name: "덕수궁", gu: "중구", book: "deoksu", at: [-1692, 6604, 44], stand: [-1702, 6552], drops: [[-1690, 6600, 95], [-1590, 6600, 66], [-1542.8, 6516.4, 12], [-1621, 6675, 13], [-1759.9, 6526.7, 5]], calm: [[-1806, 6512, -1526, 6682]], parts: [["junghwajeon", -1692, 6604, true], ["seogeodang", -1680, 6650], ["hamnyeongjeon", -1610, 6612], ["jeonggwanheon", -1620, 6675], ["daehanmun", -1543, 6516], ["eastWall", -1540, 6640], ["southWall", -1700, 6500], ["northWall", -1700, 6705]] },
  { name: "석조전", gu: "중구", book: "deoksu", at: [-1748, 6668, 44], stand: [-1744, 6622], drops: [[-1767.9, 6642.8, 6], [-1803, 6679, 8]], parts: [["seokjojeon", -1748, 6668, true], ["seogwan", -1790, 6611, true]] },
  { name: "돈덕전", gu: "중구", book: "deoksu", at: [-1797, 6752, 44], stand: [-1796, 6718], drops: [[-1798, 6754, 11]], parts: [["dondeokjeon", -1797, 6752]] },
  { name: "서울시청", gu: "중구", book: "cityhall", at: [-1382, 6696, 62], stand: [-1408, 6588], drops: [[-1377.4, 6700.4, 4], [-1375.3, 6704.2, 4], [-1332.3, 6698, 5], [-1328.3, 6720.9, 6]], parts: [["cityhall", -1377, 6700, true]] },
  { name: "서울도서관", gu: "중구", book: "cityhall", at: [-1422, 6660, 44], stand: [-1424, 6604], drops: [[-1421.9, 6689.7, 5], [-1441, 6674, 14]], parts: [["library", -1422, 6655, true]] },
  { name: "성공회 서울주교좌성당", short: "성공회성당", gu: "중구", book: "cityhall", at: [-1591, 6740, 40], stand: [-1549, 6712], drops: [[-1589, 6738, 22]], parts: [["anglican", -1591, 6740, true]] },
  { name: "환구단", gu: "중구", book: "cityhall", at: [-1267, 6514, 32], stand: [-1274, 6492], drops: [[-1264, 6517, 8]], parts: [["hwangudan", -1267, 6514]] },
  { name: "서울역", gu: "용산구", book: "station", at: [-2010, 5335, 56], stand: [-1960, 5372], drops: [[-2057.5, 5367.8, 6], [-1971.7, 5409.4, 6], [-1982, 5453, 6]], parts: [["station", -2050, 5360, true]] },
  { name: "문화역서울284", gu: "중구", book: "station", at: [-1976, 5500, 48], stand: [-1936, 5490], drops: [[-1979.3, 5500.1, 4], [-1997.8, 5533.9, 4]], parts: [["culture", -1979, 5500, true]] },
  { name: "서울스퀘어", gu: "중구", book: "station", at: [-1790, 5459, 102], stand: [-1846, 5470], drops: [[-1788.4, 5459.1, 6]], parts: [["square", -1788, 5459, true]] },
  { name: "신세계백화점 본점", short: "신세계 본점", gu: "중구", book: "sogong", at: [-1130, 6064, 40], stand: [-1112, 6106], drops: [[-1137.2, 6061.1, 4]], parts: [["shinsegae", -1137, 6061, true]] },
  { name: "신세계백화점 신관", short: "신세계 신관", gu: "중구", book: "sogong", at: [-1166, 5998, 106], stand: [-1108, 5996], drops: [[-1170.1, 5996.9, 4]], parts: [["annex", -1170, 5997, true]] },
  { name: "신세계 더 헤리티지", short: "더 헤리티지", gu: "중구", book: "sogong", at: [-1192, 6076, 36], stand: [-1186, 6104], drops: [[-1192.4, 6074.3, 4]], parts: [["heritage", -1192, 6074, true]] },
  { name: "한국은행 화폐박물관", short: "화폐박물관", gu: "중구", book: "sogong", at: [-1190, 6180, 36], stand: [-1160, 6146], drops: [[-1197.1, 6187.3, 5]], parts: [["bokmuseum", -1197, 6187, true], ["fountain", -1139, 6126]] },
  { name: "한국은행", gu: "중구", book: "sogong", at: [-1256, 6240, 78], stand: [-1232, 6218], drops: [[-1260.9, 6237.4, 5]], parts: [["bok", -1255, 6240, true]] },
  { name: "롯데백화점 본점", short: "롯데 본점", gu: "중구", book: "sogong", at: [-1070, 6540, 60], stand: [-1032, 6562], drops: [[-1150.1, 6551.9, 5]], parts: [["lotte", -1110, 6550, true]] },
  { name: "롯데호텔 서울", short: "롯데호텔", gu: "중구", book: "sogong", at: [-1120, 6541, 156], stand: [-1150, 6592], drops: [], parts: [] },
  { name: "롯데백화점 에비뉴엘", short: "에비뉴엘", gu: "중구", book: "sogong", at: [-1083, 6482, 120], stand: [-1042, 6470], drops: [[-1083.1, 6482.5, 5]], parts: [["avenuel", -1083, 6482, true]] },
  { name: "명동성당", gu: "중구", book: "namsan", at: [-594, 6320, 58], stand: [-618, 6372], drops: [[-589.9, 6316.6, 5]], parts: [["myeongdong", -590, 6317, true]] },
  { name: "N서울타워", gu: "용산구", book: "namsan", at: [-500, 4987, 250], stand: [-520, 5026], drops: [], parts: [["ntower", -500, 4987, true], ["octagon", -532, 5024]] },
  { name: "동대문디자인플라자", short: "DDP", gu: "중구", book: "ddp", at: [1376, 6690, 44], stand: [1262, 6642], drops: [[1379.9, 6714.1, 6]], parts: [["ddp", 1370, 6690, true], ["mast", 1462, 6838]] },
  { name: "광화문광장 세종대왕상", short: "세종대왕상", gu: "종로구", book: "hwamun", at: [-1512, 7377, 20], stand: [-1512, 7352], drops: [[-1512, 7388, 6]], parts: [["sejong", -1512, 7377]] },
  { name: "이순신 장군상", gu: "종로구", book: "hwamun", at: [-1513, 7185, 26], stand: [-1513, 7164], drops: [], parts: [["yisunsin", -1513, 7185]] },
  { name: "세종문화회관", gu: "종로구", book: "hwamun", at: [-1600, 7361, 42], stand: [-1546, 7340], drops: [[-1615.2, 7361.1, 5]], parts: [["sejongcenter", -1610, 7361, true]] },
  { name: "교보생명", gu: "종로구", book: "hwamun", at: [-1427, 7174, 112], stand: [-1462, 7156], drops: [[-1427.1, 7174.2, 5]], parts: [["kyobo", -1427, 7174, true]] },
  { name: "정부서울청사", gu: "종로구", book: "hwamun", at: [-1666, 7615, 94], stand: [-1620, 7600], drops: [[-1666.1, 7615.2, 5], [-1641.7, 7615.5, 4], [-1643, 7611.8, 4], [-1691.9, 7613.9, 4]], parts: [["government", -1666, 7615, true]] },
  { name: "서울파이낸스센터", gu: "중구", book: "hwamun", at: [-1390, 6893, 140], stand: [-1456, 6886], drops: [[-1390.5, 6893.1, 5]], parts: [["sfc", -1390, 6893, true]] },
  { name: "종로타워", gu: "종로구", book: "hwamun", at: [-918, 7152, 148], stand: [-950, 7116], drops: [[-918.5, 7152, 5]], parts: [["jongno", -918, 7152, true]] },
  { name: "파크원 타워1", gu: "영등포구", book: "yeouido", at: [-5898, 2258, 340], stand: [-5960, 2330], drops: [[-5897.9, 2257.8, 6]], parts: [["parc1", -5898, 2258, true]] },
  { name: "파크원 타워2", gu: "영등포구", book: "yeouido", at: [-5839, 2304, 274], drops: [[-5839.1, 2304.4, 6]], parts: [["parc2", -5839, 2304, true]] },
  { name: "더현대 서울", gu: "영등포구", book: "yeouido", at: [-5791, 2176, 74], stand: [-5872, 2140], drops: [[-5763.9, 2143.1, 6], [-5814.4, 2211.6, 6], [-5706.9, 2179.8, 5], [-5837.5, 2118.9, 3], [-5847, 2130.8, 3], [-5877.1, 2171.3, 3]], parts: [["hyundai", -5791, 2176, true]] },
  { name: "페어몬트 앰배서더", gu: "영등포구", book: "yeouido", at: [-5739, 2094, 122], drops: [[-5739.4, 2094.2, 5]], parts: [["fairmont", -5739, 2094, true]] },
  { name: "원 IFC", gu: "영등포구", book: "yeouido", at: [-6001, 2176, 200], drops: [[-6000.8, 2176, 5]], parts: [["ifc1", -6001, 2176, true]] },
  { name: "투 IFC", gu: "영등포구", book: "yeouido", at: [-6105, 2094, 192], drops: [[-6105.3, 2093.8, 5]], parts: [["ifc2", -6105, 2094, true]] },
  { name: "쓰리 IFC", gu: "영등포구", book: "yeouido", at: [-6014, 2081, 300], stand: [-6046, 2174], drops: [[-6013.9, 2080.7, 5]], parts: [["ifc3", -6014, 2081, true]] },
  { name: "콘래드 서울", gu: "영등포구", book: "yeouido", at: [-5947, 2115, 208], drops: [[-5947.1, 2115.5, 5]], parts: [["conrad", -5947, 2115, true]] },
  { name: "IFC몰", gu: "영등포구", book: "yeouido", at: [-6046, 2141, 22], drops: [[-6045.7, 2140.9, 5], [-6065, 2029.1, 5]], parts: [["gateNorth", -6046, 2141], ["gateSouth", -6065, 2029]] },
  { name: "63빌딩", gu: "영등포구", book: "yeouido", at: [-4750, 1501, 286], stand: [-4700, 1590], drops: [[-4750.2, 1501.2, 5], [-4792, 1470.9, 5], [-4763.3, 1517.5, 4], [-4736.3, 1482.6, 4]], parts: [["sixty", -4750, 1501, true]] },
  { name: "FKI타워", gu: "영등포구", book: "yeouido", at: [-6543, 1759, 258], stand: [-6592, 1822], drops: [[-6542.9, 1759.5, 5], [-6516.3, 1819.9, 3], [-6553.9, 1788.3, 3]], parts: [["fki", -6543, 1759, true]] },
  { name: "LG트윈타워", gu: "영등포구", book: "yeouido", at: [-5723, 2402, 146], stand: [-5746, 2470], drops: [[-5770.9, 2369.5, 5], [-5666.7, 2424.4, 5], [-5722.9, 2402.2, 5]], parts: [["lg1", -5771, 2369, true], ["lg2", -5667, 2424, true], ["lghall", -5723, 2402]] },
  { name: "국회의사당", gu: "영등포구", book: "assembly", at: [-7054, 2838, 84], stand: [-6958, 2712], drops: [[-7053.8, 2838.3, 8]], calm: [[-7010, 2650, -6880, 2770]], parts: [["assembly", -7054, 2838, true], ["peace", -6918, 2664]] },
  { name: "국회도서관", gu: "영등포구", book: "assembly", at: [-6785, 2765, 44], drops: [[-6785.5, 2764.7, 6]], parts: [["library", -6785, 2765, true]] },
  { name: "여의도순복음교회", short: "순복음교회", gu: "영등포구", book: "assembly", at: [-6255, 2736, 52], stand: [-6300, 2640], drops: [[-6255, 2736.4, 6]], parts: [["fullgospel", -6255, 2736, true]] },
  { name: "국립중앙박물관", gu: "용산구", book: "yongsan", at: [-1225, 1950, 48], stand: [-1268, 1880], drops: [[-1207, 1962.7, 8]], calm: [[-1322, 1866, -1218, 1996]], parts: [["museum", -1207, 1962, true]] },
  { name: "전쟁기념관", gu: "용산구", book: "yongsan", at: [-1492, 3393, 54], stand: [-1488, 3256], drops: [[-1491.5, 3393.4, 8]], calm: [[-1558, 3252, -1428, 3358]], parts: [["warmemorial", -1491, 3393, true], ["sword", -1485, 3201]] },
  { name: "용산역", gu: "용산구", book: "yongsan", at: [-2560, 2560, 56], stand: [-2486, 2502], drops: [[-2595, 2596, 10], [-2574.2, 2542.1, 4], [-2555.5, 2530.2, 4], [-2560, 2510.6, 4], [-2587, 2488.3, 4], [-2508.5, 2511.5, 3], [-2492.8, 2541, 3]], parts: [["ipark", -2595, 2596, true]] },
  { name: "아모레퍼시픽 본사", short: "아모레퍼시픽", gu: "용산구", book: "yongsan", at: [-2243, 2495, 126], stand: [-2316, 2508], drops: [[-2242.8, 2494.6, 6]], parts: [["amore", -2243, 2494, true]] },
  { name: "고척스카이돔", gu: "구로구", book: "west", at: [-11212, -902, 78], stand: [-11112, -1000], drops: [[-11212.7, -901.7, 6], [-11213.7, -917.6, 4], [-11189.5, -820.5, 4], [-11170.7, -872.4, 4], [-11188.2, -893.8, 3], [-11178, -928.2, 3], [-11259.4, -858.4, 4], [-11253.5, -972.2, 4]], calm: [[-11300, -1015, -11130, -790]], parts: [["skydome", -11213, -902, true]] },
  { name: "타임스퀘어", gu: "영등포구", book: "west", at: [-7974, 1212, 100], stand: [-7990, 1290], drops: [[-7974, 1212.1, 6], [-7964.4, 1272.9, 3], [-7976, 1264.1, 3], [-7970.4, 1263.2, 2], [-7966.1, 1262.5, 2], [-7962.2, 1262.2, 2]], parts: [["timesquare", -7974, 1212, true]] },
  { name: "신도림 테크노마트", short: "테크노마트 신도림", gu: "구로구", book: "west", at: [-9150, 100, 194], stand: [-9090, 190], drops: [[-9161.9, 88.2, 5]], parts: [["technomart", -9162, 88, true]] },
  { name: "디큐브시티", gu: "구로구", book: "west", at: [-9237, 274, 206], drops: [[-9236.7, 273.7, 5]], parts: [["dcube", -9237, 274, true]] },
  { name: "KBS 본관", short: "KBS", gu: "영등포구", book: "west", at: [-6822, 2032, 42], stand: [-6920, 1990], drops: [[-6821.7, 2032.4, 5]], parts: [["kbs", -6822, 2032, true]] },
  { name: "KBS 신관", gu: "영등포구", book: "west", at: [-6895, 2190, 70], drops: [[-6895, 2190.1, 5], [-6911.8, 2178.1, 4]], parts: [["kbs2", -6895, 2190, true]] },
  { name: "서울월드컵경기장", short: "월드컵경기장", gu: "마포구", book: "worldcup", at: [-8547, 6877, 88], stand: [-8490, 7095], drops: [[-8546.9, 6877.5, 3], [-8542.9, 6877.1, 3], [-8402.6, 6810, 3]], calm: [[-8700, 6720, -8390, 7075]], parts: [["worldcup", -8547, 6877, true]] },
  { name: "MBC", short: "상암 MBC", gu: "마포구", book: "worldcup", at: [-9060, 8290, 84], stand: [-9066, 8206], drops: [[-9147, 8294.7, 4], [-9059.4, 8301.2, 4], [-9004.5, 8231.9, 4], [-9006.1, 8255.8, 4], [-9057.4, 8168.1, 4]], calm: [[-9095, 8205, -9055, 8250]], parts: [["mbc1", -9147, 8295, true], ["mbc2", -9035, 8280, true], ["mbcmall", -9055, 8169], ["mirrorman", -9076, 8228]] },
  { name: "SBS 프리즘타워", gu: "마포구", book: "worldcup", at: [-8935, 8144, 96], drops: [[-8934.7, 8143.7, 4]], parts: [["sbs", -8935, 8144, true]] },
  { name: "YTN 뉴스퀘어", gu: "마포구", book: "worldcup", at: [-8979, 8080, 96], drops: [[-8979, 8079.6, 4]], parts: [["ytn", -8979, 8080, true]] },
  { name: "CJ ENM", gu: "마포구", book: "worldcup", at: [-8926, 8012, 98], drops: [[-8926.4, 8012.4, 4]], parts: [["cjenm", -8926, 8012, true]] },
  { name: "누리꿈스퀘어", gu: "마포구", book: "worldcup", at: [-9150, 8110, 112], drops: [[-9149.2, 8109.9, 4]], parts: [["nuri", -9149, 8110, true]] },
  { name: "독립문", gu: "서대문구", book: "seodaemun", at: [-3045, 7334, 22], stand: [-3030, 7316], drops: [[-3045.5, 7334.4, 3]], calm: [[-3058, 7318, -3030, 7348]], parts: [["dokrip", -3045, 7334]] },
  { name: "서대문형무소역사관", short: "서대문형무소", gu: "서대문구", book: "seodaemun", at: [-3327, 7567, 20], stand: [-3270, 7580], drops: [[-3390.3, 7579.6, 4], [-3440.2, 7560, 3], [-3371, 7527.5, 3], [-3352.9, 7619.4, 4], [-3327.2, 7567.2, 3], [-3318.9, 7574.3, 2], [-3295.4, 7512.1, 3], [-3288, 7555.7, 3], [-3353.5, 7497.5, 4], [-3267.9, 7589.9, 3], [-3263.7, 7571.1, 2], [-3251.7, 7574.4, 2], [-3249.3, 7566.7, 3]], calm: [[-3450, 7480, -3260, 7650]], parts: [["jail", -3390, 7575], ["jailhouse", -3327, 7567], ["jailwomen", -3295, 7512], ["jailgate", -3288, 7556], ["jailyard", -3342, 7508]] },
  { name: "이화여대 ECC", short: "이대 ECC", gu: "서대문구", book: "seodaemun", at: [-4200, 6085, 26], stand: [-4270, 5990], drops: [[-4190.1, 6087.1, 5], [-4127.9, 6146.6, 4]], calm: [[-4285, 5975, -4115, 6200]], parts: [["ecc", -4200, 6085]] },
  { name: "세브란스병원", gu: "서대문구", book: "seodaemun", at: [-4684, 6190, 84], stand: [-4600, 6130], drops: [[-4683.9, 6213.6, 5]], parts: [["severance", -4684, 6214, true]] },
  { name: "김포공항 국제선", gu: "강서구", book: "gimpo", at: [-17064, 6619, 44], stand: [-17004, 6540], drops: [[-17063.9, 6619, 6], [-17104.5, 6662.2, 4], [-16988, 6528.8, 4], [-16980.8, 6536, 4]], parts: [["gimpoIntl", -17064, 6619, true]] },
  { name: "김포공항 국내선", short: "김포공항", gu: "강서구", book: "gimpo", at: [-16857, 5813, 42], stand: [-16780, 5896], drops: [[-16857, 5813, 6], [-16817, 5872.7, 4], [-16794.3, 5874.7, 4], [-16894.6, 5769.3, 4], [-16914.1, 5789.3, 4], [-16934.2, 5808.8, 4]], parts: [["gimpoHome", -16857, 5813, true]] },
  { name: "LG아트센터 서울", short: "LG아트센터", gu: "강서구", book: "gimpo", at: [-14536, 6567, 44], stand: [-14600, 6500], drops: [[-14536.5, 6567, 5]], parts: [["lgarts", -14536, 6567, true]] },
  { name: "국립고궁박물관", gu: "종로구", book: "palace", at: [-1691, 7800, 48], drops: [[-1681.9, 7801.3, 8], [-1702, 7761.5, 9]], parts: [["royal", -1691, 7800, true]] },
];

// 지도에는 땅 위의 건물처럼 적혀 있지만 실제로는 땅속에 있는 것: 강남역지하쇼핑센터, 고려대 중앙광장
const BURIED = [[2975.4, -930.2, 6], [3482.2, 9152.2, 6], [812.4, 6820.4, 5], [1747.8, 6886.4, 5]];

// 이동 메뉴로 갈 수 있는 곳: 서는 자리와 바라볼 방위(도)
export const VISITS = SITES.filter((s) => s.stand).map(({ name, short = name, gu, at, stand: [x, y] }) => ({ id: `site:${name}`, name, short, gu, x, y, turn: (Math.atan2(at[0] - x, at[1] - y) * 180) / Math.PI }));

const BOOKS = {
  arts: () => import("./tour-site-arts.js?v=20261226yeouido"),
  banpo: () => import("./tour-site-banpo.js?v=20261226yeouido"),
  coex: () => import("./tour-site-coex.js?v=20261226yeouido"),
  gangnam: () => import("./tour-site-gangnam.js?v=20261226yeouido"),
  hannam: () => import("./tour-site-hannam.js?v=20261226yeouido"),
  ichon: () => import("./tour-site-ichon.js?v=20261226yeouido"),
  jamsil: () => import("./tour-site-jamsil.js?v=20261226yeouido"),
  magic: () => import("./tour-site-magic.js?v=20261226yeouido"),
  palace: () => import("./tour-site-palace.js?v=20261226yeouido"),
  gates: () => import("./tour-site-gates.js?v=20261226yeouido"),
  cityhall: () => import("./tour-site-cityhall.js?v=20261226yeouido"),
  station: () => import("./tour-site-station.js?v=20261226yeouido"),
  sogong: () => import("./tour-site-sogong.js?v=20261226yeouido"),
  namsan: () => import("./tour-site-namsan.js?v=20261226yeouido"),
  ddp: () => import("./tour-site-ddp.js?v=20261226yeouido"),
  hwamun: () => import("./tour-site-hwamun.js?v=20261226yeouido"),
  yeouido: () => import("./tour-site-yeouido.js?v=20261226yeouido"),
  assembly: () => import("./tour-site-assembly.js?v=20261226yeouido"),
  yongsan: () => import("./tour-site-yongsan.js?v=20261226yeouido"),
  west: () => import("./tour-site-west.js?v=20261226yeouido"),
  worldcup: () => import("./tour-site-worldcup.js?v=20261226yeouido"),
  seodaemun: () => import("./tour-site-seodaemun.js?v=20261226yeouido"),
  gimpo: () => import("./tour-site-gimpo.js?v=20261226yeouido"),
  deoksu: () => import("./tour-site-deoksu.js?v=20261226yeouido"),
  seocho: () => import("./tour-site-seocho.js?v=20261226yeouido"),
  sports: () => import("./tour-site-sports.js?v=20261226yeouido"),
  teheran: () => import("./tour-site-teheran.js?v=20261226yeouido"),
  yangjae: () => import("./tour-site-yangjae.js?v=20261226yeouido"),
};

export function middleOf(ring) { // 고리의 무게중심
  let s = 0, x = 0, y = 0;
  const [ox, oy] = ring[0];
  ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length], k = (a - ox) * (d - oy) - (c - ox) * (b - oy); s += k; x += (a + c - 2 * ox) * k; y += (b + d - 2 * oy) * k; });
  return Math.abs(s) < 1e-6 ? [ox, oy] : [ox + x / (3 * s), oy + y / (3 * s)];
}

// [x, y] 둘레 half(m) 네모와 관계있는 것: 빼야 할 집인지 묻는 함수, 그 안에 세울 것들
export function sitesIn(x, y, half) {
  const close = (p, more) => Math.abs(p[0] - x) <= half + more && Math.abs(p[1] - y) <= half + more, drops = [...BURIED, ...SITES.flatMap((s) => s.drops)].filter((d) => close(d, 60));
  const parts = SITES.flatMap(({ book, parts: list }) => list.filter(([, a, b]) => a >= x - half && a < x + half && b >= y - half && b < y + half).map(([shape, a, b, far]) => ({ book, shape, at: [a, b], far: !!far })));
  // ring은 [ox, oy]에서 잰 자리
  const gone = drops.length ? (ring, ox, oy) => { const [a, b] = middleOf(ring); return drops.some(([p, q, r]) => Math.hypot(a + ox - p, b + oy - q) < r); } : () => false;
  const clear = (a, b) => SITES.some((s) => s.clear && Math.hypot(a - s.clear[0], b - s.clear[1]) < s.clear[2]);
  const calm = (a, b) => SITES.some((s) => s.calm?.some(([x0, y0, x1, y1]) => a > x0 && a < x1 && b > y0 && b < y1));
  return { parts, gone, clear, calm, any: drops.length + parts.length > 0 };
}

const books = new Map();
export async function shapeOf({ book, shape }) {
  if (!books.has(book)) books.set(book, BOOKS[book]().catch((error) => { books.delete(book); throw error; }));
  return (await books.get(book))[shape];
}
