import assert from 'node:assert/strict'
import test from 'node:test'
import { skylineTrails, winterPass } from '../src/realm/high-road.js'
import { ridgeMarkers } from '../src/realm/skyline-lights.js'
import { heightAt, pathDistance, radius, skyline, snowCover, surface } from '../src/realm/valley.js'

const court = skyline.find((s) => s.id === 'frostveil')
const passes = skylineTrails.filter(winterPass)

test('three separate winter walks converge on a level approach beyond the former rim', () => {
  const [ring] = skylineTrails
  const approach = skylineTrails.find((line) => line[0] === passes[0].at(-1))
  assert.equal(passes.length, 3)
  assert.equal(new Set(passes.map((r) => r[0].join())).size, 3)
  assert.deepEqual(approach, [
    [court.x, court.z + 50, court.y],
    [court.x, court.z, court.y],
  ])
  assert.ok(Math.hypot(court.x, court.z) > 1208)
  assert.ok(Math.hypot(court.x, court.z) + 70 < radius)
  for (const line of passes) {
    assert.ok(ring.some((p) => p.every((v, i) => v === line[0][i])))
    assert.equal(line.at(-1), approach[0])
  }
  let length = 0
  for (const line of [...passes, approach]) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1]
      const dx = line[i][0] - x, dz = line[i][1] - z
      const span = Math.hypot(dx, dz)
      const steps = Math.ceil(span * 2)
      let last = surface(x, z)
      length += span
      for (let k = 1; k <= steps; k++) {
        const y = surface(x + dx * k / steps, z + dz * k / steps)
        assert.ok(Math.abs(y - last) < (0.15 * span) / steps)
        last = y
      }
    }
  }
  assert.ok(length > 2250)
})

test('moth lights mark every winter fork and leave room to approach the shrine', () => {
  const lamps = ridgeMarkers().filter((m) => m.id === court.id)
  for (const line of passes)
    for (const [x, z] of line)
      assert.ok(lamps.some((m) => Math.hypot(x - m.x, z - m.z) < 49))
  for (const { x, z } of lamps) {
    assert.ok(pathDistance(x, z) > 2.65)
    assert.ok(Math.hypot(x - court.x, z - court.z) >= 42)
  }
})

test('glacier stays local to the northwest and leaves headroom for flight', () => {
  for (const site of skyline)
    assert.equal(snowCover(site.x, site.z, Math.hypot(site.x, site.z)), site === court ? 1 : 0)
  let peak = 0
  for (let x = -radius; x < -220; x += 5) {
    for (let z = -radius; z < -254; z += 5) {
      const r = Math.hypot(x, z)
      if (r < 724 || r > radius) continue
      peak = Math.max(peak, heightAt(x, z))
    }
  }
  assert.ok(peak > 100 && peak <= 110)
})
