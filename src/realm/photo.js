import { framedSubject, recordPhoto } from './field-photos.js'
import { drawPostcard, postcardPlace, postcardShare } from './postcard.js'
import { Vector3 } from 'three'
import { clamp } from './valley.js'

// Grade the same pixel buffer we export. Compositing supports browsers
// without CanvasRenderingContext2D.filter and avoids a CPU pixel loop.
const films = [
  ['Natural', '原色'],
  ['Amber', '琥珀', ['multiply', '#ffe8cf'], ['screen', '#311103'], ['soft-light', '#d99e61']],
  ['Glacier', '冰川', ['multiply', '#cbe6ff'], ['screen', '#071731'], ['soft-light', '#5498cf']],
  ['Silver', '銀鹽', ['color', '#777777'], ['multiply', '#fff4ed'], ['screen', '#08091c']],
]

const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
const cameraIcon = icon(
  'M2 6h5l2-3h6l2 3h5v14H2ZM16.5 13a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0M18 9h1',
)

function download(blob, prefix) {
  const anchor = document.createElement('a')
  const url = URL.createObjectURL(blob)
  anchor.href = url
  anchor.download = prefix + Date.now() + '.png'
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

export function photoMode(engine, settings, close, saveJournal) {
  const panel = document.createElement('dialog')
  panel.id = 'photo'
  panel.setAttribute('aria-labelledby', 'photoTitle')
  panel.innerHTML = `
    <div id="photoEditor">
      <canvas id="photoPad" tabindex="0" autofocus></canvas>
      <div id="photoLines" hidden></div>
      <header>
        <div><strong id="photoTitle"></strong><small id="photoHint"></small></div>
        <button id="photoGrid">${icon('M3 3h18v18H3ZM9 3v18m6 0V3M3 9h18m0 6H3')}</button>
        <button id="photoReset">${icon('M4 4v6h6M4 10a8.5 8.5 0 1 1 .5 6')}</button>
        <button id="photoClose">${icon('M5 5l14 14M5 19 19 5')}</button>
      </header>
      <div id="photoBar">
        <div id="photoFilms">${films.map((_, i) => `<button data-film="${i}"></button>`).join('')}</div>
        <label><input id="photoZoom" type="range" min="80" max="300" step="1"><output id="photoRatio" for="photoZoom"></output></label>
        <button id="photoPostcard">${icon('M2 4h20v16H2ZM12 7v10m3-8h4m-4 4h3M2 16l4-5 3 4 3-3M7 8h.1')}<span></span></button>
        <button id="photoSave">${cameraIcon}<span></span></button>
      </div>
      <span id="photoStatus" role="status"></span>
    </div>
    <div id="photoPreview" hidden>
      <strong id="photoCaption"></strong>
      <canvas id="photoCard" width="1" height="1" role="img"></canvas>
      <small id="photoNote" role="status"></small>
      <div>
        <button id="photoBack">${icon('M20 12H4l7-7M4 12l7 7')}<span></span></button>
        <button id="photoDownload">${icon('M12 3v12l5-5M12 15l-5-5M3 15v5h18v-5')}<span></span></button>
        <button id="photoShare">${icon('M12 15V2M7 7l5-5 5 5M7 10H4v11h16V10h-3')}<span></span></button>
      </div>
    </div>`
  document.body.append(panel)
  const $ = (id) => panel.querySelector('#photo' + id)
  const filmButtons = [...panel.querySelectorAll('[data-film]')]
  const pad = $('Pad'),
    ctx = pad.getContext('2d', { alpha: false })
  const source = engine.renderer.domElement
  const zoom = $('Zoom')
  const preview = $('Preview'),
    card = $('Card')
  let postcard
  const touches = new Map()
  const pivot = new Vector3(),
    offset = new Vector3(),
    probe = new Vector3()
  const t = (en, zh) => (settings.zh ? zh : en)
  let camera, radius, pitch, yaw, film, dirty, message, subject

  function setZoom(value) {
    zoom.value = String(Math.round(value))
    $('Ratio').textContent = (zoom.valueAsNumber / 100).toFixed(2) + '×'
    dirty = true
  }
  function rotate(dx, dy) {
    const step = 310 / (zoom.valueAsNumber * Math.max(360, pad.clientHeight))
    yaw -= dx * step
    pitch = clamp(pitch - dy * step, -1.48, 1.48)
    dirty = true
  }
  function setFilm(i) {
    film = films[i]
    filmButtons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
    dirty = true
  }
  function recenter() {
    camera = engine.camera.clone()
    const hero = engine.chasing && engine.scene.getObjectByName('Starling')
    if (hero) {
      hero.getWorldPosition(pivot)
      pivot.y += 0.32
      radius = camera.position.distanceTo(pivot)
      camera.lookAt(pivot)
    } else radius = 0
    camera.rotation.reorder('YXZ')
    pitch = camera.rotation.x
    yaw = camera.rotation.y
    setZoom(100)
  }
  function draw() {
    if (postcard || !panel.open) return
    if (!dirty && pad.width === source.width && pad.height === source.height) return
    dirty = false
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    let arm = 0
    if (radius) {
      // Keep the camera outside walls as it orbits a stationary subject.
      camera.getWorldDirection(offset).negate()
      while (arm < radius) {
        const step = Math.min(radius, arm + 0.18)
        probe.copy(pivot).addScaledVector(offset, step)
        if (engine.cameraBlocked(null, probe.x, probe.y - 0.18, probe.z)) break
        arm = step
      }
      if (arm < 1.1) {
        offset.subVectors(camera.position, pivot)
        arm = offset.length()
        offset.normalize()
        camera.lookAt(pivot)
      }
      camera.position.copy(pivot).addScaledVector(offset, arm)
    }
    camera.zoom = zoom.valueAsNumber / 100
    camera.aspect = source.clientWidth / Math.max(1, source.clientHeight)
    camera.updateProjectionMatrix()
    engine.snapshot(camera, arm)
    subject = engine.inCourt
      ? null
      : framedSubject(camera, engine.photoSubjects, settings, engine.world)
    const target =
      subject?.id === 'rookery' ? t('Crownfire phoenix', '金冠鳳凰') : t('Glasswing', '琉光鳳蝶')
    $('Hint').textContent = subject
      ? (settings.photos?.has(subject.id) ? '✓ ' : '◇ ') + target
      : radius
        ? t('Drag to orbit', '拖曳環繞角色')
        : t('Drag to look', '拖曳取景')
    if (pad.width !== source.width) pad.width = source.width
    if (pad.height !== source.height) pad.height = source.height
    // WebGL's drawing buffer need not survive the next browser paint.
    ctx.drawImage(source, 0, 0)
    ctx.save()
    for (let i = 2; i < film.length; i++) {
      const [mode, color] = film[i]
      ctx.globalCompositeOperation = mode
      ctx.fillStyle = color
      ctx.fillRect(0, 0, pad.width, pad.height)
    }
    ctx.restore()
  }
  function grid(on) {
    $('Lines').hidden = !on
    $('Grid').setAttribute('aria-pressed', String(on))
  }
  function open() {
    engine.photoQuality(true)
    recenter()
    grid(false)
    setFilm(0)
    $('Title').textContent = t('Photo mode', '拍照模式')
    for (const [key, label] of [
      ['Grid', t('Rule of thirds', '三分構圖線')],
      ['Reset', t('Recenter', '重設構圖')],
      ['Close', t('Close camera', '關閉相機')],
      ['Zoom', t('Zoom', '縮放')],
      ['Pad', t('Drag or use arrow keys to frame', '拖曳或按方向鍵取景')],
    ]) {
      $(key).setAttribute('aria-label', label)
      if ($(key).tagName === 'BUTTON') $(key).title = label
    }
    filmButtons.forEach((b, i) => (b.textContent = films[i][+settings.zh]))
    $('Postcard').querySelector('span').textContent = t('Postcard', '明信片')
    $('Back').querySelector('span').textContent = t('Back', '返回')
    $('Download').querySelector('span').textContent = t('Save PNG', '儲存 PNG')
    $('Share').querySelector('span').textContent = t('Share', '分享')
    $('Caption').textContent = t('Postcard from the Vale', '星穹明信片')
    $('Save').querySelector('span').textContent = t('Save PNG', '儲存 PNG')
    $('Status').textContent = ''
    panel.showModal()
    draw()
  }
  function leave() {
    panel.close()
    back()
    engine.photoQuality(false)
    touches.clear()
    clearTimeout(message)
    pad.width = pad.height = 1
    camera = null
  }
  function back() {
    if (!postcard) return
    postcard = null
    card.width = card.height = 1
    preview.hidden = true
    $('Editor').hidden = false
    panel.setAttribute('aria-labelledby', 'photoTitle')
    if (panel.open) $('Postcard').focus()
  }
  $('Back').onclick = back
  $('Postcard').onclick = () => {
    draw()
    const place = postcardPlace(camera.position, engine.inCourt, settings.zh)
    // A previous encoder or share sheet may complete after reopening.
    const current = {}
    postcard = current
    $('Editor').hidden = true
    preview.hidden = false
    panel.setAttribute('aria-labelledby', 'photoCaption')
    card.setAttribute('aria-label', 'AETHERVEIL · ' + place)
    $('Download').disabled = true
    $('Share').hidden = true
    $('Back').focus()
    $('Note').textContent = t('Preparing postcard…', '正在製作明信片…')
    function finish(blob) {
      if (current !== postcard) return
      if (!blob) {
        $('Note').textContent = t('Could not create postcard', '無法製作明信片')
        return
      }
      current.png = blob
      current.data = postcardShare(navigator, blob, place, settings.zh)
      $('Download').disabled = false
      $('Share').hidden = !current.data
      $('Share').disabled = false
      $('Note').textContent = 'PNG · ' + card.width + ' × ' + card.height
    }
    try {
      drawPostcard(card, pad, place)
      card.toBlob(finish, 'image/png')
    } catch {
      finish(null)
    }
  }
  $('Download').onclick = () => download(postcard.png, 'AETHERVEIL-postcard-')
  $('Share').onclick = async () => {
    const current = postcard
    $('Share').disabled = true
    try {
      await navigator.share(current.data)
    } catch (error) {
      if (error.name !== 'AbortError' && current === postcard)
        $('Note').textContent = t('Sharing unavailable. Save the PNG instead.', '無法分享，請儲存 PNG。')
    } finally {
      if (current === postcard) $('Share').disabled = false
    }
  }
  function save() {
    if ($('Save').disabled) return
    draw()
    const framed = subject
    $('Save').disabled = true
    function finish(blob) {
      $('Save').disabled = false
      if (blob) download(blob, 'AETHERVEIL-')
      const recorded = blob && recordPhoto(settings, framed)
      const stored = recorded && saveJournal()
      if (!panel.open) return
      if (recorded) dirty = true
      $('Status').textContent = recorded
        ? stored
          ? t('Field photos', '生態攝影') + '  ·  ' + settings.photos.size + ' / 2'
          : t('PNG ready · Journal unavailable', '相片已匯出 · 無法存檔')
        : blob
          ? t('PNG ready', '相片已匯出')
          : t('Could not create PNG', '無法匯出相片')
      clearTimeout(message)
      message = setTimeout(() => ($('Status').textContent = ''), 2000)
    }
    try {
      pad.toBlob(finish, 'image/png')
    } catch (error) {
      if (error.name !== 'SecurityError') throw error
      finish(null)
    }
  }
  $('Grid').onclick = () => grid($('Lines').hidden)
  $('Reset').onclick = recenter
  $('Save').onclick = save
  $('Close').onclick = close
  zoom.oninput = () => setZoom(zoom.valueAsNumber)
  filmButtons.forEach((b, i) => (b.onclick = () => setFilm(i)))
  panel.onclose = () => {
    if (!panel.open && document.body.dataset.mode === 'photo') close()
  }
  panel.oncancel = (e) => {
    e.preventDefault()
    if (postcard) back()
    else close()
  }
  panel.onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
    if (postcard && e.code !== 'KeyK') return
    if (e.code === 'KeyK' || e.key === 'Escape') {
      if (!e.repeat) close()
    } else if (e.code === 'KeyS') {
      if (!e.repeat) save()
    } else if (e.target === zoom) return
    else if (e.key === '+' || e.key === '=') setZoom(zoom.valueAsNumber + 10)
    else if (e.key === '-') setZoom(zoom.valueAsNumber - 10)
    else if (e.key === 'ArrowLeft') rotate(-18, 0)
    else if (e.key === 'ArrowRight') rotate(18, 0)
    else if (e.key === 'ArrowUp') rotate(0, -18)
    else if (e.key === 'ArrowDown') rotate(0, 18)
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  pad.onwheel = (e) => {
    e.preventDefault()
    setZoom(zoom.valueAsNumber - 8 * Math.sign(e.deltaY))
  }
  pad.onpointerdown = (e) => {
    if (touches.size === 2 || e.button !== 0) return
    pad.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, e)
  }
  pad.onpointermove = (e) => {
    const prev = touches.get(e.pointerId)
    if (!prev) return
    if (touches.size === 2) {
      const [a, b] = touches.values()
      const other = prev === a ? b : a
      const distance = (point) =>
        Math.hypot(point.clientX - other.clientX, point.clientY - other.clientY)
      setZoom((zoom.valueAsNumber * distance(e)) / Math.max(1, distance(prev)))
    } else rotate(e.clientX - prev.clientX, e.clientY - prev.clientY)
    touches.set(e.pointerId, e)
  }
  pad.onlostpointercapture = (e) => touches.delete(e.pointerId)
  return { open, leave, draw }
}
