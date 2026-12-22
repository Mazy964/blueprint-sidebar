# W11 审查修复方案设计（GLM-5.3 + Kimi K3 两路全量审查后）

> 分支 `p11/reviewfix` · worktree `..\Blueprint-Sidebar-p11-reviewfix` · 基 master `d0a4435` · 只写本文档（实现交给写任务）。
> 依据：`docs/code-review-glm-5.3.md`（GLM 8 条）+ `docs/code-review-kimi-k3.md`（F1–F12）+ `docs/blueprint-parity-modules-w11-reviewfix.md`。行号=当前 master 实测（grep 定位）。

## 0. 一页结论

两路审查结论一致：唯一真 bug 是 **viewer.html 主脚本的 async「项目一致性」家族**（loadTree 无 stale 守卫 + 各操作 await 后无项目复核），根因是独立模块（escstop/extrun）都做了守卫、主脚本反而没有——跨边界纪律没复用。修法：**P0 一个家族一次修**（loadTree 1 行守卫 + 4 个操作入口快照复核 + operate 加 skipRead）。P1/P2 为清理项（双载死代码、attributeFilter、typeof 兜底、HEAD、a11y、去重等）。

| 级别 | 条数 | 决策 |
|---|---|---|
| P0 | 6（同根） | 全修：loadTree 守卫、selectProject（分析后不动）、operate/标记/选节点/对节点说 快照复核、F3 skipRead |
| P1 | 8 | 全修（低风险清理）：F4 attributeFilter、F2 typeof、F5 双载+注释、HEAD、a11y×2、F12 hidden、F6 lastOpen、F9 保选中 |
| P2 | 4 | 修（可选低优先级）：F10 ops2 死面、F11 去重、hero 全局 click、makeSessionSync 排序 |

## 1. P0 — async 项目一致性家族（viewer.html 内联）

### 1.1 loadTree stale 守卫（核心，:564-579）
- **现状**：`loadTree(projectPath)` 的 fetch/resp.json 之后直接 `renderTree(raw, projectPath, …)`（:578），**不校验 projectPath 是否仍是当前项目**。迟到响应会把 `current.key`/画布盖回旧项目。
- **决策**：修。1 行守卫。
- **补丁**（:576 `raw` 之后、:578 `return renderTree` 之前）：
  ```js
  var raw = 树Of(data);
  if (!raw) { status('树数据形状不认识'); return false; }
  if (projectPath !== streamProject) return false;   // ← 新增：迟到响应丢弃
  return renderTree(raw, projectPath, baseName(projectPath));
  ```
- **注意**：`streamProject` 为 null（无项目）时 `projectPath !== null` 恒真 → 丢弃，正确。此守卫是「快切 A→B→A 陈旧画面 / 旧节点号发新项目」的总根修。

### 1.2 selectProject 早退条件（:615-622）——分析后**不改**
- **现状**：`if (current && current.key === path) return;`（:620）用 `current.key` 判断「是否已显示该项目」。
- **结论**：修好 §1.1 后，`current.key` 只会等于「渲染时确是当前项目」的那个项目（迟到响应被丢），故 `current.key===path` 早退**重新变正确**（已显示 path 才跳过）。F1 描述的「早退的坑」其根因在 §1.1，不在早退本身。
- **可选加固**（非必须）：把早退改为 `if (current && current.key === path && current.sig != null) return;`，或干脆去掉早退恒 `loadTree(path)`（renderTree 内 B8 sig 同值去重已挡冗余重渲染）。**默认不改**，留给写任务按最简原则定（推荐只改 §1.1）。

### 1.3 operate / 标记节点 / 选节点 / 说话提交 —— 快照项目 + await 后复核
- **现状**：四处在 `await 平台操作(...)` 之后用**当时的** `streamProject` 做 `loadTree`/`status`；`编号`/`号` 属于点击时项目。用户 fetch 在途切项目 → status 误导 + 不必要的 loadTree（错项目）。
- **决策**：修。统一「快照 + 复核」模式（照 escstop.js:135/:141 `getProject()!==项目 return`）。
- **补丁**（四处，同形）——以 operate 为例（:1105-1119）：
  ```js
  async function operate(number, action, skipRead) {
    var 项目 = streamProject;                     // ← 新增：开头快照
    if (!项目) { status('还没有项目', 'warn'); return false; }
    var key = 项目 + '|' + number;
    if (busyOps[key]) return false;
    busyOps[key] = true; 刷新操作钮();
    status('正在' + (action==='stop'?'暂停':'开始') + ' ' + number + '…', 'running');
    var 果 = await 平台操作({ 动作: action==='stop'?'暂停':'开始', 编号: number });
    delete busyOps[key]; 刷新操作钮();
    if (!果.ok) { status(果.message, 'error'); return false; }
    if (项目 !== streamProject) return true;      // ← 新增：项目切走 → 弃重读/状态
    if (!skipRead) {                              // ← F3：skipRead
      var 读好了 = await loadTree(项目);          // ← 用快照，不用当前
      if (读好了) status('已…：' + number, 'success');
    }
    return true;
  }
  ```
- **其余三处**（同模式，各自在 await 后加 `if (项目 !== streamProject) return;` 再把 loadTree 参数换成快照）：
  - 标记节点（:1120-1127）：开头 `var 项目 = streamProject;`；`await 平台操作` 后 `if (项目!==streamProject) return;`；`loadTree(项目)`。
  - 选节点（:1437-1470）：`var 项目 = streamProject;`；`await 平台操作({开对话})` 后复核；`if (刚开对话) loadTree(项目)`（postMessage 导航**不**弃——会话是真实的，照旧发）。
  - 说话提交（:1546-1566）：`var 项目 = streamProject;`；`await 平台操作({对节点说})` 后复核；`loadTree(项目)`。注意 `dlg.close()` 与 postMessage 导航在复核**之前**（话说成了就照导航），只弃「重读+状态」。

### 1.4 F3 批量 skipRead（:1130-1147 → operate :1105）
- **现状**：全部暂停/全部开始 = `Promise.all(们.map(n => operate(n.号, …)))`，每个 operate 各自再 `await loadTree` → N 条并发全树 fetch + N 次整树重渲染 + N 次 status 互相覆盖。
- **决策**：修。operate 加 `skipRead` 参（§1.3 已含）；批量入口循环发 POST 后统一 loadTree 一次。
- **补丁**：
  ```js
  async function 全部暂停() {
    var 们 = …filter(n=>n.状态==='在做');
    if (!们.length) { status('没有在跑的节点','warn'); return; }
    var 项目 = streamProject;
    status('正在暂停 ' + 们.length + ' 个在跑的节点…', 'running');
    var 果们 = await Promise.all(们.map(n => operate(String(n.号), 'stop', true)));  // skipRead=true
    if (项目 !== streamProject) return;
    var 读好了 = await loadTree(项目);                                              // 统一读一次
    var 成 = 果们.filter(Boolean).length;
    if (读好了) status(成 + '/' + 们.length + ' 个节点已发暂停', 成===们.length?'success':'warn');
  }
  // 全部开始同形（'start'、filter 没开始/停了）
  ```
- **operate 全部调用点核对**：① onToggle（:484）`operate(number, action)` 不传 skipRead（单点，保留重读）；② 全部暂停（:1134）/全部开始（:1144）传 `true`。无其它调用点。
- **注意**：operate 内的 `status('正在…')` 批量下仍会逐节点刷 N 次（快速被最后 status 覆盖），保留不改（非本缺陷面）。

## 2. P1 — 中级（低风险清理，全修）

| 条 | 位置 | 决策 | 补丁 |
|---|---|---|---|
| F4 主题观察器无 filter | viewer.html:423 | 修 | `观察者们[0].observe(parent.document.documentElement, { attributes:true, attributeFilter:['data-ds-dark-theme','class','style'] })`（对齐 :425 observer[1]）；防任意属性变动触发 getComputedStyle+13 setProperty |
| F2 canvas 手术无 typeof | index.js:125 | 修 | `body.replace(anchor, 'window.__BpView = { 台树: typeof 台树==="function" ? 台树 : undefined, 排台树: typeof 排台树==="function" ? 排台树 : undefined }; ' + anchor)`——上游改名/改 const 时不再 ReferenceError，viewer `台树可用()` 判 function 落回自动排版 |
| F5 nav 双载+注释 | client.js:114/116/120；client.js:39-41；viewer-nav.js:8-10 | 修 | 删 `injectNavModule` 整条（:120-135，defer 已覆盖）或注入前预检 `doc.querySelector('script[src$="viewer-nav.js"]')` 已存在即 return；同步订正三处「v22 未挂路由→404」注释为「v23 已挂 assets 路由」 |
| HEAD 三路由 | index.js:170-184 | 修 | `/`、`/canvas.js`、`/api/projects` 统一对 HEAD 只回 header：`/`、`/canvas.js` 改 `res.end(req.method==='HEAD' ? undefined : html/body)`；`/api/projects` 前加 `if(req.method==='HEAD'){ res.writeHead(200,{...}); res.end(); return; }`（对齐 assets :197） |
| a11y name-box | viewer.html:780-806 | 修 | 新建项目 `input` 加 `input.setAttribute('aria-label','项目名')`（或包 `<label>`） |
| a11y 收件箱行 | viewer.html:1723-1737 | 修 | 行由 clickable `div` 改 `<button type=button>`（或加 `tabindex=0` + Enter/Space keydown） |
| F12 poll 不感知 hidden | viewer.html:629 | 修 | `pollTimer = setInterval(function(){ if (streamProject && !document.hidden) loadTree(streamProject); }, POLL_MS)`（照 extrun.js:397 hidden 样板） |
| F6 lastOpen 前置 | client.js:240-250 | 修 | `lastOpen={session,at:now}` 赋值（:245）挪到 uiWorkspace 可用判定之后；不可用时只 note 不 diag、不置位，800ms 内合法重试不被误吞 |
| F9 loadProjects 保选中 | viewer.html:598-611 | 修 | 重建下拉前记录 `当前=projSel.value`（或 readLastProject），命中列表则 `projSel.value=当前`；无命中才落第一项；`createProject` 注入的 option 不被下次重建抹掉（顺带） |

## 3. P2 — 低（可选清理，修）

| 条 | 位置 | 决策 | 补丁 |
|---|---|---|---|
| F10 ops2 双口径 | viewer-ops2.js:620-634 | 修 | 删 `hooks.install`（viewer.html:463 只用 register），或注释写明长期保留理由 |
| F11 找模型/填档位重复 | viewer.html:877-900 vs 1615-1637 | 修 | 抽成 IIFE 内共享 `找模型(键)`/`填档位(优先,effortSel)`；两表单调用同一份，防 v31 LOW-1/LOW-3 二次漂移 |
| GLM#8 hero 全局 click | viewer-hero.js:256 | 修 | `document.addEventListener('click',排刷新,true)` 改为定向观察（`#bpv-hero` 自身或 MutationObserver），或至少 `if(!e.target.closest('.nbrick,.bpc'))return` 早退，收窄监听面 |
| GLM#6 makeSessionSync 排序 | client.js:165-186（for…in :172） | 修 | `for…in byId` 取首个 mainView>0 改按稳定键（`Object.keys(byId).sort()` 或按 id）遍历；多命中时 diag 一条 |

## 4. 验证方案

### 4.1 复现（修前）
- **快切 A→B→A 陈旧画面**：备 A/B 两项目（节点数/名可辨）。DevTools Network 设「Slow 3G」拖长 loadTree；控制台按序 `selectProject('A'); selectProject('B'); selectProject('A')`（或 #proj 快速点）。观测：修前 `current.key`/画布可能停在 B 而 `streamProject=A`（`window.BpvHost.getProject()` 与画面不一致）。
- **旧节点号发新项目**：项目 A 有 N0、B 也有 N0。在 A 画布点「暂停」N0 → 立即切 B。观测修前：POST body `{项目:B, 编号:'N0'}`（把 A 的号打到 B）；修后：`{项目:A, 编号:'N0'}`（快照项目）。
- **F3 风暴**：项目造 3+ 个在做节点，点「全部暂停」，Network 观测：修前 3 次 GET history（各自 loadTree）；修后 1 次。
### 4.2 修后证明
- §1.1 守卫：快切后 `getProject()` 与 `current.key` 一致、画布显示当前项目；迟到的旧响应被丢（状态栏不出现错项目读树文案）。
- §1.3 复核：操作在途切项目后，status 不写「已暂停旧号」、不多发一次 loadTree；POST 项目恒为点击时项目。
- §1.4：批量操作后 Network 恰 1 次 history GET；最终 status 成/总数正确。
- 回归：`node --check viewer.html`（若 HTML 内联脚本不可直接 check，则对 index.js/client.js 各 `node --check`）；全流程手测（启停/标记/选节点/对节点说/全部暂停/全部开始/加节点/删除/切项目）。

## 5. 风险（改主脚本的回归面）

- **面最大**：viewer.html 是内联主脚本（~1765 行），loadTree/operate/选节点 是核心链路 → 改动若漏了某个 await 点会引入新的竞态。缓解：只做「快照+复核」纯增量（开头快照 1 行 + await 后 1 行守卫 + loadTree 参数换快照），不动业务逻辑与 payload；operate 签名加参只影响 3 个已知调用点（§1.4 已核对）。
- **selectProject 早退**：本设计默认**不改**（§1.2），避免动一个「改错反而引入重复 fetch」的点；若写任务选「恒 loadTree」需自证 sig 去重仍挡冗余渲染。
- **loadTree 守卫过严**：若某合法场景依赖「迟到响应仍要渲染」（如切走又切回同一项目），`projectPath===streamProject` 时仍会渲染（切回后 path 与 streamProject 相等）——守卫只丢「当前不相等」的响应，语义安全。
- **F2 typeof 兜底**：只改注入字符串，不动锚点唯一性校验；`台树`/`排台树` 存在时行为不变（typeof 为 function → 正常注入）。
- **建议分批**：P0 一批（改 viewer.html 核心链路），P1/P2 各一批，各自独立 `node --check` + 手测，避免一次大 diff 难定位。

## 6. 取证行号索引（当前 master）

| 事实 | 位置 |
|---|---|
| loadTree / selectProject | viewer.html:564/:615 |
| 平台操作 | viewer.html:1061 |
| operate / 标记 / 全部暂停 / 全部开始 | viewer.html:1105/:1120/:1130/:1138 |
| 选节点 / 说话提交 | viewer.html:1437/:1546 |
| F4 观察器 [0]/[1] | viewer.html:423/:425 |
| F12 poll | viewer.html:629 |
| F11 找模型/填档位 两份 | viewer.html:877/:886 vs :1615-1637 |
| a11y name-box / 收件箱行 | viewer.html:780 / :1723-1737 |
| F2 canvas 手术 | index.js:125 |
| HEAD 三路由 / assets 特判 | index.js:170-184 / :197 |
| F5 nav 双载 | client.js:114/:116/:120 |
| F6 lastOpen / GLM#6 makeSessionSync | client.js:240-250 / :165-186 |
| GLM#8 hero 全局 click | viewer-hero.js:256 |
| F10 ops2 双口径 | viewer-ops2.js:620-634 |
