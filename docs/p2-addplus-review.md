# P2·J 加号体系 code review（p2-addplus-review）

- 日期：2026-12-21；审查人：reviewer（t46）；对象：p2/addplus 分支 diff（9861c28..c325f73：仅新增 assets/viewer-addplus.js 290 行 + docs/p2-addplus-design.md）
- 审查方式：**纯静态只读**——模块 290 行逐行 + 设计档逐项对照 + 上游加号链（canvas:7781-7852/:6706-6716、平台入口:279-288/:1121-1133、目录.js executor 键逐项）+ 资源 grep 实证 + node --check 独立复跑

## 0. 结论

**verdict：PASS —— 可合并。**位置换算/缩放、pan/拖节点/选中冲突、点击不误触、资源、textContent、架构红线全部通过（一处常量 innerHTML 偏差与一处 pagehide 收场缺失，均低级不阻塞）。

## 1. 架构与所有权——通过

- 分支 diff 仅 A viewer-addplus.js + A 设计档——**零共享文件改动**（主路设计：顶栏按钮代开+DOM 补值）；挂载点 viewer.html:109（v34 既有，404 静默）。✓
- DOM 锚点核验（viewer v34 实测存在）：#addnode（:302）/click 监听（:992，**同步建表单**——btn.click() 后立即可查 #node-box 成立）/#node-parent（:923）/#node-type（:893）。✓
- 备选接线 BpvHost.加节点表单（:173-175）在则优先、不在不依赖——设计 §⑥ 双路兑现。✓

## 2. 位置换算/缩放——通过

| 入口 | 公式 | 判定 |
|---|---|---|
| 卡下加号 | left=el.offsetLeft+el.offsetWidth/2-9、top=el.offsetTop+el.offsetHeight+6（:114-115）——**=上游 canvas:7840-7841 竖排逐项**；stage-local offset+absolute stage 子元素→缩放/平移构造性跟随 | ✓ |
| 根排加号 | max右+12、根行垂直居中-9（:129-137）——自设计（设计 §2.3 明示）；同坐标系 | ✓ |
| 空图大加号 | #viewport 层 CSS 居中（:59 left/top 50%+translate）——**不受 stage 变换影响**（viewport 无 transform）＝空图无平移语义正确 | ✓ |
| 表单贴位 | 钳位 [10,vw-330]/[41,vh-520]（:191-201）——轻量自设计（设计 §2.7 如实非投影式） | ✓ |

- 候选滤 灰/队员/待删（:52 能挂加号）=上游 :6709/:7852 同款闸；灰卡加号归方案审核模块域（v1 不做，设计明示）。✓

## 3. 与 pan/拖节点/选中冲突、点击不误触——通过

| 面 | 处理 | 判定 |
|---|---|---|
| pan | 三类加号钮 pointerdown stopPropagation（:100/:244/:260）——pan 的 viewport 监听收不到（上游 :7786 同款） | ✓ |
| 拖节点模块 | 加号=button 元素——拖模块排除表 closest(button/…) 天然不起手势 | ✓ |
| 选中/band | 卡下加号挂 stage 层（非砖子元素）位于砖底+6px 外、click stopPropagation 不冒砖带；卡钮随树重建与砖对账（:117-119 撤不 eligible 的） | ✓ |
| 空图大加号 | 挂 #viewport（空图无砖无 pan 需求）；显隐=项目在+树在+0 节点三条件（:141-144）——无项目/读失败不出现 | ✓ |
| 表单幂等 | 主路 btn.click() 对已开表单只聚焦（viewer 幂等），模块随后补 #node-parent 重定向（:181-185）——设计 §③ 兑现 | ✓ |

## 4. 外置类型 v1——通过（关键映射逐项核）

- GET /studio/api/platform?项目&加节点=1（:212-213，模块唯一新增网络，同源+no-store）→ value.外部们（就绪清单，平台入口:279-288 实证形状 {键:executor, 名字}）。
- **executor→类型映射逐项比对 目录.js:4-25**：codex→codex、**claude_code→claude-code**（两键不同形正确）、antigravity、pi、kimi-code、minimax-code、grok——7/7 全对、未知键跳过不猜（:224）。✓
- 提交走表单自有 go()（类型原样 POST）→服务端就绪闸兜底（平台入口:1121-1133 原文错误进状态栏）——未就绪=下拉无该项（非哑按钮）。✓
- 表单中途被关/换新守卫（:220 box 身份比对再补）。✓

## 5. 资源纪律与 DOM 安全——通过（两处低级偏差）

- **零定时器/零连接**：grep 实证 setInterval/setTimeout/EventSource 零命中（唯一命中=头注释）；fetch 恰 1 处（补外置）=设计声明的唯一新增网络。✓
- **观察器恰 1 个**（#stage childList+subtree+attributes[style,class]，:154-166）+ bpv-frame 兜底（:274）；**自激抑制逻辑核对**：全自家批次跳过（:158-162）——同步自身写钮 style/title 属性=自家被滤；新钮 appendChild 目标=stage（非自家）触发一次再同步→第二遍无 append→收敛（有界）。空钮在 #viewport（非观察范围）其 display 切换不触发。✓
- node --check 独立复跑 exit 0。✓

## 6. findings（低级 ×2，不阻塞）

| # | 级别 | 位置 | 现状 | 评估/建议 |
|---|---|---|---|---|
| J-L1 | 低 | :257 | 空钮用 `空钮.innerHTML = 常量标记`（i+span 静态串）——**无插值无 XSS 风险**，但偏离模块自述与团队纪律的『全 textContent』口径 | 改 createElement 两子元素两行；纪律一致性，非安全问题 |
| J-L2 | 低 | 全模块 | **无 pagehide 收场**——观察器不 disconnect、钮不摘（Wave1/2 模块 planreview/inbox 均有 pagehide disconnect+收场，B5 纪律一致缺失）；量级：1 observer+若干按钮引用，iframe 卸载随文档整体回收，实际泄漏有界 | 补 pagehide once：disconnect+摘三类钮（照 planreview :489-502 三行） |

另两处观察（不列 findings）：补外置每次开表单各 GET 一次（设计口径『恰一次』=每次开一次，无缓存——接受）；贴位魔法数 330/520 与表单实际宽高未联动（观感级）。

## 7. 审查边界声明

- 纯静态审查：逐行走查+映射逐项+grep+node --check；writer 自报 vm 冒烟 M1-M4/T1-T9 未复跑（以读码替代，含其自报修复的观察器触发条件反向 bug——本轮读码确认现逻辑正确）；实机 R1-R7+UIA 盲验留验证轮。
- 设计对照：p2-addplus-design.md §2-§⑥ 逐项核，实现全项兑现；Wave3 留档（外部模型/就绪灯/模板行/悬停三加号/面板投影）与设计一致未混入。