/* Blueprint 侧栏 viewer·卡片按钮换肤（P9·F，assets/viewer-cardbuttons.js，window.BpvCardButtons v1，2026-12-22 writer-ds，t140）。
   契约 = docs/p10-cardbuttons-design.md（t137）；v41 挂载点 viewer.html:129，defer，404 静默。
   纯新增、零共享改动、纯 CSS：仅注入 1×style#bpv-cardbuttons-style（高特异性覆盖浏览器默认 + canvas @scope 残留）。
   5 个 node-* 钮：22×22（node-toggle 24×24）、radius7、surface-strong/border-glass、icon14 居中、
   hover accent / delete 红 / mark 未标记 warn 琥珀 / toggle business 蓝 / focus-visible 3px border-focus / disabled .4。
   .bhead 20→24 协调；addplus .bpv-card-add/#bpv-root-add 18→22 radius 6→7（#bpv-empty-add 不动）。
   零 JS 点击逻辑/DOM 文本/网络/定时器/observer/监听；幂等 window.BpvCardButtons + style id。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvCardButtons) return;

  var VERSION = 1;
  var CSS = "/* P9·F 卡片按钮换肤：.nbrick 内 5 个 node-* 玻璃小图标钮 + .bhead 高度协调 + addplus ＋ 对齐 */\n/* 真 viewer 的舞台是 #stage（无 .bpc-stage）；:is 同时兼容两者。#stage 给足高特异性压过 canvas @scope 残留。 */\nbody .bpc :is(#stage, .bpc-stage) .nbrick :is(button.node-toggle, button.node-mark, button.node-delete, button.node-switch, button.node-attach-independent) {\n  box-sizing:border-box; display:grid; place-items:center; flex:none;\n  width:22px; height:22px; min-width:22px; min-height:22px; max-width:22px; max-height:22px;\n  margin:0; padding:0; border:1px solid var(--at-border-glass, rgba(160,170,190,.22)); border-radius:7px;\n  background:var(--at-surface-strong, transparent); color:var(--dsw-alias-label-secondary, #a7adb8);\n  box-shadow:none; cursor:pointer; line-height:1;\n  appearance:none; -webkit-appearance:none;\n  transition:background-color .15s var(--at-ease, ease), border-color .15s var(--at-ease, ease), color .15s var(--at-ease, ease), transform .12s var(--at-ease, ease), box-shadow .15s var(--at-ease, ease);\n}\nbody .bpc :is(#stage, .bpc-stage) .nbrick button.node-toggle { width:24px; height:24px; min-width:24px; min-height:24px; max-width:24px; max-height:24px; }\nbody .bpc :is(#stage, .bpc-stage) .nbrick :is(button.node-toggle, button.node-mark, button.node-delete, button.node-switch, button.node-attach-independent) svg.node-icon {\n  display:block; width:14px; height:14px; max-width:none; max-height:none; margin:0; padding:0; flex:none; pointer-events:none;\n}\nbody .bpc :is(#stage, .bpc-stage) .nbrick :is(button.node-toggle, button.node-mark, button.node-delete, button.node-switch, button.node-attach-independent):is(:disabled, [aria-disabled=\"true\"]) { opacity:.4; cursor:default; }\nbody .bpc :is(#stage, .bpc-stage) .nbrick :is(button.node-toggle, button.node-mark, button.node-delete, button.node-switch, button.node-attach-independent):hover { background:var(--at-accent-soft, rgba(76,110,245,.10)); border-color:var(--at-accent-border, rgba(76,110,245,.26)); }\nbody .bpc :is(#stage, .bpc-stage) .nbrick button.node-delete:hover { border-color:var(--dsw-alias-state-error-primary, #ff8787); color:var(--dsw-alias-state-error-primary, #ff8787); }\nbody .bpc :is(#stage, .bpc-stage) .nbrick button.node-mark:not(.is-on):hover { border-color:var(--dsw-alias-state-warn-primary, #ffc078); color:var(--dsw-alias-state-warn-primary, #ffc078); }\nbody .bpc :is(#stage, .bpc-stage) .nbrick button.node-toggle:hover { border-color:var(--dsw-alias-state-business-primary, #4c6ef5); color:var(--dsw-alias-state-business-primary, #4c6ef5); }\nbody .bpc :is(#stage, .bpc-stage) .nbrick :is(button.node-toggle, button.node-mark, button.node-delete, button.node-switch, button.node-attach-independent):active { background:var(--at-accent-soft-hover, rgba(76,110,245,.17)); transform:scale(.96); }\nbody .bpc :is(#stage, .bpc-stage) .nbrick :is(button.node-toggle, button.node-mark, button.node-delete, button.node-switch, button.node-attach-independent):is(:disabled, [aria-disabled=\"true\"]):hover { background:var(--at-surface-strong, transparent); border-color:var(--at-border-glass, rgba(160,170,190,.22)); color:var(--dsw-alias-label-secondary, #a7adb8); transform:none; }\nbody .bpc :is(#stage, .bpc-stage) .nbrick .node-actions button.node-mark.is-on, body .bpc :is(#stage, .bpc-stage) .nbrick .node-actions button.node-mark.is-on:hover {\n  border-color:var(--mark-edge, #B98A00); background:var(--mark-rail, #FFC61A); color:var(--mark-ink, #2B1F00);\n}\nbody .bpc :is(#stage, .bpc-stage) .nbrick.is-marked.is-marked-red .node-actions button.node-mark.is-on, body .bpc :is(#stage, .bpc-stage) .nbrick.is-marked.is-marked-red .node-actions button.node-mark.is-on:hover {\n  border-color:var(--mark-edge, #B32620); background:var(--mark-rail, #F2524B); color:var(--mark-ink, #310704);\n}\nbody .bpc :is(#stage, .bpc-stage) .nbrick :is(button.node-toggle, button.node-mark, button.node-delete, button.node-switch, button.node-attach-independent):focus-visible { outline:none; box-shadow:0 0 0 3px var(--at-border-focus, rgba(76,110,245,.48)); }\nbody .bpc :is(#stage, .bpc-stage) .nbrick > .bhead { height:24px; } /* 头钮 22 / toggle 24 不再顶破 20px 头栏 */\nbody .bpc .bpv-card-add, body .bpc #bpv-root-add { box-sizing:border-box; width:22px; height:22px; border-radius:7px; }";

  function 警(text) { try { console.warn('[bpv-cardbuttons] ' + text); } catch (e) { } }

  function 注样式() {
    try {
      if (document.getElementById('bpv-cardbuttons-style')) return;
      var tag = document.createElement('style');
      tag.id = 'bpv-cardbuttons-style';
      tag.textContent = CSS;
      (document.head || document.documentElement).appendChild(tag);
    } catch (e) { 警('注样式失败：' + ((e && e.message) || e)); }
  }

  window.BpvCardButtons = { version: VERSION };
  try { 注样式(); } catch (e) { 警('初始化失败：' + ((e && e.message) || e)); }
})();
