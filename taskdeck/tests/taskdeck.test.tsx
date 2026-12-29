import { expect, mock, test } from 'claude-code/testing'

import { clawdFrame } from '../hooks/live'
import { clawdSvg, HAT_SPRITES, meterSvg, orbitSvg, pulseSvg, spinnerSvg, statusSvg, runTime, timelineSvg, timelineWidth, timelineWindow, xml } from '../hooks/svg'
import { svgSize, activityOf, capped, costOf, ctxPct, ctxTone, fmtCost, windowOf, isTaskOutput, stripAnsi, hatOf, prettyModel, elapsed, firstLine, essence, notificationsIn, outputPathFrom, sortOf, tailOf, portFromCommand, portFromOutput, toStatus } from '../hooks/register'

// loosely typed: the mount target's props (scroll, view) are the engine's to fill
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const PANE: any = {
  component: 'Pane',
  requestId: 'taskdeck',
  props: { title: 'Background jobs', isFocused: false, bodyColumns: 80, placement: 'dock' },
}

test('helpers read ports, output paths and notifications', async () => {
  expect(portFromCommand('npm run dev -- --port 4100')).toBe(4100)
  expect(portFromCommand('PORT=8080 node server.js')).toBe(8080)
  expect(portFromCommand('npx vite')).toBe(5173)
  expect(portFromCommand('ls -la')).toBe(undefined)
  expect(outputPathFrom('Output is being written to: /private/tmp/claude-501/-Users-x/abc-123/tasks/b1.output')).toBe('/private/tmp/claude-501/-Users-x/abc-123/tasks/b1.output')
  // a path outside Claude Code's tasks folder is never read
  expect(outputPathFrom('Output is being written to: /etc/passwd')).toBe(undefined)
  expect(outputPathFrom('see /Users/me/.ssh/id_rsa.output')).toBe(undefined)
  expect(isTaskOutput('/private/tmp/claude-501/a/b/tasks/../../../../etc/x.output')).toBe(false)
  expect(stripAnsi('\x1b]8;;http://evil\x07click\x1b]8;;\x07 \x1b[31mred\x1b[0m\x07')).toBe('click red')
  expect(notificationsIn('<task-notification>\n<task-id>b1</task-id>\n<status>failed</status>\n</task-notification>')).toEqual([{ id: 'b1', status: 'failed' }])
  expect(elapsed(125_000)).toBe('2m 05s')
  expect(portFromCommand('ssh -p 22 host')).toBe(undefined)
  expect(portFromCommand('git log -p 10')).toBe(undefined)
  expect(portFromCommand('curl localhost:3000/health')).toBe(undefined)
  expect(portFromCommand('npx vite build')).toBe(undefined)
  expect(portFromCommand('cd /tmp/x && python3 -u -m http.server 5173 --bind 127.0.0.1')).toBe(5173)
  expect(essence('mkdir -p /a && cd /a && npm run dev')).toBe('npm run dev')
  expect(portFromOutput('connecting to db at localhost:5432\n  ➜  Local:   http://localhost:5173/')).toBe(5173)
  expect(toStatus('failed')).toBe('failed')
  expect(toStatus('stopped')).toBe('killed')
  const many = Array.from({ length: 61 }, (_, i) => ({ id: `t${i}`, kind: 'shell', title: 't', status: i === 0 ? 'running' : 'completed', startedAt: i, endedAt: i + 1 }) as const)
  const kept = capped([...many])
  expect(kept.length).toBe(60)
  expect(kept.some(t => t.id === 't0')).toBe(true)
})

test('a background shell shows as a live server card, then as stopped', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('tool.call', { tool: 'TaskStop' }, () => ({ result: { message: 'stopped', task_id: 'b42', task_type: 'local_bash' }, text: 'stopped' }))
  on('tool.call', { tool: 'Bash' }, () => ({
    result: { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 'b42' },
    text: 'Command running in background with ID: b42.',
  }))
  await $.tool.call({ tool: 'Bash', command: 'npm run dev -- --port 4100', description: 'Dev server', run_in_background: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ plugin: 'taskdeck', surface, ...PANE })
    expect(await ui.find({ type: 'Text', text: /Dev server/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Server/ })).toBeDefined()
    await ui.unmount()
  }

  await $.tool.call({ tool: 'TaskStop', task_id: 'b42' })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ plugin: 'taskdeck', surface, ...PANE })
    expect(await ui.find({ type: 'Text', text: /DONE · 1/ })).toBeDefined()
    await ui.unmount()
  }

  const ui = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE })
  await ui.press({ key: 'clear' })
  expect((await ui.find({ type: 'Button', key: 'clear' }))?.text).toMatch(/Sure\? Clear 1/)
  expect(await ui.find({ type: 'Text', text: /Dev server/ })).toBeDefined()
  await ui.press({ key: 'clear' })
  expect(await ui.find({ type: 'Text', text: /Dev server/ })).toBe(undefined)
})

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const BAND: any = {
  component: 'AbovePrompt',
  props: { hasSurvey: false, isWorking: false, maxRows: 4, bodyColumns: 80, scroll: { top: 0 }, view: {} },
}

// Svg nodes carry no key in the mounted tree: find one by what it says
type Found = { props?: unknown }
const svgBy = async (ui: { findAll: (q: { type: string }) => Promise<Found[]> }, alt: RegExp) =>
  (await ui.findAll({ type: 'Svg' })).find(n => alt.test(String((n.props as { alt?: string } | undefined)?.alt ?? '')))

const bgShell = {
  result: { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 'b7' },
  text: 'Command running in background with ID: b7.',
}

test("the band stacks under another mod's band", async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('tool.call', { tool: 'Bash' }, () => bgShell)
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    return <Box><Text>other-mod-row</Text></Box>
  })
  await $.tool.call({ tool: 'Bash', command: 'npx vite', description: 'Vite', run_in_background: true })
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ plugin: 'taskdeck', surface, ...BAND })
    expect(await ui.find({ type: 'Text', text: /other-mod-row/ })).toBeDefined()
    expect(await ui.find({ type: 'Button', key: 'open' })).toBeDefined()
    await ui.unmount()
  }
})

test('the band fills an empty one, and a live card ticks in its own Client', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('tool.call', { tool: 'Bash' }, () => bgShell)
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Box } = $.ui.resolve(e)
    return <Box />
  })
  await $.tool.call({ tool: 'Bash', command: 'npx vite', description: 'Vite', run_in_background: true })
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ plugin: 'taskdeck', surface, ...BAND })
    expect(await ui.find({ type: 'Button', key: 'open' })).toBeDefined()
    await ui.unmount()
  }
  const pane = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE })
  expect(await pane.find({ type: 'Client', key: 'time-b7' })).toBeDefined()
  expect(await pane.find({ type: 'Text', text: /^\d+s$/, in: 'time-b7' })).toBeDefined()
})

test('pressing Stoppa moves the card to the finished list', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('tool.call', { tool: 'Bash' }, () => bgShell)
  on('tool.call', { tool: 'TaskStop' }, () => ({ result: { message: 'stopped', task_id: 'b7', task_type: 'local_bash' }, text: 'stopped' }))
  for (const surface of ['terminal', 'desktop'] as const) {
    await $.tool.call({ tool: 'Bash', command: 'npx vite', description: 'Vite', run_in_background: true })
    const ui = await $.ui.mount({ plugin: 'taskdeck', surface, ...PANE })
    expect(await ui.find({ type: 'Button', key: 'stop-b7' })).toBeDefined()
    await ui.press({ key: 'stop-b7' })
    // the first press only arms it
    expect((await ui.find({ type: 'Button', key: 'stop-b7' }))?.text).toMatch(/Sure/)
    await ui.press({ key: 'stop-b7' })
    expect(await ui.find({ type: 'Text', text: /DONE · 1/ })).toBeDefined()
    expect(await ui.find({ type: 'Button', key: 'stop-b7' })).toBe(undefined)
    await ui.unmount()
    if (surface === 'terminal') {
      // clear twice so the desktop round starts from nothing
      const again = await $.ui.mount({ plugin: 'taskdeck', surface, ...PANE })
      await again.press({ key: 'clear' })
      await again.press({ key: 'clear' })
      await again.unmount()
    }
  }
})

test('agent activity lines and answers read well', async () => {
  expect(activityOf('Read', { file_path: '/a/b/register.tsx' })).toBe('Reading register.tsx')
  expect(activityOf('Grep', { pattern: 'TaskStop' })).toBe('Searching "TaskStop"')
  expect(activityOf('Bash', { command: 'cd /x && npm test' })).toBe('Running npm test')
  expect(activityOf('mcp__playwright__browser_click', {})).toBe('MCP playwright · browser_click')
  expect(firstLine('\n## Sammanfattning\n**Alla fem** mods finns.')).toBe('Sammanfattning')
})

test('a scheduled wakeup shows with a live countdown', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('tool.call', { tool: 'ScheduleWakeup' }, () => ({
    result: { scheduledFor: 1_700_000_300_000, clampedDelaySeconds: 300, wasClamped: false },
    text: 'scheduled',
  }))
  await $.tool.call({ tool: 'ScheduleWakeup', delaySeconds: 300, reason: 'Check the CI run', prompt: '/loop check ci' })
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ plugin: 'taskdeck', surface, ...PANE })
    expect(await ui.find({ type: 'Text', text: /SCHEDULED · 1/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Check the CI run/ })).toBeDefined()
    expect(await ui.find({ type: 'Client', key: 'count-wakeup' })).toBeDefined()
    await ui.unmount()
  }
})

test('models read short and each kind of work wears its own hat', async () => {
  expect(prettyModel('claude-sonnet-5-5')).toBe('Sonnet 5.5')
  expect(prettyModel('claude-opus-5-5[1m]')).toBe('Opus 5.5')
  expect(prettyModel('haiku')).toBe('Haiku')
  const agent = (type: string) => ({ id: 'a', kind: 'agent', title: 't', detail: type, status: 'running', startedAt: 0 }) as const
  expect(hatOf(agent('Explore'))).toBe('explorer')
  expect(hatOf(agent('test-reviewer'))).toBe('detective')
  expect(hatOf(agent('security-review'))).toBe('knight')
  expect(hatOf(agent('ba-story-writer'))).toBe('scholar')
  expect(hatOf(agent('statusline-setup'))).toBe('cap')
  expect(hatOf(agent('claude-code-guide'))).toBe('wizard')
  expect(hatOf(agent('e2e-tester'))).toBe('propeller')
  expect(hatOf(agent('Plan'))).toBe('tophat')
  expect(hatOf(agent('general-purpose'))).toBe('hardhat')
  expect(hatOf({ id: 's', kind: 'shell', title: 's', status: 'running', startedAt: 0, port: 5173 })).toBe('chef')
})

test('the pane fits its width: mascots from medium up, two cards abreast when wide', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('tool.call', { tool: 'Bash' }, () => bgShell)
  await $.tool.call({ tool: 'Bash', command: 'npx vite', description: 'Vite', run_in_background: true })
  const at = (bodyColumns: number) => ({ ...PANE, props: { ...PANE.props, bodyColumns } })
  for (const surface of ['terminal', 'desktop'] as const) {
    // the terminal ticks its parts in a Client; the desktop draws them as Svg
    const isTerm = surface === 'terminal'
    const mascotIn = async (ui: Parameters<typeof svgBy>[0] & { find: (q: object) => Promise<unknown> }) =>
      isTerm ? ui.find({ type: 'Client', key: 'mascot-b7' }) : svgBy(ui, /^Clawd/)
    const spinIn = async (ui: Parameters<typeof svgBy>[0] & { find: (q: object) => Promise<unknown> }) =>
      isTerm ? ui.find({ type: 'Client', key: 'spin-b7' }) : svgBy(ui, /^running$/)
    // the smallest dock drops the mascot for a spinner; a narrow one keeps the small mascot
    const tiny = await $.ui.mount({ plugin: 'taskdeck', surface, ...at(26) })
    expect(await mascotIn(tiny)).toBe(undefined)
    expect(await spinIn(tiny)).toBeDefined()
    await tiny.unmount()
    const narrow = await $.ui.mount({ plugin: 'taskdeck', surface, ...at(34) })
    expect(await mascotIn(narrow)).toBeDefined()
    await narrow.unmount()
    const wide = await $.ui.mount({ plugin: 'taskdeck', surface, ...at(120) })
    expect(await mascotIn(wide)).toBeDefined()
    expect(await wide.find({ type: 'Box', key: 'cell-b7' })).toBeDefined()
    // half blocks on the terminal: two rows of six cells
    if (isTerm) expect((await wide.findAll({ type: 'Text', in: 'mascot-b7' })).length).toBe(12)
    await wide.unmount()
  }
})

test('a spawned agent gets its card at once, with its type, model and hat', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('agent.spawn', () => ({ model: 'claude-haiku-5-5', agentId: 'ag1' }))
  await $.agent.spawn({ subagentType: 'Explore', prompt: 'p', description: 'Map the hooks' } as never)
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ plugin: 'taskdeck', surface, ...PANE })
    expect(await ui.find({ type: 'Text', text: /Map the hooks/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: 'Explore' })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Haiku 5\.5/ })).toBeDefined()
    expect(surface === 'terminal' ? await ui.find({ type: 'Client', key: 'mascot-ag1' }) : await svgBy(ui, /^Clawd/)).toBeDefined()
    await ui.unmount()
  }
})

test('stopping that is refused says why and keeps the card live', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  const toasts: string[] = []
  on('tool.call', { tool: 'Bash' }, () => bgShell)
  on('tool.call', { tool: 'TaskStop' }, () => ({ deny: 'not now' }))
  on('ui.toast', ($, e) => { toasts.push(e.text); return { value: undefined } as never })
  await $.tool.call({ tool: 'Bash', command: 'npx vite', description: 'Vite', run_in_background: true })
  const ui = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE })
  await ui.press({ key: 'stop-b7' })
  await ui.press({ key: 'stop-b7' })
  expect(toasts.some(t => /refused/.test(t))).toBe(true)
  expect(await ui.find({ type: 'Text', text: /ACTIVE · 1/ })).toBeDefined()
})

test('cron jobs come and go, a stopped loop clears its wakeup, a monitor gets a card', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('tool.call', { tool: 'CronCreate' }, () => ({ result: { id: 'c1', humanSchedule: 'every 5 minutes', recurring: true }, text: 'ok' }))
  on('tool.call', { tool: 'CronDelete' }, () => ({ result: { id: 'c1' }, text: 'ok' }))
  on('tool.call', { tool: 'ScheduleWakeup' }, (_$, e) => ({
    result: e.stop ? { scheduledFor: 0, clampedDelaySeconds: 0, wasClamped: false, stopped: true } : { scheduledFor: 1_700_000_120_000, clampedDelaySeconds: 120, wasClamped: false },
    text: 'ok',
  }))
  on('tool.call', { tool: 'Monitor' }, () => ({ result: { taskId: 'm1', timeoutMs: 300000 }, text: 'ok' }))
  await $.tool.call({ tool: 'CronCreate', cron: '*/5 * * * *', prompt: 'Check the build' })
  await $.tool.call({ tool: 'ScheduleWakeup', delaySeconds: 120, reason: 'Wait for CI', prompt: '/loop ci' })
  await $.tool.call({ tool: 'Monitor', description: 'Watch the log', timeout_ms: 300000, command: 'tail -f x.log' })
  const ui = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE })
  expect(await ui.find({ type: 'Text', text: /SCHEDULED · 2/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /every 5 minutes/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Watch the log/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'Monitor' })).toBeDefined()
  await $.tool.call({ tool: 'CronDelete', id: 'c1' })
  await $.tool.call({ tool: 'ScheduleWakeup', stop: true })
  expect(await ui.find({ type: 'Text', text: /SCHEDULED/ })).toBe(undefined)
})

test('the band keeps a quiet open button when nothing runs, and hides behind a survey', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('tool.call', { tool: 'Bash' }, () => bgShell)
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Box } = $.ui.resolve(e)
    return <Box />
  })
  const ui = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...BAND })
  expect((await ui.find({ type: 'Button', key: 'open' }))?.text).toMatch(/Background jobs/)
  await ui.unmount()
  await $.tool.call({ tool: 'Bash', command: 'npx vite', description: 'Vite', run_in_background: true })
  const survey = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...BAND, props: { ...(BAND as { props: object }).props, hasSurvey: true } } as never)
  expect(await survey.find({ type: 'Button', key: 'open' })).toBe(undefined)
})

test('a pane opened unasked that waits undrawn opens on the first press, not closes', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  const did: string[] = []
  let isPlaced = false
  on('ui.panes', () => ({ value: [{ id: 'taskdeck', title: 'Background jobs', isShown: false, isFocused: false, isPlaced }] }))
  on('ui.open', () => {
    did.push('open')
    isPlaced = true
    return { value: { isPlaced: true } }
  })
  on('ui.close', () => {
    did.push('close')
    isPlaced = false
    return { value: undefined }
  })
  const ui = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...BAND })
  // open in the engine's record but undrawn: the press places it
  await ui.press({ key: 'open' })
  expect(did).toEqual(['open'])
  // drawn now: the next press closes it
  await ui.press({ key: 'open' })
  expect(did).toEqual(['open', 'close'])
})

test('a server whose health check answered still draws its pane, on every surface', async ($, on) => {
  // the health line once named its value `h`, shadowing JSX's own factory:
  // the pane threw as soon as a server had a health result
  const clock = mock.clock(on, { now: 1_700_000_000_000 })
  on('command.register', () => ({ value: { command: 'taskdeck' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: [] }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '200 0.012', stderr: '' } }))
  on('tool.call', { tool: 'Bash' }, () => ({
    result: { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 'srv' },
    text: 'Command running in background with ID: srv.',
  }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'python -m http.server 8765', description: 'Demo server', run_in_background: true })
  await clock.advance(5000)
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ plugin: 'taskdeck', surface, ...PANE })
    expect(await ui.find({ type: 'Text', text: /Demo server/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /responds 200/ })).toBeDefined()
    await ui.unmount()
  }
})

test('the cap drops the oldest finished first and never a live one', async () => {
  const t = (i: number, live: boolean) => ({ id: `t${i}`, kind: 'shell', title: 't', status: live ? 'running' : 'completed', startedAt: i, endedAt: live ? undefined : i + 1 }) as const
  const mixed = capped([t(0, false), t(1, false), ...Array.from({ length: 60 }, (_, i) => t(i + 2, true))])
  expect(mixed.map(x => x.id).slice(0, 2)).toEqual(['t2', 't3'])
  expect(mixed.length).toBe(60)
  const allLive = capped(Array.from({ length: 62 }, (_, i) => t(i, true)))
  expect(allLive.length).toBe(62)
  expect(elapsed(3_725_000)).toBe('1h 02m')
  expect(elapsed(-5)).toBe('0s')
})

test('Clawd walks while running, blinks, gets x-eyes on failure and greys out when stopped', async () => {
  const run0 = clawdFrame('explorer', 'run', 1)
  const run1 = clawdFrame('explorer', 'run', 2)
  expect(run0[3]![0]).not.toBe(run1[3]![0])
  expect(clawdFrame('explorer', 'done', 1)[3]![0]).toBe(clawdFrame('explorer', 'done', 2)[3]![0])
  expect(clawdFrame('hardhat', 'run', 12)[1]![0]).toBe('######')
  expect(clawdFrame('hardhat', 'fail', 1)[1]![0]).toBe('.#..#.')
  expect(clawdFrame('hardhat', 'stop', 1)[1]![1]).toBe('#71717a')
  // small enough to sit beside the text: six pixels by four
  expect(clawdFrame('hardhat', 'run', 1).every(([row]) => row.length === 6)).toBe(true)
  for (const hat of ['wizard', 'beanie', 'crown', 'headphones', 'chef', 'knight', 'scholar', 'cap'] as const) {
    expect(clawdFrame(hat, 'run', 1)).toHaveLength(4)
  }
})

test('a wide pane draws the timeline after the cards; a narrow one leaves it out', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('tool.call', { tool: 'Bash' }, () => bgShell)
  await $.tool.call({ tool: 'Bash', command: 'npx vite', description: 'Vite', run_in_background: true })
  const at = (bodyColumns: number) => ({ ...PANE, props: { ...PANE.props, bodyColumns } })
  const term = await $.ui.mount({ plugin: 'taskdeck', surface: 'terminal', ...at(80) })
  expect(await term.find({ type: 'Client', key: 'timeline' })).toBeDefined()
  expect(await term.find({ type: 'Text', text: 'Vite', in: 'timeline' })).toBeDefined()
  await term.unmount()
  // the desktop draws it as one Svg, its lanes named in the markup and the alt
  const wide = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...at(80) })
  const line = await svgBy(wide, /^Timeline/)
  // the frame gets the drawing's own size, so a tall one is not shrunk to the default frame
  const p = line?.props as { source?: string; width?: number; height?: number }
  expect([p.width, p.height]).toEqual(svgSize(String(p.source)))
  expect(p.height).toBeGreaterThan(0)
  expect(String((line?.props as { source?: string }).source)).toContain('>Vite</text>')
  expect(String((line?.props as { alt?: string }).alt)).toContain('Vite')
  await wide.unmount()
  const narrow = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...at(40) })
  expect(await svgBy(narrow, /^Timeline/)).toBe(undefined)
  expect(await narrow.find({ type: 'Text', text: /\$ npx vite/ })).toBeDefined()
})

test('only Claude Code task output paths pass, and every terminal control is stripped', async () => {
  // the '..' check on its own: this path matches the folder pattern
  expect(isTaskOutput('/tmp/claude-501/../b/tasks/x.output')).toBe(false)
  // paths that should pass
  expect(outputPathFrom('done, see /private/tmp/claude-501/-Users-x/s1/tasks/b2.output')).toBe('/private/tmp/claude-501/-Users-x/s1/tasks/b2.output')
  expect(outputPathFrom('Output is being written to: /tmp/claude-501/-Users-x/s1/tasks/b3.output.')).toBe('/tmp/claude-501/-Users-x/s1/tasks/b3.output')
  // OSC ended by ST, and one never ended (it takes the rest, the safe way)
  expect(stripAnsi('\x1b]8;;http://u\x1b\\link\x1b]8;;\x1b\\')).toBe('link')
  expect(stripAnsi('before\x1b]0;title without end')).toBe('before')
  // tab and newline stay; carriage return, DEL and hidden-cursor CSI go
  expect(stripAnsi('a\tb\nc\rd\x7fe\x1b[?25l')).toBe('a\tb\ncde')
  // the 8-bit forms: C1 CSI and OSC, and any stray C1 control
  expect(stripAnsi('\x9b31mred\x9b0m')).toBe('red')
  expect(stripAnsi('\x9d8;;http://u\x9clink')).toBe('link')
  expect(stripAnsi('x\x85y\x90z')).toBe('xyz')
})

test('a card clips what does not fit instead of spilling past its border', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('tool.call', { tool: 'Bash' }, () => bgShell)
  await $.tool.call({ tool: 'Bash', command: 'until ! pgrep -f "sleep 290" >/dev/null; do sleep 5; done; echo all done now', description: 'Wait for a very long background run that has a long name', run_in_background: true })
  const ui = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE, props: { ...PANE.props, bodyColumns: 40 } })
  expect((await ui.find({ type: 'Box', key: 'card-b7' }))?.props).toMatchObject({ overflow: 'hidden' })
  expect(await ui.find({ type: 'Text', text: /^\$ until/ })).toMatchObject({ props: { wrap: 'truncate-end' } })
})

test('cost is estimated from the price table and the context window fits the model', async () => {
  const u = { input_tokens: 1_000_000, output_tokens: 100_000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }
  expect(Math.round(costOf('claude-sonnet-5-5', u) * 100) / 100).toBe(3)
  expect(Math.round(costOf('claude-haiku-4-5', u) * 100) / 100).toBe(1.5)
  expect(Math.round(costOf('claude-opus-5-5', u) * 100) / 100).toBe(6)
  expect(windowOf('claude-haiku-4-5')).toBe(200_000)
  expect(windowOf('claude-haiku-5-5')).toBe(1_000_000)
  expect(windowOf('claude-sonnet-5-5')).toBe(1_000_000)
  expect(fmtCost(0.004)).toBe('<$0.01')
  expect(fmtCost(1.234)).toBe('$1.23')
  expect(fmtCost(42.6)).toBe('$43')
})

test('cache tokens are priced, the table is read in order, and cost reads at its edges', async () => {
  const cents = (n: number) => Math.round(n * 1000) / 1000
  const cache = { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 1_000_000, cache_creation_input_tokens: 1_000_000 }
  expect(cents(costOf('claude-sonnet-5-5', cache))).toBe(2.7)
  // opus-5-5 and opus-5-6 are matched before the older opus row, fable has its own
  expect(cents(costOf('claude-opus-5-5', { input_tokens: 1_000_000, output_tokens: 0 }))).toBe(4)
  expect(cents(costOf('claude-opus-5-6', { input_tokens: 1_000_000, output_tokens: 1_000_000, cache_read_input_tokens: 1_000_000 }))).toBe(24.2)
  expect(cents(costOf('claude-opus-4-1', { input_tokens: 1_000_000, output_tokens: 0 }))).toBe(5)
  expect(cents(costOf('claude-fable-5-1', { input_tokens: 1_000_000, output_tokens: 0 }))).toBe(10)
  expect(cents(costOf('claude-fable-5-2', { input_tokens: 1_000_000, output_tokens: 1_000_000 }))).toBe(48)
  // Haiku 5.5 has a lower rate up to a 100K prompt, cached tokens included
  expect(cents(costOf('claude-haiku-5-5', { input_tokens: 100_000, output_tokens: 1_000_000 }))).toBe(0.51)
  expect(cents(costOf('claude-haiku-5-5', { input_tokens: 0, output_tokens: 1_000_000, cache_read_input_tokens: 200_000 }))).toBe(2.51)
  // a model the table does not know falls back to the Opus 5.5 price
  expect(cents(costOf('some-new-model', { input_tokens: 1_000_000, output_tokens: 0 }))).toBe(4)
  expect(windowOf('CLAUDE-HAIKU-4-5')).toBe(200_000)
  expect(windowOf('haiku')).toBe(1_000_000)
  expect(windowOf('unknown')).toBe(1_000_000)
  expect(fmtCost(0.004)).toBe('<$0.01')
  expect(fmtCost(0.01)).toBe('$0.01')
  expect(fmtCost(9.994)).toBe('$9.99')
  expect(fmtCost(9.995)).toBe('$10')
  expect(fmtCost(10)).toBe('$10')
})

test('the context bar fills by percent and turns amber at half, red at 80', async () => {
  expect(ctxPct(340_000, 1_000_000)).toBe(34)
  expect(ctxPct(250_000, 200_000)).toBe(100)
  expect(ctxPct(5, 0)).toBe(0)
  expect(ctxTone(49)).toBe('#a78bfa')
  expect(ctxTone(50)).toBe('#fbbf24')
  expect(ctxTone(79)).toBe('#fbbf24')
  expect(ctxTone(80)).toBe('#f87171')
})

test('desktop draws an Svg spinner in the band and an Svg meter on an agent card, the terminal none', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('agent.spawn', () => ({ model: 'claude-haiku-5-5', agentId: 'ag1' }))
  on('turn.step', async function* (_$, e) {
    return {
      turnId: e.turnId,
      index: e.index,
      answer: '',
      toolUses: [],
      stopReason: 'end_turn',
      usage: { model: 'claude-haiku-5-5', input_tokens: 300_000, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
    } as never
  })
  await $.agent.spawn({ subagentType: 'Explore', prompt: 'p', description: 'Map the hooks' } as never)
  const stream = $.turn.step({ turnId: 't1', index: 0, model: 'claude-haiku-5-5', messageCount: 1, agentId: 'ag1' } as never)
  for await (const _ of stream as AsyncIterable<unknown>) void _

  const desk = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE })
  const alts = (await desk.findAll({ type: 'Svg' })).map(n => String((n.props as { alt?: string }).alt))
  expect(alts).toContain('Context 30% used')
  expect(alts.some(a => /^Clawd/.test(a))).toBe(true)
  await desk.unmount()
  const deskBand = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...BAND })
  expect((await deskBand.findAll({ type: 'Svg' })).length).toBe(1)
  await deskBand.unmount()

  const term = await $.ui.mount({ plugin: 'taskdeck', surface: 'terminal', ...PANE })
  expect((await term.findAll({ type: 'Svg' })).length).toBe(0)
  expect(await term.find({ type: 'Text', text: /30%/ })).toBeDefined()
  await term.unmount()
  const termBand = await $.ui.mount({ plugin: 'taskdeck', surface: 'terminal', ...BAND })
  expect((await termBand.findAll({ type: 'Svg' })).length).toBe(0)
  expect(await termBand.find({ type: 'Button', key: 'open' })).toBeDefined()
  await termBand.unmount()
})

test('svg markup: meter gradient and clip, grow only on change, spinner ring', async () => {
  const still = meterSvg(30, 30, false)
  expect(still.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
  for (const c of ['#7c3aed', '#a78bfa', '#eab308', '#f97316', '#ef4444']) expect(still.includes(c)).toBe(true)
  expect(still.includes('<animate')).toBe(false)
  expect(meterSvg(85, 30, true).includes('<animate attributeName="width"')).toBe(true)
  expect(meterSvg(30, 30, true).includes('<animate')).toBe(false)
  expect(meterSvg(0, 0, false).includes('<clipPath id="c"><rect width="0"')).toBe(true)
  const ring = spinnerSvg('#38bdf8')
  expect(ring.includes('animateTransform')).toBe(true)
  expect(ring.includes('dur="1.2s"')).toBe(true)
  expect(ring.includes('#38bdf8')).toBe(true)
  // a colour that is not a hex never reaches the markup
  expect(spinnerSvg('red" onload="x').includes('onload')).toBe(false)
})

test('svg Clawd: walks and blinks while running, breathes while waiting, still when done, x-eyes on failure', async () => {
  const run = clawdSvg('explorer', 'run')
  expect(run.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
  // two leg steps taking turns, a bob and a blink
  expect((run.match(/calcMode="discrete"/g) ?? []).length).toBeGreaterThanOrEqual(4)
  expect(run).toContain('dur="0.42s"')
  expect(run).toContain('#d6b56d')
  const wait = clawdSvg('explorer', 'wait')
  expect(wait).toContain('dur="2.6s"')
  expect(wait).not.toContain('dur="0.42s"')
  const done = clawdSvg('explorer', 'done')
  expect(done).not.toContain('<animate')
  expect(done).toContain('#22c55e')
  expect(clawdSvg('hardhat', 'fail')).toContain('#ef4444')
  expect(clawdSvg('hardhat', 'fail')).toContain('<path')
  expect(clawdSvg('hardhat', 'stop')).toContain('#71717a')
  // the propeller spins only while he is awake
  expect(clawdSvg('propeller', 'run')).toContain('type="scale"')
  expect(clawdSvg('propeller', 'done')).not.toContain('type="scale"')
  for (const hat of ['hardhat', 'explorer', 'tophat', 'wizard', 'detective', 'propeller', 'beanie', 'crown', 'chef', 'headphones', 'knight', 'scholar', 'cap'] as const) {
    expect(clawdSvg(hat, 'run')).toContain(HAT_SPRITES[hat].color)
    for (const row of HAT_SPRITES[hat].rows) expect(row).toHaveLength(12)
  }
  // the same arguments give the same drawing, so a redraw keeps the frame
  expect(clawdSvg('chef', 'run')).toBe(clawdSvg('chef', 'run'))
  // an agent card draws him at 2 px an art pixel: 24 wide, same art and animation
  const small = clawdSvg('chef', 'run', 2)
  expect(small).toContain('width="24"')
  expect(small).toContain('viewBox="0 0 30 28.5"')
  expect(small).toContain('dur="0.42s"')
})

test('svg timeline: kind colours, status marks and run times, a live bar that grows, labels escaped', async () => {
  const now = 1_700_000_600_000
  const lanes = [
    { label: 'Vite <dev> & "co"', kind: 'server', color: '#38bdf8', start: now - 300_000, end: null },
    { label: 'Granska', kind: 'agent', color: '#a78bfa', start: now - 500_000, end: now - 200_000, mark: 'done' as const },
    { label: 'Plan', kind: 'agent', color: '#a78bfa', start: now - 420_000, end: now - 380_000, mark: 'failed' as const },
    { label: 'x', kind: 'shell', color: 'red" onload="y', start: now - 100_000, end: now - 50_000, mark: 'stopped' as const },
  ]
  const s = timelineSvg(lanes, now, timelineWidth(80))
  expect(s).toContain('Vite &lt;dev&gt; &amp; &quot;co&quot;')
  expect(s).not.toContain('onload')
  // the clock slides left under a "now" that stands still, and the live bar
  // grows (with its clip) as fast as it slides, so its ▸ stays on now
  expect((s.match(/attributeName="width"/g) ?? []).length).toBe(2)
  expect(s).toMatch(/<g clip-path="url\(#tl\)"><g><animateTransform attributeName="transform" type="translate"/)
  expect(s).toContain('>▸</text>')
  expect(s).toContain('>now</text>')
  // finished bars keep their kind's colour, faded, and say how they ended and how long they ran
  expect(s).toContain('fill="#a78bfa" opacity="0.55"')
  expect(s).toContain('5m 00s')
  expect(s).toContain('>✓')
  expect(s).toContain('fill="#f87171" font-weight="600" font-family')
  expect(s).toContain('40s')
  expect(s).toContain('>■')
  // gridlines on round clock times, and a legend for the kinds and marks shown
  expect(s).toMatch(/>\d\d:\d\d<\/text>/)
  for (const word of ['server', 'agent', 'shell', 'running', 'done', 'failed', 'stopped']) expect(s).toContain(`>${word}</text>`)
  expect(timelineSvg(lanes, now, 560)).toBe(timelineSvg(lanes, now, 560))
  // one width whatever the columns say, so the text keeps its size; a little less in a small pane
  expect(timelineWidth(54)).toBe(440)
  expect(timelineWidth(80)).toBe(560)
  expect(timelineWidth(400)).toBe(560)
  // with nothing running there is no now line and no bar grows
  const over = timelineSvg(lanes.filter(l => l.end !== null), now, 560)
  expect(over).not.toContain('>now')
  expect(over).not.toContain('<animate attributeName="width"')
  // a redraw a few seconds on keeps the scale and puts everything where the
  // last drawing's slide had carried it: no jump, back or forth
  const live = [
    { label: 'a', kind: 'agent', color: '#a78bfa', start: now - 150_000, end: null },
    { label: 'b', kind: 'agent', color: '#a78bfa', start: now - 140_000, end: now - 60_000, mark: 'done' as const },
  ]
  const drawn = (svg: string) => ({
    slide: Number(svg.match(/type="translate" from="0 0" to="-([\d.]+) 0" dur="([\d.]+)s"/)![1]),
    dur: Number(svg.match(/type="translate" from="0 0" to="-[\d.]+ 0" dur="([\d.]+)s"/)![1]),
    done: Number(svg.match(/<rect x="([\d.-]+)"[^>]*opacity="0.55"/)![1]),
    now: Number(svg.match(/<line x1="([\d.]+)"[^>]*stroke-dasharray="2 2"/)![1]),
  })
  const before = drawn(timelineSvg(live, now, 560))
  const after = drawn(timelineSvg(live, now + 5_000, 560))
  expect(after.slide).toBe(before.slide)
  expect(after.now).toBe(before.now)
  expect(Math.abs(after.done - (before.done - (before.slide * 5) / before.dur))).toBeLessThan(0.2)
  // the window: grows as soon as the run outgrows it, keeps still as lanes come
  // and go, and shrinks only to one with room to grow
  expect(timelineWindow(40_000)).toBe(120_000)
  expect(timelineWindow(110_000, 120_000)).toBe(300_000)
  expect(timelineWindow(100_000, 300_000)).toBe(300_000)
  expect(timelineWindow(80_000, 300_000)).toBe(300_000)
  expect(timelineWindow(70_000, 600_000)).toBe(300_000)
  expect(runTime(42_000)).toBe('42s')
  expect(runTime(245_000)).toBe('4m 05s')
  expect(runTime(4_320_000)).toBe('1h 12m')
  expect(xml(`a<b>&"'`)).toBe('a&lt;b&gt;&amp;&quot;&apos;')
})

test('svg marks: a beating pulse or a flat line, a check that draws once, an orbit of job colours', async () => {
  expect(pulseSvg(true)).toContain('stroke-dashoffset')
  expect(pulseSvg(true)).toContain('#22c55e')
  expect(pulseSvg(false)).toContain('#ef4444')
  expect(pulseSvg(false)).not.toContain('stroke-dashoffset')
  expect(statusSvg('completed', true)).toContain('attributeName="stroke-dashoffset"')
  expect(statusSvg('completed', false)).not.toContain('<animate')
  expect(statusSvg('failed', false)).toContain('#ef4444')
  expect(statusSvg('killed', false)).toContain('#71717a')
  const orbit = orbitSvg(['#a78bfa', '#38bdf8', 'red" onload="z'])
  expect(orbit).toContain('#a78bfa')
  expect(orbit).toContain('#38bdf8')
  expect(orbit).not.toContain('onload')
  expect((orbit.match(/<circle /g) ?? []).length).toBe(5)
})

test('done: a failure goes first, numbers sit in columns, pressing a name opens its details', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  let n = 0
  on('tool.call', { tool: 'Bash' }, () => {
    n++
    return { result: { stdout: '', stderr: '', interrupted: false, backgroundTaskId: `s${n}` }, text: `Command running in background with ID: s${n}.` }
  })
  on('tool.call', { tool: 'TaskStop' }, () => ({ result: { message: 'stopped', task_id: 's2', task_type: 'local_bash' }, text: 'stopped' }))
  await $.tool.call({ tool: 'Bash', command: 'npm run lint', description: 'Lint', run_in_background: true })
  await $.tool.call({ tool: 'Bash', command: 'npm run build', description: 'Build', run_in_background: true })
  // the lint fails first, the build is stopped after it: the latest ends on top, but a failure goes above it
  await $.session.append({ message: { type: 'user', role: 'user', content: [{ type: 'text', text: '<task-notification>\n<task-id>s1</task-id>\n<status>failed</status>\n</task-notification>' }] } } as never)
  await $.tool.call({ tool: 'TaskStop', task_id: 's2' })

  const ui = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE })
  const names = (await ui.findAll({ type: 'Button' })).map(b => (b as { key?: string }).key).filter(k => String(k).startsWith('open-'))
  expect(names).toEqual(['open-s1', 'open-s2'])
  // the column heads, and a dash where a shell has no cost
  expect(await ui.find({ type: 'Text', text: 'cost' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '–' })).toBeDefined()
  // closed, a row says no more than its line; opened, its kind and when it ended
  expect(await ui.find({ type: 'Text', text: /stopped \d\d:\d\d/ })).toBe(undefined)
  await ui.press({ key: 'open-s2' })
  expect(await ui.find({ type: 'Text', text: /Shell · stopped \d\d:\d\d/ })).toBeDefined()
  // one open at a time, and a second press closes it
  await ui.press({ key: 'open-s1' })
  expect(await ui.find({ type: 'Text', text: /stopped \d\d:\d\d/ })).toBe(undefined)
  expect(await ui.find({ type: 'Text', text: /failed \d\d:\d\d/ })).toBeDefined()
  await ui.press({ key: 'open-s1' })
  expect(await ui.find({ type: 'Text', text: /failed \d\d:\d\d/ })).toBe(undefined)
  await ui.unmount()

  // the terminal draws the same rows, without the cost column when narrow
  const narrow = await $.ui.mount({ plugin: 'taskdeck', surface: 'terminal', ...PANE, props: { ...PANE.props, bodyColumns: 40 } })
  expect(await narrow.find({ type: 'Button', key: 'open-s1' })).toBeDefined()
  expect(await narrow.find({ type: 'Text', text: 'cost' })).toBe(undefined)
})

test('desktop pane: a server beats, a finished row gets its mark, an empty pane shows Clawd waiting', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('tool.call', { tool: 'Bash' }, () => bgShell)
  on('tool.call', { tool: 'TaskStop' }, () => ({ result: { message: 'stopped', task_id: 'b7', task_type: 'local_bash' }, text: 'stopped' }))
  const idle = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE })
  expect(await svgBy(idle, /Clawd waiting/)).toBeDefined()
  expect(await idle.find({ type: 'Text', text: /Nothing is running in the background/ })).toBeDefined()
  await idle.unmount()
  const termIdle = await $.ui.mount({ plugin: 'taskdeck', surface: 'terminal', ...PANE })
  expect(await termIdle.find({ type: 'Text', text: /Nothing is running in the background/ })).toBeDefined()
  await termIdle.unmount()

  await $.tool.call({ tool: 'Bash', command: 'npx vite', description: 'Vite', run_in_background: true })
  await $.tool.call({ tool: 'TaskStop', task_id: 'b7' })
  const ui = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE })
  expect(await svgBy(ui, /^stopped$/)).toBeDefined()
  await ui.unmount()
  const term = await $.ui.mount({ plugin: 'taskdeck', surface: 'terminal', ...PANE })
  expect(await term.find({ type: 'Text', text: '■' })).toBeDefined()
})

test('ticks, quiet and failure: tool sorts, the last three lines, an exit code', async () => {
  expect(['Read', 'Grep', 'Edit', 'Bash', 'Agent'].map(sortOf)).toEqual(['r', 's', 'e', 'b', 'o'])
  expect(tailOf(['a', 'b', 'c', 'd', '[killed]'])).toEqual(['b', 'c', 'd'])
  expect(tailOf(['x'.repeat(200)])[0]!.length).toBe(160)
  const text = '<task-notification><task-id>s1</task-id><status>failed</status><summary>Command failed with exit code 2</summary></task-notification>'
  expect(notificationsIn(text)).toEqual([{ id: 's1', status: 'failed', exitCode: 2 }])
  expect(notificationsIn('<task-notification><task-id>s2</task-id><status>completed</status></task-notification>')).toEqual([{ id: 's2', status: 'completed' }])
})

test("svg timeline: an agent's tool calls tick across its bar, with their sorts in the legend", async () => {
  const t0 = 1_700_000_000_000
  const lanes = [
    { label: 'Map the hooks', kind: 'agent', color: '#a78bfa', start: t0, end: null, ticks: [[t0 + 2000, 'r'], [t0 + 9000, 'e'], [t0 + 9000, 'r']] as [number, string][] },
    { label: 'Lint', kind: 'shell', color: '#2dd4bf', start: t0, end: t0 + 30_000, mark: 'failed' as const },
  ]
  const s = timelineSvg(lanes, t0 + 40_000, 560)
  // a read and an edit; a read at the same moment shares its pixel and the edit wins
  expect((s.match(/stroke="#e0f2fe"/g) ?? []).length).toBe(2)
  expect((s.match(/stroke="#fb923c"/g) ?? []).length).toBe(2)
  expect(s).toContain('>read</text>')
  expect(s).toContain('>edit</text>')
  expect(s).not.toContain('>bash</text>')
  // no ticks, no tick legend
  expect(timelineSvg([lanes[1]!], t0 + 40_000, 560)).not.toContain('>read</text>')
})

test('an agent card ticks its quiet time from the last tool call, and a failed shell names its exit code', async ($, on) => {
  mock.clock(on, { now: 1_700_000_000_000 })
  on('agent.spawn', () => ({ model: 'claude-haiku-5-5', agentId: 'ag1' }))
  on('tool.call', { tool: 'Read' }, () => ({ result: {}, text: 'ok' }))
  on('tool.call', { tool: 'Bash' }, () => ({ result: { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 's1' }, text: 'Command running in background with ID: s1.' }))
  await $.agent.spawn({ subagentType: 'Explore', prompt: 'p', description: 'Map the hooks' } as never)
  await $.tool.call({ tool: 'Read', file_path: '/x/a.ts', agentId: 'ag1' } as never)
  await $.tool.call({ tool: 'Bash', command: 'npm run lint', description: 'Lint', run_in_background: true })
  await $.session.append({ message: { type: 'user', role: 'user', content: [{ type: 'text', text: '<task-notification>\n<task-id>s1</task-id>\n<status>failed</status>\n<summary>exit code 1</summary>\n</task-notification>' }] } } as never)

  const ui = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE })
  const quiet = await ui.find({ type: 'Client', key: 'quiet-ag1' })
  expect((quiet?.props as { props?: { part?: string; since?: number } }).props).toMatchObject({ part: 'quiet', mode: 'quiet', since: 1_700_000_000_000 })
  await ui.press({ key: 'open-s1' })
  expect(await ui.find({ type: 'Text', text: /exit 1 · failed \d\d:\d\d/ })).toBeDefined()
  await ui.unmount()
})

test('the timeline keeps to the last five minutes, and a tool in flight reads as busy, not quiet', async ($, on) => {
  const t0 = 1_700_000_000_000
  const clock = mock.clock(on, { now: t0 }) as unknown as { advance: (ms: number) => Promise<void> | void }
  let seen: unknown
  on('agent.spawn', () => ({ model: 'claude-haiku-5-5', agentId: 'ag1' }))
  on('tool.call', { tool: 'Read' }, async () => {
    const mid = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE })
    seen = ((await mid.find({ type: 'Client', key: 'quiet-ag1' }))?.props as { props?: unknown }).props
    await mid.unmount()
    return { result: {}, text: 'ok' }
  })
  let n = 0
  on('tool.call', { tool: 'Bash' }, () => {
    n++
    return { result: { stdout: '', stderr: '', interrupted: false, backgroundTaskId: `w${n}` }, text: `Command running in background with ID: w${n}.` }
  })
  on('tool.call', { tool: 'TaskStop' }, e => ({ result: { message: 'stopped', task_id: (e as { task_id: string }).task_id, task_type: 'local_bash' }, text: 'stopped' }))
  await $.tool.call({ tool: 'Bash', command: 'npm run old', description: 'Old job', run_in_background: true })
  await $.tool.call({ tool: 'TaskStop', task_id: 'w1' })
  await clock.advance(10 * 60_000)
  await $.tool.call({ tool: 'Bash', command: 'npm run new', description: 'New job', run_in_background: true })
  await $.tool.call({ tool: 'TaskStop', task_id: 'w2' })
  const ui = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE })
  const alt = await svgBy(ui, /^Timeline/)
  expect(String((alt?.props as { alt?: string }).alt)).toBe('Timeline: New job')
  await ui.unmount()

  // an agent whose tool is still running: the card says so in grey, not amber
  await $.agent.spawn({ subagentType: 'Explore', prompt: 'p', description: 'Slow tests' } as never)
  await $.tool.call({ tool: 'Read', file_path: '/x/a.ts', agentId: 'ag1' } as never)
  expect(seen).toMatchObject({ mode: 'tool' })
  const after = await $.ui.mount({ plugin: 'taskdeck', surface: 'desktop', ...PANE })
  expect(((await after.find({ type: 'Client', key: 'quiet-ag1' }))?.props as { props?: unknown }).props).toMatchObject({ mode: 'quiet' })
})
