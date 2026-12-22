# W11·P1 查：中级项 code review（w11-p1-review）

- 审查对象：p11/reviewfix 分支 P1 diff（基线 8f975ec → HEAD 5e907bd，t159 实现 + t155 设计 §2）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t159 P1 全 8 项正确：F4 observer attributeFilter、F2 index.js typeof 兜底、F5 nav 双载预检、HEAD 三路由、a11y 名称/键盘、
F12 隐藏不轮询、F6 lastOpen 后置、F9 loadProjects 保选中。均对照设计 §2、不破既有行为。diff 4 文件 +51−24，零越界。

## 1. 逐项核验

| 项 | 改动 | 结果 |
|---|---|---|
| F4 | viewer.html:420 observer[0] 加 attributeFilter ['data-ds-dark-theme','class','style']，对齐 observer[1] | 正确：父页 documentElement 任意属性变不再触发主题镜像 |
| F2 | index.js:125-126 注入改 typeof 台树/排台树==='function'?…:undefined | 正确：上游改名时 window.__BpView 仍建立、viewer 台树可用() 判 function 回落自动排版；锚点唯一性校验/手术只读保留 |
| F5 | client.js:121 injectNavModule 加 doc.querySelector('script[src$="viewer-nav.js"]') 预检 | 正确：viewer.html defer 已带→不双载；client.js/viewer-nav.js 头注释同步订正（无 v22 未挂路由残留） |
| HEAD | index.js:174/:180 res.end(HEAD?undefined:body)；:184 /api/projects 先 HEAD 200 空 body | 正确：三路由 HEAD 只回 header 无 body，对齐既有 assets :203 特判 |
| a11y | viewer.html:807 input aria-label='项目名'；:1769 收件箱行 tabIndex=0+role=button+Enter/Space keydown(IME 守卫) | 正确：输入框有可读名、收件箱行键盘可达 |
| F12 | viewer.html:642 poll 加 !document.hidden | 正确：隐藏标签页不轮询 |
| F6 | client.js:250 lastOpen 赋值挪到 ws.openSession 可用判定之后 | 正确：ws 不可用只 diag 不置防重入标记，不吞 800ms 内重试 |
| F9 | viewer.html:596-631 loadProjects 先记当前选中(优先 readLastProject)、命中保选/无命中落第一项；:778 createProject option 加 data-bpv-new 续标记 | 正确：服务端 8s TTL 未收录的新项目在重建下拉时留回并续标记 |

## 2. 不破既有行为

- F4/F12/F6 均为守卫/去抖/防重入，正常路径行为不变。
- F2 typeof 兜底在正常路径（台树/排台树 是 function）下与原 {台树,排台树} 等价。
- F5 预检只在 viewer.html defer 已带时跳过注入（否则照旧注入），双载消除、单载兼容。
- HEAD 只新增 HEAD 分支，GET 路径逐字不变。
- a11y 只加属性/监听，不改点击逻辑（keydown→this.click 复用既有 click 处理器）。
- F9 保选中：列表含当前→选中；不含当前但带 data-bpv-new→续加；空列表→仍空态（语义一致）。

## 3. 非阻断标注（非 findings）

1. F2 的 typeof 兜底针对「锚点仍在但函数被上游改名」的场景；若上游连锚点一起变，唯一性校验会先 fail（本兜底是二线防御）。
2. F9 的 data-bpv-new 续标记只在「新项目尚未进服务端列表」窗口内生效；TTL 收录后重建即命中服务端项、data-bpv-new 自然消失（预期）。

## 4. 验证命令

- node --check index.js && client.js && assets/viewer-nav.js → exit 0（viewer 内联 2 段 t159 已跑 exit0）
- git diff 8f975ec..HEAD --stat → 4 files（viewer-nav.js +4−6 / client.js +8−9 / index.js +9−3 / viewer.html +30−6）
- git diff 5e907bd^ 5e907bd --check → exit 0（无空白告警）
- git status --porcelain → 干净
