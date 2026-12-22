# Blueprint 功能对齐 · 信息流版（取代 blueprint-feature-parity.md）

- 依据：docs/k3-core-design-review.md 核心结论（K3 复审 2026-12-22）；file:line 取自 blueprint-ref 各包 README + 本仓 viewer.html/assets。
- 定位：按**信息流**逐条对齐（内核侧 vs 我们 UI 两栏），不再按 widget 打勾。**本文档取代旧的 docs/blueprint-feature-parity.md**（旧表已过时：列的大部分 P0 缺口已在 p1–w11 落地，见 §4 关系说明）。

## 1. 概念模型（先立对的地基）

**当前 Blueprint = 自由蓝图（11-22 起，2.0.x）**，不是 V3 那套 helm/dock/run 三层树（V3 已在 host/README.md:16,21,25,28 撤了 start_nodes/assign_work/superagent/hand_back/工作台/集成）。

- 一张蓝图 = 一个文件夹；节点**全部平级**、只记「接在谁后面」（上一层=null 是根，最上排可多个根）；连线只表位置不表管辖（defaults/README.md:9）。
- 节点四种类型：普通 / 专家（记大师卡，plan 是系统自带大师卡）/ codex / claude-code（defaults/README.md:9）；用户只能建 通用/专家/外置 三种（canvas/README.md:13）。
- 状态六态：没开始/在做/等你/停了/交了 + 等节点（studio/README.md:43）；颜色符号字照后台 `状态`，界面不自猜（canvas/README.md:10）。
- **总管不是节点类型，是位置**：最上面一排第一个（defaults/README.md:21）；用户是唯一调度者，开始/暂停全手工，自动化 11-25 主动撤了（host/README.md:28）。

## 2. 信息流骨架（内核侧 vs 我们 UI）

> 「内核侧」= upstream studio/defaults 已在跑；「我们 UI」= 本仓 viewer.html/assets 有没有。行号为 blue print-ref README / 本仓文件。

| 信息流 | 内核侧（upstream 已在跑） | 我们 UI（viewer/assets） |
|---|---|---|
| 开场段（节点知道自己是谁/在哪/全局分工） | defaults/README.md:11,28（`看得到.js` 开场段：名字/类型/位置/项目夹/分工表/节点文件） | 无（对话面在 DSH 原生，我们 viewer-nav.js 只 BpvNav.openSession 导航） |
| 结构变了（下一轮开头插新分工表） | defaults/README.md:11 | 有：viewer.html:526 renderTree 重读重画（SSE/HTTP 后） |
| 开工/继续（用户点开始/暂停） | studio/README.md:23（动作 开始/暂停） | 有：viewer.html:1125 operate（卡上 node-toggle 启停，p10-cardbuttons 换肤） |
| 用户回了（回收件） | studio/README.md:30（动作 回收件）；defaults/README.md:11,19 | 有：viewer-inbox.js 原位收件箱（待回答橙/待确认浅黄两类） |
| 分工确认了（方案闭环：灰卡→确认→建节点不开工） | defaults/README.md:17；studio/README.md:24-26（改方案/确认方案/撤方案）；canvas/README.md:19（灰卡无插槽无开始钮拖不动） | 有：viewer-planreview.js 方案审核 |
| 缩略（每轮做完取最后说的第一段进分工表） | studio/README.md:16（树接口 `缩略` 字段）；defaults/README.md:15 | 有：砖上缩略照树 `缩略` 字段显示（k3 §5.4 建议核验单一事实源、删客户端自行推导） |
| 记忆（原话流水/项目记忆/用户这个人） | defaults/README.md:15,31（`~/.blueprint/流水/` + dreaming 整份重写）；studio/README.md:36-37（GET/POST /api/memory） | 需核验：viewer-media.js（T media 页）是否含记忆页（记忆页 11-27 内核已撤 defaults:15，只留 /api/memory 接口） |
| 快照（每轮开始前/停下 git 快照） | defaults/README.md:32（`快照.js`，~/.blueprint/快照/ 独立 git 库） | 无（纯内核侧，UI 不呈现） |
| 版本（每条会话一版，可切回） | studio/README.md:27（切版本）/32（版本们）；defaults/README.md:13 | 有：viewer.html 版本浮层（段三起版本浮层替代重启钮） |
| 收件箱（异步总线：自然停→待回复→回了续跑） | defaults/README.md:19,21；studio/README.md:16（收件们）；canvas/README.md:20（挂总管卡左侧、底边对齐、向上长） | 有：viewer-inbox.js（原位收件箱，随图纸平移缩放） |
| 对总管说（收件箱输入框→总 agent） | studio/README.md:28（动作 对总管说：图上无节点先开 plan 再送话） | **缺（Wave12 补）**：UI 未区分「对总管说」与「对节点说」（k3 §5.3） |
| 追问/问清（开工对齐 `提示词/原文/问清.md`） | defaults/README.md:11 引 `提示词/问清.md` | 无（DSH 原生会话内，UI 不呈现） |

## 3. 明确的「缺」（按优先级）

1. **对总管说**（Wave12 补）：内核 studio/README.md:28 有动作，我们 UI 无入口（收件箱输入框语义缺，且未与「对节点说」区分）。
2. **对话/介入阅读面**：DSH 原生（canvas/README.md:3 消费 `uiWorkspace.openSession()`；我们 viewer-nav.js 只 BpvNav.openSession 导航到宿主，不在 viewer 内做阅读面）。
3. **快照**：纯内核（defaults/README.md:32），无需 UI。
4. **记忆页**：内核 11-27 撤了（defaults/README.md:15），只留 /api/memory 接口（studio/README.md:36-37）；我们 viewer-media.js 是否覆盖需核验（若覆盖则列「有」，否则列「无/纯接口」）。

## 4. 与旧 blueprint-feature-parity.md 的关系

- 本文档**取代**旧 docs/blueprint-feature-parity.md（旧表按 widget 打勾、2026-12-21 已严重过时：列的 P0 缺口大部分已在 p1–p10/w2–w11 落地，docs/k3-core-design-review.md:8 已指认）。
- 不改旧文档头部（按任务书：可以只在新文档里注明淘汰旧表，本 §4 即声明）；后续决策以本文档信息流为准。

## 5. 注记

- 两代混淆纠正：V3 helm/dock/run 已撤（host/README.md:16,21,25,28），当前模型无 dock/run 之分；「总管」是位置非类型。
- 底座四样（记忆/工作空间/合并/全局技能，host/README.md:9）与框架块逐层查找（host/README.md:8）为内核侧，UI 只经 插槽页（viewer-slot.js）呈现可编辑层。
