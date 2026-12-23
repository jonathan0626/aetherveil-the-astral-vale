import * as T from 'three'
import { creatureRig, metal, light, lens, sail, leafVeins, vec } from './creature-rig.js'

const { sin, cos, exp, abs, PI } = Math
const forest = 0x06443f,
  jade = 0x0a8562,
  lime = 0x99df54,
  mint = 0x49eab1,
  gold = 0xffbb45,
  amber = 0xd48228,
  cream = 0xfff2cb,
  rose = 0xff9880,
  ink = 0x23162a
const smooth = T.MathUtils.smoothstep

// Paint the markings into the coat. The pale chin and flame between
// the eyes follow the skull instead of overlapping the eyelids.
function velvet(size, coat, face) {
  const g = new T.SphereGeometry(1, size, Math.ceil(size * 0.66))
  const { position, uv } = g.attributes
  const color = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const fern = new T.Color(coat),
    blossom = new T.Color(cream),
    pine = new T.Color(forest)
  const shade = new T.Color(),
    tip = new T.Color(0x24bf81)
  for (let i = 0; i < position.count; i++) {
    const x = abs(position.getX(i)),
      y = position.getY(i),
      z = position.getZ(i)
    const chin = face ? -0.15 - 0.21 * x - 0.35 * (1 - z) : -0.5
    const blaze = face && z > 0 ? (1 - smooth(x, 0.066, 0.191)) * smooth(-y, -0.45, 0.04) : 0
    shade.copy(fern).lerp(pine, 0.52 * (1 - smooth(y, -0.27, 0.48)))
    shade
      .lerp(tip, 0.62 * smooth(y, 0.25, 1))
      .lerp(blossom, Math.max(blaze, 1 - smooth(y, chin - 0.16, chin + 0.025)))
    color.setXYZ(i, shade.r, shade.g, shade.b)
    uv.setX(i, uv.getX(i) * 5)
  }
  g.setAttribute('color', color)
  return g
}

// The leaves, ears and wing coverts share the same keeled cross-section.
// Width tapers to a point, with a small fold along the central vein.
function leaflet(path, width, height, face, low) {
  const curve = new T.CatmullRomCurve3(path.map(vec))
  const sides = low ? 6 : 8,
    steps = low ? 5 : 8
  const g = new T.CylinderGeometry(1, 1, 1, sides, steps, true)
  const { position, uv } = g.attributes
  const front = vec(face)
  const axis = new T.Vector3(),
    normal = new T.Vector3()
  for (let j = 0; j <= steps; j++) {
    const t = 1 - j / steps
    const center = curve.getPoint(t)
    const tangent = curve.getTangent(t)
    axis.crossVectors(tangent, front).normalize()
    normal.crossVectors(axis, tangent)
    const r = 0.005 + sin(t * PI) ** 0.82 * (1.2 - 0.4 * t)
    for (let i = 0; i <= sides; i++) {
      const n = j * (sides + 1) + i
      const w = r * width * position.getX(n)
      uv.setX(n, 0.5 + 0.5 * position.getX(n))
      const h = r * height * position.getZ(n)
      position.setXYZ(
        n,
        center.x + w * axis.x + h * normal.x,
        center.y + w * axis.y + h * normal.y,
        center.z + w * axis.z + h * normal.z,
      )
    }
  }
  g.computeVertexNormals()
  return g
}

export function createHart(low = false, evolved = false, exalted = false) {
  const { root, bone, boneList, skin, web, oval, gem, tube, blend, bind } = creatureRig(
    low,
    evolved ? 'Sylvan · Crowned kirin' : 'Sylvan · Verdant hart',
  )
  const torso = bone('Withers', null, [0, 0, 0])
  const head = bone('Poll', torso, [0, 0.055, 0.122])
  const diadem = evolved ? bone('Floating bud', head, [0, 0.47, 0.243]) : null
  const budHeight = evolved ? boneList[diadem].position.y : 0
  const tail = bone('Tail', torso, [0, -0.03, -0.192])
  const tuft = bone('Tail bloom', tail, [0, 0.059, -0.345])
  const tailSkin = (x, y, z) => blend(tail, tuft, -z, 0.269, 0.41)
  const sides = []
  const coat = evolved ? forest : jade
  const leaf = (joint, c, path, w, h, face = [0, 0, 1], finish = leafVeins) =>
    skin.add(leaflet(path, w, h, face, low), c, finish, joint)
  const star = (joint, p, r) => {
    gem(joint, cream, p, [r, r * 0.32, r * 0.45], light)
    gem(joint, cream, p, [r * 0.35, r * 1.34, r * 0.36], light)
  }
  // Sloping back, pale brisket and a suspended seed pendant.
  skin.add(
    velvet(low ? 12 : 21, coat, false)
      .scale(0.105, 0.12, 0.211)
      .translate(0, -0.048, -0.04),
    coat,
    0,
    torso,
  )
  tube(
    torso,
    coat,
    [
      [0, -0.05, 0.062],
      [0, 0.006, 0.094],
      [0, 0.128, 0.173],
    ],
    [0.104, 0.093, 0.075],
    0,
    10,
  )
  leaf(
    torso,
    cream,
    [
      [0, 0.071, 0.173],
      [0, -0.038, 0.166],
      [0, -0.149, 0.091],
    ],
    0.081,
    0.033,
  )
  gem(torso, gold, [0, -0.068, 0.177], [0.033, 0.049, 0.026])
  gem(torso, mint, [0, -0.068, 0.193], [0.019, 0.033, 0.015], light)
  // A short white flag becomes a long, flowing dragon's tail.
  if (evolved) {
    const arc = [
      [0, -0.032, -0.189],
      [0, -0.046, -0.312],
      [0, 0.044, -0.406],
      [0, 0.126, -0.471],
      [0, 0.101, -0.582],
    ]
    tube(tailSkin, jade, arc, [0.046, 0.025, 0.021, 0.023, 0.008], 0, 8)
    tube(
      tailSkin,
      gold,
      arc.map(([x, y, z], i) => [x, y + [0.046, 0.021, 0.018, 0.022, 0.008][i], z]),
      [0.008, 0.004],
      metal,
      4,
    )
    leaf(
      tailSkin,
      cream,
      [
        [0, 0.093, -0.442],
        [0, 0.144, -0.527],
        [0, 0.108, -0.666],
      ],
      0.055,
      0.045,
      [0, 1, 0],
    )
    leaf(
      tailSkin,
      mint,
      [
        [0, 0.109, -0.443],
        [0, exalted ? 0.218 : 0.187, -0.53],
        [0, exalted ? 0.282 : 0.189, -0.648],
      ],
      exalted ? 0.068 : 0.047,
      0.026,
      [0, 1, 0],
    )
    star(tuft, [0, 0.108, -0.666], 0.02)
    // Fluted horn rising from the central brow.
    tube(
      head,
      gold,
      [
        [0, 0.233, 0.302],
        [0, 0.306, 0.306],
        [0, 0.37, 0.291],
        [0, 0.432, 0.256],
      ],
      [0.036, 0.025, 0.014, 0.001],
      metal,
      7,
    )
    tube(
      head,
      cream,
      [
        [0, 0.244, 0.336],
        [0, 0.31, 0.33],
        [0, 0.371, 0.304],
        [0, 0.425, 0.264],
      ],
      [0.009, 0.006, 0.001],
      light,
      4,
    )
    gem(diadem, mint, [0, 0.47, 0.243], [0.015, 0.032, 0.014], light)
  } else {
    leaf(
      tailSkin,
      cream,
      [
        [0, -0.039, -0.194],
        [0, 0.017, -0.287],
        [0, 0.117, -0.328],
      ],
      0.059,
      0.041,
      [0, 1, 0],
    )
    leaf(
      tailSkin,
      jade,
      [
        [0, -0.024, -0.175],
        [0, 0.047, -0.263],
        [0, 0.115, -0.32],
      ],
      0.057,
      0.039,
      [0, 1, 0],
    )
    star(tailSkin, [0, 0.122, -0.334], 0.016)
  }

  // Rounded temples and a cream blaze flowing into the muzzle.
  skin.add(
    velvet(low ? 22 : 34, coat, true)
      .scale(0.156, 0.144, 0.145)
      .translate(0, 0.142, 0.211),
    coat,
    0,
    head,
  )
  oval(head, cream, [0, 0.088, 0.335], [0.075, 0.053, 0.076], 0, 0, 11)
  oval(head, ink, [0, 0.111, 0.399], [0.035, 0.021, 0.021], 0, 0, 9)
  oval(head, cream, [-0.009, 0.118, 0.415], [0.009, 0.004, 0.004], 0, 0, 5)
  gem(head, gold, [0, 0.225, 0.331], [0.026, 0.042, 0.014])
  gem(head, mint, [0, 0.225, 0.341], [0.013, 0.027, 0.01], light)
  if (evolved) {
    for (let i = 0; i < 4; i++) {
      leaf(
        head,
        [cream, mint, jade, forest][i],
        [
          [0, 0.237 - 0.04 * i, 0.14],
          [0, 0.306 - 0.046 * i, 0.038],
          [0, 0.291 - 0.071 * i, -0.132 + 0.017 * i],
        ],
        0.062,
        0.037,
        [1, 0, 0],
      )
    }
  } else {
    leaf(
      head,
      mint,
      [
        [0, 0.233, 0.168],
        [0, 0.282, 0.11],
        [0, 0.288, 0.017],
      ],
      0.032,
      0.031,
      [1, 0, 0],
    )
  }

  for (const side of [-1, 1]) {
    const p = (x, y, z) => [x * side, y, z]
    const eye = bone('Eye', head, p(0.078, 0.145, 0.33))
    const ear = bone('Ear', head, p(0.117, 0.196, 0.181))
    const pendant = bone('Dewdrop', ear, p(0.205, 0.155, 0.186))
    const fore = bone('Foreleg', torso, p(0.067, -0.059, 0.076))
    const knee = bone('Knee', fore, p(0.07, -0.181, 0.104))
    const hind = bone('Haunch', torso, p(0.063, -0.06, -0.154))
    const hock = bone('Hock', hind, p(0.065, -0.201, -0.194))
    const arm = bone('Canopy', torso, p(0.067, 0.009, -0.033))
    const tip = bone('Wing tip', arm, p(0.282, 0.116, -0.089))
    const wing = (x) => blend(arm, tip, abs(x), 0.191, 0.381)
    sides.push({ side, eye, ear, pendant, fore, knee, hind, hock, arm, tip })

    oval(eye, ink, p(0.078, 0.147, 0.328), [0.053, 0.061, 0.024], 0, side * 0.46, 11)
    oval(eye, 0x91e66c, p(0.078, 0.144, 0.332), [0.048, 0.054, 0.025], lens, side * 0.46, 13)
    tube(
      eye,
      ink,
      [p(0.103, 0.179, 0.32), p(0.126, 0.178, 0.308), p(0.148, 0.199, 0.294)],
      [0.011, 0.008, 0.001],
    )
    tube(
      head,
      ink,
      [p(0.033, 0.146, 0.354), p(0.078, 0.152, 0.338), p(0.127, 0.146, 0.295)],
      [0.001, 0.005, 0.001],
    )
    tube(
      head,
      cream,
      [p(0.033, 0.222, 0.327), p(0.056, 0.223, 0.319), p(0.094, 0.212, 0.301)],
      [0.001, 0.008, 0.001],
    )
    tube(
      head,
      ink,
      [p(0, 0.079, 0.411), p(0.014, 0.077, 0.408), p(0.033, 0.084, 0.402)],
      [0.002, 0.002, 0.0005],
      0,
      4,
    )
    oval(head, rose, p(0.102, 0.085, 0.304), [0.019, 0.008, 0.006], 0, side * 0.71, 6)
    for (let i = 0; i < 3; i++)
      gem(
        head,
        cream,
        p(0.111 + 0.013 * i, 0.21 - 0.007 * i, 0.292 - 0.014 * i),
        [0.006, 0.009, 0.007],
        light,
      )
    // The bib grows outwards from a soft undercoat, in overlapping leaf pairs.
    for (let i = 0; i < 3; i++) {
      const h = 0.04 - 0.022 * i
      const depth = 0.167 - 0.018 * i
      leaf(
        torso,
        [mint, jade, forest][i],
        [
          p(0.045, h, depth),
          p(0.099, h - 0.013, depth - 0.023),
          p(0.15 - 0.012 * i, h - 0.053, depth - 0.06),
        ],
        0.028,
        0.014,
        [0.4 * side, 0, 1],
      )
      gem(
        torso,
        cream,
        p(0.114 - 0.009 * i, h - 0.024, depth - 0.027),
        [0.007, 0.012, 0.007],
        light,
      )
    }
    // Two small jaw feathers frame the cheek.
    leaf(
      head,
      cream,
      [p(0.081, 0.062, 0.27), p(0.124, 0.073, 0.246), p(0.16, 0.105, 0.181)],
      0.025,
      0.012,
      [side, 0, 0.4],
    )
    leaf(
      head,
      coat,
      [p(0.083, 0.057, 0.23), p(0.124, 0.064, 0.191), p(0.159, 0.101, 0.107)],
      0.031,
      0.02,
      [side, 0, 0.4],
    )
    // Leaf ears are cupped around a peach interior and flick independently.
    leaf(
      ear,
      forest,
      [p(0.091, 0.187, 0.173), p(0.186, 0.207, 0.164), p(0.273, 0.279, 0.127)],
      0.059,
      0.026,
    )
    leaf(
      ear,
      cream,
      [p(0.116, 0.179, 0.196), p(0.182, 0.204, 0.186), p(0.261, 0.265, 0.142)],
      0.044,
      0.018,
    )
    leaf(
      ear,
      rose,
      [p(0.117, 0.181, 0.207), p(0.183, 0.207, 0.2), p(0.236, 0.246, 0.17)],
      0.028,
      0.011,
    )
    gem(ear, gold, p(0.205, 0.172, 0.186), [0.011, 0.019, 0.009])
    gem(ear, cream, p(0.205, 0.151, 0.186), [0.007, 0.012, 0.007], light)
    tube(
      pendant,
      gold,
      [p(0.205, 0.156, 0.186), p(0.212, 0.127, 0.189), p(0.208, 0.101, 0.195)],
      [0.002, 0.002],
      metal,
      4,
    )
    gem(pendant, gold, p(0.208, 0.103, 0.195), [0.013, 0.027, 0.011])
    gem(pendant, mint, p(0.208, 0.102, 0.207), [0.01, 0.017, 0.007], light)
    // The two main antler beams fork into a living crown.
    const beam = [
      p(0.065, 0.24, 0.177),
      p(0.093, 0.304, 0.157),
      p(0.152, 0.351, 0.149),
      evolved ? p(0.191, 0.434, 0.112) : p(0.176, 0.418, 0.121),
      evolved ? p(0.164, 0.536, 0.066) : p(0.161, 0.467, 0.082),
    ]
    if (exalted) beam[4] = p(0.131, 0.619, 0.013)
    const girth = exalted ? [0.029, 0.021, 0.019, 0.014, 0.001] : [0.022, 0.017, 0.014, 0.01, 0.001]
    tube(head, gold, beam, girth, metal, 7)
    tube(
      head,
      gold,
      [beam[1], p(0.075, 0.356, 0.185), p(0.088, 0.409, 0.188)],
      [0.014, 0.01, 0.001],
      metal,
    )
    tube(
      head,
      gold,
      [beam[2], p(0.208, 0.365, 0.149), p(0.239, 0.415, 0.16)],
      [0.014, 0.01, 0.001],
      metal,
    )
    leaf(
      head,
      lime,
      [p(0.081, 0.367, 0.184), p(0.051, 0.395, 0.195), p(0.019, 0.449, 0.17)],
      0.02,
      0.009,
    )
    leaf(
      head,
      mint,
      [p(0.185, 0.359, 0.15), p(0.234, 0.344, 0.152), p(0.295, 0.357, 0.13)],
      0.026,
      0.011,
    )
    leaf(head, jade, [beam[3], p(0.132, 0.438, 0.121), p(0.105, 0.477, 0.132)], 0.024, 0.011)
    tube(
      head,
      gold,
      [p(0.182, 0.359, 0.16), p(0.238, 0.345, 0.164), p(0.282, 0.355, 0.142)],
      [0.003, 0.003, 0.001],
      metal,
      3,
    )
    tube(
      head,
      gold,
      [p(0.081, 0.371, 0.19), p(0.049, 0.4, 0.204), p(0.024, 0.441, 0.171)],
      [0.003, 0.002, 0.001],
      metal,
      3,
    )
    tube(
      head,
      gold,
      [p(0.14, 0.233, 0.211), p(0.112, 0.27, 0.184), p(0.081, 0.27, 0.162)],
      [0.001, 0.009, 0.004],
      metal,
      4,
    )
    star(head, beam[4], 0.013)
    gem(head, cream, p(0.239, 0.415, 0.16), [0.009, 0.013, 0.008], light)
    if (evolved) {
      tube(
        diadem,
        gold,
        [p(0, 0.422, 0.246), p(0.026, 0.464, 0.243), p(0, 0.518, 0.24)],
        [0.002, 0.006, 0.001],
        metal,
        4,
      )
      const apex = exalted ? p(0.316, 0.555, 0.048) : p(0.297, 0.489, 0.076)
      tube(
        head,
        amber,
        [beam[3], p(0.233, 0.419, 0.101), p(0.273, 0.437, 0.088), apex],
        [0.014, 0.011, 0.008, 0.001],
        metal,
      )
      leaf(
        head,
        lime,
        [p(0.253, 0.429, 0.096), p(0.24, 0.467, 0.102), p(0.259, 0.504, 0.097)],
        0.019,
        0.01,
      )
      star(head, apex, 0.019)
      if (exalted) {
        // A sweeping outer tine frames a window of sky beneath each fork.
        // The leaf forms a palm at the joint, with two luminous buds above.
        const fork = p(0.381, 0.431, 0.107)
        const spur = p(0.467, 0.532, 0.066)
        tube(
          head,
          gold,
          [p(0.269, 0.435, 0.089), p(0.321, 0.408, 0.104), fork, spur],
          [0.019, 0.016, 0.011, 0.001],
          metal,
          5,
        )
        leaf(head, mint, [fork, p(0.369, 0.488, 0.085), p(0.391, 0.564, 0.058)], 0.032, 0.014)
        star(head, spur, 0.021)
        star(head, p(0.391, 0.564, 0.058), 0.012)
      }
      tube(
        head,
        gold,
        [
          p(0, 0.228, 0.332),
          p(0.055, 0.256, 0.286),
          p(0.111, 0.274, 0.219),
          p(0.128, 0.312, 0.201),
        ],
        [0.009, 0.013, 0.008, 0.001],
        metal,
      )
      gem(head, cream, p(0.071, 0.261, 0.272), [0.014, 0.021, 0.012], light)
      for (let i = 0; i < 3; i++)
        leaf(
          head,
          [cream, mint, jade][i],
          [
            p(0.019, 0.229 - 0.034 * i, 0.133),
            p(0.05, 0.263 - 0.053 * i, 0.03),
            p(0.114 + 0.013 * i, 0.208 - 0.087 * i, -0.073 - 0.018 * i),
          ],
          0.045,
          0.026,
          [side, 0.34, 0],
        )
      leaf(
        tailSkin,
        jade,
        exalted
          ? [p(0.01, 0.112, -0.455), p(0.089, 0.114, -0.531), p(0.15, 0.026, -0.637)]
          : [p(0.01, 0.112, -0.455), p(0.057, 0.113, -0.54), p(0.069, 0.047, -0.627)],
        exalted ? 0.055 : 0.039,
        0.024,
        [0, 1, 0],
      )
      tube(
        head,
        gold,
        [
          p(0.048, 0.086, 0.386),
          p(0.104, 0.046, 0.378),
          p(0.181, 0.051, 0.309),
          p(0.21, 0.103, 0.218),
        ],
        [0.005, 0.004, 0.002, 0.001],
        metal,
        4,
      )
      star(head, p(0.21, 0.103, 0.218), 0.01)
    } else {
      leaf(
        head,
        lime,
        [p(0.01, 0.239, 0.136), p(0.037, 0.25, 0.083), p(0.069, 0.23, 0.027)],
        0.023,
        0.013,
        [side, 0.5, 0],
      )
    }

    tube(
      torso,
      gold,
      [p(0, -0.07, 0.19), p(0.064, -0.042, 0.179), p(0.104, -0.009, 0.091), p(0.085, 0.018, 0.012)],
      [0.007, 0.007, 0.004],
      metal,
    )
    leaf(
      torso,
      cream,
      [p(0.033, 0.047, 0.163), p(0.07, -0.011, 0.157), p(0.108, -0.051, 0.129)],
      0.033,
      0.018,
    )
    tube(
      torso,
      gold,
      [p(0.062, 0.022, 0.066), p(0.09, 0.011, -0.009), p(0.06, 0.039, -0.131), p(0, 0.054, -0.16)],
      [0.007, 0.004, 0.003],
      metal,
      4,
    )
    leaf(
      torso,
      lime,
      [p(0.028, 0.059, -0.059), p(0.043, 0.071, -0.133), p(0.022, 0.037, -0.229)],
      0.024,
      0.015,
      [0, 1, 0],
    )
    gem(torso, gold, p(0.009, 0.055, -0.177), [0.016, 0.014, 0.033])
    gem(torso, mint, p(0.005, 0.068, -0.177), [0.008, 0.007, 0.019], light)
    for (let i = 0; i < 5; i++) {
      const z = -0.184 + 0.034 * i,
        y = -0.056 + 0.017 * sin(1.8 * i)
      const x = 0.105 * Math.sqrt(1 - ((z + 0.04) / 0.211) ** 2 - ((y + 0.048) / 0.12) ** 2)
      gem(torso, cream, p(x, y, z), [0.007, 0.013, 0.009], light)
    }
    // Separate carpus and hock bends give a suspended, prancing stride.
    for (const front of [true, false]) {
      const a = front ? fore : hind,
        b = front ? knee : hock
      const z = front ? 0.076 : -0.154,
        k = front ? 0.104 : -0.194,
        y = front ? -0.181 : -0.201
      const leg = (x, v) => blend(a, b, -v, -y - 0.038, -y + 0.043)
      tube(
        leg,
        coat,
        [
          p(0.062, -0.046, z),
          p(0.069, -0.122, z + 0.014),
          p(0.068, y, k),
          p(0.069, y - 0.05, k - 0.015),
        ],
        [front ? 0.039 : 0.047, front ? 0.036 : 0.044, 0.022, 0.019],
        0,
        7,
      )
      tube(
        leg,
        cream,
        [p(0.068, y - 0.041, k - 0.011), p(0.071, y - 0.082, k - 0.013), p(0.071, y - 0.118, k)],
        [0.017, 0.016, 0.018],
        0,
        6,
      )
      oval(b, gold, p(0.069, y - 0.05, k - 0.015), [0.023, 0.011, 0.023], metal, 0, 6)
      oval(b, gold, p(0.071, y - 0.084, k - 0.013), [0.022, 0.011, 0.023], metal, 0, 6)
      oval(b, forest, p(0.071, y - 0.123, k + 0.007), [0.026, 0.025, 0.034], 0, 0, 7)
      oval(b, gold, p(0.071, y - 0.138, k + 0.009), [0.026, 0.011, 0.032], metal, 0, 6)
      gem(b, gold, p(0.071, y - 0.126, k + 0.041), [0.006, 0.012, 0.004])
    }

    // Each wing is one continuous ginkgo fan. The pleats rise between
    // gilded ribs, then taper to a scalloped trail of starlight.
    const points = exalted
      ? [
          p(0.627, 0.301, -0.159),
          p(0.597, 0.164, -0.239),
          p(0.532, 0.052, -0.321),
          p(0.442, -0.033, -0.392),
          p(0.335, -0.097, -0.436),
          p(0.207, -0.144, -0.431),
        ]
      : [
          p(0.579, 0.26, -0.176),
          p(0.569, 0.157, -0.219),
          p(0.514, 0.075, -0.263),
          p(0.423, 0.009, -0.299),
          p(0.323, -0.042, -0.318),
          p(0.219, -0.071, -0.318),
        ]
    const paths = points.map((end, i) => {
      const path = [
        p(0.067, 0.005, -0.017),
        p(0.244 - 0.016 * i, 0.143 - 0.026 * i, 0.013 - 0.049 * i),
        end,
      ]
      tube(wing, i === 0 ? gold : lime, path, [i === 0 ? 0.012 : 0.006, 0.005, 0.001], metal, 4)
      gem(wing, cream, end, [0.009, 0.013, 0.009], light)
      return new T.CatmullRomCurve3(path.map(vec))
    })
    function pleat(s, t) {
      const k = Math.min(4, Math.floor(s)),
        u = s - k
      const fold = sin(u * PI)
      const r = t * (1 - (exalted ? 0.154 : 0.092) * fold * t * t)
      const q = paths[k].getPoint(r).lerp(paths[k + 1].getPoint(r), u)
      q.z += 0.021 * fold * sin(t * PI)
      return q
    }
    const fan = new T.PlaneGeometry(1, 1, low ? 20 : 30, low ? 9 : 14)
    const { position, uv } = fan.attributes
    for (let i = 0; i < uv.count; i++) {
      const q = pleat(uv.getX(i) * 5, uv.getY(i))
      position.setXYZ(i, q.x, q.y, q.z)
    }
    fan.computeVertexNormals()
    web.add(fan, jade, sail, wing)
    // Match the inlay to the pleats so the gold can be seen from either
    // side of the translucent fan as it twists into a glide.
    for (let i = 0; i < 5; i++) {
      const arc = [pleat(i, 0.815), pleat(i + 0.5, 0.732), pleat(i + 1, 0.815)].map((v) =>
        v.toArray(),
      )
      tube(wing, gold, arc, [0.0025, 0.0018, 0.0025], metal, 3)
      const jewel = pleat(i + 0.5, 0.858).toArray()
      if (i === 1) star(wing, jewel, 0.018)
      else gem(wing, cream, jewel, [0.008, 0.009, 0.008], light)
      if (evolved) {
        const spot = pleat(i + 0.5, 0.629).toArray()
        gem(wing, mint, spot, [0.015, 0.008, 0.009], light)
      }
    }
    for (let i = 0; i < 4; i++) {
      const path = [
        p(0.061, 0.005, -0.015),
        p(0.197 - 0.019 * i, 0.111 - 0.019 * i, 0.024 - 0.034 * i),
        p(0.41 - 0.056 * i, 0.204 - 0.059 * i, -0.043 - 0.045 * i),
      ]
      leaf(wing, [jade, mint, forest, jade][i], path, 0.041, 0.022, [0, 0.7, 1])
      if (i === 0)
        tube(
          wing,
          gold,
          path.map(([x, y, z], j) => [x, y + (j === 1 ? 0.017 : 0), z + (j === 1 ? 0.012 : 0)]),
          [0.009, 0.007, 0.001],
          metal,
          4,
        )
    }
    star(wing, p(0.203, 0.12, 0.047), 0.018)
    if (evolved) {
      leaf(
        wing,
        gold,
        [p(0.097, 0.041, 0.018), p(0.263, 0.167, 0.007), p(0.43, 0.249, -0.037)],
        0.018,
        0.01,
        [0, 0, 1],
        metal,
      )
      leaf(
        wing,
        mint,
        [p(0.173, 0.069, -0.136), p(0.303, -0.019, -0.269), p(0.443, -0.061, -0.448)],
        0.042,
        0.014,
        [0, 1, 0],
      )
      star(wing, p(0.443, -0.061, -0.448), 0.017)
    }
  }
  const illuminate = bind(0.88, exalted ? 'hart' : null)
  let cycle = 0.42,
    cruise = 0,
    lean = 0
  function update(time, dt, { speed = 0, bank = 0, burst = 0, tint = 0x8fff9b } = {}) {
    const fade = 1 - exp(-dt * 8)
    cruise += (smooth(speed, 1, 18) - cruise) * fade
    lean += (bank - lean) * fade
    cycle = (cycle + (8.3 - 3.38 * cruise + 2.65 * burst) * dt) % (4 * PI)
    illuminate(tint, 1 + 0.16 * sin(time * 2.8) + 1.81 * burst, time, lean, burst)
    boneList[torso].position.y = 0.021 * cos(cycle) + 0.015 * sin(2.21 * time)
    boneList[torso].rotation.set(0.058 * sin(cycle) + 0.29 * cruise - 0.069 * burst, 0, -0.5 * lean)
    boneList[head].rotation.set(
      -0.22 * cruise - 0.04 * cos(time * 2.1),
      0.17 * sin(time * 1.47) + 0.32 * lean,
      0.106 * sin(time * 1.91) + 0.25 * lean,
    )
    if (evolved) {
      boneList[diadem].rotation.y = time * 1.65
      boneList[diadem].position.y = budHeight + 0.009 * sin(time * 2.91)
    }
    boneList[tail].rotation.set(
      0.15 * sin(time * 3.3) - 0.26 * cruise,
      0.22 * sin(2.74 * time) - 0.4 * lean,
      0,
    )
    boneList[tuft].rotation.set(0.21 * sin(time * 3.3 - 1.23), 0.36 * sin(time * 2.74 - 1.34), 0)
    const blink = 0.036 + 0.964 * smooth(abs((time % 4.52) - 3.52), 0.016, 0.117)
    for (const { side, eye, ear, pendant, fore, knee, hind, hock, arm, tip } of sides) {
      const step = sin(cycle * 0.5 + side * 1.44)
      boneList[eye].scale.y = blink
      boneList[ear].rotation.z =
        side *
        (0.058 * sin(time * 3.71 + side) -
          0.24 * cruise +
          0.24 * Math.max(0, cos(2.64 * time + side)) ** 15)
      boneList[pendant].rotation.set(
        0.18 * sin(time * 4.2 + side) + 0.68 * cruise,
        0,
        0.23 * lean + 0.17 * sin(time * 2.67),
      )
      boneList[fore].rotation.x = -0.45 + 0.27 * step + 0.19 * cruise
      boneList[knee].rotation.x = 0.87 + 0.18 * step + 0.26 * cruise
      boneList[hind].rotation.x = 0.37 - 0.19 * step + 0.41 * cruise
      boneList[hock].rotation.x = -0.24 + 0.14 * step + 0.32 * cruise
      boneList[arm].rotation.z = side * ((0.64 - 0.33 * cruise) * sin(cycle) - 0.137) - 0.11 * lean
      boneList[tip].rotation.z = side * ((0.49 - 0.25 * cruise) * sin(cycle - 0.91) - 0.12)
      boneList[tip].rotation.y = side * (0.13 * cos(cycle) + 0.19 * cruise)
    }
  }
  update(0, 0)
  return { root, update }
}
