// 가게 안에 붙는 인쇄물 한 장: 차림표, 동네 지도, 등록증, 행사 안내, 계산대 화면. 그림은 모두 여기서 그린다.
// 진짜 값이나 매물로 읽히지 않게 숫자와 이름은 적지 않고, 상표도 쓰지 않는다.
export const SHEET = [1024, 512];
// 이름마다의 자리 [왼쪽, 위, 폭, 높이](화소)
export const PRINTS = {
  menu: [0, 0, 160, 224], pose1: [160, 0, 128, 176], pose2: [288, 0, 128, 176], pose3: [416, 0, 128, 176], map: [544, 0, 320, 224], board: [0, 224, 256, 160], cert: [864, 0, 112, 80], calendar: [864, 80, 96, 128], clock: [960, 80, 64, 64],
  one: [160, 176, 96, 48], two: [256, 176, 96, 48], lunch: [256, 224, 256, 40], drinks: [256, 264, 256, 40], adult: [256, 304, 192, 48], screen: [512, 224, 160, 100], till: [672, 224, 128, 90], door: [800, 224, 128, 80],
  coffee: [256, 352, 112, 150], bento: [368, 352, 112, 150],
};

const luckOf = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

export function drawPrints(canvas) {
  [canvas.width, canvas.height] = SHEET;
  const c = canvas.getContext("2d", { alpha: false }), luck = luckOf(77), font = (size, weight = 700) => { c.font = `${weight} ${size}px Pretendard, "Apple SD Gothic Neo", sans-serif`; };
  const box = (hex, x, y, w, h, r = 0) => { c.fillStyle = hex; c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); };
  const say = (text, x, y, size, hex, { weight = 700, align = "center", most = 999 } = {}) => { font(size, weight); c.fillStyle = hex; c.textAlign = align; c.textBaseline = "middle"; c.fillText(text, x, y, most); };
  const lines = (x, y, w, n, step, hex = "#8A8780", h = 2) => { for (let i = 0; i < n; i++) box(hex, x, y + i * step, w * (0.55 + luck() * 0.45), h); };
  const on = (name, run) => { const [x, y, w, h] = PRINTS[name]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); run(w, h); c.restore(); };
  box("#FFFFFF", 0, 0, ...SHEET);

  on("menu", (w, h) => { box("#F6F1E8", 0, 0, w, h); say("STYLE MENU", w / 2, 26, 18, "#2C2825", { weight: 800 }); box("#B98E5E", 28, 42, w - 56, 2); ["커트", "펌", "염색", "클리닉", "두피 케어", "드라이"].forEach((t, i) => { say(t, 18, 64 + i * 26, 14, "#3A3530", { align: "left", weight: 600 }); for (let x = 82; x < w - 18; x += 6) box("#B8AFA2", x, 66 + i * 26, 2, 2); }); });
  // 머리 모양 사진: 얼굴은 그리지 않고 옆모습의 윤곽만
  const pose = (back, skin, hair, dress, style) => (w, h) => {
    box(back, 0, 0, w, h); c.fillStyle = dress; c.beginPath(); c.ellipse(w / 2, h + 8, 54, 46, 0, 0, 7); c.fill(); c.fillStyle = skin; c.fillRect(w / 2 - 11, 96, 22, 34); c.beginPath(); c.ellipse(w / 2, 76, 25, 33, 0, 0, 7); c.fill();
    c.fillStyle = hair; c.beginPath(); if (style === "long") { c.moveTo(w / 2 - 27, 148); c.bezierCurveTo(w / 2 - 50, 70, w / 2 - 34, 30, w / 2, 32); c.bezierCurveTo(w / 2 + 36, 30, w / 2 + 48, 70, w / 2 + 28, 148); c.bezierCurveTo(w / 2 + 20, 120, w / 2 + 30, 90, w / 2 + 20, 66); c.bezierCurveTo(w / 2, 62, w / 2 - 12, 56, w / 2 - 20, 74); c.bezierCurveTo(w / 2 - 30, 96, w / 2 - 18, 124, w / 2 - 27, 148); } else if (style === "bob") { c.moveTo(w / 2 - 30, 106); c.bezierCurveTo(w / 2 - 46, 40, w / 2 - 18, 32, w / 2, 34); c.bezierCurveTo(w / 2 + 24, 32, w / 2 + 44, 46, w / 2 + 30, 106); c.bezierCurveTo(w / 2 + 14, 108, w / 2 + 26, 78, w / 2 + 18, 66); c.lineTo(w / 2 - 20, 68); c.bezierCurveTo(w / 2 - 26, 80, w / 2 - 14, 108, w / 2 - 30, 106); } else { c.moveTo(w / 2 - 27, 78); c.bezierCurveTo(w / 2 - 36, 34, w / 2 - 6, 28, w / 2 + 8, 32); c.bezierCurveTo(w / 2 + 34, 34, w / 2 + 30, 62, w / 2 + 27, 80); c.bezierCurveTo(w / 2 + 22, 62, w / 2 - 8, 66, w / 2 - 14, 54); c.bezierCurveTo(w / 2 - 22, 60, w / 2 - 24, 70, w / 2 - 27, 78); } c.fill();
    c.fillStyle = "rgba(255,255,255,.12)"; c.beginPath(); c.ellipse(w / 2 - 10, 46, 14, 5, -0.4, 0, 7); c.fill();
  };
  on("pose1", pose("#D9CFC2", "#E3BFA2", "#3A2418", "#F2EDE4", "long")); on("pose2", pose("#B9C4C6", "#E6C4A8", "#1C1614", "#2E3A42", "bob")); on("pose3", pose("#C9BBA9", "#D9B08E", "#17120F", "#3A3F46", "short"));
  // 우리 동네 지도: 있을 법한 길과 필지
  on("map", (w, h) => {
    box("#EDE7D6", 0, 0, w, h); for (let i = 0; i < 17; i++) for (let j = 0; j < 11; j++) { const x = i * 19 + 2, y = 30 + j * 18, r = luck(); if (r < 0.1) continue; box(r < 0.2 ? "#A9CB8E" : r < 0.46 ? "#F0C987" : r < 0.72 ? "#F4DFA8" : r < 0.86 ? "#E7A59A" : "#B9CDE3", x, y, 15, 14); c.strokeStyle = "#8C8674"; c.lineWidth = 0.7; c.strokeRect(x, y, 15, 14); if (r > 0.3 && r < 0.6) box("#8C8674", x + 7, y, 0.8, 14); }
    c.strokeStyle = "#FFFFFF"; c.lineCap = "round"; for (const [width, pts] of [[11, [[0, 98], [120, 92], [210, 120], [320, 112]]], [9, [[92, 28], [104, 110], [88, 224]]], [7, [[236, 28], [228, 130], [250, 224]]]]) { c.lineWidth = width; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.strokeStyle = "#E2B23C"; c.lineWidth = 1; c.stroke(); c.strokeStyle = "#FFFFFF"; }
    c.strokeStyle = "#8FBBD9"; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 196); c.bezierCurveTo(90, 168, 180, 214, 320, 178); c.stroke(); box("#2B5C8C", 0, 0, w, 26); say("우리 동네 지도", w / 2, 14, 16, "#FFFFFF", { weight: 800 }); c.fillStyle = "#D8322A"; c.beginPath(); c.arc(160, 104, 6, 0, 7); c.fill();
  });
  on("board", (w, h) => { box("#FAFAF7", 0, 0, w, h); ["매매", "전세", "월세"].forEach((t, i) => { const x = 8 + i * 82; box(["#C4302B", "#2A5FA8", "#2E7D4F"][i], x, 8, 74, 24, 3); say(t, x + 37, 21, 15, "#FFFFFF"); for (let k = 0; k < 7; k++) { box("#DAD8D0", x, 50 + k * 16, 74, 0.8); lines(x + 3, 42 + k * 16, 60, 1, 0, k % 3 === 2 ? "#B84A44" : "#4A5664", 3); } }); });
  on("cert", (w, h) => { box("#FBF6E6", 0, 0, w, h); c.strokeStyle = "#B08A45"; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); say("등 록 증", w / 2, 20, 11, "#3A3126", { weight: 800 }); lines(20, 32, 70, 4, 8, "#9A9281", 1.6); c.strokeStyle = "#C4302B"; c.lineWidth = 1.6; c.strokeRect(w - 32, h - 28, 13, 13); });
  on("calendar", (w, h) => { box("#FFFFFF", 0, 0, w, h); box("#2F6B8C", 0, 0, w, 40); box("#8FBCD0", 0, 26, w, 14); for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) box(j === 0 ? "#D0453E" : j === 6 ? "#3C6FB0" : "#5A5A58", 8 + j * 12, 52 + i * 15, 5, 5); });
  on("clock", (w) => { box("#FDFDFB", 0, 0, w, w); c.translate(w / 2, w / 2); for (let i = 0; i < 12; i++) { c.save(); c.rotate((i * Math.PI) / 6); box("#2A2A2A", -1, -w * 0.46, 2, i % 3 ? 4 : 8); c.restore(); } for (const [a, l, t] of [[-1.0, 15, 3], [0.9, 23, 2]]) { c.save(); c.rotate(a); box("#1D1D1D", -t / 2, -l, t, l + 3); c.restore(); } });
  on("one", (w, h) => { box("#E2342B", 0, 0, w, h); say("1 + 1", w / 2, h / 2 + 1, 30, "#FFE14A", { weight: 900 }); }); on("two", (w, h) => { box("#FFD43A", 0, 0, w, h); say("2 + 1", w / 2, h / 2 + 1, 30, "#C4261D", { weight: 900 }); });
  on("lunch", (w, h) => { box("#FFFFFF", 0, 0, w, h); say("도시락 · 삼각김밥", w / 2, h / 2 + 1, 24, "#2A2A28", { weight: 800 }); }); on("drinks", (w, h) => { box("#FFFFFF", 0, 0, w, h); say("시원한 음료", w / 2, h / 2 + 1, 26, "#1F5FA0", { weight: 800 }); });
  on("adult", (w, h) => { box("#FFFFFF", 0, 0, w, h); c.strokeStyle = "#D0302A"; c.lineWidth = 4; c.beginPath(); c.arc(26, h / 2, 17, 0, 7); c.stroke(); say("19", 26, h / 2 + 1, 17, "#1D1D1D", { weight: 900 }); say("미성년자에게", 52, 16, 14, "#1D1D1D", { align: "left" }); say("술·담배를 팔지 않아요", 52, 34, 13, "#D0302A", { align: "left", most: 134 }); });
  on("coffee", (w, h) => { box("#5B3420", 0, 0, w, h); box("#F2C14A", 0, h - 34, w, 34); say("따뜻한 커피", w / 2, h - 16, 17, "#3A2014", { weight: 800 }); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 4; c.lineCap = "round"; for (const x of [44, 58, 72]) { c.beginPath(); c.moveTo(x, 42); c.bezierCurveTo(x - 9, 32, x + 9, 24, x, 12); c.stroke(); } c.fillStyle = "#FBF7F0"; c.beginPath(); c.moveTo(32, 48); c.lineTo(84, 48); c.lineTo(77, 108); c.lineTo(39, 108); c.fill(); box("#C8432F", 34, 66, 48, 20); box("#EDE5D8", 29, 44, 58, 8, 3); });
  on("bento", (w, h) => { box("#F6E7C4", 0, 0, w, h); box("#2E7D46", 0, 0, w, 32); say("든든한 한 끼", w / 2, 17, 17, "#FFFFFF", { weight: 800 }); box("#26231F", 10, 48, w - 20, 84, 6); box("#FBFAF4", 16, 54, 42, 72, 4); box("#C8432F", 63, 54, 33, 22, 4); box("#E3A72B", 63, 80, 33, 20, 4); box("#4E8A3E", 63, 104, 33, 22, 4); c.fillStyle = "#26231F"; for (let i = 0; i < 9; i++) c.fillRect(22 + (i % 3) * 12, 66 + Math.floor(i / 3) * 18, 3, 2); c.fillStyle = "#7A3A1E"; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(71 + i * 6, 65, 5, 7, 0.5, 0, 7); c.fill(); } });
  on("door", (w, h) => { box("#FFFFFF", 0, 0, w, h); box("#1F4E79", 0, 0, w, 50); say("영업 중", w / 2, 27, 27, "#FFFFFF", { weight: 800 }); say("어서 오세요", w / 2, 65, 17, "#2C2825"); });
  on("screen", (w, h) => { box("#F4F6F8", 0, 0, w, h); box("#2B5C8C", 0, 0, w, 9); box("#DCE6D2", 0, 9, 96, h); for (let i = 0; i < 16; i++) box(["#C9D7E8", "#F0E2BE", "#FFFFFF"][i % 3], 6 + (i % 4) * 23, 16 + Math.floor(i / 4) * 21, 18, 15); box("#FFFFFF", 44, 9, 5, h); box("#FFFFFF", 0, 52, 96, 5); for (const [x, y] of [[30, 30], [64, 44], [76, 78]]) { c.fillStyle = "#D8322A"; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); } for (let i = 0; i < 6; i++) { box("#DDE1E5", 101, 14 + i * 14, 16, 11); lines(121, 16 + i * 14, 34, 2, 5, "#7F8890", 2); } });
  on("till", (w, h) => { box("#20262C", 0, 0, w, h); box("#3C8C6B", 0, 0, w, 12); lines(6, 20, 62, 6, 9, "#C9D2D8", 3); for (let i = 0; i < 12; i++) box(i === 11 ? "#D8563A" : "#4A5661", 78 + (i % 3) * 16, 20 + Math.floor(i / 3) * 16, 13, 13, 2); box("#E9EDF0", 6, 76, 62, 9); });
  return canvas;
}
