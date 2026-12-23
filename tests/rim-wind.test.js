import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { rimWind } from '../src/realm/rim-wind.js'
import { radius, surface } from '../src/realm/valley.js'

test('ridge currents track the terrain in one batch and sleep in the interior', () => {
  for (const low of [true, false]) {
    const scene = new Scene()
    const wind = rimWind(scene, low)
    const [gust] = scene.children
    const points = gust.geometry.getAttribute('position')
    assert.equal(scene.children.length, 1)
    assert.equal(gust.material.forceSinglePass, true)
    assert.equal(gust.material.depthWrite, false)
    assert.ok(gust.geometry.index.count / 3 <= (low ? 1400 : 3700))
    wind.update(1, { x: 0, z: 0 })
    assert.equal(gust.visible, false)
    assert.equal(points.version, 0)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      const player = { x: Math.cos(a) * (radius - 11), z: Math.sin(a) * (radius - 11) }
      wind.update(2, player)
      assert.equal(gust.visible, true)
      const revision = points.version
      wind.update(3, { ...player, x: player.x + 0.05 })
      assert.equal(points.version, revision)
      assert.equal(gust.material.uniforms.clock.value, 3)
      let visible = 0
      for (let j = 0; j < points.count; j += 2) {
        const r = points.getX(j)
        const angle = points.getZ(j) * 2 * Math.PI
        assert.ok(r >= radius - 27 && r < radius + 4)
        if (points.getY(j) > surface(r * Math.cos(angle), r * Math.sin(angle))) visible++
      }
      assert.ok(visible > 0.9 * (points.count / 2))
    }
    wind.update(4, { x: 0, z: 78 })
    assert.equal(gust.visible, false)
    assert.equal(gust.material.uniforms.clock.value, 3)
  }
})

test('the west seam preserves ribbon elevations and animation phase in either direction', () => {
  const scene = new Scene()
  const wind = rimWind(scene, false)
  const { position, band } = scene.children[0].geometry.attributes
  wind.update(1, { x: -radius + 3, z: 0.01 })
  const west = position.clone()
  wind.update(1, { x: -radius + 3, z: -0.01 })
  for (let i = 0; i < position.count; i++) {
    assert.ok(Math.abs(position.getY(i) - west.getY(i)) < 0.001)
    const shift = (position.getZ(i) - west.getZ(i)) * band.getZ(i)
    assert.ok(Math.abs(shift - Math.round(shift)) < 0.0001)
  }
})
