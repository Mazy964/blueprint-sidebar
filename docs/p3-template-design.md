# P3·M 模板设计 —— 加节点表单「模板」行 / 用模板 / 存成模板（t54，2026-12-21 writer-ds）

- 依据：`docs/blueprint-parity-modules-w3.md` §M（:10、:14、:18）；`docs/blueprint-feature-parity.md`:38（模板 ✗）、:67（模板 2 套）；t54 任务书。
- 基线：master `43b8598` = v35；branch `p3/template`；worktree `..\Blueprint-Sidebar-p3-template`。本轮只交付 `docs/p3-template-design.md`。
- 上游取证 = 本机安装产物（@wbohui123 2.0.10，下称 canvas / 平台入口 / 模板 / 蓝图切换）：
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-canvas\`（README.md、加节点.js、首页.js、client.js、台树.js）
  - `...\@wbohui123\blueprint-studio\src\平台入口.js`；`...\blueprint-host\src\模板.js`、`大师.js`；`...\blueprint-layout\蓝图切换.js`
- 我们的家底：`viewer.html` v35（1731 行）；挂载点 `viewer.html:113` 已备（defer，404 静默）；BpvHost `viewer.html:1724-1725`；showNodeBox `viewer.html:820-995`。

## 0. 一页结论

| 问题 | 定案 |
|---|---|
| 交付物 | 纯新增 `assets/viewer-template.js`（`window.BpvTemplate` v1）；**零共享文件改动**；挂载点 `viewer.html:113` 已在 v35 就绪。 |
| 挂在哪儿 | 不新建面板。运行时 `#node-box`（showNodeBox 建的加节点卡片）出现时，在 `.bpv-foot` **之前**插入 `#bpv-tpl-block`；`MutationObserver(document.body, childList)` 检测卡开/关，box 作废即弃引用。 |
| 何时出现 | 仅「新开母节点」：`#node-parent.value === ''` 才显示；选了上一层（加子节点）即 `hidden`。showNodeBox 不是方案表单；父候选本身已滤掉灰卡（viewer.html:932-934）。 |
| 读模板们 | BpvHost **没有**暴露平台读 → 模块同源 `GET /studio/api/platform?项目=<项目>&加节点=1`（`credentials:'same-origin'`, `cache:'no-store'`，与 viewer-addplus.js:212-216 同款）→ `value.模板们`。每只 box 在根层可见期间至多读一次。 |
| 用模板 | 选一个模板 → 点「建好」→ `BpvHost.平台操作({ 动作:'用模板', 名 })`（项目由平台操作自动补，viewer.html:1036）。成功后只关本次 box → `loadTree(项目)` → 成功 status（带 `编号` 与节点数）。整棵新树，都停着。 |
| 存成模板 | 入口放**模板块里的小按钮「存成模板…」**（不是右上角、不是顶栏），点开块内表单。`BpvHost.平台操作({ 动作:'存成模板', 编号, 名, 一句 })` → `value.模板`；成功重读 模板们 并把选择切到新模板。 |
| 上游口径差异（必须如实） | README:13 的「加号段模板」是 11-22 的旧版口径；本机 2.0.10 现行代码 11-23 已把模板移到首页左列、存成模板移到顶栏蓝图名下拉，12-02 又加了模板预览。本 M 按任务书做 README 口径的**加节点表单内模板行**，全部用**现行的** service 契约（GET / 用模板 / 存成模板 都仍在）；不是当前上游布局。 |

## 1. 上游取证（行号=本机 @wbohui123 2.0.10 编译产物）

### 1.1 README「加号」段（t54 的契约出处）

`blueprint-canvas/README.md:13`（加号，同一长行内）写：

> 「11-22 主页讨论加了模板：只在新开母节点时（上一层是空、不是方案里的）左边多一行「模板」，右边列出能用的模板（`GET platform?加节点=1` 回的 `模板们`），挑一个按「建好」POST `{动作:'用模板', 名}`，整棵开成最上面一排的一棵新树、都停着；下面一块把图上一棵树「存成模板」（POST `{动作:'存成模板', 编号, 名, 一句}`）。节点卡上不加钮（段二 2.7）。」

要点四条：①只在新开母节点（上一层空、非方案）；②左「模板」一行 + 右边可选模板；③选一个按「建好」用 `用模板` 整棵开新树（都停着）；④下面一块把图上的一棵树存成模板。

### 1.2 现行 2.0.10 代码已把模板搬走（必须如实记，防误称「对齐现行上游」）

- `blueprint-canvas/加节点.js:5`：「模板不在这里（11-23 用户：「模板不是在新建节点这里面的，而是一个单独的启动路径」）：在主页左边一列（首页.js），存成模板在顶栏蓝图名下拉里。」同句见 `client.js:2616`。README 至今保留 11-22 的旧段，但现行代码在 11-23 已修订为「主页左列 + 蓝图名下拉」。
- 现行主页入口：`首页.js:46-69` 首页三组（星标/最近/模板）模板卡取 `模板们` 的 `{名, 一句, 系统, 节点们}`（:69）；`首页.js:200` 参数表；`:271` 点模板卡 `await 用模板?.(卡.name)`。`client.js:6480-6496` 在空图时调 `加节点选项()` 取 `值.模板们`；`:6503-6509` 首页用模板（先 `要项目`，再 `平台({动作:'用模板', 名, 项目: 项目.路径})`）；`:6518` 模板预览成真时**额外**带 `节点们`/`连线们` 来。
- 现行存成模板入口：`蓝图切换.js:2` 记「11-23：…多了…『存成模板…』（模板不在加节点面板里了…）」；`:123` 项目「…」菜单里的「存成模板…」；`:126-137` 表单（哪一棵 / 模板名字 / 什么时候用它）；`:29-44` 读根、保存请求、错误文案。`client.js:4456-4458`（12-02 模板预览）：「点模板＝进空白页…图上照模板画一棵预览树，不建文件夹」；`:4464` 模板行形状 `{ 名, 节点们: [{ 键, 名字, 类型, 大师, 接在, 描述 }] }`。
- **定案**：任务书明确要我们做「加节点面板的模板行（用模板 / 存成模板）」并给了 README 口径 → 照做（下面 §2-§4）。不搬首页模板列、模板预览草稿、新建/修改/删除模板、模板星标（§6 留档）。service 侧的 `模板们`/`用模板`/`存成模板` 契约在 2.0.10 没变（§1.3），所以我们的提交面与现行 server 完全一致。

### 1.3 live 契约（平台入口.js + host 模板.js）

#### 1.3.1 读：GET `/studio/api/platform?项目=<路径>&加节点=1` → `value.模板们`

- 路由 `平台入口.js:1084`：`if (问.has('加节点')) return json(res, 200, { ok: true, value: 加节点选项(根0, await 外部状态(根0)) })`。成功信封=HTTP 200 `{ok:true,value}`，错误=HTTP 400/403 `{ok:false,message}`（:1194-1195）。
- `加节点选项`（:279-288）：`模们 = [...模板们().values()].map(模板行)`（try/catch，读失败→[]，:283-284）；返回对象含 `模板们: 模们`（:288），同车还有 外部们/dsh/大师们/下一个编号/导入会话——本模块**只读 `value.模板们`**，其余不碰。
- `模板行`（`模板.js:114-116`）给界面的形状：

```json
{
  "名": "3D 游戏开发（示例）",
  "一句": "想做一个 3D 小游戏：先把玩法做成立，再定美术风格、做模型",
  "系统": true,
  "节点们": [
    { "键": "N0", "名字": "plan", "类型": "专家", "大师": "plan", "接在": null, "描述": "…第一行≤80字…" }
  ]
}
```

- 字段：`名`（string）、`一句`（string，可空）、`系统`（boolean=true 自带）、`节点们`（每项 `键/名字/类型/大师/接在/[并行母组]/描述`，描述=写给节点的话的首行截 80，:114-116/:121）。不要假设 `一句` 非空：真实数据里「个人网站开发（示例）」的 一句=""。
- 来源与顺序（`模板.js:104-110`）：用户夹 `~/.blueprint/templates/<名>/`（:24）先入 Map；`自带` 夹（bundle 蓝图的 `模板/<名>/`，:26）依次补缺；`藏单`=用户夹 `.删掉的.json`（:95-100）；同名用户优先、按名 `localeCompare` 排（:109）。模板文件夹结构 `TEMPLATE.yaml`（name/summary/nodes）+ 自带大师卡（:5-12、:39-49）。
- 注意：`模板草稿夹`（`~/.blueprint/模板草稿`，:31）是编辑模板用的草稿库，**不是模板**、不出现在 `模板们`。

#### 1.3.2 用模板：POST `{项目, 动作:'用模板', 名}` → `{编号, 编号们, 键们}`

- 分派 `平台入口.js:894-896`：`case '用模板': return await 用模板(根, String(要.名 ?? ''), Array.isArray(要.节点们) ? { 节点们: 要.节点们.slice(0,200), 连线们: ... } : {})`。**我们不带 `节点们`**（那是 12-02 预览改过的副本；v1 无预览，照模板原树）。
- 成功 `value` = host `用模板` 的返回 `{ 编号: 编号们[0], 编号们, 键们: {模板键→新编号} }`（`模板.js:227`）。`编号` 可能是空串时才看 `编号们[0]`兜底。
- 语义（`模板.js:200-228`）：`模板Of(名)` 不存在→`Error('没有模板「X」')`（:201-202）；非 Blueprint 项目→`这个文件夹不是 Blueprint 项目`（:203-204）；默认 `节点们 = 模.节点们`（:205）；`模板母组们` 校验并行组（:206、:52-62）；事务里逐个 `开节点(库,{类型,名字,描述:首行,上一层: x.接在 ? 号们.get(x.接在) : null, 专家: x.大师})`（:212-217）——**根=上一层 null，整棵在最上面一排**；给并行组恢复组（:223）；之后把 `x.描述` 写进节点文件（:225）。全程**没有开始/说**→ **都停着**。带的大师卡若本机没有则拷到用户大师夹（:208-209）；返回前不启动任何会话。
- 边界：模板含外置类型（codex 等）时，`用模板` 不在 `平台入口.js:1119-1133` 的就绪闸清单里，照建（host 直接 开节点）；我们不做额外校验、不猜。
- 不存在「用模板」的预览态：调用立即开新树；单次请求，无后续必需写。失败 message 原文由平台操作带回。

#### 1.3.3 存成模板：POST `{项目, 动作:'存成模板', 编号, 名, 一句}` → `{模板: 模板行}`

- 分派 `平台入口.js:897`：`return { 模板: 模板行({ ...存成模板(根, 编号Of(要), { 名: 要.名, 一句: 长度(要.一句, 600) ?? '', 覆盖: 要.覆盖 === true }), 层: '用户' }) }`。
- `编号Of`（:337）：`String(要.编号 ?? '').trim()`，空→`没说哪个节点`；`长度(值,上限)`（:336）→ `String(值).slice(0,上限)`；即 `一句` 在服务端再截 600（我们前端 maxLength 200，上游同款）。**`覆盖` 不传**（false）；撞名由 server 报错，见下。
- host `存成模板(根, 编号, {名, 一句, 覆盖})`（`模板.js:127-168`）逐条校验：
  - `认模板名(名)` = `认大师名`（`大师.js:45-50`）：trim + 连续空白压一空格；空→（模板名版）`模板要写名字`；`>40`→`名字最长 40 个字`；含 `\ / : * ? " < > |` 或 NUL 或点开头→`名字里不能有 / \ : * ? " < > | ，也不能用点开头`。**前端 maxLength=40 与 trim 对齐**，非法字符交 server 原文。
  - 非项目→`这个文件夹不是 Blueprint 项目`（:130）；无此节点→`没有节点 X`（:132）；**必须母节点**：`if (头.上一层) throw '只能把一棵树的母节点存成模板'`（:133）。
  - 同名（`用户模板夹/<名>` 已存在）且 `覆盖`!==true → `已经有一个模板叫「X」了，换个名字`（:154-156）。覆盖会整夹删后重建（:156-157）——**v1 不发 覆盖**。
  - 起点若属并行母组：`起点们 = 根们(库).filter(同组)`（:147-149）——传组内任一成员＝整组存；否则从给定根起。随后 `走` 用 `归属子节点` 深度遍历，把 每个节点 {key=原编号, name, type, master?, description?, after?} 收集，组>1 写 `parallelGroup`（:134-151）；`规整节点们` 校验一棵树/接成环等（:65-92）。
  - 落盘 `~/.blueprint/templates/<名>/TEMPLATE.yaml`（:153-166）；用户自己的大师卡整张拷入（:161-165）；`summary ≤600`（:166）。返回 读模板(夹)（:167）→ 分派层套 模板行 + 层:'用户'。
- 相邻但**不做 UI**：`存图成模板`（:899，模板草稿整图保存）、`删模板`（:900；例外路由：不带项目时 `平台入口.js:1101-1102` 直接受理）——验收清场可用 `删模板`。

## 2. 我们这一侧：v35 家底与 #node-box DOM（注入面）

### 2.1 BpvHost（viewer.html:1724-1725）与 平台操作 / loadTree / getTree

- 只暴露 `{ getTree, getProject, 平台操作, loadTree, status }`。**没有 平台读**（viewer.html:1044-1054 的 `平台读` 只在闭包里）→ 读模板们要模块自己 `fetch`（同 viewer-addplus.js:212-216 的先例）；写动作全部 `BpvHost.平台操作`。
- `平台操作(body)`（viewer.html:1031-1042）：`JSON.stringify(Object.assign({ 项目: streamProject }, body))`（:1036）——**线上 body 带 项目**；成功 `{ok:true,value}`；HTTP 非 2xx/`ok:false`/解析失败/网络错 都归一成 `{ok:false,message}`（message=`data.message` 或 `'HTTP '+status` 或 error.message）；`!streamProject` 直接 `{ok:false,message:'还没有项目'}`。因此调用方拿到 `果.ok===true` 才看 `果.value`；否则**原样显示 `果.message`**。
- `loadTree(projectPath)`（:542-558）：自己 `status('读树…')`，成功 `renderTree` 返回 true（:556）；任何失败已写 `读树失败：…` 并返回 false（:547/:550/:553/:555/:557）。→ 我们在它返回 **true 后**才写成功 status；false 不改它的错误文案（照 addNode 的 :811-814 口径）。
- `getTree()` 回 `currentTree` = `台树(raw)` 产物（:505、:508）。`台树.js:120` 返回 `{...tree, 根们: [node_id…], roots, nodes, 连线们}`；节点 `node_id` 与 `号` 都是编号（:46-49）；缺上一层参照→`上一层=null`（:98-99）；灰卡 `灰:true`（:91-93）、队员 `队员`、待删 `待删`（:71-80）。`根们` 可能含灰/队员（层次按 !上一层 收，:325-333），**必须过滤**（§3.6）。

### 2.2 showNodeBox 的 DOM 与插入锚点（v35 逐行）

`showNodeBox(prefillName, prefillInfo, prefillParent, prefillModel, prefillType, prefillMaster)`（viewer.html:820-995）同步建完整张卡：

| 元素 | 选择器/字段 | 行 | 备注 |
|---|---|---|---|
| 卡 | `div#node-box.bpv-card` | 823-826 | inline：absolute top 41 left 10 z 9 width **320px**；`#node-box` 在静态 HTML 里不存在，运行时才有 |
| 已开判定 | `if (existing) { existing.querySelector('input').focus(); return; }` | 821-822 | 已开只聚焦，**不重建、不发 change**（对 §2.3 的边很重要） |
| 字段（按序 append） | `#node-name`(830) → `#node-model`(840) → `#node-effort`(846) → `#node-type`(897) → `#node-master`(905) → `#node-parent`(927) → `#node-info`(946) | 828-959 | 全是 `.bpv-label` 包控件（flex column，:256-257） |
| 上一层 | `select#node-parent.bpv-select` | 926-942 | 第 1 项 value `''` =「根层（默认）」(930-931)；候选=树 nodes 滤 `!灰 && !队员 && 待删==null`（932-934）；prefill 后设置 `parentSel.value`（941） |
| 页脚 | `div.bpv-foot`：取消 + 加节点（primary） | 953-958 | `.bpv-foot` 是卡内唯一一个，插在它**前面**＝关键信息下面、按钮上面 |
| 挂载 | `document.body.appendChild(box)` | 960 | body 直接子节点 → 观察 `document.body {childList:true}` 即可抓开/关 |
| 提交 | `go()` → `box.remove(); void addNode(...)` | 962-982 | 原有加节点通道；我们的按钮**不走** go |
| 键盘 | name Enter=go；info Ctrl+Enter=go；Esc 关 | 985-994 | 我们不加键盘处理，不干扰 IME 守卫（isComposing/229） |
| 打开入口 | `#addnode` click 守卫 `streamProject` → `showNodeBox()` | 996-999 | 无项目开不了表单 |

- 加节点失败重开：`addNode` 失败后 `showNodeBox(name, info, parent, 模型||null, 类型||'', 大师||'')`（:804-808）→ 新 box、新一轮注入。
- `showNodeBox` 是全文件唯一造 `#node-box` 的地方；**没有「方案里」的上下文**（方案审核是 viewer-planreview.js 的另一套 UI，不碰此 id）。`#node-parent` 选项把灰卡滤掉（:932-934），所以「上一层是空、不是方案里的」在本项目里等价于 **`#node-parent.value === ''`**。若以后父选择器消失/改名 → 必 fail-closed（不显示块）。
- CSS 类可复用：`.bpv-input/.bpv-select`（:258-266，recessed+focus 环）、`.bpv-btn(-primary)`（:236-250）、`.bpv-note`（:234）、`.bpv-label`（:256-257，**column flex:1，行内布局不要套它**）。

### 2.3 与 P2·J 外置加号模块的已证实交互（viewer-addplus.js，v35 已有）

- addplus 开表单 = `document.getElementById('addnode').click()` 后 **直接** `sel.value = 母号 || ''`（viewer-addplus.js:180-183），**没有 dispatch change**。若表单原本已开（root，本块可见），用户再点某卡下加号：showNodeBox 直接 return（:821-822），addplus 把 value 改成母号 → 只监听 `change` 会**失灵显示**。→ 设计加**一个 document click 捕获监听**：任何 click 后 `queueMicrotask(同步)`（事件派发全部走完后读 `#node-parent.value`），覆盖此路；不动 addplus、不依赖它。
- addplus 自己也做同形 GET `?项目&加节点=1`（viewer-addplus.js:212-216）；viewer 的 showNodeBox 每次开卡还会为「大师们」平台读一次（viewer.html:911）。⇒ 每开一次表单最多 3 个同形只读 GET（大师/外部/模板）；模板只读一次、有界（§3.4/§3.7 披露）。
- addplus 的贴位只改 `#node-box.style.left/top`（viewer-addplus.js:191-201）——我们的块在卡内流式布局，无坐标冲突。

## 3. 模块设计：assets/viewer-template.js（window.BpvTemplate v1）

### 3.1 外形、初始化与幂等

- 单文件 IIFE `'use strict'`。最前：`if (window.BpvTemplate) return;`（幂等，**在加任何 listener/observer/style 之前**）。`var VERSION = 1;`。
- `var host = window.BpvHost;` 缺席（独立打开/主脚本没跑到）→ `console.warn('[bpv-template] BpvHost 不在… no-op')` 后 return（不崩）。
- 初始化：`注样式()`（`<style id="bpv-tpl-style">` 只一次）；记 `stage? no need`；`new MutationObserver(扫).observe(document.body, { childList:true })`（**唯一 observer；只 body 直接子节点**：#node-box 是 body 直接子节点）；`document.addEventListener('click', 点后复算, true)`（一次，捕获+passive，回调只 `queueMicrotask(同步)`，不 preventDefault/stopPropagation）；**初始 `扫()` 一次**（万一加载时 box 已存在）。
- 对外：`window.BpvTemplate = { version: VERSION, refresh: 刷新模板, openSave: 打开存成面板 }`。`refresh()` 在当前 box 根层可见时重读模板们（验收/调试直调）；`openSave()` 给将来蓝图切换下拉留的调用口（§4），不存在也不影响本模块。
- 无 `setInterval`、无常驻 `setTimeout`、无 `EventSource`/WebSocket；无 `bpv-frame` 依赖（不需要，树变化由用户动作+平台操作后的 loadTree 覆盖）。

### 3.2 注入与同步状态机

状态（闭包）：`当前box`、`块`、`模板们=[]`、`读过=false`、`读中=false`、`用忙=false`、`存忙=false`、`根们=[]`、`序号=0`。

```text
扫():
  box = document.getElementById('node-box')
  if (!box) { 当前box=null; 块=null; 模板们=[]; 读过=false; …; return }
  if (box !== 当前box) { 当前box=box; 注入(box) }   // 新 box（首开 / 失败重开）→ 全新块
  同步()

注入(box):
  if (box.querySelector('#bpv-tpl-block')) return      // 已有不重复建
  建块() ; foot=box.querySelector('.bpv-foot')
  foot ? box.insertBefore(块, foot) : box.appendChild(块) // 插在 .bpv-foot 之前
  绑控件(块) ; psel=box.querySelector('#node-parent'); psel?.addEventListener('change', 同步)

同步():
  if (!当前box || !当前box.isConnected) { 当前box=null; 块=null; return }
  psel = 当前box.querySelector('#node-parent')
  显示 = !!(psel && psel.value === '')                  // 上一层空=根层；无 #node-parent → fail-closed
  块.hidden = !显示
  if (显示 && !读过 && !读中) void 载模板()              // 首次可见才 GET，一 box 至多一次
}
```

- 观察器回调只做 `扫()`（微任务合并，DOM 批结束后一次）；box 关闭（remove）→ 观察器触发 → 当前box 清空、引用断开；旧响应回来时 `box.isConnected`/`当前box===box` 不成立 → 丢弃（§3.5/3.6 的 stale 守卫）。
- 点后复算：`document click capture` → `queueMicrotask(() => { if (document.getElementById('node-box')) 同步() })`；多个 click 同 tick 用 `已排队` 旗标合并。`change` 监听是第一时间路径；捕获 click 是 addplus 直改 value 的补丁路。
- 不删除/不重排 viewer 任何节点；只 append 自己的块和改 `hidden`。

### 3.3 块 DOM（全部新 id 前缀 `bpv-tpl-`；已 grep 无冲突）与样式

```text
div#bpv-tpl-block.bpv-tpl-block                         ← 注入块（初始无 hidden；同步按 parent 切）
  div.bpv-tpl-row
    label.bpv-tpl-lab[for=bpv-tpl-pick]  文本「模板」
    select#bpv-tpl-pick.bpv-select.bpv-tpl-pick         (aria-label="模板")
      option[value=""] （不用模板）
      option[value=<名>] 「名」+（系统?（自带）:''）      (title=一句)
    button#bpv-tpl-use.bpv-btn.bpv-tpl-use[type=button] 「建好」  disabled 默认
  p#bpv-tpl-one.bpv-note.bpv-tpl-one                    ← 选中说明/行状态（textContent，可 hidden）
  div.bpv-tpl-savehead
    button#bpv-tpl-save-toggle.bpv-btn.bpv-tpl-save-toggle[type=button] 「存成模板…」
          aria-expanded="false" aria-controls="bpv-tpl-save"
  div#bpv-tpl-save.bpv-tpl-save[hidden]                  ← 默认折叠
    label.bpv-label#bpv-tpl-root-wrap[for=bpv-tpl-root]  <span>哪一棵</span><select#bpv-tpl-root.bpv-select>
        （根数>1 才显示 wrap；option value=node_id，文本「号 名字」）
    label.bpv-label[for=bpv-tpl-name]  <span>模板名字</span><input#bpv-tpl-name.bpv-input maxlength=40>
    label.bpv-label[for=bpv-tpl-summary] <span>什么时候用它</span><input#bpv-tpl-summary.bpv-input maxlength=200>
    div.bpv-tpl-savefoot
      button#bpv-tpl-save-cancel.bpv-btn 「取消」
      button#bpv-tpl-save-go.bpv-btn.bpv-btn-primary 「存成模板」
  p#bpv-tpl-msg.bpv-note.bpv-tpl-msg[role=status][aria-live=polite]   ← 内联反馈（data-tone）
```

- **样式**（注到 `<style id="bpv-tpl-style">`；全部自定义类，不动 viewer 类）：`.bpv-tpl-block{display:flex;flex-direction:column;gap:6px;padding:10px 0 2px;border-top:1px solid var(--at-border-subtle)}`；`.bpv-tpl-row{display:flex;align-items:center;gap:6px}`；`.bpv-tpl-lab{flex:none;color:var(--dsw-alias-label-secondary,#a7adb8);font-size:12px;font-weight:560;white-space:nowrap}`；`.bpv-tpl-pick{flex:1 1 auto;min-width:0;width:auto}`；`.bpv-tpl-save{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:1px solid var(--at-border-subtle);border-radius:10px;background:var(--at-surface-soft)}`；`.bpv-tpl-savefoot{display:flex;justify-content:flex-end;gap:8px}`；`.bpv-tpl-msg[data-tone="error"]{color:var(--dsw-alias-state-error-primary,#ff8787)}`；`.bpv-tpl-msg[data-tone="ok"]{color:var(--dsw-alias-state-success-primary,#69db7c)}`。小号按钮沿用 `.bpv-btn`。
- **`hidden` 必须胜过 class**：`.bpv-tpl-block[hidden], .bpv-tpl-save[hidden], .bpv-tpl-one[hidden], .bpv-tpl-msg[hidden]{display:none!important}`（否则我们给 class 写的 `display:flex` 会盖过 UA `[hidden]`——必现坑）。
- **高度兜底**：模块样式加 `#node-box{max-height:calc(100vh - 52px);overflow-y:auto}`（只在模块加载期间生效）。320px 宽卡+7 个原字段已近 500px 高，展开存表会超矮窗；这条让卡能滚、不裁掉按钮。不改 viewer.html 文件，仅运行时 CSS。
- 无障碍：`<label for>` 与控件配对；按钮全 `type=button`；`aria-expanded` 随 save 面板开合切换；`#bpv-tpl-msg` 用 `role=status/aria-live=polite`。打开存面板后 focus `#bpv-tpl-name`（上游 autoFocus 同款），取消/成功关闭后回焦 toggle。
- **安全**：所有 server 字串（模板名/一句/错误 message）一律 `textContent`/`option.value/option.textContent`/`title=` 赋值；**不用 innerHTML 拼服务器数据**。不拼 CSS 选择器取 option（用循环比较 value），防引号注入。

### 3.4 读 `模板们`（GET）与 pick 的渲染

- 触发：box 根层可见且 `!读过 && !读中`（`同步`里）；保存成功后强制重读（`刷新模板(新名)`）；`BpvTemplate.refresh()` 可直调。**隐藏（加子节点）时不读**。
- 请求：`fetch('/studio/api/platform?' + new URLSearchParams({ 项目: 项目, 加节点: '1' }).toString(), { credentials:'same-origin', cache:'no-store' })`。`项目 = host.getProject()`（空则不读，状态「先选中一个项目」）。
- 响应：`resp.ok` 先判；`data = await resp.json().catch(()=>null)`；`!data || data.ok !== true || !data.value` → 错误 `(data && data.message) || ('HTTP '+resp.status)`。`value.模板们` 不是数组 → 错误 `模板们缺失`。**成功才置 读过=true**；失败置 `读中=false` 保留可重试（下次可见/refresh 再读）。
- 净化：逐项 `名=String(x.名 ?? '').trim()`（空跳过）、`一句=String(x.一句 ?? '')`、`系统=x.系统===true`、`n=Array.isArray(x.节点们) ? x.节点们.length : 0`。**保留服务端顺序**（user 同名优先 + 名字排序，1.3.1）。同名重复（不该有）先到为准。
- 渲染：先清空 `<option>`；第 1 项 value `''` 文本「（不用模板）」。若 `模板们.length===0`：select disabled 单选项「（还没有模板）」，`建好` disabled，`#bpv-tpl-one` 文本「还没有模板。下面可以把图上的一棵树存成模板。」。否则每项 option：`option.value = 名`；`option.textContent = 名 + (系统 ? '（自带）' : '')`；`option.title = 一句 || 名`。
- 选择态：初始 `''`（不默认选首项，防误点）；`change` → 更新 `#bpv-tpl-one` 与 `建好.disabled = !值 || 用忙`。选中时的说明：`#bpv-tpl-one` = `一句 || '（没有一句话说明）'` + ` · 共 N 个节点` + ` · 自带`（依据模板行字段，不编造）。未选时提示：「选一个模板，按「建好」：整棵开成最上面一排的新树，都停着（下面的名字/类型/关键信息不参与）。」
- 读中：select disabled，单选项「（读模板中…）」，`建好` disabled；读失败：select disabled 单选项「（模板读不到）」，`#bpv-tpl-one` 文本「模板读不到：<message>」（tone error），`建好` disabled；手动加节点仍可用。
- `刷新模板(要选的名?)`：重跑 GET，成功后重建 options，若 `要选的名` 存在于列表则 `pick.value=要选的名`，否则若旧选仍在则保留，否则 `''`；同步说明与按钮。

### 3.5 用模板提交路径（核心）

**只有点击 `#bpv-tpl-use` 才发**；`#node-name` 回车仍走 viewer 原 go()（加节点），两按钮互不代劳。

```text
async 用模板():
  if (用忙) return
  名 = pick.value; if (!名) { 提示('先挑一个模板','warn'); return }
  项目 = host.getProject(); if (!项目) { 提示('先选中一个项目','warn'); return }
  用忙=true; use.disabled=true; use.textContent='正在建…'; inline('')
  try { 果 = await host.平台操作({ 动作:'用模板', 名 }) }
  catch (e) { 果 = { ok:false, message:(e&&e.message)||String(e) } }
  finally { 用忙=false; if (块还在&&当前box) { use.textContent='建好'; 按选择态恢复 disabled } }
  if (!果 || 果.ok !== true) {
     msg = (果 && 果.message) || '平台没有返回结果'
     内联错误 + host.status('用模板失败：'+msg, 'error'); return   // 卡与选择保留，可重试
  }
  v = 果.value || {}; 编号 = String(v.编号 || (Array.isArray(v.编号们) && v.编号们[0]) || '')
  数 = Array.isArray(v.编号们) ? v.编号们.length : 0
  if (box 仍是本次的 && box.isConnected && host.getProject()===项目) box.remove()   // 只关本次这张卡
  if (host.getProject() !== 项目) { host.status('模板已建好，但项目已切换', 'success'); return }
  读好了 = await host.loadTree(项目)          // 建后即读；失败时它自己写错误文案
  if (读好了 && host.getProject()===项目) host.status('已用模板「'+名+'」建好一棵新树：'+(编号?编号+'，':'')+数+' 个节点，都停着', 'success')
}
```

- **线上载荷**（BpvHost.平台操作 自动 `Object.assign({项目:streamProject}, body)`，viewer.html:1036）：`{ 项目:<当前项目>, 动作:'用模板', 名:<选中的模板名> }`。**不加 `节点们`/`连线们`/`上一票` 等多余键**。
- 成功：只关本次 box（box 引用比对+isConnected 守卫，绝不误关之后新开的卡）→ `loadTree(项目)`；loadTree 返回 true 才写成功 status，false 时保留它的 `读树失败：…` 文案（同 addNode viewer.html:811-814）。不调用任何「开始」、不开对话、不导航——整棵树从模板建好，全部「没开始」。
- 失败：`果.ok!==true` → `#bpv-tpl-msg`（tone=error）+ `host.status('用模板失败：'+message,'error')`；message 原样（如「没有这个模板「X」」「这个文件夹不是 Blueprint 项目」）。**表单不关、pick 选择保留、按钮恢复**，可直接重试。异常 throw 也走同一兜底。
- 忙/双击：`用忙` 同步置位且按钮 disabled（点击处理器开头立刻置位）→ 至多一次 POST。
- 过期守卫：请求在飞时项目切走 / 用户把表单关掉（并可能新开一个）→ 成功回调只比对**本次 box 身份 + 项目**：不再 remove 别人的卡、不 loadTree 错项目；只在同一项目仍当前时 loadTree。loadTree 返回后若项目又变了则不写成功状态。

### 3.6 存成模板：入口决定 + 表单 + 提交路径

**入口=模板块内的小按钮「存成模板…」**（`#bpv-tpl-save-toggle`，位于模板行下方、同一块里）。理由与备选：

- 选它：README:13 就是「下面一块把图上一棵树存成模板」；`#node-box` 没有卡头，右上角无处可放；顶栏按钮是 viewer 的地盘且 P3 其他模块（方向/使用说明）也在加钮，易撞；蓝图切换下拉是 P3·L 的域，不在本模块依赖里。块内按钮随「上一层空」显示，正好只在「新开母节点」时可见——与模板行的语义一致。
- 不选：右上角浮钮（要 absolute 定位+与 加节点 页脚争视觉、且加子节点时也要出现才有意义→超出 README 口径）；顶栏常驻钮（需改 viewer.html，禁止）；蓝图下拉「…」菜单（当前 upstream 做法，但属 P3·L，本模块只留 `BpvTemplate.openSave()` 调用口，不接线、不依赖）。

**交互（全部块内）**

1. `#bpv-tpl-save-toggle` click → 开合 `#bpv-tpl-save`（hidden 切；aria-expanded 同步）。**打开时**才读 `host.getTree()` 重算根候选（不在加载时缓存）：

```text
根候选(树):
  byId = {}; 树.nodes.forEach(n => byId[String(n.node_id)]=n)
  ids = Array.isArray(树.根们) ? 树.根们.map(String)
                                  : (树.nodes||[]).filter(n=>!n.上一层).map(n=>String(n.node_id))
  去重(!seen) 后逐个: n=byId[id]; 跳过 !n / n.灰 / n.队员 / n.待删!=null / n.上一层
  → out（顺序照 根们）
```

   - 0 根 → `#bpv-tpl-msg`「这张蓝图还没有节点，没有树可以存」（warn），**不展开面板**（下一次 click 重算）。
   - 1 根 → `#bpv-tpl-root-wrap.hidden=true`；内部 `编号=根.node_id`；`#bpv-tpl-name.value = String(根.名字||'').slice(0,40)`（服务端上限 40）；`#bpv-tpl-summary.value=''`。
   - >1 根 → 显示 `#bpv-tpl-root-wrap`；`#bpv-tpl-root` options：`value=n.node_id`，文本 `${n.号 || n.node_id} ${n.名字||''}`.trim()；默认选第 1 根；`#bpv-tpl-name.value=''`（上游 蓝图切换.js:33 只在 1 根时预填）；`#bpv-tpl-summary.value=''`。之后改选根不动已输入名字。
   - 确认根 `编号 = (根们.length===1 ? 根们[0].node_id : #bpv-tpl-root.value)`；`编号` 恒为**根节点的 node_id**（台树 node_id===编号，台树.js:46-49）。
   - 并行母组：传组内任一成员服务端会存整组（模板.js:147-149）；候选照 `根们` 全列不另造组选项（和 upstream 同口径），不额外解释。
2. 表单字段：模板名字 maxLength=40（placeholder「比如：游戏开发」）；什么时候用它 = `一句`，maxLength=200（placeholder「比如：从零做一个小游戏」，可空）。取消 → 折叠面板（保留已填值以便再开？不要求；实现可保留，验收不测）。
3. 提交（`#bpv-tpl-save-go` click；两个输入框的 Enter 也可触发，但要 `if (e.isComposing || e.keyCode===229) return` 的 IME 守卫，照 viewer.html:986）。流程：

```text
async 存模板():
  if (存忙) return
  编号 = 当前选中根; if (!编号) { 提示('先挑一棵树','warn'); return }
  名 = String(nameInput.value||'').trim(); if (!名) { 提示('要写模板的名字','warn'); nameInput.focus(); return }
  句 = String(summaryInput.value||'').trim()
  项目 = host.getProject(); if (!项目) { 提示('先选中一个项目','warn'); return }
  存忙=true; go.disabled=true; go.textContent='正在存…'; inline('')
  try { 果 = await host.平台操作({ 动作:'存成模板', 编号, 名, 一句:句 }) }
  catch (e) { 果 = { ok:false, message:(e&&e.message)||String(e) } }
  finally { 存忙=false; if (块/按钮还在) { go.disabled=false; go.textContent='存成模板' } }
  if (!果 || 果.ok !== true) { 内联错误+ status('存成模板失败：'+message,'error'); return }  // 面板/字段保留可改重试
  新名 = (果.value && 果.value.模板 && String(果.value.模板.名||'')) || 名
  折叠面板; 成功文案 inline('已存成模板「'+新名+'」', 'ok'); host.status(同文,'success')
  若 host.getProject()===项目 → await 刷新模板(新名)   // 重读 GET；options 里选中新模板
}
```

- **线上载荷**：`{ 项目:<当前项目>, 动作:'存成模板', 编号:<根 node_id>, 名:<trim 后的名>, 一句:<trim 后的句或 ''> }`。**不含 `覆盖`**（不自动覆盖；同名由 server `已经有一个模板叫「X」了，换个名字` 原文显示，用户改名重试）。
- 成功后：面板折叠、`#bpv-tpl-msg` 成功（data-tone=ok）、重新 GET 模板们、`#bpv-tpl-pick` **选中新存的模板**并启用「建好」。不调用 loadTree（保存不改树）。
- 失败：保留面板+输入+根选择（便于改名/改树重试），内联+status error，原样 message（含 `只能把一棵树的母节点存成模板`/`名字最长 40 个字`/`已经有一个模板叫…`等）。0 根/空名前端先拦、不发请求。
- 忙/stale：同 §3.5（`存忙` 同步；请求在飞时项目切换/卡关掉 → 不写新 DOM、不对别的项目刷新；成功但项目已换 → 至多 status）。

### 3.7 资源纪律与冲突面（写/验前照此对表）

| 项 | 定案 |
|---|---|
| 新增常驻件 | 1× MutationObserver(document.body, childList)；1× document click 捕获监听（只 queueMicrotask）；1× style#bpv-tpl-style；每只 box 内一次性控件监听（随 box GC）。 |
| 定时器/连接 | 零 setInterval / 常驻 setTimeout / EventSource / WebSocket；无 rAF 循环。 |
| 新增网络 | 每 box 根层可见 **1 次 GET** `?加节点=1`（失败可因再次可见/refresh 重试→有界）；保存成功后再 1 次同形 GET（刷新列表）；无其他 fetch。写全走 BpvHost.平台操作（它自己的 fetch 不在我们代码里）。 |
| 幂等双载 | `window.BpvTemplate` 已存在→立刻 return：observer/listener/style 都不重复；一行脚本只挂一次（viewer.html:113 defer）。 |
| 与 showNodeBox 现有行为 | 不改它的字段、go()、键盘、IME、Esc、prefill。模块只 insert 块/切 hidden/读控件值。 |
| 与 addplus | 不调用它、不依赖它；只补「click 后微任务同步」覆盖它直改 `#node-parent.value` 无 change 的那条路（§2.3）。加号按钮 click 冒泡到 document→微任务，无 preventDefault。 |
| 与拖节点/选中 | 块不在 #stage，不参与 pan/拖；按钮 click 正常冒泡。 |
| 高度裁切 | 注入的 `#node-box{max-height;overflow-y:auto}` 只影响该卡；不遮蔽其他 fixed 层。 |
| 可能撞 id | 已 grep `bpv-tpl`/`BpvTemplate` 在 v35 仓库 0 命中（除本设计档）；实现时再 grep。 |

## 4. 共享接线点（要就写最小；本轮结论：不需要）

- **必需：无**。新增仅 `assets/viewer-template.js`；`viewer.html:113` 的 `<script defer src="/blueprint-view/assets/viewer-template.js" onerror="…静默">` 是 v35 已有行，不改。index.js/client.js/package.json/现有 assets 零 diff。
- 可选、**本轮不申请也不做**：① 在 `BpvHost` 上加 `平台读`（viewer.html:1724-1725 一行）——模块的 GET 与 addplus 已自洽，无需；② P3·L 的蓝图下拉菜单加「存成模板…」→ `onClick: () => window.BpvTemplate?.openSave?.()`——若将来要做，由 switcher 负责调用，M 不依赖它。
- 合并次序：与 K/L/N 文件不相交；部署=拷 assets/viewer-template.js 进 local-plugins/assets（后续集成步做，本轮不做）。

## 5. 验收判据 M1–M6（预注册冻结） + 盲验

### 5.1 判据 M1–M6（跑前冻结；不符如实记 findings，不按结果改口径）

| # | 判据 | PASS 线 / 判法 |
|---|---|---|
| **M1** | 语法/所有权/挂载 | `node --check assets/viewer-template.js` exit 0（×2）；分支 diff 仅新增 `assets/viewer-template.js`（+本设计档）；`git diff master -- viewer.html index.js client.js assets/*既有` 为空；viewer.html:113 挂载行仍原样（defer，404 静默）。 **通道**：node/git。 |
| **M2** | 读模板们契约 | 静态：只有一处 GET `/studio/api/platform`，参数= `URLSearchParams({项目, 加节点:'1'})`、`credentials:'same-origin'`、`cache:'no-store'`；只消费 `value.模板们` 数组（缺失/非数组→读失败文案，不崩）。vm 桩：mock fetch 返回 `{ok:true,value:{模板们:[{名:'甲',一句:'一句甲',系统:true,节点们:[{}]},{名:'乙',一句:'',系统:false,节点们:[]}]}}` → pick 有「（不用模板）」+「甲（自带）」+「乙」；选甲→说明含「一句甲」「1 个节点」；选乙→「（没有一句话说明）」不崩；`[]`/HTTP 500/`ok:false`→读不到文案+`#bpv-tpl-use.disabled===true`。 |
| **M3** | 用模板提交/返回 | 静态：模块内唯一写调用 `host.平台操作({ 动作:'用模板', 名 })`（无手写 项目/节点们）；无直 POST。vm 桩：选「甲」点建好 → 平台操作恰 1 次，**body 恰 `{动作:'用模板', 名:'甲'}`**；返回 `{ok:true,value:{编号:'N7',编号们:['N7','N8'],键们:{...}}}` → 只移除本次 box → `loadTree('项目')` 恰 1 次 → 其返回 true 后 `status` 成功文案含「甲」「N7」「2 个节点」「都停着」；若 loadTree 返 false 不写成功文案；`ok:false,message:'没有这个模板「甲」'`/throw → 文案原文落 inline 与 status、面板与选择保留、不再发请求；忙时连点=1 次；项目中途切走→不 loadTree、不关新 box。 |
| **M4** | 存成模板提交/返回 | 静态：入口仅在 `#bpv-tpl-block` 内（`#bpv-tpl-save-toggle`），无顶栏/右上角入口；body 构造恰 `{动作:'存成模板', 编号, 名, 一句}`（trim；无覆盖/无手写项目）。vm 桩：1 根时 root-wrap hidden、name 预填根名（截 40）；>1 根显示 select（option value=node_id，文本=号 名字）；0 根不展开面板且无 POST；空名卡住（`要写模板的名字`，无 POST）；点提交 → 平台操作恰 1 次、body 逐字段（含 `一句:''` 允许）；`ok:true,value:{模板:{名:'新名',…}}` → inline 成功 + 面板收起 + 再发 1 次 GET 且 pick.value==='新名'；`ok:false,message:'已经有一个模板叫「新名」了，换个名字'` → 原文显示、输入保留、无重读。 |
| **M5** | 注入/显隐/幂等/回归 | 有 `#node-box` → 恰 1 个 `#bpv-tpl-block`，且在 `.bpv-foot` **紧前**（insertBefore(before=foot)）；初始 root（`#node-parent.value===''`）→显示；把 select 改成某节点值并 dispatch change → `hidden===true`；改回 '' →显示；模拟 addplus 直接 `select.value='N1'` **不**派发 change 然后派发一次 click → 微任务后 `hidden===true`；box.remove()+新建另一个 #node-box → 新 box 内仍恰 1 块（旧块随旧 box 消失）；重复执行脚本 → observer/listener/style 不增、`window.BpvTemplate.version===1`；原表单 go/Esc/IME/原有字段无改动（diff 证明）。 **通道**：vm DOM 桩 + 源码对表（UIA 盲验复核）。 |
| **M6** | 失败面 / 资源 / 现场盲验 | grep：无 setInterval/EventSource/WebSocket；setTimeout 不用于常驻；MutationObserver 恰 1 处（body childList）；document click 捕获恰 1；style id 1；无 innerHTML 赋服务器串。失败面：fetch reject/非 JSON/`resp.ok===false`/`data.ok===false`/`value.模板们` 缺 → 各自有文案、无假成功、无未捕获异常（vm 桩）。迟到的 GET/写响应在 box 已换/已关/项目已换后不写 DOM、不 loadTree 错项目。现场：见 §5.2 用当前真数据跑通读→选→建好→存→重读（只读用临时验收项目/临时模板名，验后清场）。 |

### 5.2 盲验姿势（UIA + Network；真实运行在后续验证轮，t66）

1. **准备**：选一个**可牺牲的验收项目**（别在正在用的蓝图里开 10 个节点）；记下当前节点数与状态。清场记录：本档 §5.3 的 模板们 快照（2 个自带模板）；任何新增模板验收后删掉。
2. 打开项目侧栏 viewer；UIA 找顶栏「加节点」（`#addnode`）invoke → `#node-box` 出现。**读**：UIA 树里 ComboBox「模板」的 items 含「（不用模板）」「3D 游戏开发（示例）（自带）」「个人网站开发（示例）（自带）」（按 1.3.1 当前数据）；前者 value 空、后两者 value=名。
3. **Select 切换**：选「3D 游戏开发（示例）」→ `#bpv-tpl-one` 文本含它的 一句「想做一个 3D 小游戏：先把玩法做成立，再定美术风格、做模型」与「10 个节点」；选「个人网站开发（示例）」→ 无 一句 也正常（显示「（没有一句话说明） · 共 10 个节点 · 自带」）。
4. **显隐**：把「上一层」select 选任一节点（或点任一张卡的加号）→ 模板块消失（UIA 找不到 ComboBox 模板/建好/存成模板…）；改回「根层（默认）」→回来。点顶栏「加节点」→根层可见。
5. **用模板 e2e**：根层、选「3D 游戏开发（示例）」→ invoke 按钮「建好」。Network 断言：`POST /studio/api/platform` body **恰**含 `{"项目":<当前项目路径>,"动作":"用模板","名":"3D 游戏开发（示例）"}`（无 节点们），200 `{ok:true,value:{编号,编号们,键们}}`；紧接一次 `GET /studio/api/history?...要=树...`；状态条成功文案含 编号+「10 个节点」「都停着」；`#node-box` 关闭；树多出 10 节点（N 编号续；根层并排，**所有状态=没开始**，无在做）。若项目本来空：节点数 0→10（若首节点重命名规则不对，不改判据，只记观察）。
6. **存成模板 e2e**：再开根层加节点表单 → 点「存成模板…」→ `#bpv-tpl-save` 展开；（1 根→无根 select，名字预填该根名截 40；>1 根→「哪一棵」select 有 option）。填唯一名（如 `bpv盲验-1221`）与一句 → 点「存成模板」。Network：body `{项目:<路径>, 动作:'存成模板', 编号:<根 node_id>, 名:'bpv盲验-1221', 一句:<原文>}`；200 `{ok:true,value:{模板:{…}}}`；面板收起、inline/状态成功「已存成模板「bpv盲验-1221」」；模板 pick 重新加载并 value=新名；再按「建好」→ 按新模板又开一棵树（节点数 +N，都停着）。
7. **负例**：同项目再存同名（不覆盖）→ 原文「已经有一个模板叫「bpv盲验-1221」了，换个名字」显示、面板还在；空名 → 「要写模板的名字」且 Network 无 POST；空图项目（无节点）开根层表单 → pick 仍列 2 个现成模板可用、点「存成模板…」→「这张蓝图还没有节点，没有树可以存」、无 POST；加子节点态 → 块整块隐藏。
8. **清场**：`POST /studio/api/platform` `{"动作":"删模板","名":"bpv盲验-1221"}`（**不带项目**——平台入口.js:1101-1102 特例）或删 `~/.blueprint/templates/bpv盲验-1221/`（`模板们()` 每次读盘、无缓存；删后下次 GET 即消失）；验收项目的多余节点由验收者按既有删除流程处理；快照表不变则说明清干净。
9. **盲验限制**：UIA 的 ComboBox items/aria-label 需实际读树确认（最终 aria-label 与 label 文案按 §3.3；若 writer 实现文案有出入，以「包含模板名/可操作」为 PASS，不按字面标点吹毛求疵）。外置 HTTP 探针 401（见 §5.3），Network 断言必须在 DSH 内 viewer 窗口的 UIA/DevTools 通道做。

### 5.3 盲验前情：模板们 当前**有数据**（2026-12-21 只读快照）

**结论：现在有 2 个系统自带模板可查；0 个用户模板。**（模板名按名字排）

| 名 | 一句 | 系统 | 节点数 | 根键 |
|---|---|---|---|---|
| 3D 游戏开发（示例） | 想做一个 3D 小游戏：先把玩法做成立，再定美术风格、做模型 | true | 10 | N0（plan，专家/plan） |
| 个人网站开发（示例） | （空串） | true | 10 | N0（个人网站开发，专家/plan） |

- 取证法（只读）：用本机 Node v24.20.0 直接 `import()` **已安装的同一份** `@wbohui123/blueprint-host/src/模板.js`，调用 `模板们()` 与 `模板行`（= `加节点选项` 在 `平台入口.js:284` 用的同两个函数），打印 名/一句/层/节点数/首节点/键们，得到上表。`模板们()`→ Map 有 2 项，均 `层:'自带'`；`模板行` → 均 `系统:true`，键们分别 `N0,N4,N2,N5,N6,N3,N9,N1,N7,N8` 与 `N0,N9,N1,N5,N6,N2,N3,N4,N8,N7`。→ 预期 `GET /studio/api/platform?…&加节点=1` 的 `value.模板们` 恰上表 2 项（由 平台入口:284/:288 `模板们().values().map(模板行)` 直接决定）。
- 数据面磁盘现状：`C:\Users\Ma Ziyu\.blueprint\` 下只有 `快照`/`流水`/`模板草稿`；**`templates` 目录不存在**（→ 无用户模板，`.删掉的.json` 也不存在→无被藏的自带模板）；自带模板 2 夹在 `...\@wbohui123\blueprint\模板\`（`3D 游戏开发（示例）`、`个人网站开发（示例）`，各含 TEMPLATE.yaml）。`模板草稿\新模板` 有 `系统文档/信息.db` 等，是草稿不是模板 → `模板们` 不收。
- **盲验直接断言**：在 viewer 内打开根层加节点表单 → `#bpv-tpl-pick` 的 option 必须出现上表两个名字（文本带「（自带）」）；选 3D 的说明行含其 一句；「个人网站开发（示例）」的 一句 空 → 走「（没有一句话说明）」分支（不崩）。若到时人数变动（用户存删/隐藏）→ 以现场重读为准，**别拿本快照当永久断言**；本快照只作答「当前是否有数据可查」：**有，2 条自带**。
- **诚实边界**：从本会话直接 `Invoke-WebRequest http://127.0.0.1:57077/studio/api/platform?...` → **401 Unauthorized**（宿主统一鉴权，无浏览器 cookie；docs 已记的同一事实）；所以 HTTP 响应体本身不能从 shell 读。上面的「有 2 条」= 真实安装的 host 模块只读调用 + server 源码同一路径推得的预期；最终 HTTP 200 形状留给 §5.2 的 in-viewer 盲验/Network 签证。

## 6. 不搬清单（v1 边界，如实）与落地

- **不搬**：首页左列模板组、模板星标、新建/修改/删除模板 UI、模板预览与草稿（12-02）、用模板带 `节点们/连线们` 的预览副本、`存图成模板`、`覆盖` 同名模板、删除模板 UI、模板卡上的修改/删除钮、对模板节点树的逐节点预览 UI。
- **不碰**：viewer.html、index.js、client.js、package.json、现有 assets 模块、上游包本体。
- **交付**：实现轮唯一新增 `assets/viewer-template.js`（`BpvTemplate` v1，按 §3）；随后 review→机械验证（§5.1 M1–M6 / §5.2 盲验）→队长合并→部署现场→运行验。
- **已知留口**：`BpvTemplate.openSave()` 供将来 P3·L 蓝图切换下拉调；本模块不依赖；`BpvTemplate.refresh()` 供调试/验证。

## 7. 边界声明

- 本档取证 = 纯源码对照 + 一次对已安装 host 模板模块的**只读** import（未写模板、未发平台写请求、未动 M2 现场/UI）。`C:\M_Date\ForFun\Blueprint-Sidebar` 现场未触碰；本分支只 commit 本文件。
- 行号=本机安装 @wbohui123 2.0.10 编译产物（2026-12-21 快照）；上游 GitHub main 可能更新（未拉网），不作为行号锚点。
- 两处**任务书与现行 upstream 的差**已显式记：README:13 旧口径模板行 vs 2.0.10 已搬到首页+蓝图下拉；本 M 按任务书做前者、用后者同一套 live service 契约。若 review 认为应跟现行 upstream 布局，请先把任务书改约（改首页/下拉），不要按「没照现行布局」判此档失败。
- M1–M6 预注册冻结于本档；实现/验证若发现不可满足，记 finding 并回报，不反向改判据。
