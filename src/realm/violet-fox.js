import * as T from 'three'
import { creatureRig, metal, light, lens, sail, vec } from './creature-rig.js'

const { sin, cos, exp, PI } = Math
const plum = 0x552375,
  mulberry = 0x38183f,
  iris = 0x9558c3,
  mauve = 0xbd7ace,
  rose = 0xf55a9b,
  blush = 0xffb4c7,
  pearl = 0xffecd2,
  gold = 0xffbf54,
  ink = 0x211124

// Nine staggered tips leave alternating windows between the outer flames
// instead of hiding one brush behind another in the rear chase view.
function bloomFan(start, index) {
  const [reach, rise] = [
    [0, 0.49],
    [0.17, 0.41],
    [0.352, 0.339],
    [0.408, 0.13],
    [0.47, -0.108],
  ][Math.abs(index)]
  const x = Math.sign(index) * reach
  const sweep = Math.abs(index) / 4
  return [
    start,
    [x * 0.22, -0.052 - 0.068 * sweep, -0.224],
    [x * 0.54, rise * 0.28 - 0.097, -0.335 + 0.073 * sweep],
    [x * 0.86, rise * 0.66 - 0.064, -0.403 + 0.086 * sweep],
    [x * 1.02, rise * 0.91 - 0.044, -0.44 + 0.106 * sweep],
    [x, rise, -0.495 + 0.121 * sweep],
  ].map(vec)
}

// Each brush is one curved surface with a soft trailing bend.
function plume(rig, torso, index, pairs, low, twin) {
  const { bone, skin, blend } = rig
  const bloom = pairs === 4
  const lean = index / pairs,
    sweep = Math.abs(lean)
  const x0 = 0.054 * lean
  const start = [x0, -0.045, -0.134]
  const height = pairs === 1 ? 0.235 - 0.229 * sweep : 0.354 - 0.443 * sweep ** 1.6
  const end = 0.43 * lean
  const spine = new T.CatmullRomCurve3(
    bloom
      ? bloomFan(start, index)
      : [
          vec(start),
          vec([0.126 * lean, -0.042 - 0.057 * sweep, -0.222]),
          vec([0.258 * lean, 0.012 - 0.124 * sweep, -0.314]),
          vec([0.85 * end, 0.76 * height - 0.041, -0.379 + 0.082 * sweep]),
          vec([0.987 * end, height + 0.006, -0.423 + 0.111 * sweep]),
          vec([end * 0.914, height + 0.085, -0.474 + 0.125 * sweep]),
        ],
  )
  const base = twin?.base ?? bone('Brush', torso, start)
  const curl = twin?.curl ?? bone('Brush tip', base, spine.getPointAt(0.55).toArray())
  const length = spine.getLength()
  const bind = (x, y, z) =>
    blend(base, curl, Math.hypot(x - x0, y + 0.045, z + 0.134), length * 0.32, length * 0.69)
  // Redistribute the dense preset's existing rings across the two new tails.
  const sides = low ? 9 : bloom ? 11 : 13,
    steps = (low ? 14 : bloom ? 19 : 21) + (sweep === 1 ? 7 : 0)
  const widths = bloom
    ? [0.021, 0.032, 0.043, 0.061, 0.074, 0.058, 0.024, 0.0002]
    : [0.023, 0.041, 0.057, 0.066, 0.062, 0.047, 0.022, 0.0002]
  const shell = new T.TubeGeometry(spine, steps, 1, sides)
  const { normal, position, uv } = shell.attributes
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const center = spine.getPointAt(t)
    const segment = t * (widths.length - 1)
    const k = Math.min(widths.length - 2, Math.floor(segment))
    const r = T.MathUtils.lerp(widths[k], widths[k + 1], segment - k) * (pairs === 1 ? 1.08 : 0.9)
    for (let j = 0; j <= sides; j++) {
      const id = i * (sides + 1) + j
      const delta = sin((j * PI * 6) / sides + t * 3) * 0.022
      const q = r * (1 + 0.027 * cos((j * PI * 8) / sides))
      position.setXYZ(
        id,
        center.x + normal.getX(id) * q,
        center.y + normal.getY(id) * q,
        center.z + normal.getZ(id) * q,
      )
      uv.setXY(id, j / sides, t + delta)
    }
  }
  shell.computeVertexNormals()
  skin.add(shell, index % 2 === 0 ? iris : mauve, -1, bind)
  return { base, curl, lean }
}

// In the fur pass, each tuft follows its local UVs. The brushes use a
// separate surface range so their cream tips stay fixed through animation.
function velvet(root) {
  const m = root.children.find(
    (child) => child.isSkinnedMesh && !child.material.transparent,
  ).material
  const original = m.onBeforeCompile
  m.customProgramCacheKey = () => 'wisteria-velvet'
  m.onBeforeCompile = (shader, renderer) => {
    // Keep the shared lighting, ornaments and irises. Save the light before
    // scale shading so the fox has soft fur instead of a reptilian texture.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'vec3 coatLight=outgoingLight;\n#include <opaque_fragment>',
    )
    original.call(m, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      if(paint.z<.5) {
        vec2 hairs=paint.xy;
        float wave=sin(hairs.y*13.+sin(hairs.x*44.));
        float a=hairs.x*1036.+3.*wave;
        float grain=.046*sin(a)+.049*cos(a*1.73+wave);
        float visible=1.-smoothstep(.9,3.6,fwidth(a));
        outgoingLight=coatLight*(.78+.32*hairs.y)+pearl*(.31*edge+.078*pow(spec,12.));
        if(paint.z<-.5){
          float t=paint.y;
          float wisp=cos(31.416*hairs.x+2.75*sin(4.*t));
          float curl=t+.022*wisp+.008*cos(75.4*hairs.x+5.*t);
          vec3 silk=mix(diffuseColor.rgb*.48,vec3(.79,.045,.29),smoothstep(.22,.68,t));
          silk=mix(silk,vec3(1.,.75,.64),smoothstep(.694,.78,curl));
          float stripe=1.-smoothstep(.003,.015+pixel.y,abs(curl-.638));
          float vane=smoothstep(.78,.99,wisp)*smoothstep(.56,.64,t);
          outgoingLight=coatLight*.17 + silk*(.48+.07*wisp+max(0.,dot(normal,key))*.67)+.33*pearl*edge;
          outgoingLight+=(vec3(.58,.37,.16)*stripe+vane*glowColor*.31)*(1.-smoothstep(.015,.075,pixel.y));
        }
        outgoingLight*=1.+visible*grain;
      }
      #include <opaque_fragment>`,
    )
  }
}

export function createFox(low = false, evolved = false, exalted = false) {
  const rig = creatureRig(low, evolved ? 'Wisteria sovereign' : 'Wisteria fox')
  const { root, bone, boneList, skin, web, oval, gem, tube, blend, bind } = rig
  const torso = bone('Heart', null, [0, 0, 0])
  const head = bone('Brow', torso, [0, 0.06, 0.088])
  const sides = [],
    tails = [],
    petals = []
  const pairs = exalted ? 4 : evolved ? 3 : 1
  const roots = Math.min(pairs, 3)
  for (let i = -roots; i <= roots; i++) {
    const brush = plume(rig, torso, i, pairs, low)
    tails.push(brush)
    // The outermost pair splits from the last moving roots. All nine
    // brushes flex without another skinning matrix or animation track.
    if (exalted && Math.abs(i) === roots) plume(rig, torso, Math.sign(i) * pairs, pairs, low, brush)
  }
  const coat = evolved ? plum : iris
  oval(torso, coat, [0, -0.047, -0.027], [0.091, 0.104, 0.177], 0, 0, 13)
  oval(torso, pearl, [0, -0.058, 0.048], [0.083, 0.1, 0.102], 0, 0, 11)
  oval(torso, rose, [0, 0.011, 0.084], [0.12, 0.056, 0.109], 0, 0, 12)
  oval(torso, pearl, [0, -0.004, 0.075], [0.127, 0.075, 0.095], 0, 0, 12)
  oval(torso, gold, [0, -0.06, 0.166], [0.025, 0.029, 0.022], metal, 0, 8)
  gem(torso, pearl, [0, -0.062, 0.185], [0.01, 0.014, 0.007], light)
  oval(head, coat, [0, 0.137, 0.151], [0.161, 0.129, 0.133], 0, 0, 18)
  oval(head, pearl, [0, 0.085, 0.193], [0.143, 0.075, 0.109], 0, 0, 14)
  oval(head, pearl, [0, 0.084, 0.262], [0.068, 0.043, 0.074], 0, 0, 11)
  oval(head, ink, [0, 0.103, 0.329], [0.022, 0.014, 0.013], 0, 0, 8)
  oval(head, 0xffdfd3, [-0.005, 0.109, 0.34], [0.006, 0.002, 0.003], 0, 0, 5)
  tube(
    head,
    ink,
    [
      [0, 0.097, 0.339],
      [0, 0.089, 0.337],
      [0, 0.079, 0.336],
    ],
    [0.002, 0.0018],
  )
  gem(head, pearl, [0, 0.207, 0.263], [0.013, 0.026, 0.009], light)
  // A five-petal blossom with a gold stamen, repeated on the crown.
  function floret(joint, x, y, z, size) {
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * PI) / 5 + 0.1
      const g = new T.SphereGeometry(1, low ? 5 : 8, low ? 4 : 6)
      g.scale(size * 0.36, size * 0.55, size * 0.22)
        .translate(0, size * 0.46, 0)
        .rotateZ(a)
        .translate(x, y, z)
      skin.add(g, i % 2 ? blush : rose, 0, joint)
    }
    oval(joint, gold, [x, y, z + 0.23 * size], [0.27 * size, 0.27 * size, 0.25 * size], metal, 0, 6)
  }
  for (const side of [-1, 1]) {
    const p = (x, y, z) => [side * x, y, z]
    const eye = bone('Eye', head, p(0.076, 0.142, 0.259))
    // The lens draws inward as it closes, revealing this curved lash.
    tube(
      head,
      ink,
      [p(0.033, 0.146, 0.283), p(0.076, 0.154, 0.269), p(0.125, 0.143, 0.235)],
      [0.001, 0.005, 0.001],
    )
    const ear = bone('Tuft', head, p(0.105, 0.195, 0.149))
    const hand = bone('Forepaw', torso, p(0.068, -0.032, 0.049))
    const foot = bone('Hind paw', torso, p(0.06, -0.065, -0.113))
    // Layered ear shells, with a notched, luminous inner tuft.
    tube(
      ear,
      mulberry,
      [
        p(0.088, 0.177, 0.128),
        p(0.133, 0.234, 0.12),
        p(0.161, 0.309, 0.106),
        p(0.185, 0.383, 0.086),
      ],
      [0.073, 0.062, 0.034, 0.001],
      0,
      10,
    )
    tube(
      ear,
      rose,
      [p(0.101, 0.211, 0.166), p(0.131, 0.248, 0.156), p(0.166, 0.346, 0.106)],
      [0.047, 0.039, 0.001],
      0,
      8,
    )
    for (let i = 0; i < 3; i++) {
      const u = 0.105 + i * 0.019
      tube(
        ear,
        pearl,
        [
          p(u - 0.01, 0.185, 0.152),
          p(u + 0.006, 0.219, 0.191),
          p(u + 0.024, 0.275 - 0.019 * Math.abs(i - 1), 0.199),
        ],
        [0.021, 0.016, 0.0001],
      )
    }
    tube(
      ear,
      coat,
      [p(0.098, 0.199, 0.119), p(0.13, 0.245, 0.078), p(0.16, 0.305, 0.046)],
      [0.032, 0.031, 0.0001],
    )
    tube(
      ear,
      blush,
      [p(0.133, 0.25, 0.106), p(0.184, 0.279, 0.102), p(0.208, 0.325, 0.091)],
      [0.023, 0.016, 0.0001],
    )
    gem(ear, gold, p(0.182, 0.371, 0.086), [0.01, 0.026, 0.012])
    for (let i = 0; i < 2; i++) {
      tube(
        head,
        pearl,
        [
          p(0.088, 0.093, 0.261),
          p(0.146, 0.086 - 0.009 * i, 0.25),
          p(0.222 - 0.023 * i, 0.098 - 0.038 * i, 0.19),
        ],
        [0.0026, 0.0018, 0.0001],
        0,
        3,
      )
    }
    // A pair of swept locks below the ear, visible while following in flight.
    tube(
      head,
      coat,
      [p(0.049, 0.152, 0.08), p(0.086, 0.145, 0.057), p(0.142, 0.169, 0.017)],
      [0.047, 0.032, 0.0001],
      0,
      7,
    )
    tube(
      head,
      mauve,
      [p(0.027, 0.136, 0.062), p(0.072, 0.122, 0.043), p(0.121, 0.126, 0.01)],
      [0.034, 0.023, 0.0001],
    )
    // Eye mask, swept outer liner and small brows.
    oval(eye, ink, p(0.08, 0.147, 0.255), [0.054, 0.059, 0.023], 0, 0.47 * side, 12)
    oval(eye, 0xe979c2, p(0.079, 0.144, 0.259), [0.049, 0.052, 0.025], lens, 0.47 * side, 14)
    tube(
      eye,
      ink,
      [p(0.112, 0.165, 0.246), p(0.131, 0.172, 0.235), p(0.149, 0.193, 0.225)],
      [0.011, 0.008, 0.0001],
    )
    tube(
      head,
      pearl,
      [p(0.036, 0.202, 0.257), p(0.059, 0.217, 0.246), p(0.103, 0.221, 0.209)],
      [0.001, 0.009, 0.001],
    )
    tube(
      head,
      ink,
      [p(0, 0.08, 0.337), p(0.016, 0.074, 0.333), p(0.035, 0.082, 0.324)],
      [0.002, 0.002, 0.0005],
    )
    for (let i = 0; i < 3; i++) {
      const y = 0.116 - i * 0.024
      tube(
        head,
        pearl,
        [
          p(0.088, y, 0.199),
          p(0.148, y, 0.174),
          p(0.199 - i * 0.009, y + 0.025 - i * 0.018, 0.125),
        ],
        [0.041, 0.031, 0.0001],
        0,
        7,
      )
      const r = 0.008 - 0.001 * i
      gem(head, rose, p(0.119 + i * 0.012, 0.107 - 0.004 * i, 0.245 - 0.008 * i), [r, 0.005, r], 0)
    }
    tube(
      head,
      coat,
      [p(0.11, 0.145, 0.149), p(0.16, 0.147, 0.136), p(0.182, 0.169, 0.097)],
      [0.032, 0.015, 0.0005],
    )
    for (let i = 0; i < 3; i++)
      tube(
        torso,
        pearl,
        [
          p(0.072, 0.005, 0.094),
          p(0.104, -0.015 - i * 0.009, 0.07 - i * 0.025),
          p(0.147 - i * 0.013, -0.026 - i * 0.017, 0.047 - i * 0.033),
        ],
        [0.03, 0.026, 0.001],
      )
    tube(
      torso,
      gold,
      [p(0, -0.052, 0.162), p(0.063, -0.037, 0.154), p(0.111, -0.014, 0.117)],
      [0.004, 0.004, 0.002],
      metal,
    )
    for (const [j, x, y, z] of [
      [hand, 0.079, -0.099, 0.071],
      [foot, 0.065, -0.116, -0.123],
    ]) {
      const detail = low ? 6 : 8
      oval(j, coat, p(x, y + 0.014, z), [0.033, 0.071, 0.038], 0, 0, detail)
      oval(j, mulberry, p(x, y - 0.024, z), [0.028, 0.047, 0.031], 0, 0, detail)
      oval(j, gold, p(x, y - 0.032, z), [0.031, 0.006, 0.034], metal, 0, 8)
      oval(j, pearl, p(x, y - 0.067, z + 0.009), [0.028, 0.028, 0.039], 0, 0, detail)
      oval(j, blush, p(x, y - 0.091, z + 0.009), [0.016, 0.005, 0.018], 0, 0, low ? 4 : 6)
      for (let i = -1; i <= 1; i++)
        oval(
          j,
          pearl,
          p(x + 0.013 * i, y - 0.074, z + 0.034),
          [0.012, 0.014, 0.014],
          0,
          0,
          low ? 4 : 5,
        )
    }
    if (evolved) {
      floret(head, ...p(0.103, 0.242, 0.197), 0.038)
      tube(
        head,
        gold,
        [p(0.014, 0.239, 0.23), p(0.066, 0.24, 0.219), p(0.124, 0.237, 0.178)],
        [0.003, 0.004, 0.003],
        metal,
      )
      tube(
        ear,
        gold,
        [p(0.157, 0.219, 0.148), p(0.19, 0.192, 0.131), p(0.207, 0.143, 0.126)],
        [0.002, 0.002, 0.002],
        metal,
      )
      gem(ear, blush, p(0.207, 0.14, 0.126), [0.011, 0.023, 0.009], light)
      gem(ear, gold, p(0.207, 0.171, 0.126), [0.008, 0.009, 0.008])
    }
    const shoulder = bone('Petal wing', torso, p(0.066, 0.003, -0.03))
    const tip = bone('Wingtip', shoulder, p(0.275, 0.102, -0.051))
    const wing = (x) => blend(shoulder, tip, Math.abs(x), 0.18, 0.33)
    sides.push({ side, ear, eye, hand, foot, shoulder, tip })
    // Each translucent wing is an overlapping fan of curved petals.
    for (let k = 0; k < 5; k++) {
      const extent = (evolved ? 0.588 : 0.542) - 0.048 * k
      const start = vec(p(0.068, 0.008, -0.025))
      const end = exalted
        ? vec(p([0.536, 0.595, 0.581, 0.493, 0.346][k], 0.335 - 0.104 * k, -0.081 - 0.071 * k))
        : vec(p(extent, 0.275 - 0.061 * k, -0.113 - 0.048 * k))
      const width = (exalted ? 0.068 : 0.045) - k * 0.002
      const curve = new T.CatmullRomCurve3([
        start,
        exalted
          ? vec(p(0.251, 0.162 - 0.044 * k, 0.018 - 0.068 * k))
          : vec(p(0.229, 0.103 - 0.017 * k, 0.018 - 0.056 * k)),
        end,
      ])
      const g = new T.PlaneGeometry(1, 1, low ? 3 : 7, low ? 9 : 12)
      const { uv, position } = g.attributes
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i),
          t = uv.getY(i)
        const c = curve.getPoint(t)
        const r = width * sin(PI * t) ** 0.7 * (exalted ? 0.4 + 1.08 * t : 1)
        c.y += r * (u * 2 - 1) + r * 0.28 * sin(PI * u)
        c.z -= r * (u * 2 - 1) * 0.57
        position.setXYZ(i, c.x, c.y, c.z)
      }
      g.computeVertexNormals()
      web.add(g, iris, sail, wing)
      tube(
        wing,
        k === 0 ? gold : blush,
        [start.toArray(), curve.getPoint(0.5).toArray(), end.toArray()],
        [0.012, 0.005, 0.0005],
        k === 0 ? metal : 0,
      )
      gem(wing, pearl, end.toArray(), [0.012, 0.007, 0.008], light)
      if (exalted && k % 2 === 0) {
        const bud = curve.getPoint(0.77).toArray()
        gem(wing, gold, bud, [0.019, 0.031, 0.012])
        gem(wing, pearl, bud, [0.009, 0.022, 0.016], light)
      }
    }
    tube(
      wing,
      coat,
      [p(0.064, 0.007, -0.023), p(0.172, 0.097, 0.022), p(0.303, 0.164, -0.006)],
      [0.039, 0.032, 0.001],
      0,
      7,
    )
    tube(
      wing,
      rose,
      [p(0.089, 0.025, -0.056), p(0.175, 0.084, -0.028), p(0.28, 0.118, -0.064)],
      [0.031, 0.023, 0.001],
    )
    gem(wing, gold, p(0.2, 0.112, 0.04), [0.017, 0.017, 0.013])
  }
  if (!evolved) {
    floret(head, -0.107, 0.247, 0.203, 0.047)
    tube(
      head,
      gold,
      [
        [-0.088, 0.249, 0.199],
        [-0.046, 0.25, 0.221],
        [0, 0.218, 0.265],
      ],
      [0.004, 0.003, 0.001],
      metal,
      4,
    )
  }
  if (evolved) {
    floret(head, 0, 0.258, 0.226, 0.055)
    gem(head, gold, [0, 0.309, 0.226], [0.01, 0.029, 0.009])
  }
  for (let i = 0; i < (evolved ? 7 : 3); i++) {
    const j = bone('Falling petal', torso, [0, 0, 0])
    const g = new T.SphereGeometry(1, 5, 4).scale(0.009, 0.019, 0.004)
    skin.add(g, i % 2 ? blush : rose, i % 3 ? 0 : light, j)
    petals.push(boneList[j])
  }
  const illuminate = bind(1.26, exalted ? 'fox' : null)
  velvet(root)
  let phase = 0.36,
    banking = 0,
    flight = 0
  function update(time, dt, { speed = 0, bank = 0, burst = 0, tint = 0xffa6ec } = {}) {
    const mix = 1 - exp(-dt * 8)
    flight += (T.MathUtils.smoothstep(speed, 1, 18) - flight) * mix
    banking += (bank - banking) * mix
    phase = (phase + dt * (9.1 - 3.7 * flight + 3.2 * burst)) % (PI * 2)
    illuminate(tint, 1.3 + 0.14 * sin(time * 3) + 1.7 * burst, time, banking, burst)
    boneList[torso].position.y = 0.015 * cos(phase) + 0.013 * sin(time * 2.4)
    boneList[torso].rotation.set(
      0.025 * sin(phase) + 0.26 * flight + 0.14 * burst,
      0,
      -0.42 * banking,
    )
    boneList[head].rotation.set(
      -0.19 * flight - 0.038 * cos(time * 2.44),
      0.16 * sin(time * 1.4) + 0.27 * banking,
      0.23 * banking + 0.085 * sin(time * 1.72),
    )
    const listen = (1 - flight) * Math.max(0, cos(time * 1.74)) ** 20
    const blink = 0.023 + 0.977 * T.MathUtils.smoothstep(Math.abs((time % 4.36) - 3.6), 0.021, 0.12)
    for (const { eye, ear, hand, foot, side, shoulder, tip } of sides) {
      boneList[eye].scale.y = blink
      boneList[eye].position.z = 0.171 - 0.041 * (1 - T.MathUtils.smoothstep(blink, 0.04, 0.36))
      boneList[ear].rotation.z =
        side *
        (0.041 * sin(4 * time + side) +
          0.17 * flight +
          0.26 * burst +
          listen * 0.21 * sin(19 * time + side))
      boneList[hand].rotation.x = 0.04 + 0.66 * flight + 0.14 * sin(time * 2.88 + side)
      boneList[foot].rotation.x = 0.47 + 0.86 * flight + 0.14 * sin(time * 2.92 - side)
      boneList[shoulder].rotation.z =
        side * ((0.76 - 0.39 * flight) * sin(phase) - 0.15) - 0.12 * banking
      boneList[tip].rotation.z = side * ((0.44 - 0.25 * flight) * sin(phase - 0.78) - 0.13)
      boneList[tip].rotation.y = side * (0.11 * cos(phase) + 0.17 * flight)
    }
    for (const { base, curl, lean } of tails) {
      const drift = time * 2.55 + lean * 1.26
      boneList[base].rotation.set(
        0.11 * sin(drift) - 0.25 * flight,
        0.13 * cos(drift * 0.83) - 0.35 * banking,
        0.04 * lean,
      )
      boneList[curl].rotation.set(
        0.26 * sin(drift - 1.1),
        0.22 * cos(drift * 0.83 - 0.9),
        0.14 * lean,
      )
    }
    for (let i = 0; i < petals.length; i++) {
      const angle = time * 1.9 + i * 2.4
      const t = (time * 0.64 + i / petals.length) % 1
      const particle = petals[i]
      particle.position.set(0.324 * cos(angle), 0.34 - 0.57 * t, 0.26 * sin(angle) - 0.21)
      particle.rotation.set(2 * angle, angle, 0.85 * angle)
      particle.scale.setScalar(sin(t * PI) * (1 + burst))
    }
  }
  update(0, 0)
  return { root, update }
}
