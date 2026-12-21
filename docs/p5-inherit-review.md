# P4·P 继承上下文 code review（p5-inherit-review）

- 审查对象：p5/inherit 分支 diff（基线 d5f5947=v36 → HEAD 6326be8，含 t72 设计 + t76 实现）
- 审查人：reviewer-ds3；日期：2026-12-21
- 上游取证源：node_modules/@wbohui123（blueprint-studio/src/平台入口.js、新名册.js、blueprint-host/src/启停.js、blueprint-canvas/台树.js、blueprint-defaults/src/外部agent/目录.js，行号实测）
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t76 实现忠实于 t72 设计：纯新增 assets/viewer-inherit.js（137 行，window.BpvInherit v1）+ viewer.html 两处最小接线
（addNode 第 7 参 继承上下文 → body.继承上下文=true + 读 果.value.继承了 进 status；go() 在 box.remove() 前读 want() 传第 7 参）。
上游继承上下文契约逐条对照真源全部属实；勾选显隐条件、提交体、XSS/无泄漏四项审查轴全过。diff 仅 3 文件（+137/+171/+13−3），
零共享改动越界、挂载行 viewer.html:116 原样。

## 1. 上游契约核验（对照真源，逐条属实）

| 设计断言（§1） | 真源实测 | 结果 |
|---|---|---|
| 要继承 = 插在前面==null && 继承上下文===true && 从(上一层) && !是外部类型(要.类型) | 平台入口.js:740 | 属实 |
| 继承回 {编号, 继承了:!!会话} / 不继承回 {编号} | 平台入口.js:754-759 | 属实 |
| 分不了（从是外部/没开过会话/没跑完一轮/新节点外部）回 null → 继承了:false，节点照建 | 启停.js:18-20 | 属实 |
| 是外部类型 = 类型 => 跑它的(类型) !== 'dsh' | 新名册.js:28 | 属实 |
| 外部类型键（codex/claude-code 等） | 目录.js:4/:6（另 :8/:13/:17/:21/:25 antigravity/pi/kimi-code/minimax-code/grok） | 属实 |
| 台树 类型 归一化：类型们.includes(节.类型) ? 节.类型 : '普通'；类型们=['普通','专家',...外部类型] | 台树.js:15/:49 | 属实 |

结论：设计 t72 上游取证无一处偏差。viewer 新建节点 类型 恒为 普通/专家（#node-box 类型下拉只这两项），
故上游 要继承 的 !是外部类型(要.类型) 在 viewer 语境恒真；本实现只需等价复刻 继承上下文===true && 上一层非空。

## 2. 实现核验

### 2.1 viewer.html 最小接线（diff +13−3，对照设计 §2.2）

1. addNode 增第 7 参 继承上下文（viewer.html:797）—— 与设计接线点 B 一致。
2. body.继承上下文 = true 仅当 继承上下文 && parent（viewer.html:808）—— 等价上游 继承上下文===true && 上一层非空。
3. 继承了 = 继承上下文 ? !!(果.value && 果.value.继承了) : null —— 不继承时字段不存在→null；undefined 防御→未继承，不崩。
4. status 后缀「（继承上下文：已继承|未继承）」仅当 继承上下文 时追加；不勾选无后缀（与 v36 逐字一致，零破坏）。
5. go() 在 box.remove() 之前读 window.BpvInherit.want() 传第 7 参（:988-992）—— 模块缺席/未勾/隐藏→false。

### 2.2 模块 assets/viewer-inherit.js（137 行）

- 幂等（window.BpvInherit 已有即 return）+ BpvHost 缺席 no-op（只查 getTree）。
- MutationObserver(document.body childList) 抓 #node-box 开/关；box 移除→断开引用（当前框/勾/包=null）。
- 注入(box) box 级幂等（已有 #bpv-inherit 即 rebind 返回）；label#bpv-inherit-wrap.bpv-label（input#bpv-inherit checkbox +
  文案 textContent）插到 #node-info 所在 label 之前（「上一层」与「关键信息」之间），失败降级 .bpv-foot 前/append。
- 同步()：显 = pid 非空 && 父找到 && 父.类型∈{普通,专家} && !灰 && !队员 && 待删==null；否则 hidden 并清勾选（fail-closed）。
- 触发：注入时挂 #node-parent change + document click 捕获 queueMicrotask 复算（补 addplus 直改 sel.value 不发 change，
  viewer-addplus.js:183 实测确认直改无 change）。
- want() = 同步后 勾可见 && 勾.checked；同步/注入 递归有界（注入后 当前框/勾 已设，不再重入）。

## 3. 四项审查轴

### 3.1 对照设计 + 上游契约（字段/条件/返回）——通过
- 字段：body 仅新增 继承上下文:true 一个键（无其它新键，P3/P5）；勾选值经 want() 只在 上一层非空且父非外部 时 true。
- 条件：viewer 新节点恒 普通/专家 → 要继承 退化到 继承上下文 && 上一层非空，实现逐字等价。
- 返回：果.value.继承了 三态正确（true→已继承 / false→未继承 / 不勾选→null 无后缀）。

### 3.2 勾选显隐条件——通过
- 根层（pid 空）→ 隐藏；父 普通/专家 → 显示；父外部（codex/claude-code/antigravity/pi/kimi-code/minimax-code/grok）→ 隐藏；
- 父找不到/灰/队员/待删 → 隐藏（fail-closed）；隐藏即 checked=false（杜绝看不见却勾着）。
- addplus 直改 value 后微任务复算正确（click 捕获→queueMicrotask 晚于 addplus 直改，读到的 value 已更新）。
- 父外部判定用负向（非普通非专家=外部），等价上游 跑它的(类型)!=='dsh'，无需引入 跑它的。

### 3.3 提交体——通过
- 勾选+父非空 → POST body 含 继承上下文:true（无其它新键）；不勾选 → body 与 v36 逐键一致。
- addNode 内 继承上下文 && parent 的 && parent 为防御冗余（want()=true 已隐含 pid 非空），更保守、等价。

### 3.4 XSS / 无泄漏——通过
- 文案/status 全 textContent，勾选无服务器数据渲染，零 innerHTML。
- 资源：1 MutationObserver + 1 document click 捕获 + 每 box 1 change 监听（随 box GC）+ 1 style；
  零 setInterval/EventSource/WebSocket/setTimeout/额外 fetch（提交仍走 viewer 闭包 平台操作）。
- stale 不写 DOM：同步() 先判 box 存在，box 关/项目换 → 清引用即返回，不碰 包.hidden/勾.checked。

## 4. 非阻断标注（非 findings，如实记录）

1. 显条件比设计 §2.1 字面（非空 && !父外部）多了 !灰/!队员/待删==null：与 viewer #node-parent 候选过滤（不含灰/队员/待删）
   一致，fail-closed 更严；模块头注释 + t76 报告已声明。
2. 设计 §1.2 措辞「外部类型键 codex/claude-code」为举例：目录.js 实际还有 antigravity/pi/kimi-code/minimax-code/grok；
   实现用负向判定覆盖全部外部类型，无遗漏。
3. addNode 接线点 B 的 && parent 与设计 snippet 的 if(继承上下文) 略有字面差异：等价且更保守，非缺陷。

## 5. 验收判据对位（P1–P6，静态侧；真机/盲验留后续 verify）

| # | 判据 | 静态侧 |
|---|---|---|
| P1 | 语法/所有权/挂载 | node --check exit0；diff 3 文件；viewer.html:116 挂载原样 |
| P2 | 勾选显隐 | 根层/外部/灰/未知父隐藏+清勾选；普通/专家显示（同步() :92-103） |
| P3 | 提交带字段 | body.继承上下文=true 仅 继承&&parent（viewer.html:808） |
| P4 | 成功后 status | 果.value.继承了 true/false→已继承/未继承；不勾选无后缀 |
| P5 | 破坏面回归 | 不勾选 body 逐键一致；want 缺席恒 false；go() 其余逻辑未动 |
| P6 | 资源/XSS/无泄漏 | 0 timer/EventSource/WebSocket/额外 fetch；MutationObserver 恰 1；0 innerHTML；stale 不写 DOM |

## 6. 验证命令

- node --check assets/viewer-inherit.js → exit 0
- git diff d5f5947..HEAD --stat → 3 files（viewer-inherit.js +137 / p5-inherit-design.md +171 / viewer.html +13−3）
- git diff 6326be8^ 6326be8 --check → 无 whitespace 告警
- git status --porcelain → 干净
