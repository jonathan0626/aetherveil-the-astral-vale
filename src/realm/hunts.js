import { huntArt } from './hunt-art.js'
import { meter } from './progression.js'
import { markGear } from './rarity.js'

const names = {
  mirror: [
    ['Tide ray', '潮汐魟'],
    ['Tideweaver', '織潮者'],
  ],
  gale: [
    ['Shuttlewing', '梭羽隼'],
    ['The Stormweaver', '裂空織皇'],
  ],
  briar: [
    ['Grove stag', '林鹿靈'],
    ['Briar King', '荊冠鹿王'],
  ],
  ember: [
    ['Fire drake', '火龍'],
    ['Cindermaw', '燼牙'],
  ],
  frost: [
    ['Ice wolf', '冰狼'],
    ['Winterfang', '冬牙'],
  ],
  crown: [
    ['Winged eye', '翼眼'],
    ['Eclipse Regent', '蝕月君王'],
  ],
  storm: [
    ['Storm hawk', '雷鷹'],
    ['Voltwing', '雷翼'],
  ],
}
export const beastName = (gate, boss, zh) => names[gate.id][boss ? 1 : 0][zh ? 1 : 0]
export const crestName = (gate, zh) => beastName(gate, true, zh) + (zh ? '徽飾' : ' crest')
export const xpText = (m) => (m.needed ? m.earned + ' / ' + m.needed + ' XP' : 'MAX')
export function material(id, count, zh, withName = false) {
  const name = id === 'shard' ? (zh ? '星砂' : 'Shards') : zh ? '晶核' : 'Cores'
  return (
    '<span class="gem" title="' +
    name +
    '">' +
    huntArt(id) +
    (withName ? name + ' ' : '') +
    count +
    '</span>'
  )
}

// Consecutive kills (including chain lightning) share one banner.
// Only advance the timeout while gameplay is running.
export function experienceHud(settings) {
  const xp = document.getElementById('heroXP')
  const loot = document.getElementById('huntLoot')
  let remaining = 0,
    total
  function refresh() {
    const m = meter(settings.progress.xp)
    xp.querySelector('b').textContent = 'Lv.' + m.level
    xp.querySelector('i').style.transform = 'scaleX(' + (m.needed ? m.earned / m.needed : 1) + ')'
    xp.setAttribute('aria-label', 'Lv.' + m.level + ' · ' + xpText(m))
  }
  function collect(drop, saved) {
    const zh = settings.zh
    if (!remaining || total.id !== drop.id)
      total = { id: drop.id, xp: 0, shard: 0, core: 0, coins: 0 }
    for (const key of ['xp', 'shard', 'core', 'coins']) total[key] += drop[key]
    if (drop.bond) {
      const b = drop.bond
      total.bond = {
        ...b,
        xp: b.xp + (total.bond?.name === b.name ? total.bond.xp : 0),
        ready: b.ready || (total.bond?.name === b.name && total.bond.ready),
      }
    }
    total.crest ||= drop.crest
    total.levelUp ||= drop.levelUp
    refresh()
    const lines = []
    if (total.levelUp)
      lines.push('<strong>' + (zh ? '升級' : 'Level up') + ' · Lv.' + drop.level + '</strong>')
    if (total.coins) lines.push('<strong>+' + total.coins + (zh ? ' 金幣' : ' gold') + '</strong>')
    if (total.xp) lines.push('+' + total.xp + ' XP')
    for (const id of ['shard', 'core']) if (total[id]) lines.push(material(id, '+' + total[id], zh))
    if (total.crest) {
      const tier = markGear(loot, total.crest, zh)
      lines.push('<b>' + huntArt(total.crest) + tier + ' · ' + crestName(total, zh) + '</b>')
    }
    if (total.bond) {
      const b = total.bond
      lines.push(
        '<strong>' +
          b.name +
          ' Lv.' +
          b.level +
          ' +' +
          b.xp +
          (b.ready ? (zh ? ' · 可進化' : ' · Evolve') : '') +
          '</strong>',
      )
    }
    if (!saved) lines.push(zh ? '僅本次有效' : 'Session only')
    if (!lines.length) return
    loot.innerHTML = lines.join('')
    loot.hidden = false
    remaining = total.crest || total.levelUp ? 3 : 1.85
  }
  function tick(dt) {
    if (remaining > 0 && (remaining -= dt) <= 0) {
      remaining = 0
      loot.hidden = true
    }
  }
  function clear() {
    remaining = 0
    loot.hidden = true
    refresh()
  }
  return { collect, tick, clear }
}
