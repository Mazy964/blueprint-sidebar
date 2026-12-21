# P6·W 画布主题化设计（viewer-canvasskin.js）

- 模块：W 画布主题化（去恒浅白布，对齐 Porcelain Mist Glass / Deep Frost Slate）
- 分支/worktree：p7/canvasskin · Blueprint-Sidebar-p7-canvasskin（基线 master 59e6ec2=v38）
- 设计人：reviewer-ds；日期：2026-12-22
- 上游：blueprint-canvas/client.js 内嵌 canvas.css（:scope --skin-* 皮肤钩子）；参考 dsh-agent-teams-ref/src/client/ThemeTokens.module.css。行号均为本机编译产物。

## 0. 结论一页

canvas.css 已内置一套 `--skin-*` 皮肤钩子（client.js:73289+），把画布底/砖/文字/线/状态色全部收敛到 `--skin-surface`/`--skin-ink`/`--skin-line`/`--skin-soft`/`--skin-st-*` 等变量。我们当前只注入了 `--skin-surface: var(--at-canvas-paper)`（viewer.html:160，`--at-canvas-paper` 是硬编码 #fff 的恒浅纸）→ 深色主题下画布恒白。

**v1 = 纯新增 assets/viewer-canvasskin.js（window.BpvCanvasSkin）注入一个 `<style>`**：①纸面 `#viewport > .bpc { --skin-surface: var(--at-canvas-bg, #ffffff) }`（`--at-canvas-bg` 已是主题感知的 Porcelain/Deep-Frost 渐变，viewer.html:179/:208，替代恒浅 `--at-canvas-paper`）；②深色 `body[data-ds-dark-theme] #viewport > .bpc { --skin-ink/line/soft/control/wire/spine/status: 深色令牌 }`（砖块文字/边线/状态在深底仍可读）。浅色不动（现状已浅）。主题切换靠 `body[data-ds-dark-theme]`（viewer 已有 MutationObserver 同步），纯 CSS 无需 matchMedia。零共享改动（模块注入覆盖 viewer.html:160）。

## 1. 取证：canvas.css --skin-* 皮肤钩子

canvas.css 的 `:scope` 里先把颜色变量映射到 `--skin-*` 钩子（client.js:73289-73320 一段），未注入时回退浅色默认：

| --skin-* 钩子 | 映射到的 canvas.css 变量 | 作用 |
|---|---|---|
| --skin-surface | --canvas、--surface | 画布底 + 砖面（.bpc background） |
| --skin-canvas | --workspace | 工作底 |
| --skin-ink | --ink | 砖主文字 |
| --skin-secondary | --ink-2 | 次要文字 |
| --skin-muted | --ink-3 | 弱文字 |
| --skin-line | --hairline、--section | 细分隔线 |
| --skin-control | --line-strong | 强边线/控件边 |
| --skin-soft | --chip、--frame、--sys-head | 块面/页签/系统头 |
| --skin-wire | --edge-live | 连线 |
| --skin-focus / --skin-action | --selection-line | 选中描边 |
| --skin-spine / --skin-spine-ink | --sys-fill、--sys-ink | 根位置节点顶栏（深底白字） |
| --skin-grid | --grid-major | 网格 |
| --skin-st-<态>-rail/paper/line/ink | --st-<态>-*（6 态×4） | 状态色（run/done/wait/idle/ask/stop/dead） |

- 默认（未注入 --skin-*）全是浅色：--surface:#FFF、--ink:#171717、--line:#E6E6E6、--soft:#F5F5F5、st-*-paper 浅、st-*-ink 深（client.js:70578-70600 段）。
- 我们 viewer.html:160 只注入了 `--skin-surface: var(--at-canvas-paper,#ffffff)`；`--at-canvas-paper`（viewer.html:180）硬编码 #fff/#fafafa，深浅都白。其余 --skin-* 未注入 → 全落浅色默认。
- `--at-canvas-bg`（viewer.html:179/:208）是**主题感知**的 Porcelain/Deep-Frost 渐变（浅用 --dsw-alias-bg-base、深 body[data-ds-dark-theme] 再覆盖）——正是要用的纸面。

## 2. 深色 Deep Frost Slate 令牌映射（覆盖清单）

深色下给 `body[data-ds-dark-theme] #viewport > .bpc` 注入以下 --skin-*（值取宿主镜像的 --dsw-alias-*，带深色回退）：

| --skin-* | 深色值（回退） |
|---|---|
| --skin-surface | var(--at-canvas-bg, #141518)（主题感知渐变；这条也单独在浅色 :root 注入，见 §3） |
| --skin-canvas | var(--dsw-alias-bg-base, #141518) |
| --skin-ink | var(--dsw-alias-label-primary, #d7dade) |
| --skin-secondary | var(--dsw-alias-label-secondary, #a7adb8) |
| --skin-muted | var(--dsw-alias-label-tertiary, #8a8f98) |
| --skin-line | var(--dsw-alias-border-l2, #2a2d33) |
| --skin-control | var(--dsw-alias-border-l2, #2a2d33) |
| --skin-soft | var(--dsw-alias-bg-module-platform, #202228) |
| --skin-wire | var(--dsw-alias-label-tertiary, #8a8f98) |
| --skin-focus / --skin-action | var(--dsw-alias-state-business-primary, #4c6ef5) |
| --skin-spine / --skin-spine-ink | var(--dsw-alias-bg-layer-1, #1b1d21) / var(--dsw-alias-label-primary, #d7dade) |
| --skin-grid | color-mix(in srgb, var(--dsw-alias-label-primary, #d7dade) 8%, transparent) |
| --skin-st-<态>-paper | color-mix(in srgb, var(--skin-st-<态>-rail) 12%, var(--dsw-alias-bg-base, #141518))（深色状态纸：rail 色 12% 兑深底） |
| --skin-st-<态>-ink | var(--dsw-alias-label-primary, #d7dade)（深底用浅墨） |
| --skin-st-<态>-line | color-mix(in srgb, var(--skin-st-<态>-rail) 34%, transparent) |
| --skin-st-<态>-rail | 保持默认（状态强调色，深浅底都可见，不覆盖） |

## 3. 实现（assets/viewer-canvasskin.js，window.BpvCanvasSkin）

- 注入一个 `<style id="bpv-canvasskin">`，内容两段：
  1. `#viewport > .bpc { --skin-surface: var(--at-canvas-bg, #ffffff); }`（纸面随主题；特异性=viewer.html:160 同，靠后注入顺序覆盖）。
  2. `body[data-ds-dark-theme] #viewport > .bpc { ...§2 深色 --skin-* 清单... }`（特异性更高，深色必胜）。
- 主题切换：纯 CSS 由 `body[data-ds-dark-theme]` 驱动（viewer 镜像脚本已 MutationObserver 同步该属性），**无需 JS matchMedia/prefers-color-scheme 监听**；模块只注入一次样式即自动跟随。
- 还原：模块幂等（`window.BpvCanvasSkin` 守卫）；移除样式（或模块缺席 404）→ 回退 viewer.html:160 恒浅 + 浅色 --skin-* 默认。
- 纪律：零定时器/零 EventSource/零 observer/零 fetch/零 innerHTML（纯样式注入）；BpvHost 不依赖（只读 document.body 属性）。

## 4. 验收判据（预注册冻结）+ 盲验

| # | 判据 | 盲验姿势 |
|---|---|---|
| W1 | 深色下画布非白布 | DSH 深色主题 → #viewport > .bpc 的 background 为 Deep-Frost 深底（截图/计算样式 --skin-surface 含 --dsw-alias-bg-base） |
| W2 | 深色下砖块/文字可读 | 深色下节点砖 text 颜色 = --dsw-alias-label-primary（浅墨）；状态词/编号/名字对比度 ≥ 4.5:1（headless Chrome 截图 + getComputedStyle 对比度计算） |
| W3 | 浅色无回归 | DSH 浅色主题 → 画布仍浅（Porcelain 渐变），砖块墨色可读；与 v38 现状一致 |
| W4 | 主题切换实时跟随 | 切 DSH 主题（宿主）→ body[data-ds-dark-theme] 翻转 → 画布/砖随动（无刷新） |
| W5 | 资源/还原 | 模块幂等、零定时器/observer/fetch/innerHTML；移除模块 → 回退恒浅 |

## 5. 给 writer 的实现要点
1. 只注入 style，不碰 DOM 结构、不改 viewer.html/index.js（覆盖 viewer.html:160 靠后注入）。
2. 深色 --skin-* 值全部取 --dsw-alias-* + 深色回退（不硬编码 hex，除 color-mix 兑色）；状态纸用 rail 12% 兑深底、墨用浅墨、rail 保持。
3. 幂等 + 顶层 try/catch；headless Chrome 实测深浅两套截图 + 对比度（W2 证据）。
4. 不引第三方、不跑 pnpm。
