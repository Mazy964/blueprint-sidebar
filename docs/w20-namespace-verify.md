# W20 命名空间分离验证（w20-namespace-verify，t206）

- 执行：t206 executor-kimi（2026-12-22）。对象：`C:/M_Date/ForFun/Blueprint-Sidebar-p20-namespace`，分支 `p20/namespace`，HEAD `a5a87b30af48fd472d63d7f262783737dd995d80`。基线父 `e78fb78`；review `508da6e`（master）。
- 范围：W20 命名空间分离（/studio→/bp-studio + preset id blueprint-sidebar）独立验证——static 残留扫描、mount 接线、viewer URLs、preset id 一致性、mock ctx apply。仅新增本报告；未改源码，未动 profile，未重启 DSH。

## 0. 结论：**PASS**（0 阻断 findings；2 条观察 O1/O2 见 §5）

- runtime 范围（index.js + viewer.html + 11 个 assets）`/studio` 残留 = **0**（raw slash 扫描，非代理正则）。
- `/bp-studio` = 67 处（父 `/studio` = 66；+1 = 新增 mount 参数字面量 `'/bp-studio'`，与 review L1 口径一致）；`/blueprint-view` 46→46 未动。
- mount 接线：index.js:103 `studioApply(ctx, { mount: '/bp-studio' })`；上游默认挂载 `默认挂载 = '/studio'`（studio index.js:109）未受影响。
- preset id 单源一致：preset.yml `id: blueprint-sidebar` + 会话.js:14 `预设名 = 'blueprint-sidebar'`（:69/:87/:92 全经它引用），全树无第二处硬编码。
- mock ctx apply **25/25 PASS exit0**：路由恰 `['/bp-studio','/blueprint-view']` 两个 prefix、无 `/studio`；`agentPresets.register` 恰 1 次 id=blueprint-sidebar；`/bp-studio/api/ui-language` 与 `/bp-studio/api/platform?加节点=1` 均 200；`/blueprint-view/api/projects` 200。
- `node --check` 34/34 exit0；`git diff --check e78fb78..a5a87b3` exit0；两 worktree 验证前后 clean。

## 1. 改动 / 所有权 / 卫生

| 项 | 实测 |
|---|---|
| HEAD / branch / status | `a5a87b30…` / `p20/namespace` / clean |
| 实现 commit | `a5a87b3`（父 e78fb78；16 files，+66/−64） |
| 改动文件 | index.js、viewer.html、11×assets/viewer-*.js、vendor preset.yml、vendor 会话.js、vendor/README.md |
| `node --check` | 34/34 exit0（index.js + 12×assets/*.js + 会话.js + register-preset.mjs 等全量） |
| `git diff --check e78fb78..a5a87b3` | exit0 |
| worktree | 验证前后均 clean（mock 用临时 `@deepseek-ai/*` stub 模块已在验证后删除复验） |
| 本验证改动 | 仅 master 新增 `docs/w20-namespace-verify.md`；mock 脚本留存于 `.agent-teams/tmp-w20-mock.mjs`（gitignored，可复跑） |

## 2. static 命名空间（runtime 文件：index.js + viewer.html + 11 assets）

| 检查项 | 父 e78fb78 | HEAD a5a87b3 | 判定 |
|---|---|---|---|
| `/studio`（raw slash） | 66 | **0** | PASS |
| `(?<!bp)/studio(?!-)` | — | **0** | PASS |
| `/bp-studio` | 0 | **67** | PASS（66 替换 + 1 mount 字面量） |
| `/blueprint-view` | 46 | **46** | PASS（未动） |
| `fetch('/bp-studio` 字面量 | 0 | **17** | PASS |
| `fetch('/studio` 字面量 | 16 | **0** | PASS |
| mount 传参 | `studioApply(ctx, {})` | `studioApply(ctx, { mount: '/bp-studio' })`（index.js:103） | PASS |
| 上游默认挂载 | `/studio`（:109） | 同（未改上游包） | PASS（并存不冲突） |

per-file `/bp-studio` 分布：viewer.html 14、index.js 4、extnode 8、ops2 8、switcher 7、media 3、questionnaire 3、slot 3、addplus 2、convo 2、extrun 2、files 4、template 1（合计 63 文件命中 + index.js mount/注释 4 = 67）。
per-file `/blueprint-view` 分布：viewer.html 34、index.js 5、home 2、nav 2、switcher 2、ops2 1（合计 46，与父一致）。

替换完整性旁证：全部 fetch 目标均为字面量前缀 + `new URLSearchParams(...)`，无 `'/stu'+'dio'` 型拼接或变量前缀（逐文件核对 fetch/EventSource 调用点，与 review §2.2 一致）。

## 3. preset id 一致性

- `vendor/node_modules/@wbohui123/blueprint/preset.yml`：`id: blueprint-sidebar`（name『Blueprint · 蓝图』、description、order: 0 未动）。
- `vendor/node_modules/@wbohui123/blueprint-host/src/会话.js:14`：`export const 预设名 = 'blueprint-sidebar'`；:69 `mount(子ctx, 预设名)`、:87 `meta.agentPreset: 预设名`、:92 `预设们?.mount(子ctx, 预设名)` 全经该常量引用——唯一 id 源。
- 全树 `agentPreset.*=.*'blueprint'` / `预设名\s*=\s*'blueprint'` 硬编码扫描 = **0**。

## 4. mock ctx apply（25/25 PASS，exit0）

harness：`.agent-teams/tmp-w20-mock.mjs`（通用 auto-proxy mock ctx + webServer/agentPresets 捕获；`@deepseek-ai/*` 宿主 peer 依赖用临时 stub，验证后删除）。

- inject = `['webServer','sessionPersistence','agents','sessions','agentPresets']`（恰 5 项，去重）。
- `apply(ctx)` 无异常；`webServer.register` 恰 2 次 prefix：`/bp-studio` + `/blueprint-view`；**无 `/studio`**。
- 挂载横幅实证：`Blueprint studio 数据接口已挂上 —— /bp-studio/api/`。
- `GET /bp-studio/api/ui-language` → 200 `{"ok":true,"语言":"zh"}`。
- `GET /bp-studio/api/platform?加节点=1` → 200 `{"ok":true,"value":{…}}`；裸 `/api/platform` → 域内 400『没说看哪个项目』（路由确到达平台 handler 的证据，非接线错误）。
- `/studio` 旧路径在 bp 挂载下 → 404（命名空间确已分离）。
- `GET /blueprint-view/api/projects` → 200（ok:true，roots 为本机两项目根）。
- `agentPresets.register` 恰 1 次：`id=blueprint-sidebar`、`name=Blueprint · 蓝图`、`order=0`；rows 15 top-level + 3（compaction group）= 18（与 W19 基线一致）；**无 bare `@wbohui123/` 行**；file: URL 行全落 `vendor/node_modules/@wbohui123/`；host 行 = `file:///…/vendor/node_modules/@wbohui123/blueprint-host/src/节点插件.js`。

## 5. 观察（不阻塞 PASS，需队长知悉）

| # | 级别 | 观察 |
|---|---|---|
| O1 | medium（部署序列依赖） | vendored `blueprint-canvas/client.js` 仍有 **12 处代码级 `/studio/api/*`** fetch/EventSource（W20 未动 canvas，`git diff e78fb78..a5a87b3 -- blueprint-canvas/` 为空）。按 W20 计划第 4 步，队长 merge 后把 8 个上游插件翻回 enabled，由上游默认挂载 `/studio` 服务这些调用（数据层 信息.db/会话 共用，功能等价）。**若 merge 后上游未翻回 enabled 即重启，画布 API 全 404**。另注：W20 review『树级 /studio URL 残留 0』结论口径不含 vendor（其正则 `(?<!bp)-studio` 为 dash 型，不覆盖 slash 型 URL），本验证以 raw slash 扫描如实补充。 |
| O2 | low | O1 使 vendored 画布客户端（2.0.10 快照）改与**上游** studio 跨版本对话：W19 前是 vendored canvas↔vendored studio 同快照零漂移，今后上游独立升级存在 API 漂移面（预期共存设计的固有取舍）。 |

## 6. 复验命令清单

1. `git grep -nP '(?<!bp)/studio(?!-)' -- index.js viewer.html assets` → 0 命中（exit0）。
2. `git grep -c '/bp-studio' / '/blueprint-view' -- index.js viewer.html assets`（父 e78fb78 对照）→ 67/46 vs 0/46。
3. `git grep -o "fetch('/bp-studio" / "fetch('/studio"` → 17 / 0。
4. `node --check` ×34 → 全 exit0。
5. `git diff --check e78fb78..a5a87b3` → exit0。
6. `node .agent-teams/tmp-w20-mock.mjs C:/M_Date/ForFun/Blueprint-Sidebar-p20-namespace` → 25/25 PASS，exit0。

## 7. 总结论

W20 契约四项（static 残留 0、/bp-studio 挂载、viewer URLs、preset id 一致 + mock 注册 blueprint-sidebar）全部满足，**PASS**。代码在 `p20/namespace`（a5a87b3）待队长 merge；merge 后请按计划第 4 步翻回上游 enabled 并做运行验（O1 依赖）。