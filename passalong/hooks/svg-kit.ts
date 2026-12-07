// svg-kit: a shared look for mods that draw. Copied, not imported, into each
// mod, since a mod can only import its own files.
//
// Every drawing is one standalone <svg> string for the `Svg` element with
// `isInteractive` on, so CSS keyframes run. Colours are CSS variables with a
// dark-mode override, motion stops under prefers-reduced-motion, and nothing
// loops forever except the "working" spinner and shimmer.

export type Tone = 'accent' | 'ok' | 'warn' | 'fail' | 'muted'
export type Status = 'pending' | 'running' | 'ok' | 'warn' | 'fail' | 'skip'

export const FONT = `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
export const MONO = `ui-monospace, "Cascadia Code", "SF Mono", Consolas, monospace`

const BASE_CSS = `
:root, svg {
  --ink: #0f172a; --ink2: #475569; --ink3: #94a3b8;
  --card: #ffffff; --card2: #f8fafc; --line: #e2e8f0;
  --accent: #0d9488; --accent-soft: #ccfbf1;
  --ok: #16a34a; --ok-soft: #dcfce7;
  --warn: #d97706; --warn-soft: #fef3c7;
  --fail: #e11d48; --fail-soft: #ffe4e6;
  --muted: #64748b; --muted-soft: #f1f5f9;
}
@media (prefers-color-scheme: dark) {
  :root, svg {
    --ink: #e2e8f0; --ink2: #a3b1c6; --ink3: #64748b;
    --card: #111827; --card2: #0b1220; --line: #263043;
    --accent: #2dd4bf; --accent-soft: #134e4a;
    --ok: #4ade80; --ok-soft: #14532d;
    --warn: #fbbf24; --warn-soft: #78350f;
    --fail: #fb7185; --fail-soft: #4c0519;
    --muted: #94a3b8; --muted-soft: #1e293b;
  }
}
text { font-family: ${FONT}; fill: var(--ink); }
.t2 { fill: var(--ink2); } .t3 { fill: var(--ink3); }
.mono { font-family: ${MONO}; }
.b { font-weight: 600; } .bb { font-weight: 700; }
.card { fill: var(--card); stroke: var(--line); stroke-width: 1; }
.card2 { fill: var(--card2); }
.track { stroke: var(--line); }
.f-accent { fill: var(--accent); } .s-accent { stroke: var(--accent); }
.f-ok { fill: var(--ok); } .s-ok { stroke: var(--ok); }
.f-warn { fill: var(--warn); } .s-warn { stroke: var(--warn); }
.f-fail { fill: var(--fail); } .s-fail { stroke: var(--fail); }
.f-muted { fill: var(--muted); } .s-muted { stroke: var(--muted); }
.f-accent-soft { fill: var(--accent-soft); } .f-ok-soft { fill: var(--ok-soft); }
.f-warn-soft { fill: var(--warn-soft); } .f-fail-soft { fill: var(--fail-soft); }
.f-muted-soft { fill: var(--muted-soft); }

@keyframes rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes draw { to { stroke-dashoffset: 0; } }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes pulse { 0% { transform: scale(.6); opacity: .55; } 100% { transform: scale(1.9); opacity: 0; } }
@keyframes pop { 0% { transform: scale(.4); opacity: 0; } 70% { transform: scale(1.12); opacity: 1; } 100% { transform: scale(1); } }
@keyframes grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes shimmer { from { transform: translateX(-120px); } to { transform: translateX(900px); } }
@keyframes shake { 0%,100% { transform: none; } 20% { transform: translateX(-3px); } 40% { transform: translateX(3px); } 60% { transform: translateX(-2px); } 80% { transform: translateX(2px); } }
@keyframes ring { 0% { transform: scale(.3); opacity: .7; } 100% { transform: scale(2.6); opacity: 0; } }
@keyframes breathe { 0%,100% { opacity: .55; } 50% { opacity: 1; } }

.rise { animation: rise .45s cubic-bezier(.2,.8,.2,1) both; }
.fade { animation: fade .5s ease both; }
.pop { animation: pop .5s cubic-bezier(.2,.8,.2,1.2) both; transform-box: fill-box; transform-origin: center; }
.spin { animation: spin 1s linear infinite; transform-box: fill-box; transform-origin: center; }
.pulse { animation: pulse 1.6s ease-out infinite; transform-box: fill-box; transform-origin: center; }
.grow { animation: grow .8s cubic-bezier(.2,.8,.2,1) both; transform-box: fill-box; transform-origin: left center; }
.shake { animation: shake .5s ease both; }
.breathe { animation: breathe 2.2s ease-in-out infinite; }
.ring { animation: ring 1.4s ease-out both; transform-box: fill-box; transform-origin: center; }

/* A part drawn again unchanged sits still: no entrance replays on a redraw. */
.still, .still * { animation: none !important; stroke-dashoffset: 0 !important; }
.still .pulse { animation: pulse 1.6s ease-out infinite !important; }
.still .breathe { animation: breathe 2.2s ease-in-out infinite !important; }
.still .shimmer { animation: shimmer 1.8s ease-in-out infinite !important; }

@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 1ms !important; animation-iteration-count: 1 !important; animation-delay: 0ms !important; }
  .shimmer { display: none; }
}
`

/** One standalone SVG document. `w` is the design width; it scales to the slot. */
export function svgDoc(w: number, h: number, body: string, css = ''): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">` +
    `<style>${BASE_CSS}${css}</style>${body}</svg>`
  )
}

export function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Cuts text to roughly `px` pixels at `size` px font, with an ellipsis. */
export function fit(text: string, px: number, size = 13): string {
  const max = Math.max(4, Math.floor(px / (size * 0.56)))
  return text.length > max ? text.slice(0, max - 1) + '…' : text
}

/**
 * Whether a part changed recently enough to play its entrance. Store the time
 * a value changed beside it and pass both here while drawing.
 */
export function isFresh(changedAt: number | undefined, now: number, windowMs = 1500): boolean {
  return changedAt !== undefined && now - changedAt < windowMs
}

/** Wraps a part so it plays its entrance only when `fresh`. */
export function settle(part: string, fresh: boolean): string {
  return fresh ? part : `<g class="still">${part}</g>`
}

export function delay(ms: number): string {
  return `style="animation-delay:${Math.round(ms)}ms"`
}

export function toneOf(status: Status): Tone {
  return status === 'ok' ? 'ok' : status === 'fail' ? 'fail' : status === 'warn' ? 'warn' : status === 'running' ? 'accent' : 'muted'
}

/**
 * A status glyph centred on (cx, cy), radius r. A finished step draws its
 * mark in; a running one spins with a soft pulse; pending is a quiet ring.
 */
export function statusIcon(status: Status, cx: number, cy: number, r = 10, wait = 0): string {
  const d = delay(wait)
  switch (status) {
    case 'ok':
      return (
        `<g class="pop" ${d}><circle cx="${cx}" cy="${cy}" r="${r}" class="f-ok"/>` +
        `<path d="M${cx - r * 0.45} ${cy + r * 0.02} L${cx - r * 0.1} ${cy + r * 0.38} L${cx + r * 0.5} ${cy - r * 0.35}" ` +
        `fill="none" stroke="#fff" stroke-width="${r * 0.22}" stroke-linecap="round" stroke-linejoin="round" ` +
        `stroke-dasharray="${r * 2}" stroke-dashoffset="${r * 2}" style="animation: draw .4s ease ${wait + 220}ms forwards"/></g>`
      )
    case 'fail':
      return (
        `<g class="pop" ${d}><circle cx="${cx}" cy="${cy}" r="${r}" class="f-fail"/>` +
        `<path d="M${cx - r * 0.35} ${cy - r * 0.35} L${cx + r * 0.35} ${cy + r * 0.35} M${cx + r * 0.35} ${cy - r * 0.35} L${cx - r * 0.35} ${cy + r * 0.35}" ` +
        `stroke="#fff" stroke-width="${r * 0.22}" stroke-linecap="round" stroke-dasharray="${r * 2}" stroke-dashoffset="${r * 2}" ` +
        `style="animation: draw .35s ease ${wait + 200}ms forwards"/></g>`
      )
    case 'warn':
      return (
        `<g class="pop" ${d}><circle cx="${cx}" cy="${cy}" r="${r}" class="f-warn"/>` +
        `<rect x="${cx - r * 0.1}" y="${cy - r * 0.5}" width="${r * 0.2}" height="${r * 0.6}" rx="${r * 0.1}" fill="#fff"/>` +
        `<circle cx="${cx}" cy="${cy + r * 0.42}" r="${r * 0.12}" fill="#fff"/></g>`
      )
    case 'running':
      return (
        `<g ${d}><circle cx="${cx}" cy="${cy}" r="${r}" class="f-accent pulse"/>` +
        `<circle cx="${cx}" cy="${cy}" r="${r}" class="f-accent-soft"/>` +
        `<circle cx="${cx}" cy="${cy}" r="${r * 0.62}" fill="none" class="s-accent" stroke-width="${r * 0.24}" ` +
        `stroke-linecap="round" stroke-dasharray="${r * 2.6} ${r * 1.4}"><animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="0.9s" repeatCount="indefinite"/></circle></g>`
      )
    case 'skip':
      return (
        `<g class="fade" ${d}><circle cx="${cx}" cy="${cy}" r="${r}" class="f-muted-soft"/>` +
        `<line x1="${cx - r * 0.4}" y1="${cy}" x2="${cx + r * 0.4}" y2="${cy}" class="s-muted" stroke-width="${r * 0.2}" stroke-linecap="round"/></g>`
      )
    default:
      return `<g class="fade" ${d}><circle cx="${cx}" cy="${cy}" r="${r - 1}" fill="var(--card)" class="track" stroke-width="2"/></g>`
  }
}

/** A rounded pill with a label, right-aligned at `right` when `anchor` is end. */
export function pill(label: string, tone: Tone, x: number, y: number, anchor: 'start' | 'end' = 'start', live = false): string {
  const w = Math.round(label.length * 7.1 + 30)
  const left = anchor === 'end' ? x - w : x
  return (
    `<g class="fade"><rect x="${left}" y="${y}" width="${w}" height="22" rx="11" class="f-${tone}-soft"/>` +
    `<circle cx="${left + 12}" cy="${y + 11}" r="4" class="f-${tone}${live ? ' breathe' : ''}"/>` +
    `<text x="${left + 21}" y="${y + 15}" font-size="12" class="b" style="fill:var(--${tone})">${esc(label)}</text></g>`
  )
}

/** A track with a filled share; `live` adds a moving sheen while work runs. */
export function bar(x: number, y: number, w: number, share: number, tone: Tone, live = false, h = 6): string {
  const fill = Math.max(0, Math.min(1, share)) * w
  const id = `clip${Math.round(x)}${Math.round(y)}${Math.round(w)}`
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" class="f-muted-soft"/>` +
    (fill > 0
      ? `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${fill}" height="${h}" rx="${h / 2}"/></clipPath>` +
        `<g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${fill}" height="${h}" class="f-${tone} grow"/>` +
        (live
          ? `<rect class="shimmer" x="${x - 120}" y="${y}" width="120" height="${h}" fill="url(#sheen)" style="animation: shimmer 1.8s ease-in-out infinite"/>`
          : '') +
        `</g>`
      : '')
  )
}

/** Gradient defs the bar's sheen uses; put once in a document that draws a live bar. */
export const SHEEN_DEFS =
  `<defs><linearGradient id="sheen" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/>` +
  `<stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`

/** A celebratory burst of rings and sparks around (cx, cy), played once. */
export function burst(cx: number, cy: number, tone: Tone = 'ok', wait = 0): string {
  let out = ''
  for (let i = 0; i < 3; i++) {
    out += `<circle cx="${cx}" cy="${cy}" r="14" fill="none" class="s-${tone} ring" stroke-width="2" style="animation-delay:${wait + i * 180}ms"/>`
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const x1 = cx + Math.cos(a) * 20
    const y1 = cy + Math.sin(a) * 20
    const x2 = cx + Math.cos(a) * 32
    const y2 = cy + Math.sin(a) * 32
    out +=
      `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="s-${i % 2 ? 'accent' : tone}" ` +
      `stroke-width="2.5" stroke-linecap="round" stroke-dasharray="14" stroke-dashoffset="14" ` +
      `style="animation: draw .35s ease ${wait + 120 + i * 25}ms forwards, fade .6s ease ${wait + 650}ms reverse forwards"/>`
  }
  return out
}
