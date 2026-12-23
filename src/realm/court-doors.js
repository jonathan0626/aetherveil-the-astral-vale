import { courtMaps } from './court-mosaics.js'
import * as T from 'three'
import { frame, masonry } from './citadel-mesh.js'

const signs = [-1, 1]
const pi = Math.PI
const gold = 0xe8ab55,
  light = 0xffebbb,
  brass = 0xa86734,
  navy = 0x132344,
  umber = 0x3c2022,
  iron = 0x20212e
const half = 3.54,
  height = 6.98

// The two simulated rooms have separate coordinate systems. Both thresholds
// lie one walking substep in front of the capsule stop, even on a sprint.
// The static stop behind the leaf also keeps fliers out of the portal.
export function crossesCourtDoor(p) {
  if (p.flying || p.landing || !p.onGround) return false
  if (p.court) return Math.abs(p.x) <= 1.94 && p.z >= 15.78 && p.z < 17
  return Math.abs(p.x) <= 2.72 && p.z >= -98 && p.z <= -96.95 && Math.abs(p.y - 8) < 0.7
}

function shop(material) {
  const { panel, block, build } = masonry({ oak: material })
  const p = frame(0, 0, 0)
  function wall(color, x, y, z, w, h, d = 0.045) {
    block(p, 'oak', color, x, y, z, w, h, d)
  }
  const plate = (c, ...points) => panel('oak', c, ...points)
  function oval(tint, x, y, z, rx, ry, inset = 0, n = 24) {
    const pt = (a, s) => [x + rx * s * Math.cos(a), y + ry * s * Math.sin(a), z]
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * pi) / n,
        b = ((i + 1) * 2 * pi) / n
      plate(tint, pt(a, inset), pt(a, 1), pt(b, 1), pt(b, inset))
    }
  }
  function diamond(tint, x, y, z, w, h) {
    plate(tint, [x - w, y, z], [x, y - h, z], [x + w, y, z], [x, y + h, z])
  }
  function ray(color, x, y, z, angle, l, r, w) {
    const polar = (u, v) => [
      x + u * Math.cos(angle) - v * Math.sin(angle),
      y + u * Math.sin(angle) + v * Math.cos(angle),
      z,
    ]
    plate(color, polar(l, 0), polar(0.5 * (l + r), -w), polar(r, 0), polar(0.5 * (l + r), w))
  }
  return { wall, plate, oval, diamond, ray, build }
}

function leaf(material) {
  const moving = new T.Group()
  const { wall, oval, diamond, build } = shop(material)
  // The pivot is the outer stile of each leaf. The back frame and hinges
  // stay attached to its thickness when seen almost edge-on at the lintel.
  wall(umber, half / 2, 0, 0, half, height, 0.19)
  for (let i = 0; i < 12; i++) {
    wall(
      [0x582f27, 0x65332c, 0x593529, 0x542926][i % 4],
      ((i + 0.5) * half) / 12,
      0.08,
      0.107,
      half / 12 - 0.015,
      height - 0.16,
    )
  }
  for (const x of [0.11, half - 0.11]) {
    wall(iron, x, 0.04, 0.157, 0.215, height - 0.08, 0.06)
    wall(gold, x, 0.06, 0.193, 0.051, height - 0.12, 0.029)
  }
  for (const y of [0.19, 3.47, 6.75]) {
    wall(iron, half / 2, y - 0.14, 0.189, half - 0.08, 0.28, 0.086)
    wall(gold, half / 2, y + 0.061, 0.242, half - 0.08, 0.03)
    for (let i = 0; i < 8; i++) diamond(brass, 0.29 + i * 0.421, y - 0.03, 0.269, 0.056, 0.056)
  }
  for (const y of [1.81, 5.11]) {
    wall(brass, 1.77, y - 1.35, 0.141, 2.59, 2.69)
    wall(umber, 1.77, y - 1.27, 0.164, 2.46, 2.53)
    diamond(gold, 1.77, y, 0.19, 1.08, 1.23)
    diamond(navy, 1.77, y, 0.193, 0.98, 1.14)
    oval(gold, 1.77, y, 0.197, 0.47, 0.47, 0.89)
    diamond(light, 1.77, y, 0.205, 0.145, 0.59)
    diamond(gold, 1.77, y, 0.211, 0.41, 0.117)
  }
  oval(iron, 3.01, 2.74, 0.21, 0.365, 0.5)
  oval(gold, 3.01, 2.74, 0.217, 0.39, 0.53, 0.92)
  wall(brass, 3.01, 2.92, 0.303, 0.19, 0.18, 0.22)
  oval(light, 3.01, 2.71, 0.39, 0.265, 0.316, 0.77)
  build(moving)
  moving.children[0].name = 'Oak • gold inlay'
  return moving
}

function fan(material, inside) {
  const top = new T.Group()
  const { wall, oval, ray, plate, build } = shop(material)
  // A fixed stained-glass fan remains within the pointed stone surround.
  const contour = (sign, t, d) => {
    const a = t * pi * 0.5
    return inside
      ? [
          sign * half * (Math.cos(a) - 0.17 * Math.sin(a) * (1 - Math.sin(a))),
          height + 4.6 * (Math.sin(a) + 0.14 * (1 - Math.cos(a))),
          d,
        ]
      : [sign * half * (1 - t * t), height + 4.15 * t - 0.54 * t * t, d]
  }
  for (const side of signs) {
    for (let i = 0; i < 12; i++) {
      const t = i / 12,
        b = (i + 1) / 12
      plate(
        i % 2 ? 0x17507f : 0x26699b,
        [0, height, 0.01],
        contour(side, t, 0.01),
        contour(side, b, 0.01),
      )
      if (i % 2 === 0)
        plate(gold, [0, height, 0.02], contour(side, t, 0.02), contour(side, t + 0.012, 0.02))
    }
  }
  wall(iron, 0, height, -0.07, 7.17, 0.27, 0.38)
  wall(gold, 0, height + 0.09, 0.14, 7.15, 0.069)
  oval(navy, 0, height + 0.68, 0.11, 0.61, 0.61)
  oval(gold, 0, height + 0.68, 0.13, 0.63, 0.63, 0.89)
  for (let i = 0; i < 8; i++)
    ray(i % 2 ? brass : light, 0, height + 0.68, 0.15, (pi * i) / 4, 0, i % 2 ? 0.34 : 0.49, 0.077)
  build(top)
  return top
}

// The vista bakes its wall and paving into one small sheet. The hall's
// actual clock and runner are copied at half resolution, never rendered
// from another camera. Everything else samples a white swatch in the corner.
function passageSheet(inside) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1024
  const c = canvas.getContext('2d')
  function halo(x, y, r, tint) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, tint)
    g.addColorStop(1, tint.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const sky = c.createLinearGradient(0, 0, 0, 512)
  sky.addColorStop(0, '#284682')
  sky.addColorStop(0.58, '#c2dcff')
  sky.addColorStop(1, '#50658d')
  c.fillStyle = sky
  c.fillRect(0, 0, 512, 512)
  if (inside) {
    halo(317, 137, 138, '#ffecbbcf')
    for (let j = 0; j < 5; j++) {
      c.fillStyle = ['#a4b6db', '#8da3cb', '#7289ac', '#4e6486', '#394b71'][j]
      c.beginPath()
      for (let x = 0; x < 514; x += 2) {
        const y =
          244 +
          39 * j +
          31 * Math.sin(x * 0.023 + j * 8) +
          15 * Math.sin(x * 0.058 + j * 42) +
          5 * Math.sin(x * 0.23 + j) +
          2 * Math.sin(x * 1.3)
        c.lineTo(x, y)
      }
      c.lineTo(512, 512)
      c.lineTo(0, 512)
      c.fill()
    }
    c.fillStyle = '#333449'
    c.fillRect(0, 512, 512, 512)
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        c.fillStyle = ['#908b8b', '#959498', '#948e89', '#898583'][(i * 3 + j * 5 + i * j) % 4]
        c.fillRect(1 + 57 * i, 513 + j * 57, 55, 55)
      }
      c.fillStyle = '#e8bd7b'
      for (const dx of [106, 115, 397, 406]) c.fillRect(dx, 513 + i * 57, 2, 57)
    }
  } else {
    const maps = courtMaps(true)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) c.drawImage(maps.stone.image, i * 128, j * 128, 128, 128)
    c.fillStyle = '#141c3aa8'
    c.fillRect(0, 0, 512, 512)
    halo(256, 222, 240, '#7ad4ffe0')
    c.drawImage(maps.rose.image, 87, 53, 338, 338)
    for (let i = 0; i < 9; i++) c.drawImage(maps.lancet.image, 100 + 35 * i, 399, 32, 80)
    c.drawImage(maps.floor.image, 80, 270, 352, 352, 0, 512, 512, 512)
    for (const map of Object.values(maps)) map.dispose()
  }
  for (const x of [41, 471]) {
    halo(x, 300, 148, '#ffd697aa')
    halo(x, 832, 142, '#ffbf66b0')
    halo(x, 582, 104, '#ffb56abc')
  }
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, 12, 12)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 2
  return map
}

function vista(material, inside) {
  const room = new T.Group()
  material.map = passageSheet(inside)
  const { wall, plate, oval, ray, diamond, build } = shop(material)
  const z = -6.67
  const far = z - 0.19
  plate(0xffffff, [-3.66, 0, far], [3.66, 0, far], [3.66, 7.1, far], [-3.66, 7.1, far])
  plate(
    0xffffff,
    [-3.63, 0.036, far],
    [3.63, 0.036, far],
    [3.63, 0.036, 0.02],
    [-3.63, 0.036, 0.02],
  )
  wall(0x303960, 0, 6.98, z / 2, 7.12, 0.16, -z + 0.36)
  for (let i = 0; i < 57; i++) {
    const x = 3.3 * Math.sin(i * 1.34)
    const d = -0.17 - 6.3 * ((i * 0.61803) % 1)
    const size = i % 5 ? 0.012 : 0.036
    const y = 6.958
    plate(
      i % 5 ? 0xaccdfc : light,
      [x - size, y, d],
      [x, y, d - size * 2],
      [x + size, y, d],
      [x, y, d + size * 2],
    )
  }
  for (const side of signs) {
    wall(inside ? 0x746864 : 0x484255, side * 3.577, -0.12, z / 2, 0.082, 7.14, -z + 0.34)
    for (const d of [-3.99, -5.86]) {
      const x = side * 3.08
      wall(0xd7c1a1, x, 0, d, 0.54, 7, 0.59)
      for (const [h, w, b, tone] of [
        [0.1, 0.74, 0.24, navy],
        [0.34, 0.67, 0.14, 0xe8c694],
        [0.48, 0.6, 0.12, brass],
        [4.6, 0.62, 0.12, gold],
        [4.72, 0.68, 0.23, navy],
        [4.95, 0.75, 0.16, gold],
      ])
        wall(tone, x, h, d, w, b, w)
      for (const s of signs) {
        wall(0x82624e, x + s * 0.155, 0.61, d + 0.31, 0.037, 3.97, 0.034)
        wall(0xffdf9c, x + s * 0.12, 0.61, d + 0.32, 0.028, 3.97, 0.034)
      }
      const u = side * 2.74
      wall(navy, u, 4.54, d + 0.38, 0.59, 2.31, 0.05)
      for (const sign of signs) wall(gold, u + sign * 0.274, 4.55, d + 0.413, 0.018, 2.27)
      diamond(gold, u, 5.49, d + 0.42, 0.26, 0.6)
      diamond(navy, u, 5.49, d + 0.426, 0.225, 0.54)
      oval(gold, u, 5.49, d + 0.432, 0.168, 0.168, 0.88, 12)
      diamond(light, u, 5.49, d + 0.435, 0.09, 0.28)
      // Scroll-bracket lantern and warm milk glass.
      const lamp = side * 2.66
      wall(iron, x, 2.32, d + 0.372, 0.22, 0.77, 0.06)
      wall(brass, side * 2.88, 2.59, d + 0.39, 0.58, 0.088, 0.08)
      wall(0xffe6a3, lamp, 2.65, d + 0.39, 0.302, 0.65, 0.32)
      for (const h of [2.61, 3.29]) wall(brass, lamp, h, d + 0.39, 0.412, 0.073, 0.408)
      for (const sign of signs) wall(0x875e3d, lamp + sign * 0.138, 2.67, d + 0.556, 0.025, 0.62)
      diamond(gold, lamp, 3.37, d + 0.44, 0.21, 0.237)
      // Crown ribs bridge the two piers and hide the square edge of the sky.
      for (let i = 0; i < 14; i++) {
        const arc = (k, r) => [
          side * r * Math.cos((k * pi) / 28),
          4.89 + r * 0.73 * Math.sin((k * pi) / 28),
          d + 0.13,
        ]
        plate(
          0x182b4b,
          arc(i, 2.94),
          [arc(i, 2.94)[0], 7.16, d + 0.13],
          [arc(i + 1, 2.94)[0], 7.16, d + 0.13],
          arc(i + 1, 2.94),
        )
        for (const [a, b, tone] of [
          [2.88, 3, 0xd7c4a3],
          [2.81, 2.88, brass],
        ]) {
          const point = (k, r) => [
            side * r * Math.cos((k * pi) / 28),
            4.89 + r * 0.73 * Math.sin((k * pi) / 28),
            d + 0.179,
          ]
          plate(tone, point(i, a), point(i, b), point(i + 1, b), point(i + 1, a))
        }
      }
    }
  }
  if (inside) {
    oval(0xfff4d9, 0.86, 5.15, z, 0.58, 0.58)
    // Continue the foreshortened causeway beyond the little gatehouse.
    const road = (s, t, h = 0) => [
      s * (1.37 - 1.19 * t),
      0.01 + 0.92 * t + h * (1 - 0.86 * t),
      z + 0.077,
    ]
    for (let i = 0; i < 10; i++) {
      const a = 1 - (1 - i / 10) ** 2,
        b = 1 - (1 - (i + 1) / 10) ** 2
      plate(i % 2 ? 0x6c758b : 0x7a8498, road(-1, a), road(1, a), road(1, b), road(-1, b))
    }
    for (const side of signs) {
      plate(0xc9ac84, road(side, 0), road(side, 1), road(side, 1, 0.33), road(side, 0, 0.33))
      for (const t of [0.03, 0.41, 0.66, 0.84]) {
        const [lx, ly, lz] = road(side, t, 0.43)
        diamond(light, lx, ly, lz + 0.033, 0.058 * (1 - t), 0.139 * (1 - t))
      }
      wall(0x47546a, side * 2.05, 0, z + 0.16, 1.04, 4.57)
      wall(brass, side * 2.05, 4.52, z + 0.18, 1.17, 0.15)
      plate(
        navy,
        [side * 2.05 - 0.75, 4.7, z + 0.23],
        [side * 2.05, 6.55, z + 0.23],
        [side * 2.05 + 0.75, 4.7, z + 0.23],
      )
      const x = side * 2.05
      plate(0x294168, [x - 0.75, 4.7, z + 0.232], [x, 6.55, z + 0.232], [x, 4.7, z + 0.232])
      diamond(gold, x, 6.52, z + 0.24, 0.069, 0.21)
      for (const h of [0.35, 1.83, 2.12, 2.81, 4.28]) wall(brass, x, h, z + 0.211, 1.1, 0.061, 0.14)
      for (const h of [0.81, 1.89, 3.23])
        for (const dx of [-0.215, 0.215]) {
          wall(navy, x + dx, h, z + 0.26, 0.245, 0.58)
          wall(0xffcc78, x + dx, h + 0.044, z + 0.29, 0.17, 0.49)
          diamond(0xffe69d, x + dx, h + 0.54, z + 0.32, 0.088, 0.14)
        }
    }
    for (let i = 0; i < 20; i++) {
      const arc = (k, r) => [
        Math.cos((k * pi) / 20) * r,
        1.69 + Math.sin((k * pi) / 20) * r,
        z + 0.152,
      ]
      plate(
        i % 2 ? 0xa69987 : 0x857a77,
        arc(i, 1.33),
        arc(i, 1.56),
        arc(i + 1, 1.56),
        arc(i + 1, 1.33),
      )
    }
    wall(0x4b4a56, 0, 3.02, z + 0.11, 3.53, 0.93)
    for (const y of [3.05, 3.92]) wall(gold, 0, y, z + 0.155, 3.54, 0.035)
    for (const s of signs) wall(0x776e72, s * 1.45, 0, z + 0.17, 0.255, 1.7)
    oval(gold, 0, 3.45, z + 0.18, 0.35, 0.35, 0.82)
    diamond(light, 0, 3.45, z + 0.19, 0.12, 0.25)
    diamond(0xffedab, 0, 1.28, z + 0.55, 0.33, 0.69)
    oval(gold, 0, 1.28, z + 0.59, 0.52, 0.52, 0.93)
  } else {
    const y = 3.99
    ray(light, 0, y, z + 0.05, 0.57, 0, 1.35, 0.078)
    ray(light, 0, y, z + 0.05, 2.11, 0, 1.55, 0.055)
    for (let i = 0; i < 6; i++) {
      wall(i % 2 ? gold : navy, 0, i * 0.102, z + 1.74, 1.66 - i * 0.12, 0.1, 0.81)
    }
    oval(gold, 0, 1.31, z + 1.76, 0.74, 0.74, 0.91)
    oval(light, 0, 1.31, z + 1.75, 0.5, 0.88, 0.913)
    oval(brass, 0, 1.31, z + 1.74, 0.94, 0.41, 0.91)
    diamond(light, 0, 1.31, z + 1.8, 0.25, 0.49)
  }
  build(room)

  const { position, color, uv, normal } = room.children[0].geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      d = position.getZ(i)
    if (i < 8) {
      if (uv)
        uv.setXY(
          i,
          0.025 + 0.947 * uv.getX(i),
          i < 4 ? 0.504 + 0.489 * uv.getY(i) : 0.495 - 0.491 * uv.getY(i),
        )
      continue
    }
    if (uv) uv.setXY(i, 0.012, 0.994)
    const shade = 0.88 + 0.19 * normal.getZ(i) + 0.16 * normal.getX(i) - 0.14 * Math.cos(y * 2)
    const lamp = (Math.max(0, 1 - Math.abs(y - 3) / 2.6) * Math.abs(x)) / 3
    color.setXYZ(
      i,
      color.getX(i) * (shade + 0.9 * lamp),
      color.getY(i) * (shade + 0.48 * lamp),
      color.getZ(i) * shade,
    )
  }
  room.name = 'Threshold • distant court'
  return room
}

export function courtDoors(inside = false) {
  const group = new T.Group()
  group.name = 'Starclock • passage'
  group.position.z = inside ? 16.57 : -97.94
  if (inside) {
    group.rotation.y = pi
    group.scale.set(0.659, 0.649, 0.72)
  }
  const finish = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const passage = vista(finish.clone(), inside)
  const left = leaf(finish),
    right = left.clone()
  left.position.x = -half
  right.position.x = half
  right.scale.x = -1
  left.name = 'Left leaf'
  right.name = 'Right leaf'
  group.add(fan(finish, inside), passage, left, right)
  function update(p, night = false) {
    const horizontal = p?.x ?? 0
    const front = (inside ? -1 : 1) * ((p?.z ?? 0) - group.position.z)
    const rise = (p?.y ?? (inside ? 0 : 8)) - (inside ? 0 : 8)
    group.visible = inside || horizontal * horizontal + front * front < 220 * 220
    if (!group.visible) return
    const distance = Math.hypot(front, horizontal, Math.max(0, rise))
    const step =
      p?.flying || p?.landing || front < 0
        ? 0
        : 1 - T.MathUtils.smoothstep(distance, inside ? 3.24 : 5.64, inside ? 7.9 : 11.35)
    left.rotation.y = step * pi * 0.495
    right.rotation.y = -left.rotation.y
    passage.visible = step > 0
    if (inside) passage.children[0].material.color.setRGB(night ? 0.58 : 1, night ? 0.71 : 1, 1)
  }
  update()
  return { group, update }
}
