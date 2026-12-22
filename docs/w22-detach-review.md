# W22 review —— workspaceRegistry 解绑复核（t214）

- 日期：2026-12-22
- 审查人：reviewer-kimi（Agent Teams blueprint-ops-pipeline）
- 对象：commit 2443584（writer-glm，t213，分支 p22/detach，606a263 之上）
- 基线：Wave22 计划 docs/blueprint-parity-modules-w22-detach.md（39db665，四处改动为冻结口径）
- 结论：**PASS**（无 finding；3 条 low 观察）

## 1. delta 核对（git show 2443584：2 文件，7+/68-）

| 计划项 | 落实 | 判定 |
|--------|------|------|
| ① 项目分组.js 接项目分组 整体 no-op | 68 行实现（create workspace / attachSession / sessionTitle.rename / 名册·项目名·存储 三监听）整体删除，函数体 `void ctx; void projectRoot`，文件头注 W22 + 恢复指引（git 历史 606a263 前） | ✓ |
| ② index.js:4934 项目信息 去 create | create 行删除、留注释；返回 {项目,名字} 不变 | ✓ |
| ③ index.js:5213 workspaceOf: root => undefined | 已改；注释说明改名流程走自身存储 | ✓ |
| ④ 别动其它用途（删除项目 list/delete、助理 archive 等） | 见 §2，均未动 | ✓ |

## 2. create 漏网扫描（p22/detach 全树）

workspaceRegistry 残留共 5 处，逐条核对：
- **新项目.js:193 `registry.create`**：删除项目流程的**回滚**专用（trash 失败时按 removed 记录恢复登记）——计划明确保留项，非漏网 ✓
- index.js:4099：助理 工作区 getter → 助理.js:136 仅用 `archiveSession`（归档删对话）✓
- index.js:4534：项目们() `registry.list()` 只读 ✓
- index.js:4934 / 项目分组.js:1：W22 注释本身 ✓
- 全树再无其它 `.create(` / `?.create(` 触达 workspaceRegistry（含 index.js/client.js/assets）✓

## 3. 下游影响核对

- **改名流程**：项目名称入口.js:17 `保存手动项目名称(root, name, await workspaceOf(root))` → 借来的/项目名称.js `if (workspace && workspace.title !== name)` 有 undefined 守卫，落自身存储 ✓（writer 声明『走自身存储』实证）
- **同步项目名称**：原唯一调用方是被 no-op 的项目分组.js；现零调用（死导出，无害）
- **接项目分组 调用点** index.js:5111：返回值未使用，no-op 安全；无其它模块 import 项目分组.js ✓
- **canvas client.js 不消费 `要=目录`**（全文件 0 处）——我方主链路（viewer /blueprint-view/api/projects 读 项目存储.json + canvas /bp-studio/api）不依赖 registry ✓

## 4. 验证

- node --check（分支版本）：studio index.js exit 0；项目分组.js exit 0
- `git diff 606a263 p22/detach --stat`：仅计划内 2 文件，无夹带

## 5. 观察（low，不阻塞）

- **O1 我方 要=目录/项目根们 同步收窄**：/bp-studio/api/history?要=目录（index.js:3412）与 平台入口 项目根们（:5230→平台入口.js:1031/1098/1140）同源 registry.list()——W22 后我方项目同样不再出现在这两个接口里。viewer/canvas 主链路不消费（§3）；平台入口『所有项目』fan-out 收窄为当前项目，其它项目靠既有 SSE+轮询兜底。属计划内取舍（彻底分开的镜像效果），运行验可顺带确认画布多项目刷新无异常。
- **O2 会话自动标题停用**：原项目分组会按名册给节点会话 sessionTitle.rename（DSH 会话列表显示『id 名』）；no-op 后不再自动命名。计划项①明确整体停用，纯外观层。
- **O3 部署现场未同步**：local-plugins 实体拷贝仍是旧版（同前波 O 项），里程碑后随分支一起上；且 W22 计划列了队长后续（删已登记『测试项目』workspace 条目）才能完全收口。

## 6. 复核命令留痕

- `git show 2443584`（逐 hunk 核对 3 处改动）
- `git grep -nE 'workspaceRegistry.{0,30}create|registry\.create' p22/detach`（唯一残留=新项目.js:193 回滚）
- `git grep -n 'workspaceRegistry' p22/detach`（5 处逐条分类）
- `git grep -n 项目们 / 同步项目名称 / 接项目分组 / 项目名称HTTP p22/detach`（下游影响链）
- `node --check` 分支版两文件：exit 0 / 0