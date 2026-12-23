import * as T from 'three'
import { creatureRig, metal, light, lens, sail, pinion, vec } from './creature-rig.js'

const { PI, sin, cos, exp } = Math
const ivory = 0xffe3b6,
  pearl = 0xfff6df,
  velvet = 0x34235f,
  silk = 0x7351a1,
  ink = 0x201631,
  amber = 0xffad37,
  gold = 0xffd67c,
  opal = 0x90defe,
  blush = 0xee9594
const pinna = -1,
  moon = -2,
  gemstone = -3

// One closed skin with a convex back, cupped interior and tapered tip.
// The bone at mid length lets the tip lag behind the ear's swivel.
function earShell({ skin, blend }, low, side, ear, tip) {
  const shell = new T.SphereGeometry(1, low ? 14 : 22, low ? 12 : 18)
  const p = shell.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) + 1) * 0.5
    const x = p.getX(i),
      z = p.getZ(i)
    const curl = Math.max(0, z) ** 3
    p.setXYZ(
      i,
      side * (0.071 + 0.123 * t + 0.021 * t * t) + 0.076 * x * (0.74 + 0.42 * t),
      0.144 + 0.37 * t,
      0.104 - 0.056 * t - 0.098 * t * t + 0.052 * z - 0.032 * curl,
    )
  }
  shell.computeVertexNormals()
  skin.add(shell, ivory, pinna, (x, y) => blend(ear, tip, y, 0.25, 0.431))
}

// Three folded flight feathers climb up the outer rim of each ear.
// The same ear weights swivel them into a swept crest during a leap.
function lunarCrest({ skin, tube, blend }, low, p, ear, tip) {
  const swivel = (x, y) => blend(ear, tip, y, 0.25, 0.431)
  for (let i = 0; i < 3; i++) {
    const start = p(0.142, 0.275 - i * 0.019, 0.066)
    const middle = p(0.246, 0.331 - i * 0.042, 0.001 - i * 0.012)
    const end = p([0.324, 0.375, 0.318][i], 0.475 - i * 0.106, -0.113 - i * 0.02)
    const curve = new T.CatmullRomCurve3([start, middle, end].map(vec))
    const vane = new T.SphereGeometry(1, low ? 6 : 8, low ? 6 : 9)
    const { position, uv } = vane.attributes
    const axis = new T.Vector3()
    for (let n = 0; n < position.count; n++) {
      const x = position.getX(n)
      const t = 0.5 + 0.5 * position.getY(n)
      const c = curve.getPoint(t)
      const tangent = curve.getTangent(t)
      axis.set(tangent.y, -tangent.x, 0).normalize()
      c.addScaledVector(axis, x * (0.046 - i * 0.005) * (1.66 - 1.32 * t))
      c.z += 0.016 * position.getZ(n)
      position.setXYZ(n, c.x, c.y, c.z)
      uv.setXY(n, 0.5 + 0.5 * x, t)
    }
    vane.computeVertexNormals()
    skin.add(vane, [pearl, velvet, opal][i], pinion, swivel)
    if (i === 1) tube(swivel, gold, [start, middle, end], [0.009, 0.018, 0.001], metal, 4)
  }
}

// Bend a tapered solid into a smooth crescent. The thick outer rim
// catches highlights from behind as well as from the portrait view.
function crescent({ skin }, joint, [x, y, z], r, angle, large = false) {
  const shape = new T.SphereGeometry(1, large ? 12 : 8, large ? 38 : 20)
  const p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i)
    const a = t * 2.18 + angle
    const width = 1 - t * t
    const radial = r * (1 - 0.21 * width + 0.205 * p.getX(i) * width)
    const bend = large ? 0 : -radial * sin(a) * 0.83
    p.setXYZ(i, x + radial * cos(a), y + radial * sin(a), z + bend + 0.132 * r * p.getZ(i) * width)
  }
  shape.computeVertexNormals()
  skin.add(shape, large ? gold : 0xcf7128, large ? moon : metal, joint)
}

// The stole rolls around its spine. Assigning the weights from arc length
// keeps folds adjacent even when the trailing end doubles back.
function streamer(rig, torso, p, side, low, outer, exalted) {
  const { bone, web, blend, gem } = rig
  const path = new T.CatmullRomCurve3(
    (outer
      ? [
          p(0.085, -0.044, 0.014),
          p(0.238, -0.036, -0.071),
          p(0.403, 0.117, -0.131),
          p(0.499, 0.08, -0.226),
          p(0.43, -0.031, -0.325),
          p(0.54, -0.11, -0.51),
        ]
      : [
          p(0.072, -0.056, 0.052),
          p(0.206, -0.12, 0.01),
          p(0.351, -0.064, -0.051),
          p(0.45, -0.145, -0.165),
          p(0.34, -0.219, -0.353),
          p(0.439, -0.179, -0.531),
        ]
    ).map(vec),
  )
  const start = bone('Sash', torso, path.getPointAt(0).toArray())
  const loop = bone('Silk fold', start, path.getPointAt(0.37).toArray())
  const end = bone('Streamer', loop, path.getPointAt(0.71).toArray())
  const steps = low ? 21 : 36,
    columns = low ? 3 : 5
  const g = new T.PlaneGeometry(1, 1, columns, steps)
  const { position, uv } = g.attributes
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      t = uv.getY(i)
    // Open the silk into a swallowtail with a floating star at the cleft.
    const notch = exalted ? 0.097 * sin(PI * u) * t ** 8 : 0
    const c = path.getPointAt(t - notch)
    const breadth = exalted
      ? 0.049 + 0.031 * sin(PI * t)
      : (0.032 + 0.028 * sin(PI * t)) * (1 - t ** 8)
    const d = (2 * u - 1) * breadth
    const twist = 5 * t + (outer ? 1 : 0)
    position.setXYZ(
      i,
      c.x + side * d * 0.35 * sin(PI * t),
      c.y + d * cos(twist),
      c.z + d * sin(twist),
    )
  }
  g.computeVertexNormals()
  let vertex = 0
  web.add(g, silk, sail, () => {
    const t = uv.getY(vertex++)
    return t < 0.5 ? blend(start, loop, t, 0.11, 0.48) : blend(loop, end, t, 0.51, 0.85)
  })
  gem(end, pearl, path.getPointAt(1).toArray(), [0.009, 0.021, 0.009], light)
  return { start, loop, end, outer }
}

// Keep the shared rig's glass and metal finishes. The insides of both
// ears have a fixed star field that deforms with the ear, even in motion.
function moonlight(root) {
  const textile = root.children.find((c) => c.isSkinnedMesh && c.material.transparent).material
  const weave = textile.onBeforeCompile
  textile.customProgramCacheKey = () => 'luna-silk'
  textile.onBeforeCompile = (shader, renderer) => {
    weave.call(textile, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
   float selvedge=1.-smoothstep(.008,.033,abs(abs(local.x-.5)-.39));
   float dash=smoothstep(.81,.97,cos(68.*local.y));
   outgoingLight*=vec3(.47,.61,1.);
   outgoingLight+=vec3(1.,.52,.137)*selvedge*.69+glowColor*(.047+.43*dash*(1.-smoothstep(.01,.072,abs(local.x-.5))));
   #include <opaque_fragment>`,
    )
  }
  const m = root.children.find((c) => c.isSkinnedMesh && !c.material.transparent).material
  const finish = m.onBeforeCompile
  m.customProgramCacheKey = () => 'luna-moonlight'
  m.onBeforeCompile = (shader, renderer) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'vec3 soft=outgoingLight;\n#include <opaque_fragment>',
    )
    finish.call(m, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
   if(kind< -2.5){
     float flash=pow(max(0.,dot(normal,normalize(vec3(-.36,.39,.84)))),64.);
     outgoingLight=mix(vec3(.06,.082,.47),vec3(.49,1.,1.),smoothstep(-.37,.95,-normal.y));
     outgoingLight+=glowColor*(.68*edge+.13)+flash*2.6;
   }else if(kind< -1.5){
     float x=-cos(6.2832*local.x);
     float t=-cos(3.1416*local.y);
     float trim=1.-smoothstep(.012,.054,abs(abs(x)-.7));
     float facet=abs(fract(5.*t+.5)-.5)*1.63+abs(x);
     float engraving=1.-smoothstep(.02,.11,abs(facet-.26));
     vec3 gold=mix(vec3(1.,.51,.107),vec3(1.,.92,.51),smoothstep(.0,.66,x));
     outgoingLight=gold*(.79+.83*edge)+.16*soft+.41*pow(spec,14.);
     outgoingLight+=.74*trim*glowColor;
     outgoingLight=mix(outgoingLight,vec3(.48,.17,.042),engraving*.78);
     outgoingLight+=glowColor*(1.-smoothstep(.04,.14,facet));
   }else if(kind<.5){
     float w=local.x*933.+sin(local.y*28.+sin(local.x*56.));
     float down=.033*sin(w)*(1.-smoothstep(.8,3.4,fwidth(w)));
     outgoingLight=soft*(.9+.15*local.y+down)+pearl*(.22*edge+.11*pow(spec,9.));
     if(kind<-.5){
       float t=local.y;
       float lining=smoothstep(.03,.08,sin(local.x*6.2832)*sin(t*3.1416)-.27)*smoothstep(.5,.65,sin(local.x*6.2832));
       vec3 sky=mix(vec3(1.,.24,.35),vec3(.048,.044,.25),smoothstep(.24,.65,t));
       float ripple=sin(21.*local.x+25.*t+2.*cos(local.x*18.));
       vec2 dust=local*vec2(14.,13.);
       float seed=fract(dot(floor(dust),vec2(.316,.593)));
       vec2 point=vec2(.49+.29*cos(seed*75.),.5+.37*sin(seed*61.));
       float stars=1.-smoothstep(.043,.114,length(fract(dust)-point));
       sky+=glowColor*(.36*edge+.33*pow(max(0.,ripple),12.)*t+stars*1.4);
       vec3 tip=mix(vec3(.047,.021,.143),glowColor*.7,smoothstep(.8,.98,t));
       outgoingLight=mix(outgoingLight,tip+.15*pearl*edge,smoothstep(.61,.70,t));
       outgoingLight=mix(outgoingLight,sky,lining);
       float cuff=1.-smoothstep(.003,.012,abs(t-.65+.032*cos(12.566*local.x)));
       outgoingLight=mix(outgoingLight,vec3(1.,.51,.097)+edge,cuff*(1.-lining));
     }
   }
   #include <opaque_fragment>`,
    )
  }
}

function astralRing({ bone, skin, gem }, torso, low, evolved, star) {
  const halo = bone('Moonrise', torso, [0, 0.063, -0.22])
  const orbit = bone('Constellation', halo, [0, 0.063, -0.22])

  const radius = evolved ? 0.407 : 0.257
  const ring = new T.TorusGeometry(radius, 0.004, 5, low ? 48 : 70)
  ring.translate(0, 0.063, -0.22)
  skin.add(ring, amber, metal, halo)
  if (evolved) {
    crescent({ skin }, halo, [0, 0.063, -0.22], 0.39, -0.73 * PI, true)
    const arc = new T.TorusGeometry(0.43, 0.0025, 4, 56, 3.85)
    arc.rotateZ(2.1).translate(0, 0.063, -0.22)
    skin.add(arc, pearl, light, halo)
  }
  const count = evolved ? 12 : 6
  for (let i = 0; i < count; i++) {
    const a = (i * PI * 2) / count
    const c = [radius * cos(a), 0.063 + radius * sin(a), -0.22]
    if (i % 2 === 0) star(orbit, c, evolved ? 0.038 : 0.029)
    else gem(orbit, opal, c, [0.012, 0.018, 0.012], light)
  }

  return { halo, orbit }
}

export function createHare(low = false, evolved = false, exalted = false) {
  const rig = creatureRig(low, evolved ? 'Luna • Moon deity' : 'Luna')
  const { root, bone, boneList, skin, oval, tube, gem, bind } = rig
  const torso = bone('Heart', null, [0, 0, 0])
  const head = bone('Brow', torso, [0, 0.017, 0.056])
  const tail = bone('Cotton tail', torso, [0, -0.115, -0.117])
  const sides = []
  function star(joint, pos, r) {
    gem(joint, gold, pos, [r * 0.29, r, r * 0.28])
    gem(joint, pearl, pos, [r * 0.76, r * 0.24, r * 0.29], light)
  }
  const { halo, orbit } = astralRing(rig, torso, low, evolved, star)
  oval(torso, ivory, [0, -0.112, -0.019], [0.109, 0.132, 0.14], 0, 0, 12)
  oval(torso, pearl, [0, -0.119, 0.066], [0.091, 0.106, 0.081], 0, 0, 11)
  oval(torso, velvet, [0, -0.039, -0.018], [0.133, 0.074, 0.163], 0, 0, 15)
  oval(torso, amber, [0, -0.06, -0.014], [0.142, 0.041, 0.173], metal, 0, 14)
  oval(torso, silk, [0, -0.046, -0.015], [0.145, 0.056, 0.178], 0, 0, 15)
  oval(torso, amber, [0, -0.069, 0.152], [0.034, 0.038, 0.02], metal)
  oval(torso, opal, [0, -0.066, 0.17], [0.024, 0.028, 0.015], gemstone, 0, 10)
  oval(tail, pearl, [0, -0.132, -0.181], [0.069, 0.063, 0.071], 0, 0, 10)
  oval(torso, amber, [0, -0.047, -0.191], [0.028, 0.031, 0.017], metal)
  gem(torso, opal, [0, -0.047, -0.207], [0.02, 0.023, 0.015], gemstone)
  oval(head, ivory, [0, 0.095, 0.105], [0.168, 0.147, 0.148], 0, 0, 18)
  oval(head, pearl, [0, 0.048, 0.151], [0.152, 0.087, 0.11], 0, 0, 14)
  // A crescent and opal between the eyebrows.
  crescent(rig, head, [0, 0.188, 0.226], 0.034, -PI / 2)
  gem(head, opal, [0, 0.193, 0.223], [0.011, 0.018, 0.011], gemstone)
  const nose = bone('Nose', head, [0, 0.061, 0.282])
  oval(nose, 0x9c4a6a, [0, 0.061, 0.282], [0.015, 0.011, 0.011], 0, 0, 8)
  oval(nose, pearl, [-0.004, 0.066, 0.291], [0.004, 0.002, 0.002], 0, 0, 5)
  tube(
    head,
    ink,
    [
      [0, 0.06, 0.289],
      [0, 0.054, 0.287],
      [0, 0.046, 0.285],
    ],
    [0.002, 0.0013],
  )
  for (const side of [-1, 1]) {
    const p = (x, y, z) => [side * x, y, z]
    const ear = bone('Ear', head, p(0.072, 0.169, 0.095))
    const tip = bone('Ear tip', ear, p(0.134, 0.342, 0.047))
    const eye = bone('Eye', head, p(0.079, 0.102, 0.229))
    const paw = bone('Paw', torso, p(0.078, -0.047, 0.082))
    const leg = bone('Leap', torso, p(0.068, -0.133, -0.065))
    earShell(rig, low, side, ear, tip)
    if (exalted) lunarCrest(rig, low, p, ear, tip)
    star(tip, p(0.188, 0.456, 0.033), 0.029)
    for (let k = 0; k < 2; k++) {
      tube(
        ear,
        pearl,
        [
          p(0.082 + 0.018 * k, 0.197, 0.121),
          p(0.109 + 0.019 * k, 0.237, 0.134),
          p(0.114 + 0.022 * k, 0.272 - 0.018 * k, 0.121),
        ],
        [0.023, 0.014, 0.0001],
        0,
        6,
      )
    }
    tube(
      head,
      ink,
      [p(0.039, 0.11, 0.247), p(0.077, 0.114, 0.24), p(0.12, 0.106, 0.205)],
      [0.001, 0.004, 0.0001],
    )
    oval(eye, ink, p(0.08, 0.107, 0.224), [0.05, 0.059, 0.022], 0, side * 0.45, 12)
    oval(eye, 0x9986ff, p(0.079, 0.103, 0.229), [0.046, 0.054, 0.024], lens, side * 0.45, 14)
    tube(
      eye,
      ink,
      [p(0.112, 0.128, 0.219), p(0.124, 0.135, 0.21), p(0.14, 0.155, 0.196)],
      [0.008, 0.006, 0.0001],
    )
    tube(
      head,
      silk,
      [p(0.051, 0.161, 0.227), p(0.076, 0.174, 0.211), p(0.109, 0.164, 0.19)],
      [0.001, 0.005, 0.001],
    )
    oval(head, blush, p(0.11, 0.059, 0.219), [0.024, 0.009, 0.012], 0, side * 0.63, 8)
    star(head, p(0.111, 0.055, 0.232), 0.007)
    for (let k = 0; k < 2; k++) {
      tube(
        head,
        pearl,
        [
          p(0.107, 0.043, 0.222),
          p(0.146, 0.041 - 0.011 * k, 0.204),
          p(0.191 - 0.01 * k, 0.049 - 0.024 * k, 0.167),
        ],
        [0.0015, 0.001, 0.0001],
      )
    }
    oval(head, pearl, p(0.027, 0.051, 0.248), [0.043, 0.033, 0.036], 0, 0, 10)
    tube(
      head,
      ink,
      [p(0, 0.046, 0.285), p(0.014, 0.038, 0.283), p(0.029, 0.045, 0.285)],
      [0.0015, 0.002, 0.0001],
    )
    for (let k = 0; k < 2; k++) {
      tube(
        head,
        ivory,
        [
          p(0.113, 0.062, 0.141),
          p(0.152, 0.059 - 0.016 * k, 0.116),
          p(0.191 - 0.01 * k, 0.077 - 0.033 * k, 0.081),
        ],
        [0.033, 0.018, 0.0001],
        0,
        6,
      )
    }
    oval(paw, ivory, p(0.09, -0.101, 0.113), [0.041, 0.058, 0.043])
    oval(paw, pearl, p(0.079, -0.125, 0.142), [0.04, 0.046, 0.044], 0, 0, 10)
    oval(leg, ivory, p(0.082, -0.166, -0.053), [0.062, 0.068, 0.081], 0, 0, 9)
    oval(leg, pearl, p(0.086, -0.229, -0.001), [0.043, 0.04, 0.084], 0, 0, 9)
    oval(leg, blush, p(0.086, -0.265, 0.007), [0.024, 0.007, 0.043], 0, 0, 6)
    for (let k = -1; k <= 1; k++)
      oval(leg, pearl, p(0.086 + 0.018 * k, -0.232, 0.061), [0.018, 0.021, 0.025], 0, 0, 6)
    // Raised embroidery on the back of the collar and a knotted bow.
    const bow = new T.SphereGeometry(1, low ? 7 : 11, low ? 5 : 8)
    bow
      .scale(0.054, 0.026, 0.021)
      .rotateZ(side * 0.36)
      .translate(...p(0.057, -0.035, -0.178))
    skin.add(bow, velvet, 0, torso)
    tube(
      torso,
      gold,
      [p(0.023, -0.043, -0.19), p(0.062, -0.02, -0.19), p(0.096, -0.02, -0.172)],
      [0.001, 0.003, 0.001],
      metal,
    )
    tube(
      torso,
      amber,
      [p(0.021, -0.071, 0.167), p(0.052, -0.081, 0.152), p(0.115, -0.062, 0.094)],
      [0.003, 0.002, 0.001],
      metal,
    )
    for (let i = -1; i <= 1; i++)
      oval(
        paw,
        pearl,
        p(0.079 + 0.016 * i, -0.149, 0.157),
        [0.015, 0.023, 0.021],
        0,
        0,
        low ? 6 : 8,
      )
    tube(
      tail,
      pearl,
      [p(0.015, -0.127, -0.193), p(0.039, -0.107, -0.215), p(0.065, -0.083, -0.219)],
      [0.029, 0.019, 0.0001],
    )
    star(tip, p(0.183, 0.46, -0.066), 0.026)
    tube(
      head,
      ivory,
      [p(0.084, 0.085, 0.033), p(0.108, 0.077, 0.013), p(0.144, 0.104, -0.008)],
      [0.034, 0.021, 0.0001],
    )
    // Layered wisps behind both ears and moonstone beads on the shoulders.
    for (let i = 0; i < 3; i++) {
      const x = 0.062 + i * 0.031
      tube(
        head,
        i === 1 ? pearl : ivory,
        [
          p(x * 0.85, 0.135, 0.036),
          p(x + 0.009, 0.096, -0.023 + i * 0.022),
          p(x + 0.055, 0.078 + i * 0.023, -0.041 + i * 0.02),
        ],
        [0.023, 0.029, 0.0002],
        0,
        7,
      )
      gem(
        torso,
        opal,
        p(0.05 + 0.032 * i, -0.053, 0.152 - 0.019 * i),
        [0.008, 0.011, 0.008],
        gemstone,
      )
      tube(
        ear,
        i === 1 ? gold : pearl,
        [
          p(0.084, 0.193, 0.085),
          p(0.126 + 0.011 * i, 0.228, 0.065),
          p(0.149 + 0.012 * i, 0.244 + 0.015 * i, 0.048),
        ],
        [0.011, 0.009, 0.0002],
        i === 1 ? metal : 0,
      )
    }
    if (!evolved) star(head, p(0.063, 0.121, -0.036), 0.017)
    const ribbons = [streamer(rig, torso, p, side, low, false, exalted)]
    if (evolved) {
      ribbons.push(streamer(rig, torso, p, side, low, true, exalted))
      tube(
        ear,
        gold,
        [p(0.149, 0.24, 0.077), p(0.183, 0.224, 0.092), p(0.184, 0.163, 0.095)],
        [0.003, 0.002, 0.002],
        metal,
      )
      gem(ear, opal, p(0.184, 0.154, 0.095), [0.014, 0.027, 0.014], light)
      gem(ear, gold, p(0.184, 0.183, 0.095), [0.008, 0.01, 0.008])
      tube(
        head,
        amber,
        [p(0.022, 0.19, 0.222), p(0.081, 0.201, 0.182), p(0.112, 0.194, 0.125)],
        [0.004, 0.005, 0.004],
        metal,
      )
      tube(
        head,
        amber,
        [
          p(0.113, 0.178, 0.074),
          p(0.09, 0.172, 0.008),
          p(0.051, 0.152, -0.028),
          p(0, 0.147, -0.035),
        ],
        [0.003, 0.004, 0.003, 0.003],
        metal,
      )
      gem(head, opal, p(0.051, 0.152, -0.029), [0.008, 0.013, 0.007], gemstone)
      tube(
        head,
        amber,
        [p(0.009, 0.228, 0.178), p(0.062, 0.218, 0.161), p(0.083, 0.204, 0.138)],
        [0.009, 0.007, 0.005],
        metal,
      )
      for (let i = 0; i < 3; i++) {
        const x = 0.014 + 0.019 * i
        gem(head, amber, p(x, 0.225, 0.176), [0.013, 0.078 - 0.013 * i, 0.014])
        gem(head, opal, p(x, 0.27 - 0.01 * i, 0.181), [0.008, 0.022, 0.009], gemstone)
      }
    }
    sides.push({ side, ear, tip, eye, leg, paw, ribbons })
  }
  if (evolved) {
    star(head, [0, 0.146, -0.037], 0.024)
    oval(head, amber, [0, 0.235, 0.176], [0.026, 0.032, 0.011], metal, 0, 7)
    oval(head, opal, [0, 0.238, 0.185], [0.017, 0.022, 0.008], gemstone, 0, 7)
  }
  const illuminate = bind(1.03, exalted ? 'hare' : null)
  moonlight(root)
  return {
    root,
    update: animateHare(boneList, { torso, head, tail, halo, orbit, sides, nose }, illuminate),
  }
}

function animateHare(boneList, { torso, head, tail, halo, orbit, sides, nose }, illuminate) {
  let banked = 0,
    flight = 0
  function update(time, dt, { speed = 0, bank = 0, burst = 0, tint = 0xe2c0ff } = {}) {
    const k = 1 - exp(-dt * 8)
    banked += (bank - banked) * k
    flight += (T.MathUtils.smoothstep(speed, 1, 18) - flight) * k
    illuminate(tint, 1.2 + 0.15 * cos(time * 3.1) + 1.5 * burst, time, banked, burst)
    const sniff = Math.max(0, cos(1.73 * time)) ** 4 * sin(time * 22)
    boneList[nose].position.y = 0.044 + 0.0039 * sniff
    const bob = sin(time * 3.4)
    boneList[torso].position.y = bob * 0.029
    boneList[torso].rotation.set(0.04 * bob + 0.48 * flight, 0, -0.42 * banked)
    boneList[head].rotation.set(
      -0.36 * flight - 0.045 * cos(time * 3.4),
      0.21 * banked + 0.105 * sin(time * 1.5),
      0.16 * banked + 0.1 * sin(time * 1.32),
    )
    boneList[tail].rotation.x = 0.2 * sin(time * 5) - 0.2 * flight
    boneList[halo].rotation.set(
      0.09 * sin(time * 1.3) - 0.2 * flight,
      0.08 * cos(time * 1.7),
      0.11 * sin(time * 1.9),
    )
    boneList[orbit].rotation.z = 0.38 * time + 0.11 * burst
    const blink = T.MathUtils.smoothstep(Math.abs((time % 4.36) - 3.6), 0.018, 0.132)
    for (const { side, ear, tip, eye, leg, paw, ribbons } of sides) {
      const phase = time * 3.4 + 0.45 * side
      const twitch = 0.16 * sin(phase * 5) * Math.max(0, cos(phase * 0.49)) ** 14
      boneList[eye].scale.y = 0.02 + 0.98 * blink
      boneList[eye].position.z = 0.173 - 0.047 * (1 - T.MathUtils.smoothstep(blink, 0.05, 0.38))
      boneList[ear].rotation.set(
        -0.09 - 0.52 * flight + 0.1 * sin(phase),
        0.09 * side * cos(phase),
        side * (0.12 * cos(phase * 0.54) - 0.07 - 0.18 * burst + twitch),
      )
      boneList[tip].rotation.set(
        0.22 * cos(phase - 0.72) - 0.19 * flight,
        0,
        side * (0.13 * sin(phase - 0.7) - 0.09),
      )
      boneList[paw].rotation.set(
        0.19 * sin(phase) - 0.69 * flight - 0.22 * burst,
        0,
        -side * (0.22 + 0.1 * bob),
      )
      boneList[leg].rotation.x = 0.18 * cos(phase - 0.35) + 1.35 * flight + 0.32 * burst
      for (const { start, loop, end, outer } of ribbons) {
        const t = phase + (outer ? 1.5 : 0)
        boneList[start].rotation.set(
          0.23 * sin(t),
          side * (0.05 + 0.32 * flight),
          0.13 * side * cos(t),
        )
        boneList[loop].rotation.set(
          0.36 * sin(t - 1.29),
          side * (0.26 * cos(t) + 0.35 * flight),
          -0.15 * side * cos(t),
        )
        boneList[end].rotation.set(
          0.48 * sin(t - 2.1),
          0.28 * side * cos(t - 0.94),
          0.2 * side * cos(t - 1),
        )
      }
    }
  }
  update(0, 0)
  return update
}
