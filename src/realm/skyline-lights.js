import * as T from 'three'
import { cloudRoad, fenRoad, moonsailRoad, orchardRoad, postRoad, prismRoad, skylineTrails, winterPass } from './high-road.js'
import {
  aqueduct, cloudloom, silkFord,
  halls,
  landmarks,
  mistfen,
  moonsail,
  orchard,
  pathDistance,
  retreats,
  ridgeSites,
  skyline,
  sunpost,
  surface,
} from './valley.js'
import { assembleStatic } from './static-batch.js'
import { homeGrid } from './patrol-grid.js'

const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2

// Space by arc length, not the number of vertices in each bend. Sample the
// entire network once so two converging paths don't double up at a fork.
export function ridgeMarkers() {
  const clearings = [silkFord, ...landmarks, ...retreats, ...halls]
  const marks = []
  const lotus = skyline.find((s) => s.id === 'lotusmere')
  const frost = skyline.find((s) => s.id === 'frostveil')
  const port = skyline.find((s) => s.id === 'skyport')
  const bay = skyline.find((s) => s.id === 'starbay')
  const root = skyline.find((s) => s.id === 'moonroot')
  const stairs = skyline.find((s) => s.id === 'sunfall')
  for (const line of skylineTrails) {
    // The three winter forks carry the same emblem from the first turn.
    const icePass = winterPass(line)
    const mail = postRoad(line)
    const basin = fenRoad(line)
    const harvest = orchardRoad(line)
    const moon = moonsailRoad(line)
    // At busy road forks, share the existing marker rather than doubling
    // the lights along adjacent stretches of paving.
    const water = prismRoad(line)
    const wind = cloudRoad(line)
    const remote = wind || mail || basin || harvest || moon || water
    const spacing = remote ? 38 : 31
    let ahead = remote ? spacing : spacing / 2,
      shoulder = 2.94
    for (let n = 1; n < line.length; n++) {
      const [x, z] = line[n - 1]
      const dx = line[n][0] - x,
        dz = line[n][1] - z
      const length = Math.hypot(dx, dz)
      for (; ahead < length; ahead += spacing) {
        const mark = {
          x: x + (dx * ahead + dz * shoulder) / length,
          z: z + (dz * ahead - dx * shoulder) / length,
        }
        if (
          clearings.some((s) => dist2(s, mark) < Math.max(42, (s.clear ?? 0) + 4) ** 2) ||
          marks.some((p) => dist2(p, mark) < (remote ? 28 : 18) ** 2) ||
          pathDistance(mark.x, mark.z) < 2.67
        )
          continue
        shoulder *= -1
        // The shore trail starts at the south rim, well before the
        // water garden becomes the nearest landmark in a straight line.
        // Keep the emblem of the port in sight of its landing. Beyond it,
        // follow wax seals to the post or jade bells into the fen.
        let site
        if (wind) site = dist2(mark, stairs) < 206 ** 2 ? stairs : cloudloom
        else if (water) {
          // Retain the local landmark's motif until its lights fall out of view.
          site = dist2(mark, root) < 206 ** 2 ? root :
            dist2(mark, mistfen) < 206 ** 2 ? mistfen : aqueduct
        }
        else if (basin) site = dist2(mark, bay) > 206 ** 2 ? mistfen : bay
        else if ((harvest || moon) && Math.hypot(mark.x - line[0][0], mark.z - line[0][1]) > 206)
          site = moon ? moonsail : orchard
        else if (mail) site = dist2(mark, port) > 206 ** 2 ? sunpost : port
        else if (icePass) site = frost
        else if (mark.z > 648 && mark.x > -246 && mark.x < 230) site = lotus
        else site = skyline.reduce((a, b) => (dist2(a, mark) < dist2(b, mark) ? a : b))
        marks.push({ ...mark, y: surface(mark.x, mark.z), yaw: Math.atan2(dx, dz), id: site.id })
      }
      ahead -= length
    }
  }
  return marks
}

function lantern(site, low) {
  const body = [],
    glass = []
  const brass = 0xf2b154,
    slate = 0x50485c,
    bronze = 0x9e6239
  const drop = new T.OctahedronGeometry()
  const prop = new T.Object3D()
  function place(list, geometry, color, y, x = 0, w = 1, h = 1, d = 1, turn = 0, tilt = 0) {
    prop.position.set(x * Math.cos(turn), y, -x * Math.sin(turn))
    prop.scale.set(w, h, d)
    prop.rotation.set(0, turn, tilt, 'YXZ')
    prop.updateMatrix()
    list.push({ g: geometry, color: new T.Color(color), matrix: prop.matrix.clone() })
  }
  function turn(list, profile, color) {
    const points = profile.map(([r, y]) => new T.Vector2(r, y))
    place(list, new T.LatheGeometry(points, low ? 6 : 10), color, 0)
  }
  // Anchor the low slate plinth below the coarse terrain triangles.
  turn(
    body,
    [
      [0.239, -0.53],
      [0.222, 0.24],
      [0.14, 0.31],
      [0.09, 1.1],
      [0.255, 1.25],
      [0.21, 1.32],
      [0, 1.32],
    ],
    slate,
  )
  turn(
    body,
    [
      [0.177, 0.273],
      [0.177, 0.331],
      [0.143, 0.369],
      [0.118, 0.377],
    ],
    bronze,
  )
  turn(
    body,
    [
      [0.23, 1.224],
      [0.272, 1.26],
      [0.259, 1.288],
    ],
    brass,
  )
  for (const a of [-Math.PI / 2, Math.PI / 2]) {
    place(body, drop, brass, 0.753, 0.116, 0.032, 0.282, 0.047, a)
    if (!low) place(glass, drop, site.hue, 0.753, 0.142, 0.014, 0.088, 0.028, a)
  }
  if (!low)
    turn(
      glass,
      [
        [0.112, 1.047],
        [0.112, 1.08],
      ],
      site.hue,
    )

  if (site === cloudloom) {
    // A kite with two swept wings on a gold string.
    place(body, drop, brass, 1.58, 0, .048, .34, .048)
    for (const side of [-1, 1]) {
      place(glass, drop, site.hue, 1.76, side * .164, .24, .145, .082, 0, side * .5)
      place(body, drop, brass, 1.62, side * .105, .16, .044, .047, 0, side * .66)
    }
  } else if (site === aqueduct) {
    // A suspended glass drop between two brass horns.
    const arch = new T.TorusGeometry(0.253, 0.032, 4, low ? 9 : 16, Math.PI * 1.62)
    place(body, arch, brass, 1.592, 0, 1, 1, 1, 0, Math.PI * 0.69)
    turn(glass, [[0, 1.43], [0.106, 1.48], [0.123, 1.58], [0.04, 1.71], [0, 1.84]], site.hue)
    place(body, drop, brass, 1.94, 0, 0.061, 0.1, 0.061)
  } else if (site === moonsail) {
    // A suspended pole star in a split silver crescent. Both faces
    // stay readable from the opposite end of a switchback.
    const arc = new T.TorusGeometry(0.251, 0.036, low ? 4 : 6, low ? 9 : 14, Math.PI * 1.4)
    place(body, arc, 0xb4d7ef, 1.589, 0, 1, 1, 1, 0, Math.PI * 0.8)
    place(glass, drop, site.hue, 1.617, 0, 0.067, 0.204, 0.067)
    place(glass, drop, 0xbaffff, 1.617, 0, 0.169, 0.046, 0.062)
    for (const side of [-1, 1]) {
      place(body, drop, brass, 1.792, side * 0.203, 0.047, 0.106, 0.047, 0, side * 0.74)
      place(glass, drop, site.hue, 1.882, side * 0.124, 0.028, 0.046, 0.028)
    }
  } else if (site === orchard) {
    // A hand-blown apple with a recessed crown and a pair of enamel leaves.
    // Both faces carry a glint so the motif is readable in either direction.
    turn(glass, [
      [0, 1.34], [0.141, 1.315], [0.235, 1.475], [0.264, 1.624],
      [0.198, 1.734], [0.105, 1.746], [0, 1.681],
    ], site.hue)
    place(body, drop, bronze, 1.802, 0.02, 0.041, 0.187, 0.035, 0, -0.29)
    for (const side of [-1, 1]) {
      place(body, drop, 0x77ae58, 1.827, side * 0.144, 0.074, 0.177, 0.054, 0, -side * 1.09)
      place(glass, drop, 0xffec9b, 1.603, side * 0.247, 0.023, 0.068, 0.04, 1.29)
    }
  } else if (site === mistfen) {
    // A jade bell suspended between twin reed stems. Keep the clapper
    // free of the base so the icon reads from either side of the pass.
    turn(glass, [
      [0, 1.531], [0.193, 1.531], [0.114, 1.613], [0.102, 1.739], [0, 1.79],
    ], site.hue)
    place(glass, drop, 0xffce75, 1.471, 0, 0.049, 0.093, 0.049)
    for (const s of [-1, 1]) {
      place(body, drop, bronze, 1.647, s * 0.235, 0.054, 0.418, 0.047, 0, -s * 0.24)
      place(body, drop, brass, 1.811, s * 0.139, 0.054, 0.205, 0.057, 0, s * 1.03)
      place(body, drop, 0x319f85, 1.543, s * 0.321, 0.063, 0.215, 0.044, 0, -s * 0.62)
      if (!low) place(glass, drop, 0xffda76, 2.01, s * 0.32, 0.044, 0.115, 0.045, 0, -s * 0.24)
    }
  } else if (site === sunpost) {
    // A two-sided folded letter and a red crystal seal. The swept
    // copper feathers match the emblem on the travel chart.
    const box = new T.BoxGeometry()
    place(body, box, bronze, 1.581, 0, 0.576, 0.423, 0.127)
    place(glass, box, site.hue, 1.581, 0, 0.514, 0.363, 0.152)
    place(glass, drop, 0xff4f43, 1.569, 0, 0.083, 0.086, 0.175)
    for (const side of [-1, 1]) {
      place(body, box, bronze, 1.651, side * 0.127, 0.323, 0.035, 0.165, 0, side * 0.62)
      for (let j = 0; j < (low ? 2 : 3); j++)
        place(
          body,
          drop,
          j ? bronze : brass,
          1.718 - 0.101 * j,
          side * (0.365 - j * 0.029),
          0.065,
          0.21 - j * 0.032,
          0.063,
          0,
          -side * 0.84,
        )
    }
    place(body, drop, brass, 1.867, 0, 0.069, 0.131, 0.069)
  } else if (site.id === 'skyport') {
    // Airship compass, with swept wings and a glowing needle.
    // Square brass wire keeps the thin section readable even on the
    // busiest fork, without reducing the compass silhouette resolution.
    const ring = new T.TorusGeometry(0.31, 0.028, 4, low ? 14 : 24)
    place(body, ring, brass, 1.588)
    place(glass, drop, site.hue, 1.59, 0, 0.142, 0.284, 0.142)
    for (const sign of [-1, 1]) {
      for (let j = 0; j < (low ? 2 : 3); j++)
        place(
          body,
          drop,
          j === 0 ? brass : bronze,
          1.656 - 0.096 * j,
          sign * (0.354 - 0.022 * j),
          0.063,
          0.287 - 0.024 * j,
          0.065,
          0,
          -sign * 0.79,
        )
    }
    place(body, drop, brass, 1.966, 0, 0.069, 0.111, 0.069)
  } else if (site.id === 'frostveil') {
    // Back-to-back panes catch the light from either approach. Slightly
    // thicker glass than brass leaves a narrow rim around the two wings.
    place(body, drop, brass, 1.61, 0, 0.069, 0.327, 0.071)
    for (const sign of [-1, 1]) {
      place(body, drop, brass, 1.765, sign * 0.216, 0.154, 0.358, 0.051, 0, -sign * 0.84)
      place(glass, drop, site.hue, 1.765, sign * 0.216, 0.123, 0.308, 0.082, 0, -sign * 0.84)
      place(body, drop, bronze, 1.495, sign * 0.173, 0.121, 0.231, 0.061, 0, sign * 0.94)
      place(glass, drop, 0xcba4ff, 1.495, sign * 0.173, 0.096, 0.199, 0.098, 0, sign * 0.94)
      if (!low) place(body, drop, brass, 1.944, sign * 0.069, 0.016, 0.144, 0.011, 0, -sign * 0.48)
    }
  } else if (site.id === 'lotusmere') {
    place(glass, drop, site.hue, 1.66, 0, 0.179, 0.355, 0.179)
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5
      place(body, drop, brass, 1.44, 0.19, 0.055, 0.25, 0.096, a, -0.78)
    }
  } else if (site.id === 'sunfall') {
    place(body, new T.TorusGeometry(0.285, 0.034, 3, low ? 9 : 12), brass, 1.63)
    place(glass, drop, site.hue, 1.63, 0, 0.149, 0.248, 0.15)
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4
      place(
        body,
        drop,
        brass,
        1.63 + Math.cos(a) * 0.326,
        Math.sin(a) * 0.326,
        0.044,
        i % 2 ? 0.088 : 0.133,
        0.046,
        0,
        -a,
      )
    }
  } else if (site.id === 'starbay') {
    // Two swept flukes cradle the drop of sea glass.
    for (const side of [-1, 1]) {
      place(body, drop, brass, 1.51, side * 0.137, 0.08, 0.28, 0.076, 0, -side * 0.78)
      place(glass, drop, site.hue, 1.733, side * 0.323, 0.08, 0.191, 0.071, 0, -side * 0.49)
      if (!low) place(body, drop, bronze, 1.765, side * 0.401, 0.032, 0.194, 0.049, 0, -side * 0.36)
    }
    place(glass, drop, site.hue, 1.786, 0, 0.131, 0.223, 0.131)
  } else if (site.id === 'carillon') {
    // Paired bronze spires support a warm pane of lancet glass.
    for (const sign of [-1, 1]) {
      place(body, drop, bronze, 1.53, sign * 0.19, 0.071, 0.34, 0.086)
      place(body, drop, brass, 1.816, sign * 0.19, 0.048, 0.215, 0.058)
      place(body, drop, brass, 1.782, sign * 0.1, 0.04, 0.176, 0.039, 0, sign * 0.69)
    }
    place(glass, drop, site.hue, 1.569, 0, 0.14, 0.265, 0.127)
    place(glass, drop, site.hue, 1.95, 0, 0.051, 0.104, 0.051)
    if (!low) place(body, drop, brass, 1.366, 0, 0.29, 0.035, 0.173)
  } else if (site.id === 'tidebell') {
    // A little bronze bell. The clapper is visible below the flared lip.
    turn(
      body,
      [
        [0.33, 1.654],
        [0.22, 1.735],
        [0.162, 1.937],
        [0.063, 1.987],
        [0, 1.987],
      ],
      bronze,
    )
    turn(
      body,
      [
        [0.319, 1.626],
        [0.354, 1.651],
        [0.329, 1.679],
      ],
      brass,
    )
    turn(
      glass,
      [
        [0.27, 1.625],
        [0.199, 1.682],
        [0, 1.716],
      ],
      site.hue,
    )
    turn(
      glass,
      [
        [0, 1.303],
        [0.11, 1.343],
        [0.164, 1.465],
        [0.084, 1.571],
        [0.082, 1.739],
      ],
      site.hue,
    )
    place(body, drop, brass, 1.989, 0, 0.093, 0.117, 0.093)
  } else {
    // A lotus cup opens under the luminous bud.
    turn(
      glass,
      [
        [0, 1.27],
        [0.192, 1.517],
        [0.156, 1.714],
        [0, 1.994],
      ],
      site.hue,
    )
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      place(body, drop, i % 2 ? brass : bronze, 1.478, 0.185, 0.076, 0.331, 0.099, a, -0.536)
    }
  }
  // Keep the lower facets saturated when the evening bloom picks up.
  const shade = assembleStatic(glass)
  const { position, color } = shade.attributes
  const tint = new T.Color()
  for (let i = 0; i < position.count; i++) {
    const t = T.MathUtils.smoothstep(position.getY(i), 1.311, 1.841)
    tint.fromBufferAttribute(color, i)
    tint.setRGB(tint.r ** 1.67, tint.g ** 1.67, tint.b ** 1.67).multiplyScalar(0.4 + 0.58 * t)
    color.setXYZ(i, tint.r, tint.g, tint.b)
  }
  return [assembleStatic(body), shade]
}

// One pair of shared prototypes per landmark. Repack only on a change of
// viewpoint, including a teleport. Daylight never touches the instance data.
export function skylineLights(scene, low) {
  const marks = ridgeMarkers()
  const metal = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.47, roughness: 0.49 })
  const lens = new T.MeshBasicMaterial({ vertexColors: true })
  const lamps = ridgeSites.map((site) => {
    const positions = marks.filter((m) => m.id === site.id)
    const [body, glass] = lantern(site, low)
    function batch(g, m) {
      const mesh = new T.InstancedMesh(g, m, positions.length)
      mesh.name = site.id + (m === lens ? ' • trail glass' : ' • trail metal')
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled = false
      mesh.visible = false
      scene.add(mesh)
      return mesh
    }
    const lamp = { nearby: [], frame: batch(body, metal), bulb: batch(glass, lens), nearest: Infinity }
    for (const mark of positions) mark.lamp = lamp
    return lamp
  })
  const previous = { x: Infinity, z: Infinity }
  const transform = new T.Matrix4()
  const range = low ? 136 : 196
  // Reuse the fixed-position patrol grid. A long detour on the west pass
  // should never require checking lamps on the opposite side of the world.
  const query = homeGrid(marks, range, (m) => m)
  function collect(mark) {
    const d = dist2(mark, previous)
    if (d > range * range) return
    const lamp = mark.lamp
    lamp.nearby.push(mark)
    lamp.nearest = Math.min(lamp.nearest, d)
  }
  return (eye, dusk) => {
    lens.color.setScalar(1.18 + 2.29 * dusk)
    if (dist2(eye, previous) < 9 ** 2) return
    previous.x = eye.x
    previous.z = eye.z
    // Only the closest two sets of emblems need geometry at a fork. Bias
    // the previous pair slightly so crossing their bisector doesn't flicker.
    for (const lamp of lamps) {
      lamp.nearby.length = 0
      lamp.nearest = Infinity
    }
    query(previous, range, collect)
    let first, second
    for (const lamp of lamps) {
      if (!lamp.nearby.length) continue
      lamp.nearest = Math.sqrt(lamp.nearest) - (lamp.frame.visible ? 6 : 0)
      if (!first || lamp.nearest < first.nearest) {
        second = first
        first = lamp
      } else if (!second || lamp.nearest < second.nearest) second = lamp
    }
    for (const lamp of lamps) {
      const { nearby, frame, bulb } = lamp
      if (lamp !== first && lamp !== second) {
        frame.visible = bulb.visible = false
        frame.count = bulb.count = 0
        continue
      }
      let count = 0
      for (const mark of nearby) {
        transform.makeRotationY(mark.yaw).setPosition(mark.x, mark.y, mark.z)
        frame.setMatrixAt(count, transform)
        bulb.setMatrixAt(count, transform)
        count++
      }
      frame.visible = bulb.visible = count > 0
      frame.count = bulb.count = count
      if (count) frame.instanceMatrix.needsUpdate = bulb.instanceMatrix.needsUpdate = true
    }
  }
}
