/* Blueprint viewer 页内模块·ops2（m2/ops2 分支 v2，2026-12-21 writer-b，t7+t15）。
   ═══ 模块定位（契约=docs/blueprint-b2lite-ops-api.md P2 取证 + t7 任务书）═══
   ①不删了 onUndoDelete——撤删除标记：canvas:6780-6785 官方流（node.待删→方案Of→找 删===node.号 的项
     →整份重发改方案）+ canvas:4940-4948 方案拿掉 纯函数平移；仅待删片最上面的卡画钮（canvas:834，
     n.待删根），测试项目 0 方案时不出现属预期（ops-api §2.5 原文）。
   ②接入 onAttachIndependent——独立节点接入：canvas:8257-8261 官方编辑面板的 viewer 简化版（目标
     选择浮层，候选过滤照 canvas:8258）→ POST {动作:'接入独立节点', 编号, 上一层}（平台入口:810-817，
     错误『这个节点已不再独立摆放』/『请选择要接到的节点』）；钮仅多树独立根画（canvas:835，n.可接入，
     台树计算 canvas:1800-1803），单树项目永不出现属预期（ops-api §2.9 低频）。
   ③节点信息面板——GET /studio/api/node-information?项目=<>&id=<编号>（canvas:6757-6758 契约；注意
     query 参数名是 id、值是节点编号；错误也回 200+{ok:false,message}，studio 节点信息.js:59——先判
     data.ok 再判 HTTP）→ 浮层卡片展示 名字/描述/状态/会话/大师/关键信息（value.{name,描述,state,
     session,大师,文件,文件位}，字段容缺）；UI 用 .bpv-* 设计语言（t2/v24 已立的令牌体系，
     viewer.html <style> 已带样式，本模块只补 .bpv-ops2-* 布局件）。
   ═══ M2 v2 增量（t15，契约=docs/blueprint-b2lite-m2-api.md §2）═══
   信息面板全字段——补齐 node-information 返回值里四个未消费字段（节点信息.js:34-48）：
     等你什么（"回答"|"确认"，仅 state==="等你" 时服务端才给，节点信息.js:36）→ warn pill
       『等你回答/等你确认』（m2-api §6.2 文案）；空值不画。
     parent（{id,name,kind,session,state}|null）→「接在」行，值可点=开那个节点的面板
       （开信息(parent.id)；真节点 node_id===编号，canvas:1731/:1734）；null 不画。
     segments（[{key:"other"|"children",title,text}]）→ 消费第三段（key==="children"
       「接在它后面的」，服务端已拼好文案，节点信息.js:46）；前两段（它是谁/它的文件）与
       既有 描述/接在/关键信息 行同源重复，不重复画。
     list（[{id,text,from,status}] 接在它后面的结构化清单，节点信息.js:48）→ 可点行
       （点条目=开那个节点的信息面板，m2-api §2 P1 口径）。
     children 段与 list 同源（都来自服务端 后面 数组）：有 list 时以可点清单为主形态
     （同数据更富的呈现），list 空而段在时退回段文本；两者皆无 → 整节不画。
     四字段空值一律优雅隐藏（t15 验收口径）。端点不缺字段：全在既有 GET 返回值里，
     零新端点/新链路（m2-api §0 P0 定级依据）。
   ═══ 互操作契约（与 viewer.html 主脚本；挂载点在 mod/ui 分支预留，口径以 t6 审查定稿）═══
   A. window.BpvOps2.register({ api 表 })——viewer 主脚本把内部接口交进来（任务书主口径）；
   B. window.BpvOps2.hooks.install(mirror 接口)——同一接线的别名入口（任务书第二口径）。
      两口径等价实现：入参存为 api 表并返回 ops 回调表；t6 裁决后留其一即可，另一个作为兼容别名
      保留或按裁决删除（改动仅限本文件，不影响 viewer.html）。
   api 表字段（全部可选；缺哪个走哪个的兜底）：
     getProject()|project()|streamProject()|streamProject(字符串) → 当前项目绝对路径
        （建议传函数：切项目后不用重注册；字符串会过期，届时回退 localStorage『bp-view-project』）
     getTree()|currentTree        → 当前台树（含 方案们/待删/树根/可接入，canvas:1722-1805；
        getTree 建议传函数，currentTree 对象引用在 viewer 重渲染后会过期）
     平台操作(body)               → POST /studio/api/platform 通道（缺省→本模块自带 fetch 封装，
        返回形状 {ok:true,value}|{ok:false,message}，绝不外抛）
     loadTree(project)            → 写动作后建后即读（缺省→跳过，靠 viewer 既有 SSE/5s 轮询兜底）
     status(text, tone)           → 顶栏状态栏（缺省→window.status 函数→#status 元素→console）
     节点ById(id)                 → 节点查找（缺省→本模块按台树 node_id 自查）
   挂载点接线示意（mod/ui 分支，写在 viewer.html；最终以 t6 审查定稿为准）：
     <script src="/blueprint-view/assets/viewer-ops2.js" onerror="status('ops2 模块加载失败（不影响主流程）')"></script>
     ……主脚本 IIFE 内（拿到 streamProject/loadTree/平台操作/currentTree/status 后）：
     if (window.BpvOps2) window.BpvOps2.register({
       getProject: function () { return streamProject; },   // 函数形式，切项目不用重注册
       getTree: function () { return currentTree; },
       平台操作: 平台操作, loadTree: loadTree, status: status, 节点ById: 节点ById
     });
     ……ensureMirror() 的 MirrorRender opts 里（v24 的 inline P2 实现届时可改指到这里）：
       onUndoDelete:        window.BpvOps2 ? window.BpvOps2.ops.onUndoDelete : undefined,
       onAttachIndependent: window.BpvOps2 ? window.BpvOps2.ops.onAttachIndependent : undefined,
       onOpenProfile:       window.BpvOps2 ? window.BpvOps2.ops.onOpenProfile : undefined,
   常驻引用：window.BpvOps2.ops（上述三回调，直接可展开进 MirrorRender opts）；
   另有 window.BpvOps2.openInfo(编号) 供任意节点开面板（控制台/未来接线均可调，不限于项目根 info 位）。
   info 位说明：MirrorRender 的官方 info 位=项目根砖的名牌按钮（canvas:809-811，opts.onOpenProfile
   存在才画；点击 canvas:1163 回调传 砖 dataset.brick=node_id）——传 ops.onOpenProfile 即点亮；
   其余节点官方无 info 位，走 openInfo(编号)。
   ═══ 容错红线（t7 验收④：加载失败不影响主流程）═══
   顶层只有一次 try/catch 包裹的 IIFE：无 window/document（非浏览器环境/加载序异常）静默退出；
   重复加载（window.BpvOps2 已存在）跳过不覆盖；所有异步内部吞错转状态栏提示，绝不外抛（不触发
   页面 unhandledrejection 的『异步错误』兜底）。零定时器、零长连接、零 MutationObserver：只有按需
   fetch（全绝对路径+credentials:'same-origin'，审计 D1 红线）与开面板时的瞬态 document 监听
   （关闭即移除，资源恒有界）。写动作成功后建后即读一次（canvas:6635-6637 先例；无 loadTree 接线时
   靠 viewer 既有 SSE/轮询，不新增链路）。 */
(function () {
  'use strict';
  /* 容错门：非浏览器环境（无 window/document）静默退出——被错误环境加载也不抛错 */
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  /* 重复加载守卫：命名空间已存在（上一份还活着）就告警退出，不覆盖 */
  if (window.BpvOps2) { try { console.warn('[bpv-ops2] window.BpvOps2 已存在，跳过本次加载'); } catch (e) {} return; }

  try {
    /* ── 内部状态（模块私有；对外只暴露 window.BpvOps2 一个命名空间）── */
    var api = null;            /* register()/hooks.install() 存进来的 viewer api 表 */
    var pending = {};          /* 项目|node_id → true：本模块自己操作的轻量防抖（双击不重发） */
    var 最近台树 = null;        /* 兜底自拉（无 api 树源）时缓存最近一份；有 api 树源时以 api 优先 */
    var infoPanel = null;      /* 当前开着的信息面板（一次一张：开新的先收旧的） */
    var infoKeydown = null, infoOutside = null; /* 面板的瞬态 document 监听，关闭时一并移除 */

    /* ═══ 通道与取数兜底（api 表缺哪块走哪块；全部吞错回 {ok:false,message}，绝不外抛）═══ */

    /* 当前项目：api 表的函数/字符串形式都认；都没有→localStorage『bp-view-project』
       （viewer.html:319-320 saveLastProject 同键——viewer 未接线时也能拿到最近选中的项目）。 */
    function 当前项目() {
      try {
        var v = null;
        if (api) {
          if (typeof api.getProject === 'function') v = api.getProject();
          else if (typeof api.project === 'function') v = api.project();
          else if (typeof api.streamProject === 'function') v = api.streamProject();
          else if (typeof api.streamProject === 'string') v = api.streamProject;
          else if (typeof api.project === 'string') v = api.project;
        }
        if (v) return v;
      } catch (e) { /* api 表取项目失败→走兜底 */ }
      try { return localStorage.getItem('bp-view-project') || null; } catch (e) { return null; }
    }

    /* 平台写：POST /studio/api/platform（canvas:6597-6598 同通道）。api 表给了 平台操作 就用它
       （与画布显示的项目保持一致）；否则自带 fetch 封装（绝对路径+凭据，B3/B4 判定顺序同 viewer v24）。 */
    async function 平台写(body) {
      if (api && typeof api.平台操作 === 'function') {
        try { return await api.平台操作(body); }
        catch (error) { return { ok: false, message: (error && error.message) || String(error) }; }
      }
      var 项目 = 当前项目();
      if (!项目) return { ok: false, message: '还没有项目' };
      try {
        var resp = await fetch('/studio/api/platform', { method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.assign({ 项目: 项目 }, body)) });
        var data = null;
        try { data = await resp.json(); } catch (parseError) { /* 非 JSON 当无 message 处理 */ }
        if (data && data.ok) return { ok: true, value: data.value };
        return { ok: false, message: (data && data.message) || ('HTTP ' + resp.status) };
      } catch (error) { return { ok: false, message: (error && error.message) || String(error) }; }
    }

    /* 读节点档案：GET /studio/api/node-information?项目&id=编号（canvas:6757-6758 契约，含
       credentials+no-store）。错误也回 200+{ok:false,message}（studio 节点信息.js:59）——先判 data.ok。 */
    async function 读档案(编号) {
      var 项目 = 当前项目();
      if (!项目) return { ok: false, message: '还没有项目' };
      try {
        var resp = await fetch('/studio/api/node-information?' + new URLSearchParams({ 项目: 项目, id: String(编号) }),
          { credentials: 'same-origin', cache: 'no-store' });
        var data = null;
        try { data = await resp.json(); } catch (parseError) { }
        if (data && data.ok) return { ok: true, value: data.value };
        return { ok: false, message: (data && data.message) || ('HTTP ' + resp.status) };
      } catch (error) { return { ok: false, message: (error && error.message) || String(error) }; }
    }

    /* 台树现值：api 树源（getTree 函数/currentTree 对象）优先，其次兜底自拉的最近一份。
       getTree 建议传函数（viewer 每次 renderTree 会整体换 currentTree 对象，引用会过期）。 */
    function 台树现() {
      try {
        if (api && typeof api.getTree === 'function') return api.getTree() || null;
        if (api && api.currentTree) return api.currentTree || null;
      } catch (e) { /* api 树源抛错→走兜底缓存 */ }
      return 最近台树 || null;
    }

    /* 兜底自拉台树：GET /studio/api/history?项目&要=树&首屏=1（viewer.html:388-392 同款）→
       树形状判定同 viewer.html:316-317 → window.__BpView.台树 变换（canvas 手术暴露的全局，
       viewer.html:361 同款用法；缺手术时退回原始树）。拉不到回 null，不报错（调用方给弱提示）。 */
    async function 取台树() {
      var t = 台树现();
      if (t) return t;
      var 项目 = 当前项目();
      if (!项目) return null;
      try {
        var resp = await fetch('/studio/api/history?' + new URLSearchParams({ 项目: 项目, 要: '树', 首屏: '1' }),
          { credentials: 'same-origin' });
        if (!resp.ok) return null;
        var data = null;
        try { data = await resp.json(); } catch (parseError) { return null; }
        if (!data || data.ok === false) return null;
        var raw = data && (data.lineage && data.lineage.tree || data.tree ||
          ((data.节点们 || data.根们 || data.nodes) ? data : null));
        if (!raw) return null;
        var tree = raw;
        if (window.__BpView && typeof window.__BpView.台树 === 'function') {
          try { tree = window.__BpView.台树(Object.assign({}, raw, { project: 项目 })); } catch (e) { tree = raw; }
        }
        最近台树 = tree;
        return tree;
      } catch (e) { return null; }
    }

    /* 节点查找：api.节点ById 优先；否则按台树 node_id 精确匹配（真节点 node_id===编号，
       canvas:1731/:1734；方案灰卡的 node_id 是『方案:号:键』，同样能按 node_id 命中）。 */
    function 找节点(id) {
      if (id == null) return null;
      if (api && typeof api.节点ById === 'function') {
        try { var n = api.节点ById(id); if (n) return n; } catch (e) { /* 落到自查 */ }
      }
      var list = ((台树现() || {}).nodes) || [];
      for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].node_id) === String(id)) return list[i];
      return null;
    }

    /* 状态栏：api.status → window.status 函数（viewer.html:266 顶层声明是全局函数）→ #status 元素
       （v24 tone 语义）→ console。全守卫，谁都没有也不抛。 */
    function 提示(text, tone) {
      try {
        if (api && typeof api.status === 'function') { api.status(text, tone); return; }
      } catch (e) { }
      try {
        if (typeof window.status === 'function') { window.status(text, tone); return; }
      } catch (e) { }
      try {
        var el = document.getElementById('status');
        if (el) {
          el.textContent = text || '';
          if (tone) { el.setAttribute('data-tone', tone); el.title = text || ''; }
          else { el.removeAttribute('data-tone'); el.title = ''; }
          return;
        }
      } catch (e) { }
      try { console.log('[bpv-ops2]', tone ? '[' + tone + '] ' : '', text || ''); } catch (e) { }
    }

    /* 建后即读（canvas:6635-6637 先例）：api.loadTree 有就调（返回其布尔结果）；没接线就跳过——
       靠 viewer 既有 SSE/5s 轮询兜底（B8 去重），本模块不新增任何更新链路。 */
    async function 建后即读() {
      if (api && typeof api.loadTree === 'function') {
        try { return await api.loadTree(当前项目()); } catch (error) { return false; }
      }
      return false;
    }

    /* ═══ ① 不删了（ops-api §2.5；canvas:6780-6785 官方流 + canvas:4940-4948 纯函数平移）═══ */

    /* 方案拿掉（canvas:4940-4948 官方纯函数平移；空串判空语义=方案串 canvas:4911）：
       拿掉 键 那一项，接在它后面的改接它原来接的地方；它原来没接谁就把后面那项的 接在 去掉。
       节点们 非数组当空列（平台入口:872 要数组；:873 服务端截 50 项——照发不截，让服务端口径说了算）。 */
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

    function 方案Of(号) {
      var 案们 = ((台树现() || {}).方案们) || [];
      for (var i = 0; i < 案们.length; i++) if (String(案们[i].号) === String(号)) return 案们[i];
      return null;
    }

    /* 待删片最上面的『不删了』（canvas:6780-6785）：从方案里撤掉删它的那一项，别的项原样。 */
    async function 不删了(id) {
      var node = 找节点(id);
      if (!node) { await 取台树(); node = 找节点(id); }
      if (!node) { 提示('没找到这张卡（树可能刚变，稍等再试）', 'warn'); return; }
      var 案 = node.待删 != null ? 方案Of(node.待删) : null;
      if (!案) { 提示('没找到对应的方案（方案可能已确认或撤销）', 'warn'); return; }
      var 列 = 案.节点们 || [];
      var 项 = null;
      for (var i = 0; i < 列.length; i++) {
        var 删号 = (列[i].删 == null || 列[i].删 === '') ? '' : String(列[i].删);
        if (删号 === String(node.号)) { 项 = 列[i]; break; }
      }
      if (!项) { 提示('方案 ' + 案.号 + ' 里没有删它的那一项（可能已改）', 'warn'); return; }
      var key = 当前项目() + '|' + node.node_id;
      if (pending[key]) return;
      pending[key] = true;
      try {
        提示('正在撤掉方案里删它的那一项…', 'running');
        var 果 = await 平台写({ 动作: '改方案', 号: 案.号, 节点们: 方案拿掉(列, 项.键) });
        if (!果.ok) { 提示(果.message, 'error'); return; }
        await 建后即读();
        提示('已不删了：' + (node.号 || node.node_id), 'success');
      } finally { delete pending[key]; }
    }

    /* ═══ ② 接入（ops-api §2.9；canvas:8257-8261 官方面板的 viewer 简化版）═══ */

    /* 接入独立节点：候选过滤照官方（canvas:8258）——非灰、非队员、非待删、且和源不同树
       （n.树根 !== 源 node_id；树根由台树算 canvas:1802。兜底原始树缺 树根 字段时退化为只排除
       自己——多树场景台树一定带 树根，此退化只影响极端兜底路径）。选中目标后 POST
       {动作:'接入独立节点', 编号, 上一层}（canvas:8260 字段；上一层=目标编号，真节点
       node_id===编号 两者等价）。失败 message 原文落状态栏（如『这个节点已不再独立摆放』）。 */
    async function 接入(id) {
      var key = 当前项目() + '|' + id;
      if (pending[key]) return;
      var node = 找节点(id);
      if (!node) { await 取台树(); node = 找节点(id); }
      if (!node) { 提示('没找到这张卡（树可能刚变，稍等再试）', 'warn'); return; }
      var tree = 台树现() || await 取台树() || {};
      var 候选们 = ((tree && tree.nodes) || []).filter(function (n) {
        if (!n || n.灰 || n.队员 || n.待删 != null) return false;
        if (String(n.node_id) === String(node.node_id)) return false;
        return n.树根 == null || String(n.树根) !== String(node.node_id);
      });
      var existing = document.getElementById('bpv-ops2-attach');
      if (existing) { try { var b = existing.querySelector('button'); if (b && b.focus) b.focus(); } catch (e) { } return; }
      var dlg = document.createElement('dialog');
      dlg.id = 'bpv-ops2-attach';
      dlg.className = 'bpv-dialog';
      var card = document.createElement('div');
      card.className = 'bpv-card';
      card.style.width = 'min(380px, calc(100vw - 32px))';
      var h = document.createElement('h3'); h.className = 'bpv-title';
      h.textContent = '接到节点：' + (node.号 || node.node_id) + '「' + (node.名字 || '') + '」';
      var note = document.createElement('p'); note.className = 'bpv-note';
      note.textContent = '它现在是独立摆放的一棵树；选一个节点，把它整棵接到那节点后面（可再挪走）。'
      card.appendChild(h); card.appendChild(note);
      if (!候选们.length) {
        var 空 = document.createElement('p'); 空.className = 'bpv-note';
        空.textContent = '现在没有能接的节点——接入要接到别的树上某个节点后面。'
        card.appendChild(空);
      } else {
        var ul = document.createElement('ul'); ul.className = 'bpv-list bpv-rows';
        for (var i = 0; i < 候选们.length; i++) {
          var cand = 候选们[i];
          var li = document.createElement('li');
          var btn = document.createElement('button'); btn.type = 'button';
          var 号 = document.createElement('strong'); 号.textContent = String(cand.号 || cand.node_id);
          btn.appendChild(号);
          var meta = document.createElement('span'); meta.className = 'bpv-meta';
          meta.textContent = [cand.名字 || '', cand.类型 || ''].filter(Boolean).join(' · ');
          if (meta.textContent) btn.appendChild(meta);
          btn.title = '把 ' + (node.号 || node.node_id) + ' 接到 ' + (cand.号 || cand.node_id) + ' 后面';
          btn.addEventListener('click', 接入点击(node, cand, dlg));
          li.appendChild(btn);
          ul.appendChild(li);
        }
        card.appendChild(ul);
      }
      var foot = document.createElement('div'); foot.className = 'bpv-foot';
      var 关 = document.createElement('button'); 关.type = 'button'; 关.className = 'bpv-btn';
      关.textContent = '关闭'; 关.title = '关闭（Esc）';
      关.addEventListener('click', function () { try { dlg.close(); } catch (e) { try { dlg.remove(); } catch (e2) { } } });
      foot.appendChild(关);
      card.appendChild(foot);
      dlg.appendChild(card);
      dlg.addEventListener('close', function () { try { dlg.remove(); } catch (e) { } }, { once: true });
      document.body.appendChild(dlg);
      try { dlg.showModal(); } catch (e) { try { dlg.remove(); } catch (e2) { } }
    }

    function 接入点击(node, cand, dlg) {
      return function () { void 接入提交(node, cand, dlg); };
    }

    async function 接入提交(node, cand, dlg) {
      var key = 当前项目() + '|' + node.node_id;
      if (pending[key]) return;
      pending[key] = true;
      try {
        try { dlg.close(); } catch (e) { try { dlg.remove(); } catch (e2) { } }
        var 源号 = String(node.号 || node.node_id);
        var 目标号 = String(cand.号 || cand.node_id);
        提示('正在把 ' + 源号 + ' 接到 ' + 目标号 + ' 后面…', 'running');
        var 果 = await 平台写({ 动作: '接入独立节点', 编号: 源号, 上一层: 目标号 });
        if (!果.ok) { 提示(果.message, 'error'); return; }
        await 建后即读();
        提示('已接入：' + 源号 + ' → ' + 目标号 + (cand.名字 ? '「' + cand.名字 + '」' : ''), 'success');
      } finally { delete pending[key]; }
    }

    /* ═══ ③ 节点信息面板（canvas:6757-6758 GET 契约 + .bpv-* 浮层卡片）═══ */

    /* 后台状态字（新名册 状态表 / canvas:1713 状态带）→ v24 状态 pill tone 映射；
       没开始/未知不设 data-tone（.bpv-pill 默认 muted 样式）。 */
    function 状态tone(状态) {
      if (状态 === '在做') return 'running';
      if (状态 === '交了') return 'success';
      if (状态 === '等你' || 状态 === '等节点') return 'warn';
      if (状态 === '停了') return 'error';
      return '';
    }

    function pill(text, tone) {
      var s = document.createElement('span'); s.className = 'bpv-pill';
      if (tone) s.setAttribute('data-tone', tone);
      s.textContent = text;
      return s;
    }

    function 信息卡壳(标题) {
      var card = document.createElement('div');
      card.className = 'bpv-card bpv-ops2-info';
      var head = document.createElement('div'); head.className = 'bpv-ops2-head';
      var h = document.createElement('h3'); h.className = 'bpv-title'; h.textContent = 标题;
      var close = document.createElement('button'); close.type = 'button';
      close.className = 'bpv-btn'; close.textContent = '×'; close.title = '关闭（Esc）';
      close.addEventListener('click', 收信息卡);
      head.appendChild(h); head.appendChild(close);
      card.appendChild(head);
      return card;
    }

    function 档案行(名, 值) {
      var 行 = document.createElement('div'); 行.className = 'bpv-ops2-kv';
      var b = document.createElement('b'); b.textContent = 名;
      var s = document.createElement('span'); s.textContent = 值;
      行.appendChild(b); 行.appendChild(s);
      return 行;
    }

    /* 关键信息=节点文件全文（value.文件，建节点时写的话；官方空值文案『还没有』节点信息.js:45），
       文件位=相对路径 meta（value.文件位）。多行文本 pre-wrap、限高滚动。 */
    function 关键信息块(v) {
      var 块 = document.createElement('div'); 块.className = 'bpv-ops2-kv';
      var b = document.createElement('b'); b.textContent = '关键信息';
      块.appendChild(b);
      if (v.文件) {
        var pre = document.createElement('div'); pre.className = 'bpv-ops2-file';
        pre.textContent = String(v.文件);
        块.appendChild(pre);
        if (v.文件位) {
          var meta = document.createElement('div'); meta.className = 'bpv-ops2-meta';
          meta.textContent = String(v.文件位);
          块.appendChild(meta);
        }
      } else {
        var s = document.createElement('span'); s.className = 'bpv-note'; s.textContent = '还没有';
        块.appendChild(s);
      }
      return 块;
    }

    /* ── M2 v2（t15）：四个补齐字段的渲染件（契约=blueprint-b2lite-m2-api.md §2）── */

    /* 等你什么（"回答"|"确认"，仅 state==="等你" 时服务端才给，节点信息.js:36）→
       warn pill 文案（m2-api §6.2：『等你回答/等你确认』）；陌生值如实带上原值。 */
    function 等你文案(等你什么) {
      var 值 = String(等你什么);
      if (值 === '回答') return '等你回答';
      if (值 === '确认') return '等你确认';
      return '等你' + 值;
    }

    /* parent（{id,name,kind,session,state}|null）→「接在」行：值是可点链接（.bpv-ops2-link），
       点开那个节点的面板（开信息(parent.id)；开信息 会先收本卡再开新卡）；null 不画。 */
    function 接在行(parent) {
      if (!parent || parent.id == null || String(parent.id) === '') return null;
      var 行 = document.createElement('div'); 行.className = 'bpv-ops2-kv';
      var b = document.createElement('b'); b.textContent = '接在';
      var 名 = String(parent.id) + (parent.name ? '「' + parent.name + '」' : '');
      var a = document.createElement('button'); a.type = 'button'; a.className = 'bpv-ops2-link';
      a.textContent = 名;
      a.title = '点开 ' + 名 + ' 的信息面板';
      a.addEventListener('click', function () { void 开信息(parent.id); });
      行.appendChild(b); 行.appendChild(a);
      return 行;
    }

    /* 接在它后面的（segments 第三段 + list，两者同源）：有 list → 可点清单（点条目=开那个
       节点的面板，m2-api §2 P1 口径；行内 编号+名字+状态 pill）；list 空而 children 段在
       → 退回段文本（pre-wrap）；两者皆无 → 回 null 整节不画（空值优雅隐藏）。 */
    function 后面块(v) {
      var 项们 = (Array.isArray(v.list) ? v.list : []).filter(function (x) {
        return x && x.id != null && String(x.id) !== '';
      });
      var 段 = null;
      var 段们 = Array.isArray(v.segments) ? v.segments : [];
      for (var i = 0; i < 段们.length; i++) {
        if (段们[i] && 段们[i].key === 'children' && 段们[i].text) { 段 = 段们[i]; break; }
      }
      if (!项们.length && !段) return null;
      var 块 = document.createElement('div'); 块.className = 'bpv-ops2-kv';
      var b = document.createElement('b'); b.textContent = (段 && 段.title) || '接在它后面的';
      块.appendChild(b);
      if (项们.length) {
        var ul = document.createElement('ul'); ul.className = 'bpv-list bpv-rows';
        for (var j = 0; j < 项们.length; j++) {
          var 项 = 项们[j];
          var li = document.createElement('li');
          var btn = document.createElement('button'); btn.type = 'button';
          var 号 = document.createElement('strong'); 号.textContent = String(项.id);
          btn.appendChild(号);
          if (项.text) {
            var meta = document.createElement('span'); meta.className = 'bpv-meta';
            meta.textContent = String(项.text);
            btn.appendChild(meta);
          }
          if (项.status) btn.appendChild(pill(String(项.status), 状态tone(String(项.status))));
          btn.title = '点开 ' + String(项.id) + ' 的信息面板';
          btn.addEventListener('click', (function (id) {
            return function () { void 开信息(id); };
          })(项.id));
          li.appendChild(btn);
          ul.appendChild(li);
        }
        块.appendChild(ul);
      } else {
        var pre = document.createElement('div'); pre.className = 'bpv-ops2-file';
        pre.textContent = String(段.text);
        块.appendChild(pre);
      }
      return 块;
    }

    function 档案卡(编号, v) {
      var card = 信息卡壳((v.id || 编号) + '「' + (v.name || '') + '」');
      var pills = document.createElement('div'); pills.className = 'bpv-ops2-pills';
      if (v.state) pills.appendChild(pill(String(v.state), 状态tone(String(v.state))));
      if (v.等你什么) pills.appendChild(pill(等你文案(v.等你什么), 'warn')); /* m2 §2：仅 等你 态给 */
      if (v.kind) pills.appendChild(pill(String(v.kind)));
      if (v.大师) pills.appendChild(pill(String(v.大师)));
      if (pills.firstChild) card.appendChild(pills);
      var 接在 = 接在行(v.parent); /* m2 §2：parent null 不画 */
      if (接在) card.appendChild(接在);
      if (v.描述) card.appendChild(档案行('描述', String(v.描述)));
      if (v.session) card.appendChild(档案行('会话', String(v.session)));
      card.appendChild(关键信息块(v));
      var 后面 = 后面块(v); /* m2 §2：无后面节点整节不画 */
      if (后面) card.appendChild(后面);
      return card;
    }

    function 空档案卡(编号, 说明) {
      var card = 信息卡壳(编号 + '「节点信息」');
      var note = document.createElement('p'); note.className = 'bpv-note'; note.textContent = 说明;
      card.appendChild(note);
      return card;
    }

    /* 开面板：node_id/编号都认（真节点两者相等，canvas:1731/:1734）；方案灰卡不发请求（名册里
       没有它，服务端只会回『没有节点 方案:…』）——给一句说明更诚实。读取失败也开一张小卡带
       原因，同时 message 原文落状态栏（tone=error）。 */
    async function 开信息(id) {
      var node = 找节点(id);
      var 编号 = node ? String(node.号 || node.node_id || id) : String(id == null ? '' : id);
      收信息卡(); /* 一次一张：开新的先收旧的（连同瞬态监听一起清） */
      if (node && node.灰) {
        摆信息卡(空档案卡(编号, '方案里的待定节点（确认方案后才建出来），还没有档案。'), id);
        return;
      }
      if (!编号) { 提示('没说哪个节点', 'warn'); return; }
      提示('正在读 ' + 编号 + ' 的档案…', 'running');
      var 果 = await 读档案(编号);
      if (!果.ok) {
        提示(果.message, 'error');
        摆信息卡(空档案卡(编号, '读取失败：' + 果.message), id);
        return;
      }
      摆信息卡(档案卡(编号, 果.value || {}), id);
      提示('已读 ' + 编号 + ' 的档案', 'success');
    }

    /* 摆卡：锚到砖旁（.nbrick[data-brick=id]，getBoundingClientRect 取视口坐标），找不到砖
       （或独立打开）就靠右上角。瞬态监听：Esc 关、点面板外关——收卡时全部移除（资源恒有界）。 */
    function 摆信息卡(卡, id) {
      infoPanel = 卡;
      try { document.body.appendChild(卡); } catch (e) { infoPanel = null; return; }
      try {
        var 砖 = null;
        try {
          var esc = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(String(id)) : String(id).replace(/"/g, '');
          砖 = document.querySelector('.nbrick[data-brick="' + esc + '"]');
        } catch (e) { 砖 = null; }
        var r = 砖 && 砖.getBoundingClientRect ? 砖.getBoundingClientRect() : null;
        var vw = window.innerWidth || 0, vh = window.innerHeight || 0;
        var x = r ? r.right + 10 : Math.max(8, vw - 392);
        var y = r ? r.top : 64;
        if (vw) { x = Math.max(8, Math.min(x, vw - 396)); y = Math.max(8, Math.min(y, Math.max(8, vh - 120))); }
        卡.style.left = x + 'px';
        卡.style.top = y + 'px';
      } catch (e) {
        try { 卡.style.right = '12px'; 卡.style.top = '60px'; } catch (e2) { }
      }
      infoKeydown = function (e) {
        if (e && (e.isComposing || e.keyCode === 229)) return; /* F2 同款：IME 组合态的 Esc 是取消组合键 */
        if (e && e.key === 'Escape') 收信息卡();
      };
      infoOutside = function (e) {
        if (infoPanel && e && e.target && typeof e.target.closest === 'function' &&
            !e.target.closest('.bpv-ops2-info')) 收信息卡();
      };
      try { document.addEventListener('keydown', infoKeydown); } catch (e) { }
      try { document.addEventListener('pointerdown', infoOutside); } catch (e) { }
    }

    function 收信息卡() {
      if (infoKeydown) { try { document.removeEventListener('keydown', infoKeydown); } catch (e) { } infoKeydown = null; }
      if (infoOutside) { try { document.removeEventListener('pointerdown', infoOutside); } catch (e) { } infoOutside = null; }
      if (infoPanel) {
        try { infoPanel.remove(); } catch (e) { try { document.body.removeChild(infoPanel); } catch (e2) { } }
        infoPanel = null;
      }
    }

    /* ═══ 布局样式（canvas:1281 canvas.css 的注入手法同款：id 标记、单实例、appendChild 进 head）。
        配色/圆角/阴影全部沿用 viewer.html v24 的 .bpv-* 令牌体系（--at- 与 --dsw-alias- 两族令牌，均自带回退值），
        这里只补本模块新增元素的布局位。═══ */
    function 注样式() {
      try {
        if (document.getElementById('blueprint-ops2/ops2.css')) return;
        var tag = document.createElement('style');
        tag.id = 'blueprint-ops2/ops2.css';
        tag.textContent = [
          '.bpv-ops2-info { position: fixed; z-index: 9999; width: min(380px, calc(100vw - 24px));',
          '  max-height: min(72vh, 560px); overflow-y: auto; }',
          '.bpv-ops2-head { display: flex; align-items: flex-start; gap: 8px; }',
          '.bpv-ops2-head .bpv-title { flex: 1; min-width: 0; }',
          '.bpv-ops2-head .bpv-btn { min-height: 24px; padding: 2px 10px; font-size: 13px; flex: none; }',
          '.bpv-ops2-pills { display: flex; flex-wrap: wrap; gap: 6px; }',
          '.bpv-ops2-kv { display: flex; flex-direction: column; gap: 3px; }',
          '.bpv-ops2-kv > b { color: var(--dsw-alias-label-secondary, #a7adb8); font-size: 11px; font-weight: 620; }',
          '.bpv-ops2-kv > span { color: var(--dsw-alias-label-primary, #d7dade); font-size: 12.5px; line-height: 1.55; }',
          '.bpv-ops2-kv > button.bpv-ops2-link { display: inline-flex; align-items: baseline; gap: 0;',
          '  background: none; border: 0; padding: 0; cursor: pointer; font: inherit;',
          '  color: var(--dsw-alias-state-business-primary, #7a95ff); font-size: 12.5px;',
          '  text-align: left; text-decoration: underline; text-underline-offset: 3px;',
          '  text-decoration-color: color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 45%, transparent); }',
          '.bpv-ops2-kv > button.bpv-ops2-link:hover { text-decoration-color: var(--dsw-alias-state-business-primary, #4c6ef5); }',
          '.bpv-ops2-kv > button.bpv-ops2-link:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4c6ef5); outline-offset: 2px; }',
          '.bpv-ops2-info .bpv-list { max-height: 180px; }',
          '.bpv-ops2-file { white-space: pre-wrap; word-break: break-word; max-height: 220px; overflow-y: auto;',
          '  background: var(--at-surface-recessed); border: 1px solid var(--at-border-subtle);',
          '  border-radius: var(--at-radius-sm); padding: 8px 10px; font-size: 12px; line-height: 1.6; }',
          '.bpv-ops2-meta { color: var(--dsw-alias-label-tertiary, #8a8f98); font-size: 11px;',
          '  font-family: var(--at-font-mono); overflow-wrap: anywhere; }'
        ].join('\n');
        (document.head || document.documentElement).appendChild(tag);
      } catch (e) { /* 样式注入失败只影响观感，不影响功能 */ }
    }

    /* ═══ 互操作命名空间（契约见文件头）═══ */
    var ops = {
      onUndoDelete: function (id) { void 不删了(id); },
      onAttachIndependent: function (id) { void 接入(id); },
      onOpenProfile: function (id) { void 开信息(id); }
    };

    function register(表) {
      /* 互操作口径 A（任务书主口径）：viewer 主脚本调 window.BpvOps2.register({api 表})。
         幂等：后一次注册覆盖前一次；api 表里函数形式取值（getProject/getTree），切项目无需重注册。
         返回 ops 回调表——挂载点可直接合进 MirrorRender opts，或读 window.BpvOps2.ops。 */
      if (表 && typeof 表 === 'object') api = 表;
      return ops;
    }

    window.BpvOps2 = {
      版本: 'ops2-v2',
      register: register,
      /* 互操作口径 B（任务书第二口径）：ops2 通过 window.BpvOps2.hooks 暴露 install(mirror 接口)。
         与 register 等价（同一存表+返回 ops）；t6 审查定稿前两口径并存，定稿后按裁决收敛，
         改动仅限本文件。 */
      hooks: { install: function (mirror) { return register(mirror); } },
      ops: ops,
      /* 任意节点开信息面板（编号或 node_id；info 位以外的入口，如控制台/未来接线）。 */
      openInfo: function (编号) { void 开信息(编号); }
    };

    注样式();
  } catch (error) {
    /* 兜底：初始化任何异常都不外抛（加载失败不影响主流程），只留控制台线索 */
    try { console.warn('[bpv-ops2] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();
