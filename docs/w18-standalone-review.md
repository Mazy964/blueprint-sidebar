# W18 查：独立化 code review（w18-standalone-review）

- 审查对象：p18/standalone 分支 diff（基线 53f6180 → HEAD a770c4e，t192 实现 + t191 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings；/studio 双挂防护依赖 profile 部署步骤，见 §3）

## 0. 结论一页

t192 实现正确：vendor 406 文件 SHA-256 全等（missing/mismatch/extra 0）、index.js 静态 import studio + inject 合并 + apply 先 studioApply 再挂 /blueprint-view +
canvas 读 vendored 相对路径、无 require.resolve/裸 @wbohui123 上游依赖、license 按实（AGPL-3.0-only + ISC）记录。
唯一需部署落实：profile cordis.patch.yml 给 blueprint-studio 加 disabled:true 防 /studio 双挂（design §4，本 commit 未含）。

## 1. vendor 完整 / 相对 import

- vendor 结构 = @wbohui123/blueprint-{canvas(client.js+LICENSE), studio(src 65 files), defaults(src+提示词), host(src)} + node_modules/yaml 2.9.1 + package.json{blueprint-vendor,module} + README；共 406 files。
- t192 全量对比 404 上游文件 SHA-256 全等、missing 0/mismatch 0/extra 0；vendor relative import 151 JS missing 0。
- 裸 `from 'yaml'`（blueprint-host/src 装配/模板/框架/条.js）由 Node 向上 node_modules 走查命中 vendor/node_modules/yaml——正确；vendor/package.json type:module 使 vendored ESM `import` 合法。

## 2. index.js import/inject/apply

- static `import { apply as studioApply, inject as studioInject } from './vendor/@wbohui123/blueprint-studio/src/index.js'`（相对 vendored 路径，非上游包）。
- inject = ['webServer', ...studioInject.filter(x=>x!=='webServer')]：studio 原文 4 项（webServer/sessionPersistence/agents/sessions）去重 webServer 后合并 → webServer 单份 + 三项。正确。
- apply：先 try studioApply(ctx,{})（挂 /studio）再挂 /blueprint-view；canvasBundle 读固定 canvasClientPath（fileURLToPath NEW URL ./vendor/...client.js），删 createRequire/resolveCanvasClient。
- dispose wrapper：先本地 dispose，再 studioDispose && studioDispose()（try/catch）。注：vendored studioApply 实际无 return（结尾注册 ctx.on('dispose')），studioDispose=null → conditional call 不报错，studio 清理仍由 ctx dispose 触发。正确。

## 3. 无 require.resolve / 无 /studio 双挂 / license

- 无 require.resolve('@wbohui123…)；grep 裸 `from/require('@wbohui123`（非 ./vendor 前缀）=0；index.js 仅 `from './vendor/@wbohui123/…'` 相对导入。
- **/studio 双挂**：本 commit 未改 profile cordis.patch.yml——部署前须按 design §4 给上游 blueprint-studio 加 `disabled:true`（并保留 blueprint-preset 与空 apply 前端包），否则上游 studio 与 vendored studioApply 同时挂 /studio。这是部署前置，非代码缺陷。
- license：vendor README 按实记录——四 blueprint-* 包 AGPL-3.0-only、yaml ISC，各包 LICENSE 已随拷（设计 §2 写 MIT 不实，t192 已纠正）。AGPL 传染性须在发布口径注明。

## 4. 非阻断标注（非 findings）

1. profile cordis.patch.yml 未含 `blueprint-studio disabled:true`（design §4 的部署步骤，须在部署前完成，否则 /studio 双挂）。
2. vendored studioApply 无返回值（studioDispose=null），清理依赖 ctx.on('dispose') 而非返回 dispose——wrapper 已兼容，语义与上游一致。
3. AGPL-3.0-only（非 MIT）传染性未在 index.js 头注/package.json 显式声明，vendor README 已记；建议发布口径补一句。

## 5. 验证命令

- node --check index.js → exit 0（t192 已跑）
- grep `require.resolve('@wbohui123` / 裸 from/import 上游 = 0（index.js 与 vendor 内）
- git diff 53f6180..HEAD --stat → index.js +38 / install.ps1 +3 / vendor 406 files（零越界）
- git diff a770c4e^ a770c4e --check → exit 0（无空白告警）
- git status --porcelain → 干净
