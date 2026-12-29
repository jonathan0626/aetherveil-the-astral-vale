import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { forestCanvas } from './fixtures/forest-canvas.js'
import { cloudloom, silkFord, surface, heightAt, isClear, move, newPilot, obstacles, pathDistance, radius, travel } from '../src/realm/valley.js'
import { cloudRoad, skylineTrails } from '../src/realm/high-road.js'
import { planTrail } from '../src/realm/trail-route.js'
import { createForest } from '../src/realm/forest.js'
import { cloudloomSpire } from '../src/realm/cloudloom-art.js'
import { silkMill } from '../src/realm/silk-mill.js'
import { windChimes } from '../src/realm/wind-chimes.js'
import { windPrompt, windBells, weave, notesLit, returnSpool } from '../src/realm/windweave.js'
import { canTravel, journey } from '../src/realm/journey.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'

const state = (data = {}) => readJournal({ getItem: () => encodeJournal(data) }, 'zh-TW')
const found = { places: [cloudloom.id] }
const at = (point, offset = 1.6) => ({ ...newPilot(), x: point.x, z: point.z + offset, y: point.y })
const ring = (s, i) => weave(s, at(windBells[i]))

test('follow the lit road through the silk mill to a clear landing with both forest tiers', t => {
  forestCanvas(t)
  const [first, last] = skylineTrails.filter(cloudRoad)
  assert.equal(first.at(-1), last[0])
  assert.ok(skylineTrails.some(line => line !== first && line.includes(first[0])))
  const start = { ...newPilot(), x: first[0][0], z: first[0][1], y: first[0][2] }
  const path = planTrail(start, cloudloom)
  assert.ok(path.length > 1040 && path.length < 1250)
  assert.ok(path.points.some(p => Math.hypot(p.x-silkFord.x, p.z-silkFord.z) < 12))
  for (const low of [false,true]) {
    const mill = silkMill(silkFord,low)
    const tower = cloudloomSpire(cloudloom,low)
    const bells = windChimes(cloudloom,low)
    const forest = createForest(new Scene(), { low, heightAt, isClear })
    const world = obstacles([...mill.solids, ...tower.solids, ...bells.solids, ...forest.solids],
      [...mill.lintels, ...tower.lintels])
    const p = { ...start }
    for (const point of path.points) {
      const left = () => Math.hypot(point.x - p.x, point.z - p.z)
      for (let i = 0; i < 240 && left() > .46; i++) {
        p.yaw = Math.atan2(point.x - p.x, p.z - point.z)
        move(p, { forward: 1, fast: true }, .071, world)
        assert.ok(p.onGround && Math.hypot(p.x,p.z) < radius-50)
        assert.ok(pathDistance(p.x,p.z) < 1.18)
      }
      assert.ok(left() <= .46, 'Blocked at ' + [p.x,p.z])
    }
    for (const target of [silkFord, ...windBells]) {
      const {x,y,z} = at(target)
      assert.equal(surface(x,z),y)
      assert.ok(!world.blocked(x,y,z))
    }
    bells.update(1,cloudloom,.7,2)
    const chimes = bells.group.children.slice(0,3)
    assert.ok(chimes[1].material.emissiveIntensity > chimes[2].material.emissiveIntensity)
    bells.update(2,silkFord)
    assert.equal(bells.group.visible,false)
    bells.update(3,cloudloom,0,0)
    assert.ok(chimes.every(m => m.rotation.z === 0))
  }
})

test('discovery needs a landing and the unmarked mill can be visited first', () => {
  const s = state(), p = newPilot()
  assert.equal(s.windweave,undefined)
  assert.equal(ring(s,0),undefined)
  assert.match(windPrompt(s,at(silkFord)),/線軸/)
  for (const point of [at(silkFord),at(windBells[0])]) {
    for (const pose of [{flying:true},{landing:true},{court:true},{onGround:false},{y:500}])
      assert.equal(weave(state(found),{...point,...pose}),undefined)
  }
  assert.ok(weave(s,at(silkFord)))
  const restored = state(s)
  assert.equal(restored.windweave,2)
  assert.equal(weave(restored,at(silkFord)),undefined)
  const q = journey(restored)
  travel(p,cloudloom)
  assert.equal(q.tick({...p,flying:true},1),null)
  assert.equal(canTravel(restored,cloudloom),false)
  assert.equal(q.tick(p,2)?.site,cloudloom)
  assert.ok(canTravel(restored,cloudloom))
  assert.equal(returnSpool(restored),16)
  assert.equal(returnSpool(state(restored)),undefined)
  assert.equal(state(restored).windweave,6)
})

test('wrong order resets the phrase and a full purse never consumes either reward', () => {
  const s = state({...found,progress:{coins:999999}})
  assert.match(windPrompt({...s,zh:false},at(windBells[1])),/East bell/)
  ring(s,0)
  assert.equal(notesLit(state(s)),0)
  assert.ok(ring(s,2).missed)
  assert.equal(notesLit(s),0)
  ring(s,0)
  ring(s,0)
  ring(s,1)
  assert.equal(ring(s,2),false)
  assert.equal(notesLit(s),2)
  s.progress.coins -= 24
  assert.ok(ring(s,2).done)
  assert.equal(s.progress.coins,999999)
  const saved = state(s)
  assert.equal(notesLit(saved),3)
  assert.equal(ring(saved,2),undefined)
  weave(saved,at(silkFord))
  assert.equal(returnSpool(saved),false)
  saved.progress.coins -= 16
  assert.equal(returnSpool(saved),16)
  assert.equal(state(saved).windweave,7)
  assert.equal(saved.progress.coins,999999)
  for (const invalid of [4,5,8,-1,1.5,'7',null])
    assert.equal(state({...found,windweave:invalid}).windweave,undefined)
})
