import * as T from 'three'

function compact(indices) {
  const vertices = [...new Set(indices)]
  const remap = new Map(vertices.map((index, i) => [index, i]))
  return { vertices, pattern: indices.map((index) => remap.get(index)) }
}

// Keep short strips around the central lake, where both the main view and
// the reflection frequently cross LOD thresholds. Past the ninth tile the
// outer valley fits into four wider bands on each side of the axis.
export function horizonBand(position, size) {
  const cell = Math.floor(Math.abs(position) / size)
  const band = cell < 9 ? Math.floor(cell / 3) : 3 + Math.floor((cell - 9) / 4)
  return position < 0 ? -1 - band : band
}

// Most cells share the same coarse grid. Group the transition fans with
// their adjacent trimmed rim, preserving each cell's exact edge indices.
export function batchHorizon(scene, grid, size, coarse, inView) {
  const layouts = coarse.map((index) => index && compact(index.array))
  const groups = new Map()
  for (const tile of grid) {
    if (!tile || tile.horizonMask === 0) continue
    const key =
      tile.horizonMask === 15
        ? horizonBand(tile.x, size) + ',' + horizonBand(tile.z, size)
        : Math.floor((Math.atan2(tile.z, tile.x) * 16) / Math.PI)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(tile)
  }
  for (const tiles of groups.values()) {
    if (tiles.length < 2) continue
    const rim = tiles[0].horizonMask !== 15
    if (rim) tiles.sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x))
    const first = tiles[0].mesh
    const geometry = new T.BufferGeometry()
    const slices = tiles.map((tile) =>
      tile.geom
        ? layouts[tile.horizonMask]
        : compact(tile.mesh.geometry.index.array.subarray(tile.horizon)),
    )
    let count = 0
    const starts = [0]
    for (const { vertices, pattern } of slices) {
      count += vertices.length
      starts.push(starts.at(-1) + pattern.length)
    }
    // Preserve packed colour bits and baked contact shadows verbatim.
    for (const [name, source] of Object.entries(first.geometry.attributes)) {
      const n = count * 3
      const attr = source.isFloat16BufferAttribute
        ? new T.Float16BufferAttribute(n, 3)
        : new T.BufferAttribute(new source.array.constructor(n), 3, source.normalized)
      let k = 0
      for (let i = 0; i < tiles.length; i++) {
        const data = tiles[i].mesh.geometry.attributes[name].array
        for (const v of slices[i].vertices) {
          attr.array[k++] = data[3 * v]
          attr.array[k++] = data[3 * v + 1]
          attr.array[k++] = data[3 * v + 2]
        }
      }
      geometry.setAttribute(name, attr)
    }
    const index = new T.Uint16BufferAttribute(starts.at(-1), 1)
    let offset = 0
    for (let i = 0; i < tiles.length; i++) {
      const { pattern, vertices } = slices[i]
      for (let j = 0; j < pattern.length; j++) index.array[starts[i] + j] = offset + pattern[j]
      offset += vertices.length
    }
    geometry.setIndex(index)
    geometry.computeBoundingSphere()
    const patch = new T.Mesh(geometry, first.material)
    patch.matrixAutoUpdate = patch.matrixWorldAutoUpdate = false
    patch.name = rim ? 'Rim arc' : 'Horizon'
    patch.receiveShadow = first.receiveShadow
    patch.renderOrder = first.renderOrder
    patch.visible = false
    // Cull against each camera separately without rewriting index buffers.
    // Keep a single conservative range, including any gaps within it.
    patch.onBeforeRender = (_, __, camera) => {
      let start = 0,
        end = tiles.length
      while (start < end && !inView(camera, tiles[start].mesh.geometry.boundingBox)) start++
      while (end > start && !inView(camera, tiles[end - 1].mesh.geometry.boundingBox)) end--
      geometry.setDrawRange(starts[start], starts[end] - starts[start])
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
