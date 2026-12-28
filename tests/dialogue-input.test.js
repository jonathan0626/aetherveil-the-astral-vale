import test from 'node:test'
import assert from 'node:assert/strict'
import { dialogueInput } from '../src/realm/dialogue-input.js'

// Exercise the capture listeners with deterministic input timestamps.
function surface() {
  const handlers = {}
  return {
    addEventListener(type, handler) {
      handlers[type] = handler
    },
    send(type, props = {}) {
      const e = {
        ...props,
        preventDefault() { this.defaultPrevented = true },
        stopImmediatePropagation() { this.stopped = true },
      }
      handlers[type](e)
      assert.equal(e.defaultPrevented, e.stopped)
      return !e.stopped
    },
  }
}
function button(id) {
  return {
    id, nodeType: 1, dataset: {},
    matches: () => false,
    closest(selector) { return selector === 'button' ? this : null },
  }
}
function setup() {
  const body = { dataset: { mode: 'story' } }
  const scope = { ...surface(), document: { ...surface(), body } }
  const story = { ...surface(), contains: (el) => el !== body }
  const clear = dialogueInput(story, scope)
  function key(code, timeStamp, target, props) {
    return scope.send('keydown', { code, timeStamp, target, ...props })
  }
  return { story, scope, body, clear, key }
}

test('holding E through opening or closing a conversation never activates the new screen', () => {
  const { scope, body, clear, key } = setup()
  body.dataset.mode = 'play'
  assert.ok(key('KeyE', 0, body))
  body.dataset.mode = 'story'
  assert.ok(!key('KeyE', 200, button('nextLine')))
  scope.send('keyup', { code: 'KeyE' })
  assert.ok(key('KeyE', 420, button('accept')))
  clear()
  body.dataset.mode = 'play'
  assert.ok(!key('KeyE', 550, body, { repeat: true }))
  assert.ok(!key('KeyE', 680, body))
  scope.send('keyup', { code: 'KeyE' })
  assert.ok(key('KeyE', 740, body))
})

test('a held choice cannot confirm its replacement or skip a line after a key bounce', () => {
  for (const code of ['Enter', 'Space', 'NumpadEnter', 'Digit1', 'Numpad2']) {
    const { scope, key } = setup()
    assert.ok(key(code, 0, button('ask')))
    assert.ok(!key(code, 370, button('take'), { repeat: true }))
    scope.send('keyup', { code })
    assert.ok(key(code, 530, button('take')))
    scope.send('keyup', { code })
    assert.ok(!key(code, 534, button('confirm')))
    assert.ok(key(code, 600, button('confirm')))
    scope.send('blur')
    assert.ok(key(code, 650, button('done')))
  }
})

test('typing, IME and navigation keys stay native. Losing visibility releases a missed keyup', () => {
  const { scope, key } = setup()
  const input = { nodeType: 1, matches: () => true }
  assert.ok(key('KeyE', 0, input, { repeat: true }))
  assert.ok(key('Enter', 0, button('ask'), { isComposing: true, repeat: true }))
  assert.ok(key('ArrowDown', 0, button('ask'), { repeat: true }))
  assert.ok(key('Space', 0, button('ask')))
  scope.document.hidden = true
  scope.document.send('visibilitychange')
  assert.ok(key('Space', 430, button('ask')))
})

test('each touch advances once, even when the browser increments the tap count', () => {
  const { story, clear } = setup()
  const target = button('nextLine')
  for (let i = 1; i <= 3; i++) {
    const tap = { target, pointerId: i, pointerType: 'touch', detail: i, timeStamp: 55 * i }
    story.send('pointerdown', tap)
    assert.ok(story.send('click', tap))
    assert.ok(!story.send('click', { ...tap, timeStamp: tap.timeStamp + 30 }))
  }
  const tap = { target, pointerId: 4, pointerType: 'touch', detail: 1, timeStamp: 280 }
  story.send('pointerdown', tap)
  assert.ok(!story.send('click', { ...tap, target: button('accept') }))
  story.send('pointercancel', tap)
  assert.ok(!story.send('click', tap))
  story.send('pointerdown', tap)
  clear()
  assert.ok(!story.send('click', tap))
})

test('hidden or disabled choices cannot enter the transcript. Text fields still accept focus', () => {
  const { story } = setup()
  const target = button('nextLine')
  target.disabled = true
  assert.ok(!story.send('click', { target }))
  target.disabled = false
  target.closest = (selector) => ['button', '[hidden]'].includes(selector) ? target : null
  assert.ok(!story.send('click', { target }))
  assert.ok(story.send('click', { target: { closest: () => null } }))
})

test('double clicks do not pass through to the reply below. Distinct actions stay responsive', () => {
  const { story } = setup()
  const target = button('nextLine')
  function click(target, timeStamp, detail, clientX) {
    const event = { target, timeStamp, detail, pointerType: 'mouse', pointerId: 1, clientX, clientY: 35 }
    story.send('pointerdown', event)
    return story.send('click', event)
  }
  assert.ok(click(target, 0, 1, 12))
  assert.ok(!click(target, 80, 2, 12))
  assert.ok(!click(button('accept'), 95, 2, 12))
  assert.ok(click(button('ask'), 100, 2, 90))
  assert.ok(story.send('click', { target, timeStamp: 105, detail: 0 }))
  assert.ok(!story.send('click', { target, timeStamp: 106, detail: 0 }))
  assert.ok(story.send('click', { target, timeStamp: 170, detail: 0 }))
})
