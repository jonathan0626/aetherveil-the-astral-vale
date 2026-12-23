// Only the index is saved. Each lesson listens for a real action in the world.
export const steps = [
  'chest',
  'walk',
  'nova',
  'friend',
  'swap',
  'roll',
  'fly',
  'map',
  'hunt',
  'trade',
]
export function readLesson(value, returning, plan = 2) {
  if (plan === 1 && value === 8) return steps.length
  return Number.isInteger(value) && value >= 0 && value <= steps.length
    ? value
    : returning
      ? steps.length
      : 0
}
export function advanceLesson(s, event) {
  const current = s.lesson
  if (current >= steps.length || (event !== 'skip' && steps[current] !== event)) return false
  s.lesson++
  if (steps[s.lesson] === 'friend' && s.friends.size) s.lesson++
  return true
}
export const prompts = {
  chest: [
    'Your first broom',
    '取得第一把掃帚',
    'Open the chest ahead for armor and a broom.',
    '開啟眼前的寶箱，取得護甲和掃帚',
    'Tap Open chest for armor and a broom.',
    '點「開啟寶箱」，取得護甲和掃帚',
  ],
  walk: [
    'Cross the bridge',
    '走上長橋',
    'Move with WASD. Look with the mouse.',
    '朝雙旗走，按住 Shift 奔跑會消耗體力',
    'Move with the stick. Swipe to look.',
    '左手推搖桿，右手滑動轉向',
  ],
  nova: [
    'Reveal a chime',
    '尋找星鈴',
    'Press 3 near the flags. Walk into the glow.',
    '在雙旗旁按 3，再走向藍光',
    'Tap the wave rune near the flags.',
    '在雙旗旁點波紋符文，走向藍光',
  ],
  friend: [
    'Befriend a spirit',
    '結識星伴',
    'Approach the little dragon and invite it with E.',
    '走近雙旗下的幼龍，按 E 邀請牠同行',
    'Greet up close or tap the lasso.',
    '走近雙旗下的幼龍，點「拜訪」再邀請同行',
  ],
  swap: [
    'Change your spells',
    '切換技能',
    'Tab changes spells. Cast with 1, 2 or 3.',
    'Tab 切換技能組，按 1、2、3 施法',
    'Tap ⇄ to change your spells.',
    '點 ⇄ 切換探索和戰鬥技能',
  ],
  roll: [
    'Dodge an attack',
    '閃避攻擊',
    'Move and press Ctrl or C to roll.',
    '移動時按 Ctrl 或 C 翻滾，消耗 24 體力',
    'Move and tap » to roll.',
    '移動時點 》翻滾閃避',
  ],
  fly: [
    'Take flight',
    '駕馭掃帚',
    'F to fly or land. Space rises, Ctrl descends.',
    '按 F 起降，空白鍵上升、Ctrl 下降',
    'Tap the broom to fly or land. Use ↑ and ↓.',
    '點下方掃帚起降，按上下箭頭改變高度',
  ],
  map: [
    'Choose a destination',
    '自由探索',
    'M opens the atlas. J tracks spirits.',
    '按 M 開地圖。親自抵達才能解鎖傳送',
    'Visit a waypoint on foot to unlock travel.',
    '開啟地圖。親自抵達才能解鎖傳送',
  ],
  hunt: [
    'First hunt',
    '第一次狩獵',
    'Follow the trail. Aim with right click and fire with left click.',
    '跟著星光找野獸，右鍵瞄準、左鍵攻擊，擊敗牠賺金幣',
    'Follow the trail. Aim and tap your wand.',
    '沿星光找到野獸，瞄準後點魔杖攻擊賺取金幣',
  ],
  trade: [
    'Lamplight market',
    '前往暮燈市集',
    'Land at Lamplight. Press E and buy a tonic under Potions.',
    '在市集降落，按 E 選「藥水」，花 10 金幣買生命藥水',
    'Land at Lamplight. Tap a stall and buy a tonic under Potions.',
    '降落後點攤位，選「藥水」，花 10 金幣買生命藥水',
  ],
}
