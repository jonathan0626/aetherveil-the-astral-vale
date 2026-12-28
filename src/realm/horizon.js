import * as T from 'three'

// Every fully paired tile references the same small subset of its grid.
// Reuse that winding and copy the packed attributes verbatim, including
// half-float colour bits and the shade baked into the third trail channel.
export function batchHorizon(scene, grid, size, paired, inView) {
  const vertices = [...new Set(paired.array)]
  const remap = new Map(vertices.map((index, i) => [index, i]))
  const pattern = paired.array.map((index) => remap.get(index))
  const groups = new Map()
  for (const tile of grid) {
    // A skirt or a tile touching it can never have four coarse neighbours.
    if (!(tile?.west && tile.east && tile.north && tile.south)) continue
    const key = Math.floor(tile.x / (3 * size)) + ',' + Math.floor(tile.z / (3 * size))
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(tile)
  }
  for (const tiles of groups.values()) {
    if (tiles.length < 2) continue
    const first = tiles[0].mesh
    const geometry = new T.BufferGeometry()
    for (const [name, source] of Object.entries(first.geometry.attributes)) {
      const n = tiles.length * vertices.length * 3
      const attr = source.isFloat16BufferAttribute
        ? new T.Float16BufferAttribute(n, 3)
        : new T.BufferAttribute(new source.array.constructor(n), 3, source.normalized)
      let k = 0
      for (const tile of tiles) {
        const data = tile.geom.attributes[name].array
        for (const v of vertices) {
          attr.array[k++] = data[3 * v]
          attr.array[k++] = data[3 * v + 1]
          attr.array[k++] = data[3 * v + 2]
        }
      }
      geometry.setAttribute(name, attr)
    }
    const index = new T.Uint16BufferAttribute(tiles.length * pattern.length, 1)
    for (let i = 0; i < tiles.length; i++)
      for (let j = 0; j < pattern.length; j++)
        index.array[i * pattern.length + j] = i * vertices.length + pattern[j]
    geometry.setIndex(index)
    geometry.computeBoundingSphere()
    const patch = new T.Mesh(geometry, first.material)
    patch.matrixAutoUpdate = patch.matrixWorldAutoUpdate = false
    patch.name = 'Horizon'
    patch.receiveShadow = first.receiveShadow
    patch.renderOrder = first.renderOrder
    patch.visible = false
    // Cull against each camera separately without rewriting index buffers.
    // Keep a single conservative range, including any gaps within it.
    patch.onBeforeRender = (_, __, camera) => {
      let start = 0,
        end = tiles.length
      while (start < end && !inView(camera, tiles[start].geom.boundingBox)) start++
      while (end > start && !inView(camera, tiles[end - 1].geom.boundingBox)) end--
      geometry.setDrawRange(start * pattern.length, (end - start) * pattern.length)
    }
    scene.add(patch)

    // Never batch a seam in transition. One member leaving the horizon
    // restores every original tile in this patch before either camera draws.
    let ready = 0
    function pairedChanged(paired) {
      ready += paired ? 1 : -1
      const active = ready === tiles.length
      if (active === patch.visible) return
      patch.visible = active
      for (const tile of tiles) tile.mesh.visible = !active
    }
    for (const tile of tiles) tile.pairedChanged = pairedChanged
  }
}
