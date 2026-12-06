// The scenes of the Event Horizon look, as SVG strings, in the style of a
// "second brain" star map: white constellations of ideas swirling around a
// small, bright black hole, with orbit arcs, shooting streaks and smoke.
//
//   home  - the hole in the middle, "welcome north" above it
//   warp  - a short fall into the hole, played once between home and chat
//   chat  - the same sky, the hole moved to the top right corner (the way home)
//
// The shader (spin.ts) turns everything between the inner and outer rings
// around the hole: keep `HOME` and `CHAT` in step with its numbers.

export type Mode = 'home' | 'warp' | 'chat'

// Where each hole sits in the 1600 x 1000 scene, and how far its turning field
// reaches. spin.ts holds the same numbers.
export const HOME = { x: 800, y: 500, ring: 385 }
export const CHAT = { x: 1180, y: 200, ring: 315 }

function random(seed: number): () => number {
  let s = seed >>> 0

  return () => {
    s = (s * 1664525 + 1013904223) >>> 0

    return s / 4294967296
  }
}

const r1 = (n: number): string => (Math.round(n * 10) / 10).toString()

function gauss(rand: () => number): number {
  return (rand() + rand() + rand() + rand() - 2) / 0.58
}

type P = { x: number; y: number }

// Background stars over the whole scene, some twinkling.
function stars(seed: number, count: number): string {
  const rand = random(seed)
  let out = ''

  for (let i = 0; i < count; i++) {
    const big = rand() > 0.93
    const r = big ? 1.1 + rand() * 0.9 : 0.35 + rand() * 0.6
    const cls = rand() > 0.7 ? ` class="tw t${Math.floor(rand() * 4)}"` : ''

    out += `<circle cx="${r1(rand() * 1600)}" cy="${r1(rand() * 1000)}" r="${r1(r)}" fill="#ffffff" opacity="${r1(0.25 + rand() * 0.6)}"${cls}/>`
  }

  return out
}

// Soft smoke: large faint blobs of gray, heavier on the left as in a nebula.
const SMOKE = `
  <defs>
    <radialGradient id="sm"><stop offset="0" stop-color="#d8d8de" stop-opacity="0.16"/><stop offset="0.55" stop-color="#9a9aa6" stop-opacity="0.06"/><stop offset="1" stop-color="#000000" stop-opacity="0"/></radialGradient>
    <radialGradient id="sw"><stop offset="0" stop-color="#ffd9a0" stop-opacity="0.07"/><stop offset="1" stop-color="#000000" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="drift">
    <ellipse cx="90" cy="260" rx="420" ry="300" fill="url(#sm)"/>
    <ellipse cx="200" cy="620" rx="380" ry="260" fill="url(#sm)"/>
    <ellipse cx="-40" cy="880" rx="360" ry="240" fill="url(#sm)"/>
    <ellipse cx="420" cy="80" rx="300" ry="160" fill="url(#sm)" opacity="0.6"/>
    <ellipse cx="1520" cy="900" rx="340" ry="220" fill="url(#sm)" opacity="0.5"/>
    <ellipse cx="1180" cy="140" rx="380" ry="200" fill="url(#sw)"/>
  </g>`

// A constellation: a cluster of idea nodes, each tied to its nearest neighbor,
// with a few tied back to the cluster's heart.
function cluster(seed: number, cx: number, cy: number, count: number, spread: number): string {
  const rand = random(seed)
  const pts: P[] = []

  for (let i = 0; i < count; i++) {
    pts.push({ x: cx + gauss(rand) * spread, y: cy + gauss(rand) * spread * 0.8 })
  }
  let lines = ''
  let dots = ''

  pts.forEach((p, i) => {
    let best = -1
    let bestD = Infinity

    pts.forEach((q, j) => {
      const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2

      if (j !== i && d < bestD) {
        bestD = d
        best = j
      }
    })
    const q = pts[best]

    if (q !== undefined && best > i) {
      lines += `M${r1(p.x)} ${r1(p.y)}L${r1(q.x)} ${r1(q.y)}`
    }
    if (i % 5 === 0) {
      lines += `M${r1(p.x)} ${r1(p.y)}L${r1(cx)} ${r1(cy)}`
    }
    const r = rand() > 0.85 ? 1.9 : 0.8 + rand() * 0.7
    const cls = rand() > 0.75 ? ` class="tw t${Math.floor(rand() * 4)}"` : ''

    dots += `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(r)}" fill="#ffffff"${cls}/>`
  })

  return `<path d="${lines}" fill="none" stroke="#ffffff" stroke-width="0.6" opacity="0.22"/>${dots}<circle cx="${r1(cx)}" cy="${r1(cy)}" r="2.6" fill="#ffffff"/>`
}

// Fine dust that thickens toward the hole, with threads between near grains.
function dust(seed: number, inner: number, outer: number, count: number): string {
  const rand = random(seed)
  const pts: P[] = []
  let dots = ''

  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2
    const r = inner + (outer - inner) * rand() ** 1.6
    const p = { x: Math.cos(a) * r, y: Math.sin(a) * r }

    pts.push(p)
    dots += `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(0.4 + rand() * 0.8)}" fill="#ffffff" opacity="${r1(0.3 + rand() * 0.6)}"/>`
  }
  let lines = ''

  for (let i = 0; i < pts.length; i += 3) {
    const p = pts[i]
    const q = pts[(i + 7) % pts.length]

    if (p !== undefined && q !== undefined && (p.x - q.x) ** 2 + (p.y - q.y) ** 2 < 70 * 70) {
      lines += `M${r1(p.x)} ${r1(p.y)}L${r1(q.x)} ${r1(q.y)}`
    }
  }

  return `<path d="${lines}" fill="none" stroke="#ffffff" stroke-width="0.5" opacity="0.18"/>${dots}`
}

// One shooting streak running along a circle of radius r: a bright head and a
// tail that fades over `sweep` degrees.
function streak(r: number, at: number, sweep: number): string {
  const seg = (from: number, to: number, w: number, o: number): string => {
    const a0 = (from * Math.PI) / 180
    const a1 = (to * Math.PI) / 180

    return `<path d="M${r1(Math.cos(a0) * r)} ${r1(Math.sin(a0) * r)}A${r} ${r} 0 0 1 ${r1(Math.cos(a1) * r)} ${r1(Math.sin(a1) * r)}" fill="none" stroke="#ffffff" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`
  }
  const head = ((at + sweep) * Math.PI) / 180

  return (
    seg(at, at + sweep, 0.8, 0.12) +
    seg(at + sweep * 0.5, at + sweep, 1.1, 0.3) +
    seg(at + sweep * 0.85, at + sweep, 1.6, 0.7) +
    `<circle cx="${r1(Math.cos(head) * r)}" cy="${r1(Math.sin(head) * r)}" r="2.4" fill="#ffffff"/>`
  )
}

// Orbit arcs: open circles around the hole.
function arc(r: number, from: number, to: number, o: number): string {
  const a0 = (from * Math.PI) / 180
  const a1 = (to * Math.PI) / 180
  const large = to - from > 180 ? 1 : 0

  return `<path d="M${r1(Math.cos(a0) * r)} ${r1(Math.sin(a0) * r)}A${r} ${r} 0 ${large} 1 ${r1(Math.cos(a1) * r)} ${r1(Math.sin(a1) * r)}" fill="none" stroke="#ffffff" stroke-width="1" opacity="${o}"/>`
}

// The black hole, centered on 0,0: a shadow 49 units across, a thin bright
// photon ring, light bent over its top, a thin disk and a long flat flare.
function blackHole(id: string, seconds: number): string {
  const disk = (half: string): string => `
    <g transform="rotate(-4)"><g clip-path="url(#${id}${half})"><g transform="scale(1 0.13)">
      <g class="spin">
        <circle r="150" fill="url(#${id}disk)"/>
        <circle r="128" fill="none" stroke="#ffe6bf" stroke-width="5" stroke-dasharray="70 30 20 50" opacity="0.55"/>
        <circle r="104" fill="none" stroke="#ffffff" stroke-width="4" stroke-dasharray="30 60 90 20" opacity="0.6"/>
        <circle r="84" fill="none" stroke="#f5c27a" stroke-width="6" stroke-dasharray="110 30 15 40" opacity="0.5"/>
        <circle r="68" fill="none" stroke="#ffffff" stroke-width="3" stroke-dasharray="45 70" opacity="0.7"/>
      </g>
    </g></g></g>`

  return `
  <defs>
    <radialGradient id="${id}glow">
      <stop offset="0.2" stop-color="#ffd9a0" stop-opacity="0.42"/>
      <stop offset="0.45" stop-color="#c98b3c" stop-opacity="0.14"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${id}disk">
      <stop offset="0.38" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="0.44" stop-color="#fff6e6"/>
      <stop offset="0.62" stop-color="#f5c27a"/>
      <stop offset="0.85" stop-color="#9a5a22" stop-opacity="0.5"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}lens" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff6e6"/>
      <stop offset="0.5" stop-color="#f5c27a" stop-opacity="0.3"/>
      <stop offset="1" stop-color="#ffe6bf"/>
    </linearGradient>
    <linearGradient id="${id}flare" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="0.3" stop-color="#ffe6bf" stop-opacity="0.55"/>
      <stop offset="0.42" stop-color="#ffffff"/>
      <stop offset="0.7" stop-color="#ffe6bf" stop-opacity="0.45"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${id}spark">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="0.3" stop-color="#fff1d6" stop-opacity="0.6"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="${id}back"><rect x="-300" y="-300" width="600" height="300"/></clipPath>
    <clipPath id="${id}front"><rect x="-300" y="0" width="600" height="300"/></clipPath>
  </defs>
  <g style="--spin: ${seconds}s">
    <circle r="170" fill="url(#${id}glow)" class="breathe"/>
    ${disk('back')}
    <ellipse rx="62" ry="59" fill="none" stroke="#f5c27a" stroke-width="14" opacity="0.13"/>
    <ellipse rx="60" ry="57" fill="none" stroke="url(#${id}lens)" stroke-width="4" opacity="0.75"/>
    <circle r="51.5" fill="none" stroke="#fff6e6" stroke-width="1.6"/>
    <circle r="49" fill="#000000"/>
    ${disk('front')}
    <ellipse rx="230" ry="2" fill="url(#${id}flare)"/>
    <ellipse rx="120" ry="6" fill="url(#${id}flare)" opacity="0.35"/>
    <circle cx="-46" cy="-3" r="30" fill="url(#${id}spark)" opacity="0.9"/>
  </g>`
}

// A small line icon beside a constellation's name.
const ICONS = {
  folder: 'M-6 -4H-1L1 -2H6V5H-6Z',
  bulb: 'M0 -6A4.5 4.5 0 0 1 3 2V4H-3V2A4.5 4.5 0 0 1 0 -6ZM-2 6H2',
  code: 'M-3 -4L-7 0L-3 4M3 -4L7 0L3 4',
  scope: 'M-1 -1A4 4 0 1 0 -1.01 -1M2 2L6 6',
  note: 'M-5 -6H3L5 -4V6H-5ZM-3 -2H3M-3 1H3M-3 4H1',
  flag: 'M-4 6V-6M-4 -6H5L3 -3L5 0H-4',
  chat: 'M-6 -5H6V3H-1L-4 6V3H-6Z',
  orbit: 'M-6 0A6 2.5 0 1 0 6 0A6 2.5 0 1 0 -6 0M0 -3A3 3 0 1 0 0.01 -3',
}

type Constellation = { name: string; note: string; icon: keyof typeof ICONS; angle: number; r: number; count: number; spread: number }

function label(c: Constellation, x: number, y: number, size: number): string {
  return `<g transform="translate(${r1(x)} ${r1(y)})">
    <g transform="translate(${r1(-size * 0.2)} ${r1(-size * 0.35)})">
      <path d="${ICONS[c.icon]}" transform="translate(${r1(-size * 2.6)} 0) scale(${r1(size / 13)})" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>
    </g>
    <text text-anchor="middle" font-family="Inter, -apple-system, Segoe UI, Helvetica, Arial, sans-serif" font-weight="600" font-size="${size}" fill="#ffffff">${c.name}</text>
    <text y="${r1(size * 1.15)}" text-anchor="middle" font-family="Inter, -apple-system, Segoe UI, Helvetica, Arial, sans-serif" font-size="${r1(size * 0.72)}" fill="#ffffff" opacity="0.55">${c.note}</text>
  </g>`
}

function constellations(list: Constellation[], seed: number, labelSize: number): string {
  let out = ''

  list.forEach((c, i) => {
    const a = (c.angle * Math.PI) / 180
    const x = Math.cos(a) * c.r
    const y = Math.sin(a) * c.r

    out += cluster(seed + i * 17, x, y, Math.round(c.count * 0.7), c.spread)
    out += label(c, x, y - labelSize * 1.9, labelSize)
  })

  return out
}

const HOME_SKY: Constellation[] = [
  { name: 'Plans', note: '36 ideas', icon: 'flag', angle: -78, r: 255, count: 30, spread: 46 },
  { name: 'Ideas', note: '58 ideas', icon: 'bulb', angle: -128, r: 290, count: 34, spread: 50 },
  { name: 'Code', note: '112 ideas', icon: 'code', angle: -12, r: 290, count: 40, spread: 52 },
  { name: 'Projects', note: '29 ideas', icon: 'folder', angle: 78, r: 255, count: 30, spread: 44 },
  { name: 'Notes', note: '264 ideas', icon: 'note', angle: 160, r: 300, count: 40, spread: 52 },
  { name: 'Research', note: '41 ideas', icon: 'scope', angle: 32, r: 300, count: 30, spread: 44 },
  { name: 'Chats', note: '418 ideas', icon: 'chat', angle: 124, r: 290, count: 32, spread: 46 },
]

const CHAT_SKY: Constellation[] = [
  { name: 'Chats', note: 'you are here', icon: 'chat', angle: 140, r: 210, count: 30, spread: 40 },
  { name: 'Code', note: '112 ideas', icon: 'code', angle: 95, r: 230, count: 26, spread: 38 },
  { name: 'Ideas', note: '58 ideas', icon: 'bulb', angle: 190, r: 240, count: 26, spread: 38 },
  { name: 'Notes', note: '264 ideas', icon: 'note', angle: 50, r: 210, count: 22, spread: 34 },
]

const FONT = 'Inter, -apple-system, Segoe UI, Helvetica, Arial, sans-serif'

const BASE_STYLE = `
  .spin { animation: spin var(--spin) linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .turn { animation: spin 240s linear infinite; }
  .breathe { animation: breathe 9s ease-in-out infinite alternate; }
  @keyframes breathe { from { opacity: 0.75; } to { opacity: 1; } }
  .tw { animation: tw 7s ease-in-out infinite alternate; }
  .t1 { animation-duration: 9s; animation-delay: -3s; }
  .t2 { animation-duration: 11s; animation-delay: -6s; }
  .t3 { animation-duration: 13s; animation-delay: -2s; }
  @keyframes tw { from { opacity: 0.25; } to { opacity: 1; } }
  .drift { animation: drift 70s ease-in-out infinite alternate; }
  @keyframes drift { from { transform: translate(-20px, 0); } to { transform: translate(20px, 8px); } }
  .orb1 { animation: spin 50s linear infinite; }
  .orb2 { animation: spin 75s linear infinite reverse; }
  .orb3 { animation: spin 110s linear infinite; }
`

function sky(seconds: number, id: string, list: Constellation[], ring: number, labelSize: number, seed: number): string {
  return `
    <!-- outer orbits and streaks, still -->
    ${arc(ring + 85, 200, 330, 0.16)}${arc(ring + 85, 20, 120, 0.12)}
    ${arc(ring + 175, 230, 300, 0.12)}${arc(ring + 175, 60, 110, 0.1)}
    <g class="orb3">${streak(ring + 175, 250, 26)}${streak(ring + 175, 70, 18)}</g>
    <g class="orb2">${streak(ring + 85, 300, 22)}</g>
    <!-- the turning field -->
    <circle r="${ring}" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.1"/>
    <g class="turn">
      ${arc(ring - 25, -160, -20, 0.14)}${arc(ring - 25, 40, 150, 0.1)}
      <g class="orb1">${streak(ring - 25, 200, 30)}${streak(ring - 25, 20, 20)}</g>
      ${dust(seed, 60, ring - 60, 190)}
      ${constellations(list, seed + 100, labelSize)}
    </g>
    ${blackHole(id, seconds)}`
}

export function home(seconds: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
  <style>${BASE_STYLE}</style>
  <rect x="-1000" y="-1000" width="3600" height="3000" fill="#030304"/>
  ${SMOKE}
  ${stars(7, 170)}
  <g transform="translate(${HOME.x} ${HOME.y})">
    ${sky(seconds, 'h', HOME_SKY, HOME.ring, 13, 11)}
    <!-- the greeting and the way in, which stay put while the sky turns -->
    <defs><filter id="tglow" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="7"/></filter></defs>
    <text y="-96" text-anchor="middle" font-family="${FONT}" font-weight="300" font-size="30" letter-spacing="7" fill="#f5c27a" opacity="0.7" filter="url(#tglow)">welcome north</text>
    <text y="-96" text-anchor="middle" font-family="${FONT}" font-weight="300" font-size="30" letter-spacing="7" fill="#ffffff">welcome north</text>
    <g transform="translate(0 84)">
      <rect x="-50" y="-13" width="100" height="26" rx="13" fill="#0c0c10" stroke="#ffffff" stroke-opacity="0.22"/>
      <text y="4.5" text-anchor="middle" font-family="${FONT}" font-size="12" fill="#ffffff" opacity="0.85">tap to enter</text>
    </g>
  </g>
</svg>`
}

export function chat(seconds: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
  <style>${BASE_STYLE}</style>
  <rect x="-1000" y="-1000" width="3600" height="3000" fill="#030304"/>
  ${SMOKE}
  ${stars(9, 190)}
  <!-- far constellations, lower left -->
  <g opacity="0.55">${cluster(301, 210, 720, 24, 70)}${cluster(302, 420, 880, 16, 50)}${cluster(303, 120, 420, 14, 50)}</g>
  <defs><filter id="hglow" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="6"/></filter></defs>
  <g transform="translate(${CHAT.x} ${CHAT.y})">
    ${sky(seconds, 'c', CHAT_SKY, CHAT.ring, 11, 21)}
    <!-- the way home: a glowing house button under the hole -->
    <g transform="translate(0 86)">
      <rect x="-52" y="-19" width="104" height="38" rx="19" fill="#f5c27a" opacity="0.18" filter="url(#hglow)"/>
      <rect x="-48" y="-16" width="96" height="32" rx="16" fill="#0c0c10" stroke="#f5c27a" stroke-opacity="0.75" stroke-width="1.5"/>
      <path d="M-34 1L-24 -8L-14 1M-31 -2V8H-17V-2M-26.5 8V2H-21.5V8" fill="none" stroke="#f5c27a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="9" y="5" text-anchor="middle" font-family="${FONT}" font-size="14" letter-spacing="1.5" fill="#ffffff">home</text>
    </g>
  </g>
</svg>`
}

function warp(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
  <style>${BASE_STYLE}
    .fall { animation: fall 1.5s cubic-bezier(0.6, 0, 0.9, 0.4) forwards; }
    @keyframes fall { from { transform: scale(1); } to { transform: scale(9); } }
    .pull { animation: pull 1.5s ease-in forwards; }
    @keyframes pull { from { transform: scale(1) rotate(0deg); opacity: 1; } to { transform: scale(0.05) rotate(200deg); opacity: 0; } }
    .dark { animation: dark 1.5s ease-in forwards; }
    @keyframes dark { 0% { opacity: 0; } 60% { opacity: 0.15; } 100% { opacity: 1; } }
  </style>
  <rect x="-1000" y="-1000" width="3600" height="3000" fill="#030304"/>
  <g transform="translate(800 500)">
    <g class="pull"><g transform="translate(-800 -500)">${stars(7, 150)}</g>${dust(11, 60, 330, 160)}${constellations(HOME_SKY, 111, 13)}</g>
    <g class="fall">${blackHole('w', 3)}</g>
  </g>
  <rect x="-1000" y="-1000" width="3600" height="3000" fill="#000000" class="dark"/>
</svg>`
}

export function scene(mode: Mode, seconds: number): string {
  if (mode === 'warp') {
    return warp()
  }

  return mode === 'home' ? home(seconds) : chat(seconds)
}

export const ALT: Record<Mode, string> = {
  home: 'A star map of ideas swirling around a small bright black hole, with the words welcome north above it',
  warp: 'Falling into the black hole: the stars are pulled in and everything goes dark',
  chat: 'A dark star map with constellations of ideas, and a small bright black hole in the top right corner',
}
