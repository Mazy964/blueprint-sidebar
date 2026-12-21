# P3·N 使用说明（三页 guide）设计 — docs/p3-guide-design.md

- 日期 2026-12-21；设计人 writer-ds2（t55，attempt 3）；分支 p3/guide，基线 43b8598（v35）。
- 依据：docs/blueprint-parity-modules-w3.md:11（N 使用说明 → assets/viewer-guide.js，顶栏书本图标 → 三页；后端无）、docs/blueprint-feature-parity.md:22（使用说明 上游✅ / 我们✗）、:87（P1）。
- 上游取证：github.com/wbohui123-sys/blueprint main @ 7db2fb2a（Release Blueprint 2.0.8，2026-12-15）；本机安装的 @wbohui123/blueprint-layout 2.0.10 编译产物结构相同（下述行号在本机产物中复核过）。
- 上游取证文件：`使用手册/Blueprint 三页说明书.html`（440 行，三页原件）、`blueprint/packages/layout/框架.js`、`生成.mjs`、`client.js`、`README.zh-CN.md`。
- 我们的家底（v35，viewer.html）：:301-311 header（项目下拉 + 适配/刷新/新建项目/加节点/对节点说/设档位/收件箱 七钮 + #status）、:114 的 viewer-guide.js defer 挂载点（已备，404 静默）、:226-297 的 .bpv-card / dialog.bpv-dialog / .bpv-title / .bpv-btn / .bpv-foot 既有 CSS、:1724-1725 BpvHost。**本模块纯静态：不读树、不发请求、不订阅 bpv-frame（BpvHost 在但不强造依赖）。**

## 0. 结论一页

**v1 = 顶栏最右（#status 左侧）一枚书本图标钮「使用说明」→ 页内 `<dialog>` 三页说明（纯 DOM 文本，UIA 可读）→ 上一页 / 下一页 / 页码 + ← → 键 + Esc。**

- **零共享改动**：唯一实现文件 `assets/viewer-guide.js`（挂载点 viewer.html:114 是 v35 既有行）。viewer.html / index.js / client.js / 其它 assets 一行不动，无最小接线点需要。
- **三页 = 上游三页主题的侧栏适配**：① 顶栏与项目（≙ 首页 · 项目与模板）② 画布与节点砖（≙ 画布 · 操作节点）③ 对话与成果（≙ 右栏 · 查看节点结果）。
- **文案如实**：只写 v35 基线实测能用的；每页末一条「这一版还没有」把缺口写清（§2，逐字）。
- **UIA**：同文档真实 DOM 文本 + `<dialog aria-labelledby>` + `role=status` 页播报；不搬上游的 iframe 套 iframe + SVG 截图（§1.4 / §3.4）。
- **纪律**：零网络、零定时器、零 observer、零 localStorage；单例幂等；TextContent 拼装，无 innerHTML。

| 范围 | v1 做 | v1 不做（如实） |
|---|---|---|
| 入口 | 顶栏 icon 钮（SVG 书本，aria-label=使用说明） | 上游「小 B 左侧」的位置（侧栏版没有小 B / 助理） |
| 内容 | 三页纯文本，按上游三页主题适配侧栏 | 上游的三张标注截图（SVG base64）与逐处贴图 |
| 翻阅 | 上一页 / 下一页 /「看完了 ✓」/ 页码 01–03 / ← → / Esc / 焦点返还 | 独立页的「说明书已读完→重新翻阅」与 localStorage 完成标记（上游 embedded 本身也没有） |
| 机制 | 同文档 dialog，无 iframe | 上游 sandbox=allow-scripts 的 srcDoc iframe + postMessage(close) |

## ① 上游三页原文 / 结构取证

### 1.1 入口链：说明书从哪来（全部行号实证）

1. **README 的口径** — `README.zh-CN.md:16`：「……点顶栏小 **B** 左侧的书本图标，可随时翻阅三页「使用说明」。」
2. **按钮** — `blueprint/packages/layout/框架.js:885-889`：`button.bp-user-guide-button`，`type=button`，`title=译("使用说明")`、`aria-label=译("使用说明")`、`aria-haspopup="dialog"`、`aria-expanded=guideOpen`，onClick `setGuideOpen(true)`；内嵌 22×22 SVG（`viewBox="0 0 24 24"`，fill none，stroke currentColor，strokeWidth 1.7，strokeLinecap/join round，aria-hidden）路径：
   `M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14`。
   按钮位置：顶栏右侧、助理（小 B）左边（:885 的 `guideButton` 紧挨 `BlueprintAssistantButton` :890）。
3. **dialog 壳** — `框架.js:461-477` `BlueprintUserGuideDialog`：`<dialog class="bp-user-guide-dialog" aria-label=译("使用说明")>` 内两件：× 关闭钮 `button.bp-user-guide-close`（title/aria-label=关闭，文案 `×`，`dialog.close()`）+ `<iframe name="blueprint-user-guide" title=使用说明 sandbox="allow-scripts" srcDoc=blueprintUserGuideHTML>`。useLayoutEffect `modal.showModal()`、`frame.focus()`、window message 监听 `event.source===frame.contentWindow && data.type==='blueprint:user-guide:close'` → `modal.close()`；卸载时 removeEventListener；onClose → 关并回焦按钮（:891 `setGuideOpen(false); guideButton.current?.focus()`）。
4. **壳的样式** — `框架.js:84-90`：按钮 36×36 居中（≤980px 档）；`dialog.bp-user-guide-dialog` fixed `inset:40px 0 0`、`width:100%`、`height:calc(100% - 40px)`、透明底；`::backdrop` rgba(14,18,22,.62)；× 钮 36×36，top 8 right 10；iframe 100%×100%。
5. **内嵌 HTML 从哪来** — `blueprint/packages/layout/生成.mjs:71`：`const userGuide = await readFile(new URL('../../../使用手册/Blueprint 三页说明书.html', import.meta.url), 'utf8')`；:447 缝成 `const blueprintUserGuideHTML = JSON.stringify(userGuide);` → 编译产物 `client.js:658` 巨型常量。**所以真正的三页原文在仓库根的 `使用手册/Blueprint 三页说明书.html`；node_modules 的 `client.js:658` 只是转义后的巨型 JSON 字符串（grep「使用说明」命中的是按钮 title/字典行 :2430 与 :3003/:3415，不是三页正文；正文页名在 <title>Blueprint · 三页图解</title> 与 data-title 里）。**
6. **别被同名 grep 骗** — `工具栏.js:62` / `client.js:7127` 的 `tab.kind === "guide"` 是 DSH 工作区页签、与这份说明书无关；`blueprint/plugins/system-guide/PLUGIN.md` 是节点系统提示词插件（节点前 20-system-guide），也不是本说明书。

### 1.2 三页原文（data-title / desc / 标注逐字）

`使用手册/Blueprint 三页说明书.html` 三个 `<section class="sheet" data-title=…>`，每页是一张标注过的截图（SVG + 内嵌 PNG base64：home-screen / canvas-screen / tabs-screen）+ role=img 的 aria-label + `<desc>`：

| # | data-title（:68 / :138 / :235） | aria-label | desc |
|---|---|---|---|
| 1 | 首页 · 项目与模板 | 从首页开始 | 「顶栏的 Blueprint 标志返回首页，「切到 dsh」切换到 dsh 界面，「项目列表」打开或切换项目。最近可以继续项目或新建空白页。模板用已有的节点结构开新项目。首页中央可以输入目标，点击向上箭头开始。顶栏小 B 打开助理。右上角大 B 展开或收起系统设置。」（:70） |
| 2 | 画布 · 操作节点 | 读懂节点卡，操作节点 | 「卡顶显示类型和编号，中间是名称，底部是任务说明和状态。绿色对勾与「交了」表示已交付。卡片可以拖动。旗子循环切换黄、红和无标记。开工前可换类型。其余图标依次可删除、重置、启动或暂停，卡外加号添加子节点。」（:140） |
| 3 | 右栏 · 查看节点结果 | 右侧页签的位置与用途 | 「在画布上选中节点，右边的对话可以看回复，文件廊可以找成品。左上工具栏可批量启停节点、调整项目模型和思考强度、切换排列方向、查看当前运行列表。右侧十个页签从上到下依次标注。」（:237） |

**三页的标注原文（逐条，:96-104 / :171-181 / :250-300）**

- **第 1 页**：`Blueprint 助理` — 点顶栏小 B，向助理提问。`系统设置` — 点大 B 配置 API、助手和技能，再点收起。`返回首页` / `切换到 dsh 界面` / `打开或切换项目`。`最近` — 继续项目，或新建空白页。铅笔改名，垃圾桶删除。`模板` — 选一个模板，沿用它的节点开新项目。`写下目标，点 ↑ 开始`。
- **第 2 页**：`类型与编号` — AGENT 是通用节点，N2 是编号。`节点名称` — 点卡片，打开对话。`运行状态` — 绿色 ✓ 和「交了」都表示已交付。`移动` — 拖动卡片，在虚线位置松手。`任务说明` — 这里写着节点要做的事。`颜色标记` — 点小旗切换黄、红、无标记。`换类型` — 开工前可用。`删除` — 核对要删除的节点后确认。`启动／暂停` — 只控制这个节点。`添加子节点` — 点「＋」，选择要接上的节点。`重置` — 点回转箭头，再选「重置」。旧版保留。
- **第 3 页 · 工具条**：`全部启停` — 启动未开始或已停的节点 / 停止正在运行的节点；`项目模型` — 选模型和思考强度 / Low 表示低强度；`排列方向` — 切换横排、竖排；`LIVE` — 正在运行的节点数 / 点开查看列表。
- **第 3 页 · 右栏十页签（自上而下）**：`对话` 发消息，看节点的回复 · `节点信息` 看节点的分工和进度 · `文件廊` 找成品和用过的素材 · `轨迹` 回看节点执行过的步骤 · `插槽` 看节点装了哪些插件 · `Skill` 查看和管理技能 · `自定义节点` 制作可复用的节点 · `Agent 选择` 设置可用的 AI 助手 · `API` 连接对话、图像等服务 · `软件` 查看或安装本机工具。另有 `点选节点` — 它的对话和文件会在右侧打开。`看成品，点「打开」`。

### 1.3 翻阅行为（脚本 :378-438 逐条）

- 状态：`page=0`；`show(index)`：`.sheet` 互斥 `hidden`、`[data-heading]` 取 `data-title`、`[data-count]` = `'0'+(index+1)+' / 03'`、`#status`（`span.sr role=status aria-live=polite`）= `'第 '+(index+1)+' 页，共三页。'+heading`、`previous.disabled = index===0`、`next.textContent = index===2 ? '看完了 ✓' : '下一页 →'`、`next.title = index===2 ? '看完并关闭说明书' : '下一页'`。首屏 `previous` 带 `disabled`、文案 `← 上一页`；`next` 文案 `下一页 →`（:367-370）。
- 事件：上一页 `page>0 → show(page-1)`；下一页 `page<2 → show(page+1)`，否则（embedded）`postMessage({type:'blueprint:user-guide:close'}, '*')`；embedded 的 Escape 同 postMessage 关；`ArrowRight/ArrowLeft` 翻页（带 alt/meta/ctrl/shift 修饰则忽略）；`again` 只用于独立页。
- 独立打开（非 embedded）：有 localStorage `blueprint-quick-manual-completed`（读完置 yes，二次打开直接看 finished 页 →「说明书已读完」+「重新翻阅」）。**embedded 时不读不写 localStorage、不置完成标记、不看 finished 页**（:382-383 / :416-421）。
- 重开回第 1 页（`openBook()` → `show(0)`）。导航容器 `nav.pager aria-label="翻阅说明书"`。

### 1.4 上游形态 vs 侧栏版（为什么不能照搬）

| 面 | 上游 | 侧栏版（我们） |
|---|---|---|
| 壳 | 顶层 dialog + iframe srcDoc（隔离样式/沙箱） | 我们本来就在 DSH 侧栏 iframe 里；再套 iframe 会把 UIA 文档树再隔一层，且主题令牌（--dsw-alias-* 镜像）传不进去 → **同文档 dialog，直出 DOM** |
| 内容 | 三张带标注的 2780×1740 截图（SVG，内嵌 PNG base64，横向+纵向两套） | 侧栏没有这些坐标/画面（无助理 B、无十页签整排、无左窗）→ **三页文字条目**，UIA 可读，窄宽可换行 |
| 尺寸 | dialog 占满（inset:40px 0 0），iframe 100% | 居中卡片：`width:min(520px, calc(100vw - 24px))`，`max-height` 受视口限，内部可滚（侧栏宽 609px 实测，窄到 360 仍可读） |
| 入口位 | 顶栏右侧、小 B 左边 | 顶栏按钮行最右（收件箱之后、#status 之前）；只有书本图标（30×28）不加宽，跟我们 28px 高的 header 钮对齐 |
| 关闭 | 壳层 × 钮（在 iframe 外）+ Esc（iframe 内 postMessage）→ 父层 close → 回焦按钮 | 卡片头 × 钮（同文档）+ Esc（原生 dialog cancel）+ 回焦按钮；同样有「看完了 ✓」收尾 |
| 完成态 | 独立页才记 localStorage | 永不记；重开永远第 1 页（= 上游 embedded 行为） |

## ② 侧栏版文案（3 页，逐字；实现时照抄）

规则：**只写 v35 基线能用/真实存在的**；每页末尾一条「这一版还没有」把缺口写明；不出现上游有而我们没有的按钮名（不制造哑按钮联想）。文案基线 = v35（43b8598）；同行 Wave3 的 K/L/M（横竖切换 / 蓝图切换下拉 / 模板）在本基线尚未合并，故列在「还没有」，合并后如需改词由队长裁（改词只动 PAGES 常量）。

### 第 1 页 · `顶栏与项目`（folio `01 / 03`）

- 最左的项目下拉：换一个蓝图项目。
- 「新建项目」填名字建一个；「刷新」重读树；「适配」把全图放回视野。
- 还没有节点时，画布中间出现首页卡：点「加第一个节点」开始，或点「最近」的项目卡换一张。
- 最右的书本钮就是这份「使用说明」，随时可再翻。
- **这一版还没有：** 模板、横竖切换、蓝图切换下拉（搜索 / 重命名 / 删除 / 继承项目）。

### 第 2 页 · `画布与节点砖`（folio `02 / 03`）

- 砖顶是类型与编号，中间是名字，下面是任务说明与状态；绿色 ✓ 和「交了」都表示已交付。
- 点卡片 → 进它的对话（在 DSH 的会话里看回复与交付）。
- 砖上小钮：启动／暂停只控这个节点；旗子循环 无→黄→红；删除要核对（移入回收站）；版本可看可切；换类型（普通⇄专家）。
- 拖动卡片：拖到卡上＝接在它下面；拖到同层缝＝排先后；拖到空白＝成根。
- 「＋」在卡下加子节点、根排尾加一个根、空图中央加第一个；都打开「加节点」表单（名字、关键信息、上一层、模型、档位、类型／大师）。
- 图纸上方的「全部启动／全部停止」一次启停整棵树。
- **这一版还没有：** 上游的「重置」钮、插槽、子树折叠、继承上下文、外部 run 页。

### 第 3 页 · `对话与成果`（folio `03 / 03`）

- 点节点砖＝在 DSH 会话里看它的回复和交付；「对节点说」补一句话：在跑就插进这一轮，停着就开一轮。
- 「设档位」给节点选模型与思考强度。
- 收件箱：总管卡左侧「等你 N 件」，点一行进那个节点的对话；顶栏「收件箱」看只读清单。
- 有节点问你就点右下「N 件待答」角标作答；有分工方案待定，灰卡上的审核条可取「确认 / 改 / 不要 / ＋新增节点」。
- 左下「🗂 文件廊」：16:9 卡片看节点产出，能预览、打开、定位。
- **这一版还没有：** 上游右栏十页签整排（轨迹 / 插槽 / Skill / 自定义节点 / Agent 选择 / API / 软件…）、media 页、外部 run 页、9 个插件。

（以上为 v1 定稿文案。每页另有固定页眉：`使用说明`（dialog 标题）+ 页名（页内 h3）+ `NN / 03`；页播报 `第 N 页，共三页 · {页名}`。§2 条目即 UIA 应读到的正文；`**…**` 只是文档加粗，落地为普通文本。）

## ③ dialog 结构与行为（assets/viewer-guide.js，window.BpvGuide）

### 3.1 模块骨架与入口

```js
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvGuide) return;                       /* 幂等：重复加载只认第一份 */
  if (document.getElementById('bpv-guide-open')) return;
  try {
    var PAGES = [ /* §2 三页：{ 名, 条们:[...], 缺口:'这一版还没有：…' } */ ];
    /* 注入 <style id="bpv-guide-style">（§3.5）；建 button#bpv-guide-open（§3.2）插 header；
       openGuide()/closeGuide()；window.BpvGuide = { 版本:'guide-v1', open, close, state } */
  } catch (e) { try { console.warn('[bpv-guide] 初始化失败：', (e && e.message) || e); } catch (_) {} }
})();
```

- 挂载点 `viewer.html:114`（defer，404 静默）已存在。模块在 `header` 上 `insertBefore(btn, document.getElementById('status'))`：失败（无 header / 无 #status）→ no-op（不半挂）。
- **不依赖 BpvHost**：静态内容不读树、不发请求、不订阅 bpv-frame。即使主脚本部分缺席，入口仍可用。BpvHost 的五个接口本模块一个也不用（不硬造依赖）。
- 对外面：`window.BpvGuide = { 版本:'guide-v1', open: openGuide, close: closeGuide, state: function(){ return { open: !!(dlg && dlg.open), page: page }; } }`。open/close 幂等；state 供验证读。

### 3.2 入口钮（DOM 逐字，UIA Name = aria-label）

```html
<button id="bpv-guide-open" class="bpv-guide-open" type="button"
        aria-label="使用说明" title="使用说明（三页）"
        aria-haspopup="dialog" aria-expanded="false">
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
       stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"
       aria-hidden="true" focusable="false">
    <path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"></path>
  </svg>
</button>
```

- 图标路径 = 上游原样（§1.1-2）；按钮本体**只有图标**（不加可见字）：顶栏已 7 钮 + 项目下拉，侧栏 609px 宽实测挤；icon-only 只加 30px（+8px gap）。UIA 由 aria-label 得名「使用说明」。
- 样式：`header button` 既有 pill 样式（viewer.html:124-133）自动生效；再加 `.bpv-guide-open{box-sizing:border-box;width:30px;min-width:30px;height:28px;padding:0;flex:none}`；hover/focus-visible 沿用 header button 规则；`aria-expanded=true` 时同 hover 底（即可见开合态）。
- 位置：`header.insertBefore(btn, status)` → 收件箱之后、#status 之前（顶栏按钮行最右）。#status 仍 `margin-left:auto`；不挪动任何既有节点。
- 点击：已开 → no-op；否则 openGuide()。每次 open 前 `aria-expanded` 设 true；close 时回 false 并回焦本钮。

### 3.3 dialog DOM（三个页 section，仅当前页可见）

```html
<dialog id="bpv-guide-dialog" class="bpv-dialog bpv-guide" aria-labelledby="bpv-guide-title" tabindex="-1">
  <div class="bpv-card bpv-guide-card">
    <div class="bpv-guide-head">
      <span class="bpv-guide-folio" id="bpv-guide-folio">01 / 03</span>
      <h2 class="bpv-title" id="bpv-guide-title">使用说明</h2>
      <button type="button" class="bpv-btn bpv-guide-close" aria-label="关闭使用说明" title="关闭（Esc）">×</button>
    </div>
    <p class="bpv-guide-sr" id="bpv-guide-status" role="status" aria-live="polite">第 1 页，共三页 · 顶栏与项目</p>
    <section class="bpv-guide-page" data-page="1">
      <h3 class="bpv-guide-h">顶栏与项目</h3>
      <ul class="bpv-guide-list"><li>…</li>…</ul>
      <p class="bpv-guide-gap"><b>这一版还没有：</b>模板、横竖切换、…</p>
    </section>
    <section class="bpv-guide-page" data-page="2" hidden> … </section>
    <section class="bpv-guide-page" data-page="3" hidden> … </section>
    <div class="bpv-guide-foot">
      <button type="button" class="bpv-btn bpv-guide-prev" id="bpv-guide-prev" disabled>← 上一页</button>
      <button type="button" class="bpv-btn bpv-btn-primary bpv-guide-next" id="bpv-guide-next">下一页 →</button>
    </div>
  </div>
</dialog>
```

- **只有这 3 个 section**，其余内容都在 §2 的 li 里：每页 h3 = 页名；li = 文案；最后一条缺口 = `.bpv-guide-gap` 的段落（`<b>这一版还没有：</b>` 加粗，后面接文字）。
- 所有文字用 `document.createElement` + `textContent` 拼（不 innerHTML；文案是静态常量，仍守 XSS 红线）。
- 状态机 `page`（0/1/2）与 `show(n)`：三 section 互斥 `hidden`；folio=`'0'+(n+1)+' / 03'`；`#bpv-guide-status`=`'第 '+(n+1)+' 页，共三页 · '+PAGES[n].名`；prev.disabled=(n===0)；next.textContent=(n===2?'看完了 ✓':'下一页 →')；next.title=(n===2?'看完并关闭说明书':'下一页')；`data-page` 与 `aria-label` 仅辅助。**不写 localStorage**（重开回第 1 页）；无 finished 页（= 上游 embedded 行为）。
- 事件：next click → n<2 ? show(n+1) : closeGuide()；prev click → n>0 && show(n-1)；close 钮 → closeGuide()；dialog `cancel`（Esc）走原生关闭 → close 事件统一收尾；`dialog.addEventListener('keydown')`：无修饰的 ArrowRight/ArrowLeft → 下/上一页（边界忽略；命中才 preventDefault）；点 backdrop（`event.target===dialog`）→ closeGuide()。
- 焦点：`dlg.showModal()`（原生 modal、inert 背景、焦点困在卡片）；随后 `dlg.focus()`（tabindex=-1），屏读从 dialog 名开始；Tab 序 = 关闭使用说明 → 上一页（disabled 跳过） → 下一页 → 循环。若 prev 变 disabled 时焦点在 prev（n=1→0）→ `next.focus()`（上游 :400 同款）。关闭后 `dlg.remove()`、引用置 null、`aria-expanded=false`、`openBtn.focus()`。
- 关闭即移除 DOM（不留 hidden dialog）：UIA 里干净、下次 open 重建、无状态残留。同一时刻最多一个 dialog（openGuide 里 `if (dlg) return`）。
- 重开：始终 show(0)（页 1）。

### 3.4 UIA 可读文本（这是验收的读面）

| UIA 元素 | 期望 Name / 文本 | 何时在树 |
|---|---|---|
| Button | `使用说明`（aria-label；title 作 helpText） | 始终 |
| Dialog（modal） | `使用说明`（aria-labelledby → h2） | 打开时 |
| Heading / Text | `使用说明`（h2）、`顶栏与项目`（h3）、§2 该页每条 li 全文、`这一版还没有：…` | 当前页 |
| Text | `01 / 03`（folio，随页变）、`第 N 页，共三页 · {页名}`（role=status aria-live） | 打开时 |
| Button | `关闭使用说明`（×，title 关闭（Esc）） | 打开时 |
| Button | `← 上一页`（第 1 页 disabled）、`下一页 →` / `看完了 ✓` | 打开时 |

- 文案全在 **真实 DOM 文本节点**（不是 canvas、不是 aria-hidden SVG、不是图片；SVG 图标 aria-hidden）。
- 非当前页有 `hidden` 属性 → 不进 UIA 树（盲验应只见当前页正文）。
- `role=status aria-live=polite` 的播报文字随翻页更新（读屏即时念）；可见页码是 folio。
- 若系统 UIA 只给 Text 片段（无 Heading 角色），按文本子串匹配即可：§2 每页首条 + 缺口句都各含一页独有的关键词（如 第1页「模板、横竖切换」/ 第2页「砖顶是类型与编号」/ 第3页「N 件待答」）。

### 3.5 样式（只新增 .bpv-guide-*，复用既有令牌）

- 复用 viewer.html 已有：`.bpv-card`（卡片 glass 边 15px 圆角）、`dialog.bpv-dialog`（无边框 + ::backdrop rgba(0,0,0,.45)）、`.bpv-title`、`.bpv-btn`（pill）、`.bpv-btn-primary`。
- 新增：`.bpv-guide{width:min(520px,calc(100vw - 24px));margin:auto;max-height:calc(100vh - 32px)}`；`.bpv-guide-card{padding:16px 18px;gap:12px;overflow:auto;max-height:calc(100vh - 32px)}`；`.bpv-guide-head{display:flex;align-items:center;gap:10px}`（folio 等宽 11px accent 色，h2 flex:1，关闭钮 24×24 圆角）；`.bpv-guide-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`；`.bpv-guide-h{margin:0;font-size:15px;font-weight:660}`；`.bpv-guide-list{margin:6px 0 0;padding-left:1.15em;display:flex;flex-direction:column;gap:6px;font-size:12.5px;line-height:1.65;color:var(--dsw-alias-label-secondary,#a7adb8)}`；`.bpv-guide-gap{margin:10px 0 0;padding-top:9px;border-top:1px dashed var(--at-border-subtle);font-size:12px;color:var(--dsw-alias-label-tertiary,#8a8f98)}`；`.bpv-guide-foot{display:flex;justify-content:flex-end;gap:8px}`；`dialog.bpv-guide:focus{outline:none}`。
- 颜色一律 var(--at-*, 回退) / var(--dsw-alias-label-*, 回退) → 深浅主题随镜像令牌（与既有 `bpv-*` 一致）。无新主题机制。
- 窄窗：卡片 `width min(520px, 100vw-24px)`、列表自然换行；`overflow:auto` 保底；无横向滚动条。

### 3.6 资源与冲突面

| 面 | 处理 |
|---|---|
| 网络 | **零** fetch/XHR/WebSocket/EventSource；不依赖 BpvHost。Network 面板开合翻页全 0 请求 |
| 定时器/观察器 | **零** setInterval/setTimeout/rAF/MutationObserver/IntersectionObserver |
| 存储 | 零 localStorage/sessionStorage/cookie |
| 监听器 | 只 1 个 button click + 每次 dialog 内自己的 click/keydown（随 dialog 删除）；无 document/window 常驻监听 |
| 幂等 | `window.BpvGuide` + `#bpv-guide-open` 双保险；重复注入不增钮/不增样式 |
| 顶栏宽度 | 30px icon-only + `flex:none`；不加文字不折行（header 高不增，既有 37px）；不隐藏不替换既有钮 |
| 与同批模块 | 谁再 insertBefore(#status) 也只在它旁边多一枚（按加载序）；本模块不假设唯一，也不取现有元素 |
| 其他 dialog | 原生 showModal 顶层叠放；打开时背景 inert；关闭即 remove，不抢别的 dialog |
| 无障碍 | dialog labelled；焦点进 dialog；Tab 循环；Esc 关；按钮有 Name；翻页 aria-live 播报 |
| 语言/编码 | UTF-8 中文原文；`lang=zh` 既有 |

## ④ 验收判据 N1–N5（预注册冻结）+ 盲验

**判据跑前冻结；跑后不改口径。不符的数据如实记 findings。**

| # | 判据 | PASS 线 |
|---|---|---|
| **N1** | **入口唯一** | reload 后 header 内 `button#bpv-guide-open` 恰 1 枚，UIA Name=`使用说明`，`aria-haspopup=dialog`、`aria-expanded=false`；无可见文字、SVG `aria-hidden=true`（30×28）；点它 → `dialog#bpv-guide-dialog` 出现（open），`aria-expanded=true`；未打开时 DOM 无该 dialog；连续点/再调 `BpvGuide.open()` 仍只 1 个 dialog |
| **N2** | **三页内容与页码** | 打开停在第 1 页：可见 `01 / 03`、h3 `顶栏与项目`、§2 第 1 页每条文本 + 缺口句，逐字一致（空白折叠后比对）；点「下一页 →」→ `02 / 03`/`画布与节点砖`/第 2 页全文；再点 → `03 / 03`/`对话与成果`/第 3 页全文；任一时刻 UIA 只见 1 页正文（另两 section `hidden` 不在树）；三页均有「这一版还没有：」句 |
| **N3** | **翻阅状态机** | 第 1 页「← 上一页」disabled，点无效果；1→2→3 经「下一页 →」；第 3 页按钮文案变 `看完了 ✓`、title=`看完并关闭说明书`，点它 → dialog 关闭（open=false，DOM 移除）；2→1 经「← 上一页」；首页再点上一页不越界；末页再点下一页不越界（关闭而非 4/03）；重新打开回第 1 页；`ArrowRight`/`ArrowLeft` 等效翻页（带 ctrl/alt/meta/shift 不翻）；Esc 关闭；关闭后 activeElement=`#bpv-guide-open` |
| **N4** | **UIA 可读** | modal Dialog 的 Name=`使用说明`；标题/正文/缺口句各为可读 Text 或 Heading（按文本子串能命中）；按钮 Name：`关闭使用说明`、`← 上一页`、`下一页 →`/`看完了 ✓`；`#bpv-guide-status` 文本=`第 N 页，共三页 · {页名}` 且随页更新（role=status aria-live=polite）；焦点落在 dialog 内，Tab 依次 关闭→上一页(第1页跳过 disabled)→下一页 不逃出 dialog；无 console error / 未捕获 rejection |
| **N5** | **纪律与无回归** | `node --check assets/viewer-guide.js` exit 0；源码 grep 零 `fetch(`/`XMLHttpRequest`/`EventSource`/`WebSocket`/`setInterval`/`setTimeout`/`MutationObserver`/`requestAnimationFrame`/`localStorage`（注释不算）；打开-翻页-关闭全过程 Network 0 请求；`git diff --name-only 43b8598..p3/guide` 只 `docs/p3-guide-design.md`（设计轮）/ 实现轮只多 `assets/viewer-guide.js`；既有七钮 + 项目下拉逐个 Invoke/change 行为不变（点开各自的表单/面板，status 不被本模块写 error）；窄到 360px 宽：书钮仍可 Invoke、未遮挡、header 高不增、无横向滚动条 |

### 盲验姿势（独立验证人，只据部署页面 + 本表）

1. **前置**：部署含 `assets/viewer-guide.js` 的 viewer（合并/部署后；设计轮无部署，验收只做静态面：node --check + grep + diff）。刷新侧栏 iframe（或重启 DSH）。
2. **只看 UIA**：在 UIA 文档树（iframe 内文档；若 `visibilityState=hidden` 不暴露文档树，先把 DSH 窗口置前 / 从应用菜单打开 devtools 或复用既有顶层 eval 通道）里找 Button `使用说明` → Invoke → 读 Dialog 的 Children：按表核 N1–N4 的 Name/文本（文本子串比对、空白归一）。**不要从源码注释里抄文案**：文案只以本档 §2 为预期。
3. **翻页**：依次 Invoke `下一页 →`×2、`← 上一页`、`下一页 →`、`看完了 ✓`；每步读 folio、h3、status 文本 + 截图差分（正文区域像素变化；dialog 外不动）。再 Invoke 书钮，确认停在第 1 页。键盘：点进 dialog 后 `ArrowRight`→2、`ArrowLeft`→1、`Esc`→关。
4. **Network / console**：开 DevTools Network（或 DevTools 的 request 计数）全程 0 请求；console 无 error。辅助（非主判）：`BpvGuide.state()` → `{open,page}`；`document.querySelectorAll('#bpv-guide-dialog .bpv-guide-page:not([hidden])').length===1`；`document.querySelectorAll('#bpv-guide-open').length===1`。
5. **反例探针**：① 连点书钮/键盘 Enter 重复 → 仍一副本；② 连点 下一页 快于渲染 → 不越 3 页、不 4/03；③ 开着别的 modal（如收件箱）时书钮被 modal 背景 inert（预期：不能点，不是 bug）；④ 缩放窗口宽到 ~360：书钮、翻页钮仍 Invoke；⑤ 关后重开必 1 页（无 localStorage 记忆）。
6. **如实性抽查**：§2 每页「这一版还没有」的每一项，对 v35 的 `assets/` 目录与 viewer.html 抽查是否真无（如未出现 viewer-template/viewer-direction/viewer-switcher 的已合并实现、viewer.html 无 onOpenPlugins/重置回调）；若同批模块已合并导致文案过时 → **如实记 finding**（不是改判据；文案基线声明见 §2 与 §7）。
7. **现场还原**：逐个关掉 dialog（Esc）、还原窗口大小；不写库、不改数据（模块本身零写）。

## ⑤ 落地清单

| 项 | 内容 |
|---|---|
| 新文件（实现轮） | `assets/viewer-guide.js`（唯一交付物；挂载点 viewer.html:114 既有） |
| 改 | 无（0 行共享改动）。**最小接线点：不需要**（v35 挂载点 + 既有 `.bpv-*` CSS + header 已在）。 |
| 自验（writer→executor） | `node --check assets/viewer-guide.js`；内联/VM 冒烟（PAGES 3 页 / show 状态机边界 / prev disabled / 第 3 页收尾 / 重开回 1 页）；静态 grep 纪律（§④N5）；提交后 diff --name-only 只 2 档 |
| 运行验（合并部署后） | 按 §④ 盲验 N1–N5，产出 docs/p3-guide-verify.md |
| 留档（v1 不做） | 上游同款标注截图；独立「读完」页与完成记忆；上游的「小 B 左侧」位；多语言；动态能力探活（文案静态 = v35 基线） |

## ⑥ 与其他 Wave3 模块的边界（为什么无冲突）

- K 方向切换：改画布工具条/排台树，不动 header 我们这一枚钮。
- L 蓝图切换下拉：改的是最左的项目下拉区，不动 button 行。
- M 模板：改的是加节点表单内部（加模板行），不动 header。
- 若它们也往 header 尾部 `insertBefore(#status)` 插钮：各自独立节点，按 defer 加载顺序并排（不删不改别人）；本模块不假设自己「唯一新增」。

## ⑦ 设计边界声明 / 已知取舍

- 取证为**源码对照**（上游 GitHub main @7db2fb2a 浅克隆 + 本机已装 blueprint-layout 2.0.10 编译产物 + 本仓库 v35）；未在运行中的 DSH 里做任何点击、未发任何 studio 请求；未改库。
- 取舍 1：**不用 iframe**（上游 srcDoc iframe → 同文档 dialog），为了 UIA 可读 + 继承镜像令牌；上游的截图页无法照搬（侧栏没有那些画面）。
- 取舍 2：**文案静态、基线 v35**。K/L/M 合并后「还没有」三词可能变旧——这是有意的如实快照；改词只动 `PAGES` 常量一处，交队长裁。
- 取舍 3：**入口 icon-only**（无「说明」二字）。UIA Name=使用说明；如审查要求可见文字，可加 `<span class="bpv-guide-label">说明</span>`（宽 +28px，609px 实测顶栏已挤 → 默认不加）。
- 取舍 4：**不记完成**（不写 localStorage）——与上游 embedded 同款，重开回第 1 页。
- 未定项：无（无依赖外部条件即无法落地的点）。
