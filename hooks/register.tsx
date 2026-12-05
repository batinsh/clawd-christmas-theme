import type { Register, ThemeSetArgs, ThemeStyle, ThemeSound } from 'claude-code'

import { makeColors } from './make-colors.js'

// ---------------------------------------------------------------------------
// Renkler: hafif koyu, çam yeşili gece; vurgu Clawd turuncusu.
// ---------------------------------------------------------------------------
const { theme, problems } = makeColors({
  label: 'Noel Clawd 8-bit',
  only: 'dark',
  roles: { accent: '#d97757', danger: '#d0483e', success: '#3f9a5b', warning: '#e0a93b', pro: '#9a7bd0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1a2327',
        'surface-1': '#202a2e',
        'surface-2': '#263135',
        'surface-3': '#2c373b',
        'text-primary': '#eef3ef',
        'text-secondary': '#cbd6d1',
        'text-muted': '#a6b4ae',
      },
    },
  },
})

// ---------------------------------------------------------------------------
// Piksel yardımcıları. Sahne 200x125 piksellik bir ızgara; her piksel 1 birim.
// ---------------------------------------------------------------------------
type Palette = Record<string, string>

// Bir sprite'ı (harf ızgarası) renk başına tek <path>'e çevirir: her yatay şerit bir alt yol.
const sprite = (rows: readonly string[], pal: Palette, x0: number, y0: number, cls = ''): string => {
  const c = cls ? ` class="${cls}"` : ''
  const byColor: Record<string, string> = {}
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x] ?? '.'
      const fill = pal[ch]
      if (fill === undefined) {
        x++
        continue
      }
      let w = 1
      while (row[x + w] === ch) w++
      byColor[fill] = (byColor[fill] ?? '') + `M${x0 + x} ${y0 + y}h${w}v1h-${w}z`
      x += w
    }
  })
  return Object.entries(byColor)
    .map(([fill, d]) => `<path${c} fill="${fill}" d="${d}"/>`)
    .join('')
}

// Kolon yüksekliklerinden basamaklı bir siluet yolu (tepe, ışık bandı).
const steps = (tops: readonly number[], bottom: number | readonly number[], fill: string, extra = ''): string => {
  let d = `M0 ${typeof bottom === 'number' ? bottom : bottom[0]}V${tops[0]}`
  tops.forEach((t, x) => {
    if (x > 0 && t !== tops[x - 1]) d += `H${x}V${t}`
  })
  d += `H${tops.length}`
  if (typeof bottom === 'number') {
    d += `V${bottom}Z`
  } else {
    for (let x = bottom.length - 1; x >= 0; x--) {
      d += `V${bottom[x]}H${x}`
    }
    d += 'Z'
  }
  return `<path fill="${fill}"${extra} d="${d}"/>`
}

const px = (x: number, y: number, fill: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"${extra}/>`

// Deterministik rastgele: her yüklemede aynı dizilim.
let seed = 11
const rnd = () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}
const ri = (n: number) => Math.floor(rnd() * n)

// ---------------------------------------------------------------------------
// Gökyüzü: dither'lı renk bantları (8-bit gradyan).
// ---------------------------------------------------------------------------
const SKY = ['#0d1321', '#111a2a', '#152132', '#19283a', '#1d2f40', '#223644']
const skyBands = SKY.map(
  (col, i) => `<rect x="0" y="${i * 16}" width="200" height="${i === SKY.length - 1 ? 125 - i * 16 : 16}" fill="${col}"/>`,
).join('')
const skyDither = SKY.slice(1)
  .map((col, i) => `<rect x="0" y="${(i + 1) * 16 - 2}" width="200" height="2" fill="url(#d${i})"/>`)
  .join('')
const ditherDefs = SKY.slice(1)
  .map(
    (col, i) =>
      `<pattern id="d${i}" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="${col}"/><rect x="1" y="1" width="1" height="1" fill="${col}"/></pattern>`,
  )
  .join('')

// Kuzey ışıkları: sinüs gibi kıvrılan piksel kolonları.
const aurora = (base: number, amp: number, period: number, phase: number, col: string, h: number) => {
  const tops = Array.from({ length: 200 }, (_, x) =>
    Math.round(base + amp * Math.sin(x / period + phase) + 2 * Math.sin(x / 5.3 + phase * 2)),
  )
  return steps(tops, tops.map((t, x) => t + h + (x % 9 < 2 ? 1 : 0)), col)
}

// Yıldızlar: tek piksel, bazıları artı şeklinde parlar.
const stars = Array.from({ length: 55 }, () => {
  const x = ri(200)
  const y = ri(70)
  const d = -ri(9)
  if (rnd() < 0.12) {
    return `<g class="tw" style="animation-delay:${d}s">${px(x, y, '#fff6cf')}${px(x - 1, y, '#8a8f80')}${px(x + 1, y, '#8a8f80')}${px(x, y - 1, '#8a8f80')}${px(x, y + 1, '#8a8f80')}</g>`
  }
  return px(x, y, rnd() < 0.5 ? '#c9d2e0' : '#fff6cf', ` class="tw" style="animation-delay:${d}s"`)
}).join('')

// Piksel ay: daire + kraterler + dither hale, harf ızgarasıyla.
const moon = (() => {
  const rows: string[] = []
  for (let y = -10; y <= 10; y++) {
    let row = ''
    for (let x = -10; x <= 10; x++) {
      const d = Math.hypot(x, y)
      const crater = (x === -2 && y === -1) || (x === 2 && y === 2) || (x === 3 && y === 1) || (x === -1 && y === 3)
      if (d <= 6.6) row += crater ? 'c' : x + y > 5 ? 's' : 'm'
      else if (d <= 9.5 && (x + y) % 2 === 0) row += 'h'
      else row += '.'
    }
    rows.push(row)
  }
  return sprite(rows, { m: '#f1ebcf', s: '#cfc9ae', c: '#bfb89c', h: '#2c3648' }, 22, 10)
})()

// Tepeler: yükseklik haritası, kolon kolon.
const hill = (base: number, amp: number, period: number, phase: number, col: string, cap?: string) => {
  const tops = Array.from({ length: 200 }, (_, x) =>
    Math.round(base + amp * Math.sin(x / period + phase) + 1.5 * Math.sin(x / 7 + phase)),
  )
  return (cap ? steps(tops, 125, cap) : '') + steps(cap ? tops.map(t => t + 1) : tops, 125, col)
}

// Arka plan çamları.
const PINE = [
  '...k...',
  '..kkk..',
  '...k...',
  '..kkk..',
  '.kkkkk.',
  '..kkk..',
  '.kkkkk.',
  'kkkkkkk',
  '...t...',
]
const SNOWPINE = [
  '...w...',
  '..wkk..',
  '...k...',
  '..wkk..',
  '.wkkkk.',
  '..wkk..',
  '.wwkkk.',
  'wkkkkkk',
  '...t...',
]
const pines = [
  [6, 96, '#132723'],
  [14, 99, '#16302a'],
  [52, 95, '#132723'],
  [61, 98, '#16302a'],
  [112, 93, '#132723'],
  [121, 96, '#16302a'],
  [138, 94, '#132723'],
]
  .map(([x, y, c], i) =>
    sprite(i % 2 ? SNOWPINE : PINE, { k: c as string, w: '#9fb1b8', t: '#2a1e18' }, x as number, y as number),
  )
  .join('')

// ---------------------------------------------------------------------------
// Kulübe: penceresi yanan, bacası tüten.
// ---------------------------------------------------------------------------
const CABIN = [
  '..................KK.........',
  '..................KK.........',
  '.........WWWWWWWWWKKW........',
  '.......WWWWWWWWWWWWWWWW......',
  '.....WWWWWWWWWWWWWWWWWWWW....',
  '....rrrrrrrrrrrrrrrrrrrrrrr..',
  '...rrrrrrrrrrrrrrrrrrrrrrrrr.',
  '....bbbbbbbbbbbbbbbbbbbbbbb..',
  '....bBBBBBBBBBBBBBBBBBBBBBb..',
  '....bBBffffffBBBBBBddddBBBb..',
  '....bBBfYYYYfBBBBBBddddBBBb..',
  '....bBBfYYYYfBBBBBBddddBBBb..',
  '....bBBffffffBBBBBBddkdBBBb..',
  '....bBBBBBBBBBBBBBBddddBBBb..',
  '....bbbbbbbbbbbbbbbddddbbbb..',
]
const CABIN_PAL: Palette = {
  K: '#3b2f2c',
  W: '#e8eef1',
  r: '#7a2a26',
  b: '#4a3022',
  B: '#6b4530',
  f: '#2b1c15',
  Y: '#f6c35b',
  d: '#3a2418',
  k: '#e0a93b',
}
const CX = 8
const CY = 92
// Çatı saçağında yanıp sönen Noel ışıkları, kapıda çelenk.
const GARLAND_COLS = ['#ff5a4f', '#ffd35a', '#5fc4ff', '#7be07b']
const garland = Array.from({ length: 8 }, (_, i) =>
  px(CX + 5 + i * 3, CY + 7, GARLAND_COLS[i % 4] ?? '#ffd35a', ` class="lt" style="animation-delay:${-(i % 3) * 1.3}s"`),
).join('')
const wreath = sprite(['.gg.', 'g..g', 'g..g', '.rr.'], { g: '#2f8a52', r: '#d83a34' }, CX + 19, CY + 9)
const cabin =
  sprite(CABIN, CABIN_PAL, CX, CY) +
  sprite(['YYYY', 'YYYY'], { Y: '#ffe39a' }, CX + 8, CY + 10, 'flick') +
  garland +
  wreath
const smoke = [0, 1, 2, 3]
  .map(i => `<rect class="smoke" x="${CX + 18 + (i % 2)}" y="${CY - 2}" width="2" height="2" fill="#7d8a93" style="animation-delay:${-i * 2}s"/>`)
  .join('')

// ---------------------------------------------------------------------------
// Üstte ekran boyunca sarkan Noel ışıkları.
// ---------------------------------------------------------------------------
const BULBS = ['#ff5a4f', '#ffd35a', '#5fc4ff', '#7be07b', '#ff8ad8']
const lightString = (() => {
  const wireY = (x: number) => 13 + Math.round(4 * Math.sin((Math.PI * (x % 40)) / 40))
  let wire = ''
  for (let x = 0; x < 200; x++) wire += `M${x} ${wireY(x)}h1v1h-1z`
  let bulbs = ''
  for (let x = 2, i = 0; x < 200; x += 5, i++) {
    const col = BULBS[i % BULBS.length] ?? '#ffd35a'
    bulbs += `<rect class="lt" x="${x}" y="${wireY(x) + 1}" width="1" height="2" fill="${col}" style="animation-delay:${-(i % 4) * 1.1}s"/>`
  }
  return `<path fill="#3b4a3f" d="${wire}"/>${bulbs}`
})()

// ---------------------------------------------------------------------------
// Sol: çelenkli sokak lambası ve Noel şapkalı, gidip gelen penguen.
// ---------------------------------------------------------------------------
const LX = 42
const LY = 95
const LAMP = [
  '.kkkkk.',
  'kYYYYYk',
  '.kYYYk.',
  '..kkk..',
  '...k...',
  '...k...',
  '...k...',
  '..ggg..',
  '..g.g..',
  '..ggg..',
  '...r...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '..kkk..',
  '.kkkkk.',
]
const lamp =
  sprite(LAMP, { k: '#2c3236', Y: '#ffe39a', g: '#2f8a52', r: '#d83a34' }, LX, LY)

const PENGUIN = [
  '....Rw.',
  '..RRR..',
  '.WWWW..',
  '.kkwwk.',
  '.kwewoo',
  '.kwwwk.',
  'kkwwwkk',
  'kkwwwkk',
  '.kwwwk.',
  '..o.o..',
]
const penguin =
  `<g class="pwalk"><g class="pflip"><g class="wad">` +
  sprite(PENGUIN, { R: '#c8312b', w: '#f4f1ea', W: '#f4f1ea', k: '#1d2430', e: '#1d2430', o: '#e8873a' }, 12, 105) +
  `</g></g></g>`

// Arada bir kayan yıldız.
const shooter = `<g class="shoot">${sprite(['......w', '...cww.', 'ccc....'], { w: '#fff6cf', c: '#7c88a8' }, 150, 8)}</g>`

// ---------------------------------------------------------------------------
// Kızak: aya doğru süzülen küçük Noel Baba silüeti.
// ---------------------------------------------------------------------------
const SLEIGH = [
  '..................r.......',
  '.d.d.....d.d.....rrr......',
  '.ddd.....ddd....sssss.....',
  'dddddd..dddddd..ssssss....',
  '.d..d....d..d...s....s....',
  '.................ssssss...',
]
const sleigh = `<g class="sleigh">${sprite(SLEIGH, { d: '#0a0f19', s: '#0a0f19', r: '#0a0f19' }, 0, 0)}${sprite(['-------'], { '-': '#0a0f19' }, 6, 3)}</g>`

// ---------------------------------------------------------------------------
// Kar: tek piksellik taneler, adım adım düşer (8-bit hissi).
// ---------------------------------------------------------------------------
// Hız/gecikme kombinasyonları sınıflarda; her tane bir sınıf alır (kısa işaretleme).
const FLAKE_KINDS = 10
const flakeCss = Array.from({ length: FLAKE_KINDS }, (_, k) => {
  const dur = 16 + ((k * 7) % 18)
  const del = -((k * 13) % 34)
  return `.k${k}{animation:${k % 2 ? 'fa' : 'fb'} ${dur}s steps(62) ${del}s infinite}`
}).join('')
const flakes = (() => {
  let out = ''
  for (let i = 0; i < 80; i++) {
    const x = ri(200)
    const y = ri(125)
    const big = rnd() < 0.15
    const s = big ? 2 : 1
    out += `<rect class="k${ri(FLAKE_KINDS)}" x="${x}" y="${y}" width="${s}" height="${s}" fill="${rnd() < 0.3 ? '#b9c7d2' : '#f2f6f8'}"/>`
  }
  return out
})()

// ---------------------------------------------------------------------------
// Köşe: Clawd (Noel şapkası + atkı), süslü ağaç, hediyeler, kardan adam.
// ---------------------------------------------------------------------------
const CLAWD = [
  '...........RRRRR..........',
  '.........RRRRRRRRR........',
  '........RRRRRRRRRRRR......',
  '.......RRRRRRRRRRRRRRR....',
  '.......RRRRRRRRRRRRrRRR...',
  '......WWWWWWWWWWWWWW.rRWW.',
  '......WWWWWWWWWWWWWW..WWW.',
  '......CCCCCCCCCCCCCC..WW..',
  'k...k.CCCCCCCCCCCCCC.k...k',
  'CC.CC.CCCCCCCCCCCCCC.CC.CC',
  'CCCCC.CCCCCCCCCCCCCC.CCCCC',
  '.CCC..CCCCCCCCCCCCCC..CCC.',
  '..CCCCCCCCCCCCCCCCCCCCCC..',
  '......GGGGGGGGGGGGGG......',
  '......gGgGgGgGgGgGgG......',
  '......CCCCCCCCCCCGgCC.....',
  '......CCCCCCCCCCCgGCC.....',
  '......CCCCCCCCCCCCCC......',
  '.......C.C.....C.C........',
  '.......C.C.....C.C........',
]
const CLAWD_PAL: Palette = {
  R: '#c8312b',
  r: '#8f1f1b',
  W: '#f4f1ea',
  C: '#d97757',
  k: '#b3553a',
  G: '#2f8a52',
  g: '#226a3e',
}
// Clawd'ın gölgeli yanı ve kıskaç içleri için koyu ton.
const CLAWD_SHADE =
  sprite(['c', 'c', 'c', 'c', 'c', 'c', 'c', 'c'], { c: '#c4674a' }, 19, 8) +
  sprite(['.c.c.', '..c..'], { c: '#b3553a' }, 0, 9) +
  sprite(['.c.c.', '..c..'], { c: '#b3553a' }, 21, 9)
// Sol kıskaçta tuttuğu şeker çubuğu.
const CANDY = sprite(['wrw', 'r.r', 'w..', 'r..', 'w..', 'r..', 'w..', 'r..'], { w: '#f4f1ea', r: '#d83a34' }, 2, 2)

const TREE = [
  '.......Y.......',
  '......YYY......',
  '.......Y.......',
  '......GGG......',
  '.....GGGGG.....',
  '....GGGGGGG....',
  '......GGG......',
  '.....GGGGGG....',
  '....GGGGGGGG...',
  '...GGGGGGGGGG..',
  '.....GGGGGG....',
  '....GGGGGGGGG..',
  '...GGGGGGGGGGG.',
  '..GGGGGGGGGGGGG',
  '.GGGGGGGGGGGGGG',
  '......TTT......',
  '......TTT......',
]
const TREE_PAL: Palette = { Y: '#f2c94c', G: '#1f5a3e', T: '#5b3b2a' }
const TREE_SNOW = sprite(
  ['', '', '', '......W', '.....W', '....W', '', '.....W', '....W', '...W', '', '....W', '...W', '..W', '.W'],
  { W: '#cfe0e6' },
  0,
  0,
)
const LIGHTS: [number, number, string][] = [
  [7, 4, '#ff5a4f'],
  [9, 7, '#5fc4ff'],
  [5, 8, '#ffd35a'],
  [8, 10, '#ff5a4f'],
  [10, 11, '#ffd35a'],
  [4, 11, '#5fc4ff'],
  [6, 13, '#ffd35a'],
  [11, 14, '#5fc4ff'],
  [3, 14, '#ff5a4f'],
  [8, 14, '#ff5a4f'],
]
const treeLights = LIGHTS.map(([x, y, c], i) => px(x, y, c, ` class="lt" style="animation-delay:${-i * 0.7}s"`)).join('')

const GIFT_A = ['.y...y.', '..y.y..', 'RRRyRRR', 'yyyyyyy', 'RRRyRRR', 'RRRyRRR']
const GIFT_B = ['..w.w', '...w.', 'BBwBB', 'wwwww', 'BBwBB']
const SNOWMAN = [
  '...KKK...',
  '...KKK...',
  '..KKKKK..',
  '..rrrrr..',
  '..WDWDW..',
  '..WWOOW..',
  '...WWW...',
  '..WWWWW..',
  '.tWWDWWWt',
  't.WWWWW..',
  '..WWWWW..',
  '.WWWWWWW.',
  'WWWWDWWWW',
  'WWWWWWWWW',
  '.WWWWWWW.',
]
const SNOWMAN_PAL: Palette = { K: '#1d1d22', r: '#c8312b', W: '#e9eff2', D: '#2a2a30', O: '#e8873a', t: '#5b3b2a' }

// Köşe sahnesi, 200x125 ızgarada sağ alt.
const corner = (() => {
  const gx = 128
  const gy = 104
  const ground =
    `<rect x="${gx - 6}" y="${gy + 16}" width="84" height="9" fill="#dfe8ec"/>` +
    sprite(['..wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww..'], { w: '#dfe8ec' }, gx - 8, gy + 15)
  const tree = `<g transform="translate(${gx} ${gy - 1})">${sprite(TREE, TREE_PAL, 0, 0)}${TREE_SNOW}${treeLights}</g>`
  // Sağ tepede, kar üstünde ikinci, daha büyük süslü ağaç (geyiğin yeri).
  const hillTree =
    `<g transform="translate(176 81)">` +
    sprite(TREE, TREE_PAL, 0, 0) +
    TREE_SNOW +
    LIGHTS.map(([x, y, c], i) => px(x, y, c, ` class="lt" style="animation-delay:${-i * 0.9 - 0.4}s"`)).join('') +
    `</g>`
  const gifts = sprite(GIFT_A, { y: '#f2c94c', R: '#c8312b' }, gx + 14, gy + 10) + sprite(GIFT_B, { w: '#f4f1ea', B: '#3a7fc0' }, gx + 21, gy + 11)
  const clawd =
    `<g class="bob"><g transform="translate(${gx + 26} ${gy - 4})">` +
    CANDY +
    sprite(CLAWD, CLAWD_PAL, 0, 0) +
    CLAWD_SHADE +
    `<rect class="eye" x="9" y="9" width="2" height="3" fill="#1b1410"/>` +
    `<rect class="eye" x="16" y="9" width="2" height="3" fill="#1b1410"/>` +
    px(8, 12, '#e9917a') +
    px(19, 12, '#e9917a') +
    `</g></g>`
  const snowman = sprite(SNOWMAN, SNOWMAN_PAL, gx + 56, gy + 1)
  return hillTree + ground + tree + gifts + clawd + snowman
})()

// ---------------------------------------------------------------------------
// Sahneyi birleştir.
// ---------------------------------------------------------------------------
const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 125" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">
<style>
${flakeCss}
@keyframes fa{from{transform:translate(0,-125px)}50%{transform:translate(2px,-62px)}to{transform:translate(0,0)}}
@keyframes fb{from{transform:translate(0,-125px)}50%{transform:translate(-2px,-62px)}to{transform:translate(0,0)}}
.tw{animation:tw 9s ease-in-out infinite}
@keyframes tw{0%,100%{opacity:1}50%{opacity:0.55}}
.au{animation:au 14s ease-in-out infinite}
@keyframes au{0%,100%{opacity:0.12;transform:translate(0,0)}50%{opacity:0.24;transform:translate(-4px,1px)}}
.au2{animation:au 18s ease-in-out infinite;animation-delay:-7s}
.bob{animation:bob 2.4s steps(2) infinite}
@keyframes bob{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-1px)}}
.eye{transform-box:fill-box;transform-origin:center;animation:blink 5s steps(1) infinite}
@keyframes blink{0%,92%,100%{transform:scale(1,1)}94%{transform:scale(1,0.34)}}
.lt{animation:lt 6s ease-in-out infinite}
@keyframes lt{0%,100%{opacity:1}50%{opacity:0.7}}
.flick{animation:fl 8s ease-in-out infinite}
@keyframes fl{0%,100%{opacity:1}50%{opacity:0.85}}
.smoke{animation:sm 8s steps(16) infinite;opacity:0}
@keyframes sm{0%{transform:translate(0,0);opacity:0.7}100%{transform:translate(5px,-18px);opacity:0}}
.wad{animation:bob 0.8s steps(2) infinite}
.pwalk{animation:pw 26s steps(52) infinite}
@keyframes pw{0%{transform:translate(0,0)}45%,50%{transform:translate(16px,0)}95%,100%{transform:translate(0,0)}}
.pflip{transform-box:fill-box;transform-origin:center;animation:pf 26s steps(1,end) infinite}
@keyframes pf{0%{transform:scale(1,1)}50%{transform:scale(-1,1)}100%{transform:scale(-1,1)}}
.shoot{animation:shoot 23s linear infinite;opacity:0}
@keyframes shoot{0%{transform:translate(0,0);opacity:0}1%{opacity:1}6%{transform:translate(-50px,22px);opacity:0}100%{transform:translate(-50px,22px);opacity:0}}
.sleigh{animation:sl 50s linear infinite;transform:translate(210px,60px)}
@keyframes sl{0%{transform:translate(210px,60px)}15%{transform:translate(140px,50px)}30%{transform:translate(70px,46px)}45%{transform:translate(0px,52px)}55%{transform:translate(-40px,58px)}100%{transform:translate(-40px,58px)}}
</style>
<defs>${ditherDefs}</defs>
<!-- sky -->
${skyBands}${skyDither}
<g class="au" opacity="0.18">${aurora(30, 6, 16, 0.5, '#3fd49a', 2)}</g>
<g class="au2" opacity="0.18">${aurora(38, 5, 21, 2.2, '#5fb3e0', 2)}</g>
${stars}
${shooter}
${lightString}
${moon}
${sleigh}
<!-- land -->
${hill(92, 5, 23, 0.8, '#1a2d33', '#2a4049')}
${pines}
${hill(104, 3, 17, 2.1, '#223b38', '#3a5a55')}
${smoke}
${cabin}
${hill(113, 2, 29, 1.3, '#cdd9de', '#eef3f5')}
<rect x="0" y="118" width="200" height="7" fill="#dfe8ec"/>
${lamp}${penguin}
<!-- snow -->
${flakes}
<!-- corner -->
<svg x="0" y="0" width="200" height="125" viewBox="0 0 200 125" preserveAspectRatio="xMaxYMax meet">${corner}</svg>
</svg>`

// ---------------------------------------------------------------------------
// Ses: rüzgar, şömine çıtırtısı, uzaktan kızak çanı. Tıklayınca pentatonik çan.
// ---------------------------------------------------------------------------
const SOUND: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'pink', drone: true, gain: 0.16, filter: { type: 'lowpass', hz: 520 }, tremolo: { hz: 0.07, depth: 0.6 } },
      { wave: 'crackle', scatter: 2.5, gain: 0.08, filter: { type: 'lowpass', hz: 2400 } },
      { wave: 'bell', notes: ['E6', 'G6', 'B6'], scatter: 0.04, step: 0.09, gain: 0.05, release: 1.2 },
    ],
    reverb: 0.35,
  },
  cues: {
    send: { layers: [{ wave: 'square', notes: ['C6'], gain: 0.12, release: 0.08, filter: { type: 'lowpass', hz: 3000 } }] },
    done: { layers: [{ wave: 'bell', notes: ['G5', 'B5', 'D6', 'G6'], step: 0.09, gain: 0.25, release: 0.9 }], reverb: 0.3 },
    error: { layers: [{ wave: 'square', notes: ['E4', 'C4'], step: 0.12, gain: 0.14, release: 0.15 }] },
    click: { layers: [{ wave: 'bell', notes: ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6'], gain: 0.22, release: 0.8 }], reverb: 0.3 },
  },
}

// ---------------------------------------------------------------------------
// Stil: köşeli, sert gölgeli 8-bit kutular.
// ---------------------------------------------------------------------------
const STYLE: ThemeStyle = {
  Heading: { fontFamily: ['mono'], letterSpacing: 0.5 },
  UserMessage: {
    backgroundColor: '#2a2523',
    borderColor: '#d97757',
    borderWidth: 2,
    radius: 0,
    padding: 12,
    shadow: { x: 4, y: 4, blur: 0, color: '#0b1014' },
  },
  AssistantMessage: {
    backgroundColor: '#1e282c',
    borderColor: '#2f8a52',
    borderWidth: 2,
    radius: 0,
    padding: 12,
    shadow: { x: 4, y: 4, blur: 0, color: '#0b1014' },
  },
  ToolUse: { color: '#cbd6d1', backgroundColor: '#202a2e', radius: 0, paddingX: 8 },
}

const BASE: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'noel-8bit', glass: { blur: 10, tint: '#1a2327', opacity: 0.72 } },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    let set
    try {
      set = await $.theme.set({ ...BASE, sound: SOUND, style: STYLE })
    } catch (error) {
      $.ui.log(String(error))
      try {
        set = await $.theme.set({ ...BASE, style: STYLE })
      } catch (error2) {
        $.ui.log(String(error2))
        set = await $.theme.set(BASE)
      }
    }
    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    return <Svg source={SCENE} alt="8-bit Noel gecesi: kuzey ışıkları, yanan pencereli kulübe, süslü ağaç ve Noel şapkalı Clawd" />
  })
}
