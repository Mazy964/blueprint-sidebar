/**
 * 节点眼前看到什么（11-22 自由蓝图，工单 2.3）。只算、只拼字，不叫模型、不碰 dsh。
 * 用户：「我需要每个节点新建好了之后就知道自己全局分工以及自己的节点名称与位置，然后自己提取需要的东西自己工作就好了」；
 * 「下次开工就把新新的结构自动插入给他就行，不要做不优雅的事情」。
 *
 * 字在 `提示词/开场.md`，变量写 `{名字}`。
 * - `开场段(根, 编号)`：节点身份、当前位置、任务和项目背景。
 * - `准备节点关系(根, 编号)`：给当前会话准备最新的局部关系，由发送方确认已送。
 * - `开工话()`、`继续话()`：用户点开始，这个节点没跑过送【开工】，跑过、停着送【继续】。
 * - `分工确认了话(根, 号)`：用户确认了一份分工方案，宿主把【分工确认了】送给提的那个节点，`{清单}` 是新节点每个一行（段二）。
 * - `用户回了话(根, 号)`：用户在收件箱里回了一件，宿主把【用户回了】送给那个节点，`{问}` 是它放的、`{回}` 是用户回的（段二 2.6）。
 * 别的块（总纲、专家的卡）由宿主照插件的 start 钩子拼在后面。
 */
import { 跑它的 } from './内核/节点.js'
import { dirname, join, resolve } from 'node:path'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { 开信息库, 根Of库, 项目信息, 记项目信息 } from './内核/库.js'
import { 节点Of, 连线们, 并行母组成员, 直接母节点们, 类型名, 节点叫法, 现在的会话 } from './内核/节点.js'
import { 分支上下文 } from './内核/分支上下文.js'
import { 分工表文字, 节点文件, 节点文件相对 } from './内核/分工表.js'
import { 快照夹 } from './快照.js'
import { 方案Of } from './内核/方案.js'
import { 收件Of } from './内核/收件.js'
import { 节选 } from './页.js'
import { 流水文件Of } from './记忆/流水.js'
import { 读项目记忆, 记忆目录 } from './记忆/梦.js'
import { 专家们 } from '../../blueprint-host/src/专家.js'
import { 大师Of } from '../../blueprint-host/src/大师.js'

export { 类型名 }
const 段 = 名 => 节选('开场.md', 名)
/** 把 `{名字}` 换成值；没给的原样留着。 */
export const 填 = (文, 值们) => String(文).replace(/\{([^{}\s]+)\}/g, (全, 名) => (Object.hasOwn(值们, 名) ? String(值们[名] ?? '') : 全))

const 号名 = 节 => `${节.编号}「${节.名字}」`
/** 【开场】里的 {类型}（模板写"{类型}节点"）：不带"节点"两个字；agent、它那一类的名字（plan、Blender 建模……）、Codex、Claude Code（11-30 起不再写 expert（大师名））。 */
export const 类型叫法 = 节 => 节点叫法(节)

/** 分工确认里的挂接说明只写直接母节点。 */
function 接在谁后面(库, 节) {
  const 母们 = 直接母节点们(库, 节)
  return 母们.length ? `接在 ${母们.map(号名).join('、')}后面` : '在最上面一排'
}
export function 位置Of(库, 节) {
  const { 编号 } = 节
  const 上游 = [], 下游 = []
  for (const { 从, 到 } of 连线们(库, 编号)) {
    if (到 === 编号) 上游.push(节点Of(库, 从))
    if (从 === 编号) 下游.push(节点Of(库, 到))
  }
  const 并行 = 并行母组成员(库, 编号).filter(n => n.编号 !== 编号)
  const 名单 = 们 => 们.sort((a, b) => a.编号.localeCompare(b.编号, 'en', { numeric: true }))
    .map(n => `${n.编号}「${n.名字.replace(/\s+/g, ' ')}」`).join('、') || '无'
  return [
    `当前节点 ${名单([节])}`,
    `直接上游 ${名单(上游)}`,
    `并行伙伴 ${名单(并行)}`,
    `直接下游 ${名单(下游)}`,
  ].join('\n')
}

const 拿 = (根, 编号) => { const 库 = 根 ? 开信息库(根) : null; return { 库, 节: 库 && 节点Of(库, 编号) } }

/** `.blueprint/系统.md` 在哪。 */
export const 系统说明文件Of = 根 => join(resolve(String(根)), '.blueprint', '系统.md')
/**
 * 写 `.blueprint/系统.md`（11-30，要求账记 48）：快照怎么退、原话在哪、别的几页的目录，照【系统说明】那段；开场只留一句指过来。没变不写，写不成不碍开场。
 */
export function 写系统说明(根, 目录 = 记忆目录(根)) {
  try {
    const 文 = 填(段('系统说明'), {
      快照: 填(段('快照'), { 快照夹: 快照夹(根) }),
      原话在哪: 填(段('原话在哪'), { 流水文件: 流水文件Of(根) }),
      记忆目录: 目录.length ? 填(段('记忆目录'), { 目录: 目录.map(页 => `- ${页.名}：${页.说}（${页.路径}）`).join('\n') }) : '还没有。',
    }).replace(/\n{3,}/g, '\n\n').trim() + '\n'
    const 路 = 系统说明文件Of(根)
    let 旧 = null
    try { 旧 = readFileSync(路, 'utf8') } catch {}
    if (旧 !== 文) { mkdirSync(dirname(路), { recursive: true }); writeFileSync(路, 文) }
  } catch {}
}

/**
 * 填好开场。发送方确认后才记录关系已读。
 */
export function 开场段(根, 编号, { 继承对话 = true } = {}) {
  const { 库, 节 } = 拿(根, 编号)
  if (!节) return ''
  const 项目记 = 读项目记忆(根), 目录 = 记忆目录(根)
  const 时间Of = 份 => { const d = new Date(份.时间); return Number.isNaN(d.getTime()) ? '' : `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
  写系统说明(根, 目录)
  const 分支 = 继承对话 ? 分支上下文(库, 节.编号, { 用于开场: true }) : null
  const 原话 = 分支?.话们.map(({ 谁, 文 }) => `${谁}\n${文.split('\n').map(行 => `> ${行}`).join('\n')}`).join('\n\n')
  const 外部 = 跑它的(节.类型) !== 'dsh'
  const 岗位页 = 外部 && 节.专家 ? 大师Of(节.专家)?.岗位页 : ''
  const 开场 = 段('开场')
  return 填(开场, {
    名字: 节.名字, 编号: 节.编号, 类型: 类型叫法(节), 位置: `【当前关系】\n${位置Of(库, 节)}`, 文件夹: resolve(String(根)),
    分工表: 开场.includes('{分工表}') ? 分工表文字(根) : '', 节点文件: 节点文件(根, 节.编号),
    项目记忆: 项目记 ? 填(段('项目记忆'), { 时间: 时间Of(项目记), 内容: 项目记.文 }) : '',
  }).replace(/\n{3,}/g, '\n\n').trim() + (外部 ? `\n\n${段('外部分工').trim()}` : '')
    + (岗位页 ? `\n\n## 岗位页\n\n${岗位页}` : '')
    + (节.类型 === 'codex' ? `\n\n${段('Codex出图').trim()}` : '')
    + (原话 ? `\n\n【继承的对话 · ${分支.母}】\n${原话}` : '')
}

/** 按节点的实际会话去重。确认时记下发出的那一份，即使等待期间图纸又变了。 */
export function 准备节点关系(根, 编号, { 开场 = '', 会话 } = {}) {
  const { 库, 节 } = 拿(根, 编号)
  if (!节 || 节.隐藏) return { 更新: '', 已送() {} }
  const 位置 = 位置Of(库, 节)
  const 键 = `节点已读关系:${节.编号}`
  const 已读 = 项目信息(库, 键)
  const 送往 = 会话 ?? 现在的会话(节)
  const 已有 = 开场 ? 开场.includes(位置) : 已读 === JSON.stringify([送往, 位置])
  let 更新 = ''
  if (!已有) {
    const 模板 = 段('结构变了')
    const 正文 = 填(模板, { 位置, 分工表: 模板.includes('{分工表}') ? 分工表文字(根) : '' })
    更新 = `【当前关系】\n${模板.includes('{位置}') ? 正文 : [正文, 位置].filter(Boolean).join('\n\n')}`
  }
  return {
    更新,
    已送(实际会话 = 送往) {
      if (!实际会话) return
      try {
        const 当前库 = 开信息库(根)
        const 当前节点 = 当前库 && 节点Of(当前库, 编号)
        if (!当前节点 || 当前节点.隐藏 || 现在的会话(当前节点) !== 实际会话) return
        const 值 = JSON.stringify([实际会话, 位置])
        const 最新已读 = 项目信息(当前库, 键)
        if (最新已读 === 已读 && 最新已读 !== 值) 记项目信息(当前库, 键, 值)
      } catch (e) {
        console.warn(`Blueprint: ${编号} 的关系已读没记下 —— ${e?.message || e}`)
      }
    },
  }
}

/** 兼容直接领取结构更新的调用。运行入口在消息送达后单独确认。 */
export function 结构变了话(根, 编号) {
  const { 更新, 已送 } = 准备节点关系(根, 编号)
  已送()
  return 更新
}

export const 开工话 = () => 段('开工')
export const 继续话 = () => 段('继续')

/**
 * 【分工确认了】填好：`{清单}` 每个新节点一行——编号名字、类型、接在谁后面、它的文件该写在哪。
 * 方案没确认、新节点都已经删了 → ''。
 */
export function 分工确认了话(根, 号) {
  const 库 = 根 ? 开信息库(根) : null
  const 方 = 库 && 方案Of(库, 号)
  if (!方 || 方.状态 !== '确认') return ''
  const 行们 = 方.节点们.map(项 => 方.结果?.[项.键] && 节点Of(库, 方.结果[项.键])).filter(Boolean).map(节 => {
    const 类 = 节点叫法(节)
    return `- ${号名(节)}：${类}，${接在谁后面(库, 节)}；它的文件写在 ${节点文件相对(节.编号, 根)}`
  })
  return 行们.length ? 填(段('分工确认了'), { 清单: 行们.join('\n') }) : ''
}

/** 【用户回了】填好：`{问}` 是它放进收件箱的，`{回}` 是用户回的。还没回 → ''。 */
export function 用户回了话(根, 号) {
  const 库 = 根 ? 开信息库(根) : null
  const 件 = 库 && 收件Of(库, 号)
  if (!件 || 件.状态 !== '回了') return ''
  return 填(段('用户回了'), { 问: 件.内容, 回: 件.回的话 ?? '' })
}

/**
 * 专家节点读它那位大师：卡上的岗位页和带的每份技能全文（`experts` 插件的 专家开场）。不是大师卡、是一份技能的名字，读那份技能。
 * 不是专家节点 → ''。
 */
export function 专家段(库, 节) {
  const 根 = 根Of库(库)
  if (!根 || 节?.类型 !== '专家' || !节.专家) return ''
  const 大 = 大师Of(节.专家)
  if (大) {
    const 技们 = 专家们(根)
    const 手艺 = 大.技能们.map(名 => { const 技 = 技们.get(名); return 技 ? `### 技能「${技.名}」\n\n${技.正文}` : `### 技能「${名}」\n\n这份技能现在找不到了。` })
    return [`## 你是大师「${大.名}」`, 大.岗位页, ...手艺].filter(Boolean).join('\n\n')
  }
  const 专 = 专家们(根).get(节.专家)
  return 专 ? `## 你是专家「${专.名}」：下面这份技能是你的手艺\n\n${专.正文}` : `你是专家「${节.专家}」，可这份技能现在找不到了。`
}

/** 给钩子看的节点：编号、类型（插件按类型装）。 */
export const 钩子节点 = 节 => 节 && { 编号: 节.编号, 类型: 节.类型 }
