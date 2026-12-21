/* Blueprint viewer 页内模块·方案审核（p1/plan-review 分支 v1，2026-12-21 writer-b，t28）。
   契约=docs/p1-planreview-design.md（t25 设计，行号锚点见该档）；上游=canvas/client.js（下称 canvas）、
   studio 平台入口.js（下称 平台入口）。挂载点 viewer.html:105（defer，404 静默）；宿主接口 v33
   BpvHost（viewer.html:1716-1717：getTree/getProject/平台操作/loadTree/status，平台操作自动带项目）。

   ═══ 模块做什么（设计 §0/§2）═══
   灰卡由 MirrorRender 画好（台树折 方案们→灰节点）；官方「审核条」是 canvas React 副作用
   （canvas:7857-7904，在 window.MirrorRender 定义之外），viewer 没有那层 React——本模块自画：
   每份待定方案在 #stage 里按其灰卡砖（.nbrick[data-brick^="方案:<号>:"]；id 形态 canvas:1876-1877）
   的 offsetLeft/offsetTop 定位挂一条 .bpv-plan-bar（与砖同坐标系，缩放/平移自动跟随），
   内容「{谁} 提的分工方案 · 新建X个、改X个、删X个」+ 四钮 [不要][确认(primary)][＋新增节点][改]。
   按钮 → BpvHost.平台操作 发 确认方案/撤方案/改方案（平台入口:871-877）→ 成功建后即读 loadTree。

   ═══ 动作语义 ═══
   确认：POST {动作:'确认方案',号} → value.新节点们=照方案真建的节点（不开工）；DSH 就绪闸
     （平台入口:1120-1130，方案含普通节点且 DSH 关闭）message 原样落 status，不重试。
   不要：POST {动作:'撤方案',号}（11-25 用户口径：只要取消/确认两键；本模块照官方语义）。
   ＋新增（v1 最小，条上弥补上游撤了它）：小表单（名字必填+描述可选；类型固定普通；接在不写＝
     接在提的节点后面，canvas:4906 注）→ 新键+方案加一个（canvas:4914-4932 平移）→ 改方案整份重发。
   改（v1 只名字/描述；类型/大师维持原值）：小表单（项下拉+名字+描述）→ 方案换一个
     （canvas:4934-4937 平移，键与接在不动）→ 改方案整份重发。

   ═══ 重渲染触发（设计 §2.5：无新 setInterval/setTimeout/EventSource）═══
   ① 初始——模块加载即 schedule（getTree 为 null 时 render 无害空转）；② bpv-frame（SSE，
   viewer.html:620 在 renderTree:624 之前派发）——rAF 推迟到 render 之后取砖位置；③ 兜底——
   MutationObserver 观察 #stage childList+subtree（砖增删；只观察 childList 不观察 attributes：
   条自摆只改 style，避免自反馈环。条复用按 data-plan+sig（canvas:7858/:7880 同款），重渲染
   无 DOM 变更 → 观察器安静收敛）；pagehide disconnect+摘条（B5 纪律）。

   ═══ 边界（设计 §3）═══
   过期方案：方案Of 取不到（已确认/撤/别处改）→ 点击只 status(message/warn)，不发请求；
     POST 失败 ok:false → message 原文落 status(error)，条不关（下一帧 loadTree 清灰卡）。
   防重复：busy[号] 期间忽略再次点击（成败都清）。
   节点们 整份：改/新增都取当时 BpvHost.getTree() 里那份方案的最新 节点们（不缓存旧数组，
     canvas 整份交回同款，防 SSE 与点击竞态覆盖）。
   BpvHost 不在（独立打开/主脚本未就绪）→ 整模块 no-op；重复加载只认第一份。
   XSS 红线：一切 DOM 文案 textContent，禁 innerHTML。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvPlanReview) return; /* 幂等：同一文档重复注入只认第一份 */
  var host = window.BpvHost;
  if (!host || typeof host.getTree !== 'function' || typeof host.平台操作 !== 'function') {
    try { console.warn('[bpv-planreview] BpvHost 不在（独立打开/主脚本未就绪）：no-op'); } catch (e) { }
    return;
  }

  try {
    var busy = {};      /* 号 → true：动作在途防重复（设计 §3） */
    var observer = null;
    var scheduled = false;

    function 提示(text, tone) {
      try { if (typeof host.status === 'function') { host.status(text, tone); return; } } catch (e) { }
      try { console.log('[bpv-planreview]', tone ? '[' + tone + '] ' : '', text || ''); } catch (e) { }
    }
    function warn(text) { try { console.warn('[bpv-planreview] ' + text); } catch (e) { } }
    async function 建后即读() {
      try {
        if (typeof host.loadTree === 'function' && typeof host.getProject === 'function')
          return await host.loadTree(host.getProject());
      } catch (e) { /* 读失败不影响动作结果本身；SSE/轮询兜底 */ }
      return false;
    }

    /* ═══ 上游纯函数平移（canvas:4911-4948/:4954-4965；ES5 化，零副作用）═══ */

    /* 方案串（canvas:4911）：空/缺 → null，否则 String。 */
    function 方案串(v) { return v == null || v === '' ? null : String(v); }

    /* 这份方案里还没用过的键：新1、新2……（canvas:4914-4917） */
    function 新键(节点们) {
      var 列 = Array.isArray(节点们) ? 节点们 : [];
      var 用了 = {};
      for (var i = 0; i < 列.length; i++) 用了[String(列[i].键)] = true;
      for (var n = 1; ; n++) if (!用了['新' + n]) return '新' + n;
    }

    /* 面板交上来的值折成方案里的一项（canvas:4920-4925；非普通才带 大师）。 */
    function 项Of(值, 旧) {
      旧 = 旧 || {};
      var 项 = {};
      for (var k in 旧) 项[k] = 旧[k];
      项.名字 = 值.名字;
      项.类型 = 值.类型;
      项.描述 = 值.描述 || '';
      if (值.类型 !== '普通' && (值.大师 || 旧.改)) 项.大师 = 值.大师 || '';
      else delete 项.大师;
      return 项;
    }

    /* 往方案里加一个，接在 接在（键或编号；不给＝接在提的那个节点后面）（canvas:4928-4932）。 */
    function 方案加一个(节点们, 值, 接在) {
      var 列 = Array.isArray(节点们) ? 节点们 : [];
      var 项 = 项Of(值, null);
      项.键 = 新键(列);
      if (方案串(接在)) 项.接在 = String(接在);
      return 列.concat([项]);
    }

    /* 改方案里的一项（名字、类型、大师、描述），键和接在不动（canvas:4935-4937）。 */
    function 方案换一个(节点们, 键, 值) {
      var 列 = Array.isArray(节点们) ? 节点们 : [];
      return 列.map(function (x) { return String(x.键) === String(键) ? 项Of(值, x) : x; });
    }

    /* 从方案里拿掉一项：接在它后面的改接它原来接的地方（canvas:4940-4948）。v1 未用（删一项
       设计 §3 列为后续），平移备用——已核与 ops2 模块同名函数语义一致。 */
    function 方案拿掉(节点们, 键) {
      var 列 = Array.isArray(节点们) ? 节点们 : [];
      var 它 = null;
      for (var i = 0; i < 列.length; i++) if (String(列[i].键) === String(键)) { 它 = 列[i]; break; }
      if (!它) return 列;
      return 列.filter(function (x) { return x !== 它; }).map(function (x) {
        if (String(x.接在 == null ? '' : x.接在) !== String(键)) return x;
        var 余 = {};
        for (var k in x) if (k !== '接在') 余[k] = x[k];
        return (它.接在 == null || 它.接在 === '') ? 余 : Object.assign(余, { 接在: 它.接在 });
      });
    }

    /* 方案条上写的：谁提的、新建/改/删各几个（canvas:4954-4961；提的人名字取改前的）。 */
    function 方案说明(案, 节点们) {
      var 们 = 节点们 || [];
      var 提的 = null;
      for (var i = 0; i < 们.length; i++) if (们[i] && String(们[i].node_id) === String(案.提的 == null ? '' : 案.提的)) { 提的 = 们[i]; break; }
      var 项们 = (案 && 案.节点们) || [];
      var 改几个 = 0, 删项 = 0;
      for (var j = 0; j < 项们.length; j++) {
        if (方案串(项们[j].改)) 改几个++;
        if (方案串(项们[j].删)) 删项++;
      }
      var 待删 = 0;
      for (var k = 0; k < 们.length; k++) if (们[k] && 们[k].待删 != null && String(们[k].待删) === String(案.号)) 待删++;
      var 谁 = 提的 ? (提的.号 + '「' + ((提的.改前 && 提的.改前.名字) || 提的.名字 || '') + '」') : String(案.提的 == null ? '' : 案.提的);
      return { 谁: 谁, 几个: 项们.length - 改几个 - 删项, 改几个: 改几个, 删几个: Math.max(待删, 删项) };
    }

    /* 「新建 2 个、改 1 个、删 3 个」只写有的那几样（canvas:4963-4965）。 */
    function 方案几样(说明) {
      var parts = [];
      if (说明.几个) parts.push('新建 ' + 说明.几个 + ' 个');
      if (说明.改几个) parts.push('改 ' + 说明.改几个 + ' 个');
      if (说明.删几个) parts.push('删 ' + 说明.删几个 + ' 个');
      return parts.join('、');
    }

    /* ═══ 取数 ═══ */
    /* 当时树里那份方案的最新 节点们（设计 §3：整份取最新，不缓存）。 */
    function 最新方案(号) {
      var tree = null;
      try { tree = host.getTree(); } catch (e) { tree = null; }
      var 案们 = (tree && Array.isArray(tree.方案们)) ? tree.方案们 : [];
      for (var i = 0; i < 案们.length; i++) if (String(案们[i].号) === String(号)) return 案们[i];
      return null;
    }

    /* ═══ 渲染（设计 §2.3；官方条复用/清理/让位同款：canvas:7858-7904）═══ */
    function 造条(号) {
      var 条 = document.createElement('div');
      条.className = 'bpv-plan-bar';
      条.dataset.plan = 号;
      /* 官方同款（canvas:7870/:7872-7874）：条不触发画布平移/砖点击委托 */
      条.addEventListener('pointerdown', function (e) { try { e.stopPropagation(); } catch (err) { } });
      条.addEventListener('click', function (e) {
        var 钮 = null;
        try { 钮 = e && e.target && typeof e.target.closest === 'function' ? e.target.closest('button[data-do]') : null; } catch (err) { 钮 = null; }
        if (!钮) return;
        try { e.stopPropagation(); } catch (err) { }
        var 做 = 钮.dataset.do;
        if (做 === 'yes') void 定方案(号, true);
        else if (做 === 'no') void 定方案(号, false);
        else if (做 === 'add') 开加表单(号);
        else if (做 === 'edit') 开改表单(号);
      });
      return 条;
    }

    function 灌条(条, 说明) {
      var 字 = document.createElement('span');
      字.className = 'bpv-plan-what';
      字.textContent = 说明.谁 + ' 提的分工方案 · ' + (方案几样(说明) || '没有要动的');
      条.appendChild(字);
      var 钮们 = [
        { 做: 'no', 字: '不要', 主: false, 题: '不要这份方案（撤掉，不建节点）' },
        { 做: 'yes', 字: '确认', 主: true, 题: '按这份方案建真节点（不开工，开工由你在图上点）' },
        { 做: 'add', 字: '＋新增节点', 主: false, 题: '往这份方案里加一项（确认方案后才建）' },
        { 做: 'edit', 字: '改', 主: false, 题: '改方案里的一项（名字/描述）' }
      ];
      for (var i = 0; i < 钮们.length; i++) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 钮们[i].主 ? 'bpv-btn bpv-btn-primary' : 'bpv-btn';
        b.dataset.do = 钮们[i].做;
        b.textContent = 钮们[i].字;
        b.title = 钮们[i].题;
        条.appendChild(b);
      }
    }

    /* 这份方案的灰卡砖（id 前缀 方案:<号>:；data-brick 属性选择，引号/反斜杠转义）。 */
    function 灰砖们(stage, 号) {
      var esc = String(号).replace(/["\\]/g, '\\$&');
      var list = [];
      try {
        var els = stage.querySelectorAll('.nbrick[data-brick^="方案:' + esc + ':"]');
        for (var i = 0; i < els.length; i++) list.push(els[i]);
      } catch (e) { }
      return list;
    }

    /* 只有改/删、没有灰卡的方案：贴被改/待删卡（canvas:7864 同款 fallback）。 */
    function 标记砖们(stage, 节点们, 号) {
      var ids = [];
      for (var i = 0; i < 节点们.length; i++) {
        var n = 节点们[i];
        if (!n || n.node_id == null) continue;
        if ((n.待改 != null && String(n.待改) === 号) || (n.待删 != null && String(n.待删) === 号)) ids.push(String(n.node_id));
      }
      var list = [];
      for (var j = 0; j < ids.length; j++) {
        try {
          var el = stage.querySelector('.nbrick[data-brick="' + ids[j].replace(/["\\]/g, '\\$&') + '"]');
          if (el) list.push(el);
        } catch (e) { }
      }
      return list;
    }

    /* 摆位（设计 §2.3：灰卡最左 x；top=最大底+24；官方让位简化版 canvas:7892-7900）。 */
    function 摆条(条, 砖们, stage) {
      var 盒们 = [];
      for (var i = 0; i < 砖们.length; i++)
        盒们.push({ x: 砖们[i].offsetLeft, y: 砖们[i].offsetTop, w: 砖们[i].offsetWidth, h: 砖们[i].offsetHeight });
      if (!盒们.length) return;
      var 左 = 盒们[0].x, 底 = 盒们[0].y + 盒们[0].h;
      for (var j = 1; j < 盒们.length; j++) {
        if (盒们[j].x < 左) 左 = 盒们[j].x;
        if (盒们[j].y + 盒们[j].h > 底) 底 = 盒们[j].y + 盒们[j].h;
      }
      var 宽 = 条.offsetWidth || 320, 高 = 条.offsetHeight || 32;
      var 顶 = 底 + 24;
      var 卡盒们 = [];
      try {
        var 卡们 = stage.querySelectorAll('.nbrick');
        for (var m = 0; m < 卡们.length; m++)
          卡盒们.push({ x: 卡们[m].offsetLeft, y: 卡们[m].offsetTop, w: 卡们[m].offsetWidth, h: 卡们[m].offsetHeight });
      } catch (e) { }
      for (var pass = 0; pass < 8; pass++) { /* 让位最多 8 轮，防极端排版死循环 */
        var 压们 = [];
        for (var p = 0; p < 卡盒们.length; p++) {
          var b2 = 卡盒们[p];
          if (b2.x < 左 + 宽 && 左 < b2.x + b2.w && b2.y < 顶 + 高 && 顶 < b2.y + b2.h) 压们.push(b2);
        }
        if (!压们.length) break;
        var 最底 = 压们[0].y + 压们[0].h;
        for (var q = 1; q < 压们.length; q++) if (压们[q].y + 压们[q].h > 最底) 最底 = 压们[q].y + 压们[q].h;
        顶 = 最底 + 24;
      }
      条.style.left = 左 + 'px';
      条.style.top = 顶 + 'px';
    }

    function render() {
      var stage = document.getElementById('stage');
      if (!stage) return;
      var tree = null;
      try { tree = host.getTree(); } catch (e) { tree = null; }
      var 案们 = (tree && Array.isArray(tree.方案们)) ? tree.方案们 : [];
      var 节点们 = (tree && tree.nodes) || [];
      /* 现有条按 data-plan 索引复用（canvas:7858/:7867 同款）；不再有的收走（:7904） */
      var 条们 = {}, 旧条们 = [];
      var kids = stage.children || [];
      for (var c = 0; c < kids.length; c++) {
        var el = kids[c];
        if (el && el.classList && typeof el.classList.contains === 'function' && el.classList.contains('bpv-plan-bar')) {
          旧条们.push(el);
          if (el.dataset && el.dataset.plan) 条们[el.dataset.plan] = el;
        }
      }
      var 活号们 = {};
      for (var j = 0; j < 案们.length; j++) {
        var 案 = 案们[j];
        var 号 = String(案.号 == null ? '' : 案.号);
        if (!号) continue;
        var 砖们 = 灰砖们(stage, 号);
        if (!砖们.length) 砖们 = 标记砖们(stage, 节点们, 号);
        if (!砖们.length) continue; /* 图上没有这张方案的卡：不挂条（canvas:7866 同款） */
        活号们[号] = true;
        var 条 = 条们[号];
        if (!条) { 条 = 造条(号); try { stage.appendChild(条); } catch (e) { continue; } }
        var 说明 = 方案说明(案, 节点们);
        var 签 = JSON.stringify([说明.谁, 说明.几个, 说明.改几个, 说明.删几个]);
        if (条.dataset.sig !== 签) { /* 内容只在说明变了才重建（canvas:7880 同款） */
          条.dataset.sig = 签;
          while (条.firstChild) { try { 条.removeChild(条.firstChild); } catch (e) { break; } }
          灌条(条, 说明);
        }
        摆条(条, 砖们, stage);
      }
      for (var k = 0; k < 旧条们.length; k++) {
        var el2 = 旧条们[k];
        var 它号 = el2.dataset && el2.dataset.plan;
        if (!活号们[它号]) { try { el2.remove(); } catch (e) { try { stage.removeChild(el2); } catch (e2) { } } }
      }
    }

    /* ═══ 动作（设计 §2.4；全部走 BpvHost.平台操作，成功建后即读）═══ */
    async function 定方案(号, 确认) {
      if (busy[号]) return;
      busy[号] = true;
      try {
        提示('正在' + (确认 ? '确认' : '不要') + '方案 ' + 号 + '…', 'running');
        var 果 = await host.平台操作({ 动作: 确认 ? '确认方案' : '撤方案', 号: 号 });
        if (!果 || !果.ok) { 提示((果 && 果.message) || '操作失败', 'error'); return; }
        var 新们 = (果.value && 果.value.新节点们) || [];
        await 建后即读();
        if (确认) 提示('方案确认了：' + (新们.length ? '新建 ' + 新们.length + ' 个。开工由你在图上点。' : '没有要动的'), 'success');
        else 提示('已不要这份方案 ' + 号, 'success');
      } catch (error) {
        提示('方案操作出错：' + ((error && error.message) || error), 'error');
      } finally { delete busy[号]; }
    }

    /* 提交时取当时最新 节点们 再改（设计 §3）；过期/缺项只提示不发请求。 */
    async function 改方案提交(号, 节点们, 成功字) {
      if (busy[号]) return false;
      busy[号] = true;
      try {
        提示('正在改方案 ' + 号 + '…', 'running');
        var 果 = await host.平台操作({ 动作: '改方案', 号: 号, 节点们: 节点们 });
        if (!果 || !果.ok) { 提示((果 && 果.message) || '操作失败', 'error'); return false; }
        await 建后即读();
        提示(成功字, 'success');
        return true;
      } catch (error) {
        提示('改方案出错：' + ((error && error.message) || error), 'error');
        return false;
      } finally { delete busy[号]; }
    }

    /* ═══ 小表单（.bpv-* 词汇照 viewer 主脚本 v24 惯例：dialog+card+label+input+textarea+foot）═══ */
    function 表单壳(标题, 说明字, id) {
      var existing = null;
      try { existing = document.getElementById(id); } catch (e) { }
      if (existing) return null;
      var dlg = document.createElement('dialog');
      dlg.id = id;
      dlg.className = 'bpv-dialog';
      var card = document.createElement('div');
      card.className = 'bpv-card';
      card.style.width = 'min(360px, calc(100vw - 32px))';
      var h = document.createElement('h3'); h.className = 'bpv-title'; h.textContent = 标题;
      var note = document.createElement('p'); note.className = 'bpv-note'; note.textContent = 说明字;
      card.appendChild(h); card.appendChild(note);
      dlg.appendChild(card);
      dlg.addEventListener('close', function () { try { dlg.remove(); } catch (e) { } }, { once: true });
      return { dlg: dlg, card: card };
    }

    function 灌字段(card) {
      var 名label = document.createElement('label'); 名label.className = 'bpv-label'; 名label.textContent = '名字（必填）';
      var nameInput = document.createElement('input');
      nameInput.className = 'bpv-input';
      nameInput.maxLength = 60; /* 服务端同口径截断（平台入口:744 长度(名字,60)） */
      nameInput.placeholder = '60 字以内';
      名label.appendChild(nameInput);
      card.appendChild(名label);
      var 述label = document.createElement('label'); 述label.className = 'bpv-label'; 述label.textContent = '描述（可选，多行）';
      var infoArea = document.createElement('textarea');
      infoArea.className = 'bpv-textarea';
      infoArea.rows = 3;
      infoArea.placeholder = '给这个节点的话';
      述label.appendChild(infoArea);
      card.appendChild(述label);
      return { nameInput: nameInput, infoArea: infoArea };
    }

    function 灌foot(card, 确认字, onGo) {
      var foot = document.createElement('div'); foot.className = 'bpv-foot';
      var 取消 = document.createElement('button'); 取消.type = 'button'; 取消.className = 'bpv-btn';
      取消.textContent = '取消'; 取消.title = '取消（Esc）';
      取消.addEventListener('click', function () { try { dlgClose(foot); } catch (e) { } });
      var go = document.createElement('button'); go.type = 'button'; go.className = 'bpv-btn bpv-btn-primary';
      go.textContent = 确认字;
      go.addEventListener('click', onGo);
      foot.appendChild(取消); foot.appendChild(go);
      card.appendChild(foot);
      return go;
    }
    function dlgClose(el) { /* 从按钮爬到 dialog 收起（stub/真实 DOM 通用） */
      var p = el;
      while (p) { if (p.tagName === 'dialog' || (p.className && String(p.className).indexOf('bpv-dialog') >= 0)) break; p = p.parentNode; }
      if (p) { try { p.close(); } catch (e) { try { p.remove(); } catch (e2) { } } }
    }

    /* ＋新增（设计 §2.4 v1 最小）：名字必填+描述可选；类型固定普通；接在不写＝接在提的后面。 */
    function 开加表单(号) {
      var 壳 = 表单壳('往方案 ' + 号 + ' 加一项',
        '类型固定普通；不选接谁＝接在提方案的那个节点后面。确认方案后才建出真节点。',
        'bpv-planreview-add');
      if (!壳) return;
      var 字段 = 灌字段(壳.card);
      var go = 灌foot(壳.card, '加这项', function () {
        var 名字 = String(字段.nameInput.value || '').trim();
        if (!名字) { 提示('要写名字', 'warn'); try { 字段.nameInput.focus(); } catch (e) { } return; }
        var 描述 = String(字段.infoArea.value || '').trim();
        try { dlgClose(go); } catch (e) { }
        void 加提交(号, 名字, 描述);
      });
      document.body.appendChild(壳.dlg);
      try { 壳.dlg.showModal(); 字段.nameInput.focus(); } catch (e) { try { 壳.dlg.remove(); } catch (e2) { } }
    }
    async function 加提交(号, 名字, 描述) {
      var 案 = 最新方案(号);
      if (!案) { 提示('这份方案已经不在了（可能刚被确认或不要）', 'warn'); return; }
      var 节点们 = 方案加一个(案.节点们 || [], { 名字: 名字, 类型: '普通', 描述: 描述 }, null);
      void await 改方案提交(号, 节点们, '已往方案 ' + 号 + ' 加一项：' + 名字);
    }

    /* 改（v1 只 名字/描述；类型/大师维持原值——项Of(值,旧) 语义，键与接在不动）。 */
    function 开改表单(号) {
      var 案 = 最新方案(号);
      if (!案) { 提示('这份方案已经不在了（可能刚被确认或不要）', 'warn'); return; }
      var 列 = Array.isArray(案.节点们) ? 案.节点们 : [];
      if (!列.length) { 提示('这份方案里没有可改的项', 'warn'); return; }
      var 壳 = 表单壳('改方案 ' + 号 + ' 的一项',
        '只改名字/描述；类型、接在不动。带 改/删 的是动已有节点的项。',
        'bpv-planreview-edit');
      if (!壳) return;
      var 项label = document.createElement('label'); 项label.className = 'bpv-label'; 项label.textContent = '改哪一项';
      var sel = document.createElement('select');
      sel.className = 'bpv-select';
      var byKey = {};
      for (var i = 0; i < 列.length; i++) {
        var 项 = 列[i];
        var 键 = String(项.键 == null ? '' : 项.键);
        byKey[键] = 项;
        var o = document.createElement('option');
        o.value = 键;
        o.textContent = 键 + ' ' + (项.名字 || '') +
          (项.改 ? '（改 ' + 项.改 + '）' : '') + (项.删 ? '（删 ' + 项.删 + '）' : '');
        sel.appendChild(o);
      }
      项label.appendChild(sel);
      壳.card.appendChild(项label);
      var 字段 = 灌字段(壳.card);
      function 预填() {
        var 项 = byKey[String(sel.value || '')] || null;
        字段.nameInput.value = 项 ? String(项.名字 || '') : '';
        字段.infoArea.value = 项 ? String(项.描述 || '') : '';
      }
      sel.addEventListener('change', 预填);
      预填();
      var go = 灌foot(壳.card, '改这项', function () {
        var 键 = String(sel.value || '');
        var 项 = byKey[键];
        if (!项) { 提示('那一项已经不在这份方案里了', 'warn'); return; }
        var 名字 = String(字段.nameInput.value || '').trim();
        if (!名字) { 提示('要写名字', 'warn'); try { 字段.nameInput.focus(); } catch (e) { } return; }
        var 描述 = String(字段.infoArea.value || '').trim();
        try { dlgClose(go); } catch (e) { }
        void 改提交(号, 键, 名字, 描述);
      });
      document.body.appendChild(壳.dlg);
      try { 壳.dlg.showModal(); 字段.nameInput.focus(); } catch (e) { try { 壳.dlg.remove(); } catch (e2) { } }
    }
    async function 改提交(号, 键, 名字, 描述) {
      var 案 = 最新方案(号);
      if (!案) { 提示('这份方案已经不在了（可能刚被确认或不要）', 'warn'); return; }
      var 列 = Array.isArray(案.节点们) ? 案.节点们 : [];
      var 项 = null;
      for (var i = 0; i < 列.length; i++) if (String(列[i].键) === String(键)) { 项 = 列[i]; break; }
      if (!项) { 提示('那一项已经不在这份方案里了（可能刚被改）', 'warn'); return; }
      /* 类型/大师照旧值带过（项Of 语义：非普通才留 大师）；键与接在不动。 */
      var 节点们 = 方案换一个(列, 键, { 名字: 名字, 类型: 项.类型 || '普通', 描述: 描述, 大师: 项.大师 });
      void await 改方案提交(号, 节点们, '已改方案 ' + 号 + ' 的一项：' + 名字);
    }

    /* ═══ 触发接线（设计 §2.5：rAF 去抖；无新定时器/连接）═══ */
    function schedule() {
      if (scheduled) return;
      scheduled = true;
      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(function () { scheduled = false; try { render(); } catch (e) { warn('render 失败：' + (e && e.message)); } });
      } else { scheduled = false; try { render(); } catch (e) { warn('render 失败：' + (e && e.message)); } }
    }

    function 收场() {
      try { if (observer) observer.disconnect(); } catch (e) { }
      observer = null;
      try {
        var stage = document.getElementById('stage');
        if (stage && stage.children) {
          for (var i = stage.children.length - 1; i >= 0; i--) {
            var el = stage.children[i];
            if (el && el.classList && typeof el.classList.contains === 'function' && el.classList.contains('bpv-plan-bar'))
              { try { el.remove(); } catch (e) { try { stage.removeChild(el); } catch (e2) { } } }
          }
        }
      } catch (e) { }
    }

    try { window.addEventListener('bpv-frame', function () { schedule(); }); } catch (e) { }
    try { window.addEventListener('pagehide', 收场); } catch (e) { }
    var stage0 = document.getElementById('stage');
    if (stage0 && typeof window.MutationObserver === 'function') {
      try {
        observer = new window.MutationObserver(function () { schedule(); });
        observer.observe(stage0, { childList: true, subtree: true });
      } catch (e) { observer = null; }
    }

    /* ═══ 布局样式（canvas:1281 注入手法同款：id 标记单实例；按钮复用 viewer.html 的 .bpv-btn）═══ */
    function 注样式() {
      try {
        if (document.getElementById('blueprint-planreview/planreview.css')) return;
        var tag = document.createElement('style');
        tag.id = 'blueprint-planreview/planreview.css';
        tag.textContent = [
          '.bpv-plan-bar { position: absolute; z-index: 5; display: flex; align-items: center; gap: 8px;',
          '  flex-wrap: wrap; padding: 4px 10px; max-width: 720px; white-space: nowrap; user-select: none;',
          '  background: var(--at-surface-strong); border: 1px solid var(--at-border-glass);',
          '  border-radius: var(--at-radius-pill); box-shadow: var(--at-shadow-sm);',
          '  font: 12px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif;',
          '  color: var(--dsw-alias-label-primary, #d7dade); }',
          '.bpv-plan-bar .bpv-plan-what { color: var(--dsw-alias-label-secondary, #a7adb8); font-size: 12px; }',
          '.bpv-plan-bar .bpv-btn { min-height: 26px; padding: 3px 10px; font-size: 11.5px; flex: none; }'
        ].join('\n');
        (document.head || document.documentElement).appendChild(tag);
      } catch (e) { /* 样式注入失败只影响观感 */ }
    }

    window.BpvPlanReview = {
      版本: 'planreview-v1',
      render: render /* 公开手渲染（验收/调试可直调；正常路径走 schedule 三路触发） */
    };
    注样式();
    schedule(); /* 初始：树未到时空转无害，MutationObserver 兜住首渲染 */
  } catch (error) {
    try { console.warn('[bpv-planreview] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();
