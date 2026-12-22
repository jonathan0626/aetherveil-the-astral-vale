import { readBond, readRoster, unlocked } from './bond.js'
import { readProgress } from './progression.js'
import { readPack } from './treasure.js'
import { seals, landmarks, gates } from './valley.js'
import { echoes } from './journey.js'

const storageKey = 'magic-park:vale:1'
export function readJournal(storage, defaultLanguage) {
  let data
  try {
    data = JSON.parse(storage.getItem(storageKey))
  } catch {}
  const ids = Array.isArray(data?.found) ? data.found : []
  const known = (list, key) =>
    new Set(
      list.filter((s) => Array.isArray(data?.[key]) && data[key].includes(s.id)).map((s) => s.id),
    )
  const chimes = known(echoes, 'chimes')
  const found = new Set(seals.filter((s) => ids.includes(s.id)).map((s) => s.id))
  const roster = readRoster(data?.roster, { found, chimes })
  const victories = known(gates, 'victories')
  return {
    ...readPack(data, victories),
    progress: readProgress(data?.progress),
    found,
    roster,
    chimes,
    drake: readBond(data?.drake, chimes.size, unlocked({ chimes, found }, roster.selected)),
    places: known(landmarks, 'places'),
    victories,
    zh: typeof data?.zh === 'boolean' ? data.zh : defaultLanguage.startsWith('zh'),
    sound: data?.sound !== false,
    night: data?.night === true,
    quality: ['high', 'low'].includes(data?.quality) ? data.quality : 'auto',
  }
}
export function saveJournal(storage, settings) {
  try {
    storage.setItem(
      storageKey,
      JSON.stringify(settings, (_, v) => (v instanceof Set ? [...v] : v)),
    )
    return true
  } catch {
    return false
  }
}
