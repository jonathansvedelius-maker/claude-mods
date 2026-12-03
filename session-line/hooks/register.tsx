import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Anim, Ctx, Step, StepStatus } from '../types'
import { BAR_H, CTX_W, ctxSvg, taskGeometry, taskSvg } from './bars'

const ctxAtom = atom({ plugin: 'session-line', key: 'ctx' } as const, null)
const stepsAtom = atom({ plugin: 'session-line', key: 'steps' } as const, [])
const animAtom = atom({ plugin: 'session-line', key: 'anim' } as const, { ctxFrom: 0, ctxAt: 0, doneFrom: 0, doneAt: 0 })

/** How long after a change a bar still plays its change animation. */
const ANIM_MS = 1500

const PLAN_TOOL = 'mcp__ccd_turn__update_plan'
const WRAP_TOOL = 'mcp__ccd_turn__wrap_up'

const TRACK = '#3f3f46'
const DONE = '#22c55e'

// ------------------------------------------------------------------ helpers

/** 950 → "950", 95_700 → "95.7K", 1_000_000 → "1M". */
export const fmtTokens = (n: number): string => {
  const trim = (x: number) => x.toFixed(1).replace(/\.0$/, '')
  if (n >= 1_000_000) return `${trim(n / 1_000_000)}M`
  if (n >= 1_000) return `${trim(n / 1_000)}K`
  return String(Math.round(n))
}

/** Purple under 50 %, yellow from 50 %, red from 80 %, as taskdeck's meter. */
export const ctxTone = (pct: number): string => (pct >= 80 ? '#ef4444' : pct >= 50 ? '#eab308' : '#a78bfa')

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

type PlanItem = { content?: unknown; status?: unknown }
type PlanInput = { items?: unknown; advance?: unknown; done?: unknown; start?: unknown }

const asStatus = (v: unknown): StepStatus =>
  v === 'in_progress' || v === 'completed' ? v : 'pending'

/** The app's task list after one update_plan call, by the tool's own rules. */
export const applyPlan = (steps: Step[], input: PlanInput): Step[] => {
  if (Array.isArray(input.items)) {
    return (input.items as PlanItem[]).map((it, i) => ({
      id: `p${i}`,
      title: String(it?.content ?? ''),
      status: asStatus(it?.status),
    }))
  }
  const next = steps.map(s => ({ ...s }))
  if (input.advance === true) {
    const cur = next.findIndex(s => s.status === 'in_progress')
    const curStep = next[cur]
    if (curStep) curStep.status = 'completed'
    const nxtStep = next.find((s, i) => i > cur && s.status === 'pending')
    if (nxtStep) nxtStep.status = 'in_progress'
  }
  if (Array.isArray(input.done)) {
    for (const n of input.done) {
      const s = next[Number(n) - 1]
      if (s) s.status = 'completed'
    }
  }
  if (typeof input.start === 'number') {
    const s = next[input.start - 1]
    if (s) s.status = 'in_progress'
  }
  return next
}

export const progressOf = (steps: Step[]) => {
  const done = steps.filter(s => s.status === 'completed').length
  const current = steps.find(s => s.status === 'in_progress')
  return { done, total: steps.length, current }
}

// ------------------------------------------------------------------ hooks

// The auto-compact window, when it is smaller than the model's: the session
// compacts there, so that is the limit the bar measures against. Read from the
// /context breakdown, which `summary` estimates locally with no request sent.
let compactWindow: number | undefined
let compactReadAt = -Infinity
const COMPACT_EVERY_MS = 60_000

/** Re-reads the auto-compact window, at most once a minute unless `force`. */
async function readCompactWindow($: EngineInterface, force = false) {
  const now = await $.clock.now()
  if (!force && now - compactReadAt < COMPACT_EVERY_MS) return
  compactReadAt = now
  try {
    const { context } = await $.session.usage({ breakdown: 'summary' })
    const limit = context.breakdown?.rawMaxTokens
    compactWindow = limit && limit > 0 && limit < context.window ? limit : undefined
  } catch {
    // no breakdown here: keep the model's window
  }
}

/** Keeps the latest context reading for the line. */
async function remember($: EngineInterface, c: { percent?: number; tokens?: number; window: number }) {
  if (c.tokens === undefined || !c.window) return
  const window = compactWindow ?? c.window
  const percent = compactWindow ? Math.round((c.tokens / compactWindow) * 100) : (c.percent ?? Math.round((c.tokens / c.window) * 100))
  const ctx: Ctx = { percent, tokens: c.tokens, window, ...(compactWindow ? { isCompactWindow: true } : {}) }
  const old = (await read($, ctxAtom)) as Ctx | null
  await update($, ctxAtom, () => ctx)
  if (old && old.percent !== percent) {
    const now = await $.clock.now()
    await update($, animAtom, a => ({ ...(a as Anim), ctxFrom: old.percent, ctxAt: now }))
  }
}

/** Changes the task list and notes how many steps were done before, so the
 * bar can fill in what just finished. A new list (`fresh`) starts still. */
async function changeSteps($: EngineInterface, fn: (old: Step[]) => Step[], fresh = false) {
  const old = (await read($, stepsAtom)) as Step[]
  const next = fn(old)
  await update($, stepsAtom, () => next)
  const before = progressOf(old).done
  const after = progressOf(next).done
  const now = await $.clock.now()
  if (fresh) await update($, animAtom, a => ({ ...(a as Anim), doneFrom: after, doneAt: 0 }))
  else if (after !== before) await update($, animAtom, a => ({ ...(a as Anim), doneFrom: before, doneAt: now }))
}


export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    try {
      await readCompactWindow($, true)
      await remember($, (await $.session.usage()).context)
    } catch {
      // no reading yet: the line waits for the first response
    }
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('context')) {
      await readCompactWindow($)
      await remember($, e.context)
    }
    return next(e)
  })

  // The desktop app's task list (update_plan / wrap_up).
  on('tool.call', { tool: PLAN_TOOL }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny === undefined && ran.isError !== true) {
      await changeSteps($, old => applyPlan(old, e as unknown as PlanInput), Array.isArray((e as unknown as PlanInput).items))
    }
    return ran
  })

  on('tool.call', { tool: WRAP_TOOL }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny === undefined) {
      await changeSteps($, old => old.map(s => ({ ...s, status: 'completed' as const })))
    }
    return ran
  })

  // The CLI's task tools, for sessions outside the app.
  on('tool.call', { tool: 'TodoWrite' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny === undefined && ran.isError !== true) {
      await changeSteps($, () =>
        e.todos.map((t, i) => ({ id: `t${i}`, title: t.status === 'in_progress' ? t.activeForm || t.content : t.content, status: t.status })),
      )
    }
    return ran
  })

  on('tool.call', { tool: 'TaskCreate' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny === undefined && ran.isError !== true) {
      const id = (ran.result as { task?: { id?: string } } | undefined)?.task?.id
      if (id) await changeSteps($, old => [...old, { id: `k${id}`, title: e.subject, status: 'pending' as const }])
    }
    return ran
  })

  on('tool.call', { tool: 'TaskUpdate' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny === undefined && ran.isError !== true) {
      const key = `k${e.taskId}`
      await changeSteps($, old =>
        e.status === 'deleted'
          ? old.filter(s => s.id !== key)
          : old.map(s =>
              s.id === key ? { ...s, title: e.subject ?? s.title, status: (e.status ?? s.status) as StepStatus } : s,
            ),
      )
    }
    return ran
  })

  // ---------------------------------------------------------------- the line

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const below = await next(e)
    const ctx = (await read($, ctxAtom)) as Ctx | null
    const steps = (await read($, stepsAtom)) as Step[]
    const anim = (await read($, animAtom)) as Anim
    const now = await $.clock.now()
    const table = $.ui.resolve(e)
    const { Box, Text } = table
    const Svg = e.surface !== 'terminal' && 'Svg' in table ? table.Svg : undefined
    const isNarrow = (e.props.bodyColumns ?? 80) < 60

    // The terminal's bar: coloured boxes, no animation.
    const boxBar = (pct: number, color: string) => (
      <Box width={10} height={1} flexShrink={0} flexDirection="row" backgroundColor={TRACK}>
        {pct > 0 && <Box width={`${Math.min(100, Math.max(6, pct))}%`} height={1} backgroundColor={color} />}
      </Box>
    )

    const ctxBar = (c: Ctx) => {
      if (!Svg) return boxBar(c.percent, ctxTone(c.percent))
      const isMoving = now - anim.ctxAt < ANIM_MS
      return (
        <Svg
          source={ctxSvg(c.percent, isMoving ? anim.ctxFrom : c.percent, isMoving)}
          alt={c.isCompactWindow ? `Context ${c.percent}% of the auto-compact window` : `Context ${c.percent}% used`}
          width={CTX_W}
          height={BAR_H}
          isInteractive
        />
      )
    }

    const ctxRow = ctx && (
      <Box key="ctx" flexDirection="row" alignItems="center" gap={1} flexShrink={0}>
        <Text dimColor>Context</Text>
        {ctxBar(ctx)}
        <Text>{ctx.percent}%</Text>
        {!isNarrow && <Text dimColor>· {fmtTokens(ctx.tokens)} / {fmtTokens(ctx.window)}</Text>}
      </Box>
    )

    const p = progressOf(steps)
    const taskBar = () => {
      if (!Svg) return boxBar(Math.round((p.done / p.total) * 100), DONE)
      const isMoving = now - anim.doneAt < ANIM_MS
      return (
        <Svg
          source={taskSvg(steps.map(s => s.status), isMoving ? anim.doneFrom : p.done, isMoving)}
          alt={`Tasks ${p.done} of ${p.total} done`}
          width={taskGeometry(p.total).width}
          height={BAR_H}
          isInteractive
        />
      )
    }

    const taskRow = p.total > 0 && (
      <Box key="tasks" flexDirection="row" alignItems="center" gap={1} flexShrink={1} minWidth={0} overflow="hidden">
        <Text dimColor>Tasks</Text>
        {taskBar()}
        <Text>{p.done}/{p.total}</Text>
        {p.current && !isNarrow && (
          <Box flexShrink={1} minWidth={0} overflow="hidden">
            <Text dimColor wrap="truncate-end">· {clip(p.current.title, 60)}</Text>
          </Box>
        )}
        {!p.current && p.done === p.total && <Text color="success">✓</Text>}
      </Box>
    )

    if (!ctxRow && !taskRow) return below

    const row = (
      <Box flexDirection="row" flexWrap="nowrap" alignItems="center" gap={3} overflow="hidden">
        {ctxRow}
        {taskRow}
      </Box>
    )
    return below ? (
      <Box flexDirection="column">
        {below}
        {row}
      </Box>
    ) : row
  })
}
