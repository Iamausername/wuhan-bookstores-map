// 将当前样式重绘到独立画布，附全量编号索引，最后恢复屏幕视图。
import { data, state, isClosed, $, icon } from "./state.js";
import { tau } from "./projection.js";
import { reset } from "./viewport.js";
import { draw, redraw } from "./renderer.js";
import { compass } from "./book.js";
import { panel } from "./catalog.js";
import { roads } from "./layers.js";
const printNum = new Map(data.map((d, i) => [d.i, i + 1]));
const pad = (n) => ("0" + n).slice(-2);
function numberPins(groups, reserve) {
  const points = [];
  for (let g of groups) {
    let x = g.x,
      y = g.y;
    seek: for (let r = 0; r < 800; r += 5)
      for (let a = 0; a < 6.28; a += 0.35) {
        let u = g.x + r * Math.cos(a),
          v = g.y + r * Math.sin(a);
        if (reserve(u, v, 26, 26)) {
          x = u;
          y = v;
          break seek;
        }
      }
    if (points.some(([a, b]) => Math.hypot(a - x, b - y) < 25.3))
      throw Error("overlap");
    points.push([x, y, g]);
    state.ctx.strokeStyle = state.palette[1];
    state.ctx.lineWidth = 3;
    state.ctx.beginPath();
    state.ctx.moveTo(g.x, g.y);
    state.ctx.lineTo(x, y);
    state.ctx.stroke();
    state.ctx.strokeStyle = state.palette[2];
    state.ctx.lineWidth = 1;
    state.ctx.stroke();
    state.ctx.fillStyle = isClosed(g.d) ? "#787d80" : state.palette[5];
    state.ctx.beginPath();
    state.ctx.arc(g.x, g.y, 2.7, 0, tau);
    state.ctx.fill();
  }
  for (let [x, y, g] of points) {
    state.ctx.fillStyle = isClosed(g.d) ? "#787d80" : state.palette[5];
    state.ctx.strokeStyle = state.palette[1];
    state.ctx.lineWidth = 1.7;
    state.ctx.beginPath();
    state.ctx.arc(x, y, 11.8, 0, tau);
    state.ctx.fill();
    state.ctx.stroke();
    state.ctx.font = "bold 12px Arial";
    state.ctx.fillStyle = "white";
    state.ctx.textAlign = "center";
    state.ctx.textBaseline = "middle";
    state.ctx.fillText(pad(printNum.get(g.d.i)), x, y + 0.5);
  }
}
// 导出会临时替换画布与变换参数。即使生成失败，finally 也要还原。
function poster() {
  let old = [
    state.ctx,
    state.width,
    state.height,
    state.pixelRatio,
    state.scale,
    state.center,
    state.mid,
    state.fitScale,
    state.selected,
  ];
  const page = document.createElement("canvas");
  page.width = 3000;
  page.height = 4000;
  try {
    state.output = true;
    state.width = 1200;
    state.height = 940;
    state.pixelRatio = 2.5;
    state.mid = 470;
    reset(true);
    const plane = document.createElement("canvas");
    plane.width = state.width * state.pixelRatio;
    plane.height = state.height * state.pixelRatio;
    state.ctx = plane.getContext("2d", {
      alpha: false,
    });
    draw();
    let g = page.getContext("2d");
    g.scale(state.pixelRatio, state.pixelRatio);
    let [, paper, ink, primary, water, red] = state.palette;
    g.fillStyle = paper;
    g.fillRect(0, 0, 1200, 1600);
    g.drawImage(plane, 0, 82, 1200, state.height);
    plane.width = plane.height = 1;
    function text(t, x, y, size, color = ink, f = "system-ui", w = 1200) {
      g.fillStyle = color;
      g.font = size + "px " + f;
      g.fillText(t, x, y, w);
    }
    text(
      "武汉书店地图",
      34,
      58,
      43,
      primary,
      state.mode === 2 ? "pen" : "system-ui",
    );
    text(state.palette[0], 330, 55, 19, red);
    text("2024 — 2026   /   65 条书店记录", 820, 50, 16, ink);
    compass(g, 1140, 45, 31, state.angle);
    g.strokeStyle = ink;
    g.lineWidth = 0.8;
    for (let y of [81, 1023, 1070, 1560]) {
      g.beginPath();
      g.moveTo(30, y);
      g.lineTo(1170, y);
      g.stroke();
    }
    text(
      "书店索引",
      32,
      1055,
      22,
      primary,
      state.mode === 2 ? "pen" : "system-ui",
    );
    text(
      "同名地点 52　楼宇参照 8　街区参照 4　待定位 1（仅列索引）",
      225,
      1053,
      15,
    );
    text("星级为个人评价　灰号为停业或待定位", 865, 1053, 15);
    data.forEach((d, i) => {
      let x = 32 + 385 * Math.floor(i / 22),
        y = 1092 + 21.65 * (i % 22);
      text(
        pad(printNum.get(d.i)),
        x,
        y,
        14,
        d.xy && !isClosed(d) ? red : "#707375",
        "monospace",
      );
      text(d.n, x + 30, y, 14, ink, "system-ui", 227);
      text(d.r ? "☆ " + d.r : "—", x + 266, y, 13, primary);
      text(
        {
          P: "地点",
          B: "楼宇",
          R: "街区",
          U: "待定位",
        }[d.t],
        x + 310,
        y,
        12,
        "#515964",
      );
    });
    text(
      "底图 © OpenStreetMap contributors · ODbL 1.0  /  Geofabrik 湖北 2026-12-28",
      32,
      1585,
      12,
    );
    text("含旧址及已闭店记录，位置与营业情况请在出发前核对。", 815, 1585, 12);
    return page;
  } finally {
    [
      state.ctx,
      state.width,
      state.height,
      state.pixelRatio,
      state.scale,
      state.center,
      state.mid,
      state.fitScale,
      state.selected,
    ] = old;
    state.output = false;
    redraw();
  }
}
$("export").innerHTML = icon("M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5") + "导出";
let savedUrl = "",
  generation = 0;
$("export").onclick = async () => {
  const token = ++generation,
    k = state.mode;
  panel(
    "导出 · " + state.palette[0],
    "<article>正在排版全图和 65 条索引…</article>",
  );
  try {
    if (k === 4 && !(await roads())) throw Error("streets");
    await document.fonts.ready;
    if (k !== state.mode || token !== generation || $("sheet").hidden) return;
    const page = poster();
    const blob = await new Promise((r) => page.toBlob(r, "image/png"));
    page.width = page.height = 1;
    if (!blob) throw Error("PNG");
    if (
      k !== state.mode ||
      token !== generation ||
      $("sheet").hidden ||
      !$("head").textContent.startsWith("导出")
    )
      return;
    if (savedUrl) URL.revokeObjectURL(savedUrl);
    savedUrl = URL.createObjectURL(blob);
    $("scroll").innerHTML =
      '<article><img id="printview" alt="地图全图预览" src="' +
      savedUrl +
      '"><a class="action" id="download" download="武汉书店地图-' +
      state.palette[0] +
      '.png" href="' +
      savedUrl +
      '">保存 PNG · 3000 × 4000</a><small>导出整张地图和索引。若内置浏览器不支持下载，可长按上图保存，或用系统浏览器打开 HTML。</small></article>';
  } catch (e) {
    $("scroll").textContent = "无法生成大图，请检查网络并用系统浏览器重试。";
  }
};
export { numberPins };
