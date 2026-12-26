// 건물 안과 가게 안의 겉감에 무늬를 입히는 셰이더 조각. tour-inside.js와 tour-shops.js가 같이 쓴다. 번호는 tour-nook.js의 KIND와 같다.
export const SKINS = /* glsl */ `
float n2(vec2 p) { return texture2D(uNoise, p).r; }
vec3 goods(float r) { return r < .15 ? vec3(.62, .05, .04) : r < .28 ? vec3(.80, .50, .05) : r < .43 ? vec3(.80, .78, .72) : r < .54 ? vec3(.06, .33, .12) : r < .67 ? vec3(.05, .16, .50) : r < .77 ? vec3(.36, .18, .07) : r < .86 ? vec3(.70, .24, .33) : r < .93 ? vec3(.16, .42, .52) : vec3(.05); } // 포장지의 색
// q: 면 위의 자리(m), px: 화소 하나의 폭(m), size: 칸의 크기(m), seed: 0~1, N: 면의 방향
void skinned(int kind, vec2 q, vec2 px, float size, float seed, vec3 N, inout vec3 albedo, inout float gloss, inout float metal) {
  if (kind == 1) { // 마루: 널마다 빛깔이 조금씩 다르고 이음매가 가늘다
    float row = floor(q.x / size), at = q.y / 1.2 + hash(vec2(row, 3.)), piece = floor(at), h = hash(vec2(row, piece)); vec2 g = vec2(q.x * 1.7 + h * 7., q.y * .11 + h * 3.);
    float grain = n2(g) * .6 + n2(g * vec2(3.1, 1.7)) * .4; albedo *= mix(.84, 1.13, h) * mix(.86, 1.12, grain);
    float gap = min(band(q.x / size, .012, .988, px.x / size), band(at, .0016, .9984, px.y / 1.2)); albedo *= mix(.5, 1., gap); gloss *= mix(.55, 1., gap) * mix(.8, 1.1, grain);
  } else if (kind == 2 || kind == 3) { // 타일과 대리석
    vec2 t = q / size, w = px / size, id = floor(t); float h = hash(id), g = kind == 2 ? .0022 / size : .0011 / size, line = band(t.x, g, 1. - g, w.x) * band(t.y, g, 1. - g, w.y);
    if (kind == 3) { vec2 m = q * .31 + h * 5.; float a = n2(m * .7), b = n2(m * 1.9 + .3), vein = abs(sin(dot(m, vec2(5.1, 3.3)) + a * 9. + b * 2.5)), fine = abs(sin(dot(m, vec2(-4.2, 7.9)) + a * 6. + b * 5.)); albedo *= 1. - .2 * smoothstep(.09, 0., vein) * smoothstep(.3, .7, b) - .1 * smoothstep(.06, 0., fine) * smoothstep(.45, .8, a); albedo *= mix(.94, 1.05, a); }
    else albedo *= mix(.95, 1.05, h) * mix(.96, 1.03, n2(q * 1.1));
    albedo = mix(albedo * .62, albedo, line); gloss *= mix(.2, 1., line);
  } else if (kind == 4) { float fade = 1. - smoothstep(.0008, .004, max(px.x, px.y)); vec2 w = q * 900.; albedo *= mix(1., .82 + .3 * (.5 + .5 * sin(w.x) * sin(w.y)), fade * .7) * mix(.9, 1.07, n2(q * .9)) * mix(.94, 1.05, texture2D(uNoise, q * 9.).a); } // 천
  else if (kind == 5) { vec2 g = q.x > 1e4 ? q : vec2(q.x * 1.3 + seed, q.y * .12); albedo *= mix(.8, 1.14, n2(g) * .6 + n2(g * vec2(4., 2.)) * .4); }
  else if (kind == 6) albedo *= mix(.985, 1.012, texture2D(uNoise, q * 5.).a) * mix(.985, 1.01, n2(q * .3)); // 벽지
  else if (kind == 7) { metal = 1.; albedo *= mix(.93, 1.05, texture2D(uNoise, vec2(q.x * .4, q.y * 14.)).a); }
  else if (kind == 9) albedo *= mix(.78, 1.12, texture2D(uNoise, q * 13.).a) * mix(.92, 1.06, n2(q * 1.7)); // 양탄자
  else if (kind == 11) albedo *= mix(.8, 1.12, n2(q * 2.3)) * mix(.9, 1.06, texture2D(uNoise, q * 6.).a);
  else if (kind == 12) { // 벽에 건 그림: 씨앗마다 다른 추상화
    vec2 p = q * (1.2 + seed) + seed * 9.; float a = n2(p * .22), b = n2(p * .13 + .4), h = seed * 6.28; vec3 one = .5 + .3 * cos(h + vec3(0., 2.1, 4.2)), two = .55 + .25 * cos(h * 2.3 + 1.8 + vec3(0., 1.6, 3.5)); one = mix(vec3(dot(one, vec3(.33))), one, .5); two = mix(vec3(dot(two, vec3(.33))), two, .55);
    albedo = mix(vec3(.82, .79, .72), one * one, smoothstep(.5, .54, a)); albedo = mix(albedo, two * two, smoothstep(.6, .63, b)); albedo = mix(albedo, vec3(.05), smoothstep(.012, .006, abs(a - .47)) * .7); albedo *= mix(.9, 1.05, texture2D(uNoise, q * 7.).a);
  } else if (kind == 13) { albedo = mix(vec3(.006), albedo, .4); }
  else if (kind == 14) { // 책등
    float col = floor(q.x * 34. + seed * 20.), h = hash(vec2(col, floor(seed * 40.))), k = hash(vec2(col, 7.)); vec3 c = .48 + .3 * cos(h * 6.28 + vec3(0., 2., 4.)); c = mix(vec3(dot(c, vec3(.33))) * mix(.5, 1.5, hash(vec2(col, 11.))), c, .42); albedo = mix(vec3(.72, .68, .6), c * c, step(.35, k)) * mix(.55, 1., band(q.x * 34. + seed * 20., .08, .92, px.x * 34.)); if (abs(N.y) > .5) albedo = vec3(.75, .72, .66);
  } else if (kind == 15) albedo *= mix(.7, 1.3, n2(q * 1.9));
  else if (kind == 16) { if (hash(floor(gl_FragCoord.xy)) > .8) discard; albedo *= .92; }
  else if (kind == 18) { float a = texture2D(uNoise, q * 2.6).a, b = texture2D(uNoise, q * 3.7 + .3).a; albedo = mix(albedo, vec3(.16, .15, .14), smoothstep(.72, .8, a) * .7); albedo = mix(albedo, vec3(.8, .77, .7), smoothstep(.72, .8, b) * .7); vec2 t = q / size, w = px / size; albedo *= mix(.7, 1., band(t.x, .004, .996, w.x) * band(t.y, .004, .996, w.y)); }
  else if (kind == 20) { float s = q.x / size, w = px.x / size; albedo *= mix(.3, 1., band(s, .05, .95, w)) * mix(.88, 1.06, n2(q * 1.3)); } // 나란한 객석: 한 자리마다 틈이 있다
  else if (kind == 19) { float s = q.x * 26., w = px.x * 26.; albedo *= mix(.36, 1.04, band(s, .22, 1., w)); }
  else if (kind == 21) { // 포장된 물건의 앞면: q는 면을 0~1로 잰 자리다. 바탕색에 띠와 상표 자리, 그림, 잔글씨
    float a = hash(vec2(seed * 91., 3.)), b = hash(vec2(seed * 57., 8.)), w = max(px.x, px.y), fine = 1. - smoothstep(.03, .16, w); vec3 two = goods(b), base = albedo;
    float cut = .3 + .35 * a, side = a > .5 ? smoothstep(cut - w, cut + w, q.y) : smoothstep(cut - w, cut + w, q.y + (q.x - .5) * .5); vec3 c = mix(base, two, .85 * side);
    vec2 o = (q - vec2(.5, a > .5 ? .72 : .62)) / vec2(.36, .13); float mark = smoothstep(1. + w * 4., 1. - w * 4., length(o)); c = mix(c, dot(c, vec3(.33)) > .3 ? vec3(.42, .03, .03) : vec3(.86, .84, .78), mark * .9);
    c = mix(c, base * .4, mark * step(abs(o.y), .32) * step(abs(o.x), .7) * step(.35, hash(vec2(floor(q.x * 11.), seed * 40.))) * fine);
    vec2 g = (q - vec2(.5, .3)) / vec2(.3, .16); c = mix(c, goods(fract(a * 7.3)) * 1.1, smoothstep(1.1, .8, length(g) + .35 * (n2(q * .9 + seed * 5.) - .5)) * step(.3, b) * .9);
    c = mix(c, vec3(.75), step(q.y, .1) * step(.03, q.y) * step(.4, hash(vec2(floor(q.x * 17.), floor(q.y * 40.)) + seed)) * fine * .6);
    albedo = mix(mix(base, two, .3 + .3 * a), c, fine) * mix(1., mix(.74, 1., smoothstep(0., .07, min(q.x, 1. - q.x))), fine);
  } else if (kind == 22) { // 냉장고에 줄지어 선 병과 캔: q.x는 옆으로 m, q.y는 선반 위로 m
    float x = q.x / size, id = floor(x), f = (fract(x) - .5) * size, group = floor((id + seed * 37.) / 3.), r = hash(vec2(group, seed * 77.)), can = step(.66, hash(vec2(group, 9.))), tall = mix(.2, .125, can) + .02 * r, wide = size * .43, w = max(px.x, px.y), y = q.y;
    float body = mix(wide, wide * .36, smoothstep(tall * .68, tall * .86, y) * (1. - can)), on = smoothstep(w, -w, abs(f) - body) * smoothstep(w, -w, y - tall), turn = f / wide;
    vec3 liquid = goods(r), label = goods(hash(vec2(group, 5. + seed))), c = mix(liquid * 1.15, label, smoothstep(w, -w, abs(y - tall * .42) - tall * .17) * .9);
    c = mix(c, vec3(.82), smoothstep(w, -w, abs(y - tall * .42) - tall * .045) * step(abs(f), wide * .62) * .8); c = mix(c, vec3(.85, .84, .8), step(tall * .9, y) * (1. - can)); c = mix(c, vec3(.6, .62, .64), step(tall * .94, y) * can);
    c *= .5 + .62 * sqrt(max(0., 1. - turn * turn)); c += .22 * smoothstep(.1, .0, abs(turn + .45));
    albedo = mix(mix(albedo * .35, goods(r) * .55, smoothstep(.02, .06, w) * step(y, tall)), c, on);
  } else if (kind == 24) { // 멀찍이 빽빽한 작은 갑: 담배 진열장, 뒤쪽 선반. size가 한 갑의 폭이다
    vec2 k = q / vec2(size, size * 1.5), id = floor(k), f = fract(k), w = px / vec2(size, size * 1.5); float r = hash(vec2(floor(id.x / 2.) + seed * 50., id.y)), fine = 1. - smoothstep(.2, .7, max(w.x, w.y));
    vec3 c = goods(r), two = goods(fract(r * 7.7)); c = mix(c, two, step(.62, f.y)); c = mix(c, vec3(.85), step(abs(f.x - .5), .26) * step(abs(f.y - .42), .11)); c *= band(f.x, .06, .94, w.x) * band(f.y, .03, .9, w.y) * .85 + .15;
    albedo = mix(mix(goods(r), two, .4) * .75, c, fine);
  }
}`;
