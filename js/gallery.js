// 店内照片的缩略图与大图浏览。没有照片时不生成占位图。
import { albums, $, seen, box } from "./state.js";
function gallery(d) {
  const key = String(d.i + 1),
    items = (albums[key] ??= []),
    mount = $("gallery");
  let idx = Math.min(seen[key] || 0, Math.max(0, items.length - 1)),
    zoomed = false;
  function draw() {
    seen[key] = idx;
    mount.innerHTML = items.length
      ? '<button class="cover" aria-label="查看大图"><img alt="店铺照片"><span></span></button><div class="thumbs"></div>'
      : "";
    if (items.length) {
      const cover = mount.querySelector(".cover");
      cover.onclick = () => {
        box.showModal();
        show(idx);
      };
      swipe(cover);
      items.forEach((p, i) => {
        let b = document.createElement("button"),
          im = new Image();
        im.alt = "照片 " + (i + 1);
        im.loading = "lazy";
        im.src = p[0];
        b.append(im);
        b.onclick = () => show(i);
        mount.lastChild.append(b);
      });
      show(idx);
    }
  }
  function show(i) {
    idx = seen[key] = (i + items.length) % items.length;
    zoomed = false;
    const counter = idx + 1 + " / " + items.length;
    mount.querySelector(".cover img").src = items[idx][0];
    mount.querySelector("span").textContent = counter;
    let strip = mount.lastChild;
    [...strip.children].forEach((b, k) =>
      b.setAttribute("aria-pressed", k === idx),
    );
    strip.scrollLeft =
      strip.children[idx].offsetLeft - strip.clientWidth / 2 + 32;
    if (box.open) {
      $("big").src = items[idx][1];
      $("big").alt = d.n + " " + counter;
      $("caption").textContent = d.n + "　" + counter;
      $("stage").classList.remove("zoom");
      $("enlarge").textContent = "放大";
      $("leftPic").hidden = $("rightPic").hidden = items.length < 2;
    }
  }
  function swipe(el) {
    let x, y;
    el.onpointerdown = (e) => {
      x = e.clientX;
      y = e.clientY;
    };
    el.onpointerup = (e) => {
      let dx = e.clientX - x;
      if (
        !zoomed &&
        Math.abs(dx) > 38 &&
        Math.abs(dx) > Math.abs(e.clientY - y)
      ) {
        el.addEventListener("click", stop, {
          capture: true,
          once: true,
        });
        function stop(e) {
          e.stopImmediatePropagation();
        }
        setTimeout(() => el.removeEventListener("click", stop, true), 380);
        show(idx + (dx < 0 ? 1 : -1));
      }
    };
  }
  swipe($("stage"));
  box.onclose = () => {
    zoomed = false;
    $("big").removeAttribute("src");
  };
  $("exitPic").onclick = () => box.close();
  $("leftPic").onclick = () => show(idx - 1);
  $("rightPic").onclick = () => show(idx + 1);
  $("big").onclick = $("enlarge").onclick = () => {
    zoomed = !zoomed;
    let el = $("stage");
    el.classList.toggle("zoom", zoomed);
    $("enlarge").textContent = zoomed ? "还原" : "放大";
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
  };
  box.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === "ArrowLeft") show(idx - 1);
    if (e.key === "ArrowRight") show(idx + 1);
  };
  draw();
}
export { gallery };
