# Wave 19 · 独立化收尾：vendor preset 注册 + 禁掉剩余上游 bundle 插件

W18 后残留的上游加载：@wbohui123/blueprint bundle 的其它插件仍由 DSH 加载：
- preset-blueprint（@wbohui123/blueprint/register-preset）→ 注册 'blueprint' agent 预设（节点会话用）
- blueprint-canvas / blueprint-brand / blueprint-files / blueprint-media-page / blueprint-platform / blueprint-media(studio media-settings) → apply 全是空函数（纯前端）→ 可禁

## 修法
1. vendor 4 包的 package.json（+README）从上游 2.0.10 拷入 vendor/node_modules/@wbohui123/blueprint-*/（含 exports map：host 的 ./节点插件 → ./src/节点插件.js 等）；现在 vendor 没 package.json → 裸子路径解析不了。
2. 改 vendor/node_modules/@wbohui123/blueprint/register-preset.mjs：sourceEntries 里 `profileRequire.resolve(row.name)`（profileRequire=createRequire(profileContext.dir)）→ 改为 createRequire(import.meta.url).resolve(row.name)（vendored node_modules → vendor 的 host）。
3. index.js：静态 import vendored register-preset 的 apply/inject；inject 加 agentPresets；apply 里（studioApply 后）调用 preset apply（async → 接 promise catch）。
4. profile cordis.patch.yml：追加 disabled: true 的 ids：preset-blueprint, blueprint-canvas, blueprint-brand, blueprint-files, blueprint-media-page, blueprint-platform, blueprint-media。（terminal-* 是 @deepseek-ai 的，留着）
5. 部署 install.ps1 → 重启 → 验：/studio/api 200；n=6；预设已注册。

## 依据
- register-preset.mjs: inject ['agentPresets']，ctx.effect(()=>ctx.extend({baseUrl}).agentPresets.register({...metadata,plugins}), 'Blueprint canonical preset')
- preset.yml + agent.cordis.yml → plugins rows 含 '@wbohui123/blueprint-host/节点插件'（需 vendor exports 可解析）
- 上游 package.json exports 例子：host {'.':'./src/index.js','./节点插件':'./src/节点插件.js'}；canvas {'./client':'./client.js'}