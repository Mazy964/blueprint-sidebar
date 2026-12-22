# K3 讨论：Esc 停止的「选中」UX + 下一步清单（2026-12-22，只读，不 commit）

> 讨论人 k3-escux（即 review-k3core）。取证基线：上游本机副本 `C:/M_Date/ForFun/blueprint-ref/blueprint`（layout/canvas）；
> 线上包 `@wbohui123/blueprint-studio@2.0.10`；本仓 master（viewer.html + assets/31 模块）。

## 1. 上游「停止快捷键」语义取证

### 1.1 「选中」怎么定义 —— 不是 DOM，是宿主态 + 主视图回退

`当前停止目标`（上游 `packages/layout/停止快捷键.js:5-17`）：

```
const session = node ? node.session || node.nodeSession : sessionId;   // :14
if (!session || status?.get(session)?.running !== true) return null;  // :15
```

- 「选中」= 宿主 React 态 `node`（图纸上选中的节点文档），**没选节点时回退到主视图当前会话 `sessionId`**。
  上游测试直接钉死这条回退：`停止快捷键.test.js:29` —— 无 node 时返回 `nativeTarget('previous')`（主视图会话）。
- 运行闸：`status.get(session).running === true`，空闲不拦、原 Esc 照走。
- 外部 run 是另一条专路（`kind:'external-run'`，按图纸树 `带们.外部.在跑` 定位 + `running/kill` 请求，:9-12/:19-27）。
- 跨项目/空节点/座位选中一律 null（test.js:31-33），**绝不回退去停别的项目的会话**。

### 1.2 什么场景按 Esc 能停 —— enabled 闸

调用点（上游 `client.js:3344-3351`）：

```
enabled: workspaceVisible && !projectOpen && !globalPanel && !seatSelection && !entryBusy && !toolState.full[currentSession]
```

- `workspaceVisible = entryState === 'workspace'`（client.js:3085-3086）：图纸工作区可见。整页面状态（首页/项目窗/全局面板/座位选择/入口忙/工具全屏）一律禁用。
- **原则一句话：Esc 停止是「图纸面」的加速器，Esc 归当前可见面。**

### 1.3 上游怎么解决「点卡→进对话」与「Esc 停止」的冲突 —— 架构上根本没有这个冲突

这是本次讨论的关键发现：

1. **上游点卡不毁画布。** 点带 → `activate` → `select(id)` + `onSelect(id)`（canvas client.js:1152/:1177）→ 宿主 `onSelectNode: doc => { actions.selectBlueprintNode(doc); actions.setBlueprintOpen(true); }`（layout client.js:3318-3322）——对话开在**左窗**（`leftTab === "chat"` 等，client.js:3373-3378），画布仍是主背景。**两个面同时活着。**
2. **Esc 监听挂在常驻宿主 window 上**，由 layout 的 React effect 装一次（client.js:3349-3351），视图切换不销毁。
3. 所以上游「点卡之后按 Esc」照常停选中节点——甚至焦点在对话区也行：让路名单（停止快捷键.js:45）只排除 `.xterm,[data-terminal],iframe,select,[data-approval-key],[inert],.bp-help,.bpc-router`，**不排除 input/textarea**；可见浮层优先（:46-47）。
4. 上游也防 stale：主视图切会话时清掉旧节点选中（client.js:3361-3367「从会话列表换到别的会话：图纸上次选中的节点不再是当前的，清掉」）。
5. 一份 Esc 三个消费者，停止快捷键 window 捕获最先、有目标才消费（停止快捷键.js:50-51 注释「window 捕获先于图纸导航和原生的双 Esc；消费后只发这一份停止操作」）。**没目标就不消费**——对话面里 Esc 归原生（原生的双 Esc 打断）。

## 2. 我们的冲突定位：不是选中语义 bug，是 iframe 生命周期边界

实测链（复核无误）：band 点击 → `选节点`（viewer.html:1469-1503；未开会话先 POST 开对话 :1481-1487）→ postMessage open-session（:1491）→ host `uiWorkspace.openSession` → DSH 主视图切会话 → **右侧栏整块销毁（TabItem 全没、iframe 死）** → `viewer-escstop.js` 的 window keydown（:217）随 iframe 一起死。

对照上游：上游 Esc 监听在「永不销毁的宿主 window」上；我们的在「随导航销毁的 iframe window」上。**差异是架构的，不是选中判定的。** 我们实测 PASS 的路径（session-selected → `BpvNav.highlight` 给砖 `.sel` → Esc → 暂停）恰好等价于上游的 sessionId 回退语义（§1.1 test:29）。

## 3. 方案评审

### A. 不改（记边界）——**推荐**

- 对齐上游 gating 原则（§1.2）：Esc 归当前可见面。点卡后用户在 DSH 会话视图，Esc 归 DSH 原生面——上游在「非 workspace 整页面」同样禁用停止快捷键，性质相同。
- 我们现有 PASS 路径（切回 Blueprint 侧栏 → nav 高亮 → Esc 停当前会话节点）= 上游回退语义的忠实对应物。
- 零风险零改动。代价：与上游「对话开在左窗、画布活着、Esc 仍可停」的体验差一档——那是 iframe 侧栏架构的固有边界，不是 A 的错。

### B. 单击只选中不跳、双击/按钮进对话 —— 反对

- 上游单击 = 选中 + 开对话（canvas:1152/:1177 → layout:3318-3322），B 直接偏离上游单击语义。
- 打破 W11 已闭环的导航契约（docs/blueprint-b2lite-m2-api.md §4.1 openSession → session-selected → highlight），给主循环加一次点击。

### C. 点击后仍开对话但侧栏留在 —— 反对

- **修不了 Esc 可达性**：导航后键盘焦点在 DSH 主视图，击键根本到不了 iframe 的 window——侧栏活着也没用，除非用户先点回侧栏，而那时 A 已经能停。
- host 侧改造成本高、收益为零。上游也不这么做。

### D. 建议（A 之上的两项微对齐）

- **D1（做）**：把边界写成明文——在 README + `docs/design-errata-and-criteria-revisions.md` + p5-escstop 系列补一节：「Esc 停止是 Blueprint 图纸面的加速器；点卡进对话后 Esc 归 DSH 原生面；要停，切回侧栏（nav 高亮已在）按 Esc」。
- **D2（可选，~10 行）**：选中解析加 nav 回退，对齐上游 sessionId fallback——`assets/viewer-escstop.js` 的 `选中节点()`（:76-98）候选为 0 时：读 `BpvNav.state().session`，在 tree.nodes 里找唯一 `String(node.会话)===session` 的节点作单候选。
  - 收益：highlight DOM 竞态窗（renderTree → `重打高亮` 之间，viewer.html:1508-1513）里 Esc 仍可用。
  - 风险：隐式停止面变宽——必须保持既有 `可停()`（在做 + 普通/专家，:35-37）与「歧义不拦」两道闸；回退命中多节点时 return null。建议做了 D2 就必须同步更新 `docs/p5-escstop-design.md` §3.2 的选中解析口径。

**结论：采纳 A + D1；D2 按意愿做（不改也已上游对齐）。B、C 否决。**

## 4. 「剩下按 K3 的来」下一步清单

### 4.1 上次 Top5 核销（docs/k3-core-design-review.md §5）

| # | 项 | 状态 | 证据 |
|---|---|---|---|
| 1 | 设计主权/skin 回迁 | **用户裁决关闭**：皮肤保留 agent-teams 风，只补功能 | docs/blueprint-parity-modules-w12-coreflow.md:4 |
| 2 | F1 loadTree stale / F3 批量重读 | **已修**（Wave11 `208d6f8`） | w12-coreflow.md:19；viewer.html:580/:1135/:1149/:1161/:1174/:1496/:1599 守卫 |
| 3 | 收件箱分诊链 对总管说 | **已做**（W12） | assets/viewer-inboxtalk.js；docs/w12-inboxtalk-{design,review,verify}.md |
| 4 | 缩略单一事实源 | **已核验**：读内核字段 `节.缩略` | w12-coreflow.md:18（viewer.html:538） |
| 5 | 文档基线刷新 | **半成**：信息流 parity 已重列；旧 widget 表待标 supersede | docs/blueprint-parity-infoflow.md 已建；blueprint-feature-parity.md 未收官 |

### 4.2 剩余项（按优先级）

1. **P0 · 对话/介入阅读面 M1：最小 `viewer-convo.js`（新模块）** —— Top5 之后仅剩的核心闭环缺口（k3-core-design-review §3#1：看→答→说被劈成两个表面）。
   - **数据通道已存在且同仓有先例**：`GET /studio/api/history?session=<id>&要=对话`（studio index.js:5288 路由；:3401-3440 `要='对话'` 轻量载荷 + `页` 分页 + `首屏`）。仓内 `要=树`/`要=目录` 的消费手法照抄（assets/viewer-ops2.js:155、viewer-switcher.js:80）。
   - m2-api §3.3「不建议 viewer 用 history」的语境是**摘要需求**（已被缩略覆盖）；阅读面正是 history 的本职（官方左窗对话页通道，m2-api:87-89）。
   - **M1 最小口径建议**：只读；进入方式 = 砖/带双击或「看对话」入口（不动单击=进 DSH 对话的既有语义）；渲染 = 连续正文 + 轮尾（对齐 layout README:60 的阅读组织，砍掉过程组/材料/阶段线，那些留给 M2+）；「等你回答」金纸条单独标出（layout README:64 语义）；介入（说话）不做——仍走已有 对节点说/对总管说 + openSession 跳 DSH。
   - 风险：payload 体积与事件解析面 → 用 `要=对话` + 分页裁剪；会话刚开无流时服务端回 note（index.js:3417-3418），照实显示。
2. **P1 · Esc 边界 D1 落文档**（§3 D1；含 D2 可选实现，见 §3）。
3. **P1 · waves 模块真机回归清单**（k3-core-design-review §3#7）：27→31 个模块的 verify 以离线判据为主，缺一份真机勾选表。
4. **P2 · parity 文档收官**：`docs/blueprint-feature-parity.md` 标 supersede 或按 infoflow 口径重写，防止再拿过期表做决策。

---
只读讨论，未改任何仓库文件（本文件除外，不 commit）。