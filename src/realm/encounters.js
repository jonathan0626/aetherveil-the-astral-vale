import { spirits, recruit } from './bond.js'
import { surface, seals, home, falls, silkFord, clamp } from './valley.js'
import { notesLit } from './windweave.js'
import { range } from './journey.js'

function point(type, x, z, en, zh, height = 0) {
  return { type, x, y: surface(x, z) + height, z, en, zh }
}
const nest = (id, x, z, area, story, steps, secret = {}) => {
  const d = spirits.find((d) => d.id === id)
  const den = {
    ...d,
    ...point('den', x, z, d.en, d.zh),
    hue: d.tint,
    area,
    story,
    steps,
    ...secret,
  }
  for (const step of steps) Object.assign(step, { owner: id, hue: d.tint })
  return den
}
const tune = (x, z, sequence) => ({
  ...point('tune', x, z, 'Echo the melody', '回應鳴唱'),
  sequence,
})
const flight = (x, z, h, en, zh) => point('fly', x, z, en, zh, h)
const bloom = (x, z) => point('bloom', x, z, 'Cast Wildbloom', '施放繁花之息')
const nova = (x, z) => point('nova', x, z, 'Cast Resonance', '施放星鈴共鳴')
const ridge = point('ridge', 0, -151, 'North ridge', '北山稜線')

export const dens = [
  nest(
    'lumen',
    -0.5,
    63.5,
    home,
    [
      'A little dragon keeps looking up at the banners. Ring a chime so it can find its voice.',
      '幼龍抬頭望著雙旗，張嘴卻發不出聲音。讓牠聽一聲星鈴吧。',
    ],
    [point('chime', 0, 66, 'Resonate and collect a chime', '共鳴並拾起星鈴')],
  ),
  nest(
    'fox',
    -127,
    10,
    seals[1],
    [
      'A fox nudges a bare branch towards you. Bring back its last petal and coax it into bloom.',
      '花狐推來一枝枯藤。找回飄落的最後一片花瓣，讓紫藤再開一次。',
    ],
    [point('mote', -128, 17, 'Gather the lost petal', '拾起落花'), bloom(-127, 10)],
  ),
  nest(
    'owl',
    133,
    -81,
    seals[4],
    [
      'A snow owl calls into the ravine. Remember the four notes and answer in kind.',
      '雪鴞的鳴唱在裂谷間迴盪。記住四個音，依序回應牠。',
    ],
    [tune(133, -81, [1, 0, 2, 1])],
  ),
  nest(
    'ray',
    122,
    92,
    seals[3],
    [
      'A ray traces a route in the sea mist. Take to your broom and fly through both rings.',
      '星魟在海霧中畫出一條航線。騎上掃帚，依序穿過兩道光環。',
    ],
    [
      flight(140, 99, 6, 'Fly through the tide ring', '飛越潮環'),
      flight(151, 82, 10, 'Climb into the sun ring', '爬升穿過日環'),
    ],
  ),
  nest(
    'hare',
    -171,
    -88,
    falls,
    [
      'The moon has split in the water. Gather both reflections and sing them whole with Resonance.',
      '水中的月亮碎了。拾回兩道月影，在水簾後用星鈴共鳴讓月亮重圓。',
    ],
    [
      point('mote', -166, -78, 'Catch the first reflection', '拾起上弦月影'),
      point('mote', -176, -77, 'Catch the second reflection', '拾起下弦月影'),
      nova(-171, -88),
    ],
    {
      title: ['Moonlit tracks', '月下足跡'],
      rumor: [
        'Carry three chimes behind Moonveil Falls at night.',
        '帶著三枚星鈴，在夜裡走進月瀑的水簾後方。',
      ],
      appears: (s) => s.night && s.chimes.size >= 3,
    },
  ),
  nest(
    'ember',
    -103,
    145,
    seals[2],
    [
      'Carry the last embers through two updrafts, then return to answer the phoenix’s song.',
      '沿兩道上升氣流帶回最後的餘火，再用鳴唱喚回火鳳。',
    ],
    [
      flight(-106, 136, 8, 'Ride the first updraft', '穿過第一道焰環'),
      flight(-99, 125, 14, 'Ascend the fire spiral', '攀升穿過焰環'),
      tune(-103, 145, [0, 2, 1, 0, 1, 2]),
    ],
    {
      title: ['Out of the ashes', '灰燼之歌'],
      rumor: [
        'Defeat the Emberfield boss. Search west of the Sun Dial by day.',
        '擊敗餘燼原野首領，白晝時往日晷西側尋找。',
      ],
      appears: (s) => !s.night && s.victories.has('ember'),
    },
  ),
  nest(
    'hart',
    -33,
    -151,
    ridge,
    [
      'A tiny antler brushes your hand. Wake the seedbed, follow the green spark and ring it home.',
      '幼鹿輕觸你的手心。喚醒種子，跟隨翠綠的星火，最後用共鳴把它送回家。',
    ],
    [
      bloom(-33, -151),
      point('mote', -47, -147, 'Gather the heartseed', '拾取森心種子'),
      point('mote', -39, -145, 'Catch the green spark', '追上翠綠星火'),
      nova(-33, -151),
    ],
    {
      title: ['The fifth root', '第五道年輪'],
      rumor: [
        'Light all five seals. Follow the north ridge west from the court.',
        '點亮五枚星印，沿王庭正北方山稜往西走。',
      ],
      appears: (s) => s.found.size === seals.length,
    },
  ),
  nest(
    'silkmoth',
    1543,
    241,
    silkFord,
    [
      'A silver thread trails from one torn wing. Wake the flowers by the dyes, catch the thread and ring it back into place.',
      '一縷銀絲從翅尖的裂口垂下。喚醒染架旁的花，拾起月絲，再用星鈴把它織回翅上。',
    ],
    [
      point('bloom', 1538, 223, 'Cast Wildbloom by the dyes', '在染架旁施放繁花之息'),
      point('mote', 1535, 241, 'Gather the moon thread', '拾起月絲'),
      nova(1543, 241),
    ],
    {
      title: ['A silver hem', '月色滾邊'],
      rumor: [
        'Ring the three bells at Cloudloom Spire. Search southeast of the Silk Mill at night.',
        '敲響雲織天塔的三枚鈴，入夜後到緋絹風磨東南方找找。',
      ],
      appears: (s) => s.night && notesLit(s) === 3,
    },
  ),
]
export const denFor = (id) => dens.find((d) => d.id === id)
export function readTasks(raw, friends, journal) {
  const clean = {}
  for (const d of dens) {
    const n = raw?.[d.id]
    // Permanent requirements must still hold. Time of day may change mid-trial.
    if (
      journal &&
      d.rare &&
      !d.appears({ ...journal, night: true }) &&
      !d.appears({ ...journal, night: false })
    )
      continue
    if (journal && d.id === 'lumen' && n > 1 && !journal.chimes.size) continue
    if (!friends.has(d.id) && Number.isInteger(n) && n > 0 && n <= d.steps.length + 1)
      clean[d.id] = n
  }
  return clean
}
export const visibleInWild = (s, d) =>
  !s.recovering?.has(d.id) && !s.friends.has(d.id) && (!d.rare || !!s.tasks[d.id] || d.appears(s))
export const canGreet = (s, d, p) => visibleInWild(s, d) && range(p, d) < 4.8
export function nearbyDen(s, p, radius = 38) {
  for (const d of dens) {
    if ((p.x - d.x) ** 2 + (p.z - d.z) ** 2 + (p.y - d.y) ** 2 < radius ** 2 && visibleInWild(s, d))
      return d
  }
}
export const stepFor = (s, d) => d.steps[s.tasks[d.id] - 1]
export const phaseOf = (s, d) =>
  d.id === 'lumen' && s.chimes.size
    ? 'ready'
    : !s.tasks[d.id]
      ? 'offer'
      : stepFor(s, d)
        ? 'active'
        : 'ready'
// Keep unvisited secret dens off the compass. Only a general landmark is disclosed.
export function objective(s, d) {
  if (!s.tasks[d.id] && d.rare) return d.area
  const step = stepFor(s, d)
  return step && step.type !== 'tune' ? step : d
}
export function pending(s) {
  const den = dens.find((d) => s.tasks[d.id])
  return den && objective(s, den)
}
export function accept(s, d, p) {
  if (!canGreet(s, d, p) || phaseOf(s, d) !== 'offer') return false
  s.tasks[d.id] = 1
  return true
}
export function invite(s, d, p) {
  if (!canGreet(s, d, p) || phaseOf(s, d) !== 'ready') return false
  delete s.tasks[d.id]
  return recruit(s, d.id)
}
// At broom speed a single frame can span a whole ring. Test the closest
// point on this movement segment without extending it past either end.
function crosses(from, to, step, radius) {
  const dx = to.x - from.x,
    dy = to.y - from.y,
    dz = to.z - from.z
  const length2 = dx * dx + dy * dy + dz * dz
  if (!length2) return false
  const x = step.x - from.x,
    y = step.y - from.y,
    z = step.z - from.z
  const t = clamp((x * dx + y * dy + z * dz) / length2, 0, 1)
  return (x - t * dx) ** 2 + (y - t * dy) ** 2 + (z - t * dz) ** 2 < radius ** 2
}
export function advance(s, d, p, action = 'move', notes, previous) {
  const step = stepFor(s, d)
  if (!step || !visibleInWild(s, d)) return false
  const near = range(p, step)
  if (!Number.isFinite(near)) return false
  switch (step.type) {
    case 'chime':
      if (!s.chimes.size) return false
      break
    case 'tune':
      if (
        near >= 4.8 ||
        action !== 'tune' ||
        !Array.isArray(notes) ||
        notes.length !== step.sequence.length ||
        !step.sequence.every((n, i) => n === notes[i])
      )
        return false
      break
    case 'fly':
      if (!p.flying) return false
      if (
        near >= 3.6 &&
        !(action === 'move' && previous?.flying && crosses(previous, p, step, 3.6))
      )
        return false
      break
    case 'mote':
      if (near >= 3 && !(action === 'move' && previous && crosses(previous, p, step, 3)))
        return false
      break
    default:
      if (action !== step.type || near >= 5.5) return false
  }
  s.tasks[d.id]++
  return true
}
