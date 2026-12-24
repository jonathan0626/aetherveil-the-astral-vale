import { gate, gateOpening } from './threshold.js'
import { courtDoors } from './court-doors.js'
import * as T from 'three'
import { masonry, frame } from './citadel-mesh.js'
import { courtMaps, alignPavement } from './court-mosaics.js'
import { clockwork, pointer } from './court-apse.js'
import { prng } from './valley.js'

const { PI, cos, sin } = Math
const tau = PI * 2
const gold = 0xedb45c,
  highlight = 0xffdb8e,
  wood = 0x925041,
  stone = 0x9290a1,
  bone = 0xe3cdad,
  shadow = 0x27354f,
  blue = 0x113263
const signs = [-1, 1],
  bays = [-12, -4, 4, 12]
const north = frame(0, 0, -17),
  south = frame(0, 0, 17, PI)
const here = frame(0, 0, 0)

// Walkable outline of the nave and the two wings. Only the open arch spans
// x = ±10. Fixtures are independent from the animated characters and stations.
export function courtBlocked(x, z, r = 0) {
  const a = Math.abs(x),
    b = Math.abs(z)
  // Allow the final simulation substep to finish beyond the shared sill.
  if (z > 15.7 && z < gate.south + 1.5 && a + r <= gate.walk + 0.35) return false
  if (b + r > 16.46 || a + r > 19.1) return true
  if (a + r > 9.48 && b + r > 3.43 && (a - r < 10.38 || b + r > 4.65)) return true
  if (a + r > 8.55 && Math.abs(b - 8.5) < 3.5 + r) return true
  return (a - 6.6) ** 2 + (Math.abs(b - 8) - 4) ** 2 < (0.84 + r) ** 2
}

// Keep the hall independent of the outdoor light rig. Bake cool ambient and
// warm sconce bounce into the same static batches, including the low preset.
function shade(mesh) {
  const { position, normal, color } = mesh.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(position.getX(i)),
      y = position.getY(i),
      z = Math.abs(position.getZ(i))
    const nx = normal.getX(i),
      ny = normal.getY(i),
      nz = normal.getZ(i)
    const key = 0.47 + 0.27 * ny + 0.14 * nz + 0.11 * nx
    const corner = Math.min(1, 0.45 + y * 0.84)
    const crown = 1 - 0.045 * Math.max(0, y - 9)
    const ambient = key * corner * crown
    const band = Math.abs(Math.abs(z - 8) - 4)
    const torch = 1.1 / (1 + (x - 5.72) ** 2 + (y - 3.2) ** 2 + band * band)
    const lamp = x > 10 ? 1.2 / (1 + (x - 16) ** 2 + (y - 2) ** 2 + (z - 4.7) ** 2) : 0
    const sun = torch + lamp
    const metal = mesh.name.endsWith('brass') ? 1.25 + 0.55 * cos(13 * nx + 6 * nz) : 1
    color.setXYZ(
      i,
      color.getX(i) * (0.8 * ambient + sun) * metal,
      color.getY(i) * (0.93 * ambient + sun * 0.44) * metal,
      color.getZ(i) * (1.32 * ambient + sun * 0.15) * metal,
    )
  }
}

// A single projected pane gives the polished walkway a changing reflection.
// No render target or second camera pass is needed, even beside the dial.
function polish(material, rose, opening) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.opening = opening
    shader.uniforms.clockPane = { value: rose }
    shader.vertexShader =
      'varying vec3 paving;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n paving = position;',
      )
    shader.fragmentShader =
      'varying vec3 paving; uniform sampler2D clockPane; uniform vec2 opening;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float threshold=1.-smoothstep(.0,6.4,17.-paving.z);
        float edge=abs(paving.x+.18*(17.-paving.z));
        float beam=threshold*(1.-smoothstep(2.2,3.6,edge))*opening.x;
        diffuseColor.rgb+=beam*mix(vec3(.10,.082,.051),vec3(.015,.036,.087),opening.y);
        vec3 ray = normalize(paving - cameraPosition);
        vec3 reflected = ray * vec3(1., -1., 1.);
        float dist = (paving.z + 16.6) / max(0.04, -ray.z);
        vec3 q = paving + dist * reflected;
        vec2 disc = vec2(q.x, q.y - 9.05) / 10.8;
        float coverage = 1. - smoothstep(.4,.51,length(disc));
        float glancing = pow(1. - abs(ray.y), 2.);
        vec3 light = texture2D(clockPane, disc + .5, 2.6).rgb;
        diffuseColor.rgb += light * coverage * glancing * .24 * smoothstep(.1,.4,-ray.z);
        vec3 side = paving + reflected * abs((sign(ray.x)*10.-paving.x)/max(.05,abs(ray.x)));
        float window = 1.-smoothstep(2.,3.2,abs(abs(side.z)-8.));
        float sill = 1.-smoothstep(2.5,4.,abs(side.y-4.8));
        diffuseColor.rgb += vec3(.22,.35,.58) * glancing * window * sill * .26;
      `,
      )
  }
}

function stardust(group, rand) {
  const positions = []
  for (let i = 0; i < 280; i++)
    positions.push((rand() - 0.5) * 12, rand() * 11 + 0.2, (rand() - 0.5) * 30)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const motes = new T.Points(
    geo,
    new T.PointsMaterial({
      color: 0xffdc9a,
      size: 0.045,
      opacity: 0.51,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  motes.name = 'Vault dust'
  group.add(motes)
  return motes
}

export function buildCourt(tex, low = false) {
  const group = new T.Group()
  group.name = 'Starclock · Hall of Hours'
  const maps = courtMaps(low),
    rand = prng(527)
  const surface = (map = null, options = {}) =>
    new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide, ...options })
  const materials = {
    stone: surface(maps.stone),
    trim: surface(),
    brass: surface(),
    glow: surface(),
    floor: surface(maps.floor),
    rose: surface(maps.rose, { alphaTest: 0.4 }),
    glass: surface(maps.lancet, { alphaTest: 0.4 }),
    halo: surface(tex, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
  }
  materials.halo.forceSinglePass = true
  const opening = { value: new T.Vector2() }
  if (!low) polish(materials.floor, maps.rose, opening)
  const { panel, block: plinth, lathe, build } = masonry(materials)
  function block(p, m, c, x, y, d, w, h, depth, top = w, topD = depth) {
    plinth(p, m, c, x, y - h / 2, d, w, h, depth, top, topD)
  }
  const strip = (p, m, c, x, y, d, w, h, light = 1, top = light) =>
    panel(
      m,
      c,
      p(x - w / 2, y, d),
      p(x + w / 2, y, d),
      p(x + w / 2, y + h, d),
      p(x - w / 2, y + h, d),
      m === 'stone' ? w / 5 : 1,
      m === 'stone' ? h / 5 : 1,
      light,
      top,
    )
  const glow = (p, x, y, z, r, c, gain = 0.5) =>
    strip(p, 'halo', c, x, y - r, z, 2 * r, 2 * r, gain)
  const wedge = (p, x, y, z, r, h, c, m = 'brass') =>
    panel(m, c, p(x - r, y, z), p(x, y - h, z), p(x + r, y, z), p(x, y + h, z))
  function pilaster(p, x, h = 8) {
    block(p, 'trim', bone, x, h / 2, 0, 0.52, h, 0.69)
    for (const [y, r, v, c] of [
      [0.36, 0.79, 0.72, shadow],
      [0.81, 0.89, 0.14, bone],
      [0.94, 0.68, 0.11, gold],
      [h - 0.23, 0.66, 0.23, gold],
      [h, 0.85, 0.27, bone],
    ])
      block(p, 'trim', c, x, y, 0, r, v, r)
  }
  function window(p, x, y, z, w, h, c = 0xffffff) {
    strip(p, 'glass', c, x, y, z, w, h, 0.76, 1.09)
    block(p, 'trim', bone, x, y - 0.08, z, w + 0.28, 0.17, 0.35)
    glow(p, x, y + h * 0.5, z + 0.03, w * 1.19, c, 0.125)
  }
  // The curve is a pair of tangent quarter ellipses displaced towards
  // their springing points. Ribs have returns, visible from below.
  function arch(p, x, y, z, span, rise, band, depth, tint, spring) {
    const n = span < 2.4 ? (low ? 5 : 8) : low ? 7 : 12
    for (const s of signs) {
      const point = (i, k, d) => {
        const a = (i * PI) / (2 * n)
        return p(
          x + s * (span + k) * (cos(a) - 0.17 * sin(a) * (1 - sin(a))),
          y + (rise + k) * (sin(a) + 0.14 * (1 - cos(a))),
          z + d,
        )
      }
      for (let i = 0; i < n; i++) {
        const draw = (m, c, k1, k2, d1, d2) =>
          panel(
            m,
            c,
            point(i, k1, d1),
            point(i + 1, k1, d1),
            point(i + 1, k2, d2),
            point(i, k2, d2),
          )
        draw('trim', shadow, 0, 0, -depth, depth)
        draw('trim', tint, 0, band, depth, depth)
        draw('brass', gold, band * 0.2, band * 0.33, depth + 0.012, depth + 0.012)
        draw('trim', shadow, band, band, depth, -depth)
        draw('trim', tint, 0, band, -depth, -depth)
        draw('brass', gold, band * 0.2, band * 0.33, -depth - 0.012, -depth - 0.012)
        if (spring) {
          // The curved archivolt bears against a solid spandrel, tying the
          // arcade to the entablature and concealing the cut ceiling edge.
          const a = point(i, band * 0.9, 0),
            b = point(i + 1, band * 0.9, 0)
          panel('trim', blue, a, b, [b[0], spring, b[2]], [a[0], spring, a[2]], 1, 1, 0.58, 1)
          draw('brass', highlight, band * 0.84, band * 0.94, depth + 0.012, depth + 0.012)
        }
      }
    }
    wedge(p, x, y + 1.14 * rise + band / 2, z + depth + 0.024, band * 0.78, band * 1.2, highlight)
  }

  panel('floor', 0xffffff, [-10, 0, 17], [10, 0, 17], [10, 0, -17], [-10, 0, -17])
  for (const wall of [north, south]) {
    if (wall === north) strip(wall, 'stone', stone, 0, 0, 0, 20, 18)
    else {
      for (const s of signs) strip(wall, 'stone', stone, s * 6.77, 0, 0, 6.46, gate.height)
      strip(wall, 'stone', stone, 0, gate.height, 0, 20, 18 - gate.height)
    }
    for (const [y, h, depth, c] of [
      [0.44, 0.85, 0.52, shadow],
      [0.97, 0.08, 0.56, gold],
      [2.38, 0.24, 0.52, bone],
      [2.54, 0.06, 0.58, gold],
      [14.7, 0.35, 0.52, bone],
    ])
      if (wall === south && y < gate.height) {
        for (const s of signs) block(wall, 'trim', c, s * 6.77, y, 0, 6.46, h, depth)
      } else block(wall, 'trim', c, 0, y, 0, 20, h, depth)
    for (const s of signs) {
      window(wall, 8.34 * s, 1.52, 0.31, 2.28, 6.45)
      pilaster(wall, 6.38 * s, 8.63)
      arch(wall, 8.34 * s, 6, 0.42, 1.21, 1.95, 0.22, 0.19, bone)
    }
    arch(wall, 0, 8.43, 0.53, 5.94, 6.39, 0.45, 0.33, bone)
  }
  // North apse. The phase marks project clear of the leaded window.
  strip(north, 'rose', 0xffffff, 0, 3.65, 0.23, 10.8, 10.8, 1.65)
  glow(north, 0, 9.05, 0.31, 8, 0x61c3ff, 0.27)
  clockwork({ low, north, panel, block, lathe, strip, glow })
  for (const x of [-4.7, -3.26, 3.26, 4.7]) window(north, x, 0.27, 0.36, 1.23, 2.86, 0x99ceff)
  for (const x of [-2, -1, 0, 1, 2]) {
    strip(north, 'trim', 0x29395e, x, 0.24, 0.35, 0.99, 2.64)
    wedge(north, x, 1.56, 0.37, 0.39, 1.03, gold)
    wedge(north, x, 1.56, 0.39, 0.31, 0.9, blue)
  }
  const hands = []
  for (const [len, rate, start] of [
    [2.4, 1, -0.65],
    [3.54, 12, 0.86],
  ]) {
    const hand = pointer(len)
    hand.position.set(0, 9.05, -16.48 + 0.003 * rate)
    hand.name = 'Astral clock hand'
    group.add(hand)
    hands.push({ hand, rate, start })
  }
  // The south door is inset in burnished timber behind two brass leaves.
  for (const side of signs) {
    pilaster(south, side * 3.99, 7.08)
    window(south, side * 5.19, 0.68, 0.45, 1.37, 6.8)
  }
  arch(south, 0, gate.height, 0.47, 3.62, 3.23, 0.44, 0.35, bone)
  for (const i of [-1, 0, 1]) window(south, i * 1.55, 11.1, 0.51, 1.36, 3.2 - Math.abs(i) * 0.65)
  for (const side of signs) window(south, side * 4.54, 8.1, 0.51, 1.28, 3.26)
  // Ribbed vault. Offset brass beads draw the eye down the nave.
  const slices = low ? 18 : 30
  const vault = (i, z, dy = 0) => {
    const a = (PI * i) / slices
    return [6.8 * cos(a), 9.08 + 7.27 * sin(a) + dy, z]
  }
  for (let i = 0; i < slices; i++) {
    panel('trim', 0x253c6c, vault(i, 17), vault(i + 1, 17), vault(i + 1, -17), vault(i, -17))
    if (i % 3 === 0)
      panel(
        'brass',
        gold,
        vault(i, 17, -0.06),
        vault(i + 0.065, 17, -0.06),
        vault(i + 0.065, -17, -0.06),
        vault(i, -17, -0.06),
      )
    for (const z of bays) {
      const point = (k, d, h) => vault(k, z + d, h)
      for (const s of signs) {
        panel(
          'trim',
          bone,
          point(i, s * 0.24, -0.42),
          point(i + 1, s * 0.24, -0.42),
          point(i + 1, s * 0.24, 0),
          point(i, s * 0.24, 0),
        )
        panel(
          'brass',
          gold,
          point(i, s * 0.24, -0.43),
          point(i + 1, s * 0.24, -0.43),
          point(i + 1, s * 0.18, -0.43),
          point(i, s * 0.18, -0.43),
        )
      }
      panel(
        'trim',
        bone,
        point(i, -0.18, -0.42),
        point(i + 1, -0.18, -0.42),
        point(i + 1, 0.18, -0.42),
        point(i, 0.18, -0.42),
      )
    }
  }
  for (let j = 0; j < (low ? 88 : 184); j++) {
    const d = rand() * slices,
      z = rand() * 33.4 - 16.7
    const r = 0.03 + 0.14 * rand()
    panel(
      'glow',
      rand() < 0.25 ? 0xa1d6ff : 0xffda7c,
      vault(d - 0.14 * r, z, -0.06),
      vault(d, z - r, -0.06),
      vault(d + 0.14 * r, z, -0.06),
      vault(d, z + r, -0.06),
    )
  }
  for (const side of signs) {
    const p = frame(side * 10, 0, 0, (-side * PI) / 2)
    const col = frame(side * 6.6, 0, 0, (-side * PI) / 2)
    for (const s of signs) strip(p, 'stone', stone, s * 10.25, 0, 0, 13.5, 10.2)
    strip(p, 'stone', stone, 0, 7.7, 0, 7.02, 2.5)
    block(p, 'trim', 0x69708b, 0, 9.31, 1.7, 34, 0.44, 3.85)
    for (const z of signs) {
      pilaster(p, 12.47 * z, 9.03)
      pilaster(p, 4.65 * z, 9.03)
      window(p, 14.61 * z, 1.61, 0.15, 2.53, 6.62, 0xa2c6ff)
    }
    for (const x of [1.21, 2.88]) block(p, 'brass', gold, 0, 9.08, x, 34, 0.08, 0.09)
    block(col, 'trim', bone, 0, 9.06, 0, 34, 0.57, 0.92)
    block(col, 'brass', gold, 0, 8.72, 0, 34, 0.12, 1.06)
    // Short terminal bays return the ceiling to each wall pilaster.
    for (const s of signs) arch(col, s * 14.5, 4.68, 0, 2.08, 3.49, 0.385, 0.29, bone, 8.79)
    for (const x of [-8, 0, 8]) {
      arch(col, x, 4.68, 0, 3.6, 3.49, 0.45, 0.31, bone, 8.79)
      if (x) {
        for (let j = -1; j <= 1; j++) window(p, x + j * 1.87, 1.2, 0.04, 1.72, 7.61 - Math.abs(j))
      }
    }
    for (const z of bays) {
      const x = side * 6.6
      lathe(x, 0, z, low ? 8 : 12, [
        [0, 0.84],
        [0.24, 0.84, 'trim', shadow],
        [0.37, 0.76, 'trim', bone],
        [0.46, 0.76, 'brass', gold],
        [0.57, 0.67, 'trim', bone],
        [1.22, 0.64, 'trim', shadow],
        [1.45, 0.56, 'trim', bone],
        [1.56, 0.6, 'brass', gold],
        [2.48, 0.51, 'trim', bone],
        [3.6, 0.46, 'trim', bone],
        [4.5, 0.46, 'trim', bone],
        [4.6, 0.57, 'brass', gold],
        [4.76, 0.72, 'trim', bone],
        [5, 0.76, 'trim', shadow],
        [5.15, 0.72, 'brass', gold],
        [5.41, 0.53, 'trim', bone],
        [8.56, 0.47, 'trim', bone],
        [8.81, 0.73, 'brass', gold],
        [9.26, 0.74, 'trim', bone],
      ])
      for (const u of [-0.27, 0.27]) block(col, 'brass', gold, z + u, 3.1, 0.39, 0.062, 2.92, 0.1)
      block(col, 'brass', gold, z, 2.88, 0.68, 0.28, 0.26, 0.82)
      block(col, 'glow', 0xffbd6e, z, 3.41, 0.94, 0.28, 0.79, 0.28, 0.39, 0.39)
      block(col, 'brass', gold, z, 3.98, 0.94, 0.49, 0.36, 0.49, 0.08, 0.08)
      for (const u of [-0.17, 0.17]) block(col, 'brass', gold, z + u, 3.42, 1.13, 0.031, 0.9, 0.05)
      glow(col, z, 3.42, 1.15, 1.8, 0xff8e2b, 0.71)
      for (const s of signs) {
        for (const [offset, w, c] of [
          [0, 1.15, gold],
          [0.024, 0.985, blue],
        ]) {
          const a = z + s * 0.94
          // Hang the standard on the nave side, clear of the rising arch.
          const banner = frame(x - side * 0.96, 0, a, s === 1 ? 0 : PI)
          strip(banner, 'trim', c, 0, 5.9 + offset, offset, w, 2.76 - offset)
          panel(
            'trim',
            c,
            banner(-w / 2, 5.91 + offset, offset),
            banner(0, 5.48 + offset * 3, offset),
            banner(w / 2, 5.91 + offset, offset),
          )
          if (offset) {
            // The fabric has a lined reverse. Seen from a side aisle the
            // back used to expose the entire sheet of gilded edging.
            strip(banner, 'trim', blue, 0, 5.93, -0.023, w, 2.73)
            panel(
              'trim',
              blue,
              banner(-w / 2, 5.936, -0.023),
              banner(0, 5.55, -0.023),
              banner(w / 2, 5.936, -0.023),
            )
            wedge(banner, 0, 7.17, -0.043, 0.27, 0.72, gold)
            wedge(banner, 0, 7.17, -0.066, 0.228, 0.644, blue)
            wedge(banner, 0, 7.17, 0.05, 0.33, 0.9, gold)
            wedge(banner, 0, 7.17, 0.06, 0.16, 0.59, blue)
            block(banner, 'brass', gold, 0, 8.64, 0.04, 1.34, 0.12, 0.11)
            block(banner, 'brass', highlight, 0, 8.65, 0.04, 0.15, 0.18, 0.13)
          }
        }
      }
    }
    for (const z of [-8.5, 8.5]) {
      block(p, 'trim', wood, z, 0.45, 0.66, 6.53, 0.25, 1.08)
      block(p, 'trim', wood, z, 0.87, 0.17, 6.53, 0.84, 0.27)
      for (let i = -3; i <= 3; i++) block(p, 'trim', wood, z + i, 0.24, 0.69, 0.16, 0.48, 0.89)
    }
    wing(side, p)
  }

  function wing(s, p) {
    const jade = s < 0
    const tint = jade ? 0x64efc7 : 0xff9e55
    const wall = frame(20 * s, 0, 0, (-s * PI) / 2)
    // Paired walls and extrados keep the upper arch closed from both sides.
    for (const jamb of signs) pilaster(p, jamb * 3.72, 4)
    arch(p, 0, 4, 0, 3.43, 3.21, 0.35, 0.33, bone)
    for (const j of signs) {
      const pos = (k) =>
        p(
          j * 3.51 * cos((k * PI) / 32),
          4 + 3.21 * (sin((k * PI) / 32) + 0.14 * (1 - cos((k * PI) / 32))),
          0,
        )
      for (let k = 0; k < 16; k++) {
        const a = pos(k),
          b = pos(k + 1)
        panel('trim', 0x6e7595, a, b, [b[0], 7.74, b[2]], [a[0], 7.74, a[2]])
      }
    }
    block(wall, 'trim', 0x56658a, 0, 8.35, 5, 12.26, 0.37, 10.4)
    for (const x of [-4.6, 0, 4.6]) block(wall, 'brass', gold, x, 8.12, 5, 0.11, 0.11, 10.16)
    strip(wall, 'stone', stone, 0, 0, 0, 12, 8.4)
    panel(
      'floor',
      jade ? 0xafeedb : 0xffc1a3,
      wall(-6, 0, 0),
      wall(6, 0, 0),
      wall(6, 0, 10),
      wall(-6, 0, 10),
    )
    for (let i = -2; i <= 2; i++)
      window(wall, i * 1.93, 0.89, 0.09, 1.81, 7.11 - Math.abs(i) * 1.24, tint)
    for (const face of signs) {
      const q = frame(15 * s, 0, -face * 6, face === 1 ? 0 : PI)
      strip(q, 'stone', stone, 0, 0, 0, 10, 8.4)
      block(q, 'trim', bone, 0, 8, 0.12, 10, 0.42, 0.66)
      block(q, 'brass', gold, 0, 7.72, 0.17, 10, 0.12, 0.69)
      for (let i = -1; i <= 1; i++) {
        const dx = i * 2.78
        arch(q, dx, 5.1, 0.33, 1.12, 1.49, 0.18, 0.13, bone)
        wedge(q, dx, 5.85, 0.17, 0.39, 0.64, gold)
        wedge(q, dx, 5.85, 0.22, 0.26, 0.46, tint, 'glow')
        for (const u of [-1, 1]) block(q, 'trim', wood, dx + u * 1.25, 2.71, 0.5, 0.13, 4.73, 0.57)
      }
      for (let i = -1; i <= 1; i++) {
        const dx = i * 2.78
        block(q, 'trim', wood, dx, 2.47, 0.21, 2.75, 4.94, 0.4)
        block(q, 'trim', 0x1d1729, dx, 2.58, 0.43, 2.49, 4.44, 0.12)
        block(q, 'brass', gold, dx, 4.98, 0.35, 2.78, 0.1, 0.74)
        for (let j = 1; j < 6; j++) {
          const y = 0.36 + j * 0.76
          block(q, 'trim', wood, dx, y, 0.62, 2.67, 0.12, 0.56)
          if (jade) {
            for (let n = -2; n <= 2; n++) {
              const [x, , z] = q(dx + n * 0.45, y, 0.7)
              const h = 0.32 + rand() * 0.29
              lathe(x, y, z, low ? 4 : 6, [
                [0.06, 0.121],
                [
                  h * 0.72,
                  0.15,
                  'trim',
                  [0x37bda3, 0x458fbc, 0x8956bb, 0x297687, 0x99704e, 0x789346][
                    Math.floor(rand() * 6)
                  ],
                ],
                [h * 0.86, 0.07, 'trim', tint],
                [h, 0.07, 'brass', gold],
                [h + 0.046, 0, 'trim', wood],
              ])
            }
          } else {
            for (let n = -5; n <= 5; n++) {
              const h = 0.38 + rand() * 0.3
              const color = [0x9c4341, 0x274266, 0xb47942, 0x224447, 0x5b2a3b][
                Math.floor(rand() * 5)
              ]
              const x = dx + n * 0.219
              // Only the spine, cover edges and top are exposed. Omit the
              // back and bottom faces pressed against the wood.
              const lo = y + 0.06,
                hi = lo + h
              const a = x - 0.102,
                b = x + 0.102
              strip(q, 'trim', color, x, lo, 0.875, 0.204, h, 0.81, 1)
              for (const u of [a, b])
                panel(
                  'trim',
                  color,
                  q(u, lo, 0.49),
                  q(u, lo, 0.875),
                  q(u, hi, 0.875),
                  q(u, hi, 0.49),
                )
              panel('trim', bone, q(a, hi, 0.49), q(a, hi, 0.875), q(b, hi, 0.875), q(b, hi, 0.49))
              strip(q, 'brass', gold, x, y + h - 0.09, 0.885, 0.185, 0.027)
            }
          }
        }
      }
      for (const dx of [-2.8, 0, 2.8]) {
        glow(q, dx, 2.3, 1.07, 1.75, tint, 0.23)
        block(q, 'trim', wood, dx, 0.46, 0.94, 2.75, 0.92, 0.65)
        block(q, 'trim', bone, dx, 0.96, 0.94, 2.79, 0.09, 0.73)
        for (const u of [-1, 1])
          block(q, 'brass', gold, dx + u * 1.29, 0.47, 1.3, 0.047, 0.91, 0.085)
        for (const col of [-1, 1]) {
          strip(q, 'trim', 0x321927, dx + col * 0.67, 0.09, 1.274, 1.15, 0.76)
          wedge(q, dx + col * 0.67, 0.47, 1.29, 0.16, 0.25, gold)
        }
      }
    }
    glow(wall, 0, 3.3, 0.34, 4.6, tint, 0.44)
  }

  // A two-tier brass luminary suspended above the inlaid compass.
  lathe(0, 0, 0, 12, [
    [10, 0.03],
    [10.82, 0.47, 'glow', highlight],
    [11.35, 0.13, 'brass', gold],
    [12.1, 0.39, 'brass', gold],
    [12.3, 0.053, 'brass', gold],
    [16.42, 0.053, 'brass', gold],
  ])
  for (const [y, r] of [
    [11.3, 2.57],
    [12.53, 1.54],
  ]) {
    lathe(0, y, 0, 32, [
      [0, r - 0.16],
      [0, r, 'brass', gold],
      [0.26, r, 'brass', gold],
      [0.26, r - 0.16, 'brass', highlight],
      [0, r - 0.16, 'trim', wood],
    ])
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12
      const p = frame(0, y, 0, a)
      block(p, 'brass', gold, 0, 0.27, r - 0.08, 0.21, 0.27, 0.23)
      block(p, 'glow', 0xffe2a6, 0, 0.65, r - 0.08, 0.145, 0.54, 0.145, 0.032, 0.032)
      wedge(p, 0, -0.33, r - 0.06, 0.092, 0.33, highlight, 'glow')
      glow(p, 0, 0.65, r + 0.033, 0.78, 0xffa243, 0.95)
      if (i % 3 === 0) {
        // Crossing straps remain visible edge-on from directly below.
        panel(
          'brass',
          gold,
          p(0, 0.24, r - 0.073),
          p(0, 0.24, r + 0.006),
          p(0, 3.21, 0.057),
          p(0, 3.21, -0.045),
        )
        panel(
          'brass',
          gold,
          p(-0.025, 0.24, r),
          p(0.025, 0.24, r),
          p(0.025, 3.21, 0),
          p(-0.025, 3.21, 0),
        )
      }
    }
  }
  build(group)
  for (const mesh of group.children) {
    if (mesh.material === materials.floor) alignPavement(mesh.geometry)
    mesh.name = mesh.name.replace('Citadel ·', 'Court ·')
    if ([materials.stone, materials.trim, materials.brass].includes(mesh.material)) shade(mesh)
  }
  const motes = !low && stardust(group, rand)
  const doors = courtDoors(true)
  group.add(doors.group)
  function update(time, player, night, dusk = night ? 1 : 0) {
    doors.update(player)
    opening.value.set(gateOpening(player), dusk)
    if (motes) {
      motes.visible = Math.abs(player?.x ?? 0) < 16
      motes.position.y = 0.14 * sin(time * 0.44)
      motes.position.x = 0.18 * cos(time * 0.3)
    }
    for (const { hand, rate, start } of hands) hand.rotation.z = start - (rate * time * PI) / 360
    materials.halo.opacity = 0.88 + 0.04 * sin(time * 2.51) + 0.04 * sin(time * 4.81)
    materials.glass.color.setScalar(night ? 0.76 : 0.95)
  }
  return { group, blocked: courtBlocked, update }
}
