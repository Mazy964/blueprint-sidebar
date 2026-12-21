/* Blueprint 侧栏 viewer 页内拖节点模块 —— assets/viewer-drag.js（P1·G，BpvDrag v1，2026-12-21 writer-c）。
   契约=docs/p1-drag-design.md（t26；上游取证行号均引自该文档）。三意图落点（设计 §2.1）：
   卡内=当孩子（POST 上一层=目标号，序缺省排尾）/ 同层缝=排先后（序=后一张在层-源序列的下标）/
   空白=成根（上一层=null）。服务端窄口 {动作:'挪节点', 编号, 上一层, 序?}（内核 节点.js:569-606：
   接到上一层后面、null=成根、序 0 起缺省排尾、不能挪到它自己或它后面、同层同位回 false）。
   接线（零共享文件）：viewer.html:106 defer 挂载点 + window.BpvHost（:1716-1717 getTree/getProject/
   平台操作/loadTree/status）。幂等加载；用完即还——无定时器/无 EventSource/零新增 fetch，
   唯一网络出口=BpvHost.平台操作；手势监听走一次性 AbortController。
   冲突面（设计 §③）：stage bubble pointerdown 命中可拖砖即 stopPropagation（pan 的 viewport
   监听在冒泡上层收不到→相机冻结）；3px 阈值内=普通点击（band select/开对话照旧）；真拖后吞一次
   click（upstream 拖节点.js:674-682 同款，防松手点落在带上误开对话）；砖上控件排除表（:686 同款）；
   Escape/blur/pointercancel 取消；SSE 重渲染=树签名变化即取消（upstream :667-672 起图有效 同款）。 */
(function () {
  'use strict';
  if (window.BpvDrag) return; /* 幂等：同一文档重复注入只认第一份 */

  var VERSION = 1;
  var stage = null;        /* #stage（静态元素，mirror 只往里放砖） */
  var 手 = null;           /* 当前手势 */
  var 帧 = 0;              /* rAF 节流 */
  var 抑制点击 = null;     /* 真拖后要吞一次的 pointerId */
  var busy = {};           /* 编号 → true（挪节点 POST+读回窗口） */
  var 描框 = null;         /* 当前 .bpv-drag-target 砖 */
  var 缝条 = null;         /* .bpv-drag-gap 指示条 */
  var lastDropRecord = null;
  var 启用 = true;

  function 警(text) { try { console.warn('[bpv-drag] ' + text); } catch (e) { } }
  function 宿主() { return window.BpvHost && typeof window.BpvHost.平台操作 === 'function' ? window.BpvHost : null; }
  function 取树() { try { var h = 宿主(); return h && h.getTree ? h.getTree() : null; } catch (e) { return null; } }
  function 状态(text, tone) { try { var h = 宿主(); if (h && h.status) h.status(text, tone); } catch (e) { } }
  function 树签名(tree) { try { return JSON.stringify(tree && tree.nodes); } catch (e) { return null; } }
  /* 上一层归一（台树.js:25 串：null/''→null，否则 String）——根层判据 */
  function 母Of(n) { return n == null || n.上一层 == null || n.上一层 === '' ? null : String(n.上一层); }
  function 号Of(n) { return String((n && (n.号 || n.node_id)) || ''); }

  function 树节点(树, id) {
    if (!树 || !树.nodes) return null;
    for (var i = 0; i < 树.nodes.length; i++) if (树.nodes[i].node_id === id) return 树.nodes[i];
    return null;
  }

  /* 该层兄弟按 序 排序（kernel 拖放先后同款）——缝判定与同位/序计算共用的真值序列 */
  function 层序表(树, 母) {
    var 列 = [];
    if (!树 || !树.nodes) return 列;
    for (var i = 0; i < 树.nodes.length; i++) if (母Of(树.nodes[i]) === 母) 列.push(树.nodes[i]);
    列.sort(function (a, b) { return (Number(a.序) || 0) - (Number(b.序) || 0); });
    return 列;
  }

  /* 全部层母号（首项 null=根层）——缝判定遍历用 */
  function 层列表(树) {
    var 见 = {}, 出 = [null];
    for (var i = 0; i < 树.nodes.length; i++) {
      var 母 = 母Of(树.nodes[i]);
      if (母 != null && !见[母]) { 见[母] = true; 出.push(母); }
    }
    return 出;
  }

  /* 源的后代闭包（供落点排除：不能挪到它自己或它后面，内核 节点.js:577） */
  function 后代集(树, 号) {
    var 集 = {}; 集[String(号)] = true;
    var 变 = true;
    while (变) {
      变 = false;
      for (var i = 0; i < (树 && 树.nodes ? 树.nodes.length : 0); i++) {
        var n = 树.nodes[i], 母 = 母Of(n);
        if (母 != null && 集[母] && !集[n.node_id]) { 集[n.node_id] = true; 变 = true; }
      }
    }
    return 集;
  }

  function 砖表() { /* stage 里全部砖（.nbrick；.ngbrick 镜像天然不在选择器内） */
    var 出 = [];
    try {
      var 们 = stage.querySelectorAll('.nbrick[data-brick]');
      for (var i = 0; i < 们.length; i++) 出.push(们[i]);
    } catch (e) { }
    return 出;
  }
  function rectOf(el) { try { return el.getBoundingClientRect(); } catch (e) { return null; } }

  /* 镜头倍数：stage 只被 applyCam 的 translate+scale 变换（viewer.html:645），
     rect.width/offsetWidth 即 z；无内容时退 1。落点判定全在屏幕空间，z 只用于跟手与缝条换算 */
  function 缩放() {
    try {
      var r = stage.getBoundingClientRect(), w = stage.offsetWidth;
      if (w > 0 && r.width > 0) return r.width / w;
    } catch (e) { }
    return 1;
  }

  function 距矩形(p, r) {
    var dx = p.x < r.left ? r.left - p.x : (p.x > r.right ? p.x - r.right : 0);
    var dy = p.y < r.top ? r.top - p.y : (p.y > r.bottom ? p.y - r.bottom : 0);
    return Math.hypot(dx, dy);
  }

  /* 轴自适应缝带：X 重叠 Y 分离=竖向缝（子层常规）；Y 重叠 X 分离=横向缝（根排）。
     返回屏幕空间矩形带（含 2px 最小缝），指针落带内（±4 容差）即该缝。 */
  function 缝带(a, b) {
    var xo = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    var yo = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (xo > 8 && yo < 0) {
      var 上 = a.top < b.top ? a : b, 下 = a.top < b.top ? b : a;
      if (下.top - 上.bottom > 2) return { 竖: true, x1: Math.max(a.left, b.left), x2: Math.min(a.right, b.right), y1: 上.bottom, y2: 下.top };
    } else if (yo > 8 && xo < 0) {
      var 左 = a.left < b.left ? a : b, 右 = a.left < b.left ? b : a;
      if (右.left - 左.right > 2) return { 竖: false, x1: 左.right, x2: 右.left, y1: Math.max(a.top, b.top), y2: Math.min(a.bottom, b.bottom) };
    }
    return null;
  }
  /* ── 三意图落点判定（设计 §2.3；全屏空间 DOM rect，不做缩放换算）── */
  function 命中落点(指针, 树, 源id) {
    if (!树 || !树.nodes) return null;
    var 砖们 = 砖表(), rect = {}, 节 = {};
    for (var i = 0; i < 砖们.length; i++) {
      var id = 砖们[i].getAttribute('data-brick'), r = rectOf(砖们[i]);
      if (id == null || !r) continue;
      rect[id] = r;
      节[id] = 树节点(树, id);
    }
    var 后代 = 后代集(树, 源id);
    /* 意图 1：卡内（8px 松弛）→ 当它的孩子（序缺省=排最后） */
    for (var c = 0; c < 砖们.length; c++) {
      var id2 = 砖们[c].getAttribute('data-brick'), n2 = 节[id2], r2 = rect[id2];
      if (!n2 || n2.灰 || n2.队员 || id2 === 源id || 后代[id2]) continue;
      if (指针.x >= r2.left - 8 && 指针.x <= r2.right + 8 && 指针.y >= r2.top - 8 && 指针.y <= r2.bottom + 8)
        return { 意图: '孩子', 上一层: String(id2), 序: null, 目标名: 号Of(n2), 目标el: 砖们[c], 缝: null };
    }
    /* 意图 2：同层缝 → 排先后（序=后一张在(层-源)序列的下标；源相邻缝与并行组内缝跳过） */
    var 层们 = 层列表(树);
    for (var L = 0; L < 层们.length; L++) {
      var 母 = 层们[L];
      var 兄弟 = 层序表(树, 母).filter(function (n) { return !n.灰 && !n.队员 && rect[n.node_id]; });
      for (var s = 1; s < 兄弟.length; s++) {
        var a = 兄弟[s - 1], b = 兄弟[s];
        if (a.node_id === 源id || b.node_id === 源id) continue;
        if (a.并行母组 && a.并行母组 === b.并行母组) continue; /* 并行组内缝=Wave 2 */
        var 带 = 缝带(rect[a.node_id], rect[b.node_id]);
        if (带 && 指针.x >= 带.x1 - 4 && 指针.x <= 带.x2 + 4 && 指针.y >= 带.y1 - 4 && 指针.y <= 带.y2 + 4) {
          var 无源 = 兄弟.filter(function (n) { return n.node_id !== 源id; });
          var 位 = 无源.indexOf(b);
          if (位 >= 0) return { 意图: '排先后', 上一层: 母, 序: 位, 后名: 号Of(b), 目标el: null, 缝: 带 };
        }
      }
    }
    /* 意图 3：空白成根——先判近砖：离任何砖（源除外，源跟手走）<24px 一律回原位 */
    for (var d = 0; d < 砖们.length; d++) {
      var id3 = 砖们[d].getAttribute('data-brick');
      if (id3 === 源id || !rect[id3]) continue;
      if (距矩形(指针, rect[id3]) < 24) return null;
    }
    var 意 = { 意图: '成根', 上一层: null, 序: null, 目标el: null, 缝: null };
    /* 根排水平带内按指针前方的根数给序（左于首根=0/两根间=右根下标/右于末根=排尾仍可精插） */
    var 根们 = 层序表(树, null).filter(function (n) { return !n.灰 && !n.队员 && rect[n.node_id] && n.node_id !== 源id; });
    if (根们.length) {
      var 顶 = Infinity, 底 = -Infinity, 前 = 0;
      for (var g = 0; g < 根们.length; g++) {
        var gr = rect[根们[g].node_id];
        顶 = Math.min(顶, gr.top); 底 = Math.max(底, gr.bottom);
        if ((gr.left + gr.right) / 2 < 指针.x) 前++;
      }
      if (指针.y >= 顶 - 12 && 指针.y <= 底 + 12) 意.序 = 前;
    }
    return 意;
  }

  /* 同位预检（对齐内核 :583 语义）：上一层没变 且 序==源当前位（缺省序=源已是末位）→ 不发 POST */
  function 同位(落点, 树, 源id) {
    var 源 = 树节点(树, 源id);
    if (!源) return false;
    var 母 = 母Of(源), 目 = 落点.上一层 == null ? null : String(落点.上一层);
    if (目 !== 母) return false;
    var 全层 = 层序表(树, 母), 位 = 全层.indexOf(源);
    if (落点.序 == null) return 位 === 全层.length - 1;
    return Number(落点.序) === 位;
  }

  /* ── 视觉反馈（设计 §2.4；agent-teams 令牌，无定时器）── */
  function 清反馈(砖) {
    var el = 砖 || (手 && 手.brick);
    if (el) { try { el.classList.remove('bpv-drag-lift'); el.style.transform = ''; } catch (e) { } }
    if (描框) { try { 描框.classList.remove('bpv-drag-target'); } catch (e) { } 描框 = null; }
    if (缝条) { try { 缝条.remove(); } catch (e) { } 缝条 = null; }
  }

  function 反馈(落点) {
    var 目标 = 落点 && 落点.意图 === '孩子' ? 落点.目标el : null;
    if (描框 !== 目标) {
      if (描框) { try { 描框.classList.remove('bpv-drag-target'); } catch (e) { } }
      if (目标) { try { 目标.classList.add('bpv-drag-target'); } catch (e) { } }
      描框 = 目标;
    }
    var 带 = 落点 && 落点.意图 === '排先后' ? 落点.缝 : null;
    if (带) {
      if (!缝条) { 缝条 = document.createElement('div'); 缝条.className = 'bpv-drag-gap'; stage.appendChild(缝条); }
      var r = stage.getBoundingClientRect(), z = 缩放();
      if (带.竖) { /* 横条：兄弟竖排之间的插入线 */
        缝条.style.left = ((带.x1 - r.left) / z) + 'px';
        缝条.style.top = ((((带.y1 + 带.y2) / 2) - r.top) / z - 1.5) + 'px';
        缝条.style.width = ((带.x2 - 带.x1) / z) + 'px';
        缝条.style.height = '3px';
      } else { /* 竖条：根排横向之间的插入线 */
        缝条.style.left = ((((带.x1 + 带.x2) / 2) - r.left) / z - 1.5) + 'px';
        缝条.style.top = ((带.y1 - r.top) / z) + 'px';
        缝条.style.width = '3px';
        缝条.style.height = ((带.y2 - 带.y1) / z) + 'px';
      }
    } else if (缝条) { try { 缝条.remove(); } catch (e) { } 缝条 = null; }
  }
  /* ── 手势状态机（设计 §2.2；3px 阈值/捕获/点击抑制=upstream 同款）── */
  function 按下(e) {
    if (!启用 || 手 || e.button !== 0) return;
    if (!宿主()) return;
    try { if (e.target.closest('button, a, input, textarea, select, details, form')) return; } catch (err) { return; }
    var 砖 = null;
    try { 砖 = e.target.closest('.nbrick'); } catch (err) { }
    var id = 砖 ? 砖.getAttribute('data-brick') : null;
    if (!id) return; /* 空白：不拦，pan 照旧 */
    var 树 = 取树(), 节 = 树节点(树, id);
    if (!节 || 节.灰 || 节.队员) return; /* 灰卡/队员/孤儿 DOM：不拦（pan 可用） */
    if (busy[id]) { 状态('正在挪 ' + 号Of(节) + '…，稍等', 'warn'); return; }
    e.stopPropagation(); /* pan 的 viewport 监听在冒泡上层收不到 → 相机冻结（设计 §③） */
    e.preventDefault();  /* 防正文手势被当文字选择（upstream :692；Chrome 不杀 click） */
    手 = { id: id, 名: 号Of(节), pid: e.pointerId, x: e.clientX, y: e.clientY, 到x: e.clientX, 到y: e.clientY,
      起: false, 砖: 砖, 树: 树, 起签名: 树签名(树), 落点: null, 监听: new AbortController() };
    var opt = { capture: true, signal: 手.监听.signal };
    window.addEventListener('pointermove', 移动, opt);
    window.addEventListener('pointerup', function (ev) { 放下(ev, true); }, opt);
    window.addEventListener('pointercancel', function (ev) { 放下(ev, false); }, opt);
    window.addEventListener('blur', function () { if (手) 取消(); }, { signal: 手.监听.signal });
    window.addEventListener('keydown', 逃逸, opt);
  }

  function 逃逸(e) {
    if (e.key !== 'Escape' || !手 || !手.起) return;
    e.preventDefault();
    e.stopPropagation();
    取消();
  }

  function 移动(e) {
    if (!手 || e.pointerId !== 手.pid) return;
    if (!(e.buttons & 1)) { 放下(e, 手.起); return; } /* 按键丢失：按当前状态收（upstream :641 同款） */
    if (!手.起) {
      if (Math.hypot(e.clientX - 手.x, e.clientY - 手.y) < 3) return;
      手.起 = true;
      抑制点击 = 手.pid;
      try { stage.setPointerCapture(手.pid); } catch (err) { } /* upstream :648：捕获挂常驻 stage */
      try { 手.砖.classList.add('bpv-drag-lift'); } catch (err) { }
    }
    手.到x = e.clientX; 手.到y = e.clientY;
    if (!帧) 帧 = requestAnimationFrame(function () { 帧 = 0; 更新拖动(); });
  }

  function 更新拖动() {
    if (!手 || !手.起) return;
    if (!手.砖 || !手.砖.isConnected) { 取消(); return; } /* 树重渲染拆了砖 → 取消 */
    try { if (document.querySelector('dialog[open]')) { 取消(); return; } } catch (e) { }
    var 现树 = 取树();
    if (树签名(现树) !== 手.起签名) { 状态('图纸结构已变化，请重试', 'warn'); 取消(); return; }
    var z = 缩放();
    try {
      手.砖.style.transform = 'translate3d(' + ((手.到x - 手.x) / z) + 'px,' + ((手.到y - 手.y) / z) + 'px,0)';
    } catch (e) { }
    手.落点 = 命中落点({ x: 手.到x, y: 手.到y }, 手.树, 手.id);
    反馈(手.落点);
  }

  function 清手() {
    var h = 手;
    手 = null;
    if (!h) return null;
    try { h.监听.abort(); } catch (e) { }
    try { if (stage.hasPointerCapture && stage.hasPointerCapture(h.pid)) stage.releasePointerCapture(h.pid); } catch (e) { }
    if (帧) { cancelAnimationFrame(帧); 帧 = 0; }
    清反馈(h.砖);
    return h;
  }
  function 取消() { 清手(); }

  function 放下(e, 提交) {
    if (!手 || (e && e.pointerId != null && e.pointerId !== 手.pid)) return;
    var h = 清手();
    if (!h) return;
    if (!提交 || !h.起) return; /* <3px=普通点击：什么都不做，band click 照常 */
    var 落点 = 命中落点({ x: e.clientX, y: e.clientY }, h.树, h.id); /* 松手点现算（rAF 可能滞后一帧） */
    if (!落点) return; /* 回原位（自家分支/近砖非落点） */
    if (同位(落点, h.树, h.id)) { 状态('位置没变：' + h.名, 'warn'); return; }
    void 提交挪(h, 落点);
  }

  /* ── 提交：平台 挪节点 → 建后即读 → 自证回读（设计 §2.5）── */
  async function 提交挪(h, 落点) {
    busy[h.id] = true;
    状态('正在挪 ' + h.名 + '…', 'running');
    var body = { 动作: '挪节点', 编号: h.id, 上一层: 落点.上一层 };
    if (落点.序 != null) body.序 = 落点.序;
    lastDropRecord = { 从: h.id, 名: h.名, 到上一层: 落点.上一层, 序: 落点.序 == null ? null : 落点.序,
      ok: null, 挪了: null, message: null, 读回: null, at: Date.now() };
    var 果 = null;
    try { 果 = await 宿主().平台操作(body); }
    catch (error) { 果 = { ok: false, message: (error && error.message) || String(error) }; }
    lastDropRecord.ok = !!果.ok;
    lastDropRecord.message = 果.ok ? null : (果.message || null);
    if (!果.ok) { delete busy[h.id]; 状态(果.message || '挪节点失败', 'error'); return; }
    lastDropRecord.挪了 = 果.value ? 果.value.挪了 : undefined;
    if (果.value && 果.value.挪了 === false) { delete busy[h.id]; 状态('位置没变：' + h.名, 'warn'); return; }
    var 读好 = false;
    try { 读好 = await 宿主().loadTree(宿主().getProject()); } catch (error) { }
    delete busy[h.id];
    var 树 = 取树(), n = 树节点(树, h.id);
    var 期望 = 落点.上一层 == null ? null : String(落点.上一层);
    var 实际 = n ? (n.上一层 == null || n.上一层 === '' ? null : String(n.上一层)) : null;
    lastDropRecord.读回 = n ? 实际 : '缺';
    if (读好 && n && 实际 === 期望) {
      状态('已挪：' + h.名 + ' 接到 ' + (期望 == null ? '根排' : 期望) + ' 后面'
        + (落点.序 != null ? ' 第 ' + 落点.序 + ' 个' : '') + '（树已确认）', 'success');
    } else if (n) {
      状态('挪了但树没对上（' + h.名 + ' 上一层=' + (实际 == null ? '根' : 实际) + '），以树为准', 'warn');
    } else if (读好) {
      状态('已挪 ' + h.名 + '，但读回没找到该节点', 'warn');
    } /* 读失败：loadTree 已落其错误文案，不覆盖（设计 §2.5） */
  }

  /* ── 点击抑制（upstream :674-682 同款）：真拖后吞一次 stage click，下一次 pointerdown 复位 ── */
  function 吞点击(e) {
    if (抑制点击 == null || !(e.pointerId > 0) || e.pointerId !== 抑制点击) return;
    e.preventDefault();
    e.stopPropagation();
  }

  function 注样式() {
    if (document.getElementById('bpv-drag-style')) return;
    var s = document.createElement('style');
    s.id = 'bpv-drag-style';
    s.textContent = '.bpc .nbrick.bpv-drag-lift{z-index:30;cursor:grabbing;box-shadow:var(--at-shadow-card,0 12px 30px -12px rgba(76,110,245,.16)),0 2px 6px -1px rgba(167,173,184,.05)}'
      + '.bpc .nbrick.bpv-drag-target{outline:1.5px solid var(--dsw-alias-state-business-primary,#4c6ef5);outline-offset:2px;box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-business-primary,#4c6ef5) 22%,transparent)}'
      + '.bpc .bpv-drag-gap{position:absolute;z-index:25;pointer-events:none;border-radius:999px;background:var(--at-accent-grad,linear-gradient(135deg,#4c6ef5,#69db7c))}';
    (document.head || document.documentElement).appendChild(s);
  }

  function 初始化() {
    stage = document.getElementById('stage');
    if (!stage) { 警('#stage 不在，拖节点模块挂起'); return; }
    注样式();
    stage.addEventListener('pointerdown', 按下);
    window.addEventListener('pointerdown', function (e) { if (e.pointerId === 抑制点击) 抑制点击 = null; }, { capture: true });
    stage.addEventListener('click', 吞点击, { capture: true });
  }

  window.BpvDrag = {
    version: VERSION,
    enabled: function (v) {
      if (v === undefined) return 启用;
      启用 = !!v;
      if (!启用 && 手) 取消();
      return 启用;
    },
    lastDrop: function () { return lastDropRecord ? JSON.parse(JSON.stringify(lastDropRecord)) : null; },
    busy: function () { return Object.keys(busy); }
  };
  初始化();
})();
