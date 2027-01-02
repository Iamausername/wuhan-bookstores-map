// 先画底图，再布局标记和文字。连续的拖动事件每帧只绘制一次。
import { clampMap, world, screen, projectForMode } from "./viewport.js";
import { loaded, loadingRoads, roads } from "./layers.js";
import {
  state,
  $,
  pathFor,
  streetLayers,
  rings,
  base,
  data,
  byId,
  isClosed,
  favs,
} from "./state.js";
import {
  clip,
  untwist,
  project,
  escapeHtml,
  radiansPerDegree,
  twist,
  mercatorY,
} from "./projection.js";
import { grain, well, bookEdges, edgeWidth, riverTag } from "./book.js";
import { positionLayer } from "./location.js";
import { numberPins } from "./export.js";
let frameRequest = 0;
function redraw() {
  if (!frameRequest) frameRequest = requestAnimationFrame(draw);
}
function draw() {
  frameRequest = 0;
  clampMap();
  if (
    !loaded &&
    (state.mode === 4 || state.scale > 0.029) &&
    !loadingRoads &&
    $("roadsStatus").hidden
  )
    roads();
  let [name, paper, ink, primary, water, red, park, road, land] = state.palette,
    book = state.mode === 2,
    hand = state.mode === 2,
    std = state.mode === 4,
    z = state.scale / state.fitScale;
  let corners = [
      [0, 0],
      [state.width, 0],
      [0, state.height],
      [state.width, state.height],
    ].map((p) => world(...p)),
    xs = corners.map((p) => p[0]),
    ys = corners.map((p) => p[1]),
    l = Math.min(...xs),
    r = Math.max(...xs),
    t = Math.min(...ys),
    b = Math.max(...ys);
  function visible(f, min) {
    return (
      f.l < r &&
      f.r > l &&
      f.t < b &&
      f.b > t &&
      (f.r - f.l + f.b - f.t) * state.scale > min
    );
  }
  function local() {
    state.ctx.setTransform(state.pixelRatio, 0, 0, state.pixelRatio, 0, 0);
  }
  local();
  state.ctx.fillStyle = std ? land : paper;
  state.ctx.fillRect(0, 0, state.width, state.height);
  function map() {
    local();
    state.ctx.translate(state.width / 2, state.mid);
    state.ctx.scale(state.scale, state.scale);
    state.ctx.translate(-state.center[0], -state.center[1]);
  }
  map();
  state.ctx.lineCap = state.ctx.lineJoin = "round";
  function fill(k, c, min, outline) {
    state.ctx.fillStyle = c;
    state.ctx.lineWidth = 0.8 / state.scale;
    state.ctx.strokeStyle = outline || c;
    for (let f of state.tiles[k])
      if (visible(f, min)) {
        let p = pathFor(f, true);
        state.ctx.fill(p, "evenodd");
        if (outline) state.ctx.stroke(p);
      }
  }
  let cache = {};
  function line(k, c, w, dash = []) {
    let paths = cache[k];
    if (!paths) {
      paths = cache[k] = [];
      for (let f of state.tiles[k])
        if (visible(f, 0.35)) paths.push(pathFor(f, false));
    }
    state.ctx.strokeStyle = c;
    state.ctx.lineWidth = w / state.scale;
    state.ctx.setLineDash(dash.map((v) => v / state.scale));
    for (let path of paths) state.ctx.stroke(path);
    state.ctx.setLineDash([]);
  }
  if (std) {
    fill("zone", land, 12);
    fill("park", "#a4d89f", 5);
    fill("water", water, 1);
    if (state.scale > 0.018) line("stream", water, 1.3);
    if (state.scale > 0.066) fill("bld", "#e1deda", 2);
    const m = clip(state.scale * 18, 0.1, 4),
      w = [2.1, 1.6, 1.15, 0.85, 0.6, 0.45].map((v) => v * (0.56 + m) * 1.24),
      top = state.scale > 0.072 ? 5 : state.scale > 0.026 ? 4 : 3;
    for (let i = top; i >= 0; i--)
      line(i, i < 2 ? "#e2be80" : road, w[i] + 0.9);
    for (let i = top; i >= 0; i--)
      line(i, i < 2 ? "#ffe2a3" : "white", w[i] * 0.91);
    line("rail", "#919092", 1);
    line("rail", paper, 0.6, [4, 3]);
    line("bridge", "#d0b471", w[1] + 0.75);
    line("bridge", "#ffe4a3", w[1]);
    local();
  } else {
    fill("park", "#b8d8a5", 5, "#75a67694");
    state.ctx.save();
    state.ctx.strokeStyle = "#53885666";
    state.ctx.lineWidth = 0.65 / state.scale;
    for (let f of state.tiles.park)
      if (visible(f, 38)) {
        let path = pathFor(f, true);
        state.ctx.save();
        state.ctx.clip(path, "evenodd");
        local();
        let [u, v] = screen([f.l, f.t]),
          [w, h] = screen([f.r, f.b]);
        u = Math.max(0, u);
        v = Math.max(0, v);
        w = Math.min(state.width, w);
        h = Math.min(state.height, h);
        state.ctx.strokeStyle = "#58885170";
        state.ctx.lineWidth = 0.65;
        state.ctx.beginPath();
        for (let i = v - (w - u) * 0.3; i < h; i += 4.8) {
          state.ctx.moveTo(u, i);
          state.ctx.lineTo(w, i + (w - u) * 0.3);
        }
        state.ctx.stroke();
        state.ctx.restore();
      }
    state.ctx.restore();
    let pen = "#234c70",
      m = clip(state.scale * 10, 0.1, 1.8);
    for (let i = state.scale > 0.012 ? 3 : 2; i >= 0; i--)
      line(i, pen + (i > 1 ? "25" : "42"), (0.85 + m) * (1 - i * 0.17));
    state.ctx.save();
    state.ctx.translate(1.45 / state.scale, -0.7 / state.scale);
    line("0", pen + "51", 0.55, [7, 1]);
    line("1", pen + "37", 0.4);
    state.ctx.restore();
    if (state.scale > 0.029) {
      state.ctx.save();
      state.ctx.rotate(state.angle);
      let o = state.tiles;
      state.tiles = streetLayers;
      let corners2 = corners.map(untwist),
        xx = corners2.map((p) => p[0]),
        yy = corners2.map((p) => p[1]),
        orig = [l, r, t, b];
      l = Math.min(...xx);
      r = Math.max(...xx);
      t = Math.min(...yy);
      b = Math.max(...yy);
      if (state.scale > 0.07) fill("bld", "#e6e5dd", 3);
      line("4", pen + "33", 1);
      if (state.scale > 0.07) line("5", pen + "25", 0.8);
      state.tiles = o;
      [l, r, t, b] = orig;
      state.ctx.restore();
    }
    fill("water", paper, 2, pen + "c5");
    state.ctx.save();
    for (let f of state.tiles.water)
      if (visible(f, 6)) {
        let path = pathFor(f, true);
        state.ctx.save();
        state.ctx.clip(path, "evenodd");
        let x1 = f.l,
          y1 = f.t,
          x2 = f.r,
          y2 = f.b;
        state.ctx.fillStyle = "#bad9e6";
        state.ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
        state.ctx.strokeStyle = "#789bb550";
        state.ctx.lineWidth = 4 / state.scale;
        state.ctx.stroke(path);
        if ((x2 - x1 + y2 - y1) * state.scale > 24) {
          local();
          let [u, v] = screen([x1, y1]),
            [w, h] = screen([x2, y2]);
          u = Math.max(u, 0);
          w = Math.min(w, state.width);
          v = Math.max(0, v);
          h = Math.min(state.height, h);
          state.ctx.strokeStyle = "#537da18a";
          state.ctx.lineWidth = 0.65;
          state.ctx.beginPath();
          for (let j = v - 5; j < h + (w - u) * 0.55 + 4; j += 3.8) {
            state.ctx.moveTo(u, j);
            state.ctx.lineTo(w, j - (w - u) * 0.55 + Math.sin(j * 5) * 1.1);
          }
          state.ctx.stroke();
        }
        state.ctx.restore();
      }
    state.ctx.restore();
    line("stream", "#5f8ca9a8", 0.85);
    line("bridge", "#627a90aa", 1.35 + m);
    line("bridge", paper, 0.68 + m);
    local();
    state.ctx.strokeStyle = "#254a70a0";
    state.ctx.lineWidth = 0.67;
    state.ctx.beginPath();
    for (let f of state.tiles.water)
      if (visible(f, 38))
        for (const arr of rings(f.g)) {
          let x = 0,
            y = 0;
          for (let j = 0; j < arr.length; j += 2) {
            x += arr[j];
            y += arr[j + 1];
            let [a, b] = screen([x, y]);
            if (j === 0) state.ctx.moveTo(a, b);
            else
              state.ctx.lineTo(
                a + Math.sin(j * 0.58) * 1.2 + 1.1,
                b + Math.sin(j * 0.47) + 0.9,
              );
          }
        }
    state.ctx.stroke();
    state.ctx.fillStyle = grain();
    state.ctx.fillRect(0, 0, state.width, state.height);
    if (z < 1.7) well(screen([-1357, 0])[0]);
    bookEdges();
  }
  let occupied = [
    [state.width - 56, 0, state.width, 65],
    [0, state.height - 73, 185, state.height],
    [0, state.height - 18, state.width, state.height],
  ];
  positionLayer.drawFix(occupied);
  if (state.output)
    occupied = [
      [0, 0, state.width, 9],
      [0, state.height - 10, state.width, state.height],
    ];
  if (book) {
    let e = edgeWidth();
    occupied.push(
      [0, 0, e, state.height],
      [state.width - e, 0, state.width, state.height],
      [0, state.height - e * 1.25, state.width, state.height],
    );
  }
  const [xmin, ymin] = screen(project([base.bounds[0], base.bounds[3]])),
    [xmax, ymax] = screen(project([base.bounds[2], base.bounds[1]]));
  function reserve(x, y, w, h) {
    let L = x - w / 2,
      T = y - h / 2,
      R = x + w / 2,
      B = y + h / 2;
    if (
      L < 3 ||
      T < 3 ||
      R > state.width - 3 ||
      B > state.height - 3 ||
      occupied.some(([a, b, c, d]) => R > a && B > b && L < c && T < d)
    )
      return false;
    occupied.push([L, T, R, B]);
    return true;
  }
  const groups = [];
  for (let d of state.selected < 0
    ? data
    : [byId[state.selected], ...data.filter((o) => o.i !== state.selected)])
    if (d.xy && (state.output || state.matches.has(d.i))) {
      let [x, y] = screen(d.xy);
      if (x < -8 || y < -8 || x > state.width + 8 || y > state.height + 8)
        continue;
      let g =
        !state.output &&
        groups.find((a) => Math.hypot(x - a.x, y - a.y) < (z < 1.6 ? 33 : 30));
      if (g) {
        g.ds.push(d);
      } else
        groups.push({
          x,
          y,
          ds: [d],
        });
    }
  for (let g of groups) {
    g.d =
      g.ds.find((d) => d.i === state.selected) ||
      g.ds.find((d) => d.r) ||
      g.ds[0];
    g.active = g.ds.some((d) => d.i === state.selected);
    occupied.push([g.x - 16, g.y - 16, g.x + 16, g.y + 16]);
  }
  if (book && z < 1.7) {
    let x = screen([-1357, 0])[0],
      w = state.output ? 36 : state.width < 520 ? 23 : 32,
      h = w * 2.55;
    if (x > edgeWidth() + w && x < state.width - edgeWidth() - w) {
      if (!state.output && matchMedia("(max-width:779px)").matches) {
        let u = x + 24,
          top = edgeWidth() * 0.69;
        for (let len of [78, 68, 58])
          if (reserve(u, top + len / 2, 24, len)) {
            riverTag(u, top + len - 23, 22, 23 / 0.45, true);
            break;
          }
      } else
        for (let f of [0.205, 0.17, 0.24, 0.145, 0.28, 0.32, 0.38]) {
          let y = state.height * f;
          let found = false;
          for (let side of [1, -1]) {
            let u = x + side * (w * 0.76 + 4);
            if (y > h * 0.62 && reserve(u, y, w + 8, h + 12)) {
              riverTag(u, y, w, h);
              found = true;
              break;
            }
          }
          if (found) break;
        }
    }
  }
  if (state.output) {
    if (groups.length !== data.filter((o) => o.xy).length)
      throw Error("Missing position");
    numberPins(groups, reserve);
    groups.length = 0;
  }
  let html = "",
    labels = 0;
  groups.sort(
    (a, b) =>
      b.active - a.active ||
      Number(b.ds.length === 1) - Number(a.ds.length === 1) ||
      b.d.r - a.d.r ||
      b.ds.length - a.ds.length,
  );
  for (let { x, y, ds, d, active } of groups) {
    let many = ds.length > 1,
      title = many ? ds.length + " 处 · " + ds.map((v) => v.n).join("、") : d.n;
    let s = many ? "<b>" + ds.length + "</b>" : symbol(d, red, paper, active);
    if (
      active ||
      (!many && state.matches.size <= 5) ||
      (!many && (z > 1.3 || labels < (book ? 1 : state.width > 700 ? 7 : 3)))
    ) {
      let tw = d.n.length * 13 + 10;
      for (let [dx, dy] of [
        [tw / 2 + 19, 0],
        [-tw / 2 - 19, 0],
        [0, -30],
        [0, 30],
      ])
        if (reserve(x + dx, y + dy, tw + 2, 22)) {
          s +=
            '<span style="left:' +
            (18 + dx) +
            "px;top:" +
            (8 + dy) +
            'px;transform:translateX(-50%)">' +
            escapeHtml(d.n) +
            "</span>";
          labels++;
          break;
        }
    }
    html +=
      '<button class="pin ' +
      (many ? "cluster " : "") +
      (active ? "focus" : "") +
      '" style="left:' +
      x +
      "px;top:" +
      y +
      'px" aria-label="' +
      escapeHtml(title) +
      '" data-ids="' +
      ds.map((o) => o.i).join(",") +
      '">' +
      s +
      "</button>";
  }
  if (!state.output) {
    $("pins").innerHTML = html;
  }
  state.ctx.textAlign = "center";
  state.ctx.textBaseline = "middle";
  function label(
    n,
    p,
    size,
    color,
    angle = 0,
    face = "system-ui",
    halo = paper,
  ) {
    let [x, y] = screen(p),
      a = angle * radiansPerDegree,
      w = n.replaceAll(" ", "").length * size + size * 0.42;
    let bw = Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * size + 6,
      bh = Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * size + 6;
    if (
      std &&
      (x - bw / 2 < xmin + 4 ||
        x + bw / 2 > xmax - 4 ||
        y - bh / 2 < ymin + 4 ||
        y + bh / 2 > ymax - 4)
    )
      return false;
    if (!reserve(x, y, bw, bh)) return false;
    state.ctx.save();
    state.ctx.translate(x, y);
    state.ctx.rotate(a);
    state.ctx.font = size + "px " + face;
    state.ctx.lineWidth = 3;
    state.ctx.strokeStyle = halo;
    state.ctx.strokeText(n, 0, 0);
    state.ctx.fillStyle = color;
    state.ctx.fillText(n, 0, 0);
    state.ctx.restore();
    return true;
  }
  if (state.scale < 0.06)
    for (let [n, x, y] of [
      ["汉 口", 114.261, 30.592],
      ["汉 江", 114.268, 30.565],
      ["汉 阳", 114.254, 30.546],
      ["武 昌", 114.312, 30.518],
      ["青 山", 114.39, 30.606],
      ["洪 山", 114.378, 30.513],
    ]) {
      for (let o of n === "汉 江" ? [0] : [0, -0.009, 0.009, -0.016, 0.016])
        if (
          label(
            n,
            projectForMode([x, y + o]),
            n === "汉 江"
              ? 12
              : hand
                ? state.width < 500
                  ? 17
                  : 24
                : state.width < 500
                  ? 15
                  : 20,
            ink + "ab",
            0,
            hand ? "pen" : std ? "system-ui" : "book",
          )
        )
          break;
    }
  for (let [n, x, y, a] of [
    ["长 江", 114.31, 30.59217, -53],
    ["东 湖", 114.3889, 30.5582, 0],
    ["沙湖", 114.3298, 30.5684, 0],
    ["南 湖", 114.3492, 30.5029, 0],
    ["长 江", 114.269, 30.52879, -44],
  ]) {
    if (book && z < 1.7 && n === "长 江") continue;
    label(
      n,
      projectForMode([x, y]),
      hand ? 15 : 13,
      primary,
      a + state.angle / radiansPerDegree,
      hand ? "pen" : "book",
      paper + "e6",
    );
  }
  if (state.scale > 0.016 || std)
    for (let [n, x, y, area, k] of base.labels) {
      let p = book ? twist([x, y]) : [x, y];
      if (
        p[0] >= l &&
        p[0] <= r &&
        p[1] >= t &&
        p[1] <= b &&
        area * state.scale * state.scale > 1.3
      )
        label(n, p, 11, k === 1 ? "#356346" : primary);
    }
  if (state.scale > 0.023 || std) {
    let used = new Set(),
      special = ["金山大道", "高新大道", "花山一路"],
      omit = new Set(["襄河南路", "花城大道", "森林大道"]);
    let anchor = [-26605, 37553, 39798];
    function streetLabel([n, x, y, k, length, a], priority = false) {
      if (omit.has(n) || (used.has(n) && priority)) return false;
      let p = book ? twist([x, y]) : [x, y];
      if (
        p[0] <= l ||
        p[0] >= r ||
        p[1] <= t ||
        p[1] >= b ||
        (!priority && length * state.scale <= n.length * 13)
      )
        return false;
      return label(
        n,
        p,
        11,
        "#595954",
        ((a + state.angle / radiansPerDegree + 270) % 180) - 90,
        "system-ui",
        paper + "df",
      );
    }
    if (state.scale <= 0.05)
      for (let [i, n] of special.entries()) {
        let candidates = base.detail
          .filter((o) => o[0] === n)
          .sort(
            (a, b) => Math.abs(a[1] - anchor[i]) - Math.abs(b[1] - anchor[i]),
          );
        for (let o of candidates)
          if (streetLabel(o, true)) {
            used.add(n);
            break;
          }
      }
    for (let row of state.scale > 0.05 ? base.detail : base.roads)
      if (state.scale > 0.05 || !special.includes(row[0])) streetLabel(row);
  }
  if (state.output) return;
  const cy = state.mode === 2 ? untwist(state.center)[1] : state.center[1],
    units = 2 * Math.cosh(mercatorY(30.57) - cy / 12756274);
  const meters =
    [5000, 2000, 1000, 500, 200, 100, 50, 20, 10].find(
      (v) => v * state.scale * units < 98,
    ) || 10;
  $("scale").textContent =
    meters >= 1000 ? meters / 1000 + " km" : meters + " m";
  $("scale").style.width = meters * state.scale * units + "px";
}
function symbol(d, c, p, on) {
  if (isClosed(d)) c = "#797f84";
  let fill = favs.has(d.i) ? c : "none";
  let pts = [],
    n = d.r;
  for (let j = 0; j < 2 * n; j++) {
    let a = (j * Math.PI) / n,
      r = j % 2 ? 5.3 : 11;
    pts.push([14 + r * Math.sin(a), 14 - r * Math.cos(a)]);
  }
  return (
    '<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="13" stroke="' +
    p +
    '" fill="' +
    p +
    '"/>' +
    (n
      ? '<polygon points="' +
        pts.join(" ") +
        '" stroke="' +
        c +
        '" stroke-width="2" fill="' +
        fill +
        '"/>'
      : '<circle cx="14" cy="14" r="6" fill="' +
        fill +
        '" stroke="' +
        c +
        '" stroke-width="3"/>') +
    "</svg>"
  );
}
export { redraw, draw };
