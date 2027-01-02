// 收藏仅存于当前浏览器。持久化使用书店 ID，与目录排列顺序无关。
import { favKey, favs, $, data, byId } from "./state.js";
import { panel, entries, wire } from "./catalog.js";
import { redraw } from "./renderer.js";
function persistFav() {
  try {
    localStorage.setItem(favKey, JSON.stringify([...favs]));
  } catch {
    alert("浏览器未能保存收藏，请在收藏中导出备份。");
  }
}
function sortShops(ds) {
  let v = $("sort").value;
  if (v === "name") return ds.sort((a, b) => a.n.localeCompare(b.n, "zh-CN"));
  if (v)
    ds.sort((a, b) => !a.r - !b.r || (v === "asc" ? a.r - b.r : b.r - a.r));
}
function showFav() {
  let ds = data.filter((d) => favs.has(d.i));
  sortShops(ds);
  panel(
    "我的收藏 · " + ds.length,
    '<div class="backup"><button id="saveFav">导出收藏</button><label>导入收藏<input hidden id="getFav" type="file" accept=".json,application/json"></label></div><small>保存在本浏览器，换设备前请导出。导入时合并去重。</small>' +
      (ds.length
        ? entries(ds)
        : "<article>点开书店详情，选择「加入收藏」。</article>"),
  );
  wire(showFav);
  $("saveFav").onclick = () => {
    let a = document.createElement("a");
    a.download = "武汉书店收藏.json";
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify({
            type: favKey,
            ids: [...favs],
          }),
        ],
        {
          type: "application/json",
        },
      ),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  $("getFav").onchange = async (e) => {
    let f = e.target.files[0];
    if (!f) return;
    try {
      let x = JSON.parse(await f.text());
      if (
        x.type !== favKey ||
        !Array.isArray(x.ids) ||
        !x.ids.every((i) => Number.isInteger(i) && byId[i])
      )
        throw Error();
      x.ids.forEach((i) => favs.add(i));
      persistFav();
      redraw();
      showFav();
    } catch {
      alert("无法识别收藏备份，请选择本地图导出的 JSON。");
    }
  };
}
export { persistFav, sortShops, showFav };
