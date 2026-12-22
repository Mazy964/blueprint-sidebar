# W18·F2 查：vendor/node_modules 布局 review（w18-standalone-review-f2）

- 审查对象：p18/standalone 分支 1867acc delta（父 3b52879，t198 实现）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings；F2 blocker 已消除）

## 0. 结论一页

t198 F2 修复正确：git mv vendor/@wbohui123 → vendor/node_modules/@wbohui123（245 文件 R100，旧路径不存在/新路径存在）；
index.js 两处路径同步改对；裸 `@wbohui123/…` 经 node_modules 命中，6 个 bundle 插件 载代码() 全 OK。无残留旧路径。

## 1. 挪目录 / index.js 路径

- git mv：245 文件 R100（纯重命名无内容改）；Test-Path 旧 `vendor/@wbohui123`=False、新 `vendor/node_modules/@wbohui123`=True、canvas/client.js 在新路径。
- index.js 改 2 处：studio static import → `./vendor/node_modules/@wbohui123/blueprint-studio/src/index.js`；canvasClientPath → `./vendor/node_modules/@wbohui123/blueprint-canvas/client.js`。grep 旧 `vendor/@wbohui123`（非 node_modules）引用=0。
- vendor/README 补一句「@wbohui123 packages live under node_modules → bare imports resolve locally (W18·F2)」。

## 2. imports 全解析 / 6 插件载代码成功

- 相对 import 重扫 159 JS missing0；consumer probe：bundle根=vendor/node_modules/@wbohui123/blueprint、自带夹/技能/大师/模板/presets/预设框架/自带大师框架全在新路径，计数 9/1/4/2/1 与安装版一致。
- 6 个 code-bearing 插件（experience-memory/experts/image-review/in-project/tactic-list/talk-reminder）裸 `from '@wbohui123/blueprint-defaults/src/…'` 现经 node_modules 命中；t198 F2 runtime proof（Electron-as-Node）9/9，载代码() 全 OK（exports hooks/tools/hooks/apply/hooks/hooks），5 unique 裸导入全解析到 vendor，badInstalled=0。
- runtime proof 22/22（fallback 仍仅 5 个 @deepseek-ai peers）。

## 3. 无泄漏 / 无残留

- 245 R100 纯移动零内容改动（上游字节仍原样）；无新增 fetch/timer/observer；node --check exit0、diff --check0、worktree clean。

## 4. 非阻断标注（非 findings）

1. plain Node 4/6 直接 load、余 2 缺 @deepseek-ai/dsh-llm——那是 DSH peer（非 @wbohui123），实际 Electron-as-Node 运行环境 9/9 全过，无害。
2. 6 个 code.js 的裸导入按上游字节原样保留（不本地改），靠 node_modules 布局解决——正确取舍（快照固定含义，升级重 vendor）。

## 5. 验证命令

- node --check index.js → exit 0
- Test-Path 旧 vendor/@wbohui123=False / 新 vendor/node_modules/@wbohui123=True
- grep index.js 旧 `vendor/@wbohui123`（非 node_modules）= 0
- git diff 3b52879..HEAD --check → exit 0（无空白告警）
- git status --porcelain → 干净
