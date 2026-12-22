import { readLesson } from './lessons.js'
import { readTrail } from './trails.js'
import { readTasks } from './encounters.js'
import { spirits, readBond, readRoster, unlocked } from './bond.js'
import { readProgress } from './progression.js'
import { readPack } from './treasure.js'
import { seals, landmarks, gates } from './valley.js'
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
  const roster = readRoster(data?.roster, { friends })
  const victories = known(gates, 'victories')
  const tasks = readTasks(data?.tasks, friends, { found, chimes, victories })
  return {
    ...readPack(data, victories),
    lesson: readLesson(data?.lesson, !!(found.size || friends.size || data?.opened?.length)),
    progress: readProgress(data?.progress),
    found,
    friends,
    tasks,
    trail: readTrail(data?.trail, tasks, friends),
    roster,
    chimes,
    drake: readBond(data?.drake, chimes.size, unlocked({ friends }, roster.selected)),
    places: known(landmarks, 'places'),
    victories,
    zh: typeof data?.zh === 'boolean' ? data.zh : defaultLanguage.startsWith('zh'),
    sound: data?.sound !== false,
    night: data?.night === true,
    quality: ['high', 'low'].includes(data?.quality) ? data.quality : 'auto',
  }
}
export function encodeJournal(settings) {
  return JSON.stringify(settings, (_, v) => (v instanceof Set ? [...v] : v))
}
export function saveJournal(storage, settings, key = storageKey) {
  try {
    storage.setItem(key, encodeJournal(settings))
    return true
  } catch {
    return false
  }
}
