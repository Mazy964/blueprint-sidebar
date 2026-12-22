# W13·C 对话阅读面 M1 设计（viewer-convo.js，只读）

> 分支 `p13/convo` · worktree `..\Blueprint-Sidebar-p13-convo` · 基 master `6d4c8ae` · 只写本文档（实现交给写任务）。
> 依据：`docs/k3-escux-discussion.md` §4.2（P0 缺口）+ `docs/k3-core-design-review.md` §3#1（看→答→说劈成两个表面）。数据通道 `GET /studio/api/history?session&要=对话`（studio index.js:5288 路由 → :3401-3520 `history()`；`fold()` :2341 折 entries）。

## 0. 一页结论

| 问题 | 定案 |
|---|---|
| 交付物 | 纯新增 `assets/viewer-convo.js`（`window.BpvConvo` v1）：只读对话阅读 dialog |
| 数据 | `GET /studio/api/history?session=<id>&要=对话&首屏=1` → `{ok, session, entries[], turns[], note?, stats, busy, 模型, …}`（同仓先例 ops2.js:155 / switcher.js:80） |
| 入口 | **砖双击**（`#stage` capture `dblclick` → `closest('.nbrick[data-brick]')` → 树里 `node.会话`）；不动单击=进 DSH 对话的既有语义 |
| 拿 session | 双击砖 → `data-brick`(node_id) → `BpvHost.getTree().nodes` 找 `node.会话`；无会话 → status「还没开对话」 |
| 渲染 M1 | 连续正文 + 轮尾行；「等你回答」金纸条单独标出；砍 过程组/材料/阶段线（M2+） |
| 介入 | **不做**（仍走 对节点说/对总管说 + openSession 跳 DSH）；本 dialog 只读，无输入 |
| 空会话 | 服务端 `note`（「刚开出来的会话，说完第一句话才有流」）如实显示 |
| 资源 | 打开时 1 次 fetch；无轮询/无定时器/无 observer；关→remove |

## 1. 数据通道取证（history 要=对话）

- 路由 `index.js:5288` → `history(res, want=session, 要='对话', 页=Set, 首屏)`；`只要对话=要==='对话'`（:3401）。
- 返回（:3460-3520，`要=对话` 不带 `lineage`）：`{ok, session, sessions, 项目根, 模型, 工作时间, busy, busy自, busy轮, 步块[], entries[], turns[], stats, undrawn{}, structural, total, externalNote?}`；`fold(events,…)`（:2341）折出 `entries`（每条 `type`+`data`+`seq`）。
- **轮尾行**：`turn/end` 事件 `turnTail()`（:2414-2417 注释）自己出一条条目（时刻·用时·首token·tok/s·token·分叉锚点）——M1 渲染成一行分隔/尾行。
- **正文**：`user/message`（你说）与 `assistant/message`（节点说）经 `entryOf` 折成正文条目（`.s2stream` 的 `.turn.user`/`.turn.ai`/`.said`）。
- **等你回答**：`.brick.ask`（「要你点头 / 要你答一句」提问砖，`.s2stream .brick.ask`）——M1 金纸条。
- **砍（M2+）**：过程组 `.group-head`、材料 `.ctxchip`、阶段线。
- **空会话 note**（:3446-3450）：`entries:[]` + `note:"这条会话还读不出内容(…)—— 刚开出来的会话,说完第一句话才有流"`——M1 原样显示。
- **分页/首屏**：`首屏=1` 只取首屏（载荷裁剪）；`页` 是轨迹/身份过滤（M1 不用）。M2+ 再补「加载更多」。

## 2. 实现（assets/viewer-convo.js → window.BpvConvo）

### 2.1 挂载 / 幂等 / 资源
- 挂载 viewer.html:132（defer，404 静默）；IIFE 最前 `if (window.BpvConvo) return;`；`host=window.BpvHost` 缺 `getTree/getProject/status` → no-op。
- 资源：打开 1 次 fetch；0 轮询/定时器/EventSource/MutationObserver（dialog 瞬时态）；`dialog.close` → `清理()` remove。

### 2.2 入口（砖双击，不动单击）
```js
stage.addEventListener('dblclick', function (e) {
  var 卡 = e.target && e.target.closest ? e.target.closest('.nbrick[data-brick]') : null;
  if (!卡) return;
  var id = 卡.getAttribute('data-brick');
  var node = 找节点(id);
  if (!node || !node.会话) { host.status('这个节点还没开对话', 'warn'); return; }
  void 开(node.会话, node);
}, true);
```
- 单击=进 DSH 对话（`onSelect→选节点→open-session`）**原样不动**；双击是独立事件，只多开本阅读面。
- 已知代价：原生 dblclick 会先触发两次单击（=两次 open-session 导航，第二次近似 no-op），v1 接受；若嫌扰，M2 加「看对话」钮（需 viewer.html `onOpenConvo` 接线，不申请）。

### 2.3 开/读/stale 守卫
```js
var 当前 = null; /* {session, dialog, rev} */
async function 开(session, node) {
  if (当前) { 当前.dialog.close(); }
  var 项目 = host.getProject();
  var dlg = 建dialog(node); document.body.appendChild(dlg); dlg.showModal();
  当前 = { session: session, dialog: dlg, rev: 0 };
  var rev = 0;
  await 读(session, dlg, rev, 项目, node);
}
async function 读(session, dlg, rev, 项目, node) {
  var 体 = document.createElement('div'); 体.className = 'bpv-convo-body';
  体.textContent = '读对话…'; dlg.querySelector('.bpv-convo-scroll').appendChild(体);
  var resp = await fetch('/studio/api/history?' + new URLSearchParams({ session: session, 要: '对话', 首屏: '1' }),
    { credentials: 'same-origin', cache: 'no-store' });
  if (当前 && 当前.dialog !== dlg) return;                       // 已换开另一个
  if (!resp.ok) { 写note(dlg, '读对话失败：HTTP ' + resp.status); return; }
  var data = null; try { data = await resp.json(); } catch (e) { 写note(dlg, '读对话失败：响应不是合法 JSON'); return; }
  if (data && data.ok === false) { 写note(dlg, data.message || '未知错误'); return; }
  if (host.getProject() !== 项目) { dlg.close(); return; }       // 项目切走：关掉（照 W11 守卫纪律）
  if (data && data.note) { 写note(dlg, data.note); return; }     // 空会话 note 如实显示
  draw(dlg, data.entries || [], node);
}
```
- stale 守卫三重：换开（`当前.dialog !== dlg`）、项目切走（`getProject() !== 项目`）、`dlg` 已关。

### 2.4 渲染（连续正文 + 轮尾 + 等你回答金纸条）
- `draw(dlg, entries, node)` 遍历 `entries`，按 `entry.type` 分流：
  - **正文**（user/message、assistant/message）：`p.bpv-convo-said`（`textContent`；user 右侧、ai 左侧，或 v1 简化连续正文不分栏）。
  - **轮尾**（`turn/end`→`turnTail` 条目）：`hr.bpv-convo-tail`（细分隔行，可选带 tok/用时小字，M1 只画分隔）。
  - **等你回答**（`brick.ask` 类条目）：`div.bpv-convo-ask`（金纸条：`--st-ask-paper/--st-ask-rail` 底 + 边框，正文 `textContent`，表头「等你回答」）。
  - **其余**（过程组/材料/阶段线/SYS/元信息等）：**跳过**（M2+）。
- 实现时精确 `type` 值 grep `entryOf`/`turnTail`/`brick.ask`（index.js:2341 起）——本文档给出分流语义，不逐 type 硬编码。
- 全 `textContent`/`createElement`，0 innerHTML；正文 `white-space:pre-wrap` 保换行。

### 2.5 DOM / 样式（玻璃 dialog，复用 --at-* token）
```html
dialog#bpv-convo-dialog.bpv-convo
  header.bpv-convo-head  (节点号/名 + 关闭钮 ×)
  div.bpv-convo-scroll   (正文区，overflow-y:auto)
  footer? （M1 无介入输入，不画）
```
- 样式：`background:var(--at-surface-card); border:1px solid var(--at-border-glass); border-radius:var(--at-radius-card); box-shadow:var(--at-shadow-card)`；正文 `color:var(--dsw-alias-label-primary)`、次文 `--dsw-alias-label-secondary/tertiary`；金纸条 `background:var(--st-ask-paper,#FFF0E6); border-left:3px solid var(--st-ask-rail,#F2601C)`（深浅主题 token 已镜像）。
- 关闭：native `dialog` 自带 Esc + `close` 事件 → `清理()` remove；`dialog.addEventListener('click', e => { if (e.target===dialog) dialog.close(); })` 点 backdrop 关。

## 3. 硬约束核对

| 项 | 保证 |
|---|---|
| 只读 | 0 POST/平台操作；只有 1 次 GET history |
| 不动单击 | 只加 dblclick（捕获）；onSelect/选节点/open-session 原样 |
| 介入不做 | dialog 无输入框；回话仍走 对节点说/对总管说/openSession |
| stale/项目切换 | 三重守卫（§2.3） |
| XSS/资源 | 全 textContent；0 轮询/定时器/innerHTML；关→remove |

## 4. 验收 C1–C5（预注册冻结）

| # | 判据 | PASS 线 |
|---|---|---|
| C1 | 入口/幂等 | 双击有会话的砖 → 开 `dialog#bpv-convo-dialog`；双击无会话砖 → status「还没开对话」不开；单击仍 open-session 导航；`node --check` exit0、双载幂等 |
| C2 | 数据/只读 | 开一次恰 1 次 `GET history?session&要=对话&首屏=1`（0 POST）；`data.ok=false`/HTTP 错 → note 原文；空会话 `note` 如实显示 |
| C3 | 渲染 M1 | 正文（user/assistant）连续渲染、`white-space:pre-wrap`；轮尾行出现；等你回答条目=金纸条（ask paper/rail 底+边框）；过程组/材料/阶段线不渲染 |
| C4 | 关闭/stale | Esc/×/点 backdrop 关并 remove；读在途切项目 → dialog 关（不写旧项目内容）；连开两砖 → 只显示最新 |
| C5 | 破坏面/资源 | diff 仅 +assets/viewer-convo.js；viewer.html:132 挂载行原样；仅 1×style+1×dblclick 监听；0 fetch 自有之外的网络/定时器/observer；双击不干扰拖拽/选中/折叠 |

## 5. 盲验姿势

1. 预置：项目里一个**有会话且说过话**的节点 A（对 A 说一句并等回）；一个**没开过对话**的节点 B。
2. 双击 A → dialog 打开，Network `GET history?session=<A会话>&要=对话` → 正文+轮尾渲染；有「等你回答」时见金纸条（C2/C3）。
3. 双击 B（无会话）→ status「还没开对话」不开 dialog（C1）。
4. 单击 A → 仍 postMessage open-session 进 DSH 对话（C1 不破）。
5. 打开 A 后立即切项目 → dialog 自动关（C4）；Esc/点 backdrop 关（C4）。清场：验收节点按既有流程处理。

## 6. 取证行号索引

| 事实 | 位置 |
|---|---|
| history 路由 + 要=对话 载荷 | studio index.js:5288 / :3401-3520 |
| fold() entries 折出 + 轮尾/排队条 | index.js:2341-2420 |
| 空会话 note | index.js:3446-3450 |
| .s2stream 官方阅读面样式（turn.user/ai/tail/brick.ask） | blueprint-layout/client.js（s2stream 段） |
| 同仓 fetch 先例 | viewer-ops2.js:155 / viewer-switcher.js:80 |
| 挂载点 viewer-convo.js | viewer.html:132 |
| 单击=进 DSH（onSelect→选节点） | viewer.html:1437-1470 |
