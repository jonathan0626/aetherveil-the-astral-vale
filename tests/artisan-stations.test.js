import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { stations, stationAt, stationReading } from '../src/realm/artisan-stations.js'
import { artisanTables } from '../src/realm/station-art.js'
import { sites, surface } from '../src/realm/valley.js'
import { streetLife } from '../src/realm/street-life.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import { keepers } from '../src/realm/constellations.js'

test('worktables sit on level ground outside both the work and rest patrols and arrival pads', () => {
  const life = streetLife()
  assert.deepEqual([...stations.keys()], keepers)
  for (const [keeper, desk] of stations) {
    const { x, y, z, solid, yaw } = desk, home = keeper.home
    const resident = life.walkers.find(a => a.keeper === keeper)
    assert.equal(solid.x, x)
    assert.equal(solid.z, z)
    assert.ok(Math.abs(surface(x,z) - y) < 0.05)
    assert.ok(Math.hypot(home.x - x, home.z + (home.entry ?? 0) - z) > 3.4 + solid.r)
    assert.ok(Math.abs(surface(x + 2.4*Math.sin(yaw), z + 2.4*Math.cos(yaw)) - y) < 0.1)
    for (const leg of [...resident.legs, ...resident.camp]) {
      const u = x-leg.x, v = z-leg.z
      const t = Math.min(1, Math.max(0, (u*leg.dx + v*leg.dz) / (leg.dx**2 + leg.dz**2 || 1)))
      assert.ok(Math.hypot(u-t*leg.dx, v-t*leg.dz) > solid.r + .8, keeper.id)
    }
  }
})

test('interaction must face the worktable and yield to a closer speaker in the same direction', () => {
  for (const [keeper, desk] of stations) {
    const { x, y, z } = desk
    const resident = { x:x+2, z:z+1, keeper }
    const p = { x,y,z:z+2, yaw:0, onGround:true }
    assert.equal(stationAt(p,resident),desk)
    assert.equal(stationAt(p),undefined)
    assert.equal(stationAt(p,{ ...resident, x }),undefined)
    assert.equal(stationAt(p,{ ...resident, z:z+3 }),desk)
    for (const delta of [{ yaw:Math.PI }, { z:z+3 }, { flying:true }, { landing:true },
      { onGround:false }, { court:true }, { y:y+1.25 }])
      assert.equal(stationAt({ ...p, ...delta }, resident), undefined)
  }
})

test('previewing the sky reads old progress and never adds coins, milestones or named encounters', () => {
  for (const zh of [false,true]) {
    const fresh = readJournal({ getItem: () => null }, zh ? 'zh-TW' : 'en')
    const old = readJournal({ getItem: () => JSON.stringify({ found:['grove'], lesson:99 }) }, zh ? 'zh-TW' : 'en')
    const before = encodeJournal(old)
    assert.equal(old.skies,undefined)
    for (const [k,d] of stations) {
      const preview = stationReading(fresh,d)
      assert.ok(preview.title.includes(k.sign[+zh]))
      assert.equal(preview.note,d.memory[+zh])
      assert.deepEqual(preview.lights,k.stops.map(() => false))
      assert.equal(preview.keeper,k)
      assert.ok(preview.y > d.solid.top)
      assert.deepEqual(stationReading(old,d).lights,k.stops.map(stop => stop.id === 'grove'))
    }
    assert.equal(encodeJournal(old),before)
  }
})

test('a single nearby trade is drawn, sharing its material, with bounded detail and no caster', () => {
  for (const low of [true,false]) {
    const group = new Group(), tables = artisanTables(group,low)
    for (const site of sites) {
      const k = keepers.find(k => k.home === site)
      assert.equal(tables.prepare(site),stations.get(k)?.solid)
      assert.equal(tables.prepare(site),undefined)
    }
    assert.equal(group.children.length,8)
    assert.equal(new Set(group.children.map(m => m.material)).size,1)
    const eye = new Vector3()
    for (const [k,d] of stations) {
      const mesh = group.getObjectByName(d.en)
      assert.equal(mesh.castShadow,false)
      const g = mesh.geometry
      assert.ok(g.index.count <= 3*(low ? 3200 : 5400))
      assert.ok(g.userData.outline > 0 && g.userData.outline < g.index.count)
      assert.equal(g.attributes.hinge.count,g.attributes.position.count)
      for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
      g.computeBoundingBox()
      assert.ok(g.boundingBox.min.y >= 0 && g.boundingBox.max.y <= 1.78)
      eye.copy(d)
      tables.update(k,eye,10,1)
      assert.deepEqual(group.children.filter(m=>m.visible),[mesh])
      assert.equal(g.drawRange.count,g.index.count)
      eye.z += 30
      tables.update(k,eye,11,0)
      assert.equal(g.drawRange.count,g.userData.outline)
      eye.z += 30
      tables.update(k,eye,12,0)
      assert.equal(mesh.visible,false)
    }
    tables.update(undefined,eye,13,0)
    assert.ok(group.children.every(m => !m.visible))
  }
})
