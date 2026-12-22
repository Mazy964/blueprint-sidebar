/* Blueprint 侧栏 viewer·对话阅读面 M1（W13·C，assets/viewer-convo.js，window.BpvConvo v1，2026-12-22 writer-ds2，t172）。
   契约 = docs/w13-convo-design.md（134 行）；v43 挂载点 viewer.html:132（defer，404 静默）；纯新增、零共享改动。
   入口 = #stage capture dblclick → .nbrick[data-brick] → getTree().nodes 找 node.会话（不动单击=进 DSH）；
   只读：开一次 1× GET /bp-studio/api/history?session&要=对话&首屏=1（0 POST/0 介入/0 轮询/0 observer）；
   M1 渲染 = message(user/assistant) 连续正文 + blueprint.turn_tail 分隔 + blueprint.ask 金纸条；其余跳过。
   三重 stale 守卫：换开（当前.dialog !== dlg）/项目切走（getProject() !== 项目 → dlg.close()）/dlg 已关；
   dialog 关闭（Esc/native/×/backdrop）→ close→清理 remove；全 createElement/textContent（无 innerHTML）。 */
(function () {
  'use strict';
  if (window.BpvConvo) return; /* 幂等：同一文档重复加载只认第一份 */

  var 前缀 = '[bpv-convo] ';
  function 声(text) { try { console.info(前缀 + text); } catch (e) { } }

  var host = null;
  try { host = window.BpvHost || null; } catch (e) { host = null; }
  if (!host ||
      typeof host.getTree !== 'function' ||
      typeof host.getProject !== 'function' ||
      typeof host.status !== 'function') {
    声('BpvHost 缺 getTree/getProject/status：no-op');
    return;
  }

  var 当前 = null; /* { session, dialog } */

  function 节点Of(id) {
    if (id == null || id === '') return null;
    try {
      var tree = host.getTree();
      var nodes = (tree && tree.nodes) || [];
      for (var i = 0; i < nodes.length; i++) {
        if (nodes[i] && String(nodes[i].node_id) === String(id)) return nodes[i];
      }
    } catch (e) { }
    return null;
  }

  function 标题Of(node) {
    var 号 = node && node.号 != null ? String(node.号) : (node && node.node_id != null ? String(node.node_id) : '');
    var 名 = node && node.名字 != null ? String(node.名字) : '';
    return [号, 名].filter(Boolean).join(' · ') || '对话';
  }

  var 样式 = [
    'dialog.bpv-convo { width: min(720px, calc(100vw - 32px)); max-width: calc(100vw - 24px); max-height: min(84vh, 800px); box-sizing: border-box; padding: 0; border: 1px solid var(--at-border-glass); border-radius: var(--at-radius-card); background: var(--at-surface-card); color: var(--dsw-alias-label-primary, #d7dade); box-shadow: var(--at-shadow-card); overflow: hidden; }',
    'dialog.bpv-convo[open] { display: flex; flex-direction: column; }',
    'dialog.bpv-convo::backdrop { background: rgba(0, 0, 0, .42); }',
    '.bpv-convo-head { flex: none; display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-bottom: 1px solid var(--at-border-subtle, #2a2d33); }',
    '.bpv-convo-title { margin: 0; min-width: 0; font-size: 13px; font-weight: 650; color: var(--dsw-alias-label-primary, #d7dade); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
    '.bpv-convo-close { margin-left: auto; flex: none; border: 0; background: transparent; color: var(--dsw-alias-label-secondary, #a7adb8); font-size: 18px; line-height: 1; padding: 3px 8px; border-radius: 8px; cursor: pointer; }',
    '.bpv-convo-close:hover { background: var(--at-pill-muted-bg); }',
    '.bpv-convo-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 14px 16px 18px; }',
    '.bpv-convo-body { display: flex; flex-direction: column; gap: 10px; white-space: pre-wrap; font-size: 13px; line-height: 1.65; color: var(--dsw-alias-label-primary, #d7dade); }',
    '.bpv-convo-said { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }',
    '.bpv-convo-said[data-role="user"] { color: var(--dsw-alias-label-secondary, #a7adb8); }',
    '.bpv-convo-tail { flex: none; width: 100%; height: 0; margin: 2px 0; border: 0; border-top: 1px solid var(--at-border-subtle, #2a2d33); }',
    '.bpv-convo-ask { border: 1px solid var(--st-ask-rail, #F2601C); border-left: 3px solid var(--st-ask-rail, #F2601C); border-radius: 10px; background: var(--st-ask-paper, #FFF0E6); color: var(--st-ask-ink, #3A1400); padding: 10px 12px; }',
    '.bpv-convo-ask-head { font-size: 11px; font-weight: 700; letter-spacing: .04em; color: var(--st-ask-rail, #F2601C); margin-bottom: 4px; }',
    '.bpv-convo-ask-body { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 13px; line-height: 1.6; }',
    '.bpv-convo-note { margin: 0; white-space: pre-wrap; color: var(--dsw-alias-label-secondary, #a7adb8); }'
  ].join('\n');

  function 注样式() {
    try {
      if (document.getElementById('bpv-convo-style')) return;
      var tag = document.createElement('style');
      tag.id = 'bpv-convo-style';
      tag.textContent = 样式;
      (document.head || document.documentElement).appendChild(tag);
    } catch (e) { /* 样式注入失败只影响观感 */ }
  }

  function 清空(el) {
    try { while (el && el.firstChild) el.removeChild(el.firstChild); } catch (e) { }
  }

  function 写note(dlg, text) {
    var 体 = null;
    try { 体 = dlg.querySelector('.bpv-convo-body'); } catch (e) { }
    if (!体) return;
    清空(体);
    var p = document.createElement('p');
    p.className = 'bpv-convo-note';
    p.textContent = String(text == null ? '' : text);
    体.appendChild(p);
  }

  function 正文文本(m) {
    if (!m) return '';
    var c = m.content;
    if (typeof c === 'string') return c.trim();
    if (!Array.isArray(c)) return '';
    var parts = [];
    for (var i = 0; i < c.length; i++) {
      var b = c[i];
      if (b && b.type === 'text' && typeof b.text === 'string') parts.push(b.text);
    }
    return parts.join('\n').trim();
  }

  function 问文(entry) {
    var 行 = [];
    var qs = Array.isArray(entry.questions) ? entry.questions : [];
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i];
      if (!q) continue;
      if (typeof q === 'string') { 行.push(q); continue; }
      if (q.header != null && q.header !== '') 行.push(String(q.header));
      if (q.question != null && q.question !== '') 行.push(String(q.question));
      else if (q.text != null) 行.push(String(q.text));
      if (q.detail != null && q.detail !== '') 行.push(String(q.detail));
      var opts = Array.isArray(q.options) ? q.options : [];
      var labels = [];
      for (var j = 0; j < opts.length; j++) {
        var o = opts[j];
        var label = typeof o === 'string' ? o : (o && (o.label != null ? o.label : o.text));
        if (label != null && label !== '') labels.push(String(label));
      }
      if (labels.length) 行.push(labels.join(' / '));
    }
    if (!行.length) {
      if (entry.kind === 'approval') {
        if (entry.toolName != null) 行.push('它要用 ' + String(entry.toolName) + '。准不准？');
        if (entry.reason != null) 行.push(String(entry.reason));
      }
      if (!行.length && entry.question != null) 行.push(String(entry.question));
      if (!行.length && entry.text != null) 行.push(String(entry.text));
    }
    return 行.join('\n') || '（问题正文缺失）';
  }

  function 画问(entry) {
    var 盒 = document.createElement('div');
    盒.className = 'bpv-convo-ask';
    if (entry.kind != null) 盒.setAttribute('data-kind', String(entry.kind));
    var 头 = document.createElement('div'); 头.className = 'bpv-convo-ask-head'; 头.textContent = '等你回答';
    var 身 = document.createElement('div'); 身.className = 'bpv-convo-ask-body'; 身.textContent = 问文(entry);
    盒.appendChild(头); 盒.appendChild(身);
    return 盒;
  }

  function draw(dlg, entries, node) {
    var 体 = null;
    try { 体 = dlg.querySelector('.bpv-convo-body'); } catch (e) { }
    if (!体) return;
    清空(体);
    for (var i = 0; i < (entries || []).length; i++) {
      var e = entries[i];
      if (!e || typeof e !== 'object') continue;
      if (e.type === 'message') {
        var m = e.message;
        if (!m || (m.role !== 'user' && m.role !== 'assistant')) continue;
        var 文 = 正文文本(m);
        if (!文) continue;
        var p = document.createElement('p');
        p.className = 'bpv-convo-said';
        p.setAttribute('data-role', m.role);
        p.textContent = 文;
        体.appendChild(p);
      } else if (e.type === 'blueprint.turn_tail') {
        var hr = document.createElement('hr');
        hr.className = 'bpv-convo-tail';
        hr.setAttribute('aria-hidden', 'true');
        体.appendChild(hr);
      } else if (e.type === 'blueprint.ask') {
        体.appendChild(画问(e));
      }
      /* 其余（过程组/材料/阶段线/SYS/元信息）：M1 跳过，M2+ 再做。 */
    }
  }

  function 清理(dlg) {
    try { if (dlg.parentNode) dlg.parentNode.removeChild(dlg); } catch (e) { }
    if (当前 && 当前.dialog === dlg) 当前 = null;
  }

  function 建dialog(node) {
    var dlg = document.createElement('dialog');
    dlg.id = 'bpv-convo-dialog';
    dlg.className = 'bpv-convo';
    dlg.setAttribute('aria-label', '对话阅读');
    var head = document.createElement('header'); head.className = 'bpv-convo-head';
    var title = document.createElement('h2'); title.className = 'bpv-convo-title'; title.textContent = 标题Of(node);
    var close = document.createElement('button'); close.type = 'button'; close.className = 'bpv-convo-close';
    close.textContent = '×'; close.setAttribute('aria-label', '关闭对话');
    close.addEventListener('click', function () { try { dlg.close(); } catch (e) { } });
    head.appendChild(title); head.appendChild(close);
    var scroll = document.createElement('div'); scroll.className = 'bpv-convo-scroll';
    var 体 = document.createElement('div'); 体.className = 'bpv-convo-body'; 体.textContent = '读对话…';
    scroll.appendChild(体);
    dlg.appendChild(head); dlg.appendChild(scroll);
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) { try { dlg.close(); } catch (e) { } } });
    dlg.addEventListener('close', function () { 清理(dlg); });
    return dlg;
  }

  function 活(dlg) {
    return !!(当前 && 当前.dialog === dlg && dlg.open !== false && dlg.isConnected !== false);
  }

  function 项目切走(dlg, 项目) {
    var 现在 = null;
    try { 现在 = host.getProject(); } catch (e) { }
    if (现在 === 项目) return false;
    try { dlg.close(); } catch (e) { }
    return true;
  }

  async function 读(session, dlg, 项目, node) {
    var 体 = null;
    try { 体 = dlg.querySelector('.bpv-convo-body'); } catch (e) { }
    if (体) 体.textContent = '读对话…';
    var resp = null;
    try {
      resp = await fetch('/bp-studio/api/history?' + new URLSearchParams({ session: session, 要: '对话', 首屏: '1' }),
        { credentials: 'same-origin', cache: 'no-store' });
    } catch (error) {
      if (!活(dlg)) return;
      写note(dlg, '读对话失败：' + ((error && error.message) || error));
      return;
    }
    if (!活(dlg)) return; /* 换开 / 已关 */
    if (项目切走(dlg, 项目)) return;
    if (!resp.ok) { 写note(dlg, '读对话失败：HTTP ' + resp.status); return; }
    var data = null;
    try { data = await resp.json(); } catch (error) {
      if (!活(dlg)) return;
      写note(dlg, '读对话失败：响应不是合法 JSON');
      return;
    }
    if (!活(dlg)) return; /* 换开 / 已关 */
    if (项目切走(dlg, 项目)) return;
    if (data && data.ok === false) { 写note(dlg, data.message || '未知错误'); return; }
    if (data && data.note) { 写note(dlg, data.note); return; }
    draw(dlg, (data && data.entries) || [], node);
  }

  function 开(session, node) {
    if (当前) {
      var 旧 = 当前.dialog;
      当前 = null; /* 先断开旧读的归属；旧 close 事件后到的清理不得误清新的 当前 */
      try { 旧.close(); } catch (e) { }
    }
    var 项目 = host.getProject();
    var dlg = 建dialog(node);
    document.body.appendChild(dlg);
    try { dlg.showModal(); } catch (error) {
      try { if (dlg.parentNode) dlg.parentNode.removeChild(dlg); } catch (e) { }
      host.status('打开对话阅读失败：' + ((error && error.message) || error), 'error');
      return;
    }
    当前 = { session: session, dialog: dlg };
    void 读(session, dlg, 项目, node);
  }

  window.BpvConvo = { version: 1, open: 开 };
  注样式();
  var stage = null;
  try { stage = document.getElementById('stage'); } catch (e) { }
  if (stage) {
    stage.addEventListener('dblclick', function (e) {
      var 卡 = e && e.target && e.target.closest ? e.target.closest('.nbrick[data-brick]') : null;
      if (!卡) return;
      var id = 卡.getAttribute('data-brick');
      var node = 节点Of(id);
      if (!node || !node.会话) { host.status('这个节点还没开对话', 'warn'); return; }
      void 开(node.会话, node);
    }, true);
  }
})();
