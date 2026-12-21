# P2·I 收件箱原位设计（viewer-inbox.js）

- 模块：I 收件箱原位（待你收件挂在总管卡左侧、向上长、点行进对话）
- 分支/worktree：p2/inbox · Blueprint-Sidebar-p2-inbox（基线 master 9861c28=v34）
- 设计人：reviewer-ds；日期：2026-12-21
- 上游：node_modules/@wbohui123/blueprint-canvas/client.js（收件箱组件/收件坞/收件分组）；树字段 新名册.js。行号均为本机编译产物。

## 0. 结论一页

收件数据树里本来就有（收件们/总管，v30 已确认透传到 BpvHost.getTree()）。缺的是原位坞：上游把收件箱画成 #stage 里的 .bpc-inbox-dock（portal 进去，跟平移缩放），锚点=后台 树.总管 卡（最上面一排第一个节点）。我们照做：新增 assets/viewer-inbox.js，用 BpvHost.getTree() 读 收件们+总管，在 #stage 里按总管卡砖 .nbrick[data-brick=<总管.编号>] 的 offsetLeft/offsetTop/offsetWidth/offsetHeight 定位一个绝对定位的坞（top=卡底 + transform:translateY(-100%) 向上长、left=卡左-8-宽 挂左侧），表头「等你 N 件」+待回答/待确认两类计数，每节点一行，点行复刻 viewer 的 选节点（开对话→postMessage open-session）。纯新增文件，不改 viewer.html/index.js；空件不画。

## 1. 上游 收件箱 取证（canvas client.js）

### 1.1 挂哪 / 怎么算高（收件坞）
- 锚点 = 树.总管（后台「最上面一排第一个节点」，新名册:523-524 总管Of；canvas:1705/1728 注释「收件箱归最上面一排第一个节点」）。
- 坞元素 .bpc-inbox-dock 是 stage :scope 子元素（canvas:7824/7826 append 进 stage，跟图纸平移缩放）。
- 定位（canvas:7827-7830）：宽 = 原.宽(node)（总管卡宽）；left = (前加?.x ?? p.x) - 8 - 宽（卡左侧，留 8px 缝）；top = p.y + 原.高(node)（卡底）；width = 宽（和卡一样宽）。
- 向上长（CSS 内联）：.bpc .bpc-stage>.bpc-inbox-dock{position:absolute;z-index:5;transform:translateY(-100%)}——坞 top=卡底，再上移自身高，底边与卡底对齐、件多了往上长；排布不给它留地方（放侧面，不影响节点图结构）。
- 不画的条件（canvas:7831）：p && node && 传送门 不成立（无总管卡/无位置）→ 坞.remove()。即图上没有节点不显示、一件都没有也不画（canvas:8194 注释）。
- 收件箱本体经 React 传送门 portal 进坞（canvas:8195）——我们无 React，直接把收件箱 DOM 造进自己建的坞里。

### 1.2 表头 / 颜色
- 组件 收件箱（canvas:4994-4999）：section.bpc-inbox[data-level=回答|确认]；表头 b.bpc-inbox-head 写「等你 N 件」，右侧 span 分两类：待回答（橙，--st-ask-*）/待确认（浅黄，--st-wait-*）。
- data-level = 有「答」类 → 回答（橙），否则 确认（浅黄）（canvas:4997）；CSS .bpc-inbox-head 用 --st-ask-ink，[data-level=确认] 用 --st-wait-ink。

### 1.3 行内容
- 分组 收件分组(tree)（canvas:4972-4988）：把 树.收件们（{号,节点,类,内容,时间}）与 树.方案们 合并，按「节点」聚成一行（一个节点多件也一行，号们 记录件号）；行 {节点, 谁, 号, 名, 等(回答|确认), 号们, 方案?}。
- 行 DOM（canvas:5000-5003）：button.bpc-inbox-pick[data-wait=回答|确认] 内含 i.bpc-inbox-mark（小方块，颜色按 等）、code（编号）、b（名字）、span（箭头 →）。另有 button.bpc-inbox-dismiss（关闭提醒，v1 不做）。
- 等 的判定：件.类 === 答 → 回答，否则（定/看）→ 确认（canvas:4976/4985）。

### 1.4 点击进对话
- 收件开节点(编号)（canvas:6806-6811）：找节点 → 选节点(node.会话 || 节点: + node.node_id) + locateStatus([node_id]) 挪镜头。
- 即：有会话直接用会话号；无会话走开对话。镜头定位 v1 可不做（可选增强）。

## 2. 树字段实况（我们这边）

- 新名册.js:141：收件们 = 待你的(库).map(件=>({号,节点,类,内容,时间}))；类 ∈ {答,定,看}（答=等你回答；定/看=待确认）。
- 新名册.js:142-143：总管 = 管 ? {编号,会话,状态} : null（无节点/无根 → null）。
- 台树（client.js:1805 return {...tree,...}）展开保留 收件们/总管 → BpvHost.getTree() 里都在（v30 复审已核）。
- 实测现场：测试项目 信息.db 有 Q1→N4、Q2→N1 两件待你收件（可直接盲验）。

## 3. 我们的实现（assets/viewer-inbox.js）

### 3.1 文件与接口
- 新文件 assets/viewer-inbox.js（IIFE，window.BpvInbox），defer 挂载点 viewer.html:108 已预留（404 静默）。
- 依赖：window.BpvHost = { getTree, getProject, 平台操作, loadTree, status }（viewer.html:1720）；帧入口 window.addEventListener(bpv-frame, …)。

### 3.2 锚点与定位
- 读 var tree = BpvHost.getTree(); var 管 = tree && tree.总管; var 件们 = (tree && tree.收件们) || [];
- 空件不画：if (!件们.length || !管) return 不画坞。
- 锚点砖：#stage .nbrick[data-brick=<管.编号>]（总管卡 node_id=其编号）。取 offsetLeft/offsetTop/offsetWidth/offsetHeight（offsetParent=#stage，未变换坐标，与砖同坐标系）。
- 坞：<div class="bpv-inbox-dock"> append 进 #stage，style.left = 卡.offsetLeft - 8 - 卡.offsetWidth、style.top = 卡.offsetTop + 卡.offsetHeight、style.width = 卡.offsetWidth、CSS position:absolute;z-index:5;transform:translateY(-100%)（照上游，底对齐卡底、向上长）。
- 找不到锚点砖（总管卡未渲染/树刚切换）→ 不画（下一帧再试）。

### 3.3 表头 / 行 / 点击
- 表头：section.bpv-inbox 内 header 写「等你 N 件」+ 答数 待回答 · 定数 待确认；data-level = 答数>0 ? 回答 : 确认，配色用既有令牌（参考上游 橙/浅黄，带 --at-*/--dsw-alias-* 回退）。
- 分组：按 件.节点 聚合（一节点一行，多件合一）；行 等 = 该节点任一件 类===答 ? 回答 : 确认。
- 行 DOM：button.bpv-inbox-row 内 i.bpv-inbox-mark（小方块，回答=橙/确认=浅黄）、code（编号=节点）、b（名字，从 tree.nodes 按 号 找 名字，找不到给编号）、span（→）。
- 点击进对话（复刻 viewer 选节点 viewer.html:1403-1435，不引共享改动）：
  1. tree.nodes 找 n.号 === 件.节点；灰/外部节点防御性跳过。
  2. 会话 = n.会话；无会话 → BpvHost.平台操作({动作:开对话, 编号:n.号}) 拿 value.会话（失败 message → status error，不导航）。
  3. window.parent.postMessage({source:blueprint-view, type:open-session, session:String(会话)}, location.origin)（同源，client.js 转调 uiWorkspace.openSession）。
  4. 开过对话则 BpvHost.loadTree(项目) 一次（会话即刻进 currentTree，v26 先例）。
- 全部文案 textContent（节点名/内容可含任意文本，禁 innerHTML）。

### 3.4 重渲染触发（用完即还）
- 三路：① 初始——模块加载后等 BpvHost.getTree() 非 null 即首渲染；② bpv-frame（SSE）——viewer.html:620 在 renderTree 之前派发，监听里 requestAnimationFrame/queueMicrotask 推迟到砖就位后取位置；③ 兜底——MutationObserver 观察 #stage（childList+subtree + style 属性）→ 微任务去抖重建，覆盖 5s 轮询与动作后 loadTree 两条不经 SSE 的渲染路径。pagehide disconnect。
- 零新 setInterval/setTimeout/EventSource（MutationObserver+rAF 非定时器/连接）。

## 4. 边界 / 与现有顶栏「收件箱」dialog 的关系

- 空件不画：收件们 空 → 坞不建/移除（零足迹）。
- 总管 null（零节点项目）→ 无锚点 → 不画。
- 过期/别处已处理：收件列表随 blueprint.tree 帧刷新，删除的收件自然消失；无本地缓存竞态。
- 现有顶栏「收件箱」dialog（viewer.html:1669 开收件箱，只读）保留不动（v1 共存，不删不改；原位坞是增强）。
- v1 不做：关闭提醒（dismiss）、镜头定位（locateStatus）、分工方案行（方案审核已由 P1 模块管）、内容预览（只显示节点名，照上游 11-24 用户口径）。

## 5. 验收判据（预注册冻结）+ 盲验姿势

现场已有 Q1→N4、Q2→N1 两件（信息.db 实况），无需造数据。

| # | 判据 | 盲验姿势 |
|---|---|---|
| I1 | 有件时坞出现：挂总管卡左侧、底边与卡底对齐、宽=卡宽 | iframe 文档树 #stage 下 .bpv-inbox-dock 存在；style.left ≈ 卡.offsetLeft-8-卡宽、style.top ≈ 卡底；文本含「等你 2 件」 |
| I2 | 表头两类计数 | 表头含「待回答」与「待确认」各计数；data-level 与类一致（有答→回答橙） |
| I3 | 一节点一行：编号+名字+小方块+箭头 | 文档树行 button 各含 code（N4/N1）、名字、→；小方块色 答=橙/定=浅黄 |
| I4 | 点行进对话 | 点 N4 行 → 状态栏「已请求打开对话 N4」；宿主主视图切到 N4 会话（人工确认） |
| I5 | 空件不画 | 清掉收件（或切空项目）→ .bpv-inbox-dock 消失，页面零足迹 |
| I6 | 跟缩放平移 | 拖动/滚轮缩放画布 → 坞随 #stage 变换同步移动（不脱锚） |
| I7 | 架构红线 | git diff 只多 assets/viewer-inbox.js；无 setInterval/setTimeout/EventSource 新增 |

## 6. 给 writer 的实现要点

1. 照上游 CSS 平移 .bpc-inbox-dock{position:absolute;z-index:5;transform:translateY(-100%)} 为 .bpv-inbox-dock（同语义）。
2. 坞与收件箱 DOM 全 textContent；不 innerHTML。
3. 不引第三方、不跑 pnpm、不碰 viewer.html/index.js；模块缺席（404）静默，BpvHost 不存在整模块 no-op。
4. pagehide disconnect MutationObserver（B5 纪律）。
5. 行点击先取最新 BpvHost.getTree()（不缓存旧 tree），防竞态。
