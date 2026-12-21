# B2-lite 三件套只读审计（blueprint-b2lite-audit）

- 日期：2026-12-18；审计人：auditor；方式：**只读**（未改动任何被审计文件）
- 授权基线：`blueprint-b2lite-mandate.md`（逻辑架构链不动；其余皆可改；canvas 包本体不许改，手术只能在服务副本上做）
- 审计对象：`index.js`（104 行）/ `viewer.html`（248 行）/ `client.js`（135 行），路径 `C:\Users\Ma Ziyu\.dsh\profiles\desktop\local-plugins\blueprint-sidebar-entry\`
- 对照基准：`@wbohui123/blueprint-canvas@2.0.10` client.js（8301 行）、`@wbohui123/blueprint-studio` src/index.js、DSH 0.3.0-rc.4 桌面宿主（`app.asar\lib\main.js`、`dsh-host-webserver`、`dsh-client-ui-sidebar-right`、`dsh-client-ui-slots`）

## 0. 分级汇总

| 级别 | 定义 | 数量 | 编号 |
|---|---|---|---|
| blocker | 首验必炸 | **0** | — |
| 高 | 管线断 | **1** | B1 |
| 中 | 体验差 | **5** | A1、A2、B2、B3、B4 |
| 低 | 清洁度/边角 | **10** | A3、A4、A6、A7、B5、B6、B7、B8、C1、C2（另有 A5/C3 两条注记） |

结论一句话：**逻辑架构链（标签→iframe→viewer→MirrorRender/台树→studio/api→三层隔离）经逐行核验是健全的，没有 blocker；最重的问题是 viewer 宿主缺 `.bpc` 作用域导致 canvas 组件 CSS 整体失效（B1，一行级修复）；其余为健壮性/效率/错误信息质量。**

## 1. index.js（路由 + 手术 + 项目扫描）

### [中|A1] canvasClient 启动期一次性解析，失败即永久 500
- 证据：`index.js:55`（`const canvasClient = resolveCanvasClient()` 在 `apply()` 时执行一次并闭包缓存）、`index.js:19-23`（`resolveCanvasClient`）、`index.js:60`（null 时每次请求抛『插件未安装？』→ 500）。
- 后果：若插件加载时 canvas 包恰好不可解析（安装中/被移动），之后装好了也永远是 500，直到插件重载。
- 建议改法：把解析挪进 `canvasBundle()` 内（失败不写缓存，下次请求重试）；或缓存失败值但保留显式重试入口。注意成功结果仍应缓存（避免每请求一次 `require.resolve`）。

### [中|A2] projectList 同步 IO 阻塞事件循环 + 每请求全量扫描无缓存
- 证据：`index.js:35-38`（`readFileSync`）、`index.js:43`（`readdirSync`）、`index.js:41/47`（`existsSync`），全部运行在 async 请求处理器内；`index.js:93` 每次请求重新扫全部 roots。
- 后果：roots 多、项目多时阻塞 host HTTP 事件循环（该 server 同时承载 `/studio/api/stream` 的 SSE 长连接，阻塞会拖慢全体客户端）。
- 建议改法：改 `fs/promises`（readFile/readdir/stat），加 5–10s TTL 缓存或按 项目存储.json mtime 失效；roots 展示与目录扫描可分离。

### [低|A3] /api/projects 恒 200，异常全吞
- 证据：`index.js:34-38`（存储读失败→roots=[]）、`index.js:43`（readdir 失败 continue）、`index.js:93`（`json(res, projectList())` 一律 200）。
- 后果：配置坏了（项目存储.json 损坏/丢失）UI 只显示『还没有 Blueprint 项目』，无法区分『空』与『错』。
- 建议改法：返回 `{ ok:false, message }`（与 studio 语义对齐，见 `blueprint-studio/src/index.js:4522`）或至少 `ctx.logger.warn` 留痕。

### [低|A4] 404/500 响应缺 Cache-Control
- 证据：`index.js:94`（404）、`index.js:97`（500）；对比 200 路径都有 `no-store`（`index.js:26/83/89`）。
- 建议改法：补 `Cache-Control: no-store`，行为一致化；顺带可统一 500 不回显内部 error.message（本地工具可接受，但可只回码+日志）。

### [注记|A5] bundleCache 无失效机制（设计取舍，建议注释固化）
- 证据：`index.js:56-59`（`bundleCache !== null` 直接返回）、`index.js:68`（成功才缓存；失败不缓存=失败自愈）。
- 判定：『单次重启即可验收』口径下**可接受**（canvas 升级后重启生效）；失败不缓存意味着锚点缺失时每请求重读 800KB 文件+全文 indexOf——本地开销小，可保留。
- 建议：加注释写明『缓存生命周期=插件生命周期，升级 canvas 需重启』，防止后人当 bug 修。

### [低|A6] createRequire 的 URL 回退在 junction 路径下会解析到错误目录
- 证据：junction 实测：`node_modules\blueprint-sidebar-entry` 是 Junction → `local-plugins\blueprint-sidebar-entry`。主路径 `require.resolve('@wbohui123/blueprint-canvas/client')`（`index.js:20`）无论从真实路径还是 junction 路径出发，向上都能命中 `...\desktop\node_modules\@wbohui123\blueprint-canvas`（v2.0.10 实测存在）——**主路径正确**。回退 `new URL('../../node_modules/...', import.meta.url)`（`index.js:21`）只有当 import.meta.url 为真实路径（local-plugins 下）时才指向 desktop\node_modules；若某天宿主改用 junction 路径加载且未 realpath，`../../` 会落到 `.dsh\profiles\node_modules`（错误位置）。
- 建议改法：回退路径改为基于 `require.resolve` 失败原因显式报错即可（删除 URL 回退），或用 `fileURLToPath(import.meta.url)` 的 realpath 再推导；重写时保持 createRequire 主路径不变。

### [低|A7] 路径二次解码
- 证据：`index.js:79`（`decodeURIComponent(url.pathname.slice(mount.length))`）：`%2F` 会被解码成 `/`，可造成路径段混淆。
- 现状：所有未知路径 404，无实际危害。建议：去掉 decode 或只解码一次并对结果再校验段结构。

### [正面核验] 手术锚点唯一性校验是**正确实现**（重写必须保留同等强度）
- 证据：`index.js:62-66`：锚点字符串 `'function 连线分组(nodes, 线们) {'`，先 `indexOf` 判存在、再从 first+1 二次 `indexOf` 判唯一，任一不满足抛错；`index.js:67` 用字符串 `replace`（只替换首次出现，与唯一性检查自洽）。canvas v2.0.10 中该字符串**恰好唯一**（client.js:1810 声明处；1799/1845 为调用处，不匹配锚点）。
- 语义正确性：注入语句 `window.__BpView = { 台树 };` 落在 factory 作用域内、`function 台树`（canvas client.js:1722，同作用域函数声明，提升先于一切语句执行）之前——**无 TDZ、必然成功**（详见 §4 桩覆盖核验）。

## 2. viewer.html（桩 + 渲染 + 缩放平移 + SSE）

### [高|B1] `#stage` 缺 `.bpc` 作用域 → canvas 组件 CSS 整体失效，渲染输出结构错乱
- 证据链（三段）：
  1. canvas client.js:1281 顶层注入 canvas.css：整段样式以 `@scope (.bpc) { :scope { …令牌… } …组件规则… }` 开头。实测（剥 CSS 注释后按括号配对）：第一个 `@scope (.bpc)` 块覆盖 textContent 起始 0→18304；MirrorRender 组件规则全部在块内——`.nbrick` 首现于 4070（块内），其后 `.band/.bhead/.rail/.s-*/.o-*/.npz/.nmodel/.npulse/.nkz` 同段；`@scope` 之后还有一条全局 `.bpc{position:absolute;inset:40px 0 0;…}`。
  2. MirrorRender 生成的砖就是这些类：canvas client.js:796（`砖.className = 'nbrick o-' + 态 + …`）；定位全靠 `.nbrick{position:absolute}` + 内联 `style.left/top`（canvas client.js:224-227 `挪()`）；连线描色用 `var(--ink)`（canvas client.js:1264）。
  3. viewer.html:34-36：`<div id="viewport"><div id="stage"><svg id="wires">…` —— 整棵 DOM **没有任何 `.bpc` 祖先**，且 MirrorRender 自身不给 stage 加 bpc（canvas client.js:173-1279 范围内无 `stage.className/classList` 写 bpc 的语句）。官方宿主（React Canvas 组件）的做法是 `h("div",{className:"bpc",…})` 包住 `bpc-stage`/`bpc-wires`（canvas client.js:8154-8162）。
- 后果：@scope 不命中 ⇒ `.nbrick{position:absolute;…}` 等全部失效 ⇒ 砖变成纵向堆叠的裸 div（left/top 对 static 元素无效）、无边框无尺寸无状态色、令牌（--ink/--st-*）全 undefined、连线 `var(--ink)` 失效。树『能渲染』但画面结构错乱——首验视觉必不过。
- 建议改法（一行级，照抄官方承载形态）：在 `#viewport` 内加一层 `<div class="bpc" style="position:absolute;inset:0">` 包住 `#stage`（含 `#wires`）。`@scope(.bpc) :scope{令牌}` 落在该层并向后代继承；作用域内组件规则开始命中；用内联 inset:0 中和全局 `.bpc{inset:40px 0 0}`（viewer 顶栏是 37px，40px 那条是给官方 44px 顶栏留的）。
- 附注：`@scope` 需 Chromium ≥118，DSH 0.3.0-rc.4 的 Electron 满足（非问题）。

### [中|B2] 任意一次树更新都重置镜头（用户平移/缩放被弹回）
- 证据：`viewer.html:117`（`renderTree` 内无条件 `requestAnimationFrame(fit)`）→ SSE 每帧（viewer.html:177）、轮询每 5s（viewer.html:186）、手动刷新（viewer.html:239-241）全部触发。
- 建议改法：仅首次渲染/切换项目时 fit（如 `current.key !== projectKey` 时置 `needFit` 标志），更新类重渲染保持 `cam` 不动。

### [中|B3] 读树失败时服务端错误信息被丢弃
- 证据：studio 端 `?要=树` 失败回 **200 + `{ok:false,message}`**（`blueprint-studio/src/index.js:4522`、`:4524`，如『这个文件夹不是 Blueprint 项目』）；viewer 只判 HTTP 层 `resp.ok`（viewer.html:127），`ok:false` 会走到 `树Of(data)`→null→『树数据形状不认识』（viewer.html:129-130）。canvas 官方读法是先 `response.ok` 再 `data.ok` 并抛 `data.message`（canvas client.js:1351-1353）。
- 建议改法：对齐官方：`if (!resp.ok) …; if (!data.ok) { status('读树失败：' + (data.message||'')); return }`。

### [中|B4] loadProjects 不判 resp.ok，错误显示成 JSON 解析异常
- 证据：`viewer.html:138-139`：fetch 后直接 `resp.json()`；服务端 500 文本（index.js:97-98）会令 `json()` 抛 `Unexpected token`，catch 后显示误导性消息（viewer.html:155）。
- 建议改法：`if (!resp.ok) { status('项目列表失败：HTTP ' + resp.status); return }`。

### [低|B5] SSE 失败后永不回切 + 每次切项目新建连接
- 证据：`viewer.html:183-187`（onerror→close→永久 5s 轮询，EventSource 本可自动重连）；`viewer.html:166-170`（每次 `connectStream` 新建一条 EventSource）。官方 canvas 是全局一条（canvas client.js:6252 `new EventSource("/studio/api/stream", { withCredentials: true })`）。切换清理本身是干净的（viewer.html:167-168 先关旧 sse、清旧 timer，无泄漏/重复定时器——task 关注点已核验）。
- 建议改法：共享一条 EventSource + 客户端过滤（过滤逻辑已有 viewer.html:174-175）；轮询兜底保留，可加定期回探 SSE。

### [低|B6] 窗口 resize 不重新适配
- 证据：`viewer.html:205-213`（fit 只在渲染时执行）。建议：`window.addEventListener('resize', fit)`（节流）。

### [低|B7] 平移拖拽可能粘滞
- 证据：`viewer.html:228-234`（pointermove/up 挂 window，指针移出窗口后释放可能收不到 pointerup）。建议：`viewport.setPointerCapture(e.pointerId)`。

### [低|B8] 轮询模式全量重渲染无版本比对
- 证据：`viewer.html:186`（每 5s `loadTree`→`renderTree` 全量 `setData+render`）；官方用 treeVersion/treeClock 抑制重渲染（canvas client.js:6213、:6232）。建议：比对树内容 hash/版本，相同则跳过。

### [正面核验] React 桩对 canvas factory 顶层依赖的覆盖度（对照 canvas client.js L1282-1810 顶层语句逐一核）
- L1282-1810 区间内**会执行**的模块作用域语句全部枚举：
  - L1285 `const React = require("react")` → 桩命中（viewer.html:41-59 提供 createElement 等）✓
  - L1286 IIFE `require("react-dom")?.createPortal` → 桩命中（viewer.html:60 `reactDomStub.createPortal`）✓
  - L1287 `const h = React.createElement` ✓
  - L1333-1335（外部Agent们/Agent按类型/节点标志们纯数据）、L1337（图纸读取对象正则常量）、L1471-1475、L1615、L1693-1697（台树规格）、L1700-1702、L1708、L1710、L1713（纯常量/箭头函数）——无外部依赖 ✓
  - 其余全部是函数声明（含 L1722 `function 台树(tree)`、L1810 `function 连线分组`），声明不执行 ✓
- **结论：临界区间（factory 起点→注入点 L1810）没有任何一条语句会在桩下抛错；`window.__BpView = { 台树 }`（注入于 L1810 前）必然执行成功。** 台树为同作用域函数声明（提升），注入语句无 TDZ 风险。
- L1810 之后的模块作用域语句即使中断（viewer.html:68 的 catch 兜底『定义可能已够用』），三件关键资产已全部就绪：`window.MirrorRender`（canvas client.js:173，位于 factory 之前的顶层段）、canvas.css 注入（canvas client.js:1281，同为前置顶层段）、`window.__BpView`（L1810 注入点）。桩缺 `React.useId`（canvas client.js:1431 用）等 API 只影响组件渲染期，viewer 不渲染组件，**无需补桩**。

### [正面核验] 台树缺失降级链 / SSE 帧形状 / 错误监听
- 降级链完整：可用性检查（viewer.html:84）→ 调用失败 try/catch（:108-109）→ 原始形状兜底（:110）→ 状态条报错；MirrorRender 缺失有双保险（:91、:243）。
- SSE 帧形状与 studio 一致：`blueprint.tree` 帧 `{type,项目,root,tree:{根们,节点们,…}}`（blueprint-studio README:17；src/index.js:5069-5078 stream 对全体 clients 推送+快照重放，session 参数不参与 tree 帧路由）；`blueprint.tree_error` 帧存在（blueprint-studio/src/index.js:45、:69、:78、:79，带 root）——viewer.html:174-179 的 `frame.项目 || frame.root` + 类型分支与之吻合。
- 树数据形状：`?要=树` 响应为顶层 `{ok,项目,名字,根们,节点们,方案们,…}`（blueprint-studio/src/index.js:4526；README:16）——`树Of`（viewer.html:86-87）对 history 响应（走 节点们 分支）与 SSE 帧（走 .tree 分支）都能命中 ✓。

## 3. client.js（标签注册 + iframe body）

### [低|C1] canvasFrameProps 是死代码
- 证据：`client.js:36-49` 定义后全文件无调用（v18 起走 renderSlot 路径，CanvasHost 不用它）；注释 client.js:3-4 还在描述 v17 旧路径。建议：整段删除，防止误用/误读。

### [低|C2] CanvasHost 形参未用
- 证据：`client.js:51`（`function CanvasHost(slotProps)` 收而不取）。建议：去形参或注释『iframe 不消费 slot props』。

### [注记|C3] ctxRef 无卸载清理
- 证据：`client.js:12`（模块级 `ctxRef`）、`:104`（apply 时赋值）。插件热卸载后 Boundary 的『重新打开标签』（:30）可能调到旧 ctx。DSH 插件基本不热卸载，风险低；重写时顺手在 dispose 置 null。

### [正面核验] 探测容忍 / 单 key 注册 / iframe 属性（task 三关注点全过）
- 探测容忍：`client.js:62` `if (!props || !props.useTabInfo) return null`——与 DSH 0.3.0-rc.4 事实吻合：`sidebar.right.pane.tab` 是 keyed 槽并注入 tabInfo hook（dsh-client-ui-sidebar-right/src/client/index.ts:249-250；tab-info.ts:29-32 `useTabInfo`）；空 props 探测时画 null 不挂载，正确。
- 注册形态：`client.js:117-118` `ctx.slots.register({ name: "sidebar.right.pane.tab", key: TAB_ID }, BlueprintTabBody)` 与宿主自身用法一致（sidebar-right/src/client/index.ts:308-309 以 name+key 注册 guide 条目）；侧栏标签经 `sidebarRightTabs.register`（client.js:106-112）带 guide 数组（:92-97）且有幂等守卫（:108 `get(TAB_ID)` 已存在则跳过）。
- iframe 属性：`client.js:53-57` src 用**绝对路径** `/blueprint-view/`（在 dsh-app://app 源下正确，见 §4-D1）、有 title、无边框、绝对定位铺满。可选增强：onLoad 骨架/loading 态（低）。
- Boundary：getDerivedStateFromError 记日志+降级 UI（client.js:19-34），配合 iframe 层与 studio 服务端 try-catch 构成三层隔离 ✓（与授权架构一致）。

## 4. 跨文件（相对路径 / 鉴权流 / 存储一致性）

### [正面核验|D1] dsh-app://app 源解析与鉴权流——现设计正确，重写必须保持
- 协议层（`app.asar\lib\main.js`）：`dsh-app` 注册为 privileged scheme（:25861-25871，standard/secure/supportFetchAPI/stream）；`protocol.handle`（:26506-26515）把非静态路径全部 `forwardWebRequest(request, hostUrl, hostCookie)` 转发到 host；host 未就绪回 503（:26511）。
- 转发层（main.js:21619-21650）：剥 host/origin/cookie/sec-fetch-site，**注入 hostCookie**（桌面私有凭据）；`Origin` 存在且 ≠ `dsh-app://app` 时 403（:21622）；set-cookie 等不回传渲染层。
- 服务端（dsh-host-webserver/src/index.ts）：所有具名路由过统一 admission（:609-643，:635-640 deny→401/403/503）；**未声明 auth 的路由默认 `'required'`**（:781 `auth ?? 'required'`）——`/blueprint-view/*` 与 `/studio/api/*` 一样受 cookie 保护，无本地匿名暴露。
- 匹配语义（webserver :797-806）：exact 优先、**最长前缀**胜出，`/blueprint-view` 前缀命中 `/blueprint-view` 与 `/blueprint-view/...`——index.js:81（`rel === '' || rel === '/'`）与之相容；该模式与 studio 自身完全同构（blueprint-studio/src/index.js:5268-5273）。
- **硬约束（重写红线）**：页面内所有请求必须保持**绝对路径**（`/blueprint-view/…`、`/studio/api/…`）。相对路径会解析成 `dsh-app://app/blueprint-view/api/...`，转发后即 404。viewer.html:125/138/170 与 client.js:54 目前全部正确。
- iframe 源 = `dsh-app://app`（同父页源）⇒ iframe 内 fetch 的 Origin 通过 :21622 检查；`credentials:'same-origin'`/`withCredentials` 在该源下是冗余但无害。

### [正面核验|D2] 项目存储读取与 studio 同源
- index.js:32-38 读 `DSH_HOME/blueprint/项目存储.json` 的 `roots`；实测 `DSH_HOME=C:\Users\Ma Ziyu\.dsh`，该文件存在且形如 `{version,revision,defaultRoot,roots:[…]}`（与 studio 的 数据根/项目存储 一致：blueprint-studio/src/借来的/路径.js:9-11 注明『装成插件时数据放 $DSH_HOME/blueprint』）。`信息.db` 文件名与 studio 口径一致（blueprint-studio/src/index.js:4539 `信息库路径`）。

### [正面核验|D3] canvas 包本体未被写入（硬约束③满足）
- index.js 的手术是『读原文 → 内存字符串 replace → 经 /canvas.js 提供内存副本（bundleCache）』（index.js:61-69），全程**不落盘、不写 canvas 包**——服务副本=内存副本。升级覆盖风险为零；重写时保持只读源文件。

## 5. 附录：外部事实行号索引（供后续任务引用）

- canvas client.js（@wbohui123/blueprint-canvas@2.0.10）：L173 MirrorRender 定义；L224-227 挪()（left/top 定位）；L796 砖类名生成；L1264 连线 var(--ink)；L1281 canvas.css 注入（@scope(.bpc) 包令牌+组件规则）；L1282 __ModuleLoader__.load；L1285-1287 模块级 require；L1722 function 台树；L1810 function 连线分组（手术锚点，唯一）；L1351-1353 官方 data.ok 判定；L6252 官方 EventSource；L8154-8162 官方 div.bpc→bpc-stage→bpc-wires 承载。
- blueprint-studio src/index.js：L4519-4527 树()（200+ok:false 错误语义）；L5069-5078 stream()；L5268-5323 prefix 挂载；README L16-17 API/帧形状。
- DSH 桌面宿主 app.asar\lib\main.js：L25861-25871 scheme 特权；L26506-26515 协议转发；L26511 503；L21619-21650 forwardWebRequest（L21622 Origin 403、L21633 hostCookie）。
- dsh-host-webserver src/index.ts：L781 默认 auth='required'；L609-643 admission；L797-806 最长前缀匹配。
- dsh-client-ui-sidebar-right src/client：index.ts L249-250（pane.tab keyed 槽+tabInfo hook）、L308-309（name+key 注册样例）；tab-info.ts L29-32。
- 存储实测：C:\Users\Ma Ziyu\.dsh\blueprint\项目存储.json；junction 实测：node_modules\blueprint-sidebar-entry → local-plugins\blueprint-sidebar-entry（Junction）。

## 6. 给重写者的最小必修集（按优先级）

1. **B1**：viewer 加 `.bpc` 承载层（一行级，否则视觉必挂）。
2. **B3/B4**：fetch 错误语义对齐 studio 的 `{ok,message}`（否则现场排障全靠猜）。
3. **B2**：更新不重置镜头（否则交互不可用）。
4. **A1/A2**：canvas 解析可重试 + 项目扫描异步化/缓存（否则插件态脆弱且拖累 SSE）。
5. 其余低级项按清洁度批量清理（C1 死代码、A4 头部一致性、B5-B8 交互打磨）。
6. **保持不动**（授权基线）：逻辑架构链、绝对路径约定、手术锚点唯一性校验、canvas 包只读、内存副本手术、三层隔离。
