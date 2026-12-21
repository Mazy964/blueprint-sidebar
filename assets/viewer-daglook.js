/* Blueprint 侧栏 viewer·DAG 风 —— assets/viewer-daglook.js（P8·D，window.BpvDagLook v1，2026-12-22 writer-ds2，t133）。
   契约 = docs/p9-daglook-design.md（t132，111 行）。v40 挂载点 viewer.html:127（defer，404 静默）；纯新增、零共享改动。
   只注入 1 个 style#bpv-daglook-style（纯 CSS，零 JS 行为）：
     ① .bpc::before 点阵层：radial 1px/18px + 180° accent-soft 52%→transparent 渐变 + inset accent 7%（PE none）；
     ② #wires path[data-canvas-wire] stroke-width:2 + linecap:round（不改色；状态上色 CSS-only 不可行，见设计 §2）；
     ③ body :where(#stage) .nbrick/.ngbrick → background var(--at-surface-strong)；hover → border-color accent-border。
   ⚠ 对设计 §3.4 实测修正：:where(#stage) .nbrick (0-1-0) 与 canvas @scope(.bpc) 的 .nbrick{background:var(--surface)}
     同权重，scope proximity 让 canvas 赢 → 背景仍白（Chrome 实测）。加 body 前缀 = 0-1-1：压过基类、仍低于状态类
     0-2-0（o-idle 纸等保留）；hover body :where(#stage) .nbrick:hover 0-2-1 才压得过状态边 0-2-0 可提亮。
   保留：不碰 border-width/状态边线非 hover 色、不碰 radius/::before 卡影（cardskin v2）、不碰 W 的 .bpc background /
     --skin-*；无 overflow/hidden/transform/z-index；无 BpvHost/网络/定时器/observer/监听/innerHTML；
   window.BpvDagLook + style-id 幂等；顶层 try/catch。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvDagLook) return; /* 幂等 */
  try {
    window.BpvDagLook = { version: 1 };
    if (!document.getElementById('bpv-daglook-style')) { /* style 也幂等 */
      var CSS = "/* ① 画布点阵：.bpc::before 叠加层（不覆盖 W 的 .bpc background；透明末端透出 --skin-surface） */\n.bpc::before {\n  content: ''; position: absolute; inset: 0; pointer-events: none;\n  background-image:\n    radial-gradient(color-mix(in srgb, var(--dsw-alias-label-tertiary, #8a8f98) 28%, transparent) 1px, transparent 1px),\n    linear-gradient(180deg, color-mix(in srgb, var(--at-accent-soft, rgba(76,110,245,.1)) 52%, transparent) 0%, transparent 100%);\n  background-size: 18px 18px, 100% 100%;\n  box-shadow: inset 0 1px 4px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 7%, transparent);\n}\n\n/* ② 连线统一 2px 圆头（不改色；按节点状态上色 CSS-only 不可行，见设计 §2） */\n#wires path[data-canvas-wire] { stroke-width: 2; stroke-linecap: round; }\n#wires path[data-canvas-wire][data-vertical] { stroke-width: 2; }\n\n/* ③ dagNode 风卡片：surface-strong 底 + hover border 提亮（无 transform / 不动 border-width / radius / 卡影）。\n   ⚠ 设计 §3.4 的 :where(#stage) .nbrick (0-1-0) 与 canvas @scope 的 .nbrick{background:var(--surface)} 同权重，\n   @scope proximity 让 canvas 赢（Chrome 实测 bg 仍白）→ 加 body 前缀 = (0-1-1) 压过基类、仍低于状态类 (0-2-0)；\n   hover 用 body :where(#stage) .nbrick:hover (0-2-1) 才压得过状态边 (0-2-0) 做提亮。 */\nbody :where(#stage) .nbrick, body :where(#stage) .ngbrick { background: var(--at-surface-strong); }\nbody :where(#stage) .nbrick:hover, body :where(#stage) .ngbrick:hover { border-color: var(--at-accent-border, rgba(76,110,245,.26)); }";
      var s = document.createElement('style');
      s.id = 'bpv-daglook-style';
      s.textContent = CSS;
      (document.head || document.documentElement).appendChild(s);
    }
  } catch (error) {
    try { console.warn('[bpv-daglook] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();
