# 节点会话「思考强度」闸门取证（t20，2026-12-21 队长）

## 现象

「对节点说」POST 被接受、会话已开（宿主切到节点会话），但这一轮立刻失败：
> 本轮运行失败　请选择此节点的思考强度，再开始工作　UNKNOWN

没有完成轮 → 树里的 `缩略` 字段永远是空的 → 「缩略上砖」看不到字。

## 根因（源码行号）

- 抛错点：`blueprint-host/src/模型.js:26` — `校验节点模型()`：
  `档位?.efforts?.length && !档位.defaultEffort → throw '请选择此节点的思考强度，再开始工作'`。
  即：所选模型**提供思考档位但没有默认档**时，节点必须**显式**选一档。
- 节点模型存储：`blueprint-defaults/src/内核/节点.js:509-522` — `节点模型(库,编号)` / `设节点模型(库,编号,{provider,model,reasoningEffort?})`，
  存在 项目信息 表的 `节点模型键(编号)` 一行。
- 现场（信息.db 直读）：节点 N0–N3 均无 `节点模型:*` 行；项目信息 亦无 `模型` 行 →
  `校验节点模型(ctx, null)` 回退 `ctx.get('agentDefaultModel').currentSelection()`（模型.js:33-35）→
  当前 DSH 默认模型（GLM-5.3）有 efforts 无 defaultEffort → 第 26 行抛错。
- viewer 的「加节点」只发 `{项目,动作:'加节点',名字,关键信息?,上一层?}`（t2 实现）——**没带 模型 字段** → 所有 viewer 建的节点都踩这个闸门。

## 可行通道（改哪里、发什么）

### 通道 A（viewer 可做，推荐 P0）— 加节点时带 模型

- `平台入口.js:670`（加节点分支）：`if (!外置 && 要.模型?.provider && 要.模型?.model) 设节点模型(库, 编号, 要.模型)`。
- `平台入口.js:778-781`（改节点分支）：`要.模型 !== undefined → 设节点模型`。
  → **对已有节点补设档位**也可走 `动作:'改节点', 编号, 模型:{provider,model,reasoningEffort}`。
- 模型目录（给下拉框用）：`blueprint-canvas/加节点.js:166-172` —
  `POST /studio/api/rpc {method:'llm.models', payload:{}}` → `data.ok ? data.value : …`；
  value 形如 `{groups:[{id,name,models:[{id,name,reasoning:{efforts:[{id,name,description}],defaultEffort}}]}], default?}`（加节点.js:176-216 的读法）。
- 提交形状（`加节点.js:145` 模型干净 的清洗规则）：
  `模型: {provider: String, model: String, ...(reasoningEffort ? {reasoningEffort: String} : {})}`
- 目录默认档：`默认 = 选?.reasoningEffort || 模型.reasoning.defaultEffort || ''`（加节点.js:180）；起始档偏爱 high（加节点.js:157-159）。
- **注意**：`efforts.length>0` 的模型，viewer 的档位下拉必须让用户选（不能提交空档），否则仍抛同错。

### 通道 B（零代码，人工立即解锁）— 节点会话里用 DSH 原生模型菜单

- `blueprint-host/src/节点插件.js:141-169`：节点插件**接管 sessionController.selectModel**——
  在节点会话的模型选择器里选「模型 + 思考档」→ `校验节点模型(请求) → 设节点模型(库,节点.编号,selected)`。
- 即：切到 N1 会话 → 输入框的模型/思考强度菜单里选一个档 → 再对节点说 → 即可开工（缩略也有字了）。
- `节点插件.js:174-178`：`agent/request` 预检同样会在缺档时抛这个提示。
- `节点插件.js:198-207`：`agent/created` 时 `同步节点模型`——开会话时就把节点模型固定进会话。

### 通道 C（项目级）— 设模型

- `平台入口.js:938-941`：`{动作:'设模型', provider, model, reasoningEffort?}` → `设项目模型(库,{...})`。
- 效果：新节点/未设模型节点沿用项目模型（模型.js:33-35 优先 节点模型 → 项目模型 → 默认）。

## 给 writer 的实现指令

**P0（viewer.html 加节点/对节点说 表单）**：加两个下拉「模型」「思考强度」：
1. 首次打开表单时 `POST /studio/api/rpc {method:'llm.models'}` 取目录（缓存；失败展示 message）；
2. 模型下拉 = `groups`（服务商组 + 模型）；选中后按 `reasoning.efforts` 填档位下拉（默认 defaultEffort 或 high 起始档；**efforts 非空且无默认时必须让用户选**）；
3. 提交 `加节点` 时带 `模型:{provider, model, reasoningEffort}`（不加模型＝跟项目，可留空选项）；
4. （可选）对已有节点：`改节点 {编号, 模型}` 补设档位——N0/N1 已在跑（无档→失败）可用它修。

**P1**：`设模型` 项目级默认入口；`对节点说` 前若节点无档自动引导选档。

**验收**：选带档模型（如 GLM-5.3 的某一档）→ 加节点 → 对节点说 → 轮次不再报「请选择此节点的思考强度」→ 完成后 缩略 上砖。

## 旁证

- 错误字面量在 `blueprint-studio/viewer/英文.json:6`（「请选择思考强度」）等 i18n 亦出现，指向同一闸门。
- 现场 DB（测试项目/系统文档/信息.db）：项目信息 5 行（版本/连线已迁移/编号到/节点已读关系×2）无 模型；节点 4 行无模型列（模型存 项目信息）。

## P0 实现与实测（12-21，v27，commit cb3cb7c）

- viewer.html 加节点表单加「模型」「思考强度」下拉（目录 POST /studio/api/rpc llm.models）。
- 实测：选 DeepSeek-V4.1-Flash → 思考强度自动 High → 起名「档位测试」→ 已加节点：N4 档位测试。
- db 确认：项目信息 节点模型:N4 = {"provider":"deepseek-official","model":"deepseek-flash","reasoningEffort":"high"}。
- 对节点说 N4 → 宿主切到 N4 会话 → 「请只回复两个字：收到」→ 模型回「收到」→ 已完成，用时 2 秒 → **缩略上砖**（db 缩略=收到，画布 N4 砖显示「收到」）。
- 独立复审：待成员限额恢复后补（v27 为队长直写）。
