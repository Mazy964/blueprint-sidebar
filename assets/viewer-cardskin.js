/* Blueprint 侧栏 viewer·节点砖卡片皮肤 v3 —— assets/viewer-cardskin.js（P7·Z2 / W14·R，window.BpvCardSkin v3，2026-12-22 writer-ds2，t179）。
   契约 = docs/k3-card-ui-review.md §4–§5（W14·R）；继承 t125 v1 / t129 v2 的 :where(#stage) 权重修正。
   v3：外框 16→var(--at-radius-node,15px)；.bhead/.bfoot 同心 calc(var(--at-radius-node,15px) - 1px)；
       §4-B 贴角零件自带同心圆角（容器不裁剪；xtag/nsubs/外晕要出砖外）：rail 左下、node-status-mark 的 ::before 左上 /
       ::after 左下 / 本体左下、nknot 右两角、xtag pill、.btype chip（6px）；::before 卡影 shadow-card→shadow-sm。
   W15·R2：haskn 砖 children = bhead / band / nknot（band 非 last-child）→ 补 band:has(+ .nknot) 的 rail / node-status-mark 同值 BL 圆角。
   ⚠ 对设计 §1/§2.3 的三处实测修正（Chrome + 真 canvas.css）：
     a) 裸 .bpc{--st-…} 同权重输给 @scope :scope（proximity）→ 改 body .bpc 才盖住默认 #F2601C/#D64535；
     b) --st-ask-rail 其实有 #F2601C 默认（非未定义）；
     c) 环不显示的真因是 .bpc .ncompact:is(.o-ask,.o-stop){box-shadow:none}（0-3-0）与
        .bpc .bpc-stage>.ncompact.ntree:not(...){box-shadow:none}（0-5-0）；本模块以 body .bpc .bpc-stage>.ncompact.o-ask/.stop
        + :not(.sel,.is-marked,.bpc-lift,.o-gone,.is-add-origin,.is-add-ghost,.o-dead)（0-5-1）补回这两种状态环，
        修饰态仍按原语义；.o-idle=box-shadow:none 不动。
   纪律：纯 CSS 注入；window.BpvCardSkin/style-id 幂等；容器不裁剪（贴角零件自带同心圆角）；
   不改 border/background/内距/字号/transform；零 BpvHost/网络/定时器/observer/监听/innerHTML。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvCardSkin) return; /* 幂等 */
  try {
    window.BpvCardSkin = { version: 3 };
    if (!document.getElementById('bpv-cardskin-style')) { /* style 也幂等 */
      var CSS = "/* W14·R — 圆角 token 化：node15 / 同心 calc(…−1px)；贴角零件自带同心圆角（容器不裁剪） */\n:where(#stage) .nbrick, :where(#stage) .ngbrick { border-radius: var(--at-radius-node, 15px); }\n:where(#stage) .nbrick > .bhead, :where(#stage) .ngbrick > .bhead { border-radius: calc(var(--at-radius-node, 15px) - 1px) calc(var(--at-radius-node, 15px) - 1px) 0 0; }\n:where(#stage) .nbrick > .bfoot { border-radius: 0 0 calc(var(--at-radius-node, 15px) - 1px) calc(var(--at-radius-node, 15px) - 1px); }\n\n/* W14·R §4-B 贴角零件自带同心圆角：容器继续不裁剪（xtag/nsubs/外晕要出砖外），内层 = 外层 − 1px。 */\nbody .bpc :is(#stage, .bpc-stage) .nbrick > .band:last-child > .rail {\n  border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px);\n}\nbody .bpc :is(#stage, .bpc-stage) .nbrick > .bhead + .band > .node-status-mark::before {\n  border-top-left-radius: calc(var(--at-radius-node, 15px) - 1px);\n}\nbody .bpc :is(#stage, .bpc-stage) .nbrick > .band:has(+.bfoot, +.nsubs+.bfoot) > .node-status-mark::after {\n  border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px);\n}\nbody .bpc :is(#stage, .bpc-stage) .nbrick > .band:last-child > .node-status-mark {\n  border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px);\n}\n\n/* W15·R2：haskn 砖 children = bhead / band / nknot（band 非 last-child）；:has(+ .nknot) 补同值左下同心圆角。 */\nbody .bpc :is(#stage, .bpc-stage) .nbrick > .band:has(+ .nknot) > .rail {\n  border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px);\n}\nbody .bpc :is(#stage, .bpc-stage) .nbrick > .band:has(+ .nknot) > .node-status-mark {\n  border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px);\n}\nbody .bpc :is(#stage, .bpc-stage) .nbrick > .nknot {\n  border-radius: 0 calc(var(--at-radius-node, 15px) - 1px) calc(var(--at-radius-node, 15px) - 1px) 0;\n}\nbody .bpc :is(#stage, .bpc-stage) .nbrick > .xtag {\n  border-radius: var(--at-radius-pill, 999px); padding: 0 7px;\n}\nbody .bpc :is(#stage, .bpc-stage) .bhead .btype {\n  border-radius: var(--at-radius-chip, 6px);\n}\n\n/* 卡影层 ::before 全状态：透明覆盖只画 box-shadow；状态类只改砖自身 box-shadow，碰不到这层。\n   pointer-events:none 不挡点击；容器不裁剪（贴角零件自带同心圆角）；.xtag(top:-9) 在 ::before 盒外不被切。\n   canvas.css 无通用 .nbrick::before 规则（soft-workbench 等数据属性模式不在本 viewer 置位）。 */\n:where(#stage) .nbrick::before, :where(#stage) .ngbrick::before {\n  content: ''; position: absolute; inset: 0; border-radius: inherit;\n  box-shadow: var(--at-shadow-sm, var(--at-shadow-card)); pointer-events: none;\n}\n\n/* hover 只加深 ::before 阴影（不做 transform：拖拽/生长用 transform 定位，加 translate 会冲突） */\n:where(#stage) .nbrick:hover::before, :where(#stage) .ngbrick:hover::before {\n  box-shadow: var(--at-shadow-hover, 0 16px 36px -12px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 24%, transparent), 0 3px 8px -2px color-mix(in srgb, var(--dsw-alias-label-primary, #a7adb8) 6%, transparent), var(--at-specular-top, inset 0 1px 0 rgba(215,218,222,.96)));\n}\n\n/* 状态环色补齐（语义修复）：ask=warn 琥珀，stop=error 红（主题感知）。\n   ⚠ 设计 §2.3 的 .bpc 规则与 canvas @scope (.bpc) :scope 同权重 0-1-0，@scope proximity 让 canvas 赢\n   （Chrome 实测 computed 仍 #F2601C）→ 本实现提特异度 body .bpc 才盖得住。\n   ⚠ 设计 §1 说 --st-ask-rail 未定义不确：canvas 已有 #F2601C 默认；环不可见的真因是下方 ncompact 规则。 */\nbody .bpc {\n  --st-ask-rail: var(--dsw-alias-state-warn-primary, #E9A100);\n  --st-stop-rail: var(--dsw-alias-state-error-primary, #D64535);\n}\n\n/* canvas 有两道 box-shadow:none 压掉 ask/stop 环：\n   .bpc .ncompact:is(.o-ask,.o-stop)（0-3-0）与\n   .bpc .bpc-stage>.ncompact.ntree:not(.sel,.o-dead,.o-gone)（0-5-0）。\n   本 style 用 body .bpc #stage > .ncompact.o-ask / .o-stop + :not(.sel,.is-marked,.bpc-lift,.o-gone,\n   .is-add-origin,.is-add-ghost,.o-dead)（0-5-1）补回这两态环；被排除的修饰态仍按 canvas 原语义。\n   不碰 .o-idle(none) / .o-gone(none) / .is-marked(≥0-6-0) / .bpc-lift / .sel 等。 */\nbody .bpc #stage > .ncompact.o-ask:not(.sel,.is-marked,.bpc-lift,.o-gone,.is-add-origin,.is-add-ghost,.o-dead) { box-shadow: 0 0 0 3px color-mix(in srgb, var(--st-ask-rail) 22%, transparent); }\nbody .bpc #stage > .ncompact.o-stop:not(.sel,.is-marked,.bpc-lift,.o-gone,.is-add-origin,.is-add-ghost,.o-dead) { box-shadow: 0 0 0 3px color-mix(in srgb, var(--st-stop-rail) 20%, transparent); }\n\n/* 方案灰卡：自身 box-shadow:none（v1 语义保留；卡影由上面的 ::before 层给） */\n:where(#stage) .ngbrick { box-shadow: none; }\n";
      var s = document.createElement('style');
      s.id = 'bpv-cardskin-style';
      s.textContent = CSS;
      (document.head || document.documentElement).appendChild(s);
    }
  } catch (error) {
    try { console.warn('[bpv-cardskin] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();
