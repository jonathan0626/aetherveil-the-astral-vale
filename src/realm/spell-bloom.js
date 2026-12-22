import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { ease, surface } from './valley.js'

const tau = 2 * Math.PI
const { sin, cos } = Math
const tints = [0x68f5ff, 0xfeb6f1, 0xbcacff, 0xffce6c, 0xff7fba].map((c) => new T.Color(c))

// One folded, tapered blade forms both the leaves and two whorls of petals.
function lily(low) {
  const pieces = []
  const pose = new T.Object3D()
  function put(g, color, y, yaw = 0, pitch = 0, scale = 1) {
    pose.position.set(0, y, 0)
    pose.rotation.set(pitch, yaw, 0, 'YXZ')
    pose.scale.setScalar(scale)
    pose.updateMatrix()
    pieces.push({ g, color: new T.Color(color), matrix: pose.matrix.clone() })
  }
  const blade = new T.BufferGeometry()
  blade.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 0, 0, -0.077, 0.021, 0.128, 0, -0.01, 0.157, 0.077, 0.021, 0.128, -0.068, 0.072, 0.25, 0,
        0.056, 0.28, 0.068, 0.072, 0.25, 0, 0.073, 0.346,
      ],
      3,
    ),
  )
  blade.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 3, 3, 5, 6, 4, 7, 5, 5, 7, 6])
  blade.computeVertexNormals()
  put(new T.CylinderGeometry(0.014, 0.021, 0.94, 5, 1, true), 0x3e9269, 0.4)
  for (let i = 0; i < 5; i++)
    put(
      blade,
      i % 2 ? 0x4cb488 : 0x4a9886,
      0.14 + i * 0.106,
      i * 2.4,
      -0.56 - i * 0.09,
      1.11 - i * 0.08,
    )
  for (let i = 0; i < 7; i++) {
    put(blade, i % 2 ? 0xffffff : 0xe5cdff, 0.85, (i * tau) / 7, -0.12 + 0.12 * sin(i * 4))
    if (!low) put(blade, 0xfff1d7, 0.86, ((i + 0.5) * tau) / 7, -0.67, 0.67)
  }
  put(new T.IcosahedronGeometry(0.083), 0xffda82, 0.92)
  const mesh = new T.InstancedMesh(
    assembleStatic(pieces),
    new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    }),
    low ? 76 : 132,
  )
  mesh.material.onBeforeCompile = (shader) => {
    // Preserve green stems across the colour variants, then blend each
    // petal from a warm core to the hue of its glowing tips.
    shader.vertexShader = shader.vertexShader.replace(
      '#include <color_vertex>',
      `
      #include <color_vertex>
      if(position.y<.84 || color.g>color.r*1.5) {
        vColor.rgb=color.rgb*mix(.48,1.,smoothstep(.12,.81,position.y));
      } else {
        float edge=smoothstep(.07,.32,length(position.xz));
        vColor.rgb=mix(vec3(.96,.50,.22),vColor.rgb,.46+.54*edge);
        vColor.rgb*=.64+.53*edge;
      }
    `,
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      outgoingLight += diffuseColor.rgb * .56;
      #include <opaque_fragment>
    `,
    )
  }
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.visible = false
  return mesh
}

export function plantPatch(e, low, random) {
  const n = low ? 38 : 66
  const offset = random() * tau
  const platform = e.y - surface(e.x, e.z) > 0.2
  // A sunflower spiral distributes stems without colliding in the centre.
  e.stems = Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996 + offset
    const r = Math.sqrt(0.8 + (18.4 * (i + random())) / n)
    const x = e.x + r * sin(a),
      z = e.z - r * cos(a)
    const y = platform ? e.y : surface(x, z)
    return {
      x,
      y,
      z,
      a,
      size: 0.52 + random() * 0.83,
      start: r * 0.14 + random() * 0.28,
      tint: tints[Math.floor(random() * tints.length)],
    }
  })
}

export function garden(scene, low, glint, vertex) {
  const mesh = lily(low)
  mesh.name = 'Starlilies'
  scene.add(mesh)
  const pose = new T.Object3D()
  function wings(e, time, grow) {
    for (let i = 0; i < (low ? 4 : 8); i++) {
      const a = e.age * (0.59 + 0.08 * i) + i * 2.4
      const x = e.x + sin(a) * (2.8 + 0.42 * sin(i * 17)),
        z = e.z + cos(a * 1.13) * (2.94 + 0.35 * cos(i * 13))
      const y = e.y + 1.28 + 0.48 * sin(2 * a) + 0.24 * cos(3.6 * a)
      const s = 0.17 * grow,
        flap = 0.51 + 0.86 * sin(time * (21 + i) + i)
      const tint = tints[(i + 2) % tints.length]
      glint(x, y, z, tint, 1.5 * grow)
      for (const side of [-1, 1]) {
        // Tilt both wings about the butterfly's moving body axis.
        const wing = (span, chord, light) => {
          const u = side * s * span * cos(flap),
            v = s * chord
          vertex(
            x + sin(a) * u + cos(a) * v,
            y + s * span * sin(flap),
            z + cos(a) * u - sin(a) * v,
            tint,
            light * grow,
          )
        }
        wing(0, 0, 0.3)
        wing(1, 0.82, 3)
        wing(0.93, -0.13, 1.5)
        wing(0, 0, 0.3)
        wing(0.82, -0.08, 2)
        wing(0.58, -0.74, 3.3)
      }
    }
  }
  function draw(e, time) {
    const fade = 1 - ease(15.3, 18, e.age)
    for (const { x, y, z, a, size, start, tint } of e.stems) {
      const grow = ease(start, start + 0.67, e.age) * fade
      if (grow < 0.001) continue
      const bend = 0.19 * sin(a) + 0.084 * sin(2 * time + a)
      pose.position.set(x, y, z)
      pose.scale.set(size * grow, size * Math.sqrt(grow), size * grow)
      pose.rotation.set(bend, a, 0.14 * sin(a * 2 + time), 'YXZ')
      pose.updateMatrix()
      mesh.setMatrixAt(mesh.count, pose.matrix)
      mesh.setColorAt(mesh.count++, tint)
      const t = e.age * 1.3 + a
      glint(
        x + 0.22 * sin(t),
        y + size * grow + 0.47 + 0.41 * cos(t),
        z + 0.28 * cos(a + t),
        tint,
        grow * (1.05 + 0.94 * sin(3 * t)),
      )
    }
    wings(e, time, ease(0.3, 1.4, e.age) * fade)
  }
  return {
    begin() {
      mesh.count = 0
    },
    draw,
    finish() {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    },
  }
}
