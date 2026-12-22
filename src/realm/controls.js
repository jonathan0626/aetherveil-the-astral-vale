import { clamp } from './valley.js'

export function controls(canvas, p, actions) {
  const down = new Set()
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
  function release() {
    down.clear()
    held.clear()
    thumb = turn = null
    stickX = stickY = 0
    knob.style.transform = ''
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    locked = false
  }
  function rotate(x, y, rate = 0.00245) {
    p.yaw = (p.yaw + x * rate) % (Math.PI * 2)
    p.pitch = clamp(p.pitch - y * rate, -1.43, 1.43)
  }
  function lock() {
    if (!touch && actions.playing() && canvas.requestPointerLock && !document.pointerLockElement) {
      try {
        canvas.requestPointerLock()?.catch(() => {})
      } catch {}
    }
  }
  const keys = {
    KeyE: actions.cast,
    Digit1: () => actions.invoke('blink'),
    Digit2: () => actions.invoke('bloom'),
    Digit3: () => actions.invoke('nova'),
    KeyG: actions.book,
    KeyF: actions.fly,
    KeyV: actions.view,
    KeyM: actions.map,
    KeyT: actions.time,
    KeyP: actions.pause,
    KeyH: actions.hud,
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
    'KeyQ',
  ]
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (!actions.playing()) {
      if (e.code === 'KeyM' && !e.repeat && actions.mapping()) actions.map()
      return
    }
    if (e.code === 'Escape') {
      e.preventDefault()
      actions.pause()
      return
    }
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
  window.addEventListener('blur', () => {
    if (actions.playing()) actions.pause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && actions.playing()) actions.pause()
  })
  document.addEventListener('pointerlockchange', () => {
    const was = locked
    locked = document.pointerLockElement === canvas
    if (locked && !actions.playing()) release()
    else if (was && !locked && actions.playing()) actions.pause()
  })
  document.addEventListener('mousemove', (e) => {
    if (locked && actions.playing()) rotate(e.movementX, e.movementY)
  })
  canvas.addEventListener('pointerdown', (e) => {
    if (!actions.playing() || turn || e.button !== 0) return
    if (locked) {
      actions.cast()
      return
    }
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
    if (turn.d < 6 && e.pointerType === 'mouse') lock()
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
    if (thumb !== null) return
    stick.setPointerCapture(e.pointerId)
    thumb = e.pointerId
    steer(e)
  })
  stick.addEventListener('pointermove', steer)
  stick.addEventListener('lostpointercapture', (e) => {
    if (thumb !== e.pointerId) return
    thumb = null
    stickX = stickY = 0
    knob.style.transform = ''
  })
  function jump() {
    if (p.onGround && !p.flying) {
      p.vy = 6.3
      p.onGround = false
    }
  }
  for (const id of ['up', 'down']) {
    const button = document.getElementById(id)
    button.addEventListener('pointerdown', (e) => {
      button.setPointerCapture(e.pointerId)
      held.set(e.pointerId, id)
      if (id === 'up') jump()
    })
    button.addEventListener('lostpointercapture', (e) => held.delete(e.pointerId))
  }
  const key = (k) => Number(down.has(k))
  return {
    lock,
    release,
    touch,
    read(dt) {
      const buttons = [...held.values()]
      rotate(key('ArrowRight') - key('ArrowLeft'), key('ArrowDown') - key('ArrowUp'), dt * 1.6)
      return {
        forward: key('KeyW') - key('KeyS') - stickY,
        right: key('KeyD') - key('KeyA') + stickX,
        rise:
          Number(down.has('Space') || buttons.includes('up')) -
          Number(down.has('KeyQ') || buttons.includes('down')),
        fast: down.has('ShiftLeft') || down.has('ShiftRight') || Math.hypot(stickX, stickY) > 0.96,
      }
    },
  }
}
