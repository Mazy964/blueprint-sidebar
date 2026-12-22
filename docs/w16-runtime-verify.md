# W16 运行验 — 统一否定式圆角契约

合并 0f1ecce（merge p16/cardcontract）；部署 viewer-cardskin.js（hash same）；push。reload iframe → 查看团队 → 点 Blueprint tab（坐标 1268,62）→ computed。

## computed（真 viewer）
- N1: r 15px · node-status-mark `0px 0px 0px 14px`
- N5: 同上
- N4: 同上
- spine 0 个 · nplugins 0 个 · seat-extension 0 个（当前测试项目没有这些 DOM 部件 → 不适用；fixture F9–F10 覆盖）

## 过程备注
- 第一次 UIA SelectionItem.Select 后 getAccessibilityTree NATIVE_TIMEOUT（团队协作 tab 树大）→ 用截图裁 tab 条坐标（crop 1000..1792 ×2）→ click(1268,62) 成功切到 Blueprint tab
- 期间还多出一个「Kimi K3 卡片模板变体统一排…」会话 tab（k3 subagent 的 session tab），不影响