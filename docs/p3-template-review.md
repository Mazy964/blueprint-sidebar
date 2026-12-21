# P3·M 模板 code review（t62，2026-12-21 reviewer-ds2）

> 分支 `p3/template` · 审查对象 `assets/viewer-template.js`（t58 f56ff53，506 行）· 对照 `docs/p3-template-design.md`（t54 90bbc7a）与上游 @wbohui123 2.0.10 live 契约。

## 0. 结论

**verdict = PASS**（无 BLOCKER/HIGH/MEDIUM finding；5 项审查要点全部通过，含 3 条 LOW 级非阻塞观察，不阻塞下游 写→验→合并）。

## 1. 审查范围与证据

| 项 | 事实 |
|---|---|
| 分支/commit | p3/template @ f56ff53（t58 写），父 90bbc7a（t54 设计），基 43b8598=v35 |
| diff | git diff --stat master...HEAD：仅 assets/viewer-template.js(+506) + docs/p3-template-design.md(+353)，零其它文件 |
| 语法 | node --check assets/viewer-template.js exit 0（复跑一次） |
| 挂载 | viewer.html:113 script defer src=…/viewer-template.js onerror=静默 原样在，未改 viewer.html/index.js/client.js |
| id 冲突 | 全 viewer.html 除挂载行外 bpv-tpl / BpvTemplate 0 命中 |
| 上游契约 | 平台入口.js:894（用模板 dispatch）/ :897（存成模板 dispatch）/ :284 :288（加节点选项 出 模板们）；模板.js:114-115（模板行 字段 名/一句/系统/节点们）/ :227（用模板 回 编号,编号们,键们）/ :127（存成模板 签名） |

## 2. 五项审查要点逐项结论

### 2.1 DOM 注入幂等 —— PASS
- 模块级：IIFE 最前 if (window.BpvTemplate) return;（在挂任何 listener/observer/style 之前），双载不重复。
- box 级：注入(box) 首行 if (box.querySelector('#bpv-tpl-block')) return;，同 box 不重复建块。
- 观察器只 new MutationObserver(扫) 一处、observe(document.body,{childList:true}) 一次；document click 捕获一次（已排队 旗标合并同 tick 多次 click → 一次 queueMicrotask(同步)）；style id bpv-tpl-style 一处（注样式 幂等判 id）。
- box 关闭（#node-box 从 DOM 移除）→ 观察器 扫() → 忘掉box() 把 当前box/块/pick/… 全部置 null 并 序号++/读序++，旧 box 连同其 #node-parent change 监听随 DOM 一并 GC，无悬挂引用。

### 2.2 用模板/存成模板 字段对齐平台入口 —— PASS
- 用模板：host.平台操作({ 动作:'用模板', 名 })（viewer-template.js:275）。对照 平台入口.js:894 用模板(根, String(要.名??''), …)；项目 由 BpvHost.平台操作 自动 Object.assign({项目:streamProject}, body)（viewer.html:1036）补，不手写；不带 节点们/连线们（v1 无预览，照模板原树，符合设计 §3.5）。成功回值 v.编号 / v.编号们 消费与 模板.js:227 {编号,编号们,键们} 一致。
- 存成模板：host.平台操作({ 动作:'存成模板', 编号, 名, 一句 })（viewer-template.js:399）。对照 平台入口.js:897 存成模板(根, 编号Of(要), {名:要.名, 一句:长度(要.一句,600)??'', 覆盖:要.覆盖===true})；不传 覆盖（同名交 server 原文报错，设计 §3.6）；一句 trim 后可为空串（?? '' 服务端兜底）。成功回值 果.value.模板.名 消费与 {模板:模板行(...)} 一致。
- 读：唯一 GET fetch('/studio/api/platform?'+URLSearchParams({项目,加节点:'1'}))（credentials same-origin / cache no-store），只消费 value.模板们，非数组/缺失→读失败文案；对照 平台入口.js:1084/:288。

### 2.3 表单已开/关闭的状态 —— PASS
- 根层判定：同步() 每轮 当前box.querySelector('#node-parent') 现读 value===''（viewer.html:930 根 option value 恒 ''）；#node-parent 缺席 → 显示=false fail-closed。
- 已开只聚焦：showNodeBox 已开只 focus 不重建、不发 change（viewer.html:821-822）——模块不依赖重建，靠 #node-parent 的 change 监听（第一时间）+ document click 捕获 queueMicrotask(同步)（补 addplus 直改 sel.value 不发 change 的路，viewer-addplus.js:180-183）双路覆盖；同步() 幂等、每轮重读 value，正确切 块.hidden。
- 读模板们只在 显示 && !读过 && !读中 触发，一 box 生命周期至多 1 次 GET（保存成功/refresh 再各 1 次，有界）；隐藏态不读。
- 用模板成功后才 box0.remove()，且由 仍是本次(box0,块0,序0) + host.getProject()===项目 双闸守卫，绝不误关之后新开的卡、不 loadTree 错项目。

### 2.4 XSS —— PASS
- 全文件无 innerHTML / outerHTML / insertAdjacentHTML（grep 0 命中）；服务器字串（模板名/一句/错误 message）一律走 textContent / option.value / option.textContent / option.title / title= DOM 属性赋值。
- 不拼 CSS 选择器取 option（用循环比 value），防引号注入。style 也走 s.textContent 赋值。

### 2.5 无泄漏 —— PASS
- 常驻资源与设计 §3.7 表逐项一致：1×MutationObserver + 1×document click（仅 queueMicrotask）+ 1×style；0 处 setInterval / EventSource / WebSocket / 常驻 setTimeout / rAF 循环（grep 0 命中）。
- 迟到的 GET/写响应全部由 box0/块0/序0/box0.isConnected + host.getProject()===项目 双重守卫丢弃，不写 DOM、不 loadTree 错项目；读序/读诺 防同 box 并发读，忘掉box() 兜底复位 读中/读过。
- 用模板成功后 box0.remove() 触发的观察器 忘掉box() 与后续 await loadTree 无交集（成功路径只用局部变量 名/编号/数，不引用已置 null 的 块/pick）。

## 3. 非阻塞观察（LOW，不阻塞；供写任务择机闭环）

- L3-1（LOW）：打开存面板 在展开时才读 host.getTree() 重算 根们（设计 §3.6 有意为之）。若面板展开期间 SSE/轮询把 currentTree 换了，根们 会略陈旧；但 编号 恒为根 node_id，server 侧 模板.js:132-133 会对「无此节点/非母节点」报原文错，不会错存——无需改。
- L3-2（LOW）：根层显隐切换会保留已展开的「存成模板…」面板状态（块.hidden 不折叠 #bpv-tpl-save），切回根层仍展开。属 UI 状态保持，无正确性问题，可不动。
- L3-3（LOW）：净化模板们 按 名 去重（seen[名] 先到为准），与 server 模板们() 同名用户优先+补缺的去重口径一致，属防御冗余，可不动。

## 4. 机械验证记录

| 检查 | 结果 |
|---|---|
| node --check assets/viewer-template.js | exit 0（passed） |
| git diff --stat master...HEAD | 仅 2 文件（passed） |
| grep innerHTML/setInterval/EventSource/WebSocket/setTimeout/outerHTML/insertAdjacentHTML | 0 命中（passed） |
| grep 写载荷 平台操作 | 恰 2 处：用模板{动作,名} / 存成模板{动作,编号,名,一句}（passed） |
| grep bpv-tpl/BpvTemplate in viewer.html | 仅挂载行（passed） |
| viewer.html:930 #node-parent 根 option value='' | 确认（passed） |

## 5. 审查结论

实现与设计档 §3 及上游 live 契约逐项吻合；五项要点（幂等/字段对齐/表单状态/XSS/无泄漏）全部 PASS；仅 3 条 LOW 非阻塞观察。判定 PASS，可进入机械验证（M1–M6）与部署盲验。
