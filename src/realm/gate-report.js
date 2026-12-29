import { plates } from './bestiary.js'
import { regions } from './progression.js'
import { chests, items, locked } from './treasure.js'
import { rarityColor, rarityName } from './rarity.js'
import { sigils } from './place-sigils.js'

// Study the actual bestiary entries. Viewing them never marks an encounter.
// The vault link is a map selection, so it cannot grant gear or travel access.
const reports = new Map(regions.map(gate => [gate, {
  boss: plates.find(v => v.tag === 'boss:' + gate.id),
  warden: plates.find(v => v.tag === 'warden:' + gate.id),
  vault: chests.find(c => c.gate === gate.id),
}]))
export function readGate(s, gate, boss = true) {
  const data = reports.get(gate)
  if (!data) return
  const { vault } = data
  const entry = boss ? data.boss : data.warden
  const i = Number(!!s.zh)
  const reward = vault.gear ? items[vault.gear][i] : vault.shard +
    (i ? ' 星砂 · ' : ' shards · ') + vault.core + (i ? ' 晶核' : ' core' + (vault.core === 1 ? '' : 's'))
  return {
    entry, vault, name: entry.name(s.zh), attack: entry.notes[i], hint: entry.notes[i + 2],
    reward, status: locked(vault, s) ? 'sealed' : s.opened.has(vault.id) ? 'taken' : 'ready',
  }
}

export function gateReport(s, showVault) {
  const el = id => document.getElementById(id)
  const tr = (en, zh) => s.zh ? zh : en
  const panel = el('gateReport'), loot = el('gateVault')
  const toggles = [el('gateWarden'), el('gateBoss')]
  let selected, boss = true
  toggles.forEach((button, i) => {
    button.onclick = () => {
      boss = i === 1
      if (selected) draw(selected)
    }
  })
  function draw(gate) {
    const sheet = readGate(s, gate, boss)
    panel.hidden = !sheet
    selected = sheet ? gate : null
    if (!sheet) return
    const { entry, name, attack, hint, vault, reward, status } = sheet
    panel.style.setProperty('--enemy', entry.color)
    panel.style.setProperty('--prize', rarityColor(vault.tier))
    toggles[0].textContent = tr('Warden','守衛')
    toggles[1].textContent = tr('Boss','首領')
    toggles.forEach((button, i) => button.setAttribute('aria-pressed', String(i === +boss)))
    el('gateCrest').setAttribute('d', sigils[gate.id])
    el('gatePortrait').src = entry.img
    el('gateCreature').textContent = name
    el('gateHealth').textContent = entry.hp + ' HP'
    el('gateSkill').textContent = attack
    el('gateAdvice').textContent = hint
    el('gateReward').textContent = reward
    el('gateRarity').textContent = rarityName(vault.tier, s.zh)
    el('gateStatus').textContent = status === 'sealed' ? tr('Defeat boss','擊敗首領解鎖')
      : status === 'taken' ? tr('Claimed','已領取') : tr('Find chest','尋找寶箱')
    loot.disabled = status !== 'ready'
    loot.onclick = () => {
      if (!locked(vault, s) && !s.opened.has(vault.id) && selected === gate) showVault(vault)
    }
  }
  return draw
}
