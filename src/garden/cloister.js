import * as T from 'three'

// Both galleries sit beyond the garden railing. Local +Z faces into the
// garden, so the same arch, tracery and slate roof work on the two wings.
// The nearest solid above ground is 1.7 m from either flight limit, even
// the roof overhang and the gilded tips of the pennants.
export function buildCloister({ add, place, m, glass }) {
  const cube = new T.BoxGeometry(),
    gold = m.brass,
    slate = m.ink,
    patina = m.dark
  const stone = m.edge,
    light = m.paper
  const block = (size, p, mat, rot) => add(cube, mat, p, rot, size)
  const section = (points) => new T.Shape(points.map((p) => new T.Vector2(...p)))
  const carving = (points, d) =>
    new T.ExtrudeGeometry(section(points), {
      depth: d,
      steps: 1,
      bevelEnabled: false,
    }).translate(0, 0, -d * 0.5)
  const spindle = (r, h, top = r, n = 8) =>
    new T.CylinderGeometry(top, r, h, n).rotateY(Math.PI / n)
  const gem = spindle(0.076, 0.27, 0, 6)
  const crown = spindle(0.16, 0.22, 0.1)
  const rose = carving(
    Array.from({ length: 16 }, (_, i) => {
      const a = (i * Math.PI) / 8,
        r = i % 2 ? 0.065 : i % 4 ? 0.15 : 0.246
      return [r * Math.sin(a), r * Math.cos(a)]
    }),
    0.018,
  )
  const banner = carving(
    [
      [-0.352, 0],
      [0.352, 0],
      [0.352, -0.96],
      [0, -1.31],
      [-0.352, -0.96],
    ],
    0.034,
  )
  function pennant(x, y, z, scale = 1) {
    const s = scale
    block([0.884 * s, 0.052 * s, 0.055], [x, y, z], gold)
    add(banner, gold, [x, y, z], null, [s, s, 1])
    add(banner, patina, [x, y - 0.047 * s, z + 0.013], null, [s * 0.888, s * 0.91, 1])
    add(rose, gold, [x, y - 0.571 * s, z + 0.044], null, [s, s, 1])
    block([0.08 * s, 0.08 * s, 0.026], [x, y - 0.571 * s, z + 0.06], glass, [0, 0, Math.PI / 4])
  }
  const pitch = 3.04,
    n = 3,
    width = n * pitch
  // Two intersecting circular arcs meet at the crown of each lancet. A
  // finer inner band repeats the silhouette on the garden side.
  function lancet(radius, height) {
    return Array.from({ length: 17 }, (_, i) => {
      const t = i / 8 - 1,
        dx = (Math.abs(t) + 0.64) / 1.64
      return [radius * t, height * Math.sqrt(Math.max(0, 1 - dx * dx))]
    })
  }
  const arc = lancet(1.395, 1.62)
  const slab = carving(
    [...arc, [pitch / 2, 0], [pitch / 2, 1.74], [-pitch / 2, 1.74], [-pitch / 2, 0]],
    0.41,
  )
  const arch = carving([...arc, ...lancet(1.25, 1.483).reverse()], 0.49)
  const trim = carving([...lancet(1.255, 1.49), ...lancet(1.209, 1.443).reverse()], 0.51)
  const shaft = spindle(0.175, 1.83, 0.147),
    foot = spindle(0.279, 0.21, 0.217),
    capital = spindle(0.18, 0.19, 0.285)
  const sill = spindle(0.219, 0.062)
  function column(x, z) {
    add(foot, stone, [x, 0.097, z])
    add(shaft, light, [x, 0.991, z])
    add(capital, light, [x, 1.921, z])
    for (const y of [0.24, 1.806]) add(sill, gold, [x, y, z])
    block([0.556, 0.121, 0.56], [x, 2.038, z], stone)
  }
  // A broad, gabled roof spans an actual aisle between front and back
  // columns. The thin ridge and eaves remain legible at overview scale.
  function arcade() {
    block([width + 0.43, 0.51, 2.14], [0, -0.313, 0.01], patina)
    block([width + 0.44, 0.08, 2.19], [0, -0.281, 0.035], gold)
    block([width + 0.43, 0.168, 2.17], [0, -0.095, 0.028], stone)
    block([width, 0.19, 1.33], [0, 3.721, 0], light)
    for (const s of [-1, 1]) {
      const z = s * 0.489
      block([width, 0.19, 0.18], [0, 3.588, z], stone)
      block([width, 0.084, 0.251], [0, 3.708, z], gold)
      block([width + 0.04, 0.127, 1.063], [0, 4.108, s * 0.399], slate, [s * 0.708, 0, 0])
      block([width + 0.04, 0.103, 0.121], [0, 3.776, s * 0.813], patina)
      for (let j = 0; j <= n; j++) {
        const x = (j - n * 0.5) * pitch
        column(x, z)
        if (j === n) continue
        const mid = x + pitch * 0.5
        add(slab, stone, [mid, 1.942, z])
        if (s > 0) {
          add(arch, light, [mid, 1.942, z])
          add(trim, gold, [mid, 1.942, z])
          block([0.14, 0.233, 0.52], [mid, 3.491, z], light, [0, 0, Math.PI / 4])
          for (let i = 0; i < 5; i++) {
            block([0.034, 0.044, 1.029], [x + (pitch * i) / 5, 4.169, 0.405], patina, [0.708, 0, 0])
          }
        }
      }
    }
    block([width, 0.085, 0.136], [0, 4.476, 0], gold)
    for (let i = 1; i < n; i++) {
      const x = (i - n * 0.5) * pitch
      block([0.353, 0.122, 0.346], [x, 4.485, 0], patina)
      add(gem, gold, [x, 4.674, 0])
      if (i % 2 === 1) pennant(x, 3.624, 0.793)
      else {
        block([0.1, 0.599, 0.094], [x, 3.372, 0.747], gold)
        add(crown, glass, [x, 3.026, 0.754])
        add(gem, gold, [x, 2.817, 0.754], [Math.PI, 0, 0])
      }
    }
  }
  // Octagonal lantern keeps, cut-stone drums and copper standing seams.
  // Windows sit flush with each flat face of the drum, not a curved decal.
  const aperture = carving(
    [
      [-0.18, 0],
      [0.18, 0],
      [0.18, 0.72],
      [0.12, 0.886],
      [0, 0.99],
      [-0.12, 0.886],
      [-0.18, 0.72],
    ],
    0.036,
  )
  const keep = spindle(1, 1),
    spire = spindle(1, 1, 0.087)
  function tower(x, tall) {
    const r = tall ? 1.03 : 0.833,
      h = tall ? 5.41 : 3.66,
      roof = tall ? 2.25 : 1.19
    function drum(y, height, radius, mat) {
      add(keep, mat, [x, y, 0], null, [radius, height, radius])
    }
    drum((h - 0.445) / 2, h + 0.445, r, stone)
    drum(0.15, 0.77, 1.09 * r, light)
    drum(0.57, 0.122, r * 1.117, gold)
    drum(h - 1.73, 0.168, r * 1.067, light)
    drum(h - 1.62, 0.06, r * 1.08, gold)
    drum(h - 0.161, 0.232, r * 1.11, light)
    drum(h - 0.02, 0.085, r * 1.168, gold)
    const rise = Math.hypot(roof, r * 1.132)
    add(spire, slate, [x, h + roof * 0.5, 0], null, [r * 1.24, roof, r * 1.24])
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4
      const at = (y, d) => [x + Math.sin(a) * d, y, Math.cos(a) * d]
      const face = [0, a, 0]
      const d = r * Math.cos(Math.PI / 8)
      add(aperture, patina, at(h - 1.5, d), face, [1.15, 1.16, 1])
      add(aperture, glass, at(h - 1.406, d + 0.014), face, [0.82, 1, 1])
      block([0.036, 0.96, 0.047], at(h - 0.943, d + 0.047), gold, face)
      block([0.307, 0.033, 0.047], at(h - 0.735, d + 0.047), gold, face)
      // Rotate in the radial plane, then around the tower.
      const b = a + Math.PI / 8
      block(
        [0.05, rise, 0.046],
        [x + 0.675 * r * Math.sin(b), h + roof * 0.5, 0.675 * r * Math.cos(b)],
        patina,
        [-Math.atan2(r * 1.132, roof), b, 0, 'YXZ'],
      )
    }
    drum(h + roof, 0.146, 0.132, gold)
    add(gem, gold, [x, h + roof + 0.16, 0], null, [1.06, 1.27, 1.06])
    if (tall) {
      pennant(x, 3.559, r + 0.067, 1.41)
      for (const s of [-1, 1]) block([0.13, 3.031, 0.19], [x + 0.407 * s, 2.153, r * 0.893], light)
    }
  }
  // A single covered passage leads to the observatory wing.
  place({ x: 5.84, z: -14.66, face: 0 })
  block([width + 0.51, 0.421, 1.55], [0, -0.343, 0.775], patina)
  block([width + 0.52, 0.111, 1.55], [0, -0.114, 0.775], light)
  arcade()
  tower(-width / 2, false)
  tower(width / 2, true)
  place(null)
}
