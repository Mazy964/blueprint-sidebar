# P1·P 方案审核模块机械验证（p1-planreview-verify，t34）

- 执行：t34（executor，2026-12-21 18:30）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p1-plan-review（分支 p1/plan-review，尖=9447f02）。
- 范围：**机械验证（不改代码）**——语法/内联编译/契约对照/文件所有权/设计验收判据逐条；运行时造数据+UIA 盲验不在本轮（design §4 已给姿势，判据 1–7 的运行时半边如实标待验）。

## 0. 结论一页

**PASS（机械面全过，零打回项）**：node --check ×2 exit0；viewer v33 内联 ×2 exit0；三个 POST 契约与权威 studio 源（平台入口.js:871-877）逐字段一致；分支纯新增 3 文件零改动既有代码（所有权净）；设计 8 判据机械面全具备（1–7 的运行时半边待造数据验，8 完全成立）。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-planreview.js（29401B）×2 | exit 0 ×2 |
| viewer.html（v33 基线）内联抽取（浏览器语义扫描）×2 | 两块（5478/66933 字符）node --check exit 0 ×2 |

## 2. 契约对照（模块 ↔ 权威 studio 源 blueprint-studio/src/平台入口.js）

| 动作 | 模块发送 | 权威入口 | 一致 |
|---|---|---|---|
| 确认方案 | host.平台操作({动作:'确认方案', 号})（:314） | :876 case '确认方案' → 方案号Of(要)（读 要.号）→ 新节点们 | ✓ |
| 撤方案 | host.平台操作({动作:'撤方案', 号})（:314） | :877 case '撤方案' → 撤方案(库, 方案号Of(要)) | ✓ |
| 改方案 | host.平台操作({动作:'改方案', 号, 节点们})（:331） | :871-873 case '改方案'：要.节点们 必须 Array（否则『方案的节点们要是一列』）+ 服务端 slice(0,50) | ✓（模块提交时取 getTree() 最新 节点们 :149-152，不缓存旧数组） |

宿主接口：模块消费 window.BpvHost（viewer.html:1716-1717，v33 既有：getTree/getProject/平台操作/loadTree/status）+ bpv-frame 事件（viewer.html:620 派发 ↔ 模块 :504 监听）——**接线全走 v33 既有预留，本分支零接线改动**。

## 3. 文件所有权

git diff --name-status master..p1/plan-review（merge-base=408f247 v33）：

```
A  assets/viewer-planreview.js   （t28，543 行）
A  docs/p1-planreview-design.md （t25）
A  docs/p1-planreview-review.md （t31）
```

**纯新增 3 文件**；viewer.html/index.js/client.js/既有 assets 零改动；工作树 clean。挂载点 viewer.html:105（defer+onerror 静默）为 v33 既有行，实读确认。

## 4. 设计验收判据逐条（design §4；机械面=判据所需代码构件是否齐备）

| # | 判据 | 机械面证据 | 判定 |
|---|---|---|---|
| 1 | 灰卡下挂审核条：文案含『谁 提的分工方案』『新建 N 个』+ 确认/不要/＋新增（+改）钮 | 灌条 :179-199——textContent=「谁 提的分工方案 · 方案几样()」；四钮 data-do=no/yes/add/edit（不要/确认[primary]/＋新增节点/改）；灰砖定位 .nbrick[data-brick^=方案:号:]（:202-210，转义 ：203）；待改/待删 fallback（:213-228） | 构件齐 ✓（运行时文案/位置待造数据） |
| 2 | 确认 → 灰卡消失、真节点建成 | 定方案 :309-323——POST 确认方案{号}→成功 建后即读 loadTree（:317）→树推清灰卡；value.新节点们 进成功文案 | ✓ |
| 3 | 不要 → 撤方案、不建节点 | 同 定方案(false)——POST 撤方案{号}（:314）+loadTree | ✓ |
| 4 | ＋新增 → 灰卡多一张 | 方案加一个（:93）→改方案整份（:331），键=新键（:72） | ✓ |
| 5 | 改名字 → 灰卡更新 | 方案换一个（:102，键/接在不动）→改方案整份 | ✓ |
| 6 | 失败/过期：message 落状态栏不崩 | :315/:332 果.message 原文 提示(error)；过期方案 最新方案 null 只 warn 不发（:149-152 取最新，缺则拦） | ✓ |
| 7 | 防重复：连点只发一次 | busy[号]（:49）守卫（:310/:327）+ try/finally 清（:322/:339） | ✓ |
| 8 | 架构红线：只加新文件、无新定时器/连接 | §3 纯新增 3 文件；grep 实证零 setInterval/setTimeout/EventSource/WebSocket/innerHTML；1 个 MutationObserver（childList+subtree，:507-509）+ rAF 去抖（:484-485）+ pagehide disconnect 收场（:505） | **完全成立 ✓** |

**判据 1–7 的运行时半边（造方案行→UIA 点钮→信息.db 对账）**：非本轮机械范围；姿势照 design §4（信息.db 方案 表插 行 号='FT-审核测试'…，先备份）——留给运行时验收任务/用户。t31 已另做 vm 冒烟 34/34（条渲染/POST 形状/busy/幂等/收场）作代码行为背书。

## 5. 边界与备注

- 本轮**零代码改动**（唯一产物=本报告，commit 到本分支）；未跑任何业务请求、未动测试项目/信息.db。
- t31 findings 低级×3（L1 nowrap 溢出/L2 摆位 O(P×N×8)/L3 中文硬编码）不阻塞，原样带出。
- 纯函数八件（新键/方案加一个/方案换一个/方案拿掉/项Of/方案串/方案说明/方案几样）的逐行等价已由 t31 对照 canvas:4911-4965 完成并 PASS；本轮不重复。

## 6. 判定

**PASS——p1/plan-review（9447f02）机械验证全过，可进合并流程（按团队门禁：t31 review PASS + 本机械验证 PASS）。**