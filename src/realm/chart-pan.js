import { chartCenter } from './atlas.js'

// The chart is a separate interaction surface from camera look. Pointer
// capture allows a pan to finish outside the map without selecting a pin.
export function chartPan(canvas, center, redraw) {
  let focus, view, grab, pending = 0, moved = false
  const dirty = () => {
    if (!pending) pending = requestAnimationFrame(() => {
      pending = 0
      redraw()
    })
  }
  function move(x, z) {
    const next = chartCenter(x, z)
    if (next.x === view.x && next.z === view.z) return
    view = next
    center.hidden = view.x === focus.x && view.z === focus.z
    dirty()
  }
  function release() {
    if (grab && canvas.hasPointerCapture(grab.id)) canvas.releasePointerCapture(grab.id)
    grab = null
    canvas.classList.remove('panning')
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return
    moved = false
    if (!view) return
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, origin: view, unit: view.width / canvas.clientWidth }
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (grab?.id !== e.pointerId) return
    const dx = e.clientX - grab.x, dz = e.clientY - grab.y
    if (!moved && dx * dx + dz * dz < 36) return
    moved = true
    canvas.classList.add('panning')
    move(grab.origin.x - dx * grab.unit, grab.origin.z - dz * grab.unit)
  })
  for (const type of ['lostpointercapture', 'pointerup', 'pointercancel']) {
    canvas.addEventListener(type, (e) => {
      if (grab?.id === e.pointerId) release()
    })
  }
  canvas.addEventListener('click', (e) => {
    if (moved) e.stopImmediatePropagation()
    moved = false
  }, true)
  canvas.addEventListener('keydown', (e) => {
    if (!view) return
    const step = view.width / 5
    switch (e.key) {
      case 'ArrowLeft': move(view.x - step, view.z); break
      case 'ArrowRight': move(view.x + step, view.z); break
      case 'ArrowUp': move(view.x, view.z - step); break
      case 'ArrowDown': move(view.x, view.z + step); break
      case 'Home': move(focus.x, focus.z); break
      default: return
    }
    e.stopPropagation()
    e.preventDefault()
  })
  function recenter() {
    if (!focus) return
    move(focus.x, focus.z)
    canvas.focus({ preventScroll: true })
  }
  center.addEventListener('click', recenter)
  // Immediately after a fling Chromium can suppress the compatibility
  // click. Accept a touch released inside the control and consume its click
  // before the control disappears, so it can't select the pin underneath.
  center.addEventListener('touchend', (e) => {
    if (e.touches.length || e.changedTouches.length !== 1) return
    const { clientX, clientY } = e.changedTouches[0]
    const box = center.getBoundingClientRect()
    if (clientX < box.left || clientX > box.right || clientY < box.top || clientY > box.bottom) return
    e.preventDefault()
    recenter()
  }, { passive: false })
  let width = 0
  new ResizeObserver(() => {
    if (canvas.clientWidth && canvas.clientWidth !== width) {
      width = canvas.clientWidth
      dirty()
    }
  }).observe(canvas)
  return {
    get view() { return view },
    reset(site, zh) {
      release()
      moved = false
      focus = view = site && chartCenter(site.x, site.z)
      canvas.classList.toggle('zoomed', !!view)
      canvas.tabIndex = view ? 0 : -1
      canvas.title = view ? (zh ? '拖曳或用方向鍵移動地圖' : 'Drag or use the arrow keys to pan') : ''
      center.title = zh ? '回到選取的地點' : 'Center on destination'
      center.setAttribute('aria-label', center.title)
      center.hidden = true
    },
  }
}
