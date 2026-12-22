# W13·E Esc 边界 D1/D2 机械验证（w13-esc-verify，t177）

- 执行：t177 executor-ds（2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p13-convo，分支 p13/convo，尖 4f51c6c（t176 review）；W13-E 基线 ba23081（t174 验尾）→ 实现 c52165c（t175）→ review 4f51c6c；master / merge-base = 6d4c8ae（v43）。
- 范围：机械验证（不改代码）——node --check、viewer v43 两段内联编译、W13-E 文件所有权、D2 静态+独立 VM（含与 ba23081 旧码对比）、D1 文档/引用/README/design 对位、资源纪律。真机 Esc/iframe 生命周期盲验未做，本轮不声称。
- 本轮唯一产物 = 本报告（commit 到 p13/convo，仅 docs 新增）；未改源码、未起 viewer、未触碰真实项目。

## 0. 结论一页

**PASS（机械面全过）**

- 语法：node --check assets/viewer-escstop.js（236 行 / 11237 B / blob 767790f…）×2 exit 0；viewer.html 两段内联（inline#1 行340起 5580 字符；inline#2 行437起 69386 字符）node --check exit 0（OK:2，合计 74966 字符）；git diff --check ba23081..HEAD exit 0。
- 所有权（W13-E diff ba23081..HEAD）：M README.md (1/0)、M assets/viewer-escstop.js (27/15)、A docs/esc-boundary.md (47/0)、M docs/p5-escstop-design.md (5/4)、A docs/w13-esc-review.md (25/0)；实现 commit c52165c（父 ba23081）= 前 4 文件 +80/−19（与 t175 报告一致）；仅 1 个代码文件 assets/viewer-escstop.js；无 viewer.html/其它 assets 改动；viewer.html:117 挂载行原样；worktree clean。
- D2 静态+VM PASS：新增 视图会话() :77-85、同会话唯一(list,s) :87-93、选中节点() :96-110 回退；候选恰 1 直接返回；候选 >1 仍走原 BpvNav session 仲裁；**只有候选 0** 才 视图会话→同会话唯一(tree.nodes)（0/多 → null）；可停() 闸仍在 onKey :185 / 只读目标 :209。独立 VM 27 项 exit0（含新 vs 旧码 candidate≥1 行为等价、candidate0 回退新增）。
- D1 文档 PASS：docs/esc-boundary.md 47 行覆盖「何时有效 / 何时不适用（iframe 销毁→DSH 原生）/ D2 回退 / 上游为何无冲突」；引用行号（escstop :229/:77-85/:87-93/:96-110、viewer.html:117/:1491/:1508、client.js:249/:256 等）逐条与 HEAD 对上；README 指针 1 条；p5-escstop-design §2.1/:82/:3.2/§6 已同步（旧「0 → null」/「只作歧义仲裁」口径已改）。
- 独立静态断言 99 项 exit0；资源：viewer-escstop.js 基线→HEAD 危险 API 计数全持平（仅 BpvNav 引用 +2）；新增行无危险词；W13-E diff 的 escstop 5 hunks 全在 header/选中解析区（旧行 7/75/78/81/96，均 ≤96），未碰 onKey 守卫/停/资源段。
- findings：无。实机/浏览器（真 Esc、BpvNav.highlight 实际竞态窗、iframe 销毁后 Esc 归属）留盲验。

## 1. 语法 / 内联 / 所有权

| 项 | 结果 |
|---|---|
| node --check assets/viewer-escstop.js（236 行，11237 B，blob 767790fb4dbfdebb4bc02342e3a21cfb61d63915） | exit 0 ×2 |
| viewer.html 内联 2 段抽取 node --check | inline#1（行 340 起 5580 字符）exit 0；inline#2（行 437 起 69386 字符）exit 0；OK:2（合计 74966） |
| git diff --check ba23081..HEAD | exit 0 |
| git status --porcelain（报告前） | 空 |
| viewer.html:117 挂载行 | `<script defer src="/blueprint-view/assets/viewer-escstop.js" onerror="/* P4 模块未合并：静默 */"></script>` 原样 |
| escstop hunks | 5 个（旧行 7、75、78、81、96）；全在头部注释 + 选中解析函数区 |

`git diff --name-status / --numstat ba23081..HEAD`：

    M    README.md                     1/0
    M    assets/viewer-escstop.js     27/15
    A    docs/esc-boundary.md         47/0
    M    docs/p5-escstop-design.md     5/4
    A    docs/w13-esc-review.md       25/0

- 实现 commit c52165c（父 ba23081）文件 = 前 4 个（无 review doc）；HEAD^ = c52165c。
- `git diff --name-only ba23081..HEAD` 非 docs = ['README.md', 'assets/viewer-escstop.js']；无其它代码/资产。
- 文件行数/字节/hash：escstop 236 行 11237 B 767790f…；esc-boundary 47 行 4793 B 2509033…；README 117 行；p5-design 352 行；w13-review 25 行。

## 2. D2 代码对位（assets/viewer-escstop.js）

| 判据 / 位置 | HEAD 证据 |
|---|---|
| 视图会话() :77-85 | 读 `window.BpvNav.state().session`；null/''→null；字符串化返回；BpvNav 缺席/抛异常 try/catch→null |
| 同会话唯一(list,s) :87-93 | 遍历 list，`String(n.会话 == null ? '' : n.会话) === s` 计命中；`return 数 === 1 ? 命 : null;`（0/多→null） |
| 选中节点() :96-110 | 候选=选中候选(tree)；:101 候选 1→直接返回；:102 候选 >1→仅同会话唯一(候选,s) 仲裁、否→null（不回落 tree）；:105-107 候选 0 才 `var s=视图会话()`→`同会话唯一((tree && tree.nodes)||[], s)` |
| 可停闸不动 | :36-38 可停 原句（状态在做 && 类型 普通/专家）与 base 相同；onKey :185 `if (!node || !可停(node)) return;`；只读目标 :209 同闸 return null |
| 不破旧路径 | 候选 1 早退不变；候选 >1 走原仲裁；diff 5 hunks 都在 :96 之前（选择解析区）之外未改 onKey/停/监听段 |
| 资源 | 危险 API 计数基线→HEAD 全持平；仅 BpvNav 引用 +2；新增行无 danger |

### 2.1 独立 VM（27 项 exit0）

- 环境：最小 window/document 桩（sel brick getAttribute data-brick；BpvNav.state session 可设/null/抛；host getTree/getProject/平台操作/loadTree/status 记录；keydown 记录），分别跑 HEAD 与 base ba23081 代码。
- 结果：①候选 0、session=S1 唯一→target N1；Esc → preventDefault/stopImmediatePropagation、平台操作 1 次 {动作:'暂停',编号:'N1'}、loadTree P、success 状态含 N1。②唯一但状态「没开始」→ null、不消费、0 POST。③唯一但类型 codex（外置）→ null。④两节点同 session→歧义 null。⑤session null/''→null。⑥无 BpvNav→null；state 抛→null 不炸。⑦单候选优先于 nav session（sel N1、session S2 → N1）。⑧候选 >1：session 命中候选之一 → 该节点；session 只命中非候选 N3 → null（不回落 tree）；session 命中多个 → null；session null → null。
- 与 base 对比：candidate=1 / candidate>1 的 5 组场景新==旧（重构等价）；candidate0+唯一 session 旧=null、新=N1（D2 新增生效）。
- 覆盖计：含 host.getProject 抛→target catch null。

## 3. D1 文档 / 引用核验

| 项 | 证据 |
|---|---|
| docs/esc-boundary.md 47 行 | 四节：1 何时有效（viewer iframe 可见+焦点）；2 何时不适用（点卡→选节点→postMessage open-session→ws.openSession→DSH 切视图→右侧栏关闭/iframe 销毁，Esc 归 DSH 原生）；3 D2 回退；4 上游为什么没有这个冲突（左窗对话、常驻宿主 window）；5 证据与验证 |
| 关键句 | 「Esc 归当前可见面」「只有在 Blueprint 侧栏标签的 viewer iframe 活着、且键盘焦点在该文档里时」「候选 0 的 D2 回退」「候选 >1」「可停(node)」「iframe 被销毁」「对话里的 Esc 归 DSH 原生面」「常驻宿主 window」均在 |
| 文档行号引用 | 实读 HEAD：escstop:77 视图会话 / :87 同会话唯一 / :96 选中节点 / :229 window keydown capture / :185/:209 可停；viewer.html:117 挂载 / :1491 open-session postMessage / :1508 重打高亮；client.js:249 const ws / :256 ws.openSession(session) — 全部命中 |
| README 指针 | 1 条 markdown 链接 `[docs/esc-boundary.md](docs/esc-boundary.md)` + 「Esc 停止的边界」 |
| p5-escstop-design 同步 | 「W13·E D2」「歧义仲裁 + 候选0回退」「多候选不回落」出现；旧「**只作歧义仲裁**」与旧步骤「4. 0 → null。」已替换；新步骤写 0 → 用 BpvNav.state().session 在整棵 tree.nodes 找唯一；§6 风险补 D2 边界 |
| review doc | docs/w13-esc-review.md 25 行存在（t176 PASS，无 findings） |

## 4. 资源纪律 / 无副作用

- viewer-escstop.js：setInterval/setTimeout/EventSource/WebSocket/MutationObserver/innerHTML/fetch(/XMLHttpRequest/localStorage/requestAnimationFrame/eval(/addEventListener 计数 base→HEAD 全部持平；BpvNav 引用 +2（视图会话/回退）；新增行无危险词。
- viewer-escstop 之外无代码改动；docs 只改 README/p5-design/esc-boundary + review。
- 未改页面/未起服务/未触真实数据。

## 5. 边界 / 未验项

- 未做（真浏览器/实机）：真实 Esc 键的 capture 消费、BpvNav.highlight 实际竞态窗、iframe 销毁后 Esc 归 DSH 原生面、键盘焦点/输入守卫、候选 >1 的真实 DOM 选择器。本轮静态+VM（桩）不替代实机。
- 无非阻断 findings 需重申；review t176 结论 PASS 无 findings。
- 结论依据：t176 review PASS + 本轮机械复核；本报告不改判据、不改代码。

## 6. 判定

**PASS —— p13/convo W13·E（ba23081..4f51c6c）机械面全过：node --check escstop exit0 ×2；viewer v43 内联 2 段 OK:2；所有权 = escstop.js +27/−15（5 hunks 均在 header/选中区） + esc-boundary/README/p5-design/review docs；D2 静态 99 断言 exit0 + 独立 VM 27 项 exit0（含旧码等价对比）；D1 文档与引用逐条对位成功；资源危险计数持平。可进合并流程；真机 Esc 盲验留后续。**
