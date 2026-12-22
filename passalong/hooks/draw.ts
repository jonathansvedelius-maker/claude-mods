import type { Phase, Run } from '../types'
import { BLOOM_CSS, flower, type Mood } from './bloom'
import { svgDoc, type Tone } from './svg-kit'

// The relay in one small flower: a bud when the offer comes, in full bloom once
// the next chat runs. The words beside it are the app's own text.
//
// The drawing depends on the phase alone, never on the clock: a redraw for any
// other reason hands the surface the same markup, so no animation restarts.

/** The flower of each phase, how it moves, and how much of the full view it needs. */
const BLOOM: Record<Phase, [stage: number, mood: Mood, zoom: number]> = {
  offer: [0, 'still', 0.62],
  queued: [0, 'still', 0.62],
  reading: [1, 'opening', 0.76],
  writing: [1, 'still', 0.76],
  saving: [2, 'opening', 0.86],
  ready: [3, 'opening', 0.93],
  starting: [3, 'still', 0.93],
  started: [4, 'opening', 1],
  failed: [1, 'wilted', 0.95],
}

/** The size drawn, and the units of the drawing: room for the widest flower. */
const SIZE = { width: 21, height: 26 }
const VIEW = { width: 28, height: 34 }

export const isLive = (p: Phase) => p === 'reading' || p === 'writing' || p === 'saving' || p === 'starting'

export const short = (tokens: number) => `${Math.round(tokens / 1000)}k`

export function headline(r: Run): string {
  switch (r.phase) {
    case 'offer':
      return 'Time to hand over?'
    case 'queued':
      return 'Hands over when done'
    case 'reading':
      return 'Reading the chat'
    case 'writing':
      return 'Writing the handoff'
    case 'saving':
      return 'Saving'
    case 'ready':
      return r.title
    case 'starting':
      return 'Starting a new chat'
    case 'started':
      return 'Handed over'
    case 'failed':
      return 'The handoff stopped'
  }
}

export function badge(r: Run): [string, Tone] {
  if (r.phase === 'failed') return ['Error', 'fail']
  if (r.phase === 'started') return ['New chat running', 'ok']
  if (r.phase === 'ready' && r.flags?.length) return ['Check first', 'warn']
  if (r.phase === 'ready') return r.isDraft ? ['Plain draft', 'warn'] : [`Ready · ${r.words} words`, 'ok']
  if (isLive(r.phase)) return ['Working', 'accent']
  if (r.phase === 'queued') return ['Waiting', 'muted']
  return [`${short(r.tokens)} tokens`, 'warn']
}

export function drawFlower(phase: Phase): { source: string; width: number; height: number } {
  const [stage, mood, zoom] = BLOOM[phase]
  const [w, h] = [VIEW.width * zoom, VIEW.height * zoom]
  const body = `<g style="color:var(--ok)">${flower(stage, w / 2, h - 1, mood, 0, isLive(phase))}</g>`
  return { source: svgDoc(w, h, body, BLOOM_CSS), ...SIZE }
}

/** "12 s of about 40 s": what the writing takes, in time, the one thing known of it. */
export function pace(seconds: number, estimate: number): string {
  return seconds <= estimate ? `${seconds} s of about ${estimate} s` : `${seconds} s, a little longer than usual`
}
