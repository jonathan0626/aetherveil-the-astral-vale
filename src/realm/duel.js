import { combat, delays } from './combat.js'
import { battleArt } from './battle-art.js'
import { chests } from './treasure.js'
const $ = (id) => document.getElementById(id)
function text(el, s) {
  if (el.textContent !== s) el.textContent = s
}
export function duels(engine, p, settings, player, audio, t, notice, save, defeat) {
  const art = battleArt(engine)
  const state = combat(engine.world, settings, signal, art.emit)
  const hud = $('hud'),
    life = $('life'),
    foe = $('foe')
  const fill = life.querySelector('i'),
    count = life.querySelector('b')
  const target = foe.querySelector('strong'),
    bar = foe.querySelector('i'),
    warning = foe.querySelector('span')
  const controls = ['frost', 'arc', 'ward', 'roll'].map((id) => [id, $(id)])
  function signal(kind, val) {
    if (['bolt', 'frost', 'arc', 'ward'].includes(kind)) player.fire(val)
    if (kind === 'engage') $('notice').classList.remove('visible')
    if (kind === 'victory') {
      const ok = save()
      const stocked = settings.opened.has(chests.find((c) => c.gate === val.id)?.id)
      notice(t('victory'), ok ? t(stocked ? 'supplies' : 'unsealed') : t('unavailable'))
    }
    if (kind === 'escape') notice(t('away'), ' ', 1.5)
    if (kind === 'defeat') defeat()
    audio.cue(kind === 'victory' ? 'finish' : kind)
  }
  function update(dt, input) {
    const aim = input.aiming()
    if (input.fireHeld()) state.cast('bolt', p, aim, input.touch)
    state.update(p, dt, aim, input.touch)
    art.update(dt, state, p)
    const active = !state.won && state.active
    const engaged = !!active
    hud.classList.toggle('aiming', aim)
    hud.classList.toggle('targeting', !!state.focus)
    hud.classList.toggle('hit', state.marked > 0)
    hud.classList.toggle('protected', !!state.ward)
    hud.classList.toggle('fighting', engaged)
    hud.classList.toggle('rolling', !!state.roll)
    if (state.hurt || hud.style.getPropertyValue('--hurt'))
      hud.style.setProperty('--hurt', state.hurt ? String(state.hurt * 1.8) : '')
    life.hidden = !engaged && state.hp >= 100
    foe.hidden = !engaged
    if (!life.hidden) {
      fill.style.transform = 'scaleX(' + state.hp / 100 + ')'
      text(count, String(Math.ceil(state.hp)))
    }
    if (engaged) {
      let n = 0,
        threat = false,
        first
      for (const e of state.enemies)
        if (e.alive && e.gate === state.active) {
          n++
          if (!first) first = e
          if (e.charge > 0.57) threat = true
        }
      const enemy = state.focus || first
      if (enemy) {
        const title = state.focus
          ? t(enemy.boss ? 'regent' : 'hostile')
          : settings.zh
            ? active.zh
            : active.en
        const side = Math.sin(Math.atan2(enemy.x - p.x, p.z - enemy.z) - p.yaw)
        const hintArrow = state.focus ? '' : side < 0 ? '◂ ' : '▸ '
        text(target, hintArrow + title + '  ·  ' + n + '/3')
        bar.style.transform = 'scaleX(' + enemy.hp / enemy.maxHp + ')'
        const danger = threat || state.orbs.some((o) => o.alive)
        const hint = state.grace
          ? 'protection'
          : state.ward
            ? 'guarding'
            : danger
              ? 'warn'
              : enemy.frozen
                ? 'chill'
                : 'alert'
        text(warning, t(hint))
        warning.classList.toggle('warning', hint === 'warn')
      }
    }
    for (const [id, el] of controls) {
      const remaining = state.cooldown[id]
      if (remaining > 0 || el.disabled) {
        el.disabled = !!remaining
        el.style.setProperty('--cool', (360 * remaining) / delays[id] + 'deg')
      }
    }
  }
  function clear() {
    art.clear()
    state.reset()
    text(count, String(state.hp))
    fill.style.transform = 'scaleX(1)'
    player.reset()
    life.hidden = foe.hidden = true
    hud.classList.remove('aiming', 'hit', 'targeting', 'fighting', 'protected', 'rolling')
  }
  clear()
  return { state, clear, update }
}
