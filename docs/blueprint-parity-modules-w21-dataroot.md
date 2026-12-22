# Wave 21 · 数据分开（独立化第 3 条）

现状：两边共用 `~/.dsh/blueprint`（数据根 / 项目存储.json）与 `~/Documents/Blueprint/项目`。

## 目标
- 我们的数据根：`~/.dsh/blueprint-sidebar`；我们的项目根：`~/Documents/Blueprint-Sidebar/项目`
- 上游仍用 `~/.dsh/blueprint` + `~/Documents/Blueprint/项目`

## 代码改动（两处）
1) `vendor/node_modules/@wbohui123/blueprint-defaults/src/外部agent/默认设置.js:14-17` Agent设置数据根 的兜底 `'blueprint'` → `'blueprint-sidebar'`（env BLUEPRINT_DATA_HOME 优先级保留）。唯一另两个调用点：studio 借来的/路径.js:10 数据根、创建Agent默认设置 默认参。
2) `index.js:67` projectList 的 store：`join(home,'blueprint','项目存储.json')` → `join(home,'blueprint-sidebar','项目存储.json')`。

## 数据迁移（队长做）
- 复制 `~/.dsh/blueprint` → `~/.dsh/blueprint-sidebar`（含 助理/ 助理会话.json 等）
- 写新 `~/.dsh/blueprint-sidebar/项目存储.json`: defaultRoot = 新项目根，roots=[新项目根]
- 复制 `~/Documents/Blueprint/项目/测试项目` → `~/Documents/Blueprint-Sidebar/项目/测试项目`
- 重启 → 验：ours 列到 测试项目（copy），n=6；上游仍 old 数据

## 备注
- DSH 会话存储 (~/.dsh/sessions) 是 DSH 的；我们项目 cwd 变了 → 会话 slug 不同。节点 会话 id 是否还能解析待运行验（sessionPersistence.stat(id) 按 id）。