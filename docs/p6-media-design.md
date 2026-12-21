# P5·T media 页设计（大师 / 技能 / 软件 / 子代理 / API）

> 分支 `p6/media` · worktree `..\Blueprint-Sidebar-p6-media` · 仓库根 master `b6a5143`=v37 · 只写本文档（实现交给写任务）。
> 上游取证对象：本机 @wbohui123 2.0.10（`blueprint-media/*`、`blueprint-studio/src/index.js`、`blueprint-studio/src/平台入口.js`、`blueprint-layout`）。行号均指这些产物。

## 0. 一页结论

media = 右栏「媒体」页集合：大师（自定义节点）/ 技能（Skill 开关与正文）/ 软件（本机 winget/brew 安装清单）/ 子代理（外部 agent 状态）/ API（模型连接）。我方无左窗右栏框架 → v1 用**一个顶栏「媒体」钮 → dialog 两个页签（大师 / 技能）只读列表**；软件 / 子代理 / API 三页读接口**都在**（§2），但偏系统配置/安装/开关状态，v1 不做、如实列缺（§6）。零共享改动（mount `viewer.html:120` 既有）。

| 问题 | 定案 |
|---|---|
| 交付物 | 纯新增 `assets/viewer-media.js`（`window.BpvMedia` v1）+ 顶栏一个「媒体」钮 + dialog 两页签 |
| 入口 | 顶栏自注入 `button#bpv-media-entry`「媒体」，插到 #status 之前（与 slot 同手法，不遮不改现有钮）。**不做** 5 个独立钮（顶栏已 8+ 钮）；单钮→dialog 内页签 |
| v1 页 | ① 大师页（`GET /studio/api/masters`）② 技能页（`GET /studio/api/skills?项目=` + `skills/body`）——两个**只读**列表 |
| v1 不做 | 软件 / 子代理 / API 三页；以及全部**写**（存/删大师、拨技能开关、装软件、装/检子代理、存 API 连接）。读接口均在，见 §2/§6 |
| 读通道 | 模块自有同源 fetch（BpvHost 无平台读，同 template/slot 先例） |
| 共享改动 | **无**。viewer.html:120 挂载点 v37 已在；不碰 viewer.html/index.js/client.js/现有 assets |

## 1. 上游 5 页取证（内容 / 数据来源 / 读写）

### 1.1 大师页（自定义节点 / masters）
- 内容：标题＋一句、类别（按带的技能落 Skill 情境）、搜索、列表（名字/一句/带的技能，系统自带标出来，右侧星标+修改）；新建/修改/删除。client.js:1550-1796。
- 数据：`GET /studio/api/masters` → `{ok:true, value:{大师们:[...]}}`（平台入口.js:319；`大师行 = 大 => ({名, 一句, 技能们, 岗位页, Agent, 模型})` :270-271）。**无项目依赖**（~/.blueprint/masters + builtin）。
- 写：`POST /studio/api/masters {动作:'存', 原名?, 名, 一句, 技能们, 岗位页, Agent, 模型, 外部模型们}` / `{动作:'删', 名}`（平台入口.js:312-328）。

### 1.2 技能页（Skill）
- 内容：技能情境筛选（技能情境.js）、搜索、列表（名/说/来源/开关态/可改/条件），点开看 SKILL.md 正文；开关、打开技能文件夹、新建。client.js:1395-1544。
- 数据：`GET /studio/api/skills?项目=<路径可空>` → `{ok:true, 行们:[{名, 说, 开, 文件, 来源, 插件, 可改, 条件?}], 目录, 可打开目录, 工具们}`（index.js:4838-4852）；正文 `GET /studio/api/skills/body?名&文件&项目=` → `{ok:true, 文}`（:4902-4915）。
- 写：`POST /studio/api/skills {名, 开, 文件?, 项目?}`（开关，:4866-4896）、`skills/open-folder`。

### 1.3 软件页（本机软件清单）
- 内容：类别筛选、搜索、软件行（名/说明/装没装/位置/能装/失败原因）、winget/Homebrew 检测、一键安装。client.js:1276-1392。
- 数据：`GET /studio/api/software` → `{软件们:[{key,名,装,能装,位置,…}], brew:{在}}`（本机共用，不分项目）。
- 写：`POST /software/install {key}`、`/brew`（:1336-1337）。**读会触发本机 winget/brew 检测**。

### 1.4 子代理页（外部 agent）
- 内容：外部 agent 名册（key/驱动/模型们/检查状态/开关）、装/检/try/switch/login/Magpie。client.js:603-1270。
- 数据：`GET /studio/api/subagents` → agent 表 + 检查状态；`/subagents/check`、`/subagents/models?refresh=1` 等子路径。
- 写：`/install /save /try /switch /login /check /defaults /magpie`（大量 POST）。**状态需 check**。

### 1.5 API 页（模型连接）
- 内容：模型连接卡（id/模型/revision/状态/默认）、增删改/测/discover。client.js:17-255、368-510。
- 数据：`GET /studio/api/connections` → 连接列表。
- 写：`/connections/save|delete|test|discover|default`。

## 2. 我们哪些能做（读接口是否在）

五个读接口**全部在**（同一 `/studio/api/*`，viewer 同源直达）：

| 页 | GET 端点 | 形状 | 项目依赖 | v1 |
|---|---|---|---|---|
| 大师 | `/studio/api/masters` | `{ok:true,value:{大师们:[{名,一句,技能们,岗位页,Agent,模型}]}}` | 无 | **做（只读）** |
| 技能 | `/studio/api/skills?项目=` | `{ok:true,行们:[{名,说,开,文件,来源,插件,可改}]}` | 可选（项目技能） | **做（只读+正文）** |
| 技能正文 | `/studio/api/skills/body?名&文件&项目=` | `{ok:true,文}` | 可选 | **做** |
| 软件 | `/studio/api/software` | `{软件们,brew}` | 无（本机） | 不做（读会触发 winget/brew 检测，§6） |
| 子代理 | `/studio/api/subagents` | agent 表+检查状态 | 无（系统） | 不做（状态需 check，§6） |
| API | `/studio/api/connections` | 连接列表 | 无（本机） | 不做（§6） |

- 大师/技能两页数据稳定、只读、无 side-effect；软件/子代理/API 的**读**本身会触发本机检测/检查（软件 winget 探测、子代理 check），且更偏「系统配置」而非「节点信息」——v1 收窄到大师+技能，符合任务书「先 1–2 页」。
- 大师们其实也已随 `GET /platform?项目&加节点=1` 的 `value.大师们` 给出（平台入口.js:288，同 t54 模板取证），但那是「可选大师下拉」的粗列表（无 Agent/模型/岗位页）；本页用专门的 `/api/masters` 拿全字段。

## 3. v1 实现（assets/viewer-media.js → window.BpvMedia）

### 3.1 入口与 dialog
- 挂载：`viewer.html:120` `<script defer src=…/viewer-media.js onerror=静默>`。幂等 `if (window.BpvMedia) return;`；`host=window.BpvHost` 缺席→no-op。
- 注入 `button#bpv-media-entry.bpv-media-entry`（text「媒体」，title「媒体：大师 / 技能 / 软件 / 子代理 / API」），插到 `#status` 之前（`st.parentNode.insertBefore(btn, st)`；与 slot 同手法）。无项目也能开（大师页无项目依赖；技能页无项目=只列全局技能）。
- `dialog#bpv-media-dialog.bpv-dialog` 内：页签条（大师/技能 两个 `button[aria-pressed]`）+ 关闭钮 + `#bpv-media-body` 内容区 + `#bpv-media-msg`（role=status）。`close`→`清理()`→remove。
- 对外 `window.BpvMedia = { version:1, open, close, refresh }`。

### 3.2 读与 stale 守卫（与 slot 同构）
- 每次开页/切页签/刷新 = 各自一次 GET（大师 `masters`；技能 `skills?项目=`）；正文点开 = 一次 `skills/body`。**无轮询**（诚实偏离上游：技能页/软件页上游有 setInterval，见 client.js:1321；我们零定时器纪律）。
- `rev` 序号 + `dlg` 存活 + `host.getProject()` 三重 stale 丢弃；`ok:false`/HTTP 错/非 JSON → `#bpv-media-msg` 原文 + `host.status(…,'error')`，不崩。
- XSS：全 `createElement`+`textContent`/`value`/`title`，0 `innerHTML`；技能正文放 `<pre>`。
- 资源：1×style + 1×顶栏钮 + dialog 元素级监听；0 timer/Observer/EventSource/WebSocket；GET 仅 3 个端点（masters/skills/skills-body），0 写。

### 3.3 大师页（只读列表）
- `GET /studio/api/masters` → `value.大师们`，每项渲染一行：`名`（strong）+ `一句` + 来源标（系统自带 vs 用户）+ 带的技能（`技能们` join）+ `Agent`/`模型`（若有）。
- 系统自带判定：`大师行` 无 `系统` 字段（平台入口.js:270-271 只有 名/一句/技能们/岗位页/Agent/模型）；v1 不标「自带/用户」或按名字与 `自带大师夹` 有文件判定（可后置）——如实：v1 只展示字段，不发明来源。

### 3.4 技能页（只读列表 + 正文）
- `GET /studio/api/skills?项目=<当前项目或空>` → `行们`，每行：`名` + `说` + `来源`（dsh/本项目/插件）+ `开` 状态点（绿=开/灰=关）+ `可改` 标记（不可改的灰掉，不提供开关）。
- 点行 → `GET /studio/api/skills/body?名&文件&项目=` → `文` 显示在详情 `<pre>`；读失败原文。**只读**：开关/新建/打开文件夹 v1 不做（写接口在，§6）。
- 无项目时 `?项目=` 省略（只列全局技能）；有项目时带 `项目` 以含项目技能。

## 4. 入口论证（顶栏多钮 → 单钮）
- 现顶栏已有 8 个原生钮（项目/适配/刷新/新建项目/加节点/对节点说/设档位/收件箱）+ P3/P4 注入的「项目列表」「插槽」；再加 5 个 media 独立钮不可行。
- 取**单个「媒体」钮 → dialog 内页签**：一个钮，dialog 内大师/技能两页签（将来可加软件/子代理/API 页签，不占顶栏）。
- 不做「更多」级联菜单：需一个共享下拉框架，跨模块协调成本高于收益；单钮+dialog 与 slot 同构、零新基础设施。

## 5. 验收判据 T1–T5（预注册冻结）

| # | 判据 | PASS 线 |
|---|---|---|
| T1 | 入口/开页/幂等 | 顶栏 `#bpv-media-entry`「媒体」存在（#status 之前）；点击 → `dialog#bpv-media-dialog`（页签 大师/技能 + 关闭）；Esc/× 关并自删；再点重开；双载幂等（单钮/style）；无项目也能开 |
| T2 | 大师页只读 | 开页签「大师」→ 恰 1 次 `GET /studio/api/masters`；列表行 = `value.大师们`（名/一句/技能们/Agent/模型 逐字段）；0 写请求；失败原文入 msg+status |
| T3 | 技能页只读+正文 | 开页签「技能」→ 恰 1 次 `GET /studio/api/skills?项目=…`；行 = `行们`（名/说/来源/开/可改）；点行 → 恰 1 次 `GET /studio/api/skills/body?…` → `文` 入 `<pre>`；0 写；0 轮询 |
| T4 | XSS/资源/无泄漏 | grep 0 innerHTML/setInterval/setTimeout/EventSource/WebSocket/MutationObserver；fetch 仅 masters/skills/skills-body 三端点；0 写（无 POST 平台操作/无自 POST 写）；stale（关 dialog/换项目）不写 DOM |
| T5 | 破坏面回归 | diff 仅 +assets/viewer-media.js；viewer.html:120 挂载行原样；`node --check` exit0；既有顶栏钮/加节点/项目切换 照常 |

## 6. 缺口清单（如实）

1. **软件页**：读接口在（`/software`），但 GET 触发本机 winget/brew 检测，且 v1 无安装语义；不做。
2. **子代理页**：读接口在（`/subagents`），但状态需 `/check` 且写面庞大（install/try/switch/login/magpie）；不做。
3. **API 页**：读接口在（`/connections`），属模型连接配置；不做。
4. **全部写**：存/删大师、拨技能开关、装软件、装/检子代理、存 API 连接——v1 一律只读。
5. **大师「自带/用户」来源标**：`大师行` 无 `系统` 字段，v1 不发明来源标（后续可照 `自带大师夹` 有文件判定）。
6. **技能开关**：写接口在（`POST /skills {名,开}`），v1 不提供（只读展示 `开` 状态）。
7. **轮询**：上游技能/软件页有 setInterval（client.js:1321）；我们零定时器，改手动/切页签刷新。

## 7. 取证行号索引

| 事实 | 位置 |
|---|---|
| /api/masters GET 形状 | 平台入口.js:311/:319/:270-271 |
| /api/masters 写（存/删） | 平台入口.js:312-313/:324-328 |
| /api/skills GET 形状 | index.js:4838-4852 |
| /api/skills/body GET | index.js:4902-4915 |
| /api/skills 写（开关） | index.js:4866-4896 |
| /api/software 路由 | index.js:5279（manageSoftware=软件HTTP :5208） |
| /api/subagents 路由 | index.js:5278（manageSubagents=子代理HTTP :5198） |
| /api/connections 路由 | index.js:5277（manageConnections=connectionHandler :5194） |
| /api/masters 路由 | index.js:5283（manageMasters=大师HTTP :5263） |
| media 客户端数据源（5 页） | blueprint-media/client.js:603-1796 |
| viewer 挂载点 viewer-media.js | viewer.html:120 |
| 平台视图含 大师们（加节点=1） | 平台入口.js:288 |
