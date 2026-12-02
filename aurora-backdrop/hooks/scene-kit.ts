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
