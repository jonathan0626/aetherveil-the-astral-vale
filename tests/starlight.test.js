import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { starlight } from '../src/realm/starlight.js'
import { newPilot, obstacles, surface } from '../src/realm/valley.js'
import { denFor } from '../src/realm/encounters.js'

const target = { type: 'den', x: 0, y: 5, z: -62, hue: 0x69fbe0 }

function setup(world = obstacles([]), low = false) {
  const scene = new T.Scene()
  const guide = starlight({ scene, world, low })
  const [mesh] = scene.children
  const { geometry } = mesh
  const { spark, glow } = geometry.attributes
  const points = () =>
    Array.from({ length: geometry.instanceCount }, (_, i) => ({
      x: spark.getX(i),
      y: spark.getY(i),
      z: spark.getZ(i),
      power: glow.getX(i),
      head: glow.getY(i) === 1,
    }))
  return { ...guide, mesh, scene, geometry, points }
}

test('each quality uses a single instanced quad batch and recycles its buffer while tracking', () => {
  for (const low of [true, false]) {
    let checks = 0
    const g = setup(
      {
        blocked() {
          checks++
          return false
        },
      },
      low,
    )
    const p = newPilot()
    const { mesh, geometry } = g
    assert.equal(mesh.visible, false)
    assert.ok(mesh.material.depthTest)
    assert.equal(mesh.material.depthWrite, false)
    assert.ok(geometry.isInstancedBufferGeometry)
    assert.equal(geometry.index.count, 6)
    const { data } = geometry.attributes.spark
    assert.ok(data.count <= (low ? 50 : 90))
    for (let i = 0; i < 120; i++) {
      g.update(p, target, i / 60, 1 / 60)
      assert.ok(mesh.visible && geometry.instanceCount <= data.count)
      assert.equal(geometry.attributes.spark.data, data)
    }
    assert.ok(checks > 0 && checks <= 30)
    assert.equal(g.scene.children.length, 1)
    const version = data.version
    g.update(p, target, 119 / 60, 1 / 60)
    assert.equal(data.version, version)
    g.update(p, null, 3, 1 / 60)
    assert.equal(mesh.visible, false)
    assert.equal(geometry.instanceCount, 0)
    g.update(p, target, 4, 1 / 60)
    assert.ok(mesh.visible)
    g.hide()
    assert.equal(mesh.visible, false)
  }
})

test('comets lead away from the walker, stay near the ground and fade on arrival', () => {
  const g = setup(),
    p = newPilot()
  g.update(p, target, 0, 0)
  const start = g.points().find((s) => s.head)
  g.update(p, target, 0.16, 0.16)
  assert.ok(g.points().find((s) => s.head).z < start.z)
  for (const s of g.points()) {
    assert.ok(p.z - s.z > 1 && p.z - s.z <= 12)
    const lift = s.y - surface(s.x, s.z)
    assert.ok(lift > 0.3 && lift < 0.9)
  }
  const fox = { ...target, hue: denFor('fox').hue, z: p.z - 5 }
  g.update(p, fox, 0, 0)
  assert.equal(g.mesh.material.uniforms.tint.value.getHex(), fox.hue)
  assert.ok(g.mesh.visible && g.points().every((s) => s.power < 0.1))
  g.update(p, { ...fox, z: p.z - 4.7 }, 0, 0)
  assert.equal(g.mesh.visible, false)
})

test('a wall clips the trail and a low lintel can completely block it', () => {
  const p = newPilot()
  const wall = { x: 0, z: 73, r: 0.55, top: 10 }
  const g = setup(obstacles([wall]))
  g.update(p, target, 0, 0)
  assert.ok(g.mesh.visible && g.points().every((s) => s.z > wall.z + wall.r))
  const beam = { x: 0, z: 77, w: 3, d: 0.3, bottom: 5.9, top: 7 }
  const b = setup(obstacles([], [beam]))
  b.update(p, target, 0, 0)
  assert.equal(b.mesh.visible, false)
})

test('a short waypoint has tapered links that end on the same comet in both quality modes', () => {
  for (const low of [true, false]) {
    const g = setup(obstacles([]), low)
    const p = newPilot()
    const turn = { type: 'path', x: p.x, z: p.z - 4, y: p.y }
    g.update(p, turn, 0, 0)
    const { link, spark } = g.geometry.attributes
    assert.equal(link.data, spark.data)
    const samples = g.points()
    let linked = 0
    for (let i = 0; i < samples.length; i++) {
      const dx = link.getX(i), dy = link.getY(i), dz = link.getZ(i)
      if (Math.hypot(dx, dy, dz) === 0) continue
      linked++
      const a = samples[i], b = samples[i - 1]
      assert.ok(!a.head && dz < 0 && b.z >= turn.z)
      assert.ok(Math.hypot(a.x + dx - b.x, a.y + dy - b.y, a.z + dz - b.z) < 0.00001)
    }
    assert.ok(linked > 2)
    g.update(p, { ...turn, z: p.z - 1.9 }, 1, 0)
    assert.equal(g.mesh.visible, false)
  }
})

test('the camera can cull a trail behind the player, even far from the world origin', () => {
  const g = setup()
  const p = newPilot()
  const camera = new T.PerspectiveCamera(61, 1.5, 0.055, 1260)
  camera.position.set(p.x, p.y + 1.68, p.z)
  const visible = () => {
    camera.updateMatrixWorld()
    const projection = new T.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    )
    return new T.Frustum().setFromProjectionMatrix(projection).intersectsObject(g.mesh)
  }
  g.update(p, target, 0, 0)
  assert.ok(g.mesh.frustumCulled && visible())
  camera.rotation.y = Math.PI
  assert.equal(visible(), false)
  g.update(p, { ...target, z: p.z + 16 }, 0, 0)
  assert.ok(visible())
})

test('flight guidance rises to an overhead ring and clears at the flight radius', () => {
  const ring = denFor('ray').steps[0]
  const p = { ...newPilot(), x: ring.x, z: ring.z, y: ring.y - 6, flying: true }
  const g = setup()
  g.update(p, ring, 0, 0)
  assert.ok(g.mesh.visible && g.points().some((s) => s.y > ring.y))
  assert.ok(g.points().every((s) => s.y > p.y && s.y < ring.y + 1.3))
  p.y = ring.y - 3.5
  g.update(p, ring, 0, 0)
  assert.equal(g.mesh.visible, false)
})
