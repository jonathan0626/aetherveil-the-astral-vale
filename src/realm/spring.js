import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'
import { currents, watercourse } from './spring-water.js'
import { undergrowth } from './spring-garden.js'
import { moonMintGarden } from './moon-mint.js'

const tau = 2 * Math.PI

function outcrop(rand, low) {
  const xyz = [],
    uv = [],
    faces = []
  const rings = low
    ? [
        [0, 0],
        [0.95, 0.05],
        [0.99, 0.79],
        [0.84, 0.98],
        [0, 1],
      ]
    : [
        [0, 0],
        [0.88, 0],
        [1, 0.15],
        [0.94, 0.53],
        [0.97, 0.82],
        [0.8, 0.98],
        [0, 1],
      ]
  const sides = low ? 7 : 9
  // Consume the same random samples on both tiers to preserve the layout.
  const profile = Array.from({ length: 9 }, () => 0.9 + rand() * 0.19)
  for (const [k, [r, h]] of rings.entries()) {
    for (let j = 0; j <= sides; j++) {
      const a = (tau * j) / sides
      const d = r * profile[j % sides] * (1 + Math.sin(a * 3 + k) * 0.065)
      xyz.push(
        Math.cos(a) * d,
        h + 0.042 * Math.sin(a * 2 + k) * Math.sin(h * Math.PI),
        Math.sin(a) * d,
      )
      uv.push(j / sides, h)
      const n = k * (sides + 1) + j
      if (k && j) faces.push(n - 1, n, n - sides - 2, n - sides - 2, n, n - sides - 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  const rocks = g.toNonIndexed()
  rocks.computeVertexNormals()
  return rocks
}

function basalt(flow) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 ledge;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n ledge = position;',
      )
    shader.uniforms.lichen = { value: flow }
    shader.fragmentShader =
      'varying vec3 ledge;uniform sampler2D lichen;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 p=ledge;
        // Project the stone along its dominant face to avoid stretching
        // the moss into lines on vertical cliffs.
        vec3 face=abs(normalize(cross(dFdx(p),dFdy(p))));
        vec2 plane=face.y>.65?p.xz:(face.x>face.z?p.zy:p.xy);
        vec3 veins=texture2D(lichen,plane*.195).rgb;
        float grain=veins.g;
        float band=sin(14.*p.y+sin(1.7*p.z)+2.*sin(.64*p.x)+.34*grain);
        float damp=1.-smoothstep(.0,1.3,p.y);
        float wall=1.-smoothstep(0.,1.8,abs(abs(p.x)-4.2));
        float blue=wall*smoothstep(7.,12.,-p.z)*(1.-smoothstep(.0,4.,p.y));
        float moss=smoothstep(.51,.82,veins.r+.1*veins.b)*smoothstep(.32,2.,p.y);
        outgoingLight*=.68+.1*band+.28*grain+.42*veins.r-.14*damp;
        outgoingLight+=vec3(.014,.032,.032)*veins.b;
        outgoingLight+=vec3(.017,.038,.012)*moss;
        outgoingLight+=vec3(.036,.21,.42)*blue*(.68+.52*veins.r);
        #include <opaque_fragment>
      `,
      )
  }
  return material
}

export function spring(scene, texture, site, low) {
  const group = new T.Group()
  group.name = 'Moonwell'
  group.position.set(site.x, site.y, site.z)
  scene.add(group)
  const random = prng(121939)
  const time = { value: 0 },
    twilight = { value: 0 }
  const solids = [],
    lintels = [],
    stone = [],
    jewels = [],
    lights = []
  const transform = new T.Object3D()
  const rocks = Array.from({ length: 4 }, () => outcrop(random, low))
  const pick = (arr) => arr[Math.floor(random() * arr.length)]
  function add(batch, g, color, x, y, z, w, h = w, d = w, rx = 0, ry = 0, rz = 0) {
    transform.position.set(x, y, z)
    transform.rotation.set(rx, ry, rz, 'YXZ')
    transform.scale.set(w, h, d)
    transform.updateMatrix()
    batch.push({ g, color: new T.Color(color), matrix: transform.matrix.clone() })
  }
  const colors = [0x4a4a5b, 0x4c5359, 0x5a5652, 0x596470, 0x3c414e]
  function rock(x, y, z, w, h, d, moss = false) {
    add(stone, pick(rocks), pick(colors), x, y, z, w, h, d, 0, (random() - 0.5) * 0.4)
    if (moss)
      add(
        stone,
        pick(rocks),
        pick([0x335543, 0x48794f, 0x667641]),
        x,
        y + h * 0.93,
        z,
        w * 0.9,
        h * 0.083 + 0.14,
        d * 0.86,
      )
  }
  function solid(x, z, r, h) {
    solids.push({ x: site.x + x, z: site.z + z, r, top: site.y + h })
  }
  const crowns = []
  function cliff(x, z, w, h, d) {
    rock(x, -1.1, z, w, h + 1.1, d, true)
    solid(x, z, Math.min(w, d) * 0.86, h)
    crowns.push([x, h, z, w])
  }
  // Overlapping columns form the rear and sides of the grotto. Only
  // the roof spans the walking lane and has a passable underside.
  for (let i = -3; i <= 3; i++) {
    cliff(i * 2.1, -18.5, 2.14, 8.65 + random() * 2.3, 2.15)
    rock(i * 1.76, 5.24 + 0.22 * Math.cos(i * 0.88), -13.41, 2.45, 2.55, 5.01)
    rock(i * 1.58, 5.04, -10.95, 1.97, 2.07, 2.75)
  }
  lintels.push({
    x: site.x,
    z: site.z - 12.96,
    w: 13.3,
    d: 9.97,
    bottom: site.y + 5,
    top: site.y + 8.15,
  })
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      cliff(s * (6.76 + random() * 0.55), -8.1 - 2.74 * i, 2.69, 9.7 + random() * 3.36, 2.79)
      cliff(s * (10 + random() * 2), -8 - 2.33 * i, 3, 5 + random() * 5, 3.26)
    }
    cliff(s * 5.63, -6.47, 1.8, 5.92, 2.8)
    cliff(s * 8.85, -7.2, 2.8, s < 0 ? 5.12 : 4.36, 2.45)
    for (let i = 0; i < 6; i++) {
      cliff(s * (12 + random() * 3), i * 2.66 - 6.62, 2.19, 1.88 + random() * (7 - i), 2.74)
    }
    for (let i = 0; i < 15; i++) {
      const x = s * (7 + random() * 8),
        z = random() * 5.7 + 5.1
      const h = 0.22 + random() * 1.08
      rock(x, -0.4, z, 1.1, h + 0.4, 1.08, true)
      if (h > 0.6) solid(x, z, 0.85, h)
    }
  }
  // Shallow stepping stones guide the player through the veil of water.
  for (let i = 0; i < 18; i++) {
    const z = 8.3 - i * 1.24
    const x = 0.38 * Math.sin(i * 0.94)
    add(
      stone,
      pick(rocks),
      i % 2 ? 0x657a80 : 0x7c8c90,
      x,
      -0.12,
      z,
      1.51,
      0.26,
      0.97,
      0,
      0.32 * Math.sin(i * 8),
    )
    for (const side of [-1, 1]) {
      add(
        stone,
        pick(rocks),
        0x607979,
        x + side * 1.46,
        -0.08,
        z,
        random() * 0.51 + 0.27,
        0.18,
        0.51,
        0,
        random(),
      )
    }
  }
  // Small terraces hold the upper springs to either side.
  for (const [x, y] of [
    [-8.6, 5.15],
    [9.2, 4.41],
  ]) {
    add(lights, new T.CircleGeometry(1, 24), 0x65e1ea, x, y, -6.94, 1.73, 2.19, 1, -Math.PI / 2)
  }

  const ring = new T.TorusGeometry(1, 0.023, 6, 54)
  const star = new T.OctahedronGeometry(1)
  const pearl = new T.SphereGeometry(1, 9, 7)
  const gold = 0xe2ac57
  // The broken lunar arc is visible from a distance and encloses a
  // smaller rising moon reflected in the spring below.
  const crescent = new T.Shape()
  crescent.moveTo(-2.86, 1.53)
  crescent.bezierCurveTo(-4.03, -0.24, -2.87, -3.84, 0, -3.84)
  crescent.bezierCurveTo(2.87, -3.84, 4.03, -0.24, 2.86, 1.53)
  crescent.bezierCurveTo(3.27, -2.87, -3.27, -2.87, -2.86, 1.53)
  const carving = new T.ExtrudeGeometry(crescent, {
    depth: 0.46,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 2,
    curveSegments: 14,
  })
  add(jewels, carving, gold, 0, 12.04, -13.1, 1)
  add(lights, ring, 0xffda83, 0, 12.25, -12.85, 3.53, 3.53, 1)
  add(lights, pearl, 0xc6fff6, 0, 12.36, -12.6, 1.06)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    add(
      jewels,
      star,
      gold,
      3.58 * Math.sin(a),
      12.25 + 3.58 * Math.cos(a),
      -12.87,
      0.095,
      i % 4 ? 0.26 : 0.68,
      0.12,
      0,
      0,
      -a,
    )
  }
  // Water lilies collect in eddies along both banks.
  const pad = new T.CircleGeometry(1, 15, 0.36, tau - 0.5)
  for (let i = 0; i < (low ? 31 : 49); i++) {
    const s = i % 2 ? 1 : -1
    const x = s * (3 + random() * 6),
      z = random() * 6.16 - 2.8
    const r = 0.2 + 0.51 * random()
    add(stone, pad, 0x388d67, x, 0.086, z, r, r, 1, -Math.PI / 2, random() * tau)
    if (i % 3) continue
    for (let j = 0; j < 7; j++) {
      const a = (j * tau) / 7
      add(
        lights,
        star,
        0xffb8e7,
        x + 0.14 * Math.sin(a),
        0.18,
        z + 0.14 * Math.cos(a),
        0.054,
        0.17,
        0.074,
        0.86,
        a,
      )
    }
    add(lights, pearl, 0xffd271, x, 0.21, z, 0.079)
  }

  // A second moon reflected in the wall of the hidden vault.
  add(jewels, carving, 0xd69261, 0, 2.89, -15.84, 0.54)
  add(lights, ring, 0x87e5ff, 0, 2.89, -15.76, 1.86, 1.86, 1)
  add(lights, ring, 0x80adc8, 0, 2.89, -15.75, 2.11, 2.11, 1)
  add(lights, pearl, 0x93fff6, 0, 3.06, -15.57, 0.45)
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    add(
      lights,
      star,
      0xf6cf84,
      1.98 * Math.sin(a),
      2.89 + 1.98 * Math.cos(a),
      -15.66,
      0.05,
      i % 4 ? 0.09 : 0.34,
      0.073,
      0,
      0,
      -a,
    )
  }
  const disc = new T.CylinderGeometry(1, 1, 0.18, 48)
  add(stone, disc, 0x2e525e, 0, 0.076, -12.37, 3.61, 1, 3.61)
  for (const r of [1.55, 2.79, 3.2]) {
    add(jewels, ring, gold, 0, 0.167, -12.37, r, r, 0.7, Math.PI / 2)
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    add(
      lights,
      star,
      0x99eaf0,
      2.21 * Math.sin(a),
      0.178,
      -12.37 + 2.21 * Math.cos(a),
      0.11,
      0.017,
      i % 2 ? 0.28 : 0.49,
      0,
      a,
    )
  }
  const halos = new T.BufferGeometry()
  halos.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 12.36, -11.44, 0, 3.06, -15.03], 3),
  )
  group.add(
    new T.Points(
      halos,
      new T.PointsMaterial({
        map: texture,
        color: 0xb0ffff,
        size: 6.4,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  )
  const flow = currents()
  const cascades = watercourse(group, texture, low, time, twilight, flow)
  const plants = undergrowth(group, texture, low, time, crowns, { add, stone, lights, solid })
  const mint = moonMintGarden(group, low, time, twilight, { add, stone, rocks })
  for (const [parts, mat] of [
    [stone, basalt(flow)],
    [
      jewels,
      new T.MeshStandardMaterial({
        roughness: 0.34,
        metalness: 0.41,
        vertexColors: true,
        emissive: 0x392108,
      }),
    ],
    [lights, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })],
  ]) {
    const mesh = new T.Mesh(assembleStatic(parts), mat)
    mesh.castShadow = mesh.receiveShadow = parts !== lights
    group.add(mesh)
  }
  return {
    solids,
    lintels,
    update(t, dusk = 0, camera = group.position, active = true) {
      mint(camera)
      if (!active) return
      time.value = t
      twilight.value = dusk
      cascades(t)
      plants(t)
    },
  }
}
