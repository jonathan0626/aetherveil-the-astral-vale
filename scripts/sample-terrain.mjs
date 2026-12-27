// Compare the original per-tile draws against the live horizon patches for
// identical cameras and LOD selections. Geometry storage is counted once per
// distinct buffer, not as a GPU memory or frame time measurement.
import { Scene, PerspectiveCamera, Frustum, Matrix4 } from 'three'
import { terrain } from '../src/realm/land.js'
import { farPlane, spawn, frontiers, havens, sanctuaries } from '../src/realm/valley.js'

function sample(low) {
  const scene = new Scene()
  const world = terrain(scene, low, null, { mirror: false })
  const camera = new PerspectiveCamera(61, 16 / 9, 0.055, farPlane)
  const frustum = new Frustum()
  const clip = new Matrix4()
  const tiles = new Set(scene.children)
  const buffers = new Set(),
    patches = new Set()
  function collect(mesh) {
    const storage = tiles.has(mesh) ? buffers : patches
    for (const attribute of Object.values(mesh.geometry.attributes)) storage.add(attribute.array)
    storage.add(mesh.geometry.index.array)
  }
  for (const mesh of tiles) collect(mesh)
  const before = { calls: 0, triangles: 0 },
    after = { calls: 0, triangles: 0 }
  let views = 0
  for (const { x, z, y } of [spawn, ...frontiers, ...havens, ...sanctuaries]) {
    camera.position.set(x, (y ?? 5) + 1.6, z + 4.5)
    for (let i = 0; i < 8; i++) {
      camera.rotation.set(0.1, (i * Math.PI) / 4, 0, 'YXZ')
      camera.updateMatrixWorld()
      world.update(camera.position, camera)
      frustum.setFromProjectionMatrix(
        clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
      if (!views) {
        for (const mesh of scene.children) if (!tiles.has(mesh)) collect(mesh)
      }
      views++
      for (const tile of scene.children) {
        // Adjacent distant tiles can now select a different shared edge
        // mask after camera movement. Count each backing store once.
        const original = tiles.has(tile)
        if (original) buffers.add(tile.geometry.index.array)
        if ((!original && !tile.visible) || !frustum.intersectsObject(tile)) continue
        tile.onBeforeRender(null, scene, camera)
        const triangles = tile.geometry.drawRange.count / 3
        if (!triangles) continue
        if (original) {
          before.calls++
          before.triangles += triangles
        }
        if (tile.visible) {
          after.calls++
          after.triangles += triangles
        }
      }
    }
  }
  const bytes = (storage) => [...storage].reduce((sum, array) => sum + array.byteLength, 0)
  return [before, after].map((data) => ({
    quality: low ? 'low' : 'high',
    horizon: data === before ? 'tiles' : 'batched',
    views,
    meanDraws: Math.round(data.calls / views),
    meanTriangles: Math.round(data.triangles / views),
    bufferBytes: bytes(buffers) + (data === before ? 0 : bytes(patches)),
  }))
}

console.table([...sample(true), ...sample(false)])
