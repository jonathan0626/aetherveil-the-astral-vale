import * as T from 'three'
import { heightAt, prng, seals } from './valley.js'

const tau = 2 * Math.PI
const { sin, cos } = Math

// Each animal is modelled facing local -Z, with the wing roots on either
// side of its breast. Colours are linear to allow luminous scales at dusk.
function model() {
  const points = [],
    colors = [],
    wings = []
  function facet(a, b, c, tint, power = 1, wing = 1) {
    const color = new T.Color(tint).multiplyScalar(power)
    for (const v of [a, b, c]) {
      points.push(...v)
      colors.push(color.r, color.g, color.b)
      wings.push(wing)
    }
  }
  function body(rings) {
    let previous
    for (const [z, y, r, color] of rings) {
      const ring = Array.from({ length: 6 }, (_, i) => [
        r * sin((i * tau) / 6),
        y + r * cos((i * tau) / 6),
        z,
      ])
      if (previous)
        for (let i = 0; i < 6; i++) {
          const next = (i + 1) % 6,
            value = 0.7 + 0.24 * cos(((i + 0.5) * tau) / 6)
          facet(previous[i], previous[next], ring[i], color, value, 0)
          facet(ring[i], previous[next], ring[next], color, value, 0)
        }
      previous = ring
    }
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setAttribute('wing', new T.Float32BufferAttribute(wings, 1))
    return g
  }
  return { facet, body, finish }
}

function tern() {
  const { facet, body, finish } = model()
  body([
    [-0.55, 0.044, 0],
    [-0.39, 0.05, 0.047, 0xffac5e],
    [-0.34, 0.059, 0.067, 0x26364b],
    [-0.22, 0.022, 0.074, 0x99b7cd],
    [-0.065, 0.008, 0.104, 0xffebd3],
    [0.29, 0, 0.046, 0xb9d3ed],
    [0.46, 0, 0, 0x7287ab],
  ])
  for (const s of [-1, 1]) {
    let last
    for (const [x, y, front, back, shade] of [
      [0.063, 0.027, -0.21, 0.2],
      [0.32, 0.088, -0.24, 0.146, 0xe4edf8],
      [0.52, 0.078, -0.26, 0.106, 0xc3d6ea],
      [0.68, 0.055, -0.195, 0.11, 0x91aed0],
      [0.89, 0.02, -0.065, 0.14, 0x475880],
      [1.13, 0.08, 0.16, 0.16, 0x303c5a],
    ]) {
      const edge = [s * x, y, front],
        ridge = [s * x, y + 0.074 * (back - front), (2 * front + back) / 3],
        tip = [s * x, y, back]
      if (last) {
        const [a, b, c] = last
        facet(a, b, edge, shade)
        facet(edge, b, ridge, shade, 0.96)
        facet(b, c, ridge, shade, 0.77)
        facet(ridge, c, tip, shade, 0.8)
      }
      last = [edge, ridge, tip]
    }
    // Long pointed primaries and a forked tail preserve the silhouette in a glide.
    facet([s * 0.56, 0.075, 0.036], [s * 0.94, 0.048, 0.22], [s * 0.8, 0.04, 0.046], 0x536787)
    facet([s * 0.4, 0.078, 0.048], [s * 0.64, 0.06, 0.159], [s * 0.61, 0.067, 0.031], 0x829abe)
    facet([0, 0.015, 0.24], [s * 0.178, 0.01, 0.67], [0, 0.03, 0.44], 0xcddff5, 1, 0)
    facet([0, 0.015, 0.24], [s * 0.178, 0.01, 0.67], [s * 0.085, 0.01, 0.32], 0x758ab0, 1, 0)
  }
  return finish()
}

function butterfly() {
  const { facet, body, finish } = model()
  body([
    [-0.35, 0.015, 0],
    [-0.29, 0.025, 0.063, 0xffeda8],
    [-0.03, 0, 0.071, 0xcbbffc],
    [0.55, 0, 0, 0x704165],
  ])
  for (const s of [-1, 1]) {
    const root = [s * 0.054, 0, -0.061]
    const edge = [
      [0.42, -0.52],
      [0.83, -0.76],
      [1, -0.735],
      [1.02, -0.5],
      [0.94, -0.17],
      [0.75, 0.1],
      [0.81, 0.33],
      [0.71, 0.56],
      [0.53, 0.64],
      [0.43, 0.9],
      [0.34, 0.57],
      [0.16, 0.37],
    ]
    for (let k = 1; k < edge.length; k++) {
      const [x, z] = edge[k - 1],
        [u, v] = edge[k]
      const a = [s * x, 0, z],
        b = [s * u, 0, v]
      // Keep a fine dark vein between cells of the four iridescent wings.
      const p = [s * (x * 0.79 + u * 0.055), 0.012, z * 0.79 + v * 0.055]
      const q = [s * (u * 0.79 + x * 0.055), 0.012, v * 0.79 + z * 0.055]
      facet(root, a, p, 0x514099)
      facet(root, p, q, k < 6 ? 0x8cf6ff : 0xb593ff, 2.3)
      facet(root, q, b, 0x514099)
      facet(a, p, q, 0x514099)
      facet(a, b, q, k % 2 ? 0xfff3c2 : 0x514099, k % 2 ? 3 : 1)
    }
  }
  return finish()
}

// One instanced draw per species. A second joint bends the outer primaries
// behind the shoulder beat. No per-frame geometry allocation or skeletons.
function flight(scene, geometry, capacity, name) {
  const beat = new T.InstancedBufferAttribute(new Float32Array(2 * capacity), 2)
  geometry.setAttribute('beat', beat.setUsage(T.DynamicDrawUsage))
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 beat; attribute float wing;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      if(wing>.5) {
        vec2 v=vec2(abs(position.x),position.y);
        if(v.x>.52) {
          vec2 a=vec2(cos(beat.y),sin(beat.y));
          v=mat2(a.x,a.y,-a.y,a.x)*(v-vec2(.52,.078))+vec2(.52,.078);
        }
        vec2 b=vec2(cos(beat.x),sin(beat.x));
        v=mat2(b.x,b.y,-b.y,b.x)*(v-vec2(.052,0.));
        transformed.xy=vec2(sign(position.x)*(v.x+.052),v.y);
      }
    `,
      )
  }
  const mesh = new T.InstancedMesh(geometry, material, capacity)
  mesh.name = name
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  const pose = new T.Object3D()
  return {
    pose,
    begin() {
      mesh.count = 0
    },
    put(color, a, b) {
      pose.updateMatrix()
      const i = mesh.count++
      mesh.setMatrixAt(i, pose.matrix)
      mesh.setColorAt(i, color)
      beat.setXY(i, a, b)
    },
    finish() {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) return
      beat.needsUpdate = mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    },
  }
}

function birds(scene, low, random) {
  const flock = []
  // A group on the high thermals over the court and two smaller flocks
  // skimming opposite shores, clear of the road.
  function gather(count, x, y, z, rx, rz, rate, phase, color, scale) {
    for (let i = 0; i < count; i++) {
      const drift = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 2.05
      flock.push({
        x,
        y: y + drift * 0.57,
        z,
        rx: rx + drift,
        rz: rz + drift,
        rate,
        phase: phase - i * 0.119,
        color: new T.Color(color),
        s: scale * (0.83 + random() * 0.27),
        seed: random() * tau,
      })
    }
  }
  gather(low ? 5 : 7, 0, 56, -98, 51, 44, 0.206, 0.6, 0x4f5477, 1.35)
  gather(low ? 3 : 4, -29, 7, -2, 15, 29, -0.41, 0.32, 0xfff4cf, 1)
  gather(low ? 2 : 3, 29, 10, 2, 17, 27, 0.36, 3.6, 0xbad8ff, 0.94)
  const group = flight(scene, tern(), flock.length, 'Court swifts and lake terns')
  const { pose } = group
  return (t) => {
    group.begin()
    for (const { x, y, z, rx, rz, rate, phase, color, s, seed } of flock) {
      const a = t * rate + phase
      const dx = -rx * rate * sin(a),
        dz = rz * rate * cos(a)
      const flap = seed + t * (13.7 + 0.48 * seed)
      const force = T.MathUtils.smoothstep(sin(seed + 1.82 * t), -0.47, 0.52)
      const lift = t * 0.76 + seed
      pose.position.set(
        x + rx * cos(a),
        y + 1.85 * sin(lift) - 0.08 * force * cos(flap),
        z + rz * sin(a),
      )
      pose.rotation.set(
        Math.atan2(1.4 * cos(lift), Math.hypot(dx, dz)),
        Math.atan2(-dx, -dz),
        -0.23 * Math.sign(rate) + 0.09 * sin(2 * a + seed),
        'YXZ',
      )
      pose.scale.setScalar(s)
      group.put(color, 0.057 + 0.48 * force * sin(flap), 0.02 - 0.32 * force * cos(flap))
    }
    group.finish()
  }
}

function butterflies(scene, low, random) {
  const roosts = []
  function release(x, z) {
    const y = heightAt(x, z)
    if (y > 0.5)
      roosts.push({
        x,
        y,
        z,
        seed: random() * tau,
        s: 0.116 + 0.062 * random(),
        color: new T.Color(random() < 0.58 ? 0xafffff : 0xffb4ff),
      })
  }
  for (const s of [-1, 1]) {
    release(s * 6.7, 68.2)
    release(s * 8.3, 61)
    if (!low) release(s * 8.6, 75)
    release(s * 11, 90)
  }
  for (const site of seals.slice(1)) {
    for (let i = 0; i < (low ? 4 : 7); i++) {
      const a = random() * tau
      release(site.x + cos(a) * 10, site.z + sin(a) * 10)
    }
  }
  const group = flight(scene, butterfly(), roosts.length, 'Twilight glasswings')
  const { pose } = group
  return (t, eye) => {
    group.begin()
    for (const { x, y, z, seed, s, color } of roosts) {
      const distance = Math.hypot(x - eye.x, y - eye.y, z - eye.z)
      if (distance > 32) continue
      const a = t * (0.7 + 0.079 * seed) + seed
      const lift = sin(t * 2.07 + seed)
      pose.position.set(
        x + 1.5 * cos(a),
        y + 1 + 0.43 * lift + 0.22 * sin(a * 3.2),
        z + 1.18 * sin(1.6 * a),
      )
      pose.rotation.set(
        0.25 + 0.23 * lift,
        Math.atan2(1.5 * sin(a), -1.89 * cos(1.6 * a)),
        0.29 * cos(a * 2.5),
        'YXZ',
      )
      pose.scale.setScalar(s * (1 - T.MathUtils.smoothstep(distance, 19, 32)))
      group.put(color, 0.47 + 0.75 * sin(t * (24 + seed) + seed + 0.45 * lift), 0.08 * lift)
    }
    group.finish()
  }
}

export function createFauna(scene, low = false) {
  const random = prng(29203)
  const circling = birds(scene, low, random)
  const fluttering = butterflies(scene, low, random)
  return (time, eye) => {
    circling(time)
    fluttering(time, eye)
  }
}
