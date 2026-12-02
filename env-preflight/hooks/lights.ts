// The band's lights as SVG for the surfaces that draw `Svg` (desktop, VS Code,
// mobile). SMIL only: the frame that draws them runs no script. Each source
// depends only on its arguments, so a redraw with the same values keeps the
// frame and its animation.
//
// Calm when healthy, motion only where it asks for attention: a steady green
// dot; a turning grey ring while unknown; a slow amber blink when logged out;
// red that flashes once right after it turned bad (`flash`) and then holds.
// A `title` becomes the tooltip on hover.

export type Light = 'ok' | 'running' | 'bad' | 'warn' | 'unknown'

const GREEN = '#22c55e'
const AMBER = '#f59e0b'
const RED = '#ef4444'
const GREY = 'rgba(127,127,127,0.6)'
const TRACK = 'rgba(127,127,127,0.22)'

export const DOT = 10
export const BAR_W = 26
export const BAR_H = 4
const GAP = 4
const C = DOT / 2

/** Width of a light: the running one has a shimmering bar beside the dot. */
export const lightWidth = (light: Light, withBar = false) =>
  light === 'running' && withBar ? DOT + GAP + BAR_W : DOT

const COLOR: Record<Light, string> = { ok: GREEN, running: AMBER, bad: RED, warn: AMBER, unknown: GREY }

/** Text for inside the markup: XML's five specials escaped, controls dropped. */
export const xml = (s: string) =>
  s
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

const svg = (w: number, h: number, body: string, title?: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${title ? `<title>${xml(title)}</title>` : ''}${body}</svg>`

/** A ~10px light for an environment's reachability or a running deploy. */
export const lightSvg = (light: Light, flash = false, withBar = false, title?: string): string => {
  const color = COLOR[light]
  const isBar = light === 'running' && withBar
  const w = lightWidth(light, withBar)
  const x = DOT + GAP
  const y = C - BAR_H / 2
  const parts: string[] = []

  parts.push(
    `<defs><radialGradient id="g"><stop offset="0.35" stop-color="${color}" stop-opacity="0.5"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`,
  )
  if (isBar) {
    parts.push(
      '<linearGradient id="s" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>',
      `<clipPath id="c"><rect x="${x}" y="${y}" width="${BAR_W}" height="${BAR_H}" rx="${BAR_H / 2}"/></clipPath>`,
    )
  }
  parts.push('</defs>')

  if (light === 'unknown') {
    // not known yet (or being checked): a faint ring with a turning arc
    const r = 3.4
    const len = 2 * Math.PI * r
    parts.push(
      `<circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="${TRACK}" stroke-width="1.4"/>`,
      `<circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="${GREY}" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="${(len * 0.3).toFixed(1)} ${len.toFixed(1)}"><animateTransform attributeName="transform" type="rotate" from="0 ${C} ${C}" to="360 ${C} ${C}" dur="1.4s" repeatCount="indefinite"/></circle>`,
    )
    return svg(w, DOT, parts.join(''), title)
  }
  if (light === 'ok') {
    parts.push(`<circle cx="${C}" cy="${C}" r="${C}" fill="url(#g)"/>`)
  }
  if (light === 'running') {
    parts.push(
      `<circle cx="${C}" cy="${C}" r="3" fill="none" stroke="${color}" stroke-width="1"><animate attributeName="r" values="3;4.8" dur="2.8s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.8;0" dur="2.8s" repeatCount="indefinite"/></circle>`,
    )
  }
  if (light === 'bad' && flash) {
    parts.push(
      `<circle cx="${C}" cy="${C}" r="3" fill="none" stroke="${color}" stroke-width="1" opacity="0"><animate attributeName="r" values="3;4.9" dur="0.6s" fill="freeze"/><animate attributeName="opacity" values="0.9;0" dur="0.6s" fill="freeze"/></circle>`,
    )
  }
  const blink =
    light === 'bad' && flash
      ? '<animate attributeName="opacity" values="1;0.1;1" keyTimes="0;0.4;1" dur="0.6s"/>'
      : light === 'warn'
        ? '<animate attributeName="opacity" values="1;0.35;1" dur="2.4s" repeatCount="indefinite"/>'
        : ''
  parts.push(`<circle cx="${C}" cy="${C}" r="3" fill="${color}">${blink}</circle>`)

  if (isBar) {
    parts.push(
      `<rect x="${x}" y="${y}" width="${BAR_W}" height="${BAR_H}" rx="${BAR_H / 2}" fill="${TRACK}"/>`,
      `<g clip-path="url(#c)"><rect x="${x}" y="${y}" width="${BAR_W}" height="${BAR_H}" fill="${color}" opacity="0.35"/>`,
      `<rect x="${x - 12}" y="${y}" width="12" height="${BAR_H}" fill="url(#s)"><animate attributeName="x" from="${x - 12}" to="${x + BAR_W}" dur="1.6s" repeatCount="indefinite"/></rect></g>`,
    )
  }

  return svg(w, DOT, parts.join(''), title)
}

export const ARROW_W = 8
export const ARROW_H = 10

/** The last deploy as an up arrow: dim when it went fine, amber and climbing
 * while one runs, red (one flash when it just failed) when it failed. */
export const deploySvg = (state: 'ok' | 'failed' | 'running', flash = false, title?: string): string => {
  const W = ARROW_W
  const H = ARROW_H
  const color = state === 'ok' ? GREY : state === 'running' ? AMBER : RED
  const arrow = `<path d="M${W / 2} 1.5 L${W - 1} ${H / 2 - 0.5} M${W / 2} 1.5 L1 ${H / 2 - 0.5} M${W / 2} 1.5 V${H - 1.5}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`
  if (state === 'running') {
    // the arrow rises out of the top and comes back in from below
    return svg(W, H, `<defs><clipPath id="a"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#a)"><g>${arrow}<animateTransform attributeName="transform" type="translate" values="0 ${H};0 0;0 -${H}" keyTimes="0;0.5;1" dur="1.6s" repeatCount="indefinite"/></g></g>`, title)
  }
  const blink = state === 'failed' && flash ? '<animate attributeName="opacity" values="1;0.1;1;0.1;1" dur="0.8s"/>' : ''
  return svg(W, H, `<g>${arrow}${blink}</g>`, title)
}

export const PLUG_W = 24
export const PLUG_H = 12

/** The VPN is off: a plug pulled apart, its halves drifting together and apart
 * again; with `flash`, a red spark the moment it went down. */
export const vpnSvg = (flash = false, title?: string): string => {
  const W = PLUG_W
  const H = PLUG_H
  const m = H / 2
  const drift = (dx: number) =>
    `<animateTransform attributeName="transform" type="translate" values="0 0;${dx} 0;0 0" dur="2.4s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"/>`
  const left = `<g>${drift(1.5)}<line x1="0.5" y1="${m}" x2="4" y2="${m}" stroke="${RED}" stroke-width="1.4" stroke-linecap="round"/><rect x="4" y="${m - 3}" width="4.5" height="6" rx="1.2" fill="${RED}"/><line x1="8.5" y1="${m - 1.6}" x2="10" y2="${m - 1.6}" stroke="${RED}" stroke-width="1.1" stroke-linecap="round"/><line x1="8.5" y1="${m + 1.6}" x2="10" y2="${m + 1.6}" stroke="${RED}" stroke-width="1.1" stroke-linecap="round"/></g>`
  const right = `<g>${drift(-1.5)}<rect x="${W - 8.5}" y="${m - 3}" width="4.5" height="6" rx="1.2" fill="none" stroke="${RED}" stroke-width="1.2"/><line x1="${W - 4}" y1="${m}" x2="${W - 0.5}" y2="${m}" stroke="${RED}" stroke-width="1.4" stroke-linecap="round"/></g>`
  const spark = flash
    ? `<circle cx="${W / 2}" cy="${m}" r="1" fill="${AMBER}" opacity="0"><animate attributeName="r" values="1;4;1" dur="0.6s" fill="freeze"/><animate attributeName="opacity" values="1;0" dur="0.6s" fill="freeze"/></circle>`
    : ''
  return svg(W, H, left + right + spark, title)
}
