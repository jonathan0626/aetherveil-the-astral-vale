import assert from 'node:assert/strict'
import { test } from 'node:test'
import { habitatBudget } from '../src/realm/frame-budget.js'
import { fauna, habitats, fieldStage } from '../src/realm/habitat-data.js'
import { createHabitats } from '../src/realm/habitats.js'
import { streetLife } from '../src/realm/street-life.js'
import { fieldHint, fieldNotes, fieldStory, acceptStudy, collectStudy } from '../src/realm/field-notes.js'
import { frontierDistrict } from '../src/realm/frontiers.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import { frontiers, newPilot, obstacles, surface, travel } from '../src/realm/valley.js'
import { combat } from '../src/realm/combat.js'
import { linkNeighbours } from '../src/realm/ecosystem.js'

const reload = (raw) => readJournal({ getItem: () => JSON.stringify(raw) }, 'en')
function setup(site = 0, hour = 9, journal = {}) {
  const p = newPilot()
  const home = frontiers[site]
  travel(p, home)
  const s = reload({ ...journal, hour })
  const h = createHabitats(s)
  p.onGround = true
  h.update(p, 0)
  const b = h.local
  function step(seconds, each, fps = 30) {
    for (let i = 0; i < Math.round(seconds * fps); i++) {
      h.update(p, 1 / fps)
      each?.(i)
    }
  }
  return { p, home, s, h, b, step }
}

test('three fixed terraces bound six distinct families, feeding spots and shifts', () => {
  assert.equal(new Set(Object.values(fauna).map((k) => k.gait)).size, 6)
  assert.equal(new Set(habitats.flatMap((h) => h.wardens)).size, 4)
  for (const { home, groups, beds } of habitats) {
    assert.ok(frontiers.includes(home))
    for (const other of frontiers)
      if (home !== other)
        assert.ok(Math.hypot(home.x - other.x, home.z - other.z) > 2 * (habitatBudget.radius + 12))
    assert.ok(groups.reduce((n, g) => n + g.cap, 0) <= habitatBudget.slots)
    for (const { id, cap, reserve, dens } of groups) {
      assert.ok(cap >= reserve && reserve >= 1)
      assert.equal(dens.length, cap)
      if (fauna[id].food) assert.ok(beds.every((bed) => bed[2] === fauna[id].food))
      if (fauna[id].prey) {
        assert.ok(groups.some((g) => g.id === fauna[id].prey))
        assert.equal(fauna[fauna[id].prey].flees, id)
        assert.ok(fauna[id].tell >= 1.2)
      }
      for (const [x, z] of [...dens, ...beds])
        assert.equal(surface(home.x + x, home.z + z), home.y)
    }
  }
})

for (const [index, site] of habitats.entries()) {
  const { home } = site
  test(home.en + ' · feeding, recovery, caps and re-entry without replacing actors', () => {
    const { p, b, h, step } = setup(index)
    const original = b.animals.slice()
    const modes = new Set()
    const lost = new Map()
    let catchCount = 0, recoveries = 0, warnings = 0
    step(270, () => {
      let alive = 0
      for (const a of b.animals) {
        if (!a.live) {
          if (!lost.has(a)) {
            catchCount++
            lost.set(a, b.now)
          }
          continue
        }
        if (lost.has(a)) {
          assert.ok(b.now - lost.get(a) >= a.kind.cooldown - 1e-5)
          assert.ok(a.emerging >= 0.96)
          recoveries++
          lost.delete(a)
        }
        if (a.activity === 'tell') warnings++
        modes.add(a.activity)
        alive++
        assert.ok(Number.isFinite(a.x + a.y + a.z + a.yaw))
        assert.ok(Math.abs(a.x - home.x) < 4.8)
        assert.ok(a.z - home.z < -1.9 && a.z - home.z > -10.5)
      }
      assert.equal(h.activeCount, alive)
      if (b.families.newt) {
        const [left, right] = b.families.newt.members
        if (left.activity === 'display' && right.activity === 'display')
          assert.ok(Math.hypot(left.x - right.x, left.z - right.z) >= 1.39)
      }
      for (const { count, members, cap, reserve } of Object.values(b.families)) {
        assert.ok(count >= reserve && count <= cap)
        assert.equal(count, members.filter((a) => a.live).length)
      }
    })
    assert.ok(b.beds.every((r) => r.feedings >= 2))
    if (index < 2) {
      assert.ok(catchCount && recoveries)
      assert.ok(warnings > 30 && modes.has('flee') && modes.has(index === 0 ? 'stoop' : 'snare'))
    } else {
      for (const mode of ['dig', 'display', 'yield', 'bask']) assert.ok(modes.has(mode))
    }
    Object.assign(p, { x: 1100, z: 1100 })
    const poses = original.map((a) => [a.x, a.z])
    step(60)
    assert.equal(h.local, null)
    assert.equal(h.activeCount, 0)
    assert.equal(h.decisions, 0)
    assert.deepEqual(original.map((a) => [a.x, a.z]), poses)
    travel(p, home)
    step(2)
    assert.equal(h.local, b)
    assert.equal(h.activeCount, habitatBudget.slots)
    assert.ok(b.animals.every((a, i) => a === original[i]))
  })

  test(home.en + ' · activity responds to the clock, close steps, flight and magic', () => {
    const { p, s, b, h, step } = setup(index, 23.75)
    step(12)
    const group = b.animals.filter((a) => a.activity === 'rest' || a.activity === 'listen')
    assert.ok(group.length >= 2)
    const animal = b.animals[0]
    const before = animal.x
    s.hour = 9
    step(2)
    assert.notEqual(animal.x, before)
    Object.assign(p, { x: animal.x, z: animal.z + 0.4, y: home.y + 13, flying: true })
    h.disturb(p)
    step(0.4)
    assert.ok(!['curl', 'flee'].includes(animal.activity))
    Object.assign(p, { x: animal.x, z: animal.z + 0.4, y: home.y, flying: false })
    step(0.32)
    assert.equal(animal.activity, index === 2 ? 'curl' : 'flee')
    assert.ok(b.families[animal.id].until > b.now)
    h.disturb(p)
    step(0.1)
    assert.ok(b.noise2 > 7 ** 2)
    step(1.4)
    assert.ok(b.noise2 < 2 ** 2)
  })
}

test('a colony warns neighbours without alarm loops, and a camper cannot block the last lineage', () => {
  const { p, b, h, step } = setup()
  const hares = b.families.hare.members
  const first = hares[0], next = hares[1]
  p.x = first.x - 0.7
  p.z = first.z
  assert.ok((next.x - p.x) ** 2 + (next.z - p.z) ** 2 > 1.7 ** 2)
  step(0.25)
  assert.equal(first.activity, 'flee')
  assert.equal(next.activity, 'flee')
  travel(p, b.home)
  step(3.2)
  assert.ok(b.families.hare.until < b.now)
  let victim
  for (let i = 0; i < 3600 && !victim; i++) {
    h.update(p, 1 / 30)
    victim = hares.find((a) => !a.live)
  }
  assert.ok(victim)
  Object.assign(p, victim.den)
  step(42)
  assert.equal(victim.live, false)
  travel(p, b.home)
  h.update(p, 0.05)
  assert.ok(victim.live && victim.emerging > 0.95)
})

test('sensing is staggered, skips missing districts and slows down without freezing visible motion', () => {
  function sample(distance, pressure) {
    const { p, b, h, step } = setup()
    h.pressure = pressure
    p.z = b.home.z + distance
    let decisions = 0, change = 0, last = 0, peak = 0
    const kite = b.animals[3]
    step(4, () => {
      decisions += h.decisions
      peak = Math.max(peak, h.decisions)
      if (kite.x !== last) change++
      last = kite.x
    }, 60)
    return { decisions, change, peak }
  }
  const near = sample(5, 0)
  const far = sample(87, 0)
  const tight = sample(87, 2)
  assert.ok(tight.decisions < far.decisions && far.decisions < near.decisions / 3)
  assert.ok(near.peak < 4)
  assert.ok(tight.change > 160, 'gliding between checks')
  assert.equal(sample(400, 0).decisions, 0)
})

test('the two keepers face one another during a trade even with a player watching at arm’s length', () => {
  const { p, s, home, b } = setup(1, 17 + 32.75 / 60)
  const town = streetLife()
  Object.assign(p, { x: home.x, z: home.z - 0.5, yaw: 0 })
  town.update(s.hour, p, 1 / 30, undefined, false, b)
  const [grower, keeper] = town.present
  assert.ok(grower.handoff > 0.99)
  assert.equal(keeper.handoff, 0)
  for (const a of [grower, keeper]) {
    const partner = a === keeper ? grower : keeper
    assert.equal(a.lookX, partner.x)
    assert.ok(a.lookY > partner.y + 1)
    assert.ok((partner.x - a.x) * Math.sin(a.yaw) > 1.35)
    assert.equal(a.greeting, 0)
  }
  assert.ok(town.nearby(p))
})

test('shift changes follow a closed circuit, trade when both present, rest without disappearing', () => {
  for (let index = 0; index < 3; index++) {
    const { p, h, s, b, home } = setup(index)
    const town = streetLife()
    const routes = new Map()
    const events = new Set()
    let nearest = Infinity
    for (let i = 0; i < 24 * 60 * 8; i++) {
      s.hour = i / 480
      h.update(p, 0.125)
      town.update(s.hour, p, 0.125, undefined, false, b)
      assert.equal(town.present.length, habitats[index].wardens.length)
      for (const actor of town.present) {
        let route = routes.get(actor)
        if (!route) {
          route = { modes: new Set(), x: actor.x, z: actor.z }
          routes.set(actor, route)
        }
        assert.ok(Math.hypot(actor.x - route.x, actor.z - route.z) < 0.25)
        route.modes.add(actor.offDuty ? 'off' : actor.activity)
        if (actor.event) events.add(actor.event)
        route.x = actor.x
        route.z = actor.z
        assert.equal(actor.home, home)
        assert.equal(actor.talking, undefined)
        assert.notEqual(actor.activity, 'sleep')
      }
      const [one, two] = town.present
      if (two) nearest = Math.min(nearest, Math.hypot(one.x - two.x, one.z - two.z))
    }
    for (const { modes } of routes.values())
      for (const mode of ['off', 'work', 'walk', 'look'])
        assert.ok(modes.has(mode), mode)
    if (index === 1) assert.ok(events.has('exchange') && nearest > 1.35)
    for (const key of [['watch'], ['plant', 'lantern'], ['rake']][index])
      assert.ok(events.has(key))
    for (const actor of town.present) {
      const viewer = { ...p, onGround: true, x: actor.x, z: actor.z + 1.2, yaw: 0 }
      assert.equal(town.nearby(viewer), actor)
      assert.equal(town.nearby({ ...viewer, flying: true }), undefined)
    }
    town.update(s.hour, { ...p, court: true }, 0.1)
    assert.equal(town.present.length, 0)
    assert.equal(town.nearby(p), undefined)
  }
})

test('a real field event is required after tending, even at night and after reload', () => {
  for (const [index, { home }] of habitats.entries()) {
    const id = home.id
    const { s, b, p, h, step } = setup(index, 23.75)
    assert.ok(acceptStudy(s, id))
    assert.equal(acceptStudy(s, id), false)
    assert.equal(collectStudy(s, id), false)
    assert.equal(h.use(p), false)
    const bed = b.beds[index === 2 ? 1 : 0]
    Object.assign(p, { x: bed.x, z: bed.z + 1.6, yaw: Math.PI })
    assert.equal(h.use(p), false)
    p.yaw = 0
    assert.equal(h.objective(p), bed)
    assert.ok(h.use(p))
    assert.equal(h.use(p), false)
    step(18)
    assert.equal(fieldStage(s, id), 2, 'cannot witness while crowding a nest')
    const next = setup(index, 23.75, JSON.parse(encodeJournal(s)))
    assert.equal(fieldStage(next.s, id), 2)
    next.step(24)
    assert.equal(fieldStage(next.s, id), 3)
    assert.ok(next.b.animals.every((a) => !a.pollen))
    assert.ok(next.b.witnessed)
    if (id === 'canopy') assert.ok(next.b.beds.every((b) => b.feedings > 0))
    const save = reload(JSON.parse(encodeJournal(next.s)))
    assert.ok(fieldHint(save, next.b, next.p))
    save.progress.coins = 999999
    assert.equal(collectStudy(save, id), false)
    save.progress.coins = 20
    assert.ok(collectStudy(save, id))
    assert.equal(save.progress.coins, 20 + fieldNotes[id].gold)
    assert.equal(collectStudy(save, id), false)
    assert.equal(fieldStage(reload(JSON.parse(encodeJournal(save))), id), 4)
  }
})

test('old journals retain progress, ignore unknown phases and never store simulation or NPC pointers', () => {
  const old = { zh: true, opened: ['landing'], met: ['guide', 'luma'], victories: ['mirror'],
    progress: { coins: 29 }, chimes: ['lantern'], hour: 17, lesson: 99 }
  const a = reload(old)
  assert.equal(Object.hasOwn(a, 'fieldwork'), false)
  const raw = { ...old, fieldwork: { canopy: 2, spirefall: '3', kiln: 7, hidden: 4, constructor: 2 } }
  const next = reload(raw)
  assert.deepEqual(next.fieldwork, { canopy: 2 })
  const h = createHabitats(next)
  const p = newPilot()
  travel(p, frontiers[1])
  h.update(p, 0.05)
  assert.ok(h.local.helper)
  const restored = reload(JSON.parse(encodeJournal(next)))
  const { fieldwork, ...remaining } = restored
  assert.deepEqual(fieldwork, { canopy: 2 })
  assert.deepEqual(remaining, a)
  assert.ok(restored.places.has('mirror'))
  assert.equal(restored.progress.coins, 29)
  assert.equal(acceptStudy(restored, '__proto__'), false)
})

test('night roosts support folded wings, and the next dawn releases the birds', () => {
  for (const site of [0, 1]) {
    const { step, b, s } = setup(site)
    step(3)
    s.hour = 23
    step(18)
    const birds = b.animals.filter((a) => a.live && a.kind.perch)
    assert.ok(birds.length)
    for (const a of birds) {
      assert.ok(['listen', 'rest'].includes(a.activity))
      assert.ok(Math.hypot(a.x - a.den.x, a.z - a.den.z) < 0.24)
      assert.ok(Math.abs(a.lift - a.kind.perch) < 0.01)
    }
    s.hour = 8
    step(3)
    assert.ok(birds.every((a) => a.lift > 1))
  }
})

test('rushing between feeding spots clears room for the player and cannot strand a job', () => {
  for (const [index, { home }] of habitats.entries()) {
    const world = obstacles(frontierDistrict(home, true).solids)
    const { s, b, h, p, step } = setup(index, 17.25)
    const town = streetLife()
    for (let frame = 0; frame < 650; frame++) {
      s.hour += 1 / 1200
      if (frame === 160) s.fieldwork = { [home.id]: 2 }
      if (frame < 250) {
        p.x = home.x + 3 * Math.cos(frame * 0.04)
        p.z = home.z - 6 - 2 * Math.sin(frame * 0.06)
        p.vx = 7
      } else if (frame === 250) {
        assert.equal(b.stage, 2)
        p.x += 340
        h.update(p, 0.05)
        assert.equal(h.local, null)
        travel(p, home)
      }
      step(0.05, null, 20)
      town.update(s.hour, p, 0.05, world, false, b)
      for (const a of town.present) assert.equal(world.blocked(a.x, a.y, a.z), false)
      for (const a of b.animals) {
        if (!a.live || a.emerging) continue
        assert.equal(world.blocked(a.x, a.y + 0.01, a.z, 0.5), false)
        if (a.lift < 1.82)
          assert.ok(Math.hypot(a.x - p.x, a.z - p.z) > a.kind.size + 0.2)
        if (a.bed) assert.equal(a.bed.visitor, a)
        for (const n of b.animals) {
          if (a === n || !n.live || n.emerging || n.target === a || a.target === n) continue
          assert.ok(Math.hypot(a.x - n.x, a.z - n.z, a.y - n.y) >= a.kind.size + n.kind.size)
        }
      }
    }
    assert.equal(b.stage, 3)
    assert.ok(b.animals.every((a) => !a.pollen))
  }
})

test('keepers explain the actual local schedules and respond to a nearby event in either language', () => {
  for (const [index, { home, groups }] of habitats.entries()) {
    const { s, b, p } = setup(index)
    const town = streetLife()
    town.update(s.hour, p, 0, undefined, false, b)
    for (const actor of town.present) {
      for (const zh of [false, true]) {
        let ask, words
        const names = []
        const ui = {
          line: (text) => { words = text[+zh] },
          tr: (...text) => text[+zh],
          choice: (key, label, run) => { if (key === 'ask') ask = run },
          mark: (text) => names.push(text),
          back() {}, action() {},
        }
        s.zh = zh
        actor.event = ''
        fieldStory(actor, s, ui)
        const day = words
        fieldStory(actor, { ...s, night: true }, ui)
        assert.notEqual(words, day)
        actor.event = 'alarm'
        fieldStory(actor, s, ui)
        assert.match(words, zh ? /放|慢/ : /heard/)
        ask()
        assert.equal(names.length, groups.length)
        for (const [i, { id }] of groups.entries()) {
          assert.ok(names[i].startsWith(zh ? fauna[id].zh : fauna[id].en))
          for (const h of fauna[id].awake) assert.ok(names[i].includes(h + ':00'))
        }
        assert.equal(fieldStage(s, home.id), 0)
      }
    }
  }
})

test('spatial links use a strict radius and stable ties across negative cells', () => {
  const herd = [{ x: 1, z: -1 }, { x: -1, z: -1 }, { x: 0, z: -1 }, { x: 25, z: -1 }]
  linkNeighbours(herd)
  assert.deepEqual(herd.map((a) => a.neighbour), [2, 2, 0, -1])
})

test('rime wolves flank and alternate their visible windups at low and high frame rates', () => {
  for (const hz of [10, 30, 60, 144]) {
    const battle = combat(obstacles([]), reload({ hour: 21 }))
    const p = { ...newPilot(), x: -636, z: 620, y: surface(-636, 620) }
    const wolves = battle.wildlife.filter((a) => a.home.x === p.x)
    assert.equal(wolves.length, 2)
    const warnings = new Map()
    const strikes = []
    let flank = 0
    for (let i = 0; i < 12 * hz; i++) {
      battle.hp = 100
      battle.update(p, 1 / hz)
      assert.ok(wolves.filter((a) => a.charge || a.lunge).length <= 1)
      for (const a of wolves) {
        flank = Math.max(flank, Math.abs(a.x - p.x))
        if (a.charge && !warnings.has(a)) warnings.set(a, i)
        if (!a.charge && warnings.has(a)) {
          assert.ok(a.lunge > 0)
          assert.ok((i - warnings.get(a) + 1) / hz >= a.kind.tell)
          warnings.delete(a)
          assert.notEqual(strikes.at(-1), a)
          strikes.push(a)
        }
      }
    }
    assert.ok(flank > 1.1 && strikes.length >= 8)
    assert.ok(wolves.every((a) => a.hunting))
  }
})

test('hostile patrols respect the ward, and the local index retains pending returns and kills', () => {
  const { p, home, s } = setup()
  const battle = combat(obstacles([]), s)
  const guard = battle.wildlife.find((a) => a.species === 'colossus')
  Object.assign(guard, { hunting: true, x: home.x - 2, z: home.z, floor: home.y, charge: 0.999 })
  battle.update(p, 0.12)
  assert.equal(battle.hp, 100)
  assert.equal(guard.hunting, false)
  assert.equal(guard.returning, true)
  assert.ok(battle.patrols.ground.length < battle.wildlife.length)
  const down = battle.patrols.ground.find((a) => a !== guard)
  down.alive = false
  down.deadUntil = battle.time + 3
  Object.assign(p, { x: 1080, z: -900 })
  battle.update(p, 0.1)
  assert.ok(battle.patrols.ground.includes(down))
  assert.ok(battle.patrols.ground.includes(guard))
  for (let i = 0; i < 32; i++) battle.update(p, 0.1)
  assert.equal(down.alive, true)
  p.x += 20
  battle.update(p, 0.1)
  assert.ok(!battle.patrols.ground.includes(down))
})
