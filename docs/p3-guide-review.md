# P3·N 使用说明 code review（viewer-guide.js）

- 复审员：reviewer-ds；日期：2026-12-21；分支 p3/guide（基线 43b8598，commit ffcef9e）。
- 对象：assets/viewer-guide.js（296 行，唯一交付物）+ 对照 docs/p3-guide-design.md、上游 框架.js:461-477/:885-889 + 三页说明书.html。

## 总判：PASS（可合）

无 blocker / 高 / 中 / LOW。内容如实（逐字照设计 §2，缺口如实列缺）、翻页/关闭/Esc 状态机完整、focus 管理闭环、XSS 零命中、零泄漏。2 条注记（非缺陷，见 §5）。

## 1. 内容如实

| 页 | 条数 | 缺口句 | 对照设计 §2 | 判定 |
|---|---|---|---|---|
| 1 顶栏与项目 | 4 条（:22-25） | 模板、横竖切换、蓝图切换下拉（搜索/重命名/删除/继承项目）(:27) | :80-84 | ✅ 逐字 |
| 2 画布与节点砖 | 6 条（:32-37） | 上游的 重置 钮、插槽、子树折叠、继承上下文、外部 run 页 (:39) | :88-94 | ✅ 逐字 |
| 3 对话与成果 | 5 条（:44-48） | 右栏十页签整排/media 页/外部 run 页/9 插件 (:50) | :98-103 | ✅ 逐字 |

- 只写 v35 基线实测能用的（首页卡/收件箱原位/文件廊/问卷角标/灰卡审核条/拖节点/加号 均为已合并 Wave1/2 模块），不写没做的功能；没做的都在「这一版还没有」列缺。✅
- **注记 A（非缺陷）**：缺口句把同行 Wave3 的 K 横竖切换 / L 蓝图切换下拉 / M 模板 列在「还没有」——设计 §2 已声明「文案基线=v35，合并后改词只动 PAGES 常量，交队长裁」（§7 取舍2），盲验 §④ 步骤6 已约定「过时如实记 finding」。文案是设计冻结的有意快照，非实现缺陷。

## 2. 翻页 / 关闭 / Esc

- show(n)（:123-137）：n 夹取 0..2、三 section 互斥 hidden、folio 0N / 03、aria-live 播报 第 N 页共三页·页名、prev.disabled(n===0)、next 文案 看完了 ✓/下一页 → + title。与设计 §3.3 及上游脚本 :378-438 同构。✅
- next 点击：page<2 → show+1；末页 → closeGuide（:228-232）。prev：page>0 → show-1（:227）。边界不越界（不出现 4/03）。✅
- Esc → 原生 dialog cancel → close 事件 → finish（:258）。backdrop 点击（ev.target===d）→ closeGuide（:233）。× 钮 → closeGuide（:226）。✅
- ←/→ 键翻页：带 ctrl/alt/meta/shift 忽略（:250），命中才 preventDefault（:252-256）；Tab 走独立分支（:236-248）。✅
- 重开回第 1 页：openGuide 内 show(0)（:263），无 localStorage 记忆（设计 §7 取舍4，上游 embedded 同款）。✅

## 3. focus 管理

- 打开 d.showModal() 后 d.focus()（:272）；dialog tabindex=-1（:146）。✅
- 关闭 finish → openBtn.setAttribute(aria-expanded,false) + openBtn.focus() 焦点返还（:220-222）。✅
- Tab 环绕（:236-248）：显式 ring [closeBtn, prev(disabled跳过), next]，preventDefault 循环，补 Chrome 原生末位 Tab 先落 body 的一步（N4 不逃出 dialog）。✅
- show() 内 prev 变 disabled 且焦点在 prev → nextBtn.focus()（:136，上游 :400 同款）。✅

## 4. XSS / 无泄漏

- 全 textContent（el 助手 :82-87 + svgEl :88-92 createElementNS+setAttribute）；grep innerHTML/insertAdjacentHTML/document.write 零命中。✅
- 泄漏：dialog close → finish 单次（done 守卫 :210-212）→ d.remove + dlg/teardown 置 null + 回焦；监听器全挂 dialog 自身（click/keydown/close），随 d.remove() 回收；无 document/window 常驻监听（仅 openBtn 的 click 常驻，属持久入口钮）。✅
- 资源：零 fetch/XHR/EventSource/WebSocket/定时器/observer/localStorage（grep 零命中）；幂等双保险（window.BpvGuide + #bpv-guide-open）；容错门 + 顶层 try/catch + 无 header/#status no-op（:281）。✅

## 5. 注记（非缺陷，供队长/verify 知悉）

| # | 说明 |
|---|---|
| A | 缺口句把同行 K/L/M 列「还没有」= 设计冻结的 v35 基线快照；合并后改词交队长裁（只动 PAGES 常量），盲验 §④ 步骤6 已约「过时如实记 finding」 |
| B | 360px 视口书钮几何落视口外 = 既有 header 自身 7 钮 + 下拉已溢出的先存问题（隐藏书钮仍 370>360），非本模块引入；修它需共享 header CSS，writer 已声明超范围未做；N5 的 360px 判据在 verify 时可能需按此口径记录 |

## 6. 验证证据

- node --check assets/viewer-guide.js → exit 0。
- 禁词 grep（XMLHttpRequest/EventSource/WebSocket/setInterval/setTimeout/MutationObserver/requestAnimationFrame/localStorage/innerHTML/insertAdjacentHTML/document.write）→ 零命中。
- diff 范围：仅 +assets/viewer-guide.js +docs/p3-guide-design.md（零共享改动，无最小接线点）。
