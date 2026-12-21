# P5·T 查：media 页 code review（p6-media-review）

- 审查对象：p6/media 分支 diff（基线 b6a5143=v37 → HEAD 734bb7d，t98 实现 + t94 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 上游取证源：node_modules/@wbohui123（blueprint-studio/src/平台入口.js、index.js，行号实测）
- 结论：PASS（零阻断 findings；1 条 LOW 设计取证笔误见 §5）

## 0. 结论一页

t98 实现忠实于 t94 设计：纯新增 assets/viewer-media.js（355 行，window.BpvMedia v1）+ 顶栏单钮「媒体」→ dialog 两页签
（大师/技能 只读）。契约字段、范围如实、XSS、无泄漏全过；viewer.html:120 挂载原样、零共享改动。
diff 仅 2 文件 +480（+viewer-media.js / +p6-media-design.md）。

## 1. 契约核验（masters / skills / skills-body）

| 断言 | 真源 | 结果 |
|---|---|---|
| 大师行 = {名,一句,技能们,岗位页,Agent,模型,外部模型们,系统,仓库} | 平台入口.js:270-272 | 属实 |
| 技能行们 = {名,说,开,文件,来源,插件,可改:!!(可改||官方),条件?} | index.js:4842-4843 | 属实 |
| skills/body 读 q.get(名/文件/项目) | index.js:4904 | 属实 |

模块字段访问逐字对上：大师读 value.大师们（名/一句/技能们/Agent/模型，模型 经 模型字 支持 {provider,model,reasoningEffort}|string）；
技能读 行们（名/说/来源/插件/开/可改/文件）；正文读 文 入 <pre>。查询：skills 带 项目 仅当有项目；body 带 名+文件(若有)+项目(若有)。

## 2. 实现核验（对照设计 §3）

- 入口：button#bpv-media-entry「媒体」插 #status 前（st.parentNode.insertBefore(btn, st)；无 header 时降级 append 并告警，BpvMedia.open 仍可直调）。
- dialog：dialog#bpv-media-dialog.bpv-dialog；两页签 button[aria-pressed] + 刷新 + ×关闭 + #bpv-media-body + #bpv-media-msg(role=status, aria-live)。
- 读：唯一 fetch 点 取数据()（GET same-origin no-store，信封 {ok:true}|{ok:false,message}，不抛）；开页/切页/刷新各 1 GET，点行 1 GET body。
- stale 三重：rev 序号 + dlg 存活 + 当前项目() 不变；清理() ++rev 并置 dlg/els null；读技能正文 另判 det.parentNode 存活。
- 只读/范围如实：仅大师+技能+正文；无软件/子代理/API 页、无写（0 POST/平台操作）；设计 §6 缺口清单对齐。

## 3. XSS / 无泄漏

- XSS：要素()/pre.textContent/title 全 textContent，0 innerHTML；技能正文放 <pre>（white-space:pre-wrap），安全。
- 资源：fetch 仅 3 个 GET 端点；0 setTimeout/interval/EventSource/WebSocket/MutationObserver；1 style + 1 顶栏钮 + dialog 元素级监听；
  pagehide 关 dialog；close→清理()→remove 回收；幂等（window.BpvMedia / style id）。

## 4. 非阻断标注（非 findings）

1. dialog 的 click 监听 `e.target===d` 只覆盖点 dialog 自身内边距（原生 ::backdrop 不冒泡 click 到 dialog），点幕布不关；但 Esc/× 关已满足 T1，非缺陷。
2. 顶栏按钮 click 传 Event 作 开() 首参，开() 用 ==='skills'/'master' 比对自然忽略 Event，取默认 master，无 bug。

## 5. LOW（非阻断，设计取证笔误，非实现缺陷）

- 设计 §3.3/§6.5 称「大师行 无 系统 字段」，实测 平台入口.js:270-272 大师行 **有** 系统（系统专家们.has(名)）与 仓库 两字段。
  不影响实现：t98 按设计 v1「只展示字段、不发明来源」正确地不渲染来源标（也未读 系统/仓库）。仅设计取证行号处文字有误，建议设计档更正（不重开实现）。

## 6. 验证命令

- node --check assets/viewer-media.js → exit 0
- git diff b6a5143..HEAD --stat → 2 files（viewer-media.js +355 / p6-media-design.md +125；viewer.html 未动）
- git diff 734bb7d^ 734bb7d --check → exit 0（无空白告警）
- git status --porcelain → 干净
