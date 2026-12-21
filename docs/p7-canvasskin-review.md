# P6·W 查：画布主题化 code review（p7-canvasskin-review）

- 审查对象：p7/canvasskin 分支 diff（基线 59e6ec2=v38 → HEAD 392ed26，t112 实现 + t109 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 上游取证源：node_modules/@wbohui123/blueprint-canvas/client.js:1281 内嵌 canvas.css（--skin-* 钩子，行号实测）
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t112 实现忠实于 t109 设计：纯新增 assets/viewer-canvasskin.js（62 行，window.BpvCanvasSkin v1）注入 1 个 style#bpv-canvasskin 两段。
① `#viewport > .bpc { --skin-surface: var(--at-canvas-bg, #ffffff) }`（纸面随主题，覆盖 viewer.html:160 恒浅）；
② `body[data-ds-dark-theme] #viewport > .bpc { …深色 --skin-* 令牌… }`。覆盖变量足够（design §2 全清单 + 7 态）、不过宽（仅作用于 .bpc 画布）、
深浅主题正确（CSS 特异度 + --at-canvas-bg 主题感知）、无泄漏（纯样式注入，零 fetch/timer/observer/EventSource/innerHTML）。diff 仅 2 文件 +146，零共享改动。

## 1. canvas.css --skin-* 钩子核验（对照真源）

| 钩子 | canvas.css :scope 映射（client.js:1281 末段） | 结果 |
|---|---|---|
| --skin-surface | --surface/--canvas: var(--skin-surface,#FFF) | 属实 |
| --skin-canvas | --workspace: var(--skin-canvas,#F6F6F6) | 属实 |
| --skin-ink/secondary/muted | --ink/--ink-2/--ink-3 | 属实 |
| --skin-line/control | --hairline/--line-strong | 属实 |
| --skin-soft | --chip/--frame/--sys-head | 属实 |
| --skin-wire | --edge-live | 属实 |
| --skin-focus/action | --selection-line: var(--skin-focus, var(--skin-action,#171717)) | 属实 |
| --skin-spine/spine-ink | --sys-fill/--sys-ink | 属实 |
| --skin-grid | --grid-major | 属实 |
| --skin-st-<态>-rail/paper/line/ink | --st-<态>-*（7 态） | 属实 |

模块令牌名与回退值逐字对上 canvas.css 默认（7 态 rail hex：run #8FDDBD/done #14A177/wait #E9A100/idle #B4B4B4/ask #F2601C/stop #D64535/dead #3C424A）。

## 2. 覆盖变量是否够 / 是否过宽（对照 design §2）

- 够：深色块覆盖 design §2 全部 14 个基础 --skin-*（surface/canvas/ink/secondary/muted/line/control/soft/wire/focus/action/spine/spine-ink/grid）
  + 7 态 paper/line/ink；rail 按 design §2「保持默认」不覆盖（用 --skin-st-<态>-rail 的 canvas 默认 fallback）。无遗漏。
- 不过宽：选择器 #viewport > .bpc（唯一画布容器）与 body[data-ds-dark-theme] #viewport > .bpc，只作用于画布纸/砖/线/状态，
  不影响 header/表单/dialog 等 --at-* 界面。--skin-focus/action 改蓝为 design §2 明确列出（选中描边深色可见），非越界。

## 3. 深浅主题正确性

- 浅色：仅第一段生效 → --skin-surface = --at-canvas-bg（Porcelain 浅渐变，--dsw-alias-bg-base 为浅）；其余 --skin-* 未注入 → canvas.css 浅色默认。浅色无回归。
- 深色：body[data-ds-dark-theme] #viewport > .bpc 特异度(0-1-2-1) > #viewport > .bpc(0-1-1-0) 必胜；--skin-surface = --at-canvas-bg（--at-canvas-bg 在 body[data-ds-dark-theme] 下被 viewer.html:208 重定义为 Deep-Frost 深渐变）；
  其余 --skin-* 深色令牌生效（ink=label-primary 浅墨、line/control=border-l2、soft=bg-module-platform、7 态 paper=rail 12% 兑 bg-base、ink 浅墨、line=rail 34%）。
- 主题切换纯 CSS 跟 body[data-ds-dark-theme]（viewer 已有 MutationObserver 同步该属性），零 JS 监听。

## 4. XSS / 无泄漏

- 纯样式注入：createElement(style)+textContent+appendChild；零 innerHTML、零 fetch、零 timer/EventSource/observer/WebSocket、零 BpvHost 依赖。
- 幂等：window.BpvCanvasSkin 守卫 + style id 去重（bpv-canvasskin）；顶层 try/catch；移除 style → 回退 viewer.html:160 恒浅 + canvas.css 浅色默认。

## 5. 非阻断标注（非 findings）

1. 深色块再次声明 --skin-surface: var(--at-canvas-bg) 与第一段冗余（均取主题感知 --at-canvas-bg，仅 fallback 深浅不同）；无害。
2. design §1 表格写「6 态×4」实为 7 态（run/done/wait/idle/ask/stop/dead），实现用 7 态正确，设计措辞笔误。
3. 状态底 rail hex 硬编码作 --skin-st-<态>-rail 的 fallback（模块不注入 rail，故 paper/line 的 12%/34% 兑色基为这些硬编码 hex）：
   canvas 升级若改 rail 默认 hex，纸/线兑色基会旧于真实 rail（design §5.2「不硬编码 hex，除 color-mix 兑色」已明示此例外），非缺陷。

## 6. 验证命令

- node --check assets/viewer-canvasskin.js → exit 0
- git diff 59e6ec2..HEAD --stat → 2 files（viewer-canvasskin.js +62 / p7-canvasskin-design.md +84）
- git diff 392ed26^ 392ed26 --check → exit 0（无空白告警）
- git status --porcelain → 干净
