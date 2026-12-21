/* Blueprint viewer 页内模块·空图首页（p2/home 分支 v1，2026-12-21 writer-b，t40）。
   契约=docs/p2-home-design.md（t36 设计，上游行号锚点见该档）；上游=canvas 空图首页组件
   （canvas:5174-5519，文案逐字 :5500-5502）+layout 主页蓝图们（:3264-3343）。
   挂载点 viewer.html:107（defer，404 静默）；宿主 BpvHost（:1720，只用 getTree/getProject/status
   三个只读接口——写动作全部转发顶栏既有钮，零共享文件改动）。

   ═══ v1 做什么（设计 §0/§2）═══
   选中了项目且渲染过的树 0 节点（判定=getTree().nodes.length===0 && getProject() 非空，与
   viewer 空态文案 :531 同条件）→ 在 #viewport（画布区，天然不遮 37px 顶部工具条）盖一张
   .bpv-home 覆盖卡：上游现役文案两行英文大标题（One blueprint. / The whole picture.，Inter 栈）
   +一行中文（一张蓝图，掌控全局）+「加第一个节点」CTA（转发 #addnode click=复用整条节点表单链）
   +「新建项目」次钮（转发 #create click=复用 v20 建项目链）+ 最近 ≤3 张项目卡（点卡切项目：
   #proj 设 value+派 change 事件=复用 viewer 既有 selectProject 链 :713/:589，零共享改动）。
   第一个节点建好（树非空）/换项目/读失败 → 撤卡（上游『第一个节点建好整片没了』同语义）。
   神经网络背景不搬（上游现役已不挂，client.js:5179 实证——README:22 是旧迭代）；
   星标/模板组/灰树预览/卡编辑删除钮均 v1 不做（设计 §0 收窄清单）。

   ═══ 最近序（设计 §2.4：本地近似，非上游等价——如实标注）═══
   上游用 workspace lastOpenedAt（viewer 拿不到）；本模块维护 localStorage『bpv-home-recent』
   （≤6 项 {path,name,at} 去重）：渲染 tick 读 getProject()，变了就 unshift（覆盖下拉手选/建项目
   自动选中/首页卡点击一切路径）；点首页卡时同步先记一次（判据 H3 的首位断言不等 tick）；
   种子=viewer 既有『bp-view-project』（selectProject 每次写）；不足 3 张用
   /blueprint-view/api/projects（hasDb 过滤、不带 fresh 走服务端 8s TTL——补齐用途无需绕缓存）
   按列表序在内存补足显示（不写回历史——历史只记真打开过的项目）。

   ═══ 触发（设计 §2.1 双路 + 实现时定案）═══
   ①bpv-frame（SSE 树帧，rAF 去抖——viewer.html:624 在 renderTree 之前派发，推迟到渲染后）；
   ②MutationObserver 一个，观察 document.body childList+subtree——设计原文写 #stage childList，
   但空→空切项目/首个空项目首渲染 时 #stage 无砖变更（两路径可证漏 tick），body 子树把
   #status 文本变化（每次 loadTree/renderTree 必写）与 #proj 选项增删一并盖住，才满足设计 §2.4
   『覆盖一切切换路径』；仍是观察者仅 1 个+childList（不观察 attributes 防自反馈环；卡按内容
   签名幂等，重建无 DOM 变更时观察器安静收敛）+pagehide disconnect+撤卡（B5 纪律）。
   零定时器/零 EventSource/零 fetch 轮询（/api/projects 仅补齐不足时拉一次，成功后缓存）。

   ═══ 边界（设计 §6）═══
   非空树撤卡；status 空态文案与首页并存不覆盖（零共享改动的代价，接受）；#empty 遮罩与首页
   互斥（判定要求 getProject 非空）；加节点表单挂 body 层级更高；卡内 pointerdown stopPropagation
   不触发画布平移（planreview 条同款手法）；项目不在下拉（理论不出现——同一 /api/projects 源）
   → status warn 不崩；textContent XSS 红线；BpvHost 缺席 no-op；幂等重载只认第一份。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvHome) return; /* 幂等：同一文档重复注入只认第一份 */
  var host = window.BpvHost;
  if (!host || typeof host.getTree !== 'function' || typeof host.getProject !== 'function') {
    try { console.warn('[bpv-home] BpvHost 不在（独立打开/主脚本未就绪）：no-op'); } catch (e) { }
    return;
  }

  try {
    var card = null;        /* .bpv-home 覆盖卡（一次一张；挂在 #viewport 内） */
    var observer = null;
    var scheduled = false;
    var 见项目 = null;       /* 上个 tick 的项目（变了才记最近，防每 tick 重写） */
    var 补表 = null;        /* /api/projects 补齐缓存（hasDb 过滤；成功后不再拉） */
    var 补中 = false;       /* 补齐请求在途（一次一条，防并发） */
    var shownSig = null;    /* 卡内容签名（幂等门：判定与列表都没变不重排） */

    function warn(text) { try { console.warn('[bpv-home] ' + text); } catch (e) { } }
    function 提示(text, tone) {
      try { if (typeof host.status === 'function') { host.status(text, tone); return; } } catch (e) { }
      try { console.log('[bpv-home]', tone ? '[' + tone + '] ' : '', text || ''); } catch (e) { }
    }

    /* ── 路径工具 ── */
    function 段们(path) { return String(path == null ? '' : path).split(/[\\\/]/).filter(Boolean); }
    function 基名(path) { var s = 段们(path); return s[s.length - 1] || String(path || ''); }
    function 尾段(path) { return 段们(path).slice(-2).join('\\'); } /* 名字旁边给一点位置语境 */

    /* ── 最近历史（localStorage『bpv-home-recent』，≤6 去重；种子 bp-view-project）── */
    function 读最近() {
      try {
        var v = JSON.parse(localStorage.getItem('bpv-home-recent') || '[]');
        return Array.isArray(v) ? v.filter(function (x) { return x && x.path; }) : [];
      } catch (e) { return []; }
    }
    function 写最近(列) {
      try { localStorage.setItem('bpv-home-recent', JSON.stringify(列.slice(0, 6))); } catch (e) { }
    }

    /* 渲染 tick 记最近：项目变了才动（unshift 去重）；历史为空先用 viewer 的 bp-view-project
       做种子（设计 §2.4）。只在真变了时写，防每 tick 重写 localStorage。 */
    function tick记(项目) {
      if (项目 == null || String(项目) === 见项目) return;
      见项目 = String(项目);
      var 键 = String(项目);
      var 列 = 读最近();
      var 变 = false;
      if (!列.length) {
        try {
          var 种 = localStorage.getItem('bp-view-project');
          if (种) { 列 = [{ path: String(种), name: 基名(String(种)), at: 0 }]; 变 = true; }
        } catch (e) { }
      }
      if (!列.length || String(列[0].path) !== 键) {
        列 = 列.filter(function (x) { return String(x.path) !== 键; });
        列.unshift({ path: 键, name: 基名(键), at: Date.now() });
        变 = true;
      }
      if (变) 写最近(列);
    }

    /* 显示列表=真实历史（≤显示 3）+补齐填充（内存拼接不落盘——历史只记真打开过的项目）。 */
    function 现有列表(补) {
      var 列 = 读最近().slice(0, 6);
      if (补 && 列.length < 3) {
        var 键们 = {};
        for (var i = 0; i < 列.length; i++) 键们[String(列[i].path)] = true;
        for (var j = 0; j < 补.length && 列.length < 3; j++) {
          var p = 补[j];
          if (!p || !p.path || 键们[String(p.path)]) continue;
          键们[String(p.path)] = true;
          列.push({ path: String(p.path), name: String(p.name || 基名(p.path)), at: 0 });
        }
      }
      return 列;
    }

    /* 补齐源（设计 §2.4）：/api/projects hasDb 过滤；成功缓存永不再拉，失败下次画再试（在途单条）。 */
    async function 取补齐() {
      if (补表) return 补表;
      if (补中) return null;
      补中 = true;
      try {
        var resp = await fetch('/blueprint-view/api/projects', { credentials: 'same-origin' });
        var data = null;
        try { data = await resp.json(); } catch (parseError) { }
        if (data && data.ok && Array.isArray(data.projects)) {
          补表 = data.projects.filter(function (p) { return p && p.hasDb && p.path; });
        }
        return 补表;
      } catch (e) { return null; }
      finally { 补中 = false; }
    }

    /* ── 判定（设计 §2.1，与 viewer 空态文案 :531 同条件）── */
    function 该显示() {
      var tree = null, 项目 = null;
      try { tree = host.getTree(); 项目 = host.getProject(); } catch (e) { return false; }
      if (!项目 || !tree) return false;
      return Array.isArray(tree.nodes) ? tree.nodes.length === 0 : false;
    }

    /* ── 卡 DOM（全 textContent，XSS 红线）── */
    function 转发(id) {
      try {
        var 钮 = document.getElementById(id);
        if (钮 && typeof 钮.click === 'function') { 钮.click(); return; }
      } catch (e) { }
      提示(id === 'addnode' ? '找不到「加节点」按钮' : '找不到「新建项目」按钮', 'warn');
    }

    /* 切项目（设计 §2.3）：#proj 设 value+派 change——复用 viewer 既有 selectProject 链
       （:713 监听→存 localStorage/换流键/loadTree）。先本地记一次最近（H3 首位断言不等 tick）。 */
    function 切项目(path) {
      var 键 = String(path == null ? '' : path);
      try {
        var proj = document.getElementById('proj');
        if (!proj) { 提示('找不到项目下拉', 'warn'); return; }
        proj.value = 键;
        if (String(proj.value) !== 键) {
          提示('项目 ' + 基名(键) + ' 不在列表里（可能刚被移走），刷新项目列表后再试', 'warn');
          return;
        }
        tick记(键);
        try { proj.dispatchEvent(new Event('change')); }
        catch (e) { 提示('切项目事件派发失败：' + ((e && e.message) || e), 'error'); return; }
        提示('正在切到 ' + 基名(键) + '…', 'running');
      } catch (e) { 提示('切项目出错：' + ((e && e.message) || e), 'error'); }
    }

    function 造项目卡(槽, 项) {
      var a = document.createElement('button');
      a.type = 'button';
      a.className = 'bpv-home-card';
      var 名 = document.createElement('strong');
      名.textContent = String(项.name || 基名(项.path));
      a.appendChild(名);
      var meta = document.createElement('span');
      meta.className = 'bpv-home-card-meta';
      meta.textContent = 尾段(项.path);
      a.appendChild(meta);
      a.title = String(项.path);
      a.addEventListener('click', function () { 切项目(项.path); });
      槽.appendChild(a);
    }

    function 造卡(列) {
      var 卡 = document.createElement('div');
      卡.className = 'bpv-home';
      /* 不触发画布平移（planreview 条同款手法；wheel 缩放保留——相机照常可用） */
      卡.addEventListener('pointerdown', function (e) { try { e.stopPropagation(); } catch (err) { } });
      var 中心 = document.createElement('div');
      中心.className = 'bpv-home-center';
      /* 标题三行：文案逐字=canvas:5500-5502（两行英文 h1 lang=en + 一行中文） */
      var h = document.createElement('h1');
      h.setAttribute('lang', 'en');
      var s1 = document.createElement('span'); s1.textContent = 'One blueprint.';
      var s2 = document.createElement('span'); s2.textContent = 'The whole picture.';
      h.appendChild(s1); h.appendChild(s2);
      中心.appendChild(h);
      var zh = document.createElement('p');
      zh.className = 'bpv-home-zh';
      var z1 = document.createElement('span'); z1.textContent = '一张蓝图，';
      var z2 = document.createElement('span'); z2.textContent = '掌控全局';
      zh.appendChild(z1); zh.appendChild(z2);
      中心.appendChild(zh);
      var 钮行 = document.createElement('div');
      钮行.className = 'bpv-home-actions';
      var cta = document.createElement('button');
      cta.type = 'button'; cta.className = 'bpv-btn bpv-btn-primary';
      cta.textContent = '加第一个节点';
      cta.title = '给当前项目加第一个节点（复用顶栏「加节点」表单）';
      cta.addEventListener('click', function () { 转发('addnode'); });
      var 新建 = document.createElement('button');
      新建.type = 'button'; 新建.className = 'bpv-btn';
      新建.textContent = '新建项目';
      新建.title = '新建一个 Blueprint 项目（复用顶栏「新建项目」）';
      新建.addEventListener('click', function () { 转发('create'); });
      钮行.appendChild(cta); 钮行.appendChild(新建);
      中心.appendChild(钮行);
      if (列.length) {
        var 区 = document.createElement('div');
        区.className = 'bpv-home-recent';
        var 头 = document.createElement('div');
        头.className = 'bpv-home-recent-title';
        头.textContent = '最近';
        区.appendChild(头);
        var 槽 = document.createElement('div');
        槽.className = 'bpv-home-cards';
        for (var i = 0; i < 列.length && i < 3; i++) 造项目卡(槽, 列[i]);
        区.appendChild(槽);
        中心.appendChild(区);
      }
      卡.appendChild(中心);
      return 卡;
    }

    /* ── 主渲染（幂等：内容签名未变不重排）── */
    function 撤卡() {
      if (card) {
        try { card.remove(); }
        catch (e) { try { var vp = document.getElementById('viewport'); if (vp) vp.removeChild(card); } catch (e2) { } }
        card = null;
      }
      shownSig = null;
    }

    function 画() {
      var 项目 = null;
      try { 项目 = host.getProject(); } catch (e) { 项目 = null; }
      tick记(项目);
      if (!该显示()) { 撤卡(); return; }
      var 列 = 现有列表(补表);
      var 签 = JSON.stringify([String(项目 || ''), 列.map(function (x) { return [x.path, x.name]; })]);
      if (card && card.parentNode && shownSig === 签) return; /* 判定与内容都没变：不重排 */
      if (card) 撤卡();
      var vp = document.getElementById('viewport');
      if (!vp) return;
      card = 造卡(列);
      shownSig = 签;
      try { vp.appendChild(card); } catch (e) { card = null; shownSig = null; return; }
      /* 不足 3 张且还没补齐过 → 拉一次列表，回来若仍显示且列表变长再画（异步自收敛） */
      if (列.length < 3 && !补表) {
        void 取补齐().then(function (表) { if (表) { try { 画(); } catch (e) { warn('补齐后重画失败：' + (e && e.message)); } } });
      }
    }

    /* ── 触发接线（rAF 去抖；观察者仅 1：body childList+subtree，见文件头触发说明）── */
    function schedule() {
      if (scheduled) return;
      scheduled = true;
      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(function () { scheduled = false; try { 画(); } catch (e) { warn('画失败：' + (e && e.message)); } });
      } else { scheduled = false; try { 画(); } catch (e) { warn('画失败：' + (e && e.message)); } }
    }

    function 收场() {
      try { if (observer) observer.disconnect(); } catch (e) { }
      observer = null;
      撤卡();
    }

    try { window.addEventListener('bpv-frame', function () { schedule(); }); } catch (e) { }
    try { window.addEventListener('pagehide', 收场); } catch (e) { }
    try {
      if (typeof window.MutationObserver === 'function') {
        observer = new window.MutationObserver(function () { schedule(); });
        observer.observe(document.body, { childList: true, subtree: true });
      }
    } catch (e) { observer = null; }

    /* ── 样式（canvas:1281 注入手法同款：id 标记单实例；按钮复用 viewer.html 的 .bpv-btn）── */
    function 注样式() {
      try {
        if (document.getElementById('blueprint-home/home.css')) return;
        var tag = document.createElement('style');
        tag.id = 'blueprint-home/home.css';
        tag.textContent = [
          '.bpv-home { position: absolute; inset: 0; z-index: 9; display: flex; align-items: center;',
          '  justify-content: center; user-select: none; } /* 挂 #viewport 内：天然不遮 37px 顶部工具条 */',
          '.bpv-home-center { display: flex; flex-direction: column; align-items: center; gap: 14px;',
          '  max-width: min(520px, calc(100% - 48px)); padding: 28px 24px; text-align: center; }',
          '.bpv-home h1 { margin: 0; display: flex; flex-direction: column; gap: 4px;',
          '  font-family: Inter, system-ui, -apple-system, "Segoe UI", sans-serif;',
          '  font-weight: 680; letter-spacing: -0.02em; line-height: 1.15;',
          '  font-size: clamp(22px, 5vw, 36px); /* 窄栏 clamp：设计 §7 实现时定案点，writer 目检值 */',
          '  color: var(--dsw-alias-label-primary, #d7dade); }',
          '.bpv-home .bpv-home-zh { margin: 0; display: flex; gap: 2px; font-size: 13px;',
          '  letter-spacing: .02em; color: var(--dsw-alias-label-secondary, #a7adb8); }',
          '.bpv-home .bpv-home-actions { display: flex; gap: 10px; margin-top: 4px; }',
          '.bpv-home .bpv-home-recent { display: flex; flex-direction: column; gap: 8px; margin-top: 10px;',
          '  width: min(360px, 100%); }',
          '.bpv-home .bpv-home-recent-title { font-size: 11px; font-weight: 620; text-align: left;',
          '  color: var(--dsw-alias-label-tertiary, #8a8f98); }',
          '.bpv-home .bpv-home-cards { display: flex; flex-direction: column; gap: 6px; }',
          '.bpv-home .bpv-home-card { display: flex; align-items: baseline; justify-content: space-between;',
          '  gap: 10px; border: 1px solid var(--at-border-subtle); background: var(--at-surface-soft);',
          '  color: var(--dsw-alias-label-primary, #d7dade); border-radius: var(--at-radius-md);',
          '  padding: 8px 12px; font: inherit; font-size: 12.5px; cursor: pointer; text-align: left;',
          '  transition: border-color .14s var(--at-ease), background-color .14s var(--at-ease); }',
          '.bpv-home .bpv-home-card:hover { border-color: var(--at-accent-border); background: var(--at-accent-soft); }',
          '.bpv-home .bpv-home-card:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4c6ef5);',
          '  outline-offset: 2px; }',
          '.bpv-home .bpv-home-card strong { font-weight: 640; overflow: hidden; text-overflow: ellipsis;',
          '  white-space: nowrap; }',
          '.bpv-home .bpv-home-card-meta { color: var(--dsw-alias-label-tertiary, #8a8f98); font-size: 11px;',
          '  font-family: var(--at-font-mono); overflow: hidden; text-overflow: ellipsis;',
          '  white-space: nowrap; max-width: 55%; }'
        ].join('\n');
        (document.head || document.documentElement).appendChild(tag);
      } catch (e) { /* 样式注入失败只影响观感 */ }
    }

    window.BpvHome = {
      版本: 'home-v1',
      show: 画,          /* 公开手渲染（验收/调试直调；正常路径走 schedule 三路触发） */
      recent: 读最近     /* 只读真实历史（补齐填充不落盘，见 现有列表 注释） */
    };
    注样式();
    schedule(); /* 初始：树未到时空转无害，观察者兜住后续一切渲染路径 */
  } catch (error) {
    try { console.warn('[bpv-home] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();
