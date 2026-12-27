import * as T from 'three'

// Local construction planes point outward. +X moves to the right along a
// façade and +Z moves out, so the same doorway can be used on any wall.
export function frame(x, y, z, angle = 0) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return (u, v, d = 0) => [x + u * c + d * s, y + v, z + d * c - u * s]
}

export function masonry(materials) {
  const groups = new Map()
  const color = new T.Color()
  function group(name) {
    if (!groups.has(name)) groups.set(name, { xyz: [], uv: [], rgb: [], ids: [] })
    return groups.get(name)
  }
  function vertex(g, pos, u, v, brightness) {
    g.xyz.push(...pos)
    g.uv.push(u, v)
    g.rgb.push(color.r * brightness, color.g * brightness, color.b * brightness)
  }
  // The U interval can select one tile from a shared material atlas.
  function panel(mat, tint, a, b, c, d, u = 1, v = 1, base = 1, top = 1, uStart = 0) {
    const g = group(mat)
    const n = g.xyz.length / 3
    color.set(tint)
    vertex(g, a, uStart, 0, base)
    vertex(g, b, u, 0, base)
    vertex(g, c, u, v, top)
    g.ids.push(n, n + 1, n + 2)
    if (d) {
      vertex(g, d, uStart, v, top)
      g.ids.push(n, n + 2, n + 3)
    }
  }

  // Use world-space courses on the irregular sections above an arch so that
  // a single row of blocks continues from one jamb to the other.
  function spandrel(tint, a, b, c, d) {
    const g = group('stone')
    const n = g.xyz.length / 3
    color.set(tint)
    for (const v of [a, b, c, d]) vertex(g, v, (v[0] + v[2]) / 5, v[1] / 5, 1)
    g.ids.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }

  function block(p, mat, tint, x, y, z, w, h, d, topW = w, topD = d) {
    const bottom = [],
      top = []
    for (const [sx, sz] of [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      bottom.push(p(x + (sx * w) / 2, y, z + (sz * d) / 2))
      top.push(p(x + (sx * topW) / 2, y + h, z + (sz * topD) / 2))
    }
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      panel(
        mat,
        tint,
        bottom[i],
        bottom[j],
        top[j],
        top[i],
        (i % 2 ? d : w) / 5,
        h / 5,
        h > 3 ? 0.64 : 0.81,
        mat === 'roof' ? 1.1 : 1,
      )
    }
    panel(mat, tint, ...top, w / 5, d / 5)
    panel(mat, tint, ...bottom.reverse(), w / 5, d / 5, 0.6, 0.6)
  }

  // Body, cornices, eaves and roof share closed profiles. The two horizontal
  // segments in each profile seal caps without hidden full cylinders.
  function lathe(x, y, z, sides, profile) {
    const step = (Math.PI * 2) / sides
    for (let j = 1; j < profile.length; j++) {
      const [h1, r1] = profile[j - 1]
      const [h2, r2, mat, tint, light = 1] = profile[j]
      const g = group(mat)
      const n = g.xyz.length / 3
      const u = Math.max(1, Math.round((Math.PI * (r1 + r2)) / 5))
      color.set(tint)
      for (let i = 0; i <= sides; i++) {
        const s = Math.sin((i - 0.5) * step)
        const c = Math.cos((i - 0.5) * step)
        vertex(
          g,
          [x + s * r1, y + h1, z + c * r1],
          (u * i) / sides,
          0,
          light * (h2 - h1 > 4 ? 0.62 : 0.92),
        )
        vertex(
          g,
          [x + s * r2, y + h2, z + c * r2],
          (u * i) / sides,
          Math.max(0.2, (h2 - h1) / 5),
          light,
        )
        if (i < sides) {
          const k = n + 2 * i
          if (r1) g.ids.push(k, k + 2, k + 3)
          if (r2) g.ids.push(k, k + 3, k + 1)
        }
      }
    }
  }

  function build(root) {
    for (const [name, g] of groups) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(g.xyz, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(g.rgb, 3))
      if (materials[name].map) geo.setAttribute('uv', new T.Float32BufferAttribute(g.uv, 2))
      geo.setIndex(g.ids)
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
      const mesh = new T.Mesh(geo, materials[name])
      mesh.name = 'Citadel · ' + name
      mesh.castShadow = mesh.receiveShadow = !materials[name].isMeshBasicMaterial
      root.add(mesh)
    }
    groups.clear()
  }
  return { panel, spandrel, block, lathe, build }
}
