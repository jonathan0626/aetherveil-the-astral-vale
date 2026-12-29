import { spiritTier } from './snare.js'
import { rarityName, rarityColor } from './rarity.js'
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
  exaltAt,
  trials,
  formOf,
  formName,
  canEvolve,
  ability,
} from './bond.js'
import { denFor, stepFor } from './encounters.js'
import { crests } from './crests.js'
import { spiritArt } from './spirit-art.js'
import { previewFit, previewScale } from './companion-size.js'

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
  <div id="denStage"><svg id="denMystery" viewBox="0 0 200 200" aria-hidden="true">
<circle cx="100" cy="100" r="88" stroke-dasharray="1 5.91"/>
<circle cx="100" cy="100" r="80" opacity=".52"/>
<path d="M100 10L111 27 100 41 89 27ZM10 100L27 111 41 100 27 89ZM190 100L173 111 159 100 173 89ZM100 190L89 173 100 159 111 173Z" />
<circle cx="100" cy="100" r="57" opacity=".35"/>
<path id="denMark" transform="translate(52 52)scale(3)" stroke-width=".8" />
</svg></div>
  <div id="denTools"><div id="denPreview" role="group"></div><button id="denTry"></button></div>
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
    growth = 0,
    pointer = null,
    bounds
  const owned = () => unlocked(settings, entry.id)
  const ownedForm = () => formOf(settings, entry.id)
  const numeral = ['', 'I', 'II', 'III']
  const tabButtons = spirits.map((item, i) => {
    const b = document.createElement('button')
    b.dataset.spirit = item.id
    b.style.setProperty('--spirit', hex(item.tint))
    b.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${crests[i]}"/></svg><span></span><i></i>`
    b.onclick = () => select(item)
    $('Tabs').append(b)
    return b
  })
  const unknown = (d) => d.rare && !settings.tasks[d.id] && !unlocked(settings, d.id)
  const flip = document.createElement('button')
  flip.id = 'denFlip'
  flip.innerHTML =
    '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3L19 13L29 16L19 19L16 29L13 19L3 16L13 13ZM24 4V10M21 7H27"/></svg><span></span>'
  flip.onclick = () => select(spirits.find((d) => !!d.rare !== !!entry.rare))
  $('Tabs').append(flip)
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
  function select(item, preview = formOf(settings, item.id)) {
    growth = item === entry && preview === 3 && form !== 3 ? 0 : 1
    entry = item
    form = preview
    site = denFor(item.id)
    if (unknown(entry)) {
      friend.reset()
      model = null
    } else {
      model = friend.ensure(item.id, form)
      room.scene.add(model.root)
      model.root.visible = true
    }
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
    const stage = ownedForm()
    const ready = canEvolve(settings, id)
    const otherReady = spirits.some((d) => !!d.rare !== !!entry.rare && canEvolve(settings, d.id))
    flip.classList.toggle('evolutionReady', otherReady)
    panel.style.setProperty('--accent', hex(tint))
    room.accent.value.set(tint)
    $('Close').setAttribute('aria-label', text('Back to spellbook', '返回魔法書'))
    $('Tabs').classList.toggle('rare', !!entry.rare)
    flip.querySelector('span').textContent = entry.rare
      ? text('Return', '返回')
      : text('Rumors', '傳聞')
    tabButtons.forEach((b, i) => {
      const d = spirits[i]
      b.hidden = !!d.rare !== !!entry.rare
      const title = unknown(d) ? ['I', 'II', 'III', 'IV'][i - 4] : label(d)
      const present = unlocked(settings, d.id)
      const active = activeId(settings) === d.id && awake(settings)
      b.setAttribute('aria-pressed', String(id === d.id))
      b.classList.toggle('locked', !present)
      b.classList.toggle('active', active)
      b.querySelector('span').textContent =
        !unknown(d) && !settings.zh && d.id === 'silkmoth' ? 'Moth' : title
      const state = active
        ? text('Following', '同行中')
        : present
          ? 'Lv.' + rankOf(settings, d.id)
          : text('Undiscovered', '未結伴')
      const available = canEvolve(settings, d.id)
      b.classList.toggle('evolutionReady', available)
      b.title = state + (available ? text(' · Ready to evolve', ' · 可進化') : '')
      b.setAttribute('aria-label', title + ' · ' + b.title)
    })
    const type = text(...formName(entry, form))
    const status =
      form !== stage
        ? text('Preview', '預覽')
        : !owned()
          ? text('Undiscovered', '未結伴')
          : equipped
            ? text('Following', '同行中')
            : text('Resting', '休息中')
    $('Rank').textContent = numeral[form] + '   ' + type + '  ·  ' + status
    const hidden = unknown(entry)
    $('Name').textContent = hidden ? text(...site.title) : label(entry)
    if (hidden)
      $('Rank').textContent = text('An elusive companion', '隱藏星伴') + '  ·  ' + label(site.area)
    const rarity = spiritTier(id)
    $('Rank').textContent = rarityName(rarity, settings.zh) + ' · ' + $('Rank').textContent
    $('Rank').style.color = rarityColor(rarity)
    $('Mystery').style.display = hidden ? 'block' : 'none'
    if (hidden) $('Mark').setAttribute('d', crests[spirits.indexOf(entry)])
    $('Tools').hidden = $('Skill').hidden = !!hidden
    $('Progress').hidden = !owned()
    $('Lv').textContent = 'Lv. ' + level
    const next = levels[level],
      prev = levels[level - 1]
    $('Points').textContent = next ? xp - prev + ' / ' + (next - prev) + ' XP' : 'MAX'
    $('Progress').querySelector('i').style.transform =
      'scaleX(' + (next ? (xp - prev) / (next - prev) : 1) + ')'
    const k = ability(settings, id, form)
    const extra = {
      hare: text(
        'Dodge cooldown −' + k.roll?.toFixed(2) + ' s',
        '閃避冷卻 −' + k.roll?.toFixed(2) + ' 秒',
      ),
      ember: text(
        'Extra ' + k.execute + ' at half HP or less',
        '目標生命 ≤ 50% 時額外 +' + k.execute,
      ),
      hart: text(
        'Heal ' + k.heal + ' HP · Ward −' + k.ward + ' s',
        '回復 ' + k.heal + ' HP · 護盾冷卻 −' + k.ward + ' 秒',
      ),
      silkmoth: text(
        'Bind ' + k.freeze?.toFixed(1) + ' s · Dodge cooldown −' + k.roll?.toFixed(2) + ' s',
        '束縛 ' + k.freeze?.toFixed(1) + ' 秒 · 閃避冷卻 −' + k.roll?.toFixed(2) + ' 秒',
      ),
      lumen: k.heal
        ? text('Heal ' + k.heal + ' HP', '回復 ' + k.heal + ' 點生命')
        : text('Heal from 3 chimes', '3 枚星鈴解鎖回血'),
      fox: text(
        'Hit 2 foes within ' + k.radius + ' m for ' + k.splash + ' each',
        '波及 ' + k.radius + ' 公尺內 2 名敵人，各造成 ' + k.splash + ' 點傷害',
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
    const current = stepFor(settings, site)
    const hint = hidden
      ? text(...site.rumor)
      : current
        ? label(site.area) + '  ·  ' + label(current)
        : settings.tasks[id] || (id === 'lumen' && n)
          ? text('Return and invite ', '回到棲地邀請') + label(entry)
          : text(
              'Meet ' +
                label(entry) +
                ' at ' +
                label(site.area) +
                '. Complete a request to earn their trust.',
              '到' + label(site.area) + '找' + label(entry) + '，完成委託後邀請牠同行。',
            )
    const nextStage = numeral[Math.min(stage + 1, 3)]
    const need = stage === 1 ? evolveAt : exaltAt
    const remaining = Math.max(0, levels[need - 1] - xp)
    const progress = [
      text('Stage ' + nextStage, nextStage + ' 階'),
      'Lv. ' + level + '/' + need,
      stage === 2
        ? text('Boss regions ', '區域首領 ') +
          Math.min(trials, settings.victories.size) +
          '/' +
          trials
        : '',
      remaining ? text(remaining + ' XP to go', '還差 ' + remaining + ' XP') : '',
    ]
      .filter(Boolean)
      .join(' · ')
    const tip =
      stage === 3
        ? text('Final form · ' + label(site.area), '最終型態 · ' + label(site.area))
        : ready
          ? text('Ready to evolve into ', '可進化為') + text(...formName(entry, stage + 1))
          : progress
    $('Note').classList.toggle('ready', ready)
    $('Note').textContent = owned() ? tip : hint
    const preview = $('Preview')
    preview.dataset.form = String(form)
    preview.setAttribute('aria-label', text('Preview evolution', '預覽進化型態'))
    for (const b of preview.children) {
      const i = Number(b.dataset.stage)
      b.setAttribute('aria-pressed', String(i === form))
      b.classList.toggle('earned', owned() && i <= stage)
      b.title = hidden ? numeral[i] : numeral[i] + ' · ' + text(...formName(entry, i))
      b.setAttribute('aria-label', b.title)
    }
    $('Try').textContent = text('Try skill', '試放技能')
    $('Rest').hidden = !owned()
    $('Rest').textContent = equipped ? text('Let rest', '休息') : text('Summon', '召喚')
    $('Track').hidden = ready || (owned() && (id !== 'lumen' || n === 6))
    $('Track').textContent = owned()
      ? text('Track chime', '追蹤星鈴')
      : hidden
        ? text('Search area', '前往線索區域')
        : settings.tasks[id]
          ? text('Resume', '繼續委託')
          : text('Find', '尋找')
    $('Evolve').hidden = !ready
    $('Evolve').textContent = ready
      ? text('Evolve to ' + nextStage, '進化至 ' + nextStage + ' 階')
      : ''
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
      const fit = previewFit(entry.id, r.width, r.height)
      const dist = (fit * h) / (2 * Math.tan((16 * Math.PI) / 180))
      const cx = r.left + r.width / 2,
        cy = r.top + r.height * 0.52
      camera.aspect = w / h
      camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h)
      camera.position.set(0, 1 + dist * 0.16, dist)
      camera.lookAt(0, 1, 0)
      bounds = { w, h }
    }
    if (model) {
      const root = model.root,
        calm = reduced.matches
      growth = Math.min(1, growth + dt)
      root.scale.setScalar(previewScale(form, growth, calm))
      root.position.set(0, 1 + (calm ? 0 : 0.04 * Math.sin(t * 2.3)), 0)
      root.rotation.set(0, yaw + (calm ? 0 : 0.085 * Math.sin(t * 1.6)), 0)
      model.update(t, calm ? 0 : dt, { tint: tintOf(settings, entry.id), burst: flash })
    }
    room.clock.value = t
    flare.tick(dt, camera)
    renderer.info.reset()
    renderer.render(room.scene, camera)
  }
  $('Close').onclick = close
  $('Track').onclick = () => track(owned() ? null : site)
  for (let i = 1; i <= 3; i++) {
    const option = document.createElement('button')
    option.id = 'denForm' + i
    option.dataset.stage = i
    option.textContent = numeral[i]
    option.onclick = () => {
      if (form !== i) select(entry, i)
    }
    $('Preview').append(option)
  }
  $('Try').onclick = pulse
  $('Rest').onclick = () => {
    const id = entry.id
    if (!owned()) return
    settings.drake.resting = activeId(settings) === id && awake(settings)
    settings.roster.selected = id
    resetCharge()
    if (ownedForm() !== form) select(entry)
    apply()
  }
  $('Evolve').onclick = () => {
    if (!evolve(settings, entry.id)) return
    select(entry)
    apply()
    if (!$('Status').textContent)
      $('Status').textContent =
        text('Evolution complete · ', '進化完成 · ') + text(...formName(entry, form))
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
    open(id = activeId(settings)) {
      panel.hidden = false
      select(spirits.find((d) => d.id === id) || spirits[0])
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
