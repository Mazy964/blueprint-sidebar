// Blueprint 侧栏入口 —— 服务端（B2-lite 加固版 v23）。
// 挂 /blueprint-view 前缀路由：
//   /             → viewer.html（桩加载 canvas 包驱动 MirrorRender 的只读画布页）
//   /canvas.js    → canvas 包 client.js 的服务副本（一行手术：把闭包里的 台树、排台树 暴露到 window.__BpView）
//   /api/projects → 扫描 Blueprint 项目存储 roots 列出项目（?fresh=1 绕读缓存）
// 数据接口照用 blueprint-studio 已挂的 /bp-studio/api/*（同源带鉴权）。
// v19 加固（对照 blueprint-b2lite-audit.md；架构基线 blueprint-b2lite-mandate.md，逻辑链不动）：
//   A1 canvas 包解析挪进请求路径：失败不缓存、装好后自动恢复（成功仍缓存，省掉每请求 require.resolve）
//   A2 项目扫描改 fs/promises 全异步 + 短 TTL 缓存：不再阻塞本 server 上承载的 SSE 长连接
//   A3 项目存储读取失败回 { ok:false, message }（对齐 studio 语义）并写宿主日志
//   A4 404/500 响应补 Cache-Control:no-store；500 同时落宿主日志
//   A6 删除 junction 场景下会指向错误目录的 URL 回退，解析失败显式报错（W18 后 canvas 改 vendor 相对路径）
//   A7 路由匹配不再 decodeURIComponent（已知路由全 ASCII，杜绝 %2F 解码成段混淆）
// v20/v21（12-21 队长热修）：/api/projects 增 ?fresh=1（绕读缓存、成功仍写回刷新时间戳、错误不缓存）；
//   hasDb 探测改 join(path,'系统文档','信息.db')（与 studio 文档夹名/名册文件名口径一致）。
// v22（12-21 writer，对照 blueprint-b2lite-review-1221.md）：逻辑零改动——viewer 恒带 fresh
//   消费该参数（F1 接线）；TTL 缓存保留：读路径暂无调用方，但 fresh 写回仍刷新它，
//   单对象有界无害，为将来非 fresh 消费者留门（review §8 二选一取『保留』，已报队长）。
// v23（12-21 writer-b，mod/ops2 模块化并行，t7）：加 /blueprint-view/assets/ 前缀静态路由——
//   按扩展名 Content-Type 白名单服务本插件目录 assets\ 下文件（viewer-ops2.js 等页内模块），
//   响应一律 Cache-Control:no-store（与既有路由一致）。安全面：沿用 A7 不 decode、只认字面量
//   ASCII 路由；段级白名单字符（禁 . / .. 段与反斜杠）；未知扩展名一律 404；stat 非 regular
//   file 404（不提供目录列举）。既有路由/手术/缓存逻辑零改动（架构红线保持不动）。
// 架构红线（保持不动）：prefix 挂载方式、手术锚点唯一性校验、canvas 包本体只读
//   （手术只发生在内存副本、永不落盘）、bundleCache 生命周期=插件生命周期
//   （canvas 包升级后重启 DSH 生效——设计取舍而非 bug，见审计 A5 注记）。
// W18（12-22）：独立化——canvas 改读 vendor 相对路径；apply 里先自挂 vendored studio（/bp-studio），
//   不再 require.resolve 已安装的上游包；inject 合并 studio 的 4 项。
import { appendFileSync } from 'node:fs'
import { readFile, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { apply as studioApply, inject as studioInject } from './vendor/node_modules/@wbohui123/blueprint-studio/src/index.js'
import { apply as presetApply, inject as presetInject } from './vendor/node_modules/@wbohui123/blueprint/register-preset.mjs'

export const name = 'blueprint-sidebar-entry'
export const inject = [...new Set(['webServer', ...studioInject, ...presetInject])]

// W18·独立化：canvas 读随仓 vendor 快照（不再 require.resolve 已安装的 @wbohui123 包）。
const canvasClientPath = fileURLToPath(new URL('./vendor/node_modules/@wbohui123/blueprint-canvas/client.js', import.meta.url))

// 手术后的内存副本：插件生命周期内常驻（见文件头『架构红线』注记）。
let bundleCache = null

function log(logger, message) {
  try { if (logger && typeof logger.warn === 'function') logger.warn('blueprint-view: ' + message) } catch { }
}

function json(res, value) {
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(value))
}

function plain(res, code, message) {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(message)
}

// A2：项目列表全异步 + 8s TTL 缓存（成功才缓存；失败下个请求立即重试）。
const PROJECTS_TTL_MS = 8000
let projectsCache = null // { at, value }

/** 项目列表：读 项目存储.json 的 roots，扫各 root 下的目录。 */
async function projectList(logger, { fresh = false } = {}) {
  if (!fresh && projectsCache && Date.now() - projectsCache.at < PROJECTS_TTL_MS) return projectsCache.value
  const home = process.env.DSH_HOME || join(homedir(), '.dsh')
  const store = join(home, 'blueprint', '项目存储.json')
  let roots = []
  let problem = null
  try {
    const value = JSON.parse(await readFile(store, 'utf8'))
    roots = Array.isArray(value.roots) ? value.roots : []
  } catch (error) {
    // A3：坏存储不再静默当空列表——回 ok:false + 原因，让 UI 能区分『空』与『错』
    problem = '项目存储.json 读取失败：' + ((error && error.message) || String(error))
    log(logger, problem)
  }
  // 逐 root 并行扫描；Promise.all 保 root 顺序，flat 展平后与同步版输出顺序一致。
  const perRoot = await Promise.all(
    (roots || []).filter(root => root && typeof root === 'string').map(async root => {
      const found = []
      try {
        const entries = await readdir(root, { withFileTypes: true })
        for (const entry of entries) {
          if (!entry.isDirectory()) continue
          const path = join(root, entry.name)
          let hasDb = false
          try { await stat(join(path, '系统文档', '信息.db')); hasDb = true } catch { }
          found.push({ name: entry.name, path, hasDb })
        }
      } catch { /* 单个 root 不可读：跳过该 root，不影响其余 root */ }
      return found
    }))
  if (problem) return { ok: false, message: problem, roots, projects: [] }
  const value = { ok: true, roots, projects: perRoot.flat() }
  projectsCache = { at: Date.now(), value }
  return value
}

export function apply(ctx) {
  /* W18：studio 后端由 vendored 快照自挂；W20：挂 /bp-studio，与上游同名旧前缀分离，互不冲突。 */
  let studioDispose = null
  const __dbg = (m) => { try { appendFileSync(join(homedir(), '.dsh', 'bpv-studio-debug.log'), new Date().toISOString() + ' ' + m + '\n') } catch {} }
  try { studioDispose = studioApply(ctx, { mount: '/bp-studio' }); __dbg('studioApply OK; dispose=' + typeof studioDispose) } catch (e) { log(ctx.logger, 'studio 挂载失败：' + (e && e.message)); __dbg('studioApply THREW: ' + String(e && e.stack || e)) }
  /* W19：vendored blueprint preset 注册（agentPresets.register；async → .catch 记 log，不阻断 /blueprint-view）。 */
  try {
    Promise.resolve(presetApply(ctx)).catch(e => log(ctx.logger, 'preset 注册失败：' + (e && e.message)))
  } catch (e) { log(ctx.logger, 'preset 注册失败：' + (e && e.message)) }
  const mount = '/blueprint-view'

  // W18：canvas 已 vendored（读固定路径；成功结果仍常驻 bundleCache）。
  async function canvasBundle() {
    if (bundleCache !== null) return bundleCache
    let body = await readFile(canvasClientPath, 'utf8')
    const anchor = 'function 连线分组(nodes, 线们) {'
    const first = body.indexOf(anchor)
    if (first < 0 || body.indexOf(anchor, first + 1) >= 0) {
      throw new Error('canvas 包结构变化：手术锚点（连线分组）缺失或不唯一')
    }
    // 只读源文件 + 内存字符串替换（replace 只替换首次出现，与上面的唯一性校验自洽）：
    // canvas 包本体永不落盘改动（硬约束③），升级覆盖风险为零。
    // W11·F2：typeof 兜底——上游改名/改 const 时 window.__BpView 仍能建立，viewer 台树可用() 判 function 回落自动排版
    body = body.replace(anchor, "window.__BpView = { 台树: typeof 台树 === 'function' ? 台树 : undefined, 排台树: typeof 排台树 === 'function' ? 排台树 : undefined }; " + anchor) /* v32：+ 排台树（宿主排布 → 是台树=true → 状态词可见） */
    bundleCache = body
    return body
  }

  const viewerPath = fileURLToPath(new URL('./viewer.html', import.meta.url))
  // v23：assets\ 静态文件目录（与 viewer.html 同由 import.meta.url 定位——junction 链下解析
  // 到与本插件 index.js 同目录的 assets，部署与 worktree 两边一致，零新增解析层）。
  const assetsDir = fileURLToPath(new URL('./assets', import.meta.url))

  // v23：扩展名 → Content-Type 白名单（charset 只给文本类）；表外扩展名一律 404。
  const ASSETS_TYPES = {
    '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.map': 'application/json; charset=utf-8', '.svg': 'image/svg+xml; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon'
  }

  // v23：/assets/<相对路径> → { name, type } | null（不合法即 null→404）。
  // 段级白名单：禁空段/./..、禁反斜杠、首字符必须字母数字（防穿越与控制字符；配合
  // A7 不 decode，URL 里出现 %2E 之类也不会被还原成段）。
  function safeAssetRel(rel) {
    const rest = rel.slice('/assets/'.length)
    if (!rest || rest.startsWith('/') || rest.includes('\\')) return null
    const segs = rest.split('/')
    for (const seg of segs) {
      if (!seg || seg === '.' || seg === '..') return null
      if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(seg)) return null
    }
    const dot = rest.lastIndexOf('.')
    if (dot < 0) return null
    const type = ASSETS_TYPES[rest.slice(dot).toLowerCase()]
    return type ? { name: rest, type } : null
  }

  const dispose = ctx.webServer.register({
    kind: 'prefix',
    path: mount,
    handler: async (req, res) => {
      const url = new URL(req.url ?? '/', 'http://localhost')
      // A7：不做 decode——本服务只认字面量 ASCII 路由，%2F 解码只会制造段混淆。
      const rel = url.pathname.slice(mount.length)
      try {
        if (rel === '' || rel === '/') {
          const html = await readFile(viewerPath, 'utf8')
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
          res.end(req.method === 'HEAD' ? undefined : html)
          return
        }
        if (rel === '/canvas.js') {
          const body = await canvasBundle()
          res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
          res.end(req.method === 'HEAD' ? undefined : body)
          return
        }
        if (rel === '/api/projects') {
          if (req.method === 'HEAD') { /* W11·F8：三路由 HEAD 统一只回 header（对齐 assets 特判） */
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
            res.end()
            return
          }
          json(res, await projectList(ctx.logger, { fresh: url.searchParams.get('fresh') === '1' }))
          return
        }
        // v23：/blueprint-view/assets/<文件> —— 页内模块静态路由（viewer-ops2.js 等）。
        // 只服务 assets 目录下的 regular file，no-store；非法路径/未知扩展/不存在一律 404。
        if (rel.startsWith('/assets/')) {
          const asset = safeAssetRel(rel)
          if (asset) {
            const file = join(assetsDir, asset.name)
            let info = null
            try { info = await stat(file) } catch { }
            if (info && info.isFile()) {
              const body = await readFile(file)
              res.writeHead(200, { 'Content-Type': asset.type, 'Cache-Control': 'no-store' })
              res.end(req.method === 'HEAD' ? undefined : body)
              return
            }
          }
          plain(res, 404, 'not found')
          return
        }
        plain(res, 404, 'not found')
      } catch (error) {
        const message = (error && error.message) || String(error)
        log(ctx.logger, 'HTTP 500 ' + message)
        if (!res.headersSent) plain(res, 500, 'blueprint-view 错误：' + message)
        else { try { res.end() } catch { } }
      }
    }
  })

  return () => {
    try { dispose() } catch { }
    try { studioDispose && studioDispose() } catch { }
  }
}