# MERACH 小空间家庭健身 · 双方案试用

双击 [单文件 HTML](MERACH-Small-Space-3D.html)，或在本机打开 [方案 1](http://127.0.0.1:4267/?scheme=1&lang=zh) 和 [方案 2](http://127.0.0.1:4267/?scheme=2&lang=zh)。默认显示方案 2 中文版。导航上方可以切换方案与语言。滚到「选一件器材」或点击「开始空间规划」，选择 W50、T12、R28 或 P14。商品卡上的「放进空间试试」和支持该型号的问答推荐也可直接进入。

| 操作 | 可以看到什么 |
|---|---|
| [方案 1](review/tour202.png) | 从选中型号所在的房间开始，全屋漫游、收纳演示和自由摆放是该方案的三个模式。 |
| [方案 2 选户型](review/us202.png) | 开间、一室一厅、两室一厅或双车位车库，可选带家具或空房。已选器材会自动放入。 |
| [布置空间](review/studio202.png) | 从右侧器材或家具库拖入物品。也可以点击添加，系统会查找可用位置。手机上从底部向上拖入，横滑可以浏览更多。 |
| [W50 床下收纳](review/underbed.png) · [手机](review/underbed-mobile.png) | 在方案 2 中，把 W50 拖到双人床上方松开，或点「收至床下」。点「取出」会优先放回原位，也可以拖动床上的 W50 标签。仅示例床与 W50 支持此重叠，实际使用前请核对床底净高和床脚间距。 |
| [近景](review/focus202.png) | 选中物品后点击「近景」看透视效果，再按一次恢复。拖动空地旋转 3D 视角，切到 2D 后拖动空地平移。 |
| [移动物品](review/touch-placement.png) | 直接拖动物品或按方向键每次移动 5 cm。R 旋转，Delete 移除，⌘Z 或 Ctrl+Z 撤销。切换中英文保留布局。 |

原活动页保留选品问答、商品筛选、参数表、组合、案例和常见问题。已移除问答中的实时占地预览、测量工具和同尺度占地图。原始下载文件未改动。

## 取材和限制

- [Technogym Room Planner](https://www.technogym.com/en-US/room-planner/) 的[户型入口](review/technogym-start.png)与[器材配置](review/technogym-bike.png)用于交互参考。相关[家居网站和 GitHub 调研](research/MERACH-空间导购竞品调研.html)保留在本目录的 research/ 下。
- [Blueprint3D](https://github.com/furnishup/blueprint3d/tree/cac8b62c1a3839e929334bdc125bf8a74866be9e) 的旋转角点与房间判断移植到 src/geometry.js，并加入物体间的分离轴检测。来源与 MIT 许可在 [licenses](licenses/blueprint3d-MIT.txt)。渲染采用 [Three.js](https://github.com/mrdoob/three.js)，图标采用 [Lucide](https://github.com/lucide-icons/lucide)，木地板采用 Poly Haven 的 [Wood Floor](https://polyhaven.com/a/wood_floor) 材质。许可说明已随 HTML 保留。
- 户型与家具为示例，墙体、厨房、卫浴为固定部分。W50、T12、R28 按原页面标注尺寸制作，P14 缺原始尺寸，仅为视觉示意。摆放判断只覆盖平面占地，不包含运动净空、配送、门扇开启与实际安装适配。收纳动作需以商品说明为准。
- 仅在当前打开的页面中暂存试摆结果，刷新会重置。编辑器需要 WebGL 2，商品详情外链需要联网。当前为未发布的本地原型。
- 已在 Ego Lite 检查桌面与手机模拟视口、触控拖动、2D 与 3D、双语、换方案、撤销重做、旧入口移除、问答结果与原商品选择、单文件加载。未在手机真机验收。

## 维护

在 small-space-gym 目录执行 npm ci、npm run build、npm test、npm start。默认输入为 _source/MERACH-Small-Space.html（原始下载文件的逐字节副本），也可以执行 node build.mjs "/path/to/MERACH-Small-Space.html" 覆盖。适配器针对当前编译版本精确匹配。测试覆盖四户型、四型号、两种家具设置共 32 种组合及碰撞、语言入口和离线资源检查。服务只监听 127.0.0.1 的 4267 端口。

src/App.jsx 管理步骤、选择和拖放编辑。src/plans.js 与 src/DrawPlan.jsx 提供户型及缩略图。src/studio.js、src/building.js、src/interiors.js 负责方案 2 场景和家具。src/Space.jsx 与 src/scene.js 保留方案 1 的互动。器材模型位于 src/equipment.js 和 src/treadmill.js。
