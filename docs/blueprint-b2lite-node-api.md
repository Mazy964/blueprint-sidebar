# B2-lite 节点创建 API 取证（blueprint-b2lite-node-api）

- 日期：2026-12-21；取证人：reviewer（审，只读带行号证据）；方式：**纯源码取证，未发送任何请求**（不往用户的 测试项目 里写节点，保住 t1 报告里待验的现场）
- 目的：为 viewer 补『加节点』能力提供契约依据——当前测试项目 0 节点、画布空白属预期（viewer.html:157 文案），要有东西可画必须能建节点
- 取证对象（版本实测均为 2.0.10）：
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-canvas\client.js`（下称 canvas）
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-studio\src\index.js`（下称 studio index）
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-studio\src\平台入口.js`（下称 平台入口）
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-defaults\src\内核\节点.js`（下称 内核节点）
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-studio\src\图纸实时.js`（下称 图纸实时）

## 0. 结论一页

**canvas 的『加节点』不走 /studio/api/rpc，走 POST /studio/api/platform**（canvas:6597）。请求体 = 面板表单字段 + 项目路径；响应 = `{ok, value:{编号}}`；错误 = 400 + `{ok:false, message}`。建完 studio 会推 SSE `blueprint.tree` 帧，viewer 现有监听（viewer.html:241-252）**直接能吃，零改动**。

最小可行请求（在项目根下建一个普通节点）：

```http
POST /studio/api/platform
Content-Type: application/json

{ "项目": "C:\\Users\\Ma Ziyu\\Documents\\Blueprint\\项目\\测试项目", "动作": "加节点", "名字": "第一个节点" }
```

- `名字` 是唯一必填的业务字段（内核节点:283-284 `要写名字`）；`类型` 缺省即 `普通`（平台入口:744），`上一层` 缺省即根（平台入口:361-362）。
- 成功响应：`{ "ok": true, "value": { "编号": "N0" } }`（平台入口:759/:1137；第一个节点编号 N0，内核节点:225-229）。

## 1. canvas 侧链路（面板提交 → HTTP 请求的确切形状）

| 环节 | 证据 | 说明 |
|---|---|---|
| 表单体构造 | canvas:2702-2713 `加节点要(上一层, {类型, 大师, 名字, 描述, 关键信息, 外部模型, 继承上下文, 分支, 模型})` | 返回 `{ 动作:'加节点', 上一层: 上一层 ?? null, 类型, 名字, 描述, 关键信息, [大师], [外部模型], [模型], [继承上下文, 分支] }`；客户端预校验：类型缺失『先选一种』、专家缺大师『要挑一个自定义节点』、空名『要写名字』（canvas:2704-2706） |
| 面板提交 | canvas:8226 `提交: (要, 目标) => latest.current.交面板(要, 目标)`；canvas:2962 注释『提交(要)：发 加节点，回编号』 | 表单 submit 组装 加节点要（canvas:3229）后交面板 |
| 交面板 | canvas:6836-6878；关键行 canvas:6865 `const 果 = await latest.current.平台({ ...要, 项目 })` | 非『改节点』路径把当前项目路径并入请求体 |
| 平台() 发送 | canvas:6584-6640；关键行 canvas:6597-6598 `fetch("/studio/api/platform", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...操作, 项目: root }) })` | **最终 HTTP 形状：POST /studio/api/platform，body = 表单字段 + 项目**；无项目时『加节点』会先走 onNeedProject 建项目（canvas:6593-6594，viewer 不需要——它已有项目） |
| 响应判定 | canvas:6599-6627 | `data.ok` 假 → throw `data.message`（含『不认识的动作：…』等兼容提示）；真 → 返回 `data.value`（canvas:6639） |
| 建后即读 | canvas:6635-6637 | 结构类动作（含 加节点）**POST 成功后立刻 loadProject(root, true) 重读一次树**，不等 SSE——viewer 可照抄这个『确定性优先』模式 |

注：canvas:6202-6209 的 `rpc(method,payload)`（POST /studio/api/rpc，包 `{method,payload}`）只用于 llm.models 等查询（canvas:2774-2775 读模型目录、canvas:8225），**不是节点创建通道**。

## 2. studio 服务端 handler（路由 → 动作分支 → 必需字段/默认值/错误文案）

| 环节 | 证据 | 说明 |
|---|---|---|
| 路由 | studio index:5282 `if (rel === '/api/platform') return managePlatform(req, res)`；studio index:5228 `managePlatform = 平台HTTP(json, { projectRootOf: 认项目, onChange: 根 => 图纸流?.update(根), … })` | 认项目 解析项目；**onChange 就是 SSE 推送钩子** |
| 项目认领 | studio index:4451-4462 `认项目` | `项目` 必须是**绝对路径**字符串（:4454 非绝对 → `项目要写文件夹的完整路径`）；resolve 后必须存在 `系统文档/信息.db`（:4456 → `这个文件夹不是 Blueprint 项目：${dir}`） |
| body 解析 | 平台入口:1088 `读身体(req, 项目请求上限)`；动作归一 平台入口:1091 | JSON body；`新建并行节点` 归一成 `加节点`（平台入口:365） |
| 外部类型闸门 | 平台入口:1119-1133 | 新建动作（含 加节点）只对外部 agent 类型（codex/claude-code/…）查就绪（:1132 `${名字} 尚未启用或未就绪…`）；**类型=普通 完全不查** |
| 节点动作分发 | 平台入口:1135 `节点动作(根, 要, …)` → 平台入口:630 `做节点动作` → 平台入口:731-733 `case '添加前置节点'/'插入前置节点'/'加节点':` | |
| 加节点分支 | 平台入口:733-760 | 逐字段语义见 §3 |
| 内核开节点 | 内核节点:243-245 `开节点(库, {类型='普通', 名字, 描述='', 上一层, 专家=null, …})` → :268-309 `开一个` | 名字必填（:283-284 `const 名 = 文(名字 ?? '') || 大师; if (!名) throw new Error('要写名字')`）；专家类型必填大师（:282）；插入/并行互斥（:271 `请选择一个新建位置`）；编号 = `N${下一个号}`（:225-229，第一个节点 N0）；写『开节点』事件（:301） |
| 首节点命名联动 | 平台入口:451-458/:462 | 文件夹名匹配 `^新项目( \d+)?$` 时项目**显示名**跟随首节点名（文件夹不改名）；测试项目 不匹配，无影响 |
| 成功包装 | 平台入口:1137 `if (节点的 !== undefined) { onChange?.(根); return json(res, 200, { ok: true, value: 节点的 }) }` | **回 200 + `{ok:true, value:{编号}}`；onChange(根) 触发 SSE** |
| 错误包装 | 平台入口:1194-1195 `catch → json(res, e.码 || 400, { ok:false, message })` | 一律 400（除非错误带 码）+ `{ok:false,message}`；未知动作 平台入口:1190 `不认识的动作：${要.动作}` |

## 3. 请求体字段全表（加节点）

| 字段 | 必需性 | 语义/默认值 | 证据 |
|---|---|---|---|
| `项目` | **必需** | 项目文件夹完整绝对路径（零节点新项目只能这样认） | studio index:4451-4457；平台入口:6（头注释） |
| `动作` | **必需** | 固定 `"加节点"` | 平台入口:733 |
| `名字` | **必需** | trim 后非空，≤60 字（超长**截断**不报错） | 内核节点:283-284（空 → `要写名字`）；平台入口:744 `长度(要.名字, 60)`；平台入口:336 |
| `类型` | 可选 | 缺省 `"普通"`；外部类型（codex/claude-code/antigravity/pi/kimiCode/miniMaxCode/grok）须该 agent 已启用就绪 | 平台入口:744 `要.类型 || '普通'`；平台入口:1119-1133 |
| `上一层` | 可选 | 母节点编号字符串（如 `"N0"`）；**null/undefined/空串 → 根层** | 平台入口:739 + :361-362 `上一层Of` |
| `描述` | 可选 | 卡上那一行；**缺省 = 关键信息的第一行**；≤600 字截断 | 平台入口:736 + :359 `第一行`；:744 `长度(描述, 600)` |
| `关键信息` | 可选 | 写进节点自己的文件（≤20_000 字截断），并记进原话流水 | 平台入口:749 + :753 |
| `大师` | 仅专家类型必需 | 专家名；类型=普通时忽略 | 平台入口:744 `专家: 要.大师 || null`；内核节点:282 |
| `外部模型` | 仅外部类型 | `{ model, effort }` | 平台入口:735/:746 |
| `模型` | 可选 | dsh 节点自己的 `{ provider, model, reasoningEffort? }` | 平台入口:748 |
| `继承上下文` | 可选 | `true` 且有 上一层：新节点会话从母节点最后一轮分叉（建好但不开工） | 平台入口:740/:754-757 |
| `插在前面`/`并行目标`/`独立` | 可选 | 前置插入/并行母组/根层独立摆放 | 平台入口:737/:744-745；内核节点:271-279 |

## 4. 响应形状

**成功（HTTP 200）**：

```json
{ "ok": true, "value": { "编号": "N0" } }
```

（带 `继承上下文: true` 时 `value` 多一个 `"继承了": true|false`，平台入口:757；其余字段一概不回——**响应里没有新节点详情，要靠重读树/SSE 拿画面**。）

**失败（HTTP 400）**：

```json
{ "ok": false, "message": "要写名字" }
```

实测可触发的 message 字面量（全部带行号）：

| message | 触发条件 | 证据 |
|---|---|---|
| `项目要写文件夹的完整路径` | 项目非绝对路径 | studio index:4454 |
| `这个文件夹不是 Blueprint 项目：<dir>` | 路径下无 系统文档/信息.db | studio index:4456 |
| `找不到这个项目` | 认项目返回空（如 session 路径解析失败） | 平台入口:1104 |
| `要写名字` | 名字 trim 后空且非专家 | 内核节点:283-284 |
| `专家节点要写是哪位大师（专家）` | 类型=专家 未给 大师 | 内核节点:282 |
| `请选择前置节点要连向的目标` | 添加前置节点类缺 插在前面（纯 加节点 不触发） | 平台入口:738 |
| `请选择一个新建位置` | 插在前面 与 并行目标 同给 | 内核节点:271 |
| `<Agent 名> 尚未启用或未就绪，请到 Agent 选择检查` | 外部类型未就绪 | 平台入口:1132 |
| `不认识的动作：<动作>` | 动作名拼错 | 平台入口:1190 |

## 5. SSE 推送链（task 第 4 项：建完节点 viewer 能不能直接吃到）

**结论：能，viewer 现有监听零改动直接命中。**

链路（全部带行号）：

1. POST 加节点 成功 → 平台入口:1137 `onChange?.(根)` → studio index:5228 `onChange: 根 => 图纸流?.update(根)`。
2. `图纸流.update(根)`（图纸实时:83-86）对 `item.root === 根` 的项目 `schedule(item)`；**前提是该项目已被 track**——viewer 的 selectProject→loadTree 走 GET /studio/api/history?要=树 时 studio 已 `await 图纸流.track(根, 根, 值)`（studio index:4525），所以在 viewer 流程里永远满足。
3. 双保险：加节点事务会改 系统文档/信息.db，图纸实时:74-77 的目录 watcher 与 :72 的 信息.db 文件签轮询也会触发 schedule（还会推 `blueprint.roster_changed` 帧，viewer 忽略之，无害）。
4. schedule → run（图纸实时:29-47）：合并窗 250ms、同项目最少间隔 1s（图纸实时:22/:26）→ 重读树 → `JSON.stringify` 与上次**逐字节比对**，变了才推（:39-41）。
5. 推出的帧（图纸实时:42）：`{ type: 'blueprint.tree', 项目: <项目根路径>, root: <项目根路径>, tree: { 根们, 节点们, … } }`。
6. viewer 命中：viewer.html:244-247 `frame.type === 'blueprint.tree' && (frame.项目 || frame.root) === streamProject` → `树Of(frame)` 走 `frame.tree` 分支（viewer.html:116-117）→ `renderTree(raw, streamProject, …)`——B2 镜头不弹回、B8 签名比对全部自动生效。**时延预期：POST 后约 0.25–1.25s 内推到**（合并窗+间隔）。
7. 兜底仍在：5s 轮询（viewer.html:223）与 SSE 30s 回探（viewer.html:227-230）不受影响；错误帧 `blueprint.tree_error`（图纸实时:45，带 root）viewer.html:248-250 已有落点。

## 6. 给 writer 的 viewer 实现要点（非本任务范围，只留接口依据）

1. **发送**：照抄 canvas:6597-6598 的形态——`fetch('/studio/api/platform', { method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ 项目: streamProject, 动作:'加节点', 名字, … }) })`；绝对路径 + same-origin 凭据与 viewer 现有 fetch 一致（审计 D1：该路由默认 auth='required'，dsh-app 转发层自动带 cookie）。
2. **响应判定**：先 `resp.ok`（HTTP 层）再 `data.ok`（语义层），`data.value.编号` 是新节点号；`data.message` 落状态栏——与 viewer.html:165-172 的 B3/B4 模式完全同构。
3. **画面刷新**：POST 成功后**立即 `loadTree(streamProject)` 一次**（canvas:6637 先例，确定性优先不等 SSE）；SSE 帧到了走 B8 签名比对自动跳过重复渲染，两路不冲突。
4. **字段取材**：最小 UI 只要 名字（必填）+ 关键信息（可选，多行）；描述留空让服务端取关键信息第一行（平台入口:736）。若想显示『将建成 N?』，GET `/studio/api/platform?项目=<路径>&加节点=1` 回 `value.下一个编号`（平台入口:288；canvas:2678 同款用法）——可选项，非必需。
5. **不要做的**：不要用 /studio/api/rpc 通道（那是查询类）；不要在 viewer 里补建项目逻辑（canvas:6593 的 onNeedProject 是首页空蓝图场景，viewer 已有项目）；外部类型节点（codex/claude-code…）第一版别做（要查就绪状态，平台入口:1119-1133）。

## 7. 验证边界声明

- 本取证为**纯源码对照**（canvas→studio→内核→图纸实时 四层逐行），未发任何实际请求——用户 测试项目 仍保持 0 节点，待验现场未被污染。
- 最小请求示例的字段全部有行号出处（§3 表）；响应/SSE 形状有实现行号（§4/§5）。若 writer 落地后需实测，建议在用户验证完『重开标签→自动选中→项目已连接』之后再建首个节点（编号 N0 会被 SSE 帧带出，画面即时变化即端到端 PASS）。
