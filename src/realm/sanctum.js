import * as T from 'three'
import { studio } from './portrait.js'
import {
  activeId,
  awake,
  plumage,
  tintOf,
  spirits,
  unlocked,
  rankOf,
  levels,
  evolveAt,
  evolve,
  evolved,
  ability,
} from './bond.js'
import { seals } from './valley.js'
import { spiritArt } from './spirit-art.js'

// Etched emblems keep the roster readable without rendering four preview scenes.
const crests = [
  'M3 5Q11 5 14 13L16 8L18 13Q21 5 29 5L26 13L29 18L21 18L16 27L11 18L3 18L6 13ZM9 11L13 15M23 11L19 15M16 16V21',
  'M4 4L13 10H19L28 4L25 16L28 20L16 28L4 20L7 16ZM9 16L13 18M23 16L19 18M14 22H18L16 24Z',
  'M4 6Q11 8 16 13Q21 8 28 6L26 12Q31 21 16 28Q1 21 6 12ZM8 14Q12 10 15 16Q12 22 8 17ZM24 14Q20 10 17 16Q20 22 24 17ZM14 20L16 23L18 20',
  'M2 7Q10 8 13 12L16 9L19 12Q22 8 30 7Q28 19 19 19L16 23L13 19Q4 19 2 7ZM16 23Q16 29 11 28M9 12L13 15M23 12L19 15',
]
const hex = (n) => '#' + n.toString(16).padStart(6, '0')
export function sanctum(engine, settings, friend, { save, resetCharge, close, track, sound }) {
  const room = studio(),
    camera = new T.PerspectiveCamera(32, 1, 0.04, 40)
  const flare = spiritArt(room.scene, true)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const panel = document.createElement('section')
  panel.id = 'den'
  panel.hidden = true
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-labelledby', 'denName')
  panel.innerHTML = `
  <button id="denClose">×</button>
  <div id="denTabs"></div>
  <div id="denStage"></div>
  <div id="denTools"><button id="denPreview"></button><button id="denTry"></button></div>
  <div id="denSheet">
   <header><small id="denRank"></small><h2 id="denName"></h2></header>
   <div id="denProgress"><b id="denLv"></b><span><i></i></span><small id="denPoints"></small></div>
   <div id="denSkill"><strong></strong><span></span></div>
   <div id="denColors"></div>
   <p id="denNote"></p>
   <div id="denButtons"><button id="denRest"></button><button id="denTrack" class="primary"></button><button id="denEvolve" class="primary"></button></div>
   <small role="status" id="denStatus"></small>
  </div>`
  document.body.append(panel)
  const $ = (name) => panel.querySelector('#den' + name)
  const text = (en, zh) => (settings.zh ? zh : en)
  const label = (d) => (settings.zh ? d.zh : d.en)
  const pad = $('Stage')
  let entry,
    model,
    form,
    site,
    yaw,
    t = 0,
    flash = 0,
    pointer = null,
    bounds
  const owned = () => unlocked(settings, entry.id)
  const adult = () => evolved(settings, entry.id)
  const tabButtons = spirits.map((item, i) => {
    const b = document.createElement('button')
    b.dataset.spirit = item.id
    b.style.setProperty('--spirit', hex(item.tint))
    b.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${crests[i]}"/></svg><span></span><i></i>`
    b.onclick = () => select(item)
    $('Tabs').append(b)
    return b
  })
  const colors = plumage.map((o) => {
    const b = document.createElement('button')
    b.style.setProperty('--tint', hex(o.tint))
    b.onclick = () => {
      if (o.need > settings.chimes.size || o.id === settings.drake.color) return
      settings.drake.color = o.id
      apply()
    }
    $('Colors').append(b)
    return b
  })
  function select(item, preview = evolved(settings, item.id)) {
    entry = item
    form = preview
    site = seals.find((s) => s.id === entry.site)
    model = friend.ensure(item.id, form)
    room.scene.add(model.root)
    model.root.visible = true
    model.root.scale.setScalar(form && item.id === 'owl' ? 1.04 : 1.2)
    pointer = null
    yaw = -0.38
    flash = 0
    flare.clear()
    $('Status').textContent = ''
    $('Sheet').scrollTop = 0
    populate()
    draw(0)
  }
  function populate() {
    const id = entry.id,
      level = rankOf(settings, id),
      xp = settings.roster.xp[id]
    const tint = tintOf(settings, id)
    const n = settings.chimes.size
    const equipped = activeId(settings) === id && awake(settings)
    const ready = owned() && !adult() && level >= evolveAt
    panel.style.setProperty('--accent', hex(tint))
    room.accent.value.set(tint)
    $('Close').setAttribute('aria-label', text('Back to spellbook', '返回魔法書'))
    tabButtons.forEach((b, i) => {
      const d = spirits[i]
      const present = unlocked(settings, d.id)
      const active = activeId(settings) === d.id && awake(settings)
      b.setAttribute('aria-pressed', String(id === d.id))
      b.classList.toggle('locked', !present)
      b.classList.toggle('active', active)
      b.querySelector('span').textContent = label(d)
      const state = active
        ? text('Following', '同行中')
        : present
          ? 'Lv.' + rankOf(settings, d.id)
          : text('Undiscovered', '未結伴')
      b.setAttribute('aria-label', label(d) + ' · ' + state)
      b.title = state
    })
    const type = text(...(form ? entry.elder : entry.kind))
    const status =
      form !== adult()
        ? text('Preview', '預覽')
        : !owned()
          ? text('Undiscovered', '未結伴')
          : equipped
            ? text('Following', '同行中')
            : text('Resting', '休息中')
    $('Rank').textContent = type + '  ·  ' + status
    $('Name').textContent = label(entry)
    $('Progress').hidden = !owned()
    $('Lv').textContent = 'Lv. ' + level
    const next = levels[level],
      prev = levels[level - 1]
    $('Points').textContent = next ? xp - prev + ' / ' + (next - prev) + ' XP' : 'MAX'
    $('Progress').querySelector('i').style.transform =
      'scaleX(' + (next ? (xp - prev) / (next - prev) : 1) + ')'
    const k = ability(settings, id, form)
    const extra = {
      lumen: k.heal
        ? text('Heal ' + k.heal + ' HP', '回復 ' + k.heal + ' 點生命')
        : text('Heal from 3 chimes', '3 枚星鈴解鎖回血'),
      fox: text(
        'Hit 2 nearby foes for ' + k.splash + ' each',
        '波及附近 2 名敵人，各造成 ' + k.splash + ' 點傷害',
      ),
      owl: text(
        'Freeze for ' + k.freeze?.toFixed(1) + ' s',
        '凍結目標 ' + k.freeze?.toFixed(1) + ' 秒',
      ),
      ray: text(
        'Block damage for ' + k.shield?.toFixed(1) + ' s',
        '抵擋傷害 ' + k.shield?.toFixed(1) + ' 秒',
      ),
    }[id]
    $('Skill').firstElementChild.textContent = text(...entry.spell)
    $('Skill').lastElementChild.textContent =
      text('Every 3rd hit +' + k.damage + ' · ', '每 3 次命中，傷害 +' + k.damage + ' · ') + extra
    $('Colors').hidden = id !== 'lumen' || !owned()
    for (const [i, b] of colors.entries()) {
      const o = plumage[i]
      b.disabled = n < o.need
      b.setAttribute(
        'aria-label',
        label(o) +
          (b.disabled
            ? text(' · Unlock at ' + o.need + ' chimes', ' · 收集 ' + o.need + ' 枚星鈴解鎖')
            : ''),
      )
      b.setAttribute('aria-pressed', String(!b.disabled && settings.drake.color === o.id))
      b.textContent = label(o) + (b.disabled ? ' · ' + o.need : '')
    }
    const hint = site
      ? text(
          'Light the seal at ' + label(site) + ' to meet ' + label(entry) + '.',
          '點亮' + label(site) + '的星印，與' + label(entry) + '結伴。',
        )
      : text(
          'Cast Resonance at the bridge banners and collect a chime.',
          '在長橋雙旗間施放星鈴共鳴，靠近藍光拾取星鈴。',
        )
    const tip = ready
      ? text('Evolution ready · permanent skill boost', '已可進化，永久強化技能')
      : adult()
        ? text(
            'Evolved · ' + (site ? label(site) : 'Mirrorlake Bridge'),
            '已進化 · ' + (site ? label(site) : '湖光長橋'),
          )
        : text(
            'Lv. 4 to evolve · Explore and fight together',
            '同行探索、戰鬥累積經驗 · 4 級可進化',
          )
    $('Note').textContent = owned() ? tip : hint
    $('Preview').textContent = form
      ? text('Base form', '初始外觀')
      : text('Evolved form', '進化外觀')
    $('Preview').setAttribute('aria-pressed', String(form))
    $('Try').textContent = text('Try skill', '試放技能')
    $('Rest').hidden = !owned()
    $('Rest').textContent = equipped ? text('Let rest', '休息') : text('Summon', '召喚')
    $('Track').hidden = ready || (site ? owned() : n === 6)
    $('Track').textContent = site ? text('Track seal', '追蹤星印') : text('Track chime', '追蹤星鈴')
    $('Evolve').hidden = !ready
    $('Evolve').textContent = text('Evolve', '進化')
    $('Rest').classList.toggle('primary', !ready && $('Track').hidden)
    bounds = null
  }
  function pulse() {
    sound()
    flash = reduced.matches ? 0 : 1
    flare.trigger(entry.id, tintOf(settings, entry.id), { x: 0, y: 1, z: -0.41 }, form)
  }
  function apply() {
    $('Status').textContent = save() ? '' : text('Saved for this session only', '僅本次遊戲生效')
    populate()
    pulse()
  }
  function draw(dt) {
    if (!reduced.matches) t += dt
    flash = Math.max(0, flash - dt * 1.6)
    const renderer = engine.renderer,
      canvas = renderer.domElement
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1
    if (!bounds || bounds.w !== w || bounds.h !== h) {
      const r = pad.getBoundingClientRect()
      const density = Math.min(2, Math.sqrt((engine.low ? 740000 : 2100000) / (w * h)))
      if (
        canvas.width !== Math.floor(w * density) ||
        canvas.height !== Math.floor(h * density) ||
        renderer.getPixelRatio() !== density
      )
        renderer.setDrawingBufferSize(w, h, density)
      const fit = Math.max(1.85 / Math.max(1, r.width), 1.47 / Math.max(1, r.height))
      const dist = (fit * h) / (2 * Math.tan((16 * Math.PI) / 180))
      const cx = r.left + r.width / 2,
        cy = r.top + r.height * 0.52
      camera.aspect = w / h
      camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h)
      camera.position.set(0, 1 + dist * 0.16, dist)
      camera.lookAt(0, 1, 0)
      bounds = { w, h }
    }
    const root = model.root,
      calm = reduced.matches
    root.position.set(0, 1 + (calm ? 0 : 0.04 * Math.sin(t * 2.3)), 0)
    root.rotation.set(0, yaw + (calm ? 0 : 0.085 * Math.sin(t * 1.6)), 0)
    model.update(t, calm ? 0 : dt, { tint: tintOf(settings, entry.id), burst: flash })
    room.clock.value = t
    flare.tick(dt, camera)
    renderer.info.reset()
    renderer.render(room.scene, camera)
  }
  $('Close').onclick = close
  $('Track').onclick = () => track(site)
  $('Preview').onclick = () => select(entry, !form)
  $('Try').onclick = pulse
  $('Rest').onclick = () => {
    const id = entry.id
    if (!owned()) return
    settings.drake.resting = activeId(settings) === id && awake(settings)
    settings.roster.selected = id
    resetCharge()
    if (adult() !== form) select(entry)
    apply()
  }
  $('Evolve').onclick = () => {
    if (!evolve(settings, entry.id)) return
    select(entry)
    apply()
    $('Try').focus({ preventScroll: true })
  }
  pad.onpointerdown = (e) => {
    if (pointer) return
    pad.setPointerCapture(e.pointerId)
    pointer = { id: e.pointerId, x: e.clientX }
  }
  pad.onpointermove = (e) => {
    if (pointer?.id !== e.pointerId) return
    yaw += ((e.clientX - pointer.x) * 6) / Math.max(290, pad.clientWidth * 0.7)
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
      panel.hidden = false
      select(spirits.find((d) => d.id === activeId(settings)) || spirits[0])
      $('Close').focus({ preventScroll: true })
    },
    draw,
    leave() {
      panel.hidden = true
      pointer = null
      flare.clear()
      model = null
      friend.reset()
      engine.resize()
    },
  }
}
