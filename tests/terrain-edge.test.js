import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Scene } from 'three'
import { terrain } from '../src/realm/land.js'
import { peaks } from '../src/realm/terrain-surface.js'
import {
  havens,
  sanctuaries,
  farPlane,
  halls,
  radius,
  terrainSpacing,
} from '../src/realm/valley.js'
const clearings = [...havens, ...sanctuaries, ...halls]

for (const low of [true, false]) {
  const quality = low ? 'mobile' : 'high'
  test(quality + ' ground keeps seams and new landing sites at all four LODs', () => {
    const scene = new Scene()
    const pass = { mirror: false }
    const land = terrain(scene, low, null, pass)
    const seams = new Map()
    const stride = Math.round(72 / terrainSpacing(low)) + 1
    const landings = new Set()
    let matched = 0
    let near = 0
    let medium = 0,
      horizon = 0
    for (const mesh of scene.children) {
      const { attributes, index, drawRange } = mesh.geometry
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
          if (site.id === 'rookery')
            assert.ok(color.getX(k) > Math.max(color.getY(k), color.getZ(k)))
          landings.add(site.id)
        }
      }
      // A zenith view keeps the same tile in the camera frustum at every distance.
      const camera = new PerspectiveCamera(80, 1, 0.05, farPlane)
      camera.position.set(0, 800, 0)
      camera.rotation.x = -Math.PI / 2
      camera.updateMatrixWorld()
      const x = position.getX(0) + 36,
        z = position.getZ(0) + 36
      land.update({ x, z })
      mesh.onBeforeRender(null, scene, camera)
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
      assert.equal(drawRange.start, split + mid + ridge)
      assert.ok(drawRange.count <= ridge)
      assert.equal(drawRange.start + drawRange.count, index.count)
      assert.ok(drawRange.count > 0)
      horizon += drawRange.count
      land.update({ x, z })
      mesh.onBeforeRender(null, scene, camera)
      assert.deepEqual(drawRange, { start: 0, count: split })
    }
    assert.ok(matched > 1000)
    assert.equal(landings.size, clearings.length)
    assert.ok(horizon < 0.5 * medium)
    assert.ok(near < 0.9 * scene.children.length * (stride - 1) ** 2 * 6)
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
