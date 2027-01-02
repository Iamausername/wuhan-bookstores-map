# 武汉书店地图 · 开发导读

## 本地运行

在项目根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，访问 <http://127.0.0.1:8000/>。网页直接使用浏览器的 ES 模块，不用安装前端依赖。GitHub Pages 从根目录发布即可。

需要在手机上用文件管理器打开时，运行 `python tools/build.py`，复制生成的 `dist/index.html`。不要用它覆盖根目录里的源码。离线 HTML 内含当前地图、字体和公开短评。高德链接仍需联网，浏览器定位受权限和设备限制。

## 沿着一个操作读代码

1. 在 `index.html` 找到加号按钮 `#plus`，再到 `js/interaction.js` 找它的点击事件。鼠标滚轮和双指缩放也使用同一套视口坐标。
2. 看 `js/viewport.js` 的 `screen` 与 `world`。前者把投影平面上的点放到屏幕上，后者把手指所在的像素位置换回地图坐标。缩放前后分别计算一次，就能让手指下的地点保持不动。
3. 看 `js/projection.js`。书店坐标先变换到以武汉为原点的局部平面。手绘版再旋转，切换回电子地图用逆变换恢复方向。平面单位沿用原底图比例，不能直接当作实地米数。
4. `js/renderer.js` 的 `redraw` 合并同一帧内的请求，`draw` 依次处理底图、书店聚合与标注。书页与丝带的共同上沿在 `js/book.js` 的 `pageCap`。
5. `js/export.js` 用临时画布重新排版编号与索引，最后用 `toBlob` 生成 PNG。当前索引按三列、每列 22 项设计，超过 66 家时先调整排版。

## 日常修改

| 内容 | 文件 |
| --- | --- |
| 页面结构与启动 | index.html、js/main.js、js/state.js |
| 目录、搜索、到访手记 | js/catalog.js |
| 收藏、定位、照片查看 | js/favorites.js、js/location.js、js/gallery.js |
| 手机引文 | data/quotes.json、js/quotes.js |
| 书店与短评 | data/bookstores.json |
| 手绘底图与按需加载的道路 | data/spine.json、data/streets.json、js/layers.js |
| 样式 | css/base.css、css/map.css、css/mobile.css，按此顺序覆盖 |
| 字体 | css/fonts.css，独立保存两份内嵌字体及授权说明 |

书店的 `i` 是稳定编号，不能按数组顺序重新编号，收藏和引文都依赖它。`n` 为店名，`a` 为地址，`p` 为经纬度，`t` 表示位置精度（P 地点、B 楼宇、R 街区、U 未定位），`r` 为星级，0 表示未评级。每次到访以日期、短评组成的二元数组存入 `v`。公开数据不放私人游记和校订草稿。

引文的 `storeId` 对应书店编号，`visit` 从 0 开始，对应 `v` 中的到访次序。按文件顺序轮播。修订引文的 `text` 不会更改手记。若改变到访顺序，需要同步检查引文。

## 发布前自检

- 分别在手机和桌面宽度切换两种底图，检查搜索、收藏、定位和返回地图。
- 检查两种 PNG 全图及底部索引，核对数量和新店标签。
- 重新打包并离线打开。打包脚本按当前模块顺序合并代码，增加模块或更换导出方式时需同步更新脚本。
