# W21 运行验 — 数据分开（数据根 / 项目根）

- 合并 e0e2e30（p21/dataroot）→ install.ps1（部署副本 defaults 已含 blueprint-sidebar）
- 迁移：`~/.dsh/blueprint` → `~/.dsh/blueprint-sidebar`（助理/助理会话.json 一并）；写新 `项目存储.json`：defaultRoot/roots = `C:\Users\Ma Ziyu\Documents\Blueprint-Sidebar\项目`；复制 `…\Blueprint\项目\测试项目` → `…\Blueprint-Sidebar\项目\测试项目`（信息.db 在）
- 重启 → 新 GUI 63945 → Blueprint tab → n=6

## 重启后实测
- `BpvHost.getProject()` → `C:\Users\Ma Ziyu\Documents\Blueprint-Sidebar\项目\测试项目`（**新路径**）
- `/bp-studio/api/history?…要=树` → 200；n=6
- 会话：`/bp-studio/api/history?session=<N5 会话>&要=对话` → 200（cwd 变了 id 仍解析）

## 残留共享（如实）
- 上游 `/studio/api/history?要=目录` 的 `项目们` 仍列出我们的新路径（还有旧路径、cm911）—— 因为 DSH `workspaceRegistry` 是共享的（我们 studio 把新项目登记成了 workspace → 左侧工作区多了第二个「测试项目」条目）
- DSH `~/.dsh/sessions` 仍是 DSH 的、两边共用存储（按 id 找得到）
- 数据文件本身已分开：`~/.dsh/blueprint-sidebar`+新项目根 vs 上游 `~/.dsh/blueprint`+旧项目根