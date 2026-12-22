# W19 查：preset 注册独立化 review（w19-preset-review）

- 审查对象：p19/preset 分支 diff（基线 29fbf47 → HEAD 3b1cfd2，t201 实现）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t201 实现正确：4 包补 package.json+README（hash 8/8 与上游一致，exports 生效）；register-preset.mjs 只改解析（profileRequire→本地Require）；
index.js 静态 import preset + inject 合并含 agentPresets + apply 异步接线；无残留 profile 解析。

## 1. package.json/README 与上游一致 / exports

- 从安装版 2.0.10 拷 8 文件（4 包 package.json+README），hash 8/8 一致。
- exports 生效：host `./节点插件`→src/节点插件.js、studio `.`/`./media-settings`、canvas `./client`→client.js、defaults `./src/*`（裸 `@wbohui123/blueprint-defaults/src/…` 经此命中）。main 齐（host/studio/defaults=src/index.js、canvas=index.js）。

## 2. register-preset 改动只限解析

- 删 `join` import（不再用）；`profileRequire = createRequire(join(ctx.profileContext.dir,'package.json'))` → `本地Require = createRequire(import.meta.url)`；`sourceEntries` 用 `本地Require.resolve(row.name)`。
- 逻辑（canonical/readFile/yaml parse/sourceEntries 递归/apply 注册）不动；无残留 ctx.profileContext/profileRequire（grep=0）。
- 解析正确：createRequire(import.meta.url) 从 vendor/node_modules/@wbohui123/blueprint/ 上走命中 vendored 兄弟包（blueprint-host/…）。

## 3. index.js preset 接线 / inject

- static `import { apply as presetApply, inject as presetInject } from './vendor/node_modules/@wbohui123/blueprint/register-preset.mjs'`。
- inject = `[...new Set(['webServer', ...studioInject, ...presetInject])]` → webServer/sessionPersistence/agents/sessions/**agentPresets**（去重）。
- apply 在 studioApply 后 `try { Promise.resolve(presetApply(ctx)).catch(e=>log(...)) } catch (e){ log(...) }`——async apply 的同步/异步异常都吞并记 log、不阻断 /blueprint-view。

## 4. 无残留上游解析 / 部署

- 无 @wbohui123 fallback/上游路径；fallback 仅 5 个 @deepseek-ai peer（DSH 本体，预期）。
- **非阻断**：profile（cordis.patch.yml）未改（repo only）——部署须 disabled ids：preset-blueprint、blueprint-canvas、blueprint-brand、blueprint-files、blueprint-media-page、blueprint-platform、blueprint-media（叠加 W18 的 blueprint-studio），否则上游插件双注册/双挂。

## 5. 验证命令

- node --check index.js + register-preset.mjs → exit 0/0
- grep register-preset profileContext/profileRequire = 0
- 4 包 package.json exports/main 齐（host/studio/canvas/defaults）
- git diff 29fbf47..HEAD --check → exit 0（无空白告警）
- git status --porcelain → 干净
