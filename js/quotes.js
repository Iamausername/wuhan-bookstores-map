// 手机展示作者选句，桌面保留完整手记列表。引文通过书店 ID 和到访序号关联原文。
import { quotes, picks, byId, $ } from "./state.js";
import { escapeHtml } from "./projection.js";
import { detail, about, readNote } from "./catalog.js";
let quoteIndex = 0;
const phoneQuote = matchMedia("(max-width:779px)");
const original = quotes.slice();
function chooseQuotes() {
  const set = phoneQuote.matches
    ? picks.flatMap(({ storeId, visit, text }) => {
        return byId[storeId]?.v[visit] && text.trim()
          ? [[storeId, visit, text]]
          : [];
      })
    : original;
  quotes.splice(0, quotes.length, ...set);
  quoteIndex = 0;
  document.querySelector(".excerpt").hidden = !quotes.length;
  $("prev").hidden = $("next").hidden = quotes.length < 2;
  peek();
}
phoneQuote.addEventListener("change", chooseQuotes);
function peek() {
  if (!quotes.length) {
    $("peek").textContent = "关于这张地图";
    $("prev").hidden = $("next").hidden = true;
    return;
  }
  const [i, j, t] = quotes[quoteIndex];
  $("peek").innerHTML =
    "<p>" +
    escapeHtml(t) +
    "</p><small>" +
    escapeHtml(byId[i].n) +
    "　·　" +
    escapeHtml(byId[i].v[j][0]) +
    "</small>";
}
$("next").onclick = () => {
  if (quotes.length) {
    quoteIndex = (quoteIndex + 1) % quotes.length;
    peek();
  }
};
$("prev").onclick = () => {
  if (quotes.length) {
    quoteIndex = (quoteIndex + quotes.length - 1) % quotes.length;
    peek();
  }
};
$("peek").onclick = () => {
  if (quotes.length && matchMedia("(max-width:779px)").matches)
    return detail(byId[quotes[quoteIndex][0]]);
  if (!quotes.length) return about();
  let [i, j] = quotes[quoteIndex];
  readNote(byId[i], j, null);
};
export { chooseQuotes };
