# W22 workspaceRegistry 解绑验证（w22-detach-verify，t215）

- 执行：t215 executor-glm（2026-12-22）。对象：C:/M_Date/ForFun/Blueprint-Sidebar-p22-detach，分支 p22/detach，HEAD 2443584（writer-glm t213）。基线：Wave22 计划 39db665；review 227d6ee（t214 PASS，master）。
- 范围：mock apply 静态/模拟验证——workspaceRegistry.create 未被调用、项目列表仍从 项目存储、其它 registry 用途未动。仅新增本报告 + harness 留存 .agent-teams/tmp-w22-detach.mjs（gitignored，可复跑）；未改源码，未动 profile，未删已登记测试 workspace（队长后续项）。

## 0. 结论：**PASS**（14/14，exit0；0 阻断 findings）

## 1. mock harness（differential 证据）

harness：.agent-teams/tmp-w22-detach.mjs——构造临时 DSH_HOME（blueprint-sidebar/项目存储.json：version:1/roots:[rootA]，rootA 下 projX 含 系统文档/信息.db），带 tracked workspaceRegistry（create/list/delete/attachSession/archiveSession/rename 全记名）导入分支版 index.js 并 apply(ctx)（auto-proxy mock ctx；@deepseek-ai/* 以 stub 包临时垫装，跑完即删，两 worktree 验证前后均 clean）。

| 检查 | 结果 |
|---|---|
| C1 apply + 1500ms 后 workspaceRegistry.create | **0 次**（项目分组整体 no-op：attachSession=0、sessionTitle.rename=0）✓ |
| C2 POST /bp-studio/api/project {名字:'projW22'} | 200 {ok:true,value:{项目,名字}}，建项目后 create 仍 **0**（项目信息去 create，返回形状保留）✓ |
| C3 POST /bp-studio/api/project-name | 200 {ok:true,value:{version,name:'新名字W22',source:'manual'}}——改名走自身存储（workspaceOf→undefined 路径），create 仍 **0** ✓ |
| C4 GET /blueprint-view/api/projects?fresh=1 | 200 {ok:true,roots:[rootA],projects:[projW22,projX]}——**项目列表仍从 项目存储.json**（rootA 扫描），与 registry 无关 ✓ |
| C5 GET /bp-studio/api/history?要=目录 | 200 {ok:true,项目根,项目们:[]}——项目们 registry.list 保留通道活着（list 被调 1 次）✓ |

harness 灵敏度对照（同一 harness 跑 p21/dataroot efc4bfb 基线，pre-W22）：create 被调 **2 次**（C2 建项目登记 1 次 + C3 workspaceOf 登记 1 次），且 C3 旧路径报 workspace.setTitle is not a function——证明 mock 真能捕捉 create 调用，p22 的 0 不是假阴性。差异 = 2443584 单一 commit 所致（delta 2 文件 +7/−68，与 t213/t214 口径一致）。

## 2. 其它 registry 用途未动（静态复核）

git grep workspaceRegistry p22/detach（code-only）命中与 t214 review 完全一致：

- 保留：助理.js:136 archiveSession（助理归档）、index.js:4534 registry.list（项目们）、新项目.js:171-193 删除项目流程（list/delete/回滚 create）；C5 实测 list 通道仍接线。
- 移除：项目分组.js 整体 no-op（文件头注 W22 + 恢复指引）；index.js:4933-4934 项目信息 只留注释；index.js:5212 workspaceOf → undefined。

## 3. 观察（low，不阻塞，沿用 review）

- O1 我方 要=目录/项目根们 同源 registry 收窄：C5 返回 项目们:[]（registry 无登记，预期行为；主链路 viewer/canvas 不消费，平台 fan-out 有 SSE+轮询兜底）。
- O2 节点会话自动标题停用（计划项①整体停用，外观层）。
- O3 部署现场未同步 + 已登记测试项目 workspace 待队长清理；a45adb8/2443584 均未合回 master。

## 4. 结论

**PASS**。mock apply 后 create 零调用（含建项目/改名两条原 create 路径，且有 pre-W22 基线 create=2 的差分证据）；项目列表仍从 项目存储（/blueprint-view/api/projects 走 rootA 扫描）；其它 registry 用途（助理 archive/项目们 list/删除回滚）未动且接线可达。与 t213 声明及 t214 review 三方一致。