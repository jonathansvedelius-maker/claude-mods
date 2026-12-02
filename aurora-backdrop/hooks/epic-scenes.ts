import { CALM, OPEN, scene, seeded } from './scene-kit'
import type { Scene } from './scene-kit'

// Cinematic scenes, each drawn from scratch in the mood of a reference
// picture: weather, light and texture only, never a character, logo or
// emblem from the source.

// Sparks or motes that rise and fade, scattered over a region.
function risers(start: number, count: number, x0: number, x1: number, y0: number, y1: number, cls: string, slow = 1): string {
  const rand = seeded(start)
  let out = ''

  for (let i = 0; i < count; i++) {
    const x = (x0 + rand() * (x1 - x0)).toFixed(0)
    const y = (y0 + rand() * (y1 - y0)).toFixed(0)
    const r = (0.9 + rand() * 2.2).toFixed(1)
    const dur = ((6 + rand() * 8) * slow).toFixed(1)
    const delay = (rand() * 14 * slow).toFixed(1)
    const way = rand() < 0.5 ? 'riseL' : 'riseR'
    out += `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}" style="animation:${way} ${dur}s linear -${delay}s infinite"/>`
  }

  return out
}

const RISE = `
  @keyframes riseL { 0% { transform: translate(0,0); opacity: 0; } 12% { opacity: 1; } 100% { transform: translate(-70px,-560px); opacity: 0; } }
  @keyframes riseR { 0% { transform: translate(0,0); opacity: 0; } 12% { opacity: 1; } 100% { transform: translate(70px,-560px); opacity: 0; } }`

// ── blizzard: a pine forest in a snowstorm, mist rolling along the ground ──
function trunks(): string {
  const rand = seeded(5)
  let out = ''

  for (let i = 0; i < 46; i++) {
    const x = rand() * 1640 - 20
    const middle = x > 430 && x < 1170
    if (middle && rand() < 0.7) {
      continue
    }
    const w = (8 + rand() * 26).toFixed(0)
    const far = rand()
    out += `<rect class="${far < 0.5 ? 'tf' : 'tn'}" x="${x.toFixed(0)}" y="-20" width="${w}" height="1040"/>`
  }

  return out
}

function flakes(start: number, tile: number, count: number, rMax: number): string {
  const rand = seeded(start)
  let out = ''

  for (let i = 0; i < count; i++) {
    out += `<circle cx="${(rand() * tile).toFixed(0)}" cy="${(rand() * tile).toFixed(0)}" r="${(0.8 + rand() * rMax).toFixed(1)}"/>`
  }

  return out
}

const BLIZZARD_SVG = `${OPEN}
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="k0"/><stop offset="1" class="k1"/></linearGradient>
  <pattern id="snowA" width="220" height="220" patternUnits="userSpaceOnUse"><g class="snow">${flakes(3, 220, 14, 1.6)}</g></pattern>
  <pattern id="snowB" width="340" height="340" patternUnits="userSpaceOnUse"><g class="snow big">${flakes(9, 340, 10, 3.2)}</g></pattern>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="60"/></filter>
</defs>
<style>
  .k0 { stop-color: #b9c4cd; } .k1 { stop-color: #eef2f5; }
  .tf { fill: #7d8a95; opacity: .35; } .tn { fill: #4a545d; opacity: .55; }
  .mist { fill: #ffffff; opacity: .55; }
  .snow { fill: #ffffff; opacity: .95; } .snow.big { opacity: .8; }
  @media (prefers-color-scheme: dark) {
    .k0 { stop-color: #0b1016; } .k1 { stop-color: #36414b; }
    .tf { fill: #1c242b; opacity: .7; } .tn { fill: #07090c; opacity: .9; }
    .mist { fill: #9aa8b4; opacity: .35; }
    .snow { fill: #f2f6fa; opacity: .75; }
  }
  .fallA { animation: fallA 9s linear infinite; }
  .fallB { animation: fallB 6s linear infinite; }
  @keyframes fallA { from { transform: translate(0,0); } to { transform: translate(-220px,220px); } }
  @keyframes fallB { from { transform: translate(0,0); } to { transform: translate(-340px,340px); } }
  .roll { transform-box: fill-box; transform-origin: center; animation: roll 30s ease-in-out infinite alternate; }
  @keyframes roll { from { transform: translateX(-120px); } to { transform: translateX(120px); } }
  ${CALM}
</style>
<rect width="1600" height="1000" fill="url(#sky)"/>
<g>${trunks()}</g>
<g filter="url(#soft)">
  <ellipse class="mist roll" cx="300" cy="930" rx="520" ry="130"/>
  <ellipse class="mist roll" cx="1300" cy="960" rx="560" ry="120" style="animation-direction:alternate-reverse"/>
</g>
<rect class="fallA" x="-400" y="-400" width="2400" height="1800" fill="url(#snowA)"/>
<rect class="fallB" x="-400" y="-400" width="2400" height="1800" fill="url(#snowB)"/>
</svg>`

// ── ink: brush strokes and ink blooms spreading on paper ──
const INK_SVG = `${OPEN}
<defs>
  <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4"/>
    <feDisplacementMap in="SourceGraphic" scale="26"/>
  </filter>
  <filter id="bleed" x="-50%" y="-50%" width="200%" height="200%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="3" seed="8"/><feDisplacementMap in="SourceGraphic" scale="90"/><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .07 0"/></filter>
</defs>
<style>
  .bg { fill: #f3f1eb; }
  .ink { fill: #151515; }
  .wash { fill: #2a2a2a; fill-opacity: .12; }
  .seal { fill: #b8322a; opacity: .75; }
  @media (prefers-color-scheme: dark) {
    .bg { fill: #0e0e0e; }
    .ink { fill: #d9d5cc; }
    .wash { fill: #cfcac0; fill-opacity: .1; }
    .seal { fill: #c7463a; opacity: .7; }
  }
  .bloom { transform-box: fill-box; transform-origin: center; animation: bloom 16s ease-in-out infinite; }
  @keyframes bloom { 0% { transform: scale(.55); opacity: 0; } 25% { opacity: 1; } 70% { opacity: .8; } 100% { transform: scale(1.15); opacity: 0; } }
  .stroke { animation: breathe 12s ease-in-out infinite alternate; }
  @keyframes breathe { from { opacity: .8; } to { opacity: 1; } }
  ${CALM}
</style>
<rect class="bg" width="1600" height="1000"/>
<rect width="1600" height="1000" filter="url(#grain)"/>
<g filter="url(#rough)">
  <path class="ink stroke" d="M-40 330 C 120 250 260 120 420 40 C 470 18 500 40 470 70 C 330 170 180 300 -10 420 Z"/>
  <path class="ink stroke" d="M-30 520 C 60 470 140 430 230 395 C 252 388 258 404 240 414 C 160 460 70 520 -20 580 Z" style="animation-delay:-4s"/>
  <path class="ink stroke" d="M1600 760 C 1480 800 1360 870 1250 960 C 1236 972 1250 990 1268 980 C 1380 910 1490 860 1620 830 Z" style="animation-delay:-7s"/>
</g>
<g filter="url(#bleed)">
  <circle class="wash bloom" cx="1360" cy="190" r="170"/>
  <circle class="wash bloom" cx="1460" cy="300" r="90" style="animation-delay:-6s"/>
  <circle class="wash bloom" cx="160" cy="860" r="140" style="animation-delay:-11s"/>
</g>
<g class="ink">
  <circle cx="1310" cy="860" r="9"/><circle cx="1350" cy="890" r="5"/><circle cx="1282" cy="905" r="4"/><circle cx="1395" cy="845" r="3"/>
  <circle cx="520" cy="120" r="6"/><circle cx="548" cy="96" r="3"/>
</g>
<rect class="seal" x="1478" y="70" width="46" height="46" rx="6" filter="url(#rough)"/>
</svg>`

// ── nebula: a prismatic flare to the left, cosmic dust drifting to the right ──
function dust(): string {
  const rand = seeded(21)
  let out = ''

  for (let i = 0; i < 130; i++) {
    const x = 980 + rand() * 640
    const y = rand() * 1000
    const r = (0.6 + rand() * 2.4).toFixed(1)
    out += `<circle class="${rand() < 0.3 ? 'd2' : 'd1'}" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}" style="animation-delay:-${(rand() * 12).toFixed(1)}s"/>`
  }

  return out
}

const NEBULA_SVG = `${OPEN}
<defs>
  <linearGradient id="prismA" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#2fd6ff"/><stop offset=".3" stop-color="#ffffff"/><stop offset=".55" stop-color="#ff5ad6"/><stop offset=".78" stop-color="#ffe46b"/><stop offset="1" stop-color="#5a7bff"/>
  </linearGradient>
  <linearGradient id="prismB" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#ff5ad6"/><stop offset=".35" stop-color="#5affd0"/><stop offset=".6" stop-color="#ffffff"/><stop offset="1" stop-color="#7a5aff"/>
  </linearGradient>
  <radialGradient id="void" cx=".85" cy=".5" r=".6"><stop offset="0" class="v0"/><stop offset="1" class="v1"/></radialGradient>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="45"/></filter>
</defs>
<style>
  .bg { fill: #f4f2fb; }
  .v0 { stop-color: #d9d2f5; } .v1 { stop-color: #f4f2fb; }
  .beam { opacity: .35; }
  .core { fill: #ffffff; opacity: .7; }
  .d1 { fill: #7d6fd0; opacity: .5; } .d2 { fill: #b25ad0; opacity: .45; }
  @media (prefers-color-scheme: dark) {
    .bg { fill: #0b0a18; }
    .v0 { stop-color: #231a4a; } .v1 { stop-color: #0b0a18; }
    .beam { opacity: .5; }
    .core { fill: #ffffff; opacity: .55; }
    .d1 { fill: #cfc8ff; opacity: .55; } .d2 { fill: #8c6cff; opacity: .6; }
  }
  .shift { transform-box: fill-box; transform-origin: center; animation: shift 18s ease-in-out infinite alternate; }
  .swap { animation: swap 11s ease-in-out infinite alternate; }
  @keyframes shift { from { transform: translateX(-30px) rotate(-1deg); } to { transform: translateX(40px) rotate(1.5deg); } }
  @keyframes swap { from { opacity: 0; } to { opacity: 1; } }
  .d1, .d2 { animation: drift 12s ease-in-out infinite alternate; }
  @keyframes drift { from { transform: translate(0,0); } to { transform: translate(-26px,14px); } }
  ${CALM}
</style>
<rect class="bg" width="1600" height="1000"/>
<rect width="1600" height="1000" fill="url(#void)"/>
<g filter="url(#soft)" class="shift">
  <polygon class="beam" points="-260,980 260,-120 620,-120 120,1100" fill="url(#prismA)"/>
  <g class="swap"><polygon class="beam" points="-260,980 260,-120 620,-120 120,1100" fill="url(#prismB)"/></g>
  <ellipse class="core" cx="380" cy="230" rx="170" ry="120"/>
</g>
<g>${dust()}</g>
</svg>`

// ── inferno: a burning old town, towers in silhouette, embers rising ──
const INFERNO_SVG = `${OPEN}
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="k0"/><stop offset=".6" class="k1"/><stop offset="1" class="k2"/></linearGradient>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="55"/></filter>
</defs>
<style>
  .k0 { stop-color: #e9d6c4; } .k1 { stop-color: #efc49a; } .k2 { stop-color: #e79a62; }
  .town { fill: #6e4a38; opacity: .45; }
  .fire { fill: #ff8a3d; opacity: .35; }
  .fume { fill: #c7cf7a; opacity: .3; }
  .em { fill: #c4501a; }
  @media (prefers-color-scheme: dark) {
    .k0 { stop-color: #160605; } .k1 { stop-color: #5a1408; } .k2 { stop-color: #b8400e; }
    .town { fill: #0c0504; opacity: .95; }
    .fire { fill: #ff6a1a; opacity: .45; }
    .fume { fill: #9fb03a; opacity: .22; }
    .em { fill: #ffb347; }
  }
  .glow { transform-box: fill-box; transform-origin: center; animation: glow 3.4s ease-in-out infinite alternate; }
  @keyframes glow { from { opacity: .7; transform: scale(.95); } to { opacity: 1; transform: scale(1.05); } }
  .creep { animation: creep 24s ease-in-out infinite alternate; }
  @keyframes creep { from { transform: translateX(-60px); } to { transform: translateX(60px); } }
  ${RISE}
  ${CALM}
</style>
<rect width="1600" height="1000" fill="url(#sky)"/>
<g filter="url(#soft)">
  <ellipse class="fire glow" cx="240" cy="560" rx="260" ry="200"/>
  <ellipse class="fire glow" cx="1380" cy="520" rx="280" ry="220" style="animation-delay:-1.7s"/>
</g>
<g class="town">
  <path d="M0 1000 L0 380 L40 380 L40 300 L70 230 L100 300 L100 380 L150 380 L150 520 L200 520 L200 420 L230 360 L260 420 L260 600 L330 600 L330 470 L380 470 L380 650 L420 650 L420 560 L470 560 L470 760 L520 760 L520 1000 Z"/>
  <path d="M1600 1000 L1600 340 L1560 340 L1560 250 L1530 170 L1500 250 L1500 340 L1450 340 L1450 480 L1410 480 L1410 400 L1380 340 L1350 400 L1350 560 L1290 560 L1290 450 L1240 450 L1240 640 L1190 640 L1190 560 L1140 560 L1140 780 L1090 780 L1090 1000 Z"/>
</g>
<g filter="url(#soft)" class="creep"><ellipse class="fume" cx="800" cy="980" rx="900" ry="140"/></g>
<g>${risers(31, 70, 0, 1600, 520, 1000, 'em')}</g>
</svg>`

// ── pixel: a small pixel ghost drifting through a pixel night ──
const GHOST = [
  '....XXXX....',
  '..XXXXXXXX..',
  '.XXXXXXXXXX.',
  '.XXXXXXXXXX.',
  'XXXOOXXXOOXX',
  'XXXOOXXXOOXX',
  'XXXXXXXXXXXX',
  'XXXXXOOXXXXX',
  'XXXXXXXXXXXX',
  'XXXXXXXXXXXX',
  'XXX.XXXX.XXX',
  'XX...XX...XX',
]

function ghost(px: number): string {
  let body = ''
  let eyes = ''

  GHOST.forEach((row, y) => {
    ;[...row].forEach((cell, x) => {
      const rect = `<rect x="${x * px}" y="${y * px}" width="${px}" height="${px}"/>`
      if (cell === 'X') {
        body += rect
      } else if (cell === 'O') {
        eyes += rect
      }
    })
  })

  return `<g class="gbody">${body}</g><g class="geyes">${eyes}</g>`
}

function trail(px: number): string {
  const colors = ['#e94f37', '#f39237', '#f6c85f', '#3fb8af', '#1f6f8b']
  let out = ''

  for (let col = 1; col <= 9; col++) {
    colors.forEach((color, band) => {
      const keep = 1 - col / 10
      out += `<rect x="${-col * px}" y="${(3 + band * 1.4) * px}" width="${px}" height="${px * 1.2}" fill="${color}" opacity="${keep.toFixed(2)}"/>`
    })
  }

  return out
}

function pixelStars(): string {
  const rand = seeded(13)
  let out = ''

  for (let i = 0; i < 70; i++) {
    const x = Math.round((rand() * 1600) / 8) * 8
    const y = Math.round((rand() * 1000) / 8) * 8
    if (x > 440 && x < 1160 && y > 200 && y < 860 && rand() < 0.8) {
      continue
    }
    out += `<rect class="ps" x="${x}" y="${y}" width="${rand() < 0.3 ? 8 : 4}" height="${rand() < 0.3 ? 8 : 4}" style="animation-delay:-${(rand() * 4).toFixed(1)}s"/>`
  }

  return out
}

const PIXEL_SVG = `${OPEN}
<defs>
  <filter id="outline" x="-20%" y="-20%" width="140%" height="140%">
    <feMorphology in="SourceAlpha" operator="dilate" radius="4" result="fat"/>
    <feFlood class="edge"/><feComposite in2="fat" operator="in" result="line"/>
    <feMerge><feMergeNode in="line"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
</defs>
<style>
  .bg { fill: #f2efe6; }
  .gbody { fill: #ffffff; } .geyes { fill: #141414; }
  .edge { flood-color: #1a1a1a; }
  .ps { fill: #3a3a3a; opacity: .35; }
  @media (prefers-color-scheme: dark) {
    .bg { fill: #050505; }
    .gbody { fill: #ffffff; } .geyes { fill: #050505; }
    .edge { flood-color: #050505; }
    .ps { fill: #ffffff; opacity: .6; }
  }
  .bob { animation: bob 1.4s steps(1) infinite; }
  @keyframes bob { 0% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
  .float { animation: float 26s ease-in-out infinite alternate; }
  @keyframes float { from { transform: translate(0,0); } to { transform: translate(-90px,40px); } }
  .tr { animation: flick .7s steps(1) infinite; }
  @keyframes flick { 0% { opacity: 1; } 50% { opacity: .75; } }
  .ps { animation: tw 2.4s steps(1) infinite; }
  @keyframes tw { 0% { opacity: .15; } 50% { opacity: .8; } }
  ${CALM}
</style>
<rect class="bg" width="1600" height="1000"/>
<g>${pixelStars()}</g>
<g class="float"><g transform="translate(1290 140)"><g class="bob">
  <g class="tr">${trail(14)}</g>
  <g filter="url(#outline)">${ghost(14)}</g>
</g></g></g>
</svg>`

// ── storm: dark clouds, slanting rain, sparks rising, winged shapes gliding ──
function rainLines(): string {
  const rand = seeded(17)
  let out = ''

  for (let i = 0; i < 16; i++) {
    const x = rand() * 160
    const y = rand() * 160
    const len = 18 + rand() * 26
    out += `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - len * 0.18).toFixed(0)}" y2="${(y + len).toFixed(0)}"/>`
  }

  return out
}

const WING = 'M0 0 Q-22 -20 -50 -12 Q-34 -6 -28 6 Q-14 0 0 8 Q14 0 28 6 Q34 -6 50 -12 Q22 -20 0 0 Z'

const STORM_SVG = `${OPEN}
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="k0"/><stop offset=".85" class="k1"/><stop offset="1" class="k2"/></linearGradient>
  <pattern id="rain" width="160" height="160" patternUnits="userSpaceOnUse"><g class="drop">${rainLines()}</g></pattern>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="50"/></filter>
</defs>
<style>
  .k0 { stop-color: #b7bec5; } .k1 { stop-color: #dde1e4; } .k2 { stop-color: #efe4cf; }
  .cloud { fill: #8e98a1; opacity: .45; }
  .drop { stroke: #5d6871; stroke-width: 1.4; opacity: .45; }
  .wing { fill: #2a3036; opacity: .75; }
  .flash { fill: #ffffff; opacity: 0; }
  .bolt { fill: none; stroke: #ffffff; stroke-width: 3; opacity: 0; }
  .em { fill: #c4601a; }
  @media (prefers-color-scheme: dark) {
    .k0 { stop-color: #090b0d; } .k1 { stop-color: #1e252b; } .k2 { stop-color: #8c7a58; }
    .cloud { fill: #2b333a; opacity: .7; }
    .drop { stroke: #9aa6b0; opacity: .4; }
    .wing { fill: #4a5560; opacity: .9; }
    .bolt { stroke: #e8f0ff; }
    .em { fill: #ffa64a; }
  }
  .fall { animation: fall .9s linear infinite; }
  @keyframes fall { from { transform: translate(0,0); } to { transform: translate(-29px,160px); } }
  .drift { animation: drift 40s ease-in-out infinite alternate; }
  @keyframes drift { from { transform: translateX(-100px); } to { transform: translateX(100px); } }
  .flap { transform-box: fill-box; transform-origin: center; animation: flap .8s ease-in-out infinite alternate; }
  @keyframes flap { from { transform: scaleY(1); } to { transform: scaleY(.45); } }
  .glide { animation: glide 30s ease-in-out infinite alternate; }
  .flash { animation: flash 11s linear infinite; }
  .bolt { animation: bolt 11s linear infinite; }
  @keyframes flash { 0%, 61% { opacity: 0; } 62% { opacity: .22; } 63% { opacity: .04; } 64% { opacity: .16; } 67%, 100% { opacity: 0; } }
  @keyframes bolt { 0%, 61% { opacity: 0; } 62% { opacity: .9; } 63% { opacity: .2; } 64% { opacity: .8; } 67%, 100% { opacity: 0; } }
  @keyframes glide { from { transform: translate(0,0); } to { transform: translate(140px,-50px); } }
  ${RISE}
  ${CALM}
</style>
<rect width="1600" height="1000" fill="url(#sky)"/>
<g filter="url(#soft)" class="drift">
  <ellipse class="cloud" cx="250" cy="180" rx="420" ry="150"/>
  <ellipse class="cloud" cx="1350" cy="140" rx="460" ry="160"/>
  <ellipse class="cloud" cx="800" cy="60" rx="520" ry="110"/>
  <ellipse class="cloud" cx="1300" cy="820" rx="420" ry="120"/>
</g>
<g class="glide">
  <g transform="translate(300 420) scale(1.2)"><path class="wing flap" d="${WING}"/></g>
  <g transform="translate(170 640) scale(.7)"><path class="wing flap" d="${WING}" style="animation-delay:-.3s"/></g>
</g>
<g class="glide" style="animation-direction:alternate-reverse">
  <g transform="translate(1360 500) scale(.9)"><path class="wing flap" d="${WING}" style="animation-delay:-.5s"/></g>
</g>
<rect class="flash" width="1600" height="1000"/>
<path class="bolt" d="M1420 40 L1380 170 L1430 180 L1370 330 L1400 335 L1350 460"/>
<rect class="fall" x="-300" y="-300" width="2200" height="1600" fill="url(#rain)"/>
<g>${risers(41, 26, 100, 1500, 600, 1000, 'em', 1.4)}</g>
</svg>`

// ── emerald: light glowing through a green leaded-glass window ──
const LEAD = `
  <path d="M0 0 V500 M200 0 V500"/>
  <path d="M22 500 V150 Q22 40 100 18 Q178 40 178 150 V500"/>
  <path d="M100 60 L158 160 L100 260 L42 160 Z M100 260 L158 360 L100 460 L42 360 Z"/>
  <path d="M22 160 H42 M158 160 H178 M22 360 H42 M158 360 H178"/>
  <circle cx="100" cy="160" r="26"/><circle cx="100" cy="360" r="26"/>`

const EMERALD_SVG = `${OPEN}
<defs>
  <radialGradient id="light" cx=".72" cy=".38" r=".7"><stop offset="0" class="l0"/><stop offset=".35" class="l1"/><stop offset="1" class="l2"/></radialGradient>
  <pattern id="glass" width="200" height="500" patternUnits="userSpaceOnUse"><g class="lead">${LEAD}</g></pattern>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="60"/></filter>
</defs>
<style>
  .l0 { stop-color: #fffbe2; } .l1 { stop-color: #cfe3c4; } .l2 { stop-color: #e2ece0; }
  .lead { fill: none; stroke: #5e7a5c; stroke-width: 7; opacity: .45; }
  .burst { fill: #fffbd9; opacity: .7; }
  .shade { fill: #e2ece0; opacity: .5; }
  @media (prefers-color-scheme: dark) {
    .l0 { stop-color: #e6f59a; } .l1 { stop-color: #2f6b2c; } .l2 { stop-color: #03100a; }
    .lead { stroke: #020a05; opacity: .9; }
    .burst { fill: #f1ffb0; opacity: .45; }
    .shade { fill: #03100a; opacity: .55; }
  }
  .pulse { transform-box: fill-box; transform-origin: center; animation: pulse 9s ease-in-out infinite alternate; }
  @keyframes pulse { from { opacity: .55; transform: scale(.9); } to { opacity: 1; transform: scale(1.1); } }
  .sway { animation: sway 28s ease-in-out infinite alternate; }
  @keyframes sway { from { transform: translateX(-40px); } to { transform: translateX(40px); } }
  ${CALM}
</style>
<rect width="1600" height="1000" fill="url(#light)"/>
<g filter="url(#soft)" class="sway"><ellipse class="burst pulse" cx="1150" cy="360" rx="220" ry="260"/></g>
<rect x="-100" width="1800" height="1000" fill="url(#glass)"/>
<g filter="url(#soft)"><ellipse class="shade" cx="560" cy="620" rx="420" ry="300"/></g>
</svg>`

// ── sanctum: a vaulted hall lit by two braziers and a shaft of light ──
function brazier(cx: number, delay: number): string {
  const flame = 'M0 0 C -34 -40 -14 -86 0 -140 C 14 -86 34 -40 0 0 Z'

  return `
  <circle class="halo" cx="${cx}" cy="660" r="210" style="animation-delay:-${delay}s"/>
  <rect class="metal" x="${cx - 9}" y="690" width="18" height="320"/>
  <rect class="metal" x="${cx - 40}" y="975" width="80" height="25"/>
  <path class="metal" d="M${cx - 64} 676 Q${cx} 742 ${cx + 64} 676 Z"/>
  <g transform="translate(${cx} 680) scale(1.7)">
    <path class="f1 flick" d="${flame}" style="animation-delay:-${delay}s"/>
    <g transform="scale(.7)"><path class="f2 flick" d="${flame}" style="animation-delay:-${delay + 0.4}s"/></g>
    <g transform="scale(.4)"><path class="f3 flick" d="${flame}" style="animation-delay:-${delay + 0.8}s"/></g>
  </g>`
}

const SANCTUM_SVG = `${OPEN}
<defs>
  <radialGradient id="room" cx=".5" cy=".1" r=".9"><stop offset="0" class="r0"/><stop offset="1" class="r1"/></radialGradient>
  <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s0"/><stop offset="1" class="s1"/></linearGradient>
  <radialGradient id="warm"><stop offset="0" class="w0"/><stop offset="1" class="w1"/></radialGradient>
</defs>
<style>
  .r0 { stop-color: #f4e6c4; } .r1 { stop-color: #d8c49c; }
  .s0 { stop-color: #fff6d6; stop-opacity: .9; } .s1 { stop-color: #fff6d6; stop-opacity: 0; }
  .w0 { stop-color: #ffcf6a; stop-opacity: .55; } .w1 { stop-color: #ffcf6a; stop-opacity: 0; }
  .wall { fill: none; stroke: #a88c5c; stroke-width: 3; opacity: .35; }
  .metal { fill: #4a3a26; }
  .f1 { fill: #ff9a2e; opacity: .85; } .f2 { fill: #ffd25a; } .f3 { fill: #fff3c0; }
  .halo { fill: url(#warm); }
  .mote { fill: #b8862a; }
  @media (prefers-color-scheme: dark) {
    .r0 { stop-color: #4a3618; } .r1 { stop-color: #0c0905; }
    .s0 { stop-color: #ffe7a6; stop-opacity: .4; }
    .w0 { stop-color: #ffb347; stop-opacity: .45; }
    .wall { stroke: #3a2c18; opacity: .7; }
    .metal { fill: #1a140c; }
    .mote { fill: #ffd98a; }
  }
  .flick { transform-box: fill-box; transform-origin: 50% 100%; animation: flick 1.1s ease-in-out infinite alternate; }
  @keyframes flick { 0% { transform: scale(1,1); } 50% { transform: scale(.88,1.08) skewX(3deg); } 100% { transform: scale(1.06,.94) skewX(-3deg); } }
  .halo { transform-box: fill-box; transform-origin: center; animation: halo 2.6s ease-in-out infinite alternate; }
  @keyframes halo { from { opacity: .75; } to { opacity: 1; } }
  .beam { animation: beam 14s ease-in-out infinite alternate; }
  @keyframes beam { from { opacity: .7; } to { opacity: 1; } }
  ${RISE}
  ${CALM}
</style>
<rect width="1600" height="1000" fill="url(#room)"/>
<g class="wall"><path d="M380 0 V1000 M1220 0 V1000 M380 140 H1220"/><path d="M60 0 V1000 M1540 0 V1000"/></g>
<polygon class="beam" points="700,0 900,0 1060,560 540,560" fill="url(#shaft)"/>
${brazier(230, 0)}
${brazier(1370, 0.6)}
<g>${risers(53, 40, 560, 1040, 120, 560, 'mote', 2.2)}</g>
</svg>`

// ── silk: folds of satin sweeping across, violet by night and gold by day ──
const SILK_SVG = `${OPEN}
<defs>
  <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="a0"/><stop offset="1" class="a1"/></linearGradient>
  <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="b0"/><stop offset="1" class="b1"/></linearGradient>
  <linearGradient id="g3" x1="0" y1="1" x2="1" y2="0"><stop offset="0" class="c0"/><stop offset="1" class="c1"/></linearGradient>
  <linearGradient id="g4" x1="0" y1="1" x2="1" y2="0"><stop offset="0" class="e0"/><stop offset="1" class="e1"/></linearGradient>
</defs>
<style>
  .bg { fill: #d7c6ac; }
  .a0 { stop-color: #c9a46c; } .a1 { stop-color: #f2e8d8; }
  .b0 { stop-color: #f3ebdf; } .b1 { stop-color: #7a5c44; }
  .c0 { stop-color: #4a4560; } .c1 { stop-color: #c9ccd8; }
  .e0 { stop-color: #6b7c8c; } .e1 { stop-color: #eceae4; }
  .edge { stroke: #fffaf0; stroke-width: 4; opacity: .85; }
  @media (prefers-color-scheme: dark) {
    .bg { fill: #0f0e1a; }
    .a0 { stop-color: #2a2744; } .a1 { stop-color: #15142a; }
    .b0 { stop-color: #3c3866; } .b1 { stop-color: #121120; }
    .c0 { stop-color: #0d0d1c; } .c1 { stop-color: #2c2a52; }
    .e0 { stop-color: #141a30; } .e1 { stop-color: #4d5f8a; }
    .edge { stroke: #8f8af0; stroke-width: 3; opacity: .7; }
  }
  .fold { animation: fold 26s ease-in-out infinite alternate; }
  @keyframes fold { from { transform: translate(-18px,10px); } to { transform: translate(18px,-10px); } }
  .edge { animation: sheen 7s ease-in-out infinite alternate; }
  @keyframes sheen { from { stroke-opacity: .45; } to { stroke-opacity: 1; } }
  ${CALM}
</style>
<rect class="bg" width="1600" height="1000"/>
<path class="fold edge" fill="url(#g1)" d="M-60 1060 C 150 640 500 470 700 230 C 770 140 740 20 700 -60 L1660 -60 L1660 1060 Z"/>
<path class="fold edge" fill="url(#g2)" style="animation-duration:32s;animation-direction:alternate-reverse" d="M80 1060 C 360 720 900 600 1420 240 C 1480 190 1470 40 1440 -60 L1660 -60 L1660 1060 Z"/>
<path class="fold edge" fill="url(#g3)" style="animation-duration:22s" d="M600 1060 C 720 800 1180 520 1660 130 L1660 1060 Z"/>
<path class="fold edge" fill="url(#g4)" style="animation-duration:36s;animation-direction:alternate-reverse" d="M1330 1060 C 1390 820 1530 620 1660 460 L1660 1060 Z"/>
</svg>`

export const EPIC_SCENES: readonly Scene[] = [
  scene(
    'blizzard',
    'Blizzard',
    'A pine forest in a snowstorm with mist rolling along the ground',
    BLIZZARD_SVG,
    { accent: '#3b7bbf', danger: '#c0434f', success: '#2f8a5a', warning: '#a9741a', pro: '#6b5fb0' },
    { 'surface-0': '#e3e8ec', 'surface-1': '#ebeff2', 'surface-2': '#f5f7f9', 'surface-3': '#f5f7f9', 'text-primary': '#12181e', 'text-secondary': '#36424d', 'text-muted': '#52606c' },
    { 'surface-0': '#0d1216', 'surface-1': '#131a1f', 'surface-2': '#182027', 'surface-3': '#1d262e', 'text-primary': '#e9eef2', 'text-secondary': '#c3ccd3', 'text-muted': '#97a3ad' },
  ),
  scene(
    'ink',
    'Ink',
    'Brush strokes and ink blooms spreading slowly on rice paper',
    INK_SVG,
    { accent: '#3a4a7a', danger: '#b8322a', success: '#4a7a3a', warning: '#a8761a', pro: '#6a4a8a' },
    { 'surface-0': '#e8e5dc', 'surface-1': '#efece5', 'surface-2': '#f7f5f0', 'surface-3': '#f7f5f0', 'text-primary': '#141414', 'text-secondary': '#3a3a38', 'text-muted': '#5a5954' },
    { 'surface-0': '#0f0f0f', 'surface-1': '#161616', 'surface-2': '#1c1c1b', 'surface-3': '#222221', 'text-primary': '#efede8', 'text-secondary': '#cbc8c0', 'text-muted': '#a09d96' },
  ),
  scene(
    'nebula',
    'Nebula',
    'A prismatic flare of light beside drifting cosmic dust',
    NEBULA_SVG,
    { accent: '#7b5cff', danger: '#d0405a', success: '#2f9a7a', warning: '#b8861a', pro: '#c04fc8' },
    { 'surface-0': '#e8e6f3', 'surface-1': '#efeef8', 'surface-2': '#f8f7fc', 'surface-3': '#f8f7fc', 'text-primary': '#16142a', 'text-secondary': '#3c3958', 'text-muted': '#58557a' },
    { 'surface-0': '#0b0a18', 'surface-1': '#121022', 'surface-2': '#17152b', 'surface-3': '#1c1a33', 'text-primary': '#f0eefb', 'text-secondary': '#ccc8e6', 'text-muted': '#a29ec0' },
  ),
  scene(
    'inferno',
    'Inferno',
    'An old town burning, its towers in silhouette and embers rising',
    INFERNO_SVG,
    { accent: '#c24e1a', danger: '#c0283a', success: '#5a8a2a', warning: '#b8861a', pro: '#8a4ab0' },
    { 'surface-0': '#efe2d2', 'surface-1': '#f5ebdf', 'surface-2': '#fbf6ef', 'surface-3': '#fbf6ef', 'text-primary': '#1e140e', 'text-secondary': '#4a382c', 'text-muted': '#665244' },
    { 'surface-0': '#140a07', 'surface-1': '#1c100b', 'surface-2': '#23150f', 'surface-3': '#2a1a13', 'text-primary': '#f6ebe2', 'text-secondary': '#d8c6b8', 'text-muted': '#ad9a8c' },
  ),
  scene(
    'pixel',
    'Pixel',
    'A small pixel ghost bobbing through a pixel night with a striped trail',
    PIXEL_SVG,
    { accent: '#2b9e96', danger: '#e94f37', success: '#4fa83a', warning: '#d9822a', pro: '#9b59d0' },
    { 'surface-0': '#ebe8df', 'surface-1': '#f2f0e9', 'surface-2': '#faf9f5', 'surface-3': '#faf9f5', 'text-primary': '#121212', 'text-secondary': '#383836', 'text-muted': '#585752' },
    { 'surface-0': '#050505', 'surface-1': '#0d0d0d', 'surface-2': '#141414', 'surface-3': '#1a1a1a', 'text-primary': '#f2f2f2', 'text-secondary': '#cccccc', 'text-muted': '#a0a0a0' },
  ),
  scene(
    'storm',
    'Storm',
    'Dark clouds and slanting rain, sparks rising and winged shapes gliding far off',
    STORM_SVG,
    { accent: '#4f7fa8', danger: '#c0434f', success: '#3f8a5a', warning: '#c08a2a', pro: '#7a62a8' },
    { 'surface-0': '#e2e5e8', 'surface-1': '#eaedef', 'surface-2': '#f5f6f7', 'surface-3': '#f5f6f7', 'text-primary': '#121619', 'text-secondary': '#363d43', 'text-muted': '#535b62' },
    { 'surface-0': '#0b0e10', 'surface-1': '#111518', 'surface-2': '#161b1f', 'surface-3': '#1b2126', 'text-primary': '#e9edf0', 'text-secondary': '#c4cbd0', 'text-muted': '#98a1a8' },
  ),
  scene(
    'emerald',
    'Emerald',
    'Light glowing through a green leaded-glass window',
    EMERALD_SVG,
    { accent: '#1f8f6a', danger: '#c0434f', success: '#4a8a2a', warning: '#a8861a', pro: '#7a5aa8' },
    { 'surface-0': '#e0ebe2', 'surface-1': '#e9f2ea', 'surface-2': '#f5f9f5', 'surface-3': '#f5f9f5', 'text-primary': '#0f1a12', 'text-secondary': '#324236', 'text-muted': '#4e6052' },
    { 'surface-0': '#06110a', 'surface-1': '#0b1810', 'surface-2': '#101f15', 'surface-3': '#14261a', 'text-primary': '#e8f3ea', 'text-secondary': '#c2d4c6', 'text-muted': '#96ab9a' },
  ),
  scene(
    'sanctum',
    'Sanctum',
    'A vaulted hall lit by two flickering braziers and a shaft of light',
    SANCTUM_SVG,
    { accent: '#a8821f', danger: '#b8322a', success: '#4f8a3a', warning: '#cc7a1a', pro: '#7a4a9a' },
    { 'surface-0': '#ece2cc', 'surface-1': '#f3ebd9', 'surface-2': '#faf6ec', 'surface-3': '#faf6ec', 'text-primary': '#1c160c', 'text-secondary': '#463a26', 'text-muted': '#62553e' },
    { 'surface-0': '#0f0b06', 'surface-1': '#17110a', 'surface-2': '#1d160d', 'surface-3': '#231b11', 'text-primary': '#f5ecdb', 'text-secondary': '#d7c9b0', 'text-muted': '#ac9e86' },
  ),
  scene(
    'silk',
    'Silk',
    'Folds of satin sweeping across, violet by night and gold by day',
    SILK_SVG,
    { accent: '#6f6ae0', danger: '#c0434f', success: '#3f8a6a', warning: '#b0821a', pro: '#a05ab8' },
    { 'surface-0': '#e8e2d8', 'surface-1': '#efeae2', 'surface-2': '#f8f5f0', 'surface-3': '#f8f5f0', 'text-primary': '#18151a', 'text-secondary': '#3e3a42', 'text-muted': '#5a5560' },
    { 'surface-0': '#0e0d18', 'surface-1': '#141322', 'surface-2': '#19182a', 'surface-3': '#1e1d32', 'text-primary': '#eeedf8', 'text-secondary': '#cac8e0', 'text-muted': '#9f9dbc' },
  ),
]
