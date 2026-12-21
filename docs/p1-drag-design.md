# P1·G 拖节点（挪节点）设计 —— docs/p1-drag-design.md（t26，2026-12-21 writer-c）

- 依据：docs/blueprint-parity-modules.md §Wave1-G（p1/drag · assets/viewer-drag.js，复用 studio 挪节点）、docs/blueprint-feature-parity.md §二:35（拖节点 ✗ → 本模块补）。
- 上游参照（本机编译产物，行号=当前安装版）：@wbohui123/blueprint-canvas/拖节点.js（790 行）、canvas/client.js、blueprint-studio/src/平台入口.js、blueprint-defaults/src/内核/节点.js、内核/图纸拖放.js。
- 我们的家底（master 408f247 = v33）：viewer.html 挂载点:106 已留 viewer-drag.js（defer，404 静默）；window.BpvHost（:1716-1717 getTree/getProject/平台操作/loadTree/status）；排布=排台树（:482-489）；pan/缩放（:644-702）。**零共享文件改动，纯新增 assets/viewer-drag.js。**

## ① 上游拖节点.js 行为取证

### 1.1 拖动起点（stage pointerdown，拖节点.js:684-710）

- 左键才拖（:686 e.button !== 0）；已在拖/可拖() 为 false 不接。
- **排除表**（:686）：起点落在 button / a / input / textarea / select / details / form 内不接（砖上启停/删除/换类型等钮不受影响）；.bpc-tree-handle（整组把手）例外。
- 砖定位：e.target.closest('.nbrick') → id = 砖.dataset.brick（:687-688，与 canvas client.js:1028 砖.dataset.brick = n.node_id 对上）。
- **可拖判据**（:689-690 + :8 能排位 = 节 => !!节 && !节.灰 && !节.队员）：树里有该节点、非灰卡、非队员。灰卡直接不接；**队员可起手势但只弹提示『team 节点无法拖动』（:373/:649），永不真拖**。
- e.preventDefault()（:692，防从正文起手势被当文字选择；Chrome 实测不杀后续 click——上游砖点击照常）。
- 每次手势用独立 AbortController 挂 window 级 pointermove / pointerup / pointercancel / blur（capture，:699-703）+ **Escape 取消**（:704-709）。

### 1.2 阈值、捕获、点击抑制（与点击/pan 的边界）

- **3px 起拖阈值**（:644 Math.hypot(...) < 3 则 return；:585 松手时同样 ≥3 才算拖过）：没过阈值=普通点击，砖上 band 的 select/开对话照常。
- 过阈值后 stage.setPointerCapture(pid)（:648，注释：画布可能因节点状态更新重建卡片，捕获挂常驻 stage）。
- **点击抑制**（:674-682）：真拖过后记 抑制点击=pid，下一次 stage click（capture）满足 e.detail===0 或 pointerId 匹配 就 preventDefault+stopPropagation——**防松手点落在带上误开对话**；再下一次真实 pointerdown 清标志。
- 平移相机在拖节点期间冻结（upstream 可拖 门 + pan 与拖不并发；我们见 §3）。

### 1.3 落点判定（命中接入 拖节点.js:126-165）

- 光标→图纸坐标：(clientX - stageRect.left) / 缩放()（:298-301）。
- **只以光标命中原始卡片边缘**（:98 注释；:99-104 落点边们）：right/bottom=『后』侧、left/top=『前』侧；命中带宽 边内=20px（卡内侧，上限 min(20, 长/4)）到 边外=26px（卡外侧）；最近边胜出，等距优先后侧（:141-150）。
- 卡内（在树框内 :137）取最上面的卡；狭缝走 母组间隙 最近边（:107-124：并排两卡之间的缝只认『后一张卡的前边』一个落点）。
- 边→意图（:167-172 竖向落点）：top=上游、bottom=下游、left=并排前、right=并排后；再经 计算图纸拖放（图纸拖放.js:56-79）解读：**下游={上一层:目标号}（接到它后面=当它的孩子）**；上游/并排=插在前面/并行接入/同层换序；空白落点=拆成独立摆放。
- **落点是否算数**：计划.拖放验证.之前===之后 或目标不能排位（灰/队员）→ 回原位不提交（:159-163）；拖动释放计划（:236-244）要求预览方案与松手方案同边同卡、位置差 ≤8px、动作 JSON 相同——防预览漂移误提交。

### 1.4 松手提交（保存，拖节点.js:582-627）

- 提交链：放下(e, true)（:582-597）→ 提交拖动（:599-612：无落点/无位移→收手回位）→ 保存（:614-627：**调宿主注入的 挪(编号, 落, 展开) 回调**，4s 超时回位，错误弹提示）。
- canvas 宿主侧 挪 的真身（canvas client.js:7670-7680）：**带 关系落点 → POST {动作:图纸拖放, 编号, 关系落点, 根位置们, 拖放验证}**；纯位移 → {动作:摆放独立节点, …}。**这是全量富协议——本设计不用**。
- **我们要的窄口**：{动作:挪节点, 编号, 上一层, 序?}（任务书口径），服务端全家桶已在：
  - 平台入口.js:810-838 case 挪节点：上一层Of（:361-362：null/未写/空串都=根）→ 内核 挪节点(库, 号, {上一层, 序: 要.序 ?? null, …}) → 回 {挪了: true|false}。队员号被 :639 路由到 队员动作。
  - 内核 节点.js:569-606：**『接到 上一层 后面（null 是成根），排那一层第 序 个（从 0 起；不写排最后）；后面的节点跟着走；不能挪到它自己或它后面的节点后面；同层同位回 false』**。序 clamp 到 [0, 层长]（:580）；隐藏节点报『不在图上，挪不了』（:575）；环校验 验无环（:578）。
  - 客户端预检同款（canvas client.js:4807-4837：不能挪到它自己后面、序 clamp、同位 {挪了:false}）。

### 1.5 上游还有、我们不搬的（Wave 2，如实清单）

并行母组（加入母组 图纸拖放.js:101-120）/ 插在前面（变并行或当母 :127-150）/ 根旁自由摆位 / 独立摆放坐标+旧版坐标兜底（拖节点.js:13-35）/ 整组把手+方向键微移（:303-331/:712-728）/ 拖动中分支整体跟移+让位预排（虚座位 :175-233）/ 树框/障碍碰撞（:384-399）/ 挂起队列与回读对账（:561-580/:730-765）。feature-parity:36 的『拖放落点/分组/独立摆放/卡片偏移』本来就该另立项。
## ② 我们的实现：assets/viewer-drag.js（window.BpvDrag v1）

### 2.1 定位与边界

- 纯新增页内模块（defer 挂载点已在 viewer.html:106；defer 晚于内联主脚本 → BpvHost / #stage 均已就绪）。幂等：window.BpvDrag 已存在即 return。
- **三意图模型（对齐任务书）**，全部走 BpvHost.平台操作({动作:挪节点, 编号, 上一层, 序?})（viewer.html:1023-1034 自动带 项目/同源鉴权，失败 message 原文带回）：
  1. **拖到卡上 → 挪到它后面**（当它的孩子，序缺省排最后）：{上一层: 目标号}。
  2. **同排两卡之间 → 排先后**：{上一层: 该层母号(根层=null), 序: 视觉下一张在(该层去掉源)序列里的下标}。
  3. **拖到空白（根排带）→ 成根**：{上一层: null}（序缺省=排最后；根排水平投影带内按指针前方的根数给 序——左于首根=0、两根之间=右根下标、右于末根=缺省排尾）。
- 意图优先级：**卡内 > 同层间隙 > 空白**；三者都没命中（比如停在自家分支上）→ 回原位不提交。

### 2.2 监听与手势状态机

- 监听挂 **#stage（bubble）** 的 pointerdown（stage 是静态元素，mirror 只往里放砖，监听一次常驻；模块零重建成本）。
- 起拖判据（照抄上游 §1.1）：e.button===0；e.target.closest('.nbrick[data-brick]') 命中且不在 button/a/input/textarea/select/details/form 内；查 BpvHost.getTree() 该 node_id 节点存在且 !n.灰 && !n.队员。
- 命中即 e.stopPropagation()（**pan 的 viewport 监听在冒泡上层，收不到此事件 → 拖砖期间相机冻结**，见 §3）+ e.preventDefault()（防文字选择；Chrome 不杀 click）。
- 手势期监听：window 级 pointermove / pointerup / pointercancel / blur + keydown Escape，全部走一次性 AbortController（用完即还，零常驻）。
- **3px 阈值**（upstream :644 同值）：未过阈值松手 → 什么都不做（band click 自然触发 select/开对话）；过阈值 → stage.setPointerCapture(pid)，进入拖动态。
- Escape / pointercancel / blur → 取消：清视觉、回位、无 POST。

### 2.3 坐标与落点判定（DOM rect，全屏空间）

- **落点判定不做缩放换算**：砖 rect 用 getBoundingClientRect()（含 cam 变换），与指针 clientX/Y 同一空间直接比。
- 缩放只在**跟手位移**用：z = stageRect.width / stage.offsetWidth（stage 只被 applyCam 的 translate+scale 变换，viewer.html:645；无变换时=1）；砖跟手 translate3d((dx)/z, (dy)/z, 0)（砖在 stage 内，stage-space 位移被 z 缩放，除回去即 1:1 跟手）。每次 pointermove 重读 stageRect（一次 getBoundingClientRect，开销可忽略，天然兼容拖动中滚轮变焦）。
- 候选砖：stage.querySelectorAll('.nbrick[data-brick]') → 映射到树节点（**排除**：源自己、源的后代（沿 String(n.上一层) 向下走，防服务端『不能挪到它自己或它后面的节点后面』白跑）、n.灰 或 n.队员、无树节点的孤儿 DOM；.ngbrick 镜像天然不在选择器内）。
- **卡内**：指针在某候选砖 rect 内（含 8px 松弛）→ 意图 1。
- **同层间隙**：按树算层（上一层 === 母号；**根层 = n.上一层 == null**——台树.js:25 串 = v => v == null || v === '' ? null : String(v)；非根层 = String 编号）；层内按 序 排序，取相邻对（**跳过任一侧是源的间隙**、**跳过两侧同 并行母组 的组内缝**）；对齐轴自适应：两 rect 在 X 上重叠、Y 上分离 → 竖向邻接（子层常规）；Y 重叠 X 分离 → 横向邻接（根排）；指针落在两 rect 之间的缝带（重叠轴投影内）→ 意图 2，序=后一张在(层-源)序列的下标。
- **空白成根**：与所有候选砖（及全部砖）距离 > 24px 且不在任何缝带 → 意图 3；若源已是根且算出的 序 与现状等价 → 直接 status『位置没变』不发 POST（同位预检，对齐内核 :583 return false 语义）。

### 2.4 视觉反馈（agent-teams 令牌，无定时器）

- 源砖：.bpv-drag-lift（cursor:grabbing；box-shadow 用 var(--at-shadow-card)；z-index 提升；translate3d 跟手）。仅源砖位移——**分支跟移/让位重排不搬**（§1.5），松手后靠 loadTree 全量重排落位。
- 目标卡：.bpv-drag-target（outline 1.5px var(--dsw-alias-state-business-primary, #4c6ef5) + 轻外晕，同 .sel 词汇）。
- 间隙指示：.bpv-drag-gap 一条 3px accent 渐变条（var(--at-accent-grad)），按两 rect 缝带中点定位（stage-space：(clientX - stageRect.left)/z），宽度=重叠轴投影。
- 反馈随 pointermove 更新（rAF 节流，同上游 :656 requestAnimationFrame 手法）；松手/取消全清（transform 还原、元素 remove）。**零 setInterval / 零 MutationObserver / 零 EventSource**。

### 2.5 松手提交 + 建后即读 + 自证回读

1. 预检：意图算出后先本地判『同位』（上一层 与 序 都等于现状 → status『位置没变』收手）。
2. busy 防抖：BpvDrag 内部 busy[编号]=true（挂起期间该节点新手势忽略；不同节点可并发——服务端 事务 各自原子）。
3. status(正在挪 编号…, running) → await BpvHost.平台操作({动作:挪节点, 编号, 上一层, 序})：
   - ok:false → status(果.message, error)（服务端原文：『不能挪到它自己或它后面的节点后面』『图纸结构已变化，请重试』等），视觉回位，busy 解除。
   - ok:true 且 value.挪了 === false → status(位置没变：编号, warn)，回位。
   - ok:true 且 挪了 → await BpvHost.loadTree(BpvHost.getProject())（建后即读，t2 惯例；SSE/5s 轮询 B8 兜底），然后**自证回读**：BpvHost.getTree() 里该节点 String(n.上一层 ?? '') 是否 === 提交的上一层（根=null）→
     - 对上 → status(已挪：编号 接到 上一层或根排 后面（树已确认）, success)；
     - 没对上 → status(挪了但树没对上（编号 上一层=实际值），以树为准, warn)（SSE 异步竞态的诚实口径，树本身是唯一真值）。
     - loadTree 失败 → 保留其错误文案（不动）。renderTree 收尾的 重打高亮（viewer.html:528/:1436）自动重打当前会话高亮，模块无需额外接。
4. 全程记录 lastDrop = { 从, 到上一层, 序, ok, 挪了, message, at } → window.BpvDrag.lastDrop() 供验证（§4）。

### 2.6 模块接口面（给 t29 写手的实现清单）

window.BpvDrag = { version: 1, lastDrop(), enabled(布尔，默认 true，false 时 stage 监听直接 return) }；内部函数建议：命中落点(指针, 树)（§2.3 三意图）、层序表(树, 母号)、后代集(树, 号)、跟手/收手/清反馈（§2.4）、提交(意图)（§2.5）。预计 260-320 行（含注释与内联样式注入）。**不改 viewer.html / index.js / client.js**；样式经模块自注入 style 元素（id=bpv-drag-style，挂 head 一次，沿用 BpvOps2 的做法）。

## ③ 与现有 pan / 选中 / 点击 / 输入的冲突处理

| 冲突面 | 处理 | 依据 |
|---|---|---|
| pan（viewport pointerdown，viewer.html:691-702） | 起点在可拖砖上：stage 层 stopPropagation → viewport 监听收不到 → **相机冻结**；起点在空白/灰卡/队员/控件：不拦，pan 照旧 | 事件冒泡序：band→nbrick→stage→bpc→viewport，stage 先于 viewport |
| band 点击→选中/开对话（canvas client.js:1194 click） | <3px 阈值不动 click（正常选中）；真拖过 → **点击抑制**一次（stage capture click，pointerId 匹配则吞掉），下一次 pointerdown 复位 | upstream :643-646/:674-682 同款 |
| 砖上按钮（启停/删除/换类型/版本/标记/接到节点） | 排除表 closest 命中 button/a/input/textarea/select/details/form 不起拖 | upstream :686 |
| 对话框（加节点/对节点说/版本/收件箱/ops2 浮层） | modal dialog 覆盖层吃掉 pointerdown，stage 收不到；再防御：手势期 document.querySelector(dialog[open]) 存在即取消 | 零成本兜底 |
| IME/键盘 | Escape=取消拖动（upstream :704-709）；IME 与拖动无交集（无输入框参与） | — |
| 滚轮缩放拖动中变焦 | 每次 move 重读 stageRect/z（§2.3），跟手与落点判定自动适配 | applyCam :645 |
| SSE 重渲染打掉手势 | 手势起时记树签名（JSON.stringify）；move 中发现 BpvHost.getTree() 签名变了 → 取消拖动 + status『图纸结构已变化，请重试』（upstream :667-672 起图有效 同款） | 树重建砖是既定行为 |
## ④ 验收判据（预注册冻结）与盲验姿势

### 4.1 机械验证（executor，不依赖 UI）

| # | 判据 | 通道 |
|---|---|---|
| M1 | node --check assets/viewer-drag.js exit 0 | node |
| M2 | 契约对照：POST 体恰为 {项目(自动), 动作:挪节点, 编号, 上一层, 序?}，无其他字段；上一层取值域=树内编号字符串或 null；序=整数或缺省 | 对照本表 + 源码走查 |
| M3 | 资源纪律：全文件无 setInterval/常驻 setTimeout、无 EventSource、无新增 fetch（唯一网络出口=BpvHost.平台操作）；手势监听 AbortController 用完即还 | grep + 走查 |
| M4 | 幂等加载：二次执行不重复挂监听 | vm 双载冒烟 |

### 4.2 实机判据（UIA 盲验；状态栏 pill 是主观测面——t12 已证 UIA 可读 #status 文本）

| # | 动作 | 通过判据（全部预注册） |
|---|---|---|
| R1 | 把 N1 砖中心拖到 N0 砖中心 | 状态栏出现『正在挪 N1…』→『已挪：N1 接到 N0 后面（树已确认）』；随后全幅截图差分：N1 砖位移到 N0 下方（t12 像素差分法） |
| R2 | 拖 N1 到 N2 与 N3 之间的缝（同层） | 『已挪：N1 接到 母号 后面第 序 个（树已确认）』；差分见 N1 插入 |
| R3 | 拖 N1 到空白远处 | 『已挪：N1 接到 根排 后面（树已确认）』 |
| R4 | 拖灰卡（方案节点） | 无 POST（状态无『正在挪』）、砖不动 |
| R5 | 按下 N1 砖后移动 <3px 松手 | 仍触发选中（band select 语义不回归；与 v33 行为一致） |
| R6 | 真拖后松手点落在带上 | **不**开对话（点击抑制；窗口标题不变） |
| R7 | 拖动中按 Escape | 回位、无『正在挪』、无 POST |
| R8 | 拖 N0 到自己后代上 | 落点不算（回位）或服务端原文错误入状态栏；无崩溃 |

### 4.3 盲验姿势（无鼠标）与如实边界

- **拖拽本体**：cua.drag(from, to)（窗口坐标）。坐标来源阶梯（按可用性取第一个）：
  1. UIA 可达性树若暴露元素 BoundingRectangle（验证时实测）→ 取砖元素矩形中心；
  2. t12 的 .NET CopyFromScreen 像素采样延伸：亮卡分割（画布纸面 R255 亮矩形 vs 深底）求砖中心——t12 已证该通道可定位砖区（『N0 砖区差分』）；
  3. 两者皆不可行 → **如实标注『实机拖拽盲验受阻』**，转人工操作卡：『拖 N1 到 N0 上→看状态栏与树』（判据 R1-R8 文本不变，只是执行者换人）。
- **结果观测**：①状态栏 pill 文本（UIA 树读，t12 通道）；②全幅像素差分（t12 方法）；③window.BpvDrag.lastDrop()（控制台口——UIA 够不着，只作人工/DevTools 复核，不进盲验判据）。
- **风险预注**：cua.drag 走窗口消息注入，若 Chromium 不合成 pointer 事件（拖不动），同按阶梯 3 降级并如实记录——**不因通道受阻改判据**。
- 通道纪律沿用 t12：禁用会话树 ExpandCollapse.Expand（crash 2/2 触发器）；验证后现场还原（主视图/主题/对话框）。

## ⑤ 接线与合并面

- 零共享文件改动（挂载点 / BpvHost / SSE 派发 v33 已备）。本模块 diff=单文件 assets/viewer-drag.js。
- 合并次序任意（与 p1/questionnaire、p1/plan-review 文件不相交）；部署=拷贝该文件进 local-plugins/assets（index.js v23 静态路由已伺服 .js）。
- 依赖顺序：t29（写）按本文实现 → 审（reviewer）→ 验（executor 按 §4，产出 docs/p1-drag-verify.md）。
