import { dens, denFor, objective, phaseOf, stepFor } from './encounters.js'
import { seals } from './valley.js'
import { notesLit } from './windweave.js'
import { canTravel } from './journey.js'
import { awake, activeId, formOf, formName, canEvolve, rankOf, tintOf } from './bond.js'

// Store an ID, not a waypoint. Replay the current step when a journal loads.
// Older journals did not support unpinning, so they resume the first active trial.
export function readTrail(raw, tasks, friends) {
  const id = raw === undefined ? dens.find((d) => tasks[d.id])?.id : raw
  return denFor(id) && !friends.has(id) ? id : null
}
export const secret = (s, d) => d.rare && !s.tasks[d.id] && !s.friends.has(d.id)
export const titleFor = (s, d) => (secret(s, d) ? d.title[+s.zh] : s.zh ? d.zh : d.en)
export const colorFor = (s, d) => (secret(s, d) ? 0xffd795 : tintOf(s, d.id))
export function trailPoint(s, d = denFor(s.trail)) {
  if (!d || s.friends.has(d.id)) return null
  if (secret(s, d)) return { ...d.area, hue: colorFor(s, d), type: 'rumor', owner: d.id }
  if (phaseOf(s, d) === 'ready') return d
  return objective(s, d)
}
export function pinTrail(s, d) {
  s.trail = d && !s.friends.has(d.id) ? d.id : null
  return trailPoint(s)
}
// Rumors point at a landmark, never the hidden creature or a task pickup.
export function travelSite(s, d) {
  const site = d.id === 'hart' ? seals[0] : d.area
  return canTravel(s, site) ? site : null
}
export function rumorStatus(s, d) {
  const text = (en, zh) => (s.zh ? zh : en)
  if (d.id === 'silkmoth') {
    if (notesLit(s) < 3) return text('Cloudloom bells ', '雲織風鈴 ') + notesLit(s) + ' / 3'
    if (!s.night) return text('Return at night', '入夜後回來')
  } else if (d.id === 'hare') {
    if (s.chimes.size < 3) return text('Chimes ', '星鈴 ') + s.chimes.size + ' / 3'
    if (!s.night) return text('Switch to night', '切換至夜晚')
  } else if (d.id === 'ember') {
    if (!s.victories.has('ember')) return text('Defeat Emberfield’s boss', '擊敗餘燼首領')
    if (s.night) return text('Switch to day', '切換至白晝')
  } else if (d.id === 'hart' && s.found.size < seals.length)
    return text('Seals ', '星印 ') + s.found.size + ' / ' + seals.length
  return text('Search the area', '搜尋附近')
}
export function trialInfo(s, d) {
  const text = (en, zh) => (s.zh ? zh : en)
  const label = (point) => (s.zh ? point.zh : point.en)
  const owned = s.friends.has(d.id)
  const mystery = secret(s, d)
  const step = stepFor(s, d)
  const phase = phaseOf(s, d)
  const ready = phase === 'ready'
  const stage = owned || ready ? d.steps.length : Math.max(0, (s.tasks[d.id] || 0) - 1)
  if (owned)
    return {
      stage,
      status:
        (activeId(s) === d.id && awake(s)
          ? text('Following', '同行中')
          : text('Befriended', '已結伴')) +
        '  ·  Lv. ' +
        rankOf(s, d.id),
      goal: text(...formName(d, formOf(s, d.id))),
      hint: canEvolve(s, d.id)
        ? text('Ready to evolve · Visit companion', '可進化 · 前往星伴')
        : text('Skill', '專屬技能') + '  ·  ' + text(...d.spell),
    }
  if (mystery)
    return { stage, status: text('Rumor', '傳聞'), goal: rumorStatus(s, d), hint: text(...d.rumor) }
  if (ready)
    return {
      stage,
      status: text('Trial complete', '試煉完成'),
      goal: text('Invite ', '邀請') + label(d),
      hint: text(
        'Return to your new friend at ' + d.area.en + '.',
        '回到' + d.area.zh + '，邀請牠一起旅行。',
      ),
    }
  if (phase === 'offer')
    return {
      stage,
      status: text('Wild spirit', '野生星伴'),
      goal: text('Meet at ', '前往') + label(d.area),
      hint: text(...d.story),
    }
  const hint = {
    chime: text(
      'Cast Resonance near the twin banners, then approach the blue light.',
      '在雙旗旁施放星鈴共鳴，再走近藍光。',
    ),
    fly: text(
      'Fly through the ring on your broom. Follow the height arrows.',
      '騎上掃帚，跟著高度箭頭穿過光環。',
    ),
    mote: text('Touch the glimmer at the end of the trail.', '跟著星光，靠近發亮的碎片。'),
    tune: text('Greet the spirit and repeat the melody.', '拜訪星伴，聽完旋律後依序回應。'),
    bloom: d.id === 'silkmoth'
      ? text('Look just east of the mill for the dye line.', '在風磨東側尋找晾曬絹布的染架。')
      : text('Cast Wildbloom close to the spirit.', '在星伴身邊施放繁花之息。'),
    nova: text('Cast Resonance close to the spirit.', '在星伴身邊施放星鈴共鳴。'),
  }
  return {
    stage,
    status: text('Trial ', '試煉 ') + (stage + 1) + ' / ' + d.steps.length,
    goal: label(step),
    hint: hint[step.type],
  }
}
