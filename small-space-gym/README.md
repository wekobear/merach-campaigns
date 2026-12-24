# MERACH 小空间家庭健身 · 按房间选购

双击 [MERACH-Small-Space-3D.html](MERACH-Small-Space-3D.html) 即可离线打开英文版。页头可切换中文。商品详情链接需要联网，3D 试摆需要 WebGL 2。当前交付为本地原型。

## 验收路径

1. **Explore by Room** 进入四张房间卡。选择 Bedroom，点图中走步机热点直达 W50 商品卡，或点 **Shop This Room** 查看 W50 和 P14。**View all** 同时清空商品筛选，保留场景选择。首页 **Shop compact equipment** 和页尾 **Shop all compact equipment** 都打开完整目录。
2. **Try in my space** 从商品或问答结果进入 Home tour。选卧室的 P14 会看到床边的训练凳，切到全屋仍保留这台器材的位置。Workout corner 对应 Gym corner。选过 Apartment 后试摆会先询问具体房间。未选场景时沿用型号默认位置。
3. 在 **Home tour** 拖动旋转，切换 Workout / Stored 和 in / cm。**Storage** 允许拖动滑杆查看收起过程。**Placement** 可移动、旋转、撤销和复位。**Compare** 把当前型号带到对比表。关闭试摆返回原商品或问答。
4. **Find your fit in three steps** 依次填写目标、收纳与房间。第三步预选已选房间，可改选。步行、床下、卧室会得到 W50、T12 和 W50 + P14。已有目标时可点 **Skip to equipment**。
5. 完整目录按收纳方式及运动方式交叉筛选。手机使用两个下拉菜单。对比表默认显示 12 行，选满 3 款后其他选项停用，**Reset** 恢复全部。手机表格可横滑，首列固定。
6. 四个搭配均链接到单件商品。公寓指南含三类声源和六个问题，FAQ 含五个问题。黑色收尾区的 **Start the finder** 开始新一轮问答。

### 选用原有户型编辑器

进入试摆后，可从顶部切换至 **Room planner**。选择开间、一室一厅、两室一厅或双车位车库，以及带家具或空房。点击或拖入器材、家具，拖动空地旋转 3D 视角，切换到 2D 可平移。拖动 W50 至示例床上方可模拟床下收纳，也可选中后使用 Under bed / Retrieve。方向键移动 5 cm，R 旋转，Delete 移除，⌘Z 或 Ctrl+Z 撤销。

本机预览启动后，可直接打开[英文活动页](http://127.0.0.1:4267/)、[中文活动页](http://127.0.0.1:4267/?lang=zh)、[卧室 P14](http://127.0.0.1:4267/?sku=P14&room=bedroom) 或[原有户型编辑器](http://127.0.0.1:4267/?scheme=2&sku=W50&layout=studio)。刷新后问答、筛选和自定义摆位会重置。

## 内容与设计依据

- 构建时从 [_source/MERACH-Small-Space.html](_source/MERACH-Small-Space.html) 提取原站 React、MERACH 组件、图片、双语目录和问答。源文件保持不变。Walk, Run & Ride 有 W50、T12、S15、E27、E32、S19、S26，Row, Strengthen & Step 有 R28、P14、AB、STEP、Q1S。方案中写到的 2398 在原始 12 款中没有对应记录，未新增或替换。
- 仅 W50、T12、R28、P14 有原图、参考价格和 3D 模型。P14 完整尺寸缺失，模型只作形态示意。W50 收纳不折叠。原始价格、库存和商品外链状态须以上线前商店核实结果为准。
- 场景图和热点按可辨识器材类型作导购示意。公寓中的 S26 仅为占地参考，推荐商品是 S15 与 Q1S。面积只计算机身长宽。试摆无法验证实际门宽、床下障碍、配送路径、运动净空或楼板传振。
- 页面在 4px 网格上按相邻模块的实际净距排版。主章节采用 MERACH 首页方案 3 的参考值，较小三档为本页按内容层级取值。按钮圆角 6px，触控区域至少 44 × 44px。

| 视口宽度 | 标题至内容 / 场景展开 | 首屏至选房 / 商品分组 | 关联模块 | 主章节 |
|---|---:|---:|---:|---:|
| 1920 | 40 | 64 | 96 | 160 |
| 1440 | 32 | 48 | 80 | 120 |
| 390 / 375 | 16 | 32 | 48 | 100 |

## 开发与自动验收

在本目录执行以下命令。已安装匹配版本的 Chromium 时可跳过浏览器安装。

```sh
npm ci
npx playwright install chromium
node build.mjs
node check.mjs
```

- `node build.mjs` 重新生成单文件 HTML。可传入同一编译版本的原始 HTML 路径。构建前会核对宿主声明，写入前检查最终脚本语法。原图和依赖已内嵌。
- `node check.mjs` 覆盖原始双语商品数据、12 种房间与型号组合、32 种户型与器材配置、碰撞和 W50 床下收纳。随后由 `check-browser.mjs` 用临时回环端口运行 Playwright，检查 1920、1440、390、375 的交互、布局、图片及控制台，同时检查离线打开。测试结束关闭浏览器和临时服务。报告及截图写入 `/tmp/small-space-gym-v2/verify/`。手机为触控模拟，外链只检查目标地址。
- 复测已经运行的本地预览可用 `node check.mjs <预览页完整 URL>`。先校验 HTML 与本地构建一致，再测试该地址。不会启动或关闭预览服务，报告和截图写入 `/tmp/small-space-gym-v2/fixes/`。两种运行方式均检查实际渲染字体、整数行高、文字对比度、拖动前后的标牌命中及户型编辑器的收纳标签。
- `npm start` 手动预览，默认只监听 127.0.0.1:4267。自动验收无需预先启动。
- `src/Campaign.jsx` 与 `src/guidance.js` 管理导购、房间、筛选和推荐。 `src/App.jsx` 管理路由与户型编辑器。 `src/Space.jsx`、`src/layout.js`、`src/scene.js` 管理 Home tour、收纳和摆放。器材模型位于 `src/equipment.js` 和 `src/treadmill.js`。 `review/` 保留旧版截图和调研参考图。

## 取材与许可

[Technogym Room Planner](https://www.technogym.com/en-US/room-planner/) 的[户型入口](review/technogym-start.png)与[器材配置](review/technogym-bike.png)为原编辑器交互参考。[调研资料](research/MERACH-空间导购竞品调研.html)保留在 research/ 下。[Blueprint3D](https://github.com/furnishup/blueprint3d/tree/cac8b62c1a3839e929334bdc125bf8a74866be9e) 的旋转角点与房间判断移植到 src/geometry.js，并加入物体间的分离轴检测。来源与 MIT 许可在 [licenses](licenses/blueprint3d-MIT.txt)。渲染采用 [Three.js](https://github.com/mrdoob/three.js)，图标采用 [Lucide](https://github.com/lucide-icons/lucide)，木地板采用 Poly Haven 的 [Wood Floor](https://polyhaven.com/a/wood_floor) 材质。许可说明已随 HTML 保留。
