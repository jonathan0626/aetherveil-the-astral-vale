import { workshop } from './forge.js'
import { itemArt } from './item-art.js'
import { markGear, rarityColor, rarityName } from './rarity.js'
import {
  bonuses,
  chests,
  items,
  slots,
  sourceOf,
  hasGear,
  locked,
  gateFor,
  drink,
  tonicDelay,
  tonicRecovery,
  equip,
} from './treasure.js'

const $ = (id) => document.getElementById(id)
export function satchel(settings, battle, { save, locate, cue, close }) {
  const smith = workshop(settings, battle, { save, locate, cue })
  const { gear, stock, opened } = settings
  const tr = (en, zh) => (settings.zh ? zh : en)
  const label = (id) => tr(...items[id])
  const potions = ['tonic', 'elixir']
  const text = {
    none: ['A cloak embroidered with the night sky.', '繡著夏夜星座的旅行斗篷。'],
    oak: ['Freeze, shatter with lightning, or parry.', '霜凍定身，閃電碎冰，護盾反擊。'],
    reed: ['Bound with reeds from Mirrorlake.', '以鏡湖畔的蘆葦紮成。'],
    vest: [`Incoming damage −${bonuses.vest}%`, `受到的傷害 −${bonuses.vest}%`],
    aegis: [`Incoming damage −${bonuses.armor}%`, `受到的傷害 −${bonuses.armor}%`],
    moon: [
      `+${bonuses.wand}% damage · Detonate marks or block to heal.`,
      `傷害 +${bonuses.wand}% · 月蝕引爆月印，月幕格擋回血。`,
    ],
    phoenix: [`Flight speed +${bonuses.broom}%`, `飛行速度 +${bonuses.broom}%`],
    tonic: [
      `Restore ${bonuses.tonic} HP · ${tonicRecovery}s in combat`,
      `回復 ${bonuses.tonic} 生命 · 戰鬥冷卻 ${tonicRecovery} 秒`,
    ],
    elixir: [
      `Damage +${bonuses.elixir}% · ${bonuses.duration}s`,
      `傷害 +${bonuses.elixir}% · ${bonuses.duration} 秒`,
    ],
  }
  let chosen = gear.armor,
    fade = 0
  const previous = {}
  const owned = (id) => hasGear(settings, id)
  const worn = (id) => Object.values(gear).includes(id)
  const key = (id) => (id === 'tonic' ? 'Z' : 'X')
  for (const id of potions) $(id).insertAdjacentHTML('afterbegin', itemArt(id))
  const countdown = (id, seconds) =>
    (id === 'tonic' ? tr('Cooldown', '冷卻中') : tr('Active', '生效中')) + ' · ' + seconds + 's'
  function sync(dt) {
    if (fade > 0 && (fade -= dt) <= 0) $('haul').hidden = true
    const timer = Math.ceil(battle.power)
    const recovery = Math.ceil(tonicDelay(battle))
    const full = battle.hp >= 100
    if (
      previous.tonic === stock.tonic &&
      previous.elixir === stock.elixir &&
      previous.timer === timer &&
      previous.recovery === recovery &&
      previous.full === full &&
      previous.zh === settings.zh
    )
      return
    Object.assign(previous, { ...stock, timer, recovery, full, zh: settings.zh })
    for (const id of potions) {
      const node = $(id)
      const seconds = id === 'elixir' ? timer : recovery
      const live = seconds > 0
      node.hidden = !stock[id] && !live
      node.disabled = live || !stock[id] || (id === 'tonic' && battle.hp >= 100)
      node.classList.toggle('powered', live)
      if (live)
        node.style.setProperty(
          '--remaining',
          seconds / (id === 'tonic' ? tonicRecovery : bonuses.duration),
        )
      else node.style.removeProperty('--remaining')
      node.querySelector('b').textContent = live ? seconds + 's' : stock[id]
      const info = id === 'tonic' && full ? tr('Full health', '生命值已滿') : tr(...text[id])
      node.title = label(id) + ' · ' + (live ? countdown(id, seconds) : info)
      node.setAttribute('aria-label', node.title + ' × ' + stock[id])
    }
  }
  function notify(art, title, detail, tier) {
    const el = $('haul')
    el.innerHTML = itemArt(art) + '<div><small></small><strong></strong><span></span></div>'
    el.style.setProperty('--rarity', tier ? rarityColor(tier) : 'var(--gold)')
    el.querySelector('small').textContent = tier ? rarityName(tier, settings.zh) : ''
    el.querySelector('strong').textContent = title
    el.querySelector('span').textContent = detail
    fade = 3.6
    el.hidden = false
  }
  function reward(c, ok) {
    if (c.gear) chosen = c.gear
    const parts = []
    if (c.broom) parts.push(label(c.broom) + tr(' unlocked · F to fly', ' 解鎖 · 騎乘掃帚'))
    if (c.gear && !c.gate) parts.push(tr(...text[c.gear]))
    if (c.shard) parts.push(tr('Shards', '星砂') + ' ×' + c.shard)
    if (c.core) parts.push(tr('Cores', '晶核') + ' ×' + c.core)
    for (const id of potions) {
      if (c[id]) parts.push(label(id) + ' ×' + c[id])
    }
    const title = c.gear
      ? label(c.gear) + (worn(c.gear) ? tr(' equipped', ' 已穿戴') : tr(' collected', ' 已收下'))
      : c.gate
        ? tr('Boss spoils', '首領戰利品')
        : tr('Supplies collected', '取得補給')
    notify(
      c.gear || 'chest',
      title,
      ok ? parts.join(' · ') : tr('Saved for this session only', '進度僅保留到本次遊戲結束'),
      c.tier,
    )
    sync(0)
  }
  function sip(id, fromBag = false) {
    if (!drink(settings, battle, id)) return
    const ok = save()
    if (fromBag) close()
    sync(0)
    cue('star', id === 'tonic' ? 2 : 4)
    notify(id, label(id), ok ? tr(...text[id]) : tr('Session only', '進度僅保留到本次遊戲結束'))
  }
  function inspect(id) {
    chosen = id
    const cache = sourceOf(id)
    const equipped = worn(id),
      available = owned(id)
    for (const el of $('rack').querySelectorAll('button')) {
      const k = el.dataset.item
      el.setAttribute('aria-pressed', String(k === id))
      el.classList.toggle('equipped', worn(k))
      el.classList.toggle('sealed', !owned(k))
      el.setAttribute(
        'aria-label',
        el.title +
          (worn(k)
            ? tr(' · equipped', ' · 已裝備')
            : !owned(k)
              ? tr(' · locked', ' · 未取得')
              : ''),
      )
    }
    $('specimen').innerHTML = itemArt(id)
    $('itemInfo').querySelector('small').textContent = markGear($('examine'), id, settings.zh)
    $('itemInfo').querySelector('h3').textContent = label(id)
    $('itemInfo').querySelector('p').textContent = tr(...text[id])
    const btn = $('wear')
    const g = cache && gateFor(cache)
    btn.textContent = !available
      ? cache.gate && locked(cache, settings)
        ? tr('Challenge · ' + g.en, '挑戰 · ' + g.zh)
        : tr('Track chest', '追蹤寶箱')
      : equipped
        ? tr('✓ Equipped', '✓ 已裝備')
        : tr('Equip', '裝備')
    btn.disabled = equipped
    btn.onclick = () => {
      if (!available) return locate(g && locked(cache, settings) ? g : cache)
      if (equip(settings, id)) {
        const ok = save()
        cue('choose')
        inspect(id)
        if (!ok)
          $('stats').textContent = tr('Saved for this session only', '進度僅保留到本次遊戲結束')
        $('rack')
          .querySelector('[data-item="' + id + '"]')
          .focus({ preventScroll: true })
      }
    }
    smith.totals()
  }
  function render(forge = false) {
    smith.reset(forge)
    $('bagCoins').textContent = '✦ ' + settings.progress.coins + tr(' gold', ' 金幣')
    const scan = $('findLoot')
    scan.innerHTML = itemArt('chest') + '<span>' + opened.size + ' / ' + chests.length + '</span>'
    scan.title = tr('Treasure map', '寶箱地圖')
    scan.setAttribute('aria-label', scan.title + ' ' + opened.size + ' / ' + chests.length)
    scan.onclick = () =>
      locate(
        chests.find((c) => !opened.has(c.id) && !locked(c, settings)) ||
          chests.find((c) => !opened.has(c.id)) ||
          chests[0],
      )
    const slotNames = {
      armor: tr('Armor', '護甲'),
      wand: tr('Wand', '魔杖'),
      broom: tr('Broom', '掃帚'),
    }
    $('rack').replaceChildren(
      ...Object.entries(slots).map(([slot, ids]) => {
        const el = document.createElement('div')
        el.innerHTML = '<span>' + slotNames[slot] + '</span>'
        for (const id of ids) {
          const b = document.createElement('button')
          b.dataset.item = id
          b.title = label(id) + ' · ' + markGear(b, id, settings.zh)
          b.innerHTML = itemArt(id)
          b.onclick = () => inspect(id)
          el.append(b)
        }
        return el
      }),
    )
    $('vials').replaceChildren(
      ...potions.map((id) => {
        const el = document.createElement('button')
        const seconds = Math.ceil(id === 'elixir' ? battle.power : tonicDelay(battle))
        const live = seconds > 0
        const full = id === 'tonic' && battle.hp >= 100
        const info = live
          ? countdown(id, seconds)
          : full
            ? tr('Full health', '生命值已滿')
            : tr(...text[id])
        el.innerHTML =
          itemArt(id) +
          '<span>' +
          label(id) +
          ' ×' +
          stock[id] +
          '<small>' +
          info +
          '</small></span><kbd>' +
          key(id) +
          '</kbd>'
        el.disabled = live || full || !stock[id]
        el.onclick = () => sip(id, true)
        return el
      }),
    )
    inspect(chosen)
  }
  return {
    render,
    reward,
    sip,
    sync,
    clear() {
      fade = 0
      $('haul').hidden = true
    },
  }
}
