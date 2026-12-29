import { spiritTier } from './snare.js'
import { rarityName, rarityColor } from './rarity.js'
import { crests } from './crests.js'
import { dens, denFor } from './encounters.js'
import { range } from './journey.js'
import { colorFor, secret, titleFor, trailPoint, trialInfo, travelSite } from './trails.js'
import { paintSpiritMap } from './atlas.js'

const hex = (n) => '#' + n.toString(16).padStart(6, '0')

export function spiritAtlas(s, p, { select, track, visit, travel }) {
  const $ = (id) => document.getElementById(id)
  const text = (en, zh) => (s.zh ? zh : en)
  const label = (d) => (s.zh ? d.zh : d.en)
  const sheet = $('spiritSheet')
  const buttons = dens.map((d, i) => {
    const el = document.createElement('button')
    el.type = 'button'
    el.innerHTML =
      '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="' + crests[i] + '"/></svg><i></i>'
    el.onclick = () => select(d)
    $('trailIndex').append(el)
    return el
  })
  function initial() {
    return (
      denFor(s.trail) ||
      dens.find((d) => s.tasks[d.id]) ||
      dens.find((d) => !s.friends.has(d.id)) ||
      denFor(s.roster.selected) ||
      dens[0]
    )
  }
  function draw(den) {
    const entries = dens.map((d, i) => {
      const current = d === den,
        hidden = secret(s, d),
        tint = hex(colorFor(s, d)),
        title = titleFor(s, d)
      const el = buttons[i],
        owned = s.friends.has(d.id)
      el.title = title
      el.setAttribute('aria-label', title + ' · ' + trialInfo(s, d).status)
      el.setAttribute('aria-pressed', String(current))
      el.style.setProperty('--spirit', tint)
      el.classList.toggle('owned', owned)
      el.classList.toggle('pinned', s.trail === d.id)
      return {
        site: d,
        point: trailPoint(s, d) || d,
        hidden,
        tint,
        owned,
        selected: current,
        label: hidden ? ['I', 'II', 'III', 'IV'][i - 4] : title,
        glyph: crests[i],
      }
    })
    const item = entries[dens.indexOf(den)]
    const { status, goal, hint, stage } = trialInfo(s, den)
    const landmark = travelSite(s, den)
    const pinned = s.trail === den.id
    sheet.style.setProperty('--accent', item.tint)
    $('trailRegion').textContent = label(den.area)
    $('trailDistance').textContent = item.owned
      ? text('Collected', '已收服')
      : Math.round(range(p, item.point)) + ' m'
    $('trailName').textContent = titleFor(s, den)
    const tier = spiritTier(den.id)
    $('trailStatus').textContent = rarityName(tier, s.zh) + ' · ' + status
    $('trailStatus').style.color = rarityColor(tier)
    $('trailGoal').textContent = goal
    $('trailHint').textContent = hint
    $('trailProgress').hidden = !s.tasks[den.id]
    $('trailProgress').replaceChildren(
      ...den.steps.map((_, i) => {
        const line = document.createElement('i')
        if (i < stage) line.className = 'done'
        return line
      }),
    )
    $('trailTrack').textContent = item.owned
      ? text('View companion', '查看星伴')
      : pinned
        ? text('Stop tracking', '取消追蹤')
        : s.tasks[den.id]
          ? text('Resume trial', '追蹤試煉')
          : item.hidden
            ? text('Track area', '追蹤區域')
            : text('Track spirit', '追蹤星伴')
    $('trailTrack').onclick = () => (item.owned ? visit(den) : track(pinned ? null : den))
    $('trailWarp').hidden =
      item.owned ||
      !landmark ||
      range(p, landmark) < 30 ||
      range(p, item.point) < range(landmark, item.point) + 10
    $('trailWarp').textContent = text('Travel nearby', '傳送到附近')
    $('trailWarp').title = landmark ? label(landmark) : ''
    $('trailWarp').onclick = () => {
      if (!$('trailWarp').hidden) travel(den, landmark)
    }
    return paintSpiritMap($('chart'), p, entries)
  }
  return { draw, initial }
}
