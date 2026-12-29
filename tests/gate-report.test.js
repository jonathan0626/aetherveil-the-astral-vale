import test from 'node:test'
import assert from 'node:assert/strict'
import { readGate } from '../src/realm/gate-report.js'
import { plates } from '../src/realm/bestiary.js'
import { eyrie, gates, sites } from '../src/realm/valley.js'
import { canTravel } from '../src/realm/journey.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import { chests, locked } from '../src/realm/treasure.js'
import { chartFrame, localFrame } from '../src/realm/atlas.js'

test('district pins keep the original valley scale and remain distinct at phone width', () => {
  for (const points of [gates, chests]) {
    const east = points.find(site => site.id === (points === gates ? 'gale' : 'windloom'))
    assert.ok(east)
    const center = points.filter(site => site !== east)
    for (const target of points) {
      const frame = localFrame(points, target)
      assert.deepEqual(frame.marks.map(pin => pin.site), target === east ? [east] : center)
      if (target === east) {
        assert.equal(frame.width, 420)
      } else {
        assert.deepEqual([frame.x, frame.z, frame.width],
          points === gates ? [2, 5, 420] : [47.5, -41, 729])
      }
      for (const pin of frame.marks) {
        const { x, z } = pin.site
        assert.ok(pin.x > .11 && pin.x < .89 && pin.y > .11 && pin.y < .89)
        assert.ok(Math.abs((pin.x-.5)*frame.width+frame.x-x) < 1e-9)
        assert.ok(Math.abs((pin.y-.5)*frame.width+frame.z-z) < 1e-9)
        for (const q of frame.marks) if (q !== pin)
          assert.ok(Math.hypot(pin.x-q.x, pin.y-q.y)*260 >= (points===gates ? 48 : 15))
      }
    }
  }
})

test('the patrol overview keeps every gate selectable from either district', () => {
  for (const target of [eyrie, gates[0]]) {
    const { marks } = chartFrame(target, false)
    assert.deepEqual(marks.map(pin => pin.site), [...sites, ...gates])
    for (const gate of gates) {
      const pin = marks.find(p => p.site === gate)
      assert.ok(pin.x > 0 && pin.x < 1 && pin.y > 0 && pin.y < 1)
      assert.equal(marks.filter(p => p.x === pin.x && p.y === pin.y).length, 1)
    }
  }
})

test('each gate previews its own two attack patterns and real vault without registering a sighting', () => {
  for (const zh of [false, true]) {
    const s = readJournal({ getItem: () => null }, zh ? 'zh-TW' : 'en')
    const original = encodeJournal(s)
    const tips = new Set(), prizes = new Set()
    for (const gate of gates) {
      const boss = readGate(s,gate,true)
      const warden = readGate(s,gate,false)
      assert.equal(boss.entry,plates.find(v=>v.tag === 'boss:'+gate.id))
      assert.equal(warden.entry,plates.find(v=>v.tag === 'warden:'+gate.id))
      assert.ok(boss.entry.hp > warden.entry.hp)
      for (const row of [boss,warden]) {
        assert.equal(/[\u4e00-\u9fff]/.test(row.hint),zh)
        assert.ok(row.hint.length > 8 && row.attack && row.reward && row.name)
        assert.equal(row.status,'sealed')
        assert.equal(row.vault.gate, gate.id)
        tips.add(row.hint)
        prizes.add(row.vault.id)
      }
    }
    assert.equal(prizes.size,gates.length)
    assert.equal(tips.size,gates.length*2)
    assert.equal(encodeJournal(s),original)
    assert.equal(readGate(s,sites[0]),undefined)
    assert.equal(readGate(s,{...gates[0]}),undefined)
  }
})
test('a victory unmasks just its own vault without unlocking travel or duplicating a claim', () => {
  const s = readJournal({ getItem: () => null }, 'en')
  for (const gate of gates) {
    const { vault } = readGate(s, gate)
    assert.ok(locked(vault,s))
    s.victories.add(gate.id)
    assert.equal(readGate(s,gate).status,'ready')
    assert.equal(canTravel(s,gate),false)
    s.opened.add(vault.id)
    assert.equal(readGate(s,gate).status,'taken')
  }
})
