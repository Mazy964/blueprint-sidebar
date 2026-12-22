/* Blueprint 侧栏 viewer 加节点表单「模板」行模块 —— assets/viewer-template.js（P3·M，BpvTemplate v1，2026-12-21）
   契约=docs/p3-template-design.md（t54）。纯新增、零共享文件改动；viewer.html:113 的 defer 挂载点 v35 已就绪。
   挂载：showNodeBox 建的 #node-box（body 直接子节点）出现时，把 #bpv-tpl-block 插在 .bpv-foot 之前；
   仅 #node-parent.value === ''（根层、新开母节点）显示。读模板们=同源 GET 平台接口（?项目&加节点=1，
   同 viewer-addplus.js 先例，代码里只此一处 fetch）；写全走 BpvHost.平台操作（自动带 项目）：
     用模板 {动作:'用模板', 名} → 关本次 box → loadTree → 成功 status（编号/节点数/都停着）
     存成模板 {动作:'存成模板', 编号, 名, 一句} → 重读模板们并把选择切到新模板
   资源：1 个 body childList 观察器 + 1 个 document click 捕获（只排微任务）+ 1 个 style；无定时器/长连接。
   幂等：window.BpvTemplate 已存在立即 return（观察器/监听/style 均不重复）。
   与当前上游 2.0.10 的布局差（README:13 旧口径 vs 首页模板列）：按任务书做加节点表单内模板行，service 契约用现行的。 */
(function () {
  'use strict';
  if (window.BpvTemplate) return;
  var VERSION = 1;
  var host = window.BpvHost;
  if (!host) { try { console.warn('[bpv-template] BpvHost 不在：模板模块 no-op'); } catch (e) { } return; }

  var 当前box = null, 块 = null;
  var 模板们 = [], 读过 = false, 读中 = false, 用忙 = false, 存忙 = false;
  var 根们 = [], 序号 = 0, 读序 = 0, 读诺 = null, 已排队 = false;
  var pick = null, useBtn = null, one = null, saveToggle = null, save = null;
  var rootWrap = null, rootSel = null, nameInput = null, summaryInput = null;
  var saveCancel = null, saveGo = null, msg = null;
  var 观察器 = null;

  var 未选提示 = '选一个模板，按「建好」：整棵开成最上面一排的新树，都停着（下面的名字/类型/关键信息不参与）。';

  function 警(text) { try { console.warn('[bpv-template] ' + text); } catch (e) { } }
  function 状态(text, tone) { try { if (host && host.status) host.status(text, tone); } catch (e) { } }

  function 注样式() {
    if (document.getElementById('bpv-tpl-style')) return;
    var s = document.createElement('style');
    s.id = 'bpv-tpl-style';
    s.textContent = ''
      + '.bpv-tpl-block{display:flex;flex-direction:column;gap:6px;padding:10px 0 2px;border-top:1px solid var(--at-border-subtle)}'
      + '.bpv-tpl-row{display:flex;align-items:center;gap:6px}'
      + '.bpv-tpl-lab{flex:none;color:var(--dsw-alias-label-secondary,#a7adb8);font-size:12px;font-weight:560;white-space:nowrap}'
      + '.bpv-tpl-pick{flex:1 1 auto;min-width:0;width:auto}'
      + '.bpv-tpl-save{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:1px solid var(--at-border-subtle);border-radius:10px;background:var(--at-surface-soft)}'
      + '.bpv-tpl-savefoot{display:flex;justify-content:flex-end;gap:8px}'
      + '.bpv-tpl-msg[data-tone="error"]{color:var(--dsw-alias-state-error-primary,#ff8787)}'
      + '.bpv-tpl-msg[data-tone="ok"]{color:var(--dsw-alias-state-success-primary,#69db7c)}'
      + '.bpv-tpl-one[data-tone="error"]{color:var(--dsw-alias-state-error-primary,#ff8787)}'
      + '.bpv-tpl-block[hidden],.bpv-tpl-block [hidden],.bpv-tpl-save[hidden],.bpv-tpl-one[hidden],.bpv-tpl-msg[hidden]{display:none!important}'
      + '#node-box{max-height:calc(100vh - 52px);overflow-y:auto}';
    (document.head || document.documentElement).appendChild(s);
  }

  /* ── 块内小反馈：one=选中说明/行状态；msg=操作内联反馈 ── */
  function 行提示(text, tone) {
    if (!one) return;
    one.textContent = text || '';
    one.hidden = !text;
    if (tone) one.setAttribute('data-tone', tone); else one.removeAttribute('data-tone');
  }
  function 内联(text, tone) {
    if (!msg) return;
    msg.textContent = text || '';
    msg.hidden = !text;
    if (tone) msg.setAttribute('data-tone', tone); else msg.removeAttribute('data-tone');
  }

  /* ── 建块（设计 §3.3）：全部新 id 前缀 bpv-tpl-，不动 viewer 任何节点 ── */
  function 建块() {
    var b = document.createElement('div');
    b.id = 'bpv-tpl-block'; b.className = 'bpv-tpl-block';

    var row = document.createElement('div'); row.className = 'bpv-tpl-row';
    var lab = document.createElement('label'); lab.className = 'bpv-tpl-lab';
    lab.setAttribute('for', 'bpv-tpl-pick'); lab.textContent = '模板';
    pick = document.createElement('select');
    pick.id = 'bpv-tpl-pick'; pick.className = 'bpv-select bpv-tpl-pick';
    pick.setAttribute('aria-label', '模板');
    pick.title = '用模板：在根层整棵开成新树，都停着';
    var o0 = document.createElement('option'); o0.value = ''; o0.textContent = '（读模板中…）';
    pick.appendChild(o0); pick.disabled = true;
    useBtn = document.createElement('button');
    useBtn.type = 'button'; useBtn.id = 'bpv-tpl-use'; useBtn.className = 'bpv-btn bpv-tpl-use';
    useBtn.textContent = '建好'; useBtn.disabled = true;
    useBtn.title = '用选中的模板开一棵新树（整棵在最上面一排，都停着）';
    row.appendChild(lab); row.appendChild(pick); row.appendChild(useBtn);

    one = document.createElement('p'); one.id = 'bpv-tpl-one'; one.className = 'bpv-note bpv-tpl-one';
    one.hidden = true;

    var head = document.createElement('div'); head.className = 'bpv-tpl-savehead';
    saveToggle = document.createElement('button');
    saveToggle.type = 'button'; saveToggle.id = 'bpv-tpl-save-toggle';
    saveToggle.className = 'bpv-btn bpv-tpl-save-toggle'; saveToggle.textContent = '存成模板…';
    saveToggle.setAttribute('aria-expanded', 'false');
    saveToggle.setAttribute('aria-controls', 'bpv-tpl-save');
    saveToggle.title = '把图上的一棵树存成模板…';
    head.appendChild(saveToggle);

    save = document.createElement('div'); save.id = 'bpv-tpl-save'; save.className = 'bpv-tpl-save'; save.hidden = true;

    rootWrap = document.createElement('label'); rootWrap.className = 'bpv-label'; rootWrap.id = 'bpv-tpl-root-wrap';
    rootWrap.setAttribute('for', 'bpv-tpl-root'); rootWrap.hidden = true;
    var rootLab = document.createElement('span'); rootLab.textContent = '哪一棵';
    rootSel = document.createElement('select'); rootSel.id = 'bpv-tpl-root'; rootSel.className = 'bpv-select';
    rootWrap.appendChild(rootLab); rootWrap.appendChild(rootSel);

    var nameWrap = document.createElement('label'); nameWrap.className = 'bpv-label'; nameWrap.setAttribute('for', 'bpv-tpl-name');
    var nameLab = document.createElement('span'); nameLab.textContent = '模板名字';
    nameInput = document.createElement('input'); nameInput.id = 'bpv-tpl-name'; nameInput.className = 'bpv-input';
    nameInput.maxLength = 40; nameInput.placeholder = '比如：游戏开发'; nameInput.autocomplete = 'off';
    nameWrap.appendChild(nameLab); nameWrap.appendChild(nameInput);

    var sumWrap = document.createElement('label'); sumWrap.className = 'bpv-label'; sumWrap.setAttribute('for', 'bpv-tpl-summary');
    var sumLab = document.createElement('span'); sumLab.textContent = '什么时候用它';
    summaryInput = document.createElement('input'); summaryInput.id = 'bpv-tpl-summary'; summaryInput.className = 'bpv-input';
    summaryInput.maxLength = 200; summaryInput.placeholder = '比如：从零做一个小游戏'; summaryInput.autocomplete = 'off';
    sumWrap.appendChild(sumLab); sumWrap.appendChild(summaryInput);

    var sfoot = document.createElement('div'); sfoot.className = 'bpv-tpl-savefoot';
    saveCancel = document.createElement('button'); saveCancel.type = 'button'; saveCancel.id = 'bpv-tpl-save-cancel';
    saveCancel.className = 'bpv-btn'; saveCancel.textContent = '取消';
    saveGo = document.createElement('button'); saveGo.type = 'button'; saveGo.id = 'bpv-tpl-save-go';
    saveGo.className = 'bpv-btn bpv-btn-primary'; saveGo.textContent = '存成模板';
    sfoot.appendChild(saveCancel); sfoot.appendChild(saveGo);

    save.appendChild(rootWrap); save.appendChild(nameWrap); save.appendChild(sumWrap); save.appendChild(sfoot);

    msg = document.createElement('p'); msg.id = 'bpv-tpl-msg'; msg.className = 'bpv-note bpv-tpl-msg';
    msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite'); msg.hidden = true;

    b.appendChild(row); b.appendChild(one); b.appendChild(head); b.appendChild(save); b.appendChild(msg);
    块 = b;
  }

  /* ── 读模板们（设计 §3.4）：唯一 GET；每只 box 根层可见期间首读一次，保存成功/refresh 强制重读 ── */
  function 设读中UI() {
    if (!pick) return;
    while (pick.firstChild) pick.removeChild(pick.firstChild);
    var o = document.createElement('option'); o.value = ''; o.textContent = '（读模板中…）';
    pick.appendChild(o); pick.value = ''; pick.disabled = true;
    if (useBtn) useBtn.disabled = true;
    行提示('', '');
  }
  function 设读败UI(消息) {
    if (!pick) return;
    while (pick.firstChild) pick.removeChild(pick.firstChild);
    var o = document.createElement('option'); o.value = ''; o.textContent = '（模板读不到）';
    pick.appendChild(o); pick.value = ''; pick.disabled = true;
    if (useBtn) useBtn.disabled = true;
    行提示('模板读不到：' + 消息, 'error');
  }

  function 净化模板们(raw) {
    var out = [], seen = Object.create(null);
    for (var i = 0; i < raw.length; i++) {
      var x = raw[i] || {};
      var 名 = String(x.名 == null ? '' : x.名).trim();
      if (!名) continue;
      if (seen[名]) continue;
      seen[名] = true;
      out.push({
        名: 名,
        一句: String(x.一句 == null ? '' : x.一句),
        系统: x.系统 === true,
        节点数: Array.isArray(x.节点们) ? x.节点们.length : 0
      });
    }
    return out;
  }

  function 有模板(名) {
    for (var i = 0; i < 模板们.length; i++) if (模板们[i].名 === 名) return true;
    return false;
  }

  function 选变() {
    if (!pick || !块) return;
    if (pick.disabled) { if (useBtn) useBtn.disabled = true; return; }
    var 值 = pick.value || '';
    var t = null;
    for (var i = 0; i < 模板们.length; i++) if (模板们[i].名 === 值) { t = 模板们[i]; break; }
    if (!值 || !t) {
      if (useBtn) useBtn.disabled = true;
      行提示(未选提示, '');
      return;
    }
    if (useBtn) useBtn.disabled = !!用忙;
    var 说明 = (t.一句 ? t.一句 : '（没有一句话说明）') + ' · 共 ' + t.节点数 + ' 个节点' + (t.系统 ? ' · 自带' : '');
    行提示(说明, '');
  }

  function 渲染模板们(要选的名) {
    if (!pick) return;
    var 旧选 = pick.value || '';
    while (pick.firstChild) pick.removeChild(pick.firstChild);
    if (!模板们.length) {
      var oe = document.createElement('option'); oe.value = ''; oe.textContent = '（还没有模板）';
      pick.appendChild(oe); pick.value = ''; pick.disabled = true;
      if (useBtn) useBtn.disabled = true;
      行提示('还没有模板。下面可以把图上的一棵树存成模板。', '');
      return;
    }
    var o0 = document.createElement('option'); o0.value = ''; o0.textContent = '（不用模板）';
    pick.appendChild(o0);
    for (var i = 0; i < 模板们.length; i++) {
      var t = 模板们[i];
      var o = document.createElement('option');
      o.value = t.名;
      o.textContent = t.名 + (t.系统 ? '（自带）' : '');
      o.title = t.一句 || t.名;
      pick.appendChild(o);
    }
    pick.disabled = false;
    var 选 = '';
    if (要选的名 != null && 要选的名 !== '' && 有模板(要选的名)) 选 = 要选的名;
    else if (旧选 && 有模板(旧选)) 选 = 旧选;
    pick.value = 选;
    选变();
  }

  function 载模板(要选的名) {
    if (读中) return Promise.resolve(false);
    var 项目 = host.getProject();
    if (!项目) { if (块) 内联('先选中一个项目', 'warn'); return Promise.resolve(false); }
    var box0 = 当前box, 块0 = 块, 序0 = 序号;
    读中 = true;
    var my = ++读序;
    设读中UI();
    var p = (async function () {
      var 结果 = null, 错 = '';
      try {
        var 问 = new URLSearchParams({ 项目: 项目, 加节点: '1' });
        var resp = await fetch('/bp-studio/api/platform?' + 问.toString(), { credentials: 'same-origin', cache: 'no-store' });
        var data = null;
        try { data = await resp.json(); } catch (parseError) { data = null; }
        if (!resp.ok) 错 = (data && data.message) || ('HTTP ' + resp.status);
        else if (!data || data.ok !== true || !data.value) 错 = (data && data.message) || ('HTTP ' + resp.status);
        else if (!Array.isArray(data.value.模板们)) 错 = '模板们缺失';
        else 结果 = data.value.模板们;
      } catch (error) { 错 = (error && error.message) || String(error); }
      if (读序 === my) 读中 = false;
      if (!(当前box === box0 && 块 === 块0 && 序号 === 序0 && box0 && box0.isConnected)) return false;
      if (host.getProject() !== 项目) return false;
      if (错) { 读过 = false; 设读败UI(错); return false; }
      读过 = true;
      模板们 = 净化模板们(结果);
      渲染模板们(要选的名);
      return true;
    })();
    读诺 = p;
    return p;
  }

  async function 刷新模板(要选的名) {
    if (读中 && 读诺) { try { await 读诺; } catch (e) { } }
    if (!当前box || !当前box.isConnected) return false;
    读过 = false;
    return await 载模板(要选的名);
  }

  function 仍是本次(box0, 块0, 序0) {
    return !!box0 && 当前box === box0 && 块 === 块0 && 序号 === 序0 && !!box0.isConnected;
  }

  /* ── 用模板（设计 §3.5）：只有点「建好」才发；成功后只关本次 box → loadTree → 成功 status ── */
  async function 用模板() {
    if (用忙) return;
    if (!pick) return;
    var 名 = pick.value || '';
    if (!名) { 内联('先挑一个模板', 'warn'); return; }
    var 项目 = host.getProject();
    if (!项目) { 内联('先选中一个项目', 'warn'); return; }
    var box0 = 当前box, 块0 = 块, 序0 = 序号;
    用忙 = true;
    if (useBtn) { useBtn.disabled = true; useBtn.textContent = '正在建…'; }
    内联('');
    var 果;
    try { 果 = await host.平台操作({ 动作: '用模板', 名: 名 }); }
    catch (error) { 果 = { ok: false, message: (error && error.message) || String(error) }; }
    用忙 = false;
    if (块 && 块.isConnected && useBtn) { useBtn.textContent = '建好'; 选变(); }
    if (!果 || 果.ok !== true) {
      var 错 = (果 && 果.message) || '平台没有返回结果';
      if (仍是本次(box0, 块0, 序0) && host.getProject() === 项目) 内联('用模板失败：' + 错, 'error');
      状态('用模板失败：' + 错, 'error');
      return;
    }
    var v = 果.value || {};
    var 编号 = String(v.编号 || (Array.isArray(v.编号们) && v.编号们[0]) || '');
    var 数 = Array.isArray(v.编号们) ? v.编号们.length : 0;
    if (仍是本次(box0, 块0, 序0) && host.getProject() === 项目) {
      try { box0.remove(); } catch (error) { 警('关本次表单失败：' + ((error && error.message) || error)); }
    }
    if (host.getProject() !== 项目) { 状态('模板已建好，但项目已切换', 'success'); return; }
    var 读好了 = false;
    try { 读好了 = await host.loadTree(项目); } catch (error) { 读好了 = false; }
    if (读好了 && host.getProject() === 项目) {
      状态('已用模板「' + 名 + '」建好一棵新树：' + (编号 ? 编号 + '，' : '') + 数 + ' 个节点，都停着', 'success');
    }
  }

  /* ── 存成模板（设计 §3.6）：根候选只在打开面板时重算；编号恒为根 node_id ── */
  function 根候选(树) {
    var out = [];
    if (!树) return out;
    var nodes = Array.isArray(树.nodes) ? 树.nodes : [];
    var byId = Object.create(null);
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n && n.node_id != null) byId[String(n.node_id)] = n;
    }
    var ids = [];
    if (Array.isArray(树.根们)) {
      for (var a = 0; a < 树.根们.length; a++) ids.push(String(树.根们[a]));
    } else {
      for (var b = 0; b < nodes.length; b++) if (nodes[b] && !nodes[b].上一层) ids.push(String(nodes[b].node_id));
    }
    var seen = Object.create(null);
    for (var j = 0; j < ids.length; j++) {
      var id = ids[j];
      if (seen[id]) continue;
      seen[id] = true;
      var nd = byId[id];
      if (!nd) continue;
      if (nd.灰 || nd.队员 || nd.待删 != null || nd.上一层) continue;
      out.push(nd);
    }
    return out;
  }

  function 根选择() {
    if (!根们.length) return '';
    if (根们.length === 1) return String(根们[0].node_id);
    if (rootSel && rootSel.value) return String(rootSel.value);
    return '';
  }

  function 打开存面板() {
    if (!当前box || !块 || !当前box.isConnected) return false;
    var 树 = null;
    try { 树 = host.getTree ? host.getTree() : null; } catch (error) { 树 = null; }
    根们 = 根候选(树);
    if (!根们.length) { 内联('这张蓝图还没有节点，没有树可以存', 'warn'); return false; }
    while (rootSel.firstChild) rootSel.removeChild(rootSel.firstChild);
    for (var i = 0; i < 根们.length; i++) {
      var n = 根们[i];
      var o = document.createElement('option');
      o.value = String(n.node_id);
      o.textContent = String((n.号 || n.node_id) + ' ' + (n.名字 || '')).trim();
      rootSel.appendChild(o);
    }
    rootSel.value = String(根们[0].node_id);
    if (根们.length > 1) {
      rootWrap.hidden = false;
      nameInput.value = '';
    } else {
      rootWrap.hidden = true;
      nameInput.value = String(根们[0].名字 || '').slice(0, 40);
    }
    summaryInput.value = '';
    save.hidden = false;
    saveToggle.setAttribute('aria-expanded', 'true');
    内联('');
    try { nameInput.focus(); } catch (error) { }
    return true;
  }

  function 收起存面板() {
    if (!save) return;
    save.hidden = true;
    if (saveToggle) {
      saveToggle.setAttribute('aria-expanded', 'false');
      try { saveToggle.focus(); } catch (error) { }
    }
  }

  function 切换存面板() {
    if (!save) return;
    if (save.hidden) 打开存面板(); else 收起存面板();
  }

  function 存键(e) {
    if (!e) return;
    if (e.isComposing || e.keyCode === 229) return; /* IME 组合态守卫（照 viewer.html:986） */
    if (e.key === 'Enter') { try { e.preventDefault(); } catch (er) { } void 存模板(); }
  }

  async function 存模板() {
    if (存忙) return;
    var 编号 = 根选择();
    if (!编号) { 内联('先挑一棵树', 'warn'); return; }
    var 名 = String(nameInput.value == null ? '' : nameInput.value).trim();
    if (!名) { 内联('要写模板的名字', 'warn'); try { nameInput.focus(); } catch (e0) { } return; }
    var 句 = String(summaryInput.value == null ? '' : summaryInput.value).trim();
    var 项目 = host.getProject();
    if (!项目) { 内联('先选中一个项目', 'warn'); return; }
    var box0 = 当前box, 块0 = 块, 序0 = 序号;
    存忙 = true;
    if (saveGo) { saveGo.disabled = true; saveGo.textContent = '正在存…'; }
    内联('');
    var 果;
    try { 果 = await host.平台操作({ 动作: '存成模板', 编号: 编号, 名: 名, 一句: 句 }); }
    catch (error) { 果 = { ok: false, message: (error && error.message) || String(error) }; }
    存忙 = false;
    if (块 && 块.isConnected && saveGo) { saveGo.disabled = false; saveGo.textContent = '存成模板'; }
    if (!果 || 果.ok !== true) {
      var 错 = (果 && 果.message) || '平台没有返回结果';
      if (仍是本次(box0, 块0, 序0) && host.getProject() === 项目) 内联('存成模板失败：' + 错, 'error');
      状态('存成模板失败：' + 错, 'error');
      return;
    }
    var 新名 = (果.value && 果.value.模板 && String(果.value.模板.名 || '')) || 名;
    if (!(仍是本次(box0, 块0, 序0)) || host.getProject() !== 项目) {
      状态('已存成模板「' + 新名 + '」', 'success');
      return;
    }
    收起存面板();
    内联('已存成模板「' + 新名 + '」', 'ok');
    状态('已存成模板「' + 新名 + '」', 'success');
    await 刷新模板(新名);
  }

  /* ── 注入 / 观察 / 同步（设计 §3.2） ── */
  function 绑控件() {
    pick.addEventListener('change', 选变);
    useBtn.addEventListener('click', function () { void 用模板(); });
    saveToggle.addEventListener('click', 切换存面板);
    saveCancel.addEventListener('click', function () { 收起存面板(); });
    saveGo.addEventListener('click', function () { void 存模板(); });
    nameInput.addEventListener('keydown', 存键);
    summaryInput.addEventListener('keydown', 存键);
  }

  function 注入(box) {
    if (box.querySelector('#bpv-tpl-block')) return; /* 已有不重复建 */
    建块();
    var foot = box.querySelector('.bpv-foot');
    if (foot) box.insertBefore(块, foot); else box.appendChild(块);
    绑控件();
    var psel = box.querySelector('#node-parent');
    if (psel && psel.addEventListener) psel.addEventListener('change', 同步);
  }

  function 忘掉box() {
    if (!当前box && !块) return;
    当前box = null; 块 = null; 序号++; 读序++;
    模板们 = []; 读过 = false; 读中 = false; 根们 = [];
    pick = null; useBtn = null; one = null; saveToggle = null; save = null;
    rootWrap = null; rootSel = null; nameInput = null; summaryInput = null;
    saveCancel = null; saveGo = null; msg = null;
  }

  function 扫() {
    var box = document.getElementById('node-box');
    if (!box) { 忘掉box(); return; }
    if (box !== 当前box) {
      当前box = box; 序号++; 读序++;
      模板们 = []; 读过 = false; 读中 = false; 根们 = [];
      注入(box);
    }
    同步();
  }

  function 同步() {
    if (!当前box || !当前box.isConnected) { 忘掉box(); return; }
    if (!块 || !块.isConnected) 注入(当前box);
    var psel = 当前box.querySelector('#node-parent');
    var 显示 = !!(psel && psel.value === '');
    if (块) 块.hidden = !显示;
    if (显示 && !读过 && !读中) void 载模板();
  }

  function 公开刷新(要选的名) {
    if (!当前box || !当前box.isConnected || !块) return Promise.resolve(false);
    var psel = 当前box.querySelector('#node-parent');
    if (!psel || psel.value !== '') return Promise.resolve(false);
    return 刷新模板(要选的名);
  }

  function 公开打开存面板() {
    if (!当前box || !当前box.isConnected || !块) { 警('openSave：加节点表单未打开，no-op'); return false; }
    if (块.hidden) { 警('openSave：当前不是根层加节点，no-op'); return false; }
    return 打开存面板();
  }

  window.BpvTemplate = {
    version: VERSION,
    refresh: function (要选的名) { return 公开刷新(要选的名); },
    openSave: function () { return 公开打开存面板(); }
  };

  function 初始化() {
    注样式();
    try {
      观察器 = new MutationObserver(扫);
      观察器.observe(document.body, { childList: true });
    } catch (error) { 警('观察器挂不上：' + ((error && error.message) || error)); }
    document.addEventListener('click', function () {
      if (已排队) return;
      已排队 = true;
      queueMicrotask(function () {
        已排队 = false;
        if (document.getElementById('node-box')) 同步();
      });
    }, { capture: true, passive: true });
    扫();
  }
  初始化();
})();
