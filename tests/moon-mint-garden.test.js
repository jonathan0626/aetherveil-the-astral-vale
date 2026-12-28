import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { moonMintGarden } from '../src/realm/moon-mint.js'
import { moonMint } from '../src/realm/mint-site.js'
import { falls, newPilot, travel } from '../src/realm/valley.js'
import { padRadius } from '../src/realm/journey.js'

for (const low of [true, false]) {
  test(`Moon mint frames the path on ${low ? 'low' : 'high'} and sleeps at a distance`, () => {
    const group = new Group()
    group.position.copy(falls)
    const stone = []
    const update = moonMintGarden(
      group,
      low,
      { value: 0 },
      { value: 0 },
      {
        stone,
        rocks: [],
        add(batch, rock, tint, x, y, z, w, h) {
          assert.equal(batch, stone)
          assert.ok(y + h < 0.32 && Math.abs(x) - w > 1.5)
        },
      },
    )
    const pilot = newPilot()
    travel(pilot, falls)
    update(pilot)
    assert.equal(group.children.length, 1)
    const mint = group.children[0]
    assert.equal(mint.visible, true)
    assert.equal(mint.castShadow, false)
    const geo = mint.geometry
    assert.ok(geo.index.count / 3 < (low ? 6000 : 11000))
    for (const attr of Object.values(geo.attributes)) assert.ok(attr.array.every(Number.isFinite))
    const pt = new Vector3()
    const vertices = geo.attributes.position
    assert.ok(geo.index.array.every((i) => i < vertices.count))
    let heroHeight = 0
    for (let i = 0; i < vertices.count; i++) {
      pt.fromBufferAttribute(vertices, i).add(group.position)
      assert.ok(Math.abs(pt.x - falls.x) > 1.8)
      assert.ok(Math.hypot(pt.x - pilot.x, pt.z - pilot.z) > padRadius)
      assert.ok(pt.y > falls.y + 0.066)
      if (Math.hypot(pt.x - moonMint.x, pt.z - moonMint.z) < 0.2)
        heroHeight = Math.max(heroHeight, pt.y - moonMint.y)
    }
    assert.ok(heroHeight > 1.4 && heroHeight < 1.7)

    for (const [distance, visible] of [
      [60, true],
      [400, false],
      [60, false],
      [50, true],
    ]) {
      update({ x: falls.x + distance, y: falls.y, z: falls.z })
      assert.equal(mint.visible, visible)
      assert.equal(mint.geometry, geo)
    }
  })
}
