import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pilotData, clock } from '../src/pilot.js'
test('timing is stable on minute boundaries', () => {
  assert.equal(clock(0), '00:00.00')
  assert.equal(clock(0.29), '00:00.29')
  assert.equal(clock(59.999), '00:59.99')
  assert.equal(clock(60), '01:00.00')
})
test('records are per course, saved only for improvements', () => {
  const s = {
    getItem() {
      return this.obj
    },
    setItem(k, v) {
      this.obj = v
    },
  }
  const p = pilotData(s)
  assert.ok(p.record('orbit', 23))
  assert.ok(!p.record('orbit', 24))
  assert.ok(!p.record('free', 1))
  assert.ok(p.record('weave', 62))
  assert.ok(p.record('orbit', 22.5))
  assert.deepEqual(pilotData(s).best, { orbit: 22.5, weave: 62 })
})
test('privacy settings and malformed saves cannot lock out pilots', () => {
  const p = pilotData(null, 'zh')
  assert.equal(p.lang, 'zh')
  assert.ok(p.record('orbit', 60))
  assert.equal(p.save(), false)
  assert.deepEqual(pilotData({ getItem: () => '{bad' }).best, {})
  assert.deepEqual(
    pilotData({ getItem: () => '{"best":{"orbit":-1,"weave":"X","non":11}}' }).best,
    {},
  )
})
