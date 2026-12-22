/* Blueprint 侧栏 viewer·DAG 风剩余对齐 — assets/viewer-dagpolish.js（P9·G，window.BpvDagPolish v1，2026-12-22 writer-ds3，t141）。
   契约 = docs/p10-dagpolish-design.md（t138，381 行）；v41 挂载点 viewer.html:130（defer，404 静默）；纯新增、零共享改动。
   只注入 1 个 style#bpv-dagpolish-style + legend DOM（3 pill）：
   ① .rail 已是状态色左条 → 不加 3.5px 条（不写 ::after content）。
   ② 给既有的 .node-tree-status 文本加 pill 皮（body .bpc #stage .band...；done/run/ask+wait/stop tone，idle/dead 默认 muted）。
   ③ legend = JS 造 #bpv-dag-legend 三 span pill（已完成/执行中/等待依赖）插 #bpv-hero-grid 末行；
      hero 缺 → #viewport > .bpc is-floating；插后 BpvHero.refresh()；折叠随 grid display:none。
   ④ hover translateY(-2px)（仅 .nbrick）：guard :not(.bpv-drag-lift):not(.bpc-lift):not(.bpc-shift):not(.bpc-settle):not(.bpc-make-room)
      + transition transform 150ms；prefers-reduced-motion → none。
   纪律：无 BpvHost、无网络、无定时器、无 observer/事件监听、无 innerHTML；createElement/textContent only。
   window.BpvDagPolish + style id + legend id 幂等；顶层 try/catch。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvDagPolish) return; /* 幂等 */

  var CSS = [
    "/* A. 状态 pill（既有文本）；#stage = viewer 真 stage；.bpc 以内才能拿 --st-* 作用域 */",
    "body .bpc #stage .band .node-tree-status {",
    "  display: inline-flex; align-items: center; justify-content: center;",
    "  flex: none; margin-left: auto; box-sizing: border-box;",
    "  padding: 0 7px;",
    "  border: 1px solid var(--at-pill-muted-border);",
    "  border-radius: var(--at-radius-pill, 999px);",
    "  background: var(--at-pill-muted-bg);",
    "  color: var(--dsw-alias-label-secondary, #a7adb8);",
    "  font-size: 10px; font-weight: 600; line-height: 16px;",
    "  white-space: nowrap; vertical-align: middle;",
    "}",
    "body .bpc #stage .band.s-done .node-tree-status {",
    "  border-color: var(--at-pill-success-border); background: var(--at-pill-success-bg);",
    "  color: var(--dsw-alias-state-success-primary, #69db7c);",
    "}",
    "body .bpc #stage .band.s-run .node-tree-status {",
    "  border-color: var(--at-pill-running-border); background: var(--at-pill-running-bg);",
    "  color: var(--dsw-alias-state-business-primary, #7a95ff);",
    "}",
    "body .bpc #stage .band.s-ask .node-tree-status,",
    "body .bpc #stage .band.s-wait .node-tree-status {",
    "  border-color: var(--at-pill-warn-border); background: var(--at-pill-warn-bg);",
    "  color: var(--dsw-alias-state-warn-primary, #ffc078);",
    "}",
    "body .bpc #stage .band.s-stop .node-tree-status {",
    "  border-color: var(--at-pill-error-border); background: var(--at-pill-error-bg);",
    "  color: var(--dsw-alias-state-error-primary, #ff8787);",
    "}",
    "",
    ".bpv-dag-legend {",
    "  grid-column: 1 / -1;",
    "  display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end;",
    "  gap: 5px; min-width: 0; pointer-events: none;",
    "}",
    "/* 只有 hero 缺席的 fallback：挂 #viewport > .bpc 时右上浮（.bpc 是 positioned） */",
    ".bpv-dag-legend.is-floating { position: absolute; top: 10px; right: 12px; z-index: 4; }",
    "",
    ".bpv-dag-legend-pill {",
    "  display: inline-flex; align-items: center; gap: 5px;",
    "  padding: 1px 9px; border-radius: var(--at-radius-pill, 999px);",
    "  border: 1px solid var(--at-border-subtle, #2a2d33);",
    "  background: var(--at-surface-strong, #1b1d21);",
    "  color: var(--dsw-alias-label-secondary, #a7adb8);",
    "  font-size: 11px; font-weight: 600; line-height: 16px; white-space: nowrap;",
    "}",
    ".bpv-dag-legend-pill > i {",
    "  width: 6px; height: 6px; border-radius: 50%; flex: none;",
    "  background: var(--dsw-alias-label-tertiary, #8a8f98);",
    "}",
    ".bpv-dag-legend-pill[data-tone=\"done\"] { border-color: var(--at-pill-success-border); background: var(--at-pill-success-bg); color: var(--dsw-alias-state-success-primary, #69db7c); }",
    ".bpv-dag-legend-pill[data-tone=\"done\"] > i { background: var(--st-done-rail, #14A177); }",
    ".bpv-dag-legend-pill[data-tone=\"run\"] { border-color: var(--at-pill-running-border); background: var(--at-pill-running-bg); color: var(--dsw-alias-state-business-primary, #7a95ff); }",
    ".bpv-dag-legend-pill[data-tone=\"run\"] > i { background: var(--st-run-rail, #8FDDBD); }",
    ".bpv-dag-legend-pill[data-tone=\"wait\"] { border-color: var(--at-pill-warn-border); background: var(--at-pill-warn-bg); color: var(--dsw-alias-state-warn-primary, #ffc078); }",
    ".bpv-dag-legend-pill[data-tone=\"wait\"] > i { background: var(--st-wait-rail, #E9A100); }",
    "",
    "/* C. hover lift = dagNode :hover translateY(-2px)（仅 .nbrick 真节点） */",
    "body .bpc #stage > .nbrick:not(.bpv-drag-lift):not(.bpc-lift):not(.bpc-shift):not(.bpc-settle):not(.bpc-make-room) {",
    "  transition: transform 150ms var(--at-ease, cubic-bezier(.22,1,.36,1));",
    "}",
    "body .bpc #stage > .nbrick:hover:not(.bpv-drag-lift):not(.bpc-lift):not(.bpc-shift):not(.bpc-settle):not(.bpc-make-room) {",
    "  transform: translateY(-2px);",
    "}",
    "@media (prefers-reduced-motion: reduce) {",
    "  body .bpc #stage > .nbrick:hover:not(.bpv-drag-lift):not(.bpc-lift):not(.bpc-shift):not(.bpc-settle):not(.bpc-make-room) {",
    "    transform: none; transition: none;",
    "  }",
    "}"
  ].join('\n');

  function 放图例() {
    if (document.getElementById('bpv-dag-legend')) return true; /* 幂等 */
    var grid = document.getElementById('bpv-hero-grid');
    var host = grid || document.querySelector('#viewport > .bpc');
    if (!host) return false; /* 没 hero 也没画布 → no-op */
    var box = document.createElement('div');
    box.id = 'bpv-dag-legend';
    box.className = 'bpv-dag-legend' + (grid ? '' : ' is-floating');
    box.setAttribute('role', 'note');
    box.setAttribute('aria-label', '节点状态色图例');
    var 项 = [['done', '已完成', '已完成（交了）'], ['run', '执行中', '执行中（在做）'], ['wait', '等待依赖', '等待依赖（等节点）']];
    for (var i = 0; i < 项.length; i++) {
      var p = document.createElement('span');
      p.className = 'bpv-dag-legend-pill';
      p.setAttribute('data-tone', 项[i][0]);
      p.title = 项[i][2];
      var dot = document.createElement('i');
      dot.setAttribute('aria-hidden', 'true');
      p.appendChild(dot);
      p.appendChild(document.createTextNode(项[i][1]));
      box.appendChild(p);
    }
    host.appendChild(box);
    if (grid && window.BpvHero && typeof window.BpvHero.refresh === 'function') {
      try { window.BpvHero.refresh(); } catch (e) { }
    }
    return true;
  }

  try {
    window.BpvDagPolish = { version: 1, ensureLegend: 放图例 };
    if (!document.getElementById('bpv-dagpolish-style')) {
      var s = document.createElement('style');
      s.id = 'bpv-dagpolish-style';
      s.textContent = CSS;
      (document.head || document.documentElement).appendChild(s);
    }
    放图例();
  } catch (error) {
    try { console.warn('[bpv-dagpolish] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();
