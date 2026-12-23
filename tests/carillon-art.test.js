import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Texture, Vector3 } from 'three'
import { obstacles, skyline, surface } from '../src/realm/valley.js'
import { carillon } from '../src/realm/carillon.js'

const site = skyline.find((s) => s.id === 'carillon')
const { x, y, z } = site

test('Hushbell has a clear nave, open ringing circle and a hollow bell that is solid in flight', () => {
  const { group, solids, lintels } = carillon(site, true)
  const world = obstacles(solids, lintels)
  const clear = (u, v) =>
    assert.ok(!world.blocked(x + u, Math.max(y, surface(x + u, z + v)), z + v), `${u}, ${v}`)
  for (let v = -17; v <= site.entry + 8; v += 0.25) for (const u of [-1.45, 0, 1.45]) clear(u, v)
  for (let r = 1; r <= 4.2; r += 0.2)
    for (let i = 0; i < 72; i++) {
      const a = (i * Math.PI) / 36
      clear(r * Math.cos(a), r * Math.sin(a))
    }
  for (const side of [-1, 1]) {
    assert.ok(world.blocked(x + 8 * side, y + 2, z - 10.8))
    assert.ok(world.blocked(x + 8 * side, y + 12, z - 6.8))
    clear(8 * side, -6.8)
  }
  assert.ok(world.blocked(x, y + 5, z - 6.2))
  group.updateMatrixWorld(true)
  const shell = group.getObjectByName('The hollow bell')
  // An eye just inside the lip should see the bell crown overhead. From
  // inside, a horizontal ray must hit the inner wall on either side.
  const eye = new Vector3(x + 1, y + 5, z - 6.2)
  const crown = new Raycaster(eye, new Vector3(0, 1, 0)).intersectObject(shell, false)[0]
  assert.ok(crown.distance > 4 && crown.distance < 7)
  for (const sign of [-1, 1]) {
    const hit = new Raycaster(eye, new Vector3(sign, 0, 0)).intersectObject(shell, false)[0]
    assert.ok(Math.abs(hit.point.x - x) > 2.5 && Math.abs(hit.point.x - x) < 3)
  }
})

test('one ring swings the pendulum independently, lights the rose and dissipates without replacing buffers', () => {
  for (const low of [true, false]) {
    const { group, update } = carillon(site, low, new Texture(), new Texture())
    const shell = group.getObjectByName('The hollow bell')
    const tongue = group.getObjectByName('Crystal pendulum')
    const rose = group.getObjectByName('Rose of the north')
    const ripples = group.getObjectByName('Three overtones')
    const trim = group.getObjectByName('Saxifrage and fluting')
    const batches = new Map()
    let triangles = 0
    group.traverse((o) => {
      if (!o.isMesh) return
      batches.set(o, o.geometry)
      for (const attribute of Object.values(o.geometry.attributes))
        assert.ok(attribute.array.every(Number.isFinite))
      triangles += o.geometry.index.count / 3
    })
    assert.ok(triangles <= (low ? 22000 : 39000))
    assert.ok(batches.size <= 9)
    update(3, site, 0.6, false)
    const dim = rose.material.color.r
    assert.equal(ripples.visible, false)
    update(4, site, 0.6, true)
    update(4.25, site, 0.6, true)
    assert.ok(rose.material.color.r > dim)
    assert.ok(shell.rotation.z > 0.09)
    assert.ok(tongue.rotation.z < shell.rotation.z)
    assert.ok(ripples.visible)
    assert.equal(ripples.material.uniforms.age.value, 0.25)
    update(11, site, 0.6, true)
    assert.ok(Math.abs(shell.rotation.z) === 0)
    assert.ok(Math.abs(tongue.rotation.z) === 0)
    assert.ok(!ripples.visible)
    update(12, { ...site, x: x + 175 }, 0.6, true)
    assert.ok(!trim.visible)
    update(13, { ...site, x: x + 370 }, 0.6, true)
    assert.ok(!group.visible)
    update(14, site, 0.6, true)
    assert.ok(group.visible && trim.visible && !ripples.visible)
    for (const [o, g] of batches) assert.equal(o.geometry, g)
  }
})
test('an already lit abbey does not play the first awakening again', () => {
  const { group, update } = carillon(site, true)
  update(1, site, 1, true)
  assert.ok(!group.getObjectByName('Three overtones').visible)
})
