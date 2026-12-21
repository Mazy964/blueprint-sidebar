# docs 索引

开发全档案（按用途分组，新 → 旧）。所有报告为当时的快照；行号以当时版本为准。

## 授权与基础
- `blueprint-b2lite-mandate.md` — 用户授权基线 + 硬约束（逻辑架构不可动，其余皆可改）
- `blueprint-facts.md` — DSH 0.3 slots / 路由 / canvas 事实考证
- `blueprint-arch-A.md` / `blueprint-standalone-options.md` / `blueprint-verdict.md` — 早期架构评审（**已否决**：主区/整页接管路线；仅存档）

## 审计 / 代码审查（写完必审的闸门记录）
- `blueprint-b2lite-audit.md` — v19 加固审计（1 高 5 中 10 低）
- `blueprint-b2lite-fix-map.md` — 审计项修复对照
- `blueprint-b2lite-review-1221.md` — 12-21 热修评审（F1-F6）
- `blueprint-b2lite-review-ops.md` — t2 节点操作代码审查（PASS）
- `blueprint-b2lite-review-modules.md` — 三模块分支审查门（t6 打回 → t10 复审 PASS）
- `blueprint-b2lite-review-m2.md` — M2 合并门（PASS）

## API 取证（源码行号级）
- `blueprint-b2lite-node-api.md` — 加节点：POST /studio/api/platform {动作:'加节点', 名字}
- `blueprint-b2lite-ops-api.md` — 节点操作全量（启停/标记/删除/版本/换类型/接入/onSelect）
- `blueprint-b2lite-m2-api.md` — M2 对话体验（缩略/开对话即读/对节点说/高亮重打）
- `blueprint-b2lite-thinking-effort.md` — 思考强度闸门（模型.js:26）+ 三通道 + P0 实测

## 验证操作卡（用户验收用）
- `blueprint-b2lite-verify.md` — v19 首验指引
- `blueprint-b2lite-verify-1221.md` — v22 复验（含重启判定）
- `blueprint-b2lite-verify-node.md` — 加节点里程碑（操作卡 + 6 组判读）
- `blueprint-b2lite-verify-ops.md` — 节点操作 + UI 换装（操作卡 v5）
- `blueprint-b2lite-verify-m2.md` — M2 对话体验（操作卡 v6）
- `blueprint-b2lite-runtime-verify.md` — M1 运行时盲验（UIA 通道；①ops2 挂载 ②开会话导航 PASS ③主题 FAIL→已修 ④高亮链→M2 已修）
- `blueprint-b2lite-acceptance-1221.md` — 节点交互里程碑验收记录（PASS）
