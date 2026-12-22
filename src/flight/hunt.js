import { scatterStars } from './routes.js'

// Indexes address the fixed star layout. Change the key if that layout changes.
export const huntKey = 'magic-park:hunt:1'
export const starCount = scatterStars().length

function valid(value) {
  return (
    Number.isSafeInteger(value?.round) && value.round >= 0 &&
    Array.isArray(value.found) && value.found.length < starCount &&
    value.found.every((n) => Number.isInteger(n) && n >= 0 && n < starCount) &&
    new Set(value.found).size === value.found.length
  )
}

// Save only at a pickup or an explicit restart. A separate key keeps preference
// changes and racing records from overwriting an expedition in another tab.
export function starHunt(storage) {
  let local = { round: 0, found: [] }
  let memoryOnly = !storage
  function read() {
    if (!memoryOnly) {
      try {
        const parsed = JSON.parse(storage.getItem(huntKey) || 'null')
        local = valid(parsed) ? parsed : { round: 0, found: [] }
      } catch (err) {
        if (err instanceof SyntaxError) local = { round: 0, found: [] }
        else memoryOnly = true
      }
    }
    return local
  }
  function write(next) {
    local = next
    if (!memoryOnly) {
      try {
        storage.setItem(huntKey, JSON.stringify(next))
      } catch {
        memoryOnly = true
      }
    }
  }
  return {
    read,
    get temporary() {
      return memoryOnly
    },
    restart(round) {
      if (read().round !== round) return
      write({ round: round + 1, found: [] })
    },
    collect(round, stars) {
      const current = read()
      // A pilot still flying an earlier hunt cannot undo a restart or finish.
      if (current.round !== round) return null
      const found = new Set(current.found)
      stars.forEach((star, index) => {
        if (star.collected) found.add(index)
      })
      const combined = [...found]
      if (combined.length === starCount) write({ round: round + 1, found: [] })
      else write({ round, found: combined })
      return combined
    },
  }
}
