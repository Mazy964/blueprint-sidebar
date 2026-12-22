# P10·T 工具窗 ×4 对齐可行性设计（docs only，结论=不做）

- 设计人：reviewer-ds；日期：2026-12-22；仓库 master（d43b2a8）。
- 上游：C:\M_Date\ForFun\blueprint-ref\blueprint\packages\layout\工具窗口.js + client.js（编译产物）；README。行号均为 clone 源。

## 0. 结论一页

上游 4 个工具窗（terminal / changes-review / browser / files）**内容全是 DSH 原生页面**，Blueprint 只做几何管理（位置/尺寸/拖动/缩放/吸附）+ 工具栏开关，页面/会话/资源生命周期「继续归 dsh」（工具窗口.js:1、client.js:6972）。内容挂载走 layout 的插件宿主能力 `ctx.slots` / `ctx.uiWorkspace` / `sidebar.openTab` / `sidebar.openResource` / `dsh-resource://` 地址——**这些是整页接管插件的宿主上下文，我们的右侧栏 iframe 没有**。

**判定：v1 不做窗口框架，如实列缺。** 我们 iframe 无宿主 slot/原生 terminal/browser/file-tree 组件，无法在 viewer 内嵌这 4 种窗；硬做几何浮窗只能装空壳/外部链接，价值低且不诚实。已有 modules 已是 files / changes-review 的近似替代（viewer-files 文件廊、viewer-extrun 外部执行记录、window.open 外部浏览器）。

## 1. 上游取证

### 1.1 工具窗口.js = 纯几何（无内容）
- 只导出 读取/约束/默认/调节/创建拖动 5 个函数：x/y/w/h 几何、min 320×160、gap 8、8 边缩放、吸附（工具窗口.js:2-87）。
- 首行注释定调：「工具窗只保存几何；原生页面、会话持有和资源清理仍归 dsh。」

### 1.2 渲染与内容来源（client.js）
- 4 窗清单（client.js:6972-6977）：`{kind:terminal,label:终端}` / `{kind:changes-review,label:变更}` / `{kind:browser,label:浏览器}` / `{kind:files,label:文件夹}`，各带图标。
- 挂载：`BlueprintNativeTabSlot`（client.js:6838/:7360/:7372）把 DSH 原生 tab/slot 塞进工具窗格；`ctx.slots.entries('rightbar.session')` 找原生组件（:7217）。
- 内容地址（各自来源）：
  - terminal = DSH 原生终端（`.xterm` / `[data-terminal]`，client.js:2505/:11319 终端字号 token）——宿主组件。
  - changes-review = `dsh-resource://changes-review/session/<id>/<seq>/<turn>`（client.js:7015）——DSH 原生「变更」资源页（按会话/轮次列文件改动）。
  - browser = `sidebar.openTab('browser', {params:{url}})`（client.js:8329）——DSH 内置浏览器页签。
  - files = `sidebar.openResource(...)`（client.js:8335）——DSH 原生文件预览/树。
- 开关：工具栏.js 管显隐；几何存 localStorage `TOOL_WINDOW_KEY`（client.js:7130）。

## 2. 我们的可行性（逐项）

我们 = 右侧栏 iframe（/blueprint-view/），只有 /studio/api/* 后端 + postMessage（BpvNav.openSession 会话导航）；**无 ctx.slots / ctx.uiWorkspace / sidebar.openTab / sidebar.openResource / 原生 terminal/browser/file-tree 组件**。

| 窗 | 上游内容 | 我们能否 | 已有近似 |
|---|---|---|---|
| terminal | DSH 原生终端 | ✗ 不可嵌入（宿主组件，无 ctx） | 无；系统级外部终端可 open 但非 DSH 会话 |
| changes-review | DSH 原生「变更」资源页（按会话/轮次列文件改动） | ✗ 不可嵌入（dsh-resource:// 需 openResource） | viewer-extrun.js「执行过程」+ viewer-files.js 产物（近似） |
| browser | DSH 内置浏览器页签 | ✗ 不可嵌入；✓ 能 window.open(url) 开系统浏览器 | viewer-files.js url 卡已 window.open |
| files | DSH 原生文件树/预览 | ✗ 不可嵌入；✓ 已有 viewer-files.js 文件廊（materials/material-preview/artifact-open 复用 studio） | viewer-files.js（16:9 卡 + 预览 + 打开/定位） |

- 几何框架（拖动/8 边缩放/吸附/几何保存）技术上可做（纯前端浮窗），但**没有可装的原生内容 → 空壳无意义**。

## 3. v1 范围（判定）

**不做窗口框架。** 理由：① 4 窗内容都依赖 DSH 宿主 slot/原生组件，iframe 拿不到，硬做=空壳+外部链接，价值低；② 已有 viewer-files / viewer-extrun / window.open 已是 files / changes-review / browser 的诚实近似；③ 几何管理虽是纯前端可做，但无内容可装，属伪需求。

- 如实列缺：terminal（DSH 原生终端）与 changes-review（原生变更页）无近似、做不到；browser 只 window.open 外链（无内置页）；files 已由 viewer-files 覆盖（非原生树，是 studio materials 汇总）。

## 4. 若做（可选，低优先）

- 唯一诚实的最小值：顶栏一枚「工具」入口 → 列 4 项，每项只做「外部/近似打开」：browser→window.open 输入 URL；files→调 viewer-files 的 open；changes-review→调 viewer-extrun 的 open(该节点)；terminal→status 提示「DSH 原生终端不在右侧栏，请用宿主终端」。不建浮窗几何/吸附/持久化。
- 但该项价值低、无用户诉求佐证，建议**不立项**，把 wave 资源留给更实际的 9 插件 / Q Esc 真停止。

## 5. 结论

- 工具窗 ×4 = DSH 原生页面 + Blueprint 只排几何；我们 iframe 无宿主 slot/原生组件 → **v1 不做，如实列缺**。files/changes-review/browser 已有 modules 近似；terminal 无近似。设计档到此为止，无写/查/验环节。
