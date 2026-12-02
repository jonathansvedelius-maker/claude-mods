import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { SCENES } from '../hooks/scenes'
import { LOOKS, bandFrame, mix } from '../hooks/terminal-band'

const width = (runs: { text: string }[]) => [...runs.map(r => r.text).join('')].length

test('every scene has a terminal look', () => {
  for (const scene of SCENES) {
    expect(LOOKS[scene.name]).toBeDefined()
  }
})

test('a frame fills exactly the columns it is given, at any width', () => {
  for (const scene of SCENES) {
    for (const columns of [1, 7, 40, 120, 233]) {
      expect(width(bandFrame(scene.name, columns, 17))).toBe(columns)
    }
  }
})

test('the row moves from one tick to the next', () => {
  for (const scene of SCENES) {
    const a = bandFrame(scene.name, 80, 0)
    const b = bandFrame(scene.name, 80, 5)
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b))
  }
})

test('the same tick always draws the same row', () => {
  expect(bandFrame('stars', 80, 9)).toEqual(bandFrame('stars', 80, 9))
})

test('neighbouring cells share runs, so a wide row stays a few dozen elements', () => {
  for (const scene of SCENES) {
    expect(bandFrame(scene.name, 200, 3).length).toBeLessThan(120)
  }
})

test('off, an unknown scene and no room draw nothing', () => {
  expect(bandFrame('off', 80, 0)).toEqual([])
  expect(bandFrame('lava', 80, 0)).toEqual([])
  expect(bandFrame('aurora', 0, 0)).toEqual([])
})

test('mix blends between palette stops and wraps round the ends', () => {
  expect(mix(['#000000', '#ffffff'], 0)).toBe('#000000')
  expect(mix(['#000000', '#ffffff'], 0.25)).toBe('#808080')
  expect(mix(['#000000', '#ffffff'], 1)).toBe('#000000')
})

function engine(on: On, store: Record<string, unknown> = {}): void {
  mock.store(on, store)
  on('command.register', () => ({ value: { command: 'backdrop' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
}

const band = (surface: 'terminal' | 'desktop', extra: Record<string, unknown> = {}) => ({
  plugin: 'aurora-backdrop',
  surface,
  component: 'AbovePrompt' as const,
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 60, scroll: { offset: 0, bodyRows: 9 }, view: {}, ...extra },
})

test('the terminal draws the saved scene as a band above the prompt', async ($, on) => {
  engine(on, { scene: 'tide' })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount(band('terminal'))
  expect(await ui.find({ text: /tide/ })).toBeDefined()
  await ui.unmount()
})

test('desktop gets no band, and the terminal none while a survey holds it', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  for (const site of [band('desktop'), band('terminal', { hasSurvey: true })]) {
    const ui = await $.ui.mount(site)
    expect(await ui.find({ text: /aurora/ })).toBeUndefined()
    await ui.unmount()
  }
})
