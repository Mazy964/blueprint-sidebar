/* Blueprint viewer 页内模块·S 外置节点完整版（p6/extnode 分支 v1，2026-12-22 writer-ds2，t97）。
   契约 = docs/p6-extnode-design.md（t93 设计）。接 P2·J 外置 v1（assets/viewer-addplus.js 补 #node-type 外置 option）。
   就绪灯与模型/思考不在 ?加节点=1 的 外部们（ready-only {键,名字}）里：各由
   GET /bp-studio/api/subagents（就绪/检查/测试 + 目录 7 家）与 GET /bp-studio/api/subagents/models?agent=<key> 喂。
   v1（纯新增 + viewer.html addNode 一处 外部模型 接线）：
     1) 加节点表单（#node-box）出现时（document focusin / click → #node-type 存在）读一次 /bp-studio/api/subagents
        （缓存）：在 类型 label 后插 #bpv-extnode-panel —— 7 家外部 agent 三盏灯（程序 ▣/▢ · 登录 ☑/☐ ·
        测试 ✓/·）+ 就绪 bool；无一就绪显「无外部 agent 就绪（去 Agent 管理装/登录/测试）」；#node-type
        里的外置 option 同时把三灯写进 textContent/title。
     2) 监听 #node-type change（另 focus/pointerdown 重装饰 option）：选中外置类型且 就绪 → 读
        /bp-studio/api/subagents/models?agent=<key>（缓存）→ 注入 #bpv-ext-model（模型）与
        #bpv-ext-effort（思考强度，按模型 档们 / 目录 档们）；未就绪 / 读失败只显示提示、不出下拉。
     3) 提交：viewer.html addNode 的 body 构造里（仅类型不是 普通/专家 时）读 BpvExtNode.当前模型() →
        body.外部模型 = {model, effort}（唯一共享接线 1 处）。选空模型＝不发送；清掉类型＝不发送。
   纪律：零定时器 / 零 EventSource / 零 observer；自有 fetch 仅这两个 GET（同源 credentials、no-store）；
   全 textContent（不拼 HTML）；幂等；BpvHost 缺席 no-op；读失败静默降级（不崩不挡加节点）。
   不做（设计 §5）：登录/测试流程、写开关、端到端建外置节点；未就绪/外部们=[] 时不造 option、不出下拉。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvExtNode) return; /* 幂等：重复加载只认第一份 */
  var host = window.BpvHost;
  if (!host || typeof host.getProject !== 'function') {
    try { console.warn('[bpv-extnode] BpvHost 不在（独立打开/主脚本未就绪）：no-op'); } catch (e) { }
    return;
  }
  try {
    var VERSION = 1;
    /* 目录兜底（子代理.js 目录来自 /bp-studio/api/subagents 的 value.目录 — Agent管理目录 的 7 个外部项，
       这里只作 value.目录 缺失时的名字/类型表；key=子代理内部键，类型=#node-type 的 option value）。 */
    var 默认目录 = [
      { key: 'codex', 名: 'Codex', 类型: 'codex' },
      { key: 'claudeCode', 名: 'Claude Code', 类型: 'claude-code' },
      { key: 'antigravity', 名: 'Google Antigravity', 类型: 'antigravity' },
      { key: 'pi', 名: 'Pi', 类型: 'pi' },
      { key: 'kimiCode', 名: 'Kimi Code', 类型: 'kimi-code' },
      { key: 'miniMaxCode', 名: 'MiniMax Code', 类型: 'minimax-code' },
      { key: 'grok', 名: 'Grok Build', 类型: 'grok' }
    ];
    var 子 = null;              /* /bp-studio/api/subagents 的 value（缓存） */
    var 子读着 = false;
    var 子失败 = false;
    var 模型们 = {};             /* key → subagents/models value[key]（缓存） */
    var 模型读着 = {};           /* key → true（在途） */
    var 模型错 = {};             /* key → message */
    var 箱 = null;              /* 当前接好的 #node-box */
    var 外类型 = '';             /* 当前选中的外置类型 option value */
    var 选模型 = '';
    var 选档 = '';

    function 警(text) { try { console.warn('[bpv-extnode] ' + text); } catch (e) { } }
    function 建(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = String(text);
      return n;
    }
    function 清空(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }

    /* ── 状态读取 ── */
    function 外置目录() {
      var 列 = (子 && Array.isArray(子.目录)) ? 子.目录 : null;
      var 出 = [], i, it;
      if (列) {
        for (i = 0; i < 列.length; i++) {
          it = 列[i];
          if (!it || !it.类型 || it.key == null) continue;
          出.push({ key: String(it.key), 名: String(it.名 || it.类型), 类型: String(it.类型) });
        }
      }
      return 出.length ? 出 : 默认目录;
    }
    function 项Of类型(v) {
      var 列 = 外置目录();
      for (var i = 0; i < 列.length; i++) if (String(列[i].类型) === String(v)) return 列[i];
      return null;
    }
    function 灯Of(项) {
      var 检 = (子 && 子.检查 && 子.检查[项.key]) || null;
      var 程序 = !!(检 && 检.程序 && 检.程序.在 === true);
      var 登录 = !!(检 && 检.登录 === true);
      var 记 = (子 && 子.测试 && 子.测试[项.key]) || null;
      var 原 = (子 && 子.原生测试 && 子.原生测试[项.key]) || null;
      var 通过 = !!((记 && 记.通过 === true) || (原 && 原.通过 === true));
      var 就绪 = !!(子 && 子.就绪 && 子.就绪[项.key] === true);
      return { 程序: 程序, 登录: 登录, 测试: 通过, 就绪: 就绪, 检: 检 };
    }
    function 灯文(l) {
      return '程序 ' + (l.程序 ? '▣' : '▢') + ' · 登录 ' + (l.登录 ? '☑' : '☐') + ' · 测试 ' + (l.测试 ? '✓' : '·');
    }

    function 注样式() {
      try {
        if (typeof document.getElementById !== 'function' || document.getElementById('bpv-extnode-style')) return;
        var s = document.createElement('style');
        s.id = 'bpv-extnode-style';
        s.textContent = ''
          + '.bpv-extnode-panel{display:flex;flex-direction:column;gap:4px;padding:6px 8px;border:1px solid var(--at-border-subtle);border-radius:10px;background:var(--at-surface-soft);font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary,#a7adb8)}'
          + '.bpv-extnode-panel[hidden]{display:none!important}'
          + '.bpv-extnode-head{font-size:11px;font-weight:600;color:var(--dsw-alias-label-primary,#d7dade)}'
          + '.bpv-extnode-row{display:flex;gap:8px;align-items:baseline;justify-content:space-between;flex-wrap:wrap}'
          + '.bpv-extnode-name{font-weight:600;color:var(--dsw-alias-label-primary,#d7dade)}'
          + '.bpv-extnode-lights{font-family:var(--at-font-mono,ui-monospace,Consolas,monospace);white-space:nowrap;font-size:11px}'
          + '.bpv-extnode-empty{margin:2px 0 0;color:var(--dsw-alias-state-warn-primary,#ffc078);font-size:11.5px}'
          + '.bpv-extnode-note{margin:0;font-size:11.5px}'
          + '.bpv-extnode-model{display:flex;flex-direction:column;gap:4px}'
          + '.bpv-extnode-model[hidden]{display:none!important}';
        (document.head || document.documentElement).appendChild(s);
      } catch (e) { /* 样式失败只影响观感 */ }
    }

    /* ── 就绪灯面板（#node-type 的 类型 label 之后）── */
    function 保面板(box) {
      var p = box.querySelector('#bpv-extnode-panel');
      if (p) return p;
      var sel = box.querySelector('#node-type');
      if (!sel) return null;
      p = 建('div', 'bpv-extnode-panel', null);
      p.id = 'bpv-extnode-panel';
      var lab = sel.parentNode;
      if (lab && lab.parentNode === box) box.insertBefore(p, lab.nextSibling);
      else box.appendChild(p);
      return p;
    }

    function 画面板() {
      if (!箱) return;
      var p = 保面板(箱); if (!p) return;
      清空(p);
      if (子读着 || (!子 && !子失败)) {
        p.hidden = false;
        p.appendChild(建('p', 'bpv-extnode-note', '读取外部 agent 状态…'));
        return;
      }
      if (!子) { p.hidden = true; return; } /* 读失败：静默（就绪灯不画） */
      p.hidden = false;
      var 列 = 外置目录(), i, 就绪数 = 0, 灯们 = [];
      for (i = 0; i < 列.length; i++) { var l0 = 灯Of(列[i]); 灯们.push(l0); if (l0.就绪) 就绪数++; }
      p.appendChild(建('div', 'bpv-extnode-head', '外部 agent 就绪 ' + 就绪数 + ' / ' + 列.length));
      for (i = 0; i < 列.length; i++) {
        var 项 = 列[i], l = 灯们[i];
        var row = 建('div', 'bpv-extnode-row', null);
        row.setAttribute('data-agent', 项.key);
        row.setAttribute('data-type', 项.类型);
        row.setAttribute('data-ready', l.就绪 ? '1' : '0');
        row.appendChild(建('span', 'bpv-extnode-name', 项.名));
        row.appendChild(建('span', 'bpv-extnode-lights', 灯文(l)));
        row.title = 项.名 + (l.就绪 ? '：就绪' : '：未就绪') + (l.检 && l.检.程序 && l.检.程序.版本 ? ' · 程序 ' + String(l.检.程序.版本) : '');
        p.appendChild(row);
      }
      if (!就绪数) p.appendChild(建('p', 'bpv-extnode-empty', '无外部 agent 就绪（去 Agent 管理装/登录/测试）'));
    }

    function 装饰选项() {
      if (!子 || !箱) return;
      var sel = 箱.querySelector('#node-type'); if (!sel) return;
      var opts = sel.options || sel.querySelectorAll('option');
      for (var i = 0; i < opts.length; i++) {
        var o = opts[i]; var v = String((o && o.value) || '');
        if (!v || v === '普通' || v === '专家') continue;
        var 项 = 项Of类型(v); if (!项) continue;
        var l = 灯Of(项);
        o.textContent = '外置·' + 项.名 + ' ｜ ' + 灯文(l);
        o.title = '外部 agent「' + 项.名 + '」' + (l.就绪 ? '就绪' : '未就绪') + '：' + 灯文(l);
      }
    }

    /* ── 模型 / 思考强度（仅在选中就绪外置类型时出现）── */
    function 保模型区(box) {
      var m = box.querySelector('#bpv-extnode-model');
      if (m) return m;
      m = document.createElement('div');
      m.id = 'bpv-extnode-model'; m.className = 'bpv-extnode-model'; m.hidden = true;
      var note = 建('p', 'bpv-note bpv-extnode-note', null); note.id = 'bpv-extnode-note'; note.setAttribute('role', 'status'); m.appendChild(note);
      var ml = 建('label', 'bpv-label', '外部模型'); ml.setAttribute('for', 'bpv-ext-model'); m.appendChild(ml);
      var ms = document.createElement('select'); ms.id = 'bpv-ext-model'; ms.className = 'bpv-select';
      ms.addEventListener('change', function () { 选模型 = String(ms.value || ''); 填档(); });
      m.appendChild(ms);
      var el = 建('label', 'bpv-label', '思考强度'); el.setAttribute('for', 'bpv-ext-effort'); m.appendChild(el);
      var es = document.createElement('select'); es.id = 'bpv-ext-effort'; es.className = 'bpv-select';
      es.addEventListener('change', function () { 选档 = String(es.value || ''); });
      m.appendChild(es);
      var p = box.querySelector('#bpv-extnode-panel');
      if (p && p.parentNode === box) box.insertBefore(m, p.nextSibling);
      else box.appendChild(m);
      return m;
    }

    function 隐藏模型区() {
      if (!箱) return;
      var m = 箱.querySelector('#bpv-extnode-model'); if (!m) return;
      var ms = m.querySelector('#bpv-ext-model'); var es = m.querySelector('#bpv-ext-effort');
      if (ms) ms.disabled = true; if (es) es.disabled = true;
      m.hidden = true;
    }

    function 提示模型(text) {
      if (!箱) return;
      var m = 保模型区(箱); m.hidden = false;
      var note = m.querySelector('#bpv-extnode-note'); if (note) note.textContent = text || '';
      var ms = m.querySelector('#bpv-ext-model'); var es = m.querySelector('#bpv-ext-effort');
      if (ms) ms.disabled = true; if (es) es.disabled = true;
    }

    function 填档() {
      if (!箱) return;
      var es = 箱.querySelector('#bpv-ext-effort'); if (!es) return;
      清空(es);
      if (!选模型) {
        var oo = document.createElement('option'); oo.value = ''; oo.textContent = '（先选模型）'; es.appendChild(oo);
        es.disabled = true; 选档 = ''; return;
      }
      var 项 = 项Of类型(外类型); var dir = (项 && 模型们[项.key]) || {};
      var list = Array.isArray(dir.模型们) ? dir.模型们 : [];
      var m = null; for (var i = 0; i < list.length; i++) if (String(list[i] && list[i].id) === 选模型) { m = list[i]; break; }
      var 档列 = (m && Array.isArray(m.档们)) ? m.档们 : (Array.isArray(dir.档们) ? dir.档们 : []);
      var 数 = 0;
      for (var j = 0; j < 档列.length; j++) {
        var raw = 档列[j];
        var val = (typeof raw === 'string') ? raw : (raw && raw.id != null ? raw.id : raw && raw.effort != null ? raw.effort : raw);
        var 标 = (typeof raw === 'string') ? raw : (raw && (raw.name || raw.名字 || val));
        if (val == null || val === '') continue;
        var o = document.createElement('option'); o.value = String(val); o.textContent = String(标 == null ? val : 标); es.appendChild(o); 数++;
      }
      if (!数) {
        var oe = document.createElement('option'); oe.value = ''; oe.textContent = '（无思考档位）'; es.appendChild(oe);
        es.disabled = true; 选档 = ''; return;
      }
      es.disabled = false;
      var 默 = '';
      if (m && m.默认档 != null && String(m.默认档) !== '') 默 = String(m.默认档);
      if (dir.当前 && String(dir.当前.model || '') === 选模型 && dir.当前.effort != null && String(dir.当前.effort) !== '') 默 = String(dir.当前.effort);
      var 有默 = false; for (var k = 0; k < es.options.length; k++) if (String(es.options[k].value) === 默) 有默 = true;
      if (!有默) 默 = String(es.options[0].value);
      es.value = 默; 选档 = String(es.value || '');
    }

    function 展示模型(项) {
      if (!箱) return;
      var dir = 模型们[项.key] || {};
      var list = Array.isArray(dir.模型们) ? dir.模型们 : [];
      var m = 保模型区(箱); m.hidden = false;
      var note = m.querySelector('#bpv-extnode-note');
      if (note) note.textContent = dir.错 ? ('模型目录提示：' + String(dir.错)) : '';
      var ms = m.querySelector('#bpv-ext-model'); var es = m.querySelector('#bpv-ext-effort');
      清空(ms); 清空(es);
      var ph = document.createElement('option'); ph.value = ''; ph.textContent = '（不指定：跟 Agent 默认）'; ms.appendChild(ph);
      for (var i = 0; i < list.length; i++) {
        var mi = list[i]; if (!mi || mi.id == null) continue;
        var o = document.createElement('option'); o.value = String(mi.id); o.textContent = String(mi.名字 || mi.id);
        if (mi.默认档) o.title = '默认思考档：' + String(mi.默认档);
        ms.appendChild(o);
      }
      ms.disabled = !list.length;
      var 初 = '';
      if (dir.当前 && dir.当前.model != null) {
        var c0 = String(dir.当前.model);
        for (var j = 0; j < ms.options.length; j++) if (String(ms.options[j].value) === c0) 初 = c0;
      }
      选模型 = 初; try { ms.value = 初; } catch (e) { }
      if (!list.length && note) note.textContent = dir.错 ? String(dir.错) : '这个 Agent 现在没有可选模型目录';
      填档();
    }

    /* ── 读：/bp-studio/api/subagents 与 /bp-studio/api/subagents/models?agent=<key> ── */
    async function 拉子() {
      if (子读着) return;
      子读着 = true; 子失败 = false;
      画面板();
      try {
        var resp = await fetch('/bp-studio/api/subagents', { credentials: 'same-origin', cache: 'no-store' });
        var data = null; try { data = await resp.json(); } catch (e) { }
        if (!resp.ok || !data || data.ok !== true || !data.value) throw new Error((data && data.message) || ('HTTP ' + resp.status));
        子 = data.value;
      } catch (e) { 子失败 = true; 子 = null; }
      finally {
        子读着 = false;
        if (箱) { 画面板(); 装饰选项(); 应用类型(); }
      }
    }

    function 拉模型(key) {
      if (!key || 模型读着[key] || 模型们[key]) return;
      模型读着[key] = true; 模型错[key] = '';
      (async function () {
        try {
          var url = '/bp-studio/api/subagents/models?' + new URLSearchParams({ agent: key }).toString();
          var resp = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
          var data = null; try { data = await resp.json(); } catch (e) { }
          if (!resp.ok || !data || data.ok !== true || !data.value) throw new Error((data && data.message) || ('HTTP ' + resp.status));
          var dir = data.value[key];
          if (!dir && Array.isArray(data.value.模型们)) dir = data.value;
          if (!dir || !Array.isArray(dir.模型们)) throw new Error('模型目录形状不认识');
          模型们[key] = dir;
        } catch (e) { 模型错[key] = (e && e.message) || String(e); }
        模型读着[key] = false;
        if (箱) 应用类型();
      })();
    }

    function 应用类型() {
      if (!箱) return;
      var sel = 箱.querySelector('#node-type'); if (!sel) return;
      var v = String(sel.value || '');
      var 项 = 项Of类型(v);
      if (!项) { 外类型 = ''; 选模型 = ''; 选档 = ''; 隐藏模型区(); return; }
      外类型 = v;
      if (!子) { 选模型 = ''; 选档 = ''; if (子读着) 提示模型('读取外部 agent 状态…'); else 隐藏模型区(); return; }
      var l = 灯Of(项);
      if (!l.就绪) {
        选模型 = ''; 选档 = '';
        提示模型('「' + 项.名 + '」未就绪：' + 灯文(l) + '（去 Agent 管理装/登录/测试）');
        return;
      }
      if (模型读着[项.key]) { 提示模型('读取外部模型目录…'); return; }
      if (模型错[项.key]) { 选模型 = ''; 选档 = ''; 提示模型('读外部模型目录失败：' + 模型错[项.key]); return; }
      if (模型们[项.key]) { 展示模型(项); return; }
      提示模型('读取外部模型目录…');
      拉模型(项.key);
    }

    function 类型变() {
      if (!箱) return;
      var sel = 箱.querySelector('#node-type'); if (!sel) return;
      var v = String(sel.value || '');
      var 项 = 项Of类型(v);
      if (!项) { 外类型 = ''; 选模型 = ''; 选档 = ''; 隐藏模型区(); return; }
      if (外类型 !== v) { 选模型 = ''; 选档 = ''; delete 模型错[v]; }
      外类型 = v;
      应用类型();
    }

    /* ── 表单检测 / 接线（零 observer：focusin + click）── */
    function 接线(box) {
      if (箱 === box) return;
      箱 = box; 外类型 = ''; 选模型 = ''; 选档 = '';
      var sel = box.querySelector('#node-type');
      if (!sel) { 箱 = null; return; }
      注样式();
      保面板(box);
      sel.addEventListener('change', 类型变);
      sel.addEventListener('focus', 装饰选项);
      sel.addEventListener('pointerdown', 装饰选项);
      画面板();
      if (!子 && !子读着) { 子失败 = false; void 拉子(); } /* 新表单重试上次失败的 subagents 读 */
      else if (子) { 装饰选项(); 应用类型(); }
    }

    function 检查表单() {
      try {
        var box = document.getElementById('node-box');
        if (!box) return;
        if (!box.querySelector('#node-type')) return;
        if (箱 === box) { 装饰选项(); return; }
        接线(box);
      } catch (e) { }
    }

    function 当前模型() {
      try {
        if (!外类型 || !选模型) return null;
        var 项 = 项Of类型(外类型); if (!项) return null;
        return { model: String(选模型), effort: String(选档 || '') };
      } catch (e) { return null; }
    }
    function 状态() {
      return { 子读着: 子读着, 子失败: 子失败, 有子: !!子, 外类型: 外类型, 选模型: 选模型, 选档: 选档, 模型键: Object.keys(模型们) };
    }

    window.BpvExtNode = { version: VERSION, 当前模型: 当前模型, 状态: 状态 };
    try {
      document.addEventListener('focusin', 检查表单, true);
      document.addEventListener('click', 检查表单, false);
    } catch (e) { }
    检查表单();
  } catch (error) {
    try { console.warn('[bpv-extnode] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();

