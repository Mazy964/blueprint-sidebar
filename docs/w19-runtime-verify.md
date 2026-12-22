# W19 运行验 — 独立化收尾（vendor preset 注册 + 上游 blueprint bundle 插件全禁）

- 合并 dbeb4ad（merge p19/preset）→ install.ps1 部署（vendor 488、index hash 同）
- profile cordis.patch.yml 追加 7 个 disabled：preset-blueprint, blueprint-canvas, blueprint-brand, blueprint-files, blueprint-media-page, blueprint-platform, blueprint-media（+ W18 的 blueprint-studio = 8 个）
- 重启（停 DSH 进程 → 自动重启；新 GUI 59998，窗口 8985078，1792×963）

## 重启后实测（DevTools eval）
- n=6 · /studio/api/history 200 · /studio/api/platform 200 · /studio/api/ui-language 200 · /blueprint-view/canvas.js 200
- 说明：7 个上游插件已 disabled（其中 preset-blueprint 也禁了）→ 预设改由我们的 index.js 调 vendored register-preset 注册
- 活体 preset 检查：未找到可查询口（DSH __DSH_BOOT__ 是 client bundle 列表）；mock t203 已验证 agentPresets.register 恰 1 次、meta=preset.yml、18 rows 全 vendor URL

## 过程
- UIA 树重启后需 ~1.5-3s 填充（14 → 2921 行）才可读（以前一样）
- 团队重启后自动 paused；暂无待办任务