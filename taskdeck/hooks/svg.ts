// The deck's graphics as SVG, for the surfaces that draw `Svg` (desktop,
// VS Code, mobile). Pure string builders: SMIL only, no script, no clock.
// Every source depends only on its arguments, so a redraw with the same
// arguments keeps the frame (and its running animation) as it is.
// The terminal never sees these; it keeps its Box bars, braille spinner and
// half-block Clawd in ./live.tsx.

import type { Hat, Mood } from './live'

const TRACK = 'rgba(127,127,127,0.22)'
const MUTED = '#a1a1aa'
const EASE = 'calcMode="spline" keyTimes="0;1" keySplines="0.22 1 0.36 1"'
const FONT = 'font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"'

const r1 = (n: number) => Math.round(n * 10) / 10

/** `scale` draws the same art smaller or larger: the viewBox keeps the art's own units. */
const svg = (w: number, h: number, body: string, scale = 1) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${r1(w * scale)}" height="${r1(h * scale)}" viewBox="0 0 ${w} ${h}">${body}</svg>`


const COLOR = /^#[0-9a-fA-F]{3,8}$/
/** A colour that is not a plain hex never reaches the markup. */
const safe = (color: string, fallback = '#a78bfa') => (COLOR.test(color) ? color : fallback)

/** Text for inside the markup: XML's five specials escaped, controls dropped. */
export const xml = (s: string) =>
  s
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

// ---------------------------------------------------------------- context meter

export const METER_W = 80
export const METER_H = 8

/** Context meter: a rounded bar whose gradient runs purple → yellow → orange →
 * red along the whole track, so the fill's end shows how full the window is.
 * `animate` grows the fill from `fromPct` to `pct` (and lets one sweep of
 * light follow it): pass it only right after the value changed. */
export const meterSvg = (pct: number, fromPct: number, animate: boolean, W = METER_W, H = METER_H): string => {
  const width = (p: number) => (p <= 0 ? 0 : r1(Math.max(H, (Math.min(100, p) / 100) * W)))
  const to = width(pct)
  const from = width(fromPct)
  const moving = animate && from !== to
  const grow = moving
    ? `<animate attributeName="width" from="${from}" to="${to}" dur="0.8s" fill="freeze" ${EASE}/>`
    : ''
  return svg(W, H, [
    '<defs>',
    `<linearGradient id="g" x1="0" x2="${W}" y1="0" y2="0" gradientUnits="userSpaceOnUse">`,
    '<stop offset="0" stop-color="#7c3aed"/>',
    '<stop offset="0.4" stop-color="#a78bfa"/>',
    '<stop offset="0.55" stop-color="#eab308"/>',
    '<stop offset="0.8" stop-color="#f97316"/>',
    '<stop offset="0.95" stop-color="#ef4444"/>',
    '</linearGradient>',
    '<linearGradient id="s" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>',
    `<clipPath id="c"><rect width="${to}" height="${H}" rx="${H / 2}">${grow}</rect></clipPath>`,
    '</defs>',
    `<rect width="${W}" height="${H}" rx="${H / 2}" fill="${TRACK}"/>`,
    `<rect width="${W}" height="${H}" fill="url(#g)" clip-path="url(#c)"/>`,
    moving
      ? `<rect x="-24" width="24" height="${H}" fill="url(#s)" clip-path="url(#c)" opacity="0"><animate attributeName="x" from="-24" to="${to}" dur="0.9s" begin="0.2s" fill="freeze"/><animate attributeName="opacity" values="0;1;0" dur="0.9s" begin="0.2s" fill="freeze"/></rect>`
      : '',
  ].join(''))
}

// ---------------------------------------------------------------- spinners

export const SPIN_SIZE = 12

/** A ring spinner: a quarter arc turning once every 1.2 s on a faint ring. */
export const spinnerSvg = (color: string): string => {
  const c = safe(color)
  const S = SPIN_SIZE
  const r = 4.5
  const len = 2 * Math.PI * r
  return svg(S, S, [
    `<circle cx="${S / 2}" cy="${S / 2}" r="${r}" fill="none" stroke="${TRACK}" stroke-width="2"/>`,
    `<circle cx="${S / 2}" cy="${S / 2}" r="${r}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-dasharray="${r1(len * 0.28)} ${r1(len)}">`,
    `<animateTransform attributeName="transform" type="rotate" from="0 ${S / 2} ${S / 2}" to="360 ${S / 2} ${S / 2}" dur="1.2s" repeatCount="indefinite"/>`,
    '</circle>',
  ].join(''))
}

export const ORBIT_SIZE = 14

/** The band's mark: one dot per running job (up to six) in its own colour,
 * circling a faint ring; the lead dot leaves a short comet tail. */
export const orbitSvg = (colors: string[]): string => {
  const S = ORBIT_SIZE
  const c = S / 2
  const r = 4.6
  const dots = (colors.length > 0 ? colors : ['#a78bfa']).slice(0, 6).map(col => safe(col))
  const len = 2 * Math.PI * r
  const parts = [
    `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${TRACK}" stroke-width="1.4"/>`,
    `<g><animateTransform attributeName="transform" type="rotate" from="0 ${c} ${c}" to="360 ${c} ${c}" dur="${dots.length > 1 ? 2.4 : 1.4}s" repeatCount="indefinite"/>`,
    `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${dots[0]}" stroke-width="1.4" stroke-linecap="round" stroke-opacity="0.45" stroke-dasharray="${r1(len * 0.22)} ${r1(len)}" transform="rotate(-80 ${c} ${c})"/>`,
    ...dots.map((col, i) => {
      const a = (i / dots.length) * 2 * Math.PI - Math.PI / 2
      return `<circle cx="${r1(c + r * Math.cos(a))}" cy="${r1(c + r * Math.sin(a))}" r="${i === 0 ? 1.9 : 1.6}" fill="${col}"/>`
    }),
    '</g>',
  ]
  return svg(S, S, parts.join(''))
}

// ---------------------------------------------------------------- Clawd

// Twelve pixels wide and eleven tall: three rows of hat over Clawd's body
// (eyes, arms, two more rows), then two rows of legs.
const P = 2.5
export const CLAWD_W = 12 * P
export const CLAWD_H = 11 * P
/** The art pixel on an agent card: 2 px, a whole number so the edges stay crisp. */
export const CARD_P = 2

type Sprite = { color: string; rows: [string, string, string]; accent?: { color: string; rows: [string, string, string] }; spin?: boolean }

// '#' a pixel in the hat's colour; in `accent`, '#' a pixel in the accent's.
export const HAT_SPRITES: Record<Hat, Sprite> = {
  hardhat: { color: '#facc15', rows: ['....####....', '...######...', '.##########.'], accent: { color: '#ca8a04', rows: ['............', '.....##.....', '............'] } },
  explorer: { color: '#d6b56d', rows: ['...######...', '...######...', '############'], accent: { color: '#7c5a2a', rows: ['............', '...######...', '............'] } },
  tophat: { color: '#475569', rows: ['...######...', '...######...', '.##########.'], accent: { color: '#ef4444', rows: ['............', '...######...', '............'] } },
  wizard: { color: '#8b5cf6', rows: ['.....##.....', '....####....', '.##########.'], accent: { color: '#fde047', rows: ['.....#......', '.....#......', '............'] } },
  detective: { color: '#b45309', rows: ['...#####....', '..#######...', '.##########.'], accent: { color: '#78350f', rows: ['............', '..#######...', '............'] } },
  propeller: { color: '#22d3ee', rows: ['.##########.', '.....##.....', '...######...'], accent: { color: '#f472b6', rows: ['............', '............', '...#.##.#...'] }, spin: true },
  beanie: { color: '#f87171', rows: ['.....##.....', '...######...', '..########..'], accent: { color: '#fecaca', rows: ['.....##.....', '............', '..#.#.#.#...'] } },
  crown: { color: '#fbbf24', rows: ['..#..##..#..', '..########..', '..########..'], accent: { color: '#ef4444', rows: ['............', '.....##.....', '............'] } },
  chef: { color: '#f4f4f5', rows: ['...######...', '..########..', '...######...'], accent: { color: '#d4d4d8', rows: ['............', '....#..#....', '............'] } },
  headphones: { color: '#fbbf24', rows: ['...######...', '..#......#..', '.#........#.'] },
  knight: { color: '#94a3b8', rows: ['.....##.....', '..########..', '..########..'], accent: { color: '#ef4444', rows: ['.....##.....', '............', '............'] } },
  scholar: { color: '#1e3a8a', rows: ['############', '....####....', '...######...'], accent: { color: '#fbbf24', rows: ['...........#', '...........#', '............'] } },
  cap: { color: '#34d399', rows: ['...######...', '..########..', '..##########'], accent: { color: '#059669', rows: ['.....##.....', '............', '............'] } },
}

const CLAWD = '#d97757'
const CLAWD_DARK = '#b85c3e'
const BODY_COLOR: Record<Mood, string> = { run: CLAWD, wait: CLAWD, done: CLAWD, fail: '#ef4444', stop: '#71717a' }
const EYE = '#1c1917'

// Body rows 3..8 and legs 9..10, over the same twelve columns.
const BODY = ['..########..', '..########..', '..########..', '############', '..########..', '..########..']
const LEGS_A = ['..#.#..#.#..', '..#.#..#.#..']
const LEGS_STEP1 = ['..#.#..#.#..', '..#....#....']
const LEGS_STEP2 = ['..#.#..#.#..', '....#....#..']

const px = (rows: string[], top: number, color: string, extra = '') => {
  const out: string[] = []
  rows.forEach((row, y) => {
    // runs of '#' become one rect each: fewer nodes, no hairline seams
    for (let x = 0; x < row.length; ) {
      if (row[x] !== '#') {
        x += 1
        continue
      }
      let end = x
      while (row[end] === '#') end += 1
      out.push(`<rect x="${x * P}" y="${(top + y) * P}" width="${(end - x) * P}" height="${P}" fill="${color}"${extra}/>`)
      x = end
    }
  })
  return out.join('')
}

/** Clawd in a hat, as pixel art, `pixel` px to an art pixel (12 × 11 of them). Running: he walks (legs step, body bobs) and
 * blinks; waiting: he breathes slowly and blinks; failed: x-eyes and red;
 * stopped: grey and still; done: still, with a small green badge. */
export const clawdSvg = (hat: Hat, mood: Mood, pixel = P): string => {
  const sprite = HAT_SPRITES[hat] ?? HAT_SPRITES.hardhat
  const grey = mood === 'stop'
  const body = BODY_COLOR[mood]
  const hatColor = grey ? MUTED : sprite.color
  const accent = sprite.accent && !grey ? sprite.accent : undefined
  const awake = mood === 'run' || mood === 'wait'

  // the hat, its accent, and a propeller's blades that spin
  const hatRows = sprite.spin ? (['............', sprite.rows[1], sprite.rows[2]] as const) : sprite.rows
  let hatSvg = px([...hatRows], 0, hatColor) + (accent ? px([...accent.rows], 0, accent.color) : '')
  if (sprite.spin) {
    const blades = px([sprite.rows[0]], 0, hatColor)
    hatSvg += awake
      ? `<g transform="translate(${6 * P} 0)"><g><animateTransform attributeName="transform" type="scale" values="1 1;0.15 1;1 1" dur="0.35s" repeatCount="indefinite"/><g transform="translate(${-6 * P} 0)">${blades}</g></g></g>`
      : blades
  }
  // headphones: the band over the hat rows, a cup on each side of the head
  if (hat === 'headphones') hatSvg += px(['##........##', '##........##'], 4, grey ? MUTED : '#78716c')

  const shade = `<rect x="${2 * P}" y="${8 * P}" width="${8 * P}" height="${P}" fill="${CLAWD_DARK}" opacity="${grey ? 0 : 0.5}"/>`
  const bodySvg = px(BODY, 3, body) + (mood === 'fail' || grey ? '' : shade)

  // eyes: two tall pixels, an x on failure, a blink now and then while awake
  const eyeAt = (x: number) => `<rect x="${x * P}" y="${4 * P}" width="${P}" height="${2 * P}" fill="${EYE}"/>`
  let eyes: string
  if (mood === 'fail') {
    const cross = (x: number) =>
      `<path d="M${x * P - 1} ${4 * P - 0.5} l${P + 2} ${2 * P + 1} M${x * P + P + 1} ${4 * P - 0.5} l${-P - 2} ${2 * P + 1}" stroke="${EYE}" stroke-width="1.3" stroke-linecap="round"/>`
    eyes = cross(4) + cross(7)
  } else if (awake) {
    const blink = `<animate attributeName="opacity" values="1;1;0;1" keyTimes="0;0.94;0.97;1" dur="${mood === 'run' ? 3.6 : 4.8}s" repeatCount="indefinite" calcMode="discrete"/>`
    const shut = `<animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.94;0.97;1" dur="${mood === 'run' ? 3.6 : 4.8}s" repeatCount="indefinite" calcMode="discrete"/>`
    eyes = `<g>${eyeAt(4)}${eyeAt(7)}${blink}</g><g opacity="0"><rect x="${4 * P}" y="${5 * P}" width="${P}" height="${P * 0.5}" fill="${EYE}"/><rect x="${7 * P}" y="${5 * P}" width="${P}" height="${P * 0.5}" fill="${EYE}"/>${shut}</g>`
  } else {
    eyes = eyeAt(4) + eyeAt(7)
  }

  // legs: two steps that take turns while running, standing otherwise
  const legs =
    mood === 'run'
      ? `<g>${px(LEGS_STEP1, 9, body)}<animate attributeName="opacity" values="1;0" dur="0.42s" repeatCount="indefinite" calcMode="discrete"/></g>` +
        `<g opacity="0">${px(LEGS_STEP2, 9, body)}<animate attributeName="opacity" values="0;1" dur="0.42s" repeatCount="indefinite" calcMode="discrete"/></g>`
      : px(LEGS_A, 9, body)

  // the bob: a pixel-sized hop per step while running, a slow breath while waiting
  const bob =
    mood === 'run'
      ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -1;0 0" dur="0.42s" repeatCount="indefinite"/>`
      : mood === 'wait'
        ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -0.8;0 0" dur="2.6s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"/>`
        : ''

  const badge =
    mood === 'done'
      ? `<circle cx="${11 * P}" cy="${3.5 * P}" r="${P * 1.1}" fill="#22c55e"/><path d="M${10.5 * P} ${3.5 * P} l${P * 0.4} ${P * 0.4} l${P * 0.7} ${-P * 0.8}" stroke="#fff" stroke-width="0.9" fill="none" stroke-linecap="round"/>`
      : ''

  return svg(CLAWD_W, CLAWD_H + 1, `<g transform="translate(0 1)"><g>${bob}${hatSvg}${bodySvg}${eyes}</g>${legs}${badge}</g>`, pixel / P)
}

// ---------------------------------------------------------------- server health

export const PULSE_W = 40
export const PULSE_H = 12

/** A heartbeat for a server that answers (a beat runs along the line), a
 * flat, fading red line for one that does not. */
export const pulseSvg = (isUp: boolean): string => {
  const W = PULSE_W
  const H = PULSE_H
  const mid = H / 2
  if (!isUp) {
    return svg(W, H, `<line x1="1" y1="${mid}" x2="${W - 1}" y2="${mid}" stroke="#ef4444" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2 3"><animate attributeName="opacity" values="1;0.35;1" dur="1.6s" repeatCount="indefinite"/></line>`)
  }
  const d = `M1 ${mid} H13 L16 ${mid - 4.5} L19 ${mid + 4} L22 ${mid - 1.5} L24 ${mid} H${W - 1}`
  const len = 60
  return svg(W, H, [
    `<path d="${d}" fill="none" stroke="#22c55e" stroke-opacity="0.28" stroke-width="1.3" stroke-linejoin="round"/>`,
    `<path d="${d}" fill="none" stroke="#22c55e" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="14 ${len}">`,
    `<animate attributeName="stroke-dashoffset" from="14" to="${-len + 14}" dur="1.4s" repeatCount="indefinite"/>`,
    '</path>',
  ].join(''))
}

// ---------------------------------------------------------------- finished jobs

export const STATUS_SIZE = 12

/** A finished job's mark: a check that draws itself, a cross, or a square.
 * `fresh` plays the arrival (the ring pops, the check draws) once. */
export const statusSvg = (status: 'completed' | 'failed' | 'killed', fresh: boolean): string => {
  const S = STATUS_SIZE
  const c = S / 2
  const pop = fresh
    ? `<animateTransform attributeName="transform" type="scale" values="0.4;1.15;1" keyTimes="0;0.6;1" dur="0.45s" fill="freeze" additive="sum"/>`
    : ''
  const group = (fill: string, mark: string) =>
    `<g transform="translate(${c} ${c})"><g>${pop}<circle r="5.2" fill="${fill}"/><g transform="translate(${-c} ${-c})">${mark}</g></g></g>`
  if (status === 'completed') {
    const len = 9
    const draw = fresh
      ? ` stroke-dasharray="${len}" stroke-dashoffset="${len}"><animate attributeName="stroke-dashoffset" from="${len}" to="0" dur="0.35s" begin="0.2s" fill="freeze"/></path>`
      : '/>'
    return svg(S, S, group('#22c55e', `<path d="M3.6 6.2 L5.3 7.9 L8.5 4.4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"${draw}`))
  }
  if (status === 'failed') {
    return svg(S, S, group('#ef4444', '<path d="M4.2 4.2 L7.8 7.8 M7.8 4.2 L4.2 7.8" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>'))
  }
  return svg(S, S, group('#71717a', '<rect x="4.3" y="4.3" width="3.4" height="3.4" rx="0.6" fill="#fff"/>'))
}

// ---------------------------------------------------------------- timeline

/** One job on the timeline. `color` is its kind's colour and never changes;
 * how a finished job ended is `mark`, drawn at the end of its bar. */
export type Lane = {
  label: string
  kind: string
  color: string
  start: number
  end: number | null
  mark?: 'done' | 'failed' | 'stopped'
  /** An agent's tool calls: when, and r read, s search, e edit, b bash, o other. */
  ticks?: [number, string][]
}

/** A tick's colour and legend word, by the sort of tool call; light, to read on a bar. */
export const TICK: Record<string, { color: string; word: string }> = {
  r: { color: '#e0f2fe', word: 'read' },
  s: { color: '#fde047', word: 'search' },
  e: { color: '#fb923c', word: 'edit' },
  b: { color: '#5eead4', word: 'bash' },
  o: { color: '#27272a', word: 'other' },
}
/** Which tick wins a pixel shared by two: a change over a look. */
const TICK_RANK: Record<string, number> = { e: 4, b: 3, s: 2, r: 1, o: 0 }

const MARK: Record<NonNullable<Lane['mark']>, { glyph: string; color: string; word: string }> = {
  done: { glyph: '✓', color: '#4ade80', word: 'done' },
  failed: { glyph: '✕', color: '#f87171', word: 'failed' },
  stopped: { glyph: '■', color: '#9ca3af', word: 'stopped' },
}
const RUN_GLYPH = '▸'

const pad2 = (n: number) => String(n).padStart(2, '0')
const hhmm = (ms: number) => {
  const d = new Date(ms)
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}
const hhmmss = (ms: number) => `${hhmm(ms)}:${pad2(new Date(ms).getSeconds())}`

/** A run time, short: 42s, 4m 05s, 1h 12m. */
export const runTime = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ${pad2(s % 60)}s`
  return `${Math.floor(m / 60)}h ${pad2(m % 60)}m`
}

// gridline steps, from ten seconds to an hour
const STEPS = [10_000, 15_000, 30_000, 60_000, 120_000, 300_000, 600_000, 900_000, 1_800_000, 3_600_000]

/** How wide the timeline is drawn, in CSS pixels. The pane gives no pixel
 * width, and its columns say too little of one to go by: a drawing wider than
 * its slot is scaled down, text and all, and a narrower one is never scaled
 * up. So it is drawn at one width that fits a pane of the size it shows in,
 * and its text stays at the size it is written in. */
export const TIMELINE_W = 560
export const timelineWidth = (columns: number) => (columns < 60 ? 440 : TIMELINE_W)

/** How much clock the timeline shows while something runs: the first that
 * fits what has run so far with room to spare. It changes only when a run
 * outgrows it, so the scale holds still for minutes at a time. */
const WINDOWS = [120_000, 300_000, 600_000, 900_000, 1_800_000, 3_600_000, 7_200_000, 14_400_000]
/** The window for a run of `span` ms. Given the window shown last (`held`),
 * it keeps that one while the run still fits it and fills more than a third
 * of it, so lanes coming and going do not flip the scale back and forth; when
 * it does shrink, it shrinks to one with room to grow, not one it outgrows
 * in a few seconds. */
export const timelineWindow = (span: number, held?: number): number => {
  const fit = (share: number) => WINDOWS.find(w => span <= w * share) ?? Math.ceil(span / share / 3_600_000) * 3_600_000
  if (held === undefined || span > held * 0.85) return fit(0.85)
  return span < held * 0.3 ? fit(0.4) : held
}
/** How long one drawing slides on its own before it stops and waits for a redraw. */
const SLIDE_S = 120

/** The timeline as one drawing, an annotated Gantt: a lane per job with its
 * bar from start to end on a shared clock, gridlines on round clock times,
 * the colour of the job's kind, and for a finished job a status mark and its
 * run time. A legend names the kinds and marks in the drawing.
 *
 * While something runs, the clock is a window of fixed length that ends a
 * little after now, and "now" stands still near the right edge. Everything
 * on the clock slides left at the clock's own pace (SMIL, linear) and a live
 * bar grows to keep its end on "now". Since the scale is fixed, a redraw puts
 * everything exactly where the slide had taken it, so nothing jumps; the
 * scale changes only when the run outgrows its window.
 * `now` is best rounded by the caller, so a redraw within the same few
 * seconds keeps the same drawing; `held` is the window from timelineWindow,
 * which the caller keeps from one drawing to the next. */
export const timelineSvg = (lanes: Lane[], now: number, width: number, held?: number): string => {
  const W = width
  // type sizes: a name, and the small print (run times, marks, the axis, the legend)
  const BIG = 13
  const SMALL = 11.5
  // each lane is its name on a line of its own, then its bar under it, so
  // long names cost no track width
  const NAME = 17
  const BAR = 15
  const LANE = NAME + BAR + 6
  const AXIS = 20
  const LEGEND_ROW = 18
  const x0 = 2
  const trackW = W - x0 - 10
  const first = lanes.length ? Math.min(...lanes.map(l => l.start)) : now
  const anyLive = lanes.some(l => l.end === null)
  // room above the lanes for the word "now", which shows only while something runs
  const TOP = anyLive ? 18 : 4
  // with nothing running the clock ends just after the last job, so old bars
  // keep the whole width instead of crowding to the left of where now was
  const lastEnd = lanes.length ? Math.max(...lanes.map(l => l.end ?? now)) : now
  const doneSpan = Math.max(10_000, lastEnd - first)
  const runSpan = now - first
  const windowMs = held !== undefined && runSpan <= held * 0.85 ? held : timelineWindow(runSpan)
  const lo = anyLive ? now + windowMs * 0.12 - windowMs : first
  const last = anyLive ? lo + windowMs : lastEnd + Math.max(2_000, doneSpan * 0.12)
  // live: unclamped, what falls outside is clipped; finished: the whole run fits
  const x = (t: number) => r1(x0 + ((anyLive ? t : Math.min(last, Math.max(first, t))) - lo) / (last - lo) * trackW)
  const nowX = x(now)
  const endX = x0 + trackW
  // how far the clock slides in one drawing's SLIDE_S seconds
  const slide = r1((SLIDE_S * 1000 / (last - lo)) * trackW)
  const bottom = TOP + lanes.length * LANE
  // about how wide a string is drawn, at a size
  const textW = (s: string, size = SMALL) => s.length * size * 0.56
  // a name's room in characters
  const chars = Math.max(6, Math.floor((W - 20) / (BIG * 0.56)))
  const clip = (s: string) => (s.length > chars ? s.slice(0, chars - 1) + '…' : s)

  const parts: string[] = [
    '<defs><linearGradient id="sh" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      (anyLive ? `<clipPath id="tl"><rect x="${x0}" y="0" width="${trackW}" height="${bottom + AXIS}"/></clipPath>` : '') +
      '</defs>',
  ]
  // what is on the clock: slides left while something runs
  const clock: string[] = []

  // gridlines on round clock times, at least 84 px apart, each with its time;
  // while live, on past the right edge as far as the slide will bring in
  const step = STEPS.find(s => (s / (last - lo)) * trackW >= 84) ?? STEPS[STEPS.length - 1]!
  const fmt = step < 60_000 ? hhmmss : hhmm
  const gridEnd = anyLive ? last + SLIDE_S * 1000 : last
  for (let t = Math.ceil(lo / step) * step; t <= gridEnd; t += step) {
    const gx = x(t)
    clock.push(`<line x1="${gx}" x2="${gx}" y1="${TOP - 2}" y2="${bottom}" stroke="${TRACK}" stroke-width="1"/>`)
    if (anyLive || (gx - x0 > 26 && endX - gx > 26))
      clock.push(`<text x="${gx}" y="${bottom + 15}" font-size="${SMALL}" fill="${MUTED}" text-anchor="middle" ${FONT}>${fmt(t)}</text>`)
  }
  parts.push(`<line x1="${x0}" x2="${endX}" y1="${bottom}" y2="${bottom}" stroke="${TRACK}" stroke-width="1"/>`)

  lanes.forEach((l, i) => {
    const y = TOP + i * LANE
    const by = y + NAME + 1
    const mid = by + BAR / 2 + SMALL * 0.36
    const color = safe(l.color, MUTED)
    const a = x(l.start)
    const isLive = l.end === null
    // finished: the name starts where its bar starts, unless that would push it
    // off the right; live: at the left edge, which holds still while the bars slide
    const nx = anyLive ? x0 : r1(Math.max(0, Math.min(a, W - textW(clip(l.label), BIG) - 4)))
    parts.push(`<text x="${nx}" y="${y + NAME - 4}" font-size="${BIG}" fill="${MUTED}" ${FONT}>${xml(clip(l.label))}</text>`)
    // the agent's tool calls as thin ticks across its bar: one per two pixels, a change winning over a look
    const ticks = () => {
      const cols = new Map<number, string>()
      for (const [at, sort] of l.ticks ?? []) {
        if (at < l.start || at > (l.end ?? now)) continue
        const cx = Math.round(x(at) / 2) * 2
        const had = cols.get(cx)
        if (had === undefined || (TICK_RANK[sort] ?? 0) > (TICK_RANK[had] ?? 0)) cols.set(cx, sort)
      }
      const out: string[] = []
      for (const [cx, sort] of cols) {
        const c = (TICK[sort] ?? TICK.o!).color
        out.push(`<line x1="${cx}" x2="${cx}" y1="${by + 2}" y2="${by + BAR - 2}" stroke="${c}" stroke-width="1.5"/>`)
      }
      return out.join('')
    }
    if (isLive) {
      // from its start to now, growing as fast as the clock slides, so its end stays on now
      const w = r1(Math.max(BAR, nowX - a))
      const grow = `<animate attributeName="width" from="${w}" to="${r1(w + slide)}" dur="${SLIDE_S}s" fill="freeze"/>`
      clock.push(`<clipPath id="l${i}"><rect x="${a}" y="${by}" width="${w}" height="${BAR}" rx="4">${grow}</rect></clipPath>`)
      clock.push(`<rect x="${a}" y="${by}" width="${w}" height="${BAR}" rx="4" fill="${color}">${grow}</rect>`)
      clock.push(ticks())
      // a soft light running along the live bar
      clock.push(`<rect x="${r1(a - 30)}" y="${by}" width="30" height="${BAR}" fill="url(#sh)" clip-path="url(#l${i})"><animate attributeName="x" from="${r1(a - 30)}" to="${r1(a + w)}" dur="2.2s" repeatCount="indefinite"/></rect>`)
      // the running mark stands just past now
      parts.push(`<text x="${r1(nowX + 4)}" y="${mid}" font-size="${BIG}" fill="${color}" font-weight="600" ${FONT}>${RUN_GLYPH}</text>`)
    } else {
      const b = Math.max(a + BAR, x(l.end!))
      const w = r1(b - a)
      const time = runTime(l.end! - l.start)
      const m = MARK[l.mark ?? 'done']
      clock.push(`<rect x="${a}" y="${by}" width="${w}" height="${BAR}" rx="4" fill="${color}" opacity="0.55"/>`)
      const tickLines = ticks()
      // the run time inside the bar when it fits and no ticks cross it, else after the mark
      const inside = !tickLines && textW(time) + 10 <= w
      clock.push(tickLines)
      if (inside) clock.push(`<text x="${r1(a + 6)}" y="${mid}" font-size="${SMALL}" fill="#18181b" ${FONT}>${time}</text>`)
      clock.push(`<text x="${r1(b + 5)}" y="${mid}" font-size="${BIG}" fill="${m.color}" font-weight="600" ${FONT}>${m.glyph}${inside ? '' : ` <tspan font-weight="400" fill="${MUTED}">${time}</tspan>`}</text>`)
    }
  })

  // the clock under the names and marks: still when nothing runs, else
  // clipped to the track and sliding left at the clock's pace
  parts.splice(
    1,
    0,
    anyLive
      ? `<g clip-path="url(#tl)"><g><animateTransform attributeName="transform" type="translate" from="0 0" to="${-slide} 0" dur="${SLIDE_S}s" fill="freeze"/>${clock.join('')}</g></g>`
      : clock.join(''),
  )

  // the "now" line over every lane, its word above them, both standing still;
  // with nothing running there is no now on the drawing
  if (anyLive)
    parts.push(
      `<line x1="${nowX}" x2="${nowX}" y1="${TOP - 2}" y2="${bottom + 3}" stroke="${MUTED}" stroke-width="1" stroke-dasharray="2 2" opacity="0.8"/>`,
      `<text x="${nowX}" y="${TOP - 6}" font-size="${SMALL}" fill="${MUTED}" text-anchor="middle" font-weight="600" ${FONT}>now</text>`,
    )

  // the legend: the kinds in the drawing, then the marks that show
  const kinds = [...new Map(lanes.map(l => [l.kind, safe(l.color, MUTED)])).entries()]
  const marks: [string, string][] = []
  if (lanes.some(l => l.end === null)) marks.push([RUN_GLYPH, 'running'])
  for (const k of ['done', 'failed', 'stopped'] as const)
    if (lanes.some(l => l.end !== null && (l.mark ?? 'done') === k)) marks.push([MARK[k].glyph, MARK[k].word])
  const sorts = Object.keys(TICK).filter(k => lanes.some(l => (l.ticks ?? []).some(t => t[1] === k)))
  // items wrap onto a new row where the pane is too narrow for them
  const items: { w: number; draw: (lx: number, ly: number) => string }[] = [
    ...kinds.map(([kind, c]) => ({
      w: 16 + textW(kind),
      draw: (lx: number, ly: number) => `<rect x="${lx}" y="${ly - 9.5}" width="11" height="11" rx="2.5" fill="${c}"/><text x="${lx + 16}" y="${ly}" font-size="${SMALL}" fill="${MUTED}" ${FONT}>${xml(kind)}</text>`,
    })),
    ...marks.map(([glyph, word]) => {
      const c = glyph === RUN_GLYPH ? MUTED : Object.values(MARK).find(m => m.glyph === glyph)!.color
      return {
        w: 15 + textW(word),
        draw: (lx: number, ly: number) => `<text x="${lx}" y="${ly}" font-size="${SMALL}" fill="${c}" ${FONT}>${glyph}</text><text x="${lx + 15}" y="${ly}" font-size="${SMALL}" fill="${MUTED}" ${FONT}>${word}</text>`,
      }
    }),
    ...sorts.map(k => ({
      w: 10 + textW(TICK[k]!.word),
      draw: (lx: number, ly: number) => `<rect x="${lx}" y="${ly - 10}" width="4" height="12" rx="1" fill="#71717a"/><line x1="${lx + 2}" x2="${lx + 2}" y1="${ly - 9}" y2="${ly + 1}" stroke="${TICK[k]!.color}" stroke-width="1.5"/><text x="${lx + 9}" y="${ly}" font-size="${SMALL}" fill="${MUTED}" ${FONT}>${TICK[k]!.word}</text>`,
    })),
  ]
  const legendX = x0
  let lx = legendX
  let row = 0
  const placed: string[] = []
  for (const item of items) {
    if (lx > legendX && lx + item.w > W) {
      lx = legendX
      row++
    }
    placed.push(item.draw(lx, bottom + AXIS + 14 + row * LEGEND_ROW))
    lx += item.w + 16
  }
  parts.push(...placed)
  const H = bottom + AXIS + (row + 1) * LEGEND_ROW + 4
  return svg(W, H, parts.join(''))
}
