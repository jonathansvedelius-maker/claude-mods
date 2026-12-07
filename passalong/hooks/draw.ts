import type { Phase, Run } from '../types'
import { BLOOM_CSS, UNBORN, flower } from './bloom'
import { SHEEN_DEFS, burst, esc, fit, svgDoc, type Tone } from './svg-kit'

// The relay: a vine grows from this chat to the next one, with a flower at each
// stop, from a bud to full bloom.
//
// The drawing depends on the run alone, never on the clock: a redraw for any
// other reason hands the surface the same markup, so no animation restarts.

const H = 136
/** Taller while the model writes, for the page being written. */
const H_WRITING = 190
const STOPS = ['This chat', 'Read', 'Written', 'Saved'] as const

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
      return 'Hands over when Claude is done'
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
  const x0 = 34
  const span = W - 2 * x0
  const at = (stop: number) => Math.round((x0 + (span * stop) / 4) * 10) / 10
  // Between stops, the tip keeps clear of the one ahead.
  const pos = (stop: number) => (Number.isInteger(stop) ? at(stop) : Math.min(at(stop), at(Math.ceil(stop)) - 24))
  const y = 98
  const isPage = r.phase === 'writing'
  const height = isPage ? H_WRITING : H
  const [from, to, legSecs] = LEG[r.phase]
  const secs = isPage ? (r.estimate ?? legSecs) : legSecs
  // Writing moves at an even pace, so it is seen to move all the way.
  const ease = isPage ? 'linear' : 'cubic-bezier(.16,.8,.3,1)'
  const tone: Tone = r.phase === 'failed' ? 'fail' : 'ok'
  const [label, labelTone] = badge(r)
  const pillWidth = Math.round(label.length * 6 + 34)

  const travel = pos(to) - pos(from)
  const css = secs
    ? `@keyframes leg { from { transform: translateX(${-travel}px); } to { transform: none; } }` +
      `@keyframes fill { from { transform: scaleX(${pos(to) > x0 ? ((pos(from) - x0) / (pos(to) - x0)).toFixed(4) : 0}); } to { transform: none; } }` +
      `.leg { animation: leg ${secs}s ${ease} both; }` +
      `.fill { animation: fill ${secs}s ${ease} both; transform-box: fill-box; transform-origin: left center; }`
    : ''

  let body =
    SHEEN_DEFS +
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${height - 1}" rx="14" class="card"/>` +
    `<text x="20" y="29" font-size="15" class="bb">${esc(fit(headline(r), W - 56 - pillWidth, 15))}</text>` +
    pill(label, labelTone, W - 16 - pillWidth, 13, pillWidth, isLive(r.phase))

  // The rail, and the part already run.
  body += `<rect x="${x0}" y="${y - 2}" width="${span}" height="4" rx="2" class="f-muted-soft"/>`
  if (to > 0) {
    const len = pos(to) - x0
    body +=
      `<clipPath id="run"><rect x="${x0}" y="${y - 2}" width="${len}" height="4" rx="2"/></clipPath>` +
      `<g class="fill"><rect x="${x0}" y="${y - 2}" width="${len}" height="4" rx="2" class="f-${tone}"/></g>` +
      (isLive(r.phase)
        ? `<g clip-path="url(#run)"><rect class="shimmer" x="${x0 - 120}" y="${y - 2}" width="120" height="4" fill="url(#sheen)" style="animation: shimmer 2.2s ease-in-out infinite"/></g>`
        : '')
  }

  // The stops. The last is the project the next chat opens in.
  const names = [...STOPS, r.project]
  const isTight = W < 440
  names.forEach((name, i) => {
    const x = at(i)
    if (i > to) body += `<g style="${UNBORN}" opacity=".3">${flower(i, x, y - 1)}</g>`
    else {
      const isHere = i === Math.floor(to)
      const mood = isHere && r.phase === 'failed' ? 'wilted' : isHere && i > Math.floor(from) ? 'opening' : 'still'
      body += `<g style="color:var(--ok)">${flower(i, x, y - 1, mood, Math.round(secs * 450), isHere && isLive(r.phase))}</g>`
    }
    if (isTight && i > 0 && i < 4) return
    const anchor = i === 0 ? 'start' : i === 4 ? 'end' : 'middle'
    const tx = i === 0 ? 20 : i === 4 ? W - 20 : x
    const room = isTight ? W / 2 - 30 : span / 4 + (i === 4 ? 20 : -6)
    body += `<text x="${tx}" y="${y + 24}" font-size="11.5" text-anchor="${anchor}" class="${i === 4 ? 'b' : 't2'}">${esc(fit(name, room, 11.5))}</text>`
  })

  // The vine's growing tip.
  const bx = pos(to)
  const idle = r.phase === 'offer' || r.phase === 'queued' || isLive(r.phase) ? ' breathe' : ''
  body +=
    (r.phase === 'started' ? burst(bx, y - 33, 'ok', 900) : '') +
    `<g class="leg"><g class="${r.phase === 'failed' ? 'shake' : ''}">` +
    `<circle cx="${bx}" cy="${y}" r="8" class="f-${tone}${idle}" fill-opacity=".25"/>` +
    `<circle cx="${bx}" cy="${y}" r="4" class="f-${tone}"/>` +
    `</g></g>`

  if (isPage) body += page(20, 136, W - 40)

  return { source: svgDoc(W, height, body, css + BLOOM_CSS + (isPage ? PAGE_CSS : '')), width: W, height, alt: `${headline(r)}. ${label}. The next chat opens in ${r.project}.` }
}

function pill(label: string, tone: Tone, x: number, y: number, w: number, live: boolean): string {
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="22" rx="11" class="f-${tone}-soft"/>` +
    `<circle cx="${x + 13}" cy="${y + 11}" r="4" class="f-${tone}${live ? ' breathe' : ''}"/>` +
    `<text x="${x + 23}" y="${y + 15}" font-size="12" class="b" style="fill:var(--${tone})">${esc(label)}</text>`
  )
}

/** Seconds for the page to fill with words before it starts over. */
const PAGE_LOOP = 7
const PAGE_CSS =
  `@keyframes word { 0% { opacity: 0; transform: scaleX(0); } 3% { opacity: .9; transform: none; } 90% { opacity: .35; transform: none; } 97%, 100% { opacity: 0; } }` +
  `.word { animation: word ${PAGE_LOOP}s ease-out infinite both; transform-box: fill-box; transform-origin: left center; }` +
  // Still, for those who asked for less motion: the words stand written.
  `@media (prefers-reduced-motion: reduce) { .word { animation: none !important; opacity: .4; } }`

/** A sheet where words are written one by one, over and over: work, not a count. */
function page(x: number, y: number, w: number): string {
  let out = `<rect x="${x}" y="${y}" width="${w}" height="42" rx="9" class="f-muted-soft" fill-opacity=".6"/>`
  const widths = [34, 52, 22, 64, 40, 28, 58, 18, 46, 36]
  const words: [number, number, number][] = []
  for (let line = 0, i = 0; line < 2; line++) {
    for (let wx = x + 14; ; i++) {
      const ww = widths[i % widths.length]!
      if (wx + ww > x + w - (line ? 70 : 14)) break
      words.push([wx, y + 11 + line * 14, ww])
      wx += ww + 8
    }
    i += 3
  }
  words.forEach(([wx, wy, ww], i) => {
    // Each word waits its turn; the last is written at 80% of the loop.
    out += `<rect class="word f-accent" x="${wx}" y="${wy}" width="${ww}" height="6" rx="3" style="animation-delay:${((i / words.length) * PAGE_LOOP * 0.8).toFixed(2)}s"/>`
  })
  return out
}

/** "12 s of about 40 s": what the writing takes, in time, the one thing known of it. */
export function pace(seconds: number, estimate: number): string {
  return seconds <= estimate ? `${seconds} s of about ${estimate} s` : `${seconds} s, a little longer than usual`
}
