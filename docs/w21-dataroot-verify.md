# W21 数据分开验证（w21-dataroot-verify，t212）

- 执行：t212 executor-kimi（2026-12-22）。对象：`C:/M_Date/ForFun/Blueprint-Sidebar-p21-dataroot`，分支 `p21/dataroot`，HEAD `efc4bfb582d4a1bf00cf94314057268857d60fc6`（writer-glm t210）。基线：Wave21 计划 `6a277d4`（两处代码改动为冻结口径）；review `ca5b5e0`（t211 PASS，master）。
- 范围：W21 数据分开（数据根 `~/.dsh/blueprint` → `~/.dsh/blueprint-sidebar`）独立验证——`Agent设置数据根` mock env 矩阵、index.js store 路径行为、数据相关 `'blueprint'` 残留扫描。仅新增本报告；未改源码，未动 profile，未重启 DSH，未做数据迁移（队长步骤）。

## 0. 结论：**PASS**（0 阻断 findings；3 条 low 观察沿用 review O1–O3，见 §5）

- `Agent设置数据根` env 矩阵 **9/9 PASS**：默认 → `~/.dsh/blueprint-sidebar`；`DSH_HOME` 重定向生效；`BLUEPRINT_DATA_HOME` 优先级保留；仓库根 `blueprint/packages` 探测分支保留。
- 写路径闭环：`创建Agent默认设置().write()` 只落 `<新根>/Agent默认设置.json`，旧根零写入，回读 `设过:true`。
- index.js store 路径行为 **8/8 PASS**：`<DSH_HOME>/blueprint-sidebar/项目存储.json` 被读取（roots=[rootA]、projX 列出 hasDb:true），同机旧 `<DSH_HOME>/blueprint/项目存储.json`（roots=[rootB]）完全未被读取。
- 数据根模式残留扫描：`join(...'blueprint'...)` 仅 2 处命中，均为必须保留的非数据根（仓库根探测、提示词 bundle）。
- `node --check` index.js / 默认设置.js exit0；`git diff --check master..p21/dataroot` exit0；两 worktree 验证前后 clean。

## 1. 改动 / 所有权 / 卫生

| 项 | 实测 |
|---|---|
| HEAD / branch / status | `efc4bfb5…` / `p21/dataroot` / clean |
| delta（master..p21/dataroot，排除 docs） | 2 files，+2/−2：index.js:67 store 路径、默认设置.js:16 兜底 | 严格等于冻结计划两处 |
| `node --check` | index.js exit0；默认设置.js exit0 |
| `git diff --check` | exit0 |
| worktree | 验证前后均 clean（mock 用临时 `@deepseek-ai/*` stub 与 %TEMP% 假数据目录已清） |
| 本验证改动 | 仅 master 新增 `docs/w21-dataroot-verify.md`；harness 留存 `.agent-teams/tmp-w21-dataroot.mjs` / `tmp-w21-store.mjs`（gitignored，可复跑） |

## 2. `Agent设置数据根` mock env 矩阵（9/9，exit0）

harness：`.agent-teams/tmp-w21-dataroot.mjs`，直接 import 分支版 `默认设置.js`（仅依赖同包 `开关.js`/`目录.js`，无宿主 peer）。

| # | 场景 | 期望 | 实测 |
|---|---|---|---|
| T0 | 前置：worktree 根无 `blueprint/packages` | false（走兜底分支） | ✓ |
| T1 | 无 env（默认） | `~/.dsh/blueprint-sidebar` | `C:\Users\Ma Ziyu\.dsh\blueprint-sidebar` ✓ |
| T2 | `DSH_HOME=<T>/fake-dsh` | `<T>/fake-dsh/blueprint-sidebar` | ✓ |
| T3 | `BLUEPRINT_DATA_HOME=<T>/custom-data`（叠加 T2） | env 优先 → `<T>/custom-data` | ✓ |
| T4 | 显式仓库根（含 `blueprint/packages`） | 返回仓库根本身（探测分支保留） | ✓ |
| T5a | `创建Agent默认设置()` fresh read | `设过:false` 默认值 | ✓ |
| T5b | `.write({Magpie启用:true})`（DSH_HOME=fake-dsh2） | 落 `fake-dsh2/blueprint-sidebar/Agent默认设置.json` | ✓ |
| T5c | 同次写 | `fake-dsh2/blueprint/` 零文件 | ✓ |
| T5d | 回读 | `设过:true` | ✓ |

消费方覆盖（静态复核与 review §2 一致）：`Agent设置数据根` 全仓仅 2 调用点——`借来的/路径.js:10 数据根`（下游 项目存储/助理/缓存/注册表 snapshot）与 `默认设置.js:19 创建Agent默认设置` 默认参；`借来的/项目存储.js:11 file = join(dataRoot,'项目存储.json')` 与 index.js:67 推导同式同值，读写同库闭环。

## 3. index.js store 路径行为（8/8，exit0）

harness：`.agent-teams/tmp-w21-store.mjs`（auto-proxy mock ctx + `@deepseek-ai/*` stub，跑完即删）。构造 `DSH_HOME=<T>/dsh`：新根 `blueprint-sidebar/项目存储.json`（合法格式 version:1/revision:0/defaultRoot:rootA/roots:[rootA]，rootA 下有 projX 含 系统文档/信息.db），旧根 `blueprint/项目存储.json`（roots:[rootB]，rootB 下有 projY）。

- `GET /blueprint-view/api/projects?fresh=1` → 200，`ok:true`。
- 返回 `roots == [rootA]`（新库）；**旧库 rootB 未被读取**。
- `projects == [projX]`（新根扫描）；projY（旧根）缺席；projX `hasDb:true`。
- 旁证：studio 侧 `借来的/项目存储.js` 在 import 时对伪新库做完整格式校验通过（version/revision/defaultRoot/roots 全合法）——读写两侧对新路径的解析都成立。

## 4. 数据相关 `'blueprint'` 残留扫描（p21/dataroot 全树）

- `git grep "'blueprint'"` code-only = **18 处**（docs 14 处不计），逐条分类与 review §3 一致：缓存/临时目录（~/.cache、tmpdir）、clientInfo 名（ACP/Codex/MiniMaxCode）、MCP 服务名（Pi桥/分工MCP×2）、skills source 标签、`范围` 枚举、提示词 bundle、仓库根探测——**无任何 `~/.dsh/blueprint` 数据根残留**。（review 计 16 处、本次计 18 处：均落在同一组非数据根类别，分类结论一致。）
- 数据根模式 `join(...'blueprint'...)` 残留 = **2 处，均为必须保留项**：默认设置.js:15 `existsSync(join(仓库根,'blueprint','packages'))`（源码树内运行探测，删则误走 DSH_HOME）；路径.js:17 `文字路径` 提示词 bundle（`BLUEPRINT_PROMPT_DIR` 可覆写，非数据根）。
- `blueprint-sidebar` 出现 6 处全为预期：index.js:36 name、index.js:67 store、默认设置.js:16 兜底、会话.js:14 预设名、preset.yml id、vendor/README.md W20 注记。

## 5. 观察（沿用 review，low，不阻塞）

| # | 级别 | 观察 |
|---|---|---|
| O1 | low | `借来的/路径.js:9` 注释仍写『数据改放 $DSH_HOME/blueprint（11-21）』——注释漂移，建议后续波顺手对齐。 |
| O2 | low | `借来的/项目存储.js:11 suggestedRoot = Documents/Blueprint/项目` 未改——fresh profile 且无迁移 store 时首跑建议根仍与上游共享；项目根分离按计划由队长迁移 store（defaultRoot=Documents/Blueprint-Sidebar/项目）实现，建议运行验覆盖『迁移后默认根=新根』。 |
| O3 | low | 部署现场 local-plugins 实体目录仍是旧拷贝（同 W20 O-系），里程碑完成后随分支同步。 |

## 6. 复验命令清单

1. `node .agent-teams/tmp-w21-dataroot.mjs <p21 worktree>` → 9/9 PASS exit0（env 矩阵 + 写闭环）。
2. `node .agent-teams/tmp-w21-store.mjs <p21 worktree>` → 8/8 PASS exit0（新旧库辨别，临时 `@deepseek-ai/*` stub 已删复验 clean）。
3. `git grep -n "'blueprint'" -- . ':!docs'` → 18 处逐条分类，无数据根。
4. `git grep -nP "join\([^)]*'blueprint'[^)]*\)"` → 仅探测与提示词 bundle 2 处。
5. `node --check index.js`、`node --check 默认设置.js` → exit0/exit0。
6. `git diff --check master..p21/dataroot` → exit0。

## 7. 总结论

W21 契约三项（`Agent设置数据根` 返回 `…/blueprint-sidebar`、index.js store 路径正确、无数据相关 `'blueprint'` 残留）全部满足，**PASS**。代码在 `p21/dataroot`（efc4bfb）待队长 merge；merge 后数据迁移（复制 `~/.dsh/blueprint`→`blueprint-sidebar`、写新 store、复制项目根）与运行验为队长后续步骤（计划『数据迁移』节）。