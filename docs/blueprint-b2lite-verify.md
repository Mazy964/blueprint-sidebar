# B2-lite 验收交付：重启验证指引与判读表（blueprint-b2lite-verify）

- 日期：2026-12-18；编写：auditor（对加固版 v19 三件套逐行复核后成文）
- 适用对象：blueprint-sidebar-entry 加固版（index.js 157 行 / viewer.html 341 行 / client.js 132 行）
- 前置文档：blueprint-b2lite-mandate.md（授权基线）、blueprint-b2lite-audit.md（审计清单）、blueprint-b2lite-fix-map.md（修复对照）
- 判据口径：单次重启 DSH 后右栏标签 → iframe → viewer 全链路可用，无需额外手工步骤（用户授权验收口径）

## 0. 加固版与简报架构逐点对照（本日复核，全部现行）

| 简报架构点（不可动链） | 加固版证据（文件:行号） | 判定 |
|---|---|---|
| 右栏标签：sidebarRightTabs.register 带 guide 数组 | client.js:80-93（tabDefinition.guide：id open-blueprint / order 10）+ client.js:101-104 注册 + :103 幂等守卫 | 一致 |
| sidebar.right.pane.tab 单 key 注册 | client.js:112-113 slots.register({ name, key: TAB_ID }, BlueprintTabBody) | 一致 |
| 空 props 探测容忍的 tab body | client.js:57：`if (!props \|\| !props.useTabInfo) return null`（探测画 null 不挂载） | 一致 |
| iframe /blueprint-view/ 承载 | client.js:48-52（src 绝对路径 + title + 铺满样式） | 一致 |
| React 桩 + ModuleLoader 桩 | viewer.html:54-99（桩扩 useId/useContext/Suspense 等；__ModuleLoader__.load catch 兜底 :90） | 一致（桩仅扩充未改语义） |
| 字符串手术暴露台树 | index.js:108-115（锚点 'function 连线分组(nodes, 线们) {' 双 indexOf 唯一性校验 + replace 注入 window.__BpView = { 台树 };） | 一致 |
| window.MirrorRender 渲染 | viewer.html:122-136 ensureMirror（MirrorRender 来自 canvas 包 factory 之前的顶层段，canvas client.js:173） | 一致 |
| /studio/api/history 读树 | viewer.html:160-176（绝对路径 + credentials:same-origin） | 一致 |
| SSE 实时带轮询兜底 | viewer.html:216-263（共享一条 EventSource + 5s 轮询 + 30s 回探，onopen 补读防漏帧） | 一致（链路保留并加固） |
| 崩溃三层隔离 | ①iframe：viewer.html:94-98/:102 页内 error/unhandledrejection/脚本 onerror 全收状态条；②Boundary：client.js:28-43 getDerivedStateFromError；③服务端：index.js:129-152 try-catch + headersSent 防护 | 一致 |
| （B1 修复）.bpc 承载层 | viewer.html:42-44：div.bpc（内联 inset:0）包住 #stage/#wires，照抄官方 canvas client.js:8154 承载形态 | 已修 |

审计 1 高 + 5 中 + 10 低 + 2 注记逐条落点复核：B1（viewer:42-44）、A1（index:29-43 与 104-106）、A2（index:60-97）、B2（viewer:146,155）、B3（viewer:165-171）、B4（viewer:181-189）、B5（viewer:216-263）、B6（viewer:324-328）、B7（viewer:312-322）、B8（viewer:120,147-148）、A3（index:74-76,94）、A4（index:54-57,147-151）、A6（index:39-41）、A7（index:127-128）、C1/C2（client 全文无 canvasFrameProps、CanvasHost 无形参）、C3（client:127-128 + :39/:65 空引用守卫）——与 fix-map §1 声明一致，无漏项。

## 1. 用户单次重启操作序列

1. **完全退出 DSH 桌面端**：关闭主窗口（确认托盘无残留进程；插件源码即生效，无需任何安装/构建步骤——junction 已指向 local-plugins，本轮零 pnpm 操作）。
2. **重新启动 DeepSeek Harness 桌面端**，等待主界面就绪（刚启动的头几秒宿主转发层可能尚未就绪，此时 viewer 会得到 503 类现象，属时序而非故障，见判读表第 8 行）。
3. **打开右栏『更多』区的 Blueprint 入口**：右侧栏底部 guide 动作区（sidebar.right.tab.guide.actions 槽）出现「Blueprint」按钮（client.js:87-92 定义 / GuideAction client.js:61-69）→ 点击。若右栏已有 Blueprint 标签（上次会话留存），直接进入下一步。
4. **预期画面（按当前环境分两种）**：
   - **无项目（当前真实状态，两个存储根都不存在，见 §4）**：右栏出现 Blueprint 标签格，iframe 内为深色 viewer 页：顶栏（项目下拉为空 + 「适配」「刷新」按钮 + 右侧状态区）+ 画布区居中灰字『还没有 Blueprint 项目（存储根：C:\Users\Ma Ziyu\.dsh\blueprint\项目；C:\Users\Ma Ziyu\Documents\Blueprint\项目）』。这即为**空态分支的 PASS 形态**。
   - **有项目（备料后）**：顶栏项目下拉可选项目；选中后画布区渲染台树（节点卡带边框/状态色/顶栏号名，白纸黑字官方视觉，B1 修复后 .bpc 作用域内样式齐全）；状态条短暂『读树…』后清空或显示『实时更新已连接』。
5. **想看到台树渲染（可选）**：先用 studio 在任一存储根下创建项目（默认根 C:\Users\Ma Ziyu\Documents\Blueprint\项目；studio 经 /studio 页面使用，非本插件职责），回到 viewer 点「刷新」重读项目列表。

## 2. 首验现象判读表（状态条文案均为 viewer 现行字面量）

| # | 现象（字面量） | 确切含义 | 下一步 |
|---|---|---|---|
| 1 | 台树画布渲染，状态条清空或『实时更新已连接』（viewer.html:236） | 全链路 PASS（标签→iframe→桩→手术→MirrorRender→数据→SSE） | 验收通过；可再滚轮缩放/拖拽/「适配」复核交互（更新不再弹回镜头） |
| 2 | 居中灰字『还没有 Blueprint 项目（存储根：…）』（viewer.html:195） | 诚实空态：项目存储 roots 扫描结果为 0（两根目录磁盘缺失，见 §4） | **不算失败**；要验台树先经 studio 建项目再点「刷新」 |
| 3 | 空态位显示『项目存储读取失败：<原因>』（viewer.html:187） | /api/projects 走了 A3 错误分支：项目存储.json 损坏/不可读（服务端已回 ok:false 并落宿主日志，index.js:74-76） | 看 <原因>（路径/权限/JSON 语法）；修复存储文件后点「刷新」 |
| 4 | 『canvas.js 加载失败（网络或 HTTP 错误，详见宿主日志）』（viewer.html:102 脚本 onerror） | /blueprint-view/canvas.js 请求层失败（网络错误/非 2xx），canvas 包根本没进浏览器 | DevTools→Network 找 canvas.js 的状态码，按第 8 行分派 |
| 5 | 『MirrorRender 未定义（canvas 包加载失败，见控制台）』（viewer.html:124）或启动即『canvas 包未就绪（MirrorRender 缺失）』（viewer.html:336） | canvas.js 没执行到 MirrorRender 赋值（canvas client.js:173，位于 factory 之前的顶层段）：加载失败或顶层中断 | 先按第 4 行查 Network；再按 §3 探针查 w.MirrorRender；console 有无红色顶层异常 |
| 6 | 『canvas 包未暴露台树（手术失效），且原始树形状不认识』（viewer.html:143） | window.__BpView 未挂上 = 手术注入语句（canvas 包内锚点前）未执行 = factory 在注入点之前中断 | §3 探针查 w.__BpView；console 过滤「[viewer]」看 factory 中断告警（见 §3 第 4 条） |
| 7 | 『台树变换失败：<message>』（viewer.html:142） | 台树已暴露但对本次数据变换抛错（数据形状异常） | 看 message；Network 检查 /studio/api/history 响应体是否异常 |
| 8 | 任何『…失败：HTTP <码>』（读树 viewer.html:165、项目列表 :183、canvas.js :102→Network） | 503=宿主转发层未就绪（main.js:26511，刚重启数秒内的正常时序）；404=路由未挂载（插件没加载或路径错）；500=/canvas.js 为手术锚点或解析失败、/api/projects 为存储读取失败（响应体带中文原因）；401/403=鉴权或 Origin 异常（宿主转发已自动带 cookie，理论不该出现） | 503→等几秒点「刷新」；404→检查插件启用与 cordis.patch.yml『Blueprint 侧栏化』段；500→看响应体文本+宿主日志（index.js:149）；401/403→环境问题，报队长 |
| 9 | 右栏格内红色卡片『Blueprint 画布出错：<message>』+「重试/重新打开标签」按钮（client.js:36-39） | tab body 层（Boundary）异常——v19 的 body 只是 iframe，概率极低 | 点「重试」；console 过滤「blueprint-sidebar:」看 diag 日志 |
| 10 | 右栏格整片空白（无 viewer 顶栏、无状态条） | iframe 文档本身没起来：viewer.html 请求失败（Network 看 /blueprint-view/ 状态码）或加载被拒 | 按 §3 直开对照隔离 iframe 因素；Network 查 /blueprint-view/（期望 200） |
| 11 | 状态条『实时连接不可用，改用轮询兜底』（viewer.html:255） | SSE 断开退 5s 轮询（30s 自动回探重连，viewer.html:225-228）——**功能降级而非故障**，树仍以 5s 粒度更新 | 无需处理；持续不恢复再看 Network 的 stream 请求 |
| 12 | 『读树失败：<服务端 message>』（viewer.html:171，如『这个文件夹不是 Blueprint 项目』） | studio API 的 200+ok:false 错误语义（对齐修复 B3） | 按 message 处理（通常是项目路径无效）；属正常错误分派不是插件缺陷 |
| 13 | 『脚本错误：…』/『异步错误：…』（viewer.html:94/:97） | iframe 内兜底落点捕获的未预期异常 | console 看原文定位；主界面不受影响即三层隔离生效的证明 |
| 14 | 台树有内容但卡片无定位/无边框/无状态色（纵向堆叠） | B1 回归：.bpc 承载层缺失或失效（@scope(.bpc) 不命中） | 检查 viewer.html:42 的 div.bpc 是否在位；DevTools Elements 看 stage 祖先是否含 class=bpc |

## 3. DevTools 探针 JS

打开方式：DSH 桌面端内 F12 / 右键→检查（ui-settings 已开 developerTools，cordis.patch.yml L13）。console 面板顶部『top ▾』下拉可切换执行上下文；选 **/blueprint-view/** 即 iframe 上下文，或用下面探针从 top 上下文穿透（同源 dsh-app://app，可直接访问）。

1. **一键三值体检（top 上下文运行）——判层级断点**：
```js
const f = document.querySelector('iframe[title="Blueprint"]');
const w = f && f.contentWindow;
console.log('iframe挂载', !!f, '| MirrorRender', !!(w && w.MirrorRender), '| 台树暴露', !!(w && w.__BpView && typeof w.__BpView.台树 === 'function'));
```
   判读：`iframe挂载 false` → tab body 未挂（回 client.js 层）；`MirrorRender false` → canvas.js 未执行到位（判读表第 4/5 行现象）；`台树暴露 false` → 手术注入未执行（第 6 行现象）。三者全 true 而画面异常 → 数据/渲染层，看 Network 响应体。
2. **iframe console 过滤**：console 上下文切到 /blueprint-view/ 后，过滤框输入 `blueprint-view` 或 `-network` 排噪音；viewer 页自身记录无前缀，canvas 包的告警见第 4 条。
3. **/blueprint-view 直开对照（隔离 iframe 因素）**：top 上下文运行 `window.open('dsh-app://app/blueprint-view/')`（协议层允许 dsh-app: 目标，main.js:26029），新窗口直开 viewer——直开正常而 iframe 内异常 → iframe/标签层问题；直开也异常 → viewer/服务端问题。配套直接探测三个端点：
```js
fetch('/blueprint-view/').then(r => console.log('viewer页', r.status));            // 期望 200
fetch('/blueprint-view/canvas.js').then(async r => console.log('canvas副本', r.status, r.ok ? '' : await r.text())); // 期望 200；非 200 时响应体即中文错误原因
fetch('/blueprint-view/api/projects').then(async r => console.log('项目列表', r.status, JSON.stringify(await r.json()))); // 期望 {ok:true,roots:[...],projects:[]}
```
   注意：canvas.js 响应体很大（约 8301 行手术副本），只在其非 200 时才打印文本。
4. **canvas factory 中断日志位置**：iframe console（过滤 `[viewer]`）中的 console.warn（viewer.html:90）：`[viewer] canvas factory 执行中断（MirrorRender/canvas.css/台树 已在更早阶段就绪）：…`——出现它**不致命**（三件资产在 factory 之前/注入点就绪，viewer 仍可用）；但若同时『台树暴露 false』，说明中断点在注入语句之前，记录 warn 里的 error.message 交队长对 canvas 包行号定位。
5. **宿主侧日志**：/canvas.js 500、/api/projects 失败、404/500 都写宿主 logger.warn（index.js:149/:46/:76，前缀 `blueprint-view: `）——DSH 日志面板搜该前缀，可拿到与浏览器侧互相印证的服务端证据。

## 4. 无项目空态说明（当前环境的预期形态）

- 实测 C:\Users\Ma Ziyu\.dsh\blueprint\项目存储.json：roots 共 2 个——`C:\Users\Ma Ziyu\.dsh\blueprint\项目` 与 `C:\Users\Ma Ziyu\Documents\Blueprint\项目`（后者为 defaultRoot）；**两个目录当前在磁盘上都不存在**（本日 Test-Path 复核）。
- 因此 /api/projects 扫描结果 projects=0 是**诚实输出**（v18 加固前同样为 0，非本次改动引入；扫描对缺失 root 静默跳过，存储文件本身完好故走 ok:true 分支）。
- **验收口径**：重启后看到判读表第 2 行的空态文案（含两个存储根的完整路径）= 空态分支 PASS，不是失败项。**要验台树渲染需先备料**：经 studio 在任一 root 下创建项目（建议 defaultRoot `C:\Users\Ma Ziyu\Documents\Blueprint\项目`），回 viewer 点「刷新」重读列表并选中。
- 反例提示：若空态文案变成『项目存储读取失败：…』（第 3 行），那是存储文件层面的问题（被删/损坏），与『根目录不存在』是两种不同形态，别混淆。

## 5. 验收通过判据（汇总）

1. 单次重启后：右栏『更多』区出现「Blueprint」入口，点击出现标签格，iframe 加载 viewer 页（Network：/blueprint-view/ = 200）。
2. 当前环境：显示空态文案（判读表第 2 行）即 PASS；备料（studio 建项目）后：选项目→台树渲染（卡片有定位/边框/状态色）→状态条『实时更新已连接』或轮询兜底仍更新。
3. 全程主界面无白屏/无崩溃（三层隔离可现场验证：viewer 内人为断网/404 时只影响标签格内状态条）。
4. 无需任何 pnpm 安装/构建步骤；junction 保持 Junction 指向 local-plugins（fix-map §4 已证）。
