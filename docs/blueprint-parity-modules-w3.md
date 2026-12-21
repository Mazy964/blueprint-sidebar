# P0 对齐 · Wave 3 模块化并行计划（2026-12-21）

延续 Wave1/2：分模块（前后端）、一模块一 git 分支 + worktree、设计→写→查→验 顺序、并行、走后合并。
依据 docs/blueprint-feature-parity.md P1 列表（横竖切换、蓝图切换下拉全套、模板、使用说明）。

| 模块 | 分支 / worktree | 前端 | 后端 |
|---|---|---|---|
| **K 方向切换** | `p3/direction` · `..\Blueprint-Sidebar-p3-direction` | `assets/viewer-direction.js`：工具条横/竖钮（上游 .bpc-direction，记 localStorage）→ 排台树 规格.方向 | 无（前端算） |
| **L 蓝图切换下拉** | `p3/switcher` · `..\Blueprint-Sidebar-p3-switcher` | `assets/viewer-switcher.js`：点击当前蓝图 → 下拉：搜索 / 行（名字+路径+状态点）/ …（重命名）|删除| / ＋从零开始 / ＋继承项目 | 复用 studio: project-name、project.trash(rpc, requestId)、project、project/open-folder |
| **M 模板** | `p3/template` · `..\Blueprint-Sidebar-p3-template` | `assets/viewer-template.js`：加节点面板的「模板」行（用模板 {动作:'用模板',名}）、「存成模板」{动作:'存成模板',编号,名,一句}；GET ?加节点=1 的 模板们 | 复用平台 |
| **N 使用说明** | `p3/guide` · `..\Blueprint-Sidebar-p3-guide` | `assets/viewer-guide.js`：顶栏 书本图标 → 三页使用说明（上游文案/结构对齐侧栏版） | 无（静态内容） |

## v35 预备（master，四分支共享）
- viewer.html head 增 4 个 script 挂载点（defer；404 静默）：viewer-direction.js / viewer-switcher.js / viewer-template.js / viewer-guide.js
- 沿用 BpvHost（getTree/getProject/平台操作/loadTree/status）与 bpv-frame；无新共享改动

## 流水线
每模块：设计（docs/p3-<模>-design.md 到本分支）→ 写（assets 新文件）→ 查（review）→ 验（机械）→ 队长合并 → 部署 → 运行验。

## 之后（Wave 4 备选）
插槽、折叠、继承上下文、Esc 停止快捷键、外置节点类型完整版、media 页、外部 run 页、9 插件；Wave2 LOW 顺修批。