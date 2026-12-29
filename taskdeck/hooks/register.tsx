import { atom, read, update } from 'claude-code'
import type { AgentInfo, EngineInterface, Register } from 'claude-code'

import type { Extra, Schedule, Task, TaskKind, TaskStatus, ToolSort } from '../types'
import type { Hat, Mood } from './live'
import { BUSY_MS, QUIET_MS } from './live'
import {
  CARD_P,
  CLAWD_H,
  CLAWD_W,
  clawdSvg,
  meterSvg,
  ORBIT_SIZE,
  orbitSvg,
  PULSE_H,
  PULSE_W,
  pulseSvg,
  spinnerSvg,
  SPIN_SIZE,
  STATUS_SIZE,
  statusSvg,
  timelineSvg,
  timelineWidth,
  timelineWindow,
} from './svg'
import type { Lane } from './svg'

const PANE = 'taskdeck'
const TITLE = 'Background jobs'
const CAP = 60

const tasks = atom({ plugin: 'taskdeck', key: 'tasks' } as const, [])
const announced = atom({ plugin: 'taskdeck', key: 'autoOpened' } as const, false)
const dismissed = atom({ plugin: 'taskdeck', key: 'dismissed' } as const, [])
const extra = atom({ plugin: 'taskdeck', key: 'extra' } as const, {})
const schedules = atom({ plugin: 'taskdeck', key: 'schedules' } as const, [])
const armed = atom({ plugin: 'taskdeck', key: 'armed' } as const, null)
const showAll = atom({ plugin: 'taskdeck', key: 'showAll' } as const, false)
const meters = atom({ plugin: 'taskdeck', key: 'meters' } as const, {})
/** The finished row that is open, showing its answer and details. */
const openDone = atom({ plugin: 'taskdeck', key: 'openDone' } as const, null)

/** How long after a change a meter still plays its grow animation. */
const ANIM_MS = 1500
/** The context bar on an agent card's second line. */
const SLIM_W = 40
const SLIM_H = 4

/** How far back the timeline reaches for finished jobs. */
const WINDOW_MS = 5 * 60_000
/** The live timeline's window as last drawn, so the next drawing can keep it
 * (see timelineWindow). Process memory is enough: a reload just picks afresh. */
let heldWindow: number | undefined
/** Which lanes the timeline drew last, and when they last changed. */
let drawnLanes = ''
let drawnAt = 0

const SCHEDULE_COLOR = '#f472b6'

// ---------------------------------------------------------------- palette

type Look = TaskKind | 'server'

const KIND_COLOR: Record<Look, string> = {
  agent: '#a78bfa',
  shell: '#2dd4bf',
  server: '#38bdf8',
  monitor: '#fbbf24',
}
const STATUS_COLOR: Partial<Record<TaskStatus, string>> = {
  completed: '#4ade80',
  failed: '#f87171',
  killed: '#9ca3af',
}
const KIND_LABEL: Record<Look, string> = {
  agent: 'Agent',
  shell: 'Shell',
  server: 'Server',
  monitor: 'Monitor',
}
const STATUS_LABEL: Record<TaskStatus, string> = {
  pending: 'starting',
  running: 'running',
  waiting: 'waiting',
  idle: 'idle',
  completed: 'done',
  failed: 'failed',
  killed: 'stopped',
}
/** A live status's word colour: waiting and resting read amber, starting dim. */
const LIVE_STATUS_COLOR: Partial<Record<TaskStatus, string>> = {
  waiting: '#fbbf24',
  idle: '#fbbf24',
}
const STATUS_GLYPH: Partial<Record<TaskStatus, string>> = {
  completed: '✓',
  failed: '✕',
  killed: '■',
}

// ---------------------------------------------------------------- helpers

export const isLive = (t: Pick<Task, 'status'>) =>
  t.status === 'running' || t.status === 'pending' || t.status === 'waiting' || t.status === 'idle'

const lookOf = (t: Task): Look => (t.kind === 'shell' && t.port !== undefined ? 'server' : t.kind)

/** The width and height an SVG of ours says it has. */
export const svgSize = (source: string): [number, number] => {
  const m = /^<svg[^>]*\swidth="([\d.]+)"\s+height="([\d.]+)"/.exec(source)
  return m ? [Number(m[1]), Number(m[2])] : [0, 0]
}

const colorOf = (t: Task) => (isLive(t) ? KIND_COLOR[lookOf(t)] : STATUS_COLOR[t.status] ?? '#9ca3af')

export const elapsed = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, '0')}s`
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`
}

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s)

// Terminal control out of a line before it is drawn: CSI and OSC sequences,
// other escapes, and every control character but tab.
// The 8-bit forms (C1: \x9b for CSI, \x9d for OSC) are stripped as the
// 7-bit ones are, sequence and all.
export const stripAnsi = (s: string) =>
  s
    .replace(/(?:\x1b\]|\x9d)[^\x07\x1b\x9c]*(?:\x07|\x1b\\|\x9c)?/g, '')
    .replace(/(?:\x1b\[|\x9b)[0-9;?]*[ -/]*[@-~]/g, '')
    .replace(/\x1b[@-_]/g, '')
    .replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, '')

/** Drops the `cd …&&` / `mkdir -p …&&` / `export …;` set-up a command opens with. */
export const essence = (command: string) =>
  command.replace(/^(?:\s*(?:cd|mkdir(?:\s+-p)?|export|source)\s+[^&;|]+(?:&&|;)\s*)+/, '').trim()

const PORT_IN_TEXT = /(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1?\]):(\d{2,5})/
const LOOKS_LIKE_SERVER = /\b(dev|serve|server|start|preview|http\.server|runserver|up)\b/
const CLIENT_ONLY = /^\s*(curl|wget|ssh|scp|git|open|psql|mysql|redis-cli)\b/

export const portFromCommand = (command: string): number | undefined => {
  const cmd = essence(command)
  if (CLIENT_ONLY.test(cmd)) return undefined
  const flag = /(?:--port[= ]|\bPORT=)(\d{2,5})\b/.exec(cmd)
  if (flag) return Number(flag[1])
  if (/\bhttp\.server\s+(\d{2,5})\b/.test(cmd)) return Number(/\bhttp\.server\s+(\d{2,5})\b/.exec(cmd)?.[1])
  if (LOOKS_LIKE_SERVER.test(cmd)) {
    const url = PORT_IN_TEXT.exec(cmd)
    if (url) return Number(url[1])
  }
  if (/\bvite\b(?!\s+build)/.test(cmd)) return 5173
  if (/\bnext\s+dev\b/.test(cmd)) return 3000
  if (/\bastro\s+dev\b/.test(cmd)) return 4321
  if (/\bhttp\.server\b/.test(cmd)) return 8000
  return undefined
}

/** A port a server announces in its output ("Local: http://localhost:5173"). */
export const portFromOutput = (text: string): number | undefined => {
  for (const line of stripAnsi(text).split(/\r?\n/)) {
    const words = line.replace(/https?:\/\/\S+|\b(?:localhost|127\.0\.0\.1|0\.0\.0\.0)\S*/g, '')
    if (!/\b(listen\w*|serving|ready|local|running|started|available)\b/i.test(words)) continue
    const m = PORT_IN_TEXT.exec(line)
    if (m) return Number(m[1])
  }
  return undefined
}

// Where Claude Code writes a background task's output, and nowhere else: a
// path named in a tool's text is read only when it is one of these.
const TASK_OUTPUT = /^\/(?:private\/)?tmp\/claude-\d+\/[^/]+\/[^/]+\/tasks\/[A-Za-z0-9_-]+\.output$/

export const isTaskOutput = (path: string) => TASK_OUTPUT.test(path) && !path.split('/').includes('..')

export const outputPathFrom = (text: string): string | undefined => {
  const named = /Output is being written to:?\s*(\S+?)\.?(?:\s|$)/i.exec(text)?.[1] ?? /(\/\S+\.output)\b/.exec(text)?.[1]
  return named !== undefined && isTaskOutput(named) ? named : undefined
}

/** Reads `<task-id>` / `<status>` pairs out of a task notification's text. */
export const notificationsIn = (text: string) => {
  const found: { id: string; status: string; exitCode?: number }[] = []
  const re = /<task-notification>([\s\S]*?)<\/task-notification>/g
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const id = /<task-id>\s*([^<\s]+)\s*<\/task-id>/.exec(m[1] ?? '')?.[1]
    const status = /<status>\s*([^<\s]+)\s*<\/status>/.exec(m[1] ?? '')?.[1]
    const code = /exit(?:ed with)?(?: code)?[:\s]+(-?\d+)/i.exec(m[1] ?? '')?.[1]
    if (id && status) found.push({ id, status, ...(code !== undefined ? { exitCode: Number(code) } : {}) })
  }
  return found
}

export const toStatus = (word: string): TaskStatus =>
  /fail|error/i.test(word) ? 'failed' : /kill|stop|cancel/i.test(word) ? 'killed' : 'completed'

const AGENT_STATUSES: readonly TaskStatus[] = ['pending', 'running', 'waiting', 'idle', 'completed', 'failed', 'killed']

const textOf = (content: unknown): string => {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .map(b => (b && typeof b === 'object' && 'text' in b && typeof b.text === 'string' ? b.text : ''))
    .join('\n')
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Keeps the list at CAP by dropping the oldest finished tasks; a live one never goes. */
export const capped = (list: Task[]): Task[] => {
  let over = list.length - CAP
  if (over <= 0) return list
  const drop = new Set<string>()
  for (const t of [...list].sort((a, b) => (a.endedAt ?? a.startedAt) - (b.endedAt ?? b.startedAt))) {
    if (over <= 0) break
    if (!isLive(t)) {
      drop.add(t.id)
      over -= 1
    }
  }
  return list.filter(t => !drop.has(t.id))
}

/** Whether a drawn tree shows anything: an empty Box or nothing is no band. */
export const hasContent = (el: unknown): boolean => {
  if (el === null || el === undefined || el === false || el === '') return false
  if (typeof el === 'string') return el.trim() !== ''
  if (Array.isArray(el)) return el.some(hasContent)
  if (typeof el !== 'object') return true
  const node = el as { type?: string; children?: unknown }
  if (node.type === 'Box') return hasContent(node.children)
  return true
}

// ---------------------------------------------------------------- state work

type $ = EngineInterface

const upsert = async ($: $, id: string, patch: (old: Task | undefined) => Task | undefined) =>
  update($, tasks, list => {
    const old = list.find(t => t.id === id)
    const next = patch(old)
    if (!next || same(old, next)) return list
    return capped(old ? list.map(t => (t.id === id ? next : t)) : [...list, next])
  })

const finish = async ($: $, id: string, status: TaskStatus) => {
  const now = await $.clock.now()
  await upsert($, id, old => (old && isLive(old) ? { ...old, status, endedAt: now } : old))
}

const mergeAgents = async ($: $, agents: AgentInfo[]) => {
  const now = await $.clock.now()
  const gone = new Set((await read($, dismissed)) as string[])
  await update($, tasks, list => {
    let out = list
    const seen = new Set<string>()
    for (const a of agents) {
      if (gone.has(a.id)) continue
      seen.add(a.id)
      const old = out.find(t => t.id === a.id)
      const status: TaskStatus = AGENT_STATUSES.includes(a.status) ? a.status : 'running'
      // a stop the deck already recorded is not undone by a list that lags behind
      if (old && !isLive(old) && isLive({ status })) continue
      const next: Task = {
        ...old,
        id: a.id,
        kind: 'agent',
        title: a.description || a.name || a.type,
        detail: a.type,
        status,
        startedAt: old?.startedAt ?? now,
        endedAt: isLive({ status }) ? undefined : old?.endedAt ?? now,
      }
      if (same(old, next)) continue
      out = old ? out.map(t => (t.id === a.id ? next : t)) : [...out, next]
    }
    // an empty answer is no proof every agent ended
    if (agents.length > 0) {
      out = out.map(t =>
        t.kind === 'agent' && isLive(t) && !seen.has(t.id) && !gone.has(t.id)
          ? { ...t, status: 'completed', endedAt: now }
          : t,
      )
    }
    return same(out, list) ? list : capped(out)
  })
}

/** A shell's last lines, read from its output file; undefined when it cannot be read. */
const readTail = async ($: $, t: Task) => {
  if (!t.outputPath) return undefined
  try {
    // a link out of the tasks folder is refused as any other path is
    const { realPath } = await $.fs.stat(t.outputPath, { resolve: true })
    if (!realPath || !isTaskOutput(realPath)) return undefined
    const text = await $.fs.read(realPath)
    const lines = stripAnsi(text.slice(-8000)).split(/\r?\n|\r/).map(l => l.trim()).filter(Boolean)
    return { text, lines }
  } catch {
    return undefined
  }
}

/** The last three lines, each cut to fit a row. */
export const tailOf = (lines: string[]) => lines.filter(l => l !== '[killed]').slice(-3).map(l => clip(l, 160))

const tailShells = async ($: $) => {
  const list = await read($, tasks)
  for (const t of list) {
    if (t.kind === 'agent' || !isLive(t) || !t.outputPath) continue
    const got = await readTail($, t)
    if (!got) continue
    const last = got.lines[got.lines.length - 1]
    if (last === '[killed]') {
      await finish($, t.id, 'killed')
      continue
    }
    const lastLine = last === undefined ? undefined : clip(last, 160)
    const tail = tailOf(got.lines)
    const port = t.port ?? portFromOutput(got.text.slice(0, 20000))
    if (lastLine !== t.lastLine || port !== t.port || !same(tail, t.tail ?? [])) {
      await upsert($, t.id, old => (old ? { ...old, lastLine, tail, port } : old))
    }
  }
}

/** Ticks kept per agent. */
const MAX_TICKS = 300

/** What sort of work a tool call is, for its tick on the timeline. */
export const sortOf = (tool: string): ToolSort =>
  /^(Read|NotebookRead|BashOutput|TaskOutput)$/.test(tool) ? 'r'
    : /^(Grep|Glob|WebSearch|WebFetch|ToolSearch|LS)$/.test(tool) ? 's'
      : /^(Edit|MultiEdit|Write|NotebookEdit)$/.test(tool) ? 'e'
        : /^(Bash|PowerShell)$/.test(tool) ? 'b'
          : 'o'

const basename = (p: unknown) => String(p ?? '').split('/').filter(Boolean).pop() ?? ''

/** One line on what a tool call does, for an agent's card ("Reading register.tsx"). */
export const activityOf = (tool: string, input: Record<string, unknown>): string => {
  const q = (v: unknown) => clip(String(v ?? ''), 40)
  switch (tool) {
    case 'Read':
      return `Reading ${basename(input.file_path)}`
    case 'Edit':
    case 'MultiEdit':
    case 'Write':
    case 'NotebookEdit':
      return `Editing ${basename(input.file_path ?? input.notebook_path)}`
    case 'Grep':
      return `Searching "${q(input.pattern)}"`
    case 'Glob':
      return `Finding files ${q(input.pattern)}`
    case 'Bash':
      return `Running ${q(essence(String(input.command ?? '')))}`
    case 'WebFetch':
      return `Fetching ${q(String(input.url ?? '').replace(/^https?:\/\//, ''))}`
    case 'WebSearch':
      return `Searching the web "${q(input.query)}"`
    case 'Agent':
    case 'Task':
      return `Starting subagent ${q(input.description)}`
    case 'TodoWrite':
      return 'Updating its todo list'
    case 'ToolSearch':
      return 'Loading tools'
    default:
      return tool.startsWith('mcp__') ? `MCP ${tool.split('__').slice(1).join(' · ')}` : tool
  }
}

/** The first line of an answer worth showing: no headings' marks, no blank lines. */
export const firstLine = (answer: string) => {
  const line = answer
    .split(/\r?\n/)
    .map(l => l.replace(/^[#>*\-\s]+/, '').replace(/\*\*/g, '').trim())
    .find(l => l.length > 0)
  return line === undefined ? undefined : clip(line, 200)
}

/** "claude-sonnet-5-5" → "Sonnet 5.5"; an alias as given, capitalised. */
export const prettyModel = (id: string) => {
  const m = /(?:claude-)?(opus|sonnet|haiku|fable)[-_]?(\d+)?(?:[-.](\d+))?/i.exec(id)
  if (!m) return id
  const name = m[1]!.charAt(0).toUpperCase() + m[1]!.slice(1).toLowerCase()
  return m[2] ? `${name} ${m[2]}${m[3] ? `.${m[3]}` : ''}` : name
}

/** Which hat the mascot wears, from the agent's type or the task's kind. */
export const hatOf = (t: Task): Hat => {
  if (t.kind === 'monitor') return 'headphones'
  if (t.kind === 'shell') return t.port !== undefined ? 'chef' : 'hardhat'
  const type = (t.detail ?? '').toLowerCase()
  if (/explor/.test(type)) return 'explorer'
  if (/secur|aikido|vuln/.test(type)) return 'knight'
  if (/review|audit/.test(type)) return 'detective'
  if (/test|debug/.test(type)) return 'propeller'
  if (/plan|analy|architect/.test(type)) return 'tophat'
  if (/doc|writer|wiki|story/.test(type)) return 'scholar'
  if (/guide|help/.test(type)) return 'wizard'
  if (/setup|config|statusline|\bci\b|manage-ci/.test(type)) return 'cap'
  if (/onboard|init/.test(type)) return 'beanie'
  if (/teammate|fork/.test(type)) return 'crown'
  return 'hardhat'
}

const moodOf = (t: Task): Mood =>
  t.status === 'running' || t.status === 'pending' ? 'run'
    : t.status === 'waiting' || t.status === 'idle' ? 'wait'
      : t.status === 'failed' ? 'fail'
        : t.status === 'killed' ? 'stop'
          : 'done'

const tokens = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`)

const patchExtra = ($: $, id: string, patch: (old: Extra) => Extra) =>
  update($, extra, all => {
    const old = all[id] ?? {}
    const next = patch(old)
    if (same(old, next)) return all
    const out = { ...all, [id]: next }
    const keys = Object.keys(out)
    // keep the map as bounded as the list
    if (keys.length > CAP * 2) for (const k of keys.slice(0, keys.length - CAP * 2)) delete out[k]
    return out
  })

/** Remembers an agent's context percent and the one before it, so the SVG meter
 * can grow from the old value for a moment after a change. */
const noteMeter = ($: $, id: string, pct: number, at: number) =>
  update($, meters, all => {
    const old = all[id]
    if (old?.pct === pct) return all
    const out = { ...all, [id]: { pct, from: old?.pct ?? 0, at } }
    const keys = Object.keys(out)
    if (keys.length > CAP * 2) for (const k of keys.slice(0, keys.length - CAP * 2)) delete out[k]
    return out
  })

/** Asks each live server's port for a response: code and time, or none. */
const checkServers = async ($: $) => {
  for (const t of await read($, tasks)) {
    if (!isLive(t) || t.port === undefined) continue
    const ran = await $.process
      .run(['curl', '-s', '-o', '/dev/null', '-w', '%{http_code} %{time_total}', '--max-time', '2', `http://127.0.0.1:${t.port}/`], {
        timeoutMs: 4000,
      })
      .catch(() => undefined)
    const [code, secs] = (ran?.stdout ?? '').trim().split(' ')
    const n = Number(code)
    const health = { code: n > 0 ? n : null, ms: Math.round(Number(secs ?? 0) * 1000), at: await $.clock.now() }
    await patchExtra($, t.id, old =>
      old.health?.code === health.code && Math.abs((old.health?.ms ?? 0) - health.ms) < 50 ? old : { ...old, health },
    )
  }
}

const openPane = ($: $) => $.ui.open({ id: PANE, title: TITLE })

/** Whether the deck is drawn now. A pane opened unasked at the start can be
 * open but waiting undrawn (`isPlaced` false): that one counts as closed. */
const isPaneUp = async ($: $) => (await $.ui.panes()).some(p => p.id === PANE && p.isPlaced)

/** Opens the deck, or closes it when it is already drawn. An open that waits
 * undrawn is opened again: the person's press places it. */
const togglePane = async ($: $) => ((await isPaneUp($)) ? $.ui.close({ id: PANE }) : openPane($))

// ---------------------------------------------------------------- tokens and cost
// The engine reports tokens, not money: the cost is an estimate from this
// table, USD per million tokens (input, output, cache read, cache write).
const PRICES: [RegExp, [number, number, number, number]][] = [
  [/fable-5-2/, [8, 40, 0.2, 10]],
  [/fable/, [10, 50, 0.25, 12.5]],
  [/opus-5-[56]/, [4, 20, 0.2, 5]],
  [/opus/, [5, 25, 0.5, 6.25]],
  [/sonnet/, [2, 10, 0.2, 2.5]],
  [/haiku-4/, [1, 5, 0.1, 1.25]],
  [/haiku/, [0.1, 0.5, 0.01, 0.125]],
]
// Haiku 5.5 costs five times as much when the prompt is over 100K tokens.
const HAIKU_LONG: [number, number, number, number] = [0.5, 2.5, 0.05, 0.625]

type Usage = { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number }

const promptOf = (u: Usage) => (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0)

const isHaiku4 = (model: string) => /haiku-4/i.test(model)

const priceOf = (model: string, u: Usage) =>
  /haiku/i.test(model) && !isHaiku4(model) && promptOf(u) > 100_000 ? HAIKU_LONG : PRICES.find(([re]) => re.test(model.toLowerCase()))?.[1] ?? [4, 20, 0.2, 5]

export const costOf = (model: string, u: Usage) => {
  const [i, o, r, w] = priceOf(model, u)
  return ((u.input_tokens || 0) * i + (u.output_tokens || 0) * o + (u.cache_read_input_tokens || 0) * r + (u.cache_creation_input_tokens || 0) * w) / 1e6
}

const sumOf = (u: Usage) => (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0)

export const windowOf = (model: string) => (isHaiku4(model) ? 200_000 : 1_000_000)

// rounded to the cent first, so $9.995 reads $10, not $10.00; the nudge
// keeps a half cent that floating point stores as 0.4999… rounding up
export const fmtCost = (usd: number) => {
  const cents = Math.round(usd * 100 + 1e-6) / 100
  return cents < 0.01 ? '<$0.01' : cents < 10 ? `$${cents.toFixed(2)}` : `$${Math.round(usd)}`
}

/** How full a context is, in whole percent, capped at 100. */
export const ctxPct = (tokens: number, max: number) => (max > 0 ? Math.min(100, Math.round((tokens / max) * 100)) : 0)

/** The context bar's colour: the agent's own until half full, then amber, red from 80. */
export const ctxTone = (pct: number) => (pct >= 80 ? '#f87171' : pct >= 50 ? '#fbbf24' : '#a78bfa')

// ---------------------------------------------------------------- hooks
// Every observing hook ends in .catch(next): a failure of the deck's own
// replays what ran and never changes it.

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'taskdeck',
      description: 'Show or hide background jobs (agents, shells, servers, monitors) in a pane',
    })

    let beat = 0
    $.clock.every(1000, async () => {
      beat += 1
      try {
        await mergeAgents($, await $.agent.list())
      } catch {
        // the agent list is best effort
      }
      if (beat % 3 === 0) await tailShells($)
      if (beat % 5 === 0) await checkServers($)
    })

    // Open the deck as the session starts, once: a hot reload fires
    // session.start again, and a pane the person closed stays closed.
    if (!(await read($, announced))) {
      await update($, announced, () => true)
      void openPane($)
    }

    return next(e)
  })

  on('command.run', { command: 'taskdeck' }, async $ => {
    const wasOpen = await isPaneUp($)
    await togglePane($)
    return { text: wasOpen ? 'Background jobs pane closed.' : 'Background jobs pane open.' }
  })

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const ran = await next(e)
    if ('deny' in ran && ran.deny) return ran
    const id = (ran.result as { backgroundTaskId?: string } | undefined)?.backgroundTaskId
    if (id) {
      const command = String((e as { command?: string }).command ?? '')
      const description = (e as { description?: string }).description
      const now = await $.clock.now()
      await upsert($, id, old => ({
        ...old,
        id,
        kind: 'shell',
        title: description || clip(essence(command), 60),
        detail: clip(essence(command), 200),
        status: 'running',
        startedAt: old?.startedAt ?? now,
        endedAt: undefined,
        port: old?.port ?? portFromCommand(command),
        outputPath: outputPathFrom(ran.text ?? '') ?? old?.outputPath,
      }))
    }
    return ran
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'Monitor' }, async ($, e, next) => {
    const ran = await next(e)
    if ('deny' in ran && ran.deny) return ran
    const id = (ran.result as { taskId?: string } | undefined)?.taskId
    if (id) {
      const input = e as { description?: string; command?: string; ws?: { url: string } }
      const now = await $.clock.now()
      await upsert($, id, old => ({
        ...old,
        id,
        kind: 'monitor',
        title: input.description || 'Monitor',
        detail: input.command ? clip(essence(input.command), 200) : input.ws?.url,
        status: 'running',
        startedAt: old?.startedAt ?? now,
        endedAt: undefined,
        outputPath: outputPathFrom(ran.text ?? '') ?? old?.outputPath,
      }))
    }
    return ran
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'TaskStop' }, async ($, e, next) => {
    const ran = await next(e)
    const input = e as { task_id?: string; shell_id?: string }
    const id = input.task_id ?? input.shell_id
    if (id && !ran.isError && !('deny' in ran && ran.deny)) await finish($, id, 'killed')
    return ran
  }).catch(($, e, next) => next(e))

  // A background task's notification ends its card.
  on('session.append', async ($, e, next) => {
    const stored = await next(e)
    if (e.message.role === 'user') {
      for (const n of notificationsIn(textOf(e.message.content))) {
        // the lines it printed last, read once more: a quick failure can end
        // between two polls, and those lines are why it failed
        const t = ((await read($, tasks)) as Task[]).find(x => x.id === n.id)
        const got = t && t.kind !== 'agent' ? await readTail($, t) : undefined
        if (got || n.exitCode !== undefined) {
          await upsert($, n.id, old => old && ({
            ...old,
            ...(got ? { tail: tailOf(got.lines), lastLine: got.lines.length ? clip(got.lines[got.lines.length - 1]!, 160) : old.lastLine } : {}),
            ...(n.exitCode !== undefined ? { exitCode: n.exitCode } : {}),
          }))
        }
        await finish($, n.id, toStatus(n.status))
      }
    }
    return stored
  }).catch(($, e, next) => next(e))

  // Which model an agent runs on, as the engine resolved it at the spawn.
  on('agent.spawn', async ($, e, next) => {
    const r = await next(e)
    if (r.agentId) {
      const id = r.agentId
      await patchExtra($, id, old => ({ ...old, model: r.model || old.model }))
      // the card appears at the spawn, not a poll later
      const now = await $.clock.now()
      await upsert($, id, old => old ?? {
        id,
        kind: 'agent',
        title: e.description || e.subagentType,
        detail: e.subagentType,
        status: 'running',
        startedAt: now,
      })
    }
    return r
  }).catch(($, e, next) => next(e))

  // Each model request of an agent's loop says its model and effort; written
  // only when they change, so a long run costs one write.
  const lastStep = new Map<string, string>()
  on('turn.step', async function* ($, e, next) {
    const id = e.agentId
    if (id) {
      const effort = e.effort === undefined ? undefined : String(e.effort)
      const key = `${e.model}|${effort ?? ''}`
      if (lastStep.get(id) !== key) {
        lastStep.set(id, key)
        await patchExtra($, id, old => ({ ...old, model: e.model, effort }))
      }
      // a request in flight is the model thinking, not a stall: a long answer calls no tool
      const at = await $.clock.now()
      await patchExtra($, id, old => ({ ...old, activeAt: at, askingAt: at }))
    }
    let result
    try {
      result = yield* next(e)
    } finally {
      if (id) await patchExtra($, id, old => ({ ...old, askingAt: 0 }))
    }
    const now = id ? await $.clock.now() : 0
    // what the request cost and how full it left the context
    const u = id ? result.usage : null
    if (id && u) {
      const model = u.model || e.model
      await patchExtra($, id, old => ({
        ...old,
        steps: (old.steps ?? 0) + 1,
        activeAt: Math.max(old.activeAt ?? 0, now),
        ctxTokens: sumOf(u),
        ctxMax: windowOf(model),
        tokens: (old.tokens ?? 0) + sumOf(u),
        costUsd: (old.costUsd ?? 0) + costOf(model, u),
      }))
      await noteMeter($, id, ctxPct(sumOf(u), windowOf(model)), await $.clock.now())
    }
    return result
  })

  // What each agent is doing right now: every tool call inside its loop.
  on('tool.call', async ($, e, next) => {
    const agentId = (e as { agentId?: string }).agentId
    if (agentId) {
      const line = activityOf(String(e.tool), e as unknown as Record<string, unknown>)
      const at = await $.clock.now()
      const tick: [number, ToolSort] = [at, sortOf(String(e.tool))]
      await patchExtra($, agentId, old => ({
        ...old,
        activity: line,
        tools: (old.tools ?? 0) + 1,
        activeAt: at,
        toolAt: at,
        // bounded: a bar is a few hundred pixels wide, and the newest matter most
        ticks: [...(old.ticks ?? []), tick].slice(-MAX_TICKS),
      }))
      try {
        return await next(e)
      } finally {
        const end = await $.clock.now()
        await patchExtra($, agentId, old => ({ ...old, toolAt: 0, activeAt: Math.max(old.activeAt ?? 0, end) }))
      }
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  // An agent's run ends with its answer and what it cost.
  on('turn.complete', async ($, e, next) => {
    if (e.agentId) {
      const u = e.usage
      const used = u ? u.input_tokens + u.output_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) : undefined
      await patchExtra($, e.agentId, old => ({
        ...old,
        answer: firstLine(e.answer) ?? old.answer,
        // a run whose steps went unseen still gets the turn's own sum
        ...(!old.steps && u ? { tokens: used, costUsd: costOf(u.model || old.model || '', u) } : {}),
        model: u?.model ?? old.model,
      }))
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'ScheduleWakeup' }, async ($, e, next) => {
    const ran = await next(e)
    if ('deny' in ran && ran.deny) return ran
    const r = ran.result as { scheduledFor?: number; stopped?: boolean } | undefined
    if (r?.stopped || e.stop) {
      await update($, schedules, l => l.filter(s => s.id !== 'wakeup'))
    } else if (r?.scheduledFor) {
      const wake: Schedule = { id: 'wakeup', label: clip(e.reason || e.prompt || 'Wakeup', 80), recurring: false, nextAt: r.scheduledFor }
      await update($, schedules, l => [...l.filter(s => s.id !== 'wakeup'), wake])
    }
    return ran
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'CronCreate' }, async ($, e, next) => {
    const ran = await next(e)
    if ('deny' in ran && ran.deny) return ran
    const r = ran.result as { id?: string; humanSchedule?: string; recurring?: boolean } | undefined
    if (r?.id) {
      const job: Schedule = { id: r.id, label: clip(e.prompt, 80), when: r.humanSchedule ?? e.cron, recurring: r.recurring ?? e.recurring ?? true }
      await update($, schedules, l => [...l.filter(s => s.id !== job.id), job].slice(-20))
    }
    return ran
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'CronDelete' }, async ($, e, next) => {
    const ran = await next(e)
    if (!ran.isError && !('deny' in ran && ran.deny)) await update($, schedules, l => l.filter(s => s.id !== e.id))
    return ran
  }).catch(($, e, next) => next(e))

  // At each stop the engine lists what is still in flight and what is
  // scheduled: anything else ended, or already fired.
  on('classic.Stop', async ($, e, next) => {
    const inFlight = e.background_tasks ?? []
    const ids = new Set(inFlight.map(t => t.id))
    for (const t of await read($, tasks)) {
      if (t.kind !== 'agent' && isLive(t) && !ids.has(t.id)) await finish($, t.id, 'completed')
    }
    if (e.session_crons) {
      const crons = e.session_crons
      const now = await $.clock.now()
      await update($, schedules, l => {
        const known = new Map(l.map(s => [s.id, s]))
        const out: Schedule[] = crons.map(c => known.get(c.id) ?? { id: c.id, label: clip(c.prompt, 80), when: c.schedule, recurring: c.recurring })
        // a pending dynamic-loop wakeup is listed under an id of its own
        const wake = known.get('wakeup')
        if (wake && (wake.nextAt ?? 0) > now && !crons.some(c => !c.recurring)) out.push(wake)
        if (wake && (wake.nextAt ?? 0) > now && crons.some(c => !c.recurring)) {
          const i = out.findIndex(s => !s.recurring && s.nextAt === undefined)
          if (i >= 0) out[i] = { ...out[i]!, nextAt: wake.nextAt, label: wake.label }
        }
        return same(out, l) ? l : out
      })
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  // ---------------------------------------------------------------- the pane
  // Only native elements: no frame reloads, so nothing flickers. What moves
  // (spinners, durations, the timeline) ticks inside its own Client.

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const list = (await read($, tasks)) as Task[]
    const now = await $.clock.now()
    const offset = now - Date.now()
    const live = list.filter(isLive).sort((a, b) => b.startedAt - a.startedAt)
    // the latest first, though a failure goes above them all: it is the row to read
    const byEnd = list.filter(t => !isLive(t)).sort((a, b) => (b.endedAt ?? 0) - (a.endedAt ?? 0))
    const done = [...byEnd.filter(t => t.status === 'failed'), ...byEnd.filter(t => t.status !== 'failed')]
    const more = (await read($, extra)) as Record<string, Extra>
    const planned = (await read($, schedules)) as Schedule[]
    const isArmed = (await read($, armed)) as string | null
    const isAll = (await read($, showAll)) as boolean
    const opened = (await read($, openDone)) as string | null
    const seen = (await read($, meters)) as Record<string, { pct: number; from: number; at: number }>

    // Width classes: narrow drops the mascots and the timeline and packs each
    // card tight; wide sets cards two abreast.
    const cols = e.props.bodyColumns ?? e.viewport?.columns ?? 60
    const isNarrow = cols < 52
    // the mascot is six cells by two rows: it stays in all but the tightest dock
    const hasMascot = cols >= 30
    const isWide = cols >= 100

    const table = $.ui.resolve(e)
    const { Box, Text, Button } = table
    const Client = 'Client' in table ? table.Client : undefined
    const Link = 'Link' in table ? table.Link : undefined
    const Svg = e.surface !== 'terminal' && 'Svg' in table ? table.Svg : undefined

    // Stoppa and Rensa ask once more: the first press arms the button for a
    // few seconds, the second acts.
    const arm = async (key: string) => {
      await update($, armed, () => key)
      $.clock.after(4000, () => void update($, armed, k => (k === key ? null : k)))
    }

    // The card is marked here, not left to the TaskStop hook or a later
    // notification: a press must show its effect at once.
    const stop = (t: Task) => async () => {
      if (isArmed !== `stop-${t.id}`) return arm(`stop-${t.id}`)
      await update($, armed, () => null)
      try {
        const ran = await $.tool.call({ tool: 'TaskStop', task_id: t.id })
        if ('deny' in ran && ran.deny) {
          $.ui.toast(`Stop refused: ${ran.deny}`)
          return
        }
        if (ran.isError && !/no task found|not running|already/i.test(ran.text ?? '')) {
          $.ui.toast(`Could not stop ${t.title}: ${ran.text ?? 'unknown error'}`)
          return
        }
        await finish($, t.id, 'killed')
      } catch {
        $.ui.toast(`Could not stop ${t.title}`)
      }
    }
    const clear = async () => {
      if (isArmed !== 'clear') return arm('clear')
      await Promise.all([
        update($, armed, () => null),
        update($, dismissed, ids => [...ids, ...done.map(t => t.id)].slice(-500)),
        update($, tasks, l => l.filter(isLive)),
        update($, showAll, () => false),
        update($, openDone, () => null),
      ])
      $.ui.toast(`Cleared ${done.length} finished ${done.length === 1 ? 'job' : 'jobs'}`)
    }

    // Svg surfaces draw the moving parts as vector art that animates by itself;
    // the terminal ticks its text versions in a Client.
    const spinner = (t: Task) =>
      Svg
        ? <Svg key={`spin-${t.id}`} source={spinnerSvg(colorOf(t))} alt={STATUS_LABEL[t.status]} width={SPIN_SIZE} height={SPIN_SIZE} isInteractive />
        : Client
          ? <Client key={`spin-${t.id}`} module="./live.tsx" props={{ part: 'spin', color: colorOf(t), offset }} />
          : <Text color={colorOf(t)}>●</Text>
    const clock = (t: Task) =>
      Client
        ? <Client key={`time-${t.id}`} module="./live.tsx" props={{ part: 'time', startedAt: t.startedAt, offset }} />
        : <Text dimColor>{elapsed(now - t.startedAt)}</Text>

    // how long an agent has been at its current step: grey while the model
    // thinks or a tool runs, amber once it has gone quiet, a minute and more
    // with neither. It ticks in a Client, so it turns up without a redraw.
    const quiet = (t: Task) => {
      if (t.status !== 'running' && t.status !== 'pending') return null
      const x = more[t.id]
      const mode = x?.toolAt ? 'tool' : x?.askingAt ? 'thinking' : 'quiet'
      const since = x?.toolAt || x?.askingAt || x?.activeAt || t.startedAt
      if (Client) return <Client key={`quiet-${t.id}`} module="./live.tsx" props={{ part: 'quiet', mode, since, offset }} />
      const q = now - since
      return mode === 'quiet'
        ? (q >= QUIET_MS ? <Text color="#fbbf24">● quiet {elapsed(q)}</Text> : null)
        : (q >= BUSY_MS ? <Text dimColor>{mode === 'tool' ? 'tool' : 'thinking'} {elapsed(q)}</Text> : null)
    }

    const count = (k: Look, all = false) => (all ? list : live).filter(t => lookOf(t) === k).length
    const stat = (k: Look, one: string, many: string) => {
      const n = count(k)
      return (
        <Box flexDirection="row">
          <Text color={n > 0 ? KIND_COLOR[k] : 'subtle'} bold={n > 0}>{n > 0 ? '●' : '○'} {n} </Text>
          <Text dimColor>{n === 1 ? one : many}</Text>
        </Box>
      )
    }

    /** `pixel`: px to an art pixel; an agent card draws him at CARD_P. */
    const mascot = (t: Task, pixel?: number) => {
      if (!hasMascot) return undefined
      if (Svg) {
        const k = (pixel ?? CLAWD_W / 12) / (CLAWD_W / 12)
        return (
          <Box key={`mascot-box-${t.id}`} flexShrink={0} alignSelf="center">
            <Svg key={`mascot-${t.id}`} source={clawdSvg(hatOf(t), moodOf(t), pixel)} alt={`Clawd, ${STATUS_LABEL[t.status]}`} width={Math.round(CLAWD_W * k * 10) / 10} height={Math.round((CLAWD_H + 1) * k * 10) / 10} isInteractive />
          </Box>
        )
      }
      return Client
        ? <Client key={`mascot-${t.id}`} module="./live.tsx" props={{ part: 'mascot', hat: hatOf(t), mood: moodOf(t), offset, isTerminal: e.surface === 'terminal' }} width={6} />
        : undefined
    }

    const brainOf = (t: Task) => {
      const x = more[t.id]
      if (t.kind !== 'agent' || (!x?.model && !x?.effort)) return undefined
      return `${x.model ? prettyModel(x.model) : 'inherited model'}${x.effort ? ` · ${x.effort}` : ''}`
    }

    const health = (t: Task) => {
      // not `h`: that name is JSX's own factory, and a local one shadows it
      const beat = more[t.id]?.health
      if (t.port === undefined || !beat) return undefined
      const isUp = beat.code !== null && beat.code < 500
      const words = beat.code !== null
        ? <Text color={isUp ? 'success' : 'warning'}>{Svg ? '' : '● '}responds {beat.code} · {beat.ms} ms</Text>
        : <Text color="error">{Svg ? '' : '○ '}no response on :{t.port}</Text>
      if (!Svg) return words
      return (
        <Box flexDirection="row" gap={1} alignItems="center">
          <Svg key={`pulse-${t.id}`} source={pulseSvg(isUp)} alt={isUp ? 'Server responds' : 'Server does not respond'} width={PULSE_W} height={PULSE_H} isInteractive />
          {words}
        </Box>
      )
    }

    /** Context fill as a thin bar for the agent card's second line. */
    const slimMeter = (t: Task) => {
      const x = more[t.id]
      if (!x?.ctxMax) return undefined
      const pct = ctxPct(x.ctxTokens ?? 0, x.ctxMax)
      const m = seen[t.id]
      const isMoving = m !== undefined && m.pct === pct && now - m.at < ANIM_MS
      return (
        <Box key={`ctx-${t.id}`} flexDirection="row" gap={1} flexShrink={0} {...(Svg ? { alignItems: 'center' as const } : {})}>
          {Svg
            ? <Svg source={meterSvg(pct, isMoving ? m.from : pct, isMoving, SLIM_W, SLIM_H)} alt={`Context ${pct}% used`} width={SLIM_W} height={SLIM_H} isInteractive />
            : (
              <Box width={6} height={1} flexShrink={0} flexDirection="row" backgroundColor="#3f3f46">
                {pct > 0 && <Box width={`${Math.max(10, pct)}%`} height={1} backgroundColor={ctxTone(pct)} />}
              </Box>
            )}
          <Text dimColor>{pct}%</Text>
        </Box>
      )
    }

    /** An agent in two lines: Clawd, name, cost, time and Stop; then what it is
     * doing, its tool count and its context. Kind and model show on hover. */
    const agentCard = (t: Task) => {
      const x = more[t.id]
      const brain = brainOf(t)
      const stopKey = `stop-${t.id}`
      const facts = [t.detail, STATUS_LABEL[t.status], brain].filter(Boolean).join(' · ')
      return (
        <Box key={`card-${t.id}`} flexDirection="row" gap={1} borderStyle="round" borderColor={KIND_COLOR.agent} paddingX={1} flexGrow={1} overflow="hidden">
          {mascot(t, CARD_P)}
          <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
            <Box flexDirection="row" flexWrap="nowrap" gap={1}>
              {!hasMascot && spinner(t)}
              <Box flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
                <Text bold wrap="truncate-end">{t.title}</Text>
              </Box>
              {x?.costUsd !== undefined && !isNarrow && <Text dimColor>≈{fmtCost(x.costUsd)} ·</Text>}
              {clock(t)}
              <Button key={stopKey} label={isArmed === stopKey ? 'Sure? Stop' : 'Stop'} variant={isArmed === stopKey ? 'primary' : undefined} plain dimColor={isArmed !== stopKey} onPress={stop(t)} />
            </Box>
            {/* nowrap: "thinking 12s" coming and going must not make the card a line taller */}
            <Box flexDirection="row" flexWrap="nowrap" gap={1}>
              <Box flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
                <Text color={x?.activity ? undefined : 'subtle'} dimColor wrap="truncate-end">
                  › {x?.activity ?? 'thinking…'}
                </Text>
              </Box>
              {quiet(t)}
              {(x?.tools ?? 0) > 0 && !isNarrow && <Text dimColor>{x?.tools} {x?.tools === 1 ? 'tool' : 'tools'}</Text>}
              {slimMeter(t)}
            </Box>
            {facts && !isNarrow && (
              <Box display="none" hover={{ display: 'flex' }} overflow="hidden" minWidth={0}>
                <Text color={KIND_COLOR.agent} wrap="truncate-end">{facts}</Text>
              </Box>
            )}
          </Box>
        </Box>
      )
    }

    const card = (t: Task) => {
      if (t.kind === 'agent') return agentCard(t)
      const k = lookOf(t)
      const kind = KIND_LABEL[k]
      const stopKey = `stop-${t.id}`
      return (
        <Box key={`card-${t.id}`} flexDirection="row" gap={1} borderStyle="round" borderColor={KIND_COLOR[k]} paddingX={1} flexGrow={1} overflow="hidden">
          {mascot(t)}
          {/* minWidth 0 lets the column shrink below its text, so the lines cut instead of spilling */}
          <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
            <Box flexDirection="row" gap={1}>
              {!hasMascot && spinner(t)}
              <Box flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
                <Text bold wrap="truncate-end">{t.title}</Text>
              </Box>
              {clock(t)}
              <Button key={stopKey} label={isArmed === stopKey ? 'Sure? Stop' : 'Stop'} variant={isArmed === stopKey ? 'primary' : undefined} plain dimColor={isArmed !== stopKey} onPress={stop(t)} />
            </Box>
            {/* one line of facts: kind · status · model · effort */}
            <Box flexDirection="row" flexWrap="wrap" columnGap={1} overflow="hidden">
              <Text color={KIND_COLOR[k]}>{kind}</Text>
              {LIVE_STATUS_COLOR[t.status]
                ? <Text color={LIVE_STATUS_COLOR[t.status]}>· {STATUS_LABEL[t.status]}</Text>
                : <Text dimColor>· {STATUS_LABEL[t.status]}</Text>}
              {t.port !== undefined && (Link
                ? <Link href={`http://localhost:${t.port}`} label={`localhost:${t.port} ↗`} />
                : <Text color={KIND_COLOR.server}>:{t.port}</Text>)}
            </Box>
            {health(t)}
            {t.lastLine !== undefined && (
              <Box overflow="hidden" minWidth={0}>
                <Text dimColor wrap="truncate-end">› {t.lastLine}</Text>
              </Box>
            )}
            {t.detail !== undefined && t.detail !== t.title && (
              // a hover needs a pointer and room: a narrow dock always shows the command
              isNarrow
                ? (
                  <Box overflow="hidden" minWidth={0}>
                    <Text color="subtle" wrap="truncate-end">$ {t.detail}</Text>
                  </Box>
                )
                : (
                  <Box display="none" hover={{ display: 'flex' }} overflow="hidden" minWidth={0}>
                    <Text dimColor wrap="truncate-end">$ {t.detail}</Text>
                  </Box>
                )
            )}
          </Box>
        </Box>
      )
    }

    /** Cards one per row, or two abreast in a wide dock. */
    const cards = (list: Task[]) => {
      if (!isWide) return list.map(card)
      const rows: Task[][] = []
      for (let i = 0; i < list.length; i += 2) rows.push(list.slice(i, i + 2))
      return rows.map(pair => (
        <Box key={`pair-${pair[0]!.id}`} flexDirection="row" gap={1}>
          {pair.map(t => (
            <Box key={`cell-${t.id}`} width="50%" flexDirection="column">
              {card(t)}
            </Box>
          ))}
        </Box>
      ))
    }

    // Done: one line a job, its numbers in columns that line up; pressing the
    // name opens the row on its answer and the rest of what is known.
    const modelOf = (t: Task) => {
      const x = more[t.id]
      return x?.model ? prettyModel(x.model) + (x.effort ? ` ${x.effort}` : '') : undefined
    }
    const doneAgents = done.filter(t => t.kind === 'agent')
    const doneModels = [...new Set(doneAgents.map(modelOf).filter(Boolean))]
    // one model for every finished agent: the heading says it once
    const sharedModel = doneModels.length === 1 && doneAgents.every(t => modelOf(t) !== undefined) ? doneModels[0] : undefined
    const showTools = isWide
    const showCost = !isNarrow
    const col = (text: string, width: number, key: string, dim = true) => (
      <Box key={key} width={width} flexShrink={0} justifyContent="flex-end">
        <Text dimColor={dim} color={text === '–' ? 'subtle' : undefined}>{text}</Text>
      </Box>
    )
    const atClock = (ms: number) => {
      const d = new Date(ms)
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    }

    const row = (t: Task) => {
      const x = more[t.id]
      const ran = elapsed((t.endedAt ?? now) - t.startedAt)
      const isOpen = opened === t.id
      const isFail = t.status === 'failed'
      // a mark that just arrived plays in once: the ring pops, the check draws
      const isFresh = t.endedAt !== undefined && now - t.endedAt < ANIM_MS
      const ended = t.status === 'failed' || t.status === 'killed' ? t.status : 'completed'
      const mark = Svg
        ? (
          <Box flexShrink={0} alignSelf="center">
            <Svg key={`mark-${t.id}`} source={statusSvg(ended, isFresh)} alt={STATUS_LABEL[t.status]} width={STATUS_SIZE} height={STATUS_SIZE} isInteractive />
          </Box>
        )
        : <Text color={colorOf(t)}>{STATUS_GLYPH[t.status] ?? '•'}</Text>
      const toggle = () => update($, openDone, id => (id === t.id ? null : t.id))
      const model = modelOf(t)
      const details = [
        t.kind === 'agent' ? undefined : KIND_LABEL[lookOf(t)],
        x?.tools && !showTools ? `${x.tools} ${x.tools === 1 ? 'tool' : 'tools'}` : undefined,
        x?.tokens && !showTools ? `${tokens(x.tokens)} tok` : undefined,
        x?.costUsd && !showCost ? `≈${fmtCost(x.costUsd)}` : undefined,
        model && model !== sharedModel ? model : undefined,
        t.exitCode !== undefined ? `exit ${t.exitCode}` : undefined,
        t.endedAt !== undefined ? `${STATUS_LABEL[t.status]} ${atClock(t.endedAt)}` : STATUS_LABEL[t.status],
      ].filter(Boolean)
      // a failed shell shows the lines it printed last: that is why it failed
      const excerpt = isFail && t.kind !== 'agent' && (t.tail?.length ?? 0) > 0 ? t.tail! : undefined
      const said = excerpt ? undefined : x?.answer ?? (isFail || t.kind !== 'agent' ? t.lastLine : undefined)
      return (
        <Box key={`done-${t.id}`} flexDirection="column">
          <Box flexDirection="row" gap={1}>
            {mark}
            {/* the arrow is the control; the name is plain Text, which a surface cuts at
                the edge, so a long name never pushes the columns out of the pane */}
            <Button key={`open-${t.id}`} label={isOpen ? '▾' : '▸'} plain dimColor onPress={toggle} />
            <Box flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
              {isFail
                ? <Text color="error" wrap="truncate-end">{t.title}</Text>
                : <Text dimColor wrap="truncate-end">{t.title}</Text>}
            </Box>
            {col(ran, 8, 'time')}
            {showTools && col(x?.tools ? String(x.tools) : '–', 6, 'tools')}
            {showTools && col(x?.tokens ? tokens(x.tokens) : '–', 7, 'tok')}
            {showCost && col(x?.costUsd ? fmtCost(x.costUsd) : '–', 7, 'cost')}
          </Box>
          {isOpen && (
            <Box flexDirection="column" paddingLeft={4}>
              <Text dimColor>{details.join(' · ')}</Text>
              {said !== undefined && <Text color="subtle">“{said}”</Text>}
              {excerpt?.map((l, i) => (
                <Box key={`tail-${t.id}-${i}`} overflow="hidden" minWidth={0}>
                  <Text color="error" dimColor={i < excerpt.length - 1} wrap="truncate-end">│ {l}</Text>
                </Box>
              ))}
            </Box>
          )}
        </Box>
      )
    }

    const plan = (s: Schedule) => (
      <Box key={`plan-${s.id}`} flexDirection="row" gap={1}>
        <Text color={SCHEDULE_COLOR}>{s.recurring ? '↻' : '⏰'}</Text>
        <Box flexGrow={1} flexShrink={1}>
          <Text wrap="truncate-end">{s.label}</Text>
        </Box>
        {s.when !== undefined && !isNarrow && <Text dimColor>{clip(s.when, 24)}</Text>}
        {s.nextAt !== undefined && (Client
          ? <Client key={`count-${s.id}`} module="./live.tsx" props={{ part: 'countdown', at: s.nextAt, offset }} />
          : <Text color={SCHEDULE_COLOR}>in {elapsed(s.nextAt - now)}</Text>)}
      </Box>
    )

    // the timeline covers the last few minutes, so a bar has room for its ticks:
    // what runs, and what ended within five minutes of now (or, with nothing
    // running, of the last job to end), the latest first
    const anchor = live.length ? now : (byEnd[0]?.endedAt ?? now)
    const recent = byEnd.filter(t => (t.endedAt ?? 0) >= anchor - WINDOW_MS)
    const chosen = [...live, ...recent.slice(0, Math.max(0, 6 - live.length))]
      .slice(0, 6)
      .sort((a, b) => a.startedAt - b.startedAt)
    // the timeline's clock step; with nothing running, a twentieth of what it spans, 5 s to a minute
    const laneStart = chosen.length ? Math.min(...chosen.map(t => t.startedAt)) : now
    // While something runs the step follows the window, a sixtieth of it, so it
    // changes only with the window: a step that followed the lanes would move
    // the rounded clock back and forth as they come and go, and the bars with it.
    if (live.length) heldWindow = timelineWindow(now - laneStart, heldWindow)
    const tick = live.length && heldWindow
      ? Math.max(5000, Math.min(60_000, Math.round(heldWindow / 60 / 1000) * 1000))
      : Math.max(5000, Math.min(60_000, Math.round((now - laneStart) / 20 / 1000) * 1000))
    // The drawing's clock: now rounded down to the step, so a redraw within it
    // keeps the drawing (and its animation) as it is; but when a job starts or
    // ends between two steps (or the window changes), the moment it did, since a drawing of the step's
    // start would show the clock behind real time until the next step.
    const laneKey = chosen.map(t => `${t.id}:${isLive(t) ? '' : t.endedAt}`).join(',')
      + `@${live.length ? heldWindow : 0}`
    if (laneKey !== drawnLanes) {
      drawnLanes = laneKey
      drawnAt = now
    }
    const drawnClock = Math.max(Math.floor(now / tick) * tick, drawnAt)
    const lanes = chosen
      .map((t): Lane => ({
        label: t.title,
        kind: KIND_LABEL[lookOf(t)].toLowerCase(),
        // the kind's colour, live or not; how it ended is the mark
        color: KIND_COLOR[lookOf(t)],
        start: t.startedAt,
        end: isLive(t) ? null : t.endedAt ?? now,
        // left out while live: a Client's props hold no undefined
        ...(isLive(t) ? {} : { mark: t.status === 'failed' ? 'failed' : t.status === 'killed' ? 'stopped' : 'done' }),
        // ticks only in the drawing, and only up to its clock, so a tool call
        // between two clock steps does not redraw it (and restart its animation)
        ...(Svg && more[t.id]?.ticks?.length ? { ticks: more[t.id]!.ticks!.filter(([at]) => at <= drawnClock || !isLive(t)) } : {}),
      }))

    const shown = isAll ? done.slice(0, 30) : done.slice(0, 5)

    // what this session's agents came to: estimated cost, tokens, time
    const runs = list.filter(t => t.kind === 'agent')
    const totalCost = runs.reduce((n, t) => n + (more[t.id]?.costUsd ?? 0), 0)
    const totalTokens = runs.reduce((n, t) => n + (more[t.id]?.tokens ?? 0), 0)
    const span = runs.length ? Math.max(...runs.map(t => t.endedAt ?? now)) - Math.min(...runs.map(t => t.startedAt)) : 0

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="row" flexWrap="wrap" columnGap={2}>
          {stat('agent', 'agent', 'agents')}
          {stat('server', 'server', 'servers')}
          {count('shell', true) > 0 && stat('shell', 'shell', 'shells')}
          {count('monitor', true) > 0 && stat('monitor', 'monitor', 'monitors')}
          {planned.length > 0 && (
            <Box flexDirection="row">
              <Text color={SCHEDULE_COLOR} bold>⏰ {planned.length} </Text>
              <Text dimColor>scheduled</Text>
            </Box>
          )}
        </Box>

        {totalTokens > 0 && (
          <Box flexDirection="row" flexWrap="wrap" columnGap={1}>
            <Text bold>≈{fmtCost(totalCost)}</Text>
            <Text dimColor>· {tokens(totalTokens)} tok · {elapsed(span)} · {runs.length} {runs.length === 1 ? 'agent' : 'agents'} this session</Text>
          </Box>
        )}

        {list.length === 0 && planned.length === 0 && (
          <Box flexDirection="row" gap={2} alignItems="center">
            {Svg && <Svg key="idle" source={clawdSvg('beanie', 'wait')} alt="Clawd waiting" width={CLAWD_W} height={CLAWD_H + 1} isInteractive />}
            <Box flexDirection="column" flexShrink={1}>
              <Text>Nothing is running in the background.</Text>
              <Text dimColor>Agents, servers, background shells and monitors show up here when they start.</Text>
            </Box>
          </Box>
        )}

        {live.length > 0 && (
          <Box flexDirection="column">
            <Text dimColor bold>ACTIVE · {live.length}</Text>
            {cards(live)}
          </Box>
        )}

        {planned.length > 0 && (
          <Box flexDirection="column">
            <Text dimColor bold>SCHEDULED · {planned.length}</Text>
            {planned.map(plan)}
          </Box>
        )}

        {/* the timeline after the cards, and only where there is room for it */}
        {(Svg || Client) && !isNarrow && lanes.length > 0 && (
          <Box flexDirection="column">
            <Text dimColor bold>TIMELINE</Text>
            {Svg
              ? (() => {
                // drawnClock is rounded (see above), so a redraw within a step keeps the drawing as it is
                const source = timelineSvg(lanes, drawnClock, timelineWidth(cols), live.length ? heldWindow : undefined)
                // its own size, given: a frame left to size itself stops at about 150 px
                // high and shrinks a taller drawing, text and all
                const [tlW, tlH] = svgSize(source)
                return (
                  <Svg
                    key="timeline"
                    source={source}
                    alt={`Timeline: ${lanes.map(l => l.label).join(', ')}`}
                    width={tlW}
                    height={tlH}
                    isInteractive
                  />
                )
              })()
              : Client && <Client key="timeline" module="./live.tsx" props={{ part: 'timeline', lanes, offset }} width="100%" />}
          </Box>
        )}

        {done.length > 0 && (
          <Box flexDirection="column">
            {/* one row: the heading, Clear beside it, then the heads of the columns below */}
            <Box flexDirection="row" gap={1}>
              <Box flexDirection="row" flexShrink={1} minWidth={0}>
                <Text dimColor bold wrap="truncate-end">DONE · {done.length}{sharedModel ? ` · ${sharedModel}` : ''}</Text>
              </Box>
              <Button key="clear" label={isArmed === 'clear' ? `Sure? Clear ${done.length}` : 'Clear'} variant={isArmed === 'clear' ? 'primary' : undefined} plain dimColor={isArmed !== 'clear'} onPress={clear} />
              <Box flexGrow={1} />
              {!isNarrow && col('time', 8, 'h-time')}
              {showTools && col('tools', 6, 'h-tools')}
              {showTools && col('tokens', 7, 'h-tok')}
              {showCost && col('cost', 7, 'h-cost')}
            </Box>
            {shown.map(row)}
            {done.length > 5 && (
              <Button key="more" label={isAll ? 'Show fewer' : `Show ${Math.min(done.length, 30) - 5} more`} plain dimColor onPress={() => update($, showAll, v => !v)} />
            )}
          </Box>
        )}
      </Box>
    )
  })

  // ---------------------------------------------------------------- the band

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    // Stacked under whatever another mod draws here, so neither hides the
    // other.
    const below = await next(e)
    const live = ((await read($, tasks)) as Task[]).filter(isLive)

    const table = $.ui.resolve(e)
    const { Box, Text, Button } = table

    // Nothing running: a quiet button that opens the deck stays, so the panel
    // never takes typing /taskdeck. It sits at the trailing edge, level with the
    // band's first row, rather than on a line of its own where the native
    // button's inset knocks it out of line with the text above.
    if (live.length === 0) {
      const quiet = <Button key="open" label="Background jobs" plain dimColor onPress={() => void togglePane($)} />
      return hasContent(below) ? (
        // nowrap + a shrinkable left column: a desktop row wraps by default,
        // which would drop the button onto a line of its own.
        <Box flexDirection="row" flexWrap="nowrap" justifyContent="space-between" alignItems="flex-start" gap={2}>
          {/* No minWidth here: the engine refuses another mod's row under a Box with it. */}
          <Box flexDirection="column" flexGrow={1} flexShrink={1}>
            {below}
          </Box>
          <Box flexShrink={0}>{quiet}</Box>
        </Box>
      ) : (
        <Box flexDirection="row" justifyContent="flex-end">
          {quiet}
        </Box>
      )
    }
    const Client = 'Client' in table ? table.Client : undefined
    const Svg = e.surface !== 'terminal' && 'Svg' in table ? table.Svg : undefined
    const offset = (await $.clock.now()) - Date.now()
    const isNarrow = (e.props.bodyColumns ?? 80) < 50

    const parts = (
      [
        ['agent', 'agent', 'agents'],
        ['server', 'server', 'servers'],
        ['shell', 'shell', 'shells'],
        ['monitor', 'monitor', 'monitors'],
      ] as const
    )
      .map(([k, one, many]) => [k, live.filter(t => lookOf(t) === k).length, one, many] as const)
      .filter(([, n]) => n > 0)
    const ports = live.filter(t => t.port !== undefined).map(t => `:${t.port}`)
    const lead = live[0]

    const row = (
      <Box flexDirection="row" gap={1} {...(Svg ? { alignItems: 'center' as const } : {})}>
        {Svg && lead
          ? <Svg key="band-orbit" source={orbitSvg(live.map(colorOf))} alt={`${live.length} background ${live.length === 1 ? 'job' : 'jobs'} running`} width={ORBIT_SIZE} height={ORBIT_SIZE} isInteractive />
          : Client && lead
          ? <Client key="band-spin" module="./live.tsx" props={{ part: 'spin', color: colorOf(lead), offset }} />
          : <Text color={lead ? colorOf(lead) : 'subtle'}>●</Text>}
        {isNarrow
          ? <Text>{live.length} {live.length === 1 ? 'job' : 'jobs'} running</Text>
          : parts.map(([k, n, one, many]) => (
              <Text color={KIND_COLOR[k]}>{n} {n === 1 ? one : many}</Text>
            ))}
        {!isNarrow && ports.length > 0 && <Text dimColor>{ports.join(' ')}</Text>}
        <Button key="open" label="Show" plain onPress={() => void togglePane($)} />
      </Box>
    )

    return hasContent(below) ? (
      <Box flexDirection="column">
        {below}
        {row}
      </Box>
    ) : row
  })
}
