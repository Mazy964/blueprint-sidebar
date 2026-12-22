/* Blueprint 侧栏 viewer 页内加号体系模块 —— assets/viewer-addplus.js（P2·J，BpvAdd v1，2026-12-21 writer-c）。
   契约=docs/p2-addplus-design.md（t38；上游取证行号均引自该文档）。
   三入口（设计 §2.1）：卡下加号（stage 层，砖底中-9/+6，上游 client.js:7840-7841 同款公式）=在该节点
   后面接一个；根排加号（根排尾 max右+12 垂直居中）=新开一个根；空图大加号（#viewport 层居中）=
   第一个节点。全部打开【既有 showNodeBox 表单】——主路=顶栏按钮代开 click()+DOM 补 #node-parent
   （零共享文件改动）；备选=BpvHost.加节点表单 接线（若队长收一行共享改动则模块自动优先直调）。
   候选砖滤 灰/队员/待删（上游 :6709/:7852 同款）；灰卡的『往方案里接』属方案审核模块域（v1 不做）。
   外置类型 v1（设计 §④）：每次模块开表单做一次 GET /bp-studio/api/platform?项目&加节点=1（同源
   credentials、no-store——**模块唯一新增网络**），value.外部们（就绪清单，键=executor）经硬编码
   executor→类型映射（claude_code→claude-code 等 7 项）给 #node-type 追加『外置·名』option；提交
   走表单自有 go()（类型原样 POST），服务端就绪闸兜底（平台入口:1121-1133，未就绪原文进状态栏）。
   同步（设计 §2.5）：恰 1 个 MutationObserver（#stage childList+subtree+style/class，回调内
   自激抑制=全为本模块加号钮的批次直接跳过）+bpv-frame 兜底；无 setInterval/常驻 setTimeout/
   EventSource。幂等加载；BpvAdd.lastOpened() 为验证口。
   冲突面（设计 §③）：加号钮 pointerdown stopPropagation（防 pan，上游 :7786 同款）；加号是
   button→拖节点模块排除表天然跳过；表单已开时 showNodeBox 只聚焦，模块随后补 #node-parent 重定向。 */
(function () {
  'use strict';
  if (window.BpvAdd) return; /* 幂等：同一文档重复注入只认第一份 */

  var VERSION = 1;
  var stage = null, viewport = null;
  var 卡钮们 = {};     /* node_id → button.bpv-card-add */
  var 根钮 = null;     /* #bpv-root-add */
  var 空钮 = null;     /* #bpv-empty-add（挂 #viewport） */
  var 观察器 = null;
  var 启用 = true;
  var lastOpenedRecord = null;

  /* 外部 agent 目录映射（设计 §④；源=blueprint-defaults/src/外部agent/目录.js Agent目录，
     键=executor（GET 外部们.键），值=POST 类型；claudeCode 两键不同形；未知键跳过不猜） */
  var 外置映射 = {
    codex: 'codex', claude_code: 'claude-code', antigravity: 'antigravity', pi: 'pi',
    'kimi-code': 'kimi-code', 'minimax-code': 'minimax-code', grok: 'grok'
  };

  function 警(text) { try { console.warn('[bpv-add] ' + text); } catch (e) { } }
  function 宿主() { return window.BpvHost && typeof window.BpvHost.平台操作 === 'function' ? window.BpvHost : null; }
  function 取树() { try { var h = 宿主(); return h && h.getTree ? h.getTree() : null; } catch (e) { return null; } }
  function 状态(text, tone) { try { var h = 宿主(); if (h && h.status) h.status(text, tone); } catch (e) { } }

  function 树节点(树, id) {
    if (!树 || !树.nodes) return null;
    for (var i = 0; i < 树.nodes.length; i++) if (String(树.nodes[i].node_id) === String(id)) return 树.nodes[i];
    return null;
  }
  function 母Of(n) { return n == null || n.上一层 == null || n.上一层 === '' ? null : String(n.上一层); }
  function 名Of(n) {
    var s = ((n && (n.号 || '')) + ' ' + (n && (n.名字 || ''))).trim();
    return s || String((n && n.node_id) || '');
  }
  function 能挂加号(n) { return !!n && !n.灰 && !n.队员 && n.待删 == null; } /* 上游 :6709/:7852 同款闸 */

  function 注样式() {
    if (document.getElementById('bpv-add-style')) return;
    var s = document.createElement('style');
    s.id = 'bpv-add-style';
    s.textContent = ''
      + '#bpv-empty-add{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:6;display:flex;align-items:center;gap:8px;'
      + 'padding:14px 22px;border-radius:999px;border:1px solid var(--at-accent-border,rgba(76,110,245,.26));'
      + 'background:var(--at-accent-soft,rgba(76,110,245,.1));color:var(--dsw-alias-label-primary,#d7dade);'
      + 'font:600 14px/1 system-ui,sans-serif;cursor:pointer;box-shadow:var(--at-shadow-sm,0 6px 18px -8px rgba(76,110,245,.13))}'
      + '#bpv-empty-add:hover{background:var(--at-accent-soft-hover,rgba(76,110,245,.17))}'
      + '#bpv-empty-add>i{font-style:normal;font-size:18px;color:var(--dsw-alias-state-business-primary,#4c6ef5)}'
      + '.bpc .bpv-card-add,.bpc #bpv-root-add{position:absolute;width:18px;height:18px;display:flex;align-items:center;justify-content:center;'
      + 'border-radius:6px;border:1px solid var(--at-accent-border,rgba(76,110,245,.26));'
      + 'background:var(--at-accent-soft,rgba(76,110,245,.1));color:var(--dsw-alias-state-business-primary,#4c6ef5);'
      + 'font:700 12px/1 system-ui,sans-serif;cursor:pointer;padding:0;z-index:4}'
      + '.bpc .bpv-card-add:hover,.bpc #bpv-root-add:hover{background:var(--at-accent-soft-hover,rgba(76,110,245,.17))}';
    (document.head || document.documentElement).appendChild(s);
  }
  /* ── 同步：三入口跟树走（设计 §2.2-2.5）── */
  function 砖们() {
    var 出 = [];
    try {
      var 们 = stage.querySelectorAll('.nbrick[data-brick]');
      for (var i = 0; i < 们.length; i++) 出.push(们[i]);
    } catch (e) { }
    return 出;
  }

  function 同步() {
    if (!启用 || !stage) return;
    var 树 = 取树();
    var 砖 = 砖们();
    /* 卡下加号：eligible 砖逐一挂/挪/撤（位置公式=上游 :7840-7841 竖排，DOM offset 即 stage 空间） */
    var 该有 = {};
    for (var i = 0; i < 砖.length; i++) {
      var el = 砖[i], id = el.getAttribute('data-brick');
      var 节 = 树节点(树, id);
      if (!节 || !能挂加号(节)) continue;
      该有[id] = true;
      var 钮 = 卡钮们[id];
      if (!钮) {
        钮 = document.createElement('button');
        钮.type = 'button';
        钮.className = 'bpv-card-add';
        钮.setAttribute('data-node', id);
        (function (钮, id) {
          钮.addEventListener('pointerdown', function (e) { try { e.stopPropagation(); } catch (err) { } }); /* 防 pan（上游 :7786 同款） */
          钮.addEventListener('click', function (e) {
            try { e.stopPropagation(); } catch (err) { }
            开表单(id, 钮, '卡下');
          });
        })(钮, id);
        stage.appendChild(钮);
        卡钮们[id] = 钮;
      }
      var 名 = 名Of(节);
      钮.textContent = '＋';
      var 标 = '在 ' + 名 + ' 后面接一个节点';
      钮.title = 标;
      钮.setAttribute('aria-label', 标);
      钮.style.left = Math.round(el.offsetLeft + el.offsetWidth / 2 - 9) + 'px';
      钮.style.top = Math.round(el.offsetTop + el.offsetHeight + 6) + 'px';
    }
    for (var k in 卡钮们) {
      if (!该有[k]) { try { 卡钮们[k].remove(); } catch (e) { } delete 卡钮们[k]; }
    }
    /* 根排加号：根排尾（max 右+12，根行垂直居中-9）；无可见根即藏 */
    var 根们 = [];
    for (var j = 0; j < 砖.length; j++) {
      var id2 = 砖[j].getAttribute('data-brick');
      var n2 = 树节点(树, id2);
      if (n2 && 母Of(n2) === null && !n2.灰 && !n2.队员 && n2.待删 == null) 根们.push(砖[j]);
    }
    if (根钮) {
      if (根们.length) {
        var 右 = -Infinity, 顶 = Infinity, 底 = -Infinity;
        for (var g = 0; g < 根们.length; g++) {
          右 = Math.max(右, 根们[g].offsetLeft + 根们[g].offsetWidth);
          顶 = Math.min(顶, 根们[g].offsetTop);
          底 = Math.max(底, 根们[g].offsetTop + 根们[g].offsetHeight);
        }
        根钮.style.display = '';
        根钮.style.left = Math.round(右 + 12) + 'px';
        根钮.style.top = Math.round((顶 + 底) / 2 - 9) + 'px';
      } else 根钮.style.display = 'none';
    }
    /* 空图大加号：项目在 + 树在 + 0 节点（设计 §2.2；无项目/读失败态不出现） */
    if (空钮) {
      var h = 宿主();
      var 显 = !!(h && h.getProject && h.getProject() && 树 && 树.nodes && 树.nodes.length === 0);
      空钮.style.display = 显 ? '' : 'none';
    }
  }

  function 是自家(el) {
    return !!(el && el.tagName === 'BUTTON' &&
      (el.id === 'bpv-root-add' || el.id === 'bpv-empty-add' ||
        (el.classList && typeof el.classList.contains === 'function' && el.classList.contains('bpv-card-add'))));
  }

  function 挂观察器() {
    try {
      观察器 = new MutationObserver(function (记录们) {
        /* 自激抑制：本批 mutation 全落在自家加号钮上（同步时写 left/top/label）→ 跳过，防回环 */
        var 全家 = true;
        for (var i = 0; i < 记录们.length; i++) {
          if (!是自家(记录们[i].target)) { 全家 = false; break; }
        }
        if (!全家) 同步(); /* 有非自家变更（canvas 渲染）才同步；全自家批次=自激，跳过 */
      });
      观察器.observe(stage, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    } catch (error) { 警('MutationObserver 挂不上：' + ((error && error.message) || error)); }
  }
  /* ── 开表单（设计 §2.1 主路/备选 + §2.7 轻量贴位）── */
  function 开表单(母号, 加号el, 入口) {
    var h = 宿主();
    if (!h) return;
    lastOpenedRecord = { 入口: 入口 || '', 母: 母号 || null, at: Date.now() };
    /* 备选接线（设计 §⑥ 一行）：BpvHost.加节点表单 在则直调（六参 prefill 中的 母号 走第三参） */
    if (typeof h.加节点表单 === 'function') {
      try { h.加节点表单(null, null, 母号 || null); return; } catch (error) { 警('接线开表单失败：' + ((error && error.message) || error)); }
    }
    /* 主路：顶栏按钮代开——项目守卫/表单构建/异步模型与大师目录全复用 viewer 自有逻辑 */
    if (!h.getProject || !h.getProject()) { 状态('先选中一个项目再加节点', 'warn'); return; }
    var btn = document.getElementById('addnode');
    if (!btn) { 警('顶栏 #addnode 不在，主路开不了表单'); return; }
    btn.click(); /* viewer.html:992-995：同步建 #node-box（或已开只聚焦） */
    var box = document.getElementById('node-box');
    var sel = box && box.querySelector('#node-parent');
    if (sel) { try { sel.value = 母号 || ''; } catch (e) { } }
    var 名框 = box && box.querySelector('#node-name');
    if (名框) { try { 名框.focus(); } catch (e) { } }
    void 补外置(box);
    if (加号el && box) 贴位(加号el, box);
  }

  /* 贴加号钳位（设计 §2.7：非上游投影式，如实轻量）——空图大加号走默认位不动 */
  function 贴位(加号el, box) {
    try {
      var r = 加号el.getBoundingClientRect();
      if (!r || !r.width) return;
      var vw = window.innerWidth || 1200, vh = window.innerHeight || 800;
      var 左 = Math.max(10, Math.min(r.right + 8, vw - 330));
      var 上 = Math.max(41, Math.min(r.top - 8, vh - 520));
      box.style.left = Math.round(左) + 'px';
      box.style.top = Math.round(上) + 'px';
    } catch (e) { }
  }

  /* ── 外置类型 v1（设计 §④）：读就绪清单 → 给 #node-type 追加外置 option ── */
  async function 补外置(box) {
    var h = 宿主();
    if (!h || !box) return;
    var 项目 = h.getProject && h.getProject();
    if (!项目) return;
    var sel = box.querySelector('#node-type');
    if (!sel) return;
    try {
      var 问 = new URLSearchParams({ 项目: 项目, 加节点: '1' });
      var resp = await fetch('/bp-studio/api/platform?' + 问.toString(), { credentials: 'same-origin', cache: 'no-store' });
      var data = null;
      try { data = await resp.json(); } catch (parseError) { }
      if (!data || !data.ok || !data.value) return;
      var 外部们 = data.value.外部们;
      if (!Array.isArray(外部们)) return;
      /* 表单中途被关/换新（id 变）就放弃这次补——补旧表单没有意义 */
      if (document.getElementById('node-box') !== box) return;
      for (var i = 0; i < 外部们.length; i++) {
        var 项 = 外部们[i] || {};
        var 类型 = 外置映射[String(项.键)];
        if (!类型) continue; /* 未知 executor：跳过不猜 */
        if (sel.querySelector('option[value="' + 类型 + '"]')) continue;
        var o = document.createElement('option');
        o.value = 类型;
        o.textContent = '外置·' + String(项.名字 || 类型);
        o.title = '交给 ' + String(项.名字 || 类型) + ' 做（就绪中）；提交走既有表单，服务端再核就绪';
        sel.appendChild(o);
      }
    } catch (error) { 警('外置清单读取失败（下拉不加外置项）：' + ((error && error.message) || error)); }
  }

  /* ── 常驻元素（根钮/空钮）与初始化 ── */
  function 建根钮() {
    根钮 = document.createElement('button');
    根钮.type = 'button';
    根钮.id = 'bpv-root-add';
    根钮.className = 'bpv-root-add';
    根钮.textContent = '＋';
    根钮.title = '在根排新开一个节点';
    根钮.setAttribute('aria-label', '在根排新开一个节点');
    根钮.addEventListener('pointerdown', function (e) { try { e.stopPropagation(); } catch (err) { } });
    根钮.addEventListener('click', function (e) {
      try { e.stopPropagation(); } catch (err) { }
      开表单(null, 根钮, '根排');
    });
    根钮.style.display = 'none';
    stage.appendChild(根钮);
  }

  function 建空钮() {
    空钮 = document.createElement('button');
    空钮.type = 'button';
    空钮.id = 'bpv-empty-add';
    /* J-L1（t68 顺修）：常量 innerHTML→createElement+textContent（DOM 结构/样式同原：i『＋』+ span『加第一个节点』），去掉 innerHTML。 */
    var 空I = document.createElement('i');
    空I.textContent = '＋';
    var 空字 = document.createElement('span');
    空字.textContent = '加第一个节点';
    空钮.appendChild(空I);
    空钮.appendChild(空字);
    空钮.title = '加第一个节点（开加节点表单，根层）';
    空钮.setAttribute('aria-label', '加第一个节点');
    空钮.addEventListener('pointerdown', function (e) { try { e.stopPropagation(); } catch (err) { } });
    空钮.addEventListener('click', function () { 开表单(null, null, '空图'); });
    空钮.style.display = 'none';
    viewport.appendChild(空钮);
  }

  function 初始化() {
    stage = document.getElementById('stage');
    viewport = document.getElementById('viewport');
    if (!stage || !viewport) { 警('#stage/#viewport 不在，加号体系模块挂起'); return; }
    注样式();
    建根钮();
    建空钮();
    挂观察器();
    window.addEventListener('bpv-frame', function () { 同步(); }); /* SSE 帧兜底（设计 §2.5） */
    window.addEventListener('pagehide', 收场, { once: true }); /* J-L2（t68 顺修）：离页收场（见 收场()） */
    同步();
  }

  /* J-L2（t68 顺修）：pagehide once 收场——观察器断开、摘三类加号钮（根钮/空钮/所有卡钮）、清空引用（照 planreview 收场同款）。 */
  function 收场() {
    try { if (观察器) 观察器.disconnect(); } catch (e) { }
    观察器 = null;
    try { if (根钮) 根钮.remove(); } catch (e) { }
    try { if (空钮) 空钮.remove(); } catch (e) { }
    for (var k in 卡钮们) { try { 卡钮们[k].remove(); } catch (e) { } }
    卡钮们 = {};
    根钮 = null; 空钮 = null;
  }

  window.BpvAdd = {
    version: VERSION,
    enabled: function (v) {
      if (v === undefined) return 启用;
      启用 = !!v;
      同步();
      return 启用;
    },
    lastOpened: function () { return lastOpenedRecord ? JSON.parse(JSON.stringify(lastOpenedRecord)) : null; },
    buttons: function () { return Object.keys(卡钮们); }
  };
  初始化();
})();
