import * as T from 'three'

// The final form's regalia is part of the existing opaque skin, with one
// additional bone. Even the phoenix has room for 120 triangles on mobile.
const tau = 2 * Math.PI
const { cos, sin } = Math
const patterns = {
  lumen: { r: 0.48, spokes: 8, twist: 0, reach: 0.18, tint: 0x3fccc7 },
  fox: { r: 0.46, spokes: 9, twist: 0.83, reach: 0.145, tint: 0xed86ca },
  owl: { r: 0.55, spokes: 6, twist: 0, reach: 0.154, tint: 0x6ac8ff },
  ray: { r: 0.5, spokes: 10, twist: 0.32, reach: 0.205, tint: 0xffb534 },
  hare: { r: 0.55, spokes: 5, twist: -0.6, reach: 0.084, tint: 0xa38ef9 },
  ember: { r: 0.55, spokes: 9, twist: 0.64, reach: 0.182, tint: 0xff8823 },
  hart: { r: 0.56, spokes: 8, twist: -0.43, reach: 0.185, tint: 0x6ade8a },
}

export function ascension(id, low, { bone, skin, boneList }) {
  const { r, spokes, twist, reach, tint } = patterns[id]
  const root = bone('Astral regalia', 0, [0, 0.034, -0.214])
  const gold = 0xfad38b
  const make = (count, radius, band, color, style) => {
    const pos = [],
      idx = []
    const point = (a, d, z) => pos.push(d * sin(a), 0.034 + d * cos(a), -0.214 + z)
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count
      const width = id === 'hare' ? band * (0.12 + 2 * (1 - cos(a))) : band
      const n = i * 2,
        j = (n + 2) % (count * 2)
      const offset = 0.029 * sin(a * spokes)
      point(a, radius - width, offset)
      point(a, radius + width, offset + 0.006)
      idx.push(n, j, n + 1, n + 1, j, j + 1)
    }
    add(pos, idx, color, style)
  }
  function add(pos, idx, color, style) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    skin.add(g, color, style, root)
  }
  make(low ? 20 : 44, r, 0.008, gold, 1)
  if (!low) make(44, r - 0.027, 0.0038, 0xffffea, 2)

  // Bi-pyramidal leaves spiral around Flora, flames around Cinder and a
  // silvery crescent around Luna. Their back facets face the player in flight.
  function blades(amount, radius, offset, size, color, style) {
    const pos = [],
      idx = []
    for (let i = 0; i < amount; i++) {
      const a = (tau * i) / amount + offset
      const span = size * (i % 2 === 0 ? 1 : 0.57)
      const width = id === 'fox' || id === 'hart' ? 0.047 : 0.029
      const x = radius * sin(a),
        y = 0.034 + radius * cos(a)
      const b = a + twist,
        d = pos.length / 3
      pos.push(x, y, -0.184, x, y, -0.244)
      pos.push(x + span * sin(b), y + span * cos(b), -0.214)
      pos.push(x - width * cos(b), y + width * sin(b), -0.214)
      pos.push(x - 0.065 * sin(b), y - 0.065 * cos(b), -0.214)
      pos.push(x + width * cos(b), y - width * sin(b), -0.214)
      for (let j = 0; j < 4; j++) {
        const u = d + 2 + j,
          v = d + 2 + ((j + 1) % 4)
        idx.push(d, u, v, d + 1, v, u)
      }
    }
    add(pos, idx, color, style)
  }
  blades(spokes, r + 0.013, 0, reach, tint, 2)
  if (!low) blades(spokes, r - 0.027, Math.PI / spokes, 0.076, gold, 1)

  return function animate(time, burst) {
    boneList[root].rotation.set(
      0.12 * sin(time * 1.8),
      0.13 * cos(time * 1.4),
      time * (twist < 0 ? -0.32 : 0.32),
    )
    boneList[root].scale.setScalar(1 + 0.019 * sin(time * 3.1) + 0.06 * burst)
  }
}

// A final form grows pale iridescent tips. Bake the gradient into existing
// vertex colours before uploading the skin; eyes and dark edges stay crisp.
const lustre = {
  lumen: 0x9dffef,
  fox: 0xffcfed,
  owl: 0x83deff,
  ray: 0xffdb77,
  hare: 0xb7a0ff,
  ember: 0xffbe30,
  hart: 0xb3ff82,
}
export function gild(id, { color, surface, position }) {
  const hue = new T.Color(lustre[id])
  const source = new T.Color()
  for (let i = 0; i < color.count; i++) {
    const type = surface.getZ(i)
    if (type > 0 && type < 5) continue
    source.fromBufferAttribute(color, i)
    const light = Math.max(source.r, source.g, source.b)
    if (light < 0.035) continue
    const t = position.getY(i) + 0.38 * Math.abs(position.getX(i)) - 0.23 * position.getZ(i)
    const amount =
      T.MathUtils.smoothstep(t, -0.17, 0.44) * T.MathUtils.smoothstep(light, 0.035, 0.34)
    source.lerp(hue, 0.76 * amount)
    color.setXYZ(i, source.r, source.g, source.b)
  }
}
