import { EPIC_SCENES } from './epic-scenes'
import { CALM, OPEN, TWINKLE, quietMask, scene, seeded, starField } from './scene-kit'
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

// ── dusk: a low sun sinking behind thin cloud, warm haze in the corners ──
// The sun and its glow sit in the upper right, streaks of cloud lit pink pass
// in front of it, and at night the first stars and the evening star come out.
// Now and then a small flock crosses in front of the sun.
function flock(): string {
  const rand = seeded(23)
  let out = ''

  for (let i = 0; i < 7; i++) {
    const x = i * 38 + rand() * 20
    const y = Math.abs(i - 3) * 14 + rand() * 10
    const s = (0.7 + rand() * 0.5).toFixed(2)
    out += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${s})"><path class="bird" d="M-12 0 Q-6 -7 0 0 Q6 -7 12 0" style="animation-delay:-${(rand() * 0.8).toFixed(2)}s"/></g>`
  }

  return out
}

const DUSK_SVG = `${OPEN}
<defs>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="90"/></filter>
  <filter id="haze" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="rim" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  <radialGradient id="glow"><stop offset="0" class="g0"/><stop offset=".35" class="g1"/><stop offset="1" class="g2"/></radialGradient>
  <radialGradient id="disc"><stop offset="0" class="d0"/><stop offset="1" class="d1"/></radialGradient>
</defs>
<style>
  .bg { fill: #f5ece6; }
  .g0 { stop-color: #f9c79a; stop-opacity: .75; } .g1 { stop-color: #f3a88a; stop-opacity: .3; } .g2 { stop-color: #f3a88a; stop-opacity: 0; }
  .d0 { stop-color: #fff3e0; } .d1 { stop-color: #f8bf8c; }
  .sun { opacity: .85; }
  .rose { fill: #eaa3ad; opacity: .32; }
  .lav { fill: #bba6d6; opacity: .3; }
  .peach { fill: #f6c3a0; opacity: .34; }
  .streak { fill: #eeae9e; opacity: .5; } .streak.hi { fill: #f9d6bd; opacity: .6; }
  .bird { fill: none; stroke: #7a5560; stroke-width: 2.2; stroke-linecap: round; opacity: .55; }
  .sky { display: none; }
  @media (prefers-color-scheme: dark) {
    .bg { fill: #1e1624; }
    .g0 { stop-color: #e07a46; stop-opacity: .55; } .g1 { stop-color: #a8455a; stop-opacity: .24; } .g2 { stop-color: #a8455a; stop-opacity: 0; }
    .d0 { stop-color: #ffd29e; } .d1 { stop-color: #e2753f; }
    .sun { opacity: .72; }
    .rose { fill: #8e3a5a; opacity: .38; }
    .lav { fill: #4a3570; opacity: .5; }
    .peach { fill: #a4503c; opacity: .3; }
    .streak { fill: #6e3049; opacity: .6; } .streak.hi { fill: #c0604c; opacity: .45; }
    .bird { stroke: #120c16; opacity: .8; }
    .sky { display: inline; }
  }
  .blob { transform-box: fill-box; transform-origin: center; }
  .peach { animation: driftA 50s ease-in-out infinite alternate; }
  .rose { animation: driftB 58s ease-in-out infinite alternate; }
  .lav { animation: driftC 64s ease-in-out infinite alternate; }
  @keyframes driftA { from { transform: translate(0,0) scale(1); } to { transform: translate(-200px,40px) scale(1.15); } }
  @keyframes driftB { from { transform: translate(0,0) scale(1.05); } to { transform: translate(180px,50px) scale(.92); } }
  @keyframes driftC { from { transform: translate(0,0) scale(.95); } to { transform: translate(90px,-70px) scale(1.12); } }
  .sinking { animation: sink 90s ease-in-out infinite alternate; }
  @keyframes sink { from { transform: translate(0,0); } to { transform: translate(-30px,46px); } }
  .pulse { transform-box: fill-box; transform-origin: center; animation: pulse 14s ease-in-out infinite alternate; }
  @keyframes pulse { from { transform: scale(1); } to { transform: scale(1.07); } }
  .east { animation: east 80s ease-in-out infinite alternate; }
  .west { animation: west 96s ease-in-out infinite alternate; }
  @keyframes east { from { transform: translateX(0); } to { transform: translateX(-90px); } }
  @keyframes west { from { transform: translateX(0); } to { transform: translateX(70px); } }
  ${TWINKLE}
  .venus { animation: venus 7s ease-in-out infinite alternate; }
  @keyframes venus { from { opacity: .7; } to { opacity: 1; } }
  .flock { opacity: 0; animation: flock 56s linear infinite; animation-delay: 9s; }
  @keyframes flock {
    0% { transform: translate(1700px,250px); opacity: 0; }
    2% { opacity: 1; }
    40% { transform: translate(-320px,130px); opacity: 1; }
    41%, 100% { transform: translate(-320px,130px); opacity: 0; }
  }
  .bird { transform-box: fill-box; transform-origin: center; animation: flap .5s ease-in-out infinite alternate; }
  @keyframes flap { from { transform: scaleY(1); } to { transform: scaleY(-.35); } }
  ${CALM}
</style>
<rect class="bg" width="1600" height="1000"/>
<g class="sky">
  ${starField({ seed: 19, count: 80, y1: 560, lean: 1.4, quiet: 0.8, twinkle: 0.35, bright: 0.04, tints: ['#fff3dc', '#ffd9c4', '#ffffff'], oMin: 0.15, oMax: 0.55, avoid: { x: 1330, y: 230, r: 340 } })}
  <circle cx="1040" cy="110" r="10" fill="#fff4dc" opacity=".09"/><circle class="venus" cx="1040" cy="110" r="2.4" fill="#fff6e4"/>
</g>
<g filter="url(#soft)">
  <ellipse class="blob peach" cx="900" cy="30" rx="420" ry="150"/>
  <ellipse class="blob rose" cx="220" cy="150" rx="420" ry="200"/>
  <ellipse class="blob lav" cx="130" cy="460" rx="300" ry="160"/>
  <ellipse class="blob rose" cx="1500" cy="480" rx="260" ry="140" style="animation-direction:alternate-reverse"/>
</g>
<g class="sinking">
  <circle class="pulse" cx="1330" cy="230" r="430" fill="url(#glow)"/>
  <circle class="sun" cx="1330" cy="230" r="62" fill="url(#disc)" filter="url(#rim)"/>
</g>
<g filter="url(#haze)">
  <g class="east">
    <ellipse class="streak" cx="1240" cy="300" rx="340" ry="11"/>
    <ellipse class="streak hi" cx="1420" cy="266" rx="220" ry="7"/>
    <ellipse class="streak" cx="1090" cy="352" rx="260" ry="9"/>
  </g>
  <g class="west">
    <ellipse class="streak" cx="260" cy="250" rx="300" ry="10"/>
    <ellipse class="streak hi" cx="430" cy="214" rx="180" ry="6"/>
  </g>
</g>
<g class="flock">${flock()}</g>
</svg>`

// ── tide: swells rolling along the top edge, light falling through the water ──
// Four layers of swell with a bright line on each crest, glints flashing on
// the water, slanting shafts of light below, and at night faint sea sparks
// along the sides. Now and then a column of bubbles rises at the left.
function wave(y: number, amp: number): string {
  let d = `M0 0 L0 ${y}`
  for (let x = 0; x <= 3200; x += 400) {
    d += ` Q${x + 100} ${y + amp} ${x + 200} ${y} T${x + 400} ${y}`
  }

  return `${d} L3200 0 Z`
}

function crest(y: number, amp: number): string {
  let d = `M0 ${y}`
  for (let x = 0; x <= 3200; x += 400) {
    d += ` Q${x + 100} ${y + amp} ${x + 200} ${y} T${x + 400} ${y}`
  }

  return d
}

function glints(): string {
  const rand = seeded(31)
  let out = ''

  for (let i = 0; i < 60; i++) {
    const x = Math.round(rand() * 1600)
    const y = Math.round(20 + rand() * 190)
    const r = (0.8 + rand() * 1.6).toFixed(1)
    out += `<circle class="gl" cx="${x}" cy="${y}" r="${r}" style="animation-duration:${(3 + rand() * 5).toFixed(1)}s;animation-delay:-${(rand() * 8).toFixed(1)}s"/>`
  }

  return out
}

function shafts(): string {
  const rand = seeded(37)
  let out = ''

  for (const x of [120, 330, 1180, 1390, 1540]) {
    const lean = 90 + rand() * 60
    const w = 40 + rand() * 40
    const timing = `animation-duration:${(9 + rand() * 6).toFixed(1)}s;animation-delay:-${(rand() * 10).toFixed(1)}s`
    out += `<polygon class="shaft" points="${x},180 ${(x + w).toFixed(0)},180 ${(x + w * 3 + lean).toFixed(0)},760 ${(x + lean).toFixed(0)},760" style="${timing}"/>`
  }

  return out
}

function bubbles(): string {
  const rand = seeded(43)
  let out = ''

  for (let i = 0; i < 9; i++) {
    const x = (rand() * 40 - 20).toFixed(0)
    const r = (3 + rand() * 6).toFixed(1)
    out += `<circle class="bub" cx="${x}" cy="0" r="${r}" style="animation-delay:${(i * 0.5 + rand() * 0.4).toFixed(2)}s"/>`
  }

  return out
}

const TIDE_SVG = `${OPEN}
<defs>
  <filter id="beam" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="16"/></filter>
  <radialGradient id="glare"><stop offset="0" class="e0"/><stop offset="1" class="e1"/></radialGradient>
  <linearGradient id="fall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="f0"/><stop offset="1" class="f1"/></linearGradient>
  ${quietMask('quiet', 0.25)}
</defs>
<style>
  .bg { fill: #ecf4f4; }
  .w4 { fill: #c0e0df; opacity: .5; }
  .w3 { fill: #8fc6c9; opacity: .45; }
  .w2 { fill: #6cafbb; opacity: .42; }
  .w1 { fill: #4a95ab; opacity: .4; }
  .line { fill: none; stroke: #ffffff; stroke-width: 2; opacity: .7; }
  .gl { fill: #ffffff; }
  .f0 { stop-color: #b9e2df; stop-opacity: .9; } .f1 { stop-color: #b9e2df; stop-opacity: 0; }
  .e0 { stop-color: #ffffff; stop-opacity: .6; } .e1 { stop-color: #ffffff; stop-opacity: 0; }
  .bub { fill: none; stroke: #5fa8b4; stroke-width: 1.6; }
  .sea { display: none; }
  @media (prefers-color-scheme: dark) {
    .bg { fill: #0f1f24; }
    .w4 { fill: #0f2c33; opacity: .85; }
    .w3 { fill: #12393f; opacity: .8; }
    .w2 { fill: #17505a; opacity: .62; }
    .w1 { fill: #1e6670; opacity: .52; }
    .line { stroke: #7fdcde; stroke-width: 1.5; opacity: .35; }
    .gl { fill: #d9fbff; }
    .f0 { stop-color: #3c9096; stop-opacity: .5; } .f1 { stop-color: #3c9096; stop-opacity: 0; }
    .e0 { stop-color: #9fe8e6; stop-opacity: .16; } .e1 { stop-color: #9fe8e6; stop-opacity: 0; }
    .bub { stroke: #7fd6dc; stroke-width: 1.3; opacity: .7; }
    .sea { display: inline; }
  }
  .r1 { animation: roll 40s linear infinite; }
  .r2 { animation: roll 56s linear infinite reverse; }
  .r3 { animation: roll 72s linear infinite; }
  .r4 { animation: roll 96s linear infinite reverse; }
  @keyframes roll { from { transform: translateX(0); } to { transform: translateX(-1600px); } }
  .heave { animation: heave 14s ease-in-out infinite alternate; }
  @keyframes heave { from { transform: translateY(0); } to { transform: translateY(12px); } }
  .gl { opacity: 0; animation: glint ease-in-out infinite; }
  @keyframes glint { 0%, 78% { opacity: 0; } 86% { opacity: .9; } 100% { opacity: 0; } }
  .shaft { fill: url(#fall); animation: shaft ease-in-out infinite alternate; }
  @keyframes shaft { from { opacity: .25; } to { opacity: 1; } }
  .glare { transform-box: fill-box; transform-origin: center; animation: glare 20s ease-in-out infinite alternate; }
  @keyframes glare { from { transform: scale(.9); } to { transform: scale(1.1); } }
  ${TWINKLE}
  .spark { animation: spark 30s ease-in-out infinite alternate; }
  @keyframes spark { from { transform: translateY(0); } to { transform: translateY(-40px); } }
  .rise { opacity: 0; animation: rise 38s linear infinite; animation-delay: 7s; }
  @keyframes rise { 0% { opacity: 0; } 1% { opacity: 1; } 30% { opacity: 1; } 31%, 100% { opacity: 0; } }
  .bub { animation: bub 11s ease-in infinite; }
  @keyframes bub { 0% { transform: translate(0,0); opacity: 0; } 10% { opacity: .8; } 100% { transform: translate(14px,-560px); opacity: 0; } }
  ${CALM}
</style>
<rect class="bg" width="1600" height="1000"/>
<g mask="url(#quiet)"><g filter="url(#beam)">${shafts()}</g></g>
<g class="sea"><g class="spark">${starField({ seed: 47, count: 70, y0: 360, y1: 940, quiet: 1, twinkle: 0.6, bright: 0.05, tints: ['#7fe6e0', '#a8f0ff'], oMin: 0.2, oMax: 0.55 })}</g></g>
<g class="heave">
  <g class="r4"><path class="w4" d="${wave(310, 30)}"/></g>
  <g class="r3"><path class="w3" d="${wave(250, 46)}"/><path class="line" d="${crest(250, 46)}" style="opacity:.3"/></g>
  <g class="r2"><path class="w2" d="${wave(190, 40)}"/><path class="line" d="${crest(190, 40)}"/></g>
  <g class="r1"><path class="w1" d="${wave(130, 34)}"/><path class="line" d="${crest(130, 34)}"/></g>
</g>
<circle class="glare" cx="1320" cy="90" r="420" fill="url(#glare)"/>
<g>${glints()}</g>
<g class="rise"><g transform="translate(150 900)">${bubbles()}</g></g>
</svg>`

// ── stars: a deep night with the Milky Way across the upper right ──
// A band of glow and a dense dusting of faint stars, split by a dark lane of
// dust, over a field of brighter stars, a few with a faint cross. A shooting
// star falls the other way from aurora's, and now and then a satellite creeps
// across the top. By day the band is a pale wash and the stars are few.
function milkyWay(): string {
  const rand = seeded(71)
  const out: string[] = []
  // Along the line from (560,-60) to (1700,560), spread to either side.
  const [ax, ay, bx, by] = [560, -60, 1700, 560]
  const len = Math.hypot(bx - ax, by - ay)
  const [nx, ny] = [-(by - ay) / len, (bx - ax) / len]

  for (let i = 0; i < 420; i++) {
    const t = rand()
    const g = Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand())
    const x = ax + (bx - ax) * t + nx * g * 70
    const y = ay + (by - ay) * t + ny * g * 70
    const r = (0.35 + rand() * 0.5).toFixed(2)
    const o = (0.3 + rand() * 0.45).toFixed(2)
    out.push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}" opacity="${o}"/>`)
  }

  return out.join('')
}

const STARS_SVG = `${OPEN}
<defs>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="60"/></filter>
  <filter id="lane" x="-20%" y="-100%" width="140%" height="300%">
    <feTurbulence type="fractalNoise" baseFrequency=".012 .05" numOctaves="3" seed="9"/>
    <feDisplacementMap in="SourceGraphic" scale="70"/><feGaussianBlur stdDeviation="9"/>
  </filter>
  <linearGradient id="trail" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="160" y2="-50">
    <stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>
  ${quietMask('quiet', 0.35)}
</defs>
<style>
  .bg { fill: #eceef6; }
  .band { fill: #b3aaec; opacity: .6; }
  .core { fill: #ffffff; opacity: .7; }
  .dust { fill: #eceef6; opacity: .6; }
  .night, .sky { display: none; }
  .day { display: inline; }
  @media (prefers-color-scheme: dark) {
    .bg { fill: #0e1020; }
    .band { fill: #3a3888; opacity: .55; }
    .core { fill: #9a90d8; opacity: .28; }
    .dust { fill: #0e1020; opacity: .6; }
    .night, .sky { display: inline; }
    .day { display: none; }
  }
  .mw { fill: #e8ebff; }
  .breathe { animation: breathe 40s ease-in-out infinite alternate; }
  @keyframes breathe { from { opacity: .8; } to { opacity: 1; } }
  ${TWINKLE}
  .meteor { opacity: 0; animation: meteor 33s linear infinite; animation-delay: 12s; }
  @keyframes meteor {
    0% { transform: translate(1380px,60px); opacity: 0; }
    1% { opacity: .9; }
    4.5% { transform: translate(830px,230px); opacity: 0; }
    100% { transform: translate(830px,230px); opacity: 0; }
  }
  .sat { opacity: 0; animation: sat 150s linear infinite; animation-delay: 30s; }
  @keyframes sat {
    0% { transform: translate(-40px,120px); opacity: 0; }
    1% { opacity: .7; }
    45% { transform: translate(1640px,50px); opacity: .7; }
    46%, 100% { transform: translate(1640px,50px); opacity: 0; }
  }
  ${CALM}
</style>
<rect class="bg" width="1600" height="1000"/>
<g mask="url(#quiet)" class="breathe">
  <g filter="url(#soft)">
    <ellipse class="band" cx="1130" cy="250" rx="760" ry="130" transform="rotate(28.5 1130 250)"/>
    <ellipse class="core" cx="1180" cy="276" rx="440" ry="60" transform="rotate(28.5 1180 276)"/>
  </g>
  <g class="night mw">${milkyWay()}</g>
  <ellipse class="dust" cx="1150" cy="262" rx="560" ry="20" transform="rotate(28.5 1150 262)" filter="url(#lane)"/>
</g>
<g class="sky">${starField({ seed: 7, count: 190, lean: 1.2, quiet: 0.75, twinkle: 0.4, bright: 0.07, spikes: true, tints: ['#ffffff', '#ffffff', '#cfe0ff', '#fff0d4'], oMin: 0.25, oMax: 0.8 })}</g>
<g class="day">${starField({ seed: 8, count: 140, quiet: 0.8, twinkle: 0.3, bright: 0, tints: ['#5d60a0', '#7a5fb0'], rMin: 0.8, rMax: 1.7, oMin: 0.25, oMax: 0.6 })}</g>
<g class="sky">
  <g class="meteor"><line x1="0" y1="0" x2="160" y2="-50" stroke="url(#trail)" stroke-width="1.6" stroke-linecap="round"/></g>
  <g class="sat"><circle r="1.3" fill="#e8ecff"/></g>
</g>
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
    'A low sun sinking behind thin pink cloud, the first stars coming out',
    DUSK_SVG,
    { accent: '#b4572e', danger: '#b8323f', success: '#4f7d3a', warning: '#a8700f', pro: '#7a4f94' },
    { 'surface-0': '#efe4dc', 'surface-1': '#f5ece6', 'surface-2': '#fbf6f2', 'surface-3': '#fbf6f2', 'text-primary': '#241a1c', 'text-secondary': '#4d3d3f', 'text-muted': '#665557' },
    { 'surface-0': '#16101c', 'surface-1': '#1e1624', 'surface-2': '#251c2c', 'surface-3': '#2a2132', 'text-primary': '#f4e9e6', 'text-secondary': '#d6c6c4', 'text-muted': '#ad9d9f' },
    { 0: '#ffd8c8' },
  ),
  scene(
    'tide',
    'Tide',
    'Slow swells rolling along the top edge, light glinting and falling through the water',
    TIDE_SVG,
    { accent: '#1d7f8c', danger: '#bf3f45', success: '#2f8a5a', warning: '#a9741a', pro: '#5f5aa8' },
    { 'surface-0': '#e3eeee', 'surface-1': '#ecf4f4', 'surface-2': '#f6fafa', 'surface-3': '#f6fafa', 'text-primary': '#0f1e21', 'text-secondary': '#33474b', 'text-muted': '#4e6367' },
    { 'surface-0': '#0a171b', 'surface-1': '#0f1f24', 'surface-2': '#13262c', 'surface-3': '#172c32', 'text-primary': '#e5f2f2', 'text-secondary': '#bfd3d4', 'text-muted': '#93aaac' },
    { 0: '#c4f2f0' },
  ),
  scene(
    'stars',
    'Stars',
    'A deep night with the Milky Way across the upper sky and twinkling stars',
    STARS_SVG,
    { accent: '#5161c8', danger: '#c0434f', success: '#2f8a5a', warning: '#a9741a', pro: '#7b52b8' },
    { 'surface-0': '#e4e5f0', 'surface-1': '#eceef6', 'surface-2': '#f6f6fb', 'surface-3': '#f6f6fb', 'text-primary': '#15162a', 'text-secondary': '#3c3e58', 'text-muted': '#575974' },
    { 'surface-0': '#080a16', 'surface-1': '#0e1020', 'surface-2': '#131528', 'surface-3': '#181a2f', 'text-primary': '#eceefa', 'text-secondary': '#c6c8de', 'text-muted': '#9b9db8' },
    { 0: '#d6d9ff' },
  ),
]

export const SCENES: readonly Scene[] = [...BASE_SCENES, ...EPIC_SCENES]

export const DEFAULT_SCENE = 'aurora'

export function findScene(name: string): Scene | undefined {
  return SCENES.find(one => one.name === name)
}
