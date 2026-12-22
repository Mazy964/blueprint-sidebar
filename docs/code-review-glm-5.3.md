# Blueprint-Sidebar 独立代码审查（GLM-5.3，只读，2026-12-22）

基线：master c7e1b46（git clean）。范围：index.js、client.js、viewer.html（全文）、assets/*.js（29 个模块全部经热点扫描，重点精读 nav/drag/escstop/extrun/media/home/ops2/files 等）。上游 blueprint-ref 未逐一比对（时间盒）。约束遵守：未改任何现有文件、未跑 pnpm、未做 UI 操作。

## Top findings

| # | severity | 位置 | 问题 | 依据 | 建议修法 |
|---|---|---|---|---|---|
| 1 | high | viewer.html:564-580（loadTree）+ 615-622（selectProject） | 异步 stale 响应竞态：loadTree 无『响应回来时项目还是当前项目』守卫。快切 A→B→A：selectProject(A) 在 current.key===A 时早退（:620）不再发读树，随后 loadTree(B) 的迟到响应 renderTree(项目B) 把 current.key 写成 B，画布显示 B 而 streamProject=A，SSE 过滤键也是 A——错项目画面最长挂到 5s 轮询/SSE 下一帧才纠正 | :620 `if (current && current.key === path) return;` 用的是旧 current；:578 `renderTree(raw, projectPath…)` 不比对 streamProject。对比同仓 escstop.js:135/:141 的 `getProject()!==项目 return` 守卫，主脚本缺同款 | loadTree 在 await 后加 `if (projectPath !== streamProject) return false;`；selectProject 早退改为『key 相同且 sig 已有才跳过』或直接总是 loadTree |
| 2 | medium | client.js:37-41/:108-135 + viewer.html:103 | nav 模块双通道重复加载：viewer.html 已用 defer 标签加载全部 ~29 个 assets 模块（含 viewer-nav.js），client.js 又在 iframe load 后注入第二份 script（NAV_SCRIPT_ID 查不到 defer 标签——它没有 id）。模块靠 `window.BpvNav` 幂等兜住，hello 握手会发两次。另：client.js:39 与 viewer-nav.js:8-10 头注释仍写『index.js v22 未挂 assets 路由 → 注入 404』，实际 index.js v23 已挂 /assets/ 静态路由——文档与现实漂移，injectNavModule 整条机制已成死代码 | viewer.html:102-130 defer 列表；client.js:120-135；index.js:186-203 | 删除 client.js 的注入机制（defer 已覆盖），或给 defer 标签加同 id 并让注入只作兜底；同步修正三处头注释 |
| 3 | medium | viewer.html:1437-1468（选节点）同族 :1105-1116/:1120-1127/:1520-1561 | 点击→POST 窗口内切项目：选节点/operate/标记节点/对节点说 都在 await 后用**当时的** streamProject，但 POST body 的 编号 属于点击时的项目——用户在 fetch 在途时切项目会向新项目发送旧项目节点号（平台操作 :1066 用发送时的 streamProject 拼项目）。escstop/extrun 模块都做了项目守卫，主脚本没有 | 平台操作 :1061-1072 无项目快照；对照 escstop.js:129-141 | 每个 async 流程开头快照 `var 项目=streamProject`，await 后 `streamProject!==项目` 即放弃（不写状态不读树），照搬 escstop 模式 |
| 4 | low | index.js:170-184 | HEAD 语义不完整：`/`、`/canvas.js`、`/api/projects` 对 HEAD 请求照发 body（assets 路由 :197 反而正确处理了 HEAD）。WebDAV/健康探测场景行为不合规范，无害 | :171-183 无 method 判断 | 三个分支统一 `req.method==='HEAD' ? res.end() : res.end(body)` |
| 5 | low | client.js:203-216 | 会话订阅清理依赖宿主 scope.effect；老宿主回退分支（:209-213）显式订阅无卸载，dispose() :336-340 也不退订——插件热卸载/重载后旧 sync 闭包仍留在宿主 list 的订阅表里（闭包持有 iframeEl 已置 null，仅空转，但订阅表累积）。注释已自认『闭包有界可接受』，如实但确是泄漏面 | :209-213 注释；:336-340 dispose 未保存订阅句柄 | dispose 记录 off 句柄并统一退订；或删掉老宿主回退分支 |
| 6 | low | client.js:165-186 makeSessionSync | 主视图会话判定用 `for...in byId` 取第一个 retainedBy.mainView>0 的条目；多会话同时被 mainView 保留时结果依赖对象键序（非确定）。单会话场景无影响 | :172-178 | 按稳定排序（如 id 排序）后再取，或对多命中时 diag 一条 |
| 7 | low | viewer.html:780-806 showNameBox | a11y：新建项目输入框无 <label> 关联（仅 title），屏幕阅读器读不到字段名；对照 node-box/表单均用 label 包裹 | :787-792 | 加 `input.setAttribute('aria-label','项目名')` 或包 label |
| 8 | low | assets/viewer-hero.js:247-256 | 全局 document click（capture）+window resize+load+bpv-frame 四常驻监听只为刷新折叠占位，click 每次全页触发排刷新（rAF 节流有，但监听面大）；多模块叠加时全局监听总量是维护性负债 | :256 `document.addEventListener('click', 排刷新, true)` | 改为只观察 #stage/头部区域或 MutationObserver 定向 |

## 安全面结论（未发现漏洞）
- XSS：全仓 DOM 文案一律 textContent/createTextNode（grep 全量核对，唯一 innerHTML 是 viewer.html:599 `projSel.innerHTML=''` 清空，安全）；无 eval/document.write/外部 URL 注入面。
- postMessage：双向都有校验——宿主侧 sourceIsOwnViewer（e.source===iframe.contentWindow）+ e.origin===location.origin + 协议版本号（client.js:138-150/:220-234）；viewer 侧 e.source===window.parent + type/v 过滤（viewer-nav.js:83-88）。兜底路径校验设计合理。
- index.js：路由不 decode、段白名单禁 `..`/反斜杠、扩展名白名单、stat 只认 regular file——路径穿越与目录列举面封死。canvas 包手术只在内存副本、锚点唯一性校验（:118-127）。

## 资源面结论（总体优秀）
主脚本 SSE/poll/retry/resize 四类定时资源单点管理且恒有界（:627-672/:733-737）；各模块普遍 pagehide disconnect/AbortController/序号防 stale（extrun 的 `序!==S.序` 写法是范本）；唯一松点是 finding 5。

## 总评（3-5 句）
这是一份纪律异常好的代码：XSS/资源/容错的防御写法全仓一致、逐处可溯源到设计文档，30 个并行模块靠唯一 window.Bpv* 名与唯一 style id 零冲突共存。真正的缺口集中在一处模式性弱点——主脚本（viewer.html 内联）的 async 流程普遍缺『await 后项目一致性』守卫，而独立模块（escstop/extrun）反而都做了，说明纪律没有跨边界复用；这是唯一值得按家族一次修的点（finding 1/3 同根）。次级问题是双通道模块加载留下的死代码与三处陈旧头注释（finding 2），是多人并行分支合并的典型残留。安全面我未发现可利用问题。

## 实际读过的文件
全文：index.js（215 行）、client.js（344 行）、viewer.html（1765 行：内联脚本全读、CSS 抽样）、assets/viewer-nav.js、viewer-drag.js、viewer-escstop.js。大段精读：viewer-extrun.js、viewer-media.js、viewer-home.js（关键区段）。全仓 grep 核对：innerHTML/insertAdjacentHTML、setTimeout/setInterval/EventSource/MutationObserver/addEventListener、postMessage、fetch、style id 冲突面（29 个 assets 模块全部命中扫描）。README/CHANGELOG 与 docs/ 设计文档仅抽样对照（未逐篇读，154 个 md 不在 20 分钟预算内）。