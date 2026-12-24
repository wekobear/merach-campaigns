# 方案二 · 视频投稿人气榜

在活动目录 `campaigns/new-year-routine-quest-2027` 运行以下命令。已包含前端构建产物，无须先安装依赖。

```sh
node serve-three-clips.mjs --port 45127
```

打开 [本地人气榜](http://127.0.0.1:45127/#community)，也可以查看 [榜单为空时的样式](http://127.0.0.1:45127/?empty=1#community)。如果该端口已有预览在运行，可把命令和地址中的端口同时换成 45128。

## 视频区的两种布局

点击「运动视频」标题右侧的切换按钮。这个切换只作用于当前模块，页头的「方案 1 / 方案 2」继续切换整页。

- [模块方案 1](http://127.0.0.1:45127/#community) 是默认布局，四张卡片等宽展示。
- [模块方案 2](http://127.0.0.1:45127/?videoLayout=2#community) 在桌面左侧突出人气榜首，右侧列出第 2 至 4 名，手机上下排列。「拍摄示范」也支持这两种布局。

选择模块方案 2 后，地址保留 `videoLayout=2`，刷新或切换语言仍会使用此布局。切回模块方案 1 时移除这一参数。两版共用播放窗口、点赞记录和完整榜单。

## 复用与维护

- `index.html` 默认显示方案二。`plan2.js` 将模块放在「如何参与」与投稿表单之间。方案一保留在 `plan1.html`。
- `leaderboard/index.tsx` 从 MERACH 公开入口引入 Card、Image、Tabs、Button、Dialog、List、Empty、Link 和数字格式化工具。视频由浏览器原生播放器处理。
- `leaderboard/system.css` 引入组件库全局变量与工具样式，Shadow DOM 将这些规则与原活动页隔离。页面级只注册 Tailwind 自定义属性的初值，不覆盖组件样式。`gallery.css` 组织卡片内的封面、排名、标题和计数。
- 对照 [AI 入口](https://raw.githubusercontent.com/wekobear/merach-design-system/main/llms.txt) 和 [本版组件库](https://github.com/wekobear/merach-design-system/tree/7172bd6cdfb9b9828cd43ce1a455d5d82a1b93c4)。修改 TSX 或 CSS 后，在活动目录中运行以下命令。构建会更新 `assets/ranking/gallery.js` 并保留同目录中的图片。

```sh
cd leaderboard
npm ci
npm run build
```

## 内容与数据

`preview.ts` 中的 8 条记录供本地和 GitHub Pages 预览，首屏 4 张为生成的示意封面。点击播放会联网加载同类器材的 MERACH 示范片段，人物与封面可能不同。另一个标签保留原有的 4 条创作者示范。示范不参评，点赞排名也不影响评委选奖。

示例仅在本机和指定的 [GitHub Pages 活动预览](https://wekobear.github.io/merach-pages/new-year-routine-quest-2027/?videoLayout=2#community) 中显示。审核清单为空时才显示带「示例数据」标识的榜单，点赞仅保存在当前浏览器。公开审核清单沿用 `approved-clips.js` 的结构，仅有 id 和有效非负整数 metrics.likes 的记录进入人气榜。按点赞数从高到低展示，同赞保留清单顺序。真实数据为只读，本地上传不会自动公开。此版没有实现服务端投票、审核或用户身份校验。
