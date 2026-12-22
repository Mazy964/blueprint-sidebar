# W20 运行验 — 命名空间分离 + 与上游 blueprint 并存（含 W20.2 服务名冲突修复）

- 合并 25c47c9（p20/namespace 含 W20 + W20.1）→ install.ps1 → profile：8 个上游 disabled → **false**（blueprint-layout 仍 disabled）→ 重启

## 第一次重启后：失败
- viewer hero 0/0、提示「实时连接不可用」；`/bp-studio/api/history` = **404** · `/studio/api/history` = 200 · `/blueprint-view/` 200
- 加临时 debug log（bc8ca99）→ 重启 → 读到：
  `studioApply THREW: Error: service "blueprintSoftware" has been registered at <blueprint-studio>`（cordis ctx.provide 重名）

## W20.2 修（9ba57d4）
- vendored studio `src/软件.js:212`：`super(ctx, 'blueprintSoftware')` → **`blueprintSidebarSoftware`**（grep 全 vendor/上游：无任何消费者）
- 重启 → **n=6 · ours b_pstudio 200 · upstream studio 200 · lang 两边 200 · canvas 200** ✓ 并存成功

## 清理
- 撤临时 debug（adc8f4c / 0fe7a78），删 ~/.dsh/bpv-studio-debug.log；deployed index.js = 清理后版本
- master: 0fe7a78；push 完

## 现状
- 我们的：/bp-studio（+ preset id blueprint-sidebar，canvas client 已改 /bp-studio）
- 上游：/studio（+ preset id blueprint）；blueprint-layout 仍 disabled（本来如此）
- 数据仍共用（信息.db / DSH 会话）—— 用户说第 3 条待定