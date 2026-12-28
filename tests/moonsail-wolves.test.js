import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Texture } from 'three'
import { moonsail, obstacles, surface } from '../src/realm/valley.js'
import { moonsail as observatory } from '../src/realm/moonsail.js'
import { moonsailRoad, skylineTrails } from '../src/realm/high-road.js'
import { advanceBeast, createWildlife, moonCall, provoke } from '../src/realm/wildlife.js'
import { groundArt } from '../src/realm/ground-art.js'

const { solids, lintels } = observatory(moonsail, true, new Texture(), new Texture())
const field = obstacles(solids, lintels)
const at = (x, z) => ({ x: moonsail.x + x, y: moonsail.y, z: moonsail.z + z })
const terrace = at(0, moonsail.entry)

function patrol(hour = 17) {
  const herd = createWildlife()
  const wolves = herd.filter((e) => e.home.habitat === 'moonrise')
  assert.equal(wolves.length, 2)
  assert.equal(herd[wolves[0].neighbour], wolves[1])
  assert.equal(herd[wolves[1].neighbour], wolves[0])
  const events = []
  const seen = new Set()
  let time = 0
  const sound = (type, e) => events.push({ type, time, e })
  function run(seconds, player = terrace) {
    for (let i = 0; i < seconds * 20; i++) {
      time += 0.05
      for (const e of wolves) {
        advanceBeast(
          e,
          field,
          player,
          player,
          time,
          0.05,
          false,
          () => false,
          () => {},
          () => false,
          sound,
          hour,
          herd[e.neighbour],
        )
        seen.add(e.activity)
        assert.ok(!field.blocked(e.x, e.floor, e.z))
      }
    }
  }
  return { herd, wolves, run, events, seen }
}

test('Both Moonsail roads, the landing and the easternmost prism interaction stay outside wolf range', () => {
  const { run, wolves } = patrol(21)
  const trails = skylineTrails.filter(moonsailRoad)
  assert.equal(trails.length, 2)
  for (const e of wolves) {
    assert.equal(e.species, 'frost')
    const { x, z, dz } = e.home
    for (let i = -8; i <= 8; i++) {
      const pz = z + (dz * i) / 8
      assert.equal(surface(x, pz), moonsail.y)
      assert.ok(!field.blocked(x, moonsail.y, pz))
      assert.ok(x - moonsail.x - 13 > 17)
      for (const road of trails) {
        for (let j = 1; j < road.length; j++) {
          const [ax, az] = road[j - 1],
            [bx, bz] = road[j]
          const dx = bx - ax,
            dd = bz - az
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (pz - az) * dd) / (dx * dx + dd * dd)))
          assert.ok(Math.hypot(ax + dx * t - x, az + dd * t - pz) > 22)
        }
      }
    }
  }
  for (const p of [terrace, at(-10, 5), at(0, 1.7), at(10, 5), at(13, 3)]) {
    run(12, p)
    assert.ok(wolves.every((e) => !e.hunting))
  }
})

test('The procession elicits one north-south exchange, then normal rest or hunting resumes', () => {
  for (const hour of [17, 22]) {
    const { herd, wolves, run, events, seen } = patrol(hour)
    assert.equal(moonCall(herd), true)
    assert.ok(herd.every((e) => !e.response || wolves.includes(e)))
    run(1.5)
    assert.ok(wolves.every((e) => e.activity === 'listen' && Math.sin(e.yaw) < -0.7))
    assert.equal(moonCall(herd), false)
    run(5.5)
    assert.deepEqual(
      events.map((e) => e.type),
      ['call', 'call'],
    )
    assert.deepEqual(
      events.map((e) => e.e),
      wolves,
    )
    assert.ok(events[1].time - events[0].time > 1.9)
    run(22)
    assert.ok(seen.has(hour === 17 ? 'rest' : 'sniff'))
    assert.ok(wolves.every((e) => !e.hunting && !e.ranger && !e.response))
    assert.ok(moonCall(herd))
  }
})

test('The call never overrides a chase, an injury, an offscreen exit or a missing partner', () => {
  for (const patch of [
    { alive: false },
    { frozen: 2 },
    { charge: 0.25 },
    { returning: true },
    { lunge: 0.2 },
    { hunting: true },
  ]) {
    const {
      herd,
      wolves: [a, b],
    } = patrol()
    Object.assign(a, patch)
    assert.ok(!moonCall(herd) && !b.response)
  }
  const {
    herd,
    wolves: [a, b],
    run,
    events,
  } = patrol()
  a.hp -= 16
  assert.ok(moonCall(herd))
  run(0.2, at(180, 0))
  assert.ok(!a.response && !b.response && a.hp === a.maxHp - 16)
  assert.ok(moonCall(herd))
  run(2)
  provoke(a)
  run(4)
  assert.ok(a.hunting && !a.response && !b.response && !events.length)
  assert.equal(moonCall(herd), false)
  const second = patrol()
  assert.ok(moonCall(second.herd))
  second.run(0.3, at(28, 0))
  assert.ok(second.wolves.every((e) => e.hunting && !e.response))
})

test('Moonsail uses the shared wolf batch and releases both draws outside the clearing', () => {
  const { wolves: wildlife } = patrol()
  const root = new Group()
  const render = groundArt(root, true)
  render(2, { wildlife }, terrace)
  assert.equal(root.getObjectByName('frost prowlers').count, 2)
  render(3, { wildlife }, at(180, 0))
  assert.ok(root.children.every((e) => !e.visible))
})
