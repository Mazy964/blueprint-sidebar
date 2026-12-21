# P0 对齐 · Wave 5 模块化并行计划（2026-12-22）

延续 Wave1–4：分模块、一模块一 git 分支 + worktree、设计→写→查→验 顺序、并行、走后合并。
依据 docs/blueprint-feature-parity.md 剩余 P1/P2：外置节点完整版、media 页、外部 run 页、窄屏 header。

| 模块 | 分支 / worktree | 前端 | 后端 |
|---|---|---|---|
| **S 外置节点完整版** | `p6/extnode` · `..\Blueprint-Sidebar-p6-extnode` | `assets/viewer-extnode.js`：接 P2·J 的外置 v1（#node-type 追加外置 option）——补 外部模型/就绪灯 等（设计先取证 外部们 结构、上游 add 面板外置区）；无外部就绪时如实空 | 复用 GET ?加节点=1 的 外部们 / 平台 |
| **T media 页** | `p6/media` · `..\Blueprint-Sidebar-p6-media` | `assets/viewer-media.js`：大师 / 技能 / 软件 / 子代理 / API 页（上游 media 包；v1 范围/只读由设计定） | 设计定（可能是 studio 现成 读接口） |
| **U 外部 run 页** | `p6/extrun` · `..\Blueprint-Sidebar-p6-extrun` | `assets/viewer-extrun.js`：外部（codex/claude-code）run 的只读页（上游 外部run页.js / external-run API） | 设计定 |
| **V 窄屏 header 适配** | `p6/headerfit` · `..\Blueprint-Sidebar-p6-headerfit` | `assets/viewer-headerfit.js`：360px 视口下 header 溢出（F-N5-360：书钮 rect 378>360）→ CSS 注入（窄屏 wrap/紧凑），不动 viewer.html | 无 |

## v37 预备（master，四分支共享）
- viewer.html head 增 4 个 script 挂载点（defer；404 静默）：viewer-extnode.js / viewer-media.js / viewer-extrun.js / viewer-headerfit.js

## 流水线
每模块：设计（docs/p6-<模>-design.md）→ 写（assets 新文件）→ 查（review）→ 验（机械）→ 队长合并 → 部署 → 运行验。

## 之后（Wave 6 备选）
9 个上游插件（direct-write / experience-memory / experts / image-review / in-project / no-global-skills / system-guide / tactic-list / talk-reminder）、工具窗、Q 真停止盲验、workspace 残留清理。