import * as T from 'three'
import { geometry } from './forest-shapes.js'
import { prng } from './valley.js'

const { sin, cos, PI } = Math

// One high-contrast mask per quality tier. A twig fans out from each
// patch, giving the clusters a legible outline even against a bright sky.
function appleLeaves(low) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = low ? 192 : 384
  const g = canvas.getContext('2d')
  g.scale(canvas.width / 384, canvas.height / 384)
  const rand = prng(931)
  function leaf(x, y, a, l) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    const c = 128 + Math.floor(rand() * 127)
    g.fillStyle = 'rgb(' + c + ',' + c + ',' + c + ')'
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(-l * 0.44, -l * 0.13, -l * 0.31, -l * 0.67, 0, -l)
    g.bezierCurveTo(0.28 * l, -l * 0.71, 0.36 * l, -l * 0.21, 0, 0)
    g.fill()
    g.restore()
  }
  for (let j = 0; j < 19; j++) {
    const skew = (j - 9) / 9
    const top = 56 + 130 * skew ** 2 + rand() * 94,
      x = 192 + skew * 135
    g.beginPath()
    g.moveTo(192, 357)
    g.quadraticCurveTo(192 + skew * 26, 173, x, top)
    g.lineWidth = 3
    g.strokeStyle = '#86888b'
    g.stroke()
    for (let i = 0; i < 33; i++) {
      const t = rand(),
        u = 1 - t
      const px = 192 + 2 * t * u * skew * 26 + t * t * (x - 192)
      const py = u * u * 357 + 2 * t * u * 173 + t * t * top
      leaf(
        px + rand() * 47 - 24,
        py + rand() * 24 - 12,
        skew * 0.65 + (i % 2 ? 1 : -1) * rand() * 1.8,
        34 + rand() * 26,
      )
    }
  }
  return new T.CanvasTexture(canvas)
}

export function plantOrchard(k, clock, dusk) {
  const { shell, detail, low, ripe, apple, branch, post, put, gem, lights } = k
  const rand = prng(845172)
  const list = []
  const palettes = [
    [0xbb4025, 0xe77a2c, 0xf6a62c, 0xffbd4b],
    [0x79232f, 0x9b2032, 0xce392a, 0xef6d2b],
    [0x9a4523, 0xd18a21, 0xe7ad34, 0xffd668],
  ]
  function grow(x, z, size, bend, palette, hero = false) {
    const trunk = 0x633636
    const point = (u, y, v) => [x + size * u, y * size, z + v * size]
    const polar = (a, y, r) => point(bend * 0.71 + r * cos(a), y, r * sin(a))
    const main = [
      point(0, -0.58, 0),
      point(0.26 * bend, 1.93, 0),
      point(-0.11 * bend, 3.56, 0.19),
      point(0.81 * bend, 5.77, -0.265),
      point(0.7 * bend, 7.59, 0.26),
    ]
    branch(
      shell,
      trunk,
      main,
      [0.91, 0.61, 0.491, 0.324, 0.144].map((r) => size * r),
      hero ? 8 : 5,
    )
    post(x, z, hero ? 1.18 : 0.79 * size, 5.31 * size)
    const bark = geometry(),
      leaves = geometry()
    // Exposed roots taper into the soil. Leave room for the basket in front.
    for (let i = 0; i < (hero ? 8 : 4); i++) {
      const a = i * (hero ? PI / 4 : PI / 2) + 0.194
      if (hero && sin(a) > 0.76) continue
      const stem = (r, y, turn = 0) =>
        new T.Vector3(...point(r * cos(a + turn), y, r * sin(a + turn)))
      bark.trunk(
        [stem(0.35, 0.84), stem(0.93, 0.155, 0.14), stem(1.48, -0.094, 0.27)],
        [0.34 * size, 0.22 * size, 0.074 * size],
        hero ? 5 : 3,
      )
    }
    if (hero) {
      const scatter = prng(3856)
      for (let i = 0; i < (low ? 18 : 37); i++) {
        const a = i * 2.4,
          radius = 1.63 + 1.91 * scatter()
        put(
          detail,
          gem,
          palette[i % 4],
          x + radius * cos(a),
          0.04,
          z + radius * sin(a),
          0.143,
          0.04,
          0.082,
          0.08,
          scatter() * PI,
        )
      }
    }
    for (let i = 0; i < (hero ? 12 : 8); i++) {
      const a = 2.391 * i + z
      const reach = (hero ? 4.19 : 4.81) - 0.28 * i + rand() * 0.731
      const y = 4.75 + 0.351 * i + rand() * 0.49
      const start = main[1 + Math.floor(i / 4)]
      const fork = polar(a + 0.18, y - 1.19, reach * 0.48)
      const tip = polar(a, y, reach * 0.91)
      bark.trunk(
        [start, fork, tip].map((p) => new T.Vector3(...p)),
        [0.374 * size, 0.196 * size, 0.042 * size],
        hero ? 5 : 3,
      )
      if (hero || i % 3 === 0) {
        const [u, h, v] = tip
        const r = (0.191 + rand() * 0.106) * size
        const h0 = h - 0.71 * size
        put(detail, k.wire, trunk, u, h - 0.34 * size, v, 0.028 * size, 0.73 * size, 0.028 * size)
        if (hero) apple(detail, u, h0, v, r, i % 2 ? 0xe94c1b : 0xa82317)
        else put(detail, k.pebble, 0xd63c1e, u, h0, v, r)
        put(
          lights,
          gem,
          0xff8c22,
          u - 0.32 * r,
          h0 + 0.11 * r,
          v + r,
          0.15 * r,
          0.26 * r,
          0.132 * r,
        )
        if (hero) k.glows.push([u, h0, v, 0.249])
      }
      const count = hero ? 4 : 3
      for (let j = 0; j < count; j++) {
        const h = j === 0 ? fork : tip
        const dir = a + j * 2.03
        const tip2 = new T.Vector3(
          h[0] + cos(dir) * 0.84 * size,
          h[1] + 0.306 * size,
          h[2] + sin(dir) * 0.84 * size,
        )
        if (hero) bark.trunk([new T.Vector3(...h), tip2], [0.09 * size, 0.019 * size], 3)
        for (let m = 0; m < (low ? 5 : 8); m++) {
          const heading = dir + m * 2.4
          const run = 1.87 + 0.61 * rand()
          leaves.spray(
            tip2,
            heading,
            size * run,
            size * ((m % 3 ? 1.64 : -1.52) + rand() * 0.74),
            size * 3.85,
            0.96,
          )
        }
      }
    }
    shell.push({ g: bark.finish(), color: new T.Color(trunk) })
    const g = leaves.finish(),
      col = g.attributes.color,
      p = g.attributes.position
    const colors = palette.map((c) => new T.Color(c))
    for (let i = 0; i < p.count; i++) {
      const t = Math.min(
        2.99,
        Math.max(0, (p.getY(i) / size - 3.12) * 0.448 + 0.26 * sin(p.getX(i) * 1.79)),
      )
      const j = Math.floor(t),
        blend = t - j,
        c = colors[j],
        b = colors[j + 1],
        light = col.getX(i)
      col.setXYZ(
        i,
        (c.r + (b.r - c.r) * blend) * light,
        (c.g + (b.g - c.g) * blend) * light,
        (c.b + (b.b - c.b) * blend) * light,
      )
    }
    list.push(g)
  }
  grow(9, 0, 1.19, 1.4, palettes[0], true)
  grow(17, -8, 0.96, -1, palettes[1])
  grow(15.5, 13, 0.71, 1, palettes[2])
  grow(-17.6, -13, 1.31, -1, palettes[1])
  grow(-17, 15, 0.84, -1, palettes[0])
  grow(3, -22, 1.19, -1, palettes[2])
  const parts = new T.BufferGeometry()
  for (const attr of ['position', 'uv', 'color']) {
    const size = list[0].attributes[attr].itemSize
    const data = new Float32Array(list.reduce((n, g) => n + g.attributes[attr].array.length, 0))
    let start = 0
    for (const g of list) {
      data.set(g.attributes[attr].array, start)
      start += g.attributes[attr].array.length
    }
    parts.setAttribute(attr, new T.BufferAttribute(data, size))
  }
  let count = 0
  const indices = []
  for (const g of list) {
    for (const i of g.index.array) indices.push(i + count)
    count += g.attributes.position.count
  }
  parts.setIndex(indices)
  parts.computeBoundingSphere()
  parts.boundingSphere.radius += 0.25
  const material = new T.MeshBasicMaterial({
    map: appleLeaves(low),
    vertexColors: true,
    alphaTest: 0.48,
    side: T.DoubleSide,
  })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, dusk })
    shader.vertexShader =
      'uniform float clock,dusk;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   float flutter=sin(clock*1.12+position.z+sin(position.x*.55+clock*.35));
   transformed+=vec3(.11,.094,.031)*uv.y*flutter;
   vColor.rgb*=mix(1.04,.48,dusk)*(.82+flutter*.106-.18*sin(position.x*1.77+position.z));
   `,
      )
  }
  const canopy = new T.Mesh(parts, material)
  canopy.name = 'Amberwind · canopy'
  // The woven harvest basket and a group of windfalls sit on the walkable side.
  const x = 9,
    z = 1.19
  put(ripe, k.tube, 0xab6025, x, 0.336, z, 0.58, 0.51, 0.58)
  for (let i = 0; i < 4; i++)
    put(ripe, k.tube, 0xe3ae59, x, 0.14 + i * 0.144, z, 0.615, 0.064, 0.615)
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * PI) / 5
    apple(
      ripe,
      x + 0.362 * cos(a),
      0.615,
      z + 0.362 * sin(a),
      0.176,
      i % 2 ? 0xf49918 : 0xcf2a18,
      i === 1,
    )
  }
  apple(ripe, x, 0.738, z, 0.249, 0xf13017)
  put(ripe, k.ring, 0xc47c2c, x, 0.543, z, 0.587, 0.731, 0.591)
  return canopy
}

export function windfalls(k, glow, clock, dusk) {
  const rand = prng(376)
  const xyz = [],
    seeds = []
  for (const [x, y, z, r] of k.glows) {
    xyz.push(x, y, z)
    seeds.push(r * 8, 0)
  }
  for (let i = 0; i < (k.low ? 64 : 113); i++) {
    const x = i % 2 ? 9 + rand() * 11 - 5 : -12 + rand() * 12 - 6
    xyz.push(x, 0.41 + rand() * 7.58, rand() * 26 - 12)
    seeds.push(0.18 + rand() * 0.184, rand() * 6.28 + 0.03)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('seed', new T.Float32BufferAttribute(seeds, 2))
  g.computeBoundingSphere()
  g.boundingSphere.radius += 2
  const mat = new T.PointsMaterial({
    map: glow ?? null,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, dusk })
    shader.vertexShader =
      'uniform float clock,dusk;attribute vec2 seed;varying vec3 tint;\n' +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
   #include <begin_vertex>
   float sway=clock*.81+seed.y;
   tint=vec3(1.,.36,.055)*(.25+.73*dusk);
   if(seed.y>.0){
     transformed+=vec3(.64*cos(sway),.54*sin(sway),.73*sin(.76*sway));
     tint=vec3(1.,.64,.102)*(.71+.37*sin(3.*sway));
   }
   `,
        )
        .replace('gl_PointSize = size;', 'gl_PointSize = size * seed.x;')
    shader.fragmentShader =
      'varying vec3 tint;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight*=tint;\n#include <opaque_fragment>',
      )
  }
  const fireflies = new T.Points(g, mat)
  fireflies.name = 'Amberwind · fireflies'
  return fireflies
}
