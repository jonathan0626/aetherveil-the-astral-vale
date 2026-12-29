// A ridge can hide the valley floor even when the lake and central woods
// are inside the camera frustum. Certify a height over the entire central
// square, independent of camera direction. An uncertain test draws as usual.
export const coreRadius = 260

// Every LOD uses a subset of the same edge vertices. Even a straight chord
// between two retained samples cannot cross below the minimum of the edge.
export function measureEdges(tile, position, n) {
  let west = Infinity, north = Infinity
  for (let i = 0; i <= n; i++) {
    west = Math.min(west, position.getY(i * (n + 1)))
    north = Math.min(north, position.getY(i))
  }
  tile.westFloor = west
  tile.northFloor = north
}

export function valleyScreen(grid, origin, stride, size, n) {
  const tileAt = (a, b) => grid[origin + a * stride + b]
  const r = coreRadius
  // The near plane must start above continuous, opaque ground. Require the
  // whole surrounding metre to fit on a fine tile, with room above its peaks.
  function clearStart(x, y, z) {
    const a = Math.floor(x / size), b = Math.floor(z / size)
    const points = tileAt(a, b)?.geom?.attributes.position
    if (!points) return false
    const col = (x / size - a) * n, row = (z / size - b) * n
    const pad = n / size
    if (Math.min(col, row, n - col, n - row) < pad) return false
    for (let j = Math.floor(row - pad); j <= Math.ceil(row + pad); j++)
      for (let i = Math.floor(col - pad); i <= Math.ceil(col + pad); i++)
        if (points.getY(j * (n + 1) + i) >= y - 0.75) return false
    return true
  }
  return function hiddenBelow(eye) {
    const alongX = Math.abs(eye.x) > Math.abs(eye.z)
    const axis = alongX ? eye.x : eye.z
    const side = alongX ? eye.z : eye.x
    const distance = Math.abs(axis)
    if (distance < 2 * r || !clearStart(eye.x, eye.y, eye.z)) return 0
    let ceiling = 0
    // Intersect all four corner rays with each intervening row of tile
    // seams. The widest interval may start and end at different depths.
    for (let k = Math.ceil(r / size); k * size < distance - size; k++) {
      const row = k * Math.sign(axis)
      const near = (distance - k * size) / (distance - r)
      const far = (distance - k * size) / (distance + r)
      const left = side + Math.min((-r - side) * near, (-r - side) * far)
      const right = side + Math.max((r - side) * near, (r - side) * far)
      let floor = Infinity
      for (let j = Math.floor((left - 1) / size); j <= Math.floor((right + 1) / size); j++) {
        const edge = alongX ? tileAt(row, j)?.westFloor : tileAt(j, row)?.northFloor
        floor = Math.min(floor, edge ?? -Infinity)
      }
      // Leave a metre below the lowest sample for rasterisation error.
      const rise = floor - 1 - eye.y
      ceiling = Math.max(ceiling, eye.y + rise / (rise > 0 ? near : far))
    }
    return ceiling
  }
}
