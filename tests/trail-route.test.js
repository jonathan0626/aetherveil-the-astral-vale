import test from 'node:test'
import assert from 'node:assert/strict'
import { Fog, FogExp2, PerspectiveCamera } from 'three'
import { behindValleyFog } from '../src/realm/frame-budget.js'
import { atlasHalfSpan, chartCenter, chartFrame } from '../src/realm/atlas.js'
import { planTrail, advanceTrail, trailRemaining } from '../src/realm/trail-route.js'
import { aqueduct, gates, home, move, newPilot, obstacles, sites, surface, travel } from '../src/realm/valley.js'

const point = (x, z) => ({ x, z, y: surface(x, z), onGround: true })
const length = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

test('walking previews link every landmark to its own reachable arrival, with no gate alias', () => {
  assert.equal(planTrail(newPilot(), { ...home }), null)
  assert.equal(planTrail(newPilot(), gates[0]), null)
  assert.equal(planTrail({ x: 0, z: NaN }, aqueduct), null)
  for (const s of sites) {
    const r = planTrail(newPilot(), s)
    assert.equal(r.site, s)
    assert.ok(Number.isFinite(r.length) && r.length >= 0)
    const end = r.points.at(-1)
    assert.ok(length(end, { x: s.x, z: s.z + (s.entry || 0) }) <= 5)
    assert.equal(end.y, surface(end.x, end.z))
    assert.ok(Math.abs(r.direct - length(r.points[0], end)) < 1e-6)
    assert.ok(Math.abs(trailRemaining(r, r.points[0]) - r.length) < 1e-6)
    let actual = 0
    for (let i = 1; i < r.points.length; i++) {
      const d = length(r.points[i - 1], r.points[i])
      assert.ok(d > 0 && d < 170)
      actual += d
      assert.ok(Math.abs(actual - r.points[i].along) < 1e-6)
      r.index = i
      assert.ok(Math.abs(trailRemaining(r, r.points[i]) - (r.length - actual)) < 1e-6)
    }
    assert.ok(Math.abs(actual - r.length) < 1e-6)
    const here = newPilot()
    travel(here, s)
    const local = planTrail(here, s)
    assert.ok(local.length < 13)
  }
})

test('a shared segment is not walked twice and the three western routes join without a detour', () => {
  const a = planTrail(point(0, -35), home)
  assert.deepEqual(a.points.map((p) => [p.x,p.z]), [[0,-35],[0,78]])
  assert.equal(a.length, 113)
  const court = planTrail(home, aqueduct)
  assert.ok(court.length > 1900 && court.length < 2100)
  for (const [id, fork] of [
    ['moonroot', [-771,-41]],
    ['frostveil', [-911,-761]],
    ['mistfen', [-1147,841]],
  ]) {
    const origin = newPilot()
    travel(origin, sites.find((s) => s.id === id))
    const r = planTrail(origin, aqueduct)
    assert.ok(r.points.some((p) => p.x === fork[0] && p.z === fork[1]))
    assert.equal(r.points.at(-1).z, aqueduct.z + aqueduct.entry)
    assert.ok(r.points.every((p) => p.x < -697))
  }
})

test('ground navigation advances, pauses in flight, rejoins after detours and ends at the pad', () => {
  let r = planTrail(newPilot(), aqueduct)
  const p = point(-1650, 33)
  assert.equal(advanceTrail(r, { ...p, flying: true }, 4), r)
  assert.equal(advanceTrail(r, { ...p, landing: true }, 4), r)
  assert.equal(advanceTrail(r, { ...p, court: true }, 4), r)
  assert.equal(advanceTrail(r, home, 4), r)
  assert.equal(advanceTrail(r, p, 4.15), r)
  const changed = advanceTrail(r, p, 6)
  assert.notEqual(changed, r)
  assert.ok(changed.length < 320)
  const path = [...r.points]
  r = planTrail(newPilot(), aqueduct)
  for (const [i, v] of path.entries()) {
    r = advanceTrail(r, { ...v, onGround: true }, i + 1)
    if (i < path.length - 1) assert.ok(r.index >= i + 1)
  }
  assert.equal(r, null)
})

test('sprinting to a shrine follows graded hills without snapping jumps or real drops', () => {
  const world = obstacles([])
  function sprint(from, to) {
    const p = newPilot()
    travel(p, from)
    let route = planTrail(p, to)
    const limit = Math.ceil(route.length / 0.4) + 32
    for (let i = 0; i < limit; i++) {
      route = advanceTrail(route, p, i * 0.052)
      if (!route) break
      const v = route.points[route.index]
      p.yaw = Math.atan2(v.x - p.x, p.z - v.z)
      move(p, { forward: 1, fast: true }, 0.052, world)
      assert.ok(p.onGround, from.id + ' → ' + to.id + ' at ' + p.x + ', ' + p.z)
    }
    assert.equal(route, null)
  }
  for (const id of ['grove', 'vesper', 'moonroot', 'rift', 'spirefall', 'village', 'harps']) {
    const site = sites.find((s) => s.id === id)
    sprint(home, site)
    sprint(site, home)
  }
  sprint(aqueduct, sites.find((s) => s.id === 'village'))
  const byId = (id) => sites.find((s) => s.id === id)
  for (const from of ['grove', 'kiln']) {
    sprint(byId(from), byId('spirefall'))
    sprint(byId('spirefall'), byId(from))
  }
  const p = { ...newPilot(), ...point(-133, 46), vy: 4 }
  move(p, { forward: 1 }, 0.052, world)
  assert.ok(!p.onGround && p.vy > 0)
  Object.assign(p, point(-133, 46), { vy: 0, y: surface(-133, 46) + 0.7 })
  move(p, {}, 0.02, world)
  assert.ok(!p.onGround && p.vy < 0)
})

test('only skip far reflections when even the near rim disappears into mist', () => {
  const eye = new PerspectiveCamera(61, 16 / 9, 0.055, 4100)
  const fog = new FogExp2(0xabcddd, 0.00258)
  eye.position.set(-1170, 71, 1000)
  eye.lookAt(0, 0, 0)
  eye.updateMatrixWorld()
  assert.equal(behindValleyFog(eye, fog, 260), true)
  assert.equal(behindValleyFog(eye, fog, 104), true)
  assert.equal(behindValleyFog(eye, null, 104), false)
  assert.equal(behindValleyFog(eye, new Fog(0xffffff, 400, 2000), 104), false)
  eye.rotation.set(0, 0, 0)
  eye.updateMatrixWorld()
  assert.equal(behindValleyFog(eye, fog, 104), false, 'skim the edge of a wide view')
  eye.position.set(0, 4, 1150)
  eye.updateMatrixWorld()
  assert.equal(behindValleyFog(eye, fog, 260), false)
  assert.equal(behindValleyFog(eye, fog, 104), true)
  eye.position.set(0, 6, 72)
  eye.updateMatrixWorld()
  assert.equal(behindValleyFog(eye, fog, 104), false)
})

test('a dragged close view clips pins, clamps at the rim and reprojects coordinates', () => {
  const east = chartCenter(5000, -5000)
  assert.equal(east.x + east.width / 2, atlasHalfSpan)
  assert.equal(east.z - east.width / 2, -atlasHalfSpan)
  const f = chartFrame(aqueduct, true, home)
  assert.equal(f.marks.some((p) => p.site === aqueduct), false)
  const center = f.marks.find((p) => p.site === home)
  assert.equal(center.x, 0.5)
  assert.equal(center.y, 0.5)
  assert.equal(chartFrame(aqueduct, false, home).marks.length, sites.length + gates.length)
})

test('the full atlas keeps old tap positions and magnification maps each visible pin exactly', () => {
  for (const s of sites) {
    for (const zoom of [false, true]) {
      const f = chartFrame(s, zoom)
      assert.equal(f.width, atlasHalfSpan * (zoom ? 0.5 : 2))
      assert.ok(Math.abs(f.x) + f.width / 2 <= atlasHalfSpan)
      assert.ok(Math.abs(f.z) + f.width / 2 <= atlasHalfSpan)
      assert.ok(f.marks.some((m) => m.site === s))
      for (const { site, x, y } of f.marks) {
        assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1)
        assert.ok(Math.abs(f.x + (x - 0.5) * f.width - site.x) < 1e-6)
        assert.ok(Math.abs(f.z + (y - 0.5) * f.width - site.z) < 1e-6)
      }
    }
  }
})
