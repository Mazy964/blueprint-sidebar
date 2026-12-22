# W18 独立化设计：vendor 上游快照 + 自挂 /studio + 去 require.resolve

> 分支 `p18/standalone` · worktree `..\Blueprint-Sidebar-p18-standalone` · 基 `b27fed7` · 只写本文档（实现交给写任务）。
> 依据：`docs/blueprint-parity-modules-w18-standalone.md`（调查事实已核）+ 本档补充取证（各包 apply 形态 / yaml 位置 / cordis.patch.yml）。

## 0. 一页结论

| 问题 | 定案 |
|---|---|
| 目标 | 我们的侧栏插件**不再运行时依赖已装 @wbohui123 包**（canvas 读 vendor、/studio 自挂） |
| vendor | `vendor/@wbohui123/blueprint-{canvas,studio,defaults,host}/`（同 2.0.10 快照）+ `vendor/node_modules/yaml/` + `vendor/package.json` |
| index.js | 静态 `import { apply as studioApply, inject as studioInject } from './vendor/.../blueprint-studio/src/index.js'`；`inject` 合并 `['webServer','sessionPersistence','agents','sessions']`；`apply` 里先 `studioApply(ctx,{})` 再挂 `/blueprint-view`；canvas 读 vendored 相对路径 |
| profile | cordis.patch.yml 追加 `- id: blueprint-studio  disabled: true`（防 /studio 双挂）；**保留** `blueprint-preset`（register-preset.mjs 注册 'blueprint' 预设，节点会话用）与其余空 apply 前端包 |
| 部署 | install.ps1 增拷 `vendor` 到 `local-plugins\blueprint-sidebar-entry\vendor` |
| 风险 | studio 的 ctx.get（webServer/sessionPersistence/agents/… 来自 DSH 核心，保留）；blueprintCapabilities/blueprintRenderer/blueprintExecutionFeatures 无 @wbohui123 提供方（studio 内空守卫）；yaml 裸包依赖（随 vendor）；快照固定=升级上游不自动生效 |

## 1. 现状耦合（w18 已核 + 本档补证）

- index.js:46 `require.resolve('@wbohui123/blueprint-canvas/client')`（canvas 运行时读上游包）。
- viewer 调 `/studio/api/{platform,rpc,history,stream,project,subagents,external,materials,material,masters,skills,node}` → `blueprint-studio` 插件挂的路由（studio `export const 默认挂载='/studio'`，`apply(ctx,config)` index.js:2634）。
- **本档补证**：@wbohui123 各顶层包 `index.js` 全部是 `export function apply() {}`（EMPTY）——`blueprint-brand/canvas/files/layout/media/platform` 都是纯前端；唯一有真 apply 的后端插件是 **`blueprint-studio`**（src/index.js）+ bundle 的 **`blueprint-preset`**（register-preset.mjs，`inject=['agentPresets']`，注册 'blueprint' 预设）。
- studio 消费的 ctx 服务（grep index.js）：核心 `webServer/sessionPersistence/sessionController/sessionQuery/llm/agents/subagents/jobs/commands/pluginManager/fileUploads/connection/workspaceRegistry`（DSH 核心/其它 DSH 插件，独立化不碰）+ 三个 Blueprint 专名 `blueprintCapabilities/blueprintRenderer/blueprintExecutionFeatures`（**全仓 grep 无 @wbohui123 提供方**，studio 内 `能力 ?`/`renderer` 传参均空守卫 → 现运行即未定义/降级，独立化后同行为）。
- `yaml` 裸包：host `插件目录.js` `import { parse } from 'yaml'`；已 hoist 到 `desktop\node_modules\yaml`（顶层）。

## 2. vendor 目录结构（拷贝命令）

```text
vendor/
  package.json                      # {"name":"blueprint-vendor","type":"module","version":"1.0.0"}（建 node_modules 解析根）
  node_modules/yaml/                # 整个 yaml 包（供 vendored host import 'yaml'）
  @wbohui123/
    blueprint-canvas/client.js      # 1501KB
    blueprint-studio/src/**          # 995KB（**省略 viewer/ 119KB 前端**）
    blueprint-defaults/src/** 提示词/**   # 603KB（提示词 供 插件目录.js '@提示词/' 引用）
    blueprint-host/src/**           # 245KB
```
- 拷贝（源=安装版 2.0.10）：
  ```powershell
  $S='C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules'; $D='<repo>\vendor'
  Copy-Item "$S\@wbohui123\blueprint-canvas\client.js" "$D\@wbohui123\blueprint-canvas\client.js" -Force
  Copy-Item "$S\@wbohui123\blueprint-studio\src" "$D\@wbohui123\blueprint-studio\src" -Recurse -Force
  Copy-Item "$S\@wbohui123\blueprint-defaults\src" "$D\@wbohui123\blueprint-defaults\src" -Recurse -Force
  Copy-Item "$S\@wbohui123\blueprint-defaults\提示词" "$D\@wbohui123\blueprint-defaults\提示词" -Recurse -Force
  Copy-Item "$S\@wbohui123\blueprint-host\src" "$D\@wbohui123\blueprint-host\src" -Recurse -Force
  Copy-Item "$S\yaml" "$D\node_modules\yaml" -Recurse -Force
  ```
- **可省**：studio `viewer/`（119KB 前端 html/css）、各包 README/LICENSE 之外的测试、blueprint-canvas 的 client.js 之外的产物。**必须留**：defaults `提示词/`（`@提示词/` 钩子文字引用）、host `插件目录.js` 引用的 `blueprint-defaults` 兄弟目录。
- **license 记录**：vendor 根写 `vendor/README.md` 记录「快照自 @wbohui123 blueprint 2.0.10（MIT），含 yaml（MIT/eemeli）」，附各自 LICENSE（blueprint-* 各带 LICENSE；yaml 带 LICENSE）。

## 3. index.js 改法（具体到行）

- **顶部静态 import**（新增，替代 require.resolve 的 canvas 解析）：
  ```js
  import { apply as studioApply, inject as studioInject } from './vendor/@wbohui123/blueprint-studio/src/index.js'
  ```
  studio 自身 11 处 `../../blueprint-defaults|host/...` 相对 import 会相对 vendored studio 位置解析到 vendor 兄弟目录 ✓。
- **inject 合并**（:28 `export const inject = ['webServer']` 改为）：
  ```js
  export const inject = ['webServer', ...studioInject.filter(x => x !== 'webServer')]
  // = ['webServer','sessionPersistence','agents','sessions']
  ```
- **canvas 读 vendored**（:46 `resolveCanvasClient` 删 require.resolve，改为）：
  ```js
  import { fileURLToPath } from 'node:url'  // 已有
  const canvasClientPath = fileURLToPath(new URL('./vendor/@wbohui123/blueprint-canvas/client.js', import.meta.url))
  async function canvasBundle() { … const body = await readFile(canvasClientPath, 'utf8') … }
  ```
  （`resolveCanvasClient`/`canvasClientCache` 整段删除；`bundleCache` 内存手术逻辑保留。）
- **apply 里调 studioApply**（:108 `export function apply(ctx)` 开头插入）：
  ```js
  export function apply(ctx) {
    let studioDispose = null
    try { studioDispose = studioApply(ctx, {}) } catch (e) { log(ctx.logger, 'studio 挂载失败：' + (e && e.message)) }
    const mount = '/blueprint-view'
    …（我们原有 /blueprint-view 路由不变）…
    const dispose = ctx.webServer.register({…})
    return () => { try { dispose() } catch {} ; try { studioDispose && studioDispose() } catch {} }
  }
  ```
- **顺序**：先 `studioApply(ctx,{})`（挂 `/studio`，默认 `默认挂载='/studio'`，不传 config 用默认），再挂 `/blueprint-view`——**前缀不同无冲突**；studio 若已由上游插件挂过（未禁 blueprint-studio 时）会双挂 → 由 §4 禁掉 blueprint-studio 保证单挂。

## 4. profile 配置（cordis.patch.yml）

- 追加到 `C:\Users\Ma Ziyu\.dsh\profiles\desktop\cordis.patch.yml`（Blueprint 段，`- id: ui-layout disabled:false` 之后）：
  ```yaml
  - id: blueprint-studio
    disabled: true
  ```
- **必须禁**：`blueprint-studio`（/studio 路由我们已自挂，双挂会 `ctx.webServer.register` 同 path 冲突）。
- **必须留**：`blueprint-preset`（bundle register-preset.mjs 注册 'blueprint' 预设；host 开节点会话用预设名 'blueprint'，禁了节点跑不起来）。
- **可留可禁**（纯前端空 apply，无后端副作用）：`blueprint-canvas/brand/files/media-page/platform/media/layout`（layout 已禁）。**不动**：不碰已存在的 `blueprint-layout disabled:true` / `ui-layout disabled:false` / `insert blueprint-sidebar-entry`。
- 改法只追加 `- id: blueprint-studio / disabled: true` 一条；不删不挪现有条目（install.ps1 检查 `blueprint-sidebar-entry` 匹配不受影响）。

## 5. 部署（install.ps1 增拷 vendor）

- install.ps1 步骤 [1/3] 之后新增：
  ```powershell
  New-Item -ItemType Directory -Force -Path (Join-Path $dest 'vendor') | Out-Null
  Copy-Item (Join-Path $src 'vendor\*') (Join-Path $dest 'vendor') -Recurse -Force
  ```
- 即 deploy 必带 `vendor`（与 assets 同级）；junction 指向 local-plugins\blueprint-sidebar-entry 后，index.js 的 `./vendor/...` 相对 import 落到 junction 链下的 vendor ✓。

## 6. 风险（逐条）

| 风险 | 说明 / 缓解 |
|---|---|
| studio apply 用 ctx.get(...) | 核心服务（webServer/sessionPersistence/sessionController/llm/agents/subagents/jobs/…）来自 DSH 核心，我们的 apply 收到的就是同一个 ctx → 照常注入；不新增依赖 |
| 重复挂 /studio | 由 §4 禁 blueprint-studio 保证单挂；studioApply 自身若已注册过同 path 会报错 → 禁掉后不重复 |
| `_require 'yaml'` 裸包 | 随 vendor 拷 `vendor/node_modules/yaml`（vendor/package.json 建解析根）；若 Node 版本对 `import 'yaml'` 的 exports 解析异常，退路=index.js 里 `createRequire` 指向 profile node_modules/yaml（保留原解析，但目标是不依赖） |
| blueprintCapabilities/blueprintRenderer/blueprintExecutionFeatures | 全仓无 @wbohui123 提供方、studio 内空守卫 → 现运行即未定义/降级，独立化后同行为，不引入新缺口 |
| 快照固定 | vendor 是 2.0.10 静态快照；上游升级**不自动生效**（需手工重新 vendor + 重新部署）；canvas 手术锚点（连线分组）与 studio 相对 import 结构若上游大变，重新 vendor 时需复查 |
| 体积 | vendor ~3.5MB（canvas 1.5M + studio 1M + defaults 0.6M + host 0.25M + yaml）；可接受 |

## 7. 验收方案

1. **重启 DSH**：右栏「更多」→ Blueprint 打开 viewer 正常（项目下拉/树/画布渲染）。
2. **/studio 200**：浏览器/`Invoke-WebRequest` 打 `http://127.0.0.1:<port>/studio/api/projects` → 200（JSON 项目列表）；`/studio/api/platform?项目&加节点=1` → 200（说明 studioApply 自挂生效）。
3. **grep 无运行期依赖**：`grep -R "require.resolve('@wbohui123\|import '@wbohui123\|from '@wbohui123" index.js` = 0 命中（只有 `./vendor/...`）。
4. **强证据（临时移包）**：`Rename-Item node_modules\@wbohui123 node_modules\@wbohui123.bak` → 重启 DSH → viewer + /studio/api 仍 200（preset-blueprint 若也依赖移包会一并显形，单独记录）→ 移回。
5. **回归**：加节点/启停/标记/删除/切项目/对节点说/收件箱 手测一轮；`node --check index.js` exit0。

## 8. 取证行号索引

| 事实 | 位置 |
|---|---|
| 我们 index.js require.resolve / apply / inject | index.js:46 / :108 / :28 |
| studio name/inject/apply/默认挂载 | blueprint-studio/src/index.js:103/:135/:2634/:109 |
| 各 @wbohui123 顶层包 apply 全 EMPTY | 各包 index.js（本档 §1 补证） |
| bundle register-preset.mjs（blueprint-preset） | @wbohui123/blueprint/register-preset.mjs |
| yaml hoist 位置 | desktop\node_modules\yaml |
| cordis.patch.yml 现状 | C:\Users\Ma Ziyu\.dsh\profiles\desktop\cordis.patch.yml |
| install.ps1 拷贝清单 | install.ps1（本仓） |
