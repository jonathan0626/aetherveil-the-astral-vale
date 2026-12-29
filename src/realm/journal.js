import { readChronicle } from './chronicle.js'
import { readPrelude } from './first-light.js'
import { readFavors } from './market-favors.js'
import { readFieldwork } from './habitat-data.js'
import { readMint } from './mint-site.js'
import { readMail } from './dawn-mail.js'
import { rememberFen } from './fen-watch.js'
import { readChart } from './star-watch.js'
import { readSluices } from './prism-springs.js'
import { readWeave } from './windweave.js'
import { readSkies } from './star-trails.js'
import { readHarvest } from './orchard-life.js'
import { readHour, dark } from './daylight.js'
import { readHalls } from './hall-quests.js'
import { readLesson } from './lessons.js'
import { readTrail } from './trails.js'
import { readTasks } from './encounters.js'
import { spirits, readBond, readRoster, unlocked } from './bond.js'
import { readProgress } from './progression.js'
import { readAchievements } from './achievements.js'
import { readPack } from './treasure.js'
import { seals, landmarks, gates, havens, sanctuaries, districts, skyline } from './valley.js'
import { echoes } from './journey.js'

const storageKey = 'magic-park:vale:1'
export function readJournal(storage, defaultLanguage, key = storageKey) {
  let data
  try {
    data = JSON.parse(storage.getItem(key))
  } catch {}
  const ids = Array.isArray(data?.found) ? data.found : []
  const known = (list, key) =>
    new Set(
      list.filter((s) => Array.isArray(data?.[key]) && data[key].includes(s.id)).map((s) => s.id),
    )
  const chimes = known(echoes, 'chimes')
  const found = new Set(seals.filter((s) => ids.includes(s.id)).map((s) => s.id))
  // Before encounters, landmarks were the entire ownership record. Migrate
  // once, then trust only the explicit list, including an empty list.
  const friends =
    data && !Object.hasOwn(data, 'friends')
      ? new Set(
          spirits
            .filter((d) => !d.rare && (d.id === 'lumen' ? chimes.size > 0 : found.has(d.site)))
            .map((d) => d.id),
        )
      : known(spirits, 'friends')
  const victories = known(gates, 'victories')
  const places = known([...landmarks, ...gates], 'places')
  // Older journals recorded clearing a gate but never its first visit.
  // A new save can have a ranged victory without an activated pad.
  if (data?.visitVersion == null) for (const id of victories) places.add(id)
  const photos = known(sanctuaries, 'photos')
  for (const id of photos) if (!places.has(id)) photos.delete(id)
  const awakened = known(districts, 'awakened')
  for (const id of awakened) if (!places.has(id)) awakened.delete(id)
  const signals = known(skyline, 'signals')
  for (const id of signals) if (!places.has(id)) signals.delete(id)
  const wings = places.has('frostveil') && !signals.has('frostveil') && [1, 2, 3].includes(data?.wings)
    ? data.wings
    : 0
  const voices = known(havens, 'voices')
  for (const id of voices) if (!places.has(id)) voices.delete(id)
  const roster = readRoster(data?.roster, { friends, victories })

  const settings = {
    ...readPrelude(data),
    ...readHalls(data),
    ...readChronicle(data?.chronicle, signals),
    ...readPack(data, victories),
    ...readAchievements(data, victories),
    lesson: readLesson(
      data?.lesson,
      !!(found.size || friends.size || data?.opened?.length),
      data?.lessonPlan ?? 1,
    ),
    progress: readProgress(data?.progress),
    found,
    friends,
    roster,
    chimes,
    drake: readBond(data?.drake, chimes.size, unlocked({ friends }, roster.selected)),
    places,
    ...(photos.size ? { photos } : {}),
    ...(signals.size ? { signals } : {}),
    ...(wings ? { wings } : {}),
    ...(voices.size ? { voices } : {}),
    ...(awakened.size ? { awakened } : {}),
    victories,
    zh: typeof data?.zh === 'boolean' ? data.zh : defaultLanguage.startsWith('zh'),
    sound: data?.sound !== false,
    ...(Number.isFinite(data?.hour) ? { hour: readHour(data) } : {}),
    night: dark(readHour(data)),
    quality: ['high', 'low'].includes(data?.quality) ? data.quality : 'auto',
  }
  readFavors(settings, data?.favors)
  readFieldwork(settings, data?.fieldwork)
  readMint(settings, data?.mintBed)
  readMail(settings, data?.mail)
  rememberFen(settings, data?.fen)
  readHarvest(settings, data?.harvest)
  readChart(settings, data?.chart, data?.rayName)
  readSluices(settings, data?.sluices)
  readWeave(settings, data?.windweave)
  if (friends.has('silkmoth') && victories.has('gale') &&
      (data?.satchel === 'stitched' || data?.satchel === 'delivered')) settings.satchel = data.satchel
  settings.tasks = readTasks(data?.tasks, friends, settings)
  settings.trail = readTrail(data?.trail, settings.tasks, friends)
  readSkies(settings, data?.skies)
  return settings
}
export function encodeJournal(settings) {
  // Only journals with victories need the migration marker. Renaming a
  // legacy save passes raw arrays here, leaving its migration pending.
  const data = settings.victories?.size ? { ...settings, visitVersion: 1 } : settings
  return JSON.stringify(data, (_, v) => (v instanceof Set ? [...v] : v))
}
export function saveJournal(storage, settings, key = storageKey) {
  try {
    storage.setItem(key, encodeJournal({ ...settings, lessonPlan: 2 }))
    return true
  } catch {
    return false
  }
}
