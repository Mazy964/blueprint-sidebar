# P2·F 文件廊 code review（viewer-files.js）

- 复审员：reviewer-ds；日期：2026-12-21；分支 p2/files（基线 9861c28，commit 2b26b44）。
- 对象：assets/viewer-files.js（518 行，唯一交付物）+ 对照 docs/p2-files-design.md、上游 studio 四端点（index.js:5290-5295）。

## 总判：PASS（可合）

无 blocker / 高 / 中。契约逐字段对上、架构红线零越界、XSS 零命中、无泄漏、并发有界。2 条 LOW（不阻塞，见末）。无 index.js 路由改动（设计结论 复用 studio 四现成端点 成立——diff 仅 +assets/viewer-files.js +docs/p2-files-design.md）。

## 1. 契约（四端点逐字段）

| 项 | 实现 | 上游证据 | 判定 |
|---|---|---|---|
| materials 列表 | :367-371 GET /studio/api/materials?session&view=used&scope&offset&limit=60&query?&kind? | index.js:5294→:3575-3616；scope∈self/project 否则 branch（:3592） | ✅ |
| materials 响应 | :381-387 items/total/more/offset/limit/warnings | index.js:3582 空态 {items,more,offset,limit} 同形 | ✅ |
| material-preview | :172 GET ?session&path；JSON→文档摘要、blob→img、!ok→预览不可用 | index.js:5295 | ✅ |
| artifact-open | :202 POST /studio/api/artifact-open {session,path} | index.js:5291 openArtifact(system) | ✅ |
| artifact-reveal | :202 POST /studio/api/artifact-reveal {session,path} | index.js:5290 openArtifact(reveal) | ✅ |
| 候选过滤 | :325-330 非灰非队员有会话的 普通/专家 | 设计 §2.1（外部节点记线程号 dsh 不认） | ✅ |
| 搜索/类型/分页 | :287-298 Enter+IME 守卫 / KINDS 11 项 / offset 翻页 limit=60 | 设计 §3 | ✅ |
| 范围三选 | :42-44 branch/self/project（默认 branch） | 设计 §2.1 | ✅ |

## 2. 架构红线

- 零 EventSource（帧入口 bpv-frame :422）；零 setInterval/setTimeout；零 MutationObserver——grep 仅注释行命中。✅
- 观察者仅 1：IntersectionObserver（:456 懒加载），pagehide disconnect（:436）——设计 §7 定案点①已裁决的纪律例外。✅
- fetch 全复用 studio 四端点，零新路由、零 index.js 改动（diff 仅 2 新文件）。✅
- 容错门（:27 无 window/document 退出）、BpvHost no-op（:30-33）、顶层 try/catch（:35-517）、幂等（:28）。✅

## 3. XSS / 安全

- 全 DOM textContent（:340/:354/:385-387/:392/:447 等）；title 属性用 .title 赋值（:237/:243/:247）非 innerHTML；样式走 tag.textContent（:475 模板串→textContent，安全）。grep innerHTML/insertAdjacentHTML 零命中。✅
- 无 index.js 路由 → 无路径穿越面；material-preview 的 path 参数来自服务端 materials 返回的 item.path（非用户输入），session 来自节点会话；上游已闭环 realpath 边界+.git 拒预览（设计 §2.2）。✅
- 打开/定位 message 原文落状态栏（:210/:212），不拼 HTML。✅

## 4. 并发 / 泄漏

| 项 | 实现 | 判定 |
|---|---|---|
| 列表并发 | :361-364 revision 防过期 + controller.abort 上一请求 | ✅ |
| 过期响应 | :380 rev!==revision return；:373/:377/:397 只在 rev===revision 写 UI | ✅ |
| 预览并发 | :71-81 泵() 并发 3 + IIFE 绑 entry（var 闭包已修）+ AbortController | ✅ |
| blob 生命周期 | :186-187 createObjectURL 登记 urls；:91-94 撤链接 全 revoke；:365/:414 读/关时调 | ✅ |
| 观察者收 | :436 pagehide disconnect；:412-414 收尾 abort+预览释放(true)+撤链接 | ✅ |
| 入口撤 | :439 pagehide entry.remove()；:438 dlg.remove() | ✅ |

## 5. 边界

- 无候选 → 状态提示 + 工具条禁用（:353-355）；空 session → 早退提示（:360）；materials 200+{ok:false} 先判 data.ok（:376）；url 卡 window.open（:215）；不可用卡 disabled+is-off（:227/:222）；错误原文落 status。✅

## 6. LOW（不阻塞）

| # | 位置 | 说明 |
|---|---|---|
| LOW-1 | viewer-files.js:365 | 预览释放(false) 在网格清空（:388）之前调用，上一代的 preview entries 滞留到下次读/close 才释放（blob 已在 :365 撤链接 revoke，无图片内存泄漏；entries 有界一世代，属可优化非泄漏） |
| LOW-2 | viewer-files.js:245-248 | url 类卡片仍渲染 定位 钮：POST artifact-reveal {session}（path=undefined）服务端报错落状态栏；可优化为 url 卡隐藏定位钮 |

## 7. 验证证据

- node --check assets/viewer-files.js → exit 0。
- 禁型 grep（setInterval/setTimeout/EventSource/MutationObserver/innerHTML/insertAdjacentHTML/document.write）→ 仅注释行命中，零实际调用。
- diff 范围：仅 +assets/viewer-files.js +docs/p2-files-design.md（无 index.js）。
