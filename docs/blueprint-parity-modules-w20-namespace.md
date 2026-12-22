# Wave 20 · 命名空间分离（让 blueprint-sidebar-entry 与上游 blueprint 同 DSH 并存）

用户：做（1 路由前缀 + 2 preset id；数据仍共用，3 待定）。

## 改动
1) `index.js`: studioApply(ctx, {}) → studioApply(ctx, { mount: '/bp-studio' })（studio 读 cfg.mount：index.js:2636；默认挂载 /studio:109）。
2) viewer.html + 11 个 assets（viewer-addplus/convo/extnode/extrun/files/media/ops2/questionnaire/slot/switcher/template）里 `/studio` 共 63 处 → `/bp-studio`（全量字符串替换；这些全是我们的 API 前缀）。
3) preset id：`vendor/node_modules/@wbohui123/blueprint/preset.yml` 的 `id: blueprint` → `blueprint-sidebar`；同步 `vendor/node_modules/@wbohui123/blueprint-host/src/会话.js:14` 的 `预设名 = 'blueprint'` → `'blueprint-sidebar'`（它被 7 处用：mount/meta.agentPreset）。
4) 部署后我（队长）把 profile 里 8 个上游 disabled 翻回 false（blueprint-layout 保持 disabled，一直如此）→ 两边并存。

## 不改
- 数据（信息.db / DSH 会话）仍共用 —— 用户说 3 待定。

## 验证
- static：grep 无 /studio 残留（除 docs）；preset id 一致。
- mock ctx：/bp-studio 挂载、viewer 路由仍 /blueprint-view。
- 重启后：我们的（/bp-studio/... 200）与上游（/studio/... 200）同活；n=6；两个 preset（blueprint + blueprint-sidebar）都注册。