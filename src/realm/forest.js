import * as T from 'three'
import {
  barkPlate,
  blossomPlate,
  crownPlate,
  firPlate,
  glowPlate,
  meadowPlate,
} from './forest-paint.js'
import { broadleaf, conifer, tussock } from './forest-shapes.js'
import { prng as generator } from './valley.js'

const tau = 2 * Math.PI
const up = new T.Vector3(0, 1, 0)
const spring = [0x92bb67, 0x589e78, 0x679166, 0x708949, 0x99a554]
const blossoms = [0xf099d8, 0xc9aaff, 0x9fe9ea, 0xffb897]
const evergreen = [0x479487, 0x558665, 0x507872, 0x437d71, 0x75aa86]

export function foliage(map, time, glow, range = 0) {
  const m = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.23,
    side: T.DoubleSide,
    vertexColors: true,
  })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.treeTime = time
    shader.uniforms.lightThrough = { value: glow }
    shader.uniforms.meadowRange = { value: range }
    shader.vertexShader =
      'uniform float treeTime, meadowRange;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec3 branch = (instanceMatrix * vec4(position, 1.)).xyz;
        float wave = dot(branch.xz,vec2(.38,.29)) + treeTime * 1.54;
        transformed.xz += vec2(.055,.022) * uv.y * uv.y *
          (sin(wave) + .42 * sin(wave * 2.81 + branch.y));
        if (meadowRange > 0.) {
          float d = distance(cameraPosition, instanceMatrix[3].xyz);
          transformed *= 1. - smoothstep(meadowRange * .57, meadowRange, d);
        }
      `,
      )
    // Shade a spray as one volume. The back of a thin leaf admits light
    // from above too, even when the actual card happens to face the ground.
    shader.fragmentShader =
      'uniform float lightThrough;\n' +
      shader.fragmentShader
        // Recover the leaf colour lost to transparent pixels in lower mip levels.
        .replace(
          '#include <alphatest_fragment>',
          '#include <alphatest_fragment>\n diffuseColor.rgb /= max(.24, diffuseColor.a);',
        )
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\n normal *= faceDirection;',
        )
        .replace(
          '#include <opaque_fragment>',
          `
        outgoingLight += lightThrough * diffuseColor.rgb;
        #include <opaque_fragment>
      `,
        )
  }
  return m
}

function instances(scene, geometry, material, capacity, name, shadow = true) {
  const mesh = new T.InstancedMesh(geometry, material, capacity)
  mesh.name = name
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count = 0
  scene.add(mesh)
  return mesh
}

function refresh(batch) {
  if (!batch.count) return
  batch.instanceMatrix.needsUpdate = true
  if (batch.instanceColor) batch.instanceColor.needsUpdate = true
  batch.computeBoundingSphere()
}

// The water pass reflects its camera in y = 0. A reflected sphere in the
// regular frustum is equivalent and also covers trees outside the view
// that are only seen in the lake. Leave the first shadow bake uncropped.
function visibility() {
  const frustum = new T.Frustum()
  const projection = new T.Matrix4()
  const bounds = new T.Sphere()
  let first = true
  function begin(camera) {
    if (!camera.isCamera) return false
    if (first) {
      first = false
      return false
    }
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection)
    return true
  }
  function visible(tree) {
    // Include leaning tips, wind and a metre of slack before a limb enters.
    bounds.center.set(tree.x, tree.y + tree.s * 7.5, tree.z)
    bounds.radius = tree.s * 13 + 1
    if (frustum.intersectsSphere(bounds)) return true
    bounds.center.y = -bounds.center.y
    return frustum.intersectsSphere(bounds)
  }
  return { begin, visible }
}

function treeSet(scene, shape, palette, size, name) {
  const wood = instances(scene, shape.wood, palette.wood, size, name + ' · bark')
  const leaves = instances(scene, shape.leaves, palette.crown, size, name + ' · canopy')
  return {
    clear() {
      wood.count = leaves.count = 0
    },
    add(tree) {
      wood.setMatrixAt(wood.count++, tree.matrix)
      leaves.setColorAt(leaves.count, tree.color)
      leaves.setMatrixAt(leaves.count++, tree.matrix)
    },
    upload() {
      refresh(wood)
      refresh(leaves)
    },
  }
}

function lanternBugs(scene, trees, low) {
  const random = generator(12847)
  const seed = []
  for (const tree of trees) {
    if (!tree.magic) continue
    for (let i = 0; i < (low ? 7 : 17); i++) {
      const a = random() * tau
      const r = (0.3 + random()) * tree.s * 4
      seed.push(tree.x + Math.cos(a) * r, tree.y + random() * 5.8 + 0.8, tree.z + Math.sin(a) * r)
    }
  }
  const g = new T.BufferGeometry()
  const p = new T.Float32BufferAttribute(seed, 3)
  g.setAttribute('position', p)
  const m = new T.PointsMaterial({
    size: 0.46,
    color: 0xffdf90,
    map: glowPlate(),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  scene.add(new T.Points(g, m))
  return (t) => {
    for (let i = 0; i < seed.length; i += 3) {
      p.array[i] = seed[i] + 0.55 * Math.cos(t * 0.86 + i)
      p.array[i + 1] = seed[i + 1] + 0.46 * Math.sin(t * 1.13 + i * 0.4)
    }
    p.needsUpdate = true
  }
}

// Only cells close enough to reveal individual flowers have to exist.
// A cell's own seed keeps positions unchanged across revisits.
function meadow(scene, low, heightAt, isClear, time) {
  const random = generator(1019)
  const edge = 12,
    reach = low ? 3 : 4
  const count = low ? 54 : 90
  const cap = (2 * reach + 1) ** 2 * count
  const blade = tussock()
  const grass = instances(
    scene,
    blade,
    foliage(meadowPlate(random, false), time, 0.06, edge * reach),
    cap,
    'Grass',
    false,
  )
  const flowers = instances(
    scene,
    blade,
    foliage(meadowPlate(random, true), time, 0.24, edge * reach),
    cap,
    'Bluebells',
    false,
  )
  const dummy = new T.Object3D()
  let tiles = new Map(),
    last = null
  function grow(ix, iz) {
    const rand = generator(Math.imul(ix, 456889) ^ Math.imul(iz, 1295353) ^ 4136)
    const items = []
    for (let i = 0; i < count; i++) {
      const x = (ix + rand()) * edge,
        z = (iz + rand()) * edge
      if (x * x + z * z > 242 * 242 || isClear(x, z, 0.17)) continue
      const y = heightAt(x, z)
      if (y < 0.5) continue
      const lane = Math.abs(x) < 10 && z > 48 && z < 105
      const swath = Math.sin(x * 1.22 - z * 0.37) + Math.sin(z * 0.71)
      const flowering = swath + rand() * 1.3 > (lane ? 0.85 : 1.81)
      const size = (flowering ? 0.91 : 0.69) * (0.69 + 0.87 * rand())
      dummy.position.set(x, y - 0.095, z)
      dummy.rotation.y = tau * rand()
      dummy.scale.set(1.42, size, 1.42)
      dummy.updateMatrix()
      items.push({ matrix: dummy.matrix.clone(), flowering })
    }
    return items
  }
  return (x, z) => {
    const cx = Math.floor(x / edge),
      cz = Math.floor(z / edge)
    const key = cx + ':' + cz
    if (key === last) return
    last = key
    const next = new Map()
    grass.count = flowers.count = 0
    for (let i = cx - reach; i <= cx + reach; i++) {
      for (let j = cz - reach; j <= cz + reach; j++) {
        const id = i + ':' + j
        const clump = tiles.get(id) || grow(i, j)
        for (const plant of clump) {
          const mesh = plant.flowering ? flowers : grass
          mesh.setMatrixAt(mesh.count++, plant.matrix)
        }
        next.set(id, clump)
      }
    }
    tiles = next
    refresh(grass)
    refresh(flowers)
  }
}

export function createForest(scene, { heightAt, isClear, low }) {
  const time = { value: 0 }
  const random = generator(8821)
  const trees = [],
    solids = []
  function plant(x, z, pine, s, hue, magic) {
    const y = heightAt(x, z)
    if (y < 0.53) return
    const matrix = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromAxisAngle(up, tau * random()),
      new T.Vector3(s, s * (0.92 + 0.2 * random()), s),
    )
    const color = new T.Color(hue).multiplyScalar(magic ? 1.47 : 1.05)
    trees.push({ x, y, z, pine, magic, s, color, matrix })
    solids.push({ x, z, r: s * (pine ? 0.41 : 0.72), top: y + s * (pine ? 15.8 : 9.7) })
  }

  plant(-10.9, 65, false, 1.18, 0xffa9df, true)
  plant(11.8, 64, false, 1.41, 0xb9a1ff, true)
  plant(14.1, 87, false, 1.23, 0x9de6db, true)
  plant(-13.8, 82, false, 1.41, 0xdca9ff, true)
  const pick = (set) => set[Math.floor(random() * set.length)]
  const budget = low ? 286 : 416
  for (let i = 0; i < 5500 && trees.length < budget; i++) {
    const x = (random() - 0.5) * 474,
      z = (random() - 0.5) * 474
    const ridge = Math.sin(0.066 * x + 0.041 * z) + Math.cos(z * 0.102)
    if (x * x + z * z > 238 * 238 || ridge < -1.15 || isClear(x, z, 3.6)) continue
    if (Math.abs(x) < 21 && z > 46 && z < 107) continue
    if (trees.some((t) => (x - t.x) ** 2 + (z - t.z) ** 2 < 60)) continue
    const pine = ridge + random() > 0.48
    const magic = !pine && random() < 0.34
    const s = 0.67 + random() * (pine ? 0.82 : 0.59)
    plant(x, z, pine, s, pick(pine ? evergreen : magic ? blossoms : spring), magic)
  }

  const wood = new T.MeshLambertMaterial({ map: barkPlate(random), vertexColors: true })
  const groups = [broadleaf, conifer].map((build, i) => {
    const make = i ? firPlate : crownPlate
    const crown = foliage(make(random, low), time, i ? 0.09 : 0.194)
    return [false, true].map((detail) => {
      const shape = build(generator(247), detail)
      if (shape.flowers) {
        const cascade = foliage(blossomPlate(generator(17)), time, 0.39)
        const clusters = instances(scene, shape.flowers, cascade, trees.length, 'Wisteria', false)
        for (const tree of trees) {
          if (!tree.magic) continue
          clusters.setColorAt(clusters.count, tree.color)
          clusters.setMatrixAt(clusters.count++, tree.matrix)
        }
        refresh(clusters)
      }
      return treeSet(scene, shape, { wood, crown }, trees.length, i ? 'Silver fir' : 'Wishing tree')
    })
  })
  const bugs = lanternBugs(scene, trees, low)
  const beds = meadow(scene, low, heightAt, isClear, time)
  const view = visibility()
  const reach = low ? 43 : 68
  function update(t, eye = { x: 0, y: 7, z: 78 }) {
    time.value = t
    bugs(t)
    const p = eye.position || eye
    beds(p.x, p.z)
    const cull = view.begin(eye)
    let changed = false
    for (const tree of trees) {
      const d = (tree.x - p.x) ** 2 + (tree.z - p.z) ** 2 + (tree.y - p.y) ** 2
      // Separate entry and exit distances avoid repeated LOD swaps at rest.
      tree.near = d < (tree.near ? reach + 6 : reach) ** 2
      const layer = cull && !view.visible(tree) ? -1 : +tree.near
      if (layer !== tree.layer) {
        tree.layer = layer
        changed = true
      }
    }
    if (!changed) return
    for (const layer of groups) for (const batch of layer) batch.clear()
    for (const tree of trees) {
      if (tree.layer !== -1) groups[+tree.pine][tree.layer].add(tree)
    }
    for (const layer of groups) for (const batch of layer) batch.upload()
  }
  update(0)
  return { update, solids }
}
