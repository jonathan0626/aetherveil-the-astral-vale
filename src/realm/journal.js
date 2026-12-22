import { seals } from './valley.js'

const storageKey = 'magic-park:vale:1'
export function readJournal(storage, defaultLanguage) {
  let data
  try {
    data = JSON.parse(storage.getItem(storageKey))
  } catch {}
  const ids = Array.isArray(data?.found) ? data.found : []
  return {
    found: new Set(seals.filter((s) => ids.includes(s.id)).map((s) => s.id)),
    zh: typeof data?.zh === 'boolean' ? data.zh : defaultLanguage.startsWith('zh'),
    sound: data?.sound !== false,
    night: data?.night === true,
    quality: ['high', 'low'].includes(data?.quality) ? data.quality : 'auto',
  }
}
export function saveJournal(storage, settings) {
  try {
    storage.setItem(storageKey, JSON.stringify({ ...settings, found: [...settings.found] }))
    return true
  } catch {
    return false
  }
}
