// 건물 안을 짓는 일꾼. 문 앞에 다가섰을 때 켜고, 밖으로 멀어지면 끈다. 화면은 멈추지 않는다.
import { Nook } from "./tour-nook.js?v=20261226inside10";
import { buildHall, buildHome, buildLobby, flip } from "./tour-home.js?v=20261226inside10";

const TAG = new URL(import.meta.url).search, bring = (name) => import(`./${name}.js${TAG}`);

const jobs = {
  // 공동현관 로비
  lobby: async (ask) => buildLobby(new Nook(), ask),
  // 한 층의 엘리베이터 홀과 집 하나. book은 평면도 책의 이름
  home: async ({ book, plan, unit, flipped, seed, no, floor, year }) => {
    const { PLANS } = await bring(book), one = PLANS[plan], n = new Nook(), u = one.units[unit], home = buildHome(n, flipped ? flip(u) : u, { ceil: one.ceil, look: one.look, seed, year });
    buildHall(n, home, { no, floor, look: one.look });
    return n;
  },
  // 이름난 건물의 안(tour-in-*.js)
  site: async ({ file, ...more }) => (await bring(file)).build(new Nook(more.nook), more),
};

self.onmessage = async ({ data: { id, job, ask } }) => {
  try {
    const n = await jobs[job](ask), [out, given] = n.bake(ask).give();
    self.postMessage({ id, out }, given);
  } catch (e) { self.postMessage({ id, error: `${e.message}\n${e.stack}` }); }
};
