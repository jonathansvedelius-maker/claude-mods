import type { CommandRunInput, On, ThemeResult } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { backdropName, lookFor, parseChoice } from '../hooks/register'
import { SCENES } from '../hooks/scenes'

// Stands in for the engine beneath the mod. `claude plugin test` on this build
// refuses every `$.theme.set` with a host check of its own (a bare one-line mod
// meets it too), so the drawn look is checked through lookFor, and the command
// and the saved choice through what the mod answers.
function engine(on: On, store: Record<string, unknown> = {}): void {
  mock.store(on, store)
  on('command.register', () => ({ value: { command: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
}

// A slash command as the person types it at the prompt.
const typed = (args: string): CommandRunInput => ({
  command: 'backdrop',
  args,
  origin: { kind: 'composer' },
  presentation: { isFullscreen: false, columns: 100 },
})

const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

test('parseChoice reads a name, off, an empty line and a typo', () => {
  expect(parseChoice('')).toEqual({ kind: 'list' })
  expect(parseChoice('  Dusk ')).toEqual({ kind: 'set', name: 'dusk' })
  expect(parseChoice('off')).toEqual({ kind: 'set', name: 'off' })
  expect(parseChoice('lava')).toEqual({ kind: 'unknown', name: 'lava' })
})

test("lookFor gives each scene its own backdrop and palette, and off the app's look", () => {
  for (const name of ['aurora', 'dusk', 'tide', 'stars', 'blizzard', 'ink', 'nebula', 'pixel']) {
    const look = lookFor(name)

    expect(look).not.toBe('off')
    if (look !== 'off') {
      expect(look.backdrop).toEqual({ id: name, glass: false })
      expect(look.colors?.inputs.light).toBeDefined()
      expect(look.colors?.inputs.dark).toBeDefined()
    }
  }
  expect(lookFor('off')).toBe('off')
})

test('a new session starts on aurora', async ($, on) => {
  engine(on)
  await $.session.start(START)

  expect((await $.command.run(typed(''))).text).toContain('● aurora')
})

test('a saved scene comes back at the next session', async ($, on) => {
  engine(on, { scene: 'tide' })
  await $.session.start(START)

  expect((await $.command.run(typed(''))).text).toContain('● tide')
})

test('a stored value the mod does not know falls back to aurora', async ($, on) => {
  engine(on, { scene: 42 })
  await $.session.start(START)

  expect((await $.command.run(typed(''))).text).toContain('● aurora')
})

test('/backdrop switches, saves, refuses a typo and turns off', async ($, on) => {
  engine(on)
  await $.session.start(START)

  expect((await $.command.run(typed('stars'))).text).toBe('Backdrop: stars.')
  expect((await $.command.run(typed(''))).text).toContain('● stars')

  expect((await $.command.run(typed('lava'))).text).toContain('No scene called "lava"')
  expect((await $.command.run(typed(''))).text).toContain('● stars')

  expect((await $.command.run(typed('off'))).text).toBe('Backdrop off.')
  expect((await $.command.run(typed(''))).text).toContain('● off')
})

// The prompt panel's color (surface-1) in light and dark. Every scene paints
// its ground in it, so with no glass the panel has no visible edge.
const GROUND: Record<string, [string, string]> = {
  aurora: ['#eef1f6', '#131a2b'],
  dusk: ['#f5ece6', '#1e1624'],
  tide: ['#ecf4f4', '#0f1f24'],
  stars: ['#eceef6', '#0e1020'],
  blizzard: ['#ebeff2', '#131a1f'],
  ink: ['#efece5', '#161616'],
  nebula: ['#efeef8', '#121022'],
  pixel: ['#f2f0e9', '#0d0d0d'],
}

test('every scene paints its ground in the prompt panel color, light and dark', () => {
  expect(SCENES.map(one => one.name).sort()).toEqual(Object.keys(GROUND).sort())
  for (const one of SCENES) {
    const [light, dark] = GROUND[one.name] ?? ['', '']

    expect(one.svg).toContain(light)
    expect(one.svg).toContain(dark)
  }
})

// A Backdrop's props under `id`, as the desktop app's build names it; this
// build's types know only `scene`, so the cast keeps both checked.
const asId = (name: string) => ({ id: name }) as unknown as { scene: string }

test('the backdrop draws each scene on desktop and mobile', async $ => {
  for (const scene of ['aurora', 'dusk', 'tide', 'stars', 'blizzard', 'ink', 'nebula', 'pixel']) {
    for (const surface of ['desktop', 'mobile'] as const) {
      const ui = await $.ui.mount({
        plugin: 'aurora-backdrop',
        surface,
        component: 'Backdrop',
        props: { ...asId(scene), plugin: 'aurora-backdrop', glass: false },
      })
      const svg = await ui.find({ type: 'Svg' })
      expect(svg).toBeDefined()
      await ui.unmount()
    }
  }
})

test("another mod's backdrop is left alone", async $ => {
  const ui = await $.ui.mount({
    plugin: 'aurora-backdrop',
    surface: 'desktop',
    component: 'Backdrop',
    props: { ...asId('aurora'), plugin: 'someone-else', glass: { blur: 16, opacity: 0.6 } },
  })

  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  await ui.unmount()
})

test('lookFor names the backdrop under either key, id by default', () => {
  expect(lookFor('dusk', 'scene')).toMatchObject({ backdrop: { scene: 'dusk' } })
  expect(lookFor('dusk')).toMatchObject({ backdrop: { id: 'dusk' } })
})

test('backdropName reads id or scene, and nothing else', () => {
  expect(backdropName({ id: 'tide' })).toBe('tide')
  expect(backdropName({ scene: 'tide' })).toBe('tide')
  expect(backdropName({ plugin: 'aurora-backdrop' })).toBeUndefined()
})

test('the backdrop draws under a scene key too', async $ => {
  const ui = await $.ui.mount({
    plugin: 'aurora-backdrop',
    surface: 'desktop',
    component: 'Backdrop',
    props: { scene: 'dusk', plugin: 'aurora-backdrop', glass: false },
  })

  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  await ui.unmount()
})

// The host beneath the engine's own check. On this build the check refuses a
// backdrop under `id` before any hook hears it, so this hook hears only the
// sets under `scene`, and refuses the first `refusals` of them.
function host(on: On, refusals: number, seen: { attempts: number; toasts: string[] }): void {
  on('theme.set', () => {
    seen.attempts += 1
    if (seen.attempts <= refusals) {
      return { deny: 'backdrop key not known' }
    }

    return { value: { isDrawn: true, requestId: 'r1' } }
  })
  on('ui.toast', (_, e) => {
    seen.toasts.push(String(e.text))

    return { value: undefined }
  })
  on('ui.status', () => ({ value: undefined }))
}

test('a build that refuses id gets the look under scene, at start and on every switch', async ($, on) => {
  const seen = { attempts: 0, toasts: [] as string[] }

  engine(on)
  host(on, 0, seen)
  await $.session.start(START)
  expect(seen.attempts).toBe(1)

  expect((await $.command.run(typed('dusk'))).text).toBe('Backdrop: dusk.')
  expect(seen.attempts).toBe(2)
  expect(seen.toasts).toEqual([])
})

test('when both keys are refused the person is told both reasons, and the command still answers', async ($, on) => {
  const seen = { attempts: 0, toasts: [] as string[] }

  engine(on)
  host(on, 99, seen)
  await $.session.start(START)

  expect(seen.toasts).toHaveLength(1)
  expect(seen.toasts[0]).toContain('Backdrop could not be drawn')
  expect(seen.toasts[0]).toContain('host check')
  expect(seen.toasts[0]).toContain('backdrop key not known')
  expect((await $.command.run(typed('stars'))).text).toBe('Backdrop: stars.')
})

const ATTACH = { surface: 'desktop', clientId: 'desktop-1' } as const

test('the look is set again when the app attaches, since one set before it shows nothing there', async ($, on) => {
  const seen = { attempts: 0, toasts: [] as string[] }

  engine(on, { scene: 'dusk' })
  host(on, 0, seen)
  on('session.attach', (_, e) => ({ clientId: e.clientId }))
  await $.session.start({ ...START, surface: null })
  expect(seen.attempts).toBe(1)

  await $.session.attach(ATTACH)
  expect(seen.attempts).toBe(2)

  await $.session.attach({ surface: 'terminal', clientId: 'terminal-1' })
  expect(seen.attempts).toBe(2)
  expect(seen.toasts).toEqual([])
})

test('an attach leaves the theme alone when the backdrop is off', async ($, on) => {
  const seen = { attempts: 0, toasts: [] as string[] }
  let clears = 0

  engine(on, { scene: 'off' })
  host(on, 0, seen)
  on('theme.clear', () => {
    clears += 1

    return { value: { isDrawn: false, reason: 'cleared' } }
  })
  on('session.attach', (_, e) => ({ clientId: e.clientId }))
  await $.session.start(START)
  const before = clears

  await $.session.attach(ATTACH)
  expect(clears).toBe(before)
  expect(seen.attempts).toBe(0)
})

// Answers every set with `results` in turn, the last one standing, and keeps
// what the mod writes to its status row.
function undrawn(on: On, results: ThemeResult[], rows: (string | undefined)[]): void {
  let sets = 0

  on('theme.set', () => {
    const value = results[Math.min(sets, results.length - 1)]!
    sets += 1

    return { value }
  })
  on('ui.status', (_, e) => {
    rows.push(e.text)

    return { value: undefined }
  })
}

const WAITING: ThemeResult = { isDrawn: false, requestId: 'r1', reason: 'no attached client draws themes yet' }

test('a look that only waits for the app to attach leaves the status row empty', async ($, on) => {
  const rows: (string | undefined)[] = []

  engine(on)
  undrawn(on, [WAITING, { isDrawn: true, requestId: 'r1' }], rows)
  on('session.attach', (_, e) => ({ clientId: e.clientId }))
  await $.session.start({ ...START, surface: null })
  await $.session.attach(ATTACH)

  expect(rows.length).toBeGreaterThan(0)
  expect(rows.filter(row => row !== undefined)).toEqual([])
})

test('any other reason a look is not drawn still shows in the status row', async ($, on) => {
  const rows: (string | undefined)[] = []

  engine(on)
  undrawn(on, [{ isDrawn: false, reason: 'themes are turned off' }], rows)
  await $.session.start(START)

  expect(rows.at(-1)).toBe('themes are turned off')
})
