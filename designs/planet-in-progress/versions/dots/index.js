// Planet in progress, dots: a halftone sphere still being printed. Dots facing the build
// direction are laid, the rest are bare pinholes, and a few dots are flying into place.
import opentype from 'opentype.js'
import { Resvg } from '@resvg/resvg-js'
import { readFileSync, writeFileSync } from 'fs'

const at = p => new URL(p, import.meta.url)
const fb = readFileSync(at('node_modules/@fontsource/google-sans-flex/files/google-sans-flex-latin-700-normal.woff'))
const font = opentype.parse(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.byteLength))

const { sin, cos, atan2, hypot, abs, max, min, round, PI } = Math
const unit = v => v.map(c => c / hypot(...v))
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const D = PI / 180, S = 1200, CX = 600, CY = 485, R = 290
const T = 16 * D, YAW = 8 * D, STEP = 7.5 // camera tilt, globe spin, dot spacing in degrees
const B = unit([-1, -.32, .12])           // build direction, dots facing it are laid
const L = unit([-.5, .65, .6])            // light, view space
const SIZE = .44                          // biggest dot radius as a share of the spacing
const JITTER = .5                         // how ragged the build edge is
const FLIGHTS = [.18, .42, .8]            // how far each incoming dot still has to travel
const n = v => +v.toFixed(1)
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11)

// lon/lat (degrees) -> view-space unit vector, z > 0 faces the camera
const V = (lon, lat) => {
  const x = cos(lat * D) * sin(lon * D + YAW), y = sin(lat * D), z = cos(lat * D) * cos(lon * D + YAW)
  return [x, y * cos(T) - z * sin(T), y * sin(T) + z * cos(T)]
}
const xy = v => [CX + R * v[0], CY - R * v[1]]
const ramp = (stops, t) => {
  t = max(0, min(1, t)) * (stops.length - 1)
  const i = min(stops.length - 2, t | 0), f = t - i, [a, b] = [stops[i], stops[i + 1]].map(s => [1, 3, 5].map(j => parseInt(s.slice(j, j + 2), 16)))
  return '#' + a.map((c, j) => round(c + (b[j] - c) * f).toString(16).padStart(2, '0')).join('')
}
const BLUE = ['#140e4f', '#2a1fa8', '#4b4ff0', '#8197ff', '#bccbff'], GRAY = ['#3c3c3c', '#7a7a7a', '#a4a4a4', '#cccccc', '#efefef']
const lit = nv => .2 + .8 * max(0, dot(nv, L))
const R0 = R * STEP * D * SIZE

// a dot lying flat on the sphere at v: squashed towards the rim, drawn at p
const disc = (v, r, p = v, a = '') => {
  const [x, y] = xy(p).map(n)
  return `<ellipse cx="${x}" cy="${y}" rx="${n(r * max(abs(v[2]), .12))}" ry="${n(r)}" transform="rotate(${n(atan2(-v[1], v[0]) / D)} ${x} ${y})"${a}/>`
}

// rings of latitude with as many dots as fit, every other ring shifted half a step
const pts = []
for (let la = -90 + STEP / 2, j = 0; la < 90; la += STEP, j++) {
  const k = max(1, round(360 * cos(la * D) / STEP))
  for (let i = 0; i < k; i++) pts.push([(i + j % 2 / 2) * 360 / k, la])
}
const cells = pts.map(([lo, la]) => {
  const c = V(lo, la), b = dot(c, B) + (rnd() - .5) * JITTER, r = rnd()
  return { c, b, la, state: b > .1 || b > -.2 && c[2] > .3 && r < .45 ? 'solid' : 'pin' }
})
// dots in flight: pinholes right at the build edge, kept a few rings apart
cells.filter(c => c.state == 'pin' && c.b > -.35 && c.c[2] > .35 && abs(c.la) < 50).sort((a, b) => b.b - a.b)
  .reduce((ls, c) => ls.length < FLIGHTS.length && ls.every(l => abs(l - c.la) > 2.5 * STEP) ? (c.state = 'flying', [...ls, c.la]) : ls, [])

const byDepth = (a, b) => a.c[2] - b.c[2]
// the far side only shows through the bare part, never peeking between laid front dots
const laid = cells.filter(c => c.state == 'solid' && c.c[2] > 0).map(c => xy(c.c))
const seen = v => (p => laid.every(q => hypot(p[0] - q[0], p[1] - q[1]) > R * STEP * D * .9))(xy(v))
const pins = (f, r) => cells.filter(c => c.state != 'solid' && f(c.c[2] > 0) && (c.c[2] > 0 || seen(c.c))).map(({ c }) => disc(c, r)).join('')
const inside = cells.filter(c => c.state == 'solid' && c.c[2] <= 0 && seen(c.c)).sort(byDepth)
  .map(({ c }) => (m => disc(c, R0 * .7, c,` fill="${ramp(BLUE, lit(m) * .45)}"`))(c.map(v => -v))).join('')
const outside = cells.filter(c => c.state == 'solid' && c.c[2] > 0).sort(byDepth)
  .map(({ c }) => disc(c, R0 * (.45 + .55 * lit(c)), c, ` fill="${ramp(BLUE, lit(c))}"`)).join('')
const sockets = cells.filter(c => c.state == 'flying').map(({ c }) => disc(c, R0 * .8)).join('')
// flying dots drift in from the upper right, lifted off their sockets
const flights = cells.filter(c => c.state == 'flying').map(({ c }, i) => {
  const o = [.8, .55, .25].map((v, j) => v * FLIGHTS[i] + c[j] * .05)
  return { c, to: c.map((v, k) => v + o[k]) }
})
const flying = flights.map(({ c, to }) => `<path d="M${[c, to].map(v => xy(v).map(n).join(' ')).join('L')}" class="trail"/>${disc(c, R0 * 1.05, to, ` fill="${ramp(GRAY, .3 + .45 * lit(c))}"`)}`).join('')

// wordmark, laid out glyph by glyph so the tracking can be opened up
const word = (text, size, track, y) => {
  const gs = font.stringToGlyphs(text), adv = g => g.advanceWidth / font.unitsPerEm * size
  const w = gs.reduce((s, g) => s + adv(g), 0) + track * size * (gs.length - 1)
  let x = CX - w / 2
  const pd = cmds => cmds.map(c => c.type + [c.x1, c.y1, c.x2, c.y2, c.x, c.y].filter(v => v != null).map(n).join(' ')).join('')
  return gs.map(g => (d => (x += adv(g) + track * size, d))(pd(g.getPath(x, y, size).commands))).join('')
}
const wordmark = word('RENOX', 124, .16, 985)

const THEMES = {
  dark: { bg: '#000000', ink: '#ffffff', wire: '#8c95ff', ghost: '#5b63d9', back: .28 },
  light: { bg: '#f5f4ff', ink: '#16123f', wire: '#4a4fd1', ghost: '#8d92e8', back: .16 },
  transparent: { wire: '#6f78f2', ghost: '#7f86e6', back: .2 },
}
// zoom crops: a square tight round the planet, just wide enough for the incoming dots
const reach = max(R, ...flights.map(f => xy(f.to)).flatMap(([x, y]) => [abs(x - CX), abs(y - CY)].map(d => d + R0))) + 24
const ZOOM = [CX - reach, CY - reach, reach * 2, reach * 2].map(n)
const OUT = {
  'logo-dark': [THEMES.dark, [0, 0, S, S], 1],
  'logo-light': [THEMES.light, [0, 0, S, S], 1],
  mark: [THEMES.transparent, [0, CY - S * .42, S, S * .84]],
  'zoom-dark': [THEMES.dark, ZOOM],
  'zoom-light': [THEMES.light, ZOOM],
  'zoom-transparent': [THEMES.transparent, ZOOM],
}
const svg = ({ bg, ink, wire: w, ghost, back }, [vx, vy, vw, vh], text) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${vw}" height="${vh}">
<style>.trail{stroke:${GRAY[2]};stroke-width:2.5;stroke-dasharray:2 7;stroke-linecap:round;opacity:.8}</style>
${bg ? `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="${bg}"/>` : ''}
<g>
  <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="${ghost}" stroke-width="2.5" stroke-dasharray="1 11" stroke-linecap="round"/>
  <g fill="${w}" opacity="${back}">${pins(f => !f, 2)}</g>
  ${inside}
  <g fill="${w}" opacity=".9">${pins(f => f, 3.4)}</g>
  ${outside}
  <g fill="none" stroke="${GRAY[2]}" stroke-width="2.4" stroke-dasharray="1 5" stroke-linecap="round">${sockets}</g>
  ${flying}
</g>
${text ? `<path d="${wordmark}" fill="${ink}"/>` : ''}
</svg>`

for (const [file, [theme, view, text]] of Object.entries(OUT)) {
  const s = svg(theme, view, text)
  writeFileSync(at(file + '.svg'), s)
  writeFileSync(at(file + '.png'), new Resvg(s, { fitTo: { mode: 'width', value: 2048 } }).render().asPng())
}
