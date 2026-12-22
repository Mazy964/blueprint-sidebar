# W25 · 原版彻底清理 → 重装 → 启用成功（duplicate /studio 解决）

## 清理（备份 *.bak-w25-clean）
- package.json：删 dependency `@wbohui123/blueprint`、bundles 删本条（→27）
- cordis.patch.yml：删我们 W20 的 9 条 override（blueprint-studio/preset-blueprint/blueprint-canvas/blueprint-brand/blueprint-files/blueprint-media-page/blueprint-platform/blueprint-media/ui-layout），保留 insert blueprint-sidebar-entry
- 删 node_modules/@wbohui123（10 包：blueprint + brand/canvas/defaults/files/host/layout/media/platform/studio）
- 未动：pnpm-workspace.yaml（版本白名单）

## 清理后验证
- 重启 → `/studio/` **404**（原版没了）、`/bp-studio/` 401、`/blueprint-view/` 401

## 重装（DSH 插件页 UI）
- 插件 → 添加插件 → 安装第三方插件 → 输入 `@wbohui123/blueprint` → 安装 → **已安装 2.0.10**
- 点「立即启用」→ 插件操作日志：`stage enable enabled true … phase settled application applied changed true`（**无失败**，以前一直 failed operation-error）
- 启用后界面短暂白屏（`dsh-better-sidebarRight: no session…`）→ 重启 DSH → 冷启动界面正常，左侧栏多出「Blueprint」入口

## 冷启动后实测（GUI 57788）
- `/studio/api/history?要=目录` → 200（proj=2）；`/bp-studio/api/history?要=目录` → 200
- viewer：iframe 在，n=6，状态 N5:等你 N0:停了 N1:等你 N2:停了 N3:等你 N4:等你（同前）
- bundles 28 含 @wbohui123/blueprint；node_modules @wbohui123 10 包在
- cordis.patch.yml 现在只剩 comment + insert blueprint-sidebar-entry（无上游 override）

## 结论
- duplicate 的根因是**残留**：W20 的 9 条 cordis override + 旧 node_modules 残余；彻底清+重装后，热启用一次过。
- 我们的 `/bp-studio` 与上游 `/studio` 并存正常（200/200），viewer n=6 不受影响。
- 热启用后 client 可能短暂白屏（better-sidebar 报 no session），重启一次即恢复。