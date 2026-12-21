# P5·T media 页机械验证（p6-media-verify，t106）

- 执行：t106 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p6-media`，分支 `p6/media`，尖 `e61b8c639d6876e938453d966905e9ed937e2177`（t102 review）；基线/分叉 `b6a5143`（v37）。
- 范围：机械验证（不改代码）——`node --check` ×2、viewer.html 两段内联 script 编译、文件所有权、设计 T1–T5 静态侧（独立静态断言 + DOM 桩行为实跑）、资源纪律 grep。真实浏览器/UIA/真实网络未跑，本轮不声称。
- 本轮唯一产物 = 本报告（commit 到 `p6/media`，仅 docs 新增）；未改任何源码、未起服务、未动现场。

## 0. 结论一页

**PASS（机械面全过；T1–T5 逐条对位成立）**

- 语法：`node --check assets/viewer-media.js` 两轮 exit 0；viewer.html 两段内联 script 抽出后各 `node --check` exit 0（5478 chars / 96 行、68267 chars / 1328 行；OK 2/2）。
- 所有权：`b6a5143..e61b8c6` = A `assets/viewer-media.js` (355/0)、A `docs/p6-media-design.md` (125/0)、A `docs/p6-media-review.md` (54/0)；**零共享改动**——viewer.html / index.js / client.js / package.json / 其它 assets 零 diff；挂载行 `viewer.html:120` 与 v37 逐字相同、全文件恰 1 处；`git diff --check` exit 0；写报告前 worktree clean。
- T1–T5：静态 + 行为断言逐条成立（§3）。单钮「媒体」插 #status 前；dialog 两页签（大师/技能）+ 刷新 + ×；开页=恰 1 GET masters；切技能=恰 1 GET skills（有项目带 `?项目=`、无项目省略 `?`）；点技能行=恰 1 GET skills/body → `<pre>` 原文；Esc/×/API close/pagehide 关即删、重开回大师页；三重 stale（关 dialog/换项目/切页签）不写 DOM；错误原文进 msg + `host.status(error)`；幂等、无项目可开。
- 独立断言脚本 2 套共 **161 项全过**（static 71 + DOM 桩 90；%TEMP%，未入库，exit 0 ×2）；内联编译 OK 2/2。
- 资源纪律：剥注释后禁型全 0（innerHTML/setInterval/setTimeout/EventSource/WebSocket/MutationObserver/rAF/XMLHttpRequest/sendBeacon/存储…）；`fetch(` 静态恰 1 调用；DOM 桩全程 34 次 fetch 全走 masters / skills / skills·body 三端点，opts 恒 `{credentials:'same-origin', cache:'no-store'}`、无 method（全 GET）、0 写；无 POST / 平台操作。
- findings：0 阻断。非阻断注记 3 条（§6，含 t80 的 1 条 LOW 设计档取证笔误）。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-media.js`（第 1 轮 / 第 2 轮） | exit 0 ×2 |
| viewer.html 内联 script 抽取 | 2 块（5478 chars / 96 行；68267 chars / 1328 行）；全文件 24 个 `<script` = 2 内联 + 22 外链 |
| 两段内联 `node --check` | exit 0 ×2（OK 2/2） |
| `git diff --check b6a5143..HEAD` | exit 0（无 whitespace 告警） |
| `git status --porcelain`（写报告前） | 空 |
| diff 形状 | 3 个新增档（新文件无 hunk）；既有文件零改动 |

## 2. 文件所有权（验证对象 e61b8c6；写报告前）

`git diff --name-status b6a5143..HEAD` + `--numstat`：

    A  assets/viewer-media.js   355/0
    A  docs/p6-media-design.md  125/0
    A  docs/p6-media-review.md   54/0

- `git diff --name-only b6a5143..HEAD -- assets` → 恰 `assets/viewer-media.js`（纯新增）；其它 assets 零 diff。
- `-- viewer.html index.js client.js package.json install.ps1 README.md CHANGELOG.md` → 空；**viewer.html 完全未动**（挂载点 v37 既有）。
- commit 分解：`dfeb4cc` 仅 docs/p6-media-design.md；`734bb7d` 仅 assets/viewer-media.js；`e61b8c6` 仅 docs/p6-media-review.md。
- 挂载：viewer.html:120 = `<script defer src="/blueprint-view/assets/viewer-media.js" onerror="/* P5 模块未合并：静默 */"></script>`，与 b6a5143:120 逐字相同，全文件恰 1 处。
- 模块对既有页面的触点（静态）：`document.getElementById` 仅 `bpv-media-style`（自建）与 `status`（入口插入锚）；`querySelector` 仅 dialog 内 `#bpv-media-skill-detail` 与 `header` 降级；不改既有控件。

## 3. T1–T5 逐条对位（设计 §5 原文判据）

| # | PASS 线（摘要） | 本轮机械证据 | 判定 |
|---|---|---|---|
| T1 | 入口 / 开页 / 幂等 | 静态：`button#bpv-media-entry.bpv-media-entry` 文案「媒体」+ title 逐字（viewer-media.js:336-339），`st.parentNode.insertBefore(btn, st)` 插 #status 前（:340），click→开（:339）。DOM 桩：header 既有 8 控件 + #status 顺序保留、入口恰在 #status 前一格；1 style#bpv-media-style、1 pagehide once；点击→`dialog#bpv-media-dialog`（标题媒体、页签 大师/技能 aria-pressed、刷新、×、msg role=status aria-live=polite、body），焦点落大师页签；× 关→自删；Esc（close 事件）→自删；再点重开（新 dialog，回大师页、+1 masters GET）；`BpvMedia.open('skills')`/`open('master')`/`close()`/`refresh()` 皆通；无项目可开（masters 无项目依赖、skills 省略 `?`）；双载幂等（同 export、1 钮、1 style、1 pagehide）；BpvHost 缺席 no-op。 | PASS |
| T2 | 大师页只读 | 静态：`端点.大师='/studio/api/masters'`、读 `value.大师们`、字段 `名/一句/技能们/Agent/模型`（含 `模型字` 的 object/string 两形）。DOM 桩：打开→**恰 1 次** GET masters，opts `{credentials:'same-origin',cache:'no-store'}` 无 method；2 行：大师A 呈 名/一句/`技能：skill-a、skill-b`/`Agent：agent-a`/`模型：prov/m1 · high`，大师B 呈 技能：— / 无 Agent 标 / 模型 string-model；同页签再点 0 GET；刷新 +1 GET；空列表→「还没有大师。」；`ok:false` message「没授权」→ `#bpv-media-msg` 原文 + data-tone=error + `host.status('没授权','error')` + 正文「读取失败：没授权」；缺 大师们→「大师们 缺失或不是数组」。0 写。 | PASS |
| T3 | 技能页只读 + 正文 | 静态：skills URL = `端点.技能 + (项目 ? '?'+URLSearchParams({项目}) : '')`；点行→`端点.正文` q 名/文件(若有)/项目(若有)；`开` 徽章由 `x.开===true` 定；`文` 入 `<pre>#bpv-media-skill-pre` textContent。DOM 桩：切技能→恰 1 GET `/studio/api/skills?项目=P1`（URLSearchParams 精确）；2 行（技能甲：名/说/来源：dsh/插件：plugA/可改/徽章 开 + dot is-on；技能乙：来源：本项目/无插件标/不可改/徽章 关）；同页签再点 0 GET；点行甲→+1 GET body（名=技能甲、文件=/x/SKILL.md、项目=P1，3 参）→ `<pre>` textContent 逐字 `# alpha 正文 <b>不是HTML</b>`（`<b>` 不被解析）+ h4 名；点行乙→ body 名=技能乙/文件=/y/SKILL.md；无项目时 skills URL 恰 `/studio/api/skills`（无 `?`）、body 仅 名+文件（无 项目）；正文 `ok:false`「正文没了」→ msg+status error + 详情「读正文失败：正文没了」；HTTP 500 非 JSON→「HTTP 500」；fetch reject→原文进 msg+status；恢复后重渲染正常。0 轮询（0 timer 静态）。 | PASS |
| T4 | XSS / 资源 / 无泄漏 | 资源计数 §5：剥注释禁型全 0；`fetch(` 恰 1 调用（:55）、静态仅 3 个 `/studio/api/` 字面端点；DOM 桩全程 34 次 fetch 全部仅三端点 + opts 恒 `{credentials,cache}` 无 method → 0 写 / 0 POST / 0 平台操作；0 innerHTML（全 textContent，预格式化正文走 `<pre>.textContent`）。stale 四景全过：① pending 时 × 关→晚到响应不重开 dialog、不写 DOM、不调 status；② pending 时 host.getProject 变更→晚到响应不写 DOM（loading 文本保留）、刷新改带新 项目；③ skills pending 时切回大师→晚到 skills 不覆盖大师页；④ body pending 时切大师→晚到正文不写 detached detail（无 pre，大师页完好）；另 pagehide 关 dialog 自删。 | PASS |
| T5 | 破坏面回归 | diff 仅 3 个新增档（assets/viewer-media.js + docs design/review）；viewer.html 零 diff、:120 挂载行与基线逐字相同且唯一；index.js/client.js/package.json 等零 diff；`node --check` exit0；模块 DOM 触点仅自己的 style/dialog 内节点 + header 入口插入锚（`getElementById` 仅 `bpv-media-style`/`status`，`querySelector` 仅自建 detail + header 降级）；DOM 桩：既有 header 子节点顺序原样保留、模块只 insert 不删改。运行时「既有钮/加节点/项目切换照常」交互回归未机械跑，留盲验（§7）。 | PASS |

补充行号（viewer-media.js）：守卫/常量 :14-27；取数据(唯一 fetch) :53-63；建dialog :82-128；清理/关 :130-140；切页签 :146-153；读大师 :156-185；读技能 :188-236；读技能正文 :238-266；开 :277-289；样式 :292-330；初始化/出口 :333-355。

## 4. 独立断言脚本（t106 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `p6-media-verify-static.mjs` | 71 | PASS exit0 | 所有权/numstat/commit 分解/挂载/diff --check；模块静态结构（幂等、host 守卫、端点、唯一 fetch、无 method/POST/平台操作、入口/dialog/页签/a11y、三重 stale 计数、查询构造、字段读取、错误路径、style/pagehide、监听计数、触点收敛）；资源计数。 |
| `p6-media-verify-dom.mjs` + `p6-media-verify-dom2.mjs` | 90（53+37） | PASS exit0 | 手写轻量 DOM 桩（document/element/dialog/Mutation-less，无 jsdom）：vm 载模块 + fetch stub + host；T1 入口/开合/幂等/no-host；T2 大师 1 GET + 逐字段 + 成功/失败/空/缺字段；T3 技能查询有/无项目 + 行字段 + 正文 `<pre>` + 错误；T4 stale 四景 + pagehide + 全程 34 次 fetch 审计。 |
| `p6-media-verify-inline.mjs` | — | OK 2/2 exit0 | 两段内联 script 抽取 + node --check（字符/行数）。 |

- 两套断言脚本合计 161 项全过，exit 0 ×2；与 t98 自验独立重写（不复用其脚本），不改源码。
- 静态套另断言：`body`/document 触点收敛；`if (my !== rev || !dlg) return;` 恰 3、项目变更 guard 恰 3、`++rev` 恰 4（3 读入口 + 清理）；`if (!det.parentNode) return;` 1；`window.addEventListener('pagehide'…, {once:true})` 1；`addEventListener` 共 9 = click 7 + close 1 + window pagehide 1。

## 5. 资源纪律 grep（模块；viewer.html 零 diff）

| 模式 | raw（含注释） | 剥注释（可执行面） |
|---|---:|---:|
| setInterval / setTimeout / EventSource / WebSocket / requestAnimationFrame / XMLHttpRequest / sendBeacon / MutationObserver / IntersectionObserver | 0 | 0 |
| innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( / localStorage / sessionStorage / document.cookie | 0 | 0 |
| `fetch(` | 1 | 1 |
| `/studio/api/` 字面 | 6 | 3（端点常量：masters / skills / skills·body；另 3 在头注释） |
| `addEventListener(` | 9 | 9（click 7 + close 1 + window pagehide 1） |
| `createElement('style')` | 1 | 1 |
| POST / `method:` / 平台操作 | 0 | 0 |

- 无定时器/轮询/长连接/观察器（T3「0 轮询」静态成立）；模块自有同源 GET 走同一 `fetch` 点，调用方仅 读大师 / 读技能 / 读技能正文 三处（各自 `取数据(端点.*)`）。
- DOM 桩实测 34 次 fetch：路径集合恰 `{/studio/api/masters, /studio/api/skills, /studio/api/skills/body}`；每次 opts 均 `{credentials:'same-origin',cache:'no-store'}` 且无 `method` 键 → 全 GET、0 写。
- pagehide 注册 `{once:true}` 关 dialog；dialog 监听随 remove 回收；1 style + 1 顶栏钮。

## 6. 非阻断注记（不改判定）

1. t80 的 LOW（设计档取证笔误，非实现缺陷）：设计 §3.3/§6.5 称「大师行 无 系统 字段」，实测上游大师行另有 `系统`/`仓库` 两字段。t98 实现按 v1 只展示 `名/一句/技能们/Agent/模型`、不读 `系统/仓库`、不发明来源标，T1–T5 不受影响；建议设计档更正（不重开实现）。
2. t80 标注（非 findings）：顶栏按钮 click 传 Event 作 `开()` 首参；`开()` 以 `=== 'skills'/'技能'`、`=== 'master'/'大师'` 比对，Event 自然忽略→默认大师页。DOM 桩经真实 click 事件（带 target 的 event 对象）点入口→大师页 1 GET，证实无害。
3. t80 标注：dialog 的 `click`（e.target===d→关）分支只覆盖点到 dialog 自身的场景，::backdrop 命中与否非 T1 要求（Esc/× 已满足）；不计缺陷。另 `close` 事件为异步：× 后 dialog 自删发生在本轮事件末尾（DOM 桩 await 后验证已删），无残留。

## 7. 边界 / 未验项

- 未做：真实浏览器 / UIA / 真网验证（部署后按设计 §5 盲验：真实 /studio/api 返回形状与字段可读、真实点选技能正文、既有顶栏钮/加节点/项目切换运行时照常、样式观感与窄宽）。
- 本轮只读代码 + 临时脚本；未改任何源码；唯一产物本报告（docs/p6-media-verify.md，commit 到 p6/media）。
- 判据未改：T1–T5 沿用设计 §5 原文，仅做机械面取证。

## 8. 判定

**PASS —— p6/media（对象尖 e61b8c6）机械面全过：`node --check assets/viewer-media.js` ×2 exit0；viewer 两段内联编译 OK 2/2；diff 仅 3 个新增档（assets/viewer-media.js 355 + docs design 125 + docs review 54；viewer.html 零改动、:120 挂载原样）；T1–T5 逐条对位（独立断言 161 项 exit0）；资源纪律零新增。可进合并 / 盲验流程。**
