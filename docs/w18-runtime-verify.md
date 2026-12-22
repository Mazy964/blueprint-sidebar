# W18 运行验 — 独立化（vendor 快照）重启后生效

- 合并 0c11798（merge p18/standalone）→ 跑 install.ps1 部署（vendor 480 files；dest index.js == repo hash）
- profile cordis.patch.yml 加 `- id: blueprint-studio` `disabled: true`（备份 cordis.patch.yml.bak-standalone-20261222）→ 上游 studio 路由关掉，改由我们插件 studioApply 挂 vendored studio
- 重启：先 Window.Close 关了窗口但旧进程留着（单实例锁挡住重开）→ 清理旧 DeepSeek Harness 进程 → 重启（GUI URL 127.0.0.1:53253，新窗口 25170988，1282×821）
- 重启后：UIA 初次只 14 行（需等 ~1.5s）→ 2930 行 → 选 Blueprint tab → viewer 渲染出 6 卡

## 重启后实测（DevTools eval）
- `n=6`（BpvHost.getTree 正常）
- `/studio/api/history?项目=…&要=树` → **200**
- `/studio/api/platform?…&加节点=1` → **200**
- `/studio/api/ui-language` → **200**
- `/blueprint-view/canvas.js` → **200**
（上游 blueprint-studio 已 disabled → 这些 200 只能来自我们插件挂的 vendored studio + vendored canvas）

## 状态
- 团队: 重启后 paused=true（自动保护）; t197 过期 pending 已 cancelled；t191–t200 全部 closed（t194/t196 为历史 failed，已被 t195–t200 修掉）