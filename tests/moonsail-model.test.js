import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { moonsail as observatory } from '../src/realm/moonsail.js'
import { moonsail, newPilot, obstacles, travel } from '../src/realm/valley.js'
import { streetLife } from '../src/realm/street-life.js'
import { instrument, lightPrism, prismLights } from '../src/realm/star-watch.js'

const scene = (low) => observatory(moonsail, low, new Texture(), new Texture())
function point(x, z) {
  return { ...newPilot(), x: moonsail.x + x, y: moonsail.y, z: moonsail.z + z }
}
for (const low of [true, false]) {
  const tier = low ? 'Mobile' : 'High'
  test(
    tier +
      ' Moonsail keeps the three instruments accessible on foot and Luma clear of the lanterns',
    () => {
      const { solids, lintels } = scene(low)
      const court = obstacles(solids, lintels)
      function blocked(x, z, h = 0) {
        return court.blocked(moonsail.x + x, moonsail.y + h, moonsail.z + z)
      }
      const p = newPilot()
      travel(p, moonsail)
      assert.equal(p.z, moonsail.z + moonsail.entry)
      assert.ok(blocked(0, -16))
      assert.ok(blocked(0, 0))
      for (let x = -10; x <= 10; x += 0.5) {
        for (let z = 5.5; z <= 11; z += 0.5) assert.ok(!blocked(x, z))
      }
      for (let z = 1.5; z <= moonsail.entry; z += 0.5) {
        assert.ok(!blocked(0, z))
        for (let x = -22; x <= 22; x++) assert.ok(!blocked(x, z, 5), 'sky lane ' + x + ',' + z)
      }
      const s = { chart: 'chart', places: new Set([moonsail.id]), met: ['luma'] }
      for (const side of [-1, 1]) {
        assert.ok(blocked(10 * side, 3))
        const at = point(10 * side, 4.7)
        assert.ok(!court.blocked(at.x, at.y, at.z))
        assert.equal(instrument(s, at), side < 0 ? 'west' : 'east')
        assert.ok(lightPrism(s, at))
      }
      assert.equal(instrument(s, point(0, 1.7)), 'focus')
      const life = streetLife()
      const keeper = life.walkers.find((a) => a.id === 'luma')
      const positions = new Set()
      const visitor = point(0, 8.2)
      for (let i = 0; i < 1200; i++) {
        life.update(22 + i / 600, visitor, 0.1, court)
        assert.ok(!court.blocked(keeper.x, keeper.y, keeper.z))
        if (keeper.activity === 'work') positions.add(keeper.x - moonsail.x)
      }
      assert.deepEqual(positions, new Set([-10, 0, 10]))
    },
  )

  test(
    tier +
      ' Moonsail restores each visible signal independently and reuses both orbits across LOD changes',
    () => {
      const { group, update } = scene(low)
      const find = (name) => group.getObjectByName('Moonsail · ' + name)
      const on = () => ['west', 'east', 'zenith'].filter((n) => find(n).visible)
      const look = (time, x, chart) => update(time, point(x, 7), 1, prismLights({ chart }))
      const meshes = group.children.map((c) => c.geometry)
      for (const g of meshes) {
        for (const attribute of Object.values(g.attributes))
          assert.ok(attribute.array.every(Number.isFinite))
        if (g.index) assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
      }
      const cost = (count, limit) => {
        const visible = group.children.filter((o) => o.visible)
        assert.equal(visible.length, count)
        const tris = visible.reduce((n, m) => n + (m.geometry.index?.count ?? 0) / 3, 0)
        assert.ok(tris < limit, 'Moonsail triangle count ' + tris)
      }
      for (const [chart, active] of [
        ['chart', []],
        ['east', ['east']],
        ['west', ['west']],
        ['ready', ['west', 'east']],
        ['called', ['west', 'east', 'zenith']],
        ['kept', ['west', 'east', 'zenith']],
      ]) {
        look(2, 0, chart)
        assert.deepEqual(on(), active)
        cost(6 + active.length, low ? 27000 : 36000)
      }
      const a = find('inner orbit'),
        b = find('outer orbit')
      const priorA = a.rotation.z,
        priorB = b.rotation.z
      look(3, 0, 'kept')
      assert.ok(a.rotation.z > priorA && b.rotation.z < priorB)
      look(4, 100, 'ready')
      assert.ok(!a.visible && !b.visible)
      assert.deepEqual(on(), ['west', 'east'])
      look(5, 201, 'called')
      cost(2, low ? 12000 : 15500)
      look(6, 548, 'called')
      assert.ok(!group.visible)
      look(7, 526, 'called')
      assert.ok(!group.visible)
      look(8, 2, 'west')
      assert.ok(group.visible)
      assert.deepEqual(on(), ['west'])
      for (const [i, child] of group.children.entries()) assert.equal(child.geometry, meshes[i])
    },
  )
}

test('Switching quality keeps the same physical Moonsail layout', () => {
  const low = scene(true),
    high = scene(false)
  assert.deepEqual(low.solids, high.solids)
  assert.deepEqual(low.lintels, high.lintels)
})
