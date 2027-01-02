// 浏览器定位与精度圈。定位结果只在本页使用，不写入收藏或导出图。
import { $, state, base } from "./state.js";
import { redraw } from "./renderer.js";
import { radiansPerDegree, clip, tau } from "./projection.js";
import { projectForMode, clampMap, screen } from "./viewport.js";
import { edgeWidth } from "./book.js";
// 定位采用请求序号，丢弃过期回调。
// One fix per tap. Coordinates never leave this closure.
const positionLayer = (() => {
  const locate = $("locate"),
    pin = $("myFix"),
    note = $("fixNotice"),
    badge = $("fixBadge"),
    info = $("fixInfo");
  let fix = null,
    seq = 0,
    pending = false,
    timer,
    noticeTimer;
  function message(text) {
    clearTimeout(noticeTimer);
    note.textContent = text;
    note.hidden = !text;
    if (text)
      noticeTimer = setTimeout(() => {
        note.hidden = true;
        note.textContent = "";
      }, 6500);
  }
  function renderButton() {
    const title = pending
      ? "取消定位"
      : fix
        ? "刷新当前位置"
        : "定位到当前位置";
    locate.title = title;
    locate.setAttribute("aria-label", title);
    locate.setAttribute("aria-busy", String(pending));
    locate.classList.toggle("fixed", !!fix);
    badge.hidden = !fix;
  }
  function end() {
    ++seq;
    clearTimeout(timer);
    pending = false;
    renderButton();
  }
  function clear() {
    fix = null;
    pin.hidden = true;
    message("");
    end();
    redraw();
  }
  function center() {
    if (!fix) return;
    const [lng, lat] = fix.ll,
      units = 2 / Math.cos(lat * radiansPerDegree);
    const scale =
      (0.34 * Math.min(state.width, state.height)) /
      (Math.max(1, fix.accuracy) * units);
    state.center = projectForMode(fix.ll);
    state.scale = clip(
      Math.min(Math.max(state.scale, 0.22), scale),
      state.fitScale,
      0.82,
    );
    state.selected = -1;
    clampMap();
    redraw();
  }
  function fail(text) {
    clear();
    message(text);
  }
  function accept(position) {
    const { longitude: lng, latitude: lat, accuracy } = position?.coords || {};
    if (
      ![lng, lat, accuracy].every(Number.isFinite) ||
      Math.abs(lng) > 180 ||
      Math.abs(lat) > 90 ||
      accuracy < 0
    )
      return fail("位置数据无效，请重新定位");
    const [west, south, east, north] = base.bounds;
    if (lng < west || lng > east || lat < south || lat > north)
      return fail("当前位置超出武汉书店地图范围，已保留原视图");
    const stamp = Number.isFinite(position.timestamp)
      ? position.timestamp
      : Date.now();
    const time = new Date(stamp).toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const radius =
      accuracy >= 1000
        ? (accuracy / 1000).toFixed(1) + " km"
        : Math.max(1, Math.round(accuracy)) + " m";
    fix = {
      ll: [lng, lat],
      accuracy,
    };
    info.textContent = time + " · ±" + radius;
    info.title = "回到 " + time + " 的定位点，精度约 " + radius;
    info.setAttribute("aria-label", info.title);
    end();
    center();
    message(
      accuracy > 200
        ? "定位较粗，误差约 " + radius + "。可到开阔处重试"
        : "已定位 · 蓝圈表示精度范围，点准星可刷新",
    );
  }
  function locateOnce() {
    if (pending) {
      clear();
      return;
    }
    if (window.isSecureContext === false)
      return fail("此页面无法定位，请使用 HTTPS 网页打开");
    const token = ++seq;
    pending = true;
    renderButton();
    message("正在定位，请允许访问位置。再点准星可取消");
    const reject = (e) => {
      if (token !== seq) return;
      fail(
        {
          1: "无法访问位置，请检查浏览器和系统的定位权限",
          2: "暂时无法获取位置，请检查定位服务或到开阔处重试",
          3: "定位超时，请稍后重试",
        }[e?.code] || "定位不可用，请用系统浏览器打开 HTTPS 网页",
      );
    };
    timer = setTimeout(
      () =>
        reject({
          code: 3,
        }),
      30000,
    );
    try {
      if (!navigator.geolocation?.getCurrentPosition) return reject();
      navigator.geolocation.getCurrentPosition(
        (p) => {
          if (seq === token) accept(p);
        },
        reject,
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 0,
        },
      );
    } catch (e) {
      reject({
        code: e.name === "SecurityError" ? 1 : 0,
      });
    }
  }
  function drawFix(occupied) {
    if (state.output) return;
    pin.hidden = true;
    if (!fix) return;
    const [x, y] = screen(projectForMode(fix.ll));
    const radius =
      (fix.accuracy * 2 * state.scale) / Math.cos(fix.ll[1] * radiansPerDegree);
    const e = state.mode === 2 ? edgeWidth() : 0;
    if (
      radius > 0 &&
      Number.isFinite(radius) &&
      x + radius >= 0 &&
      y + radius >= 0 &&
      x - radius <= state.width &&
      y - radius <= state.height
    ) {
      state.ctx.save();
      state.ctx.beginPath();
      state.ctx.rect(e, e * 0.7, state.width - 2 * e, state.height - e * 1.85);
      state.ctx.clip();
      state.ctx.fillStyle = "rgba(0,117,242,0.105)";
      state.ctx.strokeStyle = "rgba(0,104,217,0.48)";
      state.ctx.lineWidth = 1.25;
      if (
        radius >
        Math.hypot(Math.max(x, state.width - x), Math.max(y, state.height - y))
      )
        state.ctx.fillRect(0, 0, state.width, state.height);
      else {
        state.ctx.beginPath();
        state.ctx.arc(x, y, radius, 0, tau);
        state.ctx.fill();
        state.ctx.stroke();
      }
      state.ctx.restore();
    }
    if (
      x >= e &&
      x <= state.width - e &&
      y >= e * 0.7 &&
      y <= state.height - e * 1.15
    ) {
      pin.style.left = x + "px";
      pin.style.top = y + "px";
      pin.hidden = false;
      occupied.push([x - 12, y - 12, x + 12, y + 12]);
    }
    occupied.push([
      state.width - 180,
      state.height - 96,
      state.width,
      state.height,
    ]);
  }
  locate.onclick = locateOnce;
  info.onclick = () => {
    center();
    message("已回到上次定位点，点准星可重新定位");
  };
  $("fixClear").onclick = clear;
  window.addEventListener("pagehide", clear);
  renderButton();
  return {
    drawFix,
  };
})();
export { positionLayer };
