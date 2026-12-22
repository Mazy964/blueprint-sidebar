/* Blueprint 侧栏 viewer 页内模块·插槽页（P4·R，assets/viewer-slot.js，window.BpvSlot v1，2026-12-21 writer-ds，t78）。
   契约 = docs/p5-slot-design.md（t74）。上游：canvas 2.0.10 卡片扳手已 11-26 撤（client.js:830-831），
   我方 viewer.html:483-486 没传 onOpenPlugins 无左窗；v1 入口=顶栏自注入「插槽」钮→dialog（节点下拉）。
   读 = 模块自有同源 GET /bp-studio/api/platform?项目=<path> → 平台视图（目录 + 节点们.插件们/不要们）。
   写 = 固定 node:<编号> 层三动作（走 BpvHost.平台操作，自动带项目；成功直接用返回完整平台视图重画，不 loadTree）：
     拿走 {动作:'拿走', 编号, 插件, 层:'node:<编号>'}（首击确认，再击才发）；
     放回 {动作:'放回', 插件, 层:不要项.在范围}（仅 在范围===node:<编号> 的给按钮）；
     装   {动作:'装', 位置:'node:<编号>', 插件:'架子:<原名>'}（架子候选）。
   不做：改条/新条/卸/存到层/设置/底座/专家层/虚拟块/块现在的字/轮询/砖上扳手（见设计 §5）。
   资源：1 个 style、1 个顶栏钮、dialog 元素级监听（随 close→remove 回收）；无定时器/Observer/EventSource。
   XSS：全 createElement + textContent/value/title；不用 innerHTML。幂等双载只看 window.BpvSlot。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvSlot) return; /* 幂等：同一文档重复注入只认第一份 */

  var host = window.BpvHost;
  if (!host || typeof host.getProject !== 'function' || typeof host.平台操作 !== 'function') {
    try { console.warn('[bpv-slot] BpvHost 不在（独立打开/主脚本未就绪）：no-op'); } catch (e) { }
    return;
  }

  var VERSION = 1;
  var POSITIONS = ['节点前', '轮前', '轮中', '轮后'];
  var POS_TITLE = { '节点前': '节点前', '轮前': '轮前 · 挑一块', '轮中': '轮中 · 到点', '轮后': '轮后 · 停前', '未知': '未知位置（目录缺失）' };

  var dlg = null;        /* dialog#bpv-slot-dialog */
  var els = null;        /* 当前 dialog 内的元素引用集合 */
  var view = null;       /* 平台视图 value */
  var 当前编号 = null;   /* 当前节点编号字符串 */
  var 选块 = null;       /* 有效块 plugin id | 'off:'+plugin | null */
  var 待确认 = null;     /* 拿走二击确认 key：编号|plugin */
  var 选架子 = '';       /* #bpv-slot-shelf 选中的 名（'架子:…'） */
  var 忙 = false;        /* 写请求在飞 */
  var 读中 = false;      /* GET 在飞 */
  var 未载状态 = '读取平台视图…';
  var rev = 0;           /* GET 序号（过期响应丢弃） */

  function 警(text) { try { console.warn('[bpv-slot] ' + text); } catch (e) { } }
  function 状态(text, tone) { try { host.status(text, tone); } catch (e) { } }
  function 要素(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = String(text);
    return el;
  }
  function 清空(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }

  function 节点们() { return view && Array.isArray(view.节点们) ? view.节点们 : []; }
  function 找节(编号) {
    if (编号 == null || 编号 === '') return null;
    var 们 = 节点们();
    for (var i = 0; i < 们.length; i++) if (String((们[i] || {}).编号) === String(编号)) return 们[i];
    return null;
  }
  function 目录表() {
    var m = {};
    if (view && Array.isArray(view.目录)) {
      for (var i = 0; i < view.目录.length; i++) {
        var c = view.目录[i];
        if (c && c.名 != null) m[String(c.名)] = c;
      }
    }
    return m;
  }
  function 默认节点(起始) {
    var 们 = 节点们();
    if (起始 != null && String(起始) !== '' && 找节(起始)) return String(起始);
    try {
      if (window.BpvNav && typeof window.BpvNav.state === 'function') {
        var st = window.BpvNav.state();
        if (st && st.session) {
          for (var i = 0; i < 们.length; i++) if (String((们[i] || {}).会话 || '') === String(st.session)) return String(们[i].编号);
        }
      }
    } catch (e) { }
    return 们.length ? String(们[0].编号) : null;
  }
  function 块位置(cat) {
    if (cat) {
      var p = String(cat.位置 || '');
      if (POSITIONS.indexOf(p) >= 0) return p;
      var hs = Array.isArray(cat.钩们) ? cat.钩们 : [];
      var has = function (k) { for (var i = 0; i < hs.length; i++) if (hs[i] && hs[i].时机 === k) return true; return false; };
      if (has('tactic')) return '轮前';
      if (has('start') || has('after-compaction')) return '节点前';
      if (has('turn-end') || has('finish')) return '轮后';
      if (hs.length) return '轮中';
    }
    return '未知';
  }
  function 键(节, pid) { return String((节 && 节.编号) == null ? '' : 节.编号) + '|' + String(pid || ''); }
  function 选块在(节, key) {
    if (!节 || !key) return false;
    var off = key.indexOf('off:') === 0;
    var pid = off ? key.slice(4) : key;
    var 列 = off ? (Array.isArray(节.不要们) ? 节.不要们 : []) : (Array.isArray(节.插件们) ? 节.插件们 : []);
    for (var i = 0; i < 列.length; i++) if (String((列[i] || {}).plugin || '') === pid) return true;
    return false;
  }
  function 标题Of(plugin) {
    var c = 目录表()[String(plugin || '')];
    return c && c.标题 ? String(c.标题) : String(plugin || '');
  }
  function 写消息(text, tone) {
    if (!els || !els.msg) return;
    els.msg.textContent = text == null ? '' : String(text);
    try { if (tone) els.msg.setAttribute('data-tone', tone); else els.msg.removeAttribute('data-tone'); } catch (e) { }
  }

  /* ── 架子候选：目录里 架子:… / 非底座 / 错们空 / 适用含本节点类型 / 原名未被本节点（有效或不要）占用 ── */
  function 架子候选(节, 目录) {
    var 有 = {};
    var i, c, lst;
    lst = Array.isArray(节.插件们) ? 节.插件们 : [];
    for (i = 0; i < lst.length; i++) { c = 目录[String((lst[i] || {}).plugin || '')]; if (c) 有[String(c.原名 || c.名 || '')] = true; }
    lst = Array.isArray(节.不要们) ? 节.不要们 : [];
    for (i = 0; i < lst.length; i++) { c = 目录[String((lst[i] || {}).plugin || '')]; if (c) 有[String(c.原名 || c.名 || '')] = true; }
    var out = [];
    var keys = Object.keys(目录);
    for (i = 0; i < keys.length; i++) {
      var x = 目录[keys[i]];
      if (!x) continue;
      var 名 = String(x.名 || '');
      if (名.indexOf('架子:') !== 0) continue;
      if (x.底座) continue;
      if (Array.isArray(x.错们) && x.错们.length) continue;
      if (x.适用) {
        if (!Array.isArray(x.适用) || x.适用.indexOf(String(节.类型 || '')) < 0) continue;
      }
      var 原 = String(x.原名 || 名.slice(3));
      if (有[原]) continue;
      out.push(x);
    }
    return out;
  }

  /* ── dialog 构建 / 清理 ── */
  function 建dialog() {
    var d = document.createElement('dialog');
    d.className = 'bpv-dialog';
    d.id = 'bpv-slot-dialog';
    d.setAttribute('aria-labelledby', 'bpv-slot-title');
    var card = 要素('div', 'bpv-card bpv-slot-shell', null);
    var head = 要素('div', 'bpv-slot-head', null);
    var h = 要素('h3', 'bpv-title', '插槽');
    h.id = 'bpv-slot-title';
    var nodeSel = document.createElement('select');
    nodeSel.id = 'bpv-slot-node'; nodeSel.className = 'bpv-select bpv-slot-node';
    nodeSel.setAttribute('aria-label', '节点'); nodeSel.title = '选择节点';
    nodeSel.addEventListener('change', function () {
      当前编号 = String(nodeSel.value || '');
      选块 = null; 待确认 = null; 选架子 = '';
      画();
    });
    var refreshBtn = document.createElement('button');
    refreshBtn.type = 'button'; refreshBtn.id = 'bpv-slot-refresh'; refreshBtn.className = 'bpv-btn';
    refreshBtn.textContent = '刷新'; refreshBtn.title = '重新读取平台视图';
    refreshBtn.addEventListener('click', function () { 刷新(); });
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button'; closeBtn.id = 'bpv-slot-close'; closeBtn.className = 'bpv-btn';
    closeBtn.textContent = '×'; closeBtn.title = '关闭（Esc）'; closeBtn.setAttribute('aria-label', '关闭');
    closeBtn.addEventListener('click', 关);
    head.appendChild(h); head.appendChild(nodeSel); head.appendChild(refreshBtn); head.appendChild(closeBtn);
    var sub = 要素('p', 'bpv-note bpv-slot-sub', null); sub.id = 'bpv-slot-sub';
    var msg = 要素('p', 'bpv-note bpv-slot-msg', null); msg.id = 'bpv-slot-msg';
    msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
    var body = 要素('div', 'bpv-slot-body', null); body.id = 'bpv-slot-body';
    var detail = 要素('div', 'bpv-slot-detail', null); detail.id = 'bpv-slot-detail'; detail.setAttribute('tabindex', '-1');
    card.appendChild(head); card.appendChild(sub); card.appendChild(msg); card.appendChild(body); card.appendChild(detail);
    d.appendChild(card);
    d.addEventListener('close', 清理, { once: true });
    d.addEventListener('click', function (e) { if (e && e.target === d) 关(); });
    dlg = d;
    els = { card: card, nodeSel: nodeSel, refresh: refreshBtn, close: closeBtn, sub: sub, msg: msg,
      body: body, detail: detail, shelf: null, add: null };
    document.body.appendChild(d);
    try { d.showModal(); } catch (e) {
      警('dialog.showModal 失败：' + ((e && e.message) || e));
      清理();
      return false;
    }
    try { nodeSel.focus(); } catch (e) { }
    return true;
  }

  function 清理() {
    ++rev;
    var d = dlg;
    dlg = null; els = null; view = null; 当前编号 = null; 选块 = null; 待确认 = null; 选架子 = '';
    忙 = false; 读中 = false; 未载状态 = '读取平台视图…';
    try { if (d && d.parentNode) d.parentNode.removeChild(d); } catch (e) { }
  }
  function 关() {
    var d = dlg;
    if (!d) return;
    try { if (d.open) d.close(); else 清理(); } catch (e) { 清理(); }
  }

  /* ── 读视图：GET /bp-studio/api/platform?项目=… ── */
  async function 读视图(项目, 起始编号, 保留选块) {
    var my = ++rev;
    读中 = true;
    if (els) 写消息('读取平台视图…', '');
    var url = '/bp-studio/api/platform?' + new URLSearchParams({ 项目: 项目 }).toString();
    try {
      var resp = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
      var data = null;
      try { data = await resp.json(); } catch (parseError) { }
      if (my !== rev || !dlg) return;
      if (host.getProject() !== 项目) { 读中 = false; 写消息('项目已切换：请点刷新重读', 'warn'); return; }
      if (!resp.ok) throw new Error((data && data.message) || ('HTTP ' + resp.status));
      if (!data || data.ok !== true) throw new Error((data && data.message) || '读取失败');
      var v = data.value;
      if (!v) throw new Error('这个文件夹不是 Blueprint 项目');
      if (!Array.isArray(v.节点们) || !Array.isArray(v.目录)) throw new Error('平台视图形状不认识（后端旧？）');
      var oldSel = 保留选块 ? 选块 : null;
      view = v; 待确认 = null; 读中 = false; 未载状态 = '';
      var want = 起始编号 != null ? String(起始编号) : '';
      if (want && 找节(want)) 当前编号 = want;
      else if (保留选块 && 当前编号 && 找节(当前编号)) { /* 保留当前节点 */ }
      else 当前编号 = 默认节点('');
      选块 = null;
      if (oldSel) {
        var sec = 找节(当前编号);
        if (sec && 选块在(sec, oldSel)) 选块 = oldSel;
      }
      画();
      写消息('', '');
    } catch (e) {
      if (my !== rev || !dlg) return;
      读中 = false;
      var m = '读插槽失败：' + ((e && e.message) || String(e));
      if (!view) { 未载状态 = m; 画(); }
      写消息(m, 'error');
      状态(m, 'error');
    }
  }

  function 刷新() {
    if (!dlg || 读中) return;
    var 项目 = host.getProject();
    if (!项目) { 状态('先选中一个项目', 'warn'); return; }
    void 读视图(项目, 当前编号, true);
  }

  /* ── 画：下拉/摘要/4 位置/不要/架子/告警/详情 ── */
  function 画() {
    if (!dlg || !els) return;
    var body = els.body;
    var 滚动 = body.scrollTop || 0;
    var 们 = 节点们();
    if (当前编号 != null && !找节(当前编号)) 当前编号 = null;
    if (当前编号 == null && 们.length) 当前编号 = 默认节点('');
    /* 节点下拉 */
    清空(els.nodeSel);
    if (!们.length) {
      var o0 = document.createElement('option'); o0.value = ''; o0.disabled = true; o0.textContent = '（还没有节点）';
      els.nodeSel.appendChild(o0); els.nodeSel.disabled = true;
    } else {
      for (var i = 0; i < 们.length; i++) {
        var n = 们[i] || {};
        var op = document.createElement('option'); op.value = String(n.编号 == null ? '' : n.编号);
        op.textContent = String(n.编号 || '') + ' ' + String(n.名字 || '');
        els.nodeSel.appendChild(op);
      }
      els.nodeSel.disabled = false;
      if (当前编号 != null) els.nodeSel.value = String(当前编号);
    }
    var 节 = 找节(当前编号);
    if (view) {
      els.sub.textContent = '预设 ' + String(view.预设 == null ? '—' : view.预设) +
        (节 ? (' · ' + String(节.编号 || '') + ' · ' + String(节.类型 || '') + (节.大师 ? ' · ' + String(节.大师) : '') +
          ' · ' + (Array.isArray(节.插件们) ? 节.插件们.length : 0) + ' 个有效块 · ' +
          (Array.isArray(节.不要们) ? 节.不要们.length : 0) + ' 个不要') : '');
    } else {
      els.sub.textContent = '';
    }
    清空(body);
    els.shelf = null; els.add = null;
    if (!view) {
      清空(els.detail);
      body.appendChild(要素('p', 'bpv-slot-empty', 未载状态 || '读取平台视图…'));
      body.scrollTop = 滚动;
      return;
    }
    if (!节) {
      清空(els.detail);
      body.appendChild(要素('p', 'bpv-slot-empty', '这个项目还没有节点。'));
      body.scrollTop = 滚动;
      return;
    }
    var 目录 = 目录表();
    var groups = { '节点前': [], '轮前': [], '轮中': [], '轮后': [], '未知': [] };
    var plugs = Array.isArray(节.插件们) ? 节.插件们 : [];
    for (var j = 0; j < plugs.length; j++) {
      var it = plugs[j]; if (!it) continue;
      var pid = String(it.plugin || ''); if (!pid) continue;
      groups[块位置(目录[pid])].push(it);
    }
    for (var p = 0; p < POSITIONS.length; p++) body.appendChild(建段(POSITIONS[p], groups[POSITIONS[p]], 目录));
    if (groups['未知'].length) body.appendChild(建段('未知', groups['未知'], 目录));
    body.appendChild(建不要段(节, 目录));
    body.appendChild(建架子段(节, 目录));
    /* 只读告警：目录错们 + 目录缺失 */
    var 错告 = [];
    var keys = Object.keys(目录);
    for (var w = 0; w < keys.length; w++) {
      var c = 目录[keys[w]];
      if (c && Array.isArray(c.错们) && c.错们.length) 错告.push(String(c.标题 || c.名 || keys[w]) + '：' + c.错们.join('；'));
    }
    var miss = [];
    for (var q = 0; q < plugs.length; q++) {
      var pid2 = String((plugs[q] || {}).plugin || '');
      if (pid2 && !目录[pid2] && miss.indexOf(pid2) < 0) miss.push(pid2);
    }
    var offs2 = Array.isArray(节.不要们) ? 节.不要们 : [];
    for (var q2 = 0; q2 < offs2.length; q2++) {
      var pid3 = String((offs2[q2] || {}).plugin || '');
      if (pid3 && !目录[pid3] && miss.indexOf(pid3) < 0) miss.push(pid3);
    }
    var 告文 = [];
    if (错告.length) 告文.push('目录里有问题（' + 错告.length + '）：' + 错告.join(' ｜ '));
    if (miss.length) 告文.push('目录里找不到这些块：' + miss.join('、'));
    var wEl = 要素('p', 'bpv-note bpv-slot-warn', 告文.join(' ｜ '));
    wEl.id = 'bpv-slot-warn';
    body.appendChild(wEl);
    画详情(节, 目录);
    body.scrollTop = 滚动;
  }

  function 建段(pos, items, 目录) {
    var sec = 要素('section', 'bpv-slot-sec', null);
    sec.setAttribute('data-pos', pos);
    sec.appendChild(要素('h4', 'bpv-slot-h4', POS_TITLE[pos] || pos));
    var chips = 要素('div', 'bpv-slot-chips', null);
    if (!items || !items.length) chips.appendChild(要素('span', 'bpv-slot-empty', '（没有）'));
    else for (var i = 0; i < items.length; i++) chips.appendChild(建chip(items[i], 目录, false));
    sec.appendChild(chips);
    return sec;
  }
  function 建不要段(节, 目录) {
    var offs = Array.isArray(节.不要们) ? 节.不要们 : [];
    var sec = 要素('section', 'bpv-slot-sec', null);
    sec.id = 'bpv-slot-off'; sec.setAttribute('data-pos', '不要');
    sec.appendChild(要素('h4', 'bpv-slot-h4', '这个节点不要的（' + offs.length + '）'));
    var chips = 要素('div', 'bpv-slot-chips', null);
    if (!offs.length) chips.appendChild(要素('span', 'bpv-slot-empty', '（没有）'));
    else for (var i = 0; i < offs.length; i++) chips.appendChild(建chip(offs[i], 目录, true));
    sec.appendChild(chips);
    return sec;
  }
  function 建chip(it, 目录, isOff) {
    it = it || {};
    var plugin = String((it && it.plugin) || '');
    var cat = 目录[plugin] || null;
    var 题 = cat && cat.标题 ? String(cat.标题) : plugin;
    var key = isOff ? ('off:' + plugin) : plugin;
    var sel = 选块 === key;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'bpv-slot-chip' + (sel ? ' is-sel' : '') + (!isOff && it.盖号 ? ' is-over' : '');
    b.setAttribute('data-plugin', plugin);
    if (isOff) b.setAttribute('data-off', '1');
    b.setAttribute('aria-pressed', sel ? 'true' : 'false');
    b.appendChild(要素('span', 'bpv-slot-chip-title', 题));
    var bad = isOff ? String(it.在 || it.在范围 || '') : String(it.来自 || '');
    if (bad) b.appendChild(要素('i', 'bpv-slot-badge', bad));
    if (!isOff && it.盖号) {
      var ov = 要素('i', 'bpv-slot-over', '盖');
      ov.title = '盖住了「' + String(it.盖 || it.盖号) + '」的一份';
      b.appendChild(ov);
    }
    b.title = 题 + (isOff ? (' · 在「' + bad + '」不要') : (bad ? ' · 来自 ' + bad : '')) + (cat && cat.一句 ? ' · ' + String(cat.一句) : '');
    b.addEventListener('click', function () {
      选块 = key; 待确认 = null;
      画();
      try { if (els && els.detail) els.detail.focus(); } catch (e) { }
    });
    return b;
  }
  function 建架子段(节, 目录) {
    var sec = 要素('div', 'bpv-slot-addsec', null);
    var lab = document.createElement('label');
    lab.className = 'bpv-slot-addlab'; lab.setAttribute('for', 'bpv-slot-shelf'); lab.textContent = '从架子插一块到本节点';
    var sel = document.createElement('select');
    sel.id = 'bpv-slot-shelf'; sel.className = 'bpv-select bpv-slot-shelf'; sel.setAttribute('aria-label', '从架子插一块到本节点');
    var cands = 架子候选(节, 目录);
    if (!cands.length) {
      var oe = document.createElement('option'); oe.value = ''; oe.disabled = true; oe.textContent = '（没有可加的块）';
      sel.appendChild(oe); sel.disabled = true; 选架子 = '';
    } else {
      var o0 = document.createElement('option'); o0.value = ''; o0.textContent = '（选一块）';
      sel.appendChild(o0);
      var still = false;
      for (var i = 0; i < cands.length; i++) {
        var c = cands[i];
        var op = document.createElement('option'); op.value = String(c.名 || ''); op.textContent = String(c.标题 || c.名 || '');
        if (c.一句) op.title = String(c.一句);
        sel.appendChild(op);
        if (选架子 && String(c.名) === 选架子) still = true;
      }
      if (!still) 选架子 = '';
      sel.value = still ? 选架子 : '';
      sel.disabled = false;
      sel.addEventListener('change', function () {
        选架子 = String(sel.value || '');
        if (els && els.add) els.add.disabled = 忙 || !选架子;
      });
    }
    var add = document.createElement('button');
    add.type = 'button'; add.id = 'bpv-slot-add'; add.className = 'bpv-btn bpv-slot-add';
    add.textContent = '插上'; add.title = '把选中的架子块插到本节点（只这个节点那层）';
    add.disabled = 忙 || sel.disabled || !sel.value;
    add.addEventListener('click', 装架子);
    els.shelf = sel; els.add = add;
    sec.appendChild(lab); sec.appendChild(sel); sec.appendChild(add);
    return sec;
  }

  function 画详情(节, 目录) {
    var d = els.detail;
    清空(d);
    if (!选块) {
      d.appendChild(要素('p', 'bpv-slot-empty', '点一块看它说的字；选中有效块可「这个节点不要它」，选中不要项可「放回」。'));
      return;
    }
    var isOff = 选块.indexOf('off:') === 0;
    var pid = isOff ? 选块.slice(4) : 选块;
    var list = isOff ? (Array.isArray(节.不要们) ? 节.不要们 : []) : (Array.isArray(节.插件们) ? 节.插件们 : []);
    var it = null;
    for (var i = 0; i < list.length; i++) if (String((list[i] || {}).plugin || '') === pid) { it = list[i]; break; }
    if (!it) {
      选块 = null;
      d.appendChild(要素('p', 'bpv-slot-empty', '这一块已经不在了。'));
      return;
    }
    var cat = 目录[pid] || null;
    var 题 = cat && cat.标题 ? String(cat.标题) : pid;
    var h = document.createElement('h4'); h.id = 'bpv-slot-detail-title'; h.className = 'bpv-slot-h4'; h.textContent = 题; d.appendChild(h);
    var pos = 块位置(cat);
    var metaText = '位置：' + (pos === '未知' ? '未知' : String(POS_TITLE[pos] || pos)) + ' · ' +
      (isOff ? ('在「' + String(it.在 || it.在范围 || '') + '」不要 · 更远来自：' + String(it.来自 || '—'))
             : ('来自：' + String(it.来自 || '—')));
    if (!isOff && it.盖号) metaText += ' · 盖住了「' + String(it.盖 || it.盖号) + '」的一份';
    if (cat && Array.isArray(cat.设置) && cat.设置.length) metaText += ' · 设置 ' + cat.设置.length + ' 项（v1 只读）';
    var meta = 要素('p', 'bpv-note bpv-slot-meta', metaText); meta.id = 'bpv-slot-detail-meta'; d.appendChild(meta);
    var sum = 要素('p', 'bpv-note bpv-slot-summary', cat && cat.一句 ? String(cat.一句) : '（没有一句话说明）');
    sum.id = 'bpv-slot-detail-summary'; d.appendChild(sum);
    var words = 要素('div', 'bpv-slot-words', null); words.id = 'bpv-slot-detail-words';
    if (!cat) {
      words.appendChild(要素('p', 'bpv-slot-empty', '目录里找不到这一块（只显示 plugin id）。'));
    } else if (Array.isArray(cat.字们) && cat.字们.length) {
      for (var j = 0; j < cat.字们.length; j++) {
        var z = cat.字们[j] || {};
        var wrap = 要素('div', 'bpv-slot-word', null);
        wrap.appendChild(要素('div', 'bpv-slot-wordname', String(z.文件 || '放什么')));
        var pre = document.createElement('pre'); pre.className = 'bpv-slot-pre';
        pre.textContent = String(z.文 == null ? '' : z.文);
        wrap.appendChild(pre); words.appendChild(wrap);
      }
    } else if (cat.程序) {
      words.appendChild(要素('p', 'bpv-slot-empty', '程序现拼的块（无自带文字）。'));
    } else {
      words.appendChild(要素('p', 'bpv-slot-empty', '这一块没有可展示的字。'));
    }
    d.appendChild(words);
    if (cat && Array.isArray(cat.错们) && cat.错们.length) d.appendChild(要素('p', 'bpv-note bpv-slot-error', '目录错们：' + cat.错们.join('；')));
    var actions = 要素('div', 'bpv-slot-actions', null); actions.id = 'bpv-slot-detail-actions';
    if (!isOff) {
      var armed = 待确认 === 键(节, pid);
      var btn = document.createElement('button'); btn.type = 'button'; btn.id = 'bpv-slot-remove';
      btn.className = 'bpv-btn bpv-slot-remove' + (armed ? ' bpv-btn-danger' : '');
      btn.textContent = armed ? '再点一次确认：这个节点不要它' : '这个节点不要它';
      btn.title = '只在这个节点标「不要」（写 node:' + String(节.编号) + ' 层；可放回）';
      btn.disabled = 忙;
      btn.addEventListener('click', function () { 请求拿走(节, it); });
      actions.appendChild(btn);
      actions.appendChild(要素('span', 'bpv-note bpv-slot-actions-note', '只影响这个节点（node:' + String(节.编号) + ' 层）'));
    } else if (String(it.在范围 || '') === 'node:' + String(节.编号)) {
      var rb = document.createElement('button'); rb.type = 'button'; rb.id = 'bpv-slot-restore'; rb.className = 'bpv-btn bpv-slot-restore';
      rb.textContent = '放回'; rb.title = '去掉这个节点层的「不要」，恢复收到更远那一份'; rb.disabled = 忙;
      rb.addEventListener('click', function () { 请求放回(节, it); });
      actions.appendChild(rb);
    } else {
      actions.appendChild(要素('span', 'bpv-note bpv-slot-actions-note',
        '在「' + String(it.在 || it.在范围 || '') + '」这一层不要的（不是本节点层，v1 不放回）'));
    }
    d.appendChild(actions);
  }

  function 请求拿走(节, item) {
    if (!节 || !item || 忙) return;
    var 编号 = String(节.编号 || ''), plugin = String(item.plugin || '');
    if (!编号 || !plugin) return;
    var k = 键(节, plugin);
    if (待确认 !== k) { 待确认 = k; 画(); return; }
    待确认 = null;
    var 题 = 标题Of(plugin);
    void 发起写({ 动作: '拿走', 编号: 编号, 插件: plugin, 层: 'node:' + 编号 }, function (v) {
      选块 = null;
      var 记号 = !!(v && v.结果 && v.结果.记号 === true);
      return 记号 ? ('已在这个节点标「不要」：' + 题 + '（更远层还有这一块）') : ('已把这个节点的这一块拿掉：' + 题);
    });
  }
  function 请求放回(节, item) {
    if (!节 || !item || 忙) return;
    var 层 = String(item.在范围 || '');
    if (层 !== 'node:' + String(节.编号 || '')) return;
    var pid = String(item.plugin || ''); if (!pid) return;
    var 题 = 标题Of(pid);
    待确认 = null;
    void 发起写({ 动作: '放回', 插件: pid, 层: 层 }, function (v) {
      var 节2 = 找节(当前编号);
      选块 = (节2 && 选块在(节2, pid)) ? pid : null;
      return '已放回：' + 题;
    });
  }
  function 装架子() {
    if (忙) return;
    var 节 = 找节(当前编号); if (!节) return;
    var 名 = els && els.shelf ? String(els.shelf.value || '') : '';
    if (!名) { 写消息('先选一块架子上的块', 'warn'); 状态('先选一块架子上的块', 'warn'); return; }
    var 题 = (目录表()[名] && 目录表()[名].标题) || 名;
    选架子 = 名; 待确认 = null;
    void 发起写({ 动作: '装', 位置: 'node:' + String(节.编号 || ''), 插件: 名 }, function (v) {
      选架子 = '';
      var 新号 = (v && v.结果 && typeof v.结果.插件 === 'string') ? v.结果.插件 : '';
      var 节2 = 找节(当前编号);
      if (新号 && 节2 && 选块在(节2, 新号)) 选块 = 新号; else 选块 = null;
      return '已插上：' + 题;
    });
  }

  /* 写操作：全走 BpvHost.平台操作（自动带 项目）；成功 view=果.value（=新平台视图+结果）→ 重画；失败原文。 */
  async function 发起写(body, 成功后) {
    if (忙) return;
    var 项目 = host.getProject();
    if (!项目) { 状态('先选中一个项目', 'warn'); return; }
    var d0 = dlg;
    忙 = true; 待确认 = null;
    画();
    var 果;
    try { 果 = await host.平台操作(body); }
    catch (e) { 果 = { ok: false, message: (e && e.message) || String(e) }; }
    if (!d0 || dlg !== d0 || !d0.open || host.getProject() !== 项目) {
      if (dlg === d0 && d0 && d0.open) { 忙 = false; 画(); }
      return;
    }
    if (!果 || 果.ok !== true) {
      忙 = false;
      var m = (果 && 果.message) || '平台操作没有返回成功';
      写消息('插槽操作失败：' + m, 'error');
      状态('插槽操作失败：' + m, 'error');
      画();
      return;
    }
    var v = 果.value;
    if (!v || !Array.isArray(v.节点们) || !Array.isArray(v.目录)) {
      忙 = false;
      await 读视图(项目, 当前编号, true);
      return;
    }
    view = v;
    忙 = false;
    var 文案 = '';
    try { 文案 = 成功后 ? String(成功后(v) || '') : '已保存'; } catch (e) { 文案 = '已保存'; }
    画();
    if (文案) { 写消息(文案, 'ok'); 状态(文案, 'success'); }
  }

  function 开(起始编号) {
    var 项目 = host.getProject();
    if (!项目) { 状态('先选中一个项目', 'warn'); return; }
    if (dlg && dlg.open) {
      if (起始编号 != null && 找节(起始编号)) {
        当前编号 = String(起始编号); 选块 = null; 待确认 = null; 选架子 = '';
        画();
      }
      try { if (els && els.nodeSel) els.nodeSel.focus(); } catch (e) { }
      return;
    }
    if (dlg) 清理();
    if (!建dialog()) return;
    view = null; 当前编号 = (起始编号 != null && String(起始编号) !== '') ? String(起始编号) : null;
    选块 = null; 待确认 = null; 选架子 = ''; 忙 = false; 读中 = false;
    未载状态 = '读取平台视图…';
    画();
    void 读视图(项目, 起始编号 != null ? String(起始编号) : '', false);
  }

  /* ── 样式（新 .bpv-slot-* 类；只用 viewer 已有的 --at-… / --dsw-alias-… 令牌）── */
  function 注样式() {
    try {
      if (document.getElementById('bpv-slot-style')) return;
      var tag = document.createElement('style');
      tag.id = 'bpv-slot-style';
      tag.textContent = [
        '.bpv-slot-shell { width:min(760px, calc(100vw - 24px)); max-height:86vh; display:flex; flex-direction:column; gap:8px; }',
        '.bpv-slot-head { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }',
        '.bpv-slot-node { flex:0 1 220px; width:auto; min-width:120px; }',
        '.bpv-slot-sub { min-height:18px; }',
        '.bpv-slot-msg { min-height:18px; }',
        '.bpv-slot-msg[data-tone="error"] { color:var(--dsw-alias-state-error-primary,#ff8787); }',
        '.bpv-slot-msg[data-tone="ok"] { color:var(--dsw-alias-state-success-primary,#69db7c); }',
        '.bpv-slot-msg[data-tone="warn"] { color:var(--dsw-alias-state-warn-primary,#ffc078); }',
        '.bpv-slot-body { display:flex; flex-direction:column; gap:10px; overflow:auto; max-height:46vh; min-height:60px; padding-right:2px; }',
        '.bpv-slot-sec { border:1px solid var(--at-border-subtle); border-radius:12px; padding:8px 10px; background:var(--at-surface-soft); }',
        '.bpv-slot-h4 { margin:0 0 6px; font-size:12px; font-weight:600; color:var(--dsw-alias-label-secondary,#a7adb8); }',
        '.bpv-slot-chips { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }',
        '.bpv-slot-chip { display:inline-flex; align-items:center; gap:5px; border:1px solid var(--at-border-subtle); border-radius:var(--at-radius-pill,999px); background:var(--at-surface-strong); color:var(--dsw-alias-label-primary,#d7dade); font:inherit; font-size:12px; font-weight:560; padding:4px 10px; cursor:pointer; }',
        '.bpv-slot-chip:hover { border-color:var(--at-accent-border); background:var(--at-accent-soft); }',
        '.bpv-slot-chip.is-sel { border-color:var(--dsw-alias-state-business-primary,#4c6ef5); background:var(--at-accent-soft); }',
        '.bpv-slot-chip.is-over { box-shadow: inset -3px 0 0 var(--at-accent-border, rgba(76,110,245,.3)); }',
        '.bpv-slot-badge { font-style:normal; font-size:10.5px; opacity:.82; color:var(--dsw-alias-label-secondary,#a7adb8); border:1px solid var(--at-border-subtle); border-radius:999px; padding:0 5px; font-family:var(--at-font-mono,ui-monospace,Consolas,monospace); }',
        '.bpv-slot-over { font-style:normal; font-size:10.5px; color:var(--dsw-alias-state-warn-primary,#ffc078); }',
        '.bpv-slot-empty { margin:0; color:var(--dsw-alias-label-tertiary,#8a8f98); font-size:12px; line-height:1.5; }',
        '.bpv-slot-addsec { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }',
        '.bpv-slot-addlab { font-size:12px; color:var(--dsw-alias-label-secondary,#a7adb8); }',
        '.bpv-slot-shelf { flex:1 1 180px; width:auto; min-width:120px; }',
        '.bpv-slot-warn { color:var(--dsw-alias-state-warn-primary,#ffc078); }',
        '.bpv-slot-warn:empty { display:none; }',
        '.bpv-slot-detail { border-top:1px solid var(--at-border-subtle); padding-top:8px; display:flex; flex-direction:column; gap:6px; overflow:auto; max-height:30vh; outline:none; }',
        '.bpv-slot-meta { margin:0; }',
        '.bpv-slot-summary { margin:0; }',
        '.bpv-slot-wordname { font-size:11px; color:var(--dsw-alias-label-tertiary,#8a8f98); margin-top:4px; font-family:var(--at-font-mono,ui-monospace,Consolas,monospace); }',
        '.bpv-slot-pre { margin:4px 0 0; white-space:pre-wrap; word-break:break-word; background:var(--at-surface-recessed); border:1px solid var(--at-border-subtle); border-radius:8px; padding:8px 10px; font:11.5px/1.55 var(--at-font-mono,ui-monospace,Consolas,monospace); max-height:170px; overflow:auto; }',
        '.bpv-slot-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }',
        '.bpv-slot-actions-note { font-size:11.5px; }',
        '.bpv-slot-error { color:var(--dsw-alias-state-error-primary,#ff8787); }',
        '.bpv-slot-chip:focus-visible, .bpv-slot-entry:focus-visible { outline:2px solid var(--dsw-alias-state-business-primary,#4c6ef5); outline-offset:2px; }'
      ].join('\n');
      (document.head || document.documentElement).appendChild(tag);
    } catch (e) { /* 样式失败只影响观感 */ }
  }

  /* ── 顶栏入口 + pagehide 收场 + 公共面 ── */
  function 初始化() {
    注样式();
    var st = document.getElementById('status');
    var inbox = document.getElementById('inbox');
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'bpv-slot-entry'; btn.className = 'bpv-slot-entry';
    btn.textContent = '插槽'; btn.title = '插槽：看这个节点收到的块（prompt）；这个节点要不要';
    btn.addEventListener('click', function () {
      if (!host.getProject()) { 状态('先选中一个项目', 'warn'); return; }
      开();
    });
    if (!st || !st.parentNode) {
      var header = document.querySelector('header');
      if (!header) { 警('找不到 header/#status：入口不挂（BpvSlot.open 仍可直调）'); return; }
      header.appendChild(btn);
    } else if (inbox && inbox.parentNode === st.parentNode) {
      st.parentNode.insertBefore(btn, inbox.nextSibling);
    } else {
      st.parentNode.insertBefore(btn, st);
    }
    try {
      window.addEventListener('pagehide', function () { if (dlg) 关(); }, { once: true });
    } catch (e) { }
  }

  window.BpvSlot = { version: VERSION, open: 开, close: 关, refresh: 刷新 };
  try { 初始化(); } catch (error) {
    警('初始化失败：' + ((error && error.message) || error));
  }
})();
