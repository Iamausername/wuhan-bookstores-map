// 数据加载与共享状态。mode 为 2 时展开手绘书页，为 4 时显示街道。
import { project } from "./projection.js";
const $ = (id) => document.getElementById(id);
async function read(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(path + " HTTP " + response.status);
  return response.json();
}
const [{ data, albums, edition }, bundle, picks] = await Promise.all([
  read("data/bookstores.json"),
  read("data/spine.json"),
  read("data/quotes.json"),
]);
const { base, sketch } = bundle,
  seen = {},
  box = $("viewer");
const view = document.querySelector("main"),
  canvas = document.querySelector("canvas");
// 将差分坐标累加成包围盒，用于剔除视口外的要素。
const rings = (g) => (typeof g[0] === "number" ? [g] : g);
// 将差分坐标累加成包围盒，用于剔除视口外的要素。
const indexGeometry = (base) => {
  const tiles = {};
  for (const [k, items] of Object.entries(base.layers)) {
    tiles[k] = items.map((g) => {
      let l = Infinity,
        r = -Infinity,
        t = Infinity,
        b = -Infinity;
      for (const ring of rings(g)) {
        let x = 0,
          y = 0;
        for (let i = 0; i < ring.length; i += 2) {
          x += ring[i];
          y += ring[i + 1];
          l = Math.min(l, x);
          r = Math.max(r, x);
          t = Math.min(t, y);
          b = Math.max(b, y);
        }
      }
      return {
        g,
        l,
        r,
        t,
        b,
        path: null,
      };
    });
  }
  return tiles;
};
// Path2D 首次使用时才生成，之后缩放可复用。
function pathFor(f, close) {
  if (f.path) return f.path;
  const path = new Path2D();
  for (const arr of rings(f.g)) {
    let x = arr[0],
      y = arr[1];
    path.moveTo(x, y);
    for (let i = 2; i < arr.length; i += 2) {
      x += arr[i];
      y += arr[i + 1];
      path.lineTo(x, y);
    }
    if (close) path.closePath();
  }
  f.path = path;
  return path;
}
const streetLayers = indexGeometry(base),
  bookLayers = indexGeometry(sketch);
const icon = (d) => '<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>',
  right = icon("M9 5l7 7-7 7"),
  left = icon("M15 5l-7 7 7 7");
$("prev").innerHTML = $("back").innerHTML = left;
$("next").innerHTML = right;
$("close").innerHTML = icon("M5 5l14 14M5 19L19 5");
$("toc").innerHTML =
  icon("M3 5h3M10 5h11M3 12h3M10 12h11M3 19h3M10 19h11") + "目录";
$("plus").innerHTML = icon("M5 12h14M12 5v14");
$("minus").innerHTML = icon("M5 12h14");
$("home").innerHTML = icon("M3 9V3h6M15 3h6v6M3 15v6h6M21 15v6h-6");
const palettes = {
  2: "长江书脊 #fffdf4 #25374a #214b74 #bdd6df #bf3925 #e2e8d5 #afbdc8 #f9f6eb".split(
    " ",
  ),
  4: "电子地图 #ffffff #1a2c43 #175cb6 #98d5fa #c93527 #c2e5bd #dfdada #f4f3ef".split(
    " ",
  ),
};
const papers = {},
  quotes = [];
for (let d of data) {
  d.brief = d.v.map((v) => v[1]);
  d.v.forEach(([day, text], j) => {
    const group = (papers[day] ??= [day + " · 到访手记", []]);
    group[1].push([d.i, j]);
    if (!d.closed) quotes.push([d.i, j, text]);
  });
}
const favKey = "wuhan-bookstore-favs",
  favs = new Set();
const isClosed = (d) => d.closed;
try {
  for (let i of JSON.parse(localStorage.getItem(favKey) || "[]"))
    if (data.some((d) => d.i === i)) favs.add(i);
} catch {}
// 行政区以地址为主，少数不含区名的记录单独映射。
const byId = Object.fromEntries(data.map((d) => [d.i, d]));
// 行政区以地址为主，少数不含区名的记录单独映射。
for (let d of data) {
  d.xy = d.p && project(d.p);
  d.area =
    {
      46: "江岸区",
      53: "江汉区",
      56: "洪山区",
    }[d.i] ||
    (d.a.match(/(汉阳|江汉|江岸|硚口|洪山|武昌|青山|东西湖|蔡甸|江夏)区/) || [
      "其他",
    ])[0];
}
const state = {
  width: 0,
  height: 0,
  pixelRatio: 1,
  scale: 1,
  center: [0, 0],
  mode: 0,
  palette: null,
  mid: 0,
  fitScale: 0,
  ready: false,
  selected: -1,
  output: false,
  ctx: canvas.getContext("2d", {
    alpha: false,
    willReadFrequently: true,
  }),
  tiles: null,
  matches: new Set(data.map((d) => d.i)),
};
export {
  albums,
  $,
  seen,
  box,
  read,
  streetLayers,
  indexGeometry,
  base,
  favKey,
  favs,
  data,
  byId,
  state,
  sketch,
  view,
  canvas,
  palettes,
  bookLayers,
  pathFor,
  rings,
  isClosed,
  quotes,
  picks,
  edition,
  right,
  papers,
  icon,
};
