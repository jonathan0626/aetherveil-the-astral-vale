import { encodeJournal } from './journal.js'

// Slot 01 keeps the original key, including saves from before the tutorial.
const keys = [1, 2, 3].map((number) => 'magic-park:vale:' + number)
const selected = 'magic-park:vale:active'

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
  const unchanged = (entry) =>
    entries && keys.includes(entry?.key) && storage.getItem(entry.key) === entry.raw

  function save(settings) {
    try {
      if (!unchanged({ key: current, raw: revision })) return false
      const next = encodeJournal({ ...settings, savedAt: Date.now() })
      storage.setItem(current, next)
      if (storage.getItem(current) !== next) return false
      revision = next
      return true
    } catch {
      return false
    }
  }

  function select(entry, { quality, zh, sound }) {
    // An empty slot starts with preferences only. No XP, equipment, flags
    // or opened chests from the other journey cross this boundary.
    let fresh
    try {
      if (!unchanged(entry)) return false
      if (entry.raw === null) {
        fresh = JSON.stringify({ quality, zh, sound, lesson: 0, savedAt: Date.now() })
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
      if (!unchanged(entry) || entry.raw === null) return false
      storage.removeItem(entry.key)
      return storage.getItem(entry.key) === null
    } catch {
      return false
    }
  }

  return {
    current,
    list,
    save,
    select,
    remove,
    get stale() {
      try {
        return !unchanged({ key: current, raw: revision })
      } catch {
        return true
      }
    },
  }
}
