# P7·Z 查：卡片皮肤 code review（p8-cardskin-review）

- 审查对象：p8/cardskin 分支 diff（基线 a4f9bdc=v39 → HEAD 2b54eaa，t125 实现 + t124 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings；1 条 LOW 空白见 §5，1 条设计特异度笔误见 §6）

## 0. 结论一页

t125 实现正确：纯新增 assets/viewer-cardskin.js（30 行，window.BpvCardSkin v1）注入 1 个 style#bpv-cardskin-style，
只加 border-radius + box-shadow，绝不加 overflow:hidden，不动 border/background/transform/hover。覆盖够、不切 .xtag/.nknot、深浅主题走已有 token、无泄漏。
diff 仅 2 文件 +136，viewer.html 未动、零共享改动。

## 1. 设计特异度笔误的修正（对照 design §3.3）——正确

- design §3.2 字面写 `#stage .nbrick`、§3.3 称其 = 0-1-1 < `.nbrick.o-ask`(0-2-0)。这是错的：# 是 ID 权重，`#stage .nbrick` 实为 (1,1,0) > (0,2,0)，
  照抄会把 .o-ask/.o-stop 呼吸环、.o-idle none、.o-gone none、.is-marked/.bpc-lift/.is-add-ghost 的 box-shadow 全压成卡影 → Z2 破坏。
- 实现改用 `:where(#stage) .nbrick`（:where 伪类特异度归零）→ 实为 (0,1,0)：与基类 .nbrick(0,1,0) 同特异度、本 style 晚注入赢；
  状态/修饰类 (0,2,0+) 仍赢 → 呼吸环/压平/标记阴影语义保留。Chrome 实测 run/idle/ask/stop/gone/mark/lift/ghost/goal 全 radius 12px，
  ask/stop ring 保留、idle/gone none、mark/lift/ghost 原阴影保留——**按设计意图 Z2 达成**。
- 属正确修设计笔误（非实现缺陷）；:where() 需 Chromium 88+（DSH Electron 满足）。建议后续设计注记把 §3.3 的 #stage 改 :where(#stage)（writer 已在报告提出）。

## 2. 覆盖 / 特异度 / 不切浮层

- 覆盖：.nbrick/.ngbrick 圆角 radius-md(12px)；.nbrick 卡影 shadow-card；.ngbrick shadow none（灰卡透明不给影，design §3.2 明确）；
  .bhead 顶两角 / .bfoot 底两角 calc(radius-md-1px)（防 nroot 实底方角穿帮，design §1.3）。
- 特异度：见 §1；border（状态色边线）/background（W 的 --skin-surface）/transform/hover 一律不覆盖，状态与主题皮肤不破坏。
- 不切浮层：无 overflow:hidden → .nbrick .xtag（top:-9px 半露）不切；.nknot/.nknot-host 是 #stage 兄弟非砖子，选择器 `:where(#stage) .nbrick` 不匹配它们；
  planreview/inbox/addplus/drag 覆盖物在 #stage 内独立元素，只加 radius 不碰。
- .sel 用 outline，Chrome 下 outline 跟随 border-radius（design §1.1 已取证），无需额外处理。

## 3. 深浅主题 / 无泄漏

- 主题：--at-radius-md（12px，主题无关）与 --at-shadow-card（深浅两套 viewer.html:189/:217）自动适配；不新增 token、不依赖 glass。
- 无泄漏：纯 CSS 注入，1 style（id 幂等）+ window.BpvCardSkin 幂等；零 fetch/timer/Observer/EventSource/WebSocket/innerHTML/addEventListener；createElement 1/textContent 1。

## 4. 非阻断标注（非 findings）

1. design §3.2/§3.3 的特异度算式与字面 CSS（`#stage .nbrick`）自相矛盾；实现按设计意图改 :where(#stage) 修正。建议设计档后续更正（不影响本次 PASS）。
2. 砖约 160–200px 宽，radius-md 12px 偏圆（design §2 已论证取 12 而非 15/18），接受。

## 5. LOW（非阻断，如实记录）

- assets/viewer-cardskin.js:8 存在尾随空白（JS 头注释行尾一个空格），`git diff 2b54eaa^ 2b54eaa --check` 退出码 2。
  纯空白行，不影响语法/功能（node --check exit0）。建议提交卫生收尾时删该尾空（不重开任务）。

## 6. 验证命令

- node --check assets/viewer-cardskin.js → exit 0
- git diff a4f9bdc..HEAD --stat → 2 files（viewer-cardskin.js +30 / p8-cardskin-design.md +106；viewer.html 未动）
- git diff 2b54eaa^ 2b54eaa --check → exit 2（1 条 trailing whitespace，见 §5）
- git status --porcelain → 干净
