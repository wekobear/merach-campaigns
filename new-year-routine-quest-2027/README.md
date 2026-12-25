# MERACH 新年运动习惯挑战

## 北美活动页 · 12 月 24 日设计稿

[Figma 原稿](https://www.figma.com/design/R6W4xzci135NRNwwjTlIJw/?node-id=8599-536) 对应 [north-america/index.html](north-america/index.html)。在本目录启动预览后，打开[北美版](http://127.0.0.1:45138/north-america/)。原有两版入口保持不变。

```sh
node serve-three-clips.mjs --port 45138
```

- 在 1920px 查看双列商品和左右视频布局，在 375px 左右滑动商品并打开视频或完整榜单。点击首图的「JOIN NOW!」跳至投稿表单。
- 点击「View full leaderboard」在前四名下方[展开第 5 至第 8 名](http://127.0.0.1:45138/north-america/#wv-board)。桌面每页 4 条，平板每页 2 条，手机可左右滑动。点击「Show less」收起。
- 榜单有 8 条示例视频，作者、日期和初始赞数均为示例。每条作品的点赞与其视频预览同步，只保存在当前浏览器。播放依赖 MERACH 的在线示范片，内容可能与封面不同。
- 打开[拍摄示范](http://127.0.0.1:45138/north-america/#wv-examples)或在[运动视频](http://127.0.0.1:45138/north-america/#community)中切换至「Filming examples」。使用标题右上角的分页点切换视频，点击底部「View More」打开视频瀑布流弹窗。可按运动类型筛选或点封面播放，关闭播放器后保留浏览位置。
- 7 条示范的作者、日期和点赞数均为示例。卡片右下角的点赞与瀑布流弹窗同步，保存在当前浏览器内，与榜单计数分开。
- 示范和完整榜单共用 [MERACH 卡片与轮播组件](north-america/board/index.tsx)，数据位于 [videos.js](north-america/videos.js)。修改组件或其样式后，在 `north-america/board` 运行 `npm ci && npm run build` 更新 `../assets/board/board.js`。直接预览无需构建。
- 投稿使用现有本机单次投稿接口。请用测试订单和视频，文件默认写入系统临时目录。静态页面也可以预览和校验文件，只有本机服务可接收文件。
- 上线前需确认获奖人数。首图写 20 名，奖励区和规则写 10 名。四张商品卡按原稿均为 W60 Plus。

## 方案二 · 默认页面

打开 [视频卡片网格](https://wekobear.github.io/merach-pages/new-year-routine-quest-2027/#community) 或 [榜首视频与排名列表](https://wekobear.github.io/merach-pages/new-year-routine-quest-2027/?videoLayout=2#community)，也可以在「运动视频」标题右侧切换。方案二只需提交一次运动视频。预览中的榜单标有「示例数据」，点赞仅保存在当前浏览器，原有评选规则保持不变。启动方式和模块源码见 [本地预览说明](leaderboard/README.md)，实测结果见 [设计验收](design-qa.md)。

## 方案一 · 对照页面

选择器材进入营地，依次上传开始、变化、进步三段运动视频。每段视频收到回执后计一次打卡。

[GitHub Pages 方案一预览](https://wekobear.github.io/merach-pages/new-year-routine-quest-2027/plan1.html) 支持浏览活动、选择器材和预览视频。实际接收文件需在本目录运行本地服务。

```sh
node serve-three-clips.mjs --port 45127 --data-dir "$HOME/Library/Application Support/MERACH Routine Quest/three-clip-preview"
```

打开 [方案一](http://127.0.0.1:45127/plan1.html) 体验三次打卡流程。
