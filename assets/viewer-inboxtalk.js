/* Blueprint 侧栏 viewer·对总管说（W12·N，assets/viewer-inboxtalk.js，window.BpvInboxTalk v1，2026-12-22 writer-ds2，t166）。
   契约 = docs/w12-inboxtalk-design.md（t165，125 行）；v42 挂载点 viewer.html:131（defer，404 静默）；纯新增、零共享改动。
   只做一件事：给 viewer-inbox.js 在 #stage 里画的 .bpv-inbox 收件箱坞末尾，追加 footer#bpv-inboxtalk
   （textarea#bpv-inboxtalk-input + button#bpv-inboxtalk-send）。发送走 BpvHost.平台操作({动作:'对总管说',话})，
   回 {编号,会话} 后 loadTree(项目)+status；总管自动选（树.总管），本模块不选节点、不碰 inbox 既有 DOM/事件。
   资源：1× MutationObserver(#stage childList/subtree) + 1× bpv-frame 监听（queueMicrotask 去抖）；0 自有网络/定时器；
   pagehide disconnect；win/style id 幂等；全 createElement/textContent（无 innerHTML）。 */
(function () {
  'use strict';
  if (window.BpvInboxTalk) return; /* 幂等：同一文档重复加载只认第一份 */

  var 前缀 = '[bpv-inboxtalk] ';
  function 声(text) { try { console.info(前缀 + text); } catch (e) { } }

  var host = null;
  try { host = window.BpvHost || null; } catch (e) { host = null; }
  if (!host ||
      typeof host.平台操作 !== 'function' ||
      typeof host.getProject !== 'function' ||
      typeof host.loadTree !== 'function' ||
      typeof host.status !== 'function') {
    声('BpvHost 缺 平台操作/getProject/loadTree/status：no-op');
    return;
  }

  var 忙 = false;          /* 发送中：textarea + 按钮 disabled；也挡住重复发送 */
  var 当前输入 = null;     /* 当前 .bpv-inbox 里的 textarea（inbox 重建后换新） */
  var 当前钮 = null;
  var 已排 = false;        /* queueMicrotask 去抖旗 */
  var 观 = null;

  function 同步忙态() {
    try { if (当前输入) 当前输入.disabled = 忙; if (当前钮) 当前钮.disabled = 忙; } catch (e) { }
  }

  var 样式 = [
    '.bpv-inboxtalk { flex: none; display: flex; gap: 6px; padding: 6px 8px; border-top: 1px solid var(--hairline, #E6E6E6); }',
    '.bpv-inboxtalk textarea { flex: 1; min-width: 0; resize: none; box-sizing: border-box;',
    '  border: 1px solid var(--line-strong, #CFCFCF); border-radius: var(--at-radius-sm, 10px); padding: 5px 8px;',
    '  font: 12px/1.4 var(--font-text, system-ui, sans-serif); color: var(--ink, #171717); background: var(--surface, #FFF); }',
    '.bpv-inboxtalk button { flex: none; border: 1px solid var(--line-strong, #CFCFCF); border-radius: var(--at-radius-sm, 10px); padding: 5px 10px;',
    '  background: var(--chip, #ECEEEF); color: var(--ink, #171717); font: inherit; cursor: pointer; }',
    '.bpv-inboxtalk button:disabled { opacity: .5; cursor: default; }',
    '.bpv-inboxtalk textarea:focus-visible, .bpv-inboxtalk button:focus-visible { outline: 2px solid var(--ink, #171717); outline-offset: -2px; }'
  ].join('\n');

  function 注样式() {
    try {
      if (document.getElementById('bpv-inboxtalk-style')) return;
      var tag = document.createElement('style');
      tag.id = 'bpv-inboxtalk-style';
      tag.textContent = 样式;
      (document.head || document.documentElement).appendChild(tag);
    } catch (e) { /* 样式注入失败只影响观感 */ }
  }

  /* W12·N §2.4：空话不 send；发送中双 disabled + 忙挡重入；成功清空+按项目快照重读；失败保留输入可重试。 */
  async function 发(输入框, 钮) {
    if (忙) return;
    var 话 = String(输入框.value || '').trim();
    if (!话) { try { 输入框.focus(); } catch (e) { } return; }
    var 项目 = host.getProject();
    if (!项目) { host.status('先选中一个项目', 'warn'); return; }
    忙 = true; 同步忙态();
    var 果 = null;
    try { 果 = await host.平台操作({ 动作: '对总管说', 话: 话.slice(0, 20000) }); }
    catch (e) { 果 = { ok: false, message: (e && e.message) || String(e) }; }
    忙 = false; 同步忙态();
    if (!果 || !果.ok) {
      host.status((果 && 果.message) || '发送失败', 'error');
      try { (当前输入 || 输入框).focus(); } catch (e) { }
      return;
    }
    输入框.value = '';
    if (当前输入 && 当前输入 !== 输入框) 当前输入.value = '';
    var 编号 = 果.value && 果.value.编号;
    if (项目 !== host.getProject()) return; /* W11 纪律：切走只弃重读/状态 */
    var 读好了 = await host.loadTree(项目);
    if (读好了) host.status('已对总管说' + (编号 ? '（' + 编号 + '）' : ''), 'success');
  }

  /* 幂等追加：只在 .bpv-inbox 末尾建立一次 footer。inbox 拆坞/重建后由 observer/bpv-frame 再调。 */
  function 追加() {
    try {
      var 箱 = document.querySelector('.bpv-inbox');
      if (!箱) return false;
      if (箱.querySelector('#bpv-inboxtalk')) return true;
      var 脚 = document.createElement('footer');
      脚.id = 'bpv-inboxtalk';
      脚.className = 'bpv-inboxtalk';
      var 输入框 = document.createElement('textarea');
      输入框.id = 'bpv-inboxtalk-input';
      输入框.rows = 1;
      输入框.placeholder = '对总管说…';
      输入框.setAttribute('aria-label', '对总管说');
      输入框.setAttribute('maxlength', '20000');
      var 钮 = document.createElement('button');
      钮.id = 'bpv-inboxtalk-send';
      钮.type = 'button';
      钮.textContent = '发送';
      输入框.addEventListener('keydown', function (e) {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void 发(输入框, 钮); }
      });
      钮.addEventListener('click', function () { void 发(输入框, 钮); });
      脚.appendChild(输入框); 脚.appendChild(钮);
      箱.appendChild(脚);
      当前输入 = 输入框; 当前钮 = 钮;
      同步忙态(); /* 发送中重建 → 新控件也保持 disabled */
      return true;
    } catch (error) {
      try { console.warn(前缀 + '追加失败：', (error && error.message) || error); } catch (e) { }
      return false;
    }
  }

  /* 收件箱由 viewer-inbox 的 拆坞/重画 重建；本模块只看 #stage 的后代增删，不看属性（不引入回环/噪声）。 */
  function 排() {
    if (已排) return;
    已排 = true;
    var 跑 = function () { 已排 = false; 追加(); };
    try { queueMicrotask(跑); }
    catch (e) { 已排 = false; 追加(); }
  }

  window.BpvInboxTalk = { version: 1, refresh: 追加 };
  注样式();
  try {
    if (typeof MutationObserver === 'function') {
      观 = new MutationObserver(function () { 排(); });
      var stage = document.getElementById('stage');
      if (stage) 观.observe(stage, { childList: true, subtree: true });
    }
  } catch (e) { 观 = null; }
  try { window.addEventListener('bpv-frame', function () { 排(); }); } catch (e) { }
  try { window.addEventListener('pagehide', function () { try { if (观) 观.disconnect(); } catch (e) { } }, { once: true }); } catch (e) { }
  追加(); /* defer 晚于 viewer-inbox：若坞已画立即补上 footer */
})();
