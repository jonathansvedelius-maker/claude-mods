// The flower of the relay: a bud at the first stop, in full bloom at the last.
// Drawn with its foot at (0, 0). Petals are one shape turned about the flower's
// heart, so opening is a turn of each petal. Colours come from variables, so a
// flower still to come is the same drawing in grey.

type Stage = {
  stem: number
  /** Petal layers, back to front: how many, how far they fan (degrees), and their size. */
  layers: [count: number, fan: number, length: number, width: number, color: 'deep' | 'petal' | 'pale'][]
}

const FULL = 360
const SIZE = 0.84
const STAGES: Stage[] = [
  { stem: 15, layers: [[2, 10, 11, 4.6, 'deep'], [1, 0, 11.5, 4, 'petal']] },
  { stem: 18, layers: [[2, 34, 14, 5.4, 'deep'], [1, 0, 14.5, 5, 'petal']] },
  { stem: 21, layers: [[4, 84, 15.5, 5.6, 'deep'], [3, 44, 15, 5.4, 'petal'], [1, 0, 12, 4.4, 'pale']] },
  { stem: 23, layers: [[6, 150, 16.5, 5.6, 'deep'], [5, 108, 15.5, 5.4, 'petal'], [3, 56, 11.5, 4.6, 'pale']] },
  { stem: 26, layers: [[8, FULL, 17, 6.4, 'deep'], [8, FULL, 14.5, 5.4, 'petal'], [8, FULL, 9.5, 3.8, 'pale']] },
]

const n1 = (n: number) => Math.round(n * 100) / 100
const petal = (l: number, w: number) =>
  `M0 0C${n1(-w * 0.7)} ${n1(-l * 0.2)} ${n1(-w * 1.15)} ${n1(-l * 0.8)} 0 ${-l}C${n1(w * 1.15)} ${n1(-l * 0.8)} ${n1(w * 0.7)} ${n1(-l * 0.2)} 0 0Z`

export type Mood = 'still' | 'opening' | 'wilted'

/** The flower at a stage; `opening` unfolds it from a tight bud after `wait` ms. */
export function flower(stage: number, x: number, y: number, mood: Mood = 'still', wait = 0, isSwaying = false): string {
  const { stem, layers } = STAGES[stage]!
  let nth = 0
  let head = ''
  layers.forEach(([count, fan, length, width, color], k) => {
    const angles = Array.from({ length: count }, (_, i) => {
      if (fan !== FULL) return count > 1 ? -fan / 2 + (fan * i) / (count - 1) : 0
      // Each full layer sits in the gaps of the one behind it.
      const a = ((i + (k % 2) / 2) * FULL) / count
      return a > 180 ? a - FULL : a
      // The outermost first, so the petals in the middle lie on top.
    }).sort((a, b) => Math.abs(b) - Math.abs(a) || a - b)
    for (const a of angles) {
      const shape = `<path d="${petal(length, width)}" fill="var(--${color})" stroke="var(--edge)" stroke-width=".7"/>`
      head +=
        `<g transform="rotate(${n1(a)})">` +
        (mood === 'opening' ? `<g class="petal" style="--shut:${n1(-a * 0.92)}deg;animation-delay:${wait + nth++ * 18}ms">${shape}</g>` : shape) +
        `</g>`
    }
  })
  if (layers[0]![1] === FULL) {
    head += mood === 'opening' ? `<g class="heart" style="animation-delay:${wait + 350}ms">` : `<g>`
    head += `<circle r="4.3" fill="var(--heart)"/>`
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      head += `<circle cx="${n1(2.5 * Math.cos(a))}" cy="${n1(2.5 * Math.sin(a))}" r=".75" fill="var(--seed)"/>`
    }
    head += `</g>`
  } else {
    // The green cup the bud sits in.
    head += `<path d="M-4.2 -4.6Q-3.8 1.6 0 1.8Q3.8 1.6 4.2 -4.6Q2 -1.6 0 -4Q-2 -1.6 -4.2 -4.6Z" fill="currentColor"/>`
  }

  const leaf = (side: number, at: number, size: number) =>
    `<path transform="translate(0 ${at}) scale(${n1(side * size)} ${n1(size)})" d="M0 0C2 -5.5 7 -7.5 11 -6.5C10 -2 5.5 1 0 0Z" fill="currentColor"/>`
  const isWilted = mood === 'wilted'
  const neck = isWilted ? `translate(5.5 ${-stem + 1.5}) rotate(118)` : `translate(0 ${-stem})`
  const stalk = isWilted ? `M0 0C-1 ${-stem} 2 ${-stem - 5} 5.5 ${-stem + 1.5}` : `M0 0Q-1.6 ${-stem / 2} 0 ${-stem}`
  return (
    `<g transform="translate(${x} ${y}) scale(${SIZE})"><g${isSwaying ? ' class="sway"' : ''}>` +
    `<path d="${stalk}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>` +
    leaf(-1, -3, 0.62 + stage * 0.06) +
    (stage > 0 ? leaf(1, -5.5, 0.56 + stage * 0.06) : '') +
    `<g transform="${neck}">${head}</g></g></g>`
  )
}

/** In grey: a flower still to come. */
export const UNBORN =
  '--petal:var(--ink3);--deep:var(--ink3);--pale:var(--ink3);--edge:var(--card);--heart:var(--card);--seed:var(--ink3);color:var(--ink3)'

export const BLOOM_CSS =
  `svg { --petal: #f472b6; --deep: #db2777; --pale: #fbcfe8; --edge: #be185d55; --heart: #fbbf24; --seed: #b45309; }` +
  `@keyframes unfold { 0% { transform: rotate(var(--shut)) scale(.55); } 70% { transform: rotate(0deg) scale(1.08); } 100% { transform: none; } }` +
  `@keyframes sway { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }` +
  `.petal { animation: unfold 1.1s cubic-bezier(.2,.7,.2,1) both; transform-origin: 0 0; }` +
  `.heart { animation: pop .5s ease both; }` +
  `.sway { animation: sway 1.8s ease-in-out infinite alternate; transform-origin: 0 0; }` +
  `@media (prefers-reduced-motion: reduce) { .sway { animation: none !important; } }`
