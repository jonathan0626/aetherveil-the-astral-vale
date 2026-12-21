import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3, OrthographicCamera } from 'three'
import { effects } from '../src/view/effects.js'
import { createFlight } from '../src/flight/index.js'

function setup() {
  const scene = new Scene(),
    title = new Scene(),
    camera = new OrthographicCamera()
  camera.position.set(0, 16, 12)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  const fx = effects(scene, title)
  const draw = (f, dt, reduced = false) =>
    fx.update(f, camera, f?.elapsed ?? 0, dt, new Vector3(), 1, reduced)
  return { scene, title, fx, draw }
}

test('effect batches are reused across title, race, pickup and free flight', () => {
  const { scene, title, draw, fx } = setup()
  const f = createFlight('free')
  draw(null, 0)
  const gate = title.getObjectByName('Star gate')
  assert.equal(gate.children.length, 2)
  draw(f, 1 / 60)
  const stars = scene.getObjectByName('Star hunt')
  assert.equal(stars.count, 12)
  f.stars[0].collected = true
  fx.pickup(f)
  draw(f, 1 / 60)
  assert.equal(stars.count, 11)
  const points = scene.getObjectByName('Stardust')
  assert.ok(points.geometry.drawRange.count > 34)
  assert.ok(points.geometry.drawRange.count <= points.geometry.attributes.position.count)
  draw(f, 0, true)
  assert.ok(points.geometry.drawRange.count < 34)
  draw(createFlight('orbit'), 0)
  assert.equal(gate.parent, scene)
  assert.equal(gate.visible, true)
  assert.equal(stars.visible, false)
  draw(null, 0)
  assert.equal(gate.parent, title)
  assert.equal(scene.getObjectByName('Stardust'), undefined)
})

test('stardust is sampled by time and clears on reset or reduced motion', () => {
  function span(rate) {
    const { draw, scene, fx } = setup()
    const f = createFlight('orbit')
    for (let i = 0; i <= rate; i++) {
      f.elapsed = i / rate
      f.x = (4 * i) / rate
      f.speed = 4
      f.yaw = Math.PI / 2
      draw(f, 1 / rate)
    }
    const ribbon = scene.getObjectByName('Stardust ribbon')
    const vertices = ribbon.geometry.attributes.position
    const length = vertices.getX(0) - vertices.getX(vertices.count - 1)
    assert.ok(ribbon.visible)
    assert.ok(vertices.array.every(Number.isFinite))
    draw(f, 0, true)
    assert.equal(ribbon.visible, false)
    fx.reset()
    draw(f, 0)
    assert.equal(ribbon.visible, false)
    return length
  }
  const low = span(30),
    high = span(144)
  assert.ok(low > 2.2 && low < 2.45)
  assert.ok(Math.abs(low - high) < 0.01)
})
