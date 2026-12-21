# P3·L 蓝图切换下拉机械验证（p3-switcher-verify，t65）

- 执行：t65（writer-ds，2026-12-21 23:28）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p3-switcher`，分支 `p3/switcher`；验证前尖=`5be8473`（t61 review 档；代码 `8106380` t57；基线 `43b8598`=v35）。
- 范围：**机械验证（不改代码）**——node --check ×2、viewer 内联编译、文件所有权、设计 L1–L8 静态对位、资源纪律/契约 grep + 临时 node 断言 23 项。实机 UIA 盲验留合并部署后。

## 0. 结论一页

**PASS（机械面全过）**：`node --check assets/viewer-switcher.js` ×2 exit 0；viewer 内联脚本 2 块（5478 / 66933 字符）node --check 全 exit 0；分支仅纯新增 4 文件（实现 1 + 设计 + review + 本档），viewer.html/index.js/client.js/既有 assets 零 diff（blob hash 逐一同 master）；设计 L1–L8 逐条有代码/契约对位，无静态不符；资源纪律 0 定时器/0 EventSource/0 WebSocket/0 MutationObserver，fetch 恰 3（2 GET + 1 postJson 定义），写载荷逐字段对上设计/上游 live 契约；23 项静态断言全 PASS。

**边界**：机械面 PASS ≠ 实机通过。L1–L8 的运行态（UIA、真实 change→selectProject 链、dialog.showModal、改/删/继承的真实 HTTP 响应）本轮未跑，留合并部署后按设计 §4 盲验。未发任何业务请求，未动项目/测试现场。

## 1. 语法与编译（Node v24.20.0）

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-switcher.js` ×2（31,373 B / 572 行；SHA-256 `2E9C1724…F1BB3D`） | exit 0 ×2 |
| viewer.html 内联脚本（仅 `<script>` 无 `src`）抽取后 node --check | 2 块：5478 字符 exit 0；66933 字符 exit 0；**OK:2** |
| 挂载点 | viewer.html:112 `<script defer src="/blueprint-view/assets/viewer-switcher.js" onerror="/* P3 模块未合并：静默 */">` 为 v35 既有行，未改 |
| 内联编译法 | 临时 Node 脚本正则抽 `<script>` 块写 temp 文件 → `node --check`（未入仓） |

## 2. 文件所有权（验证前 `git diff --name-status 43b8598...5be8473`）

```text
A  assets/viewer-switcher.js        (t57 8106380)
A  docs/p3-switcher-design.md      (t53 983f137)
A  docs/p3-switcher-review.md      (t61 5be8473)
A  docs/p3-switcher-verify.md      (t65 本档，本轮只加此文件)
```

- merge-base=`43b85985f9e686f3a9c0d30e367f42c48c930df3`（v35）。**纯新增，无修改任何既有文件**。
- 共享文件 blob 逐一同 master：`viewer.html`=`6edc547ae0956deb88f0a0aa21d6e7f2d8ecaddd`；`index.js`=`6d4c4d4f74585b9b6c7a94308a6c9df1a9520c53`；`client.js`=`222f98c2d6770c17cc09fe89db83b9c1e8e54d3d`；`package.json` diff 空。`git diff --name-status 43b8598 HEAD -- assets` 只有 `A assets/viewer-switcher.js`。
- 工作树验证前 clean（`git status --short` 空）；本轮结束只 commit 本报告。
- id 冲突：viewer.html 全文件 `bpv-switcher|BpvSwitcher|viewer-switcher.js` 只在 :112 挂载行命中；`bpv-switcher` 在 assets 其它文件 0 命中（仅 viewer-switcher.js 自身 53 处）。

## 3. 设计 L1–L8 机械对位（预注册口径，静态可证；行号=assets/viewer-switcher.js）

| # | 判据 | 静态证据（代码路径） | 机械判定 |
|---|---|---|---|
| **L1** | 入口出现 + 开下拉 | :481-490 建 `button#bpv-switcher-entry`（文本「项目列表」）插在 #proj 之后（:488 header.insertBefore(btn, proj.nextSibling)）；:484 click 开/关；:441-478 `开()` 建 `div.bpv-switcher[role=dialog]` = 搜索框 :446-449 + `ul.bpv-switcher-list` :450-453 + 底栏（＋从零开始 / ＋继承项目）:454-461，append body :462-463；:493-505 点外/Esc 收起。 | ✓ |
| **L2** | 搜索过滤 | :413-416 `rows.filter`（q 小写，`name + '\n' + path + '\n' + desc` 的 indexOf）；:465 `input` 事件→searchTerm→画行们；:466-473 Enter（IME 守卫 :467）→ `overlay.querySelector('.bpv-switcher-row-main').click()`（首项）；无匹配/空列表 :417-422 文案。 | ✓ |
| **L3** | 行内容 | :185-201 主钮：`i.bpv-switcher-dot`（running 加 ` run`）→ name span → path span → updated!=null 时 date span；:202-216 `造行` 在 path===host.getProject() 时 `data-current=1`；CSS :536-538 `.bpv-switcher-dot.run` 绿、:541-543 path/date 样式。 | ✓ |
| **L4** | 切项目 | :173-182 `切项目(key)`：`proj.value=key` → `String(proj.value)!==key` 则 warn 返回 → `proj.dispatchEvent(new Event('change'))` → :180 关() → :181 status；viewer.html:717 既有 change 监听 → `selectProject` :593-600（saveLastProject/ensureStream/loadTree）。未直接调 loadTree。 | ✓ 静态（实链留盲验） |
| **L5** | 重命名 | :220-240 行菜单「重命名」→ :243-290 行内 input（maxLength 60，:252 focus/select）；:284-289 Enter/blur commit、Esc cancel、IME 守卫；:268 `postJson('/studio/api/project-name', { 项目: 项.path, name: newName })`；成功 :270-276 改 项.name → :273 `同步改名`（:143-149 改 #proj 该 option textContent）→ :276 取项目们；失败 :277-280 原文提示 + input 保留可重试。 | ✓ |
| **L6** | 删除 | :293-319 自建 dialog：标题「删除「名」？」:300 + 说明 :302（「将先停止这个项目的执行，再把整个项目文件夹移入系统回收站。历史对话保留。」）+ 路径 :305 + [取消][移入回收站] :307-313；:320-331 `执行删除`：:322-324 `postJson('/studio/api/rpc', { method:'project.trash', payload:{ projectPath: 项.path, requestId: uuid() } })`；:326 `value.trashed===true` 才算成（否 :327 原文报错不假成功）；成功 :329 `同步删项`（:150-161 remove option；wasCurrent 时 select 0 + dispatch change，或 value=''）→ :330 取项目们。 | ✓ |
| **L7** | 继承项目 | :334-373 dialog 文本输入路径（:346 单反斜杠示例经 JS 转义正确）；:354-360 trim → 空拦「要写路径」→ 禁用按钮→关 dialog→执行继承；:376 `postJson('/studio/api/project/open-folder', { 路径: path })`；成功 :378-381 取路径名 → `同步加项`（:162-170 新 option append #proj）；:385 取项目们刷新；:387-396 兼容 value/data 的 项目/路径/path 与 名字/name。 | ✓ |
| **L8** | 破坏面回归 | 共享文件 diff 空、blob 同 master；模块 getElementById 只调用 `proj` / `create` / 自家 `bpv-switcher.css`（:145/152/164/175/485/401/510），另只 querySelector(`header`) :486 与自家 overlay/li 选择器；从不碰 #addnode/#say/#setmodel/#inbox；从零开始只转发 #create click :399-404；BpvHost 仅读 getProject/status（:26-30、:205、:474）；未改 #proj 的 option 值，改名只改 textContent。 | ✓ 静态（实机回归留盲验） |

**判读说明**：L1–L8 的「✓」= 该判据要求的代码路径、契约字段与挂载点静态逐项对位；运行态 PASS/FAIL 不在本机械档结论里。

### 3.1 临时静态断言（Node 脚本，未入仓；23/23 PASS，exit 0）

- F1 无 setInterval/setTimeout/rAF/EventSource/WebSocket/MutationObserver/IntersectionObserver（剥注释 0 命中）；F2 无 innerHTML/outerHTML/insertAdjacentHTML/document.write；F3 无 localStorage/sessionStorage/eval/new Function；F4 `fetch(` =3（:67 postJson、:80 history、:108 fallback）；F5 `postJson(` =4（定义 :65 + 3 调用）。
- A1–A5 剥注释后五个 URL 各恰 1：`/studio/api/history?`(:80)、`/blueprint-view/api/projects?fresh=1`(:108)、`/studio/api/project-name`(:268)、`/studio/api/rpc`(:322)、`/studio/api/project/open-folder`(:376)。
- C1 改名 body `{ 项目: 项.path, name: newName }`；C2 删除 `method:'project.trash', payload:{ projectPath: 项.path, requestId: uuid() }`；C3 `value.trashed === true` 判据；C4 继承 `{ 路径: path }`；C5 全文无 `projectSessionId`（与 review L3-1 口径一致）。
- S1 `proj.value=key` + `dispatchEvent(new Event('change'))`；S2 `data-current`；S3 running→`' run'` dot 类；S4 搜索字段 name/path/desc；S5 Enter 取 `.bpv-switcher-row-main` 首项；S6 `if (window.BpvSwitcher) return;` 早期幂等；S7 全文无 平台操作/loadTree；S8 getElementById 名集合= `{proj, create, bpv-switcher.css}`。

## 4. 资源纪律明细（剥注释 28,133 B 代码口径）

- 定时器/连接/观察者：**0**（raw grep 仅 1 命中=头注释第 20 行自述「零 EventSource/零轮询/零 MutationObserver」）。
- 网络：fetch 恰 3（POST 经 postJson 1 + GET history 1 + GET 降级 1）；无其它网络入口；postJson 仅 project-name/rpc/open-folder 三处（:268/:322/:376）；GET 均 credentials same-origin（history 还带 no-store）。
- 监听：addEventListener 共 20 处；**页面级 2** = document click（capture，:493，点外/菜单收起）+ document keydown（:501，Esc）；其余 18 都在模块现建元素上（btn/行主钮/more/菜单项/改名 input keydown+blur/各 dialog 钮/close/两个底栏钮/搜索 input+keydown/入口钮）。
- 清理：overlay 关=remove → `overlay=null`（:428-431）；menu 关=remove（:219）；两个 dialog `close` 监听 `{once:true}` 自删（:316、:369）；改名用 replaceChild（:250/:255）替换、more 显隐（:251），不改页面结构。
- XSS 红线：剥注释 `innerHTML|outerHTML|insertAdjacentHTML|document.write` 0 命中；server 字串一律 `.textContent`（如 :190 name、:192 path、:196 date、:300 标题、:305 路径）/`option.textContent`(:147/:167)/`input.value`(:249)/`title=`(:198/:209) 赋值。
- 样式令牌：注入 CSS 用到 14 个 `--at-*`（accent-border/accent-soft/border-glass/border-subtle/ease/font-mono/pill-error-bg/radius-card/radius-sm/shadow-card/surface-card/surface-recessed/surface-soft/surface-strong），与 viewer.html 的 `--at-*` 定义集合对账**无未定义**；样式 `<style id="bpv-switcher.css">` 幂等（:510）。
- 带出 review 的 2 条 LOW（非阻塞，不新增）：L3-1 删除 payload 省 projectSessionId（server 只消费 projectPath+requestId，review 已证安全；本轮 grep 确认全文 0 命中）；L3-2 文件头作者署名「reviewer-ds3, t57」为注释观感（:1），可不动。

## 5. 未验边界（如实）

- 本轮**零代码改动**（唯一产物=本报告）。未调 UIA / 未跑浏览器 / 未发任何 HTTP 请求；未动项目、回收站、模板、模板草稿或文件系统项目文件。
- 未做的运行态验证（留合并部署后设计 §4 盲验）：L1 入口/overlay 真实渲染与可点；L2 输入过滤与 Enter 真实切项目；L3 状态点/日期/当前高亮真实视觉；L4 #proj change→selectProject→画布换树；L5 改名真实 200 与行/#proj 更新、blur 竞态；L6 dialog 打开/确认/取消与真实 trash 响应 value.trashed；L7 open-folder 真实响应与行加入；L8 既有 #proj/新建项目/加节点/对节点说 的实机回归。
- `node --check` 只证语法；本环境无 jsdom/happy-dom（未装，不安装），本轮没有 vm DOM 冒烟；静态契约断言（§3.1）+ 逐行对位（§3）是本轮证据范围。
- 若实机盲验出现失败，按设计 §4 的 L1–L8 口径在原盲验档如实记，不改本档判据。

## 6. 判定

**PASS——p3/switcher @ `5be8473`（代码 `8106380` + review `5be8473`）机械验证全过：t61 review PASS + 本机械 PASS 双门齐，可进合并流程；实机 UIA 盲验（设计 §4 L1–L8）留合并部署后。** 零 BLOCKER/HIGH/MEDIUM；仅带出 review 的 2 条 LOW 非阻塞观察。
