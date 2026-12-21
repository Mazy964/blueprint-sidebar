# P4·R 插槽页设计 —— 节点框架块（viewer-slot.js）（t74，2026-12-21 writer-ds）

- 依据：`docs/blueprint-parity-modules-w4.md`:11（R 插槽 · `assets/viewer-slot.js` · v1 做到能看/能做什么由设计定）、`:14`（v36 挂载点）；`docs/blueprint-feature-parity.md`:42（卡片控件·扳手（插槽）◐）、`:87`（P1 插槽）。
- 基线：master `d5f5947` = v36；branch `p5/slot`；worktree `C:\M_Date\ForFun\Blueprint-Sidebar-p5-slot`。本轮只交付 `docs/p5-slot-design.md`。
- 上游取证 = 本机 @wbohui123 2.0.10 安装产物：`blueprint-canvas/client.js`、`README.md`、`台树.js`；`blueprint-platform/页.js`；`blueprint-host/src/框架.js`、`条.js`；`blueprint-studio/src/平台入口.js`。行号均指这些编译产物。
- 我方 = v36 `viewer.html`（1739 行）、挂载点 `viewer.html:118`（defer，404 静默）、`BpvHost` `viewer.html:1730-1733`、`showNodeBox` / `平台操作` / `平台读` 等内部函数。

## 0. 一页结论

**插槽 = 节点框架块（prompt 注入块）的页面，不是工具开关。** 一个节点按「层」继承一组块（每块是 `PLUGIN.md` + 字文件 + 可选代码），按时机（节点前 / 轮前 / 轮中 / 轮后）插进这个节点收到的提示；每块有标题、一句、要说的字、钩子（时机 / 插法 / 触发）与设置。上游页面可看、可从架子插、可改字/新建/分层拿走/放回/改设置等。

| 问题 | 定案 |
|---|---|
| 入口 | **顶栏新注入「插槽」钮**（`button#bpv-slot-entry`，插入 #inbox 之后、#status 之前）→ 打开 dialog；dialog 内用节点下拉选节点。不做砖上扳手（理由见 §1.2/§3.1：上游 11-26 已从卡上撤掉；我方 MirrorRender 没传 onOpenPlugins；零共享改动只能自注入）。 |
| 读 | 模块自有同源 `GET /studio/api/platform?项目=<path>` → `ok:true,value:平台视图`；**树里没有插槽字段**（台树.js 无「插件/插槽」命中）。读 `value.节点们[*].插件们`(有效块) / `不要们`(已说不要) + `value.目录`(标题/一句/位置/字们/原名/适用/错们/程序) + `value.预设`。BpvHost 没有平台读 → 自己 fetch（同 viewer-template/addplus 先例；§2.1）。 |
| v1 写（固定「只这个节点」层） | ①「这个节点不要它」→ `平台操作({动作:'拿走', 编号, 插件, 层:'node:<编号>'})`；②「放回」→ `平台操作({动作:'放回', 插件, 层:<不要项.在范围>})`，**只有 在范围===node:<编号> 的才给按钮**；③「从架子插一块到本节点」→ `平台操作({动作:'装', 位置:'node:<编号>', 插件:'架子:<原名>'})`。均用 POST 返回的 `value`（=新平台视图+结果）重画，不轮询。 |
| v1 不做 | 改条（改标题/字/时刻/到层）、新条、卸（拿走整块到回收）、存到层/并到层、设置、底座、配专家/撤专家、存预设、改开场、专家层插槽、模板/虚拟块（`@dsh/@open/@events/@selector`）、「块现在的字」、5s 轮询、砖上扳手、左窗页签。**可行面已核**：写动作全在 `/studio/api/platform`，不是「不可行」；是有意收窄 §5。 |
| 共享改动 | **无**。纯新增 `assets/viewer-slot.js`（`window.BpvSlot` v1）；`viewer.html:118` 挂载点 v36 已在；不碰 viewer.html/index.js/client.js/现有 assets。 |
| 上游口径差异 | README:10 仍写「右边扳手（插槽页）和删除」；但当前 2.0.10 的 `client.js:830-831`：**扳手 11-26 起不放在卡上了（插槽页还在，左窗照旧能进），位置给了换类型**。上游「插槽页」= `blueprint-platform` 注册的 `blueprint.left.tab` `slots` 页（页.js:481-483）；我方没有左窗框架，因此另设顶栏入口（任务书允许「砖上/或顶栏」）。 |

## 1. 上游取证

### 1.1 「插槽」的语义：节点框架块（per-node prompt blocks）

- `blueprint-host/src/框架.js:1-15`：节点身上的块是**逐层找出来**（11-24 起不拷贝）的：一块住某一层的一个文件夹 `<层的底>/<位置>/<块名>/`（位置 = 节点前 / 轮前 / 轮中 / 轮后，:26）；线从远到近 = `builtin`（自带，只读）→ `everywhere`（所有项目）→ `project`（本项目）→ `builtin-kind/ everywhere-kind / kind:<类型>` → `builtin-master:<名>/master:<名>`（专家两层）→ `node:<编号>`（只这个节点）。同名块取最近一份；某层放一个只有 `不要` 文件的同名夹，那层往下就收不到上面那份（:12、:169-215 的 `节点块们`）。
- 块本身是一个插件文件夹：`PLUGIN.md` 声明 + 字文件（`放什么.md` 等，`条.js:45-54` `条文字们` 返回 `[{文件, 文, …}]`）+ 可选代码。钩子（`平台入口.js:64-74` 钩子行）有时机、插法、工具/词、顺序等；`位置` 是块住的位置（`框架.js:112-119 位置Of`：tactic→轮前、start/after-compaction→节点前、turn-end→轮后、其余轮中）。
- 一个节点的**有效块** `插件们`：`节点块们` 按同名取最近一份（可能被近层「盖」住）、剔除被「不要」挡掉的（`框架.js:199-215`）；`不要们` 是线上被某层说不要的块（`平台入口.js:101-109` 每节点字段）。
- **4 个位置**（`blueprint-platform/页.js:4-8` 注释）：段二（11-22 晚）撤了「节点后」和「停不停」；现在只有 `节点前 › 一轮（轮前 · 轮中 · 轮后）`。轮前是「页」（`when:tactic`）：两页以上由选择机挑一页；其余位置插几块全放。位置/时刻的展示词见页.js:89-107；轮前伞 / 四格布局见页.js:395-406。
- 另有**只读虚拟块**（无框架文件，程序现拼）：`@dsh`（系统提示/项目说明/工具/技能）、`@open`（开场）、`@events`（程序插进来的话）、`@selector`（选择机）；页.js:421-431 点击后走 `GET ?…&看=<编号>&块=<块>`（平台入口.js:1083、:228-264 块现在的字）。v1 不做（需要 DSH ctx / agents，见 §5）。

### 1.2 入口：扳手与 2.0.10 的现状（如实修正）

- `blueprint-canvas/README.md:10`：「…顶上一层类型字…和编号，右边扳手（插槽页）和删除；…」——这是 README 的旧描述。
- `blueprint-canvas/client.js:816-819`：`插槽钮 = 管这块 && !n.灰 && opts.onOpenPlugins ? <button class="node-slots" title="插槽" aria-label="{n} 的插槽">…</button> : ''`；`:830-831`：「扳手（插槽）11-26 起不放在卡上了（插槽页还在，左窗照旧能进），它的位置给了换类型。`void 插槽钮;`」。`:955-963` 仍保留 `.node-slots` 点击回调与旧 `.nplugins` 点击 → `opts.onOpenPlugins?.(n.node_id)`，但按钮已不渲染。
- `client.js:7722-7723` 宿主（layout）传 `onOpenPlugins: id => latest.current.openNodeTab(id, 'slots')` → 打开左窗的 slots 页签；`blueprint-platform/页.js:481-483` 注册 `blueprint.left.tab` 的 `slots`。上游页面本体即 `插槽页`（页.js:316-476）。
- 我方 `viewer.html:483-486` 注释：「插槽 onOpenPlugins 仍不传——需 canvas 左窗框架（ops-api §2.11），钮不画（canvas:819）」。故现在**砖上没有扳手**；也无左窗。这决定 v1 只能自注入入口（§3.1）。
- 上游 `use平台`（页.js:30-46）：读 `GET /studio/api/platform?session=<项目会话>`（页.js:21），active 时**每 5 秒 setInterval 再读**（:38）；写 `POST /studio/api/platform` 带 `{session, 动作, ...}`（:22-23）；写后把 POST 返回值当整份视图（:41）。——我们无定时器纪律，改成事件驱动（§3.3/§3.6）。

### 1.3 上游页面在做什么（形态与操作，供 v1 取舍）

- 页.js:316-324：取 `use平台(目标)` → 找到 `value.节点们` 中 `编号===node.id`（或会话）的节；检查 `value.目录` 每项都有 `钩们`/`字们` 数组（后端旧就报错，:325）。`节.种类` 是旧字段（现 platform 视图没有；见 §1.4）。
- 页.js:109-130 `插槽图`：`目录` Map、`可用` 过滤（非底座、无错、适用含节点种类）、`收到` = `节.插件们`、`不要` 从 `节.不要们` 来；可用现成块从 `目录` 里 `名` 以 `架子:` 开头的取，**已有同名（`原名`）的不再列**（:117-118）。
- 页.js:326-411：四格画面（节点前 / 一轮的轮前伞、轮中、轮后）+ 图例（层角标 sys/all/prj/ro/ex/节点号）；块是按钮，点选后**图下面**出编辑；右上角 × 删除（两击/确认，:381-392）。选择后可改标题、时刻、字们、什么时候；按钮「保存」写到这一块所在层（自带的改写用户对应层）；「删掉」按层；换层/换时刻会换块编号（:218-226、:354-365）。
- 页.js:454-461：`＋` 选中后可从现成块 `select` 直接插（`插上`）或新写（`新条`）；页.js:207-215 新写必填标题/时刻/文字。设置框（:59-68）与 `装` 设置（:451-453）；页.js:452 只对 `插件们` 的每块的设置列表画输入。
- 页.js:354-359 四个写出入口（**v1 沿用其字段名**）：`拿走` `{动作:'拿走', 编号, 插件:项.plugin, 层}`；`还原` `{动作:'卸', 插件:项.plugin}`；`放回` `{动作:'放回', 插件:项.plugin, 层:项.在范围}`；`插上` `{动作:'装', 位置:'node:'+编号, 插件:项.plugin}`（或专家页 `{动作:'装', 插件}`）。`改条`/`新条` 见 :361-365。

### 1.4 读契约：GET `/studio/api/platform?项目=<路径>` → `value` = 平台视图

- 路由：`平台入口.js:1037-1086` GET；`?加节点` / `?版本` / `?看&块` / `?大师=` 之外，最终 `:1086` `return json(res, 200, { ok: true, value: await 平台视图(根0) })`。`平台视图` 非 Blueprint 项目→`null`（:90-93）。成功信封 `{ok:true,value}`；失败 400/403 `{ok:false,message}`（:1194-1195）。
- `平台视图(根)` 形状（`平台入口.js:85-111`）：

```text
{
  预设: 'default',
  目录: [ 插件行… ],        // 框架里每一块（名=`范围/位置/块名`）＋架子上的（名=`架子:插件名`）
  底座: [ {键,名,做法们,选} … ], 预设们: […], 专家们: […],   // v1 不读
  节点们: [ {
    编号, 类型, 名字, 描述, 上一层, 会话, 大师, 上面们, 线,
    插件们: [ { plugin, settings, 来自, 范围, 盖, 盖号, 盖范围, 顶范围 } ],
    不要们: [ { plugin, 来自, 范围, 在, 在范围 } ],
    专家们, 自己的专家
  } … ]
}
```

- `插件行`（`平台入口.js:64-83`，`插件行 = (插, 名=插.名) =>`）：`名, 原名, 范围, 位置, 标题, 一句, 标志, 层, 底座, 适用, 错们, 关卡, 钩们, 字们, 程序, 设置`。`钩们` 每项 `{时机, 插法, 停, 工具们, 之后, 词们, 什么时候, 顺序}`（:64-74）；`字们`=`[{文件, 文}]`（条文字们 :45-54）；`程序`=有 run 钩（条.js:38）；`设置`=`[{键, 默认, 说明}]`（:82）；`名` 以 `架子:` 开头=未装到框架的架子上的现成块（:97）。
- `插件们` 的 `来自` 是给人看的层名（`来自Of`：自带 / 所有项目 / 整个项目 / 所有 <类型> / 专家 <名> / 节点号 …）；`盖`=被这一份盖住的更远层（更远层的 `来自` 字），`盖号`=被盖块编号；`顶范围`=这块最远住的那层。`不要们` 的 `plugin`=上面那一份块编号、`在范围`=做「不要」的那一层、`在`=给人看的层名（:101-108、:199-215）。
- **树里没有插槽数据**：`blueprint-canvas/台树.js` 全文无「插件 / 插槽 / 槽」命中；台树.js:45-54 的节点字段只有 node_id/号/类型/名字/描述/上一层/序/会话/大师/状态/带们 等。`viewer.html` 的 `currentTree`（:433）也来自台树；要显示插槽只能另读平台视图。
- 深度读（v1 不做、留档）：`?看=<编号>&块=<块名>`（`平台入口.js:1083`）→ `块现在的字`（:228-264）返回 `value.文`，含虚拟 @ 块、程序现拼字；上游页面用它画「这个节点现在收到的（程序现拼，只能看）」（页.js:299-309、:421-431）。

### 1.5 写契约（`平台入口.js:1148-1193`）与层语义（`框架.js`）

| 动作（body 除 项目外） | 服务端干什么 | v1 是否用 |
|---|---|---|
| `装`：`{动作:'装', 插件, 位置?, 设置?}`（架子：`插件='架子:<原名>'`；:1150-1155） | 架子→`放块(根, 位置 ?? 'project', 原名)`；非架子→（只读层先另存 project 再）`设块设置` | **仅架子到 node 层**（位置=`node:<编号>`） |
| `拿走`：`{动作:'拿走', 编号, 插件, 层}`（:1160-1163） | `从层拿走(根, 拆块号(插件).名, 层, 线Of(节点))`：清这条线≥层的同名份（清到框架回收）；还有更远一份→在 `层` 写 `不要` 记号 | **用（层固定 node:<编号>）** |
| `放回`：`{动作:'放回', 插件, 层}`（:1165） | `放回块(根, 拆块号(插件).名, 层)`：删 `层` 的 `不要` 记号，恢复收到更远一份（`框架.js:391-395`） | **用（仅 在范围===node:<编号>）** |
| `卸`：`{动作:'卸', 插件}`（:1157） | `拿走块`：整夹挪进 `框架回收/`（:274-282） | 不用（v1 只做 node 层），「还原」用不到 |
| `改条`：`{动作:'改条', 插件, 编号, 到?, 标题?, 字们?, 时刻?, 什么时候?, 停?, 设置?}`（:1170-1178） | `存到层` 后 `改条`；到=`everywhere` 可写到所有项目；会换编号（`条.js:98-135`） | 不做 |
| `新条`：`{动作:'新条', 编号, 标题, 时刻, 什么时候?, 文字, 位置}`（:1180-1188） | `新条`：建 `stage-…`/`item-…` 块（`条.js:138-165`） | 不做 |
| `选底座` / `配专家` / `撤专家` / `存预设` / `改开场`（:1166-1169、:1093-1094） | 底座/专家/预设/开场 | 不做 |

- 线的来源（`框架.js:177-181`）：`线Of(节点)=['builtin','everywhere','project', …kind 三层（有类型夹时）, …master 两层（专家且有名时）, 'node:'+编号]`；`平台入口.js:1143-1147` 的 `线的(编号)` 用 `节点Of(库,编号)` 的 `{编号,类型,专家}` 现算。`从层拿走` 找 `层` 以远的同名块、清 `层次>=层`；`上` 存在时写入 `不要` 空记号（`框架.js:355-367`）。
- `装`：`放块` 从架子取夹落块，位置照 `位置Of`（`框架.js:263-271`）；传入 `位置:'node:<编号>'` 即装到「只这个节点」层；同名块自动加 `-2`（:260、:268）。不传 `设置` → 不改设置。
- 写响应：**动作处理完 `:1192-1193` `onChange?.(根)` + `{ok:true,value:{...(await 平台视图(根)), 结果:回}}`**。即 POST 的 `value` 本身是一份新的完整平台视图（外加 `结果`：装→`{插件:新编号}`；拿走→`{记号:boolean}`；放回→无/undefined）。所以 v1 写完直接 `view = 果.value` 重画，无需再 GET。
- 错误：所有 throw 走 `:1194-1195` `{ok:false,message}`；BpvHost.平台操作 返回 `{ok:false,message}`；不假成功。

## 2. 我方 API 是否可达（v36 家底）

### 2.1 BpvHost 能用的（viewer.html:1730-1733）

`window.BpvHost = { getTree, getProject, 平台操作, loadTree, status, 重排 }`。本模块只用：

| 接口 | 行为（行号） | 插槽模块怎么用 |
|---|---|---|
| `getProject()` | 当前项目路径（`streamProject`） | 开页取 `项目`；GET 的 `?项目=`；捕获后校验 stale |
| `平台操作(body)` | POST `/studio/api/platform`，**自动补 `项目:streamProject`**（viewer.html:1035-1046，:1040）；`{ok:true,value}` / `{ok:false,message}`；不抛（catch 成 message）；!project→`{ok:false,message:'还没有项目'}` | 三个写动作：`拿走`/`放回`/`装`（body 不带 项目） |
| `status(text, tone)` | 顶栏 status pill（:379-…） | 成功/失败提示（原文 message） |
| `getTree()` / `loadTree()` | 台树 / 重读树（:546-558） | **v1 不用**——插槽不改树；不调 loadTree。仅可选拿树做显示（节点在树上的状态），非必须 |

- **无 `平台读`**：`平台读` 是 viewer.html:1048-1058 的闭包内函数（GET `/studio/api/platform?项目&query`），不在 BpvHost。→ 读视图 = 模块**自有同源 fetch**（照 viewer-template.js / viewer-addplus.js:212-216 先例）：

```js
fetch('/studio/api/platform?' + new URLSearchParams({ 项目: 项目 }).toString(),
  { credentials: 'same-origin', cache: 'no-store' })
// HTTP ok → data.ok===true → data.value (平台视图); data.ok===false → data.message; else 'HTTP '+status
```

- GET 的 `?项目=` 是 平台入口 的合法认项目方式（:6、:1046 `projectRootOf({项目, session})`）；不加 `session`、不加 `加节点`。`value===null` → 「这个文件夹不是 Blueprint 项目」文案。
- `平台操作` 的成功 value 对插槽动作 = `{...平台视图, 结果}`（见 §1.5）；我们**只信任 `果.ok===true`** 后取 value；`value` 仍要防御：`!Array.isArray(value.节点们)` → 重新 GET / 报错，不白屏。
- 因 `平台操作` 自动带 `项目`（=当前 `streamProject`），body 里**不要**手写 项目（双份会让 `Object.assign` 被覆写）。每次调用前 `var 项目=host.getProject()`，`await` 后只有 `host.getProject()===项目 && dlg.open` 才应用 value。

### 2.2 数据现状（2026-12-21 23:5x 只读快照；盲验前置）

- 现场 `项目存储.json` roots 下只找到 `C:\Users\Ma Ziyu\Documents\Blueprint\项目\测试项目`；只读 `node:sqlite` 看 `系统文档/信息.db`：**节点 6**（N0 11、N1 22、N2 33、N3 444、N4 档位测试 —— 均 普通；N5 专家测试 —— 专家 / Blender 建模（案例））；节点回收 1（不算）。
- 只读 import 已安装 host `框架.js`/`条.js` 算（同一套 `框架块们` / `节点块们` 函数，`平台视图` :94/:101-108 就用它们）：**目录 8 块** = `builtin/节点前/20-system-guide`（标题「系统说明」，1593 字）、`builtin/节点前/32-tactic-list`（Selector，程序）、`builtin/节点前/50-experts`（专家，程序）、`builtin/轮中/10-talk-reminder`（边做边说，程序）、`builtin-master:plan/轮前/10-vision`、`builtin-master:plan/轮前/30-divide`、`builtin-master:spark/轮前/10-spark`、`builtin-master:spark/轮前/20-run`；**架子 5**：experts（专家）、image-review（看图请你看；适用 `[普通,专家]`）、system-guide（系统说明）、tactic-list（Selector）、talk-reminder（边做边说）。
- **6 个节点的 插件们 各 4 个有效块**（全部来自 `builtin`：节点前 3 + 轮中 1），**不要们 全 0**。`~/.blueprint/presets`、`~/.blueprint/masters` 都不存在（无用户层）；项目无 `系统文档/框架` 目录（全走自带层）。→ 预期 `GET /studio/api/platform?项目=<测试项目>` 的 `value.节点们` 6 项、每项 `插件们.length===4, 不要们.length===0`；`value.目录.length===8`。
- 架子候选（照我们 v1 过滤）：`原名` 已在节点 插件们 里的剔除（system-guide/expert/tactic-list/talk-reminder 同名），**剩 `架子:image-review`**（适用 含 普通/专家；错们空）→ 一个合法「插一块」候选。`image-review` 当前没装在任何节点。
- 这是**只读调用 host 模块 + sqlite readOnly** 得到的（未发 HTTP；外探 127.0.0.1:57077 同端点 401 宿主鉴权，同既有审计边界）；实际 GET 的 JSON 形状由 §1.4 同源函数直接确定，最终 HTTP 200 由 in-viewer 盲验签。数据会随用户操作变：盲验以当时 GET 为准，不把本快照当永久断言。

### 2.3 哪些上游能力在我方不可达 / 不接线（提前说清）

- 砖上扳手：`viewer.html` 没传 `onOpenPlugins`（:483-486 注释）；`MirrorRender` 即便传，canvas 2.0.10 也不再渲染 `node-slots`（client.js:830-831）。要还原官方「扳手 → 左窗 slots 页签」需 canvas 左窗框架/槽位注册（ops_api §2.11）→ 不可能在纯 assets 模块完成；v1 不碰。
- 虚拟块的「现在的字」（@dsh 等）要宿主 ctx（agents/systemPrompt）、`技能段` 需要 DSH skill 服务（平台入口:228-264）→ v1 不读；常规块的 `?看&块` 虽然 API 在，但不是必需。
- 5 秒轮询 `use平台`（页.js:38）：我们无 setInterval 纪律 → 开页/刷新/动作响应/手动刷新；见 §3.3/§3.6（诚实偏离）。
- 没有 `onOpenPlugins`、没有左窗 = 没有现成的「当前选中节点」上下文；v1 dialog 有节点下拉（默认尝试 BpvNav.state().session 对应的节点，否则第 1 个）。

## 3. v1 UI / 数据流（`assets/viewer-slot.js`）

### 3.1 入口：顶栏「插槽」钮

- 初始化（defer，`viewer.html:118` 之后）：`if (window.BpvSlot) return;`（幂等，且在加任何监听前）；`var host=window.BpvHost; if(!host||typeof host.平台操作!=='function'||typeof host.getProject!=='function') { console.warn('[bpv-slot] BpvHost 不在… no-op'); return; }`。
- 建 `button#bpv-slot-entry.bpv-slot-entry`，`type=button`，`textContent='插槽'`，`title='插槽：看这个节点收到的块（prompt）；这个节点要不要'`。插到 `#inbox` 之后、`#status` 之前：`var st=document.getElementById('status'); st && st.parentNode ? st.parentNode.insertBefore(btn, st) : document.querySelector('header').appendChild(btn);`（v36 header :305-315，`#inbox` :313，#status :314）。不遮不改任何现有按钮；样式走 `header button` 继承（不另改 viewer CSS）。
- click：`if (!host.getProject()) { host.status('先选中一个项目', 'warn'); return; }` → `开()`。按钮始终在顶栏（无项目时按了只 warn）。
- 导出：`window.BpvSlot = { version: 1, open: 开, close: 关, refresh: 刷新 }`（验证/将来入口可用）。`open(编号?)` 可带起始节点 id；`open()` 依 BpvNav 或首个节点。
- **不做砖上扳手**：见 §2.3；这满足任务书「在砖上/或顶栏放入口」的顶栏方案，而不是照 README 的旧扳手形态（§1.2）。

### 3.2 dialog 结构与元素 id

```text
dialog#bpv-slot-dialog.bpv-dialog
  div.bpv-card.bpv-slot-shell
    div.bpv-slot-head
      h3#bpv-slot-title  「插槽」
      select#bpv-slot-node.bpv-select      aria-label「节点」；选项 `${编号} ${名字}`（view.节点们）
      button#bpv-slot-refresh.bpv-btn 「刷新」
      button#bpv-slot-close.bpv-btn 「×」 title「关闭（Esc）」
    p#bpv-slot-sub.bpv-note                 e.g.「预设 default · N0 · 普通 · 1 个有效块 · 0 个不要」
    p#bpv-slot-msg.bpv-note[data-tone]       inline 反馈（role=status/aria-live=polite）
    div#bpv-slot-body.bpv-slot-body          可滚（max-height；overflow:auto）
      section.bpv-slot-sec[data-pos=节点前]  h4「节点前」+ div.bpv-slot-chips
      section.bpv-slot-sec[data-pos=轮前]    h4「轮前 · 挑一块」+ …
      section.bpv-slot-sec[data-pos=轮中]    h4「轮中 · 到点」+ …
      section.bpv-slot-sec[data-pos=轮后]    h4「轮后 · 停前」+ …
        button.bpv-slot-chip[data-plugin]  标题 + i.bpv-slot-badge（来自 e.g. 自带）+（盖→ is-over）
      section#bpv-slot-off.bpv-slot-sec      h4「这个节点不要的（N）」+ chips（data-off）
      div.bpv-slot-addsec
        label「从架子插一块到本节点」 + select#bpv-slot-shelf + button#bpv-slot-add「插上」
      p#bpv-slot-warn.bpv-note               目录错们 / 目录缺失等只读告警
    div#bpv-slot-detail.bpv-slot-detail
      h4#bpv-slot-detail-title；p#bpv-slot-detail-meta（位置 · 来自 · 盖）；
      p#bpv-slot-detail-summary（一句话）；div#bpv-slot-detail-words（每个文件 span/pre）
      div#bpv-slot-detail-actions：button#bpv-slot-remove「这个节点不要它」（有效块）
                                    / button#bpv-slot-restore「放回」（node 层的不要项）
```

- 全部 DOM 用 `createElement` + `textContent`/`value`/`title`；**不用 innerHTML 拼服务器字串**（不用 innerHTML 也行）。`option.value` = 稳定 key（`plugin` / `编号`）；文本由服务器字符串 `textContent` 赋值，不拼选择器（循环比较）。
- 展示分组：用 `目录` 的 `位置`（节点前 / 轮前 / 轮中 / 轮后）把 `节.插件们` 分别进 4 个 section；`目录` 里查不到该 plugin → 归「未知」组（只读，标题=plugin id）。v1 只按块的主位置分组（上游 `插槽图` 是按每条钩子拆到多处，页.js:120-129——我们的简化，诚实标注）。
- 每个 chip 的文本=`标题`（`目录.get(plugin).标题`，缺失回退 plugin id）； badge 文本=`来自`；若 `盖号` 有，加 `盖` 小标/说明（`盖` 字是上游 来自 文本）。选中 chip 加 `.is-sel`（aria-pressed）。
- `不要` 段：`节.不要们` 每条渲染 chip；若 `在范围 === 'node:'+当前编号` 允许「放回」；否则只读提示 `在「在」这一层不要的（不是本节点层，v1 不放回）`。
- 详情：`目录` 该 plugin 的 `标题`、`一句`、`字们` 全文（每个 `{文件,文}`：文件名+`pre`，长文本自身滚动）、`程序`（true 且无字→「程序现拼的块（无自带文字）」）、设置数量提示（无编辑）；`错们` 非空时红色提示。
- 空态/错误：`节点们.length===0` → 「这个项目还没有节点」；阅读中 → 「读取平台视图…」；`value===null` → 「这个文件夹不是 Blueprint 项目」；`data.ok===false` → 原文；网络错 → error.message；`目录/节点们` 非数组 → 「平台视图形状不认识（后端旧？）」而**不抛**。所有都留在 dialog 内 `#bpv-slot-msg` + host.status('读插槽失败：…','error')（不覆盖别人的成功）。
- 关闭：`#bpv-slot-close` click→`dlg.close()`；native Esc 也触发 close；`dlg.addEventListener('close', ()=>{ 根引用置空; dlg.remove(); }, {once:true})`。点 backdrop 可选（不强制）。一次只开一个（已开→聚焦/按新编号切换，不再建）。

### 3.3 读与状态机

```text
状态: view=null, 当前编号=null, 选块=null (plugin id or 'off:'+id), 待确认=null, 忙=false, rev=0, dlg=null, opened=false
开(起始编号?):
  项目=host.getProject(); if(!项目) warn; return
  if (dlg) { 若起始编号 && 节点存在 → 当前编号=起始编号; 画(); return }
  建 dialog/结构 → document.body.appendChild → showModal; opened=true
  读视图(项目, 起始编号)
读视图(项目, 起始编号?):
  my=++rev; 读中=true; 显示「读取平台视图…」
  try: resp=await fetch(GET_URL, {credentials:'same-origin', cache:'no-store'})
       data=await resp.json().catch(()=>null)
       if (my!==rev || !dlg || host.getProject()!==项目) return   // 过期/关了/换项目 → 丢
       if(!resp.ok || !data || data.ok!==true) throw Error((data&&data.message)||('HTTP '+resp.status))
       v=data.value; if(!v) throw Error('这个文件夹不是 Blueprint 项目');
       if(!Array.isArray(v.节点们) || !Array.isArray(v.目录)) throw Error('平台视图形状不认识（后端旧？）')
       view=v; 选块=null; 待确认=null;
       当前编号 = (起始编号 && 有) ? 起始编号 : (BpvNav.state().session 对应 会话 的 节点号) || 节点们[0].编号 || null
       画(); 清 msg
  catch(e): if(my===rev && dlg) { 显示错误「读插槽失败：message」（error）+ host.status(同, 'error') }
  finally: if(my===rev) 读中=false

刷新(): 项目=host.getProject(); if(!项目) warn; return; 读视图(项目, 当前编号)
画(): 用 view + 当前编号 找 节；更新 #bpv-slot-node options（保留当前值；不存在则取首项）；
      重画 sections/chips（清空容器 textContent=''）/不要/add/detail；读选中=null 时显示提示「点一块看它说的字」
}
```

- 切节点：`#bpv-slot-node` `change` → `当前编号=select.value`；`画()`（**不再 GET**：一份 view 含全部节点）。换节点清 `选块/待确认`。
- 默认节点优先级：`open(编号)` 参 → `BpvNav.state().session` 与 `节点.会话` 匹配 → `view.节点们[0]`（若 BpvNav 不在/无 session 就直接跳过；`viewer-nav.js:99-102` 的 state() 返回 `{session, 项目}`）。
- `刷新`按钮/`BpvSlot.refresh`：重读一次 GET（保留当前节点+选块，若还在）。不订阅 bpv-frame、不 setInterval（见 §3.5）。
- 写动作成功后：不重新 GET，直接 `view = 果.value`（§1.5 完整视图）；`画()`。写后结果可能以 `结果` 带 `{插件}`/`{记号}`；不依赖它，但可用于成功文案/选中。
- 如果 `果.value` 不是数组形状（防御）：退回 `读视图(项目, 当前编号)`；不把坏对象塞进 view。

### 3.4 v1 三个写动作（精确载荷 + 守卫）

**共同守卫**：`忙` 同步置位（点击处理器第一行）；按钮 `disabled=true`（期间任何会写的按钮都不可点）；请求返回前 `finally` 恢复。每次发请求前 `var 项目=host.getProject(); if(!项目) warn; return`；`await` 后只在 `dlg && dlg.open && host.getProject()===项目` 时应用 `view=果.value`/重画；否则丢掉结果（若成功但已关/换项目：只 host.status，不碰 DOM）。`果.ok!==true` → `#bpv-slot-msg` 文本 = `果.message` 原文（`data-tone='error'`）+ `host.status('插槽操作失败：'+message,'error')`；view 不变、按钮恢复、可重试。任何 throw 都转成 `{ok:false, message}`（try/catch 包住 `平台操作`）。**不写 `项目`、不写 `loadTree`**。

1. **这个节点不要它** — 仅当选中项来自 `节.插件们`（有效块）时显示在详情操作行：
   - 首击 `#bpv-slot-remove`：`待确认=key`（key=`编号|plugin`）→ 重画，按钮文案「再点一次确认：这个节点不要它」（可加 `.bpv-btn-danger`）；点其他块/换节点/刷新/关闭都清 `待确认`（无定时器）。再击同 key 才发。
   - body：`{ 动作:'拿走', 编号: 当前编号, 插件: 选中项.plugin, 层: 'node:'+当前编号 }`（`平台操作` 自动补 项目）。**层固定为只这个节点**（不是上游删键默认的 `写处(层Of项)`——上游会把自带的删到「所有项目」层；v1 不动共享层，见 §1.5）。
   - 成功：`view=果.value`；`选块=null; 待确认=null`；`画()`；`结果.记号===true` → 文案「已在这个节点标『不要』：<标题>（更远层还有这一块）」；否则「已把这个节点的这一块拿掉：<标题>」；`host.status(同,'success')`。
   - 失败/无返回：原文显示，view 不变。
   - 服务端效果（§1.5）：若更远层有同名块，在 `node:<编号>` 层写 `不要` 记号 → 会出现到 `不要们`，可「放回」；若没有更远层（如自己刚装到 node 层的块），则整夹挪回收，`不要们` 不会多出（可再从架子插回）。

2. **放回** — 仅当选中项来自 `节.不要们` 且 `在范围 === 'node:'+当前编号`：
   - body：`{ 动作:'放回', 插件: 选中项.plugin, 层: 选中项.在范围 }`。`不要们` 的 `plugin` 是更远层那一份的编号（不是 `在范围`）——照 `平台入口.js:1165` `拆块号(要.插件).名` 取块名，正是 页.js:358 的 `放回` 形状。
   - 成功：`view=果.value`；保留节点，选块改 `放回` 的 item plugin（若新视图中存在）或清掉；`画()`；文案「已放回：<标题>」。失败原文。
   - 其它层的 不要（`在范围` 不是 node 层）**不给** 放回按钮（会影响所有节点/整类型/专家层——超出 v1 单节点范围）。显示其 `在` 与说明。

3. **从架子插一块到本节点** — `#bpv-slot-add`（要先在 `#bpv-slot-shelf` 选）：
   - 候选 = `目录.filter(项 => String(项.名||'').startsWith('架子:') && !(项.错们||[]).length && !项.底座 && (!项.适用 || 项.适用.includes(当前节点.类型)))`，并剔除「原名 已在 当前节点.插件们 或 不要们 的目录项.原名 里」的（上游 页.js:111-118 的 `可用`/`有名` 语义；`适用` 用 `节点.类型`，平台视图没 `种类` 旧字段，页.js 的 `节.种类` 是旧码）。候选按 目录 顺序；都无→select disabled「（没有可加的块）」、按钮 disabled。
   - body：`{ 动作:'装', 位置: 'node:'+当前编号, 插件: 选中候选的 名（'架子:…'） }`（=页.js:359）。不传 `设置`。
   - 成功：`view=果.value`；若 `果.value.结果 && 果.value.结果.插件` 是一个 string，则把它设为 `选块`（若存在 `节点.插件们` 对应 plugin）；`画()`；文案「已插上：<标题>」。失败原文、view 不变。
   - 范围固定 node 层（只这个节点）；不会改 `kind:`/`project`/`everywhere`/`master:` 层。

### 3.5 资源、样式、幂等（验收对照）

- **资源清单**：1 个 `<style id="bpv-slot-style">`（一次）；1 个 topbar 按钮；dialog 内一次 showModal 与元素级监听（随 dialog.close→remove 垃圾回收）；**无 MutationObserver、无 setInterval/setTimeout/rAF 循环、无 EventSource/WebSocket、无 bpv-frame 订阅**。`fetch` 只在 `读视图` 一处（GET）；写全部经 `BpvHost.平台操作`（不在模块里 fetch POST）。开页 1 次 GET；每次刷新 1 次 GET；每次写 0 次额外 GET（用响应 view）；无轮询。
- 用户输入无直接拼 HTML；所有 server 字串走 `textContent` / `option.value` / `title=`；不设 `innerHTML`。
- 样式：只加新 `.bpv-slot-*` 类；复用 viewer 既有 `.bpv-card/.bpv-title/.bpv-note/.bpv-btn/.bpv-input/.bpv-select`。建议 `.bpv-slot-shell{width:min(760px, calc(100vw - 24px)); max-height:86vh; display:flex; flex-direction:column; gap:8px}`、`.bpv-slot-body{overflow:auto}`、4 个 section 用 grid（窄屏折行）、chip 用 pill、选中/盖/禁用色用 `--at-accent-soft/border`、`--at-pill-error-bg`、`--dsw-alias-label-tertiary` 等（v36 viewer 里都已定义；实现时对 `--at-*` 存在性做一次核对）。**`[hidden]` 规则要 `display:none!important`（防 class display 压过 UA）**若用 hidden 折叠。
- 可访问性：dialog 以 `<h3 id=bpv-slot-title>` aria-labelledby（或 aria-label）；select 有 label/aria-label；芯片是 `<button type=button aria-pressed>`；`#bpv-slot-msg` `role=status aria-live=polite`；打开后焦点给 `#bpv-slot-node`（`showModal` 已把背景 inert）。
- `pagehide` 可选收场：关 dialog（一次监听 `{once:true}`）；不影响其它。幂等双载：`if (window.BpvSlot) return;` 在任何副作用前。
- 位置：dialog 是 body 顶层 fixed（native showModal），z-index 由顶层对话框保证；不依赖 #stage 变换；不与 addplus 的 #node-box / 其它 dialog 抢。

### 3.6 诚实偏离（相对上游页面）

- 不是左窗页签，是 `dialog`；入口是顶栏按钮 + 节点下拉（上游是左窗 slots 页，当前卡上已无扳手）。
- 不轮询：上游 use平台 5s setInterval 自动读（页.js:38）；v1 开页/刷新/写响应后更新（无定时器纪律）。
- 只按块主位置分 4 组（不是按每条钩拆多处）；只展示主要字段（不画上游的四格伞/层图例角标，改用 `来自` badge）。
- 写只做 3 个固定 node 层的动作；改条/新条/选层保存/设置/专家层页/虚拟块/开场 等一律不做（§5）。
- 未解决 `节.种类` 旧字段：v1 用 `类型` 做适用判断（若 reviewer 认为要严格照上游，仅影响架子 `适用` 过滤，不阻塞读面）。

## 4. 验收 R1–R5（预注册冻结；跑后不改口径）

| # | 判据 | PASS 线 / 判法 |
|---|---|---|
| **R1** | 入口/开页 | 顶栏 `#bpv-slot-entry`（文本「插槽」）存在，位于 #inbox 后 #status 前；无项目点击 → status warn、无 dialog；有项目点击 → `dialog#bpv-slot-dialog` 出现（含 title、节点 select、刷新、关闭），Esc/× 关闭并自删；再点重开；`window.BpvSlot.open/close/refresh` 可直调；幂等双载只有一个按钮/style。 |
| **R2** | 读视图（唯一 GET） | 开页/刷新：`fetch` = `GET /studio/api/platform?项目=<encodeURIComponent(当前项目)>`，`credentials:'same-origin', cache:'no-store'`，无 `加节点`/`session`/`看` 参数；响应 `ok:true,value.平台视图`；**节点 select 选项数 = `value.节点们.length`**（当前 测试项目 快照=6，均为 `编号 名字`）；切节点不新增 GET（一份 view 含全部）；GET 失败 / `ok:false` / `value:null` / 非 JSON → 对话框内原文 + status error，不崩、仍可关闭。 |
| **R3** | 位置/层/详情渲染 | 当前 测试项目：任取普通节点（如 N0）→ 4 个位置组为 `节点前=3`（系统说明 / Selector / 专家）、`轮前=0`、`轮中=1`（边做边说）、`轮后=0`，4 个 chip 的 badge 都是「自带」；`不要` 段 0 条；点「系统说明」chip → 详情显示标题、一句、字们（1593 字符的文本，`<pre>` 内）；程序块（如 Selector）显示「程序现拼的块（无自带文字）」提示（如无字们）；切到 N5 专家 → 仍 4 个有效块 / 0 不要。切节点改变内容且不 GET。无 `innerHTML` 注入 server 串（grep+DOM 检查）。 |
| **R4** | 最小写 roundtrip | 用一个临时验收节点/项目：①在 N0 选「系统说明」→ 首击 `#bpv-slot-remove` 变确认文案（不 POST）→ 再击 → 恰 1 次 `POST /studio/api/platform` body 含 `项目` 且 `{动作:'拿走', 编号:'N0', 插件:'builtin/节点前/20-system-guide', 层:'node:N0'}` → 200 ok true → view 立即重画：N0 有效 4→3，`不要` 段出现该项（`在范围==='node:N0'`），status 成功文案；②选中该 不要 项 → `#bpv-slot-restore` → body `{动作:'放回', 插件:'builtin/节点前/20-system-guide', 层:'node:N0'}` → 有效回 4、不要回 0；③ `#bpv-slot-shelf` 选候选（当前快照应剩 `架子:image-review`）→ `#bpv-slot-add` → body `{动作:'装', 位置:'node:N0', 插件:'架子:image-review'}` → 有效 4→5，新块出现在其位置组/来自=只 N0；对它的 不要 → 有效回 4；④非 node 层的 不要 项不出现 放回 按钮。写成功后**没有额外 GET/没有 loadTree**；校验用独立临时项目或按既有删除流程清场。 |
| **R5** | 失败面/资源/回归 | grep：0 setInterval/setTimeout/EventSource/WebSocket/MutationObserver/rAF（剥注释）；fetch 恰 1 处（GET）；写全部 `host.平台操作`（无模块直 POST）。`ok:false`/HTTP 错/throw → `message` 原文落 inline(tone error)+status，view 不变，按钮恢复；`忙` 连点=1 次 POST；POST 在飞时关 dialog/换项目 → 迟到响应不写 DOM 不碰新 dialog；双载幂等。`node --check assets/viewer-slot.js` exit 0；diff 仅新增该 asset（+本档），viewer.html/index.js/client.js/现有 assets 零 diff；`#inbox/#addnode/#say/#status` 等既有按钮可照常（静态+UIA 回归）。 |

## 5. 不可行 / v1 明确不做（如实）

1. **砖上扳手**：当前 canvas 2.0.10 的卡已无该按钮（client.js:830-831）；viewer 没传 onOpenPlugins（viewer.html:483-486）；MirrorRender 的卡不归我们画。硬做只能自注入覆盖层（像 addplus），但会造出上游没有的第二种入口且与「换类型」钮相邻；v1 取顶栏入口。
2. **左窗 slots 页签 / 官方槽位注册**：需 canvas/layout 左窗框架（`blueprint.left.tab`）；我方无此基础设施 → 不实施。
3. **改字、改标题、改时刻/什么时候（改条）**：需要把 `字们` 全文放编辑区、按 `存到层` 语义选择层（node/project/everywhere/master）/换编号回选、以及 `条.js:98-135` 的整段校验；v1 不做（做会触碰共享层、要复杂弹层选择；留给 P2）。
4. **新写一条（新条）**：需 title/时刻/文字/可选 什么时候，还要选范围层；v1 不做。
5. **卸（拿走整块到回收）/存到层/并层/设置/底座/配专家/撤专家/存预设/改开场**：均不在 v1。
6. **专家自己那一层的插槽（大师页「高级」）**：需要 `?大师=` 视图与专家页；v1 不做（本项目 N5 的专家层没有自建块）。
7. **虚拟块（@dsh / @open / @events / @selector）与「块现在的字」**：需要 DSH ctx / agents / systemPrompt / skills 等；`?看&块` 只读 API 在（平台入口:1083、:228-264），但依赖运行态 agent；v1 不做。
8. **5s 自动轮询**：与零定时器纪律冲突；改手动/动作后（§3.6）。
9. **树字段里的插槽数据**：没有；必须 GET 平台视图（§1.4），多一次只读请求是设计使然（BpvHost 没平台读；同模板 addplus 先例），不申请共享一行（若有该行也可复用，但非必须）。
10. **危险写防护**：v1 固定 node 层、只 `拿走` 可被 `放回`；`在范围!==node:<编号>` 的 不要 不给放回；不做 `覆盖`/共享层写，不能误伤别节点；仍建议 R4 在临时项目验证。

## 6. 落地清单 / 验后去向

- **新增**：`assets/viewer-slot.js`（IIFE，`window.BpvSlot` v1；实现 §3 全部）。
- **不改**：viewer.html / index.js / client.js / package.json / 现有 assets；`viewer.html:118` 挂载点是 v36 既有行。
- **实现自验**：`node --check assets/viewer-slot.js` ×2；静态断言（URL/载荷常量/ID/无定时器/innerHTML 0）；后续 reviewer + executor 按 §4 R1–R5 + UIA/Network 盲验。
- **数据证明（可选）**：验证时先 GET 一次 `?项目=…` 看 `节点们` 数（当前快照 6）与 `目录` 数（8）作基线；写测试后恢复（放回、或删临时项目），不改生产项目。
- **若 review 要求收缩**：删 §3.4 三个写动作与 R4（保留其余）→ 纯只读插槽页；§3.1–3.3/3.5/§4 R1–R3,R5 仍成立，不需改其它设计。

## 7. 边界声明

- 本档 = 源码对照 + 只读 host 模块/sqlite 探针（未发 HTTP、未写项目、未动 UI/现场）。快照 2026-12-21 23:5x（数据会变，盲验以当时为准）。
- 行号=本机 @wbohui123 2.0.10 安装产物；上游 GitHub main 可能更新（未拉网），不作行号锚。
- `平台视图` 的 `节点们` 没有旧 `种类` 字段（页.js 旧码用 节.种类 = undefined）——我们的适用过滤用 类型；这是已知小偏差（§3.6）。
- R1–R5 预注册冻结于本档；不符数据如实记，不反向改口径。
