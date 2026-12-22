# Wave 11 · 代码审查修复（GLM-5.3 + Kimi K3 两路全量审查后）

来源：docs/code-review-glm-5.3.md · docs/code-review-kimi-k3.md（5b654da 已提交）。
基线 master 5b654da。分支 p11/reviewfix · worktree ..\Blueprint-Sidebar-p11-reviewfix（改既有文件，无新挂载点）。

## P0 — 主脚本 async 项目一致性家族（viewer.html 内联）
- loadTree await 后守卫：`if (projectPath !== streamProject) return false;`（:564-580）；selectProject 早退条件（:615-622）
- 选节点 (:1437-1468) / operate (:1105-1116) / 标记 (:1120-1127) / 对节点说 (:1520-1561)：开头快照项目，await 后 project 不符即弃（照 escstop getProject()!==项目 return 模式）
- F3：全部暂停/全部开始 = N×并发 operate 各自 loadTree → 批量入口 skipRead、收尾统一 loadTree 一次

## P1 — 中级
- F4 主题 observer[0] 加 attributeFilter（:420-426）
- F2 index.js canvas 手术 typeof 守卫（:118-127）
- F5 nav 双载（client.js:120-135）+ 3 处头注释漂移（client.js:39-41、viewer-nav.js:8-10）
- HEAD：index.js 三条主路由（:170-184）
- a11y：name-box label（viewer.html:780-806）· 收件箱行 clickable div（:1723-1737）
- F12 5s poll document.hidden（:629）· F6 lastOpen 位置（client.js:240-250）· F9 loadProjects 重建保选中（:598-611）

## P2 — 低
- F10 ops2 register/hooks.install 双口径（viewer-ops2.js:620-634）
- F11 找模型/填档位 两份重复（viewer.html:877-900 vs 1615-1637）
- GLM #8 hero 全局 click（viewer-hero.js:247-256）· GLM #6 makeSessionSync 排序（client.js:165-186）

## 流程
t155 设计 → t156 P0写 → t157 P0查 → t158 P0验 → t159 P1写 → t160 P1查 → t161 P1验 → t162 P2写 → t163 P2查 → t164 P2验 → 合并 → 部署 → 运行验（快切 A→B→A 复现）。