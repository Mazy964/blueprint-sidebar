# P2·J 加号体系设计 —— docs/p2-addplus-design.md（t38，2026-12-21 writer-c）

- 依据：docs/blueprint-parity-modules-w2.md §J（p2/addplus · assets/viewer-addplus.js，平台读 加节点选项 若需要）、docs/blueprint-feature-parity.md §二:37（加号体系 ◐：**缺** 加号本体、外置类型、外部Agent就绪灯、模板）。
- 上游参照（本机编译产物，行号=当前安装版）：canvas/README.md「加号」节、canvas/加节点.js（800 行）、canvas/client.js、blueprint-studio/src/平台入口.js。
- 我们的家底（master 9861c28=v34）：挂载点已备 viewer.html:109（defer，404 静默）；BpvHost（:1720-1721 getTree/getProject/平台操作/loadTree/status）+ bpv-frame（:620）；顶栏「加节点」表单 showNodeBox（:816-991，六参 prefill：名字/关键信息/上一层/模型/类型/大师）。**主路零共享文件改动。**

## ① 上游加号体系取证

### 1.1 加号本体（canvas client.js + README:13）

- **空图大加号**：`.bpc-empty-action.bpc-empty-add`（client.js:5359，React button，aria-expanded/aria-label，onClick 开面板）——空图（首页）中央。
- **卡旁加号（悬停出现）**：README:13「鼠标悬停在任一可编辑节点上时显示三个＋：横排左/下/右＝新建母节点/并行/子节点，竖排对应上/右/下」。实现=render 期 DOM 重建（client.js:7781-7801）：`button.bpc-add.bpc-before-add|.bpc-sib-add|.bpc-card-add`，`dataset.key/nearNode/node/side`，**位置来自排台树 果.前加号们/组加号们**（layout 算好 {节点,x,y}），**卡下加号**现算（:7840-7853）：竖排 `x=p.x+宽/2-9, y=p.y+高+6`（p=果.pos，横排换轴）；**队员/待删 节点不放卡下加号**（:7852 `node.队员 || node.待删 != null → continue`；灰卡有（『往方案里接一个在它后面』→ 开方案加））。加号是 **stage 子元素**（随图纸平移缩放）；`pointerdown stopPropagation`（:7786，防起 pan）；`click stopPropagation` 后 `点击(id)`。
- **注**：任务书写的 `.bpc-root-add` 在当前上游版本**不存在**（已演化为：悬停三加号 + 工具栏「新建独立 Agent」`.bpc-independent-add` + 主页/空图大加号）——如实修正口径，我们的『根排加号』按下文 §2.4 自设计。

### 1.2 点开 → 面板（加节点.js）

- 入口 API `开加号(id, {同层|独立})`（client.js:6706-6716）：算 `母`（同层=上一张的母；否则自己）、`锚`（子加锚 `.bpc-card-add[data-node=id]` / 层加锚 / `.bpc-empty-add > span` / 独立锚），`set加在({图纸键, 上一层: 母?.node_id ?? null, 名字: 母?.名字, 上一层类型, 同层, 独立, 次, 锚})`——**灰卡点加号转 开方案加（往方案里接）**（:6710），队员/待删直接 return（:6709）。空图锚=`.bpc-empty-add>span`，上一层=null。
- 面板 `加节点面板`（加节点.js:357-368）：`目标` null=关；草稿按 `[项目路径,上一层,锚]` 记忆；`选项们()`=**GET platform?加节点=1 → {外部们, dsh, 大师们, 模板们, 下一个编号, 导入会话}**（加节点.js:354；服务端 平台入口.js:279-288）；`提交(要)` 发加节点回编号。
- 面板形态（README:13 + 加节点.js:397-437）：左三格 **通用/专家/外置**（11-24 用户裁定；类型选项们 :23-29——外置项=目录里就绪的：`外部Agent们.filter(外部可选)`；`落在哪张` :39 普通→run、外置→它的类型）；右区随类型：专家→大师（星标/系统自带在前）、外置→就绪灯/模型/思考、再 名字/关键信息；模板行只在开母节点（上一层空）时多出。**POST `{动作:'加节点', 上一层, 类型, 名字, 描述, 关键信息, 大师?}`，外部两种多带 `外部模型{model,effort}`**（README:13；建好不开工）。
- **面板位置**（client.js:6985-7045 摆面板）：以加号锚 getBoundingClientRect 为定点做**投影缩放**（面板屏幕像素、图内容投影到目标比例；「从加号延伸、不随图纸缩放，约 760×560，放不下挪镜头/让位」README:13）——完整版很重（虚卡试排/接点投影），我们 v1 不搬（见 §2.6）。

### 1.3 服务端契约（平台入口.js，全部已核）

- **GET `/studio/api/platform?项目&加节点=1`**（:1084；无项目版 :1041）：`加节点选项(根, await 外部状态(根))` → `{ 外部们:[{键:executor, 名字}], dsh, 大师们:[{名,一句,技能们,岗位页,Agent,模型,外部模型们,系统,仓库}], 模板们, 下一个编号, 导入会话:true }`（:288）。**外部们=开关开且就绪的外部 agent**（:278 `外部可选=状态.开关[key]===true && 状态.就绪[key]===true`；:280 映射 `{键: 项.executor, 名字: 项.名}`——**键是 executor**（codex/claude_code/antigravity/pi/kimi-code/minimax-code/grok），**不是 POST 的 类型**（codex/claude-code/…，见 外部agent/目录.js Agent目录：claudeCode 的 executor='claude_code' 而类型='claude-code'）。
- **POST `加节点`**（:733-760）：`{动作, 类型(普通/专家/外置类型), 名字≤60, 描述≤600(缺省=关键信息第一行), 关键信息≤20000, 大师, 上一层, 插在前面?, 并行目标?, 继承上下文?, 独立?, 外部模型{model,effort}?, 模型{provider,model,reasoningEffort}?}` → `{编号}`（外置时 外部模型 存进节点外部栏 :735/:746；dsh 模型仅非外置生效 :748；关键信息写节点文件+记原话 :749-753）。
- **外置就绪闸**（:1121-1133）：新建/换 Agent/改类型 到外置类型 → `外部状态(根,{立即:true})` 复查，未开或未就绪 → **400 `{名} 尚未启用或未就绪，请到 Agent 选择检查`**（message 原文可落状态栏）。
## ② 我们的实现：assets/viewer-addplus.js（window.BpvAdd v1）

### 2.1 总形态与复用决策

- 纯新增页内模块（挂载点 viewer.html:109 defer；晚于内联主脚本 → BpvHost/DOM 就绪）。幂等：window.BpvAdd 已存在即 return。
- **三入口 → 同一个既有加节点表单（复用 v34 showNodeBox，不另造面板）**：
  - **主路（零共享改动）＝按钮代开 + DOM 预填**：模块 `document.getElementById('addnode').click()`（走 viewer 自有 handler：项目守卫/表单构建/异步模型与大师目录全复用）→ showNodeBox 同步建好 `#node-box` → 模块补 `#node-parent` 值（卡下加号=该砖 node_id；根排/空图=根层''）→ 聚焦 `#node-name`。表单已开着时 showNodeBox 只聚焦（:817-818）——模块随后照样补 `#node-parent`（把开着的表单重定向到新母，行为合理）。
  - **备选（一行共享接线，交队长定夺）**：viewer.html BpvHost 对象里加 `加节点表单: showNodeBox,`（:1720-1721 处一行）——模块直调 `BpvHost.加节点表单(null,null,母号)` 传六参 prefill，比 DOM 补值干净；**主路不依赖它**（BpvHost.加节点表单 存在则优先用，否则走按钮代开）。
- 入口语义（对齐上游 :6706-6716 母规则）：**卡下加号=在该节点后面接一个**（上一层=该节点）；**根排加号=新开一个根**（上一层=null）；**空图大加号=第一个节点**（上一层=null）。灰卡不放加号（v1：往方案里接=方案审核模块的域）；队员/待删不放（上游 :6709/:7852 同款）。

### 2.2 空图大加号（viewport 层，不随缩放）

- 元素：`button#bpv-empty-add`（aria-label『加第一个节点』）挂 **#viewport**（不是 stage——空图无内容可缩放；上游空图加号同样在首页层）。样式：居中圆钮（约 64px，＋ + 一行『加第一个节点』），agent-teams 令牌（--at-accent-grad 底 / --at-surface-strong、--at-shadow-card、focus 环）。
- 显隐条件：`BpvHost.getProject() && 树 && 树.nodes.length === 0`（树= BpvHost.getTree()）。**不在无项目/读失败态出现**（那是 #empty 文案与 p2/home 的域）。挂 pointerdown stopPropagation（防 pan，上游 :7786 同款）+ click 开表单。

### 2.3 卡下加号（stage 层，随图纸平移缩放）

- 元素：`button.bpv-card-add[data-node]`（aria-label『在 {名} 后面接一个节点』）挂 **#stage**，与上游同为 stage 子元素（缩放平移自动跟随）。**位置照上游公式（:7840-7841 竖排）用 DOM offset 现算**：`left = 砖.offsetLeft + 砖.offsetWidth/2 - 9；top = 砖.offsetTop + 砖.offsetHeight + 6`（砖=stage 直接子元素，offsetParent=stage，即 stage 空间；18px 方钮）。尺寸 18×18、＋ 字形、--at-accent-soft 底+--at-accent-border 边、hover 加深。
- 候选砖：`stage.querySelectorAll('.nbrick[data-brick]')` 映射树节点，滤掉 `n.灰 || n.队员 || n.待删 != null`（v1 口径，§2.1）。**.ngbrick 镜像天然不在选择器内**。
- 每钮：`pointerdown stopPropagation`（防 pan）+ `click`（stopPropagation → 开表单（主路/备选）→ 补 `#node-parent` → 聚焦名字）。

### 2.4 根排加号（stage 层，根排行尾）

- 元素：单个 `button#bpv-root-add`（aria-label『在根排新开一个节点』）挂 #stage。**位置**：根=树里 上一层==null 且 !灰 且有砖的节点；`left = max(根砖.right)+12；top = (min 根 top + max 根 bottom)/2 - 9`（根排行垂直居中）。≥1 根才出现。
- 语义=新开根（上一层=''），不是上游的悬停三加号/前加号（母/并行/插前——需要 排台树 果.前加号们 与悬停体系，v1 不搬，见 §2.6）。点开 → 表单补 `#node-parent=''`。

### 2.5 同步机制（加号跟树走）

- **MutationObserver**（唯一新增常驻资源，如实披露）：`observe(#stage, {childList:true, subtree:true, attributes:true, attributeFilter:['style','class']})`——mirror 渲染（砖增删/挪位 style.left/top/类变化/innerHTML 重建）都会触发；回调微任务合并（一次变更批一次同步），**自激抑制**（忽略 target 为本模块加号钮的 mutation）。同步=全量对齐：卡下加号逐砖定位（§2.3 公式）、根加号重算（§2.4）、空图大加号显隐（§2.2 条件）。
- **bpv-frame 兜底**：每帧后同样排一次同步（SSE 树帧→renderTree 链；observer 覆盖不到的树数据变化（如 nodes 数组换但砖没动）由它兜）。
- 资源纪律：无 setInterval/常驻 setTimeout/EventSource/新增 fetch——**新增网络仅 每次模块开表单时一次 GET ?加节点=1（读外置就绪表，§④）**，与表单自有的模型/大师目录读并存（各一次，有界）。observer 页面生命周期常驻（与 viewer.html 自有的两个 observer 同级）。双载幂等（监听/observer 数不变）。

### 2.6 不搬清单（如实，Wave 3）

悬停三加号（前加=母/组加=并行，需 果.前加号们/组加号们 与悬停体系）；右键菜单共用面板；面板『从加号延伸』的投影定位/挪镜头让位（v1 表单位置不动或仅贴加号钳位，见 §2.7）；模板行（GET 的 模板们 已可得，UI 不做）；外部就绪三盏灯/检测/去登录（外置只列就绪项）；外部模型 {model,effort} 下拉（v1 不发该字段→节点跟项目默认）；导入会话/新建对话分支；草稿记忆。

### 2.7 v1 面板定位（轻量）

- 主路开表单后，模块把 `#node-box`（position:absolute 挂 body）**贴到加号旁**：`left = clamp(加号屏幕 rect.right+8, 10, 视口宽-330)；top = clamp(加号 rect.top-8, 41, 视口高-520)`（不完美贴边、不挪镜头，够用即止；空图大加号→默认位 top:41/left:10 不动）。备选接线路上由 showNodeBox 原定位承担（v1 接受左上）。**如实标注：非上游投影式延伸。**

## ③ 冲突面（与既有交互）

| 冲突面 | 处理 | 依据 |
|---|---|---|
| pan（viewport pointerdown） | 加号钮 pointerdown stopPropagation——按加号不启 pan；空白照旧 | 上游 :7786 同款 |
| 拖节点模块（viewer-drag.js） | 加号是 button→其排除表 `closest('button,…')` 命中，不起拖 | G 模块 §③ 排除表 |
| band 点击/选中 | 加号 click stopPropagation，不冒到砖带；钮本体不在 .nbrick 内（stage 直接子元素） | — |
| 表单重开 | showNodeBox 幂等（已开只聚焦）——模块随后补 #node-parent 重定向 | viewer.html:817-818 |
| IME/Esc | 表单自身的 IME 守卫/Esc 复用（模块不碰表单键盘逻辑） | viewer.html:981-990 |
| 重渲染 | observer 同步（§2.5）；砖拆了加号随之撤（同步时对账 brick 在不在） | — |
## ④ 外置类型 v1 可行性（结论：可行，最小入口）

**服务端面全通（取证见 §1.3）**：GET ?加节点=1 的 `外部们` 就是『已就绪外置清单』（{键:executor, 名字}）；POST 加节点 收 `类型: 外置类型`（服务端就绪闸兜底，未就绪回原文错误）。→ v1 不需要任何后端改动。

- **executor→类型 映射表**（模块内硬编码，源自 外部agent/目录.js Agent目录——稳定编译产物）：`{codex:'codex', claude_code:'claude-code', antigravity:'antigravity', pi:'pi', 'kimi-code':'kimi-code', 'minimax-code':'minimax-code', grok:'grok'}`（注意 claudeCode 两键不同形）。未知键跳过（如实，不猜）。
- **入口**：模块每次开表单（加号路径）时 `await BpvHost.平台读({加节点:'1'})`（viewer.html:1036-1045 同名函数语义；若 BpvHost 未暴露平台读则用 fetch——**唯一例外**：BpvHost 无平台读口时模块自带一次同源 GET /studio/api/platform?项目&加节点=1，credentials same-origin，no-store——资源披露计入 §2.5）→ 外部们 非空 → 给 `#node-type` select 追加 option（value=类型，label='外置·'+名字）。
- **提交面**：表单自有 go() 读 类型sel.value 原样 POST（类型=codex 等）——服务端外置链路（:735/:746 外部模型缺省、:1124-1132 就绪闸）全兼容；专家守卫 `类型==='专家'` 不误伤外置；大师 select 在外置时被既有 change 监听禁用（viewer.html:904）。
- **就绪态诚实口径**：外部们 只含当前已就绪项——环境没开/没就绪时下拉**没有**外置选项（不是按钮哑了）；POST 瞬间掉就绪 → 服务端原文进状态栏 error pill。**外部模型 {model,effort}、就绪灯/检测、模板 行 UI 不做（Wave 3，§2.6）**。

## ⑤ 验收判据（预注册冻结）与盲验姿势

### 5.1 机械验证（executor，不依赖 UI）

| # | 判据 | 通道 |
|---|---|---|
| M1 | node --check assets/viewer-addplus.js exit 0 | node |
| M2 | 契约：模块不直接 POST 加节点（写路径完全复用 viewer 表单 go()/addNode）；新增网络仅 GET ?加节点=1（开表单时一次）；无 setInterval/常驻 setTimeout/EventSource；MutationObserver 恰 1 个且自激抑制 | 源码走查+grep |
| M3 | 幂等：双载后 stage pointerdown/observer/bpv-frame 监听计数不变 | vm 双载冒烟 |
| M4 | 位置公式单测（vm mock 砖 offset）：卡下加号=砖底中-9/+6；根加号=max右+12 垂直居中；空图显隐条件 | vm 冒烟 |

### 5.2 实机判据（UIA；加号钮是 UIA 树 Button（aria-label），表单 select 可 Value pattern 读）

| # | 动作 | 通过判据 |
|---|---|---|
| R1 | 空项目（无节点）选中 | 视野中央出现大加号（UIA Button『加第一个节点』）；invoke → #node-box 出现且 #node-parent=根层 |
| R2 | 有树项目，invoke N1 卡下加号 | N1 砖下方出现加号（Button『在 N1 … 后面接一个节点』）；invoke → 表单 上一层=N1（select 值）；填名提交 → 状态栏『已加节点：…（接在 N1 后面）』+ 下一帧 N1 下多一块砖 |
| R3 | 根排加号 | 根排尾出现加号；invoke → 上一层=根层 |
| R4 | 按住加号拖 10px | 相机不动（pan 被 stopPropagation；全幅差分只有加号自身） |
| R5 | 外置（环境就绪时） | #node-type 出现『外置·Codex』等项；选择+填名提交 → 树上出现外置类型砖（xtag/类型）+ 状态『已加节点』；环境未就绪 → 无外置项（如实，非哑按钮） |
| R6 | 回归面 | band 点击照旧（选中/开对话）；拖节点模块不受加号干扰（加号非 .nbrick）；既有顶栏按钮直开表单行为不变（无外置项——v1 诚实边界） |
| R7 | 树变化 | 加节点成功后（树帧）新砖下方长出加号；删光节点 → 大加号回来 |

### 5.3 盲验姿势

- UIA 树读按钮 aria-label → invoke 点按；表单 select 值用 Value pattern；结果=状态栏 pill 文本 + 全幅像素差分（加号出现/位置/新砖）——t12 通道沿用；禁用会话树 Expand；现场还原。
- 受阻面如实：R5 依赖现场外部 agent 就绪态（未就绪=判据降级为『无外置项+GET 外部们 空』）；面板投影定位不做（§2.7），验收不据此。

## ⑥ 接线与合并面

- **主路零共享文件改动**：diff=单文件 assets/viewer-addplus.js；挂载点 viewer.html:109（v34 已备）。
- **备选一行接线（可选，队长定夺）**：viewer.html:1720 BpvHost 对象加 `加节点表单: showNodeBox,`——模块优先直调（六参 prefill），否则按钮代开+DOM 补值。若收：合并时属 viewer.html 一行，风险为零（纯暴露）。
- 合并次序任意（与 p2/home、p2/inbox、p2/files 文件不相交）；部署=拷 assets/viewer-addplus.js 进 local-plugins/assets。
- 依赖顺序：写（按 §2 实现）→ 查（review）→ 验（executor 按 §5，产出 docs/p2-addplus-verify.md）。
