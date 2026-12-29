import * as T from 'three'

// The final form's regalia is part of the existing opaque skin, with one
// additional bone. Even the phoenix has room for 120 triangles on mobile.
const { cos, sin, PI } = Math
// Each diadem leaves negative space around the face, feet and tail.
// A crescent trails Luna, a bottom-up pair of branches frames Sylvan.
const patterns = {
  lumen: { r: 0.495, spokes: 5, arc: 0.58, twist: 0, reach: 0.118, tint: 0x3fccc7 },
  fox: { r: 0.49, spokes: 7, arc: 0.51, twist: 0.62, reach: 0.105, tint: 0xed86ca },
  owl: { r: 0.53, spokes: 5, arc: 0.52, twist: 0, reach: 0.117, tint: 0x6ac8ff },
  ray: { r: 0.4, spokes: 9, arc: 0.77, twist: 0, reach: 0.122, tint: 0xffb534 },
  hare: { r: 0.52, spokes: 3, arc: 0.6, twist: -0.44, reach: 0.076, tint: 0xa38ef9 },
  ember: { r: 0.51, spokes: 7, arc: 0.56, twist: 0.64, reach: 0.154, tint: 0xff8823 },
  hart: { r: 0.46, spokes: 7, arc: 0.41, twist: -0.63, reach: 0.118, tint: 0x6ade8a },
  silkmoth: { r: 0.54, spokes: 5, arc: 0.31, twist: -0.38, reach: 0.105, tint: 0x90f7f4 },
}

export function ascension(id, low, { bone, skin, boneList }) {
  const { r, spokes, twist, reach, tint, arc } = patterns[id]
  const axis = id === 'hart' ? PI : id === 'hare' ? -0.88 : 0
  const angle = (fraction) => axis + arc * PI * (fraction * 2 - 1)
  const root = bone('Astral regalia', 0, [0, 0.034, -0.214])
  const gold = 0xfad38b
  const make = (count, radius, band, color, style) => {
    const pos = [],
      idx = []
    const point = (a, d, z) => pos.push(d * sin(a), 0.034 + d * cos(a), -0.214 + z)
    for (let i = 0; i <= count; i++) {
      const a = angle(i / count)
      const taper = sin((PI * i) / count)
      const width = band * (0.08 + (id === 'hare' ? 2.6 : 0.97) * taper)
      const n = i * 2,
        j = n + 2
      const offset = 0.029 * sin(a * spokes)
      point(a, radius - width, offset)
      point(a, radius + width, offset + 0.006)
      if (i < count) idx.push(n, j, n + 1, n + 1, j, j + 1)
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
  make(low ? 18 : 40, r, 0.007, gold, 1)
  if (!low) make(40, r - 0.023, 0.0034, tint, 2)

  // Facets on both sides keep the silhouette legible from chase view.
  function blades(amount, radius, size, color, style) {
    const pos = [],
      idx = []
    for (let i = 0; i < amount; i++) {
      const a = angle((i + 0.5) / amount)
      const center = i - (amount - 1) / 2
      const span = size * (!center ? 1 : Math.abs(center) % 2 === 0 ? 0.76 : 0.52)
      const width = (id === 'fox' || id === 'hart' ? 0.3 : 0.19) * span
      const x = radius * sin(a),
        y = 0.034 + radius * cos(a)
      const b = a + twist * Math.sign(center),
        d = pos.length / 3
      pos.push(x, y, -0.184, x, y, -0.244)
      pos.push(x + span * sin(b), y + span * cos(b), -0.214)
      pos.push(x - width * cos(b), y + width * sin(b), -0.214)
      pos.push(x - 0.48 * span * sin(b), y - 0.48 * span * cos(b), -0.214)
      pos.push(x + width * cos(b), y - width * sin(b), -0.214)
      for (let j = 0; j < 4; j++) {
        const u = d + 2 + j,
          v = d + 2 + ((j + 1) % 4)
        idx.push(d, u, v, d + 1, v, u)
      }
    }
    add(pos, idx, color, style)
  }
  blades(spokes, r + 0.008, reach, tint, 2)
  if (!low) blades(spokes - 1, r - 0.023, 0.047, gold, 1)

  return function animate(time, burst) {
    boneList[root].rotation.set(
      0.12 * sin(time * 1.8),
      0.13 * cos(time * 1.4),
      0.08 * sin(time * 1.18) + 0.14 * twist * burst,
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
  silkmoth: 0x87faf7,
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
    source.lerp(hue, 0.53 * amount)
    color.setXYZ(i, source.r, source.g, source.b)
  }
}
