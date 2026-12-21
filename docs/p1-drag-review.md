# P1·G 拖节点模块 code review（p1-drag-review）

- 日期：2026-12-21；审查人：reviewer（t32）；对象：p1/drag 分支 diff（408f247..c37be4a：仅新增 assets/viewer-drag.js 368 行 + docs/p1-drag-design.md 147 行）
- 审查方式：**纯静态只读**——模块 368 行逐行 + 设计档逐项对照 + 挪节点 契约（平台入口:810-838/内核 节点.js:569-606）+ pan/坐标/落点语义专项推演 + 资源 grep 实证 + node --check 独立复跑

## 0. 结论

**verdict：PASS —— 可合并。**契约、pan 冲突、监听器有界、坐标换算、落点语义、架构红线全部通过；findings 低级 ×3（不阻塞）。

## 1. 挪节点契约对照——通过

| 项 | 契约（平台入口:810-838 + 内核:569-606） | 实现（模块行号） | 判定 |
|---|---|---|---|
| POST 形状 | `{动作:挪节点, 编号, 上一层, 序?}`——序 null/缺省=排尾；上一层 null=成根 | :301-302 序仅非 null 才带；上一层=String(目标id)/母/null | ✓ |
| 上一层 归一 | 平台入口:361-362 null/''→根 | 母Of(:34) 同款归一；提交值恒为 String 或 null | ✓ |
| 序语义 | 排那一层第 序 个（0 起）；clamp [0,层长]；同位回 false | 意图2 序=无源序列中 b 的下标（插到 b 前=缝语义正确）；意图3 根带序=指针前方根数；同位预检(:173-181) 逐条对齐（缺省序=源已是末位才判同位） | ✓ |
| 环/自后代 | 不能挪到它自己或它后面（内核:577） | 后代集(:63-74) 闭包排除卡内落点；同层缝端点经推演**不可能是源后代**（树形：后代 上一层≠同层母） | ✓ |
| 响应分支 | {挪了:true\|false}；ok:false message 原文 | :310-312 三分支全（error 原文/挪了:false=位置没变 warn/成功链） | ✓ |
| 建后即读+自证回读 | —（t2 惯例+设计 §2.5） | :313-327 loadTree→读回 上一层 比对→树已确认 success/没对上以树为准 warn/缺节点 warn/读失败不覆盖 | ✓ |

## 2. pan 冲突处理——通过

- **事件序推演**：砖带→.nbrick→#stage→.bpc→#viewport；模块监听在 #stage（bubble，:351），命中可拖砖即 stopPropagation(:227)——viewport 的 pan 监听（冒泡上层）收不到 → 拖砖期间相机冻结 ✓。
- **不拦面**（pan 照旧）：空白(:223 无 id 直接 return)、灰卡/队员/孤儿 DOM(:225)、砖上控件（排除表 :219 closest button/a/input/textarea/select/details/form——upstream :686 同款）、busy 中(:226 先于 stopPropagation return——POST 在途不误冻相机)、enabled(false)(:217) ✓。
- **手/阈值**：按下即建 手+手势监听（pan 从按下起冻结，与 upstream 拖候选门一致）；<3px 松手=普通点击（:250/:290），band select/开对话照旧（R5 语义）；过阈值 stage.setPointerCapture(:253)——手势期砖重建不丢事件（upstream :648 同款）。
- **点击抑制**(:331-335/:352-353)：真拖后记 pointerId，stage click capture 匹配即吞（防松手点落带上误开对话，upstream :674-682 同款）；下一次 window pointerdown capture 复位 ✓。模块只匹配 pointerId（比 upstream 少 e.detail===0 分支）——键盘合成点击本就不源于拖指针、不该吞，**语义更严非缺陷**。

## 3. 监听器有界（事件泄漏）——通过

| 类别 | 明细 | 判定 |
|---|---|---|
| 常驻（模块生命周期） | stage pointerdown(:351) + window pointerdown capture(:352) + stage click capture(:353)——各 1 个 | ✓ 有界 |
| 手势期（一次性） | window pointermove/up/cancel + blur + keydown(Escape) 全走 AbortController signal(:231-236)；清手(:274-283) abort+releasePointerCapture+cancelAnimationFrame 三清 | ✓ 用完即还 |
| rAF | 帧 节流(:257)，清手 cancel(:280) | ✓ |
| 零危险 API | grep 实证无 setInterval/setTimeout/EventSource/innerHTML/fetch（唯一命中=头注释）；唯一网络出口=BpvHost.平台操作 | ✓ |

取消路径全覆盖：Escape(:239-244)/pointercancel/blur(:234-235)/按键丢失 buttons&1(:248)/树签名变化(:265)/砖被拆 isConnected(:262)/对话框防御(:263)/enabled(false)(:361)——每路都经 清手 三清。

## 4. 坐标换算（cam.z）——通过

- **z = stageRect.width / stage.offsetWidth**(:88-94)：stage 只被 applyCam 的 translate+scale 变换——rect.width=offsetWidth×z，除回即 z；不读 cam 变量、天然兼容拖中滚轮变焦（每帧重读）✓。
- **落点判定全屏空间**（getBoundingClientRect+clientX/Y 同空间直比，设计 §2.3『不做缩放换算』兑现）✓。
- **跟手**：砖 translate3d(dx/z, dy/z)(:268)——砖在 stage 内、stage-local 位移经 z 缩放上屏，除回 1:1 跟手 ✓。
- **缝条**：屏幕带→stage-local (−stageRect.left)/z(:201-212)，条挂 #stage 同坐标系 ✓。

## 5. 落点判定正确性（上一层/序 语义）——通过

| 意图 | 上一层 | 序 | 语义核验 |
|---|---|---|---|
| 1 卡内（8px 松弛） | String(目标 node_id)=编号（真节点两者相等） | null=排尾 | 排除 灰/队员/自己/后代闭环/孤儿 DOM ✓ |
| 2 同层缝（轴自适应 :104-115） | 母（根层=null——层们首项 null :54） | 无源序列中后一张下标=插到它前=缝语义 | 相邻对跳过任一侧是源(:141)；并行组内缝跳过(:142，Wave 2 如实)；端点不可能是源后代（树形推演）✓ |
| 3 空白（>24px） | null | 根带内=指针前方根数（带外=null 排尾） | 近砖<24px 回原位（含灰/队员砖 :152-155）✓ |

- 意图优先级 卡内>缝>空白（代码顺序即优先级）✓；三皆不中→回原位不提交(:292) ✓。
- **同位预检**(:173-181) 与内核 :583 同位 return false 语义对齐（含 序==0 的 falsy 处理正确：== null 判定）。

## 6. 架构红线——通过

- 分支 diff 仅新增模块+设计档两文件（`git diff --name-status` 实证）；**零共享文件改动**（挂载点 viewer.html:106/BpvHost:1716 均为 v33 既有）。
- 不碰 MirrorRender 砖 DOM 结构（只加 class/transform 反馈，松手/取消全清 :184-189）；拖中 SSE 树签名守卫(:265)+砖 isConnected 守卫(:262)。
- 样式自注入（id=bpv-drag-style 单实例 :337-345），令牌+回退。幂等加载(:15)。BpvHost 缺席守卫(:218/:29)。
- node --check 独立复跑 exit 0。

## 7. findings（低级 ×3，不阻塞）

| # | 级别 | 位置 | 现状 | 评估 |
|---|---|---|---|---|
| L1 | 低 | 放下(:291) | 松手点用**手势起时的树快照**现算落点；树签名守卫只在 更新拖动（rAF 帧）里查——最后一帧之后、pointerup 之前的改树窗口不被守卫覆盖 | 服务端真值兜底：同位→挪了:false（位置没变 warn）；序 clamp；环校验；自证回读报实际树——提交到旧意图也**以树为准**诚实呈现。可选加固：放下时再核一次签名 |
| L2 | 低 | 命中落点(:128-133) | 两砖 8px 松弛带重叠时取 DOM 顺序首个命中而非最近砖 | 边角观感；可选按中心距离取最近 |
| L3 | 低 | 命中落点(:117-170) | 每帧 O(砖数+层×邻接对) 全量扫（rAF 节流） | 典型侧栏规模无感；大图可后置空间索引 |

## 8. 审查边界声明

- 纯静态审查：逐行走查+语义推演+grep+node --check；writer 自报 vm 冒烟 T1-T15/M1-M4 未复跑（以读码替代）；实机 R1-R8 判据留部署后按设计 §4.2 盲验（UIA 矩形→像素差分→人工卡三阶梯）。
- 设计对照：p1-drag-design.md §2.1-§2.6/§③ 逐项核，实现全项兑现；Wave 2 不搬清单（并行母组/插在前面/独立摆放/整组把手/分支跟移）如实未混入 v1。
- 队员拖动提示：设计 §1.1 描述 upstream 有『team 节点无法拖动』toast——我们 §2.2 的判据是直接不接（pan 可用），模块按 §2.2 实现（提示缺失非偏离：§1.1 是上游描述非我方规格）。