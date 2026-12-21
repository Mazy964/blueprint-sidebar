# Blueprint 画布承载架构 · 最终结论（t4 / shell-architect 综合）

输入：blueprint-facts.md（t1）、blueprint-arch-A.md（t2，外壳内方案）、blueprint-standalone-options.md（t3，脱离外壳方案）。DSH 0.3.0-rc.4，blueprint 2.0.10，作者不适配 0.3，隔离是硬约束。

## 一、共同事实底座（两组独立取证收敛，可信度高）

- Canvas 组件对 DSH 框架的依赖**只有两个 props**：`useSessions`（画布.js:6348 一处调用）与 `navigate`；数据全走它自带的 HTTP/SSE 通道。两组从不同方向独立得出同一结论。
- 已证可行的载体底座：右栏标签 body + Boundary（隔离实测成立：崩只死标签格）。
- 已证死路：/studio/ 302 + v2 iframe 嵌套自举；blueprint-layout 整页接管在 0.3 白屏（root/panelInfo 所有权冲突）。

## 二、候选方案对比表

| 方案 | 可行性 | 工作量 | 画布完整度 | 隔离强度 | 脆弱点 / 维护成本 |
|---|---|---|---|---|---|
| **A1a** 右栏标签 body 转传标准 props（useSessions 等） | 可行（官方契约） | 0.5 天 | 画布主链路可用；缺建项目/导航联动 | Boundary 级（已实测） | 依赖 0.3 标准 props 契约（公共、稳）；Canvas props 面冻结（2.0.10 终版）|
| **A1b** 0.3 内置 main 全局面板 + ctx.layout.selectPanel（不接管 root） | 可行（高置信，V2/V3 待一次实测） | 1–2 天 | 接近原整页体验（整中栏给画布），保留官方三栏/右栏 | slot 错误边界级（面板崩外壳活） | main 面板扩展点是官方支持面；每次 DSH 升级只需回归两点（面板注册、标准 props）|
| A2 抽 blueprint-layout 宿主层 | **不可行** | 数周级 | — | — | 与 0.3 官方 ui-layout 所有权正面冲突，升级重崩。永久否决 |
| **B2-lite** 插件挂 /blueprint-view + MirrorRender 只读 iframe | 可行（F1/F4 已证） | 1–2 天 | 只读（树渲染/选中/定位；不能操作） | **最强**（独立 document，崩零接触外壳） | 树接口字段随 studio 升级漂移；需自带 --st-* 令牌兜底 |
| B2-full iframe 页内跑完整 Canvas（最小 slots 垫片） | 高成本可行 | 3–5 天 | 接近全功能 | 最强（同 iframe） | client.js 无版本契约 + slots 生成器协议逆推；EventSource 过 dsh-app 转发未实测；维护最重 |
| B4-a window.open 弹 dsh-app 独立窗 | 半天实测后定 | 0.5 天（叠在 B2 上） | 同 B2 | 进程级最强 | setWindowOpenHandler 放行未实测 |
| B1 iframe 现成 viewer | 不可行（产物不随 npm 分发） | — | — | — | — |
| B3/B3' 系统浏览器/匿名路由 | 不可行/不推荐 | — | — | — | 401 破数据链；anonymous 扩安全面 |

## 三、最终推荐（含降级顺序）

**主推：A1b —— 在 0.3 外壳体系内，用官方 main 全局面板承载画布，selectPanel 切换，Boundary 兜底。**

理由：
1. 完整度最高且成本最低的交点：整中栏画布 + 会话/导航天然联动（navigate 可接 uiWorkspace.openSession），1–2 天；
2. 全程走 0.3 公共契约（main 面板扩展点 = Plugins 页同款；useSessions 标准 props），无一处依赖 blueprint-layout 的内部结构——这是唯一『DSH 升级不重崩』的整页方案；
3. 隔离满足硬约束：slot 错误边界保证画布崩只崩面板格（事实 7 已实测同构形态）；
4. 不碰 root、不 provideRoot，与官方 ui-layout 零冲突——blueprint-layout 白屏的根因被结构性绕开。

**降级顺序（遇到阻塞时的换道阶梯）：**
1. A1a（标签承载）先行落地作为功能保险——它本身就是 A1b 的第一步，不冲突；
2. 若 A1b 的 V2/V3 验证失败（selectPanel 拒绝外部 key 或 CanvasRoot 的 renderSlot 自由变量在 0.3 渲染器下解析失败）→ 回退 A1a 常态使用（右栏标签承载已够日常用）；
3. 若用户要『只读总览』或 A1 系整体受阻 → B2-lite（只读 iframe，1–2 天）作保底；
4. B2-full/B4-a 仅在前三层全部不满足需求时再投入（维护成本最重，不做预防性建设）。

## 四、第一步实施清单（用户批准即开工）

1. **改 blueprint-sidebar-entry client.js**（~20 行）：BlueprintTabBody 声明接收渲染器标准 props，把 `useSessions`（及 navigate：`ctx.get('uiWorkspace').openSession`）传入 CanvasHost → Canvas。【对应 A1a / V1】
2. **真机验证画布主链路**：节点卡、连线、缩放拖拽、加节点面板、SSE 实时。【V1】
3. **实测 A3a 短路径**：canvas 自注册条目存在时直接 `ctx.layout.selectPanel('blueprint')` 能否切面板；成功即省掉自注册。【V2/V3】
4. 失败则自注册 main[key=blueprint] 的 CanvasHostPanel（复用第 1 步的 props 转传组件），入口按钮挂 selectPanel('blueprint')，缺 key 抛错用 try/catch 提示。【A1b】
5. 补 onNeedProject 最小实现（blueprint-platform/desktop 建项目 API，失败则空白首页禁用加节点并提示）。【V4】
6. 验收判据（预注册冻结）：①画布崩 → Boundary/面板错误占位，外壳全部功能可用（硬约束）；②selectPanel 往返 conversation↔blueprint 无白屏；③重启 DSH 后自动恢复；④以上在 0.3.0-rc.4 桌面版真机成立。

## 五、死路清单（勿再踩）

1. **blueprint-layout 2.0.10 整页接管**（=A2 的宿主）：0.3 注册 root entry + provideRoot(panelInfo) 与官方收编的 ui-layout 所有权冲突，激活期失败即白屏；作者明确不适配。退役，源码仅作行为参考。
2. **抽 layout 宿主层在 0.3 跑（A2）**：本质是重做 0.3 已原生解决的框架，数周级且每次升级重崩。
3. **iframe `/studio/`**：/studio/ 显式 302→'/'，且嵌套自举崩外壳（v2 实测）。换任意自挂前缀（如 /blueprint-view）才可 iframe。
4. **现成 standalone viewer（B1）**：viewer/studio.html、mirror-render.js 不随 npm 安装，生成.mjs 是作者开发仓构建脚本——没有现成页面可 iframe。
5. **系统浏览器直开 / 外部 Electron 窗（B3）**：Host 全端口 Cookie 鉴权 + loopback，外部 401；开 anonymous 路由破数据链并扩安全面。
6. **裸 `h(Canvas, props)` 在渲染器外调用**：必报 useSessions is not a function——Canvas 必须经 slots 渲染器渲染（吃标准 props）或显式传垫片 hook。

--- 2026-12-18 shell-architect（t4, attempt fbb50197-92ce-4066-a891-ce4ac14feb2e）综合定稿。