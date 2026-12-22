# W11·P2 低项清理 code review（reviewer-ds t163）

- 对象：p11/reviewfix P2 diff（142c048 → a15d68c，4 文件 +54/−67）+ 对照 docs/w11-reviewfix-design.md §3。
- 复审员：reviewer-ds；日期：2026-12-22。

## 总判：PASS（可合）

无 blocker / 高 / 中 / LOW。4 条低项清理全对、无回归、无新副作用。

## 逐条确认

| # | 项 | 实现 | 判定 |
|---|---|---|---|
| 1 | F10 ops2 死面 | viewer-ops2.js：window.BpvOps2 删 hooks:{install}，只剩 register（+头注/内部注释同步）；grep hooks 字面 0 | ✅ viewer.html:463 一直只用 register，无 hooks.install 调用点，删别名安全 |
| 2 | F11 找模型去重 | viewer.html：找模型/填档位 抽为 IIFE 级共享函数（:1093-1124，function 声明提升）；两表单本地重复删掉；共享 填档位(优先, effortSel, 模型键) 第三参=各表单 modelSel.value；两 change 监听改闭包调用，初始填档位也传 effortSel/modelSel.value | ✅ 逻辑与旧两份逐字等价（优先→high→defaultEffort；setmodel 传 ''=无优先，行为不变）；function 提升使 showNodeBox（:889 前）可引用后定义的共享函数 |
| 3 | GLM#8 hero click 收窄 | viewer-hero.js：document click capture 不变，handler 早退 `if(!t||typeof t.closest!=='function'||!t.closest('.bpc, #bpv-hero'))return;`，仅 .bpc(含 #stage)/hero 自身才排刷新 | ✅ 页头/对话框/其它区域点击不再全页排刷新，收窄为定向刷新 |
| 4 | GLM#6 makeSessionSync 排序 | client.js：for..in → `for (const key of Object.keys(byId).sort())`；mainHits 计数、保留首个(sorted)命中；mainHits>1 时 diag('nav-sessions-multi-mainview',…) 一条 | ✅ 命中序由对象插入序改稳定字典序；不再 break 而是全数计数供 diag，current 仅首命中赋值（if current===null） |

## 无回归 / 资源

- 全 4 项零新增定时器/网络/observer/监听（hero click 是既有监听的 handler 收窄，非新增）；F11 纯重构（删除 40+ 行重复、加 33 行共享，逻辑不变）；F10 删死面。
- diag 为 client.js 既有诊断函数（t162 smoke 多/单/无三例 PASS）。

## 验证证据

- node --check assets/viewer-hero.js / viewer-ops2.js / client.js → 逐个 exit 0。
- viewer.html 两段内联脚本 node --check → exit 0 ×2。
- grep hooks（viewer-ops2.js）→ 0 命中（F10 收敛彻底）。
- diff 范围：仅 4 文件（+54/−67），无其它文件。
