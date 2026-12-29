import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { patrolPoint, plates } from '../src/realm/bestiary.js'
import { monsterId } from '../src/realm/achievements.js'
import { combat } from '../src/realm/combat.js'
import { readJournal } from '../src/realm/journal.js'
import { obstacles, newPilot, surface } from '../src/realm/valley.js'
import { territories } from '../src/realm/wildlife.js'

test('every enemy has one illustrated entry with the live health and bilingual advice', () => {
  const battle = combat(obstacles([]), readJournal(null, 'en'))
  const live = new Map([...battle.enemies, ...battle.wildlife.filter(e => e.home.habitat !== 'loom')].map((e) => [monsterId(e), e]))
  assert.equal(live.size, 24)
  assert.deepEqual(new Set(plates.map((entry) => entry.tag)), new Set(live.keys()))
  assert.equal(plates.length, live.size)
  for (const entry of plates) {
    assert.equal(entry.hp, live.get(entry.tag).maxHp)
    assert.ok(entry.notes.length === 4 && entry.notes.every(Boolean))
    assert.notEqual(entry.name(true), entry.name(false))
    const file = readFileSync(new URL('../src/realm/' + entry.img, import.meta.url))
    assert.equal(file.toString('ascii', 8, 12), 'WEBP')
  }
})
test('patrol routes choose the nearest actual territory even when loot tables overlap', () => {
  const player = newPilot()
  for (const entry of plates.filter((e) => e.ground)) {
    const target = patrolPoint(entry.id, player)
    const distance = (t) => Math.hypot(t.x - player.x, t.z - player.z)
    assert.equal(
      distance(target),
      Math.min(...territories.filter((t) => t.species === entry.id).map(distance)),
    )
    assert.equal(target.y, surface(target.x, target.z))
    assert.equal(target.zh, entry.name(true))
  }
  assert.equal(patrolPoint('unknown', player), null)
})
