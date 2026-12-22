# W19 preset 独立化验证（w19-preset-verify，t203）

- 执行：t203 executor-ds2（2026-12-22）。对象：`C:/M_Date/ForFun/Blueprint-Sidebar-p19-preset`，分支 `p19/preset`，HEAD `00ce1452e02f56a36886c85108b681cf1694ee99`。基线 `29fbf47`；实现 `3b1cfd2`；review `00ce145`。
- 范围：W19 preset 注册（package.json/README、register-preset sourceEntries、index.js preset 接线）独立验证 + mock ctx apply / `agentPresets.register` 参数 + 无上游 @wbohui123 请求。仅新增本报告；未改源码，未动 profile，未重启 DSH。

## 0. 结论：**PASS**（0 阻断 findings）

- package.json/README 8 文件与安装版 2.0.10 内容一致（EOL 规范化后 byte-equal）；exports 生效并实测解析。
- `register-preset.mjs` 只改解析：`createRequire(import.meta.url)` + `本地Require.resolve(row.name)`；无 `profileContext`/`profileRequire` 残留；`@wbohui123/blueprint-host/节点插件` → `/…/p19-preset/vendor/node_modules/@wbohui123/blueprint-host/src/节点插件.js`。
- mock ctx（**无 profileContext**）apply → `agentPresets.register` 恰 1 次；args = preset.yml 的 `{id:'blueprint', name:'Blueprint · 蓝图', description, order:0}` + 18 rows（15 top-level + 3 in `compaction` group）；唯一 `@wbohui123` row 已变绝对 file URL 且全在 vendor；其它 17 rows 与原始 canonical 一致。`baseUrl` = vendored `agent.cordis.yml`；`warns=[]`。
- 无上游 @wbohui123 请求：allow 的 @wbohui123 解析恰 1 条且落 vendor；`deniedWb=[]`；fallback 仅 5 个 `@deepseek-ai` peers、无 @wbohui123 fallback；无 resolved URL 指 profile @wbohui123。
- 断言：W19 static **22/22** + runtime **29/29** = **51 项 exit0**；另 W18 F2 6-plugin code 回归 10/10 仍过；node --check index.js / register-preset.mjs exit0；`git diff --check 29fbf47..HEAD` exit0；worktree clean。

## 1. 改动 / 所有权 / 卫生

| 项 | 实测 |
|---|---|
| HEAD / branch / status | `00ce1452…` / `p19/preset` / clean |
| commits | `3b1cfd2`（实现，父 29fbf47）→ `00ce145`（review，父 3b1cfd2） |
| 实现 commit | 11 files，+374/−6（index.js、vendor/README.md、register-preset.mjs、4 包 package.json+README ×8） |
| review commit | 仅 `docs/w19-preset-review.md`（40 行） |
| 总计 29fbf47..HEAD | 12 files，+414/−6；`git diff --check` exit0 |
| `node --check index.js` / `…/blueprint/register-preset.mjs` | exit0 / exit0 |
| worktree | 测试前后 clean |

## 2. package.json / README、exports（static 22/22）

- 4 包各补 `package.json` + `README.md`：**8/8 与安装版 2.0.10 内容 equal**（p19 worktree core.autocrlf=true 下文件为 CRLF，比较前按 LF 规范化；non-EOL 内容逐字节相等）。
- manifests：`@wbohui123/blueprint-{canvas,defaults,host,studio}` version 2.0.10、type module；blueprint 既有 manifest 5 包齐。
- exports 实测（`createRequire(…/blueprint/package.json)`）：`@wbohui123/blueprint-host/节点插件`→`vendor/node_modules/@wbohui123/blueprint-host/src/节点插件.js`；`blueprint-studio/media-settings`→`src/媒体设置.js`；`blueprint-canvas/client`→`client.js`；`blueprint-defaults/src/index.js`→`src/index.js`；`blueprint/register-preset`→`register-preset.mjs`。各目标文件存在且路径全在 vendor。
- vendor 总数 = **488 files**（486 snapshot + README.md + package.json）。EOL-normalized SHA-256 对安装版 2.0.10：**484 same / 2 intentional patch / 0 missing**；2 patch = W18 `blueprint-host/src/插件目录.js` 与 W19 `blueprint/register-preset.mjs`（均在 README 记明）；其余（含平台包新增 manifests）全部一致。
- register-preset 源码：无 `ctx.profileContext`、无 `profileRequire`；无 `join` import；`createRequire(import.meta.url)` + `本地Require.resolve(row.name)`；preset.yml/agent.cordis.yml 读取、realpath、递归 sourceEntries、ctx.effect/extend/agentPresets.register 逻辑保持。
- index.js：static import preset 路径正确；`export const inject = [...new Set(['webServer', ...studioInject, ...presetInject])]`；apply 中 `studioApply(ctx, {})` 之后 `Promise.resolve(presetApply(ctx)).catch(e => log(…))` + 同步 try/catch log（异常不阻断 /blueprint-view）。无旧 `@wbohui123` 直接 import/profile 路径。

## 3. 运行证明（Electron-as-Node + DSH installation fallback；29/29 PASS）

环境：`ELECTRON_RUN_AS_NODE=1` + `DSH_NODE_EXECUTABLE`，`module.registerHooks` 仅对 bare specifier 的 `nextResolve` 失败回退 `createRequire('…/app.asar/dsh/package.json').resolve()`（DSH core peers）。**ctx 无 profileContext**。

### 3.1 注册结果 / 参数

- import index OK；`inject` 精确 `['webServer','sessionPersistence','agents','sessions','agentPresets']`；`apply(ctx)` 返回 dispose、无 throw；注册 2 prefix routes `/studio` → `/blueprint-view`。
- `extend` 恰 1 次，`baseUrl = file:///…/p19-preset/vendor/node_modules/@wbohui123/blueprint/agent.cordis.yml`（canonical 真路径）；`agentPresets.register` 恰 **1 次**（等待 async preset 完成并额外 80ms 后仍 1 次）。
- metadata 与 vendored `preset.yml` parse 结果相等：`id='blueprint'`、`name='Blueprint · 蓝图'`、`description='一张蓝图一个文件夹：按加号开节点，节点都平级，各自知道自己是谁、在哪、全局怎么分工。'`、`order=0`；顶层 keys = preset.yml keys + `plugins`。
- registered `plugins`: 15 top-level，递归含 `compaction` group 3 子行 = **18 rows**。恰 1 个 row（`id:'blueprint-host'`）name 是 `file:` URL；`fileURLToPath` 规范化后 = `…/vendor/node_modules/@wbohui123/blueprint-host/src/节点插件.js`；这是唯一被改名的 row，其余 17 个 names 与 raw `agent.cordis.yml` 相同、无 `@wbohui123/` 残留；所有 file URL row 均在 vendor 内。

### 3.2 解析 / 无上游请求

- hook 实测 `@wbohui123/blueprint-host/节点插件` 解析到 vendor 路径；允许的 @wbohui123 解析 = 此 1 条；`deniedWb=[]`（无 resolved URL 指向 profile node_modules/@wbohui123、无解析到 vendor 外的 @wbohui123）。
- fallback 恰 5 个 DSH core：`@deepseek-ai/dsh-llm, dsh-session, cordis, dsh-native-command, dsh-session-store`；无 `@wbohui123` fallback；resolvedUnique=**251**；vendored `blueprint/register-preset.mjs` 已被解析。
- async apply 完成后 `warns=[]`（无 `preset 注册失败` / effect error）；无 `ctx.profileContext`。

### 3.3 路由回归（同一 mock ctx）

- `/blueprint-view/` 200 HTML、body 与 viewer.html 相等；`/blueprint-view/canvas.js` 200 JS 含 `window.__BpView` 手术；`/blueprint-view/api/projects` 200 ok；`/studio/api/ui-language` 200 ok；`/studio/api/platform?项目=&加节点=1` 200 ok；dispose 可调不抛。

## 4. 附带回归 / 边界

- 附：W18 F2 6 code-bearing 插件 `载代码()` 重验 **10/10** 仍过（experience-memory→hooks,tools；experts/image-review/tactic-list/talk-reminder→hooks；in-project→apply；5 unique bare @wbohui123 全 vendor；deniedInstalled=0）。新增 package.json exports 未破坏 W18 bare 导入。
- 未改 profile / 未重启 DSH：review 的非阻断部署前置仍在——部署须停上游 `preset-blueprint` + `blueprint-canvas/brand/files/media-page/platform/media`（叠加 W18 blueprint-studio），否则 preset 双注册 / 上游双挂。本轮是 repo + mock 验证，不覆盖该部署配置。
- 本轮仍用 Electron-as-Node + DSH installation fallback 而非真实 DSH boot；普通 standalone Node 的 `@deepseek-ai/dsh-llm` peer 缺省属 DSH 平台边界（W18 已记，非 W19 新问题）。
- 未改源码；仅提交本报告。

## 5. 复现（%TEMP% 自建脚本，未入库）

| 命令 | 结果 |
|---|---|
| `node %TEMP%\w19-preset-verify-static.mjs` | **checks=22 fails=0** |
| `$env:ELECTRON_RUN_AS_NODE=1; & $env:DSH_NODE_EXECUTABLE %TEMP%\w19-preset-verify-runtime.mjs` | **checks=29 fails=0**；RESOLVED_UNIQUE=251；allowedWb=1；deniedWb=[] |
| `$env:ELECTRON_RUN_AS_NODE=1; & $env:DSH_NODE_EXECUTABLE %TEMP%\w19-f2-code-regression-check.mjs` | 10/10 PASS |
| `node --check index.js` + register-preset.mjs | exit0 / exit0 |
| `git diff --check 29fbf47..HEAD` | exit0 |

## 6. 判定

**PASS** — W19 preset 独立化验证全过：manifest/README 一致、exports 解析 vendor、register-preset 仅本地 Require、无 profileContext；mock ctx apply（无 profileContext）触发 `agentPresets.register` 1 次，metadata 与 preset.yml 一致，18 rows 中唯一 `@wbohui123/blueprint-host/节点插件` 化为 vendor 绝对 file URL，其它 17 rows 保持、无 @wbohui123 裸名残留；allow 的 @wbohui123 解析全 vendor，无上游 profile 请求/无 @wbohui123 fallback；/studio 与 /blueprint-view 路由仍 200。static 22/22 + runtime 29/29 = 51 项 exit0（另 F2 6 code 回归 10/10）。非阻断：profile 部署禁用前置未做（repo only）。
