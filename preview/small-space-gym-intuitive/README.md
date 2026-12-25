# MERACH 小空间健身 · 3D Studio

双击 [MERACH-Small-Space-3D.html](MERACH-Small-Space-3D.html) 即可离线使用。默认英文，右上可切换中文。浏览器需支持 WebGL 2，无法渲染时展示原始商品照片。外部商品链接需联网。本交付为本地原型。

## 三段体验

1. **3D Studio** 直接在卧室、客厅或训练角试摆 W50、T12、R28、P14。拖动器械或其标牌移动，聚焦标牌后可用方向键微调。横拖空白处旋转，手机可在画布上纵向滚动。Workout / Stored 切换展开和收纳，Room / Storage / Top-down 切换全景、近景和俯视。点复位图标恢复当前机型的初始摆放和镜头。尺寸条只显示当前状态，in / cm 同步目录和对比抽屉。
2. **Shop equipment** 汇总原始 12 款产品。选择舞台房间时同步空间筛选，选 All 可恢复完整空间范围。Apartment 对应原有 S15 和 Q1S 推荐，不创建虚构的第四个房间。收纳与运动目标取交集。Quick match 在结果内显示 Top Pick，并在原商品卡或筛选外的单行提示中标明 Pair With。搭配仅供参考，不含捆绑或折扣。Preview in 3D 回到原舞台。选择 2–3 款后，对比条紧随舞台。舞台完全滚出视口上方后，对比条吸附在屏幕底部。点 Compare 查看参数，Reset 清空选择。
3. **Apartment & Space FAQ** 合并六条公寓问题与五条核心问答。舞台上的 Apartment 直接展开噪声说明。页尾可回到舞台或清空筛选浏览全部器材。

原户型编辑器仅保留独立深链接 `?scheme=2&sku=W50&layout=studio`，不在主流程再增加选房或选购入口。也可直接使用 `?lang=zh` 和 `?room=corner&sku=R28`。刷新后筛选、对比和手动摆位重置。

## 内容边界

- 构建从 [_source/MERACH-Small-Space.html](_source/MERACH-Small-Space.html) 提取双语目录、问答、原图、React、MERACH Button 与 Collapse。单文件只保留品牌标识、商品图、内嵌字体和 3D 纹理，不加载远程资源。
- 原始资料只有 W50、T12、R28、P14 的商品图和美国参考价，其余款式保留真实名称、链接和已有规格。请在商品页核实最新价格、库存和规格。
- W50 整机平移，不折叠，两种状态均为 50.2 × 22.2 × 6.1 in。P14 仅作形态示意，未发布尺寸或占地推断。面积只按已有机身长宽计算。场景无法验证实际门宽、床下障碍、配送路径、运动净空、楼板传振及收纳方向，须结合产品说明书核实。

## 构建与验收

在本目录执行以下命令，已安装匹配版本的 Chromium 时可跳过浏览器安装。

```sh
npm ci
npx playwright install chromium
node build.mjs
node check.mjs
```

- `check.mjs` 检查模型尺寸、合法摆放、投影标牌排斥、双语目录与内嵌资源，并保留独立户型编辑器的 32 种配置、碰撞与床下收纳测试。
- `check-browser.mjs` 在临时本机端口运行 Chromium，覆盖 1920、1440、390、375 宽度，验证画布、拖动、缩放、收纳、单位、筛选、推荐、对比、问答、触控热区、版式、对比度和离线打开。手机使用触控模拟。只核对商品链接，不访问外站。完成或失败后关闭服务。截图和报告保存在 `/tmp/small-space-gym-intuitive/verify/`。
- 对比条回归覆盖 1920×1080、1440×900、390×844、375×812 和 375×667。分别保留两款和三款，用滚轮或触摸滑动回到页顶，检查控件命中、舞台边界、页尾和桌面悬停色。已有本机 5195 预览时，可执行 `node check-browser.mjs --preview` 单独复测该服务。报告和截图保存在 `/tmp/small-space-gym-intuitive/verify/preview-5195/`。
- 如需手动预览，在本目录执行 `PORT=5195 npm start`，访问 [本机页面](http://127.0.0.1:5195/)。自动验收无需常驻服务。

## 源码与许可

`src/Campaign.jsx` 与 `src/guidance.js` 管理共享选择、筛选、对比和 FAQ。`src/Space.jsx` 管理舞台，`src/scene.js`、`src/layout.js`、`src/pins.js` 管理镜头、摆放和标牌。`src/house.js` 与 `src/furnish.js` 创建场景，`src/equipment.js` 与 `src/treadmill.js` 构建器械。独立户型编辑器由 `src/App.jsx` 通过深链接挂载。

[Blueprint3D](https://github.com/furnishup/blueprint3d/tree/cac8b62c1a3839e929334bdc125bf8a74866be9e) 的旋转角点与房间判断移植至 src/geometry.js，并加入物体间的分离轴检测。MIT 许可见 [licenses](licenses/blueprint3d-MIT.txt)。渲染采用 [Three.js](https://github.com/mrdoob/three.js)，图标采用 [Lucide](https://github.com/lucide-icons/lucide)，地板采用 Poly Haven 的 [Wood Floor](https://polyhaven.com/a/wood_floor) 材质。许可随 HTML 保留。research 与 review 保留既有调研及参考资料。
