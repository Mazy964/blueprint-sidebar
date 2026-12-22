# W24 · 「启用原版」duplicate prefix route "/studio" 的排查与恢复

## 现象
- 22:56 用户启用原版后出现 `webserver: duplicate prefix route "/studio"`。

## 排查
- 22:56:26 profile `package.json` 被改：`dsh.profile.bundles` 末尾有 `@wbohui123/blueprint`（28 条）。cordis.yml 注释：插件树 = bundles patch + cordis.patch.yml。
- 试过把它从 bundles 去掉 → 重启 → `/studio` **404**（路由彻底没了）→ 证明 bundle 是上游唯一来源，不能去。
- 重新加回 bundles（28 条）→ 重启（GUI 60736，后 1117460 窗）→ `/bp-studio/` 401、`/studio/` 401（都=路由在，未鉴权）。
- iframe 内 fetch：`/bp-studio/api/history?要=树` 200（n=6，项目=新路径）；`/studio/api/history?要=目录` **200**，项目们=[旧路径 测试项目, cm911]。

## 结论
- duplicate 是『热启用』那一刻的：运行时再应用 bundle 的 patch 又注册了一遍 /studio。**重启 DSH 后冷加载只有一份 → 两立并存正常**（/bp-studio 200 + /studio 200 + n=6）。
- `cordis.patch.yml` 未变：blueprint-layout disabled:true；blueprint-studio 等 8 个 disabled:false；ui-layout disabled:false。
- 期间 22:59 去掉过 bundle（导致 /studio 404），00:52 已加回并重启恢复。备份：package.json.bak-w24-20261222（是启用后的）。