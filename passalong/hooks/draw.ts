import type { Phase, Run } from '../types'
import { BLOOM_CSS, UNBORN, flower } from './bloom'
import { SHEEN_DEFS, burst, esc, fit, svgDoc, type Tone } from './svg-kit'

// The relay: a vine grows from this chat to the next one, with a flower at each
// stop, from a bud to full bloom.
//
// The drawing depends on the run alone, never on the clock: a redraw for any
// other reason hands the surface the same markup, so no animation restarts.

const H = 44
/** How far down the card the vine runs. */
const Y = 37
const STOPS = 5
/** Room for the widest badge, so the vine stays put when the badge changes. */
const BADGE = 142
/** Below this width the vine gives way to the one flower it has come to. */
const NARROW = 560

/** Where the vine's tip comes from, where it goes, and how long it takes (seconds). */
const LEG: Record<Phase, [from: number, to: number, seconds: number]> = {
  offer: [0, 0, 0],
  queued: [0, 0, 0],
  reading: [0, 1, 0.9],
  writing: [1, 1.9, 45],
  saving: [1.9, 2.5, 0.6],
  ready: [2.5, 3, 0.7],
  starting: [3, 3.8, 6],
  started: [3.8, 4, 0.6],
  failed: [1, 1, 0],
}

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

export function drawRelay(r: Run, w: number): { source: string; alt: string; width: number; height: number } {
  const W = Math.round(Math.max(320, Math.min(720, w)))
  const [label, labelTone] = badge(r)
  const pillWidth = Math.round(label.length * 6 + 34)
  const isNarrow = W < NARROW

  // Title, vine, badge. The vine's place depends on the width alone, so it does
  // not jump when the words beside it change.
  const x1 = W - 11 - BADGE - 26
  const room = isNarrow ? W - 11 - pillWidth - 8 - 42 : Math.round((x1 - 16) * 0.45)
  const x0 = 16 + room + 20
  const [vine, css] = isNarrow ? [flowerAt(r, Math.floor(LEG[r.phase][1]), 22), ''] : drawVine(r, x0, x1)

  const body =
    SHEEN_DEFS +
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" class="card"/>` +
    `<text x="${isNarrow ? 42 : 16}" y="27" font-size="14" class="bb">${esc(fit(headline(r), room, 14))}</text>` +
    vine +
    pill(label, labelTone, W - 11 - pillWidth, 11, pillWidth, isLive(r.phase))

  return { source: svgDoc(W, H, body, css + BLOOM_CSS), width: W, height: H, alt: `${headline(r)}. ${label}. The next chat opens in ${r.project}.` }
}

/** The flower of a stop: grey before the vine gets there, opening as it does. */
function flowerAt(r: Run, i: number, x: number): string {
  const [from, to, secs] = LEG[r.phase]
  if (i > to) return `<g style="${UNBORN}" opacity=".3">${flower(i, x, Y - 1)}</g>`
  const isHere = i === Math.floor(to)
  const mood = isHere && r.phase === 'failed' ? 'wilted' : isHere && i > Math.floor(from) ? 'opening' : 'still'
  return `<g style="color:var(--ok)">${flower(i, x, Y - 1, mood, Math.round(secs * 450), isHere && isLive(r.phase))}</g>`
}

/** The vine from x0 to x1, and the keyframes it moves by. */
function drawVine(r: Run, x0: number, x1: number): [body: string, css: string] {
  const span = x1 - x0
  const at = (stop: number) => Math.round((x0 + (span * stop) / (STOPS - 1)) * 10) / 10
  // Between stops, the tip keeps clear of the one ahead.
  const pos = (stop: number) => (Number.isInteger(stop) ? at(stop) : Math.min(at(stop), at(Math.ceil(stop)) - 16))
  const isWriting = r.phase === 'writing'
  const [from, to, legSecs] = LEG[r.phase]
  const secs = isWriting ? (r.estimate ?? legSecs) : legSecs
  // Writing moves at an even pace, so it is seen to move all the way.
  const ease = isWriting ? 'linear' : 'cubic-bezier(.16,.8,.3,1)'
  const tone: Tone = r.phase === 'failed' ? 'fail' : 'ok'
  const tip = pos(to)

  const css = secs
    ? `@keyframes leg { from { transform: translateX(${pos(from) - tip}px); } to { transform: none; } }` +
      `@keyframes fill { from { transform: scaleX(${tip > x0 ? ((pos(from) - x0) / (tip - x0)).toFixed(4) : 0}); } to { transform: none; } }` +
      `.leg { animation: leg ${secs}s ${ease} both; }` +
      `.fill { animation: fill ${secs}s ${ease} both; transform-box: fill-box; transform-origin: left center; }`
    : ''

  // The rail, and the part already run.
  let body = `<rect x="${x0}" y="${Y - 1.5}" width="${span}" height="3" rx="1.5" class="f-muted-soft"/>`
  if (to > 0) {
    const len = tip - x0
    body +=
      `<clipPath id="run"><rect x="${x0}" y="${Y - 1.5}" width="${len}" height="3" rx="1.5"/></clipPath>` +
      `<g class="fill"><rect x="${x0}" y="${Y - 1.5}" width="${len}" height="3" rx="1.5" class="f-${tone}"/></g>` +
      (isLive(r.phase)
        ? `<g clip-path="url(#run)"><rect class="shimmer" x="${x0 - 120}" y="${Y - 2}" width="120" height="4" fill="url(#sheen)" style="animation: shimmer 2.2s ease-in-out infinite"/></g>`
        : '')
  }

  for (let i = 0; i < STOPS; i++) body += flowerAt(r, i, at(i))

  // The vine's growing tip.
  const idle = r.phase === 'offer' || r.phase === 'queued' || isLive(r.phase) ? ' breathe' : ''
  body +=
    // Half size, so the rings stay inside the card.
    (r.phase === 'started' ? `<g transform="translate(${tip} ${Y - 18}) scale(.5)">${burst(0, 0, 'ok', 900)}</g>` : '') +
    `<g class="leg"><g class="${r.phase === 'failed' ? 'shake' : ''}">` +
    `<circle cx="${tip}" cy="${Y}" r="5" class="f-${tone}${idle}" fill-opacity=".25"/>` +
    `<circle cx="${tip}" cy="${Y}" r="3" class="f-${tone}"/>` +
    `</g></g>`
  return [body, css]
}

function pill(label: string, tone: Tone, x: number, y: number, w: number, live: boolean): string {
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="22" rx="11" class="f-${tone}-soft"/>` +
    `<circle cx="${x + 13}" cy="${y + 11}" r="4" class="f-${tone}${live ? ' breathe' : ''}"/>` +
    `<text x="${x + 23}" y="${y + 15}" font-size="12" class="b" style="fill:var(--${tone})">${esc(label)}</text>`
  )
}

/** "12 s of about 40 s": what the writing takes, in time, the one thing known of it. */
export function pace(seconds: number, estimate: number): string {
  return seconds <= estimate ? `${seconds} s of about ${estimate} s` : `${seconds} s, a little longer than usual`
}
