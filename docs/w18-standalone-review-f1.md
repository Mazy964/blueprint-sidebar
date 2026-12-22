# W18·F1 查：bundle vendor review（w18-standalone-review-f1）

- 审查对象：p18/standalone 分支 f5faf92 delta（父 d512688，t195 实现）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：needs_revision（F1 本体正确，但残留 F2 blocker：6 个 bundle 内建插件裸导入 @wbohui123 在 vendor 布局下失败）

## 0. 结论一页

t195 F1 本体正确：bundle 71 文件 SHA 全等、bundle根 改 vendor 相对路径（无 createRequire.resolve）、五消费者指向 vendor。
但独立化未完成——6 个 bundle 插件 code.js 含裸 `export * from '@wbohui123/blueprint-defaults/src/...'`，在当前 `vendor/@wbohui123`（不在 node_modules）布局下
载代码() 报 ERR_MODULE_NOT_FOUND（回归：旧 createRequire.resolve 走已装 node_modules 能命中）。判定 needs_revision，修法=把 @wbohui123 挪进 vendor/node_modules（见 §4）。

## 1. F1 本体验证（正确）

- bundle 快照：vendor/@wbohui123/blueprint 71 files / 110085 B，71/71 SHA-256 与安装版 2.0.10 全等（missing/extra/mismatch 0）；vendor 409→480。
- bundle根：blueprint-host/src/插件目录.js 删 createRequire/dirname，`bundle根 = fileURLToPath(new URL('../../blueprint/', import.meta.url))` + existsSync(join(本地,'package.json')) 成立即用，否则旧 ../../../ fallback；无 @wbohui123 bare resolve。正确（blueprint 与 blueprint-host 是 @wbohui123 下兄弟，'../../blueprint' 命中）。
- 五消费者：插件目录自带夹、专家.自带技能夹、大师.自带大师夹、模板.自带模板夹、装配.自带预设夹、框架.预设框架夹/自带大师框架夹 均落 vendor/@wbohui123/blueprint 下（plugins 9/skills 1/masters 4/templates 2/presets 1，与安装版实测一致；'模板3' 实为 2 目录 + README）。
- deny-hook：runtime 22 checks/0 fail + consumer 20/20（denied=[]，fallback=[]，所有路径 vendor）。

## 2. 残留 F2（blocker）

- 6 个 bundle 内建插件 code.js：`export * from '@wbohui123/blueprint-defaults/src/...'`（experience-memory→记忆、experts/开场块、image-review/看图、in-project/工作空间、tactic-list/开场块、talk-reminder/边做边说）。
- 这是**裸包名导入**，Node 需在 node_modules 里找 `@wbohui123/blueprint-defaults`；当前 `vendor/@wbohui123/blueprint-defaults` 不在任何 node_modules 链上 → 载代码() 直接 ERR_MODULE_NOT_FOUND。
- 回归性：t195 之前 host 用 createRequire.resolve 从已装 desktop node_modules 读 bundle，裸导入随之命中；vendoring 到 vendor/@wbohui123 后断链。t195 报告已如实标注（未修，留待裁决）。

## 3. 队长方案评估（挪进 vendor/node_modules）

把 `vendor/@wbohui123` 整体挪为 `vendor/node_modules/@wbohui123`，我核过各解析路径全部成立：
- 裸 `@wbohui123/blueprint-defaults/src/...` → vendor/node_modules/@wbohui123/blueprint-defaults（命中，F2 消除）。
- 裸 `yaml` → vendor/node_modules/yaml（位置不变，仍命中）。
- bundle根 `../../blueprint/`（blueprint-host/src/插件目录.js）→ vendor/node_modules/@wbohui123/blueprint（blueprint 仍是兄弟，命中）。
- studio `../viewer/界面语言.js`（界面语言.js:8-10 本包=../viewer，existsSync 命中即用）→ vendor/node_modules/@wbohui123/blueprint-studio/viewer（命中）。
- studio `../单价.json`（src/index.js:2221）→ 同目录上移一层（命中）。
- 模块类型：blueprint/package.json `type:module` 自罩 bundle；其余（studio/host/defaults/canvas）向上落到 vendor/package.json `type:module`。均不受挪位影响。
- **唯一需补**：index.js 两处 `./vendor/@wbohui123/…` → `./vendor/node_modules/@wbohui123/…`（:33 static import studio、:39 canvasClientPath）；install.ps1 `Copy-Item vendor\* -Recurse` 已能拷进 node_modules/@wbohui123，无需改。

## 4. findings

- F2（blocker）：6 个 bundle 插件 code.js 裸导入 `@wbohui123/blueprint-defaults`，在 `vendor/@wbohui123`（非 node_modules）下 ERR_MODULE_NOT_FOUND，6 插件（记忆/专家/看图/工作空间/开场块/边做边说）全部无法加载。requiredFix=把 `vendor/@wbohui123` 挪到 `vendor/node_modules/@wbohui123` 并同步 index.js 两处路径（方案见 §3，已核无其他解析问题）。

## 5. 验证命令

- node --check index.js → exit 0
- 71 文件 SHA-256 与安装版 2.0.10 全等（t195 已跑）
- grep 裸 `from '@wbohui123`（vendor 内非 ./ 前缀）= 6 处（即 F2 的 code.js）
- git diff d512688..f5faf92 --check → exit 0（无空白告警）
- git status --porcelain → 干净
