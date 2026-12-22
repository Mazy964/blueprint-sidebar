# Wave 22 · 彻底分开：不再往共享 DSH workspaceRegistry 登记

残留：我方 studio 会把数据根里的项目 `workspaceRegistry.create` → DSH 侧栏多一个「测试项目」工作区；上游 `/studio/api/history?要=目录` 的 项目们（走 registry.list()）也能看到我们的新路径。

## 改（vendor studio）
1) `项目分组.js:14` 接项目分组 → 整体停用（no-op）：不再 create workspace / attachSession / sessionTitle.rename。（调用点 index.js:5111）
2) `index.js:4934` 项目信息(): 去掉 `ctx.get('workspaceRegistry')?.create(...)`。
3) `index.js:5213` workspaceOf: root => undefined（项目名称HTTP 的 workspace 参数；别 create）。
4) 别动其它 workspaceRegistry 用途（删除项目流程的 list/delete、助理 archive 等，保留）。

## 队长后续
- 删掉已登记的「测试项目」新路径 workspace 条目（DSH UI 或存储）
- 重启 → 验：上游 要=目录 项目们 不再含我方 path；我们 viewer n=6 正常

## 仍共享（DSH 宿主层）
- ~/.dsh/sessions：DSH 自己的会话存储，同 DSH 内无法拆；彻底拆要另开 DSH 实例/数据目录（下一层的事）