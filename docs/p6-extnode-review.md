# P5·S 查：外置节点完整版 code review（p6-extnode-review）

- 审查对象：p6/extnode 分支 diff（基线 b6a5143=v37 → HEAD f145959，t97 实现 + t93 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 上游取证源：node_modules/@wbohui123（blueprint-studio/src/平台入口.js、子代理.js、blueprint-defaults/src/外部agent/目录.js，行号实测）
- 结论：PASS（零阻断 findings；1 条 LOW 空白行见 §5）

## 0. 结论一页

t97 实现忠实于 t93 设计：纯新增 assets/viewer-extnode.js（380 行，window.BpvExtNode v1）+ viewer.html 一处最小接线
（addNode 仅外置类型读 BpvExtNode.当前模型() 写 body.外部模型，1 行）。就绪灯读 /studio/api/subagents（检查/测试/原生测试/就绪/目录），
模型/思考读 /studio/api/subagents/models?agent=<key>；就绪闸、空态、幂等、XSS（全 textContent）、零 timer/observer/EventSource/localStorage 全过。
diff 仅 3 文件 +452，零共享越界（viewer.html 仅 1 行）。

## 1. 上游契约核验（外部们字段 / 就绪灯 / 就绪闸 / 提交形状）

| 断言 | 真源 | 结果 |
|---|---|---|
| ?加节点=1 外部们 = {键:executor,名字} ready-only（无就绪灯/模型） | 平台入口.js:279-288 | 属实（模块改用 subagents 端点，正确） |
| 检查一个 返回 {程序:{在,版本}, 登录, …} | 子代理.js:93-94/:98 | 属实 |
| 测试 记录 通过:boolean | 子代理.js:117-135/:243 测试结果Of | 属实 |
| subagents GET value = {目录, 检查, 测试, 原生测试, 就绪, …} | 子代理.js:448-455 读(根) | 属实 |
| 就绪 = 程序.在 && 测试.通过 | 子代理.js:437/:444 | 属实 |
| 外部模型 提交形状 {model, effort} | 加节点.js:37-38 / 平台入口.js:341-357（设计取证） | 属实 |

模块 灯Of 字段访问逐字对上：程序=检.程序.在===true、登录=检.登录===true、测试=测试[key].通过||原生测试[key].通过（防御双读）、
就绪=就绪[key]===true。就绪闸 = 应用类型() 只在 l.就绪 时展示模型/思考；未就绪只出提示不下拉。

## 2. 实现核验

### 2.1 viewer.html 1 行接线（对照设计 §3 最小接线）
`if (类型 && 类型 !== '普通' && 类型 !== '专家' && window.BpvExtNode) { var 外部模型 = window.BpvExtNode.当前模型(); if (外部模型) body.外部模型 = 外部模型; }`
—— 仅外置类型（非普通/专家）读当前模型、写 body.外部模型={model,effort}；模块缺席/未选模型→不写。零破坏（普通/专家/大师/继承上下文 逻辑未动）。

### 2.2 模块（380 行）
- 表单检测：document focusin(capture)+click(bubble) 检 #node-box+#node-type，零 observer/定时器；接线(box) 幂等（箱===box 即 return）。
- 读 subagents：拉子() 缓存 value（子读着/子失败 旗标）；失败静默、新表单重试（接线 里 if(!子&&!子读着) 重拉）。
- 读 models：拉模型(key) 缓存 模型们[key]（模型读着/模型错 旗标）；dir=data.value[key] 兜底 data.value.模型们 为数组时取 data.value。
- 模型/思考：展示模型 建 #bpv-ext-model + #bpv-ext-effort；档们 = 模型.档们 兜底 dir.档们；默认 = 模型.默认档 → dir.当前.effort → first。
- 当前模型() = 外类型&&选模型 时 {model,effort}，否则 null；状态() 暴露调试态。

## 3. XSS / 无泄漏

- XSS：建()/option.textContent/title 全 textContent，零 innerHTML；外部名/模型名/灯文 均服务器/固定文案经 textContent。
- 资源：fetch 仅 2 个 GET（subagents、subagents/models，same-origin no-store）；零 setTimeout/interval/EventSource/MutationObserver/
  localStorage/WebSocket；2 个 document 级 focusin/click 监听（页级，GC 随文档）。幂等：window.BpvExtNode / style id / 面板 id / 模型区 id 四层。
- BpvHost 缺席 no-op（getProject 作 sentinel）。

## 4. 非阻断标注（非 findings）

1. host 只作 sentinel（查 getProject 但不调用）——只是「viewer 宿主已就绪」判据，无碍。
2. 模型/思考下拉与端到端建外置节点需就绪 agent，当前环境 外部们=[] 不可实机验（设计 §5 已如实列，仅静态+vmmock 可验）。
3. 检查/测试/原生测试/就绪 是 canvas 内部字段名（未成文 API），canvas 升级若改需复验（设计已按 2.0.10 取证）。
4. 默认目录 fallback 硬编码 7 家；若 canvas 增第 8 家外部 agent，fallback 落后（实际 子.目录 仍正确，仅 fallback 缺新项）。

## 5. LOW（非阻断，如实记录）

- viewer-extnode.js:380 存在「new blank line at EOF」——git diff f145959^ f145959 --check 退出码 2，与 t97 自验声称的「git diff --check exit0」不符。
  纯空白行，不影响语法/功能（node --check exit0）。建议提交卫生收尾时删掉该尾空行（不重开任务）。

## 6. 验证命令

- node --check assets/viewer-extnode.js → exit 0
- git diff b6a5143..HEAD --stat → 3 files（viewer-extnode.js +380 / p6-extnode-design.md +71 / viewer.html +1）
- git diff f145959^ f145959 --check → exit 2（1 条 new blank line at EOF，见 §5）
- git status --porcelain → 干净
