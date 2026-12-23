import { bed } from './court-decor.js'
import { courtNear } from './court.js'
import { courtResidents } from './court-people.js'
const $ = (id) => document.getElementById(id)
function put(id, text) {
  const el = $(id)
  if (el.textContent !== text) el.textContent = text
}
export function courtUI(p, settings, actions) {
  const tr = (en, zh) => (settings.zh ? zh : en)
  const name = (s) => tr(s.en, s.zh)
  const guide = courtResidents.find((r) => r.id === 'guide')
  function prompt() {
    const spot = courtNear(p)
    const near =
      spot ||
      (p.x > 3 && p.z > 10 ? bed : null) ||
      (!settings.opened.has('landing') && p.z > 1 && Math.abs(p.x) < 9 ? guide : null)
    const mark =
      near ??
      (p.x < -10
        ? courtResidents.find((e) => e.id === 'healer')
        : p.x > 10
          ? courtResidents.find((e) => e.id === 'archivist')
          : null)
    const activate = $('activate')
    const interactive = spot && spot.id !== 'door'
    if (activate.hidden === !!interactive) activate.hidden = !interactive
    if (interactive)
      put(
        'actionName',
        spot.id === 'bed'
          ? tr('Sleep until dawn', '一覺到天亮')
          : spot.id === 'orrery'
            ? tr('Turn the orrery', '轉動星儀')
            : tr('Talk to ', '交談 · ') + name(spot),
      )
    put('goal', tr('Starclock Hall', '星鐘大殿'))
    const sign = spot
      ? {
          guide: tr('Keeper of the keys', '引路人'),
          door: tr('Walk through to the courtyard', '穿過南門前往前庭'),
          bed: tr('Moonlit bed · Restore health', '月光臥榻 · 恢復生命'),
          healer: tr('Apothecary', '藥劑師'),
          archivist: tr('Keeper of echoes', '典藏師'),
          orrery: tr('Celestial mechanism', '星軌機關'),
        }[spot.id]
      : mark
        ? (mark === guide ? tr('Meet Lyra', '前往找黎菈') : name(mark)) +
          '  ·  ' +
          Math.ceil(Math.hypot(mark.x - p.x, mark.z - p.z)) +
          ' m'
        : tr('South doors · Courtyard', '南門 · 前庭')
    put('chimeHint', sign)
    const target = mark || { x: 0, z: 16.45 }
    const turn = Math.atan2(target.x - p.x, p.z - target.z) - p.yaw
    const rel = Math.atan2(Math.sin(turn), Math.cos(turn))
    const needle = $('needle')
    needle.hidden = !!spot
    if (!spot) {
      needle.style.left = 50 + Math.max(-46, Math.min(46, rel * 31.83)) + '%'
      put('needle', Math.abs(rel) < 1.45 ? '◆' : rel < 0 ? '◀' : '▶')
    }
  }
  function interact() {
    const spot = courtNear(p)
    if (!spot) return
    if (spot.id === 'door') return
    const { night } = settings
    const line = {
      bed: [
        tr('Guest quarters', '南翼客房'),
        tr(
          'Rest here until 06:00. You’ll wake with full health and stamina.',
          '在此休息至清晨 06:00，醒來時生命與體力將完全恢復。',
        ),
        tr('Sleep until dawn', '一覺到天亮'),
        actions.sleep,
      ],
      guide: [
        tr('Keeper of the keys', '引路人'),
        tr(
          'The south gate opens onto the court. Your first broom is in the chest at Mirrorlake Bridge. Shall I open the passage?',
          '南門通往前庭。你的第一把掃帚還在湖光長橋的寶箱裡，要我替你開啟通道嗎？',
        ),
        tr('Travel to Mirrorlake', '前往湖光長橋'),
        actions.bridge,
      ],
      healer: [
        tr('Apothecary', '藥劑師'),
        tr(
          'This spring will mend your wounds. For the road, look for the red canopy at Lamplight.',
          '泉水能治好你的傷。若想帶些藥水上路，去暮燈市集找紅色棚頂的攤位。',
        ),
        tr('Drink from the spring', '飲用泉水'),
        actions.heal,
      ],
      archivist: [
        tr('Keeper of echoes', '典藏師'),
        tr(
          'Listen for the breath before a strike. I keep the voices of every creature in these pages.',
          '聽見那聲吸氣了嗎？那是出招前的徵兆。我把牠們的聲音都留在這本圖鑑裡了。',
        ),
        tr('Listen in the bestiary', '翻開圖鑑試聽'),
        actions.listen,
      ],
      orrery: [
        tr('Celestial mechanism', '星軌機關'),
        tr(
          'One turn of the brass ring draws the sky from daylight to starlight and back again.',
          '轉動黃銅星環，讓整座山谷在曙光與星夜之間交替。',
        ),
        night ? tr('Call the dawn', '迎來晨光') : tr('Call the stars', '召喚星夜'),
        actions.sky,
      ],
    }[spot.id]
    if (spot.id === 'guide' && settings.opened.has('landing'))
      line[1] = tr(
        'The markets lie south beyond the bridge. I can take you to the bridge or you can leave by the south doors.',
        '過了長橋往南便是市集。我可以送你回橋上，或是你也能循南門走到前庭。',
      )
    put('courtRole', line[0])
    put('speakerName', name(spot))
    put('words', line[1])
    put('accept', line[2])
    $('accept').onclick = line[3]
    actions.talk()
  }
  return { interact, prompt }
}
