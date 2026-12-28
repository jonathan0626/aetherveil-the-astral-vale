import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3, Quaternion } from 'three'
import { starRays } from '../src/realm/moonsail-rays.js'
import { moonsail } from '../src/realm/valley.js'
import { duskAt } from '../src/realm/daylight.js'

const at = (x, y, z) => ({ x: moonsail.x + x, y: moonsail.y + y, z: moonsail.z + z })
const visitor = at(0, 1.6, 23)
const keeper = at(3, 0, 5)
function flight(low = false) {
  const { root, update } = starRays(moonsail, low)
  const [pod, glints] = root.children
  const matrix = new Matrix4(),
    rotation = new Quaternion(),
    size = new Vector3()
  const p = [new Vector3(), new Vector3(), new Vector3()]
  function step(t, hour, call = false, eye = visitor, staff = keeper) {
    update(t, eye, duskAt(hour), hour, call, staff)
    for (let i = 0; i < 3; i++) {
      pod.getMatrixAt(i, matrix)
      matrix.decompose(p[i], rotation, size)
    }
    return p
  }
  return { root, pod, glints, step }
}

test('A family shares one skinned foil and one wake, with stable near and distant index ranges', () => {
  for (const low of [false, true]) {
    const { root, pod, glints, step } = flight(low)
    assert.equal(root.children.length, 2)
    assert.equal(pod.count, 3)
    assert.ok(glints.isPoints)
    const g = pod.geometry
    const { position, normal, seal, mood } = g.attributes
    assert.equal(position.count, seal.count)
    assert.equal(mood.count, 3)
    assert.ok(normal.array.every(Number.isFinite))
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(g.index.array.every((i) => i < position.count))
    step(1, 14)
    assert.ok(root.visible && glints.visible)
    assert.equal(g.drawRange.count, g.userData.fine)
    assert.ok(g.drawRange.count / 3 <= (low ? 2400 : 5700))
    const matrix = new Matrix4(),
      size = new Vector3()
    pod.getMatrixAt(2, matrix)
    assert.ok(size.setFromMatrixScale(matrix).x < 0.6)
    step(2, 18, false, at(0, 1.6, 190))
    assert.equal(g.drawRange.count, g.userData.far)
    assert.ok(g.userData.far <= g.userData.fine / 4)
    assert.ok(!glints.visible)
    const version = pod.instanceMatrix.version
    step(2.01, 18, false, at(0, 1.6, 190))
    assert.equal(pod.instanceMatrix.version, version)
    step(5, 18, false, at(0, 1.6, 600))
    assert.ok(!root.visible)
    assert.equal(pod.instanceMatrix.version, version)
    step(6, 18)
    assert.equal(pod.geometry, g)
    assert.ok(root.visible && glints.visible)
  }
})

test('The day thermal gives way to two firefly gardens, a night spiral and a low pass to greet the astronomer', () => {
  const { step } = flight()
  let wide = 0,
    closest = Infinity,
    furthest = 0,
    dip = Infinity,
    alone = Infinity
  for (const hour of [12, 18, 21, 6, 6.5]) {
    for (let frame = 0; frame < 240; frame++) {
      const [west, east, calf] = step(
        3600 * hour + frame / 6,
        hour,
        false,
        visitor,
        hour === 6.5 ? null : keeper,
      )
      if (hour === 12) {
        wide = Math.max(wide, Math.abs(west.x))
        assert.ok(west.y > 18 && east.y > 18)
      } else if (hour === 18) {
        assert.ok(west.x < -9 && east.x > 9)
        assert.ok(west.y < 11 && east.y < 11)
      } else if (hour === 21) {
        const d = west.distanceTo(east)
        closest = Math.min(closest, d)
        furthest = Math.max(furthest, d)
        assert.ok(Math.abs(west.x + east.x) < 0.01)
        assert.ok(calf.distanceTo(west) < 15)
      } else if (hour === 6) dip = Math.min(dip, west.y)
      else alone = Math.min(alone, west.y)
    }
  }
  assert.ok(wide > 30 && furthest - closest > 8)
  assert.ok(dip < 8 && alone > 10)
})

test('A call brings the two adults and calf into the avenue, then releases them without a jump', () => {
  for (const dt of [1 / 12, 1 / 60]) {
    const { pod, step } = flight()
    const initial = step(0, 12)
    const prev = initial.map((p) => p.clone())
    for (let i = 1; i <= 26 / dt; i++) {
      const t = i * dt
      const rays = step(t, 12, t <= 17)
      for (const [k, p] of rays.entries()) {
        assert.ok(p.distanceTo(prev[k]) <= 13.01 * dt)
        prev[k].copy(p)
        if (t > 8 && t < 16) {
          assert.ok(p.y > 4 && p.y < 9 && p.z > 9 && p.z < 17)
          assert.ok(k === 2 ? Math.abs(p.x) < 2 : Math.sign(p.x) === (k === 0 ? -1 : 1))
          assert.ok(pod.geometry.attributes.mood.getZ(k) > 0.65)
        }
        if (t > 25) assert.ok(p.y > 18)
      }
    }
  }
})

test('The flight stays south of the dome through a full solar day and repeated approaches', () => {
  const { step } = flight(true)
  for (let i = 0; i < 14400; i++) {
    const positions = step(i / 10, i / 600, i % 1200 > 1030)
    for (let j = 0; j < 3; j++) {
      const p = positions[j]
      assert.ok(p.y > 4 && p.y < 34 && p.z > 8 && p.z < 32 && Math.abs(p.x) < 34)
      for (let k = 0; k < j; k++) assert.ok(p.distanceTo(positions[k]) > 1.75)
    }
  }
})

test('A passing broom lifts the family, and reversing the clock does not retain a stale wake', () => {
  const { step, glints } = flight()
  const [first] = step(10, 12)
  const height = first.y
  const broom = at(first.x, first.y, first.z)
  for (let i = 1; i < 15; i++) step(10 + i / 25, 12, false, broom)
  assert.ok(first.y > height + 1.4)
  const overhead = at(broom.x - moonsail.x, height + 2.65, broom.z - moonsail.z)
  step(10, 12, false, overhead)
  assert.ok(first.y < height - 2)
  step(0, 12)
  const seed = glints.geometry.attributes.seed
  for (let i = 0; i < seed.count; i++) assert.ok(seed.getZ(i) <= 0)
})

test('Reduced motion holds the pose between updates and removes the particle draw', (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'matchMedia', previous)
    else delete globalThis.matchMedia
  })
  globalThis.matchMedia = () => ({ matches: true })
  const { pod, glints, step } = flight()
  step(0, 12)
  const before = pod.instanceMatrix.array.slice()
  step(1, 12)
  assert.deepEqual(pod.instanceMatrix.array, before)
  assert.ok(!glints.visible)
  step(1.05, 12, true)
  assert.ok(pod.geometry.attributes.mood.getZ(0) > 0.64)
})
