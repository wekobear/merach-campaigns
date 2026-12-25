# MERACH 新年运动习惯挑战

## 方案二 · 默认页面

打开 [视频卡片网格](https://wekobear.github.io/merach-pages/new-year-routine-quest-2027/#community) 或 [榜首视频与排名列表](https://wekobear.github.io/merach-pages/new-year-routine-quest-2027/?videoLayout=2#community)，也可以在「运动视频」标题右侧切换。方案二只需提交一次运动视频。预览中的榜单标有「示例数据」，点赞仅保存在当前浏览器，原有评选规则保持不变。启动方式和模块源码见 [本地预览说明](leaderboard/README.md)，实测结果见 [设计验收](design-qa.md)。

## 方案一 · 对照页面

选择器材进入营地，依次上传开始、变化、进步三段运动视频。每段视频收到回执后计一次打卡。

[GitHub Pages 方案一预览](https://wekobear.github.io/merach-pages/new-year-routine-quest-2027/plan1.html) 支持浏览活动、选择器材和预览视频。实际接收文件需在本目录运行本地服务。

```sh
node serve-three-clips.mjs --port 45127 --data-dir "$HOME/Library/Application Support/MERACH Routine Quest/three-clip-preview"
```

打开 [方案一](http://127.0.0.1:45127/plan1.html) 体验三次打卡流程。
