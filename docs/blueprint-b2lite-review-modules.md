# B2-lite 模块合并审查门（blueprint-b2lite-review-modules）

- 日期：2026-12-21；审查人：reviewer（审，只读）；任务：t6——t4/t7/t8 三条模块分支的**合并前总审查门**（用户纪律：写完必审才部署）
- 审查对象：`git diff 115bb12..mod/ui`（4fd6c0a，viewer.html 83+/16-）、`115bb12..mod/ops2`（38d26d0，index.js +55/-1、assets/viewer-ops2.js +545）、`115bb12..mod/nav`（09af5ad，client.js +209/-14、assets/viewer-nav.js +125）
- 审查方式：**纯只读**——逐分支全量 diff 逐行读 + 官方源码行号对照（canvas/平台入口/节点信息/layout）+ 独立重跑语法检查 + `git merge-tree` 虚拟合并冲突检测；未发任何写请求、未动任何分支

## 0. 结论一页

| 分支 | 判定 | 一句话 |
|---|---|---|
| **mod/ui**（t4 换装） | **打回（needs_revision）** | 仅 1 处**中级**必修：`--at-surface-sticky` 使用未定义（viewer.html:68 用、全文件无定义）→ 顶栏玻璃条背景无效值退透明，与分支自述『84% 底色』不符；一行补定义即可复审通过。其余全过（所有权/挂载点/F1-F2 顺修/语法/皮肤钩子证据）。 |
| **mod/ops2**（t7 P2+信息面板） | **可合并** | 契约三通道（改方案/接入/节点信息）POST/GET 形状全部=取证行号；零定时器/观察者/连接（grep 实证）；休眠态安全。唯一缺口是**互操作未闭环**（viewer.html 无 register 调用、opts 未含 ops 回调）→ 接入/信息面板合并后休眠——接线必须落在 viewer.html（mod/ui 文件），**建议随 mod/ui 打回修订随行**（定稿见 §3）。 |
| **mod/nav**（t8 宿主导航深化） | **可合并** | bp-nav v1 协议双侧字面量一致、来源校验/防重入/diag 细分到位；sessions 联动形状=layout:6116-6128/:11142-11143 实证；注册链四块一行未动；三分支合并后全链激活（mod/ops2 的 assets 路由自动伺服 viewer-nav.js，t8 标注的限制自动解除）。 |

**t3 放行条件：mod/ui 补一行令牌定义（建议随行 ops2 接线）→ 快速复审 → 三分支全可合并 → 放行 t3。**当前不满足（mod/ui 打回），t3 暂缓。

## 1. 文件所有权合规（清单①）——全过

| 分支 | 任务书所有权 | 实际改动（name-status） | 判定 |
|---|---|---|---|
| mod/ui | 只动 viewer.html | `M viewer.html`（唯一） | ✓
| mod/ops2 | 只动 index.js + assets/viewer-ops2.js | `A assets/viewer-ops2.js` + `M index.js` | ✓
| mod/nav | 只动 assets/viewer-nav.js + client.js | `A assets/viewer-nav.js` + `M client.js` | ✓

三分支改动文件**两两不相交** → 文本冲突不可能；`git merge-tree --write-tree 115bb12 ↔ 各分支` 三次虚拟合并 **conflicts=0**（§6 有命令记录）。合并次序任意。

## 2. mod/ui（t4 换装）审查

### 通过项

- **挂载点（清单④半边）**：head 两个 `<script defer src="/blueprint-view/assets/viewer-ops2.js|viewer-nav.js" onerror="静默">`——URL 与文件名和 mod/ops2/mod/nav 的资产一一对应；defer 语义正确（文档解析完=晚于两段内联脚本与 canvas.js，模块可安全引用 window 全局）；未合并分支时 404 静默容错，不破主流程。✓
- **F1 顺修核验**（t5 finding）：观察者收进 `观察者们` 数组，`pagehide` once 断开两个 MutationObserver（viewer.html 新 :345-352 一带）——修法正确；残余极端路径（iframe 摘除不触发 pagehide）留小尾巴，注释已如实声明，可接受。✓
- **F2 顺修核验**（t5 finding）：换类型提交改为传控件引用——失败**不关表单**原地可改可重试（F6 语义），提交中 `换钮.disabled` 防双发，成功才 close；平台操作 永不外抛故无悬挂禁用路径。✓
- **皮肤钩子证据核实**：canvas.css `@scope(.bpc){ :scope{ … --surface:var(--skin-surface,#FFF); --canvas:var(--skin-surface,#FFFFFF) …} }` 实测存在（canvas client.js 注入文本内 var(--skin-surface) 逐处命中）→ `#viewport > .bpc { --skin-surface: var(--at-canvas-paper, #ffffff); }` 的注入手法成立，砖块 @scope 规则零改动。✓
- **#empty[hidden] 兜底**：作者级 display:flex 会盖过 UA 隐藏——补显式 `#empty[hidden]{display:none}`，正确。✓
- **令牌回退**：全部 `var(--dsw-alias-*, fallback)` 带回退（审计输出：dsw-alias 族『未定义』属运行时镜像设计，非缺陷）。✓
- **语法**：内联脚本 ×2 node --check 独立复跑全过（5387/42013 字符）。✓
- **架构红线**：渲染/SSE/镜头/相机/操作链零触碰（diff 只含 CSS、两处顺修、两行挂载标签）；mandate 链路不变。✓

### 打回项（中级 × 1，必修）

**[中] `--at-surface-sticky` 使用未定义**——`header { background: var(--at-surface-sticky); … }`（新 viewer.html:68 一带）引用了该令牌，但**全文件（:root 与 body[data-ds-dark-theme] 两块）均未定义**（令牌审计：defs=34 中无 at-surface-sticky；uses=45 中命中）。CSS 无回退的未定义自定义属性 → 声明无效于计算值 → background 退 initial=**透明**：顶栏失去『84% 底色玻璃条』（分支自述与文件头注释均声称 84%），仅剩 blur+下边框，观感与设计口径不符，且每次加载必现。t4 自验『style 括号平衡 62/62』只查语法不查令牌存在性，属漏检。

最小修复（mod/ui 分支内两行）：

```css
:root { /* …既有令牌后追加… */
  --at-surface-sticky: color-mix(in srgb, var(--dsw-alias-bg-base, #1b1d21) 84%, transparent); }
body[data-ds-dark-theme] { /* …同处追加… */
  --at-surface-sticky: color-mix(in srgb, var(--dsw-alias-bg-layer-1, #1b1d21) 88%, transparent); }
```

（色值口径由 writer 按 agent-teams 令牌派生习惯定；判据只有一个：**定义必须存在**，84%/88% 只是示例。）

### 低级（不阻塞，可随行可不做）

- [低] `--at-radius-md`、`--at-accent-soft-hover` 定义未用（无害闲令牌；at-radius-sm 表面『未用』实为 mod/ops2 注入样式在用，非冗余）。
- [低] defer 挂载引用的资产在本分支独立存在时 404——设计如此（容错降级），非缺陷，标注即可。

## 3. mod/ops2（t7 P2 + 信息面板）审查 + 互操作定稿（清单②④）

### 通过项

- **契约②**：①不删了=改方案整份重发+方案拿掉纯函数平移（模块 :207-250，与 canvas:6780-6785/:4940-4948 逐字段同 v24 内联版）；②接入=候选过滤照 canvas:8258（非灰/非队员/非待删/异树，树根==null 兜底自声明）→ POST `{动作:"接入独立节点",编号,上一层}`（:322-336，平台入口:810-817）；③节点信息=GET `node-information?项目&id=编号` 先判 data.ok（:110-121，节点信息.js:59），字段 id/name/kind/session/state/描述/大师/文件/文件位 逐一=节点信息.js:34/:38/:40。灰卡不发 GET 只给说明（:427-429）——诚实降级。✓
- **index.js v23 路由**：`/blueprint-view/assets/` 段级白名单（禁空段/./..、禁反斜杠、首字符字母数字、`[A-Za-z0-9._-]` 段规则、扩展名 Content-Type 白名单、stat isFile、no-store、HEAD 支持、不列举目录）；沿用 A7 不 decode——%2E 不还原。既有路由/手术/缓存零改动。✓ **该路由是通用目录路由，同时伺服 mod/nav 的 viewer-nav.js（t8 标注的『index.js 未挂 nav 路由』限制在三分支合并后自动解除）。**
- **资源纪律**：grep 实证 0 setInterval/setTimeout/EventSource/MutationObserver/WebSocket（唯一命中是注释）；信息面板瞬态监听（keydown/pointerdown）关闭即移除（:464-483）。✓
- **容错**：顶层单 try/catch IIFE、window/document 缺失静默、重复加载守卫（window.BpvOps2 存在即跳过）、异步全吞错不触发页面 unhandledrejection 兜底。✓
- **语法**：node --check 独立复跑过（545 行模块 + index.js v23）。✓

### 互操作定稿（t7 遗留『待 t6 定稿』——本审查裁定）

现状：模块提供两口径（A `window.BpvOps2.register(api表)`、B `window.BpvOps2.hooks.install(mirror)`，:520-538）；**viewer.html（mod/ui）两者都没调，MirrorRender opts 也不含 ops 三回调** → 合并后模块**休眠**（加载+注入样式+零副作用，接入/信息面板两钮不画；不删了 P2.1 已由 v24 内联实现点亮，不受影响）。当前测试项目 0 方案/单树，休眠态**零用户可见影响**。

**裁定**：

1. **正式口径 = A（register + 函数形式 api 表）**。api 表字段：`getProject()`（函数，切项目免重注册）、`getTree()`（函数，currentTree 引用会过期）、`平台操作`、`loadTree`、`status`、`节点ById`。**hooks.install 保留为兼容别名**（模块自述允许；删除亦可，改动限本文件，非本次必改）。
2. **接线落点 = viewer.html（mod/ui 文件）→ 建议随 mod/ui 打回修订随行**（所有权上不能落在 mod/ops2；单独等合并后 master 补丁会破三权分立的写权归属）。接线代码（5-8 行，加在 ensureMirror 内、建 mirror 之前——ensureMirror 首渲染才跑，彼时 defer 模块已执行完毕）：

```js
if (window.BpvOps2) window.BpvOps2.register({
  getProject: function () { return streamProject; },
  getTree: function () { return currentTree; },
  平台操作: 平台操作, loadTree: loadTree, status: status, 节点ById: 节点ById
});
// MirrorRender opts 追加两行（不删了维持 v24 内联实现，最小接线）：
//   onAttachIndependent: window.BpvOps2 ? window.BpvOps2.ops.onAttachIndependent : undefined,
//   onOpenProfile:       window.BpvOps2 ? window.BpvOps2.ops.onOpenProfile : undefined,
```

3. **onUndoDelete 维持 v24 内联实现**（已点亮且经 t5 审查）；模块版不删了为重复实现，留作后续去重可选项（删内联改走 ops 版，二选一，非本次必改）。

## 4. mod/nav（t8 宿主导航深化）审查（清单②③）

### 通过项

- **协议②双侧核验**：字面量一致——`type:"bp-nav"`、`v:1`、动作 `open-session`/`session-selected`/`hello`、targetOrigin=`location.origin`（client.js NAV_* 常量 ↔ viewer-nav.js PROTOCOL/VERSION）；**t2 旧协议 `{source:"blueprint-view",type:"open-session"}` 同链受理**（isLegacy 分支）→ viewer.html v24 内联 postMessage 无需改动即继续工作。✓
- **来源校验**：`event.source === iframeEl.contentWindow`（CanvasHost 加 ref 溯源，渲染结构一行不变）；ref 失联退化 `/blueprint-view/` 路径身份（同源可读才判，跨源读 location 抛错即拒）；origin 校验；版本校验。**比 v23 的『只看 payload 字段』严格——安全性提升非回归。**✓
- **防重入**：同会话 800ms 合并窗 + openInFlight 在飞标记（try/finally）。✓
- **会话联动证据**：`sessions` 服务 `list.subscribe/getSnapshot`、快照 `byId` 行 {id,cwd,…}、主视图判定 `retainedBy.mainView > 0` —— 与 blueprint-layout 官方用法逐行同构（layout client.js:6116-6128 同款订阅、:11142-11143 同款判定，本审查实读核验）。scope.effect 可用则随作用域退订，不可用降级直订（注释如实标注）。✓
- **页内注入**：iframe load 后同源注入 `<script id=bp-nav-module src=/blueprint-view/assets/viewer-nav.js>`，onerror 自摘除 + info 级 note；与 mod/ui 的 defer 标签双路加载 → 模块幂等守卫（`if (window.BpvNav) return`）只认第一份，多一次同源 fetch 无害。✓
- **高亮**：只用官方词汇 `.band[data-node=会话]→closest(".nbrick")` 加 `.sel/.selband`；自己加的类记账换/清时还掉（资源恒有界）；不动镜头。✓
- **注册链零回归（清单③）**：tabDefinition、sidebarRightTabs 注入+幂等、pane 单 key、guide 四块一行未动（diff 实证）；CanvasHost 仅加 ref；dispose 增清 iframeEl。✓
- **语法**：client.js v24 与 viewer-nav.js node --check 独立复跑过。✓

### 低级（不阻塞）

- [低] 高亮在 mirror.render() 重画后会暂失（砖 DOM 重建，类随旧元素消亡），待下一次 session-selected 推送恢复——视觉暂失非错误；可选后续：接线 render 后重打（需 viewer 侧配合，本次不做）。
- [低] `BpvNav.openSession` 公共 API 暂无调用方（页内仍走旧协议——设计保留的双轨）；可选后续迁移。

## 5. 跨分支合并面

- 三分支文件两两不相交（§1）；两两 `git merge-tree --write-tree` conflicts=0 ×3 → 任意次序合并无冲突。
- 协同闭环：mod/ui 挂载标签 + mod/ops2 assets 路由 + mod/nav client v24/模块 → **nav 全链激活**（挂载或注入任一路即可，双路幂等）；**ops2 仍休眠直至 §3.2 接线落地**。
- 退化矩阵（单分支存在时）：只 mod/ui → 两模块 404 静默，v24 旧行为；+mod/ops2 → ops2 加载休眠、nav 404；+mod/nav（无 ops2）→ nav 注入 404 容错，旧协议照常。各态均安全。

## 6. 审查人独立验证记录

| 命令/动作 | 结果 |
|---|---|
| git log --graph / branch -v | 三分支均基于 115bb12；工作树干净（仅 docs/ 未跟踪与团队状态） |
| git diff --name-status ×3（115bb12..各分支） | 所有权清白（§1 表） |
| git merge-tree --write-tree 115bb12↔mod/ui / mod/ops2 / mod/nav | conflicts=0 ×3 |
| node --check：mod/ops2 index.js、mod/nav client.js、viewer-ops2.js、viewer-nav.js | 全 exit 0 |
| mod/ui viewer.html 内联脚本抽取 ×2 + node --check | 全过（5387/42013 字符） |
| viewer-ops2.js / viewer-nav.js 资源 grep（定时器/观察者/连接） | ops2=0（唯一命中为注释）；nav=0 |
| mod/ui 令牌审计（defs/uses 全量对照） | 唯一使用未定义：at-surface-sticky（打回项）；dsw-alias 族为运行时镜像设计 |
| canvas.css --skin-surface 钩子实读 | @scope(.bpc):scope 存在 var(--skin-surface,#FFF)——mod/ui 注入手法成立 |
| 节点信息.js:34/:38/:40 字段实读 | id/name/kind/session/state/描述/大师/文件/文件位 = ops2 模块取用逐一吻合 |
| layout client.js:6116-6128/:11142-11143 实读 | sessions 订阅形状与 retainedBy.mainView 判定 = client.js v24 同构 |

## 7. 打回修复清单（转 writer，mod/ui 分支内）

**必修（打回原因，中级）**

1. viewer.html 令牌 `--at-surface-sticky`：在 `:root` 与 `body[data-ds-dark-theme]` 两块各补一行定义（§2 给了示例值；判据=定义存在、口径自洽）。修完顶栏玻璃条恢复底色。

**强烈建议随行（点亮 mod/ops2，非打回原因）**

2. viewer.html ensureMirror 内按 §3.2 加 BpvOps2.register（5 行）+ opts 两行（onAttachIndependent/onOpenProfile）——mod/ui 修订时顺带落地，三分支合并后 ops2 即全亮；不随行则 ops2 合并后休眠（无害，留给后续接线任务）。

**复审口径（快速复审，不需全量）**：只验 ①令牌定义存在（审计脚本重跑，USED-BUT-UNDEFINED 中 --at-* 为空）②（若随行）接线 7 行语法 + 与 ops2 模块命名空间对上（BpvOps2.register/ops.onAttachIndependent/ops.onOpenProfile 字面量）。其余项本轮已全过，不重复审。

## 8. 审查边界声明

- 本审查为**静态只读**：三分支全量 diff 逐行读 + 官方源码行号对照 + 独立语法/冲突/令牌复核；未发任何业务写请求，未 checkout/merge/rebase 任何分支（merge-tree 为虚拟合并，不动引用）。
- 深浅主题实测变色、ops2 接线后的端到端点亮、nav 高亮实机表现，均属 t3 部署后的运行时验证（ops-api §5 顺序 + 本报告 §5 退化矩阵）。
- 与 t5 结论的关系：t2 主干（P0/P1）已过 t5 审查门；本轮三分支不改 t2 已审逻辑（mod/ui 仅动样式与两处 t5 finding 顺修——F1/F2 核验通过；mod/nav 对 t5 已审的 v23 旧协议链是**严格化**（来源校验）非放松）。

## 9. 快速复审（t10，2026-12-21）——mod/ui 修订 c89dce2 过门

- 复审对象：`mod/ui` 修订 commit `c89dce2`（4fd6c0a 之上 23+/1-，**仅 viewer.html**，所有权不破）；复审口径=本报告 §7。
- **①令牌审计（重跑）**：defs=35（新增 --at-surface-sticky）、uses=45；USED-BUT-UNDEFINED 中 **--at- 族清零**（仅剩 --dsw-alias- 族=运行时镜像设计，各处带回退）✓。定义落位：`:root` 浅=bg-base 84%、`body[data-ds-dark-theme]` 深=bg-layer-1 86%，与 §2 修复指令一致——顶栏玻璃条底色恢复。DEFINED-BUT-UNUSED 仍为 at-radius-md/at-accent-soft-hover 两个无害闲令牌（radius-sm 为 mod/ops2 注入样式所用，非冗余）。
- **②接线对位（口径 A）**：ensureMirror 内 `if (window.BpvOps2) window.BpvOps2.register({ getProject: 函数, getTree: 函数, 平台操作, loadTree, status, 节点ById })`——六字段与 mod/ops2 模块 `register(表)` 的取用面（viewer-ops2.js:77/:91/:127/:164/:176/:196）逐一命中，函数式 getProject/getTree 符合 §3.2 定稿（切项目/树重渲染免重注册）；opts 增 `onAttachIndependent/onOpenProfile`（`BpvOps2.ops` 取用，模块缺席传 undefined→canvas:835/:809 不画钮）；不删了维持 v24 内联实现（§3.2 裁定）✓。模块缺席守卫 `if (window.BpvOps2)` 静默跳过，零影响 ✓。旧注释『onAttachIndependent 不传』同步改为只提 onOpenPlugins——注释与代码一致 ✓。
- **语法/合并复核**：v25.1 内联脚本 ×2 node --check 全过（5387/42781 字符，script2 增量=接线代码）；`git merge-tree --write-tree 115bb12↔mod/ui` conflicts=0（c89dce2 后仍无冲突）。owner 复核：`4fd6c0a..mod/ui` 仅 `M viewer.html`。
- **判定：PASS——mod/ui 打回项闭环。三分支（mod/ui=c89dce2、mod/ops2=38d26d0、mod/nav=09af5ad）全部可合并，放行 t3。**t3 部署后按 §5 退化矩阵与 ops-api §5 顺序做运行时验收（P0 点钮 + uiWorkspace/nav 高亮人工确认）。