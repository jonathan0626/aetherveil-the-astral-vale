import * as T from 'three'
import { coreRadius } from './valley-screen.js'
import {
  barkPlate,
  blossomPlate,
  crownPlate,
  firPlate,
  glowPlate,
  meadowPlate,
} from './forest-paint.js'
import { broadleaf, conifer, tussock } from './forest-shapes.js'
import { terrainFocus } from './frame-budget.js'
import { cloudRoad, fenRoad, moonsailRoad, orchardRoad, postRoad, prismRoad, skylineTrails, winterPass } from './high-road.js'
import {
  prng as generator,
  skyline,
  surface,
  radius,
  pathDistance,
  snowCover,
  orchardCover,
  moonCover,
  moonsail,
  aqueduct, cloudloom, silkFord,
} from './valley.js'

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
        #ifdef USE_INSTANCING_COLOR
          // Snow settles on the outer sprays, leaving dark layered boughs
          // beside the trunk. Both LODs reuse the conifer draw and texture.
          vec2 root=-instanceMatrix[3].xz;
          if (root.x>220. && root.y>254.) {
            float snow=smoothstep(724.,933.,length(root))
              *smoothstep(220.,412.,root.x)*smoothstep(254.,449.,root.y);
            float dust=uv.y*(.36+.64*smoothstep(1.,11.,position.y));
            vColor.rgb=mix(vColor.rgb,vColor.rgb*vec3(.48,.75,.87)+vec3(.95,1.07,1.21)*dust,snow);
          }
        #endif
        float wave = dot(branch.xz,vec2(.38,.29)) + treeTime * 1.54;
        transformed.xz += vec2(.055,.022) * uv.y * uv.y *
          (sin(wave) + .42 * sin(wave * 2.81 + branch.y));
        if (meadowRange > 0.) {
          #ifdef USE_COLOR
          // Cold moonflowers in the same two grass and flower draws.
          if (instanceMatrix[3].z < -923.) {
            float moon=smoothstep(923.,1092.,-instanceMatrix[3].z)
              *(1.-smoothstep(255.,435.,abs(instanceMatrix[3].x-120.)));
            vColor.rgb *= mix(vec3(1.),vec3(.31,.95,1.61),moon);
          }
          #endif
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

function upload(buffer, count) {
  buffer.clearUpdateRanges()
  buffer.addUpdateRange(0, count * buffer.itemSize)
  buffer.needsUpdate = true
}

function refresh(batch, measure = true) {
  batch.visible = batch.count > 0
  if (!batch.count) return
  upload(batch.instanceMatrix, batch.count)
  if (batch.instanceColor) upload(batch.instanceColor, batch.count)
  if (measure) batch.computeBoundingSphere()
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
  function visible(tree, screen) {
    // Include leaning tips, wind and a metre of slack before a limb enters.
    bounds.center.set(tree.x, tree.y + tree.s * 7.5, tree.z)
    bounds.radius = tree.s * 13 + 1
    if (screen > 0 && bounds.center.y + bounds.radius < screen &&
        Math.max(Math.abs(tree.x), Math.abs(tree.z)) + bounds.radius <= coreRadius) return false
    return eitherPass(bounds)
  }
  const mirror = new T.Sphere()
  function eitherPass(sphere) {
    if (frustum.intersectsSphere(sphere)) return true
    mirror.copy(sphere)
    mirror.center.y *= -1
    return frustum.intersectsSphere(mirror)
  }
  return { begin, visible, eitherPass }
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

// Each visible stand centre lies in the eye's cell or one of its eight
// neighbours, even at the larger exit range. Count the heaviest such
// neighbourhood once instead of reserving the entire valley for each LOD.
function standCapacity(copses, size) {
  const stride = 2 * Math.ceil(radius / size) + 3
  const loads = new Map()
  let peak = 0
  for (const { x, z, members } of copses) {
    const cell = Math.floor(x / size) * stride + Math.floor(z / size)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const key = cell + i * stride + j
        const count = (loads.get(key) ?? 0) + members.length
        loads.set(key, count)
        peak = Math.max(peak, count)
      }
  }
  return peak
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
  const clock = { value: 0 }
  m.onBeforeCompile = (shader) => {
    shader.uniforms.bugTime = clock
    shader.vertexShader =
      'uniform float bugTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float id=float(gl_VertexID)*3.;
      transformed.xy+=vec2(.55*cos(bugTime*.86+id), .46*sin(bugTime*1.13+id*.4));
    `,
      )
  }
  g.computeBoundingSphere()
  g.boundingSphere.radius += 0.8
  scene.add(new T.Points(g, m))
  return (t) => {
    clock.value = t
  }
}

// Keep seeded meadow cells in packed matrix buffers. Tiles crossing the
// frustum are copied in batches; a turn never needs to resample the ground.
function meadow(scene, low, heightAt, isClear, time, bedAt) {
  const soil = { y: 0, dx: 0, dz: 0 }
  const random = generator(1019)
  const edge = 12,
    reach = low ? 3 : 4
  // Retained tiles can be on the far side of the valley after fast travel.
  const stride = 2 * (Math.ceil(radius / edge) + reach) + 1
  const count = low ? 54 : 90
  const cap = (2 * reach + 1) ** 2 * count
  const blade = tussock()
  const batches = [false, true].map((flowers) => {
    const material = foliage(
      meadowPlate(random, flowers),
      time,
      flowers ? 0.24 : 0.06,
      edge * reach,
    )
    const mesh = instances(scene, blade, material, cap, flowers ? 'Bluebells' : 'Grass', false)
    mesh.boundingSphere = new T.Sphere()
    return mesh
  })
  const dummy = new T.Object3D()
  const cache = new Map()
  const tiles = []
  let lastX, lastZ

  function grow(ix, iz) {
    const rand = generator(Math.imul(ix, 456889) ^ Math.imul(iz, 1295353) ^ 4136)
    const high = (ix + 0.5) ** 2 + (iz + 0.5) ** 2 > (250 / edge) ** 2
    // Sample fewer tufts on bare highland rock, at the same reach. Keep
    // each cached cell strictly local to the current observer.
    const density = high ? Math.floor(count * 0.58) : count
    const matrices = new Float32Array(density * 16)
    let front = 0,
      back = matrices.length,
      base = Infinity,
      top = -Infinity
    for (let i = 0; i < density; i++) {
      const x = (ix + rand()) * edge,
        z = (iz + rand()) * edge
      // Moonflowers flank the southern approach, leaving the meridian,
      // landing pad and all of Luma's work stations clear.
      const dx = Math.abs(x - moonsail.x), dz = z - moonsail.z
      const verges = dz > 24 && dz < 49 && dx > 3.7 && dx < 13 + 0.4 * (dz - 24)
      const garden = verges || (z > 35 && z < 64 && Math.abs(x - 982) > 3 && Math.abs(x - 982) < 17)
      if (x * x + z * z > (radius - 27) ** 2 || (!garden && isClear(x, z, 0.17))) continue
      const y = bedAt ? bedAt(x, z, soil).y : heightAt(x, z)
      const moon = moonCover(x, z) > 0.5
      const timberline = moon ? 108 : z < -740 ? 82 : 65
      if (x < -220 && z < -254 && snowCover(x, z, Math.hypot(x, z)) > 0.55) continue
      const grade = soil.dx * soil.dx + soil.dz * soil.dz
      if (y < 0.5 || grade > (high ? 0.26 : 0.52) || (high && y > timberline)) continue
      const lane = Math.abs(x) < 10 && z > 48 && z < 105
      const swath = Math.sin(x * 1.22 - z * 0.37) + Math.sin(z * 0.71)
      const flowering = swath + rand() * 1.3 > (lane || verges ? 0.85 : moon ? 1.28 : 1.81)
      const size = (flowering ? 0.91 : 0.69) * (0.69 + 0.87 * rand())
      dummy.position.set(x, y - 0.095, z)
      // Align the base of each card with the slope but let the tips
      // grow upright. Shearing only the two horizontal axes preserves yaw.
      dummy.rotation.y = tau * rand()
      dummy.scale.set(1.42, size, 1.42)
      dummy.updateMatrix()
      const m = dummy.matrix.elements
      m[1] = m[0] * soil.dx + m[2] * soil.dz
      m[9] = m[8] * soil.dx + m[10] * soil.dz
      if (flowering) back -= 16
      dummy.matrix.toArray(matrices, flowering ? back : front)
      if (!flowering) front += 16
      base = Math.min(y, base)
      top = Math.max(y, top)
    }
    if (top < base) return null
    const center = new T.Vector3((ix + 0.5) * edge, (base + top) * 0.5, (iz + 0.5) * edge)
    const tileRadius = Math.hypot(edge * 0.70711, (top - base) * 0.5) + 1.6
    const bounds = new T.Sphere(center, tileRadius)
    return {
      bounds,
      arrays: [matrices.subarray(0, front), matrices.subarray(back)],
      visible: false,
    }
  }
  return (eye, clip) => {
    const cx = Math.floor(eye.x / edge),
      cz = Math.floor(eye.z / edge)
    let dirty = cx !== lastX || cz !== lastZ
    if (dirty) {
      lastX = cx
      lastZ = cz
      tiles.length = 0
      for (let i = cx - reach; i <= cx + reach; i++)
        for (let j = cz - reach; j <= cz + reach; j++) {
          const key = i * stride + j
          let tile = cache.get(key)
          if (tile === undefined) tile = grow(i, j)
          else cache.delete(key)
          cache.set(key, tile)
          if (tile) tiles.push(tile)
        }
      // Retain a short trail so returning over a cell boundary costs no allocations.
      while (cache.size > 2 * (2 * reach + 1) ** 2) cache.delete(cache.keys().next().value)
    }
    for (const tile of tiles) {
      const { bounds } = tile
      const visible =
        bounds.center.distanceToSquared(eye) < (edge * reach + bounds.radius) ** 2 &&
        (!clip || clip(bounds))
      if (tile.visible !== visible) {
        tile.visible = visible
        dirty = true
      }
    }
    if (!dirty) return
    for (let k = 0; k < 2; k++) {
      const mesh = batches[k]
      mesh.count = 0
      mesh.boundingSphere.makeEmpty()
      for (const tile of tiles) {
        if (!tile.visible || !tile.arrays[k].length) continue
        mesh.instanceMatrix.array.set(tile.arrays[k], mesh.count * 16)
        mesh.count += tile.arrays[k].length / 16
        mesh.boundingSphere.union(tile.bounds)
      }
      refresh(mesh, false)
    }
  }
}

// A bilinear 2x2 depth footprint softens the edge on near leaf cards
// while avoiding the 16-read kernel on each overlapping layer. If the
// renderer changes its filter branches, keep the default shadow shader.
const leafShadows = T.ShaderChunk.shadowmap_pars_fragment.replace(
  /#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)[\s\S]*?#elif defined\( SHADOWMAP_TYPE_VSM \)/,
  `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
    vec2 pos = shadowCoord.xy * shadowMapSize - .5;
    vec2 texel = 1. / shadowMapSize;
    vec2 base = (floor(pos) + .5) * texel;
    vec2 f = fract(pos);
    shadow = mix(
      mix(texture2DCompare(shadowMap,base,shadowCoord.z),
          texture2DCompare(shadowMap,base+vec2(texel.x,0.),shadowCoord.z),f.x),
      mix(texture2DCompare(shadowMap,base+vec2(0.,texel.y),shadowCoord.z),
          texture2DCompare(shadowMap,base+texel,shadowCoord.z),f.x),
      f.y);
  #elif defined( SHADOWMAP_TYPE_VSM )`,
)

// Trim only the tree fragments between the chase camera and its subject.
// Reciprocal clip w gives view depth for both perspective cameras. Leave
// the shadow pass, grass and distant canopies intact.
function clearance(material, gap, low = false) {
  const prepare = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + (low ? '-canopy-mobile' : '-canopy')
  material.onBeforeCompile = (shader, renderer) => {
    prepare.call(material, shader, renderer)
    shader.uniforms.canopyGap = gap
    if (low)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <shadowmap_pars_fragment>',
        leafShadows,
      )
    shader.fragmentShader =
      'uniform float canopyGap;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
       if ((canopyGap + .85) * gl_FragCoord.w > 1.0) {
         float reveal = smoothstep(0., .85, 1. / gl_FragCoord.w - canopyGap);
         float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584))));
         if (grain >= reveal) discard;
       }`,
      )
  }
  return material
}

// A birch's horizontal lenticels use the same bark plate turned sideways.
// Tint existing vertices instead of allocating another instance buffer.
function bark(map) {
  const material = new T.MeshLambertMaterial({ map, vertexColors: true })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
       vec2 base=instanceMatrix[3].xz;
       if(base.y < -923. && abs(base.x-120.) < 435.) {
         float silver=smoothstep(923.,1092.,-base.y)*(1.-smoothstep(255.,435.,abs(base.x-120.)));
         vColor.rgb*=mix(vec3(1.),vec3(2.38,5.1,8.1),silver);
         if(silver>.5) vMapUv=vMapUv.yx*vec2(.76,1.35);
       }`,
    )
  }
  return material
}

export function createForest(scene, { heightAt, isClear, low, bedAt }) {
  const time = { value: 0 }
  const random = generator(8821)
  const trees = [],
    solids = []
  function plant(x, z, pine, s, hue, magic, collection = trees) {
    const y = heightAt(x, z)
    if (y < 0.53) return
    const matrix = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromAxisAngle(up, tau * random()),
      new T.Vector3(s, s * (0.92 + 0.2 * random()), s),
    )
    const color = new T.Color(hue).multiplyScalar(magic ? 1.47 : 1.05)
    collection.push({ x, y, z, pine, magic, s, color, matrix })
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

  // Small stands in the lee of the ridge. Both presets use the same
  // locations and trunk colliders. Never place trees on the circuit.
  const ridgeRandom = generator(44631)
  for (let i = 0; i < 66; i++) {
    const theta = (tau * (i + ridgeRandom())) / 66
    const dist = 342 + ridgeRandom() * 97
    for (let j = 0; j < 6; j++) {
      const x = dist * Math.cos(theta) + ridgeRandom() * 29 - 14
      const z = dist * Math.sin(theta) + ridgeRandom() * 29 - 14
      if (isClear(x, z, 6) || x * x + z * z > 444 ** 2 || pathDistance(x, z) > 47) continue
      const y = surface(x, z)
      if (y > 65 || Math.hypot(surface(x + 1, z) - y, surface(x, z + 1) - y) > 0.6) continue
      if (trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 6 ** 2)) continue
      plant(x, z, true, 0.59 + ridgeRandom() * 0.45, evergreen[i % evergreen.length], false)
      trees.at(-1).alpine = true
    }
  }
  // Distinct belts give the long approaches a readable colour rhythm. Each
  // stand uses the existing forest batches and can disappear as one unit.
  const copses = []
  const petal = [0xb572a3, 0xd898ac, 0x705a89, 0xaa7cbb]
  const copper = [0xd79746, 0xb55837, 0xe9be53, 0xb87733]
  const silver = [0x88abc4, 0x88b5ac, 0xb5c8bf, 0x559eac]
  const fern = [0x267971, 0x509355, 0x497e4b, 0x779073]
  const randomStand = generator(96514)
  for (let i = 0; i < 105; i++) {
    const bearing = ((i + randomStand()) * tau) / 105
    const reach = i % 3 === 0 ? 268 + randomStand() * 65 : 438 + randomStand() * 84
    const a = Math.cos(bearing) * reach,
      b = Math.sin(bearing) * reach
    const palette = b < -282 ? silver : a > 247 || b > 361 ? copper : fern
    const members = []
    for (let j = 0; j < 8; j++) {
      const x = a + (randomStand() - 0.5) * 45,
        z = b + (randomStand() - 0.5) * 38
      if (x * x + z * z < 251 ** 2 || isClear(x, z, 5)) continue
      const y = surface(x, z)
      if (y > 71 || Math.hypot(surface(x + 1, z) - y, surface(x, z + 1) - y) > 0.73) continue
      if (
        members.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 7 ** 2) ||
        trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 7 ** 2)
      )
        continue
      const pine = palette === silver || (palette === fern && j % 3 === 0)
      plant(x, z, pine, 0.54 + 0.52 * randomStand(), palette[(j + i) % 4], false, members)
    }
    if (members.length) copses.push({ x: a, z: b, members, visible: false })
  }
  // Stagger fir groups along the outer valleys without reseeding the
  // original woods. Leave the ridgeline itself open for navigation.
  const larch = [0xeecc82, 0xc1894e, 0x98b9bd, 0x6a7b99]
  const mist = [0x68b7ac, 0x5c8192, 0xa3cada, 0xd4b38a]
  const autumn = [0xdc7434, 0xffc469, 0xa9a74d, 0xae4227]
  const birch = [0x668ec5, 0x9ed2df, 0x849ad1, 0xc7dfed]
  const bay = skyline.find((site) => site.id === 'starbay')
  // Append each new ring after the existing bands.
  const rings = [879, 966, 1084, 1208, 1328, 1464, 1624, 1782, radius]
  for (let i = 0; i < 260 + 120 * rings.length; i++) {
    const outer = i >= 92
    const rim = i >= 260
    const angle = ((i + randomStand()) * tau) / (rim ? 120 : outer ? 168 : 92)
    const range = rim
      ? rings[Math.floor((i - 260) / 120)] - 86 + randomStand() * 33
      : outer
        ? 628 + randomStand() * 134
        : 535 + randomStand() * 88
    const a = range * Math.cos(angle),
      b = range * Math.sin(angle)
    const frost = snowCover(a, b, range) > 0.42
    const harvest = orchardCover(a, b, range) > 0.47
    const moon = moonCover(a, b) > 0.5
    const color = frost
      ? silver
      : rim && b > 838 && Math.abs(a - 58) < 275
        ? petal
        : rim && a > 746 && Math.abs(b - 32) < 275
          ? copper
          : rim && a < -480 && b > 330
            ? mist
            : rim && b < -740
              ? larch
              : outer && a < -585
                ? petal
                : outer && b > 380
                  ? fern
                  : a > 340
                    ? copper
                    : b < -161
                      ? silver
                      : fern
    const members = []
    for (let j = 0; j < (rim ? 5 : 7); j++) {
      const x = a + (randomStand() - 0.5) * 36,
        z = b + (randomStand() - 0.5) * 34
      // Leave the whale's silhouette clear from the landing.
      if (Math.abs(x - bay.x) < 23 && z < bay.z && z > bay.z - 95) continue
      if (isClear(x, z, 6) || members.some((t) => (x - t.x) ** 2 + (z - t.z) ** 2 < 6 ** 2))
        continue
      const y = surface(x, z)
      if (z > 880 && Math.abs(x - 58) < 230 && y < 46.18) continue
      if (y > (moon ? 106 : frost ? 93 : rim ? 82 : 73)) continue
      if (Math.hypot(surface(x + 1, z) - y, surface(x, z + 1) - y) > 0.61) continue
      const pine = harvest ? j === 0 : (color !== copper && color !== petal) || j % 3 === 0
      const palette = moon ? birch : harvest ? autumn : color
      plant(x, z, !moon && pine, 0.7 + randomStand() * 0.61, palette[(i + j) % 4], false, members)
    }
    if (members.length) copses.push({ x: a, z: b, members, visible: false })
  }
  // Frame the break in the clouds with silver firs. Short gold crowns
  // follow the switchback from the overlook to the harbour.
  const grove = []
  for (const [dx, dz, scale, tint] of [
    [-32, -34, 0.96, 0x519292],
    [-28, -42, 1.15, 0x82b4b6],
    [-45, -10, 0.74, 0x72acab],
    [-50, -18, 1.08, 0x43848e],
    [-54, -26, 0.81, 0xa3cada],
    [33, -32, 0.83, 0x6aa7af],
    [39, -26, 1.17, 0x44828a],
    [35, -20, 0.68, 0x96c3c4],
    [42, -14, 0.94, 0x6ea3ab],
    [42, 21, 0.84, 0xca9154],
    [33, 29, 0.92, 0xe6c182],
    [28, 35, 0.67, 0xe9ae67],
  ]) {
    const x = bay.x + dx,
      z = bay.z + dz
    if (isClear(x, z, 5) || solids.some((s) => (x - s.x) ** 2 + (z - s.z) ** 2 < 6 ** 2)) continue
    plant(x, z, dz < 0, scale, tint, false, grove)
  }
  copses.push({ x: bay.x, z: bay.z, members: grove, visible: false })
  // Copper maples frame the springs without hiding the sun wheel or
  // putting trunks on the approach. Reuse the forest material and LODs.
  const falls = skyline.find((s) => s.id === 'sunfall')
  const maples = []
  for (const [dx, dz, size, tint] of [
    [-14, 2, 1.02, 0xb73517],
    [14, 4, 0.95, 0xff7623],
    [-10, 14, 0.83, 0xffb037],
    [11, 17, 1.06, 0xe74b18],
    [-21, 12, 1.2, 0xfc8924],
    [-13, 23, 0.83, 0xb4461c],
    [16, 15, 0.89, 0xcf5514],
    [9, 26, 0.84, 0xffab2e],
    [21, 7, 1.32, 0xbe4823],
    [-19, 19, 1.19, 0xcb4718],
    [15, -3, 0.73, 0xfc9d42],
  ])
    plant(falls.x + dx, falls.z + dz, false, size, tint, false, maples)
  copses.push({ x: falls.x, z: falls.z, members: maples, visible: false })
  const court = skyline.find((s) => s.id === 'lotusmere')
  const blossom = []
  for (const [dx, dz, size, tint] of [
    [-16, 8, 1.19, 0xd75585],
    [16, 12, 0.97, 0xe7899d],
    [-17, -12, 0.88, 0xe0adc2],
    [19, -18, 1.14, 0xbb446d],
    [-12, 24, 0.81, 0xffc9c2],
    [17, 31, 1.1, 0xdf7198],
    [-26, 32, 1.1, 0x9e3979],
    [-8, -39, 0.92, 0xc36387],
    [15, -41, 0.97, 0xd38ea4],
    [-32, -23, 1.2, 0x956ea0],
  ])
    plant(court.x + dx, court.z + dz, false, size, tint, false, blossom)
  copses.push({ x: court.x, z: court.z, members: blossom, visible: false })
  // Open the sightline across the arrival dial. The garden trees behind the
  // gallery are also visible through the arches from the forecourt.
  const cloister = []
  for (const [dx, dz, size, tint] of [
    [-22, 7, 1.32, 0x448f75], [-27, 4, 1.02, 0x5b9c64], [-21, 17, 0.81, 0xe3a05e],
    [20, 14, 1.14, 0x459569], [31, -3, 1.28, 0x447d59], [26, 22, 0.89, 0xbf7f51],
    [-26, -24, 1.2, 0x569981], [-14, -33, 1.19, 0x98b359], [-3, -32, 1.51, 0x377266],
    [5, -39, 1.12, 0x639e8c], [19, -33, 1.29, 0x338565], [28, -27, 1.44, 0xa88c4a],
    [10, 33, 1.16, 0x519260], [-15, 29, 0.92, 0x638f4b],
  ]) plant(aqueduct.x + dx, aqueduct.z + dz, false, size, tint, false, cloister)
  copses.push({ x: aqueduct.x, z: aqueduct.z, members: cloister, visible: false })
  // Keep the tower axis and the mill apron open. Frame the sails in red sumac.
  for (const site of [silkFord, cloudloom]) {
    const members = []
    const step = site === silkFord ? 0.77 : 1
    for (const [dx, dz, size, tint] of [
      [-19, 7, 1.08, 0xb74f33], [-25, 12, .86, 0xe39547], [-27, -17, 1.36, 0x377469],
      [-19, -29, 1.3, 0xbd6540], [-11, -33, .99, 0xe7a454], [16, -31, 1.37, 0xdf8035],
      [24, -24, 1.4, 0x457964], [22, -6, 1.21, 0xb74f42], [18, 6, 1, 0xd29841],
    ]) plant(site.x + dx * step, site.z + dz * step, false, size, tint, false, members)
    copses.push({ x: site.x, z: site.z, members, visible: false })
  }
  const sumac = generator(15307)
  // Break up each shoulder with small stands on alternating sides of the road.
  // Separate seeds keep the original winter route stable. The post road mixes
  // copper deciduous groves with cool green firs above the wind-cut valley.
  const ice = [0x417991, 0x84abc2, 0x38637d, 0x529596]
  const jade = [0x298f7f, 0x7aa575, 0x5cac94, 0xc4b569]
  const firs = generator(4218)
  const cedars = generator(10604)
  const alders = generator(9174)
  const mapleseed = generator(42641)
  const saplings = generator(52007)
  const laurel = generator(7213)
  const springwood = [0x246961, 0x439e86, 0x739c72, 0x95b866]
  for (const line of skylineTrails) {
    const postal = postRoad(line)
    const basin = fenRoad(line)
    const fruit = orchardRoad(line)
    const moon = moonsailRoad(line)
    const water = prismRoad(line)
    const wind = cloudRoad(line)
    if (!wind && !postal && !basin && !fruit && !moon && !water && !winterPass(line)) continue
    const randomBank = wind ? sumac : water ? laurel : moon ? saplings : fruit ? mapleseed : basin ? alders : postal ? cedars : firs
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1]
      const dx = line[i][0] - a,
        dz = line[i][1] - b
      const step = (i % 2 ? -1 : 1) / Math.hypot(dx, dz)
      const members = []
      for (let j = 0; j < 8; j++) {
        const gap = (j < 5 ? 1 : -1) * (9 + randomBank() * 12) * step
        const t = 0.22 + randomBank() * 0.59
        const x = a + t * dx - gap * dz,
          z = b + t * dz + gap * dx
        if (isClear(x, z, 6)) continue
        const y = surface(x, z)
        if (y > (moon || wind ? 106 : 92)) continue
        if (Math.hypot(surface(x + 1, z) - y, surface(x, z + 1) - y) > 0.65) continue
        if (solids.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < 7 ** 2)) continue
        // A lower, broad canopy takes over as the trail descends into the fen.
        let pine = true, palette = ice
        if (wind) {
          pine = (j + i) % 4 === 0
          palette = pine ? fern : autumn
        } else if (water) {
          pine = z < -399 || (j + i) % 4 === 0
          palette = z < -405 ? ice : springwood
        } else if (moon) {
          pine = z > -1040
          palette = birch
        } else if (fruit) {
          pine = y > 73 && j % 2 === 0
          palette = autumn
        } else if (basin) {
          pine = y > 64
          palette = pine ? mist : jade
        } else if (postal) {
          pine = (j + i) % 3 === 0
          palette = pine ? fern : copper
        }
        plant(x, z, pine, 0.55 + randomBank() * 0.82, palette[(j + i) % 4], false, members)
      }
      if (members.length) copses.push({ x: a + dx / 2, z: b + dz / 2, members, visible: false })
    }
  }
  // Size the instance buffers once. Colliders stay active even for culled stands.
  const range = low ? 164 : 220
  const exitRange = range + 21
  const coreCount = trees.length
  const capacity = coreCount + standCapacity(copses, exitRange)
  const gap = { value: 0.5 }
  const wood = clearance(bark(barkPlate(random)), gap)
  const groups = [broadleaf, conifer].map((build, i) => {
    const make = i ? firPlate : crownPlate
    const crown = clearance(foliage(make(random, low), time, i ? 0.09 : 0.194), gap, low)
    return [false, true].map((detail) => {
      const shape = build(generator(247), detail)
      if (shape.flowers) {
        const cascade = clearance(foliage(blossomPlate(generator(17)), time, 0.39), gap, low)
        const clusters = instances(scene, shape.flowers, cascade, trees.length, 'Wisteria', false)
        for (const tree of trees) {
          if (!tree.magic) continue
          clusters.setColorAt(clusters.count, tree.color)
          clusters.setMatrixAt(clusters.count++, tree.matrix)
        }
        refresh(clusters)
      }
      return treeSet(scene, shape, { wood, crown }, capacity, i ? 'Silver fir' : 'Wishing tree')
    })
  })
  const bugs = lanternBugs(scene, trees, low)
  const beds = meadow(scene, low, heightAt, isClear, time, bedAt)
  const view = visibility()
  const reach = low ? 43 : 68
  const nearby = []
  let anchorX = Infinity,
    anchorZ = Infinity
  function update(t, eye = { x: 0, y: 7, z: 78 }, boom = 0, screen = 0) {
    gap.value = boom + 0.5
    time.value = t
    bugs(t)
    const p = eye.position || eye
    const detail = reach * terrainFocus(eye)
    const cull = view.begin(eye)
    beds(p, cull && view.eitherPass)
    let changed = false
    // A stand beyond the padded radius cannot enter before the next
    // refresh. Include old visible stands once more after a teleport.
    const padding = 32
    if ((anchorX - p.x) ** 2 + (anchorZ - p.z) ** 2 >= padding ** 2) {
      anchorX = p.x
      anchorZ = p.z
      nearby.length = 0
      for (const stand of copses)
        if (stand.visible || (stand.x - p.x) ** 2 + (stand.z - p.z) ** 2 <= (range + padding) ** 2)
          nearby.push(stand)
    }
    for (const stand of nearby) {
      const active =
        (stand.x - p.x) ** 2 + (stand.z - p.z) ** 2 < (stand.visible ? exitRange : range) ** 2
      if (active === stand.visible) continue
      stand.visible = active
      changed = true
    }
    if (changed) {
      trees.length = coreCount
      for (const stand of nearby) if (stand.visible) trees.push(...stand.members)
    }
    for (const tree of trees) {
      const d = (tree.x - p.x) ** 2 + (tree.z - p.z) ** 2 + (tree.y - p.y) ** 2
      // Separate entry and exit distances avoid repeated LOD swaps at rest.
      tree.near = d < (tree.near ? detail + 6 : detail) ** 2
      const layer = (tree.alpine && d > 285 ** 2) || (cull && !view.visible(tree, screen)) ? -1 : +tree.near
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
