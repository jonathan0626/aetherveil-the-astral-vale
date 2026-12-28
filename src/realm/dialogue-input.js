export const lineFadeMs = 230
const frameMs = 1000 / 60

// Controls.release() clears movement on a mode switch. A dialogue key
// instead belongs to its original press until keyup, even across a menu
// change or a return to the world. Use capture before native button clicks.
export function dialogueInput(root, scope = window) {
  const held = new Set()
  let press, last, lastKey
  function consume(event) {
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  function reset() {
    held.clear()
    press = last = lastKey = null
  }
  scope.addEventListener('blur', reset)
  scope.document.addEventListener('visibilitychange', () => {
    if (scope.document.hidden) reset()
  })
  scope.addEventListener('keyup', (e) => held.delete(e.code), true)
  scope.addEventListener(
    'keydown',
    (e) => {
      if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) return
      if (held.has(e.code)) return consume(e)
      const story = !root.hidden && e.target?.nodeType && root.contains(e.target)
      if (story) {
        if (e.target.matches('input, textarea, select, [contenteditable]')) return
        if (!/^(KeyE|Space|Enter|NumpadEnter|Digit[1-9]|Numpad[1-9])$/.test(e.code)) return
      } else if (e.code !== 'KeyE' || scope.document.body.dataset.mode !== 'play') return
      // Some keyboards send a spurious up/down pair instead of repeat.
      // Keep the same key from advancing a panel it opened in this frame.
      if (e.repeat || (lastKey?.code === e.code && e.timeStamp - lastKey.time < frameMs))
        return consume(e)
      held.add(e.code)
      lastKey = { code: e.code, time: e.timeStamp }
    },
    true,
  )

  // A click may arrive after the tap has replaced its original target.
  // Only its own button can consume it. Assistive and keyboard activations
  // use detail zero and do not require a physical pointer.
  root.addEventListener(
    'pointerdown',
    (e) => {
      press = { id: e.pointerId, button: e.target.closest('button') }
    },
    true,
  )
  root.addEventListener(
    'pointercancel',
    (e) => {
      if (press?.id === e.pointerId) press = null
    },
    true,
  )
  root.addEventListener(
    'click',
    (e) => {
      const button = e.target.closest('button')
      if (!button) return
      if (button.disabled || button.closest('[hidden]')) return consume(e)
      if (e.detail && e.pointerType) {
        if (!press || press.id !== e.pointerId || press.button !== button) return consume(e)
        press = null
      }
      if (button.closest('#talkTools, #talkHistory')) return
      // Chrome also increments detail on deliberate touch taps, so don't
      // treat a sequence of distinct touch pointers as a mouse double click.
      // A mouse double click can land on a new reply under the same cursor.
      const key = button.id || button.dataset.reply || button.dataset.route || button
      const elapsed = e.timeStamp - last?.time
      if (
        e.pointerType === 'mouse' &&
        e.detail > 1 &&
        elapsed < lineFadeMs &&
        (last.key === key || (last.x === e.clientX && last.y === e.clientY))
      )
        return consume(e)
      // Coalesce duplicate synthetic dispatch on one control within a frame.
      if (last?.key === key && elapsed < frameMs) return consume(e)
      last = { key, time: e.timeStamp, x: e.clientX, y: e.clientY }
    },
    true,
  )
  return () => {
    // Keep the held keys until release. Only the visit's targets expired.
    last = press = null
  }
}
