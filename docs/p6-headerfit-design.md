# P5·V 窄屏 header 适配设计 —— viewer-headerfit.js（F-N5-360）

- 依据：`docs/blueprint-parity-modules-w5.md`:11（V 窄屏 header：360px 溢出 → CSS 注入窄屏 wrap/紧凑，不动 viewer.html）、`:14`（v37 挂载点）；`docs/p3-guide-verify.md`:89-94（F-N5-360 原文）。`blueprint-feature-parity.md` 未单列该项，来自 F-N5-360 / Wave5。
- 基线：master `b6a5143` = v37；branch `p6/headerfit`；worktree `C:\M_Date\ForFun\Blueprint-Sidebar-p6-headerfit`。本轮只交付 `docs/p6-headerfit-design.md`。
- 取证 = v37 `viewer.html`（1756 行，含 v37 挂载）+ 当前全部 header 注入模块 + **设计期真 Chrome 实测**（§1.3；只读静态服，不改现场/不发业务请求）。

## 0. 一页结论

| 项 | 定案 |
|---|---|
| 模块 | 纯新增 `assets/viewer-headerfit.js`（IIFE，`window.BpvHeaderFit = { version:1, active(), refresh() }`）；v37 挂载点 `viewer.html:122` 已备（defer，404 静默）；**零共享改动**（viewer.html 不动）。 |
| 断点 | `@media (max-width: 640px)`。**不是 430**：实测 v37 @609 加一个普通项目名 `测试项目` 后 scrollWidth 已 **615>609**（空项目也 99.75 挤压）；609 在验收线里必须也进紧凑规则（§1.3/§2.1）。641px+ 规则不命中（宽屏原样）。 |
| 规则（全在 media 内） | `header{flex-wrap:wrap; gap:4px 6px; padding:4px 6px}` → 换行；`header button{white-space:nowrap;padding:3px 8px;font-size:11.5px;gap:4px;min-height:26px}`、`header select{... max-width:150px}` → 不折字、紧凑；`header button.bpv-guide-open{width:26px;min-width:26px;height:26px;padding:0}`；`#status{flex:1 1 100%;margin-left:0;max-width:100%}` + `#status:empty{display:none}`（有状态才占一行）；`#viewport{top:var(--bpv-hf-top,37px)}`。 |
| 为什么还要一点 JS | wrap 会让 header 变高（实测 65.78–119.36px），而 `#viewport` 现状写死 `top:37px`（viewer.html:151）→ 会盖住画布。模块用 **1 个 ResizeObserver** 把 header 实测高度（`Math.ceil(rect.height)`）写进 `document.documentElement.style['--bpv-hf-top']`，窄屏 `#viewport` 跟着 header 底走（实测 gap 0.03–0.83px，≥0）。 |
| 不破坏 609 | 609 走 media 后：12 个 header 控件（11 button + #proj）全部在视口内、center hit-test 12/12、文字/aria-label/顺序/DOM 全保留（不隐藏文字、不改 icon-only），scrollWidth=clientWidth=609；从「99.75 挤压/带普通项目名 615 溢出/顶栏压画布」变为「65.78 两行或 88.97 压力三行、viewport 紧贴 header 底」。**不是像素不变**（原 609 本就在空项目下挤成 99.75，并非健康基线）。 |
| 验收 | V1–V5 见 §3（360 / 420 / 609 三档 scrollWidth<=clientWidth、书钮 rect 在视口内、全控件 hit、viewport 不重叠、宽屏/共享面/资源）。 |
| 不做 | 不改 viewer.html；不改各按钮的文案/事件/显示条件；不加新按钮/不加图标库；不处理 641px+ 的极长项目名压力边界（§4）；不碰 dialog 内容。 |

## 1. 现状度量（v37 b6a5143）

### 1.1 header CSS（viewer.html v37 现有）

- `viewer.html:129-131`：`header { display:flex; gap:8px; align-items:center; padding:6px 10px; background:…; border-bottom… }` —— **没有 flex-wrap**，默认 `nowrap`；也没有 overflow 处理。
- `:132-137`：`header button { display:inline-flex; … gap:5px; border…; border-radius:pill; font-size:12px; font-weight:600; min-height:28px; padding:4px 12px; … }` —— **没有 white-space:nowrap**、没有 flex:none → 中文在钮里可逐字断行。
- `:142-145`：`header select { min-height:28px; max-width:190px; … padding:4px 8px; … }`。
- `:149-150`：`#status { margin-left:auto; font-size:12px; max-width:45%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap }`。
- `:151`：`#viewport { position:absolute; top:37px; left:0; right:0; bottom:0; overflow:hidden; … }` —— **top 写死 37px**，header 一高就会压到画布。

### 1.2 v37 header 的 12 个控件（实测 DOM 顺序）

原 DOM（`viewer.html:309-319`）：`<header>` 直接子：`select#proj`（:310）、`button#fit`（:311）、`#reload`（:312）、`#create`（:313）、`#addnode`（:314）、`#say`（:315）、`#setmodel`（:316）、`#inbox`（:317）、`span#status`（:318）。随后 defer 模块在运行时注入 4 个钮：

| 序（实测后） | 元素 | 文本/尺寸 | 来自（v37） |
|---|---|---|---|
| 1 | `select#proj` | 项目下拉，max-width:190 | viewer.html:310 |
| 2 | `button#bpv-switcher-entry` | 「项目列表」 | viewer-switcher.js:481-490（insertBefore proj.nextSibling，即 proj 后） |
| 3-9 | `#fit #reload #create #addnode #say #setmodel #inbox` | 适配/刷新/新建项目/加节点/对节点说/设档位/收件箱 | viewer.html:311-317 |
| 10 | `button#bpv-slot-entry` | 「插槽」 | viewer-slot.js:638-656（`insertBefore(inbox.nextSibling)`，落在 inbox 后） |
| 11 | `button#bpv-direction` | svg 16 + `span` 横排/竖排（宽 ~59-61） | viewer-direction.js:78-107（insertBefore #status） |
| 12 | `button#bpv-guide-open` | 只有 svg，30×28、flex:none | viewer-guide.js:106-123 / :70（insertBefore #status） |
| 13 | `span#status` | `margin-left:auto`，max-width:45% | viewer.html:318 |

实际注入后顺序（实测）：`proj, bpv-switcher-entry, fit, reload, create, addnode, say, setmodel, inbox, bpv-slot-entry, bpv-direction, bpv-guide-open, status`。脚本挂载顺序见 viewer.html:102-122（headerfit 最后 :122）。**共 12 个可交互控件（11 button + 1 select）+ 1 个 status**。

### 1.3 设计期真 Chrome 实测（基线 F-N5-360 的 v37 复现）

**方法**：起本地 HTTP 静态服（`/` 返回本 worktree 的 `viewer.html`，`/blueprint-view/assets/<名>` 返回本 worktree assets，`/blueprint-view/api/projects` 返回空列表），Chrome headless + CDP `Emulation.setDeviceMetricsOverride` 逐档设宽、等 250ms 后读 `header.scrollWidth/clientWidth/rect`、各子 rect、`document.documentElement.scrollWidth`, `body.scrollWidth`，以及 `elementFromPoint(中心)` 命中；`canvas.js` 未服（MirrorRender 缺 → 初始 status 有「canvas 包未就绪」提示，**量前清空 status** 以近实况；另造「测试项目」#proj 选项 + 长名/长状态压力）。不部署、不请求业务接口、不改文件。

**基线（未注入任何规则）**：

| 宽 | 情境 | header scrollW / clientW | headerH | 结论 |
|---|---|---|---|---|
| 360 | 空项目下拉、status 空 | **567 / 360** ✗ | 99.75 | 比 v35 F-N5-360 的 408 更糟（+插槽/方向/项目列表）；书钮 rect x 537–567 落在 360 外，不可见不可点 |
| 420 | 同上 | **567 / 420** ✗ | 99.75 | 溢出 |
| 609 | 同上 | 609 / 609（贴边） | 99.75 | 只「贴边不溢出」：11 钮全被压到 38–59px 宽、文字折 2–3 行（高 48–87）、status 被挤 0 宽；同时 #viewport top 仍 37 → 顶栏压画布 |
| 609 | `#proj` 选普通项目 `测试项目`（86px），status 空 | **615 / 609** ✗ | 99.75 | v37 @609 现状已溢出（书钮 x 585–615，右端出界） |
| 609 | 压力：`#proj` 长名 190px + 长 status | **719 / 609** ✗ | 99.75 | 现状边界（只记，不作为 V 必过线；见 §4） |

其它实测：`html overflow-x:hidden` → `document.documentElement.scrollWidth` 常报 =innerW（360/609），**不能拿文档级 scroll 当通过**；要看 `header.scrollWidth<=header.clientWidth` 且 `body.scrollWidth`（基线=header 宽）。

## 2. 方案（assets/viewer-headerfit.js）

### 2.1 断点：640px（数据驱动；不是 430）

- 目标线原话是「窄视口（<= ~430px）下 header 不溢出」；但 v37 比 v35 多 3 钮（switcher/slot/direction）后，**实 measure 显示 609 @ 正常项目名 615>609**（空项目也 99.75 挤压）——609 本身已不是健康现状，不能把 609 当不动点。V1–V3 要求 360/420/609 都 `scrollWidth<=clientWidth`，所以 media 必须覆盖 609。
- 取 **640px** = 实测普通项目名溢出阈值 615 + 25px 余量（也覆盖 430/420/360 与 400/320 等）。`@media (max-width: 640px)` 在 641px 起不命中；宽屏规则零变化。
- 前测另试过 600px：它在 609 上不命中，609 仍 615>609 ✗ → 放弃。

### 2.2 注入 CSS（一个 `<style id="bpv-headerfit-style">`）

```css
@media (max-width: 640px) {
  header { flex-wrap: wrap; gap: 4px 6px; padding: 4px 6px; align-items: center; }
  header button { white-space: nowrap; padding: 3px 8px; font-size: 11.5px; gap: 4px; min-height: 26px; }
  header button.bpv-guide-open { width: 26px; min-width: 26px; height: 26px; padding: 0; }
  header select { min-height: 26px; font-size: 11.5px; padding: 3px 6px; max-width: 150px; }
  #status { flex: 1 1 100%; margin-left: 0; max-width: 100%; }
  #status:empty { display: none; }
  #viewport { top: var(--bpv-hf-top, 37px); }
}
```

- 说明：① `flex-wrap:wrap` = 最直接的不溢出（横排不够→换行），不隐藏任何按钮/文字；② `white-space:nowrap` 止住中文逐字折行，按钮高度统一 26.4；③ 紧 gap/padding/font-size 只缩间距与字，不改文案；④ `header button.bpv-guide-open` 选择器与 viewer-guide.js:70 **同特异度、后注入后赢**（实测 30×28→26×26），只把 icon-only 书钮缩一点；⑤ `#proj` 在窄屏 max-width 150（防超长项目名）；⑥ `#status` 空时 `display:none` 不占行；非空时独占最后一行（nowrap+ellipsis 照旧），高度由 ResizeObserver 同步；⑦ 任何将来新加的 header 按钮（Wave5 的 S/T/U 等）都是 `header button`，自动继承紧凑规则并自动换行。
- 没有用 `icon-only` / 隐藏文字 / `overflow-x:auto`：实测换行+紧凑已够（360 12 控件全在视口内、书钮 307–333）；避免破坏可读性/无障碍名（书钮原有 aria-label=使用说明 保留）。

### 2.3 JS：把 #viewport 顶边跟着 header 实际高度（必要的小非 CSS 部分）

`#viewport { top:37px }` 是 viewer.html:151 写死；media 里 wrap 后 header 实际 65.78–119.36px，不调 top 会盖住画布。模块用**一个 ResizeObserver(header)**：

```js
function 同步() {
  if (!header) return;
  var h = Math.ceil(header.getBoundingClientRect().height);
  document.documentElement.style.setProperty('--bpv-hf-top', Math.max(0, h) + 'px');
}
```

- 初始化顺序：`header=document.querySelector('header')` → 注 style → 同步()（首帧就设好 var，避免 37px 闪一帧）→ `new ResizeObserver(同步).observe(header)`；无 ResizeObserver 时退回 `window.addEventListener('resize', 同步)`（仅回退）。
- 用 `Math.ceil(...height)` 而非原小数：实测 609/420/360 → 66/66/66（header bottom 65.78，gap 0.22）；360 带普通项目名→97（bottom 96.17，gap 0.83）；压力 609→89、360→120（gap 0.03/0.64）→ `#viewport.bottom` 永不与 header 重叠（`vp.top >= header.bottom`）。
- 该 var 只在 ≤640 的 `#viewport` 规则里被消费；641+ 虽也会被 set（比如 100），CSS 不读它，宽屏原样。
- 无 BpvHost / 无 fetch / 无定时器：这是纯布局模块，不依赖任何数据（BpvHost 缺席照样工作）。不订阅 bpv-frame（无状态数据）。

### 2.4 公共面 / 幂等 / 资源

- `window.BpvHeaderFit = { version: 1, active: function(){ return matchMedia('(max-width:640px)').matches; }, refresh: 同步 }`；`active()` 用与 CSS 同一断点（方便验证）。
- IIFE 最先 `if (window.BpvHeaderFit) return;`；style id `bpv-headerfit-style` 已存在不重复注；header 找不到→ warn 后返回（不抛）。
- 资源：1×style、1×ResizeObserver（fallback 才 1×window resize 监听）、0×fetch/timer/EventSource/MutationObserver；无 DOM 追加/改类/隐藏文字；只设置 documentElement 的一个 CSS 变量。
- `pagehide` 可选：`{once:true}` disconnect observer。

### 2.5 设计期原型实测（把 §2.2+§2.3 原样注入当前 v37 Chrome harness）

| 宽 | 情境 | header scrollW/clientW | headerH | #viewport.top / header bottom | 12 控件 inside / hit | 书钮 rect（空项目态） |
|---|---|---|---|---|---|---|
| 609 | 空项目、status 空 | **609 / 609** ✓ | 65.78 | 66 / 65.78 ✓ | 12 / 12 | 73–99（26×26） |
| 420 | 同上 | **420 / 420** ✓ | 65.78 | 66 / 65.78 ✓ | 12 / 12 | 237–263 |
| 360 | 同上 | **360 / 360** ✓ | 65.78 | 66 / 65.78 ✓ | 12 / 12 | 307–333 |
| 609 | `#proj`=测试项目（86） | 609 / 609 ✓ | 65.78 | 66 / 65.78 ✓ | 12 / 12 | — |
| 420 | 同上 | 420 / 420 ✓ | 65.78 | 66 / 65.78 ✓ | 12 / 12 | — |
| 360 | 同上 | 360 / 360 ✓ | 96.17 | 97 / 96.17 ✓ | 12 / 12 | — |
| 609 | 压力：proj 长名→150（窄屏 cap）+ 长 status | 609 / 609 ✓ | 88.97 | 89 / 88.97 ✓ | 12 / 12 | — |
| 360 | 同上压力 | 360 / 360 ✓ | 119.36 | 120 / 119.36 ✓ | 12 / 12 | — |
| 320 | 空项目（额外） | 320 / 320 ✓ | 96.17 | 97 / 96.17 ✓ | 12 / 12 | — |

结论：候选规则在三档（及 400/320/压力）全部 `scrollWidth<=clientWidth`、`docSW==innerW`、`bodySW<=innerW`、12 个可交互控件 rect 全在视口内且 `elementFromPoint(中心)` 命中自身（12/12，无 bad）；书钮在 3 档空项目态分别 73–99 / 237–263 / 307–333，全 ≤ 视口宽。

## 3. 验收 V1–V5（预注册冻结；跑后不按结果改口径）

在 **v37 实际 viewer harness（全部模块加载、header 实测 12 控件；Chrome headless CDP，innerHeight 760，DSF1）** 逐档 `Emulation.setDeviceMetricsOverride`：

| # | 判据 | PASS 线（数值为实现候选预期，可 ±1px 取整） |
|---|---|---|
| **V1** | 360 核心：不溢出+书钮在视口 | width=360、#status 空、#proj 空（或 `测试项目`）：`header.scrollWidth <= header.clientWidth`（预期 360=360），`document.documentElement.scrollWidth<=360`，`body.scrollWidth<=360`；`#bpv-guide-open` rect 左>=0 且 right<=360（空项目预期 307–333，26×26），aria-label「使用说明」仍在；`#viewport.top>=header.bottom`（预期 66>=65.78 或 97>=96.17）。 |
| **V2** | 420 同 V1 | width=420 同组断言：scrollW=clientW=420，bodySW<=420，书钮 rect 在 [0,420]（空项目预期 237–263），vp.top>=header.bottom（66>=65.78）；不查「高不增」（下一条）。 |
| **V3** | 609 不破坏（且现状已溢出必须一起修） | `#proj` 选普通项目 `测试项目`、status 空：改前 `headerScrollW=615>609`（基线）；改后 **scrollW=clientW=609**，`bodySW<=609`，headerH 预期 65.78（2 行；空项目/压力 88.97），书钮及所有 12 控件 rect 在 [0,609]；`#viewport.top>=header.bottom`（66>=65.78）；**所有 12 控件 presence、aria-label、文本、DOM 顺序不变**（不隐藏/不 icon-only）。 |
| **V4** | 三档控件可点且不遮 | 360/420/609（及 320/400 附加）每档：header 内 `button,select` 全数（12）= 全部 `getBoundingClientRect()` left>=0 且 right<=innerWidth 且 top>=0 且 bottom<=innerHeight；每个中心 `document.elementFromPoint(cx,cy)` === 自身或其后代（12/12，bad=[]）；`#bpv-guide-open` 可点开 dialog（真实 click 后 `dialog.bpv-guide` open，Esc 可关）；status 非空时 `#status` 无横向溢出（整行 / ellipsis）；Tab 顺序与原 DOM 一致。 |
| **V5** | 宽屏/共享面/资源/幂等 | ① 641px+（如 800）媒体查询不命中：注释「原 header CSS 与断点外无新增规则」，无 scroll 回归（按 @media 语义静态）。② `git diff --name-status b6a5143..HEAD` 只 `A assets/viewer-headerfit.js`（+本档）；viewer.html/index.js/client.js/既有 assets 零 diff；`viewer.html:122` 挂载行原样；`window.BpvHeaderFit.version===1`。③ 剥注释 grep：0 setInterval/setTimeout/requestAnimationFrame/EventSource/WebSocket/MutationObserver/fetch；仅 1×style#bpv-headerfit-style、1×ResizeObserver；双载 `if (window.BpvHeaderFit) return` 后仍 1 style/1 observer。④ `node --check assets/viewer-headerfit.js` exit 0。 |

**V 的测量口径**：`header.scrollWidth<=header.clientWidth` 是主判；`document.documentElement.scrollWidth` 在 html overflow-x:hidden 下会恒等于 innerW，不作为唯一依据（F-N5-360 的教训）；`body.scrollWidth` 也要量；用 `#status` 空 + `#proj` 空/`测试项目` 两种状态各量一遍（609 必须带 `测试项目`，否则基线 609 的 615 溢出不复现）。

## 4. 边界 / 未做 / 残风险（如实）

- **不逐像素保持 609**：v37 @609 未加规则就有 99.75 挤压（空 #proj 也如此）+ 普通项目名 615 溢出；本设计把它变成 65.78（空/普通）或 88.97（压力）两/三行紧凑布局。「不破坏」按 V3/V4 的可用性线判；若队长要「609 必须 42px 原样一字不动」则和 V3 的 `scrollWidth<=clientWidth` 不可兼得（原状态已溢出）。
- **641–720 压力边界**：media 只到 640；641+ 维持原 CSS（普通名/空状态一般可过；190px 长名+长 status 在 609 基线实测 719，在 641–718 可能仍溢）。不在 V1–V5 必过线；若要全宽度域余量，把 `640` 常量改 `720`（同一套规则，实测压力在 609/420/360 都过）即可，不改其它。
- **300 以下**（320 已测：3 行 96.17、12/12 hit）不在范围；<300 可能继续折行但 flex-wrap 不会横向溢出（一般成立）。
- **缩放/浏览器字号 200%** 等未测；仍用 flex-wrap，理论上只多折行。
- **不改** header 的 DOM/文案/事件/图标；不隐藏文字、不做 icon-only（所以无障碍名、可读性、现有 e2e 选择器 `#bpv-guide-open` / `#bpv-switcher-entry` 等全部不动）。不新增共享文件改动；不动 `viewer-guide.js:70` 的 30×28 原规则（只在窄屏用同特异度后注入覆盖到 26×26）。
- **ResizeObserver** 是全模块唯一的非声明式东西：只为把 `#viewport.top` 跟 header 实际高度；若要求纯 CSS no JS，可退为固定 `top` 猜测值（不推荐，字体/行数变化会错位）。

## 5. 落地清单

- 实现新增 `assets/viewer-headerfit.js`（`window.BpvHeaderFit` v1）：单 style（§2.2 规则整段，含断点 640）、`ResizeObserver` 同步 `--bpv-hf-top`、matchMedia active()、幂等、无 BpvHost 依赖。
- 不改 viewer.html/index.js/client.js/package.json/其它 assets。
- 自验：`node --check assets/viewer-headerfit.js` ×2；`git diff --stat` 只 +1 asset；静态 grep（1 style id、0 timer/fetch/MutationObserver、media 文本内容）；随后 review + executor 按 §3 V1–V5 在真 Chrome harness 实测（含 V4 hit-test、V3 609 带测试项目）。
- 数据/业务：无调用、无写。
