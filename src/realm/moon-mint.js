import * as T from 'three'
import { mintBed } from './mint-site.js'

const { sin, cos, PI } = Math
const tau = PI * 2

// The stepping stones run north along x = 0. Keep the tallest patch on
// Fennel's west ledge and leave the view through the curtain unobstructed.
const beds = [
  [mintBed.x, mintBed.z, 1, 7],
  [3.62, 5.92, 0.71, 3],
  [4.17, -1.18, 0.62, 3],
  [-4.86, -2.17, 0.53, 2],
]

// One indexed draw for the entire herb garden. UVs distinguish stems
// (v = -1), folded leaves (v = 0..1) and the throat of each flower (v = 2).
function blossoms(low) {
  const xyz = [],
    uv = [],
    colors = [],
    faces = []
  const tint = new T.Color()
  function vertex(x, y, z, color, u, v) {
    tint.setHex(color)
    colors.push(tint.r, tint.g, tint.b)
    uv.push(u, v)
    xyz.push(x, y, z)
    return xyz.length / 3 - 1
  }

  // The leaves emerge in opposite pairs, each pair a quarter turn above
  // the previous one. The central ridge arches while the teeth curl up.
  function leaf(x, y, z, a, length, lift, n) {
    const dx = cos(a) * length,
      dz = sin(a) * length
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const arch = sin(t * PI)
      const w = (0.015 + 0.31 * arch ** 0.74) * (i % 2 ? 1 : 0.76)
      const bend = 0.09 * t * t
      for (const side of [-1, 0, 1]) {
        const v = w * side + bend
        const h = lift * t + arch * (side ? 0.29 : 0.22)
        const hue = t === 1 ? 0xcefff8 : side ? (i % 2 ? 0x44d7b3 : 0x178876) : 0x095357
        const k = vertex(x + dx * t - dz * v, y + length * h, z + dz * t + dx * v, hue, side, t)
        if (i && side > -1) faces.push(k - 4, k - 3, k, k - 4, k, k - 1)
      }
    }
  }

  // A short cupped corolla with a pale, scalloped lip. Stagger the whorls
  // up a tapering spire, packing the buds more tightly towards the tip.
  function flower(x, y, z, a, r, opening, n) {
    const dx = cos(a) * r,
      dz = sin(a) * r
    const k = vertex(x + dx * 0.36, y + r * 0.17, z + dz * 0.36, 0x743bb7, 0, 2)
    for (let i = 0; i < n; i++) {
      const b = (tau * i) / n
      const fold = i % (n / 4) === 0
      const lobe = fold ? 0.45 : 0.65 + 0.06 * cos(3 * a + b)
      const v = lobe * cos(b),
        h = lobe * sin(b)
      const depth = 0.61 + 0.38 * lobe - opening * 0.68 * h
      const hue = fold ? 0x9859d5 : opening > 0.82 ? 0xfbe5ff : h > 0 ? 0xe5b0ff : 0x9b82ec
      vertex(
        x + dx * depth - dz * v,
        y + r * (0.28 + 0.48 * opening + h),
        z + dz * depth + dx * v,
        hue,
        1,
        2,
      )
      faces.push(k, k + 1 + i, k + 1 + ((i + 1) % n))
    }
  }

  function sprig(x, y, z, h, angle, lean, hero) {
    const dx = cos(angle) * h * lean,
      dz = sin(angle) * h * lean
    const detail = hero && !low
    // Square mint stems, gently leaning out from the crown.
    for (const [t, radius, hue] of [
      [0, 0.02, 0x095357],
      [0.34, 0.016, 0x379e81],
      [0.57, 0.014, 0x378776],
      [0.65, 0.046, 0x8056bf],
      [0.96, 0.029, 0xb078dd],
      [1.03, 0.004, 0xffedff],
    ]) {
      const r = h * radius
      const bend = sin((t * PI) / 2)
      for (let j = 0; j < 4; j++) {
        const a = (j * PI) / 2 + angle
        const k = vertex(
          x + dx * bend + cos(a) * r,
          y + h * t,
          z + dz * bend + sin(a) * r,
          hue,
          t,
          -1,
        )
        const next = j === 3 ? k - 3 : k + 1
        if (t) faces.push(k - 4, k, next, k - 4, next, next - 4)
      }
    }
    for (let i = low && !hero ? 1 : 0; i < 4; i++) {
      const t = 0.09 + 0.148 * i
      const bend = sin((t * PI) / 2)
      for (const side of [0, PI]) {
        leaf(
          x + dx * bend,
          y + h * t,
          z + dz * bend,
          angle + side + 1.51 * i,
          h * (0.37 - 0.054 * i),
          0.03 + i * 0.16,
          detail ? 12 : 8,
        )
      }
    }
    // Give the foreground flowers a rounded silhouette even on low.
    const layers = detail ? 7 : hero ? 6 : 5
    for (let i = 0; i < layers; i++) {
      const f = i / (layers - 1)
      const t = 0.63 + 0.37 * f * (1.18 - 0.18 * f)
      const bend = sin((t * PI) / 2)
      for (let j = 0; j < 5; j++) {
        const a = angle + i * 0.69 + (tau * j) / 5
        flower(
          x + dx * bend,
          y + h * (t + 0.009 * sin(3 * a)),
          z + dz * bend,
          a,
          h * (0.116 - 0.056 * f + 0.009 * cos(7 * a)),
          f,
          low && !hero ? 8 : 12,
        )
      }
    }
  }
  for (const [x, z, size, count] of beds) {
    const stems = low ? Math.max(2, Math.round(count * 0.7)) : count
    for (let i = 0; i < stems; i++) {
      const a = 2.4 * i + z
      const d = size * 0.41 * Math.sqrt(i / count)
      const h = size * (1.28 - 0.55 * Math.sqrt(i / count) + 0.11 * sin(5 * i))
      sprig(x + d * cos(a), 0.2, z + d * sin(a), h, a, i ? 0.32 : 0.07, size === 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

export function moonMintGarden(group, low, time, twilight, { add, stone, rocks }) {
  // Thin shelves rise just above the pool (y = 0.066), sharing the basalt
  // batch and keeping the same passable height as the other small stones.
  for (const [x, z, s] of beds) {
    add(stone, rocks[0], 0x536777, x, -0.06, z, 0.92 * s, 0.23, 0.76 * s, 0, z)
    add(stone, rocks[1], 0x466f6b, x, 0.1, z, 0.69 * s, 0.15, 0.61 * s, 0, -z)
    if (s === 1) {
      add(stone, rocks[2], 0x487d5c, x, 0.18, z, 0.49, 0.12, 0.44, 0, -1)
      add(stone, rocks[3], 0x668288, x - 0.58, 0, z + 0.49, 0.34, 0.19, 0.31, 0, 0.7)
      add(stone, rocks[2], 0x8b939d, x - 0.35, 0, z + 0.66, 0.12, 0.15, 0.21)
    }
  }
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.mintTime = time
    shader.uniforms.mintDusk = twilight
    shader.vertexShader =
      'varying vec2 blade; uniform float mintTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        blade=uv;
        transformed.x+=.027*position.y*position.y*sin(1.4*mintTime+position.z);
      `,
      )
    shader.fragmentShader =
      'varying vec2 blade; uniform float mintDusk;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        if (blade.y>1.5) {
          outgoingLight+=diffuseColor.rgb*(.45+.76*mintDusk);
          outgoingLight+=vec3(1.,.65,.19)*(1.-smoothstep(.08,.26,blade.x));
        } else if(blade.y<0.) {
          outgoingLight+=diffuseColor.rgb*smoothstep(.57,.68,blade.x)*(.25+.6*mintDusk);
        } else {
          float u=abs(blade.x);
          float rib=blade.y*5.-u*.72;
          float detail=1.-smoothstep(.06,.42,fwidth(rib));
          float veins=(1.-smoothstep(.0,.075,abs(fract(rib+.5)-.5)))*detail;
          float midrib=1.-smoothstep(.012,.07,u);
          outgoingLight+=diffuseColor.rgb*.29+vec3(.18,.61,.46)*(.34*midrib+.2*veins);
          outgoingLight+=vec3(.35,.69,.77)*smoothstep(.82,1.,blade.y);
        }
        #include <opaque_fragment>
      `,
      )
  }
  const garden = new T.Mesh(blossoms(low), mat)
  garden.name = 'Moon mint'
  garden.visible = false
  group.add(garden)
  return (camera) => {
    garden.visible = group.position.distanceToSquared(camera) < (garden.visible ? 63 : 56) ** 2
  }
}
