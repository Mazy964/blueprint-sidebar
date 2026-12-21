# P2 Wave 2 运行验证记录（2026-12-21 19:55–20:15）

前置：master a22b83f（4 merge）+ 部署 local-plugins（viewer v34 + 9 assets 全量）。
环境：窗口非前台 → document.visibilityState='hidden'（UIA iframe 文档不暴露；requestAnimationFrame 被暂停，raf:false 实测）→
改用 DevTools console（应用菜单→开发者工具）在 dsh-app://app/ 顶层上下文 eval，用 document.title 回传 JSON 结果；无 console 读依赖。

## 加载检查 —— PASS
`{"t":1,"url":"dsh-app://app/blueprint-view/","ready":"complete","m":{"home":"object","inbox":"object","add":"object","files":"object"},"n":6}`
→ v34 四模块 BpvHome/BpvInbox/BpvAdd/BpvFiles 全 object；6 砖。

## J 加号体系 —— PASS（实际观测面）
- `.bpv-root-add` 存在（true）；`.bpv-card-add` × 6
- JS click 第 1 个 `.bpv-card-add` → 加节点表单打开：`#node-parent` value = **N0** ✓
- `#node-type` options = ["普通","专家"] —— 外置项未出现：`GET ?加节点=1` ok:true 但 **外部们: []** → 按设计「未就绪=下拉无该项」，非 bug（外置 option 逻辑本环境无法观测）
- 未逐项点击 根排加号/空图大加号（空图期有首页覆盖）；见「未观测」

## I 收件箱原位 —— PASS（refresh 后内容正确）
- 树：总管={编号:N0, 会话:session-93cd…, 状态:停了}；收件们=2（Q1→N4 答、Q2→N1 定）
- reload 后 DOM 没有 .bpv-inbox-dock；手动 `BpvInbox.refresh()` → 出现 `.bpv-inbox-dock`，文本：
  **「等你 2 件 待回答 1 · 待确认 1 N1 22 → N4 档位测试 →」** ✓ 分组/颜色类(data-level)按 Q1答→回答橙、Q2定→确认
- 未自动出现的原因＝环境：`document.visibilityState='hidden'` 且 `raf:false`（Chrome 暂停 rAF）→ 模块 rAF 去抖的重画没跑；非模块 bug；聚焦后恢复。

## F 文件廊 —— PASS（dialog 渲染，空态）
- `BUTTON.bpv-f-entry` 文本「🗂 文件廊」存在 → click → dialog：
  节点下拉「N0 11（停了）/ N1 22（等你）/ N4 档位测试（等你）」；范围「当前节点及下属 / 仅当前节点 / 整个项目」；
  类型「× 所有类型 图片 文档 网页 PDF 演示 办公文件 视频 音频 本地试玩 文件 / 目录」；刷新；分页；**「没有匹配的材料」**（本项目无材料）

## H 空图首页 —— PASS
- 临时项目：POST /studio/api/project {名字:'zz空图首页测试'} → C:\Users\Ma Ziyu\Documents\Blueprint\项目\zz空图首页测试
- reload iframe → #proj options 2 → 设 value=空项目 path + dispatch change → home:false（rAF 暂停，自动 tick 未跑）→ `BpvHome.show()` → `.bpv-home`：
  **「One blueprint. The whole picture. 一张蓝图， 掌控全局 · 加第一个节点 · 新建项目 · 最近 zz空图首页测试 项目\zz空图首页测试 · 测试项目 项目\测试项目」** ✓
- 切回 测试项目（#proj value+change）+ show() → home:false；bricks:6 ✓
- 清理：project.trash RPC（需 projectPath+requestId）在回收站 PowerShell 步失败（Microsoft.VisualBasic… Command failed）→ 抢在关信息库后立即 Remove-Item → **deleted / Test-Path False** ✓

## 收尾
- 当前：proj=测试项目，home:false，bricks 6；document.title 还原「排查blueprint插件白屏并改DSH形态」；DevTools 已关；临时项目目录已删。
- 未观测（如实）：外置 option（外部们=[]）、空的加号大钮点击、根排加号点击、收件箱行点击（会开对话）、文件廊 非空 列表/预览/分页 真实数据、首页「加第一个节点/新建项目/最近卡」点击。