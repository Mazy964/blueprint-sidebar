# P0 对齐 · Wave 2 模块化并行计划（2026-12-21）

延续 Wave 1 做法（用户指令）：分模块（前后端）、一模块一 git 分支 + worktree 并行、每模块 设计→写→查→验 顺序、走后合并。
依据 docs/blueprint-feature-parity.md 的 P0 剩余缺口。

| 模块 | 分支 / worktree | 前端（viewer 页内） | 后端 |
|---|---|---|---|
| **H 空图首页** | `p2/home` · `..\Blueprint-Sidebar-p2-home` | `assets/viewer-home.js`：空画布时回到上游首页（神经网络背景/大标题/一行中文/最近三个项目），第一个节点建好就消失；onNeedProject 流 | 复用 /blueprint-view/api/projects（最近项目）＋平台；无 index.js 改动 |
| **I 收件箱原位** | `p2/inbox` · `..\Blueprint-Sidebar-p2-inbox` | `assets/viewer-inbox.js`：待你收件（收件们）挂在总管卡左侧、向上长、随缩放；表头「等你 N 件」；行点击进那个节点对话 | 无（树里 收件们 已在） |
| **J 加号体系** | `p2/addplus` · `..\Blueprint-Sidebar-p2-addplus` | `assets/viewer-addplus.js`：空图大加号 / 根排加号 / 卡下小加号 → 打开加节点面板（复用现有加节点表单入口）＋设计外置类型(codex/claude-code)入口的最小可行 | 平台读 加节点选项（若需要） |
| **F 文件廊** | `p2/files` · `..\Blueprint-Sidebar-p2-files` | `assets/viewer-files.js`：文件廊 16:9 卡片列表 + 预览入口（上游 files 包对齐） | 可能需要 index.js 新路由（文件列表）→ 设计定 |

## v34 预备（master，四分支共享）
- viewer.html head 增 4 个 script 挂载点（defer；404 静默）：viewer-home.js / viewer-inbox.js / viewer-addplus.js / viewer-files.js
- 沿用 v33 的 BpvHost（getTree/getProject/平台操作/loadTree/status）与 bpv-frame 事件；无新共享改动（设计如需要，写最小接线点，合并时队长处理）

## 流水线
每模块：**设计**（docs/p2-<模>-design.md 到本模块分支）→ **写**（assets 新文件 commit 本分支）→ **查**（code review, docs/p2-<模>-review.md）→ **验**（机械验证 docs/p2-<模>-verify.md）→ 全过后队长合并 → 部署 → UIA 实机验证。

## 之后（Wave 3 备选）
外置节点类型完整版、横竖切换、蓝图切换下拉全套、模板、插槽、折叠、继承上下文、使用说明、media 页、9 插件…