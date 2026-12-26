// 여는 과정을 우리 서버에 짧게 남긴다: 어느 단계까지 갔고, 몇 초 걸렸고, 왜 끊겼는지. 내 손에 없는 폰에서만 나는 문제를 찾으려는 것이다.
// 브라우저의 종류와 화면 크기, 걸린 시간만 담는다. 누구인지, 어디를 걸었는지는 담지 않는다.
import { tier } from "./tour-tier.js?v=20261227bangbae2";

const system = () => {
  const names = navigator.userAgent.match(/iPhone OS [\d_]+|Android [\d.]+|Windows|Macintosh|(?:Version|CriOS|Chrome|Firefox|SamsungBrowser|KAKAOTALK|NAVER)[/ (][\d.]*/g) || [];
  return [...new Set(names), matchMedia("(display-mode: standalone)").matches || navigator.standalone ? "app" : ""].join(" ").trim();
};

export class Trace {
  constructor(version) { this.version = version || ""; this.begin(); }

  begin() {
    Object.assign(this, { from: performance.now(), since: performance.now(), step: "받는 중", steps: [], done: false });
    clearTimeout(this.late);
    this.late = setTimeout(() => { if (!this.done && this.step !== "걷기") this.send("slow"); }, 30000); // 오래 걸리면 창이 죽기 전에 한 번 남긴다
  }

  at(step) {
    const now = performance.now();
    this.steps.push([this.step, Math.round(now - this.since)]);
    this.step = step;
    this.since = now;
  }

  // result: open 걷기 시작, left 기다리다 닫음, slow 30초가 넘음, lost 세우다 끊김, cut 걷다 끊김, died 지난번에 창이 죽음, failed 못 엶
  send(result, error, note = "") {
    this.done ||= /open|failed|left/.test(result);
    const body = JSON.stringify({
      version: this.version, result, level: tier.level, at: this.step, seconds: Math.round((performance.now() - this.from) / 100) / 10, steps: this.steps.slice(-12),
      cause: String(error?.message || "").slice(0, 160), note, screen: `${innerWidth}x${innerHeight}@${devicePixelRatio}`, system: system(),
    });
    fetch("/api/tour/trace", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  }

  code(error) { return [this.version, `L${tier.level}`, this.step, String(error?.message || "").slice(0, 60)].filter(Boolean).join(" · "); } // 못 열었을 때 화면에 작게 보여 주는 까닭
}
