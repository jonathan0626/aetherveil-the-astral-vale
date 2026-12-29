import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, ShaderLib, Texture } from 'three'
import { createForest } from '../src/realm/forest.js'
import { prismRoad, skylineTrails } from '../src/realm/high-road.js'
import { canTravel, journey } from '../src/realm/journey.js'
import { journeys } from '../src/realm/journeys.js'
import { encodeJournal, readJournal } from '../src/realm/journal.js'
import { prismAqueduct, springWaymarks } from '../src/realm/prism-aqueduct.js'
import {
  atSpringPost, flowCount, nextSluice, openSluice, sluices, springGold, springPosts, springPrompt,
} from '../src/realm/prism-springs.js'
import { ridgeMarkers } from '../src/realm/skyline-lights.js'
import {
  aqueduct, heightAt, isClear, move, newPilot, obstacles, pathDistance, radius, springCover, surface, travel,
} from '../src/realm/valley.js'
import { forestCanvas } from './fixtures/forest-canvas.js'

const roads = skylineTrails.filter(prismRoad)
const state = (s = {}) => readJournal({ getItem: () => encodeJournal(s) }, 'zh-TW')
const local = (x, z) => ({ ...newPilot(), x: aqueduct.x + x, y: aqueduct.y, z: aqueduct.z + z })
const valve = (i) => local(sluices[i].x, sluices[i].z + 1.86)

test('three open approaches share a graded entrance and preserve their old junctions', () => {
  const starts = roads.filter((line) => !roads.some((spur) => spur.at(-1) === line[0]))
  assert.equal(starts.length, 3)
  for (const line of starts) assert.ok(skylineTrails.some((t) => t !== line && t.includes(line[0])))
  assert.equal(springCover(aqueduct.x, aqueduct.z), 1)
  for (const site of [[-770, -992], [-1170, 1000], [-731, -68], [0, 0]])
    assert.equal(springCover(...site), 0)
  const drops = ridgeMarkers().filter((m) => m.id === aqueduct.id)
  let length = 0
  for (const line of roads) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], dx = line[i][0] - x, dz = line[i][1] - z
      const span = Math.hypot(dx, dz), steps = Math.ceil(2 * span)
      length += span
      let previous = surface(x, z)
      for (let j = 1; j <= steps; j++) {
        const a = x + dx * j / steps, b = z + dz * j / steps
        const y = surface(a, b)
        assert.ok(Math.hypot(a, b) < radius - 50)
        assert.ok(Math.abs(y - previous) * steps < 0.105 * span)
        assert.ok(pathDistance(a, b) < 0.01)
        if (i > 5 && Math.hypot(a - aqueduct.x, b - aqueduct.z) > 84)
          assert.ok(drops.some((m) => (a - m.x) ** 2 + (b - m.z) ** 2 < 50 ** 2))
        previous = y
      }
    }
  }
  assert.ok(length > 3300)
})

test('junction signs point along each road and respond only on foot', () => {
  assert.equal(springPosts.length, 4)
  for (const low of [false, true]) {
    const { solids, group, update } = springWaymarks(low)
    const world = obstacles(solids)
    for (const post of springPosts) {
      const p = { ...newPilot(), x: post.x + 3.34 * Math.cos(post.yaw), z: post.z - 3.34 * Math.sin(post.yaw) }
      p.y = surface(p.x, p.z)
      assert.ok(atSpringPost(p))
      assert.equal(atSpringPost({ ...p, landing: true }), false)
      assert.equal(atSpringPost({ ...p, flying: true }), false)
      assert.equal(atSpringPost({ ...p, y: p.y + 3 }), false)
      assert.ok(world.blocked(post.x, post.y, post.z))
      assert.ok(!world.blocked(p.x, p.y, p.z))
      assert.ok(pathDistance(p.x + 5 * Math.sin(post.yaw), p.z + 5 * Math.cos(post.yaw)) < 0.01)
      update(1, p)
      const visible = group.children.filter((c) => c.visible)
      assert.equal(visible.length, 1)
      assert.equal(visible[0].geometry, group.children[0].geometry)
    }
    update(2, newPilot())
    assert.equal(group.visible, false)
    assert.equal(atSpringPost(newPilot()), false)
  }
})

test('walk every western pass into the plaza with both forest tiers and pass beneath the arches', (t) => {
  forestCanvas(t)
  for (const low of [false, true]) {
    const hall = prismAqueduct(aqueduct, low, new Texture(), new Texture())
    const forest = createForest(new Scene(), { low, heightAt, isClear })
    const posts = springWaymarks(low)
    const world = obstacles([...hall.solids, ...forest.solids, ...posts.solids], hall.lintels)
    for (const line of roads) {
      const [x, z] = line[0]
      const p = { ...newPilot(), x, z, y: surface(x, z) }
      const fork = roads.find((l) => l[0] === line.at(-1))
      for (const [a, b] of [...line.slice(1), ...(fork?.slice(1) || []),
        [aqueduct.x, aqueduct.z + aqueduct.entry], [aqueduct.x, aqueduct.z]]) {
        const remaining = () => Math.hypot(a - p.x, b - p.z)
        for (let step = 0; remaining() > 0.46 && step < 215; step++) {
          p.yaw = Math.atan2(a - p.x, p.z - b)
          move(p, { forward: 1, fast: true }, 0.071, world)
          assert.ok(p.onGround, 'lost ground ' + JSON.stringify(p))
          assert.ok(pathDistance(p.x, p.z) < 1.18, 'off trail ' + [a, b, p.x, p.z, pathDistance(p.x, p.z)])
        }
        assert.ok(remaining() <= 0.46, 'road blocked at ' + p.x + ',' + p.z)
      }
    }
    const blocked = (x, z, h = 0) => world.blocked(aqueduct.x + x, aqueduct.y + h, aqueduct.z + z)
    for (const v of sluices) {
      assert.ok(blocked(v.x, v.z))
      assert.ok(!blocked(v.x, v.z + 1.8))
    }
    for (const side of [-1, 1]) {
      for (let z = -20; z < 2; z += 0.25) {
        assert.ok(!blocked(20.8 * side, z))
        assert.ok(!blocked(20.8 * side, z, 7))
      }
      assert.ok(blocked(side * 15.6, -15.5))
      assert.ok(blocked(side * 20.8, -15.5, 11))
      assert.ok(!blocked(side * 18.2, -15.5, 13.2))
    }
    assert.ok(blocked(0, -11.6, 5))
    assert.ok(blocked(0, -10.5))
    assert.ok(!blocked(0, -11.6, 12))
  }
})

test('discovery requires landing and the 3 valves can be used in any order exactly once', () => {
  for (const first of [0, 1, 2]) for (const second of [0, 1, 2]) {
    if (second === first) continue
    let s = state({ progress: { coins: 57 } })
    const p = newPilot()
    travel(p, aqueduct)
    const q = journey(s)
    assert.equal(p.z, aqueduct.z + aqueduct.entry)
    for (const pose of [{ flying: true }, { landing: true }, { onGround: false }, { y: p.y + 2 }]) {
      assert.equal(q.tick({ ...p, ...pose }, 1), null)
      assert.equal(canTravel(s, aqueduct), false)
    }
    assert.equal(openSluice(s, valve(first)), undefined)
    assert.equal(q.tick(p, 2)?.site, aqueduct)
    assert.equal(canTravel(s, aqueduct), true)
    assert.equal(openSluice(s, p), undefined)
    for (const pose of [{ court: true }, { landing: true }, { flying: true }, { onGround: false }, { y: p.y + 6 }])
      assert.equal(openSluice(s, { ...valve(first), ...pose }), undefined)
    let n = 0
    for (const i of [first, second, 3 - first - second]) {
      const near = valve(i)
      assert.match(springPrompt(s, near), /開啟/)
      assert.match(springPrompt({ ...s, zh: false }, near), /^Open /)
      assert.equal(openSluice(s, near), sluices[i])
      assert.equal(openSluice(s, near), undefined)
      s = state(s)
      assert.equal(flowCount(s.sluices), ++n)
      assert.equal(s.progress.coins, 57 + (n === 3 ? springGold : 0))
    }
    assert.equal(nextSluice(s, p), undefined)
    for (const i of [0, 1, 2]) assert.equal(openSluice(s, valve(i)), undefined)
  }
})

test('full purses preserve the last gate and old or unrelated slots never inherit progress', () => {
  for (const mask of [0, -1, 8, 2.1, '7', true, {}, null])
    assert.equal(state({ places: ['aqueduct'], sluices: mask }).sluices, undefined)
  assert.equal(state({ sluices: 7 }).sluices, undefined)
  const s = state({ places: ['aqueduct'], sluices: 5, progress: { coins: 999999 } })
  assert.equal(openSluice(s, valve(1)), false)
  assert.equal(s.sluices, 5)
  assert.equal(s.progress.coins, 999999)
  s.progress.coins -= springGold
  assert.equal(openSluice(s, valve(1)), sluices[1])
  assert.equal(s.progress.coins, 999999)
  const map = new Map()
  const storage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) }
  const first = journeys(storage)
  assert.ok(first.save(s))
  assert.ok(first.select(first.list()[1], s, 'Other'))
  const second = journeys(storage)
  assert.equal(second.readSettings('en').sluices, undefined)
  assert.ok(second.select(second.list()[0], s))
  const again = journeys(storage).readSettings('en')
  assert.equal(again.sluices, 7)
  assert.equal(openSluice(again, valve(0)), undefined)
})

test('water, detail and mist use fixed buffers and wake at the saved flow level', () => {
  for (const low of [true, false]) {
    const region = prismAqueduct(aqueduct, low, new Texture(), new Texture())
    const { group, update } = region
    const mesh = (n) => group.getObjectByName('Prism · ' + n)
    const shader = { ...ShaderLib.basic, uniforms: {} }
    mesh('Spillways').material.onBeforeCompile(shader)
    const { flow } = shader.uniforms
    const buffers = group.children.map((m) => m.geometry.uuid)
    assert.ok(group.children.length <= 7)
    const triangles = group.children.reduce((a, m) => a + (m.geometry.index?.count || 0) / 3, 0)
    assert.ok(triangles < (low ? 41000 : 62000))
    for (let pass = 0; pass < 24; pass++) {
      update(25 * pass, { x: 0, z: 0 }, 0.9, 0)
      assert.equal(group.visible, false)
      update(25 * pass + 1, local(0, 350), 0.9, 5)
      assert.equal(group.visible, true)
      for (const n of ['Mosaic', 'Spray', 'Spillways']) assert.equal(mesh(n).visible, false)
      update(25 * pass + 2, local(0, 14), 0.9, 5)
      assert.deepEqual(flow.value.toArray(), [1, 0, 1])
      for (const n of ['Mosaic', 'Spray', 'Spillways']) assert.equal(mesh(n).visible, true)
      const turn = mesh('Mill wheel').rotation.z
      update(25 * pass + 2, local(0, 14), 0.9, 5)
      assert.equal(mesh('Mill wheel').rotation.z, turn)
    }
    const birds = mesh('Swifts')
    assert.equal(birds.visible, false)
    update(630, local(0, 14), 0.4, 7)
    update(631, local(0, 14), 0.4, 7)
    assert.equal(birds.visible, true)
    assert.equal(birds.count, low ? 2 : 4)
    const version = birds.instanceMatrix.version
    update(631, local(0, 14), 0.4, 7)
    assert.equal(birds.instanceMatrix.version, version)
    update(632, local(0, 160), 0.4, 7)
    assert.equal(birds.visible, false)
    assert.equal(birds.instanceMatrix.version, version)
    update(633, local(0, 14), 0.4, 0)
    update(634, local(0, 14), 0.4, 0)
    assert.deepEqual(flow.value.toArray(), [0, 0, 0])
    for (const n of ['Spray', 'Swifts', 'Spillways']) assert.equal(mesh(n).visible, false)
    assert.equal(mesh('Mill wheel').rotation.z, 0)
    update(635, local(0, 14), 0.4, 2)
    assert.ok(flow.value.y > 0 && flow.value.x === 0 && flow.value.z === 0)
    assert.ok(mesh('Mill wheel').rotation.z < 0)
    assert.deepEqual(group.children.map((m) => m.geometry.uuid), buffers)
  }
})
