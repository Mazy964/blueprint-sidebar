# Wave 18 · 独立化：vendor 上游快照，去掉对已安装 @wbohui123 包的运行时依赖

用户：作为单独项目，不要互相引用（崩一个另一个也崩）。

## 现状耦合
- index.js:43-47 require.resolve('@wbohui123/blueprint-canvas/client') → 读已安装 canvas client.js，内存手术后供 /blueprint-view/canvas.js
- viewer 调 /studio/api/{platform,rpc,history,stream,project,subagents,external,materials,material,masters,skills,node} → 上游 blueprint-studio 插件挂的路由
- 上游由 DSH profile 的 @wbohui123/blueprint bundle（cordis.patch.yml）加载：preset-blueprint / blueprint-canvas / blueprint-brand / blueprint-files / blueprint-media-page / blueprint-platform / terminal-* / blueprint-studio / blueprint-media；profile cordis.patch.yml 已 disabled blueprint-layout + insert blueprint-sidebar-entry

## 目标
- 仓库自带 vendor 快照：blueprint-canvas / blueprint-studio / blueprint-defaults / blueprint-host（同版本 2.0.10；相对 import 结构 ../../blueprint-defaults/... 需保持同名兄弟目录）
- 我们 index.js 自己挂 /studio 路由（import vendored studio 的 apply；inject 合并 webServer,sessionPersistence,agents,sessions）
- canvas client 从 vendor 读（本地路径，不再 require.resolve 上游包）
- profile 配置禁掉被替换的上游插件（至少 blueprint-studio；其他见设计）
- 验收：重启后 viewer 正常；最好能证明没有已安装 @wbohui123 也能跑

## 调查事实
- studio export: name='blueprint-studio' · inject=['webServer','sessionPersistence','agents','sessions'] · export function apply(ctx, config) index.js:2634 · 默认挂载='/studio'
- studio imports: blueprint-defaults ×66 · blueprint-host ×15（相对路径）
- host package dependency: yaml（npm，非 @wbohui123）
- 大小: canvas 1501KB · studio 995KB · defaults 603KB · host 245KB
- @wbohui123/blueprint bundle: plugins 9KB + presets 1KB + cordis.patch.yml（注册 preset-blueprint 等）