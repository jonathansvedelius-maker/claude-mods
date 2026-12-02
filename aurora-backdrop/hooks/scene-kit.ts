import type { ThemeColors } from 'claude-code'

import { makeColors } from './make-colors.js'

// What every scene file shares: the Scene shape, the SVG opening, the
// reduced-motion rule, a seeded random source, and the palette builder.
//
// Each scene is an SVG drawn behind the conversation, plus a palette made
// from its colors. Light and dark are both handled inside each SVG with
// prefers-color-scheme. Subjects stay off the middle (where the words sit)
// and the foot (where the message box sits).

export type Scene = {
  name: string
  label: string
  alt: string
  svg: string
  colors: ThemeColors
  problems: string[]
}

export const OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">'
export const CALM = '@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }'

// The same numbers on every load, so a scene looks the same each time.
export function seeded(start: number): () => number {
  let seed = start

  return () => {
    seed = (seed * 16807) % 2147483647

    return seed / 2147483647
  }
}

// Each class="tw" element brightens and fades at its own pace, set inline.
export const TWINKLE = '.tw { animation: twinkle ease-in-out infinite alternate; } @keyframes twinkle { from { opacity: .15; } to { opacity: .95; } }'

// A mask that dims what it covers toward the middle column, where the words
// sit, down to `floor`. Wrap moving content in a <g mask> so the mask stays put.
export function quietMask(id: string, floor = 0.3): string {
  const g = Math.round(floor * 255).toString(16).padStart(2, '0')
  const mid = `#${g}${g}${g}`

  return `<linearGradient id="${id}G" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".26" stop-color="#fff"/><stop offset=".42" stop-color="${mid}"/><stop offset=".58" stop-color="${mid}"/><stop offset=".74" stop-color="#fff"/><stop offset="1" stop-color="#fff"/></linearGradient>`
    + `<mask id="${id}" maskUnits="userSpaceOnUse" x="-400" y="-400" width="2400" height="1800"><rect x="-400" y="-400" width="2400" height="1800" fill="url(#${id}G)"/></mask>`
}

// A seeded field of stars: denser toward the top when `lean` > 1, thinned in
// the middle by `quiet`, a few bright ones with a halo (and, with `spikes`, a
// faint four-point cross), and a share twinkling.
export type Field = {
  seed: number
  count: number
  x0?: number
  x1?: number
  y0?: number
  y1?: number
  lean?: number
  quiet?: number
  twinkle?: number
  bright?: number
  tints?: readonly string[]
  rMin?: number
  rMax?: number
  oMin?: number
  oMax?: number
  spikes?: boolean
  avoid?: { x: number; y: number; r: number }
}

export function starField(f: Field): string {
  const rand = seeded(f.seed)
  const tints = f.tints ?? ['#ffffff']
  const [x0, x1, y0, y1] = [f.x0 ?? 0, f.x1 ?? 1600, f.y0 ?? 0, f.y1 ?? 1000]
  const [rMin, rMax, oMin, oMax] = [f.rMin ?? 0.5, f.rMax ?? 1.3, f.oMin ?? 0.25, f.oMax ?? 0.75]
  const out: string[] = []

  for (let i = 0; i < f.count; i++) {
    const x = Math.round(x0 + rand() * (x1 - x0))
    const y = Math.round(y0 + rand() ** (f.lean ?? 1) * (y1 - y0))
    const bright = rand() < (f.bright ?? 0.06)
    const r = bright ? rMax + 0.3 + rand() * 0.7 : rMin + rand() * (rMax - rMin)
    const fill = tints[Math.floor(rand() * tints.length)] ?? '#ffffff'
    const twinkle = rand() < (f.twinkle ?? 0.4)
    const timing = ` style="animation-duration:${(3 + rand() * 6).toFixed(1)}s;animation-delay:-${(rand() * 9).toFixed(1)}s"`
    const opacity = bright ? 0.9 : oMin + rand() * (oMax - oMin)
    const middle = x > 440 && x < 1160 && y > 180 && y < 880
    const hidden = f.avoid !== undefined && Math.hypot(x - f.avoid.x, y - f.avoid.y) < f.avoid.r

    if ((middle && rand() < (f.quiet ?? 0)) || hidden) {
      continue
    }
    if (bright) {
      out.push(`<circle cx="${x}" cy="${y}" r="${(r * 3.5).toFixed(1)}" fill="${fill}" opacity=".08"/>`)
      if (f.spikes) {
        const s = (r * 7).toFixed(1)
        out.push(`<path d="M${x} ${y}m-${s} 0h${2 * Number(s)}M${x} ${y}m0 -${s}v${2 * Number(s)}" stroke="${fill}" stroke-width=".6" opacity=".35"/>`)
      }
    }
    out.push(`<circle${twinkle ? ' class="tw"' : ''} cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${fill}" opacity="${opacity.toFixed(2)}"${twinkle ? timing : ''}/>`)
  }

  return out.join('')
}

export type Anchors = {
  'surface-0': string
  'surface-1': string
  'surface-2': string
  'surface-3': string
  'text-primary': string
  'text-secondary': string
  'text-muted': string
}

export type Roles = { accent: string; danger: string; success: string; warning: string; pro: string }

// darkStops sets single gray stops by hand in dark mode. Stop 0 is the color of
// the faint washes (inline code, your message bubbles, hairlines, hovers).
export function scene(name: string, label: string, alt: string, svg: string, roles: Roles, light: Anchors, dark: Anchors, darkStops?: Record<number, string>): Scene {
  const { theme, problems } = makeColors({
    label,
    roles,
    light: { gray: { anchors: light } },
    dark: { gray: darkStops ? { anchors: dark, stops: darkStops } : { anchors: dark } },
  })

  return { name, label, alt, svg, colors: theme, problems }
}
