/* Blueprint 侧栏 viewer·画布主题化（P6·W，assets/viewer-canvasskin.js，window.BpvCanvasSkin v1，2026-12-22 writer-ds2，t112）。
   契约 = docs/p7-canvasskin-design.md（t109）。v38 挂载点 viewer.html:123（defer）。纯新增、零共享改动。
   canvas.css 自带 --skin-* 皮肤钩子（本机 blueprint-canvas/client.js:1281 内嵌 CSS）。viewer.html:160 只注入了恒浅的
   --skin-surface:var(--at-canvas-paper)（硬 #fff/#fafafa 双光斑）→ 深色主题下画布恒白。
   本模块只注入 1 个 style#bpv-canvasskin（两段）：
    1) #viewport > .bpc { --skin-surface: var(--at-canvas-bg, #ffffff); }  —— 纸面随主题
       （与 viewer.html:160 同特异度、后注入顺序覆盖；浅色仍 Porcelain 浅渐变）。
    2) body[data-ds-dark-theme] #viewport > .bpc { …深色 --skin-* 令牌… } —— 深色下
       ink/secondary/muted/line/control/soft/wire/focus/action/spine/spine-ink/grid + 全部 7 个状态
       （run/done/wait/idle/ask/stop/dead）的 paper/line/ink（rail 保持 canvas 默认；paper=rail 12%
       兑深底，line=rail 34%，ink=浅墨）。主题切换纯 CSS 跟 body[data-ds-dark-theme]（viewer 镜像脚本
       已用 MutationObserver 同步该属性）→ 无 JS 监听、无 matchMedia。
   纪律：零定时器/零 EventSource/零 observer/零 fetch/零 innerHTML（纯 style 注入）；不依赖 BpvHost；
   幂等（window.BpvCanvasSkin 守卫 + style id 去重）；顶层 try/catch；移除该 style → 回退恒浅+默认 skin。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvCanvasSkin) return; /* 幂等：重复加载只认第一份 */
  try {
    var VERSION = 1;
    /* 状态 rail 的 canvas.css 默认值（只用作 var 的 fallback；本模块不覆盖 --skin-st-*-rail 本身）。
       canvas client.js:1281 内嵌 CSS：run #8FDDBD / done #14A177 / wait #E9A100 / idle #B4B4B4 /
       ask #F2601C / stop #D64535 / dead #3C424A。 */
    var 状态底 = { run: '#8FDDBD', done: '#14A177', wait: '#E9A100', idle: '#B4B4B4', ask: '#F2601C', stop: '#D64535', dead: '#3C424A' };
    var 状态们 = ['run', 'done', 'wait', 'idle', 'ask', 'stop', 'dead'];
    var 深色 = [
      '  --skin-surface: var(--at-canvas-bg, #141518);',
      '  --skin-canvas: var(--dsw-alias-bg-base, #141518);',
      '  --skin-ink: var(--dsw-alias-label-primary, #d7dade);',
      '  --skin-secondary: var(--dsw-alias-label-secondary, #a7adb8);',
      '  --skin-muted: var(--dsw-alias-label-tertiary, #8a8f98);',
      '  --skin-line: var(--dsw-alias-border-l2, #2a2d33);',
      '  --skin-control: var(--dsw-alias-border-l2, #2a2d33);',
      '  --skin-soft: var(--dsw-alias-bg-module-platform, #202228);',
      '  --skin-wire: var(--dsw-alias-label-tertiary, #8a8f98);',
      '  --skin-focus: var(--dsw-alias-state-business-primary, #4c6ef5);',
      '  --skin-action: var(--dsw-alias-state-business-primary, #4c6ef5);',
      '  --skin-spine: var(--dsw-alias-bg-layer-1, #1b1d21);',
      '  --skin-spine-ink: var(--dsw-alias-label-primary, #d7dade);',
      '  --skin-grid: color-mix(in srgb, var(--dsw-alias-label-primary, #d7dade) 8%, transparent);'
    ];
    for (var i = 0; i < 状态们.length; i++) {
      var s = 状态们[i], rail = 状态底[s];
      var ref = 'var(--skin-st-' + s + '-rail, ' + rail + ')';
      深色.push('  --skin-st-' + s + '-paper: color-mix(in srgb, ' + ref + ' 12%, var(--dsw-alias-bg-base, #141518));');
      深色.push('  --skin-st-' + s + '-ink: var(--dsw-alias-label-primary, #d7dade);');
      深色.push('  --skin-st-' + s + '-line: color-mix(in srgb, ' + ref + ' 34%, transparent);');
    }
    var CSS = ['#viewport > .bpc { --skin-surface: var(--at-canvas-bg, #ffffff); }', '',
      'body[data-ds-dark-theme] #viewport > .bpc {', 深色.join('\n'), '}'].join('\n');

    if (!document.getElementById || !document.getElementById('bpv-canvasskin')) {
      var tag = document.createElement('style');
      tag.id = 'bpv-canvasskin';
      tag.textContent = CSS;
      (document.head || document.documentElement).appendChild(tag);
    }
    window.BpvCanvasSkin = { version: VERSION };
  } catch (error) {
    try { console.warn('[bpv-canvasskin] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();
