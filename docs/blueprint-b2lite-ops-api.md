# B2-lite 节点操作 API 取证（blueprint-b2lite-ops-api）

- 日期：2026-12-21；取证人：reviewer（审，只读带行号证据）；方式：**纯源码取证，未发送任何写请求**（测试项目 现场未污染，节点操作类动作一个都没跑）
- 任务：t1 [ops-api]——砖上每个按钮（启停/标记/删除/加子节点/插槽/版本/开对话…）的可行性与请求形状，供 writer 接通 viewer 的空占位回调
- 前置契约：本仓库 docs/blueprint-b2lite-node-api.md（『加节点』通道已取证，下称 node-api）；授权基线 docs/blueprint-b2lite-mandate.md（逻辑架构链不动）
- 取证对象（版本 2.0.10，与 node-api 同批）：
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-canvas\client.js`（下称 canvas；渲染回调定义 + 官方回调→HTTP 链路全在此）
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-studio\src\index.js`（下称 studio index；路由 + 宿主服务接线）
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-studio\src\平台入口.js`（下称 平台入口；动作分支/错误文案）
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-host\src\启停.js`（下称 启停；开始/暂停的宿主 API 依赖）
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-defaults\src\内核\节点.js`（下称 内核节点；删/标记内核语义）
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-studio\src\新名册.js`（下称 新名册；树字段：标记/版本数/当前版）
  - 本仓库 viewer.html（v23）/ client.js（v22）/ index.js（v22）——现状与落点

## 0. 结论一页（可行级别总表）

**全部操作按钮与『加节点』同走一个通道：POST /studio/api/platform，body = {项目, 动作, …}（canvas:6597-6598 先例；node-api §1 已核）**。响应一律 `200 + {ok:true, value}` / `400 + {ok:false, message}`（平台入口:1137/:1194-1195）。成功后 canvas 都会**立即重读一次树**（canvas:6635 的动作清单含 开始/暂停/标记/删节点/切版本/改方案/接入独立节点），SSE 帧 0.25–1.25s 后到，走 viewer 既有 B8 签名去重——**viewer 照抄『建后即读』模式即可，零新增架构层**。

| 按钮/回调 | 可行级别 | 通道与动作 | 关键证据 | 备注 |
|---|---|---|---|---|
| 启停钮 onToggle | **直接可做**（HTTP） | POST 平台 动作:`开始`/`暂停` | canvas:6642-6649/:7701；平台入口:862-863 | 渲染层 action 枚举是 `start`/`stop`，**POST 动作名是 `开始`/`暂停`**（canvas:6646 映射）；无独立『继续』动作——`开始` 自动区分：跑过送【继续】、没跑过送【开工】（启停:122-124） |
| 顶部 stop all 带 onKill | **直接可做**（HTTP×N） | 逐节点 POST 动作:`暂停` | canvas:630-643/:6651-6655 | 客户端循环过滤 状态==="在做"；无批量动作 |
| 顶部 start all 带 onStart | **直接可做**（HTTP×N） | 逐节点 POST 动作:`开始` | canvas:646-657/:6658-6662 | 过滤 !灰 且 状态为 没开始 或 停了 |
| 标记钮 onMark | **直接可做**（HTTP） | POST `{动作:"标记",编号,循环:true}` | canvas:851/:1171-1176/:7703；平台入口:865 | 无→黄→红→无 三态循环（内核节点:897） |
| 删除钮 onDeleteNode | **直接可做**（HTTP+确认框） | 先 POST `删节点预览`，确认后 POST `删节点` | canvas:828/:6664-6672；平台入口:852-860 | 确认框是**纯 DOM dialog**（canvas:4356-4378），viewer 可自绘同款 |
| 不删了 onUndoDelete | **直接可做**（HTTP） | POST `改方案` 整份节点表 | canvas:834/:6780-6785；平台入口:871-875 | 依赖待定方案（树带 方案们，新名册:140） |
| ➕ 加子节点 | **直接可做**（HTTP） | 同『加节点』通道 + `上一层:母节点编号` | canvas:6704-6716/:2702-2712；平台入口:733-760/:362 | ➕ 钮本体是 canvas React 图纸层（canvas:7788-7853），MirrorRender 不画——viewer 需自带入口（表单加『上一层』选择） |
| v 版本钮 onOpenVersions | **直接可做**（HTTP + viewer 自绘列表） | GET `?版本=号` 读版本表；POST `切版本` | canvas:823/:6674-6681/:6689/:6696-6703；平台入口:1085/:878-883 | 版本叠是 canvas React（canvas:6674）；viewer 用简单浮层替代；钮只在 版本数>1 出现（新名册:112） |
| 换类型 onSwitchType | **直接可做**（HTTP + viewer 简化面板） | POST `改节点` | canvas:827/:6742-6772/:2722-2738；平台入口:761-797 | 只许『没开始』的换（平台入口:767）；完整面板含模型挑选（canvas React）——第一版只做 普通/专家 |
| 接入 onAttachIndependent | **直接可做**（HTTP + viewer 目标选择） | POST `接入独立节点` | canvas:835/:8257-8261；平台入口:810-817 | 钮只在多树独立根出现（canvas:1803）；低频，P2 |
| 点卡开对话 onSelect | **宿主协作** | POST `开对话` 拿会话 → postMessage 给 parent tab body → `ctx.uiWorkspace.openSession(会话)` | canvas:7712-7721/:6557-6574/:8295；平台入口:870；本仓库 client.js:47-61 | iframe 与父页**同源**（审计 D1:133）→ postMessage 可达；parent tab body 拿 ctx 调 uiWorkspace（blueprint-layout/client.js:11141 同款） |
| 插槽 onOpenPlugins | **不可做**（需 canvas 框架） | —（HTTP 层有 装/卸 等插件管理动作，但那是插槽管理页的事） | canvas:819/:961-963/:7723 openNodeTab(id,slots) | 左窗插槽面板是 canvas React 左窗体系；viewer 无左窗——**本里程碑标注不做** |

另有四个回调不在本里程碑清单但同属空占位：onPulse/onOpenDoc（旧 PULSE/镜像工作文档，新树无对应数据）、onLocateStatus（全局卡状态定位按钮，canvas:1155-1161）、onRefold（viewer 传 子树折叠:false 不出现）、onGlobalModel（树无 全局模型 字段不出现）——维持 no-op 即可。

## 1. 现状与通用渲染事实（viewer 侧）

1. **按钮已经在画**：viewer.html:141-146 给 MirrorRender 传的全是**真函数占位**（truthy）→ canvas 按 opts 存在性渲染按钮：删除钮（canvas:828）、换类型钮（canvas:827）、标记钮（canvas:851）、版本钮（canvas:823）、启停钮（canvas:847）都会画出来——用户现在点它们**没反应**，这就是本里程碑要接通的洞。
2. **启停钮当前是 disabled**：canvas:847 的 disabled 条件含 typeof 操作态.running 不是 boolean——viewer 没传 `节点操作态`（canvas:181 默认 `()=>({})`）→ running 恒 undefined → 恒禁用。**writer 必须补传 `节点操作态`**（官方实现 canvas:7699-7700：`(_会话, node) => ({ running: node ? node.状态 === "在做" : undefined, busy: … })`）。树字段 状态 由服务端算好（新名册:110-111），viewer 零成本可用。
3. **换类型钮当前点了不响**：canvas:955 的 click 守卫 `if (能换)`，而 `能换 = !!opts.能换类型?.(n)`（canvas:826）——viewer 没传 `能换类型` → 恒 false（还带 aria-disabled）。官方判法 canvas:2721：`!!node && !node.灰 && !node.队员 && node.状态 === "没开始"`。
4. **顶部条带已经在画**：stop all 带恒画（canvas:630-643；无排布宿主时 `!宿主 || 总控` 恒真，canvas:611）；start all 带 viewer 传了 `全启`（viewer.html:164，canvas:646-657 认 `T.全启`）→ 也画。点击分别进 onKill()/onStart(T.全启)（canvas:640/:653），当前空占位。
5. **树字段齐备**：标记/标记色/版本数/当前版/方案们 都在服务端树里（新名册:112-114/:140），台树原样透传（canvas:1734 spread）——viewer 的 台树 变换（viewer.html:154）不用改。
6. **事件绑定全在渲染器内**：工具钮 click（canvas:955-960）、标记/启停 click（canvas:1171-1184）都由 MirrorRender 自己绑——writer 只要提供回调函数，**不需要碰任何 DOM 查询**。

## 2. 逐按钮取证（请求形状 + 错误 + writer 指令）

### 2.1 启停钮 onToggle(session, number, action, button) —— 动作枚举与 POST 形状

链路：渲染器把 `data-action` 写成 `操作态.running ? "stop" : "start"`（canvas:847）→ click 调 `onToggle(session, number, action, button)`（canvas:1182）→ 官方 operate：**`平台({ 动作: action === "stop" ? "暂停" : "开始", 编号: number })`**（canvas:6646）。

```http
POST /studio/api/platform
Content-Type: application/json

{ "项目": "C:\\Users\\Ma Ziyu\\Documents\\Blueprint\\项目\\测试项目", "动作": "开始", "编号": "N0" }
```

- **动作枚举**：POST 侧只有 `开始`/`暂停` 两个（平台入口:862-863）。没有『继续』动作：`开始` 内部判断——跑过一轮送【继续】话、没跑过送【开工】话（启停:122-124 `跑过 ? 继续话() : 开工话()`）。
- **服务端行为**：`开始(根,编号)`（启停:108-127）没会话先开干净会话再 `api.会话.唤醒`；已在跑直接返回 false 不报错。`暂停(根,编号)`（启停:178-190）只停正在跑的这一轮，idle 不动。**宿主依赖**：studio 服务端进程内已接 dsh 宿主 API（studio index:5225 `说 = sessionController.prompt`；节点插件.js:139 `接上(api,ctx)`）——viewer 只管 POST，宿主链路是 studio 自己的事。宿主没接上时报 `宿主还没起来`（启停:63）。
- **队员编号（N5.1 形）同通道**：平台入口:639 把 开始/暂停/删节点 分流到 队员动作（平台入口:428-429），走 subagents 的 interruptByUser/prompt（studio index:5247-5251）。渲染器对 Codex 开的队员不画启停钮（canvas:847 条件 `!(n.队员 && n.由==="codex")`）。
- **成功响应**：`{ok:true, value:{ok:true}}`。失败 400+message（见 §3 错误表）。
- **并发防抖**：官方用 pendingOperations Set 按 `root|编号` 去重（canvas:6644-6648），busy 态回灌 `节点操作态.busy` 让钮禁用。viewer 建议照抄。
- **writer 指令**：`onToggle: function (_s, number, action) { void operate(number, action) }`；operate 内 POST `{项目: streamProject, 动作: action==="stop"?"暂停":"开始", 编号: number}` → 成功立即 `loadTree(streamProject)` → busy 集合增删。**必须同时补 `节点操作态` 回调**（见 §1.2），否则钮永远 disabled。

### 2.2 顶部条带 onKill / onStart —— 全部暂停 / 全部启动

- stop all 带 → `onKill()`（canvas:640）→ 官方 全部暂停（canvas:6651-6655）：过滤 `tree.nodes` 中 状态==="在做"，空则提示『没有在跑的节点』，否则 Promise.all 逐个 operate(n.号, "stop")。
- start all 带 → `onStart(T.全启)`（canvas:653）→ 官方 全部开始（canvas:6658-6662）：过滤 !n.灰 且 (状态==="没开始" 或 状态==="停了")，空则『没有停着的节点』，逐个 operate(n.号, "start")。
- **没有批量动作**：服务端无『全部开始』动作（平台入口 switch 无此 case），就是客户端循环。官方也是 Promise.all 并发发（canvas:6654/:6661）——viewer 可照抄；保守可串行，语义等价。
- **writer 指令**：两个回调各 ~10 行（过滤 + 循环调用 §2.1 的 operate）。`onStart` 的入参 `T.全启` 是渲染器回传的对象（『叫谁』名单），viewer 忽略入参即可。

### 2.3 标记钮 onMark(number)

链路：标记钮 `data-number=号`（canvas:851）→ click `opts.onMark?.(button.dataset.number)`（canvas:1175）→ 官方：**`平台({ 动作: "标记", 编号: number, 循环: true })`**（canvas:7703）。

```http
POST /studio/api/platform

{ "项目": "<项目绝对路径>", "动作": "标记", "编号": "N0", "循环": true }
```

- **语义**：`循环:true` → 服务端 `标记(库,编号,"循环")`：库里 0/1/2 自增取模（内核节点:897）——无→黄→红→无。**只改颜色**：不改状态、不叫醒节点、不进收件箱（平台入口:415 注释、内核节点:892-893）。给 `开:true/false` 是旧式黄/无二态（平台入口:865）。
- **响应**：`{ok:true, value:{标记: 0..2}}`。树重读后 标记/标记色 字段更新（新名册:112-114），渲染器自动换 is-on/is-marked-red 类（canvas:796/:851）。
- **writer 指令**：`onMark: function (number) { void 平台操作({动作:"标记",编号:number,循环:true}) }`，错误 message 落状态栏（官方同款 canvas:7703 的 catch→setNotice）。

### 2.4 删除钮 onDeleteNode(编号, 名字, node_id) —— 预览 + 确认 + 删

官方三步（canvas:6664-6672）：

```http
POST /studio/api/platform            # 第一步：预览（会一起删掉谁）

{ "项目": "<项目绝对路径>", "动作": "删节点预览", "编号": "N0" }
→ 200 { "ok": true, "value": { "编号们": ["N0","N0.1"], "名字们": ["名字","…"] } }

POST /studio/api/platform            # 第二步：用户确认后真删

{ "项目": "<项目绝对路径>", "动作": "删节点", "编号": "N0" }
→ 200 { "ok": true, "value": { "编号们": ["N0","N0.1"] } }
```

- **连坐**：删一个节点连它后面整片一起删（连下面，内核节点:97）；删除前服务端先把在跑的逐个停掉（平台入口:859）。
- **回收站**：内核 `删节点` 默认 `回收:true`（内核节点:698）——**可恢复**：POST `{动作:"恢复节点",编号}`（平台入口:844-846，回 `{编号们}`）。恢复动作会过连接校验 validateConnectionRequest（平台入口:1092；连接.js:481-489——dsh-app 转发层剥 Origin 后该检查天然放行，审计 D1:129）。**注意**：canvas 的删除确认框文案说『移入回收站…可以恢复』（canvas:4332-4334，`可回收` 恒 true 因为 viewer 无模板预览）——**viewer 的确认框文案照抄这个口径，别写成不可恢复**。
- **确认框是纯 DOM**：官方 `确认节点操作`（canvas:4356-4378）用 document.createElement("dialog") + showModal + form method=dialog，**不依赖 React**——viewer iframe 里可直接复刻同款（.bpc-confirm-dialog 样式类在 canvas.css 注入内，viewer 已加载 /canvas.js 即有）。
- **方案里的灰卡**：官方对 `方案:` 开头的 node_id 走 `拿掉方案项`（canvas:7728）——注意删除钮对灰卡**也画**（canvas:828 条件只查 管这块），点它应走改方案通道；第一版不实现的话至少 no-op 别报错。
- **writer 指令**：onDeleteNode 里先发删节点预览 → 弹 DOM dialog 列出 编号们/名字们（照 canvas:4327-4338 折算标题/说明）→ 确认后发删节点 → loadTree。

### 2.5 不删了 onUndoDelete(node_id)

只出现在**待定方案的待删片**最上面那张卡（`n.待删根`，canvas:834；由 方案们 里带 `删` 的项折算，canvas:1757-1765）。官方流（canvas:6780-6785）：找 node.待删 对应方案 → 找方案里 `删 === node.号` 的那一项 → **整份重发改方案**：

```http
POST /studio/api/platform

{ "项目": "<项目绝对路径>", "动作": "改方案", "号": "<方案号>", "节点们": [ /* 拿掉那一项后的整份节点表 */ ] }
→ 200 { "ok": true, "value": { "改了": true } }
```

- **节点们** = 官方纯函数 `方案拿掉(节点们, 键)`（canvas:4940-4948）：过滤掉该项，接在它后面的改接到它原来接的地方。8 行纯 JS，viewer 照抄。
- **校验**：`节点们` 必须是数组（平台入口:872 `方案的节点们要是一列`），截 50 项（平台入口:873）。
- **writer 指令**：依赖方案功能（树有 方案们 才出现）。测试项目当前 0 方案——**验收时不出现属预期**。实现照 canvas:6780-6785 平移。

### 2.6 ➕ 加子节点 —— 同『加节点』通道 + 上一层 字段

**同通道，不是新接口**。canvas 官方链路：点 ➕（图纸层画的 `.bpc-card-add`，canvas:7788-7853）→ `开加号(id)` 记 `上一层: 母?.node_id ?? null`（canvas:6706-6716）→ 面板提交 `加节点要(上一层, {…})` 组装 `{动作:"加节点", 上一层, 类型, 名字, 描述, 关键信息,…}`（canvas:2702-2712）→ `平台({...要, 项目})`（canvas:6865）。

```http
POST /studio/api/platform

{ "项目": "<项目绝对路径>", "动作": "加节点", "上一层": "N0", "名字": "子节点", "关键信息": "…" }
→ 200 { "ok": true, "value": { "编号": "N1" } }
```

- `上一层` 语义：**null/没写/空串 = 根层**（平台入口:362 `上一层Of`）；给母节点编号（如 "N0"）即接在它下面。真节点 node_id === 编号（台树 canvas:1731/:1734），传 `n.号` 或 `n.node_id` 等价。
- **viewer 的入口选择**：➕ 钮本体是 canvas React 图纸层的（canvas:7788-7853 放钮），MirrorRender **不画**加号——viewer 无法复用。最小改法：**给现有『加节点』表单（viewer.html:449-500 showNodeBox）加一个可选『上一层』下拉**（选项=当前树所有非灰/非队员节点 + 『根层（默认）』），提交体多一个 上一层 字段。复用 v23 全部错误/重试/IME 逻辑，改动面最小。
- **writer 指令**：不要试图在砖上画 ➕（那是 canvas 框架的活）；表单方案已是最小实现。`并行目标/插在前面/独立` 等进阶字段（平台入口:737/:744-745）本里程碑不做。

### 2.7 v 版本钮 onOpenVersions(node_id, 砖) —— 读版本表 + 切版本

钮的显示条件：`版本数 > 1 || (版本数>0 && 当前版>版本数)`（canvas:822）——树字段 版本数/当前版 服务端已给（新名册:112）。**官方的版本叠（原地一摞）是 canvas React 状态机（canvas:6674-6681 版本开/set版本开）**，viewer 不可移植；但数据与动作全是 HTTP：

```http
GET /studio/api/platform?项目=<URL编码的项目路径>&版本=N0
→ 200 { "ok": true, "value": { "版本们": [ { "第几版": 1, "会话": "…", "时间": "…", "当前": true, "标题"?: "…", "最后动"?: "…", "在跑": false }, … ] } }

POST /studio/api/platform

{ "项目": "<项目绝对路径>", "动作": "切版本", "编号": "N0", "第几版": 2 }
→ 200 { "ok": true, "value": { "ok": true } }
```

- GET 链路：canvas:6689 `读版本` → `平台读({版本:号})`（canvas:6682-6688，fetch /studio/api/platform + query 带 credentials 与 no-store）→ 平台入口:1085 → `版本视图`（平台入口:295-307）。`标题/最后动/在跑` 取不到就不给（会话简况 studio index:5218-5223），前端要容缺。
- **切版本**：`第几版` 必须是 ≥1 整数（平台入口:880 `第几版要是 1 起的整数`）。服务端把该位置的会话指针换到那一版，原来那版在跑就让它后台跑完（平台入口:407 注释）。
- 官方切完还会 navigate 到新会话（canvas:6696-6703）——那是宿主导航，viewer 第一版不做（或走 §2.10 的 postMessage）。
- **writer 指令**：onOpenVersions 里 GET 版本表 → 弹一个小浮层（DOM，参考 §2.4 的 dialog 手法）列出版本（当前版高亮）→ 点某版 POST 切版本 → loadTree。**别做原地叠卡动画**（canvas 框架的活）。

### 2.8 换类型 onSwitchType(node_id)

钮恒画（canvas:827，条件只查 opts.onSwitchType），但可点性由 `opts.能换类型` 决定（canvas:826/:955）。**服务端闸门**：只许还没开工的换——类型变了且开工过 → 400 `N0「名字」已经开工过，不能换类型；要换就新建一个`（平台入口:764-767）。

```http
POST /studio/api/platform

{ "项目": "<项目绝对路径>", "动作": "改节点", "编号": "N0", "类型": "专家", "大师": "plan" }
→ 200 { "ok": true, "value": { "改了": ["类型","专家"] } }
```

- 字段（平台入口:761-797）：`类型`（普通/专家/外部类型）、`大师`（专家必带，普通传空串）、`名字`(≤60 截断)、`描述`(≤600)、`关键信息`(≤20000 写回节点文件)、`模型`/`外部模型`。`value.改了` 是改了哪些栏的数组。
- **外部类型闸门**：改到 codex/claude-code 等要查就绪（平台入口:1120-1133，未就绪报 `<名> 尚未启用或未就绪，请到 Agent 选择检查`）——**第一版只做 普通⇄专家**，专家名单来自 GET `?加节点=1&项目=…` 的 `value.大师们`（平台入口:1084/:288）。
- 官方面板先读节点文件当初值（canvas:6742-6772 走 GET /studio/api/node-information）——viewer 简化版可不读，只做类型/大师。
- **writer 指令**：传 `能换类型`（判法 canvas:2721）解除禁用；onSwitchType 弹小表单（类型下拉 + 专家下拉）→ POST 改节点 → loadTree。完整面板（关键信息/模型挑选）超出第一版。

### 2.9 接入 onAttachIndependent(node_id)

钮只在**多树独立根**出现（`n.可接入`，canvas:835；台树计算 canvas:1800-1803：多树 && 树根===自己 && 无上一层）。官方打开编辑面板选目标（canvas:8257-8261）后 POST：

```http
POST /studio/api/platform

{ "项目": "<项目绝对路径>", "动作": "接入独立节点", "编号": "N2", "上一层": "N0" }
→ 200 { "ok": true, "value": { "挪了": true } }
```

- 服务端（平台入口:810-817）：节点必须仍是独立根（`这个节点已不再独立摆放`）、必须给目标（`请选择要接到的节点`）。
- **writer 指令**：低频（单树项目永不出现该钮）。**第一版不传 onAttachIndependent**——不传则钮不画（canvas:835 条件），比画一个点了没反应的钮诚实；把这个洞留到下一里程碑。

### 2.10 onSelect —— 开节点对话（宿主协作，postMessage → parent tab body）

官方链路（canvas:7712-7721 → 6557-6574 打开节点）：

1. 点卡 → 找节点；**还没开过会话的先 POST `{动作:"开对话",编号,项目}`**（canvas:6563）拿会话号——服务端 `开对话(根,编号)` 只开干净会话不叫它跑（平台入口:870；启停:72-88，回 `{会话}`；外部节点报 `交给外部 agent 的节点没有对话`，启停:75）。
2. 普通节点拿会话后 `navigate(会话)`（canvas:6573）——**navigate 就是 dsh 宿主的会话导航**：canvas 宿主接线 `navigate: id => ctx.uiWorkspace.openSession(id)`（canvas:8294-8296，插件 inject `["slots","uiWorkspace"]` canvas:8282）。

**viewer 评估结论：iframe 内做不到直接导航，但 postMessage→宿主接法可行，证据充分**：

- **同源前提成立**：viewer iframe 源 = `dsh-app://app` = 父页源（审计 D1:133『iframe 源 = dsh-app://app（同父页源）』；本仓库 client.js:50-54 的 iframe 无 sandbox 属性）→ `window.parent.postMessage(msg, location.origin)` 可达。
- **parent tab body 有 ctx**：本仓库 client.js（tab body 注册层）`apply(ctx)` 里已持有 ctxRef（client.js:101），同文件已用 `ctxRef.sidebarRight.openTab`（client.js:41/:67）——**在 apply 里加一个 window message 监听、转调 `ctx.get("uiWorkspace").openSession(会话)`** 与 blueprint-layout 官方同款：`openSession: session => ctx.get("uiWorkspace").openSession(session)`（blueprint-layout/client.js:11141）；可选守卫取法 `ctx.get?.("uiWorkspace")` + 能力探测（blueprint-layout/项目存储.js:50-51 同款写法）。
- **卸载安全**：监听挂在 apply 的清理链上（现有 dispose `() => { ctxRef = null }` client.js:130 顺带 removeEventListener），与 C3 约定一致。

最小协议（writer 落地用）：

```js
// viewer.html（iframe 内）
window.parent.postMessage({ source: 'blueprint-view', type: 'open-session', session: 会话 }, location.origin)
// client.js（父页 tab body 层，apply 内注册）
const onMsg = e => {
  const d = e.data
  if (!d || d.source !== 'blueprint-view' || d.type !== 'open-session' || !d.session) return
  try { const ws = ctx.get?.('uiWorkspace'); ws && ws.openSession(String(d.session)) }
  catch (error) { diag('open-session-fail', error && error.message) }
}
window.addEventListener('message', onMsg)
// dispose 里： window.removeEventListener('message', onMsg)
```

- **降级路径**：`uiWorkspace` 取不到（服务未提供）→ 静默失败 + diag 日志；postMessage 单向无回执——状态栏别写『已打开』，写『已请求打开对话 N0』这类中性文案。诚实口径：是否真切过去由宿主决定。
- **开对话 POST 仍必要**：没会话的节点先 POST `{动作:"开对话",编号}`（响应 `value.会话`），再 postMessage；有会话的直接 postMessage（官方 canvas:6560-6565 同序）。
- **外部节点（codex 等）无 dsh 会话**：官方只选中不导航（canvas:6569-6570 外部选中）——viewer 第一版同样只选中、不 postMessage。
- **架构合规**：该改动只动 client.js 的 apply 内部（监听 + 清理）与 viewer.html 回调内部（postMessage）——授权基线的链路拓扑（标签→iframe→viewer）不变，属可改区。

### 2.11 插槽 onOpenPlugins(node_id) —— 不可做（需 canvas 框架）

- 官方实现是 `openNodeTab(id, "slots")`（canvas:7723/:7726）→ 走宿主注入的 onOpenNodeTab（Canvas props，canvas:6345/:6576-6582）——**打开的是 canvas 左窗 React 页签体系**（slots 页含装/卸/拿走/放回/改条/新条等整套插件管理 UI，平台入口:1148-1190）。viewer 无左窗、无 Canvas 组件树，**无法复用**。
- HTTP 层动作虽存在（装/卸/拿走/放回/选底座/配专家/改条/新条，平台入口:1149-1189），但那是插槽管理页的整页功能，远超『砖上按钮接通』里程碑。
- **结论：本里程碑标注不可做。** 实操建议：viewer 不传 `onOpenPlugins`——**不传则钮不画**（canvas:819 条件含 opts.onOpenPlugins），比画一个点了没反应的钮诚实。

## 3. 错误文案对照表（全部带行号，message 原文落状态栏）

| message | 触发条件 | 证据 |
|---|---|---|
| `没说哪个节点` | 编号 空/缺失（所有编号类动作） | 平台入口:337 |
| `没有节点 <编号>` | 编号不在名册（删节点预览/标记/切版本等内核入口） | 平台入口:854；内核节点:108 |
| `宿主还没起来` | dsh 宿主 API 未接上（开始/暂停/开对话） | 启停:63 |
| `N0「名字」已经开工过，不能换类型；要换就新建一个` | 改节点 换类型但节点开工过 | 平台入口:767 |
| `第几版要是 1 起的整数` | 切版本 第几版 非正整数 | 平台入口:880 |
| `方案的节点们要是一列` | 改方案 节点们 非数组 | 平台入口:872 |
| `队员只能开始、暂停、删除` | 对队员号发标记/切版本等不支持动作 | 平台入口:444 |
| `这个节点已不再独立摆放` | 接入独立节点 但已不独立 | 平台入口:815 |
| `请选择要接到的节点` | 接入独立节点 缺 上一层 | 平台入口:816 |
| `交给外部 agent 的节点没有对话` | 对外部节点 POST 开对话 | 启停:75 |
| `不认识的动作：<动作>` | 动作名拼错 | 平台入口:1190 |
| `找不到这个项目` | 项目 字段认领失败 | 平台入口:1104 |
| `项目要写文件夹的完整路径` / `这个文件夹不是 Blueprint 项目：<dir>` | 项目 非绝对路径/无 信息.db | studio index:4454/:4456 |
| `<Agent 名> 尚未启用或未就绪，请到 Agent 选择检查` | 改到外部类型未就绪 | 平台入口:1132 |

（加节点族错误见 node-api §4，不再重复。）

## 4. 给 writer 的实现指令汇总（按优先级）

**P0（里程碑主干——『启停/标记/删除/加子节点』）**
1. 补 `节点操作态: (_s, node) => ({ running: node ? node.状态 === "在做" : undefined, busy: busySet.has(streamProject + "|" + node.号) })`（照 canvas:7699-7700）——**不传它启停钮恒禁用**。
2. `onToggle` → operate(number, action)：POST `{项目, 动作: action==="stop"?"暂停":"开始", 编号}`（canvas:6646 映射），busy 防抖（canvas:6644-6648），成功 loadTree，失败 message 落状态栏。
3. `onMark(number)` → POST `{项目, 动作:"标记", 编号, 循环:true}`（canvas:7703）。
4. `onDeleteNode(编号, 名字, id)`：`方案:` 开头的 id 走改方案拿掉（可缓）；否则 删节点预览 → DOM 确认框（照 canvas:4356-4378 复刻，文案口径『移入回收站…可以恢复』canvas:4332-4334）→ 删节点 → loadTree。
5. 加子节点：showNodeBox 加『上一层』可选下拉（根层默认），POST 体加 `上一层`（canvas:2708）。**不画砖上 ➕**。
6. `onKill/onStart`：照 canvas:6651-6661 过滤循环（在做→暂停；没开始/停了→开始）。

**P1（第二梯队）**
7. `onSelect(id)`：找节点 → 无会话先 POST `{动作:"开对话",编号}` → postMessage `{source:"blueprint-view",type:"open-session",session}` 给 parent（§2.10 协议）；client.js apply 加 message 监听转 `ctx.get("uiWorkspace").openSession`，dispose 清理。外部节点只选中不导航。
8. `onOpenVersions(id)`：GET `?项目&版本=号` → 小浮层列表 → POST `{动作:"切版本",编号,第几版}`（canvas:6696-6703 去掉 navigate 的简化版）。
9. `能换类型` opt（canvas:2721 判法）+ `onSwitchType`：小表单（普通/专家 + GET 加节点选项 的大师们）→ POST 改节点（canvas:2736-2738 字段）。

**P2（可缓/不做）**
10. `onUndoDelete`：照 canvas:6780-6785 + 方案拿掉（canvas:4940-4948）——依赖方案功能，当前测试项目无方案，验收不出画面，做不做不影响里程碑。
11. `onAttachIndependent`：**第一版不传**（钮不画，canvas:835）；多树场景出现再做（POST 形状 §2.9）。
12. `onOpenPlugins`：**不传**（钮不画，canvas:819）——需 canvas 框架，标注不可做。

**通用红线（沿用既有约定）**
- 所有 fetch 绝对路径 + `credentials:"same-origin"`（审计 D1:132：相对路径在 dsh-app 转发下 404）。
- 响应判定先 HTTP 层再 `data.ok`，`data.message` 原文落状态栏（B3/B4 模式，viewer.html:182-184 同构）。
- 每个写动作成功后立即 `loadTree(streamProject)` 一次（canvas:6635-6637 先例）；SSE 帧/5s 轮询兜底自动去重（B8）。
- 错误恢复照 F6 模式：失败重开表单预填（viewer.html:379/:440 同款）。不新增定时器/连接/架构层。
- viewer.html/client.js/index.js 的版本注释头照 v23 惯例递增并写明本文件（契约=blueprint-b2lite-ops-api.md）。

## 5. 验证边界声明

- 本取证为**纯源码对照**（canvas 渲染回调 → 官方回调实现 → 平台入口动作分支 → 内核/宿主 五层逐行），未发送任何写请求——测试项目 仍保持取证前状态。
- 最小请求示例字段全部有行号出处（§2 各节）；响应/错误形状有实现行号（§2/§3）。
- 两处**实现时才能定案的点**已显式标注：① `ctx.get("uiWorkspace")` 在侧栏 client 插件上下文的可用性（证据链来自 blueprint-layout 同款用法 canvas:8295/layout:11141/项目存储.js:50，但本 viewer 插件未实测——writer 落地时先守卫探测，取不到就降级为状态栏提示）；② postMessage 无回执（单向），文案用中性口径。
- 建议验收顺序：P0 在『加节点已有节点』的现场直接点钮验证（启停钮状态翻转靠树重读即可判 PASS，无需模型跑完一轮）；onSelect 的宿主导航单独验（开对话 POST 成功 + 宿主切会话人工确认）。
