# W18·F2 最终独立化验证（w18-standalone-verify-f2，t200）

- 执行：t200 executor-ds2（2026-12-22）。对象：`C:/M_Date/ForFun/Blueprint-Sidebar-p18-standalone`，分支 `p18/standalone`，HEAD `9c967e35d5e65417ce12cac6b27aebb4de1ce06b`。
- 基线设计 `53f6180` → t194 验证 `d512688`（F1 FAIL）→ F1 修 `f5faf92` / review `3b52879`（F2 blocker）→ F2 修 `1867acc` / review `9c967e3`（PASS）。
- 本轮重跑 t194 全套机械/运行证明（按 F1/F2 后状态适配）+ t197 的资源/deny-hook 证明 + 6 个内置插件 `载代码()` 的实际 import；仅新增本报告，未改源码，未动 profile，未重启 DSH。

## 0. 结论：**PASS**（F1、F2 阻断均已消除；0 阻断 findings）

- **F1 已修**：`vendor/node_modules/@wbohui123/blueprint-host/src/插件目录.js` 已无 `createRequire`/`@wbohui123` resolve；`bundle根 = new URL('../../blueprint/', import.meta.url)`（existsSync 有 package.json 才认）→ `vendor/node_modules/@wbohui123/blueprint`。全 vendor JS `@wbohui123` 的 `.resolve(` 命中 = **0**。资源全部落在 vendor：plugins 9 / 技能 1 / 大师 4 / 模板 2(原始 3 含 README) / presets 1；`插件们(null).size=9`；deny-hook 全 0。
- **F2 已修**：`vendor/@wbohui123` 整体 R100 挪到 `vendor/node_modules/@wbohui123`（245 文件）；index.js 两处路径同步（studio static import、canvasClientPath）。6 个 code-bearing 插件（experience-memory / experts / image-review / in-project / tactic-list / talk-reminder）都 `载代码()` 实际 import 成功；5 个 unique 裸 `@wbohui123/blueprint-defaults/...` 全部解析到 **vendor/node_modules**；0 个解析到已装 profile node_modules。
- 断言：static **34/34** + runtime **22/22** + resources **20/20** + code imports **10/10** = **86 项 exit0**；viewer 内联 node --check OK2/2；`node --check index.js` exit0；temp-profile install smoke exit0（dest vendor 480 files）。

## 1. F2 修复事实 / 所有权

| 项 | 实测 |
|---|---|
| HEAD / branch / status | `9c967e35…` / `p18/standalone` / clean |
| commit chain 53f6180..HEAD | a770c4e → ae6ff13 → 6faef6a → d512688 → f5faf92 → 3b52879 → 1867acc → 9c967e3 |
| `53f6180..HEAD` 改动 | 486 = **480 vendor** + **6 非 vendor**（4 docs + index.js + install.ps1） |
| `1867acc^..1867acc` | 247 files = **245 R100**（`vendor/@wbohui123/*`→`vendor/node_modules/@wbohui123/*` 一一对应）+ M index.js (2/2) + M vendor/README.md (1/1) |
| 旧/新路径 | `vendor/@wbohui123` **False**；`vendor/node_modules/@wbohui123` **True**；canvas/client.js 在新路径 |
| `node --check index.js` / studio index / 插件目录.js | exit0 / exit0 / exit0 |
| viewer inline | block1 5580 chars/96 行、block2 69386/1350；OK 2/2 |
| install.ps1 | Parser 0 errors；临时 profile smoke exit0：dest vendor files **480**、new path True、old path False、bundle package.json 在、junction 建立 |
| worktree | 测试前后 `git status --porcelain` 空 |

最终 vendor：**480 files = 478 snapshot + vendor/README.md + vendor/package.json**；分布 `blueprint` 71 / `canvas` 2 / `studio` 69 / `defaults` 81 / `host` 22 / `yaml` 233。

## 2. 静态断言（34/34 exit0）

- index.js：code 行无 createRequire / require.resolve / require(；**无** bare @wbohui123 import；studio static import 与 canvasClientPath 都已指向 `./vendor/node_modules/@wbohui123/...`；旧 `./vendor/@wbohui123` 路径 0；inject 合并、vendor-relative canvasBundle readFile、/blueprint-view mount、studioApply(ctx,{}) 与 dispose wrapper 保持。
- install.ps1 两行 vendor 递归 copy 保留（新布局下 temp smoke 实测 480 files）。
- `插件目录.js`：无 createRequire；无 `.resolve('@wbohui123…`；`new URL('../../blueprint/', import.meta.url)` + `existsSync(join(本地bundle根,'package.json'))` 使用本地 vendor bundle。
- vendor JS（311 个）：`.resolve('@wbohui123…`/`require.resolve('@wbohui123…` 命中 **0**。bare `from/import()/require() '@wbohui123/…'` 仅 6 个文件（6 个 code.js）恰好如 F2 expected；unique specifiers 5。
- vendor bundle 资源目录在（plugins/presets/技能/大师/模板）；plugins 9 名列与安装版一致。
- **vendor SHA-256 与安装版 2.0.10**：478 snapshot 中 **477 相同**，唯一差异 = 有意补丁 `vendor/node_modules/@wbohui123/blueprint-host/src/插件目录.js`（只去掉上游 createRequire、改 bundle根；F1 fix）；`blueprint` bundle **71/71 SHA 全等**；missing 0。（不存在其它未记录内容改动）

### `git diff --check`（非阻断注记）

- `git diff --check 53f6180..HEAD` 仍 exit 2，且恰好 5 条皆在 vendor 上游原样文件（现路径带 node_modules）：3 条 EOF 空行 + 2 条 yaml trailing whitespace；`-- . ':(exclude)vendor'` exit0。
- `git diff --check 1867acc^..HEAD` **exit0**（F2 修 + review 范围干净）。不为了过 check 改上游字节。

## 3. 运行证明（Electron-as-Node + DSH installation fallback + deny hook）

普通 Node 仍因缺 `@deepseek-ai/dsh-llm`（DSH peer）不能直接 load vendored studio；安装版上游 studio 也一样，这是 DSH 提供平台包的预期边界（不是 @wbohui123 残留）。实际 run proof 用 `ELECTRON_RUN_AS_NODE=1` + `DSH_NODE_EXECUTABLE`，`module.registerHooks` 仅对 bare specifier 在正常解析失败时回退 `createRequire(app.asar/dsh/package.json).resolve()`（模拟 DSH app-boot 安装包层）。

### 3.1 index/从 studio 主运行 proof — **22/22 PASS**

- 全程 deny-hook（任何 bare `@wbohui123` 直接 blocked）**0 次命中**；fallback 仅 5 个 @deepseek-ai 名：`dsh-llm, dsh-session, cordis, dsh-native-command, dsh-session-store`；yaml 解析于 `vendor/node_modules/yaml`；249 unique resolved URL 无 profile @wbohui123。
- import `index.js` OK：name=`blueprint-sidebar-entry`，inject=`['webServer','sessionPersistence','agents','sessions']`。
- `apply(mock ctx)`：注册恰 2 条 `/studio` → `/blueprint-view`；warns=[]；dispose 可调不抛。
- handler 实际调用：`/blueprint-view/` 200 HTML 且 body=viewer.html；`/blueprint-view/canvas.js` 200 JS 含 `window.__BpView` 手术；`/blueprint-view/api/projects` 200 ok；`/studio/api/ui-language` 200 ok；`/studio/api/platform?项目=&加节点=1` 200 ok。

### 3.2 全资源 consumer — **20/20 PASS**

新建加载 host 的 插件目录 / 专家 / 大师 / 模板 / 装配 / 框架：
- `bundle根 = …\vendor\node_modules\@wbohui123\blueprint\`（new URL 带尾斜杠；全部消费路径在其下）；`自带夹`===…\plugins。
- `插件们(null).size = 9`，名单 exact：direct-write, experience-memory, experts, image-review, in-project, no-global-skills, system-guide, tactic-list, talk-reminder。
- `自带技能们 = 1`、`大师们 = 4`、自带模板 parsed=2（raw entries=3：2 目录+README）、`预设们=1(default)`、`预设框架夹('default')` / `自带大师框架夹('plan')` 均在 vendor bundle。
- deny-hook（bare @wbohui123 全禁）**0 次命中**；fallback=[]；resolved URL 无 profile @wbohui123。

### 3.3 6 个 code-bearing 插件 `载代码()` — **10/10 PASS**

| 插件 | 实际 import | 导出 |
|---|---|---|
| experience-memory | OK | hooks, tools |
| experts | OK | hooks |
| image-review | OK | hooks |
| in-project | OK | apply |
| tactic-list | OK | hooks |
| talk-reminder | OK | hooks |

- 6 个 `./code.js` 全部 `载代码()` 实际 import 成功且有导出；5 个 unique specifiers（记忆/index.js、插件/开场块.js、插件/看图.js、插件/边做边说.js、底座/工作空间.js）全部解析到 `…p18-standalone/vendor/node_modules/@wbohui123/blueprint-defaults/...`。
- code-proof 的 deny-hook 语义=「禁止解析到 profile/node_modules/@wbohui123；允许 vendor/node_modules 内本地解析」：**deniedInstalled=0**；fallback 仅 `@deepseek-ai/dsh-llm`；无 @wbohui123 fallback、无 profile 命中的 resolved URL。

## 4. 边界 / 非阻断

- 未改 live profile、未执行临时改名（本轮仍用 deny-hook + mock ctx + Electron-as-Node fallback）；未重启 DSH、未做真 viewer UI 回归。需要部署后按设计再做真机 200/UI 冒烟。
- 按设计 profile 仍保留 upstream `blueprint-preset`、只禁 blueprint-studio（部署前置，不在本轮状态；未改 cordis.patch.yml）。本报告不把保留 preset 的已知边界当新 finding。
- 普通 Node 缺 @deepseek-ai peers 的边界见 §3 首段（不是 @wbohui123 依赖）。
- 5 条 vendor 上游空白警告见 §2；非阻断。

## 5. 复现（%TEMP% 自建脚本，未入库）

| 命令 | 结果 |
|---|---|
| `node %TEMP%\w18-standalone-verify-f2-static.mjs` | **checks=34 fails=0** |
| `$env:ELECTRON_RUN_AS_NODE=1; & $env:DSH_NODE_EXECUTABLE %TEMP%\w18-f2-runtime-proof.mjs` | **checks=22 fails=0** |
| `… %TEMP%\w18-f2-resource-proof.mjs` | **checks=20 fails=0**（deny=[] fallback=[]） |
| `… %TEMP%\w18-standalone-verify-f2-code-proof.mjs` | **checks=10 fails=0**（6/6 loaded；5 unique vendor-only；deniedInstalled=0） |
| `node %TEMP%\w18-standalone-verify-inline.mjs` | OK 2/2（5580/96, 69386/1350） |
| temp-profile `install.ps1 -Profile <temp>` | exit0；dest vendor=480；new path True；old False |
| `git diff --check 53f6180..HEAD` / `1867acc^..HEAD` | exit2 5 upstream warnings / **exit0** |

## 6. 判定

**PASS** — F1 blocker（残留 `@wbohui123/blueprint/package.json` createRequire.resolve + 缺 bundle 资源）与 F2 blocker（6 插件裸 @wbohui123 import 在旧 vendor/@wbohui123 布局下找不到）均已在 `f5faf92` + `1867acc` 修复并独立重验：**static 34/34、runtime 22/22、resources 20/20、six-plugin imports 10/10 = 86 项 exit0**。唯一 snapshot 差异是 F1 有意补丁的 host 插件目录（477/478 same；bundle 71/71 same）；无新阻断。
