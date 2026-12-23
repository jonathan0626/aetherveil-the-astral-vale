import { halls, retreats } from './valley.js'

export const [dome, furnace, organ] = halls
const camp = retreats.find((s) => s.id === 'camp')
export const scope = {
  id: 'scope',
  x: camp.x + 3.42,
  y: camp.y,
  z: camp.z - 6.22,
  en: 'The far shore',
  zh: '星海彼岸',
}
export const blossom = {
  id: 'blossom',
  x: furnace.x - 3.4,
  y: furnace.y,
  z: furnace.z + 14.8,
  en: 'Ember lily',
  zh: '餘燼百合',
}
export const score = [3, 1, 2, 3, 2]
const stops = [...halls, scope, blossom]
const titles = {
  skyhouse: ['Calibrate the lens', '校準星鏡'],
  glassworks: ['Read the recipe', '閱讀配方'],
  songhall: ['Play the organ', '演奏管風琴'],
  scope: ['Look through the telescope', '觀察星空'],
}
const names = (s, site) => (s.zh ? site.zh : site.en)
export const tuned = (s) => halls.every((site) => s.halls?.[site.id] === 2)

// Omit inactive flags to keep the previous journal format until first use.
export function readHalls(raw) {
  const data = {},
    stages = {}
  for (const { id } of halls) {
    const n = raw?.halls?.[id]
    if (n === 1 || n === 2) stages[id] = n
  }
  if (Object.keys(stages).length) data.halls = stages
  if (stages.glassworks === 1 && raw.ember === true) data.ember = true
  if (tuned(data) && raw.constellation === true) data.constellation = true
  return data
}
function near(p, site, d) {
  return Math.abs(p.y - site.y) < 1.25 && (p.x - site.x) ** 2 + (p.z - site.z) ** 2 <= d * d
}
export function roomVicinity(p) {
  if (p.x ** 2 + p.z ** 2 < 440 ** 2) return null
  for (const site of halls) {
    if (Math.abs(p.y - site.y) < 12 && (p.x - site.x) ** 2 + (p.z - site.z) ** 2 < 33 ** 2)
      return site
  }
  return near(p, camp, 23) ? camp : null
}
export function stopAt(s, p) {
  if (!p.onGround || p.flying || p.landing || p.x ** 2 + p.z ** 2 < 440 ** 2) return
  for (const site of stops) {
    if (!near(p, site, site === scope ? 3.1 : site === blossom ? 4.1 : 2.55)) continue
    if (site === scope && (!tuned(s) || s.constellation)) return
    if (site === blossom && (s.halls?.glassworks !== 1 || s.ember)) return
    if (s.halls?.[site.id] !== 2) return site
  }
}
function aim(p) {
  const desired = Math.atan2(dome.x - p.x, p.z - dome.z + 4.65)
  const delta = desired - p.yaw
  if (Math.cos(delta) < 0.9) return Math.sin(delta) > 0 ? 'right' : 'left'
  return p.pitch < 0.07 ? 'up' : p.pitch > 0.52 ? 'down' : 'aligned'
}
const directions = {
  right: ['Turn right →', '向右轉 →'],
  left: ['← Turn left', '← 向左轉'],
  up: ['Raise your gaze ↑', '抬頭 ↑'],
  down: ['Lower your gaze ↓', '向下看 ↓'],
  aligned: ['Lens aligned', '星鏡已對準'],
}

export function hallAction(s, site, performing) {
  if (!site || site === blossom) return ''
  const zh = +s.zh
  if (site === organ && performing) return ['Stop playing', '停止演奏'][zh]
  if (site === furnace && s.ember) return ['Blow the glass', '吹製琉璃'][zh]
  if (site === dome && s.halls?.skyhouse) return ['Focus the lens', '聚焦星鏡'][zh]
  return titles[site.id][zh]
}
export function hallHint(s, p, site, touch, battle) {
  if (p.x ** 2 + p.z ** 2 < 440 ** 2 || !p.onGround || p.flying || p.landing) return ''
  const zh = +s.zh
  const night = touch
    ? ['Tap the moon for night', '輕觸月亮切至夜晚'][zh]
    : ['T · Wait for night', 'T · 切換至夜晚'][zh]
  if (site === scope) return s.night ? names(s, scope) : night
  if (s.constellation && s.night && near(p, scope, 8))
    return ['Look north above the wagon', '面向北方，抬頭看星空'][zh]
  if (site === blossom)
    return battle
      ? ['Switch to Exploration', '切換至探索技能'][zh]
      : ['2 · Cast Wildbloom', '2 · 施放繁花之息'][zh]
  if (site === dome && s.halls?.skyhouse) return !s.night ? night : directions[aim(p)][zh]
  if (s.halls?.glassworks === 1 && near(p, furnace, 38)) {
    if (s.ember) return ['Bring the ember to the furnace', '帶著餘燼回到熔爐'][zh]
    return ['Find the lily outside the south door', '尋找南門外的百合'][zh]
  }
  if (!site && tuned(s) && !s.constellation && near(p, camp, 22))
    return ['Look for a telescope', '尋找望遠鏡'][zh]
  for (const hall of halls) {
    if (s.halls?.[hall.id] === 2 || !near(p, hall, 30)) continue
    if (site) return names(s, hall)
    return (
      names(s, hall) +
      ' · ' +
      (p.z < hall.z + 8 && Math.abs(p.x - hall.x) < 4
        ? ['Stand in the center', '走到中央'][zh]
        : ['South entrance', '從南門進入'][zh])
    )
  }
  return ''
}

// Only the attempt is transient. The score and the earned reward survive
// leaving the room, opening a different journey or refreshing the page.
export function hallQuests(s) {
  let notes = -1
  function finish(site) {
    const finale = site === scope,
      key = finale ? 'core' : 'shard'
    const count = finale ? 1 : 2
    const zh = +s.zh
    if (s.progress[key] > 9999 - count) {
      notes = -1
      return {
        error: true,
        text: ['Make room at the Forge, then retry', '先到工坊騰出素材空間，再試一次'][zh],
      }
    }
    s.progress[key] += count
    if (finale) s.constellation = true
    else s.halls[site.id] = 2
    if (site === furnace) delete s.ember
    notes = -1
    const text = finale
      ? ['A new constellation · +1 core', '星圖浮現 · 晶核 +1'][zh]
      : tuned(s)
        ? ['+2 shards · Southern camp after dark', '星砂 +2 · 入夜後前往南方營地'][zh]
        : ['+2 shards · Halls ', '星砂 +2 · 秘殿 '][zh] +
          halls.filter((h) => s.halls[h.id] === 2).length +
          '/3'
    return { won: true, changed: true, text }
  }
  function activate(p) {
    const site = stopAt(s, p)
    if (!site || site === blossom) return null
    const zh = +s.zh
    if (site === scope)
      return s.night ? finish(scope) : { text: ['The sky must be dark', '等夜幕降臨'][zh] }
    const active = s.halls?.[site.id] === 1
    s.halls ??= {}
    s.halls[site.id] = 1
    if (site === dome) {
      if (active && s.night && aim(p) === 'aligned') return finish(site)
      return {
        changed: !active,
        text: ['Face the lens at night and focus it', '入夜後面向星鏡，抬頭聚焦'][zh],
      }
    }
    if (site === furnace) {
      if (s.ember) return finish(site)
      return {
        changed: !active,
        text: ['Cast Wildbloom by the lily outside', '在門外的百合旁施放繁花之息'][zh],
      }
    }
    notes = notes < 0 ? 0 : -1
    return { changed: !active, playing: notes === 0 }
  }
  function bloom(p) {
    if (stopAt(s, p) !== blossom) return null
    s.ember = true
    return { changed: true, text: ['Return to the furnace', '帶著餘燼回到熔爐'][+s.zh] }
  }
  function cancel() {
    notes = -1
  }
  function play(p, key) {
    if (notes < 0 || stopAt(s, p) !== organ) {
      cancel()
      return null
    }
    if (score[notes] !== key) {
      notes = 0
      return { miss: true }
    }
    notes++
    if (notes === score.length) return finish(organ)
    return { note: key }
  }
  return {
    activate,
    bloom,
    play,
    cancel,
    get cursor() {
      return notes
    },
  }
}
