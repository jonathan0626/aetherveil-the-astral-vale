import { spiritArt } from './spirit-art.js'
import { awake, tintOf, activeId, formOf } from './bond.js'
import { combat, delays, strikeDelay } from './combat.js'
import { hushveil, techniqueName } from './bell-techniques.js'
import { castInput, spellLead } from './cast-input.js'
import { battleArt } from './battle-art.js'
import { beastName, experienceHud } from './hunts.js'
import { stats } from './progression.js'
import { gates } from './valley.js'
import { chests } from './treasure.js'
const $ = (id) => document.getElementById(id)
function text(el, s) {
  if (el.textContent !== s) el.textContent = s
}
const warnings = new Set([
  'claws',
  'dashWarn',
  'pulseWarn',
  'quakeWarn',
  'chargeWarn',
  'stingWarn',
  'warn',
])

// Show an actionable dodge first. A mark timer never hides a telegraph.
export function combatHint(state, enemy, threat) {
  if (state.grace) return 'protection'
  if (state.ward) return state.wardWand === 'moon' ? 'veilActive' : 'guarding'
  if (enemy.ground && strikeDelay(enemy) < Infinity) {
    if (enemy.kind.attack === 'pulse') return 'pulseWarn'
    if (enemy.kind.attack === 'dash') return 'dashWarn'
    if (enemy.kind.attack === 'quake') return 'quakeWarn'
    if (enemy.kind.attack === 'charge') return 'chargeWarn'
    if (enemy.kind.attack === 'sting') return 'stingWarn'
    return 'claws'
  }
  if (threat || state.orbs.some((o) => o.alive)) return 'warn'
  if (enemy === state.brand) return 'brand'
  if (enemy.frozen) return 'chill'
  if (enemy.kind?.attack === 'charge' && !enemy.lunge && enemy.timer > 0) return 'chargeSpent'
  return null
}

export function duels(
  engine,
  p,
  settings,
  player,
  audio,
  t,
  notice,
  save,
  defeat,
  onKill = () => {},
) {
  const art = battleArt(engine)
  const crest = spiritArt(engine.scene)
  engine.warmEncounters?.(art.root, crest.seal)
  const xp = experienceHud(settings)
  // The front camera reverses the screen but leaves player movement unchanged.
  const listener = { x: 0, y: 0, z: 0, yaw: 0 }
  const state = combat(engine.world, settings, signal, art.emit, Math.random, (event, enemy) => {
    listener.x = p.x
    listener.y = p.y
    listener.z = p.z
    listener.yaw = -engine.camera.rotation.y
    audio.monster(event, enemy, listener)
  })
  const hud = $('hud'),
    life = $('life'),
    foe = $('foe')
  const fill = life.querySelector('i'),
    count = life.querySelector('b')
  const target = foe.querySelector('strong'),
    bar = foe.querySelector('i'),
    warning = foe.querySelector('span')
  const armor = $('armor').querySelector('b'),
    strike = $('strike'),
    descent = $('descent')
  const casting = castInput(state, p)
  const controls = ['frost', 'arc', 'pulse', 'ward', 'roll'].map((id) => [id, $(id)])
  const meter = $('bondMeter')
  let hushUntil = 0
  function signal(kind, val) {
    if (kind === 'afterchime') return audio.cue('ring', 4)
    if (kind === 'hushveil') {
      hushUntil = state.time + 1.1
      return audio.cue('star', 3)
    }
    if (kind === 'assist') {
      crest.trigger(activeId(settings), tintOf(settings), val, formOf(settings))
      art.emit({
        type: 'bolt',
        from: player.friend.pulse(),
        to: val,
        hue: tintOf(settings),
        hit: true,
      })
      audio.cue('star', 2)
      return
    }
    if (['bolt', 'frost', 'arc', 'pulse', 'ward'].includes(kind)) player.fire(val)
    if (kind === 'reward') {
      onKill()
      xp.collect(val, save())
      if (val.levelUp || val.crest) audio.cue('star', (val.level % 5) + 1)
      return
    }
    if (kind === 'engage') {
      $('notice').classList.remove('visible')
      return
    }
    // The attacker already supplied a positional voice for these signals.
    if (kind === 'enrage' || kind === 'cleave' || kind === 'launch' || kind === 'break') return
    if (kind === 'victory') {
      const ok = save()
      const chest = chests.find((c) => c.gate === val.id)
      const detail = chest
        ? t(settings.opened.has(chest.id) ? 'supplies' : 'unsealed')
        : t('victories') + ' · ' + settings.victories.size + '/' + gates.length
      notice(t('victory'), ok ? detail : t('unavailable'), 4.4)
    }
    if (kind === 'escape') notice(t('away'), ' ', 1.5)
    if (kind === 'defeat') defeat()
    audio.cue(kind === 'victory' ? 'finish' : kind)
  }
  function vitals() {
    meter.hidden = !awake(settings)
    if (!meter.hidden && meter.dataset.charge !== String(state.charge)) {
      meter.dataset.charge = String(state.charge)
      meter.setAttribute('aria-valuenow', String(state.charge))
    }
    if (!meter.hidden && meter.dataset.tint !== String(tintOf(settings))) {
      meter.dataset.tint = String(tintOf(settings))
      meter.style.setProperty('--glow', '#' + tintOf(settings).toString(16).padStart(6, '0'))
    }
    const hp = Math.ceil(state.hp)
    const defense = stats(settings).defense
    if (count.textContent !== String(hp)) {
      fill.style.transform = 'scaleX(' + hp / 100 + ')'
      count.textContent = String(hp)
      life.classList.toggle('critical', hp <= 30)
    }
    text(armor, defense + '%')
    descent.hidden = !p.landing
    if (p.landing) text(descent, t('landing') + ' · ' + Math.ceil(p.clearance) + ' m')
    if (state.strike && state.time - state.strike.time < 0.54) {
      const hit = state.strike
      if (strike.className !== hit.technique) strike.className = hit.technique
      const key = hit.technique === 'eclipse' ? 'eclipseSpell' : hit.technique
      const name = key === 'afterchime' ? techniqueName.afterchime[+settings.zh] : key && t(key)
      text(strike, (name ? name + '  ' : '') + hit.amount)
      strike.hidden = false
      strike.style.opacity = String(Math.min(1, (0.54 - state.time + hit.time) * 4))
    } else strike.hidden = true
  }
  function update(dt, input, blockShots = false) {
    xp.tick(dt)
    state.habitats.pressure = engine.pressure
    casting.update(dt, input, blockShots)
    art.update(dt, state, p)
    crest.tick(dt, engine.camera)
    const active = !state.won && state.active
    const engaged = !!active || !!state.hunter
    hud.classList.toggle('aiming', state.aim)
    hud.classList.toggle('targeting', !!state.focus)
    hud.classList.toggle('hit', state.marked > 0)
    hud.classList.toggle('protected', !!state.ward || !!state.sunshield)
    hud.classList.toggle('moonveil', state.wardWand === 'moon')
    hud.classList.toggle('fighting', engaged)
    hud.classList.toggle('rolling', !!state.roll)
    if (state.hurt || hud.style.getPropertyValue('--hurt'))
      hud.style.setProperty('--hurt', state.hurt ? String(state.hurt * 1.8) : '')
    vitals()
    foe.hidden = !engaged
    if (engaged) {
      let n = 0,
        threat = false,
        first
      for (const e of state.enemies)
        if (e.alive && e.gate === state.active) {
          n++
          if (!first || (first.returning && !e.returning)) first = e
          if (e.charge > 0.57) threat = true
        }
      const enemy = active && state.focus?.alive ? state.focus : first || state.hunter
      if (enemy) {
        const title = enemy.ground
          ? settings.zh
            ? enemy.kind.zh
            : enemy.kind.en
          : beastName(enemy.gate, enemy.boss, settings.zh)
        const bearing = Math.atan2(enemy.x - p.x, p.z - enemy.z) - p.yaw
        const side = Math.sin(bearing)
        const hintArrow =
          state.focus === enemy || (Math.abs(side) < 0.07 && Math.cos(bearing) > 0)
            ? ''
            : side < 0
              ? '◂ '
              : '▸ '
        const tag = enemy.enraged ? (settings.zh ? '狂暴 ' : 'Fury ') : enemy.boss ? '♛ ' : ''
        text(
          target,
          hintArrow + tag + title + (enemy.boss || enemy.ground ? '' : '  ·  ' + n + '/3'),
        )
        foe.classList.toggle('fury', enemy.enraged)
        bar.style.transform = 'scaleX(' + enemy.hp / enemy.maxHp + ')'
        const hint = combatHint(state, enemy, threat)
        const timer = hint === 'brand' ? ' · ' + Math.ceil(state.brandTime) + 's' : ''
        if (warning.hidden !== !hint) warning.hidden = !hint
        if (state.ward && state.time < hushUntil) {
          const zh = settings.zh
          text(warning, techniqueName.hushveil[+zh] + ' −' + hushveil.refund + (zh ? ' 秒' : ' s'))
        } else text(warning, hint ? t(hint) + timer : '')
        warning.classList.toggle('warning', warnings.has(hint))
      }
    }
    for (const [id, el] of controls) {
      const remaining = state.cooldown[id]
      // Give touch buttons the same early-press window as the keyboard.
      const disabled = remaining > (id === 'roll' ? 0 : spellLead)
      if (el.disabled !== disabled) el.disabled = disabled
      if (disabled) el.style.setProperty('--cool', (360 * remaining) / delays[id] + 'deg')
    }
  }
  function clear() {
    hushUntil = 0
    xp.clear()
    art.clear()
    crest.clear()
    state.reset()
    text(count, String(state.hp))
    fill.style.transform = 'scaleX(1)'
    player.reset()
    casting.cancel()
    strike.hidden = descent.hidden = foe.hidden = true
    life.classList.remove('critical')
    hud.classList.remove(
      'aiming',
      'hit',
      'targeting',
      'fighting',
      'protected',
      'moonveil',
      'rolling',
    )
  }
  clear()
  return {
    state,
    vitals,
    clear,
    update,
    watch(dt, eye) {
      // The encounter clock, projectiles and combat inputs stay paused in the hide.
      art.update(dt, state, eye)
    },
    attack: casting.attack,
    cancelFire() {
      casting.cancel()
    },
  }
}
