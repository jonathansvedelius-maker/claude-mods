import type { ClientSurface } from 'claude-code'

// The parts of the deck that move. Each ticks on the surface's own frame
// clock, so the pane itself is only redrawn when a task changes.
//
// Nothing here aligns characters: the desktop draws text in a proportional
// font, so the mascots are grids of coloured Boxes and the timeline's bars
// are Boxes sized in percent.

type Lane = {
  label: string
  kind: string
  color: string
  start: number
  end: number | null
  mark?: 'done' | 'failed' | 'stopped'
  ticks?: [number, string][]
}
/** How a finished bar ended, as the mark after it. */
const MARK = {
  done: ['✓', '#4ade80'],
  failed: ['✕', '#f87171'],
  stopped: ['■', '#9ca3af'],
} as const

export type Hat =
  | 'hardhat' | 'explorer' | 'tophat' | 'wizard' | 'detective'
  | 'propeller' | 'beanie' | 'crown' | 'chef' | 'headphones'
  | 'knight' | 'scholar' | 'cap'
export type Mood = 'run' | 'wait' | 'done' | 'fail' | 'stop'

type Props =
  | { part: 'spin'; color: string; offset: number }
  | { part: 'time'; startedAt: number; offset: number }
  | { part: 'countdown'; at: number; offset: number }
  | { part: 'quiet'; mode: 'quiet' | 'thinking' | 'tool'; since: number; offset: number }
  | { part: 'timeline'; lanes: Lane[]; offset: number }
  | { part: 'mascot'; hat: Hat; mood: Mood; offset: number; isTerminal?: boolean }

/** How long an agent may go without a tool call or a model request before its card says so. */
export const QUIET_MS = 60_000
/** From when a model request or a tool call in flight shows its time. */
export const BUSY_MS = 10_000

const SPIN = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']

export const elapsed = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, '0')}s`
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`
}

const hhmm = (ms: number) => {
  const d = new Date(ms)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// ---------------------------------------------------------------- Clawd

// Six pixels wide and four tall: a row of hat, then Clawd's eyes, arms and
// legs. `#` is a filled pixel. Drawn with half blocks, two pixels to a cell,
// so the whole of him is six cells by two rows.
export const HATS: Record<Hat, { color: string; row: string }> = {
  hardhat: { color: '#facc15', row: '.####.' },
  explorer: { color: '#d6b56d', row: '######' },
  tophat: { color: '#94a3b8', row: '..##..' },
  wizard: { color: '#8b5cf6', row: '..##..' },
  detective: { color: '#b45309', row: '####..' },
  propeller: { color: '#22d3ee', row: '#.##.#' },
  beanie: { color: '#f87171', row: '.####.' },
  crown: { color: '#fbbf24', row: '#.##.#' },
  chef: { color: '#e4e4e7', row: '.####.' },
  headphones: { color: '#fbbf24', row: '#....#' },
  knight: { color: '#94a3b8', row: '######' },
  scholar: { color: '#38bdf8', row: '######' },
  cap: { color: '#34d399', row: '.#####' },
}

const EYES = '#.##.#'
const BLINK = '######'
const XEYES = '.#..#.'
const ARMS = '######'
const LEGS = ['#.#.#.', '.#.#.#']

const CLAWD = '#d97757'
const BODY: Record<Mood, string> = { run: CLAWD, wait: CLAWD, done: CLAWD, fail: '#ef4444', stop: '#71717a' }

/** The rows of one frame, each paired with its colour. */
export const clawdFrame = (hat: Hat, mood: Mood, beat: number): [string, string][] => {
  const h = HATS[hat] ?? HATS.hardhat
  const awake = mood === 'run' || mood === 'wait'
  const hatColor = mood === 'stop' ? '#a1a1aa' : h.color
  const body = BODY[mood]
  const eyes = mood === 'fail' ? XEYES : awake && beat % 12 === 0 ? BLINK : EYES
  const legs = mood === 'run' ? LEGS[beat % 2]! : LEGS[0]!
  return [
    [h.row, hatColor],
    [eyes, body],
    [ARMS, body],
    [legs, body],
  ]
}

// ---------------------------------------------------------------- the module

export default function Live(props: Props, surface: ClientSurface<number>) {
  const { Box, Text } = surface.elements
  if (surface.state === undefined) {
    const period = props.part === 'spin' ? 100 : props.part === 'mascot' ? 400 : 1000
    // a resting mascot needs no clock
    if (props.part !== 'mascot' || props.mood === 'run' || props.mood === 'wait') {
      surface.every(period, () => surface.setState(Date.now()))
    }
  }
  const now = (surface.state ?? Date.now()) + props.offset

  if (props.part === 'spin') {
    return <Text color={props.color}>{SPIN[Math.floor(now / 100) % SPIN.length]}</Text>
  }
  if (props.part === 'time') {
    return <Text dimColor>{elapsed(now - props.startedAt)}</Text>
  }
  if (props.part === 'quiet') {
    // quiet: nothing until an agent has gone a minute without a sign of life;
    // thinking or a tool: its time in grey, once it is long enough to matter
    const q = now - props.since
    if (props.mode === 'quiet') return q >= QUIET_MS ? <Text color="#fbbf24">● quiet {elapsed(q)}</Text> : <Text>{''}</Text>
    return q >= BUSY_MS ? <Text dimColor>{props.mode} {elapsed(q)}</Text> : <Text>{''}</Text>
  }
  if (props.part === 'countdown') {
    const left = props.at - now
    return left > 0 ? <Text color="#f472b6">in {elapsed(left)}</Text> : <Text color="#f472b6" bold>now</Text>
  }

  if (props.part === 'mascot') {
    const rows = clawdFrame(props.hat, props.mood, Math.floor(now / 400))
    // Only block glyphs, so every cell is as wide as the next even in a
    // proportional font: an empty one is a block drawn in no colour (a space
    // on the terminal, whose font is fixed).
    const blank = props.isTerminal ? <Text> </Text> : <Text color="transparent">█</Text>
    const cell = (top: [boolean, string], bottom: [boolean, string]) => {
      const [t, tc] = top
      const [b, bc] = bottom
      if (t && b) return tc === bc ? <Text color={tc}>█</Text> : <Text color={tc} backgroundColor={bc}>▀</Text>
      if (t) return <Text color={tc}>▀</Text>
      if (b) return <Text color={bc}>▄</Text>
      return blank
    }
    const pairs = [0, 2].map(i => [rows[i]!, rows[i + 1]!] as const)
    return (
      <Box flexDirection="column">
        {pairs.map(([[upper, uc], [lower, lc]]) => (
          <Box flexDirection="row">
            {[...upper].map((p, x) => cell([p === '#', uc], [lower[x] === '#', lc]))}
          </Box>
        ))}
      </Box>
    )
  }

  // timeline: one lane per task, label then a track the bar sits on
  const first = Math.min(...props.lanes.map(l => l.start))
  const span = Math.max(60_000, now - first)
  // 96 % of the track, so the mark after a bar that reaches now still fits
  const pct = (ms: number) => Math.max(0, Math.min(96, ((ms - first) / span) * 96))
  const labelW = Math.max(8, Math.min(18, Math.floor((surface.columns || 40) * 0.36)))

  return (
    <Box flexDirection="column">
      {props.lanes.map(l => {
        // whole percents: a fraction is no width a Box takes
        const a = Math.min(94, Math.round(pct(l.start)))
        const b = Math.min(96, Math.max(a + 2, Math.round(pct(l.end ?? now))))
        const [glyph, markColor] = l.end === null ? ['▸', l.color] : MARK[l.mark ?? 'done']
        return (
          <Box flexDirection="row" gap={1}>
            <Box width={labelW} flexShrink={0}>
              <Text dimColor wrap="truncate-end">{l.label}</Text>
            </Box>
            <Box flexDirection="row" flexGrow={1} height={1}>
              {a > 0 && <Box width={`${a}%`} height={1} />}
              <Box width={`${b - a}%`} height={1} backgroundColor={l.color} />
              <Text color={markColor} bold>{glyph}</Text>
            </Box>
          </Box>
        )
      })}
      <Box flexDirection="row" gap={1}>
        <Box width={labelW} flexShrink={0} />
        <Box flexDirection="row" flexGrow={1} justifyContent="space-between">
          <Text dimColor>{hhmm(first)}</Text>
          <Text dimColor>now</Text>
        </Box>
      </Box>
    </Box>
  )
}
