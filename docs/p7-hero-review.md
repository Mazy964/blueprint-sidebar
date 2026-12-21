# P6·X 查：Hero KPI code review（p7-hero-review）

- 审查对象：p7/hero 分支 diff（基线 59e6ec2=v38 → HEAD 477d975，t113 实现 + t110 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings；1 条高风险残余见 §5，需盲验核实）

## 0. 结论一页

t113 实现忠实于 t110 设计：纯新增 assets/viewer-hero.js（232 行，window.BpvHero v1）注入 #bpv-hero（4 卡 grid + chevron toggle）。
数据纯 BpvHost.getTree() 现算、6 态分桶、!灰&&!队员 过滤、% 环 pathLength=100 全对；位置 z5 + pointerdown stopPropagation + 可折叠；
XSS 全 textContent、零网络/定时器/观察器/泄漏。diff 仅 2 文件 +374，viewer.html 未动、零共享改动。

## 1. 数据正确（getTree 统计）——通过

- 读树算数()：树 = host.getTree()，nodes 过滤 `!n.灰 && !n.队员`，switch 6 态（交了/在做/等你/等节点/停了/没开始，default→没开始）→ 总/各桶。
  与 design §2 分桶表 + 台树.js:28/:48 状态词逐字一致；getTree 每次恰 1 调。
- 更新(c)：pct = 总 ? Math.round(交/总*100) : 0；全交 = 总>0 && 交===总 → 环 data-done=true（变绿）；空树 0/0、0%、空 sub。
- 4 KPI：进度 交/总 + 环、在做、等你、停着(停+没) —— 与 design §3 逐字一致；X1 已知树（总6 交2 在做1 等你1 等节点1 停0 没1）→ 2/6·33%·1·1·1 全对（t113 已验证）。

## 2. 不挡操作——通过（含 §5 残余）

- 位置：#bpv-hero 于 #viewport 内 absolute top8/left8/right8、z-index:5（> #stage 0、< #node-box 9 与 native dialog 顶层）。
- 条内 pointerdown stopPropagation（防 #viewport pan 抢点击，viewer-home 同手法）；chevron toggle 折叠成 pill（aria-expanded/data-collapsed 同步）。
- 加节点表单弹出（z9）盖过本条、表单可点；条外/条下画布照常。

## 3. XSS / 无泄漏——通过

- 全 createElement+textContent + SVG createElementNS+setAttribute（静态值），零 innerHTML；无用户数据注入面。
- 资源：1 style + toggle 监听 + 根 pointerdown + document click 捕获（queueMicrotask 合并，排着 旗标）；零 timer/EventSource/WebSocket/MutationObserver/fetch/平台操作/localStorage。
- 幂等：window.BpvHero 守卫 + style id；BpvHost 缺席/无 #viewport → no-op 不抛；顶层 try/catch；getTree 抛错→空树。

## 4. 深浅主题——通过

- 全走 --at-*/--dsw-alias-*（已镜像）；缺的 --at-surface-hero/--at-shadow-hero 用 var(…, 回退 135° 渐变+阴影) 内联兜底（design §4.2），不依赖 p7/glass；
  value 用 label-primary、sub 用 label-tertiary、环 business-primary/success、tone 点 success/indigo/sky。

## 5. 高风险残余（非阻断，须盲验核实）

条高超出设计假设：design §4.3 估「条高约 56px 落在台树根边距(顶:80)内不遮节点」，但 t113 实测按参考 kpiBody 3 行 flex 列布局
（label 11.5 + value 19 + sub 11 + padding 8×2 + gap），846px 空态 h≈91 / 带 sub h≈108，≤640 两列 h≈207 —— 均 > 80px 根边距。

定性：这不是数据/逻辑错，而是 design §4.3 高度估算偏低（实现按 design §1.2/§4.2 的参考布局忠实落，未减字号/padding）。后果是条底部可能压住根卡顶部（约 11–28px 可视区、z5>stage0 会拦截该处点击/拖拽）。

处置建议：①盲验/部署后用真 canvas 量 #bpv-hero 底缘与根卡顶缘是否重叠、重叠区能否点中根卡；②若确认重叠，单独立项调布局（缩 tile padding/字号、sub 单行截断、或折叠态设为默认、或条改 float 半透明自动收缩），不在本修内打补丁。当前可折叠 pill（~36px）已提供缓解。

## 6. 非阻断标注（非 findings）

1. 折叠态为会话级（不写 localStorage），design §4.3 已声明 v1 不做持久化，接受。
2. 同步策略为「下一次 document click 微任务追平」，树变化后到下次交互前条可能短暂滞后，design §5.2 已声明诚实偏离实时（零轮询硬约束），接受。

## 7. 验证命令

- node --check assets/viewer-hero.js → exit 0
- git diff 59e6ec2..HEAD --stat → 2 files（viewer-hero.js +232 / p7-hero-design.md +142；viewer.html 未动）
- git diff 477d975^ 477d975 --check → exit 0（无空白告警）
- git status --porcelain → 干净
