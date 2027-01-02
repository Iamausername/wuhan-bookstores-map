// 电子地图与高倍手绘共用街道细节。并发请求复用一个 Promise，失败后允许重试。
import { $, read, streetLayers, indexGeometry, base } from "./state.js";
import { redraw } from "./renderer.js";
let loadingRoads = null,
  loaded = false;
function roads() {
  if (!loadingRoads) {
    $("roadsStatus").hidden = false;
    $("roadsStatus").textContent = "正在载入街道…";
    loadingRoads = read("data/streets.json")
      .then((extra) => {
        Object.assign(streetLayers, indexGeometry(extra));
        base.detail = extra.detail;
        loaded = true;
        $("roadsStatus").hidden = true;
        redraw();
        return true;
      })
      .catch(() => {
        loadingRoads = null;
        $("roadsStatus").textContent = "街道加载失败，点此重试";
        return false;
      });
  }
  return loadingRoads;
}
$("roadsStatus").onclick = roads;
export { loaded, loadingRoads, roads };
