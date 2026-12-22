import * as T from 'three'
import { studio } from './portrait.js'
import { awake, plumage, tintOf } from './bond.js'

// A separate paused view, using the same animated model and GL context.
export function sanctum(engine, settings, friend, { save, resetCharge, close, track, sound }) {
  const room = studio(),
    camera = new T.PerspectiveCamera(32, 1, 0.04, 40)
  const drake = friend.ensure()
  const root = drake.root
  const panel = document.createElement('section')
  panel.id = 'den'
  panel.hidden = true
  panel.innerHTML = `
 <div id="denStage"></div>
 <header><small id="denRank"></small><h2 id="denName"></h2></header>
 <button id="denClose">×</button>
 <div id="denSheet">
 <div id="denChimes"></div>
 <p id="denNote"></p>
 <div id="denColors"></div>
 <div id="denButtons"><button id="denRest"></button><button id="denTrack" class="primary"></button></div>
 <small role="status" id="denStatus"></small>
 </div>`
  document.body.append(panel)
  const $ = (name) => panel.querySelector('#den' + name)
  const text = (en, zh) => (settings.zh ? zh : en)
  let t = 0,
    yaw = 0,
    pointer = null,
    flash = 0
  const ready = () => settings.chimes.size
  function apply() {
    flash = 1
    sound()
    $('Status').textContent = save() ? '' : text('Saved for this session only', '僅本次遊戲生效')
    populate()
  }
  const options = plumage.map((o) => {
    const b = document.createElement('button')
    b.style.setProperty('--tint', '#' + o.tint.toString(16).padStart(6, '0'))
    b.onclick = () => {
      if (o.need <= ready() && o.id !== settings.drake.color) {
        settings.drake.color = o.id
        apply()
      }
    }
    $('Colors').append(b)
    return b
  })
  function populate() {
    const n = ready()
    $('Name').textContent = text('Lumen', '流光')
    $('Close').setAttribute('aria-label', text('Back to spellbook', '返回魔法書'))
    $('Rank').textContent =
      text('CELESTIAL DRAKE', '星鈴幼龍') + '   ·   ' + text('Chimes', '星鈴') + '  ' + n + ' / 6'
    $('Chimes').replaceChildren(
      ...Array.from({ length: 6 }, (_, i) => {
        const el = document.createElement('i')
        if (i < n) el.className = 'lit'
        return el
      }),
    )
    const note =
      n === 0
        ? text(
            'Reveal a chime with Resonance and collect it to wake Lumen. Try the banners on the bridge.',
            '在長橋雙旗間施放星鈴共鳴，靠近藍光拾取第一枚星鈴，喚醒流光。',
          )
        : text('Every third hit adds 12 base damage.', '每命中三次，流光合擊追加 12 點基礎傷害。') +
          ' ' +
          (n < 3
            ? text('At 3 chimes it also heals you.', '集滿 3 枚星鈴，合擊也能回血。')
            : text(
                'Each assist restores ' + (n === 6 ? 8 : 4) + ' HP.',
                '合擊回復 ' + (n === 6 ? 8 : 4) + ' 點生命。',
              ))
    $('Note').textContent = note
    for (const [i, b] of options.entries()) {
      const o = plumage[i]
      b.disabled = n < o.need
      b.setAttribute(
        'aria-label',
        text(o.en, o.zh) +
          (b.disabled
            ? text(' · Unlock at ' + o.need + ' chimes', ' · 收集 ' + o.need + ' 枚星鈴解鎖')
            : ''),
      )
      b.setAttribute('aria-pressed', String(!b.disabled && settings.drake.color === o.id))
      b.textContent = text(o.en, o.zh) + (b.disabled ? ' · ' + o.need : '')
    }
    $('Rest').hidden = !n
    $('Rest').textContent = awake(settings) ? text('Let rest', '休息') : text('Summon', '召喚')
    $('Rest').classList.toggle('primary', n === 6)
    $('Track').hidden = n === 6
    $('Track').textContent = text('Track chime', '追蹤星鈴')
  }
  function draw(dt) {
    t += dt
    flash = Math.max(0, flash - dt * 1.6)
    const renderer = engine.renderer,
      canvas = renderer.domElement
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1
    const density = Math.min(2, Math.sqrt((engine.low ? 740000 : 2100000) / (w * h)))
    if (canvas.width !== Math.floor(w * density) || canvas.height !== Math.floor(h * density))
      renderer.setDrawingBufferSize(w, h, density)
    const portrait = w / h <= 1
    const height = portrait ? Math.max(2.9, (1.82 * h) / w) : Math.max(1.98, (3.05 * h) / w)
    const dist = height / (2 * Math.tan((16 * Math.PI) / 180))
    camera.aspect = w / h
    camera.setViewOffset(
      w,
      h,
      portrait ? 0 : -w * 0.185,
      portrait ? h * (h < 680 ? 0.129 : 0.077) : 0,
      w,
      h,
    )
    camera.position.set(0, 0.96 + dist * 0.16, dist)
    camera.lookAt(0, 0.96, 0)
    root.position.set(0, 0.97 + 0.05 * Math.sin(t * 2.3), 0)
    root.rotation.set(0, yaw + 0.11 * Math.sin(t * 1.6), 0)
    drake.update(t, dt, { tint: tintOf(settings), burst: flash })
    room.clock.value = t
    renderer.info.reset()
    renderer.render(room.scene, camera)
  }
  $('Close').onclick = close
  $('Track').onclick = track
  $('Rest').onclick = () => {
    settings.drake.resting = !settings.drake.resting
    resetCharge()
    apply()
  }
  const pad = $('Stage')
  pad.onpointerdown = (e) => {
    if (!pointer) {
      pad.setPointerCapture(e.pointerId)
      pointer = { id: e.pointerId, x: e.clientX }
    }
  }
  pad.onpointermove = (e) => {
    if (pointer?.id !== e.pointerId) return
    yaw += ((e.clientX - pointer.x) * 6) / Math.max(340, pad.clientWidth * 0.63)
    pointer.x = e.clientX
  }
  pad.onlostpointercapture = () => {
    pointer = null
  }
  window.addEventListener('keydown', (e) => {
    if (panel.hidden) return
    if (e.key === 'Escape' || e.code === 'KeyG') {
      if (!e.repeat) close()
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      yaw += e.key === 'ArrowLeft' ? -0.2 : 0.2
    else return
    e.preventDefault()
  })
  return {
    open() {
      yaw = -0.48
      flash = 0.22
      room.scene.add(root)
      root.visible = true
      root.scale.setScalar(1.21)
      $('Status').textContent = ''
      populate()
      panel.hidden = false
      $('Close').focus({ preventScroll: true })
      draw(0.05)
    },
    draw,
    leave() {
      panel.hidden = true
      pointer = null
      engine.scene.add(root)
      friend.reset()
      engine.resize()
    },
  }
}
