import { huntArt } from './hunt-art.js'
import { beastName, crestName, material, xpText } from './hunts.js'
import { itemArt } from './item-art.js'
import { markGear } from './rarity.js'
import { bonuses } from './treasure.js'
import {
  crests,
  enhance,
  forge,
  luckLimit,
  maxForge,
  meter,
  odds,
  price,
  regions,
  setCrest,
  stats,
} from './progression.js'

const $ = (id) => document.getElementById(id)
const attributes = {
  attack: ['Damage', '傷害'],
  defense: ['Protection', '減傷'],
  flight: ['Flight', '飛行'],
}
const slots = { wand: ['Wand', '魔杖'], armor: ['Armor', '護甲'], broom: ['Broom', '掃帚'] }
export function workshop(settings, battle, { save, locate, cue }) {
  const { progress: s, gear } = settings
  const tr = (en, zh) => (settings.zh ? zh : en)
  const gem = (id, n, full) => material(id, n, settings.zh, full)
  const bonus = ([key, n]) => tr(...attributes[key]) + ' +' + n + '%'
  const smith = $('workshop')
  let selected
  function totals() {
    const all = stats(settings)
    if (battle.power > 0) all.attack += bonuses.elixir
    $('stats').textContent = Object.entries(all).map(bonus).join(' · ')
  }
  function record() {
    const ok = save()
    cue('star', 3)
    totals()
    if (!ok) $('stats').textContent = tr('Saved for this session only', '進度僅保留到本次遊戲結束')
  }
  function drawUpgrades() {
    $('materials').innerHTML =
      '<b>' +
      tr('Upgrades', '裝備強化') +
      '</b>' +
      gem('shard', s.shard, true) +
      gem('core', s.core, true)
    for (const [slot, { step, stat }] of Object.entries(forge)) {
      const n = s.ranks[slot],
        cost = price(n)
      const action = $('enhance-' + slot)
      if (!gear[slot]) {
        action.disabled = true
        action.innerHTML =
          itemArt('reed') + '<b>' + tr('Open the bridge chest', '開啟長橋寶箱') + '</b>'
        continue
      }
      const tier = markGear(action, gear[slot], settings.zh)
      const fee = cost ? gem('shard', cost.shard) + (cost.core ? gem('core', cost.core) : '') : ''
      const label = tr(...slots[slot])
      const effect = bonus([stat, (cost ? n + 1 : n) * step])
      action.disabled = !cost || cost.core > s.core || cost.shard > s.shard
      action.innerHTML =
        itemArt(gear[slot]) +
        '<span class="grade">' +
        tier +
        '</span>' +
        '<b>' +
        label +
        ' +' +
        n +
        '</b><small>' +
        (cost ? '→ ' : '') +
        effect +
        '</small><span class="fee">' +
        (cost
          ? '<span class="forgeVerb">' + tr('Forge', '強化') + '</span>' + fee
          : 'MAX +' + maxForge) +
        '</span>'
      action.setAttribute(
        'aria-label',
        tier +
          ' · ' +
          label +
          ' +' +
          n +
          ' · ' +
          effect +
          ' · ' +
          (cost
            ? tr(
                'Upgrade with ' + cost.shard + ' shards and ' + cost.core + ' cores',
                '強化需要星砂 ' + cost.shard + '、晶核 ' + cost.core,
              )
            : 'MAX'),
      )
    }
  }
  function describe() {
    const zh = settings.zh
    const { id } = selected
    const got = s.owned.includes(id)
    const active = s.crest === id
    const left = luckLimit - s.misses[id]
    for (const b of $('crests').children) {
      b.setAttribute('aria-pressed', String(b.dataset.key === id))
      b.classList.toggle('worn', b.dataset.key === s.crest)
    }
    const info = $('crestInfo')
    info.querySelector('strong').textContent =
      markGear(info, id, zh) + ' · ' + crestName(selected, zh)
    info.querySelector('span').textContent = Object.entries(crests[id]).map(bonus).join(' · ')
    info.querySelector('small').textContent = got
      ? tr('Duplicate crests yield a core.', '重複取得時轉為一枚晶核。')
      : tr(
          `Mob ${odds.crest}% · Boss ${odds.bossCrest}% · Guaranteed in ${left} boss ${left === 1 ? 'kill' : 'kills'}`,
          `小怪 ${odds.crest}% · 首領 ${odds.bossCrest}% · 再擊敗首領 ${left} 次保底`,
        )
    const action = $('crestAction')
    action.classList.toggle('locate', !got)
    const label = action.querySelector('span')
    label.textContent = got
      ? active
        ? tr('Unequip', '卸下')
        : tr('Equip', '裝備')
      : tr('Hunt', '挑戰')
    action.title = got ? label.textContent : beastName(selected, true, zh)
    action.onclick = () => {
      if (!got) return locate(selected)
      if (setCrest(s, active ? null : id)) {
        record()
        describe()
      }
    }
  }
  function drawCrests() {
    const zh = settings.zh
    $('crestTitle').textContent =
      tr('Regional crests', '區域徽飾') + ' · ' + s.owned.length + ' / ' + regions.length
    $('crests').replaceChildren(
      ...regions.map((g) => {
        const b = document.createElement('button')
        b.dataset.key = g.id
        b.title = crestName(g, zh) + ' · ' + markGear(b, g.id, zh)
        b.style.setProperty('--accent', '#' + g.hue.toString(16).padStart(6, '0'))
        const own = s.owned.includes(g.id)
        b.innerHTML = huntArt(g.id) + '<span>' + (zh ? g.zh : g.en) + '</span>'
        b.classList.toggle('missing', !own)
        b.setAttribute('aria-label', b.title + (own ? '' : tr(' · Locked', ' · 未取得')))
        b.onclick = () => {
          selected = g
          describe()
        }
        return b
      }),
    )
    describe()
  }
  function page(open) {
    $('gearTab').setAttribute('aria-pressed', String(!open))
    $('forgeTab').setAttribute('aria-pressed', String(open))
    $('locker').hidden = $('vials').hidden = open
    smith.hidden = !open
    if (!open) return
    drawUpgrades()
    drawCrests()
  }
  $('gearTab').onclick = () => page(false)
  $('forgeTab').onclick = () => page(true)
  for (const slot of Object.keys(forge)) {
    const b = document.createElement('button')
    b.id = 'enhance-' + slot
    b.onclick = () => {
      if (enhance(s, slot)) {
        record()
        drawUpgrades()
      }
    }
    $('upgrades').append(b)
  }
  function reset(open = false) {
    const m = meter(s.xp)
    $('journeyLevel').innerHTML =
      '<strong>Lv. ' + m.level + '</strong><span><i></i></span>' + xpText(m)
    $('journeyLevel').querySelector('i').style.transform =
      'scaleX(' + (m.needed ? m.earned / m.needed : 1) + ')'
    selected =
      regions.find((g) => g.id === (s.crest || s.owned.at(-1))) || battle.active || regions[0]
    page(open)
  }
  return { reset, totals }
}
