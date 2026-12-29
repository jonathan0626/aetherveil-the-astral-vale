import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { frontiers, heightAt, pathDistance, prng, radius } from './valley.js'
import { territories } from './wildlife.js'
import { habitats, fauna } from './habitat-data.js'

const tau = Math.PI * 2
const brass = 0xc39050
const bronze = 0x594335
const slate = 0x273449
const up = new T.Vector3(0, 1, 0)
const v = (x, y, z) => new T.Vector3(x, y, z)

// Local coordinates keep the landmarks, scatter and collision volumes together.
// Every part ends up in one of four buffers per district, never an individual draw.
export function workshop(site, low, texture, glow) {
  const group = new T.Group()
  group.name = site.en
  group.position.set(site.x, site.y, site.z)
  const stone = [],
    light = [],
    filigree = [],
    rotor = []
  const solids = []
  const ground = (x, z) => heightAt(site.x + x, site.z + z) - site.y
  const unit = new T.Object3D()
  const block = new T.BoxGeometry()
  const column = new T.CylinderGeometry(1, 1, 1, 8)
  const cone = new T.CylinderGeometry(0.19, 1, 1, 6)
  const spike = new T.ConeGeometry(1, 1, 6)
  const gem = new T.OctahedronGeometry(1)
  const rock = new T.DodecahedronGeometry(1)
  const bush = new T.IcosahedronGeometry(1, low ? 0 : 1)
  const ring = new T.TorusGeometry(1, 0.029, 5, low ? 40 : 64)
  function form(list, g, color, x, y, z, w, h = w, d = w, rx = 0, ry = 0, rz = 0) {
    unit.position.set(x, y, z)
    unit.rotation.set(rx, ry, rz, 'YXZ')
    unit.scale.set(w, h, d)
    unit.updateMatrix()
    list.push({ g, matrix: unit.matrix.clone(), color: new T.Color(color) })
  }
  function branch(list, c, a, b, w, g = cone) {
    const dir = v(...b).sub(v(...a))
    unit.position
      .copy(dir)
      .multiplyScalar(0.5)
      .add(v(...a))
    unit.scale.set(w, dir.length(), w)
    unit.quaternion.setFromUnitVectors(up, dir.normalize())
    unit.updateMatrix()
    list.push({ g, matrix: unit.matrix.clone(), color: new T.Color(c) })
  }
  function solid(x, z, r, h, bottom) {
    solids.push({
      x: site.x + x,
      z: site.z + z,
      r,
      top: site.y + h,
      bottom: bottom === undefined ? undefined : site.y + bottom,
    })
  }
  function bake() {
    // Stone grain follows the dominant face, even on vertical fins and trunks.
    const surfaceMaterial = new T.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.8,
      metalness: 0.09,
      map: texture ?? null,
    })
    if (texture)
      surfaceMaterial.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
          '#include <uv_vertex>',
          `
      #include <uv_vertex>
      vec3 n = abs(normal);
      vMapUv = (n.y>max(n.x,n.z) ? position.xz : n.x>n.z ? position.zy : position.xy)*vec2(0.13,0.23);`,
        )
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
      vec3 seam=texture2D(map,vMapUv).rgb;
      vec3 grain=texture2D(map,vMapUv*4.1).rgb;
      diffuseColor.rgb *= .47+.54*seam.r+.29*seam.b+.46*grain.r;
      `,
        )
      }
    function batch(parts, emissive) {
      const mat = emissive
        ? new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(2.25, 2.25, 2.25) })
        : surfaceMaterial
      const mesh = new T.Mesh(assembleStatic(parts), mat)
      mesh.receiveShadow = !emissive
      group.add(mesh)
      return mesh
    }
    batch(stone, false)
    batch(light, true)
    const close = batch(filigree, false)
    const moving = batch(rotor, true)
    const lift = site.id === 'vesper' ? 5.6 : site.id === 'canopy' ? 7.5 : 8
    moving.position.set(0, lift, -13)
    if (glow) {
      const halo = new T.Sprite(
        new T.SpriteMaterial({
          map: glow,
          blending: T.AdditiveBlending,
          color: site.hue,
          depthWrite: false,
          transparent: true,
          opacity: 0.58,
        }),
      )
      halo.position.set(0, 0, 0.77)
      halo.scale.setScalar(10)
      moving.add(halo)
    }
    const snow = site.id === 'spirefall'
    const count = low ? 72 : 176
    const random = prng(9121)
    const positions = new Float32Array(3 * count)
    for (let i = 0; i < count; i++) {
      positions.set([random() * 60 - 30, random() * 18, random() * 60 - 30], i * 3)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(positions, 3))
    const flakes = new T.Points(
      geo,
      new T.PointsMaterial({
        color:
          site.id === 'vesper'
            ? site.hue
            : snow
              ? 0xf4ffff
              : site.id === 'canopy'
                ? 0xc7ff82
                : 0xff7a3f,
        map: glow ?? null,
        size: snow ? 0.23 : 0.36,
        transparent: true,
        opacity: 0.83,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    // Local particle field, not a world-sized transparent shell.
    geo.boundingSphere = new T.Sphere(v(0, 9, 0), 46)
    group.add(flakes)
    let last = -1
    function update(time, eye) {
      const d = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
      group.visible = d < (group.visible ? 334 : 313) ** 2
      if (!group.visible) return
      close.visible = d < (low ? 78 : 120) ** 2
      moving.visible = d < 175 ** 2
      flakes.visible = d < 68 ** 2
      if (moving.visible) {
        moving.rotation.z =
          site.id === 'vesper'
            ? 0.15 * Math.sin(time * 0.43)
            : site.id === 'canopy'
              ? 0.062 * Math.sin(time * 0.72)
              : time * (snow ? 0.14 : -0.17)
        moving.position.y = lift + Math.sin(time * 1.19) * 0.17
      }
      if (!flakes.visible || last === time) return
      const dt = last < 0 ? 0 : Math.min(0.15, Math.max(0, time - last))
      last = time
      flakes.position.x = Math.sin(time * 0.71)
      for (let i = 1; i < positions.length; i += 3) {
        positions[i] = (positions[i] + 18 + dt * (snow ? -1 : 0.66) * (1 + (i % 11) * 0.09)) % 18
      }
      geo.attributes.position.needsUpdate = true
    }
    return { group, solids, update }
  }
  return {
    group,
    low,
    site,
    stone,
    light,
    filigree,
    rotor,
    block,
    column,
    cone,
    spike,
    gem,
    rock,
    bush,
    ring,
    form,
    branch,
    solid,
    solids,
    ground,
    bake,
  }
}

// A broken armillary clock. The taller shards form a crown against the sky.
function ice(w) {
  const {
    form,
    branch,
    solid,
    stone,
    light,
    filigree,
    rotor,
    column,
    gem,
    spike,
    block,
    ring,
    low,
  } = w
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = s * (7.1 + i * 3.6),
        z = -13 - i * 2.6,
        h = (s < 0 ? [13, 22, 14, 26, 19] : [14, 19, 15, 25, 14])[i],
        r = 1.44 + i * 0.2
      form(stone, column, 0x4e719e, x, h * 0.31 - 1, z, r, h * 0.62 + 2, r, 0, 0.34)
      form(stone, spike, 0x9edffb, x, h * 0.8, z, r, h * 0.4, r, 0, 0.34)
      // End each inlaid shaft at the brass cornice. Running a straight
      // bar up a tapered crystal would leave it floating in profile.
      for (const side of [-1, 1]) {
        const angle = 0.34 + (side * Math.PI) / 4
        const dx = Math.sin(angle) * r,
          dz = Math.cos(angle) * r
        const start = [x + dx, h * 0.591, z + dz],
          end = [x + dx, h * 0.285, z + dz]
        branch(light, 0x83ddf5, start, end, 0.061, column)
        form(filigree, gem, brass, end[0], end[1], end[2], 0.14, 0.32, 0.14)
      }
      form(stone, column, 0x334763, x, h * 0.055, z, r + 0.185, h * 0.153, r + 0.185, 0, 0.34)
      for (const f of [0.16, 0.596])
        form(filigree, column, brass, x, h * f, z, r + 0.12, 0.19, r + 0.12, 0, 0.34)
      solid(x, z, r, h)
    }
    for (let j = 0; j < 4; j++) {
      const x = s * (5.4 + j * 0.35),
        z = -4 + j * 6.5
      const h = 1.52 - j * 0.17
      form(stone, column, slate, x, h * 0.45, z, 0.59, h, 0.59)
      form(stone, column, brass, x, h - 0.08, z, 0.68, 0.14, 0.68)
      form(light, gem, 0xa2faff, x, h + 0.41, z, 0.174, 0.398, 0.174)
      solid(x, z, 0.52, h + 1)
    }
    // Arc from the tower to the clock hub, leaving the sky clear above it.
    tendril(
      w,
      stone,
      brass,
      [
        [s * 7.1, 6.91, -13.2],
        [s * 6.38, 7.1, -13],
        [s * 5.06, 8, -13],
      ],
      0.164,
    )
  }
  for (const [r, c] of [
    [5.35, brass],
    [4.61, 0x8ba9d3],
    [3.15, brass],
  ])
    form(stone, ring, c, 0, 8, -13, r)
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 36,
      c = Math.cos(a),
      s = Math.sin(a),
      r = 4.85
    form(filigree, block, brass, r * c, 8 + r * s, -13, i % 3 ? 0.25 : 0.62, 0.13, 0.42, 0, 0, a)
    if (i % 3 === 0) form(rotor, gem, 0x91eaff, c * 3.83, s * 3.83, 0.1, 0.59, 0.22, 0.22, 0, 0, a)
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    branch(rotor, 0x8deaff, [0, 0, 0], [2.85 * Math.cos(a), 2.85 * Math.sin(a), 0], 0.17)
  }
  form(rotor, gem, 0xfff9cb, 0, 0, 0, 0.65, 1.28, 0.65)
  if (!low) form(rotor, ring, 0x579dde, 0, 0, 0, 2.6)
}

// Resample bows and climbing roots into the same static batches as the trunks.
function tendril(w, batch, color, points, width) {
  const path = new T.CatmullRomCurve3(points.map((p) => v(...p)))
  const curve = new T.TubeGeometry(path, w.low ? 10 : 18, width, w.low ? 5 : 7, false)
  w.form(batch, curve, color, 0, 0, 0, 1)
}

function canopy(w) {
  const { form, branch, solid, stone, light, filigree, rotor, gem, rock, column, bush, low } = w
  const random = prng(192)
  const leaves = [0x12473f, 0x19705d, 0x499865, 0xa8c977]
  for (const s of [-1, 1]) {
    const x = s * 10.25,
      z = -13
    solid(x, z, 2.35, 15)
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9
      const edge = x + Math.cos(a) * 1.48,
        near = z + Math.sin(a) * 1.48
      const trunk = [x + s * 2 + Math.cos(a + 1.45) * 1.6, 7, near]
      const fork = [x + Math.cos(a + 2) * 2, 13 + 2 * random(), z + Math.sin(a) * 2]
      const tip = [x + Math.cos(a) * 12, 17 + random() * 5, z + Math.sin(a) * 10]
      tendril(w, stone, i % 2 ? 0x4d392a : 0x735039, [[edge, -1, near], trunk, fork], 1.02)
      branch(stone, 0x685347, fork, tip, 1.02)
      branch(
        stone,
        0x483729,
        [edge, 2.5, near],
        [x + 5.8 * Math.cos(a), -0.38, z + Math.sin(a) * 5.8],
        0.93,
      )
      for (let j = 0; j < (low ? 3 : 5); j++) {
        const tx = tip[0] + (random() - 0.5) * 6,
          tz = tip[2] + (random() - 0.5) * 5
        const y = tip[1] + random() * 2
        form(
          stone,
          bush,
          leaves[j % 4],
          tx,
          y,
          tz,
          4.8,
          1.78,
          3.9,
          random() * 0.32,
          random(),
          random() * 0.35,
        )
        const drop = 2 + random() * 6
        if (Math.abs(tx) < 5.9 || j % 2) continue
        branch(filigree, 0x25543d, [tx, y, tz], [tx, y - drop, tz], 0.07, column)
        form(light, gem, i % 2 ? 0xf2ec87 : 0x6bffbb, tx, y - drop, tz, 0.12, 0.29, 0.12)
        for (let k = 0; k < 5; k++)
          form(
            filigree,
            gem,
            leaves[k % 4],
            tx - 0.15 * (k % 2 ? 1 : -1),
            y - (drop * k) / 5,
            tz,
            0.15,
            0.51,
            0.12,
            0,
            0,
            k % 2 ? -0.64 : 0.64,
          )
      }
    }
    for (let j = 0; j < 4; j++) {
      const x = s * (4.6 + random() * 3),
        z = 9 - j * 6.5,
        h = 0.48 + random() * 1.4
      form(stone, rock, 0x498265, x, 0.17, z, 1.23, h * 0.48, 1.36)
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6
        form(filigree, gem, leaves[i % 4], x, h * 0.56, z, 0.18, h, 0.25, 0, a, 0.7)
      }
      form(light, gem, 0xdfff85, x, h + 0.21, z, 0.12, 0.26, 0.12)
    }
    // A suspended seed. Two boughs meet above it, leaving an open
    // pointed arch that reads against the sky from both directions.
    tendril(
      w,
      stone,
      0x664b35,
      [
        [x, 7, z],
        [s * 8, 11.85, z],
        [s * 4.36, 13, z],
        [0, 14.72, z],
      ],
      0.419,
    )
    tendril(
      w,
      stone,
      brass,
      [
        [0, 14.61, z],
        [s * 2.82, 11.39, z],
        [s * 3.14, 7.56, z],
        [s * 1.82, 5.41, z],
        [0, 4.1, z],
      ],
      0.115,
    )
    tendril(
      w,
      light,
      0x70d99e,
      [
        [s * 2.61, 11.47, z],
        [s * 2.93, 7.53, z],
        [s * 1.76, 5.53, z],
        [0, 4.24, z],
      ],
      0.039,
    )
    for (const [x1, y1, r] of [
      [2.61, 6, 0.78],
      [3.24, 7.4, 1.17],
      [3.45, 8.78, 0.56],
    ]) {
      form(stone, bush, 0x308465, s * x1, y1, -13, 0.32, r, 0.218, 0, 0, -s * 0.73)
    }
    tendril(
      w,
      rotor,
      0x6affbf,
      [
        [s * 1.4, 0.26, 0],
        [s * 1.2, -0.86, 0.34],
        [0, -1.57, 0.45],
      ],
      0.047,
    )
  }
  branch(stone, brass, [0, 14.55, -13], [0, 9.68, -13], 0.043, column)
  form(rotor, gem, 0xffe8a4, 0, 0.4, 0, 0.72, 2.02, 0.72)
}

function kiln(w) {
  const { form, branch, solid, stone, light, filigree, rotor, gem, block, column, ring } = w
  const basalt = 0x292536
  for (const s of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const x = s * (8 + j * 2.47),
        z = -13 - j * 1.1
      const h = [15, 9, 7, 12, 18, 11, 7, 13][j] + (j === 0 ? 0 : s * 1.5)
      form(stone, column, basalt, x, h * 0.48 - 1, z, 1.49, h + 3, 1.49, 0, 0.37)
      if (j % 2 === 0) form(light, column, 0xff4d17, x, h - 0.22, z, 1.54, 0.14, 1.54, 0, 0.37)
      if (j === 0) form(filigree, column, brass, x, h * 0.64, z, 1.62, 0.43, 1.62)
      branch(light, 0xfe6932, [x, 0.17, z + 1.37], [x + 0.32, h * 0.71, z + 1.4], 0.091)
      solid(x, z, 1.5, h * 0.98 + 0.5)
    }
    for (let i = 0; i < 2; i++) {
      const z = -8.5 + 11 * i,
        x = s * (5.6 + i)
      form(stone, column, basalt, x, 1.08, z, 0.804, 2.3, 0.804)
      form(stone, column, bronze, x, 0.17, z, 0.87, 0.34, 0.87)
      form(stone, column, bronze, x, 2.46, z, 0.96, 0.52, 0.96)
      form(light, gem, 0xff8128, x, 3.14, z, 0.31, 0.94, 0.31)
      form(filigree, column, brass, x, 1.83, z, 0.83, 0.13, 0.83)
      solid(x, z, 0.63, 2.73)
    }
    for (let i = 0; i < 17; i++) {
      const t = i / 16
      form(
        filigree,
        ring,
        brass,
        s * (8 - 5 * t),
        15 - 3.1 * t - Math.sin(t * Math.PI) * 1.1,
        -13,
        0.32,
        0.54,
        1.74,
        0,
        (i % 2) * 0.97,
        -s * 0.81,
      )
    }
  }
  for (let j = 0; j < 28; j++) {
    const a = (j * tau) / 28,
      x = Math.cos(a),
      y = Math.sin(a)
    form(
      stone,
      block,
      j % 2 ? 0x633d32 : basalt,
      x * 5.16,
      8 + y * 5.16,
      -13,
      1.08,
      1.09,
      1.6,
      0,
      0,
      a,
    )
    form(light, block, 0xff5417, x * 4.64, 8 + y * 4.64, -13, 0.18, 1, 1.73, 0, 0, a)
    form(filigree, gem, brass, x * 5.14, 8 + y * 5.14, -12.13, 0.21)
    if (j % 4 === 0) form(rotor, gem, 0xff6919, x * 3.79, y * 3.79, 0, 0.77, 0.15, 0.14, 0, 0, a)
  }
  form(stone, ring, brass, 0, 8, -12, 5.89)
  // A dark sun with two incandescent rims, suspended by the forge chains.
  form(stone, new T.CylinderGeometry(1, 1, 1, 32), basalt, 0, 8, -13, 2.41, 0.84, 2.41, Math.PI / 2)
  form(light, ring, 0xff6919, 0, 8, -13, 2.64)
  form(rotor, ring, 0xffcb61, 0, 0, 0.48, 2.07)
  form(rotor, gem, 0xff942e, 0, 0, 0.538, 0.5, 1.11, 0.46)
}

// A second silhouette band frames the arena without blocking a path,
// a landing, a chest or a patrol endpoint. Collision data never depends on LOD.
function outskirts(w, index) {
  const { site, stone, light, filigree, form, spike, rock, bush, column, gem, solid, ground, low } =
    w
  const rand = prng(718 + index)
  const occupied = []
  for (let i = 0; i < 186; i++) {
    const a = rand() * tau,
      d = 19 + rand() * 78
    const x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      wx = site.x + x,
      wz = site.z + z
    const h = 2.6 + rand() ** 2 * (d > 42 ? 21 : 9)
    const r = 0.44 + h * 0.098
    if (
      (Math.abs(x) < (index === 1 ? 10.4 : 6.7) && z < -14 && z > -55) ||
      Math.hypot(wx, wz) > radius - r - 1 ||
      pathDistance(wx, wz) < r + 3.4 ||
      territories.some((p) => (p.x - wx) ** 2 + (p.z - wz) ** 2 < (r + 10) ** 2) ||
      occupied.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r + 1.4) ** 2)
    )
      continue
    const y = ground(x, z)
    occupied.push({ x, z, r })
    if (index === 0) {
      form(
        stone,
        column,
        i % 2 ? 0x435681 : 0x4a7d9d,
        x,
        y + h * 0.26 - 1,
        z,
        r,
        h * 0.54 + 3,
        r,
        0,
        a,
      )
      form(stone, spike, i % 2 ? 0x81c6ff : 0xc2f2ff, x, y + h * 0.77, z, r, h * 0.46, r, 0, a)
      if (d < 72) form(filigree, rock, 0xd8e7ec, x, y - 0.33, z, r * 1.8, r * 0.84, r * 1.6)
      if (i % 3 === 0) form(light, gem, 0x65caff, x, y + h, z, 0.18, 0.56, 0.18)
    } else if (index === 1) {
      form(stone, column, 0x58432c, x, y + h * 0.42 - 2, z, r * 0.49, h * 0.86 + 4, r * 0.49, 0, a)
      const palette = [0x1d6c55, 0x278254, 0x599352, 0x52ab7a]
      form(stone, bush, palette[i % 4], x, y + h * 0.96, z, r * 2.9, h * 0.25, r * 2.55, 0, a, 0.13)
      if (d < 74) form(filigree, bush, 0x164a45, x + r, y + h * 0.73, z, r * 1.78, r, r * 2)
      if (i % 3 === 1) form(light, gem, 0x99ff81, x, y + 1.6, z + r * 0.6, 0.11, 0.42, 0.11)
    } else {
      form(stone, column, 0x37303f, x, y + h * 0.42 - 1.64, z, r, h * 0.86 + 3, r, 0, a)
      form(stone, rock, 0x231e2e, x, y + h * 0.88, z, r, r * 0.62, r, 0, a)
      if (i % 2 === 0)
        form(light, column, 0xfe541e, x, y + h * 0.82, z, r * 1.028, 0.17, r * 1.028, 0, a)
    }
    solid(x, z, index === 1 ? r * 0.49 : r, y + h * (index === 1 ? 0.85 : 1))
  }
  for (let i = 0; i < (low ? 134 : 296); i++) {
    const a = rand() * tau,
      d = 6 + rand() * 55
    const x = Math.sin(a) * d,
      z = Math.cos(a) * d
    if (d < 11 || pathDistance(site.x + x, site.z + z) < 3.15) continue
    const y = ground(x, z)
    const size = 0.06 + rand() ** 2 * 0.54
    if (index === 1) {
      for (let j = 0; j < 3; j++)
        form(filigree, gem, 0x499950, x, y, z, 0.11, size + 0.17, 0.18, 0, a + j * 2, 0.62)
      form(light, gem, 0xe9ff78, x, y + size + 0.16, z, 0.058)
    } else {
      const tint = index === 0 ? 0xb4cbdf : 0x462e3a
      form(filigree, rock, tint, x, y - 0.055, z, size, size * 0.73, size * 1.3, 0, a)
      if (i % 5 === 0)
        form(light, gem, site.hue, x, y + 0.15, z, size * 0.48, size * 1.4, size * 0.6)
    }
  }
}
// Bake a shallow woven cup at each real roost. Keep the travel lane
// walkable and let the existing close-detail batch cull it at distance.
function roosts({ filigree, form, branch, rock, gem, column, low }, patch) {
  for (const { id, dens } of patch.groups) {
    if (!fauna[id].perch) continue
    const ice = id === 'kite', size = ice ? 0.46 : 0.26
    const count = low ? 8 : 12
    for (const [x, z] of dens) {
      form(filigree, rock, ice ? 0x755650 : 0x4b6329, x, 0.024, z, size, 0.124, size)
      for (let i = 0; i < count; i++) {
        const turn = tau * i / count
        const dx = size * Math.sin(turn), dz = size * Math.cos(turn)
        const y = 0.123 + 0.019 * Math.sin(i * 4)
        branch(filigree, i % 2 ? 0x9f6c38 : 0xc3955a,
          [x + dx - dz * 0.46, 0.088, z + dz + dx * 0.46],
          [x + dx + dz * 0.46, y, z + dz - dx * 0.46], 0.034, column)
        if (i % 2) form(filigree, gem, ice ? 0xb7efff : 0x9ed44e,
          x + dx, y, z + dz, 0.063, 0.094, 0.047, 0.72, turn)
      }
    }
  }
}

export function frontierDistrict(site, low, texture, glow) {
  const w = workshop(site, low, texture, glow)
  const i = frontiers.indexOf(site)
  const build = { spirefall: ice, canopy, kiln }[site.id]
  build(w)
  roosts(w, habitats[i])
  outskirts(w, i)
  return w.bake()
}
