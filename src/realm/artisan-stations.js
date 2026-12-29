import { keepers } from './constellations.js'
import { nextStar, lit } from './star-trails.js'

// The worktables are on the quiet side of each landing. Longitude and
// latitude here are offsets in the same local frame as the artisan patrol.
const plans = {
  marlow: [-4.85, 4.15, 0.48, 'Pluck the wind lyre', '撥動風弦琴',
    'A low note makes the bridge banners tremble.', '低音沿著風傳到橋上，雙旗也跟著顫動。'],
  fia: [5.12, 4.82, -0.49, 'Tilt the moon mirror', '轉動月鏡',
    'There is a silver leaf in the reflection. Look near the falls.', '鏡中的銀葉還掛著水珠。到瀑布左岸找找看。'],
  ori: [-5.95, 4.54, 0.38, 'Sight through the brass scope', '對準觀羽鏡',
    'The quill draws a wing in the sky. Wait for the phoenix to turn.', '羽筆在天上畫出一道弧線。鳳凰轉彎時最適合按下快門。'],
  fern: [5.07, 4.15, -0.46, 'Turn the silk reel', '搖動光絲織機',
    'A thread runs from the orchids to the butterfly under glass.', '一縷光絲從蘭花間穿過，纏上花房鳳蝶的翅尖。'],
  tavi: [-4.16, 10.56, 0.42, 'Focus the sun lens', '調整聚光鏡',
    'The orchard comes into focus. The copper tree is east of the press.', '鏡片映出果園。銅紅色的蘋果樹就在榨汁機東邊。'],
  nori: [2.54, 10.55, -0.6, 'Unfold a lotus', '展開蓮燈',
    'The petals open towards the golden lotus on the boardwalk.', '紙花瓣慢慢打開，朝向棧道中央的金蓮。'],
  brine: [4.43, 10.7, -1.03, 'Listen to the tide horn', '聆聽潮音號',
    'Faint echoes in the bell. A whale answers the second phrase.', '號角裡有微弱的回音。第二段旋律後，遠方才傳來鯨歌。'],
  rivet: [4.09, 14.52, -0.43, 'Spin the gauge', '撥動水閘儀',
    'Three needles mark three wheels. They turn in any order.', '三根指針各指向一道水閘。先後順序並不重要。'],
}

export const stations = new Map(keepers.map(keeper => {
  const [dx, dz, yaw, en, zh, memory, story] = plans[keeper.id]
  const { home } = keeper
  const x = home.x + dx, z = home.z + dz, y = home.y
  return [keeper, { keeper, x, y, z, yaw, en, zh, memory: [memory, story],
    solid: { x, z, top: y + 1.61, r: 0.54 } }]
}))

// Query only the district the residents already activated. Facing matters:
// two consecutive interactions should not alternate between the tool and
// an artisan who is passing behind the player.
export function stationAt(p, resident) {
  if (!resident?.keeper || p.court || !p.onGround || p.landing || p.flying) return
  const desk = stations.get(resident.keeper)
  if (!desk || Math.abs(p.y - desk.y) > 1.2) return
  const x = desk.x - p.x, z = desk.z - p.z
  const d2 = x*x + z*z
  if (d2 > 2.85 ** 2) return
  const alignment = x * Math.sin(p.yaw) - z * Math.cos(p.yaw)
  if (alignment < 0.81 * Math.sqrt(d2)) return
  const u = resident.x - p.x, v = resident.z - p.z
  if (u*u + v*v < d2 && u * Math.sin(p.yaw) - v * Math.cos(p.yaw) > 0.86 * Math.hypot(u,v)) return
  return desk
}

export function stationReading(s, desk) {
  const { keeper: k } = desk, i = +s.zh
  const lights = k.stops.map(site => lit(s, site))
  const next = nextStar(s, k)
  const progress = lights.filter(Boolean).length + '/' + lights.length
  const title = k.sign[i] + '  ·  ' + progress
  const note = !next ? (i ? '和' + k.zh + '交談，解開星謎。' : 'Ask ' + k.en + ' about the riddle.')
    : lit(s, k.home) ? (i ? '下一站 · ' + next.zh : 'Next stop · ' + next.en) : desk.memory[i]
  return { title, note, keeper: k, lights, x: desk.x, y: desk.y + 2.02, z: desk.z }
}
