import * as T from 'three'

function compact(indices) {
  const vertices = [...new Set(indices)]
  const remap = new Map(vertices.map((index, i) => [index, i]))
  return { vertices, pattern: indices.map((index) => remap.get(index)) }
}

// Keep short strips around the central lake, where both the main view and
// the reflection frequently cross LOD thresholds. Past the ninth tile the
// outer valley fits into three seven-tile bands on each side of the axis.
// Keep the central bands short when a neighbouring tile switches detail.
export function horizonBand(position, size) {
  const cell = Math.floor(Math.abs(position) / size)
  const band = cell < 9 ? Math.floor(cell / 3) : 3 + Math.floor((cell - 9) / 7)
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
        : Math.floor((Math.atan2(tile.z, tile.x) * 12) / Math.PI)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(tile)
  }
  for (const tiles of groups.values()) {
    if (tiles.length < 2) continue
    const rim = tiles[0].horizonMask !== 15
    if (rim) tiles.sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x))
    // A serpentine walk keeps consecutive tile ranges spatially close,
    // including at row ends, for frustum cuts and partial LOD transitions.
    else tiles.sort((a, b) => a.x - b.x || (Math.floor(a.x / size) & 1 ? a.z - b.z : b.z - a.z))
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
    let from = 0,
      to = 0
    // Cull against each camera separately without rewriting index buffers.
    // Keep a single conservative range, including any gaps within it.
    patch.onBeforeRender = (_, __, camera) => {
      let start = from,
        end = to
      while (start < end && !inView(camera, tiles[start].mesh.geometry.boundingBox)) start++
      while (end > start && !inView(camera, tiles[end - 1].mesh.geometry.boundingBox)) end--
      geometry.setDrawRange(starts[start], starts[end] - starts[start])
    }
    scene.add(patch)

    // Crossing a seam used to retire a whole patch. Keep the longest
    // contiguous run of fully paired cells in one draw and return the
    // remaining cells to the ordinary LOD pass. Only LOD transitions
    // revisit this short array. Neither camera ever uploads a new index.
    const ready = new Uint8Array(tiles.length)
    for (let i = 0; i < tiles.length; i++) {
      tiles[i].pairedChanged = (paired) => {
        ready[i] = +paired
        let first = 0,
          last = 0,
          run = 0
        for (let j = 0; j < ready.length; j++) {
          if (!ready[j]) run = j + 1
          else if (j + 1 - run > last - first) {
            first = run
            last = j + 1
          }
        }
        if (last - first < 2) first = last = 0
        if (from === first && to === last) return
        for (let j = from; j < to; j++) tiles[j].mesh.visible = true
        from = first
        to = last
        patch.visible = to > from
        for (let j = from; j < to; j++) tiles[j].mesh.visible = false
      }
    }
  }
}
