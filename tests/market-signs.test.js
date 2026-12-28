import test from 'node:test'
import assert from 'node:assert/strict'
import { hosts } from '../src/realm/journey.js'
import { takeFavor, claimFavor } from '../src/realm/market-favors.js'
import {
  favorGlyph,
  marketSigns,
  onMarketStreet,
  streetBadge,
  streetPilot,
  streetSign,
} from '../src/realm/market-plan.js'
import { village } from '../src/realm/valley.js'

test('Lamplight signs signal introductions, offers and hand-ins without granting favors', () => {
  const s = {
    stock: {},
    met: [],
    places: new Set(),
    chimes: new Set(),
    progress: { ranks: { wand: 0 } },
  }
  const flags = () => marketSigns.map(({ host }) => favorGlyph(s, host.id))
  assert.deepEqual(new Set(marketSigns.map((mark) => mark.host)), new Set(hosts))
  assert.deepEqual(flags(), ['!', '!', '!'])
  assert.equal(s.favors, undefined)
  s.met.push('fox', 'hare', 'owl')
  assert.deepEqual(flags(), ['!', '!', '!'])
  for (const id of s.met) assert.ok(takeFavor(s, id))
  assert.deepEqual(flags(), ['', '', ''])
  s.progress.ranks.wand = 1
  assert.deepEqual(flags(), ['', '✓', ''])
  s.places.add('falls')
  s.chimes.add('lantern')
  assert.deepEqual(flags(), ['✓', '✓', '✓'])
  assert.ok(claimFavor(s, 'hare', 'prism'))
  assert.deepEqual(flags(), ['✓', '', '✓'])
  assert.ok(claimFavor(s, 'fox', 'dew'))
  assert.deepEqual(flags(), ['', '', '✓'])
  s.mintBed = { leaf: 'picked' }
  assert.deepEqual(flags(), ['✓', '', '✓'])
  s.mintBed.leaf = 'brewed'
  assert.deepEqual(flags(), ['', '', '✓'])
})

test('street badges stay clear of the pilot, all three signs and the bezel while scrolling', () => {
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  for (let x = -17; x <= 17; x++) {
    for (let z = -27; z <= 27; z++) {
      const p = { x: village.x + x, z: village.z + z, y: village.y }
      if (!onMarketStreet(p, true)) continue
      const pilot = streetPilot(p)
      const signs = marketSigns.map((sign) => streetSign(sign, pilot))
      const badges = []
      for (const sign of marketSigns) {
        const badge = streetBadge(sign, pilot)
        assert.ok(badge)
        assert.ok(Math.hypot(badge.x, badge.y) <= 62)
        assert.ok(distance(badge, pilot) >= 19)
        for (const other of signs) assert.ok(distance(badge, other) >= 18.5)
        for (const other of badges) assert.ok(distance(badge, other) >= 17)
        badges.push(badge)
        // An unrelated compass diamond takes precedence over a favor.
        const alternative = streetBadge(sign, pilot, badge)
        if (alternative) assert.ok(distance(badge, alternative) >= 17)
      }
    }
  }
})
