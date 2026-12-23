import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { battleArt } from '../src/realm/battle-art.js'
import { afterchime, hushveil, techniqueNote } from '../src/realm/bell-techniques.js'
import { combat, delays, moonPower, spellPower } from '../src/realm/combat.js'
import { readJournal } from '../src/realm/journal.js'
import { stats } from '../src/realm/progression.js'
import { gates, newPilot, obstacles, travel } from '../src/realm/valley.js'

function fixture(gift, wand = 'oak') {
  const settings = readJournal(null, 'en')
  const world = obstacles([])
  const p = newPilot()
  travel(p, gates[0])
  const events = []
  const signals = []
  const b = combat(
    world,
    settings,
    (k) => signals.push(k),
    (e) => events.push(e),
    () => 1,
  )
  b.update(p, 0)
  // A conversation unlocks a technique on a running journey.
  if (gift) settings.chronicle = { gift }
  settings.gear.wand = wand
  p.y = 30
  const [target, other] = b.enemies
  const place = (e, x, z = 0) => Object.assign(e, { x: p.x + x, z: p.z + z, y: p.y + 1.68 })
  place(target, 0, -6)
  place(other, 0, 12)
  for (const e of b.enemies) e.frozen = 4
  function shot(i, x, z = 0) {
    return place(
      Object.assign(b.orbs[i], {
        alive: true,
        source: target,
        life: 2,
        windup: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        ax: 0,
        az: 0,
        damage: 20,
      }),
      x,
      z,
    )
  }
  function advance(seconds, fps = 60) {
    while (seconds > 1e-9) {
      b.update(p, Math.min(1 / fps, seconds))
      seconds -= 1 / fps
    }
  }
  function cover(x, z) {
    world.add({ x: p.x + x, z: p.z + z, r: 0.7, top: p.y + 5 })
  }
  return { settings, b, p, signals, events, place, target, other, shot, advance, cover }
}

test('a locked technique has no gameplay, visual or spellbook side effects', () => {
  for (const gift of [undefined, 'unrecognized', 'strike', 'ward']) {
    const { settings, b, p, shot, advance, signals, events } = fixture(gift)
    b.cast('pulse', p)
    b.cast('ward', p)
    shot(0, 0, -2)
    advance(0.9)
    for (const [id, key, name] of [
      ['ward', 'ward', 'hushveil'],
      ['strike', 'pulse', 'afterchime'],
    ]) {
      assert.equal(
        events.some((e) => e.type === name),
        gift === id,
      )
      assert.equal(signals.includes(name), gift === id)
      assert.equal(!!techniqueNote(settings, key, 8), gift === id)
    }
  }
  const learned = { zh: true, chronicle: { gift: 'both' } }
  assert.equal(techniqueNote(learned, 'ward', 8).name, '靜夜結界')
  assert.equal(techniqueNote(learned, 'pulse', 8).name, '餘鐘震響')
  assert.equal(techniqueNote(learned, 'arc', 8), null)
})

test('Afterchime repeats once at the original location and keeps cast-time power on both wands', () => {
  for (const wand of ['oak', 'moon'])
    for (const fps of [12, 60, 120]) {
      const { settings, b, p, events, target, other, advance } = fixture('both', wand)
      const bonus = stats(settings).attack
      assert.ok(b.cast('pulse', p))
      const hp = target.hp
      p.z += 11
      settings.gear.wand = wand === 'oak' ? 'moon' : 'oak'
      advance(0.79, fps)
      assert.equal(target.hp, hp)
      advance(0.01, fps)
      assert.equal(hp - target.hp, Math.round((18 * (100 + bonus)) / 100))
      assert.equal(other.hp, other.maxHp)
      assert.equal(b.strike.technique, 'afterchime')
      assert.equal(b.charge, 0)
      assert.equal(b.echo, null)
      advance(0.3)
      assert.equal(events.filter((e) => e.type === 'afterchime').length, 1)
      assert.equal(events.find((e) => e.type === 'afterchime').wand, wand)
      assert.ok(!b.cast('pulse', p))
    }
})

test('Afterchime rechecks cover and range, grants a single kill and cannot outlive reset', () => {
  const { b, p, signals, events, target, other, advance, place, cover } = fixture('strike')
  place(target, 0, -12)
  b.cast('pulse', p)
  assert.equal(events[0].hit, false)
  place(target, 8, 0)
  target.hp = 1
  place(other, 0, -4)
  cover(0, -2)
  advance(1)
  assert.equal(target.alive, false)
  assert.equal(other.hp, other.maxHp)
  assert.equal(signals.filter((k) => k === 'reward').length, 1)
  b.reset()
  b.cast('pulse', p)
  assert.ok(b.echo)
  b.reset()
  advance(1)
  assert.equal(events.filter((e) => e.type === 'afterchime').length, 1)
})

test('Hushveil clears visible airborne shots exactly once while keeping counter and healing', () => {
  for (const wand of ['oak', 'moon']) {
    const { b, p, shot, target, advance, signals, cover, settings } = fixture('both', wand)
    b.hp = 50
    b.cast('ward', p)
    settings.gear.wand = wand === 'oak' ? 'moon' : 'oak'
    shot(0, 0, -2)
    const near = shot(1, 10)
    const far = shot(2, 10.1)
    const hidden = shot(3, -7)
    const pending = shot(4, 0, 4)
    pending.windup = 0.8
    cover(-4, 0)
    advance(0.05)
    assert.equal(near.alive, false)
    assert.ok(far.alive && hidden.alive && pending.alive)
    assert.equal(target.maxHp - target.hp, wand === 'oak' ? spellPower.counter : 0)
    assert.equal(b.hp, 50 + (wand === 'moon' ? moonPower.heal : 0))
    shot(5, 0, -2)
    const late = shot(6, 5)
    advance(0.05)
    assert.ok(late.alive)
    assert.equal(signals.filter((k) => k === 'hushveil').length, 1)
    assert.ok(Math.abs(b.cooldown.ward - (delays.ward - 2 - 0.1)) < 1e-8)
  }
})

test('Hushveil uses contact time instead of frame end and ignores companion shields', () => {
  for (const fps of [12, 60, 120])
    for (const time of [0.369, 0.394]) {
      const { b, p, shot, advance, signals } = fixture('ward')
      b.cast('ward', p)
      shot(0, 0, -2.5 - time * 10).vz = 10
      advance(0.5, fps)
      assert.equal(signals.includes('hushveil'), time < 0.38)
    }
  const { b, shot, advance, signals } = fixture('ward')
  b.sunshield = 1
  shot(0, 0, -0.8)
  advance(0.04)
  assert.ok(signals.includes('block'))
  assert.ok(!signals.includes('hushveil'))
})

test('the clock dial, chimes and vault use bounded existing Three.js streams on both presets', () => {
  for (const low of [true, false]) {
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(61, low ? 0.46 : 1.6, 0.055, 1200)
    const art = battleArt({ scene, camera, low, tex: new T.Texture() })
    const eye = { x: 0, y: 1.68, z: 0 }
    const p = { x: 0, y: 0, z: 0 }
    camera.position.copy(eye)
    const streams = ['Spell filaments', 'Spell embers'].map((s) => scene.getObjectByName(s))
    const count = scene.getObjectByName('Dark crystal sentinels').children.length
    const b = { enemies: [], orbs: [] }
    const sizes = []
    for (const type of ['dial', 'afterchime', 'hushveil']) {
      if (type === 'dial') b.echo = { eye, radius: 8, remaining: 0.36 }
      else
        art.emit({
          type,
          from: eye,
          to: eye,
          radius: type === 'afterchime' ? 8 : hushveil.radius,
          hue: type === 'afterchime' ? afterchime.tint : hushveil.tint,
          hit: true,
        })
      art.update(0.03, b, p)
      art.update(0.15, b, p)
      for (const mesh of streams) {
        const { attributes, drawRange } = mesh.geometry
        assert.ok(
          mesh.visible && drawRange.count > 0 && drawRange.count < attributes.position.count,
        )
        for (const attr of Object.values(attributes))
          assert.ok(attr.array.subarray(0, drawRange.count * attr.itemSize).every(Number.isFinite))
      }
      sizes.push(streams[0].geometry.drawRange.count)
      b.echo = null
      art.update(1, b, p)
      assert.ok(streams.every((mesh) => !mesh.visible))
    }
    assert.equal(new Set(sizes).size, 3)
    assert.equal(scene.getObjectByName('Dark crystal sentinels').children.length, count)
  }
})
