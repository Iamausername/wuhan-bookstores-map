// 中心点使用投影坐标，缩放比例表示每个投影单位对应的 CSS 像素。
import {
  state,
  data,
  base,
  sketch,
  view,
  canvas,
  palettes,
  bookLayers,
  streetLayers,
} from "./state.js";
import {
  twist,
  project,
  clip,
  untwist,
  radiansPerDegree,
} from "./projection.js";
import { edgeWidth, showCompass } from "./book.js";
import { redraw } from "./renderer.js";
function projectForMode(p) {
  return state.mode === 2 ? twist(project(p)) : project(p);
}
function screen([x, y]) {
  let [u, v] = [x - state.center[0], y - state.center[1]];
  return [state.width / 2 + state.scale * u, state.mid + state.scale * v];
}
function delta(x, y) {
  return [x / state.scale, y / state.scale];
}
function world(x, y) {
  return delta(x - state.width / 2, y - state.mid).map(
    (v, i) => v + state.center[i],
  );
}
// 初次打开时按全图范围缩放。切换样式时尽量保留当前位置。
function reset(all = true) {
  let pts = data.filter((d) => d.xy).map((d) => d.xy),
    rect = [0, 1].map((i) => [
      Math.min(...pts.map((p) => p[i])),
      Math.max(...pts.map((p) => p[i])),
    ]);
  let [x, y] = rect.map(([l, r]) => (l + r) / 2);
  if (state.mode === 2) {
    x = -1357;
    y = -8150;
    state.fitScale = Math.min(
      (state.width - 40 - edgeWidth() * 2) / 64100,
      Math.max(55, state.height - 118) / 39800,
    );
  } else {
    state.fitScale = Math.min(
      (state.width - 75) / (rect[0][1] - rect[0][0]),
      Math.max(70, state.height - 124) / (rect[1][1] - rect[1][0]),
    );
    if (state.width < 650) x -= 10 / state.fitScale;
  }
  if (state.mode === 4 && state.output) {
    let x0 = project([base.bounds[0], base.bounds[3]])[0],
      x1 = project([base.bounds[2], base.bounds[1]])[0];
    x = (x0 + x1) / 2;
    state.fitScale = state.width / (x1 - x0 - 130);
  }
  if (all) {
    state.center = [x, y];
    state.scale = state.fitScale;
    state.selected = -1;
  } else state.scale = clip(state.scale, state.fitScale, 0.82);
  clampMap();
  if (!state.output) redraw();
}
function clampMap() {
  if (state.mode !== 2) {
    const [lo, hi] = [
      project([base.bounds[0], base.bounds[3]]),
      project([base.bounds[2], base.bounds[1]]),
    ];
    if (!state.output)
      state.center = state.center.map((v, i) => {
        let half = (i ? state.height : state.width) / 2 / state.scale;
        return half * 2 > hi[i] - lo[i]
          ? (lo[i] + hi[i]) / 2
          : clip(v, lo[i] + half, hi[i] - half);
      });
    return;
  }
  let [l, t, r, b] = sketch.bounds;
  state.fitScale = Math.max(
    state.fitScale,
    state.width / (r - l - 40),
    state.height / (b - t - 40),
  );
  state.scale = Math.max(state.scale, state.fitScale);
  state.center = [
    clip(
      state.center[0],
      l + state.width / 2 / state.scale,
      r - state.width / 2 / state.scale,
    ),
    clip(
      state.center[1],
      t + state.mid / state.scale,
      b - (state.height - state.mid) / state.scale,
    ),
  ];
}
function resize() {
  if (view.clientWidth < 80 || view.clientHeight < 40) return;
  let was = !state.ready || state.scale <= state.fitScale * 1.02;
  state.width = view.clientWidth;
  state.height = view.clientHeight;
  state.pixelRatio = Math.min(devicePixelRatio, 2.5);
  state.mid = state.height / 2;
  canvas.width = state.width * state.pixelRatio;
  canvas.height = state.height * state.pixelRatio;
  reset(was);
  state.ready = true;
}
function style(k) {
  if (state.mode === k) return;
  let all = !state.ready || state.scale <= state.fitScale * 1.02;
  state.center = k === 2 ? twist(state.center) : untwist(state.center);
  state.mode = k;
  state.palette = palettes[state.mode];
  state.angle = k === 2 ? -34 * radiansPerDegree : 0;
  state.tiles = k === 2 ? bookLayers : streetLayers;
  for (let d of data) d.xy = d.p && projectForMode(d.p);
  showCompass();
  document.body.dataset.k = k;
  ["paper", "ink", "primary", "water", "accent"].forEach((n, i) =>
    document.body.style.setProperty("--" + n, state.palette[i + 1]),
  );
  document.body.style.setProperty(
    "--face",
    k === 2 ? "pen,serif" : "system-ui",
  );
  document.querySelectorAll("nav button").forEach((b, i) => {
    b.classList.toggle("active", i === k / 2 - 1);
    b.setAttribute("aria-pressed", i === k / 2 - 1);
  });
  if (state.ready) {
    let pick = state.selected;
    resize();
    reset(all);
    state.selected = pick;
    redraw();
  }
}
for (let k of [2, 4]) {
  let b = document.createElement("button");
  b.textContent = palettes[k][0];
  b.onclick = () => style(k);
  document.querySelector("nav").append(b);
}
// One fix per tap. Coordinates never leave this closure.
export { projectForMode, clampMap, screen, world, delta, reset, style, resize };
