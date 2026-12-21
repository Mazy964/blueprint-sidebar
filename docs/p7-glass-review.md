# P6·Y 玻璃质感 code review（viewer-glass.js）

- 复审员：reviewer-ds；日期：2026-12-22；分支 p7/glass（基线 59e6ec2，commit 2e14e92）。
- 对象：assets/viewer-glass.js（122 行，唯一交付物）+ 对照 docs/p7-glass-design.md、参考 ThemeTokens.module.css。

## 总判：PASS（可合）

无 blocker / 高 / 中 / LOW。token 公式逐字对齐 ThemeTokens、纯 CSS 只影响观感、零资源/零泄漏、不碰 W 画布域。

## 1. token 公式对齐 ThemeTokens

| token | 实现行 | ThemeTokens | 判定 |
|---|---|---|---|
| --at-surface-hero（浅） | :24-26 | :31-35（bg-base 94%→business 8% bg-base） | ✅ 逐字+fallback |
| --at-border-focus | :28 | :40（business 48% transparent） | ✅ |
| --at-shadow-hover（浅） | :30-32 | :51-54（36px/24% + 8px/6% + specular） | ✅ |
| --at-shadow-hero（浅） | :34-36 | :55-58（34px/22% + 8px/5% + specular） | ✅ |
| --at-radius-card 15→18 | :21 | :84（18px） | ✅ 纠漂移 |
| --at-surface-hero（深） | :41-43 | :105-109（bg-layer-1 92%→business 11%） | ✅ |
| --at-shadow-hover（深） | :45-46 | :122-124（bg-mask-3 56% + specular） | ✅ |
| --at-shadow-hero（深） | :48-49 | :125-127（bg-mask-3 50% + specular） | ✅ |
| --at-border-focus（深） | 未重定义 | 深块无 border-focus（继承 :root 48%） | ✅ 与 ref 一致 |

## 2. 只影响观感

- 纯 CSS 注入（:118-121 单个 style#bpv-glass-style，textContent 赋值）；无 JS 逻辑/DOM 文本/属性改动/网络请求。✅
- 视觉面：.bpv-card/.bpv-switcher→surface-hero+shadow-hero+blur(20px)saturate(1.08)（:53-69）；dialog::backdrop 掩色+blur(2px)（:59-63）；hover→shadow-hover 4 组（:72-77）；focus 环保留 outline + border-focus 3px 外圈/输入 halo（:85-97）；dialog 细滚动条（:100-115）。全部视觉，不改交互语义。✅

## 3. 无泄漏 / 资源 / 红线

- 零定时器/EventSource/MutationObserver/fetch/addEventListener（grep 仅注释行命中）；零 BpvHost 依赖。✅
- 幂等双保险（window.BpvGlass + #bpv-glass-style，:12/:15）；容错门 typeof document（:13）。✅
- **不碰 W 画布域**：grep 确认 CSS 块内无 --skin-* / --at-canvas-* / #viewport / .bpc / #stage / #wires / !important（仅文件头注释声明不碰）。✅

## 4. 验证证据

- node --check assets/viewer-glass.js → exit 0。
- grep（skin-/at-canvas/viewport/bpc/stage/wires/定时器/observer/innerHTML/fetch/addEventListener/!important）→ 仅注释行命中。
- diff 范围：仅 +assets/viewer-glass.js +docs/p7-glass-design.md（零共享改动）。
