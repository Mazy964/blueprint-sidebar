# Esc 停止的边界（W13·E D1）

> 依据：`docs/k3-escux-discussion.md` §1.3 / §2 / §3 D1–D2。当前树 p13/convo；行号 = t175 写入时。
> 一句话：**Esc 停止是 Blueprint 图纸面的加速器；Esc 归当前可见面。**

## 1. 何时有效 —— Blueprint viewer 可见、焦点在 viewer 里

`assets/viewer-escstop.js` 的 keydown capture 注册在 **viewer iframe 自己的 window** 上（`:229`），挂载点 `viewer.html:117`。因此只有在 Blueprint 侧栏标签的 viewer iframe 活着、且键盘焦点在该文档里时，它才收得到 Esc。

收到 Esc 后，除输入/浮层/拖拽/IME 等既有守卫外，目标是：

- **有 `.sel` 选中**：`#stage .nbrick.sel[data-brick]` ∪ `#stage .band[aria-pressed="true"]` 的最近砖（`选中候选`, `viewer-escstop.js:51-74`）。常规链：band 点击 → `选节点` → postMessage open-session → 宿主 `session-selected` → `BpvNav.highlight(session)` 给同会话砖加 `.sel/.selband`（`viewer-nav.js:62-78`、`:86-89`；`viewer.html:1508-1513` 重画后重打高亮）。恰 1 候选 → 候选。
- **候选 0 的 D2 回退**：见 §3；`BpvNav.state().session` 唯一匹配 → 候选。
- **候选 >1**：仍只用 `BpvNav.state().session` 仲裁；不唯一 → null（不拦）。
- 回退/仲裁后的候选还要过 `可停(node)`：`状态==='在做' && (类型==='普通'||类型==='专家')`（`:36-38`；onKey `:184-185`，只读目标 `:208-209`）。

命中才 `preventDefault + stopImmediatePropagation` 并 POST 暂停（`viewer-escstop.js:169-193`）。空闲 / 外部类型 / 歧义 / 输入态 → 不消费，Esc 归原有消费者。

## 2. 何时不适用 —— 点卡进对话的 iframe 生命周期边界

band 点击 → viewer `选节点`（`viewer.html:1469-1503`）→ `window.parent.postMessage({type:'open-session',…})`（`:1491`）→ 宿主收消息后 `ws.openSession(session)`（`client.js:249-256`）→ DSH 主视图切去该会话。

此时 **Blueprint 右侧栏关闭 / iframe 被销毁**，焦点在 DSH 对话区；`viewer-escstop.js` 的 window keydown 监听（`:229`）随 iframe 文档一起消失。**对话里的 Esc 归 DSH 原生面，不是 viewer 的停止快捷键。** 这不是选中语义 bug，是「监听器挂在可销毁 iframe window」与上游「挂在常驻宿主 window」的架构差异（k3-escux-discussion §2）。

要停：**切回 Blueprint 侧栏**（重开标签）→ 宿主 session-selected / hello 补发 → `BpvNav.highlight` 高亮当前会话砖；若高亮 DOM 还没重画（竞态窗）则走 D2 回退；再按 Esc。

## 3. D2 回退（W13·E 已采纳，可选的上游对齐）

位置：`assets/viewer-escstop.js` `选中节点()` `:96-110`。

- 候选恰 1 → 仍直接返回；候选 >1 → 仍走原「`BpvNav.state().session` 仲裁」；**只有候选为 0** 才进入新回退。
- 回退：`视图会话()`（`:77-85`，读 `BpvNav.state().session`，空 → null）→ `同会话唯一(tree.nodes, s)`（`:87-93`）按 `String(node.会话 ?? '') === session` 扫描整棵 `tree.nodes`；恰 1 → 候选，0/多 → null。
- **两闸不动**：`可停()` 仍在 onKey `:185` / 只读目标 `:209` 执行（回退只给候选，不直接停）；多候选仲裁仍歧义 → null，回退结果多个同会话节点也 null → 不拦。
- 收益：`renderTree` → `重打高亮()`（`viewer.html:1508-1513`）之间 `.sel` 尚未重画的 DOM 竞态窗里 Esc 仍可停。
- 取舍：无 `.sel` 时也会按 nav session 隐式命中，停止面略变宽；靠 `可停` + 歧义不拦 两闸兜底。设计口径已同步 `docs/p5-escstop-design.md` §2.1/§3.2。
- 依据：k3-escux-discussion §3 D2（上游 sessionId fallback 的对应物，见其 §1.1）。

## 4. 上游为什么没有这个冲突

- 上游点卡**不毁画布**：点带 → select + onSelect → `setBlueprintOpen(true)`，对话开在**左窗**，画布仍是主背景（k3 §1.3；layout client.js:3318-3322、3373-3378）。
- 上游 Esc 监听挂在**常驻宿主 window**（layout React effect 装一次，client.js:3349-3351），视图切换不销毁；焦点在对话区也收得到，所以点卡后 Esc 照常停选中节点。
- 我们的 viewer 是 iframe、右侧栏标签关闭即销毁，只在 viewer 可见时能收到 Esc。这是对上游「Esc 归当前可见面」gating 原则（k3 §1.2）的如实对应。

## 5. 证据与验证

- `assets/viewer-escstop.js` node --check exit0；D2 VM 6 组 PASS：fallback 停唯一在做节点、可停闸拦 idle/外部、同会话两节点歧义不拦、单候选优先、多候选仍走原仲裁、无会话/no BpvNav → null。
- 上游理由/行号取证详见 `docs/k3-escux-discussion.md` 与 `docs/p5-escstop-design.md` §3.2。
