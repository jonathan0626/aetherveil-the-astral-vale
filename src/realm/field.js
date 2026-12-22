import { steps, advanceLesson, prompts } from './lessons.js'
import { rarityName, rarityColor } from './rarity.js'
import { spiritTier, snareRange } from './snare.js'

const $ = (id) => document.getElementById(id)
const put = (el, s) => {
  if (el.textContent !== s) el.textContent = s
}
const castIds = ['blink', 'bloom', 'nova', 'frost', 'arc', 'ward']
const lunar = [
  [
    'Brand',
    '月印',
    'M17 3a10 10 0 1 0 8 14A11 11 0 0 1 17 3ZM20 5l1.4 3.6L25 10l-3.6 1.4L20 15l-1.4-3.6L15 10l3.6-1.4z',
  ],
  [
    'Eclipse',
    '月蝕',
    'M21 14a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM3 17a11 11 0 0 1 14-14M25 11a11 11 0 0 1-14 14M2 25 26 3M19 3h7v7',
  ],
  [
    'Veil',
    '月幕',
    'M14 2Q9 6 4 6v6q0 9 10 14 10-5 10-14V6Q19 6 14 2ZM14 8a5 5 0 1 0 6 7 6 6 0 0 1-6-7Z',
  ],
]
const shortNames = [
  ['Blink', '瞬移'],
  ['Bloom', '繁花'],
  ['Chime', '共鳴'],
  ['Frost', '霜凍'],
  ['Arc', '閃電'],
  ['Shield', '護盾'],
  ['Lasso', '套索'],
  ['Book', '法典'],
]
export function fieldUI(s, hunt, touch, save, audio) {
  const say = (en, zh) => (s.zh ? zh : en)
  const bar = $('casting'),
    lesson = $('lesson'),
    hud = $('hud'),
    tip = $('lessonLine')
  const skillButtons = castIds.map($)
  const originalPaths = skillButtons.slice(3).map((b) => b.querySelector('path').getAttribute('d'))
  const extra = $('lasso')
  const name = $('wildName'),
    panel = $('tetherHud'),
    reel = $('reel')
  let combat = false,
    wasDanger = false,
    moved = 0,
    equipped,
    lastGoal,
    lastLock,
    lastTier,
    lastHp
  const icon = $('attack').firstElementChild
  const wand = icon.cloneNode(true),
    loop = extra.firstElementChild.cloneNode(true)
  const group = $('kit')
  function select(battle) {
    combat = battle
    group.setAttribute('aria-pressed', String(battle))
    put(group.querySelector('span'), battle ? say('Combat', '戰鬥') : say('Explore', '探索'))
    group.setAttribute(
      'aria-label',
      battle
        ? say('Switch to exploration spells', '切換至探索技能')
        : say('Switch to combat spells', '切換至戰鬥技能'),
    )
    bar.classList.toggle('battle', battle)
    skillButtons.forEach((b, i) => (b.hidden = i >= 3 !== battle))
  }
  function renderLesson() {
    const tag = steps[s.lesson]
    lesson.hidden = !tag
    for (const el of document.querySelectorAll('.teach-action')) el.classList.remove('teach-action')
    if (!tag) return
    const entry = prompts[tag]
    const key = {
      chest: 'activate',
      walk: 'stick',
      nova: 'nova',
      friend: 'lasso',
      swap: 'kit',
      roll: 'roll',
      fly: 'fly',
      map: 'openMap',
    }[tag]
    $(key).classList.add('teach-action')
    put(tip.children[0], s.lesson + 1 + ' / ' + steps.length)
    put(tip.children[1], entry[+s.zh])
    put(tip.children[2], entry[(touch ? 4 : 2) + +s.zh])
    const next = $('nextStep')
    next.title = touch ? say('Skip step', '略過這步') : say('Skip step · N', '略過這步 · N')
    put(next.lastElementChild, touch ? '' : 'N')
    lesson.style.setProperty('--percent', (100 * (s.lesson + 1)) / steps.length + '%')
  }
  function event(action) {
    if (!advanceLesson(s, action)) return
    if (steps[s.lesson] === 'nova' && !wasDanger) select(false)
    save()
    renderLesson()
    if (lesson.hidden && action !== 'skip') {
      audio.cue('finish')
    } else if (action !== 'skip') audio.cue('star', 1)
  }
  function manual() {
    put(
      $('training'),
      s.lesson < steps.length ? say('End tutorial', '結束導引') : say('Start tutorial', '新手導引'),
    )
    put($('resetRun'), say('Restart guide', '重新教學'))
    $('resetRun').hidden = lesson.hidden || s.lesson === 0
  }
  function reset(stop = false) {
    moved = 0
    s.lesson = stop ? steps.length : s.opened.has('landing') ? 1 : 0
    save()
    renderLesson()
    manual()
    select(false)
  }
  function swap() {
    select(!combat)
    event('swap')
    audio.cue('choose')
  }
  function localize() {
    const moon = s.gear.wand === 'moon'
    bar.classList.toggle('moon', moon)
    const labels = [...skillButtons, extra, $('openBook')]
    for (let i = 0; i < labels.length; i++) {
      const alternate = moon && i >= 3 && i < 6
      labels[i].dataset.short = say(...(alternate ? lunar[i - 3] : shortNames[i]))
      if (i >= 3 && i < 6) {
        labels[i]
          .querySelector('path')
          .setAttribute('d', alternate ? lunar[i - 3][2] : originalPaths[i - 3])
      }
    }
    const flying = $('fly').getAttribute('aria-pressed') === 'true'
    $('fly').dataset.short = flying ? say('Land', '降落') : say('Broom', '掃帚')
    $('fly').title =
      (touch ? '' : 'F · ') + (flying ? say('Glide down', '緩降') : say('Mount broom', '騎乘掃帚'))
    $('fly').setAttribute('aria-label', $('fly').title)
    select(combat)
    renderLesson()
    manual()
    equipped = undefined
    lastGoal = undefined
  }
  function toggle() {
    hunt.toggle()
    audio.cue('choose')
    sync()
  }
  function sync() {
    if (equipped === hunt.equipped) return
    equipped = hunt.equipped
    extra.setAttribute('aria-pressed', String(equipped))
    hud.classList.toggle('roping', equipped)
    $('attack').replaceChildren(equipped ? loop : wand)
    $('attack').setAttribute(
      'aria-label',
      equipped ? say('Throw or reel', '拋繩或收繩') : say('Starbolt', '星芒飛彈'),
    )
  }
  function update(dt, p, danger, aiming, walking) {
    if (wasDanger !== danger) {
      extra.disabled = danger
      select(danger)
      wasDanger = danger
    }
    if (steps[s.lesson] === 'walk' && walking && !p.flying) {
      moved += Math.hypot(p.vx, p.vz) * dt
      if (moved > 2.4) event('walk')
    }
    sync()
    const den = hunt.target
    const visible = equipped || !!(den && aiming && !danger)
    if (panel.hidden === visible) {
      panel.hidden = !visible
      hud.classList.toggle('trackingWild', visible)
    }
    const locked = visible && hunt.locked
    if (locked !== lastLock) {
      hud.classList.toggle('wildLock', locked)
      lastLock = locked
    }
    if (!visible) return
    if (lastGoal !== den) {
      lastGoal = den
      name.hidden = $('wildLife').hidden = !den
      if (den) {
        lastTier = spiritTier(den.id)
        panel.style.setProperty('--tier', rarityColor(lastTier))
        put(name.firstElementChild, s.zh ? den.zh : den.en)
      }
    }
    if (den) {
      put(
        name.lastElementChild,
        rarityName(lastTier, s.zh) + ' · ' + Math.ceil(hunt.distance) + ' m',
      )
      if (lastHp !== hunt.health) {
        lastHp = hunt.health
        $('wildLife').firstElementChild.style.transform = 'scaleX(' + hunt.health + ')'
      }
    }
    const pulling = hunt.phase === 'reel'
    if (reel.hidden === pulling) reel.hidden = !pulling
    let line
    if (pulling) {
      const ready = hunt.progress >= hunt.zoneStart && hunt.progress <= hunt.zoneEnd
      reel.firstElementChild.style.left = hunt.zoneStart * 100 + '%'
      reel.firstElementChild.style.width = (hunt.zoneEnd - hunt.zoneStart) * 100 + '%'
      reel.lastElementChild.style.left = hunt.progress * 100 + '%'
      reel.classList.toggle('ready', ready)
      line = ready
        ? touch
          ? say('Tap the right loop now!', '點右側繩圈收繩！')
          : say('Click now!', '現在按左鍵！')
        : say('Reel in the gold zone', '指針進入金色區時收繩')
    } else if (!equipped)
      line = touch
        ? say('Wand to hit · loop to tame', '魔杖攻擊 · 繩圈捕捉')
        : say('Click to hit · L to tame', '左鍵攻擊 · L 捕捉')
    else if (hunt.phase === 'cast') line = say('Keep the spirit in view', '讓星伴留在視野內')
    else if (hunt.phase === 'cooldown') line = say('Missed · try again', '掙脫了，再試一次')
    else if (locked)
      line = touch
        ? say('Tap the loop to throw', '點右側繩圈拋繩')
        : say('Click to throw · L to stow', '左鍵拋繩 · L 收起')
    else if (den && hunt.distance > snareRange)
      line = say('Move within ' + snareRange + ' m', '靠近至 ' + snareRange + ' 公尺內')
    else
      line = touch
        ? say('Swipe to aim at a spirit', '滑動視角，用準星對準星伴')
        : say('Aim at a wild spirit · L to stow', '瞄準野生星伴 · L 收起')
    put($('tetherHint'), line)
  }
  $('nextStep').append(document.createElement('small'))
  localize()
  return {
    update,
    localize,
    event,
    swap,
    select,
    toggle,
    manual,
    reset,
    get battle() {
      return combat
    },
    spell(index) {
      return castIds[(combat ? 3 : 0) + index]
    },
  }
}
