# B2-lite 节点操作代码审查门（blueprint-b2lite-review-ops）

- 日期：2026-12-21；审查人：reviewer（审，只读）；任务：t5——t2 节点操作落地的**部署前审查闸门**（用户纪律 2026-12-21：团队写完必须代码审查）
- 审查对象：部署现场 `C:\Users\Ma Ziyu\.dsh\profiles\desktop\local-plugins\blueprint-sidebar-entry\`（viewer.html v24 + client.js v23，index.js 未动 v22）
- 对照基线：本仓库 0a009bb 提交版（t2 前状态；仓库工作树干净，仅新增 docs/ 未跟踪文件，基线可信）
- 审查方式：**纯只读**——逐行读现场三件套 + 对照 canvas/平台入口/启停/内核源码行号核契约 + 独立重跑语法检查；未发任何写请求

## 0. 结论一页

**判定：PASS —— 可部署。**

- 审查清单 ①-⑥ 全部通过（逐项证据见 §2）；**blocker 0 / 高 0 / 中 0 / 低 6**（见 §3，全部为可选加固项，不阻塞部署，可并入 t4 或下轮）
- 『必须修』清单：**空**——无需打回 writer，队长可直接放行部署（部署后按 ops-api §5 建议顺序人工过一遍 P0 点钮）
- t1 两坑（启停钮恒 disabled / 换类型钮恒不可点）补法与官方形状逐字段一致；删除确认文案口径正确（入回收站可恢复）；架构红线零触碰

## 1. diff 概览（现场 vs 0a009bb 基线）

| 文件 | 基线 | 现场 | 变化 |
|---|---|---|---|
| index.js | 8250 B / 162 行 | 同 hash（40D92C70） | **零改动**（v22；手术/路由/项目扫描原样） |
| client.js | 6672 B / 134 行 | 7952 B / 149 行 | +15 行：v23 头注释 + apply 内 open-session message 监听 + dispose 清理（client.js:106-116/:145）；注册块（:117-143）零改动 |
| viewer.html | 29846 B / 511 行 | 77351 B / 1154 行 | +643 行：--at-* 令牌体系+组件样式（:59-192）、令牌镜像+主题跟随（:272-299）、status tone 化（:266-271）、节点操作接线（:329-354）、平台操作/平台读 漏斗（:770-794）、启停/标记/条带（:796-841）、删除流+确认框（:843-914）、版本浮层（:916-980）、换类型表单（:982-1064）、方案项/不删了（:1066-1117）、选节点+postMessage（:1119-1147）、加节点表单增上一层（:636-739） |

junction 链核验：`node_modules\blueprint-sidebar-entry` → Junction → `local-plugins\blueprint-sidebar-entry`（硬约束①满足）；cordis.patch.yml『Blueprint 侧栏化』段原样（硬约束②满足）；index.js 未动=canvas 包仍只读+内存手术（硬约束③满足）。

## 2. 审查清单逐项核验

### ① 契约对照（docs/blueprint-b2lite-ops-api.md）——通过

| 按钮 | viewer 实现（现场行号） | 契约/官方依据 | 判定 |
|---|---|---|---|
| 启停 onToggle | operate（viewer:799-811）：POST `{项目, 动作, 编号}`，`action==="stop"?"暂停":"开始"` 映射（:805） | canvas:6646 映射、平台入口:862-863；渲染层枚举 start/stop 未直发 ✓ | ✓
| 全部启停条带 | 全部暂停/全部开始（viewer:824-841）：过滤 状态==="在做" / !灰且(没开始或停了)，Promise.all 逐个 operate | canvas:6651-6661 同款过滤+并发；空表提示文案同官方（:6653/:6660） | ✓
| 标记 onMark | 标记节点（viewer:814-821）：POST `{动作:"标记",编号,循环:true}` | canvas:7703、平台入口:865、内核节点:895-899（0/1/2 取模） | ✓
| 删除 onDeleteNode | 删节点流（viewer:846-870）：删节点预览→确认对话→删节点；`方案:` 前缀分流拿掉方案项（:341-344） | canvas:6664-6672/:7728、平台入口:852-860 | ✓
| 不删了 onUndoDelete | 不删了（viewer:1101-1117）：找待删方案项→改方案整份重发 | canvas:6780-6785、平台入口:871-875 | ✓
| ➕ 加子节点 | 加节点表单『上一层』下拉（viewer:677-695）→ addNode body 含 上一层（:642）；候选过滤 !灰/!队员/!待删 | canvas:6706-6716/:2702-2712、平台入口:362/:733-760；➕ 钮不画（属 canvas React 层，按取证结论） | ✓
| 版本 onOpenVersions | 开版本（viewer:920-972）：GET `{版本:号}` → dialog 列表（当前版禁用+title）→ 切版本 POST `{动作,编号,第几版}`（:973-980） | canvas:6689/:6696-6703、平台入口:1085/:878-883 | ✓
| 换类型 onSwitchType | 开换类型（viewer:986-1051）→ 换类型提交（:1052-1064）：POST `{动作:"改节点",编号,类型,大师}`，普通大师传空串（:1054）；『还没改什么』/『要挑一个自定义节点』守卫（:1053/:1055） | canvas:2722-2738（含 :2728 普通→空串、:2735/:2725 文案）、平台入口:761-797 | ✓
| 接入 onAttachIndependent | **不传**（viewer:351 注释+opts 无该键） | canvas:835 条件不满足→钮不画；ops-api §2.9 P2 建议第一版不传 | ✓
| 插槽 onOpenPlugins | **不传**（同上） | canvas:819 条件不满足→钮不画；ops-api §2.11 标注不可做 | ✓

P0/P1/P2 兑现度：P0 六项全接通（节点操作态/启停/标记/删除/加子节点/条带）；P1 三项全接通（onSelect+postMessage、版本、换类型）；P2——onUndoDelete **超出最低要求实现**（ops-api 标为可缓），onAttachIndependent/onOpenPlugins 按取证结论不传（不留哑按钮骗点击，诚实降级）。onPulse/onOpenDoc/onLocateStatus/onRefold/onGlobalModel 维持 no-op（viewer:352-353，与 ops-api §0 结尾清单一致）。

### ② t1 两坑补法——通过

- **节点操作态**（viewer:330-333）：`{ running: node ? node.状态 === "在做" : undefined, busy: !!node && !!busyOps[streamProject + "|" + node.号] }` —— 与 canvas:7699-7700 逐字段一致（running 判在做、busy 按 root|编号）。busy 重画机制核验：砖签含 操作态（canvas:773 `...(顶栏右签 ? [操作态] : [])`），刷新操作钮→mirror.render()（viewer:747-749）只重建签变了的砖——机制正确，busy 态能即时反映到钮。启停钮恒 disabled 坑解除（canvas:847 的 `typeof running !== "boolean"` 条件不再命中）。
- **能换类型**（viewer:334-336）：`!!(n && !n.灰 && !n.队员 && n.状态 === "没开始")` —— 与 canvas:2721 逐字一致；canvas:826/:955 的守卫链因此解除。另有服务端同文案双保险（viewer:989-991，平台入口:767）。

### ③ 删除确认文案——通过

- 确认框说明（viewer:857-859）：『它后面的 N 个节点会一起**移入回收站**，正在跑的会先停下。』/『正在跑的话会先停下。**移入回收站后可以恢复**。』——与官方可回收分支逐句对齐（canvas:4332-4334），确认钮文案『移入回收站』（canvas:4344 同款）；成功提示也带『（可恢复）』（viewer:869）。**未出现任何『不可恢复/无法恢复』字样**。语义与内核一致（删节点默认 回收:true，内核节点:698）。

### ④ 架构红线（mandate.md）与既有纪律——通过

- **架构链零触碰**：client.js 注册块（:117-143）与 iframe 承载（:51-59）逐字未动；index.js hash 级未动；viewer 桩/手术/history/SSE/三层隔离全部原样。新增改动全部落在可改区（apply 内监听+清理、viewer IIFE 内操作函数）。
- **B5/资源恒有界**：全文件仅 setInterval×1（轮询,:453）、setTimeout×2（回探:459/resize 防抖:559）、EventSource×1（:464）——与 v23 完全相同，零新增定时器/连接；新增的 2 个 MutationObserver（:296-297）有界（见 §3 F1 低级注记）。
- **IME 守卫**：节点表单 nameInput/infoArea keydown 判组合态（viewer:726/:731，F2 原样）；新表单（换类型/版本/确认）只用 select/按钮，无文本输入，无需守卫。
- **失败重建（F6）**：加节点失败重开表单预填（viewer:647，含上一层）✓；新建项目失败重开（:594/:598 原样）✓。换类型失败无重建（见 §3 F2 低级）。
- **fresh 漏斗**：loadProjects 仍带 ?fresh=1（viewer:411，F1 原样）✓。
- **绝对路径+凭据**：全部 5 处 fetch 均绝对路径+credentials same-origin（viewer:391-392/:411/:575/:774/:787-788），SSE withCredentials（:464）——审计 D1 红线无违反。

### ⑤ 语法级（审查人独立重跑）——通过

- `node --check client.js` → exit 0；`node --check index.js` → exit 0
- viewer.html 内联脚本抽取 ×2（4954 / 40807 字符）→ `node --check` ×2 全部 exit 0（与 writer 自报 OK:2 一致，独立复核成立）

### ⑥ UI 设计语言粗核——通过

- 令牌命名空间正确：`--dsw-alias-*` 是 DSH 文档规定的主题令牌域（dsh-doc practices.md:35）；镜像名单 13 个全部带回退值（viewer:63-116 每处 var(--dsw-alias-*, fallback)），取不到令牌时优雅降级不破版。
- 词汇一致：圆角 15/12/10/pill（:64）、1px glass/subtle 边框、focus-visible 外描边+偏移（:139/:156-158/:173）、pill 徽章 data-tone（:178-184）、按钮 hover 位移+active 缩放（:136-138）——组件语汇内部自洽，注释自述对齐 RuntimeControls/MemberInspector（:118-119）。
- 深浅双套：:root 与 body[data-ds-dark-theme] 两套派生（:63-117），父页属性同步+MutationObserver 跟随（:288-298）。存量元素（header 按钮等）仍旧样式——文件头已声明 t4 统一换装，属既定计划非缺陷。

## 3. findings（全部低级，不阻塞部署）

| # | 级别 | 位置 | 现状 | 建议（可选加固） |
|---|---|---|---|---|
| F1 | 低 | viewer.html:296-297 | 2 个 MutationObserver 观察父页 document 节点，无 disconnect；标签关闭（iframe 移除）后父页节点上的注册观察者仍持回调闭包，到父页整页刷新才释放 | 加 `pagehide`/`beforeunload` 里 disconnect（保存两个 observer 引用即可）；量级：每次开标签 2 个，内存级，无功能影响 |
| F2 | 低 | viewer.html:1052-1058 | 换类型 dialog 在 POST 前已 close；ok:false 时表单已没了，用户须重点按钮并重拉大师名单（F6 精神未覆盖此处） | 失败分支重开 dialog 并预填刚才选择（showNodeBox 同款手法） |
| F3 | 低 | viewer.html:772/:776 | 平台操作 在发送时 live 读 streamProject：点击→POST 间切项目的极小窗口会把操作发到新项目+旧编号（官方 canvas:6592 同款竞态，**非回归**；删节点流的长窗口已有守卫 :863=canvas:6669） | 可选：operate 入口捕获 project，发送前不一致即放弃 |
| F4 | 低 | viewer.html:824-841 | 全部暂停/开始 N 路并发，每路 operate 自带一次 loadTree（N POST + N 读树）；官方亦然（canvas:6654/:6661 每路 平台→loadProject），B8 签名去重兜住渲染 | 可选：Promise.all 后统一读一次树 |
| F5 | 低 | viewer.html:902-905 | 确认对话 完() 与 close 监听双路径 resolve/remove（Promise 首写生效+remove 幂等，纯装饰性问题） | 完() 里置标志或在 close 监听里判 resolved |
| F6 | 低 | viewer.html:1124 | 选节点 无防抖：无会话的卡快速双击会连发两次 开对话；服务端 排 串行+已有会话短路（启停:74）使其幂等，官方另有 Symbol 守卫（canvas:6579） | 可选：加 200ms 去重或同款请求代号守卫 |

**无 blocker/高/中级发现。**以上 6 条均为低级（可选加固/装饰性/官方同款竞态），不影响本里程碑功能正确性、架构红线与契约形状，不构成打回条件；建议队长放行部署后把 F1-F4 并入 t4（换装轮）或下一轮清理，F5/F6 可不做。

## 4. 审查人独立验证记录

| 命令/动作 | 结果 |
|---|---|
| git log/status（本仓库） | 0a009bb，工作树仅未跟踪 docs/（基线可信） |
| Get-FileHash 三件套（现场 vs 仓库） | index.js 同 hash；client.js/viewer.html 变更（§1 表） |
| node --check client.js / index.js | 双双 exit 0 |
| viewer.html 内联脚本×2 抽取 + node --check | 全部通过（4954/40807 字符） |
| junction / cordis.patch.yml 段核验 | Junction 指向正确；侧栏化段原样 |
| 资源审计（grep setInterval/setTimeout/EventSource/MutationObserver/fetch） | 计数见 §2④，无新增架构层 |

## 5. 审查边界与部署放行条件

- 本审查为**静态只读**：逐行读现场三件套全量（viewer 1154 行/client 149 行）+ 对照官方源码行号 + 独立语法复核；未发任何业务写请求，未动任何文件（产出仅本报告）。
- **放行结论：可部署。**部署后建议按 ops-api §5 顺序人工验收：P0 在已建节点的现场直接点钮（启停状态翻转靠树重读即可判 PASS）；onSelect 宿主导航单独验（开对话 POST 成功 + 宿主切会话人工确认；uiWorkspace 取不到时守卫降级为 diag 日志+状态栏中性文案，属设计内降级非故障）。
- 唯一运行时才能定案的点（t1 已预告）：侧栏 client 插件上下文 `ctx.get("uiWorkspace")` 的可用性——代码已带守卫（client.js:111-113），不可用时只降级不崩，风险受控。