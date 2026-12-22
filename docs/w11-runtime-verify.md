# W11 审查修复 运行验（2026-12-22）

合并 208d6f8（merge p11/reviewfix）；部署 viewer.html + index.js + client.js + assets/{viewer-nav,viewer-ops2,viewer-hero}.js（hash 与 repo 一致）。push 208d6f8。

## 结果
- DevTools 读 iframe 的 inline script 文本：**guardTxt true（projectPath !== streamProject）· skipRead true · attributeFilter true** · text 73522 chars → Wave11 版已加载
- n=6 砖 · hero 等你 3 / 停着 3 → 渲染正常
- `BpvHost.loadTree` 就是带守卫的 loadTree（String 含 guard，1018 字）
- 正常路径回归：`await BpvHost.loadTree(当前项目)` → **true**，n=6

## 过程备注
- 部署后初次检测误判 guard=false：`w.loadTree` 不是 window 全局（typeof undefined）；改看 inline script 文本才正确 → 虚惊。
- 通过 devtools 调 `f.contentWindow.location.reload()` 后，右侧栏被关（tab 只剩 对话/轨迹）；同前次 openSession 行为类似。重开：点「查看团队」→ 团队协作 tab（该 tab DOM 巨大 → UIA 60s 超时）→ 截图坐标点 Blueprint tab（~1267,55）→ 回 Blueprint。
- 当前 workspace 下拉只有 1 个项目（测试项目）→ **A→B→A 快切现场复现没做**（不造第二项目免污染）；该路径只靠 t156 VM 22/22 + t157 审查。
- 宿主 index.js/client.js 的改动要 DSH 重启/重新加载才生效（当前进程仍跑旧宿主）——静态/VM 已过，真机生效待下次重启。