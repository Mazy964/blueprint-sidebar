# W18 独立化验证（w18-standalone-verify，t194）

- 执行：t194 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p18-standalone`，分支 `p18/standalone`，尖 `6faef6ae22f152e504c10e340aa95576fabd74f5`。设计 `53f6180`；实现 `a770c4e`；review `ae6ff13`；follow-up `6faef6a`。
- 本轮仅新增本报告（docs/w18-standalone-verify.md）；未改源码、未动 profile、未重启 DSH。

## 0. 结论：**FAIL（1 条阻断 finding）**

机械项（node --check / 所有权 / vendor 409 文件 SHA / 无上游 require.resolve 的**本意**）大部分通过；独立运行冒烟亦通过——但**发现一条残留运行期依赖，直接违反“不再运行时依赖已装 @wbohui123 包”与“grep 无 @wbohui123 require.resolve”验收**：

### F1（blocker）· 仍有一个 `@wbohui123/blueprint/package.json` 运行期解析

- 位置：`vendor/@wbohui123/blueprint-host/src/插件目录.js:23-26`（vendor 上游原样快照）：
  ```js
  export const bundle根 = (() => {
    try { return dirname(createRequire(import.meta.url).resolve('@wbohui123/blueprint/package.json')) } catch {}
    return fileURLToPath(new URL('../../../', import.meta.url))
  })()
  ```
- 调用链 & 影响面：`插件目录.js:28 自带夹 = join(bundle根,'plugins')`；同一 `bundle根` 还被 `专家.js:14`（技能）、`大师.js:32`、`模板.js:26`、`装配.js:16`（presets）用于内置资源。
- 实测（Electron-as-Node + DSH invocation fallback，导入 vendored host 的 插件目录.js）：工作树中 `createRequire.resolve('@wbohui123/blueprint/package.json')` 失败 → `bundle根 = <worktree>/vendor/`，`自带夹` 不存在 → **`插件们(null).size = 0`**。而安装版 `@wbohui123/blueprint` 下有：plugins 9 个（direct-write, experience-memory, experts, image-review, in-project, no-global-skills, system-guide, tactic-list, talk-reminder）、技能 1、大师 4、模板 3、presets 1；**vendor 根只有 `@wbohui123`(4 包) / node_modules / package.json / README.md，上述资源全没 vendor**。
- 部署布局实测：在临时目录按 `local-plugins\blueprint-sidebar-entry\vendor\@wbohui123\blueprint-host\src` 的路径布局（临时 node_modules junction 指 profile node_modules）跑 `createRequire(import.meta.url).resolve('@wbohui123/blueprint/package.json')`，**命中 `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint\package.json`**。即 W18 部署后 vendored host 仍会读已装 bundle 的 plugins/技能/大师/模板/presets。
- 用“禁止任何 @wbohui123 bare resolve”的 deny hook 重跑运行证明：导入/apply/HTTP 其余 21 项全过，但第 22 项恰被击穿：`denied = ["@wbohui123/blueprint/package.json"]`。所以**“临时移 @wbohui123”后 viewer+/studio 200 可能仍绿，但内置插件/技能/大师/模板/presets 静默清空**；grep 面也非 0。
- 修复方向（交写任务/队长定）：把 `@wbohui123/blueprint` 的所需内置资源（plugins、presets、技能、大师、模板，按 2.0.10 快照）一并 vendor（可放 vendor 根，使其相对 fallback 直接可用），并让 `插件目录.js` 的 `bundle根` 不再解析已装 `@wbohui123/blueprint`（改指向 vendor 快照）；或正式改约把 bundle 依赖写成保留依赖并据实降低“独立化”声明。后者等于本任务“无 require.resolve / 独立运行”验收不成立，需队长裁决。

其余：`index.js` 本身确实无 `createRequire`／`require.resolve`／裸 `@wbohui123` import；vendor 的 407 个快照文件 SHA-256 与安装版全等。

## 1. 机械卫生 / 所有权

| 项 | 实测 |
|---|---|
| HEAD / branch / status | `6faef6ae…` / `p18/standalone` / clean（跑前后） |
| commit chain 53f6180..HEAD | a770c4e → ae6ff13 → 6faef6a |
| `git diff --name-only 53f6180..HEAD` | 412 = **409 vendor + 3 非 vendor** |
| 非 vendor 文件 | M `index.js` 16/22；M `install.ps1` 3/0；A `docs/w18-standalone-review.md` 44/0 |
| `node --check index.js` | exit 0 |
| `node --check vendor/…/blueprint-studio/src/index.js` | exit 0 |
| viewer.html 内联 2 段 node --check | OK 2/2（5580/96 与 69386/1350 chars） |
| install.ps1 Parser | parseErrors=0；临时 profile smoke exit0，dest vendor files=409，yaml 存在，junction 建立，临时目录已清 |

### `git diff --check` 实测修正（非阻断、非源码问题）

- `git diff --check 53f6180..HEAD` **exit 2**，5 条提示全部在 vendor 上游原样文件：`defaults/src/记忆/文字.js:20`、`host/src/专家.js:68`、`host/src/模型.js:59` 的 EOF 空行，及 `yaml/{,browser/}dist/doc/Document.js` 两处 trailing whitespace。
- `git diff --check 53f6180..HEAD -- . ':(exclude)vendor'` **exit 0**；index.js/install.ps1/docs 无空白问题。
- 这是 SHA 保真复制的上游字节，**不应为过 check 改 vendor**。t193 review §5 写的 `git diff --check … exit 0` / `--stat index.js +38` 与最终 HEAD 实测不符（逐字命令 `git diff --check a770c4e^ a770c4e` 也 exit 2）；属文档注记不实，非功能阻断。

## 2. 静态断言（28/28 exit0）

`w18-standalone-verify-static.mjs`：
- 所有权/父链/numstat/status；node --check；diff-check 的两口径；hunk 统计见 §1。
- index.js：code 行无 createRequire/require.resolve/require(；无 bare @wbohui123 import；static import studioApply/studioInject 指向 `./vendor/@wbohui123/blueprint-studio/src/index.js`；inject 表达式与 4 项；canvasClientPath 指向 vendor blueprint-canvas/client.js；readFile(canvasClientPath)；resolveCanvasClient/canvasClientCache 已删；studioApply(ctx,{}) 与 dispose wrapper 在；/blueprint-view 保留。
- install.ps1：vendor 目录 New-Item + recursive Copy-Item 两行在。
- vendor：409 files on disk（407 snapshot + README + package.json）；`vendor/package.json` name=blueprint-vendor type=module；yaml 2.9.1 ISC；4 blueprint LICENSE + yaml LICENSE 在。
- SHA-256 逐文件对照安装版 2.0.10：**407 same / 0 mismatch / 0 missing**；vendor JS 304 个中 0 个 bare `from|import()|require() '@wbohui123/…'`（此 regex 未覆盖 F1 的 createRequire(...).resolve；F1 由运行证明/额外搜索抓出）。

## 3. `node … import` 结果（如实）

### 3.1 普通 `node`（无 DSH 注入）：不能 load

```text
Error [ERR_MODULE_NOT_FOUND]: Cannot find package '@deepseek-ai/dsh-llm' imported from …/blueprint-defaults/src/会话事件.js
```

`index.js` 与 vendored studio 均停在同一处；对照：**已安装的上游 blueprint-studio 在普通 node 里也完全同样失败**（同缺 @deepseek-ai/dsh-llm）。原因：studio 的 peerDependencies 由 DSH 安装提供（dsh-llm/dsh-session/dsh-native-command/cordis/…），不是 @wbohui123 依赖缺陷。报告不作为新增阻断；但也意味着“纯 Node 无 DSH 直接 load vendored studio”=否，需要在 DSH 解析环境下验。

### 3.2 Electron-as-Node + DSH installation fallback：import OK

以 `ELECTRON_RUN_AS_NODE=1` + `DSH_NODE_EXECUTABLE`（Electron 24.22.3，可读 app.asar）运行；`module.registerHooks` 的 ESM resolve 先走正常解析，失败才对 bare specifier 用 `createRequire('C:/M_App/Deepseek Harness/resources/app.asar/dsh/package.json').resolve(specifier)` 回退（模拟 DSH app-boot 的安装包解析）。结果：
- `import('…p18-standalone/index.js')` OK；name=`blueprint-sidebar-entry`，inject=`['webServer','sessionPersistence','agents','sessions']`（studio 4 项去重合并），apply=function。
- direct studio import 返回 keys 含 `apply, inject, 默认挂载, …`（inject 同 4 项）。
- 全程 fallback 去重后仅 5 个 @deepseek-ai 名：`dsh-llm, dsh-session, cordis, dsh-native-command, dsh-session-store`；**yaml 不在 fallback**（解析到 `…Blueprint-Sidebar-p18-standalone/vendor/node_modules/yaml/dist/index.js`）；resolved 249 URLs 无 `/profiles/desktop/node_modules/@wbohui123/`。

## 4. 独立运行冒烟（mock ctx；21/21 通过，deny 后 21/22）

`w18-standalone-runtime-proof.mjs`（同一 Electron-as-Node + fallback）：ctx 只给 `logger / webServer(.register) / on / effect / get / sessions / agents / inject`，`webServer.register` 收集 prefix 路由。

**正常 fallback（deny 关闭）21/21 PASS**：
- `apply(ctx)` 返回 dispose function、无 throw、warns=[]、studio 日志已出。注册恰 2 条且顺序 = `/studio`、`/blueprint-view`。
- 直接调用注册的 handler（真实 req/res 形状）：
  - `GET /blueprint-view/` → 200 text/html；body 131501 B，与 `viewer.html` 逐字节相等。
  - `GET /blueprint-view/canvas.js` → 200 javascript；含注入标记 `window.__BpView`/`台树: typeof 台树`（vendored canvas，852152 B 源 → 852301 B 内存副本）。
  - `GET /blueprint-view/api/projects` → 200 `{ok:true, roots:…}`。
  - `GET /studio/api/ui-language` → 200 `{"ok":true,"语言":"zh"}`。
  - `GET /studio/api/platform?项目=&加节点=1` → 200 `{ok:true,value:{…}}`。
- dispose wrapper 可调用不抛；`resolvedUrls` 含 vendor 的 studio index，且含 vendor/node_modules/yaml。

**加入 deny hook**（对任何 bare `@wbohui123…` 直接 throw，模拟该安装包不存在）：其余 21 项全过，**第 22 项 FAIL**：`denied = ["@wbohui123/blueprint/package.json"]`。所以 W18 的 /studio 自挂、/blueprint-view、canvas 相对路径本身工作正常；但 F1 的残留解析在启动时真实发生。

**F1 的影响 probe**：worktree fallback 下 `bundle根 = …\vendor\`；`自带夹 = …\vendor\plugins` exists=false；`插件们(null).size=0`；安装版 bundle 的同目录有 9 个 plugins + 技能/大师/模板/presets。部署布局模拟见 §0。

## 5. 未做 / 边界

- **没有临时改名 live profile 的 `node_modules/@wbohui123`**：DSH 会话正在运行，改名会波及当前实例与其他插件；改用 deny hook + 临时布局解析 probe 得到同等/更强证据。未重启 DSH、未改 profile、未做真 viewer UI/交互回归。
- 运行 proof 的 ctx 是 mock（非真实 DSH 全服务），不能替代部署后真机回归；但 apply/注册/handler 调用已验证。
- 普通 Node 缺 @deepseek-ai peers 属 DSH 运行时提供的 core；是否要求“完全脱离 DSH 也能 load”不在本 W18 独立化口径内。

## 6. 复现命令 / 产物

| 命令（均在 p18/standalone worktree） | 结果 |
|---|---|
| `node --check index.js` | exit0 |
| `node %TEMP%\w18-standalone-verify-static.mjs` | **28 checks, 0 fails** |
| `node %TEMP%\w18-standalone-verify-inline.mjs` | inlineBlocks=2 ok=2 |
| `$env:ELECTRON_RUN_AS_NODE=1; & $env:DSH_NODE_EXECUTABLE %TEMP%\w18-standalone-runtime-proof.mjs` | 正常 21/0；加 deny hook 后 **22 checks, 1 fail（F1）** |
| `node --input-type=module -e "import('<vendor studio src>')"` | ERR_MODULE_NOT_FOUND @deepseek-ai/dsh-llm（安装版同） |
| temp-profile `install.ps1 -Profile <temp>` | exit0；dest 409 files；junction；已清理 |
| `git diff --check 53f6180..HEAD` | exit2（5 upstream vendor warnings，全部见 §1）；exclude vendor exit0 |

- 脚本/结果：`%TEMP%\w18-standalone-verify-static.mjs`（28）、`w18-standalone-runtime-proof.mjs`（22）、`w18-standalone-runtime-proof-result.json`（checks22 fails1 pass:false）、`w18-standalone-verify-inline.mjs`、`w18-bundle-root-probe.mjs`、`w18-verify-*.js` 若存在。均为本轮临时自建、未入库（只入库本报告）。
- 报告 commit 之后，分支新增 = 只本文件；HEAD 变更见 commit。

## 7. 判定

**FAIL — 有 1 条阻断 finding F1：vendor 内 `@wbohui123/blueprint-host/src/插件目录.js:24` 仍 `createRequire(import.meta.url).resolve('@wbohui123/blueprint/package.json')`，部署路径会命中已装 `@wbohui123/blueprint` 并用其 plugins/技能/大师/模板/presets；若包不可用则 bundle根 退回 vendor，但 vendor 没有这些资源（插件目录=0）。这与 W18“不再依赖已装 @wbohui123 包 / grep 无 @wbohui123 require.resolve”验收冲突，需补 vendor 内置资源 + 改 bundle根 指向 vendor（或正式改约并把声称降级）。**
其余机械项：node --check 0；static 28/28；vendor 409 files/407 SHA all equal；import+apply+/studio+/blueprint-view 冒烟（正常 fallback）21/21 全过。diff --check 的 5 条全为 vendor 上游空白、非阻断；t193 review 的两处数值/检查文字不实见 §1。
