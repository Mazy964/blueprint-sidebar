/* Blueprint 侧栏 viewer 玻璃质感补齐 —— assets/viewer-glass.js（P6·Y，window.BpvGlass v1，2026-12-22 writer-ds3）。
   契约 = docs/p7-glass-design.md（t111，358 行）。
   加载：v38 viewer.html:125 的 defer 挂载点（404 静默）；本模块只往 head 追加一个 <style id="bpv-glass-style">。
   纯 CSS：不读 BpvHost、不挂监听、不起定时器、不发请求、不改 DOM 文本/属性；不碰 W 的画布域
        （--at-canvas-bg / --at-canvas-paper / #viewport > .bpc / .bpc / #stage / #wires / --skin-*）。
   内容：补 4 个缺 token（surface-hero / border-focus / shadow-hover / shadow-hero 浅+深）+ 纠 --at-radius-card 18px；
        .bpv-card/.bpv-switcher → surface-hero+shadow-hero+blur20 saturate1.08；dialog::backdrop；hover→shadow-hover；
        focus 环 outline 保留 + border-focus 3px 外圈/输入 halo；dialog 细滚动条。
   幂等：window.BpvGlass / #bpv-glass-style 都在即 return。 */
(function () {
  'use strict';
  if (window.BpvGlass) return; /* 幂等 */
  if (typeof document === 'undefined') return;
  window.BpvGlass = { version: 1, styleId: 'bpv-glass-style' };
  if (document.getElementById('bpv-glass-style')) return; /* style 也幂等 */

  var CSS = [
    "/* ── A. 4 个缺的 token 对齐 ThemeTokens（浅 :root；带 viewer 风格 fallback）── */",
    ":root {",
    "  /* 既有 token 值漂移纠 1 处：ThemeTokens:84 = 18px（我们原 15px，只 3 个消费点） */",
    "  --at-radius-card: 18px;",
    "",
    "  /* ThemeTokens:31-35 */",
    "  --at-surface-hero: linear-gradient(135deg,",
    "    color-mix(in srgb, var(--dsw-alias-bg-base, #1b1d21) 94%, transparent) 0%,",
    "    color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 8%, var(--dsw-alias-bg-base, #1b1d21)) 100%);",
    "  /* ThemeTokens:40 */",
    "  --at-border-focus: color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 48%, transparent);",
    "  /* ThemeTokens:51-54 */",
    "  --at-shadow-hover: 0 16px 36px -12px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 24%, transparent),",
    "    0 3px 8px -2px color-mix(in srgb, var(--dsw-alias-label-primary, #a7adb8) 6%, transparent),",
    "    var(--at-specular-top);",
    "  /* ThemeTokens:55-58 */",
    "  --at-shadow-hero: 0 14px 34px -12px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 22%, transparent),",
    "    0 2px 8px -2px color-mix(in srgb, var(--dsw-alias-label-primary, #a7adb8) 5%, transparent),",
    "    var(--at-specular-top);",
    "}",
    "/* ── A2. 深色：只覆盖 ref dark 块有的三个（border-focus 不重定义，继承 :root 48%）── */",
    "body[data-ds-dark-theme] {",
    "  /* ThemeTokens:105-109 */",
    "  --at-surface-hero: linear-gradient(135deg,",
    "    color-mix(in srgb, var(--dsw-alias-bg-layer-1, #1b1d21) 92%, transparent) 0%,",
    "    color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 11%, var(--dsw-alias-bg-layer-1, #1b1d21)) 100%);",
    "  /* ThemeTokens:122-124 */",
    "  --at-shadow-hover: 0 16px 34px -10px color-mix(in srgb, var(--dsw-alias-bg-mask-3, #000) 56%, transparent),",
    "    var(--at-specular-top);",
    "  /* ThemeTokens:125-127 */",
    "  --at-shadow-hero: 0 14px 34px -10px color-mix(in srgb, var(--dsw-alias-bg-mask-3, #000) 50%, transparent),",
    "    var(--at-specular-top);",
    "}",
    "",
    "/* ── B. dialog / card / panel = agent-teams .panel glass + hero 面/影（ActivityPanel:90-108 / 331-343）── */",
    ".bpv-card {",
    "  background: var(--at-surface-hero);",
    "  box-shadow: var(--at-shadow-hero);",
    "  -webkit-backdrop-filter: blur(20px) saturate(1.08);",
    "  backdrop-filter: blur(20px) saturate(1.08);",
    "}",
    "dialog.bpv-dialog::backdrop {",
    "  background: color-mix(in srgb, var(--dsw-alias-bg-mask-3, #000) 46%, transparent);",
    "  -webkit-backdrop-filter: blur(2px);",
    "  backdrop-filter: blur(2px);",
    "}",
    ".bpv-switcher {",
    "  background: var(--at-surface-hero);",
    "  box-shadow: var(--at-shadow-hero);",
    "  -webkit-backdrop-filter: blur(20px) saturate(1.08);",
    "  backdrop-filter: blur(20px) saturate(1.08);",
    "}",
    "",
    "/* ── C. hover 抬升 = shadow-hover（ActivityPanel:45-49 / 1817-1821）── */",
    "header button:hover,",
    ".bpv-btn:hover:not(:disabled),",
    ".bpv-list.bpv-rows > li > button:hover:not(:disabled),",
    ".bpv-switcher-row-main:hover {",
    "  box-shadow: var(--at-shadow-hover);",
    "}",
    "/* 让 box-shadow 的 hover 也缓动（原 header button transition 没列 box-shadow） */",
    "header button {",
    "  transition: background-color .15s var(--at-ease), border-color .15s var(--at-ease),",
    "    transform .13s var(--at-ease), box-shadow .15s var(--at-ease);",
    "}",
    "",
    "/* ── D. focus 环：ref 同款实心 outline 保留（ActivityPanel:55-65）+ 新 token 做 3px 外圈/输入 halo ── */",
    "header button:focus-visible,",
    ".bpv-btn:focus-visible,",
    ".bpv-list.bpv-rows > li > button:focus-visible {",
    "  box-shadow: var(--at-shadow-sm), 0 0 0 3px var(--at-border-focus);",
    "}",
    "header select:focus-visible,",
    ".bpv-input:focus-visible,",
    ".bpv-select:focus-visible,",
    ".bpv-textarea:focus-visible {",
    "  border-color: var(--dsw-alias-state-business-primary, #4c6ef5);",
    "  box-shadow: 0 0 0 3px var(--at-border-focus);",
    "  outline: none;",
    "}",
    "",
    "/* ── E. 可借细节：细滚动条（ActivityPanel:281-303，只进 dialog）── */",
    "dialog.bpv-dialog {",
    "  scrollbar-width: thin;",
    "  scrollbar-color: color-mix(in srgb, var(--dsw-alias-label-tertiary, #8a8f98) 28%, transparent) transparent;",
    "}",
    "dialog.bpv-dialog ::-webkit-scrollbar { width: 6px; height: 6px; }",
    "dialog.bpv-dialog ::-webkit-scrollbar-track { background: transparent; }",
    "dialog.bpv-dialog ::-webkit-scrollbar-thumb {",
    "  border: 2px solid transparent;",
    "  border-radius: 999px;",
    "  background: color-mix(in srgb, var(--dsw-alias-label-tertiary, #8a8f98) 28%, transparent);",
    "  background-clip: padding-box;",
    "}",
    "dialog.bpv-dialog ::-webkit-scrollbar-thumb:hover {",
    "  background: color-mix(in srgb, var(--dsw-alias-label-tertiary, #8a8f98) 44%, transparent);",
    "  background-clip: padding-box;",
    "}",
  ].join('\n');

  var s = document.createElement('style');
  s.id = 'bpv-glass-style';
  s.textContent = CSS;
  (document.head || document.documentElement).appendChild(s);
})();
