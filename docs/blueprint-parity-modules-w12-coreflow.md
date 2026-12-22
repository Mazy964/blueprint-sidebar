# Wave 12 · 功能补齐（K3 核心复审后的功能 only；皮肤不动）

K3 复审（docs/k3-core-design-review.md）：两代混淆（V3 helm/dock/run 已废）；核心=信息流；我们缺「对总管说」分诊链等。
用户：UI 皮肤是 UI 皮肤，功能是功能 → 皮肤保留（agent-teams 风），只补功能。

## 模块
| 模块 | 文件 | 内容 |
|---|---|---|
| **N 对总管说** | assets/viewer-inboxtalk.js（新） | 收件箱坞下方加输入框（「对总管说…」）→ 平台操作({动作:'对总管说',话}) → 回 {编号,会话} → loadTree + 状态。契约：平台入口.js:763-771（无节点先开 plan；无会话先开对话；自动选总管=最上排第一）。与「对节点说」（顶栏）区分。 |
| **I 信息流 parity** | docs/blueprint-parity-infoflow.md（新） | 按 K3 信息流重列 parity：开场段/结构变了/用户回了/缩略/记忆/快照/版本…… 两栏「内核已在跑 vs UI 缺」；纠正两代混淆（V3 已废）与过时 parity 表。 |

## v42 挂载
- viewer.html: viewer-inboxtalk.js + viewer-coreflowinfo.js（预留）

## 真相锚（已核）
- `对总管说` handler：平台入口.js:763-771，payload {动作:'对总管说', 话} → {编号,会话}
- 我们的 viewer-inbox.js 无 input/textarea → 缺（grep 0）
- 缩略：viewer.html:538 读内核树字段 节.缩略 ✓
- F1/F3 已在 Wave11 修（208d6f8）