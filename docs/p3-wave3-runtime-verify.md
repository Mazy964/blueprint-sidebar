# P3 Wave 3 运行验证记录（2026-12-21 23:3x–23:5x）

前置：master 4d94a96（4 merge）+ 部署（viewer v35 + 13 assets）；guide 文案更新 0841c0e。
环境：DSH 重启后 window 4920498，窗口非前台 → UIA 内层文档不暴露 → 同 Wave2：DevTools console（应用菜单→开发者工具，window 12523898）eval + document.title 回传 JSON。

## 加载检查 PASS
`{"m":{"dir":"object","sw":"object","tpl":"object","gd":"object"},"btn":{"dir":true,"guide":true}}` → BpvDirection/BpvSwitcher/BpvTemplate/BpvGuide 全加载；body 文本：测试项目 · 项目列表 · 适配 … 收件箱 · 竖排 · ＋ …

## K 方向切换 PASS
- 点 #bpv-direction：标签 竖排→横排，`BpvDirection.方向()='横'`
- 砖位置 before `40,80 | 319,80 | 598,80`（一排）→ after `40,80 | 40,247 | 40,414`（一列）→ 真重排
- 再点：标签 横排→竖排，方向='竖'

## L 蓝图切换下拉 PASS
- 点 `button.bpv-switcher-entry`（「项目列表」）→ body 文本 +135 字：
  `… 🗂 文件廊 · 测试项目 C:\...\测试项目 2026-12-21 … · cm911 C:\...\cm911 2026-09-07 … · ＋ 从零开始 · ＋ 继承项目`
- 未逐项点 搜索/重命名/删除/继承项目（留未观测）

## M 模板 PASS（面板）
- 点 加节点 → `#node-parent` value = ''（根层）→ `#bpv-tpl-block` 出现：
  **「模板 （不用模板） 3D 游戏开发（示例）（自带） 个人网站开发（示例）（自带） 建好 选一个模板，按「建好」：整棵开成最上面一排的新树，都停着（下面的名字/类型/关键信息不参与）。 存成模板…」**
- 未实际 用模板 / 存成模板 提交（留未观测）

## N 使用说明 PASS
- 点 #bpv-guide-open → dialog open → 「01 / 03 使用说明 · 第 1 页，共三页 · 顶栏与项目 …」
- 下一页 → 02 / 03 「画布与节点砖 …」→ 下一页 → 03 / 03 「对话与成果 …」→ 看完了 → closed:true
- 文案修正：合并后原文说「这一版还没有：模板、横竖切换、蓝图切换下拉」已过时 → 0841c0e 更新 page1 三条（项目列表/竖排横排/模板） + 新 gap（橙点提示/模板预览/外置就绪灯与外部模型）；reload 后确认新文案渲染

## 清理
- 关 dialog、document.title 还原、DevTools 已关；窗口 4920498。

## 未观测
- 切换后的拖节点/加号落点（设计注明 v1 不做）；switcher 搜索/重命名/删除/继承项目 实际动作；模板 用模板/存成模板 实际提交；guide 键盘/Esc/backdrop。
- F-N5-360 已知：360px 视口 header 溢出（书钮视口外）→ 现用宽度 609px 正常。