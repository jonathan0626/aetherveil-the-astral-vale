import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Scene } from 'three'
import { terrain } from '../src/realm/land.js'
import { horizonBand } from '../src/realm/horizon.js'
import { distantGrid } from '../src/realm/terrain-lod.js'
import { peaks } from '../src/realm/terrain-surface.js'
import {
  havens,
  sanctuaries,
  farPlane,
  halls,
  moonsail,
  skyline,
  ridgeSites,
  radius,
  terrainSpacing,
} from '../src/realm/valley.js'
const clearings = [...havens, ...sanctuaries, ...halls, ...ridgeSites]

function checkHorizon(scene, tiles, stride) {
  const patches = scene.children.slice(tiles.length)
  const paired = distantGrid(stride - 1, 8, 15)
  const byOrigin = new Map()
  for (const tile of tiles) {
    const p = tile.geometry.attributes.position
    byOrigin.set(p.getX(0) + ',' + p.getZ(0), tile)
  }
  // Every suppressed draw must occur exactly once in a live patch, including
  // tiles straddling negative coordinates. Compare against pre-baked shade.
  const missing = new Set(tiles.filter((tile) => !tile.visible))
  assert.ok(missing.size > tiles.length / 2)
  const above = new PerspectiveCamera(100, 1, 0.05, farPlane)
  above.position.set(0, 2000, 0)
  above.rotation.x = -Math.PI / 2
  above.updateMatrixWorld()
  let partial = 0,
    arcs = 0,
    rimTiles = 0,
    transitionFans = 0
  let checkedShade = false
  for (const patch of patches) {
    if (!patch.visible) continue
    const { attributes, index } = patch.geometry
    const p = attributes.position
    patch.onBeforeRender(null, scene, above)
    const range = patch.geometry.drawRange
    const stop = range.start + range.count
    assert.ok(range.start >= 0 && range.count > 0 && stop <= index.count)
    if (range.count !== index.count) partial++
    if (patch.name === 'Rim arc') {
      arcs++
      // The first three corners locate the source even when the outermost
      // row was cut. Check every triangle against its original far range.
      let cursor = range.start
      while (cursor < stop) {
        const origin = (axis) => {
          let sum = 0
          for (let k = 0; k < 3; k++) sum += p[axis](index.getX(cursor + k))
          return Math.floor(sum / (3 * 72)) * 72
        }
        const tile = byOrigin.get(origin('getX') + ',' + origin('getZ'))
        assert.ok(missing.delete(tile))
        rimTiles++
        tile.onBeforeRender(null, scene, above)
        const g = tile.geometry
        const { start, count } = g.drawRange
        assert.ok(count > 0 && start + count === g.index.count)
        if (start === 0 && count > paired.length) transitionFans++
        for (let j = 0; j < count; j++) {
          const a = index.getX(cursor++),
            b = g.index.getX(start + j)
          for (const name of ['position', 'normal', 'color', 'trail']) {
            const dest = attributes[name].array,
              src = g.attributes[name].array
            for (let c = 0; c < 3; c++) assert.equal(dest[a * 3 + c], src[b * 3 + c])
          }
        }
      }
      assert.equal(cursor, stop)
      continue
    }
    const xBand = horizonBand(p.getX(0) + 36, 72)
    const zBand = horizonBand(p.getZ(0) + 36, 72)
    const width = (band) => (band >= -3 && band < 3 ? 3 : 7)
    assert.ok(xBand >= -6 && xBand < 6 && zBand >= -6 && zBand < 6)
    const capacity = width(xBand) * width(zBand)
    assert.ok(index.count >= 2 * paired.length && index.count <= capacity * paired.length)
    assert.ok(range.count >= 2 * paired.length)
    assert.equal(range.start % paired.length, 0)
    assert.equal(stop % paired.length, 0)
    for (let start = range.start; start < stop; start += paired.length) {
      const first = index.getX(start)
      assert.equal(horizonBand(p.getX(first) + 36, 72), xBand)
      assert.equal(horizonBand(p.getZ(first) + 36, 72), zBand)
      const key = p.getX(first) + ',' + p.getZ(first)
      const tile = byOrigin.get(key)
      assert.ok(missing.delete(tile))
      assert.equal(tile.material, patch.material)
      assert.equal(tile.receiveShadow, patch.receiveShadow)
      assert.equal(tile.renderOrder, patch.renderOrder)
      assert.deepEqual([...tile.geometry.index.array], paired)
      if (key !== '-648,648') continue
      checkedShade = true
      assert.ok(attributes.trail.getZ(first) > 0.5)
      for (const [name, attr] of Object.entries(attributes)) {
        const source = tile.geometry.attributes[name]
        assert.equal(attr.normalized, source.normalized)
        assert.equal(attr.isFloat16BufferAttribute, source.isFloat16BufferAttribute)
        assert.equal(attr.array.constructor, source.array.constructor)
        for (let j = 0; j < paired.length; j++) {
          const k = index.getX(start + j)
          for (let c = 0; c < 3; c++)
            assert.equal(attr.array[k * 3 + c], source.array[paired[j] * 3 + c])
        }
      }
    }
  }
  assert.ok(checkedShade)
  assert.ok(partial > 0, 'keep complete runs batched across a live LOD boundary')
  assert.ok(arcs > 0 && arcs * 3 < rimTiles)
  assert.ok(transitionFans > 0, 'include full cells on the inside of the cut rim')
  assert.equal(missing.size, 0)

  // A reflected view can see an entirely different subset. Returning to the
  // main camera must restore its range even without moving the player.
  const patch = patches.find(
    (m) =>
      m.name === 'Horizon' &&
      m.visible &&
      m.geometry.index.count === 9 * paired.length &&
      m.geometry.drawRange.count === m.geometry.index.count &&
      m.geometry.boundingSphere.center.length() < 800,
  )
  const { position } = patch.geometry.attributes
  const eye = new PerspectiveCamera(15, 1, 0.05, farPlane)
  const center = patch.geometry.index.getX(paired.length * 4)
  eye.position.set(position.getX(center) + 36, 160, position.getZ(center) + 36)
  eye.rotation.x = -Math.PI / 2
  eye.updateMatrixWorld()
  const away = eye.clone()
  away.rotation.x = Math.PI / 2
  away.updateMatrixWorld()
  for (const camera of [eye, away, eye]) {
    patch.onBeforeRender(null, scene, camera)
    const { start, count } = patch.geometry.drawRange
    if (camera === away) assert.equal(count, 0)
    else {
      assert.equal(start, paired.length * 4)
      assert.equal(count, paired.length)
    }
  }
}

// Cancel opposite half-edges, including the neighbour expected on each
// side. A T-junction or a missing triangle leaves unmatched half-edges.
for (const n of [34, 48]) {
  test(n + '×' + n + ' horizon tiles pair exactly for all 16 neighbour masks', () => {
    const stride = n + 1,
      vertices = stride ** 2
    for (let mask = 0; mask < 16; mask++) {
      const indices = distantGrid(n, 8, mask)
      const pending = new Set()
      function edge(v, w) {
        if (pending.delete(w * vertices + v)) return
        const key = v * vertices + w
        assert.ok(!pending.has(key))
        pending.add(key)
      }
      // Each neighbouring edge runs against this tile's winding. The
      // final paired span on a 34-cell grid is 2 cells, not 8.
      function neighbour(bit, vertex, reverse) {
        const step = mask & bit ? 8 : 1
        for (let i = 0; i < n; i += step) {
          const a = vertex(i),
            b = vertex(Math.min(i + step, n))
          if (reverse) edge(b, a)
          else edge(a, b)
        }
      }
      neighbour(1, (i) => i * stride, true)
      neighbour(2, (i) => n * stride + i, true)
      neighbour(4, (i) => i * stride + n, false)
      neighbour(8, (i) => i, false)
      const x = (v) => v % stride,
        z = (v) => Math.floor(v / stride)
      let twiceArea = 0
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i],
          b = indices[i + 1],
          c = indices[i + 2]
        for (const v of [a, b, c]) assert.ok(Number.isInteger(v) && v >= 0 && v < vertices)
        const area = (z(b) - z(a)) * (x(c) - x(a)) - (z(c) - z(a)) * (x(b) - x(a))
        assert.ok(area > 0)
        twiceArea += area
        edge(a, b)
        edge(b, c)
        edge(c, a)
      }
      assert.equal(twiceArea, 2 * n * n)
      assert.equal(pending.size, 0, 'mask ' + mask)
    }
  })
}

for (const low of [true, false]) {
  const quality = low ? 'mobile' : 'high'
  test(quality + ' ground keeps seams and new landing sites at all four LODs', () => {
    const scene = new Scene()
    const pass = { mirror: false }
    const land = terrain(scene, low, null, pass)
    // Eye at Nori's lotus. Clearing the ridge or standing near the lake must
    // restore the full valley on the same frame, including a return flight.
    const eye = { x: 59.17, y: 47.6, z: 1122.55 }
    const covered = land.hiddenBelow(eye)
    assert.ok(covered > 40 && covered < 100)
    assert.equal(land.hiddenBelow({ ...eye, y: 165 }), 0)
    assert.equal(land.hiddenBelow({ ...eye, z: 115 }), 0)
    assert.equal(land.hiddenBelow({ ...eye, y: 46 }), 0)
    assert.equal(land.hiddenBelow(eye), covered)
    // Sample both halves of a planted cell using the mesh's own triangle
    // indices. A bilinear blend is not the same plane on a rough hillside.
    const tuft = {}
    for (const { geometry } of scene.children) {
      const p = geometry.attributes.position
      if (Math.abs(p.getX(0)) > 200 || Math.abs(p.getZ(0)) > 200) continue
      for (const j of [0, 3, 186, 189]) {
        const a = geometry.index.getX(j),
          b = geometry.index.getX(j + 1),
          c = geometry.index.getX(j + 2)
        const avg = (f) => (p[f](a) + p[f](b) + p[f](c)) / 3
        land.bedAt(avg('getX'), avg('getZ'), tuft)
        assert.ok(Math.abs(tuft.y - avg('getY')) < 0.0001)
        assert.ok(Number.isFinite(tuft.dx + tuft.dz))
      }
    }
    // A small shadow crosses four tile boundaries near the bay.
    land.shade([{ x: -648, z: 648, r: 2, top: 95 }])
    const seams = new Map()
    const stride = Math.round(72 / terrainSpacing(low)) + 1
    const landings = new Set()
    let matched = 0
    let near = 0
    let medium = 0,
      horizon = 0
    // Moving the player updates every neighbour's index, including tiles
    // which we have not yet drawn. Capture the near buffers before moving.
    // The first camera update appends compact horizon meshes. Only the
    // original terrain grids have all four levels of detail.
    const tiles = scene.children.slice()
    const original = tiles.map((mesh) => mesh.geometry.index)
    const camera = new PerspectiveCamera(80, 1, 0.05, farPlane)
    camera.rotation.x = -Math.PI / 2
    for (const [i, mesh] of tiles.entries()) {
      const { attributes, drawRange } = mesh.geometry
      const index = original[i]
      const { position, color, normal, trail } = attributes
      const bytes = Object.values(attributes).reduce((n, attr) => n + attr.array.byteLength, 0)
      assert.ok(bytes / position.count <= (low ? 24 : 27))
      near += drawRange.count
      for (let k = 0; k < position.count; k++) {
        const x = position.getX(k),
          z = position.getZ(k)
        const row = Math.floor(k / stride)
        if (k % stride === 0 || k % stride === stride - 1 || row === 0 || row === stride - 1) {
          const key = x + ',' + z
          const seam = [
            position.getY(k),
            normal.getX(k),
            normal.getY(k),
            normal.getZ(k),
            color.getX(k),
            color.getY(k),
            color.getZ(k),
            trail.getX(k),
            trail.getY(k),
            trail.getZ(k),
          ]
          if (seams.has(key)) {
            assert.deepEqual(seam, seams.get(key))
            matched++
          } else seams.set(key, seam)
        }
        for (const site of clearings) {
          if ((site.x - x) ** 2 + (site.z - z) ** 2 > 4 ** 2) continue
          assert.equal(position.getY(k), site.y)
          assert.equal(normal.getY(k), 1)
          if (site.id === 'vesper') assert.ok(color.getZ(k) > color.getX(k))
          if (site.id === 'harps')
            assert.ok(color.getX(k) > color.getY(k) && color.getY(k) > color.getZ(k))
          if (site.id === 'glasshouse')
            assert.ok(Math.min(color.getY(k), color.getZ(k)) > color.getX(k))
          if (site.id === 'starbay')
            assert.ok(Math.min(color.getY(k), color.getZ(k)) > color.getX(k))
          if (site.id === 'rookery')
            assert.ok(color.getX(k) > Math.max(color.getY(k), color.getZ(k)))
          landings.add(site.id)
        }
      }
      // A zenith view keeps the same tile in the camera frustum at every distance.
      const x = position.getX(0) + 36,
        z = position.getZ(0) + 36
      camera.position.set(x, 800, z)
      camera.updateMatrixWorld()
      land.update({ x, z })
      mesh.onBeforeRender(null, scene, camera)
      assert.ok(mesh.visible, 'restore the individual tile before the player arrives')
      assert.equal(mesh.geometry.index, index)
      const split = drawRange.count
      assert.ok(split > 0)
      assert.equal(drawRange.start, 0)
      land.update({ x: x + (low ? 125 : 164), z })
      mesh.onBeforeRender(null, scene, camera)
      assert.equal(drawRange.start, split)
      assert.ok(drawRange.count > 0 && drawRange.count < split)
      const mid = drawRange.count
      medium += mid
      land.update({ x: x + 225, z })
      mesh.onBeforeRender(null, scene, camera)
      assert.equal(drawRange.start, split + mid)
      const ridge = drawRange.count
      assert.ok(ridge > 0 && ridge < mid)
      land.update({ x: x + 430, z })
      mesh.onBeforeRender(null, scene, camera)
      const farIndex = mesh.geometry.index
      assert.equal(drawRange.start, farIndex === index ? split + mid + ridge : 0)
      assert.ok(drawRange.count <= ridge)
      assert.equal(drawRange.start + drawRange.count, farIndex.count)
      assert.ok(drawRange.count > 0)
      horizon += drawRange.count
      land.update({ x, z })
      mesh.onBeforeRender(null, scene, camera)
      assert.equal(mesh.geometry.index, index)
      assert.deepEqual(drawRange, { start: 0, count: split })
    }
    assert.ok(matched > 1000)
    assert.equal(landings.size, clearings.length)
    assert.ok(horizon < 0.5 * medium)
    // Bound the extra triangles by the area of a 12 m apron around the disk.
    // The portion of each rim tile inside the playable circle varies by radius.
    assert.ok(near < 6 * Math.PI * ((radius + 12) / terrainSpacing(low)) ** 2)

    // Move one neighbour inside the horizon cut on each compass bearing.
    // Only that side of the centre tile must retain its full edge fan.
    const center = scene.children.find(({ geometry }) => {
      const p = geometry.attributes.position
      return p.getX(0) === 0 && p.getZ(0) === 0
    })
    const distance = (low ? 248 : 304) + 15
    assert.ok(seams.get('-648,648').at(-1) > 0.5)
    // Zoom and sustained pressure can change detail while the player
    // stands still. Jumping to the bay must retire the old foreground.
    camera.position.set(36, 800, 36)
    camera.updateMatrixWorld()
    function range(x, pressure = 0) {
      land.update({ x, z: 36 }, camera, pressure)
      center.onBeforeRender(null, scene, camera)
      return center.geometry.drawRange.count
    }
    const detail = range(36)
    assert.ok(center.visible)
    checkHorizon(scene, tiles, stride)
    const next = 36 + (low ? 125 : 164)
    assert.ok(range(next) < detail)
    camera.fov = 39
    camera.updateProjectionMatrix()
    assert.equal(range(next), detail)
    camera.fov = 80
    camera.updateProjectionMatrix()
    const outer = 36 + distance - 45
    const ridge = range(outer)
    assert.ok(range(outer, 2) < ridge)
    assert.equal(range(outer), ridge)
    assert.equal(range(36), detail)
    land.update(
      skyline.find((site) => site.id === 'starbay'),
      camera,
    )
    center.onBeforeRender(null, scene, camera)
    assert.ok(center.geometry.drawRange.count < ridge)
    assert.ok(!center.visible)
    // Moving from the bay to the northern rim splits both arc and
    // interior batches. Verify coverage before returning to the lake.
    land.update(moonsail, camera)
    checkHorizon(scene, tiles, stride)
    assert.equal(range(36), detail)
    assert.ok(center.visible)
    checkHorizon(scene, tiles, stride)
    for (const [dx, dz, bit] of [
      [-1, 0, 1],
      [0, 1, 2],
      [1, 0, 4],
      [0, -1, 8],
    ]) {
      land.update({ x: 36, z: 36 })
      land.update({ x: 36 + dx * distance, z: 36 + dz * distance })
      const expected = distantGrid(stride - 1, 8, 15 ^ bit)
      assert.deepEqual([...center.geometry.index.array], expected)
      assert.ok(center.visible)
    }
  })

  test(
    quality + ' peaks stay outside the playable ground and inside the opposite far plane',
    () => {
      const scene = new Scene()
      peaks(scene, low, null)
      const p = scene.children[0].geometry.attributes.position
      let nearest = Infinity,
        farthest = 0
      for (let k = 0; k < p.count; k++) {
        const d = Math.hypot(p.getX(k), p.getZ(k))
        nearest = Math.min(nearest, d)
        // Allow for a chase camera behind a player at maximum altitude.
        farthest = Math.max(farthest, Math.hypot(radius + 7 + d, 120 - p.getY(k)))
      }
      assert.ok(nearest > radius && nearest < radius + 5)
      assert.ok(farthest < farPlane)
    },
  )
}
