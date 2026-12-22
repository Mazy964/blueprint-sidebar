# K3 卡片模板变体系统排查：结构假设全清单与统一修法（Blueprint-Sidebar viewer）

- 日期：2026-12-22 · 排查人：Kimi K3（k3-cardvariants，只读，未改码未提交）
- 触发：W14 卡片圆角落地后 N1/N5（haskn 砖）仍方角；p15/cardradius2 @ 35f477a 补 `band:has(+ .nknot)`，reviewer 指出它只认紧邻 nknot——band 与 nknot 之间夹 nsubs 等可选件时又漏。用户要求：**把这类「依赖模板结构的写法」系统性排查一遍，统一处理**。
- 上游源码：`@wbohui123/blueprint-canvas/client.js`（C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-canvas\client.js），下文 `client.js:行号`；内嵌 canvas.css 行号与 docs/k3-card-ui-review.md 的 `canvas:行号` 同一口径。
- 我方：assets/viewer-cardskin.js（master fa49fdf = W14 版；p15 分支 35f477a = +2 条 has(+nknot)）。
- viewer 渲染参数（viewer.html:473）：`节点样式:'顶栏右签'`、`子树折叠:true`、传 `排布`（viewer.html:515-520）⇒ 宿主存在 ⇒ **不画 .ngbrick 镜像**（client.js:1029 continue）、`是台树` 恒 true（client.js:570，框们=[] 也是数组）、nknot 一律走砖内 haskn 路径（viewer 与排台树都不产 `分叉结`，client.js:767/1000-1002）；不传 `节点侧栏`（client.js:183）⇒ 无侧栏子件。

---

## 1. .nbrick 子元素变体空间（全部 file:line 取证）

拼装只有一条路径：inner 字符串（client.js:853-946）→ `砖.innerHTML = inner`（:947）→ 之后再 appendChild（侧栏 :948-953、nknot :1004-1006）。**子元素顺序是固定的**，可变的只是每件在不在：

| # | 子元素 | 出现条件（证据） | 定位 | 占砖体高度？ |
|---|--------|------------------|------|--------------|
| 1 | `.xtag` (span) | 外部带‖n.sub（client.js:853-854，二选一最多一个） | absolute top:-9 right:8（canvas:206） | 否（探出砖顶） |
| 2 | `.node-root-spine` (span) | 座‖项目根（client.js:855-856） | absolute left:0；nhead/nseat 满高（canvas:654-658 + 737-738 + 811-812） | 否（盖左缘） |
| 3 | `.bhead` (div) | **恒有**（空位除外，client.js:857-859；空位 inner='' :946） | 流内 | 是 |
| 4 | `.band` × N (div) | 主带们(n)=带们 filter !sub（client.js:393 + 循环 :862-919）；N 可为 0（BH 的 `\|\| BANDH` 兜底，client.js:441）；N>1 → .multi（client.js:797） | 流内 | 是 |
| 5 | `.nplugins` (div) | !是树卡 && !项目根 && !小头 && !空位 && (插件们‖专家们)（client.js:435-439,920） | 流内，bg #fff 满宽（canvas:984） | 是 |
| 6 | `.nsubs` (div) | sub带们.length>0（client.js:394,922-926；是sub带=种类==='sub' :392） | **absolute top:calc(100%+1px) left:24**（canvas:839）——挂在砖外下方 | **否** |
| 7 | `.bfoot` (div) | n.拍子.length>0（client.js:430 FH + 927；拍子轨定义 :260-264） | 流内满宽（canvas:110-111） | 是 |
| 8 | `.node-seat-extension` (div) | 座=rootSeat（client.js:376,928-944） | 流内，**margin-left:26 让出 spine**，bg --seat-bed（canvas:776-779） | 是 |
| 9 | 侧栏（宿主 `侧.建()`） | viewer 不传节点侧栏 ⇒ 不出现（client.js:948-953） | absolute right:0 | 否 |
| 10 | `.nknot` (div) | 子树折叠 && !是Blueprint && 真孩子>0 && 无宿主分叉结（client.js:977,1000-1006）——**viewer 恒走 haskn 砖内路径** | absolute right:0 满高宽 20（canvas:465-468）；haskn=padding-right:20（canvas:464） | 否（盖右缘） |

### 1.1 共存/互斥约束（决定哪些组合可能）

- `nknot` ⇒ !是Blueprint（client.js:977）⇒ **与 spine / seat-extension 互斥**（后两者都要求 项目根=是Blueprint，client.js:364/376/855/928）；项目根也被 有插件条 排除（client.js:435）⇒ 根卡 = {spine, bhead, band(摘要), seat-ext?, bfoot?}。
- `nsubs`（队员条）与 `nknot`（真孩子折叠柄）**可共存**——带队的卡下面挂队员条、右侧同时有折叠柄，DOM = `bhead band nsubs nknot`。这正是 reviewer 指出 `:has(+ .nknot)` 会漏的情形，且**它在真实数据里完全合法**（subs 与 children 是两个独立数据源，client.js:393-394 vs :477）。
- `bfoot` 与 `nsubs` 可共存（顺序 band→nsubs→bfoot，canvas:964 的 `+.nsubs+.bfoot` 就是为它写的）；`bfoot` 与 `seat-ext` 理论可共存（Blueprint 根卡有三段拍子，client.js:257-259 注释）。
- `xtag` 卡（外部 run/SUB）可与 nknot/nsubs/bfoot 任意组合；xtag/spine 在 bhead **之前**（client.js:853-856）⇒ `.bhead + .band` 相邻性不受它们影响（见 §3-R2）。
- 空位卡（n.空位）：inner=''（client.js:946），砖只剩外框——所有内件规则空转，无害。
- N=0 主带（全是 sub 带）：bhead 后直接 nsubs——band 系规则空转，无害。

### 1.2 变体矩阵（band 之后的「尾段」是本族 bug 的战场）

末带之后可能出现的后缀序列（顺序固定 5→6→7→8→10；viewer 无 9）：

| 变体 | 尾段序列 | 末带贴砖体底缘？ | 底左角属于谁 | 底右角属于谁 |
|------|----------|------------------|--------------|--------------|
| V1 光卡 | （无） | 是 | 末带 .rail/.node-status-mark | 砖自身背景（txt 无背景） |
| V2 haskn | nknot | **是**（nknot 绝对定位不撑高） | 末带 rail/mark | nknot（满高盖右缘） |
| V3 nsubs | nsubs | **是**（nsubs 挂在 100%+1，left:24 让出左角） | 末带 rail/mark | 砖自身 |
| V4 nsubs+nknot | nsubs nknot | **是** | 末带 rail/mark | nknot |
| V5 bfoot | bfoot | 否（bfoot 接管） | bfoot（mark::after 下延盖其左端，canvas:964-967） | bfoot |
| V6 nsubs+bfoot | nsubs bfoot | 否 | bfoot / mark::after | bfoot |
| V7 nplugins | nplugins | 否 | **nplugins（满宽 bg #fff）** | **nplugins** |
| V8 nplugins+bfoot | nplugins bfoot | 否 | bfoot（canvas:964 不画 ::after——见 §4-U1） | bfoot |
| V9 seat-ext | seat-extension | 否（座卡无 nknot/nplugins） | **spine 系**（nseat=seat-spine-name） | **seat-extension** |
| V10 多带 multi + 以上任意 | … | 同对应行（只末带贴底） | 同 | 同 |

**关键洞察（统一修法的地基）**：nsubs/nknot/xtag/spine/侧栏全是 absolute——**它们不改变「砖体底缘在哪」**。末带是否贴底，只取决于有没有**流内尾件**（nplugins / bfoot / seat-extension）跟在 band 后面。用「存在性 + 一般兄弟 `~`」表达，与具体是哪种绝对定位件、夹几件完全无关。

---

## 2. 我方 CSS 结构假设逐条审查（assets 全量）

先给结论：**位置/相邻假设只存在于 viewer-cardskin.js 一个文件**；其余模块全部走类名/属性/自有 .bpv-* DOM，无结构假设（证据：viewer-cardbuttons.js 全用 `button.node-toggle` 等类名 + `.nbrick > .bhead` 恒定直子；viewer-glass.js / viewer-hero.js 只碰 .bpv-*；viewer-inbox.js:44 用 `.nbrick[data-brick=…]` 属性锚点；viewer-escstop.js:55/62/64 用 `.nbrick.sel[data-brick]` / `.band[aria-pressed]` + closest；viewer-nav.js:67-71 `.band[data-node]` + closest；viewer-dagpolish.js:19-43 `.band .node-tree-status` 类名后代；viewer-convo.js:263 / viewer-drag.js:79,221 / viewer-addplus.js:76 / viewer-extrun.js:66 / viewer-planreview.js:206 全部 `[data-brick]` 属性）。

### 2.1 viewer-cardskin.js 逐条（master fa49fdf + p15 35f477a）

| # | 规则（selector 要点） | 结构假设 | 漏掉哪些变体 |
|---|----------------------|----------|--------------|
| R1 | `.nbrick > .band:last-child > .rail` BL 圆角 | band 是最后一个子元素 | **V2/V3/V4/V7/V9 全漏**：后跟 nknot（N1/N5 事故）、nsubs、nsubs+nknot、nplugins、seat-ext 时都不命中。bfoot 系（V5/V6/V8）不命中是**对的**（bfoot 接管底角）。 |
| R2 | `.bhead + .band > .node-status-mark::before` TL | bhead 与首带相邻 | **稳**。xtag/spine 是 span 且在 bhead 之前（client.js:853-856），bhead 之后紧接首带（:859→862）。唯一失效情形是 N=0 主带——此时无 mark，空转无害。与 canvas:958 同口径。 |
| R3 | `.band:has(+.bfoot, +.nsubs+.bfoot) > .node-status-mark::after` BL | bfoot 与末带相邻（至多隔一个 nsubs） | 照抄 canvas:964 的假设。漏 V8（band+nplugins+bfoot）及未来任何新插入件。特殊：此时 canvas 自己也不画 ::after ⇒ 我们的半径空转，**与上游一致的漏**（见 §4-U1，属上游缺陷不属我们）。 |
| R4 | `.nbrick > .band:last-child > .node-status-mark` BL | 同 R1 | 同 R1：V2/V3/V4/V7/V9 全漏。 |
| R5 | `.nbrick > .nknot` 右两角 | 无（nknot 恒满高贴右，canvas:465-468） | **稳**。 |
| R6 | `.nbrick > .xtag` pill | 无（绝对定位，canvas:206） | **稳**。 |
| R7 | `.bhead .btype` chip | 无（类名后代） | **稳**。 |
| R8a | `.nbrick > .bhead` TL/TR | bhead 恒为直子 | **稳**（client.js:857；空位卡无 bhead 空转）。 |
| R8b | `.nbrick > .bfoot` BL/BR（无条件） | bfoot 恒贴底 | 漏守卫：V9+bfoot（seat-ext 跟在后面）时 bfoot 不贴底，BR 圆角会在 bfoot/seat-ext 接缝右端切出小缺口（BL 被满高 spine 盖住反而不可见）。根卡+拍子才触发，罕见但合法（client.js:257-259）。 |
| R9 | `.nbrick::before` 卡影 / hover 影 | 无（inset:0 + radius:inherit） | **稳**。 |
| R10 | o-ask/o-stop 状态环 | 无（砖自身 box-shadow + 类名排除表） | **稳**。 |
| R11（p15 新增） | `.band:has(+ .nknot) > .rail` BL | nknot 紧邻末带 | **V4 漏**（band+nsubs+nknot）；V3（仅 nsubs 无 nknot）也仍漏——R11 只补了 N1/N5 那一个形态。 |
| R12（p15 新增） | `.band:has(+ . nknot) > .node-status-mark` BL | 同 R11 | 同 R11。 |

### 2.2 从未覆盖的贴角件（W14 与 p15 都没写，不是回归是漏项）

- **M1 根卡 spine 左两角**：viewer 的根卡是 nhead 小头（spine 满高、ink 底，canvas:654-658+811-812），若有 rootSeat 则 nseat（spine>.rail 顶段状态色 canvas:745、seat-spine-name 底段深底 canvas:741-743）。spine 盖在 bhead 圆角之上 ⇒ **根卡左上/左下角至今仍是方角**（W14 验收只测了 nbrick/bhead/rail/mark/nknot 的 computed 值，没测 spine 这层覆盖关系）。
- **M2 seat-extension 底右角**：流内满宽至右缘、bg --seat-bed（canvas:776-779），座卡底右角方。
- **M3 nplugins 作尾件时底两角**：满宽 bg #fff 流内（canvas:984），viewer 里 !是树卡 的卡（种类≠'node'）带插件/专家时触发。
- **M4 = R1/R4/R11 的 V3 子集单列**：「有队员条但没孩子」的卡（band+nsubs 结尾）——队员场景常见，p15 也没补到。
- **M5（低优先）**：`.ngbrick` 只在排台树抛错退回自动排版时出现（viewer.html:513-520 兜底 ⇒ 宿主=undefined ⇒ client.js:1029 不 continue）；其 `.goal` 无底角半径，hover 底色（canvas:264-267）会在底两角露方。viewer 正常路径不画 ngbrick。

---

## 3. 统一修法：与模板变体无关的选择器契约

### 3.1 契约（一句话版）

> **「贴底」一律用否定式存在判断：`:not(:has(~ <流内尾件>))`；绝对定位件（nsubs/nknot/xtag/spine/侧栏）永远不进判据。「末带」用 `:not(:has(~ .band))`（没有更后的 band 兄弟）而不是 `:last-child`。**

理由：顺序固定（§1）、流内尾件全集封闭且只有三种（nplugins/bfoot/seat-extension，client.js:920/927/932）、absolute 件不撑砖高（canvas:839/465/206）。新增任何 absolute 件、任意夹心组合，契约自动正确；只有上游新增**流内尾件**才需要补一个类名——那是语义事件，不是变体爆炸。

### 3.2 统一 patch（替换 R1/R3/R4/R11/R12 五条 → 三条；新增 M1-M3 守卫）

```css
/* K3 统一契约（supersede W14 ②③ + W15·R2 两条 has(+nknot)）：
   底左角 = 末带 ∧ 无流内尾件（bfoot/nplugins/seat-extension 任一在后）。
   nsubs(挂在砖外下 canvas:839) 与 nknot(满高贴右 canvas:465) 均 absolute、不撑砖高，一律不测试。
   证据：拼装顺序 client.js:920(nplugins)→922(nsubs)→927(bfoot)→932(seat-ext)→1004(nknot appendChild)。 */
body .bpc :is(#stage, .bpc-stage) .nbrick > .band:not(:has(~ .band), :has(~ .bfoot), :has(~ .nplugins), :has(~ .node-seat-extension)) > .rail {
  border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px);
}
body .bpc :is(#stage, .bpc-stage) .nbrick > .band:not(:has(~ .band), :has(~ .bfoot), :has(~ .nplugins), :has(~ .node-seat-extension)) > .node-status-mark {
  border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px);
}
/* bfoot 在任意距离之后 ⇒ 脊下延段兜底（用 ~ 消除 canvas:964 的紧邻假设；非末带/无 ::after content 时半径空转无害） */
body .bpc :is(#stage, .bpc-stage) .nbrick > .band:not(:has(~ .band)):has(~ .bfoot) > .node-status-mark::after {
  border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px);
}
/* M3：nplugins 作尾件（无 bfoot/seat-ext 在后）自带两底角 */
body .bpc :is(#stage, .bpc-stage) .nbrick > .nplugins:not(:has(~ .bfoot), :has(~ .node-seat-extension)) {
  border-radius: 0 0 calc(var(--at-radius-node, 15px) - 1px) calc(var(--at-radius-node, 15px) - 1px);
}
/* R8b 加守卫：seat-ext 在后时 bfoot 不贴底（client.js:927→932） */
body .bpc :is(#stage, .bpc-stage) .nbrick > .bfoot:not(:has(~ .node-seat-extension)) {
  border-radius: 0 0 calc(var(--at-radius-node, 15px) - 1px) calc(var(--at-radius-node, 15px) - 1px);
}
/* M2：seat-ext 恒贴底右（左缘 margin 让 spine，canvas:776-779） */
body .bpc :is(#stage, .bpc-stage) .nbrick > .node-seat-extension {
  border-bottom-right-radius: calc(var(--at-radius-node, 15px) - 1px);
}
/* M1：根卡 spine 两左角（viewer 恒 nhead；nseat 两段分圆：顶 rail / 底 seat-spine-name） */
body .bpc :is(#stage, .bpc-stage) .nbrick.nhead > .node-root-spine {
  border-radius: calc(var(--at-radius-node, 15px) - 1px) 0 0 calc(var(--at-radius-node, 15px) - 1px);
}
body .bpc :is(#stage, .bpc-stage) .nbrick.nseat > .node-root-spine > .rail {
  border-top-left-radius: calc(var(--at-radius-node, 15px) - 1px);
}
body .bpc :is(#stage, .bpc-stage) .nbrick.nseat .seat-spine-name {
  border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px);
}
```

**删除**：R1（band:last-child>rail）、R3（has(+.bfoot,+.nsubs+.bfoot)）、R4（band:last-child>mark）、R11/R12（p15 两条 has(+nknot)）——全部被前三条覆盖且更宽。
**保留不动**：R2（bhead+band 相邻有拼装证据兜底）、R5 nknot、R6 xtag、R7 btype、R8a bhead、R9/R10。

### 3.3 正确性论证（互斥与完备）

- **末带判定**：band 之间互为 `~` 兄弟 ⇒ `:not(:has(~ .band))` 只命中最后一条带（多带 V10 ✓，单带 ✓）；nsubs 里的 `.band.nsub` 是 `.nsubs` 的子代不是砖的子代，`.nbrick > .band` 的子选择器天然排除（client.js:924）。
- **互斥**：有 bfoot 时所有带都有 `~ .bfoot` ⇒ 本体规则全排除、::after 规则命中末带；无 bfoot 时相反。两规则不会同时给同一个 mark 上下两份圆角。
- **完备**：砖体底缘只可能属于 {末带, nplugins, bfoot, seat-ext}（流内件全集），四种各有一条规则；spine/nknot 覆盖件各有专条；其余角（bhead TL/TR、xtag、mark::before）无条件规则已证稳。
- **早带无副作用**：非末带被 `:has(~ .band)` 排除 ⇒ 带间缝左端不会被圆出缺口。

### 3.4 附带发现（上游缺陷，建议上报 canvas，不在本 patch 内修）

- **U1** canvas:964 `.band:has(+.bfoot,+.nsubs+.bfoot)>.node-status-mark::after` 与 canvas:967 `:has(.band>.node-status-mark)>.bfoot{padding-left}` 口径不一致：band+nplugins+bfoot（V8）时 bfoot 留了脊位但脊没下延（::after 不画）。我们的 ::after 半径规则用 `~` 写法在上游补画的那一天自动就位，当天之前空转无害。
- **U2** canvas:295 `.band:first-of-type{border-top:0}` 是上游自己用「类型」而非「位置」的正面例子（xtag/spine 是 span 不干扰）——本契约 `:not(:has(~ .band))` 是同一思路的完备版。

---

## 4. 变体 × 规则测试矩阵（fixture 清单）

每个 fixture 一棵树数据即可造出（字段对应：带们/带们.种类='sub'/拍子/children/外部/sub/灰/种类）。观察点 = Chrome computed（四角 border-*-radius）+ 放大截图目检四角。

| fixture | 树数据特征 | DOM 尾段 | 验证点 |
|---------|-----------|----------|--------|
| F1 光卡 | 1 带、无孩子无队员 | band | 末带 rail/mark BL=14（V1，现网已对的回归基准） |
| F2 N1/N5 回归 | 1 带 + 真孩子（折叠开） | band nknot | rail/mark BL=14（p15 想修的，统一契约下仍对） |
| F3  reviewer 场景 | 1 带 + 队员条 + 真孩子 | band nsubs nknot | rail/mark BL=14（**p15 漏、契约补**） |
| F4 仅队员 | 1 带 + 队员条、无孩子 | band nsubs | rail/mark BL=14（**master/p15 都漏**） |
| F5 拍子 | 1 带 + 拍子 | band bfoot | 末带 rail/mark 本体 BL=0、mark::after BL=14、bfoot BL/BR=14 |
| F6 队员+拍子 | + 拍子 | band nsubs bfoot | 同 F5（canvas ::after 命中 +nsubs+bfoot） |
| F7 插件尾 | 种类≠'node' + 插件们、无拍子 | band nplugins | nplugins BL/BR=14、末带 rail BL=0 |
| F8 插件+拍子 | + 拍子 | band nplugins bfoot | bfoot 两底角=14；记录 U1 视觉差（脊不下延，上游缺陷） |
| F9 根卡小头 | 项目根、无 rootSeat | spine bhead band | spine TL/BL=14（**M1 新增**）、bhead TL/TR=14 |
| F10 根卡座位 | 项目根 + rootSeat | spine bhead band seat-ext | spine>.rail TL、seat-spine-name BL、seat-ext BR=14（M1/M2） |
| F11 外部/sub 卡 | 外部带‖n.sub | xtag bhead band … | xtag pill 不变、其余按尾段归到对应行 |
| F12 空位卡 | n.空位 | （inner=''） | 砖外框圆角在、无内件、无异常 |
| F13 全 sub 带 | 带们全 种类='sub' | bhead nsubs | 无 band 规则空转、不报错（BH:441 兜底形态） |
| F14 多带 | 2 主带 + 真孩子 | band band nknot | 只末带 BL=14，首带/中带 BL=0（带间缝无缺口） |
| F15（兜底） | 排台树强制抛错 | 自动排版 ⇒ 出 ngbrick | .ngbrick 外框 15、bhead TL/TR=14（M5 顺带目检 .goal 底角，低优先） |

落地建议：把 F1-F14 做成一页 debug fixture（静态树 JSON 直喂 MirrorRender），圆角验收从「computed 抽查」升级为「变体矩阵全绿」——否则下一个新尾件还要再出一次 N1/N5。

---

## 5. 结论

1. 「还有多少这种模式化的」——**5 条现役规则（R1/R3/R4/R11/R12）带位置/紧邻假设，其中 R1/R4 漏 5 类尾段变体、R11/R12 只补了 32 种后缀组合里的 1 种；另有 3 类贴角件（M1 spine / M2 seat-ext / M3 nplugins）从未覆盖**。
2. 统一修法 = 一条否定式契约（§3.1）：`末带 = :not(:has(~ .band))`、`贴底 = :not(:has(~ 流内尾件))`，absolute 件永不进判据。10 条规则换掉 5 条、消灭整个变体维度的枚举，并顺带修掉根卡 spine 方角（M1）这个 W14 验收盲区。
3. p15/cardradius2 @ 35f477a 不建议合并——它的两条 has(+nknot) 被契约的前两条完全覆盖，合并即引入死规则。
