import { sites } from './valley.js'

// The same stars appear on the chart, the keeper's clasp and in the night sky.
// Coordinates are local to a 100 × 64 plate. Independent strokes let a shape
// branch without doubling up lines or counting a shared star twice.
const constellations = [
  {
    id: 'marlow', en: 'Marlow', zh: '瑪洛', role: ['Wind luthier', '風弦琴師'],
    sign: ['The Lyre', '風弦座'], hue: 0xffc26d, start: 6, end: 20, eyes: 1.32,
    duty: ['Testing a string', '試聽琴弦'], trade: 'harps',
    route: ['home', 'observatory', 'village', 'harps'],
    lines: [[[19,8],[31,16],[46,13],[65,19],[82,8],[68,44],[48,57],[30,45],[19,8]],
      [[31,16],[39,49]],[[46,13],[49,50]],[[65,19],[59,46]]],
    lights: [[19,8],[46,13],[82,8],[48,57]],
    greeting: ['Feel that tug on your sleeve? That’s the low string trying to borrow a bit of wind.',
      '袖子被扯了一下吧？是低音弦，牠想跟你借一點風。'],
  },
  {
    id: 'fia', en: 'Fia', zh: '斐雅', role: ['Silversmith', '月銀匠'],
    sign: ['The Crescent', '弦月座'], hue: 0xd3acff, start: 17, end: 7, eyes: 1.22,
    duty: ['Polishing a mirror', '打磨月鏡'], trade: 'vesper',
    route: ['grove', 'falls', 'vesper', 'basin'],
    lines: [[[55,5],[36,10],[24,27],[27,42],[44,56],[66,52],[77,34],[63,41],[48,36],[43,22],[55,5]],
      [[63,14],[69,21],[82,20]]],
    lights: [[55,5],[24,27],[44,56],[77,34]],
    greeting: ['Hold the mirror by the edge. The last traveller left a thumbprint on the moon.',
      '拿邊緣就好。上個旅人呀，在月亮上留了半枚指印。'],
  },
  {
    id: 'ori', en: 'Ori', zh: '奧梨', role: ['Plume archivist', '羽譜學者'],
    sign: ['The Quill', '金翎座'], hue: 0x92dcff, start: 4, end: 17, eyes: 1.31,
    duty: ['Framing a wingbeat', '捕捉展翼瞬間'], trade: 'rookery',
    route: ['spire', 'spirefall', 'rookery', 'library', 'carillon'],
    lines: [[[14,56],[34,43],[67,20],[84,6],[59,9],[35,19],[37,25],[25,28],[24,47]],
      [[84,6],[76,26],[64,31],[66,35],[44,46],[25,49]],[[40,39],[42,26]]],
    lights: [[14,56],[35,19],[84,6],[76,26],[44,46]],
    greeting: ['A falling feather takes eight seconds to reach my desk. Enough time to put down my tea and catch it.',
      '金羽從崖頂飄到桌面要八秒。夠我放下茶杯，伸手接住。'],
  },
  {
    id: 'fern', en: 'Fern', zh: '蕨音', role: ['Silk gardener', '織光園丁'],
    sign: ['The Glasswing', '琉蝶座'], hue: 0x85edbf, start: 7, end: 19, eyes: 1.25,
    duty: ['Winding sun silk', '捲繞光絲'], trade: 'glasshouse',
    route: ['rift', 'canopy', 'glasshouse', 'skyport'],
    lines: [[[50,30],[34,14],[12,9],[18,29],[33,35],[22,47],[32,56],[50,37],[68,56],[78,47],[67,35],[82,29],[88,9],[66,14],[50,30]],
      [[43,18],[50,30],[50,47]],[[50,30],[57,18]]],
    lights: [[12,9],[32,56],[88,9],[68,56]],
    greeting: ['I leave one pane open every morning. The first wing through it chooses the colour of today’s silk.',
      '每天清早我都留一扇窗。第一隻飛進來的蝶，決定了今天絲線的顏色。'],
  },
  {
    id: 'tavi', en: 'Tavi', zh: '塔維', role: ['Sun lens cutter', '日鏡雕師'],
    sign: ['The Sunwheel', '日輪座'], hue: 0xff9a62, start: 5, end: 18, eyes: 1.43,
    duty: ['Cutting a lens', '切磨聚光鏡'], trade: 'sunfall',
    route: ['mill', 'sunfall', 'sunpost', 'orchard'],
    lines: [[[50,4],[58,21],[74,13],[68,29],[90,34],[66,40],[72,54],[57,48],[50,61],[42,47],[28,54],[34,40],[10,34],[32,29],[26,13],[42,21],[50,4]],
      [[50,20],[63,33],[50,46],[37,33],[50,20]]],
    lights: [[50,4],[90,34],[50,61],[10,34]],
    greeting: ['I wore this lens round my neck once. Burnt a perfect circle in my best apron.',
      '我曾把這枚鏡片掛在胸口。你看，最好的圍裙上就多了一個正圓的洞。'],
  },
  {
    id: 'nori', en: 'Nori', zh: '蓮舟', role: ['Lantern folder', '摺燈師'],
    sign: ['The Lotus', '青蓮座'], hue: 0xffa8c9, start: 14, end: 4, eyes: 1.4,
    duty: ['Folding a lantern', '摺疊燈瓣'], trade: 'lotusmere',
    route: ['abbey', 'tidebell', 'lotusmere'],
    lines: [[[50,52],[35,29],[50,5],[65,29],[50,52],[24,44],[8,20],[35,29]],[[50,52],[76,44],[92,20],[65,29]],[[24,56],[50,52],[76,56]]],
    lights: [[8,20],[50,5],[92,20]],
    greeting: ['The paper is thin enough for a moth to carry. A wish weighs rather more.',
      '這張紙輕得連飛蛾都能背走。許了願以後，倒會重上許多。'],
  },
  {
    id: 'brine', en: 'Brine', zh: '潮汐', role: ['Whale listener', '聽鯨人'],
    sign: ['The Sounding', '潛鯨座'], hue: 0x89cfff, start: 16, end: 8, eyes: 1.29,
    duty: ['Listening for echoes', '聽取海灣回音'], trade: 'starbay',
    route: ['kiln', 'mistfen', 'starbay'],
    lines: [[[8,37],[19,23],[40,18],[61,22],[77,37],[74,23],[67,12],[83,16],[95,7],[90,24],[77,37],[54,48],[27,48],[8,37]],
      [[43,37],[59,56],[62,43]],[[26,31],[31,33]]],
    lights: [[8,37],[40,18],[95,7]],
    greeting: ['I spent a winter answering a whale across the bay. In spring the ice broke, and my echo swam away.',
      '那年冬天，我跟對岸的鯨聊了好久。春天冰一裂，我的回音就游走了。'],
  },
  {
    id: 'rivet', en: 'Rivet', zh: '河釘', role: ['Sluice engineer', '水閘機師'],
    sign: ['The Cascade', '虹泉座'], hue: 0x79ebe7, start: 5, end: 21, eyes: 1.35,
    duty: ['Reading the gauge', '檢查水壓'], trade: 'aqueduct',
    route: ['moonroot', 'frostveil', 'moonsail', 'aqueduct'],
    lines: [[[8,43],[20,22],[36,10],[50,5],[65,10],[80,22],[92,43]],[[20,22],[19,48],[31,56],[46,52],[63,57],[81,48],[80,22]],
      [[36,10],[36,36]],[[65,10],[65,36]],[[50,16],[42,32],[50,44],[58,32],[50,16]]],
    lights: [[20,22],[50,5],[80,22],[50,44]],
    greeting: ['Put an ear to the rail. I know which spring is flowing by the way the bolts hum.',
      '耳朵貼著欄杆聽。光憑螺栓的嗡鳴，我就知道是哪一道泉水來了。'],
  },
]

const places = new Map(sites.map(s => [s.id, s]))
export const keepers = constellations.map(({ trade, route, ...spec }) => ({
  ...spec, home: places.get(trade), stops: route.map(id => places.get(id)),
}))
export const keeperById = Object.fromEntries(keepers.map(k => [k.id, k]))
const trails = new Map(keepers.flatMap(k => k.stops.map(site => [site, k])))
export const keeperFor = site => trails.get(site)
