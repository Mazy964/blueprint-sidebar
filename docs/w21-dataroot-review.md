# W21 review —— 数据分开改动复核（t211）

- 日期：2026-12-22
- 审查人：reviewer-kimi（Agent Teams blueprint-ops-pipeline）
- 对象：commit efc4bfb（writer-glm，t210，分支 p21/dataroot）
- 基线：Wave21 计划 docs/blueprint-parity-modules-w21-dataroot.md（6a277d4，『代码改动（两处）』为冻结口径）
- 结论：**PASS**（无 finding；3 条 low 观察）

## 1. delta 核对（git show efc4bfb）

2 文件、2+/2-，严格等于计划的两处：

| # | 位置 | 改动 | 判定 |
|---|------|------|------|
| 1 | vendor/.../blueprint-defaults/src/外部agent/默认设置.js:16 | Agent设置数据根 兜底 `join(DSH_HOME||~/.dsh,'blueprint')` → `'blueprint-sidebar'` | ✓ env BLUEPRINT_DATA_HOME 优先保留；仓库根探测分支（existsSync 仓库根/blueprint/packages）保留——上游源码树内运行行为不变 |
| 2 | index.js:67 | projectList store `join(home,'blueprint','项目存储.json')` → `'blueprint-sidebar'` | ✓ home 推导（DSH_HOME||~/.dsh）与 Agent设置数据根兜底同式，两侧口径一致 |

## 2. 消费方覆盖（单点改即覆盖 实证）

Agent设置数据根 全仓仅 2 个调用点（git grep p21/dataroot）：
- 借来的/路径.js:10 `数据根 = Agent设置数据根(仓库根)` → 下游：项目存储(创建项目存储 dataRoot)、助理（助理会话.json）、任务廊预览缓存（index.js:3529）、打开文件夹 禁止们（:4979/:4997）、注册表.snapshot cwd（:4810/:4909）
- 默认设置.js:19 `创建Agent默认设置(dataRoot = Agent设置数据根())` → studio index.js:105 Agent默认设置

关键闭环：借来的/项目存储.js `file = join(dataRoot,'项目存储.json')` —— studio 写、index.js projectList 读，两处推导同式同值（$DSH_HOME/blueprint-sidebar/项目存储.json），读写同库 ✓

## 3. 残留扫描（p21/dataroot 全树 `git grep 'blueprint'` 逐条分类）

无遗漏的 ~/.dsh/blueprint 数据硬编码。其余 'blueprint' 字面均为非数据根用途：
- 缓存/临时：后台工具.js:91（~/.cache）、:125（tmpdir）、程序.js:170 / 看图.js:15 / 隔离.js:180（系统临时目录）
- clientInfo 名：ACP会话.js:138、Codex会话.js:152、Codex额度.js:102、MiniMaxCode.js:45
- MCP 服务名：Pi桥.mjs:4、分工MCP.js:12、分工MCP.mjs:53（serverInfo.name）
- 标签/枚举：会话.js:31（skills source）、本机会话来源.js:219（范围 'blueprint'）
- 提示词 bundle：路径.js:17（BLUEPRINT_PROMPT_DIR 可覆写；非数据根）
- 上游源码树探测：默认设置.js:15 existsSync(仓库根/blueprint/packages)——**必须保留**，否则源码树内运行误走 DSH_HOME
- DSH 自身目录：程序.js:25（profiles）、专家.js:23（$DSH_HOME/skills）、studio index.js:3278（storages/blueprint_tree）——非本项目数据根

## 4. 验证

- node --check（分支版本）：index.js exit 0；默认设置.js exit 0
- `git diff master p21/dataroot --stat`：仅计划文档（master 侧）+ 上述 2 行，无夹带

## 5. 观察（low，不阻塞）

- **O1 注释漂移**：借来的/路径.js:9 注释仍写『数据改放 $DSH_HOME/blueprint（11-21）』，现值为 blueprint-sidebar；建议后续文档/代码波顺手对齐。
- **O2 首跑残留共享路径**：借来的/项目存储.js `suggestedRoot = resolve(documents,'Blueprint','项目')` 未改——全新安装且未经队长数据迁移（无 项目存储.json）时，首跑建议根仍指 ~/Documents/Blueprint/项目（与上游共享）。计划将项目根分离放在队长迁移（写新 store defaultRoot=Documents/Blueprint-Sidebar/项目），代码两处改动严格符合冻结计划；建议运行验覆盖『迁移后默认根=新根』，并知晓 fresh-profile 边界。
- **O3 部署现场未同步**：local-plugins 实体目录仍是旧拷贝（同 W20.1 O1），里程碑完成后同步时本波两处需随分支一起上。

## 6. 复核命令留痕

- `git show efc4bfb`（2 文件 2+/2- 逐行核对）
- `git grep -n "'blueprint'" p21/dataroot`（16 处逐条分类）
- `git grep -n 'DSH_HOME' / 'blueprint-sidebar' / 'Agent设置数据根' p21/dataroot`
- `git show p21/dataroot:.../借来的/路径.js`、`.../借来的/项目存储.js`（数据根→项目存储.json 闭环）
- `node --check` 分支版两文件：exit 0 / 0