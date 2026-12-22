# Wave 10 · 最后三块（9 插件 / 工具窗 ×4 / Q Esc 真停止）

上游 clone：C:\M_Date\ForFun\blueprint-ref（blueprint/plugins/* · blueprint/packages/layout/工具窗口.js · README）。

## 1. 上游 9 插件（blueprint/plugins/*，均小：PLUGIN.md + code.js）
- direct-write（直接写进项目，socket merge）· experience-memory（原话记忆：~/.blueprint/流水/；code.js 4.5K）· experts（专家开场读大师岗位页）
- image-review（看图请你）· in-project（在项目里做）· no-global-skills（不挂全局技能）· system-guide（系统说明 start text @提示词/结构.md）
- tactic-list（Selector/分段开场）· talk-reminder（边做边说）
- 机制：PLUGIN.md frontmatter(name/title/summary/icon/version/protocol/socket|hooks|kinds) + code.js（hooks: start/step）。

## 2. 工具窗 ×4（packages/layout/工具窗口.js）
- kind ∈ terminal / changes-review / browser / files；几何保存（x,y,w,h; 最小320x160; 间隔8; 拖动/8边缩放/吸附）；内容=DSH 原生页面。
- 上游 工具栏.js 管开关；布局默认位置 默认工具窗()。

## 3. Q Esc 真停止（之前仅 API 层：BpvEscStop 在；sel=0 时 defaultPrevented=false；真停止路径未观测）

## 派工（设计先行）
- t152 9 插件设计 → reviewer-ds2
- t153 工具窗设计 → reviewer-ds
- t154 Q 真停止盲验 → writer-ds3