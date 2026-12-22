# P4·Q Esc 停止当前选中的运行节点 设计 — docs/p5-escstop-design.md

- 日期 2026-12-21；设计人 writer-ds3（t73，attempt 1）；分支 `p5/escstop`（worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p5-escstop`），基线 master `d5f5947`（v36）。
- 依据：`docs/blueprint-parity-modules-w4.md:10`（Q Esc 停止 → `assets/viewer-escstop.js`，复用「平台 暂停 {编号}」）；`docs/blueprint-feature-parity.md:23`（Esc 停止快捷键 上游 ✅ / 我们 ✗）。
- 上游取证：本机 `@wbohui123/blueprint-layout` 2.0.10 的 `停止快捷键.js`（70 行）与编译产物 `client.js`；canvas = `@wbohui123/blueprint-canvas/client.js`。
- 范围：**只写本文档**；实现交给写任务——只新增 `assets/viewer-escstop.js`（v36 挂载点 `viewer.html:117` 已备，defer，404 静默），**零共享改动**。

## 0. 结论摘要（TL;DR）

1. **新增 `assets/viewer-escstop.js`（`window.BpvEscStop` v1），只此一文件、不改 viewer.html**。选中读 DOM、运行态读 `BpvHost.getTree()`、停止走 `BpvHost.平台操作`、读回 `BpvHost.loadTree`、提示 `BpvHost.status`——v33 起既有的五个宿主口全够用。
2. **选中节点 = 官方选中词汇的 DOM 反查**：`#stage .nbrick.sel[data-brick]`（canvas `select(id)` 加的；`data-brick` = `node_id`，canvas:1028）＋ 补充 `#stage .band[aria-pressed="true"]` 的最近 `.nbrick`（canvas:1246）。**不读 `最近节点`**（viewer:434，只是「对节点说」表单预填，且只在 `选节点` 成功后才赋值，没暴露给 BpvHost）。
3. **运行态 = `getTree().nodes[].状态 === '在做'`**（viewer 自己的 `节点操作态` 与 `全部暂停` 同判：viewer.html:461 / :1105；状态词表见 canvas:1713：`没开始/在做/等你/等节点/停了/交了`）。**先定选中，再看状态**；选中空闲 → 不拦（原 Esc 照走）。
4. **停止 = `BpvHost.平台操作({ 动作: '暂停', 编号: node.号 })`**（viewer.html:1085 的 operate 同 payload；`平台操作` 自己带 `项目`，**不要**在 body 里再传项目）→ 成功后 `BpvHost.loadTree(项目)` → `status('已暂停：' + 号, 'success')`；失败 `status(果.message, 'error')`。不改接口、不复用 viewer 的 `operate`（未暴露）。
5. **键盘通道**：`window.addEventListener('keydown', …, true)`（window 捕获，先于 document/元素与 dialog 的 native cancel 消费方）。一串守卫全过才 `event.preventDefault() + event.stopImmediatePropagation()`，否则**原样 return**（绝不 preventDefault）；`pending` 按 `项目|node_id` 防连按（重复 Esc 被消费但不重发）。IME 用 `isComposing / keyCode 229 / compositionstart-end / blur` 四件套。
6. **Esc 归属已逐处核过（`2.4`）**：`dialog[open]`、切换器的 `[role="dialog"]` / `[role="menu"]`、ops2 信息卡 `.bpv-ops2-info`、拖节点的 `.bpv-drag-lift` → 我们不拦。**拖节点的 Esc 是 window 捕获且后注册**（我们注册在前）——必须靠 `.bpv-drag-lift` 让路，否则会抢掉它。
7. **不做 / 边界**：外部 run 的专路（上游 `当前停止目标` 的 `external-run` 分支 + `running/kill` 请求；我们没有该表）v1 不接，选中外部类型不放行 stop；没有 compose 输入框（我们 iframe 里 grep `contenteditable|contentEditable|compose` = 0 命中；DSH 原生输入框在父文档，按键根本不到本 window）仍加 `contenteditable` 守卫；歧义多选中（见 `3.2`）→ 不拦。

## 1. 上游取证（@wbohui123/blueprint-layout 2.0.10）

### 1.1 何时算「有可停的选中」——`当前停止目标`（停止快捷键.js:5-17；client.js:2518-2530）

```js

function 当前停止目标({ enabled, node, sessionId, projectSessionId, status, tree }) {
  if (!enabled || !projectSessionId) return null;
  const project = node?.root || projectSessionId;
  if (project !== projectSessionId) return null;
  if (node?.外部) { /* 外部 run：找带们.外部.在跑，返回 {kind:'external-run', …, nodeId} */ }
  const session = node ? node.session || node.nodeSession : sessionId;
  if (!session || status?.get(session)?.running !== true) return null;
  return { kind: 'session', projectSessionId: project, sessionId: session };
}

```

- **空闲节点不拦**：不是 `running === true` 就返回 `null` → 安装器 `if (!target) return`，不 preventDefault → 原有 Esc 行为继续。
- 项目/会话要对得上；目标在**按键那一刻固定**（`target` 被 `stop(target)` 捕获，pending 也按它做 key）。
- 外部 run 是**另一条路**（`停止当前节点` 里 `request('running')` + `request('kill', …, {类:'外部run', id})`，停止快捷键.js:19-27）。我们不照搬（`3.7`）。

### 1.2 安装器 `安装节点停止快捷键`（停止快捷键.js:35-70；client.js:2548-2583）

**挂载**：`host.addEventListener('keydown', keydown, true)`（window 捕获，`:59`）；另有 `compositionstart` / `compositionend`（capture）和 `blur` 把 `composing` 复位（`:60-62`）。

**keydown 的守卫（顺序）**：

| 顺序 | 守卫 | 行 |
|---|---|---|
| 1 | `event.key !== 'Escape'`、`defaultPrevented`、`repeat`、`isComposing`、`composing`、`keyCode === 229`、`alt/ctrl/meta/shift` 任一 → return | 42-43 |
| 2 | `event.target.closest('.xterm,[data-terminal],iframe,select,[data-approval-key],[inert],.bp-help,.bpc-router')` → return | 45 |
| 3 | 有**可见**浮层 → return：`dialog[open],[role="dialog"],[aria-modal="true"],[data-shortcut-modal],[role="menu"],[role="listbox"],.nmenu,.bpc-running-panel,.bp-project-metrics[open],.bp-review-fullpage,[popover]:popover-open`；「可见」= 不在 `[hidden]/[inert]/[aria-hidden="true"]` 里且 `getClientRects().length` | 46-47 |
| 4 | `current()` 无目标 → return | 48-49 |
| 5 | `event.preventDefault(); event.stopImmediatePropagation();`（消费后只发这一份停止） | 51 |
| 6 | `pending`（`停止目标键`=kind+projectSessionId+sessionId+nodeId 的 JSON）里已有 → return（**已消费，但不再发**） | 52-54 |
| 7 | `Promise.resolve().then(() => stop(target))`；出错只在「还是同一目标」时 `onError`；`finally` 删 pending | 55-57 |

**调用点的 enabled 闸**（client.js:3372-3379）：`workspaceVisible && !projectOpen && !globalPanel && !seatSelection && !entryBusy && !toolState.full[currentSession]`——上游那些整页面/最大化工具/首页状态。**我们的对应**：iframe 里只有图纸，没有这些页面；我们用 `enabled()` 开关 + `document.fullscreenElement` + 浮层/输入/拖拽守卫 代替（`3.3`）。

### 1.3 停止接口（停止快捷键.js:19-32；client.js:2532-2545）

- 普通节点 → `切换节点(rpc, projectSessionId, sessionId, 'stop')`（canvas `节点操作.js` 的 stop）。**没有新接口**。
- 我们的单节点停止接口 = `POST /studio/api/platform {项目, 动作:'暂停', 编号}`（docs/blueprint-b2lite-ops-api.md:21/:59；viewer.html:1085）——等价、且是 viewer 启停钮已在用的那条。

## 2. 我们的现状（v36）

### 2.1 「选中节点」是什么状态（可否从 DOM 判？）

| 信号 | 出处 | 结论 |
|---|---|---|
| MirrorRender 闭包里的 `selected` | canvas `select(id)`（client.js:1234-1251） | **私有**，没挂 window，读不到 |
| `.nbrick.sel` / `.band.selband` | `select(id)` 里 `mates(id)` 加 / 清（client.js:1243-1250）；viewer-nav `highlight(session)` 也加（viewer-nav.js:64-80） | **可读，主信号** |
| `.band[aria-pressed="true"]` | `select(id)` 给 `.band[data-node]` 写（client.js:1246） | **可读，补充信号**（仅渲染器选中的那个 id） |
| `最近节点`（var） | viewer.html:434，`选节点` 里 :1418 赋值 | **不可用**：只是表单预填的号；未通过 BpvHost 暴露；灰卡早退等情形会不同步 |
| `BpvNav.state().session` | viewer-nav.js:99-103（宿主 `session-selected` 推来的主视图会话） | **歧义仲裁 + 候选0回退**（W13·E D2，见下） |

**选中是怎么发生的**：点带 → MirrorRender `activate` → `select(id)`（清全部 `.sel/.selband`、给该 id 的带 `aria-pressed=true`、给带们最近的砖加 `.sel`）→ `opts.onSelect(id)` → viewer `选节点`（:1411；记 `最近节点`、开对话、postMessage `open-session`）→ 宿主切主视图会话 → `session-selected` → `BpvNav.highlight(session)` 给 `.band[data-node=session]` 所在砖加 `.sel/.selband`。每次 `renderTree` 完还会 `重打高亮()`（viewer.html:1448）。
**两源叠加的坑**：渲染器重画后 `if(selected) select(selected)`（client.js:1213）先按自己的 selected 上 `.sel`；接着 `重打高亮` 再按宿主会话加 `.sel`——**两块砖都可能带 `.sel`**（宿主会话与上次点选不同时）。所以不能简单「取唯一 `.sel`」，须仲裁：

**`3.2` 的选中解析（先定选中，再看状态）**：
1. 取候选 node：`#stage .nbrick.sel[data-brick]` 的 `data-brick` ∪ `#stage .band[aria-pressed="true"]` 的 `closest('.nbrick[data-brick]')` → 以 `data-brick === node_id` 对到 `tree.nodes`（**不要用 band `data-node`**：它可能是 `会话 / '外部:'+号 / '节点:'+node_id`（canvas:404），映射更绕）；按 `node_id` 去重；找不到票的丢弃。
2. 恰 1 个候选 → 就是它。
3. >1 → 用 `window.BpvNav.state().session` 过滤 `String(node.会话) === String(session)`；恰剩 1 → 它；否则 **歧义 → null（不拦）**。
4. 0 → 用 `BpvNav.state().session` 在整棵 `tree.nodes` 找唯一 `String(node.会话)===session` 的节点（恰 1 → 它；0/多 → null）。**W13·E D2（2026-12-22）**。

（宿主在时（我们是台树，传了 `排布`）canvas `:1029` 会 `continue`，**不创建 `ngbrick` 镜像** → 只需 `.nbrick`。`.sel` 是官方选中词汇不是我们发明；若渲染器以后换类名，改一个常量即可。）

### 2.2 运行态

- `BpvHost.getTree()`（viewer.html:1730）→ `currentTree` = `台树` 变换后的树；`nodes[]` 带 `node_id`（= 编号，如 `N0`/`N5.1`）、`号`、`状态`、`会话`、`类型`（`普通`/`专家`/外部类型）、`灰`/`队员`/`待删` 等（canvas `台树` :1722-1738，`状态` 折样 :1713）。
- **在做** 的字面：`node.状态 === '在做'`——viewer 的 `节点操作态.running`（viewer.html:461）和 `全部暂停` 过滤（viewer.html:1105）都是这一句。词表：`没开始 | 在做 | 等你 | 等节点 | 停了 | 交了`（canvas:1713）。
- 停止的编号用 **`node.号`**（如 `N0`/`N5.1`），与 viewer `operate(String(number))` 的 number 一致（viewer.html:467 → :1085）。
- 类型闸：viewer 的 `选节点` 把 `类型 !== '普通' && !== '专家'` 视为外部（viewer.html:1419）；v1 只让 `普通`/`专家` 走 `暂停`。队员号同通道（ops-api `2.1` 第 60 行：队员编号 `N5.1` 的 暂停 走 `队员动作`），不限。

### 2.3 停止接口、读回、状态

- `BpvHost`（viewer.html:1730-1733）成员：`getTree()`、`getProject()`、`平台操作(body)`、`loadTree(projectPath)`、`status(text, tone)`、`重排()`。`平台操作` :1035-1046 自动 `Object.assign({项目: streamProject}, body)`，返回 `{ok:true,value} | {ok:false,message}`（不抛）。
- `operate(number,'stop')` :1079-1091 的完整流程（我们照抄口径，但走 BpvHost）：`busyOps[project|编号]` 防抖 → `status('正在暂停 …','running')` → `平台操作({动作:'暂停',编号})` → 失败 `status(message,'error')` → 成功 `loadTree(streamProject)` → `status('已暂停：编号','success')`。**`operate` 未暴露给 BpvHost**，所以模块自己发同 payload（不是一个新接口）。
- `loadTree(projectPath)` :546-558：fetch + `renderTree(raw, projectPath, …)`。**陷阱**：它是「按传入项目读」，不核 `streamProject`。我们的停止是异步的：若 `await 平台操作` 期间用户切了项目，直接 `loadTree(旧项目)` 会把旧树画回来。**守卫**：`await` 后先核 `BpvHost.getProject() === 按下时的项目`，不等就不读树、不写 status（SSE 自会收尾）。同理失败文案也只在项目未变时写。
- 响应失败（`ok:false`）→ `status(果.message || '暂停失败', 'error')`。`loadTree` 返回 false 时它自己已写错误文案（:557），不要再覆盖成 success（与 `operate` 同口径：只有 `读好了` 才写 success）。

### 2.4 谁的 Esc —— 现有消费者与判据

| Esc 主人 | DOM 信号（本页实测/读码） | 出处 | 我们的放行 |
|---|---|---|---|
| 原生 `<dialog>`（viewer 主脚本 6 处 + 各模块） | `dialog[open]` | viewer.html 建 dialog 的 :1155/:1208/:1277/:1463/:1552/:1680（`showModal` :1187…）；viewer-guide.js:143、viewer-files.js:261、viewer-questionnaire.js:195、viewer-planreview.js:347、viewer-switcher.js:295/:336、viewer-ops2.js:288 | 浮层守卫（`dialog[open]`）→ return，不 preventDefault；native cancel 照常关 |
| 蓝图切换器 overlay | `div.bpv-switcher[role="dialog"]`（append body） | viewer-switcher.js:443-445；自己的 document keydown Esc :501-505（冒泡，不 preventDefault） | 浮层守卫 `[role="dialog"]` / `.bpv-switcher` |
| 切换器「更多」菜单 | `[role="menu"].bpv-switcher-menu` | viewer-switcher.js:223-224；同上 :501-505 | 浮层守卫 `[role="menu"]` |
| ops2 信息卡（不是 dialog！） | `.bpv-card.bpv-ops2-info`（append body，fixed） | viewer-ops2.js:372-380；自己的 document keydown :556-564 | 浮层守卫 `.bpv-ops2-info`（**别漏**） |
| 拖节点手势（3px 阈值后） | 砖上 `.bpv-drag-lift` | viewer-drag.js:236（window keydown capture，**手势中才注册**）、:239-244（`手.起` 才消费）、:254（`起=true` 时加类）、:186（清手移除） | **必须**：`document.querySelector('.bpv-drag-lift')` 在 → return。我们的 window capture 注册在前；不让路会 `stopImmediatePropagation` 吃掉它的 Esc，拖拽不取消 |
| 输入框 / 下拉 / 终端 etc | `event.target.closest('input,textarea,select,[contenteditable],iframe,.xterm,[data-terminal],[inert]')` | viewer 各表单自己判 IME（:784/:990/:995/:1499 等） | 目标守卫 |
| IME 组合态 | `event.isComposing` / `keyCode === 229` / `compositionstart,end` / `blur` | 上游 :42；viewer 既有 :784/:990/… | 组合守卫（见 `3.3`） |
| 其它 | — | 全库 `addEventListener('keydown'…)` 清单：viewer 4 个输入框、guide dialog、inbox 箱（只 `stopPropagation`，无 Esc 动作）、drag、files 搜索、ops2 信息卡、template 输入框、switcher 3 个输入框 + 1 个 document 级监听 :501-505。**唯一的全局 Esc 监听就是 switcher 那个**（只在 overlay/menu 开着时生效，已由浮层守卫让路） | 无冲突 |

- `viewer-inbox.js:113` 箱上 `keydown stopPropagation` 只是防冒泡到 pan；它没有 Esc 动作，不是 Esc 主人（我们的 window 捕获也在它之前）。不冲突。
- `document.fullscreenElement`：上游 :43 的检查照抄（我们目前没有全屏 UI，先守卫）。
- **本页没有 `contenteditable` / `compose`**（grep 0 命中）。DSH 原生 composer 在父文档、按键不会进本 iframe 的 window——天然不冲突。仍加 `contenteditable` 守卫给未来。
- 空闲节点 / 无选中 / 无项目：**不消费** → 与原状完全一致（除了 switcher 的浮层关闭以外，本页没有别的全局 Esc 动作；「原有 Esc 行为」= 交给各局部监听或浏览器默认）。

## 3. 设计：assets/viewer-escstop.js（window.BpvEscStop v1）

### 3.1 骨架与常量

```js

(function () {
  'use strict';
  if (window.BpvEscStop) return;            /* 幂等：重复加载只认第一份 */
  var VERSION = 1, 启用 = true, 组合中 = false, 挂起 = {};
  var 浮层选择器 = 'dialog[open],[role="dialog"],[aria-modal="true"],[role="menu"],'
    + '[role="listbox"],[popover]:popover-open,.bpv-ops2-info,.bpv-switcher,.bpv-switcher-menu';
  ...
})();

```

- 依赖只有 `window.BpvHost`（缺 → 只 warn 一次、不注册任何监听，no-op；独立打开/未合并 404 一样静默）。
- 全部 `try/catch` 包 DOM 查询；零 `innerHTML`；零 `setInterval/setTimeout/MutationObserver/EventSource/fetch`。

### 3.2 选中解析（`select-target`）

按 `2.1` 的四步：候选 = `.nbrick.sel[data-brick]` ∪ `band[aria-pressed="true"].closest('.nbrick[data-brick]')` → 对 `tree.nodes` 的 `node_id` 去重 → 1 即它；多则用 `BpvNav.state().session` ↔ `node.会话` 仲裁只剩 1 才要；0 则走进 **W13·E D2 回退**（K3 `k3-escux-discussion.md` §3 D2）：用 `BpvNav.state().session` 在整棵 `tree.nodes` 找唯一 `String(node.会话)===session` 的节点，恰 1 → 它，0/多 → `null`。**多候选不回落**（仍走原仲裁）；回退结果仍须过 `可停()` 闸。否则 `null`。
**先算选中、再筛状态**——不能先筛 `在做`（两块 sel 里一块 idle、一块 running 时，必须先仲裁，不能直接开跑 running 那个）。
D2 收益：`renderTree` → `重打高亮()` 的 DOM 竞态窗里 `.sel` 还没重画时 Esc 仍可停。风险/取舍：无 `.sel` 时按 nav session 隐式命中，停止面略变宽——以「`可停()`（在做 + 普通/专家）」+「多候选/多节点歧义 → null 不拦」两闸兜底。边界见 `docs/esc-boundary.md`。

### 3.3 keydown 守卫管线（一条函数，顺序照上游 + 3 处本地补）

```js

function onKey(e) {
  if (!启用) return;
  if (!e || e.key !== 'Escape') return;
  if (e.defaultPrevented || e.repeat) return;
  if (e.isComposing || 组合中 || e.keyCode === 229) return;
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (document.fullscreenElement) return;
  if (让路目标(e.target)) return;            /* input,textarea,select,contenteditable,iframe,.xterm,[data-terminal],[inert] */
  if (有浮层()) return;                       /* `2.4` 的浮层表；visible = 无 [hidden]/[inert]/[aria-hidden] 且 getClientRects().length>0 */
  if (document.querySelector('.bpv-drag-lift')) return;   /* 拖节点 3px 阈值后是它的 Esc */
  var h = 宿主();
  if (!h || typeof h.平台操作 !== 'function' || typeof h.loadTree !== 'function') return;
  var 项目 = h.getProject(); if (!项目) return;
  var tree = h.getTree(); if (!tree) return;
  var node = 选中节点(tree); if (!node || !可停(node)) return;   /* 可停: 状态==='在做' && (类型==='普通'||类型==='专家') */
  var 号 = String(node.号 == null ? node.node_id : node.号);
  var key = 项目 + '|' + String(node.node_id);
  e.preventDefault();
  e.stopImmediatePropagation();
  if (挂起[key]) return;                     /* 防连按：已消费，不重发（上游同款：先消费再判 pending） */
  挂起[key] = true;
  void 停(项目, 号, key);
}

```

- 注册：`window.addEventListener('keydown', onKey, true)`；`compositionstart`/`compositionend` capture 改 `组合中`；`window.addEventListener('blur', function(){组合中=false;})`。**4 个常驻监听**（上游同款），无 teardown 需要（随文档）。
- 为什么 window capture：先于 document/元素级与 native dialog cancel 拿到；所以**守卫必须全**（`2.4`）。全过才 `preventDefault + stopImmediatePropagation`（上游 :51 同款；把原 Esc 只留这一份停止）。
- 让路目标：`t.isContentEditable === true` 或 `t.closest('input,textarea,select,iframe,[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"],.xterm,[data-terminal],[inert]')`；非 Element（document 等）不会 `closest` → 用 `typeof t.closest === 'function'` 判。
- 有浮层：`document.querySelectorAll(浮层选择器)` 逐个 `visible` 判。`.bpv-dialog` 关着时 `display:none`/`getClientRects().length=0`，不会误挡（可把 `.bpv-dialog` 也放进 selector）。浮层清单是常量，新模块如加 `role="dialog"`/`menu` 自动纳入。
- `event.repeat` 不消费（上游同款；第一次 keydown 已消费 + pending）。

### 3.4 停止流程（`停`）

```js

async function 停(项目, 号, key) {
  var h = 宿主();
  try {
    if (!h) return;
    h.status('正在暂停 ' + 号 + '…', 'running');
    var 果 = await h.平台操作({ 动作: '暂停', 编号: 号 });   /* 项目由 平台操作 自动加，别传 */
    if (h.getProject() !== 项目) return;                     /* 切项目了：不写状态、不读旧树 */
    if (!果 || !果.ok) { h.status((果 && 果.message) || '暂停失败', 'error'); return; }
    var 读好 = await h.loadTree(项目);
    if (h.getProject() !== 项目) return;
    if (读好) h.status('已暂停：' + 号, 'success');
  } catch (e) {
    警('停止失败：' + ((e && e.message) || e));
  } finally {
    delete 挂起[key];
  }
}

```

- `平台操作` 的 `项目` 在调用那一瞬取 `streamProject`；我们在 `keydown` 同步发起调用（到第一个 `await` 之前），与 `getProject()` 同值。
- 成功判据以 `loadTree` 读回为准（树里 `状态` 不再是 `在做`）；读失败不自作主张改文案。
- catch 只在 `getProject()` 仍同项目时 `status` 更稳妥（可选；不写也不算错，`平台操作` 本身不抛，`loadTree` 也自己 catch 了）。
- **不复用 viewer 的 `busyOps`**（闭包私有）：Esc 触发的 pending 只管自己；若先点过砖上「暂停」钮再立刻 Esc，可能再发一条 `暂停`（`operate` 的 `busyOps` 看不到我们的调用）。服务端 `暂停` 对 idle 节点「不动」（ops-api `2.1:59`）→ 幂等无害。这是如实记录的已知小重叠，不值得为它改共享接线。

### 3.5 对外 API（验证口；也给后续模块读）

```js

window.BpvEscStop = {
  version: VERSION,
  enabled: function (v) { if (v === undefined) return 启用; 启用 = !!v; return 启用; },
  target:  function () { /* 只读解析：同 onKey 的「选中→可停」步，返回 { 号, node_id } | null；不消费/不发请求 */ },
  pending: function () { return Object.keys(挂起); }
};

```

- `target()` 让盲验不必先按下 Esc 就能断言「现在会停谁 / 应该谁都不停」。
- `enabled(false)` 用于 Q6 回归（禁用后 Esc 与原版完全一样）；默认 `true`。
- 不给 `停()` 开外部入口（防误触；盲验用合成键或 `target`）。

### 3.6 资源与生命周期

- 常驻：`window` 上 4 个监听（keydown capture；compositionstart/end capture；blur bubble）——与上游同款，随文档回收，不挂 `pagehide`。
- 零 `setInterval/setTimeout/MutationObserver/EventSource/fetch`；不写 localStorage；不 `innerHTML`。
- 幂等：`window.BpvEscStop` 已在 → 立即 return（不重复挂监听/不重置状态）。
- 模块缺席（404）/ `BpvEscStop.enabled(false)` → 行为与 v36 完全一致。
- **零共享改动**：不改 viewer.html / viewer-drag.js / viewer-switcher.js / BpvHost。

### 3.7 v1 不做（如实）

1. **外部 run 的停止**（上游 `external-run`：读 `running` 表拿 row.id → `kill`）。我们 `台树` 没有那张 `running` 表、没有 `kill` 通道；外部类型选中且 在做 → 我们 return，不拦。
2. 不做「全停」快捷键（那是 stop all 带的活）、不做双击 Esc、不做其它键位。
3. 不改变选中态/不高亮/不翻动镜头。
4. 不处理父文档（DSH 主区）的 Esc；我们的 window 只在焦点进 iframe 时收键盘。

## 4. 验收 Q1–Q6（预注册；跑后不改口径）

| 项 | 判据（可机械/可盲验） | 预期 |
|---|---|---|
| **Q1 主路径 · 选中且在跑** | `.nbrick.sel[data-brick]` 恰指 N；`getTree()` 中 N `状态==='在做'`；无浮层/输入焦点；派发 1 次 Escape | keydown `defaultPrevented===true`；`平台操作` 被调 1 次且 body `{动作:'暂停',编号:N.号}`；读回后 N `状态 !== '在做'`；`#status` 文本 `已暂停：N0`、`data-tone=success` |
| **Q2 空闲/未选中不拦** | (a) 选中一个 `没开始/停了/交了/等你` 的节点 → Esc；(b) `BpvEscStop.target()===null` 的状态 → Esc；(c) 没有项目/树 null | 每次 `defaultPrevented===false`、无 `平台操作` 调用、`#status` 不变、无异常；空闲节点「原有 Esc 行为」照旧 |
| **Q3 弹窗/菜单优先** | (a) 开任一 `<dialog>`（#bpv-guide-open / 收件箱 / 文件廊 / 确认框…）→ Esc；(b) 开 switcher overlay（`.bpv-switcher[role=dialog]`）→ Esc；(c) 开 `[role=menu]` → Esc；(d) 开 ops2 信息卡 `.bpv-ops2-info` → Esc；(e) 拖节点 `.bpv-drag-lift` 在 → Esc | 都不发 `平台操作`、`defaultPrevented===false`；各自原行为照旧（dialog 关 / overlay 收 / 菜单收 / 信息卡收 / 拖拽取消） |
| **Q4 输入 / IME / 修饰键** | target=`#proj` select 或 input/textarea/`contenteditable` → Esc；`isComposing:true` / `keyCode 229` / `compositionstart` 后 → Esc；`ctrl/alt/meta/shift`+Esc；`repeat:true`；`defaultPrevented:true`；非 Escape 键 | 全不消费（`defaultPrevented===false`）、不 `平台操作`；`compositionend` / `blur` 之后再按普通 Esc 可恢复消费 |
| **Q5 防连按 / 收尾** | pending 期间再按 Esc（非 `repeat`）；`平台操作` 立即返回 `ok:false`；请求在途时切项目 | pending 中第 2 次 Esc：仍被消费（`defaultPrevented===true`）但 `平台操作` 仍只 1 次；`ok:false` → `#status`=message、`data-tone=error`、pending 释放、无 success；切项目 → 不再 `loadTree(旧项目)`、不写 status（`getProject()` 守卫） |
| **Q6 回归 / 资源** | `BpvEscStop.enabled(false)` → Esc；重复 `<script>` 加载；grep 资源；git diff | 禁用后 Esc 不消费、无请求（= v36）；重复加载只一份状态、监听不翻倍；零定时器/零新连接/零 innerHTML；仅新增 `assets/viewer-escstop.js`（+ 本文档）|

机械面（写任务/verify 可做）：`node --check assets/viewer-escstop.js`；`viewer.html` 内联 2 段 `node --check`；vm+DOM stub 冒烟（默认选中、两个 `sel` 的仲裁、各守卫 return、pending、切项目守卫、API）；运行时 Q1–Q6 留部署后。

## 5. 盲验姿势（部署后；含「UIA 可发 key?」）

### 5.1 通道：UIA / CUA 能不能发 Esc

- 设计时只读 `cua.getCapabilities()`（windows）：`systemInput:true`、`keyboard:['window']`、methods 含 `pressKey`/`sendKeyEvent` → **能在 window 级发真实 Esc**（需 DSH 窗口前台 + 焦点在 viewer iframe 内）。
- 但 UIA 文档树只能 `invoke`/`setValue`/读文本；**不能给 `KeyboardEvent` 指定 `isComposing`/`keyCode:229`/`repeat`/修饰键**（也不能设 `defaultPrevented` 观测）。→ **双通道**：
  - **真键**（cua `pressKey('Escape')`，先 `app.activate()`、焦点在内）→ 测 Q1/Q2/Q3 的端到端（不含 IME 合成态）。
  - **合成**（DevTools console：对当前焦点/指定元素 `dispatchEvent(new KeyboardEvent('keydown', {...}))`）→ 测守卫矩阵（isComposing、repeat、ctrl、defaultPrevented）与 `e.defaultPrevented` 读数。
- 历史（`docs/p3-wave3-runtime-verify.md:4`）：窗口非前台时 UIA 内层文档不暴露、rAF 暂停 → 走 DevTools console eval + `document.title` 回传 JSON。若这次窗口在前台，UIA 可读 `#status` 文本/砖钮；（t12 纪律：**禁对左侧会话树 Expand**）。
- **合成事件 `isTrusted===false` 无妨**：本模块不检查 isTrusted（上游也没有）。

### 5.2 前置与观测口

1. 部署含本模块的 master → 打开 DSH viewer。
2. 找一个 `状态==='在做'` 的节点；没有就点它砖上启停钮 `开始`（会真开一轮；起跑后立刻按本表测）。选择它：UIA invoke 它的 band，或 console `document.querySelector('.nbrick[data-brick="<node_id>"] .band[data-node]').click()`（会自动开对话/切主视图会话）。确认 `document.querySelectorAll('.nbrick.sel[data-brick]').length` 与 `BpvEscStop.target()`。
3. 观测（不改文件，刷新/重新注入即还原）：

```js

window.__esc = { calls: [] };
(function () { var h = BpvHost, p = h.平台操作;
  h.平台操作 = function (b) { __esc.calls.push(JSON.parse(JSON.stringify(b))); return p(b); }; })();
// 读：__esc.calls / document.getElementById('status').textContent / status.dataset.tone
// / BpvEscStop.target() / BpvEscStop.pending() / BpvHost.getTree().nodes.map(n => [n.node_id,n.状态])

```

4. 合成 Esc（在当前焦点元素上；`defaultPrevented` 立即可读）：

```js

var ev = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
(document.activeElement || document.body).dispatchEvent(ev);
ev.defaultPrevented;   // true = 被本模块消费

```

「无选中/空闲」判据用 `BpvEscStop.target()===null` 为准（不要先污染 DOM 类）。
5. 跑前冻结本表；每项记 `__esc.calls`、`defaultPrevented`、`#status` 文本/tone、`getTree()` 的 `状态`。

### 5.3 逐项盲验步骤

| 项 | 步骤 | 期望 |
|---|---|---|
| Q1 | 选中在做节点 → `target()` 应为 `{号:'N0'}` → 合成 Esc（或前台真键）→ 等树刷新 | `defaultPrevented` true；`__esc.calls` = `[{动作:'暂停',编号:'N0'}]`（恰 1）；`getTree()` 该节 `状态` ≠ `在做`；`#status`「已暂停：N0」success |
| Q2 | 选中一个 idle 节点 → `target()` null → Esc；宿主无会话/无选中时 `target()` null → Esc | `defaultPrevented` false；`__esc.calls` 空；无报错 |
| Q3 | 点 `#bpv-guide-open` 开 dialog → Esc；再开项目列表（switcher）→ Esc；开 `…`「更多」菜单 → Esc；开 ops2 信息卡 → Esc；拖节点过 3px 后 Esc | 各步无 `平台操作`；合成时 `defaultPrevented===false`（原处理者照常）；真键时 dialog/overlay/菜单/信息卡关、拖拽取消；不误停节点 |
| Q4 | `#proj` 聚焦 → 合成 Esc；开「加节点」dialog 中 input/textarea → Esc（同时也被 dialog 守卫命中）；临时在 body 放一个 `contenteditable` div 聚焦 → Esc；对选中带派发 `isComposing:true` / `keyCode 229` 的 Escape；`dispatchEvent(new CompositionEvent('compositionstart'))` 后普通 Esc；补 `compositionend` 后 Esc；带 `ctrlKey:true` / `repeat:true` | 全不消费、无 `平台操作`；`compositionend` 后的普通 Esc 恢复消费 |
| Q5 | 包一层 `平台操作` 延迟 300ms（`new Promise(res=>setTimeout(()=>res(orig(b)),300))`）→ 连按两次非 repeat Esc → 看 calls；用包装返回 `{ok:false,message:'测试失败'}` 看 status/pending；延迟期间切项目 | calls 只 1 条；错→error 文案、pending 清空、无 success；切项目后无 `loadTree(旧)` 调用，status 不被写 |
| Q6 | `BpvEscStop.enabled(false)` 后再 Esc；same script evaluate 第二次；grep `setInterval|setTimeout|MutationObserver|EventSource|fetch` = 0；`git show --stat` | 禁用/重复加载无副作用；只 `assets/viewer-escstop.js`；listener 不叠（`BpvEscStop` 同一对象） |

### 5.4 还原

停掉为测试开的节点（若还在跑：点它「暂停」）；重新加载 viewer 清掉 `__esc` 包装；还原 `enabled(true)`；关闭 dialog；不留下临时 `contenteditable`。

## 6. 边界与风险（写明取舍）

1. **`.sel` 有两源**：宿主 session 高亮与渲染器内部 selected 可能是两节点 → 用 `2.1` 的候选集＋`BpvNav.state().session` 仲裁；还被误报就回到 `.sel` 单一来源（改常量/降级），不要「随便挑一个」。W13·E D2 后候选 0 时也用 `BpvNav.state().session` 寻唯一同会话节点（多/0 → null；仍过 `可停()`）；点卡进对话/iframe 销毁时本模块不适用，边界见 `docs/esc-boundary.md`。
2. **BpvNav 缺席**（旧版/404）：只剩 `.sel`（渲染器）；单候选照用；多候选无仲裁 → 不拦（安全）。
3. **新浮层未纳入选择器**：任何后续模块若用 `role=dialog/menu/listbox` 自动纳入；自定义没有 role 的浮层 = 需把类名加进 `浮层选择器`（设计常量）。现有 `.bpv-ops2-info` 是特意加的（它没有 role）。
4. **拖拽 pre-threshold**：pointerdown 后移动 <3px 时 `手.起===false`，drag 的 Esc handler 直接 return（不消费）→ 会走我们的停止。上游同样不管这个微态；这是可接受的极小窗口（不影响其 Esc 归属的实际时刻：`起=true` ⇔ `.bpv-drag-lift`）。
5. **`operate` 的 busyOps 不共享**（见 `3.4`）；server `暂停` 幂等（idle 不动）→ 最坏重复 POST 一次无副作用。
6. **状态快照**：`getTree()` 可能比后台慢一拍（SSE 在途）；按键时按当时树判；`暂停` 对 idle「不动」；不重试、不猜测。
7. **切项目**：异步回来后 `getProject()` 守卫；不读旧树、不写状态。
8. **键在别的文档**：焦点不在 iframe → 我们收不到 keydown（不应拦 DSH 主区的 Esc）。
9. **单次 Esc 会盖住其它 window capture 消费者（注册在我们之后）**：现有全核过（`2.4`）；若未来新增 Esc 手势，应加守卫属性（如 `.bpv-drag-lift`）或 `role`。

## 7. 行号索引

| 事实 | 位置 |
|---|---|
| 挂载点 viewer-escstop.js（defer，404 静默） | viewer.html:117 |
| BpvHost（getTree/getProject/平台操作/loadTree/status/重排） | viewer.html:1730-1733 |
| 平台操作 → POST /studio/api/platform 自动加 项目 | viewer.html:1035-1046 |
| operate（暂停 payload、busyOps、status、loadTree） | viewer.html:1079-1091（payload :1085） |
| 全部暂停（`状态==='在做'` 过滤） | viewer.html:1104-1111（:1105） |
| 节点操作态.running = `状态==='在做'` | viewer.html:461 |
| onSelect → 选节点 | viewer.html:478、:1411-1443 |
| `最近节点`（仅表单预填） | viewer.html:434、:1418 |
| 重打高亮 → BpvNav.highlight(session) | viewer.html:1448-1453 |
| loadTree(projectPath) | viewer.html:546-558 |
| renderTree / 签名短路 | viewer.html:506-540（:521-527） |
| bpv-frame 派发（模块可挂，但本模块**不用**） | viewer.html:632 |
| viewer 的 dialog 创建 / showModal | viewer.html:1155/1208/1277/1463/1552/1680；:1187/1251/1330/1517/1642/1720 |
| viewer-nav highlight / state | viewer-nav.js:64-80 / :99-103 |
| switcher overlay role=dialog / menu / 全局 Esc | viewer-switcher.js:443-445 / :223-224 / :501-505 |
| ops2 信息卡 / 自己的 Esc | viewer-ops2.js:372-380 / :556-564 |
| drag Escape（capture）/ 条件 / 加类 / 清类 | viewer-drag.js:236、:239-244、:254、:186 |
| inbox 箱 keydown stopPropagation（无 Esc 动作） | viewer-inbox.js:113 |
| 上游 当前停止目标 | 停止快捷键.js:5-17（client.js:2518-2530） |
| 上游 停止当前节点 / 外部 run | 停止快捷键.js:19-32（client.js:2532-2545） |
| 上游 安装器（守卫/浮层/消费/pending） | 停止快捷键.js:35-70（client.js:2548-2583） |
| 上游 调用点 enabled 闸 | client.js:3372-3379 |
| canvas select(id) / .sel/.selband / aria-pressed | canvas client.js:1234-1251（:1243-1250、:1246） |
| 砖 `data-brick` = node_id；宿主在就不画 ngbrick | canvas client.js:1028、:1029-1032 |
| band `data-node` 三态（会话 / 外部: / 节点:） | canvas client.js:404、:874 |
| 点带 → select + onSelect；重画后重选 | canvas client.js:1193、:1168、:1213 |
| 状态词表 / 台树字段（状态、会话、号） | canvas client.js:1713 / :1722-1738 |
| ops-api：启停 payload / 暂停语义 / 队员同通道 | docs/blueprint-b2lite-ops-api.md:21、:59、:60 |
