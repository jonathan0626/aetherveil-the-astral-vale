import * as T from 'three'
import { workshop } from './frontiers.js'
import { assembleStatic } from './static-batch.js'
import { eyrie, cloudloom } from './valley.js'

const blue = 0x244960, basalt = 0x425064, cream = 0xe8d3a4, gold = 0xeaa957
const silk = 0x2b998f, sea = 0x8effeb, plum = 0xa23b55
const { sin, cos, PI } = Math

// Anchor the loom to the north lip. Keep the approach, retreat line,
// travel pad and vault clear of posts and hanging silk.
export function windloomEyrie(low) {
  const w = workshop(eyrie, low)
  const { group, solid, solids, stone, filigree, light, column, block, branch, gem, form, ring } = w
  const needle = new T.CylinderGeometry(0.48, 1, 1, 8)
  const rope = new T.CylinderGeometry(1, 1, 1, 5)
  const line = (a, b, width) => branch(filigree, gold, a, b, width, rope)
  for (const side of [-1, 1]) {
    for (const [offset, z, h] of [[10,-35,15], [22,-22,9], [21,0,6.4]]) {
      const x = side * offset
      solid(x, z, 1.63, 1.55)
      solid(x, z, 0.9, h + 2.55, 1.5)
      const course = (color, y, r, height, g = column) =>
        form(stone, g, color, x, y, z, r, height, r, 0, PI / 8)
      course(basalt, 0.33, 1.76, 0.92)
      course(cream, 0.86, 1.51, 0.18)
      course(blue, 1.17, 1.34, 0.48)
      course(gold, 1.48, 1.18, 0.2)
      course(blue, (h + 1.54) / 2, 0.96, h - 1.54, needle)
      for (const y of [h - 0.68, h - 0.08]) course(gold, y, 0.76, 0.18)
      course(silk, h - 0.38, 0.72, 0.43)
      form(stone, gem, gold, x, h + 1.09, z, 0.72, 1.65, 0.72)
      form(light, gem, sea, x, h + 1.09, z + 0.39, 0.36, 0.98, 0.36)
      for (let i = 0; i < 8; i++) {
        const a = i * PI / 4, dx = sin(a), dz = cos(a)
        line([x + dx * .86, 1.5, z + dz * .86], [x + dx * .5, h - .66, z + dz * .5], .036)
      }
      for (let i = 0; i < 3; i++) {
        const length = h * (0.62 - i * .1)
        const bx = x + side * (1.08 + i * .47)
        form(stone, block, i === 1 ? plum : silk, bx, h - 0.55 - length / 2, z, .44, length, .08)
        form(filigree, gem, cream, bx, h - length, z, .22, .46, .106)
      }
      form(stone, block, gold, x + side * 1.34, h - .47, z, 2.84, .13, .14)
    }
    const knot = t => [side * (10 + 12*t), 14.64 - 6*t - 10*t*(1-t), -35 + 13*t]
    for (let i = 0; i < 16; i++) {
      const p = knot(i / 16)
      branch(stone, gold, p, knot((i + 1) / 16), .053, rope)
      if (i % 2) {
        const [x, y, z] = p
        form(filigree, gem, gold, x, y - .43, z, .19, .47, .19)
        form(light, gem, sea, x, y - 1, z, .13, .24, .13)
      }
    }
    for (let i = 0; i < 7; i++) {
      const x = side * (4.8 + i * .54), y = 9.6 + i * .57
      const a = [x, y, -35], b = [x + side * 1.82, y + 1.15, -35]
      branch(stone, i % 2 ? silk : cream, a, b, .48, needle)
      branch(filigree, gold, b, [b[0] + side * .62, b[1] + .39, -35], .22)
    }
    line([side * 10, 14.4, -35], [0, 17.65, -35], .065)
    line([side * 10, 8, -35], [0, 6.3, -35], .05)
  }
  for (const r of [4.6, 5.08]) form(stone, ring, gold, 0, 12, -35, r)
  form(light, ring, sea, 0, 12, -35, 3.78)
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8
    form(filigree, gem, cream, 4.8*sin(a), 12 + 4.8*cos(a), -35, .25, i % 2 ? .48 : .93, .28, 0, 0, -a)
  }
  form(stone, gem, silk, 0, 12, -35, 1.28, 3.45, .48)
  form(light, gem, sea, 0, 12, -34.7, .69, 2.41, .32)
  const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .26 })
  const thread = new T.MeshBasicMaterial({ vertexColors: true })
  const batch = (parts, mat) => {
    const mesh = new T.Mesh(assembleStatic(parts), mat)
    mesh.receiveShadow = mat === matte
    group.add(mesh)
    return mesh
  }
  batch(stone, matte)
  const trim = batch(filigree, matte)
  batch(light, thread)
  let cleared
  function update(eye, won) {
    const d2 = (eye.x - eyrie.x) ** 2 + (eye.z - eyrie.z + 12) ** 2
    group.visible = d2 < (group.visible ? 368 : 350) ** 2
    if (!group.visible) return
    trim.visible = d2 < (low ? 88 : 135) ** 2
    if (cleared !== won) {
      thread.color.setRGB(won ? 3.6 : 1.15, won ? .7 : 1.35, won ? .22 : 1.35)
      cleared = won
    }
  }
  return { group, solids, update }
}

// Only one keeper feeds at a time. Reuse one handful across shifts.
export function grainScatter(root) {
  const offsets = new T.BufferAttribute(new Float32Array(12 * 3), 3)
  const points = new T.Points(
    new T.BufferGeometry().setAttribute('position', offsets),
    new T.PointsMaterial({ color: 0xffcf76, size: .052 }),
  )
  points.name = 'Cloudloom · hand feeding'
  points.geometry.boundingSphere = new T.Sphere(new T.Vector3(), 2)
  points.visible = false
  root.add(points)
  return (time, eye, residents) => {
    points.visible = false
    if (!residents || (eye.x-cloudloom.x)**2 + (eye.z-cloudloom.z)**2 > 31**2) return
    for (const a of residents) {
      if (!a.feeding || a.greeting > .15) continue
      const bird = a.id === 'iri'
      const dx = (bird ? -7.6 : 7.6) + cloudloom.x - a.x
      const dz = (bird ? 5 : 3.8) + cloudloom.z - a.z
      points.position.set(a.x, a.y, a.z)
      points.visible = true
      for (let i = 0; i < offsets.count; i++) {
        const t = Math.min(1, (time * .325 + i * .019) % 1 * 4.5)
        offsets.setXYZ(i, dx * (.23 + .77*t) + .23*t*sin(i*17),
          .017 + .92*(1 - t*t), dz*t + .31*(1-t) + .24*t*cos(i*13))
      }
      offsets.needsUpdate = true
      return
    }
  }
}
