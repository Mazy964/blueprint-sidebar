# B2-lite 三件套加固修复对照（t3 交付）

- 日期：2026-12-18；执行人：engineer（attempt 15036061-e030-4710-a9b8-edd7a5349b13）
- 输入：`blueprint-b2lite-audit.md`（t2 审计清单，blocker 0 / 高 1 / 中 5 / 低 10 + 注记 2）
- 授权基线：`blueprint-b2lite-mandate.md`（逻辑架构链一行未动，见 §3）
- 改动文件（仅插件目录三件套，node_modules/junction/canvas 包零接触）：
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\local-plugins\blueprint-sidebar-entry\index.js`
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\local-plugins\blueprint-sidebar-entry\viewer.html`
  - `C:\Users\Ma Ziyu\.dsh\profiles\desktop\local-plugins\blueprint-sidebar-entry\client.js`

## 1. 逐条修复对照（审计编号 → 落点）

| 级别/编号 | 问题 | 修复落点 | 状态 |
|---|---|---|---|
| 高 B1 | viewer 缺 `.bpc` 作用域，canvas 组件 CSS（@scope 块内 .nbrick/.rail 与令牌）整体失效 | viewer.html L39-45：`#viewport` 内新增 `<div class="bpc" style="position:absolute;inset:0">` 包住 `#stage`（含 `#wires`），照抄官方 div.bpc 承载形态；内联 inset:0 中和全局 `.bpc{inset:40px 0 0}` | 已修 |
| 中 A1 | canvasClient 启动期一次性解析，失败即永久 500 | index.js `resolveCanvasClient()`：解析挪进 `canvasBundle()` 请求路径；成功才写 `canvasClientCache`，失败每次请求自动重试（装好即恢复，无需重载插件） | 已修 |
| 中 A2 | projectList 同步 IO 阻塞 SSE 所在事件循环 + 无缓存 | index.js `projectList()`：全改 `fs/promises`（readFile/readdir/stat）+ 逐 root 并行（Promise.all 保序）+ 8s TTL 缓存（成功才缓存，失败立即重试） | 已修 |
| 中 B2 | 任意树更新重置镜头（平移/缩放被弹回） | viewer.html `renderTree()`：`needFit = !current \|\| current.key !== projectKey`，仅首次/切项目适配；更新保持 cam | 已修 |
| 中 B3 | 读树失败时 studio 的 `{ok:false,message}` 被吞成『形状不认识』 | viewer.html `loadTree()`：对齐官方判定顺序（先 `resp.ok` 再 `data.ok === false`），透出 `data.message`；另补 JSON 解析失败的显式报错 | 已修 |
| 中 B4 | loadProjects 不判 resp.ok，错误显示成 JSON 解析异常 | viewer.html `loadProjects()`：先判 HTTP 层，再判 `ok:false`（服务端 A3 配套） | 已修 |
| 低 A3 | /api/projects 恒 200 异常全吞，『空』与『错』不可分 | index.js：存储读取失败回 `{ok:false,message,roots,projects}`（对齐 studio 语义）+ `ctx.logger.warn` 留痕；viewer 空态区分两种文案 | 已修 |
| 低 A4 | 404/500 缺 Cache-Control | index.js `plain()`：404/500 统一带 `no-store`；500 同时落宿主日志，catch 补 `headersSent` 防二次 writeHead | 已修 |
| 低 A6 | URL 回退在 junction 加载路径下解析到错误目录 | index.js：删除 `../../node_modules` URL 回退；`require.resolve` 失败显式报错（主路径不变，实测可用） | 已修 |
| 低 A7 | decodeURIComponent 造成 %2F 段混淆 | index.js：路由匹配不 decode（本服务只认字面量 ASCII 路由）；编码路径/段混淆一律 404 | 已修 |
| 低 B5 | SSE 失败永不回切 + 每次切项目新建连接 | viewer.html：共享一条 EventSource + 客户端过滤（`streamProject` 键）；断开退 5s 轮询 + 30s 回探（`ensureStream/scheduleSseRetry`）；onopen 停轮询并补读一次防漏帧 | 已修 |
| 低 B6 | resize 不重新适配 | viewer.html：150ms 节流 resize 监听；`userCam` 标志——用户手动动过镜头则不打断视角，否则重新 fit | 已修（较审计建议加 userCam 门控，避免打断手动视角） |
| 低 B7 | 平移拖拽粘滞（窗外收不到 pointerup） | viewer.html：`setPointerCapture/releasePointerCapture` + pointercancel + 窗口级兜底监听 | 已修 |
| 低 B8 | 轮询全量重渲染无版本比对 | viewer.html `renderTree()`：`treeSig`（JSON 序列化）签名比对，同内容跳过 setData/render 与镜头 | 已修 |
| 低 C1 | canvasFrameProps 死代码 + 注释描述 v17 旧路径 | client.js：整段删除；头部注释重写为实际路径（v19） | 已修 |
| 低 C2 | CanvasHost 形参未用 | client.js：去形参，调用改 `h(CanvasHost)` | 已修 |
| 注记 A5 | bundleCache 无失效机制 | index.js：文件头注释固化『缓存生命周期=插件生命周期，canvas 升级需重启 DSH』（按审计判定：设计取舍，非 bug） | 已按注记处理 |
| 注记 C3 | ctxRef 无卸载清理 | client.js：`apply` 返回清理函数（index.js 同款约定）置空 ctxRef；Boundary/GuideAction 的 openTab 加 ctxRef 空引用守卫 | 已修 |

blocker：审计为 0，无对应项。审计 §6 最小必修集 1-5 全部落点，第 6 条『保持不动』逐项见 §3。

## 2. 验收标准逐条证据

1. **① blocker+高全修**：blocker 0（审计结论）；高 B1 已修（上表首行，B1 是唯一高级项）。
2. **② 语法零错**：四条 verify 全过（见 §4 命令记录）。
3. **③ 异步路径错误落点**：viewer 全部异步路径（fetch×2 / EventSource / 轮询 / localStorage / rAF）均有 try-catch 或判级落点；新增 `window error`、`unhandledrejection`、canvas.js 脚本 onerror 三个兜底落点；e2e 第 7-11 阶段逐一驱动验证。
4. **④ 无定时器/连接泄漏**：SSE/轮询/回探三资源单点管理（startPoll/stopPoll/scheduleSseRetry/stopSseRetry + `if (sse \|\| sseRetryTimer) return` 守卫）；e2e 第 1/2/4/5 阶段验证任意时刻 ≤1 条 EventSource、≤1 个轮询 interval、≤1 个回探 timeout，重复 onerror 不叠加，切项目不新建连接。
5. **⑤ React 桩**：审计结论为 factory 临界区间顶层成员（require('react') 对象 / react-dom?.createPortal / createElement）原桩已全覆盖；本版追加 useId/useContext/useImperativeHandle/useTransition/useDeferredValue/useInsertionEffect/useDebugValue 与 Suspense/StrictMode/Profiler 常量，降低注入点之后语句中断概率（中断本身已有 catch 兜底且三资产早已就绪）。e2e 验证 9 函数 + 4 常量齐备、createElement 语义正确。
6. **⑥ 不跑 pnpm add/install**：全程零安装命令；junction 保持（LinkType=Junction，见 §4）。

## 3. 架构红线保持（逐项自证）

| 红线 | 证据 |
|---|---|
右栏标签注册（sidebarRightTabs.register 带 guide） | client.js `tabDefinition.guide` 原样；e2e 验证 guide 数组注册 + 幂等守卫 |
sidebar.right.pane.tab 单 key 注册 + 空 props 探测容忍 | client.js `slots.register({name, key: TAB_ID}, BlueprintTabBody)` 与 `if (!props \|\| !props.useTabInfo) return null` 原样；e2e 验证 null/{} 探测画 null |
iframe /blueprint-view/ 承载 | client.js `CanvasHost` iframe src 绝对路径原样；e2e 验证 |
viewer 桩加载 + 字符串手术暴露台树 | index.js 锚点 `'function 连线分组(nodes, 线们) {'` 唯一性校验 + `replace` 注入 `window.__BpView = { 台树 };` 原样；服务端 e2e 对真实 canvas 包（@wbohui123/blueprint-canvas@2.0.10）实测注入恰好一次、位置=锚点处、注入点语句完整 |
MirrorRender 渲染 + /studio/api/history 读树 | viewer.html ensureMirror/loadTree 结构原样（仅加固错误语义）；绝对路径约定全保持（e2e 断言全部请求以 /studio/api/ 或 /blueprint-view/ 开头） |
SSE 实时带轮询兜底 | 链路保留并加固（共享连接+回探），e2e 全相位驱动 |
三层崩溃隔离 | iframe（viewer 全部异常落 iframe 内状态条）+ Boundary（client.js 原样，getDerivedStateFromError e2e 验证）+ 服务端 try-catch（index.js catch + headersSent 防护） |
canvas 包本体只读（内存副本手术） | index.js 只 `readFile` 源文件 + 内存 replace，永不落盘；服务端 e2e 比对原文件长度+注入长度=服务体长度 |
prefix 挂载 /blueprint-view | `kind:'prefix', path:'/blueprint-view'` 原样 |

## 4. 验证记录（全部实跑）

| 命令 | 结果 |
|---|---|
| `node --check ...\index.js` | exit 0 |
| `node --check ...\client.js` | exit 0 |
| `node -e "...viewer scripts..."` | `viewer scripts OK:2`，exit 0 |
| `powershell (Get-Item ...\node_modules\blueprint-sidebar-entry).LinkType` | `Junction` |
| viewer 脚本 vm 沙箱 e2e（真实 script 块 + 桩 DOM/fetch/EventSource/计时器） | 27/27 PASS（含 B1 结构、B2/B3/B4/B5/B8、③④⑤） |
| index.js 服务端 e2e（真实模块导入 + 真实 canvas 包 + 真实项目存储） | 16/16 PASS（真实锚点手术、A2/A3/A4/A7、TTL 缓存） |
| client.js 结构 e2e（vm + 桩 React/ctx） | 15/15 PASS（架构链、探测容忍、幂等、C3 dispose） |

## 5. 环境注记（非代码问题）

- 实测 `C:\Users\Ma Ziyu\.dsh\blueprint\项目存储.json` roots=2，但两个根目录（`.dsh\blueprint\项目` 与 `Documents\Blueprint\项目`）当前在磁盘上都不存在 → 扫描结果 projects=0 是诚实输出（v18 同样为 0，非本次改动引入）。viewer 将显示设计内空态『还没有 Blueprint 项目（存储根：…）』；若存储文件本身损坏则按 A3 显示错误文案。单次重启验收如需看到台树渲染，需先用 studio 在任一 root 下创建项目。
- 插件目录保持 4 文件（package.json 未改，`type:module`/exports 不变）；工作区无临时文件残留。