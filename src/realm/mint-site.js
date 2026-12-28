import { falls } from './valley.js'

// The herb bed is modelled in the grotto's local coordinate system.
export const mintBed = { x: -2.6, z: 4 }
export const moonMint = {
  id: 'moonMint',
  x: falls.x + mintBed.x,
  y: falls.y,
  z: falls.z + mintBed.z,
  en: 'Moon mint',
  zh: '月薄荷',
  hue: 0x98fff0,
}

// Two visits, in either order. Keep cuttings separate from tradeable stock.
export const harvests = [
  {
    id: 'leaf',
    item: 'mint',
    name: ['Sunleaf', '向陽葉'],
    action: ['Pick a sunleaf', '採下向陽葉'],
    line: [
      'See the silver edge? Tear the leaf once, then let it steep. Here, a cup for the road.',
      '看見葉緣的銀線了嗎？把葉子對撕一次，浸一會兒就好。來，這杯給你路上喝。',
    ],
  },
  {
    id: 'flower',
    item: 'dew',
    name: ['Night bloom', '月夜花'],
    action: ['Gather a night bloom', '採下月夜花'],
    line: [
      'You kept the petals closed! There’s a bead of moonlight inside each one. Hold the vial steady.',
      '你讓花苞一路合著呢！每片花瓣都藏了一滴月光。來，幫我拿穩這只瓶子。',
    ],
  },
]

export function hasCutting(s) {
  return harvests.some(({ id }) => s.mintBed?.[id] === 'picked')
}

export function readMint(s, raw) {
  if (!s.places.has(falls.id)) return
  for (const { id } of harvests) {
    if (raw?.[id] === 'picked' || (raw?.[id] === 'brewed' && s.met?.includes('fox'))) {
      s.mintBed ??= {}
      s.mintBed[id] = raw[id]
    }
  }
}

export function ripeMint(s, p) {
  if (
    p.court ||
    p.flying ||
    p.landing ||
    !p.onGround ||
    Math.abs(p.y - moonMint.y) > 1 ||
    (p.x - moonMint.x) ** 2 + (p.z - moonMint.z) ** 2 > 3.1 ** 2 ||
    !s.places.has(falls.id)
  )
    return
  const cutting = harvests[Number(s.night)]
  if (!s.mintBed?.[cutting.id]) return cutting
}

export function pickMint(s, p) {
  const cutting = ripeMint(s, p)
  if (!cutting) return
  s.mintBed ??= {}
  s.mintBed[cutting.id] = 'picked'
  return cutting
}

export function canBrew(s, cutting) {
  if (
    !harvests.includes(cutting) ||
    !s.met?.includes('fox') ||
    s.mintBed?.[cutting.id] !== 'picked'
  )
    return false
  const n = s.stock[cutting.item] ?? 0
  return Number.isInteger(n) && n >= 0 && n < 99
}

export function brew(s, cutting) {
  if (!canBrew(s, cutting)) return false
  s.stock[cutting.item] = (s.stock[cutting.item] ?? 0) + 1
  s.mintBed[cutting.id] = 'brewed'
  return true
}
