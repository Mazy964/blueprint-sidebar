# P2·F 文件廊机械验证（p2-files-verify，t51）

- 执行：t51（executor，2026-12-21 19:55，attempt 2——attempt 1 因派发竞态撤销未开工）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p2-files（分支 p2/files，尖=03ad58c）。
- 范围：**机械验证（不改代码）**——node --check/内联编译/文件所有权（含确认无 index.js 路由分支）/资源纪律 grep/设计判据 F1–F8 机械面；实机 UIA+Network 盲验（备产=真跑一轮写文件）留合并部署后验证轮。

## 0. 结论一页

**PASS（机械面全过）**：模块 node --check ×2 exit0；viewer v34 内联 OK:2 exit0；**纯新增 3 文件零共享改动——index.js 路由分支确认不触发**（diff 无 index.js，设计结论『复用 studio 四端点』兑现）；资源=恰 3 fetch（materials/material-preview/artifact 动作，全设计内）+恰 1 IntersectionObserver（pagehide disconnect）+零定时器/EventSource/MutationObserver/innerHTML；幂等守卫在；F1–F8 机械面 8/8 构件齐。**t47 两 LOW findings 原样带出不阻塞**。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-files.js（28476B，518 行）×2 | exit 0 ×2 |
| viewer.html（v34 基线）内联抽取 ×2 | 两块（5478/66933 字符）node --check exit 0 ×2（OK:2） |

挂载点实读：viewer.html:110 `<script defer src=/blueprint-view/assets/viewer-files.js onerror=静默>` 为 v34 既有行（P2 四挂载点 :107-110 完结）；BpvHost 既有——**零接线改动**。

## 2. 文件所有权（含 index.js 路由条件分支）

git diff --name-status master..p2/files（merge-base=9861c28 v34）：

```
A  assets/viewer-files.js（t43，518 行）
A  docs/p2-files-design.md（t39）
A  docs/p2-files-review.md（t47）
```

**纯新增 3 文件；index.js 零改动——任务书条件分支『若 index.js 有路由』不触发**（设计 §②结论：复用 /studio/api materials / material-preview / artifact-open / artifact-reveal 四现成端点，零新路由——机械面证实：diff 无 index.js 且模块 fetch 全部指向 /studio/api/*，无自建路由面 → 无路径穿越新增面（path 来自服务端 item.path）。工作树 clean。

## 3. 资源纪律（剥注释 496 行代码级 grep）

- **零 setInterval/setTimeout/EventSource/MutationObserver/innerHTML**（唯一命中=头注释自述）；
- **fetch 恰 3**（全设计内）：GET materials（:367 params）/ GET material-preview（:172）/ POST `/studio/api/<端点>`（artifact-open/artifact-reveal，:199 body）——绝对路径+credentials；
- **观察者恰 1**：IntersectionObserver（懒加载 rootMargin 120px、并发 3、AbortController；无 observer 降级预案）+ **pagehide disconnect+入口撤**（B5 纪律有——对比 addplus 的 J-L2，本模块已备）；
- blob 生命周期：createObjectURL 登记册全数 revoke（:479-481 一带）；幂等守卫 `if (window.BpvFiles) return`；bpv-frame 监听事件驱动刷新（:422-429，revision 防过期）。

## 4. 设计验收判据 F1–F8 逐条（机械面=判据所需代码构件）

| # | 判据 | 机械面证据 | 判定 |
|---|---|---|---|
| F1 | 零污染入口 | .bpv-f-entry 左下 fixed（:476 left/bottom 14px，与 Q 角标右下零坐标耦合）；dialog 生命周期=开才建、关即拆 | 构件齐 ✓ |
| F2 | 列表端到端 | :367 GET materials params={session, view:'used', scope, offset, limit(LIMIT=60)}——设计 §2.1 逐字段 | ✓ |
| F3 | 16:9 卡 | :491 `.bpv-f-preview { aspect-ratio: 16 / 9 }`（.artifact-tile 语义照抄）+title 悬停全息 | ✓ |
| F4 | 图片预览 | :172 GET material-preview {session,path}→blob→createObjectURL→img（404→预览不可用） | ✓ |
| F5/F6 | 打开/定位 | :199 POST body {session, path} → :216/:218 artifact-open/artifact-reveal（message 原文落 status） | ✓ |
| F7 | 搜索/筛选/分页 | :289 Enter→query（IME 守卫）/:298 kind/:309-310 offset±LIMIT（more+total 双保险） | ✓ |
| F8 | 事件刷新 | :422-429 bpv-frame busy:false / 当前项目 tree 帧→静默重读（revision 防过期）——替代上游轮询的零定时器诚实偏离，设计 §⑦已声明 | ✓ |

**F1–F8 的运行时半边**（备产=对节点说写 test.png 真跑一轮；UIA+Network 逐字段断言）留合并部署后验证轮；t43 vm 冒烟 43/43 已覆盖其行为面（含两实现期真 bug 的修复复验）。

## 5. 边界与备注

- 本轮**零代码改动**（唯一产物=本报告，commit 到本分支）；未跑任何业务请求、未动测试项目。
- t47 findings LOW×2 原样带出不阻塞：LOW-1 预览释放(false) 在网格清空前调用致 entries 滞留一世代（blob 已 revoke 非泄漏）；LOW-2 url 卡仍渲染定位钮（path=undefined 服务端报错，可隐藏）——建议并入下轮顺修批（与 addplus J-L1/J-L2、inbox I-L1 同批）。
- 端点字段/响应形状的逐行对照已由 t39 设计+t47 review 完成（index.js:5290-5295）；本轮独立复核抽样（fetch 三形态/params/POST body/CSS/事件刷新/资源）全部命中。
- attempt 记录：attempt 1（c00ba886…）因派发竞态被系统撤销（claim 返回旧 id 而 update 判 stale，未做任何工作即停手上报）；本轮为 attempt 2 全新执行。

## 6. 判定

**PASS——p2/files（03ad58c）机械验证全过：t47 review PASS + 本机械 PASS 双门齐，可进合并流程；实机 F1–F8 留合并部署后按设计 §5 盲验（含备产姿势）。LOW-1/LOW-2 如实带出待下轮顺修。**