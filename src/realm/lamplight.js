import { village, falls } from './valley.js'
import { hosts, echoes, hostNear } from './journey.js'
import { favorPhase } from './market-favors.js'
import { moonMint, hasCutting } from './mint-site.js'
import { onMarketStreet } from './market-plan.js'
import { nearShop } from './market.js'
import { voices } from './market-lines.js'

export const fennel = hosts.find((host) => host.id === 'fox')
const rowan = hosts.find((host) => host.id === 'owl')
const streetChime = echoes.find((note) => note.id === 'lantern')

export function streetFocus(s, p, tracked) {
  if (hosts.includes(tracked)) return tracked
  if (hasCutting(s)) return fennel
  return hosts.find((host) => favorPhase(s, host.id) === 'ready') ?? hostNear(p) ?? fennel
}

// Keep a keeper's pin through a trip to their town. Pins never unlock
// fast travel, nor can a visit override a separately tracked companion.
export function streetArrival(s, site, tracked) {
  if (site === village) {
    if (hosts.includes(tracked)) return tracked
    if (hasCutting(s)) return fennel
  }
  if (site === falls && tracked === moonMint) return moonMint
  return null
}

export function afterVisit(s, goal, event) {
  if (goal !== event) return goal
  if (event === streetChime && favorPhase(s, 'owl') === 'ready') return rowan
  if (event === falls && favorPhase(s, 'fox') === 'ready') return moonMint
  return null
}

// Use the centre of the high street for the turn into the square, and
// pass through the open inn doorway before crossing to either counter.
const square = { ...village, type: 'path' }
const threshold = { ...square, x: village.x + 7.2 }
export function streetStep(p, goal) {
  if (!onMarketStreet(p)) return goal
  const x = p.x - village.x,
    z = Math.abs(p.z - village.z)
  if (x > 8.5 && goal !== rowan) return threshold
  if (goal === streetChime) return Math.abs(x) > 3.4 && z < 6 ? square : goal
  if (z > 5.8 || (z > 2 && Math.abs(x) < 4 && goal === rowan)) return square
  if (goal === rowan && x < 6) return threshold
  return goal
}

export function isStreetGoal(point) {
  return hosts.includes(point) || point === streetChime
}

// Untracked shoppers can still press E at the square to open a counter.
// A marked keeper in reach is addressed by name, without browsing stock first.
export function speakingDistance(p, tracked) {
  if (p.court || !p.onGround || p.flying || p.landing) return
  const host = hostNear(p)
  if (host && (host === rowan || (host === tracked && p.x >= host.x && nearShop(p)))) return host
}

export function talkPrompt(host, zh) {
  const [en, name] = voices[host.id].name
  return zh ? '和' + name + '交談' : 'Talk to ' + en
}
