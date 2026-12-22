import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { canGreet, denFor, dens } from '../src/realm/encounters.js'
import { obstacles } from '../src/realm/valley.js'
import { wildSpirits } from '../src/realm/wild-spirits.js'

function visit(den, aspect = 1.6, world = obstacles([])) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(61, aspect)
  const settings = { friends: new Set(), chimes: new Set(), tasks: { [den.id]: 1 } }
  const engine = { scene, camera, world, low: true }
  const wild = wildSpirits(engine, settings)
  let time = 0
  function tick(distance, yaw = 0, dt = 1 / 60, third = false) {
    const p = { x: den.x, y: den.y, z: den.z + distance, yaw, third }
    engine.chasing = third
    camera.position.set(p.x, p.y + 1.68, p.z)
    camera.rotation.y = -yaw
    if (third) camera.translateZ(5.35)
    time += dt
    wild.update(p, dt, time)
    return scene.children.find((child) => child.isGroup)
  }
  return { scene, camera, settings, tick }
}

test('each species has a distinct patrol and stays near its original interaction point', () => {
  const profiles = new Set()
  for (const den of dens) {
    const { scene, settings, tick } = visit(den)
    let reach = 0,
      peak = 0
    for (let i = 0; i < 240; i++) {
      const root = tick(10)
      const { x, y, z } = root.position
      reach = Math.max(reach, Math.hypot(x - den.x, z - den.z))
      peak = Math.max(peak, y - den.y)
      assert.ok(y > den.y + 1 && y < den.y + 2.1)
    }
    assert.ok(reach < 0.85)
    profiles.add([reach.toFixed(2), peak.toFixed(2)].join(','))
    let meshes = 0
    scene.traverseVisible((o) => {
      if (o.isMesh) meshes++
    })
    assert.ok(meshes <= 4)
    assert.ok(canGreet(settings, den, { ...den, z: den.z + 4.79 }))
    assert.ok(!canGreet(settings, den, { ...den, z: den.z + 4.81 }))
  }
  assert.equal(profiles.size, dens.length)
})

test('a visitor makes room for a walk through its den on narrow and wide screens', () => {
  const den = denFor('lumen')
  for (const aspect of [0.46, 1.6]) {
    const { camera, tick } = visit(den, aspect)
    const root = tick(8)
    const last = new T.Vector3()
    for (let i = 0; i <= 240; i++) {
      last.copy(root.position)
      tick(8 - i * 0.05)
      assert.ok(root.position.distanceTo(camera.position) > 0.95)
      assert.ok(root.position.distanceTo(last) < 0.11)
      assert.ok(Math.hypot(root.position.x - den.x, root.position.z - den.z) < 2.1)
    }
    tick(0, 0, 0)
    last.copy(root.position)
    for (let i = 0; i < 60; i++) tick(0, Math.PI)
    assert.ok(Math.hypot(root.position.x - last.x, root.position.z - last.z) < 0.01)
  }
})

test('an obstacle blocks the sidestep and the visitor stays on the clear side', () => {
  const den = denFor('lumen')
  const world = obstacles([
    { x: den.x + 0.85, z: den.z - 1.8, bottom: den.y, top: den.y + 4, r: 0.5 },
  ])
  const { tick } = visit(den, 1.6, world)
  for (let i = 0; i < 180; i++) {
    const { position } = tick(Math.max(0, 5 - i * 0.05))
    assert.ok(!world.blocked(position.x, position.y - 0.52, position.z))
  }
  assert.ok(tick(0).position.x < den.x - 0.5)
})

test('the chase camera keeps a clear line of sight to the rider', () => {
  const { tick } = visit(denFor('owl'))
  const root = tick(-4, 0, 0, true)
  const crossing = root.scale.x
  tick(-4, Math.PI / 2, 1 / 60, true)
  assert.ok(crossing < root.scale.x / 5)
  assert.ok(root.scale.x > 1)
})

test('an approach prompts one greeting, then becoming ready prompts another reaction', () => {
  const { scene, tick, settings } = visit(denFor('lumen'))
  const root = tick(5)
  const badge = scene.children.find((o) => o.visible && o.isMesh)
  tick(5, 0, 0.48)
  assert.ok(root.rotation.x > 0.1)
  tick(5, 0, 0.6)
  tick(7)
  tick(5, 0, 0.48)
  assert.ok(Math.abs(root.rotation.x) < 0.001)
  settings.chimes.add('bridge')
  tick(5)
  tick(5, 0, 0.37)
  assert.ok(root.rotation.x > 0.1)
  assert.equal(badge.material.uniforms.shape.value, 1)
  assert.equal(badge.material.uniforms.tint.value.getHex(), 0xffd278)
})

test('flight gates stay visible independently of the cached, distance-limited skeleton', () => {
  const den = denFor('ray')
  const { scene, tick } = visit(den)
  assert.equal(tick(37), undefined)
  const gate = scene.children.find((o) => o.visible)
  assert.equal(gate.material.uniforms.shape.value, 2)
  assert.equal(gate.position.x, den.steps[0].x)
  const root = tick(31)
  const edge = root.scale.x
  tick(24)
  assert.ok(edge > 0 && edge < root.scale.x / 5)
  tick(37)
  assert.ok(gate.visible)
  assert.equal(root.parent, null)
  assert.equal(tick(12), root)
})

test('distant and rear views sample fewer poses while the path keeps moving', () => {
  const { tick } = visit(denFor('lumen'))
  const root = tick(8)
  const body = root.children.find((o) => o.isBone)
  function samples(distance, yaw) {
    const poses = new Set()
    const path = new Set()
    for (let i = 0; i < 60; i++) {
      tick(distance, yaw)
      poses.add(body.position.y)
      path.add(root.position.x)
    }
    assert.equal(path.size, 60)
    return poses.size
  }
  assert.equal(samples(8, 0), 60)
  assert.ok(samples(24, 0) <= 21)
  assert.ok(samples(8, Math.PI) <= 8)
  assert.equal(samples(8, 0), 60)
})
