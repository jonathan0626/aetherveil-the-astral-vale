import { qualities } from './view/pacing.js'

// Keep local progress independent of the renderer and private browsing settings.
const KEY = 'magic-park:pilot:1'
export function pilotData(storage, defaultLang = 'en') {
  let data = {}
  try {
    data = JSON.parse(storage.getItem(KEY)) || {}
  } catch {}
  const valid = (n) => Number.isFinite(n) && n > 0
  const profile = {
    lang: ['en', 'zh'].includes(data.lang) ? data.lang : defaultLang,
    night: data.night !== false,
    sound: data.sound !== false,
    quality: qualities.includes(data.quality) ? data.quality : 'auto',
    best: Object.fromEntries(
      Object.entries(data.best || {}).filter(
        ([key, value]) => ['orbit', 'weave', 'comet'].includes(key) && valid(value),
      ),
    ),
    explored: data.explored === true,
    save() {
      try {
        storage.setItem(KEY, JSON.stringify(this))
        return true
      } catch {
        return false
      }
    },
    record(id, time) {
      if (
        !['orbit', 'weave', 'comet'].includes(id) ||
        !valid(time) ||
        time >= (this.best[id] ?? Infinity)
      )
        return false
      this.best[id] = time
      this.save()
      return true
    },
  }
  return profile
}
export function clock(time) {
  const hundredths = Math.floor(Math.max(0, time) * 100 + 1e-8)
  const pad = (n) => String(n).padStart(2, '0')
  return (
    pad(Math.floor(hundredths / 6000)) +
    ':' +
    pad(Math.floor(hundredths / 100) % 60) +
    '.' +
    pad(hundredths % 100)
  )
}
