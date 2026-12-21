import * as T from 'three'

// Store samples in simulation time. The tail covers the same distance on
// a 30 Hz phone and on a 144 Hz monitor, even through changes in frame rate.
const frequency = 40
const count = 24
const step = 1 / frequency
const offsets = [-1, -0.26, 0.26, 1]
const warm = new T.Color(0xffb13b)
const cool = new T.Color(0x27eee5)
const white = new T.Color(0xfffbdd)

export function createTrail(world) {
  const geo = new T.BufferGeometry()
  const dynamic = (size) =>
    new T.BufferAttribute(new Float32Array((count + 1) * 4 * size), size).setUsage(
      T.DynamicDrawUsage,
    )
  const pos = dynamic(3),
    tint = dynamic(4)
  geo.setAttribute('position', pos)
  geo.setAttribute('color', tint)
  const indices = []
  for (let i = 0; i < count; i++)
    for (let j = 0; j < 3; j++) {
      const k = i * 4 + j
      indices.push(k, k + 4, k + 1, k + 1, k + 4, k + 5)
    }
  geo.setIndex(indices)
  const ribbon = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      forceSinglePass: true,
      transparent: true,
      depthWrite: false,
      vertexColors: true,
    }),
  )
  ribbon.name = 'Stardust ribbon'
  ribbon.frustumCulled = false
  ribbon.visible = false
  world.add(ribbon)
  const samples = Array.from({ length: count }, () => ({ point: new T.Vector3(), power: 0 }))
  const tip = new T.Vector3(),
    prev = new T.Vector3(),
    normal = new T.Vector3(),
    eye = new T.Vector3()
  const color = new T.Color(),
    core = new T.Color()
  let size = 0,
    head = 0,
    last = -1,
    next = 0,
    drive = 0
  function reset() {
    size = head = drive = 0
    last = -1
    ribbon.visible = false
    geo.setDrawRange(0, 0)
  }
  function update(f, camera, emit, reduced) {
    const time = f.elapsed
    if (reduced || f.landed) {
      reset()
      return
    }
    const dt = time - last
    if (dt < 0 || dt > 0.25) reset()
    tip.set(
      f.x - 1.31 * Math.sin(f.yaw),
      f.y + 0.18 + 0.012 * f.speed,
      f.z - 1.31 * Math.cos(f.yaw),
    )
    if (last === -1) {
      last = time
      prev.copy(tip)
      next = time + step
    }
    if (time > last) {
      while (next <= time + 1e-8) {
        const sample = samples[head]
        sample.point.lerpVectors(prev, tip, (next - last) / (time - last))
        sample.power = drive + (Number(f.boosting) - drive) * (1 - Math.exp(-12 * (next - last)))
        head = (head + 1) % count
        size = Math.min(size + 1, count)
        next += step
      }
      drive += (Number(f.boosting) - drive) * (1 - Math.exp(-12 * (time - last)))
      prev.copy(tip)
      last = time
    }
    const strength = Math.min(1, f.speed * 0.38)
    ribbon.visible = size >= 2 && strength > 0.035
    if (!ribbon.visible) return
    eye.setFromMatrixColumn(camera.matrixWorld, 2)
    let lastPoint = tip
    for (let i = 0; i <= size; i++) {
      const sample = samples[(head + count - i) % count]
      const point = i ? sample.point : tip
      const power = i ? sample.power : drive
      const before = samples[(head + count - Math.min(i + 1, size)) % count].point
      // A billboard strip uses local tangents rather than world X for its
      // width, so a turn doesn't make the ribbon disappear edge-on.
      normal.subVectors(lastPoint, before).cross(eye).normalize()
      const age = i ? (time - next) * frequency + i : 0
      const fade = Math.max(0, 1 - age / count)
      const a = fade * fade * strength
      const width = (0.112 + 0.078 * power) * fade * strength
      color.copy(warm).lerp(cool, power)
      core.copy(color).lerp(white, 0.54)
      for (let j = 0; j < 4; j++) {
        const k = i * 4 + j,
          r = width * offsets[j]
        pos.setXYZ(k, point.x + normal.x * r, point.y + normal.y * r, point.z + normal.z * r)
        if (j === 0 || j === 3) tint.setXYZW(k, color.r, color.g, color.b, 0)
        else tint.setXYZW(k, core.r, core.g, core.b, a * 0.92)
      }
      // Keep each sparkle anchored to the same recorded position, even
      // when the oldest sample falls off the end of the strip.
      if (i && (head + count - i) % 2 && a > 0.035) {
        const phase = next * frequency - i
        const scatter = 0.12 + 0.31 * (1 - fade)
        emit(
          point.x + Math.cos(phase * 2.37) * scatter,
          point.y + Math.sin(phase * 5.3) * scatter,
          point.z + Math.sin(phase * 3.13) * scatter,
          8 + 12 * fade,
          color,
          fade * strength,
        )
      }
      lastPoint = point
    }
    pos.needsUpdate = tint.needsUpdate = true
    geo.setDrawRange(0, size * 18)
  }
  return { update, reset }
}
