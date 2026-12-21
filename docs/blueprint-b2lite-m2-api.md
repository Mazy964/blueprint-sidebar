# B2-lite M2 对话体验 API 取证（blueprint-b2lite-m2-api）

- 日期：2026-12-21；取证人：reviewer（审，只读带行号证据）；任务：t13 [M2]——对话体验四块取证（busy 帧差距 / node-information 字段 / 对话摘要通道 / 开会话补强），为 M2 writer 备料
- 方式：**纯源码取证，未发送任何请求**（canvas/studio/layout/内核/流水 逐行对照；现场零污染）
- 前置：M1 已合并待部署（mod/ui=c89dce2 + mod/ops2=38d26d0 + mod/nav=09af5ad，t10 已放行 t3）；本档行号锚点=合并后 viewer.html（v25.1）+ 各官方包 @2.0.10
- 契约先例：node-api.md（加节点）、ops-api.md（节点操作）、review-modules.md（模块门）——本档延续同一范式

## 0. 结论一页（P0/P1/P2 总表）

| # | 增量 | 级别 | 通道 | 一句话 | 关键证据 |
|---|---|---|---|---|---|
| 1 | 缩略上砖/上面板（节点"现在在干什么"） | **P0** | 树字段（零新端点） | 树已带 `n.缩略`（≤80 字，每轮结束机器更新），viewer 补渲染即可 | 新名册:112；流水.js:85-92；canvas:910-918（二行渲染位） |
| 2 | 信息面板全字段（parent/等你什么/接在它后面） | **P0** | node-information 既有字段 | 面板当前只用 9 字段，返回值还有 等你什么/parent/segments/list 未消费 | 节点信息.js:34-48；viewer-ops2.js:400-411 |
| 3 | 开对话建后即读 | **P0** | 既有 loadTree | 选节点 POST 开对话 后立即读树——node.会话 即刻进 currentTree，band 变会话锚点 | viewer v25.1:1213-1224（现无读）；B8 去重兜底 |
| 4 | 对节点说 输入框（信息面板内） | **P1** | POST 平台 `对节点说` | 给停着的/在跑的节点送一句话；官方即刻重读清单含它 | 平台入口:910-937；canvas:6635 |
| 5 | 当前会话高亮重打（树重画后不丢） | **P1** | BpvNav.onSessionSelected | renderTree 后重打 .sel/.selband（t6 低级项闭环） | viewer-nav.js:64-80；review-modules §4 |
| 6 | busy 帧直消费（砖状态即时翻转） | **P2** | SSE blueprint.busy | 树推送链 0.25–1.25s 时延→busy 帧即时；官方自己也只用树（running map 无消费者） | studio:3080-3093；canvas:6470 无消费实证 |
| 7 | 秒表（跑了多久） | **P2** | busy 帧 `自` 时刻 | 「跑了 1m20s」；官方口径：前端不可自己掐表 | studio:3074-3079 |
| 8 | 顶栏「后台 N 件在跑」徽章 | **P2** | SSE `blueprint.在跑变了` | {type, 几}；连上先报一次 | studio:2711/:5088 |
| 9 | 收件待办数（N 件等你） | **P2** | 树字段 收件们 | 树已带待你处理的收件清单，顶栏/状态可显示计数 | 新名册:141 |

**P0 三件全部零新端点、零新链路**——数据已在既有树推送/GET 里，纯显示层增量，风险最低；P1 一件新交互（POST 通道沿用平台漏斗）+一件既有模块补强；P2 全部可选加速/锦上添花。

## 1. ① busy 帧差距清单

### 1.1 帧形状与推送侧（全部带行号）

| 帧 | 形状 | 触发 | 证据 |
|---|---|---|---|
| 起跑 | `{type:"blueprint.busy", session:<会话号>, busy:true, 自:<开跑时刻ms>, turn?:<轮号>}` | 会话 turn/start | studio index:3080-3081 |
| 停轮 | `{type:"blueprint.busy", session, busy:false}` | turn/end | studio index:3093 |
| 废弃 | `{type:"blueprint.busy", session, busy:false}` | 会话被处置 | 运行状态.js:19-23 |
| 连接补帧 | `{type:"blueprint.busy", busy, 自, turn}`（session=订阅参数） | SSE `?session=` 连上时 | studio index:5095-5099（viewer 的流无 session 参数，不适用） |
| 计数 | `{type:"blueprint.在跑变了", 几:<N>}` | 在跑集合变化；连接先报一次 | studio index:2711/:5088 |

广播面：send() 把每帧写给**全部** SSE 客户端（studio index:2654-2655）——viewer 现在就**收得到** busy 帧，只是不理（v25.1:555-558 的 onmessage 只认 blueprint.tree/tree_error）。

### 1.2 状态翻转的真值链（官方与 viewer 共用）

busy 帧发送时**顺带触发树重读**：send() 对 busy/ask/ask_done/entry/external_changed 帧调 `图纸流?.update(frame.session)`（studio index:2652-2653）→ 图纸实时.update(会话)（图纸实时.js:83-86）给 ids 含该会话的项目排重读 → 合并 250ms/同项目最少 1s（图纸实时.js:22/:26）→ 重读树（状态以 dsh Agent.status 为真值：项目树=树Of(根, 节点在跑(根), …)，studio index:4516）→ **JSON 变了才推** blueprint.tree（图纸实时.js:39-42）。

### 1.3 差距清单（viewer 现状 vs 可做增量）

| # | 差距 | 现状证据 | 定级 |
|---|---|---|---|
| G1 | 砖状态翻转时延 0.25–1.25s（树链），busy 帧直消费可即时 | viewer v25.1:555-558 无 busy 分支；节点操作态=node.状态（v25.1:405，树快照） | P2（见 G4） |
| G2 | 「跑了多久」无处显示；busy 帧 `自` 就是官方秒表起点 | studio index:3074-3079（官方注释：前端掐表=撒谎） | P2 |
| G3 | 顶栏无「后台 N 件在跑」 | studio index:2711/:5088 帧已广播 | P2 |
| G4 | **官方 canvas 的 busy 消费也是半成品**：running map 维护后无砖渲染消费者（canvas:6265-6272 更新 map；canvas:6470 把 data.running 存进 latest.current 后全文件无读取——grep 实证）；官方砖状态同样只认树（canvas:7699 node.状态） | canvas:6470/:7699 | 压低 G1 定级依据：**照抄官方=不消费也成立** |
| G5 | SSE 重连错过的 busy 转换：重连即补读树（viewer v25.1 onopen loadTree）+ 树链兜底——**无缺口** | viewer v25.1:549-552 一带 | 已覆盖 |

### 1.4 writer 指令（若做 P2-G1）

SSE onmessage 加分支：`frame.type === "blueprint.busy"` 且 `typeof frame.busy === "boolean"` → 维护 `会话busy[frame.session] = frame.busy`（+`会话起跑[frame.session]=frame.自` 备秒表）→ `刷新操作钮()`（mirror.render() 重询 节点操作态）；节点操作态 里 `running` 取 `会话busy[node.会话] ?? (node.状态 === "在做")`。**判据**：turn 起停后 0.25s 内钮态翻转（不等树帧）。资源恒有界：纯 Map 增删，无新定时器/连接。

## 2. ② node-information 字段全清单

GET `/studio/api/node-information?项目=<路径>&id=<编号>`（也认 `session=` 认项目；非 GET → 405『只能读取节点信息』；**错误也 200+{ok:false,message}**——先判 data.ok，节点信息.js:52-60）。成功 value 全字段（节点信息.js:34-48）：

| 字段 | 形状 | 语义 | viewer 已消费（ops2 面板） |
|---|---|---|---|
| id / name / kind / session / state | string | 编号/名字/类型/会话号/五态 | ✓（viewer-ops2.js:400-411） |
| 描述 / 大师 | string | 节点描述 / 专家名 | ✓ |
| `等你什么` | "回答"\|"确认"（**仅 state==="等你" 时出现**） | 等你的是回答还是确认（节点信息.js:36；新名册:86-93 同款表） | ✗ **P0-2** |
| 文件 / 文件位 | string | 关键信息全文 + 相对路径 | ✓ |
| `parent` | `{id,name,kind,session,state}\|null` | 它接在谁后面 | ✗ **P0-2** |
| 连线们 | 原始边数组 | 结构原始数据 | ✗（可用 segments 替代） |
| `segments` | `[{key:"other"\|"children", title, text}]` | 拼好的三段：它是谁（含接谁后面+描述）/它的文件/接在它后面的（编号 名字（类型，状态）逐行） | ✗ **P0-2**（直接展示即可，服务端已拼好文案） |
| `list` | `[{id,text,from,status}]` | 接在它后面的结构化清单（做可点列表用） | ✗（P1：点条目=切到那个节点的信息） |

**注意：node-information 不含 缩略**（节点信息.js:37-49 无该字段）——「现在在干什么」要从树 `n.缩略` 取（§3），面板接线用 api 表 getTree() 已具备（t9 接线 getTree 函数式）。

## 3. ③ 对话摘要通道评估

### 3.1 缩略——**已在本 viewer 的树里，P0 首选**

- **数据已在**：树序列化带 `缩略: 节.缩略 || ""`（新名册:112），台树 spread 原样透传（canvas:1734）——viewer 的 currentTree 每个节点现在就有，**零新端点**。
- **语义**：节点"现在在干什么、做到哪"——机器在生产：每轮结束取该轮最后说的话的第一段、去链接/加粗/代码记号、并成一行、截 80 字（流水.js:85-92 `缩略Of`；上限=流水.js:86）；写库经 记缩略（分工表.js:96-102，改 信息.db 不记事件、不算结构变）。
- **实时性**：记缩略 改 信息.db → 图纸实时 watcher（目录+文件签轮询，图纸实时.js:62-77）→ 树重读 JSON 变 → 推 blueprint.tree——**缩略更新随既有树推送到 viewer，零新链路**。
- **诚实口径**：内核 README:76 说缩略"分工表和卡上用"，但 **MirrorRender 的砖并不渲染它**（砖一行=描述，canvas:1738 `一行: 节.描述, 二行: ""`；grep 实证 canvas/layout 无 缩略 消费）——viewer 上砖属**原生增强非官方对齐**，文档与验收按此口径写。
- **渲染位**：砖次行 `.r2`（canvas:910-918：`b.二行` 有值才画；顶栏右签树卡走 :912-918 的 node-tree-detail 行）。注意与 状态词 的排版互让（canvas:912-917）——writer 落地时目检一次即可。

### 3.2 会话简况（标题/最后动/在跑）——按版取，已有通道

`会话简况(会话号)`（studio index:5218-5223：标题=内存投影/最后动=本进程见过的事件/在跑=运行.在跑），经 **GET `/studio/api/platform?项目&版本=<编号>`** 的版本表逐版给出（平台入口:295-307 `标题?/最后动?/在跑`，取不到就不给）。viewer 的版本浮层（t2）已展示这些；信息面板要"当前会话标题"同一 GET 取 `当前:true` 那版即可（P2 可选）。

### 3.3 /studio/api/history（整场对话）——**不建议 viewer 用**

`?session=&要=全`（studio index:5288-5289）返回整场会话事件——那是官方左窗对话页的重量级通道；摘要需求已被 缩略（树）+会话简况（版本表）覆盖，viewer 引入它会新增分页/解析面，得不偿失。**结论：不做。**

## 4. ④ open-session 宿主语义与开会话补强

### 4.1 uiWorkspace.openSession 语义（现状链已闭环）

- 语义：把 **dsh 主视图（中央对话区）切到该会话**——官方接线 `navigate: id => ctx.uiWorkspace.openSession(id)`（canvas:8294-8296）、layout 同款（layout:11141）、交接导航也走它（layout README:66：成功才记已处理）。
- M1 后闭环已存在：openSession → sessions 清单 retainedBy.mainView 变 → client.js v24 订阅推 `session-selected`（bp-nav v1）→ viewer-nav 高亮 `.sel/.selband`（官方词汇，viewer-nav.js:64-80）。

### 4.2 差距与补强

| # | 差距 | 证据 | 补强 | 级别 |
|---|---|---|---|---|
| H1 | 选节点 POST 开对话 后**不读树**：node.会话 要等 SSE 树推（0.25–1.25s）才进 currentTree——期间 band 锚点还是 node_id，且启停钮的会话参数为空 | viewer v25.1:1213-1224（选节点无 loadTree） | 成功后 `await loadTree(streamProject)`（B8 去重兜底；官方 开对话 不在即刻重读清单 canvas:6635，但 viewer 加即刻读是改良非违规——同 加节点 先例） | **P0-3** |
| H2 | 树重画（状态/标记变化）后 nav 高亮随旧砖消亡，要等下一次 session-selected 才恢复 | review-modules §4 低级项 | renderTree 尾部若 `window.BpvNav` 有 state().session 则 `BpvNav.highlight(该会话)` 重打（模块已暴露 highlight API，viewer-nav.js:119） | P1-5 |
| H3 | 开对话后宿主侧是否真切过去无回执（postMessage 单向） | t1 §2.10 已声明 | 维持中性文案口径（『已请求打开对话』）；M2 可加 hello/状态对账（client.js v24 session-selected 即回执面）——**已有，无需新做** | 已覆盖 |

## 5. 对节点说（P1-4 新交互契约）

```http
POST /studio/api/platform

{ "项目": "<项目绝对路径>", "动作": "对节点说", "编号": "N0", "话": "把这页的按钮全部接通" }
→ 200 { "ok": true, "value": { "编号": "N0", "会话": "<会话号>" } }
```

- **行为**（平台入口:910-937）：话 trim 非空（`要写说什么` :912）、节点必须存在（`没有节点 ${号}` :913）；普通节点 `开(根,号)`+`说(会话,话)`——**在跑就插进这一轮、停着就开一轮**（:915 注释）；直接说话算开始（说话算开始 :927，停着的说完卡上成「交了」）；话 20k 截断（:934）。
- 说 的宿主链路=studio 已接的 sessionController.prompt（studio index:5225-5226）——与 开始 同一条，宿主风险面相同。
- 外部节点（codex/claude-code）：走各自驱动，回 `{编号,会话:null,Codex|Claude|ACP:…}`（:919-929）；**第一版只做普通节点**（面板里外部节点不给输入框，诚实降级）。
- **即刻重读**：官方清单含 对节点说（canvas:6635）——POST 成功后 loadTree（状态会翻成在做）。
- 失败无宿主时：`这里送不了话（没接 dsh 的会话）`（:931）。
- UI 落点建议：ops2 信息面板内输入框（打开面板即可对话）；与 F6 同款失败不关面板；成功后面板收起+loadTree+可选 postMessage open-session（拿到 会话 直接导航——闭环到 §4）。

## 6. 给 writer 的分级实现指令汇总

**P0（显示层增量，全部零新端点/链路，B8/既有 fetch 漏斗直接可用）**
1. **缩略**：renderTree 里 台树变换后 patch：`n.缩略 && n.带们?.[0] && !n.带们[0].二行 → n.带们[0].二行 = n.缩略`（砖次行 .r2 自动渲染，canvas:910）；信息面板（ops2）加一行「现在在干什么」=getTree() 节点的 缩略（node-information 不含它，勿打该端点）。
2. **信息面板全字段**：等你什么（warn pill，文案『等你回答/等你确认』）、parent（「接在 N1 后面」行，可点击=开那个节点面板）、segments 第三段「接在它后面的」直接 text 展示（服务端拼好，节点信息.js:46）。
3. **开对话建后即读**：选节点（v25.1:1213-1224）POST 开对话 成功分支加 `await loadTree(streamProject)`（再 postMessage，或先 postMessage 再读——导航不阻塞读树）。

**P1（新交互 + 既有模块补强）**
4. **对节点说**：§5 契约；面板内输入框（普通节点限定）；成功→loadTree（+可选 open-session 导航）。
5. **高亮重打**：renderTree 尾部 `try { var s = window.BpvNav && window.BpvNav.state().session; if (s) window.BpvNav.highlight(s); } catch (e) {}`——树重画后当前会话砖高亮不丢（t6 低级项闭环）。

**P2（可选，全部带判据）**
6. busy 帧直消费（§1.4 指令与判据）；7. 秒表（状态 pill 或信息面板显示 `跑了 XmYs`，起点=busy 帧 `自`，翻树帧时清）；8. 顶栏徽章（`blueprint.在跑变了` 帧 `几`，连接首帧即有 studio index:5088）；9. 收件待办数（树 `收件们` 数组长度，新名册:141，顶栏 pill「N 件等你」）。

**通用红线（沿用）**：绝对路径+same-origin；先 HTTP 层再 data.ok，message 原文落状态栏；写动作成功 loadTree 一次（B8 去重）；零新增定时器/连接（P2-6 的 Map 增删不算）；失败重建（F6）；版本头注释递增并写明契约=本档。

## 7. 验证边界声明

- 本取证**纯源码对照**（studio 推送侧/canvas 消费侧/内核/流水/layout 六处逐行），未发任何请求——M2 现场未污染。
- 两处**实现时定案点**已显式标注：① 砖 二行 与 状态词 的排版互让（canvas:912-917，writer 目检一次）；② 对节点说 对外部节点的输入框口径（第一版只做普通节点）。
- P0 验收建议：缩略——对着一个跑过一轮的节点看砖次行随树推送更新（不重开标签）；开对话即读——点一张没会话的卡后 1s 内再点同位置 band 应直接带会话锚点导航；面板字段——对 等你 状态节点见 warn pill。