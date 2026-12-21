# P5·V 窄屏 header 适配机械验证（p6-headerfit-verify，t108）

- 执行：t108（writer-ds2，2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p6-headerfit（分支 p6/headerfit，尖=fa244cf，基线 b6a5143=v37）。
- 范围：**机械验证（不改代码）**——node --check / 内联编译 / 文件所有权 / 资源纪律 grep / 设计判据 V1–V5 的机械面；独立 Node vm 行为测试（27 断言）+ 复跑 t100 writer 的真 Chrome CDP 验证 harness（bpv_headerfit_verify.mjs，HEADERFIT VERIFY PASS）。**部署后现场 UIA 盲验留验证轮。**
- 证据脚本（%TEMP%，未入库）：p6headerfit-verify-vm.js（本轮独立写）· bpv_headerfit_verify.mjs（writer，重跑）· bpv-headerfit-verify.json（重跑产物）· p3guide-extract-inline.js · p3guide-grep.js。

## 0. 结论一页

**判定：PASS（机械面全过，可进合并流程）。**

- `node --check assets/viewer-headerfit.js` ×2 exit 0；viewer.html 内联 2 块（5478 / 68267 字符）×2 exit 0（OK:2）。
- 文件所有权：b6a5143..fa244cf = **A 3 档 + 本报告**（assets/viewer-headerfit.js 95 行 / docs/p6-headerfit-design.md 154 / docs/p6-headerfit-review.md 54 / 本档）；**viewer.html / index.js / client.js diff 0 行**；viewer.html:122 挂载点为 v37 既有行；工作树 clean。
- 资源纪律（剥注释后 77 行）：fetch/XMLHttpRequest/EventSource/WebSocket/sendBeacon、setInterval/setTimeout/requestAnimationFrame/requestIdleCallback、MutationObserver/IntersectionObserver、localStorage/sessionStorage/indexedDB、innerHTML/insertAdjacentHTML/document.write、eval/new Function **全部 0**；ResizeObserver 恰 1 实例（另 1 处 typeof 检查 + 1 处提示串）；window.addEventListener 2（resize 兜底 + pagehide once）；document.addEventListener 0；createElement 1（style）；matchMedia 1。
- 设计判据 V1–V5 机械面逐条有构件（§4）；独立 vm 27/27 PASS；真 Chrome CDP harness 重跑 **HEADERFIT VERIFY PASS**（360/420/609：scrollW=clientW=innerW、书钮 26×26 在视口、12/12 inside/hit、viewport.top>=header.bottom；641/800 active=false 原样式）。
- **无 blocker/高/中 finding**；t104 review PASS 的 1 条 LOW 非阻塞观察（回退 resize 监听未在 pagehide 移除）原样带出。宽屏 641/800 的既有 vp.top=37 与 header 高重叠（gap 负）是设计 §4 已声明的 v37 先存问题、不在 V5 必过线（§6 备注）。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-headerfit.js（3946 B，95 行，sha256 5D91A8A1…17F9） ×2 | exit 0 ×2 |
| viewer.html 内联抽取 ×2 | 第 1 块 5478 字符、第 2 块 68267 字符，node --check exit 0 ×2（OK:2） |
| 模块结构 | `'use strict'` IIFE :9-10；window/document 缺 → return :11；`if (window.BpvHeaderFit) return` :12；VERSION/MAX_WIDTH/MQ/CSS :14-27；API :93 |

挂载点实读（viewer.html:122，v37 既有行）：`<script defer src="/blueprint-view/assets/viewer-headerfit.js" onerror="/* P5 模块未合并：静默 */"></script>`。

## 2. 文件所有权

`git diff --name-status b6a5143..fa244cf`（基线 v37=b6a5143，merge-base=b6a5143）：

```
A  assets/viewer-headerfit.js     (95 行)
A  docs/p6-headerfit-design.md    (154 行)
A  docs/p6-headerfit-review.md    (54 行)
```

- `git diff --numstat b6a5143..HEAD`：95/0、154/0、54/0 —— 纯新增；本轮再 + docs/p6-headerfit-verify.md（本档）。
- `git diff b6a5143..HEAD -- viewer.html index.js client.js | Measure-Object -Line` → **0 行**：**零共享改动**（设计 §0 承诺）。
- 工作树 clean；本验证只新增本报告，不改任何代码；未新增依赖/构建产物。

## 3. 资源纪律（剥注释后 77 行，代码级 grep）

| 类别 | 计数 | 备注 |
|---|---|---|
| fetch / XMLHttpRequest / EventSource / WebSocket / sendBeacon | 0 | 纯布局模块，无网络 |
| setInterval / setTimeout / requestAnimationFrame / requestIdleCallback | 0 | 无定时器/无轮询 |
| MutationObserver / IntersectionObserver | 0 | — |
| ResizeObserver | 1 实例 | :78 `new ResizeObserver(function(){同步();})` + :79 observe(header)；无 RO 时 :81 回退 window resize |
| localStorage / sessionStorage / indexedDB | 0 | — |
| innerHTML / insertAdjacentHTML / document.write | 0 | 只 1 个 style textContent |
| eval / new Function | 0 | — |
| window.addEventListener | 2 | resize 兜底 :69；pagehide once :89 |
| document.addEventListener | 0 | — |
| createElement / textContent | 1 / 1 | `createElement('style')` + `tag.textContent = CSS` |
| matchMedia | 1 | MQ=`(max-width: 640px)` :16/:31；active() 用同一断点 :37-42 |

剥离方法：逐字符状态机去掉 /* */ 与 // 注释（保留字符串）后计数（%TEMP%\p3guide-grep.js）。头注释自述命中不计。

## 4. 设计判据 V1–V5 逐条（机械面 + 重跑证据）

判据原文 = docs/p6-headerfit-design.md:126-138（预注册冻结，未改口径）。行号 = assets/viewer-headerfit.js。

| # | 判据 | 机械面证据 | 判定 |
|---|---|---|---|
| V1 | 360 核心 | CSS 全在 `@media (max-width: 640px)` :18-27（wrap/gap/padding、button nowrap 紧凑、guide 26×26、select、#status 整行、#viewport top var）；JS sync :44-50 + RO :77-82 把 ceil(h) 写 `--bpv-hf-top`。Chrome 重跑：EMPTY 360 sw=360 cw=360 hh=65.78 vpTop=66 gap=0.22 guide 307–333 26×26 inside12 hit12；SHORT 360 hh=96.17 vp97 gap0.83 guide73–99 inside/hit12 | ✓ |
| V2 | 420 同 V1 | Chrome：EMPTY 420 sw=420 cw=420 hh65.78 vp66 gap0.22 guide237–263 inside12 hit12；SHORT 420 hh65.78；额外 EMPTY 430/400 同样 sw=cw=innerW inside/hit 12 | ✓ |
| V3 | 609 不破坏（且现状已溢出必须一起修） | Chrome SHORT 609（#proj=测试项目）：sw=609 cw=609 hh65.78 vp66 gap0.22 guide 120–146 26×26 inside12 hit12（设计期基线 615>609）；a11y/DOM：模块只向 head 插 1 个 style，不动 header 子节点/文本/aria-label/顺序（源码无 childList 变更；#bpv-guide-open 仍 aria-label 使用说明）。 | ✓（基线 615 引自设计期实测，本轮未回退未注入态复测） |
| V4 | 三档控件可点且不遮 | Chrome 重跑：EMPTY 609/430/420/400/360/320 + SHORT 609/420/360 + STRESS 609/420/360 每档 `inside=12 hit=12`；guide 中心命中（elementFromPoint）、`GUIDE click open=true state=true`；DOM 顺序未动（静态）；stress 整体 sw=cw=innerW、#status 仍 nowrap/ellipsis/overflow hidden + flex:1 1 100%（:23-24） | ✓（status 单项 scrollWidth 未单独采，整体无溢+静态规则佐证） |
| V5 | 宽屏/共享面/资源/幂等 | ① 641/800（Chrome）：active=false、flexWrap=nowrap、btn font 12px、header padding 6px 10px（原 CSS）；全部规则在 media 内 → 宽屏不命中。② 所有权见 §2：仅 A 3 档+本报告；viewer.html:122 挂载原样；`BpvHeaderFit.version===1`（LOADED）。③ 资源见 §3；双载 Chrome：styles=1 ro(new)=0 ver=1 active=true；独立 vm E：同对象、1 style、1 RO。④ node --check exit0。 | ✓ |

补：`#viewport { top: var(--bpv-hf-top, 37px); }` 的回退 37px 与 viewer.html:151 原 `top:37px` 一致（源码静态）；`--bpv-hf-top` 宽屏仍被 set 但只有 ≤640 规则消费。

## 5. 复核证据（本轮独立跑）

### 5.1 独立 Node vm 行为测试 — 27/27 PASS

- 自写 %TEMP%\p6headerfit-verify-vm.js（假 window/document/ResizeObserver/matchMedia；加载分支真文件）：
  - A：API {version:1,active,refresh}；恰 1 个 `style#bpv-headerfit-style`；CSS 以 `@media (max-width: 640px) {` 开头并以 `}` 收束；7 条规则逐字在；sync 65.78→66px；1 个 RO 且 observe(header)；RO 回调/refresh 重同步；active true（mq matches）。
  - B：RO 回调 96.17→97px；refresh 88.97→89px、119.36→120px、0→0px（clamp）。
  - C：无 RO → window resize 监听 1 个；无 matchMedia → active() 用 innerWidth<=640（420 true / 800 false）。
  - D：pagehide 监听 1；调用后 RO.disconnect 被调 1 次。
  - E：同 context 再载 → 同一 BpvHeaderFit 对象、1 style、RO 实例数不变。
  - F：header 缺失 → 不抛、API 仍暴露、无 style。
- 输出末行 `SUMMARY pass=27 fail=0`（exit 0）。

### 5.2 真 Chrome CDP harness 重跑 — HEADERFIT VERIFY PASS

- 运行 %TEMP%\bpv_headerfit_verify.mjs（t100 writer 的；起本地静态服、Chrome headless 609 起、逐档 Emulation.setDeviceMetricsOverride 760 高；本轮未改脚本）→ 全部 assert 通过、`EXCEPTIONS []`。
- 关键实测：

| 档 | sw/cw | headerH | vpTop/gap | guide rect | inside/hit |
|---|---|---|---|---|---|
| EMPTY 609 | 609/609 | 65.78 | 66 / 0.22 | 73–99 (26×26) | 12 / 12 |
| EMPTY 420 | 420/420 | 65.78 | 66 / 0.22 | 237–263 | 12 / 12 |
| EMPTY 360 | 360/360 | 65.78 | 66 / 0.22 | 307–333 | 12 / 12 |
| EMPTY 320 | 320/320 | 96.17 | 97 / 0.83 | 73–99 | 12 / 12 |
| SHORT 609（测试项目） | 609/609 | 65.78 | 66 / 0.22 | 120–146 | 12 / 12 |
| SHORT 360 | 360/360 | 96.17 | 97 / 0.83 | 73–99 | 12 / 12 |
| STRESS 609 | 609/609 | 88.97 | 89 / 0.03 | 178.5–204.5 | 12 / 12 |
| STRESS 360 | 360/360 | 119.36 | 120 / 0.64 | 120–146 | 12 / 12 |

- 另：EMPTY 430/400 12/12；SHORT 420 65.78 12/12；STRESS 420 88.97 12/12；WIDE 641/800 active=false、flexWrap=nowrap、btnFont=12px、header padding=6px 10px；REFRESH 在 360 把 cssVar 置 0 后 `BpvHeaderFit.refresh()` → 97px；GUIDE click → dialog open true → close；DOUBLELOAD styles=1 roNew=0 ver=1 active=true。
- LOADED：{fit:true, ver:1, style:1, controls:12, active:true, guide:true, guideBtn:true}。

### 5.3 局限

- Chrome harness 是本地静态服（不是部署后的 DSH 侧栏 iframe）；真实 UIA 文档树盲验留部署后。
- V3 的「基线 615>609」取自设计期实测（本 verify 未回退注入前状态基线复测）。
- V4 的 `#status` 单独 scrollWidth 未在 harness 字段中采（仅 stress 整体无溢 + 静态 CSS nowrap/ellipsis/overflow 规则）。
- 本轮只本地跑 node/grep/vm/headless Chrome（localhost harness）；未部署、未发 studio 请求、未改数据、未改代码——唯一新增本报告。

## 6. 备注 / 已声明边界（不阻塞）

- **t104 review LOW L3-1（原样带出）**：无 ResizeObserver 的回退 `window.addEventListener('resize', 同步)` 未在 pagehide 移除（`退订()` 只 disconnect observer）；仅兜底路径，pagehide 即卸载，无实际泄漏，review 判可不动。
- **宽屏 641/800 的 vpTop=37 与 header 高重叠（既有）**：Chrome 重跑 WIDE 641 `hh=99.75 gap=-62.75`、WIDE 800 `hh=61.38 gap=-24.37`。这是设计 §4 已声明的 v37 先存问题（媒体查询只到 640；V5 只要求 641+ 不命中/无新增规则），不是本模块引入，不在 V1–V5 必过线。
- **不逐像素保持 609 / 641–720 压力边界**：设计 §4 已列（609 原就 99.75 挤压/带项目名 615>609；本模块把 609 变成 65.78 紧凑两行 = 修复）。未改、不阻塞。
- 无 blocker / 高 / 中 / LOW 新 finding。

## 7. 判定

**PASS（机械面）** — p6/headerfit（尖 fa244cf，基线 b6a5143=v37）：node --check/内联编译全过；纯新增 3 档 + 本报告、零共享改动（viewer.html/index.js/client.js diff 0 行）；资源纪律除 1×ResizeObserver（+fallback resize）外全 0；V1–V5 机械面与 Chrome 重跑数值全过（360/420/609 sw=cw=innerW、guide 26×26 在视口、12/12 inside/hit、vpTop>=headerBottom；宽屏不命中；双载幂等）；独立 vm 27/27 PASS。**t104 review PASS + 本机械 PASS → 可进合并流程**；并入部署后按设计 §3 做现场盲验。

**带出**：review LOW L3-1（原样）；宽屏既有 vpTop 重叠（设计 §4 已声明）。

（本轮只本地跑 node/grep/vm/headless Chrome（localhost harness）；未部署、未发 studio 请求、未改数据、未改代码——唯一新增本报告。）
