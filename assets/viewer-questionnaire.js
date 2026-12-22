/* Blueprint viewer 页内模块·Q 问卷（p1/questionnaire 分支 v1，2026-12-21 writer，t27）。
   契约=docs/p1-questionnaire-design.md（t24 设计：帧形状/respond 契约/状态机七态/验收 A1-A7 预注册）。
   v1 最小闭环 = 收帧 → 角标 → 答题 → respond → ask_done 收尾：节点用 ask_user_question 提问 →
   studio 推 blueprint.ask 帧（v33 viewer SSE 已把它原样派发成 bpv-frame 事件，viewer.html:620）→
   本模块右下挂『N 件待答』角标（fixed 不遮砖、零待答零足迹）→ 点开问卷卡（题文+单选/多选+自填，
   一帧多题分页逐题作答一次提交）→ POST /bp-studio/api/rpc respond 提交/撤 → ask_done 帧收尾。
   ═══ 帧契约（全部行号实证于设计档 §1）═══
   blueprint.ask {kind:question, rpcId, session, questions:[{id,question,header?,detail?,
     options?:[{label}], multiSelect?, intent?}]}（问答链.js:41）；kind:approval 另带
     toolName/callId?/reason?（问答链.js:37-39）。补发帧带 补发:true（问答链.js:89；SSE 连接
     全量补 index.js:5083-5084）——按 rpcId 去重。ask_done {kind,session,rpcId,outcome,answer?}
     （问答链.js:77-79）。ask_seen {session,rpcIds:[…]}（问答链.js:20）。hello=连接首帧
     （index.js:5077）——清表重建（服务端随后全量补发）。
   ═══ respond 契约（index.js:4253-4298）═══
   答问卷 POST {method:respond, rpcId, value:{answer:{answers:[{id,selected:[label…],custom?}]}}}
     ——answers 数量必须=questions 数量（问答.js:34）、selected 全在 labels 内无重复、单选≤1、
     custom 必须字符串（问答.js:41）、空 selected 合法；撤 {method:respond, rpcId, cancel:true}
     （仅 question，approval 撤不了 index.js:4281）；批准 {value:{outcome:allowed-once|rejected}}。
     失败三分支：not-pending『这条问题已经处理过了』（晚到/别处已答——中性收尾）；bad-response
     文案原文落状态栏（error）；持久问题『已有待送达的回答…』卡保留。成功 200+{ok:true,value:
     {accepted:true}}——等 ask_done 收尾不本地先删（防假成功）。
   attention.seen POST {method:attention.seen, payload:{sessionId, rpcIds:[…]}}（index.js:4243-
     4248）——开卡标已读：查看只消提醒、问题照答（问答链.js:5）；按 session 分组逐组上报，失败静默。
   ═══ 纪律 ═══ 零定时器/零 EventSource/零 MutationObserver；帧入口唯一=window 的 bpv-frame 事件；
   宿主接口 window.BpvHost{getTree,getProject,平台操作,loadTree,status}（viewer.html:1716，缺哪个走
   兜底）；respond/attention.seen 自有 fetch（绝对路径+credentials，先 HTTP 层再 data.ok）；样式自注入
   .bpv-q-*（既有 --at- 系与 --dsw-alias- 系令牌带回退）；长题折叠照官方规则（问题恢复.js:12-16）；
   节点名 getTree 按 n.会话 匹配（找不到=项目外，照常可答）；未识别字段透传不渲染。 */
(function () {
  'use strict';
  if (window.BpvQuestionnaire) return; /* 幂等：同一文档重复加载只认第一份 */

  var 前缀 = '[bpv-q] ';
  function 声(text) { try { console.info(前缀 + text); } catch (e) { } }

  /* ── 宿主接口（viewer.html v33 BpvHost；缺哪个走哪个兜底，绝不硬依赖） ── */
  function 状态栏(text, tone) {
    try {
      var h = window.BpvHost;
      if (h && typeof h.status === 'function') { h.status(text, tone); return; }
    } catch (e) { }
    声(text);
  }
  function 取树() {
    try {
      var h = window.BpvHost;
      if (h && typeof h.getTree === 'function') return h.getTree();
    } catch (e) { }
    return null;
  }
  function 节点显示(session) { /* best-effort：n.会话 匹配（设计 §2.2）；找不到=项目外照常可答 */
    try {
      var nodes = (取树() || {}).nodes || [];
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n && n.会话 && String(n.会话) === String(session)) {
          return (n.号 ? n.号 + ' ' : '') + '「' + (n.名字 || '') + '」';
        }
      }
    } catch (e) { }
    return null;
  }
  function 名Of(frame) {
    if (!frame) return '问题';
    return 节点显示(frame.session) || ('会话 ' + String(frame.session || '').slice(-8));
  }

  var 待答 = new Map();  /* rpcId → 帧原样（含本地 seen 标记） */
  var 在飞 = new Map();  /* rpcId → true：提交/撤防双发；成功后保持到 ask_done 收尾 */
  var 卡 = null;         /* 当前开着的 dialog 元素（一次一张） */
  var 卡态 = null;       /* {mode:列表|答题, rpcId, frame, 页, 草稿:{qid:{selected,custom}}, 批准} */
  var 角标 = null;

  /* ── 唯一帧入口：bpv-frame（v33 viewer SSE onmessage 派发，viewer.html:620） ── */
  window.addEventListener('bpv-frame', function (e) {
    try {
      var f = e && e.detail;
      if (!f || typeof f.type !== 'string') return;
      if (f.type === 'blueprint.hello') { 同步重置(); return; }
      if (f.type === 'blueprint.ask') {
        var id = String(f.rpcId || '');
        if (!id) return;
        if (f.补发 === true && 待答.has(id)) return; /* 补发按 rpcId 去重（设计 §4） */
        待答.set(id, f);
        画角标();
        if (卡 && 卡态 && 卡态.mode === '列表') 画列表(); /* 列表态开着实时刷新 */
        return;
      }
      if (f.type === 'blueprint.ask_done') { 收尾(String(f.rpcId || ''), f.outcome); return; }
      if (f.type === 'blueprint.ask_seen') {
        var ids = Array.isArray(f.rpcIds) ? f.rpcIds : [];
        for (var i = 0; i < ids.length; i++) {
          var fr = 待答.get(String(ids[i]));
          if (fr) fr.seen = true; /* 已读只消提醒，不影响可答（问答链.js:5） */
        }
      }
    } catch (error) { try { console.warn(前缀 + '帧处理失败：', error && error.message); } catch (e2) { } }
  });

  /* hello：清表重建（丢掉服务端已不认的陈旧项；服务端随后全量补发 pending，index.js:5083-5084）。
     不强关答题态卡：正答的帧若仍 pending 会随补发回表，陈旧项提交走 not-pending 中性收尾。 */
  function 同步重置() {
    待答.clear();
    在飞.clear();
    画角标();
    if (卡 && 卡态 && 卡态.mode === '列表') 画列表();
    声('hello：待答表已重建');
  }

  /* ask_done / not-pending 收尾：删表项 → 角标计数减一 → 正答的这题收卡 → 状态栏结果（静默时不报，留给调用方中性提示） */
  function 收尾(id, outcome, 静默) {
    if (!id) return;
    var fr = 待答.get(id);
    var had = 待答.delete(id);
    在飞.delete(id);
    画角标();
    if (had && !静默) { /* 静默=not-pending 过期路径：提示由调用方的中性 warn 落（设计 §4），不被 success 覆盖 */
      var o = String(outcome || '');
      状态栏(o === 'cancelled' ? '已撤回：' + 名Of(fr)
        : o === 'answered' ? '已回答：' + 名Of(fr)
        : '问题已收尾：' + 名Of(fr) + '（' + (o || '未知') + '）', 'success');
    }
    if (卡) {
      if (卡态 && 卡态.rpcId === id) 关卡();
      else if (卡态 && 卡态.mode === '列表') 画列表();
    }
  }

  /* ── 自有 RPC fetch：POST /bp-studio/api/rpc（B3/B4 同构：先 HTTP 层再 data.ok，message 原文带回） ── */
  async function rpc(body) {
    try {
      var resp = await fetch('/bp-studio/api/rpc', { method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      var data = null;
      try { data = await resp.json(); } catch (parseError) { }
      if (data && data.ok) return { ok: true, value: data.value };
      return { ok: false, message: (data && data.message) || ('HTTP ' + resp.status), code: data && data.code };
    } catch (error) { return { ok: false, message: (error && error.message) || String(error) }; }
  }

  /* 开卡即标已读（attention.seen；问答链.js:6-22：session 必须串、rpcIds 必须串数组且帧属该会话）。
     按 frame.session 分组逐组上报；失败静默（查看提醒是锦上添花，不挡答题）。 */
  async function 标已读() {
    var 组 = new Map(); /* session → [rpcId…] */
    待答.forEach(function (f, id) {
      if (f.seen) return;
      var s = String(f.session || '');
      if (!s) return;
      if (!组.has(s)) 组.set(s, []);
      组.get(s).push(id);
    });
    if (!组.size) return;
    组.forEach(function (ids, session) {
      void rpc({ method: 'attention.seen', payload: { sessionId: session, rpcIds: ids } })
        .then(function (果) {
          if (!果.ok) return; /* 静默（设计 §4：失败静默） */
          for (var i = 0; i < ids.length; i++) { var fr = 待答.get(ids[i]); if (fr) fr.seen = true; }
        })
        .catch(function () { });
    });
  }

  /* ── 角标（A1：零待答=整元素不渲染，页面零足迹；A7：fixed 右下不遮砖） ── */
  function 画角标() {
    try {
      var count = 待答.size;
      if (!count) {
        if (角标) { 角标.remove(); 角标 = null; }
        return;
      }
      if (!角标) {
        角标 = document.createElement('button');
        角标.type = 'button';
        角标.className = 'bpv-q-badge';
        角标.title = '有节点在等你回答——点开问卷';
        角标.addEventListener('click', function () { 开卡(); });
        document.body.appendChild(角标);
      }
      角标.textContent = count + ' 件待答';
    } catch (e) { /* 角标画不出来不影响帧记账 */ }
  }

  /* ── 问卷卡 ── */
  function 关卡() {
    if (!卡) return;
    var d = 卡;
    卡 = null; 卡态 = null;
    try { d.close(); } catch (e) { }
    try { d.remove(); } catch (e) { }
  }
  function 开卡() {
    if (卡) return; /* 已开着（dialog 模态本来就顶着） */
    if (!待答.size) { 状态栏('现在没有待答的问题', 'warn'); return; }
    void 标已读();
    卡 = document.createElement('dialog');
    卡.className = 'bpv-dialog';
    var card = document.createElement('div');
    card.className = 'bpv-card bpv-q-card';
    卡.appendChild(card);
    卡.addEventListener('close', function () { 关卡(); }, { once: true });
    document.body.appendChild(卡);
    try { 卡.showModal(); } catch (e) { 关卡(); return; }
    卡态 = { mode: '列表' };
    画列表();
  }

  /* 列表态：每帧一行（问答=节点名+题头预览+『等你回答』pill；审批=kind pill『审批』+工具名） */
  function 画列表() {
    if (!卡 || !卡态 || 卡态.mode !== '列表') return;
    var card = 卡.firstChild;
    if (!card) return;
    card.replaceChildren();
    var h = document.createElement('h3'); h.className = 'bpv-title';
    h.textContent = '问卷（' + 待答.size + ' 件待答）';
    card.appendChild(h);
    var note = document.createElement('p'); note.className = 'bpv-note';
    note.textContent = '点一行作答；答完或不答都会让那一轮接着跑。';
    card.appendChild(note);
    var list = document.createElement('div'); list.className = 'bpv-q-list';
    var 有 = false;
    待答.forEach(function (f, id) {
      有 = true;
      var row = document.createElement('button');
      row.type = 'button'; row.className = 'bpv-q-row';
      var 谁 = document.createElement('strong'); 谁.className = 'bpv-q-rowname';
      谁.textContent = 名Of(f);
      row.appendChild(谁);
      var 预览 = document.createElement('span'); 预览.className = 'bpv-q-preview';
      预览.textContent = f.kind === 'approval'
        ? ('权限审批：' + String(f.toolName || '') + (f.reason ? ' — ' + String(f.reason) : ''))
        : ('题：' + 题预览(f));
      row.appendChild(预览);
      var pill = document.createElement('span');
      pill.className = 'bpv-q-pill ' + (f.kind === 'approval' ? 'bpv-q-pill-run' : 'bpv-q-pill-warn');
      pill.textContent = f.kind === 'approval' ? '审批' : '等你回答';
      row.appendChild(pill);
      row.title = f.kind === 'approval' ? '权限审批：批准一次或不准' : '打开问卷作答';
      row.addEventListener('click', function () { 答题(id); });
      list.appendChild(row);
    });
    if (!有) { /* hello 清表瞬间：列表暂空，补发帧会重新进来 */
      var 空 = document.createElement('p'); 空.className = 'bpv-note';
      空.textContent = '（待答清单刚重建，等下一批帧到达）';
      card.appendChild(空);
    } else card.appendChild(list);
    var foot = document.createElement('div'); foot.className = 'bpv-foot';
    var 关 = document.createElement('button'); 关.type = 'button'; 关.className = 'bpv-btn';
    关.textContent = '关闭'; 关.title = '关闭（Esc）';
    关.addEventListener('click', function () { 关卡(); });
    foot.appendChild(关);
    card.appendChild(foot);
  }

  function 题预览(f) {
    var qs = Array.isArray(f.questions) ? f.questions : [];
    if (!qs.length) return '（这一问没有题目内容）';
    var q = 折叠题(qs[0]);
    var s = String(q.question || '');
    return s.length > 40 ? s.slice(0, 40) + '…' : s;
  }

  /* 长题折叠照官方规则（问题恢复.js:12-16）：非 plan-review 且有 header 且题文>100 字 →
     header 当题文、原文并入 detail。未识别字段照透传不渲染。 */
  function 折叠题(q) {
    try {
      if (!q || typeof q !== 'object') return q;
      if (q.intent && q.intent.kind === 'plan-review') return q;
      if (q.header && String(q.question || '').length > 100) {
        var 拷 = {};
        for (var k in q) 拷[k] = q[k];
        拷.header = undefined;
        拷.question = q.header;
        拷.detail = String(q.question) + (q.detail ? '\n\n' + String(q.detail) : '');
        return 拷;
      }
    } catch (e) { }
    return q;
  }

  /* 答题态：question=分页逐题（radio/checkbox 原生控件+自填），approval=准一次/不准两钮 */
  function 答题(id) {
    var f = 待答.get(id);
    if (!f) { 画列表(); return; }
    卡态 = { mode: '答题', rpcId: id, frame: f, 页: 0, 草稿: {}, 批准: null };
    var qs = Array.isArray(f.questions) ? f.questions : [];
    for (var i = 0; i < qs.length; i++) {
      var qid = String((qs[i] && qs[i].id) || ('q' + i));
      卡态.草稿[qid] = { selected: [], custom: '' };
    }
    画答题();
  }

  function 画答题() {
    if (!卡 || !卡态 || 卡态.mode !== '答题') return;
    var card = 卡.firstChild;
    if (!card) return;
    var f = 卡态.frame, id = 卡态.rpcId;
    card.replaceChildren();
    var 在飞中 = 在飞.has(id);
    var h = document.createElement('h3'); h.className = 'bpv-title';
    h.textContent = (f.kind === 'approval' ? '权限审批 · ' : '问卷 · ') + 名Of(f);
    card.appendChild(h);

    if (f.kind === 'approval') {
      var 正文 = document.createElement('div'); 正文.className = 'bpv-q-text';
      正文.textContent = '工具：' + String(f.toolName || '') + (f.callId ? '\n调用：' + String(f.callId) : '')
        + (f.reason ? '\n\n' + String(f.reason) : '')
        + '\n\n（批准=让这次工具调用跑一次；不准=拒绝它。没有撤销。）';
      card.appendChild(正文);
      var foot = document.createElement('div'); foot.className = 'bpv-foot';
      var 不准 = document.createElement('button'); 不准.type = 'button';
      不准.className = 'bpv-btn bpv-btn-danger'; 不准.textContent = '不准';
      var 准 = document.createElement('button'); 准.type = 'button';
      准.className = 'bpv-btn bpv-btn-primary'; 准.textContent = '准一次';
      不准.addEventListener('click', function () { void 提交('rejected', 不准, 准); });
      准.addEventListener('click', function () { void 提交('allowed-once', 不准, 准); });
      if (在飞中) { 不准.disabled = true; 准.disabled = true; }
      foot.appendChild(不准); foot.appendChild(准);
      card.appendChild(foot);
      return;
    }

    var qs = Array.isArray(f.questions) ? f.questions : [];
    if (!qs.length) {
      var 空题 = document.createElement('p'); 空题.className = 'bpv-note';
      空题.textContent = '（这一问没有题目内容——提交空答卷即收尾）';
      card.appendChild(空题);
    } else {
      卡态.页 = Math.min(Math.max(卡态.页, 0), qs.length - 1);
      var q = 折叠题(qs[卡态.页]);
      var qid = String(q.id || ('q' + 卡态.页));
      var 草 = 卡态.草稿[qid] || (卡态.草稿[qid] = { selected: [], custom: '' });
      if (qs.length > 1) {
        var 序 = document.createElement('p'); 序.className = 'bpv-note';
        序.textContent = '一共 ' + qs.length + ' 题，逐题作答，最后一并提交。';
        card.appendChild(序);
      }
      var 题文 = document.createElement('div'); 题文.className = 'bpv-q-text';
      题文.textContent = String(q.question || '') + (q.detail ? '\n\n' + String(q.detail) : '');
      card.appendChild(题文);
      var 选项 = (Array.isArray(q.options) ? q.options : []).map(function (o) { return String((o && o.label) || ''); })
        .filter(function (s) { return s !== ''; });
      var 盒 = document.createElement('div'); 盒.className = 'bpv-q-opts';
      var name = 'bpvq-' + id + '-' + qid;
      for (var oi = 0; oi < 选项.length; oi++) {
        var lab = document.createElement('label'); lab.className = 'bpv-q-opt';
        var inp = document.createElement('input');
        inp.type = q.multiSelect === true ? 'checkbox' : 'radio';
        inp.name = name;
        inp.value = 选项[oi];
        inp.checked = 草.selected.indexOf(选项[oi]) >= 0;
        (function (label, 草稿, 多选) {
          inp.addEventListener('change', function (e) {
            if (多选) {
              var i = 草稿.selected.indexOf(label);
              if (e.target.checked && i < 0) 草稿.selected.push(label);
              if (!e.target.checked && i >= 0) 草稿.selected.splice(i, 1);
            } else 草稿.selected = e.target.checked ? [label] : [];
          });
        })(选项[oi], 草, q.multiSelect === true);
        lab.appendChild(inp);
        lab.appendChild(document.createTextNode(' ' + 选项[oi]));
        盒.appendChild(lab);
      }
      if (选项.length) card.appendChild(盒);
      var 填label = document.createElement('label'); 填label.className = 'bpv-q-fill';
      填label.textContent = '自填（可选）';
      var 填 = document.createElement('input');
      填.type = 'text'; 填.className = 'bpv-q-input';
      填.value = 草.custom || '';
      填.placeholder = '选项之外想补充的话';
      填.maxLength = 2000;
      填.addEventListener('input', function (e) { 草.custom = String(e.target.value || ''); });
      填label.appendChild(填);
      card.appendChild(填label);
    }

    var foot = document.createElement('div'); foot.className = 'bpv-foot';
    if (qs.length > 1) {
      var 页标 = document.createElement('span'); 页标.className = 'bpv-q-page';
      页标.textContent = '第 ' + (卡态.页 + 1) + '/' + qs.length + ' 题';
      foot.appendChild(页标);
      var 上 = document.createElement('button'); 上.type = 'button'; 上.className = 'bpv-btn';
      上.textContent = '上一题'; 上.disabled = 卡态.页 <= 0;
      var 下 = document.createElement('button'); 下.type = 'button'; 下.className = 'bpv-btn';
      下.textContent = '下一题'; 下.disabled = 卡态.页 >= qs.length - 1;
      上.addEventListener('click', function () { 卡态.页--; 画答题(); });
      下.addEventListener('click', function () { 卡态.页++; 画答题(); });
      foot.appendChild(上); foot.appendChild(下);
    }
    var 撤 = document.createElement('button'); 撤.type = 'button'; 撤.className = 'bpv-btn';
    撤.textContent = '不答了'; 撤.title = '撤掉这一问（那轮接着跑）';
    撤.addEventListener('click', function () { void 撤回(撤); });
    var 交 = document.createElement('button'); 交.type = 'button';
    交.className = 'bpv-btn bpv-btn-primary'; 交.textContent = '提交回答';
    交.addEventListener('click', function () { void 提交(null, 撤, 交); });
    if (在飞中) {
      撤.disabled = true; 交.disabled = true;
      交.textContent = '已提交，等收尾…';
    }
    foot.appendChild(撤); foot.appendChild(交);
    card.appendChild(foot);
  }

  /* ── 提交/撤（respond；A2/A3/A4）。成功等 ask_done 收尾不本地先删（防假成功）；
     not-pending=中性收尾（A5）；其余 message 原文落状态栏 error、卡保留（F6）。 ── */
  async function 提交(outcome, 撤钮, 交钮) {
    if (!卡态 || 卡态.mode !== '答题' || 在飞.has(卡态.rpcId)) return;
    var f = 卡态.frame, id = 卡态.rpcId;
    在飞.set(id, true);
    try { 撤钮.disabled = true; 交钮.disabled = true; } catch (e) { }
    var 果;
    if (f.kind === 'approval') {
      果 = await rpc({ method: 'respond', rpcId: id, value: { outcome: outcome } });
    } else {
      var qs = Array.isArray(f.questions) ? f.questions : [];
      var answers = [];
      for (var i = 0; i < qs.length; i++) {
        var q = qs[i];
        var qid = String((q && q.id) || ('q' + i));
        var 草 = 卡态.草稿[qid] || { selected: [], custom: '' };
        var a = { id: qid, selected: 草.selected.slice() };
        var c = String(草.custom || '').trim();
        if (c) a.custom = c;
        answers.push(a);
      }
      果 = await rpc({ method: 'respond', rpcId: id, value: { answer: { answers: answers } } });
    }
    if (!果.ok) {
      在飞.delete(id);
      try { 撤钮.disabled = false; 交钮.disabled = false; } catch (e) { }
      if (果.code === 'not-pending') {
        收尾(id, '过期', true); /* 中性：晚到/别处已答（A5），不是错误——先静默收尾（卡收/表删/角标减） */
        状态栏(果.message, 'warn'); /* message 原文最后落，不被覆盖 */
      } else {
        状态栏(果.message, 'error'); /* 原文（bad-response/持久分支等）；卡保留原地可改可重试 */
      }
      return;
    }
    /* 成功：accepted——等 ask_done 收尾（收尾会删表/收卡/清在飞）；按钮保持禁用防重发 */
    状态栏('已提交：' + 名Of(f) + '（等收尾）', 'running');
    try { 交钮.textContent = '已提交，等收尾…'; } catch (e) { }
  }

  async function 撤回(撤钮) {
    if (!卡态 || 卡态.mode !== '答题' || 在飞.has(卡态.rpcId)) return;
    if (卡态.frame.kind === 'approval') return; /* approval 撤不了（index.js:4281）——UI 本就不给钮，双保险 */
    var id = 卡态.rpcId;
    在飞.set(id, true);
    try { 撤钮.disabled = true; } catch (e) { }
    var 果 = await rpc({ method: 'respond', rpcId: id, cancel: true });
    if (!果.ok) {
      在飞.delete(id);
      try { 撤钮.disabled = false; } catch (e) { }
      if (果.code === 'not-pending') {
        收尾(id, '过期', true);
        状态栏(果.message, 'warn');
      } else {
        状态栏(果.message, 'error');
      }
      return;
    }
    状态栏('已撤回：' + 名Of(卡态.frame) + '（等收尾）', 'running');
  }

  /* ── 样式自注入（既有 --at- 系与 --dsw-alias- 系令牌带回退；id 守卫） ── */
  function 注样式() {
    try {
      if (document.getElementById('bpv-q-style')) return;
      var tag = document.createElement('style');
      tag.id = 'bpv-q-style';
      tag.textContent = [
        '.bpv-q-badge { position: fixed; right: 14px; bottom: 14px; z-index: 90; display: inline-flex;',
        '  align-items: center; gap: 6px; border: 1px solid var(--at-pill-warn-border, rgba(232,89,12,.4));',
        '  border-radius: var(--at-radius-pill, 999px); background: var(--at-pill-warn-bg, rgba(232,89,12,.15));',
        '  color: var(--dsw-alias-state-warn-primary, #ffc078); padding: 3px 12px; cursor: pointer;',
        '  font: 600 12px/1.5 system-ui, -apple-system, sans-serif;',
        '  box-shadow: var(--at-shadow-sm, 0 2px 8px rgba(0,0,0,.25)); }',
        '.bpv-q-badge:hover { filter: brightness(1.08); }',
        '.bpv-q-badge:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4c6ef5); outline-offset: 2px; }',
        '.bpv-q-card { width: min(420px, calc(100vw - 32px)); }',
        '.bpv-q-list { display: flex; flex-direction: column; gap: 7px; max-height: 46vh; overflow-y: auto; scrollbar-width: thin; }',
        '.bpv-q-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; width: 100%; text-align: left;',
        '  border: 1px solid var(--at-border-subtle, #2a2d33); border-radius: 12px;',
        '  background: var(--at-surface-soft, rgba(255,255,255,.05)); color: var(--dsw-alias-label-primary, #d7dade);',
        '  font: inherit; font-size: 12.5px; padding: 8px 11px; cursor: pointer;',
        '  transition: border-color .14s var(--at-ease, ease), background-color .14s var(--at-ease, ease); }',
        '.bpv-q-row:hover { border-color: var(--at-accent-border, rgba(76,110,245,.4));',
        '  background: var(--at-accent-soft, rgba(76,110,245,.12)); }',
        '.bpv-q-row:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4c6ef5); outline-offset: 2px; }',
        '.bpv-q-rowname { color: var(--dsw-alias-label-primary, #d7dade); font-weight: 640; white-space: nowrap; }',
        '.bpv-q-preview { flex: 1; min-width: 0; color: var(--dsw-alias-label-secondary, #a7adb8); font-size: 11.5px;',
        '  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
        '.bpv-q-pill { border-radius: var(--at-radius-pill, 999px); border: 1px solid transparent;',
        '  padding: 1px 8px; font-size: 11px; font-weight: 620; white-space: nowrap; }',
        '.bpv-q-pill-warn { color: var(--dsw-alias-state-warn-primary, #ffc078);',
        '  background: var(--at-pill-warn-bg, rgba(232,89,12,.15)); border-color: var(--at-pill-warn-border, rgba(232,89,12,.4)); }',
        '.bpv-q-pill-run { color: var(--dsw-alias-state-business-primary, #7a95ff);',
        '  background: var(--at-pill-running-bg, rgba(76,110,245,.15)); border-color: var(--at-pill-running-border, rgba(76,110,245,.4)); }',
        '.bpv-q-text { white-space: pre-wrap; word-break: break-word; max-height: 40vh; overflow-y: auto;',
        '  scrollbar-width: thin; border: 1px solid var(--at-border-subtle, #2a2d33); border-radius: 12px;',
        '  background: var(--at-surface-soft, rgba(255,255,255,.05)); color: var(--dsw-alias-label-primary, #d7dade);',
        '  font-size: 12.5px; line-height: 1.7; padding: 10px 12px; }',
        '.bpv-q-opts { display: flex; flex-direction: column; gap: 6px; }',
        '.bpv-q-opt { display: flex; align-items: center; gap: 8px; border: 1px solid var(--at-border-subtle, #2a2d33);',
        '  border-radius: 10px; background: var(--at-surface-recessed, #202228); padding: 7px 10px; cursor: pointer;',
        '  color: var(--dsw-alias-label-primary, #d7dade); font-size: 12.5px; }',
        '.bpv-q-opt:hover { border-color: var(--at-accent-border, rgba(76,110,245,.4)); }',
        '.bpv-q-opt input { accent-color: var(--dsw-alias-state-business-primary, #4c6ef5); width: 15px; height: 15px; flex: none; }',
        '.bpv-q-fill { display: flex; flex-direction: column; gap: 5px; color: var(--dsw-alias-label-secondary, #a7adb8);',
        '  font-size: 12px; font-weight: 560; }',
        '.bpv-q-input { box-sizing: border-box; width: 100%; min-height: 32px; font: inherit; font-size: 12.5px;',
        '  color: var(--dsw-alias-label-primary, #d7dade); border: 1px solid var(--at-border-subtle, #2a2d33);',
        '  background: var(--at-surface-recessed, #202228); border-radius: 10px; padding: 6px 10px; }',
        '.bpv-q-input:focus-visible { border-color: var(--dsw-alias-state-business-primary, #4c6ef5);',
        '  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 16%, transparent); outline: none; }',
        '.bpv-q-page { margin-right: auto; color: var(--dsw-alias-label-tertiary, #8a8f98); font-size: 11.5px;',
        '  font-family: var(--at-font-mono, ui-monospace, Menlo, Consolas, monospace); }'
      ].join('\n');
      (document.head || document.documentElement).appendChild(tag);
    } catch (e) { /* 样式注入失败只影响观感，不影响功能 */ }
  }

  /* ── 最小公共面（设计 §3）：版本/count/open/close ── */
  window.BpvQuestionnaire = {
    版本: 'bpv-q-v1',
    count: function () { return 待答.size; },
    open: function () { 开卡(); },
    close: function () { 关卡(); }
  };

  注样式();
  声('问卷模块就绪（v1，等 blueprint.ask 帧）');
})();
