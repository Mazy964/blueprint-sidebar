# P2·F 文件廊 viewer 模块设计（p2-files-design）

- 日期：2026-12-21；设计人：writer（t39）；分支 p2/files（基线 9861c28=v34 预备，viewer-files.js 挂载点已备：viewer.html head defer 标签 + BpvHost + bpv-frame）
- 上游参照：`@wbohui123/blueprint-files`（文件流.js + 生成.mjs + 编译产物 client.js）、blueprint-studio src/index.js 与 产物.js/材料.js、blueprint-layout README:21（文件廊条目）
- 前置档：blueprint-feature-parity.md:24/:79（文件廊=P0 缺口 #7 成果查看）、blueprint-parity-modules-w2.md（F 模块计划：前端 assets/viewer-files.js；后端『可能需要 index.js 新路由』——本轮取证后**不需要**，见 §2）

## 0. 结论一页

**v1 闭环 = 入口 → 选节点 → materials 列表 → 16:9 卡片（预览）→ 打开/定位**：顶画布左下角常驻小入口「文件廊」→ dialog 画廊（节点锚定 + 范围三选 + 搜索/类型筛选/分页）→ GET `/studio/api/materials?view=used`（**上游现成接口，零新路由、零 index.js 改动**）→ 16:9 卡片网格（`.artifact-tile` 语义照抄：预览区 aspect-ratio 16/9 + 标题/时间/大小 + 打开/定位钮）→ 图片与文档预览走 GET `/studio/api/material-preview`（blob/JSON）→「打开」POST `/studio/api/artifact-open`（dsh 原生系统打开）、「在文件夹中显示」POST `/studio/api/artifact-reveal`。

| 范围 | v1 做 | v1 不做（留 P2+，全部如实降级） |
|---|---|---|
| 数据视图 | `view=used`（节点做了/看了/拿给人看的成果，上游画廊主视图） | `view=assets` 目录浏览（素材/.blueprint-tmp/.blueprint-evidence 面包屑浏览）；`view=live` 外部节点实时产物页 |
| 范围 | scope 三选：self（本节点）/branch（含血统，默认=上游默认）/project（整个项目） | — |
| 预览 | 图片（含 cover 封面）blob 内嵌 img；文档 JSON 摘要文本 | 音视频页内播放（打开走系统）；slides/office/playable 页内渲染 |
| 打开 | artifact-open（系统默认应用）+ artifact-reveal（资源管理器定位） | dsh 停靠栏打开（dsh-resource://file/session/…，需 client.js postMessage 最小接线，见 §3.6）；「引用」进对话输入框 |
| 刷新 | 事件驱动（bpv-frame blueprint.tree/busy 帧 + 手动刷新钮） | 上游 3/5 秒定时轮询（与零定时器纪律冲突，见 §3.5 诚实声明） |

## 1. 上游文件廊形态取证（全部行号实证）

### 1.1 包结构与装配链

- `blueprint-files` 包 = **左窗页签壳**：`文件流.js`（184 行）在官方 layout 注册左窗页签 `blueprint.left.tab key:files`（:171-178），把**编译时嵌入的 viewer 原件**挂进页签；`生成.mjs`（45 行）从上游 viewer 源码抠出四块拼进 client.js：`viewer/materials.js`（材料浏览器）、`viewer/artifacts.js`（**产物画廊 ArtifactGallery**）、`viewer/artifacts.css`、`viewer/studio.html` 的 预览网址/打开产物 两函数（生成.mjs:17-33 `装旧件` 缝合，`between()` 唯一性校验）。
- 画廊本体（client.js 内嵌）：`window.ArtifactGallery({pane,current,stream,previewURL,openFile,referenceFile,revealFile})`——`current()` 给 `{session, nodeId, galleryVisible}`（文件流.js:101），会话切换重挂载不重读（:50-52）。
- 顶栏形态（layout README:21）：**外部节点的文件廊默认显示同一份实时产物，复用普通文件的 16:9 卡片、内容预览、搜索、筛选和分页**；可见时每 3 秒更新（外部节点）/5 秒（普通节点），切页签/隐藏取消（文件流.js:139-162 generation+timer）。

### 1.2 16:9 卡片（上游 .artifact-tile 逐行）

- **CSS**：`#pane-artifacts .artifact-tile-preview { width:100%; height:auto; **aspect-ratio:16/9**; … }`（client.js artifacts.css 段）；卡片容器 `article.artifact-card.artifact-tile`；网格 `.artifact-grid { grid-template-columns: repeat(auto-fill, minmax(min(360px,100%),1fr)); gap:12px }`。
- **卡片结构**（`galleryCard(item)`）：预览钮（`contentPreview`：图片走 previewURL、其余 GET `/studio/api/material-preview` blob→img 或 JSON→文档摘要；`IntersectionObserver` 懒加载，`previews.observe`）+ 状态角标（不可用/封面较旧）+ footer（`item.title` + title 悬停全信息 [标题/路径/最后修改/大小/描述] + 钮组【打开/引用/(资源管理器)】）；目录/网页类各自分支（url 项 window.open）。
- **数据项字段**（产物.js:312-361 汇集产物）：`{id(=path), title, path, kind, session, time, seq, callId?, source, excerpt, description?, opening?, nodeId, nodeName, nodeStatus, history[], available, unavailableReason, modified, size, cover{path,modified,stale}?, url?, directory?, declared}`；kind 枚举 = image/document/web/pdf/slides/office/video/audio/playable/file（client.js `names()`）。
- **合并语义**：同一文件多条引用合并一张卡（`grouped by ref.path`，产物.js:323-329），`history` 留全部来源（哪轮/哪个会话/什么来源：输出引用/交付入口/点名/用户给的…），`列入的引用`（:304-310）过滤纯检索候选与上下文引用——**列表只收节点做了、看了、拿给人看的**（:301-303 注释原话）。

### 1.3 搜索/筛选/分页（服务端参数）

画廊每次 `load()` 发 `GET api/materials?` → 缝合层补 `/studio/` 前缀（生成.mjs:27），参数 `session,view,scope,path,offset,limit,query,kind[,id,seq,callId]`；工具条 = 类型下拉（8 类+所有类型）+ 刷新钮 + 搜索框（`material-toolbar`）；分页 `material-paging`（上一页/下一页，`limit=60`，`more` 标记）；状态行 `{from}–{to} / {total} 项`。

### 1.4 打开/预览链路（上游怎么开一个文件）

1. `打开产物(item)`（生成.mjs 从 studio.html 抠出）：reveal/system 类 → **POST `api/artifact-open`/`api/artifact-reveal` `{session, path}`**（宿主 dsh 原生命令打开/定位，index.js:4698-4715 `打开本地产物`）；`url` 项 → window.open；`browser` 类 → `预览网址()`；document → `开文件`（dsh 停靠栏 `openResource`）；audio/video → `开预览`（`预览网址` 换 hostname 127.0.0.1↔localhost 的 http 地址）。
2. `预览网址(会话,位)`（client.js 内嵌）：`studio/preview/<会话>/<路径>`——dsh-app 源拼不出时换回环主机名+同端口拼 http 地址；桌面版另有 `window.blueprintDesktop?.previewURL` 桥。**我们的 iframe（dsh-app://app）没有这座桥、也没有独立 http 端口可推**——这是 v1 预览改走 `material-preview` 的根因（§2.2）。
3. 停靠栏打开：`文件地址(会话,路径)` = `dsh-resource://file/session/<编段>/<编段>`（文件流.js:11-14），经 `ctx.sidebarRight.openResource`（:174）——**iframe 内做不到**，需 client.js 接线（§3.6，v1 不做）。

## 2. 数据来源结论：**全部复用上游 studio 现成接口，零新路由、零 index.js 改动**

（任务书条件分支『若没有现成接口→设计 index.js 只读路由』**不触发**：取证找到完整一族四个现成端点，且安全面完备。）

### 2.1 GET `/studio/api/materials`（列表，index.js:5294 路由→:3575-3616 处理器）

```http
GET /studio/api/materials?session=<节点会话号>&view=used&scope=branch|self|project&offset=0&limit=60&query=<搜索>&kind=<类型>
→ 200 { ok:true, session, view, scope, path:'', shared:false, warnings:[…],
       items:[<§1.2 数据项>], total:N, offset, limit, more:true|false }
```

- `session` 锚定：`项目文件夹(want)`（index.js:4558-4573）接 **dsh 会话号**（按 sessions 名单 cwd 定位项目）**或绝对项目路径**（isAbsolute 直查 信息.db）；scope=self/branch 时 `产物范围`（产物.js:226-245）按 `chosen` 走父链匹配——**self/branch 必须传节点会话号，project 传谁都行**。viewer 侧统一传节点会话号。
- 汇集与缓存：按会话引用条数做签名缓存 5s（index.js:3604-3612 材料缓存 ≤24 键）——同参数连打不重扫。
- 错误语义：非项目/读失败 200+{ok:false,message}（B3/B4 同构先判 data.ok）；`没有会话的节点`场景 viewer 侧前置过滤（见 §3.3）。
- **材料/产物在项目里的位置**（取证答案）：素材上架目录 `素材/`、临时材料 `.blueprint-tmp/`、网页记录 `.blueprint-evidence/`（client.js folders() 硬编码），`used` 视图条目来自**会话事件引用汇集**（写过的/读过的/交付的/用户给的，产物.js 续产物引用:41-126），路径均为项目内相对路径，`安全产物文件`（产物.js:248-253）realpath 验边界（**符号链接不能把项目外的文件送进预览；.git 不给预览**）。

### 2.2 GET `/studio/api/material-preview`（预览，index.js:5295→:3532-3541）

```http
GET /studio/api/material-preview?session=<会话>&path=<项目内相对路径>
→ 200 image/png（图片缩略，Content-Type image/png + body）
→ 200 application/json { ok:true, type:'document', …摘要字段 }（文档类预览信息）
→ 404 {ok:false,message:'预览不可用'}
```

上游画廊对图片优先走 `studio/preview` http 地址（带 `?w=640` 宽参与缩略缓存）；**我们的 iframe 是 dsh-app://app 源、无 blueprintDesktop 桥、无独立 http 端口可推**（§1.4-2 实证），故 v1 统一走本端点：图片→fetch blob→`URL.createObjectURL`→img（与上游 contentPreview 非图片分支同一技法，client.js:blob 段）；文档→JSON 摘要文本填卡。`/studio/api/*` 前缀经 DSH 转发已被本插件五个模块验证可达（platform/rpc/node-information/历史 同族）。

### 2.3 POST `/studio/api/artifact-open` 与 `artifact-reveal`（index.js:5290/:5291→:4698-4715）

```http
POST /studio/api/artifact-open   { "session": "<会话>", "path": "<项目内相对路径>" }
POST /studio/api/artifact-reveal { "session": "<会话>", "path": "<项目内相对路径>" }
→ 200 { ok:true, revealed:bool } | 404 {ok:false,message} | 403 {ok:false,message:'只允许本机 Blueprint 页面打开文件'}
```

- 打开=系统默认应用、定位=资源管理器/Finder 选中（dsh 原生命令，产物.js:282 原生打开）。
- **门禁 `允许打开`**（产物.js:266-278）：先问 dsh 连接服务 `connection.requestRejection`——**dsh 桌面版转发会删 Origin 换登录 cookie，桌面版点击放行**（:264 注释原话；与 validateConnectionRequest 同机制，审计 D1:129 已证我们的转发请求过同款门）→ 我们的 POST 与官方桌面页同一待遇。
- 路径安全：`落到('项目',session,path)` 项目内解析 + `安全产物文件` realpath 边界（同 §2.1）——**无需我们在 index.js 加任何防护，上游已闭环**。

## 3. 前端模块设计：`assets/viewer-files.js`（window.BpvFiles）

### 3.1 模块契约（Wave1 同款）

```js
(function () {
  'use strict';
  if (window.BpvFiles) return; /* 幂等：重复加载只认第一份 */
  // 顶层单 try/catch；window/document 缺失静默退出（照 viewer-ops2/viewer-questionnaire 纪律）
  // window.BpvFiles = { 版本, open, close } —— 最小公共面
})();
```

依赖：`window.BpvHost`（getTree 取节点清单/会话、status 状态栏；viewer.html:1716 已备）；**bpv-frame 事件**（v33 派发，viewer.html:620）仅用于刷新触发（§3.5）；**自有 fetch** 四端点（§2，绝对路径+same-origin，先 HTTP 层再 data.ok）；样式自注入 `.bpv-f-*`（既有 --at-*/--dsw-alias-* 令牌带回退）。挂载点 viewer.html:104 defer 标签 v34 已备（本模块未合并时 404 静默）。**零 viewer.html/index.js/client.js 改动**（§3.6 为可选 P2 接线点，不在 v1）。

### 3.2 入口与布局

- **入口 = 画布左下角常驻小 pill「文件廊」**（`position:fixed; left:14px; bottom:14px; z-index:90`，`.bpv-f-entry`，图标 🗂+文字，title『查看节点产出与拿给人看的材料』）。左下角选位：右下角已被 Q 问卷角标（bpv-q-badge right:14 bottom:14）占用，两模块互不相让、零坐标耦合；常驻（画廊是可浏览功能不是事件驱动，与 Q 的零足迹角标语义不同——常驻小入口是诚实形态）。
- **画廊 = dialog 模态卡**（`bpv-dialog`+`bpv-card` 既有词汇，宽 `min(880px, calc(100vw - 32px))`，高 `min(72vh, 720px)`）：头部（标题『文件廊』+ 节点锚定下拉 + 范围下拉 + 关闭）→ 工具条（搜索框 + 类型下拉 + 刷新钮 + 状态行）→ **16:9 卡片网格**（`.bpv-f-grid`：`grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr)); gap:12px`，可滚动）→ 底部分页（上一页/下一页 + `{from}–{to} / {total}`）。
- 卡片（`.bpv-f-card`）：**预览区 `.bpv-f-preview { aspect-ratio:16/9 }`**（语义照抄上游 .artifact-tile-preview；图片=懒加载 img，文档=摘要文本，不可用=浅字说明）+ footer（`title` 一行省略 + 悬停全信息 [标题/路径/最后修改/大小/描述] + 钮组【打开】【定位】）。

### 3.3 节点锚定与范围

- 节点下拉：`BpvHost.getTree().nodes` 过滤 `!n.灰 && !n.队员 && n.会话 && (n.类型==='普通'||n.类型==='专家')`（外部节点记的是线程号、dsh 不认，index.js 接口按会话定位——诚实过滤；显示 `N1 名字（状态）`）；无候选 → 状态行『还没有开过会话的节点——先启动一个节点』，工具条禁用。
- 默认锚点：`window.BpvNav?.state?.()?.session` 命中候选则预选（与 nav 模块的当前会话联动）；否则第一个候选。
- 范围下拉：self/branch/project（默认 branch=上游默认），切节点/切范围 → 重读 offset=0。

### 3.4 预览懒加载（纪律例外声明）

卡片预览用 **IntersectionObserver 懒加载**（上游同款技法，client.js `previews.observe`）：观察网格内 `.bpv-f-preview` 元素，进入视口才 fetch `material-preview`（AbortController 随重画 abort；blob URL 登记在册，dialog 关闭/重画时 `URL.revokeObjectURL` 全数释放）。**纪律声明**：Wave1 的『零定时器/零 EventSource/零 MutationObserver』继续恪守；IntersectionObserver 为纯视口观察原语（无定时器/无连接/无 DOM 变动订阅），资源恒有界（单 observer、close 即 disconnect），此例外**写进本设计供审查门裁决**——若被打回则降级为『仅对首页前 12 张卡立即加载预览、其余占位』（无 observer 方案，观感降级不砍功能）。

### 3.5 刷新策略（与上游轮询的诚实偏离）

- 上游 3/5 秒定时轮询（§1.1）与零定时器纪律冲突 → **v1 = 事件驱动 + 手动**：dialog 开着时收到 `bpv-frame` 的 `blueprint.busy:false`（轮次结束=可能出了新产物）或 `blueprint.tree` 帧且当前页 offset=0 → 静默重读一次（revision 计数器防过期响应，上游同款）；手动『刷新』钮随时可用。
- 声明：这是实现层对上游时序的偏离（触发面=事件+手动 vs 定时轮询），功能语义一致、可观测（状态行总在），符合项目原则『时序实现可偏离但须可复现可观测』；若审查要求对齐轮询再议。

### 3.6 P2 留档：dsh 停靠栏打开的最小接线点（v1 不做）

若后续要『在 dsh 右侧停靠栏打开文档』（上游 document 类的 `开文件` 路径）：`dsh-resource://file/session/<编段(会话)>/<编段(路径)>` 地址从 iframe 发 `window.parent.postMessage({source:'blueprint-view', type:'open-resource', address}, location.origin)`，client.js 在既有 open-session 监听旁加一个分支 `ctx.sidebarRight.openResource(address)`（≈5 行，与 v23 open-session 同模式同守卫）——**这是唯一的共享改动点，留 P2 由队长批**。

## 4. 搜索/筛选/分页 v1 范围（全部服务端参数，逐字段=§2.1 契约）

- **搜索**：输入框 + Enter 提交（`query` 参数；不做输入防抖——防抖要定时器，Enter 触发零定时器且语义明确）；清空 Enter=回全部。
- **类型筛选**：下拉 8 类+所有类型（`kind` 参数，选项与上游 kinds() 同表：图片/视频/音频/文档 / 源码/网页/PDF/演示/办公文件/本地试玩/其他文件——v1 视图收窄后实际会命中的主要是 image/document/web/pdf/file）。
- **分页**：`limit=60` 固定（上游同值），`offset` 翻页（上一页/下一页，`more` 与 `total` 双保险）；换搜索/类型/节点/范围 → 回第一页。
- 收窄不做：assets 目录面包屑浏览、live 外部实时页、`seq/callId` 定位某一步的产物、按 nodeName 二次过滤（客户端可后补）。

## 5. 验收判据（预注册冻结）与盲验姿势

**判据（跑前冻结，跑后不得改口径；不符数据如实记 findings）**：

| # | 判据 | PASS 线 |
|---|---|---|
| F1 | 零污染入口 | 左下角 pill 常驻且点击开 dialog；未点开时除入口外 DOM 无 .bpv-f-* 元素 |
| F2 | 列表端到端 | 对一个跑过并写过文件的节点开画廊 → 状态行 `{from}–{to} / {total}` → Network 见 GET materials（参数 session/view=used/scope/offset/limit 逐字段）→ 200 ok 卡片渲染 |
| F3 | 16:9 卡 | 每张卡预览区 aspect-ratio 16:9（矩形测量或 CSS 断言）；title/悬停全信息在 |
| F4 | 图片预览 | 有图片产物的卡：material-preview GET → blob → img 出图（img naturalWidth>0） |
| F5 | 打开 | 点『打开』→ POST artifact-open {session,path} 载荷逐字段 → 200 ok → 系统应用打开（人工确认）/失败时 message 原文落状态栏 |
| F6 | 定位 | 点『定位』→ POST artifact-reveal → 200 → 资源管理器选中该文件 |
| F7 | 搜索/筛选/分页 | 搜索词 Enter → query 参数带上且 total 变化；类型下拉 → kind 参数；>60 项时下一页 offset=60 |
| F8 | 事件刷新 | dialog 开着、跑一轮新产物（对节点说让它写文件）→ busy:false/tree 帧后卡片静默更新（无定时器，Network 只见事件后那一次 materials） |

**盲验姿势（UIA 文档树 + Network）**：

1. 备产：对节点说『在工作目录写一张 test.png 图片文件』→ 轮次结束（文件廊数据=会话引用汇集，见 §2.1——**必须真跑一轮才有产物**）。
2. UIA：左下角『文件廊』pill 可 Invoke；dialog 内节点/范围下拉、搜索框（Edit）、类型下拉、刷新/上一页/下一页/打开/定位 全可 Invoke；卡片文本含文件名。
3. Network 断言：materials GET 参数逐字段（session=节点会话号、view=used、scope、offset、limit=60）；material-preview / artifact-open 载荷逐字段（§2.2/§2.3）。
4. 反例探针：无会话节点项目（F2 前置过滤文案）；project 外会话；非项目路径 404 文案原文落状态栏。

## 6. 落地清单

| 项 | 内容 |
|---|---|
| 新文件 | `assets/viewer-files.js`（唯一交付物；挂载点/BpvHost/bpv-frame v34 全备） |
| 不改 | viewer.html / index.js / client.js / 现有模块（§3.6 接线点为 P2 预留，v1 不动） |
| 自验 | node --check；vm 冒烟（materials 参数/分页状态机/事件刷新/懒加载占位/打开载荷/error 分支）；UIA 盲验按 §5（归验证轮） |
| P2 留档 | assets 目录浏览；live 外部实时页；停靠栏打开（§3.6 接线点）；「引用」进对话；音视频页内播；seq/callId 步进定位 |

## 7. 设计边界声明

- 本设计取证为**纯源码对照**（files 包三文件逐行 + studio index.js/产物.js/材料.js 四处 + layout README），未发任何请求；M2 现场未污染。
- 两处**实现时定案点**已显显式标注：① IntersectionObserver 纪律例外（§3.4，含无 observer 降级预案）；② 刷新策略偏离上游轮询（§3.5）。判据 F1-F8 预注册冻结。
- 上游 client.js 为编译产物（生成.mjs 缝合），行号引用以编译产物内嵌段为准（materials.js/artifacts.js 原件在 GitHub 上游仓库 viewer/ 目录，未装在本机，不作为行号锚点）。
