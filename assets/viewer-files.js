/* Blueprint viewer 页内模块·文件廊（p2/files 分支 v1，2026-12-21 writer-b，t43）。
   契约=docs/p2-files-design.md（t39 设计，上游行号锚点见该档）；上游=blueprint-files 编译 client.js
   (.artifact-tile 16:9 卡/预览队列/工具条词汇) + studio index.js:5290-5295 四端点。挂载点 viewer.html:110
   (defer，404 静默)；宿主 BpvHost (getTree 节点候选/status；不用 平台操作/loadTree——纯读模块)。

   v1 闭环（设计 §0）：左下角常驻 pill 入口 -> dialog 画廊（节点锚定下拉+范围三选+搜索 Enter+
   类型下拉+刷新+分页）-> GET /bp-studio/api/materials?view=used（session=节点会话号、scope、
   offset/limit=60/query/kind——设计 §2.1 逐字段）-> 16:9 卡片网格 -> 预览 GET material-preview
   (图片 blob->img / 文档 JSON 摘要；dsh-app 源无 blueprintDesktop 桥与 http 端口，不走
   studio/preview 地址——设计 §2.2 根因) -> 打开 POST artifact-open / 定位 POST artifact-reveal
   ({session,path}；上游门禁 connection.requestRejection 与 D1:129 转发门同机制)。零新路由、
   零 index.js 改动。

   两处实现定案点（设计 §7 供审查门裁决）：①预览懒加载=IntersectionObserver（上游同款：
   rootMargin 120px、并发 3、AbortController、blob URL 登记册全数 revoke）——纯视口观察原语，
   非定时器/连接/DOM 订阅；单 observer，close 即 disconnect；无 observer 环境降级=前 12 张
   立即加载其余占位（设计 §3.4 预案）。②刷新=事件驱动+手动（dialog 开着收 bpv-frame 的
   blueprint.busy:false 或当前项目 blueprint.tree 帧 -> 静默重读；revision 防过期响应），替代
   上游 3/5s 轮询——零定时器纪律的诚实偏离（设计 §3.5 声明）。

   边界：节点候选=非灰非队员有会话的 普通/专家 节点（外部节点记线程号 dsh 不认——诚实过滤）；
   无候选->状态行提示+工具条禁用；materials 错误 200+{ok:false,message} 先判 data.ok；
   打开/定位 message 原文落状态栏；url 类卡片 window.open；引用 P2 不做；BpvHost 缺席 no-op；
   幂等重载；全 DOM 文案 textContent（XSS 红线）；零 setInterval/EventSource/MutationObserver。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvFiles) return;
  var host = window.BpvHost;
  if (!host || typeof host.getTree !== 'function') {
    try { console.warn('[bpv-files] BpvHost 不在（独立打开/主脚本未就绪）：no-op'); } catch (e) { }
    return;
  }

  try {
    var LIMIT = 60;
    var KINDS = [
      ['', '所有类型'], ['image', '图片'], ['document', '文档'], ['web', '网页'], ['pdf', 'PDF'],
      ['slides', '演示'], ['office', '办公文件'], ['video', '视频'], ['audio', '音频'],
      ['playable', '本地试玩'], ['file', '文件 / 目录']
    ];
    var SCOPES = [
      ['branch', '当前节点及下属'], ['self', '仅当前节点'], ['project', '整个项目']
    ];

    var dlg = null, entry = null;
    var opened = false, revision = 0;
    var 查 = { session: null, scope: 'branch', kind: '', query: '', offset: 0 };
    var 总数 = 0, 还有 = false;
    var controller = null;
    var 候选们 = [];

    function warn(text) { try { console.warn('[bpv-files] ' + text); } catch (e) { } }
    function 提示(text, tone) {
      try { if (typeof host.status === 'function') { host.status(text, tone); return; } } catch (e) { }
      try { console.log('[bpv-files]', tone ? '[' + tone + '] ' : '', text || ''); } catch (e) { }
    }
    function 新控制器() {
      try { if (typeof AbortController === 'function') return new AbortController(); } catch (e) { }
      return { signal: undefined, abort: function () { } };
    }

    /* 预览队列（上游 共用材料预览 手法：单 observer+并发 3+Abort+blob 登记册） */
    var 预览们 = { entries: new Map(), queue: [], active: 0, observer: null, urls: [] };
    function 预览观察(node, load) {
      var entry = { node: node, load: load, controller: 新控制器(), queued: false };
      预览们.entries.set(node, entry);
      if (预览们.observer) 预览们.observer.observe(node);
      else if (预览们.entries.size <= 12) { entry.queued = true; 预览们.queue.push(entry); 泵(); }
    }
    function 泵() {
      while (预览们.active < 3 && 预览们.queue.length) {
        var entry = 预览们.queue.shift();
        if (预览们.entries.get(entry.node) !== entry) continue;
        预览们.active++;
        (function (entry) { /* 每轮闭包绑定：var 在 while 里重赋值会让并发 load 全跑同一项 */
          Promise.resolve().then(function () { return entry.load(entry.controller.signal, entry); })
            .catch(function () { }).finally(function () { 预览们.active--; 泵(); });
        })(entry);
      }
    }
    function 预览释放(全) {
      预览们.entries.forEach(function (entry, node) {
        if (全 || !node.isConnected) {
          try { entry.controller.abort(); } catch (e) { }
          if (预览们.observer) { try { 预览们.observer.unobserve(node); } catch (e) { } }
          预览们.entries.delete(node);
        }
      });
    }
    function 撤链接() {
      for (var i = 0; i < 预览们.urls.length; i++) { try { URL.revokeObjectURL(预览们.urls[i]); } catch (e) { } }
      预览们.urls = [];
    }

    function 大小(v) {
      var n = Number(v);
      if (!isFinite(n) || n <= 0) return '';
      if (n < 1024) return n + ' B';
      if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
      if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
      return (n / 1073741824).toFixed(1) + ' GB';
    }
    function 净行(line) {
      return String(line).replace(/^\s{0,3}#{1,6}\s+/, '')
        .replace(/!?\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`]/g, '');
    }
    function 档案文本(item, info) {
      var text = String((info && info.excerpt != null ? info.excerpt : '') || item.excerpt || item.description || '').trim();
      text = text.replace(/^---\s\n[\s\S]*?\n---\s\n/, '');
      var lines = text.split(/\r?\n/).filter(function (l) { return l.trim(); });
      return lines.map(净行).join('\n');
    }
    function 类型字(kind) {
      var map = { image: '图片', document: '文档', web: '网页', pdf: 'PDF', slides: '演示', office: '办公文件', video: '视频', audio: '音频', playable: '本地试玩', file: '文件 / 目录' };
      return map[kind] || '文件';
    }

    function 全息(item) {
      var parts = ['标题：' + (item.title || ''), '路径：' + (item.path || item.url || ''),
        item.modified ? '最后修改：' + String(item.modified) : '',
        item.size ? '大小：' + 大小(item.size) : '',
        item.description ? '描述：' + String(item.description) : ''];
      return parts.filter(Boolean).join('\n');
    }
    function 摆文档预览(槽, item, info, 失败) {
      var span = document.createElement('span');
      span.className = 'bpv-f-doc';
      var meta = document.createElement('span');
      meta.className = 'bpv-f-doc-meta';
      meta.textContent = [类型字(item.kind), 大小((info && info.bytes) || item.size)].filter(Boolean).join(' · ');
      span.appendChild(meta);
      var text = 档案文本(item, info);
      if (text) {
        var body = document.createElement('span');
        body.className = 'bpv-f-doc-text';
        body.textContent = text.slice(0, 400);
        span.appendChild(body);
      } else if (item.available === false) {
        var 无 = document.createElement('span');
        无.className = 'bpv-f-doc-text';
        无.textContent = item.unavailableReason || '文件暂不可用';
        span.appendChild(无);
      } else {
        var 占 = document.createElement('span');
        占.className = 'bpv-f-doc-text';
        占.textContent = 失败 ? '' : '正在读取材料…';
        span.appendChild(占);
      }
      if (失败) {
        var note = document.createElement('span');
        note.className = 'bpv-f-note';
        note.textContent = '预览不可用';
        span.appendChild(note);
      }
      while (槽.firstChild) 槽.removeChild(槽.firstChild);
      槽.appendChild(span);
    }
    function 摆图片预览(槽, blobURL, item) {
      var img = document.createElement('img');
      img.className = 'bpv-f-image';
      img.alt = item.title || item.path || '';
      img.decoding = 'async';
      img.onerror = function () { 摆文档预览(槽, item, {}, true); };
      img.src = blobURL;
      while (槽.firstChild) 槽.removeChild(槽.firstChild);
      槽.appendChild(img);
    }
    function 取预览(槽, item) {
      return function (signal, entry) {
        var 路径 = (item.cover && item.cover.path) || item.path;
        return fetch('/bp-studio/api/material-preview?' + new URLSearchParams({ session: item.session, path: String(路径 || '') }),
          { credentials: 'same-origin', signal: signal, cache: 'no-store' })
          .then(function (response) {
            if (!response.ok) throw new Error('preview');
            var type = '';
            try { type = (response.headers && response.headers.get('content-type')) || ''; } catch (e) { }
            if (type.indexOf('application/json') >= 0) {
              return response.json().then(function (info) {
                if (!info || info.ok === false) throw new Error('preview');
                摆文档预览(槽, item, info, false);
              });
            }
            return response.blob().then(function (blob) {
              if (signal && signal.aborted) return;
              var url = URL.createObjectURL(blob);
              预览们.urls.push(url);
              摆图片预览(槽, url, item);
            });
          })
          .catch(function (e) {
            if (signal && signal.aborted) return;
            摆文档预览(槽, item, {}, true);
          });
      };
    }

    async function 发动作(端点, item) {
      var body = { session: item.session, path: item.path };
      提示('正在' + (端点.indexOf('reveal') >= 0 ? '定位' : '打开') + ' ' + (item.title || item.path || '') + '…', 'running');
      try {
        var resp = await fetch('/bp-studio/api/' + 端点, { method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        var data = null;
        try { data = await resp.json(); } catch (parseError) { }
        if (data && data.ok) {
          提示('已请求' + (端点.indexOf('reveal') >= 0 ? '定位' : '系统打开') + '：' + (item.title || item.path), 'success');
          return true;
        }
        提示((data && data.message) || ('HTTP ' + resp.status), 'error');
        return false;
      } catch (error) { 提示('操作出错：' + ((error && error.message) || error), 'error'); return false; }
    }
    function 打开(item) {
      if (item.url) { try { window.open(String(item.url), '_blank'); 提示('已在浏览器打开：' + (item.title || item.url), 'success'); } catch (e) { 提示('打开网址失败：' + ((e && e.message) || e), 'error'); } return; }
      void 发动作('artifact-open', item);
    }
    function 定位(item) { void 发动作('artifact-reveal', item); }

    function 造卡(item) {
      var card = document.createElement('article');
      card.className = 'bpv-f-card' + (item.available === false ? ' is-off' : '');
      var 槽 = document.createElement('button');
      槽.type = 'button';
      槽.className = 'bpv-f-preview';
      槽.title = '打开 ' + (item.title || '');
      槽.disabled = item.available === false;
      槽.addEventListener('click', function () { if (item.available !== false) 打开(item); });
      摆文档预览(槽, item, null, false);
      if (item.available !== false && !item.url) 预览观察(槽, 取预览(槽, item));
      card.appendChild(槽);
      var foot = document.createElement('div');
      foot.className = 'bpv-f-foot';
      var 名 = document.createElement('span');
      名.className = 'bpv-f-title';
      名.textContent = item.title || item.path || '';
      名.title = 全息(item);
      foot.appendChild(名);
      var 钮 = document.createElement('span');
      钮.className = 'bpv-f-actions';
      var 开 = document.createElement('button');
      开.type = 'button'; 开.className = 'bpv-btn'; 开.textContent = '打开';
      开.title = '用系统默认应用打开（POST artifact-open）';
      开.addEventListener('click', function () { 打开(item); });
      /* F-LOW-2（t68 顺修）：url 类卡（item.url 非空）只留「打开」，不渲染「定位」钮（否则 artifact-reveal 带 undefined path 去 POST）。 */
      钮.appendChild(开);
      if (!item.url) {
        var 位 = document.createElement('button');
        位.type = 'button'; 位.className = 'bpv-btn'; 位.textContent = '定位';
        位.title = '在文件夹中显示（POST artifact-reveal）';
        位.addEventListener('click', function () { 定位(item); });
        钮.appendChild(位);
      }
      foot.appendChild(钮);
      card.appendChild(foot);
      return card;
    }

    var els = null;
    function 建() {
      var d = document.createElement('dialog');
      d.className = 'bpv-dialog';
      d.id = 'bpv-files-dialog';
      var card = document.createElement('div');
      card.className = 'bpv-card bpv-f-shell';
      var head = document.createElement('div'); head.className = 'bpv-f-head';
      var h = document.createElement('h3'); h.className = 'bpv-title'; h.textContent = '文件廊';
      var 节点sel = document.createElement('select'); 节点sel.className = 'bpv-select bpv-f-node';
      节点sel.title = '锚定哪个节点（只列开过会话的 dsh 节点）';
      节点sel.addEventListener('change', function () {
        查.session = 节点sel.value || null; 查.offset = 0; void 读(true);
      });
      var 范围sel = document.createElement('select'); 范围sel.className = 'bpv-select';
      范围sel.title = '范围（上游 scopes 同表）';
      for (var s = 0; s < SCOPES.length; s++) {
        var so = document.createElement('option');
        so.value = SCOPES[s][0]; so.textContent = SCOPES[s][1];
        范围sel.appendChild(so);
      }
      范围sel.value = 'branch';
      范围sel.addEventListener('change', function () { 查.scope = 范围sel.value; 查.offset = 0; void 读(true); });
      var 关 = document.createElement('button'); 关.type = 'button'; 关.className = 'bpv-btn';
      关.textContent = '×'; 关.title = '关闭（Esc）';
      关.addEventListener('click', function () { close(); });
      head.appendChild(h); head.appendChild(节点sel); head.appendChild(范围sel); head.appendChild(关);
      var 工具 = document.createElement('div'); 工具.className = 'bpv-f-bar';
      var 搜 = document.createElement('input');
      搜.className = 'bpv-input bpv-f-search';
      搜.placeholder = '搜索（Enter 执行）';
      搜.title = '按文件名/内容搜索；清空后 Enter 回全部';
      搜.addEventListener('keydown', function (e) {
        if (e && (e.isComposing || e.keyCode === 229)) return;
        if (e && e.key === 'Enter') { 查.query = String(搜.value || '').trim(); 查.offset = 0; void 读(true); }
      });
      var 类sel = document.createElement('select'); 类sel.className = 'bpv-select';
      类sel.title = '类型筛选';
      for (var k = 0; k < KINDS.length; k++) {
        var ko = document.createElement('option');
        ko.value = KINDS[k][0]; ko.textContent = KINDS[k][1];
        类sel.appendChild(ko);
      }
      类sel.addEventListener('change', function () { 查.kind = 类sel.value; 查.offset = 0; void 读(true); });
      var 刷 = document.createElement('button'); 刷.type = 'button'; 刷.className = 'bpv-btn';
      刷.textContent = '刷新'; 刷.title = '重新读一次（事件驱动刷新之外的兜底）';
      刷.addEventListener('click', function () { void 读(true); });
      var 状态 = document.createElement('span'); 状态.className = 'bpv-f-status';
      工具.appendChild(搜); 工具.appendChild(类sel); 工具.appendChild(刷); 工具.appendChild(状态);
      var 网格 = document.createElement('div'); 网格.className = 'bpv-f-grid';
      var 页 = document.createElement('div'); 页.className = 'bpv-f-paging';
      var 上 = document.createElement('button'); 上.type = 'button'; 上.className = 'bpv-btn'; 上.textContent = '上一页';
      var 下 = document.createElement('button'); 下.type = 'button'; 下.className = 'bpv-btn'; 下.textContent = '下一页';
      var 页行 = document.createElement('span'); 页行.className = 'bpv-f-pages';
      上.addEventListener('click', function () { 查.offset = Math.max(0, 查.offset - LIMIT); void 读(true); });
      下.addEventListener('click', function () { if (还有) { 查.offset = 查.offset + LIMIT; void 读(true); } });
      页.appendChild(上); 页.appendChild(页行); 页.appendChild(下);
      card.appendChild(head); card.appendChild(工具); card.appendChild(网格); card.appendChild(页);
      d.appendChild(card);
      d.addEventListener('close', function () { 收尾(); });
      document.body.appendChild(d);
      dlg = d; /* 惰建一次复用：缺这行会让每次 open() 都重建 dialog（旧 els 全成孤儿） */
      els = { dlg: d, 节点sel: 节点sel, 范围sel: 范围sel, 搜: 搜, 类sel: 类sel, 刷: 刷, 状态: 状态, 网格: 网格, 上: 上, 下: 下, 页行: 页行 };
    }

    function 取候选() {
      var tree = null;
      try { tree = host.getTree(); } catch (e) { tree = null; }
      var list = (tree && tree.nodes) || [];
      var out = [];
      for (var i = 0; i < list.length; i++) {
        var n = list[i];
        if (!n || n.灰 || n.队员 || !n.会话) continue;
        if (n.类型 !== '普通' && n.类型 !== '专家') continue;
        out.push({ 会话: String(n.会话), 号: String(n.号 || n.node_id || ''), 名字: String(n.名字 || ''), 状态: String(n.状态 || '') });
      }
      return out;
    }
    function 灌候选() {
      候选们 = 取候选();
      if (!els) return;
      while (els.节点sel.firstChild) els.节点sel.removeChild(els.节点sel.firstChild);
      for (var i = 0; i < 候选们.length; i++) {
        var o = document.createElement('option');
        o.value = 候选们[i].会话;
        o.textContent = 候选们[i].号 + ' ' + 候选们[i].名字 + (候选们[i].状态 ? '（' + 候选们[i].状态 + '）' : '');
        els.节点sel.appendChild(o);
      }
      var 默 = null;
      try {
        var cur = window.BpvNav && typeof window.BpvNav.state === 'function' ? window.BpvNav.state() : null;
        if (cur && cur.session) {
          for (var j = 0; j < 候选们.length; j++) if (候选们[j].会话 === String(cur.session)) { 默 = 候选们[j].会话; break; }
        }
      } catch (e) { }
      if (默 == null && 候选们.length) 默 = 候选们[0].会话;
      if (默 != null) els.节点sel.value = 默;
      查.session = 默;
      var 无 = !候选们.length;
      els.状态.textContent = 无 ? '还没有开过会话的节点——先启动一个节点' : '';
      try { els.搜.disabled = 无; els.类sel.disabled = 无; els.刷.disabled = 无; els.上.disabled = 无; els.下.disabled = 无; } catch (e) { }
    }

    async function 读(响) {
      if (!opened || !els) return;
      if (!查.session) { els.状态.textContent = '还没有开过会话的节点——先启动一个节点'; return; }
      var rev = ++revision;
      try { if (controller) controller.abort(); } catch (e) { }
      controller = 新控制器();
      var signal = controller.signal;
      撤链接(); /* F-LOW-1（t68 顺修）：预览释放(false) 挪到网格清空后（旧卡 disconnect 后才收得到） */
      if (响) els.状态.textContent = '正在读取材料…';
      var params = { session: 查.session, view: 'used', scope: 查.scope, offset: String(查.offset), limit: String(LIMIT) };
      if (查.query) params.query = 查.query;
      if (查.kind) params.kind = 查.kind;
      try {
        var resp = await fetch('/bp-studio/api/materials?' + new URLSearchParams(params),
          { credentials: 'same-origin', signal: signal, cache: 'no-store' });
        if (!resp.ok) { if (rev === revision) els.状态.textContent = 'HTTP ' + resp.status; return; }
        var data = null;
        try { data = await resp.json(); } catch (parseError) { }
        if (!data || data.ok === false) {
          if (rev === revision) { els.状态.textContent = (data && data.message) || '读取失败'; 提示((data && data.message) || '读取失败', 'error'); }
          return;
        }
        if (rev !== revision) return;
        var items = Array.isArray(data.items) ? data.items : [];
        总数 = Number(data.total) || items.length;
        还有 = data.more === true;
        var from = (Number(data.offset) || 0) + 1;
        var to = Math.min((Number(data.offset) || 0) + (Number(data.limit) || items.length), 总数);
        els.状态.textContent = 总数 ? (from + '–' + to + ' / ' + 总数 + ' 项') : '没有匹配的材料';
        if (Array.isArray(data.warnings) && data.warnings.length) els.状态.textContent += '；' + data.warnings.join('；');
        while (els.网格.firstChild) els.网格.removeChild(els.网格.firstChild);
        预览释放(false); /* F-LOW-1（t68 顺修）：先清网格（旧卡已 disconnect）再释放上一代 preview entries；原在 fetch 前调时旧卡还在 DOM，删不到 */
        for (var i = 0; i < items.length; i++) {
          try { els.网格.appendChild(造卡(items[i])); } catch (e) { }
        }
        els.页行.textContent = 总数 ? (from + '–' + to + ' / ' + 总数) : '';
        els.上.disabled = 查.offset <= 0;
        els.下.disabled = !还有;
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        if (rev === revision) { els.状态.textContent = (error && error.message) || String(error); }
      }
    }

    function open() {
      if (!dlg) 建();
      opened = true;
      灌候选();
      try { dlg.showModal(); } catch (e) { }
      查.offset = 0;
      void 读(true);
    }
    function 收尾() {
      opened = false;
      revision++;
      try { if (controller) controller.abort(); } catch (e) { }
      预览释放(true);
      撤链接();
    }
    function close() {
      if (dlg) { try { dlg.close(); } catch (e) { try { dlg.remove(); } catch (e2) { } } }
      收尾();
    }

    try {
      window.addEventListener('bpv-frame', function (e) {
        if (!opened) return;
        var frame = e && e.detail;
        if (!frame || typeof frame !== 'object') return;
        var 项目 = null;
        try { 项目 = host.getProject(); } catch (err) { }
        if (frame.type === 'blueprint.busy' && frame.busy === false) { void 读(true); return; }
        if (frame.type === 'blueprint.tree' && 查.offset === 0 && (!项目 || !frame.项目 || String(frame.项目) === String(项目))) {
          void 读(true);
        }
      });
    } catch (e) { }
    try {
      window.addEventListener('pagehide', function () {
        try { if (预览们.observer) 预览们.observer.disconnect(); } catch (e) { }
        收尾();
        try { if (dlg) dlg.remove(); } catch (e) { }
        try { if (entry) entry.remove(); } catch (e) { }
      });
    } catch (e) { }

    function 挂入口() {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bpv-f-entry';
      b.textContent = '🗂 文件廊';
      b.title = '查看节点产出与拿给人看的材料';
      b.addEventListener('click', function () { open(); });
      document.body.appendChild(b);
      entry = b;
    }

    try {
      if (typeof window.IntersectionObserver === 'function') {
        预览们.observer = new window.IntersectionObserver(function (changes) {
          for (var i = 0; i < changes.length; i++) {
            var ch = changes[i];
            var entry = 预览们.entries.get(ch.target);
            if (!ch.isIntersecting || !entry || entry.queued) continue;
            entry.queued = true;
            try { 预览们.observer.unobserve(ch.target); } catch (e) { }
            预览们.queue.push(entry);
          }
          泵();
        }, { rootMargin: '120px' });
      }
    } catch (e) { 预览们.observer = null; }

    function 注样式() {
      try {
        if (document.getElementById('blueprint-files/viewer-files.css')) return;
        var tag = document.createElement('style');
        tag.id = 'blueprint-files/viewer-files.css';
        tag.textContent = `
.bpv-f-entry { position: fixed; left: 14px; bottom: 14px; z-index: 90; display: inline-flex; align-items: center; gap: 6px; min-height: 30px; padding: 5px 12px; border: 1px solid var(--at-border-glass); border-radius: var(--at-radius-pill); background: var(--at-surface-strong); box-shadow: var(--at-shadow-sm); color: var(--dsw-alias-label-primary, #d7dade); font: 600 12px/1.6 system-ui, -apple-system, sans-serif; cursor: pointer; }
.bpv-f-entry:hover { border-color: var(--at-accent-border); background: var(--at-accent-soft); color: var(--dsw-alias-state-business-primary, #7a95ff); }
.bpv-f-entry:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4c6ef5); outline-offset: 2px; }
.bpv-f-shell { width: min(880px, calc(100vw - 32px)); height: min(72vh, 720px); display: flex; flex-direction: column; gap: 10px; }
.bpv-f-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.bpv-f-head .bpv-title { flex: none; }
.bpv-f-head .bpv-select { min-height: 30px; max-width: 44%; flex: 1; min-width: 130px; }
.bpv-f-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.bpv-f-bar .bpv-input { width: 210px; min-height: 30px; }
.bpv-f-bar .bpv-select { min-height: 30px; }
.bpv-f-bar .bpv-btn { min-height: 30px; }
.bpv-f-status { flex: 1; min-width: 120px; text-align: right; color: var(--dsw-alias-label-tertiary, #8a8f98); font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bpv-f-grid { flex: 1; min-height: 0; overflow-y: auto; display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); align-content: start; scrollbar-width: thin; }
.bpv-f-card { display: flex; flex-direction: column; border: 1px solid var(--at-border-subtle); border-radius: var(--at-radius-md); background: var(--at-surface-soft); overflow: hidden; }
.bpv-f-card.is-off { opacity: .6; }
.bpv-f-preview { display: flex; flex-direction: column; align-items: flex-start; justify-content: flex-start; gap: 6px; box-sizing: border-box; width: 100%; height: auto; aspect-ratio: 16 / 9; padding: 10px; border: 0; margin: 0; background: var(--at-surface-recessed); color: var(--dsw-alias-label-secondary, #a7adb8); font: inherit; font-size: 12px; text-align: left; cursor: pointer; overflow: hidden; }
.bpv-f-preview:disabled { cursor: default; }
.bpv-f-preview .bpv-f-image { width: 100%; height: 100%; object-fit: contain; background: #0008; }
.bpv-f-doc { display: flex; flex-direction: column; gap: 4px; min-width: 0; width: 100%; height: 100%; overflow: hidden; }
.bpv-f-doc-meta { color: var(--dsw-alias-label-tertiary, #8a8f98); font-size: 10.5px; font-family: var(--at-font-mono); }
.bpv-f-doc-text { font-size: 11.5px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; color: var(--dsw-alias-label-primary, #d7dade); opacity: .92; overflow: hidden; }
.bpv-f-note { color: var(--dsw-alias-state-error-primary, #ff8787); font-size: 10.5px; }
.bpv-f-foot { display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-top: 1px solid var(--at-border-subtle); }
.bpv-f-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12.5px; font-weight: 620; color: var(--dsw-alias-label-primary, #d7dade); }
.bpv-f-actions { display: flex; gap: 6px; flex: none; }
.bpv-f-actions .bpv-btn { min-height: 24px; padding: 2px 10px; font-size: 11.5px; }
.bpv-f-paging { display: flex; align-items: center; gap: 10px; justify-content: flex-end; }
.bpv-f-pages { color: var(--dsw-alias-label-tertiary, #8a8f98); font-size: 11.5px; font-family: var(--at-font-mono); }`;
        (document.head || document.documentElement).appendChild(tag);
      } catch (e) { }
    }

    window.BpvFiles = {
      版本: 'files-v1',
      open: open,
      close: close
    };
    注样式();
    挂入口();
  } catch (error) {
    try { console.warn('[bpv-files] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();
