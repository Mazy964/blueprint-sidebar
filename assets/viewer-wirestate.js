/* Blueprint 侧栏 viewer·连线状态色 —— assets/viewer-wirestate.js（P9·E，window.BpvWireState v1，2026-12-22 writer-ds2，t139）。
   契约 = docs/p10-wirestate-design.md（t136，119 行）。v41 挂载点 viewer.html:128（defer，404 静默）；纯新增、零共享改动。
   1 段映射 JS + 1 个 style#bpv-wirestate-style：读 BpvHost.getTree().nodes[].状态 → 给
   #wires path[data-canvas-wire][data-from] 打 data-bpv-wire-state（交→completed / 在做→running / 等你→paused /
   等节点·没开始→waiting / 停→failed；未知/无 node 不打并移除旧属性）。data-keep/data-cross 不匹配（无 data-canvas-wire）。
   CSS 用属性选择器盖过内联 stroke 表现属性（不用 !important）；状态色取 dsw state tokens；running 虚线流动 1.2s。
   重打：初始 + 1×MutationObserver：observe(#wires,{childList}) + 同一个 observer 兼 observe(#stage,{childList,subtree,attributes,
     attributeFilter:['class']})。⚠ 设计 §3 假设 m.render() 每次换 wires 子节点；实际 canvas client.js:62901 只在 `线 !== 上回线`
     时 innerHTML 替换——状态 在做→交了 的 ESTYLE 都是 live → 线串不变 → 只靠 wires childList 收不到（会留旧色）。
     故同一 observer 兼看砖 class 的 o-<态> 变化（状态带 6 态→CSS 类唯一）→ 切项目/poll/SSE 都能重打。
     MutationObserver 回调 queueMicrotask 合并（已排 flag）；无 MutationObserver 时退回 document click capture；pagehide disconnect。
   纪律：零定时器/零网络/零 innerHTML/零已存在 DOM 文本改动；window.BpvWireState + style-id 幂等；双载只认第一份。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvWireState) return; /* 幂等 */
  var host = window.BpvHost;
  if (!host || typeof host.getTree !== 'function') {
    try { console.warn('[bpv-wirestate] BpvHost.getTree 不在：no-op'); } catch (e) { }
    return;
  }
  var 映射 = { 交了: 'completed', 在做: 'running', 等你: 'paused', 等节点: 'waiting', 没开始: 'waiting', 停了: 'failed' };
  var 观察器 = null;
  var 已排 = false;
  function 警(text) { try { console.warn('[bpv-wirestate] ' + text); } catch (e) { } }
  var CSS = "/* P9·E 连线状态色（data-bpv-wire-state 由 viewer-wirestate.js 打；本 CSS 后于 daglook） */\n#wires path[data-canvas-wire][data-bpv-wire-state='completed'] { stroke: var(--dsw-alias-state-success-primary, #69db7c); stroke-width: 2.2; stroke-dasharray: none; animation: none; }\n#wires path[data-canvas-wire][data-bpv-wire-state='running'] { stroke: var(--dsw-alias-state-business-primary, #4c6ef5); stroke-width: 2.4; stroke-dasharray: 6 5; animation: bpv-wire-flow 1.2s linear infinite; }\n#wires path[data-canvas-wire][data-bpv-wire-state='paused'] { stroke: var(--dsw-alias-state-warn-primary, #ffc078); stroke-dasharray: 4 4; }\n#wires path[data-canvas-wire][data-bpv-wire-state='waiting'] { stroke: color-mix(in srgb, var(--dsw-alias-label-tertiary, #8a8f98) 48%, transparent); stroke-dasharray: 4 4; }\n#wires path[data-canvas-wire][data-bpv-wire-state='failed'] { stroke: var(--dsw-alias-state-error-primary, #ff8787); stroke-dasharray: none; animation: none; }\n@keyframes bpv-wire-flow { to { stroke-dashoffset: -22; } }\n@media (prefers-reduced-motion: reduce) { #wires path[data-bpv-wire-state='running'] { animation: none; } }";
  function 注样式() {
    try {
      if (document.getElementById('bpv-wirestate-style')) return;
      var s = document.createElement('style');
      s.id = 'bpv-wirestate-style';
      s.textContent = CSS;
      (document.head || document.documentElement).appendChild(s);
    } catch (e) { 警('注样式失败：' + ((e && e.message) || e)); }
  }
  function 打() {
    try {
      var 树 = host.getTree(); var 节点们 = (树 && 树.nodes) || [];
      var 状态Of = {};
      for (var i = 0; i < 节点们.length; i++) {
        var n = 节点们[i]; if (!n || n.node_id == null) continue;
        var s0 = 映射[String(n.状态)]; if (s0) 状态Of[String(n.node_id)] = s0;
      }
      var 线们 = document.getElementById('wires'); if (!线们) return;
      var ps = 线们.querySelectorAll('path[data-canvas-wire][data-from]');
      for (var j = 0; j < ps.length; j++) {
        var p = ps[j]; var s = 状态Of[String(p.getAttribute('data-from'))] || '';
        if (s) { if (p.getAttribute('data-bpv-wire-state') !== s) p.setAttribute('data-bpv-wire-state', s); }
        else if (p.hasAttribute('data-bpv-wire-state')) p.removeAttribute('data-bpv-wire-state');
      }
    } catch (e) { 警('打属性失败：' + ((e && e.message) || e)); }
  }
  function 排() {
    if (已排) return;
    已排 = true;
    if (typeof queueMicrotask === 'function') queueMicrotask(function () { 已排 = false; 打(); });
    else Promise.resolve().then(function () { 已排 = false; 打(); });
  }
  function 初始化() {
    注样式(); 打();
    var 线们 = document.getElementById('wires'); if (!线们) return;
    if (typeof MutationObserver === 'function') {
      观察器 = new MutationObserver(排);
      观察器.observe(线们, { childList: true });
      var 舞台 = document.getElementById('stage');
      if (舞台) 观察器.observe(舞台, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    } else {
      document.addEventListener('click', 排, true);
    }
    try { window.addEventListener('pagehide', function () { if (观察器) try { 观察器.disconnect(); } catch (e) { } }, { once: true }); } catch (e) { }
  }
  window.BpvWireState = { version: 1, refresh: 打 };
  初始化();
})();
