import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { lanternPaths } from '../src/realm/lantern-paths.js'
import { ridgeMarkers, skylineLights } from '../src/realm/skyline-lights.js'
import { halls, landmarks, pathDistance, retreats, ridgeSites, surface } from '../src/realm/valley.js'

test('crest lights mark the shoulder without obstructing a fork or entering a clearing', () => {
  const markers = ridgeMarkers()
  const clearings = [...landmarks, ...halls, ...retreats]
  for (const [i, mark] of markers.entries()) {
    const { x, y, z } = mark
    const d = pathDistance(x, z)
    assert.ok(d >= 2.65 && d < 3.01)
    assert.equal(y, surface(x, z))
    for (const site of clearings) assert.ok(Math.hypot(site.x - x, site.z - z) >= 42)
    for (let j = 0; j < i; j++) assert.ok(Math.hypot(markers[j].x - x, markers[j].z - z) >= 18)
  }
  for (const site of ridgeSites) assert.ok(markers.filter((m) => m.id === site.id).length >= 20)
})

test('ridge lights swap motifs on teleport, without streaming transforms as dusk falls', () => {
  for (const low of [false, true]) {
    const scene = new Group()
    const update = skylineLights(scene, low)
    for (const site of ridgeSites) {
      update(site, 0)
      const pair = scene.children.filter((o) => o.visible)
      assert.equal(pair.length, 2)
      assert.ok(pair.every((m) => m.name.startsWith(site.id) && m.isInstancedMesh))
      const [frame, bulb] = pair
      assert.equal(frame.count, bulb.count)
      assert.ok(frame.count > 0)
      const day = bulb.material.color.r
      const version = frame.instanceMatrix.version
      update(site, 1)
      assert.equal(frame.instanceMatrix.version, version)
      assert.ok(bulb.material.color.r > day)
    }
    for (const m of ridgeMarkers()) {
      update(m, 1)
      const visible = scene.children.filter((o) => o.visible)
      assert.ok(visible.length <= 4)
      const triangles = visible.reduce((sum, o) => sum + (o.geometry.index.count / 3) * o.count, 0)
      assert.ok(triangles > 0 && triangles < (low ? 6000 : 15000))
    }
    update({ x: 0, z: 0 }, 1)
    assert.ok(scene.children.every((o) => !o.visible))
  }
})

test('the outdoor lighting pass includes ridge lamps', () => {
  const scene = new Group()
  const update = lanternPaths(scene, true)
  for (const site of ridgeSites) {
    update(0, new Vector3().copy(site), {}, 1)
    assert.ok(scene.getObjectByName(site.id + ' • trail glass').visible)
  }
})
