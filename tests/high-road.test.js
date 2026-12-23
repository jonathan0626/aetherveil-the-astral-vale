import test from 'node:test'
import assert from 'node:assert/strict'
import { highRoad, hallRoads, districtRoads } from '../src/realm/high-road.js'
import {
  halls,
  districts,
  retreats,
  frontiers,
  havens,
  sanctuaries,
  obstacles,
  surface,
  move,
  newPilot,
  radius,
} from '../src/realm/valley.js'
import { glasshouse } from '../src/realm/glasshouse.js'
import { rookery } from '../src/realm/rookery.js'
import { highlandPaths } from '../src/realm/highland-paths.js'
import { windHarps } from '../src/realm/wind-harps.js'
import { vesperArch } from '../src/realm/vesper-arch.js'
import { frontierDistrict } from '../src/realm/frontiers.js'
import { starLibrary } from '../src/realm/star-library.js'
import { silverBasin } from '../src/realm/silver-basin.js'
import { amberMill } from '../src/realm/amber-mill.js'
import { wagonCamp } from '../src/realm/wagon-camp.js'
import { forecourt } from '../src/realm/forecourts.js'
import { skyhouse } from '../src/realm/skyhouse.js'
import { glassworks } from '../src/realm/glassworks.js'
import { songhall } from '../src/realm/songhall.js'
import { fairyRing } from '../src/realm/fairy-ring.js'

test('the ridge circuit, district paths and camp trail are clear of scenery on both presets', () => {
  const [loop, ...spurs] = highRoad
  assert.deepEqual(loop.at(-1), loop[0])
  for (const spur of spurs) assert.ok(loop.includes(spur.at(-1)))
  for (const route of [...hallRoads, ...districtRoads])
    assert.ok(loop.some((point) => point.every((v, i) => v === route[0][i])))
  const builds = {
    skyhouse,
    glassworks,
    songhall,
    library: starLibrary,
    basin: silverBasin,
    mill: amberMill,
    camp: wagonCamp,
    bluebell: fairyRing,
    foxglove: fairyRing,
  }
  for (const low of [true, false]) {
    const scenery = [
      ...halls.slice(0, 2).map((s) => forecourt(s, low)),
      ...frontiers.map((s) => frontierDistrict(s, low)),
      vesperArch(havens[0], low),
      windHarps(havens[1], low),
      rookery(sanctuaries[0], low),
      glasshouse(sanctuaries[1], low),
      ...sanctuaries.map((s) => highlandPaths(s, low)),
      ...[...districts, ...retreats, ...halls].map((s) => builds[s.id](s, low)),
    ]
    const world = obstacles(
      scenery.flatMap((s) => s.solids),
      scenery.flatMap((s) => s.lintels ?? []),
    )
    for (const route of [...highRoad, ...hallRoads, ...districtRoads]) {
      for (let i = 1; i < route.length; i++) {
        const [x0, z0] = route[i - 1],
          [x1, z1] = route[i],
          d = Math.hypot(x1 - x0, z1 - z0)
        const n = Math.ceil(d * 4)
        let prev = surface(x0, z0)
        for (let k = 1; k <= n; k++) {
          const x = x0 + ((x1 - x0) * k) / n,
            z = z0 + ((z1 - z0) * k) / n,
            y = surface(x, z)
          assert.ok(Math.abs(y - prev) < (0.38 * d) / n)
          assert.ok(Math.hypot(x, z) < radius - 17)
          assert.ok(!world.blocked(x, y, z), `blocked at (${x}, ${y}, ${z}) on low=${low}`)
          prev = y
        }
      }
    }
  }
})

test('no stalls, snap turns or forced movement in the ridge current', () => {
  const world = obstacles([])
  for (const flying of [false, true])
    for (const fps of [12, 60])
      for (let j = 0; j < 24; j++) {
        const yaw = (j * Math.PI) / 12
        const x = Math.sin(yaw) * (radius - 16),
          z = -Math.cos(yaw) * (radius - 16)
        const p = {
          ...newPilot(),
          x,
          z,
          y: flying ? 114 : surface(x, z),
          yaw,
          flying,
          onGround: !flying,
        }
        for (let i = 0; i < fps * 5; i++) {
          const { x, z } = p
          move(p, { forward: 1, fast: true }, 1 / fps, world)
          assert.ok(Math.hypot(p.x, p.z) <= radius + 1e-7)
          if (i > fps) assert.ok(Math.hypot(p.x - x, p.z - z) * fps > (flying ? 21 : 8))
          assert.ok(p.y >= surface(p.x, p.z))
        }
        for (let i = 0; i < fps * 2; i++) move(p, {}, 1 / fps, world)
        const resting = Math.hypot(p.x, p.z)
        assert.ok(Math.hypot(p.vx, p.vz) < 0.0001)
        move(p, {}, 0.1, world)
        assert.ok(Math.abs(Math.hypot(p.x, p.z) - resting) < 0.0001)
        for (let i = 0; i < fps * 3; i++) move(p, { forward: -1, fast: true }, 1 / fps, world)
        assert.ok(Math.hypot(p.x, p.z) < radius - 17)
        assert.equal(p.yaw, yaw)
      }
})
test('holding course along an entire bend never reverses the current, and steering exits it', () => {
  const world = obstacles([])
  const p = { ...newPilot(), x: 0, z: -radius + 3, y: 108, flying: true, onGround: false }
  for (let i = 0; i < 600; i++) {
    const { x, z } = p
    move(p, { forward: 1, fast: true }, 0.1, world)
    assert.ok(x * p.z - z * p.x > 0)
    assert.ok(Math.hypot(p.x, p.z) <= radius + 1e-7)
  }
  p.yaw = Math.atan2(-p.x, p.z)
  // If the rider is already looking inward, release and push again.
  for (let i = 0; i < 10; i++) move(p, {}, 0.1, world)
  for (let i = 0; i < 20; i++) move(p, { forward: 1, fast: true }, 0.1, world)
  assert.ok(Math.hypot(p.x, p.z) < radius - 35)
})
