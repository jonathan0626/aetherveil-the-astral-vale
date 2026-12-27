import * as T from 'three'
import { keeperMaterial, addFinishes } from './keeper-art.js'
import { assembleStatic } from './static-batch.js'
import { clamp, ease, village } from './valley.js'
import { hosts } from './journey.js'

const tawny = 0xe67529,
  rust = 0xa43a20,
  amber = 0xffbd46,
  cream = 0xffefca
const dark = 0x211827,
  brass = 0xd28e37,
  gold = 0xffda79,
  snow = 0xfffffa
const teal = 0x277661,
  leaf = 0x54bc82,
  mint = 0x7affd5
const navy = 0x23385d,
  blue = 0x3863ab,
  powder = 0x91cef3
const { sin, cos, PI } = Math
const sides = [-1, 1]

// Merge all rigid details at their pivot. The eyes can blink, the head can
// follow the visitor, and the supporting perch never moves with the chest.
function atelier(low) {
  const shape = new T.Object3D()
  const ball = new T.SphereGeometry(1, low ? 10 : 16, low ? 6 : 10)
  const oval = new T.SphereGeometry(1, 8, 5)
  const bead = new T.OctahedronGeometry()
  const cone = new T.ConeGeometry(1, 1, 10)
  const hoop = new T.TorusGeometry(1, 0.055, 5, low ? 16 : 28)
  let parts = []
  const material = keeperMaterial()
  const palette = [
    [],
    [0xffbb44, 0x6df7bf],
    [0x151120, dark],
    [powder, blue, navy],
    [tawny, cream, rust, 0xf4b097, 0xfff4e2, 0xe8c3b4],
    [brass, gold],
    [teal, leaf, 0x16544d, 0x892f48, 0x593034],
    [0x783e26],
  ]
  function put(g, color, x, y, z, w, h, d, roll = 0, pitch = 0, yaw = 0) {
    shape.position.set(x, y, z)
    shape.scale.set(w, h, d)
    shape.rotation.set(pitch, yaw, roll, 'ZXY')
    shape.updateMatrix()
    const finish = Math.max(
      0,
      palette.findIndex((group) => group.includes(color)),
    )
    parts.push({ g, finish, color: new T.Color(color), matrix: shape.matrix.clone() })
  }
  function form(color, x, y, z, w, h, d, ...angles) {
    // Keep a rounded silhouette on large ears and faces even on mobile.
    put(Math.max(w, h, d) < (low ? 0.35 : 0.085) ? oval : ball, color, x, y, z, w, h, d, ...angles)
  }
  function lathe(color, x, y, z, profile, roll = 0, pitch = 0) {
    const g = new T.LatheGeometry(
      profile.map(([y, r]) => new T.Vector2(r, y)),
      low ? 10 : 16,
    )
    put(g, color, x, y, z, 1, 1, 1, roll, pitch)
  }
  function finish(parent, name, y = 0) {
    const mesh = new T.Mesh(addFinishes(assembleStatic(parts, true), parts), material)
    mesh.name = name
    mesh.position.y = y
    parent.add(mesh)
    parts = []
    return mesh
  }
  return { put, form, lathe, finish, bead, hoop, cone }
}

function eyes(head, tools, owl) {
  const { form, finish } = tools
  for (const s of sides) {
    const x = s * (owl ? 0.157 : 0.15),
      z = owl ? 0.37 : 0.302
    const w = owl ? 0.098 : 0.073
    form(dark, x, 0, z, w, 0.112, 0.026)
    form(owl ? 0xffbb44 : 0x6df7bf, x, -0.002, z + 0.021, w * 0.91, 0.098, 0.024)
    form(0x151120, x - s * 0.003, 0.009, z + 0.04, w * 0.64, 0.074, 0.019)
    form(snow, x - 0.019, 0.036, z + 0.058, 0.016, 0.02, 0.009)
    form(snow, x + 0.021, -0.016, z + 0.057, 0.008, 0.009, 0.006)
  }
  return finish(head, 'Eyes')
}

function owlKeeper(root, tools, eyeLevel) {
  const { lathe, put, form, hoop, bead, cone, finish } = tools
  lathe(0x783e26, 0, 0, 0, [
    [0.03, 0.35],
    [0.32, 0.39],
    [0.61, 0.35],
    [0.61, 0],
  ])
  for (const y of [0.105, 0.505]) {
    lathe(brass, 0, y, 0, [
      [0, 0.375],
      [0.055, 0.38],
    ])
    lathe(gold, 0, y, 0, [
      [0.041, 0.382],
      [0.052, 0.382],
    ])
    for (let i = 0; i < 12; i++)
      put(
        bead,
        dark,
        0.38 * cos((i * PI) / 6),
        y + 0.026,
        0.38 * sin((i * PI) / 6),
        0.014,
        0.014,
        0.014,
      )
  }
  lathe(0x4d2133, 0, 0.59, 0, [
    [0, 0.38],
    [0.04, 0.38],
    [0.045, 0],
  ])
  for (const s of sides) {
    form(amber, 0.132 * s, 0.676, 0.117, 0.096, 0.044, 0.11)
    for (let i = -1; i <= 1; i++)
      form(brass, 0.132 * s + i * 0.052, 0.658, 0.217, 0.022, 0.026, 0.071)
  }
  finish(root, 'Coopered perch')

  form(navy, 0, 0.966, 0, 0.345, 0.317, 0.308)
  form(cream, 0, 0.936, 0.063, 0.276, 0.271, 0.266)
  for (const s of sides) {
    form(blue, s * 0.302, 0.954, -0.042, 0.106, 0.258, 0.189, -s * 0.18, 0.3)
    for (let j = 0; j < 4; j++) {
      put(
        cone,
        j % 2 ? powder : blue,
        s * (0.28 + 0.025 * j),
        0.923,
        0.155 - 0.078 * j,
        0.058,
        0.313,
        0.058,
        PI - s * 0.11,
        0.7,
      )
    }
  }
  for (let j = -2; j <= 2; j++)
    for (let k = 0; k < 2; k++) {
      const x = j * 0.075 + k * 0.03
      put(bead, k ? blue : powder, x, 0.879 + k * 0.09, 0.33 - x * x * 2.05, 0.032, 0.041, 0.017)
    }
  form(0x892f48, 0, 1.096, 0.03, 0.374, 0.089, 0.313)
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const x = 0.101 + 0.057 * i
      put(bead, gold, s * x, 1.108 + 0.137 * x, 0.343 - x * x * 1.4, 0.013, 0.02, 0.009)
    }
  }
  put(bead, gold, 0, 1.052, 0.352, 0.064, 0.084, 0.019)
  put(bead, mint, 0, 1.052, 0.367, 0.039, 0.054, 0.017)
  const body = finish(root, 'Innkeeper · mantle')

  form(blue, 0, 0.014, 0, 0.434, 0.319, 0.325)
  for (const s of sides) {
    // The tufts share the tilt of the face, with pale tips above brass spectacles.
    put(cone, navy, s * 0.324, 0.244, 0.031, 0.114, 0.379, 0.099, -s * 0.54)
    put(cone, powder, s * 0.318, 0.266, 0.108, 0.068, 0.24, 0.048, -s * 0.54)
    form(powder, s * 0.151, -0.002, 0.179, 0.24, 0.238, 0.16)
    form(cream, s * 0.163, -0.012, 0.251, 0.194, 0.191, 0.126)
    for (let i = 0; i < 3; i++) {
      put(
        cone,
        i === 1 ? powder : blue,
        s * (0.352 + 0.012 * i),
        0.064 - i * 0.055,
        0.17,
        0.034,
        0.117,
        0.028,
        -s * (1.49 + 0.28 * i),
      )
      put(
        bead,
        cream,
        s * (0.107 + 0.052 * i),
        0.196,
        0.259 - i * 0.022,
        0.021,
        0.042,
        0.025,
        -s * 0.44,
      )
    }
    form(navy, s * 0.147, 0.148, 0.302, 0.172, 0.046, 0.041, s * 0.26)
    form(snow, s * 0.17, 0.168, 0.322, 0.182, 0.029, 0.041, s * 0.26)
    put(bead, gold, s * 0.305, -0.004, 0.443, 0.015, 0.02, 0.012)
    put(hoop, brass, s * 0.158, -0.004, 0.443, 0.142, 0.142, 0.142)
    form(brass, s * 0.307, 0.015, 0.29, 0.014, 0.013, 0.157)
  }
  form(gold, 0, 0, 0.438, 0.045, 0.011, 0.012)
  put(cone, amber, 0, -0.095, 0.405, 0.064, 0.166, 0.059, PI, 0.15)
  put(bead, gold, 0, 0.223, 0.25, 0.051, 0.077, 0.028)
  const head = finish(body, 'Innkeeper · blue owl', eyeLevel)
  return { head, body, eyes: eyes(head, tools, true) }
}

function foxKeeper(root, tools, eyeLevel) {
  const { form, put, finish, lathe, bead, cone } = tools
  const boot = 0x593034
  for (const s of sides) {
    form(boot, s * 0.122, 0.31, 0, 0.091, 0.28, 0.102)
    form(boot, s * 0.122, 0.113, 0.048, 0.105, 0.078, 0.16)
    form(brass, s * 0.122, 0.29, 0, 0.097, 0.034, 0.109)
  }
  finish(root, 'Apothecary · boots')

  lathe(0x16544d, 0, 0, 0, [
    [0.337, 0.279],
    [0.387, 0.285],
    [0.62, 0.229],
    [0.82, 0.255],
    [1, 0.118],
  ])
  lathe(gold, 0, 0.366, 0, [
    [0, 0.286],
    [0.013, 0.288],
  ])
  lathe(boot, 0, 0.584, 0, [
    [0, 0.249],
    [0.069, 0.236],
  ])
  put(bead, brass, 0, 0.612, 0.25, 0.058, 0.059, 0.02)
  form(cream, 0, 0.93, 0.04, 0.302, 0.155, 0.233)
  for (const s of sides) {
    put(cone, cream, s * 0.094, 0.848, 0.206, 0.095, 0.235, 0.086, PI - s * 0.53)
    form(teal, s * 0.261, 0.742, 0.026, 0.091, 0.222, 0.103, s * 0.18, -0.45)
    form(leaf, s * 0.268, 0.647, 0.108, 0.103, 0.061, 0.103, 0, -0.45)
    form(boot, s * 0.27, 0.564, 0.14, 0.073, 0.107, 0.08, 0, -0.45)
  }
  // A corked elixir, a leaf-shaped brooch and two travelling pouches.
  form(gold, 0, 0.913, 0.298, 0.038, 0.05, 0.02)
  put(bead, mint, 0, 0.913, 0.316, 0.022, 0.032, 0.019)
  // Enamel leaves set into the shawl clasp, echoed in the cuffs.
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const x = s * (0.049 + i * 0.037)
      const tilt = -s * (0.97 - 0.28 * i)
      put(bead, gold, x, 0.91 + i * 0.013, 0.28 - x * x, 0.021, 0.039, 0.012, tilt)
      put(bead, teal, x, 0.91 + i * 0.013, 0.285 - x * x, 0.015, 0.029, 0.012, tilt)
      put(bead, cream, (0.239 + 0.029 * i) * s, 0.653, 0.213, 0.012, 0.018, 0.009)
    }
  }
  form(0x995035, -0.143, 0.539, 0.192, 0.076, 0.094, 0.058)
  form(brass, -0.143, 0.567, 0.248, 0.014, 0.014, 0.014)
  lathe(mint, 0.156, 0.443, 0.196, [
    [0, 0],
    [0.015, 0.046],
    [0.066, 0.056],
    [0.12, 0.026],
    [0.15, 0.025],
  ])
  lathe(brass, 0.156, 0.577, 0.196, [
    [0, 0.033],
    [0.041, 0.033],
    [0.042, 0],
  ])
  put(bead, mint, 0, 0.612, 0.27, 0.022, 0.025, 0.009)
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const x = 0.048 + 0.054 * i
      put(bead, leaf, x * s, 0.409 + 0.056 * x, 0.28 - x * x * 2.2, 0.015, 0.033, 0.013, -s * 0.48)
    }
    put(bead, gold, s * 0.095, 0.617, 0.228, 0.012, 0.013, 0.012)
    put(bead, gold, s * 0.094, 0.744, 0.229, 0.015, 0.02, 0.011)
  }
  const body = finish(root, 'Apothecary · moss coat')

  form(tawny, 0, 0.005, 0, 0.392, 0.288, 0.318)
  for (const s of sides) {
    put(cone, boot, s * 0.254, 0.262, -0.025, 0.135, 0.434, 0.146, -s * 0.33)
    put(cone, tawny, s * 0.246, 0.249, 0.015, 0.139, 0.372, 0.144, -s * 0.33)
    put(cone, 0xf4b097, s * 0.258, 0.263, 0.106, 0.078, 0.228, 0.078, -s * 0.33)
    put(cone, tawny, s * 0.338, -0.045, 0.061, 0.139, 0.268, 0.154, -s * 1.7)
    form(cream, s * 0.223, -0.116, 0.135, 0.216, 0.092, 0.14, s * 0.26)
    form(cream, s * 0.082, -0.129, 0.259, 0.134, 0.1, 0.116)
    form(boot, s * 0.168, 0.125, 0.269, 0.069, 0.021, 0.023, -s * 0.23)
    for (let i = 0; i < 3; i++) {
      put(
        cone,
        cream,
        s * (0.353 + 0.016 * i),
        -0.149 + 0.036 * i,
        0.151,
        0.037,
        0.143,
        0.044,
        -s * (1.89 - i * 0.2),
      )

      put(
        bead,
        rust,
        s * (0.079 + i * 0.024),
        -0.137 + 0.015 * (i % 2),
        0.375 - i * 0.004,
        0.005,
        0.005,
        0.004,
      )
    }
    form(0xf79876, s * 0.249, -0.092, 0.271, 0.042, 0.018, 0.019)
  }
  form(dark, 0, -0.095, 0.388, 0.064, 0.045, 0.033)
  form(snow, -0.018, -0.079, 0.417, 0.015, 0.007, 0.005)
  for (const s of sides) form(boot, 0.028 * s, -0.157, 0.365, 0.037, 0.008, 0.008, s * 0.34)
  // A fresh sprig tucked behind the ear.
  for (let i = 0; i < 3; i++)
    form(
      i % 2 ? teal : leaf,
      -0.287 - 0.027 * i,
      0.193,
      0.185,
      0.033,
      0.104,
      0.026,
      -0.27 + i * 0.74,
    )
  for (let i = 0; i < 5; i++)
    form(
      cream,
      -0.303 + 0.05 * cos(i * 1.257),
      0.151 + 0.05 * sin(i * 1.257),
      0.214,
      0.037,
      0.033,
      0.024,
    )
  form(amber, -0.303, 0.151, 0.236, 0.034, 0.034, 0.024)
  const head = finish(body, 'Apothecary · red fox', eyeLevel)
  form(rust, 0.032, 0.02, -0.068, 0.093, 0.124, 0.2, 0, 0.25)
  form(tawny, 0.217, 0.028, -0.216, 0.203, 0.134, 0.14, 0.34, 0, 0.53)
  form(tawny, 0.388, 0.148, -0.218, 0.147, 0.213, 0.142, -0.65)
  put(cone, cream, 0.518, 0.337, -0.212, 0.144, 0.358, 0.135, -0.39)
  const tail = finish(body, 'White brush', 0.369)
  return { body, head, eyes: eyes(head, tools, false), tail }
}

// The jeweller leans on the counter. The robe, sleeves and paws are one
// silhouette, with just two separate pivots for the ears/loupe and eyes.
function lapidary(root, tools, eyeLevel) {
  const { form, put, lathe, finish, hoop, bead } = tools
  const pearl = 0xfff4e2,
    blush = 0xe8c3b4,
    amethyst = 0xb881ff
  lathe(navy, 0, 0, 0, [
    [0.03, 0.31],
    [0.12, 0.32],
    [0.9, 0.23],
    [1.17, 0.32],
    [1.31, 0.21],
    [1.44, 0.14],
  ])
  form(navy, 0, 1.309, 0.042, 0.294, 0.085, 0.239)
  form(brass, 0, 1.275, 0.05, 0.286, 0.042, 0.239)
  for (const s of sides) {
    form(teal, s * 0.285, 1.106, 0.195, 0.119, 0.136, 0.303, 0, -0.27)
    form(brass, s * 0.286, 1.16, 0.421, 0.109, 0.111, 0.033)
    form(pearl, s * 0.286, 1.195, 0.51, 0.094, 0.073, 0.121)
    form(teal, s * 0.156, 1.239, 0.218, 0.151, 0.073, 0.075, s * 0.39)
  }
  put(bead, gold, 0, 1.191, 0.309, 0.072, 0.081, 0.029)
  put(bead, amethyst, 0, 1.191, 0.334, 0.05, 0.056, 0.021)
  const body = finish(root, 'Lapidary · silk mantle')

  form(pearl, 0, 0.009, 0, 0.381, 0.319, 0.308)
  for (const s of sides) {
    const tilt = s > 0 ? -0.61 : 0.32
    const x = s > 0 ? 0.337 : -0.249
    const y = s > 0 ? 0.454 : 0.498
    form(pearl, x, y, -0.023, 0.123, 0.381, 0.098, tilt)
    form(blush, x, y, 0.03, 0.081, 0.309, 0.054, tilt)
    form(cream, 0.086 * s, -0.131, 0.258, 0.11, 0.082, 0.087)
    form(blush, 0.242 * s, -0.101, 0.225, 0.047, 0.021, 0.026)
    form(0x593034, 0.143 * s, 0.129, 0.266, 0.058, 0.015, 0.016, -s * 0.26)
    form(dark, 0.022 * s, -0.164, 0.335, 0.026, 0.007, 0.006, s * 0.33)
    for (let i = 0; i < 2; i++) {
      put(
        bead,
        cream,
        s * 0.293,
        -0.13 - i * 0.037,
        0.211,
        0.14,
        0.006,
        0.005,
        s * (0.13 - i * 0.31),
      )
      put(
        bead,
        gold,
        s * (0.062 + i * 0.059),
        0.222,
        0.222 - i * 0.019,
        0.029,
        0.046 - i * 0.014,
        0.017,
        -s * 0.45,
      )
    }
  }
  put(bead, 0x892f48, 0, -0.1, 0.352, 0.048, 0.034, 0.023)
  put(bead, brass, 0, 0.244, 0.212, 0.061, 0.093, 0.033)
  put(bead, amethyst, 0, 0.245, 0.234, 0.038, 0.066, 0.028)
  // Open brass loupe so no transparent lens is needed over the blinking eye.
  put(hoop, gold, 0.152, 0, 0.384, 0.124, 0.124, 0.124)
  form(brass, 0.275, 0.01, 0.275, 0.014, 0.012, 0.111)
  put(bead, gold, 0.264, -0.064, 0.38, 0.024, 0.024, 0.02)
  const head = finish(body, 'Lapidary · moon hare', eyeLevel)
  return { body, head, eyes: eyes(head, tools, false) }
}

export function keepers(scene, texture, low = false) {
  const tools = atelier(low)
  const shadow = new T.MeshBasicMaterial({
    map: texture,
    color: 0x150d21,
    transparent: true,
    depthWrite: false,
    opacity: 0.82,
  })
  const solids = []
  const figures = { owl: owlKeeper, fox: foxKeeper, hare: lapidary }
  function character(host) {
    const { id, x, z } = host
    const make = figures[id]
    const facing = (host.facing * PI) / 2
    const root = new T.Group()
    root.position.set(x, village.y, z)
    root.rotation.y = facing
    scene.add(root)
    if (make !== lapidary) {
      const spot = new T.Mesh(new T.PlaneGeometry(1.64, 1.36), shadow)
      spot.rotation.x = -PI / 2
      spot.position.y = make === foxKeeper ? 0.046 : 0.078
      root.add(spot)
    }
    solids.push({ x, z, r: 0.44, top: village.y + (make === lapidary ? 2.42 : 1.76) })
    return { root, id, x, z, facing, ...make(root, tools, host.eyeLevel) }
  }
  const cast = hosts.map(character)
  function update(time, p, visitor) {
    for (const { root, id, x, z, facing, body, head, eyes, tail } of cast) {
      const dx = p.x - x,
        dz = p.z - z,
        d = Math.hypot(dx, dz, p.y - village.y)
      root.visible = d < (low ? 31 : 56)
      if (!root.visible) continue
      const t = time + (tail ? 0.73 : 0)
      const notice = 1 - ease(4, 9, d)
      const angle = Math.atan2(dx, dz) - facing
      const turn = Math.atan2(sin(angle), cos(angle))
      const focus = notice * (1 - ease(1.6, 2.38, Math.abs(turn)))
      const speaking = visitor?.speaker === id
      const lift = speaking
        ? Math.atan2(p.y - village.y - head.position.y, Math.abs(dx))
        : Math.atan2(p.y - village.y + 0.346, Math.max(0.6, d))
      // One short gesture per spoken reply. The jeweller tips her loupe,
      // Rowan bows over his glasses, and Fennel flicks the white brush.
      const owl = id === 'owl'
      const age = speaking && visitor.reply ? visitor.replyAge : 1
      const pulse = age < 1 ? sin(PI * clamp(age / (owl ? 0.87 : 0.62), 0, 1)) ** 2 : 0
      const accent = visitor?.reply === 'quiet' ? 0.4 : 1
      const nod = pulse * accent * (owl ? 0.19 : 0.093)
      const tilt = pulse * accent * (id === 'hare' ? 0.17 : -0.072)
      body.scale.y = 1 + 0.009 * sin(t * 3.36)
      head.rotation.set(
        -clamp(lift, -0.34, 0.37) * focus + 0.028 * sin(t * 2.3) + nod,
        clamp(turn, -1.08, 1.08) * focus + 0.145 * (1 - focus) * sin(t * 1.15),
        0.056 * sin(t * 1.96) + tilt,
        'YXZ',
      )
      const phase = (t + 0.11 * sin(t * 2)) % (tail ? 3.38 : 4.18)
      eyes.scale.y = 0.046 + 0.954 * ease(0, 0.105, Math.abs(phase - 1.01))
      if (tail) tail.rotation.z = 0.113 * sin(t * 2.8) + 0.14 * focus * sin(t * 5) + pulse * 0.26
    }
  }
  return { solids, update }
}
