# Blueprint vendor snapshot

This directory is a pinned, offline snapshot of the Blueprint 2.0.10 runtime needed by the Blueprint Sidebar plugin.

- `@wbohui123/blueprint-canvas/client.js` — snapshot of @wbohui123/blueprint-canvas 2.0.10 (client.js only).
- `@wbohui123/blueprint-studio/src/**`, `viewer/界面语言.js`, `viewer/英文.json`, `单价.json` — snapshot of @wbohui123/blueprint-studio 2.0.10. The two viewer files are runtime imports of `src/界面语言.js`; `单价.json` is read by studio for model pricing.
- `@wbohui123/blueprint-defaults/src/**` + `提示词/**` — snapshot of @wbohui123/blueprint-defaults 2.0.10.
- `@wbohui123/blueprint-host/src/**` — snapshot of @wbohui123/blueprint-host 2.0.10.
- `node_modules/yaml/**` — yaml 2.9.1 (needed by blueprint-host).

The upstream `@wbohui123/blueprint-*` packages are **AGPL-3.0-only** (package.json license field + GNU AFFERO GENERAL PUBLIC LICENSE v3, 19 Nov 2007); each package keeps its upstream LICENSE file (see `@wbohui123/blueprint-*/LICENSE`).
`yaml` 2.9.1 is **ISC** (Copyright Eemeli Aro) and carries its own LICENSE inside `node_modules/yaml/`.

Snapshot date: 2026-12-22 (from the installed desktop profile). Upgrade by re-vendoring a fresh copy; upstream changes do not apply automatically.
