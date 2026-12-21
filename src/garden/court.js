import {
  parkGate,
  parkLamps,
  parkBenches,
  gardenSites,
  gardenBeds,
  bedOutline,
  parkTrees,
} from './layout.js'

const tau = 2 * Math.PI
// Radii are in world metres. The light pass follows these exact inlays.
export const inlays = [3.45, 5.48]
export const meadowSites = [
  [-9.6, -8],
  [-7.83, -10.73],
  [-0.79, -8.78],
  [0.6, -10.65],
  [10.13, -5.34],
  [7.79, -3.16],
  [9.52, -0.83],
  [-11.01, 1.82],
  [9.61, 7.04],
  [7.77, 9.86],
  [-9.26, 8.65],
  [-8.37, 7.52],

  [-2.94, 7.33],
  [2.94, 7.33],
]
const gold = '#ca924a',
  silver = '#ffe6a3',
  lapis = '#20505c',
  teal = '#317879'
const stone = ['#e4d9bd', '#e1dbc9', '#eadfc7', '#ebe1ce', '#ded8c5']
const opal = ['#9bb9b2', '#abc8be', '#bad1c1', '#9dbab0', '#a3bbb2']

// Rasterise once, in the shared ground texture. In particular, no
// individual draw or shadow caster per stone, star, or strand of brass.
export function paintCourt(c, w, h) {
  let seed = 321
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  c.save()
  c.translate(w / 2, h / 2)
  c.scale(w / 26, h / 26)
  function line(tint, width) {
    c.strokeStyle = tint
    c.lineWidth = width
    c.stroke()
  }
  function fill(tint) {
    c.fillStyle = tint
    c.fill()
  }
  function arc(r, color, width, a = 0, b = tau) {
    c.beginPath()
    c.arc(0, 0, r, a, b)
    line(color, width)
  }
  function dot(x, z, r, color) {
    c.beginPath()
    c.arc(x, z, r, 0, tau)
    fill(color)
  }
  function star(x, z, w, h, ink) {
    c.beginPath()
    c.moveTo(x, z - h)
    c.quadraticCurveTo(x + w * 0.15, z - h * 0.17, x + w, z)
    c.quadraticCurveTo(x + w * 0.15, z + h * 0.17, x, z + h)
    c.quadraticCurveTo(x - w * 0.15, z + h * 0.17, x - w, z)
    c.quadraticCurveTo(x - w * 0.15, z - h * 0.17, x, z - h)
    fill(ink)
  }
  function rim(r, width) {
    arc(r, lapis, width + 0.115)
    arc(r, gold, width + 0.064)
    arc(r, silver, width + 0.022)
    arc(r, teal, width)
    arc(r, lapis, width * 0.69)
  }
  function rose(x, z, r) {
    c.save()
    c.translate(x, z)
    c.scale(r, r)
    dot(0, 0, 1, lapis)
    arc(0.92, silver, 0.048)
    arc(0.65, gold, 0.034)
    for (let i = 0; i < 8; i++) {
      const y = i % 2 ? 0.57 : 0.86
      c.rotate(tau / 8)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-0.16, 0.22)
      c.lineTo(0, y)
      fill(silver)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(0.16, 0.22)
      c.lineTo(0, y)
      fill(gold)
    }
    dot(0, 0, 0.165, lapis)
    dot(0, 0, 0.1, '#a1ffea')
    c.restore()
  }
  function paving(inner, outer, rows, colors) {
    for (let i = 0; i < rows; i++) {
      const r = inner + ((outer - inner) * (i + 0.5)) / rows
      const n = 8 * Math.round((r * tau) / 6.8),
        step = tau / n
      const rings = colors.map(() => [])
      for (let j = 0; j < n; j++)
        rings[Math.floor(random() * colors.length)].push((j + (i % 2) * 0.5) * step)
      rings.forEach((angles, k) => {
        c.beginPath()
        for (const a of angles) {
          const b = a + 0.012 / r
          c.moveTo(r * Math.cos(b), r * Math.sin(b))
          c.arc(0, 0, r, b, a + step - 0.012 / r)
        }
        line(colors[k], (outer - inner) / rows - 0.019)
      })
      arc(r + ((outer - inner) / rows) * 0.5 - 0.018, '#fff5e3aa', 0.015)
    }
  }

  // Warm-toned limestone cut in alternating courses. Pattern coordinates
  // stay fixed in the garden, so two curving walks share the same joints.
  // The tile is only used to draw the atlas and isn't uploaded to WebGL.
  function ashlar() {
    if (typeof DOMMatrix === 'undefined' || typeof c.createPattern !== 'function') return stone[1]
    const tile = document.createElement('canvas')
    tile.width = 384
    tile.height = 240
    const t = tile.getContext('2d')
    t.fillStyle = '#b8aa91'
    t.fillRect(0, 0, 384, 240)
    for (let j = 0; j < 6; j++) {
      const cuts = [0, 59, 145, 212, 303, 384]
      for (let k = 0; k < 5; k++) {
        const width = cuts[k + 1] - cuts[k] - 1.2,
          y = j * 40
        const tint = stone[Math.floor(random() * stone.length)]
        const left = cuts[k] + (j % 2 ? 31 : 0) + 0.6
        for (const x of left + width > 384 ? [left, left - 384] : [left]) {
          t.beginPath()
          t.roundRect(x, y + 0.6, width, 38.8, 2)
          t.fillStyle = tint
          t.fill()
          t.fillStyle = '#fffae592'
          t.fillRect(x + 2, y + 1, width - 4, 1.4)
          t.fillStyle = '#9c896a34'
          t.fillRect(x + 1, y + 37.8, width - 2, 1.2)
        }
      }
    }
    for (let j = 0; j < 1100; j++) {
      t.fillStyle = j % 2 ? '#fff8ea33' : '#80674612'
      t.fillRect(random() * 384, random() * 240, 1 + random() * 3, 0.9)
    }
    const pattern = c.createPattern(tile, 'repeat')
    if (!pattern?.setTransform) return stone[1]
    pattern.setTransform(new DOMMatrix().rotate(-17).scale(0.0118))
    return pattern
  }
  const pavingStone = ashlar()
  function wash(x, z, r, tint) {
    const fade = c.createRadialGradient(x, z, 0.03, x, z, r)
    fade.addColorStop(0, tint)
    fade.addColorStop(1, tint.slice(0, 7) + '00')
    c.fillStyle = fade
    c.fillRect(x - r, z - r, 2 * r, 2 * r)
  }
  // Directional, soft-edged silhouettes share the same sun direction as the
  // scene. Work in world units, so a lower-resolution atlas stays registered.
  function shade(x, z, rx, rz, tint, angle = 0, solid = 0.42) {
    c.save()
    c.translate(x, z)
    c.rotate(angle)
    c.scale(rx, rz)
    const falloff = c.createRadialGradient(0, 0, solid, 0, 0, 1)
    falloff.addColorStop(0, tint)
    falloff.addColorStop(1, tint.slice(0, 7) + '00')
    c.fillStyle = falloff
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  // Light catches the moss in clearings. The dark patches and clover
  // stay by the perimeter and away from the centre of the walk.
  const lawn = c.createRadialGradient(0, 0, 5, 0, 0, 17)
  ;['#93d981', '#5ab66d', '#267e69', '#174e53'].forEach((v, i) => lawn.addColorStop(i / 3, v))
  c.fillStyle = lawn
  c.fillRect(-13, -13, 26, 26)
  for (const [x, z, r] of [
    [-9, -8, 4],
    [10, -3, 4],
    [0, -10, 4],
    [-8, 8, 3],
    [7, 9, 4],
    [-3, 7.72, 2.1],
    [3, 7.72, 2.1],
  ]) {
    wash(x, z, r, '#efd77d58')
  }
  // Group each shade in one path rather than flushing thousands of flecks.
  for (const [i, tint] of ['#d7efa92b', '#10443538', '#ffe79738'].entries()) {
    c.beginPath()
    for (let j = 0; j < (i === 2 ? 880 : 1800); j++) {
      const x = random() * 26 - 13,
        z = random() * 26 - 13
      if (x * x + z * z < 34) continue
      const rx = 0.025 + random() * 0.1,
        rz = 0.016 + random() * 0.034
      const angle = 0.65 * Math.sin(x * 0.58 + z * 0.93) + random()
      c.moveTo(x + rx * Math.cos(angle), z + rx * Math.sin(angle))
      c.ellipse(x, z, rx, rz, angle, 0, tau)
    }
    fill(tint)
  }
  // Drifts of groundcover under the wildflowers and between the gate paths.
  for (const [x, z] of meadowSites) {
    shade(x, z, 1.72, 1.22, '#08564161', -0.15, 0.22)
    c.beginPath()
    for (let j = 0; j < 83; j++) {
      const a = j * 2.39996,
        r = 1.52 * Math.sqrt(random())
      const px = x + r * Math.cos(a),
        pz = z + r * 0.69 * Math.sin(a)
      const d = random() * 0.1 + 0.028
      c.moveTo(px + d * Math.cos(a), pz + d * Math.sin(a))
      c.ellipse(px, pz, d, 0.036, a, 0, tau)
    }
    fill('#9bd97e78')
  }
  // Rosettes of clover clustered near a bole read as ground cover in
  // close-ups. One baked penumbra per tree anchors even the sunless scene.
  for (const [index, [x, z]] of parkTrees.entries()) {
    wash(x, z, 2.3, '#092e33b3')
    for (let j = 0; j < 48; j++) {
      const a = random() * tau,
        d = 0.38 + random() * 1.46,
        xx = x + d * Math.sin(a),
        zz = z + d * Math.cos(a)
      c.beginPath()
      c.ellipse(xx, zz, 0.15, 0.063, a, 0, tau)
      fill(j % 3 ? '#164f4096' : '#8caf6359')
      if (j % 3) continue
      star(xx, zz, 0.061, 0.086, index === 1 || index === 4 ? '#d8c1f3cd' : '#fff3bcd6')
    }
  }
  // All pavement shares a clipping path so even a shifted tree or a bed
  // crossing a spoke keeps its planting footprint.
  c.save()
  c.beginPath()
  c.rect(-13, -13, 26, 26)
  for (const b of gardenBeds) {
    bedOutline(b).forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)))
    c.closePath()
  }
  for (const [x, z] of parkTrees) {
    c.moveTo(x + 0.68, z)
    c.arc(x, z, 0.68, 0, tau)
    c.closePath()
  }
  c.clip('evenodd')
  // Sinuous approaches lead to individual courtyards. Strokes share a
  // stone pattern so adjacent paths meet without overlapping edge lines.
  const walks = [
    [
      [0, 4.8],
      [0, 7.3],
      [0, 9.5],
      [0, 13],
    ],
    [
      [-2.85, 4.1],
      [-8, 6],
      [-6.1, 9.3],
      [-3.8, 10],
    ],
    [
      [3.09, 4.2],
      [7.6, 6.21],
      [6.47, 8.88],
      [3.8, 10],
    ],
    [
      [-4.62, 0.22],
      [-8.35, -0.4],
      [-7.36, 3.3],
      [-9.46, 4.56],
    ],
    [
      [-4.45, -0.43],
      [-8.1, -1.07],
      [-7.25, -4.65],
      [-10.26, -4.36],
    ],
    [
      [-0.44, -4.2],
      [-1.3, -7.6],
      [-4.15, -6.34],
      [-4.6, -10.2],
    ],
    [
      [0.16, -4.6],
      [1.38, -7.3],
      [4.79, -5.2],
      [5.78, -9.32],
    ],
    [
      [4.38, 0.28],
      [6.78, 0.4],
      [6.36, 3.36],
      [9.77, 2.93],
    ],
    [
      [-3.8, 10],
      [-0.96, 9],
      [0.96, 9],
      [3.8, 10],
    ],
  ]
  c.lineCap = 'round'
  function courtPaths(w) {
    c.beginPath()
    for (const [p, q, r, t] of walks) {
      c.moveTo(...p)
      c.bezierCurveTo(...q, ...r, ...t)
    }
    c.lineWidth = w
  }
  // Keep every border pass continuous through junctions. The narrow dark
  // curb, brass piping and chalk reveal are drawn outside the walkable area.
  const landings = [
    { x: -3.8, z: 10.8 },
    { x: 3.8, z: 10.8 },
  ]
  courtPaths(2.72)
  line('#143b3133', 2.72)
  line('#143b313d', 2.56)
  for (const b of gardenBeds) {
    c.beginPath()
    bedOutline(b).forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)))
    c.closePath()
    line('#143b313d', 0.57)
    line('#143b314a', 0.32)
  }
  for (const [width, col] of [
    [2.42, '#214e49'],
    [2.34, '#dfbc76'],
    [2.26, '#6a8177'],
    [2.1, '#f5e1b9'],
    [2.04, '#a19479'],
    [1.99, pavingStone],
  ]) {
    courtPaths(width)
    line(col, width)
    for (const p of gardenSites) dot(p.x, p.z, p.r + 0.41 + (width - 2) * 0.5, col)
    for (const { x, z } of landings) {
      const ext = (width - 2) * 0.5
      c.beginPath()
      c.roundRect(x - 1.81 - ext, z - 1.89 - ext, 3.62 + 2 * ext, 2.58 + 2 * ext, 0.44 + ext)
      fill(col)
    }
  }
  c.lineCap = 'butt'
  // Radial half-setts mark each small forecourt. Leave the near side
  // open to the arriving visitor, including both landing pads.
  for (const p of gardenSites) {
    const radius = p.r + 0.39
    c.save()
    c.translate(p.x, p.z)
    c.rotate(-p.face)
    arc(radius - 0.112, '#91734a47', 0.185)
    arc(radius - 0.207, '#9c7b47', 0.025)
    arc(radius - 0.237, '#fff3d9', 0.032)
    const n = 8 * Math.round((tau * radius) / 5)
    for (let j = 0; j < n; j++) {
      c.rotate(tau / n)
      c.fillStyle = '#84644396'
      c.fillRect(-0.009, radius - 0.209, 0.018, 0.193)
    }
    c.restore()
    wash(p.x, p.z, radius, '#332d246e')
  }
  for (const { x, z } of landings) {
    wash(x, z, 1.65, '#45362850')
    rose(x, z - 0.52, 0.76)
    for (const side of [-1, 1]) {
      dot(x + side * 1.43, z - 1.5, 0.163, lapis)
      star(x + side * 1.43, z - 1.5, 0.097, 0.13, silver)
    }
  }
  // Real concentric courses share a subtle mortar line at the stone seams.
  arc(4.41, '#aa9b82', 2.88)
  paving(2.96, 5.85, 6, stone)
  paving(3.04, 3.42, 1, opal)
  for (const [i, r] of inlays.entries()) rim(r, [0.145, 0.22][i])
  arc(4.22, gold, 0.035)
  arc(4.27, '#fff6db', 0.033)
  // Faceted compass points outline the central court. Use offset half-rays so
  // the route to the well remains visually open from each direction.
  for (let i = 0; i < 16; i++) {
    c.rotate(tau / 16)
    const tip = i % 2 ? 4.18 : 4.83
    c.beginPath()
    c.moveTo(-0.34, 3.48)
    c.lineTo(0, tip)
    c.lineTo(0.34, 3.48)
    c.lineTo(0, 3.58)
    c.closePath()
    fill(teal)
    line(gold, 0.045)
    c.beginPath()
    c.moveTo(0, 3.65)
    c.lineTo(0, tip - 0.07)
    c.lineTo(0.23, 3.57)
    fill('#61a9a0')
    star(0, 3.8, 0.097, 0.155, silver)
    c.beginPath()
    c.moveTo(-1.08, 5.34)
    c.bezierCurveTo(-0.57, 5.4, -0.52, 4.89, 0, 4.89)
    c.bezierCurveTo(0.52, 4.89, 0.57, 5.4, 1.08, 5.34)
    line('#af8347', 0.04)
    if (i % 4 === 3) rose(0, 5.1, 0.33)
    else star(0, 5.13, 0.11, 0.17, teal)
  }
  c.restore()
  for (const [x, z] of parkTrees) {
    c.save()
    c.translate(x, z)
    dot(0, 0, 0.69, '#255348')
    arc(0.644, '#98845c', 0.061)
    for (let j = 0; j < 13; j++) {
      const a = (j * tau) / 13
      arc(0.642, j % 3 ? '#d5c49a' : '#b8b994', 0.086, a + 0.019, a + tau / 13 - 0.019)
    }
    c.restore()
  }
  // A high, soft key breaks up large unshaded areas without shadow maps.
  const azimuth = -Math.atan2(5, 7)
  for (const [i, [x, z]] of parkTrees.entries()) {
    shade(x + 0.58, z - 0.41, 1.15, 0.21, '#142b478a', azimuth)
    shade(x + 1.36, z - 0.94, 1.71, 1.25, '#152b4b57', azimuth)
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8 + i
      shade(x + 1.45 + 0.87 * Math.cos(a), z - 1 + 0.67 * Math.sin(a), 0.61, 0.53, '#13265439', a)
    }
    shade(x, z, 0.96, 0.96, '#08222da1', 0, 0.64)
  }
  for (const { id, x, z, r, top } of gardenSites) {
    const d = top * 0.31
    const thin = id === 'aerial' || id === 'gate'
    shade(x + d, z - d * 0.71, r * 0.96 + d, thin ? 0.77 : r * 0.87, '#1d264b52', azimuth, 0.6)
    shade(x, z, r * 1.21, r * 1.21, thin ? '#423a5240' : '#211d438c', 0, 0.67)
  }
  // Sweeping shade cast by the west gallery. Lower the sun at the towers.
  shade(-12.95, 0.25, 2.18, 12.4, '#182a523c', 0, 0.68)
  for (const [x, z] of [
    [-12.67, -8.33],
    [-12.65, 1.27],
    [-12.89, 8.62],
  ]) {
    shade(x, z, 4.49, 1.48, '#1729583e', azimuth, 0.66)
  }
  for (const side of [-1, 1])
    for (const horizontal of [true, false]) {
      const g = c.createLinearGradient(0, 0, horizontal ? side * 13 : 0, horizontal ? 0 : side * 13)
      g.addColorStop(0.85, '#052d3900')
      g.addColorStop(0.965, '#052d3978')
      g.addColorStop(1, '#052d39a3')
      c.fillStyle = g
      c.fillRect(-13, -13, 26, 26)
    }
  for (const [x, z] of parkLamps) {
    shade(x, z, 0.48, 0.48, '#11254ba2', 0, 0.26)
    shade(x + 0.56, z - 0.4, 0.81, 0.13, '#1d2d556f', azimuth)
    shade(x + 1.16, z - 0.83, 0.39, 0.3, '#19274873', azimuth)
  }
  for (const side of [-1, 1]) {
    shade(parkGate.x + 1.61 * side + 0.36, parkGate.z + 0.13, 1.01, 0.4, '#211e4893', azimuth, 0.55)
  }
  for (const { x, z, face } of parkBenches) {
    shade(x + 0.16, z - 0.14, 0.99, 0.47, '#251e3f89', -face, 0.61)
    shade(x, z, 0.86, 0.31, '#3b313a93', -face)
  }
  shade(0.37, -0.27, 3.55, 3.36, '#31264574', azimuth, 0.89)
  shade(0, 0, 3.4, 3.4, '#231c3d88', 0, 0.891)
  rose(0, 11.81, 0.71)
  c.strokeStyle = '#d7b377'
  c.lineWidth = 0.045
  c.strokeRect(-12.5, -12.5, 25, 25)
  c.restore()
}
