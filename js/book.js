// 指北针、书页边缘、装订线、丝带和纸纹。书页和书签共用上缘曲线。
import { tau, clip } from "./projection.js";
import { $, state } from "./state.js";
import { screen } from "./viewport.js";
function compass(g, x, y, r, a) {
  const blue = "#203c4c",
    verm = "#b13227",
    ivory = "#fffcf1";
  g.save();
  g.translate(x, y);
  g.scale(r / 32, r / 32);
  g.lineCap = "round";
  g.lineJoin = "round";
  function circ(r, c, f) {
    g.beginPath();
    g.arc(0, 0, r, 0, tau);
    if (f) {
      g.fillStyle = f;
      g.fill();
    }
    g.strokeStyle = c;
    g.lineWidth = 0.9;
    g.stroke();
  }
  function poly(p, c) {
    g.beginPath();
    for (let [x, y] of p) g.lineTo(x, y);
    g.closePath();
    g.fillStyle = c;
    g.fill();
    g.strokeStyle = blue;
    g.lineWidth = 0.65;
    g.stroke();
  }
  circ(29.5, blue, ivory + "f5");
  circ(26, "#758585");
  g.save();
  g.rotate(a);
  for (let i = 0; i < 32; i++) {
    g.beginPath();
    g.moveTo(0, 25);
    g.lineTo(0, i % 8 === 0 ? 19 : i % 4 ? 23 : 21);
    g.strokeStyle = blue;
    g.lineWidth = i % 8 ? 0.65 : 1.6;
    g.stroke();
    g.rotate(tau / 32);
  }
  for (let j of [-1, 1]) {
    poly(
      [
        [0, -5],
        [19 * j, 0],
        [0, 2],
      ],
      ivory,
    );
    poly(
      [
        [0, 0],
        [19 * j, 0],
        [0, 5],
      ],
      blue,
    );
  }
  poly(
    [
      [0, -23],
      [-6, 2],
      [0, 0],
    ],
    verm,
  );
  poly(
    [
      [0, -23],
      [6, 2],
      [0, 0],
    ],
    "#f09568",
  );
  poly(
    [
      [0, 22],
      [-6, 2],
      [0, 0],
    ],
    ivory,
  );
  poly(
    [
      [0, 22],
      [6, 2],
      [0, 0],
    ],
    blue,
  );
  circ(2.6, blue, ivory);
  g.restore();
  let nx = Math.sin(a) * 35,
    ny = -Math.cos(a) * 35;
  g.font = "bold 13px Georgia,serif";
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.lineWidth = 4;
  g.strokeStyle = ivory;
  g.strokeText("N", nx, ny);
  g.fillStyle = blue;
  g.fillText("N", nx, ny);
  g.restore();
}
function showCompass() {
  const c = $("dial");
  let g = c.getContext("2d");
  g.clearRect(0, 0, c.width, c.height);
  compass(g, 90, 94, 69, state.angle);
}
function edgeWidth() {
  return state.output ? 32 : clip(state.width * 0.032, 10, 29);
}
function pageCap() {
  const t = new Path2D(),
    bh = edgeWidth(),
    cx = state.width / 2;
  t.moveTo(0, 0);
  t.lineTo(state.width, 0);
  t.lineTo(state.width, 2);
  t.bezierCurveTo(state.width * 0.84, 0, state.width * 0.63, 0, cx, bh * 0.7);
  t.bezierCurveTo(state.width * 0.37, 0, state.width * 0.16, 0, 0, 2);
  t.closePath();
  return t;
}
function bookEdges() {
  const t = state.ctx;
  t.save();
  t.fillStyle = "#fffdf4";
  t.fill(pageCap());
  t.restore();
  const g = state.ctx,
    e = edgeWidth(),
    w = state.width / 2,
    h = state.height;
  for (let flip of [false, true]) {
    g.save();
    if (flip) {
      g.translate(state.width, 0);
      g.scale(-1, 1);
    }
    const top = new Path2D();
    top.moveTo(e, 0);
    top.lineTo(e, h - e * 0.6);
    top.bezierCurveTo(
      w * 0.3,
      h - e * 1.1,
      w * 0.77,
      h - e * 1.42,
      w,
      h - e * 0.46,
    );
    top.lineTo(w, h + 1);
    top.lineTo(-1, h + 1);
    top.lineTo(-1, -1);
    top.closePath();
    g.save();
    g.clip(top);
    g.fillStyle = "#30484a";
    g.fillRect(0, 0, w, h);
    let grad = g.createLinearGradient(0, 0, e, 0);
    for (let [a, c] of [
      [0, "#87765a"],
      [0.18, "#c7bb9e"],
      [0.36, "#fffae6"],
      [0.63, "#ded3b9"],
      [0.96, "#b7aa8e"],
      [1, "#84775e"],
    ])
      grad.addColorStop(a, c);
    g.beginPath();
    g.moveTo(e, 0);
    g.lineTo(e * 0.07, e * 0.9);
    g.lineTo(e * 0.07, h - e * 0.14);
    g.lineTo(e, h - e * 0.6);
    g.closePath();
    g.fillStyle = grad;
    g.fill();
    g.beginPath();
    g.moveTo(e * 0.07, h - e * 0.14);
    g.bezierCurveTo(
      w * 0.35,
      h - e * 0.37,
      w * 0.72,
      h - e * 0.62,
      w,
      h - e * 0.07,
    );
    g.lineTo(w, h - e * 2);
    g.lineTo(e, h - e * 2);
    g.closePath();
    g.fillStyle = "#e2d9c3";
    g.fill();
    const count = Math.round(e * 0.75);
    for (let i = 0; i < count; i++) {
      const t = i / count,
        u = e * (1 - 0.91 * t),
        y = h - e * (0.6 - 0.45 * t);
      g.strokeStyle =
        i % 4 == 0 ? "#77664e96" : i % 2 ? "#fffcf2" : "#95876a85";
      g.lineWidth = i % 3 === 0 ? 1 : 0.6;
      g.beginPath();
      g.moveTo(u, e * 0.91 * t);
      g.bezierCurveTo(
        u + Math.sin(i) * 0.55,
        h * 0.31,
        u + Math.cos(i) * 0.55,
        h * 0.7,
        u,
        y,
      );
      g.bezierCurveTo(
        w * 0.3,
        h - e * (1.1 - 0.73 * t),
        w * 0.77,
        h - e * (1.42 - 0.82 * t),
        w,
        h - e * (0.46 - 0.39 * t),
      );
      g.stroke();
    }
    g.restore();
    let gloss = g.createLinearGradient(e, 0, e * 2.6, 0);
    gloss.addColorStop(0, "#76604745");
    gloss.addColorStop(0.15, "#fffefb66");
    gloss.addColorStop(1, "#fffefb00");
    g.fillStyle = gloss;
    g.fillRect(e, 0, e * 1.6, h - e * 0.65);
    g.restore();
  }
}
function well(x) {
  let g = state.ctx,
    s = clip(state.width * 0.071, 25, 65);
  g.save();
  g.translate(x, 0);
  let shade = g.createLinearGradient(-s, 0, s, 0);
  for (let [p, c] of [
    [0, "#fffded00"],
    [0.16, "#fffce652"],
    [0.29, "#594f3812"],
    [0.446, "#2a2a2385"],
    [0.492, "#211d19b3"],
    [0.5, "#141e20dc"],
    [0.513, "#fffbdfbc"],
    [0.555, "#76634372"],
    [0.69, "#fffee966"],
    [1, "#fffef000"],
  ])
    shade.addColorStop(p, c);
  g.fillStyle = shade;
  g.fillRect(-s, 0, 2 * s, state.height);
  g.lineWidth = 1;
  g.strokeStyle = "#382f29a8";
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, state.height);
  g.stroke();
  for (let i = 14; i < state.height - 15; i += 32) {
    g.fillStyle = "#2a2823";
    g.beginPath();
    g.ellipse(-1, i, 1.5, 1.8, 0, 0, tau);
    g.fill();
    g.strokeStyle = "#f8ecc7";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-1, i);
    g.bezierCurveTo(1, i + 5, -3, i + 15, -1, i + 21);
    g.stroke();
  }
  g.restore();
}
function riverTag(x, y, w, h, mobile = false) {
  const g = state.ctx,
    origin = screen([-1357, 0])[0],
    a = mobile ? x : origin + (x - origin) * 0.42,
    top = edgeWidth() * 0.69,
    bot = y + h * 0.45;
  g.save();
  const page = pageCap();
  page.rect(0, 0, state.width, state.height);
  g.clip(page, "evenodd");
  g.translate(a, top);
  g.rotate(-Math.atan2(x - a, bot - top));
  let L = Math.hypot(x - a, bot - top),
    b = w * 0.41;
  g.beginPath();
  const start = -edgeWidth() * 2;
  g.moveTo(-b, start);
  g.lineTo(b, start);
  g.lineTo(b, L);
  g.lineTo(0, L - b * 0.7);
  g.lineTo(-b, L);
  g.closePath();
  let c = g.createLinearGradient(-b, 0, b, 0);
  for (let [p, v] of [
    [0, "#173240"],
    [0.09, "#487383"],
    [0.18, "#26485e"],
    [0.7, "#376377"],
    [0.95, "#1a4054"],
    [1, "#557b89"],
  ])
    c.addColorStop(p, v);
  g.fillStyle = c;
  g.shadowColor = "#182e3950";
  g.shadowBlur = state.pixelRatio * 3;
  g.shadowOffsetX = 2 * state.pixelRatio;
  g.fill();
  g.shadowColor = "transparent";
  g.clip();
  let sheen = g.createLinearGradient(0, 0, 0, L);
  for (let [p, v] of [
    [0, "#07151ede"],
    [0.05, "#07151e22"],
    [0.24, "#ffffff25"],
    [0.48, "#07151e29"],
    [0.65, "#ffffff14"],
    [1, "#07151e28"],
  ])
    sheen.addColorStop(p, v);
  g.fillStyle = sheen;
  g.fillRect(-b, start, b * 2, L - start);
  g.strokeStyle = "#fff3d780";
  g.lineWidth = 0.65;
  for (let k of [-1, 1]) {
    g.beginPath();
    g.moveTo(k * (b - 2), start);
    g.lineTo(k * (b - 2), L);
    g.stroke();
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = Math.round(w * 0.67) + "px pen,serif";
  g.fillStyle = "#fff7de";
  g.fillText("长", 0, L - w * 1.75);
  g.fillText("江", 0, L - w * 0.95);
  g.restore();
}
let grainCanvas;
function grain() {
  if (!grainCanvas) {
    grainCanvas = document.createElement("canvas");
    grainCanvas.width = grainCanvas.height = 180;
    const g = grainCanvas.getContext("2d");
    let seed = 4;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 6800; i++) {
      g.fillStyle = "rgba(75,55,26," + rand() * 0.085 + ")";
      g.fillRect(rand() * 180, rand() * 180, rand() * 2, 0.72);
    }
  }
  return state.ctx.createPattern(grainCanvas, "repeat");
}
export { edgeWidth, showCompass, grain, well, bookEdges, riverTag, compass };
