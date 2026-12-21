# 皮肤对齐 · Wave 6 计划（2026-12-22）— 对齐 dsh-agent-teams 界面风格

用户：界面风格要和 https://github.com/NanmiCoder/dsh-agent-teams 一致；现在画布是一块大白布，太丑；把能借鉴的都借过来。
参考仓库已 clone 到 C:\M_Date\ForFun\dsh-agent-teams-ref（含 README / src/client/ThemeTokens.module.css / ActivityPanel.module.css / showcase.png）。
它的风格：**Porcelain Mist Glass**（浅，冰雾渐变+玻璃卡）与 **Deep Frost Slate**（深）。
我们的 --at-* token 已镜像自它（33/36；缺 --at-border-focus / --at-shadow-hero / --at-shadow-hover / --at-surface-hero）。

已知问题：viewer v25 `#viewport > .bpc { --skin-surface: var(--at-canvas-paper, #ffffff) }` 把画布纸面**恒浅**
（注释：砖块墨色是浅底设计）→ DSH 深色主题下 = 黑顶 + **一块大白布**。--at-canvas-bg 是主题感知的（深浅两套），没用上。
canvas.css 的 :scope 自带 --surface:#FFFFFF 等；--skin-* 变量在画布未定义（官方 人文夜间适配.css 依赖 layout 皮肤系统，不能直接借）。

| 模块 | 分支 / worktree | 前端 | 说明 |
|---|---|---|---|
| **W 画布主题化** | `p7/canvasskin` · `..\Blueprint-Sidebar-p7-canvasskin` | `assets/viewer-canvasskin.js` | 去掉恒浅白布：画布背景跟 DSH 主题（浅→Porcelain Mist 渐变 / 深→Deep Frost Slate 深底玻璃感），砖块在深色下仍可读；设计取证 canvas.css 颜色变量与可覆盖面 |
| **X Hero KPI 条** | `p7/hero` · `..\Blueprint-Sidebar-p7-hero` | `assets/viewer-hero.js` | 借 dsh-agent-teams 的 Hero KPI 4 卡 + 玻璃卡风格 → 蓝图版统计（节点进度 已交/在做/等你/停/没开始 等，可含项目名）；位置/内容由设计定 |
| **Y 玻璃质感补齐** | `p7/glass` · `..\Blueprint-Sidebar-p7-glass` | `assets/viewer-glass.js` | 补 4 个缺的 --at token；对齐 ThemeTokens.module.css；dialog/面板/控件 glass 一致性（圆角、阴影、focus 环） |

## v38 预备（master，三分支共享）
- viewer.html head 增 3 个 script 挂载点（defer；404 静默）：viewer-canvasskin.js / viewer-hero.js / viewer-glass.js

## 流水线
每模块：设计（docs/p7-<模>-design.md）→ 写 → 查 → 验 → 队长合并 → 部署 → 截图运行验。

## 硬约束
- 深色/浅色主题都要对（用户系统当前深色）；砖块/文字可读性要有实测（对比度/截图）。
- 不动既有功能行为（只换皮）。