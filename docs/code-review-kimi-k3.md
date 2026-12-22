# Blueprint-Sidebar 独立代码审查（review-kimik3，2026-12-22）

- 仓库：C:\M_Date\ForFun\Blueprint-Sidebar @ master c7e1b46（git clean）
- 范围：index.js、client.js、viewer.html（1765 行全读）、assets/*.js（全文读 8 个 + 全量 grep 扫描）
- 只读审查，未改动任何代码。

## Top findings

| # | severity | file:line | 问题 | 依据 | 建议修法 |
|---|----------|-----------|------|------|----------|
| F1 | **high** | viewer.html:564-580 + 615-622 + 524-554 | **loadTree 无 stale 守卫**：`loadTree(projectPath)` 的 fetch 响应到达时不校验 `projectPath === streamProject`。切项目 A→B 瞬间，A 的在途响应后到会 `renderTree(raw,'A')` 盖掉 B 的画布并把 `current.key` 置回 A；窗口期内砖上启停/删除等回调用 `streamProject`(=B) 发 POST——把 A 树的节点号操作到 B 项目（同号存在即误启停 B 的节点）。SSE/轮询下帧签名不同会自愈，但误操作窗口真实存在。escstop(:135/:141)、template 等模块反而都有 getProject 复核，核心路径反而没有 | 全文通读；escstop.js:135 对比写法 | loadTree 响应到达后先 `if (projectPath !== streamProject) return false;` 再 renderTree；operate 等写后读链同理复核 |
| F2 | medium | index.js:118-127 | **canvas 手术只校验锚点唯一性，不校验注入点作用域**：`body.replace(anchor, 'window.__BpView = { 台树, 排台树 }; '+anchor)`——若上游把 `台树`/`排台树` 改成 const/重命名，注入语句在 eval 时 TDZ/ReferenceError，整个 canvas.js 直接死（viewer 只剩『MirrorRender 缺失』，无自愈）。锚点（连线分组）在≠两个标识符在 | index.js:118-125 | 注入改 `window.__BpView = { 台树: typeof 台树==='function' ? 台树 : undefined, ... }`；或对缺失标识符在手术期静态探测并在报错信息里点名 |
| F3 | medium | viewer.html:1130-1147 → 1105-1117 | **全部暂停/全部开始 = N×并发 operate，每个 operate 各自再 await 一次全量 loadTree**：N 个在做节点 → N 条并发全树 fetch + N 次整树重渲染 + N 次 status 互相覆盖。官方 canvas 的 Promise.all 并不带逐节点重读 | viewer.html:1114（operate 内 loadTree）、1134/1144（Promise.all） | operate 增加 `skipRead` 参数；批量入口循环发 POST 后统一 loadTree 一次 |
| F4 | medium | viewer.html:420-426 | **父页主题观察器 [0] 无 attributeFilter**：`观察者们[0].observe(parent.document.documentElement, { attributes:true })`——宿主 `<html>` 任意属性变动（其他插件/动画写 class/style）都触发 `镜像令牌()`＝一次 getComputedStyle + 13 次 setProperty。observer[1] 有 filter，两者不一致 | viewer.html:422-425 | observer[0] 补 `attributeFilter:['data-ds-dark-theme','class','style']` |
| F5 | low | client.js:120-135 vs viewer.html:103 | **viewer-nav.js 双重加载**：viewer.html 已 defer 引入 viewer-nav.js，client.js injectNavModule 又在 iframe load 后注入第二份（no-store → 真第二次 HTTP；模块靠 window.BpvNav 早退）。且 client.js:39-41 与 viewer-nav.js:8-10 注释仍写『index.js v22 未挂资产路由→404』——index.js v23 已挂（:188-203），注释与现实相反 | client.js:39-41/120-135；viewer.html:103；index.js:188 | client.js 删除注入链或加 `doc.querySelector('script[src$="viewer-nav.js"]')` 预检；同步订正两侧注释 |
| F6 | low | client.js:240-250 | **防重入标记前置**：`lastOpen` 在校验 uiWorkspace 可用之前就写入——ws 不可用时本次失败，800ms 内的合法重试被静默合并丢弃（只 note 不 diag） | client.js:240-250 | 把 `lastOpen` 赋值挪到 ws 可用判定之后 |
| F7 | low | viewer.html:1736 | **收件箱行是 clickable div**：无 tabindex/role/keydown，键盘与读屏不可达（全页面唯一不可键盘触达的载人功能入口之一；dialog 本身 Esc 可关是好的） | viewer.html:1723-1737 | 行改 `<button type=button>` 或加 tabindex=0 + Enter/Space 处理 |
| F8 | low | index.js:176-184 | **HEAD 处理不一致**：assets 路由特判 HEAD（:197），但 `/`、`/canvas.js`、`/api/projects` 对 HEAD 照样回 body（Node http 不自动剥 body）——协议瑕疵，实践无害 | index.js:170-184 vs 197 | 统一在入口处对 HEAD 只回 header |
| F9 | low | viewer.html:598-611 | **loadProjects 重建下拉的竞争**：响应到达即 `projSel.innerHTML=''` 重建并自动 selectProject；用户刚选的 last 项目若已不在列表（改名/移动），静默落到第一项并切走。createProject 注入的 option（:763-765）也会被下一次 loadProjects 重建抹掉（文档已载一致性，属 UX 注记） | viewer.html:598-611、763-765 | 重建前记录当前选中值优先于 readLastProject；无命中时才落第一项 |
| F10 | low | viewer-ops2.js:620-634 | **双 API 口径未收敛**：register 与 hooks.install 并存（注释『t6 裁决后留其一』），viewer.html:463 只用 register——hooks.install 成死兼容面 | viewer-ops2.js:628-634；viewer.html:463 | 删 hooks.install 或注明长期保留理由 |
| F11 | low | viewer.html:877-900 vs 1615-1637 | **找模型/填档位 逐字重复两份**（加节点表单与设档位表单）——v31 LOW-1/LOW-3 已被迫两份同步改，下次漂移风险 | 两处函数体逐字一致 | 抽成闭包内共享函数 |
| F12 | low | viewer.html:627-630 | **5s 轮询不感知 document.hidden**：SSE 挂掉时隐藏标签页仍每 5s 全树 fetch。extrun 模块已有 hidden 感知样板（viewer-extrun.js:397）可抄 | viewer.html:629 | poll 回调里 `if (document.hidden) return;` 或降频 |

## 安全面专项（postMessage/XSS/注入）

- **postMessage 双向均有校验**：宿主→页 `e.source===window.parent`（viewer-nav.js:85）；页→宿主 `sourceIsOwnViewer`（ref 溯源优先，路径兜底）+ origin + 协议版本 + payload 校验（client.js:138-150/226-236）。targetOrigin 双侧都用 location.origin。合格。
- **XSS**：全仓唯一 innerHTML 是 `projSel.innerHTML=''`（清空，viewer.html:599）；服务端字串（项目名/错误 message/收件内容）全走 textContent。属性选择器拼接有 CSS.escape 兜底（viewer-inbox.js:36-40）。无注入面。
- **assets 静态路由**：不 decodeURIComponent + 段级正则白名单（禁空段/./../反斜杠）+ 扩展名白名单 + regular file 校验（index.js:148-160/188-203），穿越面封死。

## 与 docs 契约一致性抽查

- viewer-files.js：IntersectionObserver 恰 1 + pagehide disconnect（:460-461/:440-441）✓ 与 p2-files-verify 一致。
- viewer-escstop.js：window 监听恰 4（:217-220）✓ 与 p5-escstop-verify 一致；pending/stale 守卫与设计一致。
- viewer-headerfit.js：1 ResizeObserver + pagehide once 退订 ✓；viewer.html:159 `top:37px` 与模块 `@media` 覆盖（:25）级联关系正确（同特异度后注入后赢）。
- **不一致**：client.js/viewer-nav.js 头注释关于『v22 未挂资产路由→注入 404』已过时（见 F5）。

## 总评

工程质量整体高：模块全部幂等守卫、资源（observer/timer/listener）基本用完即还并有 pagehide 收场、postMessage 双向校验完整、XSS 面干净，docs 声称的资源纪律抽查三条全部属实。主要硬伤集中在 viewer.html 主脚本：F1 的 loadTree stale 竞态是唯一可能造成跨项目误操作的真 bug，修法一行守卫；F3 批量操作的风暴式重读是真实性能/一致性缺陷。其余为中低量的清理项（冗余注入、过期注释、重复代码、a11y 缺口）。建议优先落 F1、F3，其次 F2/F4。

## 实际读取的文件

全文读：index.js(215)、client.js(344)、viewer.html(1765)、assets/viewer-escstop.js、viewer-nav.js、viewer-drag.js、viewer-headerfit.js、viewer-collapse.js。
部分读：viewer-ops2.js(头120+560-645)、viewer-inbox.js(1-60)、viewer-switcher.js(55-174)。
全量 grep 扫描（全部 assets + viewer.html）：innerHTML/insertAdjacentHTML/eval/new Function、postMessage/message 监听、setInterval/setTimeout/MutationObserver/ResizeObserver/IntersectionObserver、stopPropagation/preventDefault、JSON.parse、loadTree 调用点。
docs 抽查（经 grep 命中阅读）：p2-files-verify、p5-escstop-verify/design、p6-headerfit-design/review/verify、p1-drag-verify、p10-wirestate-review、p4-lows-verify、p5-collapse3-fix 等。
未逐行读：viewer-home/hero/glass/canvasskin/cardskin/cardbuttons/daglook/dagpolish/wirestate/planreview/questionnaire/template/slot/extnode/media/extrun/files/addplus/direction/guide/switcher 其余区段（grep 覆盖 + 头注审查）。