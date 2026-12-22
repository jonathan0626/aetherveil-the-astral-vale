import { spirits, canEvolve } from './bond.js'
import { labels } from './copy.js'

// Refresh at load, locale changes and journal boundaries, never per frame.
// The badge stays visible even when a level-up toast was hidden by combat.
export function syncEvolutionHint(s) {
  const candidates = spirits.filter((d) => canEvolve(s, d.id))
  const ready = candidates.length > 0
  const names = candidates.map((d) => (s.zh ? d.zh : d.en)).join(s.zh ? '、' : ', ')
  const detail = ready ? (s.zh ? '可進化 · ' : 'Evolution ready · ') + names : ''
  for (const id of ['read', 'openBook', 'friendTab']) {
    const b = document.getElementById(id)
    if (!b) continue
    const label = labels[id === 'friendTab' ? 'companion' : 'book'][+s.zh]
    const text = ready ? label + ' · ' + detail : label
    if (b.title !== text) {
      b.title = text
      b.setAttribute('aria-label', text)
    }
    b.classList.toggle('evolutionReady', ready)
    if (id === 'openBook' && ready) b.dataset.short = s.zh ? '可進化' : 'Evolve'
    else if (id === 'openBook' && ['可進化', 'Evolve'].includes(b.dataset.short))
      b.dataset.short = s.zh ? '法典' : 'Book'
  }
}
