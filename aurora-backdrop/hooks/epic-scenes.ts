import { CALM, OPEN, TWINKLE, quietMask, scene, seeded, starField } from './scene-kit'
import type { Scene } from './scene-kit'

// Scenes with a subject of their own: a forest, a painting, a nebula, a pixel
// night. Built the way aurora is: the ground is the prompt panel's own color
// (surface-1) so there is no glass, the subject keeps to the upper sky and the
// sides, the middle column stays quiet, and one rare event is hidden between
// its passes so a still scene never leaves it stranded.

// ── blizzard: a pine forest in a snowstorm ──
// Layered firs at both edges with snow on their tiers, snow falling in three
// depths that thins toward the middle, mist at the roots, and a cold moon
// behind the trees at night. Now and then a gust sweeps across.
function pine(x: number, top: number, w: number, rand: () => number): string {
  const tiers = 8
  const h = 1040 - top
  const step = (h * 0.92) / tiers
  const left: string[] = []
  const right: string[] = []
  let snow = ''

  for (let t = 0; t < tiers; t++) {
    const bottom = top + step * (t + 1.15)
    const half = (w / 2) * (0.16 + (0.84 * (t + 1)) / tiers) * (0.88 + rand() * 0.24)
    const inner = half * 0.58
    const droop = 4 + rand() * 6
    left.push(`${(x - half).toFixed(0)} ${(bottom + droop).toFixed(0)}`, `${(x - inner).toFixed(0)} ${(bottom - step * 0.25).toFixed(0)}`)
    right.push(`${(x + half).toFixed(0)} ${(bottom + droop * 0.8).toFixed(0)}`, `${(x + inner).toFixed(0)} ${(bottom - step * 0.25).toFixed(0)}`)
    const reach = (half - inner) * 0.7
    snow += `M${(x - half + 5).toFixed(0)} ${(bottom + droop - 3).toFixed(0)} l${reach.toFixed(0)} -${(step * 0.12).toFixed(0)}`
    snow += `M${(x + half - 5).toFixed(0)} ${(bottom + droop * 0.8 - 3).toFixed(0)} l-${reach.toFixed(0)} -${(step * 0.12).toFixed(0)}`
  }
  const outline = `M${x.toFixed(0)} ${top.toFixed(0)} L${left.join(' L')} L${x.toFixed(0)} 1040 L${right.reverse().join(' L')} Z`

  return `<path class="body" d="${outline}"/><path class="cap" d="${snow}"/>`
}

function forest(seed: number, spots: readonly number[], topMin: number, topMax: number, wMin: number, wMax: number): string {
  const rand = seeded(seed)

  return spots.map(x => pine(x, topMin + rand() * (topMax - topMin), wMin + rand() * (wMax - wMin), rand)).join('')
}

function flakes(start: number, tile: number, count: number, rMin: number, rMax: number): string {
  const rand = seeded(start)
  let out = ''

  for (let i = 0; i < count; i++) {
    out += `<circle cx="${(rand() * tile).toFixed(0)}" cy="${(rand() * tile).toFixed(0)}" r="${(rMin + rand() * (rMax - rMin)).toFixed(1)}"/>`
  }

  return out
}

const BLIZZARD_SVG = `${OPEN}
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="k0"/><stop offset=".75" class="k1"/></linearGradient>
  <radialGradient id="flake"><stop offset="0" class="fl0"/><stop offset="1" class="fl1"/></radialGradient>
  <pattern id="snowFar" width="180" height="180" patternUnits="userSpaceOnUse"><g class="sf">${flakes(3, 180, 18, 0.6, 1.3)}</g></pattern>
  <pattern id="snowMid" width="260" height="260" patternUnits="userSpaceOnUse"><g class="sm">${flakes(9, 260, 12, 1.2, 2.2)}</g></pattern>
  <pattern id="snowNear" width="420" height="420" patternUnits="userSpaceOnUse"><g fill="url(#flake)">${flakes(17, 420, 6, 3, 6)}</g></pattern>
  <radialGradient id="halo"><stop offset="0" class="h0"/><stop offset="1" class="h1"/></radialGradient>
  <radialGradient id="moon"><stop offset=".8" class="o0"/><stop offset="1" class="o1"/></radialGradient>
  <radialGradient id="mist"><stop offset="0" class="m0"/><stop offset=".55" class="m1"/><stop offset="1" class="m2"/></radialGradient>
  <radialGradient id="veil"><stop offset="0" class="v0"/><stop offset="1" class="v1"/></radialGradient>
  ${quietMask('quiet', 0.3)}
</defs>
<style>
  .k0 { stop-color: #b8c4cf; } .k1 { stop-color: #ebeff2; }
  .o0 { stop-color: #ffffff; stop-opacity: .75; } .o1 { stop-color: #ffffff; stop-opacity: 0; }
  .h0 { stop-color: #ffffff; stop-opacity: .55; } .h1 { stop-color: #ffffff; stop-opacity: 0; }
  .far .body { fill: #a3b1bd; opacity: .55; } .far .cap { stroke: #f4f7f9; opacity: .75; }
  .near .body { fill: #5f707e; opacity: .8; } .near .cap { stroke: #ffffff; opacity: .9; }
  .cap { fill: none; stroke-width: 4.5; stroke-linecap: round; } .far .cap { stroke-width: 3; }
  .m0 { stop-color: #ffffff; stop-opacity: .6; } .m1 { stop-color: #ffffff; stop-opacity: .3; } .m2 { stop-color: #ffffff; stop-opacity: 0; }
  .sf { fill: #9fb0bf; opacity: .7; } .sm { fill: #ffffff; opacity: .95; }
  .fl0 { stop-color: #ffffff; stop-opacity: .95; } .fl1 { stop-color: #ffffff; stop-opacity: 0; }
  .v0 { stop-color: #ffffff; stop-opacity: .55; } .v1 { stop-color: #ffffff; stop-opacity: 0; }
  @media (prefers-color-scheme: dark) {
    .k0 { stop-color: #070b0f; } .k1 { stop-color: #131a1f; }
    .o0 { stop-color: #dfe9f0; stop-opacity: .55; } .o1 { stop-color: #dfe9f0; stop-opacity: 0; }
    .h0 { stop-color: #8fa6b8; stop-opacity: .26; } .h1 { stop-color: #8fa6b8; stop-opacity: 0; }
    .far .body { fill: #1b252d; opacity: .95; } .far .cap { stroke: #4d5f6c; opacity: .5; }
    .near .body { fill: #05080a; opacity: .95; } .near .cap { stroke: #7f94a4; opacity: .45; }
    .m0 { stop-color: #8fa2b2; stop-opacity: .15; } .m1 { stop-color: #8fa2b2; stop-opacity: .07; } .m2 { stop-color: #8fa2b2; stop-opacity: 0; }
    .sf { fill: #b8c6d2; opacity: .45; } .sm { fill: #e8f0f6; opacity: .7; }
    .fl0 { stop-color: #f2f6fa; stop-opacity: .7; } .fl1 { stop-color: #f2f6fa; stop-opacity: 0; }
    .v0 { stop-color: #c9d6e0; stop-opacity: .12; } .v1 { stop-color: #c9d6e0; stop-opacity: 0; }
  }
  .fallFar { animation: fallFar 12s linear infinite; }
  .fallMid { animation: fallMid 8s linear infinite; }
  .fallNear { animation: fallNear 5s linear infinite; }
  @keyframes fallFar { from { transform: translate(0,0); } to { transform: translate(-180px,180px); } }
  @keyframes fallMid { from { transform: translate(0,0); } to { transform: translate(-260px,260px); } }
  @keyframes fallNear { from { transform: translate(0,0); } to { transform: translate(-420px,420px); } }
  .sway { animation: sway 11s ease-in-out infinite alternate; }
  @keyframes sway { from { transform: translateX(-40px); } to { transform: translateX(40px); } }
  .roll { transform-box: fill-box; transform-origin: center; animation: roll 30s ease-in-out infinite alternate; }
  @keyframes roll { from { transform: translateX(-120px); } to { transform: translateX(120px); } }
  .glowing { transform-box: fill-box; transform-origin: center; animation: glowing 18s ease-in-out infinite alternate; }
  @keyframes glowing { from { opacity: .7; transform: scale(.95); } to { opacity: 1; transform: scale(1.05); } }
  .gust { opacity: 0; animation: gust 40s ease-in-out infinite; animation-delay: 8s; }
  @keyframes gust {
    0% { transform: translate(1900px,0); opacity: 0; }
    2% { opacity: 1; }
    14% { transform: translate(-900px,40px); opacity: 1; }
    15%, 100% { transform: translate(-900px,40px); opacity: 0; }
  }
  ${CALM}
</style>
<rect width="1600" height="1000" fill="url(#sky)"/>
<circle class="glowing" cx="330" cy="150" r="300" fill="url(#halo)"/>
<circle cx="330" cy="150" r="44" fill="url(#moon)"/>
<g class="far">${forest(5, [190, 300, 420, 1180, 1300, 1420], 260, 420, 120, 180)}</g>
<ellipse class="roll" cx="300" cy="560" rx="520" ry="150" fill="url(#mist)"/>
<ellipse class="roll" cx="1320" cy="600" rx="520" ry="150" fill="url(#mist)" style="animation-direction:alternate-reverse"/>
<g class="near">${forest(11, [-10, 110, 230, 1370, 1490, 1610], 80, 260, 180, 280)}</g>
<ellipse class="roll" cx="200" cy="940" rx="560" ry="200" fill="url(#mist)"/>
<ellipse class="roll" cx="1400" cy="960" rx="580" ry="190" fill="url(#mist)" style="animation-direction:alternate-reverse"/>
<g mask="url(#quiet)"><g class="sway">
  <rect class="fallFar" x="-60" y="-200" width="1720" height="1260" fill="url(#snowFar)"/>
  <rect class="fallMid" x="-60" y="-280" width="1800" height="1340" fill="url(#snowMid)"/>
  <rect class="fallNear" x="-60" y="-440" width="1960" height="1500" fill="url(#snowNear)"/>
</g></g>
<g class="gust"><ellipse cx="0" cy="380" rx="760" ry="110" fill="url(#veil)"/></g>
</svg>`

// ── ink: a sumi-e landscape on rice paper ──
// Ridges of mountains washed in fading ink in the upper right, a red sun
// behind them, mist drifting between the ridges, a pine branch reaching in
// from the left, two birds gliding, and now and then a drop of ink blooming.
function ridge(seed: number, x0: number, x1: number, top: number, depth: number, peaks: number): string {
  const rand = seeded(seed)
  const tops = Array.from({ length: peaks }, () => ({ c: x0 + rand() * (x1 - x0), w: 90 + rand() * 170, h: 0.5 + rand() * 0.5 }))
  const points: string[] = []

  for (let i = 0; i <= 48; i++) {
    const x = x0 + ((x1 - x0) * i) / 48
    let h = 0
    for (const p of tops) {
      h = Math.max(h, p.h * Math.max(0, 1 - Math.abs(x - p.c) / p.w) ** 0.85)
    }
    h += (rand() - 0.5) * 0.05
    h *= Math.sin((Math.PI * i) / 48) ** 0.6
    points.push(`${x.toFixed(0)} ${(top + depth * (1 - h)).toFixed(0)}`)
  }

  return `M${x0} ${top + depth} L${points.join(' L')} L${x1} ${top + depth} Z`
}

function needles(cx: number, cy: number, angle: number, rand: () => number): string {
  let d = ''

  for (let i = 0; i < 9; i++) {
    const a = angle - 1.1 + (2.2 * i) / 8 + (rand() - 0.5) * 0.15
    const len = 24 + rand() * 18
    d += `M${cx.toFixed(0)} ${cy.toFixed(0)} l${(Math.cos(a) * len).toFixed(1)} ${(Math.sin(a) * len).toFixed(1)}`
  }

  return d
}

function branch(): string {
  const rand = seeded(29)
  const tufts: [number, number, number][] = [
    [120, 170, -1.9], [210, 128, -1.7], [300, 104, -1.5], [390, 82, -1.3], [440, 74, -0.6],
    [180, 232, 1.4], [270, 196, -2.4], [350, 150, 1.2], [250, 112, -2.6],
  ]

  return `<path class="ink" d="M-40 250 C 90 210 230 130 450 70 C 462 67 466 78 455 82 C 250 150 110 230 -30 290 Z"/>`
    + `<path class="ink" d="M150 205 C 190 190 230 196 280 196 C 286 197 285 205 278 205 C 230 207 190 206 152 214 Z"/>`
    + `<path class="ink" d="M300 128 C 320 120 345 132 352 150 C 354 156 347 158 344 153 C 336 140 320 134 302 136 Z"/>`
    + `<path class="needle" d="${tufts.map(([x, y, a]) => needles(x, y, a, rand)).join('')}"/>`
}

const INK_SVG = `${OPEN}
<defs>
  <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4"/>
    <feDisplacementMap in="SourceGraphic" scale="14"/>
  </filter>
  <filter id="brush" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="6"/>
    <feDisplacementMap in="SourceGraphic" scale="6"/>
  </filter>
  <filter id="bleed" x="-50%" y="-50%" width="200%" height="200%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="3" seed="8"/><feDisplacementMap in="SourceGraphic" scale="90"/><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .06 0"/></filter>
  <radialGradient id="fog"><stop offset="0" class="m0"/><stop offset=".6" class="m1"/><stop offset="1" class="m2"/></radialGradient>
  <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="i0"/><stop offset=".55" class="i1"/><stop offset="1" class="i2"/></linearGradient>
</defs>
<style>
  .bg { fill: #efece5; }
  .ink { fill: #151515; }
  .needle { fill: none; stroke: #151515; stroke-width: 2.4; stroke-linecap: round; opacity: .85; }
  .i0 { stop-color: #151515; stop-opacity: 1; } .i1 { stop-color: #151515; stop-opacity: .45; } .i2 { stop-color: #151515; stop-opacity: 0; }
  .m0 { stop-color: #efece5; stop-opacity: .92; } .m1 { stop-color: #efece5; stop-opacity: .55; } .m2 { stop-color: #efece5; stop-opacity: 0; }
  .sun { fill: #c23d2e; opacity: .55; }
  .wash { fill: #2a2a2a; fill-opacity: .08; }
  .seal { fill: #b8322a; opacity: .75; } .cut { fill: #efece5; }
  .bird { fill: none; stroke: #151515; stroke-width: 2.6; stroke-linecap: round; opacity: .7; }
  @media (prefers-color-scheme: dark) {
    .bg { fill: #161616; }
    .ink { fill: #d9d5cc; }
    .needle { stroke: #d9d5cc; opacity: .7; }
    .i0 { stop-color: #d9d5cc; } .i1 { stop-color: #d9d5cc; } .i2 { stop-color: #d9d5cc; }
    .m0, .m1, .m2 { stop-color: #161616; }
    .sun { fill: #c7463a; opacity: .5; }
    .wash { fill: #cfcac0; fill-opacity: .07; }
    .seal { fill: #c7463a; opacity: .7; } .cut { fill: #161616; }
    .bird { stroke: #d9d5cc; opacity: .6; }
    .r1 { opacity: .09 !important; } .r2 { opacity: .14 !important; } .r3 { opacity: .2 !important; } .r4 { opacity: .28 !important; }
  }
  .drift1 { animation: drift1 60s ease-in-out infinite alternate; }
  .drift2 { animation: drift2 74s ease-in-out infinite alternate; }
  @keyframes drift1 { from { transform: translateX(-120px); } to { transform: translateX(140px); } }
  @keyframes drift2 { from { transform: translateX(120px); } to { transform: translateX(-140px); } }
  .stroke { animation: breathe 12s ease-in-out infinite alternate; }
  @keyframes breathe { from { opacity: .82; } to { opacity: 1; } }
  .bloom { transform-box: fill-box; transform-origin: center; opacity: 0; animation: bloom 30s ease-in-out infinite; }
  @keyframes bloom { 0% { transform: scale(.4); opacity: 0; } 8% { opacity: 1; } 40% { opacity: .7; } 60%, 100% { transform: scale(1.2); opacity: 0; } }
  .glide { animation: glide 90s linear infinite; }
  @keyframes glide {
    0% { transform: translate(1560px,250px); opacity: 0; }
    4% { opacity: 1; }
    60% { transform: translate(900px,150px); opacity: 1; }
    66%, 100% { transform: translate(840px,140px); opacity: 0; }
  }
  .wing { transform-box: fill-box; transform-origin: center; animation: wing 3.2s ease-in-out infinite alternate; }
  @keyframes wing { from { transform: scaleY(1); } to { transform: scaleY(.55); } }
  ${CALM}
</style>
<rect class="bg" width="1600" height="1000"/>
<rect width="1600" height="1000" filter="url(#grain)"/>
<circle class="sun" cx="1270" cy="125" r="52" filter="url(#rough)"/>
<g filter="url(#rough)">
  <path class="r1" d="${ridge(3, -120, 560, 120, 220, 3)}" fill="url(#fade)" opacity=".12"/>
  <path class="r2" d="${ridge(5, 860, 1720, 60, 260, 4)}" fill="url(#fade)" opacity=".16"/>
</g>
<ellipse class="drift1" cx="1250" cy="300" rx="520" ry="70" fill="url(#fog)"/>
<g filter="url(#rough)"><path class="r3" d="${ridge(7, 980, 1720, 150, 230, 3)}" fill="url(#fade)" opacity=".26"/></g>
<ellipse class="drift2" cx="1300" cy="400" rx="560" ry="74" fill="url(#fog)"/>
<g filter="url(#rough)"><path class="r4" d="${ridge(13, 1150, 1720, 240, 200, 2)}" fill="url(#fade)" opacity=".42"/></g>
<g filter="url(#brush)" class="stroke">${branch()}</g>
<g filter="url(#bleed)">
  <circle class="wash bloom" cx="620" cy="110" r="120"/>
  <circle class="wash bloom" cx="160" cy="820" r="140" style="animation-delay:-15s"/>
</g>
<g class="glide">
  <path class="bird wing" d="M-16 0 Q-8 -8 0 0 Q8 -8 16 0"/>
  <path class="bird wing" d="M30 18 Q36 12 42 18 Q48 12 54 18" style="animation-delay:-1.4s"/>
</g>
<g class="ink">
  <circle cx="1330" cy="880" r="8"/><circle cx="1366" cy="906" r="4"/><circle cx="1302" cy="918" r="3"/><circle cx="1410" cy="862" r="2.5"/>
</g>
<g filter="url(#rough)">
  <rect class="seal" x="1488" y="540" width="44" height="44" rx="5"/>
  <rect class="cut" x="1498" y="550" width="4" height="24"/><rect class="cut" x="1508" y="550" width="16" height="4"/><rect class="cut" x="1508" y="562" width="12" height="3"/><rect class="cut" x="1514" y="570" width="4" height="8"/>
</g>
</svg>`

// ── nebula: a cloud of glowing gas in the upper right ──
// Soft lobes of violet, magenta and teal around a warm heart, wisps of gas
// pulled into filaments, a dark lane of dust across it, young stars with a
// faint cross inside, and a smaller cloud to the upper left. Now and then the
// brightest star sends out a ring of light.
function youngStar(x: number, y: number, size: number, delay: number): string {
  const s = size * 9

  return `<g class="young" style="animation-delay:-${delay}s">`
    + `<circle cx="${x}" cy="${y}" r="${size * 4}" class="yh"/>`
    + `<path d="M${x - s} ${y}H${x + s}M${x} ${y - s}V${y + s}" class="ys"/>`
    + `<circle cx="${x}" cy="${y}" r="${size}" class="yc"/></g>`
}

const NEBULA_SVG = `${OPEN}
<defs>
  <radialGradient id="gv"><stop offset="0" class="vio"/><stop offset=".5" class="vio" stop-opacity=".55"/><stop offset="1" class="vio" stop-opacity="0"/></radialGradient>
  <radialGradient id="gm"><stop offset="0" class="mag"/><stop offset=".5" class="mag" stop-opacity=".55"/><stop offset="1" class="mag" stop-opacity="0"/></radialGradient>
  <radialGradient id="gt"><stop offset="0" class="teal"/><stop offset=".5" class="teal" stop-opacity=".55"/><stop offset="1" class="teal" stop-opacity="0"/></radialGradient>
  <radialGradient id="gh"><stop offset="0" class="heart"/><stop offset=".5" class="heart" stop-opacity=".5"/><stop offset="1" class="heart" stop-opacity="0"/></radialGradient>
  <filter id="wisp" x="-30%" y="-60%" width="160%" height="220%">
    <feTurbulence type="fractalNoise" baseFrequency=".008 .02" numOctaves="2" seed="7"/>
    <feDisplacementMap in="SourceGraphic" scale="100" xChannelSelector="R" yChannelSelector="G"/>
    <feGaussianBlur stdDeviation="13"/>
  </filter>
  <filter id="lane" x="-30%" y="-100%" width="160%" height="300%">
    <feTurbulence type="fractalNoise" baseFrequency=".01 .04" numOctaves="2" seed="12"/>
    <feDisplacementMap in="SourceGraphic" scale="50"/><feGaussianBlur stdDeviation="14"/>
  </filter>
</defs>
<style>
  .bg { fill: #efeef8; }
  .vio { stop-color: #bba8f0; } .mag { stop-color: #f0aad6; } .teal { stop-color: #a2dde6; } .heart { stop-color: #ffdca0; }
  .lobe { opacity: .62; } .lobe.h { opacity: .75; }
  .wp { fill: none; stroke: #d79ee0; stroke-width: 44; opacity: .4; } .wc { fill: none; stroke: #9fd4e6; stroke-width: 36; opacity: .35; }
  .dust { fill: #efeef8; opacity: .45; }
  .yh { fill: #b9a2f0; opacity: .25; } .ys { stroke: #8a6ce0; stroke-width: .8; opacity: .45; } .yc { fill: #ffffff; }
  .ring { fill: none; stroke: #9a7cf0; stroke-width: 2; }
  .night { display: none; } .day { display: inline; }
  @media (prefers-color-scheme: dark) {
    .bg { fill: #121022; }
    .vio { stop-color: #5333a0; } .mag { stop-color: #9a3282; } .teal { stop-color: #1f7a8c; } .heart { stop-color: #d08f52; }
    .lobe { opacity: .62; } .lobe.h { opacity: .5; }
    .wp { stroke: #e07ad0; opacity: .3; } .wc { stroke: #5ad0e0; opacity: .24; }
    .dust { fill: #121022; opacity: .5; }
    .yh { fill: #f0e6ff; opacity: .12; } .ys { stroke: #f0e6ff; opacity: .4; } .yc { fill: #ffffff; }
    .ring { stroke: #e6d6ff; }
    .night { display: inline; } .day { display: none; }
  }
  .blob { transform-box: fill-box; transform-origin: center; }
  .lobe.v { animation: driftA 52s ease-in-out infinite alternate; }
  .lobe.m { animation: driftB 60s ease-in-out infinite alternate; }
  .lobe.t { animation: driftC 46s ease-in-out infinite alternate; }
  .lobe.h { animation: heart 16s ease-in-out infinite alternate; }
  @keyframes driftA { from { transform: translate(0,0) scale(1); } to { transform: translate(-80px,30px) scale(1.08); } }
  @keyframes driftB { from { transform: translate(0,0) scale(1.05); } to { transform: translate(70px,-40px) scale(.94); } }
  @keyframes driftC { from { transform: translate(0,0) scale(.95); } to { transform: translate(-60px,50px) scale(1.1); } }
  @keyframes heart { from { transform: scale(.92); } to { transform: scale(1.08); } }
  .young { animation: young 9s ease-in-out infinite alternate; }
  @keyframes young { from { opacity: .7; } to { opacity: 1; } }
  ${TWINKLE}
  .ring { transform-box: fill-box; transform-origin: center; opacity: 0; animation: echo 42s ease-out infinite; animation-delay: 10s; }
  @keyframes echo { 0% { transform: scale(.1); opacity: 0; } 1% { opacity: .55; } 22% { transform: scale(3.2); opacity: 0; } 100% { transform: scale(3.2); opacity: 0; } }
  ${CALM}
</style>
<rect class="bg" width="1600" height="1000"/>
<g class="night">${starField({ seed: 61, count: 170, lean: 1.2, quiet: 0.75, twinkle: 0.35, bright: 0.05, spikes: true, tints: ['#ffffff', '#e6dcff', '#cfe6ff'], oMin: 0.2, oMax: 0.75 })}</g>
<g class="day">${starField({ seed: 62, count: 70, quiet: 0.8, twinkle: 0.2, bright: 0, tints: ['#6b5fb5'], rMin: 0.6, rMax: 1.2, oMin: 0.15, oMax: 0.35 })}</g>
<g>
  <ellipse class="blob lobe v" cx="1310" cy="230" rx="560" ry="360" fill="url(#gv)"/>
  <ellipse class="blob lobe m" cx="1140" cy="330" rx="400" ry="250" fill="url(#gm)"/>
  <ellipse class="blob lobe t" cx="1460" cy="130" rx="380" ry="240" fill="url(#gt)"/>
  <ellipse class="blob lobe t" cx="240" cy="170" rx="420" ry="260" fill="url(#gt)" style="animation-direction:alternate-reverse"/>
  <ellipse class="blob lobe v" cx="140" cy="300" rx="320" ry="200" fill="url(#gv)" style="animation-direction:alternate-reverse"/>
  <ellipse class="blob lobe h" cx="1290" cy="260" rx="230" ry="160" fill="url(#gh)"/>
  <g filter="url(#wisp)">
    <path class="wp" d="M960 390 Q1210 190 1580 300"/>
    <path class="wc" d="M1060 140 Q1300 300 1620 180"/>
    <path class="wp" d="M1180 470 Q1360 360 1560 430"/>
    <path class="wc" d="M120 220 Q260 120 420 190"/>
  </g>
  <path class="dust" d="M990 330 Q1210 250 1500 330 Q1210 292 990 362 Z" filter="url(#lane)"/>
</g>
${youngStar(1290, 250, 2.4, 0)}${youngStar(1395, 188, 1.6, 3)}${youngStar(1180, 302, 1.4, 5)}${youngStar(1515, 262, 1.5, 2)}${youngStar(1070, 182, 1.2, 7)}${youngStar(262, 168, 1.3, 4)}
<circle class="ring" cx="1290" cy="250" r="60"/>
</svg>`

// ── pixel: a pixel night with a small ghost drifting through ──
// Everything sits on an 8px grid and moves in whole steps: a crescent moon
// with a dithered glow, chunky clouds, stars that blink, and the ghost with
// its striped trail. By day a pixel sun takes the moon's place, and the
// event is a pixel bird; by night it is a shooting star.
const PX = 8

function cells(rows: readonly string[], px: number, on: string): string {
  let out = ''

  rows.forEach((row, y) => {
    ;[...row].forEach((cell, x) => {
      if (cell === on) {
        out += `<rect x="${x * px}" y="${y * px}" width="${px}" height="${px}"/>`
      }
    })
  })

  return out
}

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

// A disc of cells, less a second disc for a crescent, and two dithered rings of glow.
function orb(r: number, bite: number): { body: string; glow: string; faint: string } {
  let body = ''
  let glow = ''
  let faint = ''

  for (let y = -r - 6; y <= r + 6; y++) {
    for (let x = -r - 6; x <= r + 6; x++) {
      const d = Math.hypot(x, y)
      const cell = `<rect x="${x * PX}" y="${y * PX}" width="${PX}" height="${PX}"/>`
      if (d <= r && (bite === 0 || Math.hypot(x - bite, y - bite / 2) > r)) {
        body += cell
      } else if (d > r + 0.5 && d <= r + 3 && (x + y) % 2 === 0) {
        glow += cell
      } else if (d > r + 3 && d <= r + 6 && (x + 2 * y) % 4 === 0) {
        faint += cell
      }
    }
  }

  return { body, glow, faint }
}

const CLOUD = [
  '......XXXX..........',
  '....XXXXXXXX..XXX...',
  '..XXXXXXXXXXXXXXXXX.',
  'XXXXXXXXXXXXXXXXXXXX',
  'SSSSSSSSSSSSSSSSSSSS',
]

function pixelStars(): string {
  const rand = seeded(13)
  let out = ''

  for (let i = 0; i < 80; i++) {
    const x = Math.round((rand() * 1600) / PX) * PX
    const y = Math.round((rand() * 1000) / PX) * PX
    if (x > 440 && x < 1160 && y > 200 && y < 860 && rand() < 0.85) {
      continue
    }
    const big = rand() < 0.12
    const delay = `animation-delay:-${(rand() * 4).toFixed(1)}s`
    out += big
      ? `<g class="ps" style="${delay}"><rect x="${x}" y="${y - 4}" width="4" height="12"/><rect x="${x - 4}" y="${y}" width="12" height="4"/></g>`
      : `<rect class="ps" x="${x}" y="${y}" width="4" height="4" style="${delay}"/>`
  }

  return out
}

const BIRD_UP = ['X.....X', '.X...X.', '..XXX..']
const BIRD_DOWN = ['..XXX..', '.X...X.', 'X.....X']

const MOON = orb(7, 4)
const SUN = orb(6, 0)

const PIXEL_SVG = `${OPEN}
<defs>
  <filter id="outline" x="-20%" y="-20%" width="140%" height="140%">
    <feMorphology in="SourceAlpha" operator="dilate" radius="4" result="fat"/>
    <feFlood class="edge"/><feComposite in2="fat" operator="in" result="line"/>
    <feMerge><feMergeNode in="line"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
</defs>
<style>
  svg { shape-rendering: crispEdges; }
  .bg { fill: #f2f0e9; }
  .gbody { fill: #ffffff; } .geyes { fill: #141414; }
  .edge { flood-color: #1a1a1a; }
  .sun .b { fill: #f6c85f; } .sun .g { fill: #f39237; opacity: .35; } .sun .f { fill: #f39237; opacity: .18; }
  .cl { fill: #ffffff; } .cs { fill: #d6d9e4; }
  .bird { fill: #3a3a4a; }
  .night { display: none; } .day { display: inline; }
  @media (prefers-color-scheme: dark) {
    .bg { fill: #0d0d0d; }
    .gbody { fill: #ffffff; } .geyes { fill: #0d0d0d; }
    .edge { flood-color: #0d0d0d; }
    .moon .b { fill: #f4ecc8; } .moon .g { fill: #f4ecc8; opacity: .18; } .moon .f { fill: #f4ecc8; opacity: .08; }
    .cl { fill: #2c2f44; } .cs { fill: #1e2030; }
    .ps { fill: #ffffff; opacity: .7; }
    .comet rect { fill: #ffffff; }
    .night { display: inline; } .day { display: none; }
  }
  .bob { animation: bob 1.4s steps(1) infinite; }
  @keyframes bob { 0% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
  .float { animation: float 26s steps(13) infinite alternate; }
  @keyframes float { from { transform: translate(0,0); } to { transform: translate(-104px,48px); } }
  .tr { animation: flick .7s steps(1) infinite; }
  @keyframes flick { 0% { opacity: 1; } 50% { opacity: .75; } }
  .ps { animation: tw 2.4s steps(1) infinite; }
  @keyframes tw { 0% { opacity: .15; } 50% { opacity: .8; } }
  .ray { animation: ray 3s steps(1) infinite; }
  @keyframes ray { 0% { opacity: 1; } 50% { opacity: .25; } }
  .c1 { animation: cloud1 48s steps(24) infinite alternate; }
  .c2 { animation: cloud2 64s steps(20) infinite alternate; }
  @keyframes cloud1 { from { transform: translateX(0); } to { transform: translateX(-192px); } }
  @keyframes cloud2 { from { transform: translateX(0); } to { transform: translateX(160px); } }
  .comet { opacity: 0; animation: comet 30s steps(60) infinite; animation-delay: 6s; }
  @keyframes comet {
    0% { transform: translate(1520px,40px); opacity: 0; }
    0.5% { opacity: 1; }
    8% { transform: translate(720px,240px); opacity: 1; }
    8.5%, 100% { transform: translate(720px,240px); opacity: 0; }
  }
  .flight { opacity: 0; animation: flight 44s steps(180) infinite; animation-delay: 5s; }
  @keyframes flight {
    0% { transform: translate(-80px,232px); opacity: 0; }
    1% { opacity: 1; }
    40% { transform: translate(1680px,168px); opacity: 1; }
    41%, 100% { transform: translate(1680px,168px); opacity: 0; }
  }
  .up { animation: up .5s steps(1) infinite; } .down { animation: up .5s steps(1) infinite reverse; }
  @keyframes up { 0% { opacity: 1; } 50% { opacity: 0; } }
  ${CALM}
</style>
<rect class="bg" width="1600" height="1000"/>
<g class="night">${pixelStars()}</g>
<g class="night moon" transform="translate(216 128)"><g class="f">${MOON.faint}</g><g class="g">${MOON.glow}</g><g class="b">${MOON.body}</g></g>
<g class="day sun" transform="translate(216 128)">
  <g class="f ray">${SUN.faint}</g><g class="g">${SUN.glow}</g><g class="b">${SUN.body}</g>
</g>
<g class="c1"><g transform="translate(960 40)"><g class="cl">${cells(CLOUD, PX * 2, 'X')}</g><g class="cs">${cells(CLOUD, PX * 2, 'S')}</g></g></g>
<g class="c2"><g transform="translate(64 296)"><g class="cl">${cells(CLOUD.slice(1), PX * 2, 'X')}</g><g class="cs">${cells(CLOUD.slice(1), PX * 2, 'S')}</g></g></g>
<g class="c1" style="animation-duration:72s"><g transform="translate(1280 360)"><g class="cl">${cells(CLOUD.slice(2), PX * 2, 'X')}</g><g class="cs">${cells(CLOUD.slice(2), PX * 2, 'S')}</g></g></g>
<g class="float"><g transform="translate(1288 144)"><g class="bob">
  <g class="tr">${trail(14)}</g>
  <g filter="url(#outline)"><g class="gbody">${cells(GHOST, 14, 'X')}</g><g class="geyes">${cells(GHOST, 14, 'O')}</g></g>
</g></g></g>
<g class="night"><g class="comet">
  <rect x="0" y="0" width="8" height="8"/><rect x="8" y="-4" width="8" height="4" opacity=".7"/><rect x="16" y="-8" width="8" height="4" opacity=".45"/><rect x="24" y="-12" width="8" height="4" opacity=".25"/><rect x="32" y="-16" width="8" height="4" opacity=".12"/>
</g></g>
<g class="day"><g class="flight"><g class="bird">
  <g class="up">${cells(BIRD_UP, 4, 'X')}</g><g class="down">${cells(BIRD_DOWN, 4, 'X')}</g>
</g></g></g>
</svg>`

export const EPIC_SCENES: readonly Scene[] = [
  scene(
    'blizzard',
    'Blizzard',
    'A pine forest in a snowstorm, snow on the branches and mist at the roots',
    BLIZZARD_SVG,
    { accent: '#3b7bbf', danger: '#c0434f', success: '#2f8a5a', warning: '#a9741a', pro: '#6b5fb0' },
    { 'surface-0': '#e3e8ec', 'surface-1': '#ebeff2', 'surface-2': '#f5f7f9', 'surface-3': '#f5f7f9', 'text-primary': '#12181e', 'text-secondary': '#36424d', 'text-muted': '#52606c' },
    { 'surface-0': '#0d1216', 'surface-1': '#131a1f', 'surface-2': '#182027', 'surface-3': '#1d262e', 'text-primary': '#e9eef2', 'text-secondary': '#c3ccd3', 'text-muted': '#97a3ad' },
    { 0: '#d6e6f2' },
  ),
  scene(
    'ink',
    'Ink',
    'Misty mountains, a red sun and a pine branch painted in ink on rice paper',
    INK_SVG,
    { accent: '#3a4a7a', danger: '#b8322a', success: '#4a7a3a', warning: '#a8761a', pro: '#6a4a8a' },
    { 'surface-0': '#e8e5dc', 'surface-1': '#efece5', 'surface-2': '#f7f5f0', 'surface-3': '#f7f5f0', 'text-primary': '#141414', 'text-secondary': '#3a3a38', 'text-muted': '#5a5954' },
    { 'surface-0': '#0f0f0f', 'surface-1': '#161616', 'surface-2': '#1c1c1b', 'surface-3': '#222221', 'text-primary': '#efede8', 'text-secondary': '#cbc8c0', 'text-muted': '#a09d96' },
    { 0: '#efe6d8' },
  ),
  scene(
    'nebula',
    'Nebula',
    'A glowing cloud of gas with young stars and a lane of dust',
    NEBULA_SVG,
    { accent: '#7b5cff', danger: '#d0405a', success: '#2f9a7a', warning: '#b8861a', pro: '#c04fc8' },
    { 'surface-0': '#e8e6f3', 'surface-1': '#efeef8', 'surface-2': '#f8f7fc', 'surface-3': '#f8f7fc', 'text-primary': '#16142a', 'text-secondary': '#3c3958', 'text-muted': '#58557a' },
    { 'surface-0': '#0b0a18', 'surface-1': '#121022', 'surface-2': '#17152b', 'surface-3': '#1c1a33', 'text-primary': '#f0eefb', 'text-secondary': '#ccc8e6', 'text-muted': '#a29ec0' },
    { 0: '#e6d6ff' },
  ),
  scene(
    'pixel',
    'Pixel',
    'A pixel night with a crescent moon, drifting clouds and a small ghost bobbing past',
    PIXEL_SVG,
    { accent: '#2b9e96', danger: '#e94f37', success: '#4fa83a', warning: '#d9822a', pro: '#9b59d0' },
    { 'surface-0': '#ebe8df', 'surface-1': '#f2f0e9', 'surface-2': '#faf9f5', 'surface-3': '#faf9f5', 'text-primary': '#121212', 'text-secondary': '#383836', 'text-muted': '#585752' },
    { 'surface-0': '#050505', 'surface-1': '#0d0d0d', 'surface-2': '#141414', 'surface-3': '#1a1a1a', 'text-primary': '#f2f2f2', 'text-secondary': '#cccccc', 'text-muted': '#a0a0a0' },
    { 0: '#c8f2ee' },
  ),
]
