import { battleSpells, spellPower } from './combat.js'
import { techniqueNote } from './bell-techniques.js'
import { attunedBlink, echoes, spellbook } from './journey.js'
import { get, icon as folioIcon } from './folio-art.js'
import { emblem, haze } from './spell-emblems.js'

const lunar = { frost: 'brand', arc: 'eclipse', pulse: 'moonwake', ward: 'veil' }
const notes = {
  blink: [
    'Collect all six chimes to shorten the cooldown to ' + attunedBlink + ' s.',
    '集齊六枚星鈴後，瞬移的冷卻時間縮短至 ' + attunedBlink + ' 秒。',
  ],
  bloom: [
    'Cast mid-sprint for an extra burst. It works on a broom, too.',
    '奔跑時再施法，讓腳步更輕快。騎著掃帚也能加速。',
  ],
  nova: [
    'Stand between the bridge banners, cast, then touch the blue spark.',
    '長橋雙旗之間有一點藍色星火。在那裡施法，聽見鈴聲就靠近藍光。',
  ],
  frost: [
    'Freeze a Jade scarab mid-charge to break its guard.',
    '趁翡翠鍬甲衝撞時將牠冰凍，就能中斷攻勢，讓甲殼鬆開。',
  ],
  arc: [
    'Lightning can jump 19 m at a time. Keep walls out of its path.',
    '閃電每次最多跳躍 19 公尺，選擇彼此之間沒有遮蔽物的敵人。',
  ],
  pulse: [
    'Freeze a foe first. The blast leaves the ice intact.',
    '先凍結敵人再引爆。日耀震波會保留冰封效果。',
  ],
  moonwake: [
    'Brand a foe, release the tide, then trigger Eclipse.',
    '先打上月印，施放月潮後，再用月蝕引爆。',
  ],
  ward: [
    'Wait until the shot is about to land. Keep a clear line back to its caster.',
    '看準魔彈即將命中的瞬間再開盾。反擊的路徑上不能有遮蔽物。',
  ],
  brand: [
    'Cast Moonbrand on a new foe to move the mark.',
    '同一時間只能保留一個月印。再次施放會將印記轉移到新目標。',
  ],
  eclipse: [
    'Mark a foe in the middle of a pack. Aim for that same foe again.',
    '先標記獸群中央的目標，在月牙消失前瞄準同一隻敵人，讓月蝕波及兩側。',
  ],
  veil: [
    'Shield when wounded to heal on the first hit.',
    '月幕將來襲的力量轉化為治療。受傷後再開盾，讓第一擊補回血量。',
  ],
}

const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
const quill = icon('M3 21 15 9M6 18l1-7 6-6q3-3 8-2 1 4-2 8h-4l2 2-5 4Z')
const clock = icon(
  'M6 3h12M6 21h12M7 3v3q0 3 5 6-5 3-5 6v3M17 3v3q0 3-5 6 5 3 5 6v3M9 7h6M9 18l3-2 3 2',
)
const companion = folioIcon('companion')
const bell = icon('M4 17c5-5-1-12 8-13 9 1 3 8 8 13H4Zm6 3q2 3 4 0M12 2v2M4 4 2 8m18-4 2 4')

function leaf(key, index, settings, t, touch) {
  const kind = (settings.gear.wand === 'moon' && lunar[key]) || key
  const attuned = key === 'blink' && settings.chimes.size === echoes.length
  const cooldown = attuned ? attunedBlink : (spellbook[key] ?? battleSpells[key])
  const zh = settings.zh
  const name = t(key)
  const note = techniqueNote(settings, key, spellPower.pulseRadius)
  const button = document.createElement('button')
  button.className = 'spell-leaf'
  button.style.setProperty('--spell-haze', haze(kind))
  button.type = 'button'
  button.dataset.spell = kind
  button.setAttribute('aria-pressed', 'false')
  const time = cooldown + (zh ? ' 秒' : ' s')
  const delay = (zh ? '冷卻 ' : 'Cooldown ') + time
  const label = note?.name ?? (zh ? '施法筆記' : 'Field notes')
  button.setAttribute('aria-label', [name, delay, label].join(' · '))
  button.setAttribute('aria-describedby', 'spell-copy-' + key)
  // Keep both faces in one grid cell so the row keeps its height on a flip.
  button.innerHTML = `
    ${touch ? '' : `<kbd>${key === 'ward' ? 'Q' : index + 1}</kbd>`}
    <span class="spell-delay" title="${delay}">${clock}${time}</span>
    <span class="spell-plate">${emblem(kind)}</span>
    <strong>${name}</strong>
    <span class="spell-copy" id="spell-copy-${key}" aria-live="polite">
      <span>${t(key + 'Info')}</span>
      <span>${note ? `<b>${note.name}</b> ${note.text}` : notes[kind][+zh]}</span>
    </span>
    <span class="spell-flip">${note ? bell : quill}<span></span></span>`
  const flip = button.querySelector('.spell-flip span')
  if (note) button.classList.add('spell-inscribed')
  flip.textContent = label
  button.onclick = () => {
    const turn = button.getAttribute('aria-pressed') !== 'true'
    button.setAttribute('aria-pressed', String(turn))
    flip.textContent = turn ? (zh ? '法術效果' : 'Spell effect') : label
  }
  return button
}

export function spellPages(spells, settings, t, touch) {
  const companionButton = get('friendTab')
  if (!companionButton.querySelector('svg'))
    companionButton.insertAdjacentHTML('afterbegin', companion)
  get('spells').replaceChildren(...spells.map((key, i) => leaf(key, i, settings, t, touch)))
}
