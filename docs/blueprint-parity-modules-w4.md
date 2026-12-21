# P0 对齐 · Wave 4 模块化并行计划（2026-12-21）

延续 Wave1–3：分模块、一模块一 git 分支 + worktree、设计→写→查→验 顺序、并行、走后合并。
依据 docs/blueprint-feature-parity.md P1 剩余：折叠、继承上下文、Esc 停止快捷键、插槽。

| 模块 | 分支 / worktree | 前端 | 后端 |
|---|---|---|---|
| **O 折叠** | `p5/collapse` · `..\Blueprint-Sidebar-p5-collapse` | `assets/viewer-collapse.js`：子树折叠（上游 MirrorRender 折叠面取证）——卡上折叠钮/折叠后隐藏后代与连线；折叠态本机记 | 无（前端） |
| **P 继承上下文** | `p5/inherit` · `..\Blueprint-Sidebar-p5-inherit` | `assets/viewer-inherit.js`：加节点表单增「继承上下文」勾选；POST 加节点 带 `继承上下文:true`（仅 上一层 非空且非外部类型时显示） | 复用 平台 加节点（工作室 继承上下文:true → 分叉上一层最后一轮会话，返回 {编号,继承了}） |
| **Q Esc 停止** | `p5/escstop` · `..\Blueprint-Sidebar-p5-escstop` | `assets/viewer-escstop.js`：Esc 单次 → 停止当前选中的运行节点（上游 layout 停止快捷键.js）；弹窗/对话框/输入法优先不拦 | 复用 平台 暂停 {编号} |
| **R 插槽** | `p5/slot` · `..\Blueprint-Sidebar-p5-slot` | `assets/viewer-slot.js`：节点砖扳手 → 插槽页（上游 canvas 扳手/插槽取证；v1 做到能看/能做什么由设计定） | 设计定 |

## v36 预备（master，四分支共享）
- viewer.html head 增 4 个 script 挂载点（defer；404 静默）：viewer-collapse.js / viewer-inherit.js / viewer-escstop.js / viewer-slot.js
- 沿用 BpvHost（getTree/getProject/平台操作/loadTree/status）+ bpv-frame；无新共享改动（设计如需最小接线写明）

## 流水线
每模块：设计（docs/p5-<模>-design.md）→ 写（assets 新文件）→ 查（review）→ 验（机械）→ 队长合并 → 部署 → 运行验。

## 之后（Wave 5 备选）
media 页（大师/技能/软件/子代理/API）、外部 run 页、外置节点类型完整版（外部模型/就绪灯）、9 插件；360px header、workspace 残留清理。