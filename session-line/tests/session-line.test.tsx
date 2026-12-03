import { expect, test } from 'claude-code/testing'

import { ctxSvg, taskSvg } from '../hooks/bars'
import { applyPlan, fmtTokens } from '../hooks/register'

const BAND = {
  plugin: 'session-line',
  component: 'AbovePrompt',
  props: { hasSurvey: false, bodyColumns: 100 },
} as const

test('formats tokens like the app does', async () => {
  expect(fmtTokens(95_700)).toBe('95.7K')
  expect(fmtTokens(1_000_000)).toBe('1M')
  expect(fmtTokens(950)).toBe('950')
})

test('follows update_plan: items, advance, done/start', async () => {
  let s = applyPlan([], {
    items: [
      { content: 'A', status: 'in_progress' },
      { content: 'B', status: 'pending' },
      { content: 'C', status: 'pending' },
    ],
  })
  s = applyPlan(s, { advance: true })
  expect(s.map(x => x.status).join()).toBe('completed,in_progress,pending')
  s = applyPlan(s, { done: [2], start: 3 })
  expect(s.map(x => x.status).join()).toBe('completed,completed,in_progress')
})

test('the line shows context and task progress', async ($, on) => {
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { tokens: 95_700, window: 1_000_000, percent: 10 }, rateLimits: [] } }))
  on('tool.call', () => ({ result: {} }))
  on('clock.now', () => ({ value: 1_000_000 }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({
    tool: 'mcp__ccd_turn__update_plan',
    items: [
      { content: 'Build it', status: 'completed' },
      { content: 'Test it', status: 'in_progress' },
    ],
  } as never)

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface } as never)
    expect((await ui.find({ type: 'Text', text: /10%/ }))?.text).toBe('10%')
    expect((await ui.find({ type: 'Text', text: /1\/2/ }))?.text).toBe('1/2')
    expect((await ui.find({ type: 'Text', text: /Test it/ }))?.text).toContain('Test it')
    await ui.unmount()
  }
})

test('desktop draws SVG bars, the terminal box bars', async ($, on) => {
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { tokens: 600_000, window: 1_000_000, percent: 60 }, rateLimits: [] } }))
  on('tool.call', () => ({ result: {} }))
  on('clock.now', () => ({ value: 1_000_000 }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'mcp__ccd_turn__update_plan', items: [{ content: 'A', status: 'in_progress' }, { content: 'B', status: 'pending' }] } as never)
  await $.tool.call({ tool: 'mcp__ccd_turn__update_plan', advance: true } as never)

  const desk = await $.ui.mount({ ...BAND, surface: 'desktop' } as never)
  const svgs = await desk.findAll({ type: 'Svg' })
  expect(svgs.length).toBe(2)
  await desk.unmount()

  const term = await $.ui.mount({ ...BAND, surface: 'terminal' } as never)
  expect((await term.findAll({ type: 'Svg' })).length).toBe(0)
  expect((await term.find({ type: 'Text', text: /1\/2/ }))?.text).toBe('1/2')
  await term.unmount()
})

test('svg markup: segments, animation only on change', async () => {
  const still = taskSvg(['completed', 'in_progress', 'pending'], 1, false)
  expect(still.startsWith('<svg')).toBe(true)
  expect(still.includes('from="0"')).toBe(false)
  const moving = taskSvg(['completed', 'completed', 'completed'], 2, true)
  expect(moving.includes('from="0"')).toBe(true)
  expect(ctxSvg(40, 40, false).includes('<animate attributeName="width"')).toBe(false)
  expect(ctxSvg(40, 20, true).includes('<animate attributeName="width"')).toBe(true)
})

test('with an auto-compact window under the model\'s, the bar measures against it', async ($, on) => {
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  // a 1M model that compacts at 400K: only the /context breakdown says so
  on('session.usage', (_, e) => ({
    value: {
      startedAt: 0,
      context: {
        tokens: 326_100,
        window: 1_000_000,
        percent: 33,
        ...((e as { breakdown?: string }).breakdown ? { breakdown: { rawMaxTokens: 400_000, maxTokens: 400_000, totalTokens: 326_100, autocompactSource: 'settings', percentage: 82, categories: [], gridRows: [], model: 'x' } } : {}),
      },
      rateLimits: [],
    },
  }) as never)
  on('clock.now', () => ({ value: 1_000_000 }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface } as never)
    expect((await ui.find({ type: 'Text', text: /%$/ }))?.text).toBe('82%')
    expect((await ui.find({ type: 'Text', text: /326\.1K/ }))?.text).toContain('326.1K / 400K')
    await ui.unmount()
  }
})

test('with no smaller auto-compact window, the model\'s window stays', async ($, on) => {
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', (_, e) => ({
    value: {
      startedAt: 0,
      context: {
        tokens: 326_100,
        window: 1_000_000,
        percent: 33,
        ...((e as { breakdown?: string }).breakdown ? { breakdown: { rawMaxTokens: 1_000_000, maxTokens: 1_000_000, totalTokens: 326_100, autocompactSource: 'auto', percentage: 33, categories: [], gridRows: [], model: 'x' } } : {}),
      },
      rateLimits: [],
    },
  }) as never)
  on('clock.now', () => ({ value: 1_000_000 }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' } as never)
  expect((await ui.find({ type: 'Text', text: /%$/ }))?.text).toBe('33%')
  expect((await ui.find({ type: 'Text', text: /326\.1K/ }))?.text).toContain('326.1K / 1M')
  await ui.unmount()
})
