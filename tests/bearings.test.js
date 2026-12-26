import test from 'node:test'
import assert from 'node:assert/strict'
import { headingStrip, placeMarker } from '../src/realm/bearings.js'

function marker() {
  let writes = 0
  let left = ''
  let hidden = false
  return {
    style: {
      set left(value) { writes++; left = value },
      get left() { return left },
    },
    set hidden(value) { writes++; hidden = value },
    get hidden() { return hidden },
    get writes() { return writes },
  }
}

test('steady headings skip DOM writes while a moving target can still shift the pointer', () => {
  const labels = Array.from({ length: 8 }, marker)
  const update = headingStrip(labels)
  const needle = marker()
  update(0)
  placeMarker(needle, 12)
  const first = labels.map((el) => el.writes)
  for (let frame = 0; frame < 600; frame++) {
    update(0)
    placeMarker(needle, 12.001)
  }
  assert.deepEqual(labels.map((el) => el.writes), first)
  assert.equal(needle.writes, 1)
  placeMarker(needle, -46)
  assert.equal(needle.style.left, '4%')
  placeMarker(needle, 12)
  assert.equal(needle.style.left, '62%')
})

test('cardinal labels wrap through north in both directions within 0.005 percent', () => {
  const labels = Array.from({ length: 8 }, marker)
  const update = headingStrip(labels)
  for (const sign of [1, -1]) {
    for (let i = 0; i < 720; i++) {
      const yaw = (sign * i * Math.PI) / 180
      update(yaw)
      labels.forEach((el, j) => {
        const turn = j * Math.PI / 4 - yaw
        const dx = Math.atan2(Math.sin(turn), Math.cos(turn))
        assert.equal(el.hidden, Math.abs(dx) > 1.43)
        if (!el.hidden) assert.ok(Math.abs(parseFloat(el.style.left) - (50 + 31.83 * dx)) <= 0.005001)
      })
    }
  }
})
