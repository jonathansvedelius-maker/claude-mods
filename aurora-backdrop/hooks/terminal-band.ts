// The terminal has no backdrop: it draws no theme and never raises `Backdrop`.
// So there each scene becomes one animated row above the prompt instead,
// drawn in characters and the scene's own colours.
//
// Everything here is pure: a frame is a function of scene, width and tick, so
// the tests can pin it and the hook only has to draw the runs it gets back.

import { seeded } from './scene-kit'

// How a scene moves in one row of characters.
//   wave    a ribbon of block heights rolling sideways
//   twinkle fixed points brightening and fading
//   drift   particles sliding sideways (snow, rain, embers)
type Motion = 'wave' | 'twinkle' | 'drift'

type Look = {
  motion: Motion
  // Mid-tone colours, readable on a light and on a dark terminal alike.
  colors: readonly string[]
  // Drawn from faint to strong.
  glyphs: string
  // Drift only: columns moved per tick, negative for leftwards.
  speed?: number
}

const WAVE = '▁▂▃▄▅▆▇'

export const LOOKS: Record<string, Look> = {
  aurora: { motion: 'wave', colors: ['#1fc99a', '#3ee0c0', '#6f6cff', '#b45cf0'], glyphs: WAVE },
  dusk: { motion: 'wave', colors: ['#f0a04a', '#ff7a5c', '#e2557f', '#8a5cd0'], glyphs: WAVE },
  tide: { motion: 'wave', colors: ['#1d7f8c', '#22a8b8', '#5fd0d0', '#2f6fd6'], glyphs: WAVE },
  stars: { motion: 'twinkle', colors: ['#7f8fd8', '#a9b8ff', '#f0dca0'], glyphs: '·∙•✦' },
  hero: { motion: 'twinkle', colors: ['#2f63d6', '#5f8fff', '#d0283a', '#f0c040'], glyphs: '·∙•✦' },
  blizzard: { motion: 'drift', colors: ['#7d8a95', '#a9b8c4', '#d8e2ea'], glyphs: '·∙•*', speed: -1 },
  ink: { motion: 'wave', colors: ['#5a5a5a', '#8a8a8a', '#b0aca4', '#b8322a'], glyphs: WAVE },
  nebula: { motion: 'wave', colors: ['#2fd6ff', '#ff5ad6', '#ffe46b', '#7a5aff'], glyphs: WAVE },
  inferno: { motion: 'drift', colors: ['#b8400e', '#ff6a1a', '#ffb347'], glyphs: '·∙•°', speed: 1 },
  pixel: { motion: 'twinkle', colors: ['#2b9e96', '#e94f37', '#d9822a', '#9b59d0'], glyphs: '▪■' },
  storm: { motion: 'drift', colors: ['#4f7fa8', '#7fa0c0', '#c0d0e0'], glyphs: '╱/', speed: -2 },
  emerald: { motion: 'wave', colors: ['#1f8f6a', '#3fbf8a', '#a8d84a', '#1f6f8a'], glyphs: WAVE },
  sanctum: { motion: 'wave', colors: ['#a8821f', '#d9a43a', '#cc7a1a', '#7a4a9a'], glyphs: WAVE },
  silk: { motion: 'wave', colors: ['#6f6ae0', '#a05ab8', '#d8a0d0', '#d9b24a'], glyphs: WAVE },
}

// One stretch of the row in one colour.
export type Run = { text: string; color: string }

// Colour steps along the gradient: few enough that neighbours share a run,
// so a 120-column row is a few dozen Text elements, not 120.
const STEPS = 12

function hex(color: string): [number, number, number] {
  const n = parseInt(color.slice(1), 16)

  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// A colour part-way round the palette, which wraps so the ends meet.
export function mix(colors: readonly string[], at: number): string {
  const p = (((at % 1) + 1) % 1) * colors.length
  const i = Math.floor(p)
  const a = hex(colors[i % colors.length] ?? '#000000')
  const b = hex(colors[(i + 1) % colors.length] ?? '#000000')
  const f = p - i
  const c = a.map((v, k) => Math.round(v + ((b[k] ?? v) - v) * f))

  return `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`
}

function quantise(at: number): number {
  return Math.floor((((at % 1) + 1) % 1) * STEPS) / STEPS
}

// Neighbouring cells of the same colour join into one run.
function join(cells: { ch: string; color: string }[]): Run[] {
  const runs: Run[] = []

  for (const { ch, color } of cells) {
    const last = runs[runs.length - 1]
    if (last !== undefined && (last.color === color || ch === ' ')) {
      last.text += ch
    } else {
      runs.push({ text: ch, color })
    }
  }

  return runs
}

function wave(look: Look, columns: number, tick: number): Run[] {
  const t = tick * 0.25
  const cells: { ch: string; color: string }[] = []

  for (let x = 0; x < columns; x++) {
    const h = 0.5 + 0.3 * Math.sin(x * 0.16 + t) + 0.2 * Math.sin(x * 0.05 - t * 0.6)
    const g = look.glyphs.charAt(Math.min(look.glyphs.length - 1, Math.max(0, Math.floor(h * look.glyphs.length))))
    const color = mix(look.colors, quantise(x / Math.max(columns, 1) + t * 0.02 + h * 0.15))
    cells.push({ ch: g, color })
  }

  return join(cells)
}

function twinkle(look: Look, columns: number, tick: number): Run[] {
  const rand = seeded(97)
  const cells: { ch: string; color: string }[] = []

  for (let x = 0; x < columns; x++) {
    const lit = rand() < 0.22
    const phase = rand() * Math.PI * 2
    const pace = 0.15 + rand() * 0.25
    const hue = rand()
    if (!lit) {
      cells.push({ ch: ' ', color: '' })
      continue
    }
    const b = 0.5 + 0.5 * Math.sin(tick * pace + phase)
    const g = b < 0.15 ? ' ' : look.glyphs.charAt(Math.min(look.glyphs.length - 1, Math.floor(b * look.glyphs.length)))
    cells.push({ ch: g, color: mix(look.colors, quantise(hue)) })
  }

  return join(cells)
}

function drift(look: Look, columns: number, tick: number): Run[] {
  // Seeded by the glyphs, so snow, embers and rain do not fall in the same places.
  const rand = seeded(53 + look.glyphs.charCodeAt(0))
  const cells: { ch: string; color: string }[] = Array.from({ length: columns }, () => ({ ch: ' ', color: '' }))
  const count = Math.round(columns * 0.28)
  const speed = look.speed ?? -1

  for (let i = 0; i < count; i++) {
    const start = rand() * columns
    // Each particle moves at its own pace, so the field never shifts as one block.
    const pace = 0.5 + rand()
    const x = Math.floor((((start + tick * speed * pace) % columns) + columns) % columns)
    const g = look.glyphs.charAt(Math.floor(rand() * look.glyphs.length))
    cells[x] = { ch: g, color: mix(look.colors, quantise(rand())) }
  }

  return join(cells)
}

// The row for a scene at a tick, `columns` wide; none for an unknown scene.
export function bandFrame(name: string, columns: number, tick: number): Run[] {
  const look = LOOKS[name]

  if (look === undefined || columns <= 0) {
    return []
  }
  if (look.motion === 'twinkle') {
    return twinkle(look, columns, tick)
  }
  if (look.motion === 'drift') {
    return drift(look, columns, tick)
  }

  return wave(look, columns, tick)
}
