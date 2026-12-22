# Blueprint vendor snapshot

This directory is a pinned, offline snapshot of the Blueprint 2.0.10 runtime needed by the Blueprint Sidebar plugin. The `@wbohui123` packages live under `node_modules/`, so bare imports from the built-in bundle plugin code resolve locally (W18·F2).

- `@wbohui123/blueprint-canvas/client.js` — snapshot of @wbohui123/blueprint-canvas 2.0.10 (client.js only).
- `@wbohui123/blueprint-studio/src/**`, `viewer/界面语言.js`, `viewer/英文.json`, `单价.json` — snapshot of @wbohui123/blueprint-studio 2.0.10. The two viewer files are runtime imports of `src/界面语言.js`; `单价.json` is read by studio for model pricing.
- `@wbohui123/blueprint-defaults/src/**` + `提示词/**` — snapshot of @wbohui123/blueprint-defaults 2.0.10.
- `@wbohui123/blueprint-host/src/**` — snapshot of @wbohui123/blueprint-host 2.0.10.
- `@wbohui123/blueprint/**` — complete @wbohui123/blueprint 2.0.10 bundle: `plugins/` (9), `技能/` (1), `大师/` (4), `模板/` (2 templates + README), `presets/` (1), plus `agent.cordis.yml`, `preset.yml`, `cordis.patch.yml`, `package.json`, `register-preset.mjs`, `LICENSE`, `README.md`.
- `node_modules/yaml/**` — yaml 2.9.1 (needed by blueprint-host).

The upstream `@wbohui123/blueprint` bundle and `@wbohui123/blueprint-*` packages are **AGPL-3.0-only** (package.json license field + GNU AFFERO GENERAL PUBLIC LICENSE v3, 19 Nov 2007); each keeps its upstream LICENSE file.
`yaml` 2.9.1 is **ISC** (Copyright Eemeli Aro) and carries its own LICENSE inside `node_modules/yaml/`.

Local W18·F1 patch: `@wbohui123/blueprint-host/src/插件目录.js` resolves its bundle root from the vendored sibling `../../blueprint/` (checked via `existsSync(join(..., 'package.json'))`) instead of resolving an installed package.

Local W19 patch: `@wbohui123/blueprint/register-preset.mjs` resolves its `@wbohui123` source rows with `createRequire(import.meta.url)` (vendored `node_modules`) instead of the profile's context. The four `blueprint-*` package directories also carry their upstream `package.json` (exports maps) and `README.md`.

Local W20 patch: the vendored preset id is `blueprint-sidebar` (`blueprint/preset.yml`) and `blueprint-host/src/会话.js` uses `预设名 = 'blueprint-sidebar'`, so the upstream `blueprint` preset (when re-enabled) and our preset can coexist. Apart from these patches, vendored source files are byte-identical to 2.0.10.

Snapshot date: 2026-12-22 (from the installed desktop profile). Upgrade by re-vendoring a fresh copy; upstream changes do not apply automatically.
