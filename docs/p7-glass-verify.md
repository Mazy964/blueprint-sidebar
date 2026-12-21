# P6·Y 玻璃质感机械验证（p7-glass-verify，t120）

- 执行：t120（writer-ds2，2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p7-glass（分支 p7/glass，尖=df075b0，基线 59e6ec2=v38）。
- 范围：**机械验证（不改代码）**——node --check / 内联编译 / 文件所有权 / 资源纪律 grep / 设计判据 Y1–Y5 的机械面；独立静态断言 47/47 PASS；复跑 t114 writer 的 vm+DOM stub 冒烟（glass-smoke.cjs，40 assertions PASS）；headless Chrome computed 简化 harness（viewer `<style>` + 真模块 + 代表 DSW 令牌）。部署后真机 DevTools/截图盲验留验证轮。
- 证据脚本（%TEMP%，未入库）：p7glass-verify-static.js（本轮独立写）· glass-smoke.cjs（writer，重跑）· p7glass-harness*.js（本轮 Chrome harness）· p3guide-extract-inline.js · p3guide-grep.js。

## 0. 结论一页

**判定：PASS（机械面全过，可进合并流程）。**

- `node --check assets/viewer-glass.js` ×2 exit 0；viewer.html 内联 2 块（5478 / 68460 字符）×2 exit 0（OK:2）。
- 文件所有权：59e6ec2..df075b0 = **A 3 档 + 本报告**（assets/viewer-glass.js 122 行 / docs/p7-glass-design.md 358 / docs/p7-glass-review.md 39 / 本档）；**viewer.html / index.js / client.js diff 0 行**；viewer.html:125 挂载点为 v38 既有行；工作树 clean。
- CSS 体：`style#bpv-glass-style`.textContent **=== 设计 §2.2 代码块逐字符相等**（4271 字符，sha256 1e1fdc39…，双方一致）；括号配平；`:root` 5 个 custom prop（4 缺 token + --at-radius-card:18px）；dark 块**只覆盖 3 个**（surface-hero / shadow-hover / shadow-hero；border-focus 继承）；`--at-*` 定义恰 8 条；无 `--at-surface-soft`、无 W 域 `--at-canvas-*`/`--skin-*`/`#viewport`/`#stage`/`#wires`/`.bpc`、无 `!important`。
- 资源纪律（剥注释后 111 行）：fetch/XMLHttpRequest/EventSource/WebSocket/sendBeacon、setInterval/setTimeout/requestAnimationFrame/requestIdleCallback、MutationObserver/IntersectionObserver/ResizeObserver、localStorage/sessionStorage/indexedDB、innerHTML/insertAdjacentHTML/document.write、eval/new Function、**addEventListener**、**BpvHost** **全部 0**；createElement 1（style）；textContent 1；window.BpvGlass 守卫 + style id 守卫。
- Chrome headless（简化 harness）：浅色 `.bpv-card` computed → `backdrop-filter: blur(20px) saturate(1.08)`、`border-radius: 18px`、`background-image: linear-gradient(...)`、`box-shadow` 多层 hero 影；dark 切 body[data-ds-dark-theme] 后 `--at-surface-hero` 换深 gradient、shadow-hero 34px -10px、border-focus 仍 48%；`dialog::backdrop` blur(2px) + bg-mask 46%；style 一移除 → 回到 v38 基线（radius 15px / backdrop none / 原 ::backdrop rgba(0,0,0,.45) / hero tokens 空）。
- 判定 Y1–Y5 逐条见 §4；**无 blocker/中/高/低 finding**（t117 review PASS 无 findings）。未跑真机 hover/focus force-state 与 DSH 部署盲验（§5.3）。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-glass.js（6651 B，122 行，sha256 37253466…E2C8） ×2 | exit 0 ×2 |
| viewer.html 内联抽取 ×2 | 第 1 块 5478 字符、第 2 块 68460 字符，node --check exit 0 ×2（OK:2） |
| 模块结构 | `'use strict'` IIFE :10-11；window.BpvGlass 守卫 :12；document 门 :13；API :14；style-id 守卫 :15；CSS :17-116；createElement/`textContent`/appendChild :118-121；无其他逻辑 |

挂载点实读（viewer.html:125，v38 既有行）：`<script defer src="/blueprint-view/assets/viewer-glass.js" onerror="/* P6 模块未合并：静默 */"></script>`。

## 2. 文件所有权

`git diff --name-status 59e6ec2..df075b0`（merge-base=59e6ec2=v38）：

```
A  assets/viewer-glass.js      (122 行)
A  docs/p7-glass-design.md     (358 行)
A  docs/p7-glass-review.md     (39 行)
```

- `git diff --numstat 59e6ec2..HEAD`：122/0、358/0、39/0 —— 纯新增；本轮再 + docs/p7-glass-verify.md（本档）。
- `git diff 59e6ec2..HEAD -- viewer.html index.js client.js | Measure-Object -Line` → **0 行**：**零共享改动**（设计 §0 承诺）。
- 工作树 clean；本验证只新增本报告，不改任何代码；未新增依赖/构建产物。

## 3. 资源纪律（剥注释后 111 行，代码级 grep）

| 类别 | 计数 | 备注 |
|---|---|---|
| fetch / XMLHttpRequest / EventSource / WebSocket / sendBeacon | 0 | 纯 CSS 注入，无网络 |
| setInterval / setTimeout / requestAnimationFrame / requestIdleCallback | 0 | 无定时器 |
| MutationObserver / IntersectionObserver / ResizeObserver | 0 | 无观察者 |
| addEventListener（window/document/元素） | 0 | 无运行时监听；主题靠 body[data-ds-dark-theme] + CSS |
| BpvHost 依赖 | 0 | 不需宿主；只 window/document |
| localStorage / sessionStorage / indexedDB | 0 | — |
| innerHTML / insertAdjacentHTML / document.write | 0 | 仅 style.textContent 一个字符串 |
| eval / new Function | 0 | — |
| createElement / textContent | 1 / 1 | `document.createElement('style')` + `s.textContent = CSS` |
| window.BpvGlass / #bpv-glass-style 守卫 | 1 对 | 幂等（同对象、style 恰 1） |

剥离方法：逐字符状态机去掉 /* */ 与 // 注释（保留字符串）后计数（%TEMP%\p3guide-grep.js）。头注释自述命中不计（`fetch` 等只在注释中）。

## 4. 设计判据 Y1–Y5 逐条（机械面）

判据原文 = docs/p7-glass-design.md:236-246（预注册冻结，未改口径）。行号 = assets/viewer-glass.js（122 行）/ CSS 在 :17-116。

| # | 判据 | 机械面证据 | 机械判定 |
|---|---|---|---|
| Y1 | 4 缺 token + radius 18 | style#bpv-glass-style 存在（vm：1 个）；`:root` 含 --at-radius-card:18px + --at-surface-hero / --at-border-focus / --at-shadow-hover / --at-shadow-hero（共 5 声明）；dark 只覆盖 surface-hero/shadow-hover/shadow-hero（3 声明），border-focus 不重定义继承 48%；CSS 与设计 §2.2 4271 字符逐字相等。Chrome：light --at-surface-hero 首行 linear-gradient(135deg, color-mix(... bg-base #f6f7fb 94%…))，--at-border-focus=color-mix(... #4c6ef5 48%, transparent)，--at-shadow-hero=0 14px 34px -12px…；dark surface-hero 换 bg-layer-1 #1b1d21 92%→11%，shadow-hero=0 14px 34px -10px…，border-focus 仍 48%；--at-radius-card 18px；--at-surface-soft 不在 CSS（未改）。 | ✓ |
| Y2 | dialog / card / switcher 玻璃 | CSS 有 .bpv-card { background: var(--at-surface-hero); box-shadow: var(--at-shadow-hero); backdrop-filter: blur(20px) saturate(1.08); } 与 .bpv-switcher 同组；dialog.bpv-dialog::backdrop { background: color-mix(bg-mask-3 46%); backdrop-filter: blur(2px) }。Chrome：light+dark .bpv-card computed backdropFilter=`blur(20px) saturate(1.08)`、borderRadius=18px、backgroundImage 以 linear-gradient 起、boxShadow 多层 hero；switcher backdropFilter 同；dialog::backdrop backdropFilter=blur(2px) 且 bg 46% mask；style 移除后 bf=none、radius=15px、bg=none、::backdrop rgba(0,0,0,.45)。 | ✓（computed 简化 harness；多 dialog 实例留真机盲验） |
| Y3 | hover 影 / focus 环 | CSS :72-77 4 组 hover（header button:hover、.bpv-btn:hover:not(:disabled)、.bpv-list.bpv-rows > li > button:hover:not(:disabled)、.bpv-switcher-row-main:hover）→ box-shadow: var(--at-shadow-hover)；:79-82 header button transition 补 box-shadow；:85-88 按钮 focus-visible → box-shadow: var(--at-shadow-sm), 0 0 0 3px var(--at-border-focus)（保留既有 outline，不覆盖）；:90-97 输入类 focus-visible → border-color business + 0 0 0 3px var(--at-border-focus) + outline:none；无 !important。静态 47/47 断言命中 markers。**未在 CLI headless 强制 :hover/:focus-visible** → live force-state 留验证轮。 | ✓ 静态面 |
| Y4 | 与 W 不冲突 / 既有 token 不乱动 | 独立静态：CSS 无 `--at-canvas-bg`/`--at-canvas-paper`/`--skin-`/`#viewport`/`#stage`/`#wires`/`.bpc`/`!important` 任一；CSS 仅定义 8 个 --at custom prop（5 root+3 dark），唯一既有 token 改写=--at-radius-card；--at-surface-soft 不在 CSS。Chrome style 移除后 `.bpv-card` 回 v38 基线（radius15、bf none、原 backdrop），证明注入仅新增；`--skin-surface` 未由本模块涉及（静态）。 | ✓（W 域纯静态 + 基线回退实测；computed W 变量 A/B 留验证轮） |
| Y5 | 幂等 / 资源 / 缺失回退 | 幂等：window.BpvGlass {version:1,styleId:'bpv-glass-style'} 守卫 + #bpv-glass-style 守卫（writer smoke S2.1 同对象、单 style；S2.2 预存 style → 不新增；S2.3 无 head → documentElement）；重复载同对象；剥注释 111 行禁词全 0、addEventListener 0、BpvHost 0；createElement 1 / textContent 1；style 移除 → v38 基线；404 缺席 = viewer.html 未改（挂载行原样）。 | ✓ |

补：`--at-border-focus` 原始全仓库只定义未消费；本模块把它消费在 focus halo/外圈（设计 §1.1 已声明我们的设计用法）。dark 只覆盖 3 项与 ThemeTokens 参考一致；`:root` 的 radius-card 18px 是设计 §0.3 明确纠漂移（原本 viewer.html:176 = 15px）。

## 5. 复核证据（本轮）

### 5.1 独立静态断言 — 47/47 PASS

- 自写 %TEMP%\p7glass-verify-static.js：从 docs/p7-glass-design.md 的 §2.2 抽 CSS 代码块，用 vm 载入真模块取得 style.textContent，**逐字比较相等**（双方 4271 字符，sha256 前 16 位均为 1e1fdc390740d443）；括号计数平衡。
- 断言：API {version:1,styleId}；style 恰 1；`:root` 恰 5 声明（4 缺 token+radius-card）；dark 恰覆盖 3 个（无 border-focus）；radius 18；无 surface-soft；CSS 无 W 域 7 禁词与 !important；`--at-*` 定义恰 8 条；9 个结构 marker（card/switcher/blur/hero/hover 组/focus 环/scrollbar 等）；剥注释后 fetch/XMLHttpRequest/EventSource/WebSocket/setTimeout/setInterval/MutationObserver/ResizeObserver/IntersectionObserver/localStorage/innerHTML/insertAdjacentHTML/eval(/addEventListener/BpvHost 全 0；createElement 1、textContent 1；双守卫在。
- 输出 `SUMMARY pass=47 fail=0`（exit 0）。

### 5.2 复跑 t114 writer glass-smoke — 40 assertions PASS

- `node %TEMP%\glass-smoke.cjs` → `ALL GLASS SMOKE TESTS PASSED (40 assertions)`。
- 覆盖：S1 API / style.textContent === design §2.2 / append head / CSS 括号；S2 幂等三路（重跑同对象、预存 style 不新增、无 head 用 documentElement）；S3 浅深公式逐 token 对 ThemeTokens、radius、surface-soft、dark 只 3；S4 无 W 变量/选择器、无禁词、只创建 style；S5 结构 marker + 无 !important。
- 局限：vm+DOM stub（不跑 CSS 级联/布局）；computed 另见 §5.3。

### 5.3 headless Chrome computed 简化 harness

- 方法：提取 viewer.html base `<style>` + 代表 DSW 令牌（light `:root` / dark `body[data-ds-dark-theme]`），嵌入真 assets/viewer-glass.js 执行；markup 为 <dialog class=bpv-dialog> 内 .bpv-card + .bpv-btn/.bpv-input + .bpv-switcher + header button；`--headless=new --dump-dom` 取 computed JSON（%TEMP%\p7glass-harness*.js）。**非完整 canvas.css / 非部署 DSH**。
- light：card backdropFilter=`blur(20px) saturate(1.08)`；borderRadius=18px；backgroundImage=linear-gradient(135deg, color-mix(...)); boxShadow 含 0 14px 34px -12px；--at-shadow-hero 0 14px 34px -12px；--at-border-focus 48%；::backdrop blur(2px) 且 `color(srgb 0.0431 … / 0.46)`；switcher bf 同。
- dark（body[data-ds-dark-theme]）：surface-hero 用 #1b1d21 92%/11% gradient；shadow-hero 34px -10px；border-focus 仍 48%；card bf/blur/radius 同；::backdrop blur(2px) + `color(srgb 0 0 0 / 0.46)`。
- 切回 lightAgain：值回浅；style.remove() 后：glassStyleCount=0、card bf=none、radius=15px、card backgroundImage=none、boxShadow 回 v38 card 影、::backdrop=none + rgba(0,0,0,.45) —— 与 v38 baseline 相符。
- 未量：:hover/:focus-visible force-state、computed `--skin-surface` 前后 A/B、多模块 dialog 实例（设计 4 已给盲验 console 段）。

### 5.4 局限

- 本轮只本地跑 node/grep/vm/独立静态 + headless Chrome 简化 harness；未部署、未发 studio 请求、未改数据、未改代码（唯一新增本报告）。
- 真机完整 viewer（全部 24 defer 模块加载顺序、对话框实例、深色主题切换、DevTools force-state、截图）留部署后盲验。

## 6. 设计已声明边界（原样带出，不阻塞；非新 finding）

- **CSS 顺序依赖**：glass 的 style 是运行期 append 到 head 尾（base style 之后）；未来若某模块在其后 append 更高特异度 .bpv-card 背景才可能盖掉玻璃。当前 grep 无模块写 .bpv-card 的 background（只有子卡 .bpv-f-card 等）；设计 §5.1 已列。
- **`--at-surface-soft` 漂移未改**：浅色公式与参考不同（bg-module-platform 82% vs ref bg-base 62%，13 消费点）。v1 有意保留，不改（设计 §0.3 / §2.4 / §5.4）。
- **focus 环 48% 比参考输入 16% 重**：设计意图（用上 --at-border-focus）；浅/深视觉各看一次留盲验（§5.5）。
- **hover/focus-visible 需 Force state 或键盘 Tab**（CLI headless 没有强制伪类）→ live 验证留 DevTools 盲验（§5.6）；本轮只有规则/静态面。
- 不搬 hero ::after 圆光、不加入场动画、不改按钮/输入 padding/min-height/布局、不动 canvas W 域（--skin-* / .bpc / #stage / #wires / #viewport）；--at-radius-card 18 只影响 .bpv-card / #empty / .bpv-switcher 3 消费点（设计 §5.3/§5.7）。
- 无新增 blocker/中/高/低 finding（t117 review PASS 无 findings）。未部署 → 真机全模块顺序/多 dialog/深浅截图留验证轮。

## 7. 判定

**PASS（机械面）** — p7/glass（尖 df075b0，基线 59e6ec2=v38）：node --check / 内联编译全过；纯新增 3 档 + 本报告、零共享改动（viewer.html/index.js/client.js diff 0 行）；CSS 与设计 §2.2 逐字一致（4271 字符同 sha256），8 个 --at 定义/3 dark 覆盖/无 W 域/无 !important；资源纪律禁词全 0（addEventListener 0、BpvHost 0，createElement 1、textContent 1）；Y1–Y5 机械面构件齐；独立静态 47/47 PASS + writer glass-smoke 40 assertions PASS + Chrome computed 简化 harness 通过（卡 blur/saturate/18px/hero gradient/backdrop blur；浅深切换；移除 style 回 v38 基线）。**t117 review PASS + 本机械 PASS → 可进合并流程**；并入部署后按设计 §4 做真机盲验。

（本轮只本地跑 node/grep/vm/独立静态 + headless Chrome 简化 harness；未部署、未发 studio 请求、未改数据、未改代码——唯一新增本报告。）
