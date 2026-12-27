import { hostNear } from './journey.js'
import { completed, keepers } from './market-favors.js'

export const innRate = 8
export const rateFor = (s) => (completed(s) === keepers.length ? innRate / 2 : innRate)

export function roomOffer(s, p, hostile) {
  if (p.court || p.onGround !== true || p.flying || p.landing || hostNear(p)?.id !== 'owl')
    return 'away'
  if (hostile) return 'combat'
  const coins = s.progress.coins
  return Number.isSafeInteger(coins) && coins >= rateFor(s) && coins <= 999999 ? 'ready' : 'short'
}

// Reserve only after Rowan's introduction. Closing the conversation revokes
// the quote, including a previously armed confirmation.
export function inn(settings, p, hostile, rest) {
  const room = document.getElementById('innRest')
  const say = (en, zh) => (settings.zh ? zh : en)
  const state = () => roomOffer(settings, p, hostile())
  function close() {
    room.hidden = true
    room.onclick = null
  }
  function offer() {
    const status = state()
    if (status === 'away') return close()
    room.hidden = false
    room.disabled = status !== 'ready'
    room.classList.remove('reserved')
    const heading = room.querySelector('strong')
    const rate = rateFor(settings)
    const amount = rate + say(' gold', ' 金幣')
    const label = rate === innRate
      ? say('Rest until 06:00', '住到清晨 06:00')
      : say('Guest rate to 06:00', '熟客價 · 住到 06:00')
    heading.textContent = label + ' · ' + amount
    const detail = room.querySelector('small')
    const purse = () => settings.progress.coins + say(' gold', ' 金幣')
    detail.textContent =
      status === 'combat'
        ? say('Finish combat first', '脫離戰鬥後才可住宿')
        : status === 'short'
          ? say('Not enough gold', '金幣不足')
          : say('Restore health and stamina', '回滿生命與體力')
    if (status !== 'combat') detail.textContent += say(' · You have ', ' · 持有 ') + purse()
    let armed = false
    room.onclick = function reserve() {
      if (room.hidden || room.onclick !== reserve || state() !== 'ready') return
      if (rateFor(settings) !== rate) return offer()
      if (!armed) {
        armed = true
        heading.textContent = say('Confirm stay', '確認住宿') + ' · ' + amount
        detail.textContent =
          say('Wake at 06:00 · Balance ', '06:00 起床 · 餘額 ') +
          (settings.progress.coins - rate) +
          say(' gold', ' 金幣')
        room.classList.add('reserved')
        return
      }
      close()
      settings.progress.coins -= rate
      rest()
    }
  }
  return { close, offer }
}
