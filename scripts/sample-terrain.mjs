// Run with node scripts/sample-terrain.mjs. Count only the indexed terrain
// draw ranges for the main camera. This does not time GPU execution.
import { Scene, PerspectiveCamera } from 'three'
import { terrain } from '../src/realm/land.js'
import { farPlane, spawn, frontiers, havens, sanctuaries } from '../src/realm/valley.js'

function sample(low) {
  const scene = new Scene()
  const world = terrain(scene, low, null, { mirror: false })
  const camera = new PerspectiveCamera(61, 16 / 9, 0.055, farPlane)
  const buffers = new Set()
  for (const { geometry } of scene.children) {
    for (const attribute of Object.values(geometry.attributes)) buffers.add(attribute.array)
    buffers.add(geometry.index.array)
  }
  let total = 0
  let views = 0
  for (const { x, z, y } of [spawn, ...frontiers, ...havens, ...sanctuaries]) {
    camera.position.set(x, (y ?? 5) + 1.6, z + 4.5)
    for (let i = 0; i < 8; i++) {
      camera.rotation.set(0.1, (i * Math.PI) / 4, 0, 'YXZ')
      camera.updateMatrixWorld()
      world.update(camera.position, camera)
      views++
      for (const tile of scene.children) {
        tile.onBeforeRender(null, scene, camera)
        // Adjacent distant tiles can now select a different shared edge
        // mask after camera movement. Count each backing store once.
        buffers.add(tile.geometry.index.array)
        total += tile.geometry.drawRange.count / 3
      }
    }
  }
  return {
    quality: low ? 'low' : 'high',
    views,
    meanTriangles: Math.round(total / views),
    bufferBytes: [...buffers].reduce((sum, array) => sum + array.byteLength, 0),
  }
}

console.table([sample(true), sample(false)])
