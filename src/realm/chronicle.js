// The Missing Hour. Only durable discoveries belong in a journey. Unfinished
// phrases, typed questions and the current page stay with the open dialogue.
export const witnesses = ['archivist', 'healer']
const skills = ['strike', 'ward']
export const notes = ['stone', 'rain', 'star']
export const melody = ['stone', 'star', 'rain']

export function readChronicle(data, signals) {
  if (!witnesses.includes(data?.lead)) return {}
  const c = { lead: data.lead }
  for (const id of witnesses) if (data[id] === true) c[id] = true
  if (c.archivist && c.healer && signals?.has('carillon') && data.answered === true) {
    c.answered = true
    if (skills.includes(data.ending)) {
      c.ending = data.ending
      c.gift = data.gift === 'both' ? 'both' : c.ending
    }
  }
  return { chronicle: c }
}

export function nextThread(s) {
  const c = s.chronicle
  if (!c) return 'guide'
  if (c.gift === 'both') return null
  if (c.ending) return c.ending === 'strike' ? 'healer' : 'archivist'
  if (!c[c.lead]) return c.lead
  for (const w of witnesses) if (!c[w]) return w
  return s.signals?.has('carillon') ? 'guide' : 'carillon'
}

export function threadStep(s) {
  const c = s.chronicle
  if (!c) return 0
  if (c.gift === 'both') return 5
  if (c.ending) return 4
  if (c.answered) return 3
  if (c.archivist && c.healer) return s.signals?.has('carillon') ? 3 : 2
  return 1
}

// Compare the prefix after each note. A miss never consumes the locket.
export function noteProgress(phrase) {
  if (
    !Array.isArray(phrase) ||
    phrase.length > melody.length ||
    Array.from(phrase).some((v, i) => melody[i] !== v)
  )
    return 'miss'
  return phrase.length === melody.length ? 'heard' : 'next'
}

// Guard transitions at the point of mutation as well as in the UI: an old
// button, a replayed answer or an early abbey visit cannot award a technique.
export function tell(s, speaker, act, phrase) {
  const c = s.chronicle
  if (!c) {
    if (speaker !== 'guide' || !witnesses.includes(act)) return false
    s.chronicle = { lead: act }
  } else if (act === 'listen') {
    if (!witnesses.includes(speaker) || c[speaker]) return false
    c[speaker] = true
  } else if (act === 'answer') {
    if (
      speaker !== 'guide' ||
      threadStep(s) !== 3 ||
      c.answered ||
      noteProgress(phrase) !== 'heard'
    )
      return false
    c.answered = true
  } else if (skills.includes(act)) {
    if (speaker !== 'guide' || !c.answered || c.ending) return false
    c.ending = c.gift = act
  } else if (act === 'study') {
    if (!c.ending || speaker !== nextThread(s) || c.gift === 'both') return false
    c.gift = 'both'
  } else return false
  return true
}
