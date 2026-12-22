# K3 核心设计复审：上游 Blueprint 理解 × dsh-agent-teams UI 借鉴（2026-12-22）

> 触发：用户「你对核心功能的理解还是有些问题」。只读复审，引 file:line。
> 复审范围：blueprint-ref（README.zh-CN / docs/developer-handbook.md / packages 各 README）、dsh-agent-teams-ref（README / src/client CSS / showcase.png）、本仓 viewer.html + assets/*.js + docs/。

## 0. 一句话结论

我们把 Blueprint 理解成了「一张要嵌进右栏的画布 + 一组要逐个补齐的控件」，parity 表按 widget 打勾；但上游的**核心闭环是信息流**（开场段 → 节点跑 → 自然停 → 收件箱 → 用户回了 → 版本/缩略/记忆），画布只是三条支柱之一（官方自述：visual cockpit / problem compiler / multi-node information system，developer-handbook.md:37-41）。同时我们把 dsh-agent-teams 的**仪表盘皮肤**（hero KPI、玻璃、圆角 pill）盖在了 Blueprint 自己的设计系统（精密工作台：直角、冷石墨、节点身份卡）之上——把「另一个插件的 aesthetics」当成了设计基线。另外，docs/blueprint-feature-parity.md（2026-12-21）已严重过时：它列的 P0 缺口大部分已在 p1–p10/w2–w11 波次落地（assets 里有 questionnaire/planreview/drag/inbox(原位)/home/files/guide/switcher/template/collapse/inherit/slot/extnode/extrun/direction/escstop/media 等 27 个模块），文档与实现已经脱节，这本身就是「理解有问题」的一部分。

## 1. 上游 Blueprint 到底是什么（用复审者自己的话）

### 1.1 先分清两个时代——这是此前混淆的总根子

- **V3（10-24 定形，developer-handbook.md 描述的那套）**：helm（总管/Lead Producer）/ dock（分工 lead）/ run（执行专家）三层节点树；选择机每步外调一次模型选阶段（orient/plan/execute/integrate/complete/reply，handbook:92）；工作台 `验收台/<piece>/`、集成清单、一节点一 Git 分支、交回格式（result/handoff/checked/unchecked/question/parts，handbook:69）。
- **自由蓝图（11-22 起，当前 shipped 的 2.0.x，defaults/README.md:3 与 host/README.md:3）**：**那套被撤了大半**。现在只有节点、全部平级、只记「接在谁后面」，连线只表位置不表管辖（defaults/README.md:9）；内核缩成三张表（节点、版本、事件）+ 分工方案 + 收件箱；撤了 start_nodes、assign_work、superagent、hand_back、工作台/集成（host/README.md:16,21,25,28）。

**我们此前的偏差之一**：把 dev-handbook 的 V3 概念（helm/dock/run、工作台、集成、阶段机）和当前代码混在一起引用。当前模型里没有 dock/run 之分；「总管」**不是一种节点类型，是位置**——最上面一排第一个节点（defaults/README.md:21；host/README.md:21；viewer-inbox.js:7 引 新名册:523-524 已取对）。

### 1.2 当前核心概念模型（11-22 后）

- **一张蓝图 = 一个文件夹**；节点平级，`上一层=null` 是根，最上面一排可多个根（defaults/README.md:9）。
- **节点四种类型**：普通 / 专家（记大师卡，plan 是系统自带大师卡）/ codex / claude-code（defaults/README.md:9；canvas/README.md:13——用户只能建 通用/专家/外置 三种）。
- **状态六态**：没开始 / 在做 / 等你 / 停了 / 交了 + 等节点（段五加回：它放的一件交给了总 agent 还没回，studio/README.md:43）。颜色/符号/字沿用后台 `状态`，界面不自己猜（canvas/README.md:10）。
- **节点看到的世界**（信息流，这是「魂」）：会话第一步放【开场】（名字、类型、位置、项目文件夹、分工表、节点的文件）；结构变了下一轮开头插【结构变了】；用户点开始送【开工】/【继续】；确认方案送【分工确认了】；用户回收件送【用户回了】（defaults/README.md:11；host/README.md:20-23）。
- **分工 = 方案闭环**：任何节点经分工 skill 调 `propose_nodes` 提待定方案 → 图上画灰卡 → 用户改/确认/撤 → **确认后内核建节点但不开工，开工只有用户在图上点**（host/README.md:16,28；defaults/README.md:17）。灰卡无插槽无开始钮、拖不动（canvas/README.md:19）。
- **收件箱 = 异步总线**：节点一轮**自然跑完停下**，宿主自动放一件「待回复」（11-24 撤 to_user，host/README.md:29）；用户回了送【用户回了】；用户直接对节点说话，它待你的件都算回了（host/README.md:23）。UI 上挂总管卡左侧、底边对齐、向上长、随图纸平移缩放、排布不给它留地方（canvas/README.md:20）。分两类计数：待回答橙 / 只有待确认浅黄（canvas/README.md:20）。
- **总管分诊**：收件箱输入框的话送给最上排第一个节点；它开的节点放进收件箱的件先给它，能答的替用户答、答不了的转给用户；它提的方案每份都要用户确认（defaults/README.md:21）。独立动作 `对总管说`（studio/README.md:28）。
- **追问/问清**：开工对齐靠 `提示词/原文/问清.md`——「旁敲侧击拼凑出为了什么」（defaults/提示词/原文/问清.md:15）；运行期的问走收件箱/问题卡。选择机现在极简：节点装了 tactic 段时，每轮从会话分叉问「下一步做什么」选中段接在后面，分叉不思考、判完即删（host/README.md:25）。
- **继承上下文**：加节点面板的开关（11-23 用户要的「继承 context」，canvas/client.js:1873）；只有接在某节点后面才生效；实现 = `继承开对话(根,编号,从)` 用 dsh 原生 fork 从「从」节点**做完的最后一轮**分叉会话，分不了照样建好、回 null（host/README.md:14）。
- **版本**：节点使用过的**每条会话保存为一个版本**，可切回（defaults/README.md:13）；段三起版本浮层替代了重启钮（canvas/README.md:10）；切版本对 DSH 节点=切当前会话、对外部节点=切会话与记录（host/README.md:18）。
- **缩略/记忆/快照（内核侧，不用我们实现但要理解）**：每轮做完机器取节点最后说的第一段当缩略进分工表；用户每句话原样存 `~/.blueprint/流水/`，dreaming 整份重写 `项目记忆.md` 和 `用户这个人.md`，开场带最近 2000 字原话；每轮开始前/停下自动 git 快照（defaults/README.md:15,31-32）。
- **底座四样**：记忆、工作空间、合并、全局技能（host/README.md:9）；框架块逐层查找（自带→所有项目→本项目→类型→大师→节点，host/README.md:8）。
- **用户是唯一调度者**：开始/暂停全手工；要 AI 自己带队做就开 team 节点（host/README.md:28）。这直接否定「Blueprint = 自动化多智能体编排器」的读法——它现在是**人在环上的节点驾驶舱**，自动化 11-25 主动撤了。

### 1.3 核心闭环（当前版，一句话版）

说目标 →（问清对齐）→ 节点跑 → 自然停 → 自动进收件箱 → 用户回/直接插话 → 续跑 → 交回（缩略进分工表、记忆入流水、快照落 git）；分叉靠 方案(propose_nodes)→用户审核→建节点（停）→用户开工。所有上下文工程（开场段/结构变了/用户回了/版本/记忆）都是为了「节点任何时候被唤醒都知道自己是谁、在哪、全局怎么分工」（defaults/README.md:3）。

## 2. 我们的理解哪里有偏差

1. **框架性误读：把「信息流架构」读成「控件清单」**。parity 表（docs/blueprint-feature-parity.md:12-68）全按 widget 打勾（下拉/加号/灰卡/收件箱…），没有一行覆盖上游真正的骨干——开场段/结构变了/用户回了/缩略/记忆/快照这条信息链。所以才有 parity:92 那句诚实的「约等于上游画布的 30% 表面」——但我们把「补齐表面」当成了「对齐核心」。
2. **两代概念混引**。本任务委托书列的「台树/节点/方案/分工/收件箱/总管/追问/继承上下文/版本」里，「总管」被我们多处当成一种角色/类型；上游明确「不是一种类型」（defaults/README.md:21）。dev-handbook 的 helm/dock/run、工作台、集成清单、交回六件套是**已撤的 V3**，不能拿来当对齐目标。
3. **把内核侧已在跑的能力列为「✗ 缺」**。parity:70-71 说「上游 9 个插件均未移植」「继承上下文 ✗」「模板/大师内容 ✗」——我们复用上游 studio 内核（本仓 README:63「用上游的那份」），这些在服务端**本来就在跑**；缺的只是 UI 呈现面（开关、页面）。「未移植」这个框让我们误判了差距的性质。
4. **收件箱理解偏浅**。我们先做成「顶栏只读对话框」（旧 README:32），上游是「节点产出→用户应答」的总线 + 挂总管卡原位 + 两类计数 + 点行进对话（canvas/README.md:20）。p2-inbox 波已改成原位（viewer-inbox.js:2-7），方向对了，但**收件箱输入框→`对总管说`** 这条分诊链路我们没有对应物（我们的「对节点说」是单节点直通，assets grep 无 `对总管说` 调用）——总管「能答代答、答不了转用户」的分诊语义缺失。
5. **方案审核语义做对了，值得记一笔**：viewer-planreview.js:186/314-318 明确「确认→建真节点（不开工，开工由你在图上点）」，与 host/README.md:16 一致。这是少数语义级对齐的地方。
6. **皮肤方向性错误**：把 dsh-agent-teams 的 Porcelain Mist Glass（18px 圆角、pill、玻璃光斑）当设计基线盖在 Blueprint 上。Blueprint 自己有成文的设计系统——「精密工作台」：冷石墨黑顶栏、白色阅读面、**直角矩形窗体**、输入/菜单才用 4px 小圆角、三层阴影、24 格 1.75px 静态图标（layout/README.md:7）。我们的 hero KPI 条（viewer-hero.js）是 agent-teams 的 bento 语言，上游对应物是 Live 入口 + tally 状态行（canvas/README.md:46）。parity:21 自己写了「agent-teams 风 + 主题跟随（**非官方 skin**）」——我们知道，但一直没下决心回来。
7. **文档与实现脱节**：parity 表停在 2026-12-21，之后 p1–p10、w2–w11 落地了 27 个模块（问题问卷/方案审核/拖节点/原位收件箱/首页/文件廊/使用说明/切换器/模板/折叠/继承/插槽/外置节点/外部run页/横竖切换/Esc停止/媒体），README 路线图（:109-111）还写着「M3…方案灰卡 ✗」。任何人（包括我们自己）拿这份表做决策都会被误导。
8. **对节点说的目标面**：上游分「对节点说」（节点对话 steer）与「对总管说」（收件箱输入框）两条；我们只有前者。另外 F1（code-review-kimi-k3.md:11）loadTree 无 stale 守卫，切项目窗口期可把 A 树节点号操作到 B 项目——这是「把渲染当小事」的后果，正好出在核心操作链上。

## 3. 系统性差距清单（按对核心闭环的影响排序）

| # | 差距 | 性质 | 依据 |
|---|------|------|------|
| 1 | **对话/介入阅读面不在我们手里**：看回复/交付跳 DSH 原生会话（parity:54「◐ 跳 DSH 主视图」），上游对话页是连续正文+灰带过程索引+轮尾+问题卡+材料预览（layout/README.md:9,60）——介入闭环（看→答→说）被劈成两个表面 | 缺核心体验 | layout/README.md:60 |
| 2 | **收件箱分诊链缺 `对总管说`**：收件箱输入框→总管代答/转答（defaults/README.md:21；studio/README.md:28） | 缺核心语义 | 见 §2.4 |
| 3 | **设计系统方向**：agent-teams 皮肤覆盖 Blueprint 自有「精密工作台」；hero KPI 占位挤压画布（viewer-hero.js:4-6 需要 ResizeObserver 给 viewport 让位——画布才是主角，上游只有一条 tally 状态行） | 做了但不该那样做 | layout/README.md:7；canvas/README.md:46 |
| 4 | **缩略语义核验**：我们 M2 做了「完成后缩略上砖（节点最新一句话）」（README:35）；上游缩略是内核每轮取最后一段进分工表（defaults/README.md:15）。需核：我们读的是内核 `缩略` 字段还是客户端自己推导——若是后者，双事实源，必漂移 | 待核验 | — |
| 5 | **loadTree stale 竞态**（F1）+ 批量启停 N×全树重读（F3） | 做错（正确性/性能） | code-review-kimi-k3.md:11,13 |
| 6 | **文档基线腐烂**：parity/README 与 waves 实现脱节 | 做错（流程） | §2.7 |
| 7 | 残余表面缺口：横/竖切换、模板、插槽、折叠、文件廊、外置节点、extrun 等 waves 已做大部分，但**未做真机回归清单**（每模块 verify 是离线判据为主） | 待核验 | docs/ 各 *-verify.md |
| 8 | 不应再做的：任何「自动派工/自动开工/自动调度」倾向——上游 11-25 主动撤了（host/README.md:28），我们若替用户「智能」就是反向偏离 | 红线 | host/README.md:16,28 |

## 4. dsh-agent-teams 的 UI 设计原则 & 我们学得对不对

### 4.1 它的原则（从代码读出的，不是猜的）

1. **零宿主渗透的作用域令牌**：`.porcelainScope` 内一切颜色由宿主 `--dsw-alias-*` 经 `color-mix` 现算，「zero :global(body) overrides, zero --dsw-* redefinitions, zero hardcoded hex」（ThemeTokens.module.css:1-7）；深色 = `body[data-ds-dark-theme]` 下一整套 Deep Frost Slate 重定义（:94+）。
2. **信息层级 = Hero KPI bento → 全宽点阵 DAG → 双列成员网格 → Inspector**（ActivityPanel.module.css:1-6 头注释自述「Faithful production architecture」）。KPI 全部 `tabular-nums`（:81-88）。
3. **玻璃分层体系**：surface card/strong/soft/recessed/sticky/hero 六层 + specular top rim（inset 0 1px 0）+ 钴蓝扩散阴影（ThemeTokens:21-58）。
4. **动效纪律**：统一 `--at-ease: cubic-bezier(.22,1,.36,1)`，hover translateY(-1px)、active scale(.98)、busy pulse（:118-126, 45-53）；`prefers-reduced-motion` 有静态回退。
5. **语义 pill**：running/success/warn/error/muted 五组 tint+border 全部由语义令牌 color-mix（:71-81）。
6. **可达性**：focus-visible outline 成组声明（:55-65）、键盘可达、aria。
7. **圆角体系**：card 18 / md 12 / sm 10 / pill 999（:84-87）。
8. **面板几何**：拖拽/缩放把手、dock 模式、位置记忆（panel-geometry.ts；css:196-253）。

### 4.2 我们学对的

- 令牌镜像工程（`--dsw-alias-*` → `--at-*`，且发现镜像源在 `body` 不是 documentElement——README:82，坑 7）——这是 agent-teams 最值钱的一条，学对了。
- color-mix 派生、深浅双套、glass sticky 顶栏、pill 钮、focus-visible。

### 4.3 我们漏掉/学错的

1. **只学了皮，没学「信息设计服务域」**：agent-teams 的 hero KPI 显示的是*团队域*指标（任务进度/活跃成员/token/缓存命中，showcase.png ③）；我们的 hero 是「按 6 态分桶数节点」（viewer-hero.js:7）——上游 Blueprint 没有这个概念，它的头部信息是 Live（在跑几张卡）+ tally 状态行（canvas/README.md:46）。我们把别家域的组件移植成了装饰品。
2. **圆角/直角冲突**：agent-teams radius-card 18（我们改 15）vs Blueprint 精密工作台「窗体按钮直角、输入菜单 4px」（layout/README.md:7）——两套体系混在一屏。
3. **漏了 reduced-motion 的系统贯彻**、漏了 tabular-nums 纪律（我们的数字没有用等宽数字）。
4. **最大的漏：把「参照」选错了优先级**。Blueprint 的产品参照应该是 **Blueprint 自己**（mirror.css / 节点身份.css / .bpc scope / canvas.css 的 --skin-surface 钩子，README:77 坑 3 证明我们知道它存在）；agent-teams 只该贡献「怎么镜像宿主令牌」这一件工程品。现状是反的：我们 100% 复刻了 agent-teams 的 look，却用「非官方 skin」替换了 Blueprint 自己的 look。

## 5. 下一步最重要的 5 件事（按优先级）

1. **定设计主权：Blueprint 自有「精密工作台」为准，agent-teams 只留令牌镜像工程。** 具体：hero KPI 条降级为上游 Live+tally 语义（或直接撤掉还画布空间）；砖卡/窗体回直角+4px 输入；节点身份系统照 `节点身份.css` 全量核对。产出一份《skin 回迁设计》再动手。
2. **修两条正确性硬伤**：F1 loadTree stale 守卫（一行：`if (projectPath !== streamProject) return`）、F3 批量启停合并为一次重读（code-review-kimi-k3.md:11,13）。这两条在核心操作链上，比任何新功能优先。
3. **补收件箱分诊链**：收件箱输入框 → `POST {动作:'对总管说'}`（studio/README.md:28），并在 UI 上区分「对总管说」与「对节点说」；顺手核 F7 收件箱行键盘可达性。
4. **核验「缩略」单一事实源**：确认砖上缩略读的是内核 `缩略` 字段（台树接口 studio/README.md:16），删掉任何客户端自行推导的「最新一句话」逻辑；同批核验 确认方案不开工、版本=切会话 两条语义在真机成立。
5. **文档基线刷新**：重写 blueprint-feature-parity.md——按信息流（§1.2/§1.3）而非 widget 重列；把「内核侧已在跑」与「UI 呈现缺失」分两栏；README 路线图同步 p1–w11 实际状态。没有这一步，下一轮还会拿着过期的表做决策。

---
复审人：review-k3core（只读，未改任何仓库文件）
引用基线：blueprint-ref @ 本机副本（defaults/host/canvas/layout/studio README + docs/developer-handbook.md）；dsh-agent-teams-ref ThemeTokens/ActivityPanel/showcase；本仓 master（viewer.html v31+、assets 27 模块、docs/code-review-kimi-k3.md）。