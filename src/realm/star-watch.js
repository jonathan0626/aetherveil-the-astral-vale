import { moonsail } from './valley.js'

// The only persistent state is the route through the two prisms and
// the reward. A flight and a half-turned instrument belong to this visit.
const stages = { chart: 0, west: 1, east: 2, ready: 3, called: 7, kept: 7 }
export const rayNames = {
  comet: {
    name: ['Comet', '小彗星'],
    meaning: ['For that silver trail', '銀亮的尾跡'],
    reply: [
      'Comet it is. I’ll draw the tail in silver ink.',
      '小彗星，就這麼定了。我要用銀墨水畫牠的尾巴。',
    ],
  },
  ripple: {
    name: ['Ripple', '漣漪'],
    meaning: ['For those gentle wings', '輕柔的雙翼'],
    reply: [
      'Ripple. My mother called the sky a lake turned upside down. She would have loved that.',
      '漣漪。媽媽常說天空是一座倒過來的湖，她一定會喜歡這個名字。',
    ],
  },
}
export function readChart(s, value, name) {
  if (
    s.places.has(moonsail.id) &&
    s.met?.includes('luma') &&
    typeof value === 'string' &&
    Object.hasOwn(stages, value)
  )
    s.chart = value
  if (s.chart === 'kept')
    s.rayName = typeof name === 'string' && Object.hasOwn(rayNames, name) ? name : 'comet'
}
export const prismLights = (s) => stages[s?.chart] ?? 0
export function chartStep(s) {
  const lines = {
    chart: ['Light both prisms beside the dome.', '點亮穹頂兩側的稜鏡。'],
    west: ['Light the amber prism to the east.', '點亮東側的琥珀稜鏡。'],
    east: ['Light the blue prism to the west.', '點亮西側的湛藍稜鏡。'],
    ready: ['Align the central astrolabe.', '到中央校準星盤。'],
    called: ['Return to Luma · 16:00–08:00', '找露瑪領取謝禮 · 16:00–08:00'],
    kept: ['Complete', '已完成'],
  }
  return (lines[s.chart] ?? ['Meet Luma · 16:00–08:00', '與露瑪交談 · 16:00–08:00'])[+s.zh]
}
function onTerrace(p) {
  return (
    !p.court &&
    p.onGround &&
    !p.flying &&
    !p.landing &&
    Math.abs(p.y - moonsail.y) < 1.5 &&
    (p.x - moonsail.x) ** 2 + (p.z - moonsail.z) ** 2 < 40 ** 2
  )
}
export function stargazeHint(s, p) {
  if (onTerrace(p) && s.chart !== 'kept') return chartStep(s)
}
const prompts = {
  east: ['Light amber prism', '點亮琥珀稜鏡'],
  west: ['Light blue prism', '點亮湛藍稜鏡'],
  focus: ['Align the astrolabe', '校準星盤'],
  call: ['Call the star rays', '召喚星海魟'],
}
// The dial, the interaction test and the last few metres of the star trail
// refer to the same two physical prisms, including on a reversed approach.
const prism = (side, x, hue) => ({
  x: moonsail.x + x, y: moonsail.y, z: moonsail.z + 3, type: 'path', hue,
  en: prompts[side][0], zh: prompts[side][1],
})
export const prisms = { west: prism('west', -10, 0x83dcff), east: prism('east', 10, 0xffbc61) }
const near = (p, v, r) => (p.x - v.x) ** 2 + (p.z - v.z) ** 2 < r * r
export function instrument(s, p) {
  if (!s.chart || !onTerrace(p) || !s.places.has(moonsail.id) || !s.met?.includes('luma')) return
  const bits = prismLights(s)
  if (bits >= 3 && near(p, moonsail, 3.1)) return bits === 3 ? 'focus' : 'call'
  if (!(bits & 1) && near(p, prisms.west, 3)) return 'west'
  if (!(bits & 2) && near(p, prisms.east, 3)) return 'east'
}
export function starPrompt(s, p, calling = false) {
  const action = instrument(s, p)
  if (action === 'call' && calling) return
  return prompts[action]?.[+s.zh]
}
export function lightPrism(s, p) {
  const side = instrument(s, p)
  if (side !== 'west' && side !== 'east') return false
  s.chart = s.chart === 'chart' ? side : 'ready'
  return true
}
export function collectPrisms(s) {
  const count = s.stock?.prism ?? 0
  if (
    s.chart !== 'called' ||
    !s.places.has(moonsail.id) ||
    !s.met?.includes('luma') ||
    !Number.isSafeInteger(count) ||
    count < 0 ||
    count > 97
  )
    return false
  s.stock ??= {}
  s.stock.prism = count + 2
  s.chart = 'kept'
  return true
}

// Every tile advances by one eighth turn. The breaks in the brass rings
// and the brighter, pointed ends make north unambiguous even in greyscale.
export function starDial() {
  const stops = [5, 6, 3]
  const aligned = () => stops.every((v) => v === 0)
  return {
    stops,
    aligned,
    turn(i, dir = 1) {
      if (
        !Number.isInteger(i) ||
        i < 0 ||
        i >= 3 ||
        Math.abs(dir) !== 1 ||
        !Number.isInteger(dir) ||
        aligned()
      )
        return false
      stops[i] = (stops[i] + dir + 8) % 8
      return true
    },
  }
}
export function inviteRays(s, p, dial) {
  const action = instrument(s, p)
  if (action === 'call') return true
  if (action !== 'focus' || !dial?.aligned()) return false
  s.chart = 'called'
  return true
}
