// 3D 임장의 행인. 길과 보도를 따라 걷고 횡단보도는 신호를 지켜 건넌다. 총소리에 놀라면 달아나거나 웅크리고, 맞으면 휘청이거나 쓰러진다.
// 일정 수준 이상 총이나 큰 충격을 맞은 사람은 다시 일어나지 않는다. 모두 어른이고, 학교 안에는 세우지 않는다. 멀어진 사람은 내 둘레의 길로 옮겨 늘 거리에 사람이 있게 한다.
import { dice, ease, mix } from "./tour-mold.js?v=20261227bangbae2";
import { stride } from "./tour-gait.js?v=20261227bangbae2";
import { dressed, passer } from "./tour-look.js?v=20261227bangbae2";
import { inside } from "./tour-world.js?v=20261227bangbae2";

const FOOT = new Set(["footway", "pedestrian", "cycleway", "path"]);
const NEAR = 42, FAR = 135; // 새로 세우는 거리(m)
const SAY = {
  hurt: ["악!", "아야!", "왜 이러세요!", "으악!", "아프잖아요!", "뭐예요 진짜!"],
  robbed: ["내 차 내놔요!", "도둑이야!", "왜 이러세요!", "제 차예요!", "경찰 불러요!", "거기 서요!"],
  taxi: ["내 택시 내놔!", "손님, 왜 이래요!", "아이고, 내 차!", "택시 도둑이야!", "나 개인택시야!"],
  bus: ["버스는 안 됩니다!", "승객이 있어요!", "이거 시내버스예요!", "회사에 신고합니다!"],
  truck: ["짐 실렸다고요!", "내 밥줄이야!", "야! 거기 서!", "트럭 내놔!"],
  rider: ["배달 늦는다고요!", "내 오토바이!", "음식 식어요!", "헬멧도 없으면서!"],
  rich: ["이게 얼만데!", "내 차 건들지 마!", "할부도 안 끝났어!", "변호사 부를 거야!"],
  dive: ["으악!", "비켜요!", "위험해요!", "미쳤어요?!"],
  bump: ["어이쿠!", "조심하세요!", "앞 좀 보세요!", "깜짝이야!"],
  flee: ["도망쳐!", "꺄악!", "경찰 불러요!", "신고할 거예요!", "총이다!", "사람 살려!"],
  cower: ["살려주세요…", "쏘지 마세요!", "제발요…"],
  fear: ["쏘지 마세요!", "자, 잠깐만요!", "살려주세요!"],
  rise: ["아이고…", "너무해요!", "경찰 부를 거예요!", "가만 안 둬요!"],
};

const length = (pts) => { const at = [0]; pts.slice(1).forEach((b, i) => at.push(at[i] + Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]))); return at; };
const over = ({ pts: [[ax, ay], [bx, by]], width }, { x, y }) => { // 그 횡단보도에 있거나 막 들어서려는지
  const l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l, on = (x - ax) * ux + (y - ay) * uy;
  return on > -0.5 && on < l + 0.5 && Math.abs((y - ay) * ux - (x - ax) * uy) < width / 2 + 0.4;
};

// 걸어 다닐 길을 엮는다: 길(ways), 그 가운데 횡단보도(zebras), 사람이 설 자리(spots). schools: 학교 터의 고리들
export function tread(shape, schools, most = 900) {
  const taught = (x, y) => schools.some((ring) => inside(x, y, ring)), { strolls, walks, posts } = shape.street, lines = [
    ...shape.roads.filter((r) => FOOT.has(r.kind) && !r.level && Math.hypot(...r.pts[r.pts.length >> 1]) < most && !r.pts.some(([x, y]) => taught(x, y))),
    ...strolls.map((line) => (Array.isArray(line) ? { pts: line, width: 2.2 } : line)),
  ];
  const way = ({ pts, width, id, cross = null }) => { const at = length(pts); return { pts, at, long: at[at.length - 1], width, id, cross, ends: [null, null], doors: [], busy: 0 }; };
  const along = lines.map(way).filter((w) => w.long > 20);
  const zebras = walks.filter(({ a, b }) => !taught(...a) && !taught(...b)).map(({ a, b, half, light, id }) => { // 횡단보도. 양 끝은 보도 안쪽까지다
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], near = (p) => Math.min(Math.hypot(p.x - a[0], p.y - a[1]), Math.hypot(p.x - b[0], p.y - b[1])), post = posts.filter((p) => p.light === light).sort((p, q) => near(p) - near(q))[0];
    return way({ pts: [[a[0] - u[0] * 1.3, a[1] - u[1] * 1.3], [b[0] + u[0] * 1.3, b[1] + u[1] * 1.3]], width: half * 2 - 1.4, id, cross: { light: post ? light : -1, group: post?.group } });
  });
  const ways = [...along, ...zebras];
  for (const zebra of zebras) for (const end of [0, 1]) for (const [other, s] of jointsOf(ways, zebra, end)) if (!other.cross) other.doors.push({ s, zebra, end }); // 지나가다 건널 수 있는 곳
  return { ways, zebras, spots: along.flatMap((way) => Array.from({ length: Math.ceil(way.long / 9) }, (_, i) => { const s = Math.min(way.long, i * 9 + 4); return [way, s, ...onWay(way, s)]; })) };
}

function onWay(way, s) { // 길의 s(m)에 있는 자리와 그곳의 방향
  let i = 0;
  while (i < way.at.length - 2 && way.at[i + 1] < s) i++;
  const a = way.pts[i], b = way.pts[i + 1], l = way.at[i + 1] - way.at[i] || 1, t = (s - way.at[i]) / l;
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), (b[0] - a[0]) / l, (b[1] - a[1]) / l];
}

// 길의 끝에서 이어지는 다른 길. 처음 닿을 때 찾아 둔다
const jointsOf = (ways, way, end) => (way.ends[end] ||= (() => {
  const [x, y] = way.pts[end ? way.pts.length - 1 : 0], out = [];
  for (const other of ways) {
    if (other === way) continue;
    let best = 3.4, at = -1;
    for (let i = 0; i < other.pts.length - 1; i++) {
      const [ax, ay] = other.pts[i], [bx, by] = other.pts[i + 1], ex = bx - ax, ey = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1))), d = Math.hypot(ax + ex * t - x, ay + ey * t - y);
      if (d < best) { best = d; at = other.at[i] + (other.at[i + 1] - other.at[i]) * t; }
    }
    if (at >= 0) out.push([other, at]);
  }
  return out;
})());

export class Folk {
  // schools: 학교 터의 고리들, net: 미리 엮은 길
  constructor(shape, footing, count, schools, net = tread(shape, schools)) {
    const luck = this.luck = dice(91);
    Object.assign(this, net);
    this.footing = footing;
    this.turn = 0; // 다음에 옮길 사람
    this.list = Array.from({ length: count }, () => ({ pace: 1.05 + luck() * 0.5, step: luck() * 6, still: luck() * 50, speed: 0, x: 0, y: 1e5, h: 0, turn: 0, size: 0.94 + luck() * 0.1, luck: [luck(), luck(), luck(), 0], mood: "walk", look: dressed("casual", luck()), clock: 0, off: [0, 0], push: [0, 0], side: 0, lane: 0 }));
    this.month = 5; // 옷차림을 고르는 달
    this.event = () => {}; // 무슨 일이 났는지 알린다: (일, 사람)
  }

  // 새로 엮은 길로 갈아탄다. 걷던 사람은 제 길을 이어 걷고, 없어진 길의 사람은 다시 세울 때까지 치워 둔다
  rewire(net) {
    const ways = new Map(net.ways.map((w) => [w.id, w]));
    Object.assign(this, { ways: net.ways, zebras: net.zebras, spots: net.spots });
    for (const p of this.list) if (p.way) { const way = ways.get(p.way.id); if (way) p.way = way; else Object.assign(p, { way: null, y: 1e5 }); }
  }

  on(way, s) { return onWay(way, s); }

  joints(way, end) { return jointsOf(this.ways, way, end); }

  // p를 부류 name의 사람으로 바꾼다. seed가 같으면 늘 같은 사람이다
  cast(p, name = passer(this.luck, this.month), seed = this.luck()) { const look = p.look = dressed(name, seed); p.pace = look.pace; p.size = look.size; }

  place(p, way, s) { // 그 길 위에 새로 세운다
    this.cast(p);
    const { luck } = this, [x, y, ux, uy] = this.on(way, s), back = luck() < 0.5, lane = (luck() - 0.5) * Math.max(0.6, way.width - 1.1);
    Object.assign(p, { way, s, back, lane, wait: 0, x: x - uy * lane, y: y + ux * lane, off: [0, 0], push: [0, 0], mood: "walk", clock: 0, alarm: 0, sore: 0, wound: 0, dead: false, bled: false, fall: 0, rise: 0, cower: 0, fear: 0, hurt: 0, words: "", turn: Math.atan2(ux * (back ? -1 : 1), -uy * (back ? -1 : 1)), speed: p.pace });
    p.h = this.footing.base(p.x, p.y);
  }

  // 멀어진 사람을 at 둘레의 길로 옮긴다. seen(x, y)이면 눈앞이라 세우지 않는다. all이면 한꺼번에 모두
  gather([x, y], seen, all = false) {
    if (!this.list.length || !this.spots.length) return;
    for (let k = all ? this.list.length : 2; k > 0; k--) {
      const p = this.list[this.turn = (this.turn + 1) % this.list.length];
      if (Math.hypot(p.x - x, p.y - y) < FAR + 25) continue;
      for (let i = 0; i < 40; i++) {
        const [way, s, a, b] = this.spots[Math.floor(this.luck() * this.spots.length)], far = Math.hypot(a - x, b - y);
        if (far > FAR || far < (all ? 7 : NEAR) || (!all && seen(a, b)) || this.list.some((o) => o !== p && Math.hypot(o.x - a, o.y - b) < 5)) continue;
        this.place(p, way, s);
        break;
      }
    }
  }

  say(p, kind) {
    if (this.list.filter((o) => o.words).length > 3) return;
    const list = SAY[kind];
    p.words = list[Math.floor(this.luck() * list.length)];
    p.talk = 1.7;
  }

  mood(p, mood, rest = 0) { Object.assign(p, { mood, rest, clock: 0 }); }

  // 겁먹게 한 곳에서 멀어지는 쪽으로 달아난다
  flee(p, rest = 9 + this.luck() * 6) {
    this.mood(p, "flee", rest);
    if (this.fright) { const [a, b] = [-6, 6].map((d) => { const [x, y] = this.on(p.way, Math.min(p.way.long, Math.max(0, p.s + d))); return Math.hypot(x - this.fright[0], y - this.fright[1]); }); p.back = a > b; }
  }

  // (x, y)에서 난 큰 소리. far(m) 안의 사람들이 조금씩 늦게 알아차린다
  scare(x, y, far) {
    this.fright = [x, y];
    for (const p of this.list) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < far && !["down", "rise", "hurt"].includes(p.mood) && !p.alarm) p.alarm = 0.08 + d * 0.006 + this.luck() * 0.4;
    }
  }

  // 겨눔을 당한 사람은 손을 든다
  threaten(p, x, y) {
    if (!["walk", "fear"].includes(p.mood)) return;
    if (p.mood === "walk") { this.mood(p, "fear"); this.say(p, "fear"); }
    this.fright = [x, y];
    p.aimed = p.clock;
  }

  // (dx, dy) 쪽으로 밀리며 맞는다. gun이면 총격(머리 1발, 몸통 2발, 다리 3발 수준이면 영구 쓰러짐), 아니면 주먹·차 충돌
  hit(p, dx, dy, power, from, gun = false) {
    const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, front = Math.sin(p.turn) * ux - Math.cos(p.turn) * uy > 0.15;
    if (p.dead) return gun;
    if (!gun && (p.mood === "down" || (p.mood === "rise" && p.rise < 0.5))) return false;
    p.sore = (p.sore || 0) + 1;
    p.wound = (p.wound || 0) + (gun ? power : power * 0.35);
    p.cower = p.fear = 0;
    this.fright = from;
    p.to = Math.atan2(front ? ux : -ux, front ? -uy : uy); // 밀린 쪽으로 엎어지거나, 마주 보고 뒤로 넘어간다
    const fatal = gun ? p.wound >= 1.7 : p.wound >= 2.2;
    if (fatal || (!gun && (power >= 1 || p.sore > 2))) {
      const lying = p.mood === "down";
      Object.assign(p, { front: lying ? p.front : front, fall: lying ? Math.max(p.fall || 0, 0.9) : 0.02, rise: 0, hurt: 0, sore: 0, dead: fatal, push: [ux * (2.2 + power * 1.5), uy * (2.2 + power * 1.5)] });
      this.mood(p, "down", fatal ? 1e9 : 2.4 + power * 0.9 + this.luck() * 1.6);
    } else {
      if (p.mood !== "down") { p.push = [ux * (gun ? 2.9 : 2.4) * power, uy * (gun ? 2.9 : 2.4) * power]; this.mood(p, "hurt", gun ? 0.65 : 0.85); }
    }
    if (p.mood === "down" || gun || this.luck() < 0.7) this.say(p, "hurt");
    return true;
  }

  // 달려오는 차를 피해 (dx, dy) 쪽으로 몸을 던지고 달아난다
  dodge(p, dx, dy, from) {
    if (p.dead) return;
    this.fright = from;
    p.cower = p.fear = 0;
    p.to = Math.atan2(dx, -dy);
    p.push = [dx, dy];
    this.mood(p, "hurt", 0.5);
    this.say(p, "dive");
  }

  // 탈것에서 내린 사람을 (x, y, h)에 세운다. [dx, dy] 쪽으로 밀려나고, power 1 이상이면 넘어졌다가 일어나 달아난다. 가까운 보도까지 난 길을 걷는다
  // who는 [부류, 씨앗]이다. 없으면 지나가던 사람처럼 고른다
  eject([x, y, h], [dx, dy], power, from, who) {
    const p = this.list.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) - (b.words ? 1e4 : 0) > Math.hypot(a.x - x, a.y - y) - (a.words ? 1e4 : 0) ? b : a), this.list[0]);
    if (!p) return null;
    let best = 60, to = [x + dx * 45, y + dy * 45];
    for (const [, , a, b] of this.spots) { const far = Math.hypot(a - x, b - y); if (far < best && far > 9 && (a - x) * dx + (b - y) * dy > 0) { best = far; to = [a, b]; } }
    const pts = [[x, y], to], at = length(pts), way = { pts, at, long: at[1], width: 1, cross: null, ends: [[], null], doors: [], busy: 0 };
    this.place(p, way, 0);
    if (who) this.cast(p, ...who);
    Object.assign(p, { lane: 0, back: false, x, y, h, speed: 0, turn: Math.atan2(dx, -dy) });
    this.fright = from;
    if (power > 0) this.hit(p, dx, dy, power, from); else this.flee(p);
    p.words = "";
    this.say(p, who ? p.look.says : "flee");
    return p;
  }

  // 몸의 세 곳: [x, y, 높이, 반지름]. 쓰러진 몸은 넘어간 쪽으로 눕는다
  body(p) {
    const lying = (p.fall || 0) * (1 - (p.rise || 0)), a = lying * 1.5, s = (p.front ? 1 : -1) * Math.sin(a), dx = Math.sin(p.turn) * s, dy = -Math.cos(p.turn) * s, low = mix(0.95, 0.16, lying) - (p.cower || 0) * 0.45;
    return [[0.62, 0.17], [0.28, 0.27], [-0.5, 0.22]].map(([up, r]) => [p.x + dx * up, p.y + dy * up, p.h + low + up * Math.cos(a) * (1 - (p.cower || 0) * 0.55), r]);
  }

  // me: 걷고 있는 나. 가까이 가면 멈춰 서고, 뛰어서 부딪히면 비틀거리고, 퀵보드로 받으면 넘어진다
  move(dt, me) {
    for (const p of this.list) {
      if (!p.way) continue;
      p.clock += dt;
      p.still += dt;
      if (p.words && (p.talk -= dt) < 0) p.words = "";
      if (p.alarm && (p.alarm -= dt) <= 0) { // 총소리를 알아차렸다
        p.alarm = 0;
        if (p.mood === "walk" || p.mood === "fear") { if (this.luck() < 0.74) this.flee(p); else this.mood(p, "cower", 6 + this.luck() * 4); this.say(p, p.mood); }
        else if (p.mood === "flee" || p.mood === "cower") p.rest = Math.max(p.rest, p.clock + 7);
      }
      const near = me ? Math.hypot(p.x - me.x, p.y - me.y) : 99;
      let pace = 0, face = null;
      if (p.mood === "walk") pace = near < 1.15 ? 0 : p.pace;
      if (p.way.cross) { // 횡단보도 앞에서는 푸른불이나 차가 끊길 때를 기다린다
        if (p.wait && p.mood !== "walk") p.wait = 0;
        if (p.wait) { p.wait += dt; pace = 0; if (p.wait > 1.2 && this.mayCross(p.way, p)) p.wait = 0; } else if (p.mood === "walk") pace = this.hurried(p) ? 2.4 : p.pace * 1.08;
        p.way.count = (p.way.count || 0) + 1;
      }
      else if (p.mood === "flee") { pace = 4.6 + p.luck[0] * 1.5; if (p.clock > p.rest) this.mood(p, "walk"); }
      else if (p.mood === "hurt") { if (p.clock > p.rest) this.flee(p); }
      else if (p.mood === "cower") { if (p.clock > p.rest) this.mood(p, "walk"); }
      else if (p.mood === "fear") { face = this.fright; if (p.clock - p.aimed > 0.8) this.flee(p); }
      else if (p.mood === "down") {
        const was = p.fall;
        p.fall = Math.min(1, p.fall + dt / 0.5);
        if (was < 0.9 && p.fall >= 0.9) this.event("fall", p);
        if (!p.dead && p.clock > p.rest) { this.mood(p, "rise"); this.say(p, "rise"); }
      } else if (p.mood === "rise") { p.rise = Math.min(1, p.clock / 1.7); if (p.rise === 1) { p.fall = p.rise = 0; this.flee(p); } }
      p.hurt = p.mood === "hurt" ? ease(0, 0.09, p.clock) * (1 - ease(0.3, 0.85, p.clock)) : 0;
      p.cower = mix(p.cower || 0, p.mood === "cower" ? 1 : 0, Math.min(1, dt * 7));
      p.fear = mix(p.fear || 0, p.mood === "fear" ? 1 : 0, Math.min(1, dt * 8));
      p.cry = mix(p.cry || 0, p.mood === "down" && p.clock > 0.7 ? -1 : p.words || p.mood === "flee" ? 1 : 0, Math.min(1, dt * 14)); // 소리칠 때는 입을 벌리고, 쓰러져 있을 때는 눈을 감는다
      if (me && near < 1 && p.mood !== "down" && p.mood !== "rise") {
        if (me.ride > 0.5 && me.speed > 7) { if (this.hit(p, me.vx + (p.x - me.x) * 9, me.vy + (p.y - me.y) * 9, Math.min(3, me.speed / 9), [me.x, me.y])) this.event("crash", p); }
        else if (near < 0.62 && me.speed > 3 && p.mood === "walk") { p.push = [(p.x - me.x) * 4 + me.vx * 0.12, (p.y - me.y) * 4 + me.vy * 0.12]; this.mood(p, "hurt", 0.5); this.say(p, "bump"); this.event("bump", p); }
      }
      // 친구 차·공유 주차 차량이 다가오거나 서 있으면 시민이 뚫고 가지 않고 비켜 간다
      const peerCars = this.cars?.extra;
      if (peerCars?.length && p.mood !== "down" && p.mood !== "rise") {
        for (const c of peerCars) {
          if (Math.abs(p.x - c.x) > 18 || Math.abs(p.y - c.y) > 18 || Math.abs(p.h - c.h) > 1.8) continue;
          const dx = p.x - c.x, dy = p.y - c.y, a = dx * c.ux + dy * c.uy, b = dy * c.ux - dx * c.uy, hl = (c.long || 4.6) / 2, hw = (c.wide || 1.9) / 2, s = Math.sign(b) || 1, out = [-c.uy * s, c.ux * s], v = Math.abs(c.go || 0), way = Math.sign(c.go || 1);
          const on = a * way - hl;
          if (Math.abs(a) < hl + 0.55 && Math.abs(b) < hw + 0.55) {
            const over = hw + 0.6 - Math.abs(b);
            p.push = [out[0] * (1.8 + over * 4), out[1] * (1.8 + over * 4)];
            if (v > 2.2) pace = 0;
          } else if (v > 2.5 && on > 0 && on < v * 1.1 + 1.4 && Math.abs(b) < hw + 0.75 && p.clock > (p.dodged || 0)) {
            p.dodged = p.clock + 1.6;
            this.dodge(p, out[0] * 6.5, out[1] * 6.5, [c.x, c.y]);
          }
        }
      }

      // 길을 따라간다. 밀려난 몫(off)은 걷는 동안 천천히 줄어든다
      p.speed += (pace - p.speed) * Math.min(1, dt * 6);
      const s0 = p.s;
      p.s += p.speed * dt * (p.back ? -1 : 1);
      if (p.s < 0 || p.s > p.way.long) this.turnOff(p);
      else if (p.mood === "walk") for (const { s, zebra, end } of p.way.doors) if ((s0 < s) !== (p.s < s) && this.luck() < 0.3) { this.enter(p, { way: zebra, s: end ? zebra.long : 0, back: !!end }); break; }
      const [x, y, ux, uy] = this.on(p.way, p.s), sign = p.back ? -1 : 1, slack = Math.exp(-dt * (p.speed > 0.3 ? 0.55 : 0));
      p.off = [p.off[0] * slack, p.off[1] * slack];
      if (Math.abs(p.push[0]) + Math.abs(p.push[1]) > 0.02) {
        const gx = p.push[0] * dt, gy = p.push[1] * dt, l = Math.hypot(gx, gy) || 1, ex = p.x + gx + (gx / l) * 0.4, ey = p.y + gy + (gy / l) * 0.4;
        if (this.footing.clear(p.x, p.y, p.h + 0.7, ex, ey, p.h + 0.7) < 1 || this.footing.blocked(ex, ey)) p.push = [0, 0]; else { p.off[0] += gx; p.off[1] += gy; }
        const drag = Math.exp(-dt * 4.2);
        p.push = [p.push[0] * drag, p.push[1] * drag];
      }
      const px = x - uy * p.lane + p.off[0], py = y + ux * p.lane + p.off[1], along = Math.hypot(px - p.x, py - p.y) > 0.004 && pace && Math.hypot(...p.off) > 0.6 ? Math.atan2(px - p.x, -(py - p.y)) : Math.atan2(ux * sign, -uy * sign);
      const to = p.mood === "hurt" || p.mood === "down" || p.mood === "rise" ? p.to ?? p.turn : face ? Math.atan2(face[0] - p.x, -(face[1] - p.y)) : p.mood === "cower" ? p.turn : along;
      p.turn += Math.atan2(Math.sin(to - p.turn), Math.cos(to - p.turn)) * Math.min(1, dt * (p.mood === "down" ? 14 : p.mood === "walk" ? 5 : 8));
      p.x = px;
      p.y = py;
      p.step += stride(p.speed) * dt;
      p.h = this.footing.floor(p.x, p.y, Math.min(p.h, this.footing.base(p.x, p.y))).h;
    }
    for (const w of this.zebras) { // 차가 보고 선다. 나도 횡단보도에 다가서면 차가 서지만, 마냥 서 있으면 지나간다
      w.mine = me && over(w, me) ? (w.mine || 0) + dt : 0;
      w.busy = (w.count || 0) + (w.mine > 0 && w.mine < 12 ? 1 : 0);
      w.count = 0;
    }
  }

  mayCross({ cross, long, pts }) { // 지금 건너기 시작해도 되는지
    return cross.light >= 0 ? this.signals.walk(cross.light, cross.group) > long / 1.5 : !this.cars?.coming(pts[0], pts[1]);
  }

  hurried({ way: { cross, long }, s, back, pace }) { return cross.light >= 0 && this.signals.walk(cross.light, cross.group) < (back ? s : long - s) / pace; }

  // 길이 끝났다: 이어지는 길로 꺾거나 돌아선다. 달아나던 사람은 더 멀어지는 쪽이 없으면 웅크린다
  turnOff(p) {
    const end = p.s > 0 ? 1 : 0, at = Math.min(p.way.long, Math.max(0, p.s)), list = this.joints(p.way, end).flatMap(([way, s]) => [true, false].map((back) => ({ way, s, back }))).filter(({ way, s, back }) => (back ? s : way.long - s) > 8);
    const score = ({ way, s, back }) => { const [x, y] = this.on(way, s + (back ? -8 : 8)); return Math.hypot(x - this.fright[0], y - this.fright[1]); };
    p.s = at;
    let next = null;
    if (p.mood === "flee" && this.fright) {
      next = list.sort((a, b) => score(b) - score(a))[0];
      if (!next || score(next) < Math.hypot(p.x - this.fright[0], p.y - this.fright[1]) - 2) { this.mood(p, "cower", 5 + this.luck() * 4); p.back = !p.back; return; }
    } else if (list.length && this.luck() < 0.8) next = list[Math.floor(this.luck() * list.length)];
    if (!next) { p.back = !p.back; p.wait = 0; return; }
    this.enter(p, next);
  }

  enter(p, next) { // 다른 길로 옮겨 간다. 횡단보도면 어귀에서 기다린다
    const lane = Math.min(Math.abs(p.lane), Math.max(0.3, next.way.width - 1.1) / 2) * Math.sign(p.lane || 1), [x, y, ux, uy] = this.on(next.way, next.s);
    Object.assign(p, next, { lane, wait: next.way.cross ? 0.01 : 0, off: [p.x - (x - uy * lane), p.y - (y + ux * lane)] }); // 자리는 그대로 두고 새 길로 차츰 옮겨 간다
  }
}
