import { talePanel } from './chronicle-ui.js'
import { bed } from './court-decor.js'
import { courtRoute } from './court-route.js'
import { hallPlate } from './hall-plates.js'
import { courtNear, door } from './court.js'
import { courtResidents } from './court-people.js'
import { placeMarker, relativeAngle } from './bearings.js'
const $ = (id) => document.getElementById(id)
function put(id, text) {
  const el = $(id)
  if (el.textContent !== text) el.textContent = text
}
export function courtUI(p, settings, actions) {
  const tr = (en, zh) => (settings.zh ? zh : en)
  const name = (s) => tr(s.en, s.zh)
  const guide = courtResidents.find((r) => r.id === 'guide')
  const directory = [
    [
      courtResidents.find((r) => r.id === 'orrery'),
      'Solar orrery',
      '日曜星儀',
      'Change day or night',
      '切換晝夜',
    ],
    [
      courtResidents.find((r) => r.id === 'healer'),
      'Healing spring',
      '療癒泉水',
      'Restore health',
      '恢復生命',
    ],
    [
      courtResidents.find((r) => r.id === 'archivist'),
      'Bestiary',
      '怪獸圖鑑',
      'Hear beast calls',
      '聆聽獸鳴',
    ],
    [bed, 'Guest bed', '月光臥榻', 'Rest until dawn', '休息到清晨'],
    [door, 'South doors', '南門出口', 'To the courtyard', '通往城堡前庭'],
  ]
  let destination, points, speaker, departed, directionLabel, routeX, routeZ
  const tale = talePanel(settings, actions)
  const routes = $('hallRoutes')
  const ask = $('askLyra')
  const paths = directory.map(([station]) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.route = station.id
    button.innerHTML = hallPlate(station.id) + '<span></span><small></small>'
    routes.append(button)
    button.onclick = () => {
      if (speaker !== guide || routes.hidden || $('greeting').hidden) return
      routes.hidden = true
      departed = speaker
      destination = station
      directionLabel = button.querySelector('span').textContent
      refresh()
      actions.lead()
    }
    return button
  })
  function guideTo(id) {
    const station = courtResidents.find((r) => r.id === id) || door
    departed = courtNear(p)
    destination = station
    directionLabel = name(station)
    refresh()
  }
  function refresh() {
    routeX = p.x
    routeZ = p.z
    points = courtRoute(p, destination)
    actions.trace(points)
  }
  function cancelRoute() {
    if (destination) actions.trace(null)
    destination = departed = points = null
  }
  function options(open) {
    routes.hidden = !open
    $('routeQuestion').hidden = !open
    $('words').hidden = $('accept').hidden = open
    if (speaker === guide) $('askTale').hidden = open
    ask.setAttribute('aria-expanded', String(open))
    ask.lastElementChild.textContent = open
      ? tr('Back', '返回對話')
      : tr('Ask for directions', '請黎菈指路')
  }
  ask.onclick = () => {
    if (speaker !== guide || $('greeting').hidden || $('hallOptions').hidden) return
    options(routes.hidden)
    $('panel').scrollTop = 0
    if (!routes.hidden) paths[0].focus({ preventScroll: true })
    else ask.focus({ preventScroll: true })
  }
  function close() {
    if (!speaker) return
    tale.close()
    speaker = null
    $('accept').onclick = null
    $('hallOptions').hidden = true
    options(false)
  }
  function prompt() {
    const spot = courtNear(p)
    if (departed !== spot) departed = null
    if (destination === spot) cancelRoute()
    if (destination && Math.hypot(p.x - routeX, p.z - routeZ) > 0.55) refresh()
    const near =
      spot ||
      (p.x > 3 && p.z > 10 ? bed : null) ||
      (!settings.opened.has('landing') && p.z > 1 && Math.abs(p.x) < 9 ? guide : null)
    const mark =
      (settings.departure === 'meet' && !spot ? guide : near) ??
      (p.x < -10
        ? courtResidents.find((e) => e.id === 'healer')
        : p.x > 10
          ? courtResidents.find((e) => e.id === 'archivist')
          : null)
    const activate = $('activate')
    const leaving = destination && (!spot || spot === departed)
    const shut = spot === door && settings.departure === 'doors'
    const waiting = spot === door && settings.departure === 'meet'
    const firstWalk = leaving && destination === door && settings.departure === 'doors'
    const interactive = !firstWalk && (leaving || waiting || shut || (spot && spot.id !== 'door'))
    if (activate.hidden === !!interactive) activate.hidden = !interactive
    if (interactive)
      put(
        'actionName',
        waiting
          ? tr('Face Lyra', '轉向黎菈')
          : shut
            ? tr('Open the south doors', '推開南門')
            : leaving
              ? tr('End guidance', '結束引路')
              : spot.id === 'bed'
                ? tr('Sleep until dawn', '一覺到天亮')
                : spot.id === 'orrery'
                  ? tr('Turn the orrery', '轉動星儀')
                  : tr('Talk to ', '交談 · ') + name(spot),
      )
    put(
      'goal',
      shut
        ? tr('South doors', '南門')
        : firstWalk
          ? tr('Follow the moth', '跟著星蛾')
          : tr('Starclock Hall', '星鐘大殿'),
    )
    const sign = destination
      ? directionLabel +
        ' · ' +
        Math.ceil(Math.hypot(destination.x - p.x, destination.z - p.z)) +
        ' m'
      : spot
        ? {
            guide: tr('Keeper of the keys', '引路人'),
            door: waiting
              ? tr('Talk to Lyra first', '先和黎菈交談')
              : shut
                ? tr('The moth waits at the latch', '星蛾停在門栓上')
                : tr('Walk through to the courtyard', '穿過南門前往前庭'),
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
    const target = points?.[1] || destination || mark || door
    const turn = Math.atan2(target.x - p.x, p.z - target.z) - p.yaw
    const rel = relativeAngle(turn)
    // Give narrow views a turn cue before the next waypoint leaves the frame.
    const side = destination && Math.abs(rel) > (innerWidth < innerHeight ? 0.31 : 0.62)
    put('chimeHint', side ? (rel < 0 ? '‹  ' + sign : sign + '  ›') : sign)
    const needle = $('needle')
    const hidden = !!spot && !destination
    if (needle.hidden !== hidden) needle.hidden = hidden
    if (!hidden) {
      placeMarker(needle, Math.max(-46, Math.min(46, rel * 31.83)))
      put('needle', Math.abs(rel) < 1.45 ? '◆' : rel < 0 ? '◀' : '▶')
    }
  }
  function interact() {
    if (speaker) return
    const spot = courtNear(p)
    if (destination && (!spot || spot === departed)) {
      if (destination === door && settings.departure === 'doors') return
      return cancelRoute()
    }
    if (!spot) return
    if (spot.id === 'door') {
      if (settings.departure === 'meet') {
        actions.face(Math.atan2(guide.x - p.x, p.z - guide.z))
        return
      }
      if (settings.departure === 'doors') {
        settings.departure = 'road'
        actions.openDoor()
      }
      return
    }
    speaker = spot
    options(false)
    $('hallOptions').hidden = spot !== guide
    if (spot === guide) {
      put('routeQuestion', tr('Where to?', '想去哪裡？'))
      for (let i = 0; i < paths.length; i++) {
        const [, en, zh, hint, hintZh] = directory[i]
        paths[i].querySelector('span').textContent = tr(en, zh)
        paths[i].querySelector('small').textContent = tr(hint, hintZh)
      }
    }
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
          'Follow the moth to the south doors. Open them and walk down the steps. Her light will follow you across the lake.',
          '跟著星蛾走到南門。推開門，走下前庭的石階，牠的光會一路陪你過橋。',
        ),
        tr('Follow the moth', '跟著星蛾去南門'),
        () => {
          guideTo('door')
          actions.depart()
        },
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
        'Lamplight is beyond the bridge. Follow the moth to the south doors and take the steps down to the water.',
        '過了長橋就是暮燈市集。跟著星蛾出南門，沿石階走到湖邊吧。',
      )
    put('courtRole', line[0])
    put('speakerName', name(spot))
    $('accept').onclick = null
    actions.talk(spot, () => {
      if (speaker !== spot) return
      put('words', line[1])
      put('accept', line[2])
      $('accept').onclick = () => {
        if (speaker !== spot || $('greeting').hidden || $('accept').hidden) return
        $('accept').onclick = null
        line[3]()
      }
      $('hallOptions').hidden = spot !== guide
      tale.invite(spot)
    })
  }
  return {
    interact,
    guideTo,
    prompt,
    close,
    cancelRoute,
    get reaction() {
      return tale.reaction
    },
    get speaker() {
      return speaker
    },
  }
}
