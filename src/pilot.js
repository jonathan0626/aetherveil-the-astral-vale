import { qualities } from './view/pacing.js'
import { courses } from './flight/routes.js'

export const pilotKey = 'magic-park:pilot:1'
const ringCounts = new Map(courses.map((c) => [c.id, c.rings.length]))
const validTime = (n) => Number.isFinite(n) && n > 0

// Splits are cumulative hundredths from one lap. Never combine times from different runs.
function validSplits(id, seconds, times) {
  return (
    Array.isArray(times) &&
    times.length === ringCounts.get(id) &&
    times.every((v, i) => Number.isSafeInteger(v) && v > (i ? times[i - 1] : 0)) &&
    times.at(-1) / 100 === seconds
  )
}
function mergeRun(p, id, time, splits) {
  if (!ringCounts.has(id) || !validTime(time)) return false
  const improved = time < (p.best[id] ?? Infinity)
  if (improved) {
    p.best[id] = time
    delete p.splits[id]
  }
  if (time === p.best[id] && !p.splits[id] && validSplits(id, time, splits)) {
    p.splits[id] = splits.slice()
  }
  return improved
}

export function pilotData(storage, defaultLang = 'en') {
  function read() {
    try {
      return JSON.parse(storage?.getItem(pilotKey)) || {}
    } catch {
      return {}
    }
  }
  function settings(data) {
    return {
      lang: ['en', 'zh'].includes(data.lang) ? data.lang : defaultLang,
      night: data.night !== false,
      sound: data.sound !== false,
      quality: qualities.includes(data.quality) ? data.quality : 'auto',
    }
  }
  // A second tab can save a faster lap or finish the star hunt while this
  // one is open. Reconcile before every write, and change only edited settings.
  const initial = read(),
    local = settings(initial)
  const p = {
    ...local,
    best: {},
    splits: {},
    explored: false,
    refresh() {
      mergeProgress(read())
    },
    save() {
      const latest = read()
      mergeProgress(latest)
      const prefs = settings(latest)
      for (const k of Object.keys(local)) {
        if (p[k] !== local[k]) prefs[k] = p[k]
      }
      try {
        storage.setItem(
          pilotKey,
          JSON.stringify({ ...prefs, best: p.best, splits: p.splits, explored: p.explored }),
        )
        Object.assign(local, settings(p))
        return true
      } catch {
        return false
      }
    },
    record(id, time, splits) {
      p.refresh()
      const previous = p.splits[id]
      const improved = mergeRun(p, id, time, splits)
      if (improved || previous !== p.splits[id]) p.save()
      return improved && p.best[id] === time
    },
  }
  function mergeProgress(data) {
    if (data.explored === true) p.explored = true
    for (const id of ringCounts.keys()) mergeRun(p, id, data.best?.[id], data.splits?.[id])
  }
  mergeProgress(initial)
  return p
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
