# P5·U 外部 run 页 code review（viewer-extrun.js）

- 复审员：reviewer-ds；日期：2026-12-22；分支 p6/extrun（基线 b6a5143，commit a572e17）。
- 对象：assets/viewer-extrun.js（529 行，唯一交付物）+ 对照 docs/p6-extrun-design.md、studio index.js:5280/5209 + 外部run视图.js:73-89。

## 总判：PASS（可合）

无 blocker / 高 / 中 / LOW。契约、只读、XSS、无泄漏、轮询频率纪律逐项对上设计。

## 1. 契约

- GET /studio/api/external-run?项目=<getProject()>&id=<node.号>&视图=工作（:411-412，URLSearchParams 逐字段）；响应 200 {ok:true,value}|{ok:false,message}，先 data.ok 再 value（:420/:425）。✅
- 候选 = 类型∉{普通,专家} 且 !灰 !队员（:45-53）；默认选中 起号→.nbrick.sel→首个（:58-75）；>1 时 select#bpv-extrun-node（:340-353）。✅

## 2. 只读

- 唯一网络 = 同源 GET（:412 credentials same-origin + no-store）；grep 零 POST / 平台操作 / localStorage / XMLHttpRequest（仅注释命中）。✅
- 导航按钮只 BpvNav.openSession(母节点.会话, S.项目) 后关框（:175-185）；BpvNav 缺 → status warn 不崩。✅
- 五块只读（status/task/result/artifacts/steps，:188-297）+ 旧轮次 details（:300-315）+ 空态不发请求（:479）。✅

## 3. XSS

- el 助手全 textContent（:30-35）；所有字段（状态/任务目标/交回正文/步骤文/产物名/历次）走 textContent/DOM 创建。grep innerHTML/insertAdjacentHTML 零命中（仅注释）。✅

## 4. 无泄漏

- 收场（:450-459）：clearTimeout + 摘 dialog + 清全部引用（元素.*/S.*）；关（:460-464）close→收场（close 事件 :367 与显式收场双保险，幂等）。✅
- pagehide 清 timer（:522-524）；bpv-frame（:512）/visibilitychange（:519）为常驻 window/document 监听随 iframe 生命周期回收。✅
- 序号作废：读() 序=++S.序，响应前/后 `序 !== S.序` 丢弃旧响应（:409/:413/:417/:432）。✅

## 5. 资源（轮询频率纪律）

- **单 setTimeout 链**（grep 仅 :394 一处 setTimeout，无 setInterval/EventSource/MutationObserver）：排() :392-400 先 clear 再 set；成功 在跑/收尾→3000、其余→10000（:428）；错误→10000（:423/:437）；document.hidden→跳过并 10000 重排（:397）。
- 仅开框期：读() 首行 !S.开 return（:403）；关框/切项目 clearTimeout（:404/:418/:452）。
- 在途合并：S.在途 → S.待刷=true return（:405），响应后 `if(S.待刷){S.待刷=false;读()}`（:430/:438）——防重叠轮询。✅

## 6. 验证证据

- node --check assets/viewer-extrun.js → exit 0。
- grep 禁型（setInterval/EventSource/MutationObserver/innerHTML/insertAdjacentHTML/localStorage/平台操作/POST/XMLHttpRequest）→ 仅注释命中，零实际调用；setTimeout 仅 :394 单点。
- diff 范围：仅 +assets/viewer-extrun.js +docs/p6-extrun-design.md（零共享改动）。
