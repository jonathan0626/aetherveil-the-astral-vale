import * as T from 'three'
import { behindValleyFog, terrainFocus } from './frame-budget.js'
import { distantGrid } from './terrain-lod.js'
import { batchHorizon } from './horizon.js'
import { lakeVisibility } from './lake-visibility.js'
import { coreRadius, measureEdges, valleyScreen } from './valley-screen.js'
import { Water } from 'three/addons/objects/Water.js'
import {
  terrainSpacing,
  radius,
  districts,
  ridgeSites,
  halls,
  frontiers,
  havens,
  sanctuaries,
  prng,
  heightAt,
  pathDistance,
  noise,
  ease,
  mix,
  isClear,
} from './valley.js'
import { mineral, groundMaterial, peaks } from './terrain-surface.js'

const skirt = -28
const tileSize = 72
const edge = radius + 30
const pigments = {
  cloudloom: 0x55755c,
  aqueduct: 0x396b63,
  moonsail: 0x324f85,
  orchard: 0x70863b,
  mistfen: 0x396e63,
  sunpost: 0x4d7761,
  frostveil: 0x45728d,
  lotusmere: 0x30595a,
  sunfall: 0xb97e3d,
  starbay: 0x2c6477,
  carillon: 0x62668a,
  skyport: 0x396269,
  moonroot: 0x57395e,
  tidebell: 0x30566a,
  skyhouse: 0x525e85,
  glassworks: 0x915442,
  songhall: 0x306455,
  library: 0x585682,
  basin: 0x316560,
  mill: 0xa97939,
  spirefall: 0xc8e6f8,
  canopy: 0x37866c,
  kiln: 0x613944,
  vesper: 0x796599,
  harps: 0xcc8941,
  glasshouse: 0x26767e,
  rookery: 0x904048,
}
const accents = {
  cloudloom: 0xd8954a,
  aqueduct: 0x98bc78,
  moonsail: 0x558baf,
  orchard: 0xd99d46,
  mistfen: 0x9da854,
  sunpost: 0xc2934a,
  frostveil: 0x94bedc,
  lotusmere: 0x749862,
  sunfall: 0x749455,
  starbay: 0x8bc2b8,
  carillon: 0xa69772,
  skyport: 0x77a492,
  moonroot: 0xa9759f,
  tidebell: 0x68a297,
  skyhouse: 0x87a3c1,
  glassworks: 0xc8a353,
  songhall: 0x739c52,
  library: 0x8b97a8,
  basin: 0x56a87c,
  mill: 0x96ad51,
  glasshouse: 0x64bba1,
  rookery: 0xe48f52,
}

// One temporary height per world coordinate, including a one-cell apron.
// Shared edges see the same neighbours even where adjacent LODs differ.
function* elevationGrid(half, step) {
  const stride = 2 * half + 3
  const heights = new Float32Array(stride * stride).fill(skirt)
  for (let row = 0; row < stride; row++) {
    if (row % 16 === 0) yield 0.09 + (0.05 * row) / stride
    const z = (row - half - 1) * step
    for (let col = 0; col < stride; col++) {
      const x = (col - half - 1) * step
      const d2 = x * x + z * z
      if (d2 >= edge * edge) continue
      if (d2 <= (radius + 5) ** 2) {
        heights[row * stride + col] = heightAt(x, z)
        continue
      }
      // The backdrop conceals the skirt. Keep a long apron only where
      // four tiles meet and a coarse corner fan spans up to eight cells.
      const dx = x - Math.round(x / tileSize) * tileSize
      const dz = z - Math.round(z / tileSize) * tileSize
      const limit = edge - 23 * ease(10, 18, Math.hypot(dx, dz))
      if (d2 < limit * limit)
        heights[row * stride + col] = mix(
          heightAt(x, z),
          skirt,
          ease(radius + 5, limit, Math.sqrt(d2)),
        )
    }
  }
  return { heights, stride }
}

// Only rim tiles need custom indices. Omit triangles fully below the
// backdrop, retaining the last sloping triangle at each level of detail.
function trimSkirt({ index, medium, ridge, horizon }, position) {
  const out = new Uint16Array(index.count)
  let end = 0
  const keep = (from, to) => {
    for (let i = from; i < to; i += 3) {
      const a = index.array[i],
        b = index.array[i + 1],
        c = index.array[i + 2]
      if (position.getY(a) !== skirt || position.getY(b) !== skirt || position.getY(c) !== skirt) {
        out[end++] = a
        out[end++] = b
        out[end++] = c
      }
    }
    return end
  }
  const mid = keep(0, medium)
  const distant = keep(medium, ridge)
  const far = keep(ridge, horizon)
  keep(horizon, index.count)
  // A corner fan at the very edge can cost more than the preceding
  // level after trimming. Both share the full border. Keep the cheaper
  // triangulation without changing the contiguous LOD draw ranges.
  if (end - far > far - distant) {
    out.copyWithin(far, distant, far)
    end = far + (far - distant)
  }
  return {
    index: new T.BufferAttribute(out.slice(0, end), 1),
    medium: mid,
    ridge: distant,
    horizon: far,
  }
}

export function terrain(scene, low, texture, pass) {
  // Offline renderers and geometry checks consume the same grid synchronously.
  const build = buildTerrain(scene, low, texture, pass)
  let result
  do {
    result = build.next()
  } while (!result.done)
  return result.value
}

function* buildTerrain(scene, low, texture, pass) {
  const soil = groundMaterial(texture, low)
  const turf = new T.Color(0x31594b),
    sunny = new T.Color(0x94a550)
  const c = new T.Color()
  const size = tileSize,
    n = Math.round(size / terrainSpacing(low))
  // Switch LOD using draw ranges and shared, immutable index buffers.
  const step = size / n
  const fine = new T.PlaneGeometry(size, size, n, n).index.array
  const mediumGrid = distantGrid(n)
  const ridgeGrid = distantGrid(n, 4)
  const shared = {
    index: new T.Uint16BufferAttribute(
      [...fine, ...mediumGrid, ...ridgeGrid, ...distantGrid(n, 8)],
      1,
    ),
    medium: fine.length,
    ridge: fine.length + mediumGrid.length,
    horizon: fine.length + mediumGrid.length + ridgeGrid.length,
  }
  // The skyline uses shared index buffers. Retain the full fan along
  // every edge that borders a higher-detail tile or a trimmed rim.
  const coarse = Array.from({ length: 16 }, (_, i) =>
    i ? new T.Uint16BufferAttribute(distantGrid(n, 8, i), 1) : null,
  )
  const frustum = new T.Frustum(),
    clip = new T.Matrix4()
  let activeView
  function inView(camera, bounds) {
    if (pass.screen > 0 && bounds.max.y < pass.screen &&
        bounds.min.x >= -coreRadius && bounds.max.x <= coreRadius &&
        bounds.min.z >= -coreRadius && bounds.max.z <= coreRadius) return false
    if (activeView !== camera) {
      frustum.setFromProjectionMatrix(
        clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
      activeView = camera
    }
    return frustum.intersectsBox(bounds)
  }
  const extent = Math.ceil(edge / size)
  // Include an empty column in every row so the outermost tiles cannot
  // accidentally acquire neighbours on the opposite side of the world.
  const tileStride = 2 * extent + 1
  const origin = extent * (tileStride + 1)
  const grid = new Array(tileStride * tileStride)
  const cell = (value) => Math.min(extent - 1, Math.max(-extent, Math.floor(value / size)))
  const { heights, stride } = yield* elevationGrid(extent * n, step)
  const biomes = [...frontiers, ...havens, ...sanctuaries, ...districts, ...halls, ...ridgeSites].map(
    ({ x, z, id }) => ({
      x,
      z,
      tint: new T.Color(pigments[id]),
      accent: accents[id] && new T.Color(accents[id]),
    }),
  )
  const pigment = new T.Color()
  for (let a = -extent; a < extent; a++)
    for (let b = -extent; b < extent; b++) {
      if ((b + extent) % 9 === 0) {
        const fraction = (a + extent + (b + extent) / (extent * 2)) / (extent * 2)
        yield 0.14 + 0.06 * fraction
      }
      if (Math.hypot(Math.abs(a + 0.5) - 0.5, Math.abs(b + 0.5) - 0.5) * size >= edge) continue
      const centerX = (a + 0.5) * size,
        centerZ = (b + 0.5) * size
      const local = biomes.filter(
        (site) =>
          Math.abs(centerX - site.x) <= 112 + size / 2 &&
          Math.abs(centerZ - site.z) <= 112 + size / 2,
      )
      const geom = new T.BufferGeometry()
      const count = (n + 1) ** 2
      const position = new T.BufferAttribute(new Float32Array(count * 3), 3)
      // Keep world positions in full precision and derive UVs in the vertex
      // shader. Half colors retain highlights above 1 on snow and crystals.
      const normal = new T.BufferAttribute(
        low ? new Int8Array(count * 3) : new Int16Array(count * 3),
        3,
        true,
      )
      const colors = new T.Float16BufferAttribute(count * 3, 3)
      // Encode distance (0..6m), slope (0..2) and shade (0..1) in three
      // normalized bytes. Ground material unpacks before interpolation.
      const trail = new T.Uint8BufferAttribute(count * 3, 3, true)
      const base = ((b + extent) * n + 1) * stride + (a + extent) * n + 1
      let rim = false
      // Plane rows run west to east. The nearest trail can get at most one metre
      // closer per metre travelled, so skip exact searches outside its 6 m blend.
      let clearTo = -Infinity
      for (let k = 0; k < position.count; k++) {
        const col = k % (n + 1),
          row = Math.floor(k / (n + 1))
        const x = (a * n + col) * step,
          z = (b * n + row) * step
        const h = base + row * stride + col
        const y = heights[h]
        position.setXYZ(k, x, y, z)
        if (!col) clearTo = -Infinity
        if (y === skirt) {
          rim = true
          normal.setXYZ(k, 0, 1, 0)
          trail.setX(k, 1)
          continue
        }
        if (x >= clearTo) {
          const distance = pathDistance(x, z)
          trail.setX(k, Math.min(1, distance / 6))
          clearTo = x + distance - 6
        } else trail.setX(k, 1)
        const dx = (heights[h - 1] - heights[h + 1]) / (2 * step)
        const dz = (heights[h - stride] - heights[h + stride]) / (2 * step)
        const grade = dx * dx + dz * dz
        const inv = 1 / Math.sqrt(1 + grade)
        normal.setXYZ(k, dx * inv, inv, dz * inv)
        trail.setY(k, Math.min(1, 0.45 * Math.sqrt(grade)))
        c.copy(turf)
          .lerp(sunny, 0.44 + 0.48 * noise(x / 12, z / 12))
          .multiplyScalar(1.04 + 0.27 * noise(x * 0.41, z * 0.41) + 0.27 * noise(x / 47, z / 47))
        for (const site of local) {
          const d2 = (x - site.x) ** 2 + (z - site.z) ** 2
          if (d2 > 112 * 112) continue
          const t = (1 - ease(50, 112, Math.sqrt(d2))) * (0.93 + 0.07 * noise(x / 5, z / 5))
          // Emerald fern beds at the glasshouse, copper heather at the roost.
          // The ground fades back to the same turf along the mountain trails.
          const tint = site.accent
            ? pigment.copy(site.tint).lerp(site.accent, ease(-0.44, 0.64, noise(x / 17, z / 17)))
            : site.tint
          c.lerp(tint, t).multiplyScalar(1 + t * 0.32 * noise(x / 9, z / 9))
        }
        colors.setXYZ(k, c.r, c.g, c.b)
      }
      geom.setAttribute('position', position)
      geom.setAttribute('normal', normal)
      geom.setAttribute('trail', trail)
      geom.setAttribute('color', colors)
      const { index, medium, ridge, horizon } = rim ? trimSkirt(shared, position) : shared
      geom.setIndex(index)
      geom.setDrawRange(0, medium)
      geom.computeBoundingBox()
      const tile = { trail, x: centerX, z: centerZ, near: true, ridge: false, far: false }
      if (!rim) {
        tile.geom = geom
        measureEdges(tile, position, n)
      } else tile.horizon = horizon
      grid[origin + a * tileStride + b] = tile
      const chunk = new T.Mesh(geom, soil)
      // Vertices are already in world space. Keep the identity transform
      // even for hidden tiles so scene updates skip both matrix products.
      chunk.matrixAutoUpdate = chunk.matrixWorldAutoUpdate = false
      tile.mesh = chunk
      chunk.receiveShadow = true
      // Let the foreground populate depth before evaluating the layered soil
      // shader. The ridge and skydome are farther back in the same pass.
      chunk.renderOrder = 2
      // The default bounding spheres overestimate long, flat tiles, especially
      // at grazing angles. Test the box in each pass, including water reflections.
      chunk.onBeforeRender = (_, __, camera) => {
        if (!inView(camera, geom.boundingBox)) geom.setDrawRange(0, 0)
        else if (pass.mirror ? tile.shore : tile.near) geom.setDrawRange(0, medium)
        else if (tile.mask) geom.setDrawRange(0, geom.index.count)
        else if (tile.far) geom.setDrawRange(horizon, index.count - horizon)
        else if (tile.ridge) geom.setDrawRange(ridge, horizon - ridge)
        else geom.setDrawRange(medium, ridge - medium)
      }
      scene.add(chunk)
    }
  // The outer districts lie beyond the central shadow camera. Bake soft
  // contact and directional shade into the same world grid on both sides of
  // each tile seam, without another shadow map or per-frame draw.
  function shade(solids) {
    for (const solid of solids) {
      if (solid.bottom !== undefined) continue
      const { x, z, r, top } = solid
      const length = Math.min(24, Math.max(0, top - heightAt(x, z)) * 1.52)
      const spread = r * 1.36 + 1.8
      // Include both copies of a border vertex in the shade pass.
      const east = cell(x + spread + length + step)
      const northCell = cell(z - spread - length * 0.4 - step)
      const south = cell(z + spread + step)
      for (let a = cell(x - spread - step); a <= east; a++)
        for (let b = northCell; b <= south; b++) {
          const tile = grid[origin + a * tileStride + b]
          if (!tile) continue
          const left = tile.x - size / 2,
            north = tile.z - size / 2
          const startX = Math.max(0, Math.floor((x - spread - left) / step))
          const startZ = Math.max(0, Math.floor((z - spread - length * 0.4 - north) / step))
          const endX = Math.min(n, Math.ceil((x + spread + length - left) / step))
          const endZ = Math.min(n, Math.ceil((z + spread - north) / step))
          for (let j = startZ; j <= endZ; j++)
            for (let i = startX; i <= endX; i++) {
              const dx = left + step * i - x,
                dz = north + step * j - z
              const t = Math.max(0, Math.min(length, 0.919 * dx - 0.395 * dz))
              const off = (dx - t * 0.919) ** 2 + (dz + t * 0.395) ** 2
              const amount = (1 - ease(0, spread ** 2, off)) * (0.68 - (0.43 * t) / (length + 0.01))
              const k = j * (n + 1) + i
              if (amount > tile.trail.getZ(k)) tile.trail.setZ(k, amount)
            }
        }
    }
  }
  // Trimmed rim tiles always retain all their edges. Only interior
  // neighbours may agree to draw a shared, lower-resolution fan.
  const interior = (key) => (grid[key]?.geom ? grid[key] : undefined)
  for (let key = 0; key < grid.length; key++) {
    const tile = interior(key)
    if (!tile) continue
    tile.west = interior(key - tileStride)
    tile.east = interior(key + tileStride)
    tile.north = interior(key - 1)
    tile.south = interior(key + 1)
    // At the outer boundary the missing neighbour never requests a
    // coarse seam. Use that tile's own fully distant shape in the arc.
    tile.horizonMask =
      (tile.west ? 1 : 0) | (tile.south ? 2 : 0) | (tile.east ? 4 : 0) | (tile.north ? 8 : 0)
    tile.mask = 0
  }
  function stitch(tile) {
    if (!tile) return
    const mask = tile.far
      ? (tile.west?.far ? 1 : 0) |
        (tile.south?.far ? 2 : 0) |
        (tile.east?.far ? 4 : 0) |
        (tile.north?.far ? 8 : 0)
      : 0
    if (mask !== tile.mask) {
      if (tile.mask === tile.horizonMask || mask === tile.horizonMask)
        tile.pairedChanged?.(mask === tile.horizonMask)
      tile.mask = mask
      tile.geom.setIndex(coarse[mask] ?? shared.index)
    }
  }
  const reach = low ? 96 : 124
  const horizonCut = low ? 248 : 304
  const changed = []
  let west = -extent,
    north = -extent,
    east = extent - 1,
    south = extent - 1
  let lastX, lastZ, lastFocus, lastPressure
  function update(eye, camera, pressure = 0) {
    activeView = null
    if (!eye) return
    // The districts finish baking ground shade before the first camera update.
    if (lastX === undefined) batchHorizon(scene, grid, size, coarse, inView)
    const focus = terrainFocus(camera)
    if (eye.x === lastX && eye.z === lastZ && lastFocus === focus && lastPressure === pressure)
      return
    lastX = eye.x
    lastZ = eye.z
    lastFocus = focus
    lastPressure = pressure
    const nearCut = reach * focus
    const ridgeCut = (low ? 150 : 192) * (1 - pressure * 0.07) * (1 + (focus - 1) * 0.78)
    const farCut = horizonCut * (1 - pressure * 0.13) * (1 + (focus - 1) * 0.62)
    // Beyond both windows every tile was and remains at horizon LOD.
    // Include the previous window so teleports and FOV changes immediately
    // retire all old detail, without a per-frame sweep of the whole map.
    const left = cell(eye.x - farCut),
      right = cell(eye.x + farCut)
    const top = cell(eye.z - farCut),
      bottom = cell(eye.z + farCut)
    const start = Math.min(top, north),
      end = Math.max(bottom, south)
    const stop = Math.max(right, east)
    for (let a = Math.min(left, west); a <= stop; a++)
      for (let b = start; b <= end; b++) {
        const tile = grid[origin + a * tileStride + b]
        if (!tile) continue
        const distance = (eye.x - tile.x) ** 2 + (eye.z - tile.z) ** 2
        const near = distance < (tile.near ? nearCut + 14 : nearCut) ** 2
        tile.near = near
        tile.ridge = distance > (tile.ridge ? ridgeCut - 14 : ridgeCut) ** 2
        const far = distance > (tile.far ? farCut - 22 : farCut) ** 2
        if (tile.far !== far) {
          tile.far = far
          if (tile.geom) changed.push(tile)
          else tile.pairedChanged?.(far)
        }
        tile.shore = distance < 74 ** 2
      }
    west = left
    east = right
    north = top
    south = bottom
    // Pick edges only after the transition. Each horizon crossing can
    // invalidate at most this tile and its four immediate neighbours.
    for (const tile of changed) {
      stitch(tile)
      stitch(tile.west)
      stitch(tile.south)
      stitch(tile.east)
      stitch(tile.north)
    }
    changed.length = 0
  }
  // Root small plants on the actual triangle under each tuft, using the
  // existing vertex buffer. Procedural heights between grid samples can
  // otherwise leave roots suspended above steep slopes.
  function bedAt(x, z, out) {
    const a = cell(x),
      b = cell(z)
    const positions = grid[origin + a * tileStride + b]?.geom?.attributes.position
    if (!positions) {
      out.y = heightAt(x, z)
      out.dx = out.dz = 0
      return out
    }
    const u = (x - a * size) / step,
      v = (z - b * size) / step
    const i = Math.min(n - 1, Math.floor(u)),
      j = Math.min(n - 1, Math.floor(v))
    const p = i + j * (n + 1)
    const fx = u - i,
      fz = v - j
    const east = positions.getY(p + 1),
      south = positions.getY(p + n + 1)
    if (fx + fz <= 1) {
      const h = positions.getY(p)
      out.dx = (east - h) / step
      out.dz = (south - h) / step
      out.y = h + (east - h) * fx + (south - h) * fz
    } else {
      const h = positions.getY(p + n + 2)
      out.dx = (h - south) / step
      out.dz = (h - east) / step
      out.y = h + (south - h) * (1 - fx) + (east - h) * (1 - fz)
    }
    return out
  }
  return { update, shade, bedAt, hiddenBelow: valleyScreen(grid, origin, tileStride, size, n) }
}

function lake(scene, low, pass) {
  // A smoothly varying normal field for Water's four scrolling wave layers.
  const pixels = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < 256; i++)
    for (let j = 0; j < 256; j++) {
      const x = i / 2,
        z = j / 2,
        k = (i + j * 256) * 4
      pixels[k] = 128 + 28 * (noise(x + 0.3, z) - noise(x - 0.3, z))
      pixels[k + 1] = 128 + 34 * (noise(x, z + 0.3) - noise(x, z - 0.3))
      pixels[k + 2] = 251
      pixels[k + 3] = 255
    }
  const map = new T.DataTexture(pixels, 256, 256)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const water = new Water(new T.PlaneGeometry(170, 116), {
    textureWidth: low ? 256 : 640,
    textureHeight: low ? 160 : 400,
    sunDirection: new T.Vector3(-0.56, 0.69, 0.45).normalize(),
    sunColor: 0x748aa0,
    waterColor: 0x074962,
    waterNormals: map,
    distortionScale: 2.4,
    fog: true,
  })
  water.rotation.x = -Math.PI / 2
  water.material.uniforms.size.value = 1.23
  const light = new T.Color(0x73879c),
    night = new T.Color(0x263651)
  // Tint grazing reflections with the lake's blue absorption.
  water.material.fragmentShader = water.material.fragmentShader.replace(
    'vec3( 0.1 ) + reflectionSample * 0.9',
    'vec3(0.002,0.011,0.026) + reflectionSample * vec3(.57,.76,.90)',
  )
  const draw = water.onBeforeRender
  const visibility = lakeVisibility()
  water.material.addEventListener('dispose', visibility.release)
  water.onAfterRender = visibility.end
  // Three's broad-phase sphere is much taller than the lake. Test the actual
  // planar bounds before committing to a second render of the world.
  const bounds = new T.Box3().setFromObject(water).expandByScalar(0.01)
  const frustum = new T.Frustum()
  const projection = new T.Matrix4()
  const lastEye = new T.Vector3()
  const lastView = new T.Quaternion()
  let last = -1,
    stamp = 0
  water.onBeforeRender = function (...args) {
    // Refresh immediately after a fast-travel cut, even on a paused clock.
    const eye = args[2]
    // A 170 x 116 m plane fits inside this sphere. Keep its depth and
    // animated surface, but don't render the entire valley a second time
    // for a reflection that cannot contribute through the fog.
    if (behindValleyFog(eye, scene.fog, 104)) return
    const shift = lastEye.distanceToSquared(eye.position)
    const turn = Math.abs(lastView.dot(eye.quaternion))
    // Keep the ripples moving every frame. Reuse the planar image longer
    // only while the camera is stationary and looking in the same direction.
    const still = shift < 0.001 && turn > 0.999999
    const interval = still ? (low ? 0.3 : 0.165) : low ? 0.18 : 0.046
    const cut = stamp < last || shift > 64 || turn < 0.966
    if (stamp - last > interval || cut) {
      frustum.setFromProjectionMatrix(
        projection.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
      )
      if (!frustum.intersectsBox(bounds)) return
      const probe = water.renderOrder === 3
      const hidden = probe && visibility.blocked(args[0].getContext())
      // Ignore a previous view's result on cuts and recheck stale reflections.
      if (!hidden || cut || stamp - last > 0.8) {
        lastEye.copy(eye.position)
        lastView.copy(eye.quaternion)
        last = stamp
        pass.mirror = true
        try {
          draw.apply(this, args)
        } finally {
          pass.mirror = false
        }
      }
      // Three renders the mirror recursively. Only measure the surface itself.
      if (probe) visibility.begin()
    }
  }
  scene.add(water)
  pass.target = water.material.uniforms.mirrorSampler.value.renderTarget
  return (t, dusk, force, eye) => {
    // If a ridge covers the entire lake, even a periodic mirror refresh
    // would be invisible. Rebuild immediately on the first uncovered view.
    water.visible = !pass.screen
    if (!water.visible) {
      last = -Infinity
      return
    }
    // Near the shore, draw ahead of the lake bed as usual. At a distance
    // draw after terrain (order 2), so an intervening ridge masks the probe.
    water.renderOrder = !force && eye.x ** 2 + eye.z ** 2 > 150 ** 2 ? 3 : 0
    // A photo can reframe a frozen instant without advancing the clock.
    if (force) last = -Infinity
    stamp = t
    water.material.uniforms.sunColor.value.lerpColors(light, night, dusk)
    water.material.uniforms.time.value = t * 0.44
  }
}
// Short, tapered rushes rooted in irregular patches of wet sand.
function reeds() {
  const vertices = [],
    colors = []
  const random = prng(371)
  for (let i = 0; i < 14; i++) {
    const a = i * 2.398,
      x = Math.sin(a),
      z = Math.cos(a)
    const d = random() * 0.36,
      k = 0.45 + 0.82 * random()
    const up = (u, h, w) => {
      vertices.push(x * (d + u) + z * w, k * h, z * (d + u) - x * w)
      colors.push(0.19 + h * 0.76, 0.31 + h * 0.67, 0.15 + h * 0.52)
    }
    up(0, 0, -0.034)
    up(0, 0, 0.034)
    up(0.12, 0.64, -0.031)
    up(0.12, 0.64, -0.031)
    up(0, 0, 0.034)
    up(0.12, 0.64, 0.031)
    up(0.12, 0.64, -0.031)
    up(0.12, 0.64, 0.031)
    up(0.41, 1, 0)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.computeVertexNormals()
  return shape
}

function shoreline(scene, low) {
  const random = prng(56282)
  const n = low ? 77 : 152
  const sprouts = new T.InstancedMesh(
    reeds(),
    new T.MeshLambertMaterial({
      color: 0xaec565,
      side: T.DoubleSide,
      vertexColors: true,
    }),
    n,
  )
  const gravel = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 0.52, flatShading: true }),
    n * 4,
  )
  const item = new T.Object3D()
  gravel.count = sprouts.count = 0
  for (let i = 0; i < n; i++) {
    const a = random() * Math.PI * 2
    const dx = Math.sin(a),
      dz = Math.cos(a)
    let l = 27,
      r = 89
    for (let j = 0; j < 8; j++) {
      const d = (l + r) / 2
      if (heightAt(dx * d, dz * d) < 0.13) l = d
      else r = d
    }
    const x = dx * r,
      z = dz * r
    if (isClear(x, z, 1.3)) continue
    if (noise(dx * 7, dz * 7) > -0.24) {
      item.position.set(x, 0.015, z)
      item.rotation.set(0, a, 0)
      item.scale.setScalar(0.48 + random() * 0.56)
      item.updateMatrix()
      sprouts.setMatrixAt(sprouts.count++, item.matrix)
    }
    for (let j = 0; j < 4; j++) {
      const u = x + random() * 2 - 1,
        v = z + random() * 2 - 1
      const size = 0.09 + random() ** 2 * 0.51
      item.position.set(u, heightAt(u, v) - 0.019, v)
      item.rotation.set(0.2 * random(), random() * 6, 0.47 * random())
      item.scale.set(size, 0.42 * size, 1.26 * size)
      item.updateMatrix()
      gravel.setColorAt(gravel.count, new T.Color(0x837c73).multiplyScalar(0.4 + 0.9 * random()))
      gravel.setMatrixAt(gravel.count++, item.matrix)
    }
  }
  gravel.receiveShadow = sprouts.receiveShadow = true
  scene.add(gravel, sprouts)
  return [gravel, sprouts]
}

// Keep the original transforms for collision-independent, lossless restore
// after a camera cut. Repack only when a sphere enters or leaves either view.
export function sceneryBatch(mesh) {
  const { count, instanceMatrix, instanceColor } = mesh
  const transforms = instanceMatrix.array.slice()
  const tints = instanceColor?.array.slice()
  const visible = new Uint8Array(count).fill(1)
  const matrix = new T.Matrix4()
  mesh.computeBoundingSphere()
  const bounds = Array.from({ length: count }, (_, i) => {
    mesh.getMatrixAt(i, matrix)
    return mesh.geometry.boundingSphere.clone().applyMatrix4(matrix)
  })
  const mirror = new T.Sphere()
  instanceMatrix.setUsage(T.DynamicDrawUsage)
  if (instanceColor) instanceColor.setUsage(T.DynamicDrawUsage)
  return (frustum) => {
    let dirty = false
    for (let i = 0; i < count; i++) {
      const sphere = bounds[i]
      let inside = !frustum || frustum.intersectsSphere(sphere)
      if (!inside) {
        mirror.copy(sphere)
        mirror.center.y *= -1
        inside = frustum.intersectsSphere(mirror)
      }
      if (visible[i] !== +inside) {
        visible[i] = +inside
        dirty = true
      }
    }
    if (!dirty) return
    let dest = 0
    for (let i = 0; i < count; i++) {
      if (!visible[i]) continue
      for (let k = 0; k < 16; k++) instanceMatrix.array[dest * 16 + k] = transforms[i * 16 + k]
      if (tints) {
        for (let k = 0; k < 3; k++) instanceColor.array[dest * 3 + k] = tints[i * 3 + k]
      }
      dest++
    }
    mesh.count = dest
    mesh.visible = dest > 0
    instanceMatrix.needsUpdate = true
    if (instanceColor) instanceColor.needsUpdate = true
  }
}

export function* buildLandscape(scene, low) {
  const texture = mineral()
  yield 0.087
  const pass = { mirror: false, screen: 0 }
  const detail = yield* buildTerrain(scene, low, texture, pass)
  yield 0.202
  peaks(scene, low, texture, pass)
  const ripples = lake(scene, low, pass)
  const shore = shoreline(scene, low)
  const random = prng(6211)
  const boulders = []
  for (let i = 0; i < 950; i++) {
    const a = random() * 6.283,
      d = 52 + random() * 200
    const x = Math.sin(a) * d,
      z = Math.cos(a) * d,
      h = heightAt(x, z)
    if (h < -0.75 || isClear(x, z, 2)) continue
    boulders.push([x, h, z, random() ** 2 * 2.4 + 0.17])
  }
  const stone = new T.MeshStandardMaterial({ roughness: 0.88, flatShading: true, map: texture })
  stone.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      'vec3 grain=texture2D(map,vMapUv).rgb; diffuseColor.rgb*=.38+grain.r*.68+grain.b*.36;',
    )
  }
  const rocks = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), stone, boulders.length)
  const item = new T.Object3D()
  const solids = []
  boulders.forEach(([x, y, z, r], i) => {
    item.position.set(x, y - 0.1 * r, z)
    item.scale.set(r, r * 0.8, r * 1.3)
    item.rotation.set(random(), random() * 4, random())
    item.updateMatrix()
    rocks.setMatrixAt(i, item.matrix)
    rocks.setColorAt(i, new T.Color(0x817775).multiplyScalar(0.6 + random() * 0.7))
    if (r > 0.61) solids.push({ x, z, r: r * 0.92, top: y + r * 0.83 })
  })
  rocks.castShadow = rocks.receiveShadow = true
  scene.add(rocks)
  const batches = [rocks, ...shore].map(sceneryBatch)
  const frustum = new T.Frustum(),
    projection = new T.Matrix4()
  let baked = false
  return {
    hiddenBelow(camera, photo) {
      const eye = camera.position
      if (!baked || photo || camera.near > 0.25 ||
          eye.x ** 2 + eye.z ** 2 >= (radius - tileSize) ** 2) return 0
      return detail.hiddenBelow(eye)
    },
    update(time, dusk, eye, force = false, camera, pressure = 0, screen = 0) {
      pass.screen = screen
      detail.update(eye, camera, pressure)
      ripples(time, dusk, force, eye)
      // All rocks must participate in the initial static shadow map.
      if (baked) {
        if (camera)
          frustum.setFromProjectionMatrix(
            projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
          )
        for (const cull of batches) cull(camera && frustum)
      }
      baked = true
    },
    texture,
    reflectionTarget: pass.target,
    shade: detail.shade,
    bedAt: detail.bedAt,
    solids,
  }
}
