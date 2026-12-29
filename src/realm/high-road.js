// The third coordinate is the surveyed elevation. Pass junctions coincide
// with existing trails so a hiker can do the circuit without a broom.
const north = [-69, -385, 57],
  grove = [390, -33, 37],
  cinder = [-274, 282, 42]
const west = [-397, -27, 44],
  south = [141, 374, 40]
const crest = [
  grove,
  [411, 33, 44],
  [386, 83, 53],
  [374, 146, 48],
  [334, 182, 40],
  [323, 216, 46],
  [268, 265, 53],
  [253, 300, 49],
  [214, 328, 41],
  [181, 329, 38],
  south,
  [96, 384, 45],
  [24, 407, 52],
  [-12, 389, 54],
  [-70, 397, 50],
  [-115, 369, 44],
  [-175, 362, 49],
  [-227, 320, 39],
  cinder,
  [-321, 255, 48],
  [-337, 208, 51],
  [-378, 164, 55],
  [-380, 96, 49],
  [-408, 37, 46],
  west,
  [-410, -81, 49],
  [-399, -142, 55],
  [-348, -190, 58],
  [-322, -249, 51],
  [-268, -275, 49],
  [-244, -316, 53],
  [-214, -340, 53],
  [-156, -351, 53],
  [-108, -383, 54],
  north,
  [-32, -406, 61],
  [39, -392, 55],
  [73, -364, 47],
  [126, -377, 53],
  [187, -339, 49],
  [238, -315, 57],
  [283, -276, 51],
  [296, -241, 43],
  [346, -225, 39],
  [342, -173, 40],
  [372, -119, 44],
  [374, -77, 39],
  grove,
]
export const highRoad = [
  crest,
  [[-60, -317, 43], [-43, -342, 45], north],
  [[312, -33, 21], [345, -19, 24], grove],
  [[-217, 235, 29], [-245, 244, 32], cinder],
  [[-355, -37, 44], [-374, -28, 44], west],
  [[128, 342, 36], [143, 354, 36], south],
]

// Two approaches meet south of each district, keeping the main ring open.
export const districtRoads = [
  [
    [-32, -406, 61],
    [6, -436, 58],
    [31, -431, 57],
    [53, -451, 61],
    [94, -467, 63],
    [94, -505, 63],
  ],
  [
    [187, -339, 49],
    [161, -376, 54],
    [166, -415, 60],
    [124, -436, 63],
    [94, -467, 63],
  ],
  [
    [-410, -81, 49],
    [-442, -54, 46],
    [-443, 3, 41],
    [-458, 54, 43],
    [-479, 78, 42],
    [-506, 76, 42],
    [-506, 36, 42],
  ],
  [
    [-380, 96, 49],
    [-409, 125, 46],
    [-442, 110, 44],
    [-479, 78, 42],
  ],
  [
    [386, 83, 53],
    [421, 113, 49],
    [415, 151, 44],
    [401, 188, 41],
    [410, 231, 38],
    [430, 254, 37],
    [453, 250, 37],
    [453, 212, 37],
  ],
  [
    [268, 265, 53],
    [311, 292, 48],
    [362, 288, 43],
    [396, 265, 40],
    [430, 254, 37],
  ],
  [
    [24, 407, 52],
    [-4, 438, 51],
    [-10, 477, 49],
    [2, 504, 48],
    [38, 511, 48],
    [38, 484, 48],
  ],
]

// Each path ends at a doorway on the south face. The ridge at the
// organ hall bends around the building rather than through its back wall.
export const hallRoads = [
  [
    [-322, -249, 51],
    [-365, -258, 56],
    [-389, -296, 62],
    [-382, -343, 62],
    [-399, -375, 66],
    [-431, -392, 66],
    [-431, -430, 66],
  ],
  [
    [372, -119, 44],
    [411, -96, 45],
    [467, -113, 50],
    [488, -78, 47],
    [541, -54, 42],
    [572, -73, 45],
    [598, -84, 45],
    [598, -119, 45],
  ],
  [
    [-227, 320, 39],
    [-239, 365, 46],
    [-214, 404, 53],
    [-240, 448, 56],
    [-252, 505, 52],
    [-273, 537, 52],
    [-327, 541, 52],
    [-327, 503, 52],
  ],
]

// The forks sit on the south approaches. Each can be reached
// from the original network without walking through any of the buildings.
const port = [491, -511, 69],
  bell = [443, 632, 39],
  root = [-731, -22, 55],
  abbey = [32, -780, 81],
  pier = [-668, 655, 78],
  overlook = [-633, 672, 78]
const steps = [982, 70, 62],
  junction = [906, 78, 61]
const moonGate = [58, 1151, 46.5],
  lotus = [58, 1110, 46]
const snowGate = [-770, -942, 87]
const postGate = [1050, -865, 79]
const fenGate = [-1170, 1042, 55]
const orchardGate = [1250, 1178, 68]
const terraceFork = [923, 202, 65]
const moraine = [-439, -888, 86]
const abbeyFork = [288, -650, 69]
const moonrise = [120, -1755, 104]
const winterBend = [-911, -761, 82]
const tidalBend = [-1147, 841, 63]
const rootBend = [-771, -41, 55]
const westFork = [-1466, 135, 78]
const prismGate = [-1570, 99, 76]
const fork = [1376, 207, 74]
export const eyriePath = [fork, [1402, 161, 70], [1390, 130, 66], [1390, 111, 66]]
const millGate = [1530, 235, 77]
const kiteGate = [1980, 192, 98]
export function cloudRoad(line) {
  return line.at(-1) === millGate || line.at(-1) === kiteGate
}
export function prismRoad(line) {
  return line.at(-1) === westFork || line.at(-1) === prismGate
}
export function moonsailRoad(line) {
  return line.at(-1) === moonrise
}
export function orchardRoad(line) {
  return line.at(-1) === orchardGate
}
const spillway = [-421, 790, 63]
export function fenRoad(line) {
  return line.at(-1) === fenGate
}
export function postRoad(line) {
  return line.at(-1) === postGate
}
export function winterPass(line) {
  return line.at(-1) === snowGate
}
const circle = [
  port,
  [544, -465, 64],
  [577, -411, 59],
  [625, -370, 53],
  [628, -313, 50],
  [664, -264, 55],
  [681, -204, 57],
  [701, -177, 52],
  [718, -122, 51],
  [724, -64, 53],
  [700, -11, 59],
  [719, 58, 62],
  [680, 116, 55],
  [673, 201, 46],
  [631, 246, 43],
  [636, 308, 50],
  [601, 368, 52],
  [589, 432, 47],
  [550, 472, 41],
  [542, 525, 39],
  [505, 548, 40],
  [498, 598, 40],
  [479, 626, 39],
  bell,
  [382, 628, 39],
  [339, 642, 44],
  [271, 632, 46],
  [235, 670, 53],
  [170, 673, 56],
  [115, 704, 60],
  [48, 683, 57],
  [-15, 705, 55],
  [-65, 692, 53],
  [-113, 702, 51],
  [-170, 666, 48],
  [-244, 677, 51],
  [-309, 639, 55],
  [-378, 615, 58],
  [-424, 563, 56],
  [-491, 520, 61],
  [-505, 469, 63],
  [-565, 414, 56],
  [-568, 358, 53],
  [-623, 307, 52],
  [-646, 228, 54],
  [-694, 192, 52],
  [-690, 116, 48],
  [-716, 62, 51],
  [-703, 11, 55],
  root,
  rootBend,
  [-766, -100, 55],
  [-729, -132, 53],
  [-696, -138, 53],
  [-657, -207, 59],
  [-674, -258, 60],
  [-639, -313, 61],
  [-637, -370, 55],
  [-579, -396, 59],
  [-544, -461, 62],
  [-487, -508, 66],
  [-435, -570, 63],
  [-367, -591, 61],
  [-339, -632, 66],
  [-273, -638, 63],
  [-222, -680, 66],
  [-155, -687, 65],
  [-113, -711, 61],
  [-35, -688, 59],
  [32, -707, 63],
  [112, -675, 65],
  [171, -691, 69],
  [230, -661, 71],
  abbeyFork,
  [325, -600, 66],
  [388, -594, 62],
  [421, -539, 67],
  [447, -506, 69],
  port,
]
export const skylineTrails = [
  circle,
  [
    [346, -225, 39],
    [388, -248, 42],
    [399, -311, 50],
    [437, -354, 55],
    [431, -401, 58],
    [468, -454, 64],
    port,
  ],
  [
    [430, 254, 37],
    [473, 296, 40],
    [495, 367, 48],
    [461, 412, 45],
    [399, 446, 42],
    [375, 516, 39],
    [389, 574, 39],
    [382, 628, 39],
  ],
  [
    [-479, 78, 42],
    [-533, 81, 42],
    [-582, 53, 47],
    [-601, 4, 49],
    [-660, -26, 52],
    [-703, 11, 55],
  ],
  [
    [-431, -392, 66],
    [-474, -392, 66],
    [-509, -426, 64],
    [-544, -461, 62],
  ],
  [
    [-327, 541, 52],
    [-359, 581, 56],
    [-378, 615, 58],
  ],
  [
    [598, -84, 45],
    [647, -69, 47],
    [682, -95, 52],
    [718, -122, 51],
  ],
  [
    [94, -467, 63],
    [54, -472, 63],
    [19, -549, 63],
    [53, -594, 61],
    [32, -707, 63],
  ],
  [port, [491, -560, 69]],
  [bell, [443, 588, 39]],
  [root, [-731, -68, 55]],
  // The direct ascent continues the library trail. Two longer passes
  // rejoin the loop so the abbey is also a way through the mountains.
  [[32, -707, 63], [9, -728, 68], [17, -753, 74], abbey],
  [
    [-222, -680, 66],
    [-205, -736, 72],
    [-168, -760, 68],
    [-146, -798, 72],
    [-95, -827, 79],
    [-67, -817, 76],
    [-38, -782, 74],
    [-5, -778, 80],
    abbey,
  ],
  [
    [230, -661, 71],
    [211, -714, 75],
    [218, -751, 72],
    [182, -782, 67],
    [131, -777, 69],
    [102, -796, 76],
    [65, -781, 80],
    abbey,
  ],
  [abbey, [32, -824, 81]],
  // Two long arcs follow the cloud shelf. Hikers on the inner loop can
  // also climb straight to the overlook and turn north onto the pier.
  [
    [-623, 307, 52],
    [-685, 318, 55],
    [-737, 382, 61],
    [-751, 443, 63],
    [-783, 475, 68],
    [-758, 527, 72],
    [-723, 555, 73],
    [-704, 598, 77],
    [-688, 644, 78],
    pier,
  ],
  [
    [-309, 639, 55],
    [-331, 713, 57],
    [-397, 741, 59],
    spillway,
    [-480, 778, 66],
    [-529, 742, 70],
    [-584, 720, 72],
    [-604, 682, 76],
    overlook,
    pier,
  ],
  [[-491, 520, 61], [-535, 544, 66], [-552, 591, 70], [-594, 633, 73], overlook],
  [pier, [-668, 620, 78]],
  // North rim, direct shelf and south switchbacks meet below the falls.
  [
    [681, -204, 57],
    [755, -220, 59],
    [806, -184, 65],
    [871, -162, 67],
    [911, -108, 61],
    [976, -103, 69],
    [1011, -65, 72],
    [1022, -12, 66],
    [1021, 46, 62],
    steps,
  ],
  [[719, 58, 62], [774, 44, 65], [813, 66, 59], [865, 49, 57], junction, steps],
  [
    [673, 201, 46],
    [731, 233, 50],
    [789, 199, 55],
    [854, 221, 62],
    terraceFork,
    [948, 147, 67],
    [906, 120, 62],
    junction,
  ],
  [steps, [982, 32, 62]],
  // A raised causeway crosses the shallows. The two rim trails
  // return to its southern end through the pavilion.
  [
    [48, 683, 57],
    [64, 743, 60],
    [35, 802, 58],
    [71, 858, 52],
    [42, 916, 47.2],
    [20, 963, 46.6],
    [44, 1015, 46.48],
    [58, 1059, 46.42],
    lotus,
  ],
  [
    [-170, 666, 48],
    [-214, 731, 57],
    [-169, 790, 66],
    [-203, 861, 62],
    [-151, 906, 57],
    [-148, 969, 51],
    [-90, 1007, 47],
    [-85, 1079, 46.6],
    [-54, 1121, 47.3],
    [3, 1146, 47],
    moonGate,
  ],
  [
    [235, 670, 53],
    [258, 733, 56],
    [224, 798, 64],
    [276, 860, 60],
    [312, 932, 56],
    [267, 978, 48],
    [268, 1040, 49],
    [209, 1088, 46.65],
    [134, 1099, 46.6],
    [110, 1143, 47],
    moonGate,
  ],
  [moonGate, lotus],
  // Follow the western moraine, the wooded saddle or the high glacial
  // ridge. All three routes meet on the south axis of the cloister.
  [
    [-674, -258, 60],
    [-728, -308, 63],
    [-787, -340, 61],
    [-825, -407, 68],
    [-889, -431, 73],
    [-934, -501, 78],
    [-894, -556, 73],
    [-930, -624, 69],
    [-899, -704, 78],
    winterBend,
    [-873, -810, 78],
    [-865, -892, 84],
    [-829, -925, 87],
    snowGate,
  ],
  [
    [-544, -461, 62],
    [-603, -490, 66],
    [-620, -556, 73],
    [-679, -598, 69],
    [-722, -658, 77],
    [-704, -711, 81],
    [-746, -754, 80],
    [-775, -820, 85],
    [-752, -878, 83],
    snowGate,
  ],
  [
    [-273, -638, 63],
    [-311, -704, 69],
    [-386, -733, 76],
    [-399, -786, 73],
    [-445, -828, 80],
    moraine,
    [-501, -938, 93],
    [-557, -913, 90],
    [-625, -960, 82],
    [-703, -930, 86],
    snowGate,
  ],
  [snowGate, [-770, -992, 87]],
  // The older mail road climbs from Zephyr's southern fork. The return
  // route follows the far shoulder and rejoins the ring above the falls.
  [
    port,
    [544, -532, 69],
    [577, -578, 73],
    [616, -583, 72],
    [674, -635, 67],
    [735, -630, 69],
    [765, -685, 76],
    [820, -700, 74],
    [847, -748, 70],
    [913, -766, 76],
    [930, -817, 81],
    [976, -859, 79],
    postGate,
  ],
  [
    [625, -370, 53],
    [691, -389, 59],
    [746, -420, 64],
    [803, -410, 60],
    [842, -462, 65],
    [887, -480, 70],
    [943, -523, 73],
    [942, -594, 68],
    [985, -617, 71],
    [1022, -688, 77],
    [999, -731, 74],
    [1031, -769, 79],
    [1086, -820, 83],
    postGate,
  ],
  [postGate, [1050, -915, 79]],
  // The ridge path from Starwhale Bay looks down over the marsh.
  // Bend around the west bank so the herd keeps its own east shore.
  [
    pier,
    [-710, 690, 78],
    [-787, 691, 74],
    [-831, 663, 73],
    [-884, 698, 69],
    [-898, 749, 66],
    [-955, 779, 68],
    [-1020, 765, 72],
    [-1074, 816, 69],
    tidalBend,
    [-1150, 892, 60],
    [-1190, 944, 57],
    [-1207, 977, 55],
    [-1203, 1003, 55],
    [-1193, 1022, 55],
    fenGate,
  ],
  // The lower road runs along the flanks of the old tidal channels.
  [
    spillway,
    [-463, 842, 66],
    [-539, 873, 71],
    [-591, 934, 66],
    [-662, 954, 60],
    [-695, 999, 58],
    [-777, 1018, 56],
    [-829, 988, 58],
    [-893, 1011, 57],
    [-920, 1067, 55],
    [-993, 1080, 55],
    [-1039, 1051, 56],
    [-1076, 1065, 55],
    [-1137, 1067, 55],
    fenGate,
  ],
  [fenGate, [-1170, 1000, 55]],
  // Tidebell's low road skirts the sheep pastures. The Sunfall spur
  // takes the taller eastern shoulder and descends to the same avenue.
  [
    bell,
    [476, 681, 41],
    [536, 688, 45],
    [588, 739, 50],
    [628, 735, 52],
    [694, 789, 53],
    [697, 850, 48],
    [762, 883, 53],
    [788, 943, 58],
    [856, 953, 57],
    [891, 1014, 62],
    [958, 1028, 62],
    [1008, 1086, 59],
    [1071, 1079, 56],
    [1113, 1142, 60],
    [1171, 1149, 65],
    [1210, 1173, 68],
    orchardGate,
  ],
  [
    terraceFork,
    [974, 234, 61],
    [979, 297, 55],
    [1041, 340, 57],
    [1064, 408, 63],
    [1051, 452, 60],
    [1104, 508, 64],
    [1170, 513, 69],
    [1209, 578, 72],
    [1177, 643, 68],
    [1186, 701, 72],
    [1244, 737, 75],
    [1252, 788, 71],
    [1301, 836, 69],
    [1282, 915, 75],
    [1329, 963, 74],
    [1337, 1029, 69],
    [1301, 1065, 68],
    [1295, 1130, 68],
    [1276, 1162, 68],
    orchardGate,
  ],
  [orchardGate, [1250, 1130, 68]],
  // Follow the west wall of the gorge from the glacial moraine, or
  // climb through the silver birches from the abbey's eastern fork.
  [
    moraine,
    [-391, -943, 90],
    [-332, -954, 87],
    [-269, -1001, 83],
    [-246, -1067, 80],
    [-201, -1117, 81],
    [-123, -1144, 83],
    [-75, -1192, 80],
    [-98, -1261, 84],
    [-161, -1314, 87],
    [-156, -1382, 90],
    [-98, -1413, 91],
    [-65, -1482, 88],
    [-79, -1542, 91],
    [-33, -1607, 96],
    [25, -1633, 99],
    [36, -1698, 102],
    [70, -1740, 104],
    moonrise,
  ],
  [
    abbeyFork,
    [317, -709, 66],
    [326, -774, 65],
    [279, -829, 67],
    [283, -899, 70],
    [339, -953, 73],
    [412, -966, 72],
    [457, -1013, 76],
    [439, -1086, 80],
    [391, -1134, 83],
    [327, -1149, 81],
    [289, -1203, 79],
    [309, -1275, 83],
    [380, -1317, 86],
    [391, -1385, 91],
    [361, -1455, 89],
    [294, -1499, 87],
    [264, -1558, 92],
    [281, -1622, 97],
    [251, -1684, 101],
    [194, -1731, 104],
    moonrise,
  ],
  [moonrise, [120, -1810, 104]],
  // Three previously disconnected roads meet on the west aquifer. Reuse the
  // exact forks so the chart, surface grading and lanterns agree at each turn.
  [
    rootBend,
    [-817, -12, 58], [-878, -20, 61], [-927, 17, 63],
    [-991, 32, 60], [-1042, 9, 65], [-1094, 32, 67],
    [-1141, 84, 71], [-1198, 97, 74], [-1261, 71, 75],
    [-1312, 82, 74], [-1362, 131, 71], [-1413, 153, 75],
    westFork,
  ],
  [
    tidalBend,
    [-1205, 795, 66], [-1275, 787, 68], [-1305, 733, 71],
    [-1351, 704, 75], [-1346, 636, 73], [-1312, 581, 70],
    [-1341, 536, 67], [-1402, 512, 65], [-1459, 458, 68],
    [-1448, 389, 70], [-1487, 336, 74], [-1534, 313, 78],
    [-1551, 258, 81], [-1506, 217, 79], [-1510, 181, 77],
    westFork,
  ],
  [westFork, [-1522, 103, 76], prismGate],
  [
    winterBend,
    [-971, -728, 86], [-1037, -749, 89], [-1095, -718, 90],
    [-1123, -653, 87], [-1196, -643, 83], [-1258, -605, 82],
    [-1267, -539, 79], [-1308, -494, 83], [-1371, -483, 82],
    [-1410, -419, 78], [-1405, -361, 74], [-1461, -311, 72],
    [-1531, -302, 77], [-1594, -269, 81], [-1590, -210, 85],
    [-1623, -150, 84], [-1684, -130, 83], [-1704, -62, 80],
    [-1661, -8, 75], [-1663, 46, 74], [-1624, 96, 76],
    prismGate,
  ],
  [prismGate, [-1570, 44, 76]],
  [
    steps, [1044, 93, 64], [1070, 146, 67], [1134, 173, 65],
    [1194, 149, 64], [1256, 163, 67], [1311, 205, 70],
    fork, [1426, 252, 78], [1486, 242, 77], millGate,
  ],
  [
    millGate, [1581, 236, 78], [1620, 194, 80], [1680, 190, 82],
    [1742, 147, 87], [1796, 158, 91], [1845, 202, 96],
    [1902, 220, 99], [1945, 195, 98], kiteGate,
  ],
  [kiteGate, [1980, 180, 98]],
]

// Local buckets include the entire feathered shoulder of each segment.
// Sampling the rest of the world never walks the list of road segments.
const grid = []
const span = 23
// Keep negative world coordinates in ordinary array slots. Two axes
// avoid aliasing buckets as future paths grow beyond ±50 cells.
const cell = (x) => Math.floor(x / 40) + 64
for (const line of [...highRoad, ...districtRoads, ...hallRoads, ...skylineTrails, eyriePath]) {
  for (let i = 1; i < line.length; i++) {
    const [x, z, y] = line[i - 1],
      [b, d, h] = line[i]
    const dx = b - x,
      dz = d - z
    const segment = { x, z, y, dx, dz, dy: h - y, inv: 1 / (dx * dx + dz * dz) }
    for (let a = cell(Math.min(x, b) - span); a <= cell(Math.max(x, b) + span); a++)
      for (let c = cell(Math.min(z, d) - span); c <= cell(Math.max(z, d) + span); c++) {
        const column = (grid[a] ??= [])
        const segments = (column[c] ??= [])
        segments.push(segment)
      }
  }
}

function smooth(t) {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}
export function ridgeHeight(x, z, h) {
  const nearby = grid[cell(x)]?.[cell(z)]
  if (nearby) {
    let best = span ** 2,
      sum = 0,
      weight = 0
    for (const s of nearby) {
      const u = x - s.x,
        v = z - s.z
      const t = Math.max(0, Math.min(1, (u * s.dx + v * s.dz) * s.inv))
      const d = (u - t * s.dx) ** 2 + (v - t * s.dz) ** 2
      if (d >= span ** 2) continue
      best = Math.min(best, d)
      const w = (1 - d / span ** 2) ** 3 / (9 + d)
      weight += w
      sum += w * (s.y + s.dy * t)
    }
    if (weight) h += (sum / weight - h) * (1 - smooth((Math.sqrt(best) - 3) / (span - 3)))
  }
  // Leave two clearings off the trail. Neither gets a pin or a path.
  if (Math.abs(x + 118) < 24 && Math.abs(z - 388) < 24)
    h += (44 - h) * (1 - smooth((Math.hypot(x + 118, z - 388) - 7) / 15))
  if (Math.abs(x + 380) < 24 && Math.abs(z + 148) < 24)
    h += (55 - h) * (1 - smooth((Math.hypot(x + 380, z + 148) - 7) / 15))
  return h
}

// The gust bends only the outward component. Release the controls to stop,
// or aim back into the valley to leave immediately. Either direction along
// the ridge stays available, including when approaching it diagonally.
export function rideCurrent(p, step, distance, radius, holding) {
  const nx = p.x / distance,
    nz = p.z / distance
  const radial = p.vx * nx + p.vz * nz
  const along = p.vz * nx - p.vx * nz
  // Only keep a bank while the player holds the same direction. Checking
  // the sign of 'along' every tick causes reversals as the ridge curves
  // under a stationary stick. Steering by 15° immediately releases the turn.
  const speed = Math.hypot(p.vx, p.vz)
  if (p.bank && (speed < 0.01 || p.windX * p.vx + p.windZ * p.vz < speed * 0.966)) p.bank = 0
  if (!p.bank && (radial <= 0 || speed < 0.01)) return
  const turn = smooth((distance - radius + 17) / 16)
  const forward = Math.max(0, radial) * (1 - turn)
  const side = p.bank || (along < -0.1 * radial ? -1 : 1)
  if (turn > 0.18 && !p.bank && holding) {
    p.bank = side
    p.windX = p.vx / speed
    p.windZ = p.vz / speed
  }
  const tangent = side * Math.sqrt(Math.max(0, speed * speed - forward * forward))
  step.x = forward * nx - tangent * nz
  step.z = forward * nz + tangent * nx
}
