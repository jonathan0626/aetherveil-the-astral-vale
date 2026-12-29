import {
  skylineTrails,
  eyriePath,
  highRoad,
  districtRoads,
  hallRoads,
  ridgeHeight,
  rideCurrent,
} from './high-road.js'

// Metres. North is -Z, east is +X. The same height field drives terrain,
// walking, the map, grass placement and the landing floor.
export const terrainSpacing = (low) => 72 / (low ? 34 : 48)
export const radius = 2087
// Keep a 210 m skyline behind the rim from a chase camera on the opposite peak.
export const farPlane = 2 * radius + 240
export const halls = [
  { id: 'skyhouse', en: 'Whalewatch Dome', zh: '鯨歌星台', x: -431, y: 66, z: -430, hue: 0x85d9ff },
  {
    id: 'glassworks',
    en: 'Fireglass Workshop',
    zh: '焰琉工坊',
    x: 598,
    y: 45,
    z: -119,
    hue: 0xff9845,
  },
  { id: 'songhall', en: 'Hall of Reeds', zh: '風簧樂堂', x: -327, y: 52, z: 503, hue: 0xffcb88 },
]
export const spawn = { x: 0, z: 78 }
export const seals = [
  { id: 'spire', zh: '星鐘王庭', en: 'The Astral Court', x: 0, z: -85, y: 8, hue: 0xffce6c },
  { id: 'grove', zh: '紫藤聖林', en: 'Wisteria Hollow', x: -121, z: 6, y: 11, hue: 0xf69fff },
  { id: 'observatory', zh: '日晷之丘', en: 'The Sun Dial', x: -76, z: 148, y: 18, hue: 0xff986c },
  { id: 'abbey', zh: '潮汐修院', en: 'Tidal Cloister', x: 113, z: 92, y: 4, hue: 0x70ffea },
  { id: 'rift', zh: '冰晶裂谷', en: 'Frostfall', x: 136, z: -87, y: 16, hue: 0x86caff },
]
export const home = { id: 'home', ...spawn, zh: '湖光長橋', en: 'Mirrorlake Bridge', y: 5 }
export const village = {
  id: 'village',
  zh: '暮燈市集',
  en: 'Lamplight',
  x: 66,
  y: 15,
  z: 164,
  hue: 0xffbc6a,
}
export const falls = {
  id: 'falls',
  zh: '月瀑洞窟',
  en: 'Moonveil Falls',
  x: -171,
  y: 19,
  z: -78,
  hue: 0x83f8de,
}
// Travel pads, the atlas and terrain share the same surveyed coordinates.
export const frontiers = [
  {
    id: 'spirefall',
    zh: '霜星冰原',
    en: 'Starfrost',
    x: -60,
    z: -285,
    y: 43,
    hue: 0x8af5ff,
    species: 'colossus',
  },
  {
    id: 'canopy',
    zh: '翡翠樹庭',
    en: 'Jade Canopy',
    x: 286,
    z: -10,
    y: 21,
    hue: 0x87efb4,
    species: 'scarab',
  },
  {
    id: 'kiln',
    zh: '燼火熔谷',
    en: 'Cinder Vale',
    x: -205,
    z: 202,
    y: 29,
    hue: 0xff9057,
    species: 'scorpion',
  },
]
// Exploration landmarks have no patrol table. Keep them separate from
// the three combat frontiers so existing achievements retain their goals.
export const havens = [
  { id: 'vesper', zh: '暮星月門', en: 'Vesper Arch', x: -358, z: -42, y: 44, hue: 0xdba6ff },
  { id: 'harps', zh: '風琴岬', en: 'Wind Harps', x: 128, z: 331, y: 36, hue: 0xffc578 },
]
// Two wildlife lookouts, separate from the duet and elite patrols.
export const sanctuaries = [
  {
    id: 'rookery',
    en: 'Cloudspire Roost',
    short: 'Cloudspire',
    zh: '雲冠棲峰',
    x: -214,
    z: -380,
    y: 53,
    hue: 0xffb486,
  },
  {
    id: 'glasshouse',
    en: 'Glasswing Conservatory',
    short: 'Glasswing',
    zh: '琉光花房',
    x: 346,
    z: -264,
    y: 39,
    hue: 0x82f7cb,
  },
]
// Scenic stops have no pin, fast travel unlock or achievement requirement.
export const retreats = [
  { id: 'camp', en: 'Stargazer’s camp', zh: '觀星營地', x: 38, y: 48, z: 484, clear: 21 },
  { id: 'bluebell', x: -253, y: 36, z: 65, clear: 14 },
  { id: 'foxglove', x: 218, y: 41, z: 144, clear: 14 },
]
// Each of the three outer districts answers a different exploration spell.
export const districts = [
  {
    id: 'library',
    en: 'Starfall Library',
    short: 'Starfall',
    zh: '星落書殿',
    x: 94,
    z: -505,
    y: 63,
    hue: 0xdcc1ff,
    spell: 'nova',
    pitch: 0.29,
    entry: 8,
  },
  {
    id: 'basin',
    en: 'Silverveil Basin',
    short: 'Silverveil',
    zh: '銀瀑水庭',
    x: -506,
    z: 36,
    y: 42,
    hue: 0x85e9ff,
    spell: 'blink',
    pitch: 0.22,
    entry: 11,
  },
  {
    id: 'mill',
    en: 'Honeywind Mill',
    short: 'Honeywind',
    zh: '蜜風磨坊',
    x: 453,
    z: 212,
    y: 37,
    hue: 0xffce78,
    spell: 'bloom',
    pitch: 0.31,
    entry: 6,
  },
]
export const skyline = [
  {
    id: 'skyport',
    en: 'Zephyr Anchorage',
    short: 'Zephyr',
    zh: '風帆空港',
    x: 491,
    z: -560,
    y: 69,
    hue: 0x6bede5,
    entry: 14,
    pitch: 0.25,
  },
  {
    id: 'tidebell',
    en: 'Tidebell Sanctuary',
    short: 'Tidebell',
    zh: '潮音鐘庭',
    x: 443,
    z: 588,
    y: 39,
    hue: 0x87cfff,
    entry: 14,
    pitch: 0.21,
  },
  {
    id: 'moonroot',
    en: 'Moonroot Garden',
    short: 'Moonroot',
    zh: '月華樹庭',
    x: -731,
    z: -68,
    y: 55,
    hue: 0xffade2,
    entry: 14,
    pitch: 0.31,
  },
  {
    id: 'carillon',
    en: 'Hushbell Abbey',
    short: 'Hushbell',
    zh: '靜鈴修院',
    x: 32,
    z: -824,
    y: 81,
    hue: 0xffdb8d,
    entry: 14,
    pitch: 0.29,
  },
  {
    id: 'starbay',
    en: 'Starwhale Bay',
    short: 'Starbay',
    zh: '星鯨灣',
    x: -668,
    z: 620,
    y: 78,
    hue: 0x82edec,
    entry: 14,
    pitch: 0.25,
  },
  {
    id: 'sunfall',
    en: 'Sunfall Terraces',
    short: 'Sunfall',
    zh: '曦瀑天階',
    x: 982,
    z: 32,
    y: 62,
    hue: 0xffb25a,
    entry: 14,
    pitch: 0.22,
  },
  {
    id: 'lotusmere',
    en: 'Lotusmere Pavilion',
    short: 'Lotusmere',
    zh: '蓮燈水庭',
    x: 58,
    z: 1110,
    y: 46,
    hue: 0xff98ab,
    entry: 14,
    pitch: 0.203,
  },
  {
    id: 'frostveil',
    padHeight: 0.058,
    en: 'Frostveil Cloister',
    short: 'Frostveil',
    zh: '霜蝶迴廊',
    x: -770,
    z: -992,
    y: 87,
    hue: 0x97edff,
    entry: 20,
    pitch: 0.2,
  },
]
// The post is a travel destination, separate from the skyline puzzles.
export const sunpost = {
  id: 'sunpost',
  en: 'Dawnwing Post',
  short: 'Dawnwing',
  zh: '晨翼驛站',
  x: 1050,
  z: -915,
  y: 79,
  hue: 0xffbb74,
  entry: 20,
  padHeight: 0.06,
  pitch: 0.29,
}
export const mistfen = {
  id: 'mistfen',
  en: 'Mistbell Fen',
  short: 'Mistbell',
  zh: '霧鈴澤',
  x: -1170,
  z: 1000,
  y: 55,
  hue: 0x91e6cb,
  entry: 21,
  padHeight: 0.06,
  pitch: 0.22,
}
export const orchard = {
  id: 'orchard',
  en: 'Amberwind Orchard',
  short: 'Amberwind',
  zh: '琥珀果園',
  x: 1250,
  z: 1130,
  y: 68,
  hue: 0xffb269,
  entry: 22,
  padHeight: 0.06,
  pitch: 0.21,
  clear: 44,
}
export const moonsail = {
  id: 'moonsail',
  en: 'Moonsail Observatory',
  short: 'Moonsail',
  zh: '月帆天文台',
  x: 120,
  z: -1810,
  y: 104,
  hue: 0x87defe,
  entry: 24,
  padHeight: 0.06,
  pitch: 0.22,
  clear: 48,
}
export const aqueduct = {
  id: 'aqueduct',
  en: 'Prism Aqueduct',
  short: 'Prism',
  zh: '虹泉水廊',
  x: -1570,
  z: 44,
  y: 76,
  hue: 0x64e5df,
  entry: 23,
  padHeight: 0.06,
  pitch: 0.16,
  clear: 44,
}
// A waystation between landings, with no fast travel pin.
export const silkFord = {
  id: 'silkFord', en: 'Silk Mill', zh: '緋絹風磨', x: 1530, y: 77, z: 226, clear: 25,
}
export const cloudloom = {
  id: 'cloudloom', en: 'Cloudloom Spire', short: 'Cloudloom', zh: '雲織天塔',
  x: 1980, z: 180, y: 98, entry: 12, padHeight: 0.06, pitch: 0.21,
  clear: 38, hue: 0x74e8de,
}
export const ridgeSites = [...skyline, sunpost, mistfen, orchard, moonsail, aqueduct, cloudloom]
const uplands = [...frontiers, ...havens, ...sanctuaries, ...districts]
export const landmarks = [village, falls, ...uplands, ...ridgeSites]
export const sites = [home, ...seals, ...landmarks]
// Each gate is the safe southern edge of a clearing. Keep the lake untouched.
export const eyrie = {
  id: 'gale', rank: 7, en: 'Windloom Eyrie', zh: '織風巢庭', x: 1390, y: 66, z: 111, hue: 0x63e3d2,
}
export const gates = [
  {
    id: 'mirror',
    rank: 1,
    en: 'Glasswater',
    zh: '鏡湖水庭',
    x: -34,
    y: 0.12,
    z: 14,
    hue: 0x80edff,
  },
  { id: 'ember', rank: 3, en: 'Emberfield', zh: '餘燼原野', x: -32, y: 15, z: 160, hue: 0xffab72 },
  { id: 'crown', rank: 5, en: 'Northwatch', zh: '北境哨塔', x: 57, y: 19, z: -150, hue: 0xdd98ff },
  { id: 'briar', rank: 2, en: 'Thornwood', zh: '荊棘森境', x: -157, y: 24, z: 72, hue: 0x74ed91 },
  { id: 'frost', rank: 4, en: 'Rimefell', zh: '霜牙山脊', x: 161, y: 17, z: -40, hue: 0x8dc7ff },
  { id: 'storm', rank: 6, en: 'Stormrest', zh: '雷鳴高地', x: 151, y: 8, z: 42, hue: 0xffdc73 },
  eyrie,
]
// The three high passes join existing footpaths well inside the old ridgeline.
export const passes = [
  [
    [-40, -150],
    [-48, -184],
    [-65, -222],
    [-59, -253],
    [-60, -285],
    [-60, -317],
  ],
  [
    [136, -87],
    [175, -85],
    [205, -65],
    [228, -30],
    [249, -4],
    [286, -10],
    [312, -33],
  ],
  [
    [-107, 146],
    [-139, 158],
    [-167, 184],
    [-192, 201],
    [-205, 202],
    [-217, 235],
  ],
]
export const havenTrails = [
  [
    [-171, -41],
    [-221, -32],
    [-258, -54],
    [-293, -41],
    [-321, -37],
    [-355, -37],
    [-358, -42],
  ],
  [
    [66, 196],
    [72, 222],
    [97, 259],
    [113, 288],
    [118, 309],
    [121, 322],
    [128, 331],
    [128, 342],
  ],
]
export const sanctuaryTrails = [
  [
    [-65, -222],
    [-108, -230],
    [-121, -259],
    [-159, -278],
    [-194, -318],
    [-214, -340],
    [-214, -380],
  ],
  [
    [205, -65],
    [229, -114],
    [267, -144],
    [292, -186],
    [327, -200],
    [346, -225],
    [346, -264],
  ],
]
export const tracks = [
  ...skylineTrails,
  eyriePath,
  ...hallRoads,
  ...districtRoads,
  ...highRoad,
  ...sanctuaryTrails,
  ...havenTrails,
  ...passes,
  [
    [-76, 148],
    [-47, 161],
    [-21, 142],
    [3, 108],
    [0, 86],
  ],
  [
    [3, 108],
    [42, 124],
    [66, 132],
    [66, 164],
    [66, 196],
    [112, 162],
    [135, 126],
    [113, 92],
  ],
  [
    [-121, 6],
    [-150, -22],
    [-171, -41],
    [-171, -78],
  ],
  [
    [-171, -41],
    [-141, -48],
    [-104, -45],
  ],
  [
    [-104, -45],
    [-99, -102],
    [-72, -135],
    [-40, -150],
    [35, -162],
    [90, -152],
    [110, -118],
  ],
  [
    [0, 86],
    [-30, 89],
    [-58, 110],
    [-76, 148],
    [-107, 146],
    [-148, 95],
    [-133, 46],
    [-121, 6],
    [-104, -45],
    [-73, -72],
    [-49, -63],
    [0, -63],
  ],
  [
    [0, 86],
    [49, 72],
    [74, 78],
    [113, 92],
    [144, 56],
    [103, 12],
    [100, -31],
    [136, -87],
    [110, -118],
    [74, -102],
    [54, -68],
    [0, -63],
  ],
]
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const mix = (a, b, t) => a + (b - a) * t
export function ease(a, b, x) {
  const f = clamp((x - a) / (b - a), 0, 1)
  return f * f * (3 - 2 * f)
}
export function prng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const rand = prng(1211)
const field = Float32Array.from({ length: 16384 }, () => rand() * 2 - 1)
const at = (i, j) => field[(i & 127) + ((j & 127) << 7)]
export function noise(x, z) {
  const a = Math.floor(x),
    b = Math.floor(z)
  const f = ease(0, 1, x - a),
    g = ease(0, 1, z - b)
  return mix(mix(at(a, b), at(a + 1, b), f), mix(at(a, b + 1), at(a + 1, b + 1), f), g)
}
const segments = tracks.flatMap((points) =>
  points.slice(1).map(([x, z], i) => {
    const [a, b] = points[i],
      dx = x - a,
      dz = z - b
    return { a, b, dx, dz, scale: 1 / (dx * dx + dz * dz) }
  }),
)
// Distance to a trail changes by at most the distance walked. At the
// centre of a grid cell, any segment farther than nearest + two half
// diagonals cannot be closest anywhere inside it. Retain exact distances
// for the terrain's scanline skipping, including at a cell boundary.
function segmentDistanceSq(x, z, { a, b, dx, dz, scale }) {
  const u = x - a,
    v = z - b,
    t = clamp((u * dx + v * dz) * scale, 0, 1)
  return (u - t * dx) ** 2 + (v - t * dz) ** 2
}
function nearestTrail(x, z, candidates) {
  let best = Infinity
  for (const segment of candidates) best = Math.min(best, segmentDistanceSq(x, z, segment))
  return Math.sqrt(best)
}
const cellSize = 48
const cellCount = Math.ceil((radius + 32) / cellSize)
function nearbyTrails(i, j, span, candidates) {
  const x = (i - cellCount + span / 2) * cellSize,
    z = (j - cellCount + span / 2) * cellSize
  const range = nearestTrail(x, z, candidates) + Math.SQRT2 * cellSize * span
  return candidates.filter((s) => segmentDistanceSq(x, z, s) <= range * range)
}
// Cull distant roads once per 4×4 block at startup. The same bound
// applies at either scale, so cell lookups remain exact on every seam.
const trailGrid = Array.from({ length: cellCount * 2 }, () => [])
for (let i = 0; i < trailGrid.length; i += 4)
  for (let j = 0; j < trailGrid.length; j += 4) {
    const block = nearbyTrails(i, j, 4, segments)
    for (let a = i; a < Math.min(i + 4, trailGrid.length); a++)
      for (let b = j; b < Math.min(j + 4, trailGrid.length); b++)
        trailGrid[a][b] = nearbyTrails(a, b, 1, block)
  }
export function pathDistance(x, z) {
  const i = cellCount + Math.floor(x / cellSize)
  const j = cellCount + Math.floor(z / cellSize)
  return nearestTrail(x, z, trailGrid[i]?.[j] ?? segments)
}
// Cut two walkable switchbacks into the noisy outer ridges. Ease into
// the existing passes at each fork and feather the shoulders into the rock.
const contours = [
  [41, 42, 46, 50, 53, 53, 53],
  [26, 40, 47, 46, 42, 39, 39],
]
const grades = sanctuaryTrails.map((trail, i) =>
  trail.slice(1).map(([x, z], j) => {
    const [a, b] = trail[j],
      dx = x - a,
      dz = z - b
    return {
      a,
      b,
      dx,
      dz,
      scale: 1 / (dx * dx + dz * dz),
      lo: contours[i][j],
      hi: contours[i][j + 1],
    }
  }),
)
function gradeTrail(x, z, h, i) {
  const route = grades[i]
  let weight = 0,
    total = 0,
    closest = 26 ** 2
  for (const { a, b, dx, dz, scale, lo, hi } of route) {
    const u = x - a,
      v = z - b
    const t = clamp((u * dx + v * dz) * scale, 0, 1)
    const d2 = (u - t * dx) ** 2 + (v - t * dz) ** 2
    if (d2 >= 26 ** 2) continue
    closest = Math.min(closest, d2)
    const w = (1 - d2 / 26 ** 2) ** 3 / (16 + d2)
    weight += w
    total += w * mix(lo, hi, t)
  }
  if (!weight) return h
  const fork = (x - route[0].a) ** 2 + (z - route[0].b) ** 2
  return mix(h, total / weight, (1 - ease(3, 26, Math.sqrt(closest))) * ease(0, 16 ** 2, fork))
}
function box(x, z, w, h) {
  return Math.max(0, Math.abs(x) - w, Math.abs(z) - h)
}
export function marshRadius(x, z) {
  return Math.hypot((x - 58) / 190, (z - 1030) / 126)
}

// The southwest basin opens below the whale cliffs. Share its footprint
// with the travel chart and the ground shader's damp sedge banks.
export function fenCover(x, z, dist) {
  if (x >= -520 || z <= 662) return 0
  return ease(520, 695, -x) * ease(662, 809, z) * ease(1040, 1144, dist)
}

// Slope orchards begin above the Tidebell fields. The road rises
// through three curved terraces, each broken by a shallow grass hollow.
export function orchardCover(x, z, dist) {
  if (x <= 454 || z <= 340 || dist <= 788) return 0
  return ease(454, 616, x) * ease(340, 525, z) * ease(788, 954, dist)
}

// Beyond the abbey, blue limestone rises between the two older passes.
// Shared by the terrain, the birch line and the moonflower meadows.
export function moonCover(x, z) {
  if (z >= -923 || Math.abs(x - moonsail.x) >= 435) return 0
  return ease(923, 1092, -z) * (1 - ease(255, 435, Math.abs(x - moonsail.x)))
}

// Share the snowline with the ground colour and conifer placement.
export function snowCover(x, z, dist) {
  if (x >= -220 || z >= -254 || dist < 724) return 0
  return ease(724, 933, dist) * ease(220, 412, -x) * ease(254, 449, -z)
}

// Limestone gives way to the old snowline and reed beds at either pass.
export function springCover(x, z) {
  if (x >= -790 || z < -640 || z > 740) return 0
  return ease(790, 1030, -x) * (1 - ease(394, 690, Math.abs(z - 50)))
}
export function loomCover(x, z) {
  if (x <= 1000 || z <= 0 || z > 650) return 0
  return ease(1000, 1180, x) * ease(0, 112, z) * (1 - ease(388, 650, z))
}

// Bucket each outer landmark once, including the entire blended shoulder.
// Preserve the original layering order where two shoulders overlap.
const terrainCell = (n) => cellCount + Math.floor(n / cellSize)
const terrainGrid = []
const meadowEdge = 122
function indexTerrain(layer, feature, edge) {
  for (let i = terrainCell(feature.x - edge); i <= terrainCell(feature.x + edge); i++) {
    const column = (terrainGrid[i] ??= [])
    for (let j = terrainCell(feature.z - edge); j <= terrainCell(feature.z + edge); j++) {
      const cell = (column[j] ??= { meadows: [], foundations: [] })
      cell[layer].push(feature)
    }
  }
}
function indexFoundations(sites, minDistance, edge) {
  for (const { x, y, z, clear: flat = 35 } of sites) {
    const outer = edge ?? flat + 26
    indexTerrain('foundations', { x, y, z, minDistance, flat, outer }, outer)
  }
}
for (const site of uplands) indexTerrain('meadows', site, meadowEdge)
indexFoundations(ridgeSites, 640, 77)
indexFoundations([silkFord], 640, 59)
indexFoundations([{ ...eyrie, z: eyrie.z - 12, clear: 32 }], 640, 70)
indexFoundations(halls, 515, 80)
indexFoundations(districts, 432, 63)
indexFoundations(retreats, 218)

function levelGround(x, z, h, site, flat, edge) {
  const dx = x - site.x,
    dz = z - site.z
  // Keep the final mix even at full weight so these calculations round
  // identically for terrain vertices, collision probes and saved positions.
  const weight = dx * dx + dz * dz >= edge * edge ? 1 : ease(flat, edge, Math.hypot(dx, dz))
  return mix(site.y, h, weight)
}
function valleyFloor(x, z, dist) {
  // Beyond this radius even the lowest shoreline noise saturates both
  // basin blends. Most of the world never needs this extra noise layer.
  const basin =
    dist >= 70 * (1.3 + 0.077)
      ? 1.3
      : Math.hypot(x / 70, z / 46) + noise(0.04 * x, 0.04 * z) * 0.077
  let h = -5 + (9 + 1.7 * noise(x / 40, z / 40)) * ease(0.81, 1.17, basin)
  if (dist > 80)
    h += ease(80, 216, dist) * (14 + 12 * noise(x / 56, z / 56) + 7 * noise(x / 26, z / 26))
  if (basin > 0.9)
    h +=
      (2.1 * noise(x / 18, z / 18) +
        0.42 * noise(x / 5.4, z / 5.4) +
        0.11 * noise(x / 1.8, z / 1.8)) *
      ease(0.9, 1.3, basin)
  return h
}

// Ease only the footpath and its shoulders across the steepest foothill
// crests. Match the endpoints of the existing roads so neighbouring
// settlements, battle clearings and the highland saddles stay level.
function cutPass(x, z, h) {
  if (z > 195 && z < 266 && x > 54 && x < 116) {
    const path = z <= 222 ? 66 + (z - 196) * 6 / 26 : 72 + (z - 222) * 25 / 37
    const verge = 1 - ease(3.5, 11, Math.abs(x - path))
    const grade = 15 + 18.8 * ease(195, 243, z)
    return mix(h, grade, verge * ease(195, 199, z) * (1 - ease(244, 266, z)))
  }
  if (z < -164 && z > -246 && x > -77 && x < -30) {
    const path = z >= -184 ? -48 + (z + 184) * 8 / 34
      : z >= -222 ? -48 + (z + 184) * 17 / 38 : -65 - (z + 222) * 6 / 31
    const verge = 1 - ease(3.5, 11, Math.abs(x - path))
    const grade = 13 + 30 * ease(173, 232, -z)
    return mix(h, grade, verge * ease(164, 177, -z) * (1 - ease(232, 246, -z)))
  }
  if (x < -187 && x > -293 && z > -66 && z < -20) {
    const path = x < -258 ? -54 - (x + 258) * 13 / 35
      : x < -221 ? -32 + (x + 221) * 22 / 37 : -32 - (x + 221) * 9 / 50
    const verge = 1 - ease(3.5, 11, Math.abs(z - path))
    const rise = 14.5 + 30 * ease(190, 284, -x)
    return mix(h, rise, verge * ease(187, 201, -x) * (1 - ease(280, 293, -x)))
  }
  if (x > -152 && x < -115 && z > 18 && z < 76) {
    const grade = ease(19, 68, z)
    const verge = 1 - ease(3.5, 9, Math.abs(x + 121 + 0.3 * (z - 6)))
    return mix(h, 11 + 13 * grade, verge * ease(18, 25, z) * (1 - ease(67, 76, z)))
  }
  if (x > -72 && x < -40 && z < -124 && z > -162) {
    const verge = 1 - ease(4, 10, Math.abs(z + 135 + (x + 72) * 15 / 32))
    return mix(h, 14 - 1.6 * ease(-72, -40, x), verge * ease(-72, -65, x) * (1 - ease(-49, -40, x)))
  }
  return h
}

export function heightAt(x, z) {
  const dist = Math.sqrt(x * x + z * z)
  const harvest = orchardCover(x, z, dist)
  const moon = moonCover(x, z)
  const snow = moon === 1 ? 0 : snowCover(x, z, dist)
  const postal =
    x > 538 && z < -340 && dist > 738
      ? ease(538, 691, x) * ease(340, 545, -z) * ease(738, 903, dist)
      : 0
  const coast =
    dist > 793 && x < -307 && z > 275
      ? ease(793, 865, dist) * ease(307, 463, -x) * ease(275, 436, z)
      : 0
  // The outer regions wholly replace the valley outside their transition
  // bands. Skip six underlying noise samples there, including during map bake.
  const exposed = moon < 1 && harvest < 1 && snow < 1 && postal < 1 && coast < 1
  let h = exposed ? valleyFloor(x, z, dist) : 0
  let local,
    fen = 0
  if (dist > 190) {
    local = terrainGrid[terrainCell(x)]?.[terrainCell(z)]
    // The old backdrop is now traversable. Break its ridge into highland
    // saddles and low, gently undulating plateaus with level landing sites.
    const ridge = noise(x / 24, z / 24)
    const detail = noise(x / 9, z / 9)
    if (exposed) h += ease(202, 311, dist) * (37 + 21 * ridge + 7 * detail)
    // The southern trail descends into an alluvial bowl. Its shallow
    // channels run between dry hummocks and a pair of raised banks.
    if (z > 742 && Math.abs(x - 58) < 396) {
      const bank = marshRadius(x, z)
      if (bank < 1.88) {
        const hummock = 9 * ridge + 3 * detail + 2 * noise(x / 5, z / 5)
        const gravel = 45.68 + 0.16 * detail + Math.max(0, hummock - 1.2) * 0.48
        const shore = 3.1 * ease(0.83, 1.11, bank + 0.095 * ridge)
        const hills = ease(1.05, 1.52, bank) * (16 + 8 * ridge + 3 * detail)
        h = mix(gravel + shore + hills, h, ease(1.52, 1.88, bank))
      }
    }
    // The east escarpment breaks into broad ochre shelves. Grading
    // happens after the terraces so the footpaths stay walkable.
    if (x > 716 && Math.abs(z - 32) < 306) {
      const mixIn = ease(716, 841, x) * (1 - ease(185, 306, Math.abs(z - 32)))
      const bench = x - 730 + 23 * ridge + 5 * detail - 0.15 * Math.abs(z - 32)
      const canyon =
        48 +
        ridge * 5 +
        detail * 1.5 +
        14 * ease(28, 50, bench) -
        12 * ease(87, 112, bench) +
        19 * ease(150, 172, bench) +
        13 * ease(194, 218, bench)
      h = mix(h, canyon, mixIn)
    }
    // Wind-swept shelves rise towards the bay on the southwest rim.
    // Cut the trails afterwards so every terrace has a gentle way up.
    if (coast) {
      const line = dist + 15 * ridge + 2 * detail
      const shelf =
        48 +
        3 * ridge +
        detail +
        8 * ease(818, 836, line) +
        9 * ease(858, 876, line) +
        9 * ease(897, 913, line)
      h = mix(h, shelf, coast)
      fen = fenCover(x, z, dist)
      if (fen) {
        // Two raised banks bracket a winding channel. Uneven hummocks
        // give the wet flats texture without forcing a climb at each bend.
        const channel = z - 950 - 0.19 * (x + 947) + 18 * ridge + 5 * detail
        const bluff = ease(33, 132, Math.abs(channel))
        const wetland = 53 + 2 * ridge + detail + bluff * (13 + 5 * ridge + detail)
        h = mix(h, wetland, fen)
      }
    }
    if (harvest) {
      const contour = 0.65 * x + 0.76 * z + 22 * ridge + 6 * detail
      const terraces =
        44 +
        9 * ease(844, 893, contour) +
        10 * ease(1048, 1097, contour) +
        7 * ease(1284, 1319, contour)
      const hollow = 1 - ease(14, 118, Math.abs(x - z - 46 + 21 * ridge))
      h = mix(h, terraces + 6 * ridge + 1.75 * detail - 14 * hollow, harvest)
    }
    // High cirques carved along two diagonal moraines. Keep the hanging
    // valley between them below the sightline from the last approach.
    if (snow) {
      const bend = 0.8 * x - 0.6 * z + 18 * ridge
      const spine = 1 - ease(5, 76, Math.abs(Math.abs(bend) - 149))
      const rise = 59 + 25 * ease(768, 1195, dist)
      // Even at peak noise the crown leaves five metres below the broom ceiling.
      h = mix(h, rise + 6 * ridge + 2 * detail + spine * (15 + 3 * ridge), snow)
    }
    // Two old postal roads climb opposite shoulders of a wind-cut valley.
    // The saddle opens towards the tower on the last leg of each route.
    if (postal) {
      const cross = 0.57 * x + 0.82 * z + 19 * ridge
      const spine = ease(4, 94, Math.abs(cross)) * (1 - ease(120, 240, Math.abs(cross)))
      const rise = 47 + 17 * ease(784, 1370, dist)
      h = mix(h, rise + (21 + 5 * ridge) * spine + 6 * ridge + 2 * detail, postal)
    }
    if (moon) {
      // A sinuous ravine separates the two shoulders. Its last lip falls
      // away before the plateau, opening a view of the observatory.
      const run = x - moonsail.x + 46 * noise(z / 142, 6) + 14 * ridge
      const line = -z - 0.19 * Math.abs(run) + 22 * ridge + 6 * detail
      const ledges =
        72 + 9 * ease(985, 1069, line) + 8 * ease(1244, 1307, line) + 11 * ease(1508, 1616, line)
      const ravine = (1 - ease(28, 148, Math.abs(run))) * (1 - ease(1460, 1720, -z))
      h = mix(h, ledges - 24 * ravine + 5 * ridge + 2 * detail, moon)
    }
    if (x < -790 && z > -640 && z < 740) {
      // Limestone shelves bend around two dry gullies. Keep the last terrace
      // low so the crown of the aqueduct is visible from the trail junction.
      const run = z + 0.17 * (x + 1400) + 35 * noise(x / 128, 5) + 12 * ridge
      const spur = Math.abs(Math.abs(run) - 218)
      const shelf = 59 + 15 * ease(880, 1320, -x) + 12 * (1 - ease(26, 112, spur))
      const cut = 16 * (1 - ease(5, 83, Math.abs(run + 58)))
      h = mix(h, shelf - cut + 5 * ridge + 2 * detail, springCover(x, z))
    }
    if (x > 1000 && z > 0 && z < 650) {
      // Two rolling escarpments frame a wind-cut ravine, then open onto the high court.
      const run = z - 180 - 64 * Math.sin((x - 1260) / 108)
      const pass = 64 + 14 * ease(1120, 1450, x) + 20 * ease(1590, 1920, x)
      const bluff = 17 * ease(78, 174, Math.abs(run)) - 27 * (1 - ease(12, 84, Math.abs(run + 104)))
      h = mix(h, pass + bluff + 6 * ridge + 2 * detail, loomCover(x, z))
    }
    if (local) {
      for (const site of local.meadows) {
        const r2 = (x - site.x) ** 2 + (z - site.z) ** 2
        if (r2 >= meadowEdge ** 2) continue
        const d = Math.sqrt(r2)
        const meadow =
          site.y +
          ease(site.species ? 14 : 24, site.species ? 42 : 46, d) *
            (1.92 * ridge + 0.69 * detail + 0.17 * noise(x / 3, z / 3))
        h = mix(h, meadow, (1 - ease(49, meadowEdge, d)) * ease(190, 236, dist))
      }
    }
  }
  h = mix(4.96, h, ease(0, 8, box(x, z - 77, 6, 24)))
  h = mix(7.97, h, ease(0, 12, box(x, z + 96, 53, 37)))
  if (x < -39 && x > -240 && z < -196 && z > -406) h = gradeTrail(x, z, h, 0)
  if (x > 179 && x < 372 && z < -39 && z > -290) h = gradeTrail(x, z, h, 1)
  if (dist > 280) h = ridgeHeight(x, z, h)
  // Beyond the old rim, a narrow saddle separates two traversable ridges.
  // The glacial and postal passes and the basin cut through the inner ridge.
  if ((dist > 1158 && dist < 1260) || dist > radius - 50) {
    const crown = 74 + 7 * noise(x / 55, z / 55) + 3 * noise(x / 16, z / 16)
    const weight =
      dist > radius - 50
        ? ease(radius - 50, radius + 5, dist)
        : ease(1158, 1213, dist) *
          (1 - ease(1213, 1260, dist)) *
          (1 - snow) *
          (1 - postal) *
          (1 - fen) *
          (1 - moon) *
          (1 - harvest) *
          (1 - loomCover(x, z)) *
          (1 - springCover(x, z))
    h = mix(h, crown, weight)
  }
  // Keep courtyards and lintels on a level foundation.
  if (local) {
    for (const site of local.foundations) {
      if (dist <= site.minDistance) continue
      const d2 = (x - site.x) ** 2 + (z - site.z) ** 2
      if (d2 < site.outer ** 2) h = mix(site.y, h, ease(site.flat, site.outer, Math.sqrt(d2)))
    }
  }
  if (x < 116 && x > -293 && z > -246 && z < 266) h = cutPass(x, z, h)
  if (dist > 230) return h
  for (let i = 1; i < seals.length; i++) h = levelGround(x, z, h, seals[i], 13, 40)
  h = levelGround(x, z, h, village, 31, 47)
  h = levelGround(x, z, h, falls, 23, 39)
  for (let i = 1; i < gates.length; i++) {
    const g = gates[i]
    const d2 = (x - g.x) ** 2 + (z - g.z + 12) ** 2
    if (d2 < 32 ** 2) h = mix(g.y, h, ease(16 ** 2, 32 ** 2, d2))
  }
  // The east edge of Ember's arena used to produce a steep roll-off at
  // the bridge fork. Feather it only outside the encounter's flat center.
  if (z > 106 && z < 138 && x > -28 && x < 14) {
    const path = 3 - (z - 108) * 24 / 34
    const verge = 1 - ease(3, 9, Math.abs(x - path))
    const grade = 3 + 12 * ease(111, 136, z)
    const outside = ease(16 ** 2, 19 ** 2, (x + 32) ** 2 + (z - 148) ** 2)
    h = mix(h, grade, outside * verge * ease(106, 113, z) * (1 - ease(135, 138, z)))
  }
  return h
}
export function isClear(x, z, r = 0) {
  return (
    (Math.abs(x) < 7 + r && z >= -61 - r && z < 105 + r) ||
    box(x, z + 96, 55, 39) < r + 1 ||
    pathDistance(x, z) < r + 2.4 ||
    (x + 380) ** 2 + (z + 148) ** 2 < (8 + r) ** 2 ||
    (x + 118) ** 2 + (z - 388) ** 2 < (8 + r) ** 2 ||
    (x - silkFord.x) ** 2 + (z - silkFord.z) ** 2 < (silkFord.clear + r) ** 2 ||
    (x - eyrie.x) ** 2 + (z - eyrie.z + 12) ** 2 < (33 + r) ** 2 ||
    (x - 1240) ** 2 + (z - 173) ** 2 < (14 + r) ** 2 ||
    (x - 1800) ** 2 + (z - 179) ** 2 < (14 + r) ** 2 ||
    ridgeSites.some((s) => (x - s.x) ** 2 + (z - s.z) ** 2 < ((s.clear ?? 35) + r) ** 2) ||
    halls.some((s) => (x - s.x) ** 2 + (z - s.z) ** 2 < (34 + r) ** 2) ||
    retreats.some((s) => (x - s.x) ** 2 + (z - s.z) ** 2 < (s.clear + r) ** 2) ||
    uplands.some(
      (site) =>
        (site.x - x) ** 2 + (site.z - z) ** 2 <
        ((site.spell ? 34 : site.species ? 18 : 24) + r) ** 2,
    ) ||
    Math.hypot(x - village.x, z - village.z) < 32 + r ||
    Math.hypot(x - falls.x, z - falls.z) < 28 + r ||
    gates.some((g) => (x - g.x) ** 2 + (z - g.z + 12) ** 2 < (17 + r) ** 2) ||
    seals.some((p) => Math.hypot(p.x - x, p.z - z) < 15 + r)
  )
}
function deck(z) {
  return z < 54 ? 8 - (z + 60) / 38 : 5
}
export function surface(x, z) {
  // The terrain is recessed 3 cm below the palace paving to avoid z-fighting.
  // The walkable surface follows the flagstones all the way to the hall.
  if (Math.abs(x) < 40 && z >= -122 && z <= -65) return 8
  if (Math.abs(x) <= 4.58 && z >= -60 && z <= 100) return deck(z)
  // The enchanted lake carries the walker just above its surface.
  return Math.max(0.12, heightAt(x, z))
}
export function newPilot() {
  return {
    ...spawn,
    court: false,
    y: 5,
    yaw: 0,
    pitch: 0.106,
    vx: 0,
    vz: 0,
    vy: 0,
    flying: false,
    landing: false,
    clearance: 0,
    third: false,
    front: false,
    onGround: true,
    stride: 0,
    bank: 0,
    windX: 0,
    windZ: 0,
  }
}
export function travel(p, site) {
  Object.assign(p, newPilot())
  if (site === home) return
  if (gates.includes(site)) {
    Object.assign(p, { x: site.x, y: surface(site.x, site.z), z: site.z, pitch: 0.08 })
    return
  }
  p.x = site.x
  if (site === village) {
    p.y = site.y
    p.z = site.z
    p.yaw = -Math.PI / 2
    // Frame both canopies and the two runners from the arrival medallion.
    p.pitch = 0.02
    return
  }
  // The waterfall chime behind the curtain should be in range on arrival.
  p.z = site.z + (site.entry ?? (site === falls ? 9.5 : 4.5))
  p.y = surface(p.x, p.z)
  if (site.spell || ridgeSites.includes(site)) {
    p.pitch = site.pitch
    return
  }
  p.pitch =
    site === falls
      ? 0.22
      : havens.includes(site) || sanctuaries.includes(site)
        ? 0.2
        : site.species
          ? 0.19
          : 0
}
export function flightMode(p, on = !p.flying) {
  p.flying = on
  if (on) {
    p.landing = false
    p.vy = 5
    p.onGround = false
  } else {
    p.landing = !p.onGround
    p.vy = clamp(p.vy, -4, 0)
  }
}
export function obstacles(solids, lintels = []) {
  const cells = new Map()
  // Over 100 cells now span the world. Include a margin for wide colliders.
  const stride = 2 * Math.ceil(radius / 12) + 32
  const key = (x, z) => Math.floor(x / 12) * stride + Math.floor(z / 12)
  // A removable solid can overlap several grid cells. Always visit the same
  // cells for insertion and removal, including the player's collision margin.
  function visit(item, operation) {
    const { x, z, r } = item
    for (let i = Math.floor((x - r - 1) / 12); i <= Math.floor((x + r + 1) / 12); i++)
      for (let j = Math.floor((z - r - 1) / 12); j <= Math.floor((z + r + 1) / 12); j++)
        operation(i * stride + j, item)
  }
  function insert(k, item) {
    const group = cells.get(k)
    if (group) group.push(item)
    else cells.set(k, [item])
  }
  function erase(k, item) {
    const group = cells.get(k)
    if (!group) return
    const index = group.indexOf(item)
    if (index >= 0) group.splice(index, 1)
    if (!group.length) cells.delete(k)
  }
  const add = (item) => visit(item, insert)
  const remove = (item) => visit(item, erase)
  for (const item of solids) add(item)
  const empty = []
  const nearby = (x, z) => cells.get(key(x, z)) || empty
  const roofs = new Map()
  for (const b of lintels) {
    for (
      let i = Math.floor((b.x - b.w / 2 - 1) / 12);
      i <= Math.floor((b.x + b.w / 2 + 1) / 12);
      i++
    )
      for (
        let j = Math.floor((b.z - b.d / 2 - 1) / 12);
        j <= Math.floor((b.z + b.d / 2 + 1) / 12);
        j++
      ) {
        const k = i * stride + j
        if (!roofs.has(k)) roofs.set(k, [])
        roofs.get(k).push(b)
      }
  }
  function barrier(x, y, z, height = 1.85, padding = 0.32) {
    return roofs
      .get(key(x, z))
      ?.find(
        (b) =>
          Math.abs(x - b.x) < b.w / 2 + padding &&
          Math.abs(z - b.z) < b.d / 2 + padding &&
          y + height > b.bottom &&
          y < b.top,
      )
  }
  // A point ray through a window does not need walking clearance.
  function blocked(x, y, z, height = 1.85) {
    return (
      y < surface(x, z) ||
      !!barrier(x, y, z, height, height === 0 ? 0 : 0.32) ||
      nearby(x, z).some(
        (b) =>
          y < b.top &&
          !(y + height < b.bottom) &&
          (x - b.x) ** 2 + (z - b.z) ** 2 < (b.r + (height === 0 ? 0 : 0.27)) ** 2,
      )
    )
  }
  // Only support surfaces below the feet may brake a glide. The tops of
  // overhead arches never become landing pads when passing beneath them.
  function support(x, y, z, floor) {
    for (const b of nearby(x, z)) {
      if (
        b.top <= y + 0.001 &&
        b.top > floor &&
        (x - b.x) ** 2 + (z - b.z) ** 2 < (b.r + 0.34) ** 2
      )
        floor = b.top
    }
    const beams = roofs.get(key(x, z))
    if (beams)
      for (const b of beams) {
        if (
          b.top <= y + 0.001 &&
          b.top > floor &&
          Math.abs(x - b.x) < b.w / 2 + 0.32 &&
          Math.abs(z - b.z) < b.d / 2 + 0.32
        )
          floor = b.top
      }
    return floor
  }
  // The walking dial requests one local floor plan when it changes
  // districts. Collect each overlapping shape once from the same collision
  // cells, excluding overhanging arches and objects below the landing.
  function footprints(site, r) {
    const visible = new Set()
    const { x, z, y } = site
    function include(shape) {
      if (shape.top <= y + .18 || shape.bottom >= y + 1.65) return
      const dx = shape.r ?? shape.w/2, dz = shape.r ?? shape.d/2
      if (Math.abs(shape.x-x) <= r+dx && Math.abs(shape.z-z) <= r+dz) visible.add(shape)
    }
    visit({ x,z,r }, k => {
      cells.get(k)?.forEach(include)
      roofs.get(k)?.forEach(include)
    })
    return visible
  }
  return { nearby, barrier, blocked, support, add, remove, footprints }
}
const course = { x: 0, z: 0 }
export function move(p, input, dt, world) {
  if (!(dt > 0)) return
  const steps = Math.ceil(clamp(dt, 0, 0.15) * 100)
  const tick = clamp(dt, 0, 0.15) / steps
  const { forward = 0, right = 0, rise = 0, fast = false } = input
  const speed =
    ((p.flying ? (fast ? 23 : 10) * (input.flightBoost ?? 1) : fast ? 9 : 4.8) *
      (input.bloom ? 1.25 : 1)) /
    Math.max(1, Math.hypot(forward, right))
  const dirX = Math.sin(p.yaw),
    dirZ = Math.cos(p.yaw)
  const u = speed * (forward * dirX + right * dirZ),
    v = speed * (right * dirX - forward * dirZ)
  // Brake into a hover when the stick is released without damping takeoff.
  // A full-speed stop on a Reed broom fits within a trial ring's radius.
  const response = 1 - Math.exp(-(p.flying ? 6 : 14) * tick)
  const drag = p.flying && !forward && !right ? 1 - Math.exp(-10 * tick) : response
  const lift = (fast ? 13 : 7) * rise
  for (let step = 0; step < steps; step++) {
    p.vx += drag * (u - p.vx)
    p.vz += drag * (v - p.vz)
    if (p.flying) p.vy += response * (lift - p.vy)
    else if (p.landing) {
      // Accelerate into a controlled descent, then flare before touchdown.
      const target = 1.1 + 8.8 * ease(0, 6, p.clearance)
      p.vy += (-target - p.vy) * (1 - Math.exp(-tick * (p.clearance < 4 ? 10 : 4)))
    } else p.vy = Math.max(-13, p.vy - 18 * tick)
    let x = p.x + p.vx * tick,
      z = p.z + p.vz * tick,
      y = p.y + p.vy * tick
    const d2 = p.x * p.x + p.z * p.z
    if (d2 > (radius - 17) ** 2) {
      if (!forward && !right) p.bank = 0
      course.x = p.vx
      course.z = p.vz
      rideCurrent(p, course, Math.sqrt(d2), radius, forward || right)
      x = p.x + course.x * tick
      z = p.z + course.z * tick
      // A tangent step can overshoot by a fraction of a millimetre.
      const d = Math.hypot(x, z)
      if (d > radius) {
        x *= radius / d
        z *= radius / d
      }
    } else if (p.bank) p.bank = 0
    // Resolve both sides of the parapet without snapping a walker onto the bridge.
    if (z >= -60 && z <= 54 && y < deck(z) + 1.04) {
      const inside = Math.abs(p.x) <= 4.58
      if (inside) x = clamp(x, -3.81, 3.81)
      else if (Math.abs(x) < 4.99) x = Math.sign(p.x) * 4.99
    }
    let supported = false
    for (const b of world.nearby(x, z)) {
      const dx = x - b.x,
        dz = z - b.z,
        reach = b.r + 0.34
      if (y >= b.top || y + 1.85 < b.bottom || dx * dx + dz * dz >= reach * reach) continue
      if (p.y + 1.85 <= b.bottom + 0.001) {
        y = b.bottom - 1.85
        p.vy = 0
        continue
      }
      if (p.y >= b.top - 0.001) {
        y = b.top
        p.vy = 0
        supported = true
        continue
      }
      const len = Math.hypot(dx, dz)
      x = b.x + (len ? dx / len : 1) * reach
      z = b.z + (len ? dz / len : 0) * reach
    }
    const roof = world.barrier(x, y, z)
    if (roof) {
      if (p.y + 1.85 <= roof.bottom + 0.001) y = roof.bottom - 1.85
      else if (p.y >= roof.top - 0.001) {
        y = roof.top
        supported = true
      } else {
        x = p.x
        z = p.z
      }
      p.vy = 0
    }
    const ground = surface(x, z)
    // Follow a downhill stride at walking or sprint speed. Never attach
    // an airborne jump, a landing or a step off a raised roof to the road.
    if (p.onGround && !supported && !p.flying && !p.landing && p.vy <= 0 && y > ground) {
      const drop = p.y - ground
      if (drop <= 0.018 || (drop <= 0.075 && pathDistance(x, z) < 3.65 &&
          p.y <= surface(p.x, p.z) + 0.01)) y = ground
    }
    p.onGround = supported || y <= ground + 0.01
    if (y <= ground) {
      y = ground
      p.vy = 0
    }
    if (y > 115) {
      y = 115
      p.vy = 0
    }
    if (p.flying || p.landing) {
      p.clearance = Math.max(0, y - (world.support?.(x, y, z, ground) ?? ground))
      if (p.onGround && p.landing) {
        p.landing = false
        p.vy = 0
        p.clearance = 0
        if (!supported) y = ground
      }
    }
    p.stride += Math.hypot(p.x - x, p.z - z) * 1.82
    Object.assign(p, { x, y, z })
  }
}
export function inReach(p) {
  return seals.findIndex((s) => Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) < 5.5)
}
export function nearest(p, found) {
  let best = Infinity,
    index = -1
  for (const [i, s] of seals.entries()) {
    if (found.has(s.id)) continue
    const d = Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z)
    if (d < best) {
      best = d
      index = i
    }
  }
  return index
}
