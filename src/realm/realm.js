import { readHour, setHour, tickDay, sleepToDawn, dial, duskAt } from './daylight.js'
import { crossesCourtDoor, crossThreshold, slideAtGate } from './threshold.js'
import { nextThread } from './chronicle.js'
import { objective, title as taleTitle } from './bell-scenes.js'
import { whaleDesk } from './whale-desk.js'
import { atFlute, rangerCall } from './fen-watch.js'
import { listenAtFen } from './fen-listen.js'
import { farmHint, farmAction, harvest } from './orchard-life.js'
import { fieldHint, fieldNotes } from './field-notes.js'
import { instrument, prisms, starPrompt, lightPrism, stargazeHint, inviteRays } from './star-watch.js'
import { atSpringPost, openSluice, springGold, flowCount, springPrompt, springHint, nextSluice } from './prism-springs.js'
import { notesLit, weave, windHint, windPrompt } from './windweave.js'
import { advanceTrail, planTrail, trailRemaining } from './trail-route.js'
import { showDial } from './star-dial.js'
import { feedFlock, flockStage, moonCall } from './wildlife.js'
import { signalName, ringSignal, skylineNear, trailCount, frostveil, traceWing, frostHint } from './signals.js'
import { courtUI } from './court-ui.js'
import { conversation } from './conversation.js'
import { createMiniMap } from './mini-map.js'
import { drawStreet } from './market-atlas.js'
import { streetLife, awakeAt, shift } from './street-life.js'
import { byPost, postLetter, postPrompt, postText } from './dawn-mail.js'
import { onMarketStreet } from './market-plan.js'
import {
  fennel, streetFocus, streetArrival, afterVisit, speakingDistance, streetStep, isStreetGoal, talkPrompt,
} from './lamplight.js'
import { moonMint, pickMint, ripeMint } from './mint-site.js'
import { firstDeparture, greetings } from './first-light.js'
import { arriveInCourt, leaveCourt, walkInCourt, outsideDoor } from './court.js'
import { frameBudget } from './frame-budget.js'
import { snare, returnDelay, spiritTier } from './snare.js'
import { rarityColor, rarityName } from './rarity.js'
import { fieldUI } from './field.js'
import { earn } from './bond.js'
import { nearbyDen, dens, denFor, stepFor, accept, invite, phaseOf, advance } from './encounters.js'
import { spiritAtlas } from './spirit-atlas.js'
import { starlight } from './starlight.js'
import { pinTrail, trailPoint, rumorStatus } from './trails.js'
import { wildSpirits } from './wild-spirits.js'
import { meeting } from './meeting.js'
import { photoMode } from './photo.js'
import { sanctum } from './sanctum.js'
import { chests, nearbyChest, loot, locked, gateFor, items } from './treasure.js'
import { chestArt } from './chest-art.js'
import { satchel } from './satchel.js'
import { regions } from './progression.js'
import { species } from './wildlife.js'
import { beastName } from './hunts.js'
import { duels } from './duel.js'
import { battleSpells } from './combat.js'
import { buildRealm } from './view.js'
import { starPoint } from './sky-sign.js'
import { stationAt, stationReading } from './artisan-stations.js'
import { keeperFor } from './constellations.js'
import { lit } from './star-trails.js'
import { starJournal } from './star-journal.js'
import { starRoute, localLandmark } from './star-route.js'
import { lastMile } from './last-mile.js'
import { journey, echoes, hosts, spellbook, canTravel } from './journey.js'
import {
  roomVicinity,
  hallQuests,
  stopAt,
  hallAction,
  hallHint,
  organ,
  blossom,
  score,
} from './hall-quests.js'
import { districtAt, awaken } from './awakening.js'
import { playHaven } from './harmonics.js'
import { resonance } from './resonance.js'
import { controls } from './controls.js'
import { createAudio } from '../audio.js'
import { ambience } from './ambience.js'
import {
  clamp,
  gates,
  havens,
  sanctuaries,
  flightMode,
  travel,
  newPilot,
  nearest,
  inReach,
  sites,
  skyline,
  village,
  sunpost,
  mistfen,
  orchard,
  moonsail,
  aqueduct,
  cloudloom,
  falls,
  seals,
  home,
  surface,
} from './valley.js'
import { drawAtlas, prepareAtlas } from './atlas.js'
import { chartPan } from './chart-pan.js'
import { wardrobe } from './portrait.js'
import { market, nearShop, defeatCost } from './market.js'
import { inn } from './market-inn.js'
import { marketTalk } from './market-talk.js'
import { syncEvolutionHint } from './evolution-hint.js'
import { staminaMeter } from './stamina.js'
import { observer, cycleView } from './observer.js'
import { labels } from './copy.js'
import { spellPages } from './spell-pages.js'
import { fieldbook, folioModes } from './fieldbook.js'
import { patrolPoint } from './bestiary.js'
import { gateReport } from './gate-report.js'
import { recordMonster } from './achievements.js'
import { journeys } from './journeys.js'
import { saveMenu } from './save-menu.js'
import { saveView } from './save-view.js'
import { checkpoint, courtSpawn, checkpointSite, restoreCheckpoint } from './checkpoint.js'
import { headingStrip, placeMarker, relativeAngle } from './bearings.js'

const $ = (id) => document.getElementById(id)
const canvas = $('world'),
  panel = $('panel')
let storage
try {
  storage = localStorage
} catch {}
const slots = journeys(storage)
const settings = slots.readSettings(navigator.language)
setHour(settings, readHour(settings))
let savedHour = settings.hour,
  lastMinute = -1
const linkLanguage = new URL(location.href).searchParams.get('lang')
if (['en', 'zh', 'zh-TW', 'zh-Hant'].includes(linkLanguage)) settings.zh = linkLanguage !== 'en'
const quest = journey(settings)
const streetLifeSim = streetLife()
const expedition = starRoute(settings, streetLifeSim)
const bay = skyline.find((site) => site.id === 'starbay')
let desk, fenSession
const abbey = skyline.find((site) => site.id === 'carillon')
function threadTarget() {
  if (!settings.chronicle || !nextThread(settings)) return null
  return nextThread(settings) === 'carillon' ? abbey : seals[0]
}
let spells,
  duel,
  treasure,
  wild,
  hunt,
  field,
  lightPath,
  approach,
  fieldGuide,
  bag,
  transit,
  fromTitle = false
const { found } = settings
const moonSpells = { frost: 'brand', arc: 'eclipseSpell', pulse: 'moonwake', ward: 'veil' }
function t(key) {
  if (settings.gear.wand === 'moon') {
    const k = key.endsWith('Info') ? key.slice(0, -4) : key
    if (Object.hasOwn(moonSpells, k)) key = moonSpells[k] + key.slice(k.length)
  }
  return labels[key][+settings.zh]
}
const name = (s) => (settings.zh ? s.zh : s.en)
const audio = createAudio()
const p = newPilot()
// A pre-existing journey without a saved pose still belongs at the bridge.
const firstPose =
  slots.info.position ?? (!slots.list()?.some((row) => row.raw !== null) ? courtSpawn : undefined)
if (
  firstPose?.court &&
  !settings.departure &&
  !settings.lesson &&
  !settings.opened.has('landing') &&
  !settings.met?.includes('guide') &&
  !settings.chronicle
)
  settings.departure = 'meet'
const miniMap = createMiniMap({
  p, settings, openMap: atlas, streetLife: streetLifeSim, getWorld: () => engine.world,
})
const rooms = hallQuests(settings)
let mode = 'loading',
  engine,
  player,
  studio,
  den,
  photo,
  input,
  frameId,
  ambient
let selected = seals[0],
  tracked = trailPoint(settings) || threadTarget() || seals.find((s) => !found.has(s.id)) || null
let walking, previewTrail, seeking, closeChart = false, fullWatch = false
const chart = chartPan($('chart'), $('centerChart'), () => {
  if (mode === 'map' && previewTrail) paintChart()
})
let pins = [],
  clock = 0,
  last = 0,
  noticeEnd = 0,
  lastCast = -1,
  lastConversation = -1,
  hud = true
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const previous = { x: 0, y: 0, z: 0, flying: false }
const quality = settings.quality
const stamina = staminaMeter(settings)
const shop = market(settings, {
  traded(direction) {
    if (direction === 'buy') field.event('trade')
    bag.sync(0)
    audio.cue('star', 3)
    return save()
  },
  talk: (id) => {
    if (mode === 'shop' && nearShop(p) && !hostile()) talk(hosts.find((host) => host.id === id))
  },
  inspect: (forge) => openBag(forge, true),
})
const views = saveView(canvas, slots.info.preview)
let started = false,
  restored = false,
  nextSave = 0,
  nextPicture = 0
function save() {
  syncEvolutionHint(settings)
  const position = started ? checkpoint(p) : (slots.info.position ?? firstPose)
  const saved = slots.save(settings, position ?? undefined, started ? views.image : undefined)
  nextSave = clock + 5
  if (saved && mode === 'title') slotLabel()
  if (saved) {
    savedHour = settings.hour
    pages.sync()
  }
  return saved
}
function savePreferences() {
  return started ? save() : slots.savePreferences(settings)
}
function moved() {
  const last = slots.info.position
  return (
    !last ||
    Math.abs(savedHour - settings.hour) >= 1 / 60 ||
    p.court !== !!last.court ||
    p.x !== last.x ||
    p.y !== last.y ||
    p.z !== last.z ||
    p.yaw !== last.yaw ||
    p.pitch !== last.pitch ||
    p.third !== last.third ||
    p.front !== last.front ||
    p.flying !== last.flying ||
    p.landing !== last.landing
  )
}
function saveOnExit() {
  if (started && mode === 'play' && (moved() || views.image !== slots.info.preview)) save()
}
window.addEventListener('pagehide', saveOnExit)
const library = saveMenu(slots, settings, begin, save, views)
let fromPause = false
const onMap = () => (p.court ? seals[0] : p)
const distance = (s) => {
  const origin = onMap()
  return Math.round(Math.hypot(s.x - origin.x, s.y - origin.y, s.z - origin.z))
}
const accessible = (s) => canTravel(settings, s)
const target = () => tracked || seals[nearest(onMap(), found)] || null
const show = (id, visible) => {
  const el = $(id)
  if (el.hidden === Boolean(visible)) el.hidden = !visible
}
const press = (id, on) => $(id).setAttribute('aria-pressed', String(on))
const click = (id, run) => $(id).addEventListener('click', run)
// A second finger (e.g. while steering) may never produce a click.
// Act on touch-down, then ignore its compatibility click. Keyboard and
// assistive activation still use click, as do ordinary mouse presses.
function actionButton(id, run) {
  const button = $(id)
  let touchPress = false
  button.addEventListener('pointerdown', (event) => {
    touchPress = event.pointerType === 'touch'
    if (touchPress && !button.disabled && mode === 'play') run()
  })
  click(id, (event) => {
    if (!touchPress || event.detail === 0) run()
    if (event.detail > 0 && document.activeElement === button) button.blur()
  })
}
const heading = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map((text) => {
  const el = document.createElement('b')
  el.textContent = text
  $('bearing').append(el)
  return el
})
const bearings = headingStrip(heading)
function notice(title, detail = '', length = 3, reading = false) {
  $('notice').classList.toggle('craft-note', reading)
  $('notice').firstElementChild.textContent = title
  $('notice').lastElementChild.textContent = detail
  $('notice').classList.add('visible')
  noticeEnd = clock + length
}
function slotLabel() {
  const row = slots.list()?.find((entry) => entry.key === slots.current)
  const resume = row?.raw != null
  $('enterLabel').textContent = t(resume ? 'continueSlot' : 'enter')
  show('journeyDetail', resume)
  if (!resume) return
  const number = String(row.number).padStart(2, '0')
  $('journeyNumber').textContent = (settings.zh ? '存檔 ' : 'Slot ') + number
  $('journeyName').textContent = slots.info.name || name(checkpointSite(slots.info.position) || home)
}
function localize() {
  for (const [id, url, en, zh] of [
    ['lightQuest', 'spirits', 'Meet a spirit', '遇見星伴'],
    ['lightFilm', 'trailer', 'Watch the trailer', '觀賞預告'],
  ]) {
    $(id).textContent = settings.zh ? zh : en
    $(id).href = './' + url + '.html?lang=' + (settings.zh ? 'zh' : 'en')
  }
  document.documentElement.lang = settings.zh ? 'zh-Hant' : 'en'
  document.title = 'AETHERVEIL · ' + t('vale')
  document.querySelectorAll('[data-i]').forEach((el) => (el.textContent = t(el.dataset.i)))
  document.querySelectorAll('[data-tip]').forEach((el) => {
    el.title = t(el.dataset.tip)
    el.setAttribute('aria-label', el.title)
  })
  slotLabel()
  pages.localize()
  $('language').textContent = settings.zh ? 'EN' : '繁中'
  press('sound', settings.sound)
  press('time', settings.night)
  $('quality').value = quality
  $('score').textContent = found.size + ' / ' + seals.length
  show('down', p.flying)
  press('fly', p.flying)
  cameraLabel()
  field?.localize()
  stamina.localize()
  syncEvolutionHint(settings)
}
const panels = ['meeting', ...folioModes, 'map', 'story', 'pack', 'saves', 'shop', 'optics']
function toggleSound() {
  settings.sound = !settings.sound
  audio.setEnabled(settings.sound)
  audio.unlock()
  audio.cue('choose')
  press('sound', settings.sound)
  savePreferences()
}
const pages = fieldbook(settings, {
  audio,
  toggleSound,
  save,
  track: (target) => follow(typeof target === 'string' ? patrolPoint(target, p) : target),
  sound: () => audio.cue('star', 4),
  guide: openManual,
  book: () => book(field.battle),
  bestiary: () => openRecords('bestiary'),
  awards: () => openRecords('awards'),
})
function transition(next, keepPointer = false) {
  if (mode === 'play' && next !== 'play') saveOnExit()
  if (next === 'transfer' || next === 'title') {
    walking = skyTurn = null
    engine?.projectSign()
    if ($('notice').classList.contains('craft-note')) noticeEnd = 0
  }
  if (next === 'title') {
    seeking = null
    expedition.stop()
  }
  if (next !== 'map') {
    journal.hide()
    if (closeChart) chart.reset()
    closeChart = false
    previewTrail = null
  }
  if (mode === 'meeting') renderMeeting.cancel()
  if (mode === 'listening') {
    fenSession.destroy()
    fenSession = null
    streetLifeSim.chime = 0
  }
  if (next !== 'play') lightPath?.hide()
  if (mode === 'song') {
    desk.destroy()
    desk = null
    engine.soundCrystal(0)
  }
  if (mode === 'portrait') studio.leave()
  if (mode === 'photo') photo.leave()
  if (mode === 'den') den.leave()
  mode = next
  document.body.dataset.mode = mode
  if (mode === 'title') slotLabel()
  show('title', mode === 'title')
  show('prefs', mode === 'title' || mode === 'play')
  show('language', mode === 'title')
  show('hud', mode === 'play' && hud)
  show('loading', mode === 'loading' || mode === 'failed' || mode === 'transfer')
  audio.pause(mode !== 'play' && mode !== 'title' && mode !== 'meeting' && mode !== 'listening')
  if (mode !== 'play') {
    rooms.cancel()
    show('reedScore', false)
    input?.release(keepPointer)
    hunt?.cancel()
    duel?.cancelFire()
    ignoreBolt = false
    if (mode === 'transfer' || mode === 'title') field?.select(false)
  }
  const modal = panels.includes(mode)
  show('starDial', mode === 'optics')
  show('saveMenu', mode === 'saves')
  show('shop', mode === 'shop')
  show('pack', mode === 'pack')
  pages.show(mode)
  show('grimoire', mode === 'book')
  show('meeting', mode === 'meeting')
  if (mode === 'title') wild?.hide()
  show('story', mode === 'story')
  panel.classList.toggle('inConversation', mode === 'story')
  if (mode !== 'story') {
    neighbors.close()
    chamber.close()
    dialogue.clear()
  }
  show('courtRole', mode === 'story' && p.court)
  show('manual', mode === 'guide' || mode === 'paused')
  show('atlas', mode === 'map')
  if (modal && !panel.open) panel.showModal()
  else if (!modal && panel.open) panel.close()
  last = 0
}
function atTitle() {
  return (
    mode === 'title' ||
    mode === 'guide' ||
    (folioModes.includes(mode) && fromTitle) ||
    (mode === 'saves' && !fromPause)
  )
}
function followThread() {
  const id = nextThread(settings)
  if (!id) return
  expedition.stop()
  // Only replace a pinned spirit if the player explicitly follows the quest.
  if (!p.court || id === 'carillon') {
    if (settings.trail) {
      pinTrail(settings, null)
      save()
    }
    tracked = id === 'carillon' ? abbey : seals[0]
  }
  if (p.court) chamber.guideTo(id === 'carillon' ? 'door' : id)
  begin()
  audio.cue('choose')
  if (p.court && id === 'carillon')
    notice(
      name(abbey),
      settings.zh
        ? '出南門，循指引往北。抵達修院後落地敲鐘。'
        : 'Leave by the south doors. Head north and land at the bell.',
      5,
    )
  if (!p.court)
    notice(
      name(tracked),
      id === 'carillon'
        ? objective(settings)
        : settings.zh
          ? '走進星鐘王庭的大門'
          : 'Walk through the palace gates',
      4,
    )
}
const dialogue = conversation(settings, { save, toggleSound, voice: audio.dialogue })
const lodging = inn(settings, p, () => hostile(), restUntilDawn)
const neighbors = marketTalk(settings, {
  lodging, save, follow, voice: audio.dialogue,
  openStars(site) {
    locate(site)
    journal.open(site)
  },
  lookUp,
  leave: begin,
  next: () => quest.next(p),
  trade: returnToMarket,
  forge: () => openBag(true, true),
  paid(speaker) {
    if (tracked === speaker) tracked = null
    bag.sync(0)
    audio.cue('star', 3)
    return save()
  },
})
function restUntilDawn() {
  sleepToDawn(settings, duel.state, stamina)
  begin()
  if (!reducedMotion.matches)
    canvas.animate([{ opacity: 0.12 }, { opacity: 1 }], { duration: 880, easing: 'ease-out' })
  nextPicture = clock
  const saved = save()
  audio.cue('star', 3)
  const message = settings.zh ? '生命與體力已完全恢復' : 'Health and stamina restored'
  notice(
    settings.zh ? '06:00 · 晨光初現' : '06:00 · First light',
    saved ? message : t('unavailable'),
  )
}
let turnToDoor
function face(target) {
  if (reducedMotion.matches) p.yaw = target
  else turnToDoor = { from: p.yaw, last: p.yaw, delta: relativeAngle(target - p.yaw), elapsed: 0 }
}
const chamber = courtUI(p, settings, {
  save,
  face,
  voice: audio.dialogue,
  path: followThread,
  leave: begin,
  tone: (index) => audio.locket(index),
  trace(points) {
    engine?.setCourtPath(points)
    miniMap.trace(points)
  },
  lead() {
    begin()
    audio.cue('star', 1)
  },
  sleep: restUntilDawn,
  talk(speaker, ready) {
    if (mode !== 'play') return
    transition('story')
    panel.scrollTop = 0
    dialogue.start(speaker.id, () => {
      field.renderLesson()
      ready()
      if (greetings[speaker.id]) audio.dialogue(speaker.id, 3)
    })
  },
  depart() {
    begin()
    audio.cue('star', 1)
    // Turning towards the sill is optional. Cancel on the first look input.
    const target = Math.abs(p.x) < 1.35 ? Math.PI : Math.atan2(-p.x, p.z - 15.6)
    face(target)
  },
  openDoor() {
    audio.cue('southDoors')
    save()
  },
  heal() {
    duel.state.hp = 100
    stamina.reset()
    begin()
    audio.cue('star', 3)
    notice(settings.zh ? '泉水回復了生命與體力' : 'Health and stamina restored')
  },
  listen: () => openRecords('bestiary'),
  sky() {
    sky()
    begin()
    audio.cue('star', 1)
    notice(
      settings.zh
        ? settings.night
          ? '星夜降臨'
          : '晨光初現'
        : settings.night
          ? 'Starlit sky'
          : 'Daybreak',
    )
  },
})
function switchCourt(enter, pose, crossing = false) {
  turnToDoor = null
  chamber.cancelRoute()
  if (!crossing) input.release(true)
  hunt.cancel()
  rooms.cancel()
  field.select(false)
  duel.cancelFire()
  lightPath.hide()
  if (crossing) crossThreshold(p)
  else {
    player.reset()
    adapt.reset()
    if (enter) arriveInCourt(p, pose)
    else leaveCourt(p)
  }
  $('hud').classList.toggle('indoors', enter)
  $('hud').classList.remove('atHall', 'aiming', 'rolling', 'targeting')
  $('notice').classList.remove('visible')
  $('activate').dataset.tier = ''
  $('activate').style.setProperty('--tier', 'var(--gold)')
  display('chestTier', '')
  for (const id of ['reedScore', 'trailShortcut', 'activate', 'needle']) show(id, false)
  show('chimeHint', enter)
  cameraLabel()
  if (enter) {
    firstDeparture(p, settings, 0)
    if (settings.departure === 'doors') chamber.guideTo('door')
    chamber.prompt()
  }
  if (!crossing) last = 0
  nextPicture = nextSave = clock
}
function begin() {
  // Let the world refresh its interaction target before a second cast.
  // The simulation clock stands still while a conversation owns focus.
  if (mode === 'story') lastConversation = clock
  if (mode === 'story' || mode === 'shop' || mode === 'pack') lastCast = -1
  const arrival = atTitle()
  started = true
  if (arrival && !restored && firstPose?.court === true) {
    switchCourt(true, checkpoint(firstPose))
    restored = true
  }
  if (arrival && !p.court) {
    if (!restored && !settings.opened.has('landing')) p.pitch = 0.02
    if (slots.list()?.every((row) => row.raw === null)) save()
    nextPicture = clock + 18
  }
  audio.unlock()
  transition('play')
  document.activeElement?.blur()
  input.lock()
  if (arrival) {
    audio.cue('go')
    if (p.court) return
    if (!$('lesson').hidden) return
    const here = restored ? checkpointSite(p) || home : home
    let tip = settings.opened.has('landing') ? t('battleTip') : t(input.touch ? 'touchTip' : 'arrivalTip')
    const keeper = restored && !p.flying && distance(here) < 28 && keeperFor(here)
    const map = input.touch ? t('map') : 'M'
    if (keeper?.home === here) {
      tip = name(keeper) + '  ·  ' + map + (settings.zh ? ' → 星路手札' : ' → Star trails')
    } else if (onMarketStreet(p)) {
      tip = map + (settings.zh ? ' → 尋找居民' : ' → Residents')
    } else if (byPost(settings, p, 32)) tip = postPrompt(settings)
    else if (atFlute(settings, p, 32)) tip = settings.zh ? '循著青燈找到蘆哨' : 'Find the reed whistle by the jade lamps'
    else tip = windHint(settings, p) || springHint(settings, p) || stargazeHint(settings, p) || farmHint(settings, p) || tip
    notice(name(here), tip, 4)
  }
}
// Preserve the point of entry across chapter changes and companion previews.
let titleOpener
function enterFolio(opener) {
  if (!folioModes.includes(mode) && mode !== 'den') {
    fromTitle = mode === 'title'
    if (fromTitle) titleOpener = opener
    $('quality').value = quality
    pages.reset()
  }
}
function openManual() {
  enterFolio('help')
  field.manual()
  for (const id of ['takePhoto', 'returnHome', 'pauseSaves']) show(id, !fromTitle)
  $('takePhoto').textContent = t('cameraMode')
  $('resume').textContent = t(
    $('quality').value === quality ? (fromTitle ? 'enter' : 'resume') : 'apply',
  )
  pages.manual(input.touch)
  transition(fromTitle ? 'guide' : 'paused')
}
function openRecords(next) {
  enterFolio()
  transition(next)
}
function openSaves() {
  if (mode !== 'title' && mode !== 'paused') return
  fromPause = mode === 'paused'
  transition('saves')
  library.open(fromPause)
  panel.scrollTop = 0
}
function closeModal() {
  if (mode === 'map' && panel.open && journal.back()) return
  if (mode === 'story' && panel.open && dialogue.closeHistory()) return
  if (mode === 'saves') {
    if (panel.open && library.cancel()) return
    transition(fromPause ? 'paused' : 'title')
    $(fromPause ? 'pauseSaves' : 'journeySlot').focus()
    return
  }
  if (mode === 'guide' || (folioModes.includes(mode) && fromTitle)) {
    transition('title')
    $(titleOpener || 'enter').focus({ preventScroll: true })
  } else begin()
}
function toggleBag() {
  if (mode === 'pack') return closeModal()
  if (mode !== 'play') return
  openBag(false, false)
}
function returnToMarket() {
  if (!nearShop(p) || hostile()) return
  transition('shop')
  shop.resume()
  panel.scrollTop = 0
}
function openBag(forge, fromMarket) {
  bag.render(forge)
  transition('pack')
  panel.scrollTop = 0
  if (!fromMarket) return
  // bag.render replaces the purse on every visit. Never carry the market
  // shortcut into the field or allow trading from another location.
  const back = document.createElement('button')
  back.id = 'returnMarket'
  back.textContent = settings.zh ? '‹ 返回市集' : '‹ Back to market'
  back.onclick = () => {
    if (mode === 'pack' && back.isConnected) returnToMarket()
  }
  $('bagCoins').append(back)
  $(forge ? 'forgeTab' : 'gearTab').focus({ preventScroll: true })
}
function startExpedition(site) {
  if (expedition.site === site) {
    expedition.stop()
    tracked = walking = null
    begin()
    notice(name(site), settings.zh ? '已取消引路' : 'Trail cleared', 1.8)
    return
  }
  if (!expedition.start(site)) return
  if (settings.trail) {
    pinTrail(settings, null)
    save()
  }
  seeking = null
  tracked = expedition.place
  walking = planTrail(onMap(), tracked)
  if (p.court) chamber.guideTo('door')
  begin()
  audio.cue('choose')
  if (!p.court && !p.flying && distance(tracked) < 28 && site === tracked) {
    noticeEnd = 0
    return
  }
  notice(name(tracked), p.court ? (settings.zh ? '從南門離開' : 'Leave through the south doors') :
    name(site) === name(tracked) ? t('target') + '  ·  ' + distance(tracked) + ' m' :
    (settings.zh ? '先到這裡，再前往' : 'First stop on the way to ') + name(site), 2.4)
}
function advanceExpedition() {
  const old = expedition.place
  if (tracked && tracked !== old) return expedition.stop()
  const wasHere = expedition.point || expedition.asleep
  expedition.update(p)
  tracked = expedition.place
  if (!tracked || expedition.point || expedition.asleep) walking = null
  else if (tracked !== old || wasHere) walking = planTrail(onMap(), tracked)
}
const report = gateReport(settings, chest => {
  renderAtlas(chest)
  $('go').focus({ preventScroll: true })
})
const journal = starJournal(settings, {
  expedition, guide: startExpedition,
  showSite: renderAtlas,
  lookUp,
  nearby: site => !p.court && distance(site) < 28,
  meet(k) {
    expedition.stop()
    // Follow the real paths until the character is in simulation range.
    // Selecting a different target wins, even during the last approach.
    if (settings.trail) {
      pinTrail(settings, null)
      save()
    }
    tracked = k.home
    walking = planTrail(onMap(), k.home)
    seeking = k
    if (p.court && !settings.departure) chamber.guideTo('door')
    begin()
    audio.cue('choose')
    // Once in the workshop, the moving needle and interaction prompt are
    // enough. Keep the travel banner from covering the artisan's face.
    if (p.court || distance(k.home) >= 28)
      notice(name(k), name(k.home) + '  ·  ' + distance(k.home) + ' m', 2.5)
    else noticeEnd = 0
  },
})
function locate(site) {
  field.event('map')
  transition('map')
  renderAtlas(site)
  panel.scrollTop = 0
}
// Keep whole, touch-sized rows between the chart and the fixed controls.
function fitTrailList() {
  if (!previewTrail) return
  const list = $('destinations')
  const height = list.clientHeight
  if (!height) return
  const rows = Math.max(1, Math.min(Math.ceil(sites.length / 3), Math.floor(height / (input.touch ? 46 : 42))))
  list.style.setProperty('--rows', rows)
  const button = list.querySelector('[aria-pressed="true"]')
  if (!button || list.scrollHeight <= height) return
  const y = button.offsetTop
  if (y < list.scrollTop - 1 || y + button.offsetHeight > list.scrollTop + height + 1)
    list.scrollTop = y - Math.floor(rows / 2) * height / rows
}
function chartTools(site) {
  const world = sites.includes(site)
  $('atlas').classList.toggle('wayfinding', world)
  show('mapTools', world)
  show('gateExtent', gates.includes(site))
  if (!gates.includes(site)) fullWatch = false
  chart.reset(world && closeChart ? site : null, settings.zh)
  show('walkRoute', false)
  if (!world) {
    closeChart = false
    previewTrail = null
    return
  }
  previewTrail = planTrail(onMap(), site)
  const zoom = $('zoomChart')
  press('zoomChart', closeChart)
  zoom.title = closeChart ? (settings.zh ? '顯示全境' : 'Whole valley')
    : (settings.zh ? '放大目的地周邊' : 'Zoom in on destination')
  zoom.setAttribute('aria-label', zoom.title)
  $('mapScale').textContent = closeChart ? '100 m' : '500 m'
  $('mapCount').textContent = (settings.zh ? '已探索 ' : 'Visited ') + sites.filter(accessible).length + '/' + sites.length
  $('panNote').textContent = settings.zh ? '拖曳移動' : 'Drag to pan'
  $('chart').setAttribute('aria-label', name(site) + (closeChart ? ' · ' + $('chart').title : ''))
}
function atDestination(site) {
  return previewTrail && accessible(site) && p.onGround && !p.flying && !p.landing &&
    (distance(site) <= 14 || previewTrail.direct < 3)
}
function paintChart() {
  if (gates.includes(selected)) {
    press('gateExtent', fullWatch)
    $('gateExtent').textContent = fullWatch ? (settings.zh ? '據點近圖' : 'Gate detail')
      : (settings.zh ? '全境巡邏' : 'Patrol map')
  }
  pins = drawAtlas(
    $('chart'),
    onMap(),
    new Set([...found, ...settings.places, home.id]),
    selected,
    settings.zh,
    chests.includes(selected) ? settings.opened : null,
    !gates.includes(selected) && tracked?.type ? tracked : null,
    settings.victories,
    atDestination(selected) ? null : previewTrail,
    chart.view, fullWatch,
  )
}
function renderAtlas(site) {
  journal.hide()
  journal.label(expedition.pageFor(site))
  report(site)
  const focusDestination = $('destinations').contains(document.activeElement)
  selected = site
  chartTools(site)
  const street = hosts.includes(site) || !!site.resident
  $('atlas').classList.toggle('street', street)
  show('streetDirectory', street)
  show('streetView', street || site === village)
  $('streetView').textContent = street
    ? settings.zh ? '世界地圖' : 'World map'
    : settings.zh ? '市集街道圖' : 'Street plan'
  const spirit = dens.includes(site)
  press('atlasSpirits', spirit)
  $('atlas').classList.toggle('spirits', spirit)
  show('destinations', !spirit && !street)
  show('route', !spirit)
  show('spiritSheet', spirit)
  const challenges = gates.includes(site)
  const hunting = chests.includes(site)
  press('atlasLoot', hunting)
  $('atlas').classList.toggle('hunting', hunting)
  press('atlasGates', challenges)
  press('atlasSites', !challenges && !hunting && !spirit)
  $('atlas').classList.toggle('challenges', challenges)
  $('atlasGates').textContent = t('gateTab') + ' ' + settings.victories.size + '/' + gates.length
  if (street) {
    streetLifeSim.update(settings.hour, p, 0, engine?.world, true)
    pins = drawStreet($('chart'), $('streetDirectory'), settings, p, site, renderAtlas, streetLifeSim.actors)
    const asleep = site.activity === 'sleep'
    $('destination').textContent = asleep ? shift(site) : name(site) + ' · ' + distance(site) + ' m'
    $('go').textContent = settings.zh ? '帶路' : 'Guide me'
    $('go').disabled = asleep
    return
  }
  if (spirit) {
    pins = fieldGuide.draw(site)
    $('trailWarp').disabled = travelBlocked()
    if (travelBlocked()) $('trailWarp').textContent = travelReason()
    return
  }
  const retainFocus = () => {
    if (focusDestination)
      $('destinations').querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true })
  }
  paintChart()
  if (hunting) {
    const done = settings.opened.has(site.id)
    const sealed = locked(site, settings)
    $('destination').textContent =
      (sealed ? name(gateFor(site)) : name(site)) +
      ' · ' +
      (done ? t('taken') : distance(site) + ' m') +
      ' · ' +
      rarityName(site.tier, settings.zh)
    $('go').textContent = sealed ? t('arenas') : t('findLoot')
    $('go').disabled = done
    $('destinations').replaceChildren(
      ...chests.map((c) => {
        const b = document.createElement('button')
        const taken = settings.opened.has(c.id)
        b.textContent = (taken ? '✓ ' : '') + name(c)
        b.title = name(c) + ' · ' + (taken ? t('taken') : rarityName(c.tier, settings.zh))
        b.setAttribute('aria-label', b.title)
        if (!taken) {
          b.style.setProperty('--tier', rarityColor(c.tier))
          b.className = c.gate ? 'prize' : 'cache'
        }
        b.setAttribute('aria-pressed', String(c === site))
        b.onclick = () => renderAtlas(c)
        return b
      }),
    )
    retainFocus()
    return
  }
  const busy = accessible(site) && travelBlocked()
  const here = atDestination(site)
  $('go').disabled = busy
  $('destination').textContent =
    (challenges
      ? beastName(site, false, settings.zh)
      : site.species
        ? name(site) + ' · ' + name(species[site.species])
        : name(site)) +
    '  ·  ' +
    (previewTrail && !here ? Math.round(previewTrail.direct) : distance(site)) +
    ' m' +
    (site.spell && accessible(site)
      ? '  ·  ' +
        (settings.awakened?.has(site.id) ? t('awakened') : t(site.spell)) +
        '  ' +
        (settings.awakened?.size ?? 0) +
        '/3'
      : havens.includes(site) && accessible(site)
        ? '  ·  ' + t(settings.voices?.has(site.id) ? 'tuned' : 'nova')
        : sanctuaries.includes(site) && accessible(site)
          ? '  ·  ' + t('fieldPhotos') + ' ' + (settings.photos?.size ?? 0) + '/2'
          : '')
  if (site === aqueduct && accessible(site))
    $('destination').textContent += (settings.zh ? ' · 引水 ' : ' · Sluices ') + flowCount(settings.sluices) + '/3'
  if (site === cloudloom && accessible(site))
    $('destination').textContent += (settings.zh ? ' · 風鈴 ' : ' · Bells ') + notesLit(settings) + '/3'
  $('go').textContent = busy ? travelReason() : t(accessible(site) ? 'warp' : 'target')
  if (previewTrail) {
    const cancel = walking?.site === site
    const length = Math.round(previewTrail.length)
    const note = document.createElement('small')
    note.textContent = here ? (settings.zh ? '已抵達' : 'Here')
      : (settings.zh ? '沿路 ' : 'By trail ') + (length >= 1000 ? (length / 1000).toFixed(2) + ' km' : length + ' m')
    $('destination').append(note)
    show('walkRoute', cancel || (accessible(site) && !here && !busy))
    $('walkRoute').textContent = cancel ? (settings.zh ? '取消引路' : 'Stop') : (settings.zh ? '循路' : 'Walk')
  }
  $('destinations').replaceChildren(
    ...(challenges ? regions : sites).map((s) => {
      const b = document.createElement('button')
      const mark = lit(settings, s) ? '✦' : !accessible(s) ? '◇'
        : challenges && !settings.victories.has(s.id) ? '✧' : '✓'
      b.textContent = (challenges ? mark + ' ' : '') + (!settings.zh && s.short ? s.short : name(s))
      if (sanctuaries.includes(s) || s.spell || skyline.includes(s) || s === sunpost || s === mistfen || s === orchard || s === moonsail || s === aqueduct || s === cloudloom) {
        b.style.setProperty('--region', '#' + s.hue.toString(16).padStart(6, '0'))
        b.className = s === moonsail || s === orchard || s === aqueduct || s === cloudloom ? s.id : s === mistfen ? 'wetland' : s === sunpost ? 'postal' : s.spell ? 'district' : skyline.includes(s) ? 'skyline' : 'lookout'
        b.title = name(s) + (skyline.includes(s) ? ' · ' + signalName(settings, s) : '')
      }
      if (s.species) {
        b.style.setProperty('--region', '#' + s.hue.toString(16).padStart(6, '0'))
        b.className = 'outerSite'
        b.title = name(s) + ' · ' + name(species[s.species])
      }
      if (!challenges) {
        b.dataset.mark = mark
        const state = accessible(s) ? (settings.zh ? '已探索' : 'Visited') : (settings.zh ? '未探索' : 'Unvisited')
        const activity = mark === '✦' ? (settings.zh ? ' · 星路已亮' : ' · Star lit') : ''
        b.setAttribute('aria-label', name(s) + ' · ' + state + activity)
      }
      if (challenges) {
        const level = document.createElement('small')
        level.textContent = 'Lv.' + s.rank
        const foe = document.createElement('span')
        foe.textContent = ' · ' + beastName(s, true, settings.zh)
        level.append(foe)
        b.append(level)
      }
      b.setAttribute('aria-pressed', String(s === site))
      b.onclick = () => renderAtlas(s)
      return b
    }),
  )
  retainFocus()
  fitTrailList()
}
function showTrails() {
  if (mode === 'map' && dens.includes(selected)) return closeModal()
  locate(fieldGuide.initial())
}
function trackSpirit(d, site) {
  if (site && (!accessible(site) || travelBlocked())) return
  expedition.stop()
  tracked = pinTrail(settings, d)
  const ok = save()
  if (site) transfer(site)
  else if (tracked) follow(tracked)
  else {
    begin()
    notice(t('trailOff'), '', 1.45)
  }
  if (!ok) notice(t('unavailable'))
}
function atlas() {
  field.event('map')
  if (mode === 'map') {
    closeModal()
    return
  }
  show('manual', false)
  show('atlas', true)
  transition('map')
  const mark = target()
  const local = onMarketStreet(p) ? mark?.resident ? mark : streetFocus(settings, p, mark) : null
  const place = mark?.keeper ? mark.home : hosts.includes(mark) || mark?.resident ? village : mark === moonMint ? falls : mark
  const court = !walking && !p.court && (distance(aqueduct) < 38 || atSpringPost(p)) ? aqueduct : null
  const goal = chests.includes(place) || mark?.resident || mark === moonMint ? place : null
  renderAtlas(duel.state.active || expedition.place || local || walking?.site || court || goal ||
    (!p.court && localLandmark(p)) || (sites.includes(place) ? place : home))
  panel.scrollTop = 0
}
function cameraLabel() {
  const id = !p.third ? 0 : p.front ? 2 : 1
  const button = $('switch')
  press('switch', p.third)
  button.dataset.view = ['first', 'chase', 'front'][id]
  const next = settings.zh
    ? ['背後視角', '正面視角', '第一人稱']
    : ['Chase view', 'Front view', 'First person']
  button.title = (input?.touch ? '' : 'V · ') + next[id]
  button.setAttribute('aria-label', button.title)
}
function changeView() {
  cycleView(p)
  cameraLabel()
  audio.cue('choose')
}
function fly() {
  if (p.court) return
  if (!p.flying && !settings.gear.broom) {
    tracked = chests[0]
    notice(t('broomLocked'), t('bridgeCache'), 3)
    audio.cue('blocked')
    return
  }
  flightMode(p)
  if (p.flying) {
    field.event('fly')
    audio.cue('takeoff')
    notice(t('pilot'), input.touch ? '' : t('climb'), 1.8)
  } else {
    $('notice').classList.remove('visible')
    if (!p.landing) audio.cue('land')
  }
  localize()
}
function levelNotice(bond) {
  notice(bond.name + ' · Lv.' + bond.level, bond.ready ? t('canEvolve') : t('bondUp'))
}
const renderMeeting = meeting(settings, (n) => audio.cue('star', n * 2 + 1))
function meet(den) {
  const phase = phaseOf(settings, den)
  transition('meeting')
  renderMeeting(
    den,
    phase,
    () => {
      if (mode !== 'meeting') return
      if (phase === 'ready') {
        const partner = invite(settings, den, p)
        if (!partner) return
        if (settings.trail === den.id) tracked = pinTrail(settings, null)
        begin()
        field.event('friend')
        const ok = save()
        audio.cue('finish')
        spells.emit('collect', den.x, den.y, den.z, p.yaw)
        player.flourish()
        notice(name(partner) + ' · ' + t('joined'), ok ? t('bookPath') : t('unavailable'), 4)
        return
      }
      if (phase === 'offer' && !accept(settings, den, p)) return
      tracked = pinTrail(settings, den)
      save()
      if (stepFor(settings, den)?.type === 'tune') return meet(den)
      follow(tracked)
    },
    (notes) => {
      if (mode !== 'meeting' || !advance(settings, den, p, 'tune', notes)) return
      tracked = pinTrail(settings, den)
      save()
      audio.cue('go')
      meet(den)
    },
  )
}
function trialProgress(action = 'move') {
  for (const den of dens) {
    const step = stepFor(settings, den)
    if (
      !step ||
      !advance(settings, den, p, action, undefined, action === 'move' ? previous : undefined)
    )
      continue
    if (settings.trail === den.id) tracked = trailPoint(settings, den)
    const ok = save()
    spells.emit('collect', step.x, step.y, step.z, p.yaw)
    audio.cue('star', settings.tasks[den.id])
    const ready = phaseOf(settings, den) === 'ready'
    notice(
      name(den) + '  ·  ' + (settings.tasks[den.id] - 1) + ' / ' + den.steps.length,
      !ok ? t('unavailable') : ready ? t('invite') + name(den) : name(stepFor(settings, den)),
    )
  }
}
function respond(site, result) {
  if (!result) return
  if (result.playing !== undefined) {
    field.select(false)
    $('notice').classList.remove('visible')
    $('reedScore').classList.remove('miss')
  }
  if (result.won) {
    player.flourish()
    spells.emit('collect', site.x, site.y + 2.1, site.z - 2, p.yaw)
    audio.cue('finish', 3)
  } else if (result.note) audio.cue('star', result.note * 2 + 1)
  else audio.cue(result.error || result.miss ? 'blocked' : 'choose')
  const detail = result.changed && !save() ? t('unavailable') : result.text
  if (detail) notice(name(site), detail, 3.6)
}
function organNote(key) {
  if (mode !== 'play') return false
  const result = rooms.play(p, key)
  if (!result) return false
  $('reedScore').classList.toggle('miss', !!result.miss)
  respond(organ, result)
  return true
}
function singAtBay() {
  transition('song')
  desk = whaleDesk({
    zh: settings.zh,
    audio,
    sound: settings.sound,
    unlocked: !!settings.signals?.has(bay.id),
    exit: begin,
    onCall() {
      const signal = ringSignal(settings, p)
      return signal?.site === bay && save()
    },
  })
}
function summonFamily(dial) {
  if (!inviteRays(settings, p, dial)) return
  if (mode === 'optics') begin()
  if (!streetLifeSim.skyFlight) moonCall(duel.state.wildlife)
  streetLifeSim.callRays()
  noticeEnd = 0
  $('notice').classList.remove('visible')
  player.flourish()
  audio.cue('finish', 2)
  // Follow their arrival with the camera. Manual look cancels the turn.
  const x = moonsail.x - p.x
  const z = moonsail.z + 12 - p.z
  const yaw = Math.atan2(x, -z) + (p.front ? Math.PI : 0)
  const pitch = p.third ? 0.51 : 0.32
  turnSky(moonsail, yaw, pitch)
  if (!save()) notice(t('unavailable'))
}
function lookUp(site) {
  const point = starPoint(site)
  if (!point || p.court || distance(site) >= 28) return
  if (mode !== 'play') begin()
  const x = point.x - p.x, z = point.z - p.z
  const yaw = Math.atan2(x, -z) + (p.front ? Math.PI : 0)
  const pitch = Math.atan2(point.y - p.y - 1.6, Math.hypot(x, z))
  const elevation = p.front ? Math.min(0.9, (pitch + 0.11) / 0.68) : p.third ? pitch + 0.18 : pitch
  turnSky(site, yaw, elevation)
  audio.cue('star', 2)
}
function turnSky(site, yaw, pitch) {
  if (reducedMotion.matches) {
    p.yaw = yaw
    p.pitch = pitch
  } else {
    skyTurn = { site, from: p.yaw, pitch: p.pitch, x: p.yaw, y: p.pitch,
      delta: relativeAngle(yaw - p.yaw), rise: pitch - p.pitch, elapsed: 0 }
  }
}
let skyTurn
function visitScope(station) {
  if (tracked === moonsail) tracked = null
  if (station === 'call') return summonFamily()
  if (station === 'focus') {
    transition('optics')
    panel.scrollTop = 0
    showDial($('starDial'), settings.zh, (dial) => {
      if (mode === 'optics') summonFamily(dial)
    })
    return
  }
  if (!lightPrism(settings, p)) return
  player.flourish()
  audio.cue('star', station === 'east' ? 2 : 1)
  const prism = prisms[station]
  spells.emit('collect', prism.x, prism.y + 1.4, prism.z, p.yaw)
  notice(settings.chart === 'ready'
    ? (settings.zh ? '星盤已甦醒' : 'The astrolabe stirs')
    : (settings.zh ? '第一束星光' : 'First light'), save() ? '' : t('unavailable'), 2)
}
function nearbyDesk() {
  if (!settings.departure && !hostile()) return stationAt(p, streetLifeSim.present[0])
}
function useDesk(desk) {
  if (settings.skies?.has(desk.keeper.id)) return lookUp(desk.keeper.home)
  const reading = stationReading(settings, desk)
  engine.projectSign(reading)
  player.flourish()
  audio.cue('workshop', desk.keeper.id)
  notice(reading.title, reading.note, 5, true)
}
function cast() {
  if (hunt.phase === 'reel' || hunt.phase === 'cast') return
  if (mode !== 'play' || clock === lastConversation || clock - lastCast < 0.45) return
  lastCast = clock
  if (p.court) return chamber.interact()
  // Explicitly followed speakers win when sharing a spot with an instrument.
  const requested = expedition.point?.resident ? expedition.point : tracked?.keeper && tracked
  if (requested && !hostile() && streetSpeaker() === requested) return talk(requested)
  const desk = nearbyDesk()
  if (desk) return useDesk(desk)
  if (!hostile() && duel.state.habitats.use(p)) {
    const b = duel.state.habitats.local
    if (tracked === b.home) tracked = null
    const job = fieldNotes[b.id]
    player.flourish()
    audio.cue('star', 1)
    return notice(job.title[+settings.zh], save() ? job.steps[1][+settings.zh] : t('unavailable'), 3)
  }
  if (!hostile() && !walking && atSpringPost(p)) return atlas()
  const note = !hostile() ? weave(settings, p) : undefined
  if (note === false) return notice(name(cloudloom), settings.zh ? '先騰出錢袋空間再敲響最後一鈴' : 'Make room in your purse first')
  if (note) {
    const { target, done, missed, message } = note
    if (tracked === cloudloom && target.order) tracked = null
    player.flourish()
    audio.cue(done ? 'finish' : 'star', target.order || 1)
    if (!missed) spells.emit('collect', target.x, target.y + 1.35, target.z, p.yaw)
    if (done) bag.sync(0)
    return notice(name(target), save() ? message : t('unavailable'), 3)
  }
  const valve = hostile() ? undefined : openSluice(settings, p)
  if (valve === false) return notice(name(aqueduct), settings.zh
    ? '錢袋已滿，騰出空間後再開閘' : 'Make room for the reward before opening the last sluice')
  if (valve) {
    if (tracked === aqueduct) tracked = null
    const done = settings.sluices === 7
    player.flourish()
    audio.cue(done ? 'finish' : 'star', flowCount(settings.sluices))
    spells.emit('collect', valve.point.x, valve.point.y + 1.35, valve.point.z, p.yaw)
    if (done) bag.sync(0)
    const message = done ? '+' + springGold + (settings.zh ? ' 金幣' : ' gold') : springHint(settings, p)
    return notice(done ? (settings.zh ? '虹泉再湧' : 'The springs flow again') : name(valve),
      save() ? message : t('unavailable'), 3)
  }
  const station = !hostile() && instrument(settings, p)
  if (station === 'call' && streetLifeSim.skyFlight) return
  if (station) return visitScope(station)
  if (!hostile() && farmAction(settings, p)) {
    const ok = harvest(settings, p, () => {
      const herd = duel.state.wildlife
      const stage = flockStage(herd)
      return stage === 'feeding' || stage === 'approach' || feedFlock(herd)
    })
    if (!ok) return notice(name(orchard), settings.zh
      ? '羊群還沒回來。先收好果渣，稍後再試。'
      : 'The flock is away. Keep the pulp and return later.')
    if (tracked === orchard) tracked = null
    player.flourish()
    spells.emit('collect', p.x, p.y + 1.2, p.z, p.yaw)
    audio.cue(settings.harvest === 'fed' ? 'finish' : 'star', 1)
    const results = {
      basket: ['Wind apples picked', '已採集風蘋果'],
      pressed: ['Fresh juice bottled', '果汁已裝瓶'],
      fed: ['The twins have their share', '已餵食岩羊'],
    }
    return notice(results[settings.harvest][+settings.zh], save() ? '' : t('unavailable'), 2)
  }
  if (!hostile() && atFlute(settings, p)) {
    fenSession = listenAtFen(settings, duel, engine.world, audio, input.touch, save, begin)
    if (!fenSession)
      return notice(name(mistfen), settings.zh
        ? '鹿群還沒回來。離開水邊，稍後再試。'
        : 'The pair are away. Leave the bank and return later.')
    if (tracked === mistfen) tracked = null
    transition('listening')
    return
  }
  if (!hostile() && byPost(settings, p)) {
    const reward = postLetter(settings, p)
    if (tracked === sunpost && reward !== 0) tracked = null
    if (!reward) return notice(name(sunpost), reward === 0
      ? (settings.zh ? '錢袋已滿，請稍後再投遞' : 'Make room for the postage first')
      : postText(settings), 6)
    player.flourish()
    audio.cue('finish', 3)
    bag.sync(0)
    return notice(settings.zh ? '家書已寄出' : 'Letter sent', save()
      ? '+' + reward + (settings.zh ? ' 金幣 · 抬頭看看紙鳥' : ' gold · Watch the paper birds')
      : t('unavailable'), 4)
  }
  if (!hostile() && skylineNear(p) === bay && settings.places.has(bay.id)) return singAtBay()
  const signal = !hostile() && ringSignal(settings, p)
  if (signal) {
    if (signal.full) return notice(settings.zh ? '強化素材已滿' : 'Material pouch full')
    player.flourish()
    spells.emit('collect', p.x, p.y + 1.2, p.z, p.yaw)
    if (signal.site.id === 'lotusmere') {
      const ok = save()
      return notice(
        settings.zh ? '蓮燈水庭 · 祈願燈升起' : 'Lotusmere · Lanterns aloft',
        ok
          ? settings.zh
            ? '此後每次歸來，祈願燈都會為你亮起'
            : 'The lanterns will greet you on your return'
          : t('unavailable'),
        4,
      )
    }
    if (signal.site === frostveil) {
      const ok = save()
      audio.cue('finish', 3)
      return notice(
        settings.zh ? '霜蝶迴廊 · 極光展翼' : 'Frostveil · Wings of light',
        ok ? (settings.zh ? '抬頭看，霜蝶醒了' : 'Look up. The aurora moth has awakened.') : t('unavailable'),
        3.5,
      )
    }
    if (signal.site.id === 'sunfall') {
      const ok = save()
      return notice(
        settings.zh ? '曦瀑天階 · 日輪已甦醒' : 'Sunfall · The wheel awakens',
        ok
          ? settings.zh
            ? '金色水光將長留於此'
            : 'The falls now carry sunlight through the night'
          : t('unavailable'),
        4,
      )
    }
    if (signal.site === abbey) {
      if (!settings.trail) tracked = seals[0]
      const ok = save()
      audio.cue('finish', 3)
      return notice(
        settings.zh ? '第十三聲 · 回聲已留存' : 'The thirteenth stroke · Echo captured',
        ok ? objective(settings) : t('unavailable'),
        5,
      )
    }
    audio.cue(signal.complete ? 'finish' : 'ring', signal.count + 1)
    save()
    return notice(
      name(signal.site) + ' · ' + signal.count + ' / 3',
      (settings.zh ? '星砂 +1' : 'Shard +1') +
        (signal.complete ? (settings.zh ? '  ·  晶核 +1' : '  ·  Astral core +1') : ''),
    )
  }
  const room = stopAt(settings, p)
  if (room && room !== blossom && !hostile()) {
    hunt.cancel()
    respond(room, rooms.activate(p))
    return
  }
  const cutting = !hostile() && pickMint(settings, p)
  if (cutting) {
    hunt.cancel()
    player.flourish()
    spells.emit('collect', moonMint.x, moonMint.y + 1, moonMint.z, p.yaw)
    audio.cue('star', 2)
    if (!settings.trail && (!tracked || tracked === moonMint || tracked === falls)) tracked = fennel
    return notice(
      cutting.name[+settings.zh],
      !save() ? t('unavailable') : settings.zh ? '帶回暮燈市集，交給茴香' : 'Bring it to Fennel in Lamplight',
      4,
    )
  }
  const chest = loot(settings, p)
  if (chest) {
    if (tracked === chest)
      tracked =
        trailPoint(settings) || threadTarget() || seals.find((site) => !found.has(site.id)) || null
    if (chest.id === 'landing') field.event('chest')
    treasure.open(chest.id)
    player.flourish()
    $('notice').classList.remove('visible')
    const bond = earn(settings, 12)
    bag.reward(chest, save())
    if (chest.gear) localize()
    if (bond?.up) levelNotice(bond)
    audio.cue(chest.legendary ? 'finish' : 'star', 3)
    return
  }
  const speaker = !hostile() && streetSpeaker()
  if (nearShop(p) && !hostile() && !speaker) {
    transition('shop')
    shop.open(p, tracked?.id)
    panel.scrollTop = 0
    return
  }
  if (speaker) {
    if (!speaker.resident && speaker.id !== 'owl') shop.open(p, speaker.id, true)
    talk(speaker)
    return
  }
  const visitor = nearbyDen(settings, p, 4.8)
  if (visitor) return meet(visitor)
  const s = seals[inReach(p)]
  if (s && !found.has(s.id)) {
    const bond = earn(settings, 12)
    found.add(s.id)
    player.cast(s, true)
    if (tracked === s) tracked = null
    const done = found.size === seals.length
    if (done) setHour(settings, 21)
    const saved = save()
    localize()
    notice(
      done ? t('complete') : name(s),
      !saved ? t('unavailable') : done ? t('freed') : t('lit') + '  ·  ' + found.size + ' / 5',
      done ? 6 : 3,
    )
    if (saved && !done && bond?.up) levelNotice(bond)
    audio.cue(done ? 'finish' : 'star', found.size)
  } else {
    const next = target()
    if (settings.trail) player.flourish()
    else player.cast(next || s || { x: p.x, y: p.y, z: p.z, hue: 0x7fffe6 }, !next)
    if (next) {
      tracked = next
      notice(name(next), t('guideStar') + '  ·  ' + distance(next) + ' m', 2.15)
    }
    audio.cue('ring', found.size + 1)
  }
}
function book(battle = false) {
  enterFolio('read')
  press('fieldPage', !battle)
  press('battlePage', battle)
  const spells = Object.keys(battle ? battleSpells : spellbook)
  spellPages(spells, settings, t, input.touch)
  const showThread = !fromTitle && !!settings.chronicle && !!nextThread(settings)
  show('threadMark', showThread)
  neighbors.ledger(fromTitle)
  if (showThread)
    $('threadMark').textContent = taleTitle[+settings.zh] + '   ·   ' + objective(settings)
  $('lost').textContent = t('spellIntro') + '  ·  ' + settings.chimes.size + ' / ' + echoes.length
  $('clue').textContent = quest.done()
    ? t('noHint')
    : !settings.chimes.size
      ? t('guideHint')
      : name(quest.next(p))
  $('trackChime').textContent = t(quest.done() ? 'explore' : 'hint')
  if (battle) {
    $('lost').textContent =
      items[settings.gear.wand][+settings.zh] +
      '  ·  ' +
      t('victories') +
      '  ' +
      settings.victories.size +
      ' / ' +
      gates.length
    $('clue').textContent = input.touch
      ? t('mobileBattle')
      : [t('left'), t('right'), t('battleInfo')].join('  ·  ')
    $('trackChime').textContent = t('arenas')
  }
  transition('book')
  panel.scrollTop = 0
}
function streetSpeaker() {
  const preferred = expedition.point?.resident ? expedition.point : tracked
  const host = speakingDistance(p, preferred)
  if (host && host === preferred) return host
  return streetLifeSim.nearby(p, preferred) || host
}
function talk(speaker) {
  if (!speaker || (mode !== 'play' && mode !== 'shop')) return
  if (tracked === speaker) tracked = null
  transition('story')
  panel.scrollTop = 0
  neighbors.open(speaker, dialogue)
}
function follow(point) {
  begin()
  if (!point) return
  expedition.stop()
  if (!point.type && settings.trail) {
    pinTrail(settings, null)
    save()
  }
  tracked = point
  if (p.court) {
    notice(
      name(point),
      settings.zh ? '從南門離開大殿後跟隨指引' : 'Leave by the south doors to follow the trail',
    )
    return
  }
  // The street already has a ground trail. A second travelling light
  // would flare in front of the counter and compete with the shop signs.
  if (point.type || point.resident || isStreetGoal(point) || point === moonMint || point === falls) player.flourish()
  else player.cast(point, false)
  notice(
    name(point),
    echoes.includes(point) ? t('pulseHint') : t('target') + ' · ' + distance(point) + ' m',
  )
  audio.cue('choose')
}
function invoke(kind) {
  if (mode !== 'play' || p.court) return
  if (rooms.cursor >= 0 && organNote({ blink: 1, bloom: 2, nova: 3 }[kind])) return
  if (hunt.equipped) hunt.cancel()
  const { x, y, z, yaw } = p
  const district = districtAt(settings, p)
  const result = quest.cast(kind, p, engine.world, clock)
  if (!result) return
  if (result.blocked) {
    audio.cue('blocked')
    notice(t('pathBlocked'), '', 1)
    return
  }
  player.flourish()
  const voice = kind === 'nova' && playHaven(settings, p)
  if (voice) {
    const { site, next, full } = voice
    spells.emit(kind, x, y, z, yaw)
    if (!full)
      spells.emit('collect', site.x, site.y + 5, site.z - (site.id === 'harps' ? 15.5 : 13), yaw)
    audio.cue(full ? 'blocked' : next ? 'star' : 'finish', 2)
    const message = full
      ? t('duetFull')
      : !save()
        ? t('unavailable')
        : next
          ? t('duetNext') + '  ·  ' + name(next)
          : t('duet')
    notice(name(site), message, 3.6)
  } else if (kind === 'blink') {
    spells.emit(kind, x, y, z, yaw)
    spells.emit(kind, p.x, p.y, p.z, yaw)
    audio.cue('trick')
  } else if (kind === 'bloom') {
    const a = x + Math.sin(yaw) * 2.9,
      b = z - Math.cos(yaw) * 2.9
    spells.emit(kind, a, surface(a, b), b, yaw)
    audio.cue('go')
    notice(t(kind), t('quick'), 1.45)
  } else {
    spells.emit(kind, x, y, z, yaw)
    const clue = quest.next(p)
    if (clue && result.revealed && !tracked?.type) tracked = clue
    audio.cue('star', settings.chimes.size + 1)
    notice(
      t(kind),
      result.revealed
        ? t('revealed')
        : clue
          ? t('untuned') + '  ·  ' + distance(clue) + ' m'
          : t('noHint'),
      2,
    )
  }
  if (kind === 'bloom') respond(blossom, rooms.bloom(p))
  const lit = awaken(settings, district, kind)
  if (lit) {
    if (!lit.full) {
      spells.emit('collect', district.x, district.y + 5, district.z - 6, yaw)
      audio.cue(lit.complete ? 'finish' : 'star', lit.count)
    }
    const message = lit.full
      ? t('awakeFull')
      : !save()
        ? t('unavailable')
        : lit.complete
          ? t('awakeReward')
          : t('awakened') + ' · ' + lit.count + '/3'
    notice(name(district), message, 3.6)
  }
  field.select(false)
  if (kind !== 'nova' || settings.chimes.size) field.event(kind)
  trialProgress(kind)
}
function progress(dt) {
  const event = quest.tick(p, clock)
  if (event) {
    const { site, note } = event
    const bond = earn(settings, 12)
    if (site !== sunpost || tracked !== sunpost) tracked = afterVisit(settings, tracked, site || note)
    if (
      note &&
      settings.chimes.size === 1 &&
      !settings.friends.has('lumen') &&
      !settings.trail &&
      !settings.tasks.lumen &&
      !tracked?.type && !tracked?.resident && !hosts.includes(tracked)
    )
      tracked = pinTrail(settings, dens[0])
    const ok = save()
    if (note) {
      field.event('nova')
      spells.emit('collect', note.x, note.y, note.z, p.yaw)
      $('haul').hidden = true
    }
    audio.cue(site ? 'go' : quest.done() ? 'finish' : 'star', settings.chimes.size)
    notice(
      site
        ? name(site)
        : settings.chimes.size === 1
          ? t('meetLumen')
          : t('chime') + '  ·  ' + settings.chimes.size + ' / ' + echoes.length,
      !ok
        ? t('unavailable')
        : site
          ? havens.includes(site)
            ? t('unlocked') + '  ·  ' + t('firstCall')
            : sanctuaries.includes(site)
              ? t(input.touch ? 'photoTouch' : 'photoDesktop')
              : t('unlocked')
          : settings.chimes.size === 1
            ? t('teachLumen')
            : quest.done()
              ? t('noHint')
              : name(note),
    )
    if (ok && bond?.up) levelNotice(bond)
  }
  if (!hostile() && traceWing(settings, p)) {
    audio.cue('ring', settings.wings === 3 ? 3 : 1)
    if (!save()) notice(t('unavailable'))
  }
  trialProgress()
  for (const [k, end] of Object.entries(quest.ready)) {
    const remain = end - clock
    if (remain > 0 || $(k).disabled) {
      $(k).disabled = remain > 0
      $(k).style.setProperty('--cool', Math.max(0, remain / quest.span[k]) * 360 + 'deg')
    }
  }
  spells.update(clock, dt, p)
}
function sky() {
  setHour(settings, settings.night ? 7 : 21)
  press('time', settings.night)
  savePreferences()
}
let ignoreBolt = false
const hostile = () => !!((duel.state.active && !duel.state.won) || duel.state.hunter)
function spiritEvent(kind, den) {
  const say = (en, zh) => (settings.zh ? zh : en)
  if (kind === 'cast' || kind === 'hit') {
    player.fire(kind === 'cast' ? 0xffcf7a : 0x89efff)
    audio.cue(kind === 'cast' ? 'choose' : 'bolt')
  } else if (kind === 'capture') {
    if (settings.trail === den.id) tracked = pinTrail(settings, null)
    field.event('friend')
    const ok = save()
    audio.cue('finish')
    player.flourish()
    notice(
      name(den) + ' · ' + t('joined'),
      ok ? rarityName(spiritTier(den.id), settings.zh) + ' · ' + t('bookPath') : t('unavailable'),
      3.5,
    )
  } else if (kind === 'kill') {
    notice(
      name(den) + say(' fell', ' 已被擊敗'),
      say('Returns in ' + returnDelay + ' s', returnDelay + ' 秒後重生'),
      2.6,
    )
    audio.cue('hit')
  } else if (kind === 'hook') audio.cue('star', 2)
  else if (kind === 'escape' || kind === 'miss') audio.cue('blocked')
}
function toggleRope() {
  if (mode !== 'play' || p.court) return
  if (!hud) show('hud', (hud = true))
  if (hostile() && !hunt.equipped) {
    audio.cue('blocked')
    return
  }
  duel.cancelFire()
  field.toggle()
}
function attack(kind) {
  if (mode !== 'play' || p.court) return
  if (kind === 'bolt') {
    if (!hostile() && hunt.fire(p, input.aiming(), input.touch)) {
      ignoreBolt = true
      duel.cancelFire()
      return
    }
  } else {
    if (hunt.equipped) hunt.cancel()
    if (kind !== 'ward') field.select(true)
  }
  duel.attack(kind, input)
}
function dodge() {
  if (mode === 'play' && !p.court && stamina.dodge(() => duel.state.dodge(p, input.read(0))))
    field.event('roll')
}
function loading(progress, label) {
  $('loadProgress').firstElementChild.style.transform = 'scaleX(' + progress + ')'
  display('loadLabel', t(label))
}
// Arrival grace leaves a short opportunity to change a mistaken destination.
const travelBlocked = () => !!settings.departure || (hostile() && duel.state.grace <= 0)
function travelReason() {
  if (!settings.departure) return t('inBattle')
  if (settings.departure === 'meet') return settings.zh ? '先和黎菈交談' : 'Meet Lyra first'
  if (settings.departure === 'doors') return settings.zh ? '先推開南門' : 'Open the south doors'
  return settings.zh ? '先走到長橋寶箱' : 'Reach the bridge chest'
}
function transfer(site, defeated = false) {
  if (!defeated && travelBlocked()) return
  if (mode === 'transfer' || !accessible(site)) return
  if (defeated || site !== expedition.place) expedition.stop()
  chamber.cancelRoute()
  transition('transfer', defeated)
  const cost = defeated ? defeatCost(settings.progress) : null
  if (cost) {
    stamina.reset()
    slots.save(settings, checkpoint(newPilot()), null)
  }
  transit = { site, defeated, cost, step: 0 }
  $('place').textContent = name(site)
  loading(0.12, 'crossing')
  // Request pointer lock during the gesture, never in a delayed frame.
  if (!defeated) input.lock()
}
function advanceTransfer() {
  const { site, defeated, cost } = transit
  if (transit.step === 0) {
    duel.clear()
    bag.clear()
    travel(p, site)
    // A new destination has its own interactable, even on the first frame.
    lastCast = -1
    $('hud').classList.remove('indoors')
    show('chimeHint', false)
    tracked = expedition.place || trailPoint(settings) || (site === village && tracked?.resident && !tracked.keeper && tracked) ||
      (site === sunpost && settings.mail?.phase === 'carrying' && sunpost) || streetArrival(settings, site, tracked) ||
      (site === threadTarget() ? null : threadTarget())
    hud = true
    localize()
    loading(0.4, 'crossing')
    transit.step++
    return
  }
  if (transit.step === 1) {
    if (!engine.buffer(p, true)) return
    loading(0.76, 'arrival')
    transit.step++
    return
  }
  if (transit.step === 2) {
    // Warm the destination camera, instancing and textures behind the veil.
    // Leave the clock and enemy wind-ups frozen until the next presented frame.
    spells.update(clock, 0, p)
    duel.update(0, input)
    treasure.update(0, p, settings.victories)
    bag.sync(0)
    wild.update(p, 0, clock)
    player.draw(0, false, {})
    started = restored = true
    views.capture()
    save()
    nextPicture = clock + 18
    loading(1, 'arrival')
    transit.step++
    return
  }
  transit = null
  adapt.reset()
  transition('play')
  audio.cue('choose')
  if (defeated) {
    const loss = [
      cost.coins && '−' + cost.coins + (settings.zh ? ' 金幣' : ' gold'),
      cost.xp && '−' + cost.xp + ' XP',
    ].filter(Boolean)
    notice(t('defeat'), loss.join(' · ') || t('safeReturn'), 4)
  } else notice(name(site), gates.includes(site) ? t('protection') : '', 2)
}
function takePhoto() {
  if (mode !== 'play' && mode !== 'paused') return
  const paused = mode === 'paused'
  photo ||= photoMode(
    engine,
    settings,
    () => {
      if (!photoPaused) return begin()
      transition('paused')
      $('takePhoto').focus({ preventScroll: true })
    },
    save,
  )
  photoPaused = paused
  transition('photo')
  photo.open()
}
let photoPaused = false
function wire() {
  function swapKit() {
    if (p.court) return
    rooms.cancel()
    duel.cancelFire()
    field.swap()
  }
  input = controls(canvas, p, {
    playing: () => mode === 'play',
    bag: toggleBag,
    packed: () => mode === 'pack',
    sip: (id) => bag.sip(id, mode === 'pack'),
    mapping: () => mode === 'map',
    pause: openManual,
    photo: takePhoto,
    cast,
    book: () => book(field.battle),
    bestiary: () => openRecords('bestiary'),
    awards: () => openRecords('awards'),
    combat: attack,
    rope: toggleRope,
    swap: swapKit,
    skip: () => !p.court && field.event('skip'),
    closeKey: (key) => {
      if (mode === 'listening') return fenSession.key(key)
      if (mode === 'title' && document.activeElement === document.body) {
        if (key === 'Enter' || key === 'NumpadEnter') begin()
        return
      }
      if (!folioModes.includes(mode) || document.activeElement === $('quality')) return
      const destination = {
        KeyG: 'book',
        KeyU: 'awards',
        KeyI: 'bestiary',
        KeyP: fromTitle ? 'guide' : 'paused',
      }[key]
      if (!destination) return
      if (mode === destination) closeModal()
      else if (key === 'KeyP') openManual()
      else if (key === 'KeyG') book(field.battle)
      else openRecords(destination)
    },
    dodge,
    locking: () => mode === 'transfer',
    slot(index) {
      const kind = field.spell(index)
      if (field.battle) attack(kind)
      else invoke(kind)
    },
    fly,
    view: changeView,
    map: atlas,
    trails: showTrails,
    time: sky,
    hud() {
      if (!input.touch) {
        if (hud) hunt.cancel()
        show('hud', (hud = !hud))
      }
    },
  })
  field = fieldUI(settings, hunt, input.touch, save, audio)
  actionButton('lasso', toggleRope)
  actionButton('kit', swapKit)
  for (let i = 1; i <= 3; i++) actionButton('reed' + i, () => organNote(i))
  for (const key of score) {
    const glyph = document.createElement('span')
    glyph.textContent = String(key)
    $('phrase').append(glyph)
  }
  click('nextStep', () => field.event('skip'))
  function training(stop) {
    if (stop && settings.departure) chamber.cancelRoute()
    if (!stop && p.court && !settings.opened.has('landing')) {
      settings.departure = settings.met?.includes('guide') ? 'doors' : 'meet'
      if (settings.departure === 'doors') chamber.guideTo('door')
    }
    field.reset(stop)
    pages.manual(input.touch)
  }
  click('training', () => training(!!settings.departure || !$('lesson').hidden))
  panel.addEventListener('keydown', (event) => {
    if (event.code === 'Escape' && !event.repeat && event.target.tagName !== 'SELECT') {
      event.preventDefault()
      event.stopPropagation()
      closeModal()
    }
  })
  click('resetRun', () => training(false))
  click('takePhoto', takePhoto)
  let priorMap
  function openCompanion(site) {
    priorMap = site
    den ||= sanctum(engine, settings, player.friend, {
      save,
      resetCharge() {
        duel.state.charge = 0
        duel.state.sunshield = 0
      },
      close() {
        if (priorMap) {
          locate(priorMap)
          $('trailTrack').focus({ preventScroll: true })
          return
        }
        book($('battlePage').getAttribute('aria-pressed') === 'true')
        $('friendTab').focus({ preventScroll: true })
      },
      track(site) {
        book(false)
        if (site) trackSpirit(site)
        else follow(quest.next(p))
      },
      sound() {
        audio.cue('star', 2)
      },
    })
    transition('den')
    den.open(site?.id)
  }
  click('friendTab', () => openCompanion())
  fieldGuide = spiritAtlas(settings, p, {
    select: renderAtlas,
    track: trackSpirit,
    travel: trackSpirit,
    visit: openCompanion,
  })
  click('atlasSpirits', () => renderAtlas(fieldGuide.initial()))
  click('openBag', toggleBag)
  click('showHero', () => {
    if (mode !== 'pack') return
    studio ||= wardrobe(engine, player.rider, settings, () => {
      transition('pack')
      $('showHero').focus({ preventScroll: true })
    })
    transition('portrait')
    studio.open()
  })
  for (const id of ['tonic', 'elixir']) actionButton(id, () => bag.sip(id))
  click('atlasLoot', () =>
    renderAtlas(
      chests.includes(tracked)
        ? tracked
        : chests.find((c) => !settings.opened.has(c.id)) || chests[0],
    ),
  )
  click('language', () => {
    settings.zh = !settings.zh
    const url = new URL(location.href)
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', settings.zh ? 'zh' : 'en')
      history.replaceState(null, '', url)
    }
    localize()
    savePreferences()
  })
  click('sound', toggleSound)
  click('time', sky)
  click('help', openManual)
  click('openBook', () => book(field.battle))
  click('read', () => book())
  click('battlePage', () => book(true))
  click('fieldPage', () => book())
  click('trackChime', () => {
    if ($('battlePage').getAttribute('aria-pressed') === 'true') {
      atlas()
      renderAtlas(gates[0])
    } else follow(quest.next(p))
  })
  actionButton('roll', dodge)
  for (const id of Object.keys(battleSpells)) actionButton(id, () => attack(id))
  click('atlasGates', () => renderAtlas(duel.state.active || gates[0]))
  click('atlasSites', () => renderAtlas(expedition.place || walking?.site || localLandmark(onMap()) || home))
  click('showResidents', () => {
    if (selected.resident) return renderAtlas(streetFocus(settings,p,tracked))
    const { actors } = streetLifeSim
    renderAtlas(actors.includes(tracked) ? tracked : actors.find(a=>a.activity!=='sleep') || actors[0])
  })
  click('streetView', () => {
    if (selected === village) renderAtlas(streetFocus(settings, p, tracked))
    else if (hosts.includes(selected) || selected?.resident) renderAtlas(village)
  })
  click('threadMark', followThread)
  for (const k of Object.keys(spellbook)) actionButton(k, () => invoke(k))
  click('pauseGame', openManual)
  click('enter', begin)
  click('journeySlot', openSaves)
  click('pauseSaves', openSaves)
  click('openMap', atlas)
  new ResizeObserver(fitTrailList).observe($('destinations'))
  new ResizeObserver(() => {
    if (mode === 'map' && !previewTrail && (gates.includes(selected) || chests.includes(selected)))
      paintChart()
  }).observe($('chart'))
  click('openStars', () => journal.open(expedition.pageFor(selected)))
  click('trailShortcut', showTrails)
  click('close', closeModal)
  click('chart', (e) => {
    const rect = $('chart').getBoundingClientRect()
    const d = (pin) =>
      Math.hypot(
        pin.x - (e.clientX - rect.left) / rect.width,
        pin.y - (e.clientY - rect.top) / rect.height,
      )
    const pin = pins.filter((pin) => d(pin) < 0.068).sort((a, b) => d(a) - d(b))[0]
    if (pin) renderAtlas(pin.site)
  })
  click('gateExtent', () => {
    fullWatch = !fullWatch
    paintChart()
  })
  click('zoomChart', () => {
    if (!sites.includes(selected)) return
    closeChart = !closeChart
    renderAtlas(selected)
  })
  function walkToPin() {
    expedition.stop()
    if (settings.trail) {
      pinTrail(settings, null)
      save()
    }
    tracked = selected
    walking = previewTrail
    const meters = walking ? Math.round(walking.length) : distance(selected)
    begin()
    audio.cue('choose')
    notice(name(selected), (walking ? (settings.zh ? '循路' : 'By trail') : t('target')) + '  ·  ' + meters + ' m', 2.5)
  }
  click('walkRoute', () => {
    if (!previewTrail) return
    if (walking?.site !== selected) return walkToPin()
    expedition.stop()
    walking = null
    if (tracked === selected) tracked = null
    begin()
    notice(name(selected), settings.zh ? '已取消引路' : 'Trail cleared', 1.8)
  })
  click('go', () => {
    if (selected?.resident) {
      if (awakeAt(selected,settings.hour)) follow(selected)
      return
    }
    if (hosts.includes(selected)) return follow(selected)
    if (chests.includes(selected)) {
      if (locked(selected, settings)) renderAtlas(gateFor(selected))
      else if (!settings.opened.has(selected.id)) follow(selected)
      return
    }
    if (accessible(selected)) {
      transfer(selected)
      return
    }
    walkToPin()
  })
  click('returnHome', () => {
    save()
    // The title has its own camera. Keep the player in the world and drop
    // momentum so returning to the menu cannot teleport or fling the rider.
    p.vx = p.vy = p.vz = 0
    restored = true
    started = false
    // Freeze the fight and its cooldowns while the title camera is showing.
    hud = true
    tracked = trailPoint(settings) || threadTarget() || seals.find((s) => !found.has(s.id)) || null
    localize()
    transition('title')
  })
  // Some platforms dismiss a native dialog without delivering a cancel event.
  // Ignore delayed close events from an older panel that has already reopened.
  panel.addEventListener('close', () => {
    if (!panel.open && panels.includes(mode)) closeModal()
  })
  panel.addEventListener('cancel', (e) => {
    e.preventDefault()
    closeModal()
  })
  $('quality').onchange = () => {
    $('resume').textContent = t(
      $('quality').value === quality ? (mode === 'guide' ? 'enter' : 'resume') : 'apply',
    )
  }
  click('resume', () => {
    if ($('quality').value === quality) {
      begin()
      return
    }
    settings.quality = $('quality').value
    if (savePreferences()) location.reload()
    else {
      settings.quality = quality
      $('quality').value = quality
      begin()
      notice(t('unavailable'))
    }
  })
  actionButton('fly', () => fly())
  actionButton('switch', changeView)
  // These actions can open a native dialog under the player's finger.
  // Cancel the compatibility click before replacing the touch target, or
  // one tap could both visit a spirit and confirm its invitation.
  for (const id of ['spell', 'activate']) {
    $(id).addEventListener(
      'touchstart',
      (event) => {
        event.preventDefault()
        cast()
      },
      { passive: false },
    )
    click(id, cast)
  }
  addEventListener('resize', () => {
    engine.resize()
    last = 0
  })
}
// The compass runs every frame. Avoid replacing text nodes until a value changes.
function display(id, value) {
  const el = $(id)
  if (el.textContent !== value) el.textContent = value
}
function trackingHint() {
  const district = districtAt(settings, p)
  if (district) {
    if (field.battle) return (input.touch ? '' : 'Tab · ') + t('kit') + ' · ' + t('fieldPage')
    const key = { blink: 1, bloom: 2, nova: 3 }[district.spell]
    return t(district.id + 'Hint') + '  ·  ' + (input.touch ? '' : key + '  ') + t(district.spell)
  }
  if (!tracked) return ''
  if (tracked === moonMint && distance(moonMint) < 22) {
    if (settings.mintBed?.[settings.night ? 'flower' : 'leaf']) {
      if (settings.night) return settings.zh ? '天亮後再來採葉' : 'Come back by day for leaves'
      return settings.zh ? '入夜後再來摘花' : 'Come back at night for flowers'
    }
    return settings.zh ? '沿石徑找水簾左側的紫色花叢' : 'Look for purple blooms left of the falls'
  }
  if (settings.chronicle && tracked === threadTarget())
    return tracked === abbey
      ? settings.zh
        ? '北境 · 落地敲鐘'
        : 'Land by the bell'
      : settings.zh
        ? '進入星鐘大殿'
        : 'Enter Starclock Hall'
  if (tracked.type === 'rumor') return rumorStatus(settings, denFor(tracked.owner))
  const note = tracked.type === 'chime' ? echoes[0] : echoes.includes(tracked) ? tracked : null
  if (note) {
    if (quest.visible(note)) return t('collectLight')
    return distance(note) <= 22 ? t(input.touch ? 'firstCall' : 'callDesktop') : ''
  }
  if (tracked.type === 'fly') {
    const offset = tracked.y - p.y
    return (
      (settings.zh ? '騎乘掃帚 · ' : 'Broom · ') +
      (offset > 2 ? '↑' : offset < -2 ? '↓' : '◆') +
      ' ' +
      Math.round(Math.abs(offset)) +
      ' m'
    )
  }
  if (tracked.type === 'bloom' || tracked.type === 'nova') {
    return (input.touch ? '' : tracked.type === 'bloom' ? '2  ·  ' : '3  ·  ') + t(tracked.type)
  }
  return ''
}
function skylineTip(site, following) {
  const { zh, signals } = settings
  // The needle already shows distance to the exact target. A second
  // distance to the centre is especially misleading on Frostveil's wings.
  if (following && !signals?.has(site.id)) {
    if (site === frostveil && settings.wings !== 3)
      return (zh ? '走過兩枚翼印' : 'Cross both wing inlays') + (settings.wings ? '  ·  1/2' : '  ·  0/2')
    return signalName(settings, site)
  }
  if (site === frostveil) return hostile() ? '' : frostHint(settings, p)
  if (!signals?.has(site.id)) return signalName(settings, site) + ' · ' + distance(site) + ' m'
  if (site === bay) return zh ? '星鯨已回應' : 'The whale answered'
  if (site === abbey) return objective(settings)
  if (site.id === 'lotusmere') return zh ? '祈願燈已放飛' : 'Wish lanterns released'
  if (site.id === 'sunfall') return zh ? '日輪已甦醒' : 'Sun wheel awakened'
  return (zh ? '天際巡禮' : 'Skyline trail') + ' · ' + trailCount(settings) + ' / 3'
}

function compass(guidance, route) {
  bearings(p.yaw)
  const following = guidance && guidance === expedition.point
  const lessonGoal =
    following ||
    guidance === village ||
    guidance?.type === 'path' ||
    guidance?.ground ||
    (guidance &&
      (settings.departure || (guidance === echoes[0] && settings.met?.includes('guide'))))
  const outer = skylineNear(p, 30)
  const findingKeeper = !guidance && tracked?.keeper
  const place = !following && !findingKeeper && (roomVicinity(p) || outer)
  $('hud').classList.toggle('atHall', !!place)
  const bend = !guidance && !place && route?.points[route.index]
  const s = place || (lessonGoal ? guidance : target())
  show('needle', !!s && !place)
  show('trailShortcut', settings.trail)
  if (s && !place) {
    const aim = (following && route?.points[0]) || bend || s
    const dx = relativeAngle(Math.atan2(aim.x - p.x, p.z - aim.z) - p.yaw)
    placeMarker($('needle'), clamp(31.83 * dx, -48, 48))
    display('needle', dx > 1.51 ? '▶' : dx < -1.51 ? '◀' : '◆')
  }
  if (s) {
    display(
      'goal',
      place
        ? name(s)
        : (lessonGoal && s.ground ? name(s.kind) : name(s)) + '  ·  ' +
          (bend ? Math.round(trailRemaining(route, p)) : distance(s)) + ' m',
    )
  } else display('goal', t('free'))
  const nearby = seals[inReach(p)]
  const speaker = !hostile() && streetSpeaker()
  const cutting = !hostile() && ripeMint(settings, p)
  const cache = nearbyChest(p, settings)
  const offer = !cutting && cache && !locked(cache, settings)
  const visitor = nearbyDen(settings, p, 4.8)
  const trading = nearShop(p) && !hostile() && !speaker
  const stop = hostile() ? null : stopAt(settings, p)
  if (rooms.cursor >= 0 && (stop !== organ || field.battle || hunt.equipped)) rooms.cancel()
  const playing = rooms.cursor >= 0
  show('reedScore', playing)
  if (playing) {
    const missed = $('reedScore').classList.contains('miss')
    display(
      'reedTitle',
      missed
        ? settings.zh
          ? '音符有誤 · 再試一次'
          : 'Try the phrase again'
        : settings.zh
          ? '依序彈奏'
          : 'Play the phrase',
    )
    const notes = $('phrase').children
    for (let i = 0; i < notes.length; i++) {
      const state = i < rooms.cursor ? 'heard' : i === rooms.cursor ? 'next' : ''
      if (notes[i].className !== state) notes[i].className = state
    }
  }
  const beacon =
    outer && !hostile() && (outer === bay || !settings.signals?.has(outer.id)) &&
    (outer !== frostveil || settings.wings === 3) && skylineNear(p, outer === frostveil ? 2.1 : 4.2)
  const patch = duel.state.habitats
  const desk = nearbyDesk()
  const prompt =
    speaker && ((speaker.keeper && speaker === tracked) || speaker === expedition.point) ? '' :
    desk ? (settings.skies?.has(desk.keeper.id)
      ? (settings.zh ? '仰望' : 'Look up · ') + desk.keeper.sign[+settings.zh]
      : name(desk)) :
    !hostile() && patch.objective(p)
      ? fieldNotes[patch.local.id].plant[+settings.zh]
      : beacon === bay && settings.signals?.has(bay.id)
      ? settings.zh
        ? '編寫星鯨之歌'
        : 'Write a whale song'
      : beacon
        ? signalName(settings, beacon)
        : !hostile() && atFlute(settings, p)
          ? settings.zh ? '吹響蘆哨' : 'Use the reed whistle'
          : !hostile() && byPost(settings, p) ? postPrompt(settings)
          : !hostile() && !walking && atSpringPost(p)
            ? settings.zh ? '查看虹泉路標' : 'Read the aqueduct sign'
            : (!hostile() && (windPrompt(settings, p) || springPrompt(settings, p) || starPrompt(settings, p, streetLifeSim.skyFlight) || farmAction(settings, p))) || hallAction(settings, stop, playing)
  const ready =
    prompt || offer || cutting || trading || speaker || visitor || (nearby && !found.has(nearby.id))
  const calling =
    !settings.departure &&
    !ready &&
    (!settings.trail || settings.trail === 'lumen') &&
    !settings.chimes.size &&
    !quest.visible(echoes[0]) &&
    !duel.state.hunter &&
    !p.flying &&
    distance(echoes[0]) <= 10
  const tip =
    settings.departure === 'road' && guidance
      ? ''
      : expedition.asleep && !hostile()
        ? name(expedition.asleep) + '  ·  ' + shift(expedition.asleep)
      : outsideDoor(p) && !hostile()
        ? settings.zh
          ? '穿過南門進入星鐘大殿'
          : 'Walk through to Starclock Hall'
        : outer && !beacon && !desk && !findingKeeper
          ? skylineTip(outer, following && expedition.place === outer)
          : playing
            ? ''
            : byPost(settings, p, 29) && !prompt && !speaker
              ? settings.zh ? '沿廊道走到翼形信箱' : 'Walk inside to the winged post box'
              : atFlute(settings, p, 29) && !prompt && !speaker && !hostile()
                ? settings.zh ? '走到亭裡的蘆哨台' : 'Find the reed whistle inside the hide'
                : (!hostile() && !prompt && !speaker && clock >= noticeEnd &&
                    ((!walking && (windHint(settings, p) || springHint(settings, p))) || fieldHint(settings, patch.local, p) ||
                     (!streetLifeSim.skyFlight && stargazeHint(settings, p)) || farmHint(settings, p))) ||
                  hallHint(settings, p, stop, input.touch, field.battle) || trackingHint()
  show('chimeHint', (calling && !$('nova').disabled) || !!tip)
  if (tip || calling) display('chimeHint', tip || t(input.touch ? 'firstCall' : 'callDesktop'))
  $('nova').classList.toggle('calling', calling)
  show('activate', ready)
  if (ready) {
    const action = $('activate')
    const tier = offer ? cache.tier : ''
    if (action.dataset.tier !== tier) {
      action.dataset.tier = tier
      action.style.setProperty('--tier', offer ? rarityColor(tier) : 'var(--gold)')
    }
    display('chestTier', offer ? rarityName(tier, settings.zh) : '')
    display(
      'actionName',
      prompt ||
        (cutting && !offer && cutting.action[+settings.zh]) ||
        (speaker && !offer && (speaker.resident
          ? settings.zh ? '和' + speaker.zh + '交談' : 'Talk to ' + speaker.en
          : talkPrompt(speaker, settings.zh))) ||
        (trading && !offer
          ? shop.prompt(p, tracked?.id)
          : visitor && !offer && !speaker
            ? t(
                { offer: 'greeting', active: 'trial', ready: 'invite' }[phaseOf(settings, visitor)],
              ) + name(visitor)
            : t(offer ? 'openChest' : 'activate')),
    )
  }
  if (clock >= noticeEnd) $('notice').classList.remove('visible')
}
const adapt = frameBudget()
// Watch actual targets and pursuers, never the background model batches.
let previousFocus, previousHunter, previousGate
function observeMonsters() {
  const { focus, hunter, active, enemies } = duel.state
  let discovered = false
  if (focus && focus !== previousFocus) discovered = recordMonster(settings, focus)
  if (hunter && hunter !== previousHunter)
    discovered = recordMonster(settings, hunter) || discovered
  if (active && active !== previousGate) {
    for (const foe of enemies) {
      if (foe.alive && foe.gate === active && !foe.returning) {
        discovered = recordMonster(settings, foe) || discovered
      }
    }
  }
  previousFocus = focus
  previousHunter = hunter
  previousGate = active
  if (discovered) save()
}
function frame(now) {
  frameId = requestAnimationFrame(frame)
  if (document.hidden) return
  if (mode === 'listening') {
    if (!last || now - last >= 1000 / 30) {
      streetLifeSim.chime = fenSession.update(last ? clamp((now - last) / 1000, 0, 0.14) : 0, player)
      last = now
    }
    return
  }
  if (mode === 'photo') {
    photo.draw()
    return
  }
  if (mode === 'song') {
    if (!last || now - last >= 1000 / 30) {
      const dt = last ? clamp((now - last) / 1000, 0, 0.14) : 0
      player.watchBay(dt, bay, desk.update(dt))
      last = now
    }
    return
  }
  if (mode === 'story' && (chamber.speaker || neighbors.speaker)) {
    // Keep the speaker breathing while the simulation and the clock are paused.
    if (!last || now - last >= (engine.low ? 1000 / 20 : 1000 / 30)) {
      player.converse(
        last ? clamp((now - last) * 0.001, 0, 0.1) : 0,
        chamber.speaker || neighbors.speaker,
        chamber.reaction || neighbors.reaction || dialogue.reaction,
      )
      last = now
    }
    return
  }
  if (mode === 'portrait' || mode === 'den') {
    if (now - last >= 1000 / 30) {
      const viewer = mode === 'den' ? den : studio
      viewer.draw(clamp((now - last) / 1000, 0, 0.1))
      last = now
    }
    return
  }
  if (mode === 'transfer') {
    advanceTransfer()
    return
  }
  const play = mode === 'play'
  if (last && !play && mode !== 'title') return
  const elapsed = last ? now - last : 0
  if (last && elapsed < (play ? 6 : 32)) return
  last = now
  const dt = clamp(elapsed * 0.001, 0, 0.14)
  let state
  if (play) {
    tickDay(settings, dt)
    const minute = Math.floor(settings.hour * 60 + 1e-7)
    if (minute !== lastMinute) {
      lastMinute = minute
      display('valeTime', dial(settings.hour))
      $('valeTime').classList.toggle('night', settings.night)
      press('time', settings.night)
    }
  }
  if (play && p.court) {
    clock += dt
    state = input.read(dt)
    if (turnToDoor && Math.abs(relativeAngle(p.yaw - turnToDoor.last)) > 0.001) turnToDoor = null
    if (turnToDoor) {
      const t = Math.min(1, (turnToDoor.elapsed += dt) / 0.84)
      turnToDoor.last = p.yaw = turnToDoor.from + turnToDoor.delta * t * t * (3 - 2 * t)
      if (t === 1) turnToDoor = null
    }
    stamina.update(p, state, dt, false)
    walkInCourt(p, state, dt)
    firstDeparture(p, settings, dt)
    if (crossesCourtDoor(p)) {
      switchCourt(false, undefined, true)
      return player.draw(dt, false, state)
    }
    duel.vitals()
    bag.sync(dt)
    bearings(p.yaw)
    chamber.prompt()
    if (hud) miniMap.update(dt)
    if (clock >= noticeEnd) $('notice').classList.remove('visible')
    audio.update(Math.hypot(p.vx, p.vz) * 0.22, state.fast)
    if (elapsed && quality === 'auto') adapt(elapsed, engine)
  } else if (play) {
    clock += dt
    state = input.read(dt)
    if (skyTurn && (Math.abs(relativeAngle(p.yaw - skyTurn.x)) > 0.001 ||
        Math.abs(p.pitch - skyTurn.y) > 0.001 || distance(skyTurn.site) > 32)) skyTurn = null
    if (skyTurn) {
      const k = Math.min(1, (skyTurn.elapsed += dt) / 0.98)
      const u = k * k * (3 - 2 * k)
      skyTurn.x = p.yaw = skyTurn.from + skyTurn.delta * u
      skyTurn.y = p.pitch = skyTurn.pitch + skyTurn.rise * u
      if (k === 1) skyTurn = null
    }
    // Keep the spell useful even at full stick deflection or while sprinting.
    if (quest.boosted(clock)) state.bloom = state.fast = true
    state.aim = input.aiming()
    state.firing = input.fireHeld() || hunt.equipped
    previous.x = p.x
    previous.y = p.y
    previous.z = p.z
    previous.flying = p.flying
    const wasLanding = p.landing
    stamina.update(p, state, dt, duel.state.roll > 0)
    duel.state.steer(p, state, dt)
    p.gateLocked = hostile()
    slideAtGate(p, previous)
    if (crossesCourtDoor(p)) {
      switchCourt(true, undefined, true)
      return player.draw(dt, false, state)
    }
    if (wasLanding && !p.landing) audio.cue('land')
    if (!input.fireHeld()) ignoreBolt = false
    duel.update(
      dt,
      input,
      ignoreBolt || hunt.equipped || (!hostile() && hunt.locked && input.aiming()),
    )
    if (mode === 'transfer') return
    const raysArriving = streetLifeSim.skyFlight
    const local = duel.state.habitats.local
    streetLifeSim.update(settings.hour, p, dt, engine.world, !!tracked?.resident && !tracked.keeper, local)
    if (seeking) {
      if (tracked !== seeking.home) seeking = null
      else if (distance(seeking.home) < 28 && streetLifeSim.present[0]?.keeper === seeking) {
        tracked = streetLifeSim.present[0]
        walking = seeking = null
      }
    } else if (tracked?.keeper && !streetLifeSim.present.includes(tracked)) {
      seeking = tracked.keeper
      tracked = seeking.home
    }
    if (local?.witnessed) {
      local.witnessed = false
      const job = fieldNotes[local.id]
      audio.cue('finish', 1)
      notice(job.title[+settings.zh], save() ? job.steps[2][+settings.zh] : t('unavailable'), 3.6)
    }
    if (!raysArriving && streetLifeSim.skyFlight && !hostile()) moonCall(duel.state.wildlife)
    if (streetLifeSim.caller && !hostile()) {
      if (streetLifeSim.caller.id === 'bram') feedFlock(duel.state.wildlife)
      else rangerCall(streetLifeSim.caller, duel.state.wildlife, audio)
    }
    if (tracked?.resident && tracked.activity === 'sleep') {
      const hours = shift(tracked)
      notice(name(tracked), (settings.zh ? '已收工 · ' : 'Off duty · ') + hours)
      tracked = null
    }
    observeMonsters()
    treasure.update(dt, p, settings.victories)
    bag.sync(dt)
    progress(dt)
    wild.update(p, dt, clock)
    if (hostile() && hunt.equipped) hunt.cancel()
    hunt.update(p, dt, input.aiming(), input.touch)
    field.update(dt, p, hostile(), input.aiming(), state.forward || state.right)
    const lessonPath = field.guide(
      p,
      quest.visible(echoes[0]),
      echoes[0],
      chests[0],
      village,
      dens[0],
      duel.state.wildlife,
    )
    if (expedition.site) advanceExpedition()
    const townGoal = isStreetGoal(tracked)
    if (walking) {
      if (walking.site !== tracked) walking = null
      else {
        walking = advanceTrail(walking, p, clock)
        if (!walking && accessible(tracked)) tracked = null
      }
    }
    const path = walking && !p.flying && !p.landing && !hostile() ? walking : null
    const bend = path?.points[path.index]
    const localGoal = !walking && !tracked?.keeper && !hostile() &&
      (expedition.point || nextSluice(settings, p)?.point)
    const directed = walking || townGoal || tracked?.resident || tracked === moonMint || tracked === falls ||
      tracked === sunpost || tracked === mistfen || tracked === orchard || tracked === moonsail || tracked === aqueduct || tracked === cloudloom || expedition.site || localGoal
    const guidance = directed && !settings.departure ? null : lessonPath
    const turns = approach(p, !guidance && expedition.point && localGoal, clock)
    if (
      hud &&
      settings.departure !== 'meet' &&
      (guidance || settings.trail || directed) &&
      !duel.state.active &&
      !duel.state.hunter
    )
      lightPath.update(
        p,
        guidance || localGoal || bend || (townGoal ? streetStep(p, tracked) : tracked),
        reducedMotion.matches ? 0 : clock,
        dt,
        turns,
      )
    else lightPath.hide()
    compass(guidance || localGoal, turns || path)
    if (hud) miniMap.update(dt, guidance || localGoal || target(), guidance ? null : turns || path)
    audio.update(Math.hypot(p.vx, p.vz) * 0.32, state.fast)
    ambient ||= audio.layer(ambience)
    ambient?.(p, clock, duskAt(settings.hour))
    if (elapsed && quality === 'auto') adapt(elapsed, engine)
  }
  player.draw(dt, atTitle(), state || {})
  if (play) {
    if (clock >= nextPicture && !hostile()) {
      nextPicture = clock + 18
      views.capture(true)
    }
    if (clock >= nextSave) {
      nextSave = clock + 5
      if (moved() || views.image !== slots.info.preview) save()
    }
  } else if (mode === 'paused') {
    // Only one frame is presented while paused. Use that exact frame for
    // the card even if the player immediately selects a different journey.
    views.capture()
    if (views.image !== slots.info.preview) save()
  }
}
function failure() {
  cancelAnimationFrame(frameId)
  transition('failed')
  show('failure', true)
}
localize()
audio.setEnabled(settings.sound)
canvas.addEventListener('webglcontextlost', failure)
const builder = buildRealm(canvas, quality, settings, streetLifeSim)
function prepare(now) {
  try {
    if (mode !== 'loading') return
    if (!engine) {
      // Keep the progress indicator moving during terrain work. A faster
      // device can finish multiple strips without paying a frame per strip.
      const deadline = performance.now() + 12
      let result
      do {
        result = builder.next()
      } while (!result.done && performance.now() < deadline)
      if (result.done) engine = result.value
      loading(
        result.done ? 0.9 : result.value,
        engine ? 'warming' : result.value < 0.51 ? 'building' : 'preparing',
      )
    } else if (!player) {
      spells = resonance(engine, quest, settings)
      player = observer(engine, settings, p)
      duel = duels(
        engine,
        p,
        settings,
        player,
        audio,
        t,
        notice,
        save,
        () => transfer(home, true),
        () => field?.event('hunt'),
      )
      streetLifeSim.habitats = duel.state.habitats
      wild = wildSpirits(engine, settings)
      hunt = snare(engine, settings, wild, spiritEvent)
      lightPath = starlight(engine)
      approach = lastMile(engine.world)
      treasure = chestArt(engine, chests, settings.opened)
      treasure.update(0, p, settings.victories)
      restored = restoreCheckpoint(p, slots.info.position, engine.world)
      if (restored && !settings.gear.broom && p.flying) flightMode(p, false)
      if (restored) {
        treasure.update(0, p, settings.victories)
        localize()
      }
      bag = satchel(settings, duel.state, {
        stamina,
        save() {
          localize()
          return save()
        },
        locate,
        cue: (...args) => audio.cue(...args),
        close: closeModal,
      })
      bag.sync(0)
      loading(0.93, 'warming')
    } else if (!input) {
      if (restored && !engine.buffer(p, true))
        return void (frameId = requestAnimationFrame(prepare))
      prepareAtlas()
      wire()
      // Warm the nearby patrol batches before presenting the start screen.
      // Use the same zero-time pass as fast travel so nothing can attack.
      duel.update(0, input)
      player.draw(0, false, {})
      views.capture()
      loading(1, 'warming')
    } else {
      transition('title')
      frame(now)
      return
    }
    frameId = requestAnimationFrame(prepare)
  } catch (error) {
    failure()
    console.error(error)
  }
}
loading(0.02, 'building')
frameId = requestAnimationFrame(prepare)
