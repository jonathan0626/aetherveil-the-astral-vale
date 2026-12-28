import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { meet } from '../src/realm/first-light.js'
import { encodeJournal, readJournal } from '../src/realm/journal.js'
import { journey } from '../src/realm/journey.js'
import { orchard as mill } from '../src/realm/orchard.js'
import {
  farmAction,
  farmHint,
  finishedPress,
  harvest,
  pressNote,
  pressStage,
  pressTarget,
  settlePress,
} from '../src/realm/orchard-life.js'
import { activityName, streetLife } from '../src/realm/street-life.js'
import { streetStory } from '../src/realm/street-stories.js'
import { move, newPilot, obstacles, orchard, travel, village } from '../src/realm/valley.js'
import { createWildlife, feedFlock, flockStage } from '../src/realm/wildlife.js'

const { solids, lintels } = mill(orchard, true, new Texture(), new Texture())
const field = obstacles(solids, lintels)
const reload = (s) => readJournal({ getItem: () => encodeJournal(s) }, 'en')
const here = (u, v) => ({ ...newPilot(), x: orchard.x + u, y: orchard.y, z: orchard.z + v })
const fed = () => reload({ places: [orchard.id], harvest: 'fed', met: ['bram'] })

function walk(p, u, v) {
  const { x, z } = here(u, v)
  const distance = () => Math.hypot(x - p.x, z - p.z)
  for (let i = 0; i < 100 && distance() > 0.42; i++) {
    p.yaw = Math.atan2(x - p.x, p.z - z)
    move(p, { forward: 1 }, 0.05, field)
  }
  assert.ok(distance() <= 0.42, 'blocked walking to ' + [u, v])
  assert.ok(p.onGround && !field.blocked(p.x, p.y, p.z))
}

test('A visitor walks the real picking, pressing and feeding route and resumes at each step', () => {
  let s = reload({})
  const p = newPilot()
  travel(p, orchard)
  assert.equal(pressStage(s), 0)
  assert.equal(farmAction(s, here(9, 2)), undefined)
  assert.deepEqual(journey(s).tick(p, 1), { site: orchard })
  assert.ok(!harvest(s, here(0, 0.5)))
  walk(p, 0, 4.5)
  walk(p, 9, 1.9)
  assert.equal(farmAction(s, p), 'Pick wind apples')
  assert.equal(farmAction({ ...s, zh: true }, p), '採集風蘋果')
  assert.ok(harvest(s, p))
  s = reload(s)
  assert.equal(s.harvest, 'basket')
  assert.equal(pressStage(s), 1)
  assert.equal(farmAction(s, p), undefined)
  assert.ok(!harvest(s, here(-12, 2)))
  walk(p, 0, 0.5)
  assert.equal(farmAction(s, p), 'Work the press')
  assert.ok(harvest(s, p))
  s = reload(s)
  assert.equal(s.harvest, 'pressed')
  assert.equal(pressStage(s), 2)
  walk(p, -11, 4.5)
  walk(p, -12, 1.95)
  assert.equal(farmAction(s, p), 'Fill the trough')
  const herd = createWildlife()
  const ram = herd.find((e) => e.home.habitat === 'fold')
  ram.returning = true
  assert.equal(
    harvest(s, p, () => feedFlock(herd)),
    false,
  )
  assert.equal(s.harvest, 'pressed')
  ram.returning = false
  assert.ok(harvest(s, p, () => feedFlock(herd)))
  assert.equal(flockStage(herd), 'approach')
  s = reload(s)
  assert.equal(s.harvest, 'fed')
  assert.equal(pressStage(s), 3)
  assert.match(farmHint(s, p), /Bram/)
  assert.ok(!harvest(s, p))
  assert.equal(settlePress(s, 'bottled'), false, 'Bram has not met this visitor')
})

test('Each station requires a grounded visitor in reach and never consumes a remote offer', () => {
  for (const [stage, x, z] of [
    [undefined, 9, 0],
    ['basket', 0, -1.4],
    ['pressed', -12, 0],
  ]) {
    const s = reload({ places: [orchard.id], harvest: stage })
    const p = here(x, z + 2)
    assert.ok(farmAction(s, p))
    for (const patch of [
      { court: true },
      { flying: true },
      { landing: true },
      { onGround: false },
      { y: p.y + 2 },
      { z: p.z + 1.5 },
    ]) {
      assert.ok(!harvest(s, { ...p, ...patch }, () => assert.fail('unreachable offer')))
      assert.equal(s.harvest, stage)
    }
  }
})

test('Bram bottles precisely two elixirs, leaving a full pack and the other choice untouched', () => {
  const s = fed()
  for (const count of [98, 99, NaN, -1, 2.5]) {
    s.stock.elixir = count
    assert.equal(settlePress(s, 'bottled'), false)
    assert.equal(s.stock.elixir, count)
    assert.equal(s.harvest, 'fed')
  }
  s.stock.elixir = 97
  assert.ok(settlePress(s, 'bottled'))
  const kept = reload(s)
  assert.equal(kept.harvest, 'bottled')
  assert.ok(finishedPress(kept))
  assert.equal(farmHint(kept, here(0, 2)), undefined)
  meet(kept, 'juniper')
  for (const choice of ['delivery', 'bottled', 'shared'])
    assert.equal(settlePress(kept, choice), false)
  assert.equal(kept.stock.elixir, 99)
  assert.equal(kept.progress.coins, 0)
})

test('Delivery changes the route but only Juniper can pay, once, with room for all 35 coins', () => {
  const s = fed()
  assert.equal(pressTarget(s), orchard)
  assert.equal(settlePress(s, 'shared'), false)
  assert.ok(settlePress(s, 'delivery'))
  const carrying = reload(s)
  assert.equal(pressStage(carrying), 4)
  assert.equal(pressTarget(carrying), village)
  assert.match(farmHint(carrying, village), /Juniper/)
  assert.match(pressNote({ ...carrying, zh: true }), /杜松/)
  assert.equal(carrying.progress.coins, 0)
  assert.equal(settlePress(carrying, 'bottled'), false)
  assert.equal(settlePress(carrying, 'shared'), false)
  meet(carrying, 'juniper')
  for (const count of [999965, 999999, NaN, -1, 2.5]) {
    carrying.progress.coins = count
    assert.equal(settlePress(carrying, 'shared'), false)
    assert.equal(carrying.progress.coins, count)
    assert.equal(carrying.harvest, 'delivery')
  }
  carrying.progress.coins = 999964
  assert.ok(settlePress(carrying, 'shared'))
  const kept = reload(carrying)
  assert.equal(kept.harvest, 'shared')
  assert.ok(finishedPress(kept))
  assert.equal(settlePress(kept, 'shared'), false)
  assert.equal(settlePress(kept, 'bottled'), false)
  assert.equal(kept.progress.coins, 999999)
  assert.equal(kept.stock.elixir, 0)
  assert.equal(farmHint(kept, village), undefined)
})

test('Old saves and unearned harvest receipts do not grant a reward or bypass discovery', () => {
  for (const record of [
    {},
    { harvest: 'pressed' },
    { harvest: 'fed', met: ['bram'] },
    { places: [orchard.id], harvest: 'delivery' },
    { places: [orchard.id], harvest: 'bottled', met: ['juniper'] },
    { places: [orchard.id], harvest: 'shared', met: ['bram'] },
    { places: [orchard.id], harvest: 'forged', met: ['bram', 'juniper'] },
  ]) {
    const s = reload(record)
    assert.equal(s.harvest, undefined)
    assert.equal(pressStage(s), 0)
    assert.equal(s.progress.coins + s.stock.elixir, 0)
  }
})

test('Bram visits every station and calls the flock once at each of four daily feedings', () => {
  const life = streetLife()
  const bram = life.walkers.find((a) => a.id === 'bram')
  const p = here(0, 7)
  const calls = [],
    duties = new Set()
  life.update(5.99, p)
  assert.equal(life.nearby(p), undefined)
  for (let tick = 0; tick < 14 * 600; tick++) {
    const hour = 6 + tick / 600
    life.update(hour, p, 0.1, field)
    assert.ok(!field.blocked(bram.x, bram.y, bram.z))
    if (!tick) {
      assert.equal(life.nearby(p), bram)
      assert.equal(bram.lookX, p.x)
    }
    if (bram.activity === 'work') duties.add(activityName(bram, false))
    if (life.caller) {
      assert.equal(life.caller, bram)
      assert.ok(bram.pour > 0)
      assert.equal(bram.x, orchard.x - 11)
      calls.push(hour)
    }
  }
  assert.deepEqual(duties, new Set(['At the press', 'Tending the trough', 'Gathering apples']))
  assert.deepEqual(calls, [6.25, 10.25, 14.25, 18.25])
  life.update(20, p)
  assert.equal(bram.activity, 'sleep')
  assert.equal(life.nearby(p, bram), undefined)
})

test('No late meal is dispatched by travel, skipped time, leaving the orchard or a greeting', () => {
  const life = streetLife()
  const p = here(0, 7)
  life.update(6.25, p, 0.1, field)
  assert.equal(life.caller, undefined)
  life.update(10.25, p, 0.1, field)
  assert.equal(life.caller, undefined)
  life.update(14.249, village, 0.1, field)
  life.update(14.25, p, 0.1, field)
  assert.equal(life.caller, undefined)
  const guest = here(-11, 6.5)
  life.update(18.249, guest, 0.1, field)
  life.update(18.25, guest, 0.1, field)
  assert.equal(life.nearby(guest).id, 'bram')
  assert.equal(life.caller, undefined)
  life.update(18.251, p, 0.1, field)
  assert.equal(life.caller, undefined)
})

test('Conversation keeps the delivery open with a full bag, and retries a full purse at Juniper', () => {
  const s = fed()
  const { walkers } = streetLife()
  const bram = walkers.find((a) => a.id === 'bram')
  const juniper = walkers.find((a) => a.id === 'juniper')
  const replies = new Map(),
    payouts = []
  let route
  const ui = {
    tr: (en) => en,
    line: () => replies.clear(),
    choice(key, label, click) {
      const button = { label, click, disabled: false }
      replies.set(key, button)
      return button
    },
    mark() {},
    back() {},
    leave() {},
    action: (_, run) => run(),
    paid: (a) => payouts.push(a.id),
    follow: (point) => {
      route = point
    },
    save: () => true,
  }
  s.stock.elixir = 98
  streetStory(bram, s, ui)
  assert.ok(replies.get('take').disabled)
  replies.get('deliver').click()
  assert.equal(route, village)
  assert.equal(s.harvest, 'delivery')
  meet(s, 'juniper')
  s.progress.coins = 999998
  streetStory(juniper, s, ui)
  assert.ok(replies.get('deliver').disabled)
  s.progress.coins = 12
  streetStory(juniper, s, ui)
  const button = replies.get('deliver')
  assert.ok(!button.disabled)
  button.click()
  button.click()
  assert.equal(s.progress.coins, 47)
  assert.deepEqual(payouts, ['juniper'])
  streetStory(juniper, s, ui)
  assert.ok(!replies.has('deliver'))
})
