# P0 对齐 · 模块化并行计划（Wave 1，2026-12-21）

依据：docs/blueprint-feature-parity.md（上游 Blueprint 2.0 功能拆解，未对齐结论）。
做法（用户 2026-12-21 指令）：**先分模块（分前后端），一个模块一个 git 分支 + worktree 并行开发，走后合并；每模块内部 设计 → 写 → 查 → 验 顺序执行。**

## Wave 1（三个「魂」模块，并行）

| 模块 | 分支 / worktree | 前端（viewer 页内） | 后端（index.js / studio API） |
|---|---|---|---|
| **Q 问题问卷** pending-interaction | `p1/questionnaire` · `..\Blueprint-Sidebar-p1-questionnaire` | `assets/viewer-questionnaire.js`（新文件）：接 SSE `blueprint.ask` / `blueprint.ask_done` → 问卷卡（选项/多选/分页/文本）→ 提交 | 复用 studio：`POST /studio/api/rpc {method:'respond', rpcId, value:{answer}}`、`{cancel:true}`；`attention.seen`；**无需改 index.js** |
| **P 方案审核** | `p1/plan-review` · `..\Blueprint-Sidebar-p1-plan-review` | `assets/viewer-planreview.js`（新文件）：灰卡（方案节点）的审核条：确认 / 不要 / ＋新增一项 / 改 → 提交 | 复用 studio：`POST /studio/api/platform` 动作 `确认方案` `撤方案` `改方案`（改＝整份 节点们） |
| **G 拖节点** | `p1/drag` · `..\Blueprint-Sidebar-p1-drag` | `assets/viewer-drag.js`（新文件）：drag 节点到另一张卡上（挪到它后面）/ 根排（成根）/ 同排之间（排序）→ POST | 复用 studio：`{动作:'挪节点', 编号, 上一层, 序?}` |

## 集成预备（v33，已在 master，三分支共享）
- viewer.html head 已预留三个 script 挂载点（defer；404 静默）：`viewer-questionnaire.js` / `viewer-planreview.js` / `viewer-drag.js`
- SSE 每帧派发：`window.dispatchEvent(new CustomEvent('bpv-frame', { detail: frame }))`（模块 `window.addEventListener('bpv-frame', e => e.detail)` 收）
- 模块宿主接口：`window.BpvHost = { getTree(), getProject(), 平台操作(body), loadTree(path), status(text,tone) }`
- 于是 **三个模块都是纯新增 assets 文件，不用改 viewer.html / index.js → 无冲突**；设计如确需共享文件改动，必须在设计里写明最小接线点，并由该模块 writer 在分支里改，合并时队长处理。

## 流水线（每模块 4 关，顺序）
1. **设计**（设计员：读上游源码取证 → 写 docs/p1-<模>-design.md 到本模块 worktree：上游行为、接口契约、UI 形态、接线、验收判据）
2. **写**（writer：只动本模块 worktree 的新 assets 文件（+设计允许的最小接线）；commit 到本模块分支）
3. **查**（reviewer：对 diff 代码审查，契约/架构红线/边界；blocker→打回）
4. **验**（executor：机械验证 — node --check / 内联编译 / 契约字段对照 / 验收步骤卡，产出 docs/p1-<模>-verify.md）
5. 全过后：队长合并 master → 部署 local-plugins → UIA 实机验证（下一轮打开）

## 硬约束（沿用）
- 架构红线不动：右栏标签 → iframe /blueprint-view/ → viewer（台树+排台树+MirrorRender）→ studio API；三层隔离。
- 只有 assets 新文件（可能 + 设计允许的共享最小接线）；不跑 pnpm；Electron 原生 dialog 哑（页内元素）。
- 用完即还（无新增常驻定时器/连接；SSE 复用既有 bpv-frame 事件，不另开 EventSource）
- 设计判据要写「怎么验」（能盲验的姿势：UIA 文档树 / DOM 状态 / 截图）。

## 不在本轮（Wave 2 备选）
加号体系+外置节点类型、收件箱原位、空图首页/onNeedProject、文件廊、横竖切换、蓝图切换下拉全套、模板、插槽、折叠……