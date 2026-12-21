# P5·U 外部 run 页机械验证（p6-extrun-verify，t107）

- 执行：t107（writer-ds2，2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p6-extrun（分支 p6/extrun，尖=33b048e，基线 b6a5143=v37）。
- 范围：**机械验证（不改代码）**——node --check / 内联编译 / 文件所有权 / 资源纪律 grep / 设计判据 U1–U5 的机械面；独立静态断言 53/53 PASS；复跑 t99 writer 的 vm+DOM stub 冒烟（extrun-smoke.cjs，101 assertions PASS）。**部署后真机 UIA/Network 盲验留验证轮；当前项目无外部节点 → U3–U5 只能算夹具面，不冒充实网。**
- 证据脚本（%TEMP%，未入库）：p6extrun-verify-static.js（本轮独立写）· extrun-smoke.cjs（t99 writer，重跑）· p3guide-extract-inline.js · p3guide-grep.js。

## 0. 结论一页

**判定：PASS（机械面全过，可进合并流程）。**

- `node --check assets/viewer-extrun.js` ×2 exit 0；viewer.html 内联 2 块（5478 / 68267 字符）×2 exit 0（OK:2）。
- 文件所有权：b6a5143..33b048e = **A 3 档 + 本报告**（assets/viewer-extrun.js 529 行 / docs/p6-extrun-design.md 374 / docs/p6-extrun-review.md 41 / 本档）；**viewer.html / index.js / client.js diff 0 行**；viewer.html:121 挂载点为 v37 既有行；工作树 clean。
- 资源纪律（剥注释后 466 行）：**fetch 恰 1**（:412，GET `/studio/api/external-run?项目&id&视图=工作`，same-origin+no-store）；**setTimeout 恰 1 处**（:394 `排()` 单链；无 setInterval）；MutationObserver/ResizeObserver/IntersectionObserver/EventSource/WebSocket/XMLHttpRequest/sendBeacon/localStorage/sessionStorage/innerHTML/insertAdjacentHTML/document.write/eval/new Function **全 0**；无 `method:`/POST、无 `平台操作`、无 `localStorage`。
- a11y/DOM：dialog#bpv-extrun-dialog[aria-labelledby=bpv-extrun-title]；五块 data-extrun 段 + 旧轮次 details + supplement 钮；所有服务器字串 textContent（stripped 0 innerHTML）。
- 判据 U1–U5 机械面逐条有构件（§4）；独立静态断言 53/53 PASS；t99 writer vm+DOM 冒烟复跑 **ALL SMOKE TESTS PASSED (101 assertions)**（涵盖空态/候选/请求 URL/五块/错误/在途合并/换节点 stale/3000·10000/隐藏跳过/visibility/bpv-frame/pagehide/supplement/nav/noNav/幂等/XSS）。
- **无 blocker/中/高/低 finding**（t103 review PASS 无 findings）。设计 §6 已声明的边界原样带出（§6）；当前无外部节点 → 真机只见 U1/U2。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-extrun.js（24987 B，529 行，sha256 DA1FB82D…2B59） ×2 | exit 0 ×2 |
| viewer.html 内联抽取 ×2 | 第 1 块 5478 字符、第 2 块 68267 字符，node --check exit 0 ×2（OK:2） |
| 模块结构 | `'use strict'` IIFE :15-16；`if (window.BpvExtRun) return` :17；BpvHost 闸 :20-24；API :527；初始化 :528 |

挂载点实读（viewer.html:121，v37 既有行）：`<script defer src="/blueprint-view/assets/viewer-extrun.js" onerror="/* P5 模块未合并：静默 */"></script>`。

## 2. 文件所有权

`git diff --name-status b6a5143..33b048e`（基线 v37=b6a5143，merge-base=b6a5143）：

```
A  assets/viewer-extrun.js      (529 行)
A  docs/p6-extrun-design.md     (374 行)
A  docs/p6-extrun-review.md     (41 行)
```

- `git diff --numstat b6a5143..HEAD`：529/0、374/0、41/0 —— 纯新增；本轮再 + docs/p6-extrun-verify.md（本档）。
- `git diff b6a5143..HEAD -- viewer.html index.js client.js | Measure-Object -Line` → **0 行**：**零共享改动**（设计 §0 承诺）。
- 工作树 clean；本验证只新增本报告，不改任何代码；未新增依赖/构建产物。

## 3. 资源纪律（剥注释后 466 行，代码级 grep）

| 类别 | 计数 | 备注 |
|---|---|---|
| fetch | **1** | :412 `fetch(url,{credentials:'same-origin',cache:'no-store'})`；url :411 = `/studio/api/external-run?` + URLSearchParams({项目,id,视图:'工作'})；GET only |
| setTimeout | **1 处** | :394 排(ms) 单链；clearTimeout 在 开/读/换节点/收场/pagehide 处（:380/:393/:407/:452/:523） |
| setInterval / requestAnimationFrame / requestIdleCallback | 0 | — |
| MutationObserver / ResizeObserver / IntersectionObserver / EventSource / WebSocket | 0 | 不新开 SSE；bpv-frame 复用既有 viewer SSE |
| XMLHttpRequest / sendBeacon / 平台操作 / method:POST | 0 | 只读红线 |
| localStorage / sessionStorage / indexedDB | 0 | 不写存储 |
| innerHTML / insertAdjacentHTML / outerHTML / document.write / eval / new Function | 0 | 全 createElement + textContent |
| addEventListener 合计 10 | 元素级 5：supplement click :167、closeBtn :332、sel change :351、refresh :363、dlg close :367；入口 click 2（btn :494 / btn2 :503；运行时只装一条分支）；window 2（bpv-frame :512、pagehide :522）；document 1（visibilitychange :519） | — |
| document.hidden 守卫 | 1 | :397 隐藏时 排(10000) 重排（不开新请求） |
| 在途合并 | `在途` :405/:408 与 `待刷` :405 / flush :430,:438 | 同刻最多 1 个在飞 |

剥离方法：逐字符状态机去掉 /* */ 与 // 注释（保留字符串）后计数（%TEMP%\p3guide-grep.js）。头注释自述命中不计（`setInterval` 等只出现在注释）。

## 4. 设计判据 U1–U5 逐条（机械面）

判据原文 = docs/p6-extrun-design.md:270-276（预注册冻结，未改口径）。行号 = assets/viewer-extrun.js（529 行）。

| # | 判据 | 机械面证据 | 机械判定 |
|---|---|---|---|
| U1 | 入口/开合 | 入口 :491-510：`button#bpv-extrun-entry` type=button text「外部 run」+ title :493；有 #status 时 `st.parentNode.insertBefore(btn, st)` :498（#status 前），否则 header append :507；click :494-497 无项目 → host.status('先选中一个项目','warn') 不建框 ; 有项目 → 开()。`window.BpvExtRun = {version,open,close,refresh}` :527；幂等 :17；BpvHost 闸 :20-24。dialog :323-327 id/aria-labelledby；h3#bpv-extrun-title「外部 run」+ span「只读」:330-333；× → 关 :332；dlg close→收场 :367；关 :460-464；收场 :450-459 清 state/timer/引用+remove dialog | ✓（writer smoke G1.1–G1.14：API/入口位置/文案/style/监听/open/空态/close/warn；G11 idempotent） |
| U2 | 空态（当前真实面） | 候选过滤 :45-53（`!n.灰 && !n.队员 && n.类型 !== '普通' && n.类型 !== '专家'`）；开 :471-481：候选空 → 画空态() 后 `return`（不读）。画空态 :137-148：`data-extrun=empty` + 「当前项目没有外部节点（Codex / Claude Code）。…」；refresh 空态重新数候选 :445（关+开）；`读()` 空态 `if (!S.编号) return;` :406。无 select：建框只在 `S.候选.length > 1` 画 select :340 | ✓（writer smoke G1.8–G1.11：无 select、空态文本、空态无 fetch、无 timer；G13.1–13.2 空态刷新仍无 fetch） |
| U3 | 外部节点列表 + 请求形状 | select :340-353 `#bpv-extrun-node`，option value=号Of, text=号 名字，value=当前编号；默认 :58-75 起号 → `.nbrick.sel[data-brick]` → 候选[0]；change :375-389 → 改编号/++序/清在途待刷/clearTimeout/清数据/骨架/读；URL :411 `/studio/api/external-run?` + URLSearchParams({项目,id,视图:'工作'})；fetch :412 same-origin no-store；响应 :413-439 先序守卫、HTTP !ok→Error、JSON 捕获、data.ok 判、`S.数据 = data.value 或 {}` → 画数据；错→ #bpv-extrun-msg + data-tone=error（定消息 :112-117）；无 POST/平台操作/session | ✓（独立静态 53 + writer smoke G2.x：select 2 候选/默认=open(编号)/URL 参数逐字段/options/错误路径） |
| U4 | 只读五块 | 段() :150-155；画数据 :188-319：status（badge 状态+在跑/收尾中/第 N 次/时长文/执行者/模型+effort/原因/停因）、task（名字+pre 目标 或（无描述））、result（交回.结论+pre 正文 或「还没交回」）、artifacts（可用!==true→暂不可读取；空→暂无实时产物；列表 名字/位置/类型/字节/修改于/已删除）、steps（ol#bpv-extrun-steps，li data-kind，t s/kind/pre 文/码/在跑/中断/输出 details）、旧轮次 details#bpv-extrun-history :301-315、supplement :157-173。所有 textContent；空字段回落（—/无描述/还没交回/还没有执行步骤）:200,:219,:231,:271；HTML 当文字（无 innerHTML/outerHTML） | ✓（writer smoke G2.x–G9.x：五块文本/HTML 字面/缺字段/错误 tone） |
| U5 | 刷新/导航/收场 | 排(ms) :392-400 单 setTimeout；成功 :428 `(在跑===true 或 收尾===true) ? 3000 : 10000`；错误 10000 :423/:437；hidden→排(10000) :397；在途合并 :405，待刷 flush :430/:438；手动 刷新 :442-447（空态关+开重新数候选）；bpv-frame :512-518 同项目 读；visibilitychange :519-521；pagehide clear timer :522-524；序号 :409/:413/:417/:432；切项目 :404/:418（在途也对比）；收场 clearTimeout :452；supplement :157-173 / 导航 :175-185 仅 BpvNav.openSession(母.会话, S.项目)，无母→note :170，BpvNav 缺→warn :182 | ✓（writer smoke：3000/10000 定时 spy、在途合并、换节点 stale、关框无后续 fetch、pagehide、visibility、bpv-frame、supplement 导航 1 次且关框、noNav、no 母 note） |

补：U4 的 XSS 字面（含 `<img onerror=…>` 文本）在 writer smoke 的 XSS 夹具断言中 DOM 无 img、textContent 含原串；静态 stripped 0 `innerHTML`/`insertAdjacentHTML`。`data-tone=error` 由 `定消息(...,true)` setAttribute 实现（:112-117）。

## 5. 复核证据（本轮）

### 5.1 独立静态断言 — 53/53 PASS

- 自写 %TEMP%\p6extrun-verify-static.js：读分支真文件，剥注释后断言 53 条：fetch=1 与 URL 逐字段/options；无 POST/平台操作/localStorage/innerHTML；候选过滤/默认编号路径/select 文案；入口 id/text/before-#status；API/idempotent/BpvHost 闸；dialog id/aria/title 只读；五块 section 名；history/summary；supplement 文案与 openSession 调用；空态 + 无候选 return；setTimeout 1 / setInterval/observer/EventSource 0；3000/10000 三元；hidden 重排；在途合并/待刷 flush ×2；序号快照/双 then 守卫；切项目守卫；收场清理；bpv-frame/visibilitychange/pagehide 监听；空态读守卫；refresh 空态重新数候选；关+收场；close handler identity；缺块文案；原因/停因；时长文使用。
- 输出：`SUMMARY pass=53 fail=0`（exit 0）。

### 5.2 复跑 t99 writer vm+DOM stub 冒烟 — 101 assertions ALL PASS

- 运行 %TEMP%\extrun-smoke.cjs（其读本分支 assets/viewer-extrun.js；本轮未改脚本）→ `ALL SMOKE TESTS PASSED (101 assertions)`。
- 覆盖（样本）：G1.1–G1.14 API/入口/位置/文案/style/监听/open/空态无 select·无 fetch·无 timer/close 移除/无项目 warn；G2.x 夹具 2 外部候选、open(编号) 选择、URL 参数/options、五块文本/时长文/执行者/模型；G10.x supplement 导航/BpvNav 缺 warn；G11 幂等；G12 静态无 innerHTML/interval/observer/POST/平台操作；G13 空态刷新重新数候选仍无 fetch。
- 局限：**夹具面（假 DOM / 假 fetch）**，不是实网；当前项目 0 外部节点 → 真实 external-run 200 未观测（设计 §2.3/§5.2 已声明）。

### 5.3 局限

- 本轮只本地跑 node/grep/静态断言 + 重跑 writer 的 vm+DOM stub 冒烟；未部署、未发 studio 请求、未改数据、未改代码（唯一新增本报告）。
- U1/U2 可在部署后真机 UIA 盲验（入口 + 空态）；U3–U5 在无外部节点环境只能夹具/DevTools 内存夹具，不能写成实网通过。
- 未独立重写 DOM stub（writer extrun-smoke 已 101 断言，本轮重跑通过）；独立编写的是 53 条静态断言。

## 6. 设计已声明边界（原样带出，不阻塞；非新 finding）

- **当前项目 0 外部节点**：设计 §2.3/§5.2 已声明 → v1 当前真实可见面 = 入口 + 空态（U1/U2）；U3–U5 只能 vm/DOM 夹具与 in-viewer DevTools 内存夹具，**不作实网声称**。
- **API 存在性 = 源码实证**（studio index.js:5280 路由 + 外部run视图.js:73-89；GET / 项目或session + id + 视图=工作）；shell 外探全 401（鉴权先于路由，不能判存在）；真实 200 留 in-viewer 盲验。
- **上游 2.0.10 / GitHub main 的 外部run页.js 仍是旧对话流页**（README:17 的只读页源码无实现）→ v1 按 README 规格 + 现成「视图=工作」数据面自建；非像素对齐，设计 §1.2 已列证据。
- **3s/10s 轮询**：设计 §6.4 明确是「只在 dialog 开着期的一条 setTimeout、关即清」的例外；不是常驻定时器；模块 setTimeout 只有 :394 一处（grep）。
- **不做**：Markdown 渲染、旧轮次步骤正文、产物预览/缩略图、额度/已验证/未验证/交付异常/问题、上游 3s/10s 之外的额度刷新等 —— 设计 §6.7 已列。
- **顶栏更挤**：v1 加「外部 run」钮使 360 更宽 → 由并行 V headerfit 统一解（§6.8）；非本模块问题。
- 无新增 blocker/中/高/低 finding（t103 review PASS 无 findings）。

## 7. 判定

**PASS（机械面）** — p6/extrun（尖 33b048e，基线 b6a5143=v37）：node --check / 内联编译全过；纯新增 3 档 + 本报告、零共享改动（viewer.html/index.js/client.js diff 0 行）；资源纪律 fetch 1 / setTimeout 1 / 禁型全 0；U1–U5 机械面构件齐；独立静态断言 53/53 PASS + t99 writer vm+DOM 冒烟 101 assertions PASS。**t103 review PASS + 本机械 PASS → 可进合并流程**；并入部署后按设计 §5 做现场盲验（当前 U1/U2；U3–U5 夹具）。

（本轮只本地跑 node/grep/静态断言/重跑 writer vm 冒烟；未部署、未发 studio 请求、未改数据、未改代码——唯一新增本报告。）
