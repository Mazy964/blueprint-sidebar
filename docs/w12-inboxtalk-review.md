# W12·N 查：对总管说 code review（w12-inboxtalk-review）

- 审查对象：p12/inboxtalk 分支 diff（基线 a8d3d94=v42 → HEAD 93595db，t166 实现 + t165 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t166 实现正确：纯新增 assets/viewer-inboxtalk.js（138 行，window.BpvInboxTalk v1）——给 .bpv-inbox 收件箱坞底追加 footer#bpv-inboxtalk
（textarea + 发送钮），发送走 BpvHost.平台操作({动作:'对总管说',话}) → 回 {编号,会话} → loadTree(项目快照)+status。
不破 inbox、无泄漏、W11 项目快照纪律继承。diff 实现仅 +viewer-inboxtalk.js，零共享改动。

## 1. 发送语义（对照 design §2.4 / W11 纪律）

- 空话：trim 后空 → focus 不 POST。
- 忙挡重入：忙=true 时 textarea+button disabled（同步忙态）；发送中 inbox 重建新 footer 仍 disabled，完成后 re-enable。
- 平台操作({动作:'对总管说',话:trim/slice20000})（textarea maxlength=20000 双保险）；话 trim 非空、20k 截断对齐 design §1。
- 成功：清空旧输入框 + 若有重建的新输入框也清空 → `项目!==host.getProject() 即 return`（切走弃重读/状态）→ loadTree(项目) 1 次 → 读好了才 status「已对总管说（编号）」success。
- 失败：status error + 保留输入 + focus 可重试；catch 平台操作 异常归 {ok:false,message}。
- 项目缺失：status「先选中一个项目」warn 不 POST。

## 2. 不破 inbox

- 只追加 footer 到 .bpv-inbox 末（不改 inbox 既有 DOM）；textarea/button 各自 id（bpv-inboxtalk-input/send）无碰撞。
- keydown/click 只挂在新建 textarea/button 上；.bpv-inbox 的 pointerdown/keydown stopPropagation 在父级仍生效（footer 事件冒泡到 inbox 即被止），不破画布平移隔离。
- Enter 发送 / Shift+Enter 换行（!shiftKey）/ isComposing||229 不误发；Enter 在 target 阶段先于 inbox 冒泡处理，不冲突。
- 幂等重挂：MutationObserver(#stage childList/subtree) + bpv-frame → queueMicrotask 去抖 → 追加()；追加() 查 #bpv-inboxtalk 幂等。

## 3. 无泄漏 / 幂等

- 1×MutationObserver（pagehide disconnect）+ 1×bpv-frame + 1×pagehide 监听；queueMicrotask 去抖（已排 flag）。
- 0 自有网络（平台操作 走 host）、0 定时器、0 innerHTML（全 createElement/textContent）、0 eval。
- 幂等：window.BpvInboxTalk 守卫 + footer id + style id；BpvHost 缺 平台操作/getProject/loadTree/status → no-op。

## 4. 非阻断标注（非 findings）

1. 话.slice(0,20000) 与 textarea maxlength=20000 冗余，属双保险，无害。
2. 发送按钮无 aria-label（textContent「发送」本身可读名），可接受。

## 5. 验证命令

- node --check assets/viewer-inboxtalk.js → exit 0
- git diff a8d3d94..HEAD --stat → 实现 commit 仅 +assets/viewer-inboxtalk.js 138 行（另 docs 2 档为前序 design/parity）
- git diff 93595db^ 93595db --check → exit 0（无空白告警）
- git status --porcelain → 干净
