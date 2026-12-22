# 31 模块真机回归清单（module-runtime-regression）

- 生成：reviewer-ds（t178，W13·D 文档收官）；日期 2026-12-22。
- 用途：一张可勾选的 31 模块真机回归表；「已验 runtime 证据」= docs/*runtime-verify*.md 与 w*-verify 里真机（非纯机械）结论。
- 口径：✅=有 runtime 证据；⏳=只机械验证/无真机 runtime 证据（待验）；🆕=W13 新增待写。

| # | 模块 | 入口 | 已验 runtime 证据（docs） | 未验/待验 |
|---|------|------|---------------------------|-----------|
| 1 | viewer-addplus.js | 顶栏/卡外/根排 ＋ 加号 | p2-wave2-runtime-verify.md | ✅ |
| 2 | viewer-canvasskin.js | 画布主题化（去白布） | p7-wave6-runtime-verify.md | ✅ |
| 3 | viewer-cardbuttons.js | 卡上 5 node-* 按钮换肤 | p10-wave9-runtime-verify.md / p10-cardbuttons2-runtime-verify.md | ✅ |
| 4 | viewer-cardskin.js | 砖卡观感（圆角/卡影/ask 环） | p8-cardskin-runtime-verify.md / p8-cardskin2-runtime-verify.md | ✅ |
| 5 | viewer-collapse.js | 折叠 | p5-wave4-runtime-verify.md / p5-collapse3-runtime-verify.md | ✅ |
| 6 | viewer-daglook.js | 点阵画布/连线 2px/卡面 | p9-daglook-runtime-verify.md | ✅ |
| 7 | viewer-dagpolish.js | 状态 pill / legend / hover lift | p10-wave9-runtime-verify.md | ✅ |
| 8 | viewer-direction.js | 横/竖排切换 | p3-wave3-runtime-verify.md | ✅ |
| 9 | viewer-drag.js | 拖动节点/落点 | p1-wave1-runtime-verify.md | ✅ |
| 10 | viewer-escstop.js | Esc 真停止 | p10-q-realstop-runtime-verify.md | ✅ |
| 11 | viewer-extnode.js | 外置节点就绪灯/模型（空态） | p6-wave5-runtime-verify.md | ✅（空态可验；模型/思考需就绪 agent 待验） |
| 12 | viewer-extrun.js | 外部 run 只读页（空态） | p6-wave5-runtime-verify.md | ✅（空态；有外部节点时五块待验） |
| 13 | viewer-files.js | 文件廊 | p2-wave2-runtime-verify.md | ✅ |
| 14 | viewer-glass.js | 玻璃质感补齐（4 token/焦点环） | p7-wave6-runtime-verify.md | ✅ |
| 15 | viewer-guide.js | 系统说明/岗位页 | p3-wave3-runtime-verify.md | ✅ |
| 16 | viewer-headerfit.js | 窄屏 header 紧凑 | p6-wave5-runtime-verify.md / p6-headerfit-breakpoint-fix.md | ✅ |
| 17 | viewer-hero.js | Hero KPI 条 | p7-hero2-runtime-verify.md | ✅ |
| 18 | viewer-home.js | 空图首页 | p2-wave2-runtime-verify.md | ✅ |
| 19 | viewer-inbox.js | 原位收件箱 | p2-wave2-runtime-verify.md | ✅ |
| 20 | viewer-inboxtalk.js | 对总管说（Wave12） | w12-runtime-verify.md | ✅ |
| 21 | viewer-inherit.js | 继承上下文开关 | p5-wave4-runtime-verify.md | ✅ |
| 22 | viewer-media.js | media 页（大师/技能/软件/子代理/API） | p6-wave5-runtime-verify.md | ✅ |
| 23 | viewer-nav.js | BpvNav 会话导航（基础） | blueprint-b2lite-runtime-verify.md（散见 w*-verify） | ✅（基础路径；边缘 case 散验） |
| 24 | viewer-ops2.js | 节点操作信息面板 | blueprint-b2lite-verify-ops.md / w11-runtime-verify.md | ✅ |
| 25 | viewer-planreview.js | 分工方案审核 | p1-wave1-runtime-verify.md | ✅ |
| 26 | viewer-questionnaire.js | 开场问清问卷 | p1-wave1-runtime-verify.md | ✅ |
| 27 | viewer-slot.js | 插槽页 | p5-wave4-runtime-verify.md | ✅ |
| 28 | viewer-switcher.js | 会话切换器 | p3-wave3-runtime-verify.md | ✅ |
| 29 | viewer-template.js | 模板存/用 | p3-wave3-runtime-verify.md | ✅ |
| 30 | viewer-wirestate.js | 连线状态色（JS data-bpv-wire-state） | p10-wave9-runtime-verify.md | ✅ |
| 31 | viewer-convo.js | 对话/介入阅读面 M1（W13 P0） | （无） | 🆕 待写待验 |

## 附注
- 机械验证（node --check / vm 冒烟 / 静态断言）每个模块在各自 `<模块>-verify.md` 都有，本表只列**真机 runtime** 证据。
- 「待验」集中在：extnode 外部模型/思考（需就绪外部 agent）、extrun 五块（需有外部节点）、convo（W13 待写）；其余 28 模块均有真机 runtime 证据。
- 勾选用法：部署后逐模块在真机点入口跑一遍，✅ 打勾、⏳ 补验后改 ✅。
