# P2·H 空图首页机械验证（p2-home-verify，t48）

- 执行：t48（executor，2026-12-21 19:4x）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p2-home（分支 p2/home，尖=796e423）。
- 范围：**机械验证（不改代码）**——node --check/内联编译/文件所有权/资源纪律 grep/设计判据 H1–H8 机械面；运行时盲验（造数=空项目删光+第二项目切换）留合并部署后验证轮。

## 0. 结论一页

**PASS（机械面全过，零打回项）**：模块 node --check ×2 exit0；viewer v34 基线内联 OK:2 exit0；纯新增 3 文件零共享改动（挂载点 viewer.html:107 为 v34 既有）；资源纪律代码级 grep 零违规（fetch 仅 1 处=设计内 /api/projects 补齐，缓存+在途单条）；设计 H1–H8 机械面 8/8 构件齐（H8 完全成立）。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-home.js（19481B，345 行）×2 | exit 0 ×2 |
| viewer.html（v34 基线）内联抽取 ×2 | 两块（5478/66933 字符）node --check exit 0 ×2（OK:2） |

挂载点实读：viewer.html:107 `<script defer src=/blueprint-view/assets/viewer-home.js onerror=静默>` 为 v34 既有行（P2 四挂载点 :107-110）；BpvHost 既有——**零接线改动**。

## 2. 文件所有权

git diff --name-status master..p2/home（merge-base=9861c28 v34）：

```
A  assets/viewer-home.js （t40，345 行）
A  docs/p2-home-design.md（t36）
A  docs/p2-home-review.md（t44）
```

**纯新增 3 文件**——viewer.html/index.js/client.js/现有模块零改动；工作树 clean。

## 3. 资源纪律（代码级 grep，剥注释 307 行）

- **零 setInterval/setTimeout/EventSource/innerHTML**（唯一『bad』命中=头注释自述行，非代码）；
- **fetch 仅 1 处**：`/blueprint-view/api/projects`（credentials 同源）——设计 §2.4 的补齐通道，缓存+在途单条（t44 审查同判）；
- 观察者 ×1（MutationObserver，body childList+subtree——t44 已核的设计偏差：盖住 空→空切项目/首渲染 的 tick，签名幂等闭环；文件头 :28-32 注明理由）+ bpv-frame 监听 + pagehide disconnect 撤卡；
- 幂等守卫 `:43 if (window.BpvHome) return`；rAF 去抖（非定时器）；卡上 pointerdown stopPropagation 防 pan。

## 4. 设计验收判据 H1–H8 逐条（机械面=判据所需代码构件）

| # | 判据 | 机械面证据 | 判定 |
|---|---|---|---|
| H1 | 空项目出首页（标题三行+CTA+≤3 卡） | 判定 :141 `nodes.length===0`（+getProject 非空，与 viewer 空态 :531 同条件）；卡类 .bpv-home（:51）；标题三行逐字（One blueprint./The whole picture. Inter 栈+一张蓝图，掌控全局）+加第一个节点 CTA+最近卡 | 构件齐 ✓ |
| H2 | 加第一个节点→表单→卡消失 | CTA 转发 `#addnode` click（:147 钮查找+:150 转发）复用整条节点表单链；树推送经 bpv-frame/observer 重评→撤卡（:242） | ✓ |
| H3 | 最近卡切项目 | :158 `#proj` 设 value+派 change（复用 viewer selectProject 链）；先本地记最近（:154 注释锚 :713 监听链） | ✓ |
| H4 | 非空不出 | 判定非空分支→撤卡（:242-243 card.remove+removeChild 兜底） | ✓ |
| H5 | 删光回来 | 双路触发（bpv-frame rAF+observer）重评 0 节点→重建卡 | ✓ |
| H6 | 无历史补齐 | :70-105 localStorage bpv-home-recent（≤6 去重）+种子 bp-view-project+/api/projects 补齐（hasDb 过滤）——与上游 lastOpenedAt 的偏差按设计如实标注为本地近似 | ✓ |
| H7 | 不遮工具条 | 卡挂 #viewport（:258 getElementById('viewport')）——画布区，天然不遮 37px 顶部工具条 | ✓ |
| H8 | 幂等/资源 | :43 幂等守卫；§3 资源 grep 零违规+观察者有界+pagehide 收 | **完全成立 ✓** |

**H1–H7 的运行时半边**（造数=空项目删光+第二项目切换；UIA 文档树/DOM 断言/status pill 姿势已在设计 §5 预注册）留合并部署后验证轮；t40 已带 vm 冒烟 29/29（H1-H8 全行为+边界）背书。

## 5. 边界与备注

- 本轮**零代码改动**（唯一产物=本报告，commit 到本分支）；未跑任何业务请求、未动 localStorage/测试项目。
- t44 findings：无（review PASS）；1 条注记（observer 目标 stage→body，理由注明，非缺陷）原样带出。
- 标题文案/出现条件/转发链的逐行对照已由 t36 设计 + t44 review 完成（canvas:5500-5502/:8249/:5179）；本轮独立复核抽样（判定/挂点/转发/撤卡/最近/资源）全部命中。

## 6. 判定

**PASS——p2/home（796e423）机械验证全过：t44 review PASS + 本机械 PASS 双门齐，可进合并流程；运行时 H1–H7 留合并部署后按设计 §5 盲验。**