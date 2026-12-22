/* Blueprint 侧栏 viewer 页内模块·媒体页（P5·T，assets/viewer-media.js，window.BpvMedia v1，2026-12-22 writer-ds，t98）。
   契约 = docs/p6-media-design.md（t94）。
   入口：顶栏自注入 button#bpv-media-entry「媒体」（#status 之前）→ dialog#bpv-media-dialog。
   v1 两页签（只读）：大师 GET /bp-studio/api/masters → value.大师们；技能 GET /bp-studio/api/skills[?项目=]
     → 行们；点一行 GET /bp-studio/api/skills/body?名&文件[&项目] → 文 放 <pre>。
   不做（设计 §6）：软件/子代理/API 三页；全部写；来源标（设计未要求）；轮询（零定时器）。
   读通道 = 模块自有同源 fetch（credentials same-origin, cache no-store）；BpvHost 只读 getProject/status。
   资源：1 style + 1 顶栏钮 + dialog 元素级监听（close→remove 回收）；0 定时器/轮询/长连接/观察器。
   全 createElement + textContent/value/title，不拼 HTML 字符串。stale = rev 序号 + dlg 存活 + host.getProject() 三重。
   幂等：window.BpvMedia 已存在即 return；BpvHost 缺席 no-op。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvMedia) return; /* 幂等：同一文档重复注入只认第一份 */

  var host = window.BpvHost;
  if (!host || typeof host.getProject !== 'function') {
    try { console.warn('[bpv-media] BpvHost 不在（独立打开/主脚本未就绪）：no-op'); } catch (e) { }
    return;
  }

  var VERSION = 1;
  var 端点 = { 大师: '/bp-studio/api/masters', 技能: '/bp-studio/api/skills', 正文: '/bp-studio/api/skills/body' };
  var dlg = null;       /* dialog#bpv-media-dialog */
  var els = null;       /* 当前 dialog 元素引用 */
  var 当前页 = 'master';  /* 'master' | 'skills' */
  var rev = 0;          /* GET 序号：过期响应丢弃 */

  function 警(text) { try { console.warn('[bpv-media] ' + text); } catch (e) { } }
  function 状态(text, tone) { try { if (typeof host.status === 'function') host.status(text, tone); } catch (e) { } }
  function 要素(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = String(text);
    return el;
  }
  function 清空(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }
  function 当前项目() { try { return String(host.getProject() || ''); } catch (e) { return ''; } }
  function 写消息(text, tone) {
    if (!els || !els.msg) return;
    els.msg.textContent = text == null ? '' : String(text);
    try { if (tone) els.msg.setAttribute('data-tone', tone); else els.msg.removeAttribute('data-tone'); } catch (e) { }
  }
  function 读失败(文字) {
    if (!els) return;
    清空(els.body);
    els.body.appendChild(要素('p', 'bpv-media-empty', '读取失败：' + String(文字 || '')));
    写消息(String(文字 || '读取失败'), 'error');
    状态(String(文字 || '读取失败'), 'error');
  }

  /* 唯一 fetch 点：GET，same-origin/no-store；信封 {ok:true,…} / {ok:false,message}；不抛。 */
  async function 取数据(url) {
    try {
      var resp = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
      var data = null;
      try { data = await resp.json(); } catch (parseError) { }
      if (!resp.ok) return { ok: false, message: (data && data.message) || ('HTTP ' + resp.status) };
      if (!data || typeof data !== 'object') return { ok: false, message: '返回不是 JSON' };
      if (data.ok !== true) return { ok: false, message: (data && data.message) || '读取失败' };
      return { ok: true, data: data };
    } catch (error) { return { ok: false, message: (error && error.message) || String(error) }; }
  }

  /* 模型（大师行.模型：null / {provider,model,reasoningEffort?}）→ 一行可读字；不编造。 */
  function 模型字(m) {
    if (m == null || m === '') return '';
    if (typeof m === 'string') return m;
    if (typeof m === 'object') {
      var parts = [];
      if (m.provider) parts.push(String(m.provider));
      if (m.model) parts.push(String(m.model));
      var s = parts.join('/');
      if (m.reasoningEffort) s += (s ? ' · ' : '') + String(m.reasoningEffort);
      if (!s) { try { s = JSON.stringify(m); } catch (e) { s = '[模型]'; } }
      return s;
    }
    return String(m);
  }

  /* ── dialog 构建 / 页签 / 清理 ── */
  function 建dialog() {
    var d = document.createElement('dialog');
    d.className = 'bpv-dialog';
    d.id = 'bpv-media-dialog';
    d.setAttribute('aria-labelledby', 'bpv-media-title');
    var card = 要素('div', 'bpv-card bpv-media-shell', null);
    var head = 要素('div', 'bpv-media-head', null);
    var h = 要素('h3', 'bpv-title', '媒体');
    h.id = 'bpv-media-title';
    var tabs = 要素('div', 'bpv-media-tabs', null);
    var tabMaster = document.createElement('button');
    tabMaster.type = 'button'; tabMaster.id = 'bpv-media-tab-master'; tabMaster.className = 'bpv-btn bpv-media-tab';
    tabMaster.textContent = '大师'; tabMaster.setAttribute('aria-pressed', 'true');
    tabMaster.addEventListener('click', function () { 切页签('master'); });
    var tabSkills = document.createElement('button');
    tabSkills.type = 'button'; tabSkills.id = 'bpv-media-tab-skills'; tabSkills.className = 'bpv-btn bpv-media-tab';
    tabSkills.textContent = '技能'; tabSkills.setAttribute('aria-pressed', 'false');
    tabSkills.addEventListener('click', function () { 切页签('skills'); });
    tabs.appendChild(tabMaster); tabs.appendChild(tabSkills);
    var spacer = 要素('span', 'bpv-media-spacer', null);
    var refreshBtn = document.createElement('button');
    refreshBtn.type = 'button'; refreshBtn.id = 'bpv-media-refresh'; refreshBtn.className = 'bpv-btn';
    refreshBtn.textContent = '刷新'; refreshBtn.title = '重新读取当前页';
    refreshBtn.addEventListener('click', function () { 刷新(); });
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button'; closeBtn.id = 'bpv-media-close'; closeBtn.className = 'bpv-btn';
    closeBtn.textContent = '×'; closeBtn.title = '关闭（Esc）'; closeBtn.setAttribute('aria-label', '关闭');
    closeBtn.addEventListener('click', 关);
    head.appendChild(h); head.appendChild(tabs); head.appendChild(spacer); head.appendChild(refreshBtn); head.appendChild(closeBtn);
    var msg = 要素('p', 'bpv-note bpv-media-msg', null);
    msg.id = 'bpv-media-msg'; msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
    var body = 要素('div', 'bpv-media-body', null); body.id = 'bpv-media-body';
    card.appendChild(head); card.appendChild(msg); card.appendChild(body);
    d.appendChild(card);
    d.addEventListener('close', function () { if (dlg === d) 清理(); }, { once: true });
    d.addEventListener('click', function (e) { if (e && e.target === d) 关(); });
    dlg = d;
    els = { card: card, tabMaster: tabMaster, tabSkills: tabSkills, refresh: refreshBtn, close: closeBtn, msg: msg, body: body };
    document.body.appendChild(d);
    try { d.showModal(); } catch (e) {
      警('dialog.showModal 失败：' + ((e && e.message) || e));
      清理();
      return false;
    }
    try { tabMaster.focus(); } catch (e) { }
    return true;
  }

  function 清理() {
    ++rev;
    var d = dlg;
    dlg = null; els = null; 当前页 = 'master';
    try { if (d && d.parentNode) d.parentNode.removeChild(d); } catch (e) { }
  }
  function 关() {
    var d = dlg;
    if (!d) return;
    try { if (d.open) d.close(); else 清理(); } catch (e) { 清理(); }
  }
  function 同步页签() {
    if (!els) return;
    els.tabMaster.setAttribute('aria-pressed', 当前页 === 'master' ? 'true' : 'false');
    els.tabSkills.setAttribute('aria-pressed', 当前页 === 'skills' ? 'true' : 'false');
  }
  function 切页签(新页) {
    if (!dlg || !els) return;
    if (新页 !== 'master' && 新页 !== 'skills') return;
    if (当前页 === 新页) return; /* 同页点不重复 GET */
    当前页 = 新页;
    同步页签();
    读当前页();
  }

  /* ── 大师页（只读） ── */
  async function 读大师() {
    var my = ++rev;
    var 项目0 = 当前项目();
    当前页 = 'master'; 同步页签();
    清空(els.body); els.body.appendChild(要素('p', 'bpv-media-empty', '正在读取大师…')); 写消息('', '');
    var r = await 取数据(端点.大师);
    if (my !== rev || !dlg) return;
    if (当前项目() !== 项目0) return; /* 项目切换：过期丢弃（不写 DOM） */
    if (!r.ok) { 读失败(r.message); return; }
    var 们 = r.data && r.data.value && Array.isArray(r.data.value.大师们) ? r.data.value.大师们 : null;
    if (!们) { 读失败('大师们 缺失或不是数组'); return; }
    清空(els.body);
    if (!们.length) { els.body.appendChild(要素('p', 'bpv-media-empty', '还没有大师。')); return; }
    var list = 要素('div', 'bpv-media-list', null);
    for (var i = 0; i < 们.length; i++) {
      var x = 们[i] || {};
      var row = 要素('article', 'bpv-media-row bpv-media-master', null);
      row.appendChild(要素('strong', 'bpv-media-name', String(x.名 || '（无名）')));
      if (x.一句) row.appendChild(要素('p', 'bpv-media-line', String(x.一句)));
      var meta = 要素('div', 'bpv-media-meta', null);
      var 技 = Array.isArray(x.技能们) ? x.技能们.map(function (s) { return String(s); }).filter(Boolean) : [];
      meta.appendChild(要素('span', 'bpv-media-tag', '技能：' + (技.length ? 技.join('、') : '—')));
      if (x.Agent) meta.appendChild(要素('span', 'bpv-media-tag', 'Agent：' + String(x.Agent)));
      var 模 = 模型字(x.模型);
      if (模) meta.appendChild(要素('span', 'bpv-media-tag', '模型：' + 模));
      row.appendChild(meta);
      list.appendChild(row);
    }
    els.body.appendChild(list);
  }

  /* ── 技能页（只读列表 + 正文） ── */
  async function 读技能() {
    var my = ++rev;
    var 项目0 = 当前项目();
    当前页 = 'skills'; 同步页签();
    清空(els.body); els.body.appendChild(要素('p', 'bpv-media-empty', '正在读取技能…')); 写消息('', '');
    var url = 端点.技能 + (项目0 ? '?' + new URLSearchParams({ 项目: 项目0 }).toString() : '');
    var r = await 取数据(url);
    if (my !== rev || !dlg) return;
    if (当前项目() !== 项目0) return;
    if (!r.ok) { 读失败(r.message); return; }
    if (!r.data || !Array.isArray(r.data.行们)) { 读失败('行们 缺失或不是数组'); return; }
    画技能页(r.data.行们);
  }

  function 画技能页(行们) {
    if (!els) return;
    清空(els.body);
    if (!行们.length) { els.body.appendChild(要素('p', 'bpv-media-empty', '还没有技能。')); return; }
    var list = 要素('div', 'bpv-media-list', null);
    for (var i = 0; i < 行们.length; i++) {
      var x = 行们[i] || {};
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bpv-media-row bpv-media-skill';
      btn.setAttribute('data-name', String(x.名 || ''));
      btn.title = '点开看正文（SKILL.md）';
      var 开 = x.开 === true;
      var hd = 要素('div', 'bpv-media-rowhead', null);
      var dot = 要素('i', 'bpv-media-dot' + (开 ? ' is-on' : ''), null);
      dot.setAttribute('aria-hidden', 'true');
      hd.appendChild(dot);
      hd.appendChild(要素('strong', 'bpv-media-name', String(x.名 || '（无名）')));
      hd.appendChild(要素('span', 'bpv-media-badge ' + (开 ? 'is-on' : 'is-off'), 开 ? '开' : '关'));
      btn.appendChild(hd);
      if (x.说) btn.appendChild(要素('p', 'bpv-media-line', String(x.说)));
      var meta = 要素('div', 'bpv-media-meta', null);
      meta.appendChild(要素('span', 'bpv-media-tag', '来源：' + (x.来源 ? String(x.来源) : '—')));
      if (x.插件) meta.appendChild(要素('span', 'bpv-media-tag', '插件：' + String(x.插件)));
      meta.appendChild(要素('span', 'bpv-media-tag ' + (x.可改 ? 'is-modifiable' : 'is-fixed'), x.可改 ? '可改' : '不可改'));
      btn.appendChild(meta);
      btn.addEventListener('click', (function (项) { return function () { void 读技能正文(项); }; })(x));
      list.appendChild(btn);
    }
    els.body.appendChild(list);
    var det = 要素('section', 'bpv-media-detail', null);
    det.id = 'bpv-media-skill-detail';
    det.appendChild(要素('p', 'bpv-media-empty', '点一条技能看正文（SKILL.md）。'));
    els.body.appendChild(det);
  }

  async function 读技能正文(项) {
    if (!dlg || !els) return;
    var my = ++rev;
    var 项目0 = 当前项目();
    var 名 = String((项 && 项.名) || ''), 文件 = (项 && 项.文件 != null) ? String(项.文件) : '';
    var det = dlg.querySelector('#bpv-media-skill-detail');
    if (!det) return;
    清空(det); det.appendChild(要素('p', 'bpv-media-empty', '正在读取正文…'));
    写消息('', '');
    var q = new URLSearchParams();
    q.set('名', 名);
    if (文件) q.set('文件', 文件);
    if (项目0) q.set('项目', 项目0);
    var r = await 取数据(端点.正文 + '?' + q.toString());
    if (my !== rev || !dlg) return;
    if (当前项目() !== 项目0) return;
    if (!det.parentNode) return; /* 已被重画掉 → 不写 */
    if (!r.ok) {
      写消息(r.message, 'error'); 状态(r.message, 'error');
      清空(det); det.appendChild(要素('p', 'bpv-media-empty', '读正文失败：' + r.message));
      return;
    }
    var 文 = (r.data && r.data.文 != null) ? String(r.data.文) : '';
    清空(det);
    var h = document.createElement('h4'); h.className = 'bpv-media-detailtitle'; h.textContent = 名 || '正文'; det.appendChild(h);
    var pre = document.createElement('pre'); pre.className = 'bpv-media-pre'; pre.id = 'bpv-media-skill-pre';
    pre.textContent = 文; det.appendChild(pre);
    写消息('', '');
  }

  function 读当前页() {
    if (!dlg) return;
    if (当前页 === 'skills') void 读技能(); else void 读大师();
  }
  function 刷新() {
    if (!dlg) return;
    读当前页();
  }

  function 开(初始页) {
    if (dlg && dlg.open) {
      if (初始页 === 'skills' || 初始页 === '技能') 切页签('skills');
      else if (初始页 === 'master' || 初始页 === '大师') 切页签('master');
      try { (当前页 === 'skills' ? els.tabSkills : els.tabMaster).focus(); } catch (e) { }
      return;
    }
    if (dlg) 清理();
    if (!建dialog()) return;
    当前页 = (初始页 === 'skills' || 初始页 === '技能') ? 'skills' : 'master';
    同步页签();
    读当前页();
  }

  /* ── 样式（新 .bpv-media-* 类；复用 viewer 的 .bpv-card/.bpv-title/.bpv-note/.bpv-btn） ── */
  function 注样式() {
    try {
      if (document.getElementById('bpv-media-style')) return;
      var tag = document.createElement('style');
      tag.id = 'bpv-media-style';
      tag.textContent = [
        '.bpv-media-shell { width:min(760px, calc(100vw - 24px)); max-height:86vh; display:flex; flex-direction:column; gap:8px; }',
        '.bpv-media-head { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }',
        '.bpv-media-tabs { display:flex; align-items:center; gap:6px; }',
        '.bpv-media-spacer { flex:1 1 auto; min-width:0; }',
        '.bpv-media-tab[aria-pressed="true"] { border-color:var(--at-accent-border); background:var(--at-accent-soft); color:var(--dsw-alias-state-business-primary,#7a95ff); }',
        '.bpv-media-msg { min-height:18px; margin:0; }',
        '.bpv-media-msg:empty { display:none; }',
        '.bpv-media-msg[data-tone="error"] { color:var(--dsw-alias-state-error-primary,#ff8787); }',
        '.bpv-media-body { display:flex; flex-direction:column; gap:8px; overflow:auto; max-height:62vh; min-height:120px; padding-right:2px; }',
        '.bpv-media-list { display:flex; flex-direction:column; gap:6px; }',
        '.bpv-media-row { box-sizing:border-box; width:100%; text-align:left; display:flex; flex-direction:column; gap:4px; border:1px solid var(--at-border-subtle); border-radius:12px; padding:8px 10px; background:var(--at-surface-soft); color:inherit; font:inherit; }',
        'button.bpv-media-skill { cursor:pointer; }',
        'button.bpv-media-skill:hover { border-color:var(--at-accent-border); background:var(--at-accent-soft); }',
        'button.bpv-media-skill:focus-visible { outline:2px solid var(--dsw-alias-state-business-primary,#4c6ef5); outline-offset:2px; }',
        '.bpv-media-rowhead { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }',
        '.bpv-media-name { font-size:12.5px; font-weight:660; }',
        '.bpv-media-line { margin:0; font-size:12px; line-height:1.55; color:var(--dsw-alias-label-secondary,#a7adb8); white-space:pre-wrap; word-break:break-word; }',
        '.bpv-media-meta { display:flex; flex-wrap:wrap; gap:6px; align-items:center; font-size:11.5px; color:var(--dsw-alias-label-tertiary,#8a8f98); }',
        '.bpv-media-tag { border:1px solid var(--at-border-subtle); border-radius:999px; padding:0 6px; line-height:1.7; }',
        '.bpv-media-tag.is-fixed { opacity:.7; }',
        '.bpv-media-badge { font-size:11px; }',
        '.bpv-media-badge.is-on { color:var(--dsw-alias-state-success-primary,#69db7c); }',
        '.bpv-media-badge.is-off { color:var(--dsw-alias-label-tertiary,#8a8f98); }',
        '.bpv-media-dot { width:8px; height:8px; border-radius:50%; background:var(--dsw-alias-label-tertiary,#8a8f98); flex:none; display:inline-block; }',
        '.bpv-media-dot.is-on { background:var(--dsw-alias-state-success-primary,#69db7c); }',
        '.bpv-media-detail { border-top:1px solid var(--at-border-subtle); padding-top:8px; display:flex; flex-direction:column; gap:6px; }',
        '.bpv-media-detailtitle { margin:0; font-size:12.5px; }',
        '.bpv-media-pre { margin:0; white-space:pre-wrap; word-break:break-word; background:var(--at-surface-recessed); border:1px solid var(--at-border-subtle); border-radius:8px; padding:8px 10px; font:11.5px/1.55 var(--at-font-mono,ui-monospace,Consolas,monospace); max-height:240px; overflow:auto; }',
        '.bpv-media-empty { margin:0; color:var(--dsw-alias-label-tertiary,#8a8f98); font-size:12px; line-height:1.5; }'
      ].join('\n');
      (document.head || document.documentElement).appendChild(tag);
    } catch (e) { /* 样式失败只影响观感 */ }
  }

  /* ── 顶栏入口 + pagehide 收场 + 公共面 ── */
  function 初始化() {
    注样式();
    var st = document.getElementById('status');
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'bpv-media-entry'; btn.className = 'bpv-media-entry';
    btn.textContent = '媒体'; btn.title = '媒体：大师 / 技能 / 软件 / 子代理 / API';
    btn.addEventListener('click', 开);
    if (st && st.parentNode) st.parentNode.insertBefore(btn, st);
    else {
      var header = document.querySelector('header');
      if (!header) { 警('找不到 header/#status：入口不挂（BpvMedia.open 仍可直调）'); return; }
      header.appendChild(btn);
    }
    try {
      window.addEventListener('pagehide', function () { if (dlg) 关(); }, { once: true });
    } catch (e) { }
  }

  window.BpvMedia = { version: VERSION, open: 开, close: 关, refresh: 刷新 };
  try { 初始化(); } catch (error) {
    警('初始化失败：' + ((error && error.message) || error));
  }
})();
