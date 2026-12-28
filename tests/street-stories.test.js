import assert from 'node:assert/strict'
import test from 'node:test'
import { streetLife } from '../src/realm/street-life.js'
import { streetStory } from '../src/realm/street-stories.js'
import { falls, moonsail, mistfen, orchard, sunpost } from '../src/realm/valley.js'

function visit(s, id) {
  const actor = streetLife().actors.find((a) => a.id === id)
  const menu = { saves: 0 }
  const open = () => streetStory(actor, s, ui)
  const ui = {
    tr: (en, zh) => (s.zh ? zh : en),
    line(text) {
      menu.text = ui.tr(...text)
      menu.buttons = {}
      menu.note = menu.route = undefined
    },
    mark(text) {
      menu.note = text
    },
    choice(kind, label, click) {
      assert.ok(!menu.buttons[kind], 'duplicate choice: ' + kind)
      return (menu.buttons[kind] = { label, click })
    },
    back: () => ui.choice('back', 'Back', open),
    action(_, click) {
      assert.equal(menu.route, undefined)
      menu.route = click
    },
    follow(place) {
      menu.target = place
    },
    save: () => ++menu.saves,
    paid: () => ui.save(),
    leave: () => assert.fail('unexpected exit'),
  }
  open()
  return menu
}

test('Juniper handles delivery first, but a full purse never blocks the letter or directions', () => {
  const s = {
    zh: true,
    met: ['pip', 'juniper', 'bram'],
    harvest: 'delivery',
    places: new Set([orchard.id]),
    progress: { coins: 999999 },
    mail: { phase: 'carrying' },
  }
  const m = visit(s, 'juniper')
  assert.deepEqual(Object.keys(m.buttons), ['deliver', 'ask', 'back'])
  assert.ok(m.buttons.deliver.disabled)
  assert.equal(m.route, undefined)
  assert.equal(m.note, undefined)
  m.buttons.ask.click()
  assert.match(m.buttons.favor.label, /皮普/)
  m.buttons.favor.click()
  assert.match(m.note, /24 金幣/)
  assert.deepEqual(Object.keys(m.buttons), ['take', 'back'])
  assert.equal(s.mail.petal, undefined)
  m.buttons.take.click()
  assert.match(m.note, /32 金幣/)
  assert.equal(s.harvest, 'delivery')
  s.progress.coins = 10
  m.buttons.back.click()
  m.buttons.deliver.click()
  assert.equal(s.progress.coins, 45)
  assert.equal(m.route, undefined)
  m.buttons.back.click()
  m.buttons.favor.click()
  assert.equal(m.buttons.take, undefined)
  m.buttons.back.click()
  m.buttons.ask.click()
  assert.equal(m.note, undefined)
  m.route()
  assert.equal(m.target, falls)
  assert.equal(m.saves, 2)
})

test('Pip and Wick keep rumors, directions and postage in separate branches', () => {
  const s = { met: ['pip', 'wick'], hour: 18 }
  const pip = visit(s, 'pip')
  pip.buttons.favor.click()
  assert.equal(s.mail, undefined)
  assert.equal(pip.buttons.stars, undefined)
  pip.buttons.take.click()
  assert.equal(s.mail.phase, 'carrying')
  pip.buttons.back.click()
  assert.equal(pip.route, undefined)
  pip.buttons.stars.click()
  assert.equal(pip.note, undefined)
  pip.route()
  assert.equal(pip.target, moonsail)
  const wick = visit(s, 'wick')
  assert.equal(wick.route, undefined)
  wick.buttons.fen.click()
  wick.route()
  assert.equal(wick.target, mistfen)
  wick.buttons.back.click()
  wick.buttons.favor.click()
  assert.equal(wick.buttons.fen, undefined)
  wick.buttons.take.click()
  assert.equal(s.mail.flame, true)
  assert.equal(wick.saves, 1)
  pip.buttons.back.click()
  pip.buttons.favor.click()
  assert.match(pip.text, /Juniper/)
  assert.doesNotMatch(pip.text, /Wick/)
  assert.match(pip.note, /32 gold/)
  pip.route()
  assert.equal(pip.target, sunpost)
  assert.equal(pip.saves, 1)
})
