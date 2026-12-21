# P2·J 加号体系机械验证（p2-addplus-verify，t50）

- 执行：t50（executor，2026-12-21 19:5x）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p2-addplus（分支 p2/addplus，尖=591bb16）。
- 范围：**机械验证（不改代码）**——node --check/内联编译/文件所有权/资源纪律 grep/设计判据 M1–M4（机械组）逐条；实机 R1–R7 留合并部署后 UIA。

## 0. 结论一页

**PASS（机械面全过）**：模块 node --check ×2 exit0；viewer v34 内联 OK:2 exit0；纯新增 3 文件零共享改动（挂载点 viewer.html:109 v34 既有）；M1 无新 POST 写路径（模块零 POST，提交走既有表单 go()）；M2 资源=恰 1 fetch（GET ?加节点=1，设计内）+恰 1 MutationObserver+零定时器/连接；M3 幂等守卫在；M4 位置公式=上游 :7840-7841 逐项（:114-115）。**t46 两低级 findings 原样带出不阻塞**（J-L1 空钮静态 innerHTML 无插值无 XSS；J-L2 无 pagehide 收场——与 Wave1/2 模块 B5 纪律不一致，三行可补，见 §5）。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-addplus.js（15223B，291 行）×2 | exit 0 ×2 |
| viewer.html（v34 基线）内联抽取 ×2 | 两块（5478/66933 字符）node --check exit 0 ×2（OK:2） |

挂载点实读：viewer.html:109 `<script defer src=/blueprint-view/assets/viewer-addplus.js onerror=静默>` 为 v34 既有行（P2 四挂载点 :107-110）；BpvHost 既有——**零接线改动**（备选接线 BpvHost.加节点表单 在则优先直调：:173-174，不依赖）。

## 2. 文件所有权

git diff --name-status master..p2/addplus（merge-base=9861c28 v34）：

```
A  assets/viewer-addplus.js（t42，291 行）
A  docs/p2-addplus-design.md（t38）
A  docs/p2-addplus-review.md（t46）
```

**纯新增 3 文件**——viewer.html/index.js/client.js/现有模块零改动；工作树 clean。

## 3. 设计判据 M1–M4（机械组，预注册）逐条

| # | 判据 | 机械面证据 | 判定 |
|---|---|---|---|
| M1 | 契约不新 POST 写路径 | 代码级 grep：模块**零 POST/零 平台操作 写调用**（宿主() 仅作守卫）；唯一新增网络=GET /studio/api/platform?加节点=1（:fetch 1 处，credentials+no-store）；提交走既有表单 go()（服务端就绪闸兜底） | ✓ |
| M2 | 资源清单：恰 1 observer | 恰 1 MutationObserver（#stage childList+subtree+style/class，自激抑制=全自家批次跳过）+bpv-frame 兜底监听+各钮 pointerdown/click；**零 setInterval/常驻 setTimeout/EventSource**（仅头注释自述命中）；fetch 恰 1 | ✓ |
| M3 | 幂等 | :19 `if (window.BpvAdd) return` | ✓ |
| M4 | 位置公式 | 卡下 :114-115 `left=offsetLeft+offsetWidth/2-9`、`top=offsetTop+offsetHeight+6`——**=上游 canvas:7840-7841 逐项**；根排 :121+ max右+12 垂直居中-9；空图大加号挂 #viewport 居中 | ✓ |

**外置映射**：:33 executor→类型 7 项（claude_code→claude-code 两键不同形正确；未知键跳过不猜）；:203-222 GET 外部们→#node-type 追加『外置·名』option。

**R1–R7（实机组）**：三入口/pan 冻结/外置/回归面/树变化——留合并部署后 UIA 盲验（设计 §⑤ 姿势：aria-label invoke/Value pattern select/状态栏/差分）。

## 4. 资源纪律明细（剥注释 262 行代码级 grep）

- 零定时器/连接（命中 2 行均为头注释续行）；fetch 恰 1（GET 补数）；**模块无任何写请求**；
- 观察/监听清单：1 MutationObserver + window bpv-frame + 卡/根/空三类加号钮各 pointerdown（stopPropagation 防 pan，上游 :7786 同款）+ click；
- **J-L1（带出）**：空钮 :257 `空钮.innerHTML = '<i>＋</i><span>加第一个节点</span>'`——静态常量串、无插值无 XSS（t46 已判），但偏离全 textContent 纪律，两行可改 createElement；
- **J-L2（带出）**：无 pagehide 收场（观察器不 disconnect、钮不摘）——Wave1/2 模块（planreview/inbox/home）均有 pagehide disconnect 的 B5 纪律，本模块缺失属一致性问题；量级有界（钮随 DOM 归档回收），三行可补。

## 5. 边界与备注

- 本轮**零代码改动**（唯一产物=本报告，commit 到本分支）；未跑任何业务请求、未动测试项目。
- J-L1/J-L2 为 t46 review 低级 findings（不阻塞合并），建议与 inbox 的 I-L1 一并排入下一轮顺修批（各 2-3 行，改动限各自模块文件）。
- 位置公式/映射/锚点的逐行对照已由 t38 设计+t46 review 完成；本轮独立复核抽样（公式/映射/幂等/资源/零写路径）全部命中。

## 6. 判定

**PASS——p2/addplus（591bb16）机械验证全过：t46 review PASS + 本机械 PASS 双门齐，可进合并流程；实机 R1–R7 留合并部署后按设计 §⑤ 盲验。J-L1/J-L2 如实带出待下轮顺修。**