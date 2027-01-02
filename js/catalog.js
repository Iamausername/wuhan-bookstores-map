// 书店目录、筛选、详情和到访手记共用一个抽屉。
import { escapeHtml, untwist, twist } from "./projection.js";
import {
  edition,
  $,
  right,
  byId,
  state,
  papers,
  favs,
  albums,
  data,
  isClosed,
} from "./state.js";
import { redraw } from "./renderer.js";
import { style } from "./viewport.js";
import { gallery } from "./gallery.js";
import { persistFav, sortShops, showFav } from "./favorites.js";
function about(back = null) {
  panel(
    "关于这张地图",
    '<article><h3>武汉书店地图</h3><p>沿着长江翻开武汉，找一间想逛的书店。</p><p>星级记录个人偏好，空心圆表示未评级。灰色为已知停业，实心表示你收藏过。部分位置参照街区或楼宇，出发前请确认地址和营业情况。</p><p>收藏留在当前浏览器。点击准星时才请求单次定位，地图不会保存或上传你的坐标。</p><p>地图数据 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · ODbL 1.0<br>Geofabrik 湖北 · 2026-12-28</p><small>更新于 ' +
      escapeHtml(edition) +
      "</small></article>",
    back,
  );
}
function hide() {
  $("sheet").hidden = $("shade").hidden = true;
}
function panel(title, html, back = null, filter = false) {
  $("head").textContent = title;
  $("scroll").innerHTML = html;
  $("scroll").scrollTop = 0;
  $("back").hidden = !back;
  $("back").onclick = back;
  $("filter").hidden = !filter;
  $("sheet").hidden = $("shade").hidden = false;
}
$("shade").onclick = $("close").onclick = hide;
document.onkeydown = (e) => {
  if (e.key === "Escape") {
    if (!$("sheet").hidden && !$("back").hidden) $("back").click();
    else hide();
  }
};
function stars(d) {
  return d.r ? d.r + " 星" : "未评级";
}
function entries(ds) {
  return (
    ds
      .map(
        (d) =>
          '<button class="entry" data-i="' +
          d.i +
          '"><div><strong>' +
          escapeHtml(d.n) +
          "</strong><small>" +
          stars(d) +
          " · " +
          escapeHtml(d.a || "地址待补") +
          "</small></div>" +
          right +
          "</button>",
      )
      .join("") || "<article>没有匹配的记录</article>"
  );
}
function openPins(ids) {
  const ds = ids.split(",").map((i) => byId[i]);
  if (ds.length === 1) return detail(ds[0]);
  ds.sort(
    (a, b) => Number(b.i === state.selected) - Number(a.i === state.selected),
  );
  panel("书店 · " + ds.length + " 处", entries(ds));
  wire(() => openPins(ids));
}
function wire(back) {
  document.querySelectorAll(".entry").forEach(
    (b) =>
      (b.onclick = () => {
        let y = $("scroll").scrollTop;
        detail(byId[+b.dataset.i], () => {
          back();
          $("scroll").scrollTop = y;
        });
      }),
  );
}
function notebook(d, j) {
  return Object.values(papers).find(([, rs]) =>
    rs.some(([i, k]) => i === d.i && j === k),
  );
}
let prevView = null;
function forget() {
  prevView = null;
  $("returnView").hidden = true;
}
function jump(d, back) {
  if (!d.xy) return;
  if (!prevView)
    prevView = {
      sort: $("sort").value,
      c: state.mode === 2 ? untwist(state.center) : state.center.slice(),
      s: state.scale,
      k: state.mode,
      omit: $("omit").checked,
      filter: ["query", "area", "star"].map((id) => $(id).value),
      back,
    };
  if (!state.matches.has(d.i)) clearSearch(false);
  state.selected = d.i;
  state.center = d.xy.slice();
  state.scale = Math.max(state.fitScale, d.t === "R" ? 0.108 : 0.22);
  hide();
  $("returnView").hidden = false;
  redraw();
}
$("returnView").onclick = () => {
  let { c, s, k, filter, back, omit, sort } = prevView;
  $("sort").value = sort;
  $("omit").checked = omit;
  forget();
  style(k);
  ["query", "area", "star"].forEach((id, i) => ($(id).value = filter[i]));
  list(false);
  state.center = state.mode === 2 ? twist(c) : c.slice();
  state.scale = Math.max(s, state.fitScale);
  state.selected = -1;
  redraw();
  if (back) back();
};
function clearSearch(open) {
  $("sort").value = "";
  $("omit").checked = open;
  for (let id of ["query", "area", "star"]) $(id).value = "";
  list(open);
}
$("clearAll").onclick = () => clearSearch(true);
$("queryTag").onclick = () => {
  $("query").value = "";
  list(false);
};
function amap(q) {
  return (
    "https://uri.amap.com/search?city=420100&view=list&src=wuhanbooks&keyword=" +
    encodeURIComponent(q)
  );
}
function detail(d, back) {
  state.selected = d.i;
  redraw();
  let closed = d.closed;
  let links =
    "<aside>" +
    (d.xy ? '<button class="action" id="fly">在地图上看</button>' : "") +
    '<a class="go" target="_blank" rel="noopener noreferrer" href="' +
    (d.url || amap(d.n)) +
    '">' +
    (d.url ? (d.i === 50 ? "高德参照" : "高德地图") : "高德搜店") +
    " ↗</a>" +
    (d.a ? '<button class="go" id="copyAddr">复制地址</button>' : "") +
    '<button class="go" id="favorite">' +
    (favs.has(d.i) ? "取消收藏" : "加入收藏") +
    "</button>" +
    "</aside>";
  panel(
    d.n,
    '<article><div id="gallery"></div><b>' +
      stars(d) +
      "</b>" +
      (closed ? "　已停业" : "") +
      "<span class=refHint>" +
      (d.t === "R" ? "　街区参考点" : d.t === "B" ? "　楼宇参考点" : "") +
      "</span>" +
      "<p>" +
      escapeHtml(d.a || "地址待补") +
      "</p>" +
      links +
      (d.branch
        ? '<p>另有 <a class="go" target="_blank" rel="noopener noreferrer" href="' +
          d.branch +
          '">瓜牛循环书店（昙华林店） · 昙华林150号 ↗</a></p>'
        : "") +
      d.brief
        .map(
          (text, j) =>
            "<h3>到访手记　<small>" +
            escapeHtml(d.v[j][0] || "") +
            "</small></h3><blockquote>" +
            escapeHtml(text) +
            '</blockquote><button class="read" data-j="' +
            j +
            '">按日期读 ›</button>',
        )
        .join("") +
      "</article>",
    back,
  );
  gallery(d);
  $("favorite").onclick = (e) => {
    if (favs.has(d.i)) favs.delete(d.i);
    else favs.add(d.i);
    persistFav();
    e.currentTarget.textContent = favs.has(d.i) ? "取消收藏" : "加入收藏";
    redraw();
  };
  if (d.a)
    $("copyAddr").onclick = async (e) => {
      let btn = e.currentTarget;
      try {
        await navigator.clipboard.writeText(d.a);
        btn.textContent = "已复制";
      } catch {
        prompt("请长按复制地址", d.a);
      }
    };
  const resume = () => {
    let y = $("scroll").scrollTop;
    return () => {
      detail(d, back);
      $("scroll").scrollTop = y;
    };
  };
  if (d.xy) $("fly").onclick = () => jump(d, resume());
  document
    .querySelectorAll(".read")
    .forEach((b) => (b.onclick = () => readNote(d, +b.dataset.j, resume())));
}
function illustrate(d) {
  const pics = albums[d.i + 1] || [];
  return pics.length
    ? '<div class="folio">' +
        pics
          .map(
            (p) =>
              '<img loading="lazy" alt="' +
              escapeHtml(d.n) +
              '" src="' +
              escapeHtml(p[0]) +
              '">',
          )
          .join("") +
        "</div>"
    : "";
}
function openStory(item) {
  let [i, j] = item[1][0];
  readNote(byId[i], j, stories, 0);
}
function stories() {
  let items = Object.values(papers);
  panel(
    "手记目录",
    items
      .map(
        ([title, rows], i) =>
          '<button class="entry" data-story="' +
          i +
          '"><div><strong>' +
          escapeHtml(title) +
          "</strong><small>" +
          escapeHtml(byId[rows[0][0]].v[rows[0][1]][0]) +
          " · " +
          rows.length +
          " 段</small></div>" +
          right +
          "</button>",
      )
      .join(""),
    () => list(),
  );
  document
    .querySelectorAll("[data-story]")
    .forEach((el) => (el.onclick = () => openStory(items[el.dataset.story])));
}
$("stories").onclick = stories;
$("stories").hidden = !Object.keys(papers).length;
$("about").onclick = () => about(() => list());
function readNote(d, j, back, pos) {
  let [title, rs] = notebook(d, j),
    idx = rs.findIndex(([i, k]) => i === d.i && j === k);
  panel(
    "到访手记",
    "<article><h3>" +
      escapeHtml(title) +
      "</h3><small>" +
      escapeHtml(d.v[j][0]) +
      "　·　" +
      rs.length +
      " 段</small>" +
      rs
        .map(([i, k], p) => {
          let o = byId[i];
          return (
            '<div class="reading ' +
            (idx === p ? "here" : "") +
            '"><b>' +
            escapeHtml(o.n) +
            "</b> <small>" +
            escapeHtml(o.v[k][0]) +
            "</small><p>" +
            escapeHtml(o.v[k][1]) +
            "</p>" +
            illustrate(o) +
            '<button class="go" data-p="' +
            p +
            '">书店详情</button>' +
            (o.xy
              ? '<button class="loc" data-p="' + p + '">在地图上看</button>'
              : "") +
            "</div>"
          );
        })
        .join("") +
      "</article>",
    back,
  );
  const box = $("scroll"),
    target = box.querySelector(".here");
  let pair = Object.values(papers).findIndex((t) => t[1] === rs);
  box.insertAdjacentHTML(
    "beforeend",
    '<div class="turn"><button id="beforeStory">上一篇</button><button id="allStories">手记目录</button><button id="afterStory">下一篇</button></div>',
  );
  $("allStories").onclick = stories;
  for (let [id, n] of [
    ["beforeStory", pair - 1],
    ["afterStory", pair + 1],
  ]) {
    let item = Object.values(papers)[n];
    $(id).disabled = !item;
    if (item) $(id).onclick = () => openStory(item);
  }
  box.scrollTop =
    pos ??
    (idx
      ? target.getBoundingClientRect().top -
        box.getBoundingClientRect().top -
        10
      : 0);
  box.querySelectorAll("[data-p]").forEach(
    (b) =>
      (b.onclick = () => {
        let at = box.scrollTop,
          p = +b.dataset.p,
          [i, k] = rs[p],
          resume = () => readNote(d, j, back, at);
        if (b.classList.contains("loc")) jump(byId[i], resume);
        else detail(byId[i], resume);
      }),
  );
}
$("area").innerHTML =
  '<option value="">全部区域</option>' +
  [...new Set(data.map((d) => d.area))]
    .map((a) => "<option>" + a + "</option>")
    .join("");
$("star").innerHTML =
  '<option value="">全部评级</option>' +
  [8, 6, 5, 4, 0]
    .map(
      (v) =>
        '<option value="' + v + '">' + (v ? v + " 星" : "未评级") + "</option>",
    )
    .join("");
$("region").innerHTML = $("area").innerHTML;
$("rating").innerHTML = $("star").innerHTML;
// 目录和底部筛选器始终使用同一份匹配结果。
function list(open = true) {
  let q = $("query").value.trim().toLowerCase(),
    a = $("area").value,
    s = $("star").value;
  let ds = data.filter(
    (d) =>
      (!$("omit").checked || !isClosed(d)) &&
      (!q ||
        [d.n, d.a, ...d.brief, ...d.v.map((v) => v[1])]
          .join(" ")
          .toLowerCase()
          .includes(q)) &&
      (!a || (a === "待定位" ? !d.xy : d.area === a)) &&
      (!s || d.r === +s),
  );
  sortShops(ds);
  $("region").value = a;
  $("rating").value = s;
  $("total").textContent = $("count").textContent = ds.length + " 处";
  state.matches = new Set(ds.map((d) => d.i));
  $("clearAll").hidden = !(
    q ||
    a ||
    s ||
    !$("omit").checked ||
    $("sort").value
  );
  $("queryTag").textContent = q ? "× " + $("query").value.trim() : "";
  $("queryTag").hidden = !q;
  if (!state.matches.has(state.selected)) state.selected = -1;
  redraw();
  if (open) {
    panel("书店目录", entries(ds), null, true);
    wire(list);
  }
}
$("omit").onchange = () => list(false);
$("sort").onchange = () => list();
$("favorites").onclick = showFav;
$("region").onchange = $("rating").onchange = () => {
  $("area").value = $("region").value;
  $("star").value = $("rating").value;
  list(false);
};
$("query").oninput = $("area").onchange = $("star").onchange = () => list();
$("toc").onclick = $("count").onclick = () => list();
$("count").textContent = data.length + " 处";
document.querySelectorAll(".grip").forEach((g, i) => {
  let y;
  g.onclick = hide;
  g.onpointerdown = (e) => {
    y = e.clientY;
    g.setPointerCapture(e.pointerId);
  };
  g.onpointerup = (e) => {
    if ((e.clientY - y) * (i ? 1 : -1) > 20) g.onclick();
  };
});
export {
  panel,
  entries,
  wire,
  openPins,
  forget,
  detail,
  about,
  readNote,
  list,
};
