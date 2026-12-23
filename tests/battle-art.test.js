import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { battleArt } from '../src/realm/battle-art.js'
import { beastSignals } from '../src/realm/beast-signals.js'
import { createWildlife } from '../src/realm/wildlife.js'
import { moonPower } from '../src/realm/combat.js'
import { fireStings, orbCapacity } from '../src/realm/attacks.js'

// Exercise the real Three.js stream buffers without a WebGL context.
function fixture(low) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(61, low ? 0.46 : 1.6, 0.055, 1200)
  camera.position.set(0, 2, 0)
  const art = battleArt({
    scene,
    camera,
    low,
    tex: new T.Texture(),
    wandTip: { x: 0.22, y: -0.21 },
  })
  const batch = (id) => scene.getObjectByName(id)
  const rays = batch('Spell filaments')
  const sparks = batch('Spell embers')
  const foe = { alive: true, x: 0, y: 2, z: -13 }
  const pilot = { x: 0, y: 0, z: 0 }
  const battle = { orbs: [], enemies: [] }
  const update = (dt) => art.update(dt, battle, pilot)
  function sample() {
    for (const mesh of [rays, sparks]) {
      const { attributes, drawRange } = mesh.geometry
      assert.ok(mesh.visible && drawRange.count > 0)
      assert.ok(drawRange.count < attributes.position.count, 'Effect stream saturated')
      for (const a of Object.values(attributes)) {
        assert.ok(a.array.subarray(0, drawRange.count * a.itemSize).every(Number.isFinite))
      }
    }
    assert.equal(rays.geometry.drawRange.count % 3, 0)
    return rays.geometry.attributes.position.array.slice(0, rays.geometry.drawRange.count * 3)
  }
  return { battle, pilot, foe, art, rays, sparks, batch, update, sample }
}

test('changing wands changes cast geometry even with identical colors, without new draw batches', () => {
  for (const low of [false, true]) {
    const { art, rays, sparks, update, battle, foe, pilot, sample } = fixture(low)
    const geometry = rays.geometry
    for (const type of ['bolt', 'frost', 'arc', 'guard']) {
      const frames = []
      for (const wand of ['oak', 'moon']) {
        battle.ward = type === 'guard' ? 1.4 : 0
        battle.wardWand = wand
        art.emit({ type, from: pilot, to: foe, hue: 0x88aaff, primary: true, wand, hit: true })
        update(0.036)
        update(0.06)
        frames.push(sample())
        assert.equal(rays.geometry, geometry)
        art.clear()
      }
      assert.notDeepEqual(frames[0], frames[1])
    }
    battle.ward = 0
    battle.brand = foe
    battle.brandTime = 3
    update(0)
    const first = sample()
    foe.x = 3
    update(0.1)
    assert.notDeepEqual(first, sample())
    battle.brandTime = 0
    update(0)
    assert.ok(!rays.visible && !sparks.visible)
  }
})

test('a full hostile volley and an eclipse chain fit in the same two low-preset streams', () => {
  const { art, batch, battle, pilot, foe, update, sample } = fixture(true)
  battle.orbs = Array.from({ length: orbCapacity }, (_, i) => ({
    x: i,
    y: 1,
    z: -9,
    vx: 0,
    vy: 0,
    vz: 10,
    hue: 0xff0123 + i,
    alive: true,
  }))
  pilot.third = true
  battle.ward = 1.2
  battle.wardWand = 'moon'
  const hit = { from: foe, to: foe, wand: 'moon', hue: 0xc29fff, hit: true }
  art.emit({ ...hit, type: 'burst', eclipse: true, radius: moonPower.radius })
  for (const offset of [-4, 0, 4]) {
    art.emit({
      ...hit,
      type: 'arc',
      from: offset ? foe : pilot,
      to: { ...foe, x: offset },
      primary: !offset,
    })
  }
  update(0.036)
  update(0.05)
  sample()
  const fire = batch('Crimson fire')
  assert.equal(fire.count, orbCapacity)
  assert.notEqual(fire.instanceColor.getZ(0), fire.instanceColor.getZ(1))
})

test('ram and lynx warnings trace the simulation radius and swept length', () => {
  const points = []
  const signals = beastSignals({
    motion: true,
    low: true,
    glow() {},
    line(a, b) {
      points.push(a.clone(), b.clone())
    },
  })
  const wild = createWildlife()
  const ram = wild.find((e) => e.kind.attack === 'pulse')
  const lynx = wild.find((e) => e.kind.attack === 'dash')
  signals.pulse(ram, ram.kind.radius, 0.6)
  const reach = Math.max(...points.map((v) => Math.hypot(v.x - ram.x, v.z - ram.z)))
  assert.ok(Math.abs(reach - ram.kind.radius) < 1e-6)
  points.length = 0
  lynx.charge = 0.8
  lynx.yaw = 0
  signals.lane(lynx)
  const side = Math.max(...points.map((v) => v.x - lynx.x))
  const tip = Math.max(...points.map((v) => v.z - lynx.z))
  assert.ok(Math.abs(side - lynx.kind.radius) < 1e-6)
  assert.ok(Math.abs(tip - lynx.kind.radius - lynx.kind.travel) < 1e-6)
})

test('new patrols render charges, contact shadows and attacks on their own existing material', () => {
  const { battle, batch, pilot, art, foe, update, sample } = fixture(true)
  const wildlife = createWildlife().filter((e) => e.kind.attack)
  battle.wildlife = wildlife
  for (const e of wildlife) {
    Object.assign(pilot, { x: e.x, y: e.floor, z: e.z })
    e.charge = 0.83
    update(0.02)
    assert.ok(batch(e.species + ' prowlers').visible)
    assert.ok(batch('Paw shadows').visible)
    sample()
    e.charge = 0
    e.lunge = 0.5
    e.startX = e.x - 1
    e.startZ = e.z
    art.emit({ type: 'cleave', from: e, to: foe, hue: e.gate.hue })
    update(0.02)
    sample()
    art.clear()
    e.lunge = 0
  }
})

test('elite hazards trace the active wave and fan even with reduced motion', () => {
  const points = []
  const signals = beastSignals({
    motion: false,
    low: true,
    glow() {},
    line(a, b) {
      points.push(b.clone())
    },
  })
  const beasts = createWildlife()
  const golem = beasts.find((e) => e.species === 'colossus')
  golem.lunge = 0.25
  signals.quake(golem)
  assert.ok(
    points.every(
      (point) =>
        Math.abs(Math.hypot(point.x - golem.x, point.z - golem.z) - golem.kind.radius * 0.75) <
        1e-6,
    ),
  )
  points.length = 0
  const scorpion = beasts.find((e) => e.species === 'scorpion')
  scorpion.shotPitch = -0.14
  scorpion.charge = 0.92
  signals.sting(scorpion)
  const { battle, pilot, batch, update, sample } = fixture(true)
  battle.orbs = Array.from({ length: orbCapacity }, () => ({ alive: false }))
  assert.equal(fireStings(battle.orbs, scorpion), 3)
  assert.equal(points.length, 3)
  points.forEach((v, i) => {
    const shot = battle.orbs[i]
    const ray = new T.Vector3(shot.vx, shot.vy, shot.vz).normalize()
    assert.ok(ray.distanceTo(v.sub(shot).normalize()) < 1e-6)
  })
  Object.assign(pilot, { x: scorpion.x, y: scorpion.floor, z: scorpion.z })
  update(0.016)
  sample()
  const needles = batch('Crimson fire')
  assert.equal(needles.count, 3)
  assert.ok(needles.instanceMatrix.array.every(Number.isFinite))
})

test('idle flyers leave the face clear, side arcs tighten before a volley and disappear after it', () => {
  for (const low of [true, false]) {
    const { battle, foe, update, rays, sparks, sample } = fixture(low)
    Object.assign(foe, { gate: { id: 'mirror' }, charge: 0, hit: 0, frozen: 0, boss: true })
    battle.enemies = [foe]
    update(0.1)
    assert.ok(!rays.visible && !sparks.visible)
    function gap(progress) {
      foe.charge = progress
      update(0.1)
      const coords = sample()
      let inner = Infinity
      for (let i = 0; i < coords.length; i += 3) {
        inner = Math.min(inner, Math.hypot(coords[i], coords[i + 1] - foe.y))
      }
      return inner
    }
    const start = gap(0.15),
      end = gap(0.98)
    assert.ok(start > end && end > 1.3)
    foe.charge = 0
    update(0.1)
    assert.ok(!rays.visible && !sparks.visible)
  }
})
