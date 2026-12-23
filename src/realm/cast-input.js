import { battleSpells, delays } from './combat.js'

// Instant spells can be requested just before the cast becomes legal.
// The wand repeats only while the same press is still held.
export const spellLead = 0.12

export function castInput(state, pilot) {
  let pending = null,
    timeLeft = 0,
    holding = false,
    fired = false

  function cancel() {
    pending = null
    holding = fired = false
  }

  function attack(kind, input) {
    if (!state.hp) return
    if (kind === 'bolt') {
      holding = input.fireHeld()
    } else {
      if (!Object.hasOwn(battleSpells, kind)) return
      const delay = Math.max(state.cooldown[kind], state.roll)
      if (delay > spellLead) return
      // Keep only the most recent eligible skill. An unavailable slot
      // should not cancel a previous request.
      pending = null
      if (delay || fired) {
        pending = kind
        timeLeft = spellLead
        return
      }
    }
    if (!fired && state.cast(kind, pilot, input.aiming(), input.touch)) fired = true
  }

  function update(dt, input, blocked) {
    const aim = input.aiming()
    const before = state.cooldown.bolt
    state.update(pilot, dt, aim, input.touch)
    if (blocked || !state.hp) return cancel()
    if (!input.fireHeld()) holding = false

    // A manual cast takes precedence over a buffered skill, then held fire.
    // Even after a long frame, never replay multiple attacks in one update.
    const spent = fired
    fired = false
    if (pending) {
      // Check readiness before expiry so a single slow frame can cross
      // the cooldown boundary. Use the current aim and live target.
      if (!spent && !state.roll && !state.cooldown[pending]) {
        const kind = pending
        pending = null
        state.cast(kind, pilot, aim, input.touch)
        return
      }
      timeLeft -= dt
      if (timeLeft <= 0 || state.roll > timeLeft) pending = null
    }

    if (spent || !holding || state.cooldown.bolt || state.roll) return
    if (state.cast('bolt', pilot, aim, input.touch) && before > 0) {
      // Carry only the part of this frame beyond the deadline. Discard
      // debt from stalls, rolls and interrupted holds rather than bursting.
      const late = Math.max(0, dt - before)
      state.cooldown.bolt -= Math.min(late, delays.bolt / 2)
    }
  }

  return { attack, update, cancel }
}
