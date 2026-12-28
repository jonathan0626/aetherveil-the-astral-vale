import { clamp } from './valley.js'

export function controls(canvas, p, actions) {
  const down = new Set()
  let aim = false,
    firing = false
  const hot = new Map()
  const fireHeld = () => firing || hot.has('attack')
  const aiming = () => aim || hot.has('sight')
  function clearMouse() {
    firing = aim = false
  }
  let stickX = 0,
    stickY = 0
  let turn = null,
    thumb = null,
    locked = false
  const stick = document.querySelector('#stick')
  const knob = stick.firstElementChild
  const held = new Map()
  const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
  if (touch) document.body.classList.add('touch')
  function release(keepPointer = false) {
    down.clear()
    clearMouse()
    hot.clear()
    held.clear()
    thumb = turn = null
    stickX = stickY = 0
    knob.style.transform = ''
    if (keepPointer && locked && document.pointerLockElement === canvas) return
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    locked = false
  }
  function rotate(x, y, rate = 0.00245) {
    rate *= aiming() ? 0.52 : 1
    p.yaw = (p.yaw + x * rate) % (Math.PI * 2)
    p.pitch = clamp(p.pitch - y * rate, -1.43, 1.43)
  }
  function lock() {
    if (
      !touch &&
      (actions.playing() || actions.locking()) &&
      canvas.requestPointerLock &&
      !document.pointerLockElement
    ) {
      try {
        canvas.requestPointerLock()?.catch(() => {})
      } catch {}
    }
  }
  const keys = {
    KeyL: actions.rope,
    KeyN: actions.skip,
    Tab: actions.swap,
    KeyE: actions.cast,
    KeyB: actions.bag,
    KeyZ: () => actions.sip('tonic'),
    KeyX: () => actions.sip('elixir'),
    Digit1: () => actions.slot(0),
    Digit2: () => actions.slot(1),
    Digit3: () => actions.slot(2),
    Numpad1: () => actions.slot(0),
    Numpad2: () => actions.slot(1),
    Numpad3: () => actions.slot(2),
    KeyQ: () => actions.combat('ward'),
    ControlLeft: () => (p.flying ? down.add('ControlLeft') : actions.dodge()),
    ControlRight: () => (p.flying ? down.add('ControlRight') : actions.dodge()),
    KeyC: actions.dodge,
    KeyG: actions.book,
    KeyI: actions.bestiary,
    KeyU: actions.awards,
    KeyF: actions.fly,
    KeyV: actions.view,
    KeyM: actions.map,
    KeyJ: actions.trails,
    KeyT: actions.time,
    KeyP: actions.pause,
    KeyH: actions.hud,
    KeyK: actions.photo,
  }
  const movement = [
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'ShiftLeft',
    'ShiftRight',
    'Space',
    'ControlLeft',
    'ControlRight',
  ]
  window.addEventListener('keydown', (e) => {
    if (
      e.defaultPrevented ||
      e.isComposing ||
      e.altKey ||
      e.metaKey ||
      // Ctrl doubles as descent. Keep the combat keys live during a dive.
      (e.ctrlKey &&
        !movement.includes(e.code) &&
        !(actions.playing() && p.flying && /^(KeyQ|Digit[123]|Numpad[123])$/.test(e.code)))
    )
      return
    if (!actions.playing()) {
      if (!e.repeat) actions.closeKey(e.code)
      if (!e.repeat && actions.packed() && ['KeyB', 'KeyZ', 'KeyX'].includes(e.code)) keys[e.code]()
      if (!e.repeat && actions.mapping()) {
        if (e.code === 'KeyM') actions.map()
        if (e.code === 'KeyJ') actions.trails()
      }
      return
    }
    if (e.code === 'Escape') {
      e.preventDefault()
      actions.pause()
      return
    }
    if (e.code === 'Tab' && (e.shiftKey || ![document.body, canvas].includes(e.target))) return
    if (!keys[e.code] && !movement.includes(e.code)) return
    e.preventDefault()
    if (e.repeat) return
    if (keys[e.code]) keys[e.code]()
    else {
      down.add(e.code)
      if (e.code === 'Space') jump()
    }
  })
  window.addEventListener('keyup', (e) => down.delete(e.code))
  // A switch to another app can swallow a pointerup or pointercancel.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) release()
  })
  window.addEventListener('blur', () => {
    if (actions.playing()) actions.pause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && actions.playing()) actions.pause()
  })
  document.addEventListener('pointerlockchange', () => {
    const was = locked
    locked = document.pointerLockElement === canvas
    if (locked && !actions.playing() && !actions.locking()) release()
    else if (was && !locked && actions.playing()) actions.pause()
  })
  document.addEventListener('mousemove', (e) => {
    if (locked && actions.playing()) rotate(e.movementX, e.movementY)
  })
  // Mouse events keep firing for each button in a chord, unlike pointerdown.
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('mousedown', (e) => {
    if (!actions.playing()) return
    if (e.button === 2) {
      e.preventDefault()
      aim = true
      lock()
    }
    if (e.button === 0 && (locked || aim)) {
      firing = true
      actions.combat('bolt')
    }
  })
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) firing = false
    if (e.button === 2) aim = false
  })
  canvas.addEventListener('pointercancel', () => {
    turn = null
    clearMouse()
  })
  for (const id of ['attack', 'sight']) {
    const button = document.getElementById(id)
    button.addEventListener('pointerdown', (e) => {
      if (!actions.playing() || hot.has(id)) return
      button.setPointerCapture(e.pointerId)
      hot.set(id, e.pointerId)
      if (id === 'attack') actions.combat('bolt')
    })
    for (const ev of ['pointercancel', 'lostpointercapture', 'pointerup'])
      button.addEventListener(ev, (e) => {
        if (hot.get(id) === e.pointerId) hot.delete(id)
      })
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!actions.playing() || turn || e.button !== 0) return
    if (locked || aim) return
    canvas.setPointerCapture(e.pointerId)
    turn = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (turn?.id !== e.pointerId || locked) return
    const dx = e.clientX - turn.x,
      dy = e.clientY - turn.y
    turn.d += Math.abs(dx) + Math.abs(dy)
    turn.x = e.clientX
    turn.y = e.clientY
    rotate(
      dx,
      dy,
      e.pointerType === 'mouse' ? 0.0037 : 3.8 / Math.min(innerWidth, innerHeight * 1.6),
    )
  })
  canvas.addEventListener('pointerup', (e) => {
    if (turn?.id !== e.pointerId) return
    if (turn.d < 6 && e.pointerType === 'mouse' && actions.playing()) {
      actions.combat('bolt')
      lock()
    }
    turn = null
  })
  canvas.addEventListener('lostpointercapture', (e) => {
    if (turn?.id === e.pointerId) turn = null
  })
  function steer(e) {
    if (e.pointerId !== thumb) return
    const rect = stick.getBoundingClientRect()
    const dx = (e.clientX - rect.left) / rect.width - 0.5,
      dy = (e.clientY - rect.top) / rect.height - 0.5
    const d = Math.max(Math.hypot(dx, dy), 0.34)
    stickX = dx / d
    stickY = dy / d
    knob.style.transform = 'translate(' + stickX * 34 + 'px,' + stickY * 34 + 'px)'
  }
  stick.addEventListener('pointerdown', (e) => {
    if (!actions.playing() || thumb !== null) return
    stick.setPointerCapture(e.pointerId)
    thumb = e.pointerId
    steer(e)
  })
  stick.addEventListener('pointermove', steer)
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    stick.addEventListener(ev, (e) => {
      if (thumb !== e.pointerId) return
      thumb = null
      stickX = stickY = 0
      knob.style.transform = ''
    })
  function jump() {
    if (p.onGround && !p.flying && !p.landing) {
      p.vy = 6.3
      p.onGround = false
    }
  }
  for (const id of ['up', 'down']) {
    const button = document.getElementById(id)
    button.addEventListener('pointerdown', (e) => {
      if (!actions.playing()) return
      button.setPointerCapture(e.pointerId)
      held.set(e.pointerId, id)
      if (id === 'up') jump()
    })
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
      button.addEventListener(ev, (e) => held.delete(e.pointerId))
  }
  const key = (k) => Number(down.has(k))
  return {
    lock,
    release,
    touch,
    aiming,
    fireHeld,
    read(dt) {
      const buttons = [...held.values()]
      rotate(key('ArrowRight') - key('ArrowLeft'), key('ArrowDown') - key('ArrowUp'), dt * 1.6)
      return {
        forward: key('KeyW') - key('KeyS') - stickY,
        right: key('KeyD') - key('KeyA') + stickX,
        rise:
          Number(down.has('Space') || buttons.includes('up')) -
          Number(
            (p.flying && (down.has('ControlLeft') || down.has('ControlRight'))) ||
              buttons.includes('down'),
          ),
        fast: down.has('ShiftLeft') || down.has('ShiftRight') || Math.hypot(stickX, stickY) > 0.96,
      }
    },
  }
}
