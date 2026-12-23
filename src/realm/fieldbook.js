import { prompts, steps } from './lessons.js'
import { get, icon, selectRow } from './folio-art.js'
import { bestiary } from './bestiary.js'
import { honors } from './honors.js'
import { achievementCount } from './achievements.js'

const chapters = [
  ['guide', 'guide', 'Field guide', '探索指南', 'P'],
  ['spells', 'book', 'Spells', '魔法書', 'G'],
  ['bestiary', 'bestiary', 'Bestiary', '怪獸圖鑑', 'I'],
  ['awards', 'awards', 'Awards', '成就', 'U'],
]
export const folioModes = ['paused', ...chapters.map((c) => c[1])]
const desktop = [
  [
    ['W A S D', 'Move', '移動'],
    ['Shift', 'Sprint', '奔跑'],
    ['Mouse / ↔|滑鼠或方向鍵', 'Look around', '轉動視角'],
    ['V', 'Cycle camera', '切換視角'],
    ['F', 'Fly or land', '起飛／降落'],
    ['Space|空白鍵', 'Jump or rise', '跳躍／上升'],
    ['Ctrl', 'Descend', '下降'],
    ['E', 'Interact', '互動'],
  ],
  [
    ['LMB|左鍵', 'Fire wand', '魔杖攻擊'],
    ['RMB|右鍵', 'Aim', '瞄準'],
    ['Ctrl / C', 'Roll', '翻滾閃避'],
    ['Tab', 'Swap spell set', '切換技能組'],
    ['1 2 3', 'Cast a spell', '施放法術'],
    ['L', 'Ready lasso', '拿出套索'],
    ['Q', 'Shield', '護盾'],
    ['Z / X', 'Heal / boost', '回血／增攻'],
  ],
  [
    ['M', 'Atlas', '地圖'],
    ['B', 'Backpack', '背包'],
    ['G', 'Spellbook', '魔法書'],
    ['J', 'Spirit trails', '追蹤星伴'],
    ['I', 'Bestiary', '怪獸圖鑑'],
    ['U', 'Achievements', '成就獎勵'],
    ['T', 'Change sky', '切換天色'],
    ['N', 'Skip lesson', '略過步驟'],
    ['K', 'Photo mode', '拍照模式'],
    ['H', 'Toggle HUD', '顯示／隱藏介面'],
    ['Esc / P', 'Pause', '暫停'],
  ],
]
const touchIcons = [
  ['stick', 'sprint', 'swipe', 'switch', 'fly', 'up', 'down', 'spell'],
  ['attack', 'sight', 'roll', 'kit', 'pulse', 'ward', 'lasso', 'openBag'],
  ['openMap', 'openBag', 'openBook', 'companion', 'time', 'pauseGame'],
]
function gesture(id) {
  const symbol = get(id)?.querySelector('svg')
  if (!symbol) return icon(id)
  const copy = symbol.cloneNode(true)
  if (!copy.hasAttribute('viewBox')) copy.setAttribute('viewBox', '0 0 24 24')
  copy.setAttribute('aria-hidden', 'true')
  if (id === 'down') copy.style.transform = 'rotate(180deg)'
  return copy.outerHTML
}
const touch = [
  [
    ['Stick|搖桿', 'Move', '移動'],
    ['Full tilt|推到底', 'Sprint', '奔跑'],
    ['Swipe|滑動', 'Look around', '轉動視角'],
    ['Eye|眼睛', 'Cycle camera', '切換視角'],
    ['Broom|掃帚', 'Fly or land', '起飛／降落'],
    ['Up|上箭頭', 'Jump or rise', '跳躍／上升'],
    ['Down|下箭頭', 'Descend', '下降'],
    ['Star|星芒', 'Interact', '互動'],
  ],
  [
    ['Wand|魔杖', 'Hold to fire', '長按連射'],
    ['Sight|準星', 'Hold to aim', '按住瞄準'],
    ['»', 'Dodge', '翻滾閃避'],
    ['⇄', 'Swap spell set', '切換技能組'],
    ['Rune|符文', 'Cast a spell', '施放法術'],
    ['Shield|護盾', 'Block an attack', '抵擋攻擊'],
    ['Loop|繩圈', 'Ready lasso', '拿出套索'],
    ['Bag|背包', 'Drink potions', '使用藥水'],
  ],
  [
    ['Map|地圖', 'Choose a destination', '選擇目的地'],
    ['Bag|背包', 'Gear and forge', '裝備與強化'],
    ['Book|書本', 'Spells and rewards', '魔法書與獎勵'],
    ['Tracks|爪印', 'Track spirits', '追蹤星伴'],
    ['Moon|月亮', 'Change sky', '切換天色'],
    ['Pause|暫停', 'Guide and saves', '指南與存檔'],
  ],
]
export function fieldbook(settings, actions) {
  const panel = get('panel')
  const book = bestiary(settings, actions)
  const medals = honors(settings, actions)
  let section = 0
  const tr = (en, zh) => (settings.zh ? zh : en)
  function sync() {
    const available = achievementCount(settings)
    for (const id of ['pauseGame', 'awardsTab']) get(id).classList.toggle('awaiting', available > 0)
    get('awardsTab').setAttribute(
      'aria-label',
      tr('Achievements', '成就') +
        (available
          ? tr(', ' + available + ' rewards ready', '，可領取 ' + available + ' 項獎勵')
          : ''),
    )
  }
  function localize() {
    for (const [tab, id, en, zh, key] of chapters) {
      const button = get(tab + 'Tab')
      button.innerHTML = icon(id) + '<span>' + tr(en, zh) + '</span>'
      button.title = tr(en, zh) + ' · ' + key
      button.onclick = actions[id]
    }
    sync()
  }
  function manual(isTouch) {
    const stage = prompts[steps[settings.lesson]]
    get('guideChapter').textContent = stage
      ? tr('First steps', '新手導引') + '   ' + (settings.lesson + 1) + ' / ' + steps.length
      : tr('The Astral Vale', '星穹秘境')
    get('guideStep').textContent = stage
      ? stage[Number(settings.zh)]
      : tr('Explore the Vale', '自由探索')
    get('guideDetail').textContent = stage
      ? stage[(isTouch ? 4 : 2) + Number(settings.zh)]
      : tr('Visit a waypoint to unlock fast travel.', '抵達地標，解鎖快速傳送。')
    function page(i) {
      section = i
      const rows = (isTouch ? touch : desktop)[i]
      get('instructions').innerHTML = rows
        .map(([label, en, zh], i) => {
          const [a, b] = label.split('|')
          const name = settings.zh && b ? b : a
          const key = ['W A S D', '1 2 3'].includes(name)
            ? name.split(' ').join('</kbd><kbd>')
            : name
          const glyph = isTouch ? gesture(touchIcons[section][i]) : ''
          return (
            '<div><span>' + glyph + tr(en, zh) + '</span><span><kbd>' + key + '</kbd></span></div>'
          )
        })
        .join('')
      get('instructions').scrollTop = 0
    }
    selectRow(
      get('controlIndex'),
      [tr('Movement', '移動與飛行'), tr('Combat', '戰鬥與捕捉'), tr('Journey', '旅程與選單')],
      section,
      page,
    )
    page(section)
  }
  function show(mode) {
    book.close()
    const open = folioModes.includes(mode)
    panel.classList.toggle('folio', open)
    get('folioNav').hidden = !open
    for (const id of ['bestiary', 'awards']) get(id).hidden = mode !== id
    if (!open) {
      panel.removeAttribute('aria-label')
      return
    }
    const current = mode === 'paused' ? 'guide' : mode
    for (const [tab, id, en, zh] of chapters) {
      get(tab + 'Tab').setAttribute('aria-pressed', String(id === current))
      if (id === current) panel.setAttribute('aria-label', tr(en, zh))
    }
    if (mode === 'bestiary') book.open()
    if (mode === 'awards') medals.open()
    for (const section of ['manual', 'grimoire', 'bestiary', 'awards']) get(section).scrollTop = 0
    panel.scrollTop = 0
  }
  return {
    sync,
    localize,
    show,
    manual,
    reset() {
      section = 0
    },
  }
}
