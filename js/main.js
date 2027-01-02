// 启动地图，监听视口变化和软键盘。
import "./gallery.js";
import "./projection.js";
import "./layers.js";
import "./favorites.js";
import "./location.js";
import "./interaction.js";
import "./book.js";
import "./export.js";
import { $, view } from "./state.js";
import { style, resize } from "./viewport.js";
import { list } from "./catalog.js";
import { chooseQuotes } from "./quotes.js";
import { redraw } from "./renderer.js";
function keyboardFit() {
  const vv = window.visualViewport,
    el = $("sheet");
  if (!vv || vv.scale > 1.05) return;
  el.style.setProperty("--usable", Math.max(120, vv.height - 4) + "px");
  el.style.setProperty(
    "--lift",
    Math.max(0, innerHeight - vv.height - vv.offsetTop) + "px",
  );
}
window.visualViewport?.addEventListener("resize", keyboardFit);
keyboardFit();
style(2);
resize();
list(false);
chooseQuotes();
new ResizeObserver(resize).observe(view);
document.fonts.ready.then(redraw);
$("loading").hidden = true;
