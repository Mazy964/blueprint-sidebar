# W12·N 对总管说设计（收件箱输入框 → 平台操作 {动作:'对总管说',话}）

> 分支 `p12/inboxtalk` · worktree `..\Blueprint-Sidebar-p12-inboxtalk` · 基 master `a8d3d94` · 只写本文档（实现交给写任务）。
> 契约=平台入口.js:884-890（对总管说 dispatch）；收件箱坞取证自 `assets/viewer-inbox.js`（bpv-inbox-dock/bpv-inbox）。

## 0. 一页结论

| 问题 | 定案 |
|---|---|
| 交付物 | 纯新增 `assets/viewer-inboxtalk.js`（`window.BpvInboxTalk` v1）：给收件箱坞 `.bpv-inbox` 底部**追加一个输入框+发送钮** |
| 挂哪 | 收件箱坞（`#stage` 内 `.bpv-inbox`），非独立顶栏入口——语义「收件箱输入框里说的话」；坞 `position:absolute` 在 #stage，随 stage transform 平移缩放（跟坞走） |
| 契约 | `BpvHost.平台操作({ 动作:'对总管说', 话 })`（平台操作自动带 `项目`）→ 回 `{编号, 会话}` |
| 总管语义 | 总管 = `树.总管`（**最上面一排第一个节点**）；server 侧 `总管Of(库)` 自动选，无节点先开一个普通节点再照「用户对节点说」送话（平台入口.js:888） |
| 交互 | 空话不 send；发送中 textarea+按钮 disabled；成功 `loadTree(getProject())` + status（回 编号/会话 可显示）；失败 status error；全 textContent |
| 与对节点说区分 | 对节点说 = **顶栏**表单（选具体节点 + 话）；对总管说 = **收件箱坞**底部输入框（不选节点，自动对总管） |
| 不破 inbox | 只追加 footer，不动 inbox 现有 DOM/事件/pointerdown/keydown stopPropagation；幂等重挂 |

## 1. 契约与取证

### 1.1 对总管说 handler（平台入口.js:884-890）
```js
case '对总管说': {
  const 话 = String(要.话 ?? '').trim()
  if (!话) throw new Error('要写说什么')   // 空话服务端也拦（前端仍先拦，省一次请求）
  // 总管 = 最上面一排第一个；图上一个节点都没有就先开一个普通节点（第一行前20字作名）
  const 编号 = 总管Of(库)?.编号 || 开节点(库, { 类型:'普通', 名字: 话首行.trim().slice(0,20), 上一层:null })
  const 会话 = await 开(根, 编号)
  await 说(会话, 话.slice(0, 20_000))
  return { 编号, 会话 }
}
```
- 回值 `{编号, 会话}`；`话` 服务端截 20000 字（前端同口径 20k 截断）。
- 与「对节点说」（平台入口.js:912-937）区别：后者必须给 `编号`（已存在节点），前者**自动选/建总管**。

### 1.2 收件箱坞结构（assets/viewer-inbox.js）
- 坞 `.bpv-inbox-dock`：`position:absolute; z-index:5; transform:translateY(-100%)`，`stage.appendChild(坞)`，定位 `left=卡.offsetLeft-8-卡.offsetWidth / top=卡.offsetTop+卡.offsetHeight / width=卡.offsetWidth`——挂在**总管卡**左侧、向上长、随 #stage 平移缩放（stage 只动 transform，砖/坞坐标不变）。
- 内 `.bpv-inbox`（section，`data-level`、`aria-label`）：`.bpv-inbox-head`（表头）+ `.bpv-inbox-row`×N（行，button）。`.bpv-inbox` 自身 `pointerdown`/`keydown` `stopPropagation`（不触发画布拖拽/快捷键）。
- **可见条件**：`重画()` 里 `if (!件们.length || !管) { 拆坞(); return; }`——**只在有收件且有总管时画坞**（空件/无总管不画，零足迹）。
- **重建**：`bpv-frame`/MutationObserver → rAF 去抖 `重画()`；签名变才 `拆坞`+重建（`坞.querySelector('#bpv-inboxtalk')` 若存在则不重复追加）。

## 2. 实现（assets/viewer-inboxtalk.js → window.BpvInboxTalk）

### 2.1 挂载 / 幂等 / 资源
- 挂载 viewer.html:131（defer，404 静默）；IIFE 最前 `if (window.BpvInboxTalk) return;`；`host=window.BpvHost` 缺 `平台操作/getProject/loadTree/status` → no-op return。
- 资源：1×`MutationObserver(#stage, {childList:true, subtree:true})`（只盯 `.bpv-inbox` 出现/重建）+ 1×`bpv-frame` 监听；0 定时器/网络/EventSource；pagehide disconnect。

### 2.2 追加输入框（幂等、不破 inbox）
- `追加()`：`var 箱 = document.querySelector('.bpv-inbox'); if (!箱) return; if (箱.querySelector('#bpv-inboxtalk')) return;` → 造 `footer#bpv-inboxtalk.bpv-inboxtalk` 追加到 `.bpv-inbox` 末尾（表头/行之后）。
- footer 内含：`textarea#bpv-inboxtalk-input`（`rows=1`，placeholder「对总管说…」，`aria-label`「对总管说」，`maxlength=20000`）+ `button#bpv-inboxtalk-send`（type=button，「发送」）。
- 追加后 `input.focus()` 不抢（不自动聚焦，避免切项目/打开页面时抢焦点）；`box` 的 `pointerdown`/`keydown` stopPropagation 已覆盖 footer 子元素 → 点/键入不触发画布拖拽（不破 inbox 现有事件）。

### 2.3 重挂时机（收件箱重建后要补回）
- 触发：`bpv-frame` + `MutationObserver(#stage)` → 微任务/rAF 去抖 `追加()`。inbox 重建（`拆坞`→新 `.bpv-inbox`）会触发 observer → 幂等补回 footer。
- 幂等：`箱.querySelector('#bpv-inboxtalk')` 已存在即跳过（同 §2.2），不重复、不干扰 inbox 的签名去重。

### 2.4 发送（空话/sending/成功/失败）
```js
async function 发() {
  if (忙) return;
  var 话 = String(input.value || '').trim();
  if (!话) { input.focus(); return; }               // 空话不 send（前端先拦，同服务端 '要写说什么'）
  var 项目 = host.getProject();
  if (!项目) { host.status('先选中一个项目', 'warn'); return; }
  忙 = true; input.disabled = true; sendBtn.disabled = true;
  var 果 = await host.平台操作({ 动作:'对总管说', 话: 话 });
  忙 = false; input.disabled = false; sendBtn.disabled = false;
  if (!果.ok) { host.status(果.message, 'error'); input.focus(); return; }   // 失败不关、可改重试
  input.value = '';
  var 编号 = 果.value && 果.value.编号;
  var 读好了 = await host.loadTree(项目);            // 成功重读（总管可能自动新建/状态翻）
  if (读好了) host.status('已对总管说' + (编号 ? '（' + 编号 + '）' : ''), 'success');
}
```
- 发送按钮 `click` → `发()`；textarea `keydown`：`if (e.isComposing || e.keyCode === 229) return; if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); 发(); }`（Enter 发送、Shift+Enter 换行、IME 守卫）。
- 项目切走守卫（照 W11 纪律）：`发()` 里 `var 项目 = host.getProject()` 快照，`loadTree(项目)` 用快照；`平台操作` 自身 auto 带发送时项目。

### 2.5 样式（自注入，id 幂等，复用 --at-*/canvas 令牌）
```css
.bpv-inboxtalk { flex: none; display: flex; gap: 6px; padding: 6px 8px; border-top: 1px solid var(--hairline, #E6E6E6); }
.bpv-inboxtalk textarea { flex: 1; min-width: 0; resize: none; box-sizing: border-box;
  border: 1px solid var(--line-strong, #CFCFCF); border-radius: 8px; padding: 5px 8px;
  font: 12px/1.4 var(--font-text, system-ui, sans-serif); color: var(--ink, #171717); background: var(--surface, #FFF); }
.bpv-inboxtalk button { flex: none; border: 1px solid var(--line-strong, #CFCFCF); border-radius: 8px; padding: 5px 10px;
  background: var(--chip, #ECEEEF); color: var(--ink, #171717); font: inherit; cursor: pointer; }
.bpv-inboxtalk button:disabled { opacity: .5; cursor: default; }
.bpv-inboxtalk textarea:focus-visible, .bpv-inboxtalk button:focus-visible { outline: 2px solid var(--ink, #171717); outline-offset: -2px; }
```
- 颜色走 canvas.css 令牌（坞在 `.bpc` 作用域内可解析，全带回退）；深浅主题随 `--surface/--ink/--line-strong` 自动适配。

## 3. 硬约束核对

| 项 | 保证 |
|---|---|
| 不破 inbox DOM/事件 | 只 append footer（`.bpv-inbox` 末尾）；不删不改表头/行；`stopPropagation` 由 `.bpv-inbox` 已覆盖 footer 子元素；inbox 签名去重不受影响（footer 在 `.bpv-inbox` 内，重建时幂等补回） |
| 跟坞缩放平移 | footer 在坞内，随 `.bpv-inbox-dock`（#stage 内 absolute，随 stage transform）走，无需自定位 |
| 与对节点说区分 | 顶栏「对节点说」=选节点表单；本模块=坞底输入框自动对总管；两入口并存不冲突 |
| XSS/资源 | 全 textContent/createElement；0 innerHTML/定时器/网络；1 observer + 1 frame 监听 |

## 4. 验收 N1–N5（预注册冻结）

| # | 判据 | PASS 线 |
|---|---|---|
| N1 | 追加/幂等 | 有收件+有总管时，`.bpv-inbox` 底部出现 `footer#bpv-inboxtalk`（textarea+发送钮）；无收件/无总管（坞不画）时不出现；inbox 重建后幂等补回（不重复、不遮挡行） |
| N2 | 契约 | 空话不 send（0 POST）；有话说 → 恰 1 次 `平台操作({动作:'对总管说',话})`（body 含 话、项目自动带）；发送中 textarea/按钮 disabled、不再发 |
| N3 | 成功 | 回 `{编号,会话}` → `loadTree(getProject())` 恰 1 次 + status「已对总管说（编号）」；input 清空 |
| N4 | 失败/不破 | `果.ok=false` → status error、input 保留可改重试；inbox 行点击/pointerdown 照常；Enter 发送/Shift+Enter 换行/IME 不误发 |
| N5 | 破坏面/资源 | diff 仅 +assets/viewer-inboxtalk.js；viewer.html:131 挂载行原样；`node --check` exit0；仅 1×style+1×observer（双载幂等）；0 fetch 自有/timer/innerHTML |

## 5. 盲验姿势

1. 预置：项目里造 ≥1 个收件（对节点说/等节点回一件，让收件箱有件）+ 总管（最上排第一节点）→ 坞出现。
2. 坞底见输入框「对总管说…」；空话点「发送」→ 无 Network 请求（N2）。
3. 输一句话点发送 → Network `POST /studio/api/platform` body `{项目,动作:'对总管说',话}` → 200 `{编号,会话}`；状态条「已对总管说（编号）」（N3）。
4. 无总管项目（零节点）：收件箱不画（无输入框，N1）；若有收件但项目异常，`平台操作` 失败 → status error、输入保留（N4）。
5. 清场：验收产生的节点/收件按既有流程处理。

## 6. 取证行号索引

| 事实 | 位置 |
|---|---|
| 对总管说 dispatch（自动选/建总管、回 编号/会话） | 平台入口.js:884-890 |
| 对节点说（对照） | 平台入口.js:912-937 |
| 收件箱坞结构（bpv-inbox-dock/bpv-inbox/可见条件/重建） | assets/viewer-inbox.js |
| 挂载点 viewer-inboxtalk.js | viewer.html:131 |
| 总管字段（树.总管 = 最上排第一） | 台树/新名册（树.总管） |
