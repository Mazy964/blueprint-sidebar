# P4 LOW 顺修批（t68，2026-12-21 writer-ds）

- 分支/worktree：`p4/lows` · `C:\M_Date\ForFun\Blueprint-Sidebar-p4-lows`；基线 master `b0e52d6`。
- 范围：只改 3 个既有 assets 模块（viewer-inbox.js / viewer-addplus.js / viewer-files.js）+ 本记录；未动 viewer.html/index.js/client.js/其它模块/package.json。
- 逐条依据：docs/p2-inbox-review.md §6 I-L1；docs/p2-addplus-review.md §6 J-L1、J-L2；docs/p2-files-review.md §6 LOW-1、LOW-2（原文）。每处代码旁有 `（t68 顺修）` + finding 号注释。

## 逐条改法 + 最终行号（行号=本分支修后文件）

### 1) I-L1 — viewer-inbox.js :92-93（签名补 卡.offsetHeight）

- 原：`var 签 = JSON.stringify([件们, 管.编号, 卡.offsetLeft, 卡.offsetTop, 卡.offsetWidth]);`（缺 offsetHeight，锚卡变高而内容/左上宽不变 → 签同 → 不重画 → 坞 top 落旧卡底）。
- 改：`:92` 加注释（I-L1）；`:93` 签名数组变 `[件们, 管.编号, 卡.offsetLeft, 卡.offsetTop, 卡.offsetWidth, 卡.offsetHeight]`。
- 效果：锚卡高度变（如缩略二行）→ 签变→进重画→按 `卡.offsetTop + 卡.offsetHeight`（:101）重定位坞。其余逻辑不动。

### 2) J-L1 — viewer-addplus.js :257-263（空钮 innerHTML → createElement+textContent）

- 原：`:257` `空钮.innerHTML = '<i>＋</i><span>加第一个节点</span>';`（常量串、无插值；偏离全 textContent 纪律）。
- 改：`:257` 注释（J-L1）；`:258-263` `var 空I = document.createElement('i')` + `textContent='＋'`；`var 空字 = document.createElement('span')` + `textContent='加第一个节点'`；按原序 `空钮.appendChild(空I); 空钮.appendChild(空字);`。
- 效果：DOM 结构 `<button id=bpv-empty-add><i>＋</i><span>加第一个节点</span></button>` 与旧 innerHTML 同（同元素/同顺序/同文本），CSS `.bpv-empty-add>i` 等照常命中；剥注释 grep innerHTML 0 命中。

### 3) J-L2 — viewer-addplus.js :281、:285-294（pagehide once 收场）

- 原：无 pagehide 收场——观察器不 disconnect、钮不摘（B5 纪律缺失，照 planreview 收场同款）。
- 改：
  - `:281` 初始化里 `window.addEventListener('pagehide', 收场, { once: true });`（紧跟既有 bpv-frame 监听之后）。
  - `:285` 注释（J-L2）；`:286-294` `function 收场()`：`观察器.disconnect()`（:287）+ `观察器 = null`（:288）；`根钮.remove()`（:289）、`空钮.remove()`（:290）；`for (var k in 卡钮们) 卡钮们[k].remove()`（:291）；`卡钮们 = {}`（:292）；`根钮 = null; 空钮 = null;`（:293）。
- 效果：pagehide 触发一次后 observer 断、三类加号钮摘除、引用清空；不新增定时器/连接，未改任何既有逻辑。

### 4) F-LOW-1 — viewer-files.js :369、:393（预览释放(false) 挪到网格清空后）

- 原：`:365`（旧行号）`预览释放(false); 撤链接();` 在 fetch 前调用——旧网格卡还在 DOM（isConnected），`预览释放(false)` 的 `!node.isConnected` 判定全不中，上一代 entries 滞留。
- 改：`:369` 只留 `撤链接();`（附 F-LOW-1 注释，注明释放挪后）；`:392` 原 `while (els.网格.firstChild) ...` 清网格 → `:393` `预览释放(false);`（附注释）→ `:394-396` 再 append 新卡。
- 未动：`revision`/`controller.abort()`/`rev !== revision` 等竞态守卫、fetch 参数与状态码分支（diff 对照：读流程只改 :369 与 :393 两行，其余零改动）。

### 5) F-LOW-2 — viewer-files.js :245-253（url 类卡隐藏「定位」钮）

- 原：`造卡` 对每张卡都 `钮.appendChild(开); 钮.appendChild(位);`，url 类卡也有「定位」→ POST artifact-reveal 拿 undefined path 报错。
- 改：`:245` 注释（F-LOW-2）；`:246` `钮.appendChild(开)` 无条件；`:247-253` `if (!item.url) { ... 造「定位」钮 ... 钮.appendChild(位); }`。
- 效果：`item.url` 非空的卡只渲染「打开」（点按走既有 打开(item)→window.open，:215）；非 url 卡「打开」+「定位」照旧。

## 验证

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-inbox.js` / `viewer-addplus.js` / `viewer-files.js`（各一次；修后复跑） | exit 0 ×3 |
| `git diff --name-only` | 仅 3 个 assets 文件（本记录另计） |
| 临时静态断言（Node 脚本，15/15 PASS，exit 0） | I-L1 签名带 offsetHeight；J-L1 无 innerHTML sink+createElement/textContent 同构；J-L2 pagehide 收场 once/disconnect/摘三类钮/清空引用；F-LOW-1 读函数唯一 预览释放(false) 且位于清网格后、新卡 append 前；F-LOW-2 `定位` 在 `if (!item.url)` 内、`打开` 无条件追加 |
| 未做 | 未跑浏览器/UIA/网络真实回归（机械顺修批；实机留验证轮）；未改测试项目/现场 |

## 文件改动（3 资产 + 本记录）

- `assets/viewer-inbox.js`：+2/-1
- `assets/viewer-addplus.js`：+19/-1
- `assets/viewer-files.js`：+11/-6
- `docs/lows-fix.md`：新增（本记录）
