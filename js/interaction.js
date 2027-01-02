// 鼠标、滚轮与触摸。缩放前后保持手指下的地理位置不动。
import { state, view, $ } from "./state.js";
import { world, delta, reset } from "./viewport.js";
import { clip } from "./projection.js";
import { redraw } from "./renderer.js";
import { openPins, forget } from "./catalog.js";
let fingers = new Map(),
  dragged = false,
  origin,
  prevPt;
function zoom(f, x = state.width / 2, y = state.mid) {
  let p = world(x, y);
  state.scale = clip(state.scale * f, state.fitScale, 0.82);
  let q = world(x, y);
  state.center = state.center.map((v, i) => v + p[i] - q[i]);
  redraw();
}
function pan(x, y) {
  let a = delta(x, y);
  state.center = state.center.map((v, i) =>
    state.mode === 2
      ? v - a[i]
      : clip(v - a[i], [-30300, -35100][i], [42000, 36000][i]),
  );
  redraw();
}
function gesture() {
  let [a, b] = fingers.values();
  return b
    ? [
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        Math.hypot(a[0] - b[0], a[1] - b[1]),
      ]
    : [...a, 0];
}
view.onpointerdown = (e) => {
  if (
    e.target.closest(".tools,#roadsStatus,#fixBadge,#queryTag,#returnView,a") ||
    e.button
  )
    return;
  origin = e.target.closest(".pin")?.dataset.ids;
  view.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, [
    e.clientX - view.getBoundingClientRect().left,
    e.clientY - view.getBoundingClientRect().top,
  ]);
  prevPt = gesture();
  dragged = fingers.size > 1;
};
view.onpointermove = (e) => {
  if (!fingers.has(e.pointerId)) return;
  fingers.set(e.pointerId, [
    e.clientX - view.getBoundingClientRect().left,
    e.clientY - view.getBoundingClientRect().top,
  ]);
  let p = gesture(),
    x = p[0] - prevPt[0],
    y = p[1] - prevPt[1];
  if (!dragged && Math.hypot(x, y) < 4) return;
  dragged = true;
  if (prevPt[2] && p[2]) zoom(p[2] / prevPt[2], prevPt[0], prevPt[1]);
  pan(x, y);
  prevPt = p;
};
view.onpointercancel = view.onpointerup = (e) => {
  if (!fingers.delete(e.pointerId)) return;
  if (fingers.size) {
    prevPt = gesture();
    return;
  }
  if (!dragged && e.type === "pointerup") {
    if (origin) openPins(origin);
    else {
      state.selected = -1;
      redraw();
    }
  }
};
$("pins").onclick = (e) => {
  let ids = e.target.closest(".pin")?.dataset.ids;
  if (!e.detail && ids) openPins(ids);
};
view.onwheel = (e) => {
  e.preventDefault();
  zoom(
    Math.exp(clip(-e.deltaY * 0.002, -0.7, 0.7)),
    e.clientX - view.getBoundingClientRect().left,
    e.clientY - view.getBoundingClientRect().top,
  );
};
$("plus").onclick = () => zoom(1.6);
$("minus").onclick = () => zoom(1 / 1.6);
$("home").onclick = () => {
  forget();
  reset();
};
