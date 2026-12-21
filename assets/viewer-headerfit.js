/* Blueprint 侧栏 viewer·窄屏 header 适配（P5·V，assets/viewer-headerfit.js，window.BpvHeaderFit v1，2026-12-22 writer-ds，t100）。
   契约 = docs/p6-headerfit-design.md（t96）。v37 挂载点 viewer.html:122，defer；404 静默。
   纯新增、零共享改动：仅注入 1 个 style#bpv-headerfit-style（@media max-width:1100px 的 wrap+紧凑规则）
   和 1 个 ResizeObserver(header) —— 把 Math.ceil(header 实测高) 写 documentElement.style['--bpv-hf-top']，
   让窄屏 #viewport {top:var(--bpv-hf-top,37px)} 跟着换行后的 header 底（原 viewer top:37 写死）。
   无 BpvHost/无网络请求/无定时器/无轮询/无其他观察器；不改 DOM 文案/顺序、不隐藏钮、不做 icon-only。
   641px+ 媒体查询不命中（宽屏原样；--bpv-hf-top 仍被 set 但不被 CSS 消费）。
   幂等：IIFE 首 if (window.BpvHeaderFit) return；style id 幂等。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvHeaderFit) return; /* 幂等 */

  var VERSION = 1;
  var MAX_WIDTH = 1100;
  var MQ = '(max-width: 1100px)';
  var CSS = [
    '@media (max-width: 1100px) {',
    '  header { flex-wrap: wrap; gap: 4px 6px; padding: 4px 6px; align-items: center; }',
    '  header button { white-space: nowrap; padding: 3px 8px; font-size: 11.5px; gap: 4px; min-height: 26px; }',
    '  header button.bpv-guide-open { width: 26px; min-width: 26px; height: 26px; padding: 0; }',
    '  header select { min-height: 26px; font-size: 11.5px; padding: 3px 6px; max-width: 150px; }',
    '  #status { flex: 1 1 100%; margin-left: 0; max-width: 100%; }',
    '  #status:empty { display: none; }',
    '  #viewport { top: var(--bpv-hf-top, 37px); }',
    '}'
  ].join('\n');

  var header = document.querySelector('header');
  var mq = null;
  try { if (typeof window.matchMedia === 'function') mq = window.matchMedia(MQ); } catch (e) { }
  var 观 = null;
  var 已退 = false;

  function 警(text) { try { console.warn('[bpv-headerfit] ' + text); } catch (e) { } }

  function active() {
    try {
      if (mq) return !!mq.matches;
      return typeof window.innerWidth === 'number' ? window.innerWidth <= MAX_WIDTH : false;
    } catch (e) { return false; }
  }

  function 同步() {
    if (!header) return;
    try {
      var h = Math.ceil(header.getBoundingClientRect().height);
      document.documentElement.style.setProperty('--bpv-hf-top', Math.max(0, h) + 'px');
    } catch (e) { 警('同步 --bpv-hf-top 失败：' + ((e && e.message) || e)); }
  }

  function 注样式() {
    try {
      if (document.getElementById('bpv-headerfit-style')) return;
      var tag = document.createElement('style');
      tag.id = 'bpv-headerfit-style';
      tag.textContent = CSS;
      (document.head || document.documentElement).appendChild(tag);
    } catch (e) { 警('注样式失败：' + ((e && e.message) || e)); }
  }

  function 退订() {
    if (已退) return;
    已退 = true;
    try { if (观) 观.disconnect(); } catch (e) { }
  }

  function 回退监听() {
    try { window.addEventListener('resize', 同步); } catch (e) { }
  }

  function 启动() {
    if (!header) { 警('找不到 header：no-op（不抛）'); return; }
    注样式();
    同步(); /* 先设 --bpv-hf-top（首帧不闪 37px） */
    try {
      if (typeof ResizeObserver === 'function') {
        观 = new ResizeObserver(function () { 同步(); });
        观.observe(header);
      } else {
        回退监听();
      }
    } catch (e) {
      警('ResizeObserver 失败，退回 window resize：' + ((e && e.message) || e));
      try { 观 = null; } catch (e2) { }
      回退监听();
    }
    try {
      window.addEventListener('pagehide', function () { 退订(); }, { once: true });
    } catch (e) { }
  }

  window.BpvHeaderFit = { version: VERSION, active: active, refresh: 同步 };
  启动();
})();