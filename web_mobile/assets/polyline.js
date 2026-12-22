/** 구글 폴리라인 형식(소수점 5자리)을 [[위도, 경도], …] 로 푼다. */
export function decode(text) {
  const out = [];
  let i = 0, lat = 0, lng = 0;
  const next = () => {
    let bits = 0, shift = 0, b;
    do {
      b = text.charCodeAt(i++) - 63;
      bits |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    return bits & 1 ? ~(bits >> 1) : bits >> 1;
  };
  while (i < text.length) {
    lat += next();
    lng += next();
    out.push([lat / 1e5, lng / 1e5]);
  }
  return out;
}
