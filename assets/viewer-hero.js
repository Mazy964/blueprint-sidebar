/* Blueprint 侧栏 viewer·Hero KPI 条（P6·X，assets/viewer-hero.js，window.BpvHero v1，2026-12-22 writer-ds，t113；t121 修）。
   契约 = docs/p7-hero-design.md（t110）；v38 挂载点 viewer.html:124，defer，404 静默。
   t121 修：① 监听 bpv-frame（+ window load 兜底）走既有 queueMicrotask 去抖，树异步/SSE 到达后刷新；
   ② hero 改挂 document.body（fixed，top = --bpv-hf-top + 8）并用 ResizeObserver 测高写 --bpv-hero-h；
      body > #viewport { top: calc(--bpv-hf-top + --bpv-hero-h + 16px) } 给 hero 让出真布局空间
      （高特异度压过 headerfit 的 #viewport top，不改 headerfit 文件；16px = 上下各 8px 留白）。
   数据 = 纯 BpvHost.getTree() 现算；只数真实节点（!灰 && !队员），按 6 态分桶。
   触发 = 初始化 + BpvHero.refresh() + 定向 click（.bpc/#bpv-hero 内，GLM#8）+ bpv-frame + window load → 排刷新 queueMicrotask；
   无网络/轮询/定时器；只 1 个量 hero 高的 ResizeObserver。
   折叠 = 会话级（不写本机存储）；全 createElement/textContent；theme token 全走 --at-* / --dsw-alias-*。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvHero) return; /* 幂等：同一文档重复注入只认第一份 */

  var host = window.BpvHost;
  if (!host || typeof host.getTree !== 'function') {
    try { console.warn('[bpv-hero] BpvHost 不在：no-op'); } catch (e) { }
    return;
  }

  var VERSION = 1;
  var 根 = null;
  var 引 = null;
  var 折叠 = false;
  var 排着 = false;
  var 占位观 = null;

  function 警(text) { try { console.warn('[bpv-hero] ' + text); } catch (e) { } }
  function 要素(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = String(text);
    return el;
  }

  function 注样式() {
    try {
      if (document.getElementById('bpv-hero-style')) return;
      var CSS = [
        '.bpv-hero { position:fixed; top:calc(var(--bpv-hf-top, 37px) + 8px); left:8px; right:8px; z-index:5; display:flex; gap:8px; align-items:stretch; box-sizing:border-box; cursor:default;',
        '  padding:8px 10px; border:1px solid var(--at-border-glass); border-radius:var(--at-radius-card);',
        '  background: var(--at-surface-hero, linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-bg-base,#1b1d21) 94%, transparent) 0%, color-mix(in srgb, var(--dsw-alias-state-business-primary,#4c6ef5) 8%, var(--dsw-alias-bg-base,#1b1d21)) 100%));',
        '  box-shadow: var(--at-shadow-hero, 0 14px 34px -12px color-mix(in srgb, var(--dsw-alias-state-business-primary,#4c6ef5) 22%, transparent), 0 2px 8px -2px color-mix(in srgb, var(--dsw-alias-label-primary,#a7adb8) 5%, transparent), var(--at-specular-top)); }',
        'body > #viewport { top: calc(var(--bpv-hf-top, 37px) + var(--bpv-hero-h, 0px) + 16px); }',
        '.bpv-hero-grid { flex:1; display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; min-width:0; }',
        '.bpv-hero-tile { display:flex; align-items:center; justify-content:space-between; gap:8px; min-width:0; padding:8px 11px;',
        '  border:1px solid var(--at-border-glass); border-radius:var(--at-radius-md, 12px); background:var(--at-surface-strong); box-shadow:var(--at-shadow-sm); }',
        '.bpv-hero-body { display:flex; flex-direction:column; gap:3px; min-width:0; flex:1 1 auto; }',
        '.bpv-hero-label { display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:600; color:var(--dsw-alias-label-tertiary,#8a8f98); white-space:nowrap; }',
        '.bpv-hero-dot { width:8px; height:8px; border-radius:50%; flex:none; background:var(--dsw-alias-state-business-primary,#4c6ef5); }',
        '.bpv-hero-dot[data-tone=success]{ background:var(--dsw-alias-state-success-primary,#69db7c); }',
        '.bpv-hero-dot[data-tone=indigo]{ background:color-mix(in srgb, var(--dsw-alias-state-business-primary,#4c6ef5) 78%, var(--dsw-alias-label-primary,#d7dade)); }',
        '.bpv-hero-dot[data-tone=sky]{ background:color-mix(in srgb, var(--dsw-alias-state-business-primary,#4c6ef5) 62%, var(--dsw-alias-state-success-primary,#69db7c)); }',
        '.bpv-hero-value { font-size:19px; font-weight:720; letter-spacing:-.02em; color:var(--dsw-alias-label-primary,#d7dade); }',
        '.bpv-hero-sub { font-size:11px; color:var(--dsw-alias-label-tertiary,#8a8f98); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }',
        '.bpv-hero-ring { position:relative; width:40px; height:40px; flex:none; }',
        '.bpv-hero-ring svg { display:block; width:100%; height:100%; transform:rotate(-90deg); }',
        '.bpv-hero-ring circle { fill:none; stroke-width:4.5; stroke-linecap:round; }',
        '.bpv-hero-ring-track { stroke:color-mix(in srgb, var(--dsw-alias-state-business-primary,#4c6ef5) 14%, var(--at-border-subtle,#2a2d33)); }',
        '.bpv-hero-ring-fill { stroke:var(--dsw-alias-state-business-primary,#4c6ef5); transition:stroke-dasharray 320ms var(--at-ease); }',
        '.bpv-hero-ring-fill[data-done=true]{ stroke:var(--dsw-alias-state-success-primary,#69db7c); }',
        '.bpv-hero-ring span { position:absolute; inset:0; display:grid; place-items:center; font-size:10px; font-weight:700; color:var(--dsw-alias-label-primary,#d7dade); }',
        '.bpv-hero-toggle { display:inline-flex; align-items:center; justify-content:center; gap:4px; flex:none; align-self:center; min-width:26px; min-height:28px; padding:2px 6px;',
        '  border:1px solid var(--at-border-glass); border-radius:var(--at-radius-sm, 10px); background:var(--at-surface-strong); box-shadow:var(--at-shadow-sm); color:var(--dsw-alias-label-secondary,#a7adb8); font:inherit; font-size:11.5px; font-weight:600; cursor:pointer; }',
        '.bpv-hero-toggle:hover { border-color:var(--at-accent-border); background:var(--at-accent-soft); color:var(--dsw-alias-state-business-primary,#7a95ff); }',
        '.bpv-hero-toggle:focus-visible { outline:2px solid var(--dsw-alias-state-business-primary,#4c6ef5); outline-offset:2px; }',
        '.bpv-hero-toggle-chevron { font-size:12px; line-height:1; }',
        '.bpv-hero-toggle-summary { display:none; font-size:11px; font-weight:700; white-space:nowrap; }',
        '.bpv-hero[data-collapsed] { right:auto; width:fit-content; max-width:calc(100% - 16px); padding:3px 4px; border-radius:var(--at-radius-pill); }',
        '.bpv-hero[data-collapsed] .bpv-hero-grid { display:none; }',
        '.bpv-hero[data-collapsed] .bpv-hero-toggle-summary { display:inline; }',
        '@media (max-width:640px){ .bpv-hero-grid{ grid-template-columns:repeat(2,minmax(0,1fr)); } }'
      ].join('\n');
      var tag = document.createElement('style');
      tag.id = 'bpv-hero-style';
      tag.textContent = CSS;
      (document.head || document.documentElement).appendChild(tag);
    } catch (e) { 警('注样式失败：' + ((e && e.message) || e)); }
  }

  function 读树算数() {
    var nodes = [];
    try {
      var 树 = host.getTree();
      nodes = (树 && Array.isArray(树.nodes)) ? 树.nodes : [];
    } catch (e) { nodes = []; }
    var c = { 总:0, 交了:0, 在做:0, 等你:0, 等节点:0, 停了:0, 没开始:0 };
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!n || n.灰 || n.队员) continue;
      c.总++;
      switch (n.状态) {
        case '交了': c.交了++; break;
        case '在做': c.在做++; break;
        case '等你': c.等你++; break;
        case '等节点': c.等节点++; break;
        case '停了': c.停了++; break;
        case '没开始': default: c.没开始++; break; /* 源树未知→没开始 */
      }
    }
    return c;
  }

  function 建() {
    注样式();
    根 = 要素('div', 'bpv-hero', null);
    根.id = 'bpv-hero';
    根.setAttribute('role', 'group');
    根.setAttribute('aria-label', '蓝图进度统计');
    var grid = 要素('div', 'bpv-hero-grid', null); grid.id = 'bpv-hero-grid';

    /* 1) 节点进度：label+dot / value / sub / ring */
    var 进度 = 要素('div', 'bpv-hero-tile bpv-hero-progress', null);
    进度.setAttribute('data-kpi', 'progress');
    var 进body = 要素('div', 'bpv-hero-body', null);
    var 进label = 要素('span', 'bpv-hero-label', null);
    var 进dot = 要素('span', 'bpv-hero-dot', null); 进dot.setAttribute('aria-hidden', 'true');
    进label.appendChild(进dot); 进label.appendChild(要素('span', 'bpv-hero-labeltext', '节点进度'));
    进body.appendChild(进label);
    var 进度值 = 要素('strong', 'bpv-hero-value', '0/0'); 进度值.id = 'bpv-hero-progress-value';
    进body.appendChild(进度值);
    var 进度副 = 要素('span', 'bpv-hero-sub', null); 进度副.id = 'bpv-hero-progress-sub';
    进body.appendChild(进度副);
    进度.appendChild(进body);

    var ring = 要素('div', 'bpv-hero-ring', null); ring.setAttribute('aria-hidden', 'true');
    var SVGNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 44 44'); svg.setAttribute('width', '40'); svg.setAttribute('height', '40'); svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    var track = document.createElementNS(SVGNS, 'circle');
    track.setAttribute('class', 'bpv-hero-ring-track'); track.setAttribute('cx', '22'); track.setAttribute('cy', '22'); track.setAttribute('r', '18');
    var fill = document.createElementNS(SVGNS, 'circle');
    fill.setAttribute('class', 'bpv-hero-ring-fill'); fill.setAttribute('cx', '22'); fill.setAttribute('cy', '22'); fill.setAttribute('r', '18');
    fill.setAttribute('pathLength', '100'); fill.setAttribute('stroke-dasharray', '0 100');
    svg.appendChild(track); svg.appendChild(fill);
    ring.appendChild(svg);
    var 环文 = 要素('span', null, '0%'); ring.appendChild(环文);
    进度.appendChild(ring);
    grid.appendChild(进度);

    /* 2-4) 在做 / 等你 / 停着 */
    function 建小卡(类名, 标签, tone) {
      var tile = 要素('div', 'bpv-hero-tile ' + 类名, null);
      var body = 要素('div', 'bpv-hero-body', null);
      var label = 要素('span', 'bpv-hero-label', null);
      var dot = 要素('span', 'bpv-hero-dot', null); dot.setAttribute('aria-hidden', 'true');
      if (tone) dot.setAttribute('data-tone', tone);
      label.appendChild(dot); label.appendChild(要素('span', 'bpv-hero-labeltext', 标签));
      body.appendChild(label);
      var value = 要素('strong', 'bpv-hero-value', '0'); body.appendChild(value);
      var sub = 要素('span', 'bpv-hero-sub', null); body.appendChild(sub);
      tile.appendChild(body); grid.appendChild(tile);
      return { tile: tile, value: value, sub: sub };
    }
    var 在做 = 建小卡('bpv-hero-running', '在做', 'success'); 在做.tile.setAttribute('data-kpi', 'running');
    var 等你 = 建小卡('bpv-hero-asking', '等你', 'indigo'); 等你.tile.setAttribute('data-kpi', 'asking');
    var 停着 = 建小卡('bpv-hero-stopped', '停着', 'sky'); 停着.tile.setAttribute('data-kpi', 'stopped');

    根.appendChild(grid);

    var toggle = document.createElement('button');
    toggle.type = 'button'; toggle.id = 'bpv-hero-toggle'; toggle.className = 'bpv-hero-toggle';
    toggle.setAttribute('aria-expanded', 'true'); toggle.setAttribute('aria-controls', 'bpv-hero-grid');
    var chev = 要素('span', 'bpv-hero-toggle-chevron', '▾'); chev.setAttribute('aria-hidden', 'true');
    var 摘要 = 要素('span', 'bpv-hero-toggle-summary', '0%');
    toggle.appendChild(chev); toggle.appendChild(摘要);
    根.appendChild(toggle);

    引 = { 进度值: 进度值, 进度副: 进度副, 环fill: fill, 环文: 环文, 在做: 在做, 等你: 等你, 停着: 停着, toggle: toggle, chev: chev, 摘要: 摘要 };
    toggle.addEventListener('click', function () { 折叠 = !折叠; 同步折叠(); });
    /* 顶栏之外：条内 pointerdown 不冒到 #viewport 的 pan（viewer.html:716；与 viewer-home 同手法） */
    根.addEventListener('pointerdown', function (e) { try { e.stopPropagation(); } catch (err) { } });

    document.body.appendChild(根); /* t121：移出 #viewport，固定占位（见 .bpv-hero top 与 body > #viewport） */
    同步折叠();
  }

  function 同步折叠() {
    if (!根 || !引) return;
    if (折叠) { 根.setAttribute('data-collapsed', 'true'); }
    else { 根.removeAttribute('data-collapsed'); }
    引.toggle.setAttribute('aria-expanded', 折叠 ? 'false' : 'true');
    引.toggle.setAttribute('aria-label', 折叠 ? '展开 KPI 条' : '收起 KPI 条');
    引.toggle.title = 折叠 ? '展开 KPI 条' : '收起 KPI 条';
    引.chev.textContent = 折叠 ? '▸' : '▾';
    同步占位();
  }

  function 同步占位() {
    if (!根) return;
    try {
      var h = Math.ceil(根.getBoundingClientRect().height);
      document.documentElement.style.setProperty('--bpv-hero-h', Math.max(0, h) + 'px');
    } catch (e) { 警('同步 --bpv-hero-h 失败：' + ((e && e.message) || e)); }
  }

  function 更新(c) {
    if (!引) return;
    var 总 = c.总, 交 = c.交了, 在做 = c.在做, 等你 = c.等你, 等节点 = c.等节点, 停 = c.停了, 没 = c.没开始;
    var pct = 总 ? Math.round(交 / 总 * 100) : 0;
    var 全交 = 总 > 0 && 交 === 总;
    引.进度值.textContent = 交 + '/' + 总;
    if (总) {
      引.进度副.textContent = '在做 ' + 在做 + ' · 等你 ' + 等你 + ' · 等节点 ' + 等节点;
      引.在做.value.textContent = String(在做); 引.在做.sub.textContent = '正在跑';
      引.等你.value.textContent = String(等你); 引.等你.sub.textContent = '待你回应';
      引.停着.value.textContent = String(停 + 没); 引.停着.sub.textContent = '停了 ' + 停 + ' · 没开始 ' + 没;
    } else {
      引.进度副.textContent = '';
      引.在做.value.textContent = '0'; 引.在做.sub.textContent = '';
      引.等你.value.textContent = '0'; 引.等你.sub.textContent = '';
      引.停着.value.textContent = '0'; 引.停着.sub.textContent = '';
    }
    引.环fill.setAttribute('stroke-dasharray', pct + ' 100');
    if (全交) 引.环fill.setAttribute('data-done', 'true'); else 引.环fill.removeAttribute('data-done');
    引.环文.textContent = pct + '%';
    引.摘要.textContent = pct + '%';
  }

  function 刷新() {
    var c = 读树算数();
    更新(c);
    同步占位();
    return c;
  }

  function 排刷新() {
    if (排着) return;
    排着 = true;
    var run = function () { 排着 = false; 刷新(); };
    try { if (typeof queueMicrotask === 'function') queueMicrotask(run); else Promise.resolve().then(run); }
    catch (e) { 排着 = false; 刷新(); }
  }

  function 启动() {
    var vp = document.getElementById('viewport');
    if (!vp) { 警('找不到 #viewport：no-op（不抛）'); return; }
    建();
    刷新();
    try {
      if (typeof ResizeObserver === 'function') {
        占位观 = new ResizeObserver(function () { 同步占位(); });
        占位观.observe(根);
      } else {
        window.addEventListener('resize', 同步占位);
      }
    } catch (e) {
      警('ResizeObserver 失败，退回 window resize：' + ((e && e.message) || e));
      占位观 = null;
      try { window.addEventListener('resize', 同步占位); } catch (e2) { }
    }
    try { window.addEventListener('bpv-frame', 排刷新); } catch (e) { }
    try { window.addEventListener('load', 排刷新); } catch (e) { }
    try {
      /* GLM#8 / W11·P2：document click 只是续命近似刷新——收窄：只在画布(.bpc)或 hero 自身里才排刷新，
         页头/对话框/其它区域点击直接早退（不再每次全页排刷新）。 */
      document.addEventListener('click', function (e) {
        var t = e && e.target;
        if (!t || typeof t.closest !== 'function' || !t.closest('.bpc, #bpv-hero')) return;
        排刷新();
      }, true);
    } catch (e) { }
    try { window.addEventListener('pagehide', function () { if (占位观) { try { 占位观.disconnect(); } catch (e) { } } }, { once: true }); } catch (e) { }
  }

  window.BpvHero = { version: VERSION, refresh: 刷新 };
  try { 启动(); } catch (error) { 警('初始化失败：' + ((error && error.message) || error)); }
})();
