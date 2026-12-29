import test from 'node:test'
import assert from 'node:assert/strict'
import { achievements } from '../src/realm/achievements.js'
import { fireVolley, nextAttack } from '../src/realm/attacks.js'
import { eyrie, gates, cloudloom, surface, obstacles } from '../src/realm/valley.js'
import { windloomEyrie } from '../src/realm/windloom-eyrie.js'
import { eyriePath } from '../src/realm/high-road.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import { streetLife } from '../src/realm/street-life.js'
import { loomTalk } from '../src/realm/loom-talk.js'

const reload = s => readJournal({ getItem: () => encodeJournal(s) }, 'en')
function hear(a, s) {
  const ui = {
    tr: (en, zh) => s.zh ? zh : en,
    line: words => { ui.words = ui.tr(...words) },
    choice: (kind, label, run) => { ui[kind] = run },
    action() {}, back() {}, leave() {}, mark() {},
    paid() { ui.claims++; return true },
    claims: 0,
  }
  loomTalk(a, s, ui)
  return ui
}

test('Old gate and bestiary achievements remain available before any eastern visits', () => {
  const victories = gates.filter(g => g !== eyrie).map(g => g.id)
  const s = reload({ victories })
  for (const id of ['briar','ember','frost','storm','crown','colossus','scorpion','scarab'])
    s.bestiary['ground:' + id] = 0
  const saved = reload(s)
  const badges = achievements(saved)
  for (const id of ['victory', 'bestiary']) assert.ok(badges.find(b => b.id === id).ready)
  assert.equal(saved.places.has('gale'), false)
  assert.equal(saved.bestiary['boss:gale'], undefined)
})

test('Keepers face the feeding beds on their own shift, with bilingual warnings', () => {
  const street = streetLife()
  const p = { ...cloudloom, z: cloudloom.z + 14, yaw: 0, onGround: true }
  for (const [id, hour, wild] of [['iri', 11.3, /緋翎雉|scarlet/], ['kestrel', 1.8, /衝|charge/]]) {
    street.update(hour, p)
    const a = street.present.find(v => v.id === id)
    assert.ok(a.feeding && a.lookY < a.y + 1 && Math.abs(a.lookX - a.x) < 2)
    for (const zh of [true, false]) {
      const ui = hear(a, { zh })
      ui.look()
      assert.match(ui.words, wild)
      ui.favor()
      assert.match(ui.words, id === 'iri' ? /風磨|Silk Mill/ : /巢庭|Eyrie/)
    }
    street.update(hour + .25, p)
    assert.equal(a.feeding, false)
    assert.equal(hear(a, {}).look, undefined)
  }
})

test('The repaired satchel needs both discoveries, survives restarts and pays exactly once', () => {
  const iri = { id: 'iri' }, courier = { id: 'kestrel' }
  const s = reload({ friends: ['silkmoth'], satchel: 'delivered', windweave: 1, places: ['cloudloom'] })
  assert.equal(s.satchel, undefined)
  const early = hear(iri, s)
  early.favor()
  assert.equal(early.take, undefined)
  s.victories.add('gale')
  const repair = hear(iri, s)
  repair.favor()
  assert.equal(s.satchel, undefined)
  repair.take()
  repair.take()
  assert.equal(repair.claims, 1)
  const next = reload(s)
  assert.equal(next.satchel, 'stitched')
  next.progress.coins = 999970
  const end = hear(courier, next)
  end.favor()
  end.deliver()
  assert.equal(next.satchel, 'stitched')
  next.progress.coins--
  end.deliver()
  end.deliver()
  assert.equal(end.claims, 1)
  assert.equal(next.progress.coins, 999999)
  const closed = reload(next)
  assert.equal(closed.satchel, 'delivered')
  assert.equal(closed.windweave, 1)
  const again = hear(courier, closed)
  again.favor()
  assert.equal(again.deliver, undefined)
})

test('The opening leaves a safe lane before retargeting the gold thread', () => {
  const eye = { x: 0, y: 1.68, z: 16 }
  for (const enraged of [false, true]) {
    const boss = { gate: eyrie, level: 6, x: 0, y: 6, z: 0, boss: true, enraged }
    const pool = Array.from({ length: 8 }, () => ({}))
    const n = fireVolley(pool, boss, eye, {})
    assert.equal(n, enraged ? 6 : 4)
    const first = pool.slice(0, n)
    assert.ok(first.every(o => o.hue === eyrie.hue && Math.abs(o.vx * eye.z / o.vz) > 2))
    assert.equal(first.filter(o => o.vx < 0).length, n / 2)
    assert.ok(nextAttack(boss) > 1.15)
    assert.equal(fireVolley(pool, boss, { ...eye, x: 5 }, {}), 1)
    assert.equal(pool[n].hue, 0xffcc6e)
    assert.ok(Math.abs(pool[n].vx * eye.z / pool[n].vz - 5) < 1e-6)
    assert.equal(boss.remaining, 0)
  }
})

test('The walk-in route stays open and the loom reuses three draws across transitions', () => {
  for (const low of [true, false]) {
    const court = windloomEyrie(low)
    const world = obstacles(court.solids)
    for (let i = 1; i < eyriePath.length; i++) {
      const [x, z] = eyriePath[i - 1], [a, b] = eyriePath[i]
      let y = surface(x, z)
      for (let n = 1; n <= 64; n++) {
        const u = x + (a - x) * n / 64, v = z + (b - z) * n / 64
        const h = surface(u, v)
        assert.ok(Math.abs(h - y) < .24)
        assert.ok(!world.blocked(u, h, v))
        y = h
      }
    }
    const original = court.group.children.map(m => m.geometry)
    assert.equal(original.length, 3)
    for (let i = 0; i < 10; i++) {
      court.update(cloudloom, false)
      assert.equal(court.group.visible, false)
      court.update(eyrie, i > 4)
      assert.ok(court.group.visible && court.group.children.every((m, n) => m.visible && m.geometry === original[n]))
    }
  }
})
