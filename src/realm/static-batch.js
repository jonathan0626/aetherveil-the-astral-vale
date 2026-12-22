import * as T from 'three'

// Parts may reuse geometry. Transform each copy directly into the final GPU
// buffers, preserving the source indices and generating indices only for the
// occasional unindexed extrusion. Store UVs only for textured materials.
export function assembleStatic(parts, withUV = false) {
  let vertices = 0,
    indices = 0
  for (const { g } of parts) {
    vertices += g.attributes.position.count
    indices += g.index?.count ?? g.attributes.position.count
  }
  const position = new Float32Array(vertices * 3),
    normal = new Float32Array(vertices * 3)
  const uv = withUV ? new Float32Array(vertices * 2) : null
  // Matte pieces share a single finish. Store their linear albedo in three bytes.
  const colors = parts[0]?.color ? new Uint8Array(vertices * 3) : null
  const index = vertices < 65535 ? new Uint16Array(indices) : new Uint32Array(indices)
  const v = new T.Vector3(),
    normalMatrix = new T.Matrix3()
  let start = 0,
    cursor = 0
  for (const { g, matrix, offset, color } of parts) {
    const local = g.attributes,
      count = local.position.count
    if (matrix) {
      normalMatrix.getNormalMatrix(matrix)
      for (let i = 0; i < count; i++) {
        v.fromBufferAttribute(local.position, i)
          .applyMatrix4(matrix)
          .toArray(position, (start + i) * 3)
        v.fromBufferAttribute(local.normal, i)
          .applyNormalMatrix(normalMatrix)
          .toArray(normal, (start + i) * 3)
      }
    } else {
      const p = local.position.array
      if (offset) {
        const [x, y, z] = offset
        for (let i = 0, j = start * 3; i < p.length; i += 3, j += 3) {
          position[j] = p[i] + x
          position[j + 1] = p[i + 1] + y
          position[j + 2] = p[i + 2] + z
        }
      } else position.set(p, start * 3)
      normal.set(local.normal.array, start * 3)
    }
    if (colors) {
      const { r, g, b } = color
      // Subtle contact tint at the feet of walls and along the underside.
      for (let j = start * 3; j < (start + count) * 3; j += 3) {
        const light = 255 * (0.76 + 0.24 * T.MathUtils.smoothstep(position[j + 1], -0.16, 0.72))
        colors[j] = Math.round(r * light)
        colors[j + 1] = Math.round(g * light)
        colors[j + 2] = Math.round(b * light)
      }
    }
    if (uv) uv.set(local.uv.array, start * 2)
    const ids = g.index?.array
    if (ids) for (let i = 0; i < ids.length; i++) index[cursor++] = start + ids[i]
    else for (let i = 0; i < count; i++) index[cursor++] = start + i
    start += count
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(position, 3))
  geometry.setAttribute('normal', new T.BufferAttribute(normal, 3))
  if (colors) geometry.setAttribute('color', new T.BufferAttribute(colors, 3, true))
  if (uv) geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geometry.setIndex(new T.BufferAttribute(index, 1))
  geometry.computeBoundingSphere()
  return geometry
}
