# P10·Q Esc 真停止 盲验设计（BpvEscStop 主路径） — docs/p10-q-realstop-design.md

- 日期 2026-12-22；设计人 writer-ds3（t154，attempt 1）；仓库根 `C:/M_Date/ForFun/Blueprint-Sidebar` master `d43b2a8`（v41 + Wave9）；**只写这份文档并 commit 到 master（docs only），不改代码**。
- 依据：`docs/blueprint-parity-modules-w10.md:15`（「Q Esc 真停止（之前仅 API 层：BpvEscStop 在；sel=0 时 defaultPrevented=false；真停止路径未观测）」）；`:17-22` 派工（t154）。
- 上下游：`docs/p5-escstop-design.md`（原 P4·Q 设计 351 行；Q1 主路径原文 `:244`）；`docs/p5-escstop-verify.md`（机械 67 + 97 PASS）；`docs/p5-wave4-runtime-verify.md:15-17`（**只到** API 层：sel=0 合成 Esc → defaultPrevented=false；真·选中运行节点的停止路径未观测）；`assets/viewer-escstop.js`（224 行，t77 dd28c32，之后未改）；上游 clone `C:/M_Date/ForFun/blueprint-ref`（`blueprint/packages/layout/停止快捷键.js`、`.test.js`）。
- 本轮只读取证（不改代码、不调 API、不造态）：已读 viewer-escstop.js、viewer.html 当前 master 的 BpvHost/平台操作/operate/选节点/renderTree、viewer-nav.js、canvas client.js select、平台入口 暂停/启停 暂停。**未执行任何运行时写操作**。

## 0. 一页结论

1. **路径已接通，本轮只缺真态观测**：`assets/viewer-escstop.js` 已是完整路径（非占位）：
   `window keydown capture → 守卫 → 选中候选（DOM）→ node.状态 === '在做' 且普通/专家 → 平台操作({动作:'暂停',编号}) → loadTree(项目) → status('已暂停：'+号,'success')`。
   与 viewer 自己的「暂停」按钮 `operate('stop')` 同一 payload（`viewer.html:1111`）；与 `平台入口.js:863` 的 `暂停` 分支对上。**静态审查未发现主路径 blocker。**
2. **真态的硬前置**（没有 → 不得 PASS，记 BLOCKED）：
   - `BpvHost.getTree().nodes` 里选中的 node 要**真** `状态 === '在做'`（来自该树/读回，不是手改的对象）；类型 `普通` 或 `专家`；**选中 DOM 恰 1 个候选**（`.nbrick.sel[data-brick]` 或 `band[aria-pressed=true]`），`BpvEscStop.target()` 返回 `{号,node_id}`；无可见浮层、无 `.bpv-drag-lift`、`enabled()===true`、`pending().length===0`。
   - **若现场没有「在做」节点**：可用 `node-toggle` 的「开始」把**专门挑的一个**没开始/停了节点真跑起来（会真实唤醒模型/花 token），轮询等状态变「在做」；不要拿正式任务试。**不可**用「把 getTree().nodes[i].状态='在做' 赋值」或覆盖 getTree 的假对象冒充「真态」——那只能测派发，不能证明真停止。
3. **盲验步骤**（`3`）：A 读快照 → B 造「在做」 → C 选节点+`target()` → D 装捕捉/合成 Esc/等 → E 读 JSON → F 负对照 → G 还原。核心期望 JSON：
   `{defaultPrevented:true, dispatchReturn:false, postSeen:0, pending:["<项目>|<node_id>"], calls:[{动作:"暂停",编号:"<号>"}], fetch:[{url:"/studio/api/platform", body:{项目:"<项目>",动作:"暂停",编号:"<号>"}}], statuses:[["正在暂停 <号>…","running"],["已暂停：<号>","success"]], loads:["<项目>"]}`；
   等 pending 清空后，`getTree()` 里该 node 的 `状态 !== '在做'`（实际多半 `停了`；不预设）。
4. **静态复查的 3 个高风险点（不是已证实 bug，必须按 `4` 判）**：
   - **ok:true / loadTree true ≠ 真停**：`平台入口.js:863` 对 `暂停` 一律 `return {ok:true}`、`启停.js:178-190` 没在跑就直接 return。若在「在做」是陈旧/伪造状态，Esc 仍会消费并显示「已暂停」但什么也没停。→ 判据必须同时要「真态来源」+「事后 `状态` 非在做」。
   - **状态异步/读回可能仍为『在做』**：`停` 在 `loadTree()` 返回 true 就写 success（viewer-escstop.js:140-142），不校验回读后的 `状态` 是否已变；若服务端状态稍后才翻转，可能出现「已暂停」文案先到 / 状态还没翻。→ 以事后轮询终态判定，记录时间线；不能只看 #status。
   - **选中两源可能歧义**：`select(id)` 与 `BpvNav.highlight(session)` 可同时留两个 `.sel`（原设计 `2.1`，`viewer-nav.js:64-79`）；`选中节点` 用 `BpvNav.state().session ↔ node.会话` 仲裁，仲裁不成 `target()===null` → Esc 不拦（安全，但不是 bug）。→ 按 `3-C` 先看 `target()`；多候选时记录，不直接判「Esc 没用」。
5. **次要的潜在失败点**（`5` 全表）：没 → 在做（先用 `开始` 造）、开始后「在做」只是一瞬转「等你」赶不上、点 band 后 host 会话切换未到、浮层/输入/拖拽守卫、IME、连按 pending、切项目守卫、`#status` 被 SSE 重刷冲掉、`node.号` 与 `node_id` 不同、外置节点被类型闸拒绝（v1 已知不做，不算 bug）、`BpvEscStop.enabled(false)` 前一次测试未恢复等。
6. **本次设计不做的**：不改 viewer-escstop.js / viewer.html / 任何共享文件；不真开模型、不调平台写；不替写手改代码。若盲验发现真 bug → 另开 task/走 design amendment。

## 1. 现状：Esc → 真停止 的完整链路（当前 master 行号）

### 1.1 绑定与键盘入口

| 环节 | 代码（当前 master） | 备注 |
|---|---|---|
| 挂载点 | `viewer.html:117` `<script defer src="/blueprint-view/assets/viewer-escstop.js">` | 既有 defer；404 静默 |
| 唯一 window keydown capture | `viewer-escstop.js:217` `window.addEventListener('keydown', onKey, true)` | 另有 compositionstart/end(capture) + blur = 4 常驻（`:217-220`） |
| 守卫序（全过才消费） | `viewer-escstop.js:157-181`：enabled → key==='Escape' → defaultPrevented/repeat → isComposing/组合中/keyCode229 → 四修饰键 → fullscreenElement → 让路目标 → 有浮层 → 拖拽 → 宿主/getProject/getTree → 选中→可停 | `:159-173`；通过后 `:176-177` `e.preventDefault(); e.stopImmediatePropagation()` |
| 输入/终端让路 | `:101-109` `让路目标`：isContentEditable 或 closest(input,textarea,select,iframe,contenteditable,.xterm,[data-terminal],[inert]) | target 是 window（console 合成）则让路目标 false（无 closest） |
| 浮层清单 | `:30-31`（dialog[open] / [role=dialog] / [aria-modal=true] / [role=menu] / [role=listbox] / [popover]:popover-open / .bpv-ops2-info / .bpv-switcher / .bpv-switcher-menu / .bpv-dialog） | `:111-122` 可见判据：无 hidden/inert/aria-hidden 祖先且 getClientRects().length>0 |
| 拖拽让路 | `:124-126` `document.querySelector('.bpv-drag-lift')` 则 return | viewer-drag 起拖后才加（`viewer-drag.js:254`）；它自己的 Esc capture 在 pointerdown 后注册（`:236`） — 我们必须先让路 |
| 模块缺席/宿主不在 | `:20` window.BpvEscStop 幂等；`:211-215` 初始宿主缺 `平台操作`/`loadTree` → warn + 不注册监听（但 `window.BpvEscStop` 已赋值 `:203-208`） | 盲验前先 `typeof BpvEscStop==='object'` |

### 1.2 「选中」怎么算（盲验必须供给的 DOM 前置）

- `viewer-escstop.js:50-74` `选中候选` 取并集：
  1. `document.querySelectorAll('#stage .nbrick.sel[data-brick]')` → `getAttribute('data-brick')`（= node_id；canvas:1028 设 `砖.dataset.brick = n.node_id`）；
  2. `document.querySelectorAll('#stage .band[aria-pressed="true"]')` → `.closest('.nbrick[data-brick]')` 的 data-brick（canvas select() 设 `:1246`）。
  然后按 `tree.nodes` 的 `node_id` 去重、丢弃树里没有的（`:69-72`）。
- 若候选 exactly 1 → 它；>1 → `BpvNav.state().session`（`viewer-nav.js:102`）与 `node.会话` 比；恰 1 命中才用它，否则 `null`（`viewer-escstop.js:76-98`） → 不拦。0 → null。**先选中、再筛状态**：`onKey` 先 `选中节点(tree)` 再 `可停(node)`（`:172-173`），不能先筛状态。
- 官方选中怎么发生：点 `.band[data-node]` → `select(id)`（canvas:1234-1251）→ 清所有 `.sel/.selband` → 给 `mates(id)` 的砖加 `.sel`、带加 `.selband` → `aria-pressed` 设 true（`:1246`）；然后 `opts.onSelect(id)` → viewer `选节点(id)`（`viewer.html:495` → `:1437-1469`，可能 `开对话`/`postMessage open-session`）。host `session-selected` 又会让 `BpvNav.highlight(session)` 按 `band[data-node]===session` 再加 `.sel`（`viewer-nav.js:64-79`）。所以**点带后 .sel 可能两块**（旧 host 会话 + 新选中）——见 `5`-F3。
- 验证口 `BpvEscStop.target()`（`viewer-escstop.js:187-200`）：同一套 启用→项目→树→选中→可停，只读，不消费不发请求；返回 `{号,node_id}` 或 null。**按 Esc 前必须先看它**——不能只看「屏幕上像选中」。
- `BpvEscStop.pending()`（`:207`）返回 `["<项目>|<node_id>"]`（`:175` 的 key）；`enabled()` 可开关（`:205`）。

### 1.3 「在跑」怎么算 / 停止发什么

- `可停`：`node.状态 === '在做' && (node.类型 === '普通' || node.类型 === '专家')`（`viewer-escstop.js:35-37`）。与 viewer 的 `节点操作态.running`（`viewer.html:478`）及 `全部暂停` 的过滤（`:1131`）同字面。**外置类型 codex/claude-code v1 不在内**（原设计 `3.7` 已说；不是 bug）。
- 发停止的是 `停(项目,号,key)`（`viewer-escstop.js:129-154`）：`h.status('正在暂停 '+号+'…','running')`（`:133`）→ `var 果 = await h.平台操作({ 动作:'暂停', 编号:号 })`（`:134`）→ 若 `h.getProject() !== 项目` return（`:135`）→ `!果.ok` → status(message,'error')（`:136-139`）→ `var 读好=await h.loadTree(项目)`（`:140`）→ 若切项目 return（`:141`）→ `if(读好) h.status('已暂停：'+号,'success')`（`:142`）→ catch 报 `暂停失败：…`（`:143-150`）→ finally `delete 挂起[key]`（`:151-153`）。
- `平台操作(body)`（`viewer.html:1061-1072`）: `fetch('/studio/api/platform', {method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'}, body: JSON.stringify(Object.assign({ 项目: streamProject }, body))})` → 成功 `{ok:true,value}`，失败 `{ok:false,message}`（不抛）。**项目是平台操作自动加；模块给的 body 只有 动作/编号**——盲验要在实际 fetch 里看到 项目。
- 服务端：`平台入口.js:863` `case '暂停': await 暂停(根,编号Of(要)); return { ok:true }` → `启停.js:178-190`：若 `!agent || agent.status==='idle' || undefined` 直接 `return`；否则 `记(库,'暂停',号); api.会话.停(agent)`。**ok:true 并不证明真停了**（idle 也 ok），必须靠事后 `getTree()` 的终态。
- 读回：`loadTree(projectPath)` `viewer.html:564-580`（`status('读树…')` → GET /studio/api/history?…要=树 → `renderTree`）。`renderTree` 会 `currentTree = tree`（`:530`）→ 先设 currentTree 再比对签名（`:543-549`）→ `重打高亮()`（`:558` → `:1474-1479`）→ `BpvNav.highlight(state.session)`。
- 状态栏：`status(text,tone)` `viewer.html:391-396` 写 `#status.textContent` + `#status[data-tone]`；read：`document.getElementById('status').textContent` / `getAttribute('data-tone')`。
- **命令对不对**：`动作:'暂停'` 与 viewer 自己的 `operate`（`:1105-1117`；`:1111` 用 `action==='stop' ? '暂停' : '开始'`）完全同形；`operate` 成功 `loadTree` 后写 `'已'+'暂停'+'：'+number`（`:1115`）→ 我们的是 `'已暂停：'+号`（同）。编号取 `node.号 == null ? node.node_id : node.号`（`viewer-escstop.js:174`）。**无第二套 stopNode API、无 /studio/api/stop 等新接口**。

## 2. 盲验前置：为什么必须「真态」、以及怎么造

### 2.1 真态 vs 假态（本轮的红线）

- 这轮要证的是 `keydown → 选中判定 → 在做判定 → 平台操作(暂停) → loadTree → 状态`，而不再是 `BpvEscStop.target()===null` 的 API 层。
- **真态**：`BpvHost.getTree().nodes[].状态 === '在做'` 是当前树从服务端读回来的（证据：刚 `await BpvHost.loadTree(proj)` 返回 true 后马上读、或 `BpvHost.getTree()` 是 SSE/轮询读回后的对象）。此时按 Esc 才叫真停止。
- **假态/注入**：在 console `BpvHost.getTree().nodes[i].状态='在做'`、替换 `BpvHost.getTree` 返回假 tree——**只能测「Esc 有没有派发」**，因为 `暂停` 对没在跑的节点是 no-op（`启停.js:178-190`），平台仍回 `ok:true`（`平台入口.js:863`）。**不得记为真停止 PASS**。
- 如无法造出真「在做」：本轮记 **BLOCKED（未验到）**，不要记 FAIL、不要改测「假态 PASS」。这是预注册口径。

### 2.2 找到/造出「在做」节点（Step B）

**B1 先看现成**（优先：不浪费 token，也不打断别人的活；选之前先问/看谁安全）：

```js
var T0 = BpvHost.getTree();
JSON.stringify(T0.nodes.map(function (n) {
  return [n.node_id, n.号, n.名字, n.状态, n.类型, n.会话 ? '会话✓' : '会话—', n.队员?'队员':'', n.灰?'灰':''];
}));
var 资格 = T0.nodes.filter(function (n) { return n.状态 === '在做' && (n.类型 === '普通' || n.类型 === '专家'); });
JSON.stringify(资格.map(function (n) { return { node_id: n.node_id, 号: n.号, 名字: n.名字 }; }));
```

- `资格.length >= 1` → 直接跳到 Step C（推荐用最小、最不重要的一枚；如果全是关键活儿，先与 captain/用户确认再停）。
- `在做` 的节点若只有外置类型（`类型` 不是 `普通`/`专家`），`可停` 会是 false（`viewer-escstop.js:36`），**这是 v1 已知边界，不是 bug**；不要把它当 Q 失败，换一个 普通/专家 节点或造一个。
- 若 `BpvHost.getTree()` 为空/尚未加载完：先 `await BpvHost.loadTree(BpvHost.getProject())`，等其 true 再看。

**B2 没有在做 → 造一个（明确告知：会真实唤醒模型/花 token；用一次性节点或用户同意的最小节点，别拿正式任务）**

- 选一个 `!n.灰 && !n.队员 && (n.类型==='普通'||n.类型==='专家') && (n.状态==='没开始'||n.状态==='停了')` 的节点 `cand`。最稳是**新建一个临时节点**（顶栏「加节点」→ 名字写 `Esc真停盲验-临时`，关键信息写「只回一句：好」；或按 `blueprint-b2lite-ops-api` 的 `动作:'加节点'`）。页面没有可用的 `没开始` 节点时也可以走新建。
- **优先走真 UI 按钮**（这才是用户路径，也能暴露按钮层问题）：点该砖的 `.node-toggle`（`data-action='start'`）→ viewer 的 `operate(number,'start')` → `平台操作({动作:'开始',编号})` → `loadTree`：

```js
var cand = T0.nodes.filter(function (n) { return !n.灰 && !n.队员 && (n.类型 === '普通' || n.类型 === '专家') && (n.状态 === '没开始' || n.状态 === '停了'); })[0];
var cb = document.querySelector('#stage .nbrick[data-brick="' + CSS.escape(cand.node_id) + '"] .node-toggle');
JSON.stringify({ node_id: cand.node_id, 号: cand.号, 状态: cand.状态, type: cand.类型,
  btn: !!cb, action: cb && cb.dataset.action, disabled: cb && cb.disabled, title: cb && cb.title });
// 确认 action==='start' && disabled===false 后：
cb.click();
```

- 若 `node-toggle` 不存在/被禁用/action 不是 start（例如刚被处理过）：可用直接 `平台操作` 兜底（仍走真服务端开始，仍算真态；记录这是 console 开始、不是按钮）：
```js
await BpvHost.平台操作({ 动作: '开始', 编号: cand.号 });
await BpvHost.loadTree(BpvHost.getProject());
```
- **等「在做」**（开始是异步的；不要刚 click 就断言）。轮询 `BpvHost.getTree()`（当前树由 SSE/轮询刷新）；若等不到，可 `await BpvHost.loadTree(BpvHost.getProject())` 一次再读：
```js
await (async function () {
  for (var i = 0; i < 100; i++) {
    var n = BpvHost.getTree().nodes.find(function (x) { return x.node_id === cand.node_id; });
    if (n && n.状态 === '在做') return 'RUNNING after ~' + (i * 300) + 'ms';
    await new Promise(function (r) { setTimeout(r, 300); });
  }
  var n2 = BpvHost.getTree().nodes.find(function (x) { return x.node_id === cand.node_id; });
  return 'TIMEOUT: ' + (n2 && n2.状态);
})()
```
- 该式返回 `RUNNING…` → 记住 `id=cand.node_id`，继续 Step C。若 `TIMEOUT` → **BLOCKED（造态失败）**，不要继续；若该节点后来真的在跑，按砖上的「暂停」收尾。
- 开始成功但马上转 `等你`（模型回完了）→ 那已是别的态（target null），换一个或重新开始再抓「在做」的瞬间；真停止只认「按下 Esc 当刻 `状态==='在做'`」。

### 2.3 选中：官方点击（主）+ 单 `.sel` 隔离（备）（Step C）

**C1 官方路**：点选中节点的 band（不是按钮）：

```js
var id = cand.node_id;                             // 或现成「在做」节点的 node_id
var brick = document.querySelector('#stage .nbrick[data-brick="' + CSS.escape(id) + '"]');
var band = brick && brick.querySelector('.band[data-node]');
JSON.stringify({ brick: !!brick, band: !!band, dataNode: band && band.getAttribute('data-node') });
band.click();                                      // select(id) + onSelect(id) —— 真 UI 选中
```

- 等 0.3–1s（`选节点` 的 `postMessage/open-session` 是异步的；如果 `node.会话` 为空，它还会先 `开对话`）。然后 JSON：
```js
JSON.stringify({
  sels: [].slice.call(document.querySelectorAll('#stage .nbrick.sel[data-brick]')).map(function (b) { return b.dataset.brick; }),
  pressed: [].slice.call(document.querySelectorAll('#stage .band[aria-pressed="true"]')).map(function (b) { return b.closest('.nbrick') && b.closest('.nbrick').dataset.brick; }),
  nav: window.BpvNav && BpvNav.state ? BpvNav.state() : null,
  target: BpvEscStop.target()
});
```

- **准入要求**：`target` 必须等于 `{号:'<node.号>', node_id:'<id>'}`（`viewer-escstop.js:198` 返回形状）。`sels` 里含 `id` 是目标；`pressed` 可能为空（看 select 的 id 是会话还是 `节点:id`）。`target` non-null 是继续的**唯一闸门**。
- 若 `sels.length>1` 且 `target()===null`：先看 `nav.session` 与两个候选的 `node.会话`；可能是 host `session-selected` 迟到 / 旧 host 高亮还在（`1.2`）。处理：等 1–2s 后再读一次（host 会话到了常自洽）；仍多则下列**隔离法**——**记录官方路观察到了候选歧义**（这是设计内 safe-null，不是 bug）。
- **C2 隔离选中（已知当前官方路径 target 不成立时用；只改 DOM 类，不改 server）**：把其它 `.sel` / `aria-pressed` 清掉，只给目标砖 `.sel`（`viewer-escstop.js:54` 读的就是这个官方词汇）：
```js
document.querySelectorAll('#stage .nbrick.sel').forEach(function (b) { b.classList.remove('sel'); });
document.querySelectorAll('#stage .band[aria-pressed="true"]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
var brick2 = document.querySelector('#stage .nbrick[data-brick="' + CSS.escape(id) + '"]');
brick2.classList.add('sel');
BpvEscStop.target();   // 必须 {号:..., node_id:id}；仍 null → 查 state/类型（见 `5`）
```
- C2 只清没必要的多源类，不要碰别的 attribute/内容；它不会让 server 变样。下一轮 loadTree/render 会重画这些类；若 brick 被重画了要重新拿。
- **按 Esc 之前**再查一次：`document.querySelectorAll('#stage .nbrick.sel[data-brick]').length===1`、`BpvEscStop.target()` non-null、`BpvEscStop.pending().length===0`。

### 2.4 盲验前快照（Step A）

```js
JSON.stringify({
  v: window.BpvEscStop && BpvEscStop.version,
  enabled: window.BpvEscStop && BpvEscStop.enabled(),
  pending: window.BpvEscStop && BpvEscStop.pending(),
  target: window.BpvEscStop && BpvEscStop.target(),
  project: BpvHost.getProject(),
  overlays: [].slice.call(document.querySelectorAll('dialog[open],[role="dialog"],[aria-modal="true"],[role="menu"],[role="listbox"],[popover]:popover-open,.bpv-ops2-info,.bpv-switcher,.bpv-switcher-menu,.bpv-dialog'))
    .filter(function (e) { return !e.closest('[hidden],[inert],[aria-hidden="true"]') && e.getClientRects().length > 0; }).length,
  dragLift: !!document.querySelector('.bpv-drag-lift'), fullscreen: !!document.fullscreenElement
});
```

- 通过：`v===1`、`enabled===true`、`pending.length===0`、`overlays===0`、`dragLift===false`、`fullscreen===false`、`target` 是目标。
- 合成 `window.dispatchEvent(...)` 的 `target` 是 window，`让路目标`（只判 Element closest）会是 false，即使 activeElement 是 input 也不走那个守卫；所以 **`overlays/dragLift/pending/enabled` 仍按上表要清**，但 `activeElement` 对合成路不拦。若改用真键盘（CUA），还要保证焦点在 iframe 内且不在输入框（或别用 `#proj` select 焦点）。
- 如果 `window.BpvEscStop` 不存在 / `v!==1`：404/加载失败；记 BLOCKED，查 `viewer.html:117` 与资源；不要误判成「Esc 不工作」。

## 3. 盲验主流程（Step D–G：装捕捉 → 合成 Esc → 读结果 → 负对照 → 还原）

> 前面 Step A/B/C 完成（`BpvEscStop.target()` non-null，node.状态 真 `在做`）后再做本节。**全程在 viewer iframe 自己的 DevTools console 上下文**。本轮完全用 `window.dispatchEvent(new KeyboardEvent(...))` 的合成 Esc——`onKey` 不检查 `isTrusted`（`viewer-escstop.js:157-181` 没有）；它和真键走同一个 `window` capture listener。若想加一档真键，另见 `3.6`。

### 3.1 Step D：装「只看不改」的捕捉（一次性；记 平台操作/loadTree/status/fetch）

```js
window.__escRec = { calls: [], loads: [], statuses: [], fetch: [], postSeen: 0 };
window.__escRec.restore = (function () {
  var h = BpvHost, f = window.fetch;
  var o = { p: h.平台操作, l: h.loadTree, s: h.status, f: f };
  h.平台操作 = function (b) { window.__escRec.calls.push(JSON.parse(JSON.stringify(b))); return o.p.call(h, b); };
  h.loadTree = function (p) { window.__escRec.loads.push(String(p)); return o.l.call(h, p); };
  h.status = function (t, tone) { window.__escRec.statuses.push([String(t), tone || null]); return o.s(t, tone); };
  window.fetch = function (u, init) {
    try {
      if (String(u).indexOf('/studio/api/platform') >= 0)
        window.__escRec.fetch.push({ url: String(u), body: init && init.body ? JSON.parse(init.body) : null });
    } catch (e) {}
    return o.f.apply(this, arguments);
  };
  /* 验证 stopImmediatePropagation：在模块之后注册的 window error 后置检查（bubble） */
  window.addEventListener('keydown', function () { window.__escRec.postSeen++; }, false);
  return function () { h.平台操作 = o.p; h.loadTree = o.l; h.status = o.s; window.fetch = o.f; };
})();
__escRec.calls.length = 0; __escRec.loads.length = 0; __escRec.statuses.length = 0; __escRec.fetch.length = 0; __escRec.postSeen = 0;
'armed'
```

- **只 wrap 一次**（`__escRec.restore` 可还原本函数）。如果 console 已执行过本块，先 `__escRec.restore()` 或 reload 再重装。
- 记 `BpvHost.平台操作`/`loadTree`/`status` 的**调用**（模块用的是 `h.平台操作` 等 host 方法，所以被捕捉）；`viewer.html` 自己闭包里的 `平台操作`/`loadTree` 内部 `status('读树…')` 不在 `__escRec.statuses` 里（正常）；读 DOM `#status` 补。
- `__escRec.fetch` 里是实际 POST body：`平台操作` 已 `Object.assign({项目: streamProject}, body)`（`viewer.html:1064-1066`）→ 应含 `项目`。
- 若你的 `__escRec.restore` 不是 function 说明上一轮残留：**reload 页面再重来**（或手动复原已知三个 props）。

### 3.2 Step E：合成一次 Esc（同步读数）

**先**（立即在 dispatch 前）再读一次 `BpvEscStop.target()` 确认还 non-null；然后：

```js
var ev = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
var ret = window.dispatchEvent(ev);
JSON.stringify({ ret: ret, defaultPrevented: ev.defaultPrevented, postSeen: __escRec.postSeen,
  pending: BpvEscStop.pending(), calls: __escRec.calls, statuses: __escRec.statuses });
```

**立即期望**（同步就能读到；`停()` 在第一个 `await` 之前已经发了 `status('正在暂停…')` + `平台操作` 调用）：
- `ret===false` 且 `ev.defaultPrevented===true`（事件被本模块消费）
- `__escRec.postSeen===0`（后注册的 keydown 监听被 `stopImmediatePropagation` 挡掉）
- `BpvEscStop.pending().length===1`，元素 `String(项目)+'|'+String(node.node_id)`
- `__escRec.calls.length===1` 且 deep equal `[{动作:'暂停', 编号:'<号>'}]`——**不能**有 `开始`、不能 2 条
- `__escRec.statuses[0]` === `['正在暂停 <号>…','running']`

> 若不是这样：**先不要动第二次**。把上面的 JSON 全存下来，对照 `5`。常见为前置没满足（不是 bug）或一次旧 pending 未清。

### 3.3 Step E2：等异步完成 + 读终态

```js
await (async function () {
  for (var i = 0; i < 160; i++) {
    if (BpvEscStop.pending().length === 0) return 'pending cleared after ~' + (i * 250) + 'ms';
    await new Promise(function (r) { setTimeout(r, 250); });
  }
  return 'PENDING TIMEOUT ' + JSON.stringify(BpvEscStop.pending());
})()
```

等它返回 `pending cleared…` 后**立刻**读这一包（status 可能被下一帧 SSE 冲掉，要现在读；`statuses` 已有 wrapper 记录）：

```js
var stEl = document.getElementById('status');
JSON.stringify({
  state: (BpvHost.getTree().nodes.find(function (x) { return x.node_id === id; }) || {}).状态,
  status: stEl ? stEl.textContent : null, tone: stEl ? stEl.getAttribute('data-tone') : null,
  pending: BpvEscStop.pending(), target: BpvEscStop.target(),
  calls: __escRec.calls, loads: __escRec.loads, statuses: __escRec.statuses,
  fetch: __escRec.fetch
});
```

**PASS 线**（全要满足；并写在文档记录里）：
- `__escRec.calls.length===1` 且 deep equals `[{动作:'暂停',编号:'<号>'}]`（与 dispatch 后那条同，不是第二条）。
- `__escRec.fetch.some(f=> f.body && f.body.项目===BpvHost.getProject() && f.body.动作==='暂停' && f.body.编号==='<号>')`
- `__escRec.loads` 至少含（通常恰 1 条） `String(BpvHost.getProject())`。
- `state !== '在做'`（多半 `停了`，以实际为准；若还 `在做` → Q-R4 未过，见 `5` F5）。
- `__escRec.statuses` 含 `['已暂停：<号>','success']`；`#status` 在这一刻（若还没被 SSE 冲）的 `textContent` 是 `'已暂停：<号>'` 且 `data-tone` 是 `'success'`。
- `pending.length===0`；此刻 `BpvEscStop.target()` 通常 null（因为已不在『在做』；别拿它当选中失败）。
- 如果没有 `已暂停…success`：记 `__escRec.statuses` 实际序列；`loadTree` 返回 false / `getProject()` 变化 / ok:false 等查 `5`。

### 3.4 Step F：负对照（空闲/没在做不当停止）

用刚才那个已完成停止的节点（`状态` 已非 `在做`）即可；`BpvEscStop.target()` 应为 null。若你的选中在 loadTree 重画后已经变掉，不必再点；仍:

```js
var beforeCalls = __escRec.calls.length, beforeSeen = __escRec.postSeen;
var ev2 = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
var ret2 = window.dispatchEvent(ev2);
JSON.stringify({ ret: ret2, defaultPrevented: ev2.defaultPrevented, target: BpvEscStop.target(),
  newCalls: __escRec.calls.length - beforeCalls, postSeenDelta: __escRec.postSeen - beforeSeen });
```

**期望**：`ret2===true`、`ev2.defaultPrevented===false`、`target===null`、`newCalls===0`、`postSeenDelta===1`（说明这次没有 stopImmediatePropagation，其它监听照常）。
- 若 target 不是 null（选中的节点还 `在做` 的另一个）→ 那是在测另一个「真停止」，不是负对照；先 `BpvEscStop.target()` 确认 null 再做。
- 可选：`BpvEscStop.enabled(false)` → target() 返回 null 即使有选中（`:189`+`:205`）；Esc 不消费；`enabled(true)` 恢复后再 review——非必需，原 Q6 已机械覆盖。

### 3.5 Step G：还原（必须，否则下轮污染）

```js
try { if (window.__escRec && typeof __escRec.restore === 'function') __escRec.restore(); } catch (e) {}
document.querySelectorAll('#stage .nbrick.sel').forEach(function (b) { b.classList.remove('sel'); });
document.querySelectorAll('#stage .band[aria-pressed="true"]').forEach(function (b) { b.setAttribute('aria-pressed','false'); });
delete window.__escRec; delete window.__escPre;
location.reload();
```
- 上面最后一个 `location.reload()` 最干净（清掉 console 的 wrappers 与 sentinel 监听）。不 reload 时要确认 `BpvHost.平台操作/loadTree/status` 和 `window.fetch` 已还原、没有多余 keydown 监听。
- 若你为了造态**新建**了临时节点，按正常 UI 删除（或记录下来留给 owner 清）；若是在已有节点上 `开始` 的，经 Esc 停止后它保持 `停了`（原先如果是 `停了`，状态已回原态）；不要反复启动花 token。
- 不留在页面的：dialog、输入焦点（非必须）、`BpvEscStop.enabled(false)`、手工 `.sel`。

### 3.6 （可选）真键盘一格的补充

- 若窗口在前台且 CUA `pressKey('Escape')` 可用：在 Step E 前确保 iframe 内部有焦点（点一下 viewer 的空白区域/band；`document.activeElement` 非 input），按**真 Esc**，同样读 `ev.defaultPrevented`（需用 `window.addEventListener('keydown', ... )` 的 observer 记录，真键 event 不返回给 console）。
- 真键盘时 `e.target` 不是 window：若 activeElement 在 input/textarea/select/contenteditable 会被 `让路目标` 放行，若在按钮/空白则通过。**合成路不测这一条**（target=window）。主 PASS 用合成路即可（模块不检查 `isTrusted`）；真键盘是加强。
- 不要在焦点位于 `#proj` select 或表单时用真 Esc 来测主路径——那是负对照（守卫 Q4）。

## 4. 预注册盲验判据 R1–R6（读完后按表填 PASS/FAIL/BLOCKED，不改口径）

| # | 判据 | PASS 线（逐条可机械读） |
|---|---|---|
| **R1 真态准入** | 选中节点的 `状态` 是真实 `在做`（由 BpvHost.getTree / 刚读回的树，不是手改）；`BpvEscStop.target()` 返回该节点；候选 DOM 恰 1 | `getTree().nodes.find(id).状态==='在做'` 且 `typeof n.类型==='string'` + `普通/专家`；`JSON.stringify(BpvEscStop.target())===JSON.stringify({号:'<号>',node_id:'<id>'})`；`document.querySelectorAll('#stage .nbrick.sel[data-brick]').length===1`（C2 隔离时同样）；`enabled()===true`；`pending().length===0`；overlays=0；`.bpv-drag-lift===null`；fullscreen=false。**达不到 → BLOCKED，不算 FAIL，也不得用假态凑。** |
| **R2 Esc 被消费** | 合成 `keydown`（`Escape`）后同步读：消费、无泄漏到后注册监听、pending | `ev.defaultPrevented===true`；`window.dispatchEvent(ev)===false`；`__escRec.postSeen===0`；`BpvEscStop.pending()` 长度 1，元素 = `String(项目) + "\u007c" + String(node_id)`（key 见 `viewer-escstop.js:175`） |
| **R3 暂停请求恰好一份、body 对** | `BpvHost.平台操作` 收到恰好 1 条 `{动作:'暂停',编号:<号>}`；实际 network body 带 `项目`；没有第二条/其它动作 | `__escRec.calls.length===1` 且 deepEqual `[{动作:'暂停',编号:'<号>'}]`；`__escRec.fetch.filter(u='/studio/api/platform').length===1`，其 `body.项目===BpvHost.getProject()`、`body.动作==='暂停'`、`body.编号===String(node.号)`（无额外字段如 `循环`）；`__escRec.statuses[0]===['正在暂停 <号>…','running']`；**还没有** success 时可稍候。 |
| **R4 读回终态 & 文案** | 平台操作 ok → loadTree(同项目) → `pending` 清 → `getTree()` 该节点 `状态 ! == '在做'` → status success | `__escRec.loads` 含 `String(项目)`（通常 `length===1`）；`BpvEscStop.pending().length===0`；`getTree().nodes.find(id).状态 !== '在做'`（多半 `停了`；**不强求哪个词**）；`__escRec.statuses` 含 `['已暂停：<号>','success']`；此刻 `#status.textContent==='已暂停：<号>'` 且 `data-tone==='success'`（被 SSE 后刷则记 `statuses` 那次为证）；无 `暂停失败`。 |
| **R5 负对照（空闲不拦）** | 同一个 target 在 `状态` 已非 `在做` 后：`target()===null`，Esc 原样放行、不出请求 | `BpvEscStop.target()===null`；`ev2.defaultPrevented===false`；`window.dispatchEvent(ev2)===true`；`__escRec.postSeen` 增量 1；`__escRec.calls` 增量 0；`__escRec.loads` 增量 0。 |
| **R6 收尾 / 不污染** | console wrappers 与测试类还原；无开启弹窗；只影响测试节点；记录可复查 | `__escRec.restore()` 成功或 reload；`.sel`/`aria-pressed` 清（或 reload）；`BpvEscStop.enabled()===true`；`pending().length===0`；没有把别的节点启动/停止；测试后记录 `git status --short` 无新改动。 |

**记分**：R1 不达 → `BLOCKED（真态没造出来）`；R1 达标但 R2/R3/R4 任一失败 → `FAIL（真停止未过）`，贴原样 JSON；R5 失败 → 守卫/负对照问题（若你真只选了非在做，应为不拦）；R6 失败则本轮记录不可信，先还原再重来。**只有 R1–R4 全 PASS 且 R5 负对照 PASS 才能报「Esc 真停止 PASS」**。

### 4.1 记录模板（贴进回报）

```json
{ "when": "…", "project": "…", "node_id": "…", "号": "…", "type": "普通|专家",
  "before": { "状态": "在做", "target": {"号":"…","node_id":"…"}, "sels": ["…"], "nav": {"session":"…"}, "enabled": true, "pending": [] },
  "sync": { "defaultPrevented": true, "ret": false, "postSeen": 0, "pending": ["…|…"], "calls": [{"动作":"暂停","编号":"…"}] },
  "after": { "pending": [], "state": "停了|…", "statusText": "已暂停：…", "tone": "success",
             "loads": ["…"], "statuses": [["正在暂停 …","running"],["已暂停：…","success"]],
             "fetch": [{"url":"/studio/api/platform","body":{"项目":"…","动作":"暂停","编号":"…"}}] },
  "negative": { "target": null, "defaultPrevented": false, "ret": true, "postSeenDelta": 1, "callsDelta": 0 } }
```

（这是记录模板，不是造数据；字段值必须是 console 实际返回值。）

## 5. 可能失败点（按现场症状分流）

| # | 症状 / 失败 | 可能是 | 怎么做 |
|---|---|---|---|
| F1 | `BpvEscStop.target()` null；`getTree()` 无 `在做` | 还没造出真态（当前树无在做）；或只有外置类型 在做（v1 不接） | 回 `2.2` 造；外置类型换普通/专家；**不许用假态 PASS** |
| F2 | 有 `在做`，`可停` 却 false | `node.类型` 不是 `普通`/`专家`（外置/其它）；或读到的不是 `台树` 的 node | 记录 n.类型；v1 对此外置 bug 已声明；换一个 |
| F3 | 点 band 后 `sels.length>1` → `target()===null` | 两源选中：`MirrorRender select` 的 `.sel` + `BpvNav.highlight(session)` 的旧 `.sel`；`BpvNav.state().session` 还没切到新会话 / 节点.会话 匹配不上 | 等 1–2s 再读（host `session-selected` 到后常自洽）；仍歧义按 `2.3` C2 隔离（只 .sel）；记录「官方点击路候选歧义」而不是判 Esc bug |
| F4 | 点 band 后 `target()` 仍 null；`sels` 空 | `band[data-node]` 点的是摘要带（data-node 空？）/band 不属 `会选中`的砖（读 `data-brick` 对不对）/panel 被 rerender；或节点状态已变非在做 | 先确认 brick[data-brick]、band[data-node] 与 id；`.sel` 是否加上；回 C2。若节点已 `等你` → 造态时点已过 |
| F5 | target 在按 Esc 前变 null | `在做` 只一瞬，模型已完成→`等你`（或等节点） | 重新开始/再抓；在拿到 target 后立刻 dispatch（单条 console 脚本，不要人手拖延） |
| F6 | `ev.defaultPrevented===false`、`postSeen===1` | 守卫挡住：可见浮层（dialog[open]/.bpv-dialog/.bpv-ops2-info/…）、`.bpv-drag-lift`、`enabled(false)`、`pending` 非空、`fullscreenElement`、真键 target 在 input/select/textarea/contenteditable、修饰键/IME/repeat/defaultPrevented；或 target 为 null（同 F1–F5） | 跑 `2.4` 快照（overlays/dragLift/pending/enabled）；合成 window 事件一般绕过「让路目标」；别在多选、浮层未关时测 |
| F7 | `defaultPrevented===true`，但 `__escRec.calls` 空/无 `正在暂停…` | wrapper 没装成功（不是同一个 BpvHost 对象/旧 console context/先 restore 了）；或状态变了 | 重装 `3.1`；确认用 `BpvHost` 当前对象；重读 `BpvEscStop.target()` |
| F8 | `calls` 有 `{动作:'暂停',编号:…}`，但 `__escRec.fetch` 里没 `项目`/没有这条 | fetch wrapper 只装到 `window.fetch`，但 `平台操作` 可能用了闭包里的旧 fetch？（我们装的时候它调用时查 `fetch` → 应看得到）；或 URL 不是 /studio/api/platform | 直接检查 `__escRec.fetch` 的 url/body；`平台操作` 的 body 源码已加 `项目`（`viewer.html:1064-1066`）；若缺项目是 bug finding |
| F9 | 请求 `ok:false` / status `暂停失败…error` | 服务端拒绝（宿主没起来等）/网络/项目变了 | 贴 message；查 `__escRec.statuses` 最后一条、`平台操作` 的返回；不是「已暂停」 |
| F10 | 请求 ok、`loadTree` 返回 false / 没 `已暂停…success` | 读树失败/资源 404/项目切换；`loadTree` 自己已 `status('读树失败…')`（`viewer.html:564-579`） | 贴 `__escRec.loads`、网络；不要假报成功 |
| F11 | status success 已出，但 `getTree()` 状态仍是 `在做` | 服务端状态翻转慢 / 刚读到的响应是旧帧（`loadTree` 回来 `renderTree` 用 `currentTree=tree`） / 服务端无运行但假态等 | 轮询 20–40s 看终态；若一直 在做 → 记「success 文案 ≠ 真停」finding；这正是 `0.4` 高危点，不可只看 status |
| F12 | `__escRec.statuses` 没看到 `已暂停…success`，但 `#status`/树已变 | status success 被后续 SSE `renderTree` 冲掉（`renderTree` 用 `status('')`）；或 `loadTree` 返回 false | 看 `__escRec.statuses` 是否因 `loadTree` 内部 `status`（不经过 BpvHost.status，不被 wrapper 记录）；若的确没写 success → 按 `viewer-escstop.js:142` 判（读好 false）；记录 DOM 当时快照和 `loadTree` 返回。不能只看稍后的 #status |
| F13 | pending 一直不清 / 2 次 Esc 后 calls 2 条 | 第一次没 `finally`（抛错但被 catch?）；没等 `pending` 0 就按了第二次；或 wrapper 方式重复计数 | 等它 clear；看 `__escRec.calls` 是否含旧条目；正常按 `viewer-escstop.js:151-153` finally 必清。2 次非 repeat Esc 应仍只 1 条 call（`:176-180`） |
| F14 | 一次 Esc 后目标状态变别处，或 `loadTree` 读回旧项目 | 异步中切了项目 — 模块 `:135`/`:141` 会 return 不写/不读旧树（设计预期）；测试不要切 | 切回项目重来；记录 getProject 时间线 |
| F15 | 用真 Esc 键无反应，但 console 合成有效 | 焦点不在 iframe / activeElement 是 input 等 / 真键去了父文档 | 点 iframe 内空白/band；或只用合成（同一 listener） |
| F16 | `__escRec.postSeen` 不为 0 而 `defaultPrevented` true | 追加的 sentinel 监听挂的时间早于模块捕获？/它挂成了 capture？ | 先看 `ev.defaultPrevented` 和 calls；stopImmediatePropagation 的证明只是辅助。重装 sentinel 在模块后、非 capture；默认 addEventListener 第三参 false |
| F17 | `__escRec.statuses` 第二条是 `暂停失败…error` | 平台操作 `ok:false`（F9）或抛异常（catch `:143-150`） | 看 bug 文案；不要反复盲按；贴原样 |
| F18 | 节点 `号` 是 null / 平台报没有编号 | node.号 正常总是有；代码 fallback `node_id`（`viewer-escstop.js:174`），但服务端 `编号Of` 可能认 node_id | 记录 `node.号` 与 `node.node_id`；若只有 null 则按 finding（潜在边界） |

**关于「界面显示已暂停但状态仍 在做」和「ok:true 总是返回」**：它们不是必然 bug（`暂停` 对 idle 是 no-op + ok:true 是既有语义），但合起来会给盲验一个**假 PASS**。所以 `4` 要求 R1 真态 + R4 终态都要过，不能只截图 status。

## 6. 静态审查（未运行；可先排查的 bug 候选）

### 6.1 已验证对齐（无 blocker）

- **停止命令**：`viewer-escstop.js:134` 的 `{动作:'暂停',编号:号}` 与 viewer `operate(number,'stop')` 的 `平台操作` 一模一样（`viewer.html:1111`）；`平台操作` 为 body 自动加 `项目`（`:1064-1066`）；`平台入口.js:863` 确认 `暂停` 是本代码；`编号` 取 `node.号`（fallback node_id，`viewer-escstop.js:174`），与 viewer `全部暂停` 的 `n.号` 同（`:1134`）。**没有发现错命令、错字段。**
- **状态判定**：`可停` 的 `状态 === '在做'` 与 viewer 的 `节点操作态.running`（`viewer.html:478`）、`全部暂停` 过滤（`:1131`）同字面；`普通/专家` 与 `选节点` 的 `外部` 判（`:1445`）边界一致。外置节点在 v1 本来就不停（设计 `3.7`）→不计 bug。
- **前置选择**：`.nbrick.sel[data-brick]` 的 `data-brick = node_id` 仍由 canvas:1028 设置；`select(id)` 仍写 `.sel` / `aria-pressed`（`canvas:1234-1251`）；`onSelect` 仍接 viewer 选节点（`viewer.html:495`）。v41 加的各皮肤（cardskin/daglook/glass）不碰这些态/属性（前一里程碑已核）。
- **资源**：t77 版本自 dd28c32 未改；4 个 window 监听（keydown capture/compositionstart/end/blur）、零 timer/observer/fetch/innerHTML；`BpvEscStop` 幂等；`enabled/target/pending` 可读。前验 67 + 97 断言 PASS（`p5-escstop-verify.md`）。
- **新模块**（Wave5–9）没有新增 window keydown capture：grep 当前 assets，除 `viewer-drag.js:236`（拖拽期间、后注册）与 escstop 外，其余 keydown 都是 dialog/input 自身（`viewer-guide.js:238`、`viewer-switcher.js` input etc）；`viewer-inbox.js:113` 只是 stopPropagation。→ 无新抢 Esc 者。浮层仍优先（dialog[open] 等包含新 dialogs）。
- **结论**：**当前没有足以要求改 viewer-escstop.js 的静态 bug**。本任务的产出是 blind verification plan。

### 6.2 必须由盲验定案的疑点（不是已证实 bug）

1. **假成功** (`0.4`)：`平台入口` 的 `暂停` 永远 ok；`停` success 只看 `loadTree` 返回 true；若树没变（陈旧/空转），文案「已暂停」先到。判据 `R4` 已堵。若读到 `success` 而 `state==='在做'` → 记 finding。
2. **状态读回时序**：`api.会话.停(agent)` 是同步调用？下游状态反射多久？`loadTree` 立即读可能仍旧；`R4` 的轮询/时间线是裁判。成功文案不是最终证据。
3. **两源选中歧义**（F3）：原设计已列「安全 null」；盲验需看到 official click 后 target 是否 non-null。若始终 null 而 `BpvNav.state().session` 与选中的 `node.会话` 不相同 → 可能是「选新节点后 host session 迟」的 UX 缺口（不是 Esc 错）。

### 6.3 不在此轮的已知边界（不要误记 bug）

- 外置 run（codex/claude-code）不停止（v1 `3.7`；上游 external-run 有独立 running/kill 路，本轮不做）。
- 不共享 viewer 的 busyOps：按键时 busyOps 也许有同一节点在「暂停中」，Esc 可能再发一次 `暂停`（幂等，前设计说）。
- 没有 compose/跨文档 Esc；焦点不在 iframe 就不会收到（应这样）。
- 拖拽 <3px 的微小窗口（未加 `.bpv-drag-lift` 前）仍可能被 Esc 当停止（原设计 `6.4` 已接受）。
- 切换项目时异步不读旧树、不写 status（`:135`/`:141`；原 Q5 机械已过）。
- 旧 `p5-wave4-runtime-verify` 的「sel=0 defaultPrevented=false」只说明无目标不拦，不说明停止成功；本轮只需补真态。

## 7. 行号索引（当前 master d43b2a8）

| 事实 | 位置 |
|---|---|
| Wave10 的「Q 真停止未观测」原文 | docs/blueprint-parity-modules-w10.md:15（派工 :17-22） |
| Wave4 Q 设计 / 原 Q1–Q6 | docs/p5-escstop-design.md:244（主路径原文）；:240-251（预注册全表） |
| 前次仅 API 层的结果 | docs/p5-wave4-runtime-verify.md:15-17；docs/p5-escstop-verify.md:3-15（67+97 PASS） |
| Esc 模块（224 行，t77 dd28c32） | assets/viewer-escstop.js；挂载 viewer.html:117 |
| keydown capture / 4 监听 / 幂等 / 宿主缺 | viewer-escstop.js:217 / :217-220 / :20 / :211-215 / :203-208 |
| onKey 守卫（159-173）/ 消费（176-177）/ pending（175-179） | viewer-escstop.js:157-181 |
| 选中候选（.sel ∪ aria-pressed） | viewer-escstop.js:50-74（:54 .nbrick.sel[data-brick]；:61-66 band[aria-pressed]）；:76-98 仲裁 |
| 可停判定 | viewer-escstop.js:35-37（状态==='在做' && 类型 普通/专家） |
| target 只读 / pending / enabled | viewer-escstop.js:187-200 / :207 / :205 |
| 停() 全流程（status→平台操作→loadTree→status） | viewer-escstop.js:129-154（payload :134；project guard :135/:141；success :142；finally :151-153） |
| 选中状态在 canvas 的写入 | canvas client.js:1028（data-brick）；:1234-1251（select；:1244-1250 写 .sel/.selband/aria-pressed）；:1193（band click → select+onSelect）；:1246 aria-pressed |
| 选中查看 DOM 的官方词汇 | 同 :1243-1250；.sel / .selband |
| BpvNav 高亮/状态 | viewer-nav.js:64-79（highlight）；:102（state） |
| viewer 的内部句柄 | viewer.html:1756-1759（window.BpvHost）；:466（ops2.register） |
| 平台操作 / 自动加项目 / 返回值 | viewer.html:1061-1072（:1064-1066 Object.assign(项目)） |
| operate(stop) / 全部暂停 | viewer.html:1105-1117（:1111 payload 暂停）；:1130-1137（:1131 filter 在做） |
| 节点操作态.running / onSelect | viewer.html:478 / :495 |
| 选节点 / 外部判 / 开对话 | viewer.html:1437-1469（:1445 外部；:1450 开对话；:1458 postMessage open-session） |
| loadTree / renderTree / currentTree / 重打高亮 | viewer.html:564-580 / :524-562（:530 currentTree=tree；:543-549 签名；:558 重打） / :1474-1479 |
| status(text,tone) 写 #status | viewer.html:391-396（#status data-tone） |
| viewer 的 dialog/开关与焦点 | viewer.html 多处 dialog；本次不走 dialog |
| 上游 停止快捷键 | blueprint-ref/blueprint/packages/layout/停止快捷键.js:19-32（停止）、:35-70（安装器）；测试 .test.js（多数预期） |
| 服务端 暂停 永远 ok:true | 已安装 @wbohui123/blueprint-studio/src/平台入口.js:863（暂停分支；:862 开始） |
| 启停.暂停 对 idle 是 no-op | 已安装 @wbohui123/blueprint-host/src/启停.js:178-190（:187 判 idle/undefined 则 return） |
| 平台入口 报告结构 | docs/blueprint-b2lite-ops-api.md:17（200+{ok}）；:21/59（开始/暂停）；:58-63 |
| 旧设计里「状态读回」判据 | docs/p5-escstop-design.md:244（Q1 末：状态 !== '在做'）；:203-205 |
| 原设计 3.7 / 6 边界 | docs/p5-escstop-design.md:233-238；:308-318 |
| viewer 之前 0 选中 API 测试 | p5-wave4-runtime-verify.md:16（BpvEscStop API: version/enabled/target/pending；sel=0=>defaultPrevented=false） |
| 本地 master 当前 HEAD / 分支 | d43b2a8 / master（2026-12-22 本档 commit） |
