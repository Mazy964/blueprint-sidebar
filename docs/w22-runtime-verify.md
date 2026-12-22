# W22 运行验 — 彻底分开：DSH workspaceRegistry 不再登记我方项目

- 合并 dd67ed4（p22/detach）→ install.ps1 → 从 `~/.dsh/storages/workspace.json` 的 tables.workspaces 删掉 `cc72b2a4-…`（新路径 测试项目；备份 workspace.json.bak-w22-20261222）→ 重启（GUI 63016）

## 重启后实测
- 左侧工作区：只剩「Blueprint-Sidebar」+ 旧路径「测试项目」（tooltip 显示 …\Documents\Blueprint\项目\测试项目）；新路径条目没有回来
- workspace.json：14 条，path 含 Blueprint-Sidebar 的只有本仓那条 → 我们的新项目条目已删且不再登记
- viewer：`getProject()` = 新路径，`n=6`，`/bp-studio/api/history` 200
- 上游 `/studio/api/history?要=目录` 项目们 = [`…\Documents\Blueprint\项目\测试项目`, `…cm911`] → **我们新路径不在了**

## 仍共享（DSH 宿主层，未动）
- `~/.dsh/sessions`：DSH 自己的会话存储（同一 DSH 进程内共用；彻底拆需另开 DSH 实例/DSH_HOME）