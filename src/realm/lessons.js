// Only the index is saved. Each lesson listens for a real action in the world.
export const steps = ['chest', 'walk', 'nova', 'friend', 'swap', 'roll', 'fly', 'map']
export function readLesson(value, returning) {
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
    'First armor',
    '第一件護甲',
    'Press E at the bridge chest',
    '靠近橋頭寶箱，按 E 開啟',
    'Tap Open chest by the bridge',
    '靠近橋頭寶箱，點「開啟寶箱」',
  ],
  walk: [
    'Cross the bridge',
    '走上長橋',
    'Move with WASD. Look with the mouse.',
    '用 WASD 移動，滑鼠轉向',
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
    'Greet with E or equip the lasso with L.',
    '靠近按 E 拜訪，或按 L 裝備套索',
    'Greet up close or tap the lasso.',
    '靠近拜訪星伴，或點繩圈裝備套索',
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
    '移動時按 Ctrl 或 C 翻滾',
    'Move and tap » to roll.',
    '移動時點 》翻滾閃避',
  ],
  fly: [
    'Take flight',
    '駕馭掃帚',
    'F to fly or land. Space rises, Q descends.',
    '按 F 起降，空白鍵上升、Q 下降',
    'Tap the broom to fly or land. Use ↑ and ↓.',
    '點下方掃帚起降，按上下箭頭改變高度',
  ],
  map: [
    'Choose a destination',
    '自由探索',
    'M opens the atlas. J tracks spirits.',
    '按 M 選擇地標，或按 J 追蹤星伴',
    'Open the map to find spirits and treasure.',
    '點地圖尋找星伴與寶箱',
  ],
}
