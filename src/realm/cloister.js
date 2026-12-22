import * as T from 'three'
import { frame, masonry } from './citadel-mesh.js'
import { prng } from './valley.js'

// Salt stains, veins and fine pitting on the limestone.
function alabaster(random) {
  const n = 128
  const pixels = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (n * y + x) * 4
      const u = (x * Math.PI) / 64,
        v = (y * Math.PI) / 64
      const vein = Math.sin(u * 2 + 2 * Math.sin(v) + 0.21 * Math.sin(u * 9 + v * 8))
      const shade = 186 + 26 * vein + 36 * random() - 36 * Math.pow(vein, 18)
      pixels.set([shade, shade, shade, 255], i)
    }
  const map = new T.DataTexture(pixels, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return new T.MeshLambertMaterial({ map, vertexColors: true })
}

export function cloister(scene, texture, site, low) {
  const root = new T.Group()
  root.position.set(site.x, site.y, site.z)
  root.name = 'Tidal Cloister'
  scene.add(root)
  const random = prng(1882)
  const mat = {
    stone: alabaster(random),
    brass: new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.32,
      roughness: 0.36,
      side: T.DoubleSide,
    }),
    glow: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  }
  const { panel, lathe, block, build } = masonry(mat)
  const bone = 0xf5eedb,
    gold = 0xffca69,
    slate = 0x356279,
    tide = 0x64e3e9
  const tau = 2 * Math.PI
  const polar = (a, r, h) => [Math.sin(a) * r, h, Math.cos(a) * r]
  const lights = []
  // Individually cut radial paving stones surround a twelve-point tide dial.
  function band(r, w, h, material, color, segments = 96, gap = 0) {
    for (let i = 0; i < segments; i++) {
      const a = (tau * i) / segments + gap,
        b = (tau * (i + 1)) / segments - gap
      panel(
        material,
        Array.isArray(color) ? color[i % color.length] : color,
        polar(a, r, h),
        polar(a, r + w, h),
        polar(b, r + w, h),
        polar(b, r, h),
        0.9,
        0.81,
      )
    }
  }
  band(1.32, 9.35, 0.013, 'stone', 0x253649)
  for (let i = 0; i < 6; i++) {
    band(
      1.51 + i * 1.5,
      1.474,
      0.028,
      'stone',
      i < 3 ? [0x37617a, 0x4c7784, 0x426476] : [0x8a9da1, 0x93a3a1, 0x92a2a4, 0x7b969c],
      24 + i * 8,
      0.0017,
    )
  }
  for (const r of [1.99, 2.35, 5.48, 5.94, 8.06, 9.98]) band(r, 0.086, 0.044, 'brass', gold)
  for (const r of [2.19, 5.73, 10.23]) band(r, 0.035, 0.047, 'glow', tide)
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48
    const p = frame(0, 0.052, 0, a)
    const diamond = (y, d, w, r, m, c) =>
      panel(m, c, p(0, y, d + r), p(w, y, d), p(0, y, d - r), p(-w, y, d))
    diamond(0, 5.76, 0.113, 0.195, 'brass', bone)
    if (i % 2) continue
    diamond(0, 3.88, 0.462, i % 4 ? 1 : 1.42, 'brass', gold)
    diamond(0.007, 3.88, 0.339, i % 4 ? 0.85 : 1.24, 'stone', slate)
    if (i % 4 === 0) diamond(0.011, 3.88, 0.093, 1.02, 'glow', tide)
  }

  function pendant(x, y, z) {
    lathe(x, y, z, 6, [
      [-0.58, 0],
      [-0.24, 0.18, 'brass', gold],
      [-0.16, 0.192, 'brass', gold],
      [0.22, 0.24, 'glow', 0xffeaa5, 2.3],
      [0.28, 0.29, 'brass', gold],
      [0.48, 0.062, 'brass', gold],
      [0.66, 0, 'brass', gold],
    ])
    lights.push(x, y, z)
  }

  // Drums, narrow flutes and carved lozenges follow the original pillars.
  for (let i = 1; i < 12; i++) {
    if (i === 3 || i === 9) continue
    const a = (i * tau) / 12,
      h = i === 2 ? 3 : i === 10 ? 5 : 9
    const [x, , z] = polar(a, 9, 0)
    lathe(x, 0, z, 16, [
      [0.1, 0.77],
      [0.215, 0.8, 'stone', slate],
      [0.47, 0.79, 'stone', slate],
      [0.51, 0.81, 'brass', gold],
      [0.79, 0.79, 'stone', bone],
      [0.96, 0.737, 'brass', gold],
      [1.15, 0.638, 'stone', bone],
      [h - 0.91, 0.631, 'stone', bone],
      [h - 0.74, 0.748, 'stone', bone],
      [h - 0.55, 0.78, 'brass', gold],
      [h - 0.38, 0.805, 'stone', slate],
      [h - 0.33, 0.812, 'glow', tide],
      [h - 0.08, 0.83, 'stone', slate],
      [h + 0.19, 0.99, 'brass', gold],
    ])
    for (let j = 0; j < 12; j++) {
      const p = frame(x, 0, z, a + (j * tau) / 12)
      block(p, 'stone', bone, 0, 1.07, 0.628, 0.1, h - 1.91, 0.109, 0.085, 0.093)
      if (j % 2 === 0) {
        block(p, 'brass', gold, 0, 1.04, 0.69, 0.026, h - 1.86, 0.035)
        panel(
          'brass',
          gold,
          p(0, 0.48, 0.814),
          p(0.088, 0.65, 0.814),
          p(0, 0.81, 0.814),
          p(-0.088, 0.65, 0.814),
        )
      }
    }
    if (h < 8) continue
    const p = frame(x, 0, z, a + Math.PI)
    for (const y of [1.91, 6.47]) {
      block(p, 'brass', gold, 0, y, 0.72, 0.29, 0.17, 0.63)
    }
    const plate = (mat, tint, w, h, d) =>
      panel(mat, tint, p(0, 4.2 - h, d), p(w, 4.2, d), p(0, 4.2 + h, d), p(-w, 4.2, d))
    plate('brass', gold, 0.455, 2.41, 0.83)
    plate('stone', slate, 0.383, 2.2, 0.842)
    plate('glow', tide, 0.125, 1.27, 0.86)
    plate('brass', gold, 0.069, 0.83, 0.88)
    if (i < 4 || i >= 8) continue
    const q = a + Math.PI / 12
    // Concentric mouldings and an open quatrefoil above the suspended lamp.
    const orient = frame(0, 0, 0, q)
    const at = (u, v, d) => orient(u, v, 8.34 - d)
    function arc(cx, cy, rx, ry, start, end, w, d, mat, c) {
      const n = low ? 16 : 24
      const pt = (k, r) => at(cx + (rx + r) * Math.cos(k), cy + (ry + r) * Math.sin(k), d)
      for (let j = 0; j < n; j++) {
        const t = start + ((end - start) * j) / n,
          b = start + ((end - start) * (j + 1)) / n
        panel(mat, c, pt(t, 0), pt(t, w), pt(b, w), pt(b, 0))
      }
    }
    arc(0, 7.07, 2.01, 3.21, 0, Math.PI, 0.19, 0.07, 'brass', gold)
    arc(0, 7.07, 1.94, 3.11, 0, Math.PI, 0.041, 0.06, 'glow', tide)
    arc(0, 7.07, 1.91, 1.99, 0, Math.PI, 0.095, 0.05, 'brass', gold)
    arc(0, 9.6, 0.55, 0.55, 0, tau, 0.078, 0.072, 'brass', gold)
    for (let j = 0; j < 4; j++) {
      const theta = (tau * j) / 4
      arc(
        0.27 * Math.cos(theta),
        9.6 + 0.27 * Math.sin(theta),
        0.19,
        0.19,
        0,
        tau,
        0.044,
        0.076,
        'glow',
        tide,
      )
    }
    const [u, , v] = at(0, 0, 0.07)
    const drop = i % 2 ? 1.89 : 2.62
    lathe(u, 9.03, v, 5, [
      [-drop, 0.024],
      [0, 0.024, 'brass', gold],
    ])
    pendant(u, 8.62 - drop, v)
  }
  build(root)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(lights, 3))
  const firelight = new T.PointsMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    color: 0xffb559,
    blending: T.AdditiveBlending,
    size: 3.7,
  })
  root.add(new T.Points(g, firelight))
  return (time) => {
    firelight.opacity = 0.81 + 0.12 * Math.sin(3.1 * time)
    mat.glow.color.setScalar(1.19 + 0.23 * Math.sin(time * 1.93))
  }
}
