/* Blueprint viewer 页内模块·蓝图切换下拉（p3/switcher 分支 v1，2026-12-21 reviewer-ds3，t57）。
   契约=docs/p3-switcher-design.md（t53 设计）；上游=blueprint-layout/蓝图切换.js + client.js 项目 API
   （行号锚点见该档）。
   挂载点 viewer.html:112（defer，404 静默）；宿主 BpvHost（viewer.html:1724，只用 getProject/status
   两个只读接口——本模块不需要 getTree）。零共享文件改动、零 index.js 改动，diff 仅新增本文件。

   ═══ v1 做什么（设计 §0/§2）═══
   在顶栏 #proj 旁注入「项目列表」钮（bpv-switcher-entry），点开自建 overlay 下拉（非 select，
   全 textContent）：搜索框 + 行列表（状态点[在跑绿/闲无点] + 名字 + 路径 + 最后动日期，当前项目
   高亮 data-current）+ 行右「…」菜单（重命名/删除）+ 底部「＋ 从零开始 / ＋ 继承项目」。
   切项目 = #proj 设 value + dispatchEvent(change) 复用 viewer 既有 selectProject 链
   （viewer.html:717/:593，与 home 模块同手法）。数据源 = GET /bp-studio/api/history?要=目录（含在跑/改于），
   失败降级 /blueprint-view/api/projects?fresh=1（只列名字无状态，message 落状态栏）。改名
   POST /bp-studio/api/project-name {项目,name}；删除 POST /bp-studio/api/rpc {method:project.trash,
   payload:{projectPath,requestId:uuid}}（value.trashed 才算成）；继承 POST /bp-studio/api/project/open-folder
   {路径}；从零开始转发 #create click。

   ═══ 边界（设计 §3/§5）═══
   #proj select 原样保留；BpvHost 只读；下拉瞬时态（开时读一次，改名/删/继承后重读），零定时器/
   零 EventSource/零轮询/零 MutationObserver；BpvHost 缺席 no-op；幂等重载只认第一份；
   全 textContent（XSS 红线）；橙点（等你）v1 不做（P2），加星标/存成模板归 M/P2。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvSwitcher) return; /* 幂等：同一文档重复注入只认第一份 */
  var host = window.BpvHost;
  if (!host || typeof host.getProject !== 'function' || typeof host.status !== 'function') {
    try { console.warn('[bpv-switcher] BpvHost 不在（独立打开/主脚本未就绪）：no-op'); } catch (e) { }
    return;
  }

  try {
    var btn = null;        /* 入口钮 */
    var overlay = null;    /* 下拉容器 */
    var menu = null;       /* 行菜单（重命名/删除） */
    var rows = [];         /* 当前项目行 [{path,name,desc,nodes,running,updated}] */
    var fetching = false;
    var searchTerm = '';

    function warn(text) { try { console.warn('[bpv-switcher] ' + text); } catch (e) { } }
    function 提示(text, tone) {
      try { host.status(text, tone); return; } catch (e) { }
      try { console.log('[bpv-switcher]', tone ? '[' + tone + '] ' : '', text || ''); } catch (e) { }
    }
    function 基名(path) {
      var s = String(path == null ? '' : path).split(/[\\\/]/).filter(Boolean);
      return s[s.length - 1] || String(path || '');
    }
    function uuid() {
      try { if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID(); } catch (e) { }
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8); return v.toString(16);
      });
    }
    function 日期(ms) {
      try {
        var d = new Date(Number(ms));
        if (isNaN(d.getTime())) return '';
        var p = function (n) { return n < 10 ? '0' + n : '' + n; };
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
      } catch (e) { return ''; }
    }

    /* ── fetch 通用（先 HTTP 层再 data.ok，message 原文落状态栏）── */
    async function postJson(url, body) {
      try {
        var resp = await fetch(url, { method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        var data = null;
        try { data = await resp.json(); } catch (parseError) { }
        if (!resp.ok) return { ok: false, message: 'HTTP ' + resp.status, data: data };
        if (data && data.ok === false) return { ok: false, message: data.message || '未知错误', data: data };
        return { ok: true, data: data };
      } catch (error) { return { ok: false, message: (error && error.message) || String(error), data: null }; }
    }

    /* ── 数据源：history?要=目录（含状态），失败降级 /api/projects（只列名字）── */
    async function 拉历史() {
      try {
        var resp = await fetch('/bp-studio/api/history?' + new URLSearchParams({ 要: '目录' }),
          { credentials: 'same-origin', cache: 'no-store' });
        if (!resp.ok) return null;
        var data = null; try { data = await resp.json(); } catch (e) { return null; }
        var 源 = null;
        if (data && Array.isArray(data.项目们)) 源 = data.项目们;
        else if (data && data.value && Array.isArray(data.value.项目们)) 源 = data.value.项目们;
        else if (data && Array.isArray(data.projects)) 源 = data.projects;
        if (!源) return null;
        var 项们 = [];
        for (var i = 0; i < 源.length; i++) {
          var p = 源[i]; if (!p) continue;
          var path = p.项目 || p.路径 || p.path;
          if (!path) continue;
          项们.push({
            path: String(path),
            name: String(p.名字 || p.name || 基名(path)),
            desc: String(p.说明 || p.desc || p.description || ''),
            nodes: (p.节点数 != null) ? p.节点数 : null,
            running: !!p.在跑,
            updated: (p.改于 != null && !isNaN(p.改于)) ? Number(p.改于) : null
          });
        }
        return 项们;
      } catch (e) { return null; }
    }
    async function 拉补表() {
      try {
        var resp = await fetch('/blueprint-view/api/projects?fresh=1', { credentials: 'same-origin' });
        if (!resp.ok) return null;
        var data = null; try { data = await resp.json(); } catch (e) { return null; }
        if (data && data.ok && Array.isArray(data.projects)) {
          var 项们 = [];
          for (var i = 0; i < data.projects.length; i++) {
            var p = data.projects[i];
            if (!p || !p.path || !p.hasDb) continue; /* hasDb 与 viewer 列表口径一致 */
            项们.push({ path: String(p.path), name: String(p.name || 基名(p.path)), desc: '', nodes: null, running: false, updated: null });
          }
          return 项们;
        }
        return null;
      } catch (e) { return null; }
    }
    async function 取项目们() {
      if (fetching) return;
      fetching = true;
      try {
        var 项们 = await 拉历史();
        var 降级 = false;
        if (!项们) { 项们 = await 拉补表(); 降级 = !!项们; }
        if (!项们) { 提示('读项目列表失败', 'error'); return; }
        rows = 项们;
        if (降级) 提示('项目列表降级：只列名字，无状态', 'warn');
        if (overlay) 画行们();
      } finally { fetching = false; }
    }

    /* ── #proj 同步（只做定点增删改，不整体重建）── */
    function 找选项(proj, path) {
      var opts = proj.options || [];
      for (var i = 0; i < opts.length; i++) if (String(opts[i].value) === String(path)) return opts[i];
      return null;
    }
    function 同步改名(path, name) {
      try {
        var proj = document.getElementById('proj');
        var opt = proj && 找选项(proj, path);
        if (opt) opt.textContent = name;
      } catch (e) { }
    }
    function 同步删项(path) {
      try {
        var proj = document.getElementById('proj'); if (!proj) return;
        var opt = 找选项(proj, path);
        var wasCurrent = String(host.getProject() || '') === String(path);
        if (opt) opt.remove();
        if (wasCurrent) {
          if (proj.options.length) { proj.selectedIndex = 0; try { proj.dispatchEvent(new Event('change')); } catch (e) { } }
          else proj.value = '';
        }
      } catch (e) { }
    }
    function 同步加项(path, name) {
      try {
        var proj = document.getElementById('proj'); if (!proj) return;
        if (找选项(proj, path)) return;
        var opt = document.createElement('option');
        opt.value = String(path); opt.textContent = String(name);
        proj.appendChild(opt);
      } catch (e) { }
    }

    /* ── 切项目（复用 selectProject 链）── */
    function 切项目(path) {
      var key = String(path == null ? '' : path);
      var proj = document.getElementById('proj');
      if (!proj) { 提示('找不到项目下拉', 'warn'); return; }
      proj.value = key;
      if (String(proj.value) !== key) { 提示('项目 ' + 基名(key) + ' 不在列表里（可能刚被移走）', 'warn'); return; }
      try { proj.dispatchEvent(new Event('change')); } catch (e) { 提示('切项目事件派发失败：' + ((e && e.message) || e), 'error'); return; }
      关();
      提示('正在切到 ' + 基名(key) + '…', 'running');
    }

    /* ── 行 DOM ── */
    function 造主钮(项, nameOverride) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'bpv-switcher-row-main';
      var dot = document.createElement('i'); dot.className = 'bpv-switcher-dot' + (项.running ? ' run' : '');
      var name = document.createElement('span'); name.className = 'bpv-switcher-name';
      name.textContent = String(nameOverride || 项.name || 基名(项.path));
      var path = document.createElement('span'); path.className = 'bpv-switcher-path';
      path.textContent = String(项.path || '');
      b.appendChild(dot); b.appendChild(name); b.appendChild(path);
      if (项.updated != null) {
        var d = document.createElement('span'); d.className = 'bpv-switcher-date';
        d.textContent = 日期(项.updated); b.appendChild(d);
      }
      b.title = String(项.path || '');
      b.addEventListener('click', function () { 切项目(项.path); });
      return b;
    }
    function 造行(项) {
      var li = document.createElement('li');
      li.className = 'bpv-switcher-row';
      if (String(项.path) === String(host.getProject() || '')) li.setAttribute('data-current', '1');
      li.appendChild(造主钮(项));
      var more = document.createElement('button');
      more.type = 'button'; more.className = 'bpv-switcher-more';
      more.textContent = '…'; more.title = '更多操作'; more.setAttribute('aria-label', '更多操作');
      more.addEventListener('click', function (e) {
        e.stopPropagation();
        开菜单(li, 项, more);
      });
      li.appendChild(more);
      return li;
    }

    /* ── 行菜单（重命名/删除）── */
    function 关菜单() { if (menu) { try { menu.remove(); } catch (e) { } menu = null; } }
    function 开菜单(li, 项, anchor) {
      关菜单();
      menu = document.createElement('div');
      menu.className = 'bpv-switcher-menu';
      menu.setAttribute('role', 'menu');
      var 改名钮 = document.createElement('button');
      改名钮.type = 'button'; 改名钮.className = 'bpv-switcher-menu-item';
      改名钮.textContent = '重命名';
      改名钮.addEventListener('click', function () { 关菜单(); 开始改名(li, 项); });
      var 删钮 = document.createElement('button');
      删钮.type = 'button'; 删钮.className = 'bpv-switcher-menu-item danger';
      删钮.textContent = '删除';
      删钮.addEventListener('click', function () { 关菜单(); 删除(项); });
      menu.appendChild(改名钮); menu.appendChild(删钮);
      document.body.appendChild(menu);
      try {
        var r = anchor.getBoundingClientRect();
        menu.style.top = (r.bottom + 4) + 'px';
        menu.style.left = Math.max(8, r.right - 132) + 'px';
      } catch (e) { }
    }

    /* ── 重命名（行内 input：Enter/失焦存，Esc 不存；失败保留 input 可原地重试）── */
    function 开始改名(li, 项) {
      var mainBtn = li.querySelector('.bpv-switcher-row-main');
      var moreBtn = li.querySelector('.bpv-switcher-more');
      if (!mainBtn) return;
      var input = document.createElement('input');
      input.type = 'text'; input.className = 'bpv-switcher-rename';
      input.value = 项.name; input.maxLength = 60; input.title = '重命名（Enter 存，Esc 不存）';
      li.replaceChild(input, mainBtn);
      if (moreBtn) moreBtn.style.visibility = 'hidden';
      input.focus(); input.select();
      var saving = false, done = false;
      function 换主钮(nb) {
        try { li.replaceChild(nb, input); } catch (e) { try { li.appendChild(nb); } catch (e2) { } }
      }
      function 复原(newName) {
        换主钮(造主钮(项, newName || 项.name));
        if (moreBtn) moreBtn.style.visibility = '';
      }
      function commit() {
        if (done || saving) return;
        var newName = String(input.value || '').trim();
        if (!newName) { 提示('名字不能为空', 'warn'); input.focus(); return; }
        if (newName === 项.name) { done = true; 复原(项.name); return; }
        saving = true;
        提示('正在改名…', 'running');
        postJson('/bp-studio/api/project-name', { 项目: 项.path, name: newName }).then(function (r) {
          saving = false;
          if (r.ok) {
            done = true;
            项.name = newName;
            同步改名(项.path, newName);
            提示('已改名：' + newName, 'success');
            复原(newName);
            void 取项目们(); /* 重读列表（#proj 已就地更新） */
          } else {
            提示('改名失败：' + r.message, 'error');
            try { input.focus(); } catch (e) { }
          }
        });
      }
      function cancel() { if (done || saving) return; done = true; 复原(项.name); }
      input.addEventListener('keydown', function (e) {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); commit(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); }
      });
      input.addEventListener('blur', function () { commit(); });
    }

    /* ── 删除（自建确认 dialog，照上游文案；value.trashed 才算成）── */
    function 删除(项) {
      关(); /* 收起下拉，确认框独占 */
      var dlg = document.createElement('dialog');
      dlg.className = 'bpv-dialog';
      var card = document.createElement('div');
      card.className = 'bpv-card'; card.style.cssText = 'min-width:320px;max-width:420px';
      var t = document.createElement('h3'); t.className = 'bpv-title';
      t.textContent = '删除「' + 项.name + '」？';
      var n = document.createElement('p'); n.className = 'bpv-note';
      n.textContent = '将先停止这个项目的执行，再把整个项目文件夹移入系统回收站。历史对话保留。';
      var p = document.createElement('p'); p.className = 'bpv-note';
      p.style.cssText = 'font-family:var(--at-font-mono);font-size:11px;word-break:break-all';
      p.textContent = String(项.path || '');
      var foot = document.createElement('div'); foot.className = 'bpv-foot';
      var 取消 = document.createElement('button'); 取消.type = 'button'; 取消.className = 'bpv-btn';
      取消.textContent = '取消';
      取消.addEventListener('click', function () { try { dlg.close(); } catch (e) { } });
      var 回收 = document.createElement('button'); 回收.type = 'button';
      回收.className = 'bpv-btn bpv-btn-danger'; 回收.textContent = '移入回收站';
      回收.addEventListener('click', function () { try { dlg.close(); } catch (e) { } void 执行删除(项); });
      foot.appendChild(取消); foot.appendChild(回收);
      card.appendChild(t); card.appendChild(n); card.appendChild(p); card.appendChild(foot);
      dlg.appendChild(card);
      dlg.addEventListener('close', function () { dlg.remove(); }, { once: true });
      document.body.appendChild(dlg);
      try { dlg.showModal(); } catch (e) { dlg.remove(); }
    }
    async function 执行删除(项) {
      提示('正在删除…', 'running');
      var r = await postJson('/bp-studio/api/rpc', {
        method: 'project.trash', payload: { projectPath: 项.path, requestId: uuid() }
      });
      if (!r.ok) { 提示('删除失败：' + r.message, 'error'); return; }
      var trashed = !!(r.data && r.data.value && r.data.value.trashed === true);
      if (!trashed) { 提示('删除未确认：' + ((r.data && r.data.message) || '服务端未确认已移入回收站'), 'error'); return; }
      提示('已移入回收站：' + 项.name, 'success');
      同步删项(项.path);
      void 取项目们();
    }

    /* ── 继承项目（自建小表单：文本输入绝对路径，原生选文件夹对话框哑）── */
    function 开继承表单() {
      关();
      var dlg = document.createElement('dialog');
      dlg.className = 'bpv-dialog';
      var card = document.createElement('div');
      card.className = 'bpv-card'; card.style.cssText = 'min-width:340px;max-width:460px';
      var t = document.createElement('h3'); t.className = 'bpv-title'; t.textContent = '继承项目';
      var n = document.createElement('p'); n.className = 'bpv-note';
      n.textContent = '输入要打开为 Blueprint 项目的文件夹绝对路径（系统选文件夹对话框在这里不可用）。';
      var 标 = document.createElement('label'); 标.className = 'bpv-label'; 标.textContent = '文件夹绝对路径';
      var input = document.createElement('input');
      input.type = 'text'; input.className = 'bpv-input';
      input.placeholder = '例如 C:\\Blueprint\\我的项目'; input.title = '文件夹绝对路径';
      标.appendChild(input);
      var foot = document.createElement('div'); foot.className = 'bpv-foot';
      var 取消 = document.createElement('button'); 取消.type = 'button'; 取消.className = 'bpv-btn';
      取消.textContent = '取消';
      取消.addEventListener('click', function () { try { dlg.close(); } catch (e) { } });
      var 继承钮 = document.createElement('button'); 继承钮.type = 'button';
      继承钮.className = 'bpv-btn bpv-btn-primary'; 继承钮.textContent = '继承';
      继承钮.addEventListener('click', function () {
        var path = String(input.value || '').trim();
        if (!path) { 提示('要写路径', 'warn'); input.focus(); return; }
        继承钮.disabled = true;
        try { dlg.close(); } catch (e) { }
        void 执行继承(path);
      });
      input.addEventListener('keydown', function (e) {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter') { 继承钮.click(); }
        else if (e.key === 'Escape') { try { dlg.close(); } catch (e) { } }
      });
      foot.appendChild(取消); foot.appendChild(继承钮);
      card.appendChild(t); card.appendChild(n); card.appendChild(标); card.appendChild(foot);
      dlg.appendChild(card);
      dlg.addEventListener('close', function () { dlg.remove(); }, { once: true });
      document.body.appendChild(dlg);
      try { dlg.showModal(); } catch (e) { dlg.remove(); }
      try { input.focus(); } catch (e) { }
    }
    async function 执行继承(path) {
      提示('正在打开文件夹…', 'running');
      var r = await postJson('/bp-studio/api/project/open-folder', { 路径: path });
      if (!r.ok) { 提示('继承失败：' + r.message, 'error'); return; }
      var 取 = 取路径名(r.data);
      if (取.path) {
        同步加项(取.path, 取.name || 基名(取.path));
        提示('已加入：' + (取.name || 基名(取.path)), 'success');
      } else {
        提示('已请求继承，正在刷新列表…', 'running');
      }
      void 取项目们();
    }
    function 取路径名(data) {
      var path = null, name = null;
      function 拾(o) {
        if (!o) return;
        if (!path) path = o.项目 || o.路径 || o.path;
        if (!name) name = o.名字 || o.name;
      }
      拾(data && data.value); 拾(data);
      return { path: path ? String(path) : null, name: name ? String(name) : null };
    }

    /* ── 从零开始（转发 #create）── */
    function 从零() {
      关();
      var 钮 = document.getElementById('create');
      if (钮 && typeof 钮.click === 'function') { 钮.click(); return; }
      提示('找不到「新建项目」按钮', 'warn');
    }

    /* ── 下拉列表渲染 ── */
    function 画行们() {
      if (!overlay) return;
      var listEl = overlay.querySelector('.bpv-switcher-list');
      if (!listEl) return;
      listEl.textContent = '';
      var q = searchTerm.toLowerCase();
      var 滤 = rows.filter(function (项) {
        if (!q) return true;
        return (项.name + '\n' + 项.path + '\n' + 项.desc).toLowerCase().indexOf(q) !== -1;
      });
      if (!滤.length) {
        var empty = document.createElement('li');
        empty.className = 'bpv-switcher-empty';
        empty.textContent = q ? '没有匹配的项目' : '还没有项目（点下方「＋ 从零开始」建一个）';
        listEl.appendChild(empty);
        return;
      }
      for (var i = 0; i < 滤.length; i++) listEl.appendChild(造行(滤[i]));
    }

    /* ── 开/关 ── */
    function 关() {
      关菜单();
      if (overlay) { try { overlay.remove(); } catch (e) { } overlay = null; }
    }
    function 定位() {
      try {
        var r = btn.getBoundingClientRect();
        var w = overlay.offsetWidth || 400;
        var left = Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - w - 8));
        overlay.style.top = (r.bottom + 6) + 'px';
        overlay.style.left = left + 'px';
      } catch (e) { }
    }
    function 开() {
      if (overlay) return;
      overlay = document.createElement('div');
      overlay.className = 'bpv-switcher';
      overlay.setAttribute('role', 'dialog');
      var search = document.createElement('input');
      search.type = 'text'; search.className = 'bpv-switcher-search';
      search.placeholder = '搜索蓝图'; search.value = searchTerm;
      search.title = '按名字/路径/说明过滤；Enter 选中第一项，Esc 收起';
      var list = document.createElement('ul'); list.className = 'bpv-switcher-list';
      var loading = document.createElement('li');
      loading.className = 'bpv-switcher-empty'; loading.textContent = '读项目列表…';
      list.appendChild(loading);
      var foot = document.createElement('div'); foot.className = 'bpv-switcher-foot';
      var 零钮 = document.createElement('button'); 零钮.type = 'button'; 零钮.className = 'bpv-btn';
      零钮.textContent = '＋ 从零开始'; 零钮.title = '新建一个 Blueprint 项目（复用顶栏「新建项目」）';
      零钮.addEventListener('click', 从零);
      var 继钮 = document.createElement('button'); 继钮.type = 'button'; 继钮.className = 'bpv-btn';
      继钮.textContent = '＋ 继承项目'; 继钮.title = '打开一个已有的项目文件夹';
      继钮.addEventListener('click', 开继承表单);
      foot.appendChild(零钮); foot.appendChild(继钮);
      overlay.appendChild(search); overlay.appendChild(list); overlay.appendChild(foot);
      document.body.appendChild(overlay);
      定位();
      search.addEventListener('input', function () { searchTerm = search.value; 画行们(); });
      search.addEventListener('keydown', function (e) {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          var first = overlay.querySelector('.bpv-switcher-row-main');
          if (first) first.click();
        }
      });
      var cur = host.getProject();
      if (btn) btn.title = cur ? (基名(cur) + ' — ' + cur) : '项目列表';
      void 取项目们();
      try { search.focus(); } catch (e) { }
    }

    /* ── 注入入口钮 ── */
    btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'bpv-switcher-entry'; btn.textContent = '项目列表';
    btn.title = '项目列表';
    btn.addEventListener('click', function () { if (overlay) 关(); else 开(); });
    var proj = document.getElementById('proj');
    var header = document.querySelector('header');
    if (header) {
      if (proj && proj.parentNode === header) header.insertBefore(btn, proj.nextSibling);
      else header.insertBefore(btn, header.firstChild);
    }

    /* ── 全局收起（点外/Esc）── */
    document.addEventListener('click', function (e) {
      if (!overlay && !menu) return;
      var t = e.target;
      if (menu && menu.contains(t)) return;
      if (overlay && overlay.contains(t)) { 关菜单(); return; }
      if (btn && btn.contains(t)) return;
      关();
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (menu) { 关菜单(); return; }
      if (overlay) 关();
    });

    /* ── 样式 ── */
    function 注样式() {
      try {
        if (document.getElementById('bpv-switcher.css')) return;
        var tag = document.createElement('style');
        tag.id = 'bpv-switcher.css';
        tag.textContent = [
          '.bpv-switcher { position: fixed; z-index: 1200; width: 400px; max-width: calc(100vw - 16px);',
          '  box-sizing: border-box; display: flex; flex-direction: column; gap: 8px; padding: 10px;',
          '  border: 1px solid var(--at-border-glass); border-radius: var(--at-radius-card);',
          '  background: var(--at-surface-card); box-shadow: var(--at-shadow-card);',
          '  color: var(--dsw-alias-label-primary, #d7dade); font: 13px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; }',
          '.bpv-switcher-search { box-sizing: border-box; width: 100%; min-height: 32px; font: inherit;',
          '  color: var(--dsw-alias-label-primary, #d7dade); border: 1px solid var(--at-border-subtle);',
          '  background: var(--at-surface-recessed); border-radius: 10px; padding: 6px 10px; font-size: 12.5px;',
          '  transition: border-color .15s var(--at-ease), box-shadow .15s var(--at-ease); }',
          '.bpv-switcher-search:focus-visible { border-color: var(--dsw-alias-state-business-primary, #4c6ef5);',
          '  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 16%, transparent); outline: none; }',
          '.bpv-switcher-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column;',
          '  gap: 6px; max-height: 320px; overflow-y: auto; scrollbar-width: thin; }',
          '.bpv-switcher-row { display: flex; align-items: stretch; gap: 4px; }',
          '.bpv-switcher-row-main { display: flex; align-items: center; gap: 7px; flex: 1; min-width: 0;',
          '  text-align: left; border: 1px solid var(--at-border-subtle); background: var(--at-surface-soft);',
          '  color: var(--dsw-alias-label-primary, #d7dade); border-radius: 12px; font: inherit; font-size: 12.5px;',
          '  padding: 8px 11px; cursor: pointer;',
          '  transition: border-color .14s var(--at-ease), background-color .14s var(--at-ease); }',
          '.bpv-switcher-row-main:hover { border-color: var(--at-accent-border); background: var(--at-accent-soft); }',
          '.bpv-switcher-row-main:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4c6ef5); outline-offset: 2px; }',
          '.bpv-switcher-row[data-current] .bpv-switcher-row-main { border-color: var(--at-accent-border); background: var(--at-accent-soft); }',
          '.bpv-switcher-dot { flex: none; width: 9px; height: 9px; border-radius: 50%; background: transparent; }',
          '.bpv-switcher-dot.run { background: var(--dsw-alias-state-success-primary, #69db7c);',
          '  box-shadow: 0 0 5px color-mix(in srgb, var(--dsw-alias-state-success-primary, #69db7c) 55%, transparent); }',
          '.bpv-switcher-name { font-weight: 640; color: var(--dsw-alias-label-primary, #d7dade);',
          '  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 36%; flex: none; }',
          '.bpv-switcher-path { color: var(--dsw-alias-label-tertiary, #8a8f98); font-family: var(--at-font-mono);',
          '  font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; min-width: 0; }',
          '.bpv-switcher-date { color: var(--dsw-alias-label-secondary, #a7adb8); font-size: 11px; flex: none; }',
          '.bpv-switcher-more { flex: none; align-self: stretch; border: 1px solid var(--at-border-subtle);',
          '  background: var(--at-surface-soft); border-radius: 10px; color: var(--dsw-alias-label-secondary, #a7adb8);',
          '  font: inherit; font-size: 13px; line-height: 1; padding: 4px 9px; cursor: pointer;',
          '  transition: border-color .14s var(--at-ease), color .14s var(--at-ease); }',
          '.bpv-switcher-more:hover { border-color: var(--at-accent-border); color: var(--dsw-alias-state-business-primary, #7a95ff); }',
          '.bpv-switcher-rename { box-sizing: border-box; flex: 1; min-width: 0; font: inherit; font-size: 12.5px;',
          '  color: var(--dsw-alias-label-primary, #d7dade); border: 1px solid var(--dsw-alias-state-business-primary, #4c6ef5);',
          '  background: var(--at-surface-strong); border-radius: 10px; padding: 7px 10px; }',
          '.bpv-switcher-empty { padding: 12px; text-align: center; color: var(--dsw-alias-label-tertiary, #8a8f98); font-size: 12px; }',
          '.bpv-switcher-foot { display: flex; gap: 8px; }',
          '.bpv-switcher-menu { position: fixed; z-index: 1300; display: flex; flex-direction: column; gap: 2px;',
          '  min-width: 132px; padding: 4px; border: 1px solid var(--at-border-glass); border-radius: var(--at-radius-sm);',
          '  background: var(--at-surface-card); box-shadow: var(--at-shadow-card); }',
          '.bpv-switcher-menu-item { border: 0; background: none; color: var(--dsw-alias-label-primary, #d7dade);',
          '  font: inherit; font-size: 12.5px; text-align: left; padding: 7px 10px; border-radius: 8px; cursor: pointer; }',
          '.bpv-switcher-menu-item:hover { background: var(--at-accent-soft); color: var(--dsw-alias-state-business-primary, #7a95ff); }',
          '.bpv-switcher-menu-item.danger { color: var(--dsw-alias-state-error-primary, #ff8787); }',
          '.bpv-switcher-menu-item.danger:hover { background: var(--at-pill-error-bg); color: var(--dsw-alias-state-error-primary, #ff8787); }'
        ].join('\n');
        (document.head || document.documentElement).appendChild(tag);
      } catch (e) { /* 样式失败只影响观感 */ }
    }

    window.BpvSwitcher = { 版本: 'switcher-v1', open: 开, close: 关, refresh: 取项目们 };
    注样式();
  } catch (error) {
    try { console.warn('[bpv-switcher] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();
