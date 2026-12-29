import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Texture } from 'three'
import { orchard, obstacles, move, newPilot } from '../src/realm/valley.js'
import { orchard as grow } from '../src/realm/orchard.js'
import { pressStops, farmAction } from '../src/realm/orchard-life.js'
import { lastMile } from '../src/realm/last-mile.js'
import { starlight } from '../src/realm/starlight.js'

const start = (u, v) => ({
  ...newPilot(), x: orchard.x + u, y: orchard.y, z: orchard.z + v, onGround: true,
})
const distance = (p,v) => Math.hypot(p.x-v.x, p.z-v.z)
for (const low of [true,false]) {
  test('walk from the press around the mill supports to the trough · ' + (low ? 'low' : 'high'), () => {
    const { solids, lintels } = grow(orchard, low, new Texture(), new Texture())
    const world = obstacles(solids, lintels)
    const guide = lastMile(world)
    const target = pressStops[2]
    const settings = { places: new Set([orchard.id]), harvest: 'pressed', zh: false }
    // The original straight arrow runs into the square base of the screw
    // press when the player operates it from its east side.
    for (const dt of [1/60,1/24,1/10]) {
      const p = start(1.65,-0.68)
      const via = guide(p, target, 0)
      assert.ok(via?.points.length >= 2)
      assert.equal(via.points.at(-1),target)
      const scene = new Scene()
      const light = starlight({ world, low, scene })
      light.update(p, target, 1, dt, via)
      const { geometry } = scene.children[0]
      assert.ok(geometry.instanceCount > 0)
      let south = false, west = false
      const { spark } = geometry.attributes
      for (let n=0; n<geometry.instanceCount; n++) {
        if (spark.getZ(n) > orchard.z + 0.5) south = true
        if (spark.getX(n) < orchard.x - 3) west = true
        assert.ok(!world.blocked(spark.getX(n), orchard.y, spark.getZ(n), 0))
      }
      assert.ok(south && west)
      for (let frame=0; frame*dt<7 && distance(p,target)>2.2; frame++) {
        const leg = guide(p,target,frame*dt)
        const aim = leg?.points[0] ?? target
        p.yaw = Math.atan2(aim.x-p.x,p.z-aim.z)
        move(p,{forward:1},dt,world)
      }
      assert.equal(farmAction(settings,p),target.en)
      assert.ok(distance(p,target)<2.5)
      guide(p, null, 9)
    }
  })
}
test('direct routes and idle players do not rerun the search, blocked routes have a fixed ceiling', () => {
  let probes = 0
  const world = {
    barrier(x,y,z) {
      probes++
      return Math.abs(x - orchard.x) < 0.6
    },
    nearby: () => [],
  }
  const guide = lastMile(world)
  const p = start(4,1)
  assert.equal(guide(p,pressStops[0],0),undefined)
  assert.ok(probes < 20)
  const before = probes
  assert.equal(guide(p,pressStops[2],1),undefined)
  assert.ok(probes > before && probes < 10000)
  const initial = probes
  for (let i=0; i<900; i++) guide(p,pressStops[2],i/30+2)
  assert.equal(probes, initial)
  guide({...p, flying:true},pressStops[0],40)
  assert.equal(probes, initial)
})
