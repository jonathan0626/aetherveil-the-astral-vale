// Each finger has one job. Releasing a boost finger must never interrupt steering.
export function controls(active, act) {
  const stick = document.querySelector('#stick'),
    knob = stick.firstElementChild
  const held = new Set(),
    fingers = new Map()
  let drag = null,
    x = 0,
    z = 0
  const keys = [
    'KeyW',
    'KeyS',
    'KeyA',
    'KeyD',
    'ArrowLeft',
    'ArrowRight',
    'ArrowDown',
    'ArrowUp',
    'KeyE',
    'KeyQ',
    'ShiftLeft',
    'ShiftRight',
    'Space',
  ]
  const on = (...list) => (list.some((k) => held.has(k)) ? 1 : 0)
  function axes() {
    return {
      x: x + on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'),
      z: z + on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp'),
      vertical: on('KeyE', 'up') - on('KeyQ', 'down'),
      boost: !!on('ShiftLeft', 'ShiftRight', 'boost'),
    }
  }
  function move(e) {
    if (e.pointerId !== drag?.id) return
    const dx = e.clientX - drag.x,
      dz = e.clientY - drag.y
    const len = Math.hypot(dx, dz)
    const { radius } = drag
    x = len > 5 ? dx / Math.max(len, radius) : 0
    z = len > 5 ? dz / Math.max(len, radius) : 0
    knob.style.transform = 'translate(' + x * radius + 'px,' + z * radius + 'px)'
  }
  function center() {
    drag = null
    x = z = 0
    knob.style.transform = ''
    stick.classList.remove('drag')
    stick.style.left = stick.style.top = ''
  }
  const scene = document.getElementById('scene')
  for (const target of [scene, stick])
    target.addEventListener('pointerdown', (e) => {
      if (!active() || drag || e.button !== 0) return
      e.preventDefault()
      const b = stick.getBoundingClientRect()
      const anchor =
        target === stick ? [b.x + b.width / 2, b.y + b.height / 2] : [e.clientX, e.clientY]
      drag = { id: e.pointerId, x: anchor[0], y: anchor[1] }
      stick.style.left = drag.x + 'px'
      stick.style.top = drag.y + 'px'
      stick.classList.add('drag')
      drag.radius = stick.clientWidth * 0.29
      target.setPointerCapture(e.pointerId)
      move(e)
    })
  window.addEventListener('pointermove', move)
  const buttons = ['boost', 'up', 'down'].map((id) => document.getElementById(id))
  for (const button of buttons) {
    const releaseKey = () => {
      held.delete(button.id)
      button.classList.remove('pressed')
    }
    button.addEventListener('keydown', (e) => {
      if (active() && ['Space', 'Enter'].includes(e.code)) {
        e.stopPropagation()
        e.preventDefault()
        held.add(button.id)
        button.classList.add('pressed')
      }
    })
    button.addEventListener('keyup', (e) => {
      if (['Space', 'Enter'].includes(e.code)) releaseKey()
    })
    button.addEventListener('blur', releaseKey)
  }
  for (const button of buttons)
    button.addEventListener('pointerdown', (e) => {
      if (!active()) return
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      held.add(button.id)
      button.classList.add('pressed')
      fingers.set(e.pointerId, button)
    })
  function release(e) {
    if (e.pointerId === drag?.id) center()
    const button = fingers.get(e.pointerId)
    if (!button) return
    fingers.delete(e.pointerId)
    if (![...fingers.values()].includes(button)) {
      held.delete(button.id)
      button.classList.remove('pressed')
    }
  }
  for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
    window.addEventListener(evt, release)
  window.addEventListener('keydown', (e) => {
    if (!active() || e.altKey || e.ctrlKey || e.metaKey || !keys.includes(e.code)) return
    if (e.code === 'Space' && document.activeElement?.matches('#pause, #action')) return
    e.preventDefault()
    if (!e.repeat && e.code === 'Space') act()
    held.add(e.code)
  })
  window.addEventListener('keyup', (e) => held.delete(e.code))
  return {
    axes,
    clear() {
      held.clear()
      fingers.clear()
      center()
      buttons.forEach((el) => el.classList.remove('pressed'))
    },
  }
}
