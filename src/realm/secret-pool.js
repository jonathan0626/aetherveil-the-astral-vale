import * as T from 'three'
import { ease, prng, surface } from './valley.js'

const x = -380,
  z = -148
const { cos, sin, PI } = Math
const tau = 2 * PI
const waterRadius = 3.66

// A small patch builder keeps the fish, including its fins and markings,
// in a single indexed draw. Normals are shared around closed sections.
function patches() {
  const vertices = [],
    colors = [],
    indices = []
  const tint = new T.Color()
  function vertex(x, y, z, color, light = 1) {
    vertices.push(x, y, z)
    tint.set(color).multiplyScalar(light)
    colors.push(tint.r, tint.g, tint.b)
  }
  function patch(rows, cols, sample, closed = false) {
    const width = closed ? cols : cols + 1
    for (let i = 0; i <= rows; i++) {
      const start = vertices.length / 3
      for (let j = 0; j < width; j++) {
        sample(i / rows, j / cols)
        if (i === rows || j === cols) continue
        const a = start + j,
          b = start + ((j + 1) % width)
        indices.push(a, a + width, b, b, a + width, b + width)
      }
    }
  }
  function geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  function oval(x, y, z, w, h, d, color, n = 8) {
    patch(
      n / 2,
      n,
      (u, v) => {
        const k = sin(PI * u)
        vertex(x + w * k * cos(v * tau), y + h * cos(PI * u), z + d * k * sin(v * tau), color)
      },
      true,
    )
  }
  return { vertex, patch, geometry, oval }
}

function koi(low, moon) {
  const { vertex, patch, geometry, oval } = patches()
  const cream = 0xfff3d7,
    ink = 0x13223f,
    gilt = 0xffcc72,
    accent = moon ? 0x1867b4 : 0xff6128,
    silk = moon ? 0x71f6fe : 0xffb24b
  // Forehead, gill, belly, peduncle. The nose points down local +Z.
  const profile = new T.CatmullRomCurve3([
    new T.Vector3(0.01, 0.01, 0.56),
    new T.Vector3(0.136, 0.113, 0.424),
    new T.Vector3(0.171, 0.172, 0.265),
    new T.Vector3(0.155, 0.178, 0.048),
    new T.Vector3(0.082, 0.11, -0.237),
    new T.Vector3(0.028, 0.048, -0.46),
    new T.Vector3(0.004, 0.008, -0.5),
  ])
  patch(
    low ? 20 : 32,
    low ? 12 : 20,
    (u, v) => {
      const { x: w, y: h, z } = profile.getPoint(u)
      const a = v * tau
      const mask = sin(u * 17 + 0.78 * cos(a * 3)) + 0.36 * sin(a * 5 + u * 19)
      const pigment = sin(a) > -0.33 && mask > 0.1 ? accent : cream
      vertex(w * cos(a), h * sin(a) - 0.034 * u, z, pigment, 0.96 + 0.22 * sin(a))
    },
    true,
  )
  for (const s of [-1, 1]) {
    oval(s * 0.134, 0.04, 0.397, 0.034, 0.037, 0.037, gilt)
    oval(s * 0.147, 0.045, 0.407, 0.028, 0.029, 0.029, ink)
    oval(s * 0.163, 0.056, 0.423, 0.01, 0.01, 0.01, cream, 6)
    // Paired pectoral fans, little ventral fins and long split veiltail.
    for (const k of [1, 0.55]) {
      patch(low ? 4 : 7, 8, (u, v) => {
        const r = u * (0.85 + 0.15 * sin(PI * v))
        vertex(
          s * k * (0.127 + r * (0.12 + 0.245 * v)),
          -0.04 - 0.085 * sin(u * PI) + 0.045 * r * v,
          (k === 1 ? 0.186 : -0.162) - k * r * (0.48 - 0.29 * v),
          u === 1 ? cream : silk,
          0.95 + 0.24 * cos(v * 8 * PI),
        )
      })
    }
    patch(low ? 6 : 10, 10, (u, v) => {
      const r = u * (0.54 + 0.46 * sin(v * 2.1))
      vertex(
        0.032 * r * sin(PI * v),
        -0.032 + s * (0.036 * v + r * (0.026 + 0.177 * v)),
        -0.418 - r * (s === 1 ? 0.56 : 0.49),
        u === 1 ? cream : u < 0.4 ? accent : silk,
        1.03 + 0.25 * cos(v * 10 * PI),
      )
    })
  }
  patch(10, 3, (u, v) => {
    vertex(
      0,
      0.147 - u * 0.107 + sin(PI * u) * (0.036 + 0.116 * v),
      0.19 - 0.47 * u - v * 0.17,
      v === 1 ? cream : silk,
    )
  })
  const g = geometry()
  // Two quadrature poses give a travelling lateral wave without rewriting
  // a vertex buffer each frame. The shoulders hold steady as the tail sweeps.
  const p = g.attributes.position
  g.morphTargetsRelative = true
  g.morphAttributes.position = [0, PI / 2].map((offset) => {
    const delta = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i),
        amplitude = 1 - ease(-1, 0.4, z),
        fin = ease(0.17, 0.4, Math.abs(p.getX(i)))
      delta.setXYZ(i, 0.29 * amplitude * sin(4 * z + offset), 0.093 * fin * cos(offset), 0)
    }
    return delta
  })
  g.computeBoundingSphere()
  const model = new T.Mesh(
    g,
    new T.MeshPhongMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      shininess: 65,
      emissive: moon ? 0x154c67 : 0x6b320f,
    }),
  )
  model.name = moon ? 'Moon koi' : 'Sun koi'
  return model
}

function garden(low) {
  const { vertex, patch, geometry, oval } = patches()
  const rand = prng(592)
  for (let i = 0; i < 44; i++) {
    const a = (i * tau) / 44,
      r = 3.62 + rand() * 0.18
    const h = 0.123 + 0.18 * rand()
    oval(
      r * cos(a),
      -0.04,
      r * sin(a),
      0.34 + rand() * 0.16,
      h,
      0.34 + rand() * 0.13,
      [0x466377, 0x3b6970, 0x517485, 0x254855][i % 4],
      low ? 6 : 8,
    )
  }
  // Cut a wedge in each pad. Two crowns of curved petals fold round the heart.
  for (const a of [0.38, 0.82, 2.56, 3.44, 4.11, 4.45, 5.2]) {
    const r = 2.46 + rand() * 0.37,
      x = r * cos(a),
      z = r * sin(a)
    patch(3, low ? 16 : 28, (u, v) => {
      const lobe = cos(v * 7 * tau)
      const f = u * (0.97 + 0.031 * lobe)
      vertex(
        x + 0.56 * f * cos(a + v * 6),
        0.014 + (0.047 + 0.013 * lobe) * u * u,
        z + 0.51 * f * sin(a + v * 6),
        u < 1 ? 0x196c63 : 0x57a378,
        0.96 - 0.28 * lobe,
      )
    })
    oval(x + 0.307, 0.056, z + 0.094, 0.039, 0.034, 0.039, 0xadefe3, 6)
    if (a === 0.82 || a === 4.45) continue
    for (let j = 0; j < 13; j++) {
      const inner = j >= 8
      const angle = a + (inner ? ((j - 8) * tau) / 5 : (j * tau) / 8)
      patch(low ? 4 : 6, 4, (u, v) => {
        const d = 0.029 + u * (inner ? 0.163 : 0.34),
          w = sin(PI * u) * (v - 0.5) * 0.21
        vertex(
          x + d * cos(angle) - w * sin(angle),
          0.048 +
            (inner ? 0.31 : 0.13) * u * u +
            0.08 * u +
            0.033 * (1 - sin(v * PI)) * sin(u * PI),
          z + d * sin(angle) + w * cos(angle),
          u < 0.3 ? 0x922f7d : u < 0.8 ? 0xff91c7 : 0xffecf4,
        )
      })
    }
    oval(x, 0.168, z, 0.09, 0.077, 0.09, 0xffcd5c)
  }
  return new T.Mesh(
    geometry(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  )
}

function water(tide, reflection) {
  const g = new T.CircleGeometry(waterRadius, 64)
  g.rotateX(-PI / 2)
  const material = new T.MeshBasicMaterial()
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tide = tide
    shader.uniforms.reflection = reflection
    shader.fragmentShader =
      'uniform float tide; uniform vec2 reflection;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `vec2 p = vUv * 2. - 1.;
      float r = length(p);
      float swell = sin(15.*p.x + tide) * sin(19.*p.y - tide*.8);
      float glint = sin(52.*r - tide*2.7 + swell*1.3);
      vec3 lagoon = mix(vec3(.008,.042,.12),vec3(.02,.57,.59),r*r);
      float sun = length(p-reflection);
      float moon = length(p+reflection);
      diffuseColor.rgb = lagoon*(.83+.17*swell) + vec3(.28,1.,1.) *
        (smoothstep(.91,1.,glint)*(.08+.05*swell) + .8*smoothstep(.91,.996,r));
      diffuseColor.rgb += vec3(1.,.46,.08)*.014/(.014+sun*sun) +
         vec3(.12,.78,1.)*.014/(.014+moon*moon);`,
      )
  }
  material.defines = { USE_UV: '' }
  return new T.Mesh(g, material)
}

export function secretPool(scene, low) {
  const root = new T.Group()
  root.name = 'Twin tides'
  root.position.set(x, surface(x, z) + 0.064, z)
  root.visible = false
  scene.add(root)
  const tide = { value: 0 },
    reflection = { value: new T.Vector2() }
  const fish = [koi(low, false), koi(low, true)]
  root.add(water(tide, reflection), garden(low), ...fish)
  function update(time, player) {
    const d2 = (player.x - x) ** 2 + (player.z - z) ** 2 + (player.y - root.position.y) ** 2
    root.visible = d2 < 96 ** 2
    if (!root.visible) return
    tide.value = time
    if (d2 >= 40 ** 2) {
      fish[0].visible = fish[1].visible = false
      reflection.value.set(5, 5)
      return
    }
    const wake = 1 - ease(3, 10, Math.sqrt(d2))
    for (let i = 0; i < fish.length; i++) {
      const k = fish[i]
      k.visible = true
      const a = time * 0.95 + PI * i
      const r = 1.49 + 0.26 * sin(a * 2)
      const y = 0.034 + 0.053 * sin(3 * a) + wake * (1.48 + 0.68 * sin(2 * a))
      k.position.set(r * sin(a), y, r * cos(a))
      if (i === 0) reflection.value.set(k.position.x / waterRadius, -k.position.z / waterRadius)
      const slope = 0.159 * cos(3 * a) + wake * 1.36 * cos(2 * a)
      k.rotation.set(
        -Math.atan2(slope, r),
        a + PI / 2 - Math.atan2(0.52 * cos(2 * a), r),
        -0.22 * wake,
        'YXZ',
      )
      k.morphTargetInfluences[0] = cos(time * 5.8 + i)
      k.morphTargetInfluences[1] = sin(time * 5.8 + i)
    }
  }
  return { update }
}
