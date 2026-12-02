// The deck's bars and spinner as SVG, for the surfaces that draw `Svg`
// (desktop, VS Code, mobile). Pure string builders: SMIL only, no script.
// The terminal never sees these; it keeps its Box bars and braille spinner.

const TRACK = 'rgba(127,127,127,0.22)'
const EASE = 'calcMode="spline" keyTimes="0;1" keySplines="0.22 1 0.36 1"'

const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`

const r1 = (n: number) => Math.round(n * 10) / 10

export const METER_W = 80
export const METER_H = 8
export const SPIN_SIZE = 12

/** Context meter: a rounded bar whose gradient runs purple → yellow → orange →
 * red along the whole track, so the fill's end shows how full the window is.
 * `animate` grows the fill from `fromPct` to `pct` (and lets one sweep of
 * light follow it): pass it only right after the value changed. */
export const meterSvg = (pct: number, fromPct: number, animate: boolean): string => {
  const W = METER_W
  const H = METER_H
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

const COLOR = /^#[0-9a-fA-F]{3,8}$/

/** A ring spinner: a quarter arc turning once every 1.2 s on a faint ring. */
export const spinnerSvg = (color: string): string => {
  const c = COLOR.test(color) ? color : '#a78bfa'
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
