import { test } from 'node:test'
import assert from 'node:assert/strict'
import { home, sites, village, orchard, aqueduct, moonsail, obstacles, travel, newPilot } from '../src/realm/valley.js'
import { districtLookup, localMotion } from '../src/realm/district-dial.js'
import { localControls } from '../src/realm/star-route.js'
import { sluices } from '../src/realm/prism-springs.js'
import { pressStops } from '../src/realm/orchard-life.js'
import { prisms } from '../src/realm/star-watch.js'

const fixture = () => ({ found:new Set(), places:new Set(sites.map(v=>v.id)) })

test('the dial shows the correct local survey at every arrival except the custom market map', () => {
  const dial = districtLookup(), s = fixture(), p = newPilot()
  for (const site of sites) {
    travel(p,site)
    assert.equal(dial(p,s),site === village ? undefined : site,site.id)
    if (site !== village) for (const point of localControls(site)) {
      assert.ok(Math.hypot(site.x-point.x,site.z-point.z) < 17,site.id)
    }
  }
  assert.equal(localControls(orchard),pressStops)
  assert.deepEqual(localControls(aqueduct),sluices.map(v=>v.point))
  assert.deepEqual(localControls(moonsail),[prisms.west, prisms.east])
})

test('the survey has distinct enter and leave radii and never carries across slots or lessons', () => {
  const s = fixture(), dial = districtLookup()
  const at = (z,extras={}) => ({ ...orchard,z:orchard.z+z,...extras })
  assert.equal(dial(at(29),s), undefined)
  assert.equal(dial(at(26),s),orchard)
  assert.equal(dial(at(30),s),orchard)
  assert.equal(dial(at(33),s),undefined)
  assert.equal(dial(at(28),s),undefined)
  assert.equal(dial(at(1),s),orchard)
  const fresh = { places:new Set(),found:new Set() }
  assert.equal(dial(at(0),fresh),undefined)
  assert.equal(dial(home,fresh),home)
  assert.equal(dial(home,{ ...fresh,departure:'road' }),undefined)
  for (const delta of [{flying:true},{court:true},{landing:true},{gateLocked:true},{y:orchard.y+8}]) {
    assert.equal(dial(at(0),s),orchard)
    assert.equal(dial(at(0,delta),s),undefined)
  }
})

test('the survey reuses nearby world shapes once, ignores lintels over the player and follows removals', () => {
  const site = { x:12,z:-12,y:4 }
  const column = { x:8,z:-11,r:7,top:7 }, post = { x:21,z:-10,r:0.5,top:5 }
  const screen = { x:14,z:-8,w:4,d:.8,top:8,bottom:4 }
  const world = obstacles([column,post,{...column,top:3.8},{...column,x:84}],
    [screen,{...screen,bottom:6.3},{...screen,z:-94}])
  assert.deepEqual(world.footprints(site,9),new Set([column,post,screen]))
  world.remove(post)
  assert.deepEqual(world.footprints(site,9),new Set([column,screen]))
  world.add(post)
  assert.equal(world.footprints(site,9).size,3)
})

test('only visible residents in the district invalidate their dial at quarter-metre steps', () => {
  const a = { ...orchard, home:orchard, activity:'work' }
  const origin = localMotion([a],orchard)
  assert.ok(origin)
  a.x += .02
  assert.equal(localMotion([a],orchard),origin)
  assert.equal(localMotion([a],moonsail),0)
  a.x += .5
  assert.notEqual(localMotion([a],orchard),origin)
  a.activity = 'sleep'
  assert.equal(localMotion([a],orchard),0)
})
