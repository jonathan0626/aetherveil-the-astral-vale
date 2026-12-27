import { courtSpawn } from './checkpoint.js'
import { encodeJournal, readJournal } from './journal.js'

// Slot 01 keeps the original key, including saves from before the tutorial.
const keys = [1, 2, 3].map((number) => 'magic-park:vale:' + number)
const selected = 'magic-park:vale:active'
const preferenceKey = 'magic-park:vale:preferences'
const preferences = ({ quality, zh, sound, hour }) => ({ quality, zh, sound, hour })

export function journeyName(text) {
  if (typeof text !== 'string') return ''
  const clean = text
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu, '')
    .trim()
    .replace(/\s+/gu, ' ')
  return Array.from(clean).slice(0, 24).join('').trimEnd()
}

// Never treat arbitrary storage values as image URLs. A small local still is
// optional, and can be dropped if the browser runs out of storage space.
export function validPreview(value) {
  return (
    typeof value === 'string' &&
    value.length <= 64000 &&
    /^data:image\/(?:webp|jpeg);base64,[a-zA-Z0-9+/]+={0,2}$/.test(value)
  )
}
function decode(raw) {
  try {
    const data = JSON.parse(raw)
    if (data && typeof data === 'object' && !Array.isArray(data)) return data
  } catch {}
  return {}
}
export function slotInfo(raw) {
  const data = decode(raw)
  return {
    name: journeyName(data.name),
    preview: validPreview(data.preview) ? data.preview : null,
    position: data.position,
    savedAt: data.savedAt,
  }
}

export function journeys(storage) {
  function list() {
    try {
      return keys.map((key, i) => ({ key, number: i + 1, raw: storage.getItem(key) }))
    } catch {
      return null
    }
  }
  const entries = list()
  let active
  try {
    active = storage.getItem(selected)
  } catch {}
  const occupied = entries?.filter((row) => row.raw !== null) || []
  const current = occupied.find((row) => row.key === active)?.key || occupied[0]?.key || keys[0]
  // Bind this game instance to its loaded revision. An old tab must never
  // restore a deleted journey or overwrite a newer one in the same slot.
  let revision = entries?.find((row) => row.key === current)?.raw
  let info = slotInfo(revision)
  const unchanged = (entry) =>
    entries && keys.includes(entry?.key) && storage.getItem(entry.key) === entry.raw

  function readSettings(language) {
    // Start from the same revision as the slot metadata. A legacy journey,
    // even one without a position, takes precedence over the title defaults.
    let raw = revision
    if (raw === null) {
      try {
        const stored = storage.getItem(preferenceKey)
        if (stored) raw = JSON.stringify(preferences(decode(stored)))
      } catch {}
    }
    return readJournal({ getItem: () => raw }, language)
  }

  function write(entry, data, allowPreviewLoss = true) {
    try {
      if (!unchanged(entry) || (entry.key === current && entry.raw !== revision)) return false
      let next = encodeJournal(data)
      try {
        storage.setItem(entry.key, next)
      } catch (error) {
        if (
          !allowPreviewLoss ||
          !data.preview ||
          error?.name !== 'QuotaExceededError' ||
          !unchanged(entry)
        )
          return false
        next = encodeJournal({ ...data, preview: undefined })
        storage.setItem(entry.key, next)
      }
      if (storage.getItem(entry.key) !== next) return false
      if (entry.key === current) {
        revision = next
        info = slotInfo(next)
      }
      return true
    } catch {
      return false
    }
  }

  function save(settings, position = info.position, preview = info.preview) {
    return write(
      { key: current, raw: revision },
      {
        ...settings,
        lessonPlan: 2,
        name: info.name || undefined,
        position,
        preview: validPreview(preview) ? preview : undefined,
        savedAt: Date.now(),
      },
    )
  }

  function savePreferences(settings) {
    const entry = { key: current, raw: revision }
    const prefs = preferences(settings)
    if (revision != null) {
      // Changing a title option does not count as another gameplay save.
      // Preserve the most recent checkpoint, name, snapshot and timestamp.
      return write(entry, { ...decode(revision), ...prefs, night: settings.night }, false)
    }
    // Browsing the title before starting a game must not occupy slot 01.
    try {
      if (!unchanged(entry)) return false
      const next = JSON.stringify(prefs)
      storage.setItem(preferenceKey, next)
      return storage.getItem(preferenceKey) === next
    } catch {
      return false
    }
  }

  function rename(entry, text) {
    const name = journeyName(text)
    if (!name || !entry?.raw) return false
    // Editing another journey's name never changes its time, location, or
    // gameplay schema, including properties introduced by a newer client.
    return write(entry, { ...decode(entry.raw), name })
  }

  function select(entry, { quality, zh, sound }, text) {
    // An empty slot starts with preferences only. No XP, equipment, flags
    // or opened chests from the other journey cross this boundary.
    let fresh
    try {
      if (!unchanged(entry)) return false
      if (entry.raw === null) {
        fresh = JSON.stringify({
          name: journeyName(text) || undefined,
          quality,
          zh,
          sound,
          lesson: 0,
          position: courtSpawn,
          savedAt: Date.now(),
        })
        storage.setItem(entry.key, fresh)
        if (storage.getItem(entry.key) !== fresh) return false
      }
      storage.setItem(selected, entry.key)
      if (storage.getItem(selected) === entry.key) return true
    } catch {}
    // A full quota can allow the first write but reject the pointer.
    try {
      if (fresh && storage.getItem(entry.key) === fresh) storage.removeItem(entry.key)
    } catch {}
    return false
  }

  function remove(entry) {
    try {
      if (
        !unchanged(entry) ||
        entry.raw === null ||
        (entry.key === current && entry.raw !== revision)
      )
        return false
      storage.removeItem(entry.key)
      return storage.getItem(entry.key) === null
    } catch {
      return false
    }
  }

  return {
    current,
    list,
    readSettings,
    savePreferences,
    save,
    rename,
    select,
    remove,
    get info() {
      return info
    },
    get stale() {
      try {
        return !unchanged({ key: current, raw: revision })
      } catch {
        return true
      }
    },
  }
}
