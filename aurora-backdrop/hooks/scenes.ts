import { EPIC_SCENES } from './epic-scenes'
import { CALM, OPEN, scene, seeded } from './scene-kit'
import type { Scene } from './scene-kit'

export type { Scene } from './scene-kit'

// The first scenes: calm light and weather. The cinematic ones live in epic-scenes.ts.

// A night sky for aurora: denser toward the top, a few bright stars with a soft
// halo, some faintly blue or warm, and four in ten twinkling at their own pace.
function auroraStars(): string {
  const rand = seeded(42)
  const out: string[] = []

  for (let i = 0; i < 170; i++) {
    const x = Math.round(rand() * 1600)
    const y = Math.round(rand() ** 1.5 * 680)
    const bright = rand() < 0.07
    const r = bright ? 1.4 + rand() * 0.7 : 0.5 + rand() * 0.8
    const tone = rand()
    const fill = tone < 0.15 ? '#cfe0ff' : tone < 0.25 ? '#fff0d4' : '#ffffff'
    const twinkle = rand() < 0.4
    const timing = twinkle ? ` style="animation-duration:${(3 + rand() * 6).toFixed(1)}s;animation-delay:-${(rand() * 9).toFixed(1)}s"` : ''
    const opacity = bright ? 0.9 : 0.25 + rand() * 0.5

    if (bright) {
      out.push(`<circle cx="${x}" cy="${y}" r="${(r * 3.5).toFixed(1)}" fill="${fill}" opacity=".08"/>`)
    }
    out.push(`<circle${twinkle ? ' class="tw"' : ''} cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${fill}" opacity="${opacity.toFixed(2)}"${timing}/>`)
  }

  return out.join('')
}

// The ground is the prompt panel's own color (surface-1), so the panel has no
// visible edge without glass. The light stays in the upper sky, away from the
// foot where the prompt sits. Stars and the shooting star show only at night.
const AURORA_SVG = `${OPEN}
<defs>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="90"/></filter>
  <linearGradient id="trail" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="-170" y2="-38">
    <stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>
</defs>
<style>
  .bg { fill: #eef1f6; }
  .a { fill: #95d8ca; opacity: .38; }
  .b { fill: #addbb7; opacity: .38; }
  .c { fill: #b9a0e8; opacity: .34; }
  .d { fill: #e3a0d2; opacity: .30; }
  .sky { display: none; }
  @media (prefers-color-scheme: dark) {
    .bg { fill: #131a2b; }
    .a { fill: #1d8f7c; opacity: .35; }
    .b { fill: #319670; opacity: .35; }
    .c { fill: #5b3fa0; opacity: .38; }
    .d { fill: #9a3f86; opacity: .33; }
    .sky { display: inline; }
  }
  .blob { transform-box: fill-box; transform-origin: center; }
  .a { animation: driftA 46s ease-in-out infinite alternate; }
  .b { animation: driftB 58s ease-in-out infinite alternate; }
  .c { animation: driftC 52s ease-in-out infinite alternate; }
  .d { animation: driftD 64s ease-in-out infinite alternate; }
  @keyframes driftA { from { transform: translate(0,0) scale(1); } to { transform: translate(260px,60px) scale(1.2); } }
  @keyframes driftB { from { transform: translate(0,0) scale(1.1); } to { transform: translate(-240px,70px) scale(.9); } }
  @keyframes driftC { from { transform: translate(0,0) scale(.95); } to { transform: translate(120px,-90px) scale(1.15); } }
  @keyframes driftD { from { transform: translate(0,0) scale(1); } to { transform: translate(-140px,-60px) scale(1.1); } }
  .tw { animation: twinkle ease-in-out infinite alternate; }
  @keyframes twinkle { from { opacity: .15; } to { opacity: .95; } }
  .meteor { opacity: 0; animation: meteor 27s linear infinite; animation-delay: 6s; }
  @keyframes meteor {
    0% { transform: translate(380px,70px); opacity: 0; }
    1% { opacity: .9; }
    4.5% { transform: translate(980px,200px); opacity: 0; }
    100% { transform: translate(980px,200px); opacity: 0; }
  }
  ${CALM}
</style>
<rect class="bg" width="1600" height="1000"/>
<g class="sky">${auroraStars()}</g>
<g filter="url(#soft)">
  <ellipse class="blob a" cx="240" cy="120" rx="420" ry="200"/>
  <ellipse class="blob b" cx="1400" cy="150" rx="380" ry="210"/>
  <ellipse class="blob c" cx="1440" cy="420" rx="300" ry="150"/>
  <ellipse class="blob d" cx="160" cy="400" rx="280" ry="150"/>
</g>
<g class="sky"><g class="meteor"><line x1="0" y1="0" x2="-170" y2="-38" stroke="url(#trail)" stroke-width="1.6" stroke-linecap="round"/></g></g>
</svg>`

// A low sun glowing in the upper right, warm haze breathing in the corners.
const DUSK_SVG = `${OPEN}
<defs>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="110"/></filter>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" class="s0"/><stop offset="1" class="s1"/>
  </linearGradient>
</defs>
<style>
  .s0 { stop-color: #f6e6da; } .s1 { stop-color: #f3ece6; }
  .sun { fill: #f4a76b; opacity: .6; }
  .rose { fill: #e7a0a8; opacity: .45; }
  .lav { fill: #b9a3cf; opacity: .40; }
  @media (prefers-color-scheme: dark) {
    .s0 { stop-color: #23162a; } .s1 { stop-color: #140f1c; }
    .sun { fill: #c7623a; opacity: .55; }
    .rose { fill: #8e3a5a; opacity: .45; }
    .lav { fill: #4a3570; opacity: .55; }
  }
  .g { transform-box: fill-box; transform-origin: center; }
  .sun { animation: breathe 38s ease-in-out infinite alternate; }
  .rose { animation: sway 54s ease-in-out infinite alternate; }
  .lav { animation: sway 62s ease-in-out infinite alternate-reverse; }
  @keyframes breathe { from { transform: scale(1); } to { transform: scale(1.18) translate(-40px,30px); } }
  @keyframes sway { from { transform: translate(0,0); } to { transform: translate(160px,-60px); } }
  ${CALM}
</style>
<rect width="1600" height="1000" fill="url(#sky)"/>
<g filter="url(#soft)">
  <circle class="g sun" cx="1380" cy="190" r="260"/>
  <ellipse class="g rose" cx="200" cy="140" rx="380" ry="200"/>
  <ellipse class="g lav" cx="240" cy="820" rx="360" ry="190"/>
  <ellipse class="g rose" cx="1420" cy="800" rx="300" ry="170"/>
</g>
</svg>`

// Slow swells rolling along the top edge.
function wave(y: number, amp: number): string {
  let d = `M0 0 L0 ${y}`
  for (let x = 0; x <= 3200; x += 400) {
    d += ` Q${x + 100} ${y + amp} ${x + 200} ${y} T${x + 400} ${y}`
  }

  return `${d} L3200 0 Z`
}

const TIDE_SVG = `${OPEN}
<style>
  .bg { fill: #e9f2f2; }
  .w1 { fill: #9fcfcf; opacity: .55; }
  .w2 { fill: #7bb8c4; opacity: .45; }
  .w3 { fill: #5c9fb5; opacity: .35; }
  .foam { fill: #cfe7e4; opacity: .5; }
  @media (prefers-color-scheme: dark) {
    .bg { fill: #0a171b; }
    .w1 { fill: #13434a; opacity: .75; }
    .w2 { fill: #1b5a63; opacity: .55; }
    .w3 { fill: #26707a; opacity: .45; }
    .foam { fill: #2f7f84; opacity: .25; }
  }
  .w1 { animation: roll 40s linear infinite; }
  .w2 { animation: roll 56s linear infinite reverse; }
  .w3 { animation: roll 72s linear infinite; }
  .foam { animation: bob 18s ease-in-out infinite alternate; }
  @keyframes roll { from { transform: translateX(0); } to { transform: translateX(-1600px); } }
  @keyframes bob { from { transform: translateY(0); } to { transform: translateY(18px); } }
  ${CALM}
</style>
<rect class="bg" width="1600" height="1000"/>
<path class="w3" d="${wave(250, 46)}"/>
<path class="w2" d="${wave(190, 40)}"/>
<path class="w1" d="${wave(130, 34)}"/>
<g class="foam">
  <ellipse cx="120" cy="900" rx="220" ry="40"/>
  <ellipse cx="1480" cy="880" rx="200" ry="36"/>
</g>
</svg>`

// A night sky with twinkling stars, thinner in the middle where the words sit.
function stars(): string {
  let seed = 7
  const rand = (): number => {
    seed = (seed * 16807) % 2147483647

    return seed / 2147483647
  }
  let out = ''

  for (let i = 0; i < 140; i++) {
    const x = rand() * 1600
    const y = rand() * 1000
    const middle = x > 420 && x < 1180 && y > 180 && y < 860
    if (middle && rand() < 0.75) {
      continue
    }
    const r = (0.8 + rand() * 1.8).toFixed(1)
    const delay = (rand() * 9).toFixed(1)
    const speed = (4 + rand() * 6).toFixed(1)
    out += `<circle class="st" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}" style="animation-duration:${speed}s;animation-delay:-${delay}s"/>`
  }

  return out
}

const STARS_SVG = `${OPEN}
<defs>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="120"/></filter>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s0"/><stop offset="1" class="s1"/></linearGradient>
</defs>
<style>
  .s0 { stop-color: #e4e6f4; } .s1 { stop-color: #f1eff6; }
  .st { fill: #6d6fa8; opacity: .35; }
  .neb { fill: #b8b4e6; opacity: .35; }
  @media (prefers-color-scheme: dark) {
    .s0 { stop-color: #070915; } .s1 { stop-color: #11112a; }
    .st { fill: #f2f0ff; opacity: .8; }
    .neb { fill: #2e2a6a; opacity: .5; }
  }
  .st { animation-name: twinkle; animation-timing-function: ease-in-out; animation-iteration-count: infinite; animation-direction: alternate; }
  @keyframes twinkle { from { opacity: .15; } to { opacity: .9; } }
  ${CALM}
</style>
<rect width="1600" height="1000" fill="url(#sky)"/>
<g filter="url(#soft)">
  <ellipse class="neb" cx="1300" cy="180" rx="380" ry="160"/>
  <ellipse class="neb" cx="220" cy="820" rx="320" ry="140"/>
</g>
<g>${stars()}</g>
</svg>`

// A hero's city at night: a skyline with lit windows, two searchlights sweeping
// the sky, a crest glowing on the clouds, and now and then a caped figure
// streaking across the top. By day the same city under a warm morning sky.
function skyline(): string {
  let seed = 11
  const rand = (): number => {
    seed = (seed * 16807) % 2147483647

    return seed / 2147483647
  }
  let towers = ''
  let windows = ''
  let x = -20

  while (x < 1620) {
    const w = 50 + rand() * 70
    // Tall at the sides, low in the middle where the message box sits.
    const side = Math.min(1, Math.abs(x + w / 2 - 800) / 700)
    const h = 60 + side * side * (220 + rand() * 200)
    const top = 1000 - h
    towers += `<rect x="${x.toFixed(0)}" y="${top.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}"/>`
    for (let wy = top + 14; wy < 990; wy += 22) {
      for (let wx = x + 8; wx < x + w - 10; wx += 16) {
        if (rand() < 0.22) {
          windows += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="6" height="9" style="animation-delay:-${(rand() * 20).toFixed(1)}s"/>`
        }
      }
    }
    x += w + 4
  }

  return `<g class="city">${towers}</g><g class="win">${windows}</g>`
}

const HERO_SVG = `${OPEN}
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" class="k0"/><stop offset=".65" class="k1"/><stop offset="1" class="k2"/>
  </linearGradient>
  <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0" class="b0"/><stop offset="1" class="b1"/>
  </linearGradient>
  <radialGradient id="halo"><stop offset="0" class="h0"/><stop offset="1" class="h1"/></radialGradient>
  <linearGradient id="trail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="t0"/><stop offset="1" class="t1"/></linearGradient>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
</defs>
<style>
  .k0 { stop-color: #cfe0f4; } .k1 { stop-color: #f3e6cc; } .k2 { stop-color: #f6d7a8; }
  .b0 { stop-color: #fff3c4; stop-opacity: .5; } .b1 { stop-color: #fff3c4; stop-opacity: 0; }
  .h0 { stop-color: #ffd36b; stop-opacity: .55; } .h1 { stop-color: #ffd36b; stop-opacity: 0; }
  .t0 { stop-color: #c8202f; stop-opacity: 0; } .t1 { stop-color: #c8202f; stop-opacity: .55; }
  .city { fill: #6f7c94; opacity: .5; }
  .win { fill: #fdf3d6; opacity: .55; }
  .crest { fill: none; stroke: #b2852a; stroke-width: 7; stroke-linejoin: round; opacity: .55; }
  .crestFill { fill: #c8202f; opacity: .35; }
  .flyer { fill: #1d2433; }
  .cape { fill: #c8202f; }
  @media (prefers-color-scheme: dark) {
    .k0 { stop-color: #05070f; } .k1 { stop-color: #0d1128; } .k2 { stop-color: #3a1424; }
    .b0 { stop-color: #dfe8ff; stop-opacity: .22; } .b1 { stop-color: #dfe8ff; stop-opacity: 0; }
    .h0 { stop-color: #ffcf5a; stop-opacity: .35; } .h1 { stop-color: #ffcf5a; stop-opacity: 0; }
    .t0 { stop-color: #ff4d5e; stop-opacity: 0; } .t1 { stop-color: #ff4d5e; stop-opacity: .7; }
    .city { fill: #04050b; opacity: .95; }
    .win { fill: #ffd27a; opacity: .7; }
    .crest { stroke: #ffcf5a; opacity: .75; }
    .crestFill { fill: #ff3346; opacity: .4; }
    .flyer { fill: #2a3256; }
    .cape { fill: #e0283a; }
  }
  .beam { transform-box: view-box; }
  .beam.l { transform-origin: 220px 1000px; animation: sweepL 14s ease-in-out infinite alternate; }
  .beam.r { transform-origin: 1380px 1000px; animation: sweepR 17s ease-in-out infinite alternate; }
  @keyframes sweepL { from { transform: rotate(-12deg); } to { transform: rotate(38deg); } }
  @keyframes sweepR { from { transform: rotate(12deg); } to { transform: rotate(-36deg); } }
  .glow { transform-box: fill-box; transform-origin: center; animation: glow 6s ease-in-out infinite alternate; }
  @keyframes glow { from { opacity: .7; transform: scale(.96); } to { opacity: 1; transform: scale(1.06); } }
  .win rect { animation: flick 20s steps(1) infinite; }
  @keyframes flick { 0%, 92% { opacity: 1; } 93%, 100% { opacity: .2; } }
  /* Hidden unless it is flying, so a still scene never leaves it in a corner. */
  .fly { opacity: 0; animation: fly 22s linear infinite; }
  @keyframes fly {
    0% { transform: translate(-300px, 170px) rotate(-8deg); opacity: 0; }
    3% { opacity: 1; }
    22% { transform: translate(1900px, 40px) rotate(-8deg); opacity: 1; }
    23%, 100% { transform: translate(1900px, 40px) rotate(-8deg); opacity: 0; }
  }
  ${CALM}
</style>
<rect width="1600" height="1000" fill="url(#sky)"/>
<polygon class="beam l" points="220,1000 150,-200 290,-200" fill="url(#beam)"/>
<polygon class="beam r" points="1380,1000 1310,-200 1450,-200" fill="url(#beam)"/>
<g class="glow">
  <circle cx="1330" cy="210" r="190" fill="url(#halo)"/>
  <path class="crestFill" d="M1330 120 L1410 150 L1400 240 Q1380 300 1330 330 Q1280 300 1260 240 L1250 150 Z"/>
  <path class="crest" d="M1330 120 L1410 150 L1400 240 Q1380 300 1330 330 Q1280 300 1260 240 L1250 150 Z"/>
  <path class="crest" d="M1282 268 L1330 238 L1378 268 M1282 224 L1330 194 L1378 224"/>
</g>
<g class="fly">
  <rect x="-260" y="-4" width="260" height="8" rx="4" fill="url(#trail)"/>
  <path class="cape" d="M-6 -6 Q-40 -26 -70 -6 Q-46 4 -70 18 Q-36 14 -6 6 Z"/>
  <ellipse class="flyer" cx="12" cy="0" rx="30" ry="7"/>
  <circle class="flyer" cx="46" cy="-2" r="7"/>
  <rect class="flyer" x="48" y="-4" width="26" height="4" rx="2"/>
</g>
${skyline()}
</svg>`

const BASE_SCENES: readonly Scene[] = [
  scene(
    'aurora',
    'Aurora',
    'Soft aurora light drifting slowly along the edges',
    AURORA_SVG,
    { accent: '#178a94', danger: '#c8412f', success: '#2f8a4a', warning: '#c07a12', pro: '#4a6fd0' },
    { 'surface-0': '#e6ebf2', 'surface-1': '#eef1f6', 'surface-2': '#f6f8fb', 'surface-3': '#f6f8fb', 'text-primary': '#141a26', 'text-secondary': '#3b4558', 'text-muted': '#566175' },
    { 'surface-0': '#0d1220', 'surface-1': '#131a2b', 'surface-2': '#182134', 'surface-3': '#1d273b', 'text-primary': '#f5f8fd', 'text-secondary': '#d5ddeb', 'text-muted': '#a9b4c9' },
    { 0: '#c4f5ec' },
  ),
  scene(
    'dusk',
    'Dusk',
    'A low sun glowing in a warm evening haze',
    DUSK_SVG,
    { accent: '#b4572e', danger: '#b8323f', success: '#4f7d3a', warning: '#a8700f', pro: '#7a4f94' },
    { 'surface-0': '#efe4dc', 'surface-1': '#f5ece6', 'surface-2': '#fbf6f2', 'surface-3': '#fbf6f2', 'text-primary': '#241a1c', 'text-secondary': '#4d3d3f', 'text-muted': '#665557' },
    { 'surface-0': '#16101c', 'surface-1': '#1e1624', 'surface-2': '#251c2c', 'surface-3': '#2a2132', 'text-primary': '#f4e9e6', 'text-secondary': '#d6c6c4', 'text-muted': '#ad9d9f' },
  ),
  scene(
    'tide',
    'Tide',
    'Slow swells rolling along the top edge',
    TIDE_SVG,
    { accent: '#1d7f8c', danger: '#bf3f45', success: '#2f8a5a', warning: '#a9741a', pro: '#5f5aa8' },
    { 'surface-0': '#e3eeee', 'surface-1': '#ecf4f4', 'surface-2': '#f6fafa', 'surface-3': '#f6fafa', 'text-primary': '#0f1e21', 'text-secondary': '#33474b', 'text-muted': '#4e6367' },
    { 'surface-0': '#0a171b', 'surface-1': '#0f1f24', 'surface-2': '#13262c', 'surface-3': '#172c32', 'text-primary': '#e5f2f2', 'text-secondary': '#bfd3d4', 'text-muted': '#93aaac' },
  ),
  scene(
    'stars',
    'Stars',
    'A quiet night sky with twinkling stars',
    STARS_SVG,
    { accent: '#5161c8', danger: '#c0434f', success: '#2f8a5a', warning: '#a9741a', pro: '#7b52b8' },
    { 'surface-0': '#e4e5f0', 'surface-1': '#eceef6', 'surface-2': '#f6f6fb', 'surface-3': '#f6f6fb', 'text-primary': '#15162a', 'text-secondary': '#3c3e58', 'text-muted': '#575974' },
    { 'surface-0': '#080a16', 'surface-1': '#0e1020', 'surface-2': '#131528', 'surface-3': '#181a2f', 'text-primary': '#eceefa', 'text-secondary': '#c6c8de', 'text-muted': '#9b9db8' },
  ),
  scene(
    'hero',
    'Hero',
    'A night skyline with sweeping searchlights, a glowing crest and a caped figure flying past',
    HERO_SVG,
    { accent: '#2f63d6', danger: '#d0283a', success: '#2f8a4a', warning: '#b8861a', pro: '#c0392b' },
    { 'surface-0': '#e9e4da', 'surface-1': '#f1ede5', 'surface-2': '#f9f7f2', 'surface-3': '#f9f7f2', 'text-primary': '#14161e', 'text-secondary': '#3c404e', 'text-muted': '#575b69' },
    { 'surface-0': '#06080f', 'surface-1': '#0c0f1c', 'surface-2': '#111526', 'surface-3': '#161a2e', 'text-primary': '#f2f3f8', 'text-secondary': '#cbcedd', 'text-muted': '#a0a4b8' },
  ),
]

export const SCENES: readonly Scene[] = [...BASE_SCENES, ...EPIC_SCENES]

export const DEFAULT_SCENE = 'aurora'

export function findScene(name: string): Scene | undefined {
  return SCENES.find(one => one.name === name)
}
