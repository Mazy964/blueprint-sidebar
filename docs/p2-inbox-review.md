# P2·I 收件箱原位 code review（p2-inbox-review）

- 日期：2026-12-21；审查人：reviewer（t45）；对象：p2/inbox 分支 diff（9861c28..9bcc8b6：仅新增 assets/viewer-inbox.js 274 行 + docs/p2-inbox-design.md）
- 审查方式：**纯静态只读**——模块 274 行逐行 + 设计档逐项对照 + 上游收件坞链（canvas:4972-4999/:7827-7830/:6806-6811）+ 资源/DOM 安全 grep 实证 + node --check 独立复跑

## 0. 结论

**verdict：PASS —— 可合并。**契约（设计档/上游几何与分组）、锚点定位与缩放、点击导航（不破坏现有）、资源纪律、DOM 安全、架构红线全部通过；findings 低级 ×1（不阻塞）。

## 1. 架构与所有权——通过

| 项 | 证据 | 判定 |
|---|---|---|
| 分支改动面 | `git diff --name-status`：仅 A assets/viewer-inbox.js + A docs/p2-inbox-design.md——**零共享文件改动** | ✓ |
| 挂载点 | viewer.html:108 defer 静默 404（v34 P2 四挂载点之一）；挂载点/伺服/BpvHost 全 v34 既有 | ✓ |
| 架构红线 | 不碰 viewer.html/index.js/client.js/现有模块；只往 #stage append 自有 .bpv-inbox-dock（拆坞/pagehide 收） | ✓ |

## 2. 锚点与缩放换算——通过

- **坐标系正确**：坞 absolute 挂 #stage，定位用锚卡 offsetLeft/offsetTop/offsetWidth（stage-local 未变换坐标，与砖同空间）——**缩放/平移由构造保证跟随**（#stage transform 作用于全体子元素，与 planreview 审核条同款构造，设计 I6 兑现）。✓
- **几何=上游 canvas:7827-7830 逐项**：left=卡.offsetLeft-8-卡.offsetWidth（挂卡左留 8px 缝）、top=卡.offsetTop+卡.offsetHeight（卡底）、width=卡.offsetWidth；CSS transform:translateY(-100%) 底对齐卡底向上长（上游 .bpc-inbox-dock 同款）。✓
- **锚卡选择**：`.nbrick[data-brick=<总管.编号>]`（CSS.escape 优先+手工兜底转义，:36-44）——真节点 node_id===编号（canvas:1731/:1734）；总管=树.总管（新名册:523-524 后台最上面一排第一个）。✓
- **空态三不画**（设计 §4）：空件/无总管/锚卡未渲染 → 拆坞零足迹（:89-91），下一触发再试。✓

## 3. 内容契约（上游分组/表头）——通过

| 项 | 上游 | 模块 | 判定 |
|---|---|---|---|
| 分组 | canvas:4972-4988：按节点聚合、类===答→待回答否则待确认、先等在上 | :51-76 逐语义平移（v1 只收 收件们——方案们行归 P1 方案审核模块，设计明示） | ✓ |
| 表头 | canvas:4994-4999：等你 N 件+两类计数+data-level | :106-132（data-level=有答→回答否则确认） | ✓ |
| 行结构 | mark+编号+名字+箭头 | :134-154（title 补 号+名+等） | ✓ |
| 点击 | canvas:6806-6811 收件开节点→选节点 | :168-200 复刻 viewer 选节点 v26（见 §4） | ✓ |

- 颜色令牌：--st-ask-/--st-wait-/--surface/--ink 系（canvas.css .bpc 作用域内可解析）全带回退（:238-259）——坞在 .bpc 作用域内（#viewport>.bpc>#stage）✓。

## 4. 点击导航（不破坏现有）——通过

- **复刻 viewer 选节点 v26 全序**（viewer.html:1403-1435 同构）：点击时取最新 getTree（不缓存旧树）→ 灰卡防御跳过 → 外部节点 warn 不导航 → 无会话先 POST {动作:开对话,编号}（失败 message 原文 error）→ postMessage {source:blueprint-view,type:open-session,session}（**同源 client.js v23 既有链**，与 viewer 主体完全同协议不另起炉灶）→ 开过即读 loadTree → success 文案。✓
- **不破坏既有交互**：①行=button 元素——拖节点模块的排除表（closest button/a/…）天然不拦，拖拽不会从行上起手；②箱上 pointerdown/keydown stopPropagation（:111-112）——pan 的 viewport 监听收不到（事件冒泡序：箱→stage→bpc→viewport），方案审核条同款；③与 viewer 自有 选节点 不冲突（模块只对**坞行**接线，砖上 band 点击仍走 viewer 原生链）。✓
- 双击安全（推演）：服务端 开对话 对已有会话幂等（启停.js:74 直接回节.会话）+ client.js v24 同会话 800ms 防重入窗——两层兜底，无需模块内 busy。

## 5. 资源纪律与 DOM 安全——通过

- **零危险 API**：grep 实证 setInterval/setTimeout/EventSource/innerHTML/fetch 全零命中（唯二=头注释）；写动作走 BpvHost.平台操作（自动带项目）。✓
- **观察者有界**：MutationObserver ×1（#stage childList+subtree+attributes[style,class]，**忽略 stage 自身属性=平移缩放噪声**，:212-225）+ bpv-frame 监听 ×1 + pagehide once（disconnect+拆坞，:227-230）。✓
- **触发三路+去抖**：bpv-frame（rAF，帧先派发后渲染推迟到砖就位）+ observer（覆盖 loadTree 无 SSE 帧路径）+ 初始重画；内容+锚位签名去重（:92-93）防帧风暴 DOM 抖动。✓
- **DOM 安全**：全 createElement+textContent（行/表头/号/名/箭），零 innerHTML；选择器转义（:36-40）。✓
- **幂等**：window.BpvInbox 已存在即 return（:19）；BpvHost 缺哪块走哪块兜底（平台操作 缺→回 ok:false 提示，:183-184）。✓
- node --check 独立复跑 exit 0。✓

## 6. findings（低级 ×1，不阻塞）

| # | 级别 | 位置 | 现状 | 评估/建议 |
|---|---|---|---|---|
| I-L1 | 低 | 签名 :92 | 签 = [件们, 管.编号, 卡.offsetLeft, 卡.offsetTop, 卡.offsetWidth]——**不含 卡.offsetHeight**：锚卡高度变化（如 缩略 二行使卡变高）而 件们/编号/左上宽不变时，签相同→不重画→坞 top 停在旧卡底，视觉脱开 ≤一行高 | 锚卡高度变化通常伴随 childList 触发（内容重排）但签门拦截了重定位；改法一行：签里加 卡.offsetHeight。影响纯观感，下一次 内容/位置 变化自愈 |

另两处观察（不列 findings）：表头『 · 』分隔为文本节点（vm 已覆盖）；进度条类增强（每件时戳/内容预览）v1 无——上游行也只有 号+名，同口径。

## 7. 审查边界声明

- 纯静态审查：逐行走查+语义比对+grep+node --check；writer 自报 vm 冒烟 18/18 未复跑（以读码替代）；运行时 I1-I7 盲验（现场 Q1→N4、Q2→N1 两件）留验证轮。
- 设计对照：p2-inbox-design.md §2-§6 逐项核，实现全项兑现；v1 收窄（只收 收件们、方案行归 P1）与设计一致。