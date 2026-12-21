# P1·P 方案审核设计（viewer-planreview.js）

- 模块：P 方案审核（灰卡 确认/不要/改/＋新增）
- 分支/worktree：`p1/plan-review` · `Blueprint-Sidebar-p1-plan-review`（基线 master 408f247）
- 设计人：reviewer-ds；日期：2026-12-21
- 上游：`node_modules/@wbohui123/blueprint-canvas/client.js`（下称 canvas）、`blueprint-studio/src/平台入口.js`、`blueprint-studio/src/新名册.js`。行号均为本机编译产物。

## 0. 结论一页

灰卡本身已由 `window.MirrorRender` 画好（台树折叠 `方案们`→灰节点，v32 后状态词「方案里的，确认后才建」也出）。**缺的「审核条」不在 MirrorRender 里**——它是 canvas React 应用的 render 副作用（canvas:7857-7904，位于 `window.MirrorRender` 定义（173-1277）之后），viewer 直接用 MirrorRender、没有那层 React，所以审核条要我们自己画。

做法：新增 `assets/viewer-planreview.js`（挂 `window.BpvPlanReview`），用 v33 `BpvHost`（getTree 拿 `方案们`、平台操作 发 确认方案/撤方案/改方案）＋ 在 `#stage` 里按灰卡砖（`.nbrick[data-brick^="方案:"]`）的 `offsetLeft/offsetTop` 定位挂「审核条」。**纯新增文件，不改 viewer.html / index.js**（硬约束：assets 新文件，bpv-frame/BpvHost 复用，无新定时器/连接）。

## 1. 上游 UI 行为取证（canvas）

### 1.1 灰卡 id 形态
- 方案节点 id：`方案:<号>:<键>`（canvas:1876-1877 方案节点号 = (号,键) => "方案:"+号+":"+键）。
- 灰卡 node 字段（canvas:1777）：`{ node_id: 方案节点号(号,键), 号: 串(x.编号)||'', 灰: true, 方案: 号, 键: 串(x.键), 状态:'待定', ... }`。
- 灰卡 DOM：`.nbrick[data-brick="方案:<号>:<键>"]`（canvas:4144/:6738/:7204 都用 `data-brick` 选砖；**不是 data-node**——data-node 是加号钮 `.bpc-card-add[data-node=...]`（canvas:6302-6304））。
- 灰卡不给换类型/删除（`能换类型 = !灰 && !队员 && 没开始`，canvas:2721）；只给「方案」右键项（canvas:4227）。

### 1.2 审核条（方案条）怎么挂
- 上游把审核条画成 `.bpc-plan-bar[data-plan=<号>]`，append 进 `stage`（canvas:7869），`style.left/top` 定位在这份方案灰卡（或待改/待删卡）整片下面、左对齐最左一张（canvas:7862-7865/:7892-7902）。
- 条内容（canvas:7878-7890）：`<span class="bpc-plan-what">` 写「{谁} 提的分工方案 · 新建X个、改X个、删X个」，后面两钮 `<button data-do="no">取消</button>`、`<button data-do="yes" class="is-primary">确认</button>`（11-25 用户口径：只要取消/确认两键；新增从条上撤了）。
- 点击（canvas:7871-7875）：`定方案(号, 钮.dataset.do === 'yes')` → `平台({动作: 确认?'确认方案':'撤方案', 号})`（canvas:6795）。

### 1.3 改/加/拿掉 = 整份 改方案
- `改方案 = (号,节点们) => 平台({动作:'改方案', 号, 节点们})`（canvas:6778）——**整份换**，不是增量。
- 方案一项形状（canvas:4906）：`{ 键, 名字, 类型, 大师?, 描述, 接在? }`；`键` 是方案内临时名，`接在`＝已有节点编号或同方案另一项键，缺省接在提的那个节点后面。另带 `改`/`删` 变体（canvas:4907-4908）。
- 纯函数（可直接平移，零副作用，canvas:4914-4948）：`新键(节点们)`（新1/新2…）、`方案加一个(节点们,值,接在)`、`方案换一个(节点们,键,值)`（只换 名字/类型/大师/描述，键与接在不动）、`方案拿掉(节点们,键)`（后面接它的改接它原接处）。
- `方案说明(案,节点们)`（canvas:4954-4960）返回 `{谁, 几个, 改几个, 删几个}`；`方案几样` 拼「新建X个、改X个、删X个」（canvas:4962-4965）。

### 1.4 平台入口动作（studio）
- `改方案`：`{动作:'改方案', 号, 节点们}` → `改方案(库, 方案号Of(要), 要.节点们.slice(0,50))`（平台入口:871-873）。`节点们` 必须 Array，服务端截 50 项。
- `确认方案`：`{动作:'确认方案', 号}` → 返回 `{新节点们: 确认方案(库, 方案号Of(要))}`（平台入口:876）——`新节点们` 是照方案真建出来的节点（不开工）。
- `撤方案`：`{动作:'撤方案', 号}` → `撤方案(库, 方案号Of(要)); return {ok:true}`（平台入口:877）。
- `号` 空 → 抛 `没说哪份方案`（平台入口:338）。
- 确认方案有 DSH 就绪闸（平台入口:1120-1130）：方案含 `普通`（dsh）节点且 DSH 关闭 → 抛 `DeepSeek Harness 已关闭，请在方案中改选 Agent 或到 Agent 选择开启`。

### 1.5 树字段与透传
- `新名册.js:140`：`方案们 = 待定方案们(库).map(({状态,结果,...方}) => 方)` —— 去掉 状态/结果 两键，留 `号/提的/节点们/时间/提醒已关闭…`。
- `台树`（canvas:1805）`return { ...tree, ... }` 展开保留 方案们 → `BpvHost.getTree()` 的台树输出里 `方案们` 原样在（design 前提②已核）。
- 灰卡节点在台树 nodes（`灰:true, 方案:号, 键`），`方案们` 是顶层数组，按 `案.号 === node.方案` 对应。

## 2. 我们的实现方案

### 2.1 文件与接口
- 新文件 `assets/viewer-planreview.js`（IIFE，`window.BpvPlanReview = { render }`），defer 挂载点 viewer.html:105 已预留（404 静默）。
- 依赖宿主：`window.BpvHost = { getTree, getProject, 平台操作, loadTree, status }`（viewer.html:1716-1717，自动带项目）。
- 事件：`window.addEventListener('bpv-frame', e => e.detail)`（viewer.html:620 每帧派发）。

### 2.2 数据读取
- `const tree = BpvHost.getTree()`；`const 方案们 = tree && tree.方案们 || []`。
- 每份方案 `案`：`号`（String）、`提的`（提出节点编号）、`节点们`（数组）、`时间`。
- 对应灰卡：`tree.nodes.filter(n => n.灰 && n.方案 === String(案.号))`（节点 id = `方案:<号>:<键>`）。

### 2.3 DOM 定位与审核条挂载
- 目标舞台 = viewer 的 `#stage`（MirrorRender 的 `opts.stage`；砖用绝对 `left/top`（canvas:225-226），`#stage` 自身带 pan/zoom transform）。
- 灰卡砖选择器：`#stage .nbrick[data-brick^="方案:"]`（前缀匹配；id 形如 `方案:<号>:<键>`）。
- 定位：读每份方案灰卡砖 `offsetLeft/offsetTop/offsetWidth/offsetHeight`（offsetParent 即 #stage，未变换坐标）。条 `left = 灰卡最左 x`、`top = 灰卡最大 (top+height) + 24`（照 canvas:7893-7900 让位思路简化）。
- 条元素：`<div class="bpv-plan-bar">`，append 进 `#stage`，`style.left/top` 定位（与砖同坐标系，缩放/平移自动跟随）。内容：`<span>` 写「{提的} 提的分工方案 · 新建X个、改X个、删X个」＋三钮 `[不要]` `[确认(primary)]` `[＋新增节点]`（＋新增 v1 放条上，弥补上游撤了它）。
- 文案用 `textContent`（节点名/描述可含任意文本，禁 innerHTML，XSS 红线）。

### 2.4 动作（全部走 BpvHost.平台操作）
- 确认：`平台操作({动作:'确认方案', 号})`。成功 → `BpvHost.loadTree(项目)`；失败 message → `BpvHost.status(message,'error')`，不关条。
- 不要：`平台操作({动作:'撤方案', 号})`。成功 → loadTree。
- ＋新增节点（v1 最小）：页内小表单（名字必填、描述可选、类型固定 普通、接在＝不写）→ `新键(案.节点们)` 取键 → `方案加一个(案.节点们, {键,名字,类型:'普通',描述}, null)` → `平台操作({动作:'改方案', 号, 节点们:新节点们})` → 成功 loadTree。
- 改（v1）：点灰卡/条上「改」→ 小表单填名字/描述（类型/大师 v1 不做）→ `方案换一个(案.节点们, 键, 值)` → `平台操作({动作:'改方案', 号, 节点们})`。**键与接在不动**。

### 2.5 重渲染触发（用完即还）
- 三路触发：① 初始——模块加载后等 `BpvHost.getTree()` 非 null 即首渲染；② `bpv-frame`（SSE）——**注意 viewer.html:620 在 renderTree(:624) 之前派发**，监听里用 `requestAnimationFrame`/`queueMicrotask` 推迟到 renderTree 之后取砖位置；③ 兜底——`MutationObserver` 观察 `#stage`（childList+subtree，砖增删/`style` 变更）→ 微任务去抖重建条，覆盖 5s 轮询与动作后 loadTree 两条不经 SSE 的渲染路径。`pagehide` disconnect（与 viewer 既有主题观察器同款，viewer.html:405）。
- **无新 setInterval/setTimeout/EventSource**（MutationObserver + rAF 非定时器/连接；SSE 复用 bpv-frame）。

## 3. 状态 / 边界

- **过期方案**：`方案Of(号)` 在 `方案们` 里找不到（已确认/撤/别处改掉）→ 跳过不挂条；点击后 `果.ok===false` → 只 `status(message,'error')`，下一帧 loadTree 清掉灰卡。
- **防重复提交**：`busy[号]=true` 期间忽略再次点击，动作结束（成败）后清除；同号重入不发第二次请求。
- **确认方案 DSH 闸**：message 原样落 status（`DeepSeek Harness 已关闭…`），不重试。
- **节点们 整份**：任何 改/新增 都取**当前树里那份方案的最新 `节点们`** 再改（不缓存旧数组），避免 SSE 与点击竞态覆盖（canvas 同款整份交回）。
- **v1 明确不做**：改类型/大师（只 名字/描述）、删一项（可后续复用 `方案拿掉`）、灰卡右键「方案」菜单。

## 4. 验收判据 + 盲验姿势

造数据（照 docs/blueprint-b2lite-verify-m3b.md:5）：测试项目 `信息.db` 的 `方案` 表插一行 `号='FT-审核测试' 提的=N2 状态=待定 节点们=[{键:a,名字:审核测试,类型:普通,描述:方案里的审核测试}]`（先备份 `信息.db`）。重启 DSH 打开侧栏 → 灰卡「审核测试 · 待定」出现。

| # | 判据 | 盲验姿势（UIA/DOM） |
|---|---|---|
| 1 | 灰卡下挂审核条，文本含「N2 提的分工方案」与「新建 1 个」，有 确认/不要/＋新增 三钮 | iframe 文档树 `#stage` 下 `.bpv-plan-bar`，textContent 含「N2」「新建 1 个」；三钮 textContent = 确认/不要/＋新增节点 |
| 2 | 点确认 → 灰卡消失、真节点建成 | 确认后 `信息.db` `节点` 表出现新行（名字=审核测试）；`.bpv-plan-bar` 消失；状态栏无 error |
| 3 | 点不要 → 灰卡与条消失、不建节点 | 撤后 `方案` 表该行消失、`节点` 表无新行 |
| 4 | ＋新增节点 → 灰卡多一张 | 填名字「新一项」→ 灰卡 1→2 张；`方案` 表 `节点们` 变 2 项（键=新1） |
| 5 | 改名字 → 灰卡名字更新 | 改「审核测试」为「改过了」→ 灰卡名字文本变；`方案` 表 `节点们[0].名字` 变 |
| 6 | 失败/过期：message 落状态栏，不崩 | 手动删 `方案` 行再点确认 → 状态栏出现「没说哪份方案」或对应 message |
| 7 | 防重复：连点确认只发一次 | 断点/抓平台请求确认同号第二次点击不发 |
| 8 | 架构红线：只加新文件、无新定时器/连接 | `git diff` 只多 `assets/viewer-planreview.js`；无 setInterval/setTimeout/EventSource 新增 |

清理：验完删测试数据（`方案` 行、建出的真节点）→ 恢复 `信息.db` 备份。

## 5. 给 writer 的实现要点

1. 平移上游纯函数（canvas:4914-4948 新键/方案加一个/方案换一个/方案拿掉，4954-4960 方案说明）为本地 ES5 风格函数（IIFE 内 var/function，与 viewer 主脚本同风格）。
2. 所有 DOM 文案 `textContent`；不 innerHTML（XSS 红线）。
3. 按钮语义：不要=破坏性（次）、确认=主（primary）、＋新增=次；Esc/点遮罩关新增/改小表单。
4. 不引第三方、不跑 pnpm、不碰 viewer.html/index.js；模块缺席（404）静默，BpvHost 不存在时整模块 no-op。
5. `pagehide` disconnect MutationObserver（B5 纪律）。
