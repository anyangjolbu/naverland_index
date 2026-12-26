// 3D 임장 시민의 옷장: 누가 어떤 몸에 무엇을 입고 무엇을 들었는지. 부위의 모양은 scripts/build_folk.py 로 묶은 tour/folk.bin.br 에서 읽는다(CC0, Quaternius).
// 거리의 사람, 차에서 내리는 사람을 여기서 고른다. 모두 어른이다.
import { Color } from "./vendor/three.js?v=188c";
import { dice, mix } from "./tour-mold.js?v=20261227inside3";
import { BRANDS } from "./tour-brands.js?v=20261227inside3";

// ── 자료 ────────────────────────────────────────────────────

let kept = null;
export const fetchFolk = () => (kept ||= Promise.all([
  fetch(new URL("./tour/folk.bin.br?v=20261227inside3", import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); }),
  new Promise((done, fail) => { const picture = new Image(); picture.onload = () => done(picture); picture.onerror = () => fail(new Error("folk.webp")); picture.src = new URL("./tour/folk.webp?v=20261227inside3", import.meta.url).href; }),
]).then(([raw, picture]) => {
  const long = new DataView(raw).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, long))), base = 4 + long, KIND = { i2: Int16Array, i1: Int8Array, u2: Uint16Array, u1: Uint8Array };
  return { ...head, mesh: Object.fromEntries(Object.entries(head.mesh).map(([k, [at, n, kind]]) => [k, new KIND[kind](raw, base + at, n)])), picture };
}).catch((e) => { kept = null; throw e; }));

// ── 무늬와 색 ───────────────────────────────────────────────
// 옷감의 무늬. 숫자는 tour-body.js의 셰이더가 같이 쓴다
export const CLOTH = { plain: 0, zip: 1, suit: 2, padded: 3, check: 4, stripe: 5, flower: 6, knit: 7, safety: 8, button: 9, blocks: 10, camo: 11, mark: 12, denim: 13, coat: 14, side: 15, cargo: 16, pin: 17, uniform: 18, apron: 19 };

const SKIN = ["#E8BC9A", "#E0AE8A", "#EDC7A8", "#D49E7A", "#C98F6B"], DARK = ["#17120F", "#1D1613", "#2A1E18"], DYED = ["#3B261A", "#5A3A24", "#2E1C1A", "#6E4A2E"], SALT = ["#4A4644", "#6B6764", "#3A3635"], GREY = ["#8E8B88", "#B9B6B2", "#D9D7D3"];

// ── 사람들 ──────────────────────────────────────────────────
// 한 줄이 한 부류다. d.any는 하나 고르기, d.some은 두 값 사이, d.odds는 그만한 확률, d.near는 씨앗이 처음으로 넘지 않는 줄. 색은 옷마다, 무늬는 weave(겉옷) stitch(속옷) cloth(아래옷)이다.
// fat 살집, stoop 굽은 등, age 주름(0~1), pace 걷는 빠르기(m/s), hold 손에 든 것이나 손의 자리, says 차를 빼앗겼을 때의 말

const MEN = {
  office: (d) => ({ ...d.any([{ top: "#1E2738", pants: "#1E2738" }, { top: "#2B2D33", pants: "#2B2D33" }, { top: "#4A5160", pants: "#4A5160" }, { top: "#3A3029", pants: "#3A3029" }, { top: "#23303F", pants: "#5B5F66" }]),
    parts: ["suit", "inner", "collar", "slacks", "dress", d.any(["parted", "dandy", "slick"]), d.odds(0.7) && "tie", d.odds(0.35) && "glasses"], weave: "suit", shirt: d.any(["#F1F2F4", "#D5E1F0", "#F1F2F4", "#E6DCEB"]), tie: d.any(["#7A2230", "#24406E", "#3F4E3A", "#5B4A7A"]), shoe: d.any(["#17130F", "#3A241A"]), age: d.some(0, 0.35), hold: d.any(["case", "case", "phone", ""]), bag: "#2A1C14", pace: d.some(1.3, 1.6) }),
  boss: (d) => ({ ...d.any([{ top: "#5B5E63", pants: "#5B5E63" }, { top: "#2A3444", pants: "#2A3444" }, { top: "#6A5B4A", pants: "#3C3A38" }]),
    parts: ["suit", "inner", "collar", "tie", "slacks", "dress", d.any(["bald", "slick", "crop"]), d.odds(0.55) && "glasses"], weave: "suit", shirt: "#EEF0F2", tie: d.any(["#8A6A22", "#6A1F2B", "#2B4A6A"]), shoe: "#17130F", hair: d.any([...SALT, GREY[0]]), age: d.some(0.55, 0.85), fat: d.some(0.35, 0.95), hold: d.any(["back", "case", ""]), bag: "#1B1512", pace: d.some(1.05, 1.3) }),
  student: (d) => ({ parts: ["hoodie", d.any(["jeans", "loose"]), "sneaker", d.any(["dandy", "dandy", "parted"]), "backpack", d.odds(0.3) && "glasses"],
    top: d.any(["#8C9098", "#23262C", "#D9D4C8", "#30466B", "#5D6B4B", "#7C2F38"]), weave: d.any(["plain", "mark"]), extra: "#E9E6DF", pants: d.any(["#31405C", "#1F2126", "#6E7F99"]), cloth: "denim", shoe: d.any(["#ECEAE4", "#26282C"]), bag: d.any(["#202329", "#3A4A38", "#6A6E76", "#2A3B5A"]), hold: d.any(["phone", "strap", "strap"]), fat: d.some(-0.35, 0.15) }),
  casual: (d) => ({ parts: [...d.any([["jacket"], ["suit", "inner"], ["shirt", "collar"], ["hoodie"]]), d.any(["slacks", "jeans"]), "sneaker", d.any(["dandy", "parted", "crop", "buzz"]), d.odds(0.25) && "sling", d.odds(0.15) && "beard"],
    top: d.any(["#5E6B52", "#7A6A58", "#26282C", "#A79B86", "#3B4E6B", "#6B3B32"]), weave: "zip", shirt: d.any(["#EDEBE6", "#23262B", "#8FA3BC", "#C9BBA5"]), stitch: d.any(["check", "button", "pin"]), extra: "#3A3F4A", pants: d.any(["#A3947A", "#2B2D33", "#33425E", "#5E5B54"]), shoe: d.any(["#E9E6DF", "#4A3528", "#2A2B2E"]), bag: "#1F2024", hold: d.phone(), age: d.some(0, 0.3) }),
  summer: (d) => ({ parts: ["tee", "fore", "jeans", "sneaker", d.any(["buzz", "crop", "dandy"])], top: d.any(["#F0EEE8", "#1E2024", "#2F4A78", "#8C2E2E", "#66745A"]), weave: d.any(["mark", "stripe", "plain"]), extra: "#D6D2C8", pants: d.any(["#2B2D33", "#5C6E8C", "#8F8468"]), cloth: "denim", shoe: d.any(["#ECEAE4", "#8C2E2E", "#26282C"]), fat: d.some(-0.1, 0.6), hold: d.phone() }),
  big: (d) => ({ parts: ["tee", "fore", "shorts", "shin", "sneaker", "under", "cap"], top: d.any(["#1E2024", "#C9C4B8", "#35507A", "#8C2E2E"]), weave: d.any(["mark", "stripe"]), extra: "#E0DCD0", pants: d.any(["#4A4B44", "#23252A", "#8F8468"]), cloth: "cargo", shoe: "#ECEAE4", hat: d.any(["#1F2937", "#7A2A2A", "#D8D2C4"]), fat: d.some(0.8, 1.25), pace: 1.1, hold: d.phone() }),
  hiker: (d) => ({ ...d.any([{ top: "#C8372D", extra: "#23262C" }, { top: "#2C6FB5", extra: "#1D2530" }, { top: "#4C8A3A", extra: "#2A2E2A" }, { top: "#E08A1E", extra: "#30343A" }]),
    parts: ["jacket", "loose", "boot", "under", "cap", "hiker", d.odds(0.35) && "shades"], weave: "blocks", pants: d.any(["#2E3136", "#4A4B44"]), cloth: "cargo", shoe: "#6A5138", bag: d.any(["#C0392B", "#2D5F8A", "#3E5A34"]), hat: d.any(["#23262C", "#8A2E26", "#3E5A34"]), hair: d.any(SALT), age: d.some(0.5, 0.85), fat: d.some(0.1, 0.7), hold: "strap", pace: d.some(1.2, 1.45) }),
  grandpa: (d) => ({ parts: ["jacket", "slacks", "dress", ...d.any([["flatcap", "under"], ["fedora", "under"], ["bald"]]), d.odds(0.5) && "glasses"],
    top: d.any(["#7D7466", "#5A6458", "#8A8272", "#4E535C"]), weave: d.any(["zip", "check"]), extra: "#4A4438", pants: d.any(["#54504A", "#3C3F45", "#7A7262"]), shoe: "#2A211B", hat: d.any(["#6A6052", "#4A4C50", "#8C8068"]), hair: d.any(GREY), age: 1, fat: d.some(-0.2, 0.5), size: d.some(0.92, 0.97), stoop: d.some(0.35, 0.95), pace: d.some(0.6, 0.85), hold: d.any(["cane", "cane", "back"]), bag: "#4A3020" }),
  runner: (d) => ({ parts: ["tee", "fore", "shorts", "shin", "sneaker", d.any(["dandy", "buzz"])], top: d.any(["#D8F03A", "#27B0C4", "#E8E8E4", "#E2552B"]), weave: "side", extra: "#22262C", pants: "#1E2126", shoe: d.any(["#E2552B", "#D8F03A"]), fat: d.some(-0.4, 0), pace: d.some(2.6, 3.1) }),
  coated: (d) => ({ parts: ["coat", "inner", "collar", "scarf", "slacks", "dress", d.any(["parted", "dandy", "slick"])], top: d.any(["#23252A", "#8A6F4E", "#5A5D63", "#2A3344"]), weave: "coat", shirt: "#23262B", tie: d.any(["#7C2F38", "#C9BBA5", "#4A5568"]), pants: "#24262B", shoe: "#1A1613", hold: d.phone() }),
  padded: (d) => ({ parts: ["padded", "jeans", "sneaker", d.any(["dandy", "parted"])], top: d.any(["#1B1D21", "#23262B", "#E9E7E1", "#2A3550"]), weave: "padded", pants: "#26292F", cloth: "denim", shoe: "#ECEAE4", hold: d.phone() }),
  guard: (d) => ({ parts: ["jacket", "slacks", "dress", "under", "guard"], top: "#2B3850", weave: "uniform", extra: "#C9A64A", pants: "#22293A", shoe: "#15120F", hat: "#222C42", hair: d.any(SALT), age: d.some(0.6, 0.9), fat: d.some(0.1, 0.6), pace: 0.95, hold: "back" }),
  sweeper: (d) => ({ parts: ["jacket", "loose", "boot", "under", "cap"], top: "#C6E22C", weave: "safety", extra: "#E9EEF0", pants: "#C6E22C", cloth: "safety", shoe: "#26282C", hat: "#E8742A", hair: d.any(SALT), age: d.some(0.4, 0.8), fat: d.some(0, 0.6), hold: d.any(["", "sacks"]), pace: 1.05 }),
  // 차에서 내리는 사람
  taxi: (d) => ({ parts: ["shirt", "vest", "collar", "slacks", "dress", ...d.any([["crop"], ["bald"], ["cap", "under"]]), d.any(["glasses", "shades", ""])], top: d.any(["#2F3B4C", "#4A4438", "#3A3F44"]), weave: "zip", shirt: d.any(["#E9C84A", "#E9C84A", "#CFE0EE"]), stitch: "button", pants: d.any(["#2A2C31", "#3A3F4A"]), shoe: "#1A1613", hat: "#2B3038", hair: d.any([...SALT, GREY[0]]), age: d.some(0.6, 0.95), fat: d.some(0.4, 1.05), size: d.some(0.94, 0.99), pace: 1.1, says: "taxi" }),
  bus: (d) => ({ parts: ["shirt", "vest", "collar", "tie", "slacks", "dress", ...d.any([["crop"], ["slick"], ["guard", "under"]]), d.any(["shades", "shades", "glasses"])], top: "#26324A", weave: "zip", shirt: "#C9DCEE", stitch: "uniform", extra: "#C9A64A", tie: "#1F3A6E", pants: "#232B3C", shoe: "#15120F", hat: "#222C42", hair: d.any(SALT), age: d.some(0.45, 0.8), fat: d.some(0.2, 0.8), pace: 1.15, says: "bus" }),
  trucker: (d) => ({ parts: ["shirt", "vest", "loose", "boot", "under", "cap", d.odds(0.3) && "beard"], top: d.any(["#D9622B", "#2E6A4A", "#2B5A9A"]), weave: "cargo", shirt: d.any(["#3A3E46", "#7A7F86"]), pants: d.any(["#4A4638", "#2E3138"]), cloth: "cargo", shoe: "#5A4530", hat: d.any(["#D9622B", "#2B2E34", "#2B5A9A"]), hair: d.any([DARK[0], ...SALT]), age: d.some(0.25, 0.65), fat: d.some(0.2, 0.9), says: "truck" }),
  rider: (d) => ({ ...d.near([[0.3, "#242B36"], [0.6, "#28394B"], [0.82, "#3B4136"], [1, "#522828"]], (c) => ({ top: c, extra: c })), ...d.near([[0.4, "#ECEEEB"], [0.75, "#202328"], [1, "#9AA0A6"]], (c) => ({ hat: c })), // tour-car.js의 오토바이에 앉아 있던 사람과 같은 색
    parts: ["jacket", "slacks", "sneaker", "helmet"], weave: "safety", pants: "#232B39", shoe: "#ECEAE4", fat: d.some(-0.3, 0.2), says: "rider" }),
  chauffeur: (d) => ({ parts: ["suit", "inner", "collar", "tie", "slacks", "dress", d.any(["crop", "slick"])], top: "#17181C", weave: "suit", shirt: "#F1F2F4", tie: "#17181C", pants: "#17181C", shoe: "#0F0D0B", hair: d.any(DARK), age: d.some(0.3, 0.6), fat: d.some(-0.1, 0.4) }),
  flashy: (d) => ({ ...d.any([{ top: "#E9E4DA", pants: "#E9E4DA", shirt: "#1B1D21" }, { top: "#7A1F2B", pants: "#17181C", shirt: "#17181C" }, { top: "#1D3A5E", pants: "#E6E2D8", shirt: "#F2F0EA" }]), parts: ["suit", "inner", "slim", "sneaker", d.any(["slick", "parted", "dandy"]), "shades"], weave: "suit", shoe: "#F2F0EA", hair: d.any([DARK[0], DYED[1]]), fat: d.some(-0.3, 0), says: "rich" }),
  // 가게에서 일하는 사람(tour-shops.js)
  barista: (d) => ({ parts: [...d.any([["tee", "fore"], ["shirt", "collar"]]), d.any(["slacks", "jeans"]), "sneaker", d.any(["dandy", "parted", "crop"]), d.odds(0.3) && "glasses", d.odds(0.2) && "beard"], ...d.any(["#F0EDE6", "#1D1E22", "#7F8A92"].map((c) => ({ top: c, shirt: c }))), weave: "apron", stitch: "apron", pants: d.any(["#1D1E22", "#2B3448"]), cloth: "apron", shoe: d.any(["#ECEAE4", "#1D1E22"]) }),
  cook: (d) => ({ parts: ["shirt", "collar", "slacks", "sneaker", "under", "cap", d.odds(0.25) && "glasses"], shirt: d.any(["#F2F1EC", "#F2F1EC", "#26282C"]), stitch: "apron", pants: d.any(["#26282C", "#3A3B40"]), cloth: "apron", shoe: "#1D1E22", hat: d.any(["#F2F1EC", "#1D1E22"]), hair: d.any([...DARK, ...SALT]), age: d.some(0.2, 0.75), fat: d.some(0, 0.7) }),
  waiter: (d) => ({ parts: ["tee", "fore", "slacks", "sneaker", d.any(["dandy", "parted", "crop"])], top: d.any(["#1D1E22", "#E9E6DF", "#3A4048"]), weave: "apron", pants: d.any(["#1D1E22", "#2B2D33"]), cloth: "apron", shoe: d.any(["#ECEAE4", "#1D1E22"]) }),
  pharmacist: (d) => ({ parts: ["coat", "inner", "collar", "slacks", "dress", d.any(["parted", "slick", "crop"]), d.odds(0.6) && "glasses", d.odds(0.4) && "tie"], top: "#F7F8F8", weave: "suit", shirt: d.any(["#DCE6F0", "#EEF0F2"]), stitch: "button", pants: "#2E323A", shoe: "#1A1613", tie: "#2B4A6A", hair: d.any([...DARK, ...SALT]), age: d.some(0.2, 0.7) }),
  barber: (d) => ({ parts: [...d.any([["tee", "fore"], ["shirt", "collar"]]), d.any(["slacks", "jeans"]), "sneaker", d.any(["dandy", "parted", "slick"]), d.odds(0.3) && "beard", d.odds(0.25) && "glasses"], top: d.any(["#1A1B1E", "#ECE9E2", "#2F3238"]), shirt: d.any(["#1D1E22", "#ECE9E2"]), stitch: "button", pants: d.any(["#1D1E22", "#3A3B40"]), shoe: d.any(["#ECEAE4", "#1D1E22"]), hair: d.any([...DARK, DYED[1], DYED[3]]) }),
  cashier: (d) => ({ parts: ["shirt", "vest", "collar", "jeans", "sneaker", d.any(["dandy", "parted", "crop"]), d.odds(0.4) && "glasses"], top: "#2C7A5B", weave: "plain", shirt: d.any(["#F0EEE8", "#2B2D33"]), stitch: "button", pants: d.any(["#2B3448", "#1F2126"]), cloth: "denim", shoe: "#ECEAE4" }),
  agent: (d) => ({ parts: ["shirt", "collar", d.odds(0.7) && "tie", "slacks", "dress", d.any(["crop", "slick", "parted"]), d.odds(0.6) && "glasses"], shirt: d.any(["#EEF0F2", "#CFDDEC", "#E9E2D2"]), stitch: "button", pants: d.any(["#2A2C31", "#3A3F4A"]), shoe: "#1A1613", tie: d.any(["#24406E", "#7A2230", "#3F4E3A"]), hair: d.any([...DARK, ...SALT]), age: d.some(0.3, 0.7), fat: d.some(0, 0.7) }),
};

const WOMEN = {
  lady: (d) => ({ ...d.any([{ top: "#2A2C33", pants: "#2A2C33" }, { top: "#D8CDBB", pants: "#3A3B40" }, { top: "#5A6A82", pants: "#2E3440" }, { top: "#8C5A5E", pants: "#33302F" }]),
    parts: ["suit", "inner", "collar", "flat", "foot", ...d.any([["skirt", "shin"], ["slacks"]]), d.any(["long", "bob", "bun", "pony"]), d.odds(0.2) && "glasses"], weave: "suit", shirt: d.any(["#F4F2EE", "#E9D6D2"]), shoe: d.any(["#17130F", "#B89A7E"]), hold: d.any(["purse", "phone", "cup", "purse"]), bag: d.any(["#6A2B2B", "#1D1A18", "#C2A07A"]), pace: d.some(1.2, 1.45) }),
  trench: (d) => ({ parts: ["coat", "inner", "slim", "boot", d.any(["scarf", "collar"]), d.any(["long", "bob"]), d.odds(0.25) && "shades"], top: d.any(["#C5A67C", "#D9CDB8", "#33353B", "#7D5A4A", "#A9808A"]), weave: "coat", shirt: "#EFEBE4", tie: d.any(["#A33B3B", "#D8CBB4", "#5A6A82"]), pants: "#24252A", shoe: d.any(["#1D1815", "#5A3A28"]), hold: d.any(["purse", "phone", ""]), bag: d.any(["#7A3B2A", "#1D1A18", "#D8C7A8"]) }),
  campus: (d) => ({ parts: [d.any(["hoodie", "hoodie", "jacket"]), d.any(["jeans", "loose"]), "sneaker", d.any(["long", "pony", "bob", "buns"]), d.odds(0.4) && "backpack", d.odds(0.25) && "glasses"], top: d.any(["#E8DCC8", "#A8B8CE", "#D8A9B0", "#5B6B57", "#26282D", "#B9A7D0"]), weave: d.any(["plain", "mark"]), extra: "#4A5568", pants: d.any(["#5C7296", "#2B3448", "#8FA0B8", "#202226"]), cloth: "denim", shoe: "#EFEDE8", bag: d.any(["#E3D7C2", "#2A2C31", "#6D7F6A"]), hold: d.any(["phone", "cup", "tote", "tote"]), fat: d.some(-0.35, 0) }),
  dress: (d) => ({ ...d.any([{ top: "#3C5A84", extra: "#E8E4DA" }, { top: "#8C3A44", extra: "#F0E0D8" }, { top: "#E6D3C4", extra: "#A4584E" }, { top: "#4C6B52", extra: "#E9E2C8" }]), parts: ["tee", "fore", d.any(["flared", "mini"]), "shin", "foot", "flat", d.any(["long", "bob", "pony"])], weave: "flower", cloth: "flower", whole: true, shoe: d.any(["#C9A98A", "#2A2422"]), hold: d.any(["purse", "phone", "cup"]), bag: "#C9A077" }),
  knit: (d) => ({ parts: ["hoodie", d.any(["skirt", "flared"]), "shin", "boot", d.any(["long", "bob", "bun"])], top: d.any(["#D9C6A8", "#B7565A", "#F0EAE0", "#6E7F92"]), weave: "knit", pants: d.any(["#4A3B34", "#2D2F36", "#8A7B62"]), cloth: d.any(["check", "plain"]), extra: "#B79A74", shoe: "#3A2820", hold: d.any(["cup", "purse", "phone"]), bag: "#5A3A2A" }),
  sporty: (d) => ({ parts: [...d.any([["tee", "fore"], ["jacket"]]), "slim", "sneaker", "pony"], top: d.any(["#E66A8A", "#2E3138", "#8FD0C2", "#F0EFEA"]), weave: "side", extra: "#F0EFEA", pants: d.any(["#23252B", "#3A3F5C", "#5A3B5A"]), shoe: d.any(["#F0EFEA", "#E66A8A"]), fat: d.some(-0.4, -0.1), pace: d.any([2.5, 2.7, 1.5]) }),
  auntie: (d) => ({ parts: [...d.any([["shirt", "vest"], ["jacket"], ["puffer"]]), "loose", "sneaker", "perm", d.odds(0.4) && "visor", d.odds(0.3) && "shades"], top: d.any(["#B23A6A", "#7A3F8C", "#C8503C", "#2F7A78", "#D88A9A"]), weave: "padded", extra: "#F2D8C0", shirt: d.any(["#E8C9D2", "#C7D8E8", "#EADFB8"]), stitch: "flower", pants: d.any(["#3B2F4A", "#2F3238", "#5A4652"]), cloth: d.any(["flower", "plain"]), shoe: d.any(["#8C5A7A", "#E9E6DF"]), hat: d.any(["#E8D6DE", "#5A4A7A"]), hair: d.any([...SALT, DYED[2], DARK[1]]), age: d.some(0.5, 0.8), fat: d.some(0.25, 0.95), size: d.some(0.87, 0.92), hold: d.any(["sacks", "sacks", "purse", ""]), bag: "#7A4A5A", makeup: 0.5, pace: d.some(1, 1.25) }),
  grandma: (d) => ({ parts: ["shirt", "vest", "loose", "sneaker", d.any(["perm", "perm", "bun"]), d.odds(0.35) && "glasses"], top: d.any(["#6A4A6E", "#8A3F4A", "#4F6472", "#A07A3E"]), weave: d.any(["padded", "flower"]), extra: "#E9C8B0", shirt: d.any(["#D9CFC0", "#C9B7C9", "#E3D3B8"]), pants: d.any(["#5A4A5E", "#4A4C50", "#6A5A4A"]), cloth: "flower", shoe: "#7A6A6A", hair: d.any(GREY), age: 1, makeup: 0.1, fat: d.some(-0.1, 0.5), size: d.some(0.83, 0.88), stoop: d.some(0.5, 1.15), pace: d.some(0.5, 0.75), hold: d.any(["cane", "sacks", "back"]), bag: "#5A3A24" }),
  bundled: (d) => ({ parts: ["padded", "jeans", "sneaker", d.any(["long", "bob"])], top: d.any(["#E9E4DA", "#1D1F23", "#C9A5A0", "#5A6A5A"]), weave: "padded", pants: "#2C3546", cloth: "denim", shoe: "#ECEAE4", hold: d.phone() }),
  // 차에서 내리는 사람
  driver: (d) => ({ parts: ["hoodie", "slacks", "sneaker", d.any(["long", "bob", "pony"]), d.odds(0.4) && "shades"], top: d.any(["#D9C6A8", "#6E7F92", "#A9808A", "#2E3138"]), weave: "knit", pants: d.any(["#2B2D33", "#D8D2C4"]), shoe: "#EFEDE8", age: d.some(0.1, 0.45) }),
  heiress: (d) => ({ ...d.any([{ top: "#F0ECE4", pants: "#F0ECE4", shirt: "#1D1E22" }, { top: "#A3243A", pants: "#17181C", shirt: "#17181C" }, { top: "#1D1E22", pants: "#1D1E22", shirt: "#C9A46A" }]), parts: ["suit", "inner", "slim", "boot", d.any(["long", "bob"]), "shades"], weave: "suit", shoe: "#17130F", hair: d.any([DARK[0], DYED[3]]), makeup: 1, says: "rich" }),
  // 가게에서 일하는 사람
  baker: (d) => ({ parts: [...d.any([["tee", "fore"], ["shirt", "collar"]]), d.any(["slim", "slacks"]), "sneaker", d.any(["pony", "bun", "bob"]), d.odds(0.25) && "glasses"], ...d.any(["#F2EFE8", "#1D1E22", "#C9B7A2"].map((c) => ({ top: c, shirt: c }))), weave: "apron", stitch: "apron", pants: d.any(["#1D1E22", "#2B3448"]), cloth: "apron", shoe: d.any(["#ECEAE4", "#1D1E22"]) }),
  matron: (d) => ({ parts: ["shirt", "loose", "sneaker", d.any(["perm", "perm", "bun"]), d.odds(0.3) && "glasses"], shirt: d.any(["#E8C9D2", "#C7D8E8", "#E9E2C8", "#D9CFC0"]), stitch: "apron", pants: d.any(["#3A3340", "#2B2D33"]), cloth: "apron", shoe: d.any(["#ECEAE4", "#8C3A44"]), hair: d.any([...DARK, ...SALT]), age: d.some(0.5, 0.85), fat: d.some(0.2, 0.7) }),
  waitress: (d) => ({ parts: ["tee", "fore", d.any(["slim", "slacks"]), "sneaker", d.any(["pony", "bun", "bob"])], top: d.any(["#1D1E22", "#E9E6DF", "#4A5160"]), weave: "apron", pants: d.any(["#1D1E22", "#2B2D33"]), cloth: "apron", shoe: d.any(["#ECEAE4", "#1D1E22"]) }),
  druggist: (d) => ({ parts: ["coat", "inner", "collar", "slacks", "flat", "foot", d.any(["bob", "pony", "bun", "long"]), d.odds(0.45) && "glasses"], top: "#F7F8F8", weave: "suit", shirt: d.any(["#DCE6F0", "#F0E2DC", "#EEF0F2"]), stitch: "button", pants: d.any(["#2E323A", "#5A5E66"]), shoe: "#EDEBE6", age: d.some(0.15, 0.6) }),
  stylist: (d) => ({ parts: [...d.any([["tee", "fore"], ["shirt", "collar"], ["hoodie"]]), d.any(["slim", "slacks"]), "sneaker", d.any(["long", "pony", "bob", "bun"])], top: d.any(["#1A1B1E", "#E9E4DA", "#B9A08A", "#34363C"]), shirt: d.any(["#1D1E22", "#F0ECE4"]), stitch: "button", weave: "plain", pants: d.any(["#1D1E22", "#2E3138"]), shoe: d.any(["#ECEAE4", "#1D1E22"]), hair: d.any([DARK[0], ...DYED]), makeup: d.some(0.6, 1) }),
  clerk: (d) => ({ parts: ["shirt", "vest", "jeans", "sneaker", d.any(["pony", "bob", "bun"]), d.odds(0.35) && "glasses"], top: "#2C7A5B", weave: "plain", shirt: d.any(["#F0EEE8", "#D9DEE6"]), stitch: "button", pants: d.any(["#2B3448", "#202226"]), cloth: "denim", shoe: "#ECEAE4" }),
  broker: (d) => ({ parts: ["suit", "inner", "collar", "slacks", "flat", "foot", d.any(["bob", "bun", "long"]), d.odds(0.35) && "glasses"], ...d.any([{ top: "#2A2C33", pants: "#2A2C33" }, { top: "#5A6A82", pants: "#2E3440" }, { top: "#8C5A5E", pants: "#33302F" }]), weave: "suit", shirt: "#F4F2EE", shoe: "#17130F", age: d.some(0.2, 0.6) }),
};
const PEOPLE = { ...MEN, ...WOMEN };

// 거리를 걷는 사람의 몫. 추운 달과 더운 달에는 옷차림이 달라진다
const STREET = { office: 9, boss: 5, student: 8, casual: 10, summer: 5, big: 3, hiker: 5, grandpa: 6, runner: 3, coated: 3, padded: 2, guard: 2, sweeper: 2, lady: 9, trench: 5, campus: 9, dress: 5, knit: 6, sporty: 4, auntie: 8, grandma: 6, bundled: 2 };
const COLD = { coated: 2.4, padded: 3, bundled: 3, trench: 1.6, summer: 0.15, big: 0.4, dress: 0.3 }, HOT = { coated: 0, padded: 0, bundled: 0, trench: 0, knit: 0.2, summer: 3, big: 2, dress: 2, runner: 1.5 };

// 차종마다 모는 사람. 순서는 tour-car.js의 CARS와 같다: 승용차, SUV, 승합차, 경차, 택시, 트럭, 버스, 오토바이, 스포츠카, 아벤타도르, 911, GT 쿠페
export const DRIVERS = [["office", "lady", "boss", "driver", "casual"], ["casual", "driver", "hiker", "knit", "summer"], ["chauffeur", "casual", "driver", "boss"], ["campus", "driver", "auntie", "student", "grandpa"], ["taxi"], ["trucker"], ["bus"], ["rider"], ["flashy", "heiress"], ["flashy", "heiress"], ["flashy", "heiress", "boss"], ["heiress", "flashy", "boss"], ...BRANDS.map((b) => b.drivers)];

const pick = (table, luck) => { let at = luck() * Object.values(table).reduce((a, b) => a + b, 0); for (const name in table) if ((at -= table[name]) < 0) return name; return "casual"; };
export function passer(luck, month = 5) { // 거리에 세울 사람의 부류
  const season = month > 11 || month < 3 ? COLD : month > 5 && month < 9 ? HOT : {};
  return pick(Object.fromEntries(Object.entries(STREET).map(([k, v]) => [k, v * (season[k] ?? 1)])), luck);
}

const FADE = 0.24;
const HATS = new Set(["cap", "beanie", "helmet", "guard", "flatcap", "fedora"]); // 머리를 덮어, 그 밑의 머리카락을 그리지 않는 것
const linear = new Map(), tone = (hex, fade = 0) => { // fade: 햇볕에 바랜 옷감처럼 빛깔을 눅이는 정도
  const key = `${hex}${fade}`;
  if (!linear.has(key)) { const { r, g, b } = new Color(hex), grey = r * 0.3 + g * 0.6 + b * 0.1; linear.set(key, [r, g, b].map((v) => mix(v, grey, fade) * (1 - fade * 0.55))); }
  return linear.get(key);
};

// 부류 name의 사람 하나. seed가 같으면 늘 같은 사람이다
// more: 고쳐 입힐 것. 가게 점원의 조끼 색이나 빈손처럼 자리에 따라 정해지는 것이다
export function dressed(name, seed, more = {}) {
  const luck = dice(1 + Math.floor(seed * 2147483000)), odds = (p) => luck() < p, any = (list) => list[Math.floor(luck() * list.length)], some = (a, b) => mix(a, b, luck());
  for (let i = 0; i < 3; i++) luck();
  const sex = name in WOMEN ? "f" : "m", woman = sex === "f";
  const o = { hair: any(odds(woman ? 0.55 : 0.78) ? DARK : DYED), size: woman ? some(0.89, 0.965) : some(0.955, 1.045), fat: woman ? some(-0.35, 0.1) : some(-0.25, 0.25), makeup: woman ? some(0.4, 1) : some(0, 0.7), age: some(0, 0.3), stoop: 0, pace: some(1.1, 1.5), hold: "", weave: "plain", stitch: "plain", cloth: "plain", top: "#6E7278", shirt: "#ECEAE6", pants: "#2B2D33", shoe: "#26282C", tie: "#7A2230", bag: "#2A2C31", hat: "#23262C", extra: "#E9E6DF",
    ...PEOPLE[name]({ any, some, odds, near: (list, make) => make(list.find(([most]) => seed <= most)[1]), phone: () => any(["phone", "cup", "", ""]) }), ...more };
  if (o.whole) o.pants = o.top;
  const parts = ["head", "hand", ...o.parts.filter(Boolean)], held = ["case", "tote", "purse", "sacks", "cane", "phone", "cup"].includes(o.hold) ? [`m.${o.hold}`] : [];
  const names = [...new Set(parts)].map((p) => `${sex}.${p}`).concat(held), flat = [...tone(o.top, FADE), CLOTH[o.weave], ...tone(o.shirt, FADE), CLOTH[o.stitch], ...tone(o.pants, FADE), CLOTH[o.cloth], ...tone(o.shoe, FADE), luck(), ...tone(o.hair), o.makeup, ...tone(any(SKIN)), +woman, ...tone(o.bag, FADE), luck(), ...tone(o.tie, FADE), luck(), ...tone(o.hat, FADE), names.some((n) => HATS.has(n.slice(2))) ? luck() : -1, ...tone(o.extra, FADE), luck()];
  return { name, sex, parts: names, key: names.join(" "), size: o.size, pace: o.pace, stoop: o.stoop, hold: o.hold, says: o.says || "robbed", shape: [o.age, o.fat, some(-1, 1), some(-1, 1)], hues: new Float32Array(flat) };
}
