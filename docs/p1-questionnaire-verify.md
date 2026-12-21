# P1·Q 问卷模块机械验证（p1-questionnaire-verify，t33）

- 执行：t33（executor，2026-12-21 18:4x）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p1-questionnaire（分支 p1/questionnaire，尖=fde039e）。
- 范围：**机械验证（不改代码）**——语法/内联编译/respond 契约与帧字段对照/文件所有权/设计判据 A1–A7 逐条（机械面）；UIA 实机验证按任务书留到合并部署后（design §5 盲验姿势照用）。

## 0. 结论一页

**PASS（机械面全过，零打回项）**：模块 node --check ×2 exit0；viewer v33 内联 ×2 exit0；respond 三形态（答/撤/批准）+ attention.seen 载荷与权威 studio 源（index.js:4253-4298/:4243-4248 + 问答.js:33-43 验人工回答）逐字段一致；帧四型（ask/ask_done/ask_seen/hello）处理与补发去重代码齐备；分支纯新增 3 文件零共享改动；设计 A1–A7 机械面 7/7 构件齐（运行时半边留合并后 UIA）。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-questionnaire.js（28987B，534 行）×2 | exit 0 ×2 |
| viewer.html（v33 基线）内联抽取（浏览器语义扫描）×2 | 两块（5478/66933 字符）node --check exit 0 ×2（OK:2） |

挂载点实读：viewer.html:104 `<script defer src=/blueprint-view/assets/viewer-questionnaire.js onerror=静默>` 为 v33 既有行；BpvHost（viewer:1716-1717）与 bpv-frame 派发（viewer:620）均为 v33 既有——**本分支零接线改动**。

## 2. 契约对照（模块 ↔ 权威 studio 源）

### 2.1 respond 三形态（POST /studio/api/rpc，模块自有 fetch 绝对路径+credentials :129-132）

| 形态 | 模块发送 | 权威入口（index.js:4253-4298） | 一致 |
|---|---|---|---|
| 答问卷 | rpc({method:'respond', rpcId, value:{answer:{answers}}}）（:427） | :4292-4295 v.answer.answers 数组 → 验人工回答（问答.js:33-43：answers 数=questions 数/id 唯一/selected⊆labels 无重复/单选≤1/custom 字符串） | ✓ |
| 撤 | rpc({method:'respond', rpcId, cancel:true})（:451） | :4280-4283 want.cancel→口.撤（approval 撤不了 :4281） | ✓ |
| 批准 | rpc({method:'respond', rpcId, value:{outcome}})（:414） | :4286-4290 outcome 只收 allowed-once|rejected（bad-response 分支） | ✓ |
| attention.seen | rpc({method:'attention.seen', payload:{sessionId, rpcIds}})（:154，按 session 分组） | :4243-4248 标记提醒已读(payload.sessionId/rpcIds) | ✓ |

### 2.2 帧字段（模块 :74-107 唯一入口=bpv-frame 事件）

| 帧 | 模块处理 | 与设计/上游一致 |
|---|---|---|
| blueprint.ask | 入 待答 表，读 rpcId/session/questions；**补发帧按 rpcId 去重**（:83 f.补发===true && 已在表→跳过） | ✓（问答链.js:35-41） |
| blueprint.ask_done | 收尾(rpcId, outcome)（:89）→删表/角标减/正答收卡/状态栏 已回答|已撤回（:110-124） | ✓（:77-79） |
| blueprint.ask_seen | 本地标已读（:90-91，rpcIds 数组） | ✓（:20） |
| blueprint.hello | 同步重置清表重建（:79/:100-107——服务端 hello 后全量补发天然去重） | ✓（index.js:5077/:5083-5084） |

失败三分支（not-pending 中性静默收尾+调用方中性 warn；bad-response/持久分支 message 原文 error 卡保留）代码位 :19 注释与 t27 冒烟修复记录一致；t30 review 已逐分支对齐。

## 3. 文件所有权

git diff --name-status master..p1/questionnaire（merge-base=408f247 v33）：

```
A  assets/viewer-questionnaire.js （t27，534 行）
A  docs/p1-questionnaire-design.md（t24）
A  docs/p1-questionnaire-review.md（t30）
```

**纯新增 3 文件**——viewer.html/index.js/client.js/现有模块零改动（超出『只新增 assets/viewer-questionnaire.js』的判读：两个 docs 是 t24/t30 的正当交付物，非共享代码改动）；工作树 clean。资源红线 grep：零 setInterval/EventSource/MutationObserver/innerHTML（仅 :24 注释自述命中）。

## 4. 设计验收判据 A1–A7 逐条（机械面=判据所需代码构件）

| # | 判据 | 机械面证据 | 判定 |
|---|---|---|---|
| A1 | 无问题零足迹 | 画角标 :164-181——count=0 → 角标.remove() 整元素摘除（:167-169） | 构件齐 ✓ |
| A2 | 端到端答题 | 帧入口 :75→ask 入表 :80-83→开卡 :191→答题草稿 {selected,custom}（:288/:332）→提交 :427 respond→ask_done :89 收尾 :111-124（成功等 ask_done 不本地先删+在飞守卫 :69） | 构件齐 ✓（运行时按 design §5 盲验姿势） |
| A3 | 多选+自填 | 草稿结构 selected[]+custom（:288/:332）；answers 载荷逐字段=验人工回答面（§2.1） | ✓ |
| A4 | 撤 | :451 {cancel:true}→收尾 outcome=cancelled 状态栏 已撤回（:119） | ✓ |
| A5 | 过期 not-pending | 收尾(静默) 路径 :116-117——不被 success 覆盖、卡移除、调用方中性 warn | ✓ |
| A6 | 重连补发 | hello→同步重置（:79/:100-107）+补发帧 rpcId 去重（:83） | ✓ |
| A7 | 不遮砖 | .bpv-q-badge CSS（:473）：position:fixed; right/bottom:14px; z-index:90——右下角小 pill，不叠 #stage 砖区 | ✓ |

**A1–A7 的运行时半边**（真链路触发=对节点说让节点调 ask_user_question、Network respond 载荷、断连重连）留合并部署后的 UIA 实机验证轮（任务书明示）；t27 已带 vm 冒烟 22/22+折叠 4/4 作行为背书。

## 5. 边界与备注

- 本轮**零代码改动**（唯一产物=本报告，commit 到本分支）；未跑任何业务请求、未触发任何问卷链路。
- t30 findings LOW×2（LOW-1 无 window/document 容错门未落——浏览器无影响；LOW-2 项目外缺『（当前项目外）』后缀——纯文案）原样带出不阻塞。
- 帧字段/校验面的逐行对照已由 t24 设计+ t30 review 完成（问答链.js/问答.js/问题恢复.js/index.js 五处）；本轮做独立复核抽样（respond 三形态+帧四型+去重+hello 重置）全部命中。

## 6. 判定

**PASS——p1/questionnaire（fde039e）机械验证全过：t30 review PASS + 本机械 PASS 双门齐，可进合并流程；UIA 实机验证（A1–A7 运行时半边）按计划留合并部署后。**