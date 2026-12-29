import * as T from 'three'
import { assembleStatic } from './static-batch.js'

// Each wing is a swept airfoil, with the bright band on the leading edge.
// Only the wing vertices bend. The head, beak and two tail streamers stay rigid.
function swift(w) {
  const parts = []
  const shape = new T.SphereGeometry(1, 8, 6)
  const body = (c, x, y, z, a, b, d) => w.form(parts, shape, c, x, y, z, a, b, d)
  body(0x184065, 0, 0, 0, 0.095, 0.102, 0.244)
  body(0xf0f5cf, 0, -0.035, 0.02, 0.09, 0.077, 0.196)
  body(0x145272, 0, 0.042, 0.163, 0.084, 0.083, 0.099)
  body(0xf5ab44, 0, 0.009, 0.251, 0.036, 0.022, 0.064)
  for (const s of [-1, 1]) {
    body(0x092133, s * 0.071, 0.055, 0.2, 0.017, 0.019, 0.018)
    w.form(parts, w.gem, 0x26959e, s * 0.079, 0, -0.287, 0.042, 0.015, 0.216, 0, -s * 0.35)
    w.form(parts, w.gem, 0xfcd084, s * 0.135, 0.006, -0.437, 0.017, 0.009, 0.061, 0, -s * 0.35)
  }
  const bodyVertices = parts.reduce((n, part) => n + part.g.attributes.position.count, 0)
  for (const side of [-1, 1]) {
    const rows = [[0.04, 0.023, 0.124, -0.133], [0.24, 0.073, 0.154, -0.119],
      [0.4, 0.056, 0.086, -0.126], [0.626, -0.034, -0.158, -0.201]]
    const palette = [0xffd678, 0x3fe9d8, 0x18759b, 0x163755]
    for (let i = 0; i < 4; i++) {
      const vertices = [], indices = []
      for (const [x, y, front, back] of rows) {
        for (const t of [i / 4, (i + 1) / 4])
          vertices.push(side * x, y + 0.035 * Math.sin(t * Math.PI), front + t * (back - front))
      }
      for (let j = 0; j < 6; j += 2) indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
      g.setIndex(indices)
      g.computeVertexNormals()
      w.form(parts, g, palette[i], 0, 0, 0, 1)
    }
  }
  const g = assembleStatic(parts)
  const wing = new Uint8Array(g.attributes.position.count)
  wing.fill(1, bodyVertices)
  g.setAttribute('wing', new T.BufferAttribute(wing, 1))
  return g
}

export function springSwifts(w, clock) {
  const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.vertexShader = 'uniform float clock; attribute float wing;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float t=clock+float(gl_InstanceID)*1.81;
        float glide=smoothstep(-.55,.1,sin(2.27*t));
        float span=abs(position.x);
        float beat=sin(21.5*t-1.92*span);
        float angle=wing*(.16+.68*glide*beat);
        transformed.y+=span*sin(angle);
        transformed.x*=cos(angle);
        vColor.rgb*=.88+.31*normal.y+wing*(.45+.2*beat);
      `)
  }
  const birds = new T.InstancedMesh(swift(w), m, w.low ? 2 : 4)
  // A waiting flock must not be submitted before the third gate opens.
  birds.visible = false
  birds.instanceMatrix.setUsage(T.DynamicDrawUsage)
  birds.boundingSphere = new T.Sphere(new T.Vector3(0, 4.2, 0), 23)
  const unit = new T.Object3D()
  let last = -1
  function update(time, eye, energy) {
    birds.visible = energy > 0.01
    if (!birds.visible || last === time) return
    last = time
    for (let i = 0; i < birds.count; i++) {
      // Parallel circuits leave the mill axle, tree crowns and plaza free.
      const side = i % 2 ? -1 : 1
      const a = time * (0.84 + i * 0.029) + i * 1.71
      const x = side * (9.4 + 5.18 * Math.cos(a)), z = 7.48 * Math.sin(a) - 0.54
      const dx = x + w.site.x - eye.x, dz = z + w.site.z - eye.z
      const avoid = Math.max(0, 1 - (dx * dx + dz * dz) / 25)
      const y = 4.26 + 1.87 * Math.sin(a) + 0.53 * Math.cos(2 * a) + avoid * 2.5
      const vx = -side * 5.18 * Math.sin(a), vz = 7.48 * Math.cos(a)
      unit.position.set(x, y + 6 * (1 - energy), z)
      unit.rotation.set(-Math.atan2(1.87 * Math.cos(a) - 1.06 * Math.sin(2 * a),
        Math.hypot(vx, vz)), Math.atan2(vx, vz), side * (0.36 + 0.21 * Math.cos(a)), 'YXZ')
      unit.scale.setScalar(energy * (i < 2 ? 1.07 : 0.86))
      unit.updateMatrix()
      birds.setMatrixAt(i, unit.matrix)
    }
    birds.instanceMatrix.needsUpdate = true
  }
  return { birds, update }
}
