// 以武汉为中心的局部墨卡托投影。画布的 y 轴向下，书页模式再旋转 −34°。
const tau = Math.PI * 2,
  radiansPerDegree = Math.PI / 180,
  mercatorY = (y) => Math.asinh(Math.tan(y * radiansPerDegree)),
  project = ([x, y]) => [
    (x - 114.3) * radiansPerDegree * 12756274,
    (mercatorY(30.57) - mercatorY(y)) * 12756274,
  ],
  clip = (x, l, h) => Math.min(h, Math.max(x, l)),
  escapeHtml = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
const cosAngle = Math.cos(-34 * radiansPerDegree),
  sinAngle = Math.sin(-34 * radiansPerDegree);
const twist = ([x, y]) => [
    x * cosAngle - y * sinAngle,
    x * sinAngle + y * cosAngle,
  ],
  untwist = ([x, y]) => [
    x * cosAngle + y * sinAngle,
    y * cosAngle - x * sinAngle,
  ];
export {
  project,
  twist,
  clip,
  untwist,
  radiansPerDegree,
  tau,
  escapeHtml,
  mercatorY,
};
