import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Scene } from 'three'
import { terrain } from '../src/realm/land.js'
import { peaks } from '../src/realm/terrain-surface.js'
import { havens, radius, terrainSpacing } from '../src/realm/valley.js'

for (const low of [true, false]) {
  const quality = low ? 'mobile' : 'high'
  test(quality + ' ground has continuous seams and retains both haven landings at each LOD', () => {
    const scene = new Scene()
    const pass = { mirror: false }
    const land = terrain(scene, low, null, pass)
    const seams = new Map()
    const stride = Math.round(72 / terrainSpacing(low)) + 1
    const landings = new Set()
    let matched = 0
    let near = 0
    for (const mesh of scene.children) {
      const { attributes, index, drawRange } = mesh.geometry
      const { position, color, normal, trail } = attributes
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
            trail.getY(k),
          ]
          if (seams.has(key)) {
            assert.deepEqual(seam, seams.get(key))
            matched++
          } else seams.set(key, seam)
        }
        for (const site of havens) {
          if ((site.x - x) ** 2 + (site.z - z) ** 2 > 4 ** 2) continue
          assert.equal(position.getY(k), site.y)
          assert.equal(normal.getY(k), 1)
          if (site.id === 'vesper') assert.ok(color.getZ(k) > color.getX(k))
          else assert.ok(color.getX(k) > color.getY(k) && color.getY(k) > color.getZ(k))
          landings.add(site.id)
        }
      }
      // A zenith view ensures the same tile is in the camera frustum at both distances.
      const camera = new PerspectiveCamera(80, 1, 0.05, 1260)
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
      land.update({ x: x + 200, z })
      mesh.onBeforeRender(null, scene, camera)
      assert.equal(drawRange.start, split)
      assert.equal(drawRange.count + split, index.count)
      assert.ok(drawRange.count > 0 && drawRange.count < split)
    }
    assert.ok(matched > 1000)
    assert.equal(landings.size, 2)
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
      assert.ok(farthest < 1260)
    },
  )
}
