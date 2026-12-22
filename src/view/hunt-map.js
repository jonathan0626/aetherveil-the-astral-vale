import { bedOutline, gardenBeds, gardenSites, parkBounds, parkFountain, parkGate } from '../garden/layout.js'

function svg(name, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name)
  for (const [attr, value] of Object.entries(attrs)) node.setAttribute(attr, value)
  return node
}

function marker(kind, { x = 0, z = 0, yaw } = {}) {
  const mark = svg('g', { class: kind, transform: `translate(${x} ${z})` })
  if (kind === 'pilot') {
    // Yaw zero faces south. The legend symbol always points up.
    const angle = yaw == null ? 0 : 180 - (yaw * 180) / Math.PI
    mark.append(svg('path', { d: 'M0 -1 L.77 .77 L0 .47 L-.77 .77 Z', transform: `rotate(${angle})` }))
  } else if (kind === 'found') {
    mark.append(svg('circle', { r: 0.7 }), svg('path', { d: 'M-.31 0 l.22 .24 .43 -.47' }))
  } else {
    if (kind === 'next') mark.append(svg('circle', { r: 1.24 }))
    mark.append(svg('path', { d: 'M0 -.88 Q.14 -.14 .82 0 Q.14 .14 0 .88 Q-.14 .14 -.82 0 Q-.14 -.14 0 -.88' }))
  }
  return mark
}

function garden() {
  // One SVG unit per metre. +X is right and +Z is down, just like the flight controls.
  const { minX, maxX, minZ, maxZ } = parkBounds
  const width = maxX - minX
  const height = maxZ - minZ
  const map = svg('svg', {
    viewBox: `${minX - 1.4} ${minZ - 1.4} ${width + 2.8} ${height + 2.8}`,
    role: 'img',
  })
  const ground = svg('g', { class: 'garden' })
  ground.append(svg('rect', { x: minX, y: minZ, width, height, rx: 1.8 }))
  for (const { x, z, r } of gardenSites) ground.append(svg('circle', { cx: x, cy: z, r }))
  for (const bed of gardenBeds) ground.append(svg('polygon', { points: bedOutline(bed).join(' ') }))
  const { x, z, radius } = parkFountain
  ground.append(
    svg('circle', { class: 'pool', cx: x, cy: z, r: radius }),
    svg('circle', { class: 'ripple', cx: x, cy: z, r: radius * 0.75 }),
    svg('path', { d: `M${parkGate.x - 1.6} ${parkGate.z} h3.2` }),
  )
  const north = svg('text', { x: 0, y: minZ + 0.43, 'text-anchor': 'middle' })
  north.textContent = 'N'
  map.append(ground, north)
  return map
}

function description({ x, z, target }, zh) {
  if (!target) return zh ? '已找到所有星星。' : 'All stars found.'
  const dx = target.x - x
  const dz = target.z - z
  const distance = Math.hypot(dx, dz).toFixed(1)
  if (distance === '0.0') return zh ? '已抵達目標位置，請調整高度。' : 'At the next star. Adjust altitude.'
  const directions = zh
    ? ['北', '東北', '東', '東南', '南', '西南', '西', '西北']
    : ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']
  const direction = directions[(Math.round((Math.atan2(dx, -dz) * 4) / Math.PI) + 8) % 8]
  return zh ? `下一顆星在${direction}方，水平距離 ${distance} 公尺。` : `Next star is ${distance} metres ${direction} of you.`
}

export function huntMap(flight, lang) {
  const zh = lang === 'zh'
  const { stars, target, x, z } = flight
  const figure = document.createElement('figure')
  figure.className = 'hunt-map'
  const map = garden()
  map.setAttribute('aria-label', description(flight, zh))
  if (target) map.append(svg('line', { x1: x, y1: z, x2: target.x, y2: target.z }))
  for (const star of stars) {
    map.append(marker(star.collected ? 'found' : star === target ? 'next' : 'star', star))
  }
  map.append(marker('pilot', flight))

  const legend = document.createElement('figcaption')
  function label(kind, text) {
    const item = document.createElement('span')
    const icon = svg('svg', { viewBox: '-1.4 -1.4 2.8 2.8', 'aria-hidden': true })
    icon.append(marker(kind))
    item.append(icon, text)
    legend.append(item)
  }
  const found = stars.filter((s) => s.collected).length
  label('pilot', zh ? '你的位置' : 'You')
  if (target) label('next', zh ? '下一顆' : 'Next star')
  label('star', `${zh ? '剩餘' : 'Left'} ${stars.length - found}`)
  label('found', `${zh ? '已收集' : 'Found'} ${found}`)
  figure.append(map, legend)
  return figure
}
