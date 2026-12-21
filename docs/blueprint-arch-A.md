# 方案组 A：DSH 0.3 外壳体系内的承载架构分析（t2 / shell-architect）

取证基线：blueprint-facts.md（t1）；blueprint 2.0.10 包源码（profiles/desktop/node_modules/@wbohui123/）；DSH 0.3.0-rc.4 安装内文档与源码（app.asar 提取至工作区 dsh-asar/，只读取证）。

## 0. 关键新取证（推翻/细化简报里的假设）

1. **Canvas 的框架共享层依赖只有一项**：`useSessions` prop（画布.js:195,198）。`renderSlot` 只出现在 CanvasRoot（画布.js:2129-2130，且为自由变量引用，插件 v14 已实测要跳过）；useStore/usePanelInfo/SessionProvider Canvas 本体完全不用。其余数据（项目树、rpc、模型目录）都走 canvas 包自己 apply(ctx) 建立的模块级服务，不依赖 layout。
2. **『useSessions is not a function』的根因已定位**：插件 v14 直接 `h(canvas, props)` 在渲染器之外裸调 Canvas，没传 useSessions。不是 Canvas 在 0.3 上不可用。
3. **0.3 的标准 props 契约**（docs/subsystems/slots.zh.md:150-178）：`useSessions` 是**所有 scope 的 slot 组件自动收到的标准 prop**（owner ui-session）。任何经 slots 渲染器渲染的组件（含 sidebar.right.pane.tab body）都拿得到。=> A1 的最小修法就是把 body 组件收到的标准 props 转传给 Canvas。
4. **0.3 自带全局面板系统**（dsh-client-ui-layout/README.zh.md:36,63）：root 作用域 `main` 是 keyed slot，`conversation` 是保留 key，**插件可以注册自己的全局面板 key**（官方证据：Plugins 页就是一个 main 全局面板）；`ctx.layout.selectPanel(id)` 选中已注册面板（注册表=main 实时条目，缺 key 抛错、不会崩外壳）。
5. **blueprint-layout 在 0.3 崩溃的机制推断**：它做三件 0.3 已被官方收编的事——`ctx.slots.register({name:'root',...})`（覆盖内置 AppFrame 的 root entry）、`ctx.slots.provideRoot({hooks:{panelInfo}})`（0.3 的 usePanelInfo owner 已是内置 ui-layout，重复 provide 冲突）、自管三栏/宽度/主题。0.3 slots 文档明示：向已声明 slot 重复声明/重复注册会在插件激活时失败；root 级激活失败即白屏。
6. 0.3 客户端包生态改名/收编：`@deepseek-ai/dsh-client-ui-layout`（带连字符新版）已内置三栏 AppFrame、panelInfo、selectPanel、rightbar 轨道——blueprint-layout 0.2.x 想做的事 0.3 框架原生就有了。

## 1. 候选方案评估

### A1a. 右栏标签承载 + 标准 props 转传（最小宿主）——可行，首选起步

- 做法：blueprint-sidebar-entry 的 BlueprintTabBody 改为接收渲染器注入的标准 props（至少 `useSessions`，顺手收 `useWorkspaces`/`navigate` 类），CanvasHost 渲染 Canvas 时传入。约 10–20 行改动。
- 可行性判定：**可行**。0.3 公共契约保证 useSessions 到位；画布其余依赖由 canvas 包自身 apply 提供（已实测能注册、能被 entries() 找到）。
- 工作量：0.5 天（含真机验证画布主视图、节点渲染、缩放拖拽）。
- 完整度预期：画布浏览/编辑主链路可用。缺口：① `onNeedProject`（空白首页第一次建项目要宿主建项目回路径）需接 blueprint-platform 的建项目 API 或降级提示；② `navigate`（点节点开会话）可接 `ctx.get('uiWorkspace').openSession`；③ 面板几何 props 是插件 v14 已伪造的静态值，功能无损。
- 脆弱点：Canvas 是作者私有组件，props 面未来版本可能变（但 2.0.x 冻结；作者不适配 0.3 反而意味着 2.0.10 就是终版，冻结=稳定）。useSessions/useWorkspaces 是 0.3 官方标准 props，升级到 0.4 大概率保留（公共契约）。

### A1b. 0.3 内置 main 全局面板承载（『整页画布』的正路，非接管）——可行，推荐终态

- 做法：自己的插件 `ctx.slots.inject('main', () => ctx.slots.register({ name:'main', key:'blueprint', children:{ 'main.blueprint': {kind:'single', scope:'root'} } }, CanvasHostPanel))`，CanvasHostPanel 收标准 props 转传 Canvas；入口按钮调 `ctx.layout.selectPanel('blueprint')`。蓝图 2.0.10 的 blueprint-canvas 自注册也可以直接复用（它本来就注册 main[key=blueprint]），只需宿主提供 selectPanel 触发与兜底。
- 可行性判定：**可行（高置信，需一次真机验证）**。官方 README 明示插件可贡献 main 全局面板且 selectPanel 是公开 API；blueprint-canvas 的注册形态（inject('main') + key=blueprint）与 0.3 契约同构——它是照 0.2 的 main 契约写的，而 0.3 保留了同一契约。
- 工作量：1–2 天（含验证：面板切换、selectPanel 缺 key 抛错路径、与 conversation 的 retain 行为、Windows 顶栏 --dsh-frame-top-clearance 布局适配）。
- 完整度预期：接近原 layout 整页体验（整个中栏给画布），且保留 0.3 官方三栏、右栏、侧栏全部能力。缺口同 A1a（onNeedProject、navigate）。
- 脆弱点：① main slot 的 owner 是内置 AppFrame，未来 0.3.x 若改 keyed 分派细节（如 entryKey 白名单）需跟进——但『Plugins 页是 main 面板』说明这是受支持的扩展点，非 hack；② 不接管 root、不 provideRoot，官方升级不再有结构性冲突面；③ Boundary 兜底依旧：面板组件崩只崩面板（slots 文档：匹配项失败显示框架错误，外壳存活）。
- **隔离性**：满足硬约束——任何崩溃被 slot 错误边界吃掉，死的是面板格/标签格。

### A2. 抽 blueprint-layout 宿主层在 0.3 上跑——不可行（否决）

- 原因：宿主层的核心动作（注册 root entry、provideRoot panelInfo、自管三栏 LayoutController ~11600 行 + 项目服务/工作台工具/座位数据等数十个中文模块）与 0.3 的框架所有权正面冲突（见取证 5）；抽『只带画布宿主』等于重写 A1b，却没有 0.3 官方契约背书。
- 工作量：数周级起步，且每次 DSH 升级重崩（它复刻的正是 0.3 已收编的框架内部）。
- 结论：不值得。它要解决的问题 0.3 框架已经原生解决。

### A3. 其它外壳内方案

- A3a. 原样复用 blueprint-canvas 自注册 + 只补宿主胶水（= A1b 的省事版）：canvas 包自己已经 inject('main') 注册好了 main[key=blueprint] 与 main.blueprint seat（client.js:8290-8296），插件只需 selectPanel('blueprint') + 兜底，不自己注册。风险：CanvasRoot 的自由变量 renderSlot 依赖 0.3 渲染器传 renderSlot prop——CanvasRoot 签名没有解构它，靠的是 bundle 作用域，**待真机验证**；若挂，回退到 A1b 自注册 CanvasHostPanel 直接渲染 Canvas（跳过 CanvasRoot，插件 v14 已证可行）。
- A3b. window.open 独立窗口承载：无 __ModuleLoader__/slots 环境，要自举整套框架共享层，等于 A2 的难度，隔离好但成本不成比例。否。
- A3c. standalone viewer / iframe：属 tab-standalone 组的研究面（生成.mjs、viewer/studio.html），本组不评；已知 /studio/ 302 + v2 iframe 嵌套自举崩外壳（简报事实 5），iframe 路线先天带坑。

## 2. 结论与推荐

1. **立即做 A1a**（0.5 天）：给插件 body 转传 useSessions 等标准 props——这是把『画布能跑』从假说变事实的最短路径，且同时服务 A1b 和 standalone 组。
2. **终态选 A1b/A3a**（1–2 天）：0.3 内置 main 全局面板承载画布，selectPanel 切换，Boundary 兜底。它给出整页画布体验，不接管 root，不与官方 ui-layout 冲突，DSH 升级只依赖两个公共契约（main 面板扩展点、标准 props），是唯一同时满足『隔离硬要求 + 不依赖作者适配 + 可维护』的方案。
3. **A2 永久否决**；blueprint-layout 2.0.10 整页接管退役，仅作宿主层行为参考源码。

## 3. 遗留验证点（下一轮实验清单）

- V1: A1a 改完真机验证画布完整渲染（节点卡、连线、缩放、加节点面板）。
- V2: `ctx.layout.selectPanel('blueprint')` 在 canvas 自注册条目存在时是否成功切换（A3a 路径）；失败则走 A1b 自注册。
- V3: CanvasRoot 的 renderSlot 自由变量在 0.3 渲染器下是否解析（决定能否复用 canvas 自注册的上层 entry）。
- V4: onNeedProject 建项目接 blueprint-platform/desktop API 的最小实现。
- V5: 0.3 bundle peerDependencies <0.3.0 的版本豁免对 canvas 包加载的影响（当前已实载，豁免已在用）。

--- 变更记录：2026-12-18 shell-architect（t2, attempt fc8feefb-ac47-4de2-8b99-b1ed03c167d3）。