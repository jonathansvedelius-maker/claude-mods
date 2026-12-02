// The two bars as SVG for the desktop app (and the other surfaces that draw
// `Svg`). Animation is SMIL only: the frame that draws them runs no script.
//
// A bar animates only right after its value changed (`animate`), so a redraw
// for any other reason shows it still, at its value.

import type { StepStatus } from '../types'

const TRACK = 'rgba(127,127,127,0.22)'
const EASE = 'calcMode="spline" keyTimes="0;1" keySplines="0.22 1 0.36 1"'

const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`

const r1 = (n: number) => Math.round(n * 10) / 10

export const CTX_W = 120
export const BAR_H = 8

/** Context: a rounded bar whose gradient runs purple → yellow → red along it,
 * so the fill's end shows how close the window is to full. */
export const ctxSvg = (pct: number, fromPct: number, animate: boolean): string => {
  const W = CTX_W
  const H = BAR_H
  const width = (p: number) => r1(Math.max(H, (Math.min(100, Math.max(0, p)) / 100) * W))
  const to = width(pct)
  const from = width(fromPct)
  const grow = animate && from !== to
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
    `<linearGradient id="s" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
    `<clipPath id="c"><rect width="${to}" height="${H}" rx="${H / 2}">${grow}</rect></clipPath>`,
    '</defs>',
    `<rect width="${W}" height="${H}" rx="${H / 2}" fill="${TRACK}"/>`,
    `<rect width="${W}" height="${H}" fill="url(#g)" clip-path="url(#c)"/>`,
    // one sweep of light across the fill when it moved
    animate && from !== to
      ? `<rect x="-30" width="30" height="${H}" fill="url(#s)" clip-path="url(#c)" opacity="0"><animate attributeName="x" from="-30" to="${to}" dur="0.9s" begin="0.2s" fill="freeze"/><animate attributeName="opacity" values="0;1;0" dur="0.9s" begin="0.2s" fill="freeze"/></rect>`
      : '',
  ].join(''))
}

export const taskGeometry = (n: number) => {
  const gap = n > 16 ? 2 : 3
  const maxW = Math.min(300, Math.max(120, n * 26))
  const seg = Math.max(3, (maxW - gap * (n - 1)) / n)
  return { gap, seg, width: r1(seg * n + gap * (n - 1)) }
}

/** Tasks: one rounded segment per step. Done steps are green and fill in as
 * they finish; the current one breathes with a light running through it. */
export const taskSvg = (
  statuses: StepStatus[],
  doneFrom: number,
  animate: boolean,
): string => {
  const n = statuses.length
  const H = BAR_H
  const { gap, seg, width } = taskGeometry(n)
  const done = statuses.filter(s => s === 'completed').length
  const rx = Math.min(H / 2, seg / 2)
  const defs = [
    '<defs>',
    '<linearGradient id="d" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4ade80"/><stop offset="1" stop-color="#16a34a"/></linearGradient>',
    '<linearGradient id="s" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>',
  ]
  const parts: string[] = []
  let stagger = 0
  statuses.forEach((st, i) => {
    const x = r1(i * (seg + gap))
    const w = r1(seg)
    parts.push(`<rect x="${x}" width="${w}" height="${H}" rx="${rx}" fill="${TRACK}"/>`)
    if (st === 'completed') {
      const isNew = animate && done > doneFrom && i >= doneFrom
      const grow = isNew
        ? `<animate attributeName="width" from="0" to="${w}" dur="0.5s" begin="${(stagger++ * 0.12).toFixed(2)}s" fill="freeze" ${EASE}/>`
        : ''
      parts.push(`<rect x="${x}" width="${isNew ? 0 : w}" height="${H}" rx="${rx}" fill="url(#d)">${grow}</rect>`)
    } else if (st === 'in_progress') {
      defs.push(`<clipPath id="c${i}"><rect x="${x}" width="${w}" height="${H}" rx="${rx}"/></clipPath>`)
      parts.push(
        `<rect x="${x}" width="${w}" height="${H}" rx="${rx}" fill="#4ade80" opacity="0.3"><animate attributeName="opacity" values="0.2;0.55;0.2" dur="2.8s" repeatCount="indefinite"/></rect>`,
        `<rect x="${r1(x - w)}" width="${w}" height="${H}" fill="url(#s)" clip-path="url(#c${i})"><animate attributeName="x" from="${r1(x - w)}" to="${r1(x + w)}" dur="2.6s" repeatCount="indefinite"/></rect>`,
      )
    }
  })
  // the whole bar flashes once when the last step finishes
  if (animate && n > 0 && done === n && doneFrom < n) {
    parts.push(
      `<rect width="${width}" height="${H}" rx="${H / 2}" fill="#bbf7d0" opacity="0"><animate attributeName="opacity" values="0;0.75;0" dur="0.9s" begin="${(stagger * 0.12).toFixed(2)}s" fill="freeze"/></rect>`,
    )
  }
  defs.push('</defs>')
  return svg(width, H, defs.join('') + parts.join(''))
}
